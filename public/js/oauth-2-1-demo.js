/* ═══════════════════════════════════════════════════════════════
   OAUTH 2.0 & 2.1 HANDS-ON CRYPTO & STATE LABS (EN / ZH-HANT / ZH-HANS)
   - Lab A: Live Web Crypto SHA-256 + Base64URL PKCE Playground (RFC 7636)
   - Lab B: Stateful Refresh Token Rotation & Reuse-Detection Simulator
   Zero external dependencies · Zero tabs hiding article prose
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const RFC_VECTOR = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';

  const UI = {
    en: {
      pkceValid: (len) => `VALID RFC 7636 (${len} chars · 43–128 unreserved ASCII)`,
      pkceInvalid: (len) => `INVALID (${len} chars — must be 43–128 of A-Za-z0-9-._~)`,
      verifyPass: '200 OK · BASE64URL(SHA256(verifier)) === stored_code_challenge · ACCESS TOKEN ISSUED',
      verifyFail: '400 invalid_grant · CHALLENGE MISMATCH — STOLEN CODE REJECTED AT /token',
      tamperBtn: 'Simulate Tampered Verifier',
      restoreBtn: 'Restore Original Verifier',
      rotActive: 'ACTIVE',
      rotRevoked: 'REVOKED (COMPROMISED)',
      rotNone: 'none (family dead)',
      rotSpentEmpty: '(none yet)',
      rotInitLog: (rt) => `[INIT] Auth Server created Family #F-901 → Issued AT_1 + ${rt} (one-time-use).\n       Wait: assume an attacker silently copied RT_1 via XSS or device leak.`,
      rotRefreshLog: (oldRt, newRt, n) => `[REFRESH #${n - 1}] Client sent ${oldRt} to POST /token → 200 OK.\n             Auth Server marked ${oldRt} SPENT and issued AT_${n} + ${newRt}.`,
      rotReplayFirst: () => `[ATTACK BLOCKED] Wait — rotate at least once first so RT_1 becomes spent, then replay RT_1!`,
      rotReplayLog: (replayed, killed) => `[REUSE ALARM!] Attacker replayed spent ${replayed} at POST /token → 400 invalid_grant!\n                ${replayed} was already in spent_rts → PROOF OF TOKEN THEFT!\n                NUCLEAR RESPONSE: Revoked ENTIRE Family #F-901 (killed active ${killed} too!).`,
      rotDeadLog: () => `[FAMILY DEAD] Family #F-901 is already revoked. Both attacker and victim must re-authenticate cleanly. Click Reset to run again.`
    },
    'zh-hant': {
      pkceValid: (len) => `符合 RFC 7636 規範（${len} 字元 · 需 43–128 個未保留字元）`,
      pkceInvalid: (len) => `格式無效（${len} 字元 — 需 43–128 個 A-Za-z0-9-._~ 字元）`,
      verifyPass: '200 OK · BASE64URL(SHA256(verifier)) === 儲存的 code_challenge · 核發 Access Token',
      verifyFail: '400 invalid_grant · 雜湊比對失敗 — 遭竊授權碼在 /token 直接被擋下',
      tamperBtn: '模擬竄改 Verifier（攻擊測試）',
      restoreBtn: '還原原始 Verifier',
      rotActive: '正常運作中 (ACTIVE)',
      rotRevoked: '已全族撤銷 (REVOKED)',
      rotNone: '無（家族已作廢）',
      rotSpentEmpty: '（尚無）',
      rotInitLog: (rt) => `[初始化] 授權伺服器建立家族 #F-901 → 核發 AT_1 與一次性 ${rt}。\n        假設攻擊者透過 XSS 或備份外洩偷偷複製了一份 RT_1。`,
      rotRefreshLog: (oldRt, newRt, n) => `[正常換票 #${n - 1}] 合法用戶端拿 ${oldRt} 呼叫 POST /token → 200 OK。\n             伺服器立刻將 ${oldRt} 標記為已耗用，並輪換核發 AT_${n} 與 ${newRt}。`,
      rotReplayFirst: () => `[提示] 請先點一次「合法用戶端換票」讓 RT_1 進入已耗用清單，再按重放 RT_1 觀察全族撤銷！`,
      rotReplayLog: (replayed, killed) => `[觸發重用警報！] 攻擊者重送已作廢的 ${replayed} 至 POST /token → 400 invalid_grant！\n               ${replayed} 已存在於已耗用清單 → 數學證實憑證外洩！\n               核彈級止血：立刻全族撤銷 #F-901（連同當前有效 ${killed} 一併作廢！）。`,
      rotDeadLog: () => `[家族已作廢] 家族 #F-901 已被永久撤銷，攻擊者已遭鎖出。請按「重設家族 #F-901」重新實驗。`
    },
    'zh-hans': {
      pkceValid: (len) => `符合 RFC 7636 规范（${len} 字符 · 需 43–128 个未保留字符）`,
      pkceInvalid: (len) => `格式无效（${len} 字符 — 需 43–128 个 A-Za-z0-9-._~ 字符）`,
      verifyPass: '200 OK · BASE64URL(SHA256(verifier)) === 存储的 code_challenge · 签发 Access Token',
      verifyFail: '400 invalid_grant · 哈希比对失败 — 被窃授权码在 /token 被直接拦截',
      tamperBtn: '模拟篡改 Verifier（攻击测试）',
      restoreBtn: '还原原始 Verifier',
      rotActive: '正常运行中 (ACTIVE)',
      rotRevoked: '已全族吊销 (REVOKED)',
      rotNone: '无（家族已作废）',
      rotSpentEmpty: '（暂无）',
      rotInitLog: (rt) => `[初始化] 授权服务器建立家族 #F-901 → 签发 AT_1 与一次性 ${rt}。\n        假设攻击者通过 XSS 或备份泄露悄悄复制了一份 RT_1。`,
      rotRefreshLog: (oldRt, newRt, n) => `[正常换票 #${n - 1}] 合法客户端持 ${oldRt} 调用 POST /token → 200 OK。\n             服务端立即将 ${oldRt} 标记为已耗用，并轮换签发 AT_${n} 与 ${newRt}。`,
      rotReplayFirst: () => `[提示] 请先点击一次「合法客户端换票」让 RT_1 进入已耗用列表，再点击重放 RT_1 观察全族吊销！`,
      rotReplayLog: (replayed, killed) => `[触发重用警报！] 攻击者重放已作废的 ${replayed} 至 POST /token → 400 invalid_grant！\n               ${replayed} 已存在于已耗用列表 → 直接证实令牌泄露！\n               全族止损：立即吊销整个家族 #F-901（连同当前有效 ${killed} 一并作废！）。`,
      rotDeadLog: () => `[家族已作废] 家族 #F-901 已被永久吊销，攻击者已被锁出。请点击「重置家族 #F-901」重新实验。`
    }
  };

  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function bytesToHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function generateVerifier() {
    const buf = new Uint8Array(32);
    crypto.getRandomValues(buf);
    return bytesToBase64Url(buf);
  }

  async function computeS256(str) {
    const data = new TextEncoder().encode(str);
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hashBuf);
    return { hex: bytesToHex(bytes), b64url: bytesToBase64Url(bytes) };
  }

  function isValidVerifier(v) {
    return /^[A-Za-z0-9\-._~]{43,128}$/.test(v);
  }

  /* ── Lab A: Live Web Crypto SHA-256 PKCE Playground ── */
  function initPkceLab(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const ui = UI[lang] || UI.en;

    const verInput = root.querySelector('[data-oa21-pkce-input]');
    const regenBtn = root.querySelector('[data-oa21-pkce-regen]');
    const tamperBtn = root.querySelector('[data-oa21-pkce-tamper]');
    const vectorBtn = root.querySelector('[data-oa21-pkce-vector]');
    const validMeta = root.querySelector('[data-oa21-pkce-valid]');
    const hexOut = root.querySelector('[data-oa21-pkce-hex]');
    const chalOut = root.querySelector('[data-oa21-pkce-chal]');
    const verifyBar = root.querySelector('[data-oa21-pkce-verify]');

    if (!verInput || !window.crypto || !window.crypto.subtle) return;

    let lockedChallenge = '';
    let originalVerifier = verInput.value || RFC_VECTOR;
    let isTampered = false;

    async function updatePkce(lockNewChallenge) {
      const val = verInput.value;
      const ok = isValidVerifier(val);
      if (validMeta) validMeta.textContent = ok ? ui.pkceValid(val.length) : ui.pkceInvalid(val.length);

      const { hex, b64url } = await computeS256(val);
      if (lockNewChallenge || !lockedChallenge) {
        lockedChallenge = b64url;
        originalVerifier = val;
        isTampered = false;
        if (tamperBtn) tamperBtn.textContent = ui.tamperBtn;
      }
      if (hexOut) hexOut.textContent = hex;
      if (chalOut) chalOut.textContent = lockedChallenge;

      const match = ok && b64url === lockedChallenge;
      if (verifyBar) {
        verifyBar.classList.toggle('is-fail', !match);
        verifyBar.textContent = match ? ui.verifyPass : ui.verifyFail;
      }
    }

    verInput.addEventListener('input', () => updatePkce(!isTampered));

    if (regenBtn) {
      regenBtn.addEventListener('click', () => {
        verInput.value = generateVerifier();
        updatePkce(true);
      });
    }

    if (vectorBtn) {
      vectorBtn.addEventListener('click', () => {
        verInput.value = RFC_VECTOR;
        updatePkce(true);
      });
    }

    if (tamperBtn) {
      tamperBtn.addEventListener('click', () => {
        if (!isTampered) {
          isTampered = true;
          const last = originalVerifier.slice(-1);
          const flipped = last === 'X' ? 'Y' : 'X';
          verInput.value = originalVerifier.slice(0, -1) + flipped;
          tamperBtn.textContent = ui.restoreBtn;
          updatePkce(false);
        } else {
          isTampered = false;
          verInput.value = originalVerifier;
          tamperBtn.textContent = ui.tamperBtn;
          updatePkce(false);
        }
      });
    }

    updatePkce(true);
  }

  /* ── Lab B: Stateful Refresh Token Rotation & Reuse-Attack Simulator ── */
  function initRotationLab(root) {
    const lang = root.getAttribute('data-lang') || 'en';
    const ui = UI[lang] || UI.en;

    const refreshBtn = root.querySelector('[data-oa21-rot-refresh]');
    const replayBtn = root.querySelector('[data-oa21-rot-replay]');
    const resetBtn = root.querySelector('[data-oa21-rot-reset]');
    const activeEl = root.querySelector('[data-oa21-rot-active]');
    const spentEl = root.querySelector('[data-oa21-rot-spent]');
    const statusEl = root.querySelector('[data-oa21-rot-status]');
    const logEl = root.querySelector('[data-oa21-rot-log]');

    let gen = 1;
    let spent = [];
    let revoked = false;
    let logs = [];

    function render() {
      if (activeEl) activeEl.textContent = revoked ? ui.rotNone : `RT_${gen}`;
      if (spentEl) spentEl.textContent = spent.length ? spent.join(', ') : ui.rotSpentEmpty;
      if (statusEl) statusEl.textContent = revoked ? ui.rotRevoked : ui.rotActive;
      if (logEl) logEl.textContent = logs.join('\n\n');
      if (refreshBtn) refreshBtn.disabled = revoked;
      if (replayBtn) replayBtn.disabled = revoked;
    }

    function reset() {
      gen = 1;
      spent = [];
      revoked = false;
      logs = [ui.rotInitLog('RT_1')];
      render();
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (revoked) return;
        const oldRt = `RT_${gen}`;
        spent.push(oldRt);
        gen += 1;
        const newRt = `RT_${gen}`;
        logs.push(ui.rotRefreshLog(oldRt, newRt, gen));
        render();
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (revoked) {
          logs.push(ui.rotDeadLog());
          render();
          return;
        }
        if (spent.length === 0) {
          logs.push(ui.rotReplayFirst());
          render();
          return;
        }
        const killed = `RT_${gen}`;
        revoked = true;
        logs.push(ui.rotReplayLog('RT_1', killed));
        render();
      });
    }

    if (resetBtn) resetBtn.addEventListener('click', reset);

    reset();
  }

  function boot() {
    document.querySelectorAll('[data-oa21-pkce-lab]').forEach(initPkceLab);
    document.querySelectorAll('[data-oa21-rotation-lab]').forEach(initRotationLab);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
