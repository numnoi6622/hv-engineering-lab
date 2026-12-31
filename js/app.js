/**
 * Main Application Controller for ENGEE 121 High-Voltage Online Lab (Worksheet 1)
 * Handles state persistence (LocalStorage), auto-calculated Table 6.1, interactive checklist,
 * multi-student group management, real-time graph syncing, JSON export/import, and A4 Print/Submit.
 */
window.HVLab = window.HVLab || {};

window.HVLab.App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab1_v1';
  const LAB = window.HVLab.LAB1;

  function createDefaultState() {
    const today = new Date().toISOString().slice(0, 10);
    return {
      meta: {
        section: '',
        subGroup: '',
        labDate: today,
        instructor: LAB.author,
        members: [{ name: '', studentId: '' }],
      },
      checkedSteps: [],
      ratioDisplayMode: 'dimensionless', // 'dimensionless' (1000:1 / 1:450) or 'raw' (C[kV]/D[V] & A[V]/C[kV])
      rows: [
        { a: '', c: '', d: '' },
        { a: '', c: '', d: '' },
        { a: '', c: '', d: '' },
        { a: '', c: '', d: '' },
        { a: '', c: '', d: '' },
      ],
      conclusion: '',
      answers: {
        q1: '',
        q2: '',
        q3: '',
        q4: '',
      },
      submittedAt: null,
      receiptCode: null,
      updatedAt: null,
    };
  }

  let state = createDefaultState();
  let lastStats = {
    avgDividerDim: null,
    avgDividerRaw: null,
    avgTrGain: null,
    avgTrRaw: null,
    avgErrorPct: null,
    validRowCount: 0,
  };
  let toastTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = Object.assign(createDefaultState(), parsed);
      if (!state.meta || !Array.isArray(state.meta.members) || state.meta.members.length === 0) {
        state.meta = createDefaultState().meta;
      }
      if (!Array.isArray(state.rows) || state.rows.length === 0) {
        state.rows = createDefaultState().rows;
      }
      if (!state.answers) state.answers = createDefaultState().answers;
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {
      console.warn('Could not load saved state:', e);
    }
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not save state:', e);
    }
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      statusEl.textContent = `บันทึกอัตโนมัติ ${hh}:${mm}:${ss}`;
    }
    updateProgress();
  }

  function showToast(msg) {
    const el = document.getElementById('toastBox');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // ---- Render Static / Reference Content ----
  function renderCatalog() {
    const list = document.getElementById('labCatalogList');
    if (!list) return;
    list.innerHTML = window.HVLab.CATALOG.map((item) => {
      const isCurrent = item.status === 'active';
      return `
        <li class="lab-item ${isCurrent ? 'current' : 'upcoming'}" data-lab-id="${item.id}">
          <span><strong>ใบงานที่ ${item.no}:</strong> ${item.title}</span>
          <span class="pill-mini ${isCurrent ? 'active' : 'soon'}">${isCurrent ? 'เปิดใช้งาน' : 'เร็วๆ นี้'}</span>
        </li>
      `;
    }).join('');

    list.querySelectorAll('.lab-item.upcoming').forEach((li) => {
      li.addEventListener('click', () => {
        showToast('ใบงานนี้เตรียมรองรับในเฟสถัดไป ขณะนี้ทดลองใช้งานใบงานที่ 1 ได้เต็มรูปแบบครับ');
      });
    });
  }

  function renderEquipmentAndPhotos() {
    const tbody = document.getElementById('equipmentTableBody');
    if (tbody) {
      tbody.innerHTML = LAB.equipment.map((eq) => `
        <tr>
          <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
          <td>${eq.name}</td>
          <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
          <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
        </tr>
      `).join('');
    }

    const gallery = document.getElementById('labPhotoGallery');
    if (gallery) {
      gallery.innerHTML = LAB.photos.map((p, i) => `
        <figure class="photo-card" data-photo-index="${i}">
          <img src="${p.src}" alt="${p.fig} ${p.title}" loading="lazy">
          <figcaption>
            <strong>${p.fig}: ${p.title}</strong>
            ${p.desc}
          </figcaption>
        </figure>
      `).join('');

      gallery.querySelectorAll('.photo-card').forEach((card) => {
        card.addEventListener('click', () => {
          const p = LAB.photos[Number(card.dataset.photoIndex)];
          openLightbox(p);
        });
      });
    }
  }

  function renderScopeAndSteps() {
    const scopeBox = document.getElementById('scopeSettingsGrid');
    if (scopeBox) {
      scopeBox.innerHTML = LAB.scopeSettings.map((g) => `
        <div class="scope-pill-card">
          <h4>${g.group}</h4>
          ${g.items.map(([k, v]) => `<div><span>${k}</span><code>${v}</code></div>`).join('')}
        </div>
      `).join('');
    }

    const list = document.getElementById('procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `
        <li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-step="${s.id}">
          <input type="checkbox" id="stepChk_${s.id}" ${checked ? 'checked' : ''}>
          <label class="check-text" for="stepChk_${s.id}">
            <span class="check-step-num">${s.id}</span>${s.text}
            ${s.warning ? `<span class="check-warning">⚠ ${s.warning}</span>` : ''}
          </label>
        </li>
      `;
    }).join('');

    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.step);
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
    const el = document.getElementById('checklistCounter');
    if (el) {
      el.textContent = `ดำเนินการแล้ว ${state.checkedSteps.length} / ${LAB.steps.length} ขั้นตอน`;
    }
  }

  // ---- Student & Group Info ----
  function renderStudentInfo() {
    const sec = document.getElementById('inputSection');
    const sub = document.getElementById('inputSubGroup');
    const date = document.getElementById('inputLabDate');
    const inst = document.getElementById('inputInstructor');

    if (sec) sec.value = state.meta.section || '';
    if (sub) sub.value = state.meta.subGroup || '';
    if (date) date.value = state.meta.labDate || '';
    if (inst) inst.value = state.meta.instructor || LAB.author;

    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-idx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input member-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input member-id" placeholder="รหัสนักศึกษา (เช่น 66543207001-1)" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');

    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.idx);
      row.querySelector('.member-name').addEventListener('input', (e) => {
        state.meta.members[idx].name = e.target.value;
        saveState();
      });
      row.querySelector('.member-id').addEventListener('input', (e) => {
        state.meta.members[idx].studentId = e.target.value;
        saveState();
      });
      const del = row.querySelector('.row-del-btn');
      if (del) {
        del.addEventListener('click', () => {
          if (state.meta.members.length > 1) {
            state.meta.members.splice(idx, 1);
            renderMembers();
            saveState();
          }
        });
      }
    });
  }

  // ---- Section 6: Table 6.1 Auto-Calculation Engine ----
  function computeRow(row) {
    const a = parseFloat(row.a);
    const c = parseFloat(row.c);
    const d = parseFloat(row.d);

    const hasA = Number.isFinite(a) && a > 0;
    const hasC = Number.isFinite(c) && c > 0;
    const hasD = Number.isFinite(d) && d > 0;

    // (B) Calculated Secondary Voltage from U_out = 450 * U_in (converted to kV)
    const calcKv = hasA ? (a * LAB.transformerRatioNominal) / 1000 : null;

    // Voltage Divider Ratio (C ÷ D)
    // Dimensionless (consistent V/V): (C * 1000) / D, Raw: C(kV) / D(V)
    const divDim = hasC && hasD ? (c * 1000) / d : null;
    const divRaw = hasC && hasD ? c / d : null;

    // Transformer Ratio (A ÷ C)
    // Standard turn ratio 1 : (C*1000/A) and raw A(V) / C(kV)
    const trGain = hasA && hasC ? (c * 1000) / a : null;
    const trRaw = hasA && hasC ? a / c : null;

    // Percent difference between Calculated (B) and Measured DSM (C)
    const errPct = calcKv && hasC ? ((c - calcKv) / calcKv) * 100 : null;

    return { calcKv, divDim, divRaw, trGain, trRaw, errPct };
  }

  function renderDataTable() {
    const tbody = document.getElementById('dataTableBody');
    if (!tbody) return;

    tbody.innerHTML = state.rows.map((r, idx) => `
      <tr data-row="${idx}">
        <td style="font-family:var(--font-mono);color:var(--text-muted);width:42px">${idx + 1}</td>
        <td>
          <input type="number" step="any" min="0" class="cell-input input-a" placeholder="0.0" value="${escapeAttr(r.a)}" aria-label="Regulated Voltage แถวที่ ${idx + 1}">
        </td>
        <td class="cell-calc calc-b">—</td>
        <td>
          <input type="number" step="any" min="0" class="cell-input input-c" placeholder="0.00" value="${escapeAttr(r.c)}" aria-label="DSM Peak Voltmeter แถวที่ ${idx + 1}">
        </td>
        <td>
          <input type="number" step="any" min="0" class="cell-input input-d" placeholder="0.00" value="${escapeAttr(r.d)}" aria-label="Oscilloscope Vrms แถวที่ ${idx + 1}">
        </td>
        <td class="cell-calc calc-div">—</td>
        <td class="cell-calc calc-tr">—</td>
        <td class="no-print" style="width:40px">
          <button type="button" class="row-del-btn" title="ลบแถว" ${state.rows.length <= 1 ? 'disabled style="opacity:0.25"' : ''}>✕</button>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('tr').forEach((tr) => {
      const idx = Number(tr.dataset.row);
      tr.querySelector('.input-a').addEventListener('input', (e) => {
        state.rows[idx].a = e.target.value;
        recalculateAll();
        saveState();
      });
      tr.querySelector('.input-c').addEventListener('input', (e) => {
        state.rows[idx].c = e.target.value;
        recalculateAll();
        saveState();
      });
      tr.querySelector('.input-d').addEventListener('input', (e) => {
        state.rows[idx].d = e.target.value;
        recalculateAll();
        saveState();
      });
      tr.querySelector('.row-del-btn').addEventListener('click', () => {
        if (state.rows.length > 1) {
          state.rows.splice(idx, 1);
          renderDataTable();
          saveState();
        }
      });
    });

    recalculateAll();
  }

  function recalculateAll() {
    const tbody = document.getElementById('dataTableBody');
    if (!tbody) return;
    const isDim = state.ratioDisplayMode === 'dimensionless';

    let sumDivDim = 0, cntDiv = 0, sumDivRaw = 0;
    let sumTrGain = 0, cntTr = 0, sumTrRaw = 0;
    let sumErr = 0, cntErr = 0;
    let validRows = 0;

    state.rows.forEach((r, idx) => {
      const tr = tbody.querySelector(`tr[data-row="${idx}"]`);
      if (!tr) return;
      const calc = computeRow(r);

      const cellB = tr.querySelector('.calc-b');
      const cellDiv = tr.querySelector('.calc-div');
      const cellTr = tr.querySelector('.calc-tr');

      if (calc.calcKv !== null) {
        cellB.innerHTML = `${calc.calcKv.toFixed(2)} kV<span class="sub-val">${(calc.calcKv * 1000).toFixed(0)} V</span>`;
      } else {
        cellB.textContent = '—';
      }

      if (calc.divDim !== null) {
        sumDivDim += calc.divDim;
        sumDivRaw += calc.divRaw;
        cntDiv++;
        cellDiv.innerHTML = isDim
          ? `${calc.divDim.toFixed(1)} : 1<span class="sub-val">(${calc.divRaw.toFixed(3)} kV/V)</span>`
          : `${calc.divRaw.toFixed(3)}<span class="sub-val">${calc.divDim.toFixed(1)} : 1</span>`;
      } else {
        cellDiv.textContent = '—';
      }

      if (calc.trGain !== null) {
        sumTrGain += calc.trGain;
        sumTrRaw += calc.trRaw;
        cntTr++;
        validRows++;
        cellTr.innerHTML = isDim
          ? `1 : ${calc.trGain.toFixed(1)}<span class="sub-val">(${calc.trRaw.toFixed(3)} V/kV)</span>`
          : `${calc.trRaw.toFixed(3)}<span class="sub-val">1 : ${calc.trGain.toFixed(1)}</span>`;
      } else {
        cellTr.textContent = '—';
      }

      if (calc.errPct !== null) {
        sumErr += Math.abs(calc.errPct);
        cntErr++;
      }
    });

    lastStats = {
      avgDividerDim: cntDiv > 0 ? sumDivDim / cntDiv : null,
      avgDividerRaw: cntDiv > 0 ? sumDivRaw / cntDiv : null,
      avgTrGain: cntTr > 0 ? sumTrGain / cntTr : null,
      avgTrRaw: cntTr > 0 ? sumTrRaw / cntTr : null,
      avgErrorPct: cntErr > 0 ? sumErr / cntErr : null,
      validRowCount: validRows,
    };

    // Update table footer averages
    const avgDivEl = document.getElementById('avgDividerCell');
    const avgTrEl = document.getElementById('avgTransformerCell');

    if (avgDivEl) {
      avgDivEl.innerHTML = lastStats.avgDividerDim !== null
        ? (isDim
            ? `${lastStats.avgDividerDim.toFixed(1)} : 1`
            : `${lastStats.avgDividerRaw.toFixed(3)} kV/V`)
        : '—';
    }
    if (avgTrEl) {
      avgTrEl.innerHTML = lastStats.avgTrGain !== null
        ? (isDim
            ? `1 : ${lastStats.avgTrGain.toFixed(1)}`
            : `${lastStats.avgTrRaw.toFixed(3)} V/kV`)
        : '—';
    }

    // Update KPI Cards & Question 3/4 reference chips
    const kpiTr = document.getElementById('kpiTrRatio');
    const kpiDiv = document.getElementById('kpiDivRatio');
    const kpiErr = document.getElementById('kpiErrorPct');
    const kpiR2 = document.getElementById('kpiLinearity');

    if (kpiTr) kpiTr.textContent = lastStats.avgTrGain !== null ? `1 : ${lastStats.avgTrGain.toFixed(1)}` : '—';
    if (kpiDiv) kpiDiv.textContent = lastStats.avgDividerDim !== null ? `${lastStats.avgDividerDim.toFixed(1)} : 1` : '—';
    if (kpiErr) kpiErr.textContent = lastStats.avgErrorPct !== null ? `${lastStats.avgErrorPct.toFixed(2)}%` : '—';

    const refQ3 = document.getElementById('refChip_q3');
    const refQ4 = document.getElementById('refChip_q4');
    if (refQ3) {
      refQ3.textContent = lastStats.avgTrGain !== null
        ? `ค่าเฉลี่ยจากตาราง 6.1: อัตราส่วนหม้อแปลง ≈ 1 : ${lastStats.avgTrGain.toFixed(2)} (หรือ A ÷ C = ${lastStats.avgTrRaw.toFixed(3)} V/kV)`
        : 'กรอกตาราง 6.1 เพื่อดูค่าเฉลี่ยอ้างอิงอัตโนมัติ';
    }
    if (refQ4) {
      refQ4.textContent = lastStats.avgDividerDim !== null
        ? `ค่าเฉลี่ยจากตาราง 6.1: Voltage Divider Ratio ≈ ${lastStats.avgDividerDim.toFixed(2)} : 1 (หรือ C ÷ D = ${lastStats.avgDividerRaw.toFixed(3)} kV/V)`
        : 'กรอกตาราง 6.1 เพื่อดูค่าเฉลี่ยอ้างอิงอัตโนมัติ';
    }

    // Redraw live chart
    const reg = window.HVLab.Chart.draw(state.rows);
    if (kpiR2) {
      kpiR2.textContent = reg ? reg.r2.toFixed(5) : '—';
    }
  }

  // ---- Section 7 & 8: Conclusion & Post-Lab Questions ----
  function renderQuestionsAndConclusion() {
    const conc = document.getElementById('inputConclusion');
    if (conc) {
      conc.value = state.conclusion || '';
      updateWordCount();
    }

    const wrap = document.getElementById('questionsContainer');
    if (!wrap) return;
    wrap.innerHTML = LAB.questions.map((q) => `
      <div class="question-item">
        <p class="question-prompt">
          <span class="q-badge">ข้อ ${q.no}</span>
          <span>${q.prompt}</span>
        </p>
        ${q.refType ? `<div class="q-ref-chip no-print" id="refChip_${q.id}">กำลังคำนวณค่าอ้างอิง...</div>` : ''}
        <textarea class="textarea q-answer" data-qid="${q.id}" rows="3" placeholder="${q.placeholder}">${escapeHtml(state.answers[q.id] || '')}</textarea>
      </div>
    `).join('');

    wrap.querySelectorAll('.q-answer').forEach((ta) => {
      ta.addEventListener('input', (e) => {
        state.answers[e.target.dataset.qid] = e.target.value;
        saveState();
      });
    });
  }

  function updateWordCount() {
    const el = document.getElementById('conclusionCount');
    if (el) {
      const len = (state.conclusion || '').trim().length;
      el.textContent = `${len} ตัวอักษร`;
    }
  }

  // ---- Progress Calculation ----
  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const hasSteps = state.checkedSteps.length >= 6;
    const hasTable = lastStats.validRowCount >= 3;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;
    const answeredQ = LAB.questions.filter((q) => (state.answers[q.id] || '').trim().length >= 5).length;
    const hasQuestions = answeredQ === LAB.questions.length;

    return {
      hasMeta,
      hasSteps,
      hasTable,
      hasConclusion,
      hasQuestions,
      answeredQ,
      scorePct: Math.round(
        ((hasStudent ? 15 : 0) +
          (state.meta.section.trim() ? 5 : 0) +
          Math.min(state.checkedSteps.length / LAB.steps.length, 1) * 15 +
          Math.min(lastStats.validRowCount / 5, 1) * 30 +
          (hasConclusion ? 15 : Math.min((state.conclusion || '').trim().length / 20, 1) * 15) +
          (answeredQ / LAB.questions.length) * 20)
      ),
    };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    const fill = document.getElementById('progressBarFill');
    const pct = document.getElementById('progressPct');
    if (fill) fill.style.width = `${c.scorePct}%`;
    if (pct) pct.textContent = `${c.scorePct}%`;

    const setDot = (id, done) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('done', done);
      if (done) el.textContent = '✓';
    };
    setDot('dot_student', c.hasMeta);
    setDot('dot_procedure', c.hasSteps);
    setDot('dot_table', c.hasTable);
    setDot('dot_conclusion', c.hasConclusion);
    setDot('dot_questions', c.hasQuestions);
  }

  // ---- Record from Virtual Simulator ----
  function recordFromSimulator(reading) {
    // Fill first empty row, or append new row
    let targetIdx = state.rows.findIndex((r) => !String(r.a).trim() && !String(r.c).trim() && !String(r.d).trim());
    if (targetIdx === -1) {
      state.rows.push({ a: reading.a, c: reading.c, d: reading.d });
      targetIdx = state.rows.length - 1;
    } else {
      state.rows[targetIdx] = { a: reading.a, c: reading.c, d: reading.d };
    }
    renderDataTable();
    saveState();
    showToast(`บันทึกค่าแถวที่ ${targetIdx + 1} (Uin=${reading.a} V, DSM=${reading.c} kV) ลงตาราง 6.1 แล้ว`);
  }

  // ---- Load Demo Data ----
  function loadDemoData() {
    state.meta.section = state.meta.section || 'วศ.บ.ไฟฟ้า 1/69';
    state.meta.subGroup = state.meta.subGroup || 'กลุ่มย่อย 2';
    if (!state.meta.members[0].name) {
      state.meta.members = [
        { name: 'นายสมชาย ใจดี', studentId: '66543207001-1' },
        { name: 'นางสาวณัฐธิดา วงศ์สวัสดิ์', studentId: '66543207002-9' },
      ];
    }
    state.checkedSteps = LAB.steps.map((s) => s.id);
    state.rows = LAB.demoRows.map((r) => ({ ...r }));
    state.conclusion =
      'จากการทดลองสร้างและวัดแรงดันสูงกระแสสลับด้วยหม้อแปลงทดสอบ TEO 100/10 และตัวเก็บประจุวัดแรงดัน CM 100 พบว่าเมื่อปรับเพิ่มแรงดันด้าน Primary ตั้งแต่ 20 V ถึง 100 V แรงดันด้าน Secondary ที่วัดได้จาก DSM Peak Voltmeter เพิ่มขึ้นเป็นเชิงเส้นสอดคล้องกับค่าที่คำนวณจากสมการ Uout = 450 × Uin โดยมีอัตราส่วนหม้อแปลงเฉลี่ยประมาณ 1 : 459.4 และอัตราส่วน Voltage Divider เฉลี่ยประมาณ 1003.6 : 1 ทั้งนี้ค่าที่วัดได้สูงกว่าค่าคำนวณเล็กน้อยประมาณ 2% ซึ่งเป็นผลจากโหลดแบบคาปาซิทีฟ (CM 100) และค่าความคลาดเคลื่อนของอุปกรณ์วัด';
    state.answers = {
      q1: 'เนื่องจากขณะทดสอบมีตัวเก็บประจุวัดแรงดัน (CM 100) ต่อเป็นโหลดแบบคาปาซิทีฟ ทำให้เกิดผลของ Ferranti effect และแรงดันตกคร่อมรีแอกแตนซ์ภายในหม้อแปลงทดสอบ ส่งผลให้แรงดันด้านแรงสูงที่วัดได้แตกต่างจากอัตราส่วนตามทฤษฎี 1:450 เล็กน้อย รวมถึงความคลาดเคลื่อนของมิเตอร์ DSM และอัตราส่วนขดลวดจริง',
      q2: 'สาเหตุหลัก ได้แก่ (1) ค่าความจุไฟฟ้าแฝงของสายเคเบิลวัด (Cc) และความจุอินพุตของเครื่องมือวัด (Cm) ตามสมการ Voltage Divider (2) ความคลาดเคลื่อนในการอ่านค่าและสอบเทียบมิเตอร์ (3) รูปคลื่นแรงดันไฟฟ้าขาเข้าอาจมีฮาร์มอนิกปนเปื้อนเล็กน้อย และ (4) ผลของโหลดคาปาซิทีฟต่อรีแอกแตนซ์รั่วไหลของหม้อแปลง',
      q3: 'อัตราส่วนของหม้อแปลงทดสอบที่ได้จากการทดลอง มีค่าเฉลี่ยประมาณ 1 : 459.4 (หรือ A ÷ C ≈ 2.18 V/kV) ซึ่งใกล้เคียงกับค่าตามทฤษฎีของหม้อแปลงห้องปฏิบัติการ 1 : 450 (คลาดเคลื่อนประมาณ 2.1%)',
      q4: 'อัตราส่วนของเครื่องวัดแบบ Capacitive Voltage Divider (CM 100) ที่ได้จากการทดลอง (C ÷ D เมื่อแปลงเป็นหน่วยเดียวกัน) มีค่าเฉลี่ยประมาณ 1003.6 : 1 (หรือ 1.004 kV/V) ใกล้เคียงค่ามาตรฐาน 1000 : 1',
    };

    renderStudentInfo();
    renderScopeAndSteps();
    renderDataTable();
    renderQuestionsAndConclusion();
    recalculateAll();
    saveState();
    showToast('โหลดข้อมูลตัวอย่างใบงานที่ 1 เรียบร้อย! ดูตาราง 6.1 และกราฟด้านล่างได้เลย');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 1 ใช่หรือไม่?')) return;
    state = createDefaultState();
    localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo();
    renderScopeAndSteps();
    renderDataTable();
    renderQuestionsAndConclusion();
    recalculateAll();
    updateProgress();
    showToast('ล้างข้อมูลใบงานเรียบร้อยแล้ว');
  }

  // ---- JSON Export / Import ----
  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const studentId = (state.meta.members[0] && state.meta.members[0].studentId) || 'draft';
    a.href = url;
    a.download = `ENGEE121-Lab1-${studentId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ส่งออกไฟล์บันทึกงาน (.json) เรียบร้อยแล้ว');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.rows || !parsed.meta) {
          throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 1');
        }
        state = Object.assign(createDefaultState(), parsed);
        renderStudentInfo();
        renderScopeAndSteps();
        renderDataTable();
        renderQuestionsAndConclusion();
        recalculateAll();
        saveState();
        showToast('นำเข้าข้อมูลใบงานจากไฟล์ .json สำเร็จ!');
      } catch (err) {
        alert('ไม่สามารถอ่านไฟล์ JSON ได้: ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  // ---- Lightbox & Submit Modal ----
  function openLightbox(photo) {
    const modal = document.getElementById('lightboxModal');
    document.getElementById('lightboxImg').src = photo.src;
    document.getElementById('lightboxTitle').textContent = `${photo.fig}: ${photo.title}`;
    document.getElementById('lightboxDesc').textContent = photo.desc;
    modal.classList.add('open');
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    const modal = document.getElementById('submitModal');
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
      row(c.hasSteps, `2. เช็คลิสต์ความปลอดภัยและขั้นตอน (${state.checkedSteps.length}/${LAB.steps.length})`) +
      row(c.hasTable, `3. ตารางบันทึกผลการทดลอง 6.1 (${lastStats.validRowCount} แถว)`) +
      row(c.hasConclusion, '4. สรุปและวิเคราะห์ผลการทดลอง') +
      row(c.hasQuestions, `5. คำถามท้ายการทดลอง (${c.answeredQ}/${LAB.questions.length} ข้อ + กราฟ)`);

    if (state.submittedAt && state.receiptCode) {
      receiptBox.style.display = 'block';
      receiptBox.innerHTML = `
        <strong>สถานะ: ส่งใบงานเข้าระบบแล้ว</strong><br>
        รหัสอ้างอิง: <code>${state.receiptCode}</code><br>
        เวลาที่ส่ง: ${new Date(state.submittedAt).toLocaleString('th-TH')}
      `;
    } else {
      receiptBox.style.display = 'none';
    }

    modal.classList.add('open');
  }

  function confirmSubmit() {
    const code = 'HV1-' + Date.now().toString(36).toUpperCase().slice(-6);
    state.submittedAt = new Date().toISOString();
    state.receiptCode = code;
    saveState();
    openSubmitModal();
    showToast(`ส่งใบงานที่ 1 เรียบร้อย! รหัสอ้างอิง ${code}`);
  }

  // ---- Utilities ----
  function escapeAttr(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // ---- Bind Events & Boot ----
  function init() {
    loadState();
    renderCatalog();
    renderEquipmentAndPhotos();
    renderStudentInfo();
    renderScopeAndSteps();
    renderQuestionsAndConclusion();

    window.HVLab.Chart.init('labChartCanvas', 'chartTooltip');
    renderDataTable();
    window.HVLab.Simulator.init(recordFromSimulator);

    // Student meta fields
    const bindMeta = (id, key) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', (e) => {
          state.meta[key] = e.target.value;
          saveState();
        });
      }
    };
    bindMeta('inputSection', 'section');
    bindMeta('inputSubGroup', 'subGroup');
    bindMeta('inputLabDate', 'labDate');
    bindMeta('inputInstructor', 'instructor');

    document.getElementById('btnAddMember').addEventListener('click', () => {
      if (state.meta.members.length >= 6) {
        showToast('เพิ่มสมาชิกได้สูงสุด 6 คนต่อกลุ่ม');
        return;
      }
      state.meta.members.push({ name: '', studentId: '' });
      renderMembers();
      saveState();
    });

    // Checklist check all
    document.getElementById('btnCheckAllSteps').addEventListener('click', () => {
      const allDone = state.checkedSteps.length === LAB.steps.length;
      state.checkedSteps = allDone ? [] : LAB.steps.map((s) => s.id);
      renderScopeAndSteps();
      saveState();
    });

    // Data table actions
    document.getElementById('btnAddRow').addEventListener('click', () => {
      state.rows.push({ a: '', c: '', d: '' });
      renderDataTable();
      saveState();
    });

    const ratioSel = document.getElementById('selectRatioMode');
    if (ratioSel) {
      ratioSel.value = state.ratioDisplayMode;
      ratioSel.addEventListener('change', (e) => {
        state.ratioDisplayMode = e.target.value;
        recalculateAll();
        saveState();
      });
    }

    // Conclusion
    const conc = document.getElementById('inputConclusion');
    if (conc) {
      conc.addEventListener('input', (e) => {
        state.conclusion = e.target.value;
        updateWordCount();
        saveState();
      });
    }

    document.getElementById('btnInsertStats').addEventListener('click', () => {
      if (lastStats.validRowCount === 0) {
        showToast('กรุณากรอกข้อมูลในตาราง 6.1 อย่างน้อย 1 แถวก่อนแทรกค่าสรุป');
        return;
      }
      const snippet =
        `จากการทดลองทั้งหมด ${lastStats.validRowCount} ค่า พบว่าอัตราส่วนหม้อแปลงเฉลี่ยอยู่ที่ประมาณ 1 : ${lastStats.avgTrGain.toFixed(1)} ` +
        `(อัตราส่วน Voltage Divider เฉลี่ย ${lastStats.avgDividerDim ? lastStats.avgDividerDim.toFixed(1) + ' : 1' : '—'}) ` +
        `มีความคลาดเคลื่อนเฉลี่ยจากค่าคำนวณตามทฤษฎีประมาณ ${lastStats.avgErrorPct.toFixed(2)}%`;
      const cur = (state.conclusion || '').trim();
      state.conclusion = cur ? `${cur}\n${snippet}` : snippet;
      conc.value = state.conclusion;
      updateWordCount();
      saveState();
      showToast('แทรกตัวเลขสรุปจากตาราง 6.1 ลงในช่องสรุปผลแล้ว');
    });

    // Topbar buttons (route to active lab: lab0 - lab15)
    document.getElementById('btnDemoData').addEventListener('click', () => {
      if (window.HVLab.activeLab === 'lab0' && window.HVLab.Lab0App && window.HVLab.Lab0App.loadDemoData) window.HVLab.Lab0App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab15' && window.HVLab.Lab15App && window.HVLab.Lab15App.loadDemoData) window.HVLab.Lab15App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab14' && window.HVLab.Lab14App && window.HVLab.Lab14App.loadDemoData) window.HVLab.Lab14App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab13' && window.HVLab.Lab13App && window.HVLab.Lab13App.loadDemoData) window.HVLab.Lab13App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab12' && window.HVLab.Lab12App && window.HVLab.Lab12App.loadDemoData) window.HVLab.Lab12App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab11' && window.HVLab.Lab11App && window.HVLab.Lab11App.loadDemoData) window.HVLab.Lab11App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab10' && window.HVLab.Lab10App && window.HVLab.Lab10App.loadDemoData) window.HVLab.Lab10App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab9' && window.HVLab.Lab9App && window.HVLab.Lab9App.loadDemoData) window.HVLab.Lab9App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab8') window.HVLab.Lab8App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab7') window.HVLab.Lab7App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab6') window.HVLab.Lab6App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab5') window.HVLab.Lab5App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab4') window.HVLab.Lab4App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab3') window.HVLab.Lab3App.loadDemoData();
      else if (window.HVLab.activeLab === 'lab2') window.HVLab.Lab2App.loadDemoData();
      else loadDemoData();
    });
    document.getElementById('btnResetData').addEventListener('click', resetAllData);
    document.getElementById('btnExportJson').addEventListener('click', () => {
      if (window.HVLab.activeLab === 'lab8') window.HVLab.Lab8App.exportJSON();
      else if (window.HVLab.activeLab === 'lab7') window.HVLab.Lab7App.exportJSON();
      else if (window.HVLab.activeLab === 'lab6') window.HVLab.Lab6App.exportJSON();
      else if (window.HVLab.activeLab === 'lab5') window.HVLab.Lab5App.exportJSON();
      else if (window.HVLab.activeLab === 'lab4') window.HVLab.Lab4App.exportJSON();
      else if (window.HVLab.activeLab === 'lab3') window.HVLab.Lab3App.exportJSON();
      else if (window.HVLab.activeLab === 'lab2') window.HVLab.Lab2App.exportJSON();
      else exportJSON();
    });
    document.getElementById('btnImportJson').addEventListener('click', () => {
      document.getElementById('fileImportJson').click();
    });
    document.getElementById('fileImportJson').addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        if (window.HVLab.activeLab === 'lab8') window.HVLab.Lab8App.importJSON(e.target.files[0]);
        else if (window.HVLab.activeLab === 'lab7') window.HVLab.Lab7App.importJSON(e.target.files[0]);
        else if (window.HVLab.activeLab === 'lab6') window.HVLab.Lab6App.importJSON(e.target.files[0]);
        else if (window.HVLab.activeLab === 'lab5') window.HVLab.Lab5App.importJSON(e.target.files[0]);
        else if (window.HVLab.activeLab === 'lab4') window.HVLab.Lab4App.importJSON(e.target.files[0]);
        else if (window.HVLab.activeLab === 'lab3') window.HVLab.Lab3App.importJSON(e.target.files[0]);
        else if (window.HVLab.activeLab === 'lab2') window.HVLab.Lab2App.importJSON(e.target.files[0]);
        else importJSON(e.target.files[0]);
        e.target.value = '';
      }
    });
    document.getElementById('btnPrintPdf').addEventListener('click', () => window.print());
    document.getElementById('btnSubmitLab').addEventListener('click', () => {
      if (window.HVLab.activeLab === 'lab8') window.HVLab.Lab8App.openSubmitModal();
      else if (window.HVLab.activeLab === 'lab7') window.HVLab.Lab7App.openSubmitModal();
      else if (window.HVLab.activeLab === 'lab6') window.HVLab.Lab6App.openSubmitModal();
      else if (window.HVLab.activeLab === 'lab5') window.HVLab.Lab5App.openSubmitModal();
      else if (window.HVLab.activeLab === 'lab4') window.HVLab.Lab4App.openSubmitModal();
      else if (window.HVLab.activeLab === 'lab3') window.HVLab.Lab3App.openSubmitModal();
      else if (window.HVLab.activeLab === 'lab2') window.HVLab.Lab2App.openSubmitModal();
      else {
        document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 1 ออนไลน์';
        openSubmitModal();
      }
    });
    document.getElementById('btnConfirmSubmit').addEventListener('click', () => {
      if (window.HVLab.activeLab === 'lab8') window.HVLab.Lab8App.confirmSubmit();
      else if (window.HVLab.activeLab === 'lab7') window.HVLab.Lab7App.confirmSubmit();
      else if (window.HVLab.activeLab === 'lab6') window.HVLab.Lab6App.confirmSubmit();
      else if (window.HVLab.activeLab === 'lab5') window.HVLab.Lab5App.confirmSubmit();
      else if (window.HVLab.activeLab === 'lab4') window.HVLab.Lab4App.confirmSubmit();
      else if (window.HVLab.activeLab === 'lab3') window.HVLab.Lab3App.confirmSubmit();
      else if (window.HVLab.activeLab === 'lab2') window.HVLab.Lab2App.confirmSubmit();
      else confirmSubmit();
    });
    document.getElementById('btnExportGraphPng').addEventListener('click', () => {
      window.HVLab.Chart.exportPNG();
      showToast('ดาวน์โหลดรูปกราฟความสัมพันธ์ (.png) แล้ว');
    });

    // Collapsible cards
    document.querySelectorAll('.collapse-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.lab-card');
        card.classList.toggle('is-collapsed');
        btn.textContent = card.classList.contains('is-collapsed') ? 'ขยายเนื้อหา ▾' : 'ย่อเนื้อหา ▴';
      });
    });

    // Modal close handlers
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.closest('.modal-backdrop').classList.remove('open');
      });
    });

    // Mobile sidebar toggle
    const sidebar = document.getElementById('appSidebar');
    document.getElementById('btnMenuToggle').addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
    sidebar.querySelectorAll('.section-nav a').forEach((a) => {
      a.addEventListener('click', () => sidebar.classList.remove('open'));
    });

    updateProgress();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    showToast,
    redrawChart: () => window.HVLab.Chart.draw(state.rows),
    refreshProgress: updateProgress,
  };
})();
