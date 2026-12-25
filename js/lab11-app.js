/**
 * Experiment No. 11 Controller: 50% Critical Impulse Flash-Over Voltages
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab11App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab11_v1';
  const LAB11 = window.HVLab.LAB11;

  function make10Rows() {
    return Array.from({ length: 10 }, (_, i) => ({ no: i + 1, kv: '', fn: '' }));
  }

  function makeDefaultState() {
    return {
      bMmHg: '745',
      tempC: '28',
      insType: '22 kV Pin-type Insulator (ANSI 52-1)',
      checkedSteps: [],
      neg: make10Rows(),
      pos: make10Rows(),
      answers: Array(LAB11.questions.length).fill(''),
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
      if (!Array.isArray(state.neg) || state.neg.length !== 10) state.neg = make10Rows();
      if (!Array.isArray(state.pos) || state.pos.length !== 10) state.pos = make10Rows();
      if (!Array.isArray(state.answers)) state.answers = Array(LAB11.questions.length).fill('');
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab11') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab11') updateProgress();
  }

  function calcK() {
    const b = parseFloat(state.bMmHg);
    const t = parseFloat(state.tempC);
    if (Number.isNaN(b) || Number.isNaN(t)) return 1;
    return (b / 760) * (293 / (273 + t));
  }

  function updateCalcs() {
    const K = calcK();
    const kEl = document.getElementById('l11_kFactor');
    if (kEl) kEl.textContent = K.toFixed(4);

    ['neg', 'pos'].forEach((pol) => {
      const vals = state[pol].map((r) => parseFloat(r.kv)).filter((n) => !Number.isNaN(n));
      const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
      const el = document.getElementById(`l11_u50_${pol}`);
      if (el) el.textContent = avg !== null ? `${avg.toFixed(1)} × ${K.toFixed(3)} = ${(avg * K).toFixed(2)} kV` : '—';
    });
  }

  function renderTable(pol) {
    const body = document.getElementById(`l11_${pol}Body`);
    if (!body) return;
    body.innerHTML = state[pol].map((r, i) => `
      <tr data-l11-pol="${pol}" data-l11-idx="${i}">
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${r.no}</td>
        <td><input type="text" class="cell-input l11-kv" value="${esc(r.kv)}" placeholder="kV"></td>
        <td>
          <select class="cell-input l11-fn">
            <option value="">—</option>
            <option value="F" ${r.fn === 'F' ? 'selected' : ''}>F (Flashover)</option>
            <option value="N" ${r.fn === 'N' ? 'selected' : ''}>N (No Flash)</option>
          </select>
        </td>
      </tr>
    `).join('');
    body.querySelectorAll('tr').forEach((tr) => {
      const i = Number(tr.dataset.l11Idx);
      tr.querySelector('.l11-kv').addEventListener('input', (e) => { state[pol][i].kv = e.target.value; updateCalcs(); saveState(); });
      tr.querySelector('.l11-fn').addEventListener('change', (e) => { state[pol][i].fn = e.target.value; saveState(); });
    });
  }

  function clearPolarityTable(pol) {
    state[pol] = make10Rows();
    renderTable(pol);
    updateCalcs();
    saveState();
  }

  function recordShot(pol, kv, fn) {
    const idx = state[pol].findIndex((r) => !r.kv && !r.fn);
    if (idx >= 0) {
      state[pol][idx].kv = String(kv);
      state[pol][idx].fn = fn;
      renderTable(pol);
      updateCalcs();
      saveState();
    }
  }

  function renderChecklist() {
    const list = document.getElementById('l11_checklist');
    if (!list) return;
    list.innerHTML = LAB11.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `<li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l11-step="${s.id}">
        <input type="checkbox" id="l11_chk_${s.id}" ${checked ? 'checked' : ''}>
        <label class="check-text" for="l11_chk_${s.id}"><span class="check-step-num">${s.id}</span>${s.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l11Step);
        if (e.target.checked) { if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id); li.classList.add('checked'); }
        else { state.checkedSteps = state.checkedSteps.filter((x) => x !== id); li.classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderQuestions() {
    const wrap = document.getElementById('l11_questionsWrap');
    if (!wrap) return;
    wrap.innerHTML = LAB11.questions.map((q, i) => `
      <div style="margin-bottom:14px;">
        <label style="display:block;font-weight:700;font-size:13.5px;margin-bottom:4px;color:var(--navy-900);">${i + 1}) ${q}</label>
        <textarea class="textarea l11-q" data-qi="${i}" rows="2" placeholder="พิมพ์คำตอบข้อ ${i + 1}...">${esc(state.answers[i])}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l11-q').forEach((ta) => {
      ta.addEventListener('input', (e) => { state.answers[Number(e.target.dataset.qi)] = e.target.value; saveState(); });
    });
  }

  function renderSpecs() {
    const tb = document.getElementById('l11_specsBody');
    if (!tb) return;
    tb.innerHTML = LAB11.refSpecs.map(([k, v]) => `<tr><td>${k}</td><td style="font-family:var(--font-mono);font-weight:700;color:var(--navy-800);text-align:right;">${v}</td></tr>`).join('');
  }

  function updateProgress() {
    let pct = 0;
    if (state.neg.some((r) => r.kv)) pct += 30;
    if (state.pos.some((r) => r.kv)) pct += 30;
    if (state.checkedSteps.length >= 2) pct += 15;
    if ((state.conclusion || '').trim().length > 10) pct += 25;
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function init() {
    loadState();
    renderChecklist();
    renderSpecs();
    renderTable('neg');
    renderTable('pos');
    renderQuestions();
    updateCalcs();

    const bind = (id, key, cb) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = state[key] || '';
      el.addEventListener('input', (e) => { state[key] = e.target.value; if (cb) cb(); saveState(); });
    };
    bind('l11_inputB', 'bMmHg', updateCalcs);
    bind('l11_inputT', 'tempC', updateCalcs);
    bind('l11_inputInsType', 'insType');
    bind('l11_inputConclusion', 'conclusion');

    if (window.HVLab.Lab11Sim) window.HVLab.Lab11Sim.init();
  }

  return { init, recordShot, clearPolarityTable, updateProgress };
})();
