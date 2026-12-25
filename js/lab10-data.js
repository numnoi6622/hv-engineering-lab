/**
 * Experiment No. 10 Schema: Generation and Measurement of Negative Impulse Voltage using Trigger Sphere Gap
 * RMUTL Chiang Rai - ENGEE 121 (Rev. 2025, pp. 94–108)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB10 = {
  id: 'lab10',
  experimentNo: 'Experiment No. 10',
  titleTh: 'การสร้างและวัดแรงดันสูงอิมพัลส์ (ขั้วลบ) และ Trigger ทรงกลม',
  titleEn: 'Generation and Measurement of Negative Impulse Voltage using Trigger Sphere Gap',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025 (Update November 25)',

  equipment: [
    { no: 1, name: 'HV Test Transformer', type: 'TEO 100/10', qty: 1 },
    { no: 2, name: 'Control Desk', type: 'SRP 0.5/5 TrE', qty: 1 },
    { no: 3, name: 'Impulse Capacitor', type: 'CS 25 nF', qty: 1 },
    { no: 4, name: 'Load Capacitor', type: 'CB 1200 pF', qty: 1 },
    { no: 5, name: 'Silicon Rectifier', type: 'GS 140', qty: 2 },
    { no: 6, name: 'Measuring Resistor', type: 'RM 240 MΩ', qty: 1 },
    { no: 7, name: 'Charging Resistor', type: 'RL', qty: 1 },
    { no: 8, name: 'Wavefront Resistor', type: 'RD', qty: 1 },
    { no: 9, name: 'Wavetail Resistor', type: 'RE', qty: 1 },
    { no: 10, name: 'Sphere Gap', type: 'KF', qty: 1 },
    { no: 11, name: 'Drive for Sphere Gap', type: 'AKF', qty: 1 },
    { no: 12, name: 'Insulating Rod', type: 'IS', qty: 2 },
    { no: 13, name: 'Connecting Cup', type: 'K', qty: 6 },
    { no: 14, name: 'Floor Pedestal', type: 'F(S)', qty: 7 },
    { no: 15, name: 'Connecting Rod', type: 'V', qty: 1 },
    { no: 16, name: 'Spacer Tube', type: 'D', qty: 6 },
    { no: 17, name: 'Electrode', type: 'EL', qty: 3 },
    { no: 18, name: 'Earthing Switch', type: 'ES', qty: 1 },
    { no: 19, name: 'Earthing Rod', type: 'Est.', qty: 1 },
    { no: 20, name: 'HV Connection', type: 'HSV', qty: 1 },
    { no: 21, name: 'AC Peak Voltmeter', type: 'DSM', qty: 1 },
    { no: 22, name: 'DC Voltmeter', type: 'DGM', qty: 1 },
    { no: 23, name: 'Impulse Voltmeter', type: 'DSTM', qty: 1 },
    { no: 24, name: 'Low Voltage Divider', type: 'NTZ', qty: 1 },
    { no: 25, name: 'Measuring Capacitor', type: 'CM 100', qty: 1 },
    { no: 26, name: 'Oscilloscope', type: 'Tektronix TBS2102', qty: 1 },
  ],

  photos: [
    { src: 'assets/images/lab10/fig10-setup.jpg', fig: 'รูปที่ 10-4', title: 'ชุดสร้างแรงดันสูงอิมพัลส์ขั้วลบ', desc: 'ชุดติดตั้งเครื่องกำเนิดแรงดันอิมพัลส์ พร้อมตัวเก็บประจุ CS, CB, ตัวต้านทาน RD, RE และแกปทรงกลม KF' },
    { src: 'assets/images/lab10/fig10-dsm-polarity.jpg', fig: 'รูปที่ 10-7', title: 'แผง Impulse Peak Voltmeter (เลือกขั้ว −)', desc: 'กดปุ่ม Polarity (−) และเลือกโหมด Impulse เพื่อวัดแรงดันสูงอิมพัลส์ขั้วลบ' },
    { src: 'assets/images/lab10/fig10-akf-drive.jpg', fig: 'รูปที่ 10-8', title: 'ชุดขับแกปทรงกลม (AKF Sphere Gap Drive)', desc: 'มอเตอร์ปรับระยะแกปทรงกลม พร้อมสาย KF Signal Input และ Spacer Bar D' },
    { src: 'assets/images/lab10/fig10-tu-trigger.jpg', fig: 'รูปที่ 10-10', title: 'TU Trigger Sphere และสาย Optical Fiber', desc: 'หัวทรงกลมทริกเกอร์ (ใส่ถ่าน 9V 2 ก้อนภายใน) รับสัญญาณแสงผ่านสายไฟเบอร์ออปติก' },
    { src: 'assets/images/lab10/fig10-trigger-btn.jpg', fig: 'รูปที่ 10-11', title: 'ตำแหน่งปุ่ม Trigger บนแผงควบคุม', desc: 'กดปุ่มสีแดง Trigger Unit เพื่อปล่อยพัลส์จุดชนวนอิมพัลส์จากภายนอกห้องแรงสูง' },
  ],

  stepsPart1: [
    { id: 1, text: 'ต่อวงจรการทดลองที่ 1 (กลับทิศทางไดโอด GS เพื่อสร้างแรงดันอิมพัลส์ขั้วลบ)' },
    { id: 2, text: 'ตรวจสอบสัญญาณไฟที่ประตูว่าดับสนิททุกดวง', critical: true },
    { id: 3, text: 'เปิดสวิตช์หลักและสวิตช์ควบคุม ปรับแรงดันไว้ที่ระดับต่ำสุดก่อนจ่ายไฟ' },
    { id: 4, text: 'ตรวจเช็คสัญญาณไฟและกริ่งบนโต๊ะควบคุมว่าทำงานปกติ' },
    { id: 5, text: 'กดสวิตช์ ON HV Primary สังเกตแท่งกราวด์แยกออกจากตัวคาปาซิเตอร์', critical: true },
    { id: 6, text: 'กดเปิด DSTM และเลือกขั้วเป็น Polarity (−) ขั้วลบ' },
    { id: 7, text: 'กดปุ่ม Reset 1 ครั้ง และกด AC/DC ให้หลอดไฟ Impulse สว่าง' },
    { id: 8, text: 'เปิด DGM และออสซิลโลสโคป Tektronix TBS2102' },
    { id: 9, text: 'กด ON HV Secondary (ไฟสีแดงสว่าง) ตั้งระยะแกปทรงกลมเริ่มต้น 1 cm', critical: true },
    { id: 10, text: 'ค่อยๆ ปรับแรงดันจนเกิดวาบไฟที่แกปทรงกลม บันทึกค่าและรูปคลื่นที่ 1, 2, 3 cm (ระยะละ 3 ครั้ง)' },
    { id: 11, text: 'ปิด OFF HV Secondary → OFF HV Primary → Main Control → Main Power ตามลำดับ', critical: true },
  ],

  stepsPart2: [
    { id: 101, text: 'ถอดแกปทรงกลมด้านซ้ายออกโดยหมุนทวนเข็มนาฬิกา แล้วใส่ TU Trigger Sphere แทน (ใส่ถ่าน 9V 2 ก้อนภายใน)' },
    { id: 102, text: 'เปิดสวิตช์หลัก ทดสอบกดปุ่ม Trigger สังเกตปลายสายไฟเบอร์ออปติกจะมีประกายแสง (ห้ามจับใกล้แกปทรงกลม)', critical: true },
    { id: 103, text: 'เสียบสายไฟเบอร์ออปติกด้านล่าง TU Trigger Sphere และทำการทดลองซ้ำที่ 1, 2, 3 cm โดยสั่ง Trigger จากโต๊ะควบคุม' },
    { id: 104, text: 'เมื่อเสร็จสิ้นให้ถอดสายไฟเบอร์ออปติกออกจากทรงกลมและปิดสวิตช์ตู้ควบคุม', critical: true },
  ],
};
