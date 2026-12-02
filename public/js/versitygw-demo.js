(() => {
  'use strict';

  const I18N = {
    en: {
      kicker: 'Interactive Explorer · VersityGW Architecture & CLI',
      title: 'Backend Translator & Startup Command Builder',
      sections: {
        backend: 'Storage Backend',
        iam: 'IAM & Auth Mode',
        flags: 'Optional Server Flags',
        cli: 'Generated CLI Startup Command',
        mapping: 'S3-to-Backend Translation Matrix',
        metrics: 'Operational Footprint',
      },
      copy: 'Copy',
      copied: 'Copied',
      backends: {
        posix: {
          label: 'posix',
          sub: 'ext4 / XFS / ZFS / NFS / CephFS',
          summary:
            'Maps S3 buckets to top-level directories and objects to standard files. Zero proprietary format lock-in: files remain directly readable on disk.',
          rows: [
            {
              op: 'PutObject',
              action: 'Atomic temp write + rename() in bucket dir',
              meta: 'POSIX xattr (user.*)',
              risk: 'None (plain files)',
            },
            {
              op: 'GetObject',
              action: 'open(O_RDONLY) + range pread() / sendfile()',
              meta: 'Inode + xattr headers',
              risk: 'None',
            },
            {
              op: 'ListObjectsV2',
              action: 'readdir() with lexicographical prefix sort',
              meta: 'Native directory tree',
              risk: 'None',
            },
            {
              op: 'CreateMultipartUpload',
              action: 'Stage parts in temp dir, assemble on Complete',
              meta: 'Part manifest + xattr',
              risk: 'None',
            },
          ],
        },
        scoutfs: {
          label: 'scoutfs',
          sub: 'ScoutFS / ScoutAM Tiered Archive',
          summary:
            'Extends POSIX translation with ScoutFS/ScoutAM HSM awareness—exposing tape and cold-tier objects as S3 Glacier/Archive storage classes.',
          rows: [
            {
              op: 'PutObject',
              action: 'Write to NVMe/disk cache + HSM archive policy',
              meta: 'ScoutFS inode + xattr',
              risk: 'Low (POSIX + HSM)',
            },
            {
              op: 'RestoreObject',
              action: 'Trigger ScoutAM stage/recall from tape or cloud',
              meta: 'HSM online/offline flags',
              risk: 'Low',
            },
            {
              op: 'HeadObject',
              action: 'stat() + xattr without recalling offline data',
              meta: 'MDS metadata index',
              risk: 'Low',
            },
            {
              op: 'ListObjectsV2',
              action: 'Metadata-only readdir() across tiered namespace',
              meta: 'ScoutFS directory index',
              risk: 'Low',
            },
          ],
        },
        s3: {
          label: 's3',
          sub: 'S3 Proxy Downstream Router',
          summary:
            'Acts as a stateless SigV4 gateway in front of one or more upstream S3 endpoints—unifying IAM, TLS termination, and legacy client compatibility.',
          rows: [
            {
              op: 'PutObject',
              action: 'Re-sign SigV4 & stream payload to upstream S3',
              meta: 'Upstream S3 bucket',
              risk: 'Upstream dependent',
            },
            {
              op: 'GetObject',
              action: 'Enforce local IAM, proxy range GET upstream',
              meta: 'Upstream S3 object',
              risk: 'Upstream dependent',
            },
            {
              op: 'ListObjectsV2',
              action: 'Forward prefix/continuation query upstream',
              meta: 'Upstream bucket index',
              risk: 'Upstream dependent',
            },
            {
              op: 'CreateMultipartUpload',
              action: 'Pass-through UploadId & part ETags upstream',
              meta: 'Upstream multipart state',
              risk: 'Upstream dependent',
            },
          ],
        },
        azure: {
          label: 'azure',
          sub: 'Azure Blob Storage Translator',
          summary:
            'Translates S3 REST semantics into Azure Blob Storage APIs so existing S3 SDKs and CLI tools can read/write Azure containers unmodified.',
          rows: [
            {
              op: 'PutObject',
              action: 'Translate to Azure Put Blob (Block Blob API)',
              meta: 'Azure Blob metadata',
              risk: 'Azure Blob format',
            },
            {
              op: 'GetObject',
              action: 'Map S3 byte-range to Azure Get Blob',
              meta: 'Azure Blob properties',
              risk: 'Azure Blob format',
            },
            {
              op: 'ListObjectsV2',
              action: 'Translate delimiter/prefix to List Blobs',
              meta: 'Container flat index',
              risk: 'Azure Blob format',
            },
            {
              op: 'CreateMultipartUpload',
              action: 'Map parts to Stage Block + Commit Block List',
              meta: 'Uncommitted block list',
              risk: 'Azure Blob format',
            },
          ],
        },
        rdma: {
          label: 'rdma',
          sub: 'S3 over RDMA / NVIDIA cuObject',
          summary:
            'Bypasses TCP/IP and CPU page-cache copies using RDMA / GPUDirect Storage for high-throughput AI training and checkpoint workloads.',
          rows: [
            {
              op: 'PutObject (RDMA)',
              action: 'Zero-copy RDMA WRITE from GPU/NIC to NVMe',
              meta: 'POSIX xattr / NVMe',
              risk: 'Low (standard POSIX)',
            },
            {
              op: 'GetObject (RDMA)',
              action: 'Direct RDMA READ into GPU/host memory buffer',
              meta: 'NVMe / parallel FS inode',
              risk: 'Low',
            },
            {
              op: 'ListObjectsV2',
              action: 'Control-plane S3 HTTP metadata listing',
              meta: 'Directory tree',
              risk: 'None',
            },
            {
              op: 'CreateMultipartUpload',
              action: 'RDMA-accelerated part transfers + atomic commit',
              meta: 'Staging dir + xattr',
              risk: 'None',
            },
          ],
        },
      },
      iamModes: {
        'iam-dir': {
          label: '--iam-dir',
          sub: 'Flat JSON',
          note: 'Stores users and policies as local JSON files; zero external database required.',
        },
        'iam-socket': {
          label: 'iam',
          sub: 'Standalone + UNIX Socket',
          note: 'Runs a dedicated `versitygw iam` service over a UNIX socket for multi-node gateway fleets.',
        },
        'vault-ldap': {
          label: 'Vault / LDAP',
          sub: 'External IdP',
          note: 'Delegates S3 credential lookup and policy verification to HashiCorp Vault or LDAP.',
        },
      },
      flags: {
        webui: { label: '--webui :8080', sub: 'Admin Web Console' },
        versioning: { label: '--versioning-dir', sub: 'Object Versioning' },
        website: { label: '--website :8090', sub: 'Static Bucket Hosting' },
      },
      tableHeaders: ['S3 Operation', 'Backend Action', 'Metadata Storage', 'Lock-in Risk'],
      metrics: [
        { label: 'Idle RSS', value: '~12 MB', sub: 'Single Go binary' },
        { label: 'License', value: 'Apache-2.0', sub: 'Open source' },
        { label: 'Scaling', value: 'Stateless Horizontal', sub: 'Multi-instance LB' },
      ],
      footLeft: 'SINGLE BINARY · ZERO JVM / DAEMON BLOAT',
      footRight: (backend, iam) => `BACKEND: ${backend.toUpperCase()} · IAM: ${iam}`,
    },
    'zh-hant': {
      kicker: '互動探索器 · VersityGW 架構與 CLI 指令產生器',
      title: '後端轉譯器與啟動指令建構器',
      sections: {
        backend: '儲存後端（Storage Backend）',
        iam: 'IAM 認證模式',
        flags: '選用伺服器旗標',
        cli: '即時產生的 CLI 啟動指令',
        mapping: 'S3 至後端動作對照表',
        metrics: '運行資源與架構指標',
      },
      copy: '複製',
      copied: '已複製',
      backends: {
        posix: {
          label: 'posix',
          sub: 'ext4 / XFS / ZFS / NFS / CephFS',
          summary:
            '將 S3 Bucket 對應為頂層目錄、Object 對應為一般檔案。完全無專有格式鎖定：資料在磁碟上仍可直接以 POSIX 工具讀取。',
          rows: [
            {
              op: 'PutObject',
              action: '寫入暫存檔後原子 rename() 至目錄',
              meta: 'POSIX xattr (user.*)',
              risk: '無（純粹檔案）',
            },
            {
              op: 'GetObject',
              action: 'open(O_RDONLY) + 範圍 pread() / sendfile()',
              meta: 'Inode + xattr 標頭',
              risk: '無',
            },
            {
              op: 'ListObjectsV2',
              action: 'readdir() 並依字典序過濾前綴',
              meta: '原生目錄樹',
              risk: '無',
            },
            {
              op: 'CreateMultipartUpload',
              action: '暫存分片目錄，Complete 時合併',
              meta: '分片清單 + xattr',
              risk: '無',
            },
          ],
        },
        scoutfs: {
          label: 'scoutfs',
          sub: 'ScoutFS / ScoutAM 分層歸檔',
          summary:
            '在 POSIX 轉譯基礎上整合 ScoutFS/ScoutAM 分層儲存管理（HSM），將磁帶與冷資料層映射為 S3 Glacier / Archive 類別。',
          rows: [
            {
              op: 'PutObject',
              action: '寫入 NVMe/磁碟快取並套用 HSM 歸檔策略',
              meta: 'ScoutFS inode + xattr',
              risk: '低（POSIX + HSM）',
            },
            {
              op: 'RestoreObject',
              action: '觸發 ScoutAM 從磁帶或雲端回存（Recall）',
              meta: 'HSM 線上/離線狀態旗標',
              risk: '低',
            },
            {
              op: 'HeadObject',
              action: '執行 stat() + xattr，不觸發離線磁帶回存',
              meta: 'MDS 中繼資料索引',
              risk: '低',
            },
            {
              op: 'ListObjectsV2',
              action: '跨分層命名空間執行純中繼資料 readdir()',
              meta: 'ScoutFS 目錄索引',
              risk: '低',
            },
          ],
        },
        s3: {
          label: 's3',
          sub: 'S3 Proxy 下游路由器',
          summary:
            '作為無狀態 SigV4 閘道器置於上游 S3 端點前，統一管理 IAM 權限、TLS 終止與舊版用戶端相容性。',
          rows: [
            {
              op: 'PutObject',
              action: '重新簽署 SigV4 並串流轉送至上游 S3',
              meta: '上游 S3 Bucket',
              risk: '取決於上游端點',
            },
            {
              op: 'GetObject',
              action: '驗證本地 IAM 後代理 Range GET 請求',
              meta: '上游 S3 物件',
              risk: '取決於上游端點',
            },
            {
              op: 'ListObjectsV2',
              action: '轉發 prefix 與 continuation 查詢至上游',
              meta: '上游 Bucket 索引',
              risk: '取決於上游端點',
            },
            {
              op: 'CreateMultipartUpload',
              action: '透傳 UploadId 與分片 ETag 至上游',
              meta: '上游分段上傳狀態',
              risk: '取決於上游端點',
            },
          ],
        },
        azure: {
          label: 'azure',
          sub: 'Azure Blob Storage 轉譯器',
          summary:
            '將 S3 REST 語意即時轉譯為 Azure Blob Storage API，讓既有的 S3 SDK 與 CLI 無須修改即可讀寫 Azure 容器。',
          rows: [
            {
              op: 'PutObject',
              action: '轉譯為 Azure Put Blob（Block Blob API）',
              meta: 'Azure Blob 中繼資料',
              risk: 'Azure Blob 格式',
            },
            {
              op: 'GetObject',
              action: '將 S3 位元組範圍對應至 Azure Get Blob',
              meta: 'Azure Blob 屬性',
              risk: 'Azure Blob 格式',
            },
            {
              op: 'ListObjectsV2',
              action: '將 delimiter/prefix 轉譯為 List Blobs',
              meta: '容器扁平索引',
              risk: 'Azure Blob 格式',
            },
            {
              op: 'CreateMultipartUpload',
              action: '對應為 Stage Block + Commit Block List',
              meta: '未提交區塊清單',
              risk: 'Azure Blob 格式',
            },
          ],
        },
        rdma: {
          label: 'rdma',
          sub: 'S3 over RDMA / NVIDIA cuObject',
          summary:
            '透過 RDMA 與 GPUDirect Storage 繞過 TCP/IP 與 CPU 頁面快取複製，專為高吞吐 AI 訓練與 Checkpoint 負載設計。',
          rows: [
            {
              op: 'PutObject (RDMA)',
              action: '從 GPU/NIC 零複製 RDMA WRITE 直達 NVMe',
              meta: 'POSIX xattr / NVMe',
              risk: '低（標準 POSIX）',
            },
            {
              op: 'GetObject (RDMA)',
              action: '透過 RDMA READ 直接寫入 GPU/主機記憶體',
              meta: 'NVMe / 平行 FS inode',
              risk: '低',
            },
            {
              op: 'ListObjectsV2',
              action: '經由控制平面 S3 HTTP 查詢目錄中繼資料',
              meta: '原生目錄樹',
              risk: '無',
            },
            {
              op: 'CreateMultipartUpload',
              action: 'RDMA 加速分片傳輸 + 原子提交',
              meta: '暫存目錄 + xattr',
              risk: '無',
            },
          ],
        },
      },
      iamModes: {
        'iam-dir': {
          label: '--iam-dir',
          sub: '平面 JSON',
          note: '將使用者與權限策略儲存為本地 JSON 檔案，無需額外資料庫。',
        },
        'iam-socket': {
          label: 'iam',
          sub: '獨立 IAM + UNIX Socket',
          note: '透過 UNIX Socket 執行獨立的 `versitygw iam` 服務，支援多節點閘道叢集共享權限。',
        },
        'vault-ldap': {
          label: 'Vault / LDAP',
          sub: '外部身分驗證',
          note: '將 S3 金鑰查詢與權限驗證委派給 HashiCorp Vault 或 LDAP 目錄服務。',
        },
      },
      flags: {
        webui: { label: '--webui :8080', sub: 'Web 管理介面' },
        versioning: { label: '--versioning-dir', sub: '物件版本控制' },
        website: { label: '--website :8090', sub: '靜態網站託管' },
      },
      tableHeaders: ['S3 操作', '後端執行動作', '中繼資料儲存', '鎖定風險'],
      metrics: [
        { label: '閒置記憶體 (RSS)', value: '~12 MB', sub: '單一 Go 二進位檔' },
        { label: '開源授權', value: 'Apache-2.0', sub: '完全開源' },
        { label: '擴展模式', value: 'Stateless Horizontal', sub: '無狀態水平擴展' },
      ],
      footLeft: '單一二進位檔 · 零 JVM 或背景常駐肥大開銷',
      footRight: (backend, iam) => `後端：${backend.toUpperCase()} · IAM：${iam}`,
    },
    'zh-hans': {
      kicker: '互动探索器 · VersityGW 架构与 CLI 命令生成器',
      title: '后端转译器与启动命令构建器',
      sections: {
        backend: '存储后端（Storage Backend）',
        iam: 'IAM 认证模式',
        flags: '可选服务器标志',
        cli: '实时生成的 CLI 启动命令',
        mapping: 'S3 至后端动作对照表',
        metrics: '运行资源与架构指标',
      },
      copy: '复制',
      copied: '已复制',
      backends: {
        posix: {
          label: 'posix',
          sub: 'ext4 / XFS / ZFS / NFS / CephFS',
          summary:
            '将 S3 Bucket 映射为顶层目录、Object 映射为普通文件。完全无专有格式锁定：数据在磁盘上仍可直接用 POSIX 工具读取。',
          rows: [
            {
              op: 'PutObject',
              action: '写入临时文件后原子 rename() 至目录',
              meta: 'POSIX xattr (user.*)',
              risk: '无（纯正文件）',
            },
            {
              op: 'GetObject',
              action: 'open(O_RDONLY) + 范围 pread() / sendfile()',
              meta: 'Inode + xattr 头部',
              risk: '无',
            },
            {
              op: 'ListObjectsV2',
              action: 'readdir() 并按字典序过滤前缀',
              meta: '原生目录树',
              risk: '无',
            },
            {
              op: 'CreateMultipartUpload',
              action: '暂存分片目录，Complete 时合并',
              meta: '分片清单 + xattr',
              risk: '无',
            },
          ],
        },
        scoutfs: {
          label: 'scoutfs',
          sub: 'ScoutFS / ScoutAM 分层归档',
          summary:
            '在 POSIX 转译基础上集成 ScoutFS/ScoutAM 分层存储管理（HSM），将磁带与冷数据层映射为 S3 Glacier / Archive 类别。',
          rows: [
            {
              op: 'PutObject',
              action: '写入 NVMe/磁盘缓存并应用 HSM 归档策略',
              meta: 'ScoutFS inode + xattr',
              risk: '低（POSIX + HSM）',
            },
            {
              op: 'RestoreObject',
              action: '触发 ScoutAM 从磁带或云端回存（Recall）',
              meta: 'HSM 在线/离线状态标志',
              risk: '低',
            },
            {
              op: 'HeadObject',
              action: '执行 stat() + xattr，不触发离线磁带回存',
              meta: 'MDS 元数据索引',
              risk: '低',
            },
            {
              op: 'ListObjectsV2',
              action: '跨分层命名空间执行纯元数据 readdir()',
              meta: 'ScoutFS 目录索引',
              risk: '低',
            },
          ],
        },
        s3: {
          label: 's3',
          sub: 'S3 Proxy 下游路由器',
          summary:
            '作为无状态 SigV4 网关置于上游 S3 端点前，统一管理 IAM 权限、TLS 终止与旧版客户端兼容性。',
          rows: [
            {
              op: 'PutObject',
              action: '重新签署 SigV4 并流式转发至上游 S3',
              meta: '上游 S3 Bucket',
              risk: '取决于上游端点',
            },
            {
              op: 'GetObject',
              action: '验证本地 IAM 后代理 Range GET 请求',
              meta: '上游 S3 对象',
              risk: '取决于上游端点',
            },
            {
              op: 'ListObjectsV2',
              action: '转发 prefix 与 continuation 查询至上游',
              meta: '上游 Bucket 索引',
              risk: '取决于上游端点',
            },
            {
              op: 'CreateMultipartUpload',
              action: '透传 UploadId 与分片 ETag 至上游',
              meta: '上游分段上传状态',
              risk: '取决于上游端点',
            },
          ],
        },
        azure: {
          label: 'azure',
          sub: 'Azure Blob Storage 转译器',
          summary:
            '将 S3 REST 语义实时转译为 Azure Blob Storage API，让既有的 S3 SDK 与 CLI 无需修改即可读写 Azure 容器。',
          rows: [
            {
              op: 'PutObject',
              action: '转译为 Azure Put Blob（Block Blob API）',
              meta: 'Azure Blob 元数据',
              risk: 'Azure Blob 格式',
            },
            {
              op: 'GetObject',
              action: '将 S3 字节范围映射至 Azure Get Blob',
              meta: 'Azure Blob 属性',
              risk: 'Azure Blob 格式',
            },
            {
              op: 'ListObjectsV2',
              action: '将 delimiter/prefix 转译为 List Blobs',
              meta: '容器扁平索引',
              risk: 'Azure Blob 格式',
            },
            {
              op: 'CreateMultipartUpload',
              action: '对应为 Stage Block + Commit Block List',
              meta: '未提交区块清单',
              risk: 'Azure Blob 格式',
            },
          ],
        },
        rdma: {
          label: 'rdma',
          sub: 'S3 over RDMA / NVIDIA cuObject',
          summary:
            '通过 RDMA 与 GPUDirect Storage 绕过 TCP/IP 与 CPU 页面缓存复制，专为高吞吐 AI 训练与 Checkpoint 负载设计。',
          rows: [
            {
              op: 'PutObject (RDMA)',
              action: '从 GPU/NIC 零复制 RDMA WRITE 直达 NVMe',
              meta: 'POSIX xattr / NVMe',
              risk: '低（标准 POSIX）',
            },
            {
              op: 'GetObject (RDMA)',
              action: '通过 RDMA READ 直接写入 GPU/主机内存',
              meta: 'NVMe / 并行 FS inode',
              risk: '低',
            },
            {
              op: 'ListObjectsV2',
              action: '经由控制平面 S3 HTTP 查询目录元数据',
              meta: '原生目录树',
              risk: '无',
            },
            {
              op: 'CreateMultipartUpload',
              action: 'RDMA 加速分片传输 + 原子提交',
              meta: '暂存目录 + xattr',
              risk: '无',
            },
          ],
        },
      },
      iamModes: {
        'iam-dir': {
          label: '--iam-dir',
          sub: '扁平 JSON',
          note: '将用户与权限策略存储为本地 JSON 文件，无需额外数据库。',
        },
        'iam-socket': {
          label: 'iam',
          sub: '独立 IAM + UNIX Socket',
          note: '通过 UNIX Socket 运行独立的 `versitygw iam` 服务，支持多节点网关集群共享权限。',
        },
        'vault-ldap': {
          label: 'Vault / LDAP',
          sub: '外部身份验证',
          note: '将 S3 密钥查询与权限验证委派给 HashiCorp Vault 或 LDAP 目录服务。',
        },
      },
      flags: {
        webui: { label: '--webui :8080', sub: 'Web 管理界面' },
        versioning: { label: '--versioning-dir', sub: '对象版本控制' },
        website: { label: '--website :8090', sub: '静态网站托管' },
      },
      tableHeaders: ['S3 操作', '后端执行动作', '元数据存储', '锁定风险'],
      metrics: [
        { label: '闲置内存 (RSS)', value: '~12 MB', sub: '单一 Go 二进制文件' },
        { label: '开源协议', value: 'Apache-2.0', sub: '完全开源' },
        { label: '扩展模式', value: 'Stateless Horizontal', sub: '无状态水平扩展' },
      ],
      footLeft: '单一二进制文件 · 零 JVM 或后台常驻肥大开销',
      footRight: (backend, iam) => `后端：${backend.toUpperCase()} · IAM：${iam}`,
    },
  };

  const BACKEND_ORDER = ['posix', 'scoutfs', 's3', 'azure', 'rdma'];
  const IAM_ORDER = ['iam-dir', 'iam-socket', 'vault-ldap'];

  function buildCommand(state) {
    const lines = ['versitygw'];

    if (state.iam === 'iam-dir') {
      lines.push('  --iam-dir /var/lib/versitygw/iam');
    } else if (state.iam === 'iam-socket') {
      lines.push('  --iam-dir /run/versitygw-iam.sock');
    } else {
      lines.push('  --iam-vault-endpoint https://vault.internal:8200');
    }

    if (state.flags.webui) {
      lines.push('  --webui :8080');
    }
    if (state.flags.versioning) {
      lines.push('  --versioning-dir /var/lib/versitygw/versioning');
    }
    if (state.flags.website) {
      lines.push('  --website :8090');
    }

    if (state.backend === 'posix') {
      lines.push('  posix /mnt/s3data');
    } else if (state.backend === 'scoutfs') {
      lines.push('  scoutfs /mnt/scoutfs');
    } else if (state.backend === 's3') {
      lines.push('  s3 --endpoint https://s3.upstream.internal');
    } else if (state.backend === 'azure') {
      lines.push('  azure --account-name myazureacct');
    } else if (state.backend === 'rdma') {
      lines.push('  posix --rdma-listen :7071 /mnt/nvme');
    }

    const joined = lines.join(' \\\n');
    if (state.iam === 'iam-socket') {
      return (
        '# 1. Start standalone IAM daemon\n' +
        'versitygw iam --unix-socket /run/versitygw-iam.sock \\\n' +
        '  --iam-dir /var/lib/versitygw/iam &\n\n' +
        '# 2. Start S3 gateway connected to UNIX socket\n' +
        joined
      );
    }
    return joined;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function initDemo(container) {
    if (container.dataset.vgwInit === '1') return;
    container.dataset.vgwInit = '1';

    const rawLang = (container.getAttribute('data-lang') || 'en').toLowerCase();
    const lang = I18N[rawLang] ? rawLang : 'en';
    const t = I18N[lang];

    const state = {
      backend: 'posix',
      iam: 'iam-dir',
      flags: {
        webui: true,
        versioning: false,
        website: false,
      },
    };

    container.textContent = '';

    // Header
    const head = el('div', 'vgw-head');
    const headMeta = el('div', 'vgw-head-meta');
    headMeta.appendChild(el('div', 'vgw-kicker', t.kicker));
    headMeta.appendChild(el('div', 'vgw-title', t.title));
    head.appendChild(headMeta);
    container.appendChild(head);

    // Backend tabs
    const backendWrap = el('div', 'vgw-section vgw-section--top');
    backendWrap.appendChild(el('div', 'vgw-section-label', t.sections.backend));
    const backendTabs = el('div', 'vgw-backend-tabs');
    const backendButtons = {};
    BACKEND_ORDER.forEach((key) => {
      const b = t.backends[key];
      const btn = el('button', 'vgw-backend-btn');
      btn.type = 'button';
      btn.appendChild(el('span', 'vgw-backend-name', b.label));
      btn.appendChild(el('span', 'vgw-backend-sub', b.sub));
      btn.addEventListener('click', () => {
        state.backend = key;
        render();
      });
      backendButtons[key] = btn;
      backendTabs.appendChild(btn);
    });
    backendWrap.appendChild(backendTabs);
    const backendSummary = el('div', 'vgw-backend-summary');
    backendWrap.appendChild(backendSummary);
    container.appendChild(backendWrap);

    // Main 2-column grid: left controls (IAM + Flags + Metrics), right CLI + Table
    const grid = el('div', 'vgw-grid');

    // Left panel
    const left = el('div', 'vgw-controls');

    // IAM group
    const iamBlock = el('div', 'vgw-block');
    iamBlock.appendChild(el('div', 'vgw-section-label', t.sections.iam));
    const iamGroup = el('div', 'vgw-iam-group');
    const iamButtons = {};
    IAM_ORDER.forEach((key) => {
      const m = t.iamModes[key];
      const btn = el('button', 'vgw-iam-btn');
      btn.type = 'button';
      btn.appendChild(el('span', 'vgw-iam-name', m.label));
      btn.appendChild(el('span', 'vgw-iam-sub', m.sub));
      btn.addEventListener('click', () => {
        state.iam = key;
        render();
      });
      iamButtons[key] = btn;
      iamGroup.appendChild(btn);
    });
    iamBlock.appendChild(iamGroup);
    const iamNote = el('div', 'vgw-iam-note');
    iamBlock.appendChild(iamNote);
    left.appendChild(iamBlock);

    // Optional Flags
    const flagsBlock = el('div', 'vgw-block');
    flagsBlock.appendChild(el('div', 'vgw-section-label', t.sections.flags));
    const flagsList = el('div', 'vgw-flags-list');
    const flagInputs = {};
    Object.keys(t.flags).forEach((key) => {
      const f = t.flags[key];
      const label = el('label', 'vgw-flag-item');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'vgw-flag-check';
      input.checked = state.flags[key];
      input.addEventListener('change', () => {
        state.flags[key] = input.checked;
        render();
      });
      flagInputs[key] = { input, label };
      label.appendChild(input);
      const textWrap = el('span', 'vgw-flag-text');
      textWrap.appendChild(el('span', 'vgw-flag-code', f.label));
      textWrap.appendChild(el('span', 'vgw-flag-sub', f.sub));
      label.appendChild(textWrap);
      flagsList.appendChild(label);
    });
    flagsBlock.appendChild(flagsList);
    left.appendChild(flagsBlock);

    // Operational Metrics
    const metricsBlock = el('div', 'vgw-block');
    metricsBlock.appendChild(el('div', 'vgw-section-label', t.sections.metrics));
    const metricsGrid = el('div', 'vgw-metrics');
    t.metrics.forEach((m) => {
      const card = el('div', 'vgw-metric-card');
      card.appendChild(el('div', 'vgw-metric-label', m.label));
      card.appendChild(el('div', 'vgw-metric-val', m.value));
      card.appendChild(el('div', 'vgw-metric-sub', m.sub));
      metricsGrid.appendChild(card);
    });
    metricsBlock.appendChild(metricsGrid);
    left.appendChild(metricsBlock);

    grid.appendChild(left);

    // Right panel: CLI Command + Translation Table
    const right = el('div', 'vgw-outputs');

    // CLI box
    const cliBlock = el('div', 'vgw-block');
    const cliHead = el('div', 'vgw-cli-head');
    cliHead.appendChild(el('div', 'vgw-section-label', t.sections.cli));
    const copyBtn = el('button', 'vgw-copy-btn', t.copy);
    copyBtn.type = 'button';
    let copyTimer = null;
    copyBtn.addEventListener('click', () => {
      const cmd = buildCommand(state);
      const done = () => {
        copyBtn.textContent = t.copied;
        copyBtn.classList.add('is-copied');
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = t.copy;
          copyBtn.classList.remove('is-copied');
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd).then(done).catch(() => {
          fallbackCopy(cmd);
          done();
        });
      } else {
        fallbackCopy(cmd);
        done();
      }
    });
    cliHead.appendChild(copyBtn);
    cliBlock.appendChild(cliHead);

    const cliPre = el('pre', 'vgw-cli-pre');
    const cliCode = el('code', 'vgw-cli-code');
    cliPre.appendChild(cliCode);
    cliBlock.appendChild(cliPre);
    right.appendChild(cliBlock);

    // Translation table
    const tableBlock = el('div', 'vgw-block');
    tableBlock.appendChild(el('div', 'vgw-section-label', t.sections.mapping));
    const tableScroll = el('div', 'vgw-table-scroll');
    const table = el('table', 'vgw-table');
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    t.tableHeaders.forEach((h) => {
      headRow.appendChild(el('th', '', h));
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    const tbody = document.createElement('tbody');
    table.appendChild(tbody);
    tableScroll.appendChild(table);
    tableBlock.appendChild(tableScroll);
    right.appendChild(tableBlock);

    grid.appendChild(right);
    container.appendChild(grid);

    // Footer
    const foot = el('div', 'vgw-foot');
    const footLeft = el('span', 'vgw-foot-left', t.footLeft);
    const footRight = el('span', 'vgw-foot-right');
    foot.appendChild(footLeft);
    foot.appendChild(footRight);
    container.appendChild(foot);

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch (_) {
        // ignore
      }
      document.body.removeChild(ta);
    }

    function render() {
      BACKEND_ORDER.forEach((key) => {
        backendButtons[key].classList.toggle('is-active', state.backend === key);
      });
      IAM_ORDER.forEach((key) => {
        iamButtons[key].classList.toggle('is-active', state.iam === key);
      });
      Object.keys(flagInputs).forEach((key) => {
        const { input, label } = flagInputs[key];
        input.checked = state.flags[key];
        label.classList.toggle('is-active', state.flags[key]);
      });

      const b = t.backends[state.backend];
      backendSummary.textContent = b.summary;
      iamNote.textContent = t.iamModes[state.iam].note;

      cliCode.textContent = buildCommand(state);

      tbody.textContent = '';
      b.rows.forEach((r) => {
        const tr = document.createElement('tr');
        tr.appendChild(el('td', 'vgw-td-op', r.op));
        tr.appendChild(el('td', '', r.action));
        tr.appendChild(el('td', 'vgw-td-meta', r.meta));
        tr.appendChild(el('td', 'vgw-td-risk', r.risk));
        tbody.appendChild(tr);
      });

      footRight.textContent = t.footRight(b.label, t.iamModes[state.iam].label);
    }

    render();
  }

  function initAll() {
    document.querySelectorAll('.vgw-demo[data-vgw-demo]').forEach(initDemo);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAll);
    } else {
      initAll();
    }
  }
})();
