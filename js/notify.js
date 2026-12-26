/* =========================================================
   消息通知模块（提醒设置 / 发送记录 / 站内通知 / 短信服务 / 企业微信通知）
   - 患者订阅消息与短信独立配置，如实标注待核验/原型演示状态，严禁伪造授权与送达
   - 随访提醒动态时间节点（就诊完成日为第 0 天，按门店当地自然日计算，支持跨年）
   - 企业微信通知页同屏呈现通知群管理与 4 套平台维护模板，与员工提醒双向同步
   ========================================================= */
window.NotifyModule = (function () {
  var ui = {
    editingRuleId: null,
    draft: null,
    dirty: false,
    previewChannel: 'wechat_subscribe',
    selectedFollowupNodeIdx: 0,
    followupBaseDate: '',
    followupPreviewStoreId: '',
    expandedLogId: null,
    manualSubTab: 'inbox', // inbox | outbox
    logFilter: {
      storeId: 'all',
      type: 'all',
      audience: 'all',
      channelCode: 'all',
      statusCode: 'all',
      search: ''
    }
  };

  var CHANNEL_LABELS = {
    wechat_subscribe: '微信订阅消息',
    sms: '短信',
    wecom: '企业微信',
    inapp: '站内通知'
  };

  // 诚实状态枚举：严格区分未授权/缺模板/跳过/待发送/接口已受理/发送失败/模拟测试
  var STATUS_LABELS = {
    unauthorized: '未授权',
    no_template: '缺模板',
    skipped: '跳过',
    pending: '待发送',
    submitted: '接口已受理',
    failed: '发送失败',
    simulated: '模拟测试'
  };

  var STAFF_ROLES = ['门店前台', '接诊医师', '门店店长'];

  // 患者提醒中不允许出现的诊断、病种或用药建议词
  var RESTRICTED_MEDICAL_TERMS = [
    '诊断', '确诊', '处方', '开药', '服药', '服用', '剂量', '一日三次', '疗程用药',
    '禁忌药', '药方', '西药', '中药方', '病种', '病情', '用药建议'
  ];

  // 企业微信内部群全员可见，严禁出现患者隐私字段
  var WECOM_FORBIDDEN_VARS = [
    '{患者姓名}', '{预约人姓名}', '{手机号}', '{联系电话}', '{患者电话}',
    '{病情}', '{诊断}', '{处方}', '{评价原文}', '{身份证号}'
  ];

  // 随访实际服务方式与患者端标准文案（无可用操作时禁止承诺对应服务）
  var FOLLOWUP_SERVICE_MODES = {
    phone_only: {
      id: 'phone_only',
      label: '仅有门店电话',
      title: '诊后随访提醒',
      template: '您好，这里是{门店名称}。上次就诊后，您感觉怎么样？如需反馈情况，请拨打{门店电话}。',
      actionLabel: '联系门店',
      requiresPhone: true,
      desc: '适合仅提供电话咨询回访的门店；门店未填电话时不展示拨号入口'
    },
    survey: {
      id: 'survey',
      label: '已有随访问卷',
      title: '诊后随访提醒',
      template: '您好，{门店名称}想了解您上次就诊后的情况。请点击下方按钮，告诉我们您最近的身体感受。',
      actionLabel: '填写随访问卷',
      requiresPhone: false,
      desc: '适合已配置小程序诊后随访问卷表单的门店'
    },
    scheduled_call: {
      id: 'scheduled_call',
      label: '已约好电话随访',
      title: '诊后随访提醒',
      template: '您好，{门店名称}的工作人员将在{随访日期}{约定时段}给您打电话，了解您就诊后的情况，请留意来电。',
      actionLabel: '仅在确有安排时使用',
      requiresPhone: false,
      desc: '仅在医护人员已与患者约定具体回访日期与时段时使用'
    }
  };

  var OPTIONAL_FIELD_LINE_LABELS = {
    '科室名称': '就诊科室：{科室名称}',
    '排号序号': '排号序号：{排号序号}',
    '服务时长': '服务时长：{服务时长}',
    '医生或项目': '预约内容：{医生或项目}',
    '评价对象': '评价对象：{评价对象}',
    '评价时间': '评价时间：{评价时间}'
  };

  function esc(str) {
    return window.AppUI.esc(str);
  }

  function getNotifyState() {
    return window.AppStore.getState().notify;
  }

  function getChannelLabel(code) {
    return CHANNEL_LABELS[code] || code || '-';
  }

  function getStatusLabel(code) {
    if (STATUS_LABELS[code]) return STATUS_LABELS[code];
    if (code === 'sent' || code === 'delivered') return '模拟测试';
    return code || '-';
  }

  function getStatusTagClass(code) {
    if (code === 'submitted') return 'tag-blue';
    if (code === 'simulated') return 'tag-green';
    if (code === 'pending') return 'tag-amber';
    if (code === 'failed' || code === 'unauthorized' || code === 'no_template') return 'tag-red';
    return 'tag-gray';
  }

  function getAuthorizedWecomGroups() {
    var nst = getNotifyState();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    return (nst.wecomWebhooks || []).filter(function (w) {
      return allowedIds.indexOf(Number(w.storeId)) > -1;
    });
  }

  function getStaffRules(nst) {
    var src = nst || getNotifyState();
    return (src.rules || []).filter(function (r) { return r.audience === 'staff'; });
  }

  function getRuleById(ruleId, nst) {
    var src = nst || getNotifyState();
    return (src.rules || []).filter(function (r) { return r.id === ruleId; })[0] || null;
  }

  // ==================== 随访时间计算与节点规范化 ====================
  function computeFollowupNodeDate(visitCompletedDateIso, dayOffset, timeStr) {
    var base = /^\d{4}-\d{2}-\d{2}$/.test(String(visitCompletedDateIso || ''))
      ? String(visitCompletedDateIso)
      : window.AppStore.getBeijingToday();
    var offset = parseInt(dayOffset, 10);
    if (!Number.isFinite(offset) || offset < 1) offset = 1;
    var sendDate = window.AppStore.addDaysIso(base, offset);
    var t = /^\d{2}:\d{2}$/.test(String(timeStr || '')) ? String(timeStr) : '10:00';
    return {
      baseDate: base,
      dayOffset: offset,
      sendDate: sendDate,
      time: t,
      sendDateTime: sendDate + ' ' + t
    };
  }

  function normalizeFollowupNodes(rule) {
    if (!rule) return [{ id: 'fn_3', dayOffset: 3, time: '10:00' }];
    if (Array.isArray(rule.followupNodes) && rule.followupNodes.length) {
      return rule.followupNodes;
    }
    var rawDays = String(rule.followupDaysText || '3,14')
      .split(/[,，\s]+/)
      .map(function (x) { return parseInt(x, 10); })
      .filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= 365; });
    var seen = {};
    var out = [];
    (rawDays.length ? rawDays : [3, 14]).forEach(function (d, idx) {
      if (seen[d]) return;
      seen[d] = true;
      out.push({ id: 'fn_' + d + '_' + idx, dayOffset: d, time: rule.sendTime || '10:00' });
    });
    rule.followupNodes = out;
    return out;
  }

  function getFollowupPreviewStore(storeIdOverride) {
    var stores = window.AppStore.getAuthorizedStores();
    if (!stores.length) stores = window.AppStore.getState().stores || [];
    var targetId = storeIdOverride || ui.followupPreviewStoreId;
    if (targetId === '__no_phone_demo__') {
      var first = stores[0] || { id: 106, name: '国医馆总店（龙华路店）', address: '海口市龙华路88号' };
      return { id: '__no_phone_demo__', name: first.name + '（未填电话示例）', address: first.address || '', phone: '' };
    }
    if (targetId) {
      var hit = stores.filter(function (s) { return String(s.id) === String(targetId); })[0];
      if (hit) return hit;
    }
    return stores[0] || { id: 106, name: '国医馆总店（龙华路店）', address: '海口市龙华路88号', phone: '0898-6621-8890' };
  }

  function getSampleContext(opts) {
    var o = opts || {};
    var today = window.AppStore.getBeijingToday();
    var tomorrow = window.AppStore.addDaysIso(today, 1);
    var store = o.store || window.AppStore.getAuthorizedStores()[0] || window.AppStore.getState().stores[0];
    var orgName = window.AppStore.getActiveAccount().orgName || '百医可依国医馆';
    var baseDate = o.followupBaseDate || ui.followupBaseDate || today;
    var nodeCalc = o.followupNode
      ? computeFollowupNodeDate(baseDate, o.followupNode.dayOffset, o.followupNode.time)
      : computeFollowupNodeDate(baseDate, 3, '10:00');
    var storePhone = store && String(store.phone || '').trim();
    return {
      '{患者姓名}': '王*明',
      '{预约人姓名}': '王*明',
      '{机构名称}': orgName,
      '{门店名称}': store ? store.name : '国医馆总店（龙华路店）',
      '{门店地址}': store ? (store.address || '海口市龙华路88号') : '海口市龙华路88号',
      '{门店电话}': storePhone || '',
      '{医生姓名}': '张仲景',
      '{科室名称}': '中医内科',
      '{排号序号}': '上午 08 号',
      '{项目名称}': '古法经络推拿',
      '{服务时长}': '60分钟',
      '{医生或项目}': '张仲景（中医内科）',
      '{就诊时间}': tomorrow + ' 10:00',
      '{预约时间}': tomorrow + ' 14:00',
      '{原预约时间}': tomorrow + ' 10:00',
      '{计划复诊日期}': window.AppStore.addDaysIso(today, 3),
      '{随访计划日期}': nodeCalc.sendDate,
      '{随访日期}': nodeCalc.sendDate,
      '{约定时段}': nodeCalc.time + '左右',
      '{订单类型}': '挂号',
      '{评价对象}': '张仲景',
      '{评分}': '2',
      '{评价时间}': today + ' 11:20'
    };
  }

  function renderSampleText(tpl, opts) {
    var ctx = getSampleContext(opts);
    var out = String(tpl || '');
    Object.keys(ctx).forEach(function (k) {
      out = out.split(k).join(ctx[k]);
    });
    return out;
  }

  function renderFollowupCopy(draft, node, store) {
    var modeKey = (draft && draft.followupServiceMode) || 'phone_only';
    var mode = FOLLOWUP_SERVICE_MODES[modeKey] || FOLLOWUP_SERVICE_MODES.phone_only;
    var baseDate = ui.followupBaseDate || window.AppStore.getBeijingToday();
    var calc = computeFollowupNodeDate(baseDate, node ? node.dayOffset : 3, node ? node.time : '10:00');
    var st = store || getFollowupPreviewStore();
    var hasPhone = Boolean(st && String(st.phone || '').trim());
    var bodyRaw = mode.template;
    var rendered = renderSampleText(bodyRaw, { store: st, followupBaseDate: baseDate, followupNode: node });
    var missingActionWarning = '';
    var showActionBtn = false;
    var actionLabel = mode.actionLabel;

    if (modeKey === 'phone_only') {
      if (!hasPhone) {
        rendered = '您好，这里是' + (st ? st.name : '当前门店') + '。上次就诊后，您感觉怎么样？';
        missingActionWarning = '当前门店未填写联系电话，系统已隐藏拨号入口。请先在「机构」中补全门店电话，或改用已配置完成的随访方式，避免发出缺少下一步操作的提醒。';
        showActionBtn = false;
      } else {
        showActionBtn = true;
      }
    } else if (modeKey === 'survey') {
      showActionBtn = true;
    } else {
      showActionBtn = false;
    }

    return {
      mode: mode,
      calc: calc,
      store: st,
      hasPhone: hasPhone,
      title: mode.title,
      body: rendered,
      showActionBtn: showActionBtn,
      actionLabel: actionLabel,
      missingActionWarning: missingActionWarning
    };
  }

  // ==================== 企业微信模板文案渲染（两入口共用同一渲染函数，确保 100% 一致） ====================
  function buildWecomEffectiveBody(rule) {
    if (!rule) return '';
    return String(rule.wecomTemplateBody || rule.wecomDefaultBody || '').trim();
  }

  function renderWecomPreviewText(rule, opts) {
    var body = buildWecomEffectiveBody(rule);
    return renderSampleText(body, opts);
  }

  function renderWecomBubbleCard(rule, targetGroup) {
    var store = targetGroup ? window.AppStore.getStore(targetGroup.storeId) : (window.AppStore.getAuthorizedStores()[0] || null);
    var title = renderSampleText(rule.wecomTemplateTitle || rule.wecomDefaultTitle || rule.categoryName, { store: store });
    var body = renderWecomPreviewText(rule, { store: store });
    var groupLabel = targetGroup
      ? (targetGroup.groupName + '（' + window.AppStore.getStoreName(targetGroup.storeId) + '）')
      : '未绑定启用通知群';
    return '<div class="wechat-mock-bg">'
      + '  <div class="wechat-time-pill">企业微信群推送预览 · 模拟数据</div>'
      + '  <div class="wecom-group-target-bar"><span>目标群：</span><strong>' + esc(groupLabel) + '</strong>'
      + (targetGroup && targetGroup.isManagerGroup ? ' <span class="tag tag-amber" style="margin-left:4px;">管理群</span>' : '')
      + '  </div>'
      + '  <div class="wecom-mock-card">'
      + '    <div style="font-weight:700;font-size:13px;color:#1E293B;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;">'
      + '      <span>' + esc(title) + '</span>'
      + '      <span class="tag tag-gray" style="font-size:10px;">平台维护模板</span>'
      + '    </div>'
      + '    <div class="wecom-preview-body" style="font-size:12px;color:#334155;line-height:1.65;white-space:pre-wrap;">' + esc(body) + '</div>'
      + '    <div style="margin-top:8px;padding-top:6px;border-top:1px dashed #E2E8F0;font-size:11px;color:#64748B;">群成员均可见 · 已屏蔽患者姓名/手机号/病情/评价原文</div>'
      + '  </div>'
      + '</div>';
  }

  function extractPlaceholders(text) {
    var matches = String(text || '').match(/\{[^{}]+\}/g);
    return matches ? matches : [];
  }

  function findRestrictedTerms(text) {
    var s = String(text || '');
    return RESTRICTED_MEDICAL_TERMS.filter(function (w) { return s.indexOf(w) > -1; });
  }

  function findWecomForbiddenVars(text) {
    var s = String(text || '');
    return WECOM_FORBIDDEN_VARS.filter(function (v) { return s.indexOf(v) > -1; });
  }

  function summarizeTiming(rule) {
    if (rule.audience === 'staff') {
      return rule.triggerSummary || '-';
    }
    if (rule.id === 'pat_revisit') {
      return '复诊登记日期前 ' + (rule.planDaysBefore || 3) + ' 天 ' + (rule.sendTime || '09:30');
    }
    if (rule.id === 'pat_followup') {
      var nodes = normalizeFollowupNodes(rule);
      if (!nodes.length) return '未设置随访节点';
      return nodes.map(function (n) { return '就诊后第 ' + n.dayOffset + ' 天 ' + (n.time || '10:00'); }).join('；');
    }
    var active = (rule.triggers || []).filter(function (t) { return t.checked; }).map(function (t) { return t.label; });
    return active.length ? active.join('、') : '未设置发送时间';
  }

  function summarizeChannels(rule) {
    var list = [];
    if (rule.audience === 'patient') {
      if (rule.channels && rule.channels.wechat_subscribe) {
        list.push(rule.wechatTemplateStatus === 'unavailable' ? '微信（缺模板）' : '微信订阅消息（待核验）');
      }
      if (rule.channels && rule.channels.sms) list.push('短信（按条件补发）');
    } else {
      if (rule.channels && rule.channels.wecom) list.push('企业微信群');
      if (rule.channels && rule.channels.inapp) list.push('站内通知');
    }
    return list.length ? list.join('、') : '未选择';
  }

  // ==================== 规则校验与企微模板校验 ====================
  function validateWecomTemplate(rule) {
    if (!rule) return '模板不存在';
    var title = String(rule.wecomTemplateTitle || '').trim();
    var body = String(rule.wecomTemplateBody || '').trim();
    if (!title) return '请填写企业微信消息标题';
    if (!body) return '请填写企业微信消息正文';
    var forbidden = findWecomForbiddenVars(title + ' ' + body);
    if (forbidden.length) {
      return '企业微信内部群全员可见，禁止包含隐私字段：' + forbidden.join('、');
    }
    var reqFields = Array.isArray(rule.requiredFields) ? rule.requiredFields : [];
    var missing = reqFields.filter(function (f) {
      return body.indexOf('{' + f + '}') === -1;
    });
    if (missing.length) {
      return '缺少必需字段：' + missing.map(function (f) { return '{' + f + '}'; }).join('、');
    }
    var allowedAll = (rule.allowedVars || []).slice();
    (rule.optionalFields || []).forEach(function (f) {
      var tok = '{' + f + '}';
      if (allowedAll.indexOf(tok) === -1) allowedAll.push(tok);
    });
    var used = extractPlaceholders(title + ' ' + body);
    var unknown = used.filter(function (v) { return allowedAll.indexOf(v) === -1; });
    if (unknown.length) {
      return '包含未在安全白名单中的字段：' + unknown.join('、');
    }
    return '';
  }

  function validateRuleConfig(rule) {
    if (!rule) return '提醒规则不存在';
    var title = String(rule.templateTitle || '').trim();
    var body = String(rule.templateBody || '').trim();
    if (!title) return '请填写消息标题';
    if (!body) return '请填写消息模板内容';

    var allowed = Array.isArray(rule.allowedVars) ? rule.allowedVars.slice() : [];
    (rule.optionalFields || []).forEach(function (f) {
      var tok = '{' + f + '}';
      if (allowed.indexOf(tok) === -1) allowed.push(tok);
    });
    var used = extractPlaceholders(title + ' ' + body);
    var unknown = used.filter(function (v) { return allowed.indexOf(v) === -1; });
    if (unknown.length) {
      return '包含不支持的字段：' + unknown.join('、');
    }

    if (rule.audience === 'patient') {
      var hits = findRestrictedTerms(title + ' ' + body);
      if (hits.length) {
        return '患者提醒模板不能包含病种、诊断或用药建议词：' + hits.join('、');
      }
      var hasWechat = Boolean(rule.channels && rule.channels.wechat_subscribe && rule.wechatTemplateStatus !== 'unavailable');
      var hasSms = Boolean(rule.channels && rule.channels.sms);
      if (!hasWechat && !hasSms) {
        return '请至少启用一种可用的患者发送渠道';
      }
      if (rule.id === 'pat_revisit') {
        var leadStr = String(rule.planDaysBefore == null ? '' : rule.planDaysBefore).trim();
        if (!/^\d+$/.test(leadStr) || Number(leadStr) < 1 || Number(leadStr) > 30) {
          return '复诊提前天数请填写 1 至 30 的整数';
        }
        if (!/^\d{2}:\d{2}$/.test(String(rule.sendTime || ''))) {
          return '请选择有效的发送时间';
        }
      } else if (rule.id === 'pat_followup') {
        var nodes = normalizeFollowupNodes(rule);
        if (!nodes.length) return '请至少添加一条随访提醒时间';
        var seenKey = {};
        for (var i = 0; i < nodes.length; i++) {
          var dStr = String(nodes[i].dayOffset == null ? '' : nodes[i].dayOffset).trim();
          var tStr = String(nodes[i].time || '').trim();
          if (!/^\d+$/.test(dStr) || Number(dStr) < 1 || Number(dStr) > 365) {
            return '随访天数请填写 1 至 365 的正整数';
          }
          if (!/^\d{2}:\d{2}$/.test(tStr)) {
            return '请为每条随访节点选择有效的发送时间';
          }
          var dupKey = Number(dStr) + '@' + tStr;
          if (seenKey[dupKey]) {
            return '存在重复的随访时间节点（就诊后第 ' + Number(dStr) + ' 天 ' + tStr + '），请修改或删除重复项';
          }
          seenKey[dupKey] = true;
        }
      } else {
        var hasTrig = (rule.triggers || []).some(function (t) { return t.checked; });
        if (!hasTrig) return '请至少选择一个发送时间';
      }
    } else {
      if (!rule.channels || (!rule.channels.wecom && !rule.channels.inapp)) {
        return '请至少选择一种发送方式';
      }
      var hasRole = Array.isArray(rule.recipients) && rule.recipients.length > 0;
      var hasGroup = Array.isArray(rule.wecomGroupIds) && rule.wecomGroupIds.length > 0;
      if (rule.channels.inapp && !hasRole) {
        return '开启站内通知时，请至少选择一个接收角色';
      }
      if (rule.channels.wecom) {
        if (!hasGroup) return '开启企业微信通知时，请至少选择一个通知群';
        var wcErr = validateWecomTemplate(rule);
        if (wcErr) return wcErr;
        if (rule.id === 'staff_low_review') {
          var allGroups = getAuthorizedWecomGroups();
          var invalidGrp = (rule.wecomGroupIds || []).some(function (gid) {
            var g = allGroups.filter(function (x) { return x.id === Number(gid); })[0];
            return g && !g.isManagerGroup;
          });
          if (invalidGrp) {
            return '低分评价提醒仅允许发送至已确认的管理群，不可广播到普通员工群';
          }
        }
      }
      if (!hasRole && !hasGroup) {
        return '请至少选择一个接收角色或通知群';
      }
    }
    return '';
  }

  // ==================== 双向同步：规则 wecomGroupIds <-> 通知群 remindRuleIds ====================
  function syncGroupsFromRule(rule, nst) {
    if (!rule || rule.audience !== 'staff') return;
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    var selectedIds = Array.isArray(rule.wecomGroupIds) ? rule.wecomGroupIds.map(Number) : [];
    (nst.wecomWebhooks || []).forEach(function (g) {
      if (allowedIds.indexOf(Number(g.storeId)) === -1) return;
      if (!Array.isArray(g.remindRuleIds)) g.remindRuleIds = [];
      var has = g.remindRuleIds.indexOf(rule.id) > -1;
      var shouldHave = selectedIds.indexOf(Number(g.id)) > -1;
      if (shouldHave && !has) g.remindRuleIds.push(rule.id);
      if (!shouldHave && has) g.remindRuleIds = g.remindRuleIds.filter(function (rid) { return rid !== rule.id; });
      g.remindType = g.remindRuleIds.map(function (rid) {
        var r = getRuleById(rid, nst);
        return r ? r.categoryName : rid;
      }).join('、') || '未绑定';
    });
  }

  function syncRulesFromGroup(group, nst) {
    if (!group) return;
    var gid = Number(group.id);
    var selectedRuleIds = Array.isArray(group.remindRuleIds) ? group.remindRuleIds : [];
    getStaffRules(nst).forEach(function (r) {
      if (!Array.isArray(r.wecomGroupIds)) r.wecomGroupIds = [];
      var has = r.wecomGroupIds.indexOf(gid) > -1;
      var shouldHave = selectedRuleIds.indexOf(r.id) > -1;
      if (shouldHave && !has) r.wecomGroupIds.push(gid);
      if (!shouldHave && has) r.wecomGroupIds = r.wecomGroupIds.filter(function (x) { return Number(x) !== gid; });
    });
    group.remindType = selectedRuleIds.map(function (rid) {
      var r = getRuleById(rid, nst);
      return r ? r.categoryName : rid;
    }).join('、') || '未绑定';
  }

  // ==================== 纯函数调度与规则校验引擎（可供浏览器端与自动化验证直接调用） ====================
  function evaluatePatientNotificationPlan(opts) {
    var o = opts || {};
    var rule = o.rule || getRuleById(o.ruleId || 'pat_followup');
    var nodes = Array.isArray(o.nodes) ? o.nodes : (rule && rule.id === 'pat_followup'
      ? normalizeFollowupNodes(rule).map(function (n) {
        var c = computeFollowupNodeDate(o.visitCompletedDate || window.AppStore.getBeijingToday(), n.dayOffset, n.time);
        return { key: 'day_' + n.dayOffset + '_' + n.time, label: '就诊后第 ' + n.dayOffset + ' 天 ' + n.time, sendDate: c.sendDate, sendDateTime: c.sendDateTime };
      })
      : (rule && rule.triggers || []).filter(function (t) { return t.checked; }).map(function (t) {
        return { key: t.id, label: t.label, sendDate: o.visitDate || window.AppStore.getBeijingToday(), sendDateTime: (o.visitDate || window.AppStore.getBeijingToday()) + ' 10:00' };
      }));

    var remainingAuth = o.authRejected ? 0 : Math.max(0, parseInt(o.patientAuthCount, 10) || 0);
    var existingSent = Array.isArray(o.existingSentKeys) ? o.existingSentKeys.slice() : [];
    var seenInBatch = {};
    var deliveries = [];
    var patientDeliveredCount = 0;
    var staffFollowupSuggested = false;

    nodes.forEach(function (node) {
      var dedupeKey = [o.eventId || 'evt_1', node.key, o.targetKey || 'patient_1', node.sendDate || ''].join('::');

      if (o.hasPlan === false) {
        deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'none', status: 'skipped', reason: '无随访计划，跳过不发送' });
        return;
      }
      if (o.planCancelled || o.planRescheduled || o.taskCompleted) {
        deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'none', status: 'skipped', reason: '预约已取消、改期或随访已完成，撤销过期节点' });
        return;
      }
      if (existingSent.indexOf(dedupeKey) > -1 || seenInBatch[dedupeKey]) {
        deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'none', status: 'skipped', reason: '同业务记录同日同节点已处理，去重跳过' });
        return;
      }
      seenInBatch[dedupeKey] = true;

      var wechatEnabled = Boolean(rule && rule.channels && rule.channels.wechat_subscribe);
      var smsEnabled = Boolean(rule && rule.channels && rule.channels.sms);
      var templateAvailable = o.templateAvailable !== false && (!rule || rule.wechatTemplateStatus !== 'unavailable');

      if (wechatEnabled) {
        if (!templateAvailable) {
          if (smsEnabled && o.smsAvailable && o.hasPhone) {
            deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'sms', status: o.isDemo === false ? 'submitted' : 'simulated', reason: '微信缺模板，按启用规则补发短信' });
            patientDeliveredCount += 1;
          } else {
            deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'wechat_subscribe', status: 'no_template', reason: '缺少可用微信小程序订阅模板，且无可用短信补发' });
            staffFollowupSuggested = true;
          }
          return;
        }
        if (remainingAuth > 0) {
          // 一次性订阅单次授权严格只消费 1 条
          remainingAuth -= 1;
          deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'wechat_subscribe', status: o.isDemo === false ? 'submitted' : 'simulated', reason: '已消费 1 次一次性订阅授权' });
          patientDeliveredCount += 1;
          return;
        }
        // 微信未授权（含一次授权后第 2 个节点或用户拒绝授权）
        if (smsEnabled && o.smsAvailable && o.hasPhone) {
          deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'sms', status: o.isDemo === false ? 'submitted' : 'simulated', reason: o.authRejected ? '患者拒绝订阅授权（不影响预约），按规则补发短信' : '一次性授权已用尽，按规则补发短信' });
          patientDeliveredCount += 1;
        } else {
          deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'wechat_subscribe', status: 'unauthorized', reason: o.authRejected ? '患者拒绝订阅授权（预约不受影响），无可用短信补发' : '缺少本次节点的一次性订阅授权，不可复用前次授权' });
          staffFollowupSuggested = true;
        }
        return;
      }

      if (smsEnabled && o.smsAvailable && o.hasPhone) {
        deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'sms', status: o.isDemo === false ? 'submitted' : 'simulated', reason: '按已启用短信通道发送' });
        patientDeliveredCount += 1;
      } else {
        deliveries.push({ nodeKey: node.key, sendDateTime: node.sendDateTime, channel: 'none', status: 'failed', reason: '无可用患者发送通道，已记录原因并可交由有权员工跟进（员工提醒不计入患者送达）' });
        staffFollowupSuggested = true;
      }
    });

    return {
      // 用户拒绝订阅授权绝对不能阻断预约下单
      bookingAllowed: true,
      deliveries: deliveries,
      patientDeliveredCount: patientDeliveredCount,
      staffFollowupSuggested: staffFollowupSuggested
    };
  }

  function evaluateStaffWecomDispatch(opts) {
    var o = opts || {};
    var nst = o.notifyState || getNotifyState();
    var rule = getRuleById(o.ruleId, nst);
    if (!rule || rule.audience !== 'staff' || !rule.enabled) {
      return { triggered: false, reason: '规则未启用或不存在', targetGroups: [], payload: '', patientDeliveredCount: 0 };
    }
    if (rule.id === 'staff_low_review') {
      var threshold = typeof rule.lowReviewMaxScore === 'number' ? rule.lowReviewMaxScore : 3;
      if (typeof o.rating !== 'number' || o.rating > threshold) {
        return { triggered: false, reason: '评分 ' + o.rating + ' 分高于低分提醒阈值（<=' + threshold + '分），不触发', targetGroups: [], payload: '', patientDeliveredCount: 0 };
      }
    }
    var targetStoreId = Number(o.storeId);
    var groups = (nst.wecomWebhooks || []).filter(function (g) {
      if (g.status !== 1) return false;
      if (Number(g.storeId) !== targetStoreId) return false; // 严格跨门店隔离，绝不串群
      var bound = Array.isArray(g.remindRuleIds) && g.remindRuleIds.indexOf(rule.id) > -1;
      if (!bound) return false;
      if (rule.id === 'staff_low_review' && !g.isManagerGroup) return false; // 低分仅发已确认管理群
      return true;
    });
    var store = window.AppStore.getStore(targetStoreId);
    var payload = renderWecomPreviewText(rule, { store: store });
    if (typeof o.rating === 'number') {
      payload = payload.replace(/2分评价/g, o.rating + '分评价');
    }
    return {
      triggered: groups.length > 0,
      reason: groups.length ? '命中当前门店已绑定企微群（演示环境仅模拟，不外发真实群）' : (rule.id === 'staff_low_review' ? '当前门店无已确认管理群，不向普通群广播' : '当前门店未绑定启用群'),
      targetGroups: groups.map(function (g) { return { id: g.id, storeId: g.storeId, groupName: g.groupName, isManagerGroup: Boolean(g.isManagerGroup) }; }),
      payload: payload,
      status: groups.length ? 'simulated' : 'skipped',
      // 员工通知永远不计入患者送达
      patientDeliveredCount: 0
    };
  }

  function startEditingRule(rule) {
    ui.editingRuleId = rule.id;
    ui.draft = JSON.parse(JSON.stringify(rule));
    if (ui.draft.id === 'pat_followup') {
      normalizeFollowupNodes(ui.draft);
      ui.selectedFollowupNodeIdx = 0;
      if (!ui.followupBaseDate) ui.followupBaseDate = window.AppStore.getBeijingToday();
    }
    ui.dirty = false;
    if (rule.audience === 'patient') {
      ui.previewChannel = (rule.channels && rule.channels.wechat_subscribe) ? 'wechat_subscribe' : 'sms';
    } else {
      ui.previewChannel = (rule.channels && rule.channels.wecom) ? 'wecom' : 'inapp';
    }
  }

  function confirmDiscardIfDirty() {
    if (!ui.dirty) return true;
    return window.confirm('当前提醒配置尚未保存，确认放弃未保存的修改？');
  }

  // ==================== Tab 1: 提醒设置 ====================
  function renderAutoTab(nst) {
    var rules = Array.isArray(nst.rules) ? nst.rules : [];
    if (!rules.length) {
      return '<div class="admin-card"><div class="empty-cell">暂无已配置的提醒规则</div></div>';
    }

    var patientRules = rules.filter(function (r) { return r.audience === 'patient'; });
    var staffRules = rules.filter(function (r) { return r.audience === 'staff'; });

    var curRule = ui.editingRuleId ? rules.filter(function (r) { return r.id === ui.editingRuleId; })[0] : null;
    if (!curRule) {
      ui.editingRuleId = null;
      ui.draft = null;
      ui.dirty = false;
    }

    var scope = nst.wechatAppIdScope || {};
    var platMeta = scope.platformMiniapp || { name: '百医可依平台小程序', appIdStatus: '待核验', templateAuthStatus: '待核验' };
    var orgMeta = scope.orgMiniapp || { name: '机构独立小程序', appIdStatus: '待核验', templateAuthStatus: '待核验' };

    var channelStripHtml = ''
      + '<div class="notify-verify-strip">'
      + '  <div class="notify-verify-item">'
      + '    <div class="notify-verify-title">' + esc(platMeta.name) + ' <span class="tag tag-amber">' + esc(platMeta.appIdStatus) + '</span></div>'
      + '    <div class="notify-verify-sub">AppID、类目与订阅模板需逐项核验，禁止与机构独立小程序跨 AppID 复用用户标识或订阅记录。</div>'
      + '  </div>'
      + '  <div class="notify-verify-item">'
      + '    <div class="notify-verify-title">' + esc(orgMeta.name) + ' <span class="tag tag-amber">' + esc(orgMeta.templateAuthStatus) + '</span></div>'
      + '    <div class="notify-verify-sub">一次性订阅单次授权仅可发送 1 条，用户拒绝不影响预约；各发送节点独立判断。</div>'
      + '  </div>'
      + '  <div class="notify-verify-item">'
      + '    <div class="notify-verify-title">短信与企业微信 <span class="tag tag-gray">原型演示 / 待接入网关</span></div>'
      + '    <div class="notify-verify-sub">短信仅在渠道已开通且满足条件时补发；员工群提醒不计入患者送达。</div>'
      + '  </div>'
      + '</div>';

    function renderGroupTable(title, subTip, list, isStaff) {
      if (!list.length) {
        return '<div class="admin-card" style="margin-bottom:12px;">'
          + '<div class="admin-card-header"><h3 class="page-section-title">' + esc(title) + '</h3></div>'
          + '<div class="empty-cell">暂无规则</div></div>';
      }
      var rows = list.map(function (r) {
        var editing = ui.editingRuleId === r.id;
        return '<tr class="' + (editing ? 'row-editing' : '') + '">'
          + '<td><strong>' + esc(r.categoryName) + '</strong>'
          + (isStaff && r.wecomTemplateId ? ' <span class="tag tag-gray" style="font-size:10px;">' + esc(r.wecomTemplateId) + '</span>' : '')
          + '<div style="font-size:11.5px;color:#64748B;margin-top:2px;">' + esc(r.shortDesc || '') + '</div></td>'
          + '<td style="font-size:12px;color:#334155;">' + esc(summarizeTiming(r)) + '</td>'
          + '<td style="font-size:12px;color:#334155;">' + esc(summarizeChannels(r)) + '</td>'
          + '<td class="col-center"><label class="switch"><input type="checkbox" data-toggle-rule="' + esc(r.id) + '" ' + (r.enabled ? 'checked' : '') + ' aria-label="启用' + esc(r.categoryName) + '"><span class="switch-slider"></span></label></td>'
          + '<td class="col-center" style="white-space:nowrap;">'
          + '  <button type="button" class="btn btn-sm ' + (editing ? 'btn-primary' : 'btn-soft-primary') + '" data-edit-rule="' + esc(r.id) + '">' + (editing ? '编辑中' : '编辑') + '</button>'
          + (isStaff ? ' <button type="button" class="btn btn-sm btn-outline" data-open-wecom-tpl="' + esc(r.id) + '">企微模板</button>' : '')
          + '</td>'
          + '</tr>';
      }).join('');

      return '<div class="admin-card" style="margin-bottom:12px;">'
        + '  <div class="admin-card-header" style="margin-bottom:8px;">'
        + '    <div><h3 class="page-section-title">' + esc(title) + '</h3>'
        + '      <div style="font-size:11.5px;color:#64748B;margin-top:2px;">' + esc(subTip) + '</div></div>'
        + (isStaff ? '<button type="button" class="btn btn-sm btn-outline" id="jumpToWecomTabBtn">前往企业微信通知 ›</button>' : '')
        + '  </div>'
        + '  <div class="table-scroll-wrap">'
        + '    <table class="admin-table">'
        + '      <thead><tr><th style="width:27%;">提醒名称</th><th>发送时间 / 触发条件</th><th style="width:21%;">发送方式</th><th class="col-center" style="width:72px;">状态</th><th class="col-center" style="width:' + (isStaff ? '148px' : '84px') + ';">操作</th></tr></thead>'
        + '      <tbody>' + rows + '</tbody>'
        + '    </table>'
        + '  </div>'
        + '</div>';
    }

    var editorSectionHtml = ui.draft ? renderRuleEditor(ui.draft, nst) : '';

    return channelStripHtml
      + renderGroupTable('患者提醒', '微信小程序订阅消息按对应模板及用户授权发送；短信仅在渠道已开通、模板可用且机构启用时补发。', patientRules, false)
      + renderGroupTable('员工提醒', '支持企业微信内部群推送与站内通知；站内文案与企微群模板分开保存，同事件仅调度一次。', staffRules, true)
      + editorSectionHtml;
  }

  function renderFollowupEditorBlock(draft) {
    var nodes = normalizeFollowupNodes(draft);
    if (ui.selectedFollowupNodeIdx >= nodes.length) ui.selectedFollowupNodeIdx = Math.max(0, nodes.length - 1);
    var modeKey = draft.followupServiceMode || 'phone_only';
    var stores = window.AppStore.getAuthorizedStores();
    var previewStore = getFollowupPreviewStore();
    var previewCalc = renderFollowupCopy(draft, nodes[ui.selectedFollowupNodeIdx], previewStore);

    var nodeRowsHtml = nodes.map(function (n, idx) {
      var isSel = idx === ui.selectedFollowupNodeIdx;
      var c = computeFollowupNodeDate(ui.followupBaseDate || window.AppStore.getBeijingToday(), n.dayOffset, n.time);
      return '<div class="followup-node-row' + (isSel ? ' active' : '') + '" data-followup-row="' + idx + '">'
        + '  <button type="button" class="followup-node-radio' + (isSel ? ' active' : '') + '" data-select-followup-node="' + idx + '" title="在右侧预览此节点">' + (isSel ? '预览中' : '预览') + '</button>'
        + '  <span style="font-size:12.5px;color:#334155;">就诊后第</span>'
        + '  <input type="number" min="1" max="365" step="1" class="form-control rect" data-followup-day="' + idx + '" value="' + esc(n.dayOffset) + '" style="width:66px;text-align:center;" aria-label="随访天数">'
        + '  <span style="font-size:12.5px;color:#334155;">天</span>'
        + '  <input type="time" class="form-control rect" data-followup-time="' + idx + '" value="' + esc(n.time || '10:00') + '" style="width:106px;" aria-label="发送时刻">'
        + '  <span class="followup-node-date-chip">预计 ' + esc(c.sendDateTime) + '</span>'
        + (nodes.length > 1 ? '<button type="button" class="btn btn-sm btn-outline" data-del-followup-node="' + idx + '" style="margin-left:auto;">删除</button>' : '')
        + '</div>';
    }).join('');

    var serviceModeCardsHtml = Object.keys(FOLLOWUP_SERVICE_MODES).map(function (k) {
      var m = FOLLOWUP_SERVICE_MODES[k];
      var active = modeKey === k;
      return '<label class="followup-mode-card' + (active ? ' active' : '') + '">'
        + '  <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">'
        + '    <input type="radio" name="followupServiceMode" value="' + esc(k) + '" ' + (active ? 'checked' : '') + '>'
        + '    <strong style="font-size:12.5px;color:#1E293B;">' + esc(m.label) + '</strong>'
        + '    <span class="tag ' + (active ? 'tag-blue' : 'tag-gray') + '" style="margin-left:auto;font-size:10.5px;">' + esc(m.actionLabel) + '</span>'
        + '  </div>'
        + '  <div style="font-size:11.5px;color:#64748B;line-height:1.45;">' + esc(m.desc) + '</div>'
        + '</label>';
    }).join('');

    return '<div class="form-row"><div class="form-label-cell">提醒时间：</div>'
      + '  <div>'
      + '    <div class="compliance-guard-box" style="margin-bottom:8px;"><strong>发送原则：</strong>仅提醒已安排随访的患者。没有随访计划，不发送。<br>以实际完成就诊日期为第 0 天，按门店当地自然日计算；已有单独约定日期的计划按计划执行，同节点不重复生成；已完成、已取消或无计划自动跳过。</div>'
      + '    <div class="followup-node-list" id="followupNodeList">' + nodeRowsHtml + '</div>'
      + '    <div style="display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap;">'
      + '      <button type="button" class="btn btn-sm btn-soft-primary" id="addFollowupNodeBtn">＋ 添加提醒时间</button>'
      + '      <span style="font-size:11.5px;color:#64748B;">点击任意时间行可立即切换右侧预览的预计发送时间</span>'
      + '    </div>'
      + '  </div></div>'
      + '<div class="form-row"><div class="form-label-cell">实际服务方式：</div>'
      + '  <div>'
      + '    <div class="followup-mode-grid">' + serviceModeCardsHtml + '</div>'
      + (previewCalc.missingActionWarning ? '<div class="compliance-error-box" style="margin-top:8px;">' + esc(previewCalc.missingActionWarning) + '</div>' : '')
      + '  </div></div>'
      + '<div class="form-row"><div class="form-label-cell">预览校准条件：</div>'
      + '  <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;">'
      + '    <span>基准就诊完成日（第 0 天）：</span>'
      + '    <input type="date" class="form-control rect" id="followupBaseDateInp" value="' + esc(ui.followupBaseDate || window.AppStore.getBeijingToday()) + '" style="width:146px;">'
      + '    <span>预览门店：</span>'
      + '    <select class="form-select rect" id="followupPreviewStoreSel" style="min-width:190px;">'
      + stores.map(function (s) {
        return '<option value="' + s.id + '" ' + (String(previewStore.id) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + (s.phone ? '' : '（未填电话）') + '</option>';
      }).join('')
      + '      <option value="__no_phone_demo__" ' + (String(previewStore.id) === '__no_phone_demo__' ? 'selected' : '') + '>模拟无电话门店（校验隐藏拨号）</option>'
      + '    </select>'
      + '  </div></div>';
  }

  function renderWechatTemplateMappingBlock(draft) {
    var status = draft.wechatTemplateStatus || 'pending_verification';
    var mapping = Array.isArray(draft.wechatFieldMapping) ? draft.wechatFieldMapping : [];
    var allowedVars = Array.isArray(draft.allowedVars) ? draft.allowedVars : [];

    var tplOptions = ''
      + '<option value="pending_verification" ' + (status === 'pending_verification' ? 'selected' : '') + '>' + esc(draft.categoryName) + '标准模板（' + esc(draft.wechatTemplateCode || '待核验') + ' · 待核验）</option>'
      + '<option value="unavailable" ' + (status === 'unavailable' ? 'selected' : '') + '>无适用模板（暂停该场景微信订阅消息）</option>';

    var rowsHtml = mapping.map(function (m, idx) {
      var opts = allowedVars.slice();
      if (m.source && opts.indexOf(m.source) === -1) opts.unshift(m.source);
      return '<tr>'
        + '<td><code style="font-size:11.5px;">' + esc(m.key) + '</code></td>'
        + '<td>' + esc(m.label) + '</td>'
        + '<td><select class="form-select rect" data-wx-map-idx="' + idx + '" style="width:100%;height:28px;font-size:12px;">'
        + opts.map(function (o) { return '<option value="' + esc(o) + '" ' + (m.source === o ? 'selected' : '') + '>' + esc(o) + '</option>'; }).join('')
        + '</select></td>'
        + '<td style="color:#64748B;font-size:11.5px;">≤ ' + esc(m.maxLen || 20) + ' 字</td>'
        + '</tr>';
    }).join('');

    return '<div class="wx-mapping-box">'
      + '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap;">'
      + '    <strong style="font-size:12.5px;color:#1E293B;">微信小程序订阅模板与字段映射</strong>'
      + '    <span class="tag ' + (status === 'unavailable' ? 'tag-red' : 'tag-amber') + '">' + (status === 'unavailable' ? '无适用模板（仅禁用本场景微信）' : '待核验 · 一次性订阅') + '</span>'
      + '  </div>'
      + '  <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">'
      + '    <span style="font-size:12px;color:#475569;">选择模板：</span>'
      + '    <select class="form-select rect" id="wxTplStatusSel" style="flex:1;min-width:240px;">' + tplOptions + '</select>'
      + '  </div>'
      + (status === 'unavailable'
        ? '<div class="compliance-error-box" style="margin-top:0;">当前场景未匹配到已获准的小程序订阅模板，已自动禁用本场景微信订阅选项（不影响其他场景与短信渠道）。</div>'
        : '<div class="table-scroll-wrap" style="margin-bottom:6px;">'
          + '  <table class="admin-table" style="font-size:12px;"><thead><tr><th style="width:82px;">模板键名</th><th style="width:94px;">字段说明</th><th>匹配数据来源</th><th style="width:68px;">长度限制</th></tr></thead>'
          + '  <tbody>' + (rowsHtml || '<tr><td colspan="4" class="empty-cell">待核验微信模板字段</td></tr>') + '</tbody></table>'
          + '</div>'
          + '<div style="font-size:11.5px;color:#64748B;">跳转页面：<code>' + esc(draft.wechatTargetPage || 'pages/index/index') + '</code> · 微信订阅消息按获准模板字段填充，不可自由改写模板句式；右侧展示「文案示例」。</div>')
      + '</div>';
  }

  function renderRuleEditor(draft, nst) {
    var timingHtml = '';
    var channelHtml = '';
    var extraBodyHtml = '';
    var authGroups = getAuthorizedWecomGroups().filter(function (w) { return w.status === 1; });

    if (draft.audience === 'patient') {
      if (draft.id === 'pat_revisit') {
        timingHtml = '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;">'
          + '<span>复诊登记日期前</span>'
          + '<input type="number" min="1" max="30" step="1" class="form-control rect" id="ruleRevisitDays" value="' + esc(draft.planDaysBefore) + '" style="width:72px;">'
          + '<span>天，于</span>'
          + '<input type="time" class="form-control rect" id="ruleSendTime" value="' + esc(draft.sendTime || '09:30') + '" style="width:110px;">'
          + '<span>发送</span>'
          + '</div>'
          + '<div class="form-hint">以订单或就诊记录中已登记的复诊日期为准，无复诊登记不发送；与诊后随访分开管理。</div>';
      } else if (draft.id === 'pat_followup') {
        timingHtml = ''; // rendered via renderFollowupEditorBlock
      } else {
        timingHtml = (draft.triggers || []).map(function (t) {
          return '<label class="checkbox-label" style="display:flex;margin-bottom:6px;">'
            + '<input type="checkbox" data-rule-trig="' + esc(t.id) + '" ' + (t.checked ? 'checked' : '') + '> ' + esc(t.label)
            + ' <span style="font-size:11px;color:#94A3B8;margin-left:6px;">（单独校验一次订阅授权）</span>'
            + '</label>';
        }).join('');
      }

      var wxUnavailable = draft.wechatTemplateStatus === 'unavailable';
      var smsHint = nst.smsBalance <= 0
        ? '<span class="tag tag-red" style="margin-left:4px;">演示余量不足</span>'
        : '<span style="font-size:11.5px;color:#64748B;">（演示余量 ' + nst.smsBalance + ' 条 · 待接入短信网关）</span>';

      channelHtml = '<div class="checkbox-group">'
        + '<label class="checkbox-label" style="' + (wxUnavailable ? 'opacity:.55;' : '') + '"><input type="checkbox" id="chWechat" ' + (!wxUnavailable && draft.channels && draft.channels.wechat_subscribe ? 'checked' : '') + ' ' + (wxUnavailable ? 'disabled' : '') + '> 微信订阅消息 <span class="tag tag-amber" style="font-size:10px;margin-left:4px;">待核验</span></label>'
        + '<label class="checkbox-label"><input type="checkbox" id="chSms" ' + (draft.channels && draft.channels.sms ? 'checked' : '') + '> 短信补发 ' + smsHint + '</label>'
        + '</div>'
        + '<div class="form-hint">短信仅在渠道已开通、模板可用、满足发送条件且机构启用时补发；无可用通道时记录原因并交由有权员工跟进，不计入患者送达。</div>';

      extraBodyHtml = renderWechatTemplateMappingBlock(draft);
    } else {
      timingHtml = '<div style="padding-top:6px;font-size:12.5px;color:#334155;">' + esc(draft.triggerSummary || '-') + '</div>';
      channelHtml = '<div class="checkbox-group">'
        + '<label class="checkbox-label"><input type="checkbox" id="chWecom" ' + (draft.channels && draft.channels.wecom ? 'checked' : '') + '> 企业微信内部群</label>'
        + '<label class="checkbox-label"><input type="checkbox" id="chInapp" ' + (draft.channels && draft.channels.inapp ? 'checked' : '') + '> 站内通知（可定向角色/指定人员）</label>'
        + '</div>';
    }

    var staffRecipientHtml = '';
    if (draft.audience === 'staff') {
      var isLowReview = draft.id === 'staff_low_review';
      var boundGroupObjs = authGroups.filter(function (g) { return (draft.wecomGroupIds || []).indexOf(g.id) > -1; });
      staffRecipientHtml = '<div class="form-row"><div class="form-label-cell">站内接收角色：</div>'
        + '<div class="checkbox-group">'
        + STAFF_ROLES.map(function (role) {
          var checked = (draft.recipients || []).indexOf(role) > -1;
          return '<label class="checkbox-label"><input type="checkbox" name="staffRole" value="' + esc(role) + '" ' + (checked ? 'checked' : '') + '> ' + esc(role) + '</label>';
        }).join('')
        + '</div></div>'
        + '<div class="form-row"><div class="form-label-cell">企业微信群：</div>'
        + '<div>'
        + (authGroups.length
          ? '<div class="checkbox-group">' + authGroups.map(function (g) {
            var disabledLow = isLowReview && !g.isManagerGroup;
            var checked = !disabledLow && (draft.wecomGroupIds || []).indexOf(g.id) > -1;
            return '<label class="checkbox-label" style="' + (disabledLow ? 'opacity:.5;' : '') + '">'
              + '<input type="checkbox" name="staffWecomGrp" value="' + g.id + '" ' + (checked ? 'checked' : '') + ' ' + (disabledLow ? 'disabled' : '') + '> '
              + esc(g.groupName) + '（' + esc(window.AppStore.getStoreName(g.storeId)) + '）'
              + (g.isManagerGroup ? ' <span class="tag tag-amber" style="font-size:10px;">管理群</span>' : '')
              + (disabledLow ? ' <span style="font-size:11px;color:#94A3B8;">非管理群不可收低分</span>' : '')
              + '</label>';
          }).join('') + '</div>'
          : '<div class="form-hint">当前授权门店暂无已启用的企业微信群，可在「企业微信通知」中配置。</div>')
        + (isLowReview ? '<div class="form-hint" style="color:#B45309;">低分评价（≤3分）仅发送给已确认的管理群或有权负责人；无管理群时不向普通群广播。</div>' : '')
        + '</div></div>'
        + '<div class="form-row"><div class="form-label-cell">企微群模板：</div>'
        + '  <div class="wecom-linked-card">'
        + '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;flex-wrap:wrap;">'
        + '      <div><strong>' + esc(draft.wecomTemplateTitle || draft.categoryName) + '</strong> <span class="tag tag-gray" style="font-size:10px;">' + esc(draft.wecomTemplateId || '') + '</span></div>'
        + '      <div style="display:flex;gap:6px;">'
        + '        <button type="button" class="btn btn-sm btn-soft-primary" id="editLinkedWecomTplBtn">编辑企微模板</button>'
        + '        <button type="button" class="btn btn-sm btn-outline" id="gotoWecomManageBtn">管理通知群</button>'
        + '      </div>'
        + '    </div>'
        + '    <div style="font-size:12px;color:#334155;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:7px;padding:8px 10px;white-space:pre-wrap;line-height:1.55;">' + esc(renderWecomPreviewText(draft, { store: boundGroupObjs[0] ? window.AppStore.getStore(boundGroupObjs[0].storeId) : null })) + '</div>'
        + '    <div style="font-size:11px;color:#64748B;margin-top:5px;">与「企业微信通知 → 消息模板」共用同一规则与模板 ID，站内文案与企微文案分开保存。</div>'
        + '  </div>'
        + '</div>';
    }

    var allowedVars = Array.isArray(draft.allowedVars) ? draft.allowedVars : [];
    var validationMsg = validateRuleConfig(draft);

    var copySectionTitle = draft.audience === 'patient' ? '短信模板文案：' : '站内通知正文：';
    var titleSectionLabel = draft.audience === 'patient' ? '患者消息标题：' : '站内通知标题：';

    return '<div class="notify-main-grid" id="ruleEditorPanel">'
      + '<div class="reminder-editor-card">'
      + '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid #EEF2F7;">'
      + '    <div><strong style="font-size:14px;">编辑：' + esc(draft.categoryName) + '</strong>' + (ui.dirty ? ' <span class="tag tag-amber">有未保存修改</span>' : '') + '</div>'
      + '    <div style="display:flex;align-items:center;gap:8px;">'
      + '      <span style="font-size:12px;color:#64748B;">启用</span>'
      + '      <label class="switch"><input type="checkbox" id="editorRuleEnabled" ' + (draft.enabled ? 'checked' : '') + ' aria-label="启用状态"><span class="switch-slider"></span></label>'
      + '    </div>'
      + '  </div>'
      + (draft.id === 'pat_followup'
        ? renderFollowupEditorBlock(draft)
        : '<div class="form-row"><div class="form-label-cell">发送时间：</div><div>' + timingHtml + '</div></div>')
      + '  <div class="form-row"><div class="form-label-cell">发送方式：</div><div>' + channelHtml + '</div></div>'
      + (draft.audience === 'patient' ? '<div class="form-row"><div class="form-label-cell">订阅模板：</div><div>' + extraBodyHtml + '</div></div>' : '')
      + staffRecipientHtml
      + '  <div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>' + titleSectionLabel + '</div>'
      + '    <div><input type="text" class="form-control rect" id="ruleTplTitle" value="' + esc(draft.templateTitle || '') + '" style="width:100%;"></div></div>'
      + '  <div class="form-row" style="margin-bottom:10px;"><div class="form-label-cell"><span class="req-star">*</span>' + copySectionTitle + '</div>'
      + '    <div>'
      + (draft.audience === 'patient' ? '<div style="font-size:11.5px;color:#64748B;margin-bottom:6px;">短信签名：' + esc(nst.smsSignature || '【百医可依国医馆】（示例签名，待审核）') + ' · 仅用于短信渠道，微信端按上方模板字段发送</div>' : '')
      + '      <div class="var-chip-row"><span style="font-size:11.5px;color:#64748B;">插入允许字段：</span>'
      + allowedVars.map(function (v) { return '<button type="button" class="var-chip" data-insert-var="' + esc(v) + '">' + esc(v) + '</button>'; }).join('')
      + '      </div>'
      + '      <textarea class="form-textarea" id="ruleTplBody" rows="3">' + esc(draft.templateBody || '') + '</textarea>'
      + '      <div id="ruleValidationSlot">'
      + (validationMsg ? '<div class="compliance-error-box">' + esc(validationMsg) + '</div>' : '')
      + '      </div>'
      + '    </div></div>'
      + '  <div style="display:flex;justify-content:flex-end;gap:10px;">'
      + '    <button type="button" class="btn btn-outline" id="cancelRuleEditBtn">取消</button>'
      + '    <button type="button" class="btn btn-primary" id="saveRuleConfigBtn">保存</button>'
      + '  </div>'
      + '</div>'

      + '<div class="preview-sticky-card">'
      + '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">'
      + '    <strong style="font-size:13.5px;">内容预览</strong>'
      + '    <div class="mode-seg" style="padding:2px;">'
      + (draft.audience === 'patient'
        ? '<button type="button" class="mode-seg-btn ' + (ui.previewChannel === 'wechat_subscribe' ? 'active' : '') + '" data-prev-ch="wechat_subscribe" style="padding:3px 10px;font-size:11.5px;">微信订阅消息</button>'
          + '<button type="button" class="mode-seg-btn ' + (ui.previewChannel === 'sms' ? 'active' : '') + '" data-prev-ch="sms" style="padding:3px 10px;font-size:11.5px;">短信预览</button>'
        : '<button type="button" class="mode-seg-btn ' + (ui.previewChannel === 'wecom' ? 'active' : '') + '" data-prev-ch="wecom" style="padding:3px 10px;font-size:11.5px;">企业微信</button>'
          + '<button type="button" class="mode-seg-btn ' + (ui.previewChannel === 'inapp' ? 'active' : '') + '" data-prev-ch="inapp" style="padding:3px 10px;font-size:11.5px;">站内通知</button>')
      + '    </div>'
      + '  </div>'
      + '  <div id="notifyLivePreviewWrap">' + renderLivePreviewCard(draft, ui.previewChannel) + '</div>'
      + '</div>'
      + '</div>';
  }

  function renderLivePreviewCard(draft, channel) {
    var today = window.AppStore.getBeijingToday();
    var store = window.AppStore.getAuthorizedStores()[0] || window.AppStore.getState().stores[0];

    if (draft.audience === 'staff' && channel === 'wecom') {
      var authGroups = getAuthorizedWecomGroups().filter(function (w) { return w.status === 1; });
      var targetGrp = authGroups.filter(function (g) { return (draft.wecomGroupIds || []).indexOf(g.id) > -1; })[0] || null;
      return renderWecomBubbleCard(draft, targetGrp);
    }

    if (draft.audience === 'staff' && channel === 'inapp') {
      var inappTitle = renderSampleText(draft.templateTitle);
      var inappBody = renderSampleText(draft.templateBody);
      return '<div class="wechat-mock-bg">'
        + '  <div class="wechat-time-pill">站内通知预览（与企微文案独立）</div>'
        + '  <div style="background:#FFFFFF;border-radius:10px;padding:12px;border:1px solid #DBE6FA;">'
        + '    <div style="font-weight:700;font-size:12.5px;margin-bottom:6px;">' + esc(inappTitle || '站内通知') + '</div>'
        + '    <div style="font-size:12px;color:#475569;line-height:1.55;white-space:pre-wrap;">' + esc(inappBody || '') + '</div>'
        + '  </div>'
        + '</div>';
    }

    // 随访提醒专属动态节点预览（精确计算跨年、无写死日期、无冲突日期、无未替换变量）
    if (draft.id === 'pat_followup') {
      var nodes = normalizeFollowupNodes(draft);
      var idx = Math.min(ui.selectedFollowupNodeIdx || 0, Math.max(0, nodes.length - 1));
      var activeNode = nodes[idx] || { dayOffset: 3, time: '10:00' };
      var fStore = getFollowupPreviewStore();
      var info = renderFollowupCopy(draft, activeNode, fStore);

      if (channel === 'sms') {
        var smsBody = renderSampleText(draft.templateBody || info.body, { store: fStore, followupBaseDate: info.calc.baseDate, followupNode: activeNode });
        if (info.mode.id === 'phone_only' && !info.hasPhone) smsBody = info.body;
        return '<div class="wechat-mock-bg">'
          + '  <div class="wechat-time-pill" id="followupPreviewSendTime">预计发送时间：' + esc(info.calc.sendDateTime) + '</div>'
          + '  <div style="font-size:11px;color:#64748B;text-align:center;margin:-6px 0 8px;">基准就诊完成日 ' + esc(info.calc.baseDate) + ' · 就诊后第 ' + esc(info.calc.dayOffset) + ' 天 · 短信文案示例</div>'
          + '  <div class="sms-mock-bubble">' + esc((getNotifyState().smsSignature || '【百医可依国医馆】').replace(/（.*?）/g, '')) + esc(smsBody) + '</div>'
          + '</div>';
      }

      return '<div class="wechat-mock-bg">'
        + '  <div class="wechat-time-pill" id="followupPreviewSendTime">预计发送时间：' + esc(info.calc.sendDateTime) + '</div>'
        + '  <div style="font-size:11px;color:#64748B;text-align:center;margin:-6px 0 8px;">基准就诊完成日 ' + esc(info.calc.baseDate) + ' · 就诊后第 ' + esc(info.calc.dayOffset) + ' 天 · 文案示例（待核验）</div>'
        + '  <div class="wechat-service-card">'
        + '    <div class="wx-card-head"><span>' + esc(window.AppStore.getActiveAccount().orgName) + '</span><span class="tag tag-amber" style="font-size:10px;">文案示例</span></div>'
        + '    <div class="wx-card-body">'
        + '      <div class="wx-card-title">' + esc(draft.templateTitle || info.title) + '</div>'
        + '      <div class="wx-kv-row"><span class="wx-kv-k">服务门店</span><span class="wx-kv-v">' + esc(info.store ? info.store.name : '-') + '</span></div>'
        + '      <div class="wx-kv-row"><span class="wx-kv-k">预计发送</span><span class="wx-kv-v">' + esc(info.calc.sendDateTime) + '</span></div>'
        + (info.mode.id === 'phone_only' && info.hasPhone
          ? '<div class="wx-kv-row"><span class="wx-kv-k">门店电话</span><span class="wx-kv-v">' + esc(info.store.phone) + '</span></div>'
          : '')
        + '      <div class="wx-msg-text" id="followupPreviewBodyText">' + esc(info.body) + '</div>'
        + '    </div>'
        + (info.showActionBtn
          ? '<div class="wx-card-foot" id="followupPreviewActionBtn"><span>' + esc(info.actionLabel) + '</span><span>›</span></div>'
          : '<div class="wx-card-foot" style="color:#64748B;font-weight:400;"><span>' + esc(info.mode.id === 'phone_only' ? '门店未填电话，暂不展示拨号操作' : info.actionLabel) + '</span><span></span></div>')
        + '  </div>'
        + '</div>';
    }

    var bodyText = renderSampleText(draft.templateBody);
    var titleText = renderSampleText(draft.templateTitle);

    if (channel === 'sms') {
      return '<div class="wechat-mock-bg">'
        + '  <div class="wechat-time-pill">短信预览 · 审核后可用</div>'
        + '  <div class="sms-mock-bubble">' + esc((getNotifyState().smsSignature || '【百医可依国医馆】').replace(/（.*?）/g, '')) + (bodyText ? esc(bodyText) : '<span style="color:#94A3B8;">请输入模板内容</span>') + '</div>'
        + '</div>';
    }

    var mappingRows = Array.isArray(draft.wechatFieldMapping) && draft.wechatFieldMapping.length
      ? draft.wechatFieldMapping.map(function (m) {
        return '<div class="wx-kv-row"><span class="wx-kv-k">' + esc(m.label) + '</span><span class="wx-kv-v">' + esc(renderSampleText(m.source)) + '</span></div>';
      }).join('')
      : '<div class="wx-kv-row"><span class="wx-kv-k">门店</span><span class="wx-kv-v">' + esc(store ? store.name : '-') + '</span></div>'
        + '<div class="wx-kv-row"><span class="wx-kv-k">时间</span><span class="wx-kv-v">' + esc(window.AppStore.addDaysIso(today, 1) + ' 10:00') + '</span></div>';

    return '<div class="wechat-mock-bg">'
      + '  <div class="wechat-time-pill">微信服务通知 · 文案示例（待核验）</div>'
      + '  <div class="wechat-service-card">'
      + '    <div class="wx-card-head"><span>' + esc(window.AppStore.getActiveAccount().orgName) + '</span><span class="tag tag-amber" style="font-size:10px;">文案示例</span></div>'
      + '    <div class="wx-card-body">'
      + '      <div class="wx-card-title">' + esc(titleText || '服务提醒') + '</div>'
      + mappingRows
      + '    </div>'
      + '    <div class="wx-card-foot"><span>进入小程序查看</span><span>›</span></div>'
      + '  </div>'
      + '</div>';
  }

  // ==================== Tab 2: 发送记录 ====================
  function getSmsResendState(log, nst) {
    if (!log || (log.statusCode !== 'failed' && log.statusCode !== 'unauthorized')) return { show: false, mode: 'none' };
    if (!window.AppStore.isStoreAuthorized(log.storeId)) return { show: false, mode: 'none' };
    if (log.resentLogId) return { show: false, mode: 'already_resent' };
    if (log.audience !== 'patient') return { show: false, mode: 'none' };
    if (!log.hasPhone) return { show: false, mode: 'no_phone' };

    var rule = (nst.rules || []).filter(function (r) { return r.id === log.ruleId; })[0];
    if (!rule || !rule.enabled || !rule.channels || !rule.channels.sms) {
      return { show: false, mode: 'sms_disabled' };
    }

    var logDate = String(log.time || '').slice(0, 10);
    var minValidDate = window.AppStore.addDaysIso(window.AppStore.getBeijingToday(), -7);
    if (logDate && logDate < minValidDate) {
      return { show: false, mode: 'expired' };
    }

    if (nst.smsBalance <= 0) {
      return { show: true, mode: 'no_balance', label: '短信余量不足' };
    }

    var actionLabel = log.channelCode === 'sms' ? '重新发送' : '改发短信';
    return { show: true, mode: 'action', label: actionLabel };
  }

  function renderLogsTab(nst) {
    var allowedStores = window.AppStore.getAuthorizedStores();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    if (allowedIds.length === 1) {
      ui.logFilter.storeId = String(allowedIds[0]);
    } else if (ui.logFilter.storeId !== 'all' && allowedIds.indexOf(Number(ui.logFilter.storeId)) === -1) {
      ui.logFilter.storeId = 'all';
    }

    var logs = (nst.sendLogs || []).filter(function (l) {
      if (allowedIds.indexOf(Number(l.storeId)) === -1) return false;
      if (ui.logFilter.storeId !== 'all' && Number(l.storeId) !== Number(ui.logFilter.storeId)) return false;
      if (ui.logFilter.type !== 'all' && l.ruleId !== ui.logFilter.type) return false;
      if (ui.logFilter.audience !== 'all' && l.audience !== ui.logFilter.audience) return false;
      if (ui.logFilter.channelCode !== 'all' && l.channelCode !== ui.logFilter.channelCode) return false;
      if (ui.logFilter.statusCode !== 'all' && l.statusCode !== ui.logFilter.statusCode) return false;
      if (ui.logFilter.search) {
        var kw = ui.logFilter.search.toLowerCase();
        var hay = [l.targetName, l.typeLabel, l.content, l.failReason].join(' ').toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      var cmp = String(b.time || '').localeCompare(String(a.time || ''));
      return cmp !== 0 ? cmp : (b.id - a.id);
    });

    var multiStore = allowedStores.length > 1;
    var colCount = multiStore ? 8 : 7;

    var rowsHtml = logs.length ? logs.map(function (l) {
      var stTagCls = getStatusTagClass(l.statusCode);
      var resendState = getSmsResendState(l, nst);
      var actionCell = '';
      if (resendState.mode === 'action') {
        actionCell = '<button type="button" class="btn btn-sm btn-soft-primary" data-retry-log="' + l.id + '">' + esc(resendState.label) + '</button>';
      } else if (resendState.mode === 'no_balance') {
        actionCell = '<span style="font-size:11.5px;color:#DC2626;">短信余量不足</span>';
      }
      var expanded = ui.expandedLogId === l.id;

      var mainRow = '<tr>'
        + '<td style="white-space:nowrap;color:#64748B;font-size:12px;">' + esc(l.time) + '</td>'
        + (multiStore ? '<td style="font-size:12px;">' + esc(window.AppStore.getStoreName(l.storeId)) + '</td>' : '')
        + '<td><strong>' + esc(l.typeLabel) + '</strong></td>'
        + '<td><span class="tag ' + (l.audience === 'staff' ? 'tag-amber' : 'tag-blue') + '">' + (l.audience === 'staff' ? '员工' : '患者') + '</span></td>'
        + '<td style="white-space:nowrap;">' + esc(l.targetName) + '</td>'
        + '<td><span class="tag tag-gray">' + esc(getChannelLabel(l.channelCode)) + '</span></td>'
        + '<td><span class="tag ' + stTagCls + '">' + esc(getStatusLabel(l.statusCode)) + '</span></td>'
        + '<td class="col-center" style="white-space:nowrap;">'
        + '  <div style="display:inline-flex;align-items:center;gap:6px;">'
        + '    <button type="button" class="btn btn-sm btn-outline" data-expand-log="' + l.id + '">' + (expanded ? '收起' : '详情') + '</button>'
        + actionCell
        + '  </div>'
        + '</td>'
        + '</tr>';

      if (!expanded) return mainRow;

      var detailRow = '<tr class="log-detail-row"><td colspan="' + colCount + '">'
        + '<div class="log-detail-box">'
        + '  <div><strong>消息正文：</strong>' + esc(l.content || '-') + '</div>'
        + (l.failReason ? '<div style="margin-top:4px;color:#DC2626;"><strong>状态说明：</strong>' + esc(l.failReason) + '</div>' : '')
        + (l.sourceLogId ? '<div style="margin-top:4px;color:#64748B;">关联原记录：#' + l.sourceLogId + '</div>' : '')
        + (l.resentLogId ? '<div style="margin-top:4px;color:#64748B;">已提交重发记录：#' + l.resentLogId + '</div>' : '')
        + '</div>'
        + '</td></tr>';
      return mainRow + detailRow;
    }).join('') : '<tr><td colspan="' + colCount + '" class="empty-cell">暂无发送记录</td></tr>';

    var storeSelectHtml = multiStore
      ? '<div class="filter-item"><span class="filter-label">门店</span><select class="form-select" id="logStoreSel"><option value="all">全部授权门店</option>'
        + allowedStores.map(function (s) {
          return '<option value="' + s.id + '" ' + (String(ui.logFilter.storeId) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('') + '</select></div>'
      : '';

    return '<div class="admin-card">'
      + '  <div class="compliance-guard-box" style="margin-bottom:12px;">状态严格区分「未授权、缺模板、跳过、待发送、接口已受理、发送失败、模拟测试」。当前为本地演示环境，不代表真实微信/短信/企微已送达；员工通知不计入患者送达。</div>'
      + '  <div class="filter-bar">'
      + storeSelectHtml
      + '    <div class="filter-item"><span class="filter-label">提醒类型</span><select class="form-select" id="logTypeSel"><option value="all">全部类型</option>'
      + (nst.rules || []).map(function (r) {
        return '<option value="' + esc(r.id) + '" ' + (ui.logFilter.type === r.id ? 'selected' : '') + '>' + esc(r.categoryName) + '</option>';
      }).join('')
      + '    </select></div>'
      + '    <div class="filter-item"><span class="filter-label">对象</span><select class="form-select" id="logAudSel"><option value="all">全部</option><option value="patient" ' + (ui.logFilter.audience === 'patient' ? 'selected' : '') + '>患者</option><option value="staff" ' + (ui.logFilter.audience === 'staff' ? 'selected' : '') + '>员工</option></select></div>'
      + '    <div class="filter-item"><span class="filter-label">发送方式</span><select class="form-select" id="logChSel"><option value="all">全部方式</option>'
      + Object.keys(CHANNEL_LABELS).map(function (code) {
        return '<option value="' + code + '" ' + (ui.logFilter.channelCode === code ? 'selected' : '') + '>' + esc(CHANNEL_LABELS[code]) + '</option>';
      }).join('')
      + '    </select></div>'
      + '    <div class="filter-item"><span class="filter-label">状态</span><select class="form-select" id="logStSel"><option value="all">全部状态</option>'
      + Object.keys(STATUS_LABELS).map(function (code) {
        return '<option value="' + code + '" ' + (ui.logFilter.statusCode === code ? 'selected' : '') + '>' + esc(STATUS_LABELS[code]) + '</option>';
      }).join('')
      + '    </select></div>'
      + '    <input type="text" class="form-control" id="logSearchInp" value="' + esc(ui.logFilter.search) + '" placeholder="搜索接收人/提醒内容" style="width:180px;margin-left:auto;">'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table"><thead><tr>'
      + '      <th>时间</th>'
      + (multiStore ? '<th>门店</th>' : '')
      + '      <th>提醒类型</th><th>对象</th><th>接收目标</th><th>渠道</th><th>状态</th><th class="col-center">操作</th>'
      + '    </tr></thead><tbody>' + rowsHtml + '</tbody></table>'
      + '  </div>'
      + '  <div class="table-footer"><span>共 ' + logs.length + ' 条记录</span><span></span></div>'
      + '</div>';
  }

  // ==================== Tab 3: 站内通知 ====================
  function renderManualTab(nst) {
    var acct = window.AppStore.getActiveAccount();
    var allowedStores = window.AppStore.getAuthorizedStores();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();

    var inboxList = (nst.manualNotices || []).filter(function (n) {
      return allowedIds.indexOf(Number(n.storeId)) > -1
        && Array.isArray(n.recipientAccountIds)
        && n.recipientAccountIds.indexOf(acct.id) > -1;
    });
    var outboxList = (nst.manualNotices || []).filter(function (n) {
      return n.senderAccountId === acct.id;
    });
    var unreadCnt = inboxList.filter(function (n) {
      return !Array.isArray(n.readBy) || n.readBy.indexOf(acct.id) === -1;
    }).length;

    var selectableRecipients = window.AppStore.ACCOUNTS.filter(function (a) {
      return a.orgId === acct.orgId && (a.allowedStoreIds || []).some(function (sid) {
        return allowedIds.indexOf(sid) > -1;
      });
    });

    var currentList = ui.manualSubTab === 'inbox' ? inboxList : outboxList;
    var listRowsHtml = currentList.length ? currentList.map(function (n) {
      var isRead = Array.isArray(n.readBy) && n.readBy.indexOf(acct.id) > -1;
      var statusCol = ui.manualSubTab === 'inbox'
        ? (!isRead
          ? '<button type="button" class="btn btn-sm btn-soft-primary" data-mark-read="' + n.id + '">标为已读</button>'
          : '<span style="color:#94A3B8;font-size:11.5px;">已读</span>')
        : '<span style="color:#64748B;font-size:11.5px;">已发送</span>';

      return '<tr>'
        + '<td>' + (ui.manualSubTab === 'inbox' && !isRead ? '<span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#EF4444;margin-right:6px;"></span>' : '')
        + '<strong>' + esc(n.title) + '</strong>'
        + '<div style="font-size:11.5px;color:#64748B;margin-top:3px;overflow-wrap:anywhere;">' + esc(n.content) + '</div></td>'
        + '<td style="font-size:12px;">' + esc(ui.manualSubTab === 'inbox' ? (n.senderName || '-') : (n.targetLabel || '-')) + '</td>'
        + '<td>' + (n.priority === 'important' ? '<span class="tag tag-red">重要</span>' : '<span class="tag tag-gray">普通</span>') + '</td>'
        + '<td style="white-space:nowrap;color:#64748B;font-size:12px;">' + esc(n.createdAt) + '</td>'
        + '<td class="col-center">' + statusCol + '</td>'
        + '</tr>';
    }).join('') : '<tr><td colspan="5" class="empty-cell">暂无通知记录</td></tr>';

    return '<div style="display:grid;grid-template-columns:360px minmax(0,1fr);gap:14px;align-items:start;">'
      + '<div class="admin-card">'
      + '  <h3 class="theme-panel-title" style="margin-bottom:6px;">发送定向站内通知</h3>'
      + '  <div style="font-size:11.5px;color:#64748B;margin-bottom:10px;">如需仅提醒指定门店人员或接诊医生，请通过站内定向通知发送（企微群消息所有群成员可见）。</div>'
      + '  <div style="margin-bottom:10px;"><div style="font-size:12px;font-weight:600;margin-bottom:4px;">所属门店</div>'
      + '    <select class="form-select rect" id="manStoreSel" style="width:100%;">'
      + allowedStores.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('')
      + '    </select></div>'
      + '  <div style="margin-bottom:10px;"><div style="font-size:12px;font-weight:600;margin-bottom:5px;">收件账号</div>'
      + '    <div class="checkbox-group" id="manRecipientBox">'
      + selectableRecipients.map(function (a) {
        var defaultChk = a.id !== acct.id;
        return '<label class="checkbox-label"><input type="checkbox" name="manRecipient" value="' + esc(a.id) + '" ' + (defaultChk ? 'checked' : '') + '> ' + esc(a.displayName) + '（' + esc(a.roleLabel) + '）</label>';
      }).join('')
      + '    </div></div>'
      + '  <div style="margin-bottom:10px;"><div style="font-size:12px;font-weight:600;margin-bottom:4px;">通知标题</div>'
      + '    <input type="text" class="form-control rect" id="manTitleInput" placeholder="请输入通知标题" style="width:100%;"></div>'
      + '  <div style="margin-bottom:10px;"><div style="font-size:12px;font-weight:600;margin-bottom:4px;">重要程度</div>'
      + '    <select class="form-select rect" id="manPrioritySel" style="width:100%;"><option value="normal">普通</option><option value="important">重要</option></select></div>'
      + '  <div style="margin-bottom:12px;"><div style="font-size:12px;font-weight:600;margin-bottom:4px;">通知正文</div>'
      + '    <textarea class="form-textarea" id="manContentInput" rows="4" placeholder="请输入通知内容"></textarea></div>'
      + '  <button type="button" class="btn btn-primary" id="manSendBtn" style="width:100%;">发送</button>'
      + '</div>'

      + '<div class="admin-card">'
      + '  <div class="admin-card-header">'
      + '    <div class="status-pills" style="border-bottom:none;padding:0;margin:0;">'
      + '      <button type="button" class="status-pill ' + (ui.manualSubTab === 'inbox' ? 'active' : '') + '" data-man-sub="inbox">收件箱 <span class="pill-count ' + (unreadCnt ? 'danger' : '') + '">' + unreadCnt + '</span></button>'
      + '      <button type="button" class="status-pill ' + (ui.manualSubTab === 'outbox' ? 'active' : '') + '" data-man-sub="outbox">发件箱 <span class="pill-count">' + outboxList.length + '</span></button>'
      + '    </div>'
      + (ui.manualSubTab === 'inbox' ? '<button type="button" class="btn btn-sm btn-outline" id="manReadAllBtn" ' + (!unreadCnt ? 'disabled' : '') + '>全部标为已读</button>' : '')
      + '  </div>'
      + '  <div class="table-scroll-wrap"><table class="admin-table"><thead><tr>'
      + '    <th>标题与正文</th><th>' + (ui.manualSubTab === 'inbox' ? '发件人' : '收件人') + '</th><th>级别</th><th>时间</th><th class="col-center">状态</th>'
      + '  </tr></thead><tbody>' + listRowsHtml + '</tbody></table></div>'
      + '</div>'
      + '</div>';
  }

  // ==================== Tab 4: 短信服务 ====================
  function renderSmsTab(nst) {
    var lowSms = nst.smsBalance <= nst.smsAlertThreshold;
    var zeroSms = nst.smsBalance <= 0;
    var smsRules = (nst.rules || []).filter(function (r) {
      return r.audience === 'patient' && r.channels && r.channels.sms;
    });

    return '<div style="display:grid;grid-template-columns:380px minmax(0,1fr);gap:14px;align-items:start;">'
      + '<div class="admin-card">'
      + '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">'
      + '    <h3 class="theme-panel-title" style="margin:0;">短信余量与预警设置</h3>'
      + '    <span class="tag tag-amber">待接入短信网关</span>'
      + '  </div>'
      + '  <div style="background:' + (zeroSms ? '#FEF2F2' : (lowSms ? '#FFF9E6' : '#F4F8FF')) + ';border:1px solid ' + (zeroSms ? '#FECACA' : (lowSms ? '#FDE4A6' : '#D6E4FC')) + ';border-radius:10px;padding:14px;margin-bottom:14px;">'
      + '    <div style="font-size:12px;color:#475569;">当前演示短信余量</div>'
      + '    <div style="font-size:28px;font-weight:700;color:' + (zeroSms ? '#DC2626' : (lowSms ? '#B45309' : '#1E293B')) + ';margin-top:4px;">' + nst.smsBalance + ' <span style="font-size:13px;font-weight:500;">条（示例）</span></div>'
      + (zeroSms ? '<div style="font-size:12px;color:#DC2626;margin-top:4px;font-weight:600;">短信余量不足，暂无法通过短信发送提醒</div>'
        : (lowSms ? '<div style="font-size:12px;color:#B45309;margin-top:4px;">当前余量已低于预警阈值（' + nst.smsAlertThreshold + ' 条）</div>' : ''))
      + '    <div style="font-size:11.5px;color:#64748B;margin-top:6px;">短信签名：' + esc(nst.smsSignature || '【百医可依国医馆】（示例签名，待审核）') + '。实际计费、签名与模板审核以接入短信服务商回执为准。</div>'
      + '  </div>'
      + '  <div class="form-row"><div class="form-label-cell">预警阈值：</div>'
      + '    <div><input type="number" min="1" max="100000" step="1" class="form-control rect" id="smsThreshInp" value="' + nst.smsAlertThreshold + '" style="width:100%;">'
      + '    <div class="form-hint">余量低于该数值时提示补充短信额度</div></div></div>'
      + '  <div style="display:flex;justify-content:flex-end;">'
      + '    <button type="button" class="btn btn-primary" id="smsSaveThreshBtn">保存</button>'
      + '  </div>'
      + '</div>'

      + '<div class="admin-card">'
      + '  <div class="admin-card-header"><h3 class="page-section-title">已启用短信补发的提醒规则</h3></div>'
      + '  <div class="table-scroll-wrap"><table class="admin-table"><thead><tr><th>提醒名称</th><th>发送时间</th><th>审核状态</th><th>当前状态</th><th class="col-center">操作</th></tr></thead><tbody>'
      + (smsRules.length ? smsRules.map(function (r) {
        return '<tr><td><strong>' + esc(r.categoryName) + '</strong></td><td>' + esc(summarizeTiming(r)) + '</td>'
          + '<td><span class="tag tag-amber">待审核</span></td>'
          + '<td><span class="tag ' + (r.enabled ? 'tag-green' : 'tag-gray') + '">' + (r.enabled ? '已启用' : '已停用') + '</span></td>'
          + '<td class="col-center"><button type="button" class="btn btn-sm btn-soft-primary" data-jump-rule="' + esc(r.id) + '">编辑</button></td></tr>';
      }).join('') : '<tr><td colspan="5" class="empty-cell">暂无开启短信发送的提醒规则</td></tr>')
      + '  </tbody></table></div>'
      + '</div>'
      + '</div>';
  }

  // ==================== Tab 5: 企业微信通知（同屏展示 通知群管理 + 4 套消息模板） ====================
  function renderWecomTab(nst) {
    var acct = window.AppStore.getActiveAccount();
    var groups = getAuthorizedWecomGroups();
    var staffRules = getStaffRules(nst);
    var canManageSecret = Boolean(acct.canManageWecomSecret);
    var colCount = canManageSecret ? 6 : 5;

    var groupRowsHtml = groups.length ? groups.map(function (w) {
      var boundRuleIds = Array.isArray(w.remindRuleIds) ? w.remindRuleIds : [];
      var boundHtml = boundRuleIds.length ? boundRuleIds.map(function (rid) {
        var r = getRuleById(rid, nst);
        if (!r) return '';
        return '<div class="wecom-bound-tpl-row">'
          + '  <span class="tag tag-blue">' + esc(r.categoryName) + '</span>'
          + '  <button type="button" class="link-mini-btn" data-wc-tpl-preview="' + esc(r.id) + '" data-wc-grp-id="' + w.id + '">预览</button>'
          + '  <button type="button" class="link-mini-btn" data-wc-tpl-edit="' + esc(r.id) + '">编辑模板</button>'
          + '</div>';
      }).join('') : '<span style="color:#94A3B8;font-size:12px;">未绑定提醒类型</span>';

      return '<tr>'
        + '<td><strong>' + esc(w.groupName) + '</strong>'
        + (w.isManagerGroup ? ' <span class="tag tag-amber" style="font-size:10px;">管理群</span>' : '')
        + (w.remark ? '<div style="font-size:11px;color:#64748B;margin-top:2px;">' + esc(w.remark) + '</div>' : '')
        + '</td>'
        + '<td style="font-size:12px;">' + esc(window.AppStore.getStoreName(w.storeId)) + '</td>'
        + '<td>' + boundHtml + '</td>'
        + (canManageSecret ? '<td style="font-size:11.5px;font-family:Consolas,monospace;color:#64748B;">' + esc(w.webhookMasked || '已配置') + '</td>' : '')
        + '<td class="col-center"><label class="switch"><input type="checkbox" data-wecom-sw="' + w.id + '" ' + (w.status === 1 ? 'checked' : '') + ' ' + (!canManageSecret ? 'disabled' : '') + ' aria-label="启用通知群"><span class="switch-slider"></span></label></td>'
        + (canManageSecret
          ? '<td class="col-center" style="white-space:nowrap;">'
            + '<button type="button" class="btn btn-sm btn-outline" data-wecom-test="' + w.id + '">模拟测试</button> '
            + '<button type="button" class="btn btn-sm btn-soft-primary" data-wecom-edit="' + w.id + '">编辑</button> '
            + '<button type="button" class="btn btn-sm btn-outline" data-wecom-del="' + w.id + '">删除</button>'
            + '</td>'
          : '')
        + '</tr>';
    }).join('') : '<tr><td colspan="' + colCount + '" class="empty-cell">暂无企业微信通知群配置</td></tr>';

    var tplRowsHtml = staffRules.map(function (r) {
      var boundGroups = groups.filter(function (g) {
        return Array.isArray(g.remindRuleIds) && g.remindRuleIds.indexOf(r.id) > -1;
      });
      var storeNames = [];
      boundGroups.forEach(function (g) {
        var sn = window.AppStore.getStoreName(g.storeId);
        if (storeNames.indexOf(sn) === -1) storeNames.push(sn);
      });
      var lowNoManager = r.id === 'staff_low_review' && !boundGroups.some(function (g) { return g.isManagerGroup && g.status === 1; });

      return '<tr>'
        + '<td><strong>' + esc(r.categoryName) + '</strong>'
        + '  <div style="font-size:11px;color:#64748B;margin-top:2px;">触发：' + esc(r.triggerSummary || '-') + '</div></td>'
        + '<td style="font-size:12px;color:#334155;">' + esc(storeNames.length ? storeNames.join('、') : '全部授权门店（未绑定群）') + '</td>'
        + '<td>'
        + (boundGroups.length
          ? boundGroups.map(function (g) {
            return '<span class="tag ' + (g.status === 1 ? (g.isManagerGroup ? 'tag-amber' : 'tag-blue') : 'tag-gray') + '" style="margin:0 4px 4px 0;">' + esc(g.groupName) + '</span>';
          }).join('')
          : '<span style="font-size:12px;color:#94A3B8;">未绑定</span>')
        + (lowNoManager ? '<div style="font-size:11px;color:#B45309;margin-top:2px;">未绑定管理群，不向普通群广播</div>' : '')
        + '</td>'
        + '<td style="font-size:12px;color:#334155;max-width:340px;"><div class="wecom-tpl-summary">' + esc(buildWecomEffectiveBody(r)) + '</div></td>'
        + '<td><span class="tag ' + (r.enabled ? 'tag-green' : 'tag-gray') + '">' + (r.enabled ? '已启用' : '已停用') + '</span></td>'
        + '<td class="col-center" style="white-space:nowrap;">'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" data-wc-tpl-edit="' + esc(r.id) + '">编辑</button> '
        + '  <button type="button" class="btn btn-sm btn-outline" data-wc-tpl-preview="' + esc(r.id) + '">预览</button> '
        + '  <button type="button" class="btn btn-sm btn-outline" data-wc-tpl-reset="' + esc(r.id) + '">恢复默认</button> '
        + '  <button type="button" class="btn btn-sm btn-outline" data-jump-rule="' + esc(r.id) + '">提醒设置</button>'
        + '</td>'
        + '</tr>';
    }).join('');

    return ''
      + '<div class="admin-card" style="margin-bottom:12px;background:#F7FAFF;border-color:#D6E4FC;">'
      + '  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">'
      + '    <div>'
      + '      <div style="font-size:13.5px;font-weight:700;color:#1E293B;">将门店工作提醒发送到绑定的企业微信内部群。群成员都能看到消息。</div>'
      + '      <div style="font-size:12px;color:#475569;margin-top:4px;line-height:1.5;">页面消息模板为百医可依平台统一维护的推送文案；群 Webhook 负责指定发送到哪个内部群，不套用微信小程序订阅模板 ID。如需仅提醒某一位医生，请使用定向站内通知或已接通的企微应用消息。</div>'
      + '    </div>'
      + '    <span class="tag tag-amber" style="flex-shrink:0;">原型演示 · 模拟测试不外发</span>'
      + '  </div>'
      + '</div>'

      // 区块一：通知群管理
      + '<div class="admin-card" style="margin-bottom:14px;" id="wecomGroupSection">'
      + '  <div class="admin-card-header" style="margin-bottom:10px;">'
      + '    <div><h3 class="page-section-title">通知群管理</h3><div style="font-size:11.5px;color:#64748B;margin-top:2px;">完整 Webhook 密钥仅首次录入或更换时提交，不回显、不写入浏览器本地存储与日志。</div></div>'
      + '    <div style="display:flex;gap:8px;align-items:center;">'
      + '      <button type="button" class="btn btn-sm btn-outline" id="wecomGuideBtn">如何获取地址</button>'
      + (canManageSecret ? '<button type="button" class="btn btn-sm btn-success" id="wecomAddBtn">+ 添加通知群</button>' : '<span class="tag tag-gray">当前角色仅可查看授权门店通知群</span>')
      + '    </div>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table"><thead><tr>'
      + '      <th>群名称</th><th>所属门店</th><th>已绑定提醒类型与模板</th>'
      + (canManageSecret ? '<th>群机器人地址</th>' : '')
      + '      <th class="col-center" style="width:72px;">状态</th>'
      + (canManageSecret ? '<th class="col-center" style="width:205px;">操作</th>' : '')
      + '    </tr></thead><tbody>' + groupRowsHtml + '</tbody></table>'
      + '  </div>'
      + '</div>'

      // 区块二：消息模板（4 套完整模板）
      + '<div class="admin-card" id="wecomTemplateSection">'
      + '  <div class="admin-card-header" style="margin-bottom:10px;">'
      + '    <div><h3 class="page-section-title">消息模板</h3><div style="font-size:11.5px;color:#64748B;margin-top:2px;">共 4 套百医可依平台维护的企业微信群消息模板，与「提醒设置 → 员工提醒」共用同一规则与模板 ID。</div></div>'
      + '    <span class="tag tag-green">已启用安全字段白名单</span>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table"><thead><tr>'
      + '      <th style="width:150px;">模板名称</th><th style="width:150px;">适用门店</th><th style="width:170px;">已绑定群</th><th>内容摘要</th><th style="width:72px;">状态</th><th class="col-center" style="width:246px;">操作</th>'
      + '    </tr></thead><tbody>' + tplRowsHtml + '</tbody></table>'
      + '  </div>'
      + '</div>';
  }

  function maskWebhookUrl(url) {
    var trimmed = String(url || '').trim();
    var m = trimmed.match(/key=([A-Za-z0-9_-]+)/);
    var keyPart = m ? m[1] : trimmed;
    var tail = keyPart.length > 4 ? keyPart.slice(-4) : '****';
    return 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=****' + tail;
  }

  function openWecomGuideModal() {
    window.AppUI.openModal({
      title: '如何获取企业微信群机器人地址（Webhook）',
      size: 'md',
      trackDirty: false,
      body: '<div style="font-size:13px;color:#334155;line-height:1.7;">'
        + '<ol style="padding-left:18px;margin:0 0 12px;">'
        + '  <li>在<strong>企业微信电脑端</strong>中，打开需要接收门店提醒的目标内部群。</li>'
        + '  <li>点击群聊右上角的<strong>「聊天信息」</strong>（群设置图标）。</li>'
        + '  <li>找到并进入<strong>「消息推送」→「自定义消息推送」</strong>（或按当前企业微信客户端实际版本选择「添加群机器人」）。</li>'
        + '  <li>创建并命名推送机器人（如「百医可依门店提醒」），复制生成的 Webhook 地址。</li>'
        + '</ol>'
        + '<div class="compliance-guard-box" style="margin-bottom:0;">'
        + '  <strong>地址格式示例：</strong><code>https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxxxxxx-xxxx</code><br>'
        + '  <strong>安全说明：</strong>切勿将群机器人地址转发到公开群聊或外部渠道。系统接入服务端后由后端校验合法域名并加密保管密钥，前端页面不回显、不持久化完整地址。'
        + '</div>'
        + '</div>',
      footer: '<button type="button" class="btn btn-primary" data-close-modal="1">我知道了</button>'
    });
  }

  function openWecomModal(existing) {
    var acct = window.AppStore.getActiveAccount();
    if (!acct.canManageWecomSecret) {
      window.AppUI.toast('当前账号无权修改企业微信通知群配置', 'warning');
      return;
    }
    var nst = getNotifyState();
    var allowedStores = window.AppStore.getAuthorizedStores();
    var staffRules = getStaffRules(nst);
    var isEdit = Boolean(existing);
    var selectedRuleIds = isEdit && Array.isArray(existing.remindRuleIds) ? existing.remindRuleIds.slice() : ['staff_doc_booking'];

    window.AppUI.openModal({
      title: isEdit ? '编辑企业微信通知群' : '添加企业微信通知群',
      size: 'md',
      body: '<div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>群名称：</div>'
        + '  <div><input type="text" class="form-control rect" id="wcNameInp" value="' + esc(isEdit ? existing.groupName : '') + '" placeholder="如：龙华总店前台排班群" style="width:100%;"></div></div>'
        + '<div class="form-row inline-2"><div class="form-label-cell"><span class="req-star">*</span>所属门店：</div>'
        + '  <div><select class="form-select rect" id="wcStoreSel" style="width:100%;">'
        + allowedStores.map(function (s) {
          return '<option value="' + s.id + '" ' + (isEdit && Number(existing.storeId) === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('')
        + '  </select></div>'
        + '  <div class="form-label-cell">群性质确认：</div>'
        + '  <div style="display:flex;align-items:center;">'
        + '    <label class="checkbox-label"><input type="checkbox" id="wcIsManagerChk" ' + (isEdit && existing.isManagerGroup ? 'checked' : '') + '> 已确认为店长/负责人管理群</label>'
        + '  </div></div>'
        + '<div class="form-row"><div class="form-label-cell">' + (isEdit ? '' : '<span class="req-star">*</span>') + '群机器人地址：</div>'
        + '  <div><div style="display:flex;gap:8px;align-items:center;">'
        + '    <input type="password" class="form-control rect" id="wcUrlInp" placeholder="' + (isEdit ? '留空则保持现有地址不变' : 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...') + '" autocomplete="off" style="flex:1;">'
        + '    <button type="button" class="btn btn-sm btn-outline" id="wcInlineGuideToggle">如何获取</button>'
        + '  </div>'
        + '  <div id="wcInlineGuideBox" class="form-hint" style="display:none;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;padding:7px 9px;margin-top:6px;color:#334155;">企微电脑端 → 打开目标内部群 → 右上角「聊天信息」→「消息推送」→「自定义消息推送」→ 复制 Webhook 地址。</div>'
        + (isEdit ? '<div class="form-hint">当前已配置：' + esc(existing.webhookMasked || '已隐藏') + '（不回显、不写入本地明文）</div>' : '<div class="form-hint">保存后仅脱敏显示末尾 4 位，完整密钥不落盘、不回显。</div>')
        + '  </div></div>'
        + '<div class="form-row" style="margin-bottom:4px;"><div class="form-label-cell"><span class="req-star">*</span>提醒类型（多选）：</div>'
        + '  <div style="display:flex;flex-direction:column;gap:8px;">'
        + staffRules.map(function (r) {
          var chk = selectedRuleIds.indexOf(r.id) > -1;
          return '<label class="wecom-rule-pick-row">'
            + '  <div style="display:flex;align-items:center;gap:6px;">'
            + '    <input type="checkbox" name="wcRuleId" value="' + esc(r.id) + '" ' + (chk ? 'checked' : '') + '>'
            + '    <strong>' + esc(r.categoryName) + '</strong>'
            + '    <span style="font-size:11px;color:#64748B;">（' + esc(r.triggerSummary || '') + '）</span>'
            + (r.id === 'staff_low_review' ? '<span class="tag tag-amber" style="font-size:10px;margin-left:auto;">仅限管理群</span>' : '')
            + '  </div>'
            + '  <div style="font-size:11.5px;color:#475569;margin-top:3px;padding-left:20px;">默认模板：' + esc(buildWecomEffectiveBody(r)) + '</div>'
            + '</label>';
        }).join('')
        + '  </div></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="wcSaveBtn">保存</button>'
    });

    var guideToggle = document.getElementById('wcInlineGuideToggle');
    var guideBox = document.getElementById('wcInlineGuideBox');
    if (guideToggle && guideBox) {
      guideToggle.addEventListener('click', function () {
        guideBox.style.display = guideBox.style.display === 'none' ? 'block' : 'none';
      });
    }

    document.getElementById('wcSaveBtn').addEventListener('click', function () {
      var groupName = document.getElementById('wcNameInp').value.trim();
      var storeId = Number(document.getElementById('wcStoreSel').value);
      var isManagerGroup = Boolean(document.getElementById('wcIsManagerChk').checked);
      var rawUrl = document.getElementById('wcUrlInp').value.trim();
      var pickedRuleIds = Array.prototype.slice.call(document.querySelectorAll('input[name="wcRuleId"]:checked')).map(function (el) { return el.value; });

      if (!groupName) { window.AppUI.toast('请输入群名称', 'warning'); document.getElementById('wcNameInp').focus(); return; }
      if (!window.AppStore.isStoreAuthorized(storeId)) { window.AppUI.toast('所选门店不在权限范围内', 'error'); return; }
      if (!isEdit && !rawUrl) { window.AppUI.toast('请输入群机器人地址', 'warning'); document.getElementById('wcUrlInp').focus(); return; }
      if (rawUrl && !/^https:\/\/qyapi\.weixin\.qq\.com\/cgi-bin\/webhook\/send\?key=[A-Za-z0-9_-]{6,}$/.test(rawUrl)) {
        window.AppUI.toast('请输入有效的企业微信群机器人地址（https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...）', 'warning');
        document.getElementById('wcUrlInp').focus();
        return;
      }
      if (!pickedRuleIds.length) {
        window.AppUI.toast('请至少选择一个提醒类型', 'warning');
        return;
      }
      if (pickedRuleIds.indexOf('staff_low_review') > -1 && !isManagerGroup) {
        window.AppUI.toast('低分评价提醒仅允许发送给已确认的管理群，请勾选「已确认为店长/负责人管理群」', 'warning');
        return;
      }

      var prevSnapshot = null;
      var targetObj = null;
      if (isEdit) {
        prevSnapshot = JSON.parse(JSON.stringify(existing));
        existing.groupName = groupName;
        existing.storeId = storeId;
        existing.isManagerGroup = isManagerGroup;
        existing.remindRuleIds = pickedRuleIds;
        if (rawUrl) existing.webhookMasked = maskWebhookUrl(rawUrl);
        existing.updatedAt = window.AppStore.nowStr();
        targetObj = existing;
      } else {
        targetObj = {
          id: window.AppStore.allocId('webhook'),
          storeId: storeId,
          groupName: groupName,
          isManagerGroup: isManagerGroup,
          remindRuleIds: pickedRuleIds,
          remindType: '',
          status: 1,
          webhookMasked: maskWebhookUrl(rawUrl),
          fields: [],
          remark: '',
          updatedAt: window.AppStore.nowStr()
        };
        nst.wecomWebhooks.push(targetObj);
      }

      syncRulesFromGroup(targetObj, nst);
      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        if (isEdit && prevSnapshot) Object.assign(existing, prevSnapshot);
        else nst.wecomWebhooks.pop();
        window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
        return;
      }

      if (ui.draft && ui.draft.audience === 'staff') {
        var freshRule = getRuleById(ui.draft.id, nst);
        if (freshRule) ui.draft.wecomGroupIds = (freshRule.wecomGroupIds || []).slice();
      }

      window.AppUI.closeModal(true);
      render();
      window.AppUI.toast('已保存', 'success');
    });
  }

  // ==================== 共享企业微信消息模板编辑器弹窗（两入口统一编辑与回显） ====================
  function openWecomTemplatePreviewModal(ruleId, preferGroupId) {
    var nst = getNotifyState();
    var rule = getRuleById(ruleId, nst);
    if (!rule) return;
    var groups = getAuthorizedWecomGroups().filter(function (g) {
      return g.status === 1 && Array.isArray(g.remindRuleIds) && g.remindRuleIds.indexOf(rule.id) > -1;
    });
    var pickedGrp = (preferGroupId ? groups.filter(function (g) { return Number(g.id) === Number(preferGroupId); })[0] : null) || groups[0] || null;
    window.AppUI.openModal({
      title: '企微群消息预览：' + rule.categoryName,
      size: 'md',
      trackDirty: false,
      body: '<div style="margin-bottom:10px;font-size:12px;color:#475569;">触发条件：<strong>' + esc(rule.triggerSummary || '-') + '</strong> · 模板 ID：<code>' + esc(rule.wecomTemplateId || '-') + '</code></div>'
        + renderWecomBubbleCard(rule, pickedGrp),
      footer: '<button type="button" class="btn btn-outline" id="wcPrevToEditBtn">编辑此模板</button>'
        + '<button type="button" class="btn btn-primary" data-close-modal="1">关闭</button>'
    });
    var toEdit = document.getElementById('wcPrevToEditBtn');
    if (toEdit) {
      toEdit.addEventListener('click', function () {
        window.AppUI.closeModal(true);
        openWecomTemplateModal(rule.id);
      });
    }
  }

  function applyOptionalFieldToggle(bodyText, fieldName, enabled) {
    var lineTpl = OPTIONAL_FIELD_LINE_LABELS[fieldName] || (fieldName + '：{' + fieldName + '}');
    var token = '{' + fieldName + '}';
    var lines = String(bodyText || '').split(/\r?\n/);
    if (enabled) {
      var already = lines.some(function (ln) { return ln.indexOf(token) > -1; });
      if (!already) lines.push(lineTpl);
      return lines.join('\n').trim();
    }
    // 取消可选字段时整行移除，不留残留标题或多余空行
    var filtered = lines.filter(function (ln) { return ln.indexOf(token) === -1; });
    return filtered.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function openWecomTemplateModal(ruleId) {
    var nst = getNotifyState();
    var rule = getRuleById(ruleId, nst);
    if (!rule || rule.audience !== 'staff') return;

    var working = JSON.parse(JSON.stringify(rule));
    var authGroups = getAuthorizedWecomGroups().filter(function (g) {
      return g.status === 1 && Array.isArray(g.remindRuleIds) && g.remindRuleIds.indexOf(rule.id) > -1;
    });
    var selectedPreviewGroupId = authGroups[0] ? authGroups[0].id : 0;

    var reqFields = Array.isArray(working.requiredFields) ? working.requiredFields : [];
    var optFields = Array.isArray(working.optionalFields) ? working.optionalFields : [];

    window.AppUI.openModal({
      title: '编辑企业微信消息模板：' + working.categoryName,
      size: 'lg',
      body: '<div class="wecom-tpl-editor-grid">'
        + '  <div>'
        + '    <div style="font-size:12px;color:#475569;margin-bottom:10px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:8px 10px;">'
        + '      <strong>触发条件：</strong>' + esc(working.triggerSummary || '-') + ' · <strong>模板 ID：</strong><code>' + esc(working.wecomTemplateId || '') + '</code><br>'
        + '      企微群消息与站内通知文案分开保存；群成员均可查看，已禁用患者姓名、手机号、病情与评价原文。'
        + '    </div>'
        + '    <div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>模板标题：</div>'
        + '      <div><input type="text" class="form-control rect" id="wcTplTitleInp" value="' + esc(working.wecomTemplateTitle || working.wecomDefaultTitle || '') + '" style="width:100%;"></div></div>'
        + '    <div class="form-row"><div class="form-label-cell">必需字段：</div>'
        + '      <div class="var-chip-row" style="margin-bottom:0;">'
        + reqFields.map(function (f) {
          return '<button type="button" class="var-chip" data-wc-insert="{' + esc(f) + '}">{' + esc(f) + '} <span style="opacity:.7;">必需</span></button>';
        }).join('')
        + '      </div></div>'
        + (optFields.length
          ? '<div class="form-row"><div class="form-label-cell">可选推送行：</div>'
            + '  <div><div class="checkbox-group">'
            + optFields.map(function (f) {
              var on = buildWecomEffectiveBody(working).indexOf('{' + f + '}') > -1;
              return '<label class="checkbox-label"><input type="checkbox" name="wcOptField" value="' + esc(f) + '" ' + (on ? 'checked' : '') + '> ' + esc(f) + '</label>';
            }).join('')
            + '  </div><div class="form-hint">取消勾选可选字段后，将自动整行移除对应内容。</div></div></div>'
          : '')
        + '    <div class="form-row" style="margin-bottom:8px;"><div class="form-label-cell"><span class="req-star">*</span>模板正文：</div>'
        + '      <div><textarea class="form-textarea" id="wcTplBodyInp" rows="5">' + esc(buildWecomEffectiveBody(working)) + '</textarea>'
        + '        <div id="wcTplValSlot"></div>'
        + '      </div></div>'
        + '  </div>'

        + '  <div>'
        + '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">'
        + '      <strong style="font-size:13px;">企微群实时预览</strong>'
        + (authGroups.length > 1
          ? '<select class="form-select rect" id="wcPrevGroupSel" style="height:28px;font-size:12px;">'
            + authGroups.map(function (g) {
              return '<option value="' + g.id + '" ' + (g.id === selectedPreviewGroupId ? 'selected' : '') + '>' + esc(g.groupName) + '</option>';
            }).join('') + '</select>'
          : '')
        + '    </div>'
        + '    <div id="wcTplPreviewSlot"></div>'
        + '  </div>'
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" id="wcTplResetModalBtn" style="margin-right:auto;">恢复默认文案</button>'
        + '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="wcTplSaveModalBtn">保存模板</button>'
    });

    var titleEl = document.getElementById('wcTplTitleInp');
    var bodyEl = document.getElementById('wcTplBodyInp');
    var valSlot = document.getElementById('wcTplValSlot');
    var prevSlot = document.getElementById('wcTplPreviewSlot');
    var grpSel = document.getElementById('wcPrevGroupSel');

    function refreshTplPreview() {
      var err = validateWecomTemplate(working);
      valSlot.innerHTML = err ? '<div class="compliance-error-box">' + esc(err) + '</div>' : '';
      var grp = authGroups.filter(function (g) { return g.id === selectedPreviewGroupId; })[0] || authGroups[0] || null;
      prevSlot.innerHTML = renderWecomBubbleCard(working, grp);
      // 同步可选字段勾选状态
      document.querySelectorAll('input[name="wcOptField"]').forEach(function (chk) {
        chk.checked = String(working.wecomTemplateBody || '').indexOf('{' + chk.value + '}') > -1;
      });
    }
    refreshTplPreview();

    titleEl.addEventListener('input', function () {
      working.wecomTemplateTitle = this.value;
      refreshTplPreview();
    });
    bodyEl.addEventListener('input', function () {
      working.wecomTemplateBody = this.value;
      refreshTplPreview();
    });
    if (grpSel) {
      grpSel.addEventListener('change', function () {
        selectedPreviewGroupId = Number(this.value);
        refreshTplPreview();
      });
    }
    document.querySelectorAll('[data-wc-insert]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tok = this.getAttribute('data-wc-insert');
        var val = bodyEl.value;
        var stPos = typeof bodyEl.selectionStart === 'number' ? bodyEl.selectionStart : val.length;
        var enPos = typeof bodyEl.selectionEnd === 'number' ? bodyEl.selectionEnd : val.length;
        bodyEl.value = val.slice(0, stPos) + tok + val.slice(enPos);
        working.wecomTemplateBody = bodyEl.value;
        bodyEl.focus();
        refreshTplPreview();
      });
    });
    document.querySelectorAll('input[name="wcOptField"]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        working.wecomTemplateBody = applyOptionalFieldToggle(bodyEl.value, this.value, this.checked);
        bodyEl.value = working.wecomTemplateBody;
        working.enabledOptionalFields = optFields.filter(function (f) {
          return working.wecomTemplateBody.indexOf('{' + f + '}') > -1;
        });
        refreshTplPreview();
      });
    });

    document.getElementById('wcTplResetModalBtn').addEventListener('click', function () {
      working.wecomTemplateTitle = working.wecomDefaultTitle || working.categoryName;
      working.wecomTemplateBody = working.wecomDefaultBody || '';
      working.enabledOptionalFields = [];
      titleEl.value = working.wecomTemplateTitle;
      bodyEl.value = working.wecomTemplateBody;
      refreshTplPreview();
      window.AppUI.toast('已填入默认企微模板文案，点击保存生效', 'info');
    });

    document.getElementById('wcTplSaveModalBtn').addEventListener('click', function () {
      var err = validateWecomTemplate(working);
      if (err) {
        refreshTplPreview();
        window.AppUI.toast(err, 'warning');
        return;
      }
      var prevTitle = rule.wecomTemplateTitle;
      var prevBody = rule.wecomTemplateBody;
      var prevOpts = (rule.enabledOptionalFields || []).slice();
      rule.wecomTemplateTitle = String(working.wecomTemplateTitle || '').trim();
      rule.wecomTemplateBody = String(working.wecomTemplateBody || '').trim();
      rule.enabledOptionalFields = optFields.filter(function (f) {
        return rule.wecomTemplateBody.indexOf('{' + f + '}') > -1;
      });
      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        rule.wecomTemplateTitle = prevTitle;
        rule.wecomTemplateBody = prevBody;
        rule.enabledOptionalFields = prevOpts;
        window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
        return;
      }
      if (ui.draft && ui.draft.id === rule.id) {
        ui.draft.wecomTemplateTitle = rule.wecomTemplateTitle;
        ui.draft.wecomTemplateBody = rule.wecomTemplateBody;
        ui.draft.enabledOptionalFields = rule.enabledOptionalFields.slice();
      }
      window.AppUI.closeModal(true);
      render();
      window.AppUI.toast('企业微信消息模板已保存', 'success');
    });
  }

  // ==================== 主渲染与事件绑定 ====================
  function render(options) {
    var nst = getNotifyState();
    var validTabs = ['auto', 'logs', 'manual', 'sms', 'wecom'];
    if (options && options.tab && validTabs.indexOf(options.tab) > -1) {
      nst.activeTab = options.tab;
    }
    if (validTabs.indexOf(nst.activeTab) === -1) {
      nst.activeTab = 'auto';
    }
    if (options && options.ruleId) {
      var found = (nst.rules || []).filter(function (r) { return r.id === options.ruleId; })[0];
      if (found) startEditingRule(found);
    }

    var root = document.getElementById('pageViewport');
    if (!root) return;
    var unreadCnt = window.AppStore.getUnreadCount();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    var scopedLogsCount = (nst.sendLogs || []).filter(function (l) {
      return allowedIds.indexOf(Number(l.storeId)) > -1;
    }).length;

    var tabBody = '';
    if (nst.activeTab === 'auto') tabBody = renderAutoTab(nst);
    else if (nst.activeTab === 'logs') tabBody = renderLogsTab(nst);
    else if (nst.activeTab === 'manual') tabBody = renderManualTab(nst);
    else if (nst.activeTab === 'sms') tabBody = renderSmsTab(nst);
    else tabBody = renderWecomTab(nst);

    root.innerHTML = ''
      + '<div class="admin-card" style="padding-bottom:10px;margin-bottom:12px;">'
      + '  <div class="status-pills" style="border-bottom:none;padding-bottom:0;margin-bottom:0;">'
      + '    <button type="button" class="status-pill ' + (nst.activeTab === 'auto' ? 'active' : '') + '" data-notify-tab="auto">提醒设置 <span class="pill-count">' + (nst.rules || []).length + '</span></button>'
      + '    <button type="button" class="status-pill ' + (nst.activeTab === 'logs' ? 'active' : '') + '" data-notify-tab="logs">发送记录 <span class="pill-count">' + scopedLogsCount + '</span></button>'
      + '    <button type="button" class="status-pill ' + (nst.activeTab === 'manual' ? 'active' : '') + '" data-notify-tab="manual">站内通知 <span class="pill-count ' + (unreadCnt ? 'danger' : '') + '">' + unreadCnt + '</span></button>'
      + '    <button type="button" class="status-pill ' + (nst.activeTab === 'sms' ? 'active' : '') + '" data-notify-tab="sms">短信服务</button>'
      + '    <button type="button" class="status-pill ' + (nst.activeTab === 'wecom' ? 'active' : '') + '" data-notify-tab="wecom">企业微信通知</button>'
      + '  </div>'
      + '</div>'
      + tabBody;

    bindEvents(nst);
  }

  function bindEvents(nst) {
    var root = document.getElementById('pageViewport');

    root.querySelectorAll('[data-notify-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        var nextTab = this.getAttribute('data-notify-tab');
        if (nextTab === nst.activeTab) return;
        if (!confirmDiscardIfDirty()) return;
        ui.dirty = false;
        nst.activeTab = nextTab;
        window.AppShell.refreshSidebar();
        render();
      });
    });

    if (nst.activeTab === 'auto') bindAutoEvents(root, nst);
    else if (nst.activeTab === 'logs') bindLogEvents(root, nst);
    else if (nst.activeTab === 'manual') bindManualEvents(root, nst);
    else if (nst.activeTab === 'sms') bindSmsEvents(root, nst);
    else bindWecomEvents(root, nst);
  }

  function bindAutoEvents(root, nst) {
    var jumpWecomBtn = document.getElementById('jumpToWecomTabBtn');
    if (jumpWecomBtn) {
      jumpWecomBtn.addEventListener('click', function () {
        if (!confirmDiscardIfDirty()) return;
        ui.dirty = false;
        nst.activeTab = 'wecom';
        window.AppShell.refreshSidebar();
        render();
      });
    }

    root.querySelectorAll('[data-open-wecom-tpl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openWecomTemplateModal(this.getAttribute('data-open-wecom-tpl'));
      });
    });

    root.querySelectorAll('[data-edit-rule]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-edit-rule');
        if (id === ui.editingRuleId) return;
        if (!confirmDiscardIfDirty()) return;
        var rule = (nst.rules || []).filter(function (r) { return r.id === id; })[0];
        if (rule) {
          startEditingRule(rule);
          render();
          var panel = document.getElementById('ruleEditorPanel');
          if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });

    root.querySelectorAll('[data-toggle-rule]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var id = this.getAttribute('data-toggle-rule');
        var rule = (nst.rules || []).filter(function (r) { return r.id === id; })[0];
        if (!rule) return;
        var nextEnabled = this.checked;
        if (nextEnabled) {
          var err = validateRuleConfig(rule);
          if (err) {
            this.checked = false;
            window.AppUI.toast('无法启用：' + err, 'warning');
            return;
          }
        }
        var prev = rule.enabled;
        rule.enabled = nextEnabled;
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          rule.enabled = prev;
          this.checked = prev;
          window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
          return;
        }
        if (ui.draft && ui.draft.id === rule.id) {
          ui.draft.enabled = nextEnabled;
        }
        render();
        window.AppUI.toast('已' + (nextEnabled ? '启用' : '停用') + '「' + rule.categoryName + '」', 'info');
      });
    });

    if (!ui.draft) return;

    var draft = ui.draft;
    var titleInp = document.getElementById('ruleTplTitle');
    var bodyInp = document.getElementById('ruleTplBody');

    function syncDraftUI() {
      var previewWrap = document.getElementById('notifyLivePreviewWrap');
      if (previewWrap) previewWrap.innerHTML = renderLivePreviewCard(draft, ui.previewChannel);
      var valSlot = document.getElementById('ruleValidationSlot');
      if (valSlot) {
        var msg = validateRuleConfig(draft);
        valSlot.innerHTML = msg ? '<div class="compliance-error-box">' + esc(msg) + '</div>' : '';
      }
    }

    function markDirty() {
      ui.dirty = true;
      syncDraftUI();
    }

    if (titleInp) {
      titleInp.addEventListener('input', function () {
        draft.templateTitle = this.value;
        markDirty();
      });
    }
    if (bodyInp) {
      bodyInp.addEventListener('input', function () {
        draft.templateBody = this.value;
        markDirty();
      });
    }

    root.querySelectorAll('[data-insert-var]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (!bodyInp) return;
        var token = this.getAttribute('data-insert-var');
        var val = bodyInp.value;
        var start = typeof bodyInp.selectionStart === 'number' ? bodyInp.selectionStart : val.length;
        var end = typeof bodyInp.selectionEnd === 'number' ? bodyInp.selectionEnd : val.length;
        bodyInp.value = val.slice(0, start) + token + val.slice(end);
        draft.templateBody = bodyInp.value;
        bodyInp.focus();
        var nextPos = start + token.length;
        if (typeof bodyInp.setSelectionRange === 'function') {
          try { bodyInp.setSelectionRange(nextPos, nextPos); } catch (e) { /* ignore */ }
        }
        markDirty();
      });
    });

    root.querySelectorAll('[data-prev-ch]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.previewChannel = this.getAttribute('data-prev-ch');
        root.querySelectorAll('[data-prev-ch]').forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-prev-ch') === ui.previewChannel);
        });
        syncDraftUI();
      });
    });

    var edSw = document.getElementById('editorRuleEnabled');
    if (edSw) {
      edSw.addEventListener('change', function () {
        draft.enabled = this.checked;
        markDirty();
      });
    }

    // 微信订阅模板选择与字段映射
    var wxTplSel = document.getElementById('wxTplStatusSel');
    if (wxTplSel) {
      wxTplSel.addEventListener('change', function () {
        draft.wechatTemplateStatus = this.value;
        if (draft.wechatTemplateStatus === 'unavailable' && draft.channels) {
          draft.channels.wechat_subscribe = false;
        }
        ui.dirty = true;
        render();
      });
    }
    root.querySelectorAll('[data-wx-map-idx]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-wx-map-idx'));
        if (draft.wechatFieldMapping && draft.wechatFieldMapping[idx]) {
          draft.wechatFieldMapping[idx].source = this.value;
          markDirty();
        }
      });
    });

    // 随访提醒动态时间节点交互
    if (draft.id === 'pat_followup') {
      root.querySelectorAll('[data-select-followup-node]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          ui.selectedFollowupNodeIdx = Number(this.getAttribute('data-select-followup-node'));
          render();
        });
      });
      root.querySelectorAll('[data-followup-day]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var idx = Number(this.getAttribute('data-followup-day'));
          var nodes = normalizeFollowupNodes(draft);
          if (nodes[idx]) {
            nodes[idx].dayOffset = this.value;
            ui.selectedFollowupNodeIdx = idx;
            markDirty();
            var chip = this.closest('.followup-node-row') && this.closest('.followup-node-row').querySelector('.followup-node-date-chip');
            if (chip && /^\d+$/.test(this.value) && Number(this.value) >= 1) {
              var c = computeFollowupNodeDate(ui.followupBaseDate || window.AppStore.getBeijingToday(), Number(this.value), nodes[idx].time);
              chip.textContent = '预计 ' + c.sendDateTime;
            }
          }
        });
      });
      root.querySelectorAll('[data-followup-time]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var idx = Number(this.getAttribute('data-followup-time'));
          var nodes = normalizeFollowupNodes(draft);
          if (nodes[idx]) {
            nodes[idx].time = this.value;
            ui.selectedFollowupNodeIdx = idx;
            ui.dirty = true;
            render();
          }
        });
      });
      root.querySelectorAll('[data-del-followup-node]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-del-followup-node'));
          var nodes = normalizeFollowupNodes(draft);
          if (nodes.length <= 1) return;
          nodes.splice(idx, 1);
          if (ui.selectedFollowupNodeIdx >= nodes.length) ui.selectedFollowupNodeIdx = nodes.length - 1;
          ui.dirty = true;
          render();
        });
      });
      var addNodeBtn = document.getElementById('addFollowupNodeBtn');
      if (addNodeBtn) {
        addNodeBtn.addEventListener('click', function () {
          var nodes = normalizeFollowupNodes(draft);
          var maxDay = nodes.reduce(function (m, n) { return Math.max(m, parseInt(n.dayOffset, 10) || 0); }, 0);
          var nextDay = Math.min(365, maxDay > 0 ? maxDay + 7 : 3);
          nodes.push({ id: 'fn_' + Date.now(), dayOffset: nextDay, time: '10:00' });
          ui.selectedFollowupNodeIdx = nodes.length - 1;
          ui.dirty = true;
          render();
        });
      }
      root.querySelectorAll('input[name="followupServiceMode"]').forEach(function (rad) {
        rad.addEventListener('change', function () {
          draft.followupServiceMode = this.value;
          var m = FOLLOWUP_SERVICE_MODES[this.value];
          if (m) {
            draft.templateTitle = m.title;
            draft.templateBody = m.template;
          }
          ui.dirty = true;
          render();
        });
      });
      var baseDateInp = document.getElementById('followupBaseDateInp');
      if (baseDateInp) {
        baseDateInp.addEventListener('change', function () {
          ui.followupBaseDate = this.value || window.AppStore.getBeijingToday();
          render();
        });
      }
      var previewStoreSel = document.getElementById('followupPreviewStoreSel');
      if (previewStoreSel) {
        previewStoreSel.addEventListener('change', function () {
          ui.followupPreviewStoreId = this.value;
          render();
        });
      }
    }

    root.querySelectorAll('[data-rule-trig]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var tid = this.getAttribute('data-rule-trig');
        (draft.triggers || []).forEach(function (t) {
          if (t.id === tid) t.checked = chk.checked;
        });
        markDirty();
      });
    });

    var revDays = document.getElementById('ruleRevisitDays');
    if (revDays) {
      revDays.addEventListener('input', function () {
        draft.planDaysBefore = this.value;
        markDirty();
      });
    }
    var sendTime = document.getElementById('ruleSendTime');
    if (sendTime) {
      sendTime.addEventListener('change', function () {
        draft.sendTime = this.value;
        markDirty();
      });
    }

    var chWechat = document.getElementById('chWechat');
    if (chWechat) {
      chWechat.addEventListener('change', function () {
        draft.channels.wechat_subscribe = this.checked;
        markDirty();
      });
    }
    var chSms = document.getElementById('chSms');
    if (chSms) {
      chSms.addEventListener('change', function () {
        draft.channels.sms = this.checked;
        markDirty();
      });
    }
    var chWecom = document.getElementById('chWecom');
    if (chWecom) {
      chWecom.addEventListener('change', function () {
        draft.channels.wecom = this.checked;
        markDirty();
      });
    }
    var chInapp = document.getElementById('chInapp');
    if (chInapp) {
      chInapp.addEventListener('change', function () {
        draft.channels.inapp = this.checked;
        markDirty();
      });
    }

    root.querySelectorAll('input[name="staffRole"]').forEach(function (c) {
      c.addEventListener('change', function () {
        draft.recipients = Array.prototype.slice.call(root.querySelectorAll('input[name="staffRole"]:checked')).map(function (el) { return el.value; });
        markDirty();
      });
    });

    root.querySelectorAll('input[name="staffWecomGrp"]').forEach(function (c) {
      c.addEventListener('change', function () {
        draft.wecomGroupIds = Array.prototype.slice.call(root.querySelectorAll('input[name="staffWecomGrp"]:checked')).map(function (el) { return Number(el.value); });
        markDirty();
      });
    });

    var editLinkedWecomBtn = document.getElementById('editLinkedWecomTplBtn');
    if (editLinkedWecomBtn) {
      editLinkedWecomBtn.addEventListener('click', function () {
        openWecomTemplateModal(draft.id);
      });
    }
    var gotoWecomManageBtn = document.getElementById('gotoWecomManageBtn');
    if (gotoWecomManageBtn) {
      gotoWecomManageBtn.addEventListener('click', function () {
        if (!confirmDiscardIfDirty()) return;
        ui.dirty = false;
        nst.activeTab = 'wecom';
        window.AppShell.refreshSidebar();
        render();
      });
    }

    document.getElementById('cancelRuleEditBtn').addEventListener('click', function () {
      if (!confirmDiscardIfDirty()) return;
      ui.editingRuleId = null;
      ui.draft = null;
      ui.dirty = false;
      render();
    });

    document.getElementById('saveRuleConfigBtn').addEventListener('click', function () {
      var err = validateRuleConfig(draft);
      if (err) {
        syncDraftUI();
        window.AppUI.toast(err, 'warning');
        return;
      }
      if (draft.id === 'pat_revisit') {
        draft.planDaysBefore = parseInt(String(draft.planDaysBefore).trim(), 10);
      } else if (draft.id === 'pat_followup') {
        draft.followupNodes = normalizeFollowupNodes(draft).map(function (n, idx) {
          return {
            id: n.id || ('fn_' + n.dayOffset + '_' + idx),
            dayOffset: parseInt(String(n.dayOffset).trim(), 10),
            time: String(n.time || '10:00')
          };
        });
        draft.followupDaysText = draft.followupNodes.map(function (n) { return n.dayOffset; }).join(',');
        draft.sendTime = draft.followupNodes[0] ? draft.followupNodes[0].time : '10:00';
      }
      draft.templateTitle = String(draft.templateTitle || '').trim();
      draft.templateBody = String(draft.templateBody || '').trim();

      var idx = -1;
      for (var i = 0; i < nst.rules.length; i++) {
        if (nst.rules[i].id === draft.id) { idx = i; break; }
      }
      if (idx === -1) return;

      var prevRule = nst.rules[idx];
      nst.rules[idx] = JSON.parse(JSON.stringify(draft));
      if (draft.audience === 'staff') {
        syncGroupsFromRule(nst.rules[idx], nst);
      }
      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        nst.rules[idx] = prevRule;
        window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
        return;
      }
      ui.dirty = false;
      ui.draft = JSON.parse(JSON.stringify(nst.rules[idx]));
      render();
      window.AppUI.toast('已保存', 'success');
    });
  }

  function bindLogEvents(root, nst) {
    var storeSel = document.getElementById('logStoreSel');
    if (storeSel) {
      storeSel.addEventListener('change', function () { ui.logFilter.storeId = this.value; render(); });
    }
    document.getElementById('logTypeSel').addEventListener('change', function () { ui.logFilter.type = this.value; render(); });
    document.getElementById('logAudSel').addEventListener('change', function () { ui.logFilter.audience = this.value; render(); });
    document.getElementById('logChSel').addEventListener('change', function () { ui.logFilter.channelCode = this.value; render(); });
    document.getElementById('logStSel').addEventListener('change', function () { ui.logFilter.statusCode = this.value; render(); });
    window.AppUI.bindSearchInput(document.getElementById('logSearchInp'), function (val) {
      ui.logFilter.search = val;
      render();
    });

    root.querySelectorAll('[data-expand-log]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-expand-log'));
        ui.expandedLogId = ui.expandedLogId === id ? null : id;
        render();
      });
    });

    root.querySelectorAll('[data-retry-log]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-retry-log'));
        var orig = (nst.sendLogs || []).filter(function (x) { return x.id === id; })[0];
        if (!orig) return;
        var eligibility = getSmsResendState(orig, nst);
        if (eligibility.mode !== 'action') {
          window.AppUI.toast(eligibility.label || '当前记录不满足改发短信条件', 'warning');
          return;
        }
        var confirmMsg = '确认对「' + orig.targetName + '」的「' + orig.typeLabel + '」' + eligibility.label + '？\n当前为原型演示，提交后仅生成「模拟测试」记录，不触发真实短信扣费。';
        if (!window.confirm(confirmMsg)) return;

        var newId = window.AppStore.allocId('log');
        var newRecord = {
          id: newId,
          sourceLogId: orig.id,
          storeId: orig.storeId,
          ruleId: orig.ruleId,
          typeLabel: orig.typeLabel,
          audience: orig.audience,
          targetName: orig.targetName,
          hasPhone: orig.hasPhone,
          channelCode: 'sms',
          statusCode: 'simulated',
          time: window.AppStore.nowStr(),
          content: orig.content,
          failReason: '演示环境模拟补发记录（未对接真实短信网关）',
          resentLogId: null
        };
        orig.resentLogId = newId;
        nst.sendLogs.unshift(newRecord);

        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          orig.resentLogId = null;
          nst.sendLogs.shift();
          window.AppUI.toast(saveRes.error || '提交失败，请重试', 'error');
          return;
        }
        render();
        window.AppUI.toast('已生成短信模拟补发记录（未实际外发）', 'info');
      });
    });
  }

  function bindManualEvents(root, nst) {
    var acct = window.AppStore.getActiveAccount();

    root.querySelectorAll('[data-man-sub]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.manualSubTab = this.getAttribute('data-man-sub');
        render();
      });
    });

    document.getElementById('manSendBtn').addEventListener('click', function () {
      var storeId = Number(document.getElementById('manStoreSel').value);
      if (!window.AppStore.isStoreAuthorized(storeId)) {
        window.AppUI.toast('所选门店不在权限范围内', 'error');
        return;
      }
      var recipientIds = Array.prototype.slice.call(root.querySelectorAll('input[name="manRecipient"]:checked')).map(function (c) { return c.value; });
      if (!recipientIds.length) {
        window.AppUI.toast('请至少选择一个收件账号', 'warning');
        return;
      }
      var title = document.getElementById('manTitleInput').value.trim();
      var content = document.getElementById('manContentInput').value.trim();
      var priority = document.getElementById('manPrioritySel').value;
      if (!title || !content) {
        window.AppUI.toast('请填写通知标题和正文内容', 'warning');
        return;
      }

      var targetNames = window.AppStore.ACCOUNTS
        .filter(function (a) { return recipientIds.indexOf(a.id) > -1; })
        .map(function (a) { return a.displayName; });

      var newNotice = {
        id: window.AppStore.allocId('notice'),
        storeId: storeId,
        recipientAccountIds: recipientIds,
        senderAccountId: acct.id,
        senderName: acct.displayName,
        targetLabel: targetNames.join('、') + '（' + window.AppStore.getStoreName(storeId) + '）',
        title: title,
        priority: priority,
        content: content,
        createdAt: window.AppStore.nowStr(),
        readBy: []
      };

      nst.manualNotices.unshift(newNotice);
      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        nst.manualNotices.shift();
        window.AppUI.toast(saveRes.error || '发送失败，请重试', 'error');
        return;
      }
      window.AppShell.refreshHeaderBadge();
      ui.manualSubTab = 'outbox';
      render();
      window.AppUI.toast('站内通知已发送', 'success');
    });

    var readAllBtn = document.getElementById('manReadAllBtn');
    if (readAllBtn) {
      readAllBtn.addEventListener('click', function () {
        var allowedIds = window.AppStore.getAuthorizedStoreIds();
        var touched = [];
        nst.manualNotices.forEach(function (n) {
          if (allowedIds.indexOf(Number(n.storeId)) > -1 && (n.recipientAccountIds || []).indexOf(acct.id) > -1) {
            if (!Array.isArray(n.readBy)) n.readBy = [];
            if (n.readBy.indexOf(acct.id) === -1) {
              n.readBy.push(acct.id);
              touched.push(n);
            }
          }
        });
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          touched.forEach(function (n) {
            n.readBy = n.readBy.filter(function (x) { return x !== acct.id; });
          });
          window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
          return;
        }
        window.AppShell.refreshHeaderBadge();
        render();
        window.AppUI.toast('已全部标为已读', 'info');
      });
    }

    root.querySelectorAll('[data-mark-read]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-mark-read'));
        var item = nst.manualNotices.filter(function (x) { return x.id === id; })[0];
        if (!item) return;
        if (!Array.isArray(item.readBy)) item.readBy = [];
        if (item.readBy.indexOf(acct.id) > -1) return;
        item.readBy.push(acct.id);
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          item.readBy = item.readBy.filter(function (x) { return x !== acct.id; });
          window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
          return;
        }
        window.AppShell.refreshHeaderBadge();
        render();
      });
    });
  }

  function bindSmsEvents(root, nst) {
    document.getElementById('smsSaveThreshBtn').addEventListener('click', function () {
      var raw = document.getElementById('smsThreshInp').value.trim();
      if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 100000) {
        window.AppUI.toast('预警阈值请填写 1 至 100000 的整数', 'warning');
        document.getElementById('smsThreshInp').focus();
        return;
      }
      var prev = nst.smsAlertThreshold;
      nst.smsAlertThreshold = parseInt(raw, 10);
      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        nst.smsAlertThreshold = prev;
        window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
        return;
      }
      render();
      window.AppUI.toast('已保存', 'success');
    });

    root.querySelectorAll('[data-jump-rule]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rid = this.getAttribute('data-jump-rule');
        nst.activeTab = 'auto';
        var rule = (nst.rules || []).filter(function (r) { return r.id === rid; })[0];
        if (rule) startEditingRule(rule);
        window.AppShell.refreshSidebar();
        render();
      });
    });
  }

  function bindWecomEvents(root, nst) {
    var guideBtn = document.getElementById('wecomGuideBtn');
    if (guideBtn) guideBtn.addEventListener('click', openWecomGuideModal);

    var addBtn = document.getElementById('wecomAddBtn');
    if (addBtn) addBtn.addEventListener('click', function () { openWecomModal(null); });

    root.querySelectorAll('[data-wecom-sw]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-wecom-sw'));
        var w = (nst.wecomWebhooks || []).filter(function (x) { return x.id === id; })[0];
        if (!w || !window.AppStore.isStoreAuthorized(w.storeId)) return;
        var prev = w.status;
        w.status = this.checked ? 1 : 0;
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          w.status = prev;
          this.checked = prev === 1;
          window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
          return;
        }
        render();
      });
    });

    root.querySelectorAll('[data-wecom-test]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-wecom-test'));
        var w = (nst.wecomWebhooks || []).filter(function (x) { return x.id === id; })[0];
        if (!w || !window.AppStore.isStoreAuthorized(w.storeId)) return;
        var firstRuleId = (w.remindRuleIds && w.remindRuleIds[0]) || 'staff_doc_booking';
        var r = getRuleById(firstRuleId, nst) || getStaffRules(nst)[0];
        var store = window.AppStore.getStore(w.storeId);
        var content = r ? renderWecomPreviewText(r, { store: store }) : '【模拟测试】门店企业微信通知测试。';
        nst.sendLogs.unshift({
          id: window.AppStore.allocId('log'),
          storeId: w.storeId,
          ruleId: r ? r.id : 'staff_doc_booking',
          typeLabel: (r ? r.categoryName : '企业微信通知') + '（模拟测试）',
          audience: 'staff',
          targetName: w.groupName,
          hasPhone: false,
          channelCode: 'wecom',
          statusCode: 'simulated',
          time: window.AppStore.nowStr(),
          content: content,
          failReason: '原型模拟测试，未向真实企业微信群外发消息',
          resentLogId: null
        });
        window.AppStore.save();
        window.AppUI.toast('已生成「' + w.groupName + '」模拟测试记录（未向真实群发送）', 'info');
        render();
      });
    });

    root.querySelectorAll('[data-wecom-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-wecom-edit'));
        var w = (nst.wecomWebhooks || []).filter(function (x) { return x.id === id; })[0];
        if (w) openWecomModal(w);
      });
    });

    root.querySelectorAll('[data-wecom-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-wecom-del'));
        var idx = -1;
        for (var i = 0; i < nst.wecomWebhooks.length; i++) {
          if (nst.wecomWebhooks[i].id === id) { idx = i; break; }
        }
        if (idx === -1) return;
        var target = nst.wecomWebhooks[idx];
        if (!window.AppStore.isStoreAuthorized(target.storeId)) return;
        if (!window.confirm('确认删除通知群「' + target.groupName + '」？')) return;
        nst.wecomWebhooks.splice(idx, 1);
        getStaffRules(nst).forEach(function (r) {
          if (Array.isArray(r.wecomGroupIds)) {
            r.wecomGroupIds = r.wecomGroupIds.filter(function (x) { return Number(x) !== id; });
          }
        });
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          nst.wecomWebhooks.splice(idx, 0, target);
          window.AppUI.toast(saveRes.error || '删除失败，请重试', 'error');
          return;
        }
        render();
        window.AppUI.toast('已删除', 'success');
      });
    });

    root.querySelectorAll('[data-wc-tpl-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openWecomTemplateModal(this.getAttribute('data-wc-tpl-edit'));
      });
    });

    root.querySelectorAll('[data-wc-tpl-preview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openWecomTemplatePreviewModal(this.getAttribute('data-wc-tpl-preview'), this.getAttribute('data-wc-grp-id'));
      });
    });

    root.querySelectorAll('[data-wc-tpl-reset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rid = this.getAttribute('data-wc-tpl-reset');
        var r = getRuleById(rid, nst);
        if (!r) return;
        if (!window.confirm('确认将「' + r.categoryName + '」的企微群消息模板恢复为平台默认文案？')) return;
        r.wecomTemplateTitle = r.wecomDefaultTitle || r.categoryName;
        r.wecomTemplateBody = r.wecomDefaultBody || '';
        r.enabledOptionalFields = [];
        window.AppStore.save();
        render();
        window.AppUI.toast('已恢复默认企微模板', 'success');
      });
    });

    root.querySelectorAll('[data-jump-rule]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rid = this.getAttribute('data-jump-rule');
        nst.activeTab = 'auto';
        var rule = getRuleById(rid, nst);
        if (rule) startEditingRule(rule);
        window.AppShell.refreshSidebar();
        render();
      });
    });
  }

  return {
    render: render,
    validateRuleConfig: validateRuleConfig,
    validateWecomTemplate: validateWecomTemplate,
    getSmsResendState: getSmsResendState,
    computeFollowupNodeDate: computeFollowupNodeDate,
    renderWecomPreviewText: renderWecomPreviewText,
    renderFollowupCopy: renderFollowupCopy,
    applyOptionalFieldToggle: applyOptionalFieldToggle,
    evaluatePatientNotificationPlan: evaluatePatientNotificationPlan,
    evaluateStaffWecomDispatch: evaluateStaffWecomDispatch,
    FOLLOWUP_SERVICE_MODES: FOLLOWUP_SERVICE_MODES,
    STATUS_LABELS: STATUS_LABELS
  };
})();
