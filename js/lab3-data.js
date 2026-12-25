/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Experiment No. 3: The Break-down Voltage Characteristics of Electric Field
 * (ลักษณะสนามไฟฟ้าต่อแรงดันเบรกดาวน์)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB3 = {
  id: 'lab3',
  experimentNo: 'Experiment No. 3',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update 15 November 2025)',
  titleTh: 'ลักษณะสนามไฟฟ้าต่อแรงดันเบรกดาวน์',
  titleEn: 'The Break-down Voltage Characteristics of Electric Field',

  defaultGapsMm: [15, 20, 25, 30, 35, 40],

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 4, name: 'Silicon Rectifier', type: 'GS 140', qty: 2 },
    { no: 5, name: 'Smoothing Capacitor', type: 'CS 25', qty: 2 },
    { no: 6, name: 'Measuring Resistor', type: 'RM 250', qty: 1 },
    { no: 7, name: 'Measuring Sphere Gap', type: 'MF', qty: 1 },
    { no: 8, name: 'Insulating Rod', type: 'IS', qty: 1 },
    { no: 9, name: 'Connecting Cup', type: 'K', qty: 4 },
    { no: 10, name: 'Floor Pedestal', type: 'F(S)', qty: 3 },
    { no: 11, name: 'Connecting Rod', type: 'V', qty: 1 },
    { no: 12, name: 'Spacer Tube', type: 'D', qty: 3 },
    { no: 13, name: 'Electrode (Plate / Sphere / Point)', type: 'EL', qty: 1 },
    { no: 14, name: 'Earthing Switch', type: 'ES', qty: 1 },
    { no: 15, name: 'Earthing Rod', type: 'Est.', qty: 1 },
    { no: 16, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 17, name: 'Protective Resistor', type: 'Rp 10', qty: 1 },
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรตามรูปที่ 3-7 (เริ่มจากชุดอิเล็กโทรด Plate – Plate Gap)' },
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
    { id: 9, text: 'ปรับความเร็วของ Voltage Regulator ต่ำสุดไปทางซ้ายมือ เพิ่มแรงดันขึ้นอย่างช้าๆ โดยใช้ปุ่ม Slow Voltage จนกระทั่งเกิดเบรกดาวน์ที่ช่องว่างระหว่างอิเล็กโทรด จากนั้นกดปุ่ม Emergency บันทึกค่าจาก AC Peak Voltmeter ลงตาราง' },
    { id: 10, text: 'กดปุ่ม HV Secondary OFF ตามด้วย HV Primary OFF' },
    { id: 11, text: 'ปรับเปลี่ยนระยะแกปที่ 15, 20, 25, 30, 35 และ 40 mm' },
    { id: 12, text: 'บิดกุญแจ Control Switch → Main Switch และคลายประจุด้วยไม้กราวด์' },
    { id: 13, text: 'ทำการเปลี่ยนชนิดของอิเล็กโทรด (Sphere–Plane และ Point–Plate) เพื่อหาแรงดันเบรกดาวน์ตามชนิดของอิเล็กโทรด' },
    { id: 14, text: 'ทำการทดลองซ้ำตามข้อ 2–13 จนครบทั้ง 3 รูปแบบสนามไฟฟ้า', critical: true },
  ],

  /**
   * Standard field efficiency factor (Schwaiger factor, eta* = E_av / E_max)
   * - Plate-Plate (Uniform): eta* = 1.00
   * - Sphere-Plane (Weakly non-uniform, radius r mm, gap d mm):
   *     eta* = 1 / ( (d / (2r)) + 0.5 * sqrt((d/r)^2 + 4) )
   *   Wait: check Schwaiger standard approx for Sphere-Plane:
   *     p = (d + r) / r => Emax/Eav = f ≈ (p + sqrt(p^2 + 8)) / 4  (for concentric-approx)
   *     or classic Sphere-Plane approx: eta* = 0.9 / (0.9 + d/r)  (matches high-voltage lab handbooks)
   *   Actually let's use the exact textbook formula for Sphere-Plane:
   *     p = (d + r) / r -> eta* = 4 / (p + sqrt(p^2 + 8))  (Wait: at d=0, p=1 => 4/(1+3)=1.0! Smooth, exact!)
   *     Let's double check at d=25, r=25: p=2 => 4/(2+sqrt(12))=4/5.464=0.732 (classic!).
   * - Point-Plate (Highly non-uniform, tip radius r_tip mm, gap d mm):
   *     Hyperboloid formula: eta* = ln(4d / r_tip) inverted -> eta* = (r_tip / (2d)) * ln(4d / r_tip)
   */
  calcEtaStar(mode, gapMm, radiusMm) {
    const d = parseFloat(gapMm);
    const r = Math.max(0.1, parseFloat(radiusMm) || 1);
    if (!Number.isFinite(d) || d <= 0) return null;
    if (mode === 'plate') return 1.0;
    if (mode === 'sphere') {
      const p = (d + r) / r;
      const eta = 4 / (p + Math.sqrt(p * p + 8));
      return Math.min(1.0, Math.max(0.05, eta));
    }
    if (mode === 'point') {
      const ratio = (4 * d) / r;
      if (ratio <= 1.2) return 0.5;
      const eta = (r / (2 * d)) * Math.log(ratio);
      return Math.min(0.85, Math.max(0.02, eta));
    }
    return 1.0;
  },

  demoData: {
    plate: [
      { gap: 15, v: '92', i: '0.28', ub: '41.4' },
      { gap: 20, v: '121', i: '0.35', ub: '54.6' },
      { gap: 25, v: '149', i: '0.42', ub: '67.2' },
      { gap: 30, v: '176', i: '0.48', ub: '79.5' },
      { gap: 35, v: '202', i: '0.55', ub: '91.0' },
      { gap: 40, v: '226', i: '0.61', ub: '102.2' },
    ],
    sphere: [
      { gap: 15, v: '78', i: '0.24', ub: '35.2' },
      { gap: 20, v: '98', i: '0.30', ub: '44.5' },
      { gap: 25, v: '117', i: '0.34', ub: '52.8' },
      { gap: 30, v: '134', i: '0.39', ub: '60.4' },
      { gap: 35, v: '149', i: '0.44', ub: '67.3' },
      { gap: 40, v: '163', i: '0.48', ub: '73.5' },
    ],
    point: [
      { gap: 15, v: '35', i: '0.12', ub: '15.8' },
      { gap: 20, v: '42', i: '0.15', ub: '19.1' },
      { gap: 25, v: '48', i: '0.18', ub: '21.8' },
      { gap: 30, v: '54', i: '0.21', ub: '24.5' },
      { gap: 35, v: '60', i: '0.24', ub: '27.2' },
      { gap: 40, v: '66', i: '0.27', ub: '29.8' },
    ],
  },
};
