/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Experiment No. 7: Generation and Measurement of DC High-Voltage through Oscilloscope
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB7 = {
  id: 'lab7',
  experimentNo: 'Experiment No. 7',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update November 2025)',
  titleTh: 'การสร้างและวัดแรงดันสูงกระแสตรงด้วยออสซิลโลสโคป',
  titleEn: 'Generation and Measurement of DC High-Voltage through Oscilloscope',
  transformerRatio: 450,
  acPeakStepsKv: [5, 10, 15, 20, 25, 30],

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
    { no: 17, name: 'Load Resistor', type: 'RL 25', qty: 1 },
    { no: 18, name: 'Copper Sheet', type: 'CP', qty: 2 },
    { no: 19, name: 'Oscilloscope Tektronix', type: 'TBS2102', qty: 1 },
  ],

  scopeConfig: [
    ['Probe attenuation', '10x'],
    ['Vertical Scale', '50 mV / 300 mV'],
    ['Position', '-300 mV'],
    ['Trigger', 'Edge / CH1 / Auto'],
    ['Measure', 'Vmax, Vmin, Vav, Vp-p, Freq'],
    ['Horizontal Scale', '5 ms / 10 ms'],
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรการทดลองโดยเพิ่มโหลดความต้านทาน 280 MΩ ให้กับวงจรดังรูปที่ 7-4' },
    { id: 2, text: 'เปิดสวิตช์หลักที่ด้านซ้ายมือของโต๊ะควบคุม' },
    { id: 3, text: 'ต่อออสซิลโลสโคป (TBS2102) เข้ากับกล่องต่อ DGM ผ่านหม้อแปลง Isolate (รูปที่ 7-5)' },
    { id: 4, text: 'ตั้งค่าออสซิลโลสโคปตามตารางตั้งค่า (Probe 10x, Measure Vmax/Vmin/Vav/Vp-p)' },
    { id: 5, text: 'บิดกุญแจ Main Switch → Control Switch' },
    { id: 6, text: 'กดเปิด DGM DC Voltmeter ตั้งย่านวัดที่ 280 MΩ และ DSM Peak Voltmeter ตั้งค่ายอด (Û) กด Reset' },
    { id: 7, text: 'กด HV Primary ON → HV Secondary ON สังเกตไฟสีแดงและ Earthing Switch Open-HV', critical: true },
    { id: 8, text: 'เพิ่มค่า Regulated Voltage จน AC Peak (B) ถึง 5, 10, 15, 20, 25, 30 kV บันทึกค่าตาราง 7-1 (ขั้วบวก)' },
    { id: 9, text: 'ลดแรงดันเป็นศูนย์ กด OFF HV Secondary → OFF HV Primary → ปิดกุญแจ Control → Main' },
    { id: 10, text: 'กลับขั้วไดโอดทั้งสองตัว (รูปที่ 7-6) เพื่อทำการทดลองสร้างและวัด HVDC ขั้วลบ และบันทึกตาราง 7-2', critical: true },
  ],

  demoPos: [
    { a: '7.9', b: 5, d: '4.92', vmin: '4.78', vmax: '5.01', vav: '4.90', f: '0.02' },
    { a: '15.7', b: 10, d: '9.86', vmin: '9.60', vmax: '10.02', vav: '9.82', f: '0.04' },
    { a: '23.6', b: 15, d: '14.78', vmin: '14.42', vmax: '15.01', vav: '14.72', f: '0.05' },
    { a: '31.4', b: 20, d: '19.72', vmin: '19.24', vmax: '20.00', vav: '19.64', f: '0.07' },
    { a: '39.3', b: 25, d: '24.64', vmin: '24.06', vmax: '25.00', vav: '24.55', f: '0.09' },
    { a: '47.1', b: 30, d: '29.55', vmin: '28.88', vmax: '30.00', vav: '29.45', f: '0.11' },
  ],

  demoNeg: [
    { a: '7.9', b: 5, d: '-4.90', vmin: '-5.00', vmax: '-4.76', vav: '-4.88', f: '0.02' },
    { a: '15.7', b: 10, d: '-9.82', vmin: '-10.00', vmax: '-9.58', vav: '-9.80', f: '0.04' },
    { a: '23.6', b: 15, d: '-14.75', vmin: '-15.00', vmax: '-14.40', vav: '-14.70', f: '0.05' },
    { a: '31.4', b: 20, d: '-19.68', vmin: '-20.00', vmax: '-19.20', vav: '-19.60', f: '0.07' },
    { a: '39.3', b: 25, d: '-24.60', vmin: '-25.00', vmax: '-24.02', vav: '-24.50', f: '0.09' },
    { a: '47.1', b: 30, d: '-29.50', vmin: '-30.00', vmax: '-28.82', vav: '-29.40', f: '0.11' },
  ],
};
