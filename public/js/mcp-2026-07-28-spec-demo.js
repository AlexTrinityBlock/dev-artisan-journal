/* ═══════════════════════════════════════════════════════════════
   MCP 2026-07-28 Specification — Interactive Labs
   Zero external dependencies · Vanilla ES6 · Localized (en / zh-hant / zh-hans)
   Lab 01: Interactive Changelog & Wire-Diff Explorer ([data-m728-changelog])
   Lab 02: Dual-Era Negotiation & Error Code Simulator ([data-m728-negotiator])
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var CHANGELOG_ITEMS = [
    {
      id: 'stateless-core',
      cat: 'breaking',
      sev: 'breaking',
      sep: 'SEP-2575',
      url: 'https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2575',
      title: {
        en: 'Stateless Core: Remove initialize / initialized Handshake',
        'zh-hant': '核心無狀態化：移除 initialize / initialized 交握',
        'zh-hans': '核心无状态化：移除 initialize / initialized 握手'
      },
      why: {
        en: 'Every JSON-RPC request is now self-describing via `_meta` (`protocolVersion`, `clientCapabilities`, `clientInfo`). Any HTTP request can land on any replica behind a plain round-robin load balancer without sticky sessions or shared state.',
        'zh-hant': '每筆 JSON-RPC 請求都改用 `_meta` 自帶 `protocolVersion`、`clientCapabilities` 與 `clientInfo`。遠端伺服器從此不需黏性 Session 或共用記憶體，直接放在一般輪詢負載平衡器後面即可水平擴展。',
        'zh-hans': '每笔 JSON-RPC 请求都改用 `_meta` 自带 `protocolVersion`、`clientCapabilities` 与 `clientInfo`。远程服务器从此无需粘性 Session 或共享内存，直接放在普通轮询负载均衡器后即可水平扩展。'
      },
      clientImpact: {
        en: 'Stop sending `initialize` on modern servers; attach `_meta["io.modelcontextprotocol/protocolVersion"]` and `clientCapabilities` to every request.',
        'zh-hant': '對新版伺服器停止發送 `initialize`；在每筆請求的 `_meta` 內必填 `protocolVersion` 與 `clientCapabilities`。',
        'zh-hans': '对新版服务器停止发送 `initialize`；在每笔请求的 `_meta` 内必填 `protocolVersion` 与 `clientCapabilities`。'
      },
      serverImpact: {
        en: 'Read version/capabilities from each request `_meta`, return `serverInfo` in response `_meta`, and reject missing required fields with `-32602` (`400 Bad Request`).',
        'zh-hant': '從每筆請求 `_meta` 讀取版本與能力，在回應 `_meta` 附上 `serverInfo`；缺必填欄位時回傳 `-32602`（HTTP `400`）。',
        'zh-hans': '从每笔请求 `_meta` 读取版本与能力，在响应 `_meta` 附上 `serverInfo`；缺必填字段时返回 `-32602`（HTTP `400`）。'
      },
      before:
        'POST /mcp HTTP/1.1\n' +
        'Content-Type: application/json\n\n' +
        '{\n' +
        '  "jsonrpc": "2.0", "id": 1,\n' +
        '  "method": "initialize",\n' +
        '  "params": {\n' +
        '    "protocolVersion": "2025-11-25",\n' +
        '    "capabilities": {},\n' +
        '    "clientInfo": { "name": "App", "version": "1.0" }\n' +
        '  }\n' +
        '}\n' +
        '// Then wait for result + send notifications/initialized',
      after:
        'POST /mcp HTTP/1.1\n' +
        'MCP-Protocol-Version: 2026-07-28\n' +
        'Mcp-Method: tools/call\n' +
        'Mcp-Name: search\n\n' +
        '{\n' +
        '  "jsonrpc": "2.0", "id": 1,\n' +
        '  "method": "tools/call",\n' +
        '  "params": {\n' +
        '    "name": "search", "arguments": { "q": "mcp" },\n' +
        '    "_meta": {\n' +
        '      "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n' +
        '      "io.modelcontextprotocol/clientCapabilities": {},\n' +
        '      "io.modelcontextprotocol/clientInfo": { "name": "App", "version": "2.0" }\n' +
        '    }\n' +
        '  }\n' +
        '}'
    },
    {
      id: 'no-sessions',
      cat: 'breaking',
      sev: 'breaking',
      sep: 'SEP-2567',
      url: 'https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2567',
      title: {
        en: 'Remove Protocol Sessions & Mcp-Session-Id Header',
        'zh-hant': '移除協議層 Session 與 Mcp-Session-Id 標頭',
        'zh-hans': '移除协议层 Session 与 Mcp-Session-Id 请求头'
      },
      why: {
        en: 'List endpoints (`tools/list`, `resources/list`, `prompts/list`) no longer vary per connection. Need cross-call application state (like a DB transaction or sandbox)? Mint an explicit handle and pass it as a normal tool argument.',
        'zh-hant': '`tools/list` 等清單端點不再因連線而異。若應用真的需要跨呼叫狀態（如交易或沙箱），改由工具回傳顯式 Handle 並由模型當作一般參數傳回，比藏在傳輸層更透明也更好除錯。',
        'zh-hans': '`tools/list` 等列表端点不再因连接而异。若应用真的需要跨调用状态（如事务或沙箱），改由工具返回显式 Handle 并由模型作为普通参数传回，比藏在传输层更透明也更好调试。'
      },
      clientImpact: {
        en: 'Remove `Mcp-Session-Id` header persistence and `DELETE /mcp` teardown logic for `2026-07-28` servers.',
        'zh-hant': '對 `2026-07-28` 伺服器移除 `Mcp-Session-Id` 狀態儲存與 `DELETE /mcp` 終止邏輯。',
        'zh-hans': '对 `2026-07-28` 服务器移除 `Mcp-Session-Id` 状态存储与 `DELETE /mcp` 终止逻辑。'
      },
      serverImpact: {
        en: 'Drop in-memory session maps and Redis sticky state; model workflows with explicit tool handles (e.g. `sandboxId`, `cursor`).',
        'zh-hant': '移除記憶體 Session 表與 Redis 黏性狀態；跨步驟流程改以顯式 Handle（如 `sandboxId`、`cursor`）作為工具參數。',
        'zh-hans': '移除内存 Session 表与 Redis 粘性状态；跨步骤流程改以显式 Handle（如 `sandboxId`、`cursor`）作为工具参数。'
      },
      before:
        'POST /mcp HTTP/1.1\n' +
        'Mcp-Session-Id: sess_9f8a21c0\n' +
        'MCP-Protocol-Version: 2025-11-25\n\n' +
        '{ "method": "tools/call", "params": {\n' +
        '  "name": "run_sql",\n' +
        '  "arguments": { "sql": "SELECT 1" }\n' +
        '} }',
      after:
        'POST /mcp HTTP/1.1\n' +
        'MCP-Protocol-Version: 2026-07-28\n' +
        'Mcp-Method: tools/call\n' +
        'Mcp-Name: run_sql\n\n' +
        '{ "method": "tools/call", "params": {\n' +
        '  "name": "run_sql",\n' +
        '  "arguments": { "txHandle": "tx_9f8a", "sql": "SELECT 1" },\n' +
        '  "_meta": { ... }\n' +
        '} }'
    },
    {
      id: 'server-discover',
      cat: 'breaking',
      sev: 'breaking',
      sep: 'SEP-2575',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/server/discover',
      title: {
        en: 'New Mandatory server/discover RPC',
        'zh-hant': '新增強制實作的 server/discover RPC',
        'zh-hans': '新增强制实现的 server/discover RPC'
      },
      why: {
        en: 'Replaces the discovery half of `initialize` without creating any session. Servers MUST implement it; clients MAY call it up front to display server capabilities/instructions, or use it as a stdio era-detection probe.',
        'zh-hant': '接手舊版 `initialize` 的探索職責但不建立任何 Session。伺服器端「必須」實作；用戶端可選擇呼叫一次取得版本清單、能力與 `instructions`，在 stdio 傳輸上也能用來探測伺服器是否為新版。',
        'zh-hans': '接手旧版 `initialize` 的发现职责但不建立任何 Session。服务器端「必须」实现；客户端可选择调用一次获取版本列表、能力与 `instructions`，在 stdio 传输上也能用来探测服务器是否为新版。'
      },
      clientImpact: {
        en: 'Optional on HTTP (you can invoke `tools/list` directly); SHOULD be sent first on stdio for dual-era probing.',
        'zh-hant': 'HTTP 上為選用（可直接打 `tools/list`）；在雙時代 stdio 上建議優先發送作為版本探針。',
        'zh-hans': 'HTTP 上为可选（可直接调 `tools/list`）；在双时代 stdio 上建议优先发送作为版本探针。'
      },
      serverImpact: {
        en: 'MUST return `resultType: "complete"`, `supportedVersions`, `capabilities`, `ttlMs`, `cacheScope`, and SHOULD include `_meta["io.modelcontextprotocol/serverInfo"]`.',
        'zh-hant': '必須回傳 `resultType: "complete"`、`supportedVersions`、`capabilities`、`ttlMs`、`cacheScope`，並建議附上 `serverInfo`。',
        'zh-hans': '必须返回 `resultType: "complete"`、`supportedVersions`、`capabilities`、`ttlMs`、`cacheScope`，并建议附上 `serverInfo`。'
      },
      before:
        '// 2025-11-25: had to open a full stateful session\n' +
        '// via initialize + notifications/initialized\n' +
        '// just to inspect server capabilities.',
      after:
        '// Response to server/discover (cacheable!)\n' +
        '{\n' +
        '  "jsonrpc": "2.0", "id": "disc-1",\n' +
        '  "result": {\n' +
        '    "resultType": "complete",\n' +
        '    "supportedVersions": ["2026-07-28"],\n' +
        '    "capabilities": { "tools": {}, "extensions": {} },\n' +
        '    "instructions": "Weather & forecast utilities.",\n' +
        '    "ttlMs": 3600000, "cacheScope": "public",\n' +
        '    "_meta": { "io.modelcontextprotocol/serverInfo": {\n' +
        '      "name": "WeatherMCP", "version": "2.0.0"\n' +
        '    } }\n' +
        '  }\n' +
        '}'
    },
    {
      id: 'mrtr-pattern',
      cat: 'mrtr',
      sev: 'breaking',
      sep: 'SEP-2322',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr',
      title: {
        en: 'Multi Round-Trip Requests (MRTR) & Mandatory resultType',
        'zh-hant': '多往返請求（MRTR）與強制 resultType 欄位',
        'zh-hans': '多往返请求（MRTR）与强制 resultType 字段'
      },
      why: {
        en: 'Eliminates bidirectional server-initiated RPCs on open SSE streams. When a tool needs user confirmation (`elicitation/create`) or input, the server returns `resultType: "input_required"` + signed opaque `requestState`; the client retries with `inputResponses`.',
        'zh-hant': '徹底告別「伺服器在長連線中反向發 RPC」的架構痛點。當工具需要使用者輸入或確認時，伺服器直接回傳 `resultType: "input_required"` 與加密簽章的 `requestState`；用戶端蒐集完答案再帶 `inputResponses` 重試，全程維持無狀態！',
        'zh-hans': '彻底告别「服务器在长连接中反向发 RPC」的架构痛点。当工具需要用户输入或确认时，服务器直接返回 `resultType: "input_required"` 与加密签名的 `requestState`；客户端收集完答案再带 `inputResponses` 重试，全程维持无状态！'
      },
      clientImpact: {
        en: 'Handle `resultType: "complete"` vs `"input_required"` on `tools/call`, `prompts/get`, `resources/read` (default missing `resultType` to `"complete"` for legacy servers).',
        'zh-hant': '在 `tools/call`、`prompts/get`、`resources/read` 處理 `resultType` 分支（舊版伺服器若省略則視為 `"complete"`），並原封不動回傳 `requestState`。',
        'zh-hans': '在 `tools/call`、`prompts/get`、`resources/read` 处理 `resultType` 分支（旧版服务器若省略则视为 `"complete"`），并原封不动回传 `requestState`。'
      },
      serverImpact: {
        en: 'Always include `resultType`; protect `requestState` with HMAC/AEAD + principal + short TTL + request digest against replay/tampering.',
        'zh-hant': '所有結果必填 `resultType`；若 `requestState` 影響授權或商務邏輯，必須用 HMAC/AEAD 保護並驗證身分、短 TTL 與原始請求摘要。',
        'zh-hans': '所有结果必填 `resultType`；若 `requestState` 影响授权或业务逻辑，必须用 HMAC/AEAD 保护并验证身份、短 TTL 与原始请求摘要。'
      },
      before:
        '// 2025-11-25: server pushes elicitation/create\n' +
        '// over held-open SSE stream mid-request,\n' +
        '// pinning the request to one server instance.',
      after:
        '// Round 1 Response (server terminates cleanly):\n' +
        '{\n' +
        '  "jsonrpc": "2.0", "id": 1,\n' +
        '  "result": {\n' +
        '    "resultType": "input_required",\n' +
        '    "inputRequests": {\n' +
        '      "confirm": { "method": "elicitation/create", "params": { ... } }\n' +
        '    },\n' +
        '    "requestState": "v1.AEAD_PROTECTED_TOKEN"\n' +
        '  }\n' +
        '}\n' +
        '// Round 2 Retry (id: 2) carries inputResponses + requestState'
    },
    {
      id: 'subscriptions-listen',
      cat: 'transport',
      sev: 'breaking',
      sep: 'SEP-2575',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions',
      title: {
        en: 'Replace HTTP GET & resources/subscribe with subscriptions/listen',
        'zh-hant': '以 subscriptions/listen 取代 HTTP GET 與 resources/subscribe',
        'zh-hans': '以 subscriptions/listen 取代 HTTP GET 与 resources/subscribe'
      },
      why: {
        en: 'Unifies all server-pushed change notifications (`toolsListChanged`, `promptsListChanged`, `resourcesListChanged`, `resourceSubscriptions`) into one explicit POST-response SSE stream tagged with `io.modelcontextprotocol/subscriptionId`.',
        'zh-hant': '將所有變更推播（工具／提示／資源清單變動與特定資源更新）整合為單一顯式 `POST subscriptions/listen` 回應串流，伺服器必須先回 `acknowledged`，且每則通知都附上 `subscriptionId` 供多工解複用。',
        'zh-hans': '将所有变更推送（工具／提示／资源列表变动与特定资源更新）整合为单一显式 `POST subscriptions/listen` 响应流，服务器必须先回 `acknowledged`，且每条通知都附上 `subscriptionId` 供多路解复用。'
      },
      clientImpact: {
        en: 'Send `subscriptions/listen` with an explicit `notifications` filter; close SSE stream (HTTP) or send `notifications/cancelled` (stdio) to unsubscribe.',
        'zh-hant': '改用 `subscriptions/listen` 明確勾選要訂閱的通知類型；取消訂閱只需關閉 SSE 串流（HTTP）或送 `notifications/cancelled`（stdio）。',
        'zh-hans': '改用 `subscriptions/listen` 明确勾选要订阅的通知类型；取消订阅只需关闭 SSE 流（HTTP）或发 `notifications/cancelled`（stdio）。'
      },
      serverImpact: {
        en: 'Drop `GET /mcp` and `resources/subscribe`; emit `notifications/subscriptions/acknowledged` first and never send unrequested event types.',
        'zh-hant': '移除 `GET /mcp` 與 `resources/subscribe`；必須先送出 `acknowledged`，且絕不可推送用戶端未勾選的事件類型。',
        'zh-hans': '移除 `GET /mcp` 与 `resources/subscribe`；必须先送出 `acknowledged`，且绝不可推送客户端未勾选的事件类型。'
      },
      before:
        'GET /mcp HTTP/1.1\n' +
        'Accept: text/event-stream\n' +
        'Mcp-Session-Id: sess_9f8a21c0\n\n' +
        '// Plus separate POST resources/subscribe & unsubscribe',
      after:
        'POST /mcp HTTP/1.1\n' +
        'Mcp-Method: subscriptions/listen\n\n' +
        '{\n' +
        '  "jsonrpc": "2.0", "id": 7,\n' +
        '  "method": "subscriptions/listen",\n' +
        '  "params": {\n' +
        '    "notifications": {\n' +
        '      "toolsListChanged": true,\n' +
        '      "resourceSubscriptions": ["file:///app/config.json"]\n' +
        '    },\n' +
        '    "_meta": { ... }\n' +
        '  }\n' +
        '}'
    },
    {
      id: 'removed-methods-resumability',
      cat: 'breaking',
      sev: 'breaking',
      sep: 'SEP-2575',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/changelog',
      title: {
        en: 'Remove ping, logging/setLevel, roots/list_changed & SSE Last-Event-ID',
        'zh-hant': '移除 ping、logging/setLevel、roots/list_changed 與 SSE 斷點續傳',
        'zh-hans': '移除 ping、logging/setLevel、roots/list_changed 与 SSE 断点续传'
      },
      why: {
        en: 'Connection-wide mutable state and event replay buffers prevented true stateless scaling. Log level is now per-request (`_meta["io.modelcontextprotocol/logLevel"]`), and a broken SSE stream simply drops the in-flight call so clients retry with a fresh request ID.',
        'zh-hant': '連線層級的可變狀態與 SSE 事件重播緩衝區是無狀態擴展的絆腳石。日誌層級改為單筆請求指定（未帶則伺服器不得發 `notifications/message`）；SSE 斷線則直接放棄該筆請求，由用戶端換新 ID 重發。',
        'zh-hans': '连接级别的可变状态与 SSE 事件重放缓冲区是无状态扩展的绊脚石。日志级别改为单笔请求指定（未带则服务器不得发 `notifications/message`）；SSE 断线则直接放弃该笔请求，由客户端换新 ID 重发。'
      },
      clientImpact: {
        en: 'Drop `ping` heartbeats, `logging/setLevel`, `Last-Event-ID` reconnect logic, and `notifications/elicitation/complete` / `elicitationId`.',
        'zh-hant': '移除 `ping`、`logging/setLevel`、`Last-Event-ID` 續傳重播，以及 `2025-11-25` 曾引入的 `notifications/elicitation/complete` 與 `elicitationId`。',
        'zh-hans': '移除 `ping`、`logging/setLevel`、`Last-Event-ID` 续传重放，以及 `2025-11-25` 曾引入的 `notifications/elicitation/complete` 与 `elicitationId`。'
      },
      serverImpact: {
        en: 'Emit `notifications/message` ONLY when the request includes `io.modelcontextprotocol/logLevel`; use SSE comment lines (`:\\r\\n`) for keep-alive.',
        'zh-hant': '唯有請求帶有 `io.modelcontextprotocol/logLevel` 時才可發送日誌通知；長串流保活改用標準 SSE 註解行（`:\\r\\n`）。',
        'zh-hans': '唯有请求带有 `io.modelcontextprotocol/logLevel` 时才可发送日志通知；长流保活改用标准 SSE 注释行（`:\\r\\n`）。'
      },
      before:
        '// 1) Connection-global log level:\n' +
        '{ "method": "logging/setLevel", "params": { "level": "debug" } }\n' +
        '// 2) SSE resume header:\n' +
        'Last-Event-ID: evt-42',
      after:
        '// Per-request log level inside _meta:\n' +
        '"_meta": {\n' +
        '  "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n' +
        '  "io.modelcontextprotocol/clientCapabilities": {},\n' +
        '  "io.modelcontextprotocol/logLevel": "debug"\n' +
        '}\n' +
        '// Broken SSE? Re-issue with a new JSON-RPC id!'
    },
    {
      id: 'tasks-extension',
      cat: 'mrtr',
      sev: 'breaking',
      sep: 'SEP-2663',
      url: 'https://modelcontextprotocol.io/extensions/tasks/overview',
      title: {
        en: 'Tasks Moved to Official Extension (io.modelcontextprotocol/tasks)',
        'zh-hant': 'Tasks 移出核心成為官方擴充（io.modelcontextprotocol/tasks）',
        'zh-hans': 'Tasks 移出核心成为官方扩展（io.modelcontextprotocol/tasks）'
      },
      why: {
        en: 'Keeps the core protocol lean while giving long-running jobs a clean polling & mid-flight input model: replaces blocking `tasks/result` with `tasks/get` + `tasks/update`, removes `tasks/list`, and lets servers return `resultType: "task"` whenever the client advertises the extension.',
        'zh-hant': '讓核心協議保持精簡，同時重設計長任務流程：以輪詢式 `tasks/get` 與回傳輸入用的 `tasks/update` 取代阻塞式 `tasks/result`，移除 `tasks/list`，且只要用戶端宣告支援此擴充，伺服器就能依實際耗時主動回傳 `resultType: "task"`。',
        'zh-hans': '让核心协议保持精简，同时重设计长任务流程：以轮询式 `tasks/get` 与回传输入用的 `tasks/update` 取代阻塞式 `tasks/result`，移除 `tasks/list`，且只要客户端声明支持此扩展，服务器就能按实际耗时主动返回 `resultType: "task"`。'
      },
      clientImpact: {
        en: 'Declare `extensions["io.modelcontextprotocol/tasks"]` in `_meta.clientCapabilities`; handle `resultType: "task"` and poll `tasks/get` / reply via `tasks/update`.',
        'zh-hant': '在 `_meta.clientCapabilities.extensions` 宣告支援 `io.modelcontextprotocol/tasks`；支援解析 `resultType: "task"` 並以 `tasks/get` 輪詢、`tasks/update` 送入表單回覆。',
        'zh-hans': '在 `_meta.clientCapabilities.extensions` 声明支持 `io.modelcontextprotocol/tasks`；支持解析 `resultType: "task"` 并以 `tasks/get` 轮询、`tasks/update` 送入表单回复。'
      },
      serverImpact: {
        en: 'Advertise `io.modelcontextprotocol/tasks` in `server/discover`; persist `taskId` durably before returning `CreateTaskResult`.',
        'zh-hant': '在 `server/discover` 宣告支援；回傳 `CreateTaskResult` 前必須先將 `taskId` 持久化，確保跨重連可續查。',
        'zh-hans': '在 `server/discover` 声明支持；返回 `CreateTaskResult` 前必须先将 `taskId` 持久化，确保跨重连可续查。'
      },
      before:
        '// 2025-11-25 experimental core:\n' +
        '// Per-request opt-in + blocking tasks/result\n' +
        '// + tasks/list endpoint',
      after:
        '// 2026-07-28 official extension:\n' +
        '{\n' +
        '  "resultType": "task",\n' +
        '  "task": {\n' +
        '    "taskId": "tsk_82a1",\n' +
        '    "status": "working",\n' +
        '    "ttlMs": 3600000,\n' +
        '    "pollIntervalMs": 2000\n' +
        '  }\n' +
        '}\n' +
        '// Poll tasks/get -> if input_required -> tasks/update'
    },
    {
      id: 'extensions-framework',
      cat: 'mrtr',
      sev: 'minor',
      sep: 'Extensions',
      url: 'https://modelcontextprotocol.io/extensions/overview',
      title: {
        en: 'Formal Extensions Framework in Client & Server Capabilities',
        'zh-hant': '正式化 Extensions 擴充能力協商框架',
        'zh-hans': '正式化 Extensions 扩展能力协商框架'
      },
      why: {
        en: 'Adds a first-class `extensions` map to `ClientCapabilities` and `ServerCapabilities` using reverse-DNS names (`io.modelcontextprotocol/tasks`, `io.modelcontextprotocol/ui`, Skills over MCP) so specialized features evolve without bloating core.',
        'zh-hant': '在 `ClientCapabilities` 與 `ServerCapabilities` 加入 `extensions` 欄位，以反向網域前綴命名（如 `io.modelcontextprotocol/tasks`、`io.modelcontextprotocol/ui`、Skills over MCP），讓進階生態功能獨立演進、不膨脹核心協議。',
        'zh-hans': '在 `ClientCapabilities` 与 `ServerCapabilities` 加入 `extensions` 字段，以反向域名前缀命名（如 `io.modelcontextprotocol/tasks`、`io.modelcontextprotocol/ui`、Skills over MCP），让进阶生态功能独立演进、不膨胀核心协议。'
      },
      clientImpact: {
        en: 'Advertise supported extensions + settings in per-request `_meta["io.modelcontextprotocol/clientCapabilities"].extensions`.',
        'zh-hant': '在每筆請求的 `_meta.clientCapabilities.extensions` 宣告支援的擴充與設定物件。',
        'zh-hans': '在每笔请求的 `_meta.clientCapabilities.extensions` 声明支持的扩展与设置对象。'
      },
      serverImpact: {
        en: 'Advertise supported extensions in `server/discover`; fall back to core behavior or return `-32021` if the client lacks a required capability.',
        'zh-hant': '在 `server/discover` 宣告支援的擴充；若用戶端未宣告必備能力，應回退核心行為或回傳 `-32021`。',
        'zh-hans': '在 `server/discover` 声明支持的扩展；若客户端未声明必备能力，应回退核心行为或返回 `-32021`。'
      },
      before:
        '"capabilities": {\n' +
        '  "experimental": { "myFeature": {} }\n' +
        '}',
      after:
        '"capabilities": {\n' +
        '  "tools": {},\n' +
        '  "extensions": {\n' +
        '    "io.modelcontextprotocol/tasks": {},\n' +
        '    "io.modelcontextprotocol/ui": {\n' +
        '      "mimeTypes": ["text/html;profile=mcp-app"]\n' +
        '    }\n' +
        '  }\n' +
        '}'
    },
    {
      id: 'http-headers-routing',
      cat: 'transport',
      sev: 'breaking',
      sep: 'SEP-2243',
      url: 'https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2243',
      title: {
        en: 'Mandatory Mcp-Method / Mcp-Name Headers & Custom x-mcp-header',
        'zh-hant': '必填 Mcp-Method / Mcp-Name 標頭與自訂 x-mcp-header',
        'zh-hans': '必填 Mcp-Method / Mcp-Name 请求头与自定义 x-mcp-header'
      },
      why: {
        en: 'API gateways, WAFs, and rate limiters can now route, meter, and enforce policy purely on HTTP headers without buffering or parsing JSON-RPC bodies. Tool schemas can also project primitive parameters into `Mcp-Param-{Name}` headers (e.g., routing by cloud region).',
        'zh-hant': '讓 API Gateway、WAF 與限流器完全不必解析 JSON Body，直接依 HTTP 標頭路由、計費與授權！伺服器還能在工具 `inputSchema` 用 `x-mcp-header` 指定把特定參數（如 `region`）鏡射成 `Mcp-Param-Region` 標頭。',
        'zh-hans': '让 API Gateway、WAF 与限流器完全不必解析 JSON Body，直接按 HTTP 请求头路由、计费与授权！服务器还能在工具 `inputSchema` 用 `x-mcp-header` 指定把特定参数（如 `region`）映射成 `Mcp-Param-Region` 请求头。'
      },
      clientImpact: {
        en: 'MUST send `Mcp-Method` on every POST, `Mcp-Name` on `tools/call`, `resources/read`, `prompts/get`, and honor `x-mcp-header` (`=?base64?...?=` for non-ASCII). Reject tools with invalid `x-mcp-header`.',
        'zh-hant': '每筆 POST 必填 `Mcp-Method`；三類呼叫必填 `Mcp-Name`；必須支援 `x-mcp-header`（非 ASCII 用 `=?base64?...?=` 編碼），並拒絕不合規的工具定義。',
        'zh-hans': '每笔 POST 必填 `Mcp-Method`；三类调用必填 `Mcp-Name`；必须支持 `x-mcp-header`（非 ASCII 用 `=?base64?...?=` 编码），并拒绝不合规的工具定义。'
      },
      serverImpact: {
        en: 'Validate headers match body values; reject mismatches with HTTP `400` + `HeaderMismatchError` (`-32020`).',
        'zh-hant': '驗證標頭與 Body 內容一致；若不一致必須回傳 HTTP `400` 與 `HeaderMismatchError`（`-32020`）。',
        'zh-hans': '验证请求头与 Body 内容一致；若不一致必须返回 HTTP `400` 与 `HeaderMismatchError`（`-32020`）。'
      },
      before:
        'POST /mcp HTTP/1.1\n' +
        'MCP-Protocol-Version: 2025-11-25\n' +
        '// Gateways had to parse full JSON body\n' +
        '// just to know which tool or region was called!',
      after:
        'POST /mcp HTTP/1.1\n' +
        'MCP-Protocol-Version: 2026-07-28\n' +
        'Mcp-Method: tools/call\n' +
        'Mcp-Name: execute_sql\n' +
        'Mcp-Param-Region: us-west1\n' +
        '// Non-ASCII example:\n' +
        '// Mcp-Param-Note: =?base64?SGVsbG8sIOS4lueVjA==?='
    },
    {
      id: 'otel-error-codes',
      cat: 'transport',
      sev: 'minor',
      sep: 'SEP-414 / -32020',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/index#error-codes',
      title: {
        en: 'Error Code Allocation Policy (-32020..-32099) & OpenTelemetry _meta',
        'zh-hant': '錯誤碼分段政策（-32020..-32099）與 OpenTelemetry 追蹤欄位',
        'zh-hans': '错误码分段政策（-32020..-32099）与 OpenTelemetry 追踪字段'
      },
      why: {
        en: 'Prevents SDK error-code collisions by reserving `-32020..-32099` exclusively for MCP spec codes, aligns Resource Not Found to standard JSON-RPC `-32602` (`SEP-2164`), and standardizes W3C `traceparent`/`tracestate`/`baggage` in `_meta` (`SEP-414`).',
        'zh-hant': '將 `-32020..-32099` 劃為 MCP 規範專用錯誤碼避免與各家 SDK 撞碼；資源不存在改用標準 JSON-RPC `-32602`（`SEP-2164`）；同時正式納入 W3C OpenTelemetry 的 `traceparent` / `tracestate` / `baggage`（`SEP-414`）。',
        'zh-hans': '将 `-32020..-32099` 划为 MCP 规范专用错误码避免与各家 SDK 撞码；资源不存在改用标准 JSON-RPC `-32602`（`SEP-2164`）；同时正式纳入 W3C OpenTelemetry 的 `traceparent` / `tracestate` / `baggage`（`SEP-414`）。'
      },
      clientImpact: {
        en: 'Handle `-32020` (`HeaderMismatch`), `-32021` (`MissingRequiredClientCapability`), `-32022` (`UnsupportedProtocolVersion`), and keep accepting legacy `-32002` from older servers.',
        'zh-hant': '處理 `-32020`、` -32021`、`-32022` 三組正式規範錯誤碼，並向下相容接收舊伺服器的 `-32002`。',
        'zh-hans': '处理 `-32020`、`-32021`、`-32022` 三组正式规范错误码，并向下兼容接收旧服务器的 `-32002`。'
      },
      serverImpact: {
        en: 'Emit `-32602` instead of `-32002` for missing resources; never emit retired `-32002` or `-32042`; propagate `traceparent` spans.',
        'zh-hant': '資源找不到時改回 `-32602`，禁止再送出已退役的 `-32002` 或 `-32042`；支援接收並延續 `traceparent`。',
        'zh-hans': '资源找不到时改回 `-32602`，禁止再送出已退役的 `-32002` 或 `-32042`；支持接收并延续 `traceparent`。'
      },
      before:
        '// Legacy / draft collisions:\n' +
        'Resource not found: -32002\n' +
        'URL elicitation required: -32042 (removed)\n' +
        'Draft codes: -32001 / -32003 / -32004',
      after:
        '// 2026-07-28 Official Registry (-32020..-32099):\n' +
        '-32020  HeaderMismatchError\n' +
        '-32021  MissingRequiredClientCapabilityError\n' +
        '-32022  UnsupportedProtocolVersionError\n' +
        '-32602  Invalid Params (incl. Resource Not Found)\n' +
        '// _meta OTel: traceparent, tracestate, baggage'
    },
    {
      id: 'cacheable-results',
      cat: 'schema',
      sev: 'breaking',
      sep: 'SEP-2549',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching',
      title: {
        en: 'Mandatory Caching Hints (ttlMs & cacheScope) + Deterministic tools/list',
        'zh-hant': '必填快取提示（ttlMs / cacheScope）與確定性 tools/list 排序',
        'zh-hans': '必填缓存提示（ttlMs / cacheScope）与确定性 tools/list 排序'
      },
      why: {
        en: 'Every `complete` result from `server/discover`, `tools/list`, `prompts/list`, `resources/list`, `resources/read`, and `resources/templates/list` now requires `ttlMs` and `cacheScope` (`"public"` | `"private"`). Deterministic tool ordering also keeps LLM KV/prompt caches warm!',
        'zh-hant': '六大清單與讀取端點現在強制附上 `ttlMs` 與 `cacheScope`（`"public"` 或 `"private"`），省去無謂重複拉取；加上建議 `tools/list` 維持固定順序，讓上游 LLM 的 Prompt Cache 命中率大幅提升！',
        'zh-hans': '六大列表与读取端点现在强制附上 `ttlMs` 与 `cacheScope`（`"public"` 或 `"private"`），省去无谓重复拉取；加上建议 `tools/list` 维持固定顺序，让上游 LLM 的 Prompt Cache 命中率大幅提升！'
      },
      clientImpact: {
        en: 'Cache by `(method + params)` while `now < t_received + ttlMs`; never cache MRTR retries or share `"private"` entries across tokens; invalidate immediately on `list_changed` notifications.',
        'zh-hant': '以「方法 + 參數」為快取鍵，於 `now < t_received + ttlMs` 期間複用；絕不可快取 MRTR 重試結果或跨 Token 共用 `"private"` 快取；收到 `list_changed` 立即失效。',
        'zh-hans': '以「方法 + 参数」为缓存键，于 `now < t_received + ttlMs` 期间复用；绝不可缓存 MRTR 重试结果或跨 Token 共享 `"private"` 缓存；收到 `list_changed` 立即失效。'
      },
      serverImpact: {
        en: 'MUST emit `ttlMs >= 0` and consistent `cacheScope` across paginated pages; sort `tools/list` deterministically.',
        'zh-hant': '必須提供 `ttlMs >= 0` 且分頁所有頁面 `cacheScope` 一致；將 `tools/list` 固定排序。',
        'zh-hans': '必须提供 `ttlMs >= 0` 且分页所有页面 `cacheScope` 一致；将 `tools/list` 固定排序。'
      },
      before:
        '{\n' +
        '  "tools": [ ... ]\n' +
        '}\n' +
        '// No freshness hint; random map order\n' +
        '// could bust LLM prompt caches on reconnect.',
      after:
        '{\n' +
        '  "resultType": "complete",\n' +
        '  "tools": [ /* deterministic order */ ],\n' +
        '  "ttlMs": 300000,\n' +
        '  "cacheScope": "public"\n' +
        '}\n' +
        '// Complementary to listChanged invalidation!'
    },
    {
      id: 'json-schema-2020-12',
      cat: 'schema',
      sev: 'minor',
      sep: 'SEP-2106 / PR#2710',
      url: 'https://github.com/modelcontextprotocol/modelcontextprotocol/pull/2106',
      title: {
        en: 'Full JSON Schema 2020-12, Any structuredContent & $ref SSRF Guards',
        'zh-hant': '全面支援 JSON Schema 2020-12、任意 structuredContent 與 $ref SSRF 防護',
        'zh-hans': '全面支持 JSON Schema 2020-12、任意 structuredContent 与 $ref SSRF 防护'
      },
      why: {
        en: 'Loosens `inputSchema`/`outputSchema` to accept any JSON Schema 2020-12 keywords (`anyOf`, `oneOf`, `$defs`) and allows `structuredContent` to be any JSON value (not just objects). Adds mandatory SSRF defenses against auto-fetching remote `$ref` URIs and fixes `schema.json` number types (`PR #2710`).',
        'zh-hant': '鬆綁 `inputSchema`/`outputSchema` 支援完整 JSON Schema 2020-12 關鍵字，並允許 `structuredContent` 回傳任意 JSON 型別（不限物件）；同時明文禁止自動抓取網路 `$ref`（防 SSRF）與限制複合結構防 DoS，並修正 `schema.json` 數值型別（`PR #2710`）。',
        'zh-hans': '松绑 `inputSchema`/`outputSchema` 支持完整 JSON Schema 2020-12 关键字，并允许 `structuredContent` 返回任意 JSON 类型（不限对象）；同时明文禁止自动抓取网络 `$ref`（防 SSRF）与限制复合结构防 DoS，并修正 `schema.json` 数值类型（`PR #2710`）。'
      },
      clientImpact: {
        en: 'Accept non-object `structuredContent` (arrays, primitives); never auto-dereference network `$ref` URIs; bound schema validation depth/time.',
        'zh-hant': '支援非物件型別的 `structuredContent`；嚴禁預設自動請求外部網路 `$ref`；對 `anyOf`/`oneOf` 驗證設深度與耗時上限。',
        'zh-hans': '支持非对象类型的 `structuredContent`；严禁默认自动请求外部网络 `$ref`；对 `anyOf`/`oneOf` 校验设深度与耗时上限。'
      },
      serverImpact: {
        en: 'Can now use full JSON Schema 2020-12 composition and return arrays/primitives directly in `structuredContent`.',
        'zh-hant': '可在工具 Schema 自由使用 JSON Schema 2020-12 組合語法，並直接回傳陣列或純量 `structuredContent`。',
        'zh-hans': '可在工具 Schema 自由使用 JSON Schema 2020-12 组合语法，并直接返回数组或标量 `structuredContent`。'
      },
      before:
        '// 2025-11-25:\n' +
        '// structuredContent had to be a JSON object;\n' +
        '// schema.json erroneously typed min/max as integer.',
      after:
        '// 2026-07-28:\n' +
        '"outputSchema": {\n' +
        '  "oneOf": [\n' +
        '    { "type": "array", "items": { "type": "number" } },\n' +
        '    { "type": "string" }\n' +
        '  ]\n' +
        '},\n' +
        '"structuredContent": [0.42, 0.87, 0.91]'
    },
    {
      id: 'oauth-hardening',
      cat: 'auth',
      sev: 'minor',
      sep: 'SEP-2468 / 2352 / 837',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration',
      title: {
        en: 'OAuth Hardening: RFC 9207 iss Check, Issuer Binding & application_type',
        'zh-hant': 'OAuth 資安強化：RFC 9207 iss 驗證、Issuer 憑證綁定與 application_type',
        'zh-hans': 'OAuth 安全加固：RFC 9207 iss 校验、Issuer 凭证绑定与 application_type'
      },
      why: {
        en: 'Closes three real-world OAuth bugs: validates `iss` before redeeming auth codes to defeat mix-up attacks (`SEP-2468`), binds persisted credentials strictly to the issuing AS (`SEP-2352`), and sets `application_type: "native"` in DCR so OIDC servers stop rejecting `localhost` redirects (`SEP-837`).',
        'zh-hant': '一口氣修補三大實戰 OAuth 痛點：兌換授權碼前必檢 `iss` 防止授權伺服器混淆攻擊（`SEP-2468`）、用戶端憑證嚴格綁定發行者 `issuer` 不可跨站複用（`SEP-2352`）、DCR 必填 `application_type: "native"` 解決本機 CLI 遭 OIDC 拒收 `localhost` 回呼的問題（`SEP-837`）。',
        'zh-hans': '一口气修补三大实战 OAuth 痛点：兑换授权码前必检 `iss` 防止授权服务器混淆攻击（`SEP-2468`）、客户端凭证严格绑定发行者 `issuer` 不可跨站复用（`SEP-2352`）、DCR 必填 `application_type: "native"` 解决本地 CLI 遭 OIDC 拒收 `localhost` 回调的问题（`SEP-837`）。'
      },
      clientImpact: {
        en: 'Validate `iss` param on callback; key stored credentials by AS `issuer`; specify `application_type: "native" | "web"` when using DCR.',
        'zh-hant': '回呼必驗 `iss`；依 `issuer` 隔離儲存憑證並在 AS 變更時重新註冊；使用 DCR 時明確傳送 `application_type`。',
        'zh-hans': '回调必验 `iss`；按 `issuer` 隔离存储凭证并在 AS 变更时重新注册；使用 DCR 时明确发送 `application_type`。'
      },
      serverImpact: {
        en: 'Authorization servers SHOULD return `iss` per RFC 9207 and advertise `client_id_metadata_document_supported: true`.',
        'zh-hant': '授權伺服器應依 RFC 9207 回傳 `iss` 參數，並宣告 `client_id_metadata_document_supported: true`。',
        'zh-hans': '授权服务器应按 RFC 9207 返回 `iss` 参数，并声明 `client_id_metadata_document_supported: true`。'
      },
      before:
        '// Callback without issuer check (mix-up risk)\n' +
        'GET /callback?code=SplxlOBeZQQYbYS6WxSbIA&state=xyz\n' +
        '// DCR omitted application_type -> OIDC defaulted "web"\n' +
        '// and rejected http://127.0.0.1:3000/callback!',
      after:
        '// 1) RFC 9207 callback validation:\n' +
        'GET /callback?code=...&state=xyz&iss=https%3A%2F%2Fauth.example.com\n' +
        '// 2) Key stored creds strictly by issuer:\n' +
        'credsStore.get("https://auth.example.com")\n' +
        '// 3) DCR for CLI/Desktop:\n' +
        '{ "application_type": "native", "redirect_uris": ["http://127.0.0.1:3000/callback"] }'
    },
    {
      id: 'dcr-deprecated-cimd',
      cat: 'auth',
      sev: 'deprecated',
      sep: 'PR #2858',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration#client-id-metadata-documents',
      title: {
        en: 'Deprecate OAuth Dynamic Client Registration (RFC 7591) for CIMD',
        'zh-hant': '棄用 OAuth 動態用戶端註冊（DCR），改推 Client ID Metadata Documents',
        'zh-hans': '弃用 OAuth 动态客户端注册（DCR），改推 Client ID Metadata Documents'
      },
      why: {
        en: 'With Client ID Metadata Documents (CIMD), a client’s `client_id` is simply an HTTPS URL hosting its metadata JSON — portable across every authorization server with zero dynamic registration database churn. DCR remains for backward compatibility until at least 2027-07-28.',
        'zh-hant': '採用 CIMD 後，用戶端的 `client_id` 本身就是一個 HTTPS JSON 文件網址，無需對每個授權伺服器重複動態註冊、也不會塞爆 AS 資料庫。DCR 保留作為向下相容退路，最早於 `2027-07-28` 後才可能移除。',
        'zh-hans': '采用 CIMD 后，客户端的 `client_id` 本身就是一个 HTTPS JSON 文档网址，无需对每个授权服务器重复动态注册、也不会塞爆 AS 数据库。DCR 保留作为向下兼容退路，最早于 `2027-07-28` 后才可能移除。'
      },
      clientImpact: {
        en: 'Follow priority: Pre-registered → CIMD (if `client_id_metadata_document_supported`) → DCR fallback.',
        'zh-hant': '依序採用：預先註冊 → CIMD（若 AS 支援）→ DCR 退路。',
        'zh-hans': '依次采用：预先注册 → CIMD（若 AS 支持）→ DCR 退路。'
      },
      serverImpact: {
        en: 'Fetch & cache URL-formatted `client_id` metadata JSON, verify exact `client_id` URL match and `redirect_uris`.',
        'zh-hant': '授權伺服器偵測 URL 格式 `client_id` 時抓取並快取 JSON，驗證 `client_id` 與 URL 完全相符並核對 `redirect_uris`。',
        'zh-hans': '授权服务器检测 URL 格式 `client_id` 时抓取并缓存 JSON，验证 `client_id` 与 URL 完全相符并核对 `redirect_uris`。'
      },
      before:
        '// Deprecated (RFC 7591 DCR):\n' +
        'POST /register -> server mints stateful client_id\n' +
        '// Must re-register for every new Authorization Server.',
      after:
        '// Recommended (CIMD):\n' +
        'client_id = "https://app.example.com/oauth/client.json"\n' +
        '// AS fetches JSON once & caches via HTTP headers:\n' +
        '{\n' +
        '  "client_id": "https://app.example.com/oauth/client.json",\n' +
        '  "client_name": "Example MCP Client",\n' +
        '  "redirect_uris": ["http://127.0.0.1:3000/callback"]\n' +
        '}'
    },
    {
      id: 'deprecations-lifecycle',
      cat: 'auth',
      sev: 'deprecated',
      sep: 'SEP-2577 / SEP-2596',
      url: 'https://modelcontextprotocol.io/specification/2026-07-28/deprecated',
      title: {
        en: 'Deprecate Roots, Sampling, Logging & HTTP+SSE + 12-Month Policy',
        'zh-hant': '正式棄用 Roots、Sampling、Logging、HTTP+SSE 與 12 個月淘汰保障',
        'zh-hans': '正式弃用 Roots、Sampling、Logging、HTTP+SSE 与 12 个月淘汰保障'
      },
      why: {
        en: 'Establishes a formal `Active → Deprecated → Removed` lifecycle with a **minimum 12-month deprecation window** (`SEP-2596`) and a Deprecated Registry. Roots, Sampling, and Logging stay functional until at least `2027-07-28` while teams migrate to cleaner alternatives.',
        'zh-hant': '建立正式的 `Active → Deprecated → Removed` 生命週期與「至少 12 個月棄用緩衝期」（`SEP-2596`），並設棄用登錄表。Roots、Sampling 與 Logging 仍可正常運作，最早於 `2027-07-28` 後才會移除，讓團隊有充足時間升級。',
        'zh-hans': '建立正式的 `Active → Deprecated → Removed` 生命周期与「至少 12 个月弃用缓冲期」（`SEP-2596`），并设弃用登记表。Roots、Sampling 与 Logging 仍可正常运行，最早于 `2027-07-28` 后才会移除，让团队有充足时间升级。'
      },
      clientImpact: {
        en: 'Do not adopt Roots, Sampling, Logging, `includeContext: "thisServer"/"allServers"`, or HTTP+SSE in new clients; migrate existing usage.',
        'zh-hant': '新實作不再導入 Roots、Sampling、Logging、`includeContext` 非 `"none"` 值或舊版 HTTP+SSE；既有實作規劃遷移。',
        'zh-hans': '新实现不再引入 Roots、Sampling、Logging、`includeContext` 非 `"none"` 值或旧版 HTTP+SSE；既有实现规划迁移。'
      },
      serverImpact: {
        en: 'Pass paths via tool params/config instead of Roots; call LLM APIs directly instead of Sampling; log to `stderr` (stdio) or OpenTelemetry instead of Logging.',
        'zh-hant': '目錄改由工具參數或設定傳入；LLM 推理直連 Provider API；日誌改走 `stderr`（stdio）或 OpenTelemetry。',
        'zh-hans': '目录改由工具参数或配置传入；LLM 推理直连 Provider API；日志改走 `stderr`（stdio）或 OpenTelemetry。'
      },
      before:
        'Roots            -> Active\n' +
        'Sampling         -> Active (includeContext soft-dep)\n' +
        'Logging          -> Active\n' +
        'HTTP+SSE (2024)  -> Informal deprecation',
      after:
        'Roots / Sampling / Logging -> Deprecated (>= 2027-07-28)\n' +
        'DCR (RFC 7591)             -> Deprecated (>= 2027-07-28)\n' +
        'includeContext != "none"   -> Deprecated (with Sampling)\n' +
        'HTTP+SSE transport         -> Deprecated (Streamable HTTP)\n' +
        'Policy: >=12 mo window (90d min for active security risk)'
    }
  ];

  var UI_TEXT = {
    en: {
      clientLabel: 'CLIENT IMPACT',
      serverLabel: 'SERVER IMPACT',
      beforeLabel: 'BEFORE · 2025-11-25 (LEGACY)',
      afterLabel: 'AFTER · 2026-07-28 (MODERN)',
      specLink: 'Read Primary SEP / Spec ↗',
      sev: { breaking: 'BREAKING', minor: 'NEW / MINOR', deprecated: 'DEPRECATED' }
    },
    'zh-hant': {
      clientLabel: 'CLIENT 端遷移影響',
      serverLabel: 'SERVER 端遷移影響',
      beforeLabel: '升級前 · 2025-11-25（舊版有狀態）',
      afterLabel: '升級後 · 2026-07-28（新版無狀態）',
      specLink: '閱讀官方 SEP / 規範原文 ↗',
      sev: { breaking: '破壞性變更', minor: '新增 / 強化', deprecated: '正式棄用' }
    },
    'zh-hans': {
      clientLabel: 'CLIENT 端迁移影响',
      serverLabel: 'SERVER 端迁移影响',
      beforeLabel: '升级前 · 2025-11-25（旧版有状态）',
      afterLabel: '升级后 · 2026-07-28（新版无状态）',
      specLink: '阅读官方 SEP / 规范原文 ↗',
      sev: { breaking: '破坏性变更', minor: '新增 / 强化', deprecated: '正式弃用' }
    }
  };

  function getLang(el) {
    var l = (el.getAttribute('data-lang') || 'en').toLowerCase();
    return UI_TEXT[l] ? l : 'en';
  }

  function initChangelogLab(root) {
    var lang = getLang(root);
    var t = UI_TEXT[lang];
    var tbody = root.querySelector('[data-m728-tbody]');
    var filterBtns = root.querySelectorAll('[data-m728-filter]');
    var elName = root.querySelector('[data-m728-insp="name"]');
    var elLink = root.querySelector('[data-m728-insp-link]');
    var elWhy = root.querySelector('[data-m728-insp="why"]');
    var elClient = root.querySelector('[data-m728-insp="client"]');
    var elServer = root.querySelector('[data-m728-insp="server"]');
    var elBefore = root.querySelector('[data-m728-insp="before"]');
    var elAfter = root.querySelector('[data-m728-insp="after"]');

    if (!tbody || !elName) return;

    var activeCat = 'all';
    var selectedId = CHANGELOG_ITEMS[0].id;

    function renderInspector(item) {
      elName.textContent = item.title[lang] || item.title.en;
      if (elLink) {
        elLink.href = item.url;
        elLink.textContent = item.sep + ' · ' + t.specLink;
      }
      if (elWhy) elWhy.textContent = item.why[lang] || item.why.en;
      if (elClient) elClient.textContent = item.clientImpact[lang] || item.clientImpact.en;
      if (elServer) elServer.textContent = item.serverImpact[lang] || item.serverImpact.en;
      if (elBefore) elBefore.textContent = item.before;
      if (elAfter) elAfter.textContent = item.after;
    }

    function renderTable() {
      var list = CHANGELOG_ITEMS.filter(function (it) {
        return activeCat === 'all' || it.cat === activeCat;
      });
      if (!list.some(function (it) { return it.id === selectedId; }) && list.length) {
        selectedId = list[0].id;
      }
      tbody.innerHTML = '';
      list.forEach(function (item) {
        var tr = document.createElement('tr');
        tr.tabIndex = 0;
        if (item.id === selectedId) tr.className = 'is-selected';

        var tdTitle = document.createElement('td');
        tdTitle.className = 'm728-item-title';
        tdTitle.textContent = item.title[lang] || item.title.en;

        var tdSev = document.createElement('td');
        var badge = document.createElement('span');
        badge.className = 'm728-code-tag ' + (item.sev === 'breaking' ? 'm728-sev-breaking' : item.sev === 'deprecated' ? 'm728-sev-dep' : 'm728-sev-minor');
        badge.textContent = t.sev[item.sev];
        tdSev.appendChild(badge);

        var tdSep = document.createElement('td');
        var sepSpan = document.createElement('span');
        sepSpan.className = 'm728-code-tag';
        sepSpan.textContent = item.sep;
        tdSep.appendChild(sepSpan);

        tr.appendChild(tdTitle);
        tr.appendChild(tdSev);
        tr.appendChild(tdSep);

        function selectRow() {
          selectedId = item.id;
          renderTable();
        }
        tr.addEventListener('click', selectRow);
        tr.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            selectRow();
          }
        });
        tbody.appendChild(tr);

        if (item.id === selectedId) renderInspector(item);
      });
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeCat = btn.getAttribute('data-m728-filter') || 'all';
        filterBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderTable();
      });
    });

    renderTable();
  }

  /* ── Lab 02: Dual-Era Negotiation & Error Code Simulator ── */
  function buildSimulation(clientEra, serverEra, transport, scenario, lang) {
    var isZhHant = lang === 'zh-hant';
    var isZhHans = lang === 'zh-hans';
    function L(en, hant, hans) {
      return isZhHant ? hant : isZhHans ? hans : en;
    }

    var isHttp = transport === 'http';

    // Special scenarios only apply when both sides can speak modern (or modern server rejects bad modern request)
    var canModern =
      (clientEra === 'modern' || clientEra === 'dual') &&
      (serverEra === 'modern' || serverEra === 'dual');

    if (scenario === 'header-mismatch' && isHttp && (serverEra === 'modern' || serverEra === 'dual') && clientEra !== 'legacy') {
      return {
        ok: false,
        badge: L('REJECTED · -32020 HEADER MISMATCH', '拒絕請求 · -32020 標頭不一致', '拒绝请求 · -32020 请求头不一致'),
        copy: L(
          'On Streamable HTTP, servers MUST validate that MCP-Protocol-Version, Mcp-Method, Mcp-Name, and Mcp-Param-* headers match the JSON-RPC body. Mismatch fails fast with HTTP 400 + HeaderMismatchError (-32020).',
          '在 Streamable HTTP 上，伺服器必須核對 MCP-Protocol-Version、Mcp-Method、Mcp-Name 與 Mcp-Param-* 標頭是否與 JSON-RPC Body 一致。不符時立即回 HTTP 400 與 HeaderMismatchError（-32020）。',
          '在 Streamable HTTP 上，服务器必须核对 MCP-Protocol-Version、Mcp-Method、Mcp-Name 与 Mcp-Param-* 请求头是否与 JSON-RPC Body 一致。不符时立即回 HTTP 400 与 HeaderMismatchError（-32020）。'
        ),
        steps: [
          {
            dir: L('STEP 1 · CLIENT → SERVER (MISMATCHED HEADER)', '步驟 1 · CLIENT → SERVER（標頭與 Body 不符）', '步骤 1 · CLIENT → SERVER（请求头与 Body 不符）'),
            status: 'POST /mcp',
            code:
              'POST /mcp HTTP/1.1\n' +
              'MCP-Protocol-Version: 2026-07-28\n' +
              'Mcp-Method: tools/call\n' +
              'Mcp-Name: delete_db   <-- mismatch!\n\n' +
              '{ "jsonrpc": "2.0", "id": 1, "method": "tools/call",\n' +
              '  "params": { "name": "get_weather", "_meta": {\n' +
              '    "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n' +
              '    "io.modelcontextprotocol/clientCapabilities": {} } } }'
          },
          {
            dir: L('STEP 2 · SERVER → CLIENT (VALIDATION FAILURE)', '步驟 2 · SERVER → CLIENT（驗證失敗拒絕）', '步骤 2 · SERVER → CLIENT（校验失败拒绝）'),
            status: 'HTTP 400 · -32020',
            code:
              'HTTP/1.1 400 Bad Request\n' +
              'Content-Type: application/json\n\n' +
              '{\n' +
              '  "jsonrpc": "2.0", "id": 1,\n' +
              '  "error": {\n' +
              '    "code": -32020,\n' +
              '    "message": "Header Mcp-Name does not match params.name"\n' +
              '  }\n' +
              '}'
          }
        ]
      };
    }

    if (scenario === 'missing-cap' && canModern) {
      return {
        ok: false,
        badge: L('REJECTED · -32021 MISSING CAPABILITY', '拒絕請求 · -32021 缺少必要能力', '拒绝请求 · -32021 缺少必要能力'),
        copy: L(
          'Servers MUST NOT assume capabilities absent from per-request _meta.clientCapabilities. When a tool strictly requires elicitation (or an extension), the server rejects with MissingRequiredClientCapabilityError (-32021).',
          '伺服器不可假設用戶端支援未在 _meta.clientCapabilities 宣告的能力。若工具強制需要 elicitation 或特定擴充，伺服器必須回傳 MissingRequiredClientCapabilityError（-32021）列出所缺能力。',
          '服务器不可假设客户端支持未在 _meta.clientCapabilities 声明的能力。若工具强制需要 elicitation 或特定扩展，服务器必须返回 MissingRequiredClientCapabilityError（-32021）列出所缺能力。'
        ),
        steps: [
          {
            dir: L('STEP 1 · CLIENT → SERVER (EMPTY CAPABILITIES)', '步驟 1 · CLIENT → SERVER（未宣告 elicitation）', '步骤 1 · CLIENT → SERVER（未声明 elicitation）'),
            status: isHttp ? 'POST /mcp' : 'stdio stdin',
            code:
              '{ "jsonrpc": "2.0", "id": 4, "method": "tools/call",\n' +
              '  "params": {\n' +
              '    "name": "approve_wire_transfer", "arguments": { "amount": 5000 },\n' +
              '    "_meta": {\n' +
              '      "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n' +
              '      "io.modelcontextprotocol/clientCapabilities": {}\n' +
              '    }\n' +
              '  } }'
          },
          {
            dir: L('STEP 2 · SERVER → CLIENT (CAPABILITY ERROR)', '步驟 2 · SERVER → CLIENT（缺少能力錯誤）', '步骤 2 · SERVER → CLIENT（缺少能力错误）'),
            status: isHttp ? 'HTTP 400 · -32021' : 'JSON-RPC -32021',
            code:
              '{\n' +
              '  "jsonrpc": "2.0", "id": 4,\n' +
              '  "error": {\n' +
              '    "code": -32021,\n' +
              '    "message": "Client lacks required capability",\n' +
              '    "data": { "requiredCapabilities": { "elicitation": { "form": {} } } }\n' +
              '  }\n' +
              '}'
          }
        ]
      };
    }

    if (scenario === 'version-mismatch' && canModern) {
      return {
        ok: true,
        badge: L('RECOVERABLE · -32022 → RETRY SUCCEEDS', '可自動恢復 · -32022 → 降版重試成功', '可自动恢复 · -32022 → 降版重试成功'),
        copy: L(
          'Even without calling server/discover first, a modern client handles UnsupportedProtocolVersionError (-32022), inspects data.supported, picks a mutually supported version, and retries statelessly.',
          '即使未事先呼叫 server/discover，新版用戶端收到 UnsupportedProtocolVersionError（-32022）後，可直接讀取 data.supported 挑出雙方共同支援的版本無狀態重試！',
          '即使未事先调用 server/discover，新版客户端收到 UnsupportedProtocolVersionError（-32022）后，可直接读取 data.supported 挑出双方共同支持的版本无状态重试！'
        ),
        steps: [
          {
            dir: L('STEP 1 · CLIENT → SERVER (REQUESTS FUTURE VERSION)', '步驟 1 · CLIENT → SERVER（帶入較新版本）', '步骤 1 · CLIENT → SERVER（带入较新版本）'),
            status: isHttp ? 'POST /mcp' : 'stdio stdin',
            code:
              (isHttp ? 'MCP-Protocol-Version: 2027-01-15\nMcp-Method: tools/list\n\n' : '') +
              '{ "jsonrpc": "2.0", "id": 1, "method": "tools/list",\n' +
              '  "params": { "_meta": {\n' +
              '    "io.modelcontextprotocol/protocolVersion": "2027-01-15",\n' +
              '    "io.modelcontextprotocol/clientCapabilities": {} } } }'
          },
          {
            dir: L('STEP 2 · SERVER → CLIENT (SUPPORTED VERSIONS LIST)', '步驟 2 · SERVER → CLIENT（回傳支援版本清單）', '步骤 2 · SERVER → CLIENT（返回支持版本列表）'),
            status: isHttp ? 'HTTP 400 · -32022' : 'JSON-RPC -32022',
            code:
              '{\n' +
              '  "jsonrpc": "2.0", "id": 1,\n' +
              '  "error": {\n' +
              '    "code": -32022,\n' +
              '    "message": "Unsupported protocol version",\n' +
              '    "data": { "supported": ["2026-07-28"], "requested": "2027-01-15" }\n' +
              '  }\n' +
              '}'
          },
          {
            dir: L('STEP 3 · CLIENT RETRIES WITH 2026-07-28 → COMPLETE', '步驟 3 · CLIENT 改以 2026-07-28 重試 → 成功', '步骤 3 · CLIENT 改以 2026-07-28 重试 → 成功'),
            status: isHttp ? 'HTTP 200 OK' : 'JSON-RPC Result',
            code:
              '{ "jsonrpc": "2.0", "id": 2,\n' +
              '  "result": {\n' +
              '    "resultType": "complete", "tools": [ ... ],\n' +
              '    "ttlMs": 300000, "cacheScope": "public"\n' +
              '  } }'
          }
        ]
      };
    }

    if (scenario === 'mrtr' && canModern) {
      return {
        ok: true,
        badge: L('WORKS · STATELESS MRTR (2 ROUND-TRIPS)', '運作正常 · 無狀態 MRTR 兩輪往返', '运行正常 · 无状态 MRTR 两轮往返'),
        copy: L(
          'Round 1 hits Server Replica A and returns InputRequiredResult + AEAD-signed requestState. After asking the user, Round 2 can land on Server Replica B with inputResponses + requestState and finish cleanly!',
          '第一輪打到副本 A，伺服器回傳 InputRequiredResult 與 AEAD 簽章的 requestState 並結束請求；用戶端問完使用者後，第二輪帶著 inputResponses + requestState 就算打到副本 B 也能完整接續執行！',
          '第一轮打到副本 A，服务器返回 InputRequiredResult 与 AEAD 签名的 requestState 并结束请求；客户端问完用户后，第二轮带着 inputResponses + requestState 就算打到副本 B 也能完整接续执行！'
        ),
        steps: [
          {
            dir: L('ROUND 1 · CLIENT → REPLICA A (INITIAL CALL)', '第 1 輪 · CLIENT → 副本 A（初始工具呼叫）', '第 1 轮 · CLIENT → 副本 A（初始工具调用）'),
            status: isHttp ? 'POST /mcp · id:1' : 'stdio · id:1',
            code:
              (isHttp ? 'MCP-Protocol-Version: 2026-07-28\nMcp-Method: tools/call\nMcp-Name: deploy_release\n\n' : '') +
              '{ "jsonrpc": "2.0", "id": 1, "method": "tools/call",\n' +
              '  "params": { "name": "deploy_release", "arguments": { "env": "prod" },\n' +
              '    "_meta": { "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n' +
              '      "io.modelcontextprotocol/clientCapabilities": { "elicitation": { "form": {} } } } } }'
          },
          {
            dir: L('ROUND 1 RESPONSE · REPLICA A → CLIENT (INPUT REQUIRED)', '第 1 輪回應 · 副本 A → CLIENT（請求補充輸入）', '第 1 轮响应 · 副本 A → CLIENT（请求补充输入）'),
            status: 'resultType: input_required',
            code:
              '{ "jsonrpc": "2.0", "id": 1,\n' +
              '  "result": {\n' +
              '    "resultType": "input_required",\n' +
              '    "inputRequests": { "prod_confirm": {\n' +
              '      "method": "elicitation/create",\n' +
              '      "params": { "mode": "form", "message": "Confirm prod deploy?" }\n' +
              '    } },\n' +
              '    "requestState": "AEAD(principal=alice,exp=+120s,digest=a91f)"\n' +
              '  } }'
          },
          {
            dir: L('ROUND 2 · CLIENT → REPLICA B (RETRY WITH RESPONSES) → COMPLETE', '第 2 輪 · CLIENT → 副本 B（附回答重試）→ 完成', '第 2 轮 · CLIENT → 副本 B（附回答重试）→ 完成'),
            status: 'resultType: complete',
            code:
              '// Client retries with id: 2 + inputResponses + requestState:\n' +
              '{ "inputResponses": { "prod_confirm": { "action": "accept", "content": { "ok": true } } },\n' +
              '  "requestState": "AEAD(principal=alice,exp=+120s,digest=a91f)" }\n' +
              '// Replica B verifies AEAD & returns:\n' +
              '{ "jsonrpc": "2.0", "id": 2, "result": { "resultType": "complete", "content": [{ "type": "text", "text": "Deployed v2.4.0" }] } }'
          }
        ]
      };
    }

    // Core 3x3 Official Compatibility Matrix (happy path)
    if (canModern) {
      return {
        ok: true,
        badge: L('WORKS · MODERN STATELESS (2026-07-28)', '完全相容 · 新版無狀態模式（2026-07-28）', '完全兼容 · 新版无状态模式（2026-07-28）'),
        copy: L(
          isHttp
            ? 'Zero handshake needed! Client sends a self-describing POST with Mcp-Method + _meta directly; server serves it statelessly and returns resultType: "complete" with ttlMs & cacheScope.'
            : 'On stdio, a dual-era or modern client may send server/discover first (or invoke an RPC directly on modern-only) and stays in modern stateless mode.',
          isHttp
            ? '零交握直接開打！用戶端直接送出帶 Mcp-Method 與 _meta 的自描述 POST，伺服器無狀態處理並回傳含 resultType: "complete"、ttlMs 與 cacheScope 的結果。'
            : '在 stdio 上，雙時代或新版用戶端先送出 server/discover 取得 DiscoverResult 後，全程維持新版無狀態模式。',
          isHttp
            ? '零握手直接开打！客户端直接送出带 Mcp-Method 与 _meta 的自描述 POST，服务器无状态处理并返回含 resultType: "complete"、ttlMs 与 cacheScope 的结果。'
            : '在 stdio 上，双时代或新版客户端先送出 server/discover 获取 DiscoverResult 后，全程维持新版无状态模式。'
        ),
        steps: [
          {
            dir: L('STEP 1 · CLIENT → SERVER', '步驟 1 · CLIENT → SERVER', '步骤 1 · CLIENT → SERVER'),
            status: isHttp ? 'POST /mcp · 0 Handshake' : 'stdio · server/discover',
            code: isHttp
              ? 'POST /mcp HTTP/1.1\nMCP-Protocol-Version: 2026-07-28\nMcp-Method: tools/list\n\n{ "jsonrpc": "2.0", "id": 1, "method": "tools/list",\n  "params": { "_meta": {\n    "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n    "io.modelcontextprotocol/clientCapabilities": {} } } }'
              : '{ "jsonrpc": "2.0", "id": "disc-1", "method": "server/discover",\n  "params": { "_meta": {\n    "io.modelcontextprotocol/protocolVersion": "2026-07-28",\n    "io.modelcontextprotocol/clientCapabilities": {} } } }'
          },
          {
            dir: L('STEP 2 · SERVER → CLIENT', '步驟 2 · SERVER → CLIENT', '步骤 2 · SERVER → CLIENT'),
            status: isHttp ? 'HTTP 200 · complete' : 'DiscoverResult · complete',
            code: isHttp
              ? '{\n  "jsonrpc": "2.0", "id": 1,\n  "result": {\n    "resultType": "complete",\n    "tools": [{ "name": "get_weather", ... }],\n    "ttlMs": 300000, "cacheScope": "public",\n    "_meta": { "io.modelcontextprotocol/serverInfo": { "name": "WeatherMCP", "version": "2.0" } }\n  }\n}'
              : '{\n  "jsonrpc": "2.0", "id": "disc-1",\n  "result": {\n    "resultType": "complete",\n    "supportedVersions": ["2026-07-28"],\n    "capabilities": { "tools": {} },\n    "ttlMs": 3600000, "cacheScope": "public"\n  }\n}'
          }
        ]
      };
    }

    if (clientEra === 'dual' && serverEra === 'legacy') {
      return {
        ok: true,
        badge: L('WORKS · AUTOMATIC FALLBACK TO LEGACY (2025-11-25)', '相容運作 · 自動降級至舊版交握（2025-11-25）', '兼容运行 · 自动降级至旧版握手（2025-11-25）'),
        copy: L(
          isHttp
            ? 'Client tries a modern POST first; legacy server returns 4xx without a recognized modern error body. Client caches "legacy" for this origin and falls back cleanly to initialize + Mcp-Session-Id.'
            : 'Client probes stdio with server/discover; legacy server returns a non-modern error (e.g. -32601 or "not initialized"). Client falls back cleanly to the initialize handshake.',
          isHttp
            ? '用戶端先嘗試新版 POST，舊伺服器回傳不帶新版錯誤結構的 4xx。用戶端記住此 Origin 為舊時代，隨即平滑退回 initialize + Mcp-Session-Id 流程！'
            : '用戶端在 stdio 先送出 server/discover 探針，舊伺服器回傳非新版錯誤（如 -32601 或未初始化）。用戶端隨即自動退回 initialize 交握！',
          isHttp
            ? '客户端先尝试新版 POST，旧服务器返回不带新版错误结构的 4xx。客户端记住此 Origin 为旧时代，随即平滑退回 initialize + Mcp-Session-Id 流程！'
            : '客户端在 stdio 先送出 server/discover 探针，旧服务器返回非新版错误（如 -32601 或未初始化）。客户端随即自动退回 initialize 握手！'
        ),
        steps: [
          {
            dir: L('STEP 1 · MODERN PROBE → NON-MODERN ERROR', '步驟 1 · 新版探測 → 舊伺服器拒絕', '步骤 1 · 新版探测 → 旧服务器拒绝'),
            status: isHttp ? 'HTTP 400 (no -32022)' : 'stdio err (-32601)',
            code: isHttp
              ? 'Client -> POST /mcp (MCP-Protocol-Version: 2026-07-28, Mcp-Method: tools/list)\n' +
                'Legacy Server -> HTTP 400 Bad Request: "Missing Mcp-Session-Id"'
              : 'Client -> { "id": 1, "method": "server/discover", ... }\n' +
                'Legacy Server -> { "id": 1, "error": { "code": -32601, "message": "Method not found" } }'
          },
          {
            dir: L('STEP 2 · FALLBACK TO LEGACY HANDSHAKE', '步驟 2 · 自動退回舊版 initialize 交握', '步骤 2 · 自动退回旧版 initialize 握手'),
            status: '2025-11-25 Active',
            code:
              'Client -> { "id": 2, "method": "initialize", "params": { "protocolVersion": "2025-11-25", ... } }\n' +
              'Legacy Server -> 200 OK (Mcp-Session-Id: sess_legacy_1)\n' +
              'Client -> notifications/initialized (cached era = legacy)'
          }
        ]
      };
    }

    if (clientEra === 'legacy' && (serverEra === 'dual' || serverEra === 'legacy')) {
      return {
        ok: true,
        badge: L('WORKS · LEGACY SESSION MODE (2025-11-25)', '運作正常 · 舊版有狀態模式（2025-11-25）', '运行正常 · 旧版有状态模式（2025-11-25）'),
        copy: L(
          serverEra === 'dual'
            ? 'A dual-era server detects the opening initialize request and serves this client under legacy 2025-11-25 session semantics, while concurrently serving modern clients statelessly on the exact same endpoint.'
            : 'Both peers speak the legacy 2025-11-25 handshake-based protocol.',
          serverEra === 'dual'
            ? '雙時代伺服器偵測到開局的 initialize 請求後，自動以舊版 2025-11-25 Session 語義服務此用戶端；同一端點同時仍可無狀態服務新版用戶端！'
            : '雙方皆採舊版 2025-11-25 交握式有狀態協議運作。',
          serverEra === 'dual'
            ? '双时代服务器检测到开局的 initialize 请求后，自动以旧版 2025-11-25 Session 语义服务此客户端；同一端点同时仍可无状态服务新版客户端！'
            : '双方均采用旧版 2025-11-25 握手式有状态协议运行。'
        ),
        steps: [
          {
            dir: L('STEP 1 · LEGACY CLIENT → SERVER', '步驟 1 · 舊版 CLIENT → SERVER', '步骤 1 · 旧版 CLIENT → SERVER'),
            status: 'initialize',
            code:
              '{ "jsonrpc": "2.0", "id": 1, "method": "initialize",\n' +
              '  "params": { "protocolVersion": "2025-11-25", "capabilities": {}, "clientInfo": { "name": "OldClient", "version": "1.0" } } }'
          },
          {
            dir: L('STEP 2 · SERVER ACCEPTS LEGACY ERA', '步驟 2 · SERVER 進入舊版相容模式', '步骤 2 · SERVER 进入旧版兼容模式'),
            status: isHttp ? 'Mcp-Session-Id issued' : 'stdio session bound',
            code:
              '{ "jsonrpc": "2.0", "id": 1, "result": { "protocolVersion": "2025-11-25", "capabilities": { "tools": {} } } }\n' +
              '// Client follows up with notifications/initialized'
          }
        ]
      };
    }

    if (clientEra === 'modern' && serverEra === 'legacy') {
      return {
        ok: false,
        badge: L('FAILS · MODERN-ONLY CLIENT vs LEGACY SERVER', '連線失敗 · 純新版用戶端無法連舊伺服器', '连接失败 · 纯新版客户端无法连旧服务器'),
        copy: L(
          'A modern-only client does not implement the legacy initialize handshake. On stdio it SHOULD probe with server/discover first to fail deterministically and surface a clear upgrade message.',
          '純新版用戶端未實作舊版 initialize 交握。在 stdio 上應先送 server/discover 以確保可預期失敗，並向使用者顯示清楚的升級提示。',
          '纯新版客户端未实现旧版 initialize 握手。在 stdio 上应先送 server/discover 以确保可预期失败，并向用户显示清晰的升级提示。'
        ),
        steps: [
          {
            dir: L('STEP 1 · MODERN CLIENT PROBES LEGACY SERVER', '步驟 1 · 新版用戶端探測舊伺服器', '步骤 1 · 新版客户端探测旧服务器'),
            status: isHttp ? 'POST /mcp' : 'stdio · server/discover',
            code: isHttp
              ? 'POST /mcp HTTP/1.1\nMCP-Protocol-Version: 2026-07-28\nMcp-Method: tools/list'
              : '{ "jsonrpc": "2.0", "id": 1, "method": "server/discover", "params": { "_meta": { ... } } }'
          },
          {
            dir: L('STEP 2 · LEGACY SERVER REJECTS — NO FALLBACK', '步驟 2 · 舊伺服器拒絕（無降級路徑）', '步骤 2 · 旧服务器拒绝（无降级路径）'),
            status: isHttp ? 'HTTP 400 · Incompatible' : 'Error · Incompatible',
            code:
              '// Legacy server requires initialize handshake first.\n' +
              '// Modern-only client aborts with actionable diagnostic.'
          }
        ]
      };
    }

    // Legacy client vs Modern-only server
    return {
      ok: false,
      badge: L('FAILS · LEGACY CLIENT vs MODERN-ONLY SERVER', '連線失敗 · 舊版用戶端無法連純新版伺服器', '连接失败 · 旧版客户端无法连纯新版服务器'),
      copy: L(
        'Legacy clients have no fall-forward mechanism. A modern-only server rejects initialize (missing required _meta & headers) and SHOULD name its supported versions (2026-07-28) in the error message for diagnostics.',
        '舊版用戶端沒有「自動升版」機制。純新版伺服器會因缺少新版標頭與 _meta 而拒絕 initialize（HTTP 400），且應在錯誤訊息中標明支援版本 2026-07-28 方便除錯。',
        '旧版客户端没有「自动升版」机制。纯新版服务器会因缺少新版请求头与 _meta 而拒绝 initialize（HTTP 400），且应在错误信息中标明支持版本 2026-07-28 方便调试。'
      ),
      steps: [
        {
          dir: L('STEP 1 · LEGACY CLIENT SENDS initialize', '步驟 1 · 舊版用戶端送出 initialize', '步骤 1 · 旧版客户端送出 initialize'),
          status: isHttp ? 'POST /mcp (no Mcp-Method)' : 'stdio · initialize',
          code:
            '{ "jsonrpc": "2.0", "id": 1, "method": "initialize",\n' +
            '  "params": { "protocolVersion": "2025-11-25", "capabilities": {} } }'
        },
        {
          dir: L('STEP 2 · MODERN-ONLY SERVER REJECTS WITH DIAGNOSTIC', '步驟 2 · 純新版伺服器拒絕並提示版本', '步骤 2 · 纯新版服务器拒绝并提示版本'),
          status: isHttp ? 'HTTP 400 Bad Request' : 'JSON-RPC Error',
          code:
            '{\n' +
            '  "jsonrpc": "2.0", "id": 1,\n' +
            '  "error": {\n' +
            '    "code": -32601,\n' +
            '    "message": "initialize is not supported; supported versions: 2026-07-28"\n' +
            '  }\n' +
            '}'
        }
      ]
    };
  }

  function initNegotiatorLab(root) {
    var lang = getLang(root);
    var selClient = root.querySelector('[data-m728-sel="client"]');
    var selServer = root.querySelector('[data-m728-sel="server"]');
    var selTransport = root.querySelector('[data-m728-sel="transport"]');
    var scenBtns = root.querySelectorAll('[data-m728-scenario]');
    var elVerdict = root.querySelector('[data-m728-verdict]');
    var elBadge = root.querySelector('[data-m728-verdict-badge]');
    var elCopy = root.querySelector('[data-m728-verdict-copy]');
    var elTrace = root.querySelector('[data-m728-trace]');

    if (!selClient || !selServer || !selTransport || !elTrace) return;

    var activeScenario = 'happy';

    function render() {
      var res = buildSimulation(
        selClient.value,
        selServer.value,
        selTransport.value,
        activeScenario,
        lang
      );
      if (elVerdict) {
        elVerdict.className = 'm728-verdict' + (res.ok ? '' : ' is-fail');
      }
      if (elBadge) elBadge.textContent = res.badge;
      if (elCopy) elCopy.textContent = res.copy;

      elTrace.innerHTML = '';
      res.steps.forEach(function (st) {
        var box = document.createElement('div');
        box.className = 'm728-trace-step';

        var head = document.createElement('div');
        head.className = 'm728-trace-head';

        var dir = document.createElement('span');
        dir.className = 'm728-trace-dir';
        dir.textContent = st.dir;

        var status = document.createElement('span');
        status.className = 'm728-trace-status';
        status.textContent = st.status;

        head.appendChild(dir);
        head.appendChild(status);

        var pre = document.createElement('pre');
        pre.className = 'm728-trace-code';
        pre.textContent = st.code;

        box.appendChild(head);
        box.appendChild(pre);
        elTrace.appendChild(box);
      });
    }

    [selClient, selServer, selTransport].forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (activeScenario !== 'happy' && (selClient.value === 'legacy' || selServer.value === 'legacy')) {
          activeScenario = 'happy';
          scenBtns.forEach(function (b) {
            b.setAttribute('aria-pressed', b.getAttribute('data-m728-scenario') === 'happy' ? 'true' : 'false');
          });
        }
        render();
      });
    });

    scenBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeScenario = btn.getAttribute('data-m728-scenario') || 'happy';
        if (activeScenario !== 'happy') {
          if (selClient.value === 'legacy') selClient.value = 'modern';
          if (selServer.value === 'legacy') selServer.value = 'modern';
          if (activeScenario === 'header-mismatch') selTransport.value = 'http';
        }
        scenBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        render();
      });
    });

    render();
  }

  function boot() {
    document.querySelectorAll('[data-m728-changelog]').forEach(initChangelogLab);
    document.querySelectorAll('[data-m728-negotiator]').forEach(initNegotiatorLab);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
