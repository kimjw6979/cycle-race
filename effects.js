/* =========================================================================
   FUN-RIDE 3D (펀라) — 3D Web Audio & #fx2d Visual Effects Engine (effects.js)
   - Full Web Audio synthesizer (Wind, Shift, Overdrive, Bell, F1 5-Light Start, Animal Calls)
   - F1 5-Pod Red Light Starting Gantry HUD overlay
   - Weather & Environment Particles (Snow, Autumn Leaves, Savanna Golden Dust, F1 Streaks)
   - 95+ RPM Overdrive Speedlines, Finish Confetti & Anime Diagonal Cut-In Banner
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
        windFilter.type = 'bandpass'; windFilter.frequency.value = 300; windFilter.Q.value = 1.3;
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

    let lastSplashMs = 0;
    function updateOcean(speedKmh, rpm, active){
      if (!AC || !windGain || !windFilter) return;
      if (muted || !active){
        windGain.gain.setTargetAtTime(0, AC.currentTime, 0.16);
        return;
      }
      // Gentle rolling ocean surf noise bed
      const surf = 0.032 + Math.min(0.055, (speedKmh / 50) * 0.055);
      const waveMod = 0.78 + Math.sin(performance.now() * 0.0018) * 0.22;
      windGain.gain.setTargetAtTime(surf * waveMod, AC.currentTime, 0.14);
      windFilter.frequency.setTargetAtTime(340 + Math.min(480, rpm * 3.8), AC.currentTime, 0.14);
      // Rhythmic freestyle stroke splash pulse synchronized to RPM
      if (rpm > 18){
        const intervalMs = Math.max(240, Math.min(820, 48000 / Math.max(30, rpm)));
        const nowMs = performance.now();
        if (nowMs - lastSplashMs >= intervalMs){
          lastSplashMs = nowMs;
          const t0 = AC.currentTime;
          const o = AC.createOscillator(), g = AC.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(210 + Math.random() * 80, t0);
          o.frequency.exponentialRampToValueAtTime(95, t0 + 0.09);
          g.gain.setValueAtTime(0.038, t0);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.10);
          o.connect(g).connect(AC.destination);
          o.start(t0); o.stop(t0 + 0.11);
        }
      }
    }

    function swimHorn(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      for (const f of [220, 277.18, 329.63]){
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        o.connect(g).connect(AC.destination);
        o.start(now); o.stop(now + 0.60);
      }
    }

    function swimSplash(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      // Low-frequency water entry plunge thump
      const o = AC.createOscillator(), og = AC.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(165, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.28);
      og.gain.setValueAtTime(0.24, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
      o.connect(og).connect(AC.destination);
      o.start(now); o.stop(now + 0.32);

      // Filtered white-noise big water splash burst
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

    function derbyFanfare(){
      if (muted || !ensure()) return;
      // Classic Call-to-the-Post racecourse brass bugle motif!
      const notes = [[392, 0, 0.11], [523.25, 110, 0.11], [659.25, 220, 0.11], [783.99, 330, 0.19], [659.25, 530, 0.11], [783.99, 650, 0.38]];
      notes.forEach(([f, ms, d]) => setTimeout(() => beep(f, d, 0.13, 'sawtooth'), ms));
    }

    function gateClang(){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      // Metallic gate latch slam!
      for (const [f0, f1, dur, vol] of [[420, 140, 0.16, 0.18], [980, 320, 0.10, 0.12]]){
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(f0, now);
        o.frequency.exponentialRampToValueAtTime(f1, now + dur);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        o.connect(g).connect(AC.destination);
        o.start(now); o.stop(now + dur + 0.01);
      }
    }

    function horseJump(perfect, isWater){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(perfect ? 440 : 320, now);
      o.frequency.exponentialRampToValueAtTime(perfect ? 880 : 520, now + 0.18);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      o.connect(g).connect(AC.destination);
      o.start(now); o.stop(now + 0.22);
      if (perfect){
        setTimeout(() => beep(1046.5, 0.14, 0.11, 'sine'), 110);
      }
      if (isWater){
        setTimeout(() => swimSplash(), 260);
      }
    }

    let lastHoofMs = 0, hoofStep = 0;
    function updateHooves(speedKmh, rpm, active, isDirt){
      updateWind(speedKmh, active);
      if (muted || !active || !AC || speedKmh < 5) return;
      const nowMs = performance.now();
      const beatMs = Math.max(95, Math.min(260, 14500 / Math.max(40, rpm || (speedKmh * 2.5))));
      // 4-beat gallop rhythm: ba-da-dum [pause]
      const rhythm = [0.65, 0.65, 0.72, 1.55][hoofStep % 4];
      if (nowMs - lastHoofMs >= beatMs * rhythm){
        lastHoofMs = nowMs;
        hoofStep = (hoofStep + 1) % 4;
        const t0 = AC.currentTime;
        const o = AC.createOscillator(), flt = AC.createBiquadFilter(), g = AC.createGain();
        o.type = 'triangle';
        const baseF = isDirt ? 135 : 170;
        o.frequency.setValueAtTime(baseF + (hoofStep % 2) * 28 + Math.random() * 18, t0);
        o.frequency.exponentialRampToValueAtTime(52, t0 + 0.045);
        flt.type = 'lowpass';
        flt.frequency.value = isDirt ? 520 : 780;
        g.gain.setValueAtTime(0.055, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.055);
        o.connect(flt).connect(g).connect(AC.destination);
        o.start(t0); o.stop(t0 + 0.06);
      }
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
      // Deep Jurassic T-Rex sub-bass growl + metallic screech roar!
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
      const rush = 0.036 + Math.min(0.085, (speedKmh / 48) * 0.085);
      windGain.gain.setTargetAtTime(rush, AC.currentTime, 0.12);
      windFilter.frequency.setTargetAtTime(420 + Math.min(900, speedKmh * 18), AC.currentTime, 0.12);
    }

    function turnBuoyChime(){
      if (muted || !ensure()) return;
      beep(587.33, 0.14, 0.14, 'triangle');
      setTimeout(() => beep(880, 0.18, 0.14, 'triangle'), 110);
      setTimeout(() => beep(1174.66, 0.30, 0.15, 'sine'), 230);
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

    function animalCall(animalId){
      if (muted || !ensure()) return;
      const now = AC.currentTime;
      const o = AC.createOscillator(), g = AC.createGain();
      if (animalId === 'falcon'){
        o.type = 'triangle';
        o.frequency.setValueAtTime(1650, now);
        o.frequency.exponentialRampToValueAtTime(920, now + 0.22);
      } else if (animalId === 'lion' || animalId === 'tiger'){
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(190, now);
        o.frequency.exponentialRampToValueAtTime(110, now + 0.28);
      } else {
        o.type = 'triangle';
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      }
      g.gain.setValueAtTime(0.10, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      o.connect(g).connect(AC.destination);
      o.start(now); o.stop(now + 0.30);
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
      ensure, toggleMute, isMuted, updateWind, beep, f1LightBeep, animalCall,
      shiftClick, overdrive, stampChime, splitChime, fanfare, earlyExitChime,
      bellChime, keirinBell, ringChime, feverFanfare, rideOnChime, updateOcean, swimHorn, swimSplash, duckQuack, dinoRoar, updateFlume, derbyFanfare, gateClang, horseJump, updateHooves, turnBuoyChime
    };
  })();

  // === 2D Overlay Cut-In & F1 Start Lights + Savanna Dust ===
  let cutIn = null;
  let lastOverlayMs = performance.now();
  const DUST_MOTES = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 0.6180339887) % 1,
    y: 0.48 + ((i * 0.3819660113) % 0.50),
    r: 1.5 + (i % 4) * 1.1,
    spd: 0.16 + (i % 5) * 0.06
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

    // 1. Savanna Golden Dust Motes & Hoof Dust Shimmer
    if (false && opts.env === 'savanna'){
      const spdBoost = 1 + Math.min(2.2, (opts.speedKmh || 0) / 26);
      const cnt = opts.highQuality ? 36 : 18;
      ctx.save();
      for (let i = 0; i < cnt; i++){
        const m = DUST_MOTES[i];
        m.x = (m.x - m.spd * 0.35 * spdBoost * dt + 1) % 1;
        m.y = 0.42 + ((m.y - 0.42 + Math.sin(now * 0.002 + i) * 0.0012 + 0.58) % 0.58);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(254,240,138,.42)' : 'rgba(245,180,96,.32)';
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 1.5 Ocean Swim Lens Spray Mist + Radial Motion Blur (Speed Vignette on High RPM / Fever!)
    if (false){   // v21: 3D spray particles
      const rpm = opts.rpm || 0;
      const spdK = opts.speedKmh || 0;
      const sprayAmt = Math.min(1, Math.max(0, (rpm - 45) / 55));
      if (sprayAmt > 0.05){
        const cnt = opts.highQuality ? 28 : 14;
        ctx.save();
        for (let i = 0; i < cnt; i++){
          const m = DUST_MOTES[i];
          const ang = (i / cnt) * Math.PI * 2;
          const radFrac = ((now * (0.00055 + sprayAmt * 0.00085) + (i * 0.17)) % 1.0);
          const px = W * 0.5 + Math.cos(ang) * (W * (0.28 + radFrac * 0.36));
          const py = H * 0.54 + Math.sin(ang) * (H * (0.24 + radFrac * 0.36));
          const alpha = Math.sin(radFrac * Math.PI) * 0.42 * sprayAmt;
          ctx.fillStyle = `rgba(218,248,255,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, (1.4 + (i % 3) * 1.2) * (0.7 + radFrac * 0.8), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 1.7 ALL-COURSE SUBTLE ATMOSPHERIC COLOR GRADING & DEPTH VIGNETTE (Zero Glare, Filmic Polish!)
    if (false){   // v21: colour grading + vignette run on the GPU
      const ph = opts.phase || 'day';
      const ev = opts.env || '';
      let tint = null;
      if (ph === 'sunset'){
        tint = 'rgba(255,138,64,0.09)';
      } else if (ph === 'night' || ev === 'night_highway' || ev === 'space_station'){
        tint = 'rgba(10,22,52,0.16)';
      } else if (ev === 'savanna' || ev === 'desert_oasis'){
        tint = 'rgba(245,168,54,0.07)';
      } else if (ev === 'japan_autumn'){
        tint = 'rgba(234,110,48,0.06)';
      } else if (ev === 'undersea'){
        tint = 'rgba(6,82,118,0.11)';
      } else if (ev === 'snow' || ev === 'swiss_alps'){
        tint = 'rgba(14,74,132,0.05)';
      } else if (!opts.isIndoor){
        tint = 'rgba(8,28,58,0.06)';
      }
      if (tint){
        ctx.save();
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.36, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, tint);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    // 1.8 ALL-COURSE HIGH-SPEED RADIAL MOTION BLUR (Activates smoothly on Sprint / High RPM / Fever!)
    {
      const rpm = opts.rpm || 0;
      const spdK = opts.speedKmh || 0;
      const isOcean = (opts.env === 'ocean_swim' || opts.env === 'dino_flume');
      const spdFactor = Math.max(0, (rpm - (isOcean ? 82 : 88)) / 30, (spdK - 42) / 22);
      const blurAmt = Math.min(1, spdFactor + (opts.feverActive ? 0.52 : 0));
      if (blurAmt > 0.08 && opts.setupHidden){
        ctx.save();
        const cx = W * 0.5, cy = H * 0.48;
        const lines = opts.highQuality ? 24 : 12;
        const streakCol = opts.feverActive ? '244,114,182' : (isOcean ? '186,242,255' : (opts.phase === 'sunset' ? '254,215,170' : '224,242,254'));
        for (let i = 0; i < lines; i++){
          const a = (i / lines) * Math.PI * 2 + Math.sin(now * 0.0045 + i) * 0.025;
          const r0 = Math.min(W, H) * (0.40 - blurAmt * 0.06);
          const r1 = Math.max(W, H) * 0.74;
          const gr = ctx.createLinearGradient(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          gr.addColorStop(0, `rgba(${streakCol},0)`);
          gr.addColorStop(1, `rgba(${streakCol},${(0.19 * blurAmt).toFixed(3)})`);
          ctx.strokeStyle = gr;
          ctx.lineWidth = 1.8 + (i % 3) * 0.85;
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

    // 3. Anime Diagonal Cut-In Banner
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
     ALL-COURSE 3D BACKGROUND GRAPHICS ENGINE (window.FUNRIDE_WORLD v11)
     - Theme-Aware Multi-Octave Procedural Heightmap (Shared by Terrain & Foliage!)
     - Volumetric 3D Sun God-Rays (Additive Sunlight Shafts)
     - Multi-Layer Sculpted 3D Rim-Lit Volumetric-Style Clouds
     - GPU-Instanced Scenic Hillside Forests & Rocks (120 Instances in 2 Draw Calls!)
     ========================================================================= */
  function hash1(n){
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function sampleTerrainHeight(env, dWorld, latAbs, edgeDist, isLeftSide){
    const ePow = Math.pow(Math.max(0, edgeDist), 1.15);
    const sideOff = isLeftSide ? 2.7 : 0.0;
    const f1 = Math.sin(dWorld * 0.012 + latAbs * 0.048 + sideOff);
    const f2 = Math.cos(dWorld * 0.029 - latAbs * 0.075 + sideOff * 1.4);
    const f3 = Math.sin(dWorld * 0.064 + latAbs * 0.130 - sideOff * 0.8);
    const nz = window.FUNRIDE_GFX.fbm(((dWorld * 0.0021 + (isLeftSide ? 0.37 : 0)) % 1 + 1) % 1, ((latAbs * 0.0052) % 1 + 1) % 1, 6, 3, 17) * 2 - 1;   // procedural fbm relief
    const fbm = f1 * 0.44 + f2 * 0.24 + f3 * 0.10 + nz * 0.55;

    if (env === 'swiss_alps' || env === 'mountain' || env === 'snow'){
      const ridge = Math.abs(Math.sin(dWorld * 0.0085 + latAbs * 0.032 + sideOff));
      const amp = env === 'swiss_alps' ? 12.5 : (env === 'snow' ? 8.2 : 9.2);
      return (ridge * amp + fbm * 3.4) * ePow;
    }
    if (env === 'taebaek'){
      const raw = (Math.max(0, fbm + 0.55) * 9.5) * ePow;
      const step = 2.6;
      const q = Math.floor(raw / step) * step;
      const frac = (raw - q) / step;
      const smoothStep = frac * frac * (3 - 2 * frac);
      return q + smoothStep * step * 0.45 + raw * 0.35;
    }
    if (env === 'desert_oasis'){
      const dune = Math.pow(0.5 + 0.5 * Math.sin(dWorld * 0.015 + latAbs * 0.055 + sideOff), 1.45);
      return (dune * 8.5 + f2 * 1.4) * ePow;
    }
    if (env === 'savanna'){
      const kopje = Math.max(0, Math.sin(dWorld * 0.007 + sideOff) * Math.cos(latAbs * 0.04) - 0.35) * 11.0;
      return (fbm * 2.2 + kopje) * ePow;
    }
    if (env === 'f1_circuit'){
      return (Math.abs(f1) * 7.8 + f2 * 2.4) * ePow;
    }
    return (fbm * 3.6 + Math.cos(dWorld * 0.008 + sideOff) * 2.4) * ePow;
  }

  let _wGroup = null;
  let _wGodRayGroup = null, _wGodRayMat = null;
  let _wCloudGroup = null, _wCloudTopMat = null, _wCloudBotMat = null;
  let _wTreeCanopyInst = null, _wTreeTrunkInst = null;
  let _wDummy = null, _wColor = null;
  let _wBuiltHQ = null;
  let _wLastEnvKey = '';

  const FOLIAGE_PALETTES = {
    mountain:       { cols:['#2d7a36','#489e3c','#1e5e2e','#6db834'], trunk:'#6b4428', sy:1.15, sx:1.0 },
    hanriver:       { cols:['#388c3e','#5aa844','#286d34','#7ac44e'], trunk:'#6d4c32', sy:1.05, sx:1.0 },
    coast:          { cols:['#2e9444','#52b24a','#22763c','#7ec850'], trunk:'#8a5c32', sy:1.15, sx:0.95 },
    japan_autumn:   { cols:['#e65100','#f57c00','#c62828','#f9a825','#6a9928'], trunk:'#5c3824', sy:1.10, sx:1.08 },
    swiss_alps:     { cols:['#1f5c38','#2c7848','#18462c','#d8eeff'], trunk:'#4e3222', sy:1.55, sx:0.78 },
    snow:           { cols:['#dbeeff','#b8dcf4','#346854','#edf7ff'], trunk:'#4b3628', sy:1.50, sx:0.80 },
    taebaek:        { cols:['#c45d2c','#d9783e','#2f7836','#a84822'], trunk:'#6c3c24', sy:1.20, sx:1.15 },
    countryside:    { cols:['#4caf50','#76c848','#2e8b4e','#9cd856'], trunk:'#6e482c', sy:1.05, sx:1.05 },
    savanna:        { cols:['#6d8c28','#8ea632','#557220','#a8a436'], trunk:'#5a3e22', sy:0.65, sx:1.75 },
    desert_oasis:   { cols:['#c98a42','#b47434','#388e3c','#d8a258'], trunk:'#7c4d25', sy:0.72, sx:1.35 },
    secret_garden:  { cols:['#4a9c42','#6eb854','#2e7a38','#98cc64'], trunk:'#6d4628', sy:1.15, sx:1.12 },
    dessert_bakery: { cols:['#f48fb1','#fde047','#80cbc4','#ce93d8'], trunk:'#a8703f', sy:1.05, sx:1.12 },
    f1_circuit:     { cols:['#266832','#3b8440','#1b4e26','#4f9c4a'], trunk:'#5c3c24', sy:1.35, sx:0.90 },
    horse_derby:    { cols:['#2e7d32','#4caf50','#388e3c','#689f38'], trunk:'#5c3d24', sy:1.15, sx:1.05 }
  };

  function ensureWorldOverlay(THREE, scene, texToonGrad, highQuality){
    if (_wGroup && _wBuiltHQ === highQuality) return _wGroup;
    if (_wGroup){
      scene.remove(_wGroup);
      _wGroup = null;
    }
    _wBuiltHQ = highQuality;
    _wGroup = new THREE.Group();
    _wDummy = new THREE.Object3D();
    _wColor = new THREE.Color();

    _wGodRayGroup = new THREE.Group();
    _wGodRayMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#fff4cc') },
        uOpacity: { value: highQuality ? 0.085 : 0.05 },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        void main(){
          float ex = sin(vUv.x * 3.14159);
          float fy = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
          float sh = 0.84 + 0.16 * sin(uTime * 1.15 + vUv.x * 5.0);
          gl_FragColor = vec4(uColor, pow(ex, 1.8) * fy * uOpacity * sh);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const rGeo = new THREE.PlaneGeometry(18, 108);
    const rCnt = highQuality ? 7 : 4;
    for (let i = 0; i < rCnt; i++){
      const m = new THREE.Mesh(rGeo, _wGodRayMat);
      m.position.set(-54 + i * (108 / Math.max(1, rCnt - 1)), 48, -145 - (i % 3) * 28);
      m.rotation.z = -0.25 + (i % 3) * 0.035;
      m.userData.noShadow = true;
      _wGodRayGroup.add(m);
    }
    _wGroup.add(_wGodRayGroup);

    _wCloudGroup = new THREE.Group();
    _wCloudTopMat = new THREE.MeshBasicMaterial({ color:'#fffef8', transparent:true, opacity:0.86, depthWrite:false, fog:false });
    _wCloudBotMat = new THREE.MeshBasicMaterial({ color:'#c6dcf2', transparent:true, opacity:0.74, depthWrite:false, fog:false });
    const cCnt = highQuality ? 12 : 7;
    for (let i = 0; i < cCnt; i++){
      const cg = new THREE.Group();
      const ang = (i / cCnt) * Math.PI * 2 + (i % 3) * 0.12;
      const rad = 225 + (i % 3) * 38;
      const cy = 54 + (i % 4) * 13;
      cg.position.set(Math.cos(ang) * rad, cy, Math.sin(ang) * rad);
      for (let p = 0; p < 5; p++){
        const pr = 7.2 + (p === 2 ? 4.4 : (p % 2) * 2.2);
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 1), p < 2 ? _wCloudBotMat : _wCloudTopMat);
        puff.position.set((p - 2) * 7.4, (p === 2 ? 3.0 : (p % 2) * 1.2) - (p < 2 ? 1.4 : 0), (p % 2 ? 2.2 : -2.2));
        puff.scale.set(1.42, 0.52, 1.04);
        cg.add(puff);
      }
      cg.lookAt(0, cy * 0.8, 0);
      cg.userData = { ang, rad, cy, spd: 0.0018 + (i % 3) * 0.0009 };
      _wCloudGroup.add(cg);
    }
    _wGroup.add(_wCloudGroup);

    const TREE_COUNT = highQuality ? 120 : 64;
    const canopyGeo = new THREE.IcosahedronGeometry(2.35, 1);
    canopyGeo.translate(0, 4.1, 0);
    const canopyMat = new THREE.MeshStandardMaterial({ color:'#ffffff', roughness:0.86, metalness:0.02 });
    _wTreeCanopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, TREE_COUNT);
    _wTreeCanopyInst.frustumCulled = false;

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 3.0, 6);
    trunkGeo.translate(0, 1.5, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color:'#6b4428', roughness:0.90, metalness:0.02 });
    _wTreeTrunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, TREE_COUNT);
    _wTreeTrunkInst.frustumCulled = false;

    _wGroup.add(_wTreeTrunkInst, _wTreeCanopyInst);
    scene.add(_wGroup);
    return _wGroup;
  }

  function updateAllCourseBackground(ctx){
    const {
      THREE, scene, camera, cloudGroup, texToonGrad, highQuality,
      env, phase, dt, meD, course, waterLeft, waterRight, flatSide,
      gLInY, gLOutY, gRInY, gROutY, ROAD_HALF_W, CURB_W, TERRAIN_W,
      sampleSpinePosition
    } = ctx;

    const grp = ensureWorldOverlay(THREE, scene, texToonGrad, highQuality);
    grp.visible = true;
    const nowS = performance.now() * 0.001;

    const noRays = (phase === 'night' || env === 'night_highway' || env === 'space_station' || env === 'giant_room');
    _wGodRayGroup.visible = false;   // v21: real volumetric light in gfx.js
    if (false){
      _wGodRayGroup.position.set(camera.position.x, camera.position.y, camera.position.z);
      _wGodRayMat.uniforms.uTime.value = nowS;
      if (env === 'undersea'){
        _wGodRayMat.uniforms.uColor.value.set('#7dd3fc');
        _wGodRayMat.uniforms.uOpacity.value = highQuality ? 0.050 : 0.030;
      } else if (phase === 'sunset'){
        _wGodRayMat.uniforms.uColor.value.set('#ffcb78');
        _wGodRayMat.uniforms.uOpacity.value = highQuality ? 0.048 : 0.028;
      } else if (env === 'secret_garden' || env === 'desert_oasis' || env === 'savanna'){
        _wGodRayMat.uniforms.uColor.value.set('#ffefc0');
        _wGodRayMat.uniforms.uOpacity.value = highQuality ? 0.038 : 0.022;
      } else {
        _wGodRayMat.uniforms.uColor.value.set('#fff6d6');
        _wGodRayMat.uniforms.uOpacity.value = highQuality ? 0.024 : 0.015;
      }
    }

    const hideClouds = (env === 'undersea' || env === 'giant_room' || env === 'space_station' || env === 'night_highway');
    _wCloudGroup.visible = false;    // v21: clouds live in the HDR sky shader
    if (cloudGroup) cloudGroup.visible = false;
    if (false){
      _wCloudGroup.position.set(camera.position.x, camera.position.y, camera.position.z);
      if (phase === 'night'){
        _wCloudTopMat.color.set('#334c78'); _wCloudTopMat.opacity = 0.36;
        _wCloudBotMat.color.set('#182848'); _wCloudBotMat.opacity = 0.30;
      } else if (phase === 'sunset'){
        _wCloudTopMat.color.set('#ffe4b8'); _wCloudTopMat.opacity = 0.86;
        _wCloudBotMat.color.set('#e88464'); _wCloudBotMat.opacity = 0.78;
      } else if (env === 'dessert_bakery'){
        _wCloudTopMat.color.set('#fff6fa'); _wCloudTopMat.opacity = 0.88;
        _wCloudBotMat.color.set('#f4bdd4'); _wCloudBotMat.opacity = 0.74;
      } else if (env === 'calm_trail'){
        _wCloudTopMat.color.set('#e6edf2'); _wCloudTopMat.opacity = 0.56;
        _wCloudBotMat.color.set('#b8cad4'); _wCloudBotMat.opacity = 0.44;
      } else {
        _wCloudTopMat.color.set('#fffef8'); _wCloudTopMat.opacity = 0.84;
        _wCloudBotMat.color.set('#bdd8f2'); _wCloudBotMat.opacity = 0.70;
      }
      for (const cg of _wCloudGroup.children){
        cg.userData.ang += cg.userData.spd * dt;
        cg.position.x = Math.cos(cg.userData.ang) * cg.userData.rad;
        cg.position.z = Math.sin(cg.userData.ang) * cg.userData.rad;
        cg.lookAt(0, cg.position.y * 0.72, 0);
      }
    }

    _wTreeCanopyInst.visible = _wTreeTrunkInst.visible = false;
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
