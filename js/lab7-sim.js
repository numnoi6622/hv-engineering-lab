/**
 * Interactive HVDC Half-Wave Rectifier & Tektronix TBS2102 Oscilloscope Ripple Simulator
 * for Experiment No. 7:
 *   - Polarity switch: +HVDC / -HVDC
 *   - Adjustable AC Peak (5-35 kV), Smoothing Capacitor CS (10-100 nF), Load Resistor RL (50-500 MΩ)
 *   - True numerical RC charging/discharging waveform simulation over 50 ms (2.5 cycles at 50 Hz)
 *   - Displays Vmin, Vmax, Vav, Ripple δU (Vp-p), Ripple Factor r (%), Load Current Id (mA)
 *   - 1-click Record directly into Table 7-1 (+DC) or Table 7-2 (-DC)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab7Sim = (function () {
  const CAP_STEPS_NF = [0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1, 1.5, 2, 3, 5, 10, 15, 25, 50];

  const state = {
    polarity: 'pos',   // 'pos' | 'neg'
    acPeakKv: 20,      // 5 - 30 kV
    capNf: 0.5,        // Logarithmic step so ripple difference is dramatically visible!
    loadMohm: 280,     // RL 10 - 500 MΩ (default 280 MΩ)
    phase: 0,
  };

  let canvas = null;
  let rafId = null;
  let onRecordCb = null;

  function simulateWaveform(samples) {
    const f = 50; // 50 Hz
    const w = 2 * Math.PI * f;
    const totalT = 0.05; // 50 ms = 2.5 cycles (5 ms/div * 10 div)
    const dt = totalT / samples;
    const Vp = state.acPeakKv;
    const C = state.capNf * 1e-9;
    const R = state.loadMohm * 1e6;
    const sign = state.polarity === 'neg' ? -1 : 1;

    // Warm up 6 cycles so capacitor reaches steady state
    let vCap = Vp * 0.92;
    const warmSteps = 1200;
    const wDt = 0.02 / 200;
    for (let i = 0; i < warmSteps; i++) {
      const t = i * wDt;
      const vSrc = Vp * Math.sin(w * t);
      if (vSrc > vCap) vCap = vSrc;
      else vCap = vCap * Math.exp(-wDt / (R * C));
    }

    const wave = [];
    const acEnv = [];
    let vMin = Infinity, vMax = -Infinity, sum = 0;

    for (let i = 0; i < samples; i++) {
      const t = i * dt + state.phase * 0.0005;
      const vSrc = Vp * Math.sin(w * t);
      if (vSrc > vCap) vCap = vSrc;
      else vCap = vCap * Math.exp(-dt / (R * C));

      const outV = vCap * sign;
      wave.push(outV);
      acEnv.push(vSrc * sign);
      if (outV < vMin) vMin = outV;
      if (outV > vMax) vMax = outV;
      sum += outV;
    }

    const vAv = sum / samples;
    const deltaU = Math.abs(vMax - vMin);
    const ripplePct = Math.abs(vAv) > 0.01 ? (deltaU / Math.abs(vAv)) * 100 : 0;
    const idMa = (Math.abs(vAv) * 1000) / R * 1000; // mA
    return { wave, acEnv, vMin, vMax, vAv, deltaU, ripplePct, idMa };
  }

  function updateReadouts(sim) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l7s_acPeakVal', `${state.acPeakKv} kV`);
    set('l7s_capVal', `${state.capNf < 1 ? state.capNf.toFixed(2) : state.capNf} nF`);
    set('l7s_loadVal', `${state.loadMohm} MΩ`);
    set('l7s_vmin', `${sim.vMin.toFixed(2)} kV`);
    set('l7s_vmax', `${sim.vMax.toFixed(2)} kV`);
    set('l7s_vav', `${sim.vAv.toFixed(2)} kV`);
    set('l7s_du', `${sim.deltaU.toFixed(2)} kV`);
    set('l7s_ripple', `${sim.ripplePct.toFixed(2)} %`);
    set('l7s_id', `${sim.idMa.toFixed(3)} mA`);

    const rec = document.getElementById('l7s_btnRecord');
    if (rec) {
      rec.textContent = `＋ บันทึกค่าลงตาราง ${state.polarity === 'pos' ? '7-1 (+DC)' : '7-2 (−DC)'}`;
    }
  }

  function drawScope() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 300);
    const h = Math.max(rect.height || 300, 220);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const samples = 220;
    const sim = simulateWaveform(samples);
    updateReadouts(sim);

    // Tektronix-inspired dark phosphor screen
    ctx.fillStyle = '#061512';
    ctx.fillRect(0, 0, w, h);

    // Graticule (10×8 div)
    ctx.strokeStyle = '#123b32';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const x = (w / 10) * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let j = 1; j < 8; j++) {
      const y = (h / 8) * j;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Center 0V axis
    ctx.strokeStyle = '#1f6150';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    const scaleMax = Math.max(40, state.acPeakKv * 1.18);
    const toY = (v) => h / 2 - (v / scaleMax) * (h / 2) * 0.88;

    // Reference AC sine wave (dashed blue)
    ctx.save();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    sim.acEnv.forEach((v, i) => {
      const sx = (i / (samples - 1)) * w;
      const sy = toY(v);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();

    // Main HVDC ripple waveform (glowing phosphor green/yellow)
    ctx.save();
    const traceColor = state.polarity === 'pos' ? '#34f5c5' : '#fbbf24';
    ctx.strokeStyle = traceColor;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = traceColor;
    ctx.shadowBlur = 9;
    ctx.beginPath();
    sim.wave.forEach((v, i) => {
      const sx = (i / (samples - 1)) * w;
      const sy = toY(v);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();

    // Vav line
    const yAv = toY(sim.vAv);
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(0, yAv); ctx.lineTo(w, yAv); ctx.stroke();
    ctx.restore();

    // HUD
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`CH1: HVDC (${state.polarity === 'pos' ? '+' : '−'}) • 5 ms/div • CS=${state.capNf}nF • RL=${state.loadMohm}MΩ`, 10, 8);
    ctx.fillStyle = '#fca5a5';
    ctx.textAlign = 'right';
    ctx.fillText(`Vav = ${sim.vAv.toFixed(2)} kV | r = ${sim.ripplePct.toFixed(2)}%`, w - 10, 8);

    state.phase += 0.35;
    rafId = requestAnimationFrame(drawScope);
  }

  function init(recordCb) {
    onRecordCb = recordCb;
    canvas = document.getElementById('l7_scopeCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l7s-pol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.polarity = btn.dataset.l7sPol;
        document.querySelectorAll('[data-l7s-pol]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    document.getElementById('l7s_acPeakSlider').addEventListener('input', (e) => { state.acPeakKv = Number(e.target.value); });
    const capSlider = document.getElementById('l7s_capSlider');
    capSlider.min = '0';
    capSlider.max = String(CAP_STEPS_NF.length - 1);
    capSlider.step = '1';
    capSlider.value = String(CAP_STEPS_NF.indexOf(state.capNf));
    capSlider.addEventListener('input', (e) => {
      state.capNf = CAP_STEPS_NF[Number(e.target.value)] || 0.5;
    });
    document.querySelectorAll('[data-l7s-cpreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.l7sCpreset);
        state.capNf = val;
        const idx = CAP_STEPS_NF.indexOf(val);
        if (idx !== -1) capSlider.value = String(idx);
      });
    });
    document.getElementById('l7s_loadSlider').addEventListener('input', (e) => { state.loadMohm = Number(e.target.value); });

    document.getElementById('l7s_btnRecord').addEventListener('click', () => {
      const sim = simulateWaveform(220);
      const uIn = ((state.acPeakKv * 1000) / (450 * Math.SQRT2)).toFixed(1);
      if (onRecordCb) {
        onRecordCb(state.polarity, {
          a: uIn,
          b: state.acPeakKv,
          d: sim.vAv.toFixed(2),
          vmin: sim.vMin.toFixed(2),
          vmax: sim.vMax.toFixed(2),
          vav: sim.vAv.toFixed(2),
          f: sim.idMa.toFixed(3),
        });
      }
    });

    if (!rafId) drawScope();
  }

  return { init };
})();
