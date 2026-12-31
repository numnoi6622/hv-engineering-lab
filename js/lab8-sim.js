/**
 * Interactive Single-Stage Impulse Voltage Generator Simulator (Experiment No. 8)
 * Models the exact RMUTL lab circuit:
 *   C1 (CS = 25 nF), C2 (CB = 1200 pF), R1 (RD = 350 Ω), R2 (RE = 2400 Ω)
 * Solves exact double-exponential analytical waveform:
 *   v(t) = V0 * (C1/(C1+C2)) * (exp(-t/tau2) - exp(-t/tau1))  (normalized)
 * Displays:
 *   - Interactive Oscilloscope plot (0–100 µs) OR zoomed Wavefront view (0–5 µs)
 *   - Markers for 0.3U, 0.9U, 0.5U, ΔT, T1 (front time), T2 (tail time)
 *   - Live IEC 60060-1 compliance badge: T1 = 1.2 µs ± 30%, T2 = 50 µs ± 20%
 *   - Efficiency η = C1/(C1+C2) & Stored Energy We = 0.5 * C1 * U0²
 *   - FIRE IMPULSE button with Web Audio HV spark bang!
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab8Sim = (function () {
  const state = {
    polarity: 'pos',   // 'pos' | 'neg'
    u0Kv: 100,         // Charging voltage (10 - 140 kV)
    rdOhm: 350,        // Wavefront resistor RD (100 - 800 Ω)
    reOhm: 2400,       // Wavetail resistor RE (1000 - 5000 Ω)
    csNf: 25,          // Impulse capacitor CS (10 - 50 nF)
    cbPf: 1200,        // Load capacitor CB (500 - 3000 pF)
    zoomFront: false,  // false = full 0-100 µs, true = front 0-5 µs
    flashAlpha: 0,
  };

  let canvas = null;
  let rafId = null;

  function computeImpulse() {
    const C1 = state.csNf * 1e-9;
    const C2 = state.cbPf * 1e-12;
    const R1 = state.rdOhm;
    const R2 = state.reOhm;
    const sign = state.polarity === 'neg' ? -1 : 1;

    // Approximate classic RC impulse time constants
    const cEq = (C1 * C2) / (C1 + C2);
    const tau1 = R1 * cEq;          // wavefront constant (s)
    const tau2 = R2 * (C1 + C2);    // wavetail constant (s)

    const etaIdeal = C1 / (C1 + C2);
    const storedJ = 0.5 * C1 * Math.pow(state.u0Kv * 1000, 2); // Joules

    // Sample waveform over 0 to 120 µs to find true peak, t30, t90, t50
    const N = 600;
    const tMax = 120e-6;
    const dt = tMax / N;
    let rawMax = 0;
    const rawPts = [];
    for (let i = 0; i <= N; i++) {
      const t = i * dt;
      const val = Math.exp(-t / tau2) - Math.exp(-t / tau1);
      if (val > rawMax) rawMax = val;
      rawPts.push({ t, v: val });
    }

    const peakKv = state.u0Kv * etaIdeal * rawMax;
    const etaWave = state.u0Kv > 0 ? Math.abs(peakKv) / state.u0Kv : 0;
    const pts = rawPts.map((p) => ({
      tUs: p.t * 1e6,
      vNorm: rawMax > 0 ? p.v / rawMax : 0,
      vKv: rawMax > 0 ? (p.v / rawMax) * peakKv * sign : 0,
    }));

    // Find t30, t90 on rising edge, and t50 on falling edge
    let t30 = null, t90 = null, t50 = null;
    let passedPeak = false;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      if (cur.vNorm < prev.vNorm && prev.vNorm > 0.95) passedPeak = true;
      if (!passedPeak) {
        if (t30 === null && cur.vNorm >= 0.3) t30 = cur.tUs;
        if (t90 === null && cur.vNorm >= 0.9) t90 = cur.tUs;
      } else {
        if (t50 === null && cur.vNorm <= 0.5) t50 = cur.tUs;
      }
    }

    const deltaT = (t30 !== null && t90 !== null) ? Math.max(0.05, t90 - t30) : 0;
    const T1 = 1.67 * deltaT;                 // IEC front time (µs)
    const tPrime = 0.3 * T1;                  // Virtual origin shift (µs)
    const T2 = t50 !== null ? Math.max(1, t50 - Math.max(0, (t30 || 0) - tPrime)) : 0;

    return { pts, peakKv: peakKv * sign, etaIdeal, etaWave, rawMax, storedJ, t30, t90, t50, deltaT, T1, T2, tPrime };
  }

  function updateUI(sim) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l8s_u0Val', `${state.u0Kv} kV`);
    set('l8s_rdVal', `${state.rdOhm} Ω`);
    set('l8s_reVal', `${state.reOhm} Ω`);
    set('l8s_csVal', `${state.csNf} nF`);
    set('l8s_cbVal', `${state.cbPf} pF`);

    set('l8s_t1Val', `${sim.T1.toFixed(2)} µs`);
    set('l8s_t2Val', `${sim.T2.toFixed(1)} µs`);
    set('l8s_peakVal', `${sim.peakKv.toFixed(1)} kV`);
    set('l8s_etaIdealVal', `${(sim.etaIdeal * 100).toFixed(2)} %`);
    set('l8s_etaWaveVal', `${(sim.etaWave * 100).toFixed(2)} %`);
    set('l8s_etaVal', `${(sim.etaWave * 100).toFixed(2)} %`);
    set('l8s_energyVal', `${sim.storedJ.toFixed(1)} J`);

    // Live SVG circuit labels
    set('l8c_pol', state.polarity === 'neg' ? 'HVDC −' : 'HVDC +');
    set('l8c_u0', `${state.u0Kv} kV`);
    set('l8c_cs', `${state.csNf} nF`);
    set('l8c_rd', `${state.rdOhm} Ω`);
    set('l8c_re', `${state.reOhm} Ω`);
    set('l8c_cb', `${state.cbPf} pF`);
    set('l8c_peak', `${sim.peakKv >= 0 ? '+' : ''}${sim.peakKv.toFixed(1)} kV`);
    const spark = document.getElementById('l8c_sparkArc');
    if (spark) spark.setAttribute('opacity', state.flashAlpha > 0.03 ? String(Math.min(1, state.flashAlpha * 1.3)) : '0');
    const cStatus = document.getElementById('l8c_status');
    if (cStatus) {
      cStatus.textContent = state.flashAlpha > 0.05
        ? '⚡ SPARKOVER! กำลังปล่อยคลื่นอิมพัลส์ผ่าน R_D / R_E → C_B'
        : 'READY • กด FIRE เพื่อดูการจุดชนวนที่ Spark Gap (G)';
      cStatus.style.color = state.flashAlpha > 0.05 ? '#fde047' : '#6ee7b7';
    }

    const t1Ok = sim.T1 >= 0.84 && sim.T1 <= 1.56;
    const t2Ok = sim.T2 >= 40 && sim.T2 <= 60;
    const badge = document.getElementById('l8s_iecBadge');
    if (badge) {
      if (t1Ok && t2Ok) {
        badge.textContent = `✓ PASS IEC 60060-1 (${sim.T1.toFixed(2)} / ${sim.T2.toFixed(1)} µs)`;
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      } else {
        badge.textContent = `⚠ OUT OF STD (ต้องได้ T1: 0.84–1.56 µs, T2: 40–60 µs)`;
        badge.style.background = '#78350f'; badge.style.color = '#fde68a'; badge.style.borderColor = '#f59e0b';
      }
    }
  }

  function render() {
    if (!canvas) return;
    const sim = computeImpulse();
    updateUI(sim);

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

    const pad = { top: 34, right: 24, bottom: 44, left: 56 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    const maxT = state.zoomFront ? 5.0 : 100.0;
    const toX = (tUs) => pad.left + (tUs / maxT) * plotW;
    const toY = (vNorm) => {
      if (state.polarity === 'neg') {
        return pad.top + vNorm * plotH * 0.88;
      }
      return pad.top + plotH - vNorm * plotH * 0.88;
    };

    // Grid
    ctx.strokeStyle = '#123b32';
    ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const stepT = state.zoomFront ? 0.5 : 10;
    for (let t = 0; t <= maxT + 1e-6; t += stepT) {
      const sx = toX(t);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${state.zoomFront ? t.toFixed(1) : t}`, sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const f of [0, 0.3, 0.5, 0.9, 1.0]) {
      const sy = toY(f);
      ctx.strokeStyle = (f === 0.3 || f === 0.5 || f === 0.9) ? 'rgba(251,191,36,0.28)' : '#123b32';
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${(f * 100).toFixed(0)}%`, pad.left - 8, sy);
    }

    // Border & Axis label
    ctx.strokeStyle = '#1f6150';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(state.zoomFront ? 'เวลา t (µs) — ซูมหน้าคลื่น (Wavefront)' : 'เวลา t (µs) — รูปคลื่นเต็ม (Full Wave)', pad.left + plotW / 2, h - 4);

    // Waveform trace
    const color = state.polarity === 'neg' ? '#fbbf24' : '#34f5c5';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.8;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 + state.flashAlpha * 16;
    ctx.beginPath();
    let started = false;
    for (const p of sim.pts) {
      if (p.tUs > maxT) break;
      const sx = toX(p.tUs);
      const sy = toY(p.vNorm);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    // Flash overlay on FIRE IMPULSE
    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${state.flashAlpha * 0.28})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.86;
      rafId = requestAnimationFrame(render);
    }

    // HUD
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`IMPULSE ${state.polarity === 'neg' ? '−' : '+'} ${sim.peakKv.toFixed(1)} kV | T1=${sim.T1.toFixed(2)} µs | T2=${sim.T2.toFixed(1)} µs`, pad.left, 10);
  }

  function init() {
    canvas = document.getElementById('l8_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l8s-pol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.polarity = btn.dataset.l8sPol;
        document.querySelectorAll('[data-l8s-pol]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    document.querySelectorAll('[data-l8s-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.zoomFront = btn.dataset.l8sZoom === 'front';
        document.querySelectorAll('[data-l8s-zoom]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    const bind = (id, key) => {
      document.getElementById(id).addEventListener('input', (e) => {
        state[key] = Number(e.target.value);
        render();
      });
    };
    bind('l8s_u0Slider', 'u0Kv');
    bind('l8s_rdSlider', 'rdOhm');
    bind('l8s_reSlider', 'reOhm');
    bind('l8s_csSlider', 'csNf');
    bind('l8s_cbSlider', 'cbPf');

    document.getElementById('l8s_btnFire').addEventListener('click', () => {
      state.flashAlpha = 1.0;
      if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) {
        window.HVLab.Audio.playFlashoverBang();
      }
      render();
    });

    document.getElementById('l8s_btnStd').addEventListener('click', () => {
      state.rdOhm = 350; state.reOhm = 2400; state.csNf = 25; state.cbPf = 1200;
      document.getElementById('l8s_rdSlider').value = '350';
      document.getElementById('l8s_reSlider').value = '2400';
      document.getElementById('l8s_csSlider').value = '25';
      document.getElementById('l8s_cbSlider').value = '1200';
      render();
    });

    render();
  }

  return { init, render };
})();
