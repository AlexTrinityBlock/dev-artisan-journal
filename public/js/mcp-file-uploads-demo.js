(() => {
  'use strict';

  const MiB = 1048576;
  const KiB = 1024;

  /* Exact presets grounded in the official MCP blog & io.modelcontextprotocol/files draft spec */
  const PRESETS = {
    empty: { bytes: 0, name: 'marker.txt', mime: 'text/plain' },
    receipt: { bytes: 49152, name: 'invoice.json', mime: 'application/json' },
    csv200k: { bytes: 204800, name: 'sample-orders.csv', mime: 'text/csv' },
    pdf40m: { bytes: 41204133, name: 'Q3 report.pdf', mime: 'application/pdf' },
    csv200m: { bytes: 209715200, name: 'q3-orders.csv', mime: 'text/csv' },
  };

  /* Non-linear slider steps in bytes for smooth exploration from 0 B to 250 MiB */
  const SIZE_STEPS = [
    0,
    49152,      // 48 KiB
    204800,     // 200 KiB (spec inline example)
    1048576,    // 1 MiB (spec default maxInlineBytes)
    5242880,    // 5 MiB
    41204133,   // 39.3 MiB (blog save_to_folder PDF)
    104857600,  // 100 MiB
    157286400,  // 150 MiB (blog x-mcp-file maxSize)
    209715200,  // 200 MiB (blog export_orders CSV / spec reject example)
    262144000,  // 250 MiB
  ];

  const I18N = {
    en: {
      routes: {
        empty: {
          title: 'EMPTY FILE',
          note: 'size: 0 → omit data, no upload target issued',
          verdict: 'Zero-byte edge case: per spec, clients MUST omit `data` for `size: 0` and servers MUST NOT issue an upload target. The tool receives an empty file immediately in 1 round-trip.',
        },
        inline: {
          title: 'INLINE BASE64',
          note: '≤ maxInlineBytes · 1 JSON-RPC round-trip',
          verdict: 'Fits inside the server\'s `maxInlineBytes` budget: the client encodes bytes as RFC 4648 Base64 inside `FileInput.data` (still hidden from the LLM) and completes in a single `tools/call` — trading +33.3% wire overhead for zero extra HTTP round-trips.',
        },
        oob: {
          title: 'OUT-OF-BAND',
          note: 'upload_required + direct HTTPS PUT/POST',
          verdict: 'Exceeds `maxInlineBytes` (or server is OOB-only): the client sends only ~220 B of metadata first so the server can check folder permissions & quota before 1 byte moves, then uploads raw binary directly to Storage and retries with `requestState`.',
        },
        rejected: {
          title: 'REJECTED (> maxSize)',
          note: 'isError: true before uploading any bytes',
          verdict: 'Exceeds `x-mcp-file.maxSize`: the host or server rejects the call immediately on metadata alone (`isError: true`), saving the entire upload bandwidth and zeroing out server memory waste.',
        },
      },
      barLabels: {
        oobJson: 'MCP OOB Control JSON-RPC',
        rawHttp: 'MCP OOB Direct HTTPS Binary',
        inlineB64: 'Inline JSON-RPC Base64 (+33%)',
      },
      notes: {
        wireOob: (metaB) => `Raw binary over HTTPS · only ${metaB} B in JSON-RPC`,
        wireInline: (pct) => `+${pct}% Base64 inflation inside JSON-RPC`,
        wireEmpty: '0 payload bytes · metadata only',
        wireReject: '0 bytes uploaded · fail-fast on metadata',
        ctxOk: '0 LLM tokens (bytes & URLs stay in Host)',
        ctxNaive: (tok, mult) => `Naive Base64 in LLM ≈ ${tok} tokens (${mult}× 200K ctx)`,
        memOob: '0 MB buffered in stateless MCP server',
        memInline: (mb) => `~${mb} peak JSON parse RAM in MCP server`,
        memZero: '0 MB server buffer needed',
      },
      pills: {
        ctxZero: 'LLM Context: 0 File Tokens',
        failFastYes: 'Pre-Flight Permission Check: YES',
        failFastInline: 'Pre-Flight Check: Single-Shot',
        statelessYes: 'Stateless MRTR Compatible',
        b64Zero: 'Base64 Bloat: 0%',
        b64Yes: 'Base64 Bloat: +33.3%',
        oobOnly: 'Server Mode: OOB Only',
      },
      lanes: ['Model (LLM)', 'Host & Client', 'MCP Server', 'Storage / Target'],
      planeLabels: {
        control: 'CONTROL PLANE · JSON-RPC',
        data: 'DATA PLANE · DIRECT HTTPS',
        gate: 'HOST TRUST BOUNDARY',
      },
      stepPrefix: 'Step',
      prevBtn: '← Prev',
      nextBtn: 'Next →',
    },
    'zh-hant': {
      routes: {
        empty: {
          title: '空檔案（免目標）',
          note: 'size: 0 → 省略 data，不核發上傳目標',
          verdict: '零位元組邊界情境：依草案規範，當 `size` 為 0 時客戶端必須省略 `data`，伺服器也不得核發上傳目標；單一輪次即直接當作空檔案處理。',
        },
        inline: {
          title: '內嵌 Base64',
          note: '≤ maxInlineBytes · 單次 JSON-RPC 完成',
          verdict: '檔案小於伺服器宣告的 `maxInlineBytes` 上限：客戶端將檔案編碼為 RFC 4648 Base64 塞進 `FileInput.data`（仍不進模型上下文），以 +33.3% 傳輸膨脹換取少跑一次 HTTP 往返。',
        },
        oob: {
          title: '頻外直傳 (OOB)',
          note: 'upload_required + 直連 HTTPS PUT/POST',
          verdict: '超過 `maxInlineBytes`（或伺服器僅開頻外）：客戶端先送約 220 B 的純中繼資料，讓伺服器預檢權限與配額；通過後直接透過 HTTPS 將原始二進位寫入物件儲存，再帶回 `requestState` 重試完成工具。',
        },
        rejected: {
          title: '預檢拒絕 (> maxSize)',
          note: '零位元組上傳 · 直接回傳 isError: true',
          verdict: '超過 `x-mcp-file.maxSize` 單檔上限：Host 或伺服器在只看到中繼資料時就立刻擋下（`isError: true`），完全省下無謂的頻寬上傳與伺服器記憶體消耗。',
        },
      },
      barLabels: {
        oobJson: 'MCP 頻外控制面 (JSON-RPC)',
        rawHttp: 'MCP 頻外資料面 (HTTPS 原檔)',
        inlineB64: 'JSON-RPC 內嵌 Base64 (+33%)',
      },
      notes: {
        wireOob: (metaB) => `HTTPS 傳原檔 · JSON-RPC 僅 ${metaB} B`,
        wireInline: (pct) => `JSON-RPC 內嵌造成 +${pct}% Base64 膨脹`,
        wireEmpty: '0 位元組酬載 · 僅送中繼資料',
        wireReject: '0 位元組上傳 · 中繼資料即快速失敗',
        ctxOk: '0 個 LLM Token（檔案與網址均由 Host 隔離）',
        ctxNaive: (tok, mult) => `若硬塞進 LLM ≈ ${tok} tokens（爆 200K 視窗 ${mult}×）`,
        memOob: '無狀態 MCP 伺服器記憶體佔用 0 MB',
        memInline: (mb) => `MCP 伺服器解析 JSON 峰值約需 ${mb} RAM`,
        memZero: '伺服器不需緩衝檔案',
      },
      pills: {
        ctxZero: 'LLM 上下文：0 檔案 Token',
        failFastYes: '上傳前權限/配額預檢：有',
        failFastInline: '預檢模式：單次直達',
        statelessYes: '相容無狀態 MRTR 架構',
        b64Zero: 'Base64 膨脹：0%',
        b64Yes: 'Base64 膨脹：+33.3%',
        oobOnly: '伺服器模式：僅限頻外',
      },
      lanes: ['模型 (LLM)', 'Host 與客戶端', 'MCP 伺服器', '儲存服務 / Target'],
      planeLabels: {
        control: '控制面 · JSON-RPC',
        data: '資料面 · 直連 HTTPS',
        gate: 'Host 信任邊界',
      },
      stepPrefix: '步驟',
      prevBtn: '← 上一步',
      nextBtn: '下一步 →',
    },
    'zh-hans': {
      routes: {
        empty: {
          title: '空文件（免目标）',
          note: 'size: 0 → 省略 data，不签发上传目标',
          verdict: '零字节边界场景：按草案规范，当 `size` 为 0 时客户端必须省略 `data`，服务器也不得签发上传目标；单次往返直接作为空文件处理。',
        },
        inline: {
          title: '内嵌 Base64',
          note: '≤ maxInlineBytes · 单次 JSON-RPC 完成',
          verdict: '文件小于服务器声明的 `maxInlineBytes` 上限：客户端将字节编码为 RFC 4648 Base64 放入 `FileInput.data`（仍不进入模型上下文），以 +33.3% 体积膨胀换取减少一次 HTTP 往返。',
        },
        oob: {
          title: '带外直传 (OOB)',
          note: 'upload_required + 直连 HTTPS PUT/POST',
          verdict: '超过 `maxInlineBytes`（或服务器仅开带外）：客户端先发送约 220 B 的纯元数据，让服务器预检权限与配额；通过后直接通过 HTTPS 将原始二进制写入对象存储，再带回 `requestState` 重试完成工具。',
        },
        rejected: {
          title: '预检拒绝 (> maxSize)',
          note: '零字节上传 · 直接返回 isError: true',
          verdict: '超过 `x-mcp-file.maxSize` 单文件上限：Host 或服务器仅凭元数据即可立即拒绝（`isError: true`），彻底省下无效上传带宽与服务器内存消耗。',
        },
      },
      barLabels: {
        oobJson: 'MCP 带外控制面 (JSON-RPC)',
        rawHttp: 'MCP 带外数据面 (HTTPS 原文件)',
        inlineB64: 'JSON-RPC 内嵌 Base64 (+33%)',
      },
      notes: {
        wireOob: (metaB) => `HTTPS 传原文件 · JSON-RPC 仅 ${metaB} B`,
        wireInline: (pct) => `JSON-RPC 内嵌导致 +${pct}% Base64 膨胀`,
        wireEmpty: '0 字节载荷 · 仅发元数据',
        wireReject: '0 字节上传 · 元数据阶段快速失败',
        ctxOk: '0 个 LLM Token（文件与网址均由 Host 隔离）',
        ctxNaive: (tok, mult) => `若硬塞给 LLM ≈ ${tok} tokens（超 200K 窗口 ${mult}×）`,
        memOob: '无状态 MCP 服务器内存占用 0 MB',
        memInline: (mb) => `MCP 服务器解析 JSON 峰值约需 ${mb} RAM`,
        memZero: '服务器无需缓冲文件',
      },
      pills: {
        ctxZero: 'LLM 上下文：0 文件 Token',
        failFastYes: '上传前权限/配额预检：有',
        failFastInline: '预检模式：单次直达',
        statelessYes: '兼容无状态 MRTR 架构',
        b64Zero: 'Base64 膨胀：0%',
        b64Yes: 'Base64 膨胀：+33.3%',
        oobOnly: '服务器模式：仅限带外',
      },
      lanes: ['模型 (LLM)', 'Host 与客户端', 'MCP 服务器', '存储服务 / Target'],
      planeLabels: {
        control: '控制面 · JSON-RPC',
        data: '数据面 · 直连 HTTPS',
        gate: 'Host 信任边界',
      },
      stepPrefix: '步骤',
      prevBtn: '← 上一步',
      nextBtn: '下一步 →',
    },
  };

  /* Lab 02: Three authentic protocol sequence walkthroughs */
  const FLOWS = {
    upload: {
      steps: [
        {
          src: 0,
          dst: 1,
          plane: 'gate',
          arrow: 'Model → Host & Client',
          en: {
            label: '1. Handle Call',
            desc: 'The model never sees `x-mcp-file` raw bytes. It calls `save_to_folder` using a host-provided file handle; the Host prompts the user (or checks operator policy) to approve sending `Q3 report.pdf` to this server.',
            guard: 'Trust rule: Hosts SHOULD hide `x-mcp-file` from token-emitting models and MUST bind files only after user approval or agent policy.',
          },
          'zh-hant': {
            label: '1. 模型呼叫＋核准',
            desc: '模型完全看不到 `x-mcp-file` 原始位元組，只傳遞 Host 給的檔案代號；Host 在發送前必須先取得使用者同意（無人值守則依策略判定）。',
            guard: '信任原則：Host 應對模型隱藏 `x-mcp-file` 結構，並僅在使用者點選或政策許可時綁定檔案。',
          },
          'zh-hans': {
            label: '1. 模型调用＋审批',
            desc: '模型完全看不到 `x-mcp-file` 原始字节，只传递 Host 提供的文件句柄；Host 在发送前必须先获得用户批准（无人值守则按策略判定）。',
            guard: '信任原则：Host 应对模型隐藏 `x-mcp-file` 结构，并仅在用户选择或策略许可时绑定文件。',
          },
          code: `// Host resolves handle -> FileInput metadata ONLY (no bytes)\n// User approves sending "Q3 report.pdf" (41,204,133 B) to save_to_folder`,
        },
        {
          src: 1,
          dst: 2,
          plane: 'control',
          arrow: 'Host & Client → MCP Server',
          en: {
            label: '2. Metadata Call',
            desc: 'The client sends `tools/call` with `id`, `name`, `mimeType`, and `size` — intentionally omitting `data`. Only ~220 bytes cross JSON-RPC so the server can validate permissions, quota, `accept`, and `maxSize` first.',
            guard: 'Capability check: Request `_meta` declares `io.modelcontextprotocol/files: { "upload": {} }`.',
          },
          'zh-hant': {
            label: '2. 先送中繼資料',
            desc: '客戶端發出 `tools/call`，只帶 `id`、`name`、`mimeType` 與 `size`，刻意省略 `data`。控制面僅送 ~220 B，讓伺服器先檢查權限、配額與格式。',
            guard: '能力宣告：請求 `_meta` 必須附上 `io.modelcontextprotocol/files: { "upload": {} }`。',
          },
          'zh-hans': {
            label: '2. 先发元数据',
            desc: '客户端发出 `tools/call`，只携带 `id`、`name`、`mimeType` 与 `size`，刻意省略 `data`。控制面仅发 ~220 B，供服务器先校验权限、配额与格式。',
            guard: '能力声明：请求 `_meta` 必须附带 `io.modelcontextprotocol/files: { "upload": {} }`。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 1, "method": "tools/call",\n  "params": {\n    "name": "save_to_folder",\n    "arguments": {\n      "folderId": "fld_8c1a",\n      "file": {\n        "id": "file-1", "name": "Q3 report.pdf",\n        "mimeType": "application/pdf", "size": 41204133\n      }\n    }\n  }\n}`,
        },
        {
          src: 2,
          dst: 1,
          plane: 'control',
          arrow: 'MCP Server → Host & Client',
          en: {
            label: '3. upload_required',
            desc: 'Checks pass! The stateless server replies with `resultType: "upload_required"`, issuing a short-lived pre-signed URL (`credentials: "omit"`) and a tamper-proof `requestState` binding tool, arguments, target, and principal.',
            guard: 'Zero session state: Any server instance can later verify `requestState` and finish the job.',
          },
          'zh-hant': {
            label: '3. 回傳上傳票券',
            desc: '預檢通過！無狀態伺服器回傳 `resultType: "upload_required"`，給出一張短效預簽網址（`credentials: "omit"`）以及防竄改的 `requestState` 憑證。',
            guard: '無狀態核心：`requestState` 綁定工具名、參數、目標與身分，後續可由任意伺服器節點接手。',
          },
          'zh-hans': {
            label: '3. 返回上传票据',
            desc: '预检通过！无状态服务器返回 `resultType: "upload_required"`，签发短效预签名 URL（`credentials: "omit"`）及防篡改的 `requestState` 状态令牌。',
            guard: '无状态核心：`requestState` 绑定工具名、参数、目标与主体身份，后续任意节点均可接手。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 1,\n  "result": {\n    "resultType": "upload_required",\n    "uploads": [{\n      "fileId": "file-1",\n      "url": "https://upload.example.com/u/01JD3V7K2M?sig=...",\n      "headers": { "Content-Type": "application/pdf" },\n      "credentials": "omit",\n      "expiresAt": "2026-11-04T18:30:00Z"\n    }],\n    "requestState": "eyJhbGciOiJFUzI1NiJ9..."\n  }\n}`,
        },
        {
          src: 1,
          dst: 3,
          plane: 'data',
          arrow: 'Host & Client → Storage (Direct HTTPS)',
          en: {
            label: '4. Direct HTTPS PUT',
            desc: 'The client validates the target (HTTPS only, public IP, no redirects, no injected `Authorization` header) and streams the raw 41.2 MB PDF straight to Storage via `PUT` (or `POST` `multipart/form-data`) into a staging prefix.',
            guard: 'Credential isolation: Because `credentials: "omit"`, the client strips its MCP Bearer token & cookies completely.',
          },
          'zh-hant': {
            label: '4. 直連 HTTPS 上傳',
            desc: '客戶端先做目標安檢（限 HTTPS、擋內網 IP、禁 3xx 轉址、禁夾帶 `Authorization`），再把 41.2 MB 原始 PDF 直接 `PUT`（或 `POST` 表單）傳到儲存服務的暫存區。',
            guard: '憑證隔離：因 `credentials: "omit"`，客戶端絕不把 MCP 存取權杖或 Cookie 傳給第三方儲存。',
          },
          'zh-hans': {
            label: '4. 直连 HTTPS 上传',
            desc: '客户端先完成目标安检（限 HTTPS、禁内网 IP、禁 3xx 重定向、禁夹带 `Authorization`），再将 41.2 MB 原始 PDF 直接 `PUT`（或 `POST` 表单）写入存储暂存区。',
            guard: '凭证隔离：因 `credentials: "omit"`，客户端绝不把 MCP 访问令牌或 Cookie 发往第三方存储。',
          },
          code: `PUT /u/01JD3V7K2M?sig=... HTTP/1.1\nHost: upload.example.com\nContent-Type: application/pdf\nContent-Length: 41204133\n\n<41,204,133 raw binary bytes — 0% Base64 overhead>\n\n← HTTP/1.1 200 OK`,
        },
        {
          src: 1,
          dst: 2,
          plane: 'control',
          arrow: 'Host & Client → MCP Server (MRTR Retry)',
          en: {
            label: '5. MRTR Retry & Verify',
            desc: 'After receiving HTTP 2xx, the client retries `tools/call` (new JSON-RPC `id: 2`) with the exact same arguments and unchanged `requestState`. The server runs its mandatory 5-step verification and confirms bytes with Storage before executing.',
            guard: 'Server rule: A retry is NOT proof bytes arrived — server MUST verify with Storage, re-check size/type/digest, and consume `requestState` atomically if non-idempotent.',
          },
          'zh-hant': {
            label: '5. MRTR 重試與五步驗證',
            desc: '收到 HTTP 2xx 後，客戶端用新 `id: 2` 重送相同參數並原封不動帶回 `requestState`。伺服器執行強制五步驗證，向儲存服務確認位元組無誤後才正式執行工具。',
            guard: '伺服器鐵則：重試本身不等於上傳成功——必須向儲存服務 `HEAD`/驗大小與雜湊，對不可重複執行工具則原子核銷 `requestState`。',
          },
          'zh-hans': {
            label: '5. MRTR 重试与五步校验',
            desc: '收到 HTTP 2xx 后，客户端用新 `id: 2` 重发相同参数并原样带回 `requestState`。服务器执行强制五步校验，向存储确认字节无误后才正式执行工具。',
            guard: '服务器铁律：重试本身不等于上传成功——必须向存储 `HEAD`/核验大小与哈希，对非幂等工具原子消费 `requestState`。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 2, "method": "tools/call",\n  "params": {\n    "name": "save_to_folder",\n    "arguments": {\n      "folderId": "fld_8c1a",\n      "file": { "id": "file-1", "name": "Q3 report.pdf", "mimeType": "application/pdf", "size": 41204133 }\n    },\n    "requestState": "eyJhbGciOiJFUzI1NiJ9..."\n  }\n}`,
        },
        {
          src: 2,
          dst: 0,
          plane: 'gate',
          arrow: 'MCP Server → Host → Model',
          en: {
            label: '6. Clean Result',
            desc: 'The server finalizes the staged PDF into `fld_8c1a` and returns a normal `CallToolResult`. The Host forwards only the clean text summary to the Model — neither the 41.2 MB bytes nor the pre-signed URL ever touched LLM context.',
            guard: 'Result hygiene: Total LLM context cost for moving a 41.2 MB PDF = ~18 tokens of confirmation text.',
          },
          'zh-hant': {
            label: '6. 乾淨結果回模型',
            desc: '伺服器將暫存檔正式提交至 `fld_8c1a` 並回傳標準 `CallToolResult`。Host 只把文字結果轉給模型——41.2 MB 檔案與預簽網址從頭到尾都沒進過 LLM 上下文。',
            guard: '上下文純淨：搬運 41.2 MB 檔案，模型實際只消耗約 18 個確認文字 Token。',
          },
          'zh-hans': {
            label: '6. 干净结果回模型',
            desc: '服务器将暂存文件正式提交到 `fld_8c1a` 并返回标准 `CallToolResult`。Host 只把文字结果转给模型——41.2 MB 文件与预签名 URL 全程未进入 LLM 上下文。',
            guard: '上下文纯净：搬运 41.2 MB 文件，模型实际仅消耗约 18 个确认文本 Token。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 2,\n  "result": {\n    "resultType": "complete",\n    "content": [{ "type": "text", "text": "Saved Q3 report.pdf (41.2 MB) to folder fld_8c1a." }]\n  }\n}`,
        },
      ],
    },
    reject: {
      steps: [
        {
          src: 1,
          dst: 2,
          plane: 'control',
          arrow: 'Host & Client → MCP Server',
          en: {
            label: '1. Metadata Pre-Flight',
            desc: 'The user asks to save a 41.2 MB PDF to a read-only folder (or a 200 MiB file exceeding `maxSize: 150 MiB`). The client sends ONLY metadata — zero bytes uploaded yet.',
            guard: 'Zero wasted upload: Unlike naive Base64 or direct-to-server streaming, the heavy payload has not left the user\'s machine.',
          },
          'zh-hant': {
            label: '1. 僅送中繼資料預檢',
            desc: '使用者想將 41.2 MB PDF 存進唯讀資料夾（或檔案超過 `maxSize: 150 MiB`）。客戶端只先送出 ~220 B 的中繼資料，完全還沒開始上傳檔案。',
            guard: '零浪費頻寬：不像 Base64 內嵌或直接串流到伺服器，龐大位元組根本還沒離開使用者裝置。',
          },
          'zh-hans': {
            label: '1. 仅发元数据预检',
            desc: '用户想把 41.2 MB PDF 存进只读目录（或文件超过 `maxSize: 150 MiB`）。客户端只先发出 ~220 B 的元数据，尚未上传任何字节。',
            guard: '零浪费带宽：不同于 Base64 内嵌或直接流式传给服务器，庞大字节根本还没离开用户设备。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 1, "method": "tools/call",\n  "params": {\n    "name": "save_to_folder",\n    "arguments": {\n      "folderId": "fld_readonly",\n      "file": { "id": "file-1", "name": "Q3 report.pdf", "mimeType": "application/pdf", "size": 41204133 }\n    }\n  }\n}`,
        },
        {
          src: 2,
          dst: 1,
          plane: 'control',
          arrow: 'MCP Server → Host & Client',
          en: {
            label: '2. Instant isError',
            desc: 'The server checks destination ACLs, storage quota, `accept`, and `maxSize` using metadata alone and immediately returns `CallToolResult` with `isError: true`. No pre-signed URL is minted; no staging slot is allocated.',
            guard: 'Spec mandate: Servers SHOULD run every check that does not require bytes before issuing any upload target.',
          },
          'zh-hant': {
            label: '2. 立即回傳 isError',
            desc: '伺服器憑中繼資料檢查目錄 ACL、配額、`accept` 與 `maxSize`，立刻回傳 `isError: true`。完全不核發預簽網址、不佔暫存空間。',
            guard: '規範建議：凡是不需要檔案內容就能完成的檢查，伺服器都應在核發目標前先行擋下。',
          },
          'zh-hans': {
            label: '2. 立即返回 isError',
            desc: '服务器凭元数据校验目录 ACL、配额、`accept` 与 `maxSize`，立即返回 `isError: true`。既不签发预签名 URL，也不占用暂存空间。',
            guard: '规范建议：凡是不需要文件内容即可完成的校验，服务器都应在签发目标前先行拦截。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 1,\n  "result": {\n    "resultType": "complete",\n    "isError": true,\n    "content": [{ "type": "text", "text": "Permission denied: folder fld_readonly is read-only." }]\n  }\n}`,
        },
        {
          src: 1,
          dst: 0,
          plane: 'gate',
          arrow: 'Host & Client → Model',
          en: {
            label: '3. Model Recovers Fast',
            desc: 'In milliseconds (with 41.2 MB of bandwidth saved), the model learns the folder is read-only and can ask the user to choose another destination folder.',
            guard: 'Outcome: 0 bytes transferred · 1 round-trip · instant UX feedback.',
          },
          'zh-hant': {
            label: '3. 模型毫秒級修正',
            desc: '幾毫秒內（省下整整 41.2 MB 上傳頻寬），模型就得知該資料夾唯讀，能立刻請使用者改選其他目的地。',
            guard: '結果：傳輸 0 位元組 · 僅 1 次往返 · 即時回饋體驗。',
          },
          'zh-hans': {
            label: '3. 模型毫秒级纠偏',
            desc: '几毫秒内（省下整整 41.2 MB 上传带宽），模型就得知目录只读，可立即请用户另选目标文件夹。',
            guard: '结果：传输 0 字节 · 仅 1 次往返 · 即时体验反馈。',
          },
          code: `// Bandwidth saved: 41,204,133 bytes (100%)\n// Model replies: "fld_readonly is read-only. Which writable folder should I save Q3 report.pdf to?"`,
        },
      ],
    },
    download: {
      steps: [
        {
          src: 0,
          dst: 1,
          plane: 'gate',
          arrow: 'Model → Host & Client',
          en: {
            label: '1. Model Calls Export',
            desc: 'The model invokes `export_orders` to generate a Q3 orders CSV. Unlike uploads, no file leaves the user\'s machine yet.',
            guard: 'Capability declaration: The client declares `io.modelcontextprotocol/files: { "download": {} }` so the server knows it understands download targets.',
          },
          'zh-hant': {
            label: '1. 模型呼叫匯出工具',
            desc: '模型呼叫 `export_orders` 匯出第三季訂單 CSV。與上傳不同，這一步沒有本地檔案外送。',
            guard: '能力宣告：客戶端在請求中宣告 `io.modelcontextprotocol/files: { "download": {} }`，伺服器才可附帶下載目標。',
          },
          'zh-hans': {
            label: '1. 模型调用导出工具',
            desc: '模型调用 `export_orders` 导出第三季度订单 CSV。与上传不同，这一步没有本地文件外发。',
            guard: '能力声明：客户端在请求中声明 `io.modelcontextprotocol/files: { "download": {} }`，服务器才可附带下载目标。',
          },
          code: `// Model emits: export_orders({ quarter: "2026-Q3" })\n// Client attaches _meta clientCapabilities: { "io.modelcontextprotocol/files": { "download": {} } }`,
        },
        {
          src: 1,
          dst: 2,
          plane: 'control',
          arrow: 'Host & Client → MCP Server',
          en: {
            label: '2. tools/call Sent',
            desc: 'The MCP server queries the database, writes the 209.7 MB `q3-orders.csv` directly to object storage, and waits until the object is ready to fetch.',
            guard: 'Spec rule: Servers MUST NOT list a download target until the file can actually be fetched (and MUST return `-32021` if the client lacked `download` capability).',
          },
          'zh-hant': {
            label: '2. 伺服器生成並寫入儲存',
            desc: 'MCP 伺服器查詢資料庫，將 209.7 MB 的 `q3-orders.csv` 直接寫入物件儲存，並確認檔案已可讀取。',
            guard: '規範要求：檔案尚未就緒前不得列出下載目標；若客戶端未宣告 `download` 能力則在執行前即回傳 `-32021`。',
          },
          'zh-hans': {
            label: '2. 服务器生成并写入存储',
            desc: 'MCP 服务器查询数据库，将 209.7 MB 的 `q3-orders.csv` 直接写入对象存储，并确认文件已可读。',
            guard: '规范要求：文件未就绪前不得列出下载目标；若客户端未声明 `download` 能力则在执行前返回 `-32021`。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 3, "method": "tools/call",\n  "params": { "name": "export_orders", "arguments": { "quarter": "2026-Q3" } }\n}`,
        },
        {
          src: 2,
          dst: 1,
          plane: 'control',
          arrow: 'MCP Server → Host & Client',
          en: {
            label: '3. Result + _meta Target',
            desc: 'No retry round-trip is needed! The server returns `resultType: "complete"` with human-readable `content` for the model AND the pre-signed download target inside `_meta["io.modelcontextprotocol/files"].downloads`.',
            guard: 'Why `_meta` instead of `upload_required`? The tool is already done — `_meta` carries out-of-band download instructions while keeping URLs hidden from the model.',
          },
          'zh-hant': {
            label: '3. 完成結果＋_meta 目標',
            desc: '不需第二次重試往返！伺服器直接回傳 `resultType: "complete"`：給模型的摘要放在 `content`，預簽下載目標則藏在 `_meta["io.modelcontextprotocol/files"].downloads`。',
            guard: '為何放在 `_meta`？因為工具已執行完成；`_meta` 可附帶下載資訊並自動與模型上下文隔離。',
          },
          'zh-hans': {
            label: '3. 完成结果＋_meta 目标',
            desc: '无需第二次重试往返！服务器直接返回 `resultType: "complete"`：给模型的摘要放在 `content`，预签名下载目标则藏在 `_meta["io.modelcontextprotocol/files"].downloads`。',
            guard: '为何放在 `_meta`？因为工具已执行完毕；`_meta` 既能附带下载指令又能将其隔离在模型上下文之外。',
          },
          code: `{\n  "jsonrpc": "2.0", "id": 3,\n  "result": {\n    "resultType": "complete",\n    "content": [{ "type": "text", "text": "Exported q3-orders.csv." }],\n    "_meta": {\n      "io.modelcontextprotocol/files": {\n        "downloads": [{\n          "name": "q3-orders.csv", "mimeType": "text/csv", "size": 209715200,\n          "url": "https://download.example.com/d/01JD3V9P4Q?sig=...",\n          "credentials": "omit", "expiresAt": "2026-11-04T18:30:00Z"\n        }]\n      }\n    }\n  }\n}`,
        },
        {
          src: 1,
          dst: 3,
          plane: 'data',
          arrow: 'Host & Client ← Storage (HTTPS GET)',
          en: {
            label: '4. Direct GET + Verify',
            desc: 'If the client wants the file and policy allows, it fetches bytes straight from Storage via HTTPS `GET` (supporting RFC 9110 `206` Range requests for resume). It aborts if decoded bytes exceed `size`, checks SHA-256 `digest` if supplied, and sanitizes `name`.',
            guard: 'Integrity ≠ Safety: A matching SHA-256 proves bytes were not altered in transit — NOT that the file is benign. Never set execute permission or overwrite existing files without consent.',
          },
          'zh-hant': {
            label: '4. 直連 GET＋完整性校驗',
            desc: '若客戶端與政策允許，直接以 HTTPS `GET`（支援 RFC 9110 `206` 斷點續傳）抓檔。下載時若解碼後超過 `size` 立刻中止，若有 `digest` 則核對 SHA-256，並清理檔名路徑。',
            guard: '完整性 ≠ 安全性：SHA-256 吻合只證明傳輸未竄改，不代表檔案無毒！絕不可自動加執行權限或未經同意覆寫既有檔案。',
          },
          'zh-hans': {
            label: '4. 直连 GET＋完整性校验',
            desc: '若客户端与策略允许，直接通过 HTTPS `GET`（支持 RFC 9110 `206` 断点续传）拉取文件。若解码后字节超 `size` 立即中止，有 `digest` 则核对 SHA-256，并清洗文件名路径。',
            guard: '完整性 ≠ 安全性：SHA-256 匹配只证明传输未被篡改，不代表文件安全！绝不可自动赋予执行权限或未经许可覆盖已有文件。',
          },
          code: `GET /d/01JD3V9P4Q?sig=... HTTP/1.1\nHost: download.example.com\n\n← HTTP/1.1 200 OK (or 206 Partial Content)\n// Client verifies: decodedBytes === 209715200 && sha256(bytes) === digest\n// Saved safely as sandbox/q3-orders.csv (chmod 0600, non-executable)`,
        },
        {
          src: 1,
          dst: 0,
          plane: 'gate',
          arrow: 'Host & Client → Model',
          en: {
            label: '5. Target Stripped',
            desc: 'The Host strips `_meta` completely and hands only `"Exported q3-orders.csv."` (plus a safe local sandbox handle if applicable) to the Model. The 200 MB CSV is ready for local Python analysis without blowing up the prompt.',
            guard: 'Zero leakage: The pre-signed download URL is never shown to the model and MUST be redacted from logs and traces.',
          },
          'zh-hant': {
            label: '5. 剝除目標回傳模型',
            desc: 'Host 徹底剝除 `_meta` 下載網址，只將 `"Exported q3-orders.csv."`（與沙盒內的檔案代號）交給模型。200 MB CSV 已在本地沙盒就位，隨時可寫 Python 分析。',
            guard: '零外洩：預簽下載網址絕不暴露給模型，且規範強制要求在日誌、追蹤與錯誤報告中遮罩。',
          },
          'zh-hans': {
            label: '5. 剥离目标返回模型',
            desc: 'Host 彻底剥离 `_meta` 下载网址，仅将 `"Exported q3-orders.csv."`（与沙盒内文件句柄）交给模型。200 MB CSV 已在本地沙盒就位，随时可供 Python 分析。',
            guard: '零泄露：预签名下载 URL 绝不暴露给模型，且规范强制要求在日志、链路追踪与报错中脱敏。',
          },
          code: `// Model receives ONLY content (no _meta, no URL, no 200 MB CSV bytes):\n{ "type": "text", "text": "Exported q3-orders.csv." }`,
        },
      ],
    },
  };

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    if (bytes < KiB) return `${bytes} B`;
    if (bytes < MiB) return `${(bytes / KiB).toFixed(bytes >= 100 * KiB ? 0 : 1)} KiB`;
    const m = bytes / MiB;
    return `${m >= 100 ? m.toFixed(0) : m.toFixed(1)} MiB`;
  }

  function formatTokens(n) {
    if (n === 0) return '0';
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`;
    return String(n);
  }

  function setPressed(buttons, attr, activeVal) {
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute(attr) === String(activeVal) ? 'true' : 'false');
    });
  }

  function initSimulator(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const t = I18N[lang] || I18N.en;

    const presetBtns = Array.from(root.querySelectorAll('[data-mfu-preset]'));
    const inlineBtns = Array.from(root.querySelectorAll('[data-mfu-inline]'));
    const maxBtns = Array.from(root.querySelectorAll('[data-mfu-max]'));
    const slider = root.querySelector('[data-mfu-size]');
    const sizeValEl = root.querySelector('[data-mfu-size-val]');
    const barsEl = root.querySelector('[data-mfu-bars]');
    const pillsEl = root.querySelector('[data-mfu-pills]');
    const verdictEl = root.querySelector('[data-mfu-verdict]');

    const outs = {
      route: root.querySelector('[data-mfu-out="route"]'),
      routeNote: root.querySelector('[data-mfu-out="route-note"]'),
      wire: root.querySelector('[data-mfu-out="wire"]'),
      wireNote: root.querySelector('[data-mfu-out="wire-note"]'),
      ctx: root.querySelector('[data-mfu-out="ctx"]'),
      ctxNote: root.querySelector('[data-mfu-out="ctx-note"]'),
      mem: root.querySelector('[data-mfu-out="mem"]'),
      memNote: root.querySelector('[data-mfu-out="mem-note"]'),
    };

    const state = {
      bytes: PRESETS.pdf40m.bytes,
      maxInline: 1048576,    // 1 MiB
      maxSize: 157286400,    // 150 MiB
    };

    function findNearestStep(bytes) {
      let best = 0;
      let diff = Infinity;
      SIZE_STEPS.forEach((v, idx) => {
        const d = Math.abs(v - bytes);
        if (d < diff) {
          diff = d;
          best = idx;
        }
      });
      return best;
    }

    function render() {
      const b = state.bytes;
      const b64Bytes = b === 0 ? 0 : Math.ceil(b / 3) * 4;
      const metaBytes = 220;
      const inlineTotal = b === 0 ? metaBytes : b64Bytes + metaBytes;
      const naiveTokens = b === 0 ? 0 : Math.ceil(b64Bytes / 3.5);
      const ctxMult = (naiveTokens / 200000).toFixed(naiveTokens >= 2000000 ? 0 : 1);

      let mode = 'oob';
      if (b === 0) mode = 'empty';
      else if (b > state.maxSize) mode = 'rejected';
      else if (state.maxInline > 0 && b <= state.maxInline) mode = 'inline';
      else mode = 'oob';

      sizeValEl.textContent = `${formatBytes(b)} (${b.toLocaleString()} B)`;

      const r = t.routes[mode];
      outs.route.textContent = r.title;
      outs.routeNote.textContent = r.note;

      if (mode === 'empty') {
        outs.wire.textContent = '220 B';
        outs.wireNote.textContent = t.notes.wireEmpty;
        outs.ctx.textContent = '0 tok';
        outs.ctxNote.textContent = t.notes.ctxOk;
        outs.mem.textContent = '0 MB';
        outs.memNote.textContent = t.notes.memZero;
      } else if (mode === 'rejected') {
        outs.wire.textContent = '220 B';
        outs.wireNote.textContent = t.notes.wireReject;
        outs.ctx.textContent = '0 tok';
        outs.ctxNote.textContent = t.notes.ctxNaive(formatTokens(naiveTokens), ctxMult);
        outs.mem.textContent = '0 MB';
        outs.memNote.textContent = t.notes.memZero;
      } else if (mode === 'inline') {
        outs.wire.textContent = formatBytes(inlineTotal);
        outs.wireNote.textContent = t.notes.wireInline('33.3');
        outs.ctx.textContent = '0 tok';
        outs.ctxNote.textContent = t.notes.ctxNaive(formatTokens(naiveTokens), ctxMult);
        const peakRam = formatBytes(Math.round(inlineTotal * 2.5));
        outs.mem.textContent = peakRam;
        outs.memNote.textContent = t.notes.memInline(peakRam);
      } else {
        outs.wire.textContent = formatBytes(b);
        outs.wireNote.textContent = t.notes.wireOob(metaBytes);
        outs.ctx.textContent = '0 tok';
        outs.ctxNote.textContent = t.notes.ctxNaive(formatTokens(naiveTokens), ctxMult);
        outs.mem.textContent = '0 MB';
        outs.memNote.textContent = t.notes.memOob;
      }

      /* Render proportional payload comparison bars */
      const maxBar = Math.max(inlineTotal, b, metaBytes, 1);
      const rows = [
        {
          label: t.barLabels.oobJson,
          val: metaBytes,
          hero: mode === 'oob' || mode === 'rejected' || mode === 'empty',
        },
        {
          label: t.barLabels.rawHttp,
          val: mode === 'rejected' || mode === 'empty' ? 0 : b,
          hero: mode === 'oob',
        },
        {
          label: t.barLabels.inlineB64,
          val: b === 0 ? metaBytes : inlineTotal,
          hero: mode === 'inline',
        },
      ];

      barsEl.innerHTML = rows
        .map((row) => {
          const pct = row.val === 0 ? 0 : Math.max(2, (row.val / maxBar) * 100);
          return (
            `<div class="mfu-bar-row${row.hero ? ' mfu-bar-row--hero' : ''}">` +
            `<span class="mfu-bar-name">${row.label}</span>` +
            `<div class="mfu-bar-track"><div class="mfu-bar-fill" style="width:${pct.toFixed(1)}%"></div></div>` +
            `<span class="mfu-bar-val">${formatBytes(row.val)}</span>` +
            `</div>`
          );
        })
        .join('');

      /* Render property pills */
      const pills = [
        { text: t.pills.ctxZero, cls: 'ok' },
        { text: mode === 'inline' ? t.pills.failFastInline : t.pills.failFastYes, cls: mode === 'inline' ? 'mid' : 'ok' },
        { text: mode === 'inline' ? t.pills.b64Yes : t.pills.b64Zero, cls: mode === 'inline' ? 'mid' : 'ok' },
        { text: state.maxInline === 0 ? t.pills.oobOnly : t.pills.statelessYes, cls: 'ok' },
      ];

      pillsEl.innerHTML = pills
        .map((p) => `<span class="mfu-pill mfu-pill--${p.cls}">${p.text}</span>`)
        .join('');

      verdictEl.textContent = r.verdict;
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-mfu-preset');
        const p = PRESETS[key];
        if (!p) return;
        state.bytes = p.bytes;
        slider.value = String(findNearestStep(p.bytes));
        setPressed(presetBtns, 'data-mfu-preset', key);
        render();
      });
    });

    slider.addEventListener('input', () => {
      const idx = Number(slider.value);
      state.bytes = SIZE_STEPS[idx] ?? 0;
      presetBtns.forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
      render();
    });

    inlineBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.maxInline = Number(btn.getAttribute('data-mfu-inline'));
        setPressed(inlineBtns, 'data-mfu-inline', state.maxInline);
        render();
      });
    });

    maxBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.maxSize = Number(btn.getAttribute('data-mfu-max'));
        setPressed(maxBtns, 'data-mfu-max', state.maxSize);
        render();
      });
    });

    render();
  }

  function initSequence(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const t = I18N[lang] || I18N.en;

    const flowBtns = Array.from(root.querySelectorAll('[data-mfu-flow]'));
    const laneEls = Array.from(root.querySelectorAll('[data-mfu-lane]'));
    const stepsEl = root.querySelector('[data-mfu-steps]');
    const arrowEl = root.querySelector('[data-mfu-arrow]');
    const planeEl = root.querySelector('[data-mfu-plane]');
    const descEl = root.querySelector('[data-mfu-desc]');
    const codeEl = root.querySelector('[data-mfu-code]');
    const guardEl = root.querySelector('[data-mfu-guard]');
    const prevBtn = root.querySelector('[data-mfu-prev]');
    const nextBtn = root.querySelector('[data-mfu-next]');
    const counterEl = root.querySelector('[data-mfu-counter]');

    let currentFlow = 'upload';
    let currentStep = 0;

    function render() {
      const flow = FLOWS[currentFlow];
      const steps = flow.steps;
      if (currentStep >= steps.length) currentStep = 0;
      const step = steps[currentStep];
      const copy = step[lang] || step.en;

      /* Highlight sender (ink) and receiver (subtle outline) lanes */
      laneEls.forEach((el, idx) => {
        el.classList.remove('mfu-lane--src', 'mfu-lane--dst');
        if (idx === step.src) el.classList.add('mfu-lane--src');
        else if (idx === step.dst) el.classList.add('mfu-lane--dst');
      });

      /* Step selector pills */
      stepsEl.innerHTML = steps
        .map((s, idx) => {
          const c = s[lang] || s.en;
          return `<button type="button" class="mfu-step-btn" data-mfu-step-idx="${idx}" aria-current="${idx === currentStep ? 'step' : 'false'}">${c.label}</button>`;
        })
        .join('');

      stepsEl.querySelectorAll('[data-mfu-step-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentStep = Number(btn.getAttribute('data-mfu-step-idx'));
          render();
        });
      });

      arrowEl.textContent = step.arrow;
      planeEl.textContent = t.planeLabels[step.plane] || step.plane;
      planeEl.classList.toggle('mfu-seq-plane--data', step.plane === 'data');
      descEl.textContent = copy.desc;
      codeEl.textContent = step.code;
      guardEl.textContent = copy.guard;

      counterEl.textContent = `${t.stepPrefix} ${currentStep + 1} / ${steps.length}`;
      prevBtn.disabled = currentStep === 0;
      nextBtn.disabled = currentStep === steps.length - 1;
    }

    flowBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFlow = btn.getAttribute('data-mfu-flow');
        currentStep = 0;
        setPressed(flowBtns, 'data-mfu-flow', currentFlow);
        render();
      });
    });

    prevBtn.addEventListener('click', () => {
      if (currentStep > 0) {
        currentStep -= 1;
        render();
      }
    });

    nextBtn.addEventListener('click', () => {
      const len = FLOWS[currentFlow].steps.length;
      if (currentStep < len - 1) {
        currentStep += 1;
        render();
      }
    });

    render();
  }

  function boot() {
    document.querySelectorAll('[data-mfu-sim]').forEach(initSimulator);
    document.querySelectorAll('[data-mfu-seq]').forEach(initSequence);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
