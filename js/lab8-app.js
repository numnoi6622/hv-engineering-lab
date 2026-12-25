/**
 * Experiment No. 8 Controller: Generation and Measurement of Impulse Voltage
 * Manages gap breakdown table (2-6 cm), waveform parameter table (Ts, T', η),
 * integrates with Lab8Sim, and handles unified switching across Labs 1–8.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab8App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab8_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB8 = window.HVLab.LAB8;

  function makeGapRows() {
    return [2, 3, 4, 5, 6].map((gap) => ({ gap, ubn: '', vin: '', dsm: '', dgm: '', dstm: '', ich: '', idis: '' }));
  }

  function makeWaveRows() {
    return [1, 2, 3].map(() => ({ tMeas: '', trMeas: '', uPeak: '', u0: '' }));
  }

  function makeDefaultState() {
    return {
      meta: { section: '', subGroup: '', labDate: new Date().toISOString().slice(0, 10), instructor: LAB8.author, members: [{ name: '', studentId: '' }] },
      env: { temp: '29', pressure: '975', humid: '62' },
      checkedSteps: [],
      gaps: makeGapRows(),
      waves: makeWaveRows(),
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
      if (!Array.isArray(state.gaps)) state.gaps = makeGapRows();
      if (!Array.isArray(state.waves)) state.waves = makeWaveRows();
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab8') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab8') updateProgress();
  }

  function renderEquipment() {
    const body = document.getElementById('l8_equipmentTableBody');
    if (!body) return;
    body.innerHTML = LAB8.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l8_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB8.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `<li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l8-step="${s.id}">
        <input type="checkbox" id="l8_stepChk_${s.id}" ${checked ? 'checked' : ''}>
        <label class="check-text" for="l8_stepChk_${s.id}"><span class="check-step-num">${s.id}</span>${s.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l8Step);
        if (e.target.checked) { if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id); li.classList.add('checked'); }
        else { state.checkedSteps = state.checkedSteps.filter((x) => x !== id); li.classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderStudentInfo() {
    const sv = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    sv('l8_inputSection', state.meta.section); sv('l8_inputSubGroup', state.meta.subGroup); sv('l8_inputLabDate', state.meta.labDate); sv('l8_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l8_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l8-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l8-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l8-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');
    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l8Midx);
      row.querySelector('.l8-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l8-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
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
        if (Array.isArray(lab1.meta.members) && lab1.meta.members.length > 0) state.meta.members = lab1.meta.members.map((m) => ({ name: m.name || '', studentId: m.studentId || '' }));
        renderStudentInfo(); saveState();
        window.HVLab.App.showToast('ดึงรายชื่อนักศึกษาจากใบงานที่ 1 เรียบร้อย');
      }
    } catch (e) {}
  }

  function renderTables() {
    const gb = document.getElementById('l8_gapBody');
    if (gb) {
      gb.innerHTML = state.gaps.map((r, i) => `
        <tr data-i="${i}">
          <td style="font-family:var(--font-mono);font-weight:700;background:var(--gold-100)">${r.gap}</td>
          <td><input type="number" step="any" class="cell-input l8-ubn" value="${escapeAttr(r.ubn)}" placeholder="kV"></td>
          <td><input type="number" step="any" class="cell-input l8-vin" value="${escapeAttr(r.vin)}" placeholder="V"></td>
          <td><input type="number" step="any" class="cell-input l8-dsm" value="${escapeAttr(r.dsm)}" placeholder="kV"></td>
          <td><input type="number" step="any" class="cell-input l8-dgm" value="${escapeAttr(r.dgm)}" placeholder="kV"></td>
          <td><input type="number" step="any" class="cell-input l8-dstm" value="${escapeAttr(r.dstm)}" placeholder="kV"></td>
          <td><input type="number" step="any" class="cell-input l8-ich" value="${escapeAttr(r.ich)}" placeholder="A"></td>
          <td><input type="number" step="any" class="cell-input l8-idis" value="${escapeAttr(r.idis)}" placeholder="A"></td>
        </tr>
      `).join('');
      gb.querySelectorAll('tr').forEach((tr) => {
        const i = Number(tr.dataset.i);
        [['l8-ubn', 'ubn'], ['l8-vin', 'vin'], ['l8-dsm', 'dsm'], ['l8-dgm', 'dgm'], ['l8-dstm', 'dstm'], ['l8-ich', 'ich'], ['l8-idis', 'idis']].forEach(([cls, f]) => {
          tr.querySelector('.' + cls).addEventListener('input', (e) => { state.gaps[i][f] = e.target.value; saveState(); });
        });
      });
    }

    const wb = document.getElementById('l8_waveBody');
    if (wb) {
      wb.innerHTML = state.waves.map((r, i) => `
        <tr data-i="${i}">
          <td><input type="number" step="any" class="cell-input l8-tm" value="${escapeAttr(r.tMeas)}" placeholder="µs"></td>
          <td class="cell-calc l8-ts">—</td>
          <td class="cell-calc l8-tp">—</td>
          <td><input type="number" step="any" class="cell-input l8-tr" value="${escapeAttr(r.trMeas)}" placeholder="µs"></td>
          <td style="padding:3px"><div style="display:flex;gap:4px;"><input type="number" step="any" class="cell-input l8-up" value="${escapeAttr(r.uPeak)}" placeholder="Upeak"><input type="number" step="any" class="cell-input l8-u0" value="${escapeAttr(r.u0)}" placeholder="U0"></div></td>
          <td class="cell-calc l8-eta">—</td>
        </tr>
      `).join('');
      wb.querySelectorAll('tr').forEach((tr) => {
        const i = Number(tr.dataset.i);
        [['l8-tm', 'tMeas'], ['l8-tr', 'trMeas'], ['l8-up', 'uPeak'], ['l8-u0', 'u0']].forEach(([cls, f]) => {
          tr.querySelector('.' + cls).addEventListener('input', (e) => { state.waves[i][f] = e.target.value; calcWaveTable(); saveState(); });
        });
      });
      calcWaveTable();
    }
  }

  function calcWaveTable() {
    const wb = document.getElementById('l8_waveBody');
    if (!wb) return;
    state.waves.forEach((r, i) => {
      const tr = wb.querySelector(`tr[data-i="${i}"]`);
      if (!tr) return;
      const t = parseFloat(r.tMeas);
      const up = parseFloat(r.uPeak);
      const u0 = parseFloat(r.u0);
      tr.querySelector('.l8-ts').textContent = Number.isFinite(t) ? `${(1.67 * t).toFixed(2)} µs` : '—';
      tr.querySelector('.l8-tp').textContent = Number.isFinite(t) ? `${(0.5 * t).toFixed(2)} µs` : '—';
      tr.querySelector('.l8-eta').textContent = (Number.isFinite(up) && Number.isFinite(u0) && u0 > 0) ? `${((up / u0) * 100).toFixed(1)}%` : '—';
    });
  }

  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const fGaps = state.gaps.filter((r) => parseFloat(r.dstm) > 0 || parseFloat(r.dgm) > 0).length;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;
    const scorePct = Math.round((hasStudent ? 12 : 0) + (state.meta.section.trim() ? 3 : 0) + Math.min(state.checkedSteps.length / LAB8.steps.length, 1) * 15 + (fGaps / 5) * 50 + (hasConclusion ? 20 : 0));
    return { hasMeta, fGaps, hasConclusion, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    document.getElementById('progressBarFill').style.width = `${c.scorePct}%`;
    document.getElementById('progressPct').textContent = `${c.scorePct}%`;
    document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 8';
    const setDot = (id, done) => { const el = document.getElementById(id); if (el) { el.classList.toggle('done', done); if (done) el.textContent = '✓'; } };
    setDot('l8_dot_student', c.hasMeta);
    setDot('l8_dot_procedure', state.checkedSteps.length >= 6);
    setDot('l8_dot_table', c.fGaps >= 3);
    setDot('l8_dot_conclusion', c.hasConclusion);
  }

  function loadDemoData() {
    state.meta.section = state.meta.section || 'วศ.บ.ไฟฟ้า 1/69';
    state.meta.subGroup = state.meta.subGroup || 'กลุ่มย่อย 2';
    if (!state.meta.members[0].name) state.meta.members = [{ name: 'นายสมชาย ใจดี', studentId: '66543207001-1' }, { name: 'นางสาวณัฐธิดา วงศ์สวัสดิ์', studentId: '66543207002-9' }];
    state.checkedSteps = LAB8.steps.map((s) => s.id);
    state.gaps = LAB8.demoGaps.map((r) => ({ ...r }));
    state.waves = [
      { tMeas: '0.72', trMeas: '49.5', uPeak: '57.1', u0: '60.2' },
      { tMeas: '0.73', trMeas: '50.2', uPeak: '104.8', u0: '110.2' },
      { tMeas: '0.71', trMeas: '48.8', uPeak: '142.4', u0: '149.8' },
    ];
    state.conclusion =
      'จากการทดลองสร้างและวัดแรงดันสูงอิมพัลส์มาตรฐาน 1.2/50 µs ด้วยชุดกำเนิดชั้นเดียว (CS 25 nF, RD 350 Ω, RE 2400 Ω, CB 1200 pF) พบว่าเวลาช่วงหน้าคลื่น Ts = 1.67×T ≈ 1.20 µs และเวลาช่วงหางคลื่น Tr ≈ 49.5 µs อยู่ในเกณฑ์มาตรฐาน IEC 60060-1 (T1 = 1.2 µs ±30%, T2 = 50 µs ±20%) โดยมีประสิทธิภาพการจ่ายแรงดัน η = U_peak/U_0 ≈ 94.8%';
    renderStudentInfo(); renderChecklist(); renderTables();
    document.getElementById('l8_inputConclusion').value = state.conclusion;
    saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 8 (Impulse 1.2/50 µs) แล้ว');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 8 ใช่หรือไม่?')) return;
    state = makeDefaultState(); localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo(); renderChecklist(); renderTables();
    document.getElementById('l8_inputConclusion').value = '';
    updateProgress();
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ENGEE121-Lab8-Impulse.json'; a.click(); URL.revokeObjectURL(url);
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.gaps) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 8');
        state = Object.assign(makeDefaultState(), parsed);
        renderStudentInfo(); renderChecklist(); renderTables();
        document.getElementById('l8_inputConclusion').value = state.conclusion || '';
        saveState();
      } catch (err) { alert(err.message); }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 8 ออนไลน์';
    const row = (ok, l) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px"><span>${l}</span><strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong></div>`;
    document.getElementById('submitChecklistSummary').innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(state.checkedSteps.length >= 6, `2. เช็คลิสต์ (${state.checkedSteps.length}/${LAB8.steps.length})`) +
      row(c.fGaps >= 3, `3. ตารางบันทึกผลระยะแกป (${c.fGaps}/5 แถว)`) +
      row(c.hasConclusion, '4. สรุปผลการทดลอง');
    const rb = document.getElementById('submitReceiptBox');
    if (state.submittedAt && state.receiptCode) { rb.style.display = 'block'; rb.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 8 แล้ว</strong><br>รหัส: <code>${state.receiptCode}</code>`; }
    else rb.style.display = 'none';
    document.getElementById('submitModal').classList.add('open');
  }

  function confirmSubmit() {
    state.submittedAt = new Date().toISOString();
    state.receiptCode = 'HV8-' + Date.now().toString(36).toUpperCase().slice(-6);
    saveState(); openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 8 เรียบร้อย! รหัส ${state.receiptCode}`);
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8'].forEach((id) => {
      const view = document.getElementById(`${id}View`);
      const toc = document.getElementById(`toc${id.charAt(0).toUpperCase() + id.slice(1)}`);
      if (view) view.style.display = id === labId ? 'flex' : 'none';
      if (toc) toc.style.display = id === labId ? 'flex' : 'none';
    });
    const titles = { lab1: 'สารบัญใบงานที่ 1', lab2: 'สารบัญใบงานที่ 2', lab3: 'สารบัญใบงานที่ 3', lab4: 'สารบัญใบงานที่ 4', lab5: 'สารบัญใบงานที่ 5', lab6: 'สารบัญใบงานที่ 6', lab7: 'สารบัญใบงานที่ 7', lab8: 'สารบัญใบงานที่ 8' };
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
    else if (labId === 'lab7' && window.HVLab.Lab7App) { document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 7'; }
    else if (labId === 'lab8') { if (window.HVLab.Lab8Sim) window.HVLab.Lab8Sim.render(); updateProgress(); }
  }

  function escapeAttr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  function init() {
    loadState(); renderEquipment(); renderStudentInfo(); renderChecklist(); renderTables();
    document.getElementById('l8_inputConclusion').value = state.conclusion || '';
    if (window.HVLab.Lab8Sim) window.HVLab.Lab8Sim.init();

    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '8 / 10';

    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', () => { switchToLab(clone.dataset.switchLab); document.getElementById('appSidebar').classList.remove('open'); });
    });
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      const id = li.dataset.labId;
      if (['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8'].includes(id)) {
        const clone = li.cloneNode(true);
        li.parentNode.replaceChild(clone, li);
        clone.style.cursor = 'pointer';
        clone.addEventListener('click', () => { switchToLab(id); document.getElementById('appSidebar').classList.remove('open'); });
      }
    });

    const bm = (id, k) => document.getElementById(id).addEventListener('input', (e) => { state.meta[k] = e.target.value; saveState(); });
    bm('l8_inputSection', 'section'); bm('l8_inputSubGroup', 'subGroup'); bm('l8_inputLabDate', 'labDate'); bm('l8_inputInstructor', 'instructor');
    document.getElementById('l8_btnAddMember').addEventListener('click', () => { if (state.meta.members.length >= 6) return; state.meta.members.push({ name: '', studentId: '' }); renderMembers(); saveState(); });
    document.getElementById('l8_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l8_btnResetData').addEventListener('click', resetAllData);
    document.getElementById('l8_btnCheckAllSteps').addEventListener('click', () => { state.checkedSteps = state.checkedSteps.length === LAB8.steps.length ? [] : LAB8.steps.map((s) => s.id); renderChecklist(); saveState(); });
    document.getElementById('l8_inputConclusion').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); });
    document.querySelectorAll('#tocLab8 a').forEach((a) => a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open')));
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 60));

  return { switchToLab, loadDemoData, exportJSON, importJSON, openSubmitModal, confirmSubmit };
})();
