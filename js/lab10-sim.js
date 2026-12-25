/**
 * Experiment No. 10 Interactive Negative Impulse & Trigatron Trigger Simulator
 * Models:
 *   - Negative Lightning Impulse (−1.2/50 µs, inverted below 0 kV)
 *   - Self-Breakdown vs TU Optical Trigger Sphere (Trigatron)
 *   - Shows breakdown voltage jitter comparison (±8% self vs ±1.5% triggered)
 *   - Interactive firing with flash animation + Web Audio bang + 1-click record
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab10Sim = (function () {
  const state = {
    mode: 'trigatron',   // 'self' | 'trigatron'
    u0Kv: 90,            // Negative charging magnitude (10 - 140 kV)
    gapCm: 2.0,          // Sphere gap spacing (1.0 - 6.0 cm)
    vTrigKv: 8.5,        // Trigger pulse magnitude (4 - 10 kV)
    shots: [],           // History of fired negative peaks for jitter visualization
    flashAlpha: 0,
    lastPeakKv: null,
  };

  let canvas = null;

  function computeWave(uMagKv) {
    const C1 = 25e-9, C2 = 1200e-12, R1 = 350, R2 = 2400;
    const cEq = (C1 * C2) / (C1 + C2);
    const tau1 = R1 * cEq, tau2 = R2 * (C1 + C2);
    const eta = C1 / (C1 + C2);
    const N = 500, tMaxUs = 100;
    let rawMax = 0;
    const raw = [];
    for (let i = 0; i <= N; i++) {
      const tUs = (i / N) * tMaxUs;
      const t = tUs * 1e-6;
      const v = Math.exp(-t / tau2) - Math.exp(-t / tau1);
      if (v > rawMax) rawMax = v;
      raw.push({ tUs, v });
    }
    const peakMagKv = uMagKv * eta * rawMax;
    const pts = raw.map((p) => ({
      tUs: p.tUs,
      vKv: rawMax > 0 ? -(p.v / rawMax) * peakMagKv : 0, // Negative impulse!
    }));
    return { pts, peakKv: -peakMagKv, eta };
  }

  function updateUI(sim) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l10s_u0Val', `−${state.u0Kv} kV`);
    set('l10s_gapVal', `${state.gapCm.toFixed(1)} cm`);
    set('l10s_trigVal', `${state.vTrigKv.toFixed(1)} kV`);

    const last = state.lastPeakKv !== null ? state.lastPeakKv : sim.peakKv;
    set('l10s_peakVal', `${last.toFixed(1)} kV`);
    set('l10s_etaVal', `${(sim.eta * 100).toFixed(1)} %`);
    set('l10s_jitterVal', state.mode === 'trigatron' ? '±1.5% (นิ่ง)' : '±8.0% (แกว่ง)');

    const spark = document.getElementById('l10c_sparkArc');
    if (spark) spark.setAttribute('opacity', state.flashAlpha > 0.03 ? String(Math.min(1, state.flashAlpha * 1.3)) : '0');
    const fiber = document.getElementById('l10c_fiberGlow');
    if (fiber) fiber.setAttribute('opacity', state.mode === 'trigatron' && state.flashAlpha > 0.05 ? '1' : '0.25');

    const badge = document.getElementById('l10s_statusBadge');
    if (badge) {
      if (state.mode === 'trigatron') {
        badge.textContent = `✓ TRIGATRON OPTICAL TRIGGER (Pulse ${state.vTrigKv.toFixed(1)} kV ≤ 10 kV, Steepness ≥ 0.5 kV/ns)`;
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      } else {
        badge.textContent = '⚠ SELF-BREAKDOWN (ไม่มีทริกเกอร์ — ค่าแรงดันเบรกดาวน์มี Jitter สูง)';
        badge.style.background = '#78350f'; badge.style.color = '#fde68a'; badge.style.borderColor = '#f59e0b';
      }
    }
  }

  function render() {
    if (!canvas) return;
    const sim = computeWave(state.u0Kv);
    updateUI(sim);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 320);
    const h = Math.max(rect.height || 300, 220);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#061512';
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 34, right: 24, bottom: 42, left: 60 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const yMin = -Math.max(100, state.u0Kv * 1.15);
    const yMax = 15;

    const toX = (tUs) => pad.left + (tUs / 100) * plotW;
    const toY = (vKv) => pad.top + ((yMax - vKv) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = '#123b32';
    ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let t = 0; t <= 100; t += 10) {
      const sx = toX(t);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${t}`, sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const stepV = yMin < -120 ? 30 : 25;
    for (let v = 0; v >= yMin; v -= stepV) {
      const sy = toY(v);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${v}`, pad.left - 8, sy);
    }

    // Zero line (top axis)
    ctx.strokeStyle = '#38bdf877'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pad.left, toY(0)); ctx.lineTo(pad.left + plotW, toY(0)); ctx.stroke();

    ctx.strokeStyle = '#1f6150'; ctx.lineWidth = 1.3;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Previous shots (ghost traces showing jitter!)
    state.shots.slice(-5).forEach((shotMag, idx) => {
      const ghost = computeWave(shotMag);
      ctx.save();
      ctx.strokeStyle = state.mode === 'trigatron' ? 'rgba(52,245,197,0.22)' : 'rgba(251,191,36,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ghost.pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(toX(p.tUs), toY(p.vKv));
        else ctx.lineTo(toX(p.tUs), toY(p.vKv));
      });
      ctx.stroke();
      ctx.restore();
    });

    // Main negative impulse trace
    const color = state.mode === 'trigatron' ? '#38bdf8' : '#fbbf24';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.7;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 + state.flashAlpha * 14;
    ctx.beginPath();
    sim.pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(toX(p.tUs), toY(p.vKv));
      else ctx.lineTo(toX(p.tUs), toY(p.vKv));
    });
    ctx.stroke();
    ctx.restore();

    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(186,230,253,${state.flashAlpha * 0.25})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.85;
      requestAnimationFrame(render);
    }

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const lbl = state.mode === 'trigatron' ? 'TU TRIGATRON' : 'SELF-BREAKDOWN';
    ctx.fillText(`NEGATIVE IMPULSE (−1.2/50 µs) | ${lbl} | Peak=${(state.lastPeakKv ?? sim.peakKv).toFixed(1)} kV`, pad.left, 10);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('เวลา t (µs) — รูปคลื่นอิมพัลส์ขั้วลบ (Inverted Below 0 kV)', pad.left + plotW / 2, h - 4);
  }

  function fire() {
    const jitterPct = state.mode === 'trigatron' ? 0.015 : 0.08;
    const factor = 1 + (Math.random() * 2 - 1) * jitterPct;
    const shotU0 = state.u0Kv * factor;
    state.shots.push(shotU0);
    if (state.shots.length > 6) state.shots.shift();
    state.lastPeakKv = computeWave(shotU0).peakKv;
    state.flashAlpha = 1.0;
    if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
    render();
  }

  function init() {
    canvas = document.getElementById('l10_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l10s-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.l10sMode;
        state.shots = [];
        state.lastPeakKv = null;
        document.querySelectorAll('[data-l10s-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    document.getElementById('l10s_u0Slider').addEventListener('input', (e) => { state.u0Kv = Number(e.target.value); state.lastPeakKv = null; render(); });
    document.getElementById('l10s_gapSlider').addEventListener('input', (e) => { state.gapCm = Number(e.target.value); render(); });
    document.getElementById('l10s_trigSlider').addEventListener('input', (e) => { state.vTrigKv = Number(e.target.value); render(); });
    document.getElementById('l10s_btnFire').addEventListener('click', fire);
    document.getElementById('l10s_btnClear').addEventListener('click', () => { state.shots = []; state.lastPeakKv = null; render(); });

    render();
  }

  return { init, render };
})();
