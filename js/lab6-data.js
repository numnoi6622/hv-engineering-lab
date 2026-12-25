/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Experiment No. 6: Generation and Measurement of DC High-Voltage
 * (การสร้างและวัดแรงดันสูงกระแสตรง)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB6 = {
  id: 'lab6',
  experimentNo: 'Experiment No. 6',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (15 November 2025)',
  titleTh: 'การสร้างและวัดแรงดันสูงกระแสตรง',
  titleEn: 'Generation and Measurement of DC High-Voltage',
  transformerRatio: 450,

  chargeStepsV: [15, 25, 50, 75, 100, 125, 150, 175, 200, 220],
  dischargeStepsV: [220, 200, 175, 150, 125, 100, 75, 50, 25, 15],

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 4, name: 'Silicon Rectifier', type: 'GS 140', qty: 2 },
    { no: 5, name: 'Smoothing Capacitor', type: 'CS 25', qty: 1 },
    { no: 6, name: 'Measuring Resistor', type: 'RM 240', qty: 1 },
    { no: 7, name: 'Insulating Rod', type: 'IS', qty: 1 },
    { no: 8, name: 'Connecting Cup', type: 'K', qty: 4 },
    { no: 9, name: 'Floor Pedestal', type: 'F(S)', qty: 4 },
    { no: 10, name: 'HSV Flexible Conr.', type: 'HSV', qty: 2 },
    { no: 11, name: 'Spacer Tube', type: 'D', qty: 2 },
    { no: 12, name: 'Electrode', type: 'EL', qty: 3 },
    { no: 13, name: 'Earthing Switch', type: 'ES', qty: 1 },
    { no: 14, name: 'Earthing Rod', type: 'Est.', qty: 1 },
    { no: 15, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 16, name: 'DC Voltmeter', type: 'DGM', qty: 1 },
  ],

  steps: [
    { id: 1, text: 'เปิดสวิตช์หลักที่ด้านซ้ายมือของโต๊ะควบคุม' },
    { id: 2, text: 'บิดกุญแจ Main Switch ก่อน จากนั้นบิดกุญแจ Control Switch' },
    { id: 3, text: 'กดเปิดสวิตช์ DGM DC Voltmeter (รูป 6-6 B) ตั้งย่านวัดที่ 280 MΩ (รูป 6-6 C)' },
    { id: 4, text: 'กดเปิดสวิตช์ DSM Peak Voltmeter กด Reset 1 ครั้ง และตั้งค่าย่านวัดเป็นค่ายอด (Û)' },
    { id: 5, text: 'กดสวิตช์ HV Primary ON สังเกตหลอดไฟสีเขียวที่โต๊ะควบคุมจะติดสว่าง (รูป 6-6 A)' },
    { id: 6, text: 'กดสวิตช์ HV Secondary ON สวิตช์กราวด์จะดึงลงขนานกับพื้น หลอดไฟสีแดงและ Earthing Switch Open-HV จะติดสว่าง', critical: true },
    { id: 7, text: 'เพิ่มค่า Regulated Voltage อย่างช้าๆ ทีละค่าตามตาราง 6-1 (15 → 220 V)' },
    { id: 8, text: 'บันทึกค่าที่อ่านได้จากมิเตอร์แต่ละตัว แรงดันที่ตัวเก็บประจุ (D) และกระแสชาร์จประจุ (E)' },
    { id: 9, text: 'ลดแรงดันไฟฟ้าขาเข้าอย่างช้าๆ ทีละสเต็ปตามตาราง 6-2 (220 → 15 V)' },
    { id: 10, text: 'จดบันทึกค่าแรงดันอินพุต แรงดันที่ตัวเก็บประจุ และกระแสคายประจุ' },
    { id: 11, text: 'ลดแรงดันอัดประจุเป็นศูนย์และตรวจสอบให้แน่ใจว่าแรงดันคงค้างหมดแล้ว' },
    { id: 12, text: 'กด HV Secondary OFF → HV Primary OFF → ปิดกุญแจ Control Switch → ปิดกุญแจ Main Switch', critical: true },
  ],

  questions: [
    { id: 'q1', no: 1, prompt: 'การทดลองนี้ไม่ได้มีการต่อช่องว่างทรงกลมแต่มีเสียงดังเกิดขึ้นอย่างทันทีทันใด เสียงที่เกิดขึ้นนั้นเกิดจากอะไร', placeholder: 'อธิบายเหตุผล เช่น เสียงการวาบไฟ/โคโรนาหรือการดีสชาร์จประจุไฟฟ้าจากตัวเก็บประจุ (CS 25) หรือสวิตช์กราวด์ (ES) คลายประจุ...' },
    { id: 'q2', no: 2, prompt: 'แรงดันกระแสตรงกับแรงดันกระแสสลับมีความสัมพันธ์กันอย่างไร', placeholder: 'อธิบายความสัมพันธ์ U_dc ≈ √2 × U_rms (ค่ายอดของ AC เมื่อผ่านวงจรเรกติฟายเออร์ครึ่งคลื่น) และ U_dc ≈ 2U_T - 2Id/(3fC) สำหรับวงจรทวีแรงดัน...' },
    { id: 'q3', no: 3, prompt: 'Ripple (แรงดันระลอก) คืออะไร', placeholder: 'อธิบายความหมายของแรงดันระลอก δU = Id/(2fC) และ Ripple factor r = δU/Udc ที่เกิดจากการอัดและคายประจุของตัวเก็บประจุกรองกระแส...' },
  ],

  demoCharge: [
    { a: 15, d: '9.4', e: '0.02' },
    { a: 25, d: '15.8', e: '0.04' },
    { a: 50, d: '31.5', e: '0.09' },
    { a: 75, d: '47.2', e: '0.14' },
    { a: 100, d: '62.8', e: '0.19' },
    { a: 125, d: '78.4', e: '0.24' },
    { a: 150, d: '93.8', e: '0.29' },
    { a: 175, d: '109.1', e: '0.35' },
    { a: 200, d: '124.2', e: '0.41' },
    { a: 220, d: '136.0', e: '0.46' },
  ],

  demoDischarge: [
    { a: 220, d: '136.0', f: '0.46' },
    { a: 200, d: '126.2', f: '0.39' },
    { a: 175, d: '111.5', f: '0.32' },
    { a: 150, d: '96.4', f: '0.26' },
    { a: 125, d: '81.0', f: '0.21' },
    { a: 100, d: '65.5', f: '0.16' },
    { a: 75, d: '49.8', f: '0.11' },
    { a: 50, d: '34.2', f: '0.07' },
    { a: 25, d: '18.5', f: '0.03' },
    { a: 15, d: '12.1', f: '0.01' },
  ],
};
