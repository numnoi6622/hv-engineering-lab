/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Experiment No. 8: Generation and Measurement of Impulse Voltage
 * (การสร้างและวัดแรงดันสูงอิมพัลส์)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB8 = {
  id: 'lab8',
  experimentNo: 'Experiment No. 8',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update November 25)',
  titleTh: 'การสร้างและวัดแรงดันสูงอิมพัลส์',
  titleEn: 'Generation and Measurement of Impulse Voltage',

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Impulse Capacitor', type: 'CS 25', qty: 1 },
    { no: 4, name: 'Load Capacitor', type: 'CB 1200', qty: 1 },
    { no: 5, name: 'Silicon Rectifier', type: 'GS 140', qty: 2 },
    { no: 6, name: 'Measuring Resistor', type: 'RM 240', qty: 1 },
    { no: 7, name: 'Charging Resistor', type: 'RL 45', qty: 1 },
    { no: 8, name: 'Wavefront Resistor', type: 'RD 350', qty: 1 },
    { no: 9, name: 'Wavetail Resistor', type: 'RE 2400', qty: 1 },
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
    { no: 22, name: 'Impulse Voltmeter', type: 'M400-IMP', qty: 1 },
    { no: 23, name: 'Low Voltage Divider', type: 'NTZ', qty: 1 },
    { no: 24, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 25, name: 'Oscilloscope Tektronix', type: 'TBS2102', qty: 1 },
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรตามรูปที่ 8-8 (Setup Part 1 & Part 2: CS 25, RD 350Ω, RE 2400Ω, CB 1200pF, KF, NTZ)' },
    { id: 2, text: 'ตรวจสอบสัญญาณไฟที่ประตูว่าดับสนิททุกดวง', critical: true },
    { id: 3, text: 'เปิดสวิตช์หลักและสวิตช์ควบคุม ตรวจสอบให้แน่ใจว่าแรงดันอยู่ในระดับต่ำสุดก่อนจ่ายไฟ' },
    { id: 4, text: 'ตรวจเช็คสัญญาณไฟและสัญญาณกริ่งที่โต๊ะควบคุมว่าทำงานปกติทุกดวง' },
    { id: 5, text: 'กดสวิตช์ ON HV Primary สังเกตแท่นกราวด์จะจากออกจากตัวคาปาซิเตอร์' },
    { id: 6, text: 'กดสวิตช์เปิด DSM, DGM และ M400-IMP (รูปที่ 8-10 B)' },
    { id: 7, text: 'เลือกขั้วของแหล่งจ่ายโดยกดปุ่ม Polarity (+/−) (รูปที่ 8-10 C)' },
    { id: 8, text: 'กดปุ่ม Reset 1 ครั้ง จากนั้นกดปุ่ม AC/DC ให้หลอดไฟ Impulse สว่าง (รูปที่ 8-10 D)' },
    { id: 9, text: 'ต่อสายจากออสซิลโลสโคป (TBS2102) เพื่อวัดรูปคลื่น และตั้งค่าตามตาราง (Probe 100x, 5 µs / 200 ns)' },
    { id: 10, text: 'กดสวิตช์ ON HV Secondary จะได้ยินเสียงกริ่ง 1 ครั้ง ไฟสีแดงสว่าง', critical: true },
    { id: 11, text: 'ปรับระยะแกปทรงกลม KF ประมาณ 2 cm และค่อยๆ ปรับแหล่งจ่ายจนเกิดวาบไฟที่แกปทรงกลม' },
    { id: 12, text: 'บันทึกค่า DSM, DGM, DSTM, กระแสชาร์จ/คายประจุ และรูปคลื่น T₁, T₂ ที่ระยะ 2, 3, 4, 5, 6 cm' },
  ],

  demoGaps: [
    { gap: 2, ubn: '59.0', vin: '96', dsm: '60.8', dgm: '60.2', dstm: '57.1', ich: '0.18', idis: '0.02' },
    { gap: 3, ubn: '85.5', vin: '138', dsm: '87.4', dgm: '86.8', dstm: '82.6', ich: '0.26', idis: '0.03' },
    { gap: 4, ubn: '109.0', vin: '175', dsm: '111.0', dgm: '110.2', dstm: '104.8', ich: '0.33', idis: '0.04' },
    { gap: 5, ubn: '130.0', vin: '205', dsm: '132.2', dgm: '131.5', dstm: '125.0', ich: '0.39', idis: '0.05' },
    { gap: 6, ubn: '149.0', vin: '220', dsm: '150.5', dgm: '149.8', dstm: '142.4', ich: '0.44', idis: '0.06' },
  ],
};
