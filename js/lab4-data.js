/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Experiment No. 4: Insulation Screen (การฉนวน)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB4 = {
  id: 'lab4',
  experimentNo: 'Experiment No. 4',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update 15 November 2025)',
  titleTh: 'การศึกษาผลของความดันอากาศและชนิดของตัวกลางฉนวนต่อแรงดันเบรกดาวน์',
  titleEn: 'Investigation of the Effects of Air Pressure and Insulating Media on Breakdown Voltage',

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 4, name: 'Silicon Rectifier', type: 'GS 140', qty: 2 },
    { no: 5, name: 'Smoothing Capacitor', type: 'CS 25', qty: 2 },
    { no: 6, name: 'Measuring Sphere Gap', type: 'MF', qty: 1 },
    { no: 7, name: 'Insulating Rod', type: 'IS', qty: 1 },
    { no: 8, name: 'Connecting Cup', type: 'K', qty: 4 },
    { no: 9, name: 'Floor Pedestal', type: 'F(S)', qty: 3 },
    { no: 10, name: 'Connecting Rod', type: 'V', qty: 1 },
    { no: 11, name: 'Spacer Tube', type: 'D', qty: 3 },
    { no: 12, name: 'Electrode', type: 'EL', qty: 1 },
    { no: 13, name: 'Earthing Switch', type: 'ES', qty: 1 },
    { no: 14, name: 'Earthing Rod', type: 'Est.', qty: 1 },
    { no: 15, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 16, name: 'DC Voltmeter', type: 'DGM', qty: 1 },
    { no: 17, name: 'Load Resistor', type: 'RL 25', qty: 1 },
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรการทดลองดังรูปที่ 4-1 (เชื่อมชุดทดสอบ Oil Test Vessel / Vacuum / Compressed Air)' },
    { id: 2, text: 'นำไม้กราวด์ (Earthing Rod) ไว้ที่ตำแหน่งให้ถูกต้อง โดยสังเกตหลอดไฟสีเหลืองกระพริบบนประตูจะดับลง', critical: true },
    { id: 3, text: 'ทำการปิดประตูห้องทดลองให้สนิท โดยสังเกตไฟสีแดงกระพริบที่ประตูจะดับลง', critical: true },
    {
      id: 4,
      text: 'ทำการบิดกุญแจ Main Switch → Control Switch',
      warning: 'หากบิดกุญแจแล้วไฟไม่ขึ้น ให้สังเกตหลอดไฟที่ประตูว่าดับลงทั้ง 3 ดวงหรือไม่ หากมีหลอดใดกระพริบให้แก้ไขจนหลอดดับทุกดวง',
    },
    { id: 5, text: 'กดปุ่ม Test Light เพื่อเช็คว่าหลอดขาดหรือไม่' },
    { id: 6, text: 'สังเกตให้แน่ใจว่า Regulated Voltage Display มีค่าเป็นศูนย์ (0.0 V)' },
    { id: 7, text: 'ทำการเลือกย่านวัดของ AC Peak Voltmeter เป็นค่ายอด (Û) กดปุ่ม Reset 1 ครั้ง' },
    {
      id: 8,
      text: 'ก่อนทำการวัด ให้กด Switch HV Primary ON จากนั้นกด Switch HV Secondary ON จะได้ยินเสียงกริ่งดัง 1 ครั้งเป็นเวลา 3 วินาที',
      critical: true,
      warning: '! ห้ามเข้าไปในพื้นที่ทดลองโดยเด็ดขาด ขณะจ่ายแรงดันสูง',
    },
    { id: 9, text: 'ปรับความเร็วของ Voltage Regulator ต่ำสุดไปทางซ้ายมือ เพิ่มแรงดันขึ้นอย่างช้าๆ โดยใช้ปุ่ม Slow Voltage จนกระทั่งเกิดเบรกดาวน์ จากนั้นกดปุ่ม Emergency และบันทึกค่าที่อ่านได้จาก AC Peak Voltmeter ลงในตาราง' },
    { id: 10, text: 'กดปุ่ม HV Secondary OFF' },
    { id: 11, text: 'กดปุ่ม HV Primary OFF' },
    { id: 12, text: 'ปรับเปลี่ยนระยะแกป/ความดันตามตารางการทดลอง แล้วทำซ้ำขั้นตอนที่ 1–12 โดยเปลี่ยนตัวกลางจากน้ำมันหม้อแปลงเป็นชุดทดลองสุญญากาศและอากาศอัดตามลำดับ' },
    { id: 13, text: 'บิดกุญแจ Control Switch → Main Switch และใช้ไม้กราวด์คลายประจุเมื่อเสร็จสิ้นการทดลอง', critical: true },
  ],

  defaultTables: {
    oil: [
      { label: '0.2', sphere: '', plate: '', point: '' },
      { label: '0.4', sphere: '', plate: '', point: '' },
      { label: '0.6', sphere: '', plate: '', point: '' },
      { label: '0.8', sphere: '', plate: '', point: '' },
    ],
    vacuum: [
      { label: '-30 inHg', sphere: '', plate: '', point: '' },
      { label: '-20 inHg', sphere: '', plate: '', point: '' },
      { label: '-10 inHg', sphere: '', plate: '', point: '' },
      { label: '0 inHg', sphere: '', plate: '', point: '' },
    ],
    compressed: [
      { label: '30 psi', sphere: '', plate: '', point: '' },
      { label: '20 psi', sphere: '', plate: '', point: '' },
      { label: '10 psi', sphere: '', plate: '', point: '' },
      { label: '0 psi', sphere: '', plate: '', point: '' },
    ],
  },

  demoTables: {
    oil: [
      { label: '0.2', sphere: '24.5', plate: '26.2', point: '17.8' },
      { label: '0.4', sphere: '42.0', plate: '45.8', point: '26.5' },
      { label: '0.6', sphere: '56.4', plate: '61.5', point: '34.2' },
      { label: '0.8', sphere: '68.2', plate: '74.0', point: '40.8' },
    ],
    vacuum: [
      { label: '-30 inHg', sphere: '64.0', plate: '69.5', point: '42.5' },
      { label: '-20 inHg', sphere: '53.5', plate: '58.0', point: '35.0' },
      { label: '-10 inHg', sphere: '42.0', plate: '45.5', point: '26.5' },
      { label: '0 inHg', sphere: '31.7', plate: '33.2', point: '14.2' },
    ],
    compressed: [
      { label: '30 psi', sphere: '86.5', plate: '92.0', point: '52.0' },
      { label: '20 psi', sphere: '69.0', plate: '74.5', point: '41.5' },
      { label: '10 psi', sphere: '51.5', plate: '55.0', point: '29.0' },
      { label: '0 psi', sphere: '31.7', plate: '33.2', point: '14.2' },
    ],
  },
};
