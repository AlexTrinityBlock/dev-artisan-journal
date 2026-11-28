(() => {
  /* ── Exhibit 0: Opening Screen Playground ─────────────────── */
  document.querySelectorAll('[data-gfd-hero]').forEach((root) => {
    const tabs = root.querySelectorAll('[data-gfd-tab]');
    const scenes = root.querySelectorAll('[data-gfd-scene]');
    const notes = root.querySelectorAll('[data-gfd-note]');
    const codeBtn = root.querySelector('[data-gfd-code-toggle]');
    const codePanel = root.querySelector('[data-gfd-code-panel]');
    const codeBlocks = root.querySelectorAll('[data-gfd-code]');

    const activate = (key) => {
      tabs.forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.gfdTab === key));
      });
      scenes.forEach((el) => {
        el.classList.toggle('is-active', el.dataset.gfdScene === key);
      });
      notes.forEach((el) => {
        el.hidden = el.dataset.gfdNote !== key;
      });
      codeBlocks.forEach((el) => {
        el.hidden = el.dataset.gfdCode !== key;
      });
    };

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => activate(btn.dataset.gfdTab));
    });

    if (codeBtn && codePanel) {
      codeBtn.addEventListener('click', () => {
        const next = codePanel.hidden;
        codePanel.hidden = !next;
        codeBtn.setAttribute('aria-expanded', String(next));
      });
    }
  });

  /* ── Exhibit 1: 3-Size Typography & tabular-nums Lab ─────── */
  document.querySelectorAll('[data-gfd-type]').forEach((root) => {
    const sheet = root.querySelector('[data-gfd-type-sheet]');
    const modeBtns = root.querySelectorAll('[data-gfd-type-mode]');
    const inspectToggle = root.querySelector('[data-gfd-inspect]');
    const sizesOut = root.querySelector('[data-gfd-out="sizes"]');
    const fontsOut = root.querySelector('[data-gfd-out="fonts"]');
    const jitterOut = root.querySelector('[data-gfd-out="jitter"]');
    const liveNums = root.querySelectorAll('[data-gfd-tick]');

    const syncMetrics = (mode) => {
      if (!sheet) return;
      sheet.dataset.mode = mode;
      modeBtns.forEach((btn) => {
        btn.setAttribute('aria-selected', String(btn.dataset.gfdTypeMode === mode));
      });
      if (sizesOut) sizesOut.textContent = mode === 'strict' ? '3' : '7';
      if (fontsOut) fontsOut.textContent = mode === 'strict' ? '1' : '3';
      if (jitterOut) {
        jitterOut.textContent =
          mode === 'strict'
            ? jitterOut.dataset.strictLabel || '0 px'
            : jitterOut.dataset.chaoticLabel || 'shifts';
      }
    };

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => syncMetrics(btn.dataset.gfdTypeMode));
    });

    if (inspectToggle && sheet) {
      inspectToggle.addEventListener('change', () => {
        sheet.dataset.inspect = String(inspectToggle.checked);
      });
    }

    // Gentle live counter to demonstrate tabular-nums stability
    if (liveNums.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let step = 0;
      const samples = [
        ['1,118.40', '42.11', '98.1%'],
        ['1,889.85', '88.94', '99.4%'],
        ['1,401.12', '11.08', '97.8%'],
        ['1,994.76', '64.50', '99.1%'],
      ];
      setInterval(() => {
        if (document.visibilityState !== 'visible') return;
        step = (step + 1) % samples.length;
        liveNums.forEach((cell, idx) => {
          cell.textContent = samples[step][idx] ?? cell.textContent;
        });
      }, 1100);
    }
  });

  /* ── Exhibit 2: Interactive Clutter Stripper ─────────────── */
  document.querySelectorAll('[data-gfd-strip]').forEach((root) => {
    const specimen = root.querySelector('[data-gfd-specimen]');
    const checks = root.querySelectorAll('[data-gfd-rule]');
    const scoreOut = root.querySelector('[data-gfd-strip-score]');
    const titleEl = root.querySelector('[data-gfd-sp-title]');
    const copyEl = root.querySelector('[data-gfd-sp-copy]');
    const allToggle = root.querySelector('[data-gfd-strip-all]');

    const update = () => {
      if (!specimen) return;
      let passed = 0;
      checks.forEach((input) => {
        const key = input.dataset.gfdRule;
        const on = input.checked;
        if (on) passed += 1;
        specimen.dataset[`strip${key.charAt(0).toUpperCase()}${key.slice(1)}`] = String(on);
      });

      const copyClean = specimen.dataset.stripCopy === 'true';
      if (titleEl) {
        titleEl.innerHTML = copyClean ? titleEl.dataset.clean : titleEl.dataset.dirty;
      }
      if (copyEl) {
        copyEl.textContent = copyClean ? copyEl.dataset.clean : copyEl.dataset.dirty;
      }
      if (scoreOut) {
        scoreOut.textContent = `${passed} / ${checks.length}`;
      }
      if (allToggle) {
        const allOn = passed === checks.length;
        allToggle.textContent = allOn ? allToggle.dataset.resetLabel : allToggle.dataset.cleanLabel;
      }
    };

    checks.forEach((input) => input.addEventListener('change', update));

    if (allToggle) {
      allToggle.addEventListener('click', () => {
        const allOn = Array.from(checks).every((c) => c.checked);
        checks.forEach((c) => {
          c.checked = !allOn;
        });
        update();
      });
    }

    // Wire tier selectors inside specimen so users can click them
    root.querySelectorAll('[data-gfd-tier-group]').forEach((group) => {
      const buttons = group.querySelectorAll('button');
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          buttons.forEach((b) => b.classList.toggle('is-on', b === btn));
        });
      });
    });

    update();
  });

  /* ── Exhibit 3: Calibrated Motion Micro-Lab ──────────────── */
  document.querySelectorAll('[data-gfd-motion]').forEach((root) => {
    const reduceInput = root.querySelector('[data-gfd-reduce]');
    const stages = root.querySelectorAll('[data-gfd-stage]');

    if (reduceInput) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        reduceInput.checked = true;
        root.dataset.reduced = 'true';
      }
      reduceInput.addEventListener('change', () => {
        root.dataset.reduced = String(reduceInput.checked);
      });
    }

    stages.forEach((stage) => {
      stage.addEventListener('click', () => {
        stage.classList.toggle('is-triggered');
      });
    });
  });

  /* ── Exhibit 4: Interactive Pre-Delivery Checklist ───────── */
  document.querySelectorAll('[data-gfd-audit]').forEach((root) => {
    const inputs = root.querySelectorAll('input[type="checkbox"]');
    const fill = root.querySelector('[data-gfd-audit-fill]');
    const score = root.querySelector('[data-gfd-audit-score]');

    const update = () => {
      let done = 0;
      inputs.forEach((input) => {
        if (input.checked) done += 1;
        input.closest('.gfd-audit-item')?.classList.toggle('is-done', input.checked);
      });
      const pct = inputs.length ? Math.round((done / inputs.length) * 100) : 0;
      if (fill) fill.style.width = `${pct}%`;
      if (score) score.textContent = `${done} / ${inputs.length}`;
    };

    inputs.forEach((input) => input.addEventListener('change', update));
    update();
  });
})();
