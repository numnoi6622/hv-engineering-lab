/**
 * Experiment No. 2 Controller: Generation and Measurement of AC Voltage - Sphere Gap (MF 15)
 * Implements IEC 60052 (kd + Breakdown Voltage Table 2) and IEC 60060-1 / Publ. 60 (Absolute Humidity + kh).
 * Also provides clean switching between Lab 1 and Lab 2 inside the single-page shell.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab2App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab2_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB2 = window.HVLab.LAB2;

  function createDefaultRows() {
    return [1.0, 2.0, 3.0, 4.0, 5.0, 6.0].map((dCm) => ({
      dCm,
      trials: Array(10).fill(''),
    }));
  }

  function createDefaultState() {
    const today = new Date().toISOString().slice(0, 10);
    return {
      meta: {
        section: '',
        subGroup: '',
        labDate: today,
        testTime: '10:00',
        instructor: LAB2.author,
        members: [{ name: '', studentId: '' }],
      },
      env: {
        tempC: '29.5',
        pressureMmHg: '732',
        rhPct: '62',
        khMode: 'iec60_ac', // 'iec60_ac' | 'iec60_dc' | 'unity'
      },
      checkedSteps: [],
      rows: createDefaultRows(),
      conclusion: '',
      answers: { q1: '', q2: '', q3: '' },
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
      if (!state.env) state.env = createDefaultState().env;
      if (!state.meta || !Array.isArray(state.meta.members) || state.meta.members.length === 0) {
        state.meta = createDefaultState().meta;
      }
      // Migrate legacy fixed trials map -> dynamic rows array
      if (!Array.isArray(state.rows) || state.rows.length === 0) {
        if (parsed.trials && typeof parsed.trials === 'object') {
          state.rows = LAB2.gapDistancesMm.map((mm) => ({
            dCm: mm / 10,
            trials: Array.isArray(parsed.trials[mm]) ? parsed.trials[mm].slice(0, 10) : Array(10).fill(''),
          }));
        } else {
          state.rows = createDefaultRows();
        }
      }
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
      if (!state.answers) state.answers = createDefaultState().answers;
    } catch (e) {
      console.warn('Could not load Lab 2 state:', e);
    }
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not save Lab 2 state:', e);
    }
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab2') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab2') {
      updateProgress();
    }
  }

  function computeEnv() {
    const t = parseFloat(state.env.tempC);
    const p = parseFloat(state.env.pressureMmHg);
    const rh = parseFloat(state.env.rhPct);
    const delta = LAB2.calcDeltaIEC(p, t);
    const deltaAnsi = LAB2.calcDeltaANSI(p, t);
    const kd = delta !== null ? LAB2.lookupKdIEC60052(delta) : null;
    const h = LAB2.calcAbsoluteHumidity(t, rh);
    const kh = LAB2.calcKh(h, delta, state.env.khMode);
    const pKpa = Number.isFinite(p) ? p * 0.133322 : null;
    return { t, p, pKpa, rh, delta, deltaAnsi, kd, h, kh };
  }

  // ---- Static / Reference Tables ----
  function renderReferenceTables() {
    // 1. Equipment Table
    const eqBody = document.getElementById('l2_equipmentTableBody');
    if (eqBody) {
      eqBody.innerHTML = LAB2.equipment.map((eq) => `
        <tr>
          <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
          <td>${eq.name}</td>
          <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
          <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
        </tr>
      `).join('');
    }

    // 2. Photos
    const gallery = document.getElementById('l2_photoGallery');
    if (gallery) {
      gallery.innerHTML = LAB2.photos.map((p, i) => `
        <figure class="photo-card" data-l2-photo="${i}">
          <img src="${p.src}" alt="${p.fig} ${p.title}" loading="lazy">
          <figcaption>
            <strong>${p.fig}: ${p.title}</strong>
            ${p.desc}
          </figcaption>
        </figure>
      `).join('');
      gallery.querySelectorAll('.photo-card').forEach((card) => {
        card.addEventListener('click', () => {
          const p = LAB2.photos[Number(card.dataset.l2Photo)];
          const modal = document.getElementById('lightboxModal');
          document.getElementById('lightboxImg').src = p.src;
          document.getElementById('lightboxTitle').textContent = `${p.fig}: ${p.title}`;
          document.getElementById('lightboxDesc').textContent = p.desc;
          modal.classList.add('open');
        });
      });
    }

    // 3. IEC 60052 Breakdown Voltage Reference Table (Table 2)
    const iecBody = document.getElementById('l2_iec60052TableBody');
    if (iecBody) {
      const fmtCell = (val, dCm, diamCm) => {
        if (val === null) return '<span style="color:#94a3b8">—</span>';
        const overHalf = dCm > diamCm / 2;
        return overHalf ? `<span style="color:#64748b">(${val.toFixed(1)})</span>` : `<strong>${val.toFixed(1)}</strong>`;
      };
      iecBody.innerHTML = LAB2.iec60052Table2.map((r) => {
        const isLabGap = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0].includes(r.dCm);
        return `
          <tr ${isLabGap ? 'style="background:#fbf3db;"' : ''}>
            <td style="text-align:center;font-family:var(--font-mono);font-weight:700">${r.dCm.toFixed(1)}</td>
            <td style="text-align:center;font-family:var(--font-mono);color:#475569">${(r.dCm * 10).toFixed(0)}</td>
            <td style="text-align:center;font-family:var(--font-mono)">${fmtCell(r.d10, r.dCm, 10)}</td>
            <td style="text-align:center;font-family:var(--font-mono)">${fmtCell(r.d12_5, r.dCm, 12.5)}</td>
            <td style="text-align:center;font-family:var(--font-mono);background:${isLabGap ? 'rgba(200,155,47,0.22)' : 'rgba(232,239,250,0.45)'}">${fmtCell(r.d15, r.dCm, 15)}</td>
            <td style="text-align:center;font-family:var(--font-mono)">${fmtCell(r.d25, r.dCm, 25)}</td>
          </tr>
        `;
      }).join('');
    }

    // 4. IEC 60052 kd Table
    const kdBody = document.getElementById('l2_kdTableBody');
    if (kdBody) {
      kdBody.innerHTML = `
        <tr>
          <th style="background:var(--navy-900);color:#fff">ความหนาแน่นสัมพัทธ์ (&delta;)</th>
          ${LAB2.iec60052KdTable.map((x) => `<td style="text-align:center;font-family:var(--font-mono);font-weight:600">${x.delta.toFixed(2)}</td>`).join('')}
        </tr>
        <tr>
          <th style="background:var(--navy-800);color:#dfb751">ตัวประกอบแก้ไข (k<sub>d</sub>)</th>
          ${LAB2.iec60052KdTable.map((x) => `<td style="text-align:center;font-family:var(--font-mono);font-weight:700;color:var(--navy-900)">${x.kd.toFixed(2)}</td>`).join('')}
        </tr>
      `;
    }
  }

  function renderChecklist() {
    const list = document.getElementById('l2_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB2.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `
        <li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l2-step="${s.id}">
          <input type="checkbox" id="l2_stepChk_${s.id}" ${checked ? 'checked' : ''}>
          <label class="check-text" for="l2_stepChk_${s.id}">
            <span class="check-step-num">${s.id}</span>${s.text}
            ${s.warning ? `<span class="check-warning">⚠ ${s.warning}</span>` : ''}
          </label>
        </li>
      `;
    }).join('');

    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l2Step);
        if (e.target.checked) {
          if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id);
          li.classList.add('checked');
        } else {
          state.checkedSteps = state.checkedSteps.filter((x) => x !== id);
          li.classList.remove('checked');
        }
        updateChecklistCounter();
        saveState();
      });
    });
    updateChecklistCounter();
  }

  function updateChecklistCounter() {
    const el = document.getElementById('l2_checklistCounter');
    if (el) el.textContent = `ดำเนินการแล้ว ${state.checkedSteps.length} / ${LAB2.steps.length} ขั้นตอน`;
  }

  // ---- Student Meta ----
  function renderStudentInfo() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('l2_inputSection', state.meta.section);
    setVal('l2_inputSubGroup', state.meta.subGroup);
    setVal('l2_inputLabDate', state.meta.labDate);
    setVal('l2_inputTestTime', state.meta.testTime);
    setVal('l2_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l2_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l2-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l2-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l2-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');

    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l2Midx);
      row.querySelector('.l2-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l2-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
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
      if (!raw) {
        window.HVLab.App.showToast('ยังไม่มีข้อมูลนักศึกษาในใบงานที่ 1');
        return;
      }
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
    } catch (e) {
      console.warn(e);
    }
  }

  // ---- Environment Inputs & Live Atmospheric KPIs ----
  function renderEnvInputs() {
    document.getElementById('l2_envTemp').value = state.env.tempC;
    document.getElementById('l2_envPressure').value = state.env.pressureMmHg;
    document.getElementById('l2_envRh').value = state.env.rhPct;
    document.getElementById('l2_khMode').value = state.env.khMode;
    recalculateAll();
  }

  // ---- Table 6.1 (Dynamic rows with Dropdown Gap Selection up to 6.0 cm + 10 Trials) ----
  function buildGapOptionsHtml(selectedCm) {
    return LAB2.iec60052Table2
      .filter((r) => r.d15 !== null && r.dCm <= 6.0)
      .map((r) => {
        const isSel = Math.abs(r.dCm - Number(selectedCm)) < 1e-6;
        return `<option value="${r.dCm.toFixed(1)}" ${isSel ? 'selected' : ''}>${r.dCm.toFixed(1)} cm (${Math.round(r.dCm * 10)} mm)</option>`;
      })
      .join('');
  }

  function renderTrialsTable() {
    const tbody = document.getElementById('l2_trialsTableBody');
    if (!tbody) return;
    tbody.innerHTML = state.rows.map((row, rIdx) => {
      const ubn = LAB2.getUbnForGap(row.dCm, 'd15');
      const arr = Array.isArray(row.trials) ? row.trials : Array(10).fill('');
      return `
        <tr data-ridx="${rIdx}">
          <td style="padding:4px;min-width:138px;">
            <select class="select l2-gap-select" data-ridx="${rIdx}" style="padding:5px 6px;font-family:var(--font-mono);font-size:12px;font-weight:700;">
              ${buildGapOptionsHtml(row.dCm)}
            </select>
          </td>
          <td class="l2-ubn-cell" data-ridx="${rIdx}" style="font-family:var(--font-mono);font-weight:600;background:var(--gold-100);color:var(--navy-950)">${ubn !== null ? ubn.toFixed(1) : '—'}</td>
          ${arr.map((v, i) => `
            <td style="padding:3px">
              <input type="number" step="any" min="0" class="cell-input l2-trial-input" style="min-width:50px;padding:5px 3px;font-size:12px" data-ridx="${rIdx}" data-ti="${i}" value="${escapeAttr(v)}" placeholder="-">
            </td>
          `).join('')}
          <td class="cell-calc l2-trial-avg" data-ridx="${rIdx}">—</td>
          <td class="no-print" style="width:34px;padding:2px">
            <button type="button" class="row-del-btn l2-del-row" data-ridx="${rIdx}" title="ลบแถว" ${state.rows.length <= 1 ? 'disabled style="opacity:0.25"' : ''}>✕</button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.l2-gap-select').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const rIdx = Number(e.target.dataset.ridx);
        state.rows[rIdx].dCm = parseFloat(e.target.value);
        const ubn = LAB2.getUbnForGap(state.rows[rIdx].dCm, 'd15');
        const cell = tbody.querySelector(`.l2-ubn-cell[data-ridx="${rIdx}"]`);
        if (cell) cell.textContent = ubn !== null ? ubn.toFixed(1) : '—';
        recalculateAll();
        saveState();
      });
    });

    tbody.querySelectorAll('.l2-trial-input').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const rIdx = Number(e.target.dataset.ridx);
        const ti = Number(e.target.dataset.ti);
        if (!Array.isArray(state.rows[rIdx].trials)) state.rows[rIdx].trials = Array(10).fill('');
        state.rows[rIdx].trials[ti] = e.target.value;
        recalculateAll();
        saveState();
      });
    });

    tbody.querySelectorAll('.l2-del-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rIdx = Number(btn.dataset.ridx);
        if (state.rows.length > 1) {
          state.rows.splice(rIdx, 1);
          renderTrialsTable();
          recalculateAll();
          saveState();
        }
      });
    });
  }

  // ---- Recalculate Env + Table 6.1 Averages + Table 6.2 Official Sheet + Both Charts ----
  function recalculateAll() {
    const env = computeEnv();

    // Update Atmospheric KPI Strip
    const setKpi = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    setKpi('l2_kpiDelta', env.delta !== null ? env.delta.toFixed(4) : '—');
    setKpi('l2_kpiKd', env.kd !== null ? env.kd.toFixed(4) : '—');
    setKpi('l2_kpiAbsH', env.h !== null ? `${env.h.toFixed(2)} g/m³` : '—');
    setKpi('l2_kpiKh', env.kh !== null ? env.kh.toFixed(4) : '—');

    const pHint = document.getElementById('l2_pressureKpaHint');
    if (pHint) pHint.textContent = env.pKpa !== null ? `≈ ${env.pKpa.toFixed(2)} kPa (มาตรฐาน 101.3 kPa)` : '';
    const ansiHint = document.getElementById('l2_ansiDeltaHint');
    if (ansiHint) ansiHint.textContent = env.deltaAnsi !== null ? `ANSI δ = ${env.deltaAnsi.toFixed(4)}` : '';
    const hdHint = document.getElementById('l2_hdHint');
    if (hdHint) hdHint.textContent = (env.h !== null && env.delta) ? `h/δ = ${(env.h / env.delta).toFixed(2)} g/m³` : '';

    // Compute averages from Table 6.1 and build Official Table 6.2 rows
    const officialBody = document.getElementById('l2_officialTableBody');
    const chartPoints = [];
    let validGapCount = 0;
    let sumAbsErr = 0;

    const officialRowsHtml = state.rows.map((row, rIdx) => {
      const dCm = Number(row.dCm);
      const uIec = LAB2.getUbnForGap(dCm, 'd15');
      const arr = Array.isArray(row.trials) ? row.trials : [];
      const nums = arr.map((v) => parseFloat(v)).filter((n) => Number.isFinite(n) && n > 0);
      const uMeas = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : null;

      // Update Table 6.1 average cell
      const avgCell = document.querySelector(`.l2-trial-avg[data-ridx="${rIdx}"]`);
      if (avgCell) avgCell.textContent = uMeas !== null ? uMeas.toFixed(2) : '—';

      // Calculated breakdown voltage at room conditions: U_calc = U_IEC * kd * kh
      const uCalc = (uIec !== null && env.kd !== null && env.kh !== null) ? uIec * env.kd * env.kh : null;
      const errPct = (uMeas !== null && uCalc !== null && uCalc > 0) ? ((uMeas - uCalc) / uCalc) * 100 : null;
      if (errPct !== null) {
        validGapCount++;
        sumAbsErr += Math.abs(errPct);
      }

      chartPoints.push({ dCm, uIec, uCalc, uMeas });

      return `
        <tr>
          <td style="font-family:var(--font-mono);font-weight:700">${dCm.toFixed(1)}</td>
          <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-900)">${uIec !== null ? uIec.toFixed(1) : '—'}</td>
          <td style="font-family:var(--font-mono);font-weight:700;color:#15803d">${uMeas !== null ? uMeas.toFixed(2) : '—'}</td>
          <td style="font-family:var(--font-mono)">${Number.isFinite(env.t) ? env.t.toFixed(1) : '—'}</td>
          <td style="font-family:var(--font-mono)">${Number.isFinite(env.rh) ? env.rh.toFixed(0) : '—'}</td>
          <td style="font-family:var(--font-mono)">${env.h !== null ? env.h.toFixed(2) : '—'}</td>
          <td style="font-family:var(--font-mono)">${Number.isFinite(env.p) ? env.p.toFixed(0) : '—'}</td>
          <td style="font-family:var(--font-mono);font-weight:600;background:var(--navy-50)">${uCalc !== null ? uCalc.toFixed(2) : '—'}</td>
          <td style="font-family:var(--font-mono);font-weight:700;color:${errPct !== null ? (Math.abs(errPct) <= 3 ? '#15803d' : '#b45309') : '#94a3b8'}">${errPct !== null ? (errPct >= 0 ? '+' : '') + errPct.toFixed(2) + '%' : '—'}</td>
          <td style="font-family:var(--font-mono)">${env.kd !== null ? env.kd.toFixed(3) : '—'}</td>
          <td style="font-family:var(--font-mono)">${env.kh !== null ? env.kh.toFixed(3) : '—'}</td>
        </tr>
      `;
    }).join('');

    if (officialBody) officialBody.innerHTML = officialRowsHtml;

    const avgErrCell = document.getElementById('l2_avgErrCell');
    if (avgErrCell) {
      avgErrCell.textContent = validGapCount > 0 ? `${(sumAbsErr / validGapCount).toFixed(2)}%` : '—';
    }

    // Sort points by gap dCm so breakdown chart connects left-to-right cleanly
    chartPoints.sort((a, b) => a.dCm - b.dCm);

    // Draw both Lab 2 canvases
    window.HVLab.HumidityChart.draw(env.t, env.rh);
    window.HVLab.Lab2BreakdownChart.draw(chartPoints);
  }

  // ---- Questions & Conclusion ----
  function renderQuestionsAndConclusion() {
    const conc = document.getElementById('l2_inputConclusion');
    if (conc) conc.value = state.conclusion || '';
    const wrap = document.getElementById('l2_questionsContainer');
    if (!wrap) return;
    wrap.innerHTML = LAB2.questions.map((q) => `
      <div class="question-item">
        <p class="question-prompt"><span class="q-badge">ข้อ ${q.no}</span><span>${q.prompt}</span></p>
        <textarea class="textarea l2-q-answer" data-l2-qid="${q.id}" rows="3" placeholder="${q.placeholder}">${escapeHtml(state.answers[q.id] || '')}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l2-q-answer').forEach((ta) => {
      ta.addEventListener('input', (e) => {
        state.answers[e.target.dataset.l2Qid] = e.target.value;
        saveState();
      });
    });
  }

  // ---- Progress ----
  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const hasEnv = Number.isFinite(parseFloat(state.env.tempC)) && Number.isFinite(parseFloat(state.env.pressureMmHg)) && Number.isFinite(parseFloat(state.env.rhPct));
    const filledGaps = state.rows.filter((r) => (r.trials || []).some((v) => parseFloat(v) > 0)).length;
    const totalRows = Math.max(state.rows.length, 1);
    const hasTable = filledGaps >= Math.min(3, totalRows);
    const hasConclusion = (state.conclusion || '').trim().length >= 20;
    const answeredQ = LAB2.questions.filter((q) => (state.answers[q.id] || '').trim().length >= 5).length;
    const hasQuestions = answeredQ === LAB2.questions.length;

    const scorePct = Math.round(
      (hasStudent ? 12 : 0) +
      (state.meta.section.trim() ? 3 : 0) +
      (hasEnv ? 10 : 0) +
      Math.min(state.checkedSteps.length / LAB2.steps.length, 1) * 15 +
      (filledGaps / totalRows) * 30 +
      (hasConclusion ? 15 : Math.min((state.conclusion || '').trim().length / 20, 1) * 15) +
      (answeredQ / LAB2.questions.length) * 15
    );
    return { hasMeta, hasEnv, filledGaps, hasTable, hasConclusion, hasQuestions, answeredQ, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    const fill = document.getElementById('progressBarFill');
    const pct = document.getElementById('progressPct');
    const label = document.getElementById('progressLabelText');
    if (fill) fill.style.width = `${c.scorePct}%`;
    if (pct) pct.textContent = `${c.scorePct}%`;
    if (label) label.textContent = 'ความคืบหน้าใบงานที่ 2';

    const setDot = (id, done) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('done', done);
      if (done) el.textContent = '✓';
    };
    setDot('l2_dot_student', c.hasMeta);
    setDot('l2_dot_env', c.hasEnv);
    setDot('l2_dot_procedure', state.checkedSteps.length >= 6);
    setDot('l2_dot_table', c.hasTable);
    setDot('l2_dot_conclusion', c.hasConclusion);
    setDot('l2_dot_questions', c.hasQuestions);
  }

  // ---- Demo Data / Reset / JSON / Submit ----
  function loadDemoData() {
    state.meta.section = state.meta.section || 'วศ.บ.ไฟฟ้า 1/69';
    state.meta.subGroup = state.meta.subGroup || 'กลุ่มย่อย 2';
    if (!state.meta.members[0].name) {
      state.meta.members = [
        { name: 'นายสมชาย ใจดี', studentId: '66543207001-1' },
        { name: 'นางสาวณัฐธิดา วงศ์สวัสดิ์', studentId: '66543207002-9' },
      ];
    }
    state.env = Object.assign({}, LAB2.demoEnv);
    state.checkedSteps = LAB2.steps.map((s) => s.id);
    state.rows = LAB2.gapDistancesMm.map((mm) => ({
      dCm: mm / 10,
      trials: LAB2.demoTrials[mm].slice(),
    }));
    state.conclusion =
      'จากการทดลองสร้างและวัดแรงดันสูงกระแสสลับด้วยแกปทรงกลมขนาดเส้นผ่านศูนย์กลาง 15 cm (MF 15) ที่อุณหภูมิ 29.5 °C ความดันบรรยากาศ 732 mmHg และความชื้นสัมพัทธ์ 62% คำนวณค่าความหนาแน่นสัมพัทธ์อากาศ δ ≈ 0.934 (kd ≈ 0.934) ความชื้นสัมบูรณ์ h ≈ 18.23 g/m³ และตัวประกอบความชื้น kh ≈ 1.085 เมื่อเทียบค่าแรงดันเบรกดาวน์ที่วัดได้จริงเฉลี่ยกับค่ามาตรฐาน IEC 60052 ที่ปรับแก้แล้ว พบว่ามีแนวโน้มเพิ่มขึ้นตามระยะห่างแกปอย่างสอดคล้องกัน';
    state.answers = {
      q1: 'ตัวต้านทาน RH 10 M (Charging/Protective Resistor) ทำหน้าที่จำกัดกระแสลัดวงจรขณะเกิดการเบรกดาวน์ที่แกปทรงกลม เพื่อป้องกันไม่ให้หม้อแปลงทดสอบเสียหาย ลดความเสียหายจากประกายไฟ/รอยไหม้บนผิวทรงกลม และช่วยลดแรงดันเกินชั่วขณะในวงจร',
      q2: 'ระดับแรงดันเบรกดาวน์ที่วัดได้มีความสอดคล้องกับค่ามาตรฐาน IEC 60052 หลังปรับแก้ด้วยตัวประกอบบรรยากาศ kd และ kh โดยความคลาดเคลื่อนส่วนใหญ่อยู่ในเกณฑ์ยอมรับได้ ความแตกต่างเล็กน้อยเกิดจากฝุ่นละอองที่ผิวทรงกลม ความแม่นยำในการตั้งระยะแกป และความชื้นในอากาศ',
      q3: 'เมื่อเกิดการเบรกดาวน์ครั้งแรก อากาศระหว่างช่องแกปจะแตกตัวเป็นไอออน (Ionization) เกิดเป็นช่องพลาสมาที่มีอุณหภูมิสูงและความต้านทานไฟฟ้าต่ำมาก ทำให้อิเล็กตรอนอิสระเคลื่อนที่ต่อเนื่องได้ง่ายแม้ระยะแกปจะเพิ่มขึ้น ตราบใดที่แหล่งจ่ายแรงดันยังคงจ่ายพลังงานอยู่อย่างต่อเนื่อง',
    };

    renderStudentInfo();
    renderEnvInputs();
    renderChecklist();
    renderTrialsTable();
    renderQuestionsAndConclusion();
    recalculateAll();
    saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 2 (แกปทรงกลม IEC 60052) เรียบร้อย!');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 2 ใช่หรือไม่?')) return;
    state = createDefaultState();
    localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo();
    renderEnvInputs();
    renderChecklist();
    renderTrialsTable();
    renderQuestionsAndConclusion();
    recalculateAll();
    updateProgress();
    window.HVLab.App.showToast('ล้างข้อมูลใบงานที่ 2 เรียบร้อยแล้ว');
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const studentId = (state.meta.members[0] && state.meta.members[0].studentId) || 'draft';
    a.href = url;
    a.download = `ENGEE121-Lab2-${studentId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    window.HVLab.App.showToast('ส่งออกไฟล์บันทึกงานใบงานที่ 2 (.json) แล้ว');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || (!parsed.rows && !parsed.trials)) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 2');
        state = Object.assign(createDefaultState(), parsed);
        if (!Array.isArray(state.rows) && parsed.trials) {
          state.rows = LAB2.gapDistancesMm.map((mm) => ({
            dCm: mm / 10,
            trials: Array.isArray(parsed.trials[mm]) ? parsed.trials[mm].slice(0, 10) : Array(10).fill(''),
          }));
        }
        renderStudentInfo();
        renderEnvInputs();
        renderChecklist();
        renderTrialsTable();
        renderQuestionsAndConclusion();
        recalculateAll();
        saveState();
        window.HVLab.App.showToast('นำเข้าข้อมูลใบงานที่ 2 สำเร็จ!');
      } catch (err) {
        alert('ไม่สามารถอ่านไฟล์ JSON ได้: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    const modal = document.getElementById('submitModal');
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 2 ออนไลน์';
    const summary = document.getElementById('submitChecklistSummary');
    const receiptBox = document.getElementById('submitReceiptBox');
    const row = (ok, label) => `
      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px">
        <span>${label}</span>
        <strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong>
      </div>
    `;
    summary.innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(c.hasEnv, '2. สภาวะบรรยากาศ (T, P, RH → δ, kd, h, kh)') +
      row(c.checkedSteps >= 6, `3. เช็คลิสต์ความปลอดภัย (${state.checkedSteps.length}/${LAB2.steps.length})`) +
      row(c.hasTable, `4. ตารางทดลองแกปทรงกลม (${c.filledGaps}/6 ระยะ)`) +
      row(c.hasConclusion, '5. สรุปและวิเคราะห์ผลการทดลอง') +
      row(c.hasQuestions, `6. คำถามท้ายการทดลอง (${c.answeredQ}/${LAB2.questions.length} ข้อ)`);

    if (state.submittedAt && state.receiptCode) {
      receiptBox.style.display = 'block';
      receiptBox.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 2 เข้าระบบแล้ว</strong><br>รหัสอ้างอิง: <code>${state.receiptCode}</code><br>เวลาที่ส่ง: ${new Date(state.submittedAt).toLocaleString('th-TH')}`;
    } else {
      receiptBox.style.display = 'none';
    }
    modal.classList.add('open');
  }

  function confirmSubmit() {
    const code = 'HV2-' + Date.now().toString(36).toUpperCase().slice(-6);
    state.submittedAt = new Date().toISOString();
    state.receiptCode = code;
    saveState();
    openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 2 เรียบร้อย! รหัสอ้างอิง ${code}`);
  }

  function escapeAttr(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }
  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function switchLab(labId) {
    window.HVLab.activeLab = labId;
    const isLab2 = labId === 'lab2';
    document.getElementById('lab1View').style.display = isLab2 ? 'none' : 'flex';
    document.getElementById('lab2View').style.display = isLab2 ? 'flex' : 'none';
    document.getElementById('tocLab1').style.display = isLab2 ? 'none' : 'flex';
    document.getElementById('tocLab2').style.display = isLab2 ? 'flex' : 'none';
    document.getElementById('tocGroupTitle').textContent = isLab2 ? 'สารบัญใบงานที่ 2' : 'สารบัญใบงานที่ 1';

    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      li.classList.toggle('current', li.dataset.labId === labId);
    });

    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.switchLab === labId);
    });

    document.title = isLab2
      ? 'ENGEE 121 | ระบบใบงานปฏิบัติการไฟฟ้าแรงสูงออนไลน์ — ใบงานที่ 2 (Sphere Gap)'
      : 'ENGEE 121 | ระบบใบงานปฏิบัติการไฟฟ้าแรงสูงออนไลน์ — ใบงานที่ 1';

    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (isLab2) {
      recalculateAll();
      updateProgress();
    } else if (window.HVLab.App && window.HVLab.App.redrawChart) {
      window.HVLab.App.redrawChart();
      const label = document.getElementById('progressLabelText');
      if (label) label.textContent = 'ความคืบหน้าใบงานที่ 1';
      if (window.HVLab.App.refreshProgress) window.HVLab.App.refreshProgress();
    }
  }

  function init() {
    window.HVLab.activeLab = 'lab1';
    loadState();
    renderReferenceTables();
    renderStudentInfo();
    renderChecklist();
    renderTrialsTable();
    renderQuestionsAndConclusion();

    window.HVLab.HumidityChart.init('l2_humidityCanvas');
    window.HVLab.Lab2BreakdownChart.init('l2_breakdownCanvas');
    renderEnvInputs();

    // Hook Lab catalog clicking & prominent switcher buttons for lab1 & lab2
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchLab(btn.dataset.switchLab);
        document.getElementById('appSidebar').classList.remove('open');
      });
    });

    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      const id = li.dataset.labId;
      if (id === 'lab1' || id === 'lab2') {
        li.style.cursor = 'pointer';
        li.addEventListener('click', () => {
          switchLab(id);
          document.getElementById('appSidebar').classList.remove('open');
        });
      }
    });

    // Meta inputs
    const bindMeta = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', (e) => { state.meta[key] = e.target.value; saveState(); });
    };
    bindMeta('l2_inputSection', 'section');
    bindMeta('l2_inputSubGroup', 'subGroup');
    bindMeta('l2_inputLabDate', 'labDate');
    bindMeta('l2_inputTestTime', 'testTime');
    bindMeta('l2_inputInstructor', 'instructor');

    document.getElementById('l2_btnAddMember').addEventListener('click', () => {
      if (state.meta.members.length >= 6) return;
      state.meta.members.push({ name: '', studentId: '' });
      renderMembers();
      saveState();
    });
    document.getElementById('l2_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l2_btnResetData').addEventListener('click', resetAllData);

    // Env inputs
    const bindEnv = (id, key) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', (e) => {
          state.env[key] = e.target.value;
          recalculateAll();
          saveState();
        });
      }
    };
    bindEnv('l2_envTemp', 'tempC');
    bindEnv('l2_envPressure', 'pressureMmHg');
    bindEnv('l2_envRh', 'rhPct');
    document.getElementById('l2_khMode').addEventListener('change', (e) => {
      state.env.khMode = e.target.value;
      recalculateAll();
      saveState();
    });

    // Check all steps
    document.getElementById('l2_btnCheckAllSteps').addEventListener('click', () => {
      const allDone = state.checkedSteps.length === LAB2.steps.length;
      state.checkedSteps = allDone ? [] : LAB2.steps.map((s) => s.id);
      renderChecklist();
      saveState();
    });

    // Add row button for Table 6.1 (dynamic gap dropdown rows)
    const addRowBtn = document.getElementById('l2_btnAddRow');
    if (addRowBtn) {
      addRowBtn.addEventListener('click', () => {
        const lastD = state.rows.length > 0 ? Number(state.rows[state.rows.length - 1].dCm) : 0.8;
        const nextStep = lastD < 3.0 ? 0.2 : 0.5;
        const nextD = Math.min(6.0, Number((lastD + nextStep).toFixed(1)));
        state.rows.push({ dCm: nextD, trials: Array(10).fill('') });
        renderTrialsTable();
        recalculateAll();
        saveState();
      });
    }

    // Conclusion
    document.getElementById('l2_inputConclusion').addEventListener('input', (e) => {
      state.conclusion = e.target.value;
      saveState();
    });

    // Humidity chart PNG export
    document.getElementById('l2_btnExportHumidityPng').addEventListener('click', () => {
      window.HVLab.HumidityChart.exportPNG();
      window.HVLab.App.showToast('ดาวน์โหลดกราฟความชื้นสัมบูรณ์ IEC Publ. 60 (.png) แล้ว');
    });

    // Mobile sidebar close for Lab 2 TOC links
    document.querySelectorAll('#tocLab2 a').forEach((a) => {
      a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open'));
    });

    // Update topbar catalog count badge
    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '2 / 10';
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Wait a tick so Lab 1 renders #labCatalogList first
    setTimeout(init, 0);
  });

  return {
    switchLab,
    loadDemoData,
    exportJSON,
    importJSON,
    openSubmitModal,
    confirmSubmit,
    recalculateAll,
  };
})();
