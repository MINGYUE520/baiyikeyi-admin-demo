/* =========================================================
   医生管理模块
   - 列表：接诊方向列、未设置（人数）、快速补填（保存并下一位）
   - 表单：首屏即选接诊方向（直搜具体词 + 左右分栏跨组多选）、擅长非自动待确认建议、首次暂不设置
   - 严格移除旧“选择专区”、推荐蓝条与自由标签入口
   ========================================================= */
window.DoctorModule = (function () {
  var viewState = {
    storeFilter: 'all',
    deptFilter: 'all',
    statusTab: 'all', // all | unset | active | inactive
    keyword: ''
  };

  // 医生职称规范分级选项（区分展示名与职称级别；行政/学术职务及荣誉称号不混入职称级别）
  var TITLE_OPTION_GROUPS = [
    {
      group: '中医常用职称',
      items: [
        { label: '主任中医师', level: 'chief', py: 'zrzys zhurenzhongyishi', note: '正高级 · 主任医师级' },
        { label: '副主任中医师', level: 'associate_chief', py: 'fzrzys fuzhurenzhongyishi', note: '副高级 · 副主任医师级' },
        { label: '主治中医师', level: 'attending', py: 'zzzys zhuzhizhongyishi', note: '中级 · 主治医师级' },
        { label: '中医师', level: 'physician', py: 'zys zhongyishi', note: '初级（师）· 医师级' },
        { label: '中医医士', level: 'assistant', py: 'zyys zhongyiyishi', note: '初级（士）· 医士级' }
      ]
    },
    {
      group: '国家医疗类标准职称分级',
      items: [
        { label: '主任医师', level: 'chief', py: 'zrys zhurenyishi', note: '正高级 · 主任医师' },
        { label: '副主任医师', level: 'associate_chief', py: 'fzrys fuzhurenyishi', note: '副高级 · 副主任医师' },
        { label: '主治医师', level: 'attending', py: 'zzys zhuzhiyishi', note: '中级 · 主治医师' },
        { label: '主管医师', level: 'attending', py: 'zgys zhuguanyishi', note: '中级 · 主管医师' },
        { label: '医师', level: 'physician', py: 'ys yishi', note: '初级（师）· 医师' },
        { label: '医士', level: 'assistant', py: 'ys yishi', note: '初级（士）· 医士' }
      ]
    },
    {
      group: '中西医结合与民族医证载职称',
      items: [
        { label: '中西医结合主任医师', level: 'chief', py: 'zxyjhzrys', note: '正高级 · 证载名称' },
        { label: '中西医结合副主任医师', level: 'associate_chief', py: 'zxyjhfzrys', note: '副高级 · 证载名称' },
        { label: '中西医结合主治医师', level: 'attending', py: 'zxyjhzzys', note: '中级 · 证载名称' },
        { label: '中西医结合医师', level: 'physician', py: 'zxyjhys', note: '初级（师）· 证载名称' },
        { label: '藏医师', level: 'physician', py: 'zys zangyishi', note: '民族医证载职称' },
        { label: '蒙医师', level: 'physician', py: 'mys mengyishi', note: '民族医证载职称' },
        { label: '维吾尔医师', level: 'physician', py: 'wweys weiwueryishi', note: '民族医证载职称' }
      ]
    }
  ];

  // 常见中文姓氏与医名汉字拼音字典（支持手动修正与生僻/多音字编辑）
  var PINYIN_MAP = {
    '张':'zhang','李':'li','王':'wang','刘':'liu','陈':'chen','杨':'yang','赵':'zhao','黄':'huang','周':'zhou','吴':'wu',
    '徐':'xu','孙':'sun','胡':'hu','朱':'zhu','高':'gao','林':'lin','何':'he','郭':'guo','马':'ma','罗':'luo',
    '梁':'liang','宋':'song','郑':'zheng','谢':'xie','韩':'han','唐':'tang','冯':'feng','于':'yu','董':'dong','萧':'xiao',
    '程':'cheng','曹':'cao','袁':'yuan','邓':'deng','许':'xu','傅':'fu','沈':'shen','曾':'zeng','彭':'peng','吕':'lv',
    '苏':'su','卢':'lu','蒋':'jiang','蔡':'cai','贾':'jia','丁':'ding','魏':'wei','薛':'xue','叶':'ye','阎':'yan',
    '余':'yu','潘':'pan','杜':'du','戴':'dai','夏':'xia','钟':'zhong','汪':'wang','田':'tian','任':'ren','姜':'jiang',
    '范':'fan','方':'fang','石':'shi','姚':'yao','谭':'tan','廖':'liao','邹':'zou','熊':'xiong','金':'jin','陆':'lu',
    '郝':'hao','孔':'kong','白':'bai','崔':'cui','康':'kang','毛':'mao','邱':'qiu','秦':'qin','江':'jiang','史':'shi',
    '顾':'gu','侯':'hou','邵':'shao','孟':'meng','龙':'long','万':'wan','段':'duan','雷':'lei','钱':'qian','汤':'tang',
    '尹':'yin','黎':'li','易':'yi','常':'chang','武':'wu','乔':'qiao','贺':'he','赖':'lai','龚':'gong','文':'wen',
    '仲':'zhong','景':'jing','清':'qing','照':'zhao','思':'si','邈':'miao','素':'su','问':'wen','知':'zhi','行':'xing',
    '河':'he','远':'yuan','明':'ming','华':'hua','佗':'tuo','仁':'ren','和':'he','安':'an','宁':'ning','泽':'ze',
    '芳':'fang','博':'bo','雅':'ya','欣':'xin','宇':'yu','轩':'xuan','伟':'wei','敏':'min','静':'jing','慧':'hui',
    '俊':'jun','杰':'jie','浩':'hao','然':'ran','嘉':'jia','诚':'cheng','德':'de','善':'shan','元':'yuan','医':'yi',
    '生':'sheng','测':'ce','试':'shi','跨':'kua','科':'ke','重':'chong','名':'ming','旧':'jiu','词':'ci','春':'chun',
    '秋':'qiu','冬':'dong','兰':'lan','梅':'mei','竹':'zhu','菊':'ju','松':'song','柏':'bai','云':'yun','峰':'feng',
    '海':'hai','山':'shan','川':'chuan','林':'lin','木':'mu','玉':'yu','珍':'zhen','英':'ying','芳':'fang','霞':'xia',
    '红':'hong','艳':'yan','丽':'li','娟':'juan','娜':'na','婷':'ting','燕':'yan','萍':'ping','雪':'xue','月':'yue',
    '强':'qiang','军':'jun','勇':'yong','刚':'gang','波':'bo','涛':'tao','超':'chao','辉':'hui','鹏':'peng','飞':'fei',
    '志':'zhi','建':'jian','国':'guo','平':'ping','东':'dong','南':'nan','西':'xi','北':'bei','中':'zhong','正':'zheng',
    '子':'zi','涵':'han','萱':'xuan','辰':'chen','瑞':'rui','琳':'lin','怡':'yi','悦':'yue','欣':'xin','佳':'jia'
  };

  function nameToPinyinSlug(name) {
    var s = String(name || '').trim();
    if (!s) return '';
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (/[a-zA-Z0-9]/.test(ch)) {
        out += ch.toLowerCase();
      } else if (PINYIN_MAP[ch]) {
        out += PINYIN_MAP[ch];
      }
    }
    if (!out) return 'doc' + Math.floor(1000 + Math.random() * 9000);
    return out.slice(0, 24);
  }

  function suggestUniqueDoctorAccount(name, excludeDocId) {
    var base = nameToPinyinSlug(name);
    if (!base) return '';
    var existing = {};
    (window.AppStore.getState().doctors || []).forEach(function (d) {
      if (excludeDocId && d.id === excludeDocId) return;
      if (d.accountName) existing[String(d.accountName).toLowerCase()] = true;
    });
    if (!existing[base]) return base;
    var n = 2;
    while (existing[base + n]) n += 1;
    return base + n;
  }

  function generateStrongPassword() {
    var upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    var lower = 'abcdefghijkmnopqrstuvwxyz';
    var digits = '23456789';
    var syms = '@#$%&*!';
    var all = upper + lower + digits + syms;
    var chars = [
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      digits[Math.floor(Math.random() * digits.length)],
      syms[Math.floor(Math.random() * syms.length)]
    ];
    for (var i = 0; i < 6; i++) {
      chars.push(all[Math.floor(Math.random() * all.length)]);
    }
    for (var j = chars.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = chars[j]; chars[j] = chars[k]; chars[k] = tmp;
    }
    return chars.join('');
  }

  function validatePasswordStrength(pwd, accountName, docName) {
    var s = String(pwd || '');
    if (s.length < 8 || s.length > 32) return '密码长度须为 8 至 32 位';
    if (!(/[a-zA-Z]/.test(s) && /[0-9]/.test(s))) return '密码须同时包含字母和数字';
    var lower = s.toLowerCase();
    var weak = ['12345678', '123456789', '88888888', 'password', 'qwerty123', 'abc12345', 'a1234567'];
    if (weak.indexOf(lower) > -1) return '请勿使用常见弱口令';
    if (accountName && lower === String(accountName).toLowerCase()) return '密码不能与登录账号相同';
    var py = nameToPinyinSlug(docName);
    if (py && py.length >= 4 && lower === py) return '禁止使用姓名拼音作为初始密码';
    return '';
  }

  function findTitleOption(label) {
    var t = String(label || '').trim();
    for (var i = 0; i < TITLE_OPTION_GROUPS.length; i++) {
      var list = TITLE_OPTION_GROUPS[i].items;
      for (var j = 0; j < list.length; j++) {
        if (list[j].label === t) return list[j];
      }
    }
    return null;
  }

  function esc(s) {
    return window.AppUI.esc(s);
  }

  function buildDirLookup() {
    var cat = window.AppStore.getDirectionCatalog();
    var l1ById = {};
    var l2ById = {};
    var publicL1 = [];
    (cat.tree || []).forEach(function (p) {
      if (!p) return;
      l1ById[p.id] = p;
      if (p.enabled) publicL1.push(p);
      (p.children || []).forEach(function (c) {
        l2ById[c.id] = Object.assign({}, c, { parentName: p.name, parentOrder: p.order });
      });
    });
    return { cat: cat, l1ById: l1ById, l2ById: l2ById, publicL1: publicL1 };
  }

  function groupSelectedDirections(dirIds, lookup) {
    var groupsMap = {};
    var orderedGroups = [];
    var deprecatedItems = [];

    (dirIds || []).forEach(function (id) {
      var l2 = lookup.l2ById[id];
      if (l2) {
        if (!l2.enabled) {
          deprecatedItems.push({ id: id, name: l2.name + '（已停用）' });
          return;
        }
        var pid = l2.parentId;
        if (!groupsMap[pid]) {
          var pObj = lookup.l1ById[pid];
          groupsMap[pid] = {
            l1Id: pid,
            l1Name: pObj ? pObj.name : pid,
            order: pObj ? pObj.order : 999,
            items: []
          };
          orderedGroups.push(groupsMap[pid]);
        }
        if (!groupsMap[pid].items.some(function (x) { return x.id === id; })) {
          groupsMap[pid].items.push({ id: id, name: l2.name, order: l2.order });
        }
        return;
      }
      // 无下级的一级末级例外（如 medical_other）
      var l1 = lookup.l1ById[id];
      if (l1 && l1.enabled && l1.selectableLeaf) {
        if (!groupsMap[l1.id]) {
          groupsMap[l1.id] = {
            l1Id: l1.id,
            l1Name: l1.name,
            order: l1.order,
            items: [{ id: l1.id, name: l1.name, order: 0, isLeafL1: true }]
          };
          orderedGroups.push(groupsMap[l1.id]);
        }
      } else {
        deprecatedItems.push({ id: id, name: id + '（待核对）' });
      }
    });

    orderedGroups.sort(function (a, b) { return a.order - b.order; });
    orderedGroups.forEach(function (g) {
      g.items.sort(function (a, b) { return a.order - b.order; });
    });
    return { groups: orderedGroups, deprecatedItems: deprecatedItems };
  }

  function getFilteredDoctors() {
    var st = window.AppStore.getState();
    var authStoreIds = window.AppStore.getAuthorizedStoreIds();
    var lookup = buildDirLookup();

    var scoped = (st.doctors || []).filter(function (doc) {
      return authStoreIds.indexOf(Number(doc.storeId)) > -1;
    });

    return scoped.filter(function (doc) {
      if (viewState.storeFilter !== 'all' && Number(doc.storeId) !== Number(viewState.storeFilter)) return false;
      if (viewState.deptFilter !== 'all') {
        var did = Number(viewState.deptFilter);
        var inPrimary = Number(doc.departmentId) === did;
        var inExtra = Array.isArray(doc.extraDepartmentIds) && doc.extraDepartmentIds.indexOf(did) > -1;
        if (!inPrimary && !inExtra) return false;
      }
      var hasDirs = Array.isArray(doc.directionIds) && doc.directionIds.length > 0;
      if (viewState.statusTab === 'unset' && (doc.status !== 1 || hasDirs)) return false;
      if (viewState.statusTab === 'active' && doc.status !== 1) return false;
      if (viewState.statusTab === 'inactive' && doc.status !== 0) return false;

      if (viewState.keyword) {
        var kw = viewState.keyword.toLowerCase();
        var deptObj = window.AppStore.getDepartment(doc.departmentId);
        var dirNames = (doc.directionIds || []).map(function (id) {
          var l2 = lookup.l2ById[id];
          if (l2) return [l2.name, l2.parentName].concat(l2.synonyms || []).join(' ');
          var l1 = lookup.l1ById[id];
          return l1 ? l1.name : id;
        }).join(' ').toLowerCase();
        var hay = [
          doc.name, doc.title, deptObj ? deptObj.name : doc.dept,
          window.AppStore.getStoreName(doc.storeId), dirNames
        ].join(' ').toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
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
    var lookup = buildDirLookup();

    if (!multiStore && authStoreIds.length === 1) {
      viewState.storeFilter = String(authStoreIds[0]);
    } else if (viewState.storeFilter !== 'all' && authStoreIds.indexOf(Number(viewState.storeFilter)) === -1) {
      viewState.storeFilter = 'all';
    }

    var scoped = (st.doctors || []).filter(function (d) {
      return authStoreIds.indexOf(Number(d.storeId)) > -1;
    });
    var cntAll = scoped.length;
    var cntUnset = scoped.filter(function (d) {
      return d.status === 1 && (!Array.isArray(d.directionIds) || !d.directionIds.length);
    }).length;
    var cntActive = scoped.filter(function (d) { return d.status === 1; }).length;
    var cntInactive = scoped.filter(function (d) { return d.status === 0; }).length;

    var deptOptions = (st.departments || []).filter(function (dp) {
      if (authStoreIds.indexOf(Number(dp.storeId)) === -1) return false;
      if (dp.type !== 'clinical') return false;
      if (viewState.storeFilter !== 'all' && Number(dp.storeId) !== Number(viewState.storeFilter)) return false;
      return true;
    });
    if (viewState.deptFilter !== 'all' && !deptOptions.some(function (dp) { return String(dp.id) === String(viewState.deptFilter); })) {
      viewState.deptFilter = 'all';
    }

    var filtered = getFilteredDoctors();
    var today = window.AppStore.getBeijingToday();

    var rowsHtml = filtered.length ? filtered.map(function (doc) {
      var deptObj = window.AppStore.getDepartment(doc.departmentId);
      var deptName = deptObj ? deptObj.name : (doc.dept || '未分配科室');
      var deptDisabled = deptObj && deptObj.status === 0;
      var grouped = groupSelectedDirections(doc.directionIds || [], lookup);
      var allSelectedLabels = [];
      grouped.groups.forEach(function (g) {
        g.items.forEach(function (it) { allSelectedLabels.push(it.name); });
      });

      var dirCellHtml = '';
      if (allSelectedLabels.length) {
        var chips = allSelectedLabels.slice(0, 4).map(function (lbl) {
          return '<span class="tag tag-blue">' + esc(lbl) + '</span>';
        }).join('');
        var moreTxt = allSelectedLabels.length > 4 ? '<span class="tag tag-gray">+' + (allSelectedLabels.length - 4) + '</span>' : '';
        var editDirLink = canEdit ? '<button type="button" class="link-btn" data-quick-dir="' + doc.id + '" style="margin-left:4px;">调整</button>' : '';
        dirCellHtml = '<div class="doc-dir-cell">' + chips + moreTxt + editDirLink + '</div>';
      } else {
        var emptyLabel = doc.directionsDeferState === 'deferred' ? '暂未设置' : '';
        dirCellHtml = '<div class="doc-dir-cell">'
          + (emptyLabel ? '<span class="tag tag-gray">' + emptyLabel + '</span>' : '')
          + (canEdit
            ? '<button type="button" class="btn btn-sm btn-soft-primary" data-quick-dir="' + doc.id + '">选择方向</button>'
            : '<span style="color:#94A3B8;">未设置</span>')
          + '</div>';
      }

      var avatarSrc = doc.avatar && window.AppStore.isSafeImageSrc(doc.avatar)
        ? doc.avatar
        : (doc.avatarPreset === 'male' ? window.AppIcons.doctorAvatars.male
          : (doc.avatarPreset === 'female' ? window.AppIcons.doctorAvatars.female : window.AppIcons.doctorAvatars.neutral));

      var hasTodaySlot = (doc.scheduleSlots || []).some(function (sl) {
        return sl && sl.status !== 0 && sl.date === today && Number(sl.remaining) > 0;
      });
      var hasAnySlot = (doc.scheduleSlots || []).some(function (sl) {
        return sl && sl.status !== 0 && sl.date >= today && Number(sl.remaining) > 0;
      });
      var slotTag = hasTodaySlot
        ? '<span class="tag tag-green">今日有号</span>'
        : (hasAnySlot ? '<span class="tag tag-blue">近期可约</span>' : '<span class="tag tag-gray">暂无排班</span>');

      var ageBadgeText = window.ClinicPublicRules
        ? window.ClinicPublicRules.ageLabel(doc.yearsOfExperience, doc.showExperience === 1)
        : '';
      var reviewTag = doc.reviewEnabled === 0
        ? '<span class="tag tag-gray">评价关闭</span>'
        : '<span class="tag tag-green">评价已开</span>';

      var actionsHtml = canEdit
        ? '<button type="button" class="link-btn" data-quick-dir="' + doc.id + '">接诊方向</button>'
          + '<button type="button" class="link-btn" data-edit-doc="' + doc.id + '">编辑</button>'
          + '<button type="button" class="link-btn ' + (doc.status === 1 ? 'danger' : '') + '" data-toggle-doc="' + doc.id + '">' + (doc.status === 1 ? '停用' : '启用') + '</button>'
        : '<span style="color:#94A3B8;">只读</span>';

      var loginTag = doc.loginEnabled && doc.accountName
        ? '<span class="tag tag-blue" title="医生独立登录账号（待接入账号服务）">账号：' + esc(doc.accountName) + '</span>'
        : (doc.accountName && !doc.loginEnabled ? '<span class="tag tag-gray">登录已停用</span>' : '<span class="tag tag-gray">未开通登录</span>');

      return '<tr>'
        + '<td><div class="doc-cell-main"><img class="doc-cell-avatar" src="' + esc(avatarSrc) + '" alt=""><div><strong>' + esc(doc.name) + '</strong><div style="font-size:11.5px;color:#64748B;">' + esc(doc.title || '') + (ageBadgeText ? (' · ' + esc(ageBadgeText)) : '') + '</div><div style="margin-top:3px;">' + loginTag + '</div></div></div></td>'
        + '<td>'
        + (multiStore ? '<div style="font-size:12px;color:#475569;">' + esc(window.AppStore.getStoreName(doc.storeId)) + '</div>' : '')
        + '<div>' + esc(deptName) + (deptDisabled ? ' <span class="tag tag-gray">科室已停用</span>' : '') + '</div>'
        + '</td>'
        + '<td>' + dirCellHtml + '</td>'
        + '<td>' + slotTag + ' ' + reviewTag + '</td>'
        + '<td>' + (doc.status === 1 ? '<span class="tag tag-green">启用</span>' : '<span class="tag tag-gray">停用</span>') + '</td>'
        + '<td><div class="row-actions">' + actionsHtml + '</div></td>'
        + '</tr>';
    }).join('') : '<tr><td colspan="6" class="empty-cell">暂无符合条件的医生</td></tr>';

    root.innerHTML = '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill' + (viewState.statusTab === 'all' ? ' active' : '') + '" data-doc-tab="all">全部 <span class="pill-count">' + cntAll + '</span></button>'
      + '    <button type="button" class="status-pill' + (viewState.statusTab === 'unset' ? ' active' : '') + '" data-doc-tab="unset">未设置 <span class="pill-count' + (cntUnset > 0 ? ' danger' : '') + '">' + cntUnset + '</span></button>'
      + '    <button type="button" class="status-pill' + (viewState.statusTab === 'active' ? ' active' : '') + '" data-doc-tab="active">启用 <span class="pill-count">' + cntActive + '</span></button>'
      + '    <button type="button" class="status-pill' + (viewState.statusTab === 'inactive' ? ' active' : '') + '" data-doc-tab="inactive">停用 <span class="pill-count">' + cntInactive + '</span></button>'
      + '  </div>'
      + '  <div class="table-toolbar">'
      + '    <div class="toolbar-left">'
      + (canEdit ? '<button type="button" class="btn btn-success" id="btnAddDoctor">' + window.AppIcons.get('plus') + '<span>添加医生</span></button>' : '')
      + (multiStore ? (
        '<select class="form-select" id="docStoreFilter">'
        + '<option value="all">全部门店</option>'
        + authStores.map(function (s) {
          return '<option value="' + s.id + '"' + (String(s.id) === String(viewState.storeFilter) ? ' selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('')
        + '</select>'
      ) : '')
      + '      <select class="form-select" id="docDeptFilter">'
      + '        <option value="all">全部科室</option>'
      + deptOptions.map(function (dp) {
        return '<option value="' + dp.id + '"' + (String(dp.id) === String(viewState.deptFilter) ? ' selected' : '') + '>' + esc(dp.name) + (multiStore ? ('（' + esc(window.AppStore.getStoreName(dp.storeId)) + '）') : '') + '</option>';
      }).join('')
      + '      </select>'
      + '    </div>'
      + '    <div class="toolbar-right">'
      + '      <input type="text" class="form-control" id="docSearchInput" value="' + esc(viewState.keyword) + '" placeholder="搜索姓名、职称、科室或接诊方向">'
      + '    </div>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table">'
      + '      <thead><tr>'
      + '        <th>医生信息</th>'
      + '        <th>门店与科室</th>'
      + '        <th>接诊方向</th>'
      + '        <th>排班状态</th>'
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

  // ==================== 通用接诊方向选择器组件（直搜 + 左右分栏跨组多选） ====================
  function mountDirectionPickerWidget(container, stateObj, onChange) {
    var lookup = buildDirLookup();
    var publicL1 = lookup.publicL1;
    var activeL1Id = stateObj.activeL1Id || (publicL1[0] ? publicL1[0].id : '');
    var searchTerm = stateObj.searchTerm || '';

    function toggleDirId(id) {
      var idx = stateObj.directionIds.indexOf(id);
      if (idx > -1) stateObj.directionIds.splice(idx, 1);
      else stateObj.directionIds.push(id);
      if (typeof onChange === 'function') onChange();
    }

    function draw() {
      var grouped = groupSelectedDirections(stateObj.directionIds, lookup);
      var selectedHtml = '';
      if (grouped.groups.length || grouped.deprecatedItems.length) {
        selectedHtml = '<div class="dir-selected-groups">'
          + grouped.groups.map(function (g) {
            return '<div class="dir-group-row">'
              + '<div class="dir-group-name">' + esc(g.l1Name) + '</div>'
              + '<div class="dir-group-chips">'
              + g.items.map(function (it) {
                return '<span class="dir-chip-removable">' + esc(it.name)
                  + '<button type="button" class="dir-chip-x" data-rm-dir="' + esc(it.id) + '" aria-label="移除' + esc(it.name) + '">×</button></span>';
              }).join('')
              + '</div>'
              + '</div>';
          }).join('')
          + (grouped.deprecatedItems.length ? (
            '<div class="dir-group-row" style="border-color:#FCD34D;background:#FFFBEB;">'
            + '<div class="dir-group-name" style="color:#B45309;">历史项</div>'
            + '<div class="dir-group-chips">'
            + grouped.deprecatedItems.map(function (it) {
              return '<span class="dir-chip-removable" style="background:#FEF3C7;color:#92400E;">' + esc(it.name)
                + '<button type="button" class="dir-chip-x" data-rm-dir="' + esc(it.id) + '" aria-label="移除">×</button></span>';
            }).join('')
            + '</div></div>'
          ) : '')
          + '</div>';
      }

      var searchRes = searchTerm
        ? window.BYKYDirectionEngine.searchDirectionCatalog(searchTerm, lookup.cat)
        : null;

      // 搜到一级分类时只展开该组，不整组全选
      if (searchRes && searchRes.l1Matches.length && !searchRes.l2Matches.length) {
        activeL1Id = searchRes.l1Matches[0].l1Id;
      }

      var dropdownHtml = '';
      if (searchTerm && searchRes) {
        var opts = [];
        searchRes.l2Matches.slice(0, 14).forEach(function (m) {
          var picked = stateObj.directionIds.indexOf(m.l2Id) > -1;
          opts.push('<button type="button" class="dir-fast-opt' + (picked ? ' picked' : '') + '" data-fast-pick="' + esc(m.l2Id) + '">'
            + '<span><strong>' + esc(m.l2Name) + '</strong> · <span style="color:#64748B;">' + esc(m.l1Name) + '</span></span>'
            + '<span>' + (picked ? '已选 ✓' : '+ 选择') + '</span>'
            + '</button>');
        });
        searchRes.l1Matches.forEach(function (m) {
          if (m.selectableLeaf) {
            var pickedLeaf = stateObj.directionIds.indexOf(m.l1Id) > -1;
            opts.push('<button type="button" class="dir-fast-opt' + (pickedLeaf ? ' picked' : '') + '" data-fast-pick="' + esc(m.l1Id) + '">'
              + '<span><strong>' + esc(m.l1Name) + '</strong></span>'
              + '<span>' + (pickedLeaf ? '已选 ✓' : '+ 选择') + '</span>'
              + '</button>');
          } else {
            opts.push('<button type="button" class="dir-fast-opt" data-fast-expand="' + esc(m.l1Id) + '">'
              + '<span>展开「<strong>' + esc(m.l1Name) + '</strong>」分组</span>'
              + '<span style="color:#3B6EF6;">查看下级</span>'
              + '</button>');
          }
        });
        dropdownHtml = '<div class="dir-fast-dropdown">'
          + (opts.length ? opts.join('') : '<div style="padding:12px;text-align:center;color:#94A3B8;font-size:12px;">未找到匹配的接诊方向</div>')
          + '</div>';
      }

      var pickerPanelHtml = '';
      if (stateObj.panelOpen) {
        var leftHtml = publicL1.map(function (p) {
          var selCnt = p.selectableLeaf
            ? (stateObj.directionIds.indexOf(p.id) > -1 ? 1 : 0)
            : (p.children || []).filter(function (c) { return c.enabled && stateObj.directionIds.indexOf(c.id) > -1; }).length;
          return '<button type="button" class="split-picker-tab' + (p.id === activeL1Id ? ' active' : '') + '" data-dp-l1="' + esc(p.id) + '">'
            + '<span>' + esc(p.name) + '</span>'
            + (selCnt ? '<span class="split-picker-tab-badge">' + selCnt + '</span>' : '<span class="split-picker-tab-count">' + (p.selectableLeaf ? '直选' : p.children.filter(function (c) { return c.enabled; }).length) + '</span>')
            + '</button>';
        }).join('');

        var activeL1Obj = publicL1.filter(function (p) { return p.id === activeL1Id; })[0] || publicL1[0];
        var rightHtml = '';
        if (activeL1Obj) {
          if (activeL1Obj.selectableLeaf) {
            var leafChecked = stateObj.directionIds.indexOf(activeL1Obj.id) > -1;
            rightHtml = '<div class="split-picker-grid">'
              + '<label class="split-picker-item' + (leafChecked ? ' selected' : '') + '">'
              + '<input type="checkbox" data-dp-item="' + esc(activeL1Obj.id) + '"' + (leafChecked ? ' checked' : '') + '>'
              + '<span>' + esc(activeL1Obj.name) + '</span>'
              + '</label>'
              + '</div>';
          } else {
            var enabledKids = (activeL1Obj.children || []).filter(function (c) { return c.enabled; });
            rightHtml = '<div class="split-picker-grid">'
              + enabledKids.map(function (c) {
                var checked = stateObj.directionIds.indexOf(c.id) > -1;
                return '<label class="split-picker-item' + (checked ? ' selected' : '') + '">'
                  + '<input type="checkbox" data-dp-item="' + esc(c.id) + '"' + (checked ? ' checked' : '') + '>'
                  + '<span>' + esc(c.name) + '</span>'
                  + '</label>';
              }).join('')
              + '</div>';
          }
        }

        pickerPanelHtml = '<div class="split-picker-box" style="margin-top:8px;">'
          + '  <div class="split-picker-body" style="height:248px;">'
          + '    <div class="split-picker-left">' + leftHtml + '</div>'
          + '    <div class="split-picker-right">' + rightHtml + '</div>'
          + '  </div>'
          + '</div>';
      }

      var searchInputId = stateObj.searchInputId || 'dirFastSearchInput';
      container.innerHTML = '<div style="display:flex;align-items:center;gap:8px;">'
        + '  <div class="dir-fast-search-wrap" style="flex:1;">'
        + '    <input type="text" class="form-control rect" style="width:100%;" id="' + searchInputId + '" value="' + esc(searchTerm) + '" placeholder="输入具体病症或接诊词直接选择（如 痛经、慢性胃炎、咳嗽）" autocomplete="off">'
        + dropdownHtml
        + '  </div>'
        + '  <button type="button" class="btn btn-sm btn-outline" id="' + searchInputId + '_toggle">' + (stateObj.panelOpen ? '收起目录' : '按分类选择') + '</button>'
        + '</div>'
        + pickerPanelHtml
        + selectedHtml;

      var sInput = document.getElementById(searchInputId);
      if (sInput) {
        window.AppUI.bindSearchInput(sInput, function (val) {
          searchTerm = val;
          stateObj.searchTerm = val;
          draw();
        });
      }
      var tglBtn = document.getElementById(searchInputId + '_toggle');
      if (tglBtn) {
        tglBtn.addEventListener('click', function () {
          stateObj.panelOpen = !stateObj.panelOpen;
          draw();
        });
      }
      container.querySelectorAll('[data-fast-pick]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = this.getAttribute('data-fast-pick');
          toggleDirId(id);
          searchTerm = '';
          stateObj.searchTerm = '';
          window.AppUI.setModalDirty(true);
          draw();
        });
      });
      container.querySelectorAll('[data-fast-expand]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeL1Id = this.getAttribute('data-fast-expand');
          stateObj.activeL1Id = activeL1Id;
          stateObj.panelOpen = true;
          searchTerm = '';
          stateObj.searchTerm = '';
          draw();
        });
      });
      container.querySelectorAll('[data-dp-l1]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeL1Id = this.getAttribute('data-dp-l1');
          stateObj.activeL1Id = activeL1Id;
          draw();
        });
      });
      container.querySelectorAll('[data-dp-item]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          toggleDirId(this.getAttribute('data-dp-item'));
          window.AppUI.setModalDirty(true);
          draw();
        });
      });
      container.querySelectorAll('[data-rm-dir]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = this.getAttribute('data-rm-dir');
          stateObj.directionIds = stateObj.directionIds.filter(function (x) { return x !== id; });
          window.AppUI.setModalDirty(true);
          if (typeof onChange === 'function') onChange();
          draw();
        });
      });
    }

    draw();
    return { redraw: draw };
  }

  // ==================== 列表内快速补填弹窗（支持“保存并下一位”） ====================
  function openQuickDirectionModal(doctorId) {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return;
    }
    var doc = window.AppStore.getDoctor(doctorId);
    if (!doc) return;
    if (!window.AppStore.isStoreAuthorized(doc.storeId)) {
      window.AppUI.toast('无该门店操作权限', 'error');
      return;
    }

    var queue = getFilteredDoctors().map(function (d) { return d.id; });
    var curIdx = queue.indexOf(doc.id);
    var nextId = (curIdx > -1 && curIdx + 1 < queue.length) ? queue[curIdx + 1] : null;
    if (!nextId) {
      // 若当前队列末尾，查找同筛选范围内其余未设置医生
      var remainingUnset = getFilteredDoctors().filter(function (d) {
        return d.id !== doc.id && d.status === 1 && (!d.directionIds || !d.directionIds.length);
      });
      if (remainingUnset.length) nextId = remainingUnset[0].id;
    }

    var pickerState = {
      directionIds: (doc.directionIds || []).slice(),
      panelOpen: true,
      activeL1Id: '',
      searchTerm: '',
      searchInputId: 'quickDirSearch'
    };

    var deptObj = window.AppStore.getDepartment(doc.departmentId);
    var lookup = buildDirLookup();

    function renderSuggestions() {
      var box = document.getElementById('quickDirSuggestBox');
      if (!box) return;
      var text = [doc.specialty || '', doc.intro || ''].join('，');
      var suggestions = window.BYKYDirectionEngine.suggestDirectionsFromSpecialtyText(text, lookup.cat)
        .filter(function (s) { return pickerState.directionIds.indexOf(s.l2Id) === -1; });
      if (!suggestions.length) {
        box.innerHTML = '';
        return;
      }
      box.innerHTML = '<div class="dir-suggest-bar">'
        + '<span>从原擅长识别的待选项（点击确认添加）：</span>'
        + suggestions.map(function (s) {
          return '<button type="button" class="dir-suggest-chip" data-add-suggest="' + esc(s.l2Id) + '">+ ' + esc(s.l2Name) + '</button>';
        }).join('')
        + '</div>';
      box.querySelectorAll('[data-add-suggest]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = this.getAttribute('data-add-suggest');
          if (pickerState.directionIds.indexOf(id) === -1) {
            pickerState.directionIds.push(id);
            window.AppUI.setModalDirty(true);
            widget.redraw();
            renderSuggestions();
          }
        });
      });
    }

    window.AppUI.openModal({
      title: '选择接诊方向 · ' + doc.name,
      size: 'md',
      body: '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:8px 12px;background:#F8FAFD;border-radius:8px;font-size:12.5px;">'
        + '  <div><strong>' + esc(doc.name) + '</strong> · ' + esc(doc.title || '') + ' · ' + esc(window.AppStore.getStoreName(doc.storeId)) + ' · ' + esc(deptObj ? deptObj.name : doc.dept) + '</div>'
        + (nextId ? '<span style="color:#64748B;">保存后可继续补填下一位</span>' : '')
        + '</div>'
        + '<div id="quickDirWidget"></div>'
        + '<div id="quickDirSuggestBox"></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-outline" id="btnQuickDefer">暂不设置</button>'
        + '<button type="button" class="btn btn-primary" id="btnQuickSave">保存</button>'
        + (nextId ? '<button type="button" class="btn btn-success" id="btnQuickSaveNext">保存并下一位</button>' : '')
    });

    var widget = mountDirectionPickerWidget(document.getElementById('quickDirWidget'), pickerState, renderSuggestions);
    renderSuggestions();

    function commitSave(goNext, forceDefer) {
      var prevDirs = (doc.directionIds || []).slice();
      var prevDefer = doc.directionsDeferState;
      var prevUpdated = doc.updatedAt;

      doc.directionIds = forceDefer ? [] : pickerState.directionIds.slice();
      doc.directionStatus = 'approved';
      doc.directionsDeferState = doc.directionIds.length ? 'configured' : (forceDefer ? 'deferred' : 'unset');
      doc.updatedAt = window.AppStore.nowStr();

      var sr = window.AppStore.save();
      if (!sr.ok) {
        doc.directionIds = prevDirs;
        doc.directionsDeferState = prevDefer;
        doc.updatedAt = prevUpdated;
        window.AppUI.toast(sr.error || '保存失败，请重试', 'error');
        return;
      }

      window.AppUI.closeModal(true);
      window.AppUI.toast(doc.name + ' 接诊方向已保存', 'success');
      render();
      if (goNext && nextId) {
        openQuickDirectionModal(nextId);
      }
    }

    document.getElementById('btnQuickSave').addEventListener('click', function () { commitSave(false, false); });
    document.getElementById('btnQuickDefer').addEventListener('click', function () { commitSave(false, true); });
    var nextBtn = document.getElementById('btnQuickSaveNext');
    if (nextBtn) nextBtn.addEventListener('click', function () { commitSave(true, false); });
  }

  // ==================== 添加 / 编辑医生完整弹窗（接诊方向必须在第一屏） ====================
  function openDoctorFormModal(editingDoc, preset) {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return;
    }
    var isEdit = Boolean(editingDoc);
    var authStores = window.AppStore.getAuthorizedStores();
    var medStores = authStores.filter(function (s) { return s.qualification === 'medical'; });
    var selectableStores = medStores.length ? medStores : authStores;
    var multiStore = selectableStores.length > 1;
    var defaultStoreId = isEdit
      ? editingDoc.storeId
      : ((preset && preset.storeId) || (viewState.storeFilter !== 'all' ? Number(viewState.storeFilter) : (selectableStores[0] && selectableStores[0].id)));

    var storeDepts = window.AppStore.getStoreDepartments(defaultStoreId, { type: 'clinical', activeOnly: true });
    var defaultDeptId = isEdit
      ? editingDoc.departmentId
      : ((preset && preset.deptId) || (storeDepts[0] && storeDepts[0].id) || 0);

    var formState = {
      storeId: Number(defaultStoreId),
      departmentId: Number(defaultDeptId),
      name: isEdit ? editingDoc.name : '',
      title: isEdit ? (editingDoc.title || '') : '',
      titleLevel: isEdit ? (editingDoc.titleLevel || (findTitleOption(editingDoc.title) ? findTitleOption(editingDoc.title).level : '')) : '',
      titleComboOpen: false,
      avatar: isEdit ? (editingDoc.avatar || '') : '',
      avatarPreset: isEdit ? (editingDoc.avatarPreset || '') : 'neutral',
      showAvatarPicker: false,
      directionIds: isEdit ? (editingDoc.directionIds || []).slice() : [],
      directionsDeferState: isEdit ? (editingDoc.directionsDeferState || 'unset') : 'unset',
      intro: isEdit ? (editingDoc.intro || '') : '',
      specialty: isEdit ? (editingDoc.specialty || '') : '',
      yearsRaw: (isEdit && Number(editingDoc.yearsOfExperience) > 0) ? String(editingDoc.yearsOfExperience) : '',
      showExperience: isEdit ? (editingDoc.showExperience === 1 ? 1 : 0) : 1,
      showBookingCount: isEdit ? (editingDoc.showBookingCount === 1 ? 1 : 0) : 0,
      showHome: isEdit ? (editingDoc.showHome === 1 ? 1 : 0) : 0,
      sort: isEdit ? (editingDoc.sort || 0) : 10,
      status: isEdit ? editingDoc.status : 1,
      reviewEnabled: isEdit ? (editingDoc.reviewEnabled === 0 ? 0 : 1) : 1,
      consultEnabled: isEdit ? (editingDoc.consultEnabled === 0 ? 0 : 1) : 1,
      posterImage: isEdit ? (editingDoc.posterImage || '') : '',
      bgImage: isEdit ? (editingDoc.bgImage || '') : '',
      loginEnabled: isEdit ? Boolean(editingDoc.loginEnabled && editingDoc.accountName) : true,
      accountName: isEdit ? (editingDoc.accountName || '') : '',
      accountManualEdited: isEdit,
      initialPassword: isEdit ? '' : generateStrongPassword(),
      showPasswordPlain: false,
      boundPersonId: isEdit ? (editingDoc.personId || '') : '',
      showEmptyDeferPrompt: false
    };

    var pickerState = {
      directionIds: formState.directionIds,
      panelOpen: false,
      activeL1Id: '',
      searchTerm: '',
      searchInputId: 'docFormDirSearch'
    };

    var lookup = buildDirLookup();
    var widgetHandle = null;

    // 多店执业同人复制候选
    var siblingRecords = isEdit
      ? (window.AppStore.getState().doctors || []).filter(function (d) {
        return d.id !== editingDoc.id && d.personId === editingDoc.personId && Array.isArray(d.directionIds) && d.directionIds.length > 0;
      })
      : [];

    function captureInputs() {
      var el;
      if ((el = document.getElementById('mDocName'))) formState.name = el.value;
      if ((el = document.getElementById('mDocTitle'))) formState.title = el.value;
      if ((el = document.getElementById('mDocDept'))) formState.departmentId = Number(el.value) || 0;
      if ((el = document.getElementById('mDocAccount'))) formState.accountName = el.value.trim();
      if ((el = document.getElementById('mDocPassword'))) formState.initialPassword = el.value;
      if ((el = document.getElementById('mDocLoginToggle'))) formState.loginEnabled = el.checked;
      if ((el = document.getElementById('mDocIntro'))) formState.intro = el.value;
      if ((el = document.getElementById('mDocSpec'))) formState.specialty = el.value;
      if ((el = document.getElementById('mDocYears'))) formState.yearsRaw = el.value.trim();
      if ((el = document.getElementById('mDocSort'))) formState.sort = parseInt(el.value, 10) || 0;
      if ((el = document.getElementById('mDocShowExpChk'))) formState.showExperience = el.checked ? 1 : 0;
      if ((el = document.getElementById('mDocReviewChk'))) formState.reviewEnabled = el.checked ? 1 : 0;
      var r;
      if ((r = document.querySelector('input[name="mDocShowBook"]:checked'))) formState.showBookingCount = Number(r.value);
      if ((r = document.querySelector('input[name="mDocShowHome"]:checked'))) formState.showHome = Number(r.value);
      if ((r = document.querySelector('input[name="mDocStatus"]:checked'))) formState.status = Number(r.value);
      if ((r = document.querySelector('input[name="mDocConsult"]:checked'))) formState.consultEnabled = Number(r.value);
    }

    function updateSpecialtySuggestions() {
      var box = document.getElementById('docSpecSuggestBox');
      if (!box) return;
      var specEl = document.getElementById('mDocSpec');
      var txt = specEl ? specEl.value : formState.specialty;
      var suggestions = window.BYKYDirectionEngine.suggestDirectionsFromSpecialtyText(txt, lookup.cat)
        .filter(function (s) { return pickerState.directionIds.indexOf(s.l2Id) === -1; });
      if (!suggestions.length) {
        box.innerHTML = '';
        return;
      }
      box.innerHTML = '<div class="dir-suggest-bar">'
        + '<span>可确认添加为接诊方向：</span>'
        + suggestions.map(function (s) {
          return '<button type="button" class="dir-suggest-chip" data-spec-add="' + esc(s.l2Id) + '">+ ' + esc(s.l2Name) + '</button>';
        }).join('')
        + '</div>';
      box.querySelectorAll('[data-spec-add]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = this.getAttribute('data-spec-add');
          if (pickerState.directionIds.indexOf(id) === -1) {
            pickerState.directionIds.push(id);
            formState.showEmptyDeferPrompt = false;
            window.AppUI.setModalDirty(true);
            if (widgetHandle) widgetHandle.redraw();
            updateSpecialtySuggestions();
            renderDeferPrompt();
          }
        });
      });
    }

    function renderDeferPrompt() {
      var box = document.getElementById('docDeferPromptBox');
      if (!box) return;
      if (!formState.showEmptyDeferPrompt || pickerState.directionIds.length > 0) {
        box.innerHTML = '';
        return;
      }
      box.innerHTML = '<div class="defer-prompt-box">'
        + '<span>尚未选择接诊方向，居民按病症筛选时将无法找到该医生。</span>'
        + '<div style="display:flex;gap:8px;">'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btnPromptPickDir">选择方向</button>'
        + '  <button type="button" class="btn btn-sm btn-outline" id="btnPromptDeferSave">暂不设置，继续保存</button>'
        + '</div>'
        + '</div>';
      document.getElementById('btnPromptPickDir').addEventListener('click', function () {
        pickerState.panelOpen = true;
        formState.showEmptyDeferPrompt = false;
        if (widgetHandle) widgetHandle.redraw();
        renderDeferPrompt();
        var s = document.getElementById('docFormDirSearch');
        if (s) s.focus();
      });
      document.getElementById('btnPromptDeferSave').addEventListener('click', function () {
        formState.directionsDeferState = 'deferred';
        formState.showEmptyDeferPrompt = false;
        submitDoctorForm(true);
      });
    }

    function openResetPasswordSubModal(docObj) {
      var host = document.createElement('div');
      host.className = 'modal-backdrop open';
      host.style.zIndex = '1260';
      var nextPwd = generateStrongPassword();
      var showPlain = false;
      function drawPwdModal() {
        host.innerHTML = '<div class="admin-modal modal-sm" role="dialog" aria-modal="true">'
          + '<div class="modal-header"><h3 class="modal-title">重置医生登录密码</h3><button type="button" class="modal-close-btn" id="subPwdClose">×</button></div>'
          + '<div class="modal-body">'
          + '  <div style="font-size:12px;color:#475569;margin-bottom:10px;">医生账号：<strong>' + esc(docObj.accountName) + '</strong>（不回显历史密码，首次登录须强制改密）</div>'
          + '  <div class="doc-pwd-bar" style="margin-bottom:6px;">'
          + '    <input type="' + (showPlain ? 'text' : 'password') + '" class="form-control rect" id="subNewPwdInp" value="' + esc(nextPwd) + '" autocomplete="new-password" style="flex:1;">'
          + '    <button type="button" class="btn btn-sm btn-outline" id="subPwdVisBtn">' + (showPlain ? '隐藏' : '显示') + '</button>'
          + '    <button type="button" class="btn btn-sm btn-soft-primary" id="subPwdGenBtn">随机生成</button>'
          + '  </div>'
          + '  <div class="field-error-text" id="subPwdErr"></div>'
          + '  <div style="font-size:11.5px;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:7px;padding:6px 8px;margin-top:8px;">待接入账号服务：演示环境仅模拟重置流程，密码绝不写入本地存储、日志或导出快照。</div>'
          + '</div>'
          + '<div class="modal-footer"><button type="button" class="btn btn-outline" id="subPwdCancel">取消</button><button type="button" class="btn btn-primary" id="subPwdConfirm">确认重置</button></div>'
          + '</div>';
        function closeSub() { if (host.parentNode) host.parentNode.removeChild(host); }
        host.querySelector('#subPwdClose').addEventListener('click', closeSub);
        host.querySelector('#subPwdCancel').addEventListener('click', closeSub);
        host.querySelector('#subPwdVisBtn').addEventListener('click', function () {
          nextPwd = host.querySelector('#subNewPwdInp').value;
          showPlain = !showPlain;
          drawPwdModal();
        });
        host.querySelector('#subPwdGenBtn').addEventListener('click', function () {
          nextPwd = generateStrongPassword();
          drawPwdModal();
        });
        host.querySelector('#subPwdConfirm').addEventListener('click', function () {
          var val = host.querySelector('#subNewPwdInp').value;
          var err = validatePasswordStrength(val, docObj.accountName, docObj.name);
          if (err) {
            host.querySelector('#subPwdErr').textContent = err;
            return;
          }
          docObj.mustChangePassword = true;
          docObj.passwordUpdatedAt = window.AppStore.nowStr();
          window.AppStore.save();
          closeSub();
          window.AppUI.toast('已提交密码重置（待接入账号服务，明文密码未本地落盘）', 'success');
        });
      }
      document.body.appendChild(host);
      drawPwdModal();
    }

    function renderFormBody() {
      var curDepts = window.AppStore.getStoreDepartments(formState.storeId, { type: 'clinical', activeOnly: true });
      if (formState.departmentId && !curDepts.some(function (dp) { return dp.id === formState.departmentId; })) {
        formState.departmentId = curDepts[0] ? curDepts[0].id : 0;
      }

      var effectiveAvatarUrl = (formState.avatar && window.AppStore.isSafeImageSrc(formState.avatar))
        ? formState.avatar
        : (formState.avatarPreset === 'male' ? window.AppIcons.doctorAvatars.male
          : (formState.avatarPreset === 'female' ? window.AppIcons.doctorAvatars.female : window.AppIcons.doctorAvatars.neutral));

      var avatarPreview = '<div class="media-thumb-card is-square" style="width:52px;height:52px;border-radius:50%;overflow:hidden;">'
        + '<img src="' + esc(effectiveAvatarUrl) + '" alt="医生头像">'
        + (formState.avatar ? '<button type="button" class="media-thumb-remove" id="btnRmDocAvatar" aria-label="移除自定义头像">×</button>' : '')
        + '</div>';

      var copySiblingHtml = siblingRecords.length ? (
        '<div style="margin-bottom:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;color:#475569;">'
        + '<span>从本人其他门店复制方向：</span>'
        + siblingRecords.map(function (sib) {
          return '<button type="button" class="btn btn-sm btn-outline" data-copy-sib="' + sib.id + '">' + esc(window.AppStore.getStoreName(sib.storeId)) + '（' + sib.directionIds.length + ' 项）</button>';
        }).join('')
        + '</div>'
      ) : '';

      // 跨店同名医生绑定提示（防止同一医师跨门店重复开户）
      var crossStoreMatch = (!isEdit && String(formState.name || '').trim())
        ? (window.AppStore.getState().doctors || []).filter(function (d) {
          return d.name === String(formState.name).trim() && Number(d.storeId) !== Number(formState.storeId) && d.accountName;
        })[0]
        : null;

      function buildTitleComboHtml(query) {
        var q = String(query || '').trim().toLowerCase();
        var exact = false;
        var html = '';
        TITLE_OPTION_GROUPS.forEach(function (g) {
          var hits = g.items.filter(function (it) {
            if (it.label.toLowerCase() === q) exact = true;
            if (!q) return true;
            return (it.label + ' ' + it.py + ' ' + it.note).toLowerCase().indexOf(q) > -1;
          });
          if (!hits.length) return;
          html += '<div class="combo-group-title">' + esc(g.group) + '</div>'
            + hits.map(function (it) {
              var act = it.label === String(formState.title || '').trim();
              return '<button type="button" class="combo-opt-btn' + (act ? ' active' : '') + '" data-title-opt="' + esc(it.label) + '" data-title-lvl="' + esc(it.level) + '">'
                + '<span class="combo-opt-main">' + esc(it.label) + '</span>'
                + '<span class="combo-opt-sub">' + esc(it.note) + '</span>'
                + '</button>';
            }).join('');
        });
        return '<div class="combo-dropdown" id="docTitleDropdown">'
          + '<div class="combo-guide-banner">请按实际职称证书填写；院长、科主任、教授等行政/学术职务与荣誉称号不计入职称级别，手填原文保留且不自动认证。</div>'
          + (html || '<div style="padding:8px;font-size:12px;color:#94A3B8;">无预设匹配项，将按手填原文保存。</div>')
          + ((q && !exact) ? '<button type="button" class="combo-custom-btn" data-title-use-custom="1">使用我填写的职称：「' + esc(String(query || '').trim()) + '」</button>' : '')
          + '</div>';
      }

      // 登录账号与初始密码行（新增：可开关开通登录 + 自动拼音建议 + 随机强密码；编辑：复制/重置密码/停用登录或单独开通登录）
      var accountRowHtml = '';
      if (!isEdit) {
        accountRowHtml = '<div class="form-row inline-2">'
          + '  <div class="form-label-cell">' + (formState.loginEnabled ? '<span class="req-star">*</span>' : '') + '登录账号</div>'
          + '  <div>'
          + '    <div class="doc-account-bar">'
          + '      <input type="text" class="form-control rect" style="flex:1;min-width:110px;" id="mDocAccount" value="' + esc(formState.accountName) + '" placeholder="输入姓名自动建议拼音"' + (!formState.loginEnabled ? ' disabled' : '') + '>'
          + '      <label class="checkbox-label" style="white-space:nowrap;font-size:12px;"><input type="checkbox" id="mDocLoginToggle"' + (formState.loginEnabled ? ' checked' : '') + '><span>开通登录</span></label>'
          + '    </div>'
          + '    <div style="font-size:11px;color:#64748B;margin-top:3px;">待接入账号服务 · ' + (formState.loginEnabled ? '支持手动修正多音字，不覆盖手改账号' : '关闭时仅建医生档案，不开通登录') + '</div>'
          + (crossStoreMatch && !formState.boundPersonId ? '<div style="margin-top:4px;font-size:11.5px;color:#1D4ED8;background:#EEF4FF;padding:4px 8px;border-radius:6px;display:flex;align-items:center;justify-content:space-between;gap:6px;"><span>其他门店已有同名医生（账号 ' + esc(crossStoreMatch.accountName) + '）</span><button type="button" class="link-btn" id="btnBindCrossStoreDoc">绑定已有身份</button></div>' : '')
          + '    <div class="field-error-text" id="errDocAccount"></div>'
          + '  </div>'
          + '  <div class="form-label-cell">' + (formState.loginEnabled ? '<span class="req-star">*</span>' : '') + '初始密码</div>'
          + '  <div>'
          + '    <div class="doc-pwd-bar">'
          + '      <input type="' + (formState.showPasswordPlain ? 'text' : 'password') + '" class="form-control rect" style="flex:1;min-width:100px;" id="mDocPassword" value="' + esc(formState.loginEnabled ? formState.initialPassword : '') + '" placeholder="8位以上含字母数字" autocomplete="new-password"' + (!formState.loginEnabled ? ' disabled' : '') + '>'
          + '      <button type="button" class="btn btn-sm btn-outline" id="btnToggleDocPwdVis"' + (!formState.loginEnabled ? ' disabled' : '') + '>' + (formState.showPasswordPlain ? '隐藏' : '显示') + '</button>'
          + '      <button type="button" class="btn btn-sm btn-soft-primary" id="btnGenDocPwd"' + (!formState.loginEnabled ? ' disabled' : '') + '>随机</button>'
          + '    </div>'
          + '    <div style="font-size:11px;color:#64748B;margin-top:3px;">禁止拼音/弱密码，保存时绝不写入本地缓存与日志</div>'
          + '    <div class="field-error-text" id="errDocPassword"></div>'
          + '  </div>'
          + '</div>';
      } else {
        var hasExistingAcc = Boolean(editingDoc.accountName);
        accountRowHtml = '<div class="form-row">'
          + '  <div class="form-label-cell">独立登录账号</div>'
          + '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:7px 10px;background:#F8FAFD;border:1px solid #E2E8F0;border-radius:8px;">'
          + (hasExistingAcc
            ? '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
              + '<strong style="font-family:Consolas,monospace;font-size:13px;">' + esc(editingDoc.accountName) + '</strong>'
              + (formState.loginEnabled ? '<span class="tag tag-green">已开通（待接入账号服务）</span>' : '<span class="tag tag-gray">登录已停用</span>')
              + '<span style="font-size:11.5px;color:#64748B;">改名不改账号 · 编辑资料无须改密</span>'
              + '</div>'
              + '<div style="display:flex;align-items:center;gap:6px;">'
              + '  <button type="button" class="btn btn-sm btn-outline" id="btnCopyDocAccount">复制账号</button>'
              + '  <button type="button" class="btn btn-sm btn-soft-primary" id="btnResetDocPwd">重置密码</button>'
              + '  <button type="button" class="btn btn-sm ' + (formState.loginEnabled ? 'btn-outline' : 'btn-success') + '" id="btnToggleDocLoginState">' + (formState.loginEnabled ? '停用登录' : '恢复登录') + '</button>'
              + '</div>'
            : '<div style="display:flex;align-items:center;gap:8px;"><span class="tag tag-gray">未开通独立登录</span><span style="font-size:11.5px;color:#64748B;">可按需为该医生单独开通（待接入账号服务）</span></div>'
              + '<button type="button" class="btn btn-sm btn-soft-primary" id="btnOpenLegacyDocLogin">开通登录</button>')
          + '  </div>'
          + '</div>';
      }

      var avatarPresetBarHtml = formState.showAvatarPicker
        ? '<div class="doc-avatar-preset-bar">'
          + '  <button type="button" class="doc-avatar-preset-btn' + (!formState.avatar && formState.avatarPreset === 'male' ? ' active' : '') + '" data-av-preset="male"><img src="' + esc(window.AppIcons.doctorAvatars.male) + '" alt="男医生"><span>男医生默认</span></button>'
          + '  <button type="button" class="doc-avatar-preset-btn' + (!formState.avatar && formState.avatarPreset === 'female' ? ' active' : '') + '" data-av-preset="female"><img src="' + esc(window.AppIcons.doctorAvatars.female) + '" alt="女医生"><span>女医生默认</span></button>'
          + '  <button type="button" class="doc-avatar-preset-btn' + (!formState.avatar && (!formState.avatarPreset || formState.avatarPreset === 'neutral') ? ' active' : '') + '" data-av-preset="neutral"><img src="' + esc(window.AppIcons.doctorAvatars.neutral) + '" alt="中性默认"><span>中性默认</span></button>'
          + '</div>'
        : '';

      var wrap = document.getElementById('docFormInner');
      if (!wrap) return;
      wrap.innerHTML = ''
        // 1. 门店与科室
        + '<div class="form-row' + (multiStore ? ' inline-2' : '') + '">'
        + (multiStore ? (
          '<div class="form-label-cell"><span class="req-star">*</span>所属门店</div>'
          + '<div><select class="form-select rect" style="width:100%;" id="mDocStore"' + (isEdit ? ' disabled' : '') + '>'
          + selectableStores.map(function (s) {
            return '<option value="' + s.id + '"' + (s.id === formState.storeId ? ' selected' : '') + '>' + esc(s.name) + '</option>';
          }).join('')
          + '</select></div>'
        ) : '')
        + '  <div class="form-label-cell"><span class="req-star">*</span>所属科室</div>'
        + '  <div><select class="form-select rect" style="width:100%;" id="mDocDept">'
        + (curDepts.length
          ? curDepts.map(function (dp) { return '<option value="' + dp.id + '"' + (dp.id === formState.departmentId ? ' selected' : '') + '>' + esc(dp.name) + '</option>'; }).join('')
          : '<option value="0">暂无启用接诊科室</option>')
        + '  </select><div class="field-error-text" id="errDocDept"></div></div>'
        + '</div>'

        // 2. 医生姓名（唯一字段）与医生职称（可搜索下拉/手填）
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell"><span class="req-star">*</span>医生姓名</div>'
        + '  <div><input type="text" class="form-control rect" style="width:100%;" id="mDocName" value="' + esc(formState.name) + '" placeholder="请输入医生姓名"><div class="field-error-text" id="errDocName"></div></div>'
        + '  <div class="form-label-cell"><span class="req-star">*</span>医生职称</div>'
        + '  <div>'
        + '    <div class="combo-wrap">'
        + '      <div class="combo-input-box">'
        + '        <input type="text" class="form-control rect" id="mDocTitle" value="' + esc(formState.title) + '" placeholder="请选择或按职称证书填写" autocomplete="off">'
        + '        <button type="button" class="combo-caret-btn" id="btnToggleTitleCombo" aria-label="展开职称选项">▾</button>'
        + '      </div>'
        + (formState.titleComboOpen ? buildTitleComboHtml(formState.title) : '')
        + '    </div>'
        + '    <div class="field-error-text" id="errDocTitle"></div>'
        + '  </div>'
        + '</div>'

        // 3. 登录账号与初始密码（首屏可见，不写入本地存储/日志/快照）
        + accountRowHtml

        // 4. 接诊方向（通栏，首屏可见）
        + '<div class="form-row">'
        + '  <div class="form-label-cell">接诊方向</div>'
        + '  <div>'
        + copySiblingHtml
        + '    <div id="docFormDirWidget"></div>'
        + '  </div>'
        + '</div>'

        // 5. 医龄（年）+ 展示医龄 + 开启就诊评价（首屏可见，无折叠）
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell">医龄（年）</div>'
        + '  <div>'
        + '    <div class="doc-flat-age-wrap">'
        + '      <input type="number" class="form-control rect" style="width:116px;" id="mDocYears" value="' + esc(formState.yearsRaw) + '" min="0" max="80" step="1" placeholder="请输入年数">'
        + '      <label class="checkbox-label" style="white-space:nowrap;"><input type="checkbox" id="mDocShowExpChk"' + (formState.showExperience === 1 ? ' checked' : '') + '><span>展示医龄</span></label>'
        + '    </div>'
        + '    <div class="field-error-text" id="errDocYears"></div>'
        + '  </div>'
        + '  <div class="form-label-cell">就诊评价</div>'
        + '  <div style="display:flex;align-items:center;gap:10px;padding-top:5px;">'
        + '    <label class="switch"><input type="checkbox" id="mDocReviewChk"' + (formState.reviewEnabled === 1 ? ' checked' : '') + '><span class="switch-slider"></span></label>'
        + '    <span style="font-size:12.5px;color:#334155;">开启就诊评价</span>'
        + '  </div>'
        + '</div>'

        // 6. 头像（支持真实上传优先 + 男/女/中性同风格原创默认图）
        + '<div class="form-row">'
        + '  <div class="form-label-cell">医生头像</div>'
        + '  <div>'
        + '    <div class="media-thumb-list">'
        + avatarPreview
        + '      <label class="btn btn-sm btn-outline" style="cursor:pointer;">上传头像<input type="file" id="mDocAvatarFile" accept="image/*" hidden></label>'
        + '      <button type="button" class="btn btn-sm btn-outline" id="btnPickDocAvatar">' + (formState.showAvatarPicker ? '收起默认图' : '选择默认图（男/女/中性）') + '</button>'
        + '    </div>'
        + avatarPresetBarHtml
        + '  </div>'
        + '</div>'

        // 7. 医生简介
        + '<div class="form-row">'
        + '  <div class="form-label-cell">医生简介</div>'
        + '  <div><textarea class="form-textarea" id="mDocIntro" rows="2" placeholder="填写执业背景、门诊风格等差异化资料">' + esc(formState.intro) + '</textarea></div>'
        + '</div>'

        // 8. 医生擅长
        + '<div class="form-row">'
        + '  <div class="form-label-cell">医生擅长</div>'
        + '  <div>'
        + '    <textarea class="form-textarea" id="mDocSpec" rows="2" placeholder="选填，无需重复填写上方已选接诊方向">' + esc(formState.specialty) + '</textarea>'
        + '    <div id="docSpecSuggestBox"></div>'
        + '  </div>'
        + '</div>'

        // 9. 机构首页推荐 + 预约次数显示
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell">机构首页推荐</div>'
        + '  <div class="radio-group"><label class="radio-label"><input type="radio" name="mDocShowHome" value="1"' + (formState.showHome === 1 ? ' checked' : '') + '><span>是</span></label><label class="radio-label"><input type="radio" name="mDocShowHome" value="0"' + (formState.showHome === 0 ? ' checked' : '') + '><span>否</span></label></div>'
        + '  <div class="form-label-cell">预约次数显示</div>'
        + '  <div class="radio-group"><label class="radio-label"><input type="radio" name="mDocShowBook" value="1"' + (formState.showBookingCount === 1 ? ' checked' : '') + '><span>显示</span></label><label class="radio-label"><input type="radio" name="mDocShowBook" value="0"' + (formState.showBookingCount === 0 ? ' checked' : '') + '><span>不显示</span></label></div>'
        + '</div>'

        // 10. 在线咨询 + 状态 + 排序
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell">在线咨询</div>'
        + '  <div class="radio-group"><label class="radio-label"><input type="radio" name="mDocConsult" value="1"' + (formState.consultEnabled === 1 ? ' checked' : '') + '><span>开启</span></label><label class="radio-label"><input type="radio" name="mDocConsult" value="0"' + (formState.consultEnabled === 0 ? ' checked' : '') + '><span>关闭</span></label></div>'
        + '  <div class="form-label-cell">状态</div>'
        + '  <div class="radio-group"><label class="radio-label"><input type="radio" name="mDocStatus" value="1"' + (formState.status === 1 ? ' checked' : '') + '><span>启用</span></label><label class="radio-label"><input type="radio" name="mDocStatus" value="0"' + (formState.status === 0 ? ' checked' : '') + '><span>停用</span></label></div>'
        + '</div>'
        + '<div class="form-row" style="margin-bottom:4px;">'
        + '  <div class="form-label-cell">排序</div>'
        + '  <div><input type="number" class="form-control rect" style="width:120px;" id="mDocSort" value="' + esc(formState.sort) + '" min="0" max="9999"></div>'
        + '</div>'
        + '<div id="docDeferPromptBox"></div>';

      widgetHandle = mountDirectionPickerWidget(document.getElementById('docFormDirWidget'), pickerState, function () {
        if (pickerState.directionIds.length) formState.showEmptyDeferPrompt = false;
        updateSpecialtySuggestions();
        renderDeferPrompt();
      });
      updateSpecialtySuggestions();
      renderDeferPrompt();

      // 姓名输入 -> 新增且未手改账号时自动建议拼音登录账号
      var nameEl = document.getElementById('mDocName');
      if (nameEl && !isEdit) {
        nameEl.addEventListener('input', function () {
          formState.name = this.value;
          if (!formState.accountManualEdited && formState.loginEnabled) {
            formState.accountName = suggestUniqueDoctorAccount(this.value, null);
            var accEl = document.getElementById('mDocAccount');
            if (accEl) accEl.value = formState.accountName;
          }
        });
      }
      var accInput = document.getElementById('mDocAccount');
      if (accInput && !isEdit) {
        accInput.addEventListener('input', function () {
          formState.accountName = this.value.trim();
          formState.accountManualEdited = true;
        });
      }
      var loginToggle = document.getElementById('mDocLoginToggle');
      if (loginToggle && !isEdit) {
        loginToggle.addEventListener('change', function () {
          captureInputs();
          formState.loginEnabled = this.checked;
          if (formState.loginEnabled) {
            if (!formState.accountName && formState.name) {
              formState.accountName = suggestUniqueDoctorAccount(formState.name, null);
            }
            if (!formState.initialPassword) formState.initialPassword = generateStrongPassword();
          }
          renderFormBody();
        });
      }
      var pwdVisBtn = document.getElementById('btnToggleDocPwdVis');
      if (pwdVisBtn) {
        pwdVisBtn.addEventListener('click', function () {
          captureInputs();
          formState.showPasswordPlain = !formState.showPasswordPlain;
          renderFormBody();
        });
      }
      var pwdGenBtn = document.getElementById('btnGenDocPwd');
      if (pwdGenBtn) {
        pwdGenBtn.addEventListener('click', function () {
          captureInputs();
          formState.initialPassword = generateStrongPassword();
          renderFormBody();
        });
      }
      var bindCrossBtn = document.getElementById('btnBindCrossStoreDoc');
      if (bindCrossBtn && crossStoreMatch) {
        bindCrossBtn.addEventListener('click', function () {
          captureInputs();
          formState.boundPersonId = crossStoreMatch.personId;
          formState.accountName = crossStoreMatch.accountName;
          formState.accountManualEdited = true;
          formState.loginEnabled = true;
          window.AppUI.toast('已绑定跨店已有医师身份，不会重复开户', 'info');
          renderFormBody();
        });
      }

      // 编辑态账号操作：复制账号 / 重置密码 / 停用恢复登录 / 单独开通登录
      var copyAccBtn = document.getElementById('btnCopyDocAccount');
      if (copyAccBtn && isEdit) {
        copyAccBtn.addEventListener('click', function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(editingDoc.accountName).then(function () {
              window.AppUI.toast('已复制登录账号：' + editingDoc.accountName, 'success');
            }, function () {
              window.AppUI.toast('登录账号：' + editingDoc.accountName, 'info');
            });
          } else {
            window.AppUI.toast('登录账号：' + editingDoc.accountName, 'info');
          }
        });
      }
      var resetPwdBtn = document.getElementById('btnResetDocPwd');
      if (resetPwdBtn && isEdit) {
        resetPwdBtn.addEventListener('click', function () { openResetPasswordSubModal(editingDoc); });
      }
      var toggleLoginStateBtn = document.getElementById('btnToggleDocLoginState');
      if (toggleLoginStateBtn && isEdit) {
        toggleLoginStateBtn.addEventListener('click', function () {
          captureInputs();
          formState.loginEnabled = !formState.loginEnabled;
          window.AppUI.setModalDirty(true);
          window.AppUI.toast(formState.loginEnabled ? '保存后将恢复该医生登录权限' : '保存后将停用该医生登录权限（停用后不可访问受限数据）', 'info');
          renderFormBody();
        });
      }
      var openLegacyBtn = document.getElementById('btnOpenLegacyDocLogin');
      if (openLegacyBtn && isEdit) {
        openLegacyBtn.addEventListener('click', function () {
          captureInputs();
          editingDoc.accountName = suggestUniqueDoctorAccount(editingDoc.name, editingDoc.id);
          formState.accountName = editingDoc.accountName;
          formState.loginEnabled = true;
          editingDoc.loginEnabled = true;
          editingDoc.loginAccountStatus = 'pending_service';
          editingDoc.mustChangePassword = true;
          window.AppStore.save();
          openResetPasswordSubModal(editingDoc);
          renderFormBody();
        });
      }

      // 职称下拉组合框事件
      var titleInp = document.getElementById('mDocTitle');
      var toggleTitleBtn = document.getElementById('btnToggleTitleCombo');
      if (toggleTitleBtn) {
        toggleTitleBtn.addEventListener('click', function () {
          captureInputs();
          formState.titleComboOpen = !formState.titleComboOpen;
          renderFormBody();
          var ti = document.getElementById('mDocTitle');
          if (ti && formState.titleComboOpen) ti.focus();
        });
      }
      if (titleInp) {
        titleInp.addEventListener('focus', function () {
          if (!formState.titleComboOpen) {
            captureInputs();
            formState.titleComboOpen = true;
            renderFormBody();
            var ti = document.getElementById('mDocTitle');
            if (ti) {
              ti.focus();
              var len = ti.value.length;
              try { ti.setSelectionRange(len, len); } catch (e) { /* ignore */ }
            }
          }
        });
        titleInp.addEventListener('input', function () {
          formState.title = this.value;
          var hit = findTitleOption(this.value);
          formState.titleLevel = hit ? hit.level : 'custom_unverified';
          formState.titleComboOpen = true;
          var pos = typeof this.selectionStart === 'number' ? this.selectionStart : this.value.length;
          renderFormBody();
          var ti = document.getElementById('mDocTitle');
          if (ti) {
            ti.focus();
            try { ti.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
          }
        });
      }
      wrap.querySelectorAll('[data-title-opt]').forEach(function (btn) {
        btn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          captureInputs();
          formState.title = this.getAttribute('data-title-opt');
          formState.titleLevel = this.getAttribute('data-title-lvl') || '';
          formState.titleComboOpen = false;
          window.AppUI.setModalDirty(true);
          renderFormBody();
        });
      });
      var titleCustomBtn = wrap.querySelector('[data-title-use-custom]');
      if (titleCustomBtn) {
        titleCustomBtn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          captureInputs();
          formState.title = String(formState.title || '').trim();
          formState.titleLevel = 'custom_unverified';
          formState.titleComboOpen = false;
          window.AppUI.setModalDirty(true);
          renderFormBody();
        });
      }

      var storeEl = document.getElementById('mDocStore');
      if (storeEl) {
        storeEl.addEventListener('change', function () {
          captureInputs();
          formState.storeId = Number(this.value);
          formState.departmentId = 0;
          renderFormBody();
        });
      }
      var specEl = document.getElementById('mDocSpec');
      if (specEl) {
        specEl.addEventListener('input', updateSpecialtySuggestions);
      }
      var rmAv = document.getElementById('btnRmDocAvatar');
      if (rmAv) {
        rmAv.addEventListener('click', function () {
          captureInputs();
          formState.avatar = '';
          window.AppUI.setModalDirty(true);
          renderFormBody();
        });
      }
      var avFile = document.getElementById('mDocAvatarFile');
      if (avFile) {
        avFile.addEventListener('change', function () {
          var f = this.files && this.files[0];
          if (!f) return;
          var rd = new FileReader();
          rd.onload = function () {
            if (window.AppStore.isSafeImageSrc(rd.result)) {
              captureInputs();
              formState.avatar = rd.result;
              formState.showAvatarPicker = false;
              window.AppUI.setModalDirty(true);
              renderFormBody();
            }
          };
          rd.readAsDataURL(f);
        });
      }
      var pickAv = document.getElementById('btnPickDocAvatar');
      if (pickAv) {
        pickAv.addEventListener('click', function () {
          captureInputs();
          formState.showAvatarPicker = !formState.showAvatarPicker;
          renderFormBody();
        });
      }
      wrap.querySelectorAll('[data-av-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          captureInputs();
          formState.avatarPreset = this.getAttribute('data-av-preset');
          formState.avatar = '';
          window.AppUI.setModalDirty(true);
          renderFormBody();
        });
      });
      wrap.querySelectorAll('[data-copy-sib]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = Number(this.getAttribute('data-copy-sib'));
          var sib = window.AppStore.getDoctor(sid);
          if (!sib) return;
          if (!window.confirm('确认将「' + window.AppStore.getStoreName(sib.storeId) + '」的 ' + sib.directionIds.length + ' 项接诊方向复制到当前门店？复制后各门店独立生效。')) return;
          sib.directionIds.forEach(function (did) {
            if (pickerState.directionIds.indexOf(did) === -1) pickerState.directionIds.push(did);
          });
          window.AppUI.setModalDirty(true);
          if (widgetHandle) widgetHandle.redraw();
          updateSpecialtySuggestions();
        });
      });
    }

    function submitDoctorForm(skipDeferPrompt) {
      captureInputs();
      var nameTrim = String(formState.name || '').trim();
      var titleTrim = String(formState.title || '').trim();
      var hasErr = false;

      var nameEl = document.getElementById('mDocName');
      var errName = document.getElementById('errDocName');
      if (!nameTrim) {
        if (errName) errName.textContent = '请输入医生姓名';
        if (nameEl) nameEl.classList.add('is-error');
        hasErr = true;
      } else {
        if (errName) errName.textContent = '';
        if (nameEl) nameEl.classList.remove('is-error');
      }

      var titleEl = document.getElementById('mDocTitle');
      var errTitle = document.getElementById('errDocTitle');
      if (!titleTrim) {
        if (errTitle) errTitle.textContent = '请输入医生职称';
        if (titleEl) titleEl.classList.add('is-error');
        hasErr = true;
      } else {
        if (errTitle) errTitle.textContent = '';
        if (titleEl) titleEl.classList.remove('is-error');
      }

      var deptObj = window.AppStore.getDepartment(formState.departmentId);
      var errDept = document.getElementById('errDocDept');
      if (!deptObj || deptObj.storeId !== formState.storeId || deptObj.type !== 'clinical' || deptObj.status !== 1) {
        if (errDept) errDept.textContent = '请选择当前门店下启用中的接诊科室';
        hasErr = true;
      } else if (errDept) {
        errDept.textContent = '';
      }

      var yearsEl = document.getElementById('mDocYears');
      var errYears = document.getElementById('errDocYears');
      var parsedYears = 0;
      if (formState.yearsRaw !== '') {
        if (!/^\d+$/.test(formState.yearsRaw) || Number(formState.yearsRaw) > 80) {
          if (errYears) errYears.textContent = '医龄请输入 0 至 80 的整数，未填写可留空';
          if (yearsEl) yearsEl.classList.add('is-error');
          hasErr = true;
        } else {
          parsedYears = Number(formState.yearsRaw);
          if (errYears) errYears.textContent = '';
          if (yearsEl) yearsEl.classList.remove('is-error');
        }
      } else {
        if (errYears) errYears.textContent = '';
        if (yearsEl) yearsEl.classList.remove('is-error');
      }

      if (!isEdit && formState.loginEnabled) {
        if (!formState.accountName && nameTrim) {
          formState.accountName = suggestUniqueDoctorAccount(nameTrim, null);
        }
        var accTrim = String(formState.accountName || '').trim();
        var accEl = document.getElementById('mDocAccount');
        var errAcc = document.getElementById('errDocAccount');
        var dupAcc = (window.AppStore.getState().doctors || []).some(function (d) {
          if (formState.boundPersonId && d.personId === formState.boundPersonId) return false;
          return d.accountName && String(d.accountName).toLowerCase() === accTrim.toLowerCase();
        });
        if (!accTrim || !/^[a-zA-Z0-9_.-]{3,32}$/.test(accTrim)) {
          if (errAcc) errAcc.textContent = '请输入 3 至 32 位字母/数字/下划线登录账号';
          if (accEl) accEl.classList.add('is-error');
          hasErr = true;
        } else if (dupAcc) {
          if (errAcc) errAcc.textContent = '该登录账号已被其他医生占用，请修改或绑定已有跨店身份';
          if (accEl) accEl.classList.add('is-error');
          hasErr = true;
        } else {
          if (errAcc) errAcc.textContent = '';
          if (accEl) accEl.classList.remove('is-error');
        }

        var pwdEl = document.getElementById('mDocPassword');
        var errPwd = document.getElementById('errDocPassword');
        var pwdErr = validatePasswordStrength(formState.initialPassword, accTrim, nameTrim);
        if (pwdErr) {
          if (errPwd) errPwd.textContent = pwdErr;
          if (pwdEl) pwdEl.classList.add('is-error');
          hasErr = true;
        } else {
          if (errPwd) errPwd.textContent = '';
          if (pwdEl) pwdEl.classList.remove('is-error');
        }
      }

      if (hasErr) return;

      // 首次保存未选方向时，原位提供“选择方向 / 暂不设置”，选过暂不设置后不再打断
      if (!skipDeferPrompt && !pickerState.directionIds.length && formState.directionsDeferState === 'unset') {
        formState.showEmptyDeferPrompt = true;
        renderDeferPrompt();
        return;
      }

      var st = window.AppStore.getState();
      var now = window.AppStore.nowStr();
      var cleanDirs = pickerState.directionIds.slice();
      var nextDeferState = cleanDirs.length ? 'configured' : (formState.directionsDeferState === 'deferred' ? 'deferred' : 'unset');
      var matchedTitleObj = findTitleOption(titleTrim);
      var finalTitleLevel = matchedTitleObj ? matchedTitleObj.level : 'custom_unverified';
      var resolvedAvatar = (formState.avatar && window.AppStore.isSafeImageSrc(formState.avatar)) ? formState.avatar : '';

      if (isEdit) {
        var prevSnap = JSON.parse(JSON.stringify(editingDoc));
        editingDoc.name = nameTrim;
        editingDoc.title = titleTrim;
        editingDoc.titleLevel = finalTitleLevel;
        editingDoc.departmentId = deptObj.id;
        editingDoc.dept = deptObj.name;
        editingDoc.avatar = resolvedAvatar;
        editingDoc.avatarPreset = formState.avatarPreset || 'neutral';
        editingDoc.directionIds = cleanDirs;
        editingDoc.directionStatus = 'approved';
        editingDoc.directionsDeferState = nextDeferState;
        editingDoc.intro = String(formState.intro || '').trim();
        editingDoc.specialty = String(formState.specialty || '').trim();
        editingDoc.yearsOfExperience = parsedYears;
        editingDoc.showExperience = formState.showExperience;
        editingDoc.showBookingCount = formState.showBookingCount;
        editingDoc.showHome = formState.showHome;
        editingDoc.sort = formState.sort;
        editingDoc.status = formState.status;
        editingDoc.active = formState.status === 1;
        editingDoc.reviewEnabled = formState.reviewEnabled;
        editingDoc.consultEnabled = formState.consultEnabled;
        editingDoc.loginEnabled = Boolean(formState.loginEnabled && editingDoc.accountName);
        editingDoc.loginAccountStatus = editingDoc.accountName ? (editingDoc.loginEnabled ? 'pending_service' : 'disabled') : 'unopened';
        editingDoc.updatedAt = now;

        var sr1 = window.AppStore.save();
        if (!sr1.ok) {
          Object.assign(editingDoc, prevSnap);
          window.AppUI.toast(sr1.error || '保存失败，请重试', 'error');
          return;
        }
      } else {
        var newId = window.AppStore.allocId('doctor');
        var finalAccount = formState.loginEnabled ? String(formState.accountName || '').trim() : '';
        var newDoc = {
          id: newId,
          personId: formState.boundPersonId || ('per_' + newId),
          name: nameTrim,
          title: titleTrim,
          titleLevel: finalTitleLevel,
          dept: deptObj.name,
          departmentId: deptObj.id,
          extraDepartmentIds: [],
          storeId: formState.storeId,
          storeName: window.AppStore.getStoreName(formState.storeId),
          directionIds: cleanDirs,
          directionStatus: 'approved',
          directionsDeferState: nextDeferState,
          intro: String(formState.intro || '').trim(),
          specialty: String(formState.specialty || '').trim(),
          avatar: resolvedAvatar,
          avatarPreset: formState.avatarPreset || 'neutral',
          yearsOfExperience: parsedYears,
          showExperience: formState.showExperience,
          showBookingCount: formState.showBookingCount,
          showHome: formState.showHome,
          sort: formState.sort,
          status: formState.status,
          active: formState.status === 1,
          reviewEnabled: formState.reviewEnabled,
          consultEnabled: formState.consultEnabled,
          posterImage: '',
          bgImage: '',
          accountName: finalAccount,
          loginEnabled: Boolean(formState.loginEnabled && finalAccount),
          loginAccountStatus: formState.loginEnabled ? 'pending_service' : 'unopened',
          mustChangePassword: true,
          passwordUpdatedAt: formState.loginEnabled ? now : '',
          unfinishedAppointments: 0,
          scheduleSlots: [],
          hasSlots: false,
          updatedAt: now
        };
        st.doctors.push(newDoc);
        var sr2 = window.AppStore.save();
        if (!sr2.ok) {
          st.doctors.pop();
          window.AppUI.toast(sr2.error || '保存失败，请重试', 'error');
          return;
        }
      }

      // 彻底清除内存中的明文初始密码引用
      formState.initialPassword = '';
      window.AppUI.closeModal(true);
      window.AppUI.toast(isEdit ? '医生资料已保存' : (formState.loginEnabled ? '医生已添加（登录账号待接入账号服务）' : '医生资料已添加（未开通登录）'), 'success');
      render();
    }

    window.AppUI.openModal({
      title: isEdit ? '编辑医生' : '添加医生',
      size: 'lg',
      body: '<div id="docFormInner"></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btnSaveDocForm">保存</button>'
    });
    renderFormBody();

    document.getElementById('btnSaveDocForm').addEventListener('click', function () {
      submitDoctorForm(false);
    });
  }

  function bindListEvents(canEdit) {
    var root = document.getElementById('pageViewport');
    root.querySelectorAll('[data-doc-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewState.statusTab = this.getAttribute('data-doc-tab');
        render();
      });
    });

    var storeSel = document.getElementById('docStoreFilter');
    if (storeSel) {
      storeSel.addEventListener('change', function () {
        viewState.storeFilter = this.value;
        viewState.deptFilter = 'all';
        render();
      });
    }

    var deptSel = document.getElementById('docDeptFilter');
    if (deptSel) {
      deptSel.addEventListener('change', function () {
        viewState.deptFilter = this.value;
        render();
      });
    }

    var searchEl = document.getElementById('docSearchInput');
    if (searchEl) {
      window.AppUI.bindSearchInput(searchEl, function (val) {
        viewState.keyword = val;
        render();
      });
    }

    if (!canEdit) return;

    var addBtn = document.getElementById('btnAddDoctor');
    if (addBtn) addBtn.addEventListener('click', function () { openDoctorFormModal(null); });

    root.querySelectorAll('[data-quick-dir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openQuickDirectionModal(Number(this.getAttribute('data-quick-dir')));
      });
    });

    root.querySelectorAll('[data-edit-doc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var doc = window.AppStore.getDoctor(Number(this.getAttribute('data-edit-doc')));
        if (doc) openDoctorFormModal(doc);
      });
    });

    root.querySelectorAll('[data-toggle-doc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var doc = window.AppStore.getDoctor(Number(this.getAttribute('data-toggle-doc')));
        if (!doc) return;
        var prevStatus = doc.status;
        if (doc.status === 1) {
          var warn = doc.unfinishedAppointments > 0
            ? ('该医生当前有 ' + doc.unfinishedAppointments + ' 笔未完成预约，停用后将退出门店接诊方向统计，已有预约不受影响。确认停用？')
            : ('停用后该医生将退出门店接诊方向统计与新号源开放。确认停用「' + doc.name + '」？');
          if (!window.confirm(warn)) return;
          doc.status = 0;
          doc.active = false;
        } else {
          doc.status = 1;
          doc.active = true;
        }
        doc.updatedAt = window.AppStore.nowStr();
        var sr = window.AppStore.save();
        if (!sr.ok) {
          doc.status = prevStatus;
          doc.active = prevStatus === 1;
          window.AppUI.toast(sr.error || '保存失败，请重试', 'error');
          return;
        }
        window.AppUI.toast(doc.status === 1 ? '医生已启用' : '医生已停用', 'success');
        render();
      });
    });
  }

  return {
    render: function (opts) {
      if (opts && typeof opts === 'object') {
        if (opts.storeId && window.AppStore.isStoreAuthorized(opts.storeId)) {
          viewState.storeFilter = String(opts.storeId);
        }
        if (opts.deptId) {
          viewState.deptFilter = String(opts.deptId);
        } else if (opts.storeId) {
          viewState.deptFilter = 'all';
        }
        if (opts.statusTab) {
          viewState.statusTab = opts.statusTab;
        }
      }
      render();
      if (opts && opts.openAddModal && window.AppStore.canEdit()) {
        openDoctorFormModal(null, { storeId: opts.storeId, deptId: opts.deptId });
      }
    }
  };
})();
