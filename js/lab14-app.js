/**
 * Experiment No. 14 Controller: Breakdown in Solid Dielectrics
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab14App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab14_v1';
  const LAB14 = window.HVLab.LAB14;

  function makeDefaultState() {
    return { records: [], answers: Array(LAB14.questions.length).fill(''), conclusion: '', updatedAt: null };
  }
  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      state = Object.assign(makeDefaultState(), JSON.parse(raw));
      if (!Array.isArray(state.records)) state.records = [];
      if (!Array.isArray(state.answers)) state.answers = Array(LAB14.questions.length).fill('');
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab14') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab14') updateProgress();
  }

  function renderMaterials() {
    const tb = document.getElementById('l14_matBody');
    if (!tb) return;
    tb.innerHTML = LAB14.materials.map((m) => `
      <tr>
        <td style="font-weight:700;color:var(--navy-900);">${m.name}</td>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:700;">~${m.eNom} kV/mm</td>
        <td style="font-size:12.5px;">${m.desc}</td>
      </tr>
    `).join('');
    const mt = document.getElementById('l14_mechBody');
    if (mt) {
      mt.innerHTML = LAB14.mechanisms.map((x) => `
        <tr>
          <td style="font-weight:700;color:var(--navy-800);">${x.name}</td>
          <td style="font-size:12.5px;">${x.desc}</td>
        </tr>
      `).join('');
    }
  }

  function renderRecords() {
    const tb = document.getElementById('l14_recordsBody');
    if (!tb) return;
    if (state.records.length === 0) {
      tb.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:14px;">ยังไม่มีข้อมูล — กด <b>+ บันทึกผลลงตาราง</b> จากแบบจำลอง หรือกด <b>✨ ใส่ข้อมูลตัวอย่าง</b></td></tr>`;
      return;
    }
    tb.innerHTML = state.records.map((r, i) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);">${i + 1}</td>
        <td style="font-weight:700;">${r.material}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.thickness}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.vbd}</td>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:700;color:#b45309;">${r.ebd}</td>
        <td style="text-align:center;font-size:12px;">${r.mech}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.temp} °C</td>
      </tr>
    `).join('');
  }

  function addRecord(rec) {
    state.records.push(rec);
    renderRecords();
    saveState();
  }

  function renderQuestions() {
    const wrap = document.getElementById('l14_questionsWrap');
    if (!wrap) return;
    wrap.innerHTML = LAB14.questions.map((q, i) => `
      <div style="margin-bottom:14px;">
        <label style="display:block;font-weight:700;font-size:13.5px;margin-bottom:4px;color:var(--navy-900);">${i + 1}) ${q}</label>
        <textarea class="textarea l14-q" data-qi="${i}" rows="2" placeholder="พิมพ์คำตอบข้อ ${i + 1}...">${(state.answers[i] || '').replace(/</g, '&lt;')}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l14-q').forEach((ta) => {
      ta.addEventListener('input', (e) => { state.answers[Number(e.target.dataset.qi)] = e.target.value; saveState(); });
    });
  }

  function loadDemoData() {
    state.records = [
      { material: 'PVC', thickness: '1.0', vbd: '17.2', ebd: '17.20', mech: 'thermal', temp: '40' },
      { material: 'XLPE', thickness: '1.0', vbd: '32.0', ebd: '32.00', mech: 'intrinsic', temp: '25' },
      { material: 'XLPE', thickness: '3.0', vbd: '63.2', ebd: '21.07', mech: 'treeing', temp: '25' },
      { material: 'Epoxy', thickness: '2.0', vbd: '32.5', ebd: '16.25', mech: 'treeing', temp: '35' },
      { material: 'Acrylic', thickness: '2.0', vbd: '29.6', ebd: '14.80', mech: 'treeing', temp: '25' },
      { material: 'Pressboard', thickness: '2.0', vbd: '25.1', ebd: '12.55', mech: 'tracking', temp: '60' },
    ];
    state.answers = [
      'เมื่อความหนา d เพิ่มขึ้น โอกาสเกิดจุดบกพร่อง (void/impurity) และความไม่สม่ำเสมอของสนามไฟฟ้าสูงขึ้น ทำให้แรงดันเจาะทะลุเพิ่มแบบไม่เป็นเชิงเส้น (V_bd ∝ d^n, n < 1) ดังนั้น E_bd = V_bd/d จึงลดลง',
      'Intrinsic เกิดเร็วสุดจากสนามไฟฟ้าระดับอะตอม; Thermal เกิดจากความร้อนสะสม; Electrical Treeing เกิดจาก PD ในโพรงอากาศกัดเซาะสายเคเบิล XLPE/Epoxy; Surface Tracking เกิดบนผิวฉนวนที่เปียกชื้นและมีคราบฝุ่น',
      'เพื่อขจัดความชื้นและฟองอากาศที่ลดความคงทนทางไฟฟ้าของกระดาษอัด ทำให้แรงดันเบรกดาวน์สูงขึ้นและลดโอกาสเกิด Partial Discharge ภายในหม้อแปลงกำลัง',
    ];
    state.conclusion = 'จากการจำลองการเบรกดาวน์ในฉนวนของแข็ง 5 ชนิดตามแนวทาง IEC 60243-1 พบว่า XLPE มีความคงทนทางไฟฟ้าสูงสุด รองลงมาคือ Epoxy, Acrylic, PVC และ Transformer Pressboard โดยค่า E_bd = V_bd/d ลดลงเมื่อเพิ่มความหนา d และเมื่ออุณหภูมิสูงขึ้น';
    renderRecords();
    renderQuestions();
    const c = document.getElementById('l14_inputConclusion'); if (c) c.value = state.conclusion;
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 14 แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2500); }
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

  function init() {
    loadState();
    renderMaterials();
    renderRecords();
    renderQuestions();
    const c = document.getElementById('l14_inputConclusion');
    if (c) { c.value = state.conclusion || ''; c.addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); }); }
    const clr = document.getElementById('l14_btnClear');
    if (clr) clr.addEventListener('click', () => { state.records = []; renderRecords(); saveState(); });
    if (window.HVLab.Lab14Sim) window.HVLab.Lab14Sim.init();
  }

  return { init, addRecord, loadDemoData, updateProgress };
})();
