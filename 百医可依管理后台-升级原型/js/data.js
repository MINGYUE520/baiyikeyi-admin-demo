/* =========================================================
   统一状态层与数据适配（多门店隔离、版本迁移、防覆盖存储、北京时间）
   平台项目分类严格对照新版居民端 catalog-v2 / getWellnessCatalog()
   ========================================================= */
window.AppStore = (function () {
  var SCHEMA_VERSION = 3;
  var STORAGE_PREFIX = 'BYKY_ADMIN_RELEASE_V2:';
  var LEGACY_STORAGE_KEY = 'BYKY_ADMIN_V3_PROTOTYPE_STATE_V1';
  var ACTIVE_ACCOUNT_KEY = 'BYKY_ADMIN_ACTIVE_ACCOUNT_V2';
  var BJ_OFFSET_MS = 8 * 60 * 60 * 1000;

  // 新版居民端养生保健统一单层平台分类（不含聚合筛选项 all / 全部）
  var PLATFORM_PROJECT_CATEGORIES = [
    { id: 'acupuncture', name: '针灸', sort: 1, qualification: 'medical', status: 1 },
    { id: 'wellness_tuina', name: '推拿', sort: 2, qualification: 'both', status: 1 },
    { id: 'wellness_moxibustion', name: '艾灸', sort: 3, qualification: 'both', status: 1 },
    { id: 'wellness_guasha', name: '刮痧', sort: 4, qualification: 'both', status: 1 },
    { id: 'wellness_cupping', name: '拔罐', sort: 5, qualification: 'both', status: 1 },
    { id: 'medical_bone_setting', name: '中医正骨', sort: 6, qualification: 'medical', status: 1 },
    { id: 'wellness_foot', name: '足浴按摩', sort: 7, qualification: 'both', status: 1 },
    { id: 'wellness_head', name: '头部舒缓', sort: 8, qualification: 'both', status: 1 },
    { id: 'wellness_herbal_care', name: '草本养护', sort: 9, qualification: 'both', status: 1 },
    { id: 'wellness_traditional', name: '传统养生', sort: 10, qualification: 'both', status: 1 },
    { id: 'wellness_other', name: '其他项目', sort: 11, qualification: 'both', status: 1 }
  ];

  // 明确唯一映射的历史旧分类（无法唯一映射如“针灸拔罐”禁止自动猜测）
  var LEGACY_CATEGORY_MAP = {
    '经络推拿': 'wellness_tuina',
    '传统艾灸': 'wellness_moxibustion',
    '保健推拿': 'wellness_tuina',
    '养生艾灸': 'wellness_moxibustion',
    '足部保健': 'wellness_foot',
    '头部保健': 'wellness_head',
    '草本养护': 'wellness_herbal_care',
    '传统养生': 'wellness_traditional',
    '其他项目': 'wellness_other'
  };

  // 机构账号与门店权限隔离配置
  var ACCOUNTS = [
    {
      id: 'acct_hq',
      orgId: 'org_byky_001',
      orgName: '百医可依国医馆',
      displayName: '林经理',
      roleLabel: '机构管理员',
      allowedStoreIds: [106, 107, 108],
      canEdit: true,
      canAuditTech: true,
      canDeleteReview: false,
      canManageWecomSecret: true,
      canAccessCustomJson: true
    },
    {
      id: 'acct_store_106',
      orgId: 'org_byky_001',
      orgName: '百医可依国医馆',
      displayName: '陈店长',
      roleLabel: '总店店长（单店医疗）',
      allowedStoreIds: [106],
      canEdit: true,
      canAuditTech: false,
      canDeleteReview: false,
      canManageWecomSecret: false,
      canAccessCustomJson: false
    },
    {
      id: 'acct_store_108',
      orgId: 'org_byky_001',
      orgName: '百医可依国医馆',
      displayName: '吴店长',
      roleLabel: '滨海店店长（单店中医科）',
      allowedStoreIds: [108],
      canEdit: true,
      canAuditTech: false,
      canDeleteReview: false,
      canManageWecomSecret: false,
      canAccessCustomJson: false
    },
    {
      id: 'acct_store_107',
      orgId: 'org_byky_001',
      orgName: '百医可依国医馆',
      displayName: '周店长',
      roleLabel: '分店店长（非医疗养生馆）',
      allowedStoreIds: [107],
      canEdit: true,
      canAuditTech: false,
      canDeleteReview: false,
      canManageWecomSecret: false,
      canAccessCustomJson: false
    },
    {
      id: 'acct_viewer',
      orgId: 'org_byky_001',
      orgName: '百医可依国医馆',
      displayName: '刘专员',
      roleLabel: '只读查看角色',
      allowedStoreIds: [106, 107, 108],
      canEdit: false,
      canAuditTech: false,
      canDeleteReview: false,
      canManageWecomSecret: false,
      canAccessCustomJson: false
    }
  ];

  // 五套独立小程序主题令牌（朱砂红默认 / 松柏绿 / 琉璃蓝 / 琥珀黄 / 青玉案；仅作用于机构独立小程序，不改变后台蓝白配色）
  var THEME_PRESETS = [
    {
      id: 'hong',
      label: '朱砂红',
      shortLabel: '朱砂红',
      isDefault: true,
      desc: '温润朱红，浅陶粉底，深绛红细节',
      primary: '#B14B39',
      deep: '#7E2A20',
      secondary: '#F9EEEC',
      accent: '#5CB5BC',
      bg: '#FAF5F4',
      headerBg: '#F9F6F5',
      headerHomeColor: '#7E2A20',
      headerHomeSolid: false,
      noticeIconBg: '#B14B39',
      noticeTextColor: '#6E2B22',
      sectionBarColor: '#B14B39',
      showSectionBar: false,
      serviceCards: {
        leftBg: 'linear-gradient(165deg, #FFFDFC 0%, #FCE1DC 100%)',
        leftTitle: '#2C211F',
        leftSub: '#6D544F',
        leftBtnBg: '#B14B39',
        leftBtnText: '#FFFFFF',
        rtBg: 'linear-gradient(155deg, #F8FEFE 0%, #DBF8F9 100%)',
        rtTitle: '#2C211F',
        rtSub: '#5A6D6F',
        rbBg: 'linear-gradient(155deg, #FEFCF8 0%, #FAEBDD 100%)',
        rbTitle: '#2C211F',
        rbSub: '#77624E'
      },
      patientCard: {
        bg: '#FFFFFF',
        border: '#F2DAD5',
        titleColor: '#3D1914',
        subColor: '#8B5B53',
        plusStroke: '#B14B39',
        radius: '12px'
      },
      statusPillBg: '#B14B39',
      statusPillText: '#FFFFFF',
      tabActiveColor: '#B14B39'
    },
    {
      id: 'lv',
      label: '松柏绿',
      shortLabel: '松柏绿',
      isDefault: false,
      desc: '清透松绿，浅薄荷底，深松绿细节',
      primary: '#25B484',
      deep: '#126148',
      secondary: '#E7F8F2',
      accent: '#14BDD6',
      bg: '#F4FBFB',
      headerBg: '#F7FBF9',
      headerHomeColor: '#126148',
      headerHomeSolid: false,
      noticeIconBg: '#25B484',
      noticeTextColor: '#166B50',
      sectionBarColor: '#25B484',
      showSectionBar: false,
      serviceCards: {
        leftBg: 'linear-gradient(155deg, #4DC7A1 0%, #27B686 100%)',
        leftTitle: '#FFFFFF',
        leftSub: 'rgba(255,255,255,0.88)',
        leftBtnBg: 'rgba(255,255,255,0.92)',
        leftBtnText: '#25B484',
        rtBg: 'linear-gradient(135deg, #10BDD6 0%, #3ADAD3 100%)',
        rtTitle: '#FFFFFF',
        rtSub: 'rgba(255,255,255,0.88)',
        rbBg: 'linear-gradient(135deg, #F9A654 0%, #F9C48A 100%)',
        rbTitle: '#FFFFFF',
        rbSub: 'rgba(255,255,255,0.9)'
      },
      patientCard: {
        bg: '#FFFFFF',
        border: '#CBECE0',
        titleColor: '#134738',
        subColor: '#4E7D6F',
        plusStroke: '#1D9A73',
        radius: '12px'
      },
      statusPillBg: '#25B484',
      statusPillText: '#FFFFFF',
      tabActiveColor: '#25B484'
    },
    {
      id: 'lan',
      label: '琉璃蓝',
      shortLabel: '琉璃蓝',
      isDefault: false,
      desc: '清亮蓝，雾蓝底，深靛蓝细节',
      primary: '#426CFF',
      deep: '#1D3E8A',
      secondary: '#EAF1FF',
      accent: '#28B8C5',
      bg: '#F7F9FC',
      headerBg: '#F7F9FD',
      headerHomeColor: '#1D3E8A',
      headerHomeSolid: false,
      noticeIconBg: '#426CFF',
      noticeTextColor: '#1E3A8A',
      sectionBarColor: '#426CFF',
      showSectionBar: false,
      serviceCards: {
        leftBg: 'linear-gradient(160deg, #438BFE 0%, #7CC4FD 100%)',
        leftTitle: '#1E293B',
        leftSub: '#334155',
        leftBtnBg: '#426CFF',
        leftBtnText: '#FFFFFF',
        rtBg: '#DAF7FD',
        rtTitle: '#1E293B',
        rtSub: '#475569',
        rbBg: '#E6EAFD',
        rbTitle: '#1E293B',
        rbSub: '#475569'
      },
      patientCard: {
        bg: '#FFFFFF',
        border: '#D4E3FC',
        titleColor: '#1B3464',
        subColor: '#526D96',
        plusStroke: '#3468F0',
        radius: '12px'
      },
      statusPillBg: '#426CFF',
      statusPillText: '#FFFFFF',
      tabActiveColor: '#426CFF'
    },
    {
      id: 'huang',
      label: '琥珀黄',
      shortLabel: '琥珀黄',
      isDefault: false,
      desc: '暖琥珀，象牙底，深茶金细节',
      primary: '#CDAB70',
      deep: '#6E4913',
      secondary: '#F7F1E4',
      accent: '#B69354',
      bg: '#F8F7F4',
      headerBg: '#FDFBF6',
      headerHomeColor: '#6E4913',
      headerHomeSolid: true,
      noticeIconBg: '#CDAB70',
      noticeTextColor: '#6E4913',
      sectionBarColor: '#CDAB70',
      showSectionBar: false,
      serviceCards: {
        leftBg: 'linear-gradient(160deg, #FFFEFB 0%, #F4EBD7 100%)',
        leftTitle: '#2D271E',
        leftSub: '#7A6B52',
        leftBtnBg: '#CDAB70',
        leftBtnText: '#FFFFFF',
        rtBg: 'linear-gradient(155deg, #FFFFFF 0%, #F6F0E3 100%)',
        rtTitle: '#2D271E',
        rtSub: '#7A6B52',
        rbBg: 'linear-gradient(155deg, #FFFFFF 0%, #EFECE3 100%)',
        rbTitle: '#2D271E',
        rbSub: '#7A6B52'
      },
      patientCard: {
        bg: '#FFFFFF',
        border: '#ECDCC0',
        titleColor: '#3A260B',
        subColor: '#7C5D2D',
        plusStroke: '#A67222',
        radius: '12px'
      },
      statusPillBg: '#CDAB70',
      statusPillText: '#FFFFFF',
      tabActiveColor: '#CDAB70'
    },
    {
      id: 'qing',
      label: '青玉案',
      shortLabel: '青玉案',
      isDefault: false,
      desc: '偏蓝的玉青，浅青瓷底，深黛青细节',
      primary: '#1E5E66',
      deep: '#114A56',
      secondary: '#E8F4F5',
      accent: '#3AA6AF',
      bg: '#F7FAFA',
      headerBg: '#F6FBFC',
      headerHomeColor: '#114A56',
      headerHomeSolid: false,
      noticeIconBg: '#1E5E66',
      noticeTextColor: '#145562',
      sectionBarColor: '#1E5E66',
      showSectionBar: true,
      serviceCards: {
        leftBg: 'linear-gradient(158deg, #EDF7F8 0%, #DEF0F2 100%)',
        leftTitle: '#182C30',
        leftSub: '#5D7B80',
        leftBtnBg: '#1E5E66',
        leftBtnText: '#FFFFFF',
        rtBg: 'linear-gradient(145deg, #ECFAFB 0%, #DCF3F5 100%)',
        rtTitle: '#182C30',
        rtSub: '#5D7B80',
        rbBg: 'linear-gradient(145deg, #FBF6EE 0%, #F4EAD9 100%)',
        rbTitle: '#182C30',
        rbSub: '#7D6E59'
      },
      patientCard: {
        bg: '#FFFFFF',
        border: '#C8E6EB',
        titleColor: '#103E49',
        subColor: '#416D77',
        plusStroke: '#1C7C8C',
        radius: '12px'
      },
      statusPillBg: '#1E5E66',
      statusPillText: '#FFFFFF',
      tabActiveColor: '#1E5E66'
    }
  ];

  // 隔离测试夹具（仅在测试查询参数或自动化测试钩子显式指定时生效，不在正式页面展示）
  var TEST_CLINIC_FIXTURES = {
    small_clinic: {
      id: 'small_clinic',
      shortName: '仁和堂中医诊所',
      bannerImage: window.AppIcons.clinicBanners.small_clinic,
      notice: '周二至周日正常坐诊，线上挂号减少到院等候',
      phone: '0898-6621-8890',
      hasBanner: true, hasNotice: true, hasDoctors: true, hasProjects: false,
      hasCard: true, hasPhone: true, hasEnv: true, hasDepts: false, hasArticles: false, hasMultiStores: false,
      doctors: [
        { name: '王守仁', title: '主治中医师', dept: '中医全科', intro: '擅长感冒咳嗽、脾胃虚弱与常见病调理', avatar: window.AppIcons.doctorAvatars.doc3, hasSlots: true },
        { name: '陈素问', title: '执业中医师', dept: '中医全科', intro: '专注中医妇科调理与气血养护', avatar: '', hasSlots: null }
      ],
      projects: [], depts: [], articles: [], stores: ['仁和堂总店'],
      envImages: [{ label: '诊室实景', img: window.AppIcons.sceneThumbs.envHall }]
    },
    massage_studio: {
      id: 'massage_studio',
      shortName: '松龄堂推拿养生馆',
      bannerImage: window.AppIcons.clinicBanners.massage_studio,
      notice: '按时段预约服务，如需改期请提前在小程序操作',
      phone: '0898-6855-3120',
      hasBanner: true, hasNotice: true, hasDoctors: false, hasProjects: true,
      hasCard: false, hasPhone: true, hasEnv: true, hasDepts: false, hasArticles: true, hasMultiStores: false,
      doctors: [],
      projects: [
        { name: '肩颈深度放松推拿', price: '118.00', duration: 60, thumb: window.AppIcons.sceneThumbs.tuina },
        { name: '古法督脉艾灸', price: '138.00', duration: 60, thumb: window.AppIcons.sceneThumbs.moxa }
      ],
      depts: [], articles: ['久坐肩颈日常拉伸指南'], stores: ['松龄堂社区店'],
      envImages: [{ label: '理疗单间', img: window.AppIcons.sceneThumbs.envRoom }]
    }
  };

  var ALL_MINIAPP_MODULES = [
    { id: 'banner', type: 'banner', name: '轮播图', badge: '图', requireKey: 'hasBanner', emptyReason: '未配置横幅图片' },
    { id: 'notice', type: 'notice', name: '公告', badge: '告', requireKey: 'hasNotice', emptyReason: '暂无有效公告' },
    { id: 'navGroup', type: 'navGroup', name: '导航组', badge: '导', requireKey: null, emptyReason: '' },
    { id: 'quickMenu', type: 'quickMenu', name: '快捷菜单', badge: '菜', requireKey: null, emptyReason: '' },
    { id: 'doctors', type: 'doctors', name: '推荐医生', badge: '医', requireKey: 'hasDoctors', emptyReason: '暂无在诊医生' },
    { id: 'projects', type: 'projects', name: '推荐项目', badge: '项', requireKey: 'hasProjects', emptyReason: '暂无已上架项目' },
    { id: 'depts', type: 'depts', name: '科室列表', badge: '科', requireKey: 'hasDepts', emptyReason: '未配置科室' },
    { id: 'card', type: 'card', name: '就诊卡', badge: '卡', requireKey: 'hasCard', emptyReason: '未开通就诊卡' },
    { id: 'phone', type: 'phone', name: '咨询电话', badge: '电', requireKey: 'hasPhone', emptyReason: '未填写咨询电话' },
    { id: 'env', type: 'env', name: '机构环境', badge: '境', requireKey: 'hasEnv', emptyReason: '未上传环境实景图' },
    { id: 'articles', type: 'articles', name: '资讯', badge: '讯', requireKey: 'hasArticles', emptyReason: '暂无资讯内容' },
    { id: 'stores', type: 'stores', name: '门店列表', badge: '店', requireKey: 'hasMultiStores', emptyReason: '当前为单门店' }
  ];

  // ==================== 北京时间（UTC+8）日期时间工具 ====================
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function getBeijingNowParts() {
    var ms = Date.now();
    if (typeof window.__BYKY_TEST_NOW__ === 'number' && isFinite(window.__BYKY_TEST_NOW__)) {
      ms = window.__BYKY_TEST_NOW__;
    } else if (typeof window.__BYKY_TEST_NOW__ === 'string' && window.__BYKY_TEST_NOW__) {
      var parsed = Date.parse(window.__BYKY_TEST_NOW__);
      if (isFinite(parsed)) ms = parsed;
    }
    var d = new Date(ms + BJ_OFFSET_MS);
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    var hh = d.getUTCHours();
    var mm = d.getUTCMinutes();
    var ss = d.getUTCSeconds();
    return {
      year: y, month: m, day: day, weekday: d.getUTCDay(),
      hour: hh, minute: mm, second: ss,
      minutesOfDay: hh * 60 + mm,
      dateIso: y + '-' + pad2(m) + '-' + pad2(day),
      timeHHMM: pad2(hh) + ':' + pad2(mm),
      dateTimeStr: y + '-' + pad2(m) + '-' + pad2(day) + ' ' + pad2(hh) + ':' + pad2(mm) + ':' + pad2(ss)
    };
  }

  function getBeijingToday() {
    return getBeijingNowParts().dateIso;
  }

  function addDaysIso(baseIso, deltaDays) {
    var parts = String(baseIso).split('-').map(Number);
    var utc = Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays);
    var d = new Date(utc);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function weekdayOfIso(iso) {
    var parts = String(iso).split('-').map(Number);
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay();
  }

  function nowStr() {
    return getBeijingNowParts().dateTimeStr;
  }

  function getPresetById(presetId) {
    for (var i = 0; i < THEME_PRESETS.length; i++) {
      if (THEME_PRESETS[i].id === presetId) return THEME_PRESETS[i];
    }
    return null;
  }

  function matchPresetByColor(hex) {
    if (!hex) return null;
    var norm = String(hex).trim().toLowerCase();
    var map = {
      '#198769': 'lv', '#25b484': 'lv', '#1d9a73': 'lv',
      '#4f7696': 'lan', '#426cff': 'lan', '#3468f0': 'lan',
      '#9e3b33': 'hong', '#b14b39': 'hong',
      '#b58f4b': 'huang', '#cdab70': 'huang', '#b47e2d': 'huang',
      '#1e5e66': 'qing', '#1c7c8c': 'qing'
    };
    if (map[norm]) return getPresetById(map[norm]);
    for (var i = 0; i < THEME_PRESETS.length; i++) {
      if (THEME_PRESETS[i].primary.toLowerCase() === norm) return THEME_PRESETS[i];
    }
    return null;
  }

  function buildDefaultNavGroupConfig() {
    return {
      layout: 'left1_right2',
      slots: [
        { id: 'slot_1', action: 'booking', title: '预约挂号', sub: '线上预约，快速便捷', iconId: 'appointment', target: '/pages/doctors/index' },
        { id: 'slot_2', action: 'depts', title: '科室介绍', sub: '查看坐诊科室', iconId: 'department', target: '/pages/departments/index' },
        { id: 'slot_3', action: 'navigation', title: '一键导航', sub: '门店位置指引', iconId: 'navigation', target: 'action:openLocation' }
      ]
    };
  }

  function buildDefaultQuickMenuItems() {
    return [
      { id: 'qm_1', action: 'booking', title: '预约挂号', iconId: 'appointment', target: '/pages/doctors/index' },
      { id: 'qm_2', action: 'projects', title: '项目预约', iconId: 'service-list', target: '/pages/projects/index' },
      { id: 'qm_3', action: 'records', title: '预约记录', iconId: 'records', target: '/pages/appointments/index' },
      { id: 'qm_4', action: 'phone', title: '一键拨号', iconId: 'telephone', target: 'action:makePhoneCall' }
    ];
  }

  // 规范化五色主题配置：保留已存合法五色（含青玉案 qing）与模块排序/开关/入口配置；仅无效 presetId 回落朱砂红
  function normalizeThemeConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return buildDefaultThemeConfig('hong', 'org_byky_001');
    var hong = getPresetById('hong');
    if (cfg.presetId && cfg.presetId !== 'custom') {
      var valid = getPresetById(cfg.presetId);
      if (valid) {
        cfg.themeColor = valid.primary;
        cfg.secondaryColor = valid.secondary;
        cfg.accentColor = valid.accent;
        cfg.bgColor = valid.bg;
      } else {
        cfg.presetId = 'hong';
        cfg.themeColor = hong.primary;
        cfg.secondaryColor = hong.secondary;
        cfg.accentColor = hong.accent;
        cfg.bgColor = hong.bg;
      }
    } else if (!cfg.presetId) {
      var matchedByCol = matchPresetByColor(cfg.themeColor);
      var target = matchedByCol || hong;
      cfg.presetId = target.id;
      cfg.themeColor = target.primary;
      cfg.secondaryColor = target.secondary;
      cfg.accentColor = target.accent;
      cfg.bgColor = target.bg;
    }
    if (!cfg.quickMenuIcons || typeof cfg.quickMenuIcons !== 'object') cfg.quickMenuIcons = {};
    if (!cfg.navGroupIcons || typeof cfg.navGroupIcons !== 'object') cfg.navGroupIcons = {};
    if (!cfg.navGroupConfig || !Array.isArray(cfg.navGroupConfig.slots) || cfg.navGroupConfig.slots.length !== 3) {
      cfg.navGroupConfig = buildDefaultNavGroupConfig();
    }
    if (!Array.isArray(cfg.quickMenuItems) || !cfg.quickMenuItems.length) {
      cfg.quickMenuItems = buildDefaultQuickMenuItems();
    }
    return cfg;
  }

  function getThemeDefaultBanner(presetId) {
    var map = (window.AppIcons && window.AppIcons.themeDefaultBanners) || {};
    return map[presetId] || map.hong || './assets/banners/hong.webp';
  }

  function getPlatformCategory(id) {
    for (var i = 0; i < PLATFORM_PROJECT_CATEGORIES.length; i++) {
      if (PLATFORM_PROJECT_CATEGORIES[i].id === id) return PLATFORM_PROJECT_CATEGORIES[i];
    }
    return null;
  }

  function buildDefaultThemeConfig(presetId, orgId) {
    var preset = getPresetById(presetId) || THEME_PRESETS[0];
    return {
      orgId: orgId || 'org_byky_001',
      presetId: preset.id,
      themeColor: preset.primary,
      secondaryColor: preset.secondary,
      accentColor: preset.accent,
      bgColor: preset.bg,
      doctorDisplayStyle: 'style_1',
      projectDisplayStyle: 'pro_1',
      quickMenuIcons: {},
      navGroupIcons: {},
      navGroupConfig: buildDefaultNavGroupConfig(),
      quickMenuItems: buildDefaultQuickMenuItems(),
      modules: ALL_MINIAPP_MODULES.map(function (m) {
        return {
          id: m.id,
          type: m.type,
          name: m.name,
          // 新建配置默认只开导航组、关闭快捷菜单（可在右侧一键切换或双开）
          enabled: m.id === 'quickMenu' ? false : true,
          limit: (m.id === 'doctors' || m.id === 'projects') ? 2 : 4
        };
      })
    };
  }

  // ==================== 初始业务数据 ====================
  function createInitialState(orgId) {
    var today = getBeijingToday();
    var tomorrow = addDaysIso(today, 1);
    var day2 = addDaysIso(today, 2);
    var yesterday = addDaysIso(today, -1);
    var initTheme = buildDefaultThemeConfig('hong', orgId || 'org_byky_001');
    var photos = window.AppIcons.photos;
    var thumbs = window.AppIcons.sceneThumbs;

    return {
      schemaVersion: SCHEMA_VERSION,
      orgId: orgId || 'org_byky_001',
      currentOrg: '百医可依国医馆',
      orgMiniappMeta: {
        shortName: '百医可依国医馆',
        bannerImage: '',
        notice: '线上预约及时就医，以免过期重新预约！',
        phone: '400-820-6688',
        hasCard: true,
        depts: [
          { name: '中医内科', iconId: 'tcm-internal' },
          { name: '针灸推拿科', iconId: 'acupuncture' },
          { name: '中医妇科', iconId: 'gyn' },
          { name: '中医儿科', iconId: 'children' }
        ],
        articles: ['冬季温补脾胃日常养护要点', '久坐颈肩日常放松指南'],
        envImages: []
      },
      announcements: [],
      nextIds: {
        category: 20,
        template: 210,
        schedule: 310,
        slot: 7260,
        review: 120,
        log: 9020,
        notice: 620,
        webhook: 510,
        department: 1020,
        doctor: 50
      },
      orgProfile: {
        name: '百医可依国医馆',
        shortName: '百医可依',
        phone: '400-820-6688',
        account: 'byky_org_001',
        logo: '',
        logoMeta: null,
        carouselImages: [],
        envImages: [],
        province: '四川省',
        city: '成都市',
        district: '锦江区',
        streetAddress: '水碾河路 39 号',
        lng: null,
        lat: null,
        homeVideoEnabled: true,
        homeArticleEnabled: true,
        queueMode: 'continuous',
        enabledFeatures: ['医生预约', '项目预约', '视频', '管理员通知', '短信通知', '医生通知', '支付', '企微消息推送', '医生评价', '排队叫号', '在线客服'],
        featureServices: [],
        legacyPendingServices: [],
        intro: '百医可依国医馆依托规范中医门诊与特色适宜技术，提供脾胃消化、骨关节、妇科、呼吸及治未病等辨证诊疗服务。',
        updatedAt: yesterday + ' 17:30:00'
      },
      storeServiceProfiles: {
        '106': {
          storeId: 106,
          services: ['中药代煎', '中药配送', '周末门诊'],
          customVerifiedServices: [],
          updatedAt: yesterday + ' 16:00:00'
        },
        '107': {
          storeId: 107,
          services: ['夜间门诊', '停车服务'],
          customVerifiedServices: [],
          updatedAt: yesterday + ' 16:00:00'
        },
        '108': {
          storeId: 108,
          services: [],
          customVerifiedServices: [],
          updatedAt: yesterday + ' 16:00:00'
        }
      },
      storeInsuranceProfiles: {
        '106': {
          storeId: 106,
          insured: true,
          verified: true,
          verificationStatus: 'verified',
          source: '国家医保信息平台定点医药机构名录',
          storeCode: 'H46010600812',
          verifiedAddress: '海口市龙华路88号一楼',
          verifiedAt: '2026-01-15',
          expireAt: '2027-12-31',
          detailServices: ['门诊统筹', '个人账户刷卡', '中药饮片报销']
        },
        '107': {
          storeId: 107,
          insured: false,
          verified: false,
          verificationStatus: 'unverified',
          source: '',
          storeCode: '',
          verifiedAddress: '',
          verifiedAt: '',
          expireAt: '',
          detailServices: []
        },
        '108': {
          storeId: 108,
          insured: false,
          verified: false,
          verificationStatus: 'unverified',
          source: '',
          storeCode: '',
          verifiedAddress: '',
          verifiedAt: '',
          expireAt: '',
          detailServices: []
        }
      },
      storeTechProfiles: {
        '106': {
          storeId: 106,
          techMode: 'configured',
          items: [
            { techId: 'BYT-0206', status: 'approved', updatedAt: yesterday + ' 16:00:00' },
            { techId: 'BYT-0301', status: 'approved', updatedAt: yesterday + ' 16:00:00' },
            { techId: 'BYT-0401', status: 'approved', updatedAt: yesterday + ' 16:00:00' },
            { techId: 'BYT-0503', status: 'approved', updatedAt: yesterday + ' 16:00:00' }
          ],
          updatedAt: yesterday + ' 16:00:00'
        },
        '107': {
          storeId: 107,
          techMode: 'none_needed',
          items: [],
          updatedAt: yesterday + ' 16:00:00'
        },
        '108': {
          storeId: 108,
          techMode: 'unset',
          items: [],
          updatedAt: yesterday + ' 16:00:00'
        }
      },
      stores: [
        {
          id: 106, name: '国医馆总店（龙华路店）',
          qualification: 'medical', qualificationLabel: '医疗机构（中医门诊部）',
          address: '海口市龙华路88号一楼', phone: '0898-6621-8890'
        },
        {
          id: 107, name: '城东康养分店（国兴店）',
          qualification: 'non_medical', qualificationLabel: '非医疗养生门店',
          address: '海口市国兴大道16号2层', phone: '0898-6855-3120'
        },
        {
          id: 108, name: '城西中医分店（滨海店）',
          qualification: 'medical', qualificationLabel: '医疗机构（中医诊所）',
          address: '海口市滨海大道108号', phone: '0898-6866-4210'
        }
      ],
      departments: [
        {
          id: 1001, orgId: orgId || 'org_byky_001', storeId: 106, name: '中医内科',
          standardSubject: '中医科 › 内科专业',
          type: 'clinical', parentId: 0, sort: 10, status: 1,
          showHome: 1, showBanner: 1, showIntro: 1, icon: '', iconId: 'tcm-internal', banner: '',
          intro: '开展脾胃消化、呼吸系统、心脑血管及内分泌与代谢等辨证诊疗。',
          updatedAt: yesterday + ' 10:00:00'
        },
        {
          id: 1002, orgId: orgId || 'org_byky_001', storeId: 106, name: '外治康复中心',
          standardSubject: '',
          type: 'group', parentId: 0, sort: 20, status: 1,
          showHome: 1, showBanner: 0, showIntro: 1, icon: '', iconId: 'rehab', banner: '',
          intro: '包含针灸推拿与骨关节外治科室。',
          updatedAt: yesterday + ' 10:05:00'
        },
        {
          id: 1003, orgId: orgId || 'org_byky_001', storeId: 106, name: '针灸推拿科',
          standardSubject: '',
          type: 'clinical', parentId: 1002, sort: 21, status: 1,
          showHome: 1, showBanner: 1, showIntro: 1, icon: '', iconId: 'acupuncture', banner: '',
          intro: '颈肩腰腿与骨关节运动损伤中医外治。',
          updatedAt: yesterday + ' 10:10:00'
        },
        {
          id: 1004, orgId: orgId || 'org_byky_001', storeId: 106, name: '治未病科',
          standardSubject: '',
          type: 'clinical', parentId: 0, sort: 30, status: 1,
          showHome: 1, showBanner: 0, showIntro: 1, icon: '', iconId: 'herb', banner: '',
          intro: '体质辨识与四季养生调理。',
          updatedAt: yesterday + ' 10:15:00'
        },
        {
          id: 1005, orgId: orgId || 'org_byky_001', storeId: 106, name: '中医妇科',
          standardSubject: '中医科 › 妇产科专业（保留原科名）',
          type: 'clinical', parentId: 0, sort: 40, status: 1,
          showHome: 1, showBanner: 0, showIntro: 1, icon: '', iconId: 'gyn', banner: '',
          intro: '经带胎产及更年期综合征调理。',
          updatedAt: yesterday + ' 10:20:00'
        },
        {
          id: 1006, orgId: orgId || 'org_byky_001', storeId: 108, name: '中医科',
          standardSubject: '中医科',
          type: 'clinical', parentId: 0, sort: 10, status: 1,
          showHome: 1, showBanner: 0, showIntro: 1, icon: '', iconId: 'tcm', banner: '',
          intro: '综合中医辨证门诊。',
          updatedAt: yesterday + ' 10:25:00'
        }
      ],
      doctors: [
        {
          id: 33, personId: 'per_33', name: '张仲景', title: '主任中医师',
          dept: '中医内科', departmentId: 1001, extraDepartmentIds: [],
          storeId: 106, storeName: '国医馆总店（龙华路店）',
          directionIds: ['chronic_gastritis', 'stomach_discomfort', 'fatty_liver'],
          directionStatus: 'approved', directionsDeferState: 'configured',
          intro: '中医内科主任医师，擅长脾胃消化与肝胆代谢长期随访。',
          specialty: '慢性胃炎、胃部不适与消化不良、脂肪肝',
          avatar: window.AppIcons.doctorAvatars.doc1,
          yearsOfExperience: 24, showExperience: 1, showBookingCount: 1, showHome: 1,
          sort: 10, status: 1, reviewEnabled: 1, consultEnabled: 1,
          posterImage: '', bgImage: '', accountName: 'doc_zzj',
          unfinishedAppointments: 2,
          scheduleSlots: [
            { date: today, timeRange: '14:00-17:00', remaining: 2, status: 1 },
            { date: tomorrow, timeRange: '09:30-12:00', remaining: 4, status: 1 }
          ],
          hasSlots: true, active: true, updatedAt: yesterday + ' 15:00:00'
        },
        {
          id: 34, personId: 'per_34', name: '李清照', title: '副主任中医师',
          dept: '针灸推拿科', departmentId: 1003, extraDepartmentIds: [],
          storeId: 106, storeName: '国医馆总店（龙华路店）',
          directionIds: ['cervical_spondylosis', 'lumbar_muscle_strain', 'frozen_shoulder'],
          directionStatus: 'approved', directionsDeferState: 'configured',
          intro: '从事针灸推拿临床工作，专注颈肩腰腿及骨关节康复调理。',
          specialty: '颈椎病、腰肌劳损、肩周炎',
          avatar: window.AppIcons.doctorAvatars.doc2,
          yearsOfExperience: 15, showExperience: 1, showBookingCount: 1, showHome: 1,
          sort: 20, status: 1, reviewEnabled: 1, consultEnabled: 1,
          posterImage: '', bgImage: '', accountName: 'doc_lqz',
          unfinishedAppointments: 1,
          scheduleSlots: [
            { date: today, timeRange: '15:30-17:30', remaining: 3, status: 1 }
          ],
          hasSlots: true, active: true, updatedAt: yesterday + ' 15:10:00'
        },
        {
          id: 35, personId: 'per_35', name: '孙思邈', title: '主治中医师',
          dept: '治未病科', departmentId: 1004, extraDepartmentIds: [],
          storeId: 106, storeName: '国医馆总店（龙华路店）',
          directionIds: [],
          directionStatus: 'approved', directionsDeferState: 'unset',
          intro: '从事体质辨识、睡眠改善与慢性咽炎日常调护。',
          specialty: '失眠、慢性咽炎，不接肿瘤及危重症',
          avatar: window.AppIcons.doctorAvatars.doc3,
          yearsOfExperience: 12, showExperience: 1, showBookingCount: 0, showHome: 0,
          sort: 30, status: 1, reviewEnabled: 1, consultEnabled: 0,
          posterImage: '', bgImage: '', accountName: 'doc_ssm',
          unfinishedAppointments: 0,
          scheduleSlots: [],
          hasSlots: false, active: true, updatedAt: yesterday + ' 15:20:00'
        },
        {
          id: 36, personId: 'per_36', name: '陈素问', title: '执业中医师',
          dept: '中医妇科', departmentId: 1005, extraDepartmentIds: [],
          storeId: 106, storeName: '国医馆总店（龙华路店）',
          directionIds: ['dysmenorrhea', 'menstrual_irregularity', 'insomnia'],
          directionStatus: 'approved', directionsDeferState: 'configured',
          intro: '专注中医妇科经带调理与女性睡眠改善。',
          specialty: '痛经、月经失调、失眠与睡眠障碍',
          avatar: '',
          yearsOfExperience: 8, showExperience: 0, showBookingCount: 0, showHome: 1,
          sort: 40, status: 1, reviewEnabled: 1, consultEnabled: 1,
          posterImage: '', bgImage: '', accountName: 'doc_csw',
          unfinishedAppointments: 1,
          scheduleSlots: [
            { date: tomorrow, timeRange: '09:00-12:00', remaining: 4, status: 1 }
          ],
          hasSlots: true, active: true, updatedAt: yesterday + ' 15:30:00'
        },
        {
          id: 37, personId: 'per_37', name: '沈知行', title: '主任中医师',
          dept: '中医内科', departmentId: 1001, extraDepartmentIds: [],
          storeId: 106, storeName: '国医馆总店（龙华路店）',
          directionIds: ['chronic_bronchitis', 'bronchial_asthma', 'allergic_rhinitis', 'chronic_pharyngitis'],
          directionStatus: 'approved', directionsDeferState: 'configured',
          intro: '长期接诊咳嗽、哮喘及鼻咽五官相关中医辨证诊疗。',
          specialty: '支气管炎与慢性咳嗽、支气管哮喘、过敏性鼻炎、慢性咽炎',
          avatar: window.AppIcons.doctorAvatars.doc4,
          yearsOfExperience: 25, showExperience: 1, showBookingCount: 1, showHome: 1,
          sort: 15, status: 1, reviewEnabled: 1, consultEnabled: 1,
          posterImage: '', bgImage: '', accountName: 'doc_szx',
          unfinishedAppointments: 0,
          scheduleSlots: [
            { date: tomorrow, timeRange: '09:00-12:00', remaining: 4, status: 1 },
            { date: day2, timeRange: '14:00-17:00', remaining: 3, status: 1 }
          ],
          hasSlots: true, active: true, updatedAt: yesterday + ' 15:40:00'
        },
        {
          id: 38, personId: 'per_38', name: '林清河', title: '主治中医师',
          dept: '中医科', departmentId: 1006, extraDepartmentIds: [],
          storeId: 108, storeName: '城西中医分店（滨海店）',
          directionIds: [],
          directionStatus: 'approved', directionsDeferState: 'unset',
          intro: '中医科全科辨证接诊。',
          specialty: '慢性胃炎、功能性便秘',
          avatar: '',
          yearsOfExperience: 10, showExperience: 1, showBookingCount: 0, showHome: 1,
          sort: 10, status: 1, reviewEnabled: 1, consultEnabled: 1,
          posterImage: '', bgImage: '', accountName: 'doc_lqh',
          unfinishedAppointments: 0,
          scheduleSlots: [
            { date: today, timeRange: '14:30-17:30', remaining: 2, status: 1 }
          ],
          hasSlots: true, active: true, updatedAt: yesterday + ' 15:45:00'
        }
      ],

      theme: {
        mode: 'oneclick',
        selectedModuleId: 'banner',
        draft: JSON.parse(JSON.stringify(initTheme)),
        saved: JSON.parse(JSON.stringify(initTheme)),
        published: JSON.parse(JSON.stringify(initTheme)),
        lastSavedAt: yesterday + ' 17:30:00',
        lastPublishedAt: yesterday + ' 17:30:00'
      },

      // 机构内部分组（与平台统一项目分类分离，不改写平台目录）
      internalGroups: [
        { id: 10, storeIds: [106, 107], name: '常规舒缓分组', parentId: 0, sort: 10, status: 1, updatedAt: yesterday + ' 10:15:00' },
        { id: 11, storeIds: [106, 107], name: '肩颈放松', parentId: 10, sort: 20, status: 1, updatedAt: yesterday + ' 10:20:00' },
        { id: 12, storeIds: [106], name: '门诊外治分组', parentId: 0, sort: 15, status: 1, updatedAt: yesterday + ' 11:00:00' }
      ],

      // 项目列表（严格对齐新版平台 11 类，彻底清除 zoneRecommend / homeRecommend / hideSchedule）
      // 含 4 类必测样本：可预约项目 / 无可约时段项目 / 受门店资质限制项目 / 历史未匹配分类项目
      projectTemplates: [
        {
          id: 201, storeIds: [106, 107], platformCategoryId: 'wellness_tuina', legacyCategoryName: '',
          name: '古法经络推拿', coverImage: thumbs.tuina,
          price: 128.00, duration: 60, sort: 20, status: 1,
          intro: '针对肩颈僵硬、腰背疲劳进行全身推拿放松。',
          content: '服务流程：1.部位沟通（5分钟） 2.肩颈腰背放松推拿（45分钟） 3.热敷收尾（10分钟）。',
          remark: '建议穿宽松衣物到店',
          updatedAt: yesterday + ' 16:00:00'
        },
        {
          id: 202, storeIds: [106, 107], platformCategoryId: 'wellness_moxibustion', legacyCategoryName: '',
          name: '雷火温通艾灸', coverImage: thumbs.moxa,
          price: 98.00, duration: 45, sort: 18, status: 1,
          intro: '选用陈艾温和施灸，舒缓畏寒与腰腹不适。',
          content: '服务流程：1.取穴准备 2.温通艾灸（40分钟） 3.饮温水静休。',
          remark: '饭后半小时以上施灸为宜',
          updatedAt: yesterday + ' 09:30:00'
        },
        {
          id: 203, storeIds: [106], platformCategoryId: 'acupuncture', legacyCategoryName: '',
          name: '中医针灸颈肩调理', coverImage: thumbs.acupuncture,
          price: 150.00, duration: 40, sort: 16, status: 1,
          intro: '执业中医师常规针刺调理颈肩酸痛。',
          content: '服务流程：1.局部查体 2.常规消毒取穴留针 3.起针护理。',
          remark: '仅限具备医疗资质门店开展，需由执业中医师操作',
          updatedAt: yesterday + ' 15:20:00'
        },
        {
          id: 205, storeIds: [106, 107], platformCategoryId: 'wellness_foot', legacyCategoryName: '',
          name: '草本温润足浴按摩', coverImage: thumbs.foot,
          price: 118.00, duration: 50, sort: 14, status: 1,
          intro: '草本汤浴泡脚配合足底放松按摩。',
          content: '服务流程：1.草本足浴（15分钟） 2.足底及小腿按摩（35分钟）。',
          remark: '当前尚未生成可约时段',
          updatedAt: yesterday + ' 14:10:00'
        },
        {
          id: 206, storeIds: [106], platformCategoryId: '', legacyCategoryName: '针灸拔罐',
          name: '传统拔罐疏通（历史项）', coverImage: thumbs.cupping,
          price: 88.00, duration: 30, sort: 10, status: 1,
          intro: '背部走罐与留罐放松。',
          content: '服务流程：1.涂油润肤 2.轻柔走罐与留罐。',
          remark: '历史分类“针灸拔罐”需在编辑时重新选择平台分类',
          updatedAt: yesterday + ' 10:12:00'
        }
      ],

      projectSchedules: [
        {
          id: 301, orgName: '百医可依国医馆', storeId: 106, projectIds: [201],
          type: 'cycle', weeks: [1, 2, 3, 4, 5, 6, 0], singleDates: [],
          startTime: '09:00', endTime: '12:00', slotCount: 3, slotDuration: 60, capacity: 3,
          status: 1, customPriceEnabled: false, customPrice: null,
          createdAt: yesterday + ' 10:00:00', updatedAt: yesterday + ' 11:20:00'
        },
        {
          id: 302, orgName: '百医可依国医馆', storeId: 106, projectIds: [202],
          type: 'cycle', weeks: [1, 2, 3, 4, 5, 6, 0], singleDates: [],
          startTime: '14:00', endTime: '17:00', slotCount: 4, slotDuration: 45, capacity: 2,
          status: 1, customPriceEnabled: true, customPrice: 88.00,
          createdAt: yesterday + ' 10:30:00', updatedAt: yesterday + ' 11:25:00'
        },
        {
          id: 303, orgName: '百医可依国医馆', storeId: 107, projectIds: [201],
          type: 'single', weeks: [], singleDates: [tomorrow, day2],
          startTime: '10:00', endTime: '12:00', slotCount: 2, slotDuration: 60, capacity: 2,
          status: 1, customPriceEnabled: false, customPrice: null,
          createdAt: yesterday + ' 18:10:00', updatedAt: yesterday + ' 18:10:00'
        }
      ],

      effectiveSlots: [
        { id: 7247, scheduleId: 301, orgName: '百医可依国医馆', storeId: 106, projectId: 201, date: today, timeRange: '09:00-10:00', capacity: 3, remaining: 1, status: 1, price: 128.00, createdAt: yesterday + ' 20:02:44', updatedAt: today + ' 08:40:12' },
        { id: 7248, scheduleId: 301, orgName: '百医可依国医馆', storeId: 106, projectId: 201, date: today, timeRange: '10:00-11:00', capacity: 3, remaining: 3, status: 1, price: 128.00, createdAt: yesterday + ' 20:02:44', updatedAt: yesterday + ' 20:02:44' },
        { id: 7249, scheduleId: 301, orgName: '百医可依国医馆', storeId: 106, projectId: 201, date: today, timeRange: '11:00-12:00', capacity: 3, remaining: 2, status: 1, price: 128.00, createdAt: yesterday + ' 20:02:44', updatedAt: today + ' 09:12:05' },
        { id: 7250, scheduleId: 302, orgName: '百医可依国医馆', storeId: 106, projectId: 202, date: today, timeRange: '14:00-14:45', capacity: 2, remaining: 0, status: 1, price: 88.00, createdAt: yesterday + ' 09:35:00', updatedAt: today + ' 09:20:00' },
        { id: 7251, scheduleId: 302, orgName: '百医可依国医馆', storeId: 106, projectId: 202, date: today, timeRange: '14:45-15:30', capacity: 2, remaining: 2, status: 1, price: 88.00, createdAt: yesterday + ' 09:35:00', updatedAt: yesterday + ' 09:35:00' },
        { id: 7252, scheduleId: 301, orgName: '百医可依国医馆', storeId: 106, projectId: 201, date: tomorrow, timeRange: '09:00-10:00', capacity: 3, remaining: 2, status: 1, price: 128.00, createdAt: yesterday + ' 11:20:00', updatedAt: today + ' 07:45:10' },
        { id: 7253, scheduleId: 303, orgName: '百医可依国医馆', storeId: 107, projectId: 201, date: tomorrow, timeRange: '10:00-11:00', capacity: 2, remaining: 1, status: 1, price: 128.00, createdAt: yesterday + ' 18:10:00', updatedAt: today + ' 08:15:30' },
        { id: 7254, scheduleId: 303, orgName: '百医可依国医馆', storeId: 107, projectId: 201, date: tomorrow, timeRange: '11:00-12:00', capacity: 2, remaining: 2, status: 1, price: 128.00, createdAt: yesterday + ' 18:10:00', updatedAt: yesterday + ' 18:10:00' }
      ],

      reviews: [
        {
          id: 108, orgName: '百医可依国医馆', storeId: 106, targetType: 'doctor', doctorId: 33, targetName: '',
          userName: '林*梅', userPhoneLast4: '6821', visitDate: yesterday,
          rating: 5, content: '张主任把脉非常细致，问诊很有耐心，整体就诊体验很好。',
          images: [photos.herbs, photos.clinicEnv],
          isHidden: false, isFeatured: true, sort: 20, status: 1,
          ip: '39.144.*.*', createdAt: yesterday + ' 19:24:29',
          publicReply: '感谢您的评价，祝您身体健康。',
          publicReplyAt: yesterday + ' 20:10:00',
          internalNote: '已同步接诊医师',
          followUpStatus: 'done'
        },
        {
          id: 107, orgName: '百医可依国医馆', storeId: 106, targetType: 'doctor', doctorId: 34, targetName: '',
          userName: '周*宇', userPhoneLast4: '3319', visitDate: yesterday,
          rating: 2, content: '预约了上午10点的号，到店等了快40分钟才看上，希望提前告知候诊进度。',
          images: [photos.waiting],
          isHidden: false, isFeatured: false, sort: 0, status: 1,
          ip: '112.44.*.*', createdAt: yesterday + ' 12:18:44',
          publicReply: '',
          publicReplyAt: '',
          internalNote: '',
          followUpStatus: 'pending'
        },
        {
          id: 106, orgName: '百医可依国医馆', storeId: 107, targetType: 'store', doctorId: null, targetName: '城东康养分店（国兴店）',
          userName: '陈*静', userPhoneLast4: '9042', visitDate: addDaysIso(today, -2),
          rating: 5, content: '门店环境整洁安静，服务人员态度细致周到。',
          images: [photos.moxa],
          isHidden: false, isFeatured: true, sort: 15, status: 1,
          ip: '39.144.*.*', createdAt: addDaysIso(today, -2) + ' 16:40:10',
          publicReply: '感谢您的认可，欢迎再次光临。',
          publicReplyAt: addDaysIso(today, -2) + ' 17:15:00',
          internalNote: '',
          followUpStatus: 'done'
        },
        {
          id: 105, orgName: '百医可依国医馆', storeId: 106, targetType: 'doctor', doctorId: 36, targetName: '',
          userName: '吴*婷', userPhoneLast4: '5510', visitDate: addDaysIso(today, -3),
          rating: 3, content: '医生看诊仔细，附近停车不太方便，建议补充停车提示。',
          images: [],
          isHidden: false, isFeatured: false, sort: 0, status: 1,
          ip: '223.104.*.*', createdAt: addDaysIso(today, -3) + ' 15:11:02',
          publicReply: '',
          publicReplyAt: '',
          internalNote: '待回访核实',
          followUpStatus: 'pending'
        },
        {
          id: 104, orgName: '百医可依国医馆', storeId: 106, targetType: 'doctor', doctorId: 33, targetName: '',
          userName: '用户EX9EK8AQ', userPhoneLast4: '7741', visitDate: addDaysIso(today, -4),
          rating: 4, content: '讲解清楚，服务规范。',
          images: [],
          isHidden: true, isFeatured: false, sort: 0, status: 1,
          ip: '39.144.*.*', createdAt: addDaysIso(today, -4) + ' 11:24:29',
          publicReply: '',
          publicReplyAt: '',
          internalNote: '重复提交，暂不公开显示',
          followUpStatus: 'none'
        }
      ],

      notify: {
        activeTab: 'auto', // auto | logs | manual | sms | wecom
        selectedRuleId: 'pat_visit',
        previewChannel: 'wechat_subscribe',
        // 服务状态需对接服务端，如实标注待核验/模拟演示状态，严禁虚报“已授权/已送达”
        wechatServiceStatus: 'pending_verification', // pending_verification | configured | unavailable
        wechatAppIdScope: {
          platformMiniapp: { name: '百医可依平台小程序', appIdStatus: '待核验', templateAuthStatus: '待核验' },
          orgMiniapp: { name: '机构独立小程序', appIdStatus: '待核验', templateAuthStatus: '待核验' }
        },
        smsServiceStatus: 'demo_simulated',
        smsSignature: '【百医可依国医馆】（示例签名，待审核）',
        smsBalance: 1286,
        smsAlertThreshold: 200,
        rules: [
          {
            id: 'pat_visit',
            audience: 'patient',
            categoryName: '待就诊提醒',
            shortDesc: '就诊前按用户订阅授权提醒按时到院签到',
            enabled: true,
            wechatTemplateCode: 'pending_wx_visit_tpl',
            wechatTemplateStatus: 'pending_verification',
            wechatSubscribeType: 'once',
            wechatTargetPage: 'pages/appointments/detail',
            wechatFieldMapping: [
              { key: 'thing1', label: '就诊门店', source: '{门店名称}', maxLen: 20 },
              { key: 'name2', label: '接诊医生', source: '{医生姓名}', maxLen: 10 },
              { key: 'time3', label: '就诊时间', source: '{就诊时间}', maxLen: 24 },
              { key: 'thing4', label: '温馨提示', source: '请提前15分钟到院签到', maxLen: 20 }
            ],
            smsTemplateId: 'sms_visit_demo',
            smsTemplateStatus: 'pending_verification',
            allowedVars: ['{患者姓名}', '{机构名称}', '{门店名称}', '{医生姓名}', '{就诊时间}', '{门店地址}', '{门店电话}'],
            triggers: [
              { id: 'instant', label: '挂号成功后发送', checked: true },
              { id: 'prev_day', label: '就诊前 1 天 19:00', checked: true },
              { id: 'before_2h', label: '就诊前 2 小时', checked: true }
            ],
            channels: { wechat_subscribe: true, sms: true },
            templateTitle: '就诊时间提醒',
            templateBody: '您好，您已预约{门店名称}{医生姓名}，就诊时间为{就诊时间}，门店地址：{门店地址}。'
          },
          {
            id: 'pat_project',
            audience: 'patient',
            categoryName: '项目待使用提醒',
            shortDesc: '已预约项目到店前按授权提醒按时体验',
            enabled: true,
            wechatTemplateCode: 'pending_wx_project_tpl',
            wechatTemplateStatus: 'pending_verification',
            wechatSubscribeType: 'once',
            wechatTargetPage: 'pages/projects/order-detail',
            wechatFieldMapping: [
              { key: 'thing1', label: '预约门店', source: '{门店名称}', maxLen: 20 },
              { key: 'thing2', label: '预约项目', source: '{项目名称}', maxLen: 20 },
              { key: 'time3', label: '预约时间', source: '{预约时间}', maxLen: 24 },
              { key: 'thing4', label: '门店地址', source: '{门店地址}', maxLen: 20 }
            ],
            smsTemplateId: 'sms_project_demo',
            smsTemplateStatus: 'pending_verification',
            allowedVars: ['{预约人姓名}', '{门店名称}', '{项目名称}', '{预约时间}', '{门店地址}', '{门店电话}'],
            triggers: [
              { id: 'slot_2h', label: '预约时间前 2 小时发送', checked: true }
            ],
            channels: { wechat_subscribe: true, sms: true },
            templateTitle: '项目预约提醒',
            templateBody: '您已预约{门店名称}的{项目名称}，预约时间为{预约时间}，门店地址：{门店地址}。'
          },
          {
            id: 'pat_revisit',
            audience: 'patient',
            categoryName: '复诊提醒',
            shortDesc: '以订单或就诊记录中已登记的复诊日期为准，不与随访混用',
            enabled: true,
            wechatTemplateCode: 'pending_wx_revisit_tpl',
            wechatTemplateStatus: 'pending_verification',
            wechatSubscribeType: 'once',
            wechatTargetPage: 'pages/doctors/index',
            wechatFieldMapping: [
              { key: 'thing1', label: '复诊门店', source: '{门店名称}', maxLen: 20 },
              { key: 'name2', label: '主诊医生', source: '{医生姓名}', maxLen: 10 },
              { key: 'date3', label: '登记复诊日期', source: '{计划复诊日期}', maxLen: 20 },
              { key: 'thing4', label: '预约提示', source: '如需复诊请提前预约号源', maxLen: 20 }
            ],
            smsTemplateId: 'sms_revisit_demo',
            smsTemplateStatus: 'pending_verification',
            allowedVars: ['{患者姓名}', '{机构名称}', '{门店名称}', '{医生姓名}', '{计划复诊日期}', '{门店电话}'],
            planDaysBefore: 3,
            sendTime: '09:30',
            triggers: [
              { id: 'plan_lead', label: '按登记复诊日期提前设定天数发送', checked: true }
            ],
            channels: { wechat_subscribe: true, sms: true },
            complianceStrict: true,
            templateTitle: '复诊计划提醒',
            templateBody: '您好，您在{门店名称}登记的复诊日期为{计划复诊日期}（主诊：{医生姓名}），如需安排号源可提前在线预约。'
          },
          {
            id: 'pat_followup',
            audience: 'patient',
            categoryName: '随访提醒',
            shortDesc: '仅提醒已安排随访的患者。没有随访计划，不发送。',
            enabled: true,
            wechatTemplateCode: 'pending_wx_followup_tpl',
            wechatTemplateStatus: 'pending_verification',
            wechatSubscribeType: 'once',
            wechatTargetPage: 'pages/followup/index',
            wechatFieldMapping: [
              { key: 'thing1', label: '服务门店', source: '{门店名称}', maxLen: 20 },
              { key: 'date2', label: '随访日期', source: '{随访日期}', maxLen: 20 },
              { key: 'thing3', label: '联系方式', source: '{门店电话}', maxLen: 20 }
            ],
            smsTemplateId: 'sms_followup_demo',
            smsTemplateStatus: 'pending_verification',
            allowedVars: ['{门店名称}', '{门店电话}', '{随访日期}', '{约定时段}'],
            followupServiceMode: 'phone_only', // phone_only | survey | scheduled_call
            followupNodes: [
              { id: 'fn_3', dayOffset: 3, time: '10:00' },
              { id: 'fn_14', dayOffset: 14, time: '10:00' }
            ],
            followupDaysText: '3,14',
            sendTime: '10:00',
            triggers: [
              { id: 'followup_plan', label: '按就诊完成日期后的随访节点发送', checked: true }
            ],
            channels: { wechat_subscribe: true, sms: false },
            complianceStrict: true,
            templateTitle: '诊后随访提醒',
            templateBody: '您好，这里是{门店名称}。上次就诊后，您感觉怎么样？如需反馈情况，请拨打{门店电话}。'
          },
          {
            id: 'staff_doc_booking',
            audience: 'staff',
            categoryName: '新挂号提醒',
            shortDesc: '挂号确认成功后推送至对应门店企微群与站内通知',
            enabled: true,
            allowedVars: ['{门店名称}', '{医生姓名}', '{就诊时间}'],
            requiredFields: ['门店名称', '医生姓名', '就诊时间'],
            optionalFields: ['科室名称', '排号序号'],
            enabledOptionalFields: [],
            recipients: ['门店前台', '接诊医师'],
            wecomGroupIds: [501],
            triggerSummary: '挂号确认成功',
            channels: { wecom: true, inapp: true },
            wecomTemplateId: 'wc_tpl_doc_booking',
            wecomDefaultTitle: '新挂号提醒',
            wecomDefaultBody: '【新挂号】{门店名称}新增一笔挂号。{医生姓名}，{就诊时间}。请前台查看挂号记录。',
            wecomTemplateTitle: '新挂号提醒',
            wecomTemplateBody: '【新挂号】{门店名称}新增一笔挂号。{医生姓名}，{就诊时间}。请前台查看挂号记录。',
            templateTitle: '新挂号站内提醒',
            templateBody: '{门店名称}新增一笔挂号：{医生姓名}，{就诊时间}。请前台与接诊医师核对。'
          },
          {
            id: 'staff_proj_booking',
            audience: 'staff',
            categoryName: '新项目预约提醒',
            shortDesc: '项目预约确认成功后通知门店前台与对应群',
            enabled: true,
            allowedVars: ['{门店名称}', '{项目名称}', '{预约时间}'],
            requiredFields: ['门店名称', '项目名称', '预约时间'],
            optionalFields: ['服务时长'],
            enabledOptionalFields: [],
            recipients: ['门店前台'],
            wecomGroupIds: [502],
            triggerSummary: '项目预约确认成功',
            channels: { wecom: true, inapp: true },
            wecomTemplateId: 'wc_tpl_proj_booking',
            wecomDefaultTitle: '新项目预约提醒',
            wecomDefaultBody: '【新项目预约】{门店名称}新增一笔{项目名称}预约，预约时间为{预约时间}。请前台核对安排。',
            wecomTemplateTitle: '新项目预约提醒',
            wecomTemplateBody: '【新项目预约】{门店名称}新增一笔{项目名称}预约，预约时间为{预约时间}。请前台核对安排。',
            templateTitle: '新项目预约站内提醒',
            templateBody: '{门店名称}新增一笔{项目名称}预约，预约时间为{预约时间}，请前台核对安排。'
          },
          {
            id: 'staff_cancel',
            audience: 'staff',
            categoryName: '取消预约提醒',
            shortDesc: '取消成功后通知门店释放空余时段，区分挂号和项目',
            enabled: true,
            allowedVars: ['{门店名称}', '{原预约时间}', '{订单类型}'],
            requiredFields: ['门店名称', '原预约时间', '订单类型'],
            optionalFields: ['医生或项目'],
            enabledOptionalFields: [],
            recipients: ['门店前台'],
            wecomGroupIds: [501],
            triggerSummary: '取消成功，区分挂号和项目',
            channels: { wecom: true, inapp: true },
            wecomTemplateId: 'wc_tpl_cancel',
            wecomDefaultTitle: '取消预约提醒',
            wecomDefaultBody: '【预约取消】{门店名称}原定于{原预约时间}的一笔{订单类型}预约已取消，请核对空余时段。',
            wecomTemplateTitle: '取消预约提醒',
            wecomTemplateBody: '【预约取消】{门店名称}原定于{原预约时间}的一笔{订单类型}预约已取消，请核对空余时段。',
            templateTitle: '取消预约站内提醒',
            templateBody: '{门店名称}原定于{原预约时间}的一笔{订单类型}预约已取消，请核对空余时段。'
          },
          {
            id: 'staff_low_review',
            audience: 'staff',
            categoryName: '低分评价提醒',
            shortDesc: '评分小于或等于 3 分时仅推送至已确认的管理群或有权负责人',
            enabled: true,
            lowReviewMaxScore: 3,
            allowedVars: ['{门店名称}', '{评分}'],
            requiredFields: ['门店名称', '评分'],
            optionalFields: ['评价对象', '评价时间'],
            enabledOptionalFields: [],
            recipients: ['门店店长'],
            wecomGroupIds: [503],
            triggerSummary: '评分小于或等于 3 分',
            channels: { wecom: true, inapp: true },
            wecomTemplateId: 'wc_tpl_low_review',
            wecomDefaultTitle: '低分评价提醒',
            wecomDefaultBody: '【评价待跟进】{门店名称}收到一条{评分}分评价，请负责人登录后台，在“用户评价”中查看并跟进。',
            wecomTemplateTitle: '低分评价提醒',
            wecomTemplateBody: '【评价待跟进】{门店名称}收到一条{评分}分评价，请负责人登录后台，在“用户评价”中查看并跟进。',
            templateTitle: '低分评价站内提醒',
            templateBody: '{门店名称}收到一条{评分}分评价，请负责人登录后台在“用户评价”中核实跟进。'
          }
        ],
        // 企业微信群配置：严禁在前端持久化中存储完整 Webhook 密钥，仅保存脱敏显示与群名
        wecomWebhooks: [
          {
            id: 501, storeId: 106, groupName: '龙华总店前台排班群', isManagerGroup: false,
            remindRuleIds: ['staff_doc_booking', 'staff_cancel'],
            remindType: '新挂号提醒、取消预约提醒',
            status: 1, webhookMasked: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=****91a2',
            fields: ['门店名称', '医生姓名', '就诊时间', '订单类型', '原预约时间'],
            remark: '总店前台排班与取消提醒', updatedAt: yesterday + ' 15:20:00'
          },
          {
            id: 503, storeId: 106, groupName: '龙华总店店长管理群', isManagerGroup: true,
            remindRuleIds: ['staff_low_review'],
            remindType: '低分评价提醒',
            status: 1, webhookMasked: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=****7d4c',
            fields: ['门店名称', '评分'],
            remark: '仅负责人接收低分评价待跟进提醒', updatedAt: yesterday + ' 15:30:00'
          },
          {
            id: 502, storeId: 107, groupName: '城东分店预约接待群', isManagerGroup: false,
            remindRuleIds: ['staff_proj_booking', 'staff_cancel'],
            remindType: '新项目预约提醒、取消预约提醒',
            status: 1, webhookMasked: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=****33b0',
            fields: ['门店名称', '项目名称', '预约时间', '订单类型', '原预约时间'],
            remark: '城东分店项目预约群', updatedAt: yesterday + ' 16:05:00'
          }
        ],
        // 发送记录（演示数据明确区分渠道状态，严禁将员工通知计入患者送达）
        sendLogs: [
          { id: 9006, storeId: 106, ruleId: 'pat_visit', typeLabel: '待就诊提醒', audience: 'patient', targetName: '林*梅', hasPhone: true, channelCode: 'wechat_subscribe', statusCode: 'simulated', time: today + ' 08:00:04', content: '您好，您已预约国医馆总店（龙华路店）张仲景，就诊时间为 ' + today + ' 10:00。', failReason: '', resentLogId: null },
          { id: 9005, storeId: 106, ruleId: 'pat_project', typeLabel: '项目待使用提醒', audience: 'patient', targetName: '赵*明', hasPhone: true, channelCode: 'sms', statusCode: 'submitted', time: today + ' 07:30:11', content: '您已预约国医馆总店（龙华路店）的古法经络推拿，预约时间为今日 09:30。', failReason: '', resentLogId: null },
          { id: 9004, storeId: 106, ruleId: 'staff_low_review', typeLabel: '低分评价提醒', audience: 'staff', targetName: '龙华总店店长管理群', hasPhone: false, channelCode: 'wecom', statusCode: 'simulated', time: yesterday + ' 12:18:47', content: '【评价待跟进】国医馆总店（龙华路店）收到一条2分评价，请负责人登录后台，在“用户评价”中查看并跟进。', failReason: '', resentLogId: null },
          { id: 9003, storeId: 106, ruleId: 'pat_revisit', typeLabel: '复诊提醒', audience: 'patient', targetName: '孙*芳', hasPhone: true, channelCode: 'wechat_subscribe', statusCode: 'pending', time: yesterday + ' 09:30:02', content: '您好，您在国医馆总店登记的复诊日期为 ' + addDaysIso(today, 2) + '（主诊：张仲景）。', failReason: '', resentLogId: null },
          { id: 9002, storeId: 106, ruleId: 'pat_followup', typeLabel: '随访提醒', audience: 'patient', targetName: '钱*华', hasPhone: true, channelCode: 'wechat_subscribe', statusCode: 'unauthorized', time: yesterday + ' 10:00:08', content: '您好，这里是国医馆总店（龙华路店）。上次就诊后，您感觉怎么样？如需反馈情况，请拨打0898-6621-8890。', failReason: '患者未授权本次一次性订阅消息', resentLogId: null },
          { id: 9001, storeId: 107, ruleId: 'staff_proj_booking', typeLabel: '新项目预约提醒', audience: 'staff', targetName: '城东分店预约接待群', hasPhone: false, channelCode: 'inapp', statusCode: 'simulated', time: today + ' 08:30:00', content: '城东康养分店（国兴店）新增一笔古法经络推拿预约。', failReason: '', resentLogId: null }
        ],
        // 站内通知：分收件人与发件人，按当前账号隔离未读数
        manualNotices: [
          {
            id: 603, storeId: 106, recipientAccountIds: ['acct_hq', 'acct_store_106'],
            senderAccountId: 'system', senderName: '机构通知', targetLabel: '国医馆总店（龙华路店）',
            title: '请核对本周项目排班时段', priority: 'important',
            content: '请各门店于本周末前完成下周可约时段的核对与生成。',
            createdAt: today + ' 09:10:00', readBy: []
          },
          {
            id: 602, storeId: 106, recipientAccountIds: ['acct_hq', 'acct_store_106'],
            senderAccountId: 'system', senderName: '评价提醒', targetLabel: '国医馆总店（龙华路店）',
            title: '有待回访的低分评价', priority: 'important',
            content: '门店收到一条 2 分评价，请店长尽快核实并记录回访结果。',
            createdAt: yesterday + ' 12:20:00', readBy: []
          },
          {
            id: 601, storeId: 107, recipientAccountIds: ['acct_hq', 'acct_store_107'],
            senderAccountId: 'acct_hq', senderName: '林经理', targetLabel: '城东康养分店（国兴店）',
            title: '分店排班核查提醒', priority: 'normal',
            content: '请确认城东分店明日可约项目名额。',
            createdAt: yesterday + ' 16:00:00', readBy: ['acct_hq']
          }
        ]
      }
    };
  }

  // ==================== 旧版缓存兼容迁移（不清空缓存，不静默丢数据） ====================
  function migrateFromLegacyV1(legacy) {
    var fresh = createInitialState('org_byky_001');
    if (!legacy || typeof legacy !== 'object') return fresh;

    // 迁移主题配置（保留全部五套合法主题含青玉案 qing、自定义色、模块顺序及开关）
    if (legacy.theme && legacy.theme.draft) {
      var hydrate = function (cfg) {
        if (!cfg || typeof cfg !== 'object') return buildDefaultThemeConfig('hong', 'org_byky_001');
        var rawPreset = cfg.presetId;
        var matched = rawPreset && rawPreset !== 'custom' ? getPresetById(rawPreset) : null;
        if (!matched && rawPreset !== 'custom' && cfg.themeColor) {
          matched = matchPresetByColor(cfg.themeColor);
        }
        return normalizeThemeConfig({
          orgId: 'org_byky_001',
          presetId: matched ? matched.id : (rawPreset === 'custom' ? 'custom' : 'hong'),
          themeColor: matched ? matched.primary : (cfg.themeColor || '#B14B39'),
          secondaryColor: matched ? matched.secondary : (cfg.secondaryColor || '#FBECE9'),
          accentColor: matched ? matched.accent : (cfg.accentColor || '#C97B56'),
          bgColor: matched ? matched.bg : (cfg.bgColor || '#FAF5F3'),
          doctorDisplayStyle: cfg.doctorDisplayStyle === 'style_2' ? 'style_2' : 'style_1',
          projectDisplayStyle: cfg.projectDisplayStyle === 'pro_2' ? 'pro_2' : 'pro_1',
          quickMenuIcons: cfg.quickMenuIcons || {},
          navGroupIcons: cfg.navGroupIcons || {},
          navGroupConfig: cfg.navGroupConfig || buildDefaultNavGroupConfig(),
          quickMenuItems: Array.isArray(cfg.quickMenuItems) && cfg.quickMenuItems.length ? cfg.quickMenuItems : buildDefaultQuickMenuItems(),
          modules: Array.isArray(cfg.modules) && cfg.modules.length ? cfg.modules.map(function (m) {
            return {
              id: String(m.id || m.type || ''),
              type: String(m.type || m.id || ''),
              name: String(m.name || m.id || ''),
              enabled: m.enabled !== false,
              limit: Math.max(1, Math.min(10, parseInt(m.limit, 10) || 2))
            };
          }) : buildDefaultThemeConfig('hong', 'org_byky_001').modules
        });
      };
      fresh.theme.draft = hydrate(legacy.theme.draft);
      fresh.theme.saved = hydrate(legacy.theme.saved || legacy.theme.draft);
      fresh.theme.published = hydrate(legacy.theme.saved || legacy.theme.draft);
      fresh.theme.lastSavedAt = legacy.theme.lastSavedAt || fresh.theme.lastSavedAt;
    }

    // 迁移旧项目（保留原 ID、关联排班与时段；仅唯一对应才映射新分类，“针灸拔罐”等保留历史原值）
    if (Array.isArray(legacy.projectTemplates) && legacy.projectTemplates.length) {
      var oldCatMap = {};
      (legacy.projectCategories || []).forEach(function (c) { oldCatMap[c.id] = c.name; });
      fresh.projectTemplates = legacy.projectTemplates.map(function (p) {
        var oldCatName = oldCatMap[p.categoryId] || '';
        var mappedId = p.platformCategoryId || LEGACY_CATEGORY_MAP[oldCatName] || '';
        var thumbSrc = (p.coverImage && isSafeImageSrc(p.coverImage))
          ? p.coverImage
          : (mappedId === 'wellness_moxibustion' ? window.AppIcons.sceneThumbs.moxa : window.AppIcons.sceneThumbs.tuina);
        return {
          id: p.id,
          storeIds: Array.isArray(p.storeIds) && p.storeIds.length ? p.storeIds.slice() : [106],
          platformCategoryId: mappedId,
          legacyCategoryName: mappedId ? '' : (oldCatName || p.legacyCategoryName || '历史分类'),
          name: String(p.name || ''),
          coverImage: thumbSrc,
          price: (typeof p.price === 'number' && isFinite(p.price) && p.price >= 0) ? p.price : null,
          duration: (typeof p.duration === 'number' && isFinite(p.duration) && p.duration >= 3) ? Math.round(p.duration) : 60,
          sort: parseInt(p.sort, 10) || 0,
          status: p.status === 0 ? 0 : 1,
          intro: String(p.intro || ''),
          content: String(p.content || ''),
          remark: String(p.remark || ''),
          updatedAt: p.updatedAt || nowStr()
        };
      });
    }

    // 迁移旧排班规则与生效时段（保留原 ID 与已预约余量，过滤非法值）
    if (Array.isArray(legacy.projectSchedules) && legacy.projectSchedules.length) {
      fresh.projectSchedules = legacy.projectSchedules.map(function (sc) {
        return {
          id: sc.id,
          orgName: sc.orgName || fresh.currentOrg,
          storeId: Number(sc.storeId) || 106,
          projectIds: Array.isArray(sc.projectIds) ? sc.projectIds.map(Number) : [],
          type: sc.type === 'single' ? 'single' : 'cycle',
          weeks: Array.isArray(sc.weeks) ? sc.weeks.map(Number) : [],
          singleDates: Array.isArray(sc.singleDates) ? sc.singleDates.slice() : [],
          startTime: sc.startTime || '09:00',
          endTime: sc.endTime || '12:00',
          slotCount: Math.max(1, parseInt(sc.slotCount, 10) || 1),
          slotDuration: Math.max(3, parseInt(sc.slotDuration, 10) || 60),
          capacity: Math.max(1, parseInt(sc.capacity, 10) || 1),
          status: sc.status === 0 ? 0 : 1,
          customPriceEnabled: Boolean(sc.customPriceEnabled && sc.customPrice != null && Number(sc.customPrice) >= 0),
          customPrice: (sc.customPriceEnabled && sc.customPrice != null && Number(sc.customPrice) >= 0) ? Number(Number(sc.customPrice).toFixed(2)) : null,
          createdAt: sc.createdAt || nowStr(),
          updatedAt: sc.updatedAt || nowStr()
        };
      });
    }
    if (Array.isArray(legacy.effectiveSlots) && legacy.effectiveSlots.length) {
      fresh.effectiveSlots = legacy.effectiveSlots.map(function (sl) {
        var cap = Math.max(1, parseInt(sl.capacity, 10) || 1);
        var rem = Math.max(0, Math.min(cap, parseInt(sl.remaining, 10) || 0));
        return {
          id: sl.id,
          scheduleId: sl.scheduleId || null,
          orgName: sl.orgName || fresh.currentOrg,
          storeId: Number(sl.storeId) || 106,
          projectId: Number(sl.projectId),
          date: sl.date || getBeijingToday(),
          timeRange: sl.timeRange || '09:00-10:00',
          capacity: cap,
          remaining: rem,
          status: sl.status === 0 ? 0 : 1,
          price: (sl.price != null && Number(sl.price) >= 0) ? Number(Number(sl.price).toFixed(2)) : null,
          createdAt: sl.createdAt || nowStr(),
          updatedAt: sl.updatedAt || nowStr()
        };
      });
    }

    // 迁移旧评价（保护患者原始评分、正文与图片，仅规范化字段结构）
    if (Array.isArray(legacy.reviews) && legacy.reviews.length) {
      fresh.reviews = legacy.reviews.map(function (r) {
        var isHidden = Boolean(r.isHidden);
        var status = r.status === 0 ? 0 : 1;
        return {
          id: r.id,
          orgName: r.orgName || fresh.currentOrg,
          storeId: Number(r.storeId) || 106,
          targetType: r.targetType || (r.doctorId ? 'doctor' : 'store'),
          doctorId: r.doctorId ? Number(r.doctorId) : null,
          targetName: r.targetName || '',
          userName: r.userName || '匿名用户',
          userPhoneLast4: r.userPhoneLast4 || '',
          visitDate: r.visitDate || '',
          rating: Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5)),
          content: String(r.content || ''),
          images: Array.isArray(r.images) ? r.images.filter(isSafeImageSrc) : [],
          isHidden: isHidden,
          isFeatured: Boolean(r.isFeatured && !isHidden && status === 1),
          sort: Math.max(0, parseInt(r.sort, 10) || 0),
          status: status,
          ip: r.ip || '',
          createdAt: r.createdAt || nowStr(),
          publicReply: String(r.publicReply || ''),
          publicReplyAt: r.publicReplyAt || '',
          internalNote: String(r.internalNote || ''),
          followUpStatus: r.followUpStatus === 'done' || r.followUpStatus === 'pending' ? r.followUpStatus : 'none'
        };
      });
    }

    // 迁移短信余量与预警值（示例站内通知不作为正式历史数据迁移）
    if (legacy.notify && typeof legacy.notify === 'object') {
      if (typeof legacy.notify.smsBalance === 'number' && isFinite(legacy.notify.smsBalance) && legacy.notify.smsBalance >= 0) {
        fresh.notify.smsBalance = Math.floor(legacy.notify.smsBalance);
      }
      if (typeof legacy.notify.smsAlertThreshold === 'number' && isFinite(legacy.notify.smsAlertThreshold) && legacy.notify.smsAlertThreshold >= 1) {
        fresh.notify.smsAlertThreshold = Math.floor(legacy.notify.smsAlertThreshold);
      }
      if (Array.isArray(legacy.notify.rules)) {
        var legacyRuleMap = {};
        legacy.notify.rules.forEach(function (lr) { legacyRuleMap[lr.id] = lr; });
        fresh.notify.rules.forEach(function (nr) {
          var lr = legacyRuleMap[nr.id];
          if (!lr) return;
          nr.enabled = Boolean(lr.enabled);
          if (nr.audience === 'patient' && lr.channels) {
            nr.channels.wechat_subscribe = Boolean(lr.channels.wechat_subscribe != null ? lr.channels.wechat_subscribe : lr.channels.wechat);
            nr.channels.sms = Boolean(lr.channels.sms != null ? lr.channels.sms : lr.channels.smsFallback);
          } else if (nr.audience === 'staff' && lr.channels) {
            nr.channels.wecom = Boolean(lr.channels.wecom);
            nr.channels.inapp = Boolean(lr.channels.inapp);
          }
          if (nr.id === 'pat_revisit' && lr.planDaysBefore >= 1 && lr.planDaysBefore <= 30) {
            nr.planDaysBefore = Math.floor(lr.planDaysBefore);
          }
          if (lr.sendTime && /^\d{2}:\d{2}$/.test(lr.sendTime)) {
            nr.sendTime = lr.sendTime;
          }
        });
      }
    }

    // 迁移旧发送日志（规范 channelCode 与 statusCode，不丢失旧日志）
    if (legacy.notify && Array.isArray(legacy.notify.sendLogs)) {
      fresh.notify.sendLogs = legacy.notify.sendLogs.map(function (l) {
        var chCode = l.channelCode || (
          l.channel === '短信兜底' || l.channel === '短信' ? 'sms'
            : (l.channel === '企业微信' ? 'wecom' : (l.channel === '站内通知' ? 'inapp' : 'wechat_subscribe'))
        );
        var stCode = l.statusCode || (l.status === 'failed' ? 'failed' : (l.status === 'fallback_success' ? 'sent' : 'delivered'));
        return {
          id: l.id,
          storeId: l.storeId || 106,
          ruleId: l.ruleId || 'pat_visit',
          typeLabel: String(l.typeLabel || '').replace(/（测试）/g, ''),
          audience: l.audience === 'staff' ? 'staff' : 'patient',
          targetName: String(l.targetName || '').replace(/\s*\(\d+\*+\d+\)/g, ''),
          hasPhone: l.audience !== 'staff',
          channelCode: chCode,
          statusCode: stCode,
          time: l.time || nowStr(),
          content: String(l.content || '').replace(/（订阅消息未授权，已自动短信兜底）/g, ''),
          failReason: String(l.failReason || '').replace(/且未开启该项短信兜底/g, ''),
          resentLogId: l.resentLogId || null
        };
      });
    }

    // 迁移旧企微配置时剥离完整 webhook 明文密钥，仅保留脱敏展示
    if (legacy.notify && Array.isArray(legacy.notify.wecomWebhooks)) {
      fresh.notify.wecomWebhooks = legacy.notify.wecomWebhooks.map(function (w) {
        var raw = String(w.webhook || w.webhookMasked || '');
        var tail = raw.length > 6 ? raw.slice(-4) : '****';
        return {
          id: w.id,
          storeId: w.storeId || 106,
          groupName: w.groupName || w.remark || ('门店通知群 #' + w.id),
          remindType: w.remindType || '预约提醒',
          status: w.status === 0 ? 0 : 1,
          webhookMasked: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=****' + tail,
          fields: Array.isArray(w.fields) ? w.fields.slice() : [],
          remark: w.remark || '',
          updatedAt: w.updatedAt || nowStr()
        };
      });
    }

    syncNextIdCounters(fresh);
    return fresh;
  }

  function syncNextIdCounters(st) {
    if (!st.nextIds) st.nextIds = { category: 20, template: 210, schedule: 310, slot: 7260, review: 120, log: 9020, notice: 620, webhook: 510, department: 1020, doctor: 50 };
    if (!st.nextIds.department) st.nextIds.department = 1020;
    if (!st.nextIds.doctor) st.nextIds.doctor = 50;
    function bump(key, list) {
      (list || []).forEach(function (x) {
        if (x && typeof x.id === 'number' && x.id >= (st.nextIds[key] || 0)) {
          st.nextIds[key] = x.id + 1;
        }
      });
    }
    bump('category', st.internalGroups);
    bump('template', st.projectTemplates);
    bump('schedule', st.projectSchedules);
    bump('slot', st.effectiveSlots);
    bump('review', st.reviews);
    bump('log', st.notify && st.notify.sendLogs);
    bump('notice', st.notify && st.notify.manualNotices);
    bump('webhook', st.notify && st.notify.wecomWebhooks);
    bump('department', st.departments);
    bump('doctor', st.doctors);
  }

  // 增量补全 V2 -> V3+ 新字段，完整保留五色主题（含青玉案）与已保存配置，不丢失用户资料
  function hydrateIncrementalSchema(st, defaults) {
    if (!st || typeof st !== 'object') return defaults;
    if (!st.theme || typeof st.theme !== 'object') {
      st.theme = JSON.parse(JSON.stringify(defaults.theme));
    } else {
      if (!st.theme.published) st.theme.published = JSON.parse(JSON.stringify(defaults.theme.published));
      if (!st.theme.saved) st.theme.saved = JSON.parse(JSON.stringify(defaults.theme.saved));
      if (!st.theme.draft) st.theme.draft = JSON.parse(JSON.stringify(defaults.theme.draft));
      st.theme.draft = normalizeThemeConfig(st.theme.draft);
      st.theme.saved = normalizeThemeConfig(st.theme.saved);
      st.theme.published = normalizeThemeConfig(st.theme.published);
    }

    // 移除旧版全站项目分类同步提示公告，只保留真实业务公告
    if (Array.isArray(st.announcements)) {
      st.announcements = st.announcements.filter(function (txt) {
        return typeof txt === 'string' && txt.indexOf('项目分类已同步新版平台统一目录') === -1;
      });
    } else {
      st.announcements = [];
    }

    if (!st.orgProfile || typeof st.orgProfile !== 'object') {
      st.orgProfile = JSON.parse(JSON.stringify(defaults.orgProfile));
      if (st.currentOrg) st.orgProfile.name = st.currentOrg;
      if (st.orgMiniappMeta && st.orgMiniappMeta.phone) st.orgProfile.phone = st.orgMiniappMeta.phone;
    } else {
      // 确保不保留明文密码且不遗漏新增字段
      if ('password' in st.orgProfile) delete st.orgProfile.password;
      st.orgProfile = Object.assign(JSON.parse(JSON.stringify(defaults.orgProfile)), st.orgProfile);
    }

    // 清理旧版自动预置的低质 SVG 轮播图（仅针对旧默认 id=car_1/car_2 且为 SVG data URI），保留用户主动上传或选择的任何轮播图
    if (Array.isArray(st.orgProfile.carouselImages) && st.orgProfile.carouselImages.length) {
      var allLegacySeedSvg = st.orgProfile.carouselImages.every(function (im) {
        return im && (im.id === 'car_1' || im.id === 'car_2') && typeof im.url === 'string' && im.url.indexOf('data:image/svg+xml') === 0;
      });
      if (allLegacySeedSvg) {
        st.orgProfile.carouselImages = [];
      }
    }

    // 升级旧版预置项目中的 SVG 占位封面至 9 类实景高清图（用户上传图原样保留）
    if (Array.isArray(st.projectTemplates)) {
      var catPhotoMap = {
        wellness_tuina: './assets/projects/tuina.jpg',
        wellness_moxibustion: './assets/projects/moxa.jpg',
        acupuncture: './assets/projects/acupuncture.jpg',
        wellness_foot: './assets/projects/foot_massage.jpg',
        wellness_cupping: './assets/projects/cupping_guasha.jpg',
        wellness_guasha: './assets/projects/cupping_guasha.jpg',
        wellness_head: './assets/projects/soothing_care.jpg',
        wellness_herbal_care: './assets/projects/herbal_patch.jpg',
        medical_bone_setting: './assets/projects/bonesetting_rehab.jpg'
      };
      st.projectTemplates.forEach(function (p) {
        if (p && typeof p.coverImage === 'string' && p.coverImage.indexOf('data:image/svg+xml') === 0) {
          p.coverImage = catPhotoMap[p.platformCategoryId] || (p.legacyCategoryName && p.legacyCategoryName.indexOf('罐') > -1 ? './assets/projects/cupping_guasha.jpg' : './assets/projects/tuina.jpg');
        }
      });
    }

    // 按门店管理特色服务：兼容迁移历史机构级 featureServices，多门店不广播，单门店直迁
    if (!st.storeServiceProfiles || typeof st.storeServiceProfiles !== 'object') {
      st.storeServiceProfiles = JSON.parse(JSON.stringify(defaults.storeServiceProfiles || {}));
    }
    var legacySvcs = Array.isArray(st.orgProfile.featureServices) ? st.orgProfile.featureServices.filter(Boolean) : [];
    if (legacySvcs.length) {
      var allStores = st.stores || [];
      if (allStores.length === 1) {
        var onlyId = String(allStores[0].id);
        var split = window.ClinicPublicRules ? window.ClinicPublicRules.splitServices(legacySvcs) : { standard: legacySvcs, custom: [] };
        st.storeServiceProfiles[onlyId] = {
          storeId: allStores[0].id,
          services: split.standard,
          customVerifiedServices: split.custom,
          updatedAt: nowStr()
        };
        st.orgProfile.featureServices = [];
      } else {
        // 多门店未归属的历史特色服务暂存待门店确认，不广播到其他门店
        var existingPending = Array.isArray(st.orgProfile.legacyPendingServices) ? st.orgProfile.legacyPendingServices : [];
        legacySvcs.forEach(function (sv) {
          if (existingPending.indexOf(sv) === -1) existingPending.push(sv);
        });
        st.orgProfile.legacyPendingServices = existingPending;
        st.orgProfile.featureServices = [];
      }
    }
    (st.stores || []).forEach(function (s) {
      var k = String(s.id);
      if (!st.storeServiceProfiles[k]) {
        st.storeServiceProfiles[k] = { storeId: s.id, services: [], customVerifiedServices: [], updatedAt: nowStr() };
      }
    });

    // 按门店管理医保核验信息
    if (!st.storeInsuranceProfiles || typeof st.storeInsuranceProfiles !== 'object') {
      st.storeInsuranceProfiles = JSON.parse(JSON.stringify(defaults.storeInsuranceProfiles || {}));
    }
    (st.stores || []).forEach(function (s) {
      var k = String(s.id);
      if (!st.storeInsuranceProfiles[k]) {
        st.storeInsuranceProfiles[k] = {
          storeId: s.id, insured: false, verified: false, verificationStatus: 'unverified',
          source: '', storeCode: '', verifiedAddress: '', verifiedAt: '', expireAt: '', detailServices: []
        };
      }
    });

    if (!st.storeTechProfiles || typeof st.storeTechProfiles !== 'object') {
      st.storeTechProfiles = JSON.parse(JSON.stringify(defaults.storeTechProfiles));
    }
    (st.stores || []).forEach(function (s) {
      var k = String(s.id);
      if (!st.storeTechProfiles[k]) {
        st.storeTechProfiles[k] = {
          storeId: s.id,
          techMode: s.qualification === 'non_medical' ? 'none_needed' : 'unset',
          items: [],
          updatedAt: nowStr()
        };
      }
    });

    if (!Array.isArray(st.departments) || !st.departments.length) {
      st.departments = JSON.parse(JSON.stringify(defaults.departments));
    } else {
      st.departments = st.departments.map(function (dp) {
        var defaultIconId = (dp.iconId && window.MedicalIconLibrary && window.MedicalIconLibrary.get(dp.iconId))
          ? dp.iconId
          : (window.MedicalIconLibrary ? window.MedicalIconLibrary.suggestIconForDepartment(dp.name) : 'tcm');
        return Object.assign({
          orgId: st.orgId || 'org_byky_001',
          type: 'clinical',
          parentId: 0,
          sort: 0,
          status: 1,
          showHome: 1,
          showBanner: 0,
          showIntro: 1,
          icon: '',
          iconId: defaultIconId,
          banner: '',
          intro: '',
          updatedAt: nowStr()
        }, dp, { iconId: dp.iconId || defaultIconId });
      });
    }

    var deptByStoreAndName = Object.create(null);
    st.departments.forEach(function (dp) {
      deptByStoreAndName[dp.storeId + '::' + dp.name] = dp.id;
    });

    st.doctors = (st.doctors || []).map(function (doc) {
      if ('password' in doc) delete doc.password;
      if ('initialPassword' in doc) delete doc.initialPassword;
      if ('rawPassword' in doc) delete doc.rawPassword;
      var matchedDeptId = doc.departmentId || deptByStoreAndName[doc.storeId + '::' + doc.dept] || null;
      var dirs = Array.isArray(doc.directionIds) ? doc.directionIds.slice() : [];
      var deferState = doc.directionsDeferState || (dirs.length ? 'configured' : 'unset');
      var hasAcc = Boolean(doc.accountName);
      return Object.assign({
        personId: doc.personId || ('per_' + doc.id),
        departmentId: matchedDeptId,
        extraDepartmentIds: Array.isArray(doc.extraDepartmentIds) ? doc.extraDepartmentIds.slice() : [],
        directionIds: dirs,
        directionStatus: doc.directionStatus || 'approved',
        directionsDeferState: deferState,
        specialty: doc.specialty || '',
        titleLevel: doc.titleLevel || '',
        avatarPreset: doc.avatarPreset || '',
        yearsOfExperience: typeof doc.yearsOfExperience === 'number' ? doc.yearsOfExperience : 0,
        showExperience: doc.showExperience === 1 ? 1 : 0,
        showBookingCount: doc.showBookingCount === 1 ? 1 : 0,
        showHome: doc.showHome === 1 ? 1 : 0,
        sort: typeof doc.sort === 'number' ? doc.sort : 0,
        status: doc.status === 0 || doc.active === false ? 0 : 1,
        reviewEnabled: doc.reviewEnabled === 0 ? 0 : 1,
        consultEnabled: doc.consultEnabled === 0 ? 0 : 1,
        posterImage: doc.posterImage || '',
        bgImage: doc.bgImage || '',
        accountName: doc.accountName || '',
        loginEnabled: typeof doc.loginEnabled === 'boolean' ? doc.loginEnabled : hasAcc,
        loginAccountStatus: doc.loginAccountStatus || (hasAcc ? 'pending_service' : 'unopened'),
        mustChangePassword: doc.mustChangePassword !== false,
        passwordUpdatedAt: doc.passwordUpdatedAt || '',
        unfinishedAppointments: typeof doc.unfinishedAppointments === 'number' ? doc.unfinishedAppointments : 0,
        scheduleSlots: Array.isArray(doc.scheduleSlots) ? doc.scheduleSlots.slice() : [],
        updatedAt: doc.updatedAt || nowStr()
      }, doc, {
        personId: doc.personId || ('per_' + doc.id),
        departmentId: matchedDeptId,
        directionIds: dirs,
        directionsDeferState: deferState,
        active: doc.status === 0 || doc.active === false ? false : true,
        status: doc.status === 0 || doc.active === false ? 0 : 1
      });
    });

    // 增量升级通知规则（随访节点化 + 企微四套安全模板 + 拆分新挂号/新项目 + 剥离微信群敏感字段）
    if (st.notify && typeof st.notify === 'object') {
      var defNotify = defaults.notify || {};
      if (!st.notify.wechatAppIdScope) st.notify.wechatAppIdScope = JSON.parse(JSON.stringify(defNotify.wechatAppIdScope || {}));
      if (!st.notify.smsSignature) st.notify.smsSignature = defNotify.smsSignature || '';
      if (st.notify.wechatServiceStatus === 'configured') st.notify.wechatServiceStatus = 'pending_verification';
      if (st.notify.smsServiceStatus === 'available') st.notify.smsServiceStatus = 'demo_simulated';
      var defRuleById = {};
      (defNotify.rules || []).forEach(function (dr) { defRuleById[dr.id] = dr; });
      if (Array.isArray(st.notify.rules)) {
        st.notify.rules = st.notify.rules.map(function (r) {
          var dr = defRuleById[r.id];
          var merged = dr ? Object.assign(JSON.parse(JSON.stringify(dr)), r) : r;
          if (merged.id === 'pat_followup') {
            if (!Array.isArray(merged.followupNodes) || !merged.followupNodes.length) {
              var rawDays = String(merged.followupDaysText || '3,14').split(/[,，\s]+/).map(Number).filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= 365; });
              var seenD = {};
              merged.followupNodes = (rawDays.length ? rawDays : [3, 14]).filter(function (d) {
                if (seenD[d]) return false;
                seenD[d] = true;
                return true;
              }).map(function (d, idx) {
                return { id: 'fn_' + d + '_' + idx, dayOffset: d, time: merged.sendTime || '10:00' };
              });
            }
            if (!merged.followupServiceMode) merged.followupServiceMode = 'phone_only';
          }
          if (merged.audience === 'staff' && dr) {
            if (!merged.wecomTemplateBody) merged.wecomTemplateBody = dr.wecomDefaultBody;
            if (!merged.wecomTemplateTitle) merged.wecomTemplateTitle = dr.wecomDefaultTitle;
            // 安全字段白名单清洗：企微群文案移除患者姓名/预约人姓名
            merged.wecomTemplateBody = String(merged.wecomTemplateBody || '').replace(/\{患者姓名\}|\{预约人姓名\}/g, '').replace(/\s{2,}/g, ' ').trim();
            if (!merged.wecomTemplateBody) merged.wecomTemplateBody = dr.wecomDefaultBody;
            merged.allowedVars = dr.allowedVars.slice();
            if (!Array.isArray(merged.requiredFields)) merged.requiredFields = dr.requiredFields.slice();
            if (!Array.isArray(merged.optionalFields)) merged.optionalFields = dr.optionalFields.slice();
            if (!Array.isArray(merged.enabledOptionalFields)) merged.enabledOptionalFields = [];
          }
          return merged;
        });
      }
      if (Array.isArray(st.notify.wecomWebhooks)) {
        st.notify.wecomWebhooks = st.notify.wecomWebhooks.map(function (w) {
          if ('webhook' in w) delete w.webhook;
          if ('rawWebhook' in w) delete w.rawWebhook;
          if (!Array.isArray(w.remindRuleIds) || !w.remindRuleIds.length) {
            var rt = String(w.remindType || '');
            var mappedIds = [];
            if (rt.indexOf('挂号') > -1) mappedIds.push('staff_doc_booking');
            if (rt.indexOf('项目') > -1) mappedIds.push('staff_proj_booking');
            if (rt.indexOf('取消') > -1) mappedIds.push('staff_cancel');
            if (rt.indexOf('低分') > -1 || rt.indexOf('评价') > -1) mappedIds.push('staff_low_review');
            w.remindRuleIds = mappedIds.length ? mappedIds : ['staff_doc_booking'];
          }
          if (typeof w.isManagerGroup !== 'boolean') {
            w.isManagerGroup = w.remindRuleIds.indexOf('staff_low_review') > -1 || String(w.groupName || '').indexOf('管理') > -1 || String(w.groupName || '').indexOf('店长') > -1;
          }
          return w;
        });
      }
    }

    st.schemaVersion = SCHEMA_VERSION;
    syncNextIdCounters(st);
    return st;
  }

  function isSafeImageSrc(url) {
    if (!url || typeof url !== 'string') return false;
    var s = url.trim();
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);/i.test(s) || /^https?:\/\//i.test(s) || /^\.{0,2}\//.test(s);
  }

  // ==================== 状态加载与安全保存（不吞异常、不覆写损坏数据） ====================
  var activeAccountId = 'acct_hq';
  var state = null;
  var storageCorrupted = false;

  function getActiveAccount() {
    for (var i = 0; i < ACCOUNTS.length; i++) {
      if (ACCOUNTS[i].id === activeAccountId) return ACCOUNTS[i];
    }
    return ACCOUNTS[0];
  }

  function getStorageKeyForOrg(orgId) {
    return STORAGE_PREFIX + (orgId || 'org_byky_001');
  }

  function load() {
    try {
      var savedAcct = window.localStorage.getItem(ACTIVE_ACCOUNT_KEY);
      if (savedAcct && ACCOUNTS.some(function (a) { return a.id === savedAcct; })) {
        activeAccountId = savedAcct;
      }
    } catch (e) { /* ignore */ }

    var acct = getActiveAccount();
    var key = getStorageKeyForOrg(acct.orgId);
    storageCorrupted = false;

    try {
      var raw = window.localStorage.getItem(key);
      if (raw !== null) {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.projectTemplates)) {
          throw new Error('存储数据结构损坏');
        }
        var defaults = createInitialState(acct.orgId);
        state = hydrateIncrementalSchema(Object.assign({}, defaults, parsed), defaults);
        return { ok: true, state: state, migrated: false };
      }

      // 若无 V2 数据但存在旧 V1 存储，执行无损兼容迁移（不删除旧键）
      var rawLegacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawLegacy !== null) {
        var parsedLegacy = JSON.parse(rawLegacy);
        var defForMig = createInitialState(acct.orgId);
        state = hydrateIncrementalSchema(migrateFromLegacyV1(parsedLegacy), defForMig);
        save();
        return { ok: true, state: state, migrated: true };
      }
    } catch (err) {
      // 损坏时不覆盖原存储，只加载内存安全副本并上报错误
      storageCorrupted = true;
      state = createInitialState(acct.orgId);
      return { ok: false, state: state, error: '本地存储数据异常，已采用只读初始视图，未覆盖原存储' };
    }

    state = createInitialState(acct.orgId);
    save();
    return { ok: true, state: state, migrated: false };
  }

  function save() {
    if (!state) return { ok: false, error: '状态未初始化' };
    if (storageCorrupted) {
      return { ok: false, error: '本地存储异常，请先处理异常后再保存' };
    }
    // 持久化安全守卫：绝不落盘明文密码或完整企微 Webhook 密钥
    (state.doctors || []).forEach(function (d) {
      if (d && 'password' in d) delete d.password;
      if (d && 'initialPassword' in d) delete d.initialPassword;
      if (d && 'rawPassword' in d) delete d.rawPassword;
    });
    if (state.orgProfile && 'password' in state.orgProfile) delete state.orgProfile.password;
    if (state.notify && Array.isArray(state.notify.wecomWebhooks)) {
      state.notify.wecomWebhooks.forEach(function (w) {
        if (w && 'webhook' in w) delete w.webhook;
        if (w && 'rawWebhook' in w) delete w.rawWebhook;
      });
    }
    var acct = getActiveAccount();
    var key = getStorageKeyForOrg(acct.orgId);
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: '保存失败，本地存储空间不足或不可写' };
    }
  }

  function switchAccount(accountId) {
    var found = ACCOUNTS.filter(function (a) { return a.id === accountId; })[0];
    if (!found) return false;
    activeAccountId = found.id;
    try {
      window.localStorage.setItem(ACTIVE_ACCOUNT_KEY, activeAccountId);
    } catch (e) { /* ignore */ }
    load();
    return true;
  }

  function getState() {
    if (!state) load();
    return state;
  }

  // 严格递增不复用 ID（即使记录被删除也不复用旧 ID）
  function allocId(counterKey) {
    var st = getState();
    if (!st.nextIds) syncNextIdCounters(st);
    var id = st.nextIds[counterKey] || 1000;
    st.nextIds[counterKey] = id + 1;
    return id;
  }

  function getAuthorizedStoreIds() {
    return getActiveAccount().allowedStoreIds.slice();
  }

  function getAuthorizedStores() {
    var allowed = getAuthorizedStoreIds();
    return getState().stores.filter(function (s) { return allowed.indexOf(s.id) > -1; });
  }

  function isStoreAuthorized(storeId) {
    return getAuthorizedStoreIds().indexOf(Number(storeId)) > -1;
  }

  function getStore(storeId) {
    return getState().stores.filter(function (x) { return x.id === Number(storeId); })[0] || null;
  }

  function getStoreName(storeId) {
    var s = getStore(storeId);
    return s ? s.name : '未知门店';
  }

  function getStoreNames(storeIds) {
    if (!storeIds || !storeIds.length) return '-';
    return storeIds.map(getStoreName).join('、');
  }

  function getProject(projectId) {
    return getState().projectTemplates.filter(function (p) { return p.id === Number(projectId); })[0] || null;
  }

  function getDoctor(docId) {
    return getState().doctors.filter(function (d) { return d.id === Number(docId); })[0] || null;
  }

  function getProjectCategoryLabel(proj) {
    if (!proj) return '-';
    if (proj.platformCategoryId) {
      var pc = getPlatformCategory(proj.platformCategoryId);
      if (pc) return pc.name;
    }
    if (proj.legacyCategoryName) return proj.legacyCategoryName;
    return '未归类';
  }

  // 根据所选门店资质交集判断某个平台分类是否可选
  function isCategoryAllowedForStores(catId, storeIds) {
    var cat = getPlatformCategory(catId);
    if (!cat || cat.status !== 1) return false;
    if (cat.qualification !== 'medical') return true;
    if (!storeIds || !storeIds.length) return false;
    // 医疗限定分类要求所选门店全部具备医疗资质
    return storeIds.every(function (sid) {
      var store = getStore(sid);
      return store && store.qualification === 'medical';
    });
  }

  function getUnreadCount() {
    var st = getState();
    var acctId = getActiveAccount().id;
    var allowedStores = getAuthorizedStoreIds();
    return (st.notify.manualNotices || []).filter(function (n) {
      var inScope = allowedStores.indexOf(Number(n.storeId)) > -1;
      var isRecipient = Array.isArray(n.recipientAccountIds) && n.recipientAccountIds.indexOf(acctId) > -1;
      var isRead = Array.isArray(n.readBy) && n.readBy.indexOf(acctId) > -1;
      return inScope && isRecipient && !isRead;
    }).length;
  }

  function canEdit() {
    var acct = getActiveAccount();
    return acct.canEdit !== false;
  }

  function canAuditTech() {
    var acct = getActiveAccount();
    return Boolean(acct.canEdit !== false && acct.canAuditTech === true);
  }

  function getDirectionCatalog() {
    return window.BYKYDirectionCatalog || { tree: [], aliasToCanonicalId: {} };
  }

  function getTechniqueCatalog() {
    return window.BYKYTechniqueCatalog || { groups: [], selection: { quickPickIds: [] } };
  }

  function getDepartment(deptId) {
    return (getState().departments || []).filter(function (d) { return d.id === Number(deptId); })[0] || null;
  }

  function getStoreDepartments(storeId, opts) {
    var o = opts || {};
    var sid = Number(storeId);
    return (getState().departments || []).filter(function (d) {
      if (sid && d.storeId !== sid) return false;
      if (o.type && d.type !== o.type) return false;
      if (o.activeOnly && d.status !== 1) return false;
      return true;
    }).sort(function (a, b) {
      return (a.sort || 0) - (b.sort || 0) || a.id - b.id;
    });
  }

  function getDepartmentDoctorCount(deptId, activeOnly) {
    var id = Number(deptId);
    var seenPeople = {};
    var count = 0;
    (getState().doctors || []).forEach(function (doc) {
      if (activeOnly !== false && (doc.status !== 1 || doc.active === false)) return;
      var inPrimary = Number(doc.departmentId) === id;
      var inExtra = Array.isArray(doc.extraDepartmentIds) && doc.extraDepartmentIds.indexOf(id) > -1;
      if (!inPrimary && !inExtra) return;
      var pk = String(doc.personId || ('doc_' + doc.id));
      if (!seenPeople[pk]) {
        seenPeople[pk] = true;
        count += 1;
      }
    });
    return count;
  }

  function getDepartmentChildCount(deptId) {
    var id = Number(deptId);
    return (getState().departments || []).filter(function (d) { return Number(d.parentId) === id; }).length;
  }

  function getStoreTechProfile(storeId) {
    var st = getState();
    if (!st.storeTechProfiles) st.storeTechProfiles = {};
    var k = String(storeId);
    if (!st.storeTechProfiles[k]) {
      var store = getStore(storeId);
      st.storeTechProfiles[k] = {
        storeId: Number(storeId),
        techMode: store && store.qualification === 'non_medical' ? 'none_needed' : 'unset',
        items: [],
        updatedAt: nowStr()
      };
    }
    return st.storeTechProfiles[k];
  }

  function getStoreEffectiveTechniques(storeId) {
    var store = getStore(storeId);
    if (!store || store.qualification !== 'medical') return [];
    var prof = getStoreTechProfile(storeId);
    if (!window.BYKYDirectionEngine) return [];
    return window.BYKYDirectionEngine.resolveEffectiveTechniques(prof.items || [], getTechniqueCatalog());
  }

  function getStoreServiceProfile(storeId) {
    var st = getState();
    if (!st.storeServiceProfiles) st.storeServiceProfiles = {};
    var k = String(storeId);
    if (!st.storeServiceProfiles[k]) {
      st.storeServiceProfiles[k] = {
        storeId: Number(storeId),
        services: [],
        customVerifiedServices: [],
        updatedAt: nowStr()
      };
    }
    return st.storeServiceProfiles[k];
  }

  function getStoreEffectiveServices(storeId) {
    var prof = getStoreServiceProfile(storeId);
    var out = [];
    (prof.services || []).forEach(function (s) {
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    (prof.customVerifiedServices || []).forEach(function (s) {
      if (s && out.indexOf(s) === -1) out.push(s);
    });
    return out;
  }

  function getStoreInsuranceProfile(storeId) {
    var st = getState();
    if (!st.storeInsuranceProfiles) st.storeInsuranceProfiles = {};
    var k = String(storeId);
    if (!st.storeInsuranceProfiles[k]) {
      st.storeInsuranceProfiles[k] = {
        storeId: Number(storeId),
        insured: false,
        verified: false,
        verificationStatus: 'unverified',
        source: '',
        storeCode: '',
        verifiedAddress: '',
        verifiedAt: '',
        expireAt: '',
        detailServices: []
      };
    }
    return st.storeInsuranceProfiles[k];
  }

  function isStoreInsuranceEffective(storeId) {
    var store = getStore(storeId);
    var ins = getStoreInsuranceProfile(storeId);
    if (!store || !ins) return false;
    if (!ins.insured || !ins.verified || ins.verificationStatus !== 'verified') return false;
    if (!ins.source || !ins.storeCode) return false;
    var today = getBeijingToday();
    if (ins.expireAt && ins.expireAt < today) return false;
    if (ins.verifiedAddress && store.address && ins.verifiedAddress.trim() !== store.address.trim()) return false;
    return true;
  }

  function isSlotOnWeekend(dateIso) {
    var wk = weekdayOfIso(dateIso);
    return wk === 0 || wk === 6;
  }

  // 生成门店下全部有效医生的接诊方向聚合输入行（供 BYKYDirectionEngine 与验收适配器共用）
  function getStoreEffectiveDirectionRows(storeId) {
    var st = getState();
    var sid = Number(storeId);
    var store = getStore(sid);
    if (!store || store.qualification !== 'medical') return [];
    var today = getBeijingToday();
    var deptsById = {};
    (st.departments || []).forEach(function (dp) { deptsById[dp.id] = dp; });

    var rows = [];
    (st.doctors || []).forEach(function (doc) {
      if (Number(doc.storeId) !== sid) return;
      var deptIds = [];
      if (doc.departmentId) deptIds.push(Number(doc.departmentId));
      (doc.extraDepartmentIds || []).forEach(function (eid) {
        if (deptIds.indexOf(Number(eid)) === -1) deptIds.push(Number(eid));
      });
      if (!deptIds.length) deptIds.push(0);

      var slots = Array.isArray(doc.scheduleSlots) ? doc.scheduleSlots : [];
      var canToday = slots.some(function (sl) {
        return sl && sl.status !== 0 && sl.date === today && Number(sl.remaining) > 0;
      });
      var canWeekend = slots.some(function (sl) {
        return sl && sl.status !== 0 && sl.date >= today && isSlotOnWeekend(sl.date) && Number(sl.remaining) > 0;
      });

      var dirIds = Array.isArray(doc.directionIds) ? doc.directionIds : [];
      deptIds.forEach(function (did) {
        var dp = deptsById[did];
        var deptValid = Boolean(dp && dp.storeId === sid && dp.type === 'clinical' && dp.status === 1);
        var relEffective = Boolean(
          doc.status === 1 &&
          doc.active !== false &&
          deptValid &&
          doc.directionStatus === 'approved'
        );
        dirIds.forEach(function (l2Id) {
          rows.push({
            orgId: st.orgId,
            storeId: sid,
            personId: String(doc.personId || ('per_' + doc.id)),
            doctorId: doc.id,
            departmentId: did,
            l2Id: l2Id,
            effective: relEffective,
            canBookToday: relEffective && canToday,
            canBookWeekend: relEffective && canWeekend
          });
        });
      });
    });
    return rows;
  }

  function getStoreAggregatedDirections(storeId, query) {
    var st = getState();
    var sid = Number(storeId);
    var cat = getDirectionCatalog();
    if (!window.BYKYDirectionEngine) {
      return { groups: [], matchedPersonIds: [], matchedRows: [], coverageDenominator: 0 };
    }
    var rows = getStoreEffectiveDirectionRows(sid);
    var activeStorePeople = {};
    var deptsById = {};
    (st.departments || []).forEach(function (dp) { deptsById[dp.id] = dp; });
    (st.doctors || []).forEach(function (doc) {
      if (Number(doc.storeId) !== sid || doc.status !== 1 || doc.active === false) return;
      var dp = deptsById[doc.departmentId];
      if (!dp || dp.storeId !== sid || dp.type !== 'clinical' || dp.status !== 1) return;
      activeStorePeople[String(doc.personId || ('per_' + doc.id))] = true;
    });

    return window.BYKYDirectionEngine.aggregateStoreDirectionsDetailed({
      orgId: st.orgId,
      storeId: sid,
      tree: cat.tree || [],
      rows: rows,
      query: query || {},
      totalEffectiveStoreDoctors: Object.keys(activeStorePeople).length
    });
  }

  // 导出双端同源校验快照（脱敏，不含账号密码与敏感密钥）
  function exportPublicSyncSnapshot() {
    var st = getState();
    var allowedIds = getAuthorizedStoreIds();
    var storesOut = (st.stores || []).filter(function (s) {
      return allowedIds.indexOf(s.id) > -1;
    }).map(function (s) {
      var agg = getStoreAggregatedDirections(s.id);
      var effTechs = getStoreEffectiveTechniques(s.id);
      var effSvcs = getStoreEffectiveServices(s.id);
      var insProf = getStoreInsuranceProfile(s.id);
      var insEff = isStoreInsuranceEffective(s.id);
      var prof = getStoreTechProfile(s.id);
      return {
        orgId: st.orgId,
        storeId: s.id,
        name: s.name,
        qualification: s.qualification,
        address: s.address,
        phone: s.phone,
        envImages: (st.orgProfile && Array.isArray(st.orgProfile.envImages) ? st.orgProfile.envImages.filter(function (im) { return im && isSafeImageSrc(im.url); }) : []),
        featureServices: effSvcs,
        insurance: Object.assign({}, insProf, { effective: insEff }),
        techMode: prof.techMode,
        effectiveTechniques: effTechs,
        directionGroups: agg.groups,
        doctors: (st.doctors || []).filter(function (d) {
          return Number(d.storeId) === s.id && d.status === 1 && d.active !== false;
        }).map(function (d) {
          var dp = getDepartment(d.departmentId);
          return {
            doctorId: d.id,
            personId: d.personId,
            name: d.name,
            title: d.title,
            departmentId: d.departmentId,
            departmentName: dp ? dp.name : d.dept,
            departmentActive: Boolean(dp && dp.status === 1 && dp.type === 'clinical'),
            yearsOfExperience: d.yearsOfExperience || 0,
            showExperience: d.showExperience === 1 ? 1 : 0,
            reviewEnabled: d.reviewEnabled === 0 ? 0 : 1,
            directionIds: d.directionStatus === 'approved' ? (d.directionIds || []).slice() : [],
            scheduleSlots: (d.scheduleSlots || []).slice()
          };
        })
      };
    });
    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowStr(),
      orgId: st.orgId,
      orgName: (st.orgProfile && st.orgProfile.name) || st.currentOrg,
      directionCatalogVersion: getDirectionCatalog().version || '',
      techniqueCatalogVersion: getTechniqueCatalog().version || '',
      stores: storesOut
    };
  }

  // 构建当前机构独立小程序预览使用的真实数据（或隔离测试夹具）
  function getMiniappPreviewData(overridePresetId) {
    // 仅在自动化测试或显式查询参数 ?__testProfile= 时读取隔离夹具，正式页面严禁展示切换控件
    var fixtureKey = '';
    if (typeof window.__BYKY_TEST_PROFILE__ === 'string' && window.__BYKY_TEST_PROFILE__) {
      fixtureKey = window.__BYKY_TEST_PROFILE__;
    } else {
      try {
        var sp = new URLSearchParams(window.location.search || '');
        fixtureKey = sp.get('__testProfile') || '';
      } catch (e) { /* ignore */ }
    }
    if (fixtureKey && TEST_CLINIC_FIXTURES[fixtureKey]) {
      var fx = TEST_CLINIC_FIXTURES[fixtureKey];
      var fxBanners = fx.bannerImage ? [{ id: 'fx_0', url: fx.bannerImage, label: fx.shortName, isDefault: true }] : [];
      return Object.assign({}, fx, { banners: fxBanners });
    }

    var st = getState();
    var meta = st.orgMiniappMeta || {};
    var orgProf = st.orgProfile || {};
    var activePresetId = overridePresetId || (st.theme && st.theme.draft && st.theme.draft.presetId) || 'hong';
    var allowedStores = getAuthorizedStores();
    var allowedIds = allowedStores.map(function (s) { return s.id; });
    var activeDoctors = (st.doctors || []).filter(function (d) {
      return d.status !== 0 && d.active !== false && allowedIds.indexOf(Number(d.storeId)) > -1;
    }).map(function (d) {
      var ageText = window.ClinicPublicRules
        ? window.ClinicPublicRules.ageLabel(d.yearsOfExperience, d.showExperience === 1)
        : '';
      return Object.assign({}, d, { ageLabel: ageText });
    });
    var activeDepts = (st.departments || []).filter(function (dp) {
      return dp.status === 1 && dp.type === 'clinical' && dp.showHome !== 0 && allowedIds.indexOf(Number(dp.storeId)) > -1;
    }).map(function (dp) {
      return { name: dp.name, image: dp.icon || '', iconId: dp.iconId || '' };
    });
    var displayDepts = activeDepts.length ? activeDepts : (meta.depts || []);
    var activeProjects = (st.projectTemplates || []).filter(function (p) {
      return p.status === 1 && (p.storeIds || []).some(function (sid) { return allowedIds.indexOf(Number(sid)) > -1; });
    }).map(function (p) {
      return {
        id: p.id,
        name: p.name,
        price: p.price !== null && p.price !== undefined ? Number(p.price).toFixed(2) : null,
        duration: p.duration,
        thumb: isSafeImageSrc(p.coverImage) ? p.coverImage : window.AppIcons.sceneThumbs.tuina
      };
    });

    var customBanners = (orgProf.carouselImages || []).filter(function (im) {
      return im && isSafeImageSrc(im.url);
    }).map(function (im) {
      return { id: im.id, url: im.url, label: im.label || '机构轮播图', isDefault: false };
    });
    var effectiveBanners = customBanners.length
      ? customBanners
      : [{ id: 'theme_default_' + activePresetId, url: getThemeDefaultBanner(activePresetId), label: '主题默认横幅', isDefault: true }];

    var realEnvImages = (orgProf.envImages || []).filter(function (im) {
      return im && isSafeImageSrc(im.url || im.img);
    }).map(function (im) {
      return { id: im.id || '', label: im.label || '机构实景', img: im.url || im.img, isReal: true };
    });

    return {
      id: st.orgId,
      shortName: orgProf.name || meta.shortName || st.currentOrg,
      bannerImage: effectiveBanners[0] ? effectiveBanners[0].url : '',
      banners: effectiveBanners,
      usingDefaultBanner: !customBanners.length,
      notice: meta.notice || '',
      phone: orgProf.phone || meta.phone || '',
      address: [orgProf.province, orgProf.city, orgProf.district, orgProf.streetAddress].filter(Boolean).join(''),
      hasAddress: Boolean(orgProf.streetAddress || (typeof orgProf.lng === 'number' && typeof orgProf.lat === 'number')),
      hasBanner: effectiveBanners.length > 0,
      hasNotice: Boolean(meta.notice),
      hasDoctors: activeDoctors.length > 0,
      hasProjects: activeProjects.length > 0,
      hasCard: Boolean(meta.hasCard),
      hasPhone: Boolean(orgProf.phone || meta.phone),
      hasEnv: true, // 后台始终可展示机构环境模块（无实景图时展示缺图插画与上传入口；居民端仅展示 realEnvImages）
      hasRealEnv: realEnvImages.length > 0,
      hasDepts: Boolean(activeDoctors.length > 0 && displayDepts.length),
      hasArticles: Boolean(meta.articles && meta.articles.length),
      hasMultiStores: allowedStores.length > 1,
      doctors: activeDoctors,
      projects: activeProjects,
      depts: activeDoctors.length > 0 ? displayDepts : [],
      articles: meta.articles || [],
      stores: allowedStores.map(function (s) { return s.name; }),
      envImages: realEnvImages
    };
  }

  return {
    PLATFORM_PROJECT_CATEGORIES: PLATFORM_PROJECT_CATEGORIES,
    LEGACY_CATEGORY_MAP: LEGACY_CATEGORY_MAP,
    ACCOUNTS: ACCOUNTS,
    THEME_PRESETS: THEME_PRESETS,
    ALL_MINIAPP_MODULES: ALL_MINIAPP_MODULES,
    getBeijingNowParts: getBeijingNowParts,
    getBeijingToday: getBeijingToday,
    addDaysIso: addDaysIso,
    weekdayOfIso: weekdayOfIso,
    nowStr: nowStr,
    getPresetById: getPresetById,
    matchPresetByColor: matchPresetByColor,
    normalizeThemeConfig: normalizeThemeConfig,
    migrateThemeConfigToFourColor: normalizeThemeConfig,
    buildDefaultNavGroupConfig: buildDefaultNavGroupConfig,
    buildDefaultQuickMenuItems: buildDefaultQuickMenuItems,
    getThemeDefaultBanner: getThemeDefaultBanner,
    getPlatformCategory: getPlatformCategory,
    buildDefaultThemeConfig: buildDefaultThemeConfig,
    isSafeImageSrc: isSafeImageSrc,
    load: load,
    save: save,
    switchAccount: switchAccount,
    getActiveAccount: getActiveAccount,
    canEdit: canEdit,
    canAuditTech: canAuditTech,
    getState: getState,
    allocId: allocId,
    getAuthorizedStoreIds: getAuthorizedStoreIds,
    getAuthorizedStores: getAuthorizedStores,
    isStoreAuthorized: isStoreAuthorized,
    getStore: getStore,
    getStoreName: getStoreName,
    getStoreNames: getStoreNames,
    getProject: getProject,
    getDoctor: getDoctor,
    getDepartment: getDepartment,
    getStoreDepartments: getStoreDepartments,
    getDepartmentDoctorCount: getDepartmentDoctorCount,
    getDepartmentChildCount: getDepartmentChildCount,
    getStoreTechProfile: getStoreTechProfile,
    getStoreEffectiveTechniques: getStoreEffectiveTechniques,
    getStoreServiceProfile: getStoreServiceProfile,
    getStoreEffectiveServices: getStoreEffectiveServices,
    getStoreInsuranceProfile: getStoreInsuranceProfile,
    isStoreInsuranceEffective: isStoreInsuranceEffective,
    getStoreEffectiveDirectionRows: getStoreEffectiveDirectionRows,
    getStoreAggregatedDirections: getStoreAggregatedDirections,
    getDirectionCatalog: getDirectionCatalog,
    getTechniqueCatalog: getTechniqueCatalog,
    exportPublicSyncSnapshot: exportPublicSyncSnapshot,
    getProjectCategoryLabel: getProjectCategoryLabel,
    isCategoryAllowedForStores: isCategoryAllowedForStores,
    getUnreadCount: getUnreadCount,
    getMiniappPreviewData: getMiniappPreviewData,
    isStorageCorrupted: function () { return storageCorrupted; }
  };
})();
