/**
 * Experiment No. 13 Interactive Simulator: Overvoltages in Power Systems
 * Includes:
 *   - Interactive Single Line Diagram (SLD) with clickable probe nodes A, B, C, D, E
 *   - 4 Simulation Modes: TOV (SLG fault / Ferranti), SOV (Line switching / PIR),
 *     LOV (Lightning 1.2/50 µs + ZnO Arrester), TW (Travelling Wave + Bewley Lattice)
 *   - Live waveform oscilloscope at selected SLD position + Web Audio bang
 *   - 1-click record into Lab 13 comparison table
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab13Sim = (function () {
  const state = {
    mode: 'tov',          // 'tov' | 'sov' | 'lov' | 'tw'
    probe: 'D',           // 'A' | 'B' | 'C' | 'D' | 'E'
    unKv: 115,            // Nominal system line-line voltage (22, 69, 115, 230, 500 kV)
    lineLenKm: 30,        // Line length L (5 - 150 km)
    z1Ohm: 400,           // Overhead line surge impedance Z1 (250 - 500 Ω)
    z2Ohm: 2000,          // Receiving end / termination impedance Z2 (0 - 5000 Ω, 99999 = open)
    faultType: 'slg',     // TOV: 'slg' | 'load_rej' | 'ferranti'
    switchAngleDeg: 90,   // SOV: 0 - 90 deg
    pirEnabled: false,    // SOV: Pre-Insertion Resistor
    trappedPu: 0.5,       // SOV: -1.0 to 1.0 p.u.
    strokeKa: 20,         // LOV: 5 - 60 kA
    arresterOn: true,     // LOV: ZnO Surge Arrester clamping
    flashAlpha: 0,
    twAnimT: 0,           // Travelling wave animation time (µs)
    twPlaying: false,
  };

  let canvas = null;
  let rafId = null;

  const PROBE_POS = { A: 0.0, B: 0.15, C: 0.5, D: 0.85, E: 1.0 };
  const PROBE_NAMES = {
    A: 'Bus A — แหล่งจ่าย (Substation)',
    B: 'Bus B — ด้านส่ง (หลังเบรกเกอร์ CB)',
    C: 'Bus C — กลางสายส่ง (Mid-line)',
    D: 'Bus D — ด้านรับ (Junction / Arrester)',
    E: 'Bus E — ปลายสาย / หม้อแปลง (Load Z₂)',
  };

  function getBasePeakKv() {
    // Line-to-ground peak base voltage (1.0 p.u.)
    return (state.unKv / Math.sqrt(3)) * Math.SQRT2;
  }

  function getReflection() {
    const Z1 = state.z1Ohm;
    const Z2 = state.z2Ohm;
    if (Z2 >= 90000) return { rho: 1.0, tau: 2.0, z2Text: '∞ Ω (Open)' };
    if (Z2 <= 0) return { rho: -1.0, tau: 0.0, z2Text: '0 Ω (Short)' };
    return {
      rho: (Z2 - Z1) / (Z2 + Z1),
      tau: (2 * Z2) / (Z2 + Z1),
      z2Text: `${Z2} Ω`,
    };
  }

  function computeData() {
    const vBase = getBasePeakKv();
    const pos = PROBE_POS[state.probe] ?? 0.5;
    const { rho, tau, z2Text } = getReflection();
    const pts = [];
    let tMax = 100;
    let unit = 'ms';
    let peakPu = 1.0;
    let title = '';
    let note = '';

    if (state.mode === 'tov') {
      unit = 'ms';
      tMax = 120; // 6 cycles of 50 Hz
      const faultStart = 20;
      const faultEnd = 90;
      const ferrantiBoost = 1 / Math.max(0.75, Math.cos((state.lineLenKm / 150) * 0.45));
      let mult = 1.0;
      if (state.faultType === 'slg') mult = 1.0 + (0.42 + 0.25 * pos); // healthy phase rises ~1.4-1.67 p.u.
      else if (state.faultType === 'load_rej') mult = 1.0 + (0.28 + 0.2 * pos);
      else mult = ferrantiBoost;

      const N = 480;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * tMax;
        const active = state.faultType === 'ferranti' ? t >= 15 : (t >= faultStart && t <= faultEnd);
        const amp = active ? mult * (state.faultType === 'ferranti' ? 1 : 1) : 1.0;
        const vPu = amp * Math.sin(2 * Math.PI * 0.05 * t); // 50 Hz => period 20 ms
        const refPu = Math.sin(2 * Math.PI * 0.05 * t);
        if (Math.abs(vPu) > peakPu) peakPu = Math.abs(vPu);
        pts.push({ t, vPu, refPu });
      }
      const fName = state.faultType === 'slg' ? 'SLG Fault (เฟสดี)' : state.faultType === 'load_rej' ? 'Load Rejection' : 'Ferranti Effect';
      title = `TOV (50 Hz) — ${fName}`;
      note = `Peak ${peakPu.toFixed(2)} p.u. (${(peakPu * vBase).toFixed(1)} kV peak)`;
    } else if (state.mode === 'sov') {
      unit = 'ms';
      tMax = 12; // 12 ms transient window
      const closeT = 1.5;
      const angleRad = (state.switchAngleDeg * Math.PI) / 180;
      const dampTau = state.pirEnabled ? 1.4 : 3.6;
      const freqKhz = 0.65 - (state.lineLenKm / 150) * 0.25; // longer line => lower freq
      const posFactor = 0.35 + 0.65 * pos;
      const vClose = Math.sin(angleRad);
      const diff = (vClose - state.trappedPu) * (state.pirEnabled ? 0.55 : 1.0) * posFactor;
      const N = 480;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * tMax;
        let vPu = 0;
        const refPu = Math.sin(angleRad + 2 * Math.PI * 0.05 * (t - closeT));
        if (t < closeT) {
          vPu = pos >= 0.15 ? state.trappedPu * 0.9 : Math.sin(angleRad);
        } else {
          const dt = t - closeT;
          vPu = refPu - diff * Math.exp(-dt / dampTau) * Math.cos(2 * Math.PI * freqKhz * dt);
        }
        if (Math.abs(vPu) > peakPu) peakPu = Math.abs(vPu);
        pts.push({ t, vPu, refPu });
      }
      title = `SOV — Switching ${state.pirEnabled ? '(มี PIR ลดแรงดัน)' : '(ไม่มี PIR)'}`;
      note = `มุมสับ ${state.switchAngleDeg}°, Trapped ${state.trappedPu.toFixed(1)} p.u. → Peak ${peakPu.toFixed(2)} p.u.`;
    } else if (state.mode === 'lov') {
      unit = 'µs';
      tMax = 80;
      const tau1 = 0.42;
      const tau2 = 62;
      let rawMax = 0;
      for (let i = 0; i <= 400; i++) {
        const t = (i / 400) * tMax;
        const v = Math.exp(-t / tau2) - Math.exp(-t / tau1);
        if (v > rawMax) rawMax = v;
      }
      // Surge voltage = 0.5 * I * Z1 (direct strike divider)
      const strokePeakKv = 0.5 * state.strokeKa * state.z1Ohm;
      const distAtten = 1.0 - 0.18 * Math.abs(pos - 0.5) - (state.lineLenKm / 150) * 0.12;
      const surgePu = (strokePeakKv * distAtten) / vBase;
      const clampPu = state.arresterOn ? 2.2 : 99;
      // Delay proportional to distance from strike (assumed at Bus C = 0.5)
      const delayUs = Math.abs(pos - 0.5) * (state.lineLenKm * 3.33) * 0.12;
      const N = 480;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * tMax;
        const dt = t - delayUs;
        const raw = dt > 0 ? (Math.exp(-dt / tau2) - Math.exp(-dt / tau1)) / rawMax : 0;
        const unclamped = raw * surgePu;
        const vPu = Math.min(unclamped, clampPu);
        if (Math.abs(vPu) > peakPu) peakPu = Math.abs(vPu);
        pts.push({ t, vPu, refPu: unclamped });
      }
      title = `LOV (1.2/50 µs) — ${state.arresterOn ? 'ZnO Arrester ON (Clamp 2.2 p.u.)' : 'ไม่มี Arrester'}`;
      note = `ฟ้าผ่า ${state.strokeKa} kA → Peak ${peakPu.toFixed(2)} p.u. (${(peakPu * vBase).toFixed(0)} kV)`;
    } else {
      // Travelling Wave (pulse bounce along line using exact rho and tau)
      unit = 'µs';
      const travelTimeUs = Math.max(10, (state.lineLenKm * 1000) / 300); // v ≈ 300 m/µs
      tMax = travelTimeUs * 4.2;
      const sourceRho = -0.35; // gentle source reflection
      const pulseW = travelTimeUs * 0.16;
      const stepPulse = (dt) => {
        if (dt < 0) return 0;
        return 1 - Math.exp(-dt / (pulseW * 0.35));
      };
      const N = 480;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * tMax;
        let vPu = 0;
        if (state.probe === 'E' && state.z2Ohm < 90000) {
          // Transmitted wave across junction
          vPu += tau * stepPulse(t - travelTimeUs);
          vPu += tau * sourceRho * rho * stepPulse(t - 3 * travelTimeUs);
        } else {
          // Forward + reflected waves inside line
          vPu += stepPulse(t - pos * travelTimeUs);
          vPu += rho * stepPulse(t - (2 - pos) * travelTimeUs);
          vPu += sourceRho * rho * stepPulse(t - (2 + pos) * travelTimeUs);
          vPu += sourceRho * rho * rho * stepPulse(t - (4 - pos) * travelTimeUs);
        }
        if (Math.abs(vPu) > peakPu) peakPu = Math.abs(vPu);
        pts.push({ t, vPu, refPu: 1.0 });
      }
      title = `Travelling Wave — ρ=${rho.toFixed(2)}, τ=${tau.toFixed(2)}`;
      note = `T_travel = ${travelTimeUs.toFixed(1)} µs (L=${state.lineLenKm} km, Z₁=${state.z1Ohm} Ω → Z₂=${z2Text})`;
    }

    return { pts, tMax, unit, peakPu, title, note, vBase, rho, tau, z2Text };
  }

  function updateSLD(info) {
    const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('l13s_sldUn', `${state.unKv} kV`);
    set('l13s_sldLine', `L=${state.lineLenKm} km • Z₁=${state.z1Ohm} Ω`);
    set('l13s_sldZ2', `Z₂=${info.z2Text}`);
    set('l13s_sldRho', `ρ=${info.rho.toFixed(2)}  τ=${info.tau.toFixed(2)}`);

    const faultIcon = document.getElementById('l13s_faultIcon');
    if (faultIcon) faultIcon.setAttribute('opacity', state.mode === 'tov' ? '1' : '0');
    const boltIcon = document.getElementById('l13s_boltIcon');
    if (boltIcon) boltIcon.setAttribute('opacity', state.mode === 'lov' ? '1' : '0');
    const arresterGrp = document.getElementById('l13s_arresterSvg');
    if (arresterGrp) arresterGrp.setAttribute('opacity', state.arresterOn ? '1' : '0.22');

    // Highlight active probe node
    ['A', 'B', 'C', 'D', 'E'].forEach((p) => {
      const node = document.getElementById(`l13s_node_${p}`);
      if (!node) return;
      const active = p === state.probe;
      node.setAttribute('fill', active ? '#fbbf24' : '#0f2233');
      node.setAttribute('stroke', active ? '#fef3c7' : '#38bdf8');
      node.setAttribute('stroke-width', active ? '3.5' : '2');
    });

    set('l13s_probeLabel', PROBE_NAMES[state.probe] || state.probe);
    set('l13s_peakPuVal', `${info.peakPu.toFixed(2)} p.u.`);
    set('l13s_peakKvVal', `${(info.peakPu * info.vBase).toFixed(0)} kV`);
    set('l13s_rhoVal', info.rho.toFixed(2));
    set('l13s_tauVal', info.tau.toFixed(2));

    const badge = document.getElementById('l13s_statusBadge');
    if (badge) {
      if (info.peakPu >= 2.5) {
        badge.textContent = `⚠ อันตรายสูง! ${info.note}`;
        badge.style.background = '#7f1d1d'; badge.style.color = '#fecaca'; badge.style.borderColor = '#ef4444';
      } else if (info.peakPu >= 1.5) {
        badge.textContent = `⚡ แรงดันเกินปานกลาง — ${info.note}`;
        badge.style.background = '#78350f'; badge.style.color = '#fde68a'; badge.style.borderColor = '#f59e0b';
      } else {
        badge.textContent = `✓ อยู่ในเกณฑ์ปลอดภัย — ${info.note}`;
        badge.style.background = '#14532d'; badge.style.color = '#bbf7d0'; badge.style.borderColor = '#22c55e';
      }
    }
  }

  function render() {
    if (!canvas) return;
    const info = computeData();
    updateSLD(info);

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

    const pad = { top: 36, right: 24, bottom: 42, left: 58 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    let yMax = Math.max(2.0, info.peakPu * 1.2);
    let yMin = state.mode === 'lov' || state.mode === 'tw' ? -0.4 : -yMax;
    if (state.mode === 'tw' && state.z2Ohm === 0) yMin = -1.3;

    const toX = (t) => pad.left + (t / info.tMax) * plotW;
    const toY = (v) => pad.top + ((yMax - v) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = '#123b32'; ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6ee7b7';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * info.tMax;
      const sx = toX(t);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(`${t.toFixed(0)}`, sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const v = yMin + (i / yTicks) * (yMax - yMin);
      const sy = toY(v);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(`${v.toFixed(1)}`, pad.left - 8, sy);
    }

    // Zero line
    ctx.strokeStyle = '#38bdf866'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.left, toY(0)); ctx.lineTo(pad.left + plotW, toY(0)); ctx.stroke();

    // Reference dashed curve (unclamped / pre-fault)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    info.pts.forEach((p, idx) => {
      const sx = toX(p.t), sy = toY(Math.min(yMax * 1.05, Math.max(yMin * 1.05, p.refPu)));
      if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();

    // Active waveform
    const col = state.mode === 'lov' ? '#f87171' : state.mode === 'sov' ? '#fbbf24' : state.mode === 'tw' ? '#38bdf8' : '#34f5c5';
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = col;
    ctx.shadowBlur = 9 + state.flashAlpha * 14;
    ctx.beginPath();
    info.pts.forEach((p, idx) => {
      const sx = toX(p.t), sy = toY(p.vPu);
      if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#1f6150'; ctx.lineWidth = 1.4;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    if (state.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${state.flashAlpha * 0.22})`;
      ctx.fillRect(0, 0, w, h);
      state.flashAlpha *= 0.85;
      rafId = requestAnimationFrame(render);
    }

    ctx.fillStyle = '#dfb751';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`${info.title} | Probe ${state.probe}`, pad.left, 10);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(`เวลา (${info.unit}) — แรงดัน p.u. ที่ตำแหน่ง ${state.probe}`, pad.left + plotW / 2, h - 4);
  }

  function updateControlsVisibility() {
    document.querySelectorAll('[data-l13-only]').forEach((el) => {
      el.style.display = el.dataset.l13Only.split(',').includes(state.mode) ? '' : 'none';
    });
  }

  function init() {
    canvas = document.getElementById('l13_simCanvas');
    if (!canvas) return;

    document.querySelectorAll('[data-l13-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.l13Mode;
        document.querySelectorAll('[data-l13-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        updateControlsVisibility();
        render();
      });
    });

    // Clickable SLD probe nodes
    ['A', 'B', 'C', 'D', 'E'].forEach((p) => {
      const node = document.getElementById(`l13s_node_${p}`);
      if (node) {
        node.style.cursor = 'pointer';
        node.addEventListener('click', () => {
          state.probe = p;
          render();
        });
      }
    });

    const bind = (id, key, isNum = true) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', (e) => {
        if (e.target.type === 'checkbox') state[key] = e.target.checked;
        else state[key] = isNum ? Number(e.target.value) : e.target.value;
        render();
      });
    };
    bind('l13s_unSel', 'unKv');
    bind('l13s_lenSlider', 'lineLenKm');
    bind('l13s_z1Slider', 'z1Ohm');
    bind('l13s_z2Sel', 'z2Ohm');
    bind('l13s_faultSel', 'faultType', false);
    bind('l13s_angleSlider', 'switchAngleDeg');
    bind('l13s_trappedSlider', 'trappedPu');
    bind('l13s_pirChk', 'pirEnabled');
    bind('l13s_strokeSlider', 'strokeKa');
    bind('l13s_arresterChk', 'arresterOn');

    const btnTrigger = document.getElementById('l13s_btnTrigger');
    if (btnTrigger) btnTrigger.addEventListener('click', () => {
      state.flashAlpha = 1.0;
      if (window.HVLab.Audio && window.HVLab.Audio.isEnabled()) window.HVLab.Audio.playFlashoverBang();
      render();
    });

    const btnRec = document.getElementById('l13s_btnRecord');
    if (btnRec) btnRec.addEventListener('click', () => {
      const info = computeData();
      if (window.HVLab.Lab13App && window.HVLab.Lab13App.addRecord) {
        window.HVLab.Lab13App.addRecord({
          mode: state.mode.toUpperCase(),
          probe: `Bus ${state.probe}`,
          unKv: String(state.unKv),
          peakPu: info.peakPu.toFixed(2),
          peakKv: (info.peakPu * info.vBase).toFixed(1),
          note: info.note,
        });
      }
    });

    updateControlsVisibility();
    render();
  }

  return { init, render };
})();
