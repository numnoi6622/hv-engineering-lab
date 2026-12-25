/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Worksheet 2 Schema & IEC 60052 / IEC 60060-1 (Publ. 60) Reference Data
 * Experiment No.2: Generation and Measurement of AC Voltage - Sphere Gap
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB2 = {
  id: 'lab2',
  experimentNo: 'Experiment No. 2',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update 15 November 2025)',
  titleTh: 'การสร้างและวัดแรงดันสูงกระแสสลับด้วยแกปทรงกลม',
  titleEn: 'Generation and Measurement of AC Voltage – Sphere Gap',
  sphereDiameterCm: 15,

  // Official IEC 60052 Table 2: Peak disruptive discharge voltage (kV peak) in air
  // Conditions: 20°C, 101.3 kPa (760 mmHg), one sphere earthed (AC power freq / DC / neg. impulse)
  // Step: 0.2 cm from 0.2 to 3.0 cm, then 0.5 cm from 3.5 to 15.0 cm.
  // Intermediate points between primary IEC 60052 rows are smoothly interpolated from standard anchors.
  iec60052Anchors: [
    { dCm: 0.0, d10: 0.0, d12_5: 0.0, d15: 0.0, d25: 0.0 },
    { dCm: 0.2, d10: 7.4, d12_5: 7.4, d15: 7.4, d25: 7.4 },
    { dCm: 0.5, d10: 16.8, d12_5: 16.8, d15: 16.8, d25: 16.8 },
    { dCm: 1.0, d10: 31.7, d12_5: 31.7, d15: 31.7, d25: 31.7 },
    { dCm: 1.5, d10: 45.5, d12_5: 45.5, d15: 45.5, d25: 45.5 },
    { dCm: 2.0, d10: 59.0, d12_5: 59.0, d15: 59.0, d25: 59.0 },
    { dCm: 2.5, d10: 71.0, d12_5: 72.5, d15: 72.5, d25: 72.5 },
    { dCm: 3.0, d10: 82.0, d12_5: 85.0, d15: 85.5, d25: 86.0 },
    { dCm: 3.5, d10: 91.5, d12_5: 97.0, d15: 98.0, d25: 99.0 },
    { dCm: 4.0, d10: 101.0, d12_5: 108.0, d15: 109.0, d25: 112.0 },
    { dCm: 4.5, d10: 109.0, d12_5: 119.0, d15: 120.0, d25: 125.0 },
    { dCm: 5.0, d10: 117.0, d12_5: 129.0, d15: 130.0, d25: 137.0 },
    { dCm: 6.0, d10: 131.0, d12_5: 146.0, d15: 149.0, d25: 161.0 },
    { dCm: 7.0, d10: 143.0, d12_5: 161.0, d15: 167.0, d25: 184.0 },
    { dCm: 7.5, d10: 148.0, d12_5: 168.0, d15: 175.0, d25: 195.0 },
    { dCm: 8.0, d10: null, d12_5: 174.0, d15: 183.0, d25: 206.0 },
    { dCm: 10.0, d10: null, d12_5: 196.0, d15: 214.0, d25: 244.0 },
    { dCm: 12.5, d10: null, d12_5: null, d15: 244.0, d25: 287.0 },
    { dCm: 15.0, d10: null, d12_5: null, d15: null, d25: 327.0 },
  ],

  iec60052Table2: [],

  buildIecTable() {
    const gaps = [];
    for (let i = 1; i <= 15; i++) {
      gaps.push(Number((i * 0.2).toFixed(1))); // 0.2, 0.4, ..., 3.0
    }
    for (let d = 3.5; d <= 15.0 + 1e-9; d += 0.5) {
      gaps.push(Number(d.toFixed(1))); // 3.5, 4.0, ..., 15.0
    }

    const interp = (dCm, key) => {
      const valid = this.iec60052Anchors.filter((a) => a[key] !== null);
      const maxD = valid[valid.length - 1].dCm;
      if (dCm > maxD) return null;
      const exact = valid.find((a) => Math.abs(a.dCm - dCm) < 1e-6);
      if (exact) return exact[key];
      for (let i = 0; i < valid.length - 1; i++) {
        const a = valid[i];
        const b = valid[i + 1];
        if (dCm > a.dCm && dCm < b.dCm) {
          const frac = (dCm - a.dCm) / (b.dCm - a.dCm);
          return Number((a[key] + frac * (b[key] - a[key])).toFixed(1));
        }
      }
      return null;
    };

    const anchorSet = new Set([0.2, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.5, 10.0, 12.5, 15.0]);
    this.iec60052Table2 = gaps.map((dCm) => ({
      dCm,
      d10: interp(dCm, 'd10'),
      d12_5: interp(dCm, 'd12_5'),
      d15: interp(dCm, 'd15'),
      d25: interp(dCm, 'd25'),
      isAnchor: anchorSet.has(dCm),
    }));
  },

  getUbnForGap(dCm, diamKey) {
    const k = diamKey || 'd15';
    const val = Number(dCm);
    const row = this.iec60052Table2.find((r) => Math.abs(r.dCm - val) < 1e-6);
    return row ? row[k] : null;
  },

  // Convenience map for D = 15 cm standard gaps (1.0 - 6.0 cm)
  standardUbn15: {
    10: 31.7,
    20: 59.0,
    30: 85.5,
    40: 109.0,
    50: 130.0,
    60: 149.0,
  },

  // IEC 60052 Air Density Correction Factor table (kd vs relative air density delta)
  iec60052KdTable: [
    { delta: 0.70, kd: 0.72 },
    { delta: 0.75, kd: 0.77 },
    { delta: 0.80, kd: 0.82 },
    { delta: 0.85, kd: 0.86 },
    { delta: 0.90, kd: 0.91 },
    { delta: 0.95, kd: 0.95 },
    { delta: 1.00, kd: 1.00 },
    { delta: 1.05, kd: 1.05 },
    { delta: 1.10, kd: 1.09 },
    { delta: 1.15, kd: 1.13 },
  ],

  gapDistancesMm: [10, 20, 30, 40, 50, 60],

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 4, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 5, name: 'Measuring Sphere Gap (D = 15 cm)', type: 'MF 15', qty: 1 },
    { no: 6, name: 'Charging Resistor', type: 'RH 10 M', qty: 1 },
    { no: 7, name: 'Connecting Rod', type: 'V', qty: 1 },
    { no: 8, name: 'Connecting Cup', type: 'K', qty: 2 },
    { no: 9, name: 'Floor pedestal', type: 'F(S)', qty: 1 },
    { no: 10, name: 'Earthing Rod', type: 'Est.', qty: 1 },
    { no: 11, name: 'Copper Sheet', type: 'CP', qty: 1 },
    { no: 12, name: 'บารอมิเตอร์ (Barometer)', type: 'BAR', qty: 1 },
    { no: 13, name: 'เครื่องวัดอุณหภูมิและความชื้นสัมพัทธ์', type: 'TEM', qty: 1 },
  ],

  photos: [
    {
      src: 'assets/images/lab2/fig2-3-equipment.jpg',
      fig: 'รูปที่ 2-3',
      title: 'วงจรและอุปกรณ์ชุดทดสอบแกปทรงกลมจริง (MF 15)',
      desc: 'หม้อแปลง TEO 100/10 ต่อผ่านตัวต้านทาน RH 10 M ไปยังตัวเก็บประจุ CM 100 แท่งต่อ V ถ้วยต่อ K แผ่นทองแดง CP และแกปทรงกลม MF 15',
    },
    {
      src: 'assets/images/lab2/fig2-4-control-desk.jpg',
      fig: 'รูปที่ 2-4',
      title: 'ตำแหน่งสวิตช์ตู้ควบคุมสำหรับการทดสอบเบรกดาวน์',
      desc: 'A. Voltage regulated Speed (ปรับช้าสุดไปทางซ้าย), B. Slow Speed (เพิ่มแรงดันขึ้นช้าๆ), และ C. Emergency Stop (กดทันทีเมื่อเกิดเบรกดาวน์)',
    },
    {
      src: 'assets/images/lab1/fig1-6-dsm-zoom.jpg',
      fig: 'อ้างอิง DSM Meter',
      title: 'การตั้งค่า AC Peak Voltmeter (DSM) สำหรับใบงานที่ 2',
      desc: 'ใบงานที่ 2 เลือกโหมดเป็นค่ายอด (Û) เพื่ออ่านแรงดันเบรกดาวน์ยอดคลื่น แล้วกด Reset 1 ครั้งก่อนทดสอบทุกครั้ง',
    },
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรตามรูปที่ 2-3 โดยทำความสะอาดผิวทรงกลมและปรับระยะแกปทรงกลม (MF 15) ที่ 1 cm (10 mm)' },
    { id: 2, text: 'บันทึกสภาวะบรรยากาศของห้องทดลอง: ความดันบรรยากาศ (mmHg), อุณหภูมิ (°C) และความชื้นสัมพัทธ์ (%)' },
    { id: 3, text: 'นำไม้กราวด์ (Earthing Rod) ไว้ที่ตำแหน่งให้ถูกต้อง โดยสังเกตหลอดไฟสีเหลืองกระพริบบนประตูจะดับลง', critical: true },
    { id: 4, text: 'ทำการปิดประตูห้องทดลองให้สนิท โดยสังเกตไฟสีแดงกระพริบที่ประตูจะดับลง', critical: true },
    {
      id: 5,
      text: 'ทำการบิดกุญแจ Main Switch → Control Switch',
      warning: 'หากบิดกุญแจแล้วไฟไม่ขึ้น ให้สังเกตหลอดไฟที่ประตูว่าดับลงทั้ง 3 ดวงหรือไม่ หากมีหลอดใดกระพริบให้แก้ไขจนหลอดดับทุกดวง',
    },
    { id: 6, text: 'กดปุ่ม Test Light เพื่อเช็คว่ามีหลอดขาดหรือไม่' },
    { id: 7, text: 'สังเกตให้แน่ใจว่า Regulated Voltage Display มีค่าเป็นศูนย์ (0.0 V)' },
    { id: 8, text: 'ทำการเลือกย่านวัดของ AC Peak Voltmeter เป็นค่ายอด (Û) และกดปุ่ม Reset 1 ครั้ง' },
    {
      id: 9,
      text: 'ก่อนทำการวัด ให้กด Switch HV Primary ON จากนั้นกด Switch HV Secondary ON จะได้ยินเสียงกริ่งดัง 1 ครั้ง (3 วินาที)',
      critical: true,
      warning: '! ห้ามเข้าไปในพื้นที่ทดลองโดยเด็ดขาด ขณะจ่ายแรงดันสูง',
    },
    { id: 10, text: 'ปรับความเร็วของ Voltage Regulator ต่ำสุด (ไปทางซ้ายมือ) เพิ่มแรงดันขึ้นอย่างช้าๆ ด้วยปุ่ม Slow Voltage จนกระทั่งเกิดเบรกดาวน์ที่แกปทรงกลม จากนั้นกดปุ่ม Emergency และบันทึกค่าจาก AC Peak Voltmeter ลงตาราง' },
    { id: 11, text: 'กดปุ่ม HV Secondary OFF' },
    { id: 12, text: 'กดปุ่ม HV Primary OFF' },
    { id: 13, text: 'ทำการปรับเปลี่ยนระยะแกปทรงกลมตามตาราง (10, 20, 30, 40, 50, 60 mm) แล้วทำซ้ำขั้นตอนที่ 1–12' },
    { id: 14, text: 'บิดกุญแจ Control Switch → Main Switch และใช้ไม้กราวด์คลายประจุเมื่อเสร็จสิ้นการทดลอง', critical: true },
  ],

  questions: [
    {
      id: 'q1',
      no: 1,
      prompt: 'ความต้านทานที่ต่อเข้าไปในวงจร (Charging Resistor RH 10 M) ทำหน้าที่อะไร',
      placeholder: 'อธิบายหน้าที่ของตัวต้านทานจำกัดกระแส เช่น จำกัดกระแสลัดวงจรขณะเกิดเบรกดาวน์ที่แกปทรงกลม ป้องกันความเสียหายต่อหม้อแปลงทดสอบ ลดคลื่นสะท้อน/แรงดันเกินชั่วขณะ และป้องกันผิวทรงกลมเป็นรอยไหม้...',
    },
    {
      id: 'q2',
      no: 2,
      prompt: 'ระดับของแรงดันเบรกดาวน์สอดคล้องกันหรือไม่',
      placeholder: 'เปรียบเทียบค่าแรงดันเบรกดาวน์ที่วัดได้จริงกับค่ามาตรฐาน IEC 60052 (หลังปรับแก้ด้วยตัวประกอบ kd และ kh) พร้อมระบุเปอร์เซ็นต์ความคลาดเคลื่อนและวิเคราะห์ความสอดคล้อง...',
    },
    {
      id: 'q3',
      no: 3,
      prompt: 'ทำไมลำอาร์คยังคงเกิดขึ้นอย่างต่อเนื่องแม้ระยะแกปจะเพิ่มขึ้น',
      placeholder: 'อธิบายกลไกทางฟิสิกส์ของพลาสมา/การแตกตัวเป็นไอออนของอากาศ (Ionization), ความร้อนสะสมในช่องแกปทำให้อากาศมีความต้านทานต่ำลงและมีอิเล็กตรอนอิสระต่อเนื่อง รวมถึงแรงดันที่ยังคงจ่ายอยู่จากแหล่งจ่ายไฟ...',
    },
  ],

  // Realistic sample data for Chiang Rai laboratory conditions (29.5°C, 732 mmHg, 62% RH)
  demoEnv: {
    tempC: '29.5',
    pressureMmHg: '732',
    rhPct: '62',
    testTime: '10:30',
    khMode: 'iec60_ac', // 'iec60_ac' | 'unity'
  },

  demoTrials: {
    10: ['29.2', '29.6', '29.8', '29.5', '29.7', '29.6', '29.9', '29.5', '29.8', '29.4'],
    20: ['54.1', '54.8', '55.0', '54.6', '55.2', '54.9', '55.1', '54.7', '55.0', '54.8'],
    30: ['78.2', '79.1', '79.4', '78.9', '79.5', '79.2', '79.3', '79.0', '79.4', '79.2'],
    40: ['100.2', '101.0', '101.4', '100.8', '101.5', '101.2', '101.1', '100.9', '101.3', '101.0'],
    50: ['119.5', '120.4', '120.8', '120.2', '121.0', '120.6', '120.5', '120.3', '120.9', '120.6'],
    60: ['137.0', '138.1', '138.4', '137.8', '138.6', '138.2', '138.5', '138.0', '138.4', '138.2'],
  },

  // Atmospheric calculation utilities (IEC 60052 & IEC 60060-1 / Publ. 60)
  calcDeltaIEC(pressureMmHg, tempC) {
    const p = parseFloat(pressureMmHg);
    const t = parseFloat(tempC);
    if (!Number.isFinite(p) || !Number.isFinite(t) || t <= -273) return null;
    return 0.386 * (p / (273 + t));
  },

  calcDeltaANSI(pressureMmHg, tempC) {
    const p = parseFloat(pressureMmHg);
    const t = parseFloat(tempC);
    if (!Number.isFinite(p) || !Number.isFinite(t) || t <= -273) return null;
    return 0.392 * (p / (273 + t));
  },

  // Linear interpolation on IEC 60052 Table (kd vs delta)
  lookupKdIEC60052(delta) {
    if (!Number.isFinite(delta) || delta <= 0) return null;
    const tbl = this.iec60052KdTable;
    if (delta >= 0.90 && delta <= 1.05) return delta; // IEC 60052 note: kd ≈ delta in [0.90, 1.05]
    if (delta <= tbl[0].delta) return tbl[0].kd;
    if (delta >= tbl[tbl.length - 1].delta) return tbl[tbl.length - 1].kd;
    for (let i = 0; i < tbl.length - 1; i++) {
      const a = tbl[i];
      const b = tbl[i + 1];
      if (delta >= a.delta && delta <= b.delta) {
        const frac = (delta - a.delta) / (b.delta - a.delta);
        return a.kd + frac * (b.kd - a.kd);
      }
    }
    return delta;
  },

  // Absolute humidity h (g/m^3) from IEC Publ. 60 / IEC 60060-1 Magnus equation
  calcAbsoluteHumidity(tempC, rhPct) {
    const t = parseFloat(tempC);
    const H = parseFloat(rhPct);
    if (!Number.isFinite(t) || !Number.isFinite(H) || H < 0 || H > 100) return null;
    return (6.11 * H * Math.exp((17.6 * t) / (243 + t))) / (0.4615 * (273 + t));
  },

  // Humidity correction factor kh (IEC 60060-1 / Publ. 60)
  // mode: 'iec60_ac' -> k = 1 + 0.010*(h/delta - 11), 'iec60_dc' -> 1 + 0.014*(h/delta - 11), 'unity' -> 1.00
  calcKh(absHumidity, delta, mode) {
    if (mode === 'unity') return 1.0;
    if (!Number.isFinite(absHumidity) || !Number.isFinite(delta) || delta <= 0) return null;
    const hd = absHumidity / delta;
    const coeff = mode === 'iec60_dc' ? 0.014 : 0.010;
    return 1 + coeff * (hd - 11);
  },
};

window.HVLab.LAB2.buildIecTable();
