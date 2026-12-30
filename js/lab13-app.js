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

  function loadDemoData() {
    state.records = [
      { mode: 'TOV', probe: 'Bus D', unKv: '115', peakPu: '1.63', peakKv: '153.3', note: 'SLG Fault (เฟสดี) — แรงดัน 50 Hz คงตัวนาน' },
      { mode: 'SOV', probe: 'Bus E', unKv: '115', peakPu: '2.48', peakKv: '232.9', note: 'Energizing line ไม่มี PIR, Trapped +0.5 p.u.' },
      { mode: 'SOV', probe: 'Bus E', unKv: '115', peakPu: '1.68', peakKv: '157.7', note: 'Energizing line เปิดใช้ PIR ลดแรงดันเกินลง 32%' },
      { mode: 'LOV', probe: 'Bus D', unKv: '115', peakPu: '4.12', peakKv: '386.8', note: 'ฟ้าผ่า 20 kA ไม่มี ZnO Arrester (อันตรายสูง)' },
      { mode: 'LOV', probe: 'Bus D', unKv: '115', peakPu: '2.20', peakKv: '206.6', note: 'ฟ้าผ่า 20 kA เปิดใช้ ZnO Arrester (Clamp 2.2 p.u.)' },
      { mode: 'TW', probe: 'Bus E', unKv: '115', peakPu: '2.00', peakKv: '187.8', note: 'Open Circuit (Z₂=∞), ρ=+1.00, τ=2.00' },
      { mode: 'TW', probe: 'Bus D', unKv: '115', peakPu: '1.00', peakKv: '93.9', note: 'Matched Load (Z₂=Z₁=400 Ω), ρ=0.00, ไม่มีการสะท้อน' },
      { mode: 'TW', probe: 'Bus E', unKv: '115', peakPu: '0.22', peakKv: '20.9', note: 'ต่อสายเคเบิล (Z₂=50 Ω), ρ=−0.78, τ=0.22' },
    ];
    state.answers = [
      'TOV เกิดที่ 50 Hz ระยะเวลานาน (0.1 s–หลายวินาที) ขนาด 1.2–1.73 p.u., SOV เกิดจากการสับสวิตช์ (20 µs–20 ms) ขนาด 1.8–3.5 p.u., ส่วน LOV เกิดจากฟ้าผ่าเร็วมาก (1.2/50 µs) แต่มีขนาดสูงสุดได้ถึง 4–10+ p.u.',
      'ประจุตกค้าง (Trapped charge) ทำให้ผลต่างแรงดันขณะเบรกเกอร์ปิดสูงขึ้นเป็นเกือบ 2 เท่า จึงเกิดแรงดันเกินสูงขึ้น ตัวต้านทาน PIR ช่วยจำกัดกระแสอัดประจุและหน่วงการสั่นพ้องก่อนหน้าสัมผัสหลักปิดสนิท',
      'เมื่อ Z₂=∞ (ปลายเปิด) ρ=+1, τ=2 คลื่นสะท้อนบวกแรงดันขึ้นเป็น 2 เท่า; เมื่อ Z₂=0 (ลัดวงจร) ρ=−1 คลื่นสะท้อนกลับเฟสหักล้างแรงดัน; เมื่อ Z₂=Z₁ (Matched) ρ=0 คลื่นส่งผ่านทั้งหมดไม่เกิดการสะท้อน',
      'ZnO Surge Arrester มีสมบัติความต้านทานไม่เชิงเส้น เมื่อแรงดันฟ้าผ่าหรือคลื่นสะท้อนเกินระดับเริ่มนำกระแส จะคายกระแสลงดินและตัดยอดแรงดัน (Clamp) ให้ต่ำกว่าระดับ BIL ของหม้อแปลงกำลัง',
    ];
    state.conclusion = 'จากการจำลองระบบไฟฟ้ากำลัง 115 kV ทั้ง 4 กรณี พบว่าแรงดันเกินแบบ TOV ส่งผลด้านความร้อนและฉนวนต่อเนื่อง, SOV ควบคุมได้ด้วย PIR, LOV มีขนาดสูงและชันมากต้องป้องกันด้วย ZnO Arrester ที่ Bus D ส่วนคลื่นจร (Travelling Wave) เกิดการสะท้อนรุนแรงที่สุดเมื่อปลายสายเปิด (ρ=+1, แรงดันเพิ่มเป็น 2 เท่า) และไม่มีการสะท้อนเมื่อโหลดจับคู่อิมพีแดนซ์ (Z₂=Z₁)';

    renderRecords();
    renderQuestions();
    const concl = document.getElementById('l13_inputConclusion');
    if (concl) concl.value = state.conclusion;
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) {
      toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 13 ครบทั้งตาราง คำถาม และสรุปผลแล้ว';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2800);
    }
  }

  return { init, addRecord, loadDemoData, switchToLab, updateProgress };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab13App) window.HVLab.Lab13App.init();
});
