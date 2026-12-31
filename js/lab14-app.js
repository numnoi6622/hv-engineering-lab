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

  function srcBadge(src) {
    const s = src || 'HVAC';
    if (s === 'HVDC+') return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#dcfce7;color:#166534;">HVDC+</span>`;
    if (s === 'HVDC−' || s === 'HVDC-') return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#fef3c7;color:#92400e;">HVDC−</span>`;
    return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#e0f2fe;color:#075985;">HVAC</span>`;
  }

  function updateSummary() {
    const cntEl = document.getElementById('l14_sumCount');
    const avgEl = document.getElementById('l14_sumAvg');
    const maxEl = document.getElementById('l14_sumMax');
    if (state.records.length === 0) {
      if (cntEl) cntEl.textContent = '0 รายการ';
      if (avgEl) avgEl.textContent = '—';
      if (maxEl) maxEl.textContent = '—';
      return;
    }
    const vals = state.records.map((r) => ({ e: parseFloat(r.ebd) || 0, label: `${r.material} (${r.source || 'HVAC'})` }));
    const avg = vals.reduce((a, b) => a + b.e, 0) / vals.length;
    const top = vals.reduce((a, b) => (b.e > a.e ? b : a), vals[0]);
    if (cntEl) cntEl.textContent = `${state.records.length} รายการ`;
    if (avgEl) avgEl.textContent = `${avg.toFixed(2)} kV/mm`;
    if (maxEl) maxEl.textContent = `${top.e.toFixed(2)} kV/mm (${top.label})`;
  }

  function renderRecords() {
    const tb = document.getElementById('l14_recordsBody');
    if (!tb) return;
    if (state.records.length === 0) {
      tb.innerHTML = `<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:16px;">ยังไม่มีข้อมูล — เลือกวัสดุและแหล่งจ่าย (HVAC / HVDC+ / HVDC−) แล้วกด <b>+ บันทึกผลลงตาราง</b> หรือ <b>✨ ใส่ข้อมูลตัวอย่าง</b></td></tr>`;
      updateSummary();
      return;
    }
    tb.innerHTML = state.records.map((r, i) => `
      <tr data-l14-ri="${i}">
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600;">${i + 1}</td>
        <td style="font-weight:700;color:var(--navy-900);">${r.material}</td>
        <td style="text-align:center;">${srcBadge(r.source)}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.thickness}</td>
        <td style="text-align:center;font-family:var(--font-mono);">${r.temp} °C</td>
        <td style="text-align:center;font-size:12px;">${r.mech}</td>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600;">${r.vbd}</td>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:700;color:#b45309;">${r.ebd}</td>
        <td><input type="text" class="cell-input l14-note" value="${String(r.note || '').replace(/"/g, '&quot;')}" placeholder="ข้อสังเกต..."></td>
        <td style="text-align:center;"><button type="button" class="row-del-btn no-print" title="ลบแถว">✕</button></td>
      </tr>
    `).join('');
    tb.querySelectorAll('tr').forEach((tr) => {
      const i = Number(tr.dataset.l14Ri);
      const note = tr.querySelector('.l14-note');
      if (note) note.addEventListener('input', (e) => { state.records[i].note = e.target.value; saveState(); });
      const del = tr.querySelector('.row-del-btn');
      if (del) del.addEventListener('click', () => { state.records.splice(i, 1); renderRecords(); saveState(); });
    });
    updateSummary();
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
      { material: 'PVC', source: 'HVAC', thickness: '1.0', temp: '40', mech: 'thermal', vbd: '17.2', ebd: '17.20', note: 'ความสูญเสีย tan δ สูงขึ้นเมื่อร้อน' },
      { material: 'XLPE', source: 'HVAC', thickness: '1.0', temp: '25', mech: 'intrinsic', vbd: '36.8', ebd: '36.80', note: 'ค่าความคงทน AC สูงสุดในกลุ่ม' },
      { material: 'XLPE', source: 'HVDC+', thickness: '1.5', temp: '25', mech: 'treeing', vbd: '43.3', ebd: '28.87', note: 'ทน HVDC+ สูงกว่า AC' },
      { material: 'XLPE', source: 'HVDC−', thickness: '1.5', temp: '25', mech: 'treeing', vbd: '47.5', ebd: '31.67', note: 'ผล Space Charge ทำให้สูงกว่าขั้วบวก' },
      { material: 'Epoxy', source: 'HVAC', thickness: '2.0', temp: '35', mech: 'treeing', vbd: '32.5', ebd: '16.25', note: 'พบ PD ในโพรงอากาศก่อนเจาะทะลุ' },
      { material: 'Acrylic', source: 'HVDC+', thickness: '2.0', temp: '25', mech: 'treeing', vbd: '40.0', ebd: '20.00', note: 'เห็นกิ่ง Electrical Treeing ชัดเจน' },
      { material: 'Pressboard', source: 'HVAC', thickness: '2.0', temp: '60', mech: 'tracking', vbd: '18.5', ebd: '9.25', note: 'ต้องชุบน้ำมัน (IEC 60156)' },
      { material: 'Glass', source: 'HVAC', thickness: '2.0', temp: '25', mech: 'intrinsic', vbd: '36.6', ebd: '18.30', note: 'เจาะทะลุแบบเปราะ ผิวทนความชื้นดี' },
      { material: 'Glass', source: 'HVDC−', thickness: '2.0', temp: '25', mech: 'intrinsic', vbd: '54.2', ebd: '27.10', note: 'ความคงทน HVDC− สูงมาก' },
    ];
    state.answers = [
      'เมื่อความหนา d เพิ่มขึ้น โอกาสเกิดจุดบกพร่อง (void/impurity) และความไม่สม่ำเสมอของสนามไฟฟ้าสูงขึ้น ทำให้แรงดันเจาะทะลุเพิ่มแบบไม่เป็นเชิงเส้น (V_bd ∝ d^n, n < 1) ดังนั้น E_bd = V_bd/d จึงลดลง',
      'Intrinsic เกิดเร็วสุดจากสนามไฟฟ้าระดับอะตอม; Thermal เกิดจากความร้อนสะสม; Electrical Treeing เกิดจาก PD ในโพรงอากาศกัดเซาะสายเคเบิล XLPE/Epoxy; Surface Tracking เกิดบนผิวฉนวนที่เปียกชื้นและมีคราบฝุ่น',
      'เพื่อขจัดความชื้นและฟองอากาศที่ลดความคงทนทางไฟฟ้าของกระดาษอัด ทำให้แรงดันเบรกดาวน์สูงขึ้นและลดโอกาสเกิด Partial Discharge ภายในหม้อแปลงกำลัง',
    ];
    state.conclusion = 'จากการเปรียบเทียบฉนวนของแข็ง 6 ชนิด (PVC, XLPE, Epoxy, Acrylic, Pressboard และ Glass) ภายใต้แหล่งจ่าย 3 ชนิด (HVAC, HVDC+, HVDC−) ตามแนวทาง IEC 60243-1 พบว่า HVDC− ให้แรงดันเจาะทะลุสูงสุด รองลงมาคือ HVDC+ และ HVAC ต่ำสุด (เพราะมีความสูญเสียไดอิเล็กตริกและความล้าจากสนามสลับ) โดย XLPE มี E_bd สูงสุดและลดลงเมื่อความหนา d หรืออุณหภูมิเพิ่มขึ้น';
    renderRecords();
    renderQuestions();
    const c = document.getElementById('l14_inputConclusion'); if (c) c.value = state.conclusion;
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 14 (6 วัสดุ × 3 แหล่งจ่าย) แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); }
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
