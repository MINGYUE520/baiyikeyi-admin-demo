/* =========================================================
   机构资料模块
   - 基本信息（已移出特色服务）
   - 门店服务与接诊方向（按 接诊方向 → 特色技术 → 特色服务 → 医保信息 统一管理）
   - 图片素材（机构 Logo 自动生成工作台 + 16:9 轮播图管理 + 品牌轮播图生成 + 恢复默认）
   ========================================================= */
window.OrgModule = (function () {
  var viewState = {
    selectedStoreId: null,
    draftTechIds: null,
    draftTechMode: null,
    draftDirty: false,
    applyTargetStoreIds: []
  };

  var REGION_OPTIONS = {
    '四川省': {
      '成都市': ['锦江区', '青羊区', '金牛区', '武侯区', '成华区', '高新区'],
      '绵阳市': ['涪城区', '游仙区']
    },
    '海南省': {
      '海口市': ['龙华区', '美兰区', '秀英区', '琼山区'],
      '三亚市': ['吉阳区', '天涯区']
    },
    '重庆市': {
      '重庆市': ['渝中区', '江北区', '南岸区']
    }
  };

  var QUEUE_MODES = [
    { value: 'continuous', label: '连续排号' },
    { value: 'slot', label: '按时段排号' },
    { value: 'ampm', label: '上下午分开排号' },
    { value: 'machine', label: '排号机（叫号系统扫码排号）' },
    { value: 'scan', label: '扫码排号（按先后顺序排号）' }
  ];

  function esc(s) {
    return window.AppUI.esc(s);
  }

  function ensureStoreSelection() {
    var stores = window.AppStore.getAuthorizedStores();
    if (!stores.length) {
      viewState.selectedStoreId = null;
      return null;
    }
    var found = stores.filter(function (s) { return s.id === Number(viewState.selectedStoreId); })[0];
    if (!found) {
      found = stores.filter(function (s) { return s.qualification === 'medical'; })[0] || stores[0];
      viewState.selectedStoreId = found.id;
      resetDraftFromSaved(found.id);
    }
    return found;
  }

  function resetDraftFromSaved(storeId) {
    var prof = window.AppStore.getStoreTechProfile(storeId);
    viewState.draftTechIds = (prof.items || [])
      .filter(function (it) { return it && it.status !== 'revoked'; })
      .map(function (it) { return it.techId; });
    viewState.draftTechMode = prof.techMode || 'unset';
    viewState.draftDirty = false;
    viewState.applyTargetStoreIds = [];
  }

  function getSavedActiveTechIds(storeId) {
    var prof = window.AppStore.getStoreTechProfile(storeId);
    return (prof.items || [])
      .filter(function (it) { return it && it.status !== 'revoked'; })
      .map(function (it) { return it.techId; });
  }

  function getNewlyAddedTechIds(storeId) {
    var savedSet = {};
    getSavedActiveTechIds(storeId).forEach(function (id) { savedSet[id] = true; });
    return (viewState.draftTechIds || []).filter(function (id) { return !savedSet[id]; });
  }

  // ==================== 门店服务与接诊方向（统一顺序：接诊方向 → 特色技术 → 特色服务 → 医保信息） ====================
  function renderStoreServiceAndDirectionSection(store, canEdit, canAudit) {
    var stores = window.AppStore.getAuthorizedStores();
    var multiStore = stores.length > 1;
    var isMedicalStore = store && store.qualification === 'medical';
    var techCat = window.AppStore.getTechniqueCatalog();
    var techIdx = window.BYKYDirectionEngine.buildTechniqueIndex(techCat);
    var quickIds = (techCat.selection && techCat.selection.quickPickIds) || [];
    var prof = store ? window.AppStore.getStoreTechProfile(store.id) : { items: [], techMode: 'unset' };
    var savedMap = {};
    (prof.items || []).forEach(function (it) { savedMap[it.techId] = it; });

    var storeSelectorHtml = multiStore ? (
      '<div style="display:flex;align-items:center;gap:8px;">'
      + '<span style="font-size:12px;color:#64748B;">当前门店</span>'
      + '<select class="form-select rect" id="orgTechStoreSelect" style="min-width:210px;">'
      + stores.map(function (s) {
        return '<option value="' + s.id + '"' + (store && s.id === store.id ? ' selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('')
      + '</select>'
      + '</div>'
    ) : '';

    if (!store) {
      return '<div class="org-section-card"><div class="form-hint">当前账号暂无授权门店。</div></div>';
    }

    // 1. 接诊方向（由本店有效医生聚合得出）
    var agg = window.AppStore.getStoreAggregatedDirections(store.id);
    var storeDoctors = (window.AppStore.getState().doctors || []).filter(function (d) {
      return Number(d.storeId) === store.id && d.status === 1 && d.active !== false;
    });
    var unsetDocs = storeDoctors.filter(function (d) {
      return !Array.isArray(d.directionIds) || !d.directionIds.length;
    });

    var dirContentHtml = '';
    if (!isMedicalStore) {
      dirContentHtml = '<span class="tag tag-gray">非医疗门店不展示医疗接诊方向</span>';
    } else if (agg.groups.length) {
      dirContentHtml = '<div class="org-dir-readonly-row">'
        + agg.groups.map(function (g) {
          var l2List = (g.children || []).map(function (c) { return c.l2Name; }).join('、');
          return '<span class="org-dir-chip" title="' + esc(l2List || g.l1Name) + '">' + esc(g.l1Name) + '</span>';
        }).join('')
        + '<button type="button" class="link-btn" id="btnOrgViewDoctors">查看医生</button>'
        + (unsetDocs.length && canEdit
          ? '<button type="button" class="link-btn muted" id="btnOrgFillUnsetDoctors">待补充医生（' + unsetDocs.length + '）</button>'
          : '')
        + '</div>';
    } else {
      dirContentHtml = '<div class="org-dir-empty">'
        + '<span>暂未配置接诊方向</span>'
        + (canEdit ? (
          storeDoctors.length
            ? '<button type="button" class="btn btn-sm btn-soft-primary" id="btnOrgFillUnsetDoctors">为医生选择方向</button>'
              + '<button type="button" class="btn btn-sm btn-outline" id="btnOrgAddDoctor">添加医生</button>'
            : '<button type="button" class="btn btn-sm btn-soft-primary" id="btnOrgAddDoctor">添加医生</button>'
        ) : '')
        + '</div>';
    }

    // 2. 特色技术（仅显示一次，删除重复的已生效标签列表；仅非正常状态展示简短状态与审核操作）
    var techBodyHtml = '';
    if (!isMedicalStore) {
      techBodyHtml = '<div class="form-row">'
        + '<div class="form-label-cell">特色技术</div>'
        + '<div><span class="tag tag-gray">当前门店为非医疗养生门店，不配置医疗特色技术</span></div>'
        + '</div>';
    } else {
      var draftIds = Array.isArray(viewState.draftTechIds) ? viewState.draftTechIds : [];
      var draftSet = {};
      draftIds.forEach(function (id) { draftSet[id] = true; });

      var orderedQuick = [];
      draftIds.forEach(function (id) {
        if (techIdx.byId[id] && orderedQuick.indexOf(id) === -1) orderedQuick.push(id);
      });
      quickIds.forEach(function (id) {
        if (techIdx.byId[id] && orderedQuick.indexOf(id) === -1) orderedQuick.push(id);
      });

      var chipsHtml = orderedQuick.map(function (id) {
        var def = techIdx.byId[id];
        var checked = Boolean(draftSet[id]);
        var savedItem = savedMap[id];
        var isPending = checked && savedItem && savedItem.status === 'pending';
        var cls = 'tech-chip' + (checked ? ' selected' : '') + (isPending ? ' pending' : '');
        return '<button type="button" class="' + cls + '" data-quick-tech="' + esc(id) + '"' + (canEdit ? '' : ' disabled') + ' title="' + esc(def.sourceName) + '">'
          + '<span>' + esc(def.label) + '</span>'
          + (isPending ? '<span style="font-size:10.5px;color:#B45309;">待审核</span>' : (checked ? '<span aria-hidden="true">✓</span>' : ''))
          + '</button>';
      }).join('');

      var actionBtnsHtml = canEdit ? (
        '<button type="button" class="btn btn-sm btn-outline" id="btnOpenTechPicker">选择更多</button>'
        + (draftIds.length ? '<button type="button" class="btn btn-sm btn-outline" id="btnClearDraftTech">清空</button>' : '')
        + (!draftIds.length && viewState.draftTechMode !== 'none_needed'
          ? '<button type="button" class="btn btn-sm btn-outline" id="btnDeferTech">暂不设置</button>'
          : '')
      ) : '';

      var statusNoteHtml = '';
      if (!draftIds.length && viewState.draftTechMode === 'none_needed') {
        statusNoteHtml = '<div class="form-hint">当前已设为暂不展示特色技术，居民端将隐藏该项。</div>';
      }

      // 仅对“待审核 / 已撤回”的非正常条目提供简短状态与审核操作，不重复展示已生效列表
      var abnormalItems = (prof.items || []).filter(function (it) {
        return it && techIdx.byId[it.techId] && it.status !== 'approved';
      });
      var abnormalBarHtml = abnormalItems.length ? (
        '<div class="tech-status-list" style="margin-top:8px;">'
        + abnormalItems.map(function (it) {
          var def = techIdx.byId[it.techId];
          var stTag = it.status === 'pending'
            ? '<span class="tag tag-amber">待审核</span>'
            : '<span class="tag tag-gray">已撤回</span>';
          var auditBtns = '';
          if (canAudit) {
            auditBtns += '<button type="button" class="tech-status-btn" data-audit-tech="' + esc(it.techId) + '" data-audit-act="approved">通过</button>';
            if (it.status === 'pending') {
              auditBtns += '<button type="button" class="tech-status-btn danger" data-audit-tech="' + esc(it.techId) + '" data-audit-act="revoked">撤回</button>';
            }
          }
          return '<div class="tech-status-pill"><span>' + esc(def.label) + '</span>' + stTag + auditBtns + '</div>';
        }).join('')
        + '</div>'
      ) : '';

      var otherMedStores = stores.filter(function (s) {
        return s.id !== store.id && s.qualification === 'medical';
      });
      var newlyAdded = getNewlyAddedTechIds(store.id);
      var multiApplyHtml = (canEdit && multiStore && otherMedStores.length && newlyAdded.length) ? (
        '<div style="margin-top:10px;padding:8px 12px;background:#F8FAFD;border:1px solid #E6ECF5;border-radius:8px;">'
        + '<div style="font-size:12px;color:#334155;margin-bottom:6px;font-weight:500;">将本次新增的 ' + newlyAdded.length + ' 项技术同步应用到其他门店（仅追加新增项，不覆盖原勾选）：</div>'
        + '<div class="checkbox-group" style="padding-top:0;">'
        + otherMedStores.map(function (os) {
          var checked = viewState.applyTargetStoreIds.indexOf(os.id) > -1;
          return '<label class="checkbox-label"><input type="checkbox" data-apply-store="' + os.id + '"' + (checked ? ' checked' : '') + '><span>' + esc(os.name) + '</span></label>';
        }).join('')
        + '</div>'
        + '</div>'
      ) : '';

      var saveBarHtml = (canEdit && viewState.draftDirty) ? (
        '<div style="margin-top:10px;display:flex;align-items:center;gap:8px;">'
        + '<button type="button" class="btn btn-sm btn-primary" id="btnSaveTechOnly">保存特色技术</button>'
        + '<button type="button" class="btn btn-sm btn-outline" id="btnCancelTechDraft">取消</button>'
        + '</div>'
      ) : '';

      techBodyHtml = '<div class="form-row">'
        + '<div class="form-label-cell">特色技术</div>'
        + '<div>'
        + '  <div class="tech-chip-row">' + chipsHtml + actionBtnsHtml + '</div>'
        + statusNoteHtml
        + multiApplyHtml
        + saveBarHtml
        + abnormalBarHtml
        + '</div>'
        + '</div>';
    }

    // 3. 特色服务（按门店维护 8 项规范服务，保留单店核验自定义项，不向其他门店广播未归属历史项）
    var svcOptions = (window.ClinicPublicRules && window.ClinicPublicRules.SERVICE_OPTIONS) || [
      '中药代煎', '中药配送', '中药分装', '中药房', '夜间门诊', '周末门诊', '无障碍通道', '停车服务'
    ];
    var svcProf = window.AppStore.getStoreServiceProfile(store.id);
    var curSvcs = Array.isArray(svcProf.services) ? svcProf.services : [];
    var customSvcs = Array.isArray(svcProf.customVerifiedServices) ? svcProf.customVerifiedServices : [];
    var pendingLegacy = (window.AppStore.getState().orgProfile && window.AppStore.getState().orgProfile.legacyPendingServices) || [];

    var serviceChecksHtml = '<div class="service-check-grid">'
      + svcOptions.map(function (name) {
        var checked = curSvcs.indexOf(name) > -1;
        return '<label class="checkbox-label"><input type="checkbox" data-store-service="' + esc(name) + '"' + (checked ? ' checked' : '') + (canEdit ? '' : ' disabled') + '><span>' + esc(name) + '</span></label>';
      }).join('')
      + '</div>';

    var customVerifiedHtml = customSvcs.length ? (
      '<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">'
      + '<span style="font-size:11.5px;color:#64748B;">本门店专有服务：</span>'
      + customSvcs.map(function (cv) {
        return '<span class="tag tag-blue">' + esc(cv) + '</span>';
      }).join('')
      + '</div>'
    ) : '';

    var legacyPendingHtml = (canEdit && pendingLegacy.length) ? (
      '<div class="service-legacy-bar">'
      + '  <span>历史未归属门店的特色服务：<strong>' + esc(pendingLegacy.join('、')) + '</strong>（未自动广播到全部门店）</span>'
      + '  <div style="display:flex;gap:6px;">'
      + '    <button type="button" class="btn btn-sm btn-primary" id="btnAssignLegacySvc">归入当前门店</button>'
      + '    <button type="button" class="btn btn-sm btn-outline" id="btnDismissLegacySvc">暂不迁入</button>'
      + '  </div>'
      + '</div>'
    ) : '';

    // 4. 医保信息（独立核验展示，严禁直接勾选“医保报销”，未核验不显示“不支持医保”）
    var ins = window.AppStore.getStoreInsuranceProfile(store.id);
    var insEff = window.AppStore.isStoreInsuranceEffective(store.id);
    var today = window.AppStore.getBeijingToday();
    var isExpired = Boolean(ins.verified && ins.expireAt && ins.expireAt < today);
    var isAddrMismatch = Boolean(ins.verified && ins.verifiedAddress && store.address && ins.verifiedAddress.trim() !== store.address.trim());

    var insBadgeHtml = '';
    var insMetaHtml = '';
    if (insEff) {
      insBadgeHtml = '<span class="tag tag-green">已核验 · 医保定点</span>';
      insMetaHtml = '<span>编号：<strong>' + esc(ins.storeCode) + '</strong></span>'
        + '<span style="color:#64748B;">来源：' + esc(ins.source) + '</span>'
        + (ins.expireAt ? '<span style="color:#64748B;">有效期至：' + esc(ins.expireAt) + '</span>' : '');
    } else if (isExpired) {
      insBadgeHtml = '<span class="tag tag-amber">核验已过期</span>';
      insMetaHtml = '<span style="color:#92400E;">有效期至 ' + esc(ins.expireAt) + '，过期期间居民端自动隐藏医保标识</span>';
    } else if (isAddrMismatch) {
      insBadgeHtml = '<span class="tag tag-amber">地址待复核</span>';
      insMetaHtml = '<span style="color:#92400E;">门店地址与核验地址不一致，复核前居民端不展示医保标识</span>';
    } else {
      insBadgeHtml = '<span class="tag tag-gray">未核验</span>';
      insMetaHtml = '<span style="color:#64748B;">医保定点标识由平台核验生效，不通过自主勾选开启</span>';
    }

    var insuranceRowHtml = '<div class="form-row" style="margin-bottom:0;">'
      + '<div class="form-label-cell">医保信息</div>'
      + '<div class="insurance-info-box">'
      + '  <div class="insurance-info-meta">' + insBadgeHtml + insMetaHtml + '</div>'
      + '  <button type="button" class="btn btn-sm btn-outline" id="btnViewInsuranceDetail">' + (insEff || isExpired || isAddrMismatch ? '查看核验详情' : '核验说明') + '</button>'
      + '</div>'
      + '</div>';

    return '<div class="org-section-card" id="orgTechSection">'
      + '  <div class="org-section-head">'
      + '    <h3 class="org-section-title">' + window.AppIcons.get('shield') + '<span>门店服务与接诊方向</span></h3>'
      + storeSelectorHtml
      + '  </div>'
      + '  <div class="form-row">'
      + '    <div class="form-label-cell">接诊方向</div>'
      + '    <div>' + dirContentHtml + '</div>'
      + '  </div>'
      + techBodyHtml
      + '  <div class="form-row">'
      + '    <div class="form-label-cell">特色服务</div>'
      + '    <div>' + serviceChecksHtml + customVerifiedHtml + legacyPendingHtml + '</div>'
      + '  </div>'
      + insuranceRowHtml
      + '</div>';
  }

  // ==================== 医保核验详情弹窗 ====================
  function openInsuranceDetailModal(store, canAudit) {
    var ins = window.AppStore.getStoreInsuranceProfile(store.id);
    var insEff = window.AppStore.isStoreInsuranceEffective(store.id);
    var detailsText = Array.isArray(ins.detailServices) ? ins.detailServices.join('、') : '';

    var bodyHtml = '<div style="margin-bottom:12px;padding:10px 12px;border-radius:8px;background:#F8FAFD;border:1px solid #E2E8F0;font-size:12.5px;color:#334155;">'
      + '<div><strong>门店名称：</strong>' + esc(store.name) + '</div>'
      + '<div style="margin-top:4px;"><strong>登记地址：</strong>' + esc(store.address || '-') + '</div>'
      + '<div style="margin-top:4px;"><strong>展示状态：</strong>' + (insEff ? '<span class="tag tag-green">居民端展示「医保定点」</span>' : '<span class="tag tag-gray">居民端暂不展示医保标识</span>') + '</div>'
      + '</div>'
      + '<div class="form-row"><div class="form-label-cell">核验状态</div><div>'
      + (canAudit
        ? '<select class="form-select rect" id="mInsStatus" style="width:100%;">'
          + '<option value="unverified"' + (ins.verificationStatus !== 'verified' ? ' selected' : '') + '>未核验</option>'
          + '<option value="verified"' + (ins.verificationStatus === 'verified' ? ' selected' : '') + '>已核验通过</option>'
          + '</select>'
        : '<input type="text" class="form-control rect" style="width:100%;" value="' + (ins.verificationStatus === 'verified' ? '已核验通过' : '未核验') + '" disabled>')
      + '</div></div>'
      + '<div class="form-row"><div class="form-label-cell">核验来源</div><div><input type="text" class="form-control rect" id="mInsSource" style="width:100%;" value="' + esc(ins.source || '') + '" placeholder="如 国家医保信息平台定点医药机构名录"' + (canAudit ? '' : ' disabled') + '></div></div>'
      + '<div class="form-row inline-2">'
      + '  <div class="form-label-cell">定点编码</div><div><input type="text" class="form-control rect" id="mInsCode" style="width:100%;" value="' + esc(ins.storeCode || '') + '" placeholder="定点机构编码"' + (canAudit ? '' : ' disabled') + '></div>'
      + '  <div class="form-label-cell">有效期至</div><div><input type="date" class="form-control rect" id="mInsExpire" style="width:100%;" value="' + esc(ins.expireAt || '') + '"' + (canAudit ? '' : ' disabled') + '></div>'
      + '</div>'
      + '<div class="form-row"><div class="form-label-cell">核验地址</div><div><input type="text" class="form-control rect" id="mInsAddr" style="width:100%;" value="' + esc(ins.verifiedAddress || store.address || '') + '" placeholder="须与门店登记地址一致"' + (canAudit ? '' : ' disabled') + '></div></div>'
      + '<div class="form-row" style="margin-bottom:0;"><div class="form-label-cell">支持项目</div><div><input type="text" class="form-control rect" id="mInsDetails" style="width:100%;" value="' + esc(detailsText) + '" placeholder="如 门诊统筹、个人账户刷卡、中药饮片报销"' + (canAudit ? '' : ' disabled') + '></div></div>';

    window.AppUI.openModal({
      title: '医保定点核验信息',
      size: 'md',
      body: bodyHtml,
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">关闭</button>'
        + (canAudit ? '<button type="button" class="btn btn-primary" id="btnSaveInsVerify">更新核验记录</button>' : '')
    });

    var saveBtn = document.getElementById('btnSaveInsVerify');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        var stVal = document.getElementById('mInsStatus').value;
        var src = document.getElementById('mInsSource').value.trim();
        var code = document.getElementById('mInsCode').value.trim();
        var exp = document.getElementById('mInsExpire').value.trim();
        var addr = document.getElementById('mInsAddr').value.trim();
        var dets = document.getElementById('mInsDetails').value.split(/[、,，\s]+/).filter(Boolean);
        if (stVal === 'verified' && (!src || !code)) {
          window.AppUI.toast('已核验记录必须填写核验来源与定点编码', 'warning');
          return;
        }
        ins.verificationStatus = stVal;
        ins.verified = stVal === 'verified';
        ins.insured = stVal === 'verified';
        ins.source = src;
        ins.storeCode = code;
        ins.verifiedAddress = addr;
        ins.verifiedAt = stVal === 'verified' ? window.AppStore.getBeijingToday() : '';
        ins.expireAt = exp;
        ins.detailServices = dets;
        var sr = window.AppStore.save();
        if (!sr.ok) {
          window.AppUI.toast(sr.error || '保存失败，请重试', 'error');
          return;
        }
        window.AppUI.closeModal(true);
        window.AppUI.toast('医保核验记录已更新', 'success');
        render();
      });
    }
  }

  // ==================== 机构标志与品牌轮播图工作台 ====================
  function openLogoStudioModal() { openBrandStudio(false); }
  function openBannerStudioModal() { openBrandStudio(true); }

  // 历史上传可能残留 logoMeta。尺寸、模板、两角底色、四边框线均吻合才接受旧生成标志。
  function isLegacyBrandLogo(img, meta) {
    if (!img || img.naturalWidth !== 1024 || img.naturalHeight !== 1024 || meta.source ||
        !window.BrandStudio.LOGO_TEMPLATES.some(t => t.id === meta.templateId)) return false;
    const sample = {
      cinnabar: [184,41,47,139,24,30,246,217,142], pine: [24,90,71,14,58,46,232,204,134],
      sapphire: [28,78,153,16,49,105,245,224,168], amber: [197,154,85,152,112,50,255,243,212],
      ink_jade: [27,75,85,16,50,57,231,203,136]
    }[meta.paletteId];
    if (!Array.isArray(sample)) return false;
    const points = [[5,5], [1018,1018], [500,44], [500,36], [500,980], [500,988],
      [44,500], [36,500], [980,500], [988,500]];
    const g = document.createElement('canvas').getContext('2d');
    points.forEach(([x,y], i) => g.drawImage(img, x, y, 1, 1, i, 0, 1, 1));
    const px = g.getImageData(0, 0, points.length, 1).data;
    return points.every((_, i) => px[i * 4 + 3] === 255) && [0,1,2].every(c => {
      if (Math.abs(px[c] - sample[c]) > 4 || Math.abs(px[4+c] - sample[3+c]) > 4) return false;
      return [2,4,6,8].every(i => {
        const k = i * 4 + c;
        return Math.abs(px[k] - (px[k+4] * .58 + sample[6+c] * .42)) < 5;
      });
    });
  }

  function openBrandStudio(isBanner) {
    const studio = window.BrandStudio;
    if (!studio) return window.AppUI.toast('品牌生成组件未就绪', 'error');
    const prof = window.AppStore.getState().orgProfile;
    const original = prof.logo;
    const meta = prof.logoMeta || {};
    const palettes = studio.PALETTES;
    const savedPalette = palettes.find(p => p.id === meta.paletteId);
    const templates = studio.LOGO_TEMPLATES;
    const cfg = {
      name: prof.name || '百医可依国医馆',
      shortName: prof.shortName || meta.shortName || '',
      subtitle: '预约挂号 · 查看出诊安排',
      templateId: (templates.find(t => t.id === meta.templateId) || templates[0]).id,
      paletteId: (savedPalette || palettes[0]).id,
      layoutId: 'herb', show: true, onlyLogo: false
    };
    const kind = isBanner ? 'Banner' : 'Logo';
    const wrapId = isBanner ? 'bannerStudioInner' : 'logoStudioInner';
    const palKey = isBanner ? 'data-bs-bpal' : 'data-bs-pal';
    const nameKey = isBanner ? 'bsBanName' : 'bsLogoName';
    const extraKey = isBanner ? 'bsBanSub' : 'bsLogoShort';
    const size = isBanner ? '1344 × 756' : '1024 × 1024';
    const choices = isBanner ? studio.BANNER_LAYOUTS : templates;
    const choiceKey = isBanner ? 'data-bs-layout' : 'data-bs-tpl';
    const previewId = 'brand' + kind + 'PreviewImg';
    const uploaded = Boolean(original && !(meta.source === 'brand-studio' && savedPalette));
    let inspecting = uploaded, legacy = false, loadFailed = false, chosen = false;
    let backgroundReady = !isBanner, mode = 'both';
    const modeList = [['both','标志和文字'],['only','仅标志'],['text','仅文字']];
    const previewSize = isBanner ? 'width="1344" height="756"' : 'width="1024" height="1024"';
    const thumbSize = isBanner ? 'width="224" height="126"' : 'width="144" height="144"';

    window.AppUI.openModal({
      title: isBanner ? '用标志生成机构品牌轮播图（16:9）' : '自动生成机构标志（Logo）',
      size: 'lg',
      body: '<div id="' + wrapId + '" class="brand-studio' + (isBanner ? ' is-banner' : '') + '"></div>',
      footer: '<button type="button" class="btn btn-outline" id="btn' + kind + 'Download" disabled>下载 PNG</button>'
        + '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btn' + kind + 'Apply" disabled>'
        + (isBanner ? '加入机构轮播图' : '使用此标志') + '</button>'
    });
    const wrap = document.getElementById(wrapId);
    const apply = document.getElementById('btn' + kind + 'Apply');
    const download = document.getElementById('btn' + kind + 'Download');
    wrap.innerHTML = '<div class="bs-preview">'
      + '<canvas id="' + previewId + '" ' + previewSize + ' aria-label="成品预览"></canvas>'
      + '<div class="bs-caption">' + size + ' px　·　PNG</div>'
      + '<div class="bs-message" role="status"></div></div>'
      + '<div class="bs-settings"><div class="bs-fields">'
      + '<label>机构名称<input class="form-control rect" id="' + nameKey + '" value="' + esc(cfg.name) + '"></label>'
      + '<label>' + (isBanner ? '副标题' : '简称') + '<small>选填</small>'
      + '<input class="form-control rect" id="' + extraKey + '" value="' + esc(isBanner ? cfg.subtitle : cfg.shortName) + '" placeholder="' + (isBanner ? '留空即隐藏' : '建议 2–4 字') + '"></label></div>'
      + (isBanner ? '<div class="bs-modes" role="group" aria-label="展示方式">'
        + modeList.map(m => '<button type="button" data-bs-mode="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' : '')
      + '<div class="bs-label">' + (isBanner ? '轮播版式' : '标志模板') + '</div>'
      + '<div class="bs-templates">' + choices.map(item =>
          '<button type="button" ' + choiceKey + '="' + item.id + '" title="' + esc(item.desc || item.name) + '">'
          + '<canvas aria-hidden="true" ' + thumbSize + '></canvas><span>' + item.name + '</span></button>'
        ).join('') + '</div>'
      + '<div class="bs-label">品牌配色<small>仅用于标志和轮播图</small></div>'
      + '<div class="bs-palette">' + palettes.map(p =>
          '<button type="button" ' + palKey + '="' + p.id + '" style="--bg:' + p.bg + ';--mist:' + p.mist + ';--ink:' + p.ink + ';--accent:' + p.accent + '">'
          + '<span class="bs-swatch"></span>' + p.name + '</button>'
        ).join('') + '</div></div>';

    const canvas = document.getElementById(previewId);
    const name = document.getElementById(nameKey);
    const extra = document.getElementById(extraKey);
    const message = wrap.querySelector('.bs-message');
    const thumbs = Array.from(wrap.querySelectorAll('[' + choiceKey + ']'));
    const isOwn = () => uploaded && !legacy;

    function update() {
      if (!wrap.isConnected) return;
      cfg.name = name.value;
      cfg[isBanner ? 'subtitle' : 'shortName'] = extra.value;
      cfg.show = mode !== 'text';
      cfg.onlyLogo = mode === 'only';
      name.disabled = extra.disabled = cfg.onlyLogo;
      const active = palettes.find(p => p.id === cfg.paletteId);
      wrap.style.setProperty('--selected', active.accent);
      wrap.style.setProperty('--tint', active.bg);
      wrap.style.setProperty('--deep', active.ink);
      const key = isBanner ? 'layoutId' : 'templateId';
      wrap.querySelectorAll('button').forEach(b => {
        const selected = b.getAttribute(choiceKey) === cfg[key] || b.getAttribute(palKey) === cfg.paletteId || b.dataset.bsMode === mode;
        b.setAttribute('aria-pressed', String(selected));
        b.classList.toggle('active', selected);
      });
      const missing = !cleanName() && !cfg.onlyLogo;
      const lock = isBanner && cfg.show && isOwn() && (inspecting || loadFailed);
      const ready = !lock && (backgroundReady || cfg.layoutId !== 'herb');
      let tip = '';
      if (lock && loadFailed) tip = '标志读取失败，可选择「仅文字」。';
      else if (!ready) tip = '正在准备预览…';
      else if (missing) tip = '请填写机构名称。';
      else if (!isBanner && inspecting) tip = '正在核对已有标志…';
      else if (!isBanner && isOwn()) tip = '已保留上传的标志，可下载新设计。';
      else if (!isBanner && legacy && !chosen) tip = '旧标志已保留。请先选择新配色，再确认使用。';
      download.disabled = !ready || missing;
      apply.disabled = download.disabled || (!isBanner && (inspecting || isOwn() || (legacy && !chosen)));
      canvas.style.visibility = ready ? 'visible' : 'hidden';
      try {
        const paint = isBanner ? studio.renderBannerToCanvas : studio.renderLogoToCanvas;
        if (ready) paint(canvas, cfg);
        thumbs.forEach(b => {
          const thumb = b.querySelector('canvas');
          const id = b.getAttribute(choiceKey);
          const available = !lock && (backgroundReady || id !== 'herb');
          thumb.style.visibility = available ? 'visible' : 'hidden';
          if (available) paint(thumb, { ...cfg, [key]: id });
        });
      } catch (err) {
        download.disabled = apply.disabled = true;
        tip = '无法生成预览，请检查素材。';
      }
      message.textContent = tip;
    }
    function cleanName() { return cfg.name.trim() || (!isBanner && cfg.shortName.trim()); }
    wrap.addEventListener('input', update);
    wrap.addEventListener('click', event => {
      const b = event.target.closest('button');
      if (!b) return;
      if (b.hasAttribute(choiceKey)) cfg[isBanner ? 'layoutId' : 'templateId'] = b.getAttribute(choiceKey);
      if (b.hasAttribute(palKey)) { cfg.paletteId = b.getAttribute(palKey); chosen = true; }
      if (b.dataset.bsMode) mode = b.dataset.bsMode;
      update();
    });

    if (isBanner) {
      studio.herbImage.decode().then(() => { backgroundReady = true; update(); }).catch(() => {
        message.textContent = '本草背景加载失败，可选择其他版式。';
      });
    }
    if (uploaded && (isBanner || (meta.templateId && !savedPalette && /^data:image\/png;/i.test(original)))) {
      const input = window.AppStore.isSafeImageSrc(original) ? studio.loadLogo(original) : Promise.reject();
      input.then(img => {
        legacy = isLegacyBrandLogo(img, meta);
        if (!legacy && isBanner) cfg.ownLogoImg = img;
      }).catch(() => { loadFailed = true; }).finally(() => { inspecting = false; update(); });
    } else inspecting = false;
    update();

    function exportPng() {
      try { return canvas.toDataURL('image/png'); }
      catch (e) { window.AppUI.toast('素材无法导出，请检查图片来源', 'error'); }
    }
    download.addEventListener('click', () => {
      const url = exportPng();
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.download = (isBanner ? cfg.name || 'clinic' : cfg.shortName || cfg.name) + (isBanner ? '-banner-16x9.png' : '-logo.png');
      a.click();
    });
    apply.addEventListener('click', () => {
      if (apply.disabled || window.AppStore.getState().orgProfile !== prof || prof.logo !== original) return;
      const url = exportPng();
      if (!url) return;
      const old = { logo: prof.logo, logoMeta: prof.logoMeta, shortName: prof.shortName, carouselImages: prof.carouselImages };
      if (isBanner) {
        prof.carouselImages = (prof.carouselImages || []).concat({ id: 'car_brand_' + Date.now(), url, label: '品牌定制横幅' });
      } else {
        prof.logo = url;
        prof.shortName = cfg.shortName.trim();
        prof.logoMeta = { source: 'brand-studio', templateId: cfg.templateId, paletteId: cfg.paletteId, shortName: prof.shortName };
      }
      const result = window.AppStore.save();
      if (!result.ok) {
        Object.assign(prof, old);
        window.AppUI.toast(result.error || '保存失败，请重试', 'error');
        return;
      }
      window.AppUI.closeModal(true);
      window.AppUI.toast(isBanner ? '已将品牌轮播图加入机构轮播列表' : '已应用自动生成的机构标志', 'success');
      render();
    });
  }

  // ==================== 轮播图模板选择弹窗（四色主题最新原图 + 养生理疗通用横幅） ====================
  function openBannerTemplateModal() {
    var list = (window.AppIcons && window.AppIcons.bannerTemplateLibrary) || [];
    window.AppUI.openModal({
      title: '选择机构轮播图模板',
      size: 'md',
      trackDirty: false,
      body: '<div style="font-size:12px;color:#64748B;margin-bottom:10px;">主动选择模板后将作为机构自定义轮播图保留，切换主题时不会被自动覆盖。</div>'
        + '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;">'
        + list.map(function (item, idx) {
          return '<button type="button" class="project-gallery-card" data-pick-banner-tpl="' + idx + '">'
            + '<img src="' + esc(item.url) + '" alt="' + esc(item.label) + '" style="aspect-ratio:16/9;">'
            + '<div class="project-gallery-cap">'
            + '  <span class="project-gallery-title">' + esc(item.label) + '</span>'
            + '  <span class="project-gallery-sub">' + esc(item.desc) + '</span>'
            + '</div>'
            + '</button>';
        }).join('')
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
    });

    document.querySelectorAll('[data-pick-banner-tpl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = list[Number(this.getAttribute('data-pick-banner-tpl'))];
        if (!item) return;
        var prof = window.AppStore.getState().orgProfile;
        if (!Array.isArray(prof.carouselImages)) prof.carouselImages = [];
        prof.carouselImages.push({
          id: 'car_tpl_' + Date.now(),
          url: item.url,
          label: item.label
        });
        window.AppStore.save();
        window.AppUI.closeModal(true);
        window.AppUI.toast('已添加轮播图：' + item.label, 'success');
        render();
      });
    });
  }

  function render() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var prof = st.orgProfile;
    var canEdit = window.AppStore.canEdit();
    var canAudit = window.AppStore.canAuditTech();
    var curStore = ensureStoreSelection();
    if (curStore && viewState.draftTechIds === null) {
      resetDraftFromSaved(curStore.id);
    }

    var provList = Object.keys(REGION_OPTIONS);
    var curProv = REGION_OPTIONS[prof.province] ? prof.province : provList[0];
    var cityList = Object.keys(REGION_OPTIONS[curProv]);
    var curCity = REGION_OPTIONS[curProv][prof.city] ? prof.city : cityList[0];
    var distList = REGION_OPTIONS[curProv][curCity] || [];
    var curDist = distList.indexOf(prof.district) > -1 ? prof.district : (distList[0] || '');

    var disAttr = canEdit ? '' : ' disabled';

    var logoHtml = prof.logo && window.AppStore.isSafeImageSrc(prof.logo)
      ? '<div class="media-thumb-card is-square">'
        + '<img src="' + esc(prof.logo) + '" alt="机构Logo">'
        + (canEdit ? '<button type="button" class="media-thumb-remove" id="btnRemoveLogo" aria-label="移除Logo">×</button>' : '')
        + '</div>'
      : '<div class="media-thumb-card is-square" style="color:#94A3B8;font-size:11.5px;text-align:center;padding:8px;">未上传标志</div>';

    var customBanners = (prof.carouselImages || []).filter(function (img) {
      return img && window.AppStore.isSafeImageSrc(img.url);
    });
    var activePresetId = (st.theme && st.theme.draft && st.theme.draft.presetId) || 'hong';
    var activePresetObj = window.AppStore.getPresetById(activePresetId);
    var defaultBannerUrl = window.AppStore.getThemeDefaultBanner(activePresetId);

    var bannerCardsHtml = '';
    if (customBanners.length) {
      bannerCardsHtml = '<div class="banner-cards-grid">'
        + customBanners.map(function (img, idx) {
          var total = customBanners.length;
          return '<div class="banner-card-16x9">'
            + '<div class="banner-card-media">'
            + '  <img src="' + esc(img.url) + '" alt="' + esc(img.label || '机构轮播图') + '">'
            + (idx === 0 ? '<span class="banner-primary-badge">首图</span>' : '')
            + '</div>'
            + '<div class="banner-card-bar">'
            + '  <span class="banner-card-label" title="' + esc(img.label || '机构轮播图') + '">' + esc(img.label || ('轮播图 ' + (idx + 1))) + '</span>'
            + (canEdit ? (
              '<div class="banner-card-actions">'
              + (idx > 0 ? '<button type="button" class="banner-mini-btn" data-banner-primary="' + idx + '" title="设为首图">首图</button>' : '')
              + (total > 1 ? '<button type="button" class="banner-mini-btn" data-banner-left="' + idx + '" title="前移"' + (idx === 0 ? ' disabled' : '') + '>←</button>' : '')
              + (total > 1 ? '<button type="button" class="banner-mini-btn" data-banner-right="' + idx + '" title="后移"' + (idx === total - 1 ? ' disabled' : '') + '>→</button>' : '')
              + '<label class="banner-mini-btn" style="display:inline-flex;align-items:center;cursor:pointer;" title="替换图片">换图<input type="file" data-banner-replace="' + idx + '" accept="image/*" hidden></label>'
              + '<button type="button" class="banner-mini-btn danger" data-remove-carousel="' + esc(img.id) + '" title="删除">×</button>'
              + '</div>'
            ) : '')
            + '</div>'
            + '</div>';
        }).join('')
        + '</div>';
    } else {
      bannerCardsHtml = '<div class="banner-cards-grid">'
        + '<div class="banner-card-16x9">'
        + '  <div class="banner-card-media">'
        + '    <img src="' + esc(defaultBannerUrl) + '" alt="主题默认轮播图">'
        + '    <span class="banner-default-badge">主题默认（' + esc(activePresetObj ? activePresetObj.shortLabel : '红') + '）</span>'
        + '  </div>'
        + '  <div class="banner-card-bar"><span class="banner-card-label">随四色主题切换自动联动</span></div>'
        + '</div>'
        + '</div>';
    }

    var lngVal = (typeof prof.lng === 'number' && isFinite(prof.lng)) ? String(prof.lng) : '';
    var latVal = (typeof prof.lat === 'number' && isFinite(prof.lat)) ? String(prof.lat) : '';

    root.innerHTML = '<div class="org-form-wrap">'
      // 1. 基本信息（不含特色服务，特色服务已移入“门店服务与接诊方向”）
      + '<div class="org-section-card">'
      + '  <div class="org-section-head">'
      + '    <h3 class="org-section-title">' + window.AppIcons.get('org') + '<span>基本信息</span></h3>'
      + (canEdit ? '<button type="button" class="btn btn-sm btn-outline" id="btnOrgSecurity">账号与安全设置</button>' : '')
      + '  </div>'
      + '  <div class="form-row inline-2">'
      + '    <div class="form-label-cell"><span class="req-star">*</span>机构名称</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" id="orgNameInput" value="' + esc(prof.name) + '"' + disAttr + '><div class="field-error-text" id="errOrgName"></div></div>'
      + '    <div class="form-label-cell">联系电话</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" id="orgPhoneInput" value="' + esc(prof.phone) + '" placeholder="请输入机构联系电话"' + disAttr + '></div>'
      + '  </div>'
      + '  <div class="form-row inline-2" style="margin-bottom:0;">'
      + '    <div class="form-label-cell">登录账号</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" value="' + esc(prof.account) + '" disabled></div>'
      + '    <div class="form-label-cell">机构简称</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" id="orgShortNameInput" value="' + esc(prof.shortName || '') + '" placeholder="选填，用于生成机构标志"' + disAttr + '></div>'
      + '  </div>'
      + '</div>'

      // 2. 门店服务与接诊方向
      + renderStoreServiceAndDirectionSection(curStore, canEdit, canAudit)

      // 3. 图片素材
      + '<div class="org-section-card">'
      + '  <div class="org-section-head">'
      + '    <h3 class="org-section-title">' + window.AppIcons.get('palette') + '<span>图片素材</span></h3>'
      + '  </div>'
      + '  <div class="form-row">'
      + '    <div class="form-label-cell">机构 Logo</div>'
      + '    <div>'
      + '      <div class="media-thumb-list">'
      + logoHtml
      + (canEdit ? '<label class="btn btn-sm btn-outline" style="cursor:pointer;">上传标志<input type="file" id="orgLogoFile" accept="image/*" hidden></label>'
        + '<button type="button" class="btn btn-sm btn-soft-primary" id="btnOpenLogoStudio">自动生成标志</button>' : '')
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '  <div class="form-row">'
      + '    <div class="form-label-cell">机构轮播图</div>'
      + '    <div>'
      + bannerCardsHtml
      + (canEdit ? (
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
        + '<label class="btn btn-sm btn-outline" style="cursor:pointer;">上传图片<input type="file" id="orgCarouselFile" accept="image/*" hidden></label>'
        + '<button type="button" class="btn btn-sm btn-soft-primary" id="btnOpenBannerStudio">用标志生成轮播图</button>'
        + '<button type="button" class="btn btn-sm btn-outline" id="btnPickCarouselPreset">选择模板</button>'
        + (customBanners.length ? '<button type="button" class="btn btn-sm btn-outline" id="btnRestoreDefaultBanner">恢复默认图片</button>' : '')
        + '</div>'
      ) : '')
      + '    </div>'
      + '  </div>'
      + '  <div class="form-row" style="margin-bottom:0;">'
      + '    <div class="form-label-cell">机构环境实景图</div>'
      + '    <div>'
      + ((prof.envImages && prof.envImages.length)
        ? '<div class="banner-cards-grid">' + prof.envImages.map(function (ev, ei) {
          return '<div class="banner-card-16x9" style="width:180px;">'
            + '<div class="banner-card-media"><img src="' + esc(ev.url || ev.img) + '" alt="' + esc(ev.label || '机构实景') + '"></div>'
            + '<div class="banner-card-bar"><span class="banner-card-label">' + esc(ev.label || ('实景图 ' + (ei + 1))) + '</span>'
            + (canEdit ? '<button type="button" class="banner-mini-btn danger" data-remove-env-img="' + ei + '" title="删除">×</button>' : '')
            + '</div></div>';
        }).join('') + '</div>'
        : '<div style="font-size:12px;color:#64748B;margin-bottom:8px;">尚未上传门店真实环境照片（候诊区、独立诊室等），居民端将自动隐藏机构环境模块。</div>')
      + (canEdit ? '<label class="btn btn-sm btn-outline" style="cursor:pointer;">上传实景图<input type="file" id="orgEnvFile" accept="image/*" hidden></label>' : '')
      + '    </div>'
      + '  </div>'
      + '</div>'

      // 4. 地址与定位
      + '<div class="org-section-card">'
      + '  <div class="org-section-head">'
      + '    <h3 class="org-section-title">' + window.AppIcons.get('store') + '<span>地址与定位</span></h3>'
      + '  </div>'
      + '  <div class="form-row">'
      + '    <div class="form-label-cell"><span class="req-star">*</span>省市区</div>'
      + '    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">'
      + '      <select class="form-select rect" id="orgProvSelect"' + disAttr + '>' + provList.map(function (p) { return '<option value="' + esc(p) + '"' + (p === curProv ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>'
      + '      <select class="form-select rect" id="orgCitySelect"' + disAttr + '>' + cityList.map(function (c) { return '<option value="' + esc(c) + '"' + (c === curCity ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>'
      + '      <select class="form-select rect" id="orgDistSelect"' + disAttr + '>' + distList.map(function (d) { return '<option value="' + esc(d) + '"' + (d === curDist ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</select>'
      + '    </div>'
      + '  </div>'
      + '  <div class="form-row">'
      + '    <div class="form-label-cell">详细地址</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" id="orgStreetInput" value="' + esc(prof.streetAddress || '') + '" placeholder="街道、门牌号等详细地址"' + disAttr + '></div>'
      + '  </div>'
      + '  <div class="form-row inline-2" style="margin-bottom:0;">'
      + '    <div class="form-label-cell">经度</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" id="orgLngInput" value="' + esc(lngVal) + '" placeholder="未设置定位"' + disAttr + '></div>'
      + '    <div class="form-label-cell">纬度</div>'
      + '    <div><input type="text" class="form-control rect" style="width:100%;" id="orgLatInput" value="' + esc(latVal) + '" placeholder="未设置定位"' + disAttr + '></div>'
      + '  </div>'
      + '</div>'

      // 5. 首页展示 & 其他设置
      + '<div class="org-section-card">'
      + '  <div class="org-section-head">'
      + '    <h3 class="org-section-title">' + window.AppIcons.get('manage') + '<span>首页展示与排号设置</span></h3>'
      + '  </div>'
      + '  <div class="form-row inline-2">'
      + '    <div class="form-label-cell">首页视频</div>'
      + '    <div style="padding-top:5px;"><label class="switch"><input type="checkbox" id="orgHomeVideoChk"' + (prof.homeVideoEnabled ? ' checked' : '') + disAttr + '><span class="switch-slider"></span></label></div>'
      + '    <div class="form-label-cell">首页资讯</div>'
      + '    <div style="padding-top:5px;"><label class="switch"><input type="checkbox" id="orgHomeArticleChk"' + (prof.homeArticleEnabled ? ' checked' : '') + disAttr + '><span class="switch-slider"></span></label></div>'
      + '  </div>'
      + '  <div class="form-row">'
      + '    <div class="form-label-cell">排号方式</div>'
      + '    <div class="radio-group">'
      + QUEUE_MODES.map(function (m) {
        return '<label class="radio-label"><input type="radio" name="orgQueueMode" value="' + m.value + '"' + (prof.queueMode === m.value ? ' checked' : '') + disAttr + '><span>' + esc(m.label) + '</span></label>';
      }).join('')
      + '    </div>'
      + '  </div>'
      + '  <div class="form-row" style="margin-bottom:0;">'
      + '    <div class="form-label-cell">已开通功能</div>'
      + '    <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:4px;">'
      + (prof.enabledFeatures || []).map(function (f) { return '<span class="tag tag-blue">' + esc(f) + '</span>'; }).join('')
      + '    </div>'
      + '  </div>'
      + '</div>'

      // 6. 机构介绍
      + '<div class="org-section-card">'
      + '  <div class="org-section-head">'
      + '    <h3 class="org-section-title">' + window.AppIcons.get('article') + '<span>机构介绍</span></h3>'
      + '  </div>'
      + '  <div class="form-row" style="margin-bottom:0;">'
      + '    <div class="form-label-cell">简介内容</div>'
      + '    <div><textarea class="form-textarea" id="orgIntroInput" rows="4" placeholder="请输入机构简介"' + disAttr + '>' + esc(prof.intro || '') + '</textarea></div>'
      + '  </div>'
      + '</div>'

      + (canEdit ? (
        '<div class="org-sticky-footer">'
        + '<button type="button" class="btn btn-outline" id="btnOrgResetForm">取消修改</button>'
        + '<button type="button" class="btn btn-primary" id="btnOrgSaveAll">保存机构资料</button>'
        + '</div>'
      ) : '')
      + '</div>';

    bindEvents(curStore, canEdit, canAudit);
  }

  function saveTechForCurrentStore(storeId) {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return false;
    }
    if (!window.AppStore.isStoreAuthorized(storeId)) {
      window.AppUI.toast('无该门店操作权限', 'error');
      return false;
    }
    var store = window.AppStore.getStore(storeId);
    if (!store || store.qualification !== 'medical') {
      window.AppUI.toast('非医疗门店不支持保存医疗特色技术', 'warning');
      return false;
    }
    var techCat = window.AppStore.getTechniqueCatalog();
    var techIdx = window.BYKYDirectionEngine.buildTechniqueIndex(techCat);
    var prof = window.AppStore.getStoreTechProfile(storeId);
    var prevItems = JSON.parse(JSON.stringify(prof.items || []));
    var prevMode = prof.techMode;
    var prevUpdatedAt = prof.updatedAt;

    var existingStatusById = {};
    prevItems.forEach(function (it) { existingStatusById[it.techId] = it.status; });

    var cleanIds = [];
    (viewState.draftTechIds || []).forEach(function (id) {
      if (techIdx.byId[id] && cleanIds.indexOf(id) === -1) cleanIds.push(id);
    });

    var newlyAdded = getNewlyAddedTechIds(storeId);
    var now = window.AppStore.nowStr();
    prof.items = cleanIds.map(function (id) {
      var prevSt = existingStatusById[id];
      return {
        techId: id,
        status: prevSt === 'approved' ? 'approved' : 'pending',
        updatedAt: now
      };
    });
    prof.techMode = cleanIds.length ? 'configured' : (viewState.draftTechMode === 'none_needed' ? 'none_needed' : 'unset');
    prof.updatedAt = now;

    var appliedStores = [];
    var targetBackup = [];
    (viewState.applyTargetStoreIds || []).forEach(function (tid) {
      if (tid === storeId || !window.AppStore.isStoreAuthorized(tid)) return;
      var tStore = window.AppStore.getStore(tid);
      if (!tStore || tStore.qualification !== 'medical') return;
      var tProf = window.AppStore.getStoreTechProfile(tid);
      targetBackup.push({ id: tid, snap: JSON.parse(JSON.stringify(tProf)) });
      var tExisting = {};
      (tProf.items || []).forEach(function (it) { tExisting[it.techId] = it; });
      newlyAdded.forEach(function (nid) {
        if (!techIdx.byId[nid]) return;
        if (!tExisting[nid]) {
          tProf.items.push({ techId: nid, status: 'pending', updatedAt: now });
        } else if (tExisting[nid].status === 'revoked') {
          tExisting[nid].status = 'pending';
          tExisting[nid].updatedAt = now;
        }
      });
      if (tProf.items.length) tProf.techMode = 'configured';
      tProf.updatedAt = now;
      appliedStores.push(tStore.name);
    });

    var saveRes = window.AppStore.save();
    if (!saveRes.ok) {
      prof.items = prevItems;
      prof.techMode = prevMode;
      prof.updatedAt = prevUpdatedAt;
      targetBackup.forEach(function (b) {
        window.AppStore.getState().storeTechProfiles[String(b.id)] = b.snap;
      });
      window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
      return false;
    }

    resetDraftFromSaved(storeId);
    var msg = cleanIds.length ? '特色技术已保存' : '特色技术设置已保存';
    if (appliedStores.length) msg += '，并同步追加至 ' + appliedStores.join('、');
    window.AppUI.toast(msg, 'success');
    return true;
  }

  function openTechPickerModal(store) {
    var techCat = window.AppStore.getTechniqueCatalog();
    var groups = techCat.groups || [];
    var quickIds = (techCat.selection && techCat.selection.quickPickIds) || [];
    var localSelected = (viewState.draftTechIds || []).slice();
    var activeGroupId = 'QUICK';
    var searchKeyword = '';

    function drawBody() {
      var searchRes = searchKeyword
        ? window.BYKYDirectionEngine.searchTechniqueCatalog(searchKeyword, techCat)
        : null;

      if (searchRes && searchRes.matchedGroupIds.length && activeGroupId === 'QUICK') {
        activeGroupId = searchRes.matchedGroupIds[0];
      }

      var leftTabsHtml = '<button type="button" class="split-picker-tab' + (activeGroupId === 'QUICK' && !searchKeyword ? ' active' : '') + '" data-tp-grp="QUICK">'
        + '<span>常用</span><span class="split-picker-tab-count">' + quickIds.length + '</span></button>'
        + groups.map(function (g) {
          var selCnt = g.items.filter(function (it) { return localSelected.indexOf(it.id) > -1; }).length;
          var isAct = !searchKeyword && activeGroupId === g.groupId;
          return '<button type="button" class="split-picker-tab' + (isAct ? ' active' : '') + '" data-tp-grp="' + esc(g.groupId) + '">'
            + '<span>' + esc(g.label) + '</span>'
            + (selCnt ? '<span class="split-picker-tab-badge">' + selCnt + '</span>' : '<span class="split-picker-tab-count">' + g.items.length + '</span>')
            + '</button>';
        }).join('');

      var techIdx = window.BYKYDirectionEngine.buildTechniqueIndex(techCat);
      var displayItems = [];
      if (searchKeyword) {
        displayItems = searchRes.items;
      } else if (activeGroupId === 'QUICK') {
        displayItems = quickIds.map(function (id) { return techIdx.byId[id]; }).filter(Boolean);
      } else {
        var grp = groups.filter(function (g) { return g.groupId === activeGroupId; })[0];
        displayItems = grp ? grp.items.map(function (it) { return techIdx.byId[it.id]; }).filter(Boolean) : [];
      }

      var rightHtml = displayItems.length
        ? '<div class="split-picker-grid">'
          + displayItems.map(function (it) {
            var checked = localSelected.indexOf(it.id) > -1;
            return '<label class="split-picker-item' + (checked ? ' selected' : '') + '" title="' + esc(it.sourceName) + '">'
              + '<input type="checkbox" data-tp-item="' + esc(it.id) + '"' + (checked ? ' checked' : '') + '>'
              + '<span>' + esc(it.label)
              + (searchKeyword ? '<span class="split-picker-sub">' + esc(it.groupLabel) + '</span>' : '')
              + '</span>'
              + '</label>';
          }).join('')
          + '</div>'
        : '<div style="text-align:center;padding:48px 0;color:#94A3B8;">未找到匹配的技术条目</div>';

      var selectedBarHtml = localSelected.length
        ? '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">'
          + '<span style="font-size:12px;color:#64748B;">已选 ' + localSelected.length + ' 项：</span>'
          + localSelected.map(function (id) {
            var def = techIdx.byId[id];
            if (!def) return '';
            return '<span class="dir-chip-removable">' + esc(def.label)
              + '<button type="button" class="dir-chip-x" data-tp-remove="' + esc(id) + '" aria-label="取消选择">×</button></span>';
          }).join('')
          + '</div>'
        : '<div style="margin-top:10px;font-size:12px;color:#94A3B8;">暂未选择任何特色技术</div>';

      var bodyEl = document.getElementById('techPickerInner');
      if (!bodyEl) return;
      bodyEl.innerHTML = '<div class="split-picker-box">'
        + '  <div class="split-picker-search">'
        + '    <input type="text" class="form-control rect" style="flex:1;" id="tpSearchInput" value="' + esc(searchKeyword) + '" placeholder="搜索技术名称（如 悬灸、小儿推拿、拔罐）">'
        + (searchKeyword ? '<button type="button" class="btn btn-sm btn-outline" id="tpClearSearch">清空</button>' : '')
        + '  </div>'
        + '  <div class="split-picker-body">'
        + '    <div class="split-picker-left">' + leftTabsHtml + '</div>'
        + '    <div class="split-picker-right">' + rightHtml + '</div>'
        + '  </div>'
        + '</div>'
        + selectedBarHtml;

      var sInput = document.getElementById('tpSearchInput');
      if (sInput) {
        window.AppUI.bindSearchInput(sInput, function (val) {
          searchKeyword = val;
          drawBody();
        });
      }
      var clrBtn = document.getElementById('tpClearSearch');
      if (clrBtn) clrBtn.addEventListener('click', function () { searchKeyword = ''; drawBody(); });
      bodyEl.querySelectorAll('[data-tp-grp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          searchKeyword = '';
          activeGroupId = this.getAttribute('data-tp-grp');
          drawBody();
        });
      });
      bodyEl.querySelectorAll('[data-tp-item]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          var id = this.getAttribute('data-tp-item');
          var idx = localSelected.indexOf(id);
          if (this.checked && idx === -1) localSelected.push(id);
          else if (!this.checked && idx > -1) localSelected.splice(idx, 1);
          window.AppUI.setModalDirty(true);
          drawBody();
        });
      });
      bodyEl.querySelectorAll('[data-tp-remove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = this.getAttribute('data-tp-remove');
          localSelected = localSelected.filter(function (x) { return x !== id; });
          window.AppUI.setModalDirty(true);
          drawBody();
        });
      });
    }

    window.AppUI.openModal({
      title: '选择特色技术（' + store.name + '）',
      size: 'md',
      body: '<div id="techPickerInner"></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btnConfirmTechPicker">确定</button>'
    });
    drawBody();

    document.getElementById('btnConfirmTechPicker').addEventListener('click', function () {
      viewState.draftTechIds = localSelected.slice();
      viewState.draftTechMode = localSelected.length ? 'configured' : 'unset';
      viewState.draftDirty = true;
      window.AppUI.closeModal(true);
      render();
    });
  }

  function openSecurityModal() {
    var prof = window.AppStore.getState().orgProfile;
    window.AppUI.openModal({
      title: '账号与安全设置',
      size: 'sm',
      body: '<div class="form-row"><div class="form-label-cell">登录账号</div><div><input type="text" class="form-control rect" style="width:100%;" value="' + esc(prof.account) + '" disabled></div></div>'
        + '<div class="form-row"><div class="form-label-cell">原密码</div><div><input type="password" class="form-control rect" style="width:100%;" id="secOldPwd" autocomplete="current-password"></div></div>'
        + '<div class="form-row"><div class="form-label-cell">新密码</div><div><input type="password" class="form-control rect" style="width:100%;" id="secNewPwd" autocomplete="new-password" placeholder="至少 8 位字母与数字组合"></div></div>'
        + '<div class="form-row" style="margin-bottom:0;"><div class="form-label-cell">确认密码</div><div><input type="password" class="form-control rect" style="width:100%;" id="secConfirmPwd" autocomplete="new-password"><div class="field-error-text" id="errSecPwd"></div></div></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btnSaveSecurityPwd">保存密码</button>'
    });
    document.getElementById('btnSaveSecurityPwd').addEventListener('click', function () {
      var p1 = document.getElementById('secNewPwd').value;
      var p2 = document.getElementById('secConfirmPwd').value;
      var err = document.getElementById('errSecPwd');
      if (!p1 || p1.length < 8) { err.textContent = '新密码长度不能少于 8 位'; return; }
      if (p1 !== p2) { err.textContent = '两次输入的密码不一致'; return; }
      window.AppUI.closeModal(true);
      window.AppUI.toast('当前环境未连接认证接口，密码未写入本地存储', 'info');
    });
  }

  function bindEvents(curStore, canEdit, canAudit) {
    var root = document.getElementById('pageViewport');
    var storeSel = document.getElementById('orgTechStoreSelect');
    if (storeSel) {
      storeSel.addEventListener('change', function () {
        viewState.selectedStoreId = Number(this.value);
        resetDraftFromSaved(viewState.selectedStoreId);
        render();
      });
    }

    var insBtn = document.getElementById('btnViewInsuranceDetail');
    if (insBtn && curStore) {
      insBtn.addEventListener('click', function () { openInsuranceDetailModal(curStore, canAudit); });
    }

    var viewDocsBtn = document.getElementById('btnOrgViewDoctors');
    if (viewDocsBtn && curStore) {
      viewDocsBtn.addEventListener('click', function () {
        window.AppShell.navigate('doctor_manage', { storeId: curStore.id });
      });
    }
    var fillUnsetBtn = document.getElementById('btnOrgFillUnsetDoctors');
    if (fillUnsetBtn && curStore) {
      fillUnsetBtn.addEventListener('click', function () {
        window.AppShell.navigate('doctor_manage', { storeId: curStore.id, statusTab: 'unset' });
      });
    }
    var addDocBtn = document.getElementById('btnOrgAddDoctor');
    if (addDocBtn && curStore) {
      addDocBtn.addEventListener('click', function () {
        window.AppShell.navigate('doctor_manage', { storeId: curStore.id, openAddModal: true });
      });
    }

    if (canAudit && curStore) {
      root.querySelectorAll('[data-audit-tech]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tid = this.getAttribute('data-audit-tech');
          var act = this.getAttribute('data-audit-act');
          var prof = window.AppStore.getStoreTechProfile(curStore.id);
          var item = (prof.items || []).filter(function (x) { return x.techId === tid; })[0];
          if (!item) return;
          var prevStatus = item.status;
          item.status = act;
          item.updatedAt = window.AppStore.nowStr();
          var res = window.AppStore.save();
          if (!res.ok) {
            item.status = prevStatus;
            window.AppUI.toast(res.error || '操作失败，请重试', 'error');
            return;
          }
          resetDraftFromSaved(curStore.id);
          window.AppUI.toast(act === 'approved' ? '该项特色技术已生效' : '该项特色技术已撤回', 'success');
          render();
        });
      });
    }

    if (!canEdit) return;

    // 门店特色服务勾选保存
    if (curStore) {
      root.querySelectorAll('[data-store-service]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          var svcName = this.getAttribute('data-store-service');
          var svcProf = window.AppStore.getStoreServiceProfile(curStore.id);
          var prev = (svcProf.services || []).slice();
          var next = prev.filter(function (x) { return x !== svcName; });
          if (this.checked) next.push(svcName);
          svcProf.services = next;
          svcProf.updatedAt = window.AppStore.nowStr();
          var sr = window.AppStore.save();
          if (!sr.ok) {
            svcProf.services = prev;
            this.checked = !this.checked;
            window.AppUI.toast(sr.error || '保存失败，请重试', 'error');
            return;
          }
          window.AppUI.toast('已更新「' + curStore.name + '」特色服务', 'success');
        });
      });

      var assignLegacy = document.getElementById('btnAssignLegacySvc');
      if (assignLegacy) {
        assignLegacy.addEventListener('click', function () {
          var orgProf = window.AppStore.getState().orgProfile;
          var pending = orgProf.legacyPendingServices || [];
          var split = window.ClinicPublicRules ? window.ClinicPublicRules.splitServices(pending) : { standard: pending, custom: [] };
          var svcProf = window.AppStore.getStoreServiceProfile(curStore.id);
          split.standard.forEach(function (s) { if (svcProf.services.indexOf(s) === -1) svcProf.services.push(s); });
          split.custom.forEach(function (c) { if (svcProf.customVerifiedServices.indexOf(c) === -1) svcProf.customVerifiedServices.push(c); });
          orgProf.legacyPendingServices = [];
          window.AppStore.save();
          window.AppUI.toast('已归入当前门店特色服务', 'success');
          render();
        });
      }
      var dismissLegacy = document.getElementById('btnDismissLegacySvc');
      if (dismissLegacy) {
        dismissLegacy.addEventListener('click', function () {
          window.AppStore.getState().orgProfile.legacyPendingServices = [];
          window.AppStore.save();
          render();
        });
      }
    }

    root.querySelectorAll('[data-quick-tech]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-quick-tech');
        var list = (viewState.draftTechIds || []).slice();
        var idx = list.indexOf(id);
        if (idx > -1) list.splice(idx, 1);
        else list.push(id);
        viewState.draftTechIds = list;
        viewState.draftTechMode = list.length ? 'configured' : 'unset';
        viewState.draftDirty = true;
        render();
      });
    });

    var openPickerBtn = document.getElementById('btnOpenTechPicker');
    if (openPickerBtn && curStore) openPickerBtn.addEventListener('click', function () { openTechPickerModal(curStore); });
    var clearTechBtn = document.getElementById('btnClearDraftTech');
    if (clearTechBtn) {
      clearTechBtn.addEventListener('click', function () {
        if (!window.confirm('确认清空当前门店已勾选的特色技术？清空后需点击“保存特色技术”生效。')) return;
        viewState.draftTechIds = [];
        viewState.draftTechMode = 'unset';
        viewState.draftDirty = true;
        render();
      });
    }
    var deferTechBtn = document.getElementById('btnDeferTech');
    if (deferTechBtn && curStore) {
      deferTechBtn.addEventListener('click', function () {
        viewState.draftTechIds = [];
        viewState.draftTechMode = 'none_needed';
        viewState.draftDirty = true;
        if (saveTechForCurrentStore(curStore.id)) render();
      });
    }
    var saveTechBtn = document.getElementById('btnSaveTechOnly');
    if (saveTechBtn && curStore) {
      saveTechBtn.addEventListener('click', function () {
        if (saveTechForCurrentStore(curStore.id)) render();
      });
    }
    var cancelTechBtn = document.getElementById('btnCancelTechDraft');
    if (cancelTechBtn && curStore) {
      cancelTechBtn.addEventListener('click', function () {
        resetDraftFromSaved(curStore.id);
        render();
      });
    }

    root.querySelectorAll('[data-apply-store]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var sid = Number(this.getAttribute('data-apply-store'));
        var idx = viewState.applyTargetStoreIds.indexOf(sid);
        if (this.checked && idx === -1) viewState.applyTargetStoreIds.push(sid);
        else if (!this.checked && idx > -1) viewState.applyTargetStoreIds.splice(idx, 1);
      });
    });

    var secBtn = document.getElementById('btnOrgSecurity');
    if (secBtn) secBtn.addEventListener('click', openSecurityModal);

    var rmLogo = document.getElementById('btnRemoveLogo');
    if (rmLogo) {
      rmLogo.addEventListener('click', function () {
        window.AppStore.getState().orgProfile.logo = '';
        window.AppStore.getState().orgProfile.logoMeta = null;
        window.AppStore.save();
        render();
      });
    }
    var logoStudioBtn = document.getElementById('btnOpenLogoStudio');
    if (logoStudioBtn) logoStudioBtn.addEventListener('click', openLogoStudioModal);
    var bannerStudioBtn = document.getElementById('btnOpenBannerStudio');
    if (bannerStudioBtn) bannerStudioBtn.addEventListener('click', openBannerStudioModal);
    var pickCar = document.getElementById('btnPickCarouselPreset');
    if (pickCar) pickCar.addEventListener('click', openBannerTemplateModal);

    var restoreBannerBtn = document.getElementById('btnRestoreDefaultBanner');
    if (restoreBannerBtn) {
      restoreBannerBtn.addEventListener('click', function () {
        if (!window.confirm('确认恢复为主题默认轮播图？当前自定义轮播图列表将被清空。')) return;
        window.AppStore.getState().orgProfile.carouselImages = [];
        window.AppStore.save();
        window.AppUI.toast('已恢复为主题默认轮播图', 'info');
        render();
      });
    }

    var logoFile = document.getElementById('orgLogoFile');
    if (logoFile) {
      logoFile.addEventListener('change', function () {
        var file = this.files && this.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          if (window.AppStore.isSafeImageSrc(reader.result)) {
            window.AppStore.getState().orgProfile.logo = reader.result;
            window.AppStore.getState().orgProfile.logoMeta = null;
            window.AppStore.save();
            render();
          }
        };
        reader.readAsDataURL(file);
      });
    }
    var envFile = document.getElementById('orgEnvFile');
    if (envFile) {
      envFile.addEventListener('change', function () {
        var file = this.files && this.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          if (window.AppStore.isSafeImageSrc(reader.result)) {
            var prof = window.AppStore.getState().orgProfile;
            if (!Array.isArray(prof.envImages)) prof.envImages = [];
            var lbl = prof.envImages.length === 0 ? '候诊区实景' : (prof.envImages.length === 1 ? '独立诊室实景' : ('门店实景 ' + (prof.envImages.length + 1)));
            prof.envImages.push({ id: 'env_' + Date.now(), label: lbl, url: reader.result });
            window.AppStore.save();
            window.AppUI.toast('已上传机构环境实景图', 'success');
            render();
          }
        };
        reader.readAsDataURL(file);
      });
    }
    root.querySelectorAll('[data-remove-env-img]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-remove-env-img'));
        var prof = window.AppStore.getState().orgProfile;
        if (Array.isArray(prof.envImages)) {
          prof.envImages.splice(idx, 1);
          window.AppStore.save();
          render();
        }
      });
    });

    var carFile = document.getElementById('orgCarouselFile');
    if (carFile) {
      carFile.addEventListener('change', function () {
        var file = this.files && this.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          if (window.AppStore.isSafeImageSrc(reader.result)) {
            var prof = window.AppStore.getState().orgProfile;
            if (!Array.isArray(prof.carouselImages)) prof.carouselImages = [];
            prof.carouselImages.push({
              id: 'car_' + Date.now(), url: reader.result, label: file.name
            });
            window.AppStore.save();
            render();
          }
        };
        reader.readAsDataURL(file);
      });
    }

    // 多图排序、设首图、替换、删除
    root.querySelectorAll('[data-banner-primary]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-banner-primary'));
        var list = window.AppStore.getState().orgProfile.carouselImages || [];
        if (idx <= 0 || idx >= list.length) return;
        var item = list.splice(idx, 1)[0];
        list.unshift(item);
        window.AppStore.save();
        window.AppUI.toast('已设为首图', 'success');
        render();
      });
    });
    root.querySelectorAll('[data-banner-left]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-banner-left'));
        var list = window.AppStore.getState().orgProfile.carouselImages || [];
        if (idx <= 0 || idx >= list.length) return;
        var tmp = list[idx - 1]; list[idx - 1] = list[idx]; list[idx] = tmp;
        window.AppStore.save();
        render();
      });
    });
    root.querySelectorAll('[data-banner-right]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-banner-right'));
        var list = window.AppStore.getState().orgProfile.carouselImages || [];
        if (idx < 0 || idx >= list.length - 1) return;
        var tmp = list[idx + 1]; list[idx + 1] = list[idx]; list[idx] = tmp;
        window.AppStore.save();
        render();
      });
    });
    root.querySelectorAll('[data-banner-replace]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-banner-replace'));
        var file = this.files && this.files[0];
        if (!file) return;
        var rd = new FileReader();
        rd.onload = function () {
          var list = window.AppStore.getState().orgProfile.carouselImages || [];
          if (list[idx] && window.AppStore.isSafeImageSrc(rd.result)) {
            list[idx].url = rd.result;
            list[idx].label = file.name;
            window.AppStore.save();
            window.AppUI.toast('已替换轮播图', 'success');
            render();
          }
        };
        rd.readAsDataURL(file);
      });
    });
    root.querySelectorAll('[data-remove-carousel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = this.getAttribute('data-remove-carousel');
        var prof = window.AppStore.getState().orgProfile;
        prof.carouselImages = (prof.carouselImages || []).filter(function (x) { return x.id !== cid; });
        window.AppStore.save();
        render();
      });
    });

    var provSel = document.getElementById('orgProvSelect');
    var citySel = document.getElementById('orgCitySelect');
    if (provSel) {
      provSel.addEventListener('change', function () {
        var prof = window.AppStore.getState().orgProfile;
        prof.province = this.value;
        var cList = Object.keys(REGION_OPTIONS[prof.province] || {});
        prof.city = cList[0] || '';
        prof.district = (REGION_OPTIONS[prof.province] && REGION_OPTIONS[prof.province][prof.city] || [])[0] || '';
        render();
      });
    }
    if (citySel) {
      citySel.addEventListener('change', function () {
        var prof = window.AppStore.getState().orgProfile;
        prof.city = this.value;
        prof.district = (REGION_OPTIONS[prof.province] && REGION_OPTIONS[prof.province][prof.city] || [])[0] || '';
        render();
      });
    }

    var resetBtn = document.getElementById('btnOrgResetForm');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (curStore) resetDraftFromSaved(curStore.id);
        render();
        window.AppUI.toast('已恢复为上次保存内容', 'info');
      });
    }

    var saveAllBtn = document.getElementById('btnOrgSaveAll');
    if (saveAllBtn) {
      saveAllBtn.addEventListener('click', function () {
        var nameInput = document.getElementById('orgNameInput');
        var errName = document.getElementById('errOrgName');
        var orgName = nameInput ? nameInput.value.trim() : '';
        if (!orgName) {
          if (nameInput) nameInput.classList.add('is-error');
          if (errName) errName.textContent = '请输入机构名称';
          if (nameInput) nameInput.focus();
          return;
        }
        if (nameInput) nameInput.classList.remove('is-error');
        if (errName) errName.textContent = '';

        var lngRaw = document.getElementById('orgLngInput').value.trim();
        var latRaw = document.getElementById('orgLatInput').value.trim();
        var lngNum = lngRaw === '' ? null : Number(lngRaw);
        var latNum = latRaw === '' ? null : Number(latRaw);
        if ((lngNum !== null && (!isFinite(lngNum) || lngNum < -180 || lngNum > 180))
          || (latNum !== null && (!isFinite(latNum) || latNum < -90 || latNum > 90))) {
          window.AppUI.toast('请输入有效的经纬度坐标或留空', 'error');
          return;
        }

        var st = window.AppStore.getState();
        var prevProf = JSON.parse(JSON.stringify(st.orgProfile));
        var prof = st.orgProfile;
        prof.name = orgName;
        prof.shortName = document.getElementById('orgShortNameInput') ? document.getElementById('orgShortNameInput').value.trim() : '';
        prof.phone = document.getElementById('orgPhoneInput').value.trim();
        prof.province = document.getElementById('orgProvSelect').value;
        prof.city = document.getElementById('orgCitySelect').value;
        prof.district = document.getElementById('orgDistSelect').value;
        prof.streetAddress = document.getElementById('orgStreetInput').value.trim();
        prof.lng = lngNum;
        prof.lat = latNum;
        prof.homeVideoEnabled = document.getElementById('orgHomeVideoChk').checked;
        prof.homeArticleEnabled = document.getElementById('orgHomeArticleChk').checked;
        var qRadio = document.querySelector('input[name="orgQueueMode"]:checked');
        if (qRadio) prof.queueMode = qRadio.value;
        prof.intro = document.getElementById('orgIntroInput').value.trim();
        prof.updatedAt = window.AppStore.nowStr();
        st.currentOrg = orgName;
        if (st.orgMiniappMeta) {
          st.orgMiniappMeta.shortName = orgName;
          st.orgMiniappMeta.phone = prof.phone;
        }

        if (curStore && curStore.qualification === 'medical' && viewState.draftDirty) {
          if (!saveTechForCurrentStore(curStore.id)) {
            st.orgProfile = prevProf;
            return;
          }
        } else {
          var res = window.AppStore.save();
          if (!res.ok) {
            st.orgProfile = prevProf;
            window.AppUI.toast(res.error || '保存失败，请重试', 'error');
            return;
          }
          window.AppUI.toast('机构资料已保存', 'success');
        }
        render();
      });
    }
  }

  return {
    render: function (opts) {
      if (opts && opts.storeId && window.AppStore.isStoreAuthorized(opts.storeId)) {
        viewState.selectedStoreId = Number(opts.storeId);
        resetDraftFromSaved(viewState.selectedStoreId);
      } else {
        var cur = ensureStoreSelection();
        if (cur && !viewState.draftDirty) resetDraftFromSaved(cur.id);
      }
      render();
    },
    openLogoStudioModal: openLogoStudioModal,
    openBannerStudioModal: openBannerStudioModal,
    openBannerTemplateModal: openBannerTemplateModal
  };
})();
