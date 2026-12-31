/**
 * Experiment No. 14 Interactive Solid Dielectric Breakdown Simulator
 * Visualizes:
 *   - Electrode-on-Solid specimen cross-section (IEC 60243-1)
 *   - Breakdown mechanisms: Intrinsic, Thermal, Electrical Treeing, Surface Tracking
 *   - Live calculation: E_bd = V_bd / d (kV/mm) with thickness power-law V_bd = E0 * d^n
 *   - 1-click record into Lab 14 table + Web Audio flashover bang
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab14Sim = (function () {
  const LAB14 = window.HVLab.LAB14;
  const state = {
    matId: 'xlpe',
    source: 'hvac',    // 'hvac' | 'hvdc_pos' | 'hvdc_neg'
    mech: 'treeing',   // 'intrinsic' | 'thermal' | 'treeing' | 'tracking'
    thickMm: 1.5,      // 0.2 - 5.0 mm
    tempC: 25,         // 20 - 110 °C
    appliedKv: 0,      // 0 - 150 kV
    broken: false,
    flashAlpha: 0,
  };

  let canvas = null;

  function getMaterial() {
    return LAB14.materials.find((m) => m.id === state.matId) || LAB14.materials[0];
  }

  function getSource() {
    return (LAB14.sources || []).find((s) => s.id === state.source) || { id: 'hvac', label: 'HVAC (50 Hz)', short: 'HVAC', factor: 1.0, color: '#38bdf8' };
  }

  function computeVbd() {
    const m = getMaterial();
    const src = getSource();
    // Thermal derating factor
    const tempFactor = state.mech === 'thermal'
      ? Math.max(0.45, 1 - (state.tempC - 25) * 0.0065)
      : Math.max(0.75, 1 - (state.tempC - 25) * 0.0025);
    const mechFactor = state.mech === 'intrinsic' ? 1.15 : state.mech === 'treeing' ? 0.78 : state.mech === 'tracking' ? 0.58 : 0.85;
    // HVDC has less dielectric loss / fatigue than HVAC 50 Hz
    const sourceFactor = src.factor || 1.0;
    const vBd = m.eNom * Math.pow(state.thickMm, m.exp) * tempFactor * mechFactor * sourceFactor;
    const eBd = vBd / state.thickMm;
    return { m, src, vBd, eBd };
  }

  function updateUI(info) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l14s_dVal', `${state.thickMm.toFixed(1)} mm`);
    set('l14s_tVal', `${state.tempC} °C`);
    set('l14s_vbdVal', `${info.vBd.toFixed(1)} kV`);
    set('l14s_ebdVal', `${info.eBd.toFixed(1)} kV/mm`);
    set('l14s_vAppVal', `${state.appliedKv.toFixed(1)} kV`);
    set('l14s_srcLbl', `แรงดันทดสอบ ${info.src.short} ที่จ่ายเอง`);

    const badge = document.getElementById('l14s_statusBadge');
    if (badge) {
      if (state.broken || state.appliedKv >= info.vBd) {
        badge.textContent = `💥 BREAKDOWN! (${info.src.short} • ${state.mech.toUpperCase()}) ที่ ${info.vBd.toFixed(1)} kV • E_bd = ${info.eBd.toFixed(1)} kV/mm`;
        badge.style.background = '#7f1d1d'; badge.style.color = '#fecaca'; badge.style.borderColor = '#ef4444';
      } else {
        const pct = Math.min(100, (state.appliedKv / info.vBd) * 100);
        badge.textContent = `${info.src.short}: ทนแรงดันได้ (${pct.toFixed(0)}% ของ V_bd = ${info.vBd.toFixed(1)} kV)`;
        badge.style.background = pct >= 80 ? '#78350f' : '#14532d';
        badge.style.color = pct >= 80 ? '#fde68a' : '#bbf7d0';
        badge.style.borderColor = pct >= 80 ? '#f59e0b' : '#22c55e';
      }
    }
  }

  function drawTree(ctx, x, y, len, angle, depth, col) {
    if (depth <= 0 || len < 4) return;
    const x2 = x + Math.sin(angle) * len;
    const y2 = y + Math.cos(angle) * len;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(0.8, depth * 0.65);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    drawTree(ctx, x2, y2, len * 0.72, angle - 0.45, depth - 1, col);
    drawTree(ctx, x2, y2, len * 0.72, angle + 0.42, depth - 1, col);
  }

  function render() {
    if (!canvas) return;
    const info = computeVbd();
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

    // Split view: Left = Specimen cross-section, Right = E_bd = V_bd / d chart
    const splitX = w * 0.52;
    const cx = splitX * 0.5;
    const specH = 44 + (state.thickMm / 5.0) * 66;
    const specW = Math.min(220, splitX - 48);
    const specY = h * 0.52 - specH / 2;

    // Bottom ground electrode
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - specW * 0.42, specY + specH, specW * 0.84, 20);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EARTH ELECTRODE', cx, specY + specH + 34);

    // Solid dielectric specimen
    ctx.fillStyle = info.m.color + '44';
    ctx.strokeStyle = info.m.color;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - specW / 2, specY, specW, specH);
    ctx.strokeRect(cx - specW / 2, specY, specW, specH);

    // Top HV electrode (IEC 60243-1 cylinder)
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 26, specY - 56, 52, 56);
    ctx.fillStyle = info.src.id === 'hvdc_neg' ? '#b45309' : info.src.id === 'hvdc_pos' ? '#047857' : '#0f172a';
    ctx.fillText(info.src.short, cx, specY - 24);

    // Mechanism visualization
    const stress = Math.min(1, state.appliedKv / info.vBd);
    if (state.broken || stress > 0.55) {
      if (state.mech === 'treeing') {
        const depth = state.broken ? 5 : Math.max(2, Math.round(stress * 4));
        drawTree(ctx, cx, specY, (specH * 0.28) * Math.max(0.5, stress), 0, depth, state.broken ? '#ffffff' : '#7dd3fc');
      } else if (state.mech === 'thermal') {
        const gr = ctx.createRadialGradient(cx, specY + specH / 2, 4, cx, specY + specH / 2, specH * 0.7);
        gr.addColorStop(0, `rgba(239,68,68,${state.broken ? 0.95 : stress * 0.65})`);
        gr.addColorStop(0.6, `rgba(249,115,22,${stress * 0.4})`);
        gr.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(cx - specW / 2, specY, specW, specH);
      } else if (state.mech === 'tracking') {
        ctx.strokeStyle = state.broken ? '#fde047' : '#fb923c';
        ctx.lineWidth = state.broken ? 3.5 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + 26, specY);
        ctx.lineTo(cx + specW * 0.46, specY);
        ctx.lineTo(cx + specW * 0.46, specY + specH * (state.broken ? 1 : stress));
        ctx.stroke();
      } else if (state.broken) {
        // Intrinsic straight puncture
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(cx, specY); ctx.lineTo(cx + 3, specY + specH * 0.4); ctx.lineTo(cx - 2, specY + specH); ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`d=${state.thickMm.toFixed(1)} mm`, cx + specW / 2 + 6, specY + specH / 2);
    ctx.fillStyle = '#93c5fd';
    ctx.textAlign = 'center';
    ctx.fillText(`${info.m.name} • ${info.src.short} • ${state.mech.toUpperCase()}`, cx, 24);

    // Right: V_bd vs Thickness curve
    const gx = splitX + 46, gy = 40, gw = w - gx - 20, gh = h - 84;
    ctx.strokeStyle = '#1f6150'; ctx.lineWidth = 1.2;
    ctx.strokeRect(gx, gy, gw, gh);
    ctx.fillStyle = '#a7f3d0'; ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('V_bd vs ความหนา d (mm)', gx + gw / 2, gy - 10);

    const maxV = info.m.eNom * Math.pow(5.0, info.m.exp) * 1.25;
    ctx.strokeStyle = info.m.color; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const d = 0.2 + (i / 40) * 4.8;
      const v = info.m.eNom * Math.pow(d, info.m.exp) * info.src.factor * (state.mech === 'intrinsic' ? 1.15 : state.mech === 'treeing' ? 0.78 : state.mech === 'tracking' ? 0.58 : 0.85);
      const px = gx + ((d - 0.2) / 4.8) * gw;
      const py = gy + gh - Math.min(1, v / maxV) * gh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current point
    const ppx = gx + ((state.thickMm - 0.2) / 4.8) * gw;
    const ppy = gy + gh - Math.min(1, info.vBd / maxV) * gh;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ppx, ppy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde68a'; ctx.textAlign = 'center';
    ctx.fillText(`d=${state.thickMm.toFixed(1)} → ${info.vBd.toFixed(0)}kV`, gx + gw / 2, gy + gh + 18);

    if (state.flashAlpha > 0.02) {
      ctx.fillStyle = `rgba(255,255,255,${state.flashAlpha * 0.22})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.86;
      requestAnimationFrame(render);
    }
  }

  function testBreakdown() {
    const info = computeVbd();
    state.appliedKv = info.vBd;
    state.broken = true;
    state.flashAlpha = 1.0;
    if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
    render();
  }

  function init() {
    canvas = document.getElementById('l14_simCanvas');
    if (!canvas) return;

    const vSl = document.getElementById('l14s_voltSlider');
    if (vSl) {
      vSl.addEventListener('input', (e) => {
        state.appliedKv = Number(e.target.value);
        const info = computeVbd();
        if (state.appliedKv >= info.vBd && !state.broken) {
          state.broken = true;
          state.flashAlpha = 1.0;
          if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
        } else if (state.appliedKv < info.vBd * 0.96) {
          state.broken = false;
        }
        render();
      });
    }

    const syncResetV = () => {
      state.broken = false;
      state.appliedKv = 0;
      if (vSl) vSl.value = '0';
      render();
    };

    document.querySelectorAll('[data-l14-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.source = btn.dataset.l14Src;
        document.querySelectorAll('[data-l14-src]').forEach((b) => b.classList.toggle('active', b === btn));
        syncResetV();
      });
    });

    document.getElementById('l14s_matSel').addEventListener('change', (e) => { state.matId = e.target.value; syncResetV(); });
    document.getElementById('l14s_mechSel').addEventListener('change', (e) => { state.mech = e.target.value; syncResetV(); });
    document.getElementById('l14s_dSlider').addEventListener('input', (e) => { state.thickMm = Number(e.target.value); state.broken = false; render(); });
    document.getElementById('l14s_tSlider').addEventListener('input', (e) => { state.tempC = Number(e.target.value); state.broken = false; render(); });

    document.getElementById('l14s_btnTest').addEventListener('click', () => {
      const info = computeVbd();
      if (vSl) vSl.value = String(Math.min(150, Math.round(info.vBd)));
      testBreakdown();
    });
    document.getElementById('l14s_btnReset').addEventListener('click', syncResetV);
    document.getElementById('l14s_btnRecord').addEventListener('click', () => {
      const info = computeVbd();
      if (window.HVLab.Lab14App && window.HVLab.Lab14App.addRecord) {
        window.HVLab.Lab14App.addRecord({
          material: info.m.name.split(' ')[0],
          source: info.src.short,
          thickness: state.thickMm.toFixed(1),
          temp: String(state.tempC),
          mech: state.mech,
          vbd: info.vBd.toFixed(1),
          ebd: info.eBd.toFixed(2),
          note: '',
        });
      }
    });

    render();
  }

  return { init, render };
})();
