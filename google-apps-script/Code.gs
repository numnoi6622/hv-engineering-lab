/**
 * ENGEE 121 High Voltage Engineering Laboratory — Google Sheets Receiver
 * ----------------------------------------------------------------------
 * วิธีติดตั้ง (ใช้เวลา ~2 นาที):
 * 1. สร้าง Google Sheet ใหม่ (เช่น "ENGEE121_Submissions")
 * 2. ไปที่ Extensions -> Apps Script -> ลบโค้ดเดิมออกแล้ววางโค้ดนี้ทั้งหมด
 * 3. กด Save -> Deploy -> New deployment
 *    - Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. กด Deploy และคัดลอก Web app URL (ลงท้ายด้วย /exec)
 * 5. นำ URL ไปวางในไฟล์ js/gsheet-submit.js (ตัวแปร DEFAULT_ENDPOINT)
 *    หรือวางในหน้าต่าง "ตั้งค่า URL" บนหน้าเว็บส่งงาน
 */

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. บันทึกลงชีตรวม "Submissions"
    var master = getOrCreateSheet_(ss, 'Submissions', [
      'Timestamp', 'Receipt Code', 'Lab ID', 'Lab No.', 'Lab Title',
      'Section', 'Group', 'Student Name(s)', 'Student ID(s)',
      'Conclusion / Summary', 'Raw Data (JSON)'
    ]);

    var now = new Date();
    var members = Array.isArray(payload.members) ? payload.members : [];
    var names = members.map(function (m) { return m.name || ''; }).filter(Boolean).join(', ');
    var ids = members.map(function (m) { return m.studentId || ''; }).filter(Boolean).join(', ');

    var row = [
      now,
      payload.receiptCode || '',
      payload.labId || '',
      payload.labNo || '',
      payload.labTitle || '',
      payload.section || '',
      payload.subGroup || '',
      names || payload.studentName || '',
      ids || payload.studentId || '',
      payload.conclusion || '',
      JSON.stringify(payload.labData || {})
    ];
    master.appendRow(row);

    // 2. บันทึกแยกแท็บตามใบงาน (เช่น Lab 1, Lab 2, ...)
    var tabName = payload.labNo ? ('Lab ' + payload.labNo) : 'Other';
    var labSheet = getOrCreateSheet_(ss, tabName, [
      'Timestamp', 'Receipt Code', 'Section', 'Group',
      'Student Name(s)', 'Student ID(s)', 'Conclusion / Summary', 'Raw Data (JSON)'
    ]);
    labSheet.appendRow([
      now,
      payload.receiptCode || '',
      payload.section || '',
      payload.subGroup || '',
      names || payload.studentName || '',
      ids || payload.studentId || '',
      payload.conclusion || '',
      JSON.stringify(payload.labData || {})
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, receiptCode: payload.receiptCode || '' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput('ENGEE 121 Google Sheets Submission Endpoint is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}

function getOrCreateSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#1e3a5f').setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}
