/**
 * Experiment No. 13 Controller: Overvoltages in Power Systems
 * Also serves as the unified navigation router for ALL 13 Labs (lab1–lab13).
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab13App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab13_v1';
  const LAB13 = window.HVLab.LAB13;

  function makeDefaultState() {
    return {
      records: [],
      answers: Array(LAB13.questions.length).fill(''),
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
      if (!Array.isArray(state.records)) state.records = [];
      if (!Array.isArray(state.answers)) state.answers = Array(LAB13.questions.length).fill('');
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab13') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab13') updateProgress();
  }

  function renderCompareTable() {
    const tb = document.getElementById('l13_compareBody');
    if (!tb) return;
    tb.innerHTML = LAB13.comparisonTable.map((r) => `
      <tr>
        <td style="font-weight:700;color:var(--navy-900);">${r.type}</td>
        <td>${r.cause}</td>
        <td style="font-family:var(--font-mono);font-size:12px;">${r.freq}</td>
        <td style="font-family:var(--font-mono);font-size:12px;">${r.duration}</td>
        <td style="font-family:var(--font-mono);font-weight:700;color:#b45309;">${r.pu}</td>
        <td>${r.protection}</td>
      </tr>
    `).join('');
  }

  function renderRecords() {
    const tb = document.getElementById('l13_recordsBody');
    if (!tb) return;
    if (state.records.length === 0) {
      tb.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:14px;">ยังไม่มีข้อมูล — กดปุ่ม <b>+ บันทึกผลลงตาราง</b> จากแบบจำลองด้านบน</td></tr>`;
      return;
    }
    tb.innerHTML = state.records.map((r, i) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);">${i + 1}</td>
        <td style="font-weight:700;color:var(--navy-800);">${r.mode}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.probe}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.unKv} kV</td>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:700;color:#b45309;">${r.peakPu} p.u.</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.peakKv} kV</td>
        <td style="font-size:12px;">${r.note}</td>
      </tr>
    `).join('');
  }

  function addRecord(rec) {
    state.records.push(rec);
    renderRecords();
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) {
      toast.textContent = `✓ บันทึกผล ${rec.mode} @ ${rec.probe} (${rec.peakPu} p.u.) ลงตารางแล้ว`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2600);
    }
  }

  function renderQuestions() {
    const wrap = document.getElementById('l13_questionsWrap');
    if (!wrap) return;
    wrap.innerHTML = LAB13.questions.map((q, i) => `
      <div style="margin-bottom:14px;">
        <label style="display:block;font-weight:700;font-size:13.5px;margin-bottom:4px;color:var(--navy-900);">${i + 1}) ${q}</label>
        <textarea class="textarea l13-q" data-qi="${i}" rows="2" placeholder="พิมพ์คำตอบข้อ ${i + 1}...">${(state.answers[i] || '').replace(/</g, '&lt;')}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l13-q').forEach((ta) => {
      ta.addEventListener('input', (e) => { state.answers[Number(e.target.dataset.qi)] = e.target.value; saveState(); });
    });
  }

  function updateProgress() {
    let pct = 0;
    if (state.records.length >= 1) pct += 25;
    if (state.records.length >= 4) pct += 25;
    if (state.answers.some((a) => (a || '').trim().length > 10)) pct += 25;
    if ((state.conclusion || '').trim().length > 10) pct += 25;
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    const allIds = ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8', 'lab9', 'lab10', 'lab11', 'lab12', 'lab13'];
    allIds.forEach((id) => {
      const v = document.getElementById(`${id}View`);
      if (v) v.style.display = id === labId ? '' : 'none';
      const toc = document.getElementById(`toc${id.charAt(0).toUpperCase() + id.slice(1)}`);
      if (toc) toc.style.display = id === labId ? '' : 'none';
    });

    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.switchLab === labId);
    });
    document.querySelectorAll('#labCatalogList .lab-item').forEach((item) => {
      item.classList.toggle('active', item.dataset.labId === labId);
    });

    const labNum = labId.replace('lab', '');
    const cat = window.HVLab.CATALOG.find((c) => c.id === labId);
    if (cat) document.title = `ENGEE 121 | ใบงานที่ ${labNum} — ${cat.title}`;
    const tocTitle = document.getElementById('tocGroupTitle');
    if (tocTitle) tocTitle.textContent = `สารบัญใบงานที่ ${labNum}`;
    const progLbl = document.getElementById('progressLabelText');
    if (progLbl) progLbl.textContent = `ความคืบหน้าใบงานที่ ${labNum}`;
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('lab', labId);
      window.history.replaceState({}, '', u.toString());
    } catch (_) {}

    if (labId === 'lab2' && window.HVLab.Lab2Sim) setTimeout(() => window.HVLab.Lab2Sim.render(), 40);
    if (labId === 'lab8' && window.HVLab.Lab8Sim) setTimeout(() => window.HVLab.Lab8Sim.render(), 40);
    if (labId === 'lab9' && window.HVLab.Lab9Sim) setTimeout(() => window.HVLab.Lab9Sim.render(), 40);
    if (labId === 'lab10' && window.HVLab.Lab10Sim) setTimeout(() => window.HVLab.Lab10Sim.render(), 40);
    if (labId === 'lab11' && window.HVLab.Lab11Sim) setTimeout(() => window.HVLab.Lab11Sim.render(), 40);
    if (labId === 'lab12' && window.HVLab.Lab12Sim) setTimeout(() => window.HVLab.Lab12Sim.render(), 40);
    if (labId === 'lab13' && window.HVLab.Lab13Sim) setTimeout(() => window.HVLab.Lab13Sim.render(), 40);

    if (labId === 'lab13') updateProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function wireUnifiedCatalogAndTabs() {
    const list = document.getElementById('labCatalogList');
    if (list && window.HVLab.CATALOG) {
      list.innerHTML = window.HVLab.CATALOG.map((c) => `
        <button type="button" class="lab-item ${c.id === window.HVLab.activeLab ? 'active' : ''}" data-lab-id="${c.id}">
          <span class="lab-no">${c.no}</span>
          <span class="lab-info"><strong>${c.title}</strong><small>${c.en}</small></span>
          <span class="lab-badge">${c.status === 'active' ? 'พร้อมใช้' : 'เร็วๆ นี้'}</span>
        </button>
      `).join('');
      const cnt = document.getElementById('labCatalogCount');
      if (cnt) cnt.textContent = `${window.HVLab.CATALOG.filter((c) => c.status === 'active').length} / ${window.HVLab.CATALOG.length}`;
      list.querySelectorAll('.lab-item').forEach((item) => {
        item.addEventListener('click', () => switchToLab(item.dataset.labId));
      });
    }

    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', () => switchToLab(clone.dataset.switchLab));
    });

    try {
      const requested = new URLSearchParams(window.location.search).get('lab');
      if (requested && /^lab([1-9]|1[0-3])$/.test(requested)) {
        switchToLab(requested);
      }
    } catch (_) {}
  }

  function init() {
    loadState();
    renderCompareTable();
    renderRecords();
    renderQuestions();

    const concl = document.getElementById('l13_inputConclusion');
    if (concl) {
      concl.value = state.conclusion || '';
      concl.addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); });
    }
    const clr = document.getElementById('l13_btnClearRecords');
    if (clr) clr.addEventListener('click', () => { state.records = []; renderRecords(); saveState(); });

    if (window.HVLab.Lab13Sim) window.HVLab.Lab13Sim.init();

    // Hook after Lab 12's 140ms router so ALL 13 labs route cleanly
    setTimeout(wireUnifiedCatalogAndTabs, 190);
  }

  return { init, addRecord, switchToLab, updateProgress };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab13App) window.HVLab.Lab13App.init();
});
