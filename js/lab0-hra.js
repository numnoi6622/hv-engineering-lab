/**
 * LAB 0 Extension: High Voltage Safety & Risk Assessment (HRA)
 * 5 Pillars: Hazard Identification, Risk Assessment, Safety Regulations,
 *            Emergency Decision Making, Engineering Ethics
 * Includes the HV OFF unverified-zone case study with 6 sequential prompts.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Lab0HRA = (function () {
  const STORAGE_KEY = 'rmutl_engee121_lab0_hra_v1';

  const PILLARS = {
    hazard: {
      title: '1. Hazard Identification (การชี้บ่งอันตราย)',
      color: '#ef4444',
      items: [
        'อันตรายจากแรงดันสูงโดยตรงและแรงดันเหนี่ยวนำ (Direct / Induced HV Shock)',
        'พลังงานสะสมในตัวเก็บประจุ (Residual Charge: W = ½CU²) แม้หน้าจอขึ้น HV OFF',
        'อาร์กไฟฟ้าและการวาบไฟ (Arc Flash & Flashover Blast) ความร้อนและแสง UV รุนแรง',
        'อันตรายทางกล/ความดัน (ภาชนะสุญญากาศ/อากาศอัด, แกปตัดคลื่น)',
        'น้ำมันหม้อแปลง, ไอเกลือ, โอโซนและก๊าซจากการเกิดโคโรน่า',
      ],
    },
    risk: {
      title: '2. Risk Assessment (การประเมินความเสี่ยง: โอกาส × ความรุนแรง)',
      color: '#f59e0b',
      items: [
        'ระดับวิกฤติ (Critical): พื้นที่ที่ยังไม่ยืนยันการคลายประจุและไม่แขวนไม้กราวด์ (ESt.)',
        'ระดับสูง (High): การเข้าใกล้ระยะปลอดภัยขณะจ่ายไฟ หรืออุปกรณ์ Interlock ชำรุด',
        'ระดับปานกลาง (Medium): การปรับแต่งเครื่องมือวัดในพื้นที่แรงดันต่ำข้างตู้ควบคุม',
        'ระดับต่ำ (Low): การวิเคราะห์กราฟและบันทึกผลนอกกรงนิรภัยหลังตัดไฟและคลายประจุครบแล้ว',
      ],
    },
    reg: {
      title: '3. Safety Regulations (ข้อกำหนดด้านความปลอดภัย)',
      color: '#38bdf8',
      items: [
        'ห้ามถือสถานะ "HV OFF" บนหน้าจอเป็นหลักฐานเดียวว่าพื้นที่ปลอดภัย — ต้องทดสอบ/คลายประจุจริง',
        'ต้องลด Voltage Regulator เป็น 0 V, ปิด HV Sec → HV Pri → Control → Main ตามลำดับ',
        'ต้องใช้ไม้กราวด์ (Earthing Rod — ESt.) คลายประจุและแขวนไว้ตลอดเวลาขณะทำงานในกรง',
        'ห้ามบายพาส Door Interlock / Earthing Interlock และต้องทำงานเป็นคู่ (Buddy System ≥ 2 คน)',
      ],
    },
    emergency: {
      title: '4. Emergency Decision Making (การตัดสินใจในภาวะฉุกเฉิน)',
      color: '#a78bfa',
      items: [
        'ใช้สิทธิ์หยุดงานทันที (Stop-Work Authority) เมื่อพบความไม่แน่ใจหรือหลักฐานความปลอดภัยไม่ครบ',
        'หากเกิดเหตุฉุกเฉิน: กด Emergency Stop (E-Stop) ก่อนเสมอ ห้ามสัมผัสผู้ประสบเหตุขณะยังมีไฟ',
        'แจ้งอาจารย์ผู้ควบคุม / เจ้าหน้าที่ห้องแลป และโทร 1669 ทันทีหากมีผู้บาดเจ็บ',
        'ตรวจคลายประจุให้มั่นใจก่อนเข้าช่วยเหลือปฐมพยาบาล / CPR หรือใช้ถังดับเพลิง CO₂',
      ],
    },
    ethics: {
      title: '5. Engineering Ethics (จรรยาบรรณวิศวกร)',
      color: '#22c55e',
      items: [
        'ความปลอดภัยในชีวิตและทรัพย์สินสำคัญกว่าความเร่งรีบ คะแนน หรือความต้องการให้งานเสร็จเร็ว',
        'กล้าคัดค้านและอธิบายเหตุผลทางวิศวกรรมอย่างสุภาพเมื่อเพื่อนร่วมกลุ่มต้องการข้ามขั้นตอนความปลอดภัย',
        'รายงานสภาพผิดปกติของอุปกรณ์หรือการเกือบเกิดอุบัติเหตุ (Near-Miss) ตามความจริงทุกครั้ง',
        'ยึดถือมาตรฐานวิชาชีพวิศวกร (สภาวิศวกร / IEC 61936 / NFPA 70E) อย่างเคร่งครัด',
      ],
    },
  };

  function makeDefaultState() {
    return {
      q1: '', q2: '', riskLevel: 'วิกฤติ (Critical)', q3: '', q4: '', q5: '', q6: '',
    };
  }
  let state = makeDefaultState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) state = Object.assign(makeDefaultState(), JSON.parse(raw));
    } catch (_) {}
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function renderPillar(key) {
    const p = PILLARS[key] || PILLARS.hazard;
    const box = document.getElementById('l0_hraPillarContent');
    if (!box) return;
    box.style.borderLeftColor = p.color;
    box.innerHTML = `
      <h4 style="margin:0 0 8px;color:var(--navy-900);font-size:14.5px;">${p.title}</h4>
      <ul style="margin:0;padding-left:20px;font-size:13px;line-height:1.7;color:var(--text-secondary);">
        ${p.items.map((x) => `<li>${x}</li>`).join('')}
      </ul>
    `;
  }

  function syncInputs() {
    const sv = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    sv('l0_hra_q1', state.q1);
    sv('l0_hra_q2', state.q2);
    sv('l0_hra_riskLevel', state.riskLevel);
    sv('l0_hra_q3', state.q3);
    sv('l0_hra_q4', state.q4);
    sv('l0_hra_q5', state.q5);
    sv('l0_hra_q6', state.q6);
  }

  function fillDemo() {
    state = {
      q1: 'พลังงานสะสมตกค้างในตัวเก็บประจุแรงสูง (Residual charge เช่น CS 25 nF), แรงดันเหนี่ยวนำ, หรือความผิดพลาดของหน้าสัมผัส/หลอดไฟแสดงผล HV OFF',
      q2: 'สมาชิกในกลุ่มที่เข้าไปเปลี่ยนวงจรโดยตรง รวมถึงผู้ร่วมปฏิบัติงานคนอื่นที่อยู่ใกล้ประตูกรงนิรภัย',
      riskLevel: 'วิกฤติ (Critical)',
      q3: 'ความเสี่ยงระดับวิกฤติ เพราะหากมีประจุตกค้างแม้เพียงครั้งเดียว อาจก่อให้เกิดไฟฟ้าช็อตถึงแก่ชีวิตหรือบาดเจ็บสาหัสได้ทันที',
      q4: 'กฎ LOTO / Earthing & Discharging: ต้องตรวจสอบ Regulator = 0, ปิด HV Sec/Pri/Control/Main, ตรวจสอบสถานะ Interlock และใช้ไม้กราวด์ (ESt.) แตะคลายประจุและแขวนไว้ก่อนเข้าพื้นที่ทุกครั้ง',
      q5: 'ตัดสินใจ "ไม่อนุญาต/ห้ามเข้าพื้นที่" และใช้ Stop-Work Authority อย่างสุภาพ พร้อมอธิบายว่าสถานะ HV OFF บนหน้าจอไม่ใช่หลักฐานเพียงพอ ต้องคลายประจุด้วยไม้กราวด์และตรวจยืนยันความปลอดภัยร่วมกันก่อนตามจรรยาบรรณวิศวกร',
      q6: 'อาจารย์ผู้ควบคุมรายวิชา (ผศ.ดร.ประกาศิต ศรีทะแก้ว) และเจ้าหน้าที่ประจำห้องปฏิบัติการไฟฟ้าแรงสูง',
    };
    syncInputs();
    saveState();
  }

  function init() {
    loadState();
    renderPillar('hazard');
    syncInputs();

    document.querySelectorAll('[data-l0-hra-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-l0-hra-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderPillar(btn.dataset.l0HraTab);
      });
    });

    const bind = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', (e) => {
        state[key] = e.target.value;
        saveState();
      });
    };
    bind('l0_hra_q1', 'q1');
    bind('l0_hra_q2', 'q2');
    bind('l0_hra_riskLevel', 'riskLevel');
    bind('l0_hra_q3', 'q3');
    bind('l0_hra_q4', 'q4');
    bind('l0_hra_q5', 'q5');
    bind('l0_hra_q6', 'q6');

    const demoBtn = document.getElementById('l0_hra_btnDemo');
    if (demoBtn) demoBtn.addEventListener('click', fillDemo);
  }

  return { init, fillDemo };
})();

document.addEventListener('DOMContentLoaded', () => {
  if (window.HVLab.Lab0HRA) window.HVLab.Lab0HRA.init();
});
