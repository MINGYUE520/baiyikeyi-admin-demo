/* =========================================================
   用户评价管理（多门店隔离、只读原评、公开回复与回访备注分离）
   ========================================================= */
window.ReviewModule = (function () {
  var ui = {
    tab: 'all', // all | good | low | featured | hidden
    storeId: 'all',
    doctorId: 'all',
    doctorQuery: '',
    doctorDropdownOpen: false,
    doctorActiveIdx: -1,
    search: '',
    selectedIds: []
  };

  // 中性可编辑回复草稿，不编造已处理或当天回电承诺
  var REPLY_DRAFTS = [
    {
      label: '致谢',
      text: '感谢您的评价，祝您生活顺心。'
    },
    {
      label: '致歉',
      text: '感谢您的反馈，给您带来不便深表歉意。'
    },
    {
      label: '已记录',
      text: '感谢您的反馈，我们已记录您提出的问题，门店人员将尽快核实。'
    }
  ];

  function esc(str) {
    return window.AppUI.esc(str);
  }

  function renderStars(score) {
    var html = '<span class="star-rating ' + (score <= 3 ? 'low' : '') + '">';
    for (var i = 1; i <= 5; i++) {
      html += '<span style="opacity:' + (i <= score ? '1' : '0.24') + ';">★</span>';
    }
    html += ' <span style="margin-left:3px;font-size:12px;">' + score + '分</span></span>';
    return html;
  }

  function getScopedDoctors() {
    var st = window.AppStore.getState();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    return (st.doctors || []).filter(function (d) {
      if (allowedIds.indexOf(Number(d.storeId)) === -1) return false;
      if (ui.storeId !== 'all' && Number(d.storeId) !== Number(ui.storeId)) return false;
      return true;
    });
  }

  function normalizeFilters() {
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    if (allowedIds.length === 1) {
      ui.storeId = String(allowedIds[0]);
    } else if (ui.storeId !== 'all' && allowedIds.indexOf(Number(ui.storeId)) === -1) {
      ui.storeId = 'all';
    }
    if (ui.doctorId !== 'all') {
      var scopedDocs = getScopedDoctors();
      var exists = scopedDocs.some(function (d) { return String(d.id) === String(ui.doctorId); });
      if (!exists) {
        ui.doctorId = 'all';
        ui.doctorQuery = '';
      }
    }
  }

  function getAuthorizedReviews() {
    var st = window.AppStore.getState();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    return (st.reviews || []).filter(function (r) {
      if (allowedIds.indexOf(Number(r.storeId)) === -1) return false;
      if (ui.storeId !== 'all' && Number(r.storeId) !== Number(ui.storeId)) return false;
      return true;
    });
  }

  function getTargetDisplay(r) {
    if (r.targetType === 'doctor' && r.doctorId) {
      var doc = window.AppStore.getDoctor(r.doctorId);
      if (doc) {
        return {
          title: doc.name,
          sub: doc.title + (doc.dept ? (' · ' + doc.dept) : ''),
          badge: ''
        };
      }
    }
    if (r.targetType === 'store') {
      return {
        title: r.targetName || window.AppStore.getStoreName(r.storeId),
        sub: '门店评价',
        badge: '门店'
      };
    }
    if (r.targetType === 'project') {
      return {
        title: r.targetName || '预约项目',
        sub: '项目评价',
        badge: '项目'
      };
    }
    return {
      title: r.targetName || '未关联对象',
      sub: '',
      badge: ''
    };
  }

  function getFilteredList(baseList) {
    var list = (baseList || getAuthorizedReviews()).filter(function (r) {
      if (ui.tab === 'good' && r.rating < 4) return false;
      if (ui.tab === 'low' && r.rating > 3) return false;
      if (ui.tab === 'featured' && (!r.isFeatured || r.isHidden || !r.status)) return false;
      if (ui.tab === 'hidden' && !r.isHidden) return false;
      if (ui.doctorId !== 'all') {
        if (r.targetType !== 'doctor' || Number(r.doctorId) !== Number(ui.doctorId)) return false;
      }
      if (ui.search) {
        var kw = ui.search.toLowerCase();
        var target = getTargetDisplay(r);
        var hay = [
          r.userName, r.content, r.publicReply,
          target.title, target.sub, window.AppStore.getStoreName(r.storeId)
        ].join(' ').toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (b.sort !== a.sort) return b.sort - a.sort;
      return b.id - a.id;
    });

    // 清理所有不可见的勾选，防止跨门店或筛选后误操作
    var visibleMap = {};
    list.forEach(function (item) { visibleMap[item.id] = true; });
    ui.selectedIds = ui.selectedIds.filter(function (id) { return Boolean(visibleMap[id]); });

    return list;
  }

  function followUpLabel(code) {
    if (code === 'done') return '已回访';
    if (code === 'pending') return '待回访';
    return '无需回访';
  }

  function buildThumbHtml(r) {
    var imgs = (r.images || []).filter(window.AppStore.isSafeImageSrc);
    if (!imgs.length) return '';
    return '<div class="review-thumb-list" style="margin-top:6px;">'
      + imgs.map(function (src, i) {
        return '<img src="' + esc(src) + '" alt="评价图片" class="review-thumb" data-rev-img="' + r.id + '" data-rev-img-idx="' + i + '" title="点击查看大图">';
      }).join('')
      + '</div>';
  }

  function attachBrokenImageFallback(container) {
    if (!container) return;
    container.querySelectorAll('img.review-thumb, img.review-modal-thumb').forEach(function (img) {
      img.addEventListener('error', function () {
        var ph = document.createElement('span');
        ph.className = 'img-broken-fallback';
        ph.textContent = '图片失效';
        if (this.parentNode) this.parentNode.replaceChild(ph, this);
      });
    });
  }

  function render() {
    var root = document.getElementById('pageViewport');
    if (!root) return;
    normalizeFilters();

    var acct = window.AppStore.getActiveAccount();
    var allowedStores = window.AppStore.getAuthorizedStores();
    var baseList = getAuthorizedReviews();
    var list = getFilteredList(baseList);

    var total = baseList.length;
    var goodCnt = baseList.filter(function (r) { return r.rating >= 4; }).length;
    var goodRate = total ? Math.round((goodCnt / total) * 100) : 0;
    var lowTotalCnt = baseList.filter(function (r) { return r.rating <= 3; }).length;
    var lowPendingFollowCnt = baseList.filter(function (r) { return r.rating <= 3 && r.followUpStatus !== 'done'; }).length;
    var featuredCnt = baseList.filter(function (r) { return r.isFeatured && !r.isHidden && r.status === 1; }).length;
    var hiddenCnt = baseList.filter(function (r) { return r.isHidden; }).length;
    var repliedCnt = baseList.filter(function (r) { return Boolean(r.publicReply); }).length;

    var scopedDocs = getScopedDoctors();
    var selectedDoctorObj = ui.doctorId !== 'all'
      ? scopedDocs.filter(function (d) { return String(d.id) === String(ui.doctorId); })[0] || null
      : null;
    var docInputVal = ui.doctorDropdownOpen
      ? ui.doctorQuery
      : (selectedDoctorObj ? (selectedDoctorObj.name + ' · ' + selectedDoctorObj.title) : '');

    var filteredDocs = scopedDocs.filter(function (d) {
      if (!ui.doctorQuery) return true;
      var q = ui.doctorQuery.toLowerCase();
      return (d.name + d.title + d.dept).toLowerCase().indexOf(q) > -1;
    });

    var rowsHtml = list.length ? list.map(function (r) {
      var target = getTargetDisplay(r);
      var checked = ui.selectedIds.indexOf(r.id) > -1;
      var canFeature = !r.isHidden && r.status === 1;
      var featuredChecked = Boolean(r.isFeatured && canFeature);

      var replyTag = r.publicReply
        ? '<span class="tag tag-blue">已回复</span>'
        : (r.rating <= 3 ? '<span class="tag tag-amber">待回复</span>' : '');
      var followTag = r.followUpStatus === 'pending'
        ? '<span class="tag tag-red">待回访</span>'
        : (r.followUpStatus === 'done' ? '<span class="tag tag-green">已回访</span>' : '');

      return '<tr>'
        + '<td class="col-center"><input type="checkbox" data-rev-chk="' + r.id + '" ' + (checked ? 'checked' : '') + ' aria-label="选择评价"></td>'
        + '<td><div style="font-weight:600;">' + esc(window.AppStore.getStoreName(r.storeId)) + '</div></td>'
        + '<td style="white-space:nowrap;">'
        + '  <div><strong>' + esc(target.title) + '</strong>' + (target.badge ? ' <span class="tag tag-gray">' + esc(target.badge) + '</span>' : '') + '</div>'
        + (target.sub ? '  <div style="font-size:11px;color:#64748B;">' + esc(target.sub) + '</div>' : '')
        + '</td>'
        + '<td style="white-space:nowrap;">' + esc(r.userName) + '</td>'
        + '<td>' + renderStars(r.rating) + (r.rating <= 3 ? '<div style="margin-top:3px;"><span class="tag tag-red">低分</span></div>' : '') + '</td>'
        + '<td style="max-width:300px;">'
        + '  <div style="line-height:1.5;color:#1E293B;overflow-wrap:anywhere;">' + esc(r.content) + '</div>'
        + buildThumbHtml(r)
        + '  <div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap;">' + replyTag + followTag + '</div>'
        + '</td>'
        + '<td style="white-space:nowrap;color:#64748B;font-size:12px;">' + esc(r.createdAt) + '</td>'
        + '<td style="white-space:nowrap;">'
        + '  <div style="display:flex;align-items:center;gap:6px;">'
        + '    <label class="switch"><input type="checkbox" data-rev-visible="' + r.id + '" ' + (!r.isHidden ? 'checked' : '') + ' aria-label="公开显示"><span class="switch-slider"></span></label>'
        + '    <span class="tag ' + (!r.isHidden ? 'tag-green' : 'tag-gray') + '">' + (!r.isHidden ? '公开显示' : '已隐藏') + '</span>'
        + '  </div>'
        + '</td>'
        + '<td class="col-center">'
        + '  <label class="switch" title="' + (canFeature ? '设为精选' : '已隐藏或停用的评价不可设为精选') + '">'
        + '    <input type="checkbox" data-rev-featured="' + r.id + '" ' + (featuredChecked ? 'checked' : '') + (!canFeature ? ' disabled' : '') + ' aria-label="精选">'
        + '    <span class="switch-slider"></span>'
        + '  </label>'
        + '</td>'
        + '<td class="col-center" style="white-space:nowrap;">'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" data-rev-edit="' + r.id + '">详情</button>'
        + '</td>'
        + '</tr>';
    }).join('') : '<tr><td colspan="10" class="empty-cell">暂无符合条件的评价记录</td></tr>';

    var footerCountText = list.length
      ? ('显示第 1 到第 ' + list.length + ' 条，共 ' + list.length + ' 条记录')
      : '共 0 条记录';

    var storeSelectHtml = allowedStores.length > 1
      ? '<select class="form-select" id="revStoreFilter" aria-label="按门店筛选"><option value="all">全部授权门店</option>'
        + allowedStores.map(function (s) {
          return '<option value="' + s.id + '" ' + (String(ui.storeId) === String(s.id) ? 'selected' : '') + '>' + esc(s.name) + '</option>';
        }).join('') + '</select>'
      : '<span class="tag tag-blue">' + esc(allowedStores[0] ? allowedStores[0].name : '-') + '</span>';

    var allChecked = list.length > 0 && ui.selectedIds.length === list.length;

    root.innerHTML = ''
      + '<div class="review-kpi-strip">'
      + '  <div class="review-kpi-box"><div class="review-kpi-num">' + total + '</div><div class="review-kpi-lbl">评价总数</div></div>'
      + '  <div class="review-kpi-box"><div class="review-kpi-num" style="color:#15803D;">' + goodRate + '%</div><div class="review-kpi-lbl">好评率（4-5分）</div></div>'
      + '  <div class="review-kpi-box ' + (lowPendingFollowCnt > 0 ? 'alert' : '') + '"><div class="review-kpi-num">' + lowPendingFollowCnt + ' <span style="font-size:12px;font-weight:500;">/ ' + lowTotalCnt + '</span></div><div class="review-kpi-lbl">待回访低分评价（≤3分）</div></div>'
      + '  <div class="review-kpi-box"><div class="review-kpi-num" style="color:#2563EB;">' + featuredCnt + '</div><div class="review-kpi-lbl">精选评价</div></div>'
      + '  <div class="review-kpi-box"><div class="review-kpi-num">' + repliedCnt + ' / ' + total + '</div><div class="review-kpi-lbl">已公开回复</div></div>'
      + '</div>'

      + '<div class="admin-card">'
      + '  <div class="status-pills">'
      + '    <button type="button" class="status-pill ' + (ui.tab === 'all' ? 'active' : '') + '" data-rev-tab="all">全部 <span class="pill-count">' + total + '</span></button>'
      + '    <button type="button" class="status-pill ' + (ui.tab === 'good' ? 'active' : '') + '" data-rev-tab="good">好评 <span class="pill-count">' + goodCnt + '</span></button>'
      + '    <button type="button" class="status-pill ' + (ui.tab === 'low' ? 'active' : '') + '" data-rev-tab="low">中差评 <span class="pill-count ' + (lowTotalCnt > 0 ? 'danger' : '') + '">' + lowTotalCnt + '</span></button>'
      + '    <button type="button" class="status-pill ' + (ui.tab === 'featured' ? 'active' : '') + '" data-rev-tab="featured">精选 <span class="pill-count">' + featuredCnt + '</span></button>'
      + '    <button type="button" class="status-pill ' + (ui.tab === 'hidden' ? 'active' : '') + '" data-rev-tab="hidden">已隐藏 <span class="pill-count">' + hiddenCnt + '</span></button>'
      + '  </div>'

      + '  <div class="table-toolbar">'
      + '    <div class="toolbar-left">'
      + '      <button type="button" class="btn btn-primary btn-icon-only" id="revRefreshBtn" title="刷新" aria-label="刷新">' + window.AppIcons.get('refresh') + '</button>'
      + '      <button type="button" class="btn btn-edit" id="revEditSelBtn" ' + (ui.selectedIds.length !== 1 ? 'disabled' : '') + '>详情</button>'
      + '      <button type="button" class="btn btn-success" id="revBatchShowBtn" ' + (!ui.selectedIds.length ? 'disabled' : '') + '>批量公开显示</button>'
      + '      <button type="button" class="btn btn-amber" id="revBatchHideBtn" ' + (!ui.selectedIds.length ? 'disabled' : '') + '>批量隐藏</button>'
      + '      <button type="button" class="btn btn-indigo" id="revBatchFeatBtn" ' + (!ui.selectedIds.length ? 'disabled' : '') + '>批量设为精选</button>'
      + (acct.canDeleteReview ? '<button type="button" class="btn btn-danger" id="revBatchDelBtn" ' + (!ui.selectedIds.length ? 'disabled' : '') + '>删除</button>' : '')
      + '    </div>'
      + '    <div class="toolbar-right">'
      + storeSelectHtml
      + '      <div class="searchable-select-wrap">'
      + '        <input type="text" class="form-control" id="revDoctorSearchInput" value="' + esc(docInputVal) + '" placeholder="' + (scopedDocs.length ? '按医生姓名搜索' : '当前门店暂无医生') + '" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="' + (ui.doctorDropdownOpen ? 'true' : 'false') + '" aria-controls="revDoctorDropdown" style="width:185px;" ' + (!scopedDocs.length ? 'disabled' : '') + '>'
      + '        <div class="searchable-dropdown ' + (ui.doctorDropdownOpen ? 'open' : '') + '" id="revDoctorDropdown" role="listbox">'
      + buildDoctorOptionsHtml(filteredDocs)
      + '        </div>'
      + '      </div>'
      + '      <input type="text" class="form-control" id="revSearchInput" value="' + esc(ui.search) + '" placeholder="搜索评价人/评价内容" style="width:190px;">'
      + '    </div>'
      + '  </div>'

      + '  <div class="table-scroll-wrap">'
      + '    <table class="admin-table">'
      + '      <thead><tr>'
      + '        <th class="col-center" style="width:36px;"><input type="checkbox" id="revChkAll" ' + (allChecked ? 'checked' : '') + ' aria-label="全选"></th>'
      + '        <th>门店</th>'
      + '        <th>评价对象</th>'
      + '        <th>评价人</th>'
      + '        <th>评分</th>'
      + '        <th>评价内容</th>'
      + '        <th>评价时间</th>'
      + '        <th>公开显示</th>'
      + '        <th class="col-center">精选</th>'
      + '        <th class="col-center">操作</th>'
      + '      </tr></thead>'
      + '      <tbody>' + rowsHtml + '</tbody>'
      + '    </table>'
      + '  </div>'
      + '  <div class="table-footer"><span>' + footerCountText + '</span><span>已勾选 ' + ui.selectedIds.length + ' 条</span></div>'
      + '</div>';

    attachBrokenImageFallback(root);
    bindEvents(list, scopedDocs);
  }

  function buildDoctorOptionsHtml(docs) {
    var opts = [{ id: 'all', title: '全部医生', meta: '' }].concat(
      docs.map(function (d) {
        return { id: String(d.id), title: d.name + ' · ' + d.title, meta: d.dept || '' };
      })
    );
    return opts.map(function (o, idx) {
      var activeCls = idx === ui.doctorActiveIdx ? ' active' : '';
      return '<div class="searchable-opt' + activeCls + '" role="option" data-pick-doc="' + esc(o.id) + '" data-opt-idx="' + idx + '">'
        + '<span>' + esc(o.title) + '</span>'
        + (o.meta ? '<span style="color:#8592A6;font-size:11px;">' + esc(o.meta) + '</span>' : '')
        + '</div>';
    }).join('');
  }

  function commitBatch(actionName, mutator) {
    var st = window.AppStore.getState();
    var allowedIds = window.AppStore.getAuthorizedStoreIds();
    var visibleList = getFilteredList();
    var visibleIds = visibleList.map(function (r) { return r.id; });
    var targetIds = ui.selectedIds.filter(function (id) { return visibleIds.indexOf(id) > -1; });
    if (!targetIds.length) {
      window.AppUI.toast('请先勾选当前列表中的评价记录', 'warning');
      return;
    }

    var targets = st.reviews.filter(function (r) {
      return targetIds.indexOf(r.id) > -1 && allowedIds.indexOf(Number(r.storeId)) > -1;
    });
    if (!targets.length) {
      window.AppUI.toast('没有可操作的授权门店评价', 'warning');
      return;
    }

    var snapshot = targets.map(function (r) {
      return { id: r.id, isHidden: r.isHidden, isFeatured: r.isFeatured, sort: r.sort };
    });

    var result = mutator(targets);
    if (result && result.error) {
      window.AppUI.toast(result.error, 'warning');
      return;
    }

    var saveRes = window.AppStore.save();
    if (!saveRes.ok) {
      snapshot.forEach(function (snap) {
        var row = st.reviews.filter(function (x) { return x.id === snap.id; })[0];
        if (row) {
          row.isHidden = snap.isHidden;
          row.isFeatured = snap.isFeatured;
          row.sort = snap.sort;
        }
      });
      window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
      return;
    }

    ui.selectedIds = [];
    render();
    window.AppUI.toast(actionName + '（共 ' + result.count + ' 条）', 'success');
  }

  function bindEvents(list, scopedDocs) {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();

    root.querySelectorAll('[data-rev-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.tab = this.getAttribute('data-rev-tab');
        ui.selectedIds = [];
        render();
      });
    });

    document.getElementById('revRefreshBtn').addEventListener('click', function () {
      render();
      window.AppUI.toast('已刷新', 'info');
    });

    var storeSel = document.getElementById('revStoreFilter');
    if (storeSel) {
      storeSel.addEventListener('change', function () {
        ui.storeId = this.value;
        ui.doctorId = 'all';
        ui.doctorQuery = '';
        ui.selectedIds = [];
        render();
      });
    }

    window.AppUI.bindSearchInput(document.getElementById('revSearchInput'), function (val) {
      ui.search = val;
      ui.selectedIds = [];
      render();
    });

    // 门店内可搜索且支持键盘操作的医生下拉选择器
    var docInp = document.getElementById('revDoctorSearchInput');
    var docDd = document.getElementById('revDoctorDropdown');
    if (docInp && docDd && !docInp.disabled) {
      var refreshDocDropdown = function () {
        var q = ui.doctorQuery.toLowerCase();
        var matches = scopedDocs.filter(function (d) {
          return !q || (d.name + d.title + d.dept).toLowerCase().indexOf(q) > -1;
        });
        docDd.innerHTML = buildDoctorOptionsHtml(matches);
        bindDocOptions();
      };

      var bindDocOptions = function () {
        docDd.querySelectorAll('[data-pick-doc]').forEach(function (opt) {
          opt.addEventListener('mousedown', function (e) {
            e.preventDefault();
            ui.doctorId = this.getAttribute('data-pick-doc');
            ui.doctorQuery = '';
            ui.doctorDropdownOpen = false;
            ui.doctorActiveIdx = -1;
            ui.selectedIds = [];
            render();
          });
        });
      };

      docInp.addEventListener('focus', function () {
        ui.doctorDropdownOpen = true;
        ui.doctorQuery = '';
        ui.doctorActiveIdx = 0;
        docInp.setAttribute('aria-expanded', 'true');
        docDd.classList.add('open');
        refreshDocDropdown();
      });

      docInp.addEventListener('input', function () {
        ui.doctorQuery = this.value.trim();
        ui.doctorDropdownOpen = true;
        ui.doctorActiveIdx = 0;
        docDd.classList.add('open');
        refreshDocDropdown();
      });

      docInp.addEventListener('keydown', function (e) {
        var opts = docDd.querySelectorAll('[data-pick-doc]');
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (!ui.doctorDropdownOpen) {
            ui.doctorDropdownOpen = true;
            docDd.classList.add('open');
            refreshDocDropdown();
            opts = docDd.querySelectorAll('[data-pick-doc]');
          }
          if (opts.length) {
            ui.doctorActiveIdx = (ui.doctorActiveIdx + 1) % opts.length;
            refreshDocDropdown();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (opts.length) {
            ui.doctorActiveIdx = (ui.doctorActiveIdx - 1 + opts.length) % opts.length;
            refreshDocDropdown();
          }
        } else if (e.key === 'Enter' && ui.doctorDropdownOpen) {
          e.preventDefault();
          var targetOpt = opts[Math.max(0, ui.doctorActiveIdx)];
          if (targetOpt) {
            ui.doctorId = targetOpt.getAttribute('data-pick-doc');
            ui.doctorQuery = '';
            ui.doctorDropdownOpen = false;
            ui.doctorActiveIdx = -1;
            ui.selectedIds = [];
            render();
          }
        } else if (e.key === 'Escape') {
          ui.doctorDropdownOpen = false;
          ui.doctorActiveIdx = -1;
          docDd.classList.remove('open');
          docInp.setAttribute('aria-expanded', 'false');
        }
      });

      docInp.addEventListener('blur', function () {
        setTimeout(function () {
          ui.doctorDropdownOpen = false;
          ui.doctorActiveIdx = -1;
          if (docDd) docDd.classList.remove('open');
          if (docInp) docInp.setAttribute('aria-expanded', 'false');
        }, 160);
      });

      bindDocOptions();
    }

    document.getElementById('revChkAll').addEventListener('change', function () {
      ui.selectedIds = this.checked ? list.map(function (r) { return r.id; }) : [];
      render();
    });

    root.querySelectorAll('[data-rev-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-rev-chk'));
        if (this.checked) {
          if (ui.selectedIds.indexOf(id) === -1) ui.selectedIds.push(id);
        } else {
          ui.selectedIds = ui.selectedIds.filter(function (x) { return x !== id; });
        }
        render();
      });
    });

    document.getElementById('revEditSelBtn').addEventListener('click', function () {
      if (ui.selectedIds.length === 1) {
        var r = list.filter(function (x) { return x.id === ui.selectedIds[0]; })[0];
        if (r) openDetailModal(r);
      }
    });

    document.getElementById('revBatchShowBtn').addEventListener('click', function () {
      commitBatch('已设为公开显示', function (targets) {
        targets.forEach(function (r) { r.isHidden = false; });
        return { count: targets.length };
      });
    });

    document.getElementById('revBatchHideBtn').addEventListener('click', function () {
      commitBatch('已隐藏并取消精选', function (targets) {
        targets.forEach(function (r) {
          r.isHidden = true;
          r.isFeatured = false;
        });
        return { count: targets.length };
      });
    });

    document.getElementById('revBatchFeatBtn').addEventListener('click', function () {
      commitBatch('已设为精选', function (targets) {
        var eligible = targets.filter(function (r) { return !r.isHidden && r.status === 1; });
        if (!eligible.length) {
          return { error: '所选评价均为已隐藏或停用状态，无法设为精选' };
        }
        eligible.forEach(function (r) {
          r.isFeatured = true;
          if (r.sort < 10) r.sort = 10;
        });
        return { count: eligible.length };
      });
    });

    root.querySelectorAll('[data-rev-visible]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-rev-visible'));
        var r = st.reviews.filter(function (x) { return x.id === id; })[0];
        if (!r || !window.AppStore.isStoreAuthorized(r.storeId)) return;
        var prevHidden = r.isHidden;
        var prevFeat = r.isFeatured;
        r.isHidden = !this.checked;
        if (r.isHidden) r.isFeatured = false;
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          r.isHidden = prevHidden;
          r.isFeatured = prevFeat;
          render();
          window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
          return;
        }
        render();
        window.AppUI.toast(r.isHidden ? '已隐藏该评价' : '已公开显示该评价', 'info');
      });
    });

    root.querySelectorAll('[data-rev-featured]').forEach(function (sw) {
      sw.addEventListener('change', function () {
        var id = Number(this.getAttribute('data-rev-featured'));
        var r = st.reviews.filter(function (x) { return x.id === id; })[0];
        if (!r || !window.AppStore.isStoreAuthorized(r.storeId)) return;
        if (this.checked && (r.isHidden || r.status !== 1)) {
          this.checked = false;
          window.AppUI.toast('已隐藏或停用的评价无法设为精选', 'warning');
          return;
        }
        var prevFeat = r.isFeatured;
        r.isFeatured = this.checked;
        var saveRes = window.AppStore.save();
        if (!saveRes.ok) {
          r.isFeatured = prevFeat;
          render();
          window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
          return;
        }
        render();
        window.AppUI.toast(r.isFeatured ? '已设为精选' : '已取消精选', 'success');
      });
    });

    root.querySelectorAll('[data-rev-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-rev-edit'));
        var r = list.filter(function (x) { return x.id === id; })[0];
        if (r) openDetailModal(r);
      });
    });

    root.querySelectorAll('[data-rev-img]').forEach(function (img) {
      img.addEventListener('click', function () {
        var id = Number(this.getAttribute('data-rev-img'));
        var idx = Number(this.getAttribute('data-rev-img-idx'));
        var r = list.filter(function (x) { return x.id === id; })[0];
        if (r && r.images && r.images.length) {
          window.AppUI.openLightbox(r.images, idx, r.userName + ' 的评价图片');
        }
      });
    });
  }

  function openDetailModal(r) {
    if (!window.AppStore.isStoreAuthorized(r.storeId)) {
      window.AppUI.toast('无权查看该门店评价', 'error');
      return;
    }

    var acct = window.AppStore.getActiveAccount();
    var target = getTargetDisplay(r);
    var safeImages = (r.images || []).filter(window.AppStore.isSafeImageSrc);
    var imgsHtml = safeImages.length
      ? '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' + safeImages.map(function (src, i) {
        return '<img src="' + esc(src) + '" alt="评价图片" class="review-modal-thumb" data-modal-lb="' + i + '" title="点击查看大图">';
      }).join('') + '</div>'
      : '<div style="font-size:12px;color:#94A3B8;margin-top:4px;">无附图</div>';

    var draftChipsHtml = REPLY_DRAFTS.map(function (q, i) {
      return '<button type="button" class="quick-chip" data-qr-idx="' + i + '">' + esc(q.label) + '</button>';
    }).join('');

    var auditLine = '提交时间：' + esc(r.createdAt)
      + (r.visitDate ? (' ｜ 就诊日期：' + esc(r.visitDate)) : '')
      + (acct.canManageWecomSecret && r.ip ? (' ｜ IP：' + esc(r.ip)) : '');

    window.AppUI.openModal({
      title: '评价详情',
      size: 'lg',
      body: '<div class="review-modal-split">'
        // 左侧：原始评价信息（只读）
        + '<div class="readonly-review-box">'
        + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;font-size:12.5px;">'
        + '    <div style="background:#FFFFFF;padding:9px 10px;border-radius:8px;border:1px solid #E6ECF5;">'
        + '      <div style="font-size:11px;color:#8592A6;">评价对象</div>'
        + '      <div style="font-weight:700;margin-top:2px;">' + esc(target.title) + '</div>'
        + '      <div style="font-size:11px;color:#64748B;">' + esc(window.AppStore.getStoreName(r.storeId)) + (target.sub ? (' · ' + esc(target.sub)) : '') + '</div>'
        + '    </div>'
        + '    <div style="background:#FFFFFF;padding:9px 10px;border-radius:8px;border:1px solid #E6ECF5;">'
        + '      <div style="font-size:11px;color:#8592A6;">评价人</div>'
        + '      <div style="font-weight:700;margin-top:2px;">' + esc(r.userName) + '</div>'
        + (acct.canManageWecomSecret && r.userPhoneLast4
          ? '      <div style="font-size:11px;color:#64748B;">手机尾号 ' + esc(r.userPhoneLast4) + '</div>'
          : '')
        + '    </div>'
        + '  </div>'
        + '  <div style="margin-bottom:10px;"><div style="font-size:12px;color:#64748B;margin-bottom:4px;">评分</div><div>' + renderStars(r.rating) + '</div></div>'
        + '  <div style="margin-bottom:12px;"><div style="font-size:12px;color:#64748B;margin-bottom:4px;">评价内容</div>'
        + '    <div style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;line-height:1.65;color:#1E293B;min-height:76px;overflow-wrap:anywhere;">' + esc(r.content) + '</div></div>'
        + '  <div style="margin-bottom:10px;"><div style="font-size:12px;color:#64748B;">评价图片</div>' + imgsHtml + '</div>'
        + '  <div style="font-size:11.5px;color:#94A3B8;border-top:1px dashed #DCE4F0;padding-top:8px;">' + auditLine + '</div>'
        + '</div>'

        // 右侧：公开回复区与展示回访设置区分开保存
        + '<div style="display:flex;flex-direction:column;gap:12px;">'
        // 分区一：公开回复
        + '  <div style="background:#FFFFFF;border:1px solid #DCE5F2;border-radius:10px;padding:12px;">'
        + '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">'
        + '      <strong style="font-size:13px;">公开回复</strong>'
        + (r.publicReplyAt ? '<span style="font-size:11px;color:#64748B;">上次回复：' + esc(r.publicReplyAt) + '</span>' : '<span style="font-size:11px;color:#8592A6;">未回复</span>')
        + '    </div>'
        + '    <div class="quick-chips" style="margin:0 0 7px;">' + draftChipsHtml + '</div>'
        + '    <textarea class="form-textarea" id="mRevPublicReply" rows="3" placeholder="请输入公开回复内容">' + esc(r.publicReply || '') + '</textarea>'
        + '    <div style="display:flex;justify-content:flex-end;margin-top:8px;">'
        + '      <button type="button" class="btn btn-sm btn-primary" id="mRevSavePublicReplyBtn">保存公开回复</button>'
        + '    </div>'
        + '  </div>'

        // 分区二：展示与回访设置
        + '  <div style="background:#F8FAFD;border:1px solid #DCE5F2;border-radius:10px;padding:12px;">'
        + '    <strong style="font-size:13px;display:block;margin-bottom:8px;">展示与回访设置</strong>'
        + '    <div class="form-row inline-2" style="grid-template-columns:76px 1fr 64px 1fr;margin-bottom:10px;">'
        + '      <div class="form-label-cell">公开显示：</div>'
        + '      <div class="radio-group"><label class="radio-label"><input type="radio" name="mRevHidden" value="0" ' + (!r.isHidden ? 'checked' : '') + '> 公开</label><label class="radio-label"><input type="radio" name="mRevHidden" value="1" ' + (r.isHidden ? 'checked' : '') + '> 隐藏</label></div>'
        + '      <div class="form-label-cell">精选：</div>'
        + '      <div class="radio-group"><label class="radio-label"><input type="radio" name="mRevFeat" value="1" ' + (r.isFeatured && !r.isHidden && r.status === 1 ? 'checked' : '') + '> 是</label><label class="radio-label"><input type="radio" name="mRevFeat" value="0" ' + (!(r.isFeatured && !r.isHidden && r.status === 1) ? 'checked' : '') + '> 否</label></div>'
        + '    </div>'
        + '    <div class="form-row inline-2" style="grid-template-columns:76px 1fr 64px 1fr;margin-bottom:10px;">'
        + '      <div class="form-label-cell">排序：</div>'
        + '      <div><input type="number" min="0" max="9999" step="1" class="form-control rect" id="mRevSort" value="' + r.sort + '" style="width:100%;"></div>'
        + '      <div class="form-label-cell">状态：</div>'
        + '      <div class="radio-group"><label class="radio-label"><input type="radio" name="mRevStatus" value="1" ' + (r.status === 1 ? 'checked' : '') + '> 启用</label><label class="radio-label"><input type="radio" name="mRevStatus" value="0" ' + (r.status !== 1 ? 'checked' : '') + '> 停用</label></div>'
        + '    </div>'
        + '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">'
        + '      <label for="mRevInternalNote" style="font-size:12px;font-weight:600;color:#334155;">回访备注</label>'
        + '      <select class="form-select rect" id="mRevFollowStatus" style="height:26px;font-size:11.5px;" aria-label="回访状态">'
        + '        <option value="none" ' + (r.followUpStatus === 'none' ? 'selected' : '') + '>无需回访</option>'
        + '        <option value="pending" ' + (r.followUpStatus === 'pending' ? 'selected' : '') + '>待回访</option>'
        + '        <option value="done" ' + (r.followUpStatus === 'done' ? 'selected' : '') + '>已回访</option>'
        + '      </select>'
        + '    </div>'
        + '    <textarea class="form-textarea" id="mRevInternalNote" rows="2" placeholder="请输入回访备注">' + esc(r.internalNote || '') + '</textarea>'
        + '    <div style="display:flex;justify-content:flex-end;margin-top:8px;">'
        + '      <button type="button" class="btn btn-sm btn-primary" id="mRevSaveMetaBtn">保存展示与回访设置</button>'
        + '    </div>'
        + '  </div>'
        + '</div>'
        + '</div>',
      footer: '<button type="button" class="btn btn-outline" data-close-modal="1">关闭</button>'
    });

    var modalBody = document.getElementById('adminModalBody');
    attachBrokenImageFallback(modalBody);

    modalBody.querySelectorAll('[data-modal-lb]').forEach(function (img) {
      img.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-modal-lb'));
        window.AppUI.openLightbox(safeImages, idx, r.userName + ' 的评价图片');
      });
    });

    modalBody.querySelectorAll('[data-qr-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = REPLY_DRAFTS[Number(this.getAttribute('data-qr-idx'))];
        if (q) {
          var ta = document.getElementById('mRevPublicReply');
          ta.value = q.text;
          ta.focus();
          window.AppUI.setModalDirty(true);
        }
      });
    });

    function syncFeaturedRadioState() {
      var hidden = document.querySelector('input[name="mRevHidden"]:checked').value === '1';
      var statusVal = Number(document.querySelector('input[name="mRevStatus"]:checked').value);
      var featYes = document.querySelector('input[name="mRevFeat"][value="1"]');
      var featNo = document.querySelector('input[name="mRevFeat"][value="0"]');
      if (hidden || statusVal !== 1) {
        featNo.checked = true;
        featYes.disabled = true;
      } else {
        featYes.disabled = false;
      }
    }
    modalBody.querySelectorAll('input[name="mRevHidden"], input[name="mRevStatus"]').forEach(function (el) {
      el.addEventListener('change', syncFeaturedRadioState);
    });
    syncFeaturedRadioState();

    // 独立保存：公开回复（不影响展示状态与回访备注）
    document.getElementById('mRevSavePublicReplyBtn').addEventListener('click', function () {
      var pub = document.getElementById('mRevPublicReply').value.trim();
      if (!pub) {
        window.AppUI.toast('请输入公开回复内容', 'warning');
        document.getElementById('mRevPublicReply').focus();
        return;
      }
      if (r.publicReply && pub !== r.publicReply) {
        if (!window.confirm('该评价已有公开回复，确认更新公开回复内容？')) return;
      }
      var prevReply = r.publicReply;
      var prevAt = r.publicReplyAt;
      r.publicReply = pub;
      r.publicReplyAt = window.AppStore.nowStr();
      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        r.publicReply = prevReply;
        r.publicReplyAt = prevAt;
        window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
        return;
      }
      window.AppUI.setModalDirty(false);
      render();
      window.AppUI.toast('公开回复已保存', 'success');
    });

    // 独立保存：展示与回访设置（不重新发布或改动公开回复）
    document.getElementById('mRevSaveMetaBtn').addEventListener('click', function () {
      var sortRaw = document.getElementById('mRevSort').value.trim();
      if (!/^\d+$/.test(sortRaw)) {
        window.AppUI.toast('排序请输入非负整数', 'warning');
        document.getElementById('mRevSort').focus();
        return;
      }
      var nextHidden = document.querySelector('input[name="mRevHidden"]:checked').value === '1';
      var nextStatus = Number(document.querySelector('input[name="mRevStatus"]:checked').value);
      var nextFeat = document.querySelector('input[name="mRevFeat"]:checked').value === '1';
      if ((nextHidden || nextStatus !== 1) && nextFeat) {
        nextFeat = false;
      }
      var nextSort = parseInt(sortRaw, 10);
      var nextNote = document.getElementById('mRevInternalNote').value.trim();
      var nextFollow = document.getElementById('mRevFollowStatus').value;

      var prev = {
        isHidden: r.isHidden,
        isFeatured: r.isFeatured,
        sort: r.sort,
        status: r.status,
        internalNote: r.internalNote,
        followUpStatus: r.followUpStatus
      };
      r.isHidden = nextHidden;
      r.isFeatured = nextFeat;
      r.sort = nextSort;
      r.status = nextStatus;
      r.internalNote = nextNote;
      r.followUpStatus = nextFollow;

      var saveRes = window.AppStore.save();
      if (!saveRes.ok) {
        r.isHidden = prev.isHidden;
        r.isFeatured = prev.isFeatured;
        r.sort = prev.sort;
        r.status = prev.status;
        r.internalNote = prev.internalNote;
        r.followUpStatus = prev.followUpStatus;
        window.AppUI.toast(saveRes.error || '保存失败，请重试', 'error');
        return;
      }
      window.AppUI.setModalDirty(false);
      render();
      window.AppUI.toast('展示与回访设置已保存', 'success');
    });
  }

  return {
    render: render
  };
})();
