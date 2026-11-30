/* PostgreSQL + Apache AGE Interactive Labs
 * Vanilla JS, zero dependencies, trilingual via data-lang="en" | "zh-hant" | "zh-hans"
 * Grounded in Apache AGE v1.8.0 (PG11-PG18), openCypher, PostgreSQL License & Apache License 2.0
 */
(function () {
  'use strict';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================================
   * LAB 01: TRIPLES, PROPERTY GRAPH & HYBRID QUERY EXPLORER
   * ========================================================================= */
  var LAB1_SCENARIOS = {
    hop1: {
      nodes: [
        { id: 'v1', x: 110, y: 108, r: 28, label: ':Vendor', name: 'NovaChip', active: true, hero: true },
        { id: 'p1', x: 310, y: 66, r: 26, label: ':Part', name: 'SoC-9', active: true },
        { id: 'p2', x: 310, y: 150, r: 26, label: ':Part', name: 'PMIC-4', active: true },
        { id: 'pr1', x: 520, y: 66, r: 25, label: ':Product', name: 'EdgeBox', active: false },
        { id: 'rg1', x: 520, y: 150, r: 25, label: ':Region', name: 'Taipei', active: false }
      ],
      edges: [
        { from: 'v1', to: 'p1', label: ':SUPPLIES', active: true },
        { from: 'v1', to: 'p2', label: ':SUPPLIES', active: true },
        { from: 'p1', to: 'pr1', label: ':USED_IN', active: false },
        { from: 'p2', to: 'rg1', label: ':STORED', active: false }
      ],
      triples: [
        '(NovaChip, SUPPLIES, SoC-9)',
        '(NovaChip, SUPPLIES, PMIC-4)'
      ],
      metrics: { hops: '1 hop', joins: '2 JOINs', cypher: '1 MATCH', sync: '0 (Same PG)' },
      sql:
        "SELECT p.part_name, vp.lead_days\n" +
        "FROM vendors v\n" +
        "JOIN vendor_parts vp ON vp.vendor_id = v.id\n" +
        "JOIN parts p ON p.id = vp.part_id\n" +
        "WHERE v.name = 'NovaChip';",
      age:
        "SELECT * FROM cypher('supply_kg', $$\n" +
        "  MATCH (v:Vendor {name: 'NovaChip'})\n" +
        "        -[r:SUPPLIES]->(p:Part)\n" +
        "  RETURN p.name, r.lead_days\n" +
        "$$) AS (part agtype, lead_days agtype);",
      text: {
        en: {
          stageTitle: '1-HOP DIRECT RELATIONSHIP · (Vendor)-[:SUPPLIES]->(Part)',
          note: 'At 1 hop, relational SQL and openCypher are both straightforward. Notice how Apache AGE stores edge metadata like {lead_days: 5} directly on the :SUPPLIES edge without needing a separate junction table.'
        },
        'zh-hant': {
          stageTitle: '1 跳直接關係 · (Vendor)-[:SUPPLIES]->(Part)',
          note: '單跳查詢下，關聯式 SQL 與 openCypher 都還算直覺；但 Apache AGE 直接把 {lead_days: 5} 等屬性掛在 :SUPPLIES 邊上，不需要額外設計關聯中繼表。'
        },
        'zh-hans': {
          stageTitle: '1 跳直接关系 · (Vendor)-[:SUPPLIES]->(Part)',
          note: '单跳查询下，关系型 SQL 与 openCypher 都较为直观；但 Apache AGE 可直接将 {lead_days: 5} 等属性挂在 :SUPPLIES 边上，无需额外建关联中间表。'
        }
      }
    },
    hop2: {
      nodes: [
        { id: 'r1', x: 86, y: 108, r: 26, label: ':Region', name: 'Taipei', active: true, hero: true },
        { id: 'v1', x: 242, y: 66, r: 26, label: ':Vendor', name: 'NovaChip', active: true },
        { id: 'v2', x: 242, y: 152, r: 25, label: ':Vendor', name: 'KinoFab', active: false },
        { id: 'p1', x: 406, y: 66, r: 26, label: ':Part', name: 'SoC-9', active: true },
        { id: 'pr1', x: 560, y: 108, r: 27, label: ':Product', name: 'EdgeBox', active: true }
      ],
      edges: [
        { from: 'v1', to: 'r1', label: ':BASED_IN', active: true },
        { from: 'v1', to: 'p1', label: ':SUPPLIES', active: true },
        { from: 'p1', to: 'pr1', label: ':USED_IN', active: true },
        { from: 'v2', to: 'pr1', label: ':ALT_SRC', active: false }
      ],
      triples: [
        '(NovaChip, BASED_IN, Taipei)',
        '(NovaChip, SUPPLIES, SoC-9)',
        '(SoC-9, USED_IN, EdgeBox)'
      ],
      metrics: { hops: '3 hops', joins: '5 JOINs', cypher: '1 MATCH', sync: '0 (Same PG)' },
      sql:
        "SELECT DISTINCT pr.sku\n" +
        "FROM regions r\n" +
        "JOIN vendors v ON v.region_id = r.id\n" +
        "JOIN vendor_parts vp ON vp.vendor_id = v.id\n" +
        "JOIN parts p ON p.id = vp.part_id\n" +
        "JOIN bom_items b ON b.part_id = p.id\n" +
        "JOIN products pr ON pr.id = b.product_id\n" +
        "WHERE r.name = 'Taipei';",
      age:
        "SELECT * FROM cypher('supply_kg', $$\n" +
        "  MATCH (:Region {name: 'Taipei'})\n" +
        "        <-[:BASED_IN]-(v:Vendor)\n" +
        "        -[:SUPPLIES]->(p:Part)\n" +
        "        -[:USED_IN]->(prod:Product)\n" +
        "  RETURN DISTINCT prod.sku, v.name\n" +
        "$$) AS (sku agtype, vendor agtype);",
      text: {
        en: {
          stageTitle: 'MULTI-HOP SUPPLY-CHAIN BLAST RADIUS · Region ← Vendor → Part → Product',
          note: 'Once you trace 3 hops across heterogeneous entities, relational SQL stacks 5+ JOINs across bridge tables. openCypher reads almost like the whiteboard diagram itself.'
        },
        'zh-hant': {
          stageTitle: '多跳供應鏈斷鏈影響追蹤 · Region ← Vendor → Part → Product',
          note: '當需要橫跨 3 層異質實體追查斷鏈影響時，傳統 SQL 得連續串起 5 張以上中繼表 JOIN；openCypher 幾乎直接把白板上的路徑語意寫進查詢。'
        },
        'zh-hans': {
          stageTitle: '多跳供应链断链影响追踪 · Region ← Vendor → Part → Product',
          note: '当需要横跨 3 层异构实体追查断链影响时，传统 SQL 得连续串联 5 张以上中间表 JOIN；openCypher 几乎直接把白板上的路径语义写进查询。'
        }
      }
    },
    hop3: {
      nodes: [
        { id: 'a1', x: 140, y: 108, r: 28, label: ':Acct', name: 'A-101', active: true, hero: true },
        { id: 'a2', x: 318, y: 54, r: 26, label: ':Acct', name: 'B-209', active: true },
        { id: 'a3', x: 472, y: 152, r: 26, label: ':Acct', name: 'C-884', active: true },
        { id: 'a4', x: 556, y: 58, r: 24, label: ':Acct', name: 'D-410', active: false }
      ],
      edges: [
        { from: 'a1', to: 'a2', label: ':TX $9.8k', active: true },
        { from: 'a2', to: 'a3', label: ':TX $9.6k', active: true },
        { from: 'a3', to: 'a1', label: ':TX $9.5k', active: true },
        { from: 'a2', to: 'a4', label: ':TX $120', active: false }
      ],
      triples: [
        '(A-101, TRANSFERS, B-209)',
        '(B-209, TRANSFERS, C-884)',
        '(C-884, TRANSFERS, A-101)  [CYCLE]'
      ],
      metrics: { hops: '3..5 hops', joins: 'Recursive CTE', cypher: '1 pattern', sync: '0 (Same PG)' },
      sql:
        "WITH RECURSIVE ring(start_id, curr_id, depth, path) AS (\n" +
        "  SELECT from_id, to_id, 1, ARRAY[from_id, to_id]\n" +
        "  FROM transfers WHERE amount > 9000\n" +
        "  UNION ALL\n" +
        "  SELECT r.start_id, t.to_id, r.depth + 1, r.path || t.to_id\n" +
        "  FROM ring r JOIN transfers t ON t.from_id = r.curr_id\n" +
        "  WHERE r.depth < 5 AND NOT t.to_id = ANY(r.path[2:])\n" +
        ")\n" +
        "SELECT path FROM ring WHERE curr_id = start_id AND depth >= 3;",
      age:
        "SELECT * FROM cypher('fraud_kg', $$\n" +
        "  MATCH path = (a:Acct)-[:TRANSFERS*3..5]->(a)\n" +
        "  WHERE ALL(r IN relationships(path) WHERE r.amount > 9000)\n" +
        "  RETURN a.code, length(path)\n" +
        "$$) AS (acct agtype, hops agtype);",
      text: {
        en: {
          stageTitle: 'VARIABLE-LENGTH CYCLE DETECTION · (a)-[:TRANSFERS*3..5]->(a)',
          note: 'Detecting money-laundering cycles of variable depth requires tricky Recursive CTE array guards in SQL. Apache AGE expresses variable-length loops in one line and accelerates them with flat adjacency arrays in v1.8.0.'
        },
        'zh-hant': {
          stageTitle: '變長路徑與資金迴圈偵測 · (a)-[:TRANSFERS*3..5]->(a)',
          note: '偵測 3 到 5 跳的異常資金迴圈時，純 SQL 必須手寫繁瑣的 Recursive CTE 與陣列防無窮迴圈判斷；Apache AGE 一行變長路徑就能完成，並在 v1.8.0 針對變長遍歷實作了扁平鄰接陣列最佳化。'
        },
        'zh-hans': {
          stageTitle: '变长路径与资金闭环检测 · (a)-[:TRANSFERS*3..5]->(a)',
          note: '检测 3 到 5 跳的异常资金闭环时，纯 SQL 必须手写繁琐的 Recursive CTE 与数组防死循环判断；Apache AGE 一行变长路径即可表达，并在 v1.8.0 中通过扁平邻接数组大幅优化变长遍历性能。'
        }
      }
    },
    hybrid: {
      nodes: [
        { id: 'q1', x: 96, y: 108, r: 28, label: 'pgvector', name: 'Top-K Doc', active: true, hero: true },
        { id: 'e1', x: 266, y: 66, r: 26, label: ':Entity', name: 'SoC-9', active: true },
        { id: 'e2', x: 432, y: 66, r: 26, label: ':Vendor', name: 'NovaChip', active: true },
        { id: 't1', x: 432, y: 152, r: 27, label: 'SQL Table', name: 'SLA Tier', active: true },
        { id: 'o1', x: 566, y: 108, r: 25, label: 'ACID TX', name: 'Context', active: true }
      ],
      edges: [
        { from: 'q1', to: 'e1', label: ':MENTIONS', active: true },
        { from: 'e1', to: 'e2', label: ':SUPPLIED_BY', active: true },
        { from: 'e2', to: 't1', label: 'SQL JOIN', active: true },
        { from: 't1', to: 'o1', label: 'RETURN', active: true }
      ],
      triples: [
        '(Doc#42, MENTIONS, SoC-9)  [Vector cosine <= 0.18]',
        '(SoC-9, SUPPLIED_BY, NovaChip)  [AGE Graph]',
        '(NovaChip, JOIN_KEY, sla_contracts.vendor_code)  [Relational SQL]'
      ],
      metrics: { hops: 'Vector+2-hop', joins: '1 Hybrid TX', cypher: 'cypher()+SQL', sync: '0 (Zero ETL)' },
      sql:
        "-- WITHOUT APACHE AGE (3 separate systems!)\n" +
        "-- 1. Query Pinecone / Qdrant for Top-K doc IDs\n" +
        "-- 2. Call Neo4j over network for 2-hop neighbors\n" +
        "-- 3. Query PostgreSQL for live SLA & pricing\n" +
        "-- 4. Maintain CDC/ETL pipelines & eventual consistency",
      age:
        "WITH g AS (\n" +
        "  SELECT * FROM cypher('supply_kg', $$\n" +
        "    MATCH (p:Part {code:'SoC-9'})<-[:SUPPLIES]-(v:Vendor)\n" +
        "    RETURN v.code AS vcode, p.code AS pcode\n" +
        "  $$) AS (vcode agtype, pcode agtype)\n" +
        ")\n" +
        "SELECT s.vendor_name, s.sla_tier, d.snippet\n" +
        "FROM g\n" +
        "JOIN sla_contracts s ON s.code = (g.vcode #>> '{}')\n" +
        "JOIN doc_chunks d ON d.part_code = (g.pcode #>> '{}')\n" +
        "ORDER BY d.embedding <=> $1::vector LIMIT 5;",
      text: {
        en: {
          stageTitle: 'HYBRID GRAPHRAG IN ONE ACID QUERY · pgvector + Apache AGE + Relational SQL',
          note: 'This is PostgreSQL + Apache AGE’s superpower: graph traversal, live relational SLA tables, and pgvector similarity search execute inside ONE database and ONE MVCC snapshot — zero CDC lag and zero multi-cluster glue code.'
        },
        'zh-hant': {
          stageTitle: '單一 ACID 交易完成混合式 GraphRAG · pgvector + Apache AGE + 關聯式 SQL',
          note: '這正是 PostgreSQL + Apache AGE 最強大的殺手鐧：圖譜遍歷、即時關聯式合約表與 pgvector 向量相似度排序，全部在「同一座資料庫、同一個 MVCC 快照」內原子完成，徹底告別三套資料庫之間的 ETL 延遲。'
        },
        'zh-hans': {
          stageTitle: '单一 ACID 事务完成混合式 GraphRAG · pgvector + Apache AGE + 关系型 SQL',
          note: '这正是 PostgreSQL + Apache AGE 最核心的杀手锏：图谱遍历、实时关系型合约表与 pgvector 向量相似度排序，全部在“同一座数据库、同一个 MVCC 快照”内原子完成，彻底告别多库之间的 ETL 延迟。'
        }
      }
    }
  };

  function renderMiniGraphSvg(sc) {
    var map = {};
    sc.nodes.forEach(function (n) { map[n.id] = n; });
    var parts = [];
    parts.push('<rect x="1" y="1" width="638" height="213" fill="#F0EFEB" stroke="#DEDDD6" stroke-width="0.7"/>');

    // Subtle dot grid
    for (var gx = 40; gx <= 600; gx += 56) {
      for (var gy = 34; gy <= 184; gy += 50) {
        parts.push('<circle cx="' + gx + '" cy="' + gy + '" r="1" fill="#D8D7D1"/>');
      }
    }

    // Draw edges first
    sc.edges.forEach(function (e) {
      var a = map[e.from];
      var b = map[e.to];
      if (!a || !b) return;
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / dist;
      var uy = dy / dist;
      var x1 = a.x + ux * (a.r + 3);
      var y1 = a.y + uy * (a.r + 3);
      var x2 = b.x - ux * (b.r + 8);
      var y2 = b.y - uy * (b.r + 8);
      var stroke = e.active ? '#1C1C1A' : '#B0AFA9';
      var sw = e.active ? '1.6' : '0.9';
      var dash = e.active ? '' : ' stroke-dasharray="4 3"';

      parts.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + dash + '/>');

      // Arrowhead
      var ax = b.x - ux * (b.r + 2);
      var ay = b.y - uy * (b.r + 2);
      var px = -uy * 4;
      var py = ux * 4;
      var bx = ax - ux * 7;
      var by = ay - uy * 7;
      parts.push('<polygon points="' + ax.toFixed(1) + ',' + ay.toFixed(1) + ' ' + (bx + px).toFixed(1) + ',' + (by + py).toFixed(1) + ' ' + (bx - px).toFixed(1) + ',' + (by - py).toFixed(1) + '" fill="' + stroke + '"/>');

      // Label pill centered on edge
      var mx = (x1 + x2) / 2;
      var my = (y1 + y2) / 2;
      var pw = Math.max(58, e.label.length * 6.5 + 12);
      parts.push('<rect x="' + (mx - pw / 2).toFixed(1) + '" y="' + (my - 9).toFixed(1) + '" width="' + pw.toFixed(1) + '" height="18" fill="#F0EFEB" stroke="' + (e.active ? '#1C1C1A' : '#C6C5BF') + '" stroke-width="0.7"/>');
      parts.push('<text x="' + mx.toFixed(1) + '" y="' + (my + 3.5).toFixed(1) + '" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.8" font-weight="' + (e.active ? '700' : '600') + '" fill="' + (e.active ? '#1C1C1A' : '#8F8E88') + '">' + esc(e.label) + '</text>');
    });

    // Draw nodes
    sc.nodes.forEach(function (n) {
      if (n.hero) {
        parts.push('<circle cx="' + n.x + '" cy="' + n.y + '" r="' + (n.r + 5) + '" fill="none" stroke="#8F8E88" stroke-width="0.9" stroke-dasharray="3 3"/>');
      }
      var fill = n.hero ? '#1C1C1A' : (n.active ? '#E8E7E1' : '#F0EFEB');
      var stroke = n.hero ? '#1C1C1A' : (n.active ? '#1C1C1A' : '#B0AFA9');
      var sw = n.active ? '1.4' : '0.9';
      var lblColor = n.hero ? '#C9C7BD' : (n.active ? '#65645E' : '#8F8E88');
      var nameColor = n.hero ? '#F0EFEB' : (n.active ? '#1C1C1A' : '#8F8E88');
      parts.push('<circle cx="' + n.x + '" cy="' + n.y + '" r="' + n.r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>');
      parts.push('<text x="' + n.x + '" y="' + (n.y - 3) + '" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="8.2" font-weight="700" fill="' + lblColor + '">' + esc(n.label) + '</text>');
      parts.push('<text x="' + n.x + '" y="' + (n.y + 10) + '" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="700" fill="' + nameColor + '">' + esc(n.name) + '</text>');
    });

    return parts.join('');
  }

  function initModelLab(root) {
    var lang = root.getAttribute('data-lang') || 'en';
    var buttons = root.querySelectorAll('[data-age-q]');
    var svgEl = root.querySelector('[data-age-svg]');
    var stageTitleEl = root.querySelector('[data-age-stage-title]');
    var triplesEl = root.querySelector('[data-age-triples]');
    var sqlEl = root.querySelector('[data-age-sql]');
    var cypherEl = root.querySelector('[data-age-cypher]');
    var noteEl = root.querySelector('[data-age-note]');
    var mHops = root.querySelector('[data-age-m="hops"]');
    var mJoins = root.querySelector('[data-age-m="joins"]');
    var mCypher = root.querySelector('[data-age-m="cypher"]');
    var mSync = root.querySelector('[data-age-m="sync"]');

    function selectScenario(key) {
      var sc = LAB1_SCENARIOS[key] || LAB1_SCENARIOS.hop1;
      var loc = sc.text[lang] || sc.text.en;

      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-age-q') === key ? 'true' : 'false');
      });

      if (svgEl) svgEl.innerHTML = renderMiniGraphSvg(sc);
      if (stageTitleEl) stageTitleEl.textContent = loc.stageTitle;
      if (triplesEl) {
        triplesEl.innerHTML = sc.triples
          .map(function (t) { return '<span class="age-triple-pill">' + esc(t) + '</span>'; })
          .join('');
      }
      if (mHops) mHops.textContent = sc.metrics.hops;
      if (mJoins) mJoins.textContent = sc.metrics.joins;
      if (mCypher) mCypher.textContent = sc.metrics.cypher;
      if (mSync) mSync.textContent = sc.metrics.sync;
      if (sqlEl) sqlEl.textContent = sc.sql;
      if (cypherEl) cypherEl.textContent = sc.age;
      if (noteEl) noteEl.textContent = loc.note;
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectScenario(btn.getAttribute('data-age-q'));
      });
    });

    selectScenario('hop1');
  }

  /* =========================================================================
   * LAB 02: POSTGRESQL + AGE STORAGE INTERNALS & LICENSING WORKBENCH
   * ========================================================================= */
  var LAB2_ITEMS = {
    schema: {
      codeHead: 'ag_catalog Metadata & Graph Bootstrap SQL',
      code:
        "CREATE EXTENSION IF NOT EXISTS age;\n" +
        "LOAD 'age';\n" +
        "SET search_path = ag_catalog, \"$user\", public;\n\n" +
        "-- Creates PostgreSQL schema 'supply_kg' + registry rows\n" +
        "SELECT create_graph('supply_kg');\n\n" +
        "-- Inspect registered graphs & labels directly in SQL\n" +
        "SELECT graphid, name, namespace FROM ag_catalog.ag_graph;\n" +
        "SELECT name, kind, relation FROM ag_catalog.ag_label\n" +
        "WHERE graph = (SELECT graphid FROM ag_catalog.ag_graph\n" +
        "               WHERE name = 'supply_kg');",
      en: {
        verdict: 'Every Apache AGE graph is a first-class PostgreSQL schema registered in ag_catalog',
        badge: 'NAMESPACE + CATALOG',
        structTitle: 'ag_catalog Core Registry Tables',
        cols: ['Object', 'Role in PostgreSQL'],
        rows: [
          ['ag_catalog.ag_graph', 'Maps each graph name to its OID & PG schema namespace'],
          ['ag_catalog.ag_label', 'Maps vertex (v) and edge (e) labels to physical PG tables'],
          ['supply_kg (schema)', 'Dedicated PG schema isolating all label tables & sequences'],
          ['shared_preload_libraries', 'Add age in postgresql.conf to skip per-session LOAD']
        ],
        tip: 'Tip: Because each graph is a normal PostgreSQL schema, standard pg_dump, WAL archiving, roles/GRANTs, and Row Level Security (added in AGE v1.7.0) govern your graph data automatically.'
      },
      'zh-hant': {
        verdict: '每一座 Apache AGE 圖譜，底層就是註冊在 ag_catalog 內的標準 PostgreSQL Schema',
        badge: 'NAMESPACE + CATALOG',
        structTitle: 'ag_catalog 核心中繼資料表',
        cols: ['系統物件', '在 PostgreSQL 中的角色'],
        rows: [
          ['ag_catalog.ag_graph', '記錄每座圖譜的名稱、graphid 與對應 PG Schema 命名空間'],
          ['ag_catalog.ag_label', '記錄每個頂點（v）與邊（e）標籤對應的實體資料表 OID'],
          ['supply_kg（Schema）', '自動建立的專屬 Schema，隔離所有標籤表與 Sequence'],
          ['shared_preload_libraries', '於 postgresql.conf 預載 age，可省去每次連線手動 LOAD']
        ],
        tip: '實務提示：正因為圖譜本身就是標準 PostgreSQL Schema，既有的 pg_dump、WAL 時間點還原、角色權限控管與資料列層級安全（AGE v1.7.0 起支援 RLS）全數原生通用。'
      },
      'zh-hans': {
        verdict: '每一座 Apache AGE 图谱，底层都是注册在 ag_catalog 内的标准 PostgreSQL Schema',
        badge: 'NAMESPACE + CATALOG',
        structTitle: 'ag_catalog 核心元数据表',
        cols: ['系统对象', '在 PostgreSQL 中的角色'],
        rows: [
          ['ag_catalog.ag_graph', '记录每座图谱的名称、graphid 与对应 PG Schema 命名空间'],
          ['ag_catalog.ag_label', '记录每个顶点（v）与边（e）标签对应的物理数据表 OID'],
          ['supply_kg（Schema）', '自动创建的专属 Schema，隔离所有标签表与 Sequence'],
          ['shared_preload_libraries', '在 postgresql.conf 预加载 age，省去每次会话手动 LOAD']
        ],
        tip: '实战提示：正因为图谱本身就是标准 PostgreSQL Schema，现有的 pg_dump、WAL 时间点恢复、角色权限与行级安全（AGE v1.7.0 起支持 RLS）全部开箱即用。'
      }
    },
    vertex: {
      codeHead: 'Vertex Table Inheritance & 64-bit graphid Layout',
      code:
        "-- Every vertex label inherits from _ag_label_vertex\n" +
        "-- Physical table: supply_kg.\"Part\"\n" +
        "-- Columns: id (graphid PRIMARY KEY), properties (agtype)\n\n" +
        "SELECT create_vlabel('supply_kg', 'Part');\n\n" +
        "-- Inspect physical rows via standard SQL\n" +
        "SELECT id, properties FROM supply_kg.\"Part\" LIMIT 5;\n\n" +
        "-- 64-bit graphid bit-packing (src/include/utils/graphid.h):\n" +
        "-- [ High 16 bits: label_id (1..65535) ]\n" +
        "-- [ Low  48 bits: entry_id (0..281,474,976,710,655) ]",
      en: {
        verdict: 'Vertex tables inherit _ag_label_vertex and pack (label_id | entry_id) into a 64-bit graphid',
        badge: '16-BIT LABEL + 48-BIT ID',
        structTitle: 'Physical Layout: supply_kg."Part"',
        cols: ['Column / Bit Slice', 'Type & Internal Meaning'],
        rows: [
          ['id (PK, B-Tree)', 'graphid (int64) — globally unique within the graph'],
          ['High 16 bits', 'label_id (1..65,535) — identifies exact label table in O(1)'],
          ['Low 48 bits', 'entry_id (up to 281 trillion per label via PG sequence)'],
          ['properties', 'agtype — JSONB-superset storing arbitrary node attributes']
        ],
        tip: 'Why this bit-packing matters: When traversing from an edge, AGE shifts graphid right by 48 bits to know the exact target label table immediately — no extra metadata join required.'
      },
      'zh-hant': {
        verdict: '頂點表繼承自 _ag_label_vertex，並把 label_id 與流水號壓進 64 位元 graphid',
        badge: '16-BIT LABEL + 48-BIT ID',
        structTitle: '實體表結構：supply_kg."Part"',
        cols: ['欄位 / 位元切片', '型別與底層設計意義'],
        rows: [
          ['id（主鍵 B-Tree）', 'graphid（int64）— 在單一圖譜內全域唯一'],
          ['高 16 位元', 'label_id（1..65,535）— O(1) 直接反查所屬實體標籤表'],
          ['低 48 位元', 'entry_id（每標籤最高 281 兆筆，由 PG Sequence 生成）'],
          ['properties', 'agtype — JSONB 超集合，存放半結構化節點鍵值屬性']
        ],
        tip: '關鍵巧思：遍歷一條邊時，執行器只需將 graphid 右移 48 位元就能立刻知道目標節點屬於哪張實體表，無須額外查詢中繼表。'
      },
      'zh-hans': {
        verdict: '顶点表继承自 _ag_label_vertex，并将 label_id 与序列号打包进 64 位 graphid',
        badge: '16-BIT LABEL + 48-BIT ID',
        structTitle: '物理表结构：supply_kg."Part"',
        cols: ['列 / 位元切片', '类型与底层设计含义'],
        rows: [
          ['id（主键 B-Tree）', 'graphid（int64）— 在单座图谱内全局唯一'],
          ['高 16 位', 'label_id（1..65,535）— O(1) 直接定位所属物理标签表'],
          ['低 48 位', 'entry_id（每标签上限 281 万亿条，由 PG Sequence 生成）'],
          ['properties', 'agtype — JSONB 超集，存储半结构化节点键值属性']
        ],
        tip: '关键巧思：沿边遍历时，执行器只需将 graphid 右移 48 位即可立即得知目标节点位于哪张物理表，无需额外查询元数据表。'
      }
    },
    edge: {
      codeHead: 'Edge Table Layout & Traversal Index DDL',
      code:
        "-- Every edge label inherits from _ag_label_edge\n" +
        "-- Physical table: supply_kg.\"SUPPLIES\"\n" +
        "SELECT create_elabel('supply_kg', 'SUPPLIES');\n\n" +
        "-- Crucial B-Tree indexes for fast multi-hop expansion!\n" +
        "CREATE INDEX idx_supplies_start\n" +
        "  ON supply_kg.\"SUPPLIES\" USING btree (start_id);\n" +
        "CREATE INDEX idx_supplies_end\n" +
        "  ON supply_kg.\"SUPPLIES\" USING btree (end_id);\n" +
        "CREATE INDEX idx_supplies_pair\n" +
        "  ON supply_kg.\"SUPPLIES\" USING btree (start_id, end_id);",
      en: {
        verdict: 'Edge tables inherit _ag_label_edge and connect vertices via indexed start_id / end_id pointers',
        badge: 'DIRECTED EDGE TABLE',
        structTitle: 'Physical Layout: supply_kg."SUPPLIES"',
        cols: ['Column', 'Type & Traversal Role'],
        rows: [
          ['id', 'graphid — unique edge identifier (label_id | entry_id)'],
          ['start_id', 'graphid — source vertex pointer (index for outgoing hops)'],
          ['end_id', 'graphid — target vertex pointer (index for incoming hops)'],
          ['properties', 'agtype — edge weights, timestamps, lead_days, confidence']
        ],
        tip: 'Performance rule #1: Always add B-Tree indexes on start_id and end_id for large edge tables so PostgreSQL chooses Index Scans instead of Sequential Scans during multi-hop MATCH queries.'
      },
      'zh-hant': {
        verdict: '邊表繼承自 _ag_label_edge，透過建立索引的 start_id 與 end_id 指標串接兩端頂點',
        badge: 'DIRECTED EDGE TABLE',
        structTitle: '實體表結構：supply_kg."SUPPLIES"',
        cols: ['欄位名稱', '型別與圖譜遍歷角色'],
        rows: [
          ['id', 'graphid — 邊的唯一識別碼（label_id | entry_id）'],
          ['start_id', 'graphid — 起點頂點指標（順向出邊遍歷必建索引）'],
          ['end_id', 'graphid — 終點頂點指標（反向入邊遍歷必建索引）'],
          ['properties', 'agtype — 邊的權重、時間戳、lead_days 或信心分數']
        ],
        tip: '效能調校第一鐵則：只要邊表資料量上萬，務必在 start_id 與 end_id 上建立 B-Tree 索引，讓 PostgreSQL 規劃器在多跳 MATCH 時優先走 Index Scan 而非全表掃描。'
      },
      'zh-hans': {
        verdict: '边表继承自 _ag_label_edge，通过带索引的 start_id 与 end_id 指针串联两端顶点',
        badge: 'DIRECTED EDGE TABLE',
        structTitle: '物理表结构：supply_kg."SUPPLIES"',
        cols: ['列名', '类型与图谱遍历角色'],
        rows: [
          ['id', 'graphid — 边的唯一标识符（label_id | entry_id）'],
          ['start_id', 'graphid — 起点顶点指针（正向出边遍历必建索引）'],
          ['end_id', 'graphid — 终点顶点指针（反向入边遍历必建索引）'],
          ['properties', 'agtype — 边的权重、时间戳、lead_days 或置信度']
        ],
        tip: '性能调优第一铁律：只要边表数据量增长，务必在 start_id 与 end_id 上建立 B-Tree 索引，让 PostgreSQL 优化器在多跳 MATCH 时走 Index Scan 而非全表扫描。'
      }
    },
    agtype: {
      codeHead: 'agtype GIN & Property Expression Indexes',
      code:
        "-- 1. General GIN index on all JSON-like vertex properties\n" +
        "CREATE INDEX idx_vendor_props_gin\n" +
        "  ON supply_kg.\"Vendor\" USING gin (properties);\n\n" +
        "-- 2. Targeted B-Tree index for high-selectivity lookup keys\n" +
        "CREATE INDEX idx_vendor_name_btree\n" +
        "  ON supply_kg.\"Vendor\" USING btree (\n" +
        "    ag_catalog.agtype_access_operator(\n" +
        "      VARIADIC ARRAY[properties, '\"name\"'::agtype]\n" +
        "    )\n" +
        "  );\n\n" +
        "-- 3. Cast agtype cleanly to native PG text / jsonb / int\n" +
        "SELECT (v #>> '{}')::text FROM cypher(...) AS (v agtype);",
      en: {
        verdict: 'agtype extends PostgreSQL JSONB with native vertex, edge, path, and numeric graph primitives',
        badge: 'JSONB SUPERSET + GIN',
        structTitle: 'agtype Capabilities & Indexing Strategy',
        cols: ['Feature', 'Engineering Detail'],
        rows: [
          ['Data model', 'Binary JSONB-like superset supporting vertex/edge/path values'],
          ['GIN index', 'Accelerates @> containment & dynamic property filters'],
          ['B-Tree expr index', 'Sub-millisecond exact lookups on hot keys (e.g. code, email)'],
          ['v1.8.0 speedup', 'Composite vertex/edge types cut redundant agtype encode/decode']
        ],
        tip: 'Use GIN on properties when queries filter on arbitrary ad-hoc keys, and add a focused B-Tree expression index on your primary business lookup key (such as user_id, sku, or email).'
      },
      'zh-hant': {
        verdict: 'agtype 是擴展自 PostgreSQL JSONB 的二進位型別，原生支援頂點、邊與路徑物件',
        badge: 'JSONB SUPERSET + GIN',
        structTitle: 'agtype 特性與索引策略',
        cols: ['機制項目', '底層工程細節'],
        rows: [
          ['資料結構', '二進位 JSONB 超集合，可直接封裝 vertex / edge / path'],
          ['GIN 索引', '加速任意鍵值包含查詢（@>）與多屬性動態篩選'],
          ['B-Tree 運算式索引', '針對高頻查詢鍵（如 code、email）達成次毫秒精準定位'],
          ['v1.8.0 效能升級', '新增複合 vertex/edge 型別，大幅減少重複 agtype 編解碼開銷']
        ],
        tip: '索引搭配建議：未知動態屬性用 GIN (properties) 兜底；高頻精準查詢的主業務鍵（如 sku、email、account_id）再補一條 B-Tree 運算式索引最省記憶體又最快。'
      },
      'zh-hans': {
        verdict: 'agtype 是扩展自 PostgreSQL JSONB 的二进制类型，原生封装顶点、边与路径对象',
        badge: 'JSONB SUPERSET + GIN',
        structTitle: 'agtype 特性与索引策略',
        cols: ['机制项目', '底层工程细节'],
        rows: [
          ['数据结构', '二进制 JSONB 超集，可直接承载 vertex / edge / path'],
          ['GIN 索引', '加速任意键值包含查询（@>）与多属性动态过滤'],
          ['B-Tree 表达式索引', '针对高频查找键（如 code、email）实现亚毫秒精确定位'],
          ['v1.8.0 性能升级', '新增复合 vertex/edge 类型，显著降低重复 agtype 编解码开销']
        ],
        tip: '索引搭配建议：不固定的动态属性用 GIN (properties) 兜底；高频精确匹配的核心业务键（如 sku、email、account_id）再补一条 B-Tree 表达式索引最省内存且最快。'
      }
    },
    license: {
      codeHead: 'Commercial Packaging & Compliance Summary',
      code:
        "# Component 1: PostgreSQL\n" +
        "License : PostgreSQL License (OSI-approved, BSD/MIT-like)\n" +
        "Rules   : Free for commercial, SaaS & closed-source OEM.\n" +
        "          Retain copyright notice & permission disclaimer.\n\n" +
        "# Component 2: Apache AGE (ASF Top-Level Project)\n" +
        "License : Apache License 2.0 (Permissive + Patent Grant)\n" +
        "Rules   : Commercial & proprietary embedding allowed.\n" +
        "          No copyleft / no AGPL source-disclosure trigger.\n" +
        "          Keep LICENSE + NOTICE files & mark modified files.\n" +
        "          Respect ASF trademarks (Apache AGE™).",
      en: {
        verdict: 'Permissive Commercial Stack: PostgreSQL License + Apache License 2.0 (Zero Copyleft)',
        badge: 'COMMERCIAL-FRIENDLY',
        structTitle: 'Commercial Licensing Comparison',
        cols: ['Dimension', 'PostgreSQL + Apache AGE'],
        rows: [
          ['SaaS & Commercial Cloud', 'Allowed — no AGPL network copyleft or seat fees'],
          ['Closed-Source / OEM', 'Allowed — can bundle or modify without opening your app'],
          ['Explicit Patent Grant', 'Yes — Apache License 2.0 grants contributor patent rights'],
          ['Mandatory Attribution', 'Retain PG copyright + Apache LICENSE / NOTICE + change notes']
        ],
        tip: 'Concise legal note: Unlike AGPLv3 or enterprise-gated dual-license graph databases, PG + AGE keeps licensing clean for startups and enterprises alike. Always retain LICENSE/NOTICE files and consult legal counsel for complex OEM distribution.'
      },
      'zh-hant': {
        verdict: '寬鬆友善的商用授權組合：PostgreSQL License + Apache License 2.0（無 Copyleft 傳染）',
        badge: 'COMMERCIAL-FRIENDLY',
        structTitle: '商用授權核心檢核表',
        cols: ['商用評估面向', 'PostgreSQL + Apache AGE 條款'],
        rows: [
          ['SaaS 雲端商業服務', '完全允許 — 無 AGPL 網路傳染條款，免額外授權費'],
          ['閉源軟體 / OEM 內嵌', '完全允許 — 可整合進專屬商業產品，無須開源自家程式碼'],
          ['明確專利授權', '具備 — Apache License 2.0 內含貢獻者明示專利授權條款'],
          ['必要法遵義務', '保留 PG 版權聲明、Apache LICENSE／NOTICE 與修改標註']
        ],
        tip: '簡短法務提醒：相較於採 AGPLv3 或企業版雙軌授權的獨立圖資料庫，PG + AGE 對新創 SaaS 與企業內部商用都非常乾淨；發行時只需完整保留 LICENSE／NOTICE 並尊重 Apache 商標規範（複雜 OEM 情境請諮詢專業法務）。'
      },
      'zh-hans': {
        verdict: '宽松友好的商用许可组合：PostgreSQL License + Apache License 2.0（无 Copyleft 传染）',
        badge: 'COMMERCIAL-FRIENDLY',
        structTitle: '商用许可核心核查表',
        cols: ['商用评估维度', 'PostgreSQL + Apache AGE 条款'],
        rows: [
          ['SaaS 云端商业服务', '完全允许 — 无 AGPL 网络传染条款，免额外许可费'],
          ['闭源软件 / OEM 嵌入', '完全允许 — 可集成到专有商业产品，无需开源自有代码'],
          ['明确专利授权', '具备 — Apache License 2.0 内含贡献者明示专利授权条款'],
          ['必要合规义务', '保留 PG 版权声明、Apache LICENSE / NOTICE 与修改说明']
        ],
        tip: '简短法务提示：相较于采用 AGPLv3 或企业版双许可的独立图数据库，PG + AGE 对创业 SaaS 与企业商用都非常清晰；分发时完整保留 LICENSE / NOTICE 并遵守 Apache 商标规范即可（复杂 OEM 场景建议咨询专业法务）。'
      }
    }
  };

  function initInternalsLab(root) {
    var lang = root.getAttribute('data-lang') || 'en';
    var buttons = root.querySelectorAll('[data-age-tab]');
    var verdictEl = root.querySelector('[data-age-verdict]');
    var badgeEl = root.querySelector('[data-age-badge]');
    var structTitleEl = root.querySelector('[data-age-struct-title]');
    var tableEl = root.querySelector('[data-age-table]');
    var codeHeadEl = root.querySelector('[data-age-code-head]');
    var codeEl = root.querySelector('[data-age-code]');
    var tipEl = root.querySelector('[data-age-tip]');

    function selectTab(key) {
      var item = LAB2_ITEMS[key] || LAB2_ITEMS.schema;
      var loc = item[lang] || item.en;

      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-age-tab') === key ? 'true' : 'false');
      });

      if (verdictEl) verdictEl.textContent = loc.verdict;
      if (badgeEl) badgeEl.textContent = loc.badge;
      if (structTitleEl) structTitleEl.textContent = loc.structTitle;
      if (tableEl) {
        var thead = '<thead><tr><th>' + esc(loc.cols[0]) + '</th><th>' + esc(loc.cols[1]) + '</th></tr></thead>';
        var tbody =
          '<tbody>' +
          loc.rows
            .map(function (r) {
              return '<tr><td><strong>' + esc(r[0]) + '</strong></td><td>' + esc(r[1]) + '</td></tr>';
            })
            .join('') +
          '</tbody>';
        tableEl.innerHTML = thead + tbody;
      }
      if (codeHeadEl) codeHeadEl.textContent = item.codeHead;
      if (codeEl) codeEl.textContent = item.code;
      if (tipEl) tipEl.textContent = loc.tip;
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectTab(btn.getAttribute('data-age-tab'));
      });
    });

    selectTab('schema');
  }

  function boot() {
    document.querySelectorAll('[data-age-model]').forEach(initModelLab);
    document.querySelectorAll('[data-age-internals]').forEach(initInternalsLab);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
