/* =========================================================
   百医可依 · 69款五色主题自适应原创医疗图标设计库
   - 全量支持五套主题（朱砂红 hong / 松柏绿 lv / 琉璃蓝 lan / 琥珀黄 huang / 青玉案 qing）及自定义色
   - 统一主色、深色、浅色、高光、浅底与选中态，每个主题内部含3组和谐层次子色，拒绝单色硬刷与混色冲突
   - 首页功能入口（34枚）：柔光渐变 + 轻微立体 + 半透明叠层 + 白色柔和高光
   - 专科与中医技术（35枚）：主题深色精细线条 + 圆润轮廓 + 局部主题渐变柔光填充
   - 重点精修：中医妇科改为花瓣与女性侧影组合；中医科/中医内科/针灸推拿科/治未病科各具独立图形；
     门店院区采用「医疗院区+定位标记」，彻底杜绝商店/雨棚/购物袋等无关图形
   ========================================================= */
window.MedicalIconLibrary = (function () {
  'use strict';

  var uidCounter = 0;

  // 五套主题专属图标色彩家族（每套包含3组和谐渐变子色 + 专科线面色板 + 浅底与选中态）
  var THEME_PALETTES = {
    hong: {
      id: 'hong',
      name: '朱砂红',
      tileBg: '#FDF3F1',
      tileBorder: '#F3D8D3',
      selectedBorder: '#B14B39',
      selectedBg: '#FBECE9',
      primary: '#B14B39',
      deep: '#7E2A20',
      soft: {
        p1: { a: '#EB7E6A', b: '#B14B39', c: '#FFE7E2', d: '#7E2A20' }, // 主朱红
        p2: { a: '#E59B69', b: '#BC6B38', c: '#FFF0E3', d: '#8A481E' }, // 暖陶赭（同色系柔和区分）
        p3: { a: '#DF747B', b: '#A23743', c: '#FFE7EA', d: '#721F2A' }  // 绛玫红（同色系层次）
      },
      line: { stroke: '#6E241C', gradA: '#FFF1EE', gradB: '#E79A8A', accent: '#B14B39' }
    },
    lv: {
      id: 'lv',
      name: '松柏绿',
      tileBg: '#F0FAF6',
      tileBorder: '#CDEEE1',
      selectedBorder: '#1D9A73',
      selectedBg: '#E4F7EF',
      primary: '#1D9A73',
      deep: '#126148',
      soft: {
        p1: { a: '#53D7A8', b: '#1D9A73', c: '#DFFAF0', d: '#116248' }, // 清透松绿
        p2: { a: '#4DC9C8', b: '#168F94', c: '#DEF8F8', d: '#0E6064' }, // 润玉青绿
        p3: { a: '#76CF92', b: '#2D9159', c: '#E4F8EB', d: '#1B6139' }  // 嫩松竹绿
      },
      line: { stroke: '#144B3C', gradA: '#E9FAF3', gradB: '#7AD9B8', accent: '#1D9A73' }
    },
    lan: {
      id: 'lan',
      name: '琉璃蓝',
      tileBg: '#F2F7FE',
      tileBorder: '#D4E4FC',
      selectedBorder: '#3468F0',
      selectedBg: '#E7F0FF',
      primary: '#3468F0',
      deep: '#1D3E8A',
      soft: {
        p1: { a: '#72BAFF', b: '#3468F0', c: '#E5F1FF', d: '#1D3E8A' }, // 琉璃亮蓝
        p2: { a: '#59CEE6', b: '#1E8BB6', c: '#E1F7FC', d: '#125B7A' }, // 晴空浅青蓝
        p3: { a: '#8DA5FF', b: '#475CE0', c: '#ECEFFF', d: '#28389A' }  // 靛紫蓝
      },
      line: { stroke: '#1B376E', gradA: '#EAF3FF', gradB: '#82BAFA', accent: '#3468F0' }
    },
    huang: {
      id: 'huang',
      name: '琥珀黄',
      tileBg: '#FAF6EC',
      tileBorder: '#EFE2C5',
      selectedBorder: '#B47E2D',
      selectedBg: '#F6ECD8',
      primary: '#B47E2D',
      deep: '#6E4913',
      soft: {
        p1: { a: '#E7B963', b: '#B47E2D', c: '#FFF4DC', d: '#6E4913' }, // 暖琥珀金
        p2: { a: '#DF9F53', b: '#A86722', c: '#FFF0DC', d: '#6E3F0F' }, // 暖茶橘金
        p3: { a: '#D9BC7A', b: '#947032', c: '#FBF5E6', d: '#5E4518' }  // 温雅秋香金
      },
      line: { stroke: '#5A3D12', gradA: '#FCF4E2', gradB: '#DFBC7E', accent: '#B47E2D' }
    },
    qing: {
      id: 'qing',
      name: '青玉案',
      tileBg: '#EFF8F9',
      tileBorder: '#CCE8EC',
      selectedBorder: '#1C7C8C',
      selectedBg: '#E1F3F6',
      primary: '#1C7C8C',
      deep: '#114A56',
      soft: {
        p1: { a: '#5BC4CE', b: '#1C7C8C', c: '#DFF6F8', d: '#114A56' }, // 偏蓝玉青
        p2: { a: '#68B4D4', b: '#256E96', c: '#E3F3FA', d: '#154663' }, // 青瓷天青
        p3: { a: '#50B7B2', b: '#177876', c: '#DFF5F4', d: '#0F4D4C' }  // 黛碧青
      },
      line: { stroke: '#11424F', gradA: '#E5F6F8', gradB: '#78C8D2', accent: '#1C7C8C' }
    }
  };

  function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }
  function hexToRgb(hex) {
    var m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || '').trim());
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgbToHex(r, g, b) {
    return '#' + [clamp255(r), clamp255(g), clamp255(b)].map(function (x) {
      var s = x.toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }
  function mixHex(h1, h2, ratio) {
    var a = hexToRgb(h1);
    var b = hexToRgb(h2);
    if (!a || !b) return h1;
    return rgbToHex(a.r + (b.r - a.r) * ratio, a.g + (b.g - a.g) * ratio, a.b + (b.b - a.b) * ratio);
  }

  function deriveCustomPalette(hex) {
    var base = hexToRgb(hex) ? hex : '#B14B39';
    var light = mixHex(base, '#FFFFFF', 0.34);
    var pale = mixHex(base, '#FFFFFF', 0.86);
    var tile = mixHex(base, '#FFFFFF', 0.93);
    var deep = mixHex(base, '#0F172A', 0.36);
    var stroke = mixHex(base, '#0F172A', 0.48);
    var comp1 = mixHex(base, '#D97706', 0.22);
    var comp2 = mixHex(base, '#0284C7', 0.20);
    return {
      id: 'custom',
      name: '自定义',
      tileBg: tile,
      tileBorder: mixHex(base, '#FFFFFF', 0.72),
      selectedBorder: base,
      selectedBg: pale,
      primary: base,
      deep: deep,
      soft: {
        p1: { a: light, b: base, c: pale, d: deep },
        p2: { a: mixHex(comp1, '#FFFFFF', 0.32), b: comp1, c: mixHex(comp1, '#FFFFFF', 0.86), d: mixHex(comp1, '#0F172A', 0.36) },
        p3: { a: mixHex(comp2, '#FFFFFF', 0.32), b: comp2, c: mixHex(comp2, '#FFFFFF', 0.86), d: mixHex(comp2, '#0F172A', 0.36) }
      },
      line: { stroke: stroke, gradA: tile, gradB: mixHex(base, '#FFFFFF', 0.45), accent: base }
    };
  }

  function resolveActiveThemeKey(themeId, customColor) {
    if (themeId && THEME_PALETTES[themeId]) return themeId;
    if (themeId && /^#[0-9a-fA-F]{6}$/.test(String(themeId).trim())) return String(themeId).trim();
    if (themeId === 'custom' && customColor && /^#[0-9a-fA-F]{6}$/.test(String(customColor).trim())) {
      return String(customColor).trim();
    }
    if (window.AppStore && typeof window.AppStore.getState === 'function') {
      try {
        var st = window.AppStore.getState();
        var draft = st && st.theme && st.theme.draft;
        if (draft) {
          if (draft.presetId && THEME_PALETTES[draft.presetId]) return draft.presetId;
          if (draft.presetId === 'custom' && draft.themeColor) return draft.themeColor;
        }
      } catch (e) { /* ignore */ }
    }
    return 'hong';
  }

  function getThemeTokens(themeId, customColor) {
    var key = resolveActiveThemeKey(themeId, customColor);
    if (THEME_PALETTES[key]) return THEME_PALETTES[key];
    return deriveCustomPalette(key);
  }

  // 69 款完整医疗图标元数据（slot: p1/p2/p3 保证同主题内部有丰富的同族层次，绝不跨主题混色）
  var CATALOG = [
    // ==================== 一、预约就诊（16枚 · 柔光立体渐变） ====================
    { id: 'appointment',   label: '预约挂号',   group: '预约就诊', style: 'soft', slot: 'p1', tags: '挂号 门诊 十字 预约' },
    { id: 'same-day',      label: '当日挂号',   group: '预约就诊', style: 'soft', slot: 'p2', tags: '今日 当天 太阳 日历' },
    { id: 'department',    label: '科室预约',   group: '预约就诊', style: 'soft', slot: 'p3', tags: '门诊 院楼 科室 医院' },
    { id: 'doctor',        label: '医生预约',   group: '预约就诊', style: 'soft', slot: 'p1', tags: '医师 听诊器 专家' },
    { id: 'records',       label: '预约记录',   group: '预约就诊', style: 'soft', slot: 'p3', tags: '日历 勾选 历史记录' },
    { id: 'patient-card',  label: '我的就诊卡', group: '预约就诊', style: 'soft', slot: 'p2', tags: '健康卡 医保卡 卡包 就诊卡' },
    { id: 'add-card',      label: '添加就诊卡', group: '预约就诊', style: 'soft', slot: 'p1', tags: '新建 绑卡 就诊人' },
    { id: 'queue',         label: '排队叫号',   group: '预约就诊', style: 'soft', slot: 'p2', tags: '候诊 叫号 票号 排队' },
    { id: 'schedule',      label: '出诊时间',   group: '预约就诊', style: 'soft', slot: 'p1', tags: '排班 闹钟 时段 提醒' },
    { id: 'doctor-list',   label: '医生团队',   group: '预约就诊', style: 'soft', slot: 'p2', tags: '名医 专家团 团队' },
    { id: 'receipt',       label: '就诊记录',   group: '预约就诊', style: 'soft', slot: 'p3', tags: '病历 处方 心形 记录' },
    { id: 'report',        label: '报告查询',   group: '预约就诊', style: 'soft', slot: 'p1', tags: '检查 检验 单据 完成' },
    { id: 'pay',           label: '费用支付',   group: '预约就诊', style: 'soft', slot: 'p2', tags: '缴费 钱包 账单 支付' },
    { id: 'service-list',  label: '项目预约',   group: '预约就诊', style: 'soft', slot: 'p2', tags: '理疗 养生 项目 日程' },
    { id: 'follow-up',     label: '复诊预约',   group: '预约就诊', style: 'soft', slot: 'p1', tags: '复查 循环 续诊 随访' },
    { id: 'favorites',     label: '我的收藏',   group: '预约就诊', style: 'soft', slot: 'p3', tags: '收藏 关注 书签 喜爱' },

    // ==================== 二、机构与便民（18枚 · 柔光立体渐变） ====================
    { id: 'home',          label: '首页',       group: '机构与便民', style: 'soft', slot: 'p1', tags: '主页 房子 返回' },
    { id: 'hospital',      label: '机构中心',   group: '机构与便民', style: 'soft', slot: 'p1', tags: '医院 医馆 门诊大楼' },
    { id: 'branches',      label: '门店院区',   group: '机构与便民', style: 'soft', slot: 'p2', tags: '分院 院区 门店 定位 多店' },
    { id: 'profile',       label: '机构介绍',   group: '机构与便民', style: 'soft', slot: 'p3', tags: '简介 手册 医典 介绍' },
    { id: 'navigation',    label: '一键导航',   group: '机构与便民', style: 'soft', slot: 'p1', tags: '地图 定位 路线 坐标' },
    { id: 'telephone',     label: '一键拨号',   group: '机构与便民', style: 'soft', slot: 'p1', tags: '电话 咨询 联系 拨打' },
    { id: 'support',       label: '在线客服',   group: '机构与便民', style: 'soft', slot: 'p3', tags: '客服 耳机 人工 服务' },
    { id: 'chat',          label: '在线咨询',   group: '机构与便民', style: 'soft', slot: 'p2', tags: '问诊 消息 对话 沟通' },
    { id: 'review',        label: '就诊评价',   group: '机构与便民', style: 'soft', slot: 'p2', tags: '好评 星星 评分 反馈' },
    { id: 'bell',          label: '消息提醒',   group: '机构与便民', style: 'soft', slot: 'p2', tags: '通知 铃铛 公告 提醒' },
    { id: 'news',          label: '资讯文章',   group: '机构与便民', style: 'soft', slot: 'p3', tags: '科普 文化 资讯 阅读' },
    { id: 'video',         label: '视频宣教',   group: '机构与便民', style: 'soft', slot: 'p1', tags: '播放 剧场 短片 视频' },
    { id: 'user',          label: '个人中心',   group: '机构与便民', style: 'soft', slot: 'p2', tags: '我的 用户 账号' },
    { id: 'environment',   label: '机构环境',   group: '机构与便民', style: 'soft', slot: 'p3', tags: '实景 相册 诊室 照片' },
    { id: 'accessible',    label: '无障碍通道', group: '机构与便民', style: 'soft', slot: 'p1', tags: '轮椅 关爱 无障碍 便民' },
    { id: 'delivery',      label: '药品配送',   group: '机构与便民', style: 'soft', slot: 'p3', tags: '代煎配送 急救 物流 快递' },
    { id: 'parking',       label: '停车服务',   group: '机构与便民', style: 'soft', slot: 'p3', tags: '车位 停车 便民 交通' },
    { id: 'night-clinic',  label: '夜间门诊',   group: '机构与便民', style: 'soft', slot: 'p2', tags: '夜诊 延时 晚间 门诊' },

    // ==================== 三、专科与方向（18枚 · 精细深线 + 局部主题渐变填充） ====================
    { id: 'tcm',           label: '中医科',       group: '专科与方向', style: 'line', tags: '综合中医 药臼 捣药 本草' },
    { id: 'tcm-internal',  label: '中医内科',     group: '专科与方向', style: 'line', tags: '内科 脉象 辨证 本草调理' },
    { id: 'digestive',     label: '脾胃消化',     group: '专科与方向', style: 'line', tags: '胃炎 消化 胃肠 肝胆 脾胃病科' },
    { id: 'joints',        label: '骨关节疾病',   group: '专科与方向', style: 'line', tags: '骨伤 颈椎 腰椎 关节 中医骨伤科' },
    { id: 'gyn',           label: '中医妇科',     group: '专科与方向', style: 'line', tags: '妇科疾病 月经 痛经 女性调理' },
    { id: 'children',      label: '中医儿科',     group: '专科与方向', style: 'line', tags: '儿科 小儿 婴童' },
    { id: 'sleep',         label: '睡眠与情志',   group: '专科与方向', style: 'line', tags: '失眠 助眠 焦虑 情志 脑病科' },
    { id: 'lungs',         label: '呼吸疾病',     group: '专科与方向', style: 'line', tags: '肺病 咳嗽 哮喘 支气管 肺病科' },
    { id: 'ent',           label: '耳鼻咽喉',     group: '专科与方向', style: 'line', tags: '五官 鼻炎 咽炎 耳鸣' },
    { id: 'cardiac',       label: '心脑血管',     group: '专科与方向', style: 'line', tags: '心脏 心电图 高血压 冠心病 心病科' },
    { id: 'metabolic',     label: '内分泌与代谢', group: '专科与方向', style: 'line', tags: '血糖 糖尿病 痛风 甲状腺' },
    { id: 'skin',          label: '皮肤科',       group: '专科与方向', style: 'line', tags: '湿疹 痤疮 荨麻疹 皮肤' },
    { id: 'eyes',          label: '眼科',         group: '专科与方向', style: 'line', tags: '视力 干眼 五官 眼科' },
    { id: 'dental',        label: '口腔科',       group: '专科与方向', style: 'line', tags: '牙齿 口腔 牙痛' },
    { id: 'kidney',        label: '泌尿系统',     group: '专科与方向', style: 'line', tags: '肾脏 男科 泌尿 肾病科' },
    { id: 'rehab',         label: '医疗康复',     group: '专科与方向', style: 'line', tags: '运动康复 术后 物理康复 康复医学' },
    { id: 'pain',          label: '疼痛科',       group: '专科与方向', style: 'line', tags: '镇痛 神经痛 针刀 疼痛' },
    { id: 'general-med',   label: '全科门诊',     group: '专科与方向', style: 'line', tags: '听诊器 综合 中西医结合科' },

    // ==================== 四、中医技术与服务（17枚 · 精细深线 + 局部主题渐变填充） ====================
    { id: 'acupuncture',    label: '针刺疗法',   group: '中医技术与服务', style: 'line', tags: '毫针 电针 针灸 针灸推拿科 刺络' },
    { id: 'moxa',           label: '艾灸疗法',   group: '中医技术与服务', style: 'line', tags: '悬灸 温针灸 艾条 灸法' },
    { id: 'cupping',        label: '拔罐疗法',   group: '中医技术与服务', style: 'line', tags: '火罐 走罐 闪罐 留罐' },
    { id: 'massage',        label: '中医推拿',   group: '中医技术与服务', style: 'line', tags: '正骨 按摩 经络 推拿科 理筋' },
    { id: 'pediatric-care', label: '小儿推拿',   group: '中医技术与服务', style: 'line', tags: '儿童推拿 捏脊 儿推' },
    { id: 'guasha',         label: '刮痧砭术',   group: '中医技术与服务', style: 'line', tags: '刮痧板 玉石 疏经' },
    { id: 'plaster',        label: '穴位贴敷',   group: '中医技术与服务', style: 'line', tags: '三伏贴 敷贴 膏药' },
    { id: 'steam',          label: '中药熏蒸',   group: '中医技术与服务', style: 'line', tags: '熏洗 蒸汽 药熏 熏浴' },
    { id: 'decoction',      label: '中药代煎',   group: '中医技术与服务', style: 'line', tags: '煎药 药壶 汤剂 代煎' },
    { id: 'pharmacy',       label: '中药房',     group: '中医技术与服务', style: 'line', tags: '百子柜 药柜 饮片 药房' },
    { id: 'herb',           label: '治未病本草', group: '中医技术与服务', style: 'line', tags: '体质 治未病科 调理 养生 预防保健' },
    { id: 'formula',        label: '膏方处方',   group: '中医技术与服务', style: 'line', tags: '协定方 膏方 药方 处方' },
    { id: 'herbal-bath',    label: '药浴足浴',   group: '中医技术与服务', style: 'line', tags: '足浴 泡脚 藏药浴 沐浴' },
    { id: 'insurance',      label: '医保定点',   group: '中医技术与服务', style: 'line', tags: '医保 盾牌 保障 核验' },
    { id: 'packing',        label: '中药分装',   group: '中医技术与服务', style: 'line', tags: '分装 药袋 打包 便携' },
    { id: 'pulse',          label: '中医诊察',   group: '中医技术与服务', style: 'line', tags: '把脉 切脉 脉诊 辨证' },
    { id: 'weekend-clinic', label: '周末门诊',   group: '中医技术与服务', style: 'line', tags: '周末 节假日 便民 接诊' }
  ];

  var BY_ID = Object.create(null);
  CATALOG.forEach(function (item) { BY_ID[item.id] = item; });

  function getDefsSoft(p, gId, bId, hId) {
    return '<defs>'
      + '<linearGradient id="' + gId + '" x1="12%" y1="6%" x2="88%" y2="94%">'
      + '  <stop offset="0%" stop-color="' + p.a + '"/>'
      + '  <stop offset="100%" stop-color="' + p.b + '"/>'
      + '</linearGradient>'
      + '<linearGradient id="' + bId + '" x1="0%" y1="0%" x2="100%" y2="100%">'
      + '  <stop offset="0%" stop-color="' + p.c + '"/>'
      + '  <stop offset="100%" stop-color="' + p.a + '" stop-opacity="0.62"/>'
      + '</linearGradient>'
      + '<linearGradient id="' + hId + '" x1="0%" y1="0%" x2="0%" y2="100%">'
      + '  <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72"/>'
      + '  <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.06"/>'
      + '</linearGradient>'
      + '</defs>';
  }

  function getDefsLine(linePalette, gId) {
    return '<defs>'
      + '<linearGradient id="' + gId + '" x1="16%" y1="8%" x2="88%" y2="92%">'
      + '  <stop offset="0%" stop-color="' + linePalette.gradA + '"/>'
      + '  <stop offset="100%" stop-color="' + linePalette.gradB + '"/>'
      + '</linearGradient>'
      + '</defs>';
  }

  function renderSoftBody(id, p, themePalette, gId, bId, hId) {
    var G = 'url(#' + gId + ')';
    var B = 'url(#' + bId + ')';
    var H = 'url(#' + hId + ')';
    var W = '#FFFFFF';
    var D = p.d;
    var pinColor = themePalette.soft.p2.b;

    switch (id) {
      case 'appointment':
        return '<rect x="10" y="10" width="28" height="28" rx="8" transform="rotate(45 24 24)" fill="' + B + '" opacity="0.62"/>'
          + '<rect x="9.5" y="9.5" width="29" height="29" rx="8.5" transform="rotate(45 24 24)" fill="' + G + '"/>'
          + '<rect x="11.2" y="11.2" width="25.6" height="25.6" rx="7.2" transform="rotate(45 24 24)" fill="none" stroke="' + H + '" stroke-width="1.4"/>'
          + '<rect x="21" y="15.5" width="6" height="17" rx="2.4" fill="' + W + '"/>'
          + '<rect x="15.5" y="21" width="17" height="6" rx="2.4" fill="' + W + '"/>';

      case 'same-day':
        return '<rect x="8" y="11" width="32" height="30" rx="8" fill="' + G + '"/>'
          + '<rect x="9.2" y="12.2" width="29.6" height="12" rx="6" fill="' + H + '" opacity="0.48"/>'
          + '<rect x="15" y="6.5" width="4.4" height="8" rx="2.2" fill="' + D + '"/>'
          + '<rect x="28.6" y="6.5" width="4.4" height="8" rx="2.2" fill="' + D + '"/>'
          + '<circle cx="24" cy="27" r="5.5" fill="' + W + '"/>'
          + '<g stroke="' + W + '" stroke-width="2.1" stroke-linecap="round">'
          + '  <line x1="24" y1="17.8" x2="24" y2="19.4"/><line x1="24" y1="34.6" x2="24" y2="36.2"/>'
          + '  <line x1="14.8" y1="27" x2="16.4" y2="27"/><line x1="31.6" y1="27" x2="33.2" y2="27"/>'
          + '  <line x1="17.6" y1="20.6" x2="18.8" y2="21.8"/><line x1="29.2" y1="32.2" x2="30.4" y2="33.4"/>'
          + '  <line x1="30.4" y1="20.6" x2="29.2" y2="21.8"/><line x1="18.8" y1="32.2" x2="17.6" y2="33.4"/>'
          + '</g>';

      case 'department':
        return '<rect x="7" y="18" width="10" height="21" rx="3" fill="' + B + '"/>'
          + '<rect x="31" y="18" width="10" height="21" rx="3" fill="' + B + '"/>'
          + '<rect x="14" y="10" width="20" height="29" rx="4" fill="' + G + '"/>'
          + '<rect x="12" y="8.5" width="24" height="4.2" rx="2.1" fill="' + D + '" opacity="0.88"/>'
          + '<rect x="22.2" y="15" width="3.6" height="9.6" rx="1.4" fill="' + W + '"/>'
          + '<rect x="19.2" y="18" width="9.6" height="3.6" rx="1.4" fill="' + W + '"/>'
          + '<rect x="20" y="29" width="8" height="10" rx="2.2" fill="' + W + '" opacity="0.85"/>'
          + '<rect x="9.5" y="22.5" width="3.2" height="3.2" rx="0.8" fill="' + W + '" opacity="0.82"/>'
          + '<rect x="9.5" y="28.5" width="3.2" height="3.2" rx="0.8" fill="' + W + '" opacity="0.82"/>'
          + '<rect x="35.3" y="22.5" width="3.2" height="3.2" rx="0.8" fill="' + W + '" opacity="0.82"/>'
          + '<rect x="35.3" y="28.5" width="3.2" height="3.2" rx="0.8" fill="' + W + '" opacity="0.82"/>';

      case 'doctor':
        return '<circle cx="24" cy="15.5" r="8.2" fill="' + G + '"/>'
          + '<path d="M10 40.5c1.5-8.5 6.8-13 14-13s12.5 4.5 14 13a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="' + G + '"/>'
          + '<path d="M10 40.5c1.5-8.5 6.8-13 14-13s12.5 4.5 14 13" fill="none" stroke="' + H + '" stroke-width="1.3"/>'
          + '<path d="M17.5 28v4.5a6.5 6.5 0 0 0 13 0V28" fill="none" stroke="' + W + '" stroke-width="2.2" stroke-linecap="round"/>'
          + '<circle cx="30.5" cy="34.5" r="2.6" fill="' + W + '"/>';

      case 'records':
        return '<rect x="11" y="13" width="29" height="28" rx="7" fill="' + B + '"/>'
          + '<rect x="8" y="10" width="29" height="28" rx="7" fill="' + G + '"/>'
          + '<rect x="9.2" y="11.2" width="26.6" height="10.5" rx="5.2" fill="' + H + '" opacity="0.42"/>'
          + '<rect x="14.5" y="6.5" width="4" height="7" rx="2" fill="' + D + '"/>'
          + '<rect x="26.5" y="6.5" width="4" height="7" rx="2" fill="' + D + '"/>'
          + '<path d="M16.5 24.5l4.2 4.2 8.2-8.5" fill="none" stroke="' + W + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'patient-card':
        return '<rect x="12" y="10" width="28" height="20" rx="5.5" fill="' + B + '"/>'
          + '<rect x="7.5" y="15" width="30" height="21" rx="6" fill="' + G + '"/>'
          + '<rect x="8.8" y="16.3" width="27.4" height="9" rx="4.5" fill="' + H + '" opacity="0.45"/>'
          + '<rect x="15.5" y="21" width="3.4" height="9.4" rx="1.2" fill="' + W + '"/>'
          + '<rect x="12.5" y="24" width="9.4" height="3.4" rx="1.2" fill="' + W + '"/>'
          + '<rect x="25.5" y="22.2" width="7.5" height="2.4" rx="1.2" fill="' + W + '" opacity="0.92"/>'
          + '<rect x="25.5" y="27" width="5.5" height="2.4" rx="1.2" fill="' + W + '" opacity="0.74"/>';

      case 'add-card':
        return '<rect x="7" y="11" width="29" height="22" rx="6" fill="' + B + '"/>'
          + '<rect x="7" y="11" width="29" height="22" rx="6" fill="' + G + '" opacity="0.78"/>'
          + '<circle cx="17" cy="19.5" r="3.4" fill="' + W + '"/>'
          + '<path d="M11.5 28.5c1-3.4 3-4.8 5.5-4.8s4.5 1.4 5.5 4.8" fill="' + W + '" opacity="0.9"/>'
          + '<circle cx="34" cy="31" r="8.2" fill="' + G + '" stroke="' + W + '" stroke-width="2"/>'
          + '<path d="M34 27.4v7.2M30.4 31h7.2" stroke="' + W + '" stroke-width="2.4" stroke-linecap="round"/>';

      case 'queue':
        return '<circle cx="22.5" cy="22.5" r="14.5" fill="' + B + '"/>'
          + '<circle cx="22.5" cy="22.5" r="14.5" fill="none" stroke="' + G + '" stroke-width="3.6"/>'
          + '<path d="M22.5 15v7.8l5 3" fill="none" stroke="' + D + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<rect x="24" y="27.5" width="16.5" height="12" rx="3.2" fill="' + G + '" stroke="' + W + '" stroke-width="1.6"/>'
          + '<line x1="28.5" y1="32" x2="36" y2="32" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>'
          + '<line x1="28.5" y1="35.6" x2="33.5" y2="35.6" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>';

      case 'schedule':
        return '<circle cx="24" cy="26" r="14" fill="' + G + '"/>'
          + '<circle cx="24" cy="26" r="10.2" fill="' + W + '" opacity="0.92"/>'
          + '<path d="M12.5 12.5l4-3.5M35.5 12.5l-4-3.5" stroke="' + D + '" stroke-width="3.2" stroke-linecap="round"/>'
          + '<path d="M24 20v6.5l4.4 2.6" fill="none" stroke="' + D + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M15 38l-2.5 3M33 38l2.5 3" stroke="' + D + '" stroke-width="2.8" stroke-linecap="round"/>';

      case 'doctor-list':
        return '<circle cx="31.5" cy="17.5" r="6" fill="' + B + '"/>'
          + '<path d="M23 36.5c1-5.5 4.2-8.5 8.8-8.5s7.8 3 8.8 8.5a2.5 2.5 0 0 1-2.5 2.5H25.5a2.5 2.5 0 0 1-2.5-2.5z" fill="' + B + '"/>'
          + '<circle cx="19.5" cy="15.5" r="7.4" fill="' + G + '"/>'
          + '<path d="M8 38.5c1.3-7.4 5.5-11 11.5-11s10.2 3.6 11.5 11a2.6 2.6 0 0 1-2.6 2.6H10.6A2.6 2.6 0 0 1 8 38.5z" fill="' + G + '"/>'
          + '<path d="M15 28v3.6a4.5 4.5 0 0 0 9 0V28" fill="none" stroke="' + W + '" stroke-width="2" stroke-linecap="round"/>';

      case 'receipt':
        return '<rect x="10" y="10" width="28" height="31" rx="6.5" fill="' + G + '"/>'
          + '<rect x="17.5" y="6.5" width="13" height="6.2" rx="3" fill="' + D + '"/>'
          + '<line x1="16" y1="19" x2="32" y2="19" stroke="' + W + '" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>'
          + '<line x1="16" y1="24.5" x2="26" y2="24.5" stroke="' + W + '" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>'
          + '<path d="M28.5 27.5c-1.8-2.2-5.2-1.8-5.5 1.2-.2 2.2 2.3 4.2 5.5 6.4 3.2-2.2 5.7-4.2 5.5-6.4-.3-3-3.7-3.4-5.5-1.2z" fill="' + W + '"/>';

      case 'report':
        return '<rect x="9" y="10" width="26" height="30" rx="6" fill="' + B + '"/>'
          + '<rect x="9" y="10" width="26" height="30" rx="6" fill="' + G + '" opacity="0.78"/>'
          + '<rect x="16" y="6.5" width="12" height="5.8" rx="2.8" fill="' + D + '"/>'
          + '<line x1="15" y1="19" x2="28" y2="19" stroke="' + W + '" stroke-width="2.3" stroke-linecap="round"/>'
          + '<line x1="15" y1="24.5" x2="24" y2="24.5" stroke="' + W + '" stroke-width="2.3" stroke-linecap="round"/>'
          + '<circle cx="33.5" cy="33" r="7.8" fill="' + G + '" stroke="' + W + '" stroke-width="2"/>'
          + '<path d="M30.2 33.2l2.3 2.3 4.4-4.6" fill="none" stroke="' + W + '" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'pay':
        return '<rect x="8" y="13" width="30" height="23" rx="6.5" fill="' + G + '"/>'
          + '<rect x="9.5" y="14.5" width="27" height="8" rx="4" fill="' + H + '" opacity="0.45"/>'
          + '<rect x="28" y="21" width="11.5" height="7" rx="3.5" fill="' + D + '"/>'
          + '<circle cx="32" cy="24.5" r="1.7" fill="' + W + '"/>'
          + '<ellipse cx="18.5" cy="36.5" rx="7.2" ry="3.2" fill="' + D + '" stroke="' + W + '" stroke-width="1.4"/>'
          + '<ellipse cx="18.5" cy="32.2" rx="7.2" ry="3.2" fill="' + G + '" stroke="' + W + '" stroke-width="1.4"/>';

      case 'service-list':
        return '<rect x="8" y="10.5" width="28" height="27.5" rx="6.5" fill="' + B + '"/>'
          + '<rect x="8" y="10.5" width="28" height="10" rx="5.5" fill="' + G + '"/>'
          + '<rect x="14" y="6.8" width="3.8" height="6.8" rx="1.9" fill="' + D + '"/>'
          + '<rect x="26.2" y="6.8" width="3.8" height="6.8" rx="1.9" fill="' + D + '"/>'
          + '<g fill="' + D + '" opacity="0.58"><circle cx="15" cy="26" r="1.9"/><circle cx="22" cy="26" r="1.9"/><circle cx="15" cy="32" r="1.9"/><circle cx="22" cy="32" r="1.9"/></g>'
          + '<circle cx="33.5" cy="32.5" r="7.8" fill="' + G + '" stroke="' + W + '" stroke-width="2"/>'
          + '<path d="M30 35c.8-4.5 3.6-6.8 7-7.2-.8 4.4-3.4 6.6-7 7.2z" fill="' + W + '"/>';

      case 'follow-up':
        return '<rect x="8.5" y="11" width="31" height="29" rx="7" fill="' + B + '"/>'
          + '<rect x="8.5" y="11" width="31" height="9.5" rx="5" fill="' + G + '"/>'
          + '<rect x="15" y="6.8" width="4" height="7" rx="2" fill="' + D + '"/>'
          + '<rect x="29" y="6.8" width="4" height="7" rx="2" fill="' + D + '"/>'
          + '<path d="M18.5 29a6 6 0 0 1 9.6-4.8M29.5 30a6 6 0 0 1-9.6 4.8" fill="none" stroke="' + D + '" stroke-width="2.4" stroke-linecap="round"/>'
          + '<polyline points="26.2,24.4 29,24.8 28.4,22" fill="none" stroke="' + D + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<polyline points="21.8,34.6 19,34.2 19.6,37" fill="none" stroke="' + D + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'favorites':
        return '<path d="M12 9a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v31.5a1.5 1.5 0 0 1-2.4 1.2L24 34.4l-9.6 7.3A1.5 1.5 0 0 1 12 40.5V9z" fill="' + G + '"/>'
          + '<path d="M24 17.8c-2-2.8-6.4-2.2-6.8 1.4-.3 3 3.2 5.4 6.8 8.2 3.6-2.8 7.1-5.2 6.8-8.2-.4-3.6-4.8-4.2-6.8-1.4z" fill="' + W + '"/>';

      case 'home':
        return '<path d="M24 8.5L8.5 21.8a2.2 2.2 0 0 0 1.4 3.9H12V37a3.5 3.5 0 0 0 3.5 3.5h17A3.5 3.5 0 0 0 36 37V25.7h2.1a2.2 2.2 0 0 0 1.4-3.9L24 8.5z" fill="' + G + '"/>'
          + '<rect x="19" y="25.5" width="4.2" height="4.2" rx="1" fill="' + W + '"/>'
          + '<rect x="24.8" y="25.5" width="4.2" height="4.2" rx="1" fill="' + W + '"/>'
          + '<rect x="19" y="31.3" width="4.2" height="4.2" rx="1" fill="' + W + '" opacity="0.8"/>'
          + '<rect x="24.8" y="31.3" width="4.2" height="4.2" rx="1" fill="' + W + '" opacity="0.8"/>';

      case 'hospital':
        return '<rect x="7" y="19" width="10" height="20" rx="2.8" fill="' + B + '"/>'
          + '<rect x="31" y="19" width="10" height="20" rx="2.8" fill="' + B + '"/>'
          + '<rect x="14.5" y="10" width="19" height="29" rx="3.8" fill="' + G + '"/>'
          + '<rect x="12.5" y="8.2" width="23" height="4.4" rx="2.2" fill="' + D + '"/>'
          + '<rect x="22.1" y="14.8" width="3.8" height="9.8" rx="1.4" fill="' + W + '"/>'
          + '<rect x="19.1" y="17.8" width="9.8" height="3.8" rx="1.4" fill="' + W + '"/>'
          + '<rect x="19.8" y="28.8" width="8.4" height="10.2" rx="2.2" fill="' + W + '" opacity="0.86"/>';

      // 门店院区：医疗院区大楼 + 主题色定位标记（彻底禁止商店/遮阳棚/购物袋）
      case 'branches':
        return '<rect x="6.5" y="17.5" width="9.5" height="19.5" rx="2.5" fill="' + B + '"/>'
          + '<rect x="30" y="17.5" width="9.5" height="19.5" rx="2.5" fill="' + B + '"/>'
          + '<rect x="13" y="10" width="20" height="27" rx="3.5" fill="' + G + '"/>'
          + '<rect x="11" y="8.2" width="24" height="4.4" rx="2.2" fill="' + D + '" opacity="0.9"/>'
          + '<rect x="5" y="34.8" width="36" height="4" rx="2" fill="' + D + '" opacity="0.55"/>'
          + '<rect x="21.1" y="14.4" width="3.8" height="9.4" rx="1.3" fill="' + W + '"/>'
          + '<rect x="18.3" y="17.2" width="9.4" height="3.8" rx="1.3" fill="' + W + '"/>'
          + '<rect x="18.2" y="26.8" width="9.6" height="8.5" rx="2" fill="' + W + '" opacity="0.74"/>'
          + '<rect x="8.8" y="21.5" width="2.8" height="2.8" rx="0.8" fill="' + W + '" opacity="0.82"/>'
          + '<rect x="8.8" y="27" width="2.8" height="2.8" rx="0.8" fill="' + W + '" opacity="0.82"/>'
          + '<rect x="34.2" y="21.5" width="2.8" height="2.8" rx="0.8" fill="' + W + '" opacity="0.82"/>'
          + '<path d="M35.5 23.2a6.8 6.8 0 0 0-6.8 6.8c0 4.8 6.8 11.2 6.8 11.2s6.8-6.4 6.8-11.2a6.8 6.8 0 0 0-6.8-6.8z" fill="' + pinColor + '" stroke="' + W + '" stroke-width="1.6"/>'
          + '<circle cx="35.5" cy="29.8" r="2.7" fill="' + W + '"/>';

      case 'profile':
        return '<path d="M8 12.5a3 3 0 0 1 3-3h10.5c2 0 2.5 1.2 2.5 2.5v25c-1-1.3-2.4-2-4.5-2H11a3 3 0 0 1-3-3v-19.5z" fill="' + G + '"/>'
          + '<path d="M40 12.5a3 3 0 0 0-3-3H26.5c-2 0-2.5 1.2-2.5 2.5v25c1-1.3 2.4-2 4.5-2H37a3 3 0 0 0 3-3v-19.5z" fill="' + B + '"/>'
          + '<rect x="19" y="15.5" width="10" height="12.5" rx="2.4" fill="' + W + '" opacity="0.92"/>'
          + '<rect x="22.8" y="18.2" width="2.4" height="7" rx="1" fill="' + D + '"/>'
          + '<rect x="20.5" y="20.5" width="7" height="2.4" rx="1" fill="' + D + '"/>';

      case 'navigation':
        return '<ellipse cx="24" cy="38.5" rx="12" ry="3.6" fill="' + B + '"/>'
          + '<path d="M24 8a12 12 0 0 0-12 12c0 8.2 12 18.2 12 18.2S36 28.2 36 20A12 12 0 0 0 24 8z" fill="' + G + '"/>'
          + '<circle cx="24" cy="19.5" r="4.8" fill="' + W + '"/>';

      case 'telephone':
        return '<path d="M13.5 10.5c1.8-1.2 4.3-.3 5.1 1.7l1.8 4.4c.6 1.5 0 3.2-1.4 4.1l-2 1.3a17 17 0 0 0 9 9l1.3-2c.9-1.4 2.6-2 4.1-1.4l4.4 1.8c2 .8 2.9 3.3 1.7 5.1l-1.7 2.5c-1.5 2.2-4.4 3.2-7 2.2-9.5-3.4-17.2-11.1-20.6-20.6-1-2.6 0-5.5 2.2-7l2.5-1.7z" fill="' + G + '"/>'
          + '<path d="M28.5 12.5a8.5 8.5 0 0 1 7.5 7.5" fill="none" stroke="' + D + '" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>'
          + '<path d="M28.5 7.8a13.5 13.5 0 0 1 12.2 12.2" fill="none" stroke="' + B + '" stroke-width="2.6" stroke-linecap="round"/>';

      case 'support':
        return '<path d="M11 26v-3a13 13 0 0 1 26 0v3" fill="none" stroke="' + G + '" stroke-width="3.8" stroke-linecap="round"/>'
          + '<rect x="8.2" y="22.5" width="6.5" height="12" rx="3.2" fill="' + G + '"/>'
          + '<rect x="33.3" y="22.5" width="6.5" height="12" rx="3.2" fill="' + G + '"/>'
          + '<path d="M36 33.5c0 4-3.2 6-8.5 6h-3" fill="none" stroke="' + D + '" stroke-width="2.6" stroke-linecap="round"/>'
          + '<rect x="21" y="37.4" width="6.2" height="4" rx="2" fill="' + D + '"/>';

      case 'chat':
        return '<rect x="16" y="19" width="24" height="17" rx="6" fill="' + B + '"/>'
          + '<rect x="8" y="11" width="27" height="19" rx="6.5" fill="' + G + '"/>'
          + '<path d="M13 30l-3.5 5 6.8-5z" fill="' + G + '"/>'
          + '<circle cx="15.8" cy="20.5" r="2.1" fill="' + W + '"/>'
          + '<circle cx="21.5" cy="20.5" r="2.1" fill="' + W + '"/>'
          + '<circle cx="27.2" cy="20.5" r="2.1" fill="' + W + '"/>';

      case 'review':
        return '<path d="M24 8.5l4.4 9.1 10 1.4-7.2 7 1.7 10L24 31.2 15.1 36l1.7-10-7.2-7 10-1.4z" fill="' + G + '" stroke="' + G + '" stroke-width="2.4" stroke-linejoin="round"/>'
          + '<circle cx="11" cy="34.5" r="2" fill="' + p.a + '"/>'
          + '<circle cx="37.5" cy="12" r="2.2" fill="' + p.a + '"/>';

      case 'bell':
        return '<path d="M24 9a11 11 0 0 0-11 11v7.5l-3.2 4.3a1.8 1.8 0 0 0 1.4 2.9h25.6a1.8 1.8 0 0 0 1.4-2.9L35 27.5V20A11 11 0 0 0 24 9z" fill="' + G + '"/>'
          + '<circle cx="24" cy="37.5" r="3.4" fill="' + D + '"/>'
          + '<rect x="22" y="6" width="4" height="4.5" rx="2" fill="' + D + '"/>';

      case 'news':
        return '<rect x="8" y="10" width="32" height="28" rx="6" fill="' + G + '"/>'
          + '<rect x="13" y="15" width="10" height="10" rx="2.5" fill="' + W + '" opacity="0.9"/>'
          + '<line x1="26.5" y1="17.2" x2="35" y2="17.2" stroke="' + W + '" stroke-width="2.5" stroke-linecap="round"/>'
          + '<line x1="26.5" y1="22.8" x2="35" y2="22.8" stroke="' + W + '" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>'
          + '<line x1="13" y1="30.5" x2="35" y2="30.5" stroke="' + W + '" stroke-width="2.5" stroke-linecap="round" opacity="0.85"/>';

      case 'video':
        return '<rect x="7" y="11" width="34" height="26" rx="7" fill="' + G + '"/>'
          + '<polygon points="20.5,18.2 31.2,24 20.5,29.8" fill="' + W + '"/>'
          + '<line x1="13" y1="32.5" x2="35" y2="32.5" stroke="' + W + '" stroke-width="2" stroke-linecap="round" opacity="0.55"/>'
          + '<circle cx="22" cy="32.5" r="2.2" fill="' + W + '"/>';

      case 'user':
        return '<circle cx="24" cy="16" r="8.2" fill="' + G + '"/>'
          + '<path d="M10.5 39.5c1.5-8.2 6.5-12.5 13.5-12.5s12 4.3 13.5 12.5a2.8 2.8 0 0 1-2.8 2.8H13.3a2.8 2.8 0 0 1-2.8-2.8z" fill="' + G + '"/>';

      case 'environment':
        return '<rect x="7.5" y="10.5" width="33" height="27" rx="6.5" fill="' + G + '"/>'
          + '<circle cx="31.5" cy="18.2" r="3.2" fill="' + W + '" opacity="0.92"/>'
          + '<path d="M11 33.5l8.2-10 6.5 6.8 4.8-4.5 6.5 7.7H11z" fill="' + W + '" opacity="0.88"/>';

      case 'accessible':
        return '<circle cx="23" cy="12" r="4.2" fill="' + G + '"/>'
          + '<path d="M22.5 18.5v9.5h9l3.2 8.5" fill="none" stroke="' + G + '" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M22.5 22h7" fill="none" stroke="' + D + '" stroke-width="3" stroke-linecap="round"/>'
          + '<path d="M27.5 32.5a8.8 8.8 0 1 1-9.2-9.2" fill="none" stroke="' + G + '" stroke-width="3.6" stroke-linecap="round"/>';

      case 'delivery':
        return '<path d="M12 14h18a3 3 0 0 1 3 3v16H12a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z" fill="' + G + '"/>'
          + '<path d="M33 20h5.5l3.5 5.2V33h-9V20z" fill="' + B + '"/>'
          + '<rect x="19.2" y="18.2" width="3.4" height="9" rx="1.2" fill="' + W + '"/>'
          + '<rect x="16.4" y="21" width="9" height="3.4" rx="1.2" fill="' + W + '"/>'
          + '<circle cx="16.5" cy="34.5" r="4" fill="' + D + '" stroke="' + W + '" stroke-width="1.6"/>'
          + '<circle cx="35.5" cy="34.5" r="4" fill="' + D + '" stroke="' + W + '" stroke-width="1.6"/>'
          + '<line x1="5" y1="20" x2="8" y2="20" stroke="' + B + '" stroke-width="2.4" stroke-linecap="round"/>'
          + '<line x1="4" y1="25" x2="7.5" y2="25" stroke="' + B + '" stroke-width="2.4" stroke-linecap="round"/>';

      case 'parking':
        return '<rect x="8.5" y="8.5" width="31" height="31" rx="9" fill="' + G + '"/>'
          + '<rect x="10" y="10" width="28" height="12" rx="6" fill="' + H + '" opacity="0.4"/>'
          + '<path d="M19.5 32.5V15.5h6.2a5.2 5.2 0 0 1 0 10.4h-6.2" fill="none" stroke="' + W + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'night-clinic':
      default:
        return '<path d="M30.5 11.5A13 13 0 1 0 36.5 31a10.5 10.5 0 0 1-6-19.5z" fill="' + G + '"/>'
          + '<rect x="29.5" y="14" width="3.2" height="9" rx="1.2" fill="' + D + '"/>'
          + '<rect x="26.6" y="16.9" width="9" height="3.2" rx="1.2" fill="' + D + '"/>';
    }
  }

  function renderLineBody(id, linePalette, gId) {
    var S = linePalette.stroke;
    var F = 'url(#' + gId + ')';
    var A = linePalette.accent;

    switch (id) {
      // 中医科：经典捣药臼与药杵（区别于中医内科的脉象本草徽章）
      case 'tcm':
        return '<path d="M10 24h28a14 14 0 0 1-28 0z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M17.5 38.2h13" stroke="' + S + '" stroke-width="2.2" stroke-linecap="round"/>'
          + '<path d="M27.5 24l6.2-12" stroke="' + S + '" stroke-width="2.5" stroke-linecap="round"/>'
          + '<path d="M21.5 23.5c-1-6-5.2-9.5-10-10 .9 5.5 4.6 9.2 10 10z" fill="' + F + '" stroke="' + S + '" stroke-width="1.9" stroke-linejoin="round"/>';

      // 中医内科：独立脉诊辨证 + 杏林本草圆章（不再与中医科共用相同药碗！）
      case 'tcm-internal':
        return '<circle cx="24" cy="24" r="14.5" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<polyline points="12.5,24.5 17.5,24.5 20.5,18.5 24,29.5 27.5,21.5 30.5,24.5 35.5,24.5" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M24 11c2.8-2.6 6.8-3 9.5-1.2-1.4 3.4-4.5 5.2-8.2 4.8" fill="' + A + '" opacity="0.28" stroke="' + S + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<circle cx="24" cy="34" r="1.6" fill="' + A + '"/>';

      case 'digestive':
        return '<path d="M22 10v5c0 3.5-2.5 5.5-5.5 5.8-4.8.5-7.5 4.5-7 9.2.6 5.5 5.5 8.5 11.5 8.5 7.5 0 14.5-5.5 15-13.8.4-6.8-3.8-11.2-9.5-11.2-1.8 0-3.2.5-4.5 1.3" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M11 33c-1.5 2-2 4.5-1.5 6.5" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>';

      case 'joints':
        return '<circle cx="24" cy="24" r="6.5" fill="' + F + '" opacity="0.85"/>'
          + '<path d="M20.5 9l4 9.5a3.5 3.5 0 0 0 6.5-1.2l-2.5-8.3" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M18 39l2.5-9.8a3.6 3.6 0 0 1 6.8.6L26 39" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<circle cx="17.5" cy="23.5" r="2.2" fill="' + A + '" opacity="0.78"/>';

      // 中医妇科：温润花瓣与女性侧影的简洁优雅组合（彻底去除生硬器官造型！）
      case 'gyn':
        return '<path d="M24 38.5C15.5 37 10 30.8 10.2 22.8c4.6.4 8.2 2.5 10.6 6" fill="' + F + '" stroke="' + S + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M24 38.5C32.5 37 38 30.8 37.8 22.8c-4.6.4-8.2 2.5-10.6 6" fill="' + F + '" stroke="' + S + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M24 9.5c5.8 3.6 8.5 9.8 6.8 16.5-1.4 5.5-4.4 9.8-6.8 12.5-2.4-2.7-5.4-7-6.8-12.5-1.7-6.7 1-12.9 6.8-16.5z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<circle cx="24" cy="20.5" r="3.6" fill="#FFFFFF" stroke="' + S + '" stroke-width="1.9"/>'
          + '<path d="M19.5 31.5c1.2-3.4 3-5 4.5-5s3.3 1.6 4.5 5" fill="none" stroke="' + A + '" stroke-width="2.1" stroke-linecap="round"/>';

      case 'children':
        return '<circle cx="24" cy="25.5" r="12" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M10 24.5a2.5 2.5 0 0 0 2 2.5M38 24.5a2.5 2.5 0 0 1-2 2.5" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M23.5 13.5c.8-3.8 4.8-4.5 5.5-1.8" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<circle cx="19.5" cy="24.5" r="1.5" fill="' + S + '"/><circle cx="28.5" cy="24.5" r="1.5" fill="' + S + '"/>'
          + '<path d="M20.2 30c2 2 5.6 2 7.6 0" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>';

      case 'sleep':
        return '<path d="M24 11a12 12 0 1 0 10.5 17.5A9.5 9.5 0 0 1 24 11z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M22 36.5h13a4.5 4.5 0 0 0 .5-8.9A6 6 0 0 0 24.2 26a4.5 4.5 0 0 0-2.2 10.5z" fill="#FFFFFF" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>';

      case 'lungs':
        return '<path d="M24 10v16M24 20l-6 4M24 20l6 4" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M20 17c-5.5 1-10.5 7.5-10.5 15.5 0 3.2 2.2 4.8 5.2 4.2 3-.6 5.3-2.5 5.3-5.2V17z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M28 17c5.5 1 10.5 7.5 10.5 15.5 0 3.2-2.2 4.8-5.2 4.2-3-.6-5.3-2.5-5.3-5.2V17z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>';

      case 'ent':
        return '<path d="M17.5 18.5a8.5 8.5 0 0 1 16.5 2.5c0 4.8-3 7.5-4.8 11.2-1.4 3-3.2 5.3-6.2 5.3-2.8 0-4.8-2-4.8-4.6" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M21 19a4.8 4.8 0 0 1 8.5 2.5c0 2.6-2 4.2-3.5 5.8-.8.9-1.2 2.2-2.5 2.2" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>';

      case 'cardiac':
        return '<path d="M24 38.5S10 30.2 10 19.5a8 8 0 0 1 14-5.2A8 8 0 0 1 38 19.5c0 10.7-14 19-14 19z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<polyline points="14.5,24 19.5,24 22,19 25.5,28.5 28,24 33.5,24" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'metabolic':
        return '<path d="M24 9.5C18 18 13 23.2 13 29a11 11 0 0 0 22 0c0-5.8-5-11-11-19.5z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M24 24.5v8M20 28.5h8" stroke="' + A + '" stroke-width="2.4" stroke-linecap="round"/>';

      case 'skin':
        return '<rect x="9" y="25" width="30" height="12" rx="3" fill="' + F + '"/>'
          + '<path d="M9 22h30M9 28.5h30M9 35.5h30" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M24 28c0-6.5 1.8-13 5.2-17.5" fill="none" stroke="' + S + '" stroke-width="2.4" stroke-linecap="round"/>'
          + '<circle cx="24" cy="30" r="2.2" fill="' + S + '"/>';

      case 'eyes':
        return '<path d="M8.5 24C12.5 16.5 18 13.5 24 13.5S35.5 16.5 39.5 24C35.5 31.5 30 34.5 24 34.5S12.5 31.5 8.5 24z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<circle cx="24" cy="24" r="6" fill="' + A + '" opacity="0.65" stroke="' + S + '" stroke-width="1.9"/>'
          + '<circle cx="24" cy="24" r="2.4" fill="' + S + '"/>';

      case 'dental':
        return '<path d="M16 12c-3.5 0-6 3-6 7 0 4.5 1.8 7.5 2.8 12.2.8 3.8 2 6.8 4 6.8 1.8 0 2.5-2.5 3.6-5.5.8-2 2.4-2 3.6-2s2.8 0 3.6 2c1.1 3 1.8 5.5 3.6 5.5 2 0 3.2-3 4-6.8 1-4.7 2.8-7.7 2.8-12.2 0-4-2.5-7-6-7-2.4 0-4.2 1.2-6 1.2S18.4 12 16 12z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>';

      case 'kidney':
        return '<path d="M18.5 14c-5 0-8.5 4.2-8.5 9.5s3.2 9.5 7.5 9.5c2.2 0 3.5-1.5 3.5-3.8 0-1.6-1.2-2.6-1.2-4.2 0-1.8 1.6-2.8 1.6-5.2 0-3.2-1-5.8-2.9-5.8z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M29.5 14c5 0 8.5 4.2 8.5 9.5s-3.2 9.5-7.5 9.5c-2.2 0-3.5-1.5-3.5-3.8 0-1.6 1.2-2.6 1.2-4.2 0-1.8-1.6-2.8-1.6-5.2 0-3.2 1-5.8 2.9-5.8z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M21 25.5c1 2.2 1.5 5.5 1.5 12M27 25.5c-1 2.2-1.5 5.5-1.5 12" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>';

      case 'rehab':
        return '<circle cx="27" cy="12" r="4" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M14 23l6.5-3.5 5.5 2 5-3.5M23.5 21.5L21 29.5l6.5 4 2.5 5.5M21 29.5l-6.5 4.5-2.5 4.5" fill="none" stroke="' + S + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'pain':
        return '<polygon points="26,10 17,25 24,25 21.5,38 31.5,22 24.5,22" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M13 18a11 11 0 0 0 0 12M9.5 15a16 16 0 0 0 0 18M35 18a11 11 0 0 1 0 12M38.5 15a16 16 0 0 1 0 18" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>';

      case 'general-med':
        return '<path d="M14 11v9a7 7 0 0 0 14 0v-9" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M21 27v4a6 6 0 0 0 12 0v-4.5" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<circle cx="33" cy="23.5" r="3.8" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>';

      case 'acupuncture':
        return '<path d="M9 35.5c7-3 15-3 22 0 3 1.2 6 1.2 8 0" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<line x1="21" y1="12" x2="15.5" y2="33.5" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<line x1="33" y1="13" x2="27.5" y2="34.5" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<rect x="19" y="10" width="4" height="8" rx="2" transform="rotate(14 21 14)" fill="' + F + '" stroke="' + S + '" stroke-width="1.9"/>'
          + '<rect x="31" y="11" width="4" height="8" rx="2" transform="rotate(14 33 15)" fill="' + F + '" stroke="' + S + '" stroke-width="1.9"/>';

      case 'moxa':
        return '<rect x="13" y="21" width="23" height="7" rx="3.2" transform="rotate(-42 24.5 24.5)" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M16 17c-1.5-2.5 1-4.8-.5-7M21.5 15c-1.5-2.5 1-4.8-.5-7" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>'
          + '<circle cx="15.2" cy="32.5" r="2.4" fill="' + A + '"/>';

      case 'cupping':
        return '<path d="M15 35c-2.8-3.8-3.8-8.8-2-14.2 1.8-5.4 5.8-8.8 11-8.8s9.2 3.4 11 8.8c1.8 5.4.8 10.4-2 14.2H15z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<rect x="13" y="34.5" width="22" height="4" rx="2" fill="#FFFFFF" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M21 12v-2.2a3 3 0 0 1 6 0V12" fill="none" stroke="' + S + '" stroke-width="2.1"/>';

      case 'massage':
        return '<path d="M9 34c6-4 13-4 18 0 4 3 8 3 12 0" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M15 26l6-6.5c2.2-2.2 5-3 9-2.5l5.5.8-5.5 6.8c-2 2.4-4.8 3.4-8.2 3.4H16.5a1.5 1.5 0 0 1-1.5-2z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>';

      case 'pediatric-care':
        return '<circle cx="24" cy="19.5" r="6.8" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<circle cx="21.8" cy="19" r="1.2" fill="' + S + '"/><circle cx="26.2" cy="19" r="1.2" fill="' + S + '"/>'
          + '<path d="M22 22.4c1.2 1.1 2.8 1.1 4 0" fill="none" stroke="' + S + '" stroke-width="1.8" stroke-linecap="round"/>'
          + '<path d="M10 24c0 6.5 4.2 11.5 10.5 13M38 24c0 6.5-4.2 11.5-10.5 13" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M10 24c2.8 1 4.8 3.5 6.5 7.5M38 24c-2.8 1-4.8 3.5-6.5 7.5" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>';

      case 'guasha':
        return '<path d="M13.5 29.5c-2.2-3 0-7.2 3.8-9.2 4.5-2.4 7.5-7.2 12.2-7.8 4.2-.5 7.5 3.2 6.8 8.2-.8 5.8-4.5 11.2-10.8 12.2-4.8.8-9.8-.4-12-3.4z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M23 36.5c4.5 0 9.5-1.5 13.5-4.5M28 39.5c3.5-.4 7-1.8 9.8-4" fill="none" stroke="' + S + '" stroke-width="1.9" stroke-linecap="round"/>';

      case 'plaster':
        return '<rect x="11" y="11" width="26" height="26" rx="5.5" fill="#FFFFFF" stroke="' + S + '" stroke-width="2.1"/>'
          + '<circle cx="24" cy="24" r="6.8" fill="' + F + '" stroke="' + S + '" stroke-width="2"/>'
          + '<g fill="' + A + '" opacity="0.7"><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="32.5" cy="15.5" r="1.2"/><circle cx="15.5" cy="32.5" r="1.2"/><circle cx="32.5" cy="32.5" r="1.2"/></g>';

      case 'steam':
        return '<path d="M11 23h26l-2.5 13.5a2.5 2.5 0 0 1-2.5 2H16a2.5 2.5 0 0 1-2.5-2L11 23z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<line x1="12" y1="29" x2="36" y2="29" stroke="' + S + '" stroke-width="1.9"/>'
          + '<path d="M18 18c-1.2-2.2 1.2-4.2 0-6.5M24 17.5c-1.2-2.2 1.2-4.2 0-6.5M30 18c-1.2-2.2 1.2-4.2 0-6.5" fill="none" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>';

      case 'decoction':
        return '<path d="M14 21h18a9 9 0 0 1 0 16H17a9 9 0 0 1-3-16z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M17 21c0-3 2.5-5 6-5s6 2 6 5" fill="none" stroke="' + S + '" stroke-width="2.1"/>'
          + '<circle cx="23" cy="14" r="2" fill="' + S + '"/>'
          + '<path d="M32 23.5l6.5-2.5M14 24c-3.5 0-5 2-5 4.5s1.5 4.5 4.5 4.5" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>';

      case 'pharmacy':
        return '<rect x="10" y="11" width="28" height="26" rx="4" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<line x1="24" y1="11" x2="24" y2="37" stroke="' + S + '" stroke-width="2"/>'
          + '<line x1="10" y1="24" x2="38" y2="24" stroke="' + S + '" stroke-width="2"/>'
          + '<circle cx="17" cy="17.5" r="1.8" fill="' + S + '"/><circle cx="31" cy="17.5" r="1.8" fill="' + S + '"/>'
          + '<circle cx="17" cy="30.5" r="1.8" fill="' + S + '"/><circle cx="31" cy="30.5" r="1.8" fill="' + S + '"/>';

      // 治未病本草：双叶舒展 + 调和弧线
      case 'herb':
        return '<path d="M23 36.5c-1.2-10-6.5-16.5-12-17.5 1 10 6 16.5 12 17.5z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M23.5 36.5c1.5-12 7.5-20 15.2-21.8-1.2 12-7 19.8-15.2 21.8z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M23.2 36.5V26.5M14 39.5c5-1.5 15-1.5 20 0" stroke="' + A + '" stroke-width="2.1" stroke-linecap="round"/>';

      case 'formula':
        return '<path d="M13 10h16l7 7v21a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<line x1="16" y1="18" x2="26" y2="18" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>'
          + '<line x1="16" y1="24" x2="24" y2="24" stroke="' + S + '" stroke-width="2" stroke-linecap="round"/>'
          + '<path d="M23 34c1-5 5-8 10-8-1 5-4.5 8-10 8z" fill="#FFFFFF" stroke="' + S + '" stroke-width="1.9" stroke-linejoin="round"/>';

      case 'herbal-bath':
        return '<path d="M11 23h26l-3 14H14l-3-14z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<line x1="17" y1="23" x2="18" y2="37" stroke="' + S + '" stroke-width="1.6"/>'
          + '<line x1="24" y1="23" x2="24" y2="37" stroke="' + S + '" stroke-width="1.6"/>'
          + '<line x1="31" y1="23" x2="30" y2="37" stroke="' + S + '" stroke-width="1.6"/>'
          + '<path d="M24 22c1.2-6 5.5-10 11-11-1.2 6-5.2 10-11 11z" fill="' + F + '" stroke="' + S + '" stroke-width="1.9" stroke-linejoin="round"/>'
          + '<path d="M16 17c1-2.5 2.2-4 3.5-5" stroke="' + A + '" stroke-width="2.1" stroke-linecap="round"/>';

      case 'insurance':
        return '<path d="M24 9l13 5.2v9.8c0 8.2-5.5 14.2-13 16.8C16.5 38.2 11 32.2 11 24v-9.8L24 9z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M18.5 24.2l3.8 3.8 7.5-7.8" fill="none" stroke="' + S + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';

      case 'packing':
        return '<path d="M13 17h22l2 20a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 11 37l2-20z" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linejoin="round"/>'
          + '<path d="M18 17v-3a6 6 0 0 1 12 0v3" fill="none" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M21 32c.8-4.5 3.6-7.2 7.5-7.8-.8 4.4-3.4 7.2-7.5 7.8z" fill="#FFFFFF" stroke="' + S + '" stroke-width="1.9" stroke-linejoin="round"/>';

      case 'pulse':
        return '<path d="M9 28.5l8.5-3.5c3-1.2 6.5-.5 9.5 1.2l7.5 4.2a2.6 2.6 0 0 1-2.5 4.5l-7-3.5-8.5 2.5" fill="' + F + '" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M39 18.5l-9.5-2.5c-3-.8-6 .5-8 2.8l-3 3.4" fill="none" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<path d="M23 21.5l3-3.5M26.5 22.8l3-3.5" stroke="' + A + '" stroke-width="2" stroke-linecap="round"/>';

      case 'weekend-clinic':
      default:
        return '<rect x="10" y="13" width="28" height="24" rx="4.5" fill="' + F + '" stroke="' + S + '" stroke-width="2.1"/>'
          + '<path d="M17 9.5v6M31 9.5v6M10 20.5h28" stroke="' + S + '" stroke-width="2.1" stroke-linecap="round"/>'
          + '<circle cx="24" cy="28.8" r="4" fill="#FFFFFF" stroke="' + A + '" stroke-width="2.1"/>';
    }
  }

  function renderSvg(id, sizeOrOpts, themeOrClass) {
    var item = BY_ID[id] || BY_ID.tcm;
    var isObj = Boolean(sizeOrOpts && typeof sizeOrOpts === 'object');
    var sz = isObj ? (Number(sizeOrOpts.size) || 32) : (Number(sizeOrOpts) || 32);
    var themeIdArg = isObj ? sizeOrOpts.themeId : '';
    var customColArg = isObj ? sizeOrOpts.customColor : '';
    var clsName = isObj ? (sizeOrOpts.className || '') : '';

    if (typeof themeOrClass === 'string' && themeOrClass) {
      if (THEME_PALETTES[themeOrClass] || themeOrClass === 'custom' || /^#[0-9a-fA-F]{6}$/.test(themeOrClass)) {
        themeIdArg = themeOrClass;
      } else {
        clsName = themeOrClass;
      }
    }

    var tp = getThemeTokens(themeIdArg, customColArg);
    var cls = clsName ? (' class="' + clsName + '"') : '';
    uidCounter += 1;
    var tag = 'mi_' + tp.id + '_' + uidCounter + '_';
    var dataAttrs = ' data-mi-id="' + item.id + '" data-mi-theme="' + tp.id + '"';

    if (item.style === 'soft') {
      var p = tp.soft[item.slot] || tp.soft.p1;
      return '<svg' + cls + dataAttrs + ' width="' + sz + '" height="' + sz + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">'
        + getDefsSoft(p, tag + 'g', tag + 'b', tag + 'h')
        + renderSoftBody(item.id, p, tp, tag + 'g', tag + 'b', tag + 'h')
        + '</svg>';
    }
    return '<svg' + cls + dataAttrs + ' width="' + sz + '" height="' + sz + '" viewBox="0 0 48 48" fill="none" aria-hidden="true">'
      + getDefsLine(tp.line, tag + 'l')
      + renderLineBody(item.id, tp.line, tag + 'l')
      + '</svg>';
  }

  function suggestIconForDepartment(deptName) {
    var n = String(deptName || '');
    if (n.indexOf('妇') > -1) return 'gyn';
    if (n.indexOf('儿') > -1) return 'children';
    if (n.indexOf('针灸') > -1 || n.indexOf('针刺') > -1) return 'acupuncture';
    if (n.indexOf('推拿') > -1) return 'massage';
    if (n.indexOf('骨') > -1 || n.indexOf('伤') > -1) return 'joints';
    if (n.indexOf('康复') > -1) return 'rehab';
    if (n.indexOf('痛') > -1) return 'pain';
    if (n.indexOf('脾胃') > -1 || n.indexOf('消化') > -1 || n.indexOf('肝胆') > -1) return 'digestive';
    if (n.indexOf('呼吸') > -1 || n.indexOf('肺') > -1) return 'lungs';
    if (n.indexOf('心') > -1) return 'cardiac';
    if (n.indexOf('睡') > -1 || n.indexOf('情志') > -1 || n.indexOf('神') > -1 || n.indexOf('脑') > -1) return 'sleep';
    if (n.indexOf('皮') > -1) return 'skin';
    if (n.indexOf('眼') > -1) return 'eyes';
    if (n.indexOf('口') > -1 || n.indexOf('牙') > -1) return 'dental';
    if (n.indexOf('耳') > -1 || n.indexOf('鼻') > -1 || n.indexOf('咽') > -1 || n.indexOf('五官') > -1) return 'ent';
    if (n.indexOf('泌尿') > -1 || n.indexOf('肾') > -1) return 'kidney';
    if (n.indexOf('内分泌') > -1 || n.indexOf('代谢') > -1 || n.indexOf('糖') > -1) return 'metabolic';
    if (n.indexOf('治未病') > -1 || n.indexOf('预防保健') > -1 || n.indexOf('调理') > -1) return 'herb';
    if (n.indexOf('外治') > -1) return 'cupping';
    if (n.indexOf('中西医结合') > -1 || n.indexOf('全科') > -1) return 'general-med';
    if (n.indexOf('内科') > -1) return 'tcm-internal';
    return 'tcm';
  }

  function getGroups() {
    return ['预约就诊', '机构与便民', '专科与方向', '中医技术与服务'];
  }

  function normalizeGroupFilter(grp) {
    if (!grp || grp === 'all' || grp === '全部') return 'all';
    if (grp === 'home') return '预约就诊';
    if (grp === 'dept') return '专科与方向';
    return grp;
  }

  function list() {
    return CATALOG.slice();
  }

  function get(id) {
    return BY_ID[id] || null;
  }

  function search(kw, grp) {
    var q = String(kw || '').trim().toLowerCase();
    var targetGrp = normalizeGroupFilter(grp);
    return CATALOG.filter(function (it) {
      if (targetGrp !== 'all' && it.group !== targetGrp) return false;
      if (q) {
        var hay = (it.label + ' ' + it.group + ' ' + it.id + ' ' + (it.tags || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  var groupsMeta = getGroups().map(function (g) {
    return { id: g, label: g };
  });

  function openPickerModal(opts) {
    var cfg = opts || {};
    var selectedId = cfg.selectedId || '';
    var activeGroup = normalizeGroupFilter(cfg.defaultGroup || 'all');
    var themeId = cfg.themeId || resolveActiveThemeKey();
    var customColor = cfg.customColor || '';
    var keyword = '';

    function esc(s) { return window.AppUI ? window.AppUI.esc(s) : String(s == null ? '' : s); }

    var tp = getThemeTokens(themeId, customColor);
    var subHost = cfg.nested ? document.createElement('div') : null;

    var modalInnerHtml = '<div class="mi-picker-wrap">'
      + '  <div class="mi-picker-toolbar">'
      + '    <input type="text" class="form-control rect" id="miSearchInput" placeholder="搜索图标名称或功能（如 妇科、预约、院区、针刺）" style="flex:1;">'
      + '    <span style="font-size:12px;color:#64748B;white-space:nowrap;">当前配色：' + esc(tp.name) + ' · 共 ' + CATALOG.length + ' 款</span>'
      + '  </div>'
      + '  <div class="mi-picker-tabs" id="miPickerTabs"></div>'
      + '  <div class="mi-picker-grid" id="miPickerGrid"></div>'
      + '</div>';

    function closePicker() {
      if (subHost && subHost.parentNode) {
        subHost.parentNode.removeChild(subHost);
      } else if (window.AppUI) {
        window.AppUI.closeModal(true);
      }
    }

    if (subHost) {
      subHost.className = 'modal-backdrop open';
      subHost.style.zIndex = '1260';
      subHost.innerHTML = '<div class="admin-modal modal-lg" role="dialog" aria-modal="true">'
        + '<div class="modal-header"><h3 class="modal-title">' + esc(cfg.title || ('选择医疗图标（共 ' + CATALOG.length + ' 款）')) + '</h3><button type="button" class="modal-close-btn" id="miSubCloseBtn">×</button></div>'
        + '<div class="modal-body">' + modalInnerHtml + '</div>'
        + '<div class="modal-footer"><button type="button" class="btn btn-outline" id="miSubCancelBtn">取消</button>'
        + '<button type="button" class="btn btn-primary" id="miConfirmBtn" ' + (!selectedId ? 'disabled' : '') + '>确定使用</button></div>'
        + '</div>';
      document.body.appendChild(subHost);
      subHost.querySelector('#miSubCloseBtn').addEventListener('click', closePicker);
      subHost.querySelector('#miSubCancelBtn').addEventListener('click', closePicker);
    } else {
      window.AppUI.openModal({
        title: cfg.title || ('选择医疗图标（共 ' + CATALOG.length + ' 款）'),
        size: 'lg',
        trackDirty: false,
        body: modalInnerHtml,
        footer: '<button type="button" class="btn btn-outline" data-close-modal="1">取消</button>'
          + '<button type="button" class="btn btn-primary" id="miConfirmBtn" ' + (!selectedId ? 'disabled' : '') + '>确定使用</button>'
      });
    }

    var scopeRoot = subHost || document;

    function draw() {
      var tabsEl = scopeRoot.querySelector('#miPickerTabs');
      var gridEl = scopeRoot.querySelector('#miPickerGrid');
      if (!tabsEl || !gridEl) return;
      var groups = getGroups();
      tabsEl.innerHTML = '<button type="button" class="mi-picker-tab' + (activeGroup === 'all' ? ' active' : '') + '" data-mi-group="all">全部 (' + CATALOG.length + ')</button>'
        + groups.map(function (g) {
          var cnt = CATALOG.filter(function (x) { return x.group === g; }).length;
          return '<button type="button" class="mi-picker-tab' + (activeGroup === g ? ' active' : '') + '" data-mi-group="' + esc(g) + '">' + esc(g) + ' (' + cnt + ')</button>';
        }).join('');

      var matched = search(keyword, activeGroup);

      gridEl.innerHTML = matched.length ? matched.map(function (it) {
        var active = it.id === selectedId;
        var selStyle = active
          ? (' style="border-color:' + tp.selectedBorder + ';background:' + tp.selectedBg + ';"')
          : '';
        return '<button type="button" class="mi-picker-card' + (active ? ' selected' : '') + '" data-mi-pick="' + esc(it.id) + '" title="' + esc(it.label) + '"' + selStyle + '>'
          + '<span class="mi-picker-svg" style="background:' + tp.tileBg + ';border-radius:10px;">' + renderSvg(it.id, { size: 34, themeId: themeId, customColor: customColor }) + '</span>'
          + '<span class="mi-picker-lbl">' + esc(it.label) + '</span>'
          + '</button>';
      }).join('') : '<div class="mi-picker-empty">未找到匹配的医疗图标</div>';

      var confirmBtn = scopeRoot.querySelector('#miConfirmBtn');
      if (confirmBtn) confirmBtn.disabled = !selectedId;

      tabsEl.querySelectorAll('[data-mi-group]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeGroup = normalizeGroupFilter(this.getAttribute('data-mi-group'));
          draw();
        });
      });
      gridEl.querySelectorAll('[data-mi-pick]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedId = this.getAttribute('data-mi-pick');
          draw();
        });
        btn.addEventListener('dblclick', function () {
          selectedId = this.getAttribute('data-mi-pick');
          if (typeof cfg.onSelect === 'function') cfg.onSelect(selectedId, BY_ID[selectedId]);
          closePicker();
        });
      });
    }

    draw();
    var searchEl = scopeRoot.querySelector('#miSearchInput');
    if (searchEl) {
      if (subHost) {
        searchEl.addEventListener('input', function () {
          keyword = this.value;
          draw();
        });
      } else {
        window.AppUI.bindSearchInput(searchEl, function (val) {
          keyword = val;
          draw();
        });
      }
    }
    var okBtn = scopeRoot.querySelector('#miConfirmBtn');
    if (okBtn) {
      okBtn.addEventListener('click', function () {
        if (!selectedId) return;
        if (typeof cfg.onSelect === 'function') cfg.onSelect(selectedId, BY_ID[selectedId]);
        closePicker();
      });
    }
  }

  return {
    CATALOG: CATALOG,
    BY_ID: BY_ID,
    THEME_PALETTES: THEME_PALETTES,
    groups: groupsMeta,
    list: list,
    get: get,
    search: search,
    getGroups: getGroups,
    getThemeTokens: getThemeTokens,
    renderSvg: renderSvg,
    suggestIconForDepartment: suggestIconForDepartment,
    openPickerModal: openPickerModal
  };
})();
