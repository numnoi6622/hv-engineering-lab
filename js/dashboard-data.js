/**
 * ENGEE 121 Dashboard Suite — Structured Data & Live localStorage Bridge
 * Merges real student progress (rmutl_engee121_lab0_v1 ... lab15_v1) with
 * realistic 40-student cohort analytics for Instructor & OBE/AUN-QA views.
 */
window.HVDash = window.HVDash || {};

window.HVDash.DATA = {
  labs: [
    { id: 'lab0', code: 'LAB 0', name: 'HV Safety & Risk', metric: 'Quiz, Risk, Scenarios, Sign-off' },
    { id: 'lab1', code: 'LAB 1', name: 'AC Generation & Meas.', metric: 'Primary vs Secondary V, Ratio, R²' },
    { id: 'lab2', code: 'LAB 2', name: 'Sphere Gap (IEC 60052)', metric: 'Gap Distance vs Vbd, Atmos. Corr.' },
    { id: 'lab3', code: 'LAB 3', name: 'Electric Field (FEM)', metric: 'Emax, Eav, Field Efficiency η*' },
    { id: 'lab4', code: 'LAB 4', name: 'Pressure & Media', metric: 'Vbd vs P_abs, Vbd vs pd, Ebd' },
    { id: 'lab5', code: 'LAB 5', name: 'Insulators & Pollution', metric: 'Dry vs Wet FO, ESDD, NSDD' },
    { id: 'lab6', code: 'LAB 6', name: 'HVDC Generation', metric: 'Charging & Discharging Curves' },
    { id: 'lab7', code: 'LAB 7', name: 'HVDC + Oscilloscope', metric: 'Ripple Factor vs R_L and C' },
    { id: 'lab8', code: 'LAB 8', name: 'Impulse 1.2/50 µs', metric: 'T1, T2, η_ideal vs η_wave' },
    { id: 'lab9', code: 'LAB 9', name: 'Impulse Chopper', metric: 'V–t Characteristics, Chopping Time' },
    { id: 'lab10', code: 'LAB 10', name: 'Negative & Trigatron', metric: 'Trigger Time, Time Jitter, Repeat.' },
    { id: 'lab11', code: 'LAB 11', name: 'U50% Flashover', metric: 'U50%, Normal CDF, Std Dev σ' },
    { id: 'lab12', code: 'LAB 12', name: 'Ground Resistance', metric: 'RE vs Probe Distance (62% Rule)' },
    { id: 'lab13', code: 'LAB 13', name: 'Overvoltages (SLD)', metric: 'TOV, SOV, LOV & Travelling Wave' },
    { id: 'lab14', code: 'LAB 14', name: 'Solid Dielectrics', metric: 'Vbd vs Thickness, Ebd vs Material' },
    { id: 'lab15', code: 'LAB 15', name: 'Insulation Coord.', metric: 'Protection Margin vs Arrester/Lead' },
  ],

  studentSample: [
    { id: 'lab0', prog: 100, score: 100, status: 'approved', label: '🟢 ผู้ควบคุมยืนยันแล้ว' },
    { id: 'lab1', prog: 100, score: 85, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab2', prog: 100, score: 90, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab3', prog: 100, score: 65, status: 'revise', label: '🟠 ต้องปรับปรุง' },
    { id: 'lab4', prog: 75, score: null, status: 'doing', label: '🔵 กำลังดำเนินการ' },
    { id: 'lab5', prog: 100, score: null, status: 'wait', label: '🟣 รอตรวจ' },
    { id: 'lab6', prog: 0, score: null, status: 'none', label: '⚪ ยังไม่เริ่ม' },
    { id: 'lab7', prog: 0, score: null, status: 'none', label: '⚪ ยังไม่เริ่ม' },
    { id: 'lab8', prog: 100, score: 88, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab9', prog: 100, score: 84, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab10', prog: 100, score: 80, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab11', prog: 100, score: 86, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab12', prog: 100, score: 92, status: 'pass', label: '🟢 ผ่าน' },
    { id: 'lab13', prog: 100, score: 68, status: 'revise', label: '🟠 ต้องปรับปรุง' },
    { id: 'lab14', prog: 0, score: null, status: 'none', label: '⚪ ยังไม่เริ่ม' },
    { id: 'lab15', prog: 0, score: null, status: 'none', label: '⚪ ยังไม่เริ่ม' },
  ],

  clos: [
    { id: 'CLO1', name: 'CLO1 ความเข้าใจฉนวนและสนามไฟฟ้า', score: 85, target: 70, labs: 'LAB 3, LAB 4, LAB 5, LAB 14', weak: 'ควรทบทวนการวิเคราะห์สนามไม่สม่ำเสมอ (Point-Plate) และ E_bd = V_bd/d' },
    { id: 'CLO2', name: 'CLO2 ทักษะการทดสอบและวัดไฟฟ้าแรงสูง', score: 78, target: 70, labs: 'LAB 1, 2, 6, 7, 8, 9, 10, 11, 12', weak: 'ควรฝึกอ่านค่า T1/T2 และวิเคราะห์ Ripple Factor บนออสซิลโลสโคป' },
    { id: 'CLO3', name: 'CLO3 การประเมินความเสี่ยงและจรรยาบรรณ', score: 65, target: 70, labs: 'LAB 0, LAB 13, LAB 15', weak: 'ควรทบทวน LAB 0 (พลังงานสะสมและการตรวจยืนยันก่อนเปลี่ยนวงจร) และ LAB 15 (PM ≥ 20%)' },
  ],

  cohortHeatmap: [
    { student: 'Student 01', scores: { lab0: 100, lab1: 90, lab2: 85, lab3: 88, lab4: 92, lab5: 85 } },
    { student: 'Student 02', scores: { lab0: 100, lab1: 82, lab2: 72, lab3: 55, lab4: 70, lab5: 85 } },
    { student: 'Student 03', scores: { lab0: 75, lab1: null, lab2: null, lab3: null, lab4: null, lab5: null } },
    { student: 'Student 04', scores: { lab0: 100, lab1: 95, lab2: 90, lab3: 85, lab4: 'wait', lab5: null } },
    { student: 'Student 05', scores: { lab0: 100, lab1: 88, lab2: 78, lab3: 81, lab4: 76, lab5: 'wait' } },
    { student: 'Student 06', scores: { lab0: 100, lab1: 68, lab2: 74, lab3: 62, lab4: 80, lab5: 84 } },
    { student: 'Student 07', scores: { lab0: 100, lab1: 91, lab2: 89, lab3: 90, lab4: 86, lab5: 88 } },
    { student: 'Student 08', scores: { lab0: 88, lab1: 79, lab2: null, lab3: null, lab4: null, lab5: null } },
  ],

  obeClos: [
    { clo: 'CLO1', enrolled: 40, assessed: 40, pass: 36, fail: 4, plo: { PLO1: 'R', PLO2: '', PLO3: '', PLO4: '', PLO6: '' } },
    { clo: 'CLO2', enrolled: 40, assessed: 40, pass: 34, fail: 6, plo: { PLO1: '', PLO2: 'R', PLO3: 'R', PLO4: '', PLO6: '' } },
    { clo: 'CLO3', enrolled: 40, assessed: 38, pass: 32, fail: 6, plo: { PLO1: '', PLO2: '', PLO3: '', PLO4: 'R', PLO6: 'R' } },
  ],

  cqiDefault: [
    { clo: 'CLO1', issue: 'อธิบายสนามไม่สม่ำเสมอไม่ได้', action: 'เพิ่มกิจกรรมจำลอง FEM ใน LAB 3', result: 'รอประเมิน' },
    { clo: 'CLO2', issue: 'อ่านรูปคลื่นอิมพัลส์และ Ripple ผิดพลาด', action: 'เพิ่มแบบฝึก Oscilloscope ใน LAB 7 & 8', result: 'รอประเมิน' },
    { clo: 'CLO3', issue: 'ประเมินความเสี่ยงพลังงานสะสมไม่ครบ', action: 'เพิ่มสถานการณ์จำลองใน LAB 0 HRA', result: 'รอประเมิน' },
  ],

  reports: [
    { id: 'R01', name: 'รายงานผลการเรียนรายบุคคล', fmt: 'PDF', kind: 'pdf' },
    { id: 'R02', name: 'รายงานคะแนนรวมรายวิชา', fmt: 'Excel/CSV', kind: 'csv' },
    { id: 'R03', name: 'รายงานความก้าวหน้าทุกใบงาน', fmt: 'Excel/PDF', kind: 'csv' },
    { id: 'R04', name: 'รายงานผลการประเมินความปลอดภัย', fmt: 'PDF', kind: 'pdf' },
    { id: 'R05', name: 'รายงานผล Pre-test และ Post-test', fmt: 'Excel/CSV', kind: 'csv' },
    { id: 'R06', name: 'รายงานผลการทดลองทางวิศวกรรม', fmt: 'Excel/CSV', kind: 'csv' },
    { id: 'R07', name: 'รายงานเปรียบเทียบ Theory–Sim–Exp', fmt: 'PDF', kind: 'pdf' },
    { id: 'R08', name: 'รายงานผลการประเมิน Rubric', fmt: 'Excel/CSV', kind: 'csv' },
    { id: 'R09', name: 'รายงาน CLO Attainment', fmt: 'PDF/Excel', kind: 'csv' },
    { id: 'R10', name: 'รายงาน CLO–PLO Mapping', fmt: 'PDF', kind: 'pdf' },
    { id: 'R11', name: 'รายงานการทวนสอบผลสัมฤทธิ์', fmt: 'PDF', kind: 'pdf' },
    { id: 'R12', name: 'รายงาน CQI และการปรับปรุงรายวิชา', fmt: 'PDF', kind: 'pdf' },
  ],

  engineeringSeries: {
    lab1: { xLabel: 'Primary Voltage U_in (V)', yLabel: 'Secondary U_out (kV)', x: [20, 40, 60, 80, 100, 120], th: [9, 18, 27, 36, 45, 54], sim: [8.9, 17.8, 26.8, 35.9, 44.7, 53.6], exp: [8.8, 17.5, 26.4, 35.2, 44.1, 53.0] },
    lab2: { xLabel: 'Gap Distance d (cm)', yLabel: 'Breakdown Voltage (kV peak)', x: [1, 2, 3, 4, 5, 6], th: [31.7, 59.0, 85.5, 109.0, 130.0, 149.0], sim: [30.1, 55.6, 80.1, 102.0, 121.5, 139.2], exp: [29.8, 54.9, 79.4, 100.8, 120.2, 137.8] },
    lab4: { xLabel: 'Absolute Pressure P_abs (kPa)', yLabel: 'V_bd (kV peak, d=1 cm)', x: [30, 65, 97.6, 166, 235, 304], th: [12.5, 22.8, 31.7, 48.2, 63.5, 78.0], sim: [13.2, 23.4, 31.7, 49.9, 68.1, 86.3], exp: [14.0, 24.1, 31.5, 51.5, 69.0, 86.5] },
    lab5: { xLabel: 'ESDD (mg/cm²)', yLabel: 'Wet Flashover (kV)', x: [0.02, 0.05, 0.1, 0.2, 0.3, 0.4], th: [68, 56, 45, 36, 30, 26], sim: [66, 54, 44, 34, 29, 25], exp: [65, 53, 42, 33, 28, 24] },
    lab7: { xLabel: 'Capacitance C (nF)', yLabel: 'Ripple Factor (%)', x: [0.1, 0.5, 1, 2, 10, 25], th: [15.8, 3.8, 1.9, 0.95, 0.20, 0.08], sim: [15.4, 3.7, 1.88, 0.94, 0.19, 0.08], exp: [16.1, 3.9, 2.02, 1.05, 0.24, 0.11] },
    lab8: { xLabel: 'Charging U₀ (kV)', yLabel: 'Peak Output (kV)', x: [40, 60, 80, 100, 120, 140], th: [38.2, 57.3, 76.3, 95.4, 114.5, 133.6], sim: [36.7, 55.1, 73.4, 91.8, 110.2, 128.5], exp: [36.2, 54.4, 72.6, 90.8, 108.9, 127.0] },
    lab12: { xLabel: 'S(P) Position (% of dC)', yLabel: 'Measured R_E (Ω)', x: [15, 30, 45, 62, 75, 90], th: [4.5, 4.5, 4.5, 4.5, 4.5, 4.5], sim: [3.6, 4.2, 4.42, 4.59, 4.88, 6.2], exp: [3.5, 4.1, 4.4, 4.52, 4.9, 6.4] },
    lab14: { xLabel: 'Thickness d (mm)', yLabel: 'XLPE V_bd (kV)', x: [0.5, 1.0, 1.5, 2.0, 3.0, 4.0], th: [20.8, 32.0, 41.1, 49.2, 63.2, 75.6], sim: [20.2, 31.4, 40.2, 48.0, 61.8, 73.9], exp: [19.8, 30.8, 39.5, 47.1, 60.5, 72.4] },
    lab15: { xLabel: 'Arrester Lead Length (m)', yLabel: 'Protection Margin (%)', x: [0.5, 1.0, 1.5, 2.5, 4.0, 6.0], th: [52, 46, 40, 30, 18, 6], sim: [51, 45, 40.3, 29.8, 17.5, 5.4], exp: [50, 44, 39.0, 28.5, 16.0, 4.8] },
  },

  readLiveLab0() {
    try {
      return JSON.parse(localStorage.getItem('rmutl_engee121_lab0_v1') || '{}') || {};
    } catch (_) { return {}; }
  },
};
