/* =========================================================
   机构管理后台总控壳体（蓝白框架、权限菜单、折叠弹层、多页签、无障碍弹窗）
   ========================================================= */
(function () {
  var MENU_TREE = [
    { id: 'dashboard', label: '控制台', icon: 'dashboard' },
    {
      id: 'grp_manage', label: '管理', icon: 'manage', children: [
        { id: 'theme_config', label: '主题配置', icon: 'palette' },
        { id: 'link_wecom', label: '企业微信通知', icon: 'mail' },
        { id: 'link_sms', label: '短信服务', icon: 'sms' }
      ]
    },
    { id: 'org_profile', label: '机构', icon: 'org' },
    {
      id: 'grp_dept_doc', label: '科室医生', icon: 'dept', children: [
        { id: 'dept_manage', label: '科室' },
        { id: 'doctor_manage', label: '医生' }
      ]
    },
    {
      id: 'grp_project', label: '项目预约', icon: 'project', children: [
        { id: 'project_category', label: '项目分类' },
        { id: 'project_template', label: '项目管理' },
        { id: 'project_schedule', label: '排班管理' },
        { id: 'project_effective', label: '生效排班' }
      ]
    },
    {
      id: 'grp_user', label: '用户', icon: 'user', children: [
        { id: 'user_reviews', label: '用户评价', icon: 'star' }
      ]
    }
  ];

  var ROUTE_META = {
    dashboard: { title: '控制台', icon: 'dashboard', parentGroup: null },
    theme_config: { title: '主题配置', icon: 'palette', parentGroup: 'grp_manage' },
    org_profile: { title: '机构', icon: 'org', parentGroup: null },
    dept_manage: { title: '科室', icon: 'dept', parentGroup: 'grp_dept_doc' },
    doctor_manage: { title: '医生', icon: 'user', parentGroup: 'grp_dept_doc' },
    project_category: { title: '项目分类', icon: 'project', parentGroup: 'grp_project' },
    project_template: { title: '项目管理', icon: 'project', parentGroup: 'grp_project' },
    project_schedule: { title: '排班管理', icon: 'schedule', parentGroup: 'grp_project' },
    project_effective: { title: '生效排班', icon: 'schedule', parentGroup: 'grp_project' },
    user_reviews: { title: '用户评价', icon: 'star', parentGroup: 'grp_user' },
    notify_center: { title: '消息通知', icon: 'bell', parentGroup: null }
  };

  var shellState = {
    activeRoute: 'dashboard',
    openTabs: ['dashboard'],
    openGroups: { grp_manage: true, grp_dept_doc: true, grp_project: true, grp_user: true },
    menuFilter: '',
    broadcastIdx: 0,
    collapsed: false,
    modalDirty: false,
    modalTriggerEl: null,
    imeComposing: false
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== 全局安全 UI 工具（无障碍弹窗、未保存防丢、IME 安全输入） ====================
  window.AppUI = {
    esc: esc,

    toast: function (message, type) {
      var stack = document.getElementById('toastStack');
      if (!stack) return;
      stack.innerHTML = '';
      var el = document.createElement('div');
      el.className = 'toast-item ' + (type || 'info');
      el.textContent = String(message || '');
      stack.appendChild(el);
      setTimeout(function () {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
      }, 2800);
    },

    setModalDirty: function (dirty) {
      shellState.modalDirty = Boolean(dirty);
    },

    openModal: function (opts) {
      var backdrop = document.getElementById('modalBackdrop');
      shellState.modalTriggerEl = document.activeElement;
      shellState.modalDirty = false;
      var sizeCls = opts.size ? (' modal-' + opts.size) : '';
      backdrop.innerHTML = ''
        + '<div class="admin-modal' + sizeCls + '" role="dialog" aria-modal="true" aria-labelledby="adminModalTitle">'
        + '  <div class="modal-header">'
        + '    <h3 class="modal-title" id="adminModalTitle">' + esc(opts.title || '操作') + '</h3>'
        + '    <button type="button" class="modal-close-btn" data-close-modal="1" aria-label="关闭">×</button>'
        + '  </div>'
        + '  <div class="modal-body" id="adminModalBody">' + (opts.body || '') + '</div>'
        + (opts.footer ? '<div class="modal-footer">' + opts.footer + '</div>' : '')
        + '</div>';
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');

      var modalBody = document.getElementById('adminModalBody');
      if (modalBody && opts.trackDirty !== false) {
        modalBody.addEventListener('input', function () { shellState.modalDirty = true; });
        modalBody.addEventListener('change', function () { shellState.modalDirty = true; });
      }

      backdrop.querySelectorAll('[data-close-modal]').forEach(function (b) {
        b.addEventListener('click', function () { window.AppUI.closeModal(false); });
      });

      var focusTarget = backdrop.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button.btn-primary, .modal-close-btn');
      if (focusTarget && typeof focusTarget.focus === 'function') {
        setTimeout(function () { focusTarget.focus(); }, 20);
      }
    },

    closeModal: function (force) {
      var backdrop = document.getElementById('modalBackdrop');
      if (!backdrop || !backdrop.classList.contains('open')) return;
      if (!force && shellState.modalDirty) {
        if (!window.confirm('当前内容尚未保存，确认关闭并放弃修改？')) {
          return;
        }
      }
      shellState.modalDirty = false;
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
      backdrop.innerHTML = '';
      if (shellState.modalTriggerEl && typeof shellState.modalTriggerEl.focus === 'function') {
        try { shellState.modalTriggerEl.focus(); } catch (e) { /* ignore */ }
      }
      shellState.modalTriggerEl = null;
    },

    // 支持中文输入法组合态（IME composition）与光标恢复的搜索绑定
    bindSearchInput: function (inputEl, onSearch) {
      if (!inputEl) return;
      var composing = false;
      inputEl.addEventListener('compositionstart', function () { composing = true; });
      inputEl.addEventListener('compositionend', function () {
        composing = false;
        window.AppUI.preserveFocus(inputEl, function () { onSearch(inputEl.value.trim()); });
      });
      inputEl.addEventListener('input', function () {
        if (composing) return;
        window.AppUI.preserveFocus(inputEl, function () { onSearch(inputEl.value.trim()); });
      });
    },

    preserveFocus: function (inputEl, renderFn) {
      var id = inputEl ? inputEl.id : '';
      var start = inputEl && typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : null;
      var end = inputEl && typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : null;
      var mainEl = document.getElementById('appMain');
      var scrollY = mainEl ? mainEl.scrollTop : 0;
      renderFn();
      if (mainEl) mainEl.scrollTop = scrollY;
      if (id) {
        var next = document.getElementById(id);
        if (next) {
          next.focus();
          if (start !== null && typeof next.setSelectionRange === 'function') {
            try { next.setSelectionRange(start, end); } catch (e) { /* ignore */ }
          }
        }
      }
    },

    openLightbox: function (images, startIndex, caption) {
      var validImages = (images || []).filter(window.AppStore.isSafeImageSrc);
      if (!validImages.length) {
        window.AppUI.toast('暂无可预览的图片', 'info');
        return;
      }
      var idx = Math.max(0, Math.min(validImages.length - 1, startIndex || 0));
      var lb = document.getElementById('lightboxBackdrop');
      function closeLb() {
        lb.classList.remove('open');
        lb.setAttribute('aria-hidden', 'true');
        lb.innerHTML = '';
      }
      function draw() {
        lb.innerHTML = ''
          + '<div class="lightbox-box" role="dialog" aria-modal="true" aria-label="图片预览">'
          + '  <div class="lightbox-img-wrap"><img src="' + esc(validImages[idx]) + '" alt="评价图片"></div>'
          + '  <div class="lightbox-bar">'
          + '    <span>' + esc(caption || '图片预览') + '（' + (idx + 1) + ' / ' + validImages.length + '）</span>'
          + '    <div style="display:flex;gap:8px;">'
          + (validImages.length > 1 ? '<button type="button" class="btn btn-sm btn-outline" id="lbPrevBtn">上一张</button><button type="button" class="btn btn-sm btn-outline" id="lbNextBtn">下一张</button>' : '')
          + '      <button type="button" class="btn btn-sm btn-primary" id="lbCloseBtn">关闭</button>'
          + '    </div>'
          + '  </div>'
          + '</div>';
        if (validImages.length > 1) {
          document.getElementById('lbPrevBtn').addEventListener('click', function () { idx = (idx - 1 + validImages.length) % validImages.length; draw(); });
          document.getElementById('lbNextBtn').addEventListener('click', function () { idx = (idx + 1) % validImages.length; draw(); });
        }
        document.getElementById('lbCloseBtn').addEventListener('click', closeLb);
      }
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      draw();
    }
  };

  // ==================== 控制台首页（真实按权限门店与当日统计，无虚假趋势与宣传） ====================
  function renderDashboard() {
    var root = document.getElementById('pageViewport');
    var st = window.AppStore.getState();
    var acct = window.AppStore.getActiveAccount();
    var allowedStores = window.AppStore.getAuthorizedStoreIds();
    var today = window.AppStore.getBeijingToday();

    var scopedSlots = st.effectiveSlots.filter(function (s) {
      return allowedStores.indexOf(Number(s.storeId)) > -1;
    });
    var todaySlots = scopedSlots.filter(function (s) { return s.date === today; });
    var todayBookedTotal = todaySlots.reduce(function (sum, s) { return sum + Math.max(0, s.capacity - s.remaining); }, 0);
    var todayBookedSlots = todaySlots.filter(function (s) { return (s.capacity - s.remaining) > 0; });

    var scopedProjects = st.projectTemplates.filter(function (p) {
      return p.status === 1 && (p.storeIds || []).some(function (sid) { return allowedStores.indexOf(Number(sid)) > -1; });
    });

    var scopedReviews = st.reviews.filter(function (r) {
      return allowedStores.indexOf(Number(r.storeId)) > -1;
    });
    var pendingLowReviews = scopedReviews.filter(function (r) {
      return r.rating <= 3 && r.followUpStatus !== 'done';
    }).length;

    var scopedSentLogs = (st.notify.sendLogs || []).filter(function (l) {
      return allowedStores.indexOf(Number(l.storeId)) > -1 && (l.statusCode === 'submitted' || l.statusCode === 'simulated');
    });

    var publishedTheme = st.theme.published || st.theme.saved;
    var pubPreset = window.AppStore.getPresetById(publishedTheme.presetId);
    var pubThemeName = pubPreset ? pubPreset.label : ('自定义（' + (publishedTheme.themeColor || '-') + '）');

    var todayListHtml = todayBookedSlots.length ? todayBookedSlots.slice(0, 6).map(function (s) {
      var p = window.AppStore.getProject(s.projectId);
      return '<div class="today-visit-item">'
        + '<div><strong>' + esc(p ? p.name : ('项目 #' + s.projectId)) + '</strong>'
        + '<div style="font-size:11px;color:#8592A6;">' + esc(window.AppStore.getStoreName(s.storeId)) + ' · ' + esc(s.timeRange) + '</div></div>'
        + '<span class="tag tag-amber">已约 ' + (s.capacity - s.remaining) + '/' + s.capacity + '</span>'
        + '</div>';
    }).join('') : '<div style="text-align:center;padding:28px 0;color:#94A3B8;">今日暂无已预约项目时段</div>';

    root.innerHTML = ''
      + '<div class="dashboard-grid">'
      + '  <div>'
      + '    <div class="dash-block-title">常用功能</div>'
      + '    <div class="quick-menu-grid">'
      + '      <div class="quick-menu-card" data-nav="org_profile"><span class="quick-icon-box" style="background:#3B6EF6;">' + window.AppIcons.get('org') + '</span><span>机构资料</span></div>'
      + '      <div class="quick-menu-card" data-nav="dept_manage"><span class="quick-icon-box" style="background:#0EA5E9;">' + window.AppIcons.get('dept') + '</span><span>科室管理</span></div>'
      + '      <div class="quick-menu-card" data-nav="doctor_manage"><span class="quick-icon-box" style="background:#14B88A;">' + window.AppIcons.get('user') + '</span><span>医生管理</span></div>'
      + '      <div class="quick-menu-card" data-nav="project_template"><span class="quick-icon-box" style="background:#F59E0B;">' + window.AppIcons.get('manage') + '</span><span>项目管理</span></div>'
      + '      <div class="quick-menu-card" data-nav="user_reviews"><span class="quick-icon-box" style="background:#6366F1;">' + window.AppIcons.get('star') + '</span><span>用户评价</span></div>'
      + '      <div class="quick-menu-card" data-nav="theme_config"><span class="quick-icon-box" style="background:' + esc(pubPreset ? pubPreset.primary : '#B14B39') + ';">' + window.AppIcons.get('palette') + '</span><span>主题配置</span></div>'
      + '    </div>'

      + '    <div class="dash-block-title">经营概览（' + esc(today) + ' · ' + (allowedStores.length > 1 ? '全部授权门店' : esc(window.AppStore.getStoreName(allowedStores[0]))) + '）</div>'
      + '    <div class="kpi-grid-3">'
      + '      <div class="kpi-card"><span class="kpi-icon-circle" style="background:#3B6EF6;">' + window.AppIcons.get('schedule') + '</span><div><div class="kpi-val">' + todayBookedTotal + '</div><div class="kpi-label">今日项目已预约人次（' + todayBookedSlots.length + ' 个时段）</div></div></div>'
      + '      <div class="kpi-card"><span class="kpi-icon-circle" style="background:#18A058;">' + window.AppIcons.get('project') + '</span><div><div class="kpi-val">' + scopedProjects.length + '</div><div class="kpi-label">当前已上架项目数</div></div></div>'
      + '      <div class="kpi-card"><span class="kpi-icon-circle" style="background:#EF5B5B;">' + window.AppIcons.get('star') + '</span><div><div class="kpi-val">' + pendingLowReviews + '</div><div class="kpi-label">待回访低分评价（总评价 ' + scopedReviews.length + ' 条）</div></div></div>'
      + '    </div>'

      + '    <div class="kpi-grid-3">'
      + '      <div class="kpi-card"><span class="kpi-icon-circle" style="background:#0EA5E9;">' + window.AppIcons.get('send') + '</span><div><div class="kpi-val">' + scopedSentLogs.length + '</div><div class="kpi-label">消息已受理 / 模拟测试条数（不含失败）</div></div></div>'
      + '      <div class="kpi-card"><span class="kpi-icon-circle" style="background:#D9822B;">' + window.AppIcons.get('sms') + '</span><div><div class="kpi-val">' + st.notify.smsBalance + '</div><div class="kpi-label">演示短信余量（待接入网关）</div></div></div>'
      + '      <div class="kpi-card"><span class="kpi-icon-circle" style="background:' + esc(pubPreset ? pubPreset.primary : '#B14B39') + ';">' + window.AppIcons.get('palette') + '</span><div><div class="kpi-val" style="font-size:15px;">' + esc(pubThemeName) + '</div><div class="kpi-label">小程序线上主题版本</div></div></div>'
      + '    </div>'

      + '    <div class="admin-card">'
      + '      <div class="admin-card-header" style="margin-bottom:6px;"><span class="dash-block-title" style="margin:0;">近 7 日预约趋势</span><span class="page-section-sub">按预约日期统计</span></div>'
      + '      <div style="padding:28px 16px;text-align:center;color:#94A3B8;background:#F8FAFC;border-radius:8px;">暂无近 7 日预约趋势数据</div>'
      + '    </div>'
      + '  </div>'

      + '  <div>'
      + '    <div class="account-blue-card">'
      + '      <div class="account-card-head"><span>账号信息</span><span>' + esc(acct.roleLabel) + '</span></div>'
      + '      <div class="account-tier-row">'
      + '        <span style="width:36px;height:36px;display:inline-flex;">' + window.AppIcons.get('avatar') + '</span>'
      + '        <div><div style="font-size:14px;font-weight:700;">' + esc(acct.orgName) + '</div><div style="font-size:11.5px;opacity:.88;">' + esc(acct.displayName) + '</div></div>'
      + '      </div>'
      + '      <div class="account-kv"><span>授权门店</span><strong>' + allowedStores.length + ' 家</strong></div>'
      + '      <div class="account-kv"><span>当前日期</span><span>' + esc(today) + '</span></div>'
      + '      <div class="account-kv"><span>未读通知</span><strong>' + window.AppStore.getUnreadCount() + ' 条</strong></div>'
      + '    </div>'
      + '    <div class="today-visits-card">'
      + '      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong>今日已预约项目时段</strong><span style="font-size:11.5px;color:#8592A6;">共 ' + todayBookedTotal + ' 人次</span></div>'
      + todayListHtml
      + '    </div>'
      + '  </div>'
      + '</div>';

    root.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        navigate(this.getAttribute('data-nav'));
      });
    });
  }

  // ==================== 左侧菜单与折叠弹层 ====================
  function hideFlyout() {
    var fl = document.getElementById('sidebarFlyout');
    if (fl) {
      fl.hidden = true;
      fl.innerHTML = '';
    }
  }

  function showFlyoutForGroup(item, anchorBtn) {
    var fl = document.getElementById('sidebarFlyout');
    if (!fl) return;
    var rect = anchorBtn.getBoundingClientRect();
    fl.innerHTML = '<div class="sidebar-flyout-title">' + esc(item.label) + '</div>'
      + item.children.map(function (c) {
        var active = c.id === shellState.activeRoute;
        return '<button type="button" class="submenu-item-btn' + (active ? ' active' : '') + '" data-flyout-id="' + esc(c.id) + '">'
          + '<span class="submenu-dot"></span><span>' + esc(c.label) + '</span></button>';
      }).join('');
    fl.style.left = (rect.right + 6) + 'px';
    fl.style.top = Math.max(56, Math.min(window.innerHeight - 200, rect.top)) + 'px';
    fl.hidden = false;

    fl.querySelectorAll('[data-flyout-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        hideFlyout();
        handleMenuClick(this.getAttribute('data-flyout-id'));
      });
    });
  }

  function handleMenuClick(id) {
    if (id === 'link_wecom') {
      navigate('notify_center', { tab: 'wecom' });
      return;
    }
    if (id === 'link_sms') {
      navigate('notify_center', { tab: 'sms' });
      return;
    }
    if (ROUTE_META[id]) {
      navigate(id);
    }
  }

  function renderSidebar() {
    var nav = document.getElementById('sidebarMenu');
    var q = shellState.menuFilter.trim().toLowerCase();

    var html = MENU_TREE.map(function (item) {
      if (item.children) {
        var matchedChildren = item.children.filter(function (c) {
          return !q || c.label.toLowerCase().indexOf(q) > -1 || item.label.toLowerCase().indexOf(q) > -1;
        });
        if (q && !matchedChildren.length) return '';

        var isOpen = q ? true : Boolean(shellState.openGroups[item.id]);
        var hasActiveChild = matchedChildren.some(function (c) {
          if (c.id === shellState.activeRoute) return true;
          if (shellState.activeRoute === 'notify_center') {
            var nTab = window.AppStore.getState().notify.activeTab;
            if (c.id === 'link_wecom' && nTab === 'wecom') return true;
            if (c.id === 'link_sms' && nTab === 'sms') return true;
          }
          return false;
        });

        return '<div class="menu-group">'
          + '  <button type="button" class="menu-item-btn ' + (isOpen && !shellState.collapsed ? 'parent-open' : '') + (hasActiveChild ? ' active' : '') + '" data-toggle-grp="' + item.id + '" title="' + esc(item.label) + '">'
          + '    <span class="menu-icon">' + window.AppIcons.get(item.icon) + '</span>'
          + '    <span class="menu-text">' + esc(item.label) + '</span>'
          + '    <span class="menu-arrow">' + window.AppIcons.get('chevronRight') + '</span>'
          + '  </button>'
          + '  <div class="submenu-list ' + (isOpen ? 'open' : '') + '">'
          + matchedChildren.map(function (c) {
            var active = c.id === shellState.activeRoute
              || (shellState.activeRoute === 'notify_center' && ((c.id === 'link_wecom' && window.AppStore.getState().notify.activeTab === 'wecom') || (c.id === 'link_sms' && window.AppStore.getState().notify.activeTab === 'sms')));
            var lead = c.icon
              ? '<span class="submenu-icon">' + window.AppIcons.get(c.icon) + '</span>'
              : '<span class="submenu-dot"></span>';
            return '<button type="button" class="submenu-item-btn' + (active ? ' active' : '') + '" data-menu-id="' + c.id + '">'
              + lead + '<span class="menu-text">' + esc(c.label) + '</span></button>';
          }).join('')
          + '  </div>'
          + '</div>';
      }

      if (q && item.label.toLowerCase().indexOf(q) === -1) return '';
      var activeTop = item.id === shellState.activeRoute;
      return '<div class="menu-group">'
        + '  <button type="button" class="menu-item-btn' + (activeTop ? ' active' : '') + '" data-menu-id="' + item.id + '" title="' + esc(item.label) + '">'
        + '    <span class="menu-icon">' + window.AppIcons.get(item.icon) + '</span>'
        + '    <span class="menu-text">' + esc(item.label) + '</span>'
        + '  </button>'
        + '</div>';
    }).join('');

    nav.innerHTML = html;

    nav.querySelectorAll('[data-toggle-grp]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var gid = this.getAttribute('data-toggle-grp');
        if (shellState.collapsed) {
          var grpObj = MENU_TREE.filter(function (x) { return x.id === gid; })[0];
          if (grpObj) showFlyoutForGroup(grpObj, this);
          return;
        }
        shellState.openGroups[gid] = !shellState.openGroups[gid];
        renderSidebar();
      });
    });

    nav.querySelectorAll('[data-menu-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        hideFlyout();
        handleMenuClick(this.getAttribute('data-menu-id'));
      });
    });
  }

  function renderAccountMenu() {
    var acct = window.AppStore.getActiveAccount();
    var nameEl = document.getElementById('headerAccountName');
    if (nameEl) nameEl.textContent = acct.orgName + ' · ' + acct.displayName;

    var dd = document.getElementById('accountDropdown');
    if (!dd) return;
    dd.innerHTML = '<div class="account-dd-head">切换账号与门店权限范围</div>'
      + window.AppStore.ACCOUNTS.map(function (a) {
        var active = a.id === acct.id;
        return '<button type="button" class="account-dd-item' + (active ? ' active' : '') + '" data-switch-acct="' + a.id + '" role="menuitem">'
          + '<strong style="font-size:12.5px;">' + esc(a.displayName) + '（' + esc(a.roleLabel) + '）</strong>'
          + '<span style="font-size:11px;color:#64748B;">' + esc(window.AppStore.getStoreNames(a.allowedStoreIds)) + '</span>'
          + '</button>';
      }).join('');

    dd.querySelectorAll('[data-switch-acct]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextId = this.getAttribute('data-switch-acct');
        dd.hidden = true;
        document.getElementById('userProfileBtn').setAttribute('aria-expanded', 'false');
        if (window.AppStore.switchAccount(nextId)) {
          renderAccountMenu();
          navigate(shellState.activeRoute);
          window.AppUI.toast('已切换账号：' + window.AppStore.getActiveAccount().displayName, 'info');
        }
      });
    });
  }

  function renderBroadcastBar() {
    var bar = document.getElementById('broadcastBar');
    var list = window.AppStore.getState().announcements || [];
    if (!bar) return;
    if (!list.length) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    document.getElementById('broadcastText').textContent = list[shellState.broadcastIdx % list.length];
    document.getElementById('broadcastNextBtn').hidden = list.length <= 1;
  }

  function renderTopTabs() {
    var bar = document.getElementById('topTabsBar');
    bar.innerHTML = shellState.openTabs.map(function (rid) {
      var meta = ROUTE_META[rid] || { title: rid, icon: 'dashboard' };
      var active = rid === shellState.activeRoute;
      return '<div class="top-tab-pill' + (active ? ' active' : '') + '" data-tab-route="' + rid + '" role="button" tabindex="0">'
        + '<span class="tab-icon">' + window.AppIcons.get(meta.icon) + '</span>'
        + '<span>' + esc(meta.title) + '</span>'
        + (rid !== 'dashboard' ? '<span class="tab-close" data-close-tab="' + rid + '" title="关闭页签" aria-label="关闭页签">×</span>' : '')
        + '</div>';
    }).join('');

    bar.querySelectorAll('[data-tab-route]').forEach(function (pill) {
      pill.addEventListener('click', function (e) {
        var closeId = e.target.getAttribute('data-close-tab');
        if (closeId) {
          e.stopPropagation();
          closeTab(closeId);
          return;
        }
        navigate(this.getAttribute('data-tab-route'));
      });
    });

    var bellBtn = document.getElementById('topNotifyBtn');
    if (bellBtn) bellBtn.classList.toggle('active', shellState.activeRoute === 'notify_center');
  }

  function closeTab(routeId) {
    var idx = shellState.openTabs.indexOf(routeId);
    if (idx === -1 || routeId === 'dashboard') return;
    shellState.openTabs.splice(idx, 1);
    if (shellState.activeRoute === routeId) {
      navigate(shellState.openTabs[Math.max(0, idx - 1)] || 'dashboard');
    } else {
      renderTopTabs();
    }
  }

  function refreshHeaderBadge() {
    var badge = document.getElementById('topBellBadge');
    if (!badge) return;
    var cnt = window.AppStore.getUnreadCount();
    badge.textContent = cnt;
    badge.classList.toggle('hidden', cnt <= 0);
  }

  function navigate(routeId, options) {
    if (!ROUTE_META[routeId]) return;
    hideFlyout();
    shellState.activeRoute = routeId;
    if (shellState.openTabs.indexOf(routeId) === -1) {
      shellState.openTabs.push(routeId);
    }
    var parentGroup = ROUTE_META[routeId].parentGroup;
    if (parentGroup) shellState.openGroups[parentGroup] = true;

    if (routeId === 'notify_center' && options && options.tab) {
      window.AppStore.getState().notify.activeTab = options.tab;
    }

    renderSidebar();
    renderTopTabs();
    refreshHeaderBadge();
    renderBroadcastBar();

    switch (routeId) {
      case 'dashboard': renderDashboard(); break;
      case 'theme_config': window.ThemeModule.render(); break;
      case 'org_profile': window.OrgModule.render(options); break;
      case 'dept_manage': window.DeptModule.render(options); break;
      case 'doctor_manage': window.DoctorModule.render(options); break;
      case 'project_category': window.ProjectModule.renderCategory(); break;
      case 'project_template': window.ProjectModule.renderTemplate(); break;
      case 'project_schedule': window.ProjectModule.renderSchedule(); break;
      case 'project_effective': window.ProjectModule.renderEffective(); break;
      case 'user_reviews': window.ReviewModule.render(); break;
      case 'notify_center': window.NotifyModule.render(options); break;
    }
  }

  function init() {
    var loadRes = window.AppStore.load();

    document.getElementById('sidebarToggleIcon').innerHTML = window.AppIcons.get('hamburger');
    document.getElementById('topBellIcon').innerHTML = window.AppIcons.get('bell');
    document.getElementById('userAvatarIcon').innerHTML = window.AppIcons.get('avatar');
    document.getElementById('menuSearchIcon').innerHTML = window.AppIcons.get('search');
    document.getElementById('broadcastIcon').innerHTML = window.AppIcons.get('megaphone');

    renderAccountMenu();

    document.getElementById('brandBox').addEventListener('click', function () { navigate('dashboard'); });
    document.getElementById('sidebarToggle').addEventListener('click', function () {
      shellState.collapsed = !shellState.collapsed;
      document.getElementById('appLayout').classList.toggle('sidebar-collapsed', shellState.collapsed);
      hideFlyout();
      renderSidebar();
    });
    document.getElementById('topNotifyBtn').addEventListener('click', function () {
      navigate('notify_center', { tab: 'auto' });
    });

    var acctBtn = document.getElementById('userProfileBtn');
    var acctDd = document.getElementById('accountDropdown');
    acctBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      acctDd.hidden = !acctDd.hidden;
      acctBtn.setAttribute('aria-expanded', acctDd.hidden ? 'false' : 'true');
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('#accountMenuWrap')) {
        acctDd.hidden = true;
        acctBtn.setAttribute('aria-expanded', 'false');
      }
      if (!e.target.closest('#sidebarFlyout') && !e.target.closest('[data-toggle-grp]')) {
        hideFlyout();
      }
    });

    var menuSearch = document.getElementById('menuSearchInput');
    var menuComposing = false;
    menuSearch.addEventListener('compositionstart', function () { menuComposing = true; });
    menuSearch.addEventListener('compositionend', function () {
      menuComposing = false;
      shellState.menuFilter = menuSearch.value;
      renderSidebar();
    });
    menuSearch.addEventListener('input', function () {
      if (menuComposing) return;
      shellState.menuFilter = this.value;
      renderSidebar();
    });

    document.getElementById('broadcastNextBtn').addEventListener('click', function () {
      shellState.broadcastIdx += 1;
      renderBroadcastBar();
    });

    document.getElementById('modalBackdrop').addEventListener('click', function (e) {
      if (e.target === this) window.AppUI.closeModal(false);
    });
    document.getElementById('lightboxBackdrop').addEventListener('click', function (e) {
      if (e.target === this) {
        this.classList.remove('open');
        this.setAttribute('aria-hidden', 'true');
        this.innerHTML = '';
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var lb = document.getElementById('lightboxBackdrop');
        if (lb && lb.classList.contains('open')) {
          lb.classList.remove('open');
          lb.setAttribute('aria-hidden', 'true');
          lb.innerHTML = '';
          return;
        }
        window.AppUI.closeModal(false);
      }
    });

    if (!loadRes.ok && loadRes.error) {
      window.AppUI.toast(loadRes.error, 'error');
    }

    navigate('dashboard');
  }

  window.AppShell = {
    navigate: navigate,
    refreshHeaderBadge: refreshHeaderBadge,
    refreshSidebar: renderSidebar
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
