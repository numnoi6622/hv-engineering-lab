# วิธีตั้งค่าส่งงานออนไลน์เข้า Google Sheet (ENGEE 121)

1. เปิด Google Sheets แล้วสร้างไฟล์ใหม่ เช่น **`ENGEE 121 Submissions`**
2. คลิกเมนู **Extensions → Apps Script**
3. ลบโค้ดเดิมออกทั้งหมด แล้วคัดลอกโค้ดจาก [Code.gs](./Code.gs) ไปวางและกด **Save**
4. คลิก **Deploy → New deployment**
   - เลือกประเภท: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - กด **Deploy** (อนุญาตสิทธิ์ถ้ามีหน้าต่างแจ้งเตือน)
5. คัดลอก **Web app URL** (`https://script.google.com/macros/s/....../exec`) ไปวางได้ 2 วิธี:
   - **แบบถาวร (แนะนำสำหรับอาจารย์):** วางในตัวแปร `DEFAULT_ENDPOINT` ในไฟล์ `js/gsheet-submit.js` แล้ว push ขึ้น GitHub Pages เพื่อให้นักศึกษาทุกคนกดส่งเข้าชีตเดียวกันได้ทันทีโดยไม่ต้องตั้งค่าเอง
   - **แบบรายเครื่อง:** กดปุ่ม **📊 ส่งเข้า Google Sheet** บนเว็บแล้ววาง URL ในช่อง "Google Apps Script URL"

เมื่อนักศึกษากดส่ง ระบบจะบันทึกทั้ง:
- แท็บรวม **`Submissions`**
- และแท็บแยกตามใบงานอัตโนมัติ (**`Lab 1` … `Lab 12`**)
