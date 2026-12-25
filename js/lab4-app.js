/**
 * Experiment No. 4 Controller: Insulation Screen (การฉนวน)
 * Handles 3 dielectric medium tables (6.1 Transformer Oil, 6.2 Vacuum 1 cm, 6.3 Compressed Air 1 cm),
 * interactive grouped bar/line chart switcher, and unified switching across Labs 1-4.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab4Chart = (function () {
  let canvas = null;

  function draw(rows, title, xLabel) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 680, 320);
    const cssH = Math.max(rect.height || 310, 240);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 36, right: 24, bottom: 52, left: 62 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    // Title
    ctx.fillStyle = '#0b1e3d';
    ctx.font = '700 13px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(title, pad.left + plotW / 2, 10);

    let maxY = 80;
    const vals = [];
    rows.forEach((r) => {
      [r.sphere, r.plate, r.point].forEach((v) => {
        const n = parseFloat(v);
        if (Number.isFinite(n) && n > 0) vals.push(n);
      });
    });
    if (vals.length > 0) {
      maxY = Math.max(20, Math.ceil((Math.max(...vals) * 1.18) / 10) * 10);
    }

    const toY = (v) => pad.top + plotH - (v / maxY) * plotH;

    // Grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    const stepY = maxY > 100 ? 20 : 10;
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
    ctx.font = '600 12px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(xLabel, pad.left + plotW / 2, cssH - 8);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('แรงดันเบรกดาวน์ (kV peak)', 0, 0);
    ctx.restore();

    if (vals.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 13.5px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('กรอกค่าวัดในตารางเพื่อแสดงกราฟเปรียบเทียบ Sphere / Plate / Point', pad.left + plotW / 2, pad.top + plotH / 2);
      return;
    }

    const groupW = plotW / Math.max(rows.length, 1);
    const barW = Math.min(26, groupW * 0.22);
    const gap = 4;
    const seriesMeta = [
      { key: 'sphere', color: '#1c4280' },
      { key: 'plate', color: '#c89b2f' },
      { key: 'point', color: '#dc2626' },
    ];

    rows.forEach((r, gIdx) => {
      const cx = pad.left + groupW * gIdx + groupW / 2;
      const totalBarsW = seriesMeta.length * barW + (seriesMeta.length - 1) * gap;
      const startX = cx - totalBarsW / 2;

      seriesMeta.forEach((s, sIdx) => {
        const val = parseFloat(r[s.key]);
        if (!Number.isFinite(val) || val <= 0) return;
        const bx = startX + sIdx * (barW + gap);
        const by = toY(val);
        const bh = pad.top + plotH - by;
        ctx.fillStyle = s.color;
        ctx.fillRect(bx, by, barW, bh);

        ctx.fillStyle = '#0f172a';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(val.toFixed(1), bx + barW / 2, by - 2);
      });

      ctx.fillStyle = '#0b1e3d';
      ctx.font = '600 11.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(r.label, cx, pad.top + plotH + 7);
    });
  }

  function exportPNG() {
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'ENGEE121-Lab4-Insulation-Comparison.png';
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  }

  function init(canvasId) {
    canvas = document.getElementById(canvasId);
  }

  return { init, draw, exportPNG };
})();

window.HVLab.Lab4App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab4_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB4 = window.HVLab.LAB4;

  function cloneTables(src) {
    return {
      oil: src.oil.map((r) => ({ ...r })),
      vacuum: src.vacuum.map((r) => ({ ...r })),
      compressed: src.compressed.map((r) => ({ ...r })),
    };
  }

  function createDefaultState() {
    return {
      meta: {
        section: '',
        subGroup: '',
        labDate: new Date().toISOString().slice(0, 10),
        instructor: LAB4.author,
        members: [{ name: '', studentId: '' }],
      },
      checkedSteps: [],
      chartMode: 'oil', // 'oil' | 'vacuum' | 'compressed'
      tables: cloneTables(LAB4.defaultTables),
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
      if (!state.tables) state.tables = cloneTables(LAB4.defaultTables);
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab4') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab4') updateProgress();
  }

  function renderEquipment() {
    const body = document.getElementById('l4_equipmentTableBody');
    if (!body) return;
    body.innerHTML = LAB4.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l4_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB4.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `
        <li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l4-step="${s.id}">
          <input type="checkbox" id="l4_stepChk_${s.id}" ${checked ? 'checked' : ''}>
          <label class="check-text" for="l4_stepChk_${s.id}">
            <span class="check-step-num">${s.id}</span>${s.text}
            ${s.warning ? `<span class="check-warning">⚠ ${s.warning}</span>` : ''}
          </label>
        </li>
      `;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l4Step);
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
    const el = document.getElementById('l4_checklistCounter');
    if (el) el.textContent = `ดำเนินการแล้ว ${state.checkedSteps.length} / ${LAB4.steps.length} ขั้นตอน`;
  }

  function renderStudentInfo() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('l4_inputSection', state.meta.section);
    setVal('l4_inputSubGroup', state.meta.subGroup);
    setVal('l4_inputLabDate', state.meta.labDate);
    setVal('l4_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l4_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l4-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l4-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l4-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');
    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l4Midx);
      row.querySelector('.l4-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l4-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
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

  function renderMediumTable(key, tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = state.tables[key].map((r, idx) => `
      <tr data-key="${key}" data-idx="${idx}">
        <td style="font-family:var(--font-mono);color:var(--text-muted);width:48px">${idx + 1}</td>
        <td style="font-family:var(--font-mono);font-weight:700;background:var(--gold-100);color:var(--navy-950)">${r.label}</td>
        <td><input type="number" step="any" min="0" class="cell-input l4-sphere" value="${escapeAttr(r.sphere)}" placeholder="kV"></td>
        <td><input type="number" step="any" min="0" class="cell-input l4-plate" value="${escapeAttr(r.plate)}" placeholder="kV"></td>
        <td><input type="number" step="any" min="0" class="cell-input l4-point" value="${escapeAttr(r.point)}" placeholder="kV"></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr').forEach((tr) => {
      const idx = Number(tr.dataset.idx);
      const bind = (cls, field) => {
        tr.querySelector(cls).addEventListener('input', (e) => {
          state.tables[key][idx][field] = e.target.value;
          drawChart();
          saveState();
        });
      };
      bind('.l4-sphere', 'sphere');
      bind('.l4-plate', 'plate');
      bind('.l4-point', 'point');
    });
  }

  function drawChart() {
    const meta = {
      oil: { title: '6.1 ตัวกลางน้ำมันหม้อแปลง: แรงดันเบรกดาวน์เทียบระยะแกป', xLabel: 'Gap spacing (cm)' },
      vacuum: { title: '6.2 ตัวกลางสุญญากาศ (d = 1 cm): แรงดันเบรกดาวน์เทียบความดัน', xLabel: 'ความดันสุญญากาศ (bar)' },
      compressed: { title: '6.3 ตัวกลางอากาศอัด (d = 1 cm): แรงดันเบรกดาวน์เทียบความดัน', xLabel: 'ความดันอากาศอัด (bar)' },
    };
    const m = meta[state.chartMode] || meta.oil;
    window.HVLab.Lab4Chart.draw(state.tables[state.chartMode], m.title, m.xLabel);
  }

  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const countFilled = (k) => state.tables[k].filter((r) => parseFloat(r.sphere) > 0 || parseFloat(r.plate) > 0 || parseFloat(r.point) > 0).length;
    const fOil = countFilled('oil');
    const fVac = countFilled('vacuum');
    const fComp = countFilled('compressed');
    const totalFilled = fOil + fVac + fComp;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;

    const scorePct = Math.round(
      (hasStudent ? 12 : 0) +
      (state.meta.section.trim() ? 3 : 0) +
      Math.min(state.checkedSteps.length / LAB4.steps.length, 1) * 15 +
      Math.min(totalFilled / 12, 1) * 50 +
      (hasConclusion ? 20 : Math.min((state.conclusion || '').trim().length / 20, 1) * 20)
    );
    return { hasMeta, fOil, fVac, fComp, totalFilled, hasConclusion, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    const fill = document.getElementById('progressBarFill');
    const pct = document.getElementById('progressPct');
    const label = document.getElementById('progressLabelText');
    if (fill) fill.style.width = `${c.scorePct}%`;
    if (pct) pct.textContent = `${c.scorePct}%`;
    if (label) label.textContent = 'ความคืบหน้าใบงานที่ 4';

    const setDot = (id, done) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('done', done);
      if (done) el.textContent = '✓';
    };
    setDot('l4_dot_student', c.hasMeta);
    setDot('l4_dot_procedure', state.checkedSteps.length >= 6);
    setDot('l4_dot_table', c.totalFilled >= 6);
    setDot('l4_dot_conclusion', c.hasConclusion);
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
    state.checkedSteps = LAB4.steps.map((s) => s.id);
    state.tables = cloneTables(LAB4.demoTables);
    state.conclusion =
      'จากการทดลองทดสอบระดับการฉนวนในตัวกลาง 3 ชนิด ได้แก่ (1) น้ำมันหม้อแปลง พบว่ามีค่าความคงทนต่อแรงดันสูงกว่าอากาศที่ระยะเดียวกันมาก และแรงดันเบรกดาวน์เพิ่มขึ้นตามระยะแกป 0.2–0.8 cm (2) ตัวกลางสุญญากาศ (d = 1 cm) เมื่อเพิ่มระดับสุญญากาศ (ความดันติดลบมากขึ้น) แรงดันเบรกดาวน์สูงขึ้นเนื่องจากจำนวนโมเลกุลก๊าซลดลง และ (3) อากาศอัด (d = 1 cm) เมื่อเพิ่มความดันเป็น 10–30 bar แรงดันเบรกดาวน์เพิ่มขึ้นตามกฎของ Paschen โดยอิเล็กโทรดแบบ Plate และ Sphere ทนแรงดันได้สูงกว่าแบบ Point ในทุกตัวกลาง';

    renderStudentInfo();
    renderChecklist();
    renderMediumTable('oil', 'l4_tbody_oil');
    renderMediumTable('vacuum', 'l4_tbody_vacuum');
    renderMediumTable('compressed', 'l4_tbody_compressed');
    document.getElementById('l4_inputConclusion').value = state.conclusion;
    drawChart();
    saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 4 (น้ำมันหม้อแปลง / สุญญากาศ / อากาศอัด) แล้ว');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 4 ใช่หรือไม่?')) return;
    state = createDefaultState();
    localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo();
    renderChecklist();
    renderMediumTable('oil', 'l4_tbody_oil');
    renderMediumTable('vacuum', 'l4_tbody_vacuum');
    renderMediumTable('compressed', 'l4_tbody_compressed');
    document.getElementById('l4_inputConclusion').value = '';
    drawChart();
    updateProgress();
    window.HVLab.App.showToast('ล้างข้อมูลใบงานที่ 4 เรียบร้อยแล้ว');
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const studentId = (state.meta.members[0] && state.meta.members[0].studentId) || 'draft';
    a.href = url;
    a.download = `ENGEE121-Lab4-${studentId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    window.HVLab.App.showToast('ส่งออกไฟล์บันทึกงานใบงานที่ 4 (.json) แล้ว');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.tables) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 4');
        state = Object.assign(createDefaultState(), parsed);
        renderStudentInfo();
        renderChecklist();
        renderMediumTable('oil', 'l4_tbody_oil');
        renderMediumTable('vacuum', 'l4_tbody_vacuum');
        renderMediumTable('compressed', 'l4_tbody_compressed');
        document.getElementById('l4_inputConclusion').value = state.conclusion || '';
        drawChart();
        saveState();
        window.HVLab.App.showToast('นำเข้าข้อมูลใบงานที่ 4 สำเร็จ!');
      } catch (err) {
        alert('ไม่สามารถอ่านไฟล์ JSON ได้: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    const modal = document.getElementById('submitModal');
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 4 ออนไลน์';
    const row = (ok, label) => `
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px">
        <span>${label}</span>
        <strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong>
      </div>
    `;
    document.getElementById('submitChecklistSummary').innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(state.checkedSteps.length >= 6, `2. เช็คลิสต์ขั้นตอน (${state.checkedSteps.length}/${LAB4.steps.length})`) +
      row(c.fOil >= 2, `3. ตาราง 6.1 น้ำมันหม้อแปลง (${c.fOil}/4 แถว)`) +
      row(c.fVac >= 2, `4. ตาราง 6.2 สุญญากาศ (${c.fVac}/4 แถว)`) +
      row(c.fComp >= 2, `5. ตาราง 6.3 อากาศอัด (${c.fComp}/4 แถว)`) +
      row(c.hasConclusion, '6. สรุปผลการทดลอง');

    const receiptBox = document.getElementById('submitReceiptBox');
    if (state.submittedAt && state.receiptCode) {
      receiptBox.style.display = 'block';
      receiptBox.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 4 เข้าระบบแล้ว</strong><br>รหัสอ้างอิง: <code>${state.receiptCode}</code><br>เวลาที่ส่ง: ${new Date(state.submittedAt).toLocaleString('th-TH')}`;
    } else {
      receiptBox.style.display = 'none';
    }
    modal.classList.add('open');
  }

  function confirmSubmit() {
    const code = 'HV4-' + Date.now().toString(36).toUpperCase().slice(-6);
    state.submittedAt = new Date().toISOString();
    state.receiptCode = code;
    saveState();
    openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 4 เรียบร้อย! รหัสอ้างอิง ${code}`);
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    ['lab1', 'lab2', 'lab3', 'lab4'].forEach((id) => {
      const view = document.getElementById(`${id}View`);
      const toc = document.getElementById(`toc${id.charAt(0).toUpperCase() + id.slice(1)}`);
      if (view) view.style.display = id === labId ? 'flex' : 'none';
      if (toc) toc.style.display = id === labId ? 'flex' : 'none';
    });

    const titles = {
      lab1: 'สารบัญใบงานที่ 1',
      lab2: 'สารบัญใบงานที่ 2',
      lab3: 'สารบัญใบงานที่ 3',
      lab4: 'สารบัญใบงานที่ 4',
    };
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
      lab4: 'ENGEE 121 | ใบงานที่ 4 — การฉนวน (Insulation Screen)',
    };
    document.title = pageTitles[labId] || 'ENGEE 121';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (labId === 'lab1' && window.HVLab.App) {
      document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 1';
      window.HVLab.App.redrawChart();
      window.HVLab.App.refreshProgress();
    } else if (labId === 'lab2' && window.HVLab.Lab2App) {
      window.HVLab.Lab2App.recalculateAll();
      document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 2';
    } else if (labId === 'lab3' && window.HVLab.Lab3App) {
      window.HVLab.Lab3App.recalculateAll();
      if (window.HVLab.Lab3FemSim) window.HVLab.Lab3FemSim.render();
      document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 3';
    } else if (labId === 'lab4') {
      drawChart();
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
    renderMediumTable('oil', 'l4_tbody_oil');
    renderMediumTable('vacuum', 'l4_tbody_vacuum');
    renderMediumTable('compressed', 'l4_tbody_compressed');
    document.getElementById('l4_inputConclusion').value = state.conclusion || '';
    window.HVLab.Lab4Chart.init('l4_comparisonCanvas');
    drawChart();

    if (window.HVLab.Lab4Sim) {
      window.HVLab.Lab4Sim.init((medium, label, electrode, valStr) => {
        const tbl = state.tables[medium];
        if (!tbl) return;
        const row = tbl.find((r) => r.label === label);
        if (!row) return;
        row[electrode] = valStr;
        state.chartMode = medium;
        const sel = document.getElementById('l4_chartModeSelect');
        if (sel) sel.value = medium;
        renderMediumTable('oil', 'l4_tbody_oil');
        renderMediumTable('vacuum', 'l4_tbody_vacuum');
        renderMediumTable('compressed', 'l4_tbody_compressed');
        drawChart();
        saveState();
        window.HVLab.App.showToast(`บันทึกค่า ${valStr} kV ลงตาราง (${label}, ${electrode}) แล้ว`);
      });
    }

    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '4 / 10';

    // Unified switcher across Labs 1–4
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
      if (['lab1', 'lab2', 'lab3', 'lab4'].includes(id)) {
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
    bindMeta('l4_inputSection', 'section');
    bindMeta('l4_inputSubGroup', 'subGroup');
    bindMeta('l4_inputLabDate', 'labDate');
    bindMeta('l4_inputInstructor', 'instructor');

    document.getElementById('l4_btnAddMember').addEventListener('click', () => {
      if (state.meta.members.length >= 6) return;
      state.meta.members.push({ name: '', studentId: '' });
      renderMembers();
      saveState();
    });
    document.getElementById('l4_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l4_btnResetData').addEventListener('click', resetAllData);

    document.getElementById('l4_btnCheckAllSteps').addEventListener('click', () => {
      const allDone = state.checkedSteps.length === LAB4.steps.length;
      state.checkedSteps = allDone ? [] : LAB4.steps.map((s) => s.id);
      renderChecklist();
      saveState();
    });

    document.getElementById('l4_chartModeSelect').addEventListener('change', (e) => {
      state.chartMode = e.target.value;
      drawChart();
      saveState();
    });

    document.getElementById('l4_btnExportChartPng').addEventListener('click', () => {
      window.HVLab.Lab4Chart.exportPNG();
      window.HVLab.App.showToast('ดาวน์โหลดกราฟเปรียบเทียบตัวกลาง (.png) แล้ว');
    });

    document.getElementById('l4_inputConclusion').addEventListener('input', (e) => {
      state.conclusion = e.target.value;
      saveState();
    });

    document.querySelectorAll('#tocLab4 a').forEach((a) => {
      a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 20));

  return {
    switchToLab,
    loadDemoData,
    exportJSON,
    importJSON,
    openSubmitModal,
    confirmSubmit,
    drawChart,
  };
})();
