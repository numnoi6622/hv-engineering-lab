/**
 * Interactive High-DPI Canvas Graph for Lab 1 Question 5:
 * Primary Voltage (Regulated Voltage, V) vs Secondary Voltage (kV)
 * Plots both Theoretical (U_out = 450 * U_in) and Measured (DSM Peak Voltmeter, kV),
 * with Linear Regression fit, R^2, interactive hover tooltips, and PNG export.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Chart = (function () {
  let canvas = null;
  let tooltipEl = null;
  let currentPoints = [];
  let plotPointsScreen = [];
  let lastRegression = null;

  function computeRegression(pts) {
    if (pts.length < 2) return null;
    const n = pts.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (const p of pts) {
      sumX += p.x;
      sumY += p.y;
      sumXY += p.x * p.y;
      sumX2 += p.x * p.x;
    }
    const denom = n * sumX2 - sumX * sumX;
    if (Math.abs(denom) < 1e-12) return null;
    const slope = (n * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / n;
    const meanY = sumY / n;
    let ssTot = 0, ssRes = 0;
    for (const p of pts) {
      const pred = slope * p.x + intercept;
      ssTot += (p.y - meanY) ** 2;
      ssRes += (p.y - pred) ** 2;
    }
    const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
    return { slope, intercept, r2 };
  }

  function niceStep(maxVal, targetTicks) {
    if (maxVal <= 0) return 10;
    const raw = maxVal / targetTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    let nice = 1;
    if (norm <= 1) nice = 1;
    else if (norm <= 2) nice = 2;
    else if (norm <= 2.5) nice = 2.5;
    else if (norm <= 5) nice = 5;
    else nice = 10;
    return nice * mag;
  }

  function draw(rows) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 680, 320);
    const cssH = Math.max(rect.height || 360, 260);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Extract valid points (Primary A in V, Calculated B in kV, Measured C in kV)
    const pts = [];
    rows.forEach((r, idx) => {
      const a = parseFloat(r.a);
      const c = parseFloat(r.c);
      if (Number.isFinite(a) && a >= 0 && Number.isFinite(c) && c >= 0) {
        pts.push({
          rowNo: idx + 1,
          x: a,
          y: c,
          yCalc: (a * 450) / 1000,
        });
      }
    });
    pts.sort((p1, p2) => p1.x - p2.x);
    currentPoints = pts;
    plotPointsScreen = [];

    const reg = computeRegression(pts);
    lastRegression = reg;

    // White background (important for PNG export & print)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 28, right: 28, bottom: 54, left: 66 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    // Determine axis bounds
    let maxX = 120;
    let maxY = 60;
    if (pts.length > 0) {
      const dataMaxX = Math.max(...pts.map((p) => p.x));
      const dataMaxY = Math.max(...pts.map((p) => Math.max(p.y, p.yCalc)));
      maxX = Math.max(dataMaxX * 1.15, 20);
      maxY = Math.max(dataMaxY * 1.18, 10);
    }

    const stepX = niceStep(maxX, 6);
    const stepY = niceStep(maxY, 6);
    const axisMaxX = Math.ceil(maxX / stepX) * stepX;
    const axisMaxY = Math.ceil(maxY / stepY) * stepY;

    const toX = (v) => pad.left + (v / axisMaxX) * plotW;
    const toY = (v) => pad.top + plotH - (v / axisMaxY) * plotH;

    // Gridlines
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';

    // Vertical grid & X ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let vx = 0; vx <= axisMaxX + 1e-9; vx += stepX) {
      const sx = toX(vx);
      ctx.beginPath();
      ctx.moveTo(sx, pad.top);
      ctx.lineTo(sx, pad.top + plotH);
      ctx.stroke();
      ctx.fillText(Number(vx.toFixed(1)).toString(), sx, pad.top + plotH + 8);
    }

    // Horizontal grid & Y ticks
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let vy = 0; vy <= axisMaxY + 1e-9; vy += stepY) {
      const sy = toY(vy);
      ctx.beginPath();
      ctx.moveTo(pad.left, sy);
      ctx.lineTo(pad.left + plotW, sy);
      ctx.stroke();
      ctx.fillText(Number(vy.toFixed(1)).toString(), pad.left - 10, sy);
    }

    // Axes border
    ctx.strokeStyle = '#0f294a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = '#0b1e3d';
    ctx.font = '600 12.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('แรงดันขดลวด Primary: Regulated Voltage, Uin (V)', pad.left + plotW / 2, cssH - 8);

    ctx.save();
    ctx.translate(18, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('แรงดันขดลวด Secondary, Uout (kV)', 0, 0);
    ctx.restore();

    // Theoretical reference line: U_out(kV) = 0.45 * U_in(V)
    const theoEndX = Math.min(axisMaxX, axisMaxY / 0.45);
    ctx.save();
    ctx.strokeStyle = '#c89b2f';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(theoEndX), toY(theoEndX * 0.45));
    ctx.stroke();
    ctx.restore();

    if (pts.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 14px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'กรอกข้อมูลคอลัมน์ (A) และ (C) ในตาราง 6.1 เพื่อแสดงกราฟความสัมพันธ์แบบเรียลไทม์',
        pad.left + plotW / 2,
        pad.top + plotH / 2
      );
      return reg;
    }

    // Linear regression trendline
    if (reg) {
      const xStart = 0;
      const yStart = Math.max(0, reg.intercept);
      const xEnd = axisMaxX;
      const yEnd = reg.slope * xEnd + reg.intercept;
      ctx.save();
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toX(xStart), toY(Math.min(axisMaxY, yStart)));
      ctx.lineTo(toX(xEnd), toY(Math.min(axisMaxY, Math.max(0, yEnd))));
      ctx.stroke();
      ctx.restore();
    }

    // Measured line connecting points
    ctx.strokeStyle = '#1c4280';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const sx = toX(p.x);
      const sy = toY(p.y);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();

    // Measured scatter points
    pts.forEach((p) => {
      const sx = toX(p.x);
      const sy = toY(p.y);
      plotPointsScreen.push({ ...p, sx, sy });

      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#0b1e3d';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#1c4280';
      ctx.fill();
    });

    // Regression equation badge on chart top-left
    if (reg) {
      const sign = reg.intercept >= 0 ? '+' : '-';
      const eqText = `Fit: Uout = ${reg.slope.toFixed(4)}·Uin ${sign} ${Math.abs(reg.intercept).toFixed(3)} kV  (R² = ${reg.r2.toFixed(5)})`;
      const ratioText = `Slope Ratio ≈ 1 : ${(reg.slope * 1000).toFixed(1)}`;
      ctx.font = '600 11.5px "JetBrains Mono", monospace';
      const boxW = Math.max(ctx.measureText(eqText).width, ctx.measureText(ratioText).width) + 20;
      const bx = pad.left + 12;
      const by = pad.top + 10;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, by, boxW, 42, 6) : ctx.rect(bx, by, boxW, 42);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0b1e3d';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(eqText, bx + 10, by + 7);
      ctx.fillStyle = '#15803d';
      ctx.fillText(ratioText, bx + 10, by + 23);
    }

    return reg;
  }

  function handleMouseMove(e) {
    if (!canvas || !tooltipEl || plotPointsScreen.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let nearest = null;
    let bestDist = 18;
    for (const pt of plotPointsScreen) {
      const dist = Math.hypot(pt.sx - mx, pt.sy - my);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = pt;
      }
    }

    if (nearest) {
      const errPct = nearest.yCalc > 0 ? (((nearest.y - nearest.yCalc) / nearest.yCalc) * 100) : 0;
      tooltipEl.innerHTML =
        `<strong>จุดที่ ${nearest.rowNo}</strong><br>` +
        `Primary (A): ${nearest.x.toFixed(2)} V<br>` +
        `Measured (C): ${nearest.y.toFixed(2)} kV<br>` +
        `Calculated (B): ${nearest.yCalc.toFixed(2)} kV<br>` +
        `Diff: ${errPct >= 0 ? '+' : ''}${errPct.toFixed(2)}%`;
      tooltipEl.style.display = 'block';
      const tipX = Math.min(nearest.sx + 14, rect.width - 175);
      const tipY = Math.max(nearest.sy - 48, 8);
      tooltipEl.style.left = tipX + 'px';
      tooltipEl.style.top = tipY + 'px';
    } else {
      tooltipEl.style.display = 'none';
    }
  }

  function exportPNG() {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'ENGEE121-Lab1-Primary-vs-Secondary-Graph.png';
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  }

  function init(canvasId, tooltipId) {
    canvas = document.getElementById(canvasId);
    tooltipEl = document.getElementById(tooltipId);
    if (!canvas) return;
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', () => {
      if (tooltipEl) tooltipEl.style.display = 'none';
    });
    window.addEventListener('resize', () => {
      if (window.HVLab.App && window.HVLab.App.redrawChart) {
        window.HVLab.App.redrawChart();
      }
    });
  }

  return {
    init,
    draw,
    exportPNG,
    getRegression: () => lastRegression,
  };
})();
