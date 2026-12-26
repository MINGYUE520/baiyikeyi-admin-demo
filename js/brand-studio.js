/* 机构品牌生成器。沿用六款模板 ID，品牌配色独立于小程序装修。 */
window.BrandStudio = (function () {
  'use strict';
  const TEMPLATES = [
    { id: 'seal_roundel', name: '莲心圆印', desc: '本草三瓣与圆印' },
    { id: 'calabash', name: '悬壶济世', desc: '葫芦、藤叶与丝带' },
    { id: 'apricot_gold', name: '杏林花开', desc: '五瓣杏花与花蕊' },
    { id: 'modern_crest', name: '仁心现代', desc: '医疗盾徽与叶脉十字' },
    { id: 'ink_mountain', name: '本草山林', desc: '远山、旭日与水纹' },
    { id: 'square_seal', name: '方印篆韵', desc: '回纹方印，适合二至四字简称' }
  ];
  const BANNER_STYLES = [
    { id: 'herb', name: '本草留白' },
    { id: 'cloud', name: '云影居中' },
    { id: 'row', name: '清新横排' }
  ];
  // 与修正包 byky-brand-light.js 同源的色板、文字层和背景合成。
  const colors=[
    {id:'dew',name:'水玉青',bg:'#EEFBFA',mist:'#C5EFEC',ink:'#124F56',secondary:'#17686A',accent:'#118582'},
    {id:'sky',name:'晴空蓝',bg:'#F2F9FF',mist:'#CDE6FF',ink:'#1A4878',secondary:'#245C96',accent:'#3279BE'},
    {id:'bamboo',name:'竹露绿',bg:'#F4FBF4',mist:'#D2EFDE',ink:'#225645',secondary:'#2D6D53',accent:'#328562'},
    {id:'apricot',name:'杏花橙',bg:'#FFFAF3',mist:'#FFE4C5',ink:'#764126',secondary:'#934B20',accent:'#C2692C'},
    {id:'blossom',name:'海棠粉',bg:'#FFF6F7',mist:'#FFDCE3',ink:'#833745',secondary:'#A7435A',accent:'#C6536A'}
  ]
  const template = id => TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
  const clean = text => String(text || '').trim().replace(/\s+/g, ' ');

  // 同一套矢量图形用于标志、缩略图与轮播透明图层。
  function drawSign(g, id, x, y, size, ink) {
    g.save();
    g.translate(x, y);
    g.scale(size / 200, size / 200);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = ink;
    function path(d, width) {
      const shape = new Path2D(d);
      if (width) { g.lineWidth = width; g.stroke(shape); }
      else g.fill(shape, 'evenodd');
    }
    function dot(x, y, r) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    if (id === 'calabash') {
      path('M0 -65 C-36 -65 -46 -27 -22 -6 Q-15 1 -34 12 C-82 36 -54 88 0 88 C54 88 82 36 34 12 Q15 1 22 -6 C46 -27 36 -65 0 -65Z', 8);
      path('M-28 -2 Q0 5 28 -2 M0 -65 Q-4 -86 18 -94', 7);
      path('M-11 -73 Q-39 -72 -46 -91 Q-19 -94 -11 -73 M-3 8 Q-12 33 -37 36 Q-33 15 -3 8 M5 8 Q29 23 17 52 Q-3 37 5 8');
    } else if (id === 'apricot_gold') {
      g.translate(0, 4);
      for (let i = 0; i < 5; i++) {
        path('M-10 -26 C-42 -38 -47 -78 -17 -87 Q-6 -90 0 -83 Q6 -90 17 -87 C47 -78 42 -38 10 -26', 7.4);
        path('M0 -23 L-3 -51 H3Z');
        dot(0, -52, 5.2);
        g.rotate(Math.PI * 2 / 5);
      }
      dot(0, 0, 14);
    } else if (id === 'modern_crest') {
      path('M0 -86 L72 -56 V4 C72 52 34 78 0 91 C-34 78 -72 52 -72 4 V-56 Z', 8);
      path('M-8 -44 H8 Q14 -44 14 -38 V-16 H36 Q42 -16 42 -10 V6 Q42 12 36 12 H14 V34 Q14 40 8 40 H-8 Q-14 40 -14 34 V12 H-36 Q-42 12 -42 6 V-10 Q-42 -16 -36 -16 H-14 V-38 Q-14 -44 -8 -44 Z M-6 10 Q-10 -7 12 -13 Q12 5 -6 10');
    } else if (id === 'ink_mountain') {
      path('M-88 5 A88 88 0 1 1 88 5 M-78 40 Q0 136 78 40', 7.2);
      dot(27, -37, 14.4);
      path('M-93 26 Q-62 18 -26 -30 Q-22 -36 -17 -30 Q13 10 61 33 M5 -6 Q17 -17 27 -15 Q68 19 93 26 M-58 33 Q-37 23 -21 0', 9);
      path('M-27 43 Q-11 37 0 24 M-8 57 Q6 48 14 39', 7);
    } else if (id === 'square_seal') {
      // 轮播图保留回纹，避免再次排入简称。
      path('M-62 -84 H62 Q84 -84 84 -62 V62 Q84 84 62 84 H-62 Q-84 84 -84 62 V-62 Q-84 -84 -62 -84Z', 10);
      for (let i = 0; i < 4; i++) {
        path('M-16 -54 H-54 V-16 H-16 V-30 H-31', 10);
        g.rotate(Math.PI / 2);
      }
    } else {
      path('M-87 0 A87 87 0 1 1 87 0 A87 87 0 1 1 -87 0', 7);
      path('M0 32 C-33 3 -28 -35 0 -60 C28 -35 33 3 0 32Z', 7);
      path('M-31 -26 Q-44 -33 -57 -32 Q-56 9 -22 21 M31 -26 Q44 -33 57 -32 Q56 9 22 21 M-50 32 Q0 69 50 32', 7);
      path('M0 13 Q-15 -9 0 -36 Q15 -9 0 13');
    }
    g.restore();
  }

  const chars=s=>Array.from((s||'').trim())
  const serif='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif'
  const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
  function label(g,s,x,y,maxWidth,sz,color,align='center',isTitle=true,tracking=0){
   if(!s)return
   g.save()
   g.textAlign=align
   g.textBaseline='alphabetic'
   g.fillStyle=color
   const setFont=()=>{ g.font=(isTitle?'bold ':'400 ')+sz+'px '+(isTitle?serif:sans);g.letterSpacing=tracking+'px' }
   setFont()
   while(sz>14&&g.measureText(s).width>maxWidth){sz-=1;setFont()}
   const m=g.measureText(s)
   g.fillText(s,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,maxWidth)
   g.restore()
  }
  function fit(g,rows,width,size,tracking){
   g.save();g.letterSpacing=tracking+'px'
   while(size>18){
    g.font='bold '+size+'px '+serif
    if(rows.every(t=>g.measureText(t).width<=width))break
    size--
   }
   g.restore()
   return size
  }

  function imageFit(g,img,x,y,w,h){
   let k=Math.min(w/img.width,h/img.height)
   const iw=k*img.width,ih=k*img.height
   g.drawImage(img,x-iw/2,y-ih/2,iw,ih)
  }
  function symbol(g,o,p,x,y,w,h=w){
   if(o.own)imageFit(g,o.own,x,y,w,h)
   else (o.drawSign||drawSign)(g,o.mark,x,y,Math.min(w,h),p.accent)
  }
  function grad(g,x1,y1,x2,y2,stops){
   let v=g.createLinearGradient(x1,y1,x2,y2)
   stops.forEach(([t,c])=>v.addColorStop(t,c))
   return v
  }
  function begin(g,w,h,o){
   const p=colors.find(c=>c.id===o.palette)||colors[0]
   g.save();g.setTransform(g.canvas.width/w,0,0,g.canvas.height/h,0,0)
   g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   g.fillStyle=grad(g,0,0,w*.75,h,[[0,p.mist],[.54,p.bg],[1,'#FFFFFF']]);g.fillRect(0,0,w,h)
   return p
  }

  // 控制行长，依次优先机构后缀、词语分界和均衡分行。整组标题共用同一字号。
  const suffixes = ['中西医结合门诊部','中西医结合诊所','社区卫生服务中心','中医门诊部','综合门诊部','中医医院','中医诊所','国医馆','中医馆','门诊部','卫生院','诊所'];
  function lines(text, limit) {
    const a = chars(text);
    if (a.length <= limit) return [a.join('')];
    const rows = [];
    const count = Math.min(4, Math.max(2, Math.ceil(a.length / (limit * 1.25))));
    for (let left = count; left > 1; left--) {
      let n = Math.ceil(a.length / left);
      if (left === 2) {
        const suffix = suffixes.find(s => a.join('').endsWith(s) && Math.abs(a.length - s.length * 2) <= 4);
        if (suffix) n = a.length - suffix.length;
      }
      const boundary = a.findIndex((ch, i) => i >= n - 2 && i <= n + 2 && /[\s（(]/.test(ch));
      if (boundary > 1 && boundary < a.length - 1) n = boundary;
      if (/^[），)、·。]/.test(a[n])) n++;
      rows.push(a.splice(0, n).join('').trim());
    }
    rows.push(a.join('').trim());
    return rows;
  }

  function logo(g, o) {
    const p = begin(g, 1024, 1024, o);
    const name = clean(o.short) || clean(o.name);
    const n = chars(name).length;
    if (o.only || !name) {
      symbol(g, o, p, 512, 512, 730);
    } else if (o.mark === 'square_seal' && !o.own) {
      const rows = lines(name, n === 4 ? 2 : 5);
      const gap = n <= 4 ? 28 : 6;
      const size = fit(g, rows, 612, Math.min(266, Math.floor(548 / rows.length)), gap);
      g.lineWidth = 22;
      g.strokeStyle = p.accent;
      g.beginPath();
      g.roundRect(145, 145, 734, 734, 76);
      g.stroke();
      rows.forEach((row, i) => label(g, row, 512, 512 + (i - (rows.length - 1) / 2) * size * 1.17, 624, size, p.ink, 'center', true, gap));
    } else {
      const rows = lines(name, 7);
      const gap = n <= 4 ? 14 : 4;
      const size = fit(g, rows, 860, Math.min(n < 4 ? 166 : 150, Math.floor(244 / rows.length)), gap);
      symbol(g, o, p, 512, rows.length > 1 ? 314 : 372, rows.length > 1 ? 424 : 486);
      rows.forEach((row, i) => label(g, row, 512, (rows.length > 1 ? 716 : 747) + (i - (rows.length - 1) / 2) * size * 1.23, 860, size, p.ink, 'center', true, gap));
    }
    g.restore();
  }

  // 原始背景只用于本草版式的画布合成，原始文件不写回。
  function herb(g,o,p){
   const bg=o.herb
   if(!bg||!bg.width)return
   const w=1496,h=bg.height/bg.width*w
   const x=-139,y=114
   g.save()
   if(p.id==='dew'){
    g.drawImage(bg,x,y,w,h)
   }else{
    g.fillStyle=grad(g,0,130,0,753,[[0,p.mist],[1,p.bg]])
    g.fillRect(0,0,1344,756)
    g.globalCompositeOperation='luminosity'
    g.drawImage(bg,x,y,w,h)
    g.globalCompositeOperation='source-over'
   }
   g.fillStyle=grad(g,0,0,0,268,[[0,p.mist],[.4,p.mist],[1,p.mist+'00']])
   g.fillRect(0,0,1344,280)
   g.fillStyle=grad(g,0,0,973,0,[[0,p.bg],[.49,p.bg+'A6'],[1,p.bg+'00']])
   g.fillRect(0,0,1344,756)
   g.restore()
  }
  function wave(g,p){
   g.save()
   g.fillStyle=grad(g,250,350,1170,770,[[0,'#FFFFFF14'],[1,p.mist+'ED']])
   g.beginPath();g.moveTo(0,670);g.bezierCurveTo(410,555,770,813,1344,416);g.lineTo(1344,756);g.lineTo(0,756);g.fill()
   g.fillStyle='#FFFFFF88';g.beginPath();g.moveTo(0,594);g.bezierCurveTo(401,839,890,578,1344,676);g.lineTo(1344,756);g.lineTo(0,756);g.fill()
   g.restore()
  }

  function banner(g, o) {
    const layout = Number(o.layout) || 0;
    if (!layout && !o.herb?.naturalWidth && !o.herb?.width) throw new Error('正在载入本草背景');
    const p = begin(g, 1344, 756, o);
    const show = o.show !== false, title = clean(o.name), sub = clean(o.sub);
    const center = layout === 1, row = layout === 2;
    if (!layout) herb(g, o, p);
    else wave(g, p);
    if (o.only) {
      symbol(g, o, p, layout ? 672 : 448, 378, layout ? 1040 : 692, 450);
      g.restore();
      return;
    }
    const x = center ? 672 : row ? (show ? 424 : 102) : 88;
    const maxW = center ? 1160 : row ? 1240 - x : 744;
    const rows = lines(title, center ? 14 : row && !show ? 14 : 10);
    const gap = rows.length === 1 ? 4 : 2;
    const size = fit(g, rows, maxW, Math.min(center ? 104 : 97, Math.floor(292 / rows.length)), gap);
    const lineHeight = size * 1.28;
    const total = size + lineHeight * (rows.length - 1);
    const align = center ? 'center' : 'left';
    const subSpace = sub ? Math.min(size * .65 + 34, 91) : 0;
    const markSpace = center && show ? (rows.length > 2 ? 174 : 220) : 0;
    const top = 378 - (total + subSpace + markSpace) / 2;
    if (show) {
      if (center) symbol(g, o, p, 672, top + (markSpace - 35) / 2, 422, markSpace - 35);
      else if (row) symbol(g, o, p, 234, 378, 286, 264);
      else {
        // 横版自有标志右对齐，保持与植株及左侧文字的间隔。
        const w = o.own ? Math.min(320, 116 * o.own.width / o.own.height) : 116;
        symbol(g, o, p, 1266 - w / 2, 110, w, 116);
      }
    }
    const first = top + markSpace + size / 2;
    rows.forEach((line, i) => label(g, line, x, first + i * lineHeight, maxW, size, p.ink, align, true, gap));
    if (sub) label(g, sub, center ? x : x + 5, top + markSpace + total + subSpace - 22, maxW - 6, Math.min(42, Math.floor(size * .7)), p.secondary, align, false, 4);
    g.restore();
  }

  const herbImage = new Image();
  herbImage.src = window.BykyHerbSource;
  function options(o) {
    const style = o.bannerStyleId || o.layoutId;
    return {
      name: clean(o.name), short: clean(o.shortName || o.short),
      sub: clean(o.subtitle ?? o.sub), palette: o.paletteId || o.toneId || o.palette,
      mark: template(o.templateId || o.mark).id, herb: o.herb || herbImage,
      layout: style ? Math.max(0, BANNER_STYLES.findIndex(s => s.id === style)) : o.layout,
      own: o.ownLogoImg || o.own, only: o.onlyLogo || o.logoOnlyMode || o.only,
      show: o.show, drawSign: o.drawSign
    };
  }
  function renderLogoToCanvas(canvas, opts = {}) {
    logo(canvas.getContext('2d'), options(opts));
  }
  function renderBannerToCanvas(canvas, opts = {}) {
    banner(canvas.getContext('2d'), options(opts));
  }
  function generateLogoDataUrl(o = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = o.size || 1024;
    renderLogoToCanvas(canvas, o);
    return canvas.toDataURL('image/png');
  }
  function generateBannerDataUrl(o = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = o.width || 1344;
    canvas.height = o.height || 756;
    renderBannerToCanvas(canvas, o);
    return canvas.toDataURL('image/png');
  }
  function loadLogo(src) {
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.src = src;
    return img.decode().then(() => img);
  }
  function renderBannerToDataUrl(opts, cb) {
    const o = Object.assign({}, opts);
    const settings = options(o);
    const pending = [];
    if (!settings.layout && !settings.herb.naturalWidth) pending.push(settings.herb.decode());
    if (o.logoDataUrl && !settings.own && settings.show !== false) {
      pending.push(loadLogo(o.logoDataUrl).then(img => { o.ownLogoImg = img; }));
    }
    function finish() {
      const url = generateBannerDataUrl(o);
      if (typeof cb === 'function') cb(url);
      return url;
    }
    return pending.length ? Promise.all(pending).then(finish) : finish();
  }

  // 主题默认横幅保留其原配山形，独立于品牌生成器。
  function defaultMountain(ctx, cx, cy, size, col1, col2) {
    ctx.save();
    ctx.translate(cx, cy);
    var s = size / 200;
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 远山旭日 + 本草枝叶圆章
    ctx.strokeStyle = col1;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, 77, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 旭日
    ctx.fillStyle = col2;
    ctx.beginPath();
    ctx.arc(28, -36, 15, 0, Math.PI * 2);
    ctx.fill();

    // 重山轮廓
    ctx.strokeStyle = col1;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-74, 24);
    ctx.quadraticCurveTo(-40, -14, -18, -32);
    ctx.quadraticCurveTo(8, 2, 40, 26);
    ctx.moveTo(-22, 16);
    ctx.quadraticCurveTo(12, -26, 32, -12);
    ctx.quadraticCurveTo(54, 8, 74, 24);
    ctx.stroke();

    // 水波与本草芽
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-54, 44);
    ctx.quadraticCurveTo(0, 32, 54, 44);
    ctx.moveTo(-36, 58);
    ctx.quadraticCurveTo(0, 50, 36, 58);
    ctx.stroke();
    ctx.restore();
  }

  var cachedThemeBanners = {};

  // 用品牌生成引擎合成「青玉案」1344×756 (16:9) 主题默认横幅（无第三方机构名，清晰偏蓝玉青色系）
  function generateThemeDefaultBanner(themeId) {
    var key = themeId || 'qing';
    if (cachedThemeBanners[key]) return cachedThemeBanners[key];
    var c = document.createElement('canvas');
    c.width = 1344;
    c.height = 756;
    var ctx = c.getContext('2d');

    // 青玉案浅青瓷至深玉青柔光渐变底
    var bg = ctx.createLinearGradient(0, 0, 1344, 756);
    bg.addColorStop(0, '#EBF7F8');
    bg.addColorStop(0.52, '#D3ECEF');
    bg.addColorStop(1, '#BCE0E6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1344, 756);

    // 柔光径向云气提亮
    var glow = ctx.createRadialGradient(340, 260, 40, 380, 320, 640);
    glow.addColorStop(0, 'rgba(255,255,255,0.78)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1344, 756);

    // 远山青瓷水墨层次（右侧与底部）
    ctx.fillStyle = 'rgba(28,124,140,0.10)';
    ctx.beginPath();
    ctx.moveTo(460, 756);
    ctx.quadraticCurveTo(720, 490, 960, 560);
    ctx.quadraticCurveTo(1140, 610, 1344, 440);
    ctx.lineTo(1344, 756);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(18,75,87,0.12)';
    ctx.beginPath();
    ctx.moveTo(640, 756);
    ctx.quadraticCurveTo(920, 540, 1120, 610);
    ctx.quadraticCurveTo(1250, 650, 1344, 570);
    ctx.lineTo(1344, 756);
    ctx.closePath();
    ctx.fill();

    // 右侧清雅玉青本草圆章纹饰
    ctx.save();
    ctx.translate(1030, 378);
    var medalGrad = ctx.createLinearGradient(-190, -190, 190, 190);
    medalGrad.addColorStop(0, '#2C98A8');
    medalGrad.addColorStop(1, '#125A68');
    ctx.fillStyle = medalGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 186, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 168, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(223,246,248,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 152, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 中心青玉本草叶与医疗十字徽标
    defaultMountain(ctx, 0, 0, 210, '#E8F8FA', '#A9E6EC');
    ctx.restore();

    // 精致浅青回纹边框
    ctx.strokeStyle = 'rgba(28,124,140,0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(36, 36, 1272, 684, 22);
    ctx.stroke();

    // 左侧清朗标题区（无任何第三方诊所名称）
    ctx.fillStyle = '#1B7C8C';
    ctx.beginPath();
    ctx.roundRect(102, 186, 224, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 22px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('青玉雅致 · 智慧门诊', 214, 209);

    ctx.fillStyle = '#103D47';
    ctx.font = '700 72px "STSong","Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
    ctx.textAlign = 'left';
    ctx.fillText('智慧预约挂号服务', 100, 316);

    ctx.fillStyle = '#2B616D';
    ctx.font = '500 32px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText('线上预约 · 辨证施治 · 便捷就诊', 102, 404);

    // 三项清雅胶囊标签
    var pills = ['在线挂号', '名医坐诊', '分时预约'];
    pills.forEach(function (txt, idx) {
      var px = 102 + idx * 176;
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.strokeStyle = 'rgba(28,124,140,0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(px, 474, 154, 48, 24);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#145562';
      ctx.font = '600 22px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(txt, px + 77, 499);
    });

    var url = c.toDataURL('image/jpeg', 0.92);
    cachedThemeBanners[key] = url;
    return url;
  }

  window.BykyBrandLight = { colors, logo, banner, sign: drawSign, layouts: BANNER_STYLES.map(s => s.name) };
  return {
    TEMPLATES, LOGO_TEMPLATES: TEMPLATES, PALETTES: colors,
    BANNER_STYLES, BANNER_LAYOUTS: BANNER_STYLES,
    renderLogoToCanvas, renderBannerToCanvas, generateLogoDataUrl,
    generateBannerDataUrl, renderLogoToDataUrl: generateLogoDataUrl, renderBannerToDataUrl,
    generateThemeDefaultBanner, loadLogo, herbImage
  };
})();
