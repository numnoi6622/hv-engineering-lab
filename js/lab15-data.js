/**
 * Experiment No. 15 Schema: Insulation Coordination (22 kV Distribution Transformer Case Study)
 * Integrates data from Labs 5, 8, 9, 11, and 12.
 * References: IEC 60071-1:2019, IEC 60071-2:2023
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB15 = {
  id: 'lab15',
  experimentNo: 'Experiment No. 15',
  titleTh: 'การจัดความสัมพันธ์ฉนวนในระบบไฟฟ้ากำลัง (Insulation Coordination)',
  titleEn: 'Insulation Coordination — 22 kV Transformer Protection (IEC 60071)',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025',

  linkedLabs: [
    { lab: 'Lab 5', topic: 'ลูกถ้วยฉนวน (Dry/Wet Flashover & Pollution)', role: 'ประเมินระดับฉนวนภายนอกสายส่ง 22 kV' },
    { lab: 'Lab 8', topic: 'Impulse Voltage 1.2/50 µs', role: 'รูปคลื่นมาตรฐานทดสอบ BIL ของหม้อแปลง' },
    { lab: 'Lab 9', topic: 'Impulse Chopper / Lightning Arrester', role: 'การตัดยอดแรงดันเกินและลักษณะ V–t Curve' },
    { lab: 'Lab 11', topic: 'U50% Critical Impulse Flashover', role: 'ค่าความคงทนอิมพัลส์ของลูกถ้วย 22 kV (ANSI 52-1 ≈ 100 kV)' },
    { lab: 'Lab 12', topic: 'Ground Resistance (R_E)', role: 'ความต้านทานดินของ Arrester มีผลต่อแรงดันตกคร่อม I·R_E' },
  ],

  questions: [
    'เหตุใดในการออกแบบป้องกันหม้อแปลง 22 kV จึงต้องให้ระยะเผื่อป้องกัน (Protection Margin) มากกว่าหรือเท่ากับ 20% ตามแนวทาง IEC 60071-2',
    'สายต่อเชื่อมของ Surge Arrester (Lead length) และค่าความต้านทานดิน R_E (จากใบงานที่ 12) ส่งผลต่อแรงดันที่ขั้วหม้อแปลงอย่างไร',
    'หากผลการตรวจสอบความสัมพันธ์ฉนวนได้ "ต้องปรับปรุง" (PM < 20%) วิศวกรควรปรับแก้ปัจจัยใดบ้าง',
  ],
};
