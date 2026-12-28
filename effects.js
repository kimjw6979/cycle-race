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
      bellChime, keirinBell, ringChime, feverFanfare, rideOnChime, updateOcean, swimHorn, turnBuoyChime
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
    if (opts.env === 'savanna'){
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
    if (opts.env === 'ocean_swim'){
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
      // Subtle Radial Motion-Blur Speed Streaks around Outer Screen Edges during Fast Strokes / Fever!
      const blurAmt = Math.min(1, Math.max(0, (rpm - 82) / 32) + (opts.feverActive ? 0.55 : 0));
      if (blurAmt > 0.08){
        ctx.save();
        const cx = W * 0.5, cy = H * 0.48;
        const lines = opts.highQuality ? 26 : 14;
        for (let i = 0; i < lines; i++){
          const a = (i / lines) * Math.PI * 2 + Math.sin(now * 0.004 + i) * 0.03;
          const r0 = Math.min(W, H) * (0.38 - blurAmt * 0.06);
          const r1 = Math.max(W, H) * 0.72;
          const gr = ctx.createLinearGradient(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          gr.addColorStop(0, 'rgba(186,242,255,0)');
          gr.addColorStop(1, `rgba(186,242,255,${(0.22 * blurAmt).toFixed(3)})`);
          ctx.strokeStyle = gr;
          ctx.lineWidth = 2.0 + (i % 3);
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

  window.FUNRIDE_FX = {
    SoundFX,
    triggerCutIn,
    drawExtraEffects
  };
})();
