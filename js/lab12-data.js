/**
 * Experiment No. 12 Schema: To Measure the Ground Resistance
 * RMUTL Chiang Rai - ENGEE 121 (Rev 1.2, pp. 123–128)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB12 = {
  id: 'lab12',
  experimentNo: 'Experiment No. 12',
  titleTh: 'การวัดความต้านทานดิน',
  titleEn: 'To Measure the Ground Resistance',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev 1.2 (2025)',

  equipment: [
    { no: 1, name: 'Earth Resistance Tester (แบบใช้หลัก)', type: 'Kepler K440D', qty: 1 },
    { no: 2, name: 'Clamp Earth Resistance Tester (แบบใช้แคล้มป์)', type: 'ETCR 2100A+', qty: 1 },
  ],

  photos: [
    { src: 'assets/images/lab12/fig12-earth-methods.jpg', fig: 'รูปที่ 12-1', title: 'วิธีวัดความต้านทานดินแบบใช้หลัก (4 สาย / 3 สาย / 2 สาย)', desc: 'ปักหลักช่วย S(P) และ H(C) ห่างจากแท่งกราวด์ E ระยะละ 5–10 เมตร (กฎ 62%)' },
    { src: 'assets/images/lab12/fig12-clamp-ct.jpg', fig: 'รูปที่ 12-2', title: 'หลักการวัดแบบ Clamp-On (CT1 & CT2)', desc: 'CT1 เหนี่ยวนำแรงดัน/กระแสเข้ากราวด์ลูป และ CT2 ตรวจจับกระแสเพื่อคำนวณค่า Rx (ใช้ได้เฉพาะระบบกราวด์หลายจุด)' },
  ],
};
