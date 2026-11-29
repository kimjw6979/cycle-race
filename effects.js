window.CYCLE_FX = (() => {
  // === 1. Web Audio API 사운드 엔진 ===
  let audioCtx = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;

  function initAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    audioCtx = new AudioContext();

    // 연속 화이트 노이즈 생성 (바람 소리용)
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 300;
    windFilter.Q.value = 1.4;

    windGain = audioCtx.createGain();
    windGain.gain.value = 0;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(audioCtx.destination);
    noise.start();
  }

  function unlockAudio() {
    initAudio();
  }

  function toggleMute() {
    muted = !muted;
    if (muted && windGain && audioCtx) {
      windGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
    }
    return muted;
  }

  function updateWind(speedKmh, finished) {
    if (!audioCtx || !windGain || !windFilter) return;
    if (muted || finished || speedKmh < 5) {
      windGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.15);
      return;
    }
    const ratio = Math.min(1, speedKmh / 55);
    const targetGain = ratio * ratio * 0.14;
    const targetFreq = 260 + ratio * 1100;
    windGain.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.12);
    windFilter.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.12);
  }

  // 기어 변속 기계음
  function playGearShift(isUp) {
    if (muted) return;
    initAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isUp ? 520 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(isUp ? 780 : 250, now + 0.055);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  // 95 RPM 오버드라이브 부스트 사운드
  function playOverdrive() {
    if (muted) return;
    initAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  // 구간 변경 및 급경사 경고음
  function playSectionAlert(isSteep) {
    if (muted) return;
    initAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const notes = isSteep ? [440, 587, 440] : [523, 659];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = isSteep ? 'square' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);

      gain.gain.setValueAtTime(0.08, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.12);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.13);
    });
  }

  // 완주 팡파레 + 환호성 노이즈
  function playFinishFanfare() {
    if (muted) return;
    initAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  // === 2. 파티클 & 컷인 연출 상태 ===
  const particles = [];
  let cutIn = null;
  let lastThemeType = null;

  function ensureParticles(W, H, propType) {
    if (lastThemeType !== propType) {
      particles.length = 0;
      lastThemeType = propType;
    }
    const maxCount = propType === 'lamp' ? 24 : 36;
    while (particles.length < maxCount) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.75,
        size: 3 + Math.random() * 5,
        vx: -25 - Math.random() * 45,
        vy: 18 + Math.random() * 35,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4,
        alpha: 0.45 + Math.random() * 0.5
      });
    }
  }

  function drawParticles(ctx, W, H, theme, dt, speedKmh) {
    ensureParticles(W, H, theme.propType);
    const speedBoost = 1 + (speedKmh / 25);

    ctx.save();
    for (const p of particles) {
      p.x += p.vx * speedBoost * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.x < -15) p.x = W + 15;
      if (p.y > H * 0.85) {
        p.y = -10;
        p.x = Math.random() * W;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;

      if (theme.propType === 'cherry') {
        // 남산 벚꽃잎
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme.propType === 'lamp') {
        // 한강 야경 네온 빛망울
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 제주 유채꽃잎
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.85, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 만화 집중선 (90 RPM 이상 또는 고속 내리막)
  function drawSpeedLines(ctx, W, H, rpm, speedKmh) {
    const intensity = Math.max(
      (rpm - 88) / 32,
      (speedKmh - 36) / 22
    );
    if (intensity <= 0) return;

    const clamped = Math.min(1, intensity);
    const cx = W / 2;
    const cy = H * 0.52;
    const lineCount = Math.floor(26 + clamped * 28);
    const pulse = performance.now() * 0.025;

    ctx.save();
    ctx.strokeStyle = rpm >= 95
      ? `rgba(56, 189, 248, ${0.28 + clamped * 0.45})`
      : `rgba(255, 255, 255, ${0.22 + clamped * 0.35})`;

    for (let i = 0; i < lineCount; i++) {
      const angle = (i / lineCount) * Math.PI * 2 + Math.sin(pulse + i) * 0.02;
      const innerR = (250 - clamped * 75) + ((i * 37 + Math.floor(pulse * 8)) % 65);
      const outerR = Math.max(W, H) * 0.78;

      ctx.lineWidth = 1.5 + (i % 3) * 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
      ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 댄싱 모션 파라미터 계산 + 땀방울/오버드라이브 오라 렌더링
  function getRiderMotion(rpm, grade, pedalPhase) {
    const isDancing = grade >= 7 && rpm > 12;
    const isOverdrive = rpm >= 95;
    return {
      isDancing,
      isOverdrive,
      swayX: isDancing ? Math.sin(pedalPhase) * 14 : 0,
      swayAngle: isDancing ? Math.sin(pedalPhase) * 0.16 : 0,
      liftY: isDancing ? -14 + Math.abs(Math.sin(pedalPhase)) * 5 : 0
    };
  }

  function drawRiderOverlay(ctx, cx, cy, rpm, grade, pedalPhase) {
    const motion = getRiderMotion(rpm, grade, pedalPhase);

    ctx.save();
    ctx.translate(cx + motion.swayX, cy + motion.liftY);

    // 95 RPM 이상 오버드라이브 네온 오라
    if (motion.isOverdrive) {
      const auraR = 46 + Math.sin(performance.now() * 0.02) * 6;
      const grad = ctx.createRadialGradient(0, -18, 10, 0, -18, auraR);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -18, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 급경사 댄싱 시 만화 땀방울 튀김 효과
    if (motion.isDancing) {
      const t = (performance.now() * 0.004) % 1;
      ctx.fillStyle = '#bae6fd';
      [-1, 1].forEach((dir) => {
        const sx = dir * (22 + t * 22);
        const sy = -54 - Math.sin(t * Math.PI) * 18 + t * 10;
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 3.5, 5.5, dir * 0.4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // 만화 컷인 배너 (구간 진입, 오버드라이브, 급경사)
  function triggerCutIn(title, subtitle, color = '#38bdf8') {
    cutIn = { title, subtitle, color, life: 2.2, maxLife: 2.2 };
  }

  function drawCutIn(ctx, W, H, dt) {
    if (!cutIn) return;
    cutIn.life -= dt;
    if (cutIn.life <= 0) {
      cutIn = null;
      return;
    }

    const elapsed = cutIn.maxLife - cutIn.life;
    let slideX = 0;
    if (elapsed < 0.2) slideX = (1 - elapsed / 0.2) * -W;
    else if (cutIn.life < 0.25) slideX = (1 - cutIn.life / 0.25) * W;

    ctx.save();
    ctx.translate(slideX, H * 0.24);

    // 대각선 리본 배경
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(W, -46);
    ctx.lineTo(W, 28);
    ctx.lineTo(0, 40);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = cutIn.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(W, -46);
    ctx.moveTo(0, 40); ctx.lineTo(W, 28);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = cutIn.color;
    ctx.font = 'italic 900 30px sans-serif';
    ctx.fillText(cutIn.title, W / 2, 2);

    if (cutIn.subtitle) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(cutIn.subtitle, W / 2, 24);
    }
    ctx.textAlign = 'left';
    ctx.restore();
  }

  return {
    unlockAudio,
    toggleMute,
    updateWind,
    playGearShift,
    playOverdrive,
    playSectionAlert,
    playFinishFanfare,
    drawParticles,
    drawSpeedLines,
    getRiderMotion,
    drawRiderOverlay,
    triggerCutIn,
    drawCutIn
  };
})();