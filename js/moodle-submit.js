/**
 * RMUTL Moodle PDF Submission System for ENGEE 121 (Labs 1–12)
 * Matches the exact workflow of Fundamental of Electrical Engineering (dc-circuit-lab):
 *   Step 1: Save worksheet as PDF (window.print() -> Save as PDF)
 *   Step 2: Open the exact Moodle Assignment page for the active lab and upload the PDF
 */
window.HVLab = window.HVLab || {};

window.HVLab.MoodleSubmit = (function () {
  const COURSE_URL = 'https://moodle.rmutl.ac.th/course/view.php?id=233';

  // Exact Assignment URLs per lab (updated once Moodle assignments are created)
  const ASSIGNMENTS = {
    lab0:  { title: 'LAB 0: ความปลอดภัยในห้องปฏิบัติการไฟฟ้าแรงสูง', url: COURSE_URL },
    lab1:  { title: 'ใบงานที่ 1: การสร้างและวัดแรงดันสูงกระแสสลับ', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11864' },
    lab2:  { title: 'ใบงานที่ 2: การสร้างและวัดแรงดันสูงกระแสสลับ - แกปทรงกลม (IEC 60052)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11865' },
    lab3:  { title: 'ใบงานที่ 3: ลักษณะสนามไฟฟ้าต่อแรงดันเบรกดาวน์ (FEM Simulation)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11866' },
    lab4:  { title: 'ใบงานที่ 4: การศึกษาผลของความดันอากาศและชนิดของตัวกลางฉนวนต่อแรงดันเบรกดาวน์', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11867' },
    lab5:  { title: 'ใบงานที่ 5: คุณสมบัติทางไฟฟ้าและการทดสอบลูกถ้วยฉนวน (2D/3D/เสมือนจริง)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11868' },
    lab6:  { title: 'ใบงานที่ 6: การสร้างและวัดแรงดันสูงกระแสตรง (HVDC)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11869' },
    lab7:  { title: 'ใบงานที่ 7: การสร้างและวัดแรงดันสูงกระแสตรงด้วยออสซิลโลสโคป', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11870' },
    lab8:  { title: 'ใบงานที่ 8: การสร้างและวัดแรงดันสูงอิมพัลส์ (1.2/50 µs)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11871' },
    lab9:  { title: 'ใบงานที่ 9: การวัดแรงดันอิมพัลส์ฟ้าผ่ารูปคลื่นตัด (Impulse Chopper)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11872' },
    lab10: { title: 'ใบงานที่ 10: อิมพัลส์ขั้วลบและ Trigger ทรงกลม (Trigatron)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11873' },
    lab11: { title: 'ใบงานที่ 11: การหาค่าแรงดันวาบไฟตามผิวอิมพัลส์วิกฤติ 50% (U50%)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11874' },
    lab12: { title: 'ใบงานที่ 12: การวัดความต้านทานดิน (Ground Resistance)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11875' },
    lab13: { title: 'ใบงานที่ 13: การเกิดแรงดันเกินในระบบไฟฟ้ากำลัง (Overvoltages)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11882' },
    lab14: { title: 'ใบงานที่ 14: การเบรกดาวน์ในฉนวนของแข็ง (Solid Dielectrics)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11884' },
    lab15: { title: 'ใบงานที่ 15: การจัดความสัมพันธ์ฉนวน (Insulation Coordination)', url: 'https://moodle.rmutl.ac.th/mod/assign/view.php?id=11886' },
  };

  function buildModal() {
    if (document.getElementById('hvMoodleModal')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop no-print';
    backdrop.id = 'hvMoodleModal';
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:520px;" role="dialog" aria-modal="true" aria-labelledby="hvMoodleTitle">
        <div class="modal-header">
          <h3 id="hvMoodleTitle">📤 ส่งใบงาน PDF เข้า RMUTL Moodle</h3>
          <button type="button" class="modal-close" id="hvMdlCloseX">&times;</button>
        </div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:12px;">
          <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">
            <strong id="hvMdlLabTitle" style="color:var(--navy-900);">ใบงานที่ 1</strong><br>
            ทำตาม 2 ขั้นตอนเพื่อบันทึกเป็นไฟล์ PDF แล้วอัปโหลดส่งในระบบ RMUTL Moodle
          </p>

          <div class="moodle-step-card">
            <div>
              <strong>ขั้นตอนที่ 1: บันทึกเป็นไฟล์ PDF</strong>
              <small>ในหน้าพิมพ์ให้เลือกปลายทางเป็น "Save as PDF"</small>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="hvMdlBtnPdf">🖨️ Save PDF</button>
          </div>

          <div class="moodle-step-card">
            <div>
              <strong>ขั้นตอนที่ 2: ดาวน์โหลดข้อมูล (ตัวเลือก)</strong>
              <small>สำหรับแนบไฟล์ตารางผลการทดลองเพิ่มเติม</small>
            </div>
            <button type="button" class="btn btn-sm" id="hvMdlBtnCsv">📊 JSON/CSV</button>
          </div>

          <div class="moodle-step-card" style="border-color:#fdba74;background:#fff7ed;">
            <div>
              <strong>ขั้นตอนที่ 3: อัปโหลดไฟล์ใน Moodle</strong>
              <small>เปิดหน้า Assignment ของใบงานนี้โดยตรง</small>
            </div>
            <a id="hvMdlLink" href="${COURSE_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-moodle btn-sm">เปิด Moodle ↗</a>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-sm" id="hvMdlCloseBtn">ปิดหน้าต่าง</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const close = () => backdrop.classList.remove('open');
    document.getElementById('hvMdlCloseX').addEventListener('click', close);
    document.getElementById('hvMdlCloseBtn').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.getElementById('hvMdlBtnPdf').addEventListener('click', () => window.print());
    document.getElementById('hvMdlBtnCsv').addEventListener('click', () => {
      const labId = window.HVLab.activeLab || 'lab1';
      if (labId === 'lab5' && document.getElementById('l5s_btnExportCsv')) {
        document.getElementById('l5s_btnExportCsv').click();
        return;
      }
      const raw = localStorage.getItem(`rmutl_engee121_${labId}_v1`) || '{}';
      const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ENGEE121_${labId}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  function openModal() {
    buildModal();
    const labId = window.HVLab.activeLab || 'lab1';
    const info = ASSIGNMENTS[labId] || ASSIGNMENTS.lab1;
    document.getElementById('hvMdlLabTitle').textContent = info.title;
    document.getElementById('hvMdlLink').href = info.url;
    document.getElementById('hvMoodleModal').classList.add('open');
  }

  function init() {
    const actions = document.querySelector('.topbar-actions');
    if (actions && !document.getElementById('btnSubmitMoodle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btnSubmitMoodle';
      btn.className = 'btn btn-moodle btn-sm';
      btn.textContent = '📤 ส่งใบงาน Moodle';
      btn.title = 'บันทึก PDF และเปิดหน้าส่งงานใน RMUTL Moodle';
      btn.addEventListener('click', openModal);
      actions.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { openModal, ASSIGNMENTS };
})();
