/**
 * Experiment No. 13 Schema: Overvoltages in Power Systems
 * Covers IEC 60071-1 overvoltage classes:
 *   1. Temporary Overvoltage (TOV)
 *   2. Switching Overvoltage (SOV)
 *   3. Lightning Overvoltage (LOV)
 *   4. Travelling Wave (Reflection & Transmission)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB13 = {
  id: 'lab13',
  experimentNo: 'Experiment No. 13',
  titleTh: 'การเกิดแรงดันเกินในระบบไฟฟ้ากำลัง (Overvoltages in Power Systems)',
  titleEn: 'Overvoltages in Power Systems — TOV, SOV, LOV & Travelling Wave',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025',

  comparisonTable: [
    {
      type: 'Temporary Overvoltage (TOV)',
      cause: 'Single Line-to-Ground fault, Load Rejection, Ferranti effect, Ferroresonance',
      freq: '50 Hz (ความถี่กำลัง)',
      duration: '0.1 s – หลายวินาที/นาที',
      pu: '1.2 – 1.73 p.u.',
      protection: 'ระบบกราวด์, รีเลย์ป้องกัน, Shunt Reactor',
    },
    {
      type: 'Switching Overvoltage (SOV)',
      cause: 'การสับเบรกเกอร์สายส่งเปล่า, Reclosing (Trapped charge), Capacitor bank',
      freq: '50 Hz – 5 kHz (Damped)',
      duration: '20 µs – 20 ms (เช่น 250/2500 µs)',
      pu: '1.8 – 3.5 p.u.',
      protection: 'Pre-Insertion Resistor (PIR), ZnO Surge Arrester',
    },
    {
      type: 'Lightning Overvoltage (LOV)',
      cause: 'ฟ้าผ่าลงสายส่งโดยตรง (Direct) หรือฟ้าผ่าเหนี่ยวนำ (Induced)',
      freq: 'ความถี่สูงมาก (Front ~1.2 µs)',
      duration: '1 – 100 µs (1.2/50 µs)',
      pu: '4.0 – 10+ p.u.',
      protection: 'Overhead Ground Wire (OHGW), ZnO Arrester, Arcing Horn',
    },
    {
      type: 'Travelling Wave',
      cause: 'คลื่นแรงดันเคลื่อนที่บนสายส่งแล้วชนจุดต่อที่ Z₁ ≠ Z₂',
      freq: 'ขึ้นกับรูปคลื่นต้นกำเนิด',
      duration: 'ระดับ µs – ms (ตามความยาวสาย L)',
      pu: 'τ = 2Z₂/(Z₁+Z₂) สูงสุด 2.0× (ปลายเปิด)',
      protection: 'Matching Impedance, Surge Arrester ที่ปลายสาย/หม้อแปลง',
    },
  ],

  questions: [
    'เปรียบเทียบความแตกต่างระหว่าง Temporary Overvoltage (TOV), Switching Overvoltage (SOV) และ Lightning Overvoltage (LOV) ในด้านระยะเวลา ขนาดแรงดัน (p.u.) และผลต่อฉนวน',
    'เหตุใดการสับวงจรสายส่งเปล่าที่มีประจุตกค้าง (Trapped Charge) จึงทำให้เกิด Switching Overvoltage สูงขึ้น และตัวต้านทาน PIR ช่วยลดแรงดันเกินได้อย่างไร',
    'อธิบายปรากฏการณ์การสะท้อนและส่งผ่านคลื่นแรงดันเมื่อ Z₂ = ∞ (ปลายเปิด), Z₂ = 0 (ลัดวงจร) และ Z₂ = Z₁ (Matched Load) พร้อมยกตัวอย่างจุดเสี่ยงในระบบไฟฟ้าจริง',
    'กับดักฟ้าผ่า (ZnO Surge Arrester) ช่วยป้องกันหม้อแปลงกำลังที่ปลายสายส่งจากแรงดันเกินฟ้าผ่าและคลื่นสะท้อนได้อย่างไร',
  ],
};
