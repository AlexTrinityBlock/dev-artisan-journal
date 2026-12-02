(() => {
  'use strict';

  const SYSTEMS = [
    {
      id: 'silo',
      name: 'Silo',
      license: 'AGPL-3.0',
      permissive: false,
      minNodes: 1,
      version2026: '2026.x',
      primaryWorkload: 'migration',
      secondaryWorkloads: ['compliance', 'rust'],
      supportsLockVersioning: true,
      dropInMinioDir: true,
      i18n: {
        en: {
          minNodesLabel: '1 Node',
          strength: 'Drop-in MinIO replacement reading existing MinIO data directories & xl.meta without re-copying',
          tradeoff: 'AGPL-3.0 license; newer community governance — verify legal fit before embedding in proprietary SaaS',
          fitNote: {
            migration: 'Direct xl.meta & MinIO data-dir compatibility eliminates multi-TB bucket re-syncs.',
            compliance: 'Supports S3 Object Lock & Versioning for WORM retention.',
            rust: 'Modern high-concurrency engine, though RustFS leads on raw zero-GC benchmarks.',
          },
        },
        'zh-hant': {
          minNodesLabel: '1 節點',
          strength: '無痛替代 MinIO，可直接讀取既有 MinIO 資料目錄與 xl.meta 格式，免重新搬遷資料',
          tradeoff: '採用 AGPL-3.0 授權；社群治理週期較新，嵌入商業 SaaS 前須評估授權條款',
          fitNote: {
            migration: '原生相容 xl.meta 與 MinIO 資料目錄，省去數十 TB 重新同步的時間與頻寬。',
            compliance: '支援 S3 Object Lock 與版本控制，滿足合規留存需求。',
            rust: '具備高並發表現，但極致零 GC 吞吐仍以 RustFS 為主力。',
          },
        },
        'zh-hans': {
          minNodesLabel: '1 节点',
          strength: '无痛替代 MinIO，可直接读取现有 MinIO 数据目录与 xl.meta 格式，免重新搬迁数据',
          tradeoff: '采用 AGPL-3.0 协议；社区治理周期较新，嵌入商业 SaaS 前须评估协议条款',
          fitNote: {
            migration: '原生兼容 xl.meta 与 MinIO 数据目录，省去数十 TB 重新同步的时间与带宽。',
            compliance: '支持 S3 Object Lock 与版本控制，满足合规留存需求。',
            rust: '具备高并发表现，但极致零 GC 吞吐仍以 RustFS 为主力。',
          },
        },
      },
    },
    {
      id: 'rustfs',
      name: 'RustFS',
      license: 'Apache-2.0',
      permissive: true,
      minNodes: 1,
      version2026: 'v1.0.x (2026)',
      primaryWorkload: 'rust',
      secondaryWorkloads: ['compliance', 'migration', 'edge'],
      supportsLockVersioning: true,
      dropInMinioDir: false,
      i18n: {
        en: {
          minNodesLabel: '1 Node',
          strength: 'Zero-GC Rust engine with MinIO-style S3 API, Object Lock, Versioning & multi-node erasure coding',
          tradeoff: 'Younger ecosystem than Ceph/SeaweedFS; MinIO migration requires bucket sync (not raw disk-dir mount)',
          fitNote: {
            rust: 'Built in Rust for predictable tail latency and high-throughput NVMe object workloads.',
            compliance: 'Full S3 Object Lock & Versioning under permissive Apache-2.0.',
            migration: 'Drop-in S3 API & IAM semantics, but requires rclone/mc mirror from MinIO.',
            edge: 'Single-binary deployment with modest footprint on 1 VM.',
          },
        },
        'zh-hant': {
          minNodesLabel: '1 節點',
          strength: '零 GC Rust 引擎，具備類 MinIO S3 API、Object Lock、版本控制與多節點糾刪碼',
          tradeoff: '生態較 Ceph/SeaweedFS 年輕；從 MinIO 遷移需透過 bucket 同步，無法直接掛載原磁碟目錄',
          fitNote: {
            rust: '以 Rust 打造，無 GC 停頓，適合高吞吐 NVMe 與低尾延遲工作負載。',
            compliance: '在 Apache-2.0 寬鬆授權下完整提供 S3 Object Lock 與版本控制。',
            migration: 'S3 API 與 IAM 語意高度相容，但需透過 rclone/mc 進行資料同步遷移。',
            edge: '單一執行檔即可於 1 台 VM 啟動，資源開銷可控。',
          },
        },
        'zh-hans': {
          minNodesLabel: '1 节点',
          strength: '零 GC Rust 引擎，具备类 MinIO S3 API、Object Lock、版本控制与多节点纠删码',
          tradeoff: '生态较 Ceph/SeaweedFS 年轻；从 MinIO 迁移需通过 bucket 同步，无法直接挂载原磁盘目录',
          fitNote: {
            rust: '以 Rust 打造，无 GC 停顿，适合高吞吐 NVMe 与低尾延迟工作负载。',
            compliance: '在 Apache-2.0 宽松协议下完整提供 S3 Object Lock 与版本控制。',
            migration: 'S3 API 与 IAM 语义高度兼容，但需通过 rclone/mc 进行数据同步迁移。',
            edge: '单一可执行文件即可在 1 台 VM 启动，资源开销可控。',
          },
        },
      },
    },
    {
      id: 'versitygw',
      name: 'VersityGW',
      license: 'Apache-2.0',
      permissive: true,
      minNodes: 1,
      version2026: 'v1.x (2026)',
      primaryWorkload: 'posix',
      secondaryWorkloads: ['compliance', 'migration'],
      supportsLockVersioning: true,
      dropInMinioDir: false,
      i18n: {
        en: {
          minNodesLabel: '1 Node',
          strength: 'Stateless Go S3 gateway over existing POSIX filesystems (ZFS/XFS/Lustre) with zero data re-ingest',
          tradeoff: 'No built-in distributed storage engine; durability & replication depend entirely on underlying FS',
          fitNote: {
            posix: 'Exposes existing POSIX directories as S3 buckets while preserving direct local file access.',
            compliance: 'Supports S3 Object Lock & Versioning when backed by compatible POSIX/ZFS storage.',
            migration: 'Zero re-ingest for POSIX-backed datasets; standard S3 sync for MinIO buckets.',
          },
        },
        'zh-hant': {
          minNodesLabel: '1 節點',
          strength: '無狀態 Go S3 閘道直接疊加於現有 POSIX 檔案系統（ZFS/XFS/Lustre），免搬遷即可雙向存取',
          tradeoff: '無內建分散式儲存引擎；資料持久性與複寫能力完全取決於底層檔案系統',
          fitNote: {
            posix: '直接將既有 POSIX 目錄暴露為 S3 Bucket，同時保留本機檔案系統雙向讀寫能力。',
            compliance: '搭配相容 POSIX/ZFS 後端時可支援 S3 Object Lock 與版本控制。',
            migration: '若資料本就在 POSIX 儲存上可零搬遷啟用；MinIO 資料則需走 S3 同步。',
          },
        },
        'zh-hans': {
          minNodesLabel: '1 节点',
          strength: '无状态 Go S3 网关直接叠加于现有 POSIX 文件系统（ZFS/XFS/Lustre），免搬迁即可双向访问',
          tradeoff: '无内置分布式存储引擎；数据持久性与复制能力完全取决于底层文件系统',
          fitNote: {
            posix: '直接将现有 POSIX 目录暴露为 S3 Bucket，同时保留本地文件系统双向读写能力。',
            compliance: '搭配兼容 POSIX/ZFS 后端时可支持 S3 Object Lock 与版本控制。',
            migration: '若数据本就在 POSIX 存储上可零搬迁启用；MinIO 数据则需走 S3 同步。',
          },
        },
      },
    },
    {
      id: 'seaweedfs',
      name: 'SeaweedFS',
      license: 'Apache-2.0',
      permissive: true,
      minNodes: 1,
      version2026: 'v4.x (2026)',
      primaryWorkload: 'smallfiles',
      secondaryWorkloads: ['posix', 'compliance'],
      supportsLockVersioning: true,
      dropInMinioDir: false,
      i18n: {
        en: {
          minNodesLabel: '1 Node',
          strength: 'O(1) disk seek volume architecture for billions of small files, plus native FUSE POSIX & S3 gateway',
          tradeoff: 'Requires operating Master + Volume + Filer components; S3 IAM/Lock semantics trail dedicated S3 engines',
          fitNote: {
            smallfiles: 'Packs millions of small objects into append-only volumes with minimal inode/seek overhead.',
            posix: 'Provides FUSE mount via Filer alongside S3 API, though VersityGW is simpler for pure POSIX.',
            compliance: 'Supports bucket versioning & retention policies via Filer metadata.',
          },
        },
        'zh-hant': {
          minNodesLabel: '1 節點',
          strength: 'O(1) 磁碟尋址卷架構專為數十億小檔案打造，同時支援原生 FUSE POSIX 與 S3 閘道',
          tradeoff: '需維運 Master + Volume + Filer 多組件；S3 IAM 與鎖定語意不如專職 S3 引擎完整',
          fitNote: {
            smallfiles: '將海量小檔案封裝於循序寫入的 Volume 中，大幅降低 inode 與磁碟尋址開銷。',
            posix: '可透過 Filer 掛載 FUSE POSIX 與 S3 並存，但純 POSIX 橋接以 VersityGW 更輕量。',
            compliance: '透過 Filer 元資料支援版本控制與鎖定策略。',
          },
        },
        'zh-hans': {
          minNodesLabel: '1 节点',
          strength: 'O(1) 磁盘寻址卷架构专为数十亿小文件打造，同时支持原生 FUSE POSIX 与 S3 网关',
          tradeoff: '需运维 Master + Volume + Filer 多组件；S3 IAM 与锁定语义不如专职 S3 引擎完整',
          fitNote: {
            smallfiles: '将海量小文件封装于顺序写入的 Volume 中，大幅降低 inode 与磁盘寻址开销。',
            posix: '可通过 Filer 挂载 FUSE POSIX 与 S3 并存，但纯 POSIX 桥接以 VersityGW 更轻量。',
            compliance: '通过 Filer 元数据支持版本控制与锁定策略。',
          },
        },
      },
    },
    {
      id: 'garage',
      name: 'Garage',
      license: 'AGPL-3.0',
      permissive: false,
      minNodes: 3,
      version2026: 'v1.x / v2.x (2026)',
      primaryWorkload: 'edge',
      secondaryWorkloads: ['rust'],
      supportsLockVersioning: false,
      dropInMinioDir: false,
      i18n: {
        en: {
          minNodesLabel: '3+ Nodes',
          strength: 'Geo-distributed Rust CRDT store running in ~100 MB RAM per node; resilient across WAN & edge links',
          tradeoff: 'No Object Versioning or Object Lock; AGPL-3.0 license; production quorum expects 3+ nodes',
          fitNote: {
            edge: 'Ultra-low memory footprint (~100 MB RAM) and CRDT metadata built for multi-site edge clusters.',
            rust: 'Written in Rust with minimal resource usage, though optimized for WAN resilience over raw single-rack IOPS.',
          },
        },
        'zh-hant': {
          minNodesLabel: '3+ 節點',
          strength: '跨區分散式 Rust CRDT 儲存，單節點僅需約 100 MB RAM，擅長 WAN 與邊緣弱網環境',
          tradeoff: '不支援 Object Versioning 與 Object Lock；採用 AGPL-3.0 授權；生產環境需 3+ 節點仲裁',
          fitNote: {
            edge: '極低記憶體佔用（約 100 MB RAM）與 CRDT 元資料設計，專為邊緣與跨區叢集打造。',
            rust: 'Rust 實作且資源極省，但設計重心偏向廣域網容錯而非單機極限吞吐。',
          },
        },
        'zh-hans': {
          minNodesLabel: '3+ 节点',
          strength: '跨区分布式 Rust CRDT 存储，单节点仅需约 100 MB RAM，擅长 WAN 与边缘弱网环境',
          tradeoff: '不支持 Object Versioning 与 Object Lock；采用 AGPL-3.0 协议；生产环境需 3+ 节点仲裁',
          fitNote: {
            edge: '极低内存占用（约 100 MB RAM）与 CRDT 元数据设计，专为边缘与跨区集群打造。',
            rust: 'Rust 实现且资源极省，但设计重心偏向广域网容错而非单机极限吞吐。',
          },
        },
      },
    },
    {
      id: 'ceph',
      name: 'Ceph RGW',
      license: 'LGPL-2.1 / LGPL-3.0',
      permissive: true,
      minNodes: 3,
      version2026: 'Squid / Tentacle (2026)',
      primaryWorkload: 'compliance',
      secondaryWorkloads: ['smallfiles'],
      supportsLockVersioning: true,
      dropInMinioDir: false,
      i18n: {
        en: {
          minNodesLabel: '3+ Nodes',
          strength: 'Battle-tested enterprise S3 with WORM Object Lock, Versioning, KMS, multi-site replication & LGPL license',
          tradeoff: 'Heavy operational & RAM footprint; requires 3+ nodes minimum and dedicated Ceph/Rook expertise',
          fitNote: {
            compliance: 'Gold standard for enterprise WORM Object Lock, Bucket Versioning, KMS & audit compliance.',
            smallfiles: 'Handles large-scale object fleets on BlueStore, though SeaweedFS is lighter for tiny files.',
          },
        },
        'zh-hant': {
          minNodesLabel: '3+ 節點',
          strength: '久經考驗的企業級 S3，完整支援 WORM Object Lock、版本控制、KMS、多站複寫與 LGPL 授權',
          tradeoff: '維運與記憶體門檻高；至少需 3+ 節點與專職 Ceph/Rook 叢集維運經驗',
          fitNote: {
            compliance: '企業級 WORM Object Lock、版本控制、KMS 與稽核合規的業界標竿。',
            smallfiles: 'BlueStore 可承載大規模物件，但極大量小檔案場景以 SeaweedFS 更輕巧。',
          },
        },
        'zh-hans': {
          minNodesLabel: '3+ 节点',
          strength: '久经考验的企业级 S3，完整支持 WORM Object Lock、版本控制、KMS、多站复制与 LGPL 协议',
          tradeoff: '运维与内存门槛高；至少需 3+ 节点与专职 Ceph/Rook 集群运维经验',
          fitNote: {
            compliance: '企业级 WORM Object Lock、版本控制、KMS 与审计合规的业界标杆。',
            smallfiles: 'BlueStore 可承载大规模对象，但极大量小文件场景以 SeaweedFS 更轻巧。',
          },
        },
      },
    },
  ];

  const I18N = {
    en: {
      kicker: 'Interactive Decision Matrix · 2026 Self-Hosted S3',
      title: '2026 Self-Hosted S3 Object Storage Decision Matrix & Workload Matcher',
      licenseLabel: '1. License Requirement',
      nodesLabel: '2. Node Count',
      workloadLabel: '3. Priority Workload',
      licenses: [
        { id: 'any', label: 'Any License' },
        { id: 'permissive', label: 'Permissive Only (Apache-2.0 / LGPL)' },
      ],
      nodes: [
        { id: 'single', label: 'Single Node / 1 VM' },
        { id: 'cluster', label: '3+ Nodes Cluster' },
      ],
      workloads: [
        { id: 'migration', label: 'Zero Migration (Drop-in MinIO)' },
        { id: 'posix', label: 'POSIX Dual Access' },
        { id: 'smallfiles', label: 'Massive Small Files' },
        { id: 'edge', label: 'Ultra-Low RAM (Edge)' },
        { id: 'compliance', label: 'Enterprise Compliance (Lock/Versioning)' },
        { id: 'rust', label: 'High-Throughput Rust' },
      ],
      recHeading: 'Ranked Recommendations',
      recEmpty: 'No system satisfies all selected constraints simultaneously.',
      tableHeading: 'Full 6-System Comparison Matrix',
      cols: {
        system: 'System',
        license: 'License',
        minNodes: 'Min Nodes',
        version: '2026 Version',
        strength: 'Key Strength',
        tradeoff: 'Critical Tradeoff / Gotcha',
      },
      badges: {
        topPick: 'TOP MATCH',
        viable: 'VIABLE FIT',
        general: 'COMPATIBLE',
        disqLicense: 'DIMMED: AGPL-3.0',
        disqNodes: 'DIMMED: 3+ NODES REQ.',
        disqLock: 'INCOMPATIBLE: NO LOCK/VERSIONING',
      },
      rankLabel: (n) => `#${n}`,
      statusSummary: (matched, total) => `${matched} of ${total} systems qualify`,
      footLeft: '6-System S3 Compatibility & Operations Matrix (2026)',
    },
    'zh-hant': {
      kicker: '互動決策矩陣 · 2026 自架 S3 物件儲存',
      title: '2026 自架 S3 物件儲存決策矩陣 & 工作負載配對器',
      licenseLabel: '1. 授權條款要求',
      nodesLabel: '2. 節點規模',
      workloadLabel: '3. 優先工作負載',
      licenses: [
        { id: 'any', label: '不限授權 (Any)' },
        { id: 'permissive', label: '僅寬鬆授權 (Apache-2.0 / LGPL)' },
      ],
      nodes: [
        { id: 'single', label: '單節點 / 1 台 VM' },
        { id: 'cluster', label: '3+ 節點叢集' },
      ],
      workloads: [
        { id: 'migration', label: '零搬遷 (無痛替換 MinIO 目錄)' },
        { id: 'posix', label: 'POSIX 雙向存取' },
        { id: 'smallfiles', label: '海量小檔案' },
        { id: 'edge', label: '極低記憶體 (邊緣節點)' },
        { id: 'compliance', label: '企業合規 (Object Lock / 版本控制)' },
        { id: 'rust', label: '高吞吐 Rust 引擎' },
      ],
      recHeading: '推薦排序結果',
      recEmpty: '目前條件組合沒有完全符合的系統。',
      tableHeading: '六大系統完整對照表',
      cols: {
        system: '系統',
        license: '授權',
        minNodes: '最低節點',
        version: '2026 版本',
        strength: '核心優勢',
        tradeoff: '關鍵取捨 / 注意事項',
      },
      badges: {
        topPick: '最佳首選',
        viable: '可行方案',
        general: '相容可用',
        disqLicense: '已排除：AGPL-3.0',
        disqNodes: '已排除：需 3+ 節點',
        disqLock: '不相容：無 Lock/版本控制',
      },
      rankLabel: (n) => `#${n}`,
      statusSummary: (matched, total) => `${matched} / ${total} 套系統符合條件`,
      footLeft: '2026 六大自架 S3 相容性與維運決策矩陣',
    },
    'zh-hans': {
      kicker: '交互决策矩阵 · 2026 自建 S3 对象存储',
      title: '2026 自建 S3 对象存储决策矩阵 & 工作负载匹配器',
      licenseLabel: '1. 开源协议要求',
      nodesLabel: '2. 节点规模',
      workloadLabel: '3. 优先工作负载',
      licenses: [
        { id: 'any', label: '不限协议 (Any)' },
        { id: 'permissive', label: '仅宽松协议 (Apache-2.0 / LGPL)' },
      ],
      nodes: [
        { id: 'single', label: '单节点 / 1 台 VM' },
        { id: 'cluster', label: '3+ 节点集群' },
      ],
      workloads: [
        { id: 'migration', label: '零迁移 (无痛替换 MinIO 目录)' },
        { id: 'posix', label: 'POSIX 双向访问' },
        { id: 'smallfiles', label: '海量小文件' },
        { id: 'edge', label: '极低内存 (边缘节点)' },
        { id: 'compliance', label: '企业合规 (Object Lock / 版本控制)' },
        { id: 'rust', label: '高吞吐 Rust 引擎' },
      ],
      recHeading: '推荐排序结果',
      recEmpty: '当前条件组合没有完全符合的系统。',
      tableHeading: '六大系统完整对照表',
      cols: {
        system: '系统',
        license: '协议',
        minNodes: '最低节点',
        version: '2026 版本',
        strength: '核心优势',
        tradeoff: '关键取舍 / 注意事项',
      },
      badges: {
        topPick: '最佳首选',
        viable: '可行方案',
        general: '兼容可用',
        disqLicense: '已排除：AGPL-3.0',
        disqNodes: '已排除：需 3+ 节点',
        disqLock: '不兼容：无 Lock/版本控制',
      },
      rankLabel: (n) => `#${n}`,
      statusSummary: (matched, total) => `${matched} / ${total} 套系统符合条件`,
      footLeft: '2026 六大自建 S3 兼容性与运维决策矩阵',
    },
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function evaluateSystem(sys, state, t) {
    const reasons = [];
    if (state.license === 'permissive' && !sys.permissive) {
      reasons.push(t.badges.disqLicense);
    }
    if (state.nodes === 'single' && sys.minNodes > 1) {
      reasons.push(t.badges.disqNodes);
    }
    if (state.workload === 'compliance' && !sys.supportsLockVersioning) {
      reasons.push(t.badges.disqLock);
    }

    const disqualified = reasons.length > 0;
    let score = 40;
    let tier = 'general';
    let badgeText = t.badges.general;

    if (!disqualified) {
      if (sys.primaryWorkload === state.workload) {
        score = 100;
        tier = 'top';
        badgeText = t.badges.topPick;
      } else if (sys.secondaryWorkloads.includes(state.workload)) {
        score = 70;
        tier = 'viable';
        badgeText = t.badges.viable;
      }
    }

    return {
      sys,
      disqualified,
      reasons,
      score,
      tier,
      badgeText,
    };
  }

  function initDemo(container) {
    if (container.dataset.s3mInit === '1') return;
    container.dataset.s3mInit = '1';

    const langAttr = (container.dataset.lang || 'en').toLowerCase();
    const langKey = I18N[langAttr] ? langAttr : 'en';
    const t = I18N[langKey];

    const state = {
      license: 'any',
      nodes: 'cluster',
      workload: 'migration',
    };

    container.innerHTML = '';

    // Header
    const head = el('div', 's3m-head');
    const headMeta = el('div', 's3m-head-meta');
    headMeta.appendChild(el('div', 's3m-kicker', t.kicker));
    headMeta.appendChild(el('div', 's3m-title', t.title));
    head.appendChild(headMeta);
    const statusPill = el('div', 's3m-status-pill');
    head.appendChild(statusPill);
    container.appendChild(head);

    // Filter Controls
    const controls = el('div', 's3m-controls');

    function buildFilterGroup(labelText, options, currentKey, onSelect) {
      const group = el('div', 's3m-filter-group');
      group.appendChild(el('div', 's3m-section-label', labelText));
      const pills = el('div', 's3m-pill-row');
      const btnMap = {};
      options.forEach((opt) => {
        const btn = el('button', 's3m-pill-btn', opt.label);
        btn.type = 'button';
        btn.addEventListener('click', () => {
          if (state[currentKey] === opt.id) return;
          state[currentKey] = opt.id;
          onSelect();
        });
        btnMap[opt.id] = btn;
        pills.appendChild(btn);
      });
      group.appendChild(pills);
      return { group, btnMap };
    }

    const topFilters = el('div', 's3m-filter-pair');
    const licenseGroup = buildFilterGroup(t.licenseLabel, t.licenses, 'license', render);
    const nodesGroup = buildFilterGroup(t.nodesLabel, t.nodes, 'nodes', render);
    topFilters.appendChild(licenseGroup.group);
    topFilters.appendChild(nodesGroup.group);
    controls.appendChild(topFilters);

    const workloadGroup = buildFilterGroup(t.workloadLabel, t.workloads, 'workload', render);
    controls.appendChild(workloadGroup.group);
    container.appendChild(controls);

    // Recommendations Section
    const recSec = el('div', 's3m-rec-section');
    recSec.appendChild(el('div', 's3m-section-label', t.recHeading));
    const recGrid = el('div', 's3m-rec-grid');
    recSec.appendChild(recGrid);
    container.appendChild(recSec);

    // Comparison Table Section
    const tableSec = el('div', 's3m-table-section');
    tableSec.appendChild(el('div', 's3m-section-label', t.tableHeading));
    const tableWrap = el('div', 's3m-table-wrap');
    const table = el('table', 's3m-table');

    const thead = el('thead');
    const headRow = el('tr');
    [t.cols.system, t.cols.license, t.cols.minNodes, t.cols.version, t.cols.strength, t.cols.tradeoff].forEach(
      (colTitle) => {
        headRow.appendChild(el('th', '', colTitle));
      }
    );
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = el('tbody');
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    tableSec.appendChild(tableWrap);
    container.appendChild(tableSec);

    // Footer
    const foot = el('div', 's3m-foot');
    foot.appendChild(el('span', 's3m-foot-left', t.footLeft));
    const footRight = el('span', 's3m-foot-right');
    foot.appendChild(footRight);
    container.appendChild(foot);

    function syncButtonGroup(btnMap, activeId) {
      Object.keys(btnMap).forEach((id) => {
        const active = id === activeId;
        btnMap[id].classList.toggle('is-active', active);
        btnMap[id].setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function render() {
      syncButtonGroup(licenseGroup.btnMap, state.license);
      syncButtonGroup(nodesGroup.btnMap, state.nodes);
      syncButtonGroup(workloadGroup.btnMap, state.workload);

      const evaluated = SYSTEMS.map((sys) => evaluateSystem(sys, state, t));
      const qualified = evaluated
        .filter((e) => !e.disqualified)
        .sort((a, b) => b.score - a.score);

      statusPill.textContent = t.statusSummary(qualified.length, SYSTEMS.length);

      // Render Ranked Recommendations (top 3 qualified)
      recGrid.innerHTML = '';
      if (qualified.length === 0) {
        recGrid.appendChild(el('div', 's3m-rec-empty', t.recEmpty));
      } else {
        qualified.slice(0, 3).forEach((item, idx) => {
          const loc = item.sys.i18n[langKey];
          const card = el(
            'div',
            `s3m-rec-card ${item.tier === 'top' ? 'is-top' : ''}`
          );

          const cardTop = el('div', 's3m-rec-top');
          cardTop.appendChild(el('span', 's3m-rec-rank', t.rankLabel(idx + 1)));
          cardTop.appendChild(el('span', 's3m-rec-name', item.sys.name));
          cardTop.appendChild(
            el(
              'span',
              `s3m-badge ${item.tier === 'top' ? 's3m-badge--top' : 's3m-badge--viable'}`,
              item.badgeText
            )
          );
          card.appendChild(cardTop);

          const metaRow = el(
            'div',
            's3m-rec-meta',
            `${item.sys.license} · ${loc.minNodesLabel} · ${item.sys.version2026}`
          );
          card.appendChild(metaRow);

          const reasonText =
            (loc.fitNote && loc.fitNote[state.workload]) || loc.strength;
          card.appendChild(el('div', 's3m-rec-desc', reasonText));

          recGrid.appendChild(card);
        });
      }

      // Render Full 6-System Comparison Table (sorted: top match first, then viable/general, then dimmed)
      const tableOrder = [...evaluated].sort((a, b) => {
        if (a.disqualified !== b.disqualified) return a.disqualified ? 1 : -1;
        return b.score - a.score;
      });

      tbody.innerHTML = '';
      tableOrder.forEach((item) => {
        const loc = item.sys.i18n[langKey];
        const tr = el('tr', 's3m-row');
        if (item.disqualified) {
          tr.classList.add('is-dimmed');
        } else if (item.tier === 'top') {
          tr.classList.add('is-highlighted');
        }

        // Col 1: System + Status Badge(s)
        const tdSys = el('td', 's3m-td-system');
        const sysName = el('div', 's3m-sys-name', item.sys.name);
        tdSys.appendChild(sysName);
        if (item.disqualified) {
          item.reasons.forEach((reason) => {
            const isLock = reason === t.badges.disqLock;
            tdSys.appendChild(
              el(
                'span',
                `s3m-badge ${isLock ? 's3m-badge--incompat' : 's3m-badge--dim'}`,
                reason
              )
            );
          });
        } else if (item.tier === 'top') {
          tdSys.appendChild(el('span', 's3m-badge s3m-badge--top', item.badgeText));
        }
        tr.appendChild(tdSys);

        // Col 2: License
        tr.appendChild(el('td', 's3m-td-mono', item.sys.license));

        // Col 3: Min Nodes
        tr.appendChild(el('td', 's3m-td-mono', loc.minNodesLabel));

        // Col 4: 2026 Version
        tr.appendChild(el('td', 's3m-td-mono', item.sys.version2026));

        // Col 5: Key Strength
        tr.appendChild(el('td', 's3m-td-text', loc.strength));

        // Col 6: Critical Tradeoff / Gotcha
        tr.appendChild(el('td', 's3m-td-text', loc.tradeoff));

        tbody.appendChild(tr);
      });

      const activeWorkload = t.workloads.find((w) => w.id === state.workload);
      footRight.textContent = activeWorkload ? activeWorkload.label : '';
    }

    render();
  }

  function initAll() {
    document.querySelectorAll('.s3m-demo[data-s3m-demo]').forEach(initDemo);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAll);
    } else {
      initAll();
    }
  }
})();
