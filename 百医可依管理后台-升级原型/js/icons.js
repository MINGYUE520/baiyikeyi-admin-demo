/* =========================================================
   内联 SVG 图标库与离线演示插图（无外网 CDN / 无 fetch）
   保留全部后台壳体图标 + 新增小程序五色专项真实医疗图标与本地样图
   ========================================================= */
window.AppIcons = (function () {
  var svgs = {
    hamburger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    megaphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 12l5-5"/><circle cx="12" cy="12" r="2"/></svg>',
    manage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><circle cx="7" cy="7" r="1"/><circle cx="7" cy="17" r="1"/></svg>',
    org: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="12" rx="2"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="16" x2="12" y2="20"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
    dept: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    project: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
    order: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 2h12"/><path d="M6 22h12"/><path d="M7 2v5l5 5-5 5v5"/><path d="M17 2v5l-5 5 5 5v5"/></svg>',
    article: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="18" x2="18" y2="18"/></svg>',
    palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 0 0 0 20c1.5 0 2.5-1 2.5-2.2 0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.1.9-2 2-2h2.2A4.5 4.5 0 0 0 22 10.3C22 5.7 17.5 2 12 2z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>',
    sms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
    avatar: '<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="18" fill="url(#gAv)"/><path d="M11 21c2-4 5-6 7-6s5 2 7 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="13" r="3.5" fill="#fff"/><defs><linearGradient id="gAv" x1="0" y1="0" x2="36" y2="36"><stop stop-color="#F5C065"/><stop offset="1" stop-color="#3B6EF6"/></linearGradient></defs></svg>'
  };

  function svgDataUri(svgStr) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  }

  function makeSvgPhoto(kind) {
    var configs = {
      herbs: {
        bg1: '#EDF4F2', bg2: '#D7E7E2',
        body: '<rect x="120" y="96" width="110" height="142" rx="14" fill="#FFFFFF" stroke="#9BB9B0" stroke-width="3"/><rect x="250" y="112" width="110" height="126" rx="14" fill="#FFFFFF" stroke="#9BB9B0" stroke-width="3"/><path d="M175 130c12 14 18 26 18 38a18 18 0 0 1-36 0c0-12 6-24 18-38z" fill="#4E8B7A" opacity="0.72"/><rect x="278" y="148" width="54" height="10" rx="5" fill="#9BB9B0"/><rect x="278" y="170" width="38" height="10" rx="5" fill="#C4D8D2"/>'
      },
      clinicEnv: {
        bg1: '#EEF3F8', bg2: '#DCE6F1',
        body: '<rect x="76" y="72" width="328" height="176" rx="14" fill="#FFFFFF" stroke="#B7C8DC" stroke-width="3"/><rect x="110" y="106" width="116" height="72" rx="8" fill="#E3EDF7"/><rect x="252" y="106" width="116" height="72" rx="8" fill="#EDF3F9"/><line x1="110" y1="210" x2="368" y2="210" stroke="#9BB4CE" stroke-width="8" stroke-linecap="round"/>'
      },
      moxa: {
        bg1: '#F7F0E8', bg2: '#EBDCC9',
        body: '<circle cx="240" cy="148" r="76" fill="#FFFFFF" opacity="0.65"/><path d="M240 86c16 22 26 36 26 52a26 26 0 0 1-52 0c0-16 10-30 26-52z" fill="#C97E49" opacity="0.82"/><rect x="176" y="196" width="128" height="22" rx="11" fill="#8E6240"/>'
      },
      waiting: {
        bg1: '#F1F3F6', bg2: '#E1E6EC',
        body: '<rect x="86" y="128" width="90" height="74" rx="10" fill="#FFFFFF" stroke="#B6C0CC" stroke-width="3"/><rect x="195" y="128" width="90" height="74" rx="10" fill="#FFFFFF" stroke="#B6C0CC" stroke-width="3"/><rect x="304" y="128" width="90" height="74" rx="10" fill="#FFFFFF" stroke="#B6C0CC" stroke-width="3"/><line x1="70" y1="224" x2="410" y2="224" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>'
      }
    };
    var c = configs[kind] || configs.clinicEnv;
    return svgDataUri('<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">'
      + '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + c.bg1 + '"/><stop offset="100%" stop-color="' + c.bg2 + '"/></linearGradient></defs>'
      + '<rect width="480" height="320" rx="14" fill="url(#g)"/>'
      + c.body
      + '</svg>');
  }

  var samplePhotos = {
    herbs: makeSvgPhoto('herbs'),
    clinicEnv: makeSvgPhoto('clinicEnv'),
    moxa: makeSvgPhoto('moxa'),
    waiting: makeSvgPhoto('waiting')
  };

  // =========================================================================
  // 五色主题官方默认轮播图 + 养生理疗通用横幅（16:9 原图，不拉伸、不裁字、不叠重复标题）
  // =========================================================================
  function getQingDefaultBanner() {
    if (window.BrandStudio && typeof window.BrandStudio.generateThemeDefaultBanner === 'function') {
      try { return window.BrandStudio.generateThemeDefaultBanner('qing'); } catch (e) { /* fallback */ }
    }
    return './assets/banners/lan.webp';
  }

  var themeDefaultBanners = {
    hong: './assets/banners/hong.webp',
    lv: './assets/banners/lv.webp',
    lan: './assets/banners/lan.webp',
    huang: './assets/banners/huang.webp',
    get qing() { return getQingDefaultBanner(); },
    liliao: './assets/banners/liliao.webp'
  };

  var bannerTemplateLibrary = [
    { id: 'tpl_hong', themeId: 'hong', label: '朱砂红默认横幅', desc: '国医馆温润朱红主视觉', url: './assets/banners/hong.webp' },
    { id: 'tpl_lv', themeId: 'lv', label: '松柏绿默认横幅', desc: '清透松绿医疗挂号视觉', url: './assets/banners/lv.webp' },
    { id: 'tpl_lan', themeId: 'lan', label: '琉璃蓝默认横幅', desc: '清亮琉璃蓝智慧门诊视觉', url: './assets/banners/lan.webp' },
    { id: 'tpl_huang', themeId: 'huang', label: '琥珀黄默认横幅', desc: '暖琥珀雅致国医诊疗视觉', url: './assets/banners/huang.webp' },
    { id: 'tpl_qing', themeId: 'qing', label: '青玉案默认横幅', desc: '偏蓝玉青与青瓷山水视觉', get url() { return getQingDefaultBanner(); } },
    { id: 'tpl_liliao', themeId: '', label: '养生理疗通用横幅', desc: '适用于推拿艾灸与理疗调理门店', url: './assets/banners/liliao.webp' }
  ];

  var clinicBanners = {
    full_tcm: themeDefaultBanners.hong,
    small_clinic: themeDefaultBanners.huang,
    massage_studio: themeDefaultBanners.liliao
  };

  // =========================================================================
  // 医生原创插画默认头像（男医生 / 女医生 / 中性默认，圆形小图清晰自然，不受主题换色影响）
  // =========================================================================
  function makeDoctorPortrait(opts) {
    var bg1 = opts.bg1 || '#EDF2F7';
    var bg2 = opts.bg2 || '#DDE6F0';
    var skin = opts.skin || '#F4CBB0';
    var cheek = opts.cheek || '#EBA692';
    var hair = opts.hair || '#2D3440';
    var innerShirt = opts.innerShirt || '#3D6285';
    var steth = opts.steth || '#4B5E73';
    var glasses = opts.glasses ? (
      '<rect x="43" y="45" width="14" height="9.5" rx="3.5" fill="rgba(255,255,255,0.22)" stroke="#3F4D5E" stroke-width="1.7"/>'
      + '<rect x="63" y="45" width="14" height="9.5" rx="3.5" fill="rgba(255,255,255,0.22)" stroke="#3F4D5E" stroke-width="1.7"/>'
      + '<line x1="57" y1="49.5" x2="63" y2="49.5" stroke="#3F4D5E" stroke-width="1.7"/>'
    ) : '';
    var hairBack = opts.female
      ? '<path d="M35 46c-2 13-1 26 5 33h40c6-7 7-20 5-33-2-17-12-27-25-27s-23 10-25 27z" fill="' + hair + '"/>'
      : '';
    var hairTop = opts.female
      ? '<path d="M37 48c1-17 10-26 23-26s22 9 23 26c-4-9-11-15-21-15-9 0-18 4-25 15z" fill="' + hair + '"/>'
        + '<path d="M40 38c6 3 15 2 22-4" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M38 45c1-17 10-26 22-26s21 9 22 26c-5-9-11-13-22-13s-17 4-22 13z" fill="' + hair + '"/>'
        + '<path d="M42 30c7-4 15-4 22-1" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2" stroke-linecap="round"/>';
    var brows = opts.female
      ? '<path d="M46 42.5c2.5-1.6 6-1.6 8.5-.4M65.5 42.1c2.5-1.2 6-1.2 8.5.4" fill="none" stroke="' + hair + '" stroke-width="1.5" stroke-linecap="round"/>'
      : '<path d="M45.5 42c3-1.4 6.5-1.4 9.5-.2M65 41.8c3-1.2 6.5-1.2 9.5.2" fill="none" stroke="' + hair + '" stroke-width="2" stroke-linecap="round"/>';

    return svgDataUri('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">'
      + '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/></linearGradient></defs>'
      + '<rect width="120" height="120" fill="url(#bg)"/>'
      + hairBack
      + '<rect x="52.5" y="70" width="15" height="15" rx="6" fill="' + skin + '"/>'
      + '<circle cx="38.5" cy="52" r="4.2" fill="' + skin + '"/><circle cx="81.5" cy="52" r="4.2" fill="' + skin + '"/>'
      + '<ellipse cx="60" cy="51" rx="20.5" ry="23.5" fill="' + skin + '"/>'
      + hairTop
      + brows
      + '<circle cx="51" cy="49.5" r="2.2" fill="#232B36"/><circle cx="69" cy="49.5" r="2.2" fill="#232B36"/>'
      + '<circle cx="51.7" cy="48.8" r="0.7" fill="#FFFFFF"/><circle cx="69.7" cy="48.8" r="0.7" fill="#FFFFFF"/>'
      + '<ellipse cx="45" cy="56" rx="3.4" ry="1.8" fill="' + cheek + '" opacity="0.34"/>'
      + '<ellipse cx="75" cy="56" rx="3.4" ry="1.8" fill="' + cheek + '" opacity="0.34"/>'
      + glasses
      + '<path d="M53.5 61.5c3.8 3.2 9.2 3.2 13 0" fill="none" stroke="#B6765E" stroke-width="1.9" stroke-linecap="round"/>'
      + '<path d="M18 120l7-26c4.5-10.5 16-15.5 35-15.5s30.5 5 35 15.5l7 26z" fill="#FFFFFF" stroke="#CFD9E4" stroke-width="1.5"/>'
      + '<polygon points="48,79 60,108 72,79" fill="' + innerShirt + '"/>'
      + '<path d="M48 79l12 29-18-6 2-20zM72 79l-12 29 18-6-2-20z" fill="#F6F9FC" stroke="#DCE4EE" stroke-width="1"/>'
      + '<path d="M46 82c0 12 4 21 14 21s14-9 14-21" fill="none" stroke="' + steth + '" stroke-width="2.3" stroke-linecap="round"/>'
      + '<circle cx="74" cy="96" r="3.6" fill="#FFFFFF" stroke="' + steth + '" stroke-width="2"/>'
      + '</svg>');
  }

  var maleDefaultAvatar = makeDoctorPortrait({ bg1: '#EDF3FA', bg2: '#DCE7F4', skin: '#F2C9AE', hair: '#2D3642', innerShirt: '#3A5E82', steth: '#495E75', glasses: false, female: false });
  var femaleDefaultAvatar = makeDoctorPortrait({ bg1: '#F7F1F3', bg2: '#EAE2E6', skin: '#F6D3BE', hair: '#3B2B25', innerShirt: '#5B7C88', steth: '#56697B', glasses: false, female: true });
  var neutralDefaultAvatar = svgDataUri('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">'
    + '<defs><linearGradient id="nbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F1F5F9"/><stop offset="100%" stop-color="#E2E8F0"/></linearGradient></defs>'
    + '<rect width="120" height="120" fill="url(#nbg)"/>'
    + '<circle cx="60" cy="44" r="18" fill="#9EB0C3"/>'
    + '<path d="M23 114c3.5-22 16.5-33 37-33s33.5 11 37 33z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>'
    + '<polygon points="49,81 60,104 71,81" fill="#9EB0C3" opacity="0.55"/>'
    + '<path d="M46 84c0 10 4 17 14 17s14-7 14-17" fill="none" stroke="#7B90A6" stroke-width="2.2" stroke-linecap="round"/>'
    + '<circle cx="74" cy="96" r="3.2" fill="#FFFFFF" stroke="#7B90A6" stroke-width="1.8"/>'
    + '</svg>');

  var doctorAvatars = {
    male: maleDefaultAvatar,
    female: femaleDefaultAvatar,
    neutral: neutralDefaultAvatar,
    placeholder: neutralDefaultAvatar,
    doc1: makeDoctorPortrait({ bg1: '#EEF3F9', bg2: '#DCE6F2', skin: '#F0C8AE', hair: '#454F5B', innerShirt: '#3E5B7C', glasses: false, female: false }),
    doc2: makeDoctorPortrait({ bg1: '#F7F2EE', bg2: '#ECE3DA', skin: '#F5D2BC', hair: '#4A3127', innerShirt: '#6D6875', glasses: false, female: true }),
    doc3: makeDoctorPortrait({ bg1: '#EDF6F5', bg2: '#D9ECEA', skin: '#ECC4A7', hair: '#2E343F', innerShirt: '#2F6A63', glasses: true, female: false }),
    doc4: makeDoctorPortrait({ bg1: '#F8F1F0', bg2: '#ECE0DE', skin: '#F5D4BD', hair: '#3B2C26', innerShirt: '#8D5B54', glasses: false, female: true })
  };

  // 后台机构环境空图精致建筑插画（仅用于后台缺图提示，绝不作为居民端机构实景图展示）
  function makeEnvEmptyIllustration(kind, themeId) {
    var tp = window.MedicalIconLibrary ? window.MedicalIconLibrary.getThemeTokens(themeId) : { primary: '#B14B39', deep: '#7E2A20', tileBg: '#FDF3F1', tileBorder: '#F3D8D3' };
    var p = tp.primary;
    var d = tp.deep;
    var bg = tp.tileBg;
    var bd = tp.tileBorder;
    if (kind === 'room') {
      return svgDataUri('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">'
        + '<rect width="320" height="180" fill="' + bg + '"/>'
        + '<rect x="18" y="18" width="124" height="86" rx="8" fill="#FFFFFF" stroke="' + bd + '" stroke-width="2"/>'
        + '<line x1="59" y1="18" x2="59" y2="104" stroke="' + bd + '" stroke-width="1.5"/>'
        + '<line x1="101" y1="18" x2="101" y2="104" stroke="' + bd + '" stroke-width="1.5"/>'
        + '<circle cx="256" cy="52" r="24" fill="#FFFFFF" stroke="' + bd + '" stroke-width="2"/>'
        + '<path d="M244 58c4-11 14-17 24-18-3 11-11 17-24 18z" fill="' + p + '" opacity="0.28"/>'
        + '<rect x="44" y="114" width="174" height="30" rx="8" fill="#FFFFFF" stroke="' + p + '" stroke-width="2" opacity="0.9"/>'
        + '<rect x="52" y="102" width="44" height="14" rx="6" fill="' + p + '" opacity="0.24"/>'
        + '<line x1="62" y1="144" x2="62" y2="158" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/>'
        + '<line x1="200" y1="144" x2="200" y2="158" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/>'
        + '<rect x="234" y="106" width="52" height="50" rx="8" fill="#FFFFFF" stroke="' + bd + '" stroke-width="2"/>'
        + '<rect x="246" y="118" width="28" height="7" rx="3.5" fill="' + p + '" opacity="0.28"/>'
        + '<rect x="246" y="132" width="20" height="7" rx="3.5" fill="' + p + '" opacity="0.18"/>'
        + '</svg>');
    }
    return svgDataUri('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">'
      + '<rect width="320" height="180" fill="' + bg + '"/>'
      + '<rect x="108" y="20" width="104" height="30" rx="6" fill="#FFFFFF" stroke="' + bd + '" stroke-width="2"/>'
      + '<rect x="128" y="31" width="64" height="8" rx="4" fill="' + p + '" opacity="0.32"/>'
      + '<path d="M40 124h240v28a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8v-28z" fill="#FFFFFF" stroke="' + p + '" stroke-width="2"/>'
      + '<rect x="40" y="116" width="240" height="12" rx="4" fill="' + p + '" opacity="0.22"/>'
      + '<rect x="70" y="72" width="54" height="44" rx="6" fill="#FFFFFF" stroke="' + bd + '" stroke-width="2"/>'
      + '<rect x="196" y="72" width="54" height="44" rx="6" fill="#FFFFFF" stroke="' + bd + '" stroke-width="2"/>'
      + '<circle cx="160" cy="88" r="14" fill="' + p + '" opacity="0.16"/>'
      + '<rect x="157.5" y="81" width="5" height="14" rx="2" fill="' + p + '" opacity="0.72"/>'
      + '<rect x="153" y="85.5" width="14" height="5" rx="2" fill="' + p + '" opacity="0.72"/>'
      + '</svg>');
  }

  // 项目与环境本地缩略图（替代纯汉字块）
  function makeSceneThumb(kind) {
    var configs = {
      tuina: { bg1: '#E6F4F0', bg2: '#CCE9E1', icon: '<path d="M26 56c10-14 26-20 46-18 14 1 24 8 30 16M36 42c6-9 18-13 30-11" fill="none" stroke="#257B63" stroke-width="4.5" stroke-linecap="round"/><circle cx="78" cy="30" r="8" fill="#5CB79D"/>' },
      moxa: { bg1: '#FAF0E6', bg2: '#F2DCC6', icon: '<path d="M60 18c8 12 14 18 14 27a14 14 0 0 1-28 0c0-9 6-15 14-27z" fill="#D98B56"/><rect x="38" y="62" width="44" height="10" rx="5" fill="#A85E32"/>' },
      acupuncture: { bg1: '#EBF4FA', bg2: '#D2E6F5', icon: '<line x1="36" y1="62" x2="80" y2="20" stroke="#2A6A9B" stroke-width="3.5" stroke-linecap="round"/><circle cx="83" cy="17" r="6" fill="#5AA2D6"/><circle cx="48" cy="50" r="14" fill="none" stroke="#85BDE5" stroke-width="2.5" stroke-dasharray="4 4"/>' },
      foot: { bg1: '#F4F1EA', bg2: '#E7DFCE', icon: '<path d="M30 48h60v12a14 14 0 0 1-14 14H44a14 14 0 0 1-14-14V48z" fill="#C4A06A"/><path d="M44 38c3-7 3-11 0-16M60 36c3-7 3-11 0-16M76 38c3-7 3-11 0-16" fill="none" stroke="#8F6E3D" stroke-width="3" stroke-linecap="round"/>' },
      cupping: { bg1: '#F8EEEC', bg2: '#EED6D1', icon: '<path d="M44 64c-6-8-8-18-4-28 3-8 10-14 20-14s17 6 20 14c4 10 2 20-4 28H44z" fill="#C76D5C" opacity="0.82"/><rect x="40" y="62" width="40" height="7" rx="3.5" fill="#9E4738"/>' },
      kids: { bg1: '#EDF4FC', bg2: '#D5E7FA', icon: '<circle cx="60" cy="40" r="18" fill="none" stroke="#396EB2" stroke-width="4"/><circle cx="53" cy="38" r="2.5" fill="#396EB2"/><circle cx="67" cy="38" r="2.5" fill="#396EB2"/><path d="M53 47c4 4 10 4 14 0" fill="none" stroke="#396EB2" stroke-width="3" stroke-linecap="round"/><path d="M60 22c3-5 10-6 13-2" fill="none" stroke="#53B4C2" stroke-width="3.5" stroke-linecap="round"/>' },
      envHall: { bg1: '#F1F5F8', bg2: '#DFE8EE', icon: '<rect x="22" y="24" width="76" height="44" rx="6" fill="#FFFFFF" stroke="#9BB2C4" stroke-width="2.5"/><line x1="34" y1="54" x2="86" y2="54" stroke="#6E90A8" stroke-width="4" stroke-linecap="round"/><rect x="44" y="34" width="32" height="12" rx="3" fill="#B8D0E0"/>' },
      envRoom: { bg1: '#F6F3EC', bg2: '#E8E0D0', icon: '<rect x="24" y="38" width="72" height="24" rx="6" fill="#FFFFFF" stroke="#B7A384" stroke-width="2.5"/><rect x="24" y="32" width="22" height="10" rx="4" fill="#D2C0A2"/><circle cx="86" cy="24" r="7" fill="#E2C387"/>' }
    };
    var c = configs[kind] || configs.tuina;
    return svgDataUri('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="84" viewBox="0 0 120 84">'
      + '<defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + c.bg1 + '"/><stop offset="100%" stop-color="' + c.bg2 + '"/></linearGradient></defs>'
      + '<rect width="120" height="84" rx="10" fill="url(#t)"/>'
      + c.icon
      + '</svg>');
  }

  var sceneThumbs = {
    tuina: './assets/projects/tuina.jpg',
    moxa: './assets/projects/moxa.jpg',
    acupuncture: './assets/projects/acupuncture.jpg',
    foot: './assets/projects/foot_massage.jpg',
    cupping: './assets/projects/cupping_guasha.jpg',
    kids: './assets/projects/pediatric_tuina.jpg',
    soothing: './assets/projects/soothing_care.jpg',
    herbalPatch: './assets/projects/herbal_patch.jpg',
    bonesetting: './assets/projects/bonesetting_rehab.jpg',
    envHall: makeSceneThumb('envHall'),
    envRoom: makeSceneThumb('envRoom')
  };

  // 养生与理疗项目 9 类独立高清实景通用图库（无文字、无水印、无机构标识）
  var projectCoverLibrary = [
    { key: 'tuina', label: '经络推拿', group: '推拿理疗', categories: ['wellness_tuina', 'wellness_traditional'], src: './assets/projects/tuina.jpg' },
    { key: 'moxa', label: '温通艾灸', group: '艾灸温补', categories: ['wellness_moxibustion', 'wellness_traditional'], src: './assets/projects/moxa.jpg' },
    { key: 'acupuncture', label: '中医针灸', group: '中医针灸', categories: ['acupuncture'], src: './assets/projects/acupuncture.jpg' },
    { key: 'cupping_guasha', label: '拔罐刮痧', group: '拔罐刮痧', categories: ['wellness_cupping', 'wellness_guasha'], src: './assets/projects/cupping_guasha.jpg' },
    { key: 'foot_massage', label: '足浴按摩', group: '足浴按摩', categories: ['wellness_foot'], src: './assets/projects/foot_massage.jpg' },
    { key: 'soothing_care', label: '头部与舒缓养护', group: '头部舒缓', categories: ['wellness_head', 'wellness_herbal_care', 'wellness_other'], src: './assets/projects/soothing_care.jpg' },
    { key: 'pediatric_tuina', label: '小儿推拿', group: '小儿调理', categories: ['wellness_tuina', 'wellness_other'], src: './assets/projects/pediatric_tuina.jpg' },
    { key: 'herbal_patch', label: '贴敷熏蒸', group: '草本养护', categories: ['wellness_herbal_care', 'wellness_traditional'], src: './assets/projects/herbal_patch.jpg' },
    { key: 'bonesetting_rehab', label: '正骨康复', group: '中医正骨', categories: ['medical_bone_setting', 'wellness_tuina'], src: './assets/projects/bonesetting_rehab.jpg' }
  ];

  // =========================================================================
  // 小程序专用真实 SVG 图标引擎（严格参考 7 张真实客户图及「绿色案例-严格参考图标」）
  // =========================================================================
  var miniapp = {
    statusBarIcons: function () {
      return '<span class="mp-sys-icons">'
        + '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="0.8"/><rect x="4.5" y="5" width="3" height="6" rx="0.8"/><rect x="9" y="2.5" width="3" height="8.5" rx="0.8"/><rect x="13.5" y="0" width="3" height="11" rx="0.8"/></svg>'
        + '<svg width="15" height="11" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2C5.2 1 10.8 1 14.5 4.2"/><path d="M4.2 7c2.2-2 5.4-2 7.6 0"/><circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none"/></svg>'
        + '<svg width="24" height="11" viewBox="0 0 25 12" fill="none"><rect x="0.8" y="0.8" width="20.4" height="10.4" rx="2.6" stroke="currentColor" stroke-width="1.2" opacity="0.55"/><rect x="2.6" y="2.6" width="16.8" height="6.8" rx="1.4" fill="currentColor"/><path d="M22.8 4v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/></svg>'
        + '</span>';
    },

    headerHome: function (color, solid) {
      if (solid) {
        return '<svg width="21" height="21" viewBox="0 0 24 24" fill="' + color + '"><path d="M12 3.2L3 10.6V20a1.5 1.5 0 0 0 1.5 1.5h5v-6h5v6h5A1.5 1.5 0 0 0 21 20v-9.4L12 3.2z"/></svg>';
      }
      return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5"/></svg>';
    },

    speakerCircle: function (bg) {
      return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none">'
        + '<circle cx="12" cy="12" r="11" fill="' + bg + '"/>'
        + '<path d="M6.8 10.2h2.4l3.4-2.8v9.2l-3.4-2.8H6.8a.8.8 0 0 1-.8-.8v-2a.8.8 0 0 1 .8-.8z" fill="#FFFFFF"/>'
        + '<path d="M15 9.6c1.2 1.2 1.2 3.6 0 4.8" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>'
        + '<path d="M17.2 7.8c2 2.2 2 6.2 0 8.4" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.8"/>'
        + '</svg>';
    },

    // 卡面装饰仅按主题和卡位绘制，不依赖快捷菜单图标。
    serviceCardArt: function (themeId, slot, customColor) {
      if (themeId === 'lv') {
        // 低透明度倾斜药箱 + 柔和底部波纹
        var size = slot === 'left' ? 78 : 54;
        var wave = '<svg class="mp-svc-wave" viewBox="0 0 180 42" preserveAspectRatio="none"><path d="M0 24 Q45 4 95 22 T180 14 L180 42 L0 42 Z" fill="rgba(255,255,255,0.14)"/></svg>';
        var box = '<svg class="mp-svc-art mp-svc-art-lv" width="' + size + '" height="' + size + '" viewBox="0 0 80 80" fill="none">'
          + '<g transform="rotate(-16 40 40)" opacity="0.22">'
          + '  <path d="M27 21v-5a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v5" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>'
          + '  <rect x="11" y="21" width="58" height="45" rx="10" fill="#FFFFFF"/>'
          + '  <rect x="35" y="32" width="10" height="24" rx="2.5" fill="rgba(0,0,0,0.18)"/>'
          + '  <rect x="28" y="39" width="24" height="10" rx="2.5" fill="rgba(0,0,0,0.18)"/>'
          + '</g></svg>';
        return wave + box;
      }

      if (themeId === 'lan') {
        // 左卡双心十字、右上浅青病历夹、右下浅紫文档加号
        if (slot === 'left') {
          return '<svg class="mp-svc-art" width="76" height="68" viewBox="0 0 80 72" fill="none">'
            + '<path d="M46 22c-6-9-20-9-26 0-5 8-3 19 6 27l18 14 18-14c9-8 11-19 6-27-6-9-16-9-22 0z" fill="rgba(255,255,255,0.28)"/>'
            + '<path d="M58 34c-4-6-13-6-17 0-4 6-2 13 4 18l11 9 11-9c6-5 8-12 4-18-4-6-9-6-13 0z" fill="rgba(78,195,247,0.52)"/>'
            + '<rect x="39" y="32" width="5" height="16" rx="2" fill="#FFFFFF" opacity="0.88"/>'
            + '<rect x="33.5" y="37.5" width="16" height="5" rx="2" fill="#FFFFFF" opacity="0.88"/>'
            + '</svg>';
        }
        if (slot === 'rt') {
          return '<svg class="mp-svc-art mp-svc-art-sm" width="44" height="40" viewBox="0 0 48 44" fill="none">'
            + '<path d="M5 12a4 4 0 0 1 4-4h11l4 4h15a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V12z" fill="#B5EBF4"/>'
            + '<rect x="19" y="19" width="4" height="14" rx="1.5" fill="#E8FBFE"/>'
            + '<rect x="14" y="24" width="14" height="4" rx="1.5" fill="#E8FBFE"/>'
            + '</svg>';
        }
        return '<svg class="mp-svc-art mp-svc-art-sm" width="42" height="42" viewBox="0 0 44 44" fill="none">'
          + '<rect x="7" y="5" width="24" height="31" rx="4" fill="#CFD7F8"/>'
          + '<line x1="12" y1="14" x2="25" y2="14" stroke="#E8ECFE" stroke-width="2.5" stroke-linecap="round"/>'
          + '<line x1="12" y1="21" x2="22" y2="21" stroke="#E8ECFE" stroke-width="2.5" stroke-linecap="round"/>'
          + '<circle cx="31" cy="31" r="8.5" fill="#C4CEFA" stroke="#E6EAFD" stroke-width="2"/>'
          + '<path d="M31 27.5v7M27.5 31h7" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>'
          + '</svg>';
      }

      // 红、黄、青沿用线装本草医典与极淡竖纹。
      var stroke = slot === 'left' ? '#B14B39' : (slot === 'rt' ? '#5CB5BC' : '#C2A06B');
      var fillSoft = slot === 'left' ? 'rgba(177,75,57,0.10)' : (slot === 'rt' ? 'rgba(92,181,188,0.12)' : 'rgba(194,160,107,0.12)');
      if (themeId === 'custom' && /^#[0-9a-f]{6}$/i.test(customColor)) {
        stroke = customColor;
        fillSoft = customColor + '1A';
      }
      var wSize = slot === 'left' ? 50 : 36;
      var scriptBg = slot === 'left'
        ? '<svg class="mp-svc-wave" viewBox="0 0 167 74" preserveAspectRatio="none" opacity="0.16"><g stroke="#C68D83" stroke-width="1.2" stroke-dasharray="3 4"><line x1="18" y1="8" x2="18" y2="68"/><line x1="36" y1="12" x2="36" y2="68"/><line x1="54" y1="6" x2="54" y2="68"/><line x1="72" y1="16" x2="72" y2="68"/><line x1="90" y1="10" x2="90" y2="68"/></g></svg>'
        : '';
      return scriptBg + '<svg class="mp-svc-art mp-svc-art-book" width="' + wSize + '" height="' + wSize + '" viewBox="0 0 48 48" fill="none">'
        + '<rect x="11" y="7" width="28" height="34" rx="4" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="2.4"/>'
        + '<path d="M8 14h6M8 24h6M8 34h6" stroke="' + stroke + '" stroke-width="2.4" stroke-linecap="round"/>'
        + '<line x1="33" y1="7" x2="33" y2="41" stroke="' + stroke + '" stroke-width="1.8" opacity="0.65"/>'
        + '<path d="M19 29c1-7 6-11 11-11-1 6-5 10-11 11z" fill="' + stroke + '" opacity="0.55"/>'
        + '</svg>';
    },

    // 快捷菜单语义图标（接入 69 款五色主题自适应专业医疗图标库，换色不换用户图形）
    quickIcon: function (key, themeId, customIconId, customColor) {
      var keyMap = {
        booking: 'appointment',
        today: 'same-day',
        dept: 'service-list',
        depts: 'department',
        projects: 'service-list',
        records: 'records',
        record: 'records',
        card: 'patient-card',
        phone: 'telephone',
        navigation: 'navigation',
        nav: 'navigation',
        doctors: 'doctor-list',
        doctor: 'doctor',
        review: 'review',
        tuina: 'massage',
        moxa: 'moxa',
        branches: 'branches',
        profile: 'profile'
      };
      var iconId = customIconId || keyMap[key] || 'appointment';
      if (window.MedicalIconLibrary && window.MedicalIconLibrary.renderSvg) {
        return window.MedicalIconLibrary.renderSvg(iconId, { size: 36, themeId: themeId, customColor: customColor });
      }
      return '';
    },

    // 科室宫格图标（五色主题自适应 + 每科室独立图形，含浅色主题衬底）
    deptIcon: function (deptName, themeId, customIconId, customColor) {
      var iconId = customIconId || (window.MedicalIconLibrary ? window.MedicalIconLibrary.suggestIconForDepartment(deptName) : 'tcm');
      if (window.MedicalIconLibrary && window.MedicalIconLibrary.renderSvg) {
        var tp = window.MedicalIconLibrary.getThemeTokens(themeId, customColor);
        return '<div class="mp-dept-icon-slot" style="background:' + tp.tileBg + ';border:1px solid ' + tp.tileBorder + ';">'
          + window.MedicalIconLibrary.renderSvg(iconId, { size: 30, themeId: themeId, customColor: customColor })
          + '</div>';
      }
      return '';
    },

    // 底部导航栏图标（选中实心彩色 / 未选中浅灰线性）
    tabIcon: function (key, active, activeColor) {
      var inactiveColor = '#9CA3AF';
      var c = active ? activeColor : inactiveColor;
      if (key === 'home') {
        return active
          ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="' + c + '"><path d="M12 3.2L3.2 10.6a1 1 0 0 0 .64 1.77H5.5v7.13A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5v-7.13h1.66a1 1 0 0 0 .64-1.77L12 3.2z"/><path d="M9.5 16.5c1.5 1.2 3.5 1.2 5 0" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>'
          : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9.8V20h13V9.8"/></svg>';
      }
      if (key === 'org') {
        return active
          ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="' + c + '"><rect x="4" y="4" width="12" height="16" rx="2"/><path d="M16 10h2.5A1.5 1.5 0 0 1 20 11.5V20h-4V10z" opacity="0.72"/><path d="M10 8v4M8 10h4" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>'
          : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="11" height="15.5" rx="1.8"/><path d="M15.5 10.5h2.5a1.5 1.5 0 0 1 1.5 1.5v8h-4"/><path d="M10 8.5v3.5M8.25 10.25h3.5"/></svg>';
      }
      if (key === 'news') {
        return active
          ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="' + c + '"><path d="M12 3.5a8.5 8.5 0 0 0-7.5 12.5L3.8 20l4.3-.9A8.5 8.5 0 1 0 12 3.5z"/><path d="M12 9v6M9 12h6" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round"/></svg>'
          : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4a8 8 0 0 0-6.9 12L4.2 19.8l3.9-.8A8 8 0 1 0 12 4z"/><path d="M12 9v6M9 12h6"/></svg>';
      }
      return active
        ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="' + c + '"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c.8-4.5 3.6-6.5 7.5-6.5s6.7 2 7.5 6.5H4.5z"/></svg>'
        : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M5 19.8c.9-4 3.4-5.8 7-5.8s6.1 1.8 7 5.8"/></svg>';
    },

    phoneIcon: function (color) {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
    },

    pinIcon: function (color) {
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>';
    },

    patientCardWatermark: function () {
      var stroke = 'rgba(255,255,255,0.22)';
      return '<svg class="mp-patient-wm" width="128" height="78" viewBox="0 0 128 78" fill="none">'
        + '<g stroke="' + stroke + '" stroke-width="1.2" stroke-dasharray="3 4" opacity="0.7">'
        + '<line x1="16" y1="8" x2="16" y2="70"/><line x1="34" y1="12" x2="34" y2="70"/><line x1="52" y1="6" x2="52" y2="70"/>'
        + '</g>'
        + '<path d="M74 68c4-24 18-40 44-46-4 24-18 40-44 46z" fill="' + stroke + '"/>'
        + '<path d="M96 68c2-14 10-24 24-28-2 14-10 24-24 28z" fill="' + stroke + '" opacity="0.7"/>'
        + '</svg>';
    }
  };

  function get(name) {
    return svgs[name] || '';
  }

  return {
    get: get,
    photos: samplePhotos,
    themeDefaultBanners: themeDefaultBanners,
    bannerTemplateLibrary: bannerTemplateLibrary,
    clinicBanners: clinicBanners,
    doctorAvatars: doctorAvatars,
    makeEnvEmptyIllustration: makeEnvEmptyIllustration,
    sceneThumbs: sceneThumbs,
    projectCoverLibrary: projectCoverLibrary,
    miniapp: miniapp
  };
})();
