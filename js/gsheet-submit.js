/**
 * Google Sheets Online Submission System for ENGEE 121 (Labs 1–12)
 * Sends active worksheet data directly to a Google Apps Script Web App URL.
 *
 * อาจารย์ผู้สอนสามารถวาง Web App URL (ลงท้ายด้วย /exec) ด้านล่างนี้
 * เพื่อให้ทุกเครื่องของนักศึกษาส่งเข้าชีตเดียวกันอัตโนมัติ
 */
window.HVLab = window.HVLab || {};

window.HVLab.GSheetSubmit = (function () {
  // ใส่ Google Apps Script Web App URL ของอาจารย์ที่นี่ (เมื่อ Deploy Code.gs แล้ว)
  const DEFAULT_ENDPOINT = 'https://script.google.com/macros/s/AKfycbweNQ011EWcd4fdatjJOoAEWo6LsVqYw8fIQAFrJdxIFgLk1TmqkU7IhwqKhjxo8erBFw/exec';
  const ENDPOINT_KEY = 'rmutl_engee121_gsheet_url';
  const HISTORY_KEY = 'rmutl_engee121_submit_history';

  const STORAGE_KEYS = {
    lab0: 'rmutl_engee121_lab0_v1',
    lab1: 'rmutl_engee121_lab1_v1',
    lab2: 'rmutl_engee121_lab2_v1',
    lab3: 'rmutl_engee121_lab3_v1',
    lab4: 'rmutl_engee121_lab4_v1',
    lab5: 'rmutl_engee121_lab5_v1',
    lab6: 'rmutl_engee121_lab6_v1',
    lab7: 'rmutl_engee121_lab7_v1',
    lab8: 'rmutl_engee121_lab8_v1',
    lab9: 'rmutl_engee121_lab9_v1',
    lab10: 'rmutl_engee121_lab10_v1',
    lab11: 'rmutl_engee121_lab11_v1',
    lab12: 'rmutl_engee121_lab12_v1',
    lab13: 'rmutl_engee121_lab13_v1',
    lab14: 'rmutl_engee121_lab14_v1',
    lab15: 'rmutl_engee121_lab15_v1',
  };

  function getEndpoint() {
    try {
      return (localStorage.getItem(ENDPOINT_KEY) || DEFAULT_ENDPOINT || '').trim();
    } catch (e) {
      return DEFAULT_ENDPOINT;
    }
  }

  function makeReceipt(labNo) {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `HV-L${labNo}-${ymd}-${rand}`;
  }

  function readActiveLabData(labId) {
    const key = STORAGE_KEYS[labId];
    if (!key) return {};
    try {
      return JSON.parse(localStorage.getItem(key) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function buildModal() {
    if (document.getElementById('gsheetModal')) return;
    const div = document.createElement('div');
    div.id = 'gsheetModal';
    div.className = 'modal-backdrop no-print';
    div.innerHTML = `
      <div class="modal-box" style="max-width:560px;">
        <div class="modal-header">
          <h3 id="gsModalTitle">📤 ส่งใบงานออนไลน์เข้า Google Sheet</h3>
          <button type="button" class="modal-close" id="gsBtnClose">&times;</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:12px;">
          <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 12px;font-size:13px;color:#1e3a8a;">
            กำลังส่ง: <strong id="gsLabLabel">ใบงานที่ 1</strong>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">ชื่อ-นามสกุลผู้ส่ง</label>
              <input type="text" id="gsStudentName" class="input" placeholder="นาย/นางสาว ...">
            </div>
            <div>
              <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">รหัสนักศึกษา</label>
              <input type="text" id="gsStudentId" class="input" placeholder="เช่น 67543210001-2">
            </div>
            <div>
              <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">หมู่เรียน / Section</label>
              <input type="text" id="gsSection" class="input" placeholder="เช่น วศ.บ.ไฟฟ้า 1/69">
            </div>
            <div>
              <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">กลุ่มย่อย</label>
              <input type="text" id="gsGroup" class="input" placeholder="เช่น กลุ่มที่ 1">
            </div>
          </div>
          <details style="font-size:12px;color:var(--text-secondary);background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
            <summary style="cursor:pointer;font-weight:700;color:var(--navy-800);">⚙ ตั้งค่า Google Apps Script URL (สำหรับอาจารย์)</summary>
            <div style="margin-top:8px;">
              <input type="url" id="gsEndpointInput" class="input" placeholder="https://script.google.com/macros/s/.../exec">
              <small style="display:block;margin-top:4px;color:var(--text-muted);">สร้างจากไฟล์ <code>google-apps-script/Code.gs</code> ในโปรเจกต์ GitHub</small>
            </div>
          </details>
          <div id="gsStatusBox" style="display:none;padding:10px 12px;border-radius:8px;font-size:13px;"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="gsBtnCancel">ปิด</button>
          <button type="button" class="btn btn-primary" id="gsBtnPrint">🖨 พิมพ์ / PDF</button>
          <button type="button" class="btn btn-success" id="gsBtnSend">📤 ส่งเข้า Google Sheet</button>
        </div>
      </div>
    `;
    document.body.appendChild(div);

    const close = () => div.classList.remove('open');
    document.getElementById('gsBtnClose').addEventListener('click', close);
    document.getElementById('gsBtnCancel').addEventListener('click', close);
    document.getElementById('gsBtnPrint').addEventListener('click', () => { close(); window.print(); });
    document.getElementById('gsEndpointInput').addEventListener('change', (e) => {
      try { localStorage.setItem(ENDPOINT_KEY, e.target.value.trim()); } catch (_) {}
    });
    document.getElementById('gsBtnSend').addEventListener('click', submitActiveLab);
  }

  function openModal() {
    buildModal();
    const labId = window.HVLab.activeLab || 'lab1';
    const labNo = labId.replace('lab', '');
    const cat = (window.HVLab.CATALOG || []).find((c) => c.id === labId);
    const data = readActiveLabData(labId);

    document.getElementById('gsLabLabel').textContent = cat ? `ใบงานที่ ${cat.no}: ${cat.title}` : labId;
    document.getElementById('gsEndpointInput').value = getEndpoint();

    // Pre-fill from active lab meta or fallback to Lab 1 saved profile
    const lab1 = readActiveLabData('lab1');
    const meta = data.meta || lab1.meta || {};
    const firstMember = (Array.isArray(meta.members) && meta.members[0]) || {};
    document.getElementById('gsStudentName').value = firstMember.name || '';
    document.getElementById('gsStudentId').value = firstMember.studentId || '';
    document.getElementById('gsSection').value = meta.section || '';
    document.getElementById('gsGroup').value = meta.subGroup || '';

    const box = document.getElementById('gsStatusBox');
    box.style.display = 'none';
    document.getElementById('gsheetModal').classList.add('open');
  }

  async function submitActiveLab() {
    const endpoint = document.getElementById('gsEndpointInput').value.trim() || DEFAULT_ENDPOINT;
    const box = document.getElementById('gsStatusBox');
    const sendBtn = document.getElementById('gsBtnSend');

    const studentName = document.getElementById('gsStudentName').value.trim();
    const studentId = document.getElementById('gsStudentId').value.trim();
    if (!studentName || !studentId) {
      box.style.display = 'block';
      box.style.background = '#fef2f2';
      box.style.color = '#991b1b';
      box.style.border = '1px solid #fecaca';
      box.textContent = '⚠ กรุณากรอกชื่อ-นามสกุล และรหัสนักศึกษาก่อนส่งงาน';
      return;
    }

    if (!endpoint) {
      box.style.display = 'block';
      box.style.background = '#fffbeb';
      box.style.color = '#92400e';
      box.style.border = '1px solid #fde68a';
      box.innerHTML = '⚠ ยังไม่ได้ตั้งค่า <b>Google Apps Script URL</b> — กรุณาเปิดหัวข้อ ⚙ ตั้งค่า URL ด้านบน แล้ววางลิงก์ <code>.../exec</code> ที่ได้จาก <code>google-apps-script/Code.gs</code>';
      return;
    }

    try { localStorage.setItem(ENDPOINT_KEY, endpoint); } catch (_) {}

    const labId = window.HVLab.activeLab || 'lab1';
    const labNo = labId.replace('lab', '');
    const cat = (window.HVLab.CATALOG || []).find((c) => c.id === labId);
    const labData = readActiveLabData(labId);
    const receiptCode = makeReceipt(labNo);

    const payload = {
      receiptCode,
      labId,
      labNo,
      labTitle: cat ? cat.title : labId,
      section: document.getElementById('gsSection').value.trim(),
      subGroup: document.getElementById('gsGroup').value.trim(),
      studentName,
      studentId,
      members: (labData.meta && Array.isArray(labData.meta.members) && labData.meta.members.some((m) => m.name))
        ? labData.meta.members
        : [{ name: studentName, studentId }],
      conclusion: labData.conclusion || '',
      labData,
      submittedAt: new Date().toISOString(),
    };

    sendBtn.disabled = true;
    sendBtn.textContent = 'กำลังส่ง...';

    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });

      // Record local submission receipt
      try {
        const hist = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        hist.unshift({ receiptCode, labId, labNo, studentName, studentId, submittedAt: payload.submittedAt });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(hist.slice(0, 30)));
      } catch (_) {}

      box.style.display = 'block';
      box.style.background = '#ecfdf5';
      box.style.color = '#065f46';
      box.style.border = '1px solid #a7f3d0';
      box.innerHTML = `✅ <strong>ส่งใบงานเข้า Google Sheet สำเร็จ!</strong><br>รหัสใบเสร็จ: <code style="font-weight:700;">${receiptCode}</code><br><small>เวลา: ${new Date().toLocaleString('th-TH')}</small>`;
    } catch (err) {
      box.style.display = 'block';
      box.style.background = '#fef2f2';
      box.style.color = '#991b1b';
      box.style.border = '1px solid #fecaca';
      box.textContent = `❌ ส่งไม่สำเร็จ: ${err.message || err}`;
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = '📤 ส่งเข้า Google Sheet';
    }
  }

  function init() {
    const actions = document.querySelector('.topbar-actions');
    if (actions && !document.getElementById('btnGSheetSubmit')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btnGSheetSubmit';
      btn.className = 'btn btn-sm btn-success';
      btn.title = 'ส่งผลการทดลองเข้า Google Sheet ของอาจารย์';
      btn.textContent = '📊 ส่ง Google Sheet';
      btn.addEventListener('click', openModal);
      const submitBtn = document.getElementById('btnSubmitLab');
      if (submitBtn) actions.insertBefore(btn, submitBtn);
      else actions.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { openModal };
})();
