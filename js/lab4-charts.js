/**
 * Lab 4 Extension: 3-Pressure Readout (P_abs = P_atm + P_gauge)
 * & Interactive Paschen / Dielectric Strength Comparison Charts
 *   1. Breakdown Voltage (V_bd) vs Absolute Pressure (P_abs, kPa)
 *   2. Breakdown Voltage (V_bd) vs pd (kPa·cm) — Paschen's Law
 *   3. Dielectric Strength (E_bd = V_bd/d, kV/mm) vs Absolute Pressure (P_abs)
 * Compares Sphere, Plate, and Point electrodes + notes Paschen's Law scope.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab4Charts = (function () {
  const state = {
    chartMode: 'v_vs_p', // 'v_vs_p' | 'paschen' | 'e_vs_p'
    pAtmKpa: 97.6,       // RMUTL Chiang Rai (~732 mmHg ≈ 97.6 kPa)
    activeMedium: 'oil',
  };

  let canvas = null;

  function getGaugeInfo() {
    if (state.activeMedium === 'vacuum') {
      const sel = document.getElementById('l4s_vacBarSel');
      const inHg = sel ? parseFloat(sel.value) : -20;
      const kpa = inHg * 3.38639; // Exact: 1 inHg = 3.38639 kPa
      return { kpa, label: `${inHg} inHg` };
    }
    if (state.activeMedium === 'compressed') {
      const sel = document.getElementById('l4s_compBarSel');
      const psi = sel ? parseFloat(sel.value) : 20;
      const kpa = psi * 6.89476; // Exact: 1 psi = 6.89476 kPa
      return { kpa, label: `${psi >= 0 ? '+' : ''}${psi} psi` };
    }
    return { kpa: 0, label: '0 (บรรยากาศ)' };
  }

  function updatePressureReadout() {
    const g = getGaugeInfo();
    const pAbs = Math.max(0.1, state.pAtmKpa + g.kpa);
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l4p_gaugeVal', `${g.label} (${g.kpa >= 0 ? '+' : ''}${g.kpa.toFixed(1)} kPa)`);
    set('l4p_atmVal', `${state.pAtmKpa.toFixed(1)} kPa`);
    set('l4p_absVal', `${pAbs.toFixed(1)} kPa (${(pAbs / 6.89476).toFixed(1)} psia)`);
    return { pGauge: g.kpa, pAbs };
  }

  // Model V_bd(pAbs_kPa, elec, dCm=1.0) in kV peak for air
  function modelVbdAir(pAbsKpa, elec, dCm) {
    const pd = pAbsKpa * dCm; // kPa·cm
    const elecFactor = { plate: 1.08, sphere: 1.0, point: 0.56 }[elec] || 1.0;
    // Standard atmospheric anchor: p=101.3 kPa, d=1 cm -> 31.7 kV for sphere
    const vBase = 31.7 * Math.pow(Math.max(0.05, pd / 101.3), 0.78);
    return vBase * elecFactor;
  }

  function render() {
    const { pAbs } = updatePressureReadout();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 320);
    const h = Math.max(rect.height || 260, 220);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#07131e';
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 38, right: 26, bottom: 44, left: 60 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    const dCm = state.activeMedium === 'oil'
      ? parseFloat(document.getElementById('l4s_oilGapSel')?.value || '0.4')
      : parseFloat(document.getElementById('l4s_airGapSlider')?.value || '1.0');

    const xMax = state.chartMode === 'paschen' ? 600 : 500;
    const xMin = 10;
    const yMax = state.chartMode === 'e_vs_p' ? 14 : 130;

    const toX = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
    const toY = (y) => pad.top + ((yMax - y) / yMax) * plotH;

    // Grid
    ctx.strokeStyle = '#143347'; ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let i = 0; i <= 5; i++) {
      const xv = xMin + (i / 5) * (xMax - xMin);
      const sx = toX(xv);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${Math.round(xv)}`, sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const yv = (i / 4) * yMax;
      const sy = toY(yv);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(state.chartMode === 'e_vs_p' ? yv.toFixed(1) : `${Math.round(yv)}`, pad.left - 8, sy);
    }

    // Curves for Plate, Sphere, Point
    const series = [
      { key: 'plate', label: 'Plate', col: '#34f5c5' },
      { key: 'sphere', label: 'Sphere', col: '#38bdf8' },
      { key: 'point', label: 'Point', col: '#f87171' },
    ];

    series.forEach((s) => {
      ctx.save();
      ctx.strokeStyle = s.col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const xv = xMin + (i / 80) * (xMax - xMin);
        const pVal = state.chartMode === 'paschen' ? xv / dCm : xv;
        const vBd = modelVbdAir(pVal, s.key, dCm);
        const yv = state.chartMode === 'e_vs_p' ? vBd / (dCm * 10) : vBd;
        const sx = toX(xv);
        const sy = toY(Math.min(yMax, yv));
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    });

    // Live operating point marker (for current P_abs)
    const curX = state.chartMode === 'paschen' ? pAbs * dCm : pAbs;
    if (curX >= xMin && curX <= xMax) {
      const mx = toX(curX);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(mx, pad.top); ctx.lineTo(mx, pad.top + plotH); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = curX > xMax * 0.72 ? 'right' : 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`ปัจจุบัน ${Math.round(curX)}`, curX > xMax * 0.72 ? mx - 5 : mx + 5, pad.top + 4);
    }

    // Legend
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    let lx = pad.left + plotW - 4;
    series.slice().reverse().forEach((s) => {
      ctx.fillStyle = s.col;
      ctx.fillText(`● ${s.label}`, lx, 12);
      lx -= 72;
    });

    ctx.strokeStyle = '#38bdf844'; ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Titles
    const titles = {
      v_vs_p: 'Breakdown Voltage (kV) vs P_abs (kPa)',
      paschen: "Paschen's Law: V_bd (kV) vs p·d (kPa·cm)",
      e_vs_p: 'Dielectric Strength E_bd (kV/mm) vs P_abs (kPa)',
    };
    const xLabels = {
      v_vs_p: 'ความดันสัมบูรณ์ P_abs (kPa) = P_atm + P_gauge',
      paschen: 'ผลคูณความดัน × ระยะแกป pd (kPa·cm) — ไม่รวมย่าน Paschen minimum (~0.1 kPa·cm)',
      e_vs_p: 'ความดันสัมบูรณ์ P_abs (kPa)',
    };
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(titles[state.chartMode], pad.left, 11);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 10.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(xLabels[state.chartMode], pad.left + plotW / 2, h - 4);
  }

  function init() {
    canvas = document.getElementById('l4_paschenCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l4p-chart]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartMode = btn.dataset.l4pChart;
        document.querySelectorAll('[data-l4p-chart]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    document.querySelectorAll('[data-l4s-medium]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeMedium = btn.dataset.l4sMedium;
        render();
      });
    });

    const pAtmIn = document.getElementById('l4s_pAtmInput');
    if (pAtmIn) {
      pAtmIn.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        if (!Number.isNaN(v) && v >= 50 && v <= 120) {
          state.pAtmKpa = v;
          render();
        }
      });
    }

    ['l4s_oilGapSel', 'l4s_vacBarSel', 'l4s_compBarSel'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', render);
    });
    const airGapSl = document.getElementById('l4s_airGapSlider');
    if (airGapSl) airGapSl.addEventListener('input', render);

    render();
  }

  return { init, render };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab4Charts) window.HVLab.Lab4Charts.init();
});
