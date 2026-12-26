/* =========================================================
   科室管理模块（科室类型：接诊科室/科室分组、同店层级防环、人数跳转、安全停用转移）
   ========================================================= */
window.DeptModule = (function () {
  var viewState = {
    storeFilter: 'all',
    statusFilter: 'all',
    keyword: ''
  };

  // 科室名称规范选项（依据《医疗机构诊疗科目名录》及真实门店开设习惯，区分展示名与标准科目关联）
  var DEPT_NAME_GROUPS = [
    {
      group: '常用',
      items: [
        { name: '中医科', py: 'zyk zhongyike', aliases: '综合中医 中医门诊', standardSubject: '中医科', note: '诊疗科目：中医科（单科门店直接选用）' },
        { name: '中医内科', py: 'zynk zhongyineike', aliases: '内科 综合内科', standardSubject: '中医科 › 内科专业', note: '诊疗科目：中医科 › 内科专业' },
        { name: '中医妇科', py: 'zyfk zhongyifuke', aliases: '妇科 月经 经带', standardSubject: '中医科 › 妇产科专业（保留原科名）', note: '对应中医科 › 妇产科专业，保留「中医妇科」展示名' },
        { name: '中医儿科', py: 'zyek zhongyierke', aliases: '儿科 小儿', standardSubject: '中医科 › 儿科专业', note: '诊疗科目：中医科 › 儿科专业' },
        { name: '中医骨伤科', py: 'zygsk zhongyigushangke', aliases: '骨伤 骨科 颈肩腰腿', standardSubject: '中医科 › 骨伤科专业', note: '诊疗科目：中医科 › 骨伤科专业' },
        { name: '针灸科', py: 'zjk zhenjiuke', aliases: '针刺 艾灸 针灸', standardSubject: '中医科 › 针灸科专业', note: '诊疗科目：中医科 › 针灸科专业' },
        { name: '推拿科', py: 'tnk tuinake', aliases: '推拿 正骨 按摩', standardSubject: '中医科 › 推拿科专业', note: '诊疗科目：中医科 › 推拿科专业' },
        { name: '针灸推拿科', py: 'zjtnk zhenjiutuinake', aliases: '针推 理疗 外治', standardSubject: '', note: '门店常用合设科名（关联针灸/推拿专业，不伪造统一编码）' },
        { name: '治未病科', py: 'zwbk zhiweibingke', aliases: '体质调理 养生 预防保健', standardSubject: '', note: '门店常用调理科名（对应预防保健服务，不伪造统一编码）' },
        { name: '中西医结合科', py: 'zxyjhk zhongxiyijieheke', aliases: '中西结合 全科', standardSubject: '中西医结合科', note: '诊疗科目：中西医结合科' }
      ]
    },
    {
      group: '中医科下的专业参考',
      items: [
        { name: '内科', py: 'nk neike', aliases: '中医内科', standardSubject: '中医科 › 内科专业', note: '中医科 › 内科专业' },
        { name: '外科', py: 'wk waike', aliases: '中医外科', standardSubject: '中医科 › 外科专业', note: '中医科 › 外科专业' },
        { name: '妇产科', py: 'fck fuchanke', aliases: '妇产 产后', standardSubject: '中医科 › 妇产科专业', note: '中医科 › 妇产科专业' },
        { name: '儿科', py: 'ek erke', aliases: '小儿科', standardSubject: '中医科 › 儿科专业', note: '中医科 › 儿科专业' },
        { name: '皮肤科', py: 'pfk pifuke', aliases: '皮肤 湿疹 痤疮', standardSubject: '中医科 › 皮肤科专业', note: '中医科 › 皮肤科专业' },
        { name: '眼科', py: 'yk yanke', aliases: '五官 视力', standardSubject: '中医科 › 眼科专业', note: '中医科 › 眼科专业' },
        { name: '耳鼻咽喉科', py: 'ebyhk erbiyanhouke', aliases: '耳鼻喉 五官 鼻炎 咽炎', standardSubject: '中医科 › 耳鼻咽喉科专业', note: '中医科 › 耳鼻咽喉科专业' },
        { name: '口腔科', py: 'kqk kouqiangke', aliases: '牙科 口腔', standardSubject: '中医科 › 口腔科专业', note: '中医科 › 口腔科专业' },
        { name: '肿瘤科', py: 'zlk zhongliuke', aliases: '肿瘤康复', standardSubject: '中医科 › 肿瘤科专业', note: '中医科 › 肿瘤科专业' },
        { name: '骨伤科', py: 'gsk gushangke', aliases: '骨科 伤科', standardSubject: '中医科 › 骨伤科专业', note: '中医科 › 骨伤科专业' },
        { name: '肛肠科', py: 'gck gangchangke', aliases: '肛肠 痔疮', standardSubject: '中医科 › 肛肠科专业', note: '中医科 › 肛肠科专业' },
        { name: '老年病科', py: 'lnbk laonianbingke', aliases: '老年 慢病', standardSubject: '中医科 › 老年病科专业', note: '中医科 › 老年病科专业' },
        { name: '康复医学科', py: 'kfyxk kangfuyixueke', aliases: '康复科 康复医学 运动康复', standardSubject: '中医科 › 康复医学专业', note: '中医科 › 康复医学专业' },
        { name: '急诊科', py: 'jzk jizhenke', aliases: '急诊', standardSubject: '中医科 › 急诊科专业', note: '中医科 › 急诊科专业' },
        { name: '预防保健科', py: 'yfbjk yufangbaojianke', aliases: '保健 预防', standardSubject: '中医科 › 预防保健科专业', note: '中医科 › 预防保健科专业' }
      ]
    },
    {
      group: '民族医学科',
      items: [
        { name: '维吾尔医学科', py: 'wweyxk weiwueryixueke', aliases: '维医 维吾尔医', standardSubject: '民族医学科 › 维吾尔医学', note: '民族医学科 › 维吾尔医学' },
        { name: '藏医学科', py: 'zyxk zangyixueke', aliases: '藏医 藏医药', standardSubject: '民族医学科 › 藏医学', note: '民族医学科 › 藏医学' },
        { name: '蒙医学科', py: 'myxk mengyixueke', aliases: '蒙医 蒙医药', standardSubject: '民族医学科 › 蒙医学', note: '民族医学科 › 蒙医学' },
        { name: '彝医学科', py: 'yyxk yiyixueke', aliases: '彝医', standardSubject: '民族医学科 › 彝医学', note: '民族医学科 › 彝医学' },
        { name: '傣医学科', py: 'dyxk daiyixueke', aliases: '傣医', standardSubject: '民族医学科 › 傣医学', note: '民族医学科 › 傣医学' }
      ]
    },
    {
      group: '门店常用细分名称（区分于一级诊疗科目）',
      items: [
        { name: '脾胃病科', py: 'pwbk piweibingke', aliases: '脾胃 消化 胃肠', standardSubject: '', note: '门店细分科名 · 归属内科消化方向' },
        { name: '肺病科', py: 'fbk feibingke', aliases: '呼吸 咳嗽 哮喘', standardSubject: '', note: '门店细分科名 · 归属呼吸方向' },
        { name: '心病科', py: 'xbk xinbingke', aliases: '心脑血管 心脏 血压', standardSubject: '', note: '门店细分科名 · 归属心脑血管方向' },
        { name: '脑病科', py: 'nbk naobingke', aliases: '睡眠 情志 头痛 眩晕', standardSubject: '', note: '门店细分科名 · 归属脑病与情志方向' },
        { name: '肾病科', py: 'sbk shenbingke', aliases: '泌尿 肾脏', standardSubject: '', note: '门店细分科名 · 归属泌尿方向' },
        { name: '肝胆病科', py: 'gdbk gandanbingke', aliases: '肝胆 脂肪肝', standardSubject: '', note: '门店细分科名 · 归属脾胃肝胆方向' },
        { name: '疼痛康复科', py: 'ttkfk tengtongkangfuke', aliases: '疼痛 针刀 颈肩腰腿', standardSubject: '', note: '门店细分科名 · 归属疼痛与康复方向' }
      ]
    }
  ];

  function findDeptOptionByName(name) {
    var n = String(name || '').trim();
    if (!n) return null;
    for (var i = 0; i < DEPT_NAME_GROUPS.length; i++) {
      var list = DEPT_NAME_GROUPS[i].items;
      for (var j = 0; j < list.length; j++) {
        if (list[j].name === n) return list[j];
      }
    }
    return null;
  }

  function getActiveOrgThemeId() {
    var st = window.AppStore.getState();
    return (st && st.theme && st.theme.draft && st.theme.draft.presetId) || 'hong';
  }
  function getActiveOrgCustomColor() {
    var st = window.AppStore.getState();
    return (st && st.theme && st.theme.draft && st.theme.draft.presetId === 'custom') ? (st.theme.draft.themeColor || '') : '';
  }

  function esc(s) {
    return window.AppUI.esc(s);
  }

  function getDescendantIds(deptId, allDepts) {
    var result = {};
    var queue = [Number(deptId)];
    while (queue.length) {
      var cur = queue.shift();
      allDepts.forEach(function (d) {
        if (Number(d.parentId) === cur && !result[d.id]) {
          result[d.id] = true;
          queue.push(d.id);
        }
      });
    }
    return result;
  }

  function getValidParentGroups(storeId, editingDeptId) {
    var allDepts = window.AppStore.getState().departments || [];
    var excluded = editingDeptId ? getDescendantIds(editingDeptId, allDepts) : {};
    if (editingDeptId) excluded[Number(editingDeptId)] = true;
    return allDepts.filter(function (d) {
      return Number(d.storeId) === Number(storeId)
        && d.type === 'group'
        && d.status === 1
        && !excluded[d.id];
    }).sort(function (a, b) {
      return (a.sort || 0) - (b.sort || 0) || a.id - b.id;
    });
  }

  function render() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var canEdit = window.AppStore.canEdit();
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    var multiStore = authStores.length > 1;

    if (!multiStore && authStoreIds.length === 1) {
      viewState.storeFilter = String(authStoreIds[0]);
    } else if (viewState.storeFilter !== 'all' && authStoreIds.indexOf(Number(viewState.storeFilter)) === -1) {
      viewState.storeFilter = 'all';
    }

    var scoped = (st.departments || []).filter(function (d) {
      return authStoreIds.indexOf(Number(d.storeId)) > -1;
    });

    var cntAll = scoped.length;
    var cntEnabled = scoped.filter(function (d) { return d.status === 1; }).length;
    var cntDisabled = scoped.filter(function (d) { return d.status === 0; }).length;

    var filtered = scoped.filter(function (d) {
      if (viewState.storeFilter !== 'all' && Number(d.storeId) !== Number(viewState.storeFilter)) return false;
      if (viewState.statusFilter === '1' && d.status !== 1) return false;
      if (viewState.statusFilter === '0' && d.status !== 0) return false;
      if (viewState.keyword) {
        var kw = viewState.keyword.toLowerCase();
        var sName = window.AppStore.getStoreName(d.storeId).toLowerCase();
        if (d.name.toLowerCase().indexOf(kw) === -1 && sName.indexOf(kw) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return a.storeId - b.storeId || (a.sort || 0) - (b.sort || 0) || a.id - b.id;
    });

    var rowsHtml = filtered.length ? filtered.map(function (d) {
      var parentDept = d.parentId ? window.AppStore.getDepartment(d.parentId) : null;
      var docCount = d.type === 'clinical' ? window.AppStore.getDepartmentDoctorCount(d.id, true) : 0;
      var childCount = d.type === 'group' ? window.AppStore.getDepartmentChildCount(d.id) : 0;
      var typeTag = d.type === 'group'
        ? '<span class="tag tag-amber">科室分组</span>'
        : '<span class="tag tag-blue">接诊科室</span>';
      var countCell = d.type === 'clinical'
        ? '<button type="button" class="link-btn" data-dept-docs="' + d.id + '" data-dept-store="' + d.storeId + '">' + docCount + ' 人</button>'
        : '<span style="color:#64748B;">下级科室 ' + childCount + ' 个</span>';

      var actionsHtml = '';
      if (canEdit) {
        if (d.type === 'clinical') {
          actionsHtml += '<button type="button" class="link-btn" data-add-doc-dept="' + d.id + '" data-dept-store="' + d.storeId + '">添加医生</button>';
        } else {
          actionsHtml += '<button type="button" class="link-btn" data-add-sub-dept="' + d.id + '" data-dept-store="' + d.storeId + '">添加下级科室</button>';
        }
        actionsHtml += ' <button type="button" class="link-btn" data-edit-dept="' + d.id + '">编辑</button>';
        actionsHtml += ' <button type="button" class="link-btn ' + (d.status === 1 ? 'danger' : '') + '" data-toggle-dept="' + d.id + '">' + (d.status === 1 ? '停用' : '启用') + '</button>';
      } else {
        actionsHtml = d.type === 'clinical'
          ? '<button type="button" class="link-btn" data-dept-docs="' + d.id + '" data-dept-store="' + d.storeId + '">查看医生</button>'
          : '<span style="color:#94A3B8;">-</span>';
      }

      var activeThemeId = getActiveOrgThemeId();
      var activeCustomCol = getActiveOrgCustomColor();
      var deptVisual = (d.icon && window.AppStore.isSafeImageSrc(d.icon))
        ? '<span class="dept-table-icon"><img src="' + esc(d.icon) + '" alt=""></span>'
        : '<span class="dept-table-icon">' + (window.MedicalIconLibrary ? window.MedicalIconLibrary.renderSvg(d.iconId || window.MedicalIconLibrary.suggestIconForDepartment(d.name), { size: 22, themeId: activeThemeId, customColor: activeCustomCol }) : '') + '</span>';

      return '<tr>'
        + (multiStore ? '<td>' + esc(window.AppStore.getStoreName(d.storeId)) + '</td>' : '')
        + '<td><div style="display:flex;align-items:center;gap:9px;">' + deptVisual + '<div><strong>' + esc(d.name) + '</strong>'
        + (d.standardSubject ? '<div style="font-size:11px;color:#64748B;">' + esc(d.standardSubject) + '</div>' : '')
        + (parentDept ? '<div style="font-size:11px;color:#8592A6;">上级：' + esc(parentDept.name) + '</div>' : '') + '</div></div></td>'
        + '<td>' + typeTag + '</td>'
        + '<td>' + (parentDept ? esc(parentDept.name) : '<span style="color:#94A3B8;">无</span>') + '</td>'
        + '<td>' + countCell + '</td>'
        + '<td>' + (d.status === 1 ? '<span class="tag tag-green">启用</span>' : '<span class="tag tag-gray">停用</span>') + '</td>'
        + '<td><div class="row-actions">' + actionsHtml + '</div></td>'
        + '</tr>';
    }).join('') : '<tr><td colspan="' + (multiStore ? 7 : 6) + '" class="empty-cell">暂无符合条件的科室</td></tr>';

    root.innerHTML = '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill' + (viewState.statusFilter === 'all' ? ' active' : '') + '" data-dept-status="all">全部 <span class="pill-count">' + cntAll + '</span></button>'
      + '    <button type="button" class="status-pill' + (viewState.statusFilter === '1' ? ' active' : '') + '" data-dept-status="1">启用 <span class="pill-count">' + cntEnabled + '</span></button>'
      + '    <button type="button" class="status-pill' + (viewState.statusFilter === '0' ? ' active' : '') + '" data-dept-status="0">停用 <span class="pill-count">' + cntDisabled + '</span></button>'
      + '  </div>'
      + '  <div class="table-toolbar">'
      + '    <div class="toolbar-left">'
      + (canEdit ? '<button type="button" class="btn btn-success" id="btnAddDept">' + window.AppIcons.get('plus') + '<span>添加科室</span></button>' : '')
      + (multiStore ? (
        '<select class="form-select" id="deptStoreFilter">'
        + '<option value="all">全部门店</option>'
        + authStores.map(function (s) {
          return '<option value="' + s.id + '"' + (String(s.id) === String(viewState.storeFilter) ? ' selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('')
        + '</select>'
      ) : '')
      + '    </div>'
      + '    <div class="toolbar-right">'
      + '      <input type="text" class="form-control" id="deptSearchInput" value="' + esc(viewState.keyword) + '" placeholder="搜索科室名称">'
      + '    </div>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table">'
      + '      <thead><tr>'
      + (multiStore ? '<th>所属门店</th>' : '')
      + '        <th>科室名称</th>'
      + '        <th>科室类型</th>'
      + '        <th>上级科室</th>'
      + '        <th>医生人数</th>'
      + '        <th>状态</th>'
      + '        <th>操作</th>'
      + '      </tr></thead>'
      + '      <tbody>' + rowsHtml + '</tbody>'
      + '    </table>'
      + '  </div>'
      + '  <div class="table-footer"><span>共 ' + filtered.length + ' 条记录</span></div>'
      + '</div>';

    bindListEvents(canEdit);
  }

  function openDeptFormModal(editingDept, preset) {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return;
    }
    var isEdit = Boolean(editingDept);
    var authStores = window.AppStore.getAuthorizedStores();
    var multiStore = authStores.length > 1;
    var defaultStoreId = isEdit
      ? editingDept.storeId
      : ((preset && preset.storeId) || (viewState.storeFilter !== 'all' ? Number(viewState.storeFilter) : (authStores[0] && authStores[0].id)));

    var formState = {
      storeId: Number(defaultStoreId),
      name: isEdit ? editingDept.name : '',
      standardSubject: isEdit ? (editingDept.standardSubject || '') : '',
      nameComboOpen: false,
      type: isEdit ? editingDept.type : 'clinical',
      parentId: isEdit ? (editingDept.parentId || 0) : ((preset && preset.parentId) || 0),
      status: isEdit ? editingDept.status : 1,
      sort: isEdit ? (editingDept.sort || 0) : 10,
      showBanner: isEdit ? (editingDept.showBanner === 1 ? 1 : 0) : 0,
      showIntro: isEdit ? (editingDept.showIntro === 0 ? 0 : 1) : 1,
      showHome: isEdit ? (editingDept.showHome === 0 ? 0 : 1) : 1,
      icon: isEdit ? (editingDept.icon || '') : '',
      iconId: isEdit ? (editingDept.iconId || (window.MedicalIconLibrary ? window.MedicalIconLibrary.suggestIconForDepartment(editingDept.name) : 'tcm')) : 'tcm',
      iconPickedManual: isEdit,
      banner: isEdit ? (editingDept.banner || '') : '',
      intro: isEdit ? (editingDept.intro || '') : '',
      displayOpen: false
    };

    var existingDocCount = isEdit ? window.AppStore.getDepartmentDoctorCount(editingDept.id, false) : 0;
    var existingChildCount = isEdit ? window.AppStore.getDepartmentChildCount(editingDept.id) : 0;

    function renderFormInner() {
      var parentGroups = getValidParentGroups(formState.storeId, isEdit ? editingDept.id : null);
      if (formState.parentId && !parentGroups.some(function (g) { return g.id === Number(formState.parentId); })) {
        formState.parentId = 0;
      }

      var storeRowHtml = multiStore
        ? '<div class="form-row">'
          + '<div class="form-label-cell"><span class="req-star">*</span>所属门店</div>'
          + '<div><select class="form-select rect" style="width:100%;" id="mDeptStore"' + (isEdit ? ' disabled' : '') + '>'
          + authStores.map(function (s) {
            return '<option value="' + s.id + '"' + (s.id === formState.storeId ? ' selected' : '') + '>' + esc(s.name) + '</option>';
          }).join('')
          + '</select><div class="field-error-text" id="errDeptStore"></div></div>'
          + '</div>'
        : '<input type="hidden" id="mDeptStore" value="' + formState.storeId + '">';

      var parentRowHtml = parentGroups.length ? (
        '<div class="form-row">'
        + '<div class="form-label-cell">上级科室</div>'
        + '<div><select class="form-select rect" style="width:100%;" id="mDeptParent">'
        + '<option value="0">无（一级科室）</option>'
        + parentGroups.map(function (g) {
          return '<option value="' + g.id + '"' + (g.id === Number(formState.parentId) ? ' selected' : '') + '>' + esc(g.name) + '</option>';
        }).join('')
        + '</select></div>'
        + '</div>'
      ) : '';

      var activeThemeId = getActiveOrgThemeId();
      var activeCustomCol = getActiveOrgCustomColor();
      var tp = window.MedicalIconLibrary ? window.MedicalIconLibrary.getThemeTokens(activeThemeId, activeCustomCol) : { tileBg: '#F4F7FC', tileBorder: '#DCE5F2' };
      var iconPreviewHtml = (formState.icon && window.AppStore.isSafeImageSrc(formState.icon))
        ? '<img src="' + esc(formState.icon) + '" alt="科室图标" style="width:40px;height:40px;border-radius:10px;object-fit:cover;border:1px solid #DCE5F2;">'
        : '<span style="width:42px;height:42px;border-radius:10px;background:' + tp.tileBg + ';border:1px solid ' + tp.tileBorder + ';display:inline-flex;align-items:center;justify-content:center;">'
          + (window.MedicalIconLibrary ? window.MedicalIconLibrary.renderSvg(formState.iconId, { size: 30, themeId: activeThemeId, customColor: activeCustomCol }) : '')
          + '</span>';

      function buildDeptComboDropdownHtml(queryText) {
        var q = String(queryText || '').trim().toLowerCase();
        var exactHit = false;
        var groupsHtml = '';
        DEPT_NAME_GROUPS.forEach(function (grp) {
          var hits = grp.items.filter(function (it) {
            if (it.name.toLowerCase() === q) exactHit = true;
            if (!q) return true;
            var hay = (it.name + ' ' + it.py + ' ' + (it.aliases || '') + ' ' + (it.standardSubject || '') + ' ' + (it.note || '')).toLowerCase();
            return hay.indexOf(q) > -1;
          });
          if (!hits.length) return;
          groupsHtml += '<div class="combo-group-title">' + esc(grp.group) + '</div>'
            + hits.map(function (it) {
              var active = it.name === String(formState.name || '').trim();
              return '<button type="button" class="combo-opt-btn' + (active ? ' active' : '') + '" data-dept-opt="' + esc(it.name) + '" data-dept-std="' + esc(it.standardSubject || '') + '">'
                + '<span class="combo-opt-main">' + esc(it.name) + '</span>'
                + '<span class="combo-opt-sub">' + esc(it.note) + '</span>'
                + '</button>';
            }).join('');
        });
        var customBtnHtml = (q && !exactHit)
          ? '<button type="button" class="combo-custom-btn" data-dept-use-custom="1">使用我输入的名称：「' + esc(String(queryText || '').trim()) + '」</button>'
          : '<button type="button" class="combo-custom-btn" data-dept-manual-focus="1">其他，手动填写本门店科室名称</button>';
        return '<div class="combo-dropdown" id="deptNameDropdown">'
          + '<div class="combo-guide-banner">门店只有一个中医科，直接选「中医科」即可。已分科的门店，请按实际开设情况和登记或备案范围选择。</div>'
          + (groupsHtml || '<div style="padding:10px 8px;font-size:12px;color:#94A3B8;">未匹配到预设科室名称，可直接保存您输入的名称。</div>')
          + customBtnHtml
          + '</div>';
      }

      var stdHintHtml = formState.standardSubject
        ? '<div class="combo-meta-tag">已关联标准诊疗科目：<strong>' + esc(formState.standardSubject) + '</strong></div>'
        : (String(formState.name || '').trim() ? '<div class="combo-meta-tag">自定义或门店常用名称（按展示名保存，不自动获得额外资质或平台标签）</div>' : '');

      var body = document.getElementById('deptFormInner');
      if (!body) return;
      body.innerHTML = storeRowHtml
        + '<div class="form-row">'
        + '  <div class="form-label-cell"><span class="req-star">*</span>科室名称</div>'
        + '  <div>'
        + '    <div class="combo-wrap" id="deptNameComboWrap">'
        + '      <div class="combo-input-box">'
        + '        <input type="text" class="form-control rect" id="mDeptName" value="' + esc(formState.name) + '" placeholder="选择常用科室，或输入本门店的科室名称" autocomplete="off">'
        + '        <button type="button" class="combo-caret-btn" id="btnToggleDeptCombo" aria-label="展开科室选项">▾</button>'
        + '      </div>'
        + (formState.nameComboOpen ? buildDeptComboDropdownHtml(formState.name) : '')
        + '    </div>'
        + stdHintHtml
        + '    <div class="field-error-text" id="errDeptName"></div>'
        + '  </div>'
        + '</div>'
        + '<div class="form-row">'
        + '  <div class="form-label-cell">科室图标</div>'
        + '  <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">'
        + iconPreviewHtml
        + '    <button type="button" class="btn btn-sm btn-soft-primary" id="btnPickDeptIcon">选择医疗图标</button>'
        + '    <label class="btn btn-sm btn-outline" style="cursor:pointer;">上传自定义图<input type="file" id="mDeptIconFile" accept="image/*" hidden></label>'
        + (formState.icon ? '<button type="button" class="btn btn-sm btn-outline" id="btnResetDeptIcon">恢复矢量图标</button>' : '')
        + '  </div>'
        + '</div>'
        + '<div class="form-row">'
        + '  <div class="form-label-cell"><span class="req-star">*</span>科室类型</div>'
        + '  <div>'
        + '    <div class="radio-group">'
        + '      <label class="radio-label"><input type="radio" name="mDeptType" value="clinical"' + (formState.type === 'clinical' ? ' checked' : '') + '><span>接诊科室（可关联医生）</span></label>'
        + '      <label class="radio-label"><input type="radio" name="mDeptType" value="group"' + (formState.type === 'group' ? ' checked' : '') + '><span>科室分组（可添加下级科室）</span></label>'
        + '    </div>'
        + '    <div class="field-error-text" id="errDeptType"></div>'
        + '  </div>'
        + '</div>'
        + parentRowHtml
        + '<div class="form-row">'
        + '  <div class="form-label-cell">状态</div>'
        + '  <div class="radio-group">'
        + '    <label class="radio-label"><input type="radio" name="mDeptStatus" value="1"' + (formState.status === 1 ? ' checked' : '') + '><span>启用</span></label>'
        + '    <label class="radio-label"><input type="radio" name="mDeptStatus" value="0"' + (formState.status === 0 ? ' checked' : '') + '><span>停用</span></label>'
        + '  </div>'
        + '</div>'
        + '<div class="collapsible-group">'
        + '  <button type="button" class="collapsible-head" id="btnToggleDeptDisplay">'
        + '    <span>展示设置</span>'
        + '    <span>' + (formState.displayOpen ? '收起' : '展开') + '</span>'
        + '  </button>'
        + '  <div class="collapsible-body"' + (formState.displayOpen ? '' : ' hidden') + '>'
        + '    <div class="form-row inline-2">'
        + '      <div class="form-label-cell">排序</div>'
        + '      <div><input type="number" class="form-control rect" style="width:100%;" id="mDeptSort" value="' + esc(formState.sort) + '" min="0" max="9999"></div>'
        + '      <div class="form-label-cell">首页展示</div>'
        + '      <div class="radio-group">'
        + '        <label class="radio-label"><input type="radio" name="mDeptShowHome" value="1"' + (formState.showHome === 1 ? ' checked' : '') + '><span>显示</span></label>'
        + '        <label class="radio-label"><input type="radio" name="mDeptShowHome" value="0"' + (formState.showHome === 0 ? ' checked' : '') + '><span>不显示</span></label>'
        + '      </div>'
        + '    </div>'
        + '    <div class="form-row inline-2">'
        + '      <div class="form-label-cell">横幅展示</div>'
        + '      <div class="radio-group">'
        + '        <label class="radio-label"><input type="radio" name="mDeptShowBanner" value="1"' + (formState.showBanner === 1 ? ' checked' : '') + '><span>显示</span></label>'
        + '        <label class="radio-label"><input type="radio" name="mDeptShowBanner" value="0"' + (formState.showBanner === 0 ? ' checked' : '') + '><span>不显示</span></label>'
        + '      </div>'
        + '      <div class="form-label-cell">简介展示</div>'
        + '      <div class="radio-group">'
        + '        <label class="radio-label"><input type="radio" name="mDeptShowIntro" value="1"' + (formState.showIntro === 1 ? ' checked' : '') + '><span>显示</span></label>'
        + '        <label class="radio-label"><input type="radio" name="mDeptShowIntro" value="0"' + (formState.showIntro === 0 ? ' checked' : '') + '><span>不显示</span></label>'
        + '      </div>'
        + '    </div>'
        + '    <div class="form-row">'
        + '      <div class="form-label-cell">科室介绍</div>'
        + '      <div><textarea class="form-textarea" id="mDeptIntro" rows="3" placeholder="选填">' + esc(formState.intro) + '</textarea></div>'
        + '    </div>'
        + '  </div>'
        + '</div>';

      var stEl = document.getElementById('mDeptStore');
      if (stEl && stEl.tagName === 'SELECT') {
        stEl.addEventListener('change', function () {
          captureFormValues();
          formState.storeId = Number(this.value);
          formState.parentId = 0;
          renderFormInner();
        });
      }
      body.querySelectorAll('input[name="mDeptType"]').forEach(function (rad) {
        rad.addEventListener('change', function () {
          var nextType = this.value;
          var errEl = document.getElementById('errDeptType');
          if (isEdit && nextType === 'group' && existingDocCount > 0) {
            errEl.textContent = '该科室已关联 ' + existingDocCount + ' 位医生，请先转移医生后再更改科室类型';
            this.checked = false;
            body.querySelector('input[name="mDeptType"][value="clinical"]').checked = true;
            return;
          }
          if (isEdit && nextType === 'clinical' && existingChildCount > 0) {
            errEl.textContent = '该分组下仍有 ' + existingChildCount + ' 个下级科室，请先调整下级科室归属';
            this.checked = false;
            body.querySelector('input[name="mDeptType"][value="group"]').checked = true;
            return;
          }
          errEl.textContent = '';
          formState.type = nextType;
        });
      });
      var dispBtn = document.getElementById('btnToggleDeptDisplay');
      if (dispBtn) {
        dispBtn.addEventListener('click', function () {
          captureFormValues();
          formState.displayOpen = !formState.displayOpen;
          renderFormInner();
        });
      }
      var nameInp = document.getElementById('mDeptName');
      var toggleComboBtn = document.getElementById('btnToggleDeptCombo');
      if (toggleComboBtn) {
        toggleComboBtn.addEventListener('click', function () {
          captureFormValues();
          formState.nameComboOpen = !formState.nameComboOpen;
          renderFormInner();
          var ni = document.getElementById('mDeptName');
          if (ni && formState.nameComboOpen) ni.focus();
        });
      }
      if (nameInp) {
        nameInp.addEventListener('focus', function () {
          if (!formState.nameComboOpen) {
            captureFormValues();
            formState.nameComboOpen = true;
            renderFormInner();
            var ni = document.getElementById('mDeptName');
            if (ni) {
              ni.focus();
              var len = ni.value.length;
              try { ni.setSelectionRange(len, len); } catch (e) { /* ignore */ }
            }
          }
        });
        nameInp.addEventListener('input', function () {
          formState.name = this.value;
          var matchedOpt = findDeptOptionByName(this.value);
          formState.standardSubject = matchedOpt ? matchedOpt.standardSubject : '';
          if (!formState.iconPickedManual && !formState.icon && window.MedicalIconLibrary) {
            formState.iconId = window.MedicalIconLibrary.suggestIconForDepartment(this.value.trim());
          }
          formState.nameComboOpen = true;
          var pos = typeof this.selectionStart === 'number' ? this.selectionStart : this.value.length;
          renderFormInner();
          var ni = document.getElementById('mDeptName');
          if (ni) {
            ni.focus();
            try { ni.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
          }
        });
      }
      body.querySelectorAll('[data-dept-opt]').forEach(function (btn) {
        btn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          captureFormValues();
          var picked = this.getAttribute('data-dept-opt');
          var std = this.getAttribute('data-dept-std') || '';
          formState.name = picked;
          formState.standardSubject = std;
          formState.nameComboOpen = false;
          if (!formState.iconPickedManual && !formState.icon && window.MedicalIconLibrary) {
            formState.iconId = window.MedicalIconLibrary.suggestIconForDepartment(picked);
          }
          window.AppUI.setModalDirty(true);
          renderFormInner();
        });
      });
      var useCustomBtn = body.querySelector('[data-dept-use-custom]');
      if (useCustomBtn) {
        useCustomBtn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          captureFormValues();
          formState.name = String(formState.name || '').trim();
          formState.standardSubject = '';
          formState.nameComboOpen = false;
          window.AppUI.setModalDirty(true);
          renderFormInner();
        });
      }
      var manualFocusBtn = body.querySelector('[data-dept-manual-focus]');
      if (manualFocusBtn) {
        manualFocusBtn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          captureFormValues();
          formState.nameComboOpen = false;
          renderFormInner();
          var ni = document.getElementById('mDeptName');
          if (ni) ni.focus();
        });
      }
      var pickIconBtn = document.getElementById('btnPickDeptIcon');
      if (pickIconBtn && window.MedicalIconLibrary) {
        pickIconBtn.addEventListener('click', function () {
          captureFormValues();
          window.MedicalIconLibrary.openPickerModal({
            title: '选择科室医疗图标',
            selectedId: formState.iconId,
            defaultGroup: '专科与方向',
            themeId: getActiveOrgThemeId(),
            customColor: getActiveOrgCustomColor(),
            nested: true,
            onSelect: function (iconId) {
              formState.iconId = iconId;
              formState.icon = '';
              formState.iconPickedManual = true;
              window.AppUI.setModalDirty(true);
              renderFormInner();
            }
          });
        });
      }
      var iconFile = document.getElementById('mDeptIconFile');
      if (iconFile) {
        iconFile.addEventListener('change', function () {
          var f = this.files && this.files[0];
          if (!f) return;
          var rd = new FileReader();
          rd.onload = function () {
            if (window.AppStore.isSafeImageSrc(rd.result)) {
              captureFormValues();
              formState.icon = rd.result;
              formState.iconPickedManual = true;
              window.AppUI.setModalDirty(true);
              renderFormInner();
            }
          };
          rd.readAsDataURL(f);
        });
      }
      var resetIconBtn = document.getElementById('btnResetDeptIcon');
      if (resetIconBtn) {
        resetIconBtn.addEventListener('click', function () {
          captureFormValues();
          formState.icon = '';
          window.AppUI.setModalDirty(true);
          renderFormInner();
        });
      }
    }

    function captureFormValues() {
      var nameEl = document.getElementById('mDeptName');
      if (nameEl) formState.name = nameEl.value;
      var parentEl = document.getElementById('mDeptParent');
      if (parentEl) formState.parentId = Number(parentEl.value) || 0;
      var stRadio = document.querySelector('input[name="mDeptStatus"]:checked');
      if (stRadio) formState.status = Number(stRadio.value);
      var sortEl = document.getElementById('mDeptSort');
      if (sortEl) formState.sort = parseInt(sortEl.value, 10) || 0;
      var sh = document.querySelector('input[name="mDeptShowHome"]:checked');
      if (sh) formState.showHome = Number(sh.value);
      var sb = document.querySelector('input[name="mDeptShowBanner"]:checked');
      if (sb) formState.showBanner = Number(sb.value);
      var si = document.querySelector('input[name="mDeptShowIntro"]:checked');
      if (si) formState.showIntro = Number(si.value);
      var introEl = document.getElementById('mDeptIntro');
      if (introEl) formState.intro = introEl.value;
    }

    window.AppUI.openModal({
      title: isEdit ? '编辑科室' : '添加科室',
      size: 'md',
      body: '<div id="deptFormInner"></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btnSaveDept">保存</button>'
    });
    renderFormInner();

    document.getElementById('btnSaveDept').addEventListener('click', function () {
      captureFormValues();
      var nameTrim = String(formState.name || '').trim();
      var errName = document.getElementById('errDeptName');
      var nameEl = document.getElementById('mDeptName');
      if (!nameTrim) {
        if (errName) errName.textContent = '请输入科室名称';
        if (nameEl) { nameEl.classList.add('is-error'); nameEl.focus(); }
        return;
      }
      // 按同店同层级校验同名（跨店允许同名）
      var dupSameLevel = (window.AppStore.getState().departments || []).some(function (d) {
        if (isEdit && d.id === editingDept.id) return false;
        return Number(d.storeId) === Number(formState.storeId)
          && Number(d.parentId || 0) === Number(formState.parentId || 0)
          && String(d.name || '').trim() === nameTrim;
      });
      if (dupSameLevel) {
        if (errName) errName.textContent = '当前门店同层级下已存在名为「' + nameTrim + '」的科室，请更换名称';
        if (nameEl) { nameEl.classList.add('is-error'); nameEl.focus(); }
        return;
      }
      if (!window.AppStore.isStoreAuthorized(formState.storeId)) {
        window.AppUI.toast('请选择有权限的所属门店', 'error');
        return;
      }

      // 校验同店上级科室合法性与防环
      if (formState.parentId) {
        var parentObj = window.AppStore.getDepartment(formState.parentId);
        if (!parentObj || parentObj.storeId !== formState.storeId || parentObj.type !== 'group') {
          window.AppUI.toast('上级科室必须为同一门店下的科室分组', 'error');
          return;
        }
        if (isEdit) {
          var desc = getDescendantIds(editingDept.id, window.AppStore.getState().departments || []);
          if (parentObj.id === editingDept.id || desc[parentObj.id]) {
            window.AppUI.toast('上级科室不能为当前科室或其下级科室', 'error');
            return;
          }
        }
      }

      // 若编辑中把启用科室改为停用且有在诊医生，走安全停用确认
      if (isEdit && editingDept.status === 1 && formState.status === 0) {
        var aff = getAffectedForDisable(editingDept);
        if (aff.doctors.length > 0 || aff.children.length > 0) {
          window.AppUI.closeModal(true);
          openDisableConfirmModal(editingDept, formState);
          return;
        }
      }

      var st = window.AppStore.getState();
      var now = window.AppStore.nowStr();
      var matchedStdOpt = findDeptOptionByName(nameTrim);
      var finalStdSubject = matchedStdOpt ? matchedStdOpt.standardSubject : '';
      if (isEdit) {
        var prevSnap = JSON.parse(JSON.stringify(editingDept));
        editingDept.name = nameTrim;
        editingDept.standardSubject = finalStdSubject;
        editingDept.type = formState.type;
        editingDept.parentId = formState.parentId;
        editingDept.status = formState.status;
        editingDept.sort = formState.sort;
        editingDept.showHome = formState.showHome;
        editingDept.showBanner = formState.showBanner;
        editingDept.showIntro = formState.showIntro;
        editingDept.icon = formState.icon;
        editingDept.iconId = formState.iconId;
        editingDept.intro = String(formState.intro || '').trim();
        editingDept.updatedAt = now;
        // 同步该科室内医生的主科室名称显示
        (st.doctors || []).forEach(function (doc) {
          if (Number(doc.departmentId) === editingDept.id) doc.dept = nameTrim;
        });
        var sr1 = window.AppStore.save();
        if (!sr1.ok) {
          Object.assign(editingDept, prevSnap);
          window.AppUI.toast(sr1.error || '保存失败，请重试', 'error');
          return;
        }
      } else {
        var newDept = {
          id: window.AppStore.allocId('department'),
          orgId: st.orgId,
          storeId: formState.storeId,
          name: nameTrim,
          standardSubject: finalStdSubject,
          type: formState.type,
          parentId: formState.parentId,
          sort: formState.sort,
          status: formState.status,
          showHome: formState.showHome,
          showBanner: formState.showBanner,
          showIntro: formState.showIntro,
          icon: formState.icon,
          iconId: formState.iconId || (window.MedicalIconLibrary ? window.MedicalIconLibrary.suggestIconForDepartment(nameTrim) : 'tcm'),
          banner: '',
          intro: String(formState.intro || '').trim(),
          updatedAt: now
        };
        st.departments.push(newDept);
        var sr2 = window.AppStore.save();
        if (!sr2.ok) {
          st.departments.pop();
          window.AppUI.toast(sr2.error || '保存失败，请重试', 'error');
          return;
        }
      }

      window.AppUI.closeModal(true);
      window.AppUI.toast(isEdit ? '科室已保存' : '科室已添加', 'success');
      render();
    });
  }

  function getAffectedForDisable(dept) {
    var st = window.AppStore.getState();
    var doctors = (st.doctors || []).filter(function (doc) {
      if (doc.status !== 1 || doc.active === false) return false;
      return Number(doc.departmentId) === dept.id
        || (Array.isArray(doc.extraDepartmentIds) && doc.extraDepartmentIds.indexOf(dept.id) > -1);
    });
    var unfinishedBookings = doctors.reduce(function (sum, doc) {
      return sum + (Number(doc.unfinishedAppointments) || 0);
    }, 0);
    var children = (st.departments || []).filter(function (d) {
      return Number(d.parentId) === dept.id && d.status === 1;
    });
    return { doctors: doctors, unfinishedBookings: unfinishedBookings, children: children };
  }

  function openDisableConfirmModal(dept, pendingEdits) {
    var aff = getAffectedForDisable(dept);
    var altDepts = window.AppStore.getStoreDepartments(dept.storeId, { type: 'clinical', activeOnly: true })
      .filter(function (d) { return d.id !== dept.id; });

    var summaryLines = [];
    if (aff.doctors.length) {
      summaryLines.push('当前受影响在诊医生：<strong>' + aff.doctors.length + ' 位</strong>（' + esc(aff.doctors.map(function (d) { return d.name; }).join('、')) + '）');
    }
    if (aff.unfinishedBookings > 0) {
      summaryLines.push('当前未完成预约：<strong>' + aff.unfinishedBookings + ' 笔</strong>（停用科室不取消已有预约，不删除医生档案）');
    }
    if (aff.children.length) {
      summaryLines.push('当前下级启用科室：<strong>' + aff.children.length + ' 个</strong>（停用分组后，下级科室将保留并转为一级科室）');
    }

    var transferHtml = (aff.doctors.length && altDepts.length) ? (
      '<div class="form-row" style="margin-top:12px;margin-bottom:0;">'
      + '<div class="form-label-cell">医生处理</div>'
      + '<div>'
      + '  <select class="form-select rect" style="width:100%;" id="disableTransferTarget">'
      + '    <option value="0">仅停用科室（不删除医生，保留其在其他有效科室的出诊关系）</option>'
      + altDepts.map(function (ad) {
        return '<option value="' + ad.id + '">将受影响医生转移至「' + esc(ad.name) + '」</option>';
      }).join('')
      + '  </select>'
      + '</div>'
      + '</div>'
    ) : '<div class="form-hint" style="margin-top:8px;">停用后不级联删除医生，医生在其他有效科室的出诊关系保留。</div>';

    window.AppUI.openModal({
      title: '停用科室确认',
      size: 'sm',
      trackDirty: false,
      body: '<div style="line-height:1.7;color:#334155;">'
        + '<p style="margin:0 0 8px;">确认停用「<strong>' + esc(dept.name) + '</strong>」？</p>'
        + summaryLines.map(function (l) { return '<div style="margin:4px 0;">· ' + l + '</div>'; }).join('')
        + transferHtml
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-danger" id="btnConfirmDisableDept">确认停用</button>'
    });

    document.getElementById('btnConfirmDisableDept').addEventListener('click', function () {
      var st = window.AppStore.getState();
      var transferSel = document.getElementById('disableTransferTarget');
      var targetDeptId = transferSel ? Number(transferSel.value) : 0;
      var targetDept = targetDeptId ? window.AppStore.getDepartment(targetDeptId) : null;

      if (pendingEdits) {
        dept.name = String(pendingEdits.name || dept.name).trim();
        dept.parentId = pendingEdits.parentId;
        dept.sort = pendingEdits.sort;
        dept.showHome = pendingEdits.showHome;
        dept.showBanner = pendingEdits.showBanner;
        dept.showIntro = pendingEdits.showIntro;
        dept.intro = String(pendingEdits.intro || '').trim();
      }
      dept.status = 0;
      dept.updatedAt = window.AppStore.nowStr();

      // 下级科室解除孤立，转为一级
      aff.children.forEach(function (ch) { ch.parentId = 0; });

      // 若选择转移医生到同店其他有效接诊科室
      if (targetDept && targetDept.storeId === dept.storeId && targetDept.type === 'clinical' && targetDept.status === 1) {
        aff.doctors.forEach(function (doc) {
          if (Number(doc.departmentId) === dept.id) {
            doc.departmentId = targetDept.id;
            doc.dept = targetDept.name;
          }
          if (Array.isArray(doc.extraDepartmentIds)) {
            doc.extraDepartmentIds = doc.extraDepartmentIds.filter(function (id) { return id !== dept.id; });
          }
        });
      }

      var sr = window.AppStore.save();
      if (!sr.ok) {
        window.AppUI.toast(sr.error || '保存失败，请重试', 'error');
        return;
      }
      window.AppUI.closeModal(true);
      window.AppUI.toast(targetDept ? ('已停用科室并将医生转移至 ' + targetDept.name) : '科室已停用', 'success');
      render();
    });
  }

  function bindListEvents(canEdit) {
    var root = document.getElementById('pageViewport');
    root.querySelectorAll('[data-dept-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.statusFilter = this.getAttribute('data-dept-status');
        render();
      });
    });

    var storeSel = document.getElementById('deptStoreFilter');
    if (storeSel) {
      storeSel.addEventListener('change', function () {
        viewState.storeFilter = this.value;
        render();
      });
    }

    var searchEl = document.getElementById('deptSearchInput');
    if (searchEl) {
      window.AppUI.bindSearchInput(searchEl, function (val) {
        viewState.keyword = val;
        render();
      });
    }

    root.querySelectorAll('[data-dept-docs]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var did = Number(this.getAttribute('data-dept-docs'));
        var sid = Number(this.getAttribute('data-dept-store'));
        window.AppShell.navigate('doctor_manage', { storeId: sid, deptId: did });
      });
    });

    if (!canEdit) return;

    var addBtn = document.getElementById('btnAddDept');
    if (addBtn) addBtn.addEventListener('click', function () { openDeptFormModal(null); });

    root.querySelectorAll('[data-add-sub-dept]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openDeptFormModal(null, {
          parentId: Number(this.getAttribute('data-add-sub-dept')),
          storeId: Number(this.getAttribute('data-dept-store'))
        });
      });
    });

    root.querySelectorAll('[data-add-doc-dept]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.AppShell.navigate('doctor_manage', {
          storeId: Number(this.getAttribute('data-dept-store')),
          deptId: Number(this.getAttribute('data-add-doc-dept')),
          openAddModal: true
        });
      });
    });

    root.querySelectorAll('[data-edit-dept]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dept = window.AppStore.getDepartment(Number(this.getAttribute('data-edit-dept')));
        if (dept) openDeptFormModal(dept);
      });
    });

    root.querySelectorAll('[data-toggle-dept]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dept = window.AppStore.getDepartment(Number(this.getAttribute('data-toggle-dept')));
        if (!dept) return;
        if (dept.status === 1) {
          openDisableConfirmModal(dept, null);
        } else {
          dept.status = 1;
          dept.updatedAt = window.AppStore.nowStr();
          var sr = window.AppStore.save();
          if (!sr.ok) {
            dept.status = 0;
            window.AppUI.toast(sr.error || '保存失败，请重试', 'error');
            return;
          }
          window.AppUI.toast('科室已启用', 'success');
          render();
        }
      });
    });
  }

  return {
    render: function (opts) {
      if (opts && opts.storeId && window.AppStore.isStoreAuthorized(opts.storeId)) {
        viewState.storeFilter = String(opts.storeId);
      }
      render();
    }
  };
})();
