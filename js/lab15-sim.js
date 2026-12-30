/**
 * Experiment No. 15 Interactive Insulation Coordination Simulator
 * Models 22 kV Distribution Transformer Protection (IEC 60071-1:2019 / 60071-2:2023):
 *   U_tr = U_pl (Arrester) + L_lead * (di/dt) + I_surge * R_E (simplified effective drop)
 *   PM (%) = ((BIL - U_tr) / U_tr) * 100  (Target >= 20% for lightning impulse!)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab15Sim = (function () {
  const state = {
    bilKv: 125,          // Transformer BIL: 125 / 150 / 170 kV (22 kV standard = 125 kV)
    arresterUr: 21,      // ZnO Arrester rated voltage Ur: 18 / 21 / 24 / 27 kV
    leadLenM: 1.5,       // Total lead length (0.5 - 6.0 m)
    rGroundOhm: 4.5,     // Ground resistance RE from Lab 12 (1 - 25 Ω)
    insU50Kv: 100,       // Insulator U50% from Lab 11 (80 - 140 kV)
    surgeKa: 10,         // Nominal lightning discharge current (5 / 10 / 20 kA)
  };

  let canvas = null;

  // Typical ZnO distribution arrester residual voltage U_pl at 10 kA (8/20 µs)
  function compute() {
    const uplBase = state.arresterUr * 3.35; // ~70 kV for 21 kV arrester at 10 kA
    const uplKv = uplBase * Math.pow(state.surgeKa / 10, 0.14);
    // Inductive lead drop: ~1.0 µH/m, di/dt ~ 5 kA/µs (scaled by surgeKa/10)
    const leadDropKv = state.leadLenM * 1.0 * (state.surgeKa * 0.5);
    // Ground resistance rise (partial coupling fraction)
    const groundRiseKv = state.surgeKa * state.rGroundOhm * 0.25;
    const uTrKv = uplKv + leadDropKv + groundRiseKv;
    const marginPct = ((state.bilKv - uTrKv) / uTrKv) * 100;
    const ok = marginPct >= 20;
    return { uplKv, leadDropKv, groundRiseKv, uTrKv, marginPct, ok };
  }

  function updateUI(info) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l15s_leadVal', `${state.leadLenM.toFixed(1)} m`);
    set('l15s_reVal', `${state.rGroundOhm.toFixed(1)} Ω`);
    set('l15s_u50Val', `${state.insU50Kv} kV`);
    set('l15s_uplVal', `${info.uplKv.toFixed(1)} kV`);
    set('l15s_utrVal', `${info.uTrKv.toFixed(1)} kV`);
    set('l15s_pmVal', `${info.marginPct.toFixed(1)} %`);

    const badge = document.getElementById('l15s_statusBadge');
    if (badge) {
      if (info.ok) {
        badge.textContent = `✓ เหมาะสม (PASS IEC 60071-2: Margin ${info.marginPct.toFixed(1)}% ≥ 20%)`;
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      } else {
        badge.textContent = `⚠ ต้องปรับปรุง! (Margin ${info.marginPct.toFixed(1)}% < 20% — ลดสายต่อ/R_E หรือเพิ่ม BIL)`;
        badge.style.background = '#7f1d1d'; badge.style.color = '#fecaca'; badge.style.borderColor = '#ef4444';
      }
    }

    // Highlight Flowchart decision branch
    const okNode = document.getElementById('l15_fcOk');
    const fixNode = document.getElementById('l15_fcFix');
    if (okNode) okNode.setAttribute('fill', info.ok ? '#166534' : '#e5f3ff');
    if (okNode) okNode.nextElementSibling?.setAttribute('fill', info.ok ? '#ffffff' : '#004f99');
    if (fixNode) fixNode.setAttribute('fill', info.ok ? '#e5f3ff' : '#991b1b');
    if (fixNode) fixNode.nextElementSibling?.setAttribute('fill', info.ok ? '#004f99' : '#ffffff');
  }

  function render() {
    if (!canvas) return;
    const info = compute();
    updateUI(info);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 320);
    const h = Math.max(rect.height || 340, 240);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#07131e';
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 44, right: 26, bottom: 54, left: 60 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const yMax = Math.max(180, state.bilKv * 1.25, info.uTrKv * 1.2);

    const toY = (kv) => pad.top + plotH - (kv / yMax) * plotH;

    // Grid
    ctx.strokeStyle = '#143347'; ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#93c5fd'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let v = 0; v <= yMax; v += 30) {
      const sy = toY(v);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${v}`, pad.left - 8, sy);
    }

    // BIL limit line (dashed green/gold)
    const bilY = toY(state.bilKv);
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pad.left, bilY); ctx.lineTo(pad.left + plotW, bilY); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fde68a'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText(`BIL หม้อแปลง = ${state.bilKv} kV`, pad.left + 6, bilY - 4);

    // Bars
    const bars = [
      { label: 'Arrester\nU_pl', val: info.uplKv, col: '#38bdf8' },
      { label: 'U_tr ที่ขั้วหม้อแปลง\n(U_pl+L·di/dt+IR)', val: info.uTrKv, col: info.ok ? '#22c55e' : '#ef4444' },
      { label: 'ลูกถ้วย 22 kV\nU50% (Lab 11)', val: state.insU50Kv, col: '#a78bfa' },
      { label: 'หม้อแปลง 22 kV\nBIL (IEC)', val: state.bilKv, col: '#fbbf24' },
    ];

    const slotW = plotW / bars.length;
    const barW = Math.min(72, slotW * 0.56);

    bars.forEach((b, i) => {
      const bx = pad.left + slotW * i + (slotW - barW) / 2;
      const by = toY(b.val);
      const bh = pad.top + plotH - by;
      ctx.fillStyle = b.col;
      ctx.fillRect(bx, by, barW, bh);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, barW, bh);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(`${b.val.toFixed(0)} kV`, bx + barW / 2, by - 5);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 10.5px "IBM Plex Sans Thai", sans-serif';
      ctx.textBaseline = 'top';
      b.label.split('\n').forEach((ln, li) => {
        ctx.fillText(ln, bx + barW / 2, pad.top + plotH + 8 + li * 14);
      });
    });

    ctx.strokeStyle = '#38bdf844'; ctx.lineWidth = 1.3;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    ctx.fillStyle = '#dfb751';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`22 kV INSULATION COORDINATION | Protection Margin = ${info.marginPct.toFixed(1)}% (${info.ok ? 'PASS' : 'ADJUST'})`, pad.left, 14);
  }

  function init() {
    canvas = document.getElementById('l15_simCanvas');
    if (!canvas) return;

    const bind = (id, key, isSel) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(isSel ? 'change' : 'input', (e) => { state[key] = Number(e.target.value); render(); });
    };
    bind('l15s_bilSel', 'bilKv', true);
    bind('l15s_urSel', 'arresterUr', true);
    bind('l15s_surgeSel', 'surgeKa', true);
    bind('l15s_leadSlider', 'leadLenM', false);
    bind('l15s_reSlider', 'rGroundOhm', false);
    bind('l15s_u50Slider', 'insU50Kv', false);

    render();
  }

  return { init, compute, render };
})();
