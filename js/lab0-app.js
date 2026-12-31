/**
 * LAB 0 Controller: High Voltage Laboratory Safety
 * Handles Risk Assessment Checklist, Mandatory 8-Question Quiz (must score 8/8),
 * and Supervisor Sign-off Verification.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab0App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab0_v1';
  const LAB0 = window.HVLab.LAB0;

  function makeDefaultState() {
    return {
      studentName: '',
      studentId: '',
      section: '',
      riskChecks: [],
      quizAnswers: {},
      supervisorName: LAB0.author,
      supervisorApproved: false,
      approvedAt: null,
      updatedAt: null,
    };
  }
  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      state = Object.assign(makeDefaultState(), JSON.parse(raw));
      if (!Array.isArray(state.riskChecks)) state.riskChecks = [];
      if (!state.quizAnswers || typeof state.quizAnswers !== 'object') state.quizAnswers = {};
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab0') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab0') updateProgress();
    updateGateStatus();
  }

  function renderRisk() {
    const list = document.getElementById('l0_riskChecklist');
    if (!list) return;
    list.innerHTML = LAB0.riskChecks.map((r) => {
      const chk = state.riskChecks.includes(r.id);
      return `<li class="check-item ${chk ? 'checked' : ''} critical" data-l0-rid="${r.id}">
        <input type="checkbox" id="l0_rchk_${r.id}" ${chk ? 'checked' : ''}>
        <label class="check-text" for="l0_rchk_${r.id}"><span class="check-step-num">${r.id}</span>${r.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const id = Number(e.target.closest('.check-item').dataset.l0Rid);
        if (e.target.checked) { if (!state.riskChecks.includes(id)) state.riskChecks.push(id); e.target.closest('.check-item').classList.add('checked'); }
        else { state.riskChecks = state.riskChecks.filter((x) => x !== id); e.target.closest('.check-item').classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderQuiz() {
    const wrap = document.getElementById('l0_quizWrap');
    if (!wrap) return;
    wrap.innerHTML = LAB0.quiz.map((item) => {
      const chosen = state.quizAnswers[item.id];
      return `
        <div class="l0-quiz-card" style="padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:#ffffff;margin-bottom:10px;">
          <div style="font-weight:700;font-size:13.5px;color:var(--navy-900);margin-bottom:8px;">ข้อ ${item.id}: ${item.q}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${item.opts.map((opt, idx) => `
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;padding:4px 8px;border-radius:6px;background:${chosen === idx ? (idx === item.ans ? '#ecfdf5' : '#fef2f2') : '#f8fafc'};">
                <input type="radio" name="l0_q_${item.id}" value="${idx}" ${chosen === idx ? 'checked' : ''}>
                <span>${opt}</span>
              </label>
            `).join('')}
          </div>
          ${chosen !== undefined ? `<div style="margin-top:6px;font-size:12px;font-weight:700;color:${chosen === item.ans ? '#166534' : '#991b1b'};">${chosen === item.ans ? '✓ คำตอบถูกต้อง' : '✗ ยังไม่ถูกต้อง — กรุณาทบทวนและเลือกใหม่'}</div>` : ''}
        </div>
      `;
    }).join('');

    wrap.querySelectorAll('input[type="radio"]').forEach((r) => {
      r.addEventListener('change', (e) => {
        const qid = Number(e.target.name.replace('l0_q_', ''));
        state.quizAnswers[qid] = Number(e.target.value);
        renderQuiz();
        saveState();
      });
    });
  }

  function getScore() {
    let ok = 0;
    LAB0.quiz.forEach((item) => {
      if (state.quizAnswers[item.id] === item.ans) ok++;
    });
    return ok;
  }

  function updateGateStatus() {
    const score = getScore();
    const totalQ = LAB0.quiz.length;
    const riskDone = state.riskChecks.length;
    const totalR = LAB0.riskChecks.length;
    const ready = score === totalQ && riskDone === totalR;

    const scoreEl = document.getElementById('l0_quizScore');
    if (scoreEl) scoreEl.textContent = `${score} / ${totalQ} ข้อ`;

    const badge = document.getElementById('l0_gateBadge');
    const supChk = document.getElementById('l0_chkSupervisor');
    if (supChk) supChk.disabled = !ready;

    if (badge) {
      if (ready && state.supervisorApproved) {
        badge.textContent = `✓ อนุญาตให้เข้าปฏิบัติการแล้ว (${state.supervisorName} • ${state.approvedAt ? new Date(state.approvedAt).toLocaleString('th-TH') : ''})`;
        badge.style.background = '#dcfce7'; badge.style.color = '#166534'; badge.style.borderColor = '#22c55e';
      } else if (ready) {
        badge.textContent = `✓ ผ่านเกณฑ์ครบทั้งหมด! (แบบทดสอบ ${score}/${totalQ}, ประเมินความเสี่ยง ${riskDone}/${totalR}) — รอผู้ควบคุมยืนยันด้านล่าง`;
        badge.style.background = '#dbeafe'; badge.style.color = '#1e40af'; badge.style.borderColor = '#3b82f6';
      } else {
        badge.textContent = `🔒 ยังไม่อนุญาตให้เข้าปฏิบัติการ (แบบทดสอบ ${score}/${totalQ} ต้องได้เต็ม, ประเมินความเสี่ยง ${riskDone}/${totalR})`;
        badge.style.background = '#fef2f2'; badge.style.color = '#991b1b'; badge.style.borderColor = '#fca5a5';
      }
    }
  }

  function updateProgress() {
    const pct = Math.round(((getScore() / LAB0.quiz.length) * 60) + ((state.riskChecks.length / LAB0.riskChecks.length) * 30) + (state.supervisorApproved ? 10 : 0));
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  function loadDemoData() {
    state.studentName = 'นายสมชาย ไฟฟ้าแรงสูง';
    state.studentId = '67543210001-2';
    state.section = 'วศ.บ.ไฟฟ้า 1/69';
    state.riskChecks = LAB0.riskChecks.map((r) => r.id);
    LAB0.quiz.forEach((item) => { state.quizAnswers[item.id] = item.ans; });
    state.supervisorApproved = true;
    state.approvedAt = new Date().toISOString();
    syncInputs();
    renderRisk();
    renderQuiz();
    updateGateStatus();
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่าง LAB 0 (ผ่าน 8/8) แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); }
  }

  function syncInputs() {
    const sv = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    sv('l0_inName', state.studentName);
    sv('l0_inId', state.studentId);
    sv('l0_inSec', state.section);
    sv('l0_inSup', state.supervisorName);
    const chk = document.getElementById('l0_chkSupervisor');
    if (chk) chk.checked = Boolean(state.supervisorApproved);
  }

  function init() {
    loadState();
    renderRisk();
    renderQuiz();
    syncInputs();
    updateGateStatus();

    const bind = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', (e) => { state[key] = e.target.value; saveState(); });
    };
    bind('l0_inName', 'studentName');
    bind('l0_inId', 'studentId');
    bind('l0_inSec', 'section');
    bind('l0_inSup', 'supervisorName');

    const supChk = document.getElementById('l0_chkSupervisor');
    if (supChk) {
      supChk.addEventListener('change', (e) => {
        state.supervisorApproved = e.target.checked;
        state.approvedAt = e.target.checked ? new Date().toISOString() : null;
        saveState();
      });
    }

    const chkAll = document.getElementById('l0_btnCheckAllRisk');
    if (chkAll) chkAll.addEventListener('click', () => {
      state.riskChecks = LAB0.riskChecks.map((r) => r.id);
      renderRisk();
      saveState();
    });

    if (window.HVLab.Lab0Sim) window.HVLab.Lab0Sim.init();
  }

  return { init, loadDemoData, updateProgress };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab0App) window.HVLab.Lab0App.init();
});
