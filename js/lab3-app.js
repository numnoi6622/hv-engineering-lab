/**
 * Experiment No. 3 Controller: The Break-down Voltage Characteristics of Electric Field
 * Manages 3 electrode configurations (6.1 Plate-Plate, 6.2 Sphere-Plane, 6.3 Point-Plate),
 * auto-computes field efficiency factor (eta*) & breakdown stress Eb (kV/mm),
 * draws a 3-series comparison chart (Gap vs Ub), and handles multi-lab switching for Labs 1, 2, 3.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab3Chart = (function () {
  let canvas = null;

  function draw(series) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 680, 320);
    const cssH = Math.max(rect.height || 340, 250);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 28, right: 28, bottom: 52, left: 64 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    const allPts = [...series.plate, ...series.sphere, ...series.point].filter((p) => Number.isFinite(p.ub) && p.ub > 0);
    let maxX = 45;
    let maxY = 120;
    if (allPts.length > 0) {
      maxX = Math.max(45, Math.ceil((Math.max(...allPts.map((p) => p.gap)) + 5) / 5) * 5);
      maxY = Math.max(40, Math.ceil((Math.max(...allPts.map((p) => p.ub)) * 1.15) / 20) * 20);
    }

    const toX = (x) => pad.left + (x / maxX) * plotW;
    const toY = (y) => pad.top + plotH - (y / maxY) * plotH;

    // Grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = 0; x <= maxX; x += 5) {
      const sx = toX(x);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(String(x), sx, pad.top + plotH + 6);
    }

    const stepY = maxY > 140 ? 25 : maxY > 80 ? 20 : 10;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = 0; y <= maxY; y += stepY) {
      const sy = toY(y);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(String(y), pad.left - 8, sy);
    }

    // Axes
    ctx.strokeStyle = '#0b1e3d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#0b1e3d';
    ctx.font = '600 12.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('ระยะห่างแกป, Gap spacing d (mm)', pad.left + plotW / 2, cssH - 8);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('แรงดันเบรกดาวน์, Ub (kV peak)', 0, 0);
    ctx.restore();

    if (allPts.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 14px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('กรอกค่าแรงดันเบรกดาวน์ในตาราง 6.1 – 6.3 เพื่อเปรียบเทียบกราฟสนามไฟฟ้าทั้ง 3 รูปแบบ', pad.left + plotW / 2, pad.top + plotH / 2);
      return;
    }

    const drawOne = (pts, color, marker) => {
      const valid = pts.filter((p) => Number.isFinite(p.ub) && p.ub > 0).sort((a, b) => a.gap - b.gap);
      if (valid.length === 0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      valid.forEach((p, i) => {
        const sx = toX(p.gap);
        const sy = toY(p.ub);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();

      valid.forEach((p) => {
        const sx = toX(p.gap);
        const sy = toY(p.ub);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        if (marker === 'square') {
          ctx.rect(sx - 4.5, sy - 4.5, 9, 9);
        } else if (marker === 'triangle') {
          ctx.moveTo(sx, sy - 5.5);
          ctx.lineTo(sx + 5, sy + 4.5);
          ctx.lineTo(sx - 5, sy + 4.5);
          ctx.closePath();
        } else {
          ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
      });
    };

    drawOne(series.plate, '#0b1e3d', 'square');
    drawOne(series.sphere, '#c89b2f', 'circle');
    drawOne(series.point, '#dc2626', 'triangle');
  }

  function exportPNG() {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'ENGEE121-Lab3-Electric-Field-Breakdown-Comparison.png';
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  }

  function init(canvasId) {
    canvas = document.getElementById(canvasId);
  }

  return { init, draw, exportPNG };
})();

window.HVLab.Lab3App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab3_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB3 = window.HVLab.LAB3;

  function makeRows() {
    return LAB3.defaultGapsMm.map((gap) => ({ gap: String(gap), v: '', i: '', ub: '', etaManual: '' }));
  }

  function createDefaultState() {
    return {
      meta: {
        section: '',
        subGroup: '',
        labDate: new Date().toISOString().slice(0, 10),
        instructor: LAB3.author,
        members: [{ name: '', studentId: '' }],
      },
      geometry: {
        sphereRadiusMm: '25', // Ø 5 cm sphere
        pointRadiusMm: '1.0', // 1 mm needle tip radius
      },
      checkedSteps: [],
      tables: {
        plate: makeRows(),
        sphere: makeRows(),
        point: makeRows(),
      },
      conclusion: '',
      submittedAt: null,
      receiptCode: null,
      updatedAt: null,
    };
  }

  let state = createDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = Object.assign(createDefaultState(), parsed);
      if (!state.meta || !Array.isArray(state.meta.members) || state.meta.members.length === 0) state.meta = createDefaultState().meta;
      if (!state.geometry) state.geometry = createDefaultState().geometry;
      if (!state.tables) state.tables = createDefaultState().tables;
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {
      console.warn('Could not load Lab 3 state:', e);
    }
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab3') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab3') updateProgress();
  }

  function renderEquipment() {
    const body = document.getElementById('l3_equipmentTableBody');
    if (!body) return;
    body.innerHTML = LAB3.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l3_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB3.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `
        <li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l3-step="${s.id}">
          <input type="checkbox" id="l3_stepChk_${s.id}" ${checked ? 'checked' : ''}>
          <label class="check-text" for="l3_stepChk_${s.id}">
            <span class="check-step-num">${s.id}</span>${s.text}
            ${s.warning ? `<span class="check-warning">⚠ ${s.warning}</span>` : ''}
          </label>
        </li>
      `;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l3Step);
        if (e.target.checked) {
          if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id);
          li.classList.add('checked');
        } else {
          state.checkedSteps = state.checkedSteps.filter((x) => x !== id);
          li.classList.remove('checked');
        }
        updateChecklistCounter();
        saveState();
      });
    });
    updateChecklistCounter();
  }

  function updateChecklistCounter() {
    const el = document.getElementById('l3_checklistCounter');
    if (el) el.textContent = `ดำเนินการแล้ว ${state.checkedSteps.length} / ${LAB3.steps.length} ขั้นตอน`;
  }

  function renderStudentInfo() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('l3_inputSection', state.meta.section);
    setVal('l3_inputSubGroup', state.meta.subGroup);
    setVal('l3_inputLabDate', state.meta.labDate);
    setVal('l3_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l3_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l3-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l3-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l3-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');
    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l3Midx);
      row.querySelector('.l3-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l3-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
      row.querySelector('.row-del-btn').addEventListener('click', () => {
        if (state.meta.members.length > 1) {
          state.meta.members.splice(idx, 1);
          renderMembers();
          saveState();
        }
      });
    });
  }

  function syncStudentFromLab1() {
    try {
      const raw = localStorage.getItem(LAB1_KEY);
      if (!raw) { window.HVLab.App.showToast('ยังไม่มีข้อมูลนักศึกษาในใบงานที่ 1'); return; }
      const lab1 = JSON.parse(raw);
      if (lab1.meta) {
        state.meta.section = lab1.meta.section || state.meta.section;
        state.meta.subGroup = lab1.meta.subGroup || state.meta.subGroup;
        state.meta.instructor = lab1.meta.instructor || state.meta.instructor;
        if (Array.isArray(lab1.meta.members) && lab1.meta.members.length > 0) {
          state.meta.members = lab1.meta.members.map((m) => ({ name: m.name || '', studentId: m.studentId || '' }));
        }
        renderStudentInfo();
        saveState();
        window.HVLab.App.showToast('ดึงรายชื่อนักศึกษาและกลุ่มเรียนจากใบงานที่ 1 เรียบร้อย');
      }
    } catch (e) {}
  }

  function getRadiusForMode(mode) {
    if (mode === 'sphere') return parseFloat(state.geometry.sphereRadiusMm) || 25;
    if (mode === 'point') return parseFloat(state.geometry.pointRadiusMm) || 1.0;
    return 1;
  }

  function renderFieldTable(mode, tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    const rows = state.tables[mode] || [];
    tbody.innerHTML = rows.map((r, idx) => `
      <tr data-mode="${mode}" data-idx="${idx}">
        <td><input type="number" step="any" min="1" class="cell-input l3-gap" value="${escapeAttr(r.gap)}" placeholder="mm"></td>
        <td><input type="number" step="any" min="0" class="cell-input l3-v" value="${escapeAttr(r.v)}" placeholder="V"></td>
        <td><input type="number" step="any" min="0" class="cell-input l3-i" value="${escapeAttr(r.i)}" placeholder="A"></td>
        <td><input type="number" step="any" min="0" class="cell-input l3-ub" value="${escapeAttr(r.ub)}" placeholder="kV"></td>
        <td class="cell-calc l3-eb">—</td>
        <td class="cell-calc l3-eta">—</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr').forEach((tr) => {
      const idx = Number(tr.dataset.idx);
      const bind = (cls, key) => {
        tr.querySelector(cls).addEventListener('input', (e) => {
          state.tables[mode][idx][key] = e.target.value;
          recalculateAll();
          saveState();
        });
      };
      bind('.l3-gap', 'gap');
      bind('.l3-v', 'v');
      bind('.l3-i', 'i');
      bind('.l3-ub', 'ub');
    });
  }

  function recalculateAll() {
    const chartSeries = { plate: [], sphere: [], point: [] };
    ['plate', 'sphere', 'point'].forEach((mode) => {
      const tbody = document.getElementById(`l3_tbody_${mode}`);
      if (!tbody) return;
      const radiusMm = getRadiusForMode(mode);
      let sumEb = 0, cntEb = 0;

      state.tables[mode].forEach((r, idx) => {
        const tr = tbody.querySelector(`tr[data-idx="${idx}"]`);
        if (!tr) return;
        const gap = parseFloat(r.gap);
        const ub = parseFloat(r.ub);
        const eta = LAB3.calcEtaStar(mode, gap, radiusMm);
        const eb = (Number.isFinite(ub) && ub > 0 && Number.isFinite(gap) && gap > 0 && eta)
          ? ub / (gap * eta)
          : null;

        tr.querySelector('.l3-eta').textContent = eta !== null ? eta.toFixed(3) : '—';
        tr.querySelector('.l3-eb').innerHTML = eb !== null
          ? `${eb.toFixed(2)}<span class="sub-val">kV/mm</span>`
          : '—';

        if (eb !== null) { sumEb += eb; cntEb++; }
        chartSeries[mode].push({ gap, ub });
      });

      const avgEl = document.getElementById(`l3_avgEb_${mode}`);
      if (avgEl) avgEl.textContent = cntEb > 0 ? `${(sumEb / cntEb).toFixed(2)} kV/mm` : '—';
    });

    window.HVLab.Lab3Chart.draw(chartSeries);
  }

  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const countFilled = (mode) => state.tables[mode].filter((r) => parseFloat(r.ub) > 0).length;
    const fPlate = countFilled('plate');
    const fSphere = countFilled('sphere');
    const fPoint = countFilled('point');
    const totalFilled = fPlate + fSphere + fPoint;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;

    const scorePct = Math.round(
      (hasStudent ? 12 : 0) +
      (state.meta.section.trim() ? 3 : 0) +
      Math.min(state.checkedSteps.length / LAB3.steps.length, 1) * 15 +
      Math.min(totalFilled / 18, 1) * 50 +
      (hasConclusion ? 20 : Math.min((state.conclusion || '').trim().length / 20, 1) * 20)
    );
    return { hasMeta, fPlate, fSphere, fPoint, totalFilled, hasConclusion, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    const fill = document.getElementById('progressBarFill');
    const pct = document.getElementById('progressPct');
    const label = document.getElementById('progressLabelText');
    if (fill) fill.style.width = `${c.scorePct}%`;
    if (pct) pct.textContent = `${c.scorePct}%`;
    if (label) label.textContent = 'ความคืบหน้าใบงานที่ 3';

    const setDot = (id, done) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('done', done);
      if (done) el.textContent = '✓';
    };
    setDot('l3_dot_student', c.hasMeta);
    setDot('l3_dot_procedure', state.checkedSteps.length >= 6);
    setDot('l3_dot_table', c.totalFilled >= 6);
    setDot('l3_dot_conclusion', c.hasConclusion);
  }

  function loadDemoData() {
    state.meta.section = state.meta.section || 'วศ.บ.ไฟฟ้า 1/69';
    state.meta.subGroup = state.meta.subGroup || 'กลุ่มย่อย 2';
    if (!state.meta.members[0].name) {
      state.meta.members = [
        { name: 'นายสมชาย ใจดี', studentId: '66543207001-1' },
        { name: 'นางสาวณัฐธิดา วงศ์สวัสดิ์', studentId: '66543207002-9' },
      ];
    }
    state.checkedSteps = LAB3.steps.map((s) => s.id);
    ['plate', 'sphere', 'point'].forEach((m) => {
      state.tables[m] = LAB3.demoData[m].map((r) => ({ gap: String(r.gap), v: r.v, i: r.i, ub: r.ub, etaManual: '' }));
    });
    state.conclusion =
      'จากการทดลองเปรียบเทียบลักษณะสนามไฟฟ้าทั้ง 3 รูปแบบ ที่ระยะแกป 15–40 mm พบว่า (1) อิเล็กโทรด Plate–Plate (สนามไฟฟ้าสม่ำเสมอ, η* = 1.00) ให้แรงดันเบรกดาวน์สูงสุดและมีความเครียดสนามไฟฟ้า Eb ใกล้เคียงค่าความคงทนของอากาศ (2) Sphere–Plane (สนามไม่สม่ำเสมอเล็กน้อย) ให้แรงดันเบรกดาวน์รองลงมา และ (3) Point–Plate (สนามไม่สม่ำเสมอสูง, η* ต่ำมาก) เกิดโคโรนาและเบรกดาวน์ที่แรงดันต่ำที่สุดอย่างชัดเจน';

    renderStudentInfo();
    renderChecklist();
    renderFieldTable('plate', 'l3_tbody_plate');
    renderFieldTable('sphere', 'l3_tbody_sphere');
    renderFieldTable('point', 'l3_tbody_point');
    document.getElementById('l3_inputConclusion').value = state.conclusion;
    recalculateAll();
    saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 3 (ครบทั้ง 3 รูปแบบอิเล็กโทรด) เรียบร้อย!');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 3 ใช่หรือไม่?')) return;
    state = createDefaultState();
    localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo();
    renderChecklist();
    renderFieldTable('plate', 'l3_tbody_plate');
    renderFieldTable('sphere', 'l3_tbody_sphere');
    renderFieldTable('point', 'l3_tbody_point');
    document.getElementById('l3_inputConclusion').value = '';
    recalculateAll();
    updateProgress();
    window.HVLab.App.showToast('ล้างข้อมูลใบงานที่ 3 เรียบร้อยแล้ว');
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const studentId = (state.meta.members[0] && state.meta.members[0].studentId) || 'draft';
    a.href = url;
    a.download = `ENGEE121-Lab3-${studentId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    window.HVLab.App.showToast('ส่งออกไฟล์บันทึกงานใบงานที่ 3 (.json) แล้ว');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.tables) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 3');
        state = Object.assign(createDefaultState(), parsed);
        renderStudentInfo();
        renderChecklist();
        renderFieldTable('plate', 'l3_tbody_plate');
        renderFieldTable('sphere', 'l3_tbody_sphere');
        renderFieldTable('point', 'l3_tbody_point');
        document.getElementById('l3_inputConclusion').value = state.conclusion || '';
        recalculateAll();
        saveState();
        window.HVLab.App.showToast('นำเข้าข้อมูลใบงานที่ 3 สำเร็จ!');
      } catch (err) {
        alert('ไม่สามารถอ่านไฟล์ JSON ได้: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    const modal = document.getElementById('submitModal');
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 3 ออนไลน์';
    const row = (ok, label) => `
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px">
        <span>${label}</span>
        <strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong>
      </div>
    `;
    document.getElementById('submitChecklistSummary').innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(state.checkedSteps.length >= 6, `2. เช็คลิสต์ขั้นตอน (${state.checkedSteps.length}/${LAB3.steps.length})`) +
      row(c.fPlate >= 3, `3. ตาราง 6.1 Plate – Plate (${c.fPlate}/6 แถว)`) +
      row(c.fSphere >= 3, `4. ตาราง 6.2 Sphere – Plane (${c.fSphere}/6 แถว)`) +
      row(c.fPoint >= 3, `5. ตาราง 6.3 Point – Plate (${c.fPoint}/6 แถว)`) +
      row(c.hasConclusion, '6. สรุปผลการทดลอง');

    const receiptBox = document.getElementById('submitReceiptBox');
    if (state.submittedAt && state.receiptCode) {
      receiptBox.style.display = 'block';
      receiptBox.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 3 เข้าระบบแล้ว</strong><br>รหัสอ้างอิง: <code>${state.receiptCode}</code><br>เวลาที่ส่ง: ${new Date(state.submittedAt).toLocaleString('th-TH')}`;
    } else {
      receiptBox.style.display = 'none';
    }
    modal.classList.add('open');
  }

  function confirmSubmit() {
    const code = 'HV3-' + Date.now().toString(36).toUpperCase().slice(-6);
    state.submittedAt = new Date().toISOString();
    state.receiptCode = code;
    saveState();
    openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 3 เรียบร้อย! รหัสอ้างอิง ${code}`);
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    document.getElementById('lab1View').style.display = labId === 'lab1' ? 'flex' : 'none';
    document.getElementById('lab2View').style.display = labId === 'lab2' ? 'flex' : 'none';
    document.getElementById('lab3View').style.display = labId === 'lab3' ? 'flex' : 'none';
    document.getElementById('tocLab1').style.display = labId === 'lab1' ? 'flex' : 'none';
    document.getElementById('tocLab2').style.display = labId === 'lab2' ? 'flex' : 'none';
    document.getElementById('tocLab3').style.display = labId === 'lab3' ? 'flex' : 'none';

    const titles = { lab1: 'สารบัญใบงานที่ 1', lab2: 'สารบัญใบงานที่ 2', lab3: 'สารบัญใบงานที่ 3' };
    document.getElementById('tocGroupTitle').textContent = titles[labId] || 'สารบัญ';

    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      li.classList.toggle('current', li.dataset.labId === labId);
    });
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.switchLab === labId);
    });

    const pageTitles = {
      lab1: 'ENGEE 121 | ใบงานที่ 1 — การสร้างและวัดแรงดันสูงกระแสสลับ',
      lab2: 'ENGEE 121 | ใบงานที่ 2 — แกปทรงกลม (Sphere Gap, IEC 60052)',
      lab3: 'ENGEE 121 | ใบงานที่ 3 — ลักษณะสนามไฟฟ้าต่อแรงดันเบรกดาวน์',
    };
    document.title = pageTitles[labId] || 'ENGEE 121';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (labId === 'lab1') {
      if (window.HVLab.App) {
        document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 1';
        window.HVLab.App.redrawChart();
        window.HVLab.App.refreshProgress();
      }
    } else if (labId === 'lab2') {
      if (window.HVLab.Lab2App) {
        window.HVLab.Lab2App.recalculateAll();
        document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 2';
      }
    } else if (labId === 'lab3') {
      recalculateAll();
      updateProgress();
    }
  }

  function escapeAttr(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function init() {
    loadState();
    renderEquipment();
    renderStudentInfo();
    renderChecklist();
    renderFieldTable('plate', 'l3_tbody_plate');
    renderFieldTable('sphere', 'l3_tbody_sphere');
    renderFieldTable('point', 'l3_tbody_point');
    document.getElementById('l3_inputConclusion').value = state.conclusion || '';
    document.getElementById('l3_sphereRadius').value = state.geometry.sphereRadiusMm;
    document.getElementById('l3_pointRadius').value = state.geometry.pointRadiusMm;
    window.HVLab.Lab3Chart.init('l3_comparisonCanvas');
    recalculateAll();

    // Update catalog count badge
    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '3 / 10';

    // Unified click handlers for labs 1, 2, 3 (override cleanly)
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', () => {
        switchToLab(clone.dataset.switchLab);
        document.getElementById('appSidebar').classList.remove('open');
      });
    });

    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      const id = li.dataset.labId;
      if (id === 'lab1' || id === 'lab2' || id === 'lab3') {
        const clone = li.cloneNode(true);
        li.parentNode.replaceChild(clone, li);
        clone.style.cursor = 'pointer';
        clone.addEventListener('click', () => {
          switchToLab(id);
          document.getElementById('appSidebar').classList.remove('open');
        });
      }
    });

    // Meta bindings
    const bindMeta = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', (e) => { state.meta[key] = e.target.value; saveState(); });
    };
    bindMeta('l3_inputSection', 'section');
    bindMeta('l3_inputSubGroup', 'subGroup');
    bindMeta('l3_inputLabDate', 'labDate');
    bindMeta('l3_inputInstructor', 'instructor');

    document.getElementById('l3_btnAddMember').addEventListener('click', () => {
      if (state.meta.members.length >= 6) return;
      state.meta.members.push({ name: '', studentId: '' });
      renderMembers();
      saveState();
    });
    document.getElementById('l3_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l3_btnResetData').addEventListener('click', resetAllData);

    // Geometry radius inputs
    document.getElementById('l3_sphereRadius').addEventListener('input', (e) => {
      state.geometry.sphereRadiusMm = e.target.value;
      recalculateAll();
      saveState();
    });
    document.getElementById('l3_pointRadius').addEventListener('input', (e) => {
      state.geometry.pointRadiusMm = e.target.value;
      recalculateAll();
      saveState();
    });

    document.getElementById('l3_btnCheckAllSteps').addEventListener('click', () => {
      const allDone = state.checkedSteps.length === LAB3.steps.length;
      state.checkedSteps = allDone ? [] : LAB3.steps.map((s) => s.id);
      renderChecklist();
      saveState();
    });

    document.getElementById('l3_inputConclusion').addEventListener('input', (e) => {
      state.conclusion = e.target.value;
      saveState();
    });

    document.getElementById('l3_btnExportChartPng').addEventListener('click', () => {
      window.HVLab.Lab3Chart.exportPNG();
      window.HVLab.App.showToast('ดาวน์โหลดกราฟเปรียบเทียบสนามไฟฟ้า (.png) แล้ว');
    });

    document.querySelectorAll('#tocLab3 a').forEach((a) => {
      a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 10));

  return {
    switchToLab,
    loadDemoData,
    exportJSON,
    importJSON,
    openSubmitModal,
    confirmSubmit,
    recalculateAll,
  };
})();
