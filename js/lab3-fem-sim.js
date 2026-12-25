/**
 * COMSOL-style 2D Electrostatics Simulator for Experiment No. 3
 * Solves Laplace's Equation (∇²V = 0) using Finite Difference Method with SOR
 * on a 2D mesh grid, then computes E = -∇V and renders:
 *   - Electric field magnitude |E| (kV/mm) or Potential V (kV) heatmap (Turbo/Rainbow colormap)
 *   - Equipotential contour lines (Marching Squares)
 *   - Electric field streamlines / vector arrows
 *   - Live point probe on mouse hover (x, y, V, |E|)
 *   - Real-time E_max, E_av, and Schwaiger factor (eta* = E_av / E_max)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab3FemSim = (function () {
  const NX = 96; // Mesh X nodes
  const NY = 72; // Mesh Y nodes
  const DOMAIN_W_MM = 90; // Physical width in mm
  const DOMAIN_H_MM = 68; // Physical height in mm

  const state = {
    mode: 'sphere',      // 'plate' | 'sphere' | 'point'
    voltageKv: 40,       // Applied voltage (kV)
    gapMm: 25,           // Gap distance d (mm)
    radiusMm: 14,        // Sphere radius or point tip radius (mm)
    viewMode: 'efield',  // 'efield' | 'potential'
    showContours: true,
    showVectors: true,
    showCorona: true,
  };

  let canvas = null;
  let tooltipEl = null;
  let V = new Float64Array(NX * NY);
  let fixed = new Uint8Array(NX * NY); // 1 = electrode boundary
  let electrodeVal = new Float64Array(NX * NY);
  let Ex = new Float64Array(NX * NY);
  let Ey = new Float64Array(NX * NY);
  let Emag = new Float64Array(NX * NY);
  let maxE = 0;
  let lastDrawRect = null;

  const idx = (i, j) => j * NX + i;

  // Authentic COMSOL-like Rainbow / Turbo colormap (t in [0, 1])
  function colormap(t) {
    const x = Math.max(0, Math.min(1, t));
    // Smooth dark-blue -> cyan -> green -> yellow -> orange -> red
    let r, g, b;
    if (x < 0.25) {
      const k = x / 0.25;
      r = 0.04 * (1 - k);
      g = 0.12 + 0.65 * k;
      b = 0.45 + 0.55 * k;
    } else if (x < 0.5) {
      const k = (x - 0.25) / 0.25;
      r = 0.05 + 0.22 * k;
      g = 0.77 + 0.2 * k;
      b = 1.0 - 0.72 * k;
    } else if (x < 0.75) {
      const k = (x - 0.5) / 0.25;
      r = 0.27 + 0.71 * k;
      g = 0.97 - 0.12 * k;
      b = 0.28 - 0.24 * k;
    } else {
      const k = (x - 0.75) / 0.25;
      r = 0.98 - 0.08 * k;
      g = 0.85 - 0.76 * k;
      b = 0.04 + 0.04 * k;
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }

  function buildGeometry() {
    fixed.fill(0);
    electrodeVal.fill(0);
    const dx = DOMAIN_W_MM / (NX - 1);
    const dy = DOMAIN_H_MM / (NY - 1);

    const gndY = DOMAIN_H_MM - 9; // Bottom ground plane Y coordinate (mm)
    const cx = DOMAIN_W_MM / 2;
    const tipY = Math.max(8, gndY - state.gapMm); // Lowest surface of HV electrode

    for (let j = 0; j < NY; j++) {
      const y = j * dy;
      for (let i = 0; i < NX; i++) {
        const x = i * dx;
        const k = idx(i, j);

        // Ground plate (bottom, thick wide plate)
        if (y >= gndY && y <= gndY + 3.2 && x >= 10 && x <= DOMAIN_W_MM - 10) {
          fixed[k] = 1;
          electrodeVal[k] = 0;
          continue;
        }

        // HV top electrode depending on mode
        if (state.mode === 'plate') {
          if (y <= tipY && y >= Math.max(2, tipY - 4.5) && x >= 15 && x <= DOMAIN_W_MM - 15) {
            fixed[k] = 1;
            electrodeVal[k] = state.voltageKv;
          }
        } else if (state.mode === 'sphere') {
          const r = Math.max(6, Math.min(20, state.radiusMm));
          const cy = tipY - r;
          const dist = Math.hypot(x - cx, y - cy);
          // Sphere + thin top connecting stem
          if (dist <= r || (Math.abs(x - cx) <= 2.4 && y <= cy)) {
            fixed[k] = 1;
            electrodeVal[k] = state.voltageKv;
          }
        } else if (state.mode === 'point') {
          const rTip = Math.max(0.9, Math.min(4.5, state.radiusMm));
          // Tapered needle shaft with rounded tip at (cx, tipY - rTip)
          const tipCy = tipY - rTip;
          const inTip = Math.hypot(x - cx, y - tipCy) <= rTip;
          const halfWidth = y <= tipCy ? rTip + (tipCy - y) * 0.22 : -1;
          const inShaft = y <= tipCy && Math.abs(x - cx) <= halfWidth;
          if (inTip || inShaft) {
            fixed[k] = 1;
            electrodeVal[k] = state.voltageKv;
          }
        }
      }
    }
  }

  function solveLaplace() {
    buildGeometry();
    const dx = DOMAIN_W_MM / (NX - 1);
    const dy = DOMAIN_H_MM / (NY - 1);

    // Initialize V linearly between electrodes for fast convergence
    for (let j = 0; j < NY; j++) {
      const y = j * dy;
      const guess = state.voltageKv * Math.max(0, Math.min(1, 1 - y / DOMAIN_H_MM));
      for (let i = 0; i < NX; i++) {
        const k = idx(i, j);
        V[k] = fixed[k] ? electrodeVal[k] : guess;
      }
    }

    // Successive Over-Relaxation (SOR)
    const omega = 1.84;
    const invDenom = 1 / (2 * (1 / (dx * dx) + 1 / (dy * dy)));
    const idx2 = 1 / (dx * dx);
    const idy2 = 1 / (dy * dy);

    for (let iter = 0; iter < 320; iter++) {
      for (let j = 1; j < NY - 1; j++) {
        for (let i = 1; i < NX - 1; i++) {
          const k = idx(i, j);
          if (fixed[k]) continue;
          const vNew = ((V[k - 1] + V[k + 1]) * idx2 + (V[k - NX] + V[k + NX]) * idy2) * invDenom;
          V[k] = V[k] + omega * (vNew - V[k]);
        }
      }
      // Open Neumann boundaries on domain edges (∂V/∂n = 0)
      for (let i = 0; i < NX; i++) {
        if (!fixed[idx(i, 0)]) V[idx(i, 0)] = V[idx(i, 1)];
        if (!fixed[idx(i, NY - 1)]) V[idx(i, NY - 1)] = V[idx(i, NY - 2)];
      }
      for (let j = 0; j < NY; j++) {
        if (!fixed[idx(0, j)]) V[idx(0, j)] = V[idx(1, j)];
        if (!fixed[idx(NX - 1, j)]) V[idx(NX - 1, j)] = V[idx(NX - 2, j)];
      }
    }

    // Compute E = -∇V (kV/mm)
    maxE = 0;
    for (let j = 1; j < NY - 1; j++) {
      for (let i = 1; i < NX - 1; i++) {
        const k = idx(i, j);
        if (fixed[k]) {
          Ex[k] = 0; Ey[k] = 0; Emag[k] = 0;
          continue;
        }
        const ex = -(V[k + 1] - V[k - 1]) / (2 * dx);
        const ey = -(V[k + NX] - V[k - NX]) / (2 * dy);
        const m = Math.hypot(ex, ey);
        Ex[k] = ex;
        Ey[k] = ey;
        Emag[k] = m;
        if (m > maxE) maxE = m;
      }
    }
  }

  function updateMetrics() {
    const eAv = state.voltageKv / Math.max(1, state.gapMm);
    let displayEMax = maxE;
    if (state.mode === 'plate') {
      // Evaluate central uniform region between plates (equivalent to Rogowski/Bruce rounded-edge profile)
      let centerMax = 0;
      const iMin = Math.round(NX * 0.35);
      const iMax = Math.round(NX * 0.65);
      for (let j = 1; j < NY - 1; j++) {
        for (let i = iMin; i <= iMax; i++) {
          const k = idx(i, j);
          if (!fixed[k] && Emag[k] > centerMax) centerMax = Emag[k];
        }
      }
      displayEMax = centerMax > 0 ? centerMax : eAv;
    }
    const eta = displayEMax > 1e-6 ? Math.min(1.0, eAv / displayEMax) : 1.0;

    const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setEl('fem_eMaxVal', `${displayEMax.toFixed(2)} kV/mm`);
    setEl('fem_eAvVal', `${eAv.toFixed(2)} kV/mm`);
    setEl('fem_etaVal', eta.toFixed(3));

    const statusEl = document.getElementById('fem_statusBadge');
    if (statusEl) {
      const airBreakdown = 3.0; // approx AC peak air breakdown ~3 kV/mm
      if (eAv >= airBreakdown || (state.mode === 'plate' && displayEMax >= airBreakdown)) {
        statusEl.textContent = '⚡ BREAKDOWN! (ทะลุฉนวนอากาศทั้งแกป)';
        statusEl.style.background = '#7f1d1d';
        statusEl.style.color = '#fecaca';
        statusEl.style.borderColor = '#ef4444';
      } else if (displayEMax >= airBreakdown) {
        statusEl.textContent = '✦ CORONA ONSET! (สนามไฟฟ้าปลายอิเล็กโทรด ≥ 3 kV/mm)';
        statusEl.style.background = '#78350f';
        statusEl.style.color = '#fde68a';
        statusEl.style.borderColor = '#f59e0b';
      } else {
        statusEl.textContent = '✓ SAFE INSULATION (ฉนวนอากาศยังปลอดภัย < 3 kV/mm)';
        statusEl.style.background = '#14532d';
        statusEl.style.color = '#bbf7d0';
        statusEl.style.borderColor = '#22c55e';
      }
    }
  }

  function drawContours(ctx, plotX, plotY, plotW, plotH) {
    const levels = 9;
    ctx.strokeStyle = state.viewMode === 'efield' ? 'rgba(255, 255, 255, 0.58)' : 'rgba(11, 30, 61, 0.55)';
    ctx.lineWidth = 1.05;
    const cellW = plotW / (NX - 1);
    const cellH = plotH / (NY - 1);

    for (let lv = 1; lv < levels; lv++) {
      const thresh = (lv / levels) * state.voltageKv;
      ctx.beginPath();
      for (let j = 0; j < NY - 1; j++) {
        for (let i = 0; i < NX - 1; i++) {
          const v0 = V[idx(i, j)] - thresh;
          const v1 = V[idx(i + 1, j)] - thresh;
          const v2 = V[idx(i + 1, j + 1)] - thresh;
          const v3 = V[idx(i, j + 1)] - thresh;

          const pts = [];
          const addEdge = (va, vb, xa, ya, xb, yb) => {
            if ((va < 0 && vb >= 0) || (va >= 0 && vb < 0)) {
              const t = va / (va - vb);
              pts.push([xa + t * (xb - xa), ya + t * (yb - ya)]);
            }
          };
          addEdge(v0, v1, i, j, i + 1, j);
          addEdge(v1, v2, i + 1, j, i + 1, j + 1);
          addEdge(v2, v3, i + 1, j + 1, i, j + 1);
          addEdge(v3, v0, i, j + 1, i, j);

          if (pts.length >= 2) {
            ctx.moveTo(plotX + pts[0][0] * cellW, plotY + pts[0][1] * cellH);
            ctx.lineTo(plotX + pts[1][0] * cellW, plotY + pts[1][1] * cellH);
          }
        }
      }
      ctx.stroke();
    }
  }

  function drawVectors(ctx, plotX, plotY, plotW, plotH) {
    const step = 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.1;

    for (let j = 3; j < NY - 3; j += step) {
      for (let i = 3; i < NX - 3; i += step) {
        const k = idx(i, j);
        if (fixed[k]) continue;
        const m = Emag[k];
        if (m < maxE * 0.04) continue;
        const ux = Ex[k] / m;
        const uy = Ey[k] / m;
        const len = 7 + 8 * Math.min(1, m / (maxE * 0.7));
        const sx = plotX + (i / (NX - 1)) * plotW;
        const sy = plotY + (j / (NY - 1)) * plotH;
        const ex = sx + ux * len;
        const ey = sy + uy * len;

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Arrowhead
        const ang = Math.atan2(uy, ux);
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 4 * Math.cos(ang - 0.55), ey - 4 * Math.sin(ang - 0.55));
        ctx.lineTo(ex - 4 * Math.cos(ang + 0.55), ey - 4 * Math.sin(ang + 0.55));
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function render() {
    if (!canvas) return;
    solveLaplace();
    updateMetrics();

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 720, 320);
    const cssH = Math.max(rect.height || 410, 280);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dark CAD frame background
    ctx.fillStyle = '#0c1524';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 24, right: 86, bottom: 26, left: 20 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;
    lastDrawRect = { plotX: pad.left, plotY: pad.top, plotW, plotH };

    // Build offscreen heatmap image at mesh resolution
    const off = document.createElement('canvas');
    off.width = NX;
    off.height = NY;
    const octx = off.getContext('2d');
    const img = octx.createImageData(NX, NY);

    const scaleMax = state.viewMode === 'efield' ? Math.max(0.5, maxE) : Math.max(1, state.voltageKv);

    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const k = idx(i, j);
        const p = k * 4;
        if (fixed[k]) {
          // Metallic electrode color
          const isHv = electrodeVal[k] > 0;
          img.data[p] = isHv ? 215 : 165;
          img.data[p + 1] = isHv ? 200 : 175;
          img.data[p + 2] = isHv ? 175 : 190;
          img.data[p + 3] = 255;
        } else {
          const raw = state.viewMode === 'efield' ? Emag[k] : V[k];
          // Slight gamma for efield so mid-range gradient reads clearly
          const norm = state.viewMode === 'efield'
            ? Math.pow(Math.min(1, raw / scaleMax), 0.72)
            : Math.min(1, raw / scaleMax);
          const [r, g, b] = colormap(norm);
          img.data[p] = r;
          img.data[p + 1] = g;
          img.data[p + 2] = b;
          img.data[p + 3] = 255;
        }
      }
    }
    octx.putImageData(img, 0, 0);

    // Draw smooth heatmap
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, pad.left, pad.top, plotW, plotH);

    // Corona glow highlight (|E| >= 3 kV/mm in air)
    if (state.showCorona && state.mode !== 'plate' && maxE >= 3.0) {
      ctx.save();
      for (let j = 1; j < NY - 1; j++) {
        for (let i = 1; i < NX - 1; i++) {
          const k = idx(i, j);
          if (!fixed[k] && Emag[k] >= 3.0) {
            const sx = pad.left + (i / (NX - 1)) * plotW;
            const sy = pad.top + (j / (NY - 1)) * plotH;
            ctx.fillStyle = 'rgba(255, 190, 255, 0.34)';
            ctx.beginPath();
            ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    if (state.showContours) drawContours(ctx, pad.left, pad.top, plotW, plotH);
    if (state.showVectors) drawVectors(ctx, pad.left, pad.top, plotW, plotH);

    // Border & label
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    const titleStr = state.viewMode === 'efield'
      ? `COMSOL-Style Solver: Surface |E| (kV/mm) • U = ${state.voltageKv} kV • d = ${state.gapMm} mm`
      : `COMSOL-Style Solver: Potential V (kV) • U = ${state.voltageKv} kV • d = ${state.gapMm} mm`;
    ctx.fillText(titleStr, pad.left, pad.top - 6);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`0 mm ←  กว้าง ${DOMAIN_W_MM} mm  →`, pad.left + plotW / 2, pad.top + plotH + 7);

    // Draw right-side Color Bar Legend
    const barX = pad.left + plotW + 18;
    const barW = 16;
    for (let y = 0; y < plotH; y++) {
      const t = 1 - y / plotH;
      const [r, g, b] = colormap(t);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(barX, pad.top + y, barW, 1.5);
    }
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(barX, pad.top, barW, plotH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const ticks = 5;
    for (let t = 0; t <= ticks; t++) {
      const frac = t / ticks;
      const rawVal = state.viewMode === 'efield'
        ? Math.pow(frac, 1 / 0.72) * scaleMax
        : frac * scaleMax;
      const sy = pad.top + plotH - frac * plotH;
      ctx.fillText(rawVal.toFixed(1), barX + barW + 6, sy);
    }
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(state.viewMode === 'efield' ? 'kV/mm' : 'kV', barX + barW / 2, pad.top - 5);
  }

  function handleHover(e) {
    if (!canvas || !tooltipEl || !lastDrawRect) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { plotX, plotY, plotW, plotH } = lastDrawRect;
    if (mx < plotX || mx > plotX + plotW || my < plotY || my > plotY + plotH) {
      tooltipEl.style.display = 'none';
      return;
    }
    const i = Math.round(((mx - plotX) / plotW) * (NX - 1));
    const j = Math.round(((my - plotY) / plotH) * (NY - 1));
    const k = idx(i, j);
    const xMm = (i / (NX - 1)) * DOMAIN_W_MM;
    const yMm = (j / (NY - 1)) * DOMAIN_H_MM;
    tooltipEl.innerHTML = fixed[k]
      ? `<strong>Electrode</strong><br>V = ${electrodeVal[k].toFixed(1)} kV`
      : `(${xMm.toFixed(1)}, ${yMm.toFixed(1)}) mm<br>V = ${V[k].toFixed(2)} kV<br>|E| = ${Emag[k].toFixed(2)} kV/mm`;
    tooltipEl.style.display = 'block';
    tooltipEl.style.left = Math.min(mx + 14, rect.width - 155) + 'px';
    tooltipEl.style.top = Math.max(my - 54, 8) + 'px';
  }

  function exportPNG() {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `ENGEE121-Lab3-EField-${state.mode}-${state.voltageKv}kV-${state.gapMm}mm.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  }

  function init() {
    canvas = document.getElementById('l3_femCanvas');
    tooltipEl = document.getElementById('l3_femTooltip');
    if (!canvas) return;

    canvas.addEventListener('mousemove', handleHover);
    canvas.addEventListener('mouseleave', () => { if (tooltipEl) tooltipEl.style.display = 'none'; });

    const setRadiusLimits = () => {
      const rSlider = document.getElementById('fem_radiusSlider');
      const rLabel = document.getElementById('fem_radiusLabel');
      const rVal = document.getElementById('fem_radiusVal');
      const rWrap = document.getElementById('fem_radiusWrap');
      if (state.mode === 'plate') {
        rWrap.style.opacity = '0.35';
        rSlider.disabled = true;
        rLabel.textContent = 'รัศมีอิเล็กโทรด (ไม่ใช้กับ Plate–Plate)';
      } else if (state.mode === 'sphere') {
        rWrap.style.opacity = '1';
        rSlider.disabled = false;
        rSlider.min = '6'; rSlider.max = '20'; rSlider.step = '1';
        if (state.radiusMm < 6 || state.radiusMm > 20) state.radiusMm = 14;
        rSlider.value = String(state.radiusMm);
        rLabel.textContent = 'รัศมีทรงกลม r (mm)';
        rVal.textContent = `${state.radiusMm} mm`;
      } else {
        rWrap.style.opacity = '1';
        rSlider.disabled = false;
        rSlider.min = '0.9'; rSlider.max = '4.5'; rSlider.step = '0.3';
        if (state.radiusMm > 4.5) state.radiusMm = 1.2;
        rSlider.value = String(state.radiusMm);
        rLabel.textContent = 'รัศมีปลายเข็ม r_tip (mm)';
        rVal.textContent = `${state.radiusMm.toFixed(1)} mm`;
      }
    };

    document.querySelectorAll('[data-fem-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.femMode;
        document.querySelectorAll('[data-fem-mode]').forEach((b) => b.classList.toggle('active', b === btn));
        setRadiusLimits();
        render();
      });
    });

    const vSlider = document.getElementById('fem_voltSlider');
    const vVal = document.getElementById('fem_voltVal');
    vSlider.addEventListener('input', () => {
      state.voltageKv = Number(vSlider.value);
      vVal.textContent = `${state.voltageKv} kV`;
      render();
    });

    const gSlider = document.getElementById('fem_gapSlider');
    const gVal = document.getElementById('fem_gapVal');
    gSlider.addEventListener('input', () => {
      state.gapMm = Number(gSlider.value);
      gVal.textContent = `${state.gapMm} mm`;
      render();
    });

    const rSlider = document.getElementById('fem_radiusSlider');
    const rVal = document.getElementById('fem_radiusVal');
    rSlider.addEventListener('input', () => {
      state.radiusMm = Number(rSlider.value);
      rVal.textContent = state.mode === 'point' ? `${state.radiusMm.toFixed(1)} mm` : `${state.radiusMm} mm`;
      render();
    });

    document.getElementById('fem_viewMode').addEventListener('change', (e) => {
      state.viewMode = e.target.value;
      render();
    });
    document.getElementById('fem_chkContours').addEventListener('change', (e) => {
      state.showContours = e.target.checked;
      render();
    });
    document.getElementById('fem_chkVectors').addEventListener('change', (e) => {
      state.showVectors = e.target.checked;
      render();
    });
    document.getElementById('fem_chkCorona').addEventListener('change', (e) => {
      state.showCorona = e.target.checked;
      render();
    });
    document.getElementById('fem_btnExportPng').addEventListener('click', () => {
      exportPNG();
      if (window.HVLab.App) window.HVLab.App.showToast('บันทึกภาพจำลองสนามไฟฟ้า (.png) แล้ว');
    });

    setRadiusLimits();
    render();
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 30));

  return { render };
})();
