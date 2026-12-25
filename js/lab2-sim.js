/**
 * Experiment No. 2 Interactive Sphere Gap Flashover Simulator (IEC 60052)
 * - Glossy 3D-shaded vertical sphere gap (D = 10 / 12.5 / 15 / 25 cm)
 * - Adjustable gap d = 0.2 – 6.0 cm (matches Table 6.1 dropdown)
 * - Live atmospheric correction from Lab 2 env inputs (b, t, RH) -> δ, kd, U_corrected
 * - Animated corona glow + jagged spark arc + Web Audio flashover bang
 * - Auto Ramp button & arrow-button voltage control (via volt-stepper.js)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab2Sim = (function () {
  const state = {
    diamKey: 'd15',     // 'd10' | 'd12_5' | 'd15' | 'd25'
    gapCm: 2.0,         // 0.2 - 6.0 cm
    uPeakKv: 0,         // Applied AC peak voltage (0 - 180 kV)
    flashing: false,
    flashAlpha: 0,
    lastFlashKv: null,
    rampTimer: null,
  };

  let canvas = null;
  let rafId = null;

  function getEnv() {
    const t = parseFloat(document.getElementById('l2_envTemp')?.value ?? '29.5');
    const b = parseFloat(document.getElementById('l2_envPressure')?.value ?? '732');
    const rh = parseFloat(document.getElementById('l2_envRh')?.value ?? '62');
    const delta = (b / 760) * (293 / (273 + t));
    // Standard IEC 60052 kd interpolation
    let kd = delta;
    if (window.HVLab.LAB2 && typeof window.HVLab.LAB2.getKd === 'function') {
      kd = window.HVLab.LAB2.getKd(delta);
    } else if (delta > 0 && delta < 1.15) {
      kd = Math.pow(delta, 0.96);
    }
    return { t, b, rh, delta, kd };
  }

  function getUbnStd() {
    const L2 = window.HVLab.LAB2;
    if (L2 && typeof L2.getUbnForGap === 'function') {
      return L2.getUbnForGap(state.gapCm, state.diamKey) || 59.0;
    }
    return 30 * state.gapCm;
  }

  function computeThreshold() {
    const env = getEnv();
    const uStd = getUbnStd();
    const uCorr = uStd * env.kd;
    return { env, uStd, uCorr };
  }

  function updateUI(info) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    const uRms = state.uPeakKv / Math.SQRT2;
    set('l2s_gapVal', `${state.gapCm.toFixed(1)} cm`);
    set('l2s_uPeakVal', `${state.uPeakKv.toFixed(1)} kV`);
    set('l2s_uRmsVal', `${uRms.toFixed(1)} kV`);
    set('l2s_uStdVal', `${info.uStd.toFixed(1)} kV`);
    set('l2s_kdVal', `${info.env.kd.toFixed(4)}`);
    set('l2s_uCorrVal', `${info.uCorr.toFixed(1)} kV`);

    const badge = document.getElementById('l2s_statusBadge');
    if (badge) {
      const ratio = info.uCorr > 0 ? state.uPeakKv / info.uCorr : 0;
      if (state.flashing || state.uPeakKv >= info.uCorr) {
        badge.textContent = `⚡ FLASHOVER! ที่ ${state.uPeakKv.toFixed(1)} kV peak (${uRms.toFixed(1)} kV rms) • เทียบ U_bn×kd = ${info.uCorr.toFixed(1)} kV`;
        badge.style.background = '#7f1d1d'; badge.style.color = '#fecaca'; badge.style.borderColor = '#ef4444';
      } else if (ratio >= 0.8) {
        badge.textContent = `⚠ ใกล้เบรกดาวน์ (${(ratio * 100).toFixed(0)}%) — เริ่มมีโคโรน่าที่ผิวทรงกลม`;
        badge.style.background = '#78350f'; badge.style.color = '#fde68a'; badge.style.borderColor = '#f59e0b';
      } else {
        badge.textContent = `พร้อมทดสอบ (${(ratio * 100).toFixed(0)}% ของแรงดันเบรกดาวน์ ${info.uCorr.toFixed(1)} kV)`;
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      }
    }
  }

  function triggerFlashover(uAtFlash) {
    state.flashing = true;
    state.flashAlpha = 1.0;
    state.lastFlashKv = uAtFlash;
    if (state.rampTimer) { clearInterval(state.rampTimer); state.rampTimer = null; }
    if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) {
      window.HVLab.Audio.playFlashoverBang();
    }
  }

  function render() {
    if (!canvas) return;
    const info = computeThreshold();
    updateUI(info);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 560, 320);
    const h = Math.max(rect.height || 340, 260);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dark HV lab chamber background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#07131e');
    bg.addColorStop(1, '#0d1f2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle floor plate
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, h - 28, w, 28);
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, h - 28); ctx.lineTo(w, h - 28); ctx.stroke();

    const cx = w / 2;
    const diamScale = state.diamKey === 'd10' ? 42 : state.diamKey === 'd12_5' ? 46 : state.diamKey === 'd25' ? 58 : 50;
    const r = diamScale;
    const gapPx = 18 + (state.gapCm / 6.0) * 92; // scaled gap spacing

    const botCenterY = h - 56 - r;
    const topCenterY = botCenterY - 2 * r - gapPx;

    // Support shanks
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - 8, 0, 16, Math.max(0, topCenterY - r + 4));
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 8, botCenterY + r - 4, 16, h - 28 - (botCenterY + r - 4));

    // Corona glow near threshold
    const ratio = info.uCorr > 0 ? state.uPeakKv / info.uCorr : 0;
    if (ratio > 0.72 && !state.flashing) {
      const a = Math.min(0.65, (ratio - 0.72) * 2.0);
      const glow = ctx.createRadialGradient(cx, topCenterY + r + gapPx / 2, 4, cx, topCenterY + r + gapPx / 2, gapPx * 0.9 + 20);
      glow.addColorStop(0, `rgba(125,211,252,${a})`);
      glow.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, topCenterY + r + gapPx / 2, gapPx * 0.9 + 20, 0, Math.PI * 2); ctx.fill();
    }

    // Draw glossy metallic sphere helper
    const drawSphere = (sy, label, colTop) => {
      const g = ctx.createRadialGradient(cx - r * 0.32, sy - r * 0.32, r * 0.1, cx, sy, r);
      g.addColorStop(0, '#f8fafc');
      g.addColorStop(0.35, colTop);
      g.addColorStop(0.85, '#334155');
      g.addColorStop(1, '#0f172a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, sy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.2; ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, sy + 2);
    };

    drawSphere(topCenterY, 'HV AC', '#cbd5e1');
    drawSphere(botCenterY, 'EARTH', '#94a3b8');

    // Gap dimension ruler
    const y1 = topCenterY + r;
    const y2 = botCenterY - r;
    const rx = cx + r + 26;
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(rx, y1); ctx.lineTo(rx, y2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx - 5, y1); ctx.lineTo(rx + 5, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx - 5, y2); ctx.lineTo(rx + 5, y2); ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`d = ${state.gapCm.toFixed(1)} cm`, rx + 10, (y1 + y2) / 2);

    // Jagged Spark Arc on Flashover!
    if (state.flashAlpha > 0.03) {
      ctx.save();
      const segs = 10;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const ty = y1 + (i / segs) * (y2 - y1);
        const jitter = (i === 0 || i === segs) ? 0 : (Math.random() * 2 - 1) * 14;
        pts.push([cx + jitter, ty]);
      }
      ctx.strokeStyle = `rgba(56,189,248,${state.flashAlpha * 0.7})`;
      ctx.lineWidth = 9;
      ctx.beginPath(); pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py))); ctx.stroke();

      ctx.strokeStyle = `rgba(255,255,255,${state.flashAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py))); ctx.stroke();

      ctx.fillStyle = `rgba(224,242,254,${state.flashAlpha * 0.16})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      state.flashAlpha *= 0.88;
      if (state.flashAlpha <= 0.03) {
        state.flashAlpha = 0;
        state.flashing = false;
      } else {
        rafId = requestAnimationFrame(render);
      }
    }

    // HUD Header
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const dLabel = state.diamKey.replace('d', '').replace('_', '.');
    ctx.fillText(`IEC 60052 SPHERE GAP (D=${dLabel} cm) | δ=${info.env.delta.toFixed(3)} | kd=${info.env.kd.toFixed(3)}`, 14, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(`Target U_corr = ${info.uCorr.toFixed(1)} kV peak (${(info.uCorr / Math.SQRT2).toFixed(1)} kV rms)`, 14, 30);
  }

  function startAutoRamp() {
    if (state.rampTimer) { clearInterval(state.rampTimer); state.rampTimer = null; return; }
    state.flashing = false;
    state.flashAlpha = 0;
    state.uPeakKv = 0;
    const slider = document.getElementById('l2s_voltSlider');
    state.rampTimer = setInterval(() => {
      const info = computeThreshold();
      state.uPeakKv = Math.min(180, state.uPeakKv + 1.5);
      if (slider) slider.value = String(Math.round(state.uPeakKv));
      if (state.uPeakKv >= info.uCorr * (0.985 + Math.random() * 0.03)) {
        triggerFlashover(state.uPeakKv);
      }
      render();
    }, 65);
  }

  function init() {
    canvas = document.getElementById('l2_simCanvas');
    if (!canvas) return;

    const diamSel = document.getElementById('l2s_diamSel');
    if (diamSel) diamSel.addEventListener('change', (e) => { state.diamKey = e.target.value; state.flashing = false; render(); });

    const gapSl = document.getElementById('l2s_gapSlider');
    if (gapSl) gapSl.addEventListener('input', (e) => {
      state.gapCm = Number(e.target.value);
      state.flashing = false;
      render();
    });

    const vSl = document.getElementById('l2s_voltSlider');
    if (vSl) vSl.addEventListener('input', (e) => {
      state.uPeakKv = Number(e.target.value);
      const info = computeThreshold();
      if (state.uPeakKv >= info.uCorr && !state.flashing) {
        triggerFlashover(state.uPeakKv);
      } else if (state.uPeakKv < info.uCorr * 0.96) {
        state.flashing = false;
      }
      render();
    });

    // Re-render automatically if Lab 2 env inputs change
    ['l2_envTemp', 'l2_envPressure', 'l2_envRh'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', render);
    });

    const btnRamp = document.getElementById('l2s_btnRamp');
    if (btnRamp) btnRamp.addEventListener('click', startAutoRamp);

    const btnReset = document.getElementById('l2s_btnReset');
    if (btnReset) btnReset.addEventListener('click', () => {
      if (state.rampTimer) { clearInterval(state.rampTimer); state.rampTimer = null; }
      state.uPeakKv = 0; state.flashing = false; state.flashAlpha = 0;
      if (vSl) vSl.value = '0';
      render();
    });

    render();
  }

  return { init, render };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab2Sim) window.HVLab.Lab2Sim.init();
});
