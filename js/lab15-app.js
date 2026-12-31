/**
 * Experiment No. 15 Controller: Insulation Coordination (22 kV Transformer)
 * Also serves as the unified navigation router for ALL 15 Labs (lab1–lab15).
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab15App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab15_v1';
  const LAB15 = window.HVLab.LAB15;

  function makeDefaultState() {
    return {
      answers: Array(LAB15.questions.length).fill(''),
      conclusion: '',
      updatedAt: null,
    };
  }
  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      state = Object.assign(makeDefaultState(), JSON.parse(raw));
      if (!Array.isArray(state.answers)) state.answers = Array(LAB15.questions.length).fill('');
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab15') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab15') updateProgress();
  }

  function renderLinksTable() {
    const tb = document.getElementById('l15_linksBody');
    if (!tb) return;
    tb.innerHTML = LAB15.linkedLabs.map((x) => `
      <tr>
        <td style="font-weight:700;color:var(--navy-800);white-space:nowrap;">${x.lab}</td>
        <td style="font-weight:600;">${x.topic}</td>
        <td style="font-size:13px;">${x.role}</td>
      </tr>
    `).join('');
  }

  function renderQuestions() {
    const wrap = document.getElementById('l15_questionsWrap');
    if (!wrap) return;
    wrap.innerHTML = LAB15.questions.map((q, i) => `
      <div style="margin-bottom:14px;">
        <label style="display:block;font-weight:700;font-size:13.5px;margin-bottom:4px;color:var(--navy-900);">${i + 1}) ${q}</label>
        <textarea class="textarea l15-q" data-qi="${i}" rows="2" placeholder="พิมพ์คำตอบข้อ ${i + 1}...">${(state.answers[i] || '').replace(/</g, '&lt;')}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l15-q').forEach((ta) => {
      ta.addEventListener('input', (e) => { state.answers[Number(e.target.dataset.qi)] = e.target.value; saveState(); });
    });
  }

  function loadDemoData() {
    state.answers = [
      'IEC 60071-2 กำหนดระยะเผื่อป้องกัน PM ≥ 20% เพื่อชดเชยความคลาดเคลื่อนของค่าทดสอบ ผลของการเสื่อมสภาพตามอายุ และความแตกต่างระหว่างระยะห่างของกับดักฟ้าผ่ากับขั้วหม้อแปลง',
      'สายต่อเชื่อม (Lead length) ทำให้เกิดแรงดันเหนี่ยวนำ L·di/dt และความต้านทานดิน R_E สูงทำให้เกิดแรงดันตกคร่อม I·R_E เพิ่มแรงดันที่ขั้วหม้อแปลง (U_tr) จึงควรติดตั้ง Arrester ให้ใกล้หม้อแปลงที่สุดและคุม R_E < 5 Ω',
      'ควรลดความยาวสายต่อ Arrester, ปรับปรุงระบบกราวด์ให้ R_E ต่ำลง, เลือก Arrester ที่มีระดับป้องกัน U_pl ต่ำกว่า (แต่ไม่ต่ำกว่า MCOV ของระบบ 22 kV) หรือเลือกหม้อแปลงที่มีพิกัด BIL สูงขึ้น (เช่น 150 kV)',
    ];
    state.conclusion = 'จากการออกแบบป้องกันหม้อแปลงระบบจำหน่าย 22 kV (BIL 125 kV) ด้วย ZnO Surge Arrester 21 kV, สายต่อ 1.5 m และความต้านทานดิน 4.5 Ω (จาก Lab 12) พบว่าแรงดันที่ขั้วหม้อแปลง U_tr ≈ 89.1 kV ได้ระยะเผื่อป้องกัน PM ≈ 40.3% ซึ่งผ่านเกณฑ์ IEC 60071-2 (≥ 20%) อย่างเหมาะสม';
    renderQuestions();
    const c = document.getElementById('l15_inputConclusion'); if (c) c.value = state.conclusion;
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 15 แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2500); }
  }

  function updateProgress() {
    let pct = 30; // Interactive model explored
    if (state.answers.some((a) => (a || '').trim().length > 10)) pct += 35;
    if ((state.conclusion || '').trim().length > 10) pct += 35;
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    const allIds = Array.from({ length: 16 }, (_, i) => `lab${i}`);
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
    if (labId === 'lab4' && window.HVLab.Lab4Charts) setTimeout(() => window.HVLab.Lab4Charts.render(), 40);
    if (labId === 'lab8' && window.HVLab.Lab8Sim) setTimeout(() => window.HVLab.Lab8Sim.render(), 40);
    if (labId === 'lab9' && window.HVLab.Lab9Sim) setTimeout(() => window.HVLab.Lab9Sim.render(), 40);
    if (labId === 'lab10' && window.HVLab.Lab10Sim) setTimeout(() => window.HVLab.Lab10Sim.render(), 40);
    if (labId === 'lab11' && window.HVLab.Lab11Sim) setTimeout(() => window.HVLab.Lab11Sim.render(), 40);
    if (labId === 'lab12' && window.HVLab.Lab12Sim) setTimeout(() => window.HVLab.Lab12Sim.render(), 40);
    if (labId === 'lab13' && window.HVLab.Lab13Sim) setTimeout(() => window.HVLab.Lab13Sim.render(), 40);
    if (labId === 'lab14' && window.HVLab.Lab14Sim) setTimeout(() => window.HVLab.Lab14Sim.render(), 40);
    if (labId === 'lab15' && window.HVLab.Lab15Sim) setTimeout(() => window.HVLab.Lab15Sim.render(), 40);

    if (labId === 'lab0' && window.HVLab.Lab0App) window.HVLab.Lab0App.updateProgress();
    if (labId === 'lab14' && window.HVLab.Lab14App) window.HVLab.Lab14App.updateProgress();
    if (labId === 'lab15') updateProgress();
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
      if (requested && /^lab([0-9]|1[0-5])$/.test(requested)) {
        switchToLab(requested);
      }
    } catch (_) {}
  }

  function init() {
    loadState();
    renderLinksTable();
    renderQuestions();
    const c = document.getElementById('l15_inputConclusion');
    if (c) { c.value = state.conclusion || ''; c.addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); }); }
    if (window.HVLab.Lab15Sim) window.HVLab.Lab15Sim.init();
    setTimeout(wireUnifiedCatalogAndTabs, 240);
  }

  return { init, loadDemoData, switchToLab, updateProgress };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab14App) window.HVLab.Lab14App.init();
  if (window.HVLab.Lab15App) window.HVLab.Lab15App.init();
});
