/**
 * Experiment No. 9 Controller: Lightning Impulse Chopper Measurement
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab9App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab9_v1';
  const LAB9 = window.HVLab.LAB9;

  function makeDefaultRows() {
    return [
      { supplyKv: '50.5', udcV: '', udcKv: '', ubKv: '', tbUs: '' },
      { supplyKv: '50.5', udcV: '', udcKv: '', ubKv: '', tbUs: '' },
    ];
  }

  function makeDefaultState() {
    return {
      meta: { section: '', subGroup: '', labDate: new Date().toISOString().slice(0, 10), instructor: LAB9.author, members: [{ name: '', studentId: '' }] },
      checkedSteps: [],
      rows: makeDefaultRows(),
      q1: '',
      conclusion: '',
      updatedAt: null,
    };
  }

  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      state = Object.assign(makeDefaultState(), p);
      if (!Array.isArray(state.rows) || state.rows.length === 0) state.rows = makeDefaultRows();
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab9') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab9') updateProgress();
  }

  function renderEquipment() {
    const el = document.getElementById('l9_equipmentTableBody');
    if (!el) return;
    el.innerHTML = LAB9.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l9_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB9.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `<li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l9-step="${s.id}">
        <input type="checkbox" id="l9_stepChk_${s.id}" ${checked ? 'checked' : ''}>
        <label class="check-text" for="l9_stepChk_${s.id}"><span class="check-step-num">${s.id}</span>${s.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l9Step);
        if (e.target.checked) { if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id); li.classList.add('checked'); }
        else { state.checkedSteps = state.checkedSteps.filter((x) => x !== id); li.classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderRows() {
    const body = document.getElementById('l9_dataBody');
    if (!body) return;
    body.innerHTML = state.rows.map((r, i) => `
      <tr data-l9-r="${i}">
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${i + 1}</td>
        <td><input type="text" class="cell-input l9-f" data-k="supplyKv" value="${esc(r.supplyKv)}"></td>
        <td><input type="text" class="cell-input l9-f" data-k="udcV" value="${esc(r.udcV)}"></td>
        <td><input type="text" class="cell-input l9-f" data-k="udcKv" value="${esc(r.udcKv)}"></td>
        <td><input type="text" class="cell-input l9-f" data-k="ubKv" value="${esc(r.ubKv)}"></td>
        <td><input type="text" class="cell-input l9-f" data-k="tbUs" value="${esc(r.tbUs)}"></td>
        <td style="text-align:center"><button type="button" class="row-del-btn no-print" ${state.rows.length <= 1 ? 'disabled' : ''}>✕</button></td>
      </tr>
    `).join('');
    body.querySelectorAll('tr').forEach((tr) => {
      const i = Number(tr.dataset.l9R);
      tr.querySelectorAll('.l9-f').forEach((inp) => {
        inp.addEventListener('input', (e) => { state.rows[i][e.target.dataset.k] = e.target.value; saveState(); });
      });
      const del = tr.querySelector('.row-del-btn');
      if (del) del.addEventListener('click', () => {
        if (state.rows.length > 1) { state.rows.splice(i, 1); renderRows(); saveState(); }
      });
    });
  }

  function addSimRow(row) {
    state.rows.push(row);
    renderRows();
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) {
      toast.textContent = `✓ บันทึกผล Chopper (Ub=${row.ubKv} kV, tb=${row.tbUs} µs) ลงตารางแล้ว`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2600);
    }
  }

  function updateProgress() {
    let pct = 0;
    if (state.rows.some((r) => r.ubKv)) pct += 40;
    if (state.checkedSteps.length >= 5) pct += 25;
    if ((state.q1 || '').trim().length > 10) pct += 15;
    if ((state.conclusion || '').trim().length > 10) pct += 20;
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function init() {
    loadState();
    renderEquipment();
    renderChecklist();
    renderRows();

    const bindVal = (id, key, obj) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = obj[key] || '';
      el.addEventListener('input', (e) => { obj[key] = e.target.value; saveState(); });
    };
    bindVal('l9_inputQ1', 'q1', state);
    bindVal('l9_inputConclusion', 'conclusion', state);

    const addBtn = document.getElementById('l9_btnAddRow');
    if (addBtn) addBtn.addEventListener('click', () => { state.rows.push({ supplyKv: '', udcV: '', udcKv: '', ubKv: '', tbUs: '' }); renderRows(); saveState(); });

    const chkAll = document.getElementById('l9_btnCheckAllSteps');
    if (chkAll) chkAll.addEventListener('click', () => {
      state.checkedSteps = LAB9.steps.map((s) => s.id);
      renderChecklist();
      saveState();
    });

    if (window.HVLab.Lab9Sim) window.HVLab.Lab9Sim.init();
  }

  function loadDemoData() {
    state.rows = [
      { supplyKv: '50.5', udcV: '0.050', udcKv: '50.0', ubKv: '46.2', tbUs: '3.40' },
      { supplyKv: '50.5', udcV: '0.051', udcKv: '50.5', ubKv: '48.1', tbUs: '2.85' },
      { supplyKv: '70.0', udcV: '0.070', udcKv: '70.0', ubKv: '62.4', tbUs: '1.15' },
      { supplyKv: '90.0', udcV: '0.090', udcKv: '90.0', ubKv: '78.6', tbUs: '0.78' },
    ];
    state.checkedSteps = LAB9.steps.map((s) => s.id);
    state.q1 = 'Lightning Arrester ทำหน้าที่เป็นฉนวนในสภาวะแรงดันปกติ แต่เมื่อเกิดแรงดันเกินชั่วขณะจากฟ้าผ่าหรือสวิตชิ่ง ความต้านทานจะลดลงอย่างรวดเร็วเพื่อระบายกระแสเสิร์จลงดินและจำกัดแรงดันยอดไม่ให้เกินระดับ BIL ของอุปกรณ์ป้องกัน';
    state.conclusion = 'จากการทดลองวัดรูปคลื่นตัดอิมพัลส์ (Impulse Chopper) พบว่าเมื่อลดระยะแกปตัดคลื่น เวลาตัดคลื่น tb จะสั้นลง (จาก 3.40 µs เหลือ 0.78 µs แบบตัดหน้าคลื่น) และแรงดันตัด Ub ขึ้นกับความชันหน้าคลื่นตามลักษณะ V–t curve';
    renderChecklist();
    renderRows();
    const q = document.getElementById('l9_inputQ1'); if (q) q.value = state.q1;
    const c = document.getElementById('l9_inputConclusion'); if (c) c.value = state.conclusion;
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 9 แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2500); }
  }

  return { init, addSimRow, loadDemoData, updateProgress };
})();
