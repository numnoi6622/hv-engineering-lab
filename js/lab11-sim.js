/**
 * Experiment No. 11 Interactive 50% Critical Impulse Flashover (U50%) Simulator
 * Models Gaussian Breakdown Distribution P(U) = 0.5 * (1 + erf((U - U50)/(σ√2)))
 * Supports Positive / Negative impulse polarity, Up-and-Down 10-shot auto sequence,
 * live shot markers (F = Flashover red, N = No flash green), and direct table sync.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab11Sim = (function () {
  const state = {
    polarity: 'neg',   // 'neg' | 'pos'
    testKv: 100,       // Applied test voltage (60 - 150 kV)
    trueU50: 100,      // True U50% of 22 kV Pin-type insulator (ANSI 52-1 = 100 kV)
    sigmaPct: 3,       // Standard deviation σ (%) — IEC typical 3%
    shots: [],         // [{ kv, flash, idx }]
    flashAlpha: 0,
  };

  let canvas = null;

  function erf(x) {
    // Abramowitz & Stegun approximation
    const sign = x >= 0 ? 1 : -1;
    x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return sign * y;
  }

  function probFlash(kv) {
    const u50 = state.polarity === 'neg' ? state.trueU50 * 1.03 : state.trueU50;
    const sigma = u50 * (state.sigmaPct / 100);
    return 0.5 * (1 + erf((kv - u50) / (sigma * Math.SQRT2)));
  }

  function updateUI() {
    const u50 = state.polarity === 'neg' ? state.trueU50 * 1.03 : state.trueU50;
    const sigma = u50 * (state.sigmaPct / 100);
    const u0 = u50 - 3 * sigma;
    const u100 = u50 + 3 * sigma;
    const p = probFlash(state.testKv);

    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l11s_uVal', `${state.testKv} kV`);
    set('l11s_sigmaVal', `${state.sigmaPct.toFixed(1)} %`);
    set('l11s_pVal', `${(p * 100).toFixed(1)} %`);
    set('l11s_u0Val', `${u0.toFixed(1)} kV`);
    set('l11s_u50Val', `${u50.toFixed(1)} kV`);
    set('l11s_u100Val', `${u100.toFixed(1)} kV`);

    const badge = document.getElementById('l11s_statusBadge');
    if (badge) {
      const fCount = state.shots.filter((s) => s.flash).length;
      badge.textContent = `ยิงไปแล้ว ${state.shots.length} ครั้ง (Flashover: ${fCount} / Withstand: ${state.shots.length - fCount}) • ขั้ว${state.polarity === 'neg' ? 'ลบ (−)' : 'บวก (+)'}`;
      badge.style.background = '#0f2940'; badge.style.color = '#bae6fd'; badge.style.borderColor = '#38bdf8';
    }
  }

  function render() {
    if (!canvas) return;
    updateUI();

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

    const pad = { top: 36, right: 26, bottom: 44, left: 56 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    const u50 = state.polarity === 'neg' ? state.trueU50 * 1.03 : state.trueU50;
    const sigma = u50 * (state.sigmaPct / 100);
    const xMin = Math.floor((u50 - 5 * sigma) / 5) * 5;
    const xMax = Math.ceil((u50 + 5 * sigma) / 5) * 5;

    const toX = (kv) => pad.left + ((kv - xMin) / (xMax - xMin)) * plotW;
    const toY = (prob) => pad.top + (1 - prob) * plotH;

    // Grid
    ctx.strokeStyle = '#123b32';
    ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (const p of [0, 0.25, 0.5, 0.75, 1.0]) {
      const sy = toY(p);
      ctx.strokeStyle = p === 0.5 ? 'rgba(251,191,36,0.45)' : '#123b32';
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${Math.round(p * 100)}%`, pad.left - 8, sy);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const xStep = Math.max(2, Math.round((xMax - xMin) / 6));
    for (let kv = xMin; kv <= xMax; kv += xStep) {
      const sx = toX(kv);
      ctx.strokeStyle = '#123b32';
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${kv}`, sx, pad.top + plotH + 6);
    }

    ctx.strokeStyle = '#1f6150'; ctx.lineWidth = 1.4;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Gaussian S-curve
    ctx.save();
    ctx.strokeStyle = state.polarity === 'neg' ? '#38bdf8' : '#34f5c5';
    ctx.lineWidth = 2.8;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const kv = xMin + (i / 160) * (xMax - xMin);
      const sx = toX(kv), sy = toY(probFlash(kv));
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    // U0%, U50%, U100% markers
    [
      { label: 'U0%', kv: u50 - 3 * sigma, col: '#22c55e' },
      { label: 'U50%', kv: u50, col: '#fbbf24' },
      { label: 'U100%', kv: u50 + 3 * sigma, col: '#f87171' },
    ].forEach((m) => {
      const mx = toX(m.kv);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = m.col;
      ctx.beginPath(); ctx.moveTo(mx, pad.top); ctx.lineTo(mx, pad.top + plotH); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = m.col;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(m.label, mx, pad.top - 2);
    });

    // Current testKv vertical cursor
    if (state.testKv >= xMin && state.testKv <= xMax) {
      const cx = toX(state.testKv);
      const cy = toY(probFlash(state.testKv));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
    }

    // Shot dots (F = red top, N = green bottom jittered)
    state.shots.forEach((s) => {
      const clampedKv = Math.max(xMin, Math.min(xMax, s.kv));
      const sx = toX(clampedKv);
      const sy = toY(s.flash ? 0.94 : 0.06);
      ctx.fillStyle = s.flash ? '#ef4444' : '#22c55e';
      ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke();
    });

    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${state.flashAlpha * 0.25})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.85;
      requestAnimationFrame(render);
    }

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('แรงดันทดสอบอิมพัลส์ U (kV) — กราฟความน่าจะเกิดเบรกดาวน์แบบ Gaussian CDF', pad.left + plotW / 2, h - 4);
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`P(Flashover @ ${state.testKv} kV) = ${(probFlash(state.testKv) * 100).toFixed(1)}%`, pad.left, 10);
  }

  function fireShot(kvOverride) {
    const kv = kvOverride !== undefined ? kvOverride : state.testKv;
    const flash = Math.random() < probFlash(kv);
    state.shots.push({ kv, flash, idx: state.shots.length + 1 });
    if (flash) {
      state.flashAlpha = 1.0;
      if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
    }
    if (window.HVLab.Lab11App && window.HVLab.Lab11App.recordShot) {
      window.HVLab.Lab11App.recordShot(state.polarity, kv, flash ? 'F' : 'N');
    }
    render();
    return flash;
  }

  function auto10Shots() {
    state.shots = [];
    if (window.HVLab.Lab11App && window.HVLab.Lab11App.clearPolarityTable) {
      window.HVLab.Lab11App.clearPolarityTable(state.polarity);
    }
    let kv = state.polarity === 'neg' ? 103 : 100;
    const step = 3; // ΔU = 3 kV (≈ 3% of U50%)
    for (let i = 0; i < 10; i++) {
      const flash = Math.random() < probFlash(kv);
      state.shots.push({ kv, flash, idx: i + 1 });
      if (window.HVLab.Lab11App && window.HVLab.Lab11App.recordShot) {
        window.HVLab.Lab11App.recordShot(state.polarity, kv, flash ? 'F' : 'N');
      }
      kv = Math.max(70, Math.min(130, flash ? kv - step : kv + step));
    }
    state.testKv = kv;
    const sl = document.getElementById('l11s_uSlider');
    if (sl) sl.value = String(kv);
    state.flashAlpha = 0.8;
    if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
    render();
  }

  function init() {
    canvas = document.getElementById('l11_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l11s-pol]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.polarity = btn.dataset.l11sPol;
        state.shots = [];
        document.querySelectorAll('[data-l11s-pol]').forEach((b) => b.classList.toggle('active', b === btn));
        render();
      });
    });

    document.getElementById('l11s_uSlider').addEventListener('input', (e) => { state.testKv = Number(e.target.value); render(); });
    document.getElementById('l11s_sigmaSlider').addEventListener('input', (e) => { state.sigmaPct = Number(e.target.value); render(); });
    document.getElementById('l11s_btnFire').addEventListener('click', () => fireShot());
    document.getElementById('l11s_btnAuto').addEventListener('click', auto10Shots);
    const btnReset = document.getElementById('l11s_btnReset');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        state.shots = [];
        state.flashAlpha = 0;
        if (window.HVLab.Lab11App && window.HVLab.Lab11App.clearPolarityTable) {
          window.HVLab.Lab11App.clearPolarityTable(state.polarity);
        }
        render();
      });
    }

    render();
  }

  return { init, render };
})();
