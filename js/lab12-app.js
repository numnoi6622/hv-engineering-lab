/**
 * Experiment No. 12 Controller: Ground Resistance Measurement
 * Also serves as the unified navigation router for ALL 12 Labs (lab1–lab12).
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab12App = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab12_v1';
  const LAB12 = window.HVLab.LAB12;

  function makeDefaultState() {
    return {
      pole3: '',
      pole2: '',
      clamp1: '',
      clamp2: '',
      clamp3: '',
      conclusion: '',
      updatedAt: null,
    };
  }

  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      state = Object.assign(makeDefaultState(), JSON.parse(raw));
    } catch (e) {}
  }

  function saveState() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    const statusEl = document.getElementById('saveStatusText');
    if (statusEl && window.HVLab.activeLab === 'lab12') {
      const n = new Date();
      statusEl.textContent = `บันทึกอัตโนมัติ ${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}:${String(n.getSeconds()).padStart(2, '0')}`;
    }
    if (window.HVLab.activeLab === 'lab12') updateProgress();
  }

  function renderEquipment() {
    const el = document.getElementById('l12_equipmentTableBody');
    if (!el) return;
    el.innerHTML = LAB12.equipment.map((eq) => `
      <tr>
        <td style="text-align:center;font-family:var(--font-mono);font-weight:600">${eq.no}</td>
        <td>${eq.name}</td>
        <td style="font-family:var(--font-mono);font-weight:600;color:var(--navy-800)">${eq.type}</td>
        <td style="text-align:center;font-family:var(--font-mono)">${eq.qty}</td>
      </tr>
    `).join('');
  }

  function renderPhotos() {
    const grid = document.getElementById('l12_galleryGrid');
    if (!grid) return;
    grid.innerHTML = LAB12.photos.map((p) => `
      <figure class="photo-card">
        <img src="${p.src}" alt="${p.title}" loading="lazy">
        <figcaption><strong>${p.fig}:</strong> ${p.title}<br><span style="color:var(--text-muted);font-size:12px;">${p.desc}</span></figcaption>
      </figure>
    `).join('');
  }

  function syncInputs() {
    ['pole3', 'pole2', 'clamp1', 'clamp2', 'clamp3', 'conclusion'].forEach((k) => {
      const el = document.getElementById(`l12_in_${k}`);
      if (el) el.value = state[k] || '';
    });
  }

  function recordMeasurement(key, val) {
    state[key] = val;
    syncInputs();
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) {
      toast.textContent = `✓ บันทึกค่า RE = ${val} Ω ลงตารางแล้ว`;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2500);
    }
  }

  function updateProgress() {
    let pct = 0;
    if (state.pole3) pct += 25;
    if (state.pole2) pct += 20;
    if (state.clamp1 || state.clamp2 || state.clamp3) pct += 30;
    if ((state.conclusion || '').trim().length > 10) pct += 25;
    const bar = document.getElementById('progressBarFill');
    const txt = document.getElementById('progressPct');
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${pct}%`;
  }

  // Unified switching for ALL 12 LABS (lab1–lab12)
  function switchToLab(labId) {
    window.HVLab.activeLab = labId;
    const allIds = ['lab1', 'lab2', 'lab3', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8', 'lab9', 'lab10', 'lab11', 'lab12'];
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

    if (labId === 'lab9' && window.HVLab.Lab9App) window.HVLab.Lab9App.updateProgress();
    if (labId === 'lab10' && window.HVLab.Lab10App) window.HVLab.Lab10App.updateProgress();
    if (labId === 'lab11' && window.HVLab.Lab11App) window.HVLab.Lab11App.updateProgress();
    if (labId === 'lab12') updateProgress();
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

    // Honor ?lab=labX URL query parameter (for direct links from Moodle!)
    try {
      const requested = new URLSearchParams(window.location.search).get('lab');
      if (requested && /^lab([1-9]|1[0-2])$/.test(requested)) {
        switchToLab(requested);
      }
    } catch (_) {}
  }

  function init() {
    loadState();
    renderEquipment();
    renderPhotos();
    syncInputs();

    ['pole3', 'pole2', 'clamp1', 'clamp2', 'clamp3', 'conclusion'].forEach((k) => {
      const el = document.getElementById(`l12_in_${k}`);
      if (el) el.addEventListener('input', (e) => { state[k] = e.target.value; saveState(); });
    });

    if (window.HVLab.Lab12Sim) window.HVLab.Lab12Sim.init();

    // Run after Lab 10's 90ms hook so ALL 12 labs route cleanly
    setTimeout(wireUnifiedCatalogAndTabs, 140);
  }

  function loadDemoData() {
    state.pole3 = '4.52';
    state.pole2 = '6.18';
    state.clamp1 = '4.99';
    state.clamp2 = '4.85';
    state.clamp3 = '5.12';
    state.conclusion = 'ค่าความต้านทานดินของห้องปฏิบัติการไฟฟ้าแรงสูงจากวิธี 3-pole (กฎ 62%) ได้ 4.52 Ω ซึ่งต่ำกว่าเกณฑ์มาตรฐาน 5 Ω วิธี 2-pole ได้ค่าสูงกว่าเล็กน้อยเนื่องจากรวมความต้านทานสายและแท่งช่วย ส่วนวิธี Clamp-On (ETCR 2100A+) วัดได้ประมาณ 4.85–5.12 Ω ซึ่งรวมความต้านทานลูปกราวด์ (Rx + Rs)';
    syncInputs();
    saveState();
    const toast = document.getElementById('toastBox');
    if (toast) { toast.textContent = '✨ ใส่ข้อมูลตัวอย่างใบงานที่ 12 แล้ว'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2500); }
  }

  return { init, recordMeasurement, loadDemoData, switchToLab, updateProgress };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab11App) window.HVLab.Lab11App.init();
  if (window.HVLab.Lab12App) window.HVLab.Lab12App.init();
});
