/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Web Audio, Optical FX & World Engine (effects.js v25-NGR)
   - Full Web Audio synthesizer (Wind, Shift, Overdrive, Bell, F1 Start, Water, Dino, Mine, Clockwork)
   - F1 5-Pod Red Light Starting Gantry HUD overlay & Cut-In Banner
   - Optical High-Speed Peripheral Motion Blur & Water-Course Lens Spray Droplets
   - Photorealistic Botanical Foliage Palettes & Multi-Octave Ridged Terrain Heightmap
   ========================================================================= */
(function(){
  const SoundFX = (() => {
    let AC = null, windGain = null, windFilter = null, muted = false;

    function ensure(){
      if (AC){
        if (AC.state === 'suspended') AC.resume().catch(() => {});
        return true;
      }
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      try {
        AC = new Ctx();
        const len = AC.sampleRate * 2;
        const buf = AC.createBuffer(1, len, AC.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        const src = AC.createBufferSource();
        src.buffer = buf; src.loop = true;
        windFilter = AC.createBiquadFilter();
        windFilter.type = 'bandpass'; windFilter.frequency.value = 300; windFilter.Q.value = 1.15;
        windGain = AC.createGain(); windGain.gain.value = 0;
        src.connect(windFilter).connect(windGain).connect(AC.destination);
        src.start();
        return true;
      } catch(e){ return false; }
    }

    function toggleMute(){
      muted = !muted;
      if (muted && windGain && AC) windGain.gain.setTargetAtTime(0, AC.currentTime, 0.08);
      return muted;
    }

    function updateWind(speedKmh, active){
      if (!AC || !windGain || !windFilter) return;
      if (muted || !active || speedKmh < 5){
        windGain.gain.setTargetAtTime(0, AC.currentTime, 0.14);
        return;
      }
      const ratio = Math.min(1, speedKmh / 58);
      windGain.gain.setTargetAtTime(ratio * ratio * 0.12, AC.currentTime, 0.12);
      windFilter.frequency.setTargetAtTime(250 + ratio * 1150, AC.currentTime, 0.12);
    }

    function swimSplash(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      const o = AC.createOscillator(), og = AC.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(165, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.28);
      og.gain.setValueAtTime(0.24, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
      o.connect(og).connect(AC.destination);
      o.start(now); o.stop(now + 0.32);

      const sr = AC.sampleRate;
      const len = Math.floor(sr * 0.78);
      const buf = AC.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++){
        const env = Math.pow(1 - i / len, 1.35);
        ch[i] = (Math.random() * 2 - 1) * env;
      }
      const src = AC.createBufferSource();
      src.buffer = buf;
      const flt = AC.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1350, now);
      flt.frequency.exponentialRampToValueAtTime(460, now + 0.72);
      flt.Q.value = 0.75;
      const ng = AC.createGain();
      ng.gain.setValueAtTime(0.30, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
      src.connect(flt).connect(ng).connect(AC.destination);
      src.start(now);
    }

    function duckQuack(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      for (const off of [0, 0.14]){
        const t = now + off;
        const o = AC.createOscillator(), flt = AC.createBiquadFilter(), g = AC.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(520, t);
        o.frequency.exponentialRampToValueAtTime(340, t + 0.09);
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(1150, t);
        flt.frequency.exponentialRampToValueAtTime(640, t + 0.10);
        flt.Q.value = 3.2;
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        o.connect(flt).connect(g).connect(AC.destination);
        o.start(t); o.stop(t + 0.12);
      }
    }

    function dinoRoar(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      for (const [f0, f1, tp, vol] of [[145, 58, 'sawtooth', 0.18], [260, 118, 'square', 0.09]]){
        const o = AC.createOscillator(), flt = AC.createBiquadFilter(), g = AC.createGain();
        o.type = tp;
        o.frequency.setValueAtTime(f0, now);
        o.frequency.exponentialRampToValueAtTime(f0 * 1.22, now + 0.18);
        o.frequency.exponentialRampToValueAtTime(f1, now + 0.92);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(860, now);
        flt.frequency.exponentialRampToValueAtTime(240, now + 0.92);
        g.gain.setValueAtTime(0.01, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.10);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
        o.connect(flt).connect(g).connect(AC.destination);
        o.start(now); o.stop(now + 0.98);
      }
    }

    function updateFlume(speedKmh, rpm, active){
      if (!AC || !windGain || !windFilter) return;
      if (muted || !active){
        windGain.gain.setTargetAtTime(0, AC.currentTime, 0.16);
        return;
      }
      const rush = 0.040 + Math.min(0.090, (speedKmh / 48) * 0.090);
      windGain.gain.setTargetAtTime(rush, AC.currentTime, 0.12);
      windFilter.frequency.setTargetAtTime(420 + Math.min(920, speedKmh * 18.5), AC.currentTime, 0.12);
    }

    /* Noise burst through a moving filter: steam, sparks, rumble */
    function noiseHit(type, f0, f1, q, vol, dur, at){
      if (muted || !ensure()) return;
      const t = AC.currentTime + (at || 0), n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.04, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      s.connect(f).connect(g).connect(AC.destination); s.start(t);
    }
    function steamHiss(){ noiseHit('highpass', 2600, 5200, 0.7, 0.15, 1.25); noiseHit('bandpass', 900, 420, 1.2, 0.10, 0.35); }
    function clockTick(side, k){
      if (muted || !ensure()) return;
      const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.setValueAtTime(side ? 1900 : 1420, t); o.frequency.exponentialRampToValueAtTime(side ? 900 : 640, t + 0.03);
      g.gain.setValueAtTime(0.03 + 0.07 * k, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.06);
      if (k > 0.6) noiseHit('bandpass', 420, 180, 2, 0.05 * k, 0.09);
    }
    // deep bronze bell: inharmonic partials with a long tail
    function towerBell(strikes, pitch){
      if (muted || !ensure()) return;
      for (let s = 0; s < (strikes || 1); s++) for (const [r, v, d] of [[0.5, 0.085, 3.4], [1, 0.100, 2.8], [1.19, 0.055, 2.0], [1.56, 0.040, 1.5], [2.0, 0.050, 1.2], [2.66, 0.022, 0.8]]){
        const t = AC.currentTime + s * 1.05, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = 196 * (pitch || 1) * r;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.05);
      }
    }
    // rubber-bulb horn: two notes that slide down and up again
    function hornSqueak(times){
      if (muted || !ensure()) return;
      for (let i = 0; i < (times || 1); i++) for (const [f, off, d] of [[820, 0, 0.13], [1080, 0.15, 0.16]]){
        const t = AC.currentTime + i * 0.42 + off, o = AC.createOscillator(), b = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; b.type = 'bandpass'; b.Q.value = 4; b.frequency.value = f * 1.5;
        o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.26, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(b).connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
      }
    }
    function bubblePop(k){
      if (muted || !ensure()) return;
      const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = 620 * Math.pow(2, ((k || 0) % 8) * 2 / 12); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.07);
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.10); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.11);
    }
    let lastSqk = 0, sqk = 0;
    function updateTrike(kmh, rpm, zone){
      if (!AC || !windGain || !windFilter) return;
      const k = Math.min(1, kmh / 45);
      windGain.gain.setTargetAtTime(muted || kmh < 3 ? 0 : 0.025 + k * 0.06, AC.currentTime, 0.12); windFilter.frequency.setTargetAtTime(zone === 'sand' ? 700 : 340 + k * 900, AC.currentTime, 0.12);
      const now = performance.now(), gap = 30000 / Math.max(30, rpm || 0);   // the dry axle squeaks twice per turn
      if (!muted && rpm > 20 && now - lastSqk > gap){
        lastSqk = now; sqk ^= 1; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; const f = (sqk ? 1500 : 1180) + Math.min(700, rpm * 5); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (sqk ? 1.25 : 0.82), t + 0.05);
        g.gain.setValueAtTime(0.022, t); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.06); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.07); noiseHit('bandpass', 900, 500, 3, 0.03, 0.03);
      }
    }
    let lastJoint = 0;
    // points lever, then two wheel knocks over the crossover
    function railSwitch(){
      if (muted || !ensure()) return;
      noiseHit('bandpass', 2400, 1500, 7, 0.06, 0.16); beep(310, 0.07, 0.07, 'square');
      setTimeout(() => noiseHit('bandpass', 760, 420, 5, 0.09, 0.16), 170); setTimeout(() => noiseHit('bandpass', 900, 480, 5, 0.09, 0.13), 300);
    }
    function updateMine(kmh, d, zone){
      if (!AC || !windGain || !windFilter) return;
      if (muted || kmh < 3){ windGain.gain.setTargetAtTime(0, AC.currentTime, 0.16); return; }
      const k = Math.min(1, kmh / 50), inside = zone !== 'out' && zone !== 'exit';
      windGain.gain.setTargetAtTime((inside ? 0.060 : 0.030) + k * 0.085, AC.currentTime, 0.12);
      windFilter.frequency.setTargetAtTime(inside ? 120 + k * 260 : 260 + k * 800, AC.currentTime, 0.12);
      const j = Math.floor(d / 8); if (j !== lastJoint){ lastJoint = j; noiseHit('bandpass', 1500, 520, 3.5, 0.07 + k * 0.05, 0.05); noiseHit('bandpass', 1300, 460, 3.5, 0.05 + k * 0.04, 0.05, Math.min(0.28, 1.32 / Math.max(2, kmh / 3.6))); }
    }
    function updateBoiler(kmh, zone){
      if (!AC || !windGain || !windFilter) return;
      const v = { boiler:0.120, pipe:0.085, gear:0.050, spring:0.070, sky:0.050 }[zone] || 0, f = { boiler:84, pipe:150, gear:190, spring:120, sky:520 }[zone] || 200;
      windGain.gain.setTargetAtTime(muted ? 0 : v * (0.86 + 0.14 * Math.sin(performance.now() * 0.006)), AC.currentTime, 0.10);
      windFilter.frequency.setTargetAtTime(f + Math.min(200, kmh * 4), AC.currentTime, 0.2);
    }

    /* ---- delivery rider ---- */
    function bikeBell(){
      if (muted || !ensure()) return;
      for (let i = 0; i < 7; i++) for (const [f, v] of [[2093, 0.050], [3520, 0.030], [5274, 0.014]]){
        const t = AC.currentTime + i * 0.055 + (i > 3 ? 0.10 : 0), o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.34); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.36);
      }
    }
    function doorbell(){
      if (muted || !ensure()) return;
      for (const [f, off, d] of [[784, 0, 0.9], [622.25, 0.34, 1.2]]) for (const [r, v] of [[1, 0.16], [2, 0.045], [3, 0.018]]){
        const t = AC.currentTime + off, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f * r; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
      }
    }
    function orderChime(){
      if (muted || !ensure()) return;
      [[587.33, 0], [739.99, 90], [880, 180], [1174.66, 300]].forEach(([f, ms]) => setTimeout(() => beep(f, 0.16, 0.10, 'triangle'), ms));
    }
    function cashRegister(){
      if (muted || !ensure()) return;
      noiseHit('bandpass', 2600, 1800, 5, 0.10, 0.07); setTimeout(() => { noiseHit('highpass', 5200, 7400, 1.2, 0.07, 0.30); beep(1567.98, 0.30, 0.09, 'sine'); beep(2093, 0.42, 0.08, 'sine'); }, 110);
    }
    /* ---- haunted mansion: silly rather than scary, and never loud ---- */
    function theremin(notes, vol, dur){
      if (muted || !ensure()) return; const t = AC.currentTime, o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(), vb = AC.createOscillator(), vg = AC.createGain(); o.type = 'sine'; o2.type = 'triangle'; lp.type = 'lowpass'; lp.frequency.value = 1500; vb.frequency.value = 5.6; vg.gain.value = 13; vb.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      notes.forEach(([f, at], i) => { for (const q of [o, o2]) i ? q.frequency.exponentialRampToValueAtTime(f, t + at) : q.frequency.setValueAtTime(f, t); }); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.18); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); const m = AC.createGain(); m.gain.value = 0.35; o.connect(g); o2.connect(m).connect(g); g.connect(lp).connect(AC.destination); for (const q of [o, o2, vb]){ q.start(t); q.stop(t + dur + 0.05); }
    }
    function ghostWail(k){ theremin([[330, 0], [622, 0.55], [466, 1.1], [392, 1.7]], 0.085 * (k || 1), 1.9); }
    function booLaugh(k){ const v = k || 1; if (muted || !ensure()) return; if (v >= 1){ noiseHit('lowpass', 420, 130, 1.2, 0.16, 0.22); beep(196, 0.20, 0.10, 'sawtooth'); } [659, 587, 659, 587, 523, 440].forEach((f, i) => setTimeout(() => beep(f, 0.085, 0.07 * v, 'triangle'), (v >= 1 ? 340 : 0) + i * 105)); }
    function heartBeat(k){ if (muted || !ensure()) return; const v = 0.05 + Math.max(0, k) * 0.13, b = (at, f) => { const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.16); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.18); }; b(0, 92); b(0.15, 76); }
    function lanternFlash(){ if (muted || !ensure()) return; noiseHit('highpass', 3600, 7800, 1.1, 0.07, 0.5); [783.99, 1174.66, 1567.98, 2093].forEach((f, i) => setTimeout(() => beep(f, 0.22, 0.07, 'sine'), i * 60)); setTimeout(() => theremin([[700, 0], [300, 0.5], [420, 0.8], [220, 1.2]], 0.05, 1.3), 260); }
    function doorSlam(){ if (muted || !ensure()) return; noiseHit('lowpass', 300, 60, 1, 0.26, 0.30); noiseHit('bandpass', 900, 300, 2, 0.08, 0.12); }
    function keyJingle(){ if (muted || !ensure()) return; for (let i = 0; i < 5; i++) noiseHit('bandpass', 5200 + i * 500, 6800, 14, 0.07, 0.07, i * 0.07); [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => setTimeout(() => beep(f, 0.18, 0.09, 'triangle'), 320 + i * 110)); }
    function candyPick(n, gold){ if (muted || !ensure()) return; const f = (gold ? 880 : 660) * Math.pow(2, [0, 2, 4, 7, 9][n % 5] / 12); beep(f, 0.07, 0.055, 'sine'); if (gold) setTimeout(() => beep(f * 1.5, 0.12, 0.06, 'sine'), 55); }
    let lastCreak = 0;
    function updateGhost(kmh, zone, danger){
      if (!AC || !windGain || !windFilter) return; if (muted){ windGain.gain.setTargetAtTime(0, AC.currentTime, 0.1); return; }
      const k = Math.min(1, kmh / 50), b = { hall:0.016, library:0.012, banquet:0.016, garden:0.034, toys:0.012, cellar:0.022, roof:0.044 }[zone] || 0.016, f = { garden:520, roof:600, cellar:150 }[zone] || 240;
      windGain.gain.setTargetAtTime(b + k * k * 0.07 + danger * 0.03, AC.currentTime, 0.2); windFilter.frequency.setTargetAtTime(f + k * 480 + Math.sin(performance.now() * 0.0007) * 90, AC.currentTime, 0.3);
      const now = performance.now(); if (kmh > 6 && now - lastCreak > 2600 + Math.random() * 5200){ lastCreak = now; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), p = AC.createBiquadFilter(); o.type = 'sawtooth'; p.type = 'bandpass'; p.Q.value = 9; p.frequency.value = 760; o.frequency.setValueAtTime(74, t); o.frequency.linearRampToValueAtTime(118, t + 0.34); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.4); o.connect(p).connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.42); }
    }
    /* ---- kick scooter ---- */
    function kickTap(odd){ if (muted || !ensure()) return; noiseHit('bandpass', odd ? 620 : 540, 260, 1.6, 0.13, 0.07); noiseHit('bandpass', 1900, 900, 2.2, 0.045, 0.11, 0.02); }
    // a cheerful two-note yodel: "ya-ho~"
    function yahoo(){
      if (muted || !ensure()) return;
      for (const [f0, f1, off, d, q] of [[392, 523.25, 0, 0.26, 900], [698.46, 783.99, 0.27, 0.85, 1150]]) for (const [r, v] of [[1, 0.085], [1.006, 0.05], [2, 0.03]]){
        const t = AC.currentTime + off, o = AC.createOscillator(), b = AC.createBiquadFilter(), g = AC.createGain(), vb = AC.createOscillator(), vg = AC.createGain(); o.type = 'sawtooth'; b.type = 'lowpass'; b.frequency.value = q * 1.5; b.Q.value = 3; o.frequency.setValueAtTime(f0 * r, t); o.frequency.exponentialRampToValueAtTime(f1 * r, t + 0.09); vb.frequency.value = 6; vg.gain.value = d > 0.5 ? 11 : 0; vb.connect(vg).connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.04); g.gain.setValueAtTime(v, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(b).connect(g).connect(AC.destination); o.start(t); vb.start(t); o.stop(t + d + 0.02); vb.stop(t + d + 0.02);
      }
    }
    function jumpWhoosh(){ if (muted || !ensure()) return; noiseHit('bandpass', 420, 2400, 1.2, 0.16, 0.55); [523.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => beep(f, 0.10, 0.07, 'triangle'), i * 75)); }
    function landThump(){ if (muted || !ensure()) return; noiseHit('lowpass', 260, 70, 1, 0.34, 0.16); noiseHit('bandpass', 1300, 500, 3, 0.09, 0.07); setTimeout(() => noiseHit('lowpass', 220, 80, 1, 0.14, 0.10), 95); }
    function turboKick(){
      if (muted || !ensure()) return; noiseHit('bandpass', 300, 3200, 0.9, 0.22, 0.9);
      const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(660, t + 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.75); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.8);
    }
    // small hard wheels hum on the ground and fall silent in the air; the sea and the fairground sit underneath
    function updateKick(kmh, glide, zone, air){
      if (!AC || !windGain || !windFilter) return;
      const k = Math.min(1, kmh / 50), b = { school:0.010, skate:0.014, sea:0.034, fair:0.030 }[zone] || 0.014;
      windGain.gain.setTargetAtTime(muted ? 0 : air ? 0.05 : b + k * (glide ? 0.13 : 0.085), AC.currentTime, air ? 0.03 : 0.12);
      windFilter.frequency.setTargetAtTime(air ? 1300 : (zone === 'sea' ? 420 : 230) + k * (glide ? 900 : 560), AC.currentTime, 0.12);
    }
    let lastPawl = 0;
    // street hum, river breeze, night-market bustle; the freewheel ticks while coasting
    function updateDelivery(kmh, rpm, zone){
      if (!AC || !windGain || !windFilter) return;
      if (muted){ windGain.gain.setTargetAtTime(0, AC.currentTime, 0.1); return; }
      const k = Math.min(1, kmh / 50), b = { market:0.034, hill:0.012, park:0.016, river:0.030, night:0.042 }[zone] || 0.02, f = { market:420, hill:300, park:620, river:760, night:380 }[zone] || 400;
      windGain.gain.setTargetAtTime(b + k * k * 0.10, AC.currentTime, 0.15); windFilter.frequency.setTargetAtTime(f + k * 760, AC.currentTime, 0.2);
      const now = performance.now(); if (rpm < 6 && kmh > 6 && now - lastPawl > Math.max(34, 1500 / kmh)){ lastPawl = now; noiseHit('bandpass', 3900, 3100, 9, 0.045, 0.014); }
    }

    function beep(freq=660, dur=0.12, vol=0.14, type='square'){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g).connect(AC.destination);
      o.start(now); o.stop(now + dur + 0.01);
    }

    function f1LightBeep(isGo){
      if (muted || !ensure()) return;
      if (isGo){
        beep(880, 0.24, 0.14, 'sawtooth');
        setTimeout(() => beep(1174.66, 0.28, 0.14, 'triangle'), 45);
      } else {
        beep(440, 0.15, 0.14, 'square');
      }
    }

    function shiftClick(isUp){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(isUp ? 500 : 390, now);
      o.frequency.exponentialRampToValueAtTime(isUp ? 790 : 250, now + 0.05);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      o.connect(g).connect(AC.destination);
      o.start(now); o.stop(now + 0.07);
    }

    function overdrive(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(220, now);
      o.frequency.exponentialRampToValueAtTime(880, now + 0.32);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      o.connect(g).connect(AC.destination);
      o.start(now); o.stop(now + 0.38);
    }

    function stampChime(){
      if (muted || !ensure()) return;
      beep(659.25, 0.12, 0.13, 'triangle');
      setTimeout(() => beep(880, 0.16, 0.13, 'triangle'), 95);
      setTimeout(() => beep(1174.66, 0.24, 0.14, 'triangle'), 190);
    }

    function splitChime(){
      if (muted || !ensure()) return;
      beep(783.99, 0.10, 0.12, 'triangle');
      setTimeout(() => beep(1046.5, 0.20, 0.13, 'triangle'), 100);
    }

    function fanfare(isFirst){
      if (muted || !ensure()) return;
      const notes = isFirst ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      notes.forEach((f, i) => setTimeout(() => beep(f, i === notes.length - 1 ? 0.5 : 0.16, 0.14, 'triangle'), i * 110));
    }

    function earlyExitChime(){
      if (muted || !ensure()) return;
      beep(587.33, 0.18, 0.11, 'sine');
      setTimeout(() => beep(440, 0.28, 0.11, 'sine'), 130);
    }

    function bellChime(){
      if (muted || !ensure()) return;
      beep(1318.5, 0.22, 0.14, 'sine');
      setTimeout(() => beep(1760, 0.35, 0.14, 'sine'), 120);
      setTimeout(() => beep(1318.5, 0.30, 0.11, 'sine'), 260);
    }

    function rideOnChime(){
      if (muted || !ensure()) return;
      beep(587.33, 0.09, 0.11, 'triangle');
      setTimeout(() => beep(880, 0.14, 0.12, 'triangle'), 75);
    }

    function keirinBell(){
      if (muted || !ensure()) return;
      [0, 140, 280, 420, 580].forEach((ms, i) => {
        setTimeout(() => beep(i % 2 === 0 ? 1568 : 1397, 0.22, 0.16, 'triangle'), ms);
      });
    }

    function ringChime(){
      if (muted || !ensure()) return;
      beep(987.77, 0.08, 0.11, 'sine');
      setTimeout(() => beep(1318.51, 0.12, 0.11, 'sine'), 60);
    }

    function feverFanfare(){
      if (muted || !ensure()) return;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        setTimeout(() => beep(f, 0.16, 0.13, 'sawtooth'), i * 70);
      });
    }

    function isMuted(){ return muted; }

    return {
      ensure, toggleMute, isMuted, updateWind, beep, f1LightBeep,
      shiftClick, overdrive, stampChime, splitChime, fanfare, earlyExitChime,
      bellChime, keirinBell, ringChime, feverFanfare, rideOnChime, swimSplash, duckQuack, dinoRoar, updateFlume, hornSqueak, bubblePop, updateTrike, ghostWail, booLaugh, heartBeat, lanternFlash, doorSlam, keyJingle, candyPick, updateGhost, kickTap, yahoo, jumpWhoosh, landThump, turboKick, updateKick, bikeBell, doorbell, orderChime, cashRegister, updateDelivery, steamHiss, clockTick, towerBell, railSwitch, updateMine, updateBoiler
    };
  })();

  // === 2D Optical Overlay: Cut-In, F1 Start Lights, Subtle Camera Lens Droplets & Optical Speed Blur ===
  let cutIn = null;
  let lastOverlayMs = performance.now();
  const LENS_DROPS = Array.from({ length: 14 }, (_, i) => ({
    x: 0.06 + ((i * 0.6180339887) % 0.88),
    y: 0.08 + ((i * 0.3819660113) % 0.82),
    r: 3.5 + (i % 5) * 2.4,
    life: 0,
    maxLife: 1.4
  }));

  function triggerCutIn(title, subtitle='', color='#38bdf8'){
    cutIn = { title, subtitle, color, life:2.4, maxLife:2.4 };
  }

  function drawF1Lights(ctx, W, H, countT, goHide){
    if (countT <= 0 && goHide <= 0) return;
    const litCount = countT > 0 ? Math.min(5, Math.max(1, Math.ceil((3.2 - countT) / 0.62))) : 0;
    const boxW = Math.min(320, W * 0.58);
    const boxH = 54;
    const x0 = (W - boxW) * 0.5;
    const y0 = Math.max(76, H * 0.16);

    ctx.save();
    ctx.fillStyle = 'rgba(10,15,28,.90)';
    ctx.strokeStyle = countT <= 0 ? '#4ade80' : '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x0, y0, boxW, boxH, 12);
    else ctx.rect(x0, y0, boxW, boxH);
    ctx.fill();
    ctx.stroke();

    const step = boxW / 5;
    for (let i = 0; i < 5; i++){
      const cx = x0 + step * (i + 0.5);
      const cy = y0 + boxH * 0.5;
      const isLit = countT > 0 && i < litCount;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = countT <= 0 ? '#16a34a' : (isLit ? '#ef4444' : '#1e293b');
      ctx.fill();
      if (isLit || countT <= 0){
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fillStyle = countT <= 0 ? 'rgba(74,222,128,.35)' : 'rgba(239,68,68,.42)';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawExtraEffects(ctx, W, H, opts){
    const now = performance.now();
    const dt = Math.min(0.06, Math.max(0.001, (now - lastOverlayMs) / 1000));
    lastOverlayMs = now;

    // 1. Subtle Optical Camera Lens Water Droplets on Water Courses (peripheral only)
    const isWaterCourse = (opts.env === 'dino_flume');
    if (isWaterCourse && opts.setupHidden && opts.highQuality){
      const spdK = opts.speedKmh || 0;
      const spawnRate = Math.min(1, Math.max(0, (spdK - 18) / 28));
      ctx.save();
      for (let i = 0; i < LENS_DROPS.length; i++){
        const d = LENS_DROPS[i];
        if (d.life <= 0){
          if (spawnRate > 0.15 && Math.random() < spawnRate * dt * 2.4){
            const edge = Math.random();
            d.x = edge < 0.4 ? (0.04 + Math.random() * 0.20) : (edge < 0.8 ? (0.76 + Math.random() * 0.20) : (0.18 + Math.random() * 0.64));
            d.y = edge >= 0.8 ? (0.04 + Math.random() * 0.16) : (0.12 + Math.random() * 0.72);
            d.r = 3.2 + Math.random() * 6.5;
            d.maxLife = 1.1 + Math.random() * 1.1;
            d.life = d.maxLife;
          }
          continue;
        }
        d.life -= dt;
        d.y += dt * (0.014 + d.r * 0.0022);
        const k = Math.max(0, d.life / d.maxLife);
        const alpha = Math.sin(Math.min(1, (1 - k) * 4) * Math.PI * 0.5) * k * 0.28;
        if (alpha < 0.01) continue;
        const px = d.x * W, py = d.y * H;
        const gr = ctx.createRadialGradient(px - d.r * 0.28, py - d.r * 0.28, d.r * 0.1, px, py, d.r);
        gr.addColorStop(0, `rgba(255,255,255,${(alpha * 1.35).toFixed(3)})`);
        gr.addColorStop(0.55, `rgba(210,242,255,${(alpha * 0.42).toFixed(3)})`);
        gr.addColorStop(0.92, `rgba(180,228,245,${(alpha * 0.75).toFixed(3)})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 1.8 OPTICAL PERIPHERAL MOTION STREAKS
    {
      const rpm = opts.rpm || 0;
      const spdK = opts.speedKmh || 0;
      const spdFactor = Math.max(0, (rpm - (isWaterCourse ? 84 : 90)) / 32, (spdK - 44) / 24);
      const blurAmt = Math.min(1, spdFactor + (opts.feverActive ? 0.42 : 0));
      if (blurAmt > 0.08 && opts.setupHidden){
        ctx.save();
        const cx = W * 0.5, cy = H * 0.48;
        const lines = opts.highQuality ? 22 : 12;
        const isMine = /^(mine_race|clock_tower)$/.test(opts.env);
        const streakCol = opts.feverActive ? '244,142,190' : isMine ? '255,176,84' : (isWaterCourse ? '205,244,255' : (opts.phase === 'sunset' ? '254,224,185' : '232,244,255'));
        for (let i = 0; i < lines; i++){
          const a = (i / lines) * Math.PI * 2 + Math.sin(now * 0.0042 + i) * 0.02;
          const r0 = Math.min(W, H) * (0.44 - blurAmt * 0.05);
          const r1 = Math.max(W, H) * 0.76;
          const gr = ctx.createLinearGradient(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          gr.addColorStop(0, `rgba(${streakCol},0)`);
          gr.addColorStop(1, `rgba(${streakCol},${(0.13 * blurAmt).toFixed(3)})`);
          ctx.strokeStyle = gr;
          ctx.lineWidth = 1.2 + (i % 3) * 0.55;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 2. F1 5-Light Start Gantry Overlay during countdown
    if (opts.isF1 && opts.state && (opts.state === 'count' || opts.goHide > 0) && opts.setupHidden){
      drawF1Lights(ctx, W, H, opts.state === 'count' ? opts.countT : 0, opts.goHide || 0);
    }

    // 3. Cut-In Banner
    if (cutIn){
      cutIn.life -= dt;
      if (cutIn.life <= 0){
        cutIn = null;
      } else {
        const elapsed = cutIn.maxLife - cutIn.life;
        let slideX = 0;
        if (elapsed < 0.18) slideX = (1 - elapsed / 0.18) * -W;
        else if (cutIn.life < 0.22) slideX = (1 - cutIn.life / 0.22) * W;

        ctx.save();
        ctx.translate(slideX, H * 0.24);
        ctx.fillStyle = 'rgba(10,18,36,.84)';
        ctx.beginPath();
        ctx.moveTo(0, -28); ctx.lineTo(W, -38); ctx.lineTo(W, 24); ctx.lineTo(0, 34);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = cutIn.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -28); ctx.lineTo(W, -38);
        ctx.moveTo(0, 34); ctx.lineTo(W, 24);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = cutIn.color;
        ctx.font = 'italic 900 24px "IBM Plex Sans KR", sans-serif';
        ctx.fillText(cutIn.title, W * 0.5, 0);
        if (cutIn.subtitle){
          ctx.fillStyle = '#f8fafc';
          ctx.font = '700 13px "IBM Plex Sans KR", sans-serif';
          ctx.fillText(cutIn.subtitle, W * 0.5, 20);
        }
        ctx.restore();
      }
    }
  }

  /* =========================================================================
     ALL-COURSE 3D WORLD ENGINE (window.FUNRIDE_WORLD v25-NGR)
     - Ridged Multi-Octave Procedural Terrain Heightmap
     - Photorealistic Botanical Foliage Palettes for trees.js groundcover
     ========================================================================= */
  function sampleTerrainHeight(env, dWorld, latAbs, edgeDist, isLeftSide){
    const ePow = Math.pow(Math.max(0, edgeDist), 1.15);
    const sideOff = isLeftSide ? 2.7 : 0.0;
    const f1 = Math.sin(dWorld * 0.012 + latAbs * 0.048 + sideOff);
    const f2 = Math.cos(dWorld * 0.029 - latAbs * 0.075 + sideOff * 1.4);
    const f3 = Math.sin(dWorld * 0.064 + latAbs * 0.130 - sideOff * 0.8);
    const nz1 = window.FUNRIDE_GFX.fbm(((dWorld * 0.0021 + (isLeftSide ? 0.37 : 0)) % 1 + 1) % 1, ((latAbs * 0.0052) % 1 + 1) % 1, 6, 4, 17) * 2 - 1;
    const nz2 = window.FUNRIDE_GFX.fbm(((dWorld * 0.0075 + (isLeftSide ? 0.19 : 0)) % 1 + 1) % 1, ((latAbs * 0.014) % 1 + 1) % 1, 8, 2, 71) * 2 - 1;
    const fbm = f1 * 0.42 + f2 * 0.22 + f3 * 0.10 + nz1 * 0.58 + nz2 * 0.16;

    if (env === 'swiss_alps' || env === 'mountain' || env === 'snow'){
      const ridge = 1.0 - Math.abs(Math.sin(dWorld * 0.0085 + latAbs * 0.032 + sideOff));
      const crag = ridge * ridge;
      const amp = env === 'swiss_alps' ? 13.5 : (env === 'snow' ? 8.6 : 9.8);
      return (crag * amp + fbm * 3.6) * ePow;
    }
    if (env === 'dino_flume'){
      const gorge = Math.pow(Math.max(0, 0.55 + 0.45 * Math.sin(dWorld * 0.010 + latAbs * 0.04 + sideOff)), 1.25);
      return (gorge * 10.5 + Math.abs(nz1) * 3.4 + nz2 * 1.2) * ePow;
    }
    if (env === 'taebaek'){
      const raw = (Math.max(0, fbm + 0.55) * 9.8) * ePow;
      const step = 2.6;
      const q = Math.floor(raw / step) * step;
      const frac = (raw - q) / step;
      const smoothStep = frac * frac * (3 - 2 * frac);
      return q + smoothStep * step * 0.48 + raw * 0.34;
    }
    if (env === 'desert_oasis'){
      const dune = Math.pow(0.5 + 0.5 * Math.sin(dWorld * 0.015 + latAbs * 0.055 + sideOff), 1.55);
      return (dune * 8.8 + f2 * 1.3 + nz2 * 0.4) * ePow;
    }
    if (env === 'f1_circuit'){
      return (Math.abs(f1) * 7.8 + f2 * 2.4 + nz2 * 0.5) * ePow;
    }
    return (fbm * 3.6 + Math.cos(dWorld * 0.008 + sideOff) * 2.4) * ePow;
  }

  let _wGroup = null;
  let _wGodRayGroup = null, _wCloudGroup = null;
  let _wBuiltHQ = null;

  const FOLIAGE_PALETTES = {
    mountain:       { cols:['#2c5930','#3f6e38','#1f4526','#547c3c'], trunk:'#543c2a', sy:1.18, sx:1.0 },
    hanriver:       { cols:['#356238','#4c7840','#264d2d','#628c46'], trunk:'#59412e', sy:1.06, sx:1.0 },
    coast:          { cols:['#2e6b3c','#498248','#205230','#649650'], trunk:'#6c4c2f', sy:1.16, sx:0.95 },
    japan_autumn:   { cols:['#b84214','#cc6818','#9e241c','#cf8e24','#4a6b28'], trunk:'#4b3222', sy:1.12, sx:1.08 },
    swiss_alps:     { cols:['#1f4b32','#2d6242','#173a26','#cfdce8'], trunk:'#422c20', sy:1.58, sx:0.78 },
    snow:           { cols:['#d0e2f0','#b0cde2','#2b5444','#e4f0f8'], trunk:'#403024', sy:1.52, sx:0.80 },
    taebaek:        { cols:['#9e4b28','#b56234','#2d5e34','#853a20'], trunk:'#583422', sy:1.22, sx:1.15 },
    countryside:    { cols:['#3f9a34','#55b03a','#2f8a3a','#6fbf3c'], trunk:'#7a4a2c', sy:1.08, sx:1.16 },
    secret_garden:  { cols:['#3b7038','#558844','#285830','#709e52'], trunk:'#593c26', sy:1.16, sx:1.12 },
    dessert_bakery: { cols:['#df86a6','#e6cc58','#72b3ac','#b886c2'], trunk:'#8f623a', sy:1.05, sx:1.12 },
    f1_circuit:     { cols:['#27542e','#3a6c3c','#1d4024','#4a7d44'], trunk:'#4d3524', sy:1.35, sx:0.90 },
    dino_flume:     { cols:['#245c2c','#3a7432','#194422','#548536'], trunk:'#4a3624', sy:1.25, sx:1.18 }
  };

  function ensureWorldOverlay(THREE, scene, texToonGrad, highQuality){
    if (_wGroup && _wBuiltHQ === highQuality) return _wGroup;
    if (_wGroup){
      scene.remove(_wGroup);
      _wGroup = null;
    }
    _wBuiltHQ = highQuality;
    _wGroup = new THREE.Group();
    _wGodRayGroup = new THREE.Group();
    _wCloudGroup = new THREE.Group();
    _wGodRayGroup.visible = false;
    _wCloudGroup.visible = false;
    _wGroup.add(_wGodRayGroup, _wCloudGroup);
    scene.add(_wGroup);
    return _wGroup;
  }

  function updateAllCourseBackground(ctx){
    const { THREE, scene, cloudGroup, texToonGrad, highQuality } = ctx;
    const grp = ensureWorldOverlay(THREE, scene, texToonGrad, highQuality);
    grp.visible = true;
    if (cloudGroup) cloudGroup.visible = false;
    window.FUNRIDE_TREES.updateGroundcover(ctx, FOLIAGE_PALETTES, sampleTerrainHeight);
  }

  function hideAllCourseBackground(){
    if (_wGroup) _wGroup.visible = false;
    window.FUNRIDE_TREES.hideGroundcover();
  }

  window.FUNRIDE_WORLD = {
    sampleTerrainHeight,
    updateAllCourseBackground,
    hideAllCourseBackground
  };

  window.FUNRIDE_FX = {
    SoundFX,
    triggerCutIn,
    drawExtraEffects
  };
})();
