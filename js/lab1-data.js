/**
 * ENGEE 121 High-Voltage Engineering Laboratory
 * Worksheet 1 Schema & Course Catalog (RMUTL Chiang Rai)
 * Structured so future worksheets (Lab 2 - Lab 12) can plug into the same platform.
 */
window.HVLab = window.HVLab || {};

window.HVLab.CATALOG = [
  { id: 'lab0', no: 0, title: 'ความปลอดภัยในห้องปฏิบัติการไฟฟ้าแรงสูง (Pre-Lab)', en: 'High Voltage Laboratory Safety', status: 'active' },
  { id: 'lab1', no: 1, title: 'การสร้างและวัดแรงดันสูงกระแสสลับ', en: 'Generation and Measurement of AC Voltages', status: 'active' },
  { id: 'lab2', no: 2, title: 'การสร้างและวัดแรงดันสูงกระแสสลับ - แกปทรงกลม', en: 'AC High Voltage Measurement - Sphere Gap', status: 'active' },
  { id: 'lab3', no: 3, title: 'ลักษณะสนามไฟฟ้าต่อแรงดันเบรกดาวน์', en: 'The Breakdown Voltage Characteristics of Electric Field', status: 'active' },
  { id: 'lab4', no: 4, title: 'การศึกษาผลของความดันอากาศและชนิดของตัวกลางฉนวนต่อแรงดันเบรกดาวน์', en: 'Investigation of the Effects of Air Pressure and Insulating Media on Breakdown Voltage', status: 'active' },
  { id: 'lab5', no: 5, title: 'คุณสมบัติทางไฟฟ้าและการทดสอบลูกถ้วยฉนวน', en: 'Electrical Characteristics and Test of Insulators', status: 'active' },
  { id: 'lab6', no: 6, title: 'การสร้างและวัดแรงดันสูงกระแสตรง', en: 'Generation and Measurement of DC High-Voltage', status: 'active' },
  { id: 'lab7', no: 7, title: 'การสร้างและวัดแรงดันสูงกระแสตรงด้วยออสซิลโลสโคป', en: 'DC High-Voltage Measurement through Oscilloscope', status: 'active' },
  { id: 'lab8', no: 8, title: 'การสร้างและวัดแรงดันสูงอิมพัลส์', en: 'Generation and Measurement of Impulse Voltage', status: 'active' },
  { id: 'lab9', no: 9, title: 'การวัดแรงดันอิมพัลส์ฟ้าผ่ารูปคลื่นตัดด้วยออสซิลโลสโคป', en: 'Lightning Impulse Chopper Measurement through Oscilloscope', status: 'active' },
  { id: 'lab10', no: 10, title: 'การสร้างและวัดแรงดันสูงอิมพัลส์ (ขั้วลบ) และ Trigger ทรงกลม', en: 'Negative Impulse Voltage using Trigger Sphere Gap', status: 'active' },
  { id: 'lab11', no: 11, title: 'การหาค่าแรงดันวาบไฟตามผิวอิมพัลส์วิกฤติ 50% (U50%)', en: '50% Critical Impulse Flash-Over on 22 kV Pin Insulator', status: 'active' },
  { id: 'lab12', no: 12, title: 'การวัดความต้านทานดิน', en: 'Ground Resistance Measurement', status: 'active' },
  { id: 'lab13', no: 13, title: 'การเกิดแรงดันเกินในระบบไฟฟ้ากำลัง (Overvoltages)', en: 'Overvoltages in Power Systems — TOV, SOV, LOV & Travelling Wave', status: 'active' },
  { id: 'lab14', no: 14, title: 'การเบรกดาวน์ในฉนวนของแข็ง (Solid Dielectrics)', en: 'Breakdown in Solid Dielectrics — IEC 60243-1', status: 'active' },
  { id: 'lab15', no: 15, title: 'การจัดความสัมพันธ์ฉนวน (Insulation Coordination)', en: 'Insulation Coordination — 22 kV Transformer (IEC 60071)', status: 'active' },
];

window.HVLab.LAB1 = {
  id: 'lab1',
  experimentNo: 'Experiment No. 1',
  courseCode: 'ENGEE 121',
  courseNameTh: 'ปฏิบัติการวิศวกรรมไฟฟ้าแรงสูง',
  courseNameEn: 'High Voltage Engineering Laboratory',
  universityTh: 'มหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา เชียงราย',
  facultyTh: 'คณะวิศวกรรมศาสตร์ สาขาวิชาวิศวกรรมไฟฟ้า',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (update 15 November 2025)',
  titleTh: 'การสร้างและวัดแรงดันสูงกระแสสลับ',
  titleEn: 'Generation and Measurement of AC Voltages',
  transformerRatioNominal: 450, // U_out = 450 * U_in
  dividerRatioNominal: 1000,    // CM 100 Capacitive Voltage Divider nominal 1000:1

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'S400-KIT', qty: 1 },
    { no: 3, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 4, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 5, name: 'HV Flexible Conr.', type: 'HSV', qty: 1 },
    { no: 6, name: 'Connecting Cup', type: 'K', qty: 1 },
    { no: 7, name: 'Floor pedestal', type: 'F(s)', qty: 1 },
    { no: 8, name: 'Earthing Rod', type: 'ESt.', qty: 1 },
  ],

  photos: [
    {
      src: 'assets/images/lab1/fig1-4-equipment.jpg',
      fig: 'รูปที่ 1-4',
      title: 'วงจรและอุปกรณ์การทดลองจริง',
      desc: 'หม้อแปลงทดสอบ TEO 100/10 เชื่อมต่อผ่านสาย HSV และถ้วยต่อ K ไปยังตัวเก็บประจุวัดแรงดัน CM 100 (100 pF, 100 kV) บนฐาน F(S)',
    },
    {
      src: 'assets/images/lab1/fig1-5-desk-side.jpg',
      fig: 'รูปที่ 1-5 (ซ้าย)',
      title: 'โต๊ะควบคุม Control Desk (S400-KIT)',
      desc: 'ตำแหน่งสวิตช์จ่ายไฟหลักด้านซ้ายมือ (Main Power), หน้าจอ Regulated Voltage Display และแผง DSM Meter',
    },
    {
      src: 'assets/images/lab1/fig1-5-switch-panel.jpg',
      fig: 'รูปที่ 1-5 (ขวา) / 1-7',
      title: 'แผงสวิตช์ควบคุมการทำงานและปุ่ม Emergency',
      desc: 'Main Switch (A), Control Switch (B), Test Light Off (C), Horn (D), Unlocking, HV Primary/Secondary ON-OFF และ Voltage Regulation',
    },
    {
      src: 'assets/images/lab1/fig1-6-dsm-panel.jpg',
      fig: 'รูปที่ 1-6',
      title: 'แผงมิเตอร์วัดแรงดัน DSM & Regulating Transformer',
      desc: 'DSM Peak Voltmeter (kV), DGM DC Voltmeter, Trigger Unit และหน้าจอแสดง Regulated Voltage (V) / Current (A)',
    },
    {
      src: 'assets/images/lab1/fig1-6-dsm-zoom.jpg',
      fig: 'รูปที่ 1-6 (ซูม)',
      title: 'การตั้งค่า AC Peak Voltmeter (DSM)',
      desc: 'เลือกโหมด Urms (1), ย่านวัด 100 (2), โหมด Pos. (3) จากนั้นกดปุ่ม ON และกด Reset 1 ครั้ง',
    },
    {
      src: 'assets/images/lab1/fig1-7-desk-front.jpg',
      fig: 'รูปที่ 1-7',
      title: 'ด้านหน้าโต๊ะควบคุมและกล่องพักสาย Oscilloscope',
      desc: 'กล่องพักสายสำหรับต่อออสซิโลสโคปด้านบนตู้ และหลอดไฟแสดงสถานะ HV OFF (เขียว) / HV ON (แดง)',
    },
  ],

  scopeSettings: [
    { group: 'Vertical Controls', items: [['Probe attenuation', '10x'], ['Scale', '25V'], ['Position', '0V']] },
    { group: 'Trigger Controls', items: [['Mode', 'Edge'], ['Source', 'CH1'], ['Sweep', 'Auto']] },
    { group: 'Measure', items: [['Source', 'CH1'], ['Voltage', 'Vmax, Vrms'], ['Time', 'Frequency']] },
    { group: 'Horizontal Controls', items: [['Scale', '5ms'], ['Position', '0']] },
    { group: 'Cursor Setup', items: [['Mode', 'Auto']] },
  ],

  steps: [
    { id: 1, text: 'ต่อวงจรตามรูปที่ 1-3 โดยใช้อุปกรณ์ที่กำหนดให้ (TEO 100/10, HSV, K, CM 100, F(S))' },
    { id: 2, text: 'นำไม้กราวด์ (Earthing Rod) ไว้ที่ตำแหน่งให้ถูกต้อง โดยสังเกตหลอดไฟสีเหลืองกระพริบบนประตูจะดับลง', critical: true },
    { id: 3, text: 'ทำการปิดประตูห้องทดลองให้สนิท โดยสังเกตไฟสีแดงกระพริบที่ประตูจะดับลง', critical: true },
    { id: 4, text: 'ทำการต่อออสซิโลสโคปเข้ากับโต๊ะทดลองโดยผ่านกล่องพักสาย (รูปที่ 1-7) และตั้งค่าตามตารางด้านบน' },
    {
      id: 5,
      text: 'ทำการเปิดสวิตช์จ่ายไฟให้กับตู้ (ด้านข้างซ้ายมือ) บิดกุญแจ Switch Main (รูปที่ 1-5 A) ตามด้วย Switch Control (รูปที่ 1-5 B)',
      warning: 'ข้อควรระวัง! หากบิดกุญแจแล้วไฟไม่ขึ้น ให้สังเกตหลอดไฟที่ประตูว่าดับลงทั้ง 3 ดวงหรือไม่ หากมีหลอดใดกระพริบให้ตรวจสอบไม้กราวด์และประตู',
    },
    { id: 6, text: 'กดปุ่ม Test Light (รูปที่ 1-5 C) เพื่อเช็คว่ามีหลอดขาดหรือไม่ และกดปุ่ม Horn (รูปที่ 1-5 D) เพื่อเช็คสัญญาณกริ่ง หากไฟ Unlocking สว่างให้ปลดล็อก Emergency และกดปุ่ม Unlocking จนหลอดไฟดับลง' },
    { id: 7, text: 'สังเกตให้แน่ใจว่า Regulated Voltage Display มีค่าเป็นศูนย์ (0.0 V)' },
    { id: 8, text: 'ทำการเลือกรูปแบบการวัดของ AC Peak Voltmeter (รูปที่ 1-6 A) เป็น Urms ย่านวัดที่ 100 Pos. จากนั้นกดปุ่ม ON และกด Reset 1 ครั้ง (รูปที่ 1-6 B - C)' },
    {
      id: 9,
      text: 'กด Switch HV Primary ON จากนั้นกด Switch HV Secondary ON จะได้ยินเสียงกริ่งดัง 1 ครั้ง (รูปที่ 1-7 A) แสดงว่าจ่ายไฟให้กับหม้อแปลงแรงสูงแล้ว สังเกตหลอดไฟสีแดง (รูปที่ 1-7 B) จะสว่าง',
      critical: true,
      warning: '! ห้ามเข้าไปในพื้นที่ทดลอง โดยเด็ดขาด ขณะหลอดไฟสีแดงสว่าง (HIGH VOLTAGE LIVE)',
    },
    { id: 10, text: 'ทำการปรับแรงดันด้าน Primary โดยใช้สวิตช์ Voltage Regulator (รูปที่ 1-7 C) ทีละค่าตามตารางบันทึกผลการทดลอง 6.1 และบันทึกค่าลงในระบบ' },
    { id: 11, text: 'เมื่อบันทึกผลการทดลองครบแล้ว ให้ทำการลดแรงดัน (Regulator) ให้เป็นศูนย์' },
    { id: 12, text: 'กดปุ่ม OFF HV Secondary (รูปที่ 1-7 D) แล้วกดปุ่ม OFF HV Primary (รูปที่ 1-7 E) ตามลำดับ' },
    { id: 13, text: 'บิดกุญแจ Switch Control → Switch Main และนำไม้กราวด์คลายประจุก่อนเข้าพื้นที่ทดลอง', critical: true },
  ],

  questions: [
    {
      id: 'q1',
      no: 1,
      prompt: 'เหตุใดค่าที่แสดงบน DSM AC Peak Voltmeter ไม่ตรงกับการคำนวณจากอัตราส่วนของหม้อแปลง',
      placeholder: 'อธิบายเหตุผล เช่น แรงดันตกคร่อมภายในหม้อแปลง (Impedance/Copper loss), กระแสกระตุ้นและโหลดคาปาซิทีฟ (Ferranti effect), ความคลาดเคลื่อนของมิเตอร์และอัตราส่วนหม้อแปลงจริง...',
    },
    {
      id: 'q2',
      no: 2,
      prompt: 'อะไรเป็นสาเหตุให้ค่าที่ได้จากการคำนวณและการวัดไม่มีความสอดคล้องกัน',
      placeholder: 'ระบุปัจจัยด้านวงจรและเครื่องมือวัด เช่น ค่าความจุแฝงของสายเคเบิล (Cc) และเครื่องวัด (Cm), ความคลาดเคลื่อนในการอ่านค่า, รูปคลื่นฮาร์มอนิกของแรงดันไฟบ้าน, การสอบเทียบ (Calibration)...',
    },
    {
      id: 'q3',
      no: 3,
      prompt: 'จงหาอัตราส่วนของหม้อแปลงที่ใช้ในการทดลอง',
      refType: 'transformerRatio',
      placeholder: 'แสดงวิธีคำนวณและสรุปอัตราส่วนหม้อแปลงเฉลี่ยที่ได้จากการทดลองเทียบกับค่าตามทฤษฎี (1 : 450)...',
    },
    {
      id: 'q4',
      no: 4,
      prompt: 'จงหาอัตราส่วนของเครื่องวัดที่ใช้ในการทดลอง',
      refType: 'dividerRatio',
      placeholder: 'แสดงวิธีคำนวณและสรุปอัตราส่วน Voltage Divider Ratio (C ÷ D) เฉลี่ยที่ได้จากการทดลอง...',
    },
  ],

  demoRows: [
    { a: '20', c: '9.18', d: '9.15' },
    { a: '40', c: '18.35', d: '18.28' },
    { a: '60', c: '27.58', d: '27.45' },
    { a: '80', c: '36.82', d: '36.68' },
    { a: '100', c: '46.05', d: '45.88' },
  ],
};
