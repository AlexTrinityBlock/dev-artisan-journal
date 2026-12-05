/* NIST IR 8547 Cutoff & Replacement Explorer
 * Zero dependencies · localized via data-lang="en" | "zh-hant" | "zh-hans"
 * Covers Oct 2026 Final NIST IR 8547 rules, EO 14412 Federal HVA deadlines, and FIPS 203/204/205 targets.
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
      eyebrow: 'INTERACTIVE EXPLORER // NIST IR 8547 (OCT 2026 FINAL)',
      title: 'NIST IR 8547 Cutoff & Replacement Explorer',
      subtitle: 'Select an algorithm, deployment environment, and target year to inspect its compliance status, the 2026 ≥128-bit rule change, and the recommended NIST PQC replacement.',
      algoLabel: '1. ALGORITHM',
      envLabel: '2. ENVIRONMENT',
      yearLabel: '3. TARGET YEAR',
      statusLabel: 'COMPLIANCE STATUS',
      whyLabel: 'POLICY RATIONALE & 2026 RULE CHANGE',
      replaceLabel: 'RECOMMENDED NIST PQC REPLACEMENT',
      hybridLabel: 'HYBRID / TRANSITION GUIDANCE',
      resetBtn: 'Reset',
      footNote: 'SOURCE: NIST IR 8547 FINAL (OCT 2026) · FIPS 203 / 204 / 205 · EO 14412',
      algos: [
        { id: 'rsa2048', label: 'RSA-2048 (112-bit)', kind: 'sig' },
        { id: 'ecdsa256', label: 'RSA-3072 / ECDSA P-256 (128-bit)', kind: 'sig' },
        { id: 'ed25519', label: 'Ed25519 / EdDSA (128-bit)', kind: 'sig' },
        { id: 'ecdh', label: 'ECDH / X25519 (Key Est.)', kind: 'kem' },
        { id: 'aes256', label: 'AES-256 / SHA-256 (Symmetric)', kind: 'sym' }
      ],
      envs: [
        { id: 'general', label: 'General / Commercial' },
        { id: 'hva', label: 'Federal High Value Asset (EO 14412)' },
        { id: 'legacy', label: 'Legacy Verify / Decrypt Only' }
      ],
      years: [2026, 2030, 2031, 2035, 2036],
      statuses: {
        acceptable: 'Acceptable',
        deprecated: 'Deprecated',
        disallowed: 'Disallowed',
        legacy: 'Legacy Use Only',
        hvaDeadline: 'Federal Deadline Active'
      },
      replacements: {
        sig: {
          primary: 'FIPS 204 ML-DSA-65 (Primary) · FIPS 205 SLH-DSA (Stateless Hash Backup)',
          hybrid: 'Composite / dual-signature transition profiles (e.g., ML-DSA-65 + ECDSA P-256) or SP 800-208 LMS/XMSS for firmware.'
        },
        kem: {
          primary: 'FIPS 203 ML-KEM-768 (Primary) · HQC (Code-Based Backup)',
          hybrid: 'Deploy hybrid key establishment such as mlkem768x25519-sha256 (TLS 1.3 / SSH) aligned with NIST SP 800-227.'
        },
        sym: {
          primary: 'No PQC migration required — AES-256 and SHA-256 remain NIST-approved.',
          hybrid: 'No hybrid PQC wrapper needed; ensure any <128-bit primitives (3DES, SHA-1) are retired.'
        }
      }
    },
    'zh-hant': {
      eyebrow: '互動式探索器 // NIST IR 8547 (2026 年 10 月定稿)',
      title: 'NIST IR 8547 淘汰時程與 PQC 替代方案探索器',
      subtitle: '選擇演算法、部署環境與目標年份，即時檢視合規狀態、2026 年定稿對 ≥128-bit 演算法的規則變更，以及建議的 NIST PQC 替代標準。',
      algoLabel: '1. 演算法',
      envLabel: '2. 部署環境',
      yearLabel: '3. 目標年份',
      statusLabel: '合規狀態',
      whyLabel: '規範依據與 2026 年規則變更',
      replaceLabel: '建議的 NIST PQC 替代方案',
      hybridLabel: '混合過渡建議',
      resetBtn: '重設',
      footNote: '資料來源：NIST IR 8547 定稿 (2026 年 10 月) · FIPS 203 / 204 / 205 · EO 14412',
      algos: [
        { id: 'rsa2048', label: 'RSA-2048 (112-bit)', kind: 'sig' },
        { id: 'ecdsa256', label: 'RSA-3072 / ECDSA P-256 (128-bit)', kind: 'sig' },
        { id: 'ed25519', label: 'Ed25519 / EdDSA (128-bit)', kind: 'sig' },
        { id: 'ecdh', label: 'ECDH / X25519 (金鑰建立)', kind: 'kem' },
        { id: 'aes256', label: 'AES-256 / SHA-256 (對稱式)', kind: 'sym' }
      ],
      envs: [
        { id: 'general', label: '一般 / 商業環境' },
        { id: 'hva', label: '聯邦高價值資產 (EO 14412)' },
        { id: 'legacy', label: '僅限舊資料驗簽 / 解密' }
      ],
      years: [2026, 2030, 2031, 2035, 2036],
      statuses: {
        acceptable: 'Acceptable (可使用)',
        deprecated: 'Deprecated (已棄用)',
        disallowed: 'Disallowed (全面禁止)',
        legacy: 'Legacy Use Only (僅限舊用途)',
        hvaDeadline: 'Federal Deadline Active (聯邦強制期限生效)'
      },
      replacements: {
        sig: {
          primary: 'FIPS 204 ML-DSA-65 (主力) · FIPS 205 SLH-DSA (無狀態雜湊備援)',
          hybrid: '過渡期可採用複合 / 雙簽章 (例如 ML-DSA-65 + ECDSA P-256)，韌體簽章亦可用 SP 800-208 LMS/XMSS。'
        },
        kem: {
          primary: 'FIPS 203 ML-KEM-768 (主力) · HQC (編碼備援)',
          hybrid: '依 NIST SP 800-227 部署混合式金鑰封裝，例如 TLS 1.3 / SSH 中的 mlkem768x25519-sha256。'
        },
        sym: {
          primary: '無需進行 PQC 遷移 — AES-256 與 SHA-256 持續符合 NIST 規範。',
          hybrid: '不需加上混合式 PQC 封裝；僅須確認已淘汰任何低於 128-bit 的演算法 (如 3DES、SHA-1)。'
        }
      }
    },
    'zh-hans': {
      eyebrow: '交互式探索器 // NIST IR 8547 (2026 年 10 月定稿)',
      title: 'NIST IR 8547 淘汰时间表与 PQC 替代方案探索器',
      subtitle: '选择算法、部署环境与目标年份，即时查看合规状态、2026 年定稿对 ≥128-bit 算法的规则变更，以及推荐的 NIST PQC 替代标准。',
      algoLabel: '1. 算法',
      envLabel: '2. 部署环境',
      yearLabel: '3. 目标年份',
      statusLabel: '合规状态',
      whyLabel: '规范依据与 2026 年规则变更',
      replaceLabel: '推荐的 NIST PQC 替代方案',
      hybridLabel: '混合过渡建议',
      resetBtn: '重置',
      footNote: '来源：NIST IR 8547 定稿 (2026 年 10 月) · FIPS 203 / 204 / 205 · EO 14412',
      algos: [
        { id: 'rsa2048', label: 'RSA-2048 (112-bit)', kind: 'sig' },
        { id: 'ecdsa256', label: 'RSA-3072 / ECDSA P-256 (128-bit)', kind: 'sig' },
        { id: 'ed25519', label: 'Ed25519 / EdDSA (128-bit)', kind: 'sig' },
        { id: 'ecdh', label: 'ECDH / X25519 (密钥建立)', kind: 'kem' },
        { id: 'aes256', label: 'AES-256 / SHA-256 (对称式)', kind: 'sym' }
      ],
      envs: [
        { id: 'general', label: '一般 / 商业环境' },
        { id: 'hva', label: '联邦高价值资产 (EO 14412)' },
        { id: 'legacy', label: '仅限旧数据验签 / 解密' }
      ],
      years: [2026, 2030, 2031, 2035, 2036],
      statuses: {
        acceptable: 'Acceptable (可使用)',
        deprecated: 'Deprecated (已弃用)',
        disallowed: 'Disallowed (全面禁止)',
        legacy: 'Legacy Use Only (仅限旧用途)',
        hvaDeadline: 'Federal Deadline Active (联邦强制期限生效)'
      },
      replacements: {
        sig: {
          primary: 'FIPS 204 ML-DSA-65 (主力) · FIPS 205 SLH-DSA (无状态哈希备选)',
          hybrid: '过渡期可采用复合 / 双签名 (如 ML-DSA-65 + ECDSA P-256)，固件签名亦可用 SP 800-208 LMS/XMSS。'
        },
        kem: {
          primary: 'FIPS 203 ML-KEM-768 (主力) · HQC (编码备选)',
          hybrid: '依据 NIST SP 800-227 部署混合密钥封装，例如 TLS 1.3 / SSH 中的 mlkem768x25519-sha256。'
        },
        sym: {
          primary: '无需进行 PQC 迁移 — AES-256 与 SHA-256 持续符合 NIST 规范。',
          hybrid: '不需添加混合 PQC 封装；仅需确认已淘汰任何低于 128-bit 的原语 (如 3DES、SHA-1)。'
        }
      }
    }
  };

  function getExplanation(lang, algoId, kind, env, year) {
    if (kind === 'sym') {
      if (lang === 'zh-hant') {
        return '對稱式加密 (AES-256) 與雜湊函式 (SHA-256+) 不受 Shor 演算法影響，Grover 演算法僅將有效強度減半，仍保有 ≥128-bit 安全性，因此在 NIST IR 8547 中沒有 2030 或 2035 淘汰期限。';
      }
      if (lang === 'zh-hans') {
        return '对称加密 (AES-256) 与哈希函数 (SHA-256+) 不受 Shor 算法影响，Grover 算法仅将有效强度减半，仍保持 ≥128-bit 安全性，因此在 NIST IR 8547 中没有 2030 或 2035 淘汰期限。';
      }
      return 'Symmetric ciphers (AES-256) and hashes (SHA-256+) are immune to Shor’s algorithm; Grover’s search leaves ≥128-bit post-quantum security, so NIST IR 8547 imposes no 2030/2035 sunset.';
    }

    if (env === 'legacy') {
      if (year >= 2036) {
        if (lang === 'zh-hant') {
          return '2035 年之後所有易受量子攻擊的公開金鑰演算法皆為「Disallowed」，但對過去簽發的舊簽章進行「驗簽」或對歷史封存資料「解密」仍屬 Legacy Use（不得用於產生新簽章或新金鑰交換）。';
        }
        if (lang === 'zh-hans') {
          return '2035 年之后所有易受量子攻击的公钥算法均为“Disallowed”，但对过去签发的旧签名进行“验签”或对历史归档数据“解密”仍属 Legacy Use（不得用于生成新签名或新密钥交换）。';
        }
        return 'After 2035, quantum-vulnerable public-key algorithms are Disallowed for new operations, while verifying historical signatures or decrypting archived ciphertexts remains permitted as Legacy Use Only.';
      }
      if (lang === 'zh-hant') {
        return '在 Legacy Verify / Decrypt 模式下，僅允許驗證既有簽章或解密舊密文；任何新憑證、新簽章或新交握都必須遵循 2030 棄用與 2035 禁止時程。';
      }
      if (lang === 'zh-hans') {
        return '在 Legacy Verify / Decrypt 模式下，仅允许验证既有签名或解密旧密文；任何新证书、新签名或新握手都必须遵循 2030 弃用与 2035 禁止时间表。';
      }
      return 'In Legacy Verify / Decrypt mode, verifying existing signatures or decrypting archived data is permitted, while all new keys, signatures, and handshakes follow the 2030 deprecation and 2035 disallowance schedule.';
    }

    var is128 = algoId === 'ecdsa256' || algoId === 'ed25519' || algoId === 'ecdh';
    var ruleChangeEn = is128
      ? 'Crucially, the Oct 2026 Final removed the 2024 IPD ≥128-bit grace window: even P-256, RSA-3072, Ed25519, and X25519 are now deprecated after 2030.'
      : 'RSA-2048 (112-bit) was already slated for early retirement and is deprecated after 2030 and disallowed after 2035.';
    var ruleChangeHant = is128
      ? '關鍵變更：2026 年 10 月定稿取消了 2024 草案對 ≥128-bit 演算法的寬限期——即使是 P-256、RSA-3072、Ed25519 與 X25519，也在 2030 年後一律棄用。'
      : 'RSA-2048 (112-bit) 本即列入優先淘汰對象，2030 年後棄用、2035 年後全面禁止。';
    var ruleChangeHans = is128
      ? '关键变更：2026 年 10 月定稿取消了 2024 草案对 ≥128-bit 算法的宽限期——即使是 P-256、RSA-3072、Ed25519 与 X25519，也在 2030 年后一律弃用。'
      : 'RSA-2048 (112-bit) 本即列入优先淘汰对象，2030 年后弃用、2035 年后全面禁止。';

    if (env === 'hva') {
      var hvaYear = kind === 'kem' ? 2030 : 2031;
      if (year >= 2036) {
        if (lang === 'zh-hant') return '超過 2035 年全面禁止門檻，且聯邦高價值資產 (EO 14412) 已於 ' + hvaYear + ' 年底強制完成遷移。' + ruleChangeHant;
        if (lang === 'zh-hans') return '超过 2035 年全面禁止门槛，且联邦高价值资产 (EO 14412) 已于 ' + hvaYear + ' 年底强制完成迁移。' + ruleChangeHans;
        return 'Past the 2035 disallowance cutoff; Federal HVAs (EO 14412) already had a mandatory cutover by Dec 31, ' + hvaYear + '. ' + ruleChangeEn;
      }
      if (year >= hvaYear) {
        if (lang === 'zh-hant') return '依 EO 14412 規範，聯邦高價值資產的' + (kind === 'kem' ? '金鑰建立 (KEM) 須於 2030/12/31 前' : '數位簽章須於 2031/12/31 前') + '完成 PQC 遷移。' + ruleChangeHant;
        if (lang === 'zh-hans') return '依 EO 14412 规范，联邦高价值资产的' + (kind === 'kem' ? '密钥建立 (KEM) 须于 2030/12/31 前' : '数字签名须于 2031/12/31 前') + '完成 PQC 迁移。' + ruleChangeHans;
        return 'Under EO 14412, Federal High Value Assets must complete ' + (kind === 'kem' ? 'key-establishment migration by Dec 31, 2030' : 'signature migration by Dec 31, 2031') + '. ' + ruleChangeEn;
      }
      if (lang === 'zh-hant') return '目前仍處於聯邦 HVA 過渡視窗內（' + (kind === 'kem' ? 'KEM 期限 2030/12/31' : '簽章期限 2031/12/31') + '），應立即啟動清查與混合部署。' + ruleChangeHant;
      if (lang === 'zh-hans') return '目前仍处于联邦 HVA 过渡窗口内（' + (kind === 'kem' ? 'KEM 期限 2030/12/31' : '签名期限 2031/12/31') + '），应立即启动清查与混合部署。' + ruleChangeHans;
      return 'Within the active Federal HVA transition window (' + (kind === 'kem' ? 'KEM due Dec 31, 2030' : 'Signatures due Dec 31, 2031') + '); inventory and hybrid rollout should be underway. ' + ruleChangeEn;
    }

    // General / Commercial
    if (year >= 2036) {
      if (lang === 'zh-hant') return '2035 年之後（2036+）所有易受量子攻擊的公開金鑰演算法皆為「Disallowed」，不得用於任何新系統或新金鑰建立/簽章。' + ruleChangeHant;
      if (lang === 'zh-hans') return '2035 年之后（2036+）所有易受量子攻击的公钥算法均为“Disallowed”，不得用于任何新系统或新密钥建立/签名。' + ruleChangeHans;
      return 'After 2035 (2036+), all quantum-vulnerable public-key algorithms are Disallowed for new systems, handshakes, and signatures. ' + ruleChangeEn;
    }
    if (year >= 2031) {
      if (lang === 'zh-hant') return '2030 年之後（2031–2035）進入「Deprecated」棄用期：應停止部署新的脆弱公開金鑰系統，並於 2035 年前完成切換。' + ruleChangeHant;
      if (lang === 'zh-hans') return '2030 年之后（2031–2035）进入“Deprecated”弃用期：应停止部署新的脆弱公钥系统，并于 2035 年前完成切换。' + ruleChangeHans;
      return 'After 2030 (2031–2035), this algorithm is Deprecated: avoid new deployments and complete cutover before the 2035 disallowance cutoff. ' + ruleChangeEn;
    }
    if (year === 2030) {
      if (lang === 'zh-hant') return '2030 年為「Deprecated after 2030」的最後一年過渡期；若無遷移計畫將立即面臨合規風險。' + ruleChangeHant;
      if (lang === 'zh-hans') return '2030 年为“Deprecated after 2030”的最后一年过渡期；若无迁移计划将立即面临合规风险。' + ruleChangeHans;
      return '2030 is the final year before "Deprecated after 2030" takes effect; new systems should already target PQC or hybrid modes. ' + ruleChangeEn;
    }
    if (lang === 'zh-hant') return '2026 年定稿發布後仍屬「Acceptable」，但應立即規劃 2030 年棄用與 2035 年禁止前的遷移路徑。' + ruleChangeHant;
    if (lang === 'zh-hans') return '2026 年定稿发布后仍属“Acceptable”，但应立即规划 2030 年弃用与 2035 年禁止前的迁移路径。' + ruleChangeHans;
    return 'Acceptable in 2026 under NIST IR 8547 Final, but migration planning must begin now ahead of the post-2030 deprecation cutoff. ' + ruleChangeEn;
  }

  function evaluateStatus(kind, env, year) {
    if (kind === 'sym') return { key: 'acceptable', tone: 'ok' };
    if (env === 'legacy') {
      return year >= 2036 ? { key: 'legacy', tone: 'warn' } : { key: 'legacy', tone: 'neutral' };
    }
    if (env === 'hva') {
      var hvaDeadlineYear = kind === 'kem' ? 2030 : 2031;
      if (year >= 2036) return { key: 'disallowed', tone: 'danger' };
      if (year >= hvaDeadlineYear) return { key: 'hvaDeadline', tone: 'danger' };
      return { key: 'acceptable', tone: 'neutral' };
    }
    // General
    if (year >= 2036) return { key: 'disallowed', tone: 'danger' };
    if (year >= 2031) return { key: 'deprecated', tone: 'warn' };
    return { key: 'acceptable', tone: 'ok' };
  }

  function mount(el) {
    var rawLang = (el.dataset.lang || el.dataset.locale || 'en').toLowerCase();
    var lang = I18N[rawLang] ? rawLang : 'en';
    var t = I18N[lang];

    var state = {
      algo: 'ecdsa256',
      env: 'general',
      year: 2031
    };

    function render() {
      var algoObj = t.algos.find(function (a) { return a.id === state.algo; }) || t.algos[0];
      var evalRes = evaluateStatus(algoObj.kind, state.env, state.year);
      var statusText = t.statuses[evalRes.key];
      var whyText = getExplanation(lang, algoObj.id, algoObj.kind, state.env, state.year);
      var rep = t.replacements[algoObj.kind];

      var html = '';
      html += '<div class="pqc8547-card">';
      html += '  <div class="pqc8547-head">';
      html += '    <div>';
      html += '      <div class="pqc8547-eyebrow">' + esc(t.eyebrow) + '</div>';
      html += '      <div class="pqc8547-title">' + esc(t.title) + '</div>';
      html += '      <div class="pqc8547-sub">' + esc(t.subtitle) + '</div>';
      html += '    </div>';
      html += '    <button type="button" class="pqc8547-reset" data-action="reset">' + esc(t.resetBtn) + '</button>';
      html += '  </div>';

      html += '  <div class="pqc8547-controls">';
      // 1. Algorithm
      html += '    <div class="pqc8547-ctrl-group">';
      html += '      <div class="pqc8547-ctrl-label">' + esc(t.algoLabel) + '</div>';
      html += '      <div class="pqc8547-pills">';
      t.algos.forEach(function (a) {
        var active = a.id === state.algo ? ' is-active' : '';
        html += '<button type="button" class="pqc8547-pill' + active + '" data-algo="' + esc(a.id) + '">' + esc(a.label) + '</button>';
      });
      html += '      </div>';
      html += '    </div>';

      // 2. Environment
      html += '    <div class="pqc8547-ctrl-group">';
      html += '      <div class="pqc8547-ctrl-label">' + esc(t.envLabel) + '</div>';
      html += '      <div class="pqc8547-pills">';
      t.envs.forEach(function (e) {
        var active = e.id === state.env ? ' is-active' : '';
        html += '<button type="button" class="pqc8547-pill' + active + '" data-env="' + esc(e.id) + '">' + esc(e.label) + '</button>';
      });
      html += '      </div>';
      html += '    </div>';

      // 3. Year
      html += '    <div class="pqc8547-ctrl-group">';
      html += '      <div class="pqc8547-ctrl-label">' + esc(t.yearLabel) + '</div>';
      html += '      <div class="pqc8547-years">';
      t.years.forEach(function (y) {
        var active = y === state.year ? ' is-active' : '';
        html += '<button type="button" class="pqc8547-year' + active + '" data-year="' + y + '">' + y + '</button>';
      });
      html += '      </div>';
      html += '    </div>';
      html += '  </div>';

      // Result Stage
      html += '  <div class="pqc8547-stage">';
      html += '    <div class="pqc8547-status-row">';
      html += '      <span class="pqc8547-status-k">' + esc(t.statusLabel) + '</span>';
      html += '      <span class="pqc8547-badge is-' + esc(evalRes.tone) + '">' + esc(statusText) + '</span>';
      html += '    </div>';

      html += '    <div class="pqc8547-grid">';
      html += '      <div class="pqc8547-panel">';
      html += '        <div class="pqc8547-panel-k">' + esc(t.whyLabel) + '</div>';
      html += '        <div class="pqc8547-panel-v">' + esc(whyText) + '</div>';
      html += '      </div>';
      html += '      <div class="pqc8547-panel">';
      html += '        <div class="pqc8547-panel-k">' + esc(t.replaceLabel) + '</div>';
      html += '        <div class="pqc8547-panel-v pqc8547-strong">' + esc(rep.primary) + '</div>';
      html += '        <div class="pqc8547-panel-k pqc8547-mt">' + esc(t.hybridLabel) + '</div>';
      html += '        <div class="pqc8547-panel-v">' + esc(rep.hybrid) + '</div>';
      html += '      </div>';
      html += '    </div>';
      html += '  </div>';

      html += '  <div class="pqc8547-foot">' + esc(t.footNote) + '</div>';
      html += '</div>';

      el.innerHTML = html;

      el.querySelectorAll('[data-algo]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.algo = btn.getAttribute('data-algo');
          render();
        });
      });
      el.querySelectorAll('[data-env]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.env = btn.getAttribute('data-env');
          render();
        });
      });
      el.querySelectorAll('[data-year]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.year = parseInt(btn.getAttribute('data-year'), 10);
          render();
        });
      });
      var resetBtn = el.querySelector('[data-action="reset"]');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          state.algo = 'ecdsa256';
          state.env = 'general';
          state.year = 2031;
          render();
        });
      }
    }

    render();
  }

  function init() {
    var targets = document.querySelectorAll('#pqc8547-demo');
    targets.forEach(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
