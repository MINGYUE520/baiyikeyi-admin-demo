/* =========================================================
   百医可依 · 公共业务规则纯函数模块（后台与居民端共用同源实现）
   - 模块安全排序 move(list, id, by)
   - 门店技术/服务/医保展示摘要 highlights(input, fits)
   - 医生真实医龄文案 ageLabel(years, show)
   ========================================================= */
(function (root) {
  'use strict';

  var STANDARD_SERVICES = [
    { id: 'decoction', label: '中药代煎' },
    { id: 'herbDelivery', label: '中药配送' },
    { id: 'portion', label: '中药分装' },
    { id: 'dispensary', label: '中药房' },
    { id: 'night', label: '夜间门诊' },
    { id: 'weekend', label: '周末门诊' },
    { id: 'accessible', label: '无障碍通道' },
    { id: 'parking', label: '停车服务' }
  ];

  var STANDARD_SERVICE_BY_ID = Object.create(null);
  STANDARD_SERVICES.forEach(function (item) {
    STANDARD_SERVICE_BY_ID[item.id] = item.label;
  });

  var FORBIDDEN_SERVICE_RE = /(医保报销|全额报销|所有项目可报|全院可报|包报销)/;

  function move(list, id, by) {
    if (!Array.isArray(list) || (by !== -1 && by !== 1)) {
      throw new Error('移动参数有误');
    }
    var seen = new Set();
    for (var k = 0; k < list.length; k++) {
      var item = list[k];
      if (!item || item.id == null || seen.has(item.id)) {
        throw new Error('模块标识无效');
      }
      seen.add(item.id);
    }
    var rows = list.slice();
    var idx = -1;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id) {
        idx = i;
        break;
      }
    }
    var target = idx + by;
    if (idx < 0 || target < 0 || target >= rows.length) return rows;
    if (rows[idx].locked || rows[target].locked) return rows;
    var tmp = rows[idx];
    rows[idx] = rows[target];
    rows[target] = tmp;
    return rows;
  }

  function filterValidStoreItems(rows, orgId, storeId) {
    if (orgId == null || storeId == null || !Array.isArray(rows)) return [];
    var seenId = new Set();
    var seenLabel = new Set();
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i];
      if (!x || typeof x !== 'object') continue;
      if (x.orgId !== orgId || x.storeId !== storeId) continue;
      if (x.effective !== true || x.id == null) continue;
      var lbl = typeof x.label === 'string' ? x.label.trim() : '';
      if (!lbl || seenId.has(x.id) || seenLabel.has(lbl)) continue;
      seenId.add(x.id);
      seenLabel.add(lbl);
      out.push(x);
    }
    return out;
  }

  function isApprovedServiceItem(item) {
    if (!item || !item.id || !item.label) return false;
    var lbl = String(item.label).trim();
    if (FORBIDDEN_SERVICE_RE.test(lbl)) return false;
    // 标准首批服务白名单（要求 id 与 label 精确匹配）或经来源核验的自有合法便民服务（如千味药房，需显式 verifiedCustom: true）
    if (STANDARD_SERVICE_BY_ID[item.id] === lbl) return true;
    if (item.verifiedCustom === true && item.id !== 'insurance') return true;
    return false;
  }

  function highlights(input, fitsFn) {
    var cfg = input && typeof input === 'object' ? input : {};
    var orgId = cfg.orgId;
    var storeId = cfg.storeId;
    var fits = typeof fitsFn === 'function' ? fitsFn : function () { return true; };

    var validTechs = filterValidStoreItems(cfg.techniques || [], orgId, storeId);
    var validServices = filterValidStoreItems(cfg.services || [], orgId, storeId).filter(isApprovedServiceItem);

    var hasBoth = Boolean(validTechs.length && validServices.length);
    var label = hasBoth
      ? '技术与服务'
      : (validTechs.length ? '特色技术' : (validServices.length ? '特色服务' : ''));

    var shown = [];
    var remaining = [];
    if (hasBoth) {
      shown.push(validTechs[0].label);
      if (validServices[0].label !== validTechs[0].label) {
        shown.push(validServices[0].label);
      }
      remaining = validTechs.slice(1).concat(validServices.slice(1));
    } else {
      remaining = validTechs.concat(validServices);
    }

    var wrap = hasBoth && !fits(label, shown.slice());
    if (!wrap) {
      for (var i = 0; i < remaining.length; i++) {
        if (shown.length >= 3) break;
        var cand = remaining[i].label;
        if (shown.indexOf(cand) !== -1) continue;
        if (fits(label, shown.concat(cand)) || shown.length === 0) {
          shown.push(cand);
        } else {
          break;
        }
      }
    }

    var ins = cfg.insurance;
    var insured = Boolean(
      orgId != null &&
      storeId != null &&
      ins &&
      typeof ins === 'object' &&
      ins.orgId === orgId &&
      ins.storeId === storeId &&
      ins.effective === true &&
      ins.verified === true &&
      ins.designated === true
    );

    return {
      label: label,
      shown: shown,
      wrap: wrap || Boolean(shown.length && !fits(label, shown.slice())),
      more: (validTechs.length + validServices.length) > shown.length,
      techniques: validTechs,
      services: validServices,
      insuranceLabel: insured ? '医保定点' : ''
    };
  }

  function ageLabel(years, show) {
    if (show !== true || years == null || typeof years === 'boolean') return '';
    var s = String(years).trim();
    if (!/^[0-9]+$/.test(s)) return '';
    var n = Number(s);
    if (!Number.isSafeInteger(n) || n < 1 || n > 80) return '';
    return n + '年医龄';
  }

  function splitServices(rawList) {
    var standard = [];
    var custom = [];
    var stdLabels = STANDARD_SERVICES.map(function (s) { return s.label; });
    (Array.isArray(rawList) ? rawList : []).forEach(function (raw) {
      var lbl = String(raw || '').trim();
      if (!lbl || FORBIDDEN_SERVICE_RE.test(lbl)) return;
      if (stdLabels.indexOf(lbl) > -1) {
        if (standard.indexOf(lbl) === -1) standard.push(lbl);
      } else if (custom.indexOf(lbl) === -1) {
        custom.push(lbl);
      }
    });
    return { standard: standard, custom: custom };
  }

  var api = {
    serviceList: STANDARD_SERVICES.map(function (s) { return { id: s.id, label: s.label }; }),
    SERVICE_OPTIONS: STANDARD_SERVICES.map(function (s) { return s.label; }),
    FORBIDDEN_SERVICE_RE: FORBIDDEN_SERVICE_RE,
    splitServices: splitServices,
    move: move,
    highlights: highlights,
    ageLabel: ageLabel
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ClinicPublicRules = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
