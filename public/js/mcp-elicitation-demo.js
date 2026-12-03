/* MCP Elicitation Interactive Protocol Lab
 * Zero dependencies · localized via data-locale="en" | "zh-hant" | "zh-hans"
 * Covers 2026-07-28 Stateless MRTR & 2025-11-25 Stateful Session + Form & URL Modes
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

  var I18N = {
    en: {
      eyebrow: 'INTERACTIVE LAB // MCP ELICITATION',
      title: 'Elicitation Consent & JSON-RPC 2.0 Wire Trace',
      subtitle: 'Toggle mode and spec revision, interact with the client consent dialog, and inspect every JSON-RPC frame.',
      modeLabel: 'ELICITATION MODE',
      modeForm: 'Form Mode (mode: "form")',
      modeUrl: 'URL Mode (mode: "url")',
      specLabel: 'SPEC REVISION',
      spec2026: '2026-07-28 (Stateless MRTR)',
      spec2025: '2025-11-25 (Stateful Session)',
      dialogTitle: 'Client Consent Dialog',
      serverBadge: 'SERVER: deploy-ops-mcp',
      formPrompt: 'Confirm environment cleanup before deleting stale preview deployments.',
      urlPrompt: 'Please provide your API key to continue.',
      fieldEnv: 'environment (enum)',
      fieldConfirm: 'confirmDelete (boolean)',
      fieldConfirmText: 'I confirm deleting stale deployments in the selected environment',
      fieldReason: 'reason (string)',
      reasonPlaceholder: 'e.g. Post-release cleanup',
      urlHostLabel: 'VERIFIED DOMAIN',
      urlSecurityNote: 'Opens in isolated browser; credentials never touch client/LLM.',
      btnAccept: 'Accept',
      btnDecline: 'Decline',
      btnCancel: 'Cancel (Esc)',
      statusPending: 'Awaiting user decision in client dialog…',
      statusAcceptForm: 'Accepted (mode: "form") — structured content attached to response.',
      statusAcceptUrl: 'Accepted (mode: "url") — user consented to open isolated browser; content omitted.',
      statusDecline: 'Declined — user explicitly rejected the request (content omitted).',
      statusCancel: 'Cancelled — user dismissed the dialog / pressed Esc (content omitted).',
      traceTitle: 'Live JSON-RPC 2.0 Wire Trace',
      step1Title: 'STEP 1 · CLIENT REQUEST & CAPABILITIES',
      step2Title: 'STEP 2 · SERVER ELICITATION',
      step3Title: 'STEP 3 · CLIENT RESPONSE PAYLOAD',
      step4Title: 'STEP 4 · FINAL TOOL OUTCOME',
      step3Pending: 'Click Accept, Decline, or Cancel in the dialog to emit Step 3 & Step 4.',
      footSpec2026: 'TRANSPORT: STATELESS HTTP POST · MRTR',
      footSpec2025: 'TRANSPORT: STATEFUL SESSION · SSE STREAM',
      footReset: 'Reset Demo'
    },
    'zh-hant': {
      eyebrow: '互動實驗室 // MCP ELICITATION',
      title: 'Elicitation 授權對話框與 JSON-RPC 2.0 封包追蹤',
      subtitle: '切換模式與協定修訂版，操作用戶端同意對話框，即時檢視每個 JSON-RPC 封包。',
      modeLabel: 'ELICITATION 模式',
      modeForm: 'Form 模式 (mode: "form")',
      modeUrl: 'URL 模式 (mode: "url")',
      specLabel: '協定修訂版本',
      spec2026: '2026-07-28 (無狀態 MRTR)',
      spec2025: '2025-11-25 (有狀態 Session)',
      dialogTitle: '用戶端同意對話框',
      serverBadge: '伺服器：deploy-ops-mcp',
      formPrompt: '刪除過期預覽部署前，請確認目標環境與原因。',
      urlPrompt: '請提供您的 API 金鑰以繼續操作。',
      fieldEnv: 'environment (列舉)',
      fieldConfirm: 'confirmDelete (布林值)',
      fieldConfirmText: '我確認刪除所選環境中的過期部署',
      fieldReason: 'reason (字串)',
      reasonPlaceholder: '例如：版本發布後清理',
      urlHostLabel: '已驗證網域',
      urlSecurityNote: '將在隔離瀏覽器中開啟；憑證絕不會經手用戶端或 LLM。',
      btnAccept: '同意 (Accept)',
      btnDecline: '拒絕 (Decline)',
      btnCancel: '取消 (Esc)',
      statusPending: '等待使用者於用戶端對話框中做出決定…',
      statusAcceptForm: '已同意 (mode: "form") — 已將結構化 content 附帶於回應中。',
      statusAcceptUrl: '已同意 (mode: "url") — 使用者同意開啟隔離瀏覽器；省略 content。',
      statusDecline: '已拒絕 — 使用者明確拒絕請求（省略 content）。',
      statusCancel: '已取消 — 使用者關閉對話框或按下 Esc（省略 content）。',
      traceTitle: '即時 JSON-RPC 2.0 封包追蹤',
      step1Title: '步驟 1 · 用戶端請求與能力宣告',
      step2Title: '步驟 2 · 伺服器發起 Elicitation',
      step3Title: '步驟 3 · 用戶端回應酬載',
      step4Title: '步驟 4 · 工具最終執行結果',
      step3Pending: '請點擊左側對話框的「同意」、「拒絕」或「取消」以產生步驟 3 與步驟 4。',
      footSpec2026: '傳輸層：無狀態 HTTP POST · MRTR',
      footSpec2025: '傳輸層：有狀態 SESSION · SSE 串流',
      footReset: '重設實驗'
    },
    'zh-hans': {
      eyebrow: '交互实验室 // MCP ELICITATION',
      title: 'Elicitation 授权对话框与 JSON-RPC 2.0 报文追踪',
      subtitle: '切换模式与协议修订版，操作客户端同意对话框，实时查看每个 JSON-RPC 报文。',
      modeLabel: 'ELICITATION 模式',
      modeForm: 'Form 模式 (mode: "form")',
      modeUrl: 'URL 模式 (mode: "url")',
      specLabel: '协议修订版本',
      spec2026: '2026-07-28 (无状态 MRTR)',
      spec2025: '2025-11-25 (有状态 Session)',
      dialogTitle: '客户端同意对话框',
      serverBadge: '服务器：deploy-ops-mcp',
      formPrompt: '删除过期预览部署前，请确认目标环境与原因。',
      urlPrompt: '请提供您的 API 密钥以继续操作。',
      fieldEnv: 'environment (枚举)',
      fieldConfirm: 'confirmDelete (布尔值)',
      fieldConfirmText: '我确认删除所选环境中的过期部署',
      fieldReason: 'reason (字符串)',
      reasonPlaceholder: '例如：版本发布后清理',
      urlHostLabel: '已验证域名',
      urlSecurityNote: '将在隔离浏览器中打开；凭据绝不会经过客户端或 LLM。',
      btnAccept: '同意 (Accept)',
      btnDecline: '拒绝 (Decline)',
      btnCancel: '取消 (Esc)',
      statusPending: '等待用户在客户端对话框中做出决定…',
      statusAcceptForm: '已同意 (mode: "form") — 已将结构化 content 附带在响应中。',
      statusAcceptUrl: '已同意 (mode: "url") — 用户同意打开隔离浏览器；省略 content。',
      statusDecline: '已拒绝 — 用户明确拒绝请求（省略 content）。',
      statusCancel: '已取消 — 用户关闭对话框或按下 Esc（省略 content）。',
      traceTitle: '实时 JSON-RPC 2.0 报文追踪',
      step1Title: '步骤 1 · 客户端请求与能力声明',
      step2Title: '步骤 2 · 服务器发起 Elicitation',
      step3Title: '步骤 3 · 客户端响应载荷',
      step4Title: '步骤 4 · 工具最终执行结果',
      step3Pending: '请点击左侧对话框的“同意”、“拒绝”或“取消”以生成步骤 3 与步骤 4。',
      footSpec2026: '传输层：无状态 HTTP POST · MRTR',
      footSpec2025: '传输层：有状态 SESSION · SSE 流',
      footReset: '重置实验'
    }
  };

  function getLocale(root) {
    var raw = (root.getAttribute('data-locale') || root.getAttribute('data-lang') || 'en').toLowerCase();
    if (I18N[raw]) return raw;
    if (raw.indexOf('hant') !== -1 || raw === 'zh-tw' || raw === 'zh-hk') return 'zh-hant';
    if (raw.indexOf('hans') !== -1 || raw === 'zh-cn' || raw === 'zh') return 'zh-hans';
    return 'en';
  }

  function buildPayloads(state, t) {
    var is2026 = state.spec === '2026-07-28';
    var isForm = state.mode === 'form';
    var toolName = isForm ? 'cleanup_previews' : 'connect_cloud_provider';

    var step1;
    if (is2026) {
      step1 = {
        jsonrpc: '2.0',
        id: 101,
        method: 'tools/call',
        params: {
          name: toolName,
          arguments: { project: 'web-frontend' },
          _meta: {
            'io.modelcontextprotocol/clientCapabilities': {
              elicitation: { form: {}, url: {} }
            }
          }
        }
      };
    } else {
      step1 = {
        initialize_request: {
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-11-25',
            capabilities: { elicitation: { form: {}, url: {} } }
          }
        },
        tools_call_headers: { 'Mcp-Session-Id': 'sess_1868a90c' },
        tools_call: {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: { name: toolName, arguments: { project: 'web-frontend' } }
        }
      };
    }

    var elicitParams = isForm
      ? {
          mode: 'form',
          message: t.formPrompt,
          requestedSchema: {
            type: 'object',
            properties: {
              environment: { type: 'string', enum: ['staging', 'production'] },
              confirmDelete: { type: 'boolean', default: false },
              reason: { type: 'string', minLength: 3 }
            },
            required: ['environment', 'confirmDelete']
          }
        }
      : {
          mode: 'url',
          url: 'https://mcp.example.com/ui/set_api_key',
          message: t.urlPrompt
        };

    if (!is2026 && !isForm) {
      elicitParams.elicitationId = 'elicit_7b2f91e0';
    }

    var step2;
    if (is2026) {
      step2 = {
        jsonrpc: '2.0',
        id: 101,
        result: {
          resultType: 'input_required',
          requestState: 'eyJ0b29sIjoiY2xlYW51cCIsIm5vbmNlIjoiOTRmMmEifQ==',
          inputRequests: [
            {
              id: 'req_01',
              method: 'elicitation/create',
              params: elicitParams
            }
          ]
        }
      };
    } else {
      step2 = {
        jsonrpc: '2.0',
        id: 55,
        method: 'elicitation/create',
        params: elicitParams
      };
    }

    var step3 = null;
    var step4 = null;

    if (state.action) {
      var elicitResult = { action: state.action };
      if (state.action === 'accept' && isForm) {
        elicitResult.content = {
          environment: state.env,
          confirmDelete: state.confirmDelete,
          reason: state.reason || 'Post-release cleanup'
        };
      }

      if (is2026) {
        step3 = {
          jsonrpc: '2.0',
          id: 102,
          method: 'tools/call',
          params: {
            name: toolName,
            arguments: { project: 'web-frontend' },
            requestState: 'eyJ0b29sIjoiY2xlYW51cCIsIm5vbmNlIjoiOTRmMmEifQ==',
            inputResponses: {
              req_01: elicitResult
            }
          }
        };
      } else {
        step3 = {
          jsonrpc: '2.0',
          id: 55,
          result: elicitResult
        };
        if (!isForm && state.action === 'accept') {
          step3 = {
            client_response: { jsonrpc: '2.0', id: 55, result: elicitResult },
            optional_server_notification: {
              jsonrpc: '2.0',
              method: 'notifications/elicitation/complete',
              params: { elicitationId: 'elicit_7b2f91e0' }
            }
          };
        }
      }

      var outcomeText;
      if (state.action === 'accept') {
        outcomeText = isForm
          ? 'Deleted 4 stale preview deployments in "' + state.env + '" (reason: ' + (state.reason || 'Post-release cleanup') + ').'
          : 'Out-of-band credential verified via mcp.example.com. Tool completed without exposing secrets to LLM.';
      } else if (state.action === 'decline') {
        outcomeText = 'Operation aborted: user declined the elicitation request.';
      } else {
        outcomeText = 'Operation cancelled: user dismissed the elicitation dialog.';
      }

      if (is2026) {
        step4 = {
          jsonrpc: '2.0',
          id: 102,
          result: {
            resultType: 'complete',
            isError: state.action !== 'accept',
            content: [{ type: 'text', text: outcomeText }]
          }
        };
      } else {
        step4 = {
          jsonrpc: '2.0',
          id: 2,
          result: {
            isError: state.action !== 'accept',
            content: [{ type: 'text', text: outcomeText }]
          }
        };
      }
    }

    return { step1: step1, step2: step2, step3: step3, step4: step4 };
  }

  function mount(root) {
    var locale = getLocale(root);
    var t = I18N[locale] || I18N.en;

    var state = {
      mode: 'form',
      spec: '2026-07-28',
      env: 'staging',
      confirmDelete: true,
      reason: 'Post-release cleanup',
      action: null
    };

    function render() {
      var payloads = buildPayloads(state, t);
      var statusText = t.statusPending;
      var statusClass = 'is-pending';
      if (state.action === 'accept') {
        statusText = state.mode === 'form' ? t.statusAcceptForm : t.statusAcceptUrl;
        statusClass = 'is-accept';
      } else if (state.action === 'decline') {
        statusText = t.statusDecline;
        statusClass = 'is-decline';
      } else if (state.action === 'cancel') {
        statusText = t.statusCancel;
        statusClass = 'is-cancel';
      }

      var dialogBodyHtml = '';
      if (state.mode === 'form') {
        dialogBodyHtml =
          '<p class="mcpe-dlg-msg">' + esc(t.formPrompt) + '</p>' +
          '<div class="mcpe-form-fields">' +
            '<label class="mcpe-field">' +
              '<span class="mcpe-field-lbl">' + esc(t.fieldEnv) + '</span>' +
              '<select class="mcpe-input" data-field="env">' +
                '<option value="staging"' + (state.env === 'staging' ? ' selected' : '') + '>staging</option>' +
                '<option value="production"' + (state.env === 'production' ? ' selected' : '') + '>production</option>' +
              '</select>' +
            '</label>' +
            '<label class="mcpe-field mcpe-field-check">' +
              '<input type="checkbox" data-field="confirmDelete"' + (state.confirmDelete ? ' checked' : '') + ' />' +
              '<span>' + esc(t.fieldConfirmText) + '</span>' +
            '</label>' +
            '<label class="mcpe-field">' +
              '<span class="mcpe-field-lbl">' + esc(t.fieldReason) + '</span>' +
              '<input type="text" class="mcpe-input" data-field="reason" value="' + esc(state.reason) + '" placeholder="' + esc(t.reasonPlaceholder) + '" />' +
            '</label>' +
          '</div>';
      } else {
        dialogBodyHtml =
          '<p class="mcpe-dlg-msg">' + esc(t.urlPrompt) + '</p>' +
          '<div class="mcpe-url-card">' +
            '<div class="mcpe-url-meta">' + esc(t.urlHostLabel) + ': <strong>mcp.example.com</strong></div>' +
            '<div class="mcpe-url-bar">https://<span class="mcpe-url-host">mcp.example.com</span>/ui/set_api_key</div>' +
            '<div class="mcpe-url-sec">' + esc(t.urlSecurityNote) + '</div>' +
          '</div>';
      }

      var traceHtml =
        '<div class="mcpe-trace-step">' +
          '<div class="mcpe-trace-head"><span>' + esc(t.step1Title) + '</span><span class="mcpe-badge">' + esc(state.spec) + '</span></div>' +
          '<pre class="mcpe-pre"><code>' + esc(JSON.stringify(payloads.step1, null, 2)) + '</code></pre>' +
        '</div>' +
        '<div class="mcpe-trace-step">' +
          '<div class="mcpe-trace-head"><span>' + esc(t.step2Title) + '</span><span class="mcpe-badge">' + esc(state.mode.toUpperCase()) + '</span></div>' +
          '<pre class="mcpe-pre"><code>' + esc(JSON.stringify(payloads.step2, null, 2)) + '</code></pre>' +
        '</div>';

      if (payloads.step3 && payloads.step4) {
        traceHtml +=
          '<div class="mcpe-trace-step is-active">' +
            '<div class="mcpe-trace-head"><span>' + esc(t.step3Title) + '</span><span class="mcpe-badge is-solid">' + esc(state.action.toUpperCase()) + '</span></div>' +
            '<pre class="mcpe-pre"><code>' + esc(JSON.stringify(payloads.step3, null, 2)) + '</code></pre>' +
          '</div>' +
          '<div class="mcpe-trace-step is-active">' +
            '<div class="mcpe-trace-head"><span>' + esc(t.step4Title) + '</span><span class="mcpe-badge">' + (state.action === 'accept' ? '200 OK' : 'ABORTED') + '</span></div>' +
            '<pre class="mcpe-pre"><code>' + esc(JSON.stringify(payloads.step4, null, 2)) + '</code></pre>' +
          '</div>';
      } else {
        traceHtml +=
          '<div class="mcpe-trace-empty">' + esc(t.step3Pending) + '</div>';
      }

      root.innerHTML =
        '<div class="mcpe-lab">' +
          '<div class="mcpe-head">' +
            '<div class="mcpe-eyebrow">' + esc(t.eyebrow) + '</div>' +
            '<div class="mcpe-title">' + esc(t.title) + '</div>' +
            '<div class="mcpe-sub">' + esc(t.subtitle) + '</div>' +
          '</div>' +
          '<div class="mcpe-controls">' +
            '<div class="mcpe-ctrl-group">' +
              '<div class="mcpe-ctrl-lbl">' + esc(t.modeLabel) + '</div>' +
              '<div class="mcpe-btn-row">' +
                '<button type="button" class="mcpe-tog' + (state.mode === 'form' ? ' is-active' : '') + '" data-mode="form">' + esc(t.modeForm) + '</button>' +
                '<button type="button" class="mcpe-tog' + (state.mode === 'url' ? ' is-active' : '') + '" data-mode="url">' + esc(t.modeUrl) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="mcpe-ctrl-group">' +
              '<div class="mcpe-ctrl-lbl">' + esc(t.specLabel) + '</div>' +
              '<div class="mcpe-btn-row">' +
                '<button type="button" class="mcpe-tog' + (state.spec === '2026-07-28' ? ' is-active' : '') + '" data-spec="2026-07-28">' + esc(t.spec2026) + '</button>' +
                '<button type="button" class="mcpe-tog' + (state.spec === '2025-11-25' ? ' is-active' : '') + '" data-spec="2025-11-25">' + esc(t.spec2025) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mcpe-stage">' +
            '<div class="mcpe-panel">' +
              '<div class="mcpe-dlg" tabindex="0">' +
                '<div class="mcpe-dlg-top">' +
                  '<span class="mcpe-dlg-title">' + esc(t.dialogTitle) + '</span>' +
                  '<span class="mcpe-dlg-srv">' + esc(t.serverBadge) + '</span>' +
                '</div>' +
                '<div class="mcpe-dlg-body">' + dialogBodyHtml + '</div>' +
                '<div class="mcpe-dlg-actions">' +
                  '<button type="button" class="mcpe-act is-primary" data-action="accept">' + esc(t.btnAccept) + '</button>' +
                  '<button type="button" class="mcpe-act" data-action="decline">' + esc(t.btnDecline) + '</button>' +
                  '<button type="button" class="mcpe-act" data-action="cancel">' + esc(t.btnCancel) + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="mcpe-status ' + statusClass + '">' + esc(statusText) + '</div>' +
            '</div>' +
            '<div class="mcpe-panel mcpe-trace-panel">' +
              '<div class="mcpe-trace-title">' + esc(t.traceTitle) + '</div>' +
              '<div class="mcpe-trace-list">' + traceHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="mcpe-foot">' +
            '<span>' + esc(state.spec === '2026-07-28' ? t.footSpec2026 : t.footSpec2025) + '</span>' +
            '<button type="button" class="mcpe-reset" data-reset="1">' + esc(t.footReset) + '</button>' +
          '</div>' +
        '</div>';
    }

    root.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      if (btn.hasAttribute('data-mode')) {
        state.mode = btn.getAttribute('data-mode');
        state.action = null;
        render();
      } else if (btn.hasAttribute('data-spec')) {
        state.spec = btn.getAttribute('data-spec');
        render();
      } else if (btn.hasAttribute('data-action')) {
        state.action = btn.getAttribute('data-action');
        render();
      } else if (btn.hasAttribute('data-reset')) {
        state.action = null;
        state.env = 'staging';
        state.confirmDelete = true;
        state.reason = 'Post-release cleanup';
        render();
      }
    });

    root.addEventListener('change', function (e) {
      var el = e.target;
      var field = el.getAttribute('data-field');
      if (!field) return;
      if (field === 'env') state.env = el.value;
      if (field === 'confirmDelete') state.confirmDelete = !!el.checked;
      if (state.action === 'accept') render();
    });

    root.addEventListener('input', function (e) {
      var el = e.target;
      if (el.getAttribute('data-field') === 'reason') {
        state.reason = el.value;
      }
    });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        state.action = 'cancel';
        render();
      }
    });

    render();
  }

  function initAll() {
    var el = document.getElementById('mcpe-demo');
    if (el) mount(el);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
