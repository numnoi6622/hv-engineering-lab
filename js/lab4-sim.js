/**
 * Interactive Dielectric Breakdown Chamber Simulator for Experiment No. 4
 * Supports:
 *   - 3 Dielectric Media: Transformer Oil, Vacuum, Compressed Air
 *   - 2 Power Sources: HVAC (50 Hz Sine) & HVDC (Direct Current)
 *   - 3 Electrode Types: Sphere, Plate, Point
 * Renders live animated vessel, electric field stress, corona discharge, jagged sparkover arc,
 * mini waveform scope, pressure gauge / gap ruler, and 1-click record into Tables 6.1 - 6.3.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab4Sim = (function () {
  const state = {
    medium: 'oil',        // 'oil' | 'vacuum' | 'compressed'
    source: 'hvac',       // 'hvac' | 'hvdc'
    electrode: 'sphere',  // 'sphere' | 'plate' | 'point'
    voltageKv: 0,         // Applied test voltage (0 - 120 kV peak)
    oilGapCm: 0.4,        // 0.2, 0.4, 0.6, 0.8 cm
    airGapCm: 1.0,        // 0.2 - 5.0 cm (step 0.2) for vacuum & compressed air
    vacBar: -20,          // -30, -20, -10, 0 inHg
    compBar: 20,          // 0, 10, 20, 30 psi
    ramping: false,
    breakdownTriggered: false,
    lastBreakdownKv: null,
    phase: 0,
    particles: [],
  };

  let canvas = null;
  let rafId = null;
  let onRecordCb = null;

  // Initialize drifting particles inside vessel
  for (let i = 0; i < 42; i++) {
    state.particles.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0025,
      vy: (Math.random() - 0.5) * 0.003,
      r: 1.5 + Math.random() * 2.5,
    });
  }

  /**
   * Physics-informed breakdown voltage model (kV peak)
   * Anchored to realistic high-voltage lab values matching Tables 6.1 - 6.3
   */
  function calcBreakdownKv() {
    const elecFactor = { plate: 1.08, sphere: 1.0, point: 0.64 }[state.electrode] || 1.0;
    const srcFactor = state.source === 'hvdc'
      ? (state.electrode === 'point' ? 1.14 : 1.09)
      : 1.0;

    let baseKv = 32;
    if (state.medium === 'oil') {
      // Nonlinear oil volume effect for d = 0.2 - 0.8 cm
      const d = state.oilGapCm; // cm
      baseKv = 76 * Math.pow(d, 0.72); // 0.2->23.9, 0.4->39.3, 0.6->52.6, 0.8->64.7 kV
    } else if (state.medium === 'vacuum') {
      // Lower pressure (more negative inHg) -> higher dielectric strength; scales with gap d
      const absVac = Math.abs(state.vacBar); // 0 to 30
      baseKv = (31.7 + absVac * 1.08) * Math.pow(state.airGapCm, 0.85);
    } else if (state.medium === 'compressed') {
      // Paschen-like increase with pressure 0 to 30 psi and gap d
      baseKv = (31.7 + state.compBar * 1.82) * Math.pow(state.airGapCm, 0.85);
    }

    return Math.round(baseKv * elecFactor * srcFactor * 10) / 10;
  }

  function getCurrentGapMm() {
    return state.medium === 'oil' ? state.oilGapCm * 10 : state.airGapCm * 10;
  }

  function updateUI() {
    const uBd = calcBreakdownKv();
    const gapMm = getCurrentGapMm();
    const eStress = state.voltageKv / gapMm;
    const ratio = uBd > 0 ? state.voltageKv / uBd : 0;

    const setEl = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    setEl('l4s_voltVal', `${state.voltageKv.toFixed(1)} kV`);
    setEl('l4s_ubdVal', `${uBd.toFixed(1)} kV`);
    setEl('l4s_ebVal', `${(uBd / gapMm).toFixed(2)} kV/mm`);
    setEl('l4s_stressVal', `${eStress.toFixed(2)} kV/mm`);
    setEl('l4s_airGapVal', `${state.airGapCm.toFixed(1)} cm`);

    const vSlider = document.getElementById('l4s_voltSlider');
    if (vSlider) vSlider.value = String(state.voltageKv);

    // Medium parameter control visibility
    document.getElementById('l4s_oilCtrl').style.display = state.medium === 'oil' ? 'block' : 'none';
    document.getElementById('l4s_vacCtrl').style.display = state.medium === 'vacuum' ? 'block' : 'none';
    document.getElementById('l4s_compCtrl').style.display = state.medium === 'compressed' ? 'block' : 'none';
    const airGapCtrl = document.getElementById('l4s_airGapCtrl');
    if (airGapCtrl) airGapCtrl.style.display = state.medium === 'oil' ? 'none' : 'block';

    const status = document.getElementById('l4s_statusBadge');
    if (status) {
      if (state.voltageKv >= uBd) {
        state.breakdownTriggered = true;
        state.lastBreakdownKv = uBd;
        status.textContent = `⚡ BREAKDOWN! เกิดวาบไฟเบรกดาวน์ที่ ${uBd.toFixed(1)} kV`;
        status.style.background = '#7f1d1d';
        status.style.color = '#fecaca';
        status.style.borderColor = '#ef4444';
      } else if (ratio >= 0.72) {
        state.breakdownTriggered = false;
        status.textContent = state.electrode === 'point'
          ? '✦ CORONA DISCHARGE (เกิดโคโรนาที่ปลายเข็มก่อนเบรกดาวน์)'
          : '⚠ HIGH STRESS (ใกล้ถึงแรงดันเบรกดาวน์แล้ว)';
        status.style.background = '#78350f';
        status.style.color = '#fde68a';
        status.style.borderColor = '#f59e0b';
      } else {
        state.breakdownTriggered = false;
        status.textContent = '✓ INSULATION WITHSTAND (ฉนวนทนแรงดันได้ปกติ)';
        status.style.background = '#14532d';
        status.style.color = '#bbf7d0';
        status.style.borderColor = '#22c55e';
      }
    }

    const rampBtn = document.getElementById('l4s_btnAutoRamp');
    if (rampBtn) rampBtn.textContent = state.ramping ? '⏹ หยุดเพิ่มแรงดัน' : '⚡ เพิ่มแรงดันอัตโนมัติ (Auto Ramp)';

    const recBtn = document.getElementById('l4s_btnRecord');
    if (recBtn) {
      const mLabel = state.medium === 'oil'
        ? `6.1 น้ำมัน (${state.oilGapCm} cm)`
        : state.medium === 'vacuum'
          ? `6.2 สุญญากาศ (${state.vacBar} inHg)`
          : `6.3 อากาศอัด (${state.compBar} psi)`;
      recBtn.textContent = `＋ บันทึก ${uBd.toFixed(1)} kV ลง ${mLabel}`;
    }
  }

  function drawArc(ctx, x1, y1, x2, y2, intensity) {
    const segs = 12;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
    ctx.lineWidth = 3.2 * intensity;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const jitter = (Math.random() - 0.5) * 24;
      ctx.lineTo(x1 + (x2 - x1) * t + jitter, y1 + (y2 - y1) * t);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Hot white core
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame() {
    if (!canvas) return;
    if (state.ramping) {
      const uBd = calcBreakdownKv();
      state.voltageKv = Math.min(120, state.voltageKv + 0.55);
      if (state.voltageKv >= uBd) {
        state.voltageKv = uBd;
        state.ramping = false;
      }
      updateUI();
    }

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 320);
    const h = Math.max(rect.height || 360, 280);

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background lab bay
    ctx.fillStyle = '#0b1424';
    ctx.fillRect(0, 0, w, h);

    // Test Chamber box
    const chX = w * 0.16;
    const chY = 44;
    const chW = w * 0.56;
    const chH = h - 74;

    // Chamber medium fill
    if (state.medium === 'oil') {
      const grad = ctx.createLinearGradient(chX, chY, chX, chY + chH);
      grad.addColorStop(0, 'rgba(217, 155, 22, 0.38)');
      grad.addColorStop(1, 'rgba(146, 94, 12, 0.58)');
      ctx.fillStyle = grad;
    } else if (state.medium === 'vacuum') {
      const grad = ctx.createLinearGradient(chX, chY, chX, chY + chH);
      grad.addColorStop(0, 'rgba(14, 116, 144, 0.18)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(chX, chY, chX, chY + chH);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      grad.addColorStop(1, 'rgba(30, 64, 175, 0.35)');
      ctx.fillStyle = grad;
    }
    ctx.fillRect(chX, chY, chW, chH);

    // Animated medium particles (bubbles / gas molecules)
    const activeCount = state.medium === 'vacuum'
      ? Math.max(4, Math.round(28 - Math.abs(state.vacBar) * 0.75))
      : state.medium === 'compressed'
        ? Math.min(42, Math.round(14 + state.compBar * 0.9))
        : 22;

    const uBd = calcBreakdownKv();
    const stressRatio = Math.min(1.2, state.voltageKv / Math.max(1, uBd));

    ctx.save();
    for (let i = 0; i < activeCount; i++) {
      const pt = state.particles[i];
      pt.x += pt.vx * (1 + stressRatio * 2);
      pt.y += (state.medium === 'oil' ? -0.0022 : pt.vy) * (1 + stressRatio * 1.5);
      if (pt.x < 0) pt.x = 1; if (pt.x > 1) pt.x = 0;
      if (pt.y < 0) pt.y = 1; if (pt.y > 1) pt.y = 0;

      const px = chX + 8 + pt.x * (chW - 16);
      const py = chY + 8 + pt.y * (chH - 16);
      ctx.fillStyle = state.medium === 'oil'
        ? 'rgba(254, 240, 138, 0.42)'
        : state.medium === 'vacuum'
          ? 'rgba(125, 211, 252, 0.35)'
          : 'rgba(224, 242, 254, 0.5)';
      ctx.beginPath();
      ctx.arc(px, py, state.medium === 'oil' ? pt.r : pt.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Chamber glass border
    ctx.strokeStyle = state.medium === 'oil' ? '#d97706' : state.medium === 'compressed' ? '#38bdf8' : '#64748b';
    ctx.lineWidth = 3;
    ctx.strokeRect(chX, chY, chW, chH);

    // Electrodes geometry
    const cx = chX + chW / 2;
    const gapVisualPx = state.medium === 'oil'
      ? 48 + (state.oilGapCm - 0.2) * 110 // 48 to 114 px
      : 40 + ((state.airGapCm - 0.2) / 4.8) * 90; // 40 to 130 px (0.2 - 5.0 cm)
    const botSurfaceY = chY + chH - 58;
    const topSurfaceY = botSurfaceY - gapVisualPx;

    // Electric field lines glow softly when voltage > 0
    if (stressRatio > 0.05) {
      ctx.save();
      ctx.strokeStyle = state.source === 'hvdc'
        ? `rgba(250, 204, 21, ${0.12 + stressRatio * 0.28})`
        : `rgba(96, 165, 250, ${0.12 + stressRatio * 0.28})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      for (let k = -2; k <= 2; k++) {
        const offset = state.electrode === 'plate' ? k * 28 : k * 14;
        ctx.beginPath();
        ctx.moveTo(cx + (state.electrode === 'point' ? 0 : offset), topSurfaceY);
        ctx.quadraticCurveTo(cx + offset * 1.35, (topSurfaceY + botSurfaceY) / 2, cx + offset * 1.2, botSurfaceY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Metallic gradient
    const metal = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
    metal.addColorStop(0, '#64748b');
    metal.addColorStop(0.5, '#f1f5f9');
    metal.addColorStop(1, '#475569');

    // HV Top Shaft
    ctx.fillStyle = metal;
    ctx.fillRect(cx - 7, 14, 14, Math.max(10, topSurfaceY - 28));
    // Ground Bottom Shaft
    ctx.fillRect(cx - 7, botSurfaceY + 14, 14, chY + chH - (botSurfaceY + 14) + 18);

    // Ground symbol bottom
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    const gy = chY + chH + 18;
    ctx.beginPath();
    ctx.moveTo(cx - 16, gy); ctx.lineTo(cx + 16, gy);
    ctx.moveTo(cx - 10, gy + 5); ctx.lineTo(cx + 10, gy + 5);
    ctx.moveTo(cx - 4, gy + 10); ctx.lineTo(cx + 4, gy + 10);
    ctx.stroke();

    // Draw Electrodes
    ctx.fillStyle = metal;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.6;
    if (state.electrode === 'plate') {
      ctx.fillRect(cx - 64, topSurfaceY - 14, 128, 14);
      ctx.strokeRect(cx - 64, topSurfaceY - 14, 128, 14);
      ctx.fillRect(cx - 64, botSurfaceY, 128, 14);
      ctx.strokeRect(cx - 64, botSurfaceY, 128, 14);
    } else if (state.electrode === 'sphere') {
      ctx.beginPath(); ctx.arc(cx, topSurfaceY - 22, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, botSurfaceY + 22, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      // Point-Plate
      ctx.beginPath();
      ctx.moveTo(cx - 12, topSurfaceY - 34);
      ctx.lineTo(cx + 12, topSurfaceY - 34);
      ctx.lineTo(cx, topSurfaceY);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillRect(cx - 64, botSurfaceY, 128, 14);
      ctx.strokeRect(cx - 64, botSurfaceY, 128, 14);
    }

    // Corona glow at high stress
    if (stressRatio >= 0.72 && !state.breakdownTriggered) {
      const pulse = 0.55 + 0.35 * Math.sin(state.phase * 4);
      const glow = ctx.createRadialGradient(cx, topSurfaceY, 2, cx, topSurfaceY, 28);
      glow.addColorStop(0, `rgba(216, 180, 254, ${0.85 * pulse})`);
      glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, topSurfaceY, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparkover electric arc on breakdown!
    if (state.voltageKv >= uBd) {
      drawArc(ctx, cx, topSurfaceY, cx, botSurfaceY, 1.0);
    }

    // Drive realistic HV audio when Lab 4 is active
    if (window.HVLab.Audio && window.HVLab.activeLab === 'lab4') {
      window.HVLab.Audio.updateLoop(stressRatio, {
        isWet: false,
        isPolluted: state.electrode === 'point',
        isBreakdown: state.voltageKv >= uBd,
        isDc: state.source === 'hvdc',
      });
    }

    // Gap Ruler label inside chamber
    ctx.strokeStyle = '#dfb751';
    ctx.fillStyle = '#dfb751';
    ctx.lineWidth = 1.2;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const rx = chX + chW - 22;
    ctx.beginPath();
    ctx.moveTo(rx, topSurfaceY); ctx.lineTo(rx, botSurfaceY);
    ctx.moveTo(rx - 5, topSurfaceY); ctx.lineTo(rx + 5, topSurfaceY);
    ctx.moveTo(rx - 5, botSurfaceY); ctx.lineTo(rx + 5, botSurfaceY);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`d=${state.medium === 'oil' ? state.oilGapCm.toFixed(1) : state.airGapCm.toFixed(1)} cm`, rx - 8, (topSurfaceY + botSurfaceY) / 2);

    // Top HV Label
    ctx.fillStyle = state.source === 'hvdc' ? '#facc15' : '#60a5fa';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${state.source.toUpperCase()}: ${state.voltageKv.toFixed(1)} kV`, chX, 24);

    // Right side Mini Waveform Scope & Gauge
    const panelX = chX + chW + 18;
    const panelW = w - panelX - 14;
    if (panelW >= 95) {
      // Waveform mini scope
      ctx.fillStyle = '#071915';
      ctx.strokeStyle = '#26413a';
      ctx.lineWidth = 1.5;
      ctx.fillRect(panelX, chY, panelW, 92);
      ctx.strokeRect(panelX, chY, panelW, 92);

      ctx.strokeStyle = '#123c31';
      ctx.beginPath();
      ctx.moveTo(panelX, chY + 46);
      ctx.lineTo(panelX + panelW, chY + 46);
      ctx.stroke();

      ctx.strokeStyle = state.source === 'hvdc' ? '#facc15' : '#34f5c5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const amp = Math.min(34, (state.voltageKv / 120) * 34);
      for (let i = 0; i <= panelW - 12; i += 2) {
        const px = panelX + 6 + i;
        const val = state.source === 'hvdc'
          ? amp
          : Math.sin((i / (panelW - 12)) * Math.PI * 4 + state.phase) * amp;
        const py = chY + 46 - val;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = '#a7f3d0';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(state.source === 'hvdc' ? 'HVDC (+DC)' : 'HVAC (50 Hz)', panelX + 6, chY + 6);

      // Medium Gauge / Info box
      const gY = chY + 110;
      ctx.fillStyle = '#111c2e';
      ctx.strokeStyle = '#334155';
      ctx.fillRect(panelX, gY, panelW, 110);
      ctx.strokeRect(panelX, gY, panelW, 110);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        state.medium === 'oil' ? 'ตัวกลาง: น้ำมันหม้อแปลง' : state.medium === 'vacuum' ? 'ตัวกลาง: สุญญากาศ' : 'ตัวกลาง: อากาศอัด',
        panelX + panelW / 2, gY + 14
      );
      ctx.fillStyle = '#dfb751';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      const readStr = state.medium === 'oil'
        ? `${state.oilGapCm.toFixed(1)} cm`
        : state.medium === 'vacuum'
          ? `${state.vacBar} inHg`
          : `${state.compBar} psi`;
      ctx.fillText(readStr, panelX + panelW / 2, gY + 56);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText(`U_bd ≈ ${uBd.toFixed(1)} kV`, panelX + panelW / 2, gY + 90);
    }

    state.phase += 0.09;
    rafId = requestAnimationFrame(drawFrame);
  }

  function recordToLab4Table() {
    const uBd = calcBreakdownKv();
    const label = state.medium === 'oil'
      ? state.oilGapCm.toFixed(1)
      : state.medium === 'vacuum'
        ? `${state.vacBar} inHg`
        : `${state.compBar} psi`;
    if (onRecordCb) onRecordCb(state.medium, label, state.electrode, uBd.toFixed(1));
  }

  function init(recordCallback) {
    onRecordCb = recordCallback;
    canvas = document.getElementById('l4_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l4s-medium]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.medium = btn.dataset.l4sMedium;
        state.ramping = false;
        document.querySelectorAll('[data-l4s-medium]').forEach((b) => b.classList.toggle('active', b === btn));
        updateUI();
      });
    });

    document.querySelectorAll('[data-l4s-source]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.source = btn.dataset.l4sSource;
        document.querySelectorAll('[data-l4s-source]').forEach((b) => b.classList.toggle('active', b === btn));
        updateUI();
      });
    });

    document.querySelectorAll('[data-l4s-elec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.electrode = btn.dataset.l4sElec;
        document.querySelectorAll('[data-l4s-elec]').forEach((b) => b.classList.toggle('active', b === btn));
        updateUI();
      });
    });

    document.getElementById('l4s_voltSlider').addEventListener('input', (e) => {
      state.ramping = false;
      state.voltageKv = Number(e.target.value);
      updateUI();
    });

    document.getElementById('l4s_oilGapSel').addEventListener('change', (e) => {
      state.oilGapCm = parseFloat(e.target.value);
      state.voltageKv = 0;
      updateUI();
    });
    document.getElementById('l4s_vacBarSel').addEventListener('change', (e) => {
      state.vacBar = parseInt(e.target.value, 10);
      state.voltageKv = 0;
      updateUI();
    });
    document.getElementById('l4s_compBarSel').addEventListener('change', (e) => {
      state.compBar = parseInt(e.target.value, 10);
      state.voltageKv = 0;
      updateUI();
    });
    const airGapSl = document.getElementById('l4s_airGapSlider');
    if (airGapSl) {
      airGapSl.addEventListener('input', (e) => {
        state.airGapCm = parseFloat(e.target.value);
        state.voltageKv = 0;
        updateUI();
      });
    }

    document.getElementById('l4s_btnAutoRamp').addEventListener('click', () => {
      if (state.ramping) {
        state.ramping = false;
      } else {
        if (state.voltageKv >= calcBreakdownKv()) state.voltageKv = 0;
        state.ramping = true;
      }
      updateUI();
    });

    document.getElementById('l4s_btnResetVolt').addEventListener('click', () => {
      state.ramping = false;
      state.voltageKv = 0;
      updateUI();
    });

    document.getElementById('l4s_btnRecord').addEventListener('click', recordToLab4Table);

    updateUI();
    if (!rafId) drawFrame();
  }

  return { init, updateUI };
})();
