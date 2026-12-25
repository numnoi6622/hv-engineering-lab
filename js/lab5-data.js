/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Experiment No. 5: Electrical Characteristics and Test of Insulators
 * (คุณสมบัติทางไฟฟ้าและการทดสอบลูกถ้วยฉนวน)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB5 = {
  id: 'lab5',
  experimentNo: 'Experiment No. 5',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update November 2025)',
  titleTh: 'คุณสมบัติทางไฟฟ้าและการทดสอบลูกถ้วยฉนวน',
  titleEn: 'Electrical Characteristics and Test of Insulators',

  insulators: [
    {
      key: 'stationPost',
      name: 'Station Post',
      img: 'assets/images/lab5/station-post.jpg',
      ratedKv: 7.5,
      refDryKv: null,
      refWetKv: 30,
      posImpKv: 105,
      negImpKv: 95,
      defaultDa: 120,
      defaultDAir: 88,
      defaultLeak: 245,
    },
    {
      key: 'suspension',
      name: 'Suspension',
      img: 'assets/images/lab5/suspension.jpg',
      ratedKv: 11,
      refDryKv: null,
      refWetKv: 30,
      posImpKv: 100,
      negImpKv: 100,
      defaultDa: 145,
      defaultDAir: 110,
      defaultLeak: 295,
    },
    {
      key: 'pinPost',
      name: 'Pin Post',
      img: 'assets/images/lab5/pin-post.jpg',
      ratedKv: 24,
      refDryKv: 60,
      refWetKv: 80,
      posImpKv: 180,
      negImpKv: 205,
      defaultDa: 210,
      defaultDAir: 162,
      defaultLeak: 430,
    },
    {
      key: 'linePost',
      name: 'Line Post',
      img: 'assets/images/lab5/line-post.jpg',
      ratedKv: 24,
      refDryKv: 110,
      refWetKv: 85,
      posImpKv: 180,
      negImpKv: 205,
      defaultDa: 250,
      defaultDAir: 198,
      defaultLeak: 520,
    },
    {
      key: 'pinType',
      name: 'Pin Type',
      img: 'assets/images/lab5/pin-type.jpg',
      ratedKv: 24,
      refDryKv: 110,
      refWetKv: 80,
      posImpKv: null,
      negImpKv: null,
      defaultDa: 230,
      defaultDAir: 168,
      defaultLeak: 460,
    },
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรตามรูปที่ 5-5 บันทึกค่าที่กำหนดของอุปกรณ์และวัสดุที่ใช้ พร้อมบันทึกสภาวะบรรยากาศของห้องทดลอง (ความดัน b, อุณหภูมิ t, ความชื้น h)' },
    { id: 2, text: 'วัดระยะรั่ว (d₁), ระยะอาร์กแห้ง (dₐ), ระยะอาร์กอากาศ และระยะรั่วป้องกัน (dₚ) ของลูกถ้วยตัวอย่างที่ใช้ในการทดลอง' },
    { id: 3, text: 'ติดตั้งลูกถ้วยตัวอย่างตามมาตรฐานกำหนด (Pin Type, Pin Post, Line Post, Suspension, Station Post) และทำความสะอาดผิวลูกถ้วยก่อนป้อนแรงดันเสมอ', critical: true },
    { id: 4, text: 'ป้อนแรงดันระหว่างสายไฟกับคานรองรับต่อลงดิน เริ่มจากศูนย์แล้วเพิ่มขึ้นอย่างสม่ำเสมอ (ใช้เวลา ≥ 5 วินาที) จนเกิดวาบไฟตามผิว ทำซ้ำลูกถ้วยละ 5 ครั้ง เว้นช่วง ≥ 15 วินาที แล้วหาค่าเฉลี่ย (หากค่าแรกต่ำผิดปกติให้ตัดทิ้ง)', critical: true },
  ],

  questions: [
    { id: 'q1', no: 1, prompt: 'คำนวณหาค่าตัวประกอบแปลงผัน kd และ kh แล้วคำนวณค่าแรงดันวาบไฟตามผิวมาตรฐาน (Ubn) ของลูกถ้วยแต่ละแบบที่ใช้ทดลอง', placeholder: 'แสดงวิธีคำนวณ kd, kh และ Ubn (สภาวะแห้ง = Ub × kh/kd, สภาวะเปียก = Ub / kd)...' },
    { id: 'q2', no: 2, prompt: 'เปรียบเทียบแรงดันวาบไฟตามผิวที่วัดได้กับค่าที่กำหนดในมาตรฐาน ANSI หรือ มอก.', placeholder: 'เปรียบเทียบค่าเฉลี่ย Dry/Wet Flashover Voltage ของลูกถ้วยแต่ละชนิดกับตารางอ้างอิงด้านล่าง...' },
    { id: 'q3', no: 3, prompt: 'อัตราส่วนของระยะอาร์กที่เป็นอากาศต่อระยะอาร์กทั้งหมด (d_air / d_a)', placeholder: 'สรุปค่าอัตราส่วนระยะอาร์กอากาศต่อระยะอาร์กทั้งหมดของลูกถ้วยแต่ละชนิด...' },
    { id: 'q4', no: 4, prompt: 'คำนวณหาค่าแรงดันวาบไฟตามผิวจำเพาะ Es = Ub / da', placeholder: 'สรุปค่า Es (kV/cm หรือ kV/mm) ของลูกถ้วยแต่ละชนิดจากการทดลอง...' },
  ],

  demoEnv: { tempC: '29.0', pressureMmHg: '734', rhPct: '64', stdMode: 'iec' },

  demoTrials: {
    stationPost: { dry: ['46.5', '47.2', '47.0', '46.8', '47.1'], wet: ['28.5', '29.0', '28.8', '29.2', '28.9'] },
    suspension: { dry: ['52.0', '52.8', '52.4', '53.1', '52.6'], wet: ['29.2', '29.6', '29.5', '29.8', '29.4'] },
    pinPost: { dry: ['58.5', '59.2', '59.0', '58.8', '59.4'], wet: ['44.0', '44.8', '44.5', '45.0', '44.6'] },
    linePost: { dry: ['76.0', '77.1', '76.8', '76.5', '77.2'], wet: ['58.2', '58.8', '58.5', '59.0', '58.6'] },
    pinType: { dry: ['68.5', '69.2', '69.0', '68.8', '69.5'], wet: ['51.5', '52.0', '51.8', '52.3', '51.9'] },
  },
};
