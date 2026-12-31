/**
 * LAB 0 Interactive Abnormal Scenario & Energy Hazard Simulator
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab0Sim = (function () {
  const LAB0 = window.HVLab.LAB0;
  let activeId = LAB0.scenarios[0].id;
  const solved = {};

  function renderEnergyCalc() {
    const cEl = document.getElementById('l0_capNf');
    const vEl = document.getElementById('l0_voltKv');
    const out = document.getElementById('l0_energyOut');
    const warn = document.getElementById('l0_energyWarn');
    if (!cEl || !vEl || !out) return;
    const cNf = parseFloat(cEl.value) || 0;
    const vKv = parseFloat(vEl.value) || 0;
    const j = 0.5 * (cNf * 1e-9) * Math.pow(vKv * 1000, 2);
    out.textContent = `${j.toFixed(1)} J`;
    if (warn) {
      if (j >= 50) { warn.textContent = '⚠ อันตรายสูงมาก (ถึงชีวิตได้)'; warn.style.color = '#fca5a5'; }
      else if (j >= 10) { warn.textContent = '⚠ อันตรายปานกลาง-สูง (ต้องคลายประจุด้วย ESt.)'; warn.style.color = '#fde68a'; }
      else { warn.textContent = '✓ พลังงานต่ำ (แต่ยังคงต้องคลายประจุทุกครั้ง)'; warn.style.color = '#86efac'; }
    }
  }

  function renderScenario() {
    const sc = LAB0.scenarios.find((s) => s.id === activeId) || LAB0.scenarios[0];
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l0s_title', sc.title);
    set('l0s_desc', sc.desc);
    set('l0s_badge', sc.badge);

    // Lamp indicators
    const setLamp = (id, on, col) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.background = on ? col : '#1e293b';
      el.style.boxShadow = on ? `0 0 12px ${col}` : 'none';
      el.style.opacity = on ? '1' : '0.45';
    };
    setLamp('l0s_lampGreen', sc.lamps.green, '#22c55e');
    setLamp('l0s_lampYellow', sc.lamps.yellow, '#eab308');
    setLamp('l0s_lampRed', sc.lamps.red, '#ef4444');

    const optsWrap = document.getElementById('l0s_options');
    const fb = document.getElementById('l0s_feedback');
    if (fb) fb.style.display = 'none';
    if (!optsWrap) return;

    optsWrap.innerHTML = sc.options.map((o, idx) => `
      <button type="button" class="btn l0s-opt-btn" data-oidx="${idx}" style="justify-content:flex-start;text-align:left;white-space:normal;padding:10px 12px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;">
        ${String.fromCharCode(65 + idx)}. ${o.text}
      </button>
    `).join('');

    optsWrap.querySelectorAll('.l0s-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const o = sc.options[Number(btn.dataset.oidx)];
        if (fb) {
          fb.style.display = 'block';
          fb.textContent = o.feedback;
          fb.style.background = o.ok ? '#14532d' : '#7f1d1d';
          fb.style.color = o.ok ? '#bbf7d0' : '#fecaca';
          fb.style.border = `1px solid ${o.ok ? '#22c55e' : '#ef4444'}`;
        }
        if (o.ok) {
          solved[sc.id] = true;
          const cnt = document.getElementById('l0s_solvedCount');
          if (cnt) cnt.textContent = `ผ่านแล้ว ${Object.keys(solved).length} / ${LAB0.scenarios.length} สถานการณ์`;
        }
      });
    });
  }

  function init() {
    document.querySelectorAll('[data-l0-sc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.l0Sc;
        document.querySelectorAll('[data-l0-sc]').forEach((b) => b.classList.toggle('active', b === btn));
        renderScenario();
      });
    });

    const cEl = document.getElementById('l0_capNf');
    const vEl = document.getElementById('l0_voltKv');
    if (cEl) cEl.addEventListener('input', renderEnergyCalc);
    if (vEl) vEl.addEventListener('input', renderEnergyCalc);

    renderEnergyCalc();
    renderScenario();
  }

  return { init };
})();
