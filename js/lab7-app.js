/**
 * Experiment No. 7 Controller: DC High-Voltage Measurement through Oscilloscope
 * Manages Table 7-1 (+HVDC) & Table 7-2 (-HVDC), integrates with Lab7Sim,
 * and handles unified switching across Labs 1–7.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab7App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab7_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB7 = window.HVLab.LAB7;

  function makeRows() {
    return LAB7.acPeakStepsKv.map((b) => ({ a: '', b, d: '', vmin: '', vmax: '', vav: '', f: '' }));
  }

  function makeDefaultState() {
    return {
      meta: { section: '', subGroup: '', labDate: new Date().toISOString().slice(0, 10), instructor: LAB7.author, members: [{ name: '', studentId: '' }] },
      checkedSteps: [],
      pos: makeRows(),
      neg: makeRows(),
      conclusion: '',
      submittedAt: null,
      receiptCode: null,
      updatedAt: null,
    };
  }

  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = Object.assign(makeDefaultState(), parsed);
      if (!state.meta || !Array.isArray(state.meta.members) || state.meta.members.length === 0) state.meta = makeDefaultState().meta;
      if (!Array.isArray(state.pos)) state.pos = makeRows();
      if (!Array.isArray(state.neg)) state.neg = makeRows();
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab7') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab7') updateProgress();
  }

  function renderEquipment() {
    const body = document.getElementById('l7_equipmentTableBody');
    if (!body) return;
    body.innerHTML = LAB7.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l7_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB7.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `<li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l7-step="${s.id}">
        <input type="checkbox" id="l7_stepChk_${s.id}" ${checked ? 'checked' : ''}>
        <label class="check-text" for="l7_stepChk_${s.id}"><span class="check-step-num">${s.id}</span>${s.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l7Step);
        if (e.target.checked) { if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id); li.classList.add('checked'); }
        else { state.checkedSteps = state.checkedSteps.filter((x) => x !== id); li.classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderStudentInfo() {
    const sv = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    sv('l7_inputSection', state.meta.section);
    sv('l7_inputSubGroup', state.meta.subGroup);
    sv('l7_inputLabDate', state.meta.labDate);
    sv('l7_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l7_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l7-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l7-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l7-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');
    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l7Midx);
      row.querySelector('.l7-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l7-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
      row.querySelector('.row-del-btn').addEventListener('click', () => {
        if (state.meta.members.length > 1) { state.meta.members.splice(idx, 1); renderMembers(); saveState(); }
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
        renderStudentInfo(); saveState();
        window.HVLab.App.showToast('ดึงรายชื่อนักศึกษาจากใบงานที่ 1 เรียบร้อย');
      }
    } catch (e) {}
  }

  function renderTable(key, tbodyId, sign) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = state[key].map((r, i) => `
      <tr data-key="${key}" data-i="${i}">
        <td><input type="number" step="any" class="cell-input l7-a" value="${escapeAttr(r.a)}" placeholder="V"></td>
        <td style="font-family:var(--font-mono);font-weight:700;background:var(--gold-100)">${r.b}</td>
        <td class="cell-calc">${sign}${r.b.toFixed(1)}</td>
        <td><input type="number" step="any" class="cell-input l7-d" value="${escapeAttr(r.d)}" placeholder="kV"></td>
        <td><input type="number" step="any" class="cell-input l7-vmin" value="${escapeAttr(r.vmin)}" placeholder="Vmin"></td>
        <td><input type="number" step="any" class="cell-input l7-vmax" value="${escapeAttr(r.vmax)}" placeholder="Vmax"></td>
        <td><input type="number" step="any" class="cell-input l7-vav" value="${escapeAttr(r.vav)}" placeholder="Vav"></td>
        <td><input type="number" step="any" class="cell-input l7-f" value="${escapeAttr(r.f)}" placeholder="mA"></td>
      </tr>
    `).join('');
    tbody.querySelectorAll('tr').forEach((tr) => {
      const i = Number(tr.dataset.i);
      [['l7-a', 'a'], ['l7-d', 'd'], ['l7-vmin', 'vmin'], ['l7-vmax', 'vmax'], ['l7-vav', 'vav'], ['l7-f', 'f']].forEach(([cls, f]) => {
        tr.querySelector('.' + cls).addEventListener('input', (e) => { state[key][i][f] = e.target.value; saveState(); });
      });
    });
  }

  function renderTables() {
    renderTable('pos', 'l7_posBody', '+');
    renderTable('neg', 'l7_negBody', '−');
  }

  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const fPos = state.pos.filter((r) => parseFloat(r.d) !== 0 && String(r.d).trim() !== '').length;
    const fNeg = state.neg.filter((r) => parseFloat(r.d) !== 0 && String(r.d).trim() !== '').length;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;
    const scorePct = Math.round((hasStudent ? 12 : 0) + (state.meta.section.trim() ? 3 : 0) + Math.min(state.checkedSteps.length / LAB7.steps.length, 1) * 15 + ((fPos + fNeg) / 12) * 50 + (hasConclusion ? 20 : 0));
    return { hasMeta, fPos, fNeg, hasConclusion, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    document.getElementById('progressBarFill').style.width = `${c.scorePct}%`;
    document.getElementById('progressPct').textContent = `${c.scorePct}%`;
    document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 7';
    const setDot = (id, done) => { const el = document.getElementById(id); if (el) { el.classList.toggle('done', done); if (done) el.textContent = '✓'; } };
    setDot('l7_dot_student', c.hasMeta);
    setDot('l7_dot_procedure', state.checkedSteps.length >= 5);
    setDot('l7_dot_table', c.fPos >= 3 && c.fNeg >= 3);
    setDot('l7_dot_conclusion', c.hasConclusion);
  }

  function loadDemoData() {
    state.meta.section = state.meta.section || 'วศ.บ.ไฟฟ้า 1/69';
    state.meta.subGroup = state.meta.subGroup || 'กลุ่มย่อย 2';
    if (!state.meta.members[0].name) {
      state.meta.members = [{ name: 'นายสมชาย ใจดี', studentId: '66543207001-1' }, { name: 'นางสาวณัฐธิดา วงศ์สวัสดิ์', studentId: '66543207002-9' }];
    }
    state.checkedSteps = LAB7.steps.map((s) => s.id);
    state.pos = LAB7.demoPos.map((r) => ({ ...r }));
    state.neg = LAB7.demoNeg.map((r) => ({ ...r }));
    state.conclusion =
      'จากการทดลองสร้างและวัดแรงดันสูงกระแสตรงทั้งขั้วบวกและขั้วลบด้วยออสซิลโลสโคป (Tektronix TBS2102) ขณะจ่ายโหลดความต้านทาน 280 MΩ พบว่าแรงดัน DC มีลักษณะเป็นแรงดันระลอก (Ripple) เกิดจากการชาร์จและคายประจุของตัวเก็บประจุ CS 25 nF โดยค่าเฉลี่ย Vav ที่วัดได้จากออสซิลโลสโคปสอดคล้องกับค่าจากมิเตอร์ DGM';
    renderStudentInfo(); renderChecklist(); renderTables();
    document.getElementById('l7_inputConclusion').value = state.conclusion;
    saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 7 (+HVDC / −HVDC + Scope) แล้ว');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 7 ใช่หรือไม่?')) return;
    state = makeDefaultState(); localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo(); renderChecklist(); renderTables();
    document.getElementById('l7_inputConclusion').value = '';
    updateProgress();
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ENGEE121-Lab7-HVDC-Scope.json'; a.click(); URL.revokeObjectURL(url);
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.pos) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 7');
        state = Object.assign(makeDefaultState(), parsed);
        renderStudentInfo(); renderChecklist(); renderTables();
        document.getElementById('l7_inputConclusion').value = state.conclusion || '';
        saveState();
      } catch (err) { alert(err.message); }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 7 ออนไลน์';
    const row = (ok, l) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px"><span>${l}</span><strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong></div>`;
    document.getElementById('submitChecklistSummary').innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(state.checkedSteps.length >= 5, `2. เช็คลิสต์ (${state.checkedSteps.length}/${LAB7.steps.length})`) +
      row(c.fPos >= 3, `3. ตาราง 7-1 +HVDC (${c.fPos}/6 แถว)`) +
      row(c.fNeg >= 3, `4. ตาราง 7-2 −HVDC (${c.fNeg}/6 แถว)`) +
      row(c.hasConclusion, '5. สรุปผลการทดลอง');
    const rb = document.getElementById('submitReceiptBox');
    if (state.submittedAt && state.receiptCode) { rb.style.display = 'block'; rb.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 7 แล้ว</strong><br>รหัส: <code>${state.receiptCode}</code>`; }
    else rb.style.display = 'none';
    document.getElementById('submitModal').classList.add('open');
  }

  function confirmSubmit() {
    state.submittedAt = new Date().toISOString();
    state.receiptCode = 'HV7-' + Date.now().toString(36).toUpperCase().slice(-6);
    saveState(); openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 7 เรียบร้อย! รหัส ${state.receiptCode}`);
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7'].forEach((id) => {
      const view = document.getElementById(`${id}View`);
      const toc = document.getElementById(`toc${id.charAt(0).toUpperCase() + id.slice(1)}`);
      if (view) view.style.display = id === labId ? 'flex' : 'none';
      if (toc) toc.style.display = id === labId ? 'flex' : 'none';
    });
    const titles = { lab1: 'สารบัญใบงานที่ 1', lab2: 'สารบัญใบงานที่ 2', lab3: 'สารบัญใบงานที่ 3', lab4: 'สารบัญใบงานที่ 4', lab5: 'สารบัญใบงานที่ 5', lab6: 'สารบัญใบงานที่ 6', lab7: 'สารบัญใบงานที่ 7' };
    document.getElementById('tocGroupTitle').textContent = titles[labId] || 'สารบัญ';
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => li.classList.toggle('current', li.dataset.labId === labId));
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.switchLab === labId));
    if (window.HVLab.Audio && labId !== 'lab4' && labId !== 'lab5') window.HVLab.Audio.silence();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (labId === 'lab1' && window.HVLab.App) { document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 1'; window.HVLab.App.redrawChart(); window.HVLab.App.refreshProgress(); }
    else if (labId === 'lab2' && window.HVLab.Lab2App) { window.HVLab.Lab2App.recalculateAll(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 2'; }
    else if (labId === 'lab3' && window.HVLab.Lab3App) { window.HVLab.Lab3App.recalculateAll(); if (window.HVLab.Lab3FemSim) window.HVLab.Lab3FemSim.render(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 3'; }
    else if (labId === 'lab4' && window.HVLab.Lab4App) { window.HVLab.Lab4App.drawChart(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 4'; }
    else if (labId === 'lab5' && window.HVLab.Lab5App) { window.HVLab.Lab5App.recalculateAll(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 5'; }
    else if (labId === 'lab6' && window.HVLab.Lab6App) { window.HVLab.Lab6App.redrawCharts(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 6'; }
    else if (labId === 'lab7') { updateProgress(); }
  }

  function escapeAttr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  function init() {
    loadState(); renderEquipment(); renderStudentInfo(); renderChecklist(); renderTables();
    document.getElementById('l7_inputConclusion').value = state.conclusion || '';

    if (window.HVLab.Lab7Sim) {
      window.HVLab.Lab7Sim.init((pol, rec) => {
        const arr = state[pol];
        let idx = arr.findIndex((r) => r.b === rec.b);
        if (idx === -1) idx = arr.reduce((best, r, i) => Math.abs(r.b - rec.b) < Math.abs(arr[best].b - rec.b) ? i : best, 0);
        arr[idx] = Object.assign({}, arr[idx], rec, { b: arr[idx].b });
        renderTables(); saveState();
        window.HVLab.App.showToast(`บันทึกผลจำลองลงตาราง ${pol === 'pos' ? '7-1 (+DC)' : '7-2 (−DC)'} ที่ ${arr[idx].b} kV แล้ว`);
      });
    }

    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '7 / 10';

    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', () => { switchToLab(clone.dataset.switchLab); document.getElementById('appSidebar').classList.remove('open'); });
    });
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      const id = li.dataset.labId;
      if (['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7'].includes(id)) {
        const clone = li.cloneNode(true);
        li.parentNode.replaceChild(clone, li);
        clone.style.cursor = 'pointer';
        clone.addEventListener('click', () => { switchToLab(id); document.getElementById('appSidebar').classList.remove('open'); });
      }
    });

    const bm = (id, k) => document.getElementById(id).addEventListener('input', (e) => { state.meta[k] = e.target.value; saveState(); });
    bm('l7_inputSection', 'section'); bm('l7_inputSubGroup', 'subGroup'); bm('l7_inputLabDate', 'labDate'); bm('l7_inputInstructor', 'instructor');
    document.getElementById('l7_btnAddMember').addEventListener('click', () => { if (state.meta.members.length >= 6) return; state.meta.members.push({ name: '', studentId: '' }); renderMembers(); saveState(); });
    document.getElementById('l7_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l7_btnResetData').addEventListener('click', resetAllData);
    document.getElementById('l7_btnCheckAllSteps').addEventListener('click', () => { state.checkedSteps = state.checkedSteps.length === LAB7.steps.length ? [] : LAB7.steps.map((s) => s.id); renderChecklist(); saveState(); });
    document.getElementById('l7_inputConclusion').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); });
    document.querySelectorAll('#tocLab7 a').forEach((a) => a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open')));
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 50));

  return { switchToLab, loadDemoData, exportJSON, importJSON, openSubmitModal, confirmSubmit };
})();
