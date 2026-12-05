/* Linear History & Fuzzy Recall Explorer
 * Zero dependencies, localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var I18N = {
    en: {
      kicker: 'INTERACTIVE EXPLORER // LINEAR HISTORY & BASH HARNESS',
      title: 'Linear History + Fuzzy Recall vs. Complex Memory',
      sub: 'Search or click across a 365-day chronological stream of Message and Tool Message events to compare minimalist bash retrieval against lossy compaction and complex graph memory.',
      badge: '365-DAY TIMELINE · PI-STYLE BASH',
      modeLabel: 'Memory Architecture',
      modes: {
        linear: 'Linear History + Bash (grep/rg)',
        lossy: 'Lossy Prose Compaction',
        graph: 'Complex Graph / Tiered Memory'
      },
      searchLabel: 'Fuzzy Search / Free Recall Query',
      searchPlaceholder: 'Type keyword (e.g. JWT_EXP, 429, wal, pi)...',
      btnClear: 'Reset',
      quickLabel: 'Quick 1-Year Recall Probes:',
      quickChips: [
        { q: 'JWT_EXP', label: 'JWT_EXP (365d ago)' },
        { q: '429', label: '429 backoff (240d ago)' },
        { q: 'wal', label: 'SQLite WAL (120d ago)' },
        { q: 'pi', label: 'Pi Harness (14d ago)' }
      ],
      metrics: {
        accuracy: 'Recall Fidelity',
        order: 'Chronological Order',
        tools: 'Tool Surface',
        human: 'Human 1-Yr Recall'
      },
      modeStats: {
        linear: { accuracy: '100% Verbatim', order: 'Preserved (Append-Only)', tools: '1–4 (Bash / Minimal)', human: 'Human forgets; Agent hits exact line' },
        lossy: { accuracy: '28% Paraphrased', order: 'Collapsed into Prose', tools: '12+ Tools + Auto-Compact', human: 'Both human & agent suffer amnesia' },
        graph: { accuracy: '54% Fragmented', order: 'Detached Entity Nodes', tools: '18+ Graph/RAG Hooks', human: 'Entities exist, exact stdout lost' }
      },
      timelineTitle: 'Chronological Event Stream (Message & Tool Message)',
      inspectorTitle: 'Retrieved Context & Comparison',
      humanLabel: 'Human Memory (1 Year Later)',
      agentLabel: 'Agent Retrieval Output',
      typeMsg: 'MESSAGE',
      typeTool: 'TOOL MESSAGE · BASH',
      emptyMatch: 'No timeline events matched that query. Try "JWT_EXP", "429", "wal", or "pi".',
      events: [
        {
          id: 'e1',
          age: 'T-365d',
          date: '2025-12-08',
          kind: 'tool',
          title: 'Auth Token Expiry Hotfix',
          cmd: '$ bash: rg -n "JWT_EXP" src/auth/ && sed -i "s/900/1800/" src/auth/token.ts',
          raw: 'src/auth/token.ts:14:export const JWT_EXP_SEC = 900;\nUpdated JWT_EXP_SEC -> 1800s (30m) after SSO clock-skew incident #412.',
          humanRecall: '"I vaguely remember bumping session timeouts last December, maybe 15 or 30 minutes?"',
          lossyOut: '[Compacted Summary #1]: "Worked on authentication configuration and adjusted token timing." (Exact variable JWT_EXP_SEC, file path src/auth/token.ts, and value 1800s lost.)',
          graphOut: '[Entity: AuthService] -> (modified_in: Dec_2025) -> [Concept: TokenTimeout]. (Raw bash command, line 14, and incident #412 were not extracted as graph edges.)',
          tags: ['jwt_exp', 'auth', 'token', '1800', '2025-12', 'sso', '412']
        },
        {
          id: 'e2',
          age: 'T-240d',
          date: '2026-04-09',
          kind: 'msg',
          title: 'Rate-Limit Backoff Policy Decision',
          cmd: 'User & Assistant [Message]',
          raw: 'Decision: Use jittered exponential backoff on HTTP 429 (base 400ms, max 12s, 4 retries) instead of a fixed 5s sleep.',
          humanRecall: '"We added retries for rate limits in spring, forgot the exact base ms and cap."',
          lossyOut: '[Compacted Summary #4]: "Discussed handling API rate limits with retry logic." (Base 400ms, 12s cap, and 4-retry bound erased.)',
          graphOut: '[Entity: RateLimiter] -> (uses: ExponentialBackoff). (Numeric parameters 400ms / 12s / 4 retries stripped during entity normalization.)',
          tags: ['429', 'backoff', 'retry', '400ms', '12s', 'rate']
        },
        {
          id: 'e3',
          age: 'T-120d',
          date: '2026-08-07',
          kind: 'tool',
          title: 'SQLite WAL Lock Contention Fix',
          cmd: '$ bash: sqlite3 prod.db "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;"',
          raw: 'wal\n5000\nResolved SQLITE_BUSY under concurrent cron workers; verified with bun test db.spec.ts (14/14 pass).',
          humanRecall: '"Something about SQLite locking in August—was it WAL mode or a connection pool?"',
          lossyOut: '[Compacted Summary #9]: "Fixed database locking issues during background jobs." (PRAGMA busy_timeout=5000 and test verification dropped.)',
          graphOut: '[Entity: SQLite] -> (has_mode: WAL). (Chronological link to cron worker contention and busy_timeout=5000 missing.)',
          tags: ['wal', 'sqlite', 'busy_timeout', '5000', 'db', 'cron']
        },
        {
          id: 'e4',
          age: 'T-45d',
          date: '2026-10-21',
          kind: 'msg',
          title: 'Drop Multi-Tier Memory Graph Experiment',
          cmd: 'Assistant Reflection [Message]',
          raw: 'Postmortem: Our 3-tier entity graph + auto-summarizer added 1,800ms latency and dropped exact CLI flags. Switching to append-only JSONL linear history.',
          humanRecall: '"We killed the graph memory experiment in October because it felt over-engineered."',
          lossyOut: '[Compacted Summary #14]: "Evaluated memory architectures and simplified storage." (Postmortem rationale and 1,800ms latency metric omitted.)',
          graphOut: '[Entity: MemoryGraph] -> (status: Deprecated). (Self-referential graph node lacks the concrete failure evidence.)',
          tags: ['graph', 'jsonl', 'linear', 'postmortem', 'latency']
        },
        {
          id: 'e5',
          age: 'T-14d',
          date: '2026-11-21',
          kind: 'tool',
          title: 'Pi-Style Minimalist Bash Harness',
          cmd: '$ bash: rg -n "tool_call" harness/ && wc -l harness/loop.ts',
          raw: '184 harness/loop.ts\nReplaced 22 specialized tools with a single bash primitive + structured Message / Tool Message stream.',
          humanRecall: '"Recently simplified the harness down to bash like Pi Agent."',
          lossyOut: '[Compacted Summary #17]: "Refactored agent harness tools for simplicity." (Exact 184-line loop and 22-to-1 reduction lost.)',
          graphOut: '[Entity: Harness] -> (inspired_by: PiAgent). (Missing the exact Tool Message schema and line count.)',
          tags: ['pi', 'bash', 'harness', 'loop.ts', 'minimalist', 'tool']
        },
        {
          id: 'e6',
          age: 'Today',
          date: '2026-12-05',
          kind: 'tool',
          title: 'Free Fuzzy Recall Across 1-Year History',
          cmd: '$ bash: rg -C 2 "JWT_EXP|429|WAL" ~/.agent/history.jsonl',
          raw: 'Matched 3 exact chronological entries across 365 days in 14ms. Zero vector index, zero graph rebuild, 100% verifiable.',
          humanRecall: '"I could never recall exact lines from a year ago without searching my notes."',
          lossyOut: '[Fallback]: Cannot grep raw history because older turns were overwritten by lossy prose summaries.',
          graphOut: '[Fallback]: Graph query returns abstract nodes without raw stdout or exact chronological sequence.',
          tags: ['fuzzy', 'grep', 'rg', 'recall', 'history.jsonl', 'today']
        }
      ]
    },
    'zh-hant': {
      kicker: '互動模擬器 // 線性歷史與極簡 BASH 檢索',
      title: '線性歷史＋自由模糊檢索 vs. 複雜分層記憶',
      sub: '在橫跨 365 天的 Message 與 Tool Message 時間軸中搜尋或點擊事件，對比極簡 Bash 檢索與有損壓縮、複雜圖譜記憶的差異。',
      badge: '365 天時間軸 · PI 風格 BASH',
      modeLabel: '記憶架構模式',
      modes: {
        linear: '線性歷史 + Bash (grep/rg)',
        lossy: '有損摘要壓縮 (Lossy)',
        graph: '複雜圖譜 / 分層記憶'
      },
      searchLabel: '模糊搜尋 / 自由回憶查詢',
      searchPlaceholder: '輸入關鍵字（如 JWT_EXP、429、wal、pi）...',
      btnClear: '重置',
      quickLabel: '快速跨年回憶測試：',
      quickChips: [
        { q: 'JWT_EXP', label: 'JWT_EXP（1 年前）' },
        { q: '429', label: '429 退避（240 天前）' },
        { q: 'wal', label: 'SQLite WAL（120 天前）' },
        { q: 'pi', label: 'Pi Harness（14 天前）' }
      ],
      metrics: {
        accuracy: '檢索保真度',
        order: '時間順序',
        tools: '工具介面',
        human: '人類 1 年後記憶'
      },
      modeStats: {
        linear: { accuracy: '100% 原文精確命中', order: '完整保留（僅追加）', tools: '1–4（Bash / 極簡）', human: '人類會忘記；Agent 直接命中原行' },
        lossy: { accuracy: '28% 模糊改寫', order: '被壓縮成散文摘要', tools: '12+ 工具 + 自動壓縮', human: '人類與 Agent 同時失憶' },
        graph: { accuracy: '54% 碎片化節點', order: '實體節點脫離時間線', tools: '18+ 圖譜/RAG 鉤子', human: '只剩抽象實體，原始 stdout 遺失' }
      },
      timelineTitle: '時間線性事件流（Message 與 Tool Message）',
      inspectorTitle: '檢索上下文與記憶對比',
      humanLabel: '人類記憶（1 年後）',
      agentLabel: 'Agent 檢索輸出',
      typeMsg: 'MESSAGE',
      typeTool: 'TOOL MESSAGE · BASH',
      emptyMatch: '找不到符合的事件。請試試 "JWT_EXP"、"429"、"wal" 或 "pi"。',
      events: [
        {
          id: 'e1',
          age: 'T-365天',
          date: '2025-12-08',
          kind: 'tool',
          title: 'Auth Token 過期時間熱修復',
          cmd: '$ bash: rg -n "JWT_EXP" src/auth/ && sed -i "s/900/1800/" src/auth/token.ts',
          raw: 'src/auth/token.ts:14:export const JWT_EXP_SEC = 900;\n因 SSO 時鐘偏移事件 #412，將 JWT_EXP_SEC 更新為 1800s (30 分鐘)。',
          humanRecall: '「我隱約記得去年 12 月有調長過 session timeout，好像是 15 還是 30 分鐘？」',
          lossyOut: '[壓縮摘要 #1]：「曾調整過認證設定與 token 時間。」（確切變數 JWT_EXP_SEC、檔案路徑與數值 1800s 全數遺失。）',
          graphOut: '[實體: AuthService] -> (修改於: 2025-12) -> [概念: TokenTimeout]。（原始 bash 指令、第 14 行與事件 #412 未被抽取為圖譜邊。）',
          tags: ['jwt_exp', 'auth', 'token', '1800', '2025-12', 'sso', '412']
        },
        {
          id: 'e2',
          age: 'T-240天',
          date: '2026-04-09',
          kind: 'msg',
          title: 'HTTP 429 退避重試策略決策',
          cmd: 'User & Assistant [Message]',
          raw: '決策：對 HTTP 429 採用帶抖動的指數退避（初始 400ms、上限 12s、最多 4 次重試），取代固定 5s sleep。',
          humanRecall: '「春天時加過限流重試，但忘了初始毫秒數和重試上限。」',
          lossyOut: '[壓縮摘要 #4]：「討論過以重試邏輯處理 API 限流。」（400ms、12s 上限與 4 次重試被抹除。）',
          graphOut: '[實體: RateLimiter] -> (採用: ExponentialBackoff)。（實體正規化時丟失了 400ms / 12s / 4 次的具體參數。）',
          tags: ['429', 'backoff', 'retry', '400ms', '12s', 'rate']
        },
        {
          id: 'e3',
          age: 'T-120天',
          date: '2026-08-07',
          kind: 'tool',
          title: 'SQLite WAL 鎖競爭修復',
          cmd: '$ bash: sqlite3 prod.db "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;"',
          raw: 'wal\n5000\n解決並發 cron worker 的 SQLITE_BUSY 錯誤；已透過 bun test db.spec.ts (14/14 通過) 驗證。',
          humanRecall: '「八月好像修過 SQLite 鎖死——當時是開 WAL 還是改連線池？」',
          lossyOut: '[壓縮摘要 #9]：「修復了背景任務中的資料庫鎖定問題。」（PRAGMA busy_timeout=5000 與測試結果遺失。）',
          graphOut: '[實體: SQLite] -> (模式: WAL)。（缺少與 cron worker 鎖競爭的時間脈絡及 busy_timeout=5000。）',
          tags: ['wal', 'sqlite', 'busy_timeout', '5000', 'db', 'cron']
        },
        {
          id: 'e4',
          age: 'T-45天',
          date: '2026-10-21',
          kind: 'msg',
          title: '棄用多層記憶圖譜實驗',
          cmd: 'Assistant Reflection [Message]',
          raw: '事後檢討：3 層實體圖譜＋自動摘要增加了 1,800ms 延遲且常遺失確切 CLI 參數。改回僅追加的 JSONL 線性歷史。',
          humanRecall: '「十月我們把圖譜記憶實驗砍掉了，因為覺得太過度設計。」',
          lossyOut: '[壓縮摘要 #14]：「評估了記憶架構並簡化儲存。」（檢討原因與 1,800ms 延遲數據被省略。）',
          graphOut: '[實體: MemoryGraph] -> (狀態: 已棄用)。（圖譜節點本身無法呈現具體的失敗證據。）',
          tags: ['graph', 'jsonl', 'linear', 'postmortem', 'latency']
        },
        {
          id: 'e5',
          age: 'T-14天',
          date: '2026-11-21',
          kind: 'tool',
          title: 'Pi 風格極簡 Bash Harness 上線',
          cmd: '$ bash: rg -n "tool_call" harness/ && wc -l harness/loop.ts',
          raw: '184 harness/loop.ts\n以單一 bash 原語加上結構化 Message / Tool Message 歷史流，取代原本 22 個專用工具。',
          humanRecall: '「最近把 harness 精簡成像 Pi Agent 那樣只留 bash。」',
          lossyOut: '[壓縮摘要 #17]：「重構了 Agent harness 工具以提升簡潔度。」（184 行迴圈與 22 減為 1 的數據遺失。）',
          graphOut: '[實體: Harness] -> (靈感來自: PiAgent)。（缺少確切的 Tool Message 結構與程式碼行數。）',
          tags: ['pi', 'bash', 'harness', 'loop.ts', 'minimalist', 'tool']
        },
        {
          id: 'e6',
          age: '今天',
          date: '2026-12-05',
          kind: 'tool',
          title: '跨 1 年線性歷史的自由模糊檢索',
          cmd: '$ bash: rg -C 2 "JWT_EXP|429|WAL" ~/.agent/history.jsonl',
          raw: '在 14ms 內精確命中橫跨 365 天的 3 筆時間線紀錄。零向量索引、零圖譜重建、100% 可驗證。',
          humanRecall: '「如果不查筆記，我不可能精確記得一年前改過哪幾行。」',
          lossyOut: '[降級]：無法 grep 原始歷史，因為早期對話已被有損摘要覆蓋。',
          graphOut: '[降級]：圖譜查詢只回傳抽象節點，沒有原始 stdout 或完整時間序列。',
          tags: ['fuzzy', 'grep', 'rg', 'recall', 'history.jsonl', 'today']
        }
      ]
    },
    'zh-hans': {
      kicker: '交互模拟器 // 线性历史与极简 BASH 检索',
      title: '线性历史＋自由模糊检索 vs. 复杂分层记忆',
      sub: '在横跨 365 天的 Message 与 Tool Message 时间轴中搜索或点击事件，对比极简 Bash 检索与有损压缩、复杂图谱记忆的差异。',
      badge: '365 天时间轴 · PI 风格 BASH',
      modeLabel: '记忆架构模式',
      modes: {
        linear: '线性历史 + Bash (grep/rg)',
        lossy: '有损摘要压缩 (Lossy)',
        graph: '复杂图谱 / 分层记忆'
      },
      searchLabel: '模糊搜索 / 自由回忆查询',
      searchPlaceholder: '输入关键字（如 JWT_EXP、429、wal、pi）...',
      btnClear: '重置',
      quickLabel: '快速跨年回忆测试：',
      quickChips: [
        { q: 'JWT_EXP', label: 'JWT_EXP（1 年前）' },
        { q: '429', label: '429 退避（240 天前）' },
        { q: 'wal', label: 'SQLite WAL（120 天前）' },
        { q: 'pi', label: 'Pi Harness（14 天前）' }
      ],
      metrics: {
        accuracy: '检索保真度',
        order: '时间顺序',
        tools: '工具接口',
        human: '人类 1 年后记忆'
      },
      modeStats: {
        linear: { accuracy: '100% 原文精确命中', order: '完整保留（仅追加）', tools: '1–4（Bash / 极简）', human: '人类会忘记；Agent 直接命中原行' },
        lossy: { accuracy: '28% 模糊改写', order: '被压缩成散文摘要', tools: '12+ 工具 + 自动压缩', human: '人类与 Agent 同时失忆' },
        graph: { accuracy: '54% 碎片化节点', order: '实体节点脱离时间线', tools: '18+ 图谱/RAG 钩子', human: '只剩抽象实体，原始 stdout 丢失' }
      },
      timelineTitle: '时间线性事件流（Message 与 Tool Message）',
      inspectorTitle: '检索上下文与记忆对比',
      humanLabel: '人类记忆（1 年后）',
      agentLabel: 'Agent 检索输出',
      typeMsg: 'MESSAGE',
      typeTool: 'TOOL MESSAGE · BASH',
      emptyMatch: '找不到匹配的事件。请试试 "JWT_EXP"、"429"、"wal" 或 "pi"。',
      events: [
        {
          id: 'e1',
          age: 'T-365天',
          date: '2025-12-08',
          kind: 'tool',
          title: 'Auth Token 过期时间热修复',
          cmd: '$ bash: rg -n "JWT_EXP" src/auth/ && sed -i "s/900/1800/" src/auth/token.ts',
          raw: 'src/auth/token.ts:14:export const JWT_EXP_SEC = 900;\n因 SSO 时钟偏移事件 #412，将 JWT_EXP_SEC 更新为 1800s (30 分钟)。',
          humanRecall: '“我隐约记得去年 12 月调长过 session timeout，好像是 15 还是 30 分钟？”',
          lossyOut: '[压缩摘要 #1]：“曾调整过认证配置与 token 时间。”（确切变量 JWT_EXP_SEC、文件路径与数值 1800s 全部丢失。）',
          graphOut: '[实体: AuthService] -> (修改于: 2025-12) -> [概念: TokenTimeout]。（原始 bash 命令、第 14 行与事件 #412 未被抽取为图谱边。）',
          tags: ['jwt_exp', 'auth', 'token', '1800', '2025-12', 'sso', '412']
        },
        {
          id: 'e2',
          age: 'T-240天',
          date: '2026-04-09',
          kind: 'msg',
          title: 'HTTP 429 退避重试策略决策',
          cmd: 'User & Assistant [Message]',
          raw: '决策：对 HTTP 429 采用带抖动的指数退避（初始 400ms、上限 12s、最多 4 次重试），取代固定 5s sleep。',
          humanRecall: '“春天时加过限流重试，但忘了初始毫秒数和重试上限。”',
          lossyOut: '[压缩摘要 #4]：“讨论过以重试逻辑处理 API 限流。”（400ms、12s 上限与 4 次重试被抹除。）',
          graphOut: '[实体: RateLimiter] -> (采用: ExponentialBackoff)。（实体规范化时丢失了 400ms / 12s / 4 次的具体参数。）',
          tags: ['429', 'backoff', 'retry', '400ms', '12s', 'rate']
        },
        {
          id: 'e3',
          age: 'T-120天',
          date: '2026-08-07',
          kind: 'tool',
          title: 'SQLite WAL 锁竞争修复',
          cmd: '$ bash: sqlite3 prod.db "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;"',
          raw: 'wal\n5000\n解决并发 cron worker 的 SQLITE_BUSY 错误；已通过 bun test db.spec.ts (14/14 通过) 验证。',
          humanRecall: '“八月好像修过 SQLite 锁死——当时是开 WAL 还是改连接池？”',
          lossyOut: '[压缩摘要 #9]：“修复了后台任务中的数据库锁定问题。”（PRAGMA busy_timeout=5000 与测试结果丢失。）',
          graphOut: '[实体: SQLite] -> (模式: WAL)。（缺少与 cron worker 锁竞争的时间脉络及 busy_timeout=5000。）',
          tags: ['wal', 'sqlite', 'busy_timeout', '5000', 'db', 'cron']
        },
        {
          id: 'e4',
          age: 'T-45天',
          date: '2026-10-21',
          kind: 'msg',
          title: '弃用多层记忆图谱实验',
          cmd: 'Assistant Reflection [Message]',
          raw: '事后复盘：3 层实体图谱＋自动摘要增加了 1,800ms 延迟且常丢失确切 CLI 参数。改回仅追加的 JSONL 线性历史。',
          humanRecall: '“十月我们把图谱记忆实验砍掉了，因为觉得太过度设计。”',
          lossyOut: '[压缩摘要 #14]：“评估了记忆架构并简化存储。”（复盘原因与 1,800ms 延迟数据被省略。）',
          graphOut: '[实体: MemoryGraph] -> (状态: 已弃用)。（图谱节点本身无法呈现具体的失败证据。）',
          tags: ['graph', 'jsonl', 'linear', 'postmortem', 'latency']
        },
        {
          id: 'e5',
          age: 'T-14天',
          date: '2026-11-21',
          kind: 'tool',
          title: 'Pi 风格极简 Bash Harness 上线',
          cmd: '$ bash: rg -n "tool_call" harness/ && wc -l harness/loop.ts',
          raw: '184 harness/loop.ts\n以单一 bash 原语加上结构化 Message / Tool Message 历史流，取代原本 22 个专用工具。',
          humanRecall: '“最近把 harness 精简成像 Pi Agent 那样只留 bash。”',
          lossyOut: '[压缩摘要 #17]：“重构了 Agent harness 工具以提升简洁度。”（184 行循环与 22 减为 1 的数据丢失。）',
          graphOut: '[实体: Harness] -> (灵感来自: PiAgent)。（缺少确切的 Tool Message 结构与代码行数。）',
          tags: ['pi', 'bash', 'harness', 'loop.ts', 'minimalist', 'tool']
        },
        {
          id: 'e6',
          age: '今天',
          date: '2026-12-05',
          kind: 'tool',
          title: '跨 1 年线性历史的自由模糊检索',
          cmd: '$ bash: rg -C 2 "JWT_EXP|429|WAL" ~/.agent/history.jsonl',
          raw: '在 14ms 内精确命中横跨 365 天的 3 条时间线记录。零向量索引、零图谱重建、100% 可验证。',
          humanRecall: '“如果不查笔记，我不可能精确记得一年前改过哪几行。”',
          lossyOut: '[降级]：无法 grep 原始历史，因为早期对话已被有损摘要覆盖。',
          graphOut: '[降级]：图谱查询只返回抽象节点，没有原始 stdout 或完整时间序列。',
          tags: ['fuzzy', 'grep', 'rg', 'recall', 'history.jsonl', 'today']
        }
      ]
    }
  };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function mount(root) {
    var lang = root.getAttribute('data-lang') || 'en';
    var t = I18N[lang] || I18N.en;
    var state = {
      mode: 'linear',
      query: '',
      selectedId: t.events[0].id
    };

    root.innerHTML = '';

    // Header
    var head = el('div', 'lmh-head');
    var headLeft = el('div', 'lmh-head-left');
    headLeft.appendChild(el('div', 'lmh-kicker', t.kicker));
    headLeft.appendChild(el('h3', 'lmh-title', t.title));
    headLeft.appendChild(el('p', 'lmh-sub', t.sub));
    head.appendChild(headLeft);
    head.appendChild(el('span', 'lmh-badge', t.badge));
    root.appendChild(head);

    // Controls: Mode switcher + Search
    var controls = el('div', 'lmh-controls');

    var modeGroup = el('div', 'lmh-control-group');
    modeGroup.appendChild(el('div', 'lmh-label', t.modeLabel));
    var modePills = el('div', 'lmh-pills');
    var modeButtons = {};
    ['linear', 'lossy', 'graph'].forEach(function (key) {
      var btn = el('button', 'lmh-pill', t.modes[key]);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        state.mode = key;
        render();
      });
      modeButtons[key] = btn;
      modePills.appendChild(btn);
    });
    modeGroup.appendChild(modePills);
    controls.appendChild(modeGroup);

    var searchGroup = el('div', 'lmh-control-group');
    searchGroup.appendChild(el('div', 'lmh-label', t.searchLabel));
    var searchRow = el('div', 'lmh-search-row');
    var input = el('input', 'lmh-input');
    input.type = 'text';
    input.placeholder = t.searchPlaceholder;
    input.addEventListener('input', function () {
      state.query = input.value.trim();
      var matches = getMatches();
      if (matches.length > 0 && !matches.some(function (m) { return m.id === state.selectedId; })) {
        state.selectedId = matches[0].id;
      }
      render();
    });
    var clearBtn = el('button', 'lmh-btn', t.btnClear);
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', function () {
      state.query = '';
      input.value = '';
      state.selectedId = t.events[0].id;
      render();
    });
    searchRow.appendChild(input);
    searchRow.appendChild(clearBtn);
    searchGroup.appendChild(searchRow);

    var quickRow = el('div', 'lmh-quick-row');
    quickRow.appendChild(el('span', 'lmh-quick-label', t.quickLabel));
    t.quickChips.forEach(function (chip) {
      var cBtn = el('button', 'lmh-chip', chip.label);
      cBtn.type = 'button';
      cBtn.addEventListener('click', function () {
        state.query = chip.q;
        input.value = chip.q;
        var matches = getMatches();
        if (matches.length > 0) {
          state.selectedId = matches[0].id;
        }
        render();
      });
      quickRow.appendChild(cBtn);
    });
    searchGroup.appendChild(quickRow);
    controls.appendChild(searchGroup);
    root.appendChild(controls);

    // Metrics strip
    var metricsBar = el('div', 'lmh-metrics');
    var metricNodes = {};
    ['accuracy', 'order', 'tools', 'human'].forEach(function (k) {
      var card = el('div', 'lmh-metric');
      card.appendChild(el('div', 'lmh-metric-k', t.metrics[k]));
      var val = el('div', 'lmh-metric-v', '');
      metricNodes[k] = val;
      card.appendChild(val);
      metricsBar.appendChild(card);
    });
    root.appendChild(metricsBar);

    // Main split grid: Timeline (left) + Inspector (right)
    var grid = el('div', 'lmh-grid');
    var timelinePane = el('div', 'lmh-pane');
    timelinePane.appendChild(el('div', 'lmh-pane-title', t.timelineTitle));
    var timelineList = el('div', 'lmh-timeline');
    timelinePane.appendChild(timelineList);
    grid.appendChild(timelinePane);

    var inspectorPane = el('div', 'lmh-pane');
    inspectorPane.appendChild(el('div', 'lmh-pane-title', t.inspectorTitle));
    var inspectorBody = el('div', 'lmh-inspector');
    inspectorPane.appendChild(inspectorBody);
    grid.appendChild(inspectorPane);

    root.appendChild(grid);

    function getMatches() {
      var q = state.query.toLowerCase();
      if (!q) return t.events;
      return t.events.filter(function (ev) {
        var hay = (ev.title + ' ' + ev.cmd + ' ' + ev.raw + ' ' + ev.date + ' ' + ev.tags.join(' ')).toLowerCase();
        return hay.indexOf(q) !== -1;
      });
    }

    function render() {
      // Update mode pills
      Object.keys(modeButtons).forEach(function (key) {
        modeButtons[key].classList.toggle('is-active', state.mode === key);
      });

      // Update metrics
      var ms = t.modeStats[state.mode];
      metricNodes.accuracy.textContent = ms.accuracy;
      metricNodes.order.textContent = ms.order;
      metricNodes.tools.textContent = ms.tools;
      metricNodes.human.textContent = ms.human;

      // Render timeline
      var matches = getMatches();
      timelineList.innerHTML = '';
      if (matches.length === 0) {
        timelineList.appendChild(el('div', 'lmh-empty', t.emptyMatch));
      } else {
        matches.forEach(function (ev) {
          var item = el('button', 'lmh-event');
          item.type = 'button';
          if (ev.id === state.selectedId) item.classList.add('is-selected');
          if (state.mode !== 'linear') item.classList.add('is-degraded');

          var top = el('div', 'lmh-event-top');
          top.appendChild(el('span', 'lmh-event-age', ev.age + ' · ' + ev.date));
          top.appendChild(el('span', 'lmh-event-kind', ev.kind === 'tool' ? t.typeTool : t.typeMsg));
          item.appendChild(top);

          item.appendChild(el('div', 'lmh-event-title', ev.title));
          item.appendChild(el('div', 'lmh-event-cmd', ev.cmd));

          item.addEventListener('click', function () {
            state.selectedId = ev.id;
            render();
          });
          timelineList.appendChild(item);
        });
      }

      // Render inspector
      inspectorBody.innerHTML = '';
      var active = t.events.find(function (ev) { return ev.id === state.selectedId; }) || matches[0] || t.events[0];

      var headerCard = el('div', 'lmh-ins-head');
      headerCard.appendChild(el('div', 'lmh-ins-meta', active.age + ' · ' + active.date + ' · ' + (active.kind === 'tool' ? t.typeTool : t.typeMsg)));
      headerCard.appendChild(el('div', 'lmh-ins-title', active.title));
      inspectorBody.appendChild(headerCard);

      var agentBox = el('div', 'lmh-ins-box');
      if (state.mode === 'linear') agentBox.classList.add('is-exact');
      agentBox.appendChild(el('div', 'lmh-ins-label', t.agentLabel + ' (' + t.modes[state.mode] + ')'));
      if (state.mode === 'linear') {
        agentBox.appendChild(el('pre', 'lmh-ins-code', active.cmd + '\n' + active.raw));
      } else if (state.mode === 'lossy') {
        agentBox.appendChild(el('pre', 'lmh-ins-code is-muted', active.lossyOut));
      } else {
        agentBox.appendChild(el('pre', 'lmh-ins-code is-muted', active.graphOut));
      }
      inspectorBody.appendChild(agentBox);

      var humanBox = el('div', 'lmh-ins-box');
      humanBox.appendChild(el('div', 'lmh-ins-label', t.humanLabel));
      humanBox.appendChild(el('div', 'lmh-ins-human', active.humanRecall));
      inspectorBody.appendChild(humanBox);
    }

    render();
  }

  function init() {
    var nodes = document.querySelectorAll('.lmh-demo');
    for (var i = 0; i < nodes.length; i++) {
      mount(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
