/**
 * Realistic 3D Interactive Insulator Flashover & Pollution Simulator (Experiment No. 5)
 * - 3D Perspective Projection with Drag-to-Orbit camera (Yaw/Pitch) & Wheel Zoom
 * - Revolved 3D ceramic sheds with specular glaze lighting, underside shadows, metal cap/pin & crossarm
 * - 3D dust (NSDD) & salt crystal (ESDD) coating around the full circumference (IEC 60815)
 * - Animated 3D rain, salt fog mist, dry-band scintillation sparks, and 3D flashover arc
 * - Integrated Simulation Results Log Table with LocalStorage persistence & CSV export
 * - Web Audio API integration (hum, rain, corona hiss, scintillation crackles, flashover bang)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab5Sim = (function () {
  const SIM_LOG_KEY = 'rmutl_engee121_lab5_simlog_v1';

  const state = {
    viewMode: '3d',     // '2d' | '3d' | 'realistic'
    insKey: 'linePost', // 'stationPost' | 'suspension' | 'pinPost' | 'linePost' | 'pinType'
    cond: 'dry',        // 'dry' | 'wet'
    esdd: 0.0,          // 0.00 - 0.40 mg/cm²
    nsdd: 0.0,          // 0.00 - 1.00 mg/cm²
    voltageKv: 0,       // 0 - 100 kV
    ramping: false,
    phase: 0,
    // 3D Camera Orbit state
    yaw: 0.35,
    pitch: 0.24,
    zoom: 1.0,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    rain: [],
    specks3D: [],
    simLogs: [],
  };

  // Preload real RMUTL lab backdrop & cutout insulator photos (remove white studio background seamlessly)
  const labBgImg = new Image();
  labBgImg.src = 'assets/images/lab5/fig5-5-setup.jpg';
  const insPhotos = {};
  const PHOTO_MAP = {
    stationPost: 'assets/images/lab5/station-post.jpg',
    suspension: 'assets/images/lab5/suspension.jpg',
    pinPost: 'assets/images/lab5/pin-post.jpg',
    linePost: 'assets/images/lab5/line-post.jpg',
    pinType: 'assets/images/lab5/pin-type.jpg',
  };

  function makeCutoutCanvas(img) {
    const cw = img.naturalWidth;
    const ch = img.naturalHeight;
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0);
    try {
      const idata = octx.getImageData(0, 0, cw, ch);
      const d = idata.data;
      // Flood-fill / bright-edge background removal for near-white pixels
      const isBg = (i) => {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        return lum > 228 && sat < 24;
      };
      const visited = new Uint8Array(cw * ch);
      const stack = [];
      for (let x = 0; x < cw; x++) {
        stack.push(x, (ch - 1) * cw + x);
      }
      for (let y = 0; y < ch; y++) {
        stack.push(y * cw, y * cw + (cw - 1));
      }
      while (stack.length > 0) {
        const pos = stack.pop();
        if (visited[pos]) continue;
        visited[pos] = 1;
        const pi = pos * 4;
        if (!isBg(pi)) continue;
        d[pi + 3] = 0; // transparent
        const x = pos % cw;
        const y = (pos - x) / cw;
        if (x > 0) stack.push(pos - 1);
        if (x < cw - 1) stack.push(pos + 1);
        if (y > 0) stack.push(pos - cw);
        if (y < ch - 1) stack.push(pos + cw);
      }
      octx.putImageData(idata, 0, 0);
    } catch (e) {}
    return off;
  }

  Object.keys(PHOTO_MAP).forEach((k) => {
    const im = new Image();
    im.onload = () => { insPhotos[k] = makeCutoutCanvas(im); };
    im.src = PHOTO_MAP[k];
  });

  let canvas = null;
  let rafId = null;
  let onRecordCb = null;

  for (let i = 0; i < 70; i++) {
    state.rain.push({
      x: (Math.random() - 0.5) * 320,
      y: -170 + Math.random() * 340,
      z: (Math.random() - 0.5) * 260,
      len: 14 + Math.random() * 14,
      spd: 4.5 + Math.random() * 3.0,
    });
  }

  for (let i = 0; i < 160; i++) {
    state.specks3D.push({
      angle: Math.random() * Math.PI * 2,
      radFrac: 0.32 + Math.random() * 0.65,
      yFrac: Math.random(),
      r: 1.0 + Math.random() * 2.1,
      isSalt: i % 2 === 0,
    });
  }

  const BASE_FLASHOVER = {
    stationPost: { dry: 47.0, wet: 29.0, sheds: 3, shedR: 52, coreR: 20, height: 150, name: 'Station Post' },
    suspension: { dry: 52.5, wet: 29.5, sheds: 3, shedR: 62, coreR: 22, height: 175, name: 'Suspension' },
    pinPost: { dry: 59.0, wet: 44.5, sheds: 4, shedR: 50, coreR: 18, height: 170, name: 'Pin Post' },
    linePost: { dry: 76.8, wet: 58.6, sheds: 6, shedR: 54, coreR: 17, height: 185, name: 'Line Post' },
    pinType: { dry: 69.0, wet: 52.0, sheds: 3, shedR: 66, coreR: 24, height: 145, name: 'Pin Type' },
  };

  function loadSimLogs() {
    try {
      const raw = localStorage.getItem(SIM_LOG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) state.simLogs = parsed;
      }
    } catch (e) {}
  }

  function saveSimLogs() {
    try {
      localStorage.setItem(SIM_LOG_KEY, JSON.stringify(state.simLogs));
    } catch (e) {}
  }

  function getPollutionClass(esdd) {
    if (esdd <= 0.005) return { label: 'Clean (สะอาด)', short: 'Clean', color: '#22c55e', bg: '#14532d' };
    if (esdd < 0.03) return { label: 'Very Light (น้อยมาก)', short: 'Very Light', color: '#86efac', bg: '#14532d' };
    if (esdd < 0.06) return { label: 'Light (เบา)', short: 'Light', color: '#fde047', bg: '#713f12' };
    if (esdd < 0.12) return { label: 'Medium (ปานกลาง)', short: 'Medium', color: '#fb923c', bg: '#7c2d12' };
    if (esdd < 0.25) return { label: 'Heavy (หนัก)', short: 'Heavy', color: '#f87171', bg: '#7f1d1d' };
    return { label: 'Very Heavy (หนักมาก)', short: 'Very Heavy', color: '#fca5a5', bg: '#450a0a' };
  }

  function calcFlashoverKv(overrideEsdd, overrideNsdd) {
    const esdd = overrideEsdd !== undefined ? overrideEsdd : state.esdd;
    const nsdd = overrideNsdd !== undefined ? overrideNsdd : state.nsdd;
    const base = BASE_FLASHOVER[state.insKey][state.cond];
    const env = window.HVLab.Lab5App && window.HVLab.Lab5App.getEnv ? window.HVLab.Lab5App.getEnv() : null;
    let atmFactor = 1.0;
    if (env && env.kd && env.kh) {
      atmFactor = state.cond === 'dry' ? (env.kd / env.kh) * 1.06 : env.kd * 1.06;
    }
    atmFactor = Math.max(0.85, Math.min(1.15, atmFactor));

    let pollFactor = 1.0;
    if (state.cond === 'wet') {
      const saltDrop = 1 / (1 + 1.45 * Math.pow(esdd, 0.42));
      const dustDrop = 1 - 0.18 * nsdd;
      pollFactor = Math.max(0.28, saltDrop * dustDrop);
    } else {
      const saltDrop = 1 - 0.22 * esdd;
      const dustDrop = 1 - 0.14 * nsdd;
      pollFactor = Math.max(0.72, saltDrop * dustDrop);
    }
    return Math.round(base * atmFactor * pollFactor * 10) / 10;
  }

  // ---- 3D Projection Helper ----
  function project(x, y, z, cx, cy) {
    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);
    const cosX = Math.cos(state.pitch);
    const sinX = Math.sin(state.pitch);

    // Rotate Y (yaw)
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    // Rotate X (pitch)
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const fov = 560 * state.zoom;
    const dist = 420;
    const scale = fov / Math.max(60, dist + z2);
    return { sx: cx + x1 * scale, sy: cy + y2 * scale, z: z2, scale };
  }

  function drawCylinder3D(ctx, yTop, yBot, rTop, rBot, cx, cy, colorFn, segs) {
    const n = segs || 28;
    const faces = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const p0 = project(Math.cos(a0) * rTop, yTop, Math.sin(a0) * rTop, cx, cy);
      const p1 = project(Math.cos(a1) * rTop, yTop, Math.sin(a1) * rTop, cx, cy);
      const p2 = project(Math.cos(a1) * rBot, yBot, Math.sin(a1) * rBot, cx, cy);
      const p3 = project(Math.cos(a0) * rBot, yBot, Math.sin(a0) * rBot, cx, cy);
      const avgZ = (p0.z + p1.z + p2.z + p3.z) / 4;
      const midA = (a0 + a1) / 2;
      // Compute surface lighting relative to rotated camera + upper-left light source
      const nx = Math.cos(midA + state.yaw);
      const nz = Math.sin(midA + state.yaw);
      const light = Math.max(0.18, Math.min(1.0, 0.52 - nx * 0.35 - nz * 0.42));
      faces.push({ pts: [p0, p1, p2, p3], z: avgZ, light });
    }
    faces.sort((a, b) => b.z - a.z);
    for (const f of faces) {
      ctx.fillStyle = colorFn(f.light);
      ctx.beginPath();
      ctx.moveTo(f.pts[0].sx, f.pts[0].sy);
      ctx.lineTo(f.pts[1].sx, f.pts[1].sy);
      ctx.lineTo(f.pts[2].sx, f.pts[2].sy);
      ctx.lineTo(f.pts[3].sx, f.pts[3].sy);
      ctx.closePath();
      ctx.fill();
    }
  }

  function porcelainColor(light) {
    // Rich brown ceramic glaze with specular sheen + subtle dust/salt tint
    const spec = Math.pow(light, 4) * 90;
    let r = Math.round(52 + light * 128 + spec + state.nsdd * 28 + state.esdd * 65);
    let g = Math.round(20 + light * 56 + spec * 0.8 + state.nsdd * 24 + state.esdd * 75);
    let b = Math.round(6 + light * 22 + spec * 0.65 + state.nsdd * 18 + state.esdd * 85);
    r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);
    return `rgb(${r},${g},${b})`;
  }

  function metalColor(light) {
    const v = Math.round(70 + light * 145);
    return `rgb(${v},${v + 6},${Math.min(255, v + 14)})`;
  }

  function drawDiscRing3D(ctx, y, rOuter, rInner, cx, cy, colorFn) {
    const n = 32;
    const quads = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const p0 = project(Math.cos(a0) * rOuter, y, Math.sin(a0) * rOuter, cx, cy);
      const p1 = project(Math.cos(a1) * rOuter, y, Math.sin(a1) * rOuter, cx, cy);
      const p2 = project(Math.cos(a1) * rInner, y - 8, Math.sin(a1) * rInner, cx, cy);
      const p3 = project(Math.cos(a0) * rInner, y - 8, Math.sin(a0) * rInner, cx, cy);
      const midA = (a0 + a1) / 2;
      const nx = Math.cos(midA + state.yaw);
      const nz = Math.sin(midA + state.yaw);
      const light = Math.max(0.22, Math.min(1.0, 0.58 - nx * 0.32 - nz * 0.44));
      quads.push({ pts: [p0, p1, p2, p3], z: (p0.z + p1.z + p2.z + p3.z) / 4, light });
    }
    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      ctx.fillStyle = colorFn(q.light);
      ctx.beginPath();
      ctx.moveTo(q.pts[0].sx, q.pts[0].sy);
      ctx.lineTo(q.pts[1].sx, q.pts[1].sy);
      ctx.lineTo(q.pts[2].sx, q.pts[2].sy);
      ctx.lineTo(q.pts[3].sx, q.pts[3].sy);
      ctx.closePath();
      ctx.fill();
      if (state.cond === 'wet') {
        ctx.strokeStyle = 'rgba(186,230,253,0.18)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }
  }

  function draw3DFlashoverArc(ctx, cx, cy, yTop, yBot, shedR, isPollutedWet) {
    const side = Math.sin(state.phase * 0.65) >= 0 ? 1 : -1;
    const baseAngle = side > 0 ? 0.3 : Math.PI - 0.3;
    const segs = 16;
    ctx.save();
    ctx.strokeStyle = isPollutedWet ? 'rgba(251, 191, 36, 0.96)' : 'rgba(216, 180, 254, 0.96)';
    ctx.lineWidth = 3.6;
    ctx.shadowColor = isPollutedWet ? '#f59e0b' : '#a855f7';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const bow = Math.sin(t * Math.PI) * (shedR + (isPollutedWet ? 12 : 24));
      const ang = baseAngle + (Math.random() - 0.5) * 0.25;
      const rad = i === 0 || i === segs ? 18 : bow + (Math.random() - 0.5) * 14;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const py = yTop + t * (yBot - yTop);
      const p = project(px, py, pz, cx, cy);
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.shadowBlur = 9;
    ctx.stroke();
    ctx.restore();
  }

  function draw2DView(ctx, w, h, uFo, ratio) {
    const spec = BASE_FLASHOVER[state.insKey];
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, state.cond === 'wet' ? '#0f172a' : '#0b192e');
    bg.addColorStop(1, state.cond === 'wet' ? '#1e293b' : '#15253d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle schematic grid
    ctx.strokeStyle = 'rgba(148,163,184,0.1)';
    ctx.lineWidth = 1;
    for (let x = 20; x < w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 20; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const cx = w * 0.5;
    const topY = 72;
    const botY = h - 78;
    const ih = botY - topY;

    // Crossarm & conductor
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - 115, botY + 26, 230, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 8, botY, 16, 28);
    ctx.fillRect(cx - 24, botY - 8, 48, 12);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 140, topY - 12); ctx.lineTo(cx + 140, topY - 12); ctx.stroke();

    // 2D Porcelain body
    const glaze = ctx.createLinearGradient(cx - 50, 0, cx + 50, 0);
    glaze.addColorStop(0, '#451a03');
    glaze.addColorStop(0.45, '#b45309');
    glaze.addColorStop(1, '#3b1502');
    ctx.fillStyle = glaze;
    ctx.fillRect(cx - 16, topY, 32, ih);

    for (let i = 0; i < spec.sheds; i++) {
      const sy = topY + ((i + 0.5) / spec.sheds) * ih;
      const sw = state.insKey === 'pinType' ? (44 + i * 16) : spec.shedR;
      ctx.beginPath();
      ctx.ellipse(cx, sy, sw, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = glaze; ctx.fill();
      if (state.nsdd > 0.02) { ctx.fillStyle = `rgba(180,155,120,${Math.min(0.45, state.nsdd * 0.42)})`; ctx.fill(); }
      if (state.esdd > 0.01) { ctx.fillStyle = `rgba(241,245,249,${Math.min(0.45, state.esdd * 1.1)})`; ctx.fill(); }
      ctx.strokeStyle = state.cond === 'wet' ? 'rgba(186,230,253,0.7)' : 'rgba(255,237,213,0.22)';
      ctx.lineWidth = 1.5; ctx.stroke();
    }

    drawOverlayEffects(ctx, w, h, cx, topY, botY, spec.shedR, uFo, ratio, false);
    drawHud(ctx, w, h, spec.name, uFo, '2D Schematic');
  }

  function drawRealisticView(ctx, w, h, uFo, ratio) {
    const spec = BASE_FLASHOVER[state.insKey];

    // Real RMUTL HV Lab Backdrop (darkened & moody)
    if (labBgImg.complete && labBgImg.naturalWidth > 0) {
      const imgRatio = labBgImg.naturalWidth / labBgImg.naturalHeight;
      const canRatio = w / h;
      let dw = w, dh = h, dx = 0, dy = 0;
      if (canRatio > imgRatio) { dh = w / imgRatio; dy = (h - dh) / 2; }
      else { dw = h * imgRatio; dx = (w - dw) / 2; }
      ctx.save();
      ctx.filter = 'blur(5px) brightness(0.32) contrast(1.12)';
      ctx.drawImage(labBgImg, dx, dy, dw, dh);
      ctx.restore();
    } else {
      ctx.fillStyle = '#090f1d';
      ctx.fillRect(0, 0, w, h);
    }

    // Studio radial spotlight vignette
    const spot = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, w * 0.65);
    spot.addColorStop(0, 'rgba(30, 58, 95, 0.18)');
    spot.addColorStop(1, 'rgba(4, 9, 20, 0.78)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const topY = 58;
    const botY = h - 72;
    const targetH = botY - topY;

    // Crossarm & conductor behind/above insulator
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - 140, botY - 8, 280, 12);
    ctx.strokeStyle = '#d4a63a';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx - 165, topY + 8); ctx.lineTo(cx + 165, topY + 8); ctx.stroke();

    // Draw Real Cutout Insulator Photograph seamlessly inside the dark HV lab bay
    const photo = insPhotos[state.insKey];
    if (photo && photo.width > 0 && photo.height > 0) {
      const pRatio = photo.width / photo.height;
      const drawH = targetH;
      const drawW = Math.min(w * 0.55, drawH * pRatio);
      const px = cx - drawW / 2;
      const py = topY;

      ctx.save();
      ctx.shadowColor = state.voltageKv >= uFo ? '#f59e0b' : 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = state.voltageKv >= uFo ? 28 : 20;
      ctx.drawImage(photo, px, py, drawW, drawH);
      ctx.restore();
    }

    drawOverlayEffects(ctx, w, h, cx, topY, botY, spec.shedR, uFo, ratio, true);
    drawHud(ctx, w, h, spec.name, uFo, 'Realistic (ภาพจริง)');
  }

  function drawOverlayEffects(ctx, w, h, cx, topY, botY, shedR, uFo, ratio, isPhoto) {
    const ih = botY - topY;
    // Dust/Salt specks
    const dustCount = Math.round(state.nsdd * 70);
    const saltCount = Math.round((state.esdd / 0.4) * 70);
    let dDrawn = 0, sDrawn = 0;
    for (const sp of state.specks3D) {
      const px = cx + Math.cos(sp.angle) * sp.radFrac * shedR;
      const py = topY + sp.yFrac * ih;
      if (sp.isSalt && sDrawn < saltCount) {
        ctx.fillStyle = state.cond === 'wet' ? 'rgba(224,242,254,0.85)' : 'rgba(255,255,255,0.88)';
        ctx.beginPath(); ctx.arc(px, py, sp.r * 0.85, 0, Math.PI * 2); ctx.fill();
        sDrawn++;
      } else if (!sp.isSalt && dDrawn < dustCount) {
        ctx.fillStyle = 'rgba(165,120,70,0.82)';
        ctx.beginPath(); ctx.arc(px, py, sp.r, 0, Math.PI * 2); ctx.fill();
        dDrawn++;
      }
    }

    // Rain & fog
    if (state.cond === 'wet') {
      if (state.esdd > 0.02) {
        ctx.fillStyle = `rgba(226,232,240,${Math.min(0.18, state.esdd * 0.42)})`;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(148, 210, 255, 0.52)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const drop of state.rain) {
        drop.y += drop.spd;
        if (drop.y > 160) drop.y = -170;
        const rx = w / 2 + drop.x * 1.9;
        const ry = h / 2 + drop.y * 1.25;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + drop.len);
      }
      ctx.stroke();
    }

    // Corona glow / dry-band sparks
    if (ratio >= 0.65 && ratio < 1.0) {
      const pulse = 0.5 + 0.45 * Math.sin(state.phase * 5);
      const glow = ctx.createRadialGradient(cx, topY + 12, 4, cx, topY + 12, 42);
      glow.addColorStop(0, `rgba(216,180,254,${0.85 * pulse})`);
      glow.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(cx, topY + 12, 42, 0, Math.PI * 2); ctx.fill();

      if (state.cond === 'wet' && (state.esdd > 0.02 || state.nsdd > 0.15)) {
        ctx.save();
        for (let i = 0; i < 3; i++) {
          if (Math.random() > 0.55) continue;
          const side = Math.random() > 0.5 ? 1 : -1;
          const sy = topY + Math.random() * ih * 0.85;
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(cx + side * 14, sy);
          ctx.lineTo(cx + side * (24 + Math.random() * 22), sy + 12);
          ctx.lineTo(cx + side * 18, sy + 24);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Flashover arc
    if (state.voltageKv >= uFo) {
      const side = Math.sin(state.phase * 0.7) >= 0 ? 1 : -1;
      const isPollutedWet = state.cond === 'wet' && state.esdd > 0.02;
      ctx.save();
      ctx.strokeStyle = isPollutedWet ? 'rgba(251,191,36,0.96)' : (isPhoto ? 'rgba(147,197,253,0.98)' : 'rgba(216,180,254,0.96)');
      ctx.lineWidth = 3.8;
      ctx.shadowColor = isPollutedWet ? '#f59e0b' : '#38bdf8';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(cx + side * 10, topY + 6);
      for (let i = 1; i < 14; i++) {
        const t = i / 14;
        const bow = Math.sin(t * Math.PI) * (shedR + (isPollutedWet ? 10 : 20));
        ctx.lineTo(cx + side * (12 + bow) + (Math.random() - 0.5) * 18, topY + t * ih);
      }
      ctx.lineTo(cx + side * 14, botY - 4);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHud(ctx, w, h, name, uFo, modeLabel) {
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${modeLabel} • AC 50 Hz: ${state.voltageKv.toFixed(1)} kV | ${name} (${state.cond.toUpperCase()})`, 14, 12);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(`ESDD: ${state.esdd.toFixed(2)} | NSDD: ${state.nsdd.toFixed(2)} mg/cm² | U_fo ≈ ${uFo.toFixed(1)} kV`, 14, 30);
  }

  function draw3DFrame() {
    if (!canvas) return;
    const uFo = calcFlashoverKv();
    if (state.ramping) {
      state.voltageKv = Math.min(100, state.voltageKv + 0.55);
      if (state.voltageKv >= uFo) {
        state.voltageKv = uFo;
        state.ramping = false;
      }
      updateUI();
    }

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(rect.width || 620, 320);
    const h = Math.max(rect.height || 405, 280);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ratio = state.voltageKv / Math.max(1, uFo);

    // Drive realistic HV audio when Lab 5 is active
    if (window.HVLab.Audio && window.HVLab.activeLab === 'lab5') {
      window.HVLab.Audio.updateLoop(ratio, {
        isWet: state.cond === 'wet',
        isPolluted: state.esdd >= 0.02 || state.nsdd >= 0.15,
        isBreakdown: state.voltageKv >= uFo,
        isDc: false,
      });
    }

    if (state.viewMode === '2d') {
      draw2DView(ctx, w, h, uFo, ratio);
      state.phase += 0.1;
      rafId = requestAnimationFrame(draw3DFrame);
      return;
    }

    if (state.viewMode === 'realistic') {
      drawRealisticView(ctx, w, h, uFo, ratio);
      state.phase += 0.1;
      rafId = requestAnimationFrame(draw3DFrame);
      return;
    }

    // 3D Studio Backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, w * 0.72);
    if (state.cond === 'wet') {
      bg.addColorStop(0, '#1e293b');
      bg.addColorStop(1, '#090f1d');
    } else {
      bg.addColorStop(0, '#162944');
      bg.addColorStop(1, '#07111f');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;

    // 3D Floor Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    const floorY = 128;
    for (let g = -160; g <= 160; g += 40) {
      const a = project(g, floorY, -160, cx, cy);
      const b = project(g, floorY, 160, cx, cy);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      const c = project(-160, floorY, g, cx, cy);
      const d = project(160, floorY, g, cx, cy);
      ctx.beginPath(); ctx.moveTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.stroke();
    }

    const spec = BASE_FLASHOVER[state.insKey];
    const yTop = -spec.height / 2;
    const yBot = spec.height / 2;

    // Grounded crossarm beam
    const armL = project(-125, yBot + 24, 0, cx, cy);
    const armR = project(125, yBot + 24, 0, cx, cy);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 13 * ((armL.scale + armR.scale) / 2);
    ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(armL.sx, armL.sy); ctx.lineTo(armR.sx, armR.sy); ctx.stroke();

    // Bottom metallic pin & flange
    drawCylinder3D(ctx, yBot - 6, yBot + 20, spec.coreR + 6, spec.coreR + 8, cx, cy, metalColor, 20);
    drawCylinder3D(ctx, yBot + 20, yBot + 36, 9, 9, cx, cy, metalColor, 14);

    // Core porcelain cylinder
    drawCylinder3D(ctx, yTop, yBot, spec.coreR, spec.coreR, cx, cy, porcelainColor, 24);

    // 3D Porcelain Sheds (drawn bottom-to-top for realistic perspective overlap)
    for (let i = spec.sheds - 1; i >= 0; i--) {
      const frac = (i + 0.5) / spec.sheds;
      const sy = yTop + frac * spec.height;
      const rOuter = state.insKey === 'pinType' ? spec.shedR * (0.72 + frac * 0.42) : spec.shedR;
      // Underside skirt
      drawCylinder3D(ctx, sy - 4, sy + 7, rOuter, rOuter * 0.88, cx, cy, (l) => porcelainColor(l * 0.72), 28);
      // Top glossy slanted shed surface
      drawDiscRing3D(ctx, sy - 2, rOuter, spec.coreR, cx, cy, porcelainColor);

      if (state.insKey === 'suspension' && i > 0) {
        const my = yTop + (i / spec.sheds) * spec.height;
        drawCylinder3D(ctx, my - 9, my + 5, 22, 22, cx, cy, metalColor, 18);
      }
    }

    // Top metallic cap / conductor groove
    drawCylinder3D(ctx, yTop - 22, yTop + 4, spec.coreR + 8, spec.coreR + 5, cx, cy, metalColor, 20);

    // Tensioned Overhead HV Conductor
    const wireL = project(-155, yTop - 16, 0, cx, cy);
    const wireR = project(155, yTop - 16, 0, cx, cy);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4.5 * ((wireL.scale + wireR.scale) / 2);
    ctx.beginPath(); ctx.moveTo(wireL.sx, wireL.sy); ctx.lineTo(wireR.sx, wireR.sy); ctx.stroke();

    // 3D Dust & Salt Crystal Particles on sheds
    const dustCount = Math.round(state.nsdd * 80);
    const saltCount = Math.round((state.esdd / 0.4) * 80);
    let dDrawn = 0, sDrawn = 0;
    for (const sp of state.specks3D) {
      const sy = yTop + sp.yFrac * spec.height;
      const rad = spec.coreR + sp.radFrac * (spec.shedR - spec.coreR);
      const px = Math.cos(sp.angle) * rad;
      const pz = Math.sin(sp.angle) * rad;
      const pr = project(px, sy, pz, cx, cy);
      if (pr.z > 25) continue; // simple back-face cull
      if (sp.isSalt && sDrawn < saltCount) {
        ctx.fillStyle = state.cond === 'wet' ? 'rgba(224,242,254,0.85)' : 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, sp.r * pr.scale * 0.85, 0, Math.PI * 2); ctx.fill();
        sDrawn++;
      } else if (!sp.isSalt && dDrawn < dustCount) {
        ctx.fillStyle = 'rgba(194,154,108,0.82)';
        ctx.beginPath(); ctx.arc(pr.sx, pr.sy, sp.r * pr.scale, 0, Math.PI * 2); ctx.fill();
        dDrawn++;
      }
    }

    // 3D Rain streaks (Wet mode)
    if (state.cond === 'wet') {
      if (state.esdd > 0.02) {
        ctx.fillStyle = `rgba(226,232,240,${Math.min(0.16, state.esdd * 0.38)})`;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.strokeStyle = 'rgba(148, 210, 255, 0.5)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (const drop of state.rain) {
        drop.y += drop.spd;
        if (drop.y > 160) drop.y = -170;
        const p1 = project(drop.x, drop.y, drop.z, cx, cy);
        const p2 = project(drop.x - 3, drop.y + drop.len, drop.z, cx, cy);
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
      }
      ctx.stroke();
    }

    // Corona & Dry-Band Sparks
    if (ratio >= 0.65 && ratio < 1.0) {
      const topPt = project(0, yTop - 6, 0, cx, cy);
      const pulse = 0.5 + 0.45 * Math.sin(state.phase * 5);
      const glow = ctx.createRadialGradient(topPt.sx, topPt.sy, 4, topPt.sx, topPt.sy, 38 * topPt.scale);
      glow.addColorStop(0, `rgba(216,180,254,${0.85 * pulse})`);
      glow.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(topPt.sx, topPt.sy, 38 * topPt.scale, 0, Math.PI * 2); ctx.fill();

      if (state.cond === 'wet' && (state.esdd > 0.02 || state.nsdd > 0.15)) {
        ctx.save();
        for (let i = 0; i < 3; i++) {
          if (Math.random() > 0.5) continue;
          const ang = Math.random() * Math.PI * 2;
          const sy = yTop + Math.random() * spec.height;
          const s1 = project(Math.cos(ang) * spec.shedR * 0.7, sy, Math.sin(ang) * spec.shedR * 0.7, cx, cy);
          const s2 = project(Math.cos(ang) * spec.shedR * 0.9, sy + 14, Math.sin(ang) * spec.shedR * 0.9, cx, cy);
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.moveTo(s1.sx, s1.sy); ctx.lineTo(s2.sx, s2.sy); ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 3D Flashover Arc
    if (state.voltageKv >= uFo) {
      draw3DFlashoverArc(ctx, cx, cy, yTop - 6, yBot + 6, spec.shedR, state.cond === 'wet' && state.esdd > 0.02);
    }

    // HUD Overlay
    ctx.fillStyle = '#dfb751';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`3D View • AC 50 Hz: ${state.voltageKv.toFixed(1)} kV | ${spec.name} (${state.cond.toUpperCase()})`, 14, 12);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(`ESDD: ${state.esdd.toFixed(2)} | NSDD: ${state.nsdd.toFixed(2)} mg/cm² | U_fo ≈ ${uFo.toFixed(1)} kV`, 14, 30);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('ลากเมาส์เพื่อหมุน 3D • Scroll เพื่อซูม', w - 12, h - 10);

    state.phase += 0.1;
    rafId = requestAnimationFrame(draw3DFrame);
  }

  function renderSimLogTable() {
    const tbody = document.getElementById('l5s_logTableBody');
    if (!tbody) return;
    if (state.simLogs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#64748b;padding:16px">ยังไม่มีผลการทดลองจากการจำลอง — กดปุ่ม <b>"＋ บันทึกผลลงตาราง Simulation"</b> ด้านบนเพื่อเก็บประวัติการทดลอง</td></tr>';
      return;
    }
    tbody.innerHTML = state.simLogs.map((row, idx) => `
      <tr>
        <td style="font-family:var(--font-mono);color:#64748b">${idx + 1}</td>
        <td style="font-weight:600">${row.insName}</td>
        <td><span style="padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600;background:${row.cond === 'wet' ? '#e0f2fe' : '#fef3c7'};color:${row.cond === 'wet' ? '#075985' : '#92400e'}">${row.cond === 'wet' ? 'เปียก (Wet)' : 'แห้ง (Dry)'}</span></td>
        <td style="font-family:var(--font-mono)">${Number(row.esdd).toFixed(2)}</td>
        <td style="font-family:var(--font-mono)">${Number(row.nsdd).toFixed(2)}</td>
        <td style="font-size:12px;font-weight:600">${row.iecLevel}</td>
        <td style="font-family:var(--font-mono);font-weight:700;color:var(--navy-900)">${Number(row.ufoKv).toFixed(1)}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:${Number(row.dropPct) > 20 ? '#dc2626' : '#15803d'}">${Number(row.dropPct) > 0 ? '-' + Number(row.dropPct).toFixed(1) + '%' : '0.0%'}</td>
        <td class="no-print"><button type="button" class="row-del-btn l5s-del-log" data-lidx="${idx}" title="ลบรายการ">✕</button></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.l5s-del-log').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.simLogs.splice(Number(btn.dataset.lidx), 1);
        saveSimLogs();
        renderSimLogTable();
      });
    });
  }

  function exportLogCSV() {
    if (state.simLogs.length === 0) {
      if (window.HVLab.App) window.HVLab.App.showToast('ยังไม่มีข้อมูลในตาราง Simulation ให้ส่งออก');
      return;
    }
    const header = 'No,Insulator,Condition,ESDD(mg/cm2),NSDD(mg/cm2),IEC_60815,Ufo(kV),DropVsClean(%)\n';
    const body = state.simLogs.map((r, i) =>
      `${i + 1},"${r.insName}",${r.cond},${r.esdd},${r.nsdd},"${r.iecLevel}",${r.ufoKv},${r.dropPct}`
    ).join('\n');
    const blob = new Blob(['\ufeff' + header + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ENGEE121-Lab5-Simulation-Log.csv';
    a.click();
    URL.revokeObjectURL(url);
    if (window.HVLab.App) window.HVLab.App.showToast('ส่งออกตารางผลจำลอง (.csv) เรียบร้อยแล้ว');
  }

  function updateUI() {
    const uFo = calcFlashoverKv();
    const ratio = uFo > 0 ? state.voltageKv / uFo : 0;
    const pCls = getPollutionClass(state.esdd);

    const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setEl('l5s_voltVal', `${state.voltageKv.toFixed(1)} kV`);
    setEl('l5s_esddVal', `${state.esdd.toFixed(2)} mg/cm²`);
    setEl('l5s_nsddVal', `${state.nsdd.toFixed(2)} mg/cm²`);
    setEl('l5s_ufoVal', `${uFo.toFixed(1)} kV`);
    setEl('l5s_pctVal', `${Math.min(100, Math.round(ratio * 100))}%`);

    const pBadge = document.getElementById('l5s_pollBadge');
    if (pBadge) {
      pBadge.textContent = `IEC 60815: ${pCls.label}`;
      pBadge.style.color = pCls.color;
      pBadge.style.background = pCls.bg;
    }

    const slider = document.getElementById('l5s_voltSlider');
    if (slider) slider.value = String(state.voltageKv);
    const eSlider = document.getElementById('l5s_esddSlider');
    if (eSlider) eSlider.value = String(state.esdd);
    const nSlider = document.getElementById('l5s_nsddSlider');
    if (nSlider) nSlider.value = String(state.nsdd);

    const status = document.getElementById('l5s_statusBadge');
    if (status) {
      if (state.voltageKv >= uFo) {
        status.textContent = `⚡ FLASHOVER! เกิดวาบไฟตามผิวที่ ${uFo.toFixed(1)} kV`;
        status.style.background = '#7f1d1d'; status.style.color = '#fecaca'; status.style.borderColor = '#ef4444';
      } else if (ratio >= 0.65) {
        status.textContent = state.cond === 'wet' && (state.esdd >= 0.03 || state.nsdd >= 0.2)
          ? '✦ DRY-BAND SCINTILLATION! (ประกายไฟผิวปนเปื้อนรุนแรง)'
          : '✦ CORONA ONSET (เกิดโคโรนารอบหัวครอบลูกถ้วย)';
        status.style.background = '#78350f'; status.style.color = '#fde68a'; status.style.borderColor = '#f59e0b';
      } else {
        status.textContent = '✓ INSULATOR WITHSTAND (ลูกถ้วยฉนวนทนแรงดันได้ปกติ)';
        status.style.background = '#14532d'; status.style.color = '#bbf7d0'; status.style.borderColor = '#22c55e';
      }
    }

    const rampBtn = document.getElementById('l5s_btnAutoRamp');
    if (rampBtn) rampBtn.textContent = state.ramping ? '⏹ หยุดเพิ่มแรงดัน' : '⚡ เพิ่มแรงดันอัตโนมัติ (Auto Ramp)';

    const recBtn = document.getElementById('l5s_btnRecord');
    if (recBtn) {
      recBtn.textContent = `＋ บันทึก ${uFo.toFixed(1)} kV ลงตาราง 6 (${state.cond === 'dry' ? 'แห้ง' : 'เปียก'})`;
    }
  }

  function applyPreset(preset) {
    if (preset === 'clean') { state.esdd = 0.0; state.nsdd = 0.0; }
    else if (preset === 'dust') { state.esdd = 0.04; state.nsdd = 0.45; }
    else if (preset === 'salt') { state.esdd = 0.18; state.nsdd = 0.15; }
    else if (preset === 'heavy') { state.esdd = 0.32; state.nsdd = 0.80; }
    state.ramping = false; state.voltageKv = 0;
    updateUI();
  }

  function init(recordCallback) {
    onRecordCb = recordCallback;
    canvas = document.getElementById('l5_simCanvas');
    if (!canvas) return;
    loadSimLogs();
    renderSimLogTable();

    // 3D Mouse Orbit & Zoom
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.lastMouseX = e.clientX;
      state.lastMouseY = e.clientY;
      canvas.style.cursor = 'grabbing';
    });
    window.addEventListener('pointerup', () => {
      state.dragging = false;
      if (canvas) canvas.style.cursor = 'grab';
    });
    window.addEventListener('pointermove', (e) => {
      if (!state.dragging) return;
      const dx = e.clientX - state.lastMouseX;
      const dy = e.clientY - state.lastMouseY;
      state.lastMouseX = e.clientX;
      state.lastMouseY = e.clientY;
      state.yaw += dx * 0.01;
      state.pitch = Math.max(-0.55, Math.min(0.85, state.pitch + dy * 0.008));
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      state.zoom = Math.max(0.65, Math.min(1.65, state.zoom - e.deltaY * 0.0008));
    }, { passive: false });

    const resetCam = document.getElementById('l5s_btnResetCam');
    if (resetCam) {
      resetCam.addEventListener('click', () => { state.yaw = 0.35; state.pitch = 0.24; state.zoom = 1.0; });
    }

    document.querySelectorAll('[data-l5s-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewMode = btn.dataset.l5sView;
        document.querySelectorAll('[data-l5s-view]').forEach((b) => b.classList.toggle('active', b === btn));
        canvas.style.cursor = state.viewMode === '3d' ? 'grab' : 'default';
        const rc = document.getElementById('l5s_btnResetCam');
        if (rc) rc.style.opacity = state.viewMode === '3d' ? '1' : '0.4';
      });
    });

    document.querySelectorAll('[data-l5s-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.insKey = btn.dataset.l5sIns;
        state.ramping = false; state.voltageKv = 0;
        document.querySelectorAll('[data-l5s-ins]').forEach((b) => b.classList.toggle('active', b === btn));
        updateUI();
      });
    });

    document.querySelectorAll('[data-l5s-cond]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cond = btn.dataset.l5sCond;
        state.ramping = false; state.voltageKv = 0;
        document.querySelectorAll('[data-l5s-cond]').forEach((b) => b.classList.toggle('active', b === btn));
        updateUI();
      });
    });

    document.querySelectorAll('[data-l5s-preset]').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.l5sPreset));
    });

    document.getElementById('l5s_voltSlider').addEventListener('input', (e) => {
      state.ramping = false; state.voltageKv = Number(e.target.value); updateUI();
    });
    document.getElementById('l5s_esddSlider').addEventListener('input', (e) => { state.esdd = Number(e.target.value); updateUI(); });
    document.getElementById('l5s_nsddSlider').addEventListener('input', (e) => { state.nsdd = Number(e.target.value); updateUI(); });

    document.getElementById('l5s_btnAutoRamp').addEventListener('click', () => {
      if (state.ramping) state.ramping = false;
      else { if (state.voltageKv >= calcFlashoverKv()) state.voltageKv = 0; state.ramping = true; }
      updateUI();
    });
    document.getElementById('l5s_btnResetVolt').addEventListener('click', () => { state.ramping = false; state.voltageKv = 0; updateUI(); });

    // Record to Main Table 6
    document.getElementById('l5s_btnRecord').addEventListener('click', () => {
      const uFo = calcFlashoverKv();
      const val = (uFo * (0.988 + Math.random() * 0.024)).toFixed(1);
      if (onRecordCb) onRecordCb(state.insKey, state.cond, val);
    });

    // Record to Dedicated Simulation Results Log Table
    const logBtn = document.getElementById('l5s_btnLogSim');
    if (logBtn) {
      logBtn.addEventListener('click', () => {
        const uFo = calcFlashoverKv();
        const uClean = calcFlashoverKv(0, 0);
        const dropPct = uClean > 0 ? Math.max(0, ((uClean - uFo) / uClean) * 100) : 0;
        const pCls = getPollutionClass(state.esdd);
        state.simLogs.push({
          insName: BASE_FLASHOVER[state.insKey].name,
          cond: state.cond,
          esdd: state.esdd.toFixed(2),
          nsdd: state.nsdd.toFixed(2),
          iecLevel: pCls.short,
          ufoKv: uFo.toFixed(1),
          dropPct: dropPct.toFixed(1),
        });
        saveSimLogs();
        renderSimLogTable();
        if (window.HVLab.App) {
          window.HVLab.App.showToast(`บันทึกผล Simulation: ${BASE_FLASHOVER[state.insKey].name} (${uFo.toFixed(1)} kV) ลงตารางแล้ว`);
        }
      });
    }

    const clrBtn = document.getElementById('l5s_btnClearLog');
    if (clrBtn) {
      clrBtn.addEventListener('click', () => {
        if (state.simLogs.length === 0) return;
        state.simLogs = [];
        saveSimLogs();
        renderSimLogTable();
      });
    }

    const csvBtn = document.getElementById('l5s_btnExportCsv');
    if (csvBtn) csvBtn.addEventListener('click', exportLogCSV);

    updateUI();
    if (!rafId) draw3DFrame();
  }

  return { init, updateUI };
})();
