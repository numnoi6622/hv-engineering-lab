/**
 * Experiment No. 14 Schema: Breakdown in Solid Dielectrics
 * References: IEC 60243-1 (Solid insulating materials), IEC 60156 (Liquid dielectrics)
 */
window.HVLab = window.HVLab || {};

window.HVLab.LAB14 = {
  id: 'lab14',
  experimentNo: 'Experiment No. 14',
  titleTh: 'การเบรกดาวน์ในฉนวนของแข็ง (Breakdown in Solid Dielectrics)',
  titleEn: 'Breakdown in Solid Dielectrics — IEC 60243-1',
  author: 'ผศ.ดร.ประกาศิต ศรีทะแก้ว',
  revision: 'Rev. 2025',

  materials: [
    { id: 'pvc', name: 'PVC (Polyvinyl Chloride)', eNom: 22, exp: 0.65, color: '#38bdf8', desc: 'ฉนวนสายไฟแรงดันต่ำ-ปานกลาง ราคาประหยัด ยืดหยุ่นดี ความคงทนลดลงเมื่ออุณหภูมิสูง' },
    { id: 'xlpe', name: 'XLPE (Cross-linked Polyethylene)', eNom: 32, exp: 0.62, color: '#34f5c5', desc: 'ฉนวนหลักสายเคเบิลแรงสูง (22–230 kV) ความสูญเสียไดอิเล็กตริกต่ำ ทนความร้อนได้สูง' },
    { id: 'epoxy', name: 'Epoxy Resin', eNom: 26, exp: 0.68, color: '#fbbf24', desc: 'ใช้หล่อ CT/PT, Bushing และลูกถ้วยในอาคาร แข็งแรงเชิงกลสูง เสี่ยง Electrical Treeing หากมีฟองอากาศ' },
    { id: 'acrylic', name: 'Acrylic (PMMA)', eNom: 24, exp: 0.66, color: '#c084fc', desc: 'ฉนวนโปร่งใส เหมาะแก่การสังเกต Electrical Treeing และช่องทางการเจาะทะลุในห้องแลป' },
    { id: 'pressboard', name: 'Transformer Pressboard (Oil-impregnated)', eNom: 18, exp: 0.72, color: '#fb923c', desc: 'ฉนวนกระดาษอัดในหม้อแปลงกำลัง ต้องชุบน้ำมัน (IEC 60156) เพื่อไล่อากาศและความชื้น' },
    { id: 'glass', name: 'Glass (กระจก / Toughened Glass)', eNom: 20, exp: 0.67, color: '#60a5fa', desc: 'ฉนวนอนินทรีย์โปร่งใส ใช้ในลูกถ้วยแก้วเหนียว ทนความชื้นและการเสื่อมสภาพผิวได้ดี แตกหักเปราะเมื่อเจาะทะลุ' },
  ],

  sources: [
    { id: 'hvac', label: 'HVAC (50 Hz)', short: 'HVAC', factor: 1.00, color: '#38bdf8', desc: 'แรงดันสลับ 50 Hz — มีความสูญเสียไดอิเล็กตริก (tan δ) และความล้าจากสนามไฟฟ้าสลับ' },
    { id: 'hvdc_pos', label: 'HVDC+ (ขั้วบวก)', short: 'HVDC+', factor: 1.35, color: '#34d399', desc: 'แรงดันตรงขั้วบวก — ไม่มีรอบสลับ จึงทนแรงดันเจาะทะลุสูงกว่า AC' },
    { id: 'hvdc_neg', label: 'HVDC− (ขั้วลบ)', short: 'HVDC−', factor: 1.48, color: '#fbbf24', desc: 'แรงดันตรงขั้วลบ — เกิดผลของ Space Charge และขั้วไฟฟ้า ค่าความคงทนสูงที่สุดในฉนวนหลายชนิด' },
  ],

  mechanisms: [
    { id: 'intrinsic', name: 'Intrinsic Breakdown', desc: 'สนามไฟฟ้าสูงมากจนอิเล็กตรอนถูกเร่งในโครงผลึกโดยตรง เกิดขึ้นเร็วมาก (< 10⁻⁸ s) ไม่ขึ้นกับความร้อนภายนอก' },
    { id: 'thermal', name: 'Thermal Breakdown', desc: 'ความสูญเสียไดอิเล็กตริก (tan δ) สร้างความร้อนสะสมเร็วกว่าการระบายออก จนฉนวนละลาย/ไหม้ทะลุ' },
    { id: 'treeing', name: 'Electrical Treeing', desc: 'Partial Discharge (PD) ในโพรงอากาศขนาดเล็กกัดเซาะเนื้อฉนวนเป็นกิ่งก้านคล้ายต้นไม้จนลัดวงจรทะลุ' },
    { id: 'tracking', name: 'Surface Tracking', desc: 'ความชื้นและคราบสกปรกบนผิวฉนวนเกิด Dry-band arcing เผาผิวเป็นรอยทางคาร์บอนนำไฟฟ้า (Carbonized path)' },
  ],

  questions: [
    'เหตุใดเมื่อเพิ่มความหนา d ของฉนวนของแข็ง ค่าแรงดันเจาะทะลุ V_bd จึงสูงขึ้น แต่ค่าความคงทนทางไฟฟ้า E_bd = V_bd / d กลับลดลง',
    'เปรียบเทียบกลไก Intrinsic Breakdown, Thermal Breakdown, Electrical Treeing และ Surface Tracking พร้อมยกตัวอย่างความเสียหายในอุปกรณ์จริง',
    'เหตุใด Transformer Pressboard จึงต้องนำไปอบไล่ความชื้นและชุบน้ำมันหม้อแปลงตามแนวทาง IEC 60156 ก่อนใช้งาน',
  ],
};
