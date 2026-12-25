/**
 * Experiment No. 9 Interactive Impulse Chopper Simulator
 * Models:
 *   - Full Lightning Impulse Wave (1.2/50 µs)
 *   - Front-of-Wave Chopped Impulse (Tc < 1.2 µs, steep collapse + ringing)
 *   - Tail Chopped Impulse (Tc = 2–6 µs typical IEC standard, arrester/gap chop)
 * Displays dashed reference unchopped wave, live Ub, Tc, dV/dt collapse,
 * animated spark flash + Web Audio bang, and 1-click record into Lab 9 table.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab9Sim = (function () {
  const state = {
    mode: 'tail',     // 'full' | 'front' | 'tail'
    u0Kv: 100,        // Supply / charging voltage (20 - 140 kV)
    tcUs: 3.5,        // Chop time Tc (µs)
    gapMm: 25,        // Chopping sphere gap (5 - 40 mm)
    ringing: true,    // Show post-chop damped oscillation
    zoom: 'auto',     // 'full' (0-60 µs) | 'front' (0-8 µs)
    flashAlpha: 0,
  };

  let canvas = null;

  function computeWave() {
    const C1 = 25e-9;
    const C2 = 1200e-12;
    const R1 = 350;
    const R2 = 2400;
    const cEq = (C1 * C2) / (C1 + C2);
    const tau1 = R1 * cEq;
    const tau2 = R2 * (C1 + C2);
    const eta = C1 / (C1 + C2);

    const N = 800;
    const tMaxUs = state.zoom === 'front' ? 8 : 60;
    const dtUs = tMaxUs / N;

    // Normalize against true 1.2/50 peak over 0..100 us
    let rawMax = 0;
    for (let i = 0; i <= 500; i++) {
      const t = (i / 500) * 100e-6;
      const v = Math.exp(-t / tau2) - Math.exp(-t / tau1);
      if (v > rawMax) rawMax = v;
    }
    const peakFullKv = state.u0Kv * eta * rawMax;

    const tc = state.mode === 'full' ? 999 : state.tcUs;
    let ubKv = peakFullKv;
    const fullPts = [];
    const chopPts = [];

    for (let i = 0; i <= N; i++) {
      const tUs = i * dtUs;
      const t = tUs * 1e-6;
      const vNorm = rawMax > 0 ? (Math.exp(-t / tau2) - Math.exp(-t / tau1)) / rawMax : 0;
      const vKv = vNorm * peakFullKv;
      fullPts.push({ tUs, vKv });

      if (tUs <= tc) {
        chopPts.push({ tUs, vKv });
        if (Math.abs(tUs - tc) <= dtUs) ubKv = vKv;
      } else {
        const dtAfter = tUs - tc;
        // Fast collapse (~0.12 µs fall time) + optional damped ringing
        const decay = Math.exp(-dtAfter / 0.08);
        const osc = state.ringing ? 0.22 * Math.exp(-dtAfter / 0.55) * Math.sin(2 * Math.PI * dtAfter / 0.35) : 0;
        chopPts.push({ tUs, vKv: ubKv * (decay - osc) });
      }
    }

    if (state.mode !== 'full') {
      const tSec = tc * 1e-6;
      const vNormAtTc = rawMax > 0 ? (Math.exp(-tSec / tau2) - Math.exp(-tSec / tau1)) / rawMax : 0;
      ubKv = vNormAtTc * peakFullKv;
    }

    const dvdt = state.mode === 'full' ? 0 : ubKv / 0.12; // kV/µs
    return { fullPts, chopPts, peakFullKv, ubKv, tc, tMaxUs, dvdt };
  }

  function updateUI(sim) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l9s_u0Val', `${state.u0Kv} kV`);
    set('l9s_tcVal', state.mode === 'full' ? 'ไม่ตัด' : `${state.tcUs.toFixed(2)} µs`);
    set('l9s_gapVal', `${state.gapMm} mm`);

    set('l9s_ubVal', `${sim.ubKv.toFixed(1)} kV`);
    set('l9s_tbVal', state.mode === 'full' ? 'Full (50 µs)' : `${state.tcUs.toFixed(2)} µs`);
    set('l9s_dvdtVal', state.mode === 'full' ? '—' : `${sim.dvdt.toFixed(0)} kV/µs`);

    const badge = document.getElementById('l9s_statusBadge');
    if (badge) {
      if (state.mode === 'full') {
        badge.textContent = 'FULL WAVE 1.2/50 µs (ไม่เกิดการตัดคลื่น)';
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      } else if (state.mode === 'front') {
        badge.textContent = `⚡ FRONT-OF-WAVE CHOP (Tc = ${state.tcUs.toFixed(2)} µs < 1.2 µs)`;
        badge.style.background = '#7f1d1d'; badge.style.color = '#fecaca'; badge.style.borderColor = '#ef4444';
      } else {
        badge.textContent = `⚡ TAIL CHOP (Tc = ${state.tcUs.toFixed(2)} µs — Arrester / Gap)`;
        badge.style.background = '#78350f'; badge.style.color = '#fde68a'; badge.style.borderColor = '#f59e0b';
      }
    }
  }

  function render() {
    if (!canvas) return;
    const sim = computeWave();
    updateUI(sim);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 320);
    const h = Math.max(rect.height || 320, 240);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#061512';
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 36, right: 24, bottom: 44, left: 58 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;
    const yMax = Math.max(100, sim.peakFullKv * 1.15);
    const yMin = -yMax * 0.25;

    const toX = (tUs) => pad.left + (tUs / sim.tMaxUs) * plotW;
    const toY = (vKv) => pad.top + ((yMax - vKv) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = '#123b32';
    ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const stepT = sim.tMaxUs <= 10 ? 1 : 10;
    for (let t = 0; t <= sim.tMaxUs + 1e-6; t += stepT) {
      const sx = toX(t);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${t}`, sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const yStep = yMax > 120 ? 30 : 25;
    for (let v = 0; v <= yMax; v += yStep) {
      const sy = toY(v);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${Math.round(v)}`, pad.left - 8, sy);
    }
    // Zero line
    const y0 = toY(0);
    ctx.strokeStyle = '#2dd4bf55'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.left, y0); ctx.lineTo(pad.left + plotW, y0); ctx.stroke();

    ctx.strokeStyle = '#1f6150'; ctx.lineWidth = 1.3;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Axis label
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(`เวลา t (µs) — ${state.zoom === 'front' ? 'ซูมช่วงหน้าคลื่น/จุดตัด (0–8 µs)' : 'รูปคลื่นเต็ม (0–60 µs)'}`, pad.left + plotW / 2, h - 4);

    // Dashed full-wave reference when chopping
    if (state.mode !== 'full') {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(148,163,184,0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      sim.fullPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(toX(p.tUs), toY(p.vKv));
        else ctx.lineTo(toX(p.tUs), toY(p.vKv));
      });
      ctx.stroke();
      ctx.restore();
    }

    // Active waveform
    const color = state.mode === 'front' ? '#f87171' : state.mode === 'tail' ? '#fbbf24' : '#34f5c5';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 9 + state.flashAlpha * 14;
    ctx.beginPath();
    sim.chopPts.forEach((p, idx) => {
      const sx = toX(p.tUs), sy = toY(p.vKv);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();

    // Chop point marker
    if (state.mode !== 'full' && sim.tc <= sim.tMaxUs) {
      const cx = toX(sim.tc), cy = toY(sim.ubKv);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(`Chop: ${sim.ubKv.toFixed(1)} kV @ ${sim.tc.toFixed(2)} µs`, Math.min(cx + 8, w - 165), Math.max(cy - 6, pad.top + 14));
    }

    // Flash overlay
    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${state.flashAlpha * 0.25})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.85;
      requestAnimationFrame(render);
    }

    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`CHOPPER | Ub=${sim.ubKv.toFixed(1)} kV | tb=${state.mode === 'full' ? 'FULL' : state.tcUs.toFixed(2) + ' µs'}`, pad.left, 10);
  }

  function init() {
    canvas = document.getElementById('l9_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l9s-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.l9sMode;
        if (state.mode === 'front') {
          state.tcUs = 0.75;
          document.getElementById('l9s_tcSlider').value = '0.75';
          state.zoom = 'front';
        } else if (state.mode === 'tail') {
          state.tcUs = 3.5;
          document.getElementById('l9s_tcSlider').value = '3.5';
          state.zoom = 'front';
        } else {
          state.zoom = 'full';
        }
        document.querySelectorAll('[data-l9s-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('[data-l9s-zoom]').forEach((b) => b.classList.toggle('active', b.dataset.l9sZoom === state.zoom));
        render();
      });
    });

    document.querySelectorAll('[data-l9s-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.zoom = btn.dataset.l9sZoom;
        document.querySelectorAll('[data-l9s-zoom]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    const u0Sl = document.getElementById('l9s_u0Slider');
    const tcSl = document.getElementById('l9s_tcSlider');
    const gapSl = document.getElementById('l9s_gapSlider');
    const ringChk = document.getElementById('l9s_ringChk');

    u0Sl.addEventListener('input', (e) => { state.u0Kv = Number(e.target.value); render(); });
    tcSl.addEventListener('input', (e) => { state.tcUs = Number(e.target.value); if (state.mode === 'full') state.mode = state.tcUs < 1.2 ? 'front' : 'tail'; render(); });
    gapSl.addEventListener('input', (e) => {
      state.gapMm = Number(e.target.value);
      // Couple gap roughly to chop time (smaller gap chops earlier)
      if (state.mode !== 'full') {
        state.tcUs = Number(Math.max(0.4, Math.min(7.5, 0.35 + state.gapMm * 0.14)).toFixed(2));
        tcSl.value = String(state.tcUs);
      }
      render();
    });
    if (ringChk) ringChk.addEventListener('change', (e) => { state.ringing = e.target.checked; render(); });

    document.getElementById('l9s_btnFire').addEventListener('click', () => {
      state.flashAlpha = 1.0;
      if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
      render();
    });

    document.getElementById('l9s_btnRecord').addEventListener('click', () => {
      const sim = computeWave();
      if (window.HVLab.Lab9App && window.HVLab.Lab9App.addSimRow) {
        window.HVLab.Lab9App.addSimRow({
          supplyKv: state.u0Kv.toFixed(1),
          udcV: (state.u0Kv / 1000).toFixed(3),
          udcKv: state.u0Kv.toFixed(1),
          ubKv: sim.ubKv.toFixed(1),
          tbUs: state.mode === 'full' ? 'Full' : state.tcUs.toFixed(2),
        });
      }
    });

    state.zoom = 'front';
    render();
  }

  return { init, render };
})();
