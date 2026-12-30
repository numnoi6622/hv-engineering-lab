/**
 * Reusable Voltage Stepper Control (Push Buttons / Arrows)
 * Upgrades all voltage <input type="range"> controls across Labs 1–11 into
 * precision push-button steppers (◀ / ▶ fine step, ◀◀ / ▶▶ coarse step, press-and-hold)
 * while keeping the underlying <input> element intact so all existing simulator
 * listeners and programmatic `.value` updates continue working seamlessly.
 */
(function () {
  const TARGETS = [
    { id: 'simRegSlider', unit: 'V', fine: 1, coarse: 10 },
    { id: 'l2s_voltSlider', unit: 'kV', fine: 1, coarse: 10 },
    { id: 'fem_voltSlider', unit: 'kV', fine: 1, coarse: 10 },
    { id: 'l4s_voltSlider', unit: 'kV', fine: 1, coarse: 10 },
    { id: 'l5s_voltSlider', unit: 'kV', fine: 1, coarse: 5 },
    { id: 'l7s_acPeakSlider', unit: 'kV', fine: 1, coarse: 5 },
    { id: 'l8s_u0Slider', unit: 'kV', fine: 5, coarse: 10 },
    { id: 'l9s_u0Slider', unit: 'kV', fine: 5, coarse: 10 },
    { id: 'l10s_u0Slider', unit: 'kV', fine: 5, coarse: 10 },
    { id: 'l10s_trigSlider', unit: 'kV', fine: 0.5, coarse: 1 },
    { id: 'l11s_uSlider', unit: 'kV', fine: 1, coarse: 5 },
    { id: 'l14s_voltSlider', unit: 'kV', fine: 1, coarse: 5 },
  ];

  function attachHold(btn, stepFn) {
    let holdTimer = null;
    let repeatTimer = null;

    const stop = () => {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
      if (repeatTimer) { clearInterval(repeatTimer); repeatTimer = null; }
    };

    const start = (e) => {
      if (e.type === 'mousedown' && e.button !== 0) return;
      e.preventDefault();
      stepFn();
      stop();
      holdTimer = setTimeout(() => {
        repeatTimer = setInterval(stepFn, 75);
      }, 320);
    };

    btn.addEventListener('mousedown', start);
    btn.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('mouseup', stop);
    window.addEventListener('touchend', stop);
    btn.addEventListener('mouseleave', stop);
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        stepFn();
      }
    });
  }

  function upgradeSlider(cfg) {
    const slider = document.getElementById(cfg.id);
    if (!slider || slider.dataset.stepperReady === '1') return;
    slider.dataset.stepperReady = '1';

    const min = slider.min !== '' ? Number(slider.min) : 0;
    const max = slider.max !== '' ? Number(slider.max) : 100;
    const baseStep = slider.step && slider.step !== 'any' ? Number(slider.step) : 1;
    const fine = Math.max(baseStep, cfg.fine || baseStep);
    const coarse = Math.max(fine, cfg.coarse || fine * 5);

    // Hide the drag slider visually so users use buttons/arrows instead
    slider.style.display = 'none';

    const bar = document.createElement('div');
    bar.className = 'volt-stepper';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', `ปุ่มเพิ่มลดแรงดัน ${cfg.id}`);

    const mkBtn = (label, title, cls) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `vs-btn ${cls || ''}`;
      b.textContent = label;
      b.title = title;
      return b;
    };

    const btnCoarseDown = mkBtn(`−${coarse}`, `ลดทีละ ${coarse} ${cfg.unit}`, 'vs-coarse');
    const btnFineDown = mkBtn('▼', `ลดทีละ ${fine} ${cfg.unit} (กดค้างได้)`, 'vs-arrow');
    const readout = document.createElement('span');
    readout.className = 'vs-readout';
    const btnFineUp = mkBtn('▲', `เพิ่มทีละ ${fine} ${cfg.unit} (กดค้างได้)`, 'vs-arrow');
    const btnCoarseUp = mkBtn(`+${coarse}`, `เพิ่มทีละ ${coarse} ${cfg.unit}`, 'vs-coarse');

    bar.append(btnCoarseDown, btnFineDown, readout, btnFineUp, btnCoarseUp);
    slider.insertAdjacentElement('afterend', bar);

    const decimals = fine < 1 ? 1 : 0;
    const syncReadout = () => {
      const val = Number(slider.value);
      readout.textContent = `${val.toFixed(decimals)} ${cfg.unit}`;
      btnFineDown.disabled = val <= min + 1e-9;
      btnCoarseDown.disabled = val <= min + 1e-9;
      btnFineUp.disabled = val >= max - 1e-9;
      btnCoarseUp.disabled = val >= max - 1e-9;
    };

    const bump = (delta) => {
      const cur = Number(slider.value);
      const next = Math.max(min, Math.min(max, Math.round((cur + delta) * 1000) / 1000));
      if (Math.abs(next - cur) < 1e-9) return;
      slider.value = String(next);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
      syncReadout();
    };

    attachHold(btnCoarseDown, () => bump(-coarse));
    attachHold(btnFineDown, () => bump(-fine));
    attachHold(btnFineUp, () => bump(fine));
    attachHold(btnCoarseUp, () => bump(coarse));

    // Also allow keyboard Left/Right/Up/Down when focused on the stepper
    bar.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); bump(fine); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); bump(-fine); }
    });

    // Keep readout synced if Auto Ramp or Preset buttons change slider.value
    slider.addEventListener('input', syncReadout);
    slider.addEventListener('change', syncReadout);

    // Light polling fallback only for programmatic .value = X writes (e.g., Auto Ramp)
    setInterval(() => {
      if (slider.offsetParent !== null || bar.offsetParent !== null) syncReadout();
    }, 200);

    syncReadout();
  }

  function init() {
    TARGETS.forEach(upgradeSlider);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 180));
  } else {
    setTimeout(init, 180);
  }
})();
