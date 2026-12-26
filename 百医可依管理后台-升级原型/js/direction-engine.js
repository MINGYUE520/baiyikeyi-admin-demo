/* =========================================================
   百医可依 · 接诊方向聚合、去重、排序、匹配与特色技术统一引擎
   兼容浏览器（file:// / http）与 Node.js（CommonJS）
   严格遵循：
   - 按 (orgId, storeId) 门店隔离
   - 仅统计 effective === true 且目录启用的有效接诊关系
   - 一级/二级均按 personId 去重，同人多词/多科/多排班仅计 1 人
   - 同名不同人按稳定 personId 不合并
   - 排序：覆盖医生人数降序 → 目录 order 升序 → 稳定 ID 字典序
   - 有号筛选严格校验同一匹配接诊关系的 canBookToday / canBookWeekend
   - 支持无子项且明确可直选的一级末级例外（如 medical_other），禁止整组选有下级的一级
   ========================================================= */
(function (global) {
  'use strict';

  function compareId(a, b) {
    var sa = String(a == null ? '' : a);
    var sb = String(b == null ? '' : b);
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }

  function byCoverage(a, b) {
    return (b.people.size - a.people.size) || (a.order - b.order) || compareId(a.id, b.id);
  }

  /**
   * 规范树索引构建
   * tree item shape: { id, order, enabled, selectableLeaf?, name?, children: [{ id, order, enabled, name? }] }
   */
  function buildTreeIndex(tree) {
    var parents = new Map();
    var l2Index = new Map();
    var leafL1Index = new Map();
    var list = Array.isArray(tree) ? tree : [];

    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p || !p.enabled) continue;
      var parentNode = {
        id: p.id,
        name: p.name || p.id,
        order: typeof p.order === 'number' ? p.order : i,
        selectableLeaf: Boolean(p.selectableLeaf && (!Array.isArray(p.children) || p.children.length === 0)),
        people: new Set(),
        children: []
      };
      parents.set(p.id, parentNode);

      var children = Array.isArray(p.children) ? p.children : [];
      if (children.length === 0 && parentNode.selectableLeaf) {
        leafL1Index.set(p.id, { parent: parentNode, child: null });
        continue;
      }

      for (var j = 0; j < children.length; j++) {
        var c = children[j];
        if (!c || !c.enabled) continue;
        if (l2Index.has(c.id)) {
          throw new Error('请先将分类路径转换为唯一的归属键');
        }
        var childNode = {
          id: c.id,
          name: c.name || c.id,
          order: typeof c.order === 'number' ? c.order : j,
          people: new Set()
        };
        parentNode.children.push(childNode);
        l2Index.set(c.id, { parent: parentNode, child: childNode });
      }
    }

    return { parents: parents, l2Index: l2Index, leafL1Index: leafL1Index };
  }

  /**
   * 核心聚合与筛选函数（与 方向聚合验收.cjs 契约 100% 同形）
   * @param {Object} input { orgId, storeId, tree, rows, query }
   * @returns {{ groups: Array<{l1Id, doctorCount, children: Array<{l2Id, doctorCount}>}>, matchedPersonIds: Array<string> }}
   */
  function aggregateStoreDirections(input) {
    var cfg = input && typeof input === 'object' ? input : {};
    var orgId = cfg.orgId;
    var storeId = cfg.storeId;
    var query = cfg.query && typeof cfg.query === 'object' ? cfg.query : {};
    var rows = Array.isArray(cfg.rows) ? cfg.rows : [];
    var idx = buildTreeIndex(cfg.tree);
    var matches = new Set();

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      if (r.orgId !== orgId || r.storeId !== storeId) continue;
      if (r.effective !== true) continue;
      if (r.personId == null || r.personId === '') continue;

      var link = idx.l2Index.get(r.l2Id);
      var isLeafL1 = false;
      if (!link && idx.leafL1Index.has(r.l2Id)) {
        link = idx.leafL1Index.get(r.l2Id);
        isLeafL1 = true;
      }
      if (!link) continue;

      var parent = link.parent;
      var child = link.child;
      parent.people.add(r.personId);
      if (child) child.people.add(r.personId);

      if (query.l1Id != null && query.l1Id !== '' && query.l1Id !== parent.id) continue;
      if (query.l2Id != null && query.l2Id !== '') {
        if (isLeafL1) {
          if (query.l2Id !== parent.id) continue;
        } else if (!child || query.l2Id !== child.id) {
          continue;
        }
      }
      if (query.todayOnly && r.canBookToday !== true) continue;
      if (query.weekendOnly && r.canBookWeekend !== true) continue;
      matches.add(r.personId);
    }

    var groups = Array.from(idx.parents.values())
      .filter(function (p) { return p.people.size > 0; })
      .sort(byCoverage)
      .map(function (p) {
        return {
          l1Id: p.id,
          doctorCount: p.people.size,
          children: p.children
            .filter(function (c) { return c.people.size > 0; })
            .sort(byCoverage)
            .map(function (c) {
              return { l2Id: c.id, doctorCount: c.people.size };
            })
        };
      });

    return {
      groups: groups,
      matchedPersonIds: Array.from(matches).sort(compareId)
    };
  }

  /**
   * 扩展详细聚合：同时附带名称、命中的具体行、各一级/二级覆盖率（仅内部诊断用，居民端不展示百分比）
   */
  function aggregateStoreDirectionsDetailed(input) {
    var cfg = input && typeof input === 'object' ? input : {};
    var orgId = cfg.orgId;
    var storeId = cfg.storeId;
    var query = cfg.query && typeof cfg.query === 'object' ? cfg.query : {};
    var rows = Array.isArray(cfg.rows) ? cfg.rows : [];
    var idx = buildTreeIndex(cfg.tree);
    var matchedRows = [];
    var matchedPeople = new Set();

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      if (r.orgId !== orgId || r.storeId !== storeId) continue;
      if (r.effective !== true) continue;
      if (r.personId == null || r.personId === '') continue;

      var link = idx.l2Index.get(r.l2Id);
      var isLeafL1 = false;
      if (!link && idx.leafL1Index.has(r.l2Id)) {
        link = idx.leafL1Index.get(r.l2Id);
        isLeafL1 = true;
      }
      if (!link) continue;

      var parent = link.parent;
      var child = link.child;
      parent.people.add(r.personId);
      if (child) child.people.add(r.personId);

      if (query.l1Id != null && query.l1Id !== '' && query.l1Id !== parent.id) continue;
      if (query.l2Id != null && query.l2Id !== '') {
        if (isLeafL1) {
          if (query.l2Id !== parent.id) continue;
        } else if (!child || query.l2Id !== child.id) {
          continue;
        }
      }
      if (query.todayOnly && r.canBookToday !== true) continue;
      if (query.weekendOnly && r.canBookWeekend !== true) continue;

      matchedPeople.add(r.personId);
      matchedRows.push(r);
    }

    var groups = Array.from(idx.parents.values())
      .filter(function (p) { return p.people.size > 0; })
      .sort(byCoverage)
      .map(function (p) {
        return {
          l1Id: p.id,
          l1Name: p.name,
          selectableLeaf: p.selectableLeaf,
          doctorCount: p.people.size,
          personIds: Array.from(p.people).sort(compareId),
          children: p.children
            .filter(function (c) { return c.people.size > 0; })
            .sort(byCoverage)
            .map(function (c) {
              return {
                l2Id: c.id,
                l2Name: c.name,
                doctorCount: c.people.size,
                personIds: Array.from(c.people).sort(compareId)
              };
            })
        };
      });

    var denom = typeof cfg.totalEffectiveStoreDoctors === 'number' && cfg.totalEffectiveStoreDoctors > 0
      ? cfg.totalEffectiveStoreDoctors
      : 0;

    return {
      groups: groups,
      matchedPersonIds: Array.from(matchedPeople).sort(compareId),
      matchedRows: matchedRows,
      coverageDenominator: denom
    };
  }

  /**
   * 机构卡收起态接诊方向摘要：
   * - 收起态只展示一级分类，默认最多 3 项，绝不用二级词补位
   * - 有搜索命中词时，优先露出命中一级，其余按原次序补齐，不改写原顺序
   * - 只要存在未展示一级 OR 任意一级下有二级项，hasMore 均为 true
   */
  function buildCollapsedInstitutionDirections(groups, options) {
    var list = Array.isArray(groups) ? groups : [];
    if (!list.length) {
      return { visibleL1: [], hasMore: false, allGroups: [], matchedL1Ids: [], matchedL2Ids: [] };
    }
    var opts = options && typeof options === 'object' ? options : {};
    var maxVisible = typeof opts.maxVisible === 'number' && opts.maxVisible > 0 ? opts.maxVisible : 3;
    var priorityL1Ids = Array.isArray(opts.matchedL1Ids) ? opts.matchedL1Ids : [];
    var matchedL2Ids = Array.isArray(opts.matchedL2Ids) ? opts.matchedL2Ids : [];

    var ordered = list.slice();
    if (priorityL1Ids.length) {
      var hit = [];
      var rest = [];
      for (var i = 0; i < ordered.length; i++) {
        if (priorityL1Ids.indexOf(ordered[i].l1Id) !== -1) hit.push(ordered[i]);
        else rest.push(ordered[i]);
      }
      ordered = hit.concat(rest);
    }

    var visibleL1 = ordered.slice(0, maxVisible);
    var anyHasChildren = list.some(function (g) { return Array.isArray(g.children) && g.children.length > 0; });
    var hasMore = ordered.length > visibleL1.length || anyHasChildren;

    return {
      visibleL1: visibleL1,
      hasMore: hasMore,
      allGroups: list,
      matchedL1Ids: priorityL1Ids.slice(),
      matchedL2Ids: matchedL2Ids.slice()
    };
  }

  /**
   * 在真实目录中解析搜索词，找出命中的一级与二级（支持同义词与旧称检索）
   */
  function searchDirectionCatalog(keyword, catalog) {
    var q = String(keyword || '').trim().toLowerCase();
    if (!q || !catalog || !Array.isArray(catalog.tree)) {
      return { l1Matches: [], l2Matches: [], matchedL1Ids: [], matchedL2Ids: [] };
    }
    var l1Matches = [];
    var l2Matches = [];
    var matchedL1Set = new Set();
    var matchedL2Set = new Set();

    // Check alias table first
    var aliases = catalog.aliasToCanonicalId || {};
    var aliasHitIds = new Set();
    Object.keys(aliases).forEach(function (ak) {
      var akl = ak.toLowerCase();
      if (akl === q || akl.indexOf(q) !== -1 || (akl.length >= 2 && q.indexOf(akl) !== -1)) {
        aliasHitIds.add(aliases[ak]);
      }
    });

    catalog.tree.forEach(function (p) {
      if (!p || !p.enabled) return;
      var pName = String(p.name || '').toLowerCase();
      var pSyns = (p.synonyms || []).map(function (s) { return String(s || '').toLowerCase(); });
      var pHit = pName.indexOf(q) !== -1 || aliasHitIds.has(p.id) ||
        pSyns.some(function (s) { return s.indexOf(q) !== -1 || (s.length >= 2 && q.indexOf(s) !== -1); });
      if (pHit) {
        l1Matches.push({ l1Id: p.id, l1Name: p.name, selectableLeaf: Boolean(p.selectableLeaf) });
        matchedL1Set.add(p.id);
      }

      (p.children || []).forEach(function (c) {
        if (!c || !c.enabled) return;
        var cName = String(c.name || '').toLowerCase();
        var cSyns = (c.synonyms || []).map(function (s) { return String(s || '').toLowerCase(); });
        var cHit = cName.indexOf(q) !== -1 || aliasHitIds.has(c.id) ||
          cSyns.some(function (s) { return s.indexOf(q) !== -1 || (s.length >= 2 && q.indexOf(s) !== -1); });
        if (cHit) {
          l2Matches.push({
            l2Id: c.id,
            l2Name: c.name,
            l1Id: p.id,
            l1Name: p.name,
            exact: cName === q || cSyns.indexOf(q) !== -1 || aliasHitIds.has(c.id)
          });
          matchedL2Set.add(c.id);
          matchedL1Set.add(p.id);
        }
      });
    });

    l2Matches.sort(function (a, b) {
      return (b.exact ? 1 : 0) - (a.exact ? 1 : 0) || compareId(a.l2Id, b.l2Id);
    });

    return {
      l1Matches: l1Matches,
      l2Matches: l2Matches,
      matchedL1Ids: Array.from(matchedL1Set),
      matchedL2Ids: Array.from(matchedL2Set)
    };
  }

  /**
   * 仅针对擅长文案提取明确标准词作为“待确认建议”（严禁自动选中！）
   * 严格拦截否定语境、泛称与歧义词
   */
  var NEGATION_RE = /(不接|不看|不治|不开展|暂不|不做|不含|非|无|除|并非|不擅长)/;
  var GENERIC_BLOCKLIST = {
    '内科': true, '中医': true, '中医内科': true, '调理': true, '常见病': true,
    '疑难杂症': true, '杂病': true, '疼痛': true, '疾病': true, '门诊': true,
    '全科': true, '治未病': true, '康复': true, '推拿': true, '艾灸': true,
    '针灸': true, '拔罐': true, '刮痧': true, '中药': true, '养生': true,
    '脾胃': true, '妇科': true, '儿科': true, '皮肤': true, '呼吸': true,
    '睡眠': true, '情志': true, '代谢': true, '内分泌': true, '心脑': true
  };

  function suggestDirectionsFromSpecialtyText(text, catalog) {
    var raw = String(text || '').trim();
    if (!raw || !catalog || !Array.isArray(catalog.tree)) return [];

    // 按标点拆分成独立子句，逐句判断否定语境
    var clauses = raw.split(/[，,。；;、\n\r/]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var safeClauses = clauses.filter(function (cl) { return !NEGATION_RE.test(cl); });
    if (!safeClauses.length) return [];

    var results = [];
    var seen = new Set();

    catalog.tree.forEach(function (p) {
      if (!p || !p.enabled) return;
      (p.children || []).forEach(function (c) {
        if (!c || !c.enabled || seen.has(c.id)) return;
        // 仅用明确的标准全名或长度>=2且非泛称的精确同义词匹配
        var candidates = [c.name].concat((c.synonyms || []).filter(function (syn) {
          var st = String(syn || '').trim();
          return st.length >= 2 && !GENERIC_BLOCKLIST[st];
        }));
        var matchedTerm = '';
        for (var ci = 0; ci < safeClauses.length; ci++) {
          var clause = safeClauses[ci];
          for (var ti = 0; ti < candidates.length; ti++) {
            var term = candidates[ti];
            if (!term || GENERIC_BLOCKLIST[term]) continue;
            var pos = clause.indexOf(term);
            if (pos !== -1) {
              // 再次确认命中词前 4 字无否定前缀
              var prefix = clause.slice(Math.max(0, pos - 4), pos);
              if (!NEGATION_RE.test(prefix)) {
                matchedTerm = term;
                break;
              }
            }
          }
          if (matchedTerm) break;
        }
        if (matchedTerm) {
          seen.add(c.id);
          results.push({
            l2Id: c.id,
            l2Name: c.name,
            l1Id: p.id,
            l1Name: p.name,
            matchedTerm: matchedTerm
          });
        }
      });
    });

    return results;
  }

  /**
   * 特色技术目录索引与有效展示解析（严格 70 项，仅已生效条目对外可见）
   */
  function buildTechniqueIndex(techCatalog) {
    var byId = Object.create(null);
    var byLabel = Object.create(null);
    var groupsById = Object.create(null);
    var allItems = [];
    if (!techCatalog || !Array.isArray(techCatalog.groups)) {
      return { byId: byId, byLabel: byLabel, groupsById: groupsById, allItems: allItems };
    }
    techCatalog.groups.forEach(function (g) {
      groupsById[g.groupId] = g;
      (g.items || []).forEach(function (it) {
        var entry = Object.assign({}, it, { groupId: g.groupId, groupLabel: g.label, groupOrder: g.order });
        byId[it.id] = entry;
        byLabel[it.label] = entry;
        allItems.push(entry);
      });
    });
    return { byId: byId, byLabel: byLabel, groupsById: groupsById, allItems: allItems };
  }

  function resolveEffectiveTechniques(records, techCatalog) {
    var idx = buildTechniqueIndex(techCatalog);
    var list = Array.isArray(records) ? records : [];
    var seen = new Set();
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var rec = list[i];
      if (!rec) continue;
      if (typeof rec === 'string') {
        // 仅允许明确 ID 且必须已通过状态校验时使用对象格式；纯字符串默认不直接公开，除非上层显式传对象
        continue;
      }
      var isEffective = rec.effective === true || rec.status === 'approved';
      if (!isEffective) continue;
      var tid = String(rec.techId || rec.id || '').trim();
      if (!tid || seen.has(tid) || !idx.byId[tid]) continue;
      seen.add(tid);
      var def = idx.byId[tid];
      out.push({
        id: def.id,
        label: def.label,
        name: def.label,
        sourceName: def.sourceName,
        groupId: def.groupId,
        groupLabel: def.groupLabel
      });
    }
    return out;
  }

  /**
   * 特色技术搜索：支持 label、sourceName、pickerSearchTerms 以及 pickerGroupKeywords（如“艾灸”展开灸法组但不自动勾选）
   */
  function searchTechniqueCatalog(keyword, techCatalog) {
    var q = String(keyword || '').trim().toLowerCase();
    var idx = buildTechniqueIndex(techCatalog);
    if (!q) {
      return { matchedGroupIds: [], items: idx.allItems.slice(), autoSelectedIds: [] };
    }
    var groupKeywords = (techCatalog && techCatalog.selection && techCatalog.selection.pickerGroupKeywords) || {};
    var matchedGroupIds = [];
    Object.keys(groupKeywords).forEach(function (gk) {
      if (gk.toLowerCase().indexOf(q) !== -1 || q.indexOf(gk.toLowerCase()) !== -1) {
        (groupKeywords[gk] || []).forEach(function (gid) {
          if (matchedGroupIds.indexOf(gid) === -1) matchedGroupIds.push(gid);
        });
      }
    });
    (techCatalog && techCatalog.groups || []).forEach(function (g) {
      if (g.label.toLowerCase().indexOf(q) !== -1 || g.sourceName.toLowerCase().indexOf(q) !== -1) {
        if (matchedGroupIds.indexOf(g.groupId) === -1) matchedGroupIds.push(g.groupId);
      }
    });

    var items = idx.allItems.filter(function (it) {
      if (matchedGroupIds.indexOf(it.groupId) !== -1) return true;
      if (it.label.toLowerCase().indexOf(q) !== -1) return true;
      if (it.sourceName.toLowerCase().indexOf(q) !== -1) return true;
      return (it.pickerSearchTerms || []).some(function (t) {
        return String(t || '').toLowerCase().indexOf(q) !== -1;
      });
    });

    // autoSelectedIds 永远为空（searchTermsAreSuggestionsOnly = true）
    return { matchedGroupIds: matchedGroupIds, items: items, autoSelectedIds: [] };
  }

  var api = {
    VERSION: '1.0.0',
    compareId: compareId,
    buildTreeIndex: buildTreeIndex,
    aggregateStoreDirections: aggregateStoreDirections,
    aggregateStoreDirectionsDetailed: aggregateStoreDirectionsDetailed,
    buildCollapsedInstitutionDirections: buildCollapsedInstitutionDirections,
    searchDirectionCatalog: searchDirectionCatalog,
    suggestDirectionsFromSpecialtyText: suggestDirectionsFromSpecialtyText,
    buildTechniqueIndex: buildTechniqueIndex,
    resolveEffectiveTechniques: resolveEffectiveTechniques,
    searchTechniqueCatalog: searchTechniqueCatalog
  };

  global.BYKYDirectionEngine = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
