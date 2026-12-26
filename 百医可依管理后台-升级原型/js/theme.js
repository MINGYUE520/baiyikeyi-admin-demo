/* =========================================================
   主题配置模块（管理 → 主题配置）
   支持：五色主题装修（朱砂红默认 / 松柏绿 / 琉璃蓝 / 琥珀黄 / 青玉案）
   + 全部图标五色主题自适应 + 导航组三宫格可编辑（左大右二/三等分）
   + 快捷菜单可编辑与二选一/双开去重 + 首页模块直接上下排序 + 自定义装修
   ========================================================= */
window.ThemeModule = (function () {
  var dragModuleId = null;
  var savedScrollTop = 0;
  var rightPanelScrollTop = 0;
  var bannerPreviewIdx = 0;
  var resizeBound = false;
  var stageObserver = null;

  var ALLOWED_MODULE_TYPES = window.AppStore.ALL_MINIAPP_MODULES.map(function (m) { return m.id; });

  // 机构首页可配置功能清单（全部对应已实现且按权限校验的真实能力，自动绑定目标路径与默认图标）
  var ENTRY_FUNCTION_CATALOG = [
    { action: 'booking',    label: '预约挂号', defaultTitle: '预约挂号', defaultSub: '线上预约，快速便捷', defaultIconId: 'appointment',  target: '/pages/doctors/index',      check: function (p) { return p.hasDoctors ? '' : '当前暂无启用在诊医生，居民端自动隐藏'; } },
    { action: 'projects',   label: '项目预约', defaultTitle: '项目预约', defaultSub: '按时段选择项目',     defaultIconId: 'service-list', target: '/pages/projects/index',     check: function (p) { return p.hasProjects ? '' : '当前暂无上架项目，居民端自动隐藏'; } },
    { action: 'depts',      label: '科室介绍', defaultTitle: '科室介绍', defaultSub: '查看坐诊科室',       defaultIconId: 'department',   target: '/pages/departments/index',  check: function (p) { return p.hasDepts ? '' : '当前未配置科室，居民端自动隐藏'; } },
    { action: 'records',    label: '预约记录', defaultTitle: '预约记录', defaultSub: '查看个人预约',       defaultIconId: 'records',      target: '/pages/appointments/index', check: function () { return ''; } },
    { action: 'navigation', label: '一键导航', defaultTitle: '一键导航', defaultSub: '门店位置指引',       defaultIconId: 'navigation',   target: 'action:openLocation',       check: function (p) { return p.hasAddress ? '' : '未完善门店地址或定位，居民端自动隐藏'; } },
    { action: 'phone',      label: '一键拨号', defaultTitle: '一键拨号', defaultSub: '快速电话咨询',       defaultIconId: 'telephone',    target: 'action:makePhoneCall',      check: function (p) { return p.hasPhone ? '' : '未填写机构联系电话，居民端自动隐藏'; } },
    { action: 'doctors',    label: '医生团队', defaultTitle: '医生团队', defaultSub: '查看名医介绍',       defaultIconId: 'doctor-list',  target: '/pages/doctors/index',      check: function (p) { return p.hasDoctors ? '' : '当前暂无启用医生，居民端自动隐藏'; } },
    { action: 'card',       label: '我的就诊卡', defaultTitle: '我的就诊卡', defaultSub: '管理本人就诊卡', defaultIconId: 'patient-card', target: '/pages/patient-card/index', check: function (p) { return p.hasCard ? '' : '未开通就诊卡功能，居民端自动隐藏'; } },
    { action: 'review',     label: '就诊评价', defaultTitle: '就诊评价', defaultSub: '查看患者真实反馈',   defaultIconId: 'review',       target: '/pages/reviews/index',      check: function () { return ''; } },
    { action: 'branches',   label: '门店院区', defaultTitle: '门店院区', defaultSub: '切换就诊门店',       defaultIconId: 'branches',     target: '/pages/stores/index',       check: function (p) { return p.hasMultiStores ? '' : '当前为单门店机构，居民端自动隐藏'; } },
    { action: 'profile',    label: '机构介绍', defaultTitle: '机构介绍', defaultSub: '了解医馆资质简介',   defaultIconId: 'profile',      target: '/pages/org-profile/index',  check: function () { return ''; } }
  ];

  function getEntryFuncDef(action) {
    for (var i = 0; i < ENTRY_FUNCTION_CATALOG.length; i++) {
      if (ENTRY_FUNCTION_CATALOG[i].action === action) return ENTRY_FUNCTION_CATALOG[i];
    }
    return ENTRY_FUNCTION_CATALOG[0];
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isValidHexColor(val) {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
  }

  function getThemeState() {
    return window.AppStore.getState().theme;
  }

  function resolveVisualTheme(draft) {
    var preset = draft.presetId && draft.presetId !== 'custom'
      ? window.AppStore.getPresetById(draft.presetId)
      : null;

    if (preset) {
      return {
        artStyle: preset.id,
        customColor: '',
        primary: preset.primary,
        deep: preset.deep || preset.primary,
        secondary: preset.secondary,
        accent: preset.accent,
        pageBg: preset.bg,
        headerBg: preset.headerBg,
        headerHomeColor: preset.headerHomeColor,
        headerHomeSolid: preset.headerHomeSolid,
        noticeIconBg: preset.noticeIconBg,
        noticeTextColor: preset.noticeTextColor,
        sectionBarColor: preset.sectionBarColor,
        showSectionBar: preset.showSectionBar,
        serviceCards: preset.serviceCards,
        patientCard: preset.patientCard,
        statusPillBg: preset.statusPillBg,
        statusPillText: preset.statusPillText,
        tabActiveColor: preset.tabActiveColor
      };
    }

    var c = isValidHexColor(draft.themeColor) ? draft.themeColor : '#B14B39';
    var tp = window.MedicalIconLibrary ? window.MedicalIconLibrary.getThemeTokens('custom', c) : { primary: c, deep: c, tileBg: '#FBF5F4', tileBorder: '#EFE0DD' };
    return {
      artStyle: 'custom',
      customColor: c,
      primary: c,
      deep: tp.deep,
      secondary: tp.tileBg,
      accent: c,
      pageBg: '#FAF8F7',
      headerBg: '#F9F9F9',
      headerHomeColor: tp.deep,
      headerHomeSolid: false,
      noticeIconBg: c,
      noticeTextColor: tp.deep,
      sectionBarColor: c,
      showSectionBar: false,
      serviceCards: {
        leftBg: 'linear-gradient(160deg, #FFFFFF 0%, ' + tp.tileBorder + ' 100%)',
        leftTitle: '#262626',
        leftSub: '#5B5B5B',
        leftBtnBg: c,
        leftBtnText: '#FFFFFF',
        rtBg: 'linear-gradient(155deg, #FFFFFF 0%, ' + tp.tileBg + ' 100%)',
        rtTitle: '#262626',
        rtSub: '#5B5B5B',
        rbBg: 'linear-gradient(155deg, #FFFFFF 0%, ' + tp.tileBg + ' 100%)',
        rbTitle: '#262626',
        rbSub: '#5B5B5B'
      },
      patientCard: {
        bg: '#FFFFFF',
        border: tp.tileBorder,
        titleColor: '#262626',
        subColor: '#666666',
        plusStroke: c,
        radius: '12px'
      },
      statusPillBg: c,
      statusPillText: '#FFFFFF',
      tabActiveColor: c
    };
  }

  function hasProfileDataForModule(modType, profile) {
    switch (modType) {
      case 'banner': return Boolean(profile.hasBanner && profile.bannerImage && window.AppStore.isSafeImageSrc(profile.bannerImage));
      case 'notice': return Boolean(profile.hasNotice && profile.notice);
      case 'navGroup': return true;
      case 'quickMenu': return true;
      case 'card': return Boolean(profile.hasCard);
      case 'phone': return Boolean(profile.hasPhone && profile.phone);
      case 'doctors': return Boolean(profile.hasDoctors && profile.doctors && profile.doctors.length);
      case 'projects': return Boolean(profile.hasProjects && profile.projects && profile.projects.length);
      case 'depts': return Boolean(profile.hasDepts && profile.depts && profile.depts.length);
      case 'env': return Boolean(profile.hasEnv);
      case 'articles': return Boolean(profile.hasArticles && profile.articles && profile.articles.length);
      case 'stores': return Boolean(profile.hasMultiStores && profile.stores && profile.stores.length > 1);
      default: return false;
    }
  }

  function getMissingModules(profile) {
    var list = [];
    window.AppStore.ALL_MINIAPP_MODULES.forEach(function (m) {
      if (!hasProfileDataForModule(m.type, profile)) {
        list.push({ id: m.id, name: m.name, reason: m.emptyReason });
      }
    });
    return list;
  }

  function ensureEntryConfigs(draft) {
    if (!draft.navGroupConfig || !Array.isArray(draft.navGroupConfig.slots) || draft.navGroupConfig.slots.length !== 3) {
      draft.navGroupConfig = window.AppStore.buildDefaultNavGroupConfig();
    }
    if (!Array.isArray(draft.quickMenuItems) || !draft.quickMenuItems.length) {
      draft.quickMenuItems = window.AppStore.buildDefaultQuickMenuItems();
    }
  }

  function getDuplicateEntryActions(draft) {
    ensureEntryConfigs(draft);
    var mods = draft.modules || [];
    var navMod = mods.filter(function (m) { return m.id === 'navGroup'; })[0];
    var qmMod = mods.filter(function (m) { return m.id === 'quickMenu'; })[0];
    if (!navMod || !navMod.enabled || !qmMod || !qmMod.enabled) return [];
    var navActions = {};
    (draft.navGroupConfig.slots || []).forEach(function (s) { navActions[s.action] = true; });
    var dups = [];
    (draft.quickMenuItems || []).forEach(function (it) {
      if (navActions[it.action] && dups.indexOf(it.action) === -1) dups.push(it.action);
    });
    return dups;
  }

  function hasPhoneEntryInActiveNavOrQuick(draft) {
    ensureEntryConfigs(draft);
    var mods = draft.modules || [];
    var navMod = mods.filter(function (m) { return m.id === 'navGroup'; })[0];
    var qmMod = mods.filter(function (m) { return m.id === 'quickMenu'; })[0];
    var phoneMod = mods.filter(function (m) { return m.id === 'phone'; })[0];
    if (!phoneMod || !phoneMod.enabled) return false;
    var inNav = Boolean(navMod && navMod.enabled && (draft.navGroupConfig.slots || []).some(function (s) { return s.action === 'phone'; }));
    var inQm = Boolean(qmMod && qmMod.enabled && (draft.quickMenuItems || []).some(function (it) { return it.action === 'phone'; }));
    return inNav || inQm;
  }

  function getCleanExportJson(draft) {
    ensureEntryConfigs(draft);
    return JSON.stringify({
      presetId: draft.presetId,
      themeColor: draft.themeColor,
      secondaryColor: draft.secondaryColor,
      accentColor: draft.accentColor,
      bgColor: draft.bgColor,
      doctorDisplayStyle: draft.doctorDisplayStyle,
      projectDisplayStyle: draft.projectDisplayStyle,
      navGroupConfig: draft.navGroupConfig,
      quickMenuItems: draft.quickMenuItems,
      modules: draft.modules.map(function (m) {
        return {
          id: m.id,
          type: m.type,
          name: m.name,
          enabled: m.enabled,
          limit: m.limit || 2
        };
      })
    }, null, 2);
  }

  function captureScroll() {
    var sc = document.querySelector('#pageViewport .mp-scroll-body');
    if (sc) savedScrollTop = sc.scrollTop;
    var rp = document.getElementById('themeRightPanel');
    if (rp) rightPanelScrollTop = rp.scrollTop;
  }

  function restoreScroll() {
    var sc = document.querySelector('#pageViewport .mp-scroll-body');
    if (sc) sc.scrollTop = savedScrollTop;
    var rp = document.getElementById('themeRightPanel');
    if (rp) rp.scrollTop = rightPanelScrollTop;
  }

  function moveModuleOrder(index, dir, focusAttr) {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return;
    }
    var st = getThemeState();
    var list = st.draft.modules || [];
    var nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    captureScroll();
    st.draft.modules = window.ClinicPublicRules
      ? window.ClinicPublicRules.move(list, list[index].id, dir)
      : (function () {
        var copy = list.slice();
        var tmp = copy[nextIdx];
        copy[nextIdx] = copy[index];
        copy[index] = tmp;
        return copy;
      })();
    persistTheme();
    render();
    if (focusAttr) {
      var targetBtn = document.querySelector('[' + focusAttr + '="' + nextIdx + '"]');
      if (targetBtn && !targetBtn.disabled) {
        targetBtn.focus();
      } else {
        var altAttr = dir < 0 ? focusAttr.replace('up', 'down') : focusAttr.replace('down', 'up');
        var altBtn = document.querySelector('[' + altAttr + '="' + nextIdx + '"]');
        if (altBtn && !altBtn.disabled) altBtn.focus();
      }
    }
  }

  function persistTheme() {
    var res = window.AppStore.save();
    if (!res.ok) {
      window.AppUI.toast(res.error || '保存失败，请重试', 'error');
      return false;
    }
    return true;
  }

  function applyColorPresetOnly(presetId) {
    captureScroll();
    var st = getThemeState();
    var preset = window.AppStore.getPresetById(presetId);
    if (!preset) return;
    st.draft.presetId = preset.id;
    st.draft.themeColor = preset.primary;
    st.draft.secondaryColor = preset.secondary;
    st.draft.accentColor = preset.accent;
    st.draft.bgColor = preset.bg;
    persistTheme();
    render();
    restoreScroll();
  }

  // ==================== 375×816 共用小程序画布渲染器 ====================
  function buildMiniappCanvasHtml(draft, profile, isCustomMode, selectedModuleId, canvasId, opts) {
    ensureEntryConfigs(draft);
    var v = resolveVisualTheme(draft);
    var isResidentRender = Boolean(opts && opts.residentView);
    var styleVars = ''
      + '--mp-primary:' + v.primary + ';'
      + '--mp-deep:' + v.deep + ';'
      + '--mp-secondary:' + v.secondary + ';'
      + '--mp-page-bg:' + v.pageBg + ';'
      + '--mp-header-bg:' + v.headerBg + ';'
      + '--mp-notice-text:' + v.noticeTextColor + ';'
      + '--mp-section-bar:' + v.sectionBarColor + ';'
      + '--mp-svc-left-bg:' + v.serviceCards.leftBg + ';'
      + '--mp-svc-left-title:' + v.serviceCards.leftTitle + ';'
      + '--mp-svc-left-sub:' + v.serviceCards.leftSub + ';'
      + '--mp-svc-btn-bg:' + v.serviceCards.leftBtnBg + ';'
      + '--mp-svc-btn-text:' + v.serviceCards.leftBtnText + ';'
      + '--mp-svc-rt-bg:' + v.serviceCards.rtBg + ';'
      + '--mp-svc-rt-title:' + v.serviceCards.rtTitle + ';'
      + '--mp-svc-rt-sub:' + v.serviceCards.rtSub + ';'
      + '--mp-svc-rb-bg:' + v.serviceCards.rbBg + ';'
      + '--mp-svc-rb-title:' + v.serviceCards.rbTitle + ';'
      + '--mp-svc-rb-sub:' + v.serviceCards.rbSub + ';'
      + '--mp-card-bg:' + v.patientCard.bg + ';'
      + '--mp-card-border:' + v.patientCard.border + ';'
      + '--mp-card-title:' + v.patientCard.titleColor + ';'
      + '--mp-card-sub:' + v.patientCard.subColor + ';'
      + '--mp-card-plus:' + v.patientCard.plusStroke + ';'
      + '--mp-card-radius:' + v.patientCard.radius + ';'
      + '--mp-status-bg:' + v.statusPillBg + ';'
      + '--mp-status-text:' + v.statusPillText + ';'
      + '--mp-tab-active:' + v.tabActiveColor + ';';

    var renderedBlocks = [];
    (draft.modules || []).forEach(function (mod) {
      if (!mod.enabled) return;
      if (isResidentRender && mod.type === 'env' && !profile.hasRealEnv) return;
      if (!hasProfileDataForModule(mod.type, profile)) return;
      var inner = renderMiniappSection(mod, draft, profile, v, isResidentRender);
      if (!inner) return;
      var isSel = isCustomMode && selectedModuleId === mod.id;
      var editableInPreview = !isCustomMode && !isResidentRender && (mod.type === 'navGroup' || mod.type === 'quickMenu');
      var diyAttr = isCustomMode
        ? (' data-mp-select="' + esc(mod.id) + '"')
        : (editableInPreview ? (' data-mp-edit-entry="' + esc(mod.type) + '" title="点击编辑' + esc(mod.name) + '"') : '');
      var diyTag = isCustomMode
        ? ('<span class="mp-diy-tag">' + (isSel ? '当前：' : '') + esc(mod.name) + '</span>')
        : (editableInPreview ? ('<span class="mp-diy-tag">点击编辑' + esc(mod.name) + '</span>') : '');
      renderedBlocks.push(
        '<div class="mp-section-wrap' + (isCustomMode || editableInPreview ? ' diy-selectable' : '') + (isSel ? ' diy-selected' : '') + '"' + diyAttr + '>'
        + diyTag + inner + '</div>'
      );
    });

    var bodyContent = renderedBlocks.length
      ? renderedBlocks.join('')
      : '<div style="margin:48px 20px;padding:28px 16px;text-align:center;background:#FFFFFF;border-radius:12px;color:#94A3B8;font-size:13px;">当前未开启可展示的首页模块</div>';

    var tabItems = [
      { key: 'home', label: '首页', active: true },
      { key: 'org', label: '机构中心', active: false }
    ];
    if (profile.hasArticles) {
      tabItems.push({ key: 'news', label: '资讯', active: false });
    }
    tabItems.push({ key: 'mine', label: '我的', active: false });

    var tabbarHtml = '<div class="mp-tabbar cols-' + tabItems.length + '">'
      + tabItems.map(function (t) {
        return '<div class="mp-tabbar-item' + (t.active ? ' active' : '') + '">'
          + window.AppIcons.miniapp.tabIcon(t.key, t.active, v.tabActiveColor)
          + '<span>' + t.label + '</span>'
          + '</div>';
      }).join('')
      + '<span class="mp-home-indicator"></span>'
      + '</div>';

    return '<div class="mp-canvas" ' + (canvasId ? ('id="' + canvasId + '" ') : '') + 'data-theme-preset="' + esc(draft.presetId) + '" style="' + styleVars + '">'
      + '  <div class="mp-header">'
      + '    <div class="mp-status-bar"><span>09:41</span>' + window.AppIcons.miniapp.statusBarIcons() + '</div>'
      + '    <div class="mp-nav-bar">'
      + '      <span class="mp-nav-home">' + window.AppIcons.miniapp.headerHome(v.headerHomeColor, v.headerHomeSolid) + '</span>'
      + '      <span class="mp-nav-title">' + esc(profile.shortName) + '</span>'
      + '      <span class="mp-capsule"><span class="mp-capsule-dots"><i></i><i></i><i></i></span><span class="mp-capsule-sep"></span><span class="mp-capsule-ring"></span></span>'
      + '    </div>'
      + '  </div>'
      + '  <div class="mp-scroll-body">' + bodyContent + '</div>'
      + tabbarHtml
      + '</div>';
  }

  // 旧稿只有图标 ID，保留偏离动作默认值的图。新选择以显式标记为准。
  function pickedNavIcon(slot) {
    if (!slot.iconId) return '';
    return slot.iconSource === 'picked' || slot.iconId !== getEntryFuncDef(slot.action).defaultIconId
      ? slot.iconId : '';
  }

  // 个性化副标题始终展示。默认副标题按各主题原版布局显示。
  function showNavSub(slot, theme, index) {
    if (!slot.sub) return false;
    if (slot.subEdited || slot.sub !== getEntryFuncDef(slot.action).defaultSub || slot.missingReason) return true;
    return theme !== 'lv' && theme !== 'lan' && (theme !== 'huang' || index === 0);
  }

  function navCopyClass(slot) {
    return String(slot.title || '').length > 5 || String(slot.sub || '').length > 9 ? ' is-long-copy' : '';
  }

  // 默认导航与快捷图标分开绘制。三等分、编辑器和自定义装修缩略图使用同一套卡面图形。
  function navArt(slot, index, visual, size) {
    var position = ['left', 'rt', 'rb'][index];
    var picked = pickedNavIcon(slot);
    if (picked && window.MedicalIconLibrary) {
      var svg = window.MedicalIconLibrary.renderSvg(picked, {
        size: size || (index === 0 ? 46 : 34), themeId: visual.artStyle, customColor: visual.customColor
      });
      if (size) return svg;
      var dark = visual.artStyle === 'lv' || (visual.artStyle === 'lan' && index === 0);
      return '<span class="mp-svc-art mp-svc-art-badge ' + (index === 0 ? 'is-left' : 'is-small')
        + (dark ? ' is-on-dark' : '') + '">' + svg + '</span>';
    }
    var art = window.AppIcons.miniapp.serviceCardArt(visual.artStyle, position, visual.customColor);
    if (!size) return art;
    var bg = visual.serviceCards[position + 'Bg'];
    return '<span class="mp-svc-eq-icon" aria-hidden="true" style="width:' + size + 'px;height:' + size
      + 'px;background:' + bg + ';">' + art + '</span>';
  }

  function renderMiniappSection(mod, draft, profile, v, isResidentRender) {
    var title = mod.name;
    var titlePrefix = v.showSectionBar ? '<span class="mp-title-bar"></span>' : '';
    var themeKey = v.artStyle;
    var customCol = v.customColor;

    switch (mod.type) {
      case 'banner':
        var banners = Array.isArray(profile.banners) && profile.banners.length
          ? profile.banners
          : (profile.bannerImage && window.AppStore.isSafeImageSrc(profile.bannerImage)
            ? [{ id: 'b0', url: profile.bannerImage, label: profile.shortName }]
            : []);
        if (!banners.length) return '';
        var safeIdx = Math.max(0, Math.min(banners.length - 1, bannerPreviewIdx));
        bannerPreviewIdx = safeIdx;
        var curBanner = banners[safeIdx];
        var dotsHtml = banners.length > 1
          ? '<div class="mp-banner-dots">'
            + banners.map(function (b, bi) {
              return '<button type="button" class="mp-banner-dot' + (bi === safeIdx ? ' active' : '') + '" data-banner-dot="' + bi + '" aria-label="切换第 ' + (bi + 1) + ' 张轮播图"></button>';
            }).join('')
            + '</div>'
          : '';
        return '<div class="mp-mod-banner">'
          + '<img src="' + esc(curBanner.url) + '" alt="' + esc(curBanner.label || profile.shortName) + '">'
          + dotsHtml
          + '</div>';

      case 'notice':
        if (!profile.notice) return '';
        return '<div class="mp-mod-notice">'
          + '<span class="mp-notice-ico">' + window.AppIcons.miniapp.speakerCircle(v.noticeIconBg) + '</span>'
          + '<span class="mp-notice-text">' + esc(profile.notice) + '</span>'
          + '</div>';

      case 'navGroup':
        ensureEntryConfigs(draft);
        var ng = draft.navGroupConfig;
        var rawSlots = ng.slots || [];
        // 居民端过滤未就绪功能的空按钮，后台保留占位并标注提示
        var slots = rawSlots.map(function (sl) {
          var def = getEntryFuncDef(sl.action);
          var missingReason = def.check(profile);
          return Object.assign({}, sl, { missingReason: missingReason, target: sl.target || def.target });
        });
        if (isResidentRender) {
          slots = slots.filter(function (sl) { return !sl.missingReason; });
          if (!slots.length) return '';
        }

        if (ng.layout === 'equal_3') {
          return '<div class="mp-mod-navgroup is-equal-3" data-nav-layout="equal_3">'
            + slots.map(function (sl, idx) {
              return '<div class="mp-svc-eq-card' + (sl.missingReason ? ' is-unconfigured' : '') + '" data-nav-slot="' + idx + '" data-nav-action="' + esc(sl.action) + '" data-nav-target="' + esc(sl.target) + '">'
                + navArt(sl, idx, v, 44)
                + '  <div class="mp-svc-eq-title">' + esc(sl.title) + '</div>'
                + '  <div class="mp-svc-eq-sub">' + esc(sl.missingReason ? '未配置，居民端隐藏' : (sl.sub || '')) + '</div>'
                + '</div>';
            }).join('')
            + '</div>';
        }

        var s0 = slots[0] || { action: 'booking', title: '预约挂号', sub: '线上预约，快速便捷', iconId: 'appointment', target: '/pages/doctors/index' };
        var s1 = slots[1] || { action: 'depts', title: '科室介绍', sub: '查看坐诊科室', iconId: 'department', target: '/pages/departments/index' };
        var s2 = slots[2] || { action: 'navigation', title: '一键导航', sub: '门店位置指引', iconId: 'navigation', target: 'action:openLocation' };
        var showSubOnLeft = showNavSub(s0, themeKey, 0);

        return '<div class="mp-mod-navgroup" data-nav-layout="left1_right2">'
          + '  <div class="mp-svc-left' + (showSubOnLeft ? ' has-sub' : '') + navCopyClass(s0) + (s0.missingReason ? ' is-unconfigured' : '') + '" data-nav-slot="0" data-nav-action="' + esc(s0.action) + '" data-nav-target="' + esc(s0.target) + '">'
          + '    <div class="mp-svc-left-title">' + esc(s0.title) + '</div>'
          + (showSubOnLeft ? '<div class="mp-svc-left-sub">' + esc(s0.missingReason ? '待配置，居民端隐藏' : s0.sub) + '</div>' : '')
          + '    <span class="mp-svc-cta">立即查看&gt;</span>'
          + navArt(s0, 0, v)
          + '  </div>'
          + '  <div class="mp-svc-right">'
          + '    <div class="mp-svc-small mp-svc-rt' + navCopyClass(s1) + (s1.missingReason ? ' is-unconfigured' : '') + '" data-nav-slot="1" data-nav-action="' + esc(s1.action) + '" data-nav-target="' + esc(s1.target) + '">'
          + '      <div class="mp-svc-small-title">' + esc(s1.title) + '</div>'
          + (showNavSub(s1, themeKey, 1) ? '<div class="mp-svc-small-sub">' + esc(s1.missingReason ? '待配置' : s1.sub) + '</div>' : '')
          + navArt(s1, 1, v)
          + '    </div>'
          + '    <div class="mp-svc-small mp-svc-rb' + navCopyClass(s2) + (s2.missingReason ? ' is-unconfigured' : '') + '" data-nav-slot="2" data-nav-action="' + esc(s2.action) + '" data-nav-target="' + esc(s2.target) + '">'
          + '      <div class="mp-svc-small-title">' + esc(s2.title) + '</div>'
          + (showNavSub(s2, themeKey, 2) ? '<div class="mp-svc-small-sub">' + esc(s2.missingReason ? '待配置' : s2.sub) + '</div>' : '')
          + navArt(s2, 2, v)
          + '    </div>'
          + '  </div>'
          + '</div>';

      case 'quickMenu':
        ensureEntryConfigs(draft);
        var qOver = (draft && draft.quickMenuIcons) || {};
        var qItems = (draft.quickMenuItems || []).map(function (it) {
          var def = getEntryFuncDef(it.action);
          var missingReason = def.check(profile);
          return Object.assign({}, it, {
            iconId: qOver[it.id] || qOver[it.action] || it.iconId || def.defaultIconId,
            target: it.target || def.target,
            missingReason: missingReason
          });
        });
        if (isResidentRender) {
          qItems = qItems.filter(function (it) { return !it.missingReason; });
        }
        if (!qItems.length) return '';
        var colsClass = qItems.length === 3 ? ' cols-3' : (qItems.length <= 2 ? ' cols-2' : '');
        return '<div class="mp-white-card" style="padding:14px 10px;">'
          + '<div class="mp-quick-grid' + colsClass + '">' + qItems.map(function (it) {
            return '<div class="mp-quick-item' + (it.missingReason ? ' is-unconfigured' : '') + '" data-qm-action="' + esc(it.action) + '" data-qm-target="' + esc(it.target) + '">'
              + window.AppIcons.miniapp.quickIcon(it.action, themeKey, it.iconId, customCol)
              + '<span class="mp-quick-label">' + esc(it.title) + '</span>'
              + (it.missingReason ? '<span style="font-size:10px;color:#B45309;">待配置</span>' : '')
              + '</div>';
          }).join('') + '</div></div>';

      case 'doctors':
        if (!profile.doctors || !profile.doctors.length) return '';
        var docLimit = Math.max(1, parseInt(mod.limit, 10) || 2);
        var docs = profile.doctors.slice(0, docLimit);
        var hasMoreDocs = profile.doctors.length > docLimit;
        var headHtml = '<div class="mp-card-head"><span class="mp-card-title">' + titlePrefix + esc(title) + '</span>'
          + (hasMoreDocs ? '<span class="mp-card-more">更多 &gt;</span>' : '') + '</div>';

        if (draft.doctorDisplayStyle === 'style_2') {
          return '<div class="mp-mod-doctors">' + headHtml
            + '<div class="mp-doc-grid-2">' + docs.map(function (d) {
              var photo = (d.avatar && window.AppStore.isSafeImageSrc(d.avatar)) ? d.avatar : window.AppIcons.doctorAvatars.neutral;
              var pill = d.hasSlots === true
                ? '<span class="mp-status-pill" style="margin-top:8px;">有号</span>'
                : (d.hasSlots === false ? '<span class="mp-status-pill full" style="margin-top:8px;">约满</span>' : '');
              return '<div class="mp-doc-card-2">'
                + '<img class="mp-doc-photo" src="' + esc(photo) + '" alt="' + esc(d.name) + '">'
                + '<div class="mp-doc-name" style="font-size:15px;">' + esc(d.name) + '</div>'
                + '<div class="mp-doc-title" style="font-size:12px;margin-top:2px;">' + esc(d.title) + (d.ageLabel ? ' · ' + esc(d.ageLabel) : '') + '</div>'
                + '<div class="mp-doc-dept" style="font-size:12px;margin-top:2px;">' + esc(d.dept) + '</div>'
                + pill + '</div>';
            }).join('') + '</div></div>';
        }

        return '<div class="mp-mod-doctors">' + headHtml
          + '<div>' + docs.map(function (d) {
            var photo = (d.avatar && window.AppStore.isSafeImageSrc(d.avatar)) ? d.avatar : window.AppIcons.doctorAvatars.neutral;
            var pill = d.hasSlots === true
              ? '<span class="mp-status-pill">有号</span>'
              : (d.hasSlots === false ? '<span class="mp-status-pill full">约满</span>' : '');
            return '<div class="mp-doc-row">'
              + '<img class="mp-doc-photo" src="' + esc(photo) + '" alt="' + esc(d.name) + '">'
              + '<div class="mp-doc-info">'
              + '  <div class="mp-doc-top">'
              + '    <div class="mp-doc-name-wrap"><span class="mp-doc-name">' + esc(d.name) + '</span><span class="mp-doc-title">' + esc(d.title) + '</span>' + (d.ageLabel ? '<span class="mp-doc-age-tag">' + esc(d.ageLabel) + '</span>' : '') + '</div>'
              + pill
              + '  </div>'
              + '  <div class="mp-doc-dept">' + esc(d.dept) + '</div>'
              + (d.intro ? '<div class="mp-doc-intro">' + esc(d.intro) + '</div>' : '')
              + '</div></div>';
          }).join('') + '</div></div>';

      case 'projects':
        if (!profile.projects || !profile.projects.length) return '';
        var proLimit = Math.max(1, parseInt(mod.limit, 10) || 2);
        var pros = profile.projects.slice(0, proLimit);
        var hasMorePros = profile.projects.length > proLimit;
        var pHead = '<div class="mp-card-head"><span class="mp-card-title">' + titlePrefix + esc(title) + '</span>'
          + (hasMorePros ? '<span class="mp-card-more">更多 &gt;</span>' : '') + '</div>';

        if (draft.projectDisplayStyle === 'pro_2') {
          return '<div class="mp-white-card">' + pHead
            + '<div class="mp-pro-grid-2">' + pros.map(function (p) {
              var priceText = p.price !== null && p.price !== undefined ? ('¥' + esc(p.price)) : '门店报价';
              return '<div class="mp-pro-card-2">'
                + '<img class="mp-pro-img" src="' + esc(p.thumb) + '" alt="' + esc(p.name) + '">'
                + '<div style="padding:8px 9px;">'
                + '  <div style="font-size:13.5px;font-weight:700;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(p.name) + '</div>'
                + '  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px;">'
                + '    <span style="font-size:14px;font-weight:700;color:' + v.primary + ';">' + priceText + '</span>'
                + '    <span style="font-size:11.5px;color:#8C939A;">' + esc(p.duration) + '分钟</span>'
                + '  </div>'
                + '</div></div>';
            }).join('') + '</div></div>';
        }

        return '<div class="mp-white-card">' + pHead
          + '<div>' + pros.map(function (p) {
            var priceText = p.price !== null && p.price !== undefined ? ('¥' + esc(p.price)) : '门店报价';
            return '<div class="mp-pro-row">'
              + '<img class="mp-pro-img" src="' + esc(p.thumb) + '" alt="' + esc(p.name) + '">'
              + '<div style="flex:1;min-width:0;">'
              + '  <div style="font-size:15px;font-weight:700;color:#222;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(p.name) + '</div>'
              + '  <div style="font-size:12.5px;color:#6B7280;margin-top:3px;">约 ' + esc(p.duration) + ' 分钟</div>'
              + '  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:5px;">'
              + '    <span style="font-size:15px;font-weight:700;color:' + v.primary + ';">' + priceText + '</span>'
              + '    <span class="mp-status-pill" style="height:24px;font-size:12px;">预约</span>'
              + '  </div>'
              + '</div></div>';
          }).join('') + '</div></div>';

      case 'depts':
        if (!profile.depts || !profile.depts.length) return '';
        var hasCustomImgs = profile.depts.some(function (d) { return Boolean(d.image && window.AppStore.isSafeImageSrc(d.image)); });
        return '<div class="mp-white-card">'
          + '<div class="mp-card-head"><span class="mp-card-title">' + titlePrefix + esc(title) + '</span>'
          + (profile.depts.length > 4 ? '<span class="mp-card-more">更多 &gt;</span>' : '') + '</div>'
          + '<div class="mp-dept-grid' + (hasCustomImgs ? ' cols-3' : '') + '">'
          + profile.depts.map(function (dp) {
            return '<div class="mp-dept-item">'
              + (dp.image && window.AppStore.isSafeImageSrc(dp.image)
                ? ('<img src="' + esc(dp.image) + '" alt="' + esc(dp.name) + '" style="width:46px;height:46px;border-radius:12px;object-fit:cover;">')
                : window.AppIcons.miniapp.deptIcon(dp.name, themeKey, dp.iconId, customCol))
              + '<span class="mp-dept-name">' + esc(dp.name) + '</span>'
              + '</div>';
          }).join('')
          + '</div></div>';

      // 就诊卡：轻量横向入口（左侧精致证卡图形 + 中间“添加就诊卡/我的就诊卡” + 右侧单一操作；去除巨型加号/虚线/叶片/无依据副文案）
      case 'card':
        if (!profile.hasCard) return '';
        var cardTp = window.MedicalIconLibrary ? window.MedicalIconLibrary.getThemeTokens(themeKey, customCol) : { tileBg: '#F8FAFC', tileBorder: '#E2E8F0', primary: v.primary };
        var cardIconSvg = window.MedicalIconLibrary
          ? window.MedicalIconLibrary.renderSvg('patient-card', { size: 30, themeId: themeKey, customColor: customCol })
          : '';
        return '<div class="mp-patient-card-lite">'
          + '  <span class="mp-patient-lite-ico" style="background:' + cardTp.tileBg + ';border:1px solid ' + cardTp.tileBorder + ';">' + cardIconSvg + '</span>'
          + '  <div class="mp-patient-lite-main">'
          + '    <div class="mp-patient-lite-title">添加就诊卡</div>'
          + '    <div class="mp-patient-lite-sub">我的就诊卡管理</div>'
          + '  </div>'
          + '  <span class="mp-patient-lite-action" style="color:' + v.primary + ';background:' + cardTp.tileBg + ';border-color:' + cardTp.tileBorder + ';">去添加 &gt;</span>'
          + '</div>';

      // 咨询电话：突出清晰号码与独立“拨打”按钮，绝不在小按钮里挤字；无电话自动隐藏
      case 'phone':
        if (!profile.phone) return '';
        var phoneTp = window.MedicalIconLibrary ? window.MedicalIconLibrary.getThemeTokens(themeKey, customCol) : { tileBg: '#F8FAFC', tileBorder: '#E2E8F0' };
        var phoneSvg = window.MedicalIconLibrary
          ? window.MedicalIconLibrary.renderSvg('telephone', { size: 24, themeId: themeKey, customColor: customCol })
          : window.AppIcons.miniapp.phoneIcon(v.primary);
        return '<div class="mp-white-card" style="padding:13px 14px;"><div class="mp-phone-row">'
          + '  <div class="mp-phone-left">'
          + '    <span class="mp-phone-ico-badge" style="background:' + phoneTp.tileBg + ';border:1px solid ' + phoneTp.tileBorder + ';">' + phoneSvg + '</span>'
          + '    <div style="min-width:0;">'
          + '      <div class="mp-phone-title">' + esc(title) + '</div>'
          + '      <div class="mp-phone-number">' + esc(profile.phone) + '</div>'
          + '    </div>'
          + '  </div>'
          + '  <span class="mp-phone-call-btn" style="background:' + v.statusPillBg + ';color:' + v.statusPillText + ';">拨打</span>'
          + '</div></div>';

      // 机构环境：已上传实景图直接展示；无实景图时后台展示精致建筑空态插画与“上传实景图”入口，居民端自动隐藏不以示意图冒充实景
      case 'env':
        if (profile.envImages && profile.envImages.length) {
          return '<div class="mp-white-card">'
            + '<div class="mp-card-head"><span class="mp-card-title">' + titlePrefix + esc(title) + '</span></div>'
            + '<div class="mp-env-grid">' + profile.envImages.map(function (ev) {
              return '<div class="mp-env-card"><img src="' + esc(ev.img) + '" alt="' + esc(ev.label) + '"><div class="mp-env-cap">' + esc(ev.label) + '</div></div>';
            }).join('') + '</div></div>';
        }
        if (isResidentRender) return '';
        var hallArt = window.AppIcons.makeEnvEmptyIllustration('hall', themeKey);
        var roomArt = window.AppIcons.makeEnvEmptyIllustration('room', themeKey);
        return '<div class="mp-white-card mp-env-empty-wrap">'
          + '<div class="mp-card-head" style="margin-bottom:8px;">'
          + '  <span class="mp-card-title">' + titlePrefix + esc(title) + '</span>'
          + '  <button type="button" class="mp-env-upload-btn" data-go-upload-env="1" style="color:' + v.primary + ';border-color:' + v.primary + ';">上传实景图</button>'
          + '</div>'
          + '<div class="mp-env-grid">'
          + '  <div class="mp-env-card is-placeholder"><img src="' + hallArt + '" alt="候诊区示意图"><div class="mp-env-cap">候诊区 · 待上传实景</div></div>'
          + '  <div class="mp-env-card is-placeholder"><img src="' + roomArt + '" alt="独立诊室示意图"><div class="mp-env-cap">独立诊室 · 待上传实景</div></div>'
          + '</div>'
          + '<div class="mp-env-empty-note">当前未上传门店实景照片，居民端将自动隐藏本模块，不会展示示意图。</div>'
          + '</div>';

      case 'articles':
        if (!profile.articles || !profile.articles.length) return '';
        return '<div class="mp-white-card">'
          + '<div class="mp-card-head"><span class="mp-card-title">' + titlePrefix + esc(title) + '</span>'
          + (profile.articles.length > 2 ? '<span class="mp-card-more">更多 &gt;</span>' : '') + '</div>'
          + profile.articles.map(function (a) {
            return '<div class="mp-simple-row"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(a) + '</span><span style="color:#9CA3AF;">›</span></div>';
          }).join('') + '</div>';

      case 'stores':
        if (!profile.stores || profile.stores.length < 2) return '';
        return '<div class="mp-white-card">'
          + '<div class="mp-card-head"><span class="mp-card-title">' + titlePrefix + esc(title) + '</span></div>'
          + profile.stores.map(function (s) {
            return '<div class="mp-simple-row">'
              + '<span style="display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1;">' + window.AppIcons.miniapp.pinIcon(v.primary) + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(s) + '</span></span>'
              + '<span style="color:' + v.primary + ';font-size:12.5px;flex-shrink:0;">导航 ›</span>'
              + '</div>';
          }).join('') + '</div>';

      default:
        return '';
    }
  }

  // ==================== 导航组三宫格编辑弹窗 ====================
  function openNavGroupEditorModal() {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return;
    }
    var st = getThemeState();
    var draft = st.draft;
    ensureEntryConfigs(draft);
    var profile = window.AppStore.getMiniappPreviewData();
    var themeId = draft.presetId || 'hong';
    var customCol = draft.presetId === 'custom' ? draft.themeColor : '';

    var localCfg = JSON.parse(JSON.stringify(draft.navGroupConfig));
    var slotNamesLeftRight = ['左侧大卡', '右上小卡', '右下小卡'];
    var slotNamesEqual = ['第 1 格', '第 2 格', '第 3 格'];

    window.AppUI.openModal({
      title: '编辑导航组（三宫格入口）',
      size: 'lg',
      body: '<div id="navGroupEditorBody"></div>',
      footer: '<button type="button" class="btn btn-outline" id="btnNavResetDefault">恢复默认</button>'
        + '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btnNavSaveApply">确定应用</button>'
    });

    function drawEditor() {
      var wrap = document.getElementById('navGroupEditorBody');
      if (!wrap) return;
      var slotLabels = localCfg.layout === 'equal_3' ? slotNamesEqual : slotNamesLeftRight;
      var navTheme = resolveVisualTheme(draft);

      wrap.innerHTML = ''
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:10px 12px;background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;">'
        + '  <div style="font-size:12.5px;font-weight:600;color:#1E293B;">版式布局</div>'
        + '  <div class="radio-group">'
        + '    <label class="radio-label"><input type="radio" name="navLayoutMode" value="left1_right2"' + (localCfg.layout !== 'equal_3' ? ' checked' : '') + '><span>左大右二（推荐）</span></label>'
        + '    <label class="radio-label"><input type="radio" name="navLayoutMode" value="equal_3"' + (localCfg.layout === 'equal_3' ? ' checked' : '') + '><span>三等分</span></label>'
        + '  </div>'
        + '</div>'
        + '<div class="entry-editor-list">'
        + localCfg.slots.map(function (sl, idx) {
          var def = getEntryFuncDef(sl.action);
          var warn = def.check(profile);
          return '<div class="entry-editor-card">'
            + '  <div class="entry-editor-head">'
            + '    <span class="tag tag-blue">' + esc(slotLabels[idx]) + '</span>'
            + '    <div style="display:flex;align-items:center;gap:6px;">'
            + '      <span style="font-size:11.5px;color:#64748B;">关联动作：' + esc(sl.target || def.target) + '</span>'
            + '      <button type="button" class="theme-sort-btn" data-nav-swap-prev="' + idx + '" title="前移"' + (idx === 0 ? ' disabled' : '') + '>↑</button>'
            + '      <button type="button" class="theme-sort-btn" data-nav-swap-next="' + idx + '" title="后移"' + (idx === 2 ? ' disabled' : '') + '>↓</button>'
            + '    </div>'
            + '  </div>'
            + '  <div class="entry-editor-grid">'
            + '    <div style="display:flex;align-items:center;gap:10px;">'
            + navArt(sl, idx, navTheme, 42)
            + '      <button type="button" class="btn btn-sm btn-outline" data-nav-pick-icon="' + idx + '">更换图标</button>'
            + '    </div>'
            + '    <div>'
            + '      <div class="entry-field-lbl">绑定功能</div>'
            + '      <select class="form-select rect" style="width:100%;" data-nav-action-sel="' + idx + '">'
            + ENTRY_FUNCTION_CATALOG.map(function (fn) {
              var fnWarn = fn.check(profile);
              return '<option value="' + esc(fn.action) + '"' + (fn.action === sl.action ? ' selected' : '') + '>' + esc(fn.label) + (fnWarn ? '（待完善资料）' : '') + '</option>';
            }).join('')
            + '      </select>'
            + '    </div>'
            + '    <div>'
            + '      <div class="entry-field-lbl">显示标题</div>'
            + '      <input type="text" class="form-control rect" style="width:100%;" maxlength="10" data-nav-title-inp="' + idx + '" value="' + esc(sl.title) + '">'
            + '    </div>'
            + '    <div>'
            + '      <div class="entry-field-lbl">副标题（选填）</div>'
            + '      <input type="text" class="form-control rect" style="width:100%;" maxlength="16" data-nav-sub-inp="' + idx + '" value="' + esc(sl.sub || '') + '">'
            + '    </div>'
            + '  </div>'
            + (warn ? '<div class="entry-warn-note">' + esc(warn) + '</div>' : '')
            + '</div>';
        }).join('')
        + '</div>';

      wrap.querySelectorAll('input[name="navLayoutMode"]').forEach(function (r) {
        r.addEventListener('change', function () {
          localCfg.layout = this.value;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-nav-action-sel]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var idx = Number(this.getAttribute('data-nav-action-sel'));
          var fn = getEntryFuncDef(this.value);
          var picked = pickedNavIcon(localCfg.slots[idx]);
          localCfg.slots[idx].action = fn.action;
          localCfg.slots[idx].title = fn.defaultTitle;
          localCfg.slots[idx].sub = fn.defaultSub;
          localCfg.slots[idx].iconId = picked || fn.defaultIconId;
          if (picked) localCfg.slots[idx].iconSource = 'picked';
          delete localCfg.slots[idx].subEdited;
          localCfg.slots[idx].target = fn.target;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-nav-title-inp]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          localCfg.slots[Number(this.getAttribute('data-nav-title-inp'))].title = this.value;
          window.AppUI.setModalDirty(true);
        });
      });
      wrap.querySelectorAll('[data-nav-sub-inp]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var slot = localCfg.slots[Number(this.getAttribute('data-nav-sub-inp'))];
          slot.sub = this.value;
          slot.subEdited = true;
          window.AppUI.setModalDirty(true);
        });
      });
      wrap.querySelectorAll('[data-nav-swap-prev]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-nav-swap-prev'));
          if (idx <= 0) return;
          var tmp = localCfg.slots[idx - 1];
          localCfg.slots[idx - 1] = localCfg.slots[idx];
          localCfg.slots[idx] = tmp;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-nav-swap-next]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-nav-swap-next'));
          if (idx >= 2) return;
          var tmp = localCfg.slots[idx + 1];
          localCfg.slots[idx + 1] = localCfg.slots[idx];
          localCfg.slots[idx] = tmp;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-nav-pick-icon]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-nav-pick-icon'));
          if (!window.MedicalIconLibrary) return;
          window.MedicalIconLibrary.openPickerModal({
            title: '选择导航组图标 · ' + slotLabels[idx],
            selectedId: localCfg.slots[idx].iconId,
            themeId: themeId,
            customColor: customCol,
            nested: true,
            onSelect: function (iconId) {
              localCfg.slots[idx].iconId = iconId;
              localCfg.slots[idx].iconSource = 'picked';
              window.AppUI.setModalDirty(true);
              drawEditor();
            }
          });
        });
      });
    }

    drawEditor();

    document.getElementById('btnNavResetDefault').addEventListener('click', function () {
      localCfg = window.AppStore.buildDefaultNavGroupConfig();
      window.AppUI.setModalDirty(true);
      drawEditor();
    });

    document.getElementById('btnNavSaveApply').addEventListener('click', function () {
      for (var i = 0; i < localCfg.slots.length; i++) {
        localCfg.slots[i].title = String(localCfg.slots[i].title || '').trim();
        localCfg.slots[i].sub = String(localCfg.slots[i].sub || '').trim();
        if (!localCfg.slots[i].title) {
          window.AppUI.toast('第 ' + (i + 1) + ' 格标题不能为空', 'warning');
          return;
        }
      }
      captureScroll();
      st.draft.navGroupConfig = JSON.parse(JSON.stringify(localCfg));
      if (!persistTheme()) return;
      window.AppUI.closeModal(true);
      render();
      window.AppUI.toast('导航组配置已更新', 'success');
    });
  }

  // ==================== 快捷菜单编辑弹窗 ====================
  function openQuickMenuEditorModal() {
    if (!window.AppStore.canEdit()) {
      window.AppUI.toast('当前角色无编辑权限', 'warning');
      return;
    }
    var st = getThemeState();
    var draft = st.draft;
    ensureEntryConfigs(draft);
    var profile = window.AppStore.getMiniappPreviewData();
    var themeId = draft.presetId || 'hong';
    var customCol = draft.presetId === 'custom' ? draft.themeColor : '';

    var localItems = JSON.parse(JSON.stringify(draft.quickMenuItems));

    window.AppUI.openModal({
      title: '编辑快捷菜单入口',
      size: 'lg',
      body: '<div id="quickMenuEditorBody"></div>',
      footer: '<button type="button" class="btn btn-outline" id="btnQmResetDefault">恢复默认</button>'
        + '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="btnQmSaveApply">确定应用</button>'
    });

    function drawEditor() {
      var wrap = document.getElementById('quickMenuEditorBody');
      if (!wrap) return;
      var tp = window.MedicalIconLibrary ? window.MedicalIconLibrary.getThemeTokens(themeId, customCol) : { tileBg: '#F8FAFC', tileBorder: '#E2E8F0' };

      wrap.innerHTML = ''
        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">'
        + '  <span style="font-size:12px;color:#64748B;">可增删、更换功能、替换图标并调整排序（建议 4 项，最多 8 项）。</span>'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" id="btnQmAddItem"' + (localItems.length >= 8 ? ' disabled' : '') + '>+ 添加快捷入口</button>'
        + '</div>'
        + '<div class="entry-editor-list">'
        + localItems.map(function (it, idx) {
          var def = getEntryFuncDef(it.action);
          var warn = def.check(profile);
          var iconSvg = window.MedicalIconLibrary
            ? window.MedicalIconLibrary.renderSvg(it.iconId || def.defaultIconId, { size: 30, themeId: themeId, customColor: customCol })
            : '';
          return '<div class="entry-editor-card is-compact">'
            + '  <div class="entry-editor-row-qm">'
            + '    <span class="entry-icon-preview" style="background:' + tp.tileBg + ';border:1px solid ' + tp.tileBorder + ';">' + iconSvg + '</span>'
            + '    <button type="button" class="btn btn-sm btn-outline" data-qm-pick-icon="' + idx + '">换图标</button>'
            + '    <select class="form-select rect" style="width:150px;" data-qm-action-sel="' + idx + '">'
            + ENTRY_FUNCTION_CATALOG.map(function (fn) {
              return '<option value="' + esc(fn.action) + '"' + (fn.action === it.action ? ' selected' : '') + '>' + esc(fn.label) + '</option>';
            }).join('')
            + '    </select>'
            + '    <input type="text" class="form-control rect" style="flex:1;min-width:110px;" maxlength="8" data-qm-title-inp="' + idx + '" value="' + esc(it.title) + '" placeholder="入口标题">'
            + '    <div style="display:inline-flex;gap:4px;">'
            + '      <button type="button" class="theme-sort-btn" data-qm-up="' + idx + '" title="上移"' + (idx === 0 ? ' disabled' : '') + '>↑</button>'
            + '      <button type="button" class="theme-sort-btn" data-qm-down="' + idx + '" title="下移"' + (idx === localItems.length - 1 ? ' disabled' : '') + '>↓</button>'
            + '      <button type="button" class="theme-sort-btn" data-qm-del="' + idx + '" title="删除"' + (localItems.length <= 1 ? ' disabled' : '') + '>×</button>'
            + '    </div>'
            + '  </div>'
            + (warn ? '<div class="entry-warn-note">' + esc(warn) + '</div>' : '')
            + '</div>';
        }).join('')
        + '</div>';

      var addBtn = document.getElementById('btnQmAddItem');
      if (addBtn) {
        addBtn.addEventListener('click', function () {
          if (localItems.length >= 8) return;
          var used = {};
          localItems.forEach(function (x) { used[x.action] = true; });
          var nextFn = ENTRY_FUNCTION_CATALOG.filter(function (f) { return !used[f.action]; })[0] || ENTRY_FUNCTION_CATALOG[0];
          localItems.push({
            id: 'qm_' + Date.now() + '_' + localItems.length,
            action: nextFn.action,
            title: nextFn.defaultTitle,
            iconId: nextFn.defaultIconId,
            target: nextFn.target
          });
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      }
      wrap.querySelectorAll('[data-qm-action-sel]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var idx = Number(this.getAttribute('data-qm-action-sel'));
          var fn = getEntryFuncDef(this.value);
          localItems[idx].action = fn.action;
          localItems[idx].title = fn.defaultTitle;
          localItems[idx].iconId = fn.defaultIconId;
          localItems[idx].target = fn.target;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-qm-title-inp]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          localItems[Number(this.getAttribute('data-qm-title-inp'))].title = this.value;
          window.AppUI.setModalDirty(true);
        });
      });
      wrap.querySelectorAll('[data-qm-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-qm-up'));
          if (idx <= 0) return;
          var t = localItems[idx - 1];
          localItems[idx - 1] = localItems[idx];
          localItems[idx] = t;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-qm-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-qm-down'));
          if (idx >= localItems.length - 1) return;
          var t = localItems[idx + 1];
          localItems[idx + 1] = localItems[idx];
          localItems[idx] = t;
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-qm-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-qm-del'));
          if (localItems.length <= 1) return;
          localItems.splice(idx, 1);
          window.AppUI.setModalDirty(true);
          drawEditor();
        });
      });
      wrap.querySelectorAll('[data-qm-pick-icon]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(this.getAttribute('data-qm-pick-icon'));
          if (!window.MedicalIconLibrary) return;
          window.MedicalIconLibrary.openPickerModal({
            title: '选择快捷菜单图标 · ' + (localItems[idx].title || ''),
            selectedId: localItems[idx].iconId,
            themeId: themeId,
            customColor: customCol,
            nested: true,
            onSelect: function (iconId) {
              localItems[idx].iconId = iconId;
              window.AppUI.setModalDirty(true);
              drawEditor();
            }
          });
        });
      });
    }

    drawEditor();

    document.getElementById('btnQmResetDefault').addEventListener('click', function () {
      localItems = window.AppStore.buildDefaultQuickMenuItems();
      window.AppUI.setModalDirty(true);
      drawEditor();
    });

    document.getElementById('btnQmSaveApply').addEventListener('click', function () {
      for (var i = 0; i < localItems.length; i++) {
        localItems[i].title = String(localItems[i].title || '').trim();
        if (!localItems[i].title) {
          window.AppUI.toast('第 ' + (i + 1) + ' 项快捷入口标题不能为空', 'warning');
          return;
        }
      }
      captureScroll();
      st.draft.quickMenuItems = JSON.parse(JSON.stringify(localItems));
      st.draft.quickMenuIcons = {};
      if (!persistTheme()) return;
      window.AppUI.closeModal(true);
      render();
      window.AppUI.toast('快捷菜单配置已更新', 'success');
    });
  }

  function renderPhoneStage(draft, profile, isCustomMode, selectedModuleId) {
    return '<div class="phone-stage">'
      + '  <div class="phone-stage-hint">'
      + '    <span>预览</span>'
      + '    <button type="button" class="btn btn-sm btn-outline" id="openFullSizePreviewBtn" style="height:24px;padding:0 9px;font-size:11.5px;">'
      + window.AppIcons.get('expand') + ' 原尺寸</button>'
      + '  </div>'
      + '  <div class="phone-scale-viewport" id="phoneScaleViewport">'
      + '    <div class="mp-scale-box" id="mpScaleBox">'
      + buildMiniappCanvasHtml(draft, profile, isCustomMode, selectedModuleId, 'mpLiveCanvas')
      + '    </div>'
      + '  </div>'
      + '</div>';
  }

  function updatePhoneScale() {
    var vp = document.getElementById('phoneScaleViewport');
    var box = document.getElementById('mpScaleBox');
    var canvas = document.getElementById('mpLiveCanvas');
    if (!vp || !box || !canvas) return;
    var availW = Math.max(200, vp.clientWidth - 8);
    var availH = Math.max(360, vp.clientHeight - 8);
    var scale = Math.min(1, availW / 375, availH / 816);
    box.style.width = Math.round(375 * scale) + 'px';
    box.style.height = Math.round(816 * scale) + 'px';
    canvas.style.transform = 'scale(' + scale.toFixed(4) + ')';
  }

  function openFullSizePreviewModal() {
    var st = getThemeState();
    var profile = window.AppStore.getMiniappPreviewData();
    window.AppUI.openModal({
      title: '小程序原尺寸预览',
      size: 'sm',
      body: '<div class="fullsize-preview-wrap">'
        + buildMiniappCanvasHtml(st.draft, profile, false, null, 'mpFullSizeCanvas')
        + '</div>',
      footer: '<button type="button" class="btn btn-primary" data-close-modal="1">关闭</button>'
    });
  }

  function renderPresetMiniCard(p) {
    var sc = p.serviceCards;
    return '<div class="preset-mini-ui" style="background:' + p.bg + ';">'
      + '<div class="preset-mini-grid">'
      + '  <div class="preset-mini-left" style="background:' + sc.leftBg + ';">'
      + '    <span style="width:22px;height:4px;border-radius:2px;background:' + sc.leftTitle + ';opacity:.78;"></span>'
      + '    <span class="preset-mini-btn" style="background:' + sc.leftBtnBg + ';"></span>'
      + '  </div>'
      + '  <div class="preset-mini-right">'
      + '    <span class="preset-mini-rt" style="background:' + sc.rtBg + ';"></span>'
      + '    <span class="preset-mini-rb" style="background:' + sc.rbBg + ';"></span>'
      + '  </div>'
      + '</div>'
      + '<div class="preset-mini-doc">'
      + '  <span class="preset-mini-doc-dot" style="background:' + p.primary + ';opacity:.7;"></span>'
      + '  <span class="preset-mini-doc-pill" style="background:' + p.statusPillBg + ';"></span>'
      + '</div>'
      + '</div>';
  }

  function renderOneClickView(st, profile) {
    var draft = st.draft;
    ensureEntryConfigs(draft);
    var canEdit = window.AppStore.canEdit();
    var disAttr = canEdit ? '' : ' disabled';

    var presetsHtml = window.AppStore.THEME_PRESETS.map(function (p) {
      var active = draft.presetId === p.id;
      return '<button type="button" class="preset-theme-card' + (active ? ' active' : '') + '" data-preset-id="' + p.id + '"' + disAttr + '>'
        + renderPresetMiniCard(p)
        + '<div class="preset-meta-col">'
        + '  <div style="display:flex;align-items:center;gap:5px;min-width:0;">'
        + '    <span class="preset-name">' + esc(p.label) + '</span>'
        + (p.isDefault ? '<span class="preset-default-badge">默认</span>' : '')
        + '  </div>'
        + (active ? '<span class="preset-active-mark">已选</span>' : '')
        + '</div>'
        + '</button>';
    }).join('');

    var customBanner = draft.presetId === 'custom'
      ? '<div class="custom-color-banner"><span class="custom-color-dot" style="background:' + esc(draft.themeColor) + ';"></span><span>当前使用自定义主色 ' + esc(draft.themeColor) + '</span></div>'
      : '';

    var enabledWithData = 0;
    var manualClosed = 0;
    (draft.modules || []).forEach(function (m) {
      var hasData = hasProfileDataForModule(m.type, profile);
      if (hasData) {
        if (m.enabled) enabledWithData++;
        else manualClosed++;
      }
    });
    var missingList = getMissingModules(profile);

    var navMod = (draft.modules || []).filter(function (m) { return m.id === 'navGroup'; })[0];
    var qmMod = (draft.modules || []).filter(function (m) { return m.id === 'quickMenu'; })[0];
    var onlyNavActive = Boolean(navMod && navMod.enabled && (!qmMod || !qmMod.enabled));
    var onlyQmActive = Boolean(qmMod && qmMod.enabled && (!navMod || !navMod.enabled));
    var dupActions = getDuplicateEntryActions(draft);
    var dupLabels = dupActions.map(function (a) { return getEntryFuncDef(a).label; });
    var dupPhoneHint = hasPhoneEntryInActiveNavOrQuick(draft);

    var entryModeBarHtml = ''
      + '<div class="entry-mode-switch-box">'
      + '  <span style="font-size:11.5px;color:#475569;font-weight:600;">入口模式</span>'
      + '  <div style="display:inline-flex;gap:5px;">'
      + '    <button type="button" class="btn btn-sm ' + (onlyNavActive ? 'btn-primary' : 'btn-outline') + '" id="btnEntryOnlyNav"' + disAttr + ' style="height:24px;padding:0 8px;font-size:11px;">只用导航组</button>'
      + '    <button type="button" class="btn btn-sm ' + (onlyQmActive ? 'btn-primary' : 'btn-outline') + '" id="btnEntryOnlyQuick"' + disAttr + ' style="height:24px;padding:0 8px;font-size:11px;">只用快捷菜单</button>'
      + '  </div>'
      + '</div>';

    var dupAlertHtml = dupLabels.length
      ? '<div class="entry-dup-alert">'
        + '  <span>导航组与快捷菜单存在重复功能：' + esc(dupLabels.join('、')) + '</span>'
        + (canEdit ? '<button type="button" class="btn btn-sm btn-outline" id="btnDedupeEntries" style="height:22px;padding:0 8px;font-size:11px;">一键去重</button>' : '')
        + '</div>'
      : '';

    var phoneDupHtml = dupPhoneHint
      ? '<div class="entry-dup-hint">首页入口已含一键拨号，可按需关闭“咨询电话”避免同屏重复。</div>'
      : '';

    var modTotal = (draft.modules || []).length;
    var modulesListHtml = (draft.modules || []).map(function (m, idx) {
      var hasData = hasProfileDataForModule(m.type, profile);
      var cls = !hasData ? 'hidden-auto' : (m.enabled ? 'visible' : 'closed-manual');
      var subText = !hasData ? '<div style="font-size:11px;color:#B45309;">暂无内容，小程序不显示</div>'
        : (!m.enabled ? '<div style="font-size:11px;color:#94A3B8;">已关闭</div>'
          : (m.type === 'env' && !profile.hasRealEnv ? '<div style="font-size:11px;color:#B45309;">待上传实景图（居民端自动隐藏）</div>' : ''));
      var editBtnHtml = (m.type === 'navGroup' || m.type === 'quickMenu')
        ? '<button type="button" class="btn btn-sm btn-soft-primary theme-entry-edit-btn" data-edit-entry="' + esc(m.type) + '"' + disAttr + '>编辑</button>'
        : '';
      return '<div class="auto-module-row ' + cls + '" data-oneclick-row="' + esc(m.id) + '"' + (canEdit ? ' draggable="true" data-drag-id="' + esc(m.id) + '" title="可上下移动或拖动排序"' : '') + '>'
        + '  <div class="auto-module-main"><strong>' + esc(m.name) + '</strong>' + subText + '</div>'
        + '  <div class="auto-module-ops">'
        + editBtnHtml
        + '    <button type="button" class="theme-sort-btn" data-oneclick-up="' + idx + '" aria-label="上移" title="上移"' + (!canEdit || idx === 0 ? ' disabled' : '') + '>↑</button>'
        + '    <button type="button" class="theme-sort-btn" data-oneclick-down="' + idx + '" aria-label="下移" title="下移"' + (!canEdit || idx === modTotal - 1 ? ' disabled' : '') + '>↓</button>'
        + '    <label class="switch" title="开启或关闭模块"><input type="checkbox" data-quick-toggle="' + esc(m.id) + '" ' + (m.enabled ? 'checked' : '') + disAttr + '><span class="switch-slider"></span></label>'
        + '  </div>'
        + '</div>';
    }).join('');

    var hiddenHtml = missingList.length
      ? missingList.map(function (h) {
        return '<div class="auto-module-row hidden-auto">'
          + '  <div><strong>' + esc(h.name) + '</strong><div style="font-size:11px;color:#B45309;margin-top:2px;">' + esc(h.reason) + '</div></div>'
          + '  <span class="tag tag-amber">缺资料</span>'
          + '</div>';
      }).join('')
      : '<div style="padding:8px 10px;border-radius:8px;background:#F8FAFC;color:#64748B;font-size:12px;">暂无缺资料模块</div>';

    var draftChanged = JSON.stringify(st.draft) !== JSON.stringify(st.published);

    return '<div class="theme-workspace">'
      + '<div class="theme-panel">'
      + '  <h3 class="theme-panel-title">主题（五色）</h3>'
      + customBanner
      + '  <div class="preset-theme-list">' + presetsHtml + '</div>'
      + '  <h3 class="theme-panel-title" style="margin-top:6px;">排版</h3>'
      + '  <div style="font-size:12px;font-weight:600;margin-bottom:5px;display:flex;justify-content:space-between;"><span>医生排版</span><span style="color:#8592A6;font-weight:400;">' + (profile.hasDoctors ? '' : '暂无医生') + '</span></div>'
      + '  <div class="style-option-grid">'
      + '    <div class="style-option-card' + (draft.doctorDisplayStyle === 'style_1' ? ' active' : '') + '" data-doc-style="style_1">'
      + '      <div class="style-card-head"><span>列表</span></div>'
      + '      <div class="style-mini-wireframe"><div style="display:flex;gap:5px;align-items:center;margin-bottom:4px;"><span style="width:14px;height:14px;border-radius:50%;background:#CBD5E1;"></span><span style="flex:1;height:10px;background:#DCE7FA;border-radius:3px;"></span></div><div style="display:flex;gap:5px;align-items:center;"><span style="width:14px;height:14px;border-radius:50%;background:#CBD5E1;"></span><span style="flex:1;height:10px;background:#E8EEF6;border-radius:3px;"></span></div></div>'
      + '    </div>'
      + '    <div class="style-option-card' + (draft.doctorDisplayStyle === 'style_2' ? ' active' : '') + '" data-doc-style="style_2">'
      + '      <div class="style-card-head"><span>双列</span></div>'
      + '      <div class="style-mini-wireframe" style="display:grid;grid-template-columns:1fr 1fr;gap:5px;"><div style="height:32px;background:#DCE7FA;border-radius:4px;"></div><div style="height:32px;background:#E8EEF6;border-radius:4px;"></div></div>'
      + '    </div>'
      + '  </div>'
      + '  <div style="font-size:12px;font-weight:600;margin-bottom:5px;display:flex;justify-content:space-between;"><span>项目排版</span><span style="color:#8592A6;font-weight:400;">' + (profile.hasProjects ? '' : '暂无项目') + '</span></div>'
      + '  <div class="style-option-grid">'
      + '    <div class="style-option-card' + (draft.projectDisplayStyle === 'pro_1' ? ' active' : '') + '" data-pro-style="pro_1">'
      + '      <div class="style-card-head"><span>横排</span></div>'
      + '      <div class="style-mini-wireframe"><div style="height:12px;background:#DCE7FA;border-radius:4px;margin-bottom:5px;"></div><div style="height:12px;background:#E8EEF6;border-radius:4px;"></div></div>'
      + '    </div>'
      + '    <div class="style-option-card' + (draft.projectDisplayStyle === 'pro_2' ? ' active' : '') + '" data-pro-style="pro_2">'
      + '      <div class="style-card-head"><span>双列</span></div>'
      + '      <div class="style-mini-wireframe" style="display:grid;grid-template-columns:1fr 1fr;gap:5px;"><div style="height:32px;background:#DCE7FA;border-radius:4px;"></div><div style="height:32px;background:#E8EEF6;border-radius:4px;"></div></div>'
      + '    </div>'
      + '  </div>'
      + '</div>'

      + renderPhoneStage(draft, profile, false, null)

      + '<div class="theme-panel" id="themeRightPanel">'
      + '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">'
      + '    <h3 class="theme-panel-title" style="margin:0;">首页模块</h3>'
      + '    <span class="tag ' + (draftChanged ? 'tag-amber' : 'tag-green') + '">' + (draftChanged ? '草稿未发布' : '与线上一致') + '</span>'
      + '  </div>'
      + '  <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">'
      + '    <button type="button" class="btn btn-primary" id="themeSaveDraftBtn"' + disAttr + '>' + window.AppIcons.get('check') + ' 保存草稿</button>'
      + '    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
      + '      <button type="button" class="btn btn-outline" id="themeRestoreBtn"' + disAttr + '>恢复上次保存</button>'
      + '      <button type="button" class="btn btn-soft-primary" id="themeGoCustomBtn">自定义装修</button>'
      + '    </div>'
      + '  </div>'
      + '  <div style="font-size:11.5px;color:#8592A6;margin-bottom:8px;">上次保存：' + esc(st.lastSavedAt || '-') + '</div>'
      + '  <div class="assemble-stat-row">'
      + '    <div class="assemble-stat-chip"><div class="assemble-stat-num" style="color:#15803D;">' + enabledWithData + '</div><div class="assemble-stat-lbl">展示中</div></div>'
      + '    <div class="assemble-stat-chip"><div class="assemble-stat-num" style="color:#475569;">' + manualClosed + '</div><div class="assemble-stat-lbl">已关闭</div></div>'
      + '    <div class="assemble-stat-chip"><div class="assemble-stat-num" style="color:#B45309;">' + missingList.length + '</div><div class="assemble-stat-lbl">缺资料</div></div>'
      + '  </div>'
      + entryModeBarHtml
      + dupAlertHtml
      + phoneDupHtml
      + '  <div style="margin-bottom:12px;">' + modulesListHtml + '</div>'
      + '  <div style="font-size:12px;font-weight:700;color:#64748B;margin-bottom:6px;">无内容模块（' + missingList.length + '）</div>'
      + '  <div>' + hiddenHtml + '</div>'
      + '</div>'
      + '</div>';
  }

  function renderCustomView(st, profile) {
    var draft = st.draft;
    ensureEntryConfigs(draft);
    var acct = window.AppStore.getActiveAccount();
    var selectedMod = (draft.modules || []).filter(function (m) { return m.id === st.selectedModuleId; })[0] || draft.modules[0] || null;
    if (selectedMod) st.selectedModuleId = selectedMod.id;

    var addedIds = (draft.modules || []).map(function (m) { return m.id; });
    var addableModules = window.AppStore.ALL_MINIAPP_MODULES.filter(function (m) {
      return addedIds.indexOf(m.id) === -1;
    });

    var quickDots = window.AppStore.THEME_PRESETS.map(function (p) {
      var active = draft.presetId === p.id;
      return '<button type="button" class="quick-chip' + (active ? ' active' : '') + '" data-preset-id="' + p.id + '" style="display:inline-flex;align-items:center;gap:4px;">'
        + '<span style="width:10px;height:10px;border-radius:3px;background:' + p.primary + ';display:inline-block;"></span>' + p.shortLabel + '</button>';
    }).join('');

    var addedListHtml = (draft.modules || []).map(function (mod, idx) {
      var def = window.AppStore.ALL_MINIAPP_MODULES.filter(function (x) { return x.id === mod.id; })[0] || { badge: '项' };
      var isSel = selectedMod && selectedMod.id === mod.id;
      var hasData = hasProfileDataForModule(mod.type, profile);
      var statusDesc = !hasData ? '暂无内容' : (mod.enabled ? '展示中' : '已关闭');
      return '<div class="diy-module-card' + (isSel ? ' selected' : '') + '" draggable="true" data-drag-id="' + esc(mod.id) + '" data-select-mod="' + esc(mod.id) + '" title="可拖动调整顺序">'
        + '  <span class="diy-num-badge">' + (idx + 1) + '</span>'
        + '  <div class="diy-mod-meta">'
        + '    <div class="diy-mod-name">' + esc(mod.name) + '</div>'
        + '    <div class="diy-mod-sub">' + statusDesc + '</div>'
        + '  </div>'
        + '  <div class="diy-mod-ops">'
        + '    <button type="button" class="diy-op-btn" data-move-up="' + idx + '" title="上移" ' + (idx === 0 ? 'disabled' : '') + '>↑</button>'
        + '    <button type="button" class="diy-op-btn" data-move-down="' + idx + '" title="下移" ' + (idx === draft.modules.length - 1 ? 'disabled' : '') + '>↓</button>'
        + '    <button type="button" class="diy-op-btn" data-remove-mod="' + esc(mod.id) + '" title="移除">×</button>'
        + '  </div>'
        + '</div>';
    }).join('');

    var addableHtml = addableModules.length
      ? addableModules.map(function (m) {
        var missing = !hasProfileDataForModule(m.type, profile);
        return '<div class="diy-module-card" style="cursor:default;">'
          + '  <span class="diy-num-badge" style="background:#FEF3C7;color:#B45309;">' + esc(m.badge) + '</span>'
          + '  <div class="diy-mod-meta">'
          + '    <div class="diy-mod-name">' + esc(m.name) + '</div>'
          + '    <div class="diy-mod-sub">' + (missing ? '暂无内容，添加后不显示' : '未添加') + '</div>'
          + '  </div>'
          + '  <button type="button" class="btn btn-sm btn-soft-primary" data-add-mod="' + esc(m.id) + '">添加</button>'
          + '</div>';
      }).join('')
      : '<div style="font-size:12px;color:#94A3B8;padding:6px 0;">无更多可添加模块</div>';

    var showLimitInput = selectedMod && (selectedMod.type === 'doctors' || selectedMod.type === 'projects');
    var canEdit = window.AppStore.canEdit();
    var disAttr = canEdit ? '' : ' disabled';
    var themeId = draft.presetId || 'hong';
    var customCol = draft.presetId === 'custom' ? draft.themeColor : '';

    var entryConfigHtml = '';
    if (selectedMod && selectedMod.type === 'navGroup') {
      var navTheme = resolveVisualTheme(draft);
      entryConfigHtml = '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #E2E8F0;">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">'
        + '  <span style="font-size:12px;font-weight:600;color:#334155;">导航组内容（' + (draft.navGroupConfig.layout === 'equal_3' ? '三等分' : '左大右二') + '）</span>'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" data-edit-entry="navGroup"' + disAttr + '>编辑三宫格</button>'
        + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:5px;">'
        + (draft.navGroupConfig.slots || []).map(function (sl, idx) {
          return '<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;background:#fff;border:1px solid #E2E8F0;border-radius:7px;">'
            + navArt(sl, idx, navTheme, 24)
            + '<span style="font-size:12px;font-weight:600;color:#1E293B;">' + esc(sl.title) + '</span>'
            + '<span style="font-size:11px;color:#64748B;margin-left:auto;">' + esc(getEntryFuncDef(sl.action).label) + '</span>'
            + '</div>';
        }).join('')
        + '</div></div>';
    } else if (selectedMod && selectedMod.type === 'quickMenu' && window.MedicalIconLibrary) {
      var qOver = draft.quickMenuIcons || {};
      entryConfigHtml = '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #E2E8F0;">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">'
        + '  <span style="font-size:12px;font-weight:600;color:#334155;">快捷菜单入口配置</span>'
        + '  <button type="button" class="btn btn-sm btn-soft-primary" data-edit-entry="quickMenu"' + disAttr + '>编辑全部</button>'
        + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:6px;">'
        + (draft.quickMenuItems || []).map(function (it, idx) {
          var curId = qOver[it.id] || qOver[it.action] || it.iconId || getEntryFuncDef(it.action).defaultIconId;
          return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;">'
            + '<div style="display:flex;align-items:center;gap:8px;min-width:0;">'
            + '  <span style="display:inline-flex;flex-shrink:0;">' + window.MedicalIconLibrary.renderSvg(curId, { size: 26, themeId: themeId, customColor: customCol }) + '</span>'
            + '  <span style="font-size:12px;font-weight:500;color:#1E293B;">' + esc(it.title) + '</span>'
            + '</div>'
            + '<button type="button" class="btn btn-sm btn-outline" data-pick-quick-icon="' + idx + '" data-cur-icon="' + esc(curId) + '"' + disAttr + '>更换图标</button>'
            + '</div>';
        }).join('')
        + '</div></div>';
    }

    return '<div class="theme-workspace">'
      + '<div class="theme-panel">'
      + '  <h3 class="theme-panel-title">首页模块</h3>'
      + '  <p class="theme-panel-desc">在列表中拖动或点击上下按钮调整展示顺序。</p>'
      + '  <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">'
      + '    <input type="color" id="diyColorInput" value="' + esc(isValidHexColor(draft.themeColor) ? draft.themeColor : '#B14B39') + '" style="width:34px;height:28px;border:1px solid #D8E1EE;border-radius:6px;cursor:pointer;padding:2px;" aria-label="自定义主色"' + disAttr + '>'
      + '    <span style="font-family:Consolas,monospace;font-size:12px;color:#334155;">' + esc(draft.themeColor) + '</span>'
      + (draft.presetId === 'custom' ? '<span class="tag tag-gray">自定义</span>' : '')
      + '    <button type="button" class="btn btn-sm btn-outline" id="diyResetColorBtn" style="margin-left:auto;"' + disAttr + '>恢复朱砂红</button>'
      + '  </div>'
      + '  <div class="quick-chips" style="margin-bottom:10px;">' + quickDots + '</div>'
      + '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">'
      + '    <div><div style="font-size:11.5px;font-weight:600;margin-bottom:4px;">医生排版</div>'
      + '      <select class="form-select rect" id="diyDocStyleSel" style="width:100%;height:30px;padding:0 8px;"' + disAttr + '>'
      + '        <option value="style_1" ' + (draft.doctorDisplayStyle === 'style_1' ? 'selected' : '') + '>列表</option>'
      + '        <option value="style_2" ' + (draft.doctorDisplayStyle === 'style_2' ? 'selected' : '') + '>双列</option>'
      + '      </select></div>'
      + '    <div><div style="font-size:11.5px;font-weight:600;margin-bottom:4px;">项目排版</div>'
      + '      <select class="form-select rect" id="diyProStyleSel" style="width:100%;height:30px;padding:0 8px;"' + disAttr + '>'
      + '        <option value="pro_1" ' + (draft.projectDisplayStyle === 'pro_1' ? 'selected' : '') + '>横排</option>'
      + '        <option value="pro_2" ' + (draft.projectDisplayStyle === 'pro_2' ? 'selected' : '') + '>双列</option>'
      + '      </select></div>'
      + '  </div>'
      + '  <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin:8px 0 6px;"><span>已添加模块</span><span style="color:#64748B;">' + draft.modules.length + '</span></div>'
      + '  <div>' + addedListHtml + '</div>'
      + '  <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin:12px 0 6px;"><span>可添加模块</span><span style="color:#64748B;">' + addableModules.length + '</span></div>'
      + '  <div>' + addableHtml + '</div>'
      + '</div>'

      + renderPhoneStage(draft, profile, true, st.selectedModuleId)

      + '<div class="theme-panel" id="themeRightPanel">'
      + '  <h3 class="theme-panel-title">模块属性</h3>'
      + (selectedMod
        ? '<div style="margin-bottom:14px;padding:12px;background:#F8FAFD;border:1px solid #E6ECF5;border-radius:9px;">'
          + '  <div style="font-size:12px;font-weight:600;margin-bottom:5px;">模块名称</div>'
          + '  <input type="text" class="form-control rect" id="diyModTitleInput" value="' + esc(selectedMod.name) + '" maxlength="20" style="width:100%;margin-bottom:10px;"' + disAttr + '>'
          + (showLimitInput
            ? '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12px;"><span>首页显示条数：</span><input type="number" min="1" max="10" step="1" class="form-control rect" id="diyModLimitInput" value="' + (selectedMod.limit || 2) + '" style="width:72px;height:28px;"' + disAttr + '></div>'
            : '')
          + '  <label class="checkbox-label"><input type="checkbox" id="diyModEnabledCheck" ' + (selectedMod.enabled ? 'checked' : '') + disAttr + '> 显示该模块</label>'
          + entryConfigHtml
          + '</div>'
        : '<div style="padding:14px;color:#94A3B8;font-size:12px;">请选择一个首页模块进行编辑</div>')
      + '  <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">'
      + '    <button type="button" class="btn btn-primary" id="themeSaveDraftBtn"' + disAttr + '>' + window.AppIcons.get('check') + ' 保存草稿</button>'
      + '    <button type="button" class="btn btn-outline" id="themeRestoreBtn"' + disAttr + '>恢复上次保存</button>'
      + (acct.canAccessCustomJson ? '<button type="button" class="btn btn-soft-primary" id="openConfigTransferBtn">配置导入 / 导出</button>' : '')
      + '  </div>'
      + '  <div style="font-size:11.5px;color:#8592A6;">上次保存：' + esc(st.lastSavedAt || '-') + '</div>'
      + '</div>'
      + '</div>';
  }

  // 严格全量校验导入配置（支持全部五色含青玉案 qing、入口配置与模块白名单）
  function validateAndImportConfig(rawText) {
    var parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      return { ok: false, error: '配置格式无效，无法解析' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: '配置根节点必须为对象' };
    }
    if (!Array.isArray(parsed.modules) || !parsed.modules.length) {
      return { ok: false, error: '配置必须包含非空的 modules 列表' };
    }
    if (parsed.themeColor && !isValidHexColor(parsed.themeColor)) {
      return { ok: false, error: '主题色格式无效，应为 #RRGGBB 格式' };
    }
    if (parsed.doctorDisplayStyle && parsed.doctorDisplayStyle !== 'style_1' && parsed.doctorDisplayStyle !== 'style_2') {
      return { ok: false, error: '医生排版值无效' };
    }
    if (parsed.projectDisplayStyle && parsed.projectDisplayStyle !== 'pro_1' && parsed.projectDisplayStyle !== 'pro_2') {
      return { ok: false, error: '项目排版值无效' };
    }

    var seen = {};
    var cleanModules = [];
    for (var i = 0; i < parsed.modules.length; i++) {
      var m = parsed.modules[i];
      if (!m || typeof m !== 'object') return { ok: false, error: '第 ' + (i + 1) + ' 项模块结构无效' };
      var mid = String(m.id || m.type || '').trim();
      if (ALLOWED_MODULE_TYPES.indexOf(mid) === -1) {
        return { ok: false, error: '包含未支持的模块标识：' + mid };
      }
      if (seen[mid]) {
        return { ok: false, error: '模块标识重复：' + mid };
      }
      seen[mid] = true;
      var def = window.AppStore.ALL_MINIAPP_MODULES.filter(function (x) { return x.id === mid; })[0];
      var lim = m.limit !== undefined ? Number(m.limit) : 2;
      if (!Number.isInteger(lim) || lim < 1 || lim > 10) {
        return { ok: false, error: '模块 ' + mid + ' 的显示条数必须为 1–10 的整数' };
      }
      cleanModules.push({
        id: mid,
        type: mid,
        name: String(m.name || (def ? def.name : mid)).trim().slice(0, 20) || mid,
        enabled: m.enabled !== false,
        limit: lim
      });
    }

    var st = getThemeState();
    var matched = null;
    if (parsed.presetId && parsed.presetId !== 'custom') {
      matched = window.AppStore.getPresetById(parsed.presetId);
    }
    if (!matched && parsed.themeColor) {
      matched = window.AppStore.matchPresetByColor(parsed.themeColor);
    }

    var nextDraft = JSON.parse(JSON.stringify(st.draft));
    if (matched && (!parsed.themeColor || window.AppStore.matchPresetByColor(parsed.themeColor) === matched)) {
      nextDraft.presetId = matched.id;
      nextDraft.themeColor = matched.primary;
      nextDraft.secondaryColor = matched.secondary;
      nextDraft.accentColor = matched.accent;
      nextDraft.bgColor = matched.bg;
    } else {
      nextDraft.presetId = 'custom';
      nextDraft.themeColor = parsed.themeColor || nextDraft.themeColor;
      nextDraft.secondaryColor = isValidHexColor(parsed.secondaryColor) ? parsed.secondaryColor : '#FBECE9';
      nextDraft.accentColor = isValidHexColor(parsed.accentColor) ? parsed.accentColor : nextDraft.themeColor;
      nextDraft.bgColor = isValidHexColor(parsed.bgColor) ? parsed.bgColor : '#FAF5F3';
    }
    if (parsed.doctorDisplayStyle) nextDraft.doctorDisplayStyle = parsed.doctorDisplayStyle;
    if (parsed.projectDisplayStyle) nextDraft.projectDisplayStyle = parsed.projectDisplayStyle;
    if (parsed.navGroupConfig && Array.isArray(parsed.navGroupConfig.slots) && parsed.navGroupConfig.slots.length === 3) {
      nextDraft.navGroupConfig = parsed.navGroupConfig;
    }
    if (Array.isArray(parsed.quickMenuItems) && parsed.quickMenuItems.length) {
      nextDraft.quickMenuItems = parsed.quickMenuItems;
    }
    nextDraft.modules = cleanModules;

    st.draft = window.AppStore.normalizeThemeConfig(nextDraft);
    if (!cleanModules.some(function (m) { return m.id === st.selectedModuleId; })) {
      st.selectedModuleId = cleanModules[0].id;
    }
    var saveRes = window.AppStore.save();
    if (!saveRes.ok) return saveRes;
    return { ok: true };
  }

  function openConfigTransferModal() {
    var st = getThemeState();
    window.AppUI.openModal({
      title: '配置导入 / 导出',
      size: 'sm',
      body: '<div style="margin-bottom:8px;font-size:12px;color:#475569;">可复制当前配置备份，或粘贴历史装修配置后点击导入。</div>'
        + '<textarea class="json-editor-box" id="cfgTransferTextarea" spellcheck="false">' + esc(getCleanExportJson(st.draft)) + '</textarea>'
        + '<div class="field-error-text" id="cfgTransferErr" style="display:none;"></div>',
      footer: '<button type="button" class="btn btn-outline" id="cfgCopyBtn">复制配置</button>'
        + '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
        + '<button type="button" class="btn btn-primary" id="cfgImportBtn">应用导入</button>'
    });

    document.getElementById('cfgCopyBtn').addEventListener('click', function () {
      var val = document.getElementById('cfgTransferTextarea').value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(function () {
          window.AppUI.toast('已复制到剪贴板', 'success');
        }, function () {
          window.AppUI.toast('请手动全选文本框内容复制', 'info');
        });
      } else {
        window.AppUI.toast('请手动全选文本框内容复制', 'info');
      }
    });

    document.getElementById('cfgImportBtn').addEventListener('click', function () {
      var raw = document.getElementById('cfgTransferTextarea').value;
      var res = validateAndImportConfig(raw);
      if (!res.ok) {
        var errEl = document.getElementById('cfgTransferErr');
        errEl.textContent = res.error;
        errEl.style.display = 'block';
        return;
      }
      window.AppUI.closeModal(true);
      render();
      window.AppUI.toast('配置已导入', 'success');
    });
  }

  function render() {
    var root = document.getElementById('pageViewport');
    if (!root) return;
    var st = getThemeState();
    ensureEntryConfigs(st.draft);
    var profile = window.AppStore.getMiniappPreviewData();

    root.innerHTML = ''
      + '<div class="theme-topbar">'
      + '  <div class="theme-topbar-left">'
      + '    <h2 class="page-section-title">主题配置 <span class="page-section-sub">' + esc(profile.shortName) + '</span></h2>'
      + '  </div>'
      + '  <div class="theme-topbar-right">'
      + '    <div class="mode-seg">'
      + '      <button type="button" class="mode-seg-btn' + (st.mode === 'oneclick' ? ' active' : '') + '" data-theme-mode="oneclick">主题装修</button>'
      + '      <button type="button" class="mode-seg-btn' + (st.mode === 'custom' ? ' active' : '') + '" data-theme-mode="custom">自定义装修</button>'
      + '    </div>'
      + '  </div>'
      + '</div>'
      + (st.mode === 'oneclick' ? renderOneClickView(st, profile) : renderCustomView(st, profile));

    bindEvents();
    updatePhoneScale();
    restoreScroll();

    if (typeof ResizeObserver === 'function') {
      if (stageObserver) stageObserver.disconnect();
      var vpEl = document.getElementById('phoneScaleViewport');
      if (vpEl) {
        stageObserver = new ResizeObserver(function () { updatePhoneScale(); });
        stageObserver.observe(vpEl);
      }
    }
    if (!resizeBound) {
      resizeBound = true;
      window.addEventListener('resize', updatePhoneScale);
    }
  }

  function bindEvents() {
    var st = getThemeState();
    var root = document.getElementById('pageViewport');
    var canEdit = window.AppStore.canEdit();

    var fullBtn = document.getElementById('openFullSizePreviewBtn');
    if (fullBtn) fullBtn.addEventListener('click', openFullSizePreviewModal);

    root.querySelectorAll('[data-banner-dot]').forEach(function (dot) {
      dot.addEventListener('click', function (e) {
        e.stopPropagation();
        captureScroll();
        bannerPreviewIdx = Number(this.getAttribute('data-banner-dot')) || 0;
        render();
      });
    });

    root.querySelectorAll('[data-theme-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        captureScroll();
        st.mode = this.getAttribute('data-theme-mode');
        persistTheme();
        render();
      });
    });

    var goCustom = document.getElementById('themeGoCustomBtn');
    if (goCustom) {
      goCustom.addEventListener('click', function () {
        captureScroll();
        st.mode = 'custom';
        persistTheme();
        render();
      });
    }

    var cfgTransferBtn = document.getElementById('openConfigTransferBtn');
    if (cfgTransferBtn) cfgTransferBtn.addEventListener('click', openConfigTransferModal);

    if (!canEdit) return;

    root.querySelectorAll('[data-go-upload-env]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        window.AppShell.navigate('org_profile');
        window.AppUI.toast('请在“图片素材 → 机构环境实景图”中上传真实环境照片', 'info');
      });
    });

    root.querySelectorAll('[data-edit-entry]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var t = this.getAttribute('data-edit-entry');
        if (t === 'navGroup') openNavGroupEditorModal();
        else if (t === 'quickMenu') openQuickMenuEditorModal();
      });
    });

    root.querySelectorAll('[data-mp-edit-entry]').forEach(function (el) {
      el.addEventListener('click', function () {
        var t = this.getAttribute('data-mp-edit-entry');
        if (t === 'navGroup') openNavGroupEditorModal();
        else if (t === 'quickMenu') openQuickMenuEditorModal();
      });
    });

    var onlyNavBtn = document.getElementById('btnEntryOnlyNav');
    if (onlyNavBtn) {
      onlyNavBtn.addEventListener('click', function () {
        captureScroll();
        (st.draft.modules || []).forEach(function (m) {
          if (m.id === 'navGroup') m.enabled = true;
          if (m.id === 'quickMenu') m.enabled = false;
        });
        persistTheme();
        render();
        window.AppUI.toast('已切换为仅展示导航组（快捷菜单配置已保留）', 'info');
      });
    }

    var onlyQuickBtn = document.getElementById('btnEntryOnlyQuick');
    if (onlyQuickBtn) {
      onlyQuickBtn.addEventListener('click', function () {
        captureScroll();
        (st.draft.modules || []).forEach(function (m) {
          if (m.id === 'navGroup') m.enabled = false;
          if (m.id === 'quickMenu') m.enabled = true;
        });
        persistTheme();
        render();
        window.AppUI.toast('已切换为仅展示快捷菜单（导航组配置已保留）', 'info');
      });
    }

    var dedupeBtn = document.getElementById('btnDedupeEntries');
    if (dedupeBtn) {
      dedupeBtn.addEventListener('click', function () {
        captureScroll();
        var navSet = {};
        (st.draft.navGroupConfig.slots || []).forEach(function (s) { navSet[s.action] = true; });
        var remaining = (st.draft.quickMenuItems || []).filter(function (it) { return !navSet[it.action]; });
        if (!remaining.length) {
          // 若快捷菜单全部与导航组重复，自动关闭快捷菜单但保留原配置
          (st.draft.modules || []).forEach(function (m) {
            if (m.id === 'quickMenu') m.enabled = false;
          });
          persistTheme();
          render();
          window.AppUI.toast('已关闭重复的快捷菜单（原配置已保留）', 'success');
          return;
        }
        st.draft.quickMenuItems = remaining;
        persistTheme();
        render();
        window.AppUI.toast('已移除快捷菜单中的重复入口', 'success');
      });
    }

    root.querySelectorAll('[data-preset-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyColorPresetOnly(this.getAttribute('data-preset-id'));
      });
    });

    root.querySelectorAll('[data-doc-style]').forEach(function (el) {
      el.addEventListener('click', function () {
        captureScroll();
        st.draft.doctorDisplayStyle = this.getAttribute('data-doc-style');
        persistTheme();
        render();
      });
    });

    root.querySelectorAll('[data-pro-style]').forEach(function (el) {
      el.addEventListener('click', function () {
        captureScroll();
        st.draft.projectDisplayStyle = this.getAttribute('data-pro-style');
        persistTheme();
        render();
      });
    });

    root.querySelectorAll('[data-oneclick-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveModuleOrder(Number(this.getAttribute('data-oneclick-up')), -1, 'data-oneclick-up');
      });
    });

    root.querySelectorAll('[data-oneclick-down]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveModuleOrder(Number(this.getAttribute('data-oneclick-down')), 1, 'data-oneclick-down');
      });
    });

    root.querySelectorAll('[data-quick-toggle]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        captureScroll();
        var id = this.getAttribute('data-quick-toggle');
        st.draft.modules.forEach(function (m) {
          if (m.id === id) m.enabled = chk.checked;
        });
        persistTheme();
        render();
      });
    });

    root.querySelectorAll('[data-pick-quick-icon]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-pick-quick-icon'));
        var curId = this.getAttribute('data-cur-icon');
        if (!window.MedicalIconLibrary) return;
        var themeId = st.draft.presetId || 'hong';
        var customCol = st.draft.presetId === 'custom' ? st.draft.themeColor : '';
        window.MedicalIconLibrary.openPickerModal({
          title: '选择快捷入口图标',
          selectedId: curId,
          defaultGroup: 'home',
          themeId: themeId,
          customColor: customCol,
          onSelect: function (iconId) {
            captureScroll();
            ensureEntryConfigs(st.draft);
            if (st.draft.quickMenuItems[idx]) {
              st.draft.quickMenuItems[idx].iconId = iconId;
            }
            persistTheme();
            render();
            window.AppUI.toast('入口图标已更新', 'success');
          }
        });
      });
    });

    var saveBtn = document.getElementById('themeSaveDraftBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        captureScroll();
        var prevSaved = st.saved;
        var prevAt = st.lastSavedAt;
        st.saved = JSON.parse(JSON.stringify(st.draft));
        st.lastSavedAt = window.AppStore.nowStr();
        if (!persistTheme()) {
          st.saved = prevSaved;
          st.lastSavedAt = prevAt;
          return;
        }
        render();
        window.AppUI.toast('已保存草稿', 'success');
      });
    }

    var restoreBtn = document.getElementById('themeRestoreBtn');
    if (restoreBtn) {
      restoreBtn.addEventListener('click', function () {
        if (!st.saved || (st.saved.orgId && st.saved.orgId !== window.AppStore.getState().orgId)) return;
        captureScroll();
        st.draft = window.AppStore.normalizeThemeConfig(JSON.parse(JSON.stringify(st.saved)));
        persistTheme();
        render();
        window.AppUI.toast('已恢复上次保存的草稿', 'info');
      });
    }

    var colorInput = document.getElementById('diyColorInput');
    if (colorInput) {
      colorInput.addEventListener('input', function () {
        captureScroll();
        var hex = this.value;
        if (!isValidHexColor(hex)) return;
        var matched = window.AppStore.matchPresetByColor(hex);
        if (matched && matched.primary.toLowerCase() === hex.toLowerCase()) {
          st.draft.presetId = matched.id;
          st.draft.themeColor = matched.primary;
          st.draft.secondaryColor = matched.secondary;
          st.draft.accentColor = matched.accent;
          st.draft.bgColor = matched.bg;
        } else {
          st.draft.presetId = 'custom';
          st.draft.themeColor = hex;
        }
        persistTheme();
        render();
      });
    }

    var resetColor = document.getElementById('diyResetColorBtn');
    if (resetColor) resetColor.addEventListener('click', function () { applyColorPresetOnly('hong'); });

    var docSel = document.getElementById('diyDocStyleSel');
    if (docSel) {
      docSel.addEventListener('change', function () {
        captureScroll();
        st.draft.doctorDisplayStyle = this.value;
        persistTheme();
        render();
      });
    }

    var proSel = document.getElementById('diyProStyleSel');
    if (proSel) {
      proSel.addEventListener('change', function () {
        captureScroll();
        st.draft.projectDisplayStyle = this.value;
        persistTheme();
        render();
      });
    }

    root.querySelectorAll('[data-select-mod]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        captureScroll();
        st.selectedModuleId = this.getAttribute('data-select-mod');
        render();
        scrollSelectedPreviewIntoView(st.selectedModuleId);
      });
    });

    root.querySelectorAll('[data-mp-select]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (st.mode !== 'custom') return;
        captureScroll();
        st.selectedModuleId = this.getAttribute('data-mp-select');
        render();
        scrollSelectedPreviewIntoView(st.selectedModuleId);
      });
    });

    root.querySelectorAll('[data-move-up]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveModuleOrder(Number(this.getAttribute('data-move-up')), -1, 'data-move-up');
      });
    });

    root.querySelectorAll('[data-move-down]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveModuleOrder(Number(this.getAttribute('data-move-down')), 1, 'data-move-down');
      });
    });

    root.querySelectorAll('[data-remove-mod]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        captureScroll();
        var id = this.getAttribute('data-remove-mod');
        st.draft.modules = st.draft.modules.filter(function (m) { return m.id !== id; });
        persistTheme();
        render();
      });
    });

    root.querySelectorAll('[data-add-mod]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        captureScroll();
        var id = this.getAttribute('data-add-mod');
        var def = window.AppStore.ALL_MINIAPP_MODULES.filter(function (x) { return x.id === id; })[0];
        if (!def) return;
        st.draft.modules.push({ id: def.id, type: def.type, name: def.name, enabled: true, limit: 2 });
        st.selectedModuleId = def.id;
        persistTheme();
        render();
      });
    });

    root.querySelectorAll('[data-drag-id]').forEach(function (card) {
      card.addEventListener('dragstart', function () {
        dragModuleId = this.getAttribute('data-drag-id');
        this.classList.add('dragging');
      });
      card.addEventListener('dragend', function () {
        this.classList.remove('dragging');
        dragModuleId = null;
      });
      card.addEventListener('dragover', function (e) { e.preventDefault(); });
      card.addEventListener('drop', function (e) {
        e.preventDefault();
        var targetId = this.getAttribute('data-drag-id');
        if (!dragModuleId || dragModuleId === targetId) return;
        captureScroll();
        var list = st.draft.modules;
        var fromIdx = -1, toIdx = -1;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === dragModuleId) fromIdx = i;
          if (list[i].id === targetId) toIdx = i;
        }
        if (fromIdx > -1 && toIdx > -1) {
          var moved = list.splice(fromIdx, 1)[0];
          list.splice(toIdx, 0, moved);
          persistTheme();
          render();
        }
      });
    });

    var modTitleInput = document.getElementById('diyModTitleInput');
    if (modTitleInput) {
      modTitleInput.addEventListener('change', function () {
        var val = this.value.trim();
        if (!val) {
          window.AppUI.toast('模块名称不能为空', 'warning');
          render();
          return;
        }
        captureScroll();
        st.draft.modules.forEach(function (m) {
          if (m.id === st.selectedModuleId) m.name = val.slice(0, 20);
        });
        persistTheme();
        render();
      });
    }

    var modLimitInput = document.getElementById('diyModLimitInput');
    if (modLimitInput) {
      modLimitInput.addEventListener('change', function () {
        var raw = this.value.trim();
        if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 10) {
          window.AppUI.toast('显示条数须为 1 至 10 的整数', 'warning');
          render();
          return;
        }
        captureScroll();
        st.draft.modules.forEach(function (m) {
          if (m.id === st.selectedModuleId) m.limit = Number(raw);
        });
        persistTheme();
        render();
      });
    }

    var modEnabledCheck = document.getElementById('diyModEnabledCheck');
    if (modEnabledCheck) {
      modEnabledCheck.addEventListener('change', function () {
        captureScroll();
        var checked = this.checked;
        st.draft.modules.forEach(function (m) {
          if (m.id === st.selectedModuleId) m.enabled = checked;
        });
        persistTheme();
        render();
      });
    }
  }

  function scrollSelectedPreviewIntoView(modId) {
    var sc = document.querySelector('#pageViewport .mp-scroll-body');
    var target = document.querySelector('#pageViewport [data-mp-select="' + modId + '"]');
    if (!sc || !target) return;
    var top = target.offsetTop;
    var bottom = top + target.offsetHeight;
    if (top < sc.scrollTop || bottom > sc.scrollTop + sc.clientHeight) {
      sc.scrollTop = Math.max(0, top - 16);
      savedScrollTop = sc.scrollTop;
    }
  }

  return {
    ENTRY_FUNCTION_CATALOG: ENTRY_FUNCTION_CATALOG,
    render: render,
    updatePhoneScale: updatePhoneScale,
    validateAndImportConfig: validateAndImportConfig,
    hasProfileDataForModule: hasProfileDataForModule,
    buildMiniappCanvasHtml: buildMiniappCanvasHtml,
    openNavGroupEditorModal: openNavGroupEditorModal,
    openQuickMenuEditorModal: openQuickMenuEditorModal
  };
})();
