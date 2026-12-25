/**
 * Experiment No. 6 Controller: Generation and Measurement of DC High-Voltage
 * Manages Table 6-1 (Charging) & Table 6-2 (Discharging), auto-calc AC Peak (B) & Theoretical DC (C),
 * dual comparison charts (A vs D Voltage & A vs E/F Current), and unified switcher across Labs 1–6.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab6Charts = (function () {
  let voltCanvas = null;
  let currCanvas = null;

  function drawLinePair(canvas, chargePts, disPts, title, xLabel, yLabel) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || 620, 300);
    const cssH = Math.max(rect.height || 300, 220);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 34, right: 24, bottom: 50, left: 60 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    const all = [...chargePts, ...disPts].filter((p) => Number.isFinite(p.y) && p.y > 0);
    const maxX = 240;
    const maxY = all.length > 0 ? Math.max(0.5, Math.ceil((Math.max(...all.map((p) => p.y)) * 1.15) * 10) / 10) : 100;

    const toX = (x) => pad.left + (x / maxX) * plotW;
    const toY = (y) => pad.top + plotH - (y / maxY) * plotH;

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let x = 0; x <= maxX; x += 40) {
      const sx = toX(x);
      ctx.beginPath(); ctx.moveTo(sx, pad.top); ctx.lineTo(sx, pad.top + plotH); ctx.stroke();
      ctx.fillText(String(x), sx, pad.top + plotH + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 5; i++) {
      const y = (i / 5) * maxY;
      const sy = toY(y);
      ctx.beginPath(); ctx.moveTo(pad.left, sy); ctx.lineTo(pad.left + plotW, sy); ctx.stroke();
      ctx.fillText(maxY > 10 ? y.toFixed(0) : y.toFixed(2), pad.left - 8, sy);
    }

    ctx.strokeStyle = '#0b1e3d'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, pad.top + plotH); ctx.lineTo(pad.left + plotW, pad.top + plotH); ctx.stroke();

    ctx.fillStyle = '#0b1e3d'; ctx.font = '700 12px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(title, pad.left + plotW / 2, 8);
    ctx.textBaseline = 'bottom';
    ctx.fillText(xLabel, pad.left + plotW / 2, cssH - 6);
    ctx.save(); ctx.translate(15, pad.top + plotH / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(yLabel, 0, 0); ctx.restore();

    if (all.length === 0) {
      ctx.fillStyle = '#64748b'; ctx.font = '500 13px "IBM Plex Sans Thai", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('กรอกข้อมูลในตาราง 6-1 และ 6-2 เพื่อแสดงกราฟ', pad.left + plotW / 2, pad.top + plotH / 2);
      return;
    }

    const drawSeries = (pts, color, dashed) => {
      const valid = pts.filter((p) => Number.isFinite(p.y) && p.y > 0).sort((a, b) => a.x - b.x);
      if (valid.length === 0) return;
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 2.4;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      valid.forEach((p, i) => { if (i === 0) ctx.moveTo(toX(p.x), toY(p.y)); else ctx.lineTo(toX(p.x), toY(p.y)); });
      ctx.stroke();
      ctx.restore();
      valid.forEach((p) => {
        ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = color; ctx.stroke();
      });
    };

    drawSeries(chargePts, '#1c4280', false);
    drawSeries(disPts, '#dc2626', true);
  }

  function init(vId, cId) {
    voltCanvas = document.getElementById(vId);
    currCanvas = document.getElementById(cId);
  }

  return {
    init,
    drawAll: (vCh, vDis, cCh, cDis) => {
      drawLinePair(voltCanvas, vCh, vDis, 'กราฟ A vs D: แรงดันชาร์จ/คายประจุ (kV)', 'Regulated Voltage A (V)', 'Displayed DC Voltage D (kV)');
      drawLinePair(currCanvas, cCh, cDis, 'กราฟ A vs E/F: กระแสชาร์จ/คายประจุ (A)', 'Regulated Voltage A (V)', 'Current (A)');
    },
  };
})();

window.HVLab.Lab6App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab6_v1';
  const LAB1_KEY = 'rmutl_engee121_lab1_v1';
  const LAB6 = window.HVLab.LAB6;

  function makeDefaultState() {
    return {
      meta: { section: '', subGroup: '', labDate: new Date().toISOString().slice(0, 10), instructor: LAB6.author, members: [{ name: '', studentId: '' }] },
      checkedSteps: [],
      charge: LAB6.chargeStepsV.map((a) => ({ a, d: '', e: '' })),
      discharge: LAB6.dischargeStepsV.map((a) => ({ a, d: '', f: '' })),
      conclusion: '',
      answers: { q1: '', q2: '', q3: '' },
      submittedAt: null,
      receiptCode: null,
      updatedAt: null,
    };
  }

  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = Object.assign(makeDefaultState(), parsed);
      if (!state.meta || !Array.isArray(state.meta.members) || state.meta.members.length === 0) state.meta = makeDefaultState().meta;
      if (!Array.isArray(state.charge)) state.charge = makeDefaultState().charge;
      if (!Array.isArray(state.discharge)) state.discharge = makeDefaultState().discharge;
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
      if (!state.answers) state.answers = makeDefaultState().answers;
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab6') {
      const now = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab6') updateProgress();
  }

  function renderEquipment() {
    const body = document.getElementById('l6_equipmentTableBody');
    if (!body) return;
    body.innerHTML = LAB6.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderChecklist() {
    const list = document.getElementById('l6_procedureChecklist');
    if (!list) return;
    list.innerHTML = LAB6.steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `<li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l6-step="${s.id}">
        <input type="checkbox" id="l6_stepChk_${s.id}" ${checked ? 'checked' : ''}>
        <label class="check-text" for="l6_stepChk_${s.id}"><span class="check-step-num">${s.id}</span>${s.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const id = Number(li.dataset.l6Step);
        if (e.target.checked) { if (!state.checkedSteps.includes(id)) state.checkedSteps.push(id); li.classList.add('checked'); }
        else { state.checkedSteps = state.checkedSteps.filter((x) => x !== id); li.classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderStudentInfo() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setVal('l6_inputSection', state.meta.section);
    setVal('l6_inputSubGroup', state.meta.subGroup);
    setVal('l6_inputLabDate', state.meta.labDate);
    setVal('l6_inputInstructor', state.meta.instructor);
    renderMembers();
  }

  function renderMembers() {
    const wrap = document.getElementById('l6_membersList');
    if (!wrap) return;
    wrap.innerHTML = state.meta.members.map((m, idx) => `
      <div class="member-row" data-l6-midx="${idx}">
        <span class="member-index">${idx + 1}</span>
        <input type="text" class="input l6-m-name" placeholder="ชื่อ-นามสกุล นักศึกษาคนที่ ${idx + 1}" value="${escapeAttr(m.name)}">
        <input type="text" class="input l6-m-id" placeholder="รหัสนักศึกษา" value="${escapeAttr(m.studentId)}">
        <button type="button" class="row-del-btn no-print" title="ลบสมาชิก" ${state.meta.members.length <= 1 ? 'style="visibility:hidden"' : ''}>✕</button>
      </div>
    `).join('');
    wrap.querySelectorAll('.member-row').forEach((row) => {
      const idx = Number(row.dataset.l6Midx);
      row.querySelector('.l6-m-name').addEventListener('input', (e) => { state.meta.members[idx].name = e.target.value; saveState(); });
      row.querySelector('.l6-m-id').addEventListener('input', (e) => { state.meta.members[idx].studentId = e.target.value; saveState(); });
      row.querySelector('.row-del-btn').addEventListener('click', () => {
        if (state.meta.members.length > 1) { state.meta.members.splice(idx, 1); renderMembers(); saveState(); }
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
        renderStudentInfo(); saveState();
        window.HVLab.App.showToast('ดึงรายชื่อนักศึกษาจากใบงานที่ 1 เรียบร้อย');
      }
    } catch (e) {}
  }

  function renderTables() {
    const chBody = document.getElementById('l6_chargeBody');
    if (chBody) {
      chBody.innerHTML = state.charge.map((r, i) => {
        const acPeakKv = (r.a * LAB6.transformerRatio * Math.SQRT2) / 1000;
        const dcTheoKv = acPeakKv; // Ideal half-wave DC no-load ≈ U_peak
        return `<tr data-i="${i}">
          <td style="font-family:var(--font-mono);font-weight:700;background:var(--gold-100)">${r.a}</td>
          <td class="cell-calc">${acPeakKv.toFixed(2)}</td>
          <td class="cell-calc">${dcTheoKv.toFixed(2)}</td>
          <td><input type="number" step="any" class="cell-input l6-ch-d" value="${escapeAttr(r.d)}" placeholder="kV"></td>
          <td><input type="number" step="any" class="cell-input l6-ch-e" value="${escapeAttr(r.e)}" placeholder="A"></td>
        </tr>`;
      }).join('');
      chBody.querySelectorAll('tr').forEach((tr) => {
        const i = Number(tr.dataset.i);
        tr.querySelector('.l6-ch-d').addEventListener('input', (e) => { state.charge[i].d = e.target.value; redrawCharts(); saveState(); });
        tr.querySelector('.l6-ch-e').addEventListener('input', (e) => { state.charge[i].e = e.target.value; redrawCharts(); saveState(); });
      });
    }

    const disBody = document.getElementById('l6_dischargeBody');
    if (disBody) {
      disBody.innerHTML = state.discharge.map((r, i) => {
        const acPeakKv = (r.a * LAB6.transformerRatio * Math.SQRT2) / 1000;
        const dcTheoKv = acPeakKv;
        return `<tr data-i="${i}">
          <td style="font-family:var(--font-mono);font-weight:700;background:var(--gold-100)">${r.a}</td>
          <td class="cell-calc">${acPeakKv.toFixed(2)}</td>
          <td class="cell-calc">${dcTheoKv.toFixed(2)}</td>
          <td><input type="number" step="any" class="cell-input l6-dis-d" value="${escapeAttr(r.d)}" placeholder="kV"></td>
          <td><input type="number" step="any" class="cell-input l6-dis-f" value="${escapeAttr(r.f)}" placeholder="A"></td>
        </tr>`;
      }).join('');
      disBody.querySelectorAll('tr').forEach((tr) => {
        const i = Number(tr.dataset.i);
        tr.querySelector('.l6-dis-d').addEventListener('input', (e) => { state.discharge[i].d = e.target.value; redrawCharts(); saveState(); });
        tr.querySelector('.l6-dis-f').addEventListener('input', (e) => { state.discharge[i].f = e.target.value; redrawCharts(); saveState(); });
      });
    }
  }

  function redrawCharts() {
    window.HVLab.Lab6Charts.drawAll(
      state.charge.map((r) => ({ x: r.a, y: parseFloat(r.d) })),
      state.discharge.map((r) => ({ x: r.a, y: parseFloat(r.d) })),
      state.charge.map((r) => ({ x: r.a, y: parseFloat(r.e) })),
      state.discharge.map((r) => ({ x: r.a, y: parseFloat(r.f) }))
    );
  }

  function renderQuestions() {
    const wrap = document.getElementById('l6_questionsContainer');
    if (!wrap) return;
    wrap.innerHTML = LAB6.questions.map((q) => `
      <div class="question-item">
        <p class="question-prompt"><span class="q-badge">ข้อ ${q.no}</span><span>${q.prompt}</span></p>
        <textarea class="textarea l6-q-ans" data-qid="${q.id}" rows="3" placeholder="${q.placeholder}">${escapeHtml(state.answers[q.id] || '')}</textarea>
      </div>
    `).join('');
    wrap.querySelectorAll('.l6-q-ans').forEach((ta) => {
      ta.addEventListener('input', (e) => { state.answers[e.target.dataset.qid] = e.target.value; saveState(); });
    });
  }

  function getCompletionChecks() {
    const hasStudent = state.meta.members.some((m) => m.name.trim() && m.studentId.trim());
    const hasMeta = hasStudent && Boolean(state.meta.section.trim());
    const fCh = state.charge.filter((r) => parseFloat(r.d) > 0).length;
    const fDis = state.discharge.filter((r) => parseFloat(r.d) > 0).length;
    const hasConclusion = (state.conclusion || '').trim().length >= 20;
    const answeredQ = LAB6.questions.filter((q) => (state.answers[q.id] || '').trim().length >= 5).length;
    const scorePct = Math.round(
      (hasStudent ? 12 : 0) + (state.meta.section.trim() ? 3 : 0) +
      Math.min(state.checkedSteps.length / LAB6.steps.length, 1) * 15 +
      ((fCh + fDis) / 20) * 40 +
      (hasConclusion ? 15 : 0) + (answeredQ / 3) * 15
    );
    return { hasMeta, fCh, fDis, hasConclusion, answeredQ, scorePct };
  }

  function updateProgress() {
    const c = getCompletionChecks();
    document.getElementById('progressBarFill').style.width = `${c.scorePct}%`;
    document.getElementById('progressPct').textContent = `${c.scorePct}%`;
    document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 6';
    const setDot = (id, done) => { const el = document.getElementById(id); if (el) { el.classList.toggle('done', done); if (done) el.textContent = '✓'; } };
    setDot('l6_dot_student', c.hasMeta);
    setDot('l6_dot_procedure', state.checkedSteps.length >= 6);
    setDot('l6_dot_table', c.fCh >= 4 && c.fDis >= 4);
    setDot('l6_dot_conclusion', c.hasConclusion);
    setDot('l6_dot_questions', c.answeredQ === 3);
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
    state.checkedSteps = LAB6.steps.map((s) => s.id);
    state.charge = LAB6.demoCharge.map((r) => ({ ...r }));
    state.discharge = LAB6.demoDischarge.map((r) => ({ ...r }));
    state.conclusion =
      'จากการทดลองสร้างและวัดแรงดันสูงกระแสตรงด้วยวงจรเรกติฟายเออร์ครึ่งคลื่น (GS 140) และตัวเก็บประจุกรองกระแส (CS 25) พบว่าแรงดันกระแสตรง (D) เพิ่มขึ้นเป็นเชิงเส้นตามแรงดันป้อนเข้าด้านปฐมภูมิ (A) ขณะชาร์จประจุ และมีแรงดันคงค้างสูงกว่าเล็กน้อยขณะคายประจุ (Hysteresis effect) เนื่องจากการคายประจุของตัวเก็บประจุ CS 25 ผ่านตัวต้านทานวัดแรงดัน RM 240 MΩ';
    state.answers = {
      q1: 'เกิดจากการแตกตัวเป็นไอออนของอากาศ (โคโรนา) หรือการคายประจุบางส่วน/ดีสชาร์จชั่วขณะบริเวณขั้วต่อแรงสูงและสวิตช์กราวด์ ES รวมถึงพลังงานที่สะสมในตัวเก็บประจุกรองกระแส CS 25',
      q2: 'แรงดันกระแสตรงที่ผ่านวงจรเรกติฟายเออร์ครึ่งคลื่นจะมีค่าเฉลี่ยเข้าใกล้ค่ายอดของแรงดันกระแสสลับ (U_dc ≈ U_peak = √2 × U_rms) เมื่อมีตัวเก็บประจุกรองกระแสและโหลดมีค่าความต้านทานสูงมาก',
      q3: 'Ripple หรือแรงดันระลอก (δU) คือความแปรปรวนของแรงดันกระแสตรงที่เกิดจากตัวเก็บประจุกรองกระแสสลับอัดและคายประจุในแต่ละไซเคิล คำนวณจาก δU = Id/(2fC) และ Ripple factor r = δU/U_dc',
    };
    renderStudentInfo(); renderChecklist(); renderTables(); renderQuestions();
    document.getElementById('l6_inputConclusion').value = state.conclusion;
    redrawCharts(); saveState();
    window.HVLab.App.showToast('โหลดข้อมูลตัวอย่างใบงานที่ 6 (HVDC ชาร์จ/คายประจุ) แล้ว');
  }

  function resetAllData() {
    if (!confirm('ต้องการล้างข้อมูลที่กรอกทั้งหมดในใบงานที่ 6 ใช่หรือไม่?')) return;
    state = makeDefaultState(); localStorage.removeItem(STORAGE_KEY);
    renderStudentInfo(); renderChecklist(); renderTables(); renderQuestions();
    document.getElementById('l6_inputConclusion').value = '';
    redrawCharts(); updateProgress();
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ENGEE121-Lab6-HVDC.json'; a.click(); URL.revokeObjectURL(url);
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || !parsed.charge) throw new Error('รูปแบบไฟล์ไม่ตรงกับใบงานที่ 6');
        state = Object.assign(makeDefaultState(), parsed);
        renderStudentInfo(); renderChecklist(); renderTables(); renderQuestions();
        document.getElementById('l6_inputConclusion').value = state.conclusion || '';
        redrawCharts(); saveState();
      } catch (err) { alert(err.message); }
    };
    reader.readAsText(file);
  }

  function openSubmitModal() {
    const c = getCompletionChecks();
    document.getElementById('submitModalTitle').textContent = 'ตรวจสอบและส่งใบงานที่ 6 ออนไลน์';
    const row = (ok, l) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:13.5px"><span>${l}</span><strong style="color:${ok ? 'var(--success-600)' : 'var(--warn-600)'}">${ok ? '✓ ครบถ้วน' : '⚠ ยังไม่ครบ'}</strong></div>`;
    document.getElementById('submitChecklistSummary').innerHTML =
      row(c.hasMeta, '1. ข้อมูลนักศึกษาและกลุ่มเรียน') +
      row(state.checkedSteps.length >= 6, `2. เช็คลิสต์ (${state.checkedSteps.length}/${LAB6.steps.length})`) +
      row(c.fCh >= 4, `3. ตาราง 6-1 ชาร์จประจุ (${c.fCh}/10 แถว)`) +
      row(c.fDis >= 4, `4. ตาราง 6-2 คายประจุ (${c.fDis}/10 แถว)`) +
      row(c.hasConclusion, '5. สรุปผลการทดลอง') +
      row(c.answeredQ === 3, `6. คำถามท้ายการทดลอง (${c.answeredQ}/3 ข้อ)`);
    const rb = document.getElementById('submitReceiptBox');
    if (state.submittedAt && state.receiptCode) { rb.style.display = 'block'; rb.innerHTML = `<strong>สถานะ: ส่งใบงานที่ 6 แล้ว</strong><br>รหัส: <code>${state.receiptCode}</code>`; }
    else rb.style.display = 'none';
    document.getElementById('submitModal').classList.add('open');
  }

  function confirmSubmit() {
    state.submittedAt = new Date().toISOString();
    state.receiptCode = 'HV6-' + Date.now().toString(36).toUpperCase().slice(-6);
    saveState(); openSubmitModal();
    window.HVLab.App.showToast(`ส่งใบงานที่ 6 เรียบร้อย! รหัส ${state.receiptCode}`);
  }

  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6'].forEach((id) => {
      const view = document.getElementById(`${id}View`);
      const toc = document.getElementById(`toc${id.charAt(0).toUpperCase() + id.slice(1)}`);
      if (view) view.style.display = id === labId ? 'flex' : 'none';
      if (toc) toc.style.display = id === labId ? 'flex' : 'none';
    });
    const titles = { lab1: 'สารบัญใบงานที่ 1', lab2: 'สารบัญใบงานที่ 2', lab3: 'สารบัญใบงานที่ 3', lab4: 'สารบัญใบงานที่ 4', lab5: 'สารบัญใบงานที่ 5', lab6: 'สารบัญใบงานที่ 6' };
    document.getElementById('tocGroupTitle').textContent = titles[labId] || 'สารบัญ';
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => li.classList.toggle('current', li.dataset.labId === labId));
    document.querySelectorAll('[data-switch-lab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.switchLab === labId));
    if (window.HVLab.Audio && labId !== 'lab4' && labId !== 'lab5') window.HVLab.Audio.silence();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (labId === 'lab1' && window.HVLab.App) { document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 1'; window.HVLab.App.redrawChart(); window.HVLab.App.refreshProgress(); }
    else if (labId === 'lab2' && window.HVLab.Lab2App) { window.HVLab.Lab2App.recalculateAll(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 2'; }
    else if (labId === 'lab3' && window.HVLab.Lab3App) { window.HVLab.Lab3App.recalculateAll(); if (window.HVLab.Lab3FemSim) window.HVLab.Lab3FemSim.render(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 3'; }
    else if (labId === 'lab4' && window.HVLab.Lab4App) { window.HVLab.Lab4App.drawChart(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 4'; }
    else if (labId === 'lab5' && window.HVLab.Lab5App) { window.HVLab.Lab5App.recalculateAll(); document.getElementById('progressLabelText').textContent = 'ความคืบหน้าใบงานที่ 5'; }
    else if (labId === 'lab6') { redrawCharts(); updateProgress(); }
  }

  function escapeAttr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function escapeHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function init() {
    loadState(); renderEquipment(); renderStudentInfo(); renderChecklist(); renderTables(); renderQuestions();
    document.getElementById('l6_inputConclusion').value = state.conclusion || '';
    window.HVLab.Lab6Charts.init('l6_voltCanvas', 'l6_currCanvas');
    redrawCharts();

    const cnt = document.getElementById('labCatalogCount');
    if (cnt) cnt.textContent = '6 / 10';

    document.querySelectorAll('[data-switch-lab]').forEach((btn) => {
      const clone = btn.cloneNode(true);
      btn.parentNode.replaceChild(clone, btn);
      clone.addEventListener('click', () => { switchToLab(clone.dataset.switchLab); document.getElementById('appSidebar').classList.remove('open'); });
    });
    document.querySelectorAll('#labCatalogList .lab-item').forEach((li) => {
      const id = li.dataset.labId;
      if (['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6'].includes(id)) {
        const clone = li.cloneNode(true);
        li.parentNode.replaceChild(clone, li);
        clone.style.cursor = 'pointer';
        clone.addEventListener('click', () => { switchToLab(id); document.getElementById('appSidebar').classList.remove('open'); });
      }
    });

    const bm = (id, k) => document.getElementById(id).addEventListener('input', (e) => { state.meta[k] = e.target.value; saveState(); });
    bm('l6_inputSection', 'section'); bm('l6_inputSubGroup', 'subGroup'); bm('l6_inputLabDate', 'labDate'); bm('l6_inputInstructor', 'instructor');
    document.getElementById('l6_btnAddMember').addEventListener('click', () => { if (state.meta.members.length >= 6) return; state.meta.members.push({ name: '', studentId: '' }); renderMembers(); saveState(); });
    document.getElementById('l6_btnSyncLab1').addEventListener('click', syncStudentFromLab1);
    document.getElementById('l6_btnResetData').addEventListener('click', resetAllData);
    document.getElementById('l6_btnCheckAllSteps').addEventListener('click', () => { state.checkedSteps = state.checkedSteps.length === LAB6.steps.length ? [] : LAB6.steps.map((s) => s.id); renderChecklist(); saveState(); });
    document.getElementById('l6_inputConclusion').addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); });
    document.querySelectorAll('#tocLab6 a').forEach((a) => a.addEventListener('click', () => document.getElementById('appSidebar').classList.remove('open')));
  }

  document.addEventListener('DOMContentLoaded', () => setTimeout(init, 40));

  return { switchToLab, loadDemoData, exportJSON, importJSON, openSubmitModal, confirmSubmit, redrawCharts };
})();
