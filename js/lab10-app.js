/**
 * Experiment No. 10 Controller: Negative Impulse & Trigger Sphere Gap
 * Also serves as the unified navigation router for ALL 10 Labs (lab1–lab10).
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab10App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab10_v1';
  const LAB10 = window.HVLab.LAB10;

  function makeGapTrials() {
    return [1, 1, 1, 2, 2, 2, 3, 3, 3].map((gap, i) => ({ no: i + 1, gap, vin: '', dsm: '', dgm: '', dstm: '', ich: '', idis: '' }));
  }

  function makeDefaultState() {
    return {
      meta: { section: '', subGroup: '', labDate: new Date().toISOString().slice(0, 10), instructor: LAB10.author },
      checkedSteps: [],
      part1: makeGapTrials(),
      part2: makeGapTrials(),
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
      if (!Array.isArray(state.part1) || state.part1.length !== 9) state.part1 = makeGapTrials();
      if (!Array.isArray(state.part2) || state.part2.length !== 9) state.part2 = makeGapTrials();
      if (!Array.isArray(state.checkedSteps)) state.checkedSteps = [];
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab10') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab10') updateProgress();
  }

  function renderEquipment() {
    const el = document.getElementById('l10_equipmentTableBody');
    if (!el) return;
    el.innerHTML = LAB10.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderPhotos() {
    const grid = document.getElementById('l10_galleryGrid');
    if (!grid) return;
    grid.innerHTML = LAB10.photos.map((p) => `
      <figure class="photo-card">
        <img src="${p.src}" alt="${p.title}" loading="lazy">
        <figcaption><strong>${p.fig}:</strong> ${p.title}<br><span style="color:var(--text-muted);font-size:12px;">${p.desc}</span></figcaption>
      </figure>
    `).join('');
  }

  function renderChecklist(id, steps) {
    const list = document.getElementById(id);
    if (!list) return;
    list.innerHTML = steps.map((s) => {
      const checked = state.checkedSteps.includes(s.id);
      return `<li class="check-item ${checked ? 'checked' : ''} ${s.critical ? 'critical' : ''}" data-l10-step="${s.id}">
        <input type="checkbox" id="l10_chk_${s.id}" ${checked ? 'checked' : ''}>
        <label class="check-text" for="l10_chk_${s.id}"><span class="check-step-num">${s.id > 100 ? s.id - 100 : s.id}</span>${s.text}</label>
      </li>`;
    }).join('');
    list.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const li = e.target.closest('.check-item');
        const sid = Number(li.dataset.l10Step);
        if (e.target.checked) { if (!state.checkedSteps.includes(sid)) state.checkedSteps.push(sid); li.classList.add('checked'); }
        else { state.checkedSteps = state.checkedSteps.filter((x) => x !== sid); li.classList.remove('checked'); }
        saveState();
      });
    });
  }

  function renderTrialTable(bodyId, rows, partKey) {
    const body = document.getElementById(bodyId);
    if (!body) return;
    body.innerHTML = rows.map((r, i) => `
      <tr data-l10-part="${partKey}" data-l10-idx="${i}">
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${r.no}</td>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:700;color:var(--navy-800)">${r.gap}</td>
        <td><input type="text" class="cell-input l10-f" data-k="vin" value="${esc(r.vin)}"></td>
        <td><input type="text" class="cell-input l10-f" data-k="dsm" value="${esc(r.dsm)}"></td>
        <td><input type="text" class="cell-input l10-f" data-k="dgm" value="${esc(r.dgm)}"></td>
        <td><input type="text" class="cell-input l10-f" data-k="dstm" value="${esc(r.dstm)}"></td>
        <td><input type="text" class="cell-input l10-f" data-k="ich" value="${esc(r.ich)}"></td>
        <td><input type="text" class="cell-input l10-f" data-k="idis" value="${esc(r.idis)}"></td>
      </tr>
    `).join('');
    body.querySelectorAll('tr').forEach((tr) => {
      const idx = Number(tr.dataset.l10Idx);
      tr.querySelectorAll('.l10-f').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          state[partKey][idx][e.target.dataset.k] = e.target.value;
          if (partKey === 'part1' && e.target.dataset.k === 'dstm') updatePart1Avg();
          saveState();
        });
      });
    });
  }

  function updatePart1Avg() {
    [1, 2, 3].forEach((gap) => {
      const vals = state.part1.filter((r) => r.gap === gap).map((r) => parseFloat(r.dstm)).filter((n) => !Number.isNaN(n));
      const el = document.getElementById(`l10_avg_${gap}`);
      if (el) el.textContent = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) + ' kV' : '—';
    });
  }

  function updateProgress() {
    let pct = 0;
    if (state.part1.some((r) => r.dstm)) pct += 30;
    if (state.part2.some((r) => r.dstm)) pct += 30;
    if (state.checkedSteps.length >= 5) pct += 20;
    if ((state.conclusion || '').trim().length > 10) pct += 20;
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // Unified switching for Labs 1–10
  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    const allIds = ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8', 'lab9', 'lab10'];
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
    if (cat) {
      document.title = `ENGEE 121 | ใบงานที่ ${labNum} — ${cat.title}`;
    }
    const tocTitle = document.getElementById('tocGroupTitle');
    if (tocTitle) tocTitle.textContent = `สารบัญใบงานที่ ${labNum}`;
    const progLbl = document.getElementById('progressLabelText');
    if (progLbl) progLbl.textContent = `ความคืบหน้าใบงานที่ ${labNum}`;

    // Trigger canvas resize/render for active simulator
    if (labId === 'lab8' && window.HVLab.Lab8Sim) setTimeout(() => window.HVLab.Lab8Sim.render(), 40);
    if (labId === 'lab9' && window.HVLab.Lab9Sim) setTimeout(() => window.HVLab.Lab9Sim.render(), 40);
    if (labId === 'lab10' && window.HVLab.Lab10Sim) setTimeout(() => window.HVLab.Lab10Sim.render(), 40);

    if (labId === 'lab9') updateProgress9();
    if (labId === 'lab10') updateProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateProgress9() {
    if (window.HVLab.Lab9App && window.HVLab.Lab9App.updateProgress) window.HVLab.Lab9App.updateProgress();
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
      const cnt = document.getElementById('catalogCountBadge');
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
  }

  function init() {
    loadState();
    renderEquipment();
    renderPhotos();
    renderChecklist('l10_checklistPart1', LAB10.stepsPart1);
    renderChecklist('l10_checklistPart2', LAB10.stepsPart2);
    renderTrialTable('l10_part1Body', state.part1, 'part1');
    renderTrialTable('l10_part2Body', state.part2, 'part2');
    updatePart1Avg();

    const concl = document.getElementById('l10_inputConclusion');
    if (concl) {
      concl.value = state.conclusion || '';
      concl.addEventListener('input', (e) => { state.conclusion = e.target.value; saveState(); });
    }

    if (window.HVLab.Lab10Sim) window.HVLab.Lab10Sim.init();

    // Hook unified nav after all other lab apps initialize
    setTimeout(wireUnifiedCatalogAndTabs, 90);
  }

  function loadDemoData() {
    state.part1 = [
      { no: 1, gap: 1, vin: '70', dsm: '31.2', dgm: '30.5', dstm: '31.0', ich: '0.012', idis: '0.085' },
      { no: 2, gap: 1, vin: '72', dsm: '32.0', dgm: '31.1', dstm: '31.8', ich: '0.012', idis: '0.088' },
      { no: 3, gap: 1, vin: '69', dsm: '30.8', dgm: '30.0', dstm: '30.6', ich: '0.011', idis: '0.082' },
      { no: 4, gap: 2, vin: '132', dsm: '58.4', dgm: '57.2', dstm: '58.1', ich: '0.018', idis: '0.140' },
      { no: 5, gap: 2, vin: '135', dsm: '59.8', dgm: '58.5', dstm: '59.4', ich: '0.019', idis: '0.145' },
      { no: 6, gap: 2, vin: '130', dsm: '57.6', dgm: '56.4', dstm: '57.2', ich: '0.018', idis: '0.138' },
      { no: 7, gap: 3, vin: '188', dsm: '84.5', dgm: '82.1', dstm: '84.0', ich: '0.025', idis: '0.205' },
      { no: 8, gap: 3, vin: '192', dsm: '86.2', dgm: '83.9', dstm: '85.8', ich: '0.026', idis: '0.212' },
      { no: 9, gap: 3, vin: '186', dsm: '83.8', dgm: '81.5', dstm: '83.2', ich: '0.025', idis: '0.201' },
    ];
    state.part2 = state.part1.map((r) => Object.assign({}, r, { dstm: (parseFloat(r.dstm) * 1.01).toFixed(1) }));
    state.checkedSteps = [...LAB10.stepsPart1.map((s) => s.id), ...LAB10.stepsPart2.map((s) => s.id)];
    state.conclusion = 'จากการสร้างและวัดแรงดันสูงอิมพัลส์ขั้วลบ (−1.2/50 µs) พบว่าค่าเฉลี่ย DSTM ที่ระยะแกป 1, 2, 3 cm มีความเสถียรสูงเมื่อใช้งานร่วมกับชุด TU Trigger Sphere (Trigatron) ผ่านสาย Optical Fiber เพราะลดค่า Jitter ของการจุดชนวนได้ดีกว่าแบบ Self-Breakdown';
    renderChecklist('l10_checklistPart1', LAB10.stepsPart1);
    renderChecklist('l10_checklistPart2', LAB10.stepsPart2);
    renderTrialTable('l10_part1Body', state.part1, 'part1');
    renderTrialTable('l10_part2Body', state.part2, 'part2');
    updatePart1Avg();
    const c = document.getElementById('l10_inputConclusion'); if (c) c.value = state.conclusion;
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 10 แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2500); }
  }

  return { init, loadDemoData, switchToLab, updateProgress };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab9App) window.HVLab.Lab9App.init();
  if (window.HVLab.Lab10App) window.HVLab.Lab10App.init();
});
