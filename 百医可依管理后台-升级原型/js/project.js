/* =========================================================
   项目预约模块（项目分类 / 项目管理 / 排班管理 / 生效排班）
   对齐新版居民端 11 项统一平台分类，清除理疗专区与无依据推荐字段
   严格多门店权限隔离、整数/金额校验、单计算源拆分、重叠冲突与已约保护
   ========================================================= */
window.ProjectModule = (function () {
  var ui = {
    catViewTab: 'platform', // platform | internal
    catStatus: 'all',
    catSearch: '',
    catSelected: [],

    tplStatus: 'all',
    tplStoreId: 'all',
    tplCatId: 'all',
    tplSearch: '',
    tplSelected: [],

    schStatus: 'all',
    schStoreId: 'all',
    schSearch: '',
    schSelected: [],

    effStatus: 'all',
    effStoreId: 'all',
    effProjectId: 'all',
    effDateMode: 'all', // all | today | tomorrow | day2 | week | custom
    effCustomDate: '',
    effSearch: '',
    effSelected: [],
    effShowCalendar: true
  };

  var WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function esc(str) {
    return window.AppUI ? window.AppUI.esc(str) : String(str == null ? '' : str);
  }

  function persist() {
    var res = window.AppStore.save();
    if (!res.ok) {
      window.AppUI.toast(res.error || '保存失败，请重试', 'error');
      return false;
    }
    return true;
  }

  function parseStrictInt(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!/^\d+$/.test(s)) return null;
    return parseInt(s, 10);
  }

  function parseOptionalPrice(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (s === '') return { ok: true, empty: true, value: null };
    if (!/^\d+(\.\d{1,2})?$/.test(s)) {
      return { ok: false, error: '价格格式无效，请输入非负数字（最多两位小数）' };
    }
    var num = Number(s);
    if (!isFinite(num) || num < 0 || num > 999999.99) {
      return { ok: false, error: '价格超出有效范围' };
    }
    return { ok: true, empty: false, value: Math.round(num * 100) / 100 };
  }

  function timeToMin(t) {
    if (!t || typeof t !== 'string' || !/^\d{2}:\d{2}$/.test(t.trim())) return -1;
    var p = t.trim().split(':').map(Number);
    if (p[0] < 0 || p[0] > 23 || p[1] < 0 || p[1] > 59) return -1;
    return p[0] * 60 + p[1];
  }

  function minToTime(m) {
    var h = Math.floor(m / 60);
    var mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  }

  // 唯一拆分计算源：预览与保存共用同一函数，绝不残留旧值
  function evaluateScheduleSplit(params) {
    var s = timeToMin(params.startTime);
    var e = timeToMin(params.endTime);
    if (s < 0 || e < 0 || e <= s) {
      return { valid: false, error: '结束时间必须晚于开始时间', slots: [], totalMinutes: 0, slotCount: null, slotDuration: null, suggestEnd: null };
    }
    var total = e - s;
    if (params.inputMode === 'duration') {
      var dur = parseStrictInt(params.slotDurationRaw);
      if (dur === null || dur < 3 || dur > 360) {
        return { valid: false, error: '每次服务时长须为 3 至 360 的整数分钟', slots: [], totalMinutes: total, slotCount: null, slotDuration: null, suggestEnd: null };
      }
      if (total % dur !== 0) {
        var suggestCnt = Math.max(1, Math.round(total / dur));
        var sugEndMin = s + suggestCnt * dur;
        // 若超过当日 23:59 (1439)，尝试向下取整段数
        if (sugEndMin > 23 * 60 + 59) {
          suggestCnt = Math.floor((23 * 60 + 59 - s) / dur);
          sugEndMin = suggestCnt >= 1 ? (s + suggestCnt * dur) : -1;
        }
        return {
          valid: false,
          error: '总时长 ' + total + ' 分钟无法按 ' + dur + ' 分钟均分',
          slots: [],
          totalMinutes: total,
          slotCount: null,
          slotDuration: dur,
          suggestEnd: (sugEndMin > s && sugEndMin <= 23 * 60 + 59) ? { time: minToTime(sugEndMin), count: suggestCnt } : null
        };
      }
      var count = total / dur;
      if (count > 100) {
        return { valid: false, error: '单次拆分时段数量不能超过 100 段', slots: [], totalMinutes: total, slotCount: null, slotDuration: dur, suggestEnd: null };
      }
      var slots = [];
      for (var i = 0; i < count; i++) {
        slots.push({
          index: i + 1,
          start: minToTime(s + i * dur),
          end: minToTime(s + (i + 1) * dur),
          range: minToTime(s + i * dur) + '-' + minToTime(s + (i + 1) * dur),
          duration: dur
        });
      }
      return { valid: true, error: '', slots: slots, totalMinutes: total, slotCount: count, slotDuration: dur, suggestEnd: null };
    }

    // 直接填排班数量模式
    var cnt = parseStrictInt(params.slotCountRaw);
    if (cnt === null || cnt < 1 || cnt > 100) {
      return { valid: false, error: '排班数量须为 1 至 100 的整数', slots: [], totalMinutes: total, slotCount: null, slotDuration: null, suggestEnd: null };
    }
    if (total % cnt !== 0) {
      return { valid: false, error: '总时长 ' + total + ' 分钟无法被 ' + cnt + ' 段均分', slots: [], totalMinutes: total, slotCount: cnt, slotDuration: null, suggestEnd: null };
    }
    var d2 = total / cnt;
    if (d2 < 3 || d2 > 360) {
      return { valid: false, error: '每段时长须在 3 至 360 分钟之间（当前 ' + d2 + ' 分钟）', slots: [], totalMinutes: total, slotCount: cnt, slotDuration: d2, suggestEnd: null };
    }
    var slots2 = [];
    for (var j = 0; j < cnt; j++) {
      slots2.push({
        index: j + 1,
        start: minToTime(s + j * d2),
        end: minToTime(s + (j + 1) * d2),
        range: minToTime(s + j * d2) + '-' + minToTime(s + (j + 1) * d2),
        duration: d2
      });
    }
    return { valid: true, error: '', slots: slots2, totalMinutes: total, slotCount: cnt, slotDuration: d2, suggestEnd: null };
  }

  function rangesOverlap(r1, r2) {
    var p1 = String(r1 || '').split('-');
    var p2 = String(r2 || '').split('-');
    if (p1.length !== 2 || p2.length !== 2) return false;
    var s1 = timeToMin(p1[0]), e1 = timeToMin(p1[1]);
    var s2 = timeToMin(p2[0]), e2 = timeToMin(p2[1]);
    if (s1 < 0 || e1 < 0 || s2 < 0 || e2 < 0) return false;
    return s1 < e2 && s2 < e1;
  }

  function renderSubNav(activeRoute) {
    var items = [
      { id: 'project_category', name: '项目分类' },
      { id: 'project_template', name: '项目管理' },
      { id: 'project_schedule', name: '排班管理' },
      { id: 'project_effective', name: '生效排班' }
    ];
    return '<div class="project-flow-bar">'
      + items.map(function (s) {
        return '<button type="button" class="flow-step-chip' + (activeRoute === s.id ? ' active' : '') + '" data-jump-route="' + s.id + '">' + s.name + '</button>';
      }).join('')
      + '</div>';
  }

  function bindSubNav() {
    document.querySelectorAll('[data-jump-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.AppShell.navigate(this.getAttribute('data-jump-route'));
      });
    });
  }

  function tableCountText(len) {
    return len === 0 ? '暂无记录' : ('共 ' + len + ' 条记录');
  }

  // =========================================================================
  // 1. 项目分类（平台统一项目分类只读目录 + 机构内部分组树）
  // =========================================================================
  function renderCategory() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var allowedStores = window.AppStore.getAuthorizedStoreIds();

    var platformHtml = '';
    if (ui.catViewTab === 'platform') {
      var cats = window.AppStore.PLATFORM_PROJECT_CATEGORIES.filter(function (c) {
        if (ui.catSearch && c.name.toLowerCase().indexOf(ui.catSearch.toLowerCase()) === -1 && c.id.toLowerCase().indexOf(ui.catSearch.toLowerCase()) === -1) return false;
        return true;
      });
      var pRows = cats.length ? cats.map(function (c) {
        var projCount = st.projectTemplates.filter(function (p) {
          return p.platformCategoryId === c.id && (p.storeIds || []).some(function (sid) { return allowedStores.indexOf(Number(sid)) > -1; });
        }).length;
        return '<tr>'
          + '<td class="col-center">' + c.sort + '</td>'
          + '<td><strong>' + esc(c.name) + '</strong></td>'
          + '<td>' + (c.qualification === 'medical' ? '<span class="tag tag-blue">仅医疗资质门店</span>' : '<span class="tag tag-green">医疗与非医疗门店通用</span>') + '</td>'
          + '<td class="col-center">' + projCount + '</td>'
          + '<td class="col-center"><span class="tag tag-green">启用</span></td>'
          + '</tr>';
      }).join('') : '<tr><td colspan="5" class="empty-cell">暂无匹配的平台项目分类</td></tr>';

      platformHtml = ''
        + '<div class="table-toolbar">'
        + '  <div class="toolbar-left"><span style="font-size:12.5px;color:#475569;">平台统一目录由平台维护，机构新增项目时按门店资质从中选择。</span></div>'
        + '  <div class="toolbar-right"><input type="text" class="form-control" id="catSearchInput" value="' + esc(ui.catSearch) + '" placeholder="搜索分类名称" style="width:200px;"></div>'
        + '</div>'
        + '<div class="table-scroll-wrap"><table class="admin-table">'
        + '  <thead><tr><th class="col-center" style="width:68px;">排序</th><th>分类名称</th><th>适用门店资质</th><th class="col-center">已关联项目</th><th class="col-center">状态</th></tr></thead>'
        + '  <tbody>' + pRows + '</tbody></table></div>'
        + '<div class="table-footer"><span>' + tableCountText(cats.length) + '</span></div>';
    } else {
      // 机构内部分组（按授权门店过滤 + 父子层级树形展示）
      var scopedGroups = (st.internalGroups || []).filter(function (g) {
        if (!(g.storeIds || []).some(function (sid) { return allowedStores.indexOf(Number(sid)) > -1; })) return false;
        if (ui.catStatus === '1' && g.status !== 1) return false;
        if (ui.catStatus === '0' && g.status !== 0) return false;
        if (ui.catSearch) {
          var kw = ui.catSearch.toLowerCase();
          if (g.name.toLowerCase().indexOf(kw) === -1 && window.AppStore.getStoreNames(g.storeIds).toLowerCase().indexOf(kw) === -1) return false;
        }
        return true;
      });
      var visibleIds = scopedGroups.map(function (g) { return g.id; });
      ui.catSelected = ui.catSelected.filter(function (id) { return visibleIds.indexOf(id) > -1; });

      // 构造树顺序（父在前，子紧随其后）
      var ordered = [];
      var roots = scopedGroups.filter(function (g) { return !g.parentId || visibleIds.indexOf(g.parentId) === -1; }).sort(function (a, b) { return b.sort - a.sort; });
      roots.forEach(function (r) {
        ordered.push({ item: r, depth: 0 });
        scopedGroups.filter(function (ch) { return ch.parentId === r.id; }).sort(function (a, b) { return b.sort - a.sort; }).forEach(function (ch) {
          ordered.push({ item: ch, depth: 1 });
        });
      });

      var gRows = ordered.length ? ordered.map(function (node) {
        var g = node.item;
        var parent = g.parentId ? (st.internalGroups || []).filter(function (x) { return x.id === g.parentId; })[0] : null;
        var checked = ui.catSelected.indexOf(g.id) > -1;
        return '<tr>'
          + '<td class="col-center"><input type="checkbox" data-cat-chk="' + g.id + '" ' + (checked ? 'checked' : '') + '></td>'
          + '<td>' + (node.depth ? '<span style="color:#94A3B8;margin-right:6px;">└</span>' : '') + '<strong>' + esc(g.name) + '</strong></td>'
          + '<td>' + esc(window.AppStore.getStoreNames(g.storeIds)) + '</td>'
          + '<td>' + (parent ? esc(parent.name) : '<span class="tag tag-gray">一级分组</span>') + '</td>'
          + '<td class="col-center">' + g.sort + '</td>'
          + '<td class="col-center"><label class="switch"><input type="checkbox" data-cat-status="' + g.id + '" ' + (g.status ? 'checked' : '') + '><span class="switch-slider"></span></label></td>'
          + '<td style="white-space:nowrap;color:#64748B;">' + esc(g.updatedAt) + '</td>'
          + '<td class="col-center"><div class="row-actions">'
          + '  <button type="button" class="row-circle-btn edit" data-cat-edit="' + g.id + '" title="编辑">' + window.AppIcons.get('edit') + '</button>'
          + '  <button type="button" class="row-circle-btn delete" data-cat-del="' + g.id + '" title="删除">' + window.AppIcons.get('trash') + '</button>'
          + '</div></td></tr>';
      }).join('') : '<tr><td colspan="8" class="empty-cell">暂无机构内部分组</td></tr>';

      platformHtml = ''
        + '<div class="table-toolbar">'
        + '  <div class="toolbar-left">'
        + '    <button type="button" class="btn btn-success" id="catAddBtn">' + window.AppIcons.get('plus') + ' 添加分组</button>'
        + '    <button type="button" class="btn btn-edit" id="catEditSelBtn" ' + (ui.catSelected.length !== 1 ? 'disabled' : '') + '>' + window.AppIcons.get('edit') + ' 编辑</button>'
        + '    <button type="button" class="btn btn-danger" id="catDelSelBtn" ' + (!ui.catSelected.length ? 'disabled' : '') + '>' + window.AppIcons.get('trash') + ' 删除</button>'
        + '  </div>'
        + '  <div class="toolbar-right">'
        + '    <select class="form-select" id="catStatusSel"><option value="all">全部状态</option><option value="1" ' + (ui.catStatus === '1' ? 'selected' : '') + '>启用</option><option value="0" ' + (ui.catStatus === '0' ? 'selected' : '') + '>停用</option></select>'
        + '    <input type="text" class="form-control" id="catSearchInput" value="' + esc(ui.catSearch) + '" placeholder="搜索分组名称或门店" style="width:200px;">'
        + '  </div>'
        + '</div>'
        + '<div class="table-scroll-wrap"><table class="admin-table">'
        + '  <thead><tr><th class="col-center" style="width:38px;"><input type="checkbox" id="catChkAll"></th><th>分组名称</th><th>适用门店</th><th>上级分组</th><th class="col-center">排序</th><th class="col-center">状态</th><th>更新时间</th><th class="col-center">操作</th></tr></thead>'
        + '  <tbody>' + gRows + '</tbody></table></div>'
        + '<div class="table-footer"><span>' + tableCountText(ordered.length) + '</span><span>内部分组仅用于机构内部归类，不影响平台统一项目分类</span></div>';
    }

    root.innerHTML = renderSubNav('project_category')
      + '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill' + (ui.catViewTab === 'platform' ? ' active' : '') + '" data-cat-view="platform">平台项目分类 <span class="pill-count">' + window.AppStore.PLATFORM_PROJECT_CATEGORIES.length + '</span></button>'
      + '    <button type="button" class="status-pill' + (ui.catViewTab === 'internal' ? ' active' : '') + '" data-cat-view="internal">机构内部分组</button>'
      + '  </div>'
      + platformHtml
      + '</div>';

    bindSubNav();
    root.querySelectorAll('[data-cat-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.catViewTab = this.getAttribute('data-cat-view');
        ui.catSelected = [];
        renderCategory();
      });
    });

    window.AppUI.bindSearchInput(document.getElementById('catSearchInput'), function (val) {
      ui.catSearch = val;
      renderCategory();
    });

    if (ui.catViewTab === 'internal') {
      document.getElementById('catStatusSel').addEventListener('change', function () { ui.catStatus = this.value; ui.catSelected = []; renderCategory(); });
      document.getElementById('catAddBtn').addEventListener('click', function () { openInternalGroupModal(null); });
      document.getElementById('catEditSelBtn').addEventListener('click', function () {
        if (ui.catSelected.length !== 1) return;
        var g = (st.internalGroups || []).filter(function (x) { return x.id === ui.catSelected[0]; })[0];
        if (g) openInternalGroupModal(g);
      });
      document.getElementById('catDelSelBtn').addEventListener('click', function () { deleteInternalGroups(ui.catSelected.slice()); });
      document.getElementById('catChkAll').addEventListener('change', function () {
        ui.catSelected = this.checked ? visibleIds.slice() : [];
        renderCategory();
      });
      root.querySelectorAll('[data-cat-chk]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          var id = Number(this.getAttribute('data-cat-chk'));
          if (this.checked) { if (ui.catSelected.indexOf(id) === -1) ui.catSelected.push(id); }
          else { ui.catSelected = ui.catSelected.filter(function (x) { return x !== id; }); }
          renderCategory();
        });
      });
      root.querySelectorAll('[data-cat-status]').forEach(function (sw) {
        sw.addEventListener('change', function () {
          var id = Number(this.getAttribute('data-cat-status'));
          var g = (st.internalGroups || []).filter(function (x) { return x.id === id; })[0];
          if (!g) return;
          if (!this.checked && (st.internalGroups || []).some(function (ch) { return ch.parentId === id && ch.status === 1; })) {
            this.checked = true;
            window.AppUI.toast('该分组下仍有启用中的子分组，请先停用子分组', 'warning');
            return;
          }
          g.status = this.checked ? 1 : 0;
          g.updatedAt = window.AppStore.nowStr();
          if (persist()) window.AppUI.toast('已更新分组状态', 'success');
        });
      });
      root.querySelectorAll('[data-cat-edit]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = Number(this.getAttribute('data-cat-edit'));
          var g = (st.internalGroups || []).filter(function (x) { return x.id === id; })[0];
          if (g) openInternalGroupModal(g);
        });
      });
      root.querySelectorAll('[data-cat-del]').forEach(function (b) {
        b.addEventListener('click', function () { deleteInternalGroups([Number(this.getAttribute('data-cat-del'))]); });
      });
    }
  }

  function deleteInternalGroups(ids) {
    var st = window.AppStore.getState();
    var hasChild = ids.some(function (id) {
      return (st.internalGroups || []).some(function (c) { return c.parentId === id; });
    });
    if (hasChild) {
      window.AppUI.toast('所选分组下存在子分组，无法删除', 'warning');
      return;
    }
    st.internalGroups = (st.internalGroups || []).filter(function (g) { return ids.indexOf(g.id) === -1; });
    ui.catSelected = [];
    if (persist()) {
      renderCategory();
      window.AppUI.toast('已删除分组', 'success');
    }
  }

  function openInternalGroupModal(item) {
    var st = window.AppStore.getState();
    var isEdit = Boolean(item);
    var authStores = window.AppStore.getAuthorizedStores();
    var defaultStoreIds = isEdit ? item.storeIds.filter(window.AppStore.isStoreAuthorized) : (authStores.length === 1 ? [authStores[0].id] : [authStores[0].id]);

    var hasChildren = isEdit && (st.internalGroups || []).some(function (c) { return c.parentId === item.id; });
    var parentOpts = '<option value="0">无（一级分组）</option>'
      + (hasChildren ? '' : (st.internalGroups || []).filter(function (g) {
        return g.parentId === 0 && (!isEdit || g.id !== item.id) && g.status === 1;
      }).map(function (g) {
        return '<option value="' + g.id + '" ' + (isEdit && item.parentId === g.id ? 'selected' : '') + '>' + esc(g.name) + '</option>';
      }).join(''));

    var storeHtml = authStores.length === 1
      ? '<div style="padding-top:6px;font-weight:600;">' + esc(authStores[0].name) + '</div><input type="hidden" id="mGrpSingleStore" value="' + authStores[0].id + '">'
      : '<div class="checkbox-group">' + authStores.map(function (s) {
        return '<label class="checkbox-label"><input type="checkbox" name="mGrpStore" value="' + s.id + '" ' + (defaultStoreIds.indexOf(s.id) > -1 ? 'checked' : '') + '> ' + esc(s.name) + '</label>';
      }).join('') + '</div>';

    window.AppUI.openModal({
      title: isEdit ? '编辑机构内部分组' : '添加机构内部分组',
      body: ''
        + '<div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>适用门店：</div><div>' + storeHtml + '</div></div>'
        + '<div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>分组名称：</div><div><input type="text" class="form-control rect" id="mGrpName" value="' + esc(isEdit ? item.name : '') + '" maxlength="20" placeholder="请输入分组名称" style="width:100%;"></div></div>'
        + '<div class="form-row"><div class="form-label-cell">上级分组：</div><div><select class="form-select rect" id="mGrpParent" style="width:100%;" ' + (hasChildren ? 'disabled' : '') + '>' + parentOpts + '</select>'
        + (hasChildren ? '<div class="form-hint">当前分组下已存在子分组，不可转为二级分组</div>' : '') + '</div></div>'
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell">排序：</div><div><input type="number" min="0" step="1" class="form-control rect" id="mGrpSort" value="' + (isEdit ? item.sort : 0) + '" style="width:100%;"></div>'
        + '  <div class="form-label-cell">状态：</div><div class="radio-group"><label class="radio-label"><input type="radio" name="mGrpStatus" value="1" ' + (!isEdit || item.status === 1 ? 'checked' : '') + '> 启用</label><label class="radio-label"><input type="radio" name="mGrpStatus" value="0" ' + (isEdit && item.status === 0 ? 'checked' : '') + '> 停用</label></div>'
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="mGrpSaveBtn">保存</button>'
    });

    document.getElementById('mGrpSaveBtn').addEventListener('click', function () {
      var singleEl = document.getElementById('mGrpSingleStore');
      var storeIds = singleEl ? [Number(singleEl.value)] : Array.prototype.slice.call(document.querySelectorAll('input[name="mGrpStore"]:checked')).map(function (c) { return Number(c.value); });
      var name = document.getElementById('mGrpName').value.trim();
      var parentId = Number(document.getElementById('mGrpParent').value) || 0;
      var sort = parseStrictInt(document.getElementById('mGrpSort').value);
      var status = Number(document.querySelector('input[name="mGrpStatus"]:checked').value);

      if (!storeIds.length) { window.AppUI.toast('请选择适用门店', 'warning'); return; }
      if (!name) { window.AppUI.toast('请输入分组名称', 'warning'); return; }
      if (sort === null) { window.AppUI.toast('排序须为非负整数', 'warning'); return; }
      if (isEdit && parentId === item.id) { window.AppUI.toast('上级分组不能选择自身', 'warning'); return; }
      if (isEdit && status === 0 && hasChildren && (st.internalGroups || []).some(function (ch) { return ch.parentId === item.id && ch.status === 1; })) {
        window.AppUI.toast('请先停用下级子分组', 'warning'); return;
      }

      if (isEdit) {
        item.storeIds = storeIds; item.name = name; item.parentId = parentId;
        item.sort = sort; item.status = status; item.updatedAt = window.AppStore.nowStr();
      } else {
        st.internalGroups.unshift({
          id: window.AppStore.allocId('category'),
          storeIds: storeIds, name: name, parentId: parentId,
          sort: sort, status: status, updatedAt: window.AppStore.nowStr()
        });
      }
      if (!persist()) return;
      window.AppUI.closeModal(true);
      renderCategory();
      window.AppUI.toast('已保存', 'success');
    });
  }

  // =========================================================================
  // 2. 项目管理（严格遵循第 03 节定稿表单与列表，清除理疗专区/首页推荐/排班隐藏）
  // =========================================================================
  function getProjectBookableCount(projectId, allowedStores) {
    var st = window.AppStore.getState();
    var today = window.AppStore.getBeijingToday();
    return st.effectiveSlots.filter(function (s) {
      return s.projectId === projectId && s.status === 1 && s.remaining > 0 && s.date >= today && allowedStores.indexOf(Number(s.storeId)) > -1;
    }).length;
  }

  function renderTemplate() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    if (ui.tplStoreId !== 'all' && authStoreIds.indexOf(Number(ui.tplStoreId)) === -1) ui.tplStoreId = 'all';

    var scopedAll = st.projectTemplates.filter(function (p) {
      return (p.storeIds || []).some(function (sid) { return authStoreIds.indexOf(Number(sid)) > -1; });
    });

    var list = scopedAll.filter(function (p) {
      if (ui.tplStatus === '1' && p.status !== 1) return false;
      if (ui.tplStatus === '0' && p.status !== 0) return false;
      if (ui.tplStoreId !== 'all' && (p.storeIds || []).indexOf(Number(ui.tplStoreId)) === -1) return false;
      if (ui.tplCatId === '__legacy__' && p.platformCategoryId) return false;
      if (ui.tplCatId !== 'all' && ui.tplCatId !== '__legacy__' && p.platformCategoryId !== ui.tplCatId) return false;
      if (ui.tplSearch && p.name.toLowerCase().indexOf(ui.tplSearch.toLowerCase()) === -1) return false;
      return true;
    }).sort(function (a, b) { return b.sort - a.sort; });

    var visibleIds = list.map(function (p) { return p.id; });
    ui.tplSelected = ui.tplSelected.filter(function (id) { return visibleIds.indexOf(id) > -1; });

    var rowsHtml = list.length ? list.map(function (p) {
      var checked = ui.tplSelected.indexOf(p.id) > -1;
      var catLabel = window.AppStore.getProjectCategoryLabel(p);
      var isLegacyUnmapped = !p.platformCategoryId;
      var priceText = (p.price !== null && p.price !== undefined) ? ('¥' + Number(p.price).toFixed(2)) : '<span style="color:#64748B;">门店报价</span>';
      var bookableCnt = getProjectBookableCount(p.id, authStoreIds);
      var visibleStoreIds = (p.storeIds || []).filter(function (sid) { return authStoreIds.indexOf(Number(sid)) > -1; });
      var imgSrc = window.AppStore.isSafeImageSrc(p.coverImage) ? p.coverImage : '';

      return '<tr>'
        + '<td class="col-center"><input type="checkbox" data-tpl-chk="' + p.id + '" ' + (checked ? 'checked' : '') + '></td>'
        + '<td><div style="display:flex;align-items:center;gap:10px;">'
        + (imgSrc ? ('<img src="' + esc(imgSrc) + '" alt="' + esc(p.name) + '" style="width:44px;height:32px;border-radius:6px;object-fit:cover;flex-shrink:0;border:1px solid #E2E8F0;">') : '<span style="width:44px;height:32px;border-radius:6px;background:#F1F5F9;display:inline-flex;align-items:center;justify-content:center;font-size:11px;color:#94A3B8;flex-shrink:0;">无图</span>')
        + '  <div style="min-width:0;"><strong>' + esc(p.name) + '</strong>'
        + (p.intro ? ('<div style="font-size:11px;color:#8592A6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px;">' + esc(p.intro) + '</div>') : '')
        + '  </div>'
        + '</div></td>'
        + '<td>' + (isLegacyUnmapped
          ? '<span class="tag tag-amber" title="原历史分类未自动猜测归类，编辑项目时请重新选择平台分类">' + esc(catLabel) + ' · 待确认分类</span>'
          : '<span class="tag tag-blue">' + esc(catLabel) + '</span>') + '</td>'
        + '<td>' + esc(window.AppStore.getStoreNames(visibleStoreIds)) + '</td>'
        + '<td style="font-weight:700;color:#1E293B;white-space:nowrap;">' + priceText + '</td>'
        + '<td style="white-space:nowrap;">' + p.duration + ' 分钟</td>'
        + '<td style="white-space:nowrap;">' + (p.status === 0 ? '<span class="tag tag-gray">已下架</span>' : (bookableCnt > 0 ? '<span class="tag tag-green">可约（' + bookableCnt + '时段）</span>' : '<span class="tag tag-gray">暂无可约时段</span>')) + '</td>'
        + '<td class="col-center"><label class="switch" title="上架或下架项目"><input type="checkbox" data-tpl-status="' + p.id + '" ' + (p.status ? 'checked' : '') + '><span class="switch-slider"></span></label></td>'
        + '<td style="white-space:nowrap;color:#64748B;">' + esc(p.updatedAt) + '</td>'
        + '<td style="white-space:nowrap;"><div class="row-actions">'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" data-tpl-schedule="' + p.id + '" ' + (p.status === 0 ? 'disabled title="已下架项目不可排班"' : '') + '>排班</button>'
        + '  <button type="button" class="btn btn-sm btn-outline" data-tpl-edit="' + p.id + '">编辑</button>'
        + '  <button type="button" class="btn btn-sm btn-outline" style="color:#DC2626;border-color:#FECACA;" data-tpl-del="' + p.id + '">删除</button>'
        + '</div></td></tr>';
    }).join('') : '<tr><td colspan="10" class="empty-cell">暂无符合条件的项目</td></tr>';

    root.innerHTML = renderSubNav('project_template')
      + '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill' + (ui.tplStatus === 'all' ? ' active' : '') + '" data-tpl-tab="all">全部 <span class="pill-count">' + scopedAll.length + '</span></button>'
      + '    <button type="button" class="status-pill' + (ui.tplStatus === '1' ? ' active' : '') + '" data-tpl-tab="1">已上架</button>'
      + '    <button type="button" class="status-pill' + (ui.tplStatus === '0' ? ' active' : '') + '" data-tpl-tab="0">已下架</button>'
      + '  </div>'
      + '  <div class="table-toolbar">'
      + '    <div class="toolbar-left">'
      + '      <button type="button" class="btn btn-success" id="tplAddBtn">' + window.AppIcons.get('plus') + ' 添加项目</button>'
      + '      <button type="button" class="btn btn-edit" id="tplEditSelBtn" ' + (ui.tplSelected.length !== 1 ? 'disabled' : '') + '>' + window.AppIcons.get('edit') + ' 编辑</button>'
      + '      <button type="button" class="btn btn-danger" id="tplDelSelBtn" ' + (!ui.tplSelected.length ? 'disabled' : '') + '>' + window.AppIcons.get('trash') + ' 删除</button>'
      + '    </div>'
      + '    <div class="toolbar-right">'
      + (authStores.length > 1
        ? '<select class="form-select" id="tplStoreFilter"><option value="all">全部授权门店</option>'
          + authStores.map(function (s) { return '<option value="' + s.id + '" ' + (String(ui.tplStoreId) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + '</option>'; }).join('')
          + '</select>'
        : '')
      + '      <select class="form-select" id="tplCatFilter"><option value="all">全部项目分类</option>'
      + window.AppStore.PLATFORM_PROJECT_CATEGORIES.map(function (c) {
        return '<option value="' + c.id + '" ' + (ui.tplCatId === c.id ? 'selected' : '') + '>' + esc(c.name) + '</option>';
      }).join('')
      + '        <option value="__legacy__" ' + (ui.tplCatId === '__legacy__' ? 'selected' : '') + '>历史待重选分类</option>'
      + '      </select>'
      + '      <input type="text" class="form-control" id="tplSearchInput" value="' + esc(ui.tplSearch) + '" placeholder="搜索项目名称" style="width:185px;">'
      + '    </div>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table">'
      + '      <thead><tr><th class="col-center" style="width:36px;"><input type="checkbox" id="tplChkAll"></th><th>项目</th><th>项目分类</th><th>适用门店</th><th>价格</th><th>服务时长</th><th>预约状态</th><th class="col-center">上下架</th><th>更新时间</th><th>操作</th></tr></thead>'
      + '      <tbody>' + rowsHtml + '</tbody>'
      + '    </table>'
      + '  </div>'
      + '  <div class="table-footer"><span>' + tableCountText(list.length) + '</span></div>'
      + '</div>';

    bindSubNav();
    root.querySelectorAll('[data-tpl-tab]').forEach(function (b) {
      b.addEventListener('click', function () { ui.tplStatus = this.getAttribute('data-tpl-tab'); ui.tplSelected = []; renderTemplate(); });
    });
    document.getElementById('tplAddBtn').addEventListener('click', function () { openTemplateModal(null); });
    document.getElementById('tplEditSelBtn').addEventListener('click', function () {
      if (ui.tplSelected.length === 1) openTemplateModal(window.AppStore.getProject(ui.tplSelected[0]));
    });
    document.getElementById('tplDelSelBtn').addEventListener('click', function () { deleteTemplates(ui.tplSelected.slice()); });
    var storeFilterEl = document.getElementById('tplStoreFilter');
    if (storeFilterEl) storeFilterEl.addEventListener('change', function () { ui.tplStoreId = this.value; ui.tplSelected = []; renderTemplate(); });
    document.getElementById('tplCatFilter').addEventListener('change', function () { ui.tplCatId = this.value; ui.tplSelected = []; renderTemplate(); });
    window.AppUI.bindSearchInput(document.getElementById('tplSearchInput'), function (val) { ui.tplSearch = val; renderTemplate(); });

    document.getElementById('tplChkAll').addEventListener('change', function () {
      ui.tplSelected = this.checked ? visibleIds.slice() : [];
      renderTemplate();
    });
    root.querySelectorAll('[data-tpl-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-tpl-chk'));
        if (this.checked) { if (ui.tplSelected.indexOf(id) === -1) ui.tplSelected.push(id); }
        else { ui.tplSelected = ui.tplSelected.filter(function (x) { return x !== id; }); }
        renderTemplate();
      });
    });
    root.querySelectorAll('[data-tpl-status]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var p = window.AppStore.getProject(Number(this.getAttribute('data-tpl-status')));
        if (!p) return;
        p.status = this.checked ? 1 : 0;
        p.updatedAt = window.AppStore.nowStr();
        if (persist()) {
          renderTemplate();
          window.AppUI.toast(p.status ? '项目已上架' : '项目已下架（不再支持新增排班与生成时段）', 'success');
        }
      });
    });
    root.querySelectorAll('[data-tpl-edit]').forEach(function (b) {
      b.addEventListener('click', function () { openTemplateModal(window.AppStore.getProject(Number(this.getAttribute('data-tpl-edit')))); });
    });
    root.querySelectorAll('[data-tpl-del]').forEach(function (b) {
      b.addEventListener('click', function () { deleteTemplates([Number(this.getAttribute('data-tpl-del'))]); });
    });
    root.querySelectorAll('[data-tpl-schedule]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pid = Number(this.getAttribute('data-tpl-schedule'));
        var proj = window.AppStore.getProject(pid);
        if (!proj || proj.status === 0) {
          window.AppUI.toast('已下架项目不可排班', 'warning');
          return;
        }
        window.AppShell.navigate('project_schedule');
        setTimeout(function () { openScheduleModal(null, pid); }, 60);
      });
    });
  }

  function deleteTemplates(ids) {
    var st = window.AppStore.getState();
    var hasRefs = ids.filter(function (id) {
      var hasSchedule = st.projectSchedules.some(function (s) { return (s.projectIds || []).indexOf(id) > -1; });
      var hasSlots = st.effectiveSlots.some(function (e) { return e.projectId === id; });
      return hasSchedule || hasSlots;
    });
    if (hasRefs.length) {
      window.AppUI.toast('所选项目已关联排班规则或生效时段，无法直接删除，请优先执行下架处理', 'warning');
      return;
    }
    st.projectTemplates = st.projectTemplates.filter(function (p) { return ids.indexOf(p.id) === -1; });
    ui.tplSelected = [];
    if (persist()) {
      renderTemplate();
      window.AppUI.toast('已删除项目', 'success');
    }
  }

  function openTemplateModal(item) {
    var st = window.AppStore.getState();
    var isEdit = Boolean(item);
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    var selectedStoreIds = isEdit
      ? item.storeIds.filter(function (sid) { return authStoreIds.indexOf(sid) > -1; })
      : (authStores.length === 1 ? [authStores[0].id] : [authStores[0].id]);

    var selectedCatId = isEdit ? (item.platformCategoryId || '') : '';
    var selectedCover = isEdit && window.AppStore.isSafeImageSrc(item.coverImage) ? item.coverImage : '';
    var isSubmitting = false;

    function buildStoreFieldHtml() {
      if (authStores.length === 1) {
        return '<div style="padding-top:6px;font-weight:600;">' + esc(authStores[0].name) + ' <span class="tag tag-gray">' + esc(authStores[0].qualificationLabel) + '</span></div>'
          + '<input type="hidden" id="mTplSingleStore" value="' + authStores[0].id + '">';
      }
      return '<div class="checkbox-group">' + authStores.map(function (s) {
        return '<label class="checkbox-label"><input type="checkbox" name="tplStore" value="' + s.id + '" ' + (selectedStoreIds.indexOf(s.id) > -1 ? 'checked' : '') + '> ' + esc(s.name) + ' <span style="font-size:11px;color:#8592A6;">(' + esc(s.qualification === 'medical' ? '医疗' : '非医疗') + ')</span></label>';
      }).join('') + '</div>';
    }

    function buildCategoryOptionsHtml(curStoreIds, curCat) {
      var opts = '<option value="">请选择</option>';
      window.AppStore.PLATFORM_PROJECT_CATEGORIES.forEach(function (c) {
        var allowed = window.AppStore.isCategoryAllowedForStores(c.id, curStoreIds);
        opts += '<option value="' + c.id + '" ' + (curCat === c.id ? 'selected' : '') + (!allowed ? ' disabled' : '') + '>'
          + esc(c.name) + (!allowed ? '（需全部所选门店具备医疗资质）' : '')
          + '</option>';
      });
      return opts;
    }

    var priceVal = (isEdit && item.price !== null && item.price !== undefined) ? Number(item.price).toFixed(2) : '';
    var durVal = isEdit ? String(item.duration) : '';
    var legacyWarn = (isEdit && !item.platformCategoryId && item.legacyCategoryName)
      ? '<div class="field-error-text" style="color:#B45309;">原历史分类为「' + esc(item.legacyCategoryName) + '」，请从新版平台分类中明确重新选择后保存。</div>'
      : '';

    window.AppUI.openModal({
      title: isEdit ? '编辑项目' : '添加项目',
      size: 'md',
      body: ''
        // 1. 适用门店
        + '<div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>适用门店：</div>'
        + '  <div>' + buildStoreFieldHtml() + '<div class="field-error-text" id="errTplStore" style="display:none;"></div></div></div>'
        // 2. 项目名称（在前）、项目分类（初值请选择）
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell"><span class="req-star">*</span>项目名称：</div>'
        + '  <div><input type="text" class="form-control rect" id="mTplName" value="' + esc(isEdit ? item.name : '') + '" maxlength="40" placeholder="请输入项目名称" style="width:100%;"><div class="field-error-text" id="errTplName" style="display:none;"></div></div>'
        + '  <div class="form-label-cell"><span class="req-star">*</span>项目分类：</div>'
        + '  <div><select class="form-select rect" id="mTplCat" style="width:100%;">' + buildCategoryOptionsHtml(selectedStoreIds, selectedCatId) + '</select>' + legacyWarn + '<div class="field-error-text" id="errTplCat" style="display:none;"></div></div>'
        + '</div>'
        // 3. 价格（元）、服务时长（分钟）
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell">价格（元）：</div>'
        + '  <div><input type="text" inputmode="decimal" class="form-control rect" id="mTplPrice" value="' + esc(priceVal) + '" placeholder="留空表示门店报价" style="width:100%;"><div class="field-error-text" id="errTplPrice" style="display:none;"></div></div>'
        + '  <div class="form-label-cell"><span class="req-star">*</span>服务时长：</div>'
        + '  <div><div style="display:flex;gap:6px;align-items:center;"><input type="text" inputmode="numeric" class="form-control rect" id="mTplDuration" value="' + esc(durVal) + '" placeholder="3–360" style="width:92px;"><span style="color:#64748B;">分钟</span></div>'
        + '    <div class="quick-chips"><button type="button" class="quick-chip" data-tpl-dur="30">30分钟</button><button type="button" class="quick-chip" data-tpl-dur="45">45分钟</button><button type="button" class="quick-chip" data-tpl-dur="60">60分钟</button><button type="button" class="quick-chip" data-tpl-dur="90">90分钟</button></div>'
        + '    <div class="field-error-text" id="errTplDur" style="display:none;"></div></div>'
        + '</div>'
        // 4. 项目图片（支持上传自有图片 + 9 类养生理疗通用高清图库）、排序
        + '<div class="form-row inline-2">'
        + '  <div class="form-label-cell">项目图片：</div>'
        + '  <div>'
        + '    <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">'
        + '      <div id="mTplImgPreview" style="width:84px;height:62px;border-radius:8px;border:1px solid #D8E1EE;background:#F8FAFC;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:11px;color:#94A3B8;flex-shrink:0;">'
        + (selectedCover ? ('<img src="' + esc(selectedCover) + '" alt="项目图片" style="width:100%;height:100%;object-fit:cover;">') : '未选择')
        + '      </div>'
        + '      <div style="display:flex;gap:6px;flex-wrap:wrap;">'
        + '        <label class="btn btn-sm btn-outline" style="cursor:pointer;">上传图片<input type="file" id="mTplFileInput" accept="image/*" style="display:none;"></label>'
        + '        <button type="button" class="btn btn-sm btn-soft-primary" id="mTplOpenGalleryBtn">通用图库（9类）</button>'
        + '        <button type="button" class="btn btn-sm btn-outline" id="mTplRemoveImgBtn" ' + (!selectedCover ? 'disabled' : '') + '>移除</button>'
        + '      </div>'
        + '    </div>'
        + '    <div class="quick-chips" style="margin-top:0;">'
        + window.AppIcons.projectCoverLibrary.slice(0, 6).map(function (c) {
          return '<button type="button" class="quick-chip" data-pick-cover="' + c.key + '">' + esc(c.label) + '</button>';
        }).join('')
        + '    </div>'
        + '  </div>'
        + '  <div class="form-label-cell">排序：</div>'
        + '  <div><input type="text" inputmode="numeric" class="form-control rect" id="mTplSort" value="' + (isEdit ? item.sort : 0) + '" style="width:100%;"><div class="field-error-text" id="errTplSort" style="display:none;"></div></div>'
        + '</div>'
        // 5. 项目状态（已上架 / 已下架）
        + '<div class="form-row">'
        + '  <div class="form-label-cell">项目状态：</div>'
        + '  <div class="radio-group"><label class="radio-label"><input type="radio" name="mTplStatus" value="1" ' + (!isEdit || item.status === 1 ? 'checked' : '') + '> 已上架</label><label class="radio-label"><input type="radio" name="mTplStatus" value="0" ' + (isEdit && item.status === 0 ? 'checked' : '') + '> 已下架</label></div>'
        + '</div>'
        // 6. 更多设置（项目简介、项目详情、备注）
        + '<div class="collapsible-box">'
        + '  <button type="button" class="collapsible-head" id="mTplMoreToggle"><span>更多设置</span><span id="mTplMoreArrow">展开 ▾</span></button>'
        + '  <div class="collapsible-body" id="mTplMoreBody" style="display:none;">'
        + '    <div class="form-row"><div class="form-label-cell">项目简介：</div><div><textarea class="form-textarea" id="mTplIntro" rows="2" placeholder="填写项目简要说明">' + esc(isEdit ? item.intro : '') + '</textarea></div></div>'
        + '    <div class="form-row"><div class="form-label-cell">项目详情：</div><div><textarea class="form-textarea" id="mTplContent" rows="3" placeholder="填写服务流程与注意事项">' + esc(isEdit ? item.content : '') + '</textarea></div></div>'
        + '    <div class="form-row" style="margin-bottom:0;"><div class="form-label-cell">备注：</div><div><input type="text" class="form-control rect" id="mTplRemark" value="' + esc(isEdit ? item.remark : '') + '" placeholder="仅机构内部可见" style="width:100%;"></div></div>'
        + '  </div>'
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="mTplSaveBtn">保存</button>'
    });

    function getCheckedStores() {
      var single = document.getElementById('mTplSingleStore');
      if (single) return [Number(single.value)];
      return Array.prototype.slice.call(document.querySelectorAll('input[name="tplStore"]:checked')).map(function (c) { return Number(c.value); });
    }

    function refreshCategorySelect() {
      var curStores = getCheckedStores();
      var catSel = document.getElementById('mTplCat');
      var prevVal = catSel.value;
      catSel.innerHTML = buildCategoryOptionsHtml(curStores, prevVal);
      if (prevVal && !window.AppStore.isCategoryAllowedForStores(prevVal, curStores)) {
        catSel.value = '';
        showFieldError('errTplCat', 'mTplCat', '所选门店不满足原分类资质要求，请重新选择项目分类');
      } else {
        clearFieldError('errTplCat', 'mTplCat');
      }
    }

    function showFieldError(errId, inputId, msg) {
      var e = document.getElementById(errId);
      if (e) { e.textContent = msg; e.style.display = 'block'; }
      var inp = inputId ? document.getElementById(inputId) : null;
      if (inp) inp.classList.add('is-error');
    }

    function clearFieldError(errId, inputId) {
      var e = document.getElementById(errId);
      if (e) { e.textContent = ''; e.style.display = 'none'; }
      var inp = inputId ? document.getElementById(inputId) : null;
      if (inp) inp.classList.remove('is-error');
    }

    document.querySelectorAll('input[name="tplStore"]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        clearFieldError('errTplStore', null);
        refreshCategorySelect();
      });
    });

    document.querySelectorAll('[data-tpl-dur]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.getElementById('mTplDuration').value = this.getAttribute('data-tpl-dur');
        clearFieldError('errTplDur', 'mTplDuration');
        window.AppUI.setModalDirty(true);
      });
    });

    function updateCoverPreview() {
      var box = document.getElementById('mTplImgPreview');
      var rmBtn = document.getElementById('mTplRemoveImgBtn');
      box.innerHTML = selectedCover ? ('<img src="' + esc(selectedCover) + '" alt="项目图片" style="width:100%;height:100%;object-fit:cover;">') : '未选择';
      rmBtn.disabled = !selectedCover;
    }

    document.querySelectorAll('[data-pick-cover]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = this.getAttribute('data-pick-cover');
        var found = window.AppIcons.projectCoverLibrary.filter(function (x) { return x.key === key; })[0];
        if (found) {
          selectedCover = found.src;
          updateCoverPreview();
          window.AppUI.setModalDirty(true);
        }
      });
    });

    var openGalleryBtn = document.getElementById('mTplOpenGalleryBtn');
    if (openGalleryBtn) {
      openGalleryBtn.addEventListener('click', function () {
        var host = document.createElement('div');
        host.className = 'modal-backdrop open';
        host.style.zIndex = '1200';
        var curCatVal = (document.getElementById('mTplCat') && document.getElementById('mTplCat').value) || '';
        var filterCat = curCatVal || 'all';
        var allLib = window.AppIcons.projectCoverLibrary || [];

        function drawGallery() {
          var filtered = filterCat === 'all'
            ? allLib
            : allLib.filter(function (item) {
              return Array.isArray(item.categories) && item.categories.indexOf(filterCat) > -1;
            });
          if (!filtered.length) filtered = allLib;

          var catTabs = '<button type="button" class="mi-picker-tab' + (filterCat === 'all' ? ' active' : '') + '" data-pg-cat="all">全部（' + allLib.length + '）</button>'
            + window.AppStore.PLATFORM_PROJECT_CATEGORIES.map(function (c) {
              var hasAny = allLib.some(function (x) { return Array.isArray(x.categories) && x.categories.indexOf(c.id) > -1; });
              if (!hasAny) return '';
              return '<button type="button" class="mi-picker-tab' + (filterCat === c.id ? ' active' : '') + '" data-pg-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>';
            }).join('');

          host.innerHTML = '<div class="admin-modal modal-md" role="dialog" aria-modal="true">'
            + '<div class="modal-header"><h3 class="modal-title">养生与理疗项目通用图库</h3><button type="button" class="modal-close-btn" id="pgCloseBtn">×</button></div>'
            + '<div class="modal-body">'
            + '  <div style="font-size:12px;color:#64748B;margin-bottom:10px;">机构自有上传图片优先，也可按项目分类直接选用系统通用实景素材。</div>'
            + '  <div class="mi-picker-tabs">' + catTabs + '</div>'
            + '  <div class="project-gallery-grid">'
            + filtered.map(function (it) {
              var isSel = selectedCover === it.src;
              return '<button type="button" class="project-gallery-card' + (isSel ? ' selected' : '') + '" data-pg-pick="' + esc(it.key) + '">'
                + '<img src="' + esc(it.src) + '" alt="' + esc(it.label) + '">'
                + '<div class="project-gallery-cap">'
                + '  <span class="project-gallery-title">' + esc(it.label) + '</span>'
                + '  <span class="project-gallery-sub">' + esc(it.group || '') + '</span>'
                + '</div>'
                + '</button>';
            }).join('')
            + '  </div>'
            + '</div>'
            + '<div class="modal-footer"><button type="button" class="btn btn-outline" id="pgCancelBtn">取消</button></div>'
            + '</div>';

          function closeGal() { if (host.parentNode) host.parentNode.removeChild(host); }
          host.querySelector('#pgCloseBtn').addEventListener('click', closeGal);
          host.querySelector('#pgCancelBtn').addEventListener('click', closeGal);
          host.querySelectorAll('[data-pg-cat]').forEach(function (tab) {
            tab.addEventListener('click', function () {
              filterCat = this.getAttribute('data-pg-cat');
              drawGallery();
            });
          });
          host.querySelectorAll('[data-pg-pick]').forEach(function (card) {
            card.addEventListener('click', function () {
              var key = this.getAttribute('data-pg-pick');
              var found = allLib.filter(function (x) { return x.key === key; })[0];
              if (found) {
                selectedCover = found.src;
                updateCoverPreview();
                window.AppUI.setModalDirty(true);
              }
              closeGal();
            });
          });
        }

        document.body.appendChild(host);
        drawGallery();
      });
    }

    document.getElementById('mTplFileInput').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        window.AppUI.toast('请选择有效的图片文件', 'warning');
        return;
      }
      var reader = new FileReader();
      reader.onload = function (ev) {
        if (window.AppStore.isSafeImageSrc(ev.target.result)) {
          selectedCover = ev.target.result;
          updateCoverPreview();
          window.AppUI.setModalDirty(true);
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('mTplRemoveImgBtn').addEventListener('click', function () {
      selectedCover = '';
      updateCoverPreview();
      window.AppUI.setModalDirty(true);
    });

    document.getElementById('mTplMoreToggle').addEventListener('click', function () {
      var body = document.getElementById('mTplMoreBody');
      var open = body.style.display === 'none';
      body.style.display = open ? 'block' : 'none';
      document.getElementById('mTplMoreArrow').textContent = open ? '收起 ▴' : '展开 ▾';
    });

    document.getElementById('mTplSaveBtn').addEventListener('click', function () {
      if (isSubmitting) return;
      clearFieldError('errTplStore', null);
      clearFieldError('errTplName', 'mTplName');
      clearFieldError('errTplCat', 'mTplCat');
      clearFieldError('errTplPrice', 'mTplPrice');
      clearFieldError('errTplDur', 'mTplDuration');
      clearFieldError('errTplSort', 'mTplSort');

      var storeIds = getCheckedStores();
      var name = document.getElementById('mTplName').value.trim();
      var catId = document.getElementById('mTplCat').value;
      var priceRes = parseOptionalPrice(document.getElementById('mTplPrice').value);
      var dur = parseStrictInt(document.getElementById('mTplDuration').value);
      var sort = parseStrictInt(document.getElementById('mTplSort').value);
      var status = Number(document.querySelector('input[name="mTplStatus"]:checked').value);

      var firstBad = null;
      if (!storeIds.length) { showFieldError('errTplStore', null, '请至少选择一个适用门店'); firstBad = firstBad || 'mTplName'; }
      if (!name) { showFieldError('errTplName', 'mTplName', '请输入项目名称'); firstBad = firstBad || 'mTplName'; }
      if (!catId) { showFieldError('errTplCat', 'mTplCat', '请选择项目分类'); firstBad = firstBad || 'mTplCat'; }
      else if (!window.AppStore.isCategoryAllowedForStores(catId, storeIds)) {
        showFieldError('errTplCat', 'mTplCat', '所选分类需医疗资质门店，请调整门店或项目分类'); firstBad = firstBad || 'mTplCat';
      }
      if (!priceRes.ok) { showFieldError('errTplPrice', 'mTplPrice', priceRes.error); firstBad = firstBad || 'mTplPrice'; }
      if (dur === null || dur < 3 || dur > 360) { showFieldError('errTplDur', 'mTplDuration', '服务时长须为 3 至 360 的整数分钟'); firstBad = firstBad || 'mTplDuration'; }
      if (sort === null) { showFieldError('errTplSort', 'mTplSort', '排序须为非负整数'); firstBad = firstBad || 'mTplSort'; }

      // 缩小门店范围时检查移除门店的历史排班或已约时段
      if (!firstBad && isEdit) {
        var existingOtherStores = item.storeIds.filter(function (sid) { return authStoreIds.indexOf(sid) === -1; });
        var nextStoresAll = storeIds.concat(existingOtherStores);
        var removedStores = item.storeIds.filter(function (sid) { return nextStoresAll.indexOf(sid) === -1; });
        if (removedStores.length) {
          var conflictRemoved = removedStores.filter(function (sid) {
            return st.projectSchedules.some(function (s) { return s.storeId === sid && (s.projectIds || []).indexOf(item.id) > -1; })
              || st.effectiveSlots.some(function (e) { return e.storeId === sid && e.projectId === item.id && (e.capacity - e.remaining) > 0; });
          });
          if (conflictRemoved.length) {
            showFieldError('errTplStore', null, '门店「' + window.AppStore.getStoreNames(conflictRemoved) + '」仍有关联排班或有效预约，暂不可取消勾选');
            firstBad = 'mTplName';
          }
        }
      }

      if (firstBad) {
        var el = document.getElementById(firstBad);
        if (el && el.focus) el.focus();
        return;
      }

      isSubmitting = true;
      var saveBtn = document.getElementById('mTplSaveBtn');
      saveBtn.disabled = true;

      var existingUnauth = isEdit ? item.storeIds.filter(function (sid) { return authStoreIds.indexOf(sid) === -1; }) : [];
      var finalStoreIds = storeIds.concat(existingUnauth);
      var payload = {
        storeIds: finalStoreIds,
        platformCategoryId: catId,
        legacyCategoryName: '',
        name: name,
        coverImage: selectedCover,
        price: priceRes.empty ? null : priceRes.value,
        duration: dur,
        sort: sort,
        status: status,
        intro: document.getElementById('mTplIntro').value.trim(),
        content: document.getElementById('mTplContent').value.trim(),
        remark: document.getElementById('mTplRemark').value.trim(),
        updatedAt: window.AppStore.nowStr()
      };

      var prevSnapshot = isEdit ? JSON.parse(JSON.stringify(item)) : null;
      if (isEdit) {
        Object.keys(payload).forEach(function (k) { item[k] = payload[k]; });
      } else {
        payload.id = window.AppStore.allocId('template');
        st.projectTemplates.unshift(payload);
      }

      if (!persist()) {
        if (isEdit && prevSnapshot) Object.keys(prevSnapshot).forEach(function (k) { item[k] = prevSnapshot[k]; });
        else st.projectTemplates.shift();
        isSubmitting = false;
        saveBtn.disabled = false;
        return;
      }

      window.AppUI.closeModal(true);
      renderTemplate();
      window.AppUI.toast('已保存', 'success');
    });
  }

  // =========================================================================
  // 3. 排班管理（严格门店项目过滤、单计算源拆分、多项目真实价格容量预览）
  // =========================================================================
  function generateSlotsForRules(rules, daysAhead) {
    var st = window.AppStore.getState();
    var nowBj = window.AppStore.getBeijingNowParts();
    var today = nowBj.dateIso;
    var rangeEnd = window.AppStore.addDaysIso(today, daysAhead - 1);
    var nowMin = nowBj.minutesOfDay;
    var authStoreIds = window.AppStore.getAuthorizedStoreIds();

    var report = { created: 0, existed: 0, expiredOrOutOfRange: 0, conflicted: 0, skippedDisabled: 0, conflictDetails: [] };

    rules.forEach(function (rule) {
      if (!rule || rule.status !== 1 || authStoreIds.indexOf(Number(rule.storeId)) === -1) return;
      var split = evaluateScheduleSplit({
        startTime: rule.startTime,
        endTime: rule.endTime,
        inputMode: 'count',
        slotCountRaw: String(rule.slotCount)
      });
      if (!split.valid) return;

      var targetDates = [];
      if (rule.type === 'single') {
        (rule.singleDates || []).forEach(function (dt) {
          if (dt < today || dt > rangeEnd) {
            report.expiredOrOutOfRange++;
          } else {
            targetDates.push(dt);
          }
        });
      } else {
        for (var d = 0; d < daysAhead; d++) {
          var dIso = window.AppStore.addDaysIso(today, d);
          if ((rule.weeks || []).indexOf(window.AppStore.weekdayOfIso(dIso)) > -1) {
            targetDates.push(dIso);
          }
        }
      }

      (rule.projectIds || []).forEach(function (pid) {
        var proj = window.AppStore.getProject(pid);
        if (!proj || proj.status !== 1 || (proj.storeIds || []).indexOf(Number(rule.storeId)) === -1) {
          report.skippedDisabled++;
          return;
        }
        var usePrice = rule.customPriceEnabled && rule.customPrice !== null ? Number(rule.customPrice) : proj.price;
        targetDates.forEach(function (dateStr) {
          split.slots.forEach(function (sl) {
            if (dateStr === today && timeToMin(sl.start) <= nowMin) {
              report.expiredOrOutOfRange++;
              return;
            }
            var sameExists = st.effectiveSlots.some(function (e) {
              return e.storeId === rule.storeId && e.projectId === pid && e.date === dateStr && e.timeRange === sl.range;
            });
            if (sameExists) {
              report.existed++;
              return;
            }
            var overlapSlot = st.effectiveSlots.filter(function (e) {
              return e.storeId === rule.storeId && e.projectId === pid && e.date === dateStr && rangesOverlap(e.timeRange, sl.range);
            })[0];
            if (overlapSlot) {
              report.conflicted++;
              if (report.conflictDetails.length < 4) {
                report.conflictDetails.push(proj.name + ' ' + dateStr + ' ' + sl.range + ' 与已有时段 ' + overlapSlot.timeRange + ' 重叠');
              }
              return;
            }

            st.effectiveSlots.unshift({
              id: window.AppStore.allocId('slot'),
              scheduleId: rule.id,
              orgName: st.currentOrg,
              storeId: rule.storeId,
              projectId: pid,
              date: dateStr,
              timeRange: sl.range,
              capacity: rule.capacity,
              remaining: rule.capacity,
              status: 1,
              price: usePrice,
              createdAt: nowBj.dateTimeStr,
              updatedAt: nowBj.dateTimeStr
            });
            report.created++;
          });
        });
      });
    });

    if (report.created > 0) {
      if (!persist()) {
        report.saveFailed = true;
      }
    }
    return report;
  }

  function formatGenReportToast(rep) {
    if (rep.saveFailed) return { msg: '保存失败，请重试', type: 'error' };
    var parts = [];
    if (rep.created > 0) parts.push('新增 ' + rep.created + ' 条时段');
    if (rep.existed > 0) parts.push('已存在跳过 ' + rep.existed + ' 条');
    if (rep.conflicted > 0) parts.push('时段重叠跳过 ' + rep.conflicted + ' 条');
    if (rep.expiredOrOutOfRange > 0) parts.push('过期或超范围跳过 ' + rep.expiredOrOutOfRange + ' 条');
    if (rep.skippedDisabled > 0) parts.push('已下架或无权限项目跳过 ' + rep.skippedDisabled + ' 项');
    if (!parts.length) return { msg: '所选范围内无符合条件的排班可生成', type: 'info' };
    return {
      msg: parts.join('，') + (rep.conflictDetails.length ? ('（冲突时段：' + rep.conflictDetails[0] + '）') : ''),
      type: rep.created > 0 ? 'success' : (rep.conflicted > 0 ? 'warning' : 'info')
    };
  }

  function renderSchedule() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    if (ui.schStoreId !== 'all' && authStoreIds.indexOf(Number(ui.schStoreId)) === -1) ui.schStoreId = 'all';

    var scopedAll = st.projectSchedules.filter(function (s) {
      return authStoreIds.indexOf(Number(s.storeId)) > -1;
    });

    var list = scopedAll.filter(function (s) {
      if (ui.schStatus === '1' && s.status !== 1) return false;
      if (ui.schStatus === '0' && s.status !== 0) return false;
      if (ui.schStoreId !== 'all' && s.storeId !== Number(ui.schStoreId)) return false;
      if (ui.schSearch) {
        var kw = ui.schSearch.toLowerCase();
        var names = s.projectIds.map(function (pid) { var p = window.AppStore.getProject(pid); return p ? p.name : ''; }).join(',').toLowerCase();
        if (names.indexOf(kw) === -1 && window.AppStore.getStoreName(s.storeId).toLowerCase().indexOf(kw) === -1) return false;
      }
      return true;
    });

    var visibleIds = list.map(function (s) { return s.id; });
    ui.schSelected = ui.schSelected.filter(function (id) { return visibleIds.indexOf(id) > -1; });

    var rowsHtml = list.length ? list.map(function (s) {
      var checked = ui.schSelected.indexOf(s.id) > -1;
      var projNames = s.projectIds.map(function (pid) {
        var p = window.AppStore.getProject(pid);
        return p ? (p.name + (p.status === 0 ? '（已下架）' : '')) : ('项目 #' + pid);
      }).join('、');
      var weekText = s.type === 'cycle' ? (s.weeks || []).map(function (w) { return WEEK_LABELS[w]; }).join('、') : '-';
      var singleText = s.type === 'single' ? (s.singleDates || []).join('、') : '-';
      var priceText = (s.customPriceEnabled && s.customPrice !== null)
        ? ('<span class="tag tag-amber">¥' + Number(s.customPrice).toFixed(2) + '</span>')
        : '<span style="color:#64748B;">按项目原价</span>';

      return '<tr>'
        + '<td class="col-center"><input type="checkbox" data-sch-chk="' + s.id + '" ' + (checked ? 'checked' : '') + '></td>'
        + '<td>' + esc(window.AppStore.getStoreName(s.storeId)) + '</td>'
        + '<td><strong>' + esc(projNames) + '</strong></td>'
        + '<td>' + (s.type === 'cycle' ? '<span class="tag tag-blue">循环排班</span>' : '<span class="tag tag-green">单日排班</span>') + '</td>'
        + '<td>' + esc(s.type === 'cycle' ? weekText : singleText) + '</td>'
        + '<td style="white-space:nowrap;"><div><strong>' + esc(s.startTime + '-' + s.endTime) + '</strong></div><div style="font-size:11px;color:#475569;">' + s.slotCount + ' 段 × ' + s.slotDuration + ' 分钟</div></td>'
        + '<td class="col-center"><strong>' + s.capacity + '</strong> 人/段</td>'
        + '<td>' + priceText + '</td>'
        + '<td class="col-center"><label class="switch"><input type="checkbox" data-sch-status="' + s.id + '" ' + (s.status ? 'checked' : '') + '><span class="switch-slider"></span></label></td>'
        + '<td style="white-space:nowrap;color:#64748B;">' + esc(s.updatedAt) + '</td>'
        + '<td style="white-space:nowrap;"><div class="row-actions">'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" data-sch-gen="' + s.id + '" ' + (s.status !== 1 ? 'disabled' : '') + '>生成时段</button>'
        + '  <button type="button" class="btn btn-sm btn-outline" data-sch-edit="' + s.id + '">编辑</button>'
        + '  <button type="button" class="btn btn-sm btn-outline" style="color:#DC2626;border-color:#FECACA;" data-sch-del="' + s.id + '">删除</button>'
        + '</div></td></tr>';
    }).join('') : '<tr><td colspan="11" class="empty-cell">暂无匹配的排班规则</td></tr>';

    root.innerHTML = renderSubNav('project_schedule')
      + '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill' + (ui.schStatus === 'all' ? ' active' : '') + '" data-sch-tab="all">全部 <span class="pill-count">' + scopedAll.length + '</span></button>'
      + '    <button type="button" class="status-pill' + (ui.schStatus === '1' ? ' active' : '') + '" data-sch-tab="1">启用</button>'
      + '    <button type="button" class="status-pill' + (ui.schStatus === '0' ? ' active' : '') + '" data-sch-tab="0">停用</button>'
      + '  </div>'
      + '  <div class="table-toolbar">'
      + '    <div class="toolbar-left">'
      + '      <button type="button" class="btn btn-success" id="schAddBtn">' + window.AppIcons.get('plus') + ' 添加排班</button>'
      + '      <button type="button" class="btn btn-blue-vivid" id="schCopyBtn" ' + (ui.schSelected.length !== 1 ? 'disabled' : '') + '>' + window.AppIcons.get('copy') + ' 复制排班</button>'
      + '      <button type="button" class="btn btn-edit" id="schEditSelBtn" ' + (ui.schSelected.length !== 1 ? 'disabled' : '') + '>' + window.AppIcons.get('edit') + ' 编辑</button>'
      + '      <button type="button" class="btn btn-success" id="schBatchEnableBtn" ' + (!ui.schSelected.length ? 'disabled' : '') + '>批量启用</button>'
      + '      <button type="button" class="btn btn-amber" id="schBatchDisableBtn" ' + (!ui.schSelected.length ? 'disabled' : '') + '>批量停用</button>'
      + '      <button type="button" class="btn btn-danger" id="schDelSelBtn" ' + (!ui.schSelected.length ? 'disabled' : '') + '>' + window.AppIcons.get('trash') + ' 删除</button>'
      + '    </div>'
      + '    <div class="toolbar-right">'
      + (authStores.length > 1
        ? '<select class="form-select" id="schStoreFilter"><option value="all">全部授权门店</option>'
          + authStores.map(function (s) { return '<option value="' + s.id + '" ' + (String(ui.schStoreId) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + '</option>'; }).join('')
          + '</select>'
        : '')
      + '      <input type="text" class="form-control" id="schSearchInput" value="' + esc(ui.schSearch) + '" placeholder="搜索门店或项目名称" style="width:185px;">'
      + '    </div>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table">'
      + '      <thead><tr><th class="col-center" style="width:36px;"><input type="checkbox" id="schChkAll"></th><th>门店</th><th>排班项目</th><th>类型</th><th>星期 / 日期</th><th>营业时段</th><th class="col-center">名额</th><th>价格</th><th class="col-center">状态</th><th>更新时间</th><th>操作</th></tr></thead>'
      + '      <tbody>' + rowsHtml + '</tbody>'
      + '    </table>'
      + '  </div>'
      + '  <div class="table-footer"><span>' + tableCountText(list.length) + '</span></div>'
      + '</div>';

    bindSubNav();
    root.querySelectorAll('[data-sch-tab]').forEach(function (b) {
      b.addEventListener('click', function () { ui.schStatus = this.getAttribute('data-sch-tab'); ui.schSelected = []; renderSchedule(); });
    });
    document.getElementById('schAddBtn').addEventListener('click', function () { openScheduleModal(null, null, false); });
    document.getElementById('schCopyBtn').addEventListener('click', function () {
      if (ui.schSelected.length !== 1) return;
      var orig = scopedAll.filter(function (x) { return x.id === ui.schSelected[0]; })[0];
      if (!orig) return;
      var clone = JSON.parse(JSON.stringify(orig));
      clone.id = null;
      openScheduleModal(clone, null, true);
    });
    document.getElementById('schEditSelBtn').addEventListener('click', function () {
      if (ui.schSelected.length !== 1) return;
      var orig = scopedAll.filter(function (x) { return x.id === ui.schSelected[0]; })[0];
      if (orig) openScheduleModal(orig, null, false);
    });
    document.getElementById('schBatchEnableBtn').addEventListener('click', function () {
      if (!ui.schSelected.length) return;
      var targets = scopedAll.filter(function (s) { return ui.schSelected.indexOf(s.id) > -1; });
      targets.forEach(function (s) { s.status = 1; s.updatedAt = window.AppStore.nowStr(); });
      ui.schSelected = [];
      if (persist()) { renderSchedule(); window.AppUI.toast('已启用选中的 ' + targets.length + ' 条排班规则', 'success'); }
    });
    document.getElementById('schBatchDisableBtn').addEventListener('click', function () {
      if (!ui.schSelected.length) return;
      var targets = scopedAll.filter(function (s) { return ui.schSelected.indexOf(s.id) > -1; });
      targets.forEach(function (s) { s.status = 0; s.updatedAt = window.AppStore.nowStr(); });
      ui.schSelected = [];
      if (persist()) { renderSchedule(); window.AppUI.toast('已停用选中的 ' + targets.length + ' 条排班规则（不影响已生成的历史时段）', 'warning'); }
    });
    document.getElementById('schDelSelBtn').addEventListener('click', function () {
      confirmDeleteSchedules(ui.schSelected.slice());
    });
    var schStoreEl = document.getElementById('schStoreFilter');
    if (schStoreEl) schStoreEl.addEventListener('change', function () { ui.schStoreId = this.value; ui.schSelected = []; renderSchedule(); });
    window.AppUI.bindSearchInput(document.getElementById('schSearchInput'), function (val) { ui.schSearch = val; renderSchedule(); });

    document.getElementById('schChkAll').addEventListener('change', function () {
      ui.schSelected = this.checked ? visibleIds.slice() : [];
      renderSchedule();
    });
    root.querySelectorAll('[data-sch-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-sch-chk'));
        if (this.checked) { if (ui.schSelected.indexOf(id) === -1) ui.schSelected.push(id); }
        else { ui.schSelected = ui.schSelected.filter(function (x) { return x !== id; }); }
        renderSchedule();
      });
    });
    root.querySelectorAll('[data-sch-status]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-sch-status'));
        var s = scopedAll.filter(function (x) { return x.id === id; })[0];
        if (s) {
          s.status = this.checked ? 1 : 0;
          s.updatedAt = window.AppStore.nowStr();
          if (persist()) { renderSchedule(); window.AppUI.toast(s.status ? '排班规则已启用' : '排班规则已停用', 'success'); }
        }
      });
    });
    root.querySelectorAll('[data-sch-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-sch-edit'));
        var s = scopedAll.filter(function (x) { return x.id === id; })[0];
        if (s) openScheduleModal(s, null, false);
      });
    });
    root.querySelectorAll('[data-sch-del]').forEach(function (b) {
      b.addEventListener('click', function () { confirmDeleteSchedules([Number(this.getAttribute('data-sch-del'))]); });
    });
    root.querySelectorAll('[data-sch-gen]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-sch-gen'));
        var rule = scopedAll.filter(function (x) { return x.id === id; })[0];
        if (!rule) return;
        var rep = generateSlotsForRules([rule], 7);
        var fb = formatGenReportToast(rep);
        window.AppUI.toast(fb.msg, fb.type);
      });
    });
  }

  function confirmDeleteSchedules(ids) {
    var st = window.AppStore.getState();
    var today = window.AppStore.getBeijingToday();
    var futureSlots = st.effectiveSlots.filter(function (e) {
      return ids.indexOf(e.scheduleId) > -1 && e.date >= today;
    });
    var bookedCnt = futureSlots.reduce(function (sum, e) { return sum + (e.capacity - e.remaining); }, 0);
    window.AppUI.openModal({
      title: '确认删除排班规则',
      size: 'sm',
      trackDirty: false,
      body: '<div style="line-height:1.65;color:#334155;">'
        + '<p style="margin-top:0;">确认删除选中的 ' + ids.length + ' 条排班规则？</p>'
        + '<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;font-size:12px;">'
        + '删除规则将停止后续新时段生成；该规则已生成的未来生效时段（共 ' + futureSlots.length + ' 条，含已预约 ' + bookedCnt + ' 人次）将保留在生效排班中，不会取消已有预约。</div></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-danger" id="confirmDelSchBtn">确认删除</button>'
    });
    document.getElementById('confirmDelSchBtn').addEventListener('click', function () {
      st.projectSchedules = st.projectSchedules.filter(function (s) { return ids.indexOf(s.id) === -1; });
      ui.schSelected = [];
      if (!persist()) return;
      window.AppUI.closeModal(true);
      renderSchedule();
      window.AppUI.toast('已删除排班规则', 'success');
    });
  }

  function openScheduleModal(item, preselectProjectId, isCopy) {
    var st = window.AppStore.getState();
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    var isEdit = Boolean(item && item.id);
    var today = window.AppStore.getBeijingToday();
    var tomorrow = window.AppStore.addDaysIso(today, 1);

    var initStoreId = item && authStoreIds.indexOf(Number(item.storeId)) > -1 ? Number(item.storeId) : authStores[0].id;
    if (!item && preselectProjectId) {
      var preProj = window.AppStore.getProject(preselectProjectId);
      if (preProj) {
        var matchedStore = (preProj.storeIds || []).filter(function (sid) { return authStoreIds.indexOf(sid) > -1; })[0];
        if (matchedStore) initStoreId = matchedStore;
      }
    }

    function getEligibleProjectsForStore(storeId) {
      return st.projectTemplates.filter(function (p) {
        return p.status === 1 && (p.storeIds || []).indexOf(Number(storeId)) > -1;
      });
    }

    var initEligible = getEligibleProjectsForStore(initStoreId);
    var initEligibleIds = initEligible.map(function (p) { return p.id; });
    var initProjIds = item
      ? (item.projectIds || []).filter(function (pid) { return initEligibleIds.indexOf(pid) > -1; })
      : (preselectProjectId && initEligibleIds.indexOf(preselectProjectId) > -1 ? [preselectProjectId] : (initEligible[0] ? [initEligible[0].id] : []));

    var formState = {
      storeId: initStoreId,
      projectIds: initProjIds,
      type: item ? item.type : 'cycle',
      weeks: item ? (item.weeks || []).slice() : [1, 2, 3, 4, 5],
      singleDates: item ? (item.singleDates || []).slice() : [tomorrow],
      startTime: item ? item.startTime : '09:00',
      endTime: item ? item.endTime : '12:00',
      inputMode: 'duration',
      slotDurationRaw: item ? String(item.slotDuration) : (initProjIds[0] && window.AppStore.getProject(initProjIds[0]) ? String(window.AppStore.getProject(initProjIds[0]).duration) : '60'),
      slotCountRaw: item ? String(item.slotCount) : '3',
      capacityRaw: item ? String(item.capacity) : '2',
      status: item ? item.status : 1,
      customPriceEnabled: item ? Boolean(item.customPriceEnabled) : false,
      customPriceRaw: (item && item.customPrice !== null && item.customPrice !== undefined) ? Number(item.customPrice).toFixed(2) : ''
    };

    var storeHtml = authStores.length === 1
      ? '<div style="padding-top:6px;font-weight:600;">' + esc(authStores[0].name) + '</div><input type="hidden" id="mSchStore" value="' + authStores[0].id + '">'
      : '<select class="form-select rect" id="mSchStore" style="width:100%;">' + authStores.map(function (s) {
        return '<option value="' + s.id + '" ' + (formState.storeId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>';
      }).join('') + '</select>';

    var weekChecks = [1, 2, 3, 4, 5, 6, 0].map(function (w) {
      return '<label class="checkbox-label"><input type="checkbox" name="mSchWeek" value="' + w + '" ' + (formState.weeks.indexOf(w) > -1 ? 'checked' : '') + '> ' + WEEK_LABELS[w] + '</label>';
    }).join('');

    window.AppUI.openModal({
      title: isCopy ? '复制排班规则' : (isEdit ? '编辑排班规则' : '添加排班规则'),
      size: 'lg',
      body: '<div class="schedule-modal-grid">'
        + '<div>'
        + '  <div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>适用门店：</div><div>' + storeHtml + '</div></div>'
        + '  <div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>排班项目：</div><div><div class="checkbox-group" id="mSchProjBox"></div><div class="field-error-text" id="errSchProj" style="display:none;"></div></div></div>'
        + '  <div class="form-row"><div class="form-label-cell">排班类型：</div>'
        + '    <div class="radio-group">'
        + '      <label class="radio-label"><input type="radio" name="mSchType" value="cycle" ' + (formState.type === 'cycle' ? 'checked' : '') + '> 循环排班</label>'
        + '      <label class="radio-label"><input type="radio" name="mSchType" value="single" ' + (formState.type === 'single' ? 'checked' : '') + '> 单日排班</label>'
        + '    </div></div>'
        + '  <div class="form-row" id="mSchWeeksRow" style="' + (formState.type === 'cycle' ? '' : 'display:none;') + '"><div class="form-label-cell"><span class="req-star">*</span>排班星期：</div>'
        + '    <div><div class="checkbox-group">' + weekChecks + '</div>'
        + '      <div class="quick-chips"><button type="button" class="quick-chip" data-wk-preset="work">工作日</button><button type="button" class="quick-chip" data-wk-preset="weekend">周末</button><button type="button" class="quick-chip" data-wk-preset="all">全周</button></div></div></div>'
        + '  <div class="form-row" id="mSchDatesRow" style="' + (formState.type === 'single' ? '' : 'display:none;') + '"><div class="form-label-cell"><span class="req-star">*</span>单日日期：</div>'
        + '    <div><div style="display:flex;gap:8px;margin-bottom:6px;"><input type="date" min="' + today + '" class="form-control rect" id="mSchDateInput" value="' + tomorrow + '"><button type="button" class="btn btn-sm btn-soft-primary" id="mSchAddDateBtn">添加日期</button></div>'
        + '      <div class="quick-chips" id="mSchDateChips"></div></div></div>'
        + '  <div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>营业时段：</div>'
        + '    <div><div style="display:flex;align-items:center;gap:8px;">'
        + '      <input type="time" class="form-control rect" id="mSchStart" value="' + formState.startTime + '" style="width:130px;">'
        + '      <span>至</span>'
        + '      <input type="time" class="form-control rect" id="mSchEnd" value="' + formState.endTime + '" style="width:130px;">'
        + '    </div>'
        + '    <div class="quick-chips"><button type="button" class="quick-chip" data-time-preset="09:00,12:00">上午 09:00-12:00</button><button type="button" class="quick-chip" data-time-preset="14:00,18:00">下午 14:00-18:00</button><button type="button" class="quick-chip" data-time-preset="18:30,21:00">晚间 18:30-21:00</button></div></div></div>'
        + '  <div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>时段拆分：</div>'
        + '    <div><div class="splitter-box">'
        + '      <div class="splitter-mode-tabs">'
        + '        <button type="button" class="splitter-mode-btn active" data-split-mode="duration">按服务时长拆分</button>'
        + '        <button type="button" class="splitter-mode-btn" data-split-mode="count">按排班数量拆分</button>'
        + '      </div>'
        + '      <div id="splitDurationWrap">'
        + '        <div style="display:flex;align-items:center;gap:8px;"><span style="font-size:12px;">每段时长：</span>'
        + '          <input type="text" inputmode="numeric" class="form-control rect" id="mSchDurInput" value="' + esc(formState.slotDurationRaw) + '" style="width:88px;"><span>分钟</span>'
        + '          <span style="font-size:12px;color:#2563EB;margin-left:6px;" id="mSchSyncCountBadge"></span></div>'
        + '        <div class="quick-chips"><button type="button" class="quick-chip" data-dur-chip="30">30分钟</button><button type="button" class="quick-chip" data-dur-chip="45">45分钟</button><button type="button" class="quick-chip" data-dur-chip="60">60分钟</button><button type="button" class="quick-chip" data-dur-chip="90">90分钟</button></div>'
        + '      </div>'
        + '      <div id="splitCountWrap" style="display:none;">'
        + '        <div style="display:flex;align-items:center;gap:8px;"><span style="font-size:12px;">排班数量：</span>'
        + '          <input type="text" inputmode="numeric" class="form-control rect" id="mSchCountInput" value="' + esc(formState.slotCountRaw) + '" style="width:88px;"><span>段</span>'
        + '          <span style="font-size:12px;color:#2563EB;margin-left:6px;" id="mSchSyncDurBadge"></span></div>'
        + '      </div>'
        + '      <div id="mSchSplitHint" style="margin-top:8px;"></div>'
        + '    </div></div></div>'
        + '  <div class="form-row inline-2">'
        + '    <div class="form-label-cell"><span class="req-star">*</span>每段名额：</div>'
        + '    <div><input type="text" inputmode="numeric" class="form-control rect" id="mSchCap" value="' + esc(formState.capacityRaw) + '" style="width:100%;"><div class="form-hint">1–99 的整数</div></div>'
        + '    <div class="form-label-cell">状态：</div>'
        + '    <div style="padding-top:6px;"><label class="switch"><input type="checkbox" id="mSchStatus" ' + (formState.status ? 'checked' : '') + '><span class="switch-slider"></span></label></div>'
        + '  </div>'
        + '  <div class="form-row">'
        + '    <div class="form-label-cell">自定义价格：</div>'
        + '    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">'
        + '      <label class="switch"><input type="checkbox" id="mSchCustomPriceToggle" ' + (formState.customPriceEnabled ? 'checked' : '') + '><span class="switch-slider"></span></label>'
        + '      <input type="text" inputmode="decimal" class="form-control rect" id="mSchCustomPriceInput" value="' + esc(formState.customPriceRaw) + '" placeholder="输入金额" style="width:130px;" ' + (formState.customPriceEnabled ? '' : 'disabled') + '>'
        + '      <span style="font-size:11.5px;color:#8592A6;">开启后覆盖项目原价（不影响历史订单）</span>'
        + '    </div>'
        + '  </div>'
        + '  <div style="background:#F8FAFD;border:1px solid #DCE5F2;border-radius:9px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">'
        + '    <label class="checkbox-label"><input type="checkbox" id="mSchAutoGenChk" checked> 保存后同步生成生效时段</label>'
        + '    <select class="form-select rect" id="mSchAutoGenDays" style="height:28px;"><option value="7">未来 7 天</option><option value="14">未来 14 天</option></select>'
        + '  </div>'
        + '</div>'
        + '<div class="slot-preview-panel" id="mSchPreviewPanel"></div>'
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="mSchSaveBtn">保存</button>'
    });

    function renderProjectCheckboxes() {
      var eligible = getEligibleProjectsForStore(formState.storeId);
      var eligibleIds = eligible.map(function (p) { return p.id; });
      formState.projectIds = formState.projectIds.filter(function (pid) { return eligibleIds.indexOf(pid) > -1; });
      var box = document.getElementById('mSchProjBox');
      if (!eligible.length) {
        box.innerHTML = '<span style="color:#DC2626;font-size:12px;">当前门店暂无已上架项目，请先在「项目管理」中上架项目</span>';
        return;
      }
      box.innerHTML = eligible.map(function (p) {
        var chk = formState.projectIds.indexOf(p.id) > -1;
        var priceTxt = p.price !== null && p.price !== undefined ? ('¥' + Number(p.price).toFixed(2)) : '门店报价';
        return '<label class="checkbox-label" style="background:#F8FAFD;border:1px solid #E2E8F0;padding:4px 9px;border-radius:8px;">'
          + '<input type="checkbox" name="mSchProj" value="' + p.id + '" ' + (chk ? 'checked' : '') + '> '
          + esc(p.name) + ' <span style="font-size:11px;color:#64748B;">(' + p.duration + '分钟 / ' + priceTxt + ')</span></label>';
      }).join('');

      box.querySelectorAll('input[name="mSchProj"]').forEach(function (chk) {
        chk.addEventListener('change', function () {
          formState.projectIds = Array.prototype.slice.call(box.querySelectorAll('input[name="mSchProj"]:checked')).map(function (c) { return Number(c.value); });
          if (formState.projectIds.length === 1) {
            var p = window.AppStore.getProject(formState.projectIds[0]);
            if (p && p.duration) {
              formState.slotDurationRaw = String(p.duration);
              document.getElementById('mSchDurInput').value = formState.slotDurationRaw;
            }
          }
          updatePreview();
        });
      });
    }

    function renderDateChips() {
      var box = document.getElementById('mSchDateChips');
      if (!box) return;
      box.innerHTML = formState.singleDates.map(function (dt) {
        var past = dt < today;
        return '<span class="tag ' + (past ? 'tag-red' : 'tag-blue') + '">' + dt + (past ? '（已过期）' : '') + ' <button type="button" data-rm-date="' + dt + '" style="border:none;background:none;color:inherit;padding:0 0 0 4px;">×</button></span>';
      }).join('') || '<span style="font-size:11.5px;color:#94A3B8;">暂未添加日期</span>';
      box.querySelectorAll('[data-rm-date]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = this.getAttribute('data-rm-date');
          formState.singleDates = formState.singleDates.filter(function (x) { return x !== d; });
          renderDateChips();
        });
      });
    }

    function updatePreview() {
      var split = evaluateScheduleSplit(formState);
      var cap = parseStrictInt(formState.capacityRaw);
      var capValid = cap !== null && cap >= 1 && cap <= 99;
      var hintEl = document.getElementById('mSchSplitHint');
      var previewEl = document.getElementById('mSchPreviewPanel');
      var saveBtn = document.getElementById('mSchSaveBtn');

      if (split.valid) {
        if (formState.inputMode === 'duration') {
          formState.slotCountRaw = String(split.slotCount);
          document.getElementById('mSchCountInput').value = formState.slotCountRaw;
        } else {
          formState.slotDurationRaw = String(split.slotDuration);
          document.getElementById('mSchDurInput').value = formState.slotDurationRaw;
        }
        document.getElementById('mSchSyncCountBadge').textContent = '共 ' + split.slotCount + ' 段';
        document.getElementById('mSchSyncDurBadge').textContent = '每段 ' + split.slotDuration + ' 分钟';
        hintEl.innerHTML = '<div class="form-hint success">共 ' + split.totalMinutes + ' 分钟，拆为 ' + split.slotCount + ' 段（每段 ' + split.slotDuration + ' 分钟）</div>';
      } else {
        document.getElementById('mSchSyncCountBadge').textContent = '';
        document.getElementById('mSchSyncDurBadge').textContent = '';
        var fixBtnHtml = split.suggestEnd
          ? '<button type="button" class="btn btn-sm btn-soft-primary" id="mSchAutoFixEndBtn" style="margin-top:6px;">调整结束时间为 ' + split.suggestEnd.time + '（均分 ' + split.suggestEnd.count + ' 段）</button>'
          : '';
        hintEl.innerHTML = '<div class="form-hint danger">' + esc(split.error) + '</div>' + fixBtnHtml;
        var fixBtn = document.getElementById('mSchAutoFixEndBtn');
        if (fixBtn) {
          fixBtn.addEventListener('click', function () {
            formState.endTime = split.suggestEnd.time;
            document.getElementById('mSchEnd').value = split.suggestEnd.time;
            updatePreview();
          });
        }
      }

      var selectedProjects = formState.projectIds.map(window.AppStore.getProject).filter(Boolean);
      var distinctDurs = [];
      selectedProjects.forEach(function (p) { if (distinctDurs.indexOf(p.duration) === -1) distinctDurs.push(p.duration); });
      var durConflictWarn = distinctDurs.length > 1
        ? '<div class="field-error-text" style="color:#B45309;margin-bottom:8px;">所选项目标准时长不一致（' + distinctDurs.join(' / ') + ' 分钟），建议按时长分别排班。</div>'
        : '';

      var projCount = selectedProjects.length;
      var totalSlotsPerDay = split.valid ? (split.slots.length * projCount) : 0;
      var totalCapPerDay = (split.valid && capValid) ? (totalSlotsPerDay * cap) : 0;

      var perProjPriceHtml = selectedProjects.length ? '<div style="margin-bottom:10px;font-size:11.5px;color:#475569;">'
        + selectedProjects.map(function (p) {
          var pTxt = formState.customPriceEnabled
            ? (formState.customPriceRaw ? ('¥' + formState.customPriceRaw + '（自定义）') : '待填自定义价')
            : (p.price !== null && p.price !== undefined ? ('¥' + Number(p.price).toFixed(2)) : '门店报价');
          return '<div>· ' + esc(p.name) + '：' + pTxt + ' · ' + (split.valid ? (split.slots.length + ' 段 × ' + (capValid ? cap : '-') + ' 人') : '-') + '</div>';
        }).join('')
        + '</div>' : '';

      previewEl.innerHTML = ''
        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">'
        + '  <strong style="font-size:13.5px;color:#1E293B;">时段划分预览</strong>'
        + '  <span class="tag ' + (split.valid && capValid && projCount > 0 ? 'tag-green' : 'tag-red') + '">' + (split.valid && capValid && projCount > 0 ? '可保存' : '需调整') + '</span>'
        + '</div>'
        + durConflictWarn
        + '<div class="slot-preview-summary">'
        + '  <div class="slot-sum-box"><div class="slot-sum-num">' + (split.valid ? totalSlotsPerDay : '-') + '</div><div class="slot-sum-lbl">单日时段总数</div></div>'
        + '  <div class="slot-sum-box"><div class="slot-sum-num">' + (split.valid ? split.slotDuration + '分' : '-') + '</div><div class="slot-sum-lbl">每段时长</div></div>'
        + '  <div class="slot-sum-box"><div class="slot-sum-num">' + (split.valid && capValid && projCount > 0 ? totalCapPerDay : '-') + '</div><div class="slot-sum-lbl">单日总名额</div></div>'
        + '</div>'
        + perProjPriceHtml
        + (split.valid
          ? '<div class="slot-chip-list">' + split.slots.map(function (sl) {
            return '<div class="slot-chip-item"><div class="slot-chip-time">' + sl.range + '</div><div class="slot-chip-meta">' + sl.duration + '分钟 · 每项目 ' + (capValid ? cap : '-') + ' 名额</div></div>';
          }).join('') + '</div>'
          : '<div style="padding:24px 12px;text-align:center;color:#94A3B8;background:#FFFFFF;border-radius:8px;border:1px dashed #CBD5E1;">请调整营业时段与拆分参数</div>');

      if (saveBtn) {
        saveBtn.disabled = !split.valid || !capValid || projCount === 0;
      }
    }

    renderProjectCheckboxes();
    renderDateChips();
    updatePreview();

    var storeEl = document.getElementById('mSchStore');
    if (storeEl && storeEl.tagName === 'SELECT') {
      storeEl.addEventListener('change', function () {
        formState.storeId = Number(this.value);
        renderProjectCheckboxes();
        updatePreview();
      });
    }
    document.querySelectorAll('input[name="mSchType"]').forEach(function (r) {
      r.addEventListener('change', function () {
        formState.type = this.value;
        document.getElementById('mSchWeeksRow').style.display = this.value === 'cycle' ? '' : 'none';
        document.getElementById('mSchDatesRow').style.display = this.value === 'single' ? '' : 'none';
      });
    });
    document.querySelectorAll('[data-wk-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = this.getAttribute('data-wk-preset');
        var set = mode === 'work' ? [1, 2, 3, 4, 5] : (mode === 'weekend' ? [6, 0] : [1, 2, 3, 4, 5, 6, 0]);
        document.querySelectorAll('input[name="mSchWeek"]').forEach(function (c) { c.checked = set.indexOf(Number(c.value)) > -1; });
      });
    });
    document.getElementById('mSchAddDateBtn').addEventListener('click', function () {
      var val = document.getElementById('mSchDateInput').value;
      if (!val) return;
      if (val < today) { window.AppUI.toast('单日排班不能选择过去日期', 'warning'); return; }
      if (formState.singleDates.indexOf(val) === -1) {
        formState.singleDates.push(val);
        formState.singleDates.sort();
        renderDateChips();
      }
    });
    document.getElementById('mSchStart').addEventListener('change', function () { formState.startTime = this.value; updatePreview(); });
    document.getElementById('mSchEnd').addEventListener('change', function () { formState.endTime = this.value; updatePreview(); });
    document.querySelectorAll('[data-time-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = this.getAttribute('data-time-preset').split(',');
        formState.startTime = p[0]; formState.endTime = p[1];
        document.getElementById('mSchStart').value = p[0];
        document.getElementById('mSchEnd').value = p[1];
        updatePreview();
      });
    });
    document.querySelectorAll('[data-split-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        formState.inputMode = this.getAttribute('data-split-mode');
        document.querySelectorAll('[data-split-mode]').forEach(function (x) { x.classList.remove('active'); });
        this.classList.add('active');
        document.getElementById('splitDurationWrap').style.display = formState.inputMode === 'duration' ? 'block' : 'none';
        document.getElementById('splitCountWrap').style.display = formState.inputMode === 'count' ? 'block' : 'none';
        updatePreview();
      });
    });
    document.getElementById('mSchDurInput').addEventListener('input', function () { formState.slotDurationRaw = this.value; updatePreview(); });
    document.querySelectorAll('[data-dur-chip]').forEach(function (b) {
      b.addEventListener('click', function () {
        formState.slotDurationRaw = this.getAttribute('data-dur-chip');
        document.getElementById('mSchDurInput').value = formState.slotDurationRaw;
        updatePreview();
      });
    });
    document.getElementById('mSchCountInput').addEventListener('input', function () { formState.slotCountRaw = this.value; updatePreview(); });
    document.getElementById('mSchCap').addEventListener('input', function () { formState.capacityRaw = this.value; updatePreview(); });
    document.getElementById('mSchCustomPriceToggle').addEventListener('change', function () {
      formState.customPriceEnabled = this.checked;
      document.getElementById('mSchCustomPriceInput').disabled = !this.checked;
      updatePreview();
    });
    document.getElementById('mSchCustomPriceInput').addEventListener('input', function () { formState.customPriceRaw = this.value; updatePreview(); });

    document.getElementById('mSchSaveBtn').addEventListener('click', function () {
      // 保存时重新执行完整计算与权限复核（严禁绕过校验）
      if (!window.AppStore.isStoreAuthorized(formState.storeId)) {
        window.AppUI.toast('无该门店操作权限', 'error'); return;
      }
      var eligibleIds = getEligibleProjectsForStore(formState.storeId).map(function (p) { return p.id; });
      var validProjectIds = formState.projectIds.filter(function (pid) { return eligibleIds.indexOf(pid) > -1; });
      if (!validProjectIds.length) { window.AppUI.toast('请至少选择一个当前门店已上架项目', 'warning'); return; }

      var weeks = Array.prototype.slice.call(document.querySelectorAll('input[name="mSchWeek"]:checked')).map(function (c) { return Number(c.value); });
      if (formState.type === 'cycle' && !weeks.length) { window.AppUI.toast('请选择循环排班星期', 'warning'); return; }
      if (formState.type === 'single') {
        if (!formState.singleDates.length) { window.AppUI.toast('请至少添加一个单日排班日期', 'warning'); return; }
        if (formState.singleDates.some(function (dt) { return dt < today; })) {
          window.AppUI.toast('请先移除已过期的单日排班日期', 'warning'); return;
        }
      }

      var split = evaluateScheduleSplit(formState);
      if (!split.valid) { window.AppUI.toast(split.error, 'error'); return; }

      var cap = parseStrictInt(formState.capacityRaw);
      if (cap === null || cap < 1 || cap > 99) { window.AppUI.toast('每段名额须为 1 至 99 的整数', 'warning'); return; }

      var customPrice = null;
      if (formState.customPriceEnabled) {
        var cpRes = parseOptionalPrice(formState.customPriceRaw);
        if (!cpRes.ok || cpRes.empty) {
          window.AppUI.toast(cpRes.empty ? '开启自定义价格时请输入有效金额' : cpRes.error, 'warning');
          return;
        }
        customPrice = cpRes.value;
      }

      var status = document.getElementById('mSchStatus').checked ? 1 : 0;
      var now = window.AppStore.nowStr();
      var savedRule;

      if (isEdit) {
        item.storeId = formState.storeId;
        item.projectIds = validProjectIds;
        item.type = formState.type;
        item.weeks = weeks;
        item.singleDates = formState.singleDates.slice();
        item.startTime = formState.startTime;
        item.endTime = formState.endTime;
        item.slotCount = split.slotCount;
        item.slotDuration = split.slotDuration;
        item.capacity = cap;
        item.status = status;
        item.customPriceEnabled = formState.customPriceEnabled;
        item.customPrice = customPrice;
        item.updatedAt = now;
        savedRule = item;
      } else {
        savedRule = {
          id: window.AppStore.allocId('schedule'),
          orgName: st.currentOrg,
          storeId: formState.storeId,
          projectIds: validProjectIds,
          type: formState.type,
          weeks: weeks,
          singleDates: formState.singleDates.slice(),
          startTime: formState.startTime,
          endTime: formState.endTime,
          slotCount: split.slotCount,
          slotDuration: split.slotDuration,
          capacity: cap,
          status: status,
          customPriceEnabled: formState.customPriceEnabled,
          customPrice: customPrice,
          createdAt: now,
          updatedAt: now
        };
        st.projectSchedules.unshift(savedRule);
      }

      if (!persist()) return;
      var toastMsg = '已保存';
      var toastType = 'success';
      if (document.getElementById('mSchAutoGenChk').checked && savedRule.status === 1) {
        var genDays = Number(document.getElementById('mSchAutoGenDays').value) || 7;
        var rep = generateSlotsForRules([savedRule], genDays);
        var fb = formatGenReportToast(rep);
        toastMsg = '排班已保存，' + fb.msg;
        toastType = fb.type;
      }

      window.AppUI.closeModal(true);
      renderSchedule();
      window.AppUI.toast(toastMsg, toastType);
    });
  }

  // =========================================================================
  // 4. 生效排班（共用筛选日历、已约严格保护、按筛选门店生成时段）
  // =========================================================================
  function filterEffectiveBase(slots, authStoreIds) {
    return slots.filter(function (e) {
      if (authStoreIds.indexOf(Number(e.storeId)) === -1) return false;
      if (ui.effStatus === '1' && e.status !== 1) return false;
      if (ui.effStatus === '0' && e.status !== 0) return false;
      if (ui.effStoreId !== 'all' && e.storeId !== Number(ui.effStoreId)) return false;
      if (ui.effProjectId !== 'all' && e.projectId !== Number(ui.effProjectId)) return false;
      if (ui.effSearch) {
        var kw = ui.effSearch.toLowerCase();
        var proj = window.AppStore.getProject(e.projectId);
        var pName = proj ? proj.name.toLowerCase() : '';
        if (pName.indexOf(kw) === -1 && e.date.indexOf(kw) === -1 && e.timeRange.indexOf(kw) === -1) return false;
      }
      return true;
    });
  }

  function renderEffective() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    if (ui.effStoreId !== 'all' && authStoreIds.indexOf(Number(ui.effStoreId)) === -1) ui.effStoreId = 'all';

    var today = window.AppStore.getBeijingToday();
    var tomorrow = window.AppStore.addDaysIso(today, 1);
    var day2 = window.AppStore.addDaysIso(today, 2);
    var weekEnd = window.AppStore.addDaysIso(today, 6);

    var scopedAll = st.effectiveSlots.filter(function (e) { return authStoreIds.indexOf(Number(e.storeId)) > -1; });
    var baseFiltered = filterEffectiveBase(st.effectiveSlots, authStoreIds);

    var list = baseFiltered.filter(function (e) {
      if (ui.effDateMode === 'today' && e.date !== today) return false;
      if (ui.effDateMode === 'tomorrow' && e.date !== tomorrow) return false;
      if (ui.effDateMode === 'day2' && e.date !== day2) return false;
      if (ui.effDateMode === 'week' && (e.date < today || e.date > weekEnd)) return false;
      if (ui.effDateMode === 'custom' && ui.effCustomDate && e.date !== ui.effCustomDate) return false;
      return true;
    }).sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.timeRange < b.timeRange ? -1 : 1;
    });

    var visibleIds = list.map(function (e) { return e.id; });
    ui.effSelected = ui.effSelected.filter(function (id) { return visibleIds.indexOf(id) > -1; });

    // 日历与列表完全共用 baseFiltered，区分已停用、约满、未排班
    var calDaysHtml = '';
    for (var i = 0; i < 7; i++) {
      var dt = window.AppStore.addDaysIso(today, i);
      var daySlots = baseFiltered.filter(function (s) { return s.date === dt; });
      var enabledSlots = daySlots.filter(function (s) { return s.status === 1; });
      var disabledCnt = daySlots.length - enabledSlots.length;
      var bookedSum = daySlots.reduce(function (acc, s) { return acc + (s.capacity - s.remaining); }, 0);
      var remSum = enabledSlots.reduce(function (acc, s) { return acc + s.remaining; }, 0);
      var capSum = daySlots.reduce(function (acc, s) { return acc + s.capacity; }, 0);

      var dayStatusText = '';
      if (!daySlots.length) dayStatusText = '<span style="color:#94A3B8;">未排班</span>';
      else if (enabledSlots.length === 0) dayStatusText = '<span style="color:#64748B;">已停用（' + disabledCnt + '）</span>';
      else if (remSum === 0) dayStatusText = '<span style="color:#DC2626;font-weight:600;">约满（' + bookedSum + '/' + capSum + '）</span>';
      else dayStatusText = daySlots.length + '段 · 已约 <strong style="color:' + (bookedSum > 0 ? '#D97706' : '#15803D') + ';">' + bookedSum + '</strong>/' + capSum;

      var isAct = (ui.effDateMode === 'custom' && ui.effCustomDate === dt)
        || (ui.effDateMode === 'today' && i === 0)
        || (ui.effDateMode === 'tomorrow' && i === 1)
        || (ui.effDateMode === 'day2' && i === 2);

      calDaysHtml += '<div class="cal-day-card' + (isAct ? ' active' : '') + '" data-cal-date="' + dt + '">'
        + '<div class="cal-day-top"><span>' + dt.slice(5) + (i === 0 ? ' 今天' : '') + '</span><span style="color:#64748B;font-weight:500;">' + WEEK_LABELS[window.AppStore.weekdayOfIso(dt)] + '</span></div>'
        + '<div class="cal-day-meta">' + dayStatusText + '</div>'
        + '</div>';
    }

    var rowsHtml = list.length ? list.map(function (e) {
      var proj = window.AppStore.getProject(e.projectId);
      var booked = e.capacity - e.remaining;
      var checked = ui.effSelected.indexOf(e.id) > -1;
      var priceTxt = (e.price !== null && e.price !== undefined) ? ('¥' + Number(e.price).toFixed(2)) : '<span style="color:#64748B;">门店报价</span>';

      return '<tr>'
        + '<td class="col-center"><input type="checkbox" data-eff-chk="' + e.id + '" ' + (checked ? 'checked' : '') + '></td>'
        + '<td>' + esc(window.AppStore.getStoreName(e.storeId)) + '</td>'
        + '<td><strong>' + esc(proj ? proj.name : ('项目 #' + e.projectId)) + '</strong></td>'
        + '<td style="white-space:nowrap;">' + esc(e.date) + '</td>'
        + '<td style="white-space:nowrap;font-weight:600;">' + esc(e.timeRange) + '</td>'
        + '<td class="col-center"><strong>' + e.capacity + '</strong></td>'
        + '<td class="col-center">'
        + '  <span style="font-weight:700;color:' + (e.remaining === 0 ? '#DC2626' : '#15803D') + ';">' + e.remaining + '</span>'
        + (booked > 0 ? ' <span class="tag tag-amber">已约 ' + booked + ' 人</span>' : ' <span class="tag tag-gray">未约</span>')
        + '</td>'
        + '<td class="col-center"><label class="switch"><input type="checkbox" data-eff-status="' + e.id + '" ' + (e.status ? 'checked' : '') + '><span class="switch-slider"></span></label></td>'
        + '<td style="white-space:nowrap;">' + priceTxt + '</td>'
        + '<td style="white-space:nowrap;color:#64748B;">' + esc(e.updatedAt) + '</td>'
        + '<td style="white-space:nowrap;"><div class="row-actions">'
        + '  <button type="button" class="btn btn-sm btn-outline" data-eff-edit="' + e.id + '">编辑</button>'
        + '  <button type="button" class="btn btn-sm btn-outline" style="color:#DC2626;border-color:#FECACA;" data-eff-del="' + e.id + '">删除</button>'
        + '</div></td></tr>';
    }).join('') : '<tr><td colspan="11" class="empty-cell">当前筛选条件下暂无生效时段</td></tr>';

    var scopedProjects = st.projectTemplates.filter(function (p) {
      return (p.storeIds || []).some(function (sid) { return authStoreIds.indexOf(sid) > -1; });
    });

    root.innerHTML = renderSubNav('project_effective')
      + '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill' + (ui.effStatus === 'all' ? ' active' : '') + '" data-eff-tab="all">全部 <span class="pill-count">' + scopedAll.length + '</span></button>'
      + '    <button type="button" class="status-pill' + (ui.effStatus === '1' ? ' active' : '') + '" data-eff-tab="1">启用</button>'
      + '    <button type="button" class="status-pill' + (ui.effStatus === '0' ? ' active' : '') + '" data-eff-tab="0">停用</button>'
      + '  </div>'
      + '  <div class="date-strip">'
      + '    <button type="button" class="date-pill' + (ui.effDateMode === 'all' ? ' active' : '') + '" data-date-mode="all">全部日期</button>'
      + '    <button type="button" class="date-pill' + (ui.effDateMode === 'today' ? ' active' : '') + '" data-date-mode="today">今天 (' + today.slice(5) + ')</button>'
      + '    <button type="button" class="date-pill' + (ui.effDateMode === 'tomorrow' ? ' active' : '') + '" data-date-mode="tomorrow">明天 (' + tomorrow.slice(5) + ')</button>'
      + '    <button type="button" class="date-pill' + (ui.effDateMode === 'day2' ? ' active' : '') + '" data-date-mode="day2">后天 (' + day2.slice(5) + ')</button>'
      + '    <button type="button" class="date-pill' + (ui.effDateMode === 'week' ? ' active' : '') + '" data-date-mode="week">近 7 天</button>'
      + '    <input type="date" class="form-control rect" id="effDateInput" value="' + esc(ui.effCustomDate) + '" style="height:30px;">'
      + '    <button type="button" class="btn btn-sm btn-outline" id="effToggleCalBtn" style="margin-left:auto;">' + (ui.effShowCalendar ? '收起日历' : '展开日历') + '</button>'
      + '  </div>'
      + (ui.effShowCalendar ? '<div class="effective-cal-grid">' + calDaysHtml + '</div>' : '')
      + '  <div class="table-toolbar">'
      + '    <div class="toolbar-left">'
      + '      <button type="button" class="btn btn-blue-vivid" id="effGenerateBtn">生成时段</button>'
      + '      <button type="button" class="btn btn-edit" id="effEditSelBtn" ' + (ui.effSelected.length !== 1 ? 'disabled' : '') + '>' + window.AppIcons.get('edit') + ' 编辑</button>'
      + '      <button type="button" class="btn btn-danger" id="effDelSelBtn" ' + (!ui.effSelected.length ? 'disabled' : '') + '>' + window.AppIcons.get('trash') + ' 删除</button>'
      + '    </div>'
      + '    <div class="toolbar-right">'
      + (authStores.length > 1
        ? '<select class="form-select" id="effStoreFilter"><option value="all">全部授权门店</option>'
          + authStores.map(function (s) { return '<option value="' + s.id + '" ' + (String(ui.effStoreId) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + '</option>'; }).join('')
          + '</select>'
        : '')
      + '      <select class="form-select" id="effProjFilter"><option value="all">全部项目</option>'
      + scopedProjects.map(function (p) { return '<option value="' + p.id + '" ' + (String(ui.effProjectId) === String(p.id) ? 'selected' : '') + '>' + esc(p.name) + '</option>'; }).join('')
      + '      </select>'
      + '      <input type="text" class="form-control" id="effSearchInput" value="' + esc(ui.effSearch) + '" placeholder="搜索项目或时段" style="width:160px;">'
      + '    </div>'
      + '  </div>'
      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table">'
      + '      <thead><tr><th class="col-center" style="width:36px;"><input type="checkbox" id="effChkAll"></th><th>门店</th><th>项目</th><th>日期</th><th>时段</th><th class="col-center">总名额</th><th class="col-center">剩余名额</th><th class="col-center">状态</th><th>价格</th><th>更新时间</th><th>操作</th></tr></thead>'
      + '      <tbody>' + rowsHtml + '</tbody>'
      + '    </table>'
      + '  </div>'
      + '  <div class="table-footer"><span>' + tableCountText(list.length) + '</span></div>'
      + '</div>';

    bindSubNav();
    root.querySelectorAll('[data-eff-tab]').forEach(function (b) {
      b.addEventListener('click', function () { ui.effStatus = this.getAttribute('data-eff-tab'); ui.effSelected = []; renderEffective(); });
    });
    root.querySelectorAll('[data-date-mode]').forEach(function (b) {
      b.addEventListener('click', function () { ui.effDateMode = this.getAttribute('data-date-mode'); ui.effCustomDate = ''; ui.effSelected = []; renderEffective(); });
    });
    document.getElementById('effDateInput').addEventListener('change', function () {
      ui.effCustomDate = this.value;
      ui.effDateMode = this.value ? 'custom' : 'all';
      ui.effSelected = [];
      renderEffective();
    });
    document.getElementById('effToggleCalBtn').addEventListener('click', function () { ui.effShowCalendar = !ui.effShowCalendar; renderEffective(); });
    root.querySelectorAll('[data-cal-date]').forEach(function (c) {
      c.addEventListener('click', function () {
        ui.effCustomDate = this.getAttribute('data-cal-date');
        ui.effDateMode = 'custom';
        ui.effSelected = [];
        renderEffective();
      });
    });
    var effStoreEl = document.getElementById('effStoreFilter');
    if (effStoreEl) effStoreEl.addEventListener('change', function () { ui.effStoreId = this.value; ui.effSelected = []; renderEffective(); });
    document.getElementById('effProjFilter').addEventListener('change', function () { ui.effProjectId = this.value; ui.effSelected = []; renderEffective(); });
    window.AppUI.bindSearchInput(document.getElementById('effSearchInput'), function (val) { ui.effSearch = val; renderEffective(); });

    document.getElementById('effGenerateBtn').addEventListener('click', openGenerateEffectiveModal);
    document.getElementById('effEditSelBtn').addEventListener('click', function () {
      if (ui.effSelected.length !== 1) return;
      var slot = scopedAll.filter(function (x) { return x.id === ui.effSelected[0]; })[0];
      if (slot) openEditEffectiveModal(slot);
    });
    document.getElementById('effDelSelBtn').addEventListener('click', function () { attemptDeleteEffective(ui.effSelected.slice()); });
    document.getElementById('effChkAll').addEventListener('change', function () {
      ui.effSelected = this.checked ? visibleIds.slice() : [];
      renderEffective();
    });
    root.querySelectorAll('[data-eff-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-eff-chk'));
        if (this.checked) { if (ui.effSelected.indexOf(id) === -1) ui.effSelected.push(id); }
        else { ui.effSelected = ui.effSelected.filter(function (x) { return x !== id; }); }
        renderEffective();
      });
    });
    root.querySelectorAll('[data-eff-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var slot = scopedAll.filter(function (x) { return x.id === Number(b.getAttribute('data-eff-edit')); })[0];
        if (slot) openEditEffectiveModal(slot);
      });
    });
    root.querySelectorAll('[data-eff-del]').forEach(function (b) {
      b.addEventListener('click', function () { attemptDeleteEffective([Number(b.getAttribute('data-eff-del'))]); });
    });

    root.querySelectorAll('[data-eff-status]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var slot = scopedAll.filter(function (x) { return x.id === Number(sw.getAttribute('data-eff-status')); })[0];
        if (!slot) return;
        var booked = slot.capacity - slot.remaining;
        if (!this.checked && booked > 0) {
          this.checked = true;
          window.AppUI.openModal({
            title: '确认关闭预约时段',
            size: 'sm',
            trackDirty: false,
            body: '<div style="line-height:1.65;color:#334155;">关闭后仅停止新用户预约，已预约的 ' + booked + ' 位用户不受影响，是否确认关闭 ' + esc(slot.date + ' ' + slot.timeRange) + '？</div>',
            footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
              + '<button type="button" class="btn btn-amber" id="confirmCloseBookedBtn">确认关闭</button>'
          });
          document.getElementById('confirmCloseBookedBtn').addEventListener('click', function () {
            slot.status = 0;
            slot.updatedAt = window.AppStore.nowStr();
            if (!persist()) return;
            window.AppUI.closeModal(true);
            renderEffective();
            window.AppUI.toast('已停止该时段新增预约，已预约订单不受影响', 'warning');
          });
          return;
        }
        slot.status = this.checked ? 1 : 0;
        slot.updatedAt = window.AppStore.nowStr();
        if (persist()) {
          renderEffective();
          window.AppUI.toast(slot.status ? '已启用该时段' : '已停用该时段', 'success');
        }
      });
    });
  }

  function attemptDeleteEffective(ids) {
    var st = window.AppStore.getState();
    var authStoreIds = window.AppStore.getAuthorizedStoreIds();
    var targets = st.effectiveSlots.filter(function (s) {
      return ids.indexOf(s.id) > -1 && authStoreIds.indexOf(Number(s.storeId)) > -1;
    });
    var bookedSlots = targets.filter(function (s) { return (s.capacity - s.remaining) > 0; });
    if (bookedSlots.length) {
      var first = bookedSlots[0];
      var msg = bookedSlots.length === 1
        ? ('该时段已有 ' + (first.capacity - first.remaining) + ' 人预约，无法删除。如需停止新预约，请关闭状态开关。')
        : ('所选记录中有 ' + bookedSlots.length + ' 个时段存在有效预约，无法删除。');
      window.AppUI.toast(msg, 'error');
      return;
    }
    var delIds = targets.map(function (t) { return t.id; });
    st.effectiveSlots = st.effectiveSlots.filter(function (s) { return delIds.indexOf(s.id) === -1; });
    ui.effSelected = [];
    if (persist()) {
      renderEffective();
      window.AppUI.toast('已删除 ' + delIds.length + ' 条时段', 'success');
    }
  }

  function openEditEffectiveModal(slot) {
    var proj = window.AppStore.getProject(slot.projectId);
    var booked = slot.capacity - slot.remaining;
    var priceInit = (slot.price !== null && slot.price !== undefined) ? Number(slot.price).toFixed(2) : '';

    window.AppUI.openModal({
      title: '编辑生效时段',
      size: 'sm',
      body: ''
        + '<div style="background:#F8FAFD;border:1px solid #E6ECF5;border-radius:9px;padding:10px 12px;margin-bottom:14px;font-size:12.5px;">'
        + '  <div><strong>' + esc(proj ? proj.name : '') + '</strong> · ' + esc(window.AppStore.getStoreName(slot.storeId)) + '</div>'
        + '  <div style="color:#64748B;margin-top:3px;">' + esc(slot.date + ' ' + slot.timeRange) + ' ｜ 当前已预约：<strong>' + booked + ' 人</strong></div>'
        + '</div>'
        + '<div class="form-row"><div class="form-label-cell"><span class="req-star">*</span>总名额：</div>'
        + '  <div><input type="text" inputmode="numeric" class="form-control rect" id="mEffCapInput" value="' + slot.capacity + '" style="width:100%;">'
        + '  <div class="field-error-text" id="errEffCap" style="display:none;"></div></div></div>'
        + '<div class="form-row"><div class="form-label-cell">价格（元）：</div>'
        + '  <div><input type="text" inputmode="decimal" class="form-control rect" id="mEffPriceInput" value="' + esc(priceInit) + '" placeholder="留空表示门店报价" style="width:100%;">'
        + '  <div class="field-error-text" id="errEffPrice" style="display:none;"></div></div></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="mEffSaveBtn">保存</button>'
    });

    document.getElementById('mEffSaveBtn').addEventListener('click', function () {
      var cap = parseStrictInt(document.getElementById('mEffCapInput').value);
      var priceRes = parseOptionalPrice(document.getElementById('mEffPriceInput').value);
      var errCap = document.getElementById('errEffCap');
      var errPrice = document.getElementById('errEffPrice');
      errCap.style.display = 'none';
      errPrice.style.display = 'none';

      if (cap === null || cap < 1 || cap > 99) {
        errCap.textContent = '总名额须为 1 至 99 的整数';
        errCap.style.display = 'block';
        return;
      }
      if (cap < booked) {
        errCap.textContent = '该时段已有 ' + booked + ' 人预约，名额不能少于 ' + booked + ' 人';
        errCap.style.display = 'block';
        return;
      }
      if (!priceRes.ok) {
        errPrice.textContent = priceRes.error;
        errPrice.style.display = 'block';
        return;
      }

      slot.capacity = cap;
      slot.remaining = cap - booked;
      slot.price = priceRes.empty ? null : priceRes.value;
      slot.updatedAt = window.AppStore.nowStr();
      if (!persist()) return;
      window.AppUI.closeModal(true);
      renderEffective();
      window.AppUI.toast('已保存', 'success');
    });
  }

  function openGenerateEffectiveModal() {
    var st = window.AppStore.getState();
    var authStores = window.AppStore.getAuthorizedStores();
    var authStoreIds = authStores.map(function (s) { return s.id; });
    // 严格继承当前筛选门店与项目，不越界生成未筛选门店
    var defaultStoreScope = ui.effStoreId !== 'all' ? Number(ui.effStoreId) : (authStores.length === 1 ? authStores[0].id : 'all');

    function getMatchingRules(storeScope) {
      return st.projectSchedules.filter(function (s) {
        if (s.status !== 1 || authStoreIds.indexOf(Number(s.storeId)) === -1) return false;
        if (storeScope !== 'all' && s.storeId !== Number(storeScope)) return false;
        if (ui.effProjectId !== 'all' && (s.projectIds || []).indexOf(Number(ui.effProjectId)) === -1) return false;
        return true;
      });
    }

    var storeOpts = (authStores.length > 1 ? '<option value="all" ' + (defaultStoreScope === 'all' ? 'selected' : '') + '>全部授权门店</option>' : '')
      + authStores.map(function (s) { return '<option value="' + s.id + '" ' + (String(defaultStoreScope) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + '</option>'; }).join('');

    window.AppUI.openModal({
      title: '生成时段',
      size: 'sm',
      trackDirty: false,
      body: ''
        + '<div class="form-row"><div class="form-label-cell">适用门店：</div><div><select class="form-select rect" id="mGenStoreSel" style="width:100%;">' + storeOpts + '</select></div></div>'
        + '<div class="form-row"><div class="form-label-cell">生成范围：</div><div><select class="form-select rect" id="mGenDaysSel" style="width:100%;"><option value="7">未来 7 天</option><option value="14">未来 14 天</option><option value="30">未来 30 天</option></select></div></div>'
        + '<div id="mGenSummaryBox" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;font-size:12px;color:#475569;line-height:1.6;"></div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-blue-vivid" id="mGenConfirmBtn">生成时段</button>'
    });

    function refreshGenSummary() {
      var scopeVal = document.getElementById('mGenStoreSel').value;
      var days = Number(document.getElementById('mGenDaysSel').value) || 7;
      var matched = getMatchingRules(scopeVal);
      var today = window.AppStore.getBeijingToday();
      var end = window.AppStore.addDaysIso(today, days - 1);
      var storeLabel = scopeVal === 'all' ? ('全部授权门店（' + authStores.length + ' 家）') : window.AppStore.getStoreName(Number(scopeVal));
      document.getElementById('mGenSummaryBox').innerHTML = ''
        + '<div>目标门店：<strong>' + esc(storeLabel) + '</strong></div>'
        + '<div>日期范围：' + today + ' 至 ' + end + '</div>'
        + '<div>生效排班规则：<strong>' + matched.length + ' 条</strong>（已存在、过期或冲突时段将自动跳过）</div>';
      document.getElementById('mGenConfirmBtn').disabled = matched.length === 0;
    }

    refreshGenSummary();
    document.getElementById('mGenStoreSel').addEventListener('change', refreshGenSummary);
    document.getElementById('mGenDaysSel').addEventListener('change', refreshGenSummary);

    document.getElementById('mGenConfirmBtn').addEventListener('click', function () {
      var scopeVal = document.getElementById('mGenStoreSel').value;
      var days = Number(document.getElementById('mGenDaysSel').value) || 7;
      var matched = getMatchingRules(scopeVal);
      var rep = generateSlotsForRules(matched, days);
      window.AppUI.closeModal(true);
      renderEffective();
      var fb = formatGenReportToast(rep);
      window.AppUI.toast(fb.msg, fb.type);
    });
  }

  return {
    evaluateScheduleSplit: evaluateScheduleSplit,
    generateSlotsForRules: generateSlotsForRules,
    renderCategory: renderCategory,
    renderTemplate: renderTemplate,
    renderSchedule: renderSchedule,
    renderEffective: renderEffective
  };
})();
