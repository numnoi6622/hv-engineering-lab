/**
 * High-DPI Canvas Charts for Experiment No. 2 (Sphere Gap):
 * 1) IEC Publ. 60 / IEC 60060-1 Absolute Humidity Chart (Temp °C vs Absolute Humidity g/m³
 *    with Relative Humidity curves 10% - 100% + live student operating point pin)
 * 2) Sphere Gap Breakdown Voltage Comparison Chart (Gap d cm vs U_IEC, U_calc, U_meas)
 */
window.HVLab = window.HVLab || {};

window.HVLab.HumidityChart = (function () {
  let canvas = null;
  let lastEnv = { tempC: 29.5, rhPct: 62 };

  function draw(tempC, rhPct) {
    if (!canvas) return;
    if (Number.isFinite(parseFloat(tempC)) && Number.isFinite(parseFloat(rhPct))) {
      lastEnv = { tempC: parseFloat(tempC), rhPct: parseFloat(rhPct) };
    }
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 660, 320);
    const cssH = Math.max(rect.height || 360, 260);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 30, right: 56, bottom: 50, left: 62 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    const minT = 0, maxT = 45;
    const minH = 0, maxH = 50;

    const toX = (t) => pad.left + ((t - minT) / (maxT - minT)) * plotW;
    const toY = (h) => pad.top + plotH - ((h - minH) / (maxH - minH)) * plotH;

    // Fine grid (IEC graph paper feel)
    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = 0.8;
    for (let t = 0; t <= maxT; t += 2.5) {
      const sx = toX(t);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
    }
    for (let h = 0; h <= maxH; h += 2.5) {
      const sy = toY(h);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
    }

    // Major grid
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let t = 0; t <= maxT; t += 5) {
      const sx = toX(t);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(String(t), sx, pad.top + plotH + 6);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let h = 0; h <= maxH; h += 5) {
      const sy = toY(h);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(String(h), pad.left - 8, sy);
    }

    // Standard reference h0 = 11 g/m^3 horizontal dashed line
    const y11 = toY(11);
    ctx.save();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, y11);
    ctx.lineTo(pad.left + plotW, y11);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#dc2626';
    ctx.font = '600 10.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('h₀ = 11 g/m³ (IEC Std.)', pad.left + 8, y11 - 3);

    // RH curves 10% to 100%
    const rhLevels = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const LAB2 = window.HVLab.LAB2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    rhLevels.forEach((rh) => {
      const isMajor = rh === 50 || rh === 100;
      ctx.strokeStyle = rh === 100 ? '#0b1e3d' : isMajor ? '#1c4280' : '#3b6cb5';
      ctx.lineWidth = isMajor ? 2 : 1.25;
      ctx.beginPath();
      let started = false;
      for (let t = minT; t <= maxT; t += 0.5) {
        const h = LAB2.calcAbsoluteHumidity(t, rh);
        if (h === null) continue;
        const sx = toX(t);
        const sy = toY(h);
        if (!started) { ctx.moveTo(sx, sy); started = true; }
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    });
    ctx.restore();

    // RH curve labels on right/top edges
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#0b1e3d';
    rhLevels.forEach((rh) => {
      const hAtMaxT = LAB2.calcAbsoluteHumidity(maxT, rh);
      if (hAtMaxT <= maxH - 1.5) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${rh}%`, pad.left + plotW + 5, toY(hAtMaxT));
      } else {
        // Find temperature where h == maxH
        let tHit = maxT;
        for (let t = minT; t <= maxT; t += 0.25) {
          if (LAB2.calcAbsoluteHumidity(t, rh) >= maxH) { tHit = t; break; }
        }
        if (tHit > minT + 1.5 && tHit < maxT - 1) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(`${rh}%`, toX(tHit), pad.top - 4);
        }
      }
    });

    // Plot border
    ctx.strokeStyle = '#0b1e3d';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Axis titles
    ctx.fillStyle = '#0b1e3d';
    ctx.font = '600 12.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('อุณหภูมิอากาศ (°C) — Ambient Temperature', pad.left + plotW / 2, cssH - 8);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('ความชื้นสัมบูรณ์ h (g/m³)', 0, 0);
    ctx.restore();

    // Live operating point pin
    const curT = parseFloat(tempC);
    const curRH = parseFloat(rhPct);
    const curH = LAB2.calcAbsoluteHumidity(curT, curRH);
    if (curH !== null && curT >= minT && curT <= maxT) {
      const px = toX(curT);
      const py = toY(Math.min(maxH, Math.max(minH, curH)));

      ctx.save();
      ctx.strokeStyle = '#c89b2f';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top + plotH);
      ctx.lineTo(px, py);
      ctx.lineTo(pad.left, py);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#c89b2f';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#0b1e3d';
      ctx.stroke();

      const label = `(${curT.toFixed(1)}°C, ${curRH.toFixed(0)}%) → h = ${curH.toFixed(2)} g/m³`;
      ctx.font = '600 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(label).width + 14;
      const bx = px + tw + 12 < pad.left + plotW ? px + 10 : px - tw - 10;
      const by = Math.max(py - 26, pad.top + 6);
      ctx.fillStyle = 'rgba(11, 30, 61, 0.92)';
      ctx.fillRect(bx, by, tw, 22);
      ctx.fillStyle = '#dfb751';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 7, by + 11);
    }
  }

  function exportPNG() {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'IEC-Publ60-Absolute-Humidity-Chart.png';
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  }

  function init(canvasId) {
    canvas = document.getElementById(canvasId);
    if (!canvas) return;
    window.addEventListener('resize', () => {
      if (canvas && canvas.offsetParent !== null) {
        draw(lastEnv.tempC, lastEnv.rhPct);
      }
    });
  }

  return { init, draw, exportPNG };
})();

window.HVLab.Lab2BreakdownChart = (function () {
  let canvas = null;

  function draw(points) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 660, 320);
    const cssH = Math.max(rect.height || 310, 230);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 26, right: 26, bottom: 48, left: 62 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    let maxX = 6.5;
    let maxY = 170;
    points.forEach((p) => {
      if (Number.isFinite(p.dCm)) maxX = Math.max(maxX, p.dCm + 0.5);
      if (p.uIec) maxY = Math.max(maxY, p.uIec * 1.12);
      if (p.uCalc) maxY = Math.max(maxY, p.uCalc * 1.12);
      if (p.uMeas) maxY = Math.max(maxY, p.uMeas * 1.12);
    });
    maxX = Math.ceil(maxX);
    maxY = Math.ceil(maxY / 20) * 20;

    const toX = (d) => pad.left + (d / maxX) * plotW;
    const toY = (v) => pad.top + plotH - (v / maxY) * plotH;

    // Grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const stepX = maxX > 10 ? 2 : 1;
    for (let d = 0; d <= maxX; d += stepX) {
      const sx = toX(d);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(d.toFixed(1), sx, pad.top + plotH + 6);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const stepY = maxY > 200 ? 40 : 20;
    for (let v = 0; v <= maxY; v += stepY) {
      const sy = toY(v);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(String(v), pad.left - 8, sy);
    }

    // Axes
    ctx.strokeStyle = '#0b1e3d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = '#0b1e3d';
    ctx.font = '600 12px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('ระยะห่างแกปทรงกลม d (cm)', pad.left + plotW / 2, cssH - 8);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('แรงดันเบรกดาวน์ยอดคลื่น (kV peak)', 0, 0);
    ctx.restore();

    function drawSeries(key, color, dashed, radius) {
      const valid = points.filter((p) => Number.isFinite(p[key]));
      if (valid.length === 0) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = dashed ? 2 : 2.5;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      valid.forEach((p, i) => {
        const sx = toX(p.dCm);
        const sy = toY(p[key]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();

      valid.forEach((p) => {
        ctx.beginPath();
        ctx.arc(toX(p.dCm), toY(p[key]), radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = color;
        ctx.stroke();
      });
    }

    drawSeries('uIec', '#0b1e3d', true, 4);
    drawSeries('uCalc', '#c89b2f', false, 4.5);
    drawSeries('uMeas', '#16a34a', false, 5);
  }

  function init(canvasId) {
    canvas = document.getElementById(canvasId);
  }

  return { init, draw };
})();
