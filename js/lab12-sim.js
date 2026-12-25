/**
 * Experiment No. 12 Interactive Ground Resistance Simulator
 * Models:
 *   - 3-Pole Fall-of-Potential Curve (62% Rule):
 *     Shows steep rise near E, flat plateau around 61.8% of dC, and sharp rise near H(C)
 *   - Live S(P) stake slider + % error vs true ground resistance
 *   - Single Ground Rod theory calculation: R = (ρ / 2πL) * (ln(4L/a) - 1)
 *   - Clamp-On mode readout (ETCR 2100A+ LCD display)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab12Sim = (function () {
  const state = {
    mode: '3pole',     // '3pole' | 'clamp'
    rTrue: 4.5,        // True earth resistance Ω (0.5 - 25)
    dcMeters: 20,      // Distance E -> H(C) (10 - 40 m)
    spPct: 62,         // Position of S(P) in % of dC (5 - 95)
    rho: 100,          // Soil resistivity Ω·m (20 - 500)
    rodLen: 2.4,       // Ground rod length m (1.5 - 4.0)
  };

  let canvas = null;

  // Classic fall-of-potential shape centered around 61.8%
  function rMeasuredAt(pct, dc) {
    const x = pct / 100;
    const overlap = Math.max(0.2, 20 / dc); // smaller dC gives steeper slope / narrower plateau
    const nearE = -1.6 * Math.exp(-x / 0.085);
    const nearC = 3.4 * Math.exp(-(1 - x) / 0.09);
    const slope = (x - 0.618) * 0.55 * overlap;
    return Math.max(0.2, state.rTrue + nearE * (state.rTrue * 0.45) + nearC * (state.rTrue * 0.42) + slope * state.rTrue * 0.25);
  }

  function calcRodTheory() {
    const a = 0.008; // 16 mm dia rod -> 8 mm radius
    return (state.rho / (2 * Math.PI * state.rodLen)) * (Math.log((4 * state.rodLen) / a) - 1);
  }

  function updateUI(rMeas, rTheory) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    const errPct = ((rMeas - state.rTrue) / state.rTrue) * 100;
    const spM = (state.spPct / 100) * state.dcMeters;

    set('l12s_rTrueVal', `${state.rTrue.toFixed(1)} Ω`);
    set('l12s_dcVal', `${state.dcMeters} m`);
    set('l12s_spVal', `${state.spPct}% (${spM.toFixed(1)} m)`);
    set('l12s_rhoVal', `${state.rho} Ω·m`);
    set('l12s_rodVal', `${state.rodLen.toFixed(1)} m`);

    const disp = state.mode === 'clamp' ? state.rTrue + 0.49 : rMeas;
    set('l12s_measVal', `${disp.toFixed(2)} Ω`);
    set('l12s_errVal', state.mode === 'clamp' ? '+Rs loop' : `${errPct >= 0 ? '+' : ''}${errPct.toFixed(1)} %`);
    set('l12s_theoryVal', `${rTheory.toFixed(2)} Ω`);

    const badge = document.getElementById('l12s_statusBadge');
    if (badge) {
      if (state.mode === 'clamp') {
        badge.textContent = `CLAMP-ON (ETCR 2100A+): วัดรวมลูป Rx + Rs = ${disp.toFixed(2)} Ω`;
        badge.style.background = '#0f2940'; badge.style.color = '#bae6fd'; badge.style.borderColor = '#38bdf8';
      } else if (Math.abs(state.spPct - 62) <= 6 && state.dcMeters >= 15) {
        badge.textContent = `✓ PASS 62% RULE! (Error ${Math.abs(errPct).toFixed(1)}% • อยู่ในย่าน Flat Plateau)`;
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      } else {
        badge.textContent = `⚠ เลื่อนหลัก S(P) เข้าใกล้ 62% ของ dC เพื่อลดความคลาดเคลื่อน`;
        badge.style.background = '#78350f'; badge.style.color = '#fde68a'; badge.style.borderColor = '#f59e0b';
      }
    }
  }

  function render() {
    if (!canvas) return;
    const rMeas = rMeasuredAt(state.spPct, state.dcMeters);
    const rTheory = calcRodTheory();
    updateUI(rMeas, rTheory);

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

    ctx.fillStyle = '#061512';
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 38, right: 26, bottom: 44, left: 56 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    if (state.mode === 'clamp') {
      // Digital Clamp LCD View
      const disp = state.rTrue + 0.49;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      const bw = 300, bh = 130, bx = (w - bw) / 2, by = (h - bh) / 2 - 12;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#9db4a5';
      ctx.fillRect(bx + 24, by + 28, bw - 48, 72);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(`${disp.toFixed(2)} Ω`, bx + bw - 38, by + 65);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ETCR 2100A+ • CLAMP EARTH TESTER', w / 2, by + 16);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '600 12px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(`CT1 เหนี่ยวนำกระแส → CT2 ตรวจจับลูปกราวด์ (Rx ≈ ${state.rTrue.toFixed(1)} Ω + Rs ≈ 0.49 Ω)`, w / 2, by + bh + 28);
      return;
    }

    const yMax = Math.max(10, state.rTrue * 2.1);
    const toX = (pct) => pad.left + (pct / 100) * plotW;
    const toY = (r) => pad.top + ((yMax - r) / yMax) * plotH;

    // 62% Plateau highlight zone
    ctx.fillStyle = 'rgba(34,197,94,0.12)';
    ctx.fillRect(toX(56), pad.top, toX(68) - toX(56), plotH);

    // Grid
    ctx.strokeStyle = '#123b32'; ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let p = 0; p <= 100; p += 10) {
      const sx = toX(p);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${p}%`, sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const rStep = Math.max(1, Math.round(yMax / 5));
    for (let r = 0; r <= yMax; r += rStep) {
      const sy = toY(r);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${r} Ω`, pad.left - 8, sy);
    }

    // True R line
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pad.left, toY(state.rTrue)); ctx.lineTo(pad.left + plotW, toY(state.rTrue)); ctx.stroke();
    ctx.restore();

    // Fall-of-potential curve
    ctx.save();
    ctx.strokeStyle = '#34f5c5'; ctx.lineWidth = 2.8;
    ctx.shadowColor = '#34f5c5'; ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let p = 3; p <= 97; p += 1) {
      const sx = toX(p), sy = toY(Math.min(yMax, rMeasuredAt(p, state.dcMeters)));
      if (p === 3) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    // Current S(P) marker
    const mx = toX(state.spPct), my = toY(Math.min(yMax, rMeas));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = state.spPct > 70 ? 'right' : 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`S(P)=${state.spPct}% → ${rMeas.toFixed(2)} Ω`, state.spPct > 70 ? mx - 10 : mx + 10, Math.max(my - 8, pad.top + 16));

    ctx.strokeStyle = '#1f6150'; ctx.lineWidth = 1.3;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`FALL-OF-POTENTIAL (3-POLE) | True R_E=${state.rTrue.toFixed(1)} Ω | Measured=${rMeas.toFixed(2)} Ω`, pad.left, 10);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(`ตำแหน่งหลักแรงดัน S(P) (% ของระยะ dC = ${state.dcMeters} m) — โซนสีเขียวคือกฎ 62%`, pad.left + plotW / 2, h - 4);
  }

  function init() {
    canvas = document.getElementById('l12_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l12s-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.l12sMode;
        document.querySelectorAll('[data-l12s-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    const bind = (id, key) => {
      document.getElementById(id).addEventListener('input', (e) => { state[key] = Number(e.target.value); render(); });
    };
    bind('l12s_rTrueSlider', 'rTrue');
    bind('l12s_dcSlider', 'dcMeters');
    bind('l12s_spSlider', 'spPct');
    bind('l12s_rhoSlider', 'rho');
    bind('l12s_rodSlider', 'rodLen');

    document.getElementById('l12s_btnRecord').addEventListener('click', () => {
      const rMeas = rMeasuredAt(state.spPct, state.dcMeters);
      if (window.HVLab.Lab12App && window.HVLab.Lab12App.recordMeasurement) {
        if (state.mode === 'clamp') {
          window.HVLab.Lab12App.recordMeasurement('clamp1', (state.rTrue + 0.49).toFixed(2));
        } else {
          window.HVLab.Lab12App.recordMeasurement('pole3', rMeas.toFixed(2));
        }
      }
    });

    render();
  }

  return { init, render };
})();
