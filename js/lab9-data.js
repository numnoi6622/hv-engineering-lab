/**
 * Experiment No. 9 Schema: Lightning Impulse Chopper Measurement through Oscilloscope
 * RMUTL Chiang Rai - ENGEE 121 (Rev. 2025, pp. 86–93)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB9 = {
  id: 'lab9',
  experimentNo: 'Experiment No. 9',
  titleTh: 'การวัดแรงดันอิมพัลส์ฟ้าผ่ารูปคลื่นตัดด้วยออสซิลโลสโคป',
  titleEn: 'Lightning Impulse Chopper Measurement through Oscilloscope',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (Update November 25)',

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Impulse Capacitor', type: 'CS 25 nF', qty: 1 },
    { no: 4, name: 'Load Capacitor (Chopping)', type: 'CB 1200 pF', qty: 1 },
    { no: 5, name: 'Silicon Rectifier', type: 'GS 140', qty: 2 },
    { no: 6, name: 'Measuring Resistor', type: 'RM 240 MΩ', qty: 1 },
    { no: 7, name: 'Charging Resistor', type: 'RL 45 kΩ', qty: 1 },
    { no: 8, name: 'Wavefront Resistor', type: 'RD 350 Ω', qty: 1 },
    { no: 9, name: 'Wavetail Resistor', type: 'RE 2400 Ω', qty: 1 },
    { no: 10, name: 'Sphere Gap', type: 'KF', qty: 1 },
    { no: 11, name: 'Drive for Sphere Gap', type: 'AKF', qty: 1 },
    { no: 12, name: 'Insulating Rod', type: 'IS', qty: 2 },
    { no: 13, name: 'Connecting Cup', type: 'K', qty: 7 },
    { no: 14, name: 'Floor Pedestal', type: 'F(S)', qty: 7 },
    { no: 15, name: 'Spacer Tube', type: 'D', qty: 5 },
    { no: 16, name: 'Electrode', type: 'EL', qty: 3 },
    { no: 17, name: 'Earthing Switch', type: 'ES', qty: 1 },
    { no: 18, name: 'Earthing Rod', type: 'Est.', qty: 1 },
    { no: 19, name: 'HV Connection', type: 'HSV', qty: 2 },
    { no: 20, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 21, name: 'DC Voltmeter', type: 'DGM', qty: 1 },
    { no: 22, name: 'Impulse Voltmeter', type: 'DSTM', qty: 1 },
    { no: 23, name: 'Low Voltage Divider', type: 'NTZ', qty: 1 },
    { no: 24, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 25, name: 'Oscilloscope', type: 'Tektronix TBS2102', qty: 1 },
    { no: 26, name: 'Measuring Sphere Gap', type: 'MF 15', qty: 1 },
    { no: 27, name: 'Lightning Arrester', type: 'Specimen', qty: 1 },
  ],

  scopeSettings: [
    ['Probe attenuation', '100x', 'Vertical Scale', '50 V (Pos: -150 V)'],
    ['Trigger Mode / Source', 'Edge / CH1', 'Sweep Mode', 'Single'],
    ['Horizontal (Wave tail)', '5 µs/div (Pos: 25 µs)', 'Horizontal (Wave front)', '200 ns/div'],
    ['Measure / Cursor', 'CH1 — Vmax', 'Cursor Setup', 'Manual (CH1)'],
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรตามรูปที่ 9-2 โดยต่อเพิ่ม Lightning Arrester และ Measuring Sphere Gap ขนานกับ CB' },
    { id: 2, text: 'ตรวจสอบสัญญาณไฟที่ประตูว่าดับสนิททุกดวง', critical: true },
    { id: 3, text: 'เปิดสวิตช์หลักและสวิตช์ควบคุม ตรวจสอบให้แน่ใจว่าแรงดันอยู่ในระดับต่ำสุดก่อนจ่ายไฟให้กับหม้อแปลง' },
    { id: 4, text: 'ตรวจเช็คสัญญาณไฟที่โต๊ะควบคุมว่าใช้งานได้ปกติทุกดวง และสัญญาณกริ่งดังปกติ' },
    { id: 5, text: 'กดสวิตช์ ON HV Primary สังเกตแท่งกราวด์จะจากออกจากตัวคาปาซิเตอร์', critical: true },
    { id: 6, text: 'กดสวิตช์เปิด DSTM (Impulse Peak Voltmeter)' },
    { id: 7, text: 'เลือกขั้วของแหล่งจ่ายโดยการกดปุ่ม Polarity (+/-)' },
    { id: 8, text: 'กดปุ่ม Reset 1 ครั้ง จากนั้นกดปุ่ม AC/DC ให้หลอดไฟ Impulse สว่าง' },
    { id: 9, text: 'ต่อสายจากออสซิลโลสโคปเพื่อวัดรูปคลื่นกับเครื่อง DGM / Divider' },
    { id: 10, text: 'กดสวิตช์เปิด DGM และออสซิโลสโคป Tektronix TBS2102' },
    { id: 11, text: 'ตั้งค่าสโคปตามตาราง (100x, 50 V/div, Single Trigger, 5 µs/div สำหรับหางคลื่น หรือ 200 ns/div สำหรับหน้าคลื่น)' },
    { id: 12, text: 'กดสวิตช์ ON HV Secondary จะได้ยินเสียงกริ่งดังขึ้น 1 ครั้ง ไฟสีแดงสว่าง', critical: true },
    { id: 13, text: 'ปรับระยะแกปทรงกลม (KF) ประมาณ 25 mm และเครื่องวัดทรงกลม 20 mm และ 30 mm' },
    { id: 14, text: 'ค่อยๆ ปรับแหล่งจ่ายไฟจนเกิดวาบไฟตามผิวที่แกปทรงกลม บันทึกค่าและรูปคลื่นจากออสซิลโลสโคป' },
    { id: 15, text: 'ปรับเครื่องวัดทรงกลม 1 cm แรงดันอินพุต 50 V ปรับระยะ KF จนเกิดวาบไฟ และบันทึกรูปคลื่นที่ตัดได้' },
  ],
};
