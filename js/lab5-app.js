/**
 * Experiment No. 5 Controller: Electrical Characteristics and Test of Insulators
 * Features:
 *   - 5 Real Insulator Photos (Station Post, Suspension, Pin Post, Line Post, Pin Type)
 *   - Dry / Wet 5-trial Flashover Voltage Table with auto-average & IEC/ANSI kd/kh correction
 *   - Insulator Dimension Recorder (da, d_air, leakage) -> Es = Ub/da & Air Arc Ratio
 *   - Question 5 Chart (Es vs Air Arcing Ratio) + Dry/Wet Comparison Bar Chart
 *   - Official Reference Table (PDF page 15) + unified switcher across Labs 1-5
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab5Charts = (function () {
  let barCanvas = null;
  let esCanvas = null;

  function drawBar(items) {
    if (!barCanvas) return;
    const ctx = barCanvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = barCanvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 680, 320);
    const cssH = Math.max(rect.height || 300, 220);

    barCanvas.width = Math.round(cssW * dpr);
    barCanvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 32, right: 24, bottom: 52, left: 60 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    const vals = [];
    items.forEach((it) => {
      if (it.dryAvg > 0) vals.push(it.dryAvg);
      if (it.wetAvg > 0) vals.push(it.wetAvg);
    });
    const maxY = vals.length > 0 ? Math.max(40, Math.ceil((Math.max(...vals) * 1.18) / 10) * 10) : 100;
    const toY = (v) => pad.top + plotH - (v / maxY) * plotH;

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const stepY = maxY > 100 ? 20 : 10;
    for (let y = 0; y <= maxY; y += stepY) {
      const sy = toY(y);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(String(y), pad.left - 8, sy);
    }

    ctx.strokeStyle = '#0b1e3d';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, pad.top + plotH); ctx.lineTo(pad.left + plotW, pad.top + plotH); ctx.stroke();

    ctx.fillStyle = '#0b1e3d';
    ctx.font = '700 12.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('เปรียบเทียบแรงดันวาบไฟตามผิวเฉลี่ย: สภาวะแห้ง vs เปียก (kV)', pad.left + plotW / 2, 8);

    const groupW = plotW / Math.max(items.length, 1);
    const barW = Math.min(28, groupW * 0.28);
    items.forEach((it, idx) => {
      const cx = pad.left + groupW * idx + groupW / 2;
      if (it.dryAvg > 0) {
        const bx = cx - barW - 3;
        const by = toY(it.dryAvg);
        ctx.fillStyle = '#c89b2f';
        ctx.fillRect(bx, by, barW, pad.top + plotH - by);
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(it.dryAvg.toFixed(1), bx + barW / 2, by - 2);
      }
      if (it.wetAvg > 0) {
        const bx = cx + 3;
        const by = toY(it.wetAvg);
        ctx.fillStyle = '#1c4280';
        ctx.fillRect(bx, by, barW, pad.top + plotH - by);
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(it.wetAvg.toFixed(1), bx + barW / 2, by - 2);
      }
      ctx.fillStyle = '#0b1e3d';
      ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(it.name, cx, pad.top + plotH + 8);
    });
  }

  function drawEsScatter(items) {
    if (!esCanvas) return;
    const ctx = esCanvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = esCanvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 680, 320);
    const cssH = Math.max(rect.height || 300, 220);

    esCanvas.width = Math.round(cssW * dpr);
    esCanvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 32, right: 28, bottom: 50, left: 62 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    const valid = items.filter((it) => Number.isFinite(it.arcRatio) && Number.isFinite(it.esDry) && it.esDry > 0);
    const minX = 0.5, maxX = 1.0;
    let maxY = 0.5;
    if (valid.length > 0) {
      maxY = Math.max(0.4, Math.ceil(Math.max(...valid.map((v) => v.esDry)) * 12) / 10);
    }

    const toX = (x) => pad.left + ((x - minX) / (maxX - minX)) * plotW;
    const toY = (y) => pad.top + plotH - (y / maxY) * plotH;

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = 0.5; x <= 1.001; x += 0.1) {
      const sx = toX(x);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(x.toFixed(1), sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = 0; y <= maxY + 1e-6; y += maxY / 5) {
      const sy = toY(y);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(y.toFixed(2), pad.left - 8, sy);
    }

    ctx.strokeStyle = '#0b1e3d';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, pad.top + plotH); ctx.lineTo(pad.left + plotW, pad.top + plotH); ctx.stroke();

    ctx.fillStyle = '#0b1e3d';
    ctx.font = '600 12px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('อัตราส่วนระยะอาร์กอากาศต่อระยะอาร์กรวม (d_air / d_a)', pad.left + plotW / 2, cssH - 8);

    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Es = Ub / da (kV/mm)', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#0b1e3d';
    ctx.font = '700 12.5px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('ข้อ 5: ความสัมพันธ์ระหว่าง Es กับอัตราส่วนระยะอาร์กอากาศ', pad.left + plotW / 2, 8);

    if (valid.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 13.5px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('กรอกค่าวัดและระยะลูกถ้วยเพื่อแสดงกราฟ Es vs อัตราส่วนระยะอาร์ก', pad.left + plotW / 2, pad.top + plotH / 2);
      return;
    }

    valid.sort((a, b) => a.arcRatio - b.arcRatio);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    valid.forEach((p, i) => {
      const sx = toX(Math.max(minX, Math.min(maxX, p.arcRatio)));
      const sy = toY(p.esDry);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();

    valid.forEach((p) => {
      const sx = toX(Math.max(minX, Math.min(maxX, p.arcRatio)));
      const sy = toY(p.esDry);
      ctx.beginPath(); ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = '#15803d'; ctx.stroke();

      ctx.fillStyle = '#0b1e3d';
      ctx.font = '600 10px "IBM Plex Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(p.name, sx, sy - 7);
    });
  }

  function init(barId, esId) {
    barCanvas = document.getElementById(barId);
    esCanvas = document.getElementById(esId);
  }

  return { init, drawBar, drawEsScatter };
})();

window.HVLab.Lab5App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab5_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB5 = window.HVLab.LAB5;
  const LAB2 = window.HVLab.LAB2;

  function makeEmptyTrials() {
    const out = {};
    LAB5.insulators.forEach((ins) => {
      out[ins.key] = { dry: Array(5).fill(''), wet: Array(5).fill('') };
    });
    return out;
  }

  function makeDefaultDims() {
    const out = {};
    LAB5.insulators.forEach((ins) => {
      out[ins.key] = { da: String(ins.defaultDa), dAir: String(ins.defaultDAir), leak: String(ins.defaultLeak) };
    });
    return out;
  }

  function createDefaultState() {
    return {
      meta: {
        section: '',
        subGroup: '',
        labDate: new Date().toISOString().slice(0, 10),
        instructor: LAB5.author,
        members: [{ name: '', studentId: '' }],
      },
      env: Object.assign({}, LAB5.demoEnv),
      checkedSteps: [],
      dims: makeDefaultDims(),
      trials: makeEmptyTrials(),
      conclusion: '',
      answers: { q1: '', q2: '', q3: '', q4: '' },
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
      if (!state.env) state.env = Object.assign({}, LAB5.demoEnv);
      if (!state.dims) state.dims = makeDefaultDims();
      if (!state.trials) state.trials = makeEmptyTrials();
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
      if (!state.answers) state.answers = createDefaultState().answers;
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab5') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab5') updateProgress();
  }

  function computeEnv() {
    const t = parseFloat(state.env.tempC);
    const p = parseFloat(state.env.pressureMmHg);
    const rh = parseFloat(state.env.rhPct);
    const delta = state.env.stdMode === 'ansi' ? LAB2.calcDeltaANSI(p, t) : LAB2.calcDeltaIEC(p, t);
    const kd = delta !== null ? LAB2.lookupKdIEC60052(delta) : null;
    const h = LAB2.calcAbsoluteHumidity(t, rh);
    const h0 = state.env.stdMode === 'ansi' ? 15 : 11;
    const kh = (h !== null && delta > 0) ? 1 + 0.010 * (h / delta - h0) : null;
    return { t, p, rh, delta, kd, h, kh, h0 };
  }

  function renderRefTable() {
    const tbody = document.getElementById('l5_refTableBody');
    if (!tbody) return;
    const rows = [
      ['Rated Voltage (kV)', 'ratedKv'],
      ['Dry Flashover Voltage (kV)', 'refDryKv'],
      ['Wet Flashover Voltage (kV)', 'refWetKv'],
      ['Pos. Impulse Flashover (kV)', 'posImpKv'],
      ['Neg. Impulse Flashover (kV)', 'negImpKv'],
    ];
    tbody.innerHTML = rows.map(([label, key]) => `
      <tr>
        <th style="background:var(--navy-900);color:#fff">${label}</th>
        ${LAB5.insulators.map((ins) => `<td style="text-align:center;font-family:var(--font-mono);font-weight:600">${ins[key] !== null ? ins[key] : '—'}</td>`).join('')}
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l5_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB5.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `
        <li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l5-step="${s.id}">
          <input type="checkbox" id="l5_stepChk_${s.id}" ${checked ? 'checked' : ''}>
          <label class="check-text" for="l5_stepChk_${s.id}"><span class="check-step-num">${s.id}</span>${s.text}</label>
        </li>
      `;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l5Step);
        if (e.target.checked) {
          if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id);
          li.classList.add('checked');
        } else {
          state.checkedSteps = state.checkedSteps.filter((x) => x !== id);
          li.classList.remove('checked');
        }
        saveState();
      });
    });
  }

  function renderStudentInfo() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('l5_inputSection', state.meta.section);
    setVal('l5_inputSubGroup', state.meta.subGroup);
    setVal('l5_inputLabDate', state.meta.labDate);
    setVal('l5_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l5_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l5-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l5-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l5-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');
    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l5Midx);
      row.querySelector('.l5-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l5-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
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

  function renderMainTable() {
    const thead = document.getElementById('l5_mainTableHead');
    const tbody = document.getElementById('l5_mainTableBody');
    const dimsBody = document.getElementById('l5_dimsTableBody');
    if (!thead || !tbody) return;

    thead.innerHTML = `
      <tr>
        <th rowspan="2" style="width:68px">ครั้งที่</th>
        ${LAB5.insulators.map((ins) => `
          <th colspan="2" style="background:#fff;color:#0b1e3d;border:1px solid #cbd5e1;padding:6px">
            <img src="${ins.img}" alt="${ins.name}" style="height:68px;max-width:95px;object-fit:contain;display:block;margin:0 auto 4px;">
            <strong style="font-size:12px">${ins.name}</strong>
          </th>
        `).join('')}
      </tr>
      <tr>
        ${LAB5.insulators.map(() => `<th style="background:#b45309;font-size:11.5px;padding:5px">แห้ง</th><th style="background:#1c4280;font-size:11.5px;padding:5px">เปียก</th>`).join('')}
      </tr>
    `;

    let bodyHtml = '';
    for (let t = 0; t < 5; t++) {
      bodyHtml += `<tr>
        <td style="font-family:var(--font-mono);font-weight:700">${t + 1}</td>
        ${LAB5.insulators.map((ins) => `
          <td style="padding:3px"><input type="number" step="any" min="0" class="cell-input l5-t-inp" style="min-width:54px;padding:5px 3px;font-size:12px" data-ins="${ins.key}" data-cond="dry" data-ti="${t}" value="${escapeAttr(state.trials[ins.key].dry[t])}" placeholder="-"></td>
          <td style="padding:3px"><input type="number" step="any" min="0" class="cell-input l5-t-inp" style="min-width:54px;padding:5px 3px;font-size:12px" data-ins="${ins.key}" data-cond="wet" data-ti="${t}" value="${escapeAttr(state.trials[ins.key].wet[t])}" placeholder="-"></td>
        `).join('')}
      </tr>`;
    }
    bodyHtml += `<tr style="background:var(--gold-100);font-weight:700">
      <td style="font-size:12px">เฉลี่ย</td>
      ${LAB5.insulators.map((ins) => `<td class="l5-avg" data-ins="${ins.key}" data-cond="dry" style="font-family:var(--font-mono)">—</td><td class="l5-avg" data-ins="${ins.key}" data-cond="wet" style="font-family:var(--font-mono)">—</td>`).join('')}
    </tr>
    <tr style="background:var(--navy-50);font-weight:700">
      <td style="font-size:11px">U<sub>bn</sub> (kV)</td>
      ${LAB5.insulators.map((ins) => `<td class="l5-ubn" data-ins="${ins.key}" data-cond="dry" style="font-family:var(--font-mono);color:var(--navy-900)">—</td><td class="l5-ubn" data-ins="${ins.key}" data-cond="wet" style="font-family:var(--font-mono);color:var(--navy-900)">—</td>`).join('')}
    </tr>`;
    tbody.innerHTML = bodyHtml;

    tbody.querySelectorAll('.l5-t-inp').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const { ins, cond, ti } = e.target.dataset;
        state.trials[ins][cond][Number(ti)] = e.target.value;
        recalculateAll();
        saveState();
      });
    });

    if (dimsBody) {
      dimsBody.innerHTML = LAB5.insulators.map((ins) => `
        <tr data-ins="${ins.key}">
          <td style="font-weight:700;text-align:left">${ins.name}</td>
          <td><input type="number" step="any" min="1" class="cell-input l5-d-inp" data-field="leak" value="${escapeAttr(state.dims[ins.key].leak)}"></td>
          <td><input type="number" step="any" min="1" class="cell-input l5-d-inp" data-field="da" value="${escapeAttr(state.dims[ins.key].da)}"></td>
          <td><input type="number" step="any" min="1" class="cell-input l5-d-inp" data-field="dAir" value="${escapeAttr(state.dims[ins.key].dAir)}"></td>
          <td class="cell-calc l5-arc-ratio">—</td>
          <td class="cell-calc l5-es-val">—</td>
        </tr>
      `).join('');
      dimsBody.querySelectorAll('.l5-d-inp').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          const insKey = e.target.closest('tr').dataset.ins;
          state.dims[insKey][e.target.dataset.field] = e.target.value;
          recalculateAll();
          saveState();
        });
      });
    }
  }

  function renderQuestions() {
    const wrap = document.getElementById('l5_questionsContainer');
    if (!wrap) return;
    wrap.innerHTML = LAB5.questions.map((q) => `
      <div class="question-item">
        <p class="question-prompt"><span class="q-badge">ข้อ ${q.no}</span><span>${q.prompt}</span></p>
        <textarea class="textarea l5-q-ans" data-qid="${q.id}" rows="3" placeholder="${q.placeholder}">${escapeHtml(state.answers[q.id] || '')}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l5-q-ans').forEach((ta) => {
      ta.addEventListener('input', (e) => {
        state.answers[e.target.dataset.qid] = e.target.value;
        saveState();
      });
    });
  }

  function recalculateAll() {
    const env = computeEnv();
    const setEl = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setEl('l5_kpiDelta', env.delta !== null ? env.delta.toFixed(4) : '—');
    setEl('l5_kpiKd', env.kd !== null ? env.kd.toFixed(4) : '—');
    setEl('l5_kpiAbsH', env.h !== null ? `${env.h.toFixed(2)} g/m³` : '—');
    setEl('l5_kpiKh', env.kh !== null ? env.kh.toFixed(4) : '—');

    const chartItems = [];
    LAB5.insulators.forEach((ins) => {
      const calcAvg = (arr) => {
        const nums = arr.map((v) => parseFloat(v)).filter((n) => Number.isFinite(n) && n > 0);
        return nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : null;
      };
      const dryAvg = calcAvg(state.trials[ins.key].dry);
      const wetAvg = calcAvg(state.trials[ins.key].wet);

      // Dry: Ubn = Ub * (kh / kd); Wet: Ubn = Ub / kd
      const dryUbn = (dryAvg !== null && env.kd && env.kh) ? dryAvg * (env.kh / env.kd) : null;
      const wetUbn = (wetAvg !== null && env.kd) ? wetAvg / env.kd : null;

      const setCell = (sel, txt) => { const el = document.querySelector(sel); if (el) el.textContent = txt; };
      setCell(`.l5-avg[data-ins="${ins.key}"][data-cond="dry"]`, dryAvg !== null ? dryAvg.toFixed(2) : '—');
      setCell(`.l5-avg[data-ins="${ins.key}"][data-cond="wet"]`, wetAvg !== null ? wetAvg.toFixed(2) : '—');
      setCell(`.l5-ubn[data-ins="${ins.key}"][data-cond="dry"]`, dryUbn !== null ? dryUbn.toFixed(2) : '—');
      setCell(`.l5-ubn[data-ins="${ins.key}"][data-cond="wet"]`, wetUbn !== null ? wetUbn.toFixed(2) : '—');

      const dRow = document.querySelector(`#l5_dimsTableBody tr[data-ins="${ins.key}"]`);
      const da = parseFloat(state.dims[ins.key].da);
      const dAir = parseFloat(state.dims[ins.key].dAir);
      const arcRatio = (Number.isFinite(da) && da > 0 && Number.isFinite(dAir)) ? dAir / da : null;
      const esDry = (dryAvg !== null && Number.isFinite(da) && da > 0) ? dryAvg / da : null;
      if (dRow) {
        dRow.querySelector('.l5-arc-ratio').textContent = arcRatio !== null ? arcRatio.toFixed(3) : '—';
        dRow.querySelector('.l5-es-val').textContent = esDry !== null ? `${esDry.toFixed(3)} kV/mm` : '—';
      }

      chartItems.push({ name: ins.name, dryAvg: dryAvg || 0, wetAvg: wetAvg || 0, arcRatio, esDry });
    });

    window.HVLab.Lab5Charts.drawBar(chartItems);
    window.HVLab.Lab5Charts.drawEsScatter(chartItems);
  }

  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const filledIns = LAB5.insulators.filter((ins) =>
      state.trials[ins.key].dry.some((v) => parseFloat(v) > 0) ||
      state.trials[ins.key].wet.some((v) => parseFloat(v) > 0)
    ).length;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;
    const answeredQ = LAB5.questions.filter((q) => (state.answers[q.id] || '').trim().length >= 5).length;

    const scorePct = Math.round(
      (hasStudent ? 12 : 0) +
      (state.meta.section.trim() ? 3 : 0) +
      Math.min(state.checkedSteps.length / LAB5.steps.length, 1) * 15 +
      (filledIns / 5) * 35 +
      (hasConclusion ? 15 : Math.min((state.conclusion || '').trim().length / 20, 1) * 15) +
      (answeredQ / 4) * 20
    );
    return { hasMeta, filledIns, hasConclusion, answeredQ, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    const fill = document.getElementById('progressBarFill');
    const pct = document.getElementById('progressPct');
    const label = document.getElementById('progressLabelText');
    if (fill) fill.style.width = `${c.scorePct}%`;
    if (pct) pct.textContent = `${c.scorePct}%`;
    if (label) label.textContent = 'ความคืบหน้าใบงานที่ 5';

    const setDot = (id, done) => { const el = document.getElementById(id); if (el) { el.classList.toggle('done', done); if (done) el.textContent = '✓'; } };
    setDot('l5_dot_student', c.hasMeta);
    setDot('l5_dot_procedure', state.checkedSteps.length >= 2);
    setDot('l5_dot_table', c.filledIns >= 3);
    setDot('l5_dot_conclusion', c.hasConclusion);
    setDot('l5_dot_questions', c.answeredQ === 4);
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
    state.env = Object.assign({}, LAB5.demoEnv);
    state.checkedSteps = LAB5.steps.map((s) => s.id);
    LAB5.insulators.forEach((ins) => {
      state.trials[ins.key] = {
        dry: LAB5.demoTrials[ins.key].dry.slice(),
        wet: LAB5.demoTrials[ins.key].wet.slice(),
      };
    });
    state.conclusion =
      'จากการทดสอบลูกถ้วยฉนวนทั้ง 5 ชนิด (Station Post, Suspension, Pin Post, Line Post และ Pin Type) พบว่าแรงดันวาบไฟตามผิวในสภาวะเปียกต่ำกว่าสภาวะแห้งอย่างชัดเจน เนื่องจากฟิล์มน้ำและความเปรอเปื้อนบนผิวลูกถ้วยช่วยลดระยะอาร์กที่เป็นฉนวน ลูกถ้วย Line Post และ Pin Type ที่มีระยะรั่วและระยะอาร์กยาวกว่าจึงทนแรงดันวาบไฟตามผิวได้สูงกว่าลูกถ้วย Station Post และ Suspension';
    state.answers = {
      q1: 'ที่ T=29°C, P=734 mmHg, RH=64% คำนวณได้ δ ≈ 0.938, kd ≈ 0.938, h ≈ 18.31 g/m³, kh ≈ 1.085 นำไปคำนวณค่ามาตรฐานแห้ง Ubn = Ub × (kh/kd) และเปียก Ubn = Ub / kd ของลูกถ้วยทั้ง 5 ชนิด',
      q2: 'ค่าแรงดันวาบไฟตามผิวเฉลี่ยสอดคล้องกับแนวโน้มพิกัดมาตรฐาน ANSI/มอก. โดยลูกถ้วยระดับ 24 kV (Pin Post, Line Post, Pin Type) ให้ค่าสูงกว่าลูกถ้วย 7.5–11 kV (Station Post, Suspension)',
      q3: 'อัตราส่วนระยะอาร์กอากาศต่อระยะอาร์กรวม (d_air / d_a) มีค่าอยู่ในช่วงประมาณ 0.73 – 0.79 ขึ้นอยู่กับรูปทรงครีบและปีกลูกถ้วย',
      q4: 'แรงดันวาบไฟตามผิวจำเพาะ Es = Ub / da มีค่าประมาณ 0.28 – 0.39 kV/mm โดยลดลงเล็กน้อยเมื่อลูกถ้วยมีความสูงมากขึ้นจากความไม่สม่ำเสมอของสนามไฟฟ้า',
    };
    renderStudentInfo();
    renderChecklist();
    renderMainTable();
    renderQuestions();
    document.getElementById('l5_envTemp').value = state.env.tempC;
    document.getElementById('l5_envPressure').value = state.env.pressureMmHg;
    document.getElementById('l5_envRh').value = state.env.rhPct;
    document.getElementById('l5_stdMode').value = state.env.stdMode;
    document.getElementById('l5_inputConclusion').value = state.conclusion;
    recalculateAll();
    saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 5 (ลูกถ้วยฉนวนทั้ง 5 ชนิด) แล้ว');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 5 ใช่หรือไม่?')) return;
    state = createDefaultState();
    localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo(); renderChecklist(); renderMainTable(); renderQuestions();
    document.getElementById('l5_inputConclusion').value = '';
    recalculateAll(); updateProgress();
    window.HVLab.App.showToast('ล้างข้อมูลใบงานที่ 5 เรียบร้อยแล้ว');
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ENGEE121-Lab5-${((state.meta.members[0] && state.meta.members[0].studentId) || 'draft').replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    window.HVLab.App.showToast('ส่งออกไฟล์บันทึกงานใบงานที่ 5 (.json) แล้ว');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.trials) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 5');
        state = Object.assign(createDefaultState(), parsed);
        renderStudentInfo(); renderChecklist(); renderMainTable(); renderQuestions();
        document.getElementById('l5_inputConclusion').value = state.conclusion || '';
        recalculateAll(); saveState();
        window.HVLab.App.showToast('นำเข้าข้อมูลใบงานที่ 5 สำเร็จ!');
      } catch (err) {
        alert('ไม่สามารถอ่านไฟล์ JSON ได้: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 5 ออนไลน์';
    const row = (ok, label) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px"><span>${label}</span><strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong></div>`;
    document.getElementById('submitChecklistSummary').innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(state.checkedSteps.length >= 2, `2. เช็คลิสต์การทดลอง (${state.checkedSteps.length}/${LAB5.steps.length})`) +
      row(c.filledIns >= 3, `3. ตารางบันทึกผลลูกถ้วยฉนวน (${c.filledIns}/5 ชนิด)`) +
      row(c.hasConclusion, '4. สรุปและวิเคราะห์ผลการทดลอง') +
      row(c.answeredQ === 4, `5. คำถามท้ายการทดลอง (${c.answeredQ}/4 ข้อ + กราฟข้อ 5)`);
    const receiptBox = document.getElementById('submitReceiptBox');
    if (state.submittedAt && state.receiptCode) {
      receiptBox.style.display = 'block';
      receiptBox.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 5 เข้าระบบแล้ว</strong><br>รหัสอ้างอิง: <code>${state.receiptCode}</code>`;
    } else receiptBox.style.display = 'none';
    document.getElementById('submitModal').classList.add('open');
  }

  function confirmSubmit() {
    const code = 'HV5-' + Date.now().toString(36).toUpperCase().slice(-6);
    state.submittedAt = new Date().toISOString();
    state.receiptCode = code;
    saveState(); openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 5 เรียบร้อย! รหัสอ้างอิง ${code}`);
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    ['lab1', 'lab2', 'lab3', 'lab4', 'lab5'].forEach((id) => {
      const view = document.getElementById(`${id}View`);
      const toc = document.getElementById(`toc${id.charAt(0).toUpperCase() + id.slice(1)}`);
      if (view) view.style.display = id === labId ? 'flex' : 'none';
      if (toc) toc.style.display = id === labId ? 'flex' : 'none';
    });
    const titles = { lab1: 'สารบัญใบงานที่ 1', lab2: 'สารบัญใบงานที่ 2', lab3: 'สารบัญใบงานที่ 3', lab4: 'สารบัญใบงานที่ 4', lab5: 'สารบัญใบงานที่ 5' };
    document.getElementById('tocGroupTitle').textContent = titles[labId] || 'สารบัญ';
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => li.classList.toggle('current', li.dataset.labId === labId));
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.switchLab === labId));
    const pageTitles = {
      lab1: 'ENGEE 121 | ใบงานที่ 1 — การสร้างและวัดแรงดันสูงกระแสสลับ',
      lab2: 'ENGEE 121 | ใบงานที่ 2 — แกปทรงกลม (Sphere Gap, IEC 60052)',
      lab3: 'ENGEE 121 | ใบงานที่ 3 — ลักษณะสนามไฟฟ้าต่อแรงดันเบรกดาวน์',
      lab4: 'ENGEE 121 | ใบงานที่ 4 — การฉนวน (Insulation Screen)',
      lab5: 'ENGEE 121 | ใบงานที่ 5 — คุณสมบัติและการทดสอบลูกถ้วยฉนวน',
    };
    document.title = pageTitles[labId] || 'ENGEE 121';
    if (window.HVLab.Audio && labId !== 'lab4' && labId !== 'lab5') {
      window.HVLab.Audio.silence();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (labId === 'lab1' && window.HVLab.App) { document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 1'; window.HVLab.App.redrawChart(); window.HVLab.App.refreshProgress(); }
    else if (labId === 'lab2' && window.HVLab.Lab2App) { window.HVLab.Lab2App.recalculateAll(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 2'; }
    else if (labId === 'lab3' && window.HVLab.Lab3App) { window.HVLab.Lab3App.recalculateAll(); if (window.HVLab.Lab3FemSim) window.HVLab.Lab3FemSim.render(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 3'; }
    else if (labId === 'lab4' && window.HVLab.Lab4App) { window.HVLab.Lab4App.drawChart(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 4'; }
    else if (labId === 'lab5') { recalculateAll(); updateProgress(); }
  }

  function escapeAttr(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function escapeHtml(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function init() {
    loadState();
    renderRefTable();
    renderStudentInfo();
    renderChecklist();
    renderMainTable();
    renderQuestions();
    document.getElementById('l5_envTemp').value = state.env.tempC;
    document.getElementById('l5_envPressure').value = state.env.pressureMmHg;
    document.getElementById('l5_envRh').value = state.env.rhPct;
    document.getElementById('l5_stdMode').value = state.env.stdMode;
    document.getElementById('l5_inputConclusion').value = state.conclusion || '';
    window.HVLab.Lab5Charts.init('l5_barCanvas', 'l5_esCanvas');
    recalculateAll();

    if (window.HVLab.Lab5Sim) {
      window.HVLab.Lab5Sim.init((insKey, cond, valStr) => {
        const arr = state.trials[insKey][cond];
        let slot = arr.findIndex((v) => !String(v).trim());
        if (slot === -1) slot = 0; // overwrite slot 1 if all 5 full
        arr[slot] = valStr;
        renderMainTable();
        recalculateAll();
        saveState();
        const condTh = cond === 'dry' ? 'แห้ง' : 'เปียก';
        window.HVLab.App.showToast(`บันทึก ${valStr} kV ลง ${insKey} (${condTh}) ครั้งที่ ${slot + 1} แล้ว`);
      });
    }

    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '5 / 10';

    // Unified switcher across Labs 1–5
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', () => { switchToLab(clone.dataset.switchLab); document.getElementById('appSidebar').classList.remove('open'); });
    });
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      const id = li.dataset.labId;
      if (['lab1', 'lab2', 'lab3', 'lab4', 'lab5'].includes(id)) {
        const clone = li.cloneNode(true);
        li.parentNode.replaceChild(clone, li);
        clone.style.cursor = 'pointer';
        clone.addEventListener('click', () => { switchToLab(id); document.getElementById('appSidebar').classList.remove('open'); });
      }
    });

    const bindMeta = (id, key) => { const el = document.getElementById(id); if (el) el.addEventListener('input', (e) => { state.meta[key] = e.target.value; saveState(); }); };
    bindMeta('l5_inputSection', 'section');
    bindMeta('l5_inputSubGroup', 'subGroup');
    bindMeta('l5_inputLabDate', 'labDate');
    bindMeta('l5_inputInstructor', 'instructor');
    document.getElementById('l5_btnAddMember').addEventListener('click', () => { if (state.meta.members.length >= 6) return; state.meta.members.push({ name: '', studentId: '' }); renderMembers(); saveState(); });
    document.getElementById('l5_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l5_btnResetData').addEventListener('click', resetAllData);

    ['l5_envTemp', 'l5_envPressure', 'l5_envRh'].forEach((id) => {
      const key = id === 'l5_envTemp' ? 'tempC' : id === 'l5_envPressure' ? 'pressureMmHg' : 'rhPct';
      document.getElementById(id).addEventListener('input', (e) => { state.env[key] = e.target.value; recalculateAll(); saveState(); });
    });
    document.getElementById('l5_stdMode').addEventListener('change', (e) => { state.env.stdMode = e.target.value; recalculateAll(); saveState(); });
    document.getElementById('l5_btnCheckAllSteps').addEventListener('click', () => { state.checkedSteps = state.checkedSteps.length === LAB5.steps.length ? [] : LAB5.steps.map((s) => s.id); renderChecklist(); saveState(); });
    document.getElementById('l5_inputConclusion').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); });
    document.querySelectorAll('#tocLab5 a').forEach((a) => a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open')));
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 30));

  return { switchToLab, loadDemoData, exportJSON, importJSON, openSubmitModal, confirmSubmit, recalculateAll, getEnv: computeEnv };
})();
