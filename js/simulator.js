/**
 * Virtual High-Voltage Control Desk Simulator (S400-KIT + DSM Peak Voltmeter + Oscilloscope)
 * Allows students studying online or preparing pre-lab to practice the exact safety sequence,
 * adjust the Primary Voltage Regulator, observe live 50Hz sine waveform on Oscilloscope,
 * and record realistic measurements directly into Table 6.1.
 */
window.HVLab = window.HVLab || {};

window.HVLab.Simulator = (function () {
  const state = {
    groundRemoved: false, // Yellow door lamp OFF when true
    doorClosed: false,    // Red door lamp OFF when true
    mainSwitch: false,    // Key A
    controlSwitch: false, // Key B
    dsmOn: false,         // DSM Meter ON (Urms, 100, Pos.)
    hvPrimary: false,     // HV Primary ON
    hvSecondary: false,   // HV Secondary ON (Live HV!)
    primaryVoltage: 0,    // Regulated Voltage U_in (0 - 200 V)
    phase: 0,
    rafId: null,
  };

  let onRecordCallback = null;
  let scopeCanvas = null;

  // Realistic RMUTL HV Lab physical model:
  // Nominal transformer ratio = 1:450, actual effective ratio ~ 1:459.5 due to capacitive load (Ferranti effect) + tolerance
  // Capacitive divider CM 100 ratio ~ 1003.5 : 1 (including cable/meter stray capacitance Cc + Cm)
  function computeReadings() {
    if (!state.hvSecondary || state.primaryVoltage <= 0) {
      return { uIn: state.primaryVoltage, dsmKv: 0, scopeVrms: 0, scopeVmax: 0 };
    }
    const uIn = state.primaryVoltage;
    // Slight deterministic nonlinear curve + tiny realistic instrument jitter
    const effectiveTrRatio = 458.5 + 0.018 * uIn;
    const jitter = Math.sin(uIn * 1.7) * 0.03;
    const dsmKv = Math.max(0, (uIn * effectiveTrRatio) / 1000 + jitter);
    const effectiveDivider = 1003.2 + Math.cos(uIn * 0.9) * 1.4;
    const scopeVrms = (dsmKv * 1000) / effectiveDivider;
    const scopeVmax = scopeVrms * Math.SQRT2;
    return { uIn, dsmKv, scopeVrms, scopeVmax };
  }

  function updateUI() {
    const interlockClear = state.groundRemoved && state.doorClosed;
    const powerReady = interlockClear && state.mainSwitch && state.controlSwitch;

    // Interlock lamps
    const groundLed = document.getElementById('simGroundLed');
    const doorLed = document.getElementById('simDoorLed');
    const hvLed = document.getElementById('simHvLed');
    const groundLabel = document.getElementById('simGroundText');
    const doorLabel = document.getElementById('simDoorText');
    const hvLabel = document.getElementById('simHvText');

    if (groundLed) {
      groundLed.className = 'lamp-led ' + (state.groundRemoved ? 'green-on' : 'yellow-blink');
      groundLabel.textContent = state.groundRemoved ? 'เก็บไม้กราวด์แล้ว (ไฟดับ)' : 'ไม้กราวด์ค้างอยู่ (ไฟเหลืองกระพริบ)';
    }
    if (doorLed) {
      doorLed.className = 'lamp-led ' + (state.doorClosed ? 'green-on' : 'red-blink');
      doorLabel.textContent = state.doorClosed ? 'ปิดประตูสนิท (ไฟดับ)' : 'ประตูเปิดอยู่ (ไฟแดงกระพริบ)';
    }
    if (hvLed) {
      hvLed.className = 'lamp-led ' + (state.hvSecondary ? 'red-on' : 'green-on');
      hvLabel.textContent = state.hvSecondary ? 'HV ON! ห้ามเข้าพื้นที่' : 'HV OFF (ปลอดภัย)';
    }

    // Switches
    setSwitchState('btnSimMain', state.mainSwitch, !interlockClear);
    setSwitchState('btnSimControl', state.controlSwitch, !state.mainSwitch);
    setSwitchState('btnSimDsm', state.dsmOn, !powerReady);
    setSwitchState('btnSimHvPri', state.hvPrimary, !(powerReady && state.dsmOn));
    setSwitchState('btnSimHvSec', state.hvSecondary, !state.hvPrimary, true);

    const slider = document.getElementById('simRegSlider');
    const btnDown = document.getElementById('btnSimVoltDown');
    const btnUp = document.getElementById('btnSimVoltUp');
    const btnRecord = document.getElementById('btnSimRecord');
    const canRegulate = state.hvSecondary;

    if (slider) {
      slider.disabled = !canRegulate;
      slider.value = String(state.primaryVoltage);
    }
    if (btnDown) btnDown.disabled = !canRegulate;
    if (btnUp) btnUp.disabled = !canRegulate;

    const readings = computeReadings();
    const regDisplay = document.getElementById('simRegDisplay');
    const dsmDisplay = document.getElementById('simDsmDisplay');

    if (regDisplay) {
      if (powerReady) {
        regDisplay.classList.remove('off');
        regDisplay.textContent = readings.uIn.toFixed(1) + ' V';
      } else {
        regDisplay.classList.add('off');
        regDisplay.textContent = '---.- V';
      }
    }

    if (dsmDisplay) {
      if (powerReady && state.dsmOn) {
        dsmDisplay.classList.remove('off');
        dsmDisplay.textContent = readings.dsmKv.toFixed(2) + ' kV';
      } else {
        dsmDisplay.classList.add('off');
        dsmDisplay.textContent = '--.-- kV';
      }
    }

    const scopeVrmsEl = document.getElementById('scopeVrmsVal');
    const scopeVmaxEl = document.getElementById('scopeVmaxVal');
    const scopeFreqEl = document.getElementById('scopeFreqVal');
    if (scopeVrmsEl) {
      scopeVrmsEl.textContent = `Vrms: ${readings.scopeVrms.toFixed(2)} V`;
      scopeVmaxEl.textContent = `Vmax: ${readings.scopeVmax.toFixed(2)} V`;
      scopeFreqEl.textContent = state.hvSecondary && readings.uIn > 0 ? 'Freq: 50.0 Hz' : 'Freq: -- Hz';
    }

    if (btnRecord) {
      btnRecord.disabled = !(state.hvSecondary && readings.uIn > 0);
    }

    // Status guidance message
    const msgEl = document.getElementById('simStatusMsg');
    if (msgEl) {
      if (!state.groundRemoved) {
        msgEl.textContent = 'ขั้นที่ 1: คลิกเก็บไม้กราวด์ (Earthing Rod) เพื่อดับไฟเหลืองที่ประตู';
      } else if (!state.doorClosed) {
        msgEl.textContent = 'ขั้นที่ 2: คลิกปิดประตูห้องทดลองให้สนิทเพื่อดับไฟแดง Interlock';
      } else if (!state.mainSwitch) {
        msgEl.textContent = 'ขั้นที่ 3: บิดกุญแจ Switch Main (A) เปิดแหล่งจ่ายไฟตู้ควบคุม';
      } else if (!state.controlSwitch) {
        msgEl.textContent = 'ขั้นที่ 4: บิดกุญแจ Switch Control (B) เพื่อเปิดระบบควบคุม';
      } else if (!state.dsmOn) {
        msgEl.textContent = 'ขั้นที่ 5: กดเปิดมิเตอร์ DSM Peak Voltmeter (Urms / ย่าน 100 / Pos.)';
      } else if (!state.hvPrimary) {
        msgEl.textContent = 'ขั้นที่ 6: กดปุ่ม HV Primary ON เพื่อเตรียมหม้อแปลงทดสอบ';
      } else if (!state.hvSecondary) {
        msgEl.textContent = 'ขั้นที่ 7: กดปุ่ม HV Secondary ON (เสียงกริ่งดัง 1 ครั้ง — จ่ายไฟแรงสูง)';
      } else if (state.primaryVoltage === 0) {
        msgEl.textContent = 'พร้อมทดลอง! ปรับสไลเดอร์ Voltage Regulator (เช่น 20, 40, 60, 80, 100 V) แล้วกด "บันทึกค่าลงตาราง 6.1"';
      } else {
        msgEl.textContent = `กำลังจ่ายแรงดันสูง ${readings.dsmKv.toFixed(2)} kV (Primary ${readings.uIn.toFixed(0)} V) — กดปุ่มบันทึกค่าลงตารางได้เลย`;
      }
    }
  }

  function setSwitchState(id, isOn, disabled, isHv) {
    const el = document.getElementById(id);
    if (!el) return;
    el.disabled = disabled;
    el.classList.toggle('is-on', isOn && !isHv);
    el.classList.toggle('hv-active', isOn && !!isHv);
    const badge = el.querySelector('.sw-state');
    if (badge) badge.textContent = isOn ? 'ON' : 'OFF';
  }

  function drawScope() {
    if (!scopeCanvas) return;
    const ctx = scopeCanvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = scopeCanvas.getBoundingClientRect();
    const w = Math.max(rect.width || 360, 240);
    const h = Math.max(rect.height || 160, 130);

    if (scopeCanvas.width !== Math.round(w * dpr) || scopeCanvas.height !== Math.round(h * dpr)) {
      scopeCanvas.width = Math.round(w * dpr);
      scopeCanvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = '#071915';
    ctx.fillRect(0, 0, w, h);

    // 10x8 Oscilloscope Graticule (5ms/div -> 50ms total = 2.5 cycles of 50Hz, 25V/div -> ±100V full scale)
    ctx.strokeStyle = '#123c31';
    ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) {
      const x = (w / 10) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let j = 1; j < 8; j++) {
      const y = (h / 8) * j;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Center axes
    ctx.strokeStyle = '#1f6150';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    const readings = computeReadings();
    const ampPx = (readings.scopeVmax / 100) * (h / 2) * 0.92; // 25V/div * 4 div = 100V half-screen

    // Glow waveform trace
    ctx.save();
    ctx.strokeStyle = '#34f5c5';
    ctx.lineWidth = 2.2;
    ctx.shadowColor = 'rgba(52, 245, 197, 0.7)';
    ctx.shadowBlur = 7;
    ctx.beginPath();

    const cycles = 2.5; // 50 Hz over 10 div * 5 ms/div = 50 ms
    for (let px = 0; px <= w; px += 2) {
      const t = (px / w) * cycles * Math.PI * 2;
      // Add subtle 3rd harmonic (~1.2%, well within IEC 5% limit)
      const val = ampPx > 0.2
        ? Math.sin(t + state.phase) + 0.012 * Math.sin(3 * (t + state.phase))
        : 0;
      const py = h / 2 - val * ampPx;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    state.phase += 0.08;
    state.rafId = requestAnimationFrame(drawScope);
  }

  function emergencyStop() {
    state.primaryVoltage = 0;
    state.hvSecondary = false;
    state.hvPrimary = false;
    state.controlSwitch = false;
    updateUI();
    if (window.HVLab.App) {
      window.HVLab.App.showToast('EMERGENCY STOP! ตัดแหล่งจ่ายไฟแรงสูงและลดแรงดันเป็น 0 V แล้ว');
    }
  }

  function quickStartReady() {
    state.groundRemoved = true;
    state.doorClosed = true;
    state.mainSwitch = true;
    state.controlSwitch = true;
    state.dsmOn = true;
    state.hvPrimary = true;
    state.hvSecondary = true;
    if (state.primaryVoltage === 0) state.primaryVoltage = 20;
    updateUI();
    if (window.HVLab.App) {
      window.HVLab.App.showToast('เปิดระบบจำลองตู้ควบคุม S400-KIT พร้อมจ่ายแรงดันแล้ว');
    }
  }

  function init(recordCb) {
    onRecordCallback = recordCb;
    scopeCanvas = document.getElementById('scopeCanvas');

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    bind('btnSimGround', () => {
      if (state.hvSecondary) return;
      state.groundRemoved = !state.groundRemoved;
      if (!state.groundRemoved) {
        state.mainSwitch = state.controlSwitch = state.dsmOn = state.hvPrimary = state.hvSecondary = false;
        state.primaryVoltage = 0;
      }
      updateUI();
    });

    bind('btnSimDoor', () => {
      if (state.hvSecondary) {
        emergencyStop();
        state.doorClosed = false;
        updateUI();
        return;
      }
      state.doorClosed = !state.doorClosed;
      if (!state.doorClosed) {
        state.mainSwitch = state.controlSwitch = state.dsmOn = state.hvPrimary = state.hvSecondary = false;
        state.primaryVoltage = 0;
      }
      updateUI();
    });

    bind('btnSimMain', () => {
      state.mainSwitch = !state.mainSwitch;
      if (!state.mainSwitch) {
        state.controlSwitch = state.dsmOn = state.hvPrimary = state.hvSecondary = false;
        state.primaryVoltage = 0;
      }
      updateUI();
    });

    bind('btnSimControl', () => {
      state.controlSwitch = !state.controlSwitch;
      if (!state.controlSwitch) {
        state.dsmOn = state.hvPrimary = state.hvSecondary = false;
        state.primaryVoltage = 0;
      }
      updateUI();
    });

    bind('btnSimDsm', () => {
      state.dsmOn = !state.dsmOn;
      if (!state.dsmOn) {
        state.hvPrimary = state.hvSecondary = false;
        state.primaryVoltage = 0;
      }
      updateUI();
    });

    bind('btnSimHvPri', () => {
      state.hvPrimary = !state.hvPrimary;
      if (!state.hvPrimary) {
        state.hvSecondary = false;
        state.primaryVoltage = 0;
      }
      updateUI();
    });

    bind('btnSimHvSec', () => {
      if (state.hvSecondary && state.primaryVoltage > 0) {
        state.primaryVoltage = 0;
      }
      state.hvSecondary = !state.hvSecondary;
      updateUI();
    });

    bind('btnSimEmergency', emergencyStop);
    bind('btnSimQuickReady', quickStartReady);

    const slider = document.getElementById('simRegSlider');
    if (slider) {
      slider.addEventListener('input', () => {
        state.primaryVoltage = Number(slider.value);
        updateUI();
      });
    }

    bind('btnSimVoltDown', () => {
      state.primaryVoltage = Math.max(0, state.primaryVoltage - 10);
      updateUI();
    });

    bind('btnSimVoltUp', () => {
      state.primaryVoltage = Math.min(200, state.primaryVoltage + 10);
      updateUI();
    });

    bind('btnSimRecord', () => {
      const r = computeReadings();
      if (r.uIn <= 0 || !state.hvSecondary) return;
      if (onRecordCallback) {
        onRecordCallback({
          a: String(r.uIn),
          c: r.dsmKv.toFixed(2),
          d: r.scopeVrms.toFixed(2),
        });
      }
    });

    updateUI();
    if (!state.rafId) drawScope();
  }

  return { init };
})();
