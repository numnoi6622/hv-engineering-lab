/**
 * Procedural Web Audio API Sound Engine for High-Voltage Engineering Lab Simulators
 * Generates realistic offline sounds without external audio files:
 *   - 50 Hz Test Transformer Hum (scales with voltage)
 *   - Corona Hiss & Buzzing Crackle
 *   - Wet/Polluted Dry-Band Scintillation Snaps
 *   - High-Voltage Flashover / Breakdown Spark Bang
 *   - Rain Ambient Noise (for Wet insulator tests)
 */
window.HVLab = window.HVLab || {};

window.HVLab.Audio = (function () {
  let ctx = null;
  let enabled = true;
  let humOsc1 = null;
  let humOsc2 = null;
  let humGain = null;
  let coronaGain = null;
  let rainGain = null;
  let lastCrackleTime = 0;
  let lastBangTime = 0;
  let wasBreakdown = false;

  try {
    const saved = localStorage.getItem('rmutl_hv_audio_enabled');
    if (saved === '0') enabled = false;
  } catch (e) {}

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      setupContinuousNodes();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(durationSec) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function setupContinuousNodes() {
    const master = ctx.destination;

    // 1. 50 Hz / 100 Hz Transformer Hum
    humGain = ctx.createGain();
    humGain.gain.value = 0;
    humOsc1 = ctx.createOscillator();
    humOsc1.type = 'sawtooth';
    humOsc1.frequency.value = 50;
    humOsc2 = ctx.createOscillator();
    humOsc2.type = 'triangle';
    humOsc2.frequency.value = 100;

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 210;

    humOsc1.connect(humFilter);
    humOsc2.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(master);
    humOsc1.start();
    humOsc2.start();

    // 2. Continuous Corona Hiss (high-frequency bandpass noise)
    coronaGain = ctx.createGain();
    coronaGain.gain.value = 0;
    const cSrc = ctx.createBufferSource();
    cSrc.buffer = createNoiseBuffer(2.0);
    cSrc.loop = true;
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'bandpass';
    cFilter.frequency.value = 4200;
    cFilter.Q.value = 1.6;
    cSrc.connect(cFilter);
    cFilter.connect(coronaGain);
    coronaGain.connect(master);
    cSrc.start();

    // 3. Soft Rain Ambient Noise (for Wet insulator tests)
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    const rSrc = ctx.createBufferSource();
    rSrc.buffer = createNoiseBuffer(2.0);
    rSrc.loop = true;
    const rFilter = ctx.createBiquadFilter();
    rFilter.type = 'bandpass';
    rFilter.frequency.value = 1400;
    rFilter.Q.value = 0.6;
    rSrc.connect(rFilter);
    rFilter.connect(rainGain);
    rainGain.connect(master);
    rSrc.start();
  }

  function playCrackle(intensity) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const buf = createNoiseBuffer(0.035);
    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2200 + Math.random() * 1800;

    const g = c.createGain();
    const vol = Math.min(0.28, 0.06 + intensity * 0.16);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + 0.04);
  }

  function playFlashoverBang() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    if (now - lastBangTime < 0.35) return;
    lastBangTime = now;

    // Sharp electric crack noise burst
    const buf = createNoiseBuffer(0.26);
    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(550, now + 0.22);
    filter.Q.value = 0.9;

    const g = c.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + 0.27);

    // Sub-bass air expansion thump
    const thump = c.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    const tg = c.createGain();
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thump.connect(tg);
    tg.connect(c.destination);
    thump.start(now);
    thump.stop(now + 0.19);
  }

  /**
   * Call once per animation frame from the active simulator:
   *   voltageRatio: 0..1+ (U / U_fo)
   *   options: { isWet, isPolluted, isBreakdown, isDc }
   */
  function updateLoop(voltageRatio, options) {
    if (!enabled || !ctx || ctx.state !== 'running') {
      wasBreakdown = Boolean(options && options.isBreakdown);
      return;
    }
    const opts = options || {};
    const now = ctx.currentTime;
    const vr = Math.max(0, Math.min(1.2, voltageRatio || 0));

    // Transformer hum scales smoothly with voltage (quiet for DC)
    const targetHum = opts.isDc ? vr * 0.012 : vr * 0.065;
    humGain.gain.setTargetAtTime(targetHum, now, 0.08);

    // Rain sound if Wet mode
    const targetRain = opts.isWet ? 0.045 : 0;
    rainGain.gain.setTargetAtTime(targetRain, now, 0.15);

    // Corona hiss rises sharply above 65% of breakdown
    const targetCorona = vr >= 0.62 && !opts.isBreakdown
      ? Math.min(0.14, (vr - 0.6) * (opts.isPolluted ? 0.35 : 0.22))
      : opts.isBreakdown ? 0.18 : 0;
    coronaGain.gain.setTargetAtTime(targetCorona, now, 0.06);

    // Occasional dry-band scintillation crackle snaps
    if (vr >= 0.65 && !opts.isBreakdown) {
      const rate = opts.isPolluted && opts.isWet ? 0.14 : 0.32;
      if (now - lastCrackleTime > rate && Math.random() < (opts.isPolluted ? 0.45 : 0.22)) {
        lastCrackleTime = now;
        playCrackle(vr);
      }
    }

    // Trigger flashover bang on transition into breakdown (and periodic arc re-strike)
    if (opts.isBreakdown) {
      if (!wasBreakdown) {
        playFlashoverBang();
      } else if (now - lastBangTime > 0.6 && Math.random() < 0.05) {
        playCrackle(1.0);
      }
    }
    wasBreakdown = Boolean(opts.isBreakdown);
  }

  function silence() {
    if (!ctx || !humGain) return;
    const now = ctx.currentTime;
    humGain.gain.setTargetAtTime(0, now, 0.08);
    coronaGain.gain.setTargetAtTime(0, now, 0.08);
    rainGain.gain.setTargetAtTime(0, now, 0.08);
    wasBreakdown = false;
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem('rmutl_hv_audio_enabled', enabled ? '1' : '0'); } catch (e) {}
    if (enabled) ensureContext();
    else silence();
    updateToggleButton();
    return enabled;
  }

  function updateToggleButton() {
    const btn = document.getElementById('btnToggleAudio');
    if (!btn) return;
    btn.textContent = enabled ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด';
    btn.classList.toggle('btn-success', enabled);
  }

  function init() {
    // Unlock Web Audio on first user interaction anywhere
    const unlock = () => { if (enabled) ensureContext(); };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    const btn = document.getElementById('btnToggleAudio');
    if (btn) {
      btn.addEventListener('click', toggle);
      updateToggleButton();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    updateLoop,
    playFlashoverBang,
    playCrackle,
    silence,
    toggle,
    isEnabled: () => enabled,
  };
})();
