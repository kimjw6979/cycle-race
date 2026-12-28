/* =========================================================================
   FUN-RIDE 3D (펀라) — Open-Water Ocean Swim 20km Engine (swim.js v9)
   - Ironman-style 10km Outbound + Giant 10km Turnaround U-Turn + 10km Return
   - Procedural GLSL FBM 3D Wave Shader (Fresnel Sky Reflection + Sun Glitter
     + Subsurface Turquoise Scattering + Dynamic Foam Crests + Color Grading)
   - Volumetric 3D Sun God-Rays + Multi-Layer Sunlit 3D Clouds
   - InstancedMesh Floating Sight Buoys + 10km Giant Turnaround Arch Buoy
   - Golden Tropical Beach Start/Finish + Lifeguard Kayaks + Sailboats +
     Leaping 3D Dolphins + Soaring Seagulls
   - Dynamic Articulated 3D Freestyle (Front Crawl) Swimmers:
     38-deg Body Roll + High-Elbow Over-Water Recovery + Side Breathing +
     High-Cadence Flutter Kick + Hand-Entry 3D Splashes + Trailing Foam Wake
   ========================================================================= */
(function(){
  const SWIM_KITS = {
    neon_orange: { id:'neon_orange', name:'아이언 네온 오렌지', sub:'네온 오렌지 수모 · 시안 웻슈트', cap:'#ff5500', suit:'#141c2c', stripe:'#22d3ee', goggle:'#38bdf8' },
    elec_yellow: { id:'elec_yellow', name:'트라이 옐로 프로',   sub:'형광 옐로 수모 · 네이비 웻슈트', cap:'#facc15', suit:'#0f172a', stripe:'#facc15', goggle:'#fde047' },
    aqua_cyan:   { id:'aqua_cyan',   name:'오션 아쿠아 시안',   sub:'시안 블루 수모 · 화이트 웻슈트', cap:'#06b6d4', suit:'#172554', stripe:'#f8fafc', goggle:'#67e8f9' },
    hot_pink:    { id:'hot_pink',    name:'비비드 핑크 레이서', sub:'핫핑크 수모 · 차콜 웻슈트',     cap:'#ec4899', suit:'#18181b', stripe:'#f472b6', goggle:'#f9a8d4' },
    lime_pro:    { id:'lime_pro',    name:'에메랄드 라임 프로', sub:'형광 라임 수모 · 딥그린 웻슈트', cap:'#84cc16', suit:'#0d2329', stripe:'#4ade80', goggle:'#a3e635' },
    coral_red:   { id:'coral_red',   name:'코랄 레드 챔피언',   sub:'코랄 레드 수모 · 스텔스 웻슈트', cap:'#ef4444', suit:'#111827', stripe:'#fb7185', goggle:'#fca5a5' }
  };

  const SWIM_KIT_LIST = Object.values(SWIM_KITS);

  function getSwimKit(id){
    return SWIM_KITS[id] || SWIM_KITS.neon_orange;
  }

  /* =========================================================================
     SHARED ANALYTICAL OCEAN WAVE HEIGHT (MATCHES GLSL VERTEX SHADER EXACTLY!)
     ========================================================================= */
  function waveHeightAt(wx, wz, t, ampScale=1.0){
    const w1 = Math.sin(wx * 0.095 + wz * 0.145 + t * 1.85) * 0.22;
    const w2 = Math.sin(-wx * 0.140 + wz * 0.105 + t * 2.35) * 0.14;
    const w3 = Math.cos(wx * 0.240 + wz * 0.210 - t * 3.10) * 0.065;
    const w4 = Math.sin(wz * 0.420 - t * 4.20) * 0.025;
    return (w1 + w2 + w3 + w4) * ampScale;
  }

  let _swimOutlineMat = null;
  function mkToon(THREE, color, texToonGrad, extra){
    return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: texToonGrad || null }, extra || {}));
  }
  function addOutline(THREE, mesh, sx=1.07, sy=1.03, sz=1.07){
    if (!_swimOutlineMat){
      _swimOutlineMat = new THREE.MeshBasicMaterial({ color:'#0e1726', side:THREE.BackSide });
    }
    const sh = new THREE.Mesh(mesh.geometry, _swimOutlineMat);
    sh.scale.set(sx, sy, sz);
    sh.userData.noShadow = true;
    mesh.add(sh);
    return sh;
  }

  /* =========================================================================
     1. DYNAMIC ARTICULATED 3D FREESTYLE (FRONT CRAWL) SWIMMER
     ========================================================================= */
  function createSwimmerMesh3D(kit, skinHex, THREE, texToonGrad){
    const root = new THREE.Group();
    const bodyRollGroup = new THREE.Group();
    // Swimmer torso floats right at water surface (y ~ 0.02)
    root.add(bodyRollGroup);

    const mSuit   = mkToon(THREE, kit.suit   || '#141c2c', texToonGrad);
    const mStripe = mkToon(THREE, kit.stripe || '#22d3ee', texToonGrad);
    const mCap    = mkToon(THREE, kit.cap    || '#ff5500', texToonGrad);
    const mSkin   = mkToon(THREE, skinHex    || '#f5bc92', texToonGrad);
    const mGoggle = new THREE.MeshPhongMaterial({ color: kit.goggle || '#38bdf8', shininess:180, specular:'#ffffff' });
    const mStrap  = mkToon(THREE, '#0f172a', texToonGrad);

    // --- Streamlined Horizontal Athlete Torso (aligned along Z: -Z head/forward, +Z feet/rear) ---
    const torsoPts = [
      [0.02, -0.44], [0.13, -0.36], [0.16, -0.18], [0.17, 0.04],
      [0.21,  0.24], [0.22,  0.38], [0.15,  0.48], [0.02, 0.52]
    ].map(p => new THREE.Vector2(p[0], p[1]));
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
    torsoGeo.rotateX(-Math.PI / 2); // +y_lathe -> -Z (chest/shoulders forward!)
    const torso = new THREE.Mesh(torsoGeo, mSuit);
    torso.scale.set(1.06, 0.68, 1.0);
    addOutline(THREE, torso, 1.06, 1.08, 1.03);
    bodyRollGroup.add(torso);

    // High-Vis Triathlon Wetsuit Shoulder/Spine Speed Stripes
    const spineStripe = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.035, 0.72), mStripe);
    spineStripe.position.set(0, 0.135, 0.02);
    bodyRollGroup.add(spineStripe);
    for (const s of [-1, 1]){
      const flk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.58), mStripe);
      flk.position.set(s * 0.185, 0.02, 0.02);
      bodyRollGroup.add(flk);
    }

    // --- Articulated Breathing Head (High-Vis Silicone Swim Cap + Reflective Goggles!) ---
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.05, -0.50);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.12, 8), mSkin);
    neck.rotation.x = Math.PI * 0.5;
    neck.position.set(0, 0, 0.05);
    headPivot.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), mSkin);
    head.scale.set(0.92, 0.96, 1.08);
    head.position.set(0, 0.01, -0.07);
    addOutline(THREE, head, 1.07, 1.07, 1.07);
    headPivot.add(head);

    // Vivid Triathlon Silicone Swim Cap covering upper/back skull (super visible from chase cam!)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.126, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), mCap);
    cap.scale.set(0.95, 0.96, 1.12);
    cap.rotation.x = 0.25;
    cap.position.set(0, 0.022, -0.065);
    addOutline(THREE, cap, 1.06, 1.06, 1.06);
    headPivot.add(cap);

    // Mirror Swim Goggles + Strap
    const gogFrame = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.048, 0.055), mStrap);
    gogFrame.position.set(0, -0.058, -0.145);
    for (const s of [-1, 1]){
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mGoggle);
      lens.scale.set(1.15, 0.72, 0.55);
      lens.position.set(s * 0.044, -0.060, -0.172);
      headPivot.add(lens);
    }
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 6, 16), mStrap);
    strap.rotation.x = Math.PI * 0.45;
    strap.position.set(0, 0.005, -0.065);
    headPivot.add(gogFrame, strap);
    bodyRollGroup.add(headPivot);

    // --- True 2-Joint Articulated Freestyle Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Cupped Hand!) ---
    function makeSwimArm(side){
      const shPiv = new THREE.Group();
      shPiv.position.set(side * 0.23, 0.04, -0.34);

      const capSh = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), mStripe);
      addOutline(THREE, capSh, 1.09, 1.09, 1.09);
      shPiv.add(capSh);

      // Upper arm extends along -Z in rest pose (stretched forward!)
      const uLen = 0.34;
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, uLen, 9), mSuit);
      upper.rotation.x = Math.PI * 0.5;
      upper.position.set(0, 0, -uLen * 0.5);
      addOutline(THREE, upper, 1.09, 1.02, 1.09);
      shPiv.add(upper);

      const elPiv = new THREE.Group();
      elPiv.position.set(0, 0, -uLen);
      const elJoint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mSkin);
      elPiv.add(elJoint);

      const fLen = 0.34;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, fLen, 9), mSkin);
      fore.rotation.x = Math.PI * 0.5;
      fore.position.set(0, 0, -fLen * 0.5);
      addOutline(THREE, fore, 1.10, 1.02, 1.10);
      elPiv.add(fore);

      // Cupped Power-Pull Swimmer Hand
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.026, 0.145), mSkin);
      hand.position.set(0, 0, -fLen - 0.065);
      addOutline(THREE, hand, 1.08, 1.15, 1.06);
      elPiv.add(hand);

      shPiv.add(elPiv);
      bodyRollGroup.add(shPiv);
      return { sh: shPiv, el: elPiv, side };
    }
    const armL = makeSwimArm(-1);
    const armR = makeSwimArm(1);

    // --- True 2-Joint Articulated Flutter-Kick Legs (Hip -> Thigh -> Knee -> Shin -> Pointed Foot!) ---
    function makeSwimLeg(side){
      const hipPiv = new THREE.Group();
      hipPiv.position.set(side * 0.115, -0.02, 0.42);

      const tLen = 0.44;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, tLen, 9), mSuit);
      thigh.rotation.x = Math.PI * 0.5;
      thigh.position.set(0, 0, tLen * 0.5);
      addOutline(THREE, thigh, 1.08, 1.02, 1.08);
      hipPiv.add(thigh);

      const kneePiv = new THREE.Group();
      kneePiv.position.set(0, 0, tLen);
      const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), mSuit);
      kneePiv.add(kneeBall);

      const sLen = 0.44;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.032, sLen, 9), mSkin);
      shin.rotation.x = Math.PI * 0.5;
      shin.position.set(0, 0, sLen * 0.5);
      addOutline(THREE, shin, 1.09, 1.02, 1.09);
      kneePiv.add(shin);

      // Pointed Streamlined Swimmer Foot
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.032, 0.21), mSkin);
      foot.position.set(0, -0.01, sLen + 0.09);
      foot.rotation.x = -0.25;
      kneePiv.add(foot);

      hipPiv.add(kneePiv);
      bodyRollGroup.add(hipPiv);
      return { hip: hipPiv, knee: kneePiv, side };
    }
    const legL = makeSwimLeg(-1);
    const legR = makeSwimLeg(1);

    // --- Per-Swimmer Dynamic 3D Water Splash Particles, Foam Wake & Ripple Ring! ---
    const splashGeo = new THREE.IcosahedronGeometry(0.095, 1);
    const handSplashes = [];
    for (let i = 0; i < 8; i++){
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffffff' : '#bae6fd', transparent:true, opacity:0, depthWrite:false });
      const m = new THREE.Mesh(splashGeo, mat);
      m.visible = false;
      m.userData = { noShadow:true, side: i < 4 ? -1 : 1, idx: i % 4 };
      root.add(m);
      handSplashes.push(m);
    }

    const wakePuffs = [];
    const wakeGeo = new THREE.IcosahedronGeometry(0.14, 1);
    for (let i = 0; i < 10; i++){
      const mat = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#ffffff' : '#cffafe', transparent:true, opacity:0, depthWrite:false });
      const m = new THREE.Mesh(wakeGeo, mat);
      m.visible = false;
      m.userData = { noShadow:true, phaseOff: i / 10, side: (i % 2 === 0 ? -1 : 1) };
      root.add(m);
      wakePuffs.push(m);
    }

    // Twin Translucent V-Wake Surface Foam Trails behind the swimmer!
    const wakeRibbons = [];
    const ribGeo = new THREE.PlaneGeometry(0.24, 3.6);
    ribGeo.rotateX(-Math.PI / 2);
    for (const s of [-1, 1]){
      const mat = new THREE.MeshBasicMaterial({ color:'#e0f7ff', transparent:true, opacity:0.35, side:THREE.DoubleSide, depthWrite:false });
      const m = new THREE.Mesh(ribGeo, mat);
      m.position.set(s * 0.42, 0.04, 2.0);
      m.rotation.y = -s * 0.14;
      m.userData.noShadow = true;
      root.add(m);
      wakeRibbons.push(m);
    }

    // Surface Ripple Halo Ring
    const rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 24),
      new THREE.MeshBasicMaterial({ color:'#ffffff', transparent:true, opacity:0.45, side:THREE.DoubleSide, depthWrite:false })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.set(0, 0.03, -0.05);
    rippleRing.userData.noShadow = true;
    root.add(rippleRing);

    // Overdrive / Fever / Duel Lock-On Aqua-Gold Ring
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 1.02, 28),
      new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:0.78, side:THREE.DoubleSide, depthWrite:false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.06, 0.10);
    auraRing.visible = false;
    auraRing.userData.noShadow = true;
    root.add(auraRing);

    return {
      root, bodyRollGroup, headPivot, armL, armR, legL, legR,
      handSplashes, wakePuffs, wakeRibbons, rippleRing, auraRing,
      isSwimmer: true, strokePhase: Math.random() * Math.PI * 2,
      pitchSmooth: 0, sprintSmooth: 0
    };
  }

  /* =========================================================================
     2. ANIMATE DYNAMIC FREESTYLE (FRONT CRAWL) STROKE + SPLASHES + WAKE!
     ========================================================================= */
  function animateSwimmer3D(mObj, r, dt, curveVal, nowS, isDuelTarget, feverActive){
    const rpm = r.rpm || 0;
    const spd = r.v || 0;
    const moving = Math.min(1, spd / 3.0);
    const rawSprint = Math.min(1, Math.max(0, (rpm - 60) / 45) + (feverActive ? 0.35 : 0));
    mObj.sprintSmooth = (mObj.sprintSmooth || 0) + (rawSprint - (mObj.sprintSmooth || 0)) * Math.min(1, dt * 6);
    const sp = mObj.sprintSmooth * moving;

    // Freestyle stroke rate scales smoothly with RPM (natural ~0.85 Hz cruise -> ~1.55 Hz full sprint!)
    const strokeRate = moving > 0.05 ? (4.2 + (rpm / 90) * 4.4 + sp * 1.4) : 0.9;
    mObj.strokePhase = (mObj.strokePhase || 0) + strokeRate * dt;
    const ph = mObj.strokePhase;

    // 1. Authentic Freestyle Body Roll (±36°~44° shoulder rotation synchronized to arm pull!)
    const rollAmp = (0.52 + sp * 0.20) * moving + 0.05;
    const bodyRoll = Math.sin(ph) * rollAmp;
    mObj.bodyRollGroup.rotation.z = bodyRoll;
    // Slight hydrodynamic pitch surge on every catch & gentle buoyancy bob
    mObj.bodyRollGroup.rotation.x = 0.04 + Math.sin(ph * 2) * 0.045 * moving;
    mObj.bodyRollGroup.position.y = 0.03 + Math.sin(ph * 2) * 0.035 * moving + sp * 0.045;
    // Subtle yaw turn anticipation on U-turn curve
    mObj.bodyRollGroup.rotation.y = Math.max(-0.28, Math.min(0.28, -curveVal * 0.48));

    // 2. Dynamic 2-Joint Freestyle Arm Stroke (Over-Water High-Elbow Recovery + Deep Power Pull!)
    // Arm local rest direction is -Z (straight ahead!).
    // Rotating sh.rotation.x POSITIVE lifts the forward arm UP (+Y) out of the water!
    // Rotating sh.rotation.x NEGATIVE plunges the arm DOWN (-Y) into the water and sweeps BACK (+Z)!
    function driveSwimArm(arm, armPh){
      const s = arm.side;
      // Full continuous 360-deg windmill cycle:
      // armPh = 0: Entry forward (-Z, y~0)
      // armPh = PI/2: Deep underwater power pull (-Y)
      // armPh = PI: Exit at hip (+Z)
      // armPh = 3*PI/2: High-elbow over-water recovery arc (+Y)!
      const isRecovery = Math.sin(armPh) < 0; // PI .. 2PI
      const recT = isRecovery ? Math.sin(armPh - Math.PI) : 0; // 0..1 peak at 3*PI/2

      // Shoulder pitch sweeps smoothly 360 degrees
      arm.sh.rotation.x = -armPh;
      // Flare elbow wide outward during over-water recovery (authentic high-elbow crawl!)
      arm.sh.rotation.y = -s * (0.14 + recT * 0.42);
      arm.sh.rotation.z =  s * (0.10 + recT * 0.34);

      // Elbow bends cleanly ~75° during recovery & ~45° during mid underwater pull (EVF catch!)
      const pullBend = !isRecovery ? Math.sin(armPh) * 0.72 : 0;
      const recBend  = recT * 1.28;
      arm.el.rotation.x = -(pullBend + recBend) * (0.35 + 0.65 * moving);
      arm.el.rotation.y = s * (recT * 0.35);
    }
    driveSwimArm(mObj.armL, ph);
    driveSwimArm(mObj.armR, ph + Math.PI);

    // 3. Rhythmic Side-Breathing Head Turn (Breathes to right every 2 full cycles!)
    const breathCycle = (ph * 0.5) % (Math.PI * 2);
    // Breathe smoothly when right arm exits & body rolls right (around sin(ph) > 0.4 on alternate strokes)
    let breathAmt = 0;
    if (breathCycle > 0.35 && breathCycle < 1.55){
      breathAmt = Math.sin(((breathCycle - 0.35) / 1.20) * Math.PI);
    }
    // Keep head mostly level while body rolls underneath, then turn head sharply to side on breath!
    mObj.headPivot.rotation.z = -bodyRoll * 0.78 + breathAmt * 1.05 * moving;
    mObj.headPivot.rotation.x = -0.14 + breathAmt * 0.16 * moving;

    // 4. High-Cadence 6-Beat Flutter Kick (3 kicks per arm stroke!)
    const kickPh = ph * 3.0;
    const kickAmp = (0.32 + sp * 0.18) * moving + 0.04;
    const driveLeg = (leg, kp) => {
      const s = Math.sin(kp);
      const c = Math.cos(kp);
      leg.hip.rotation.x  = s * kickAmp;
      // Knee bends slightly on upbeat, snaps straight on downbeat whip!
      leg.knee.rotation.x = Math.max(0, -c) * (0.36 + sp * 0.16) * moving;
    };
    driveLeg(mObj.legL, kickPh);
    driveLeg(mObj.legR, kickPh + Math.PI);

    // 5. Hand-Entry 3D Water Splash Bursts (Left hand enters near ph % 2PI == 0, Right near PI!)
    const cycleL = ((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    const cycleR = (((ph + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    for (let i = 0; i < mObj.handSplashes.length; i++){
      const spM = mObj.handSplashes[i];
      const isL = spM.userData.side < 0;
      const cVal = isL ? cycleL : cycleR;
      const subIdx = spM.userData.idx;
      // Splash window: first 32% of cycle right after hand slices into water!
      if (moving > 0.12 && cVal < 0.34){
        const u = cVal / 0.34; // 0..1
        spM.visible = true;
        const spreadX = spM.userData.side * (0.26 + subIdx * 0.08 + u * 0.32);
        const arcY = Math.sin(u * Math.PI) * (0.42 + sp * 0.28 + (subIdx % 2) * 0.14);
        const zPos = -0.82 + subIdx * 0.14 + u * 0.45;
        spM.position.set(spreadX, 0.05 + arcY, zPos);
        const sc = (0.65 + u * 1.15) * (0.7 + sp * 0.5);
        spM.scale.set(sc, sc * 0.9, sc);
        spM.material.opacity = (1 - u) * 0.85 * moving;
      } else {
        spM.visible = false;
      }
    }

    // 6. Churning Flutter-Kick White Foam Wake Puffs + V-Wake Trails!
    const wakeRate = 2.0 + sp * 2.4;
    for (let i = 0; i < mObj.wakePuffs.length; i++){
      const p = mObj.wakePuffs[i];
      if (moving < 0.08){ p.visible = false; continue; }
      const life = ((nowS * wakeRate) + p.userData.phaseOff) % 1;
      p.visible = true;
      const spread = p.userData.side * (0.14 + life * 0.52);
      p.position.set(spread, 0.04 + Math.sin(life * Math.PI) * (0.16 + sp * 0.14), 1.12 + life * (2.4 + sp * 1.4));
      const sc = (0.55 + life * (1.45 + sp * 0.75)) * moving;
      p.scale.set(sc, sc * 0.42, sc * 1.25);
      p.material.opacity = Math.sin(life * Math.PI) * 0.65 * moving;
    }

    if (mObj.wakeRibbons){
      mObj.wakeRibbons.forEach((rb, idx) => {
        rb.visible = moving > 0.1;
        if (rb.visible){
          rb.material.opacity = (0.20 + sp * 0.26) * moving;
          rb.scale.set(0.8 + sp * 0.5, 1, 0.75 + sp * 0.65);
        }
      });
    }

    // 7. Expanding Surface Ripple Halo
    if (mObj.rippleRing){
      const rp = (nowS * (1.2 + sp * 0.8)) % 1;
      const rsc = 0.75 + rp * 1.55;
      mObj.rippleRing.scale.set(rsc, rsc, 1);
      mObj.rippleRing.material.opacity = (1 - rp) * 0.45 * (0.35 + moving * 0.65);
    }

    // 8. Overdrive / Fever / 1:1 Duel Lock-On Ring
    if (mObj.auraRing){
      const showAura = (!!r.me && (rpm >= 95 || feverActive)) || isDuelTarget;
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 14) * 0.12;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : '#22d3ee'));
      }
    }
  }

  /* =========================================================================
     3. NEXT-GEN 3D OCEAN WORLD ENGINE (PROCEDURAL GLSL WAVES + FRESNEL +
        VOLUMETRIC GOD-RAYS + INSTANCED BUOYS + 10KM TURNAROUND + BEACH + DOLPHINS!)
     ========================================================================= */
  let oceanGroup = null;
  let oceanMesh = null, oceanUniforms = null;
  let buoyInst = null, buoyCapInst = null;
  let godRayGroup = null, godRayMat = null;
  let oceanCloudGroup = null;
  let turnaroundGroup = null;
  let beachGroup = null;
  let kayakPool = [], yachtPool = [], dolphinPool = [], gullPool = [];
  let _builtHighQ = null;

  function makeBannerTex(THREE, title, sub, bg1, bg2, accent){
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 160;
    const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, bg1); gr.addColorStop(0.5, bg2); gr.addColorStop(1, bg1);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 160);
    g.fillStyle = accent; g.fillRect(0, 0, 512, 14); g.fillRect(0, 146, 512, 14);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff'; g.font = '900 54px sans-serif';
    g.fillText(title, 256, 86);
    g.fillStyle = accent; g.font = '700 24px sans-serif';
    g.fillText(sub, 256, 126);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }

  function createLifeguardKayak3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mHull = mkToon(THREE, '#facc15', texToonGrad);
    const mRed  = mkToon(THREE, '#ef4444', texToonGrad);
    const mSkin = mkToon(THREE, '#e8a87c', texToonGrad);
    const mDark = mkToon(THREE, '#1e293b', texToonGrad);
    // Tapered kayak hull
    const hPts = [[0.01,-1.8], [0.24,-1.2], [0.38,-0.3], [0.38,0.4], [0.22,1.2], [0.01,1.8]].map(p => new THREE.Vector2(p[0], p[1]));
    const hGeo = new THREE.LatheGeometry(hPts, 10);
    hGeo.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hGeo, mHull);
    hull.scale.set(1.1, 0.55, 1.0);
    addOutline(THREE, hull, 1.05, 1.08, 1.03);
    // Lifeguard sitting in cockpit
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.55, 8), mRed);
    torso.position.set(0, 0.42, 0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 9, 8), mSkin);
    head.position.set(0, 0.82, 0.05);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 10), mHull);
    hat.position.set(0, 0.92, 0.05);
    // Paddle pivoting left/right
    const padPiv = new THREE.Group();
    padPiv.position.set(0, 0.45, -0.15);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), mDark);
    shaft.rotation.z = Math.PI * 0.5;
    const bL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.03), mRed); bL.position.x = -1.1;
    const bR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.03), mRed); bR.position.x =  1.1;
    padPiv.add(shaft, bL, bR);
    g.add(hull, torso, head, hat, padPiv);
    g.userData.paddle = padPiv;
    return g;
  }

  function createSailboat3D(THREE, texToonGrad, sailColor){
    const g = new THREE.Group();
    const mHull  = mkToon(THREE, '#f8fafc', texToonGrad);
    const mTrim  = mkToon(THREE, '#0284c7', texToonGrad);
    const mMast  = mkToon(THREE, '#cbd5e1', texToonGrad);
    const mSail  = mkToon(THREE, sailColor || '#ffffff', texToonGrad, { side:THREE.DoubleSide });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 9.6), mHull);
    hull.position.y = 0.45;
    addOutline(THREE, hull, 1.03, 1.04, 1.02);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.2, 4), mHull);
    bow.rotation.x = -Math.PI * 0.5;
    bow.rotation.y = Math.PI * 0.25;
    bow.position.set(0, 0.55, -6.2);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.32, 9.7), mTrim);
    stripe.position.y = 0.72;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 3.8), mHull);
    cabin.position.set(0, 1.55, 0.6);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 12.2, 8), mMast);
    mast.position.set(0, 7.2, -0.4);
    const sShape = new THREE.Shape();
    sShape.moveTo(0, 0); sShape.lineTo(0, 10.6); sShape.quadraticCurveTo(2.4, 4.2, 4.6, 0.4); sShape.closePath();
    const sailGeo = new THREE.ShapeGeometry(sShape);
    sailGeo.rotateY(Math.PI * 0.5);
    const mainSail = new THREE.Mesh(sailGeo, mSail);
    mainSail.position.set(0.15, 2.2, -0.4);
    g.add(hull, bow, stripe, cabin, mast, mainSail);
    return g;
  }

  function createDolphin3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mTop = mkToon(THREE, '#3b82b6', texToonGrad);
    const mBot = mkToon(THREE, '#dbeafe', texToonGrad);
    const dPts = [
      [0.01,-1.15], [0.10,-0.88], [0.22,-0.55], [0.28,-0.15],
      [0.24, 0.35], [0.14, 0.78], [0.06, 1.12], [0.01, 1.22]
    ].map(p => new THREE.Vector2(p[0], p[1]));
    const bGeo = new THREE.LatheGeometry(dPts, 12);
    bGeo.rotateX(-Math.PI / 2);
    const body = new THREE.Mesh(bGeo, mTop);
    body.scale.set(0.88, 1.0, 1.0);
    addOutline(THREE, body, 1.06, 1.06, 1.04);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mBot);
    belly.scale.set(0.82, 0.55, 2.4);
    belly.position.set(0, -0.10, -0.12);
    // Dorsal fin
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), mTop);
    fin.scale.set(0.35, 1.0, 1.4);
    fin.rotation.x = -0.45;
    fin.position.set(0, 0.34, 0.08);
    // Horizontal tail flukes
    const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.24), mTop);
    fluke.position.set(0, 0, 1.18);
    // Side pectoral flippers
    for (const s of [-1, 1]){
      const pec = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.18), mTop);
      pec.position.set(s * 0.26, -0.06, -0.22);
      pec.rotation.z = -s * 0.42;
      pec.rotation.y = s * 0.35;
      g.add(pec);
    }
    g.add(body, belly, fin, fluke);
    return g;
  }

  function createSeagull3D(THREE){
    const g = new THREE.Group();
    const mW = new THREE.MeshBasicMaterial({ color:'#ffffff', side:THREE.DoubleSide });
    const mTip = new THREE.MeshBasicMaterial({ color:'#334155', side:THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), mW);
    body.scale.set(0.75, 0.65, 2.2);
    const mkW = (s) => {
      const piv = new THREE.Group();
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.26), mW);
      inner.rotation.x = -Math.PI * 0.5;
      inner.position.x = s * 0.38;
      const tip = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.20), mTip);
      tip.rotation.x = -Math.PI * 0.5;
      tip.position.x = s * 0.94;
      piv.add(inner, tip);
      return piv;
    };
    const wL = mkW(-1), wR = mkW(1);
    g.add(body, wL, wR);
    g.userData.wL = wL; g.userData.wR = wR;
    return g;
  }

  function createTurnaroundArch3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mRed  = mkToon(THREE, '#ef4444', texToonGrad);
    const mYel  = mkToon(THREE, '#facc15', texToonGrad);
    const mDark = mkToon(THREE, '#1e293b', texToonGrad);
    const mGlow = new THREE.MeshBasicMaterial({ color:'#fde047' });

    // Giant Floating Twin Pontoons + Towering Red/Yellow Inflatable Turnaround Arch!
    for (const s of [-1, 1]){
      const pontoon = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 7.6, 12), mYel);
      pontoon.rotation.x = Math.PI * 0.5;
      pontoon.position.set(s * 7.6, 0.3, 0);
      addOutline(THREE, pontoon, 1.04, 1.04, 1.02);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 8.8, 12), mRed);
      pillar.position.set(s * 7.6, 4.6, 0);
      addOutline(THREE, pillar, 1.05, 1.02, 1.05);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.22, 8, 16), mYel);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(s * 7.6, 5.2, 0);
      g.add(pontoon, pillar, ring);
    }
    const banTex = makeBannerTex(THREE, '10KM TURNAROUND', 'IRONMAN OPEN WATER · U-TURN BUOY', '#b91c1c', '#ef4444', '#fde047');
    const banMat = new THREE.MeshBasicMaterial({ map:banTex });
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(17.4, 2.8, 1.6), [mRed, mRed, mRed, mRed, banMat, banMat]);
    topArch.position.set(0, 9.4, 0);
    addOutline(THREE, topArch, 1.02, 1.04, 1.08);
    g.add(topArch);

    // Colossal Floating Central Pyramid Turn Buoy in the center of the U-turn!
    const giantBuoy = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.8, 4), mYel);
    giantBuoy.position.set(-10.8, 2.7, -3.5);
    addOutline(THREE, giantBuoy, 1.04, 1.04, 1.04);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), mGlow);
    beacon.position.set(-10.8, 5.9, -3.5);
    g.add(giantBuoy, beacon);
    g.userData.beacon = beacon;
    return g;
  }

  function createBeachShoreline3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mSand  = mkToon(THREE, '#f6d696', texToonGrad);
    const mWet   = mkToon(THREE, '#d4b072', texToonGrad);
    const mTrunk = mkToon(THREE, '#8b5a2b', texToonGrad);
    const mLeaf  = mkToon(THREE, '#2e9e44', texToonGrad);
    const mBlue  = mkToon(THREE, '#0284c7', texToonGrad);
    const mYel   = mkToon(THREE, '#facc15', texToonGrad);

    // Sweeping Tropical Golden Sand Beach Island / Shoreline
    const sand = new THREE.Mesh(new THREE.BoxGeometry(160, 2.4, 42), mSand);
    sand.position.set(0, 0.25, -26);
    const wetSlope = new THREE.Mesh(new THREE.BoxGeometry(160, 0.6, 12), mWet);
    wetSlope.rotation.x = 0.08;
    wetSlope.position.set(0, -0.15, -3.5);
    g.add(sand, wetSlope);

    // Grand Ironman Inflatable Beach Start / Finish Arch right on the beach!
    for (const s of [-1, 1]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 7.2, 10), mBlue);
      col.position.set(s * 6.8, 4.4, -10);
      addOutline(THREE, col, 1.05, 1.02, 1.05);
      g.add(col);
    }
    const fTex = makeBannerTex(THREE, 'SWIM FINISH · 20KM', 'FUN-RIDE IRONMAN OPEN WATER', '#0369a1', '#0284c7', '#fde047');
    const fMat = new THREE.MeshBasicMaterial({ map:fTex });
    const fBan = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.5, 1.3), [mBlue, mBlue, mBlue, mBlue, fMat, fMat]);
    fBan.position.set(0, 8.2, -10);
    g.add(fBan);

    // Swaying Tropical Palm Trees & Beach Umbrellas lining the golden shoreline!
    const umbCols = ['#ef4444', '#facc15', '#38bdf8', '#ec4899', '#22c55e'];
    for (let i = -5; i <= 5; i++){
      if (i === 0) continue;
      const px = i * 11.5;
      const pz = -16 - Math.abs(i % 2) * 5;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 8.5, 7), mTrunk);
      tr.position.set(px, 5.2, pz);
      tr.rotation.z = (i % 2 === 0 ? 0.14 : -0.14);
      g.add(tr);
      for (let f = 0; f < 5; f++){
        const ang = (f / 5) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.SphereGeometry(2.2, 7, 5), mLeaf);
        frond.scale.set(1.2, 0.20, 0.48);
        frond.position.set(px + Math.cos(ang) * 1.9, 9.2, pz + Math.sin(ang) * 1.9);
        frond.rotation.y = -ang;
        frond.rotation.z = -0.25;
        g.add(frond);
      }
      // Colorful beach umbrella
      const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), mYel);
      uPole.position.set(px + 3.2, 2.4, pz + 4.5);
      const uTop = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.85, 8), mkToon(THREE, umbCols[Math.abs(i) % umbCols.length], texToonGrad));
      uTop.position.set(px + 3.2, 3.8, pz + 4.5);
      g.add(uPole, uTop);
    }
    return g;
  }

  function buildOceanWorld(THREE, scene, texToonGrad, highQuality){
    if (oceanGroup && _builtHighQ === highQuality) return oceanGroup;
    if (oceanGroup){
      scene.remove(oceanGroup);
      oceanGroup = null;
    }
    _builtHighQ = highQuality;
    oceanGroup = new THREE.Group();

    // 1. PROCEDURAL GLSL FBM 3D OCEAN WAVE SURFACE (Gerstner + FBM + Fresnel Sky Reflection + Sun Glitter + Foam!)
    const segs = highQuality ? 104 : 60;
    const oGeo = new THREE.PlaneGeometry(460, 460, segs, segs);
    oGeo.rotateX(-Math.PI / 2);

    oceanUniforms = {
      uTime:      { value: 0 },
      uOffsetX:   { value: 0 },
      uOffsetZ:   { value: 0 },
      uAmpScale:  { value: 1.0 },
      uSunDir:    { value: new THREE.Vector3(0.18, 0.42, -0.88).normalize() },
      uDeepCol:   { value: new THREE.Color('#04386c') },
      uShallowCol:{ value: new THREE.Color('#0ea5c6') },
      uSubsurfCol:{ value: new THREE.Color('#28e6d8') },
      uSkyRefCol: { value: new THREE.Color('#9be4ff') },
      uSunCol:    { value: new THREE.Color('#fff5cc') },
      uFogCol:    { value: new THREE.Color('#bfe9ff') },
      uFogDensity:{ value: 0.0042 }
    };

    const oceanVert = `
      uniform float uTime;
      uniform float uOffsetX;
      uniform float uOffsetZ;
      uniform float uAmpScale;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vCrest;
      varying float vDist;

      float waveH(vec2 p, float t){
        float w1 = sin(p.x * 0.095 + p.y * 0.145 + t * 1.85) * 0.22;
        float w2 = sin(-p.x * 0.140 + p.y * 0.105 + t * 2.35) * 0.14;
        float w3 = cos(p.x * 0.240 + p.y * 0.210 - t * 3.10) * 0.065;
        float w4 = sin(p.y * 0.420 - t * 4.20) * 0.025;
        return (w1 + w2 + w3 + w4) * uAmpScale;
      }

      void main(){
        vec3 pos = position;
        vec2 wp = vec2(pos.x + uOffsetX, pos.z + uOffsetZ);
        float h = waveH(wp, uTime);
        float eps = 0.65;
        float hx = waveH(wp + vec2(eps, 0.0), uTime);
        float hz = waveH(wp + vec2(0.0, eps), uTime);
        vec3 n = normalize(vec3(h - hx, eps, h - hz));

        pos.y += h;
        vCrest = h;
        vNormalW = n;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
        vDist = length(mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const oceanFrag = `
      uniform float uTime;
      uniform float uOffsetX;
      uniform float uOffsetZ;
      uniform vec3 uSunDir;
      uniform vec3 uDeepCol;
      uniform vec3 uShallowCol;
      uniform vec3 uSubsurfCol;
      uniform vec3 uSkyRefCol;
      uniform vec3 uSunCol;
      uniform vec3 uFogCol;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vCrest;
      varying float vDist;

      float hash21(vec2 p){
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 3; i++){
          v += a * vnoise(p);
          p = p * 2.04 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main(){
        vec2 uvW = vec2(vWorldPos.x + uOffsetX, vWorldPos.z + uOffsetZ);
        // Micro capillary FBM wavelets for crisp sparkling ocean texture!
        float n1 = fbm(uvW * 0.26 + vec2(uTime * 0.35, -uTime * 0.28));
        float n2 = fbm(uvW * 0.55 - vec2(uTime * 0.42,  uTime * 0.31));
        vec3 N = normalize(vNormalW + vec3((n1 - 0.5) * 0.24, 0.0, (n2 - 0.5) * 0.24));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Schlick Fresnel sky reflection (dramatic glossy horizon reflection!)
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.4);

        // Deep-to-turquoise water base + subsurface scattering through sunlit wave crests!
        float crestFactor = smoothstep(-0.18, 0.36, vCrest);
        vec3 waterCol = mix(uDeepCol, uShallowCol, 0.35 + crestFactor * 0.65);
        float sss = pow(clamp(dot(V, -L + N * 0.55), 0.0, 1.0), 3.0) * (0.4 + crestFactor * 0.6);
        waterCol += uSubsurfCol * sss * 0.55;

        // Subtle sunlit turquoise caustic shimmer near swim lane
        float caust = smoothstep(0.56, 0.84, n1 * 0.6 + n2 * 0.4) * exp(-vDist * 0.022);
        waterCol += uSubsurfCol * caust * 0.22;

        // Sky & HDRI-like Horizon Reflection blend
        vec3 col = mix(waterCol, uSkyRefCol, clamp(fresnel * 0.72 + 0.06, 0.0, 0.86));

        // Crisp Sun Specular Glitter Path across ocean wavelets!
        vec3 H = normalize(L + V);
        float specSharp = pow(max(dot(N, H), 0.0), 96.0);
        float specBroad = pow(max(dot(N, H), 0.0), 18.0);
        col += uSunCol * (specSharp * 1.35 + specBroad * 0.22);

        // Dynamic Whitecap Sea Foam on steep wave crests & open-water lane shimmer
        float foamNoise = n1 * 0.55 + n2 * 0.45;
        float whitecap = smoothstep(0.52, 0.78, crestFactor * 0.72 + foamNoise * 0.48);
        col = mix(col, vec3(0.95, 0.99, 1.0), whitecap * 0.48);

        // Soft luminous turquoise swim-lane guide ribbon subtle underwater glow (x within ±6.5m)
        float laneGlow = (1.0 - smoothstep(5.4, 7.6, abs(vWorldPos.x))) * 0.07 * exp(-vDist * 0.008);
        col += vec3(0.15, 0.85, 0.95) * laneGlow;

        // Smooth atmospheric horizon fog + gentle filmic color grading curve!
        float fogF = 1.0 - exp(-pow(vDist * uFogDensity, 1.85));
        col = mix(col, uFogCol, clamp(fogF, 0.0, 1.0));
        col = col / (col + vec3(0.16)) * 1.14;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const oceanMat = new THREE.ShaderMaterial({
      uniforms: oceanUniforms,
      vertexShader: oceanVert,
      fragmentShader: oceanFrag,
      side: THREE.FrontSide
    });
    oceanMesh = new THREE.Mesh(oGeo, oceanMat);
    oceanMesh.frustumCulled = false;
    oceanGroup.add(oceanMesh);

    // 2. VOLUMETRIC 3D SUN GOD-RAYS (Additive Slanted Sunlight Beams Shimmering onto the Sea!)
    godRayGroup = new THREE.Group();
    godRayMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#fff4c4') },
        uOpacity: { value: highQuality ? 0.16 : 0.10 },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        void main(){
          float edgeX = sin(vUv.x * 3.14159);
          float fadeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float shimmer = 0.82 + 0.18 * sin(uTime * 1.2 + vUv.x * 6.0);
          float a = pow(edgeX, 1.6) * fadeY * uOpacity * shimmer;
          gl_FragColor = vec4(uColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const rayGeo = new THREE.PlaneGeometry(18, 95);
    const rayCount = highQuality ? 9 : 5;
    for (let i = 0; i < rayCount; i++){
      const m = new THREE.Mesh(rayGeo, godRayMat);
      m.position.set(-55 + i * (110 / Math.max(1, rayCount - 1)), 38, -110 - (i % 3) * 32);
      m.rotation.z = -0.28 + (i % 3) * 0.04;
      m.rotation.y = (i - rayCount * 0.5) * 0.06;
      m.userData.noShadow = true;
      godRayGroup.add(m);
    }
    oceanGroup.add(godRayGroup);

    // 3. MULTI-LAYER VOLUMETRIC-STYLE 3D SUNLIT OCEAN CLOUDS (Sculpted Multi-Puff Rim-Lit Clouds!)
    oceanCloudGroup = new THREE.Group();
    const mCloudTop = new THREE.MeshBasicMaterial({ color:'#fffef8', transparent:true, opacity:0.90, depthWrite:false });
    const mCloudRim = new THREE.MeshBasicMaterial({ color:'#ffe9b8', transparent:true, opacity:0.74, depthWrite:false });
    for (let i = 0; i < 12; i++){
      const cg = new THREE.Group();
      const ang = (i / 12) * Math.PI * 2;
      const rad = 165 + (i % 3) * 40;
      cg.position.set(Math.cos(ang) * rad, 34 + (i % 4) * 10, Math.sin(ang) * rad);
      for (let p = 0; p < 5; p++){
        const pr = 7.5 + (p === 2 ? 4.5 : (p % 2) * 2.5);
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 1), p < 2 ? mCloudRim : mCloudTop);
        puff.position.set((p - 2) * 7.2, (p === 2 ? 3.2 : (p % 2) * 1.4), (p % 2 ? 2.4 : -2.2));
        puff.scale.set(1.35, 0.58, 1.05);
        cg.add(puff);
      }
      cg.lookAt(0, cg.position.y, 0);
      cg.userData = { ang, rad, spd: 0.002 + (i % 3) * 0.001 };
      oceanCloudGroup.add(cg);
    }
    oceanGroup.add(oceanCloudGroup);

    // 4. INSTANCED FLOATING TRIATHLON SIGHT BUOYS (60 Buoys in 1 GPU Draw Call!)
    const BUOY_COUNT = 60;
    const bGeo = new THREE.ConeGeometry(0.72, 2.05, 4);
    bGeo.translate(0, 0.85, 0);
    const bMat = mkToon(THREE, '#ff6a00', texToonGrad);
    buoyInst = new THREE.InstancedMesh(bGeo, bMat, BUOY_COUNT);
    buoyInst.frustumCulled = false;

    const capGeo = new THREE.CylinderGeometry(0.42, 0.56, 0.34, 4);
    capGeo.translate(0, 1.15, 0);
    const capMat = new THREE.MeshBasicMaterial({ color:'#fde047' });
    buoyCapInst = new THREE.InstancedMesh(capGeo, capMat, BUOY_COUNT);
    buoyCapInst.frustumCulled = false;
    oceanGroup.add(buoyInst, buoyCapInst);

    // 5. 10KM GIANT TURNAROUND ARCH BUOY & BEACH START/FINISH SHORELINE
    turnaroundGroup = createTurnaroundArch3D(THREE, texToonGrad);
    turnaroundGroup.visible = false;
    oceanGroup.add(turnaroundGroup);

    beachGroup = createBeachShoreline3D(THREE, texToonGrad);
    beachGroup.visible = false;
    oceanGroup.add(beachGroup);

    // 6. LIVING OCEAN PROPS: Lifeguard Kayaks, Distant Sailboats, Leaping Dolphins, Soaring Seagulls!
    kayakPool = Array.from({ length: 4 }, () => { const m = createLifeguardKayak3D(THREE, texToonGrad); m.visible = false; oceanGroup.add(m); return m; });
    const sailCols = ['#ffffff', '#fde047', '#38bdf8', '#fb7185'];
    yachtPool = Array.from({ length: 6 }, (_, i) => { const m = createSailboat3D(THREE, texToonGrad, sailCols[i % sailCols.length]); m.visible = false; oceanGroup.add(m); return m; });
    dolphinPool = Array.from({ length: 4 }, (_, i) => { const m = createDolphin3D(THREE, texToonGrad); m.visible = false; m.userData.phase = i * 1.7; oceanGroup.add(m); return m; });
    gullPool = Array.from({ length: 8 }, (_, i) => { const m = createSeagull3D(THREE); m.userData.phase = i * 0.9; oceanGroup.add(m); return m; });

    scene.add(oceanGroup);
    return oceanGroup;
  }

  const _dummy = null;
  let _instDummy = null;

  function updateOceanWorld3D(ctx){
    const {
      THREE, scene, camera, hemiLight, sunLight, skyDome, horizonRing, cloudGroup,
      S, dt, highQuality, camModeIdx, phase, texToonGrad, updateSkyPalette,
      riderMeshes, sampleSpinePosition, curCurve, grade
    } = ctx;

    const me = S.riders[0];
    const course = S.course;
    const nowS = performance.now() * 0.001;
    const grp = buildOceanWorld(THREE, scene, texToonGrad, highQuality);
    grp.visible = true;

    // 1. Ocean Sky Palette & Dynamic Color Grading (Day Turquoise Tropical / Sunset Golden Ocean / Starlit Night Sea)
    const isSunset = phase === 'sunset';
    const isNight  = phase === 'night';
    if (isNight){
      updateSkyPalette('#06122c', '#102854', '#1b4074', '#0b2246', false, 'coast', 'night_highway');
      scene.fog.color.set('#142e58'); scene.fog.density = 0.0011;
      sunLight.color.set('#a8d0ff'); sunLight.intensity = 0.56;
      hemiLight.intensity = 0.48;
      oceanUniforms.uDeepCol.value.set('#021329');
      oceanUniforms.uShallowCol.value.set('#063458');
      oceanUniforms.uSubsurfCol.value.set('#0e7490');
      oceanUniforms.uSkyRefCol.value.set('#385a90');
      oceanUniforms.uSunCol.value.set('#cfe8ff');
      oceanUniforms.uFogCol.value.set('#142e58');
      godRayMat.uniforms.uOpacity.value = 0.04;
      godRayMat.uniforms.uColor.value.set('#93c5fd');
    } else if (isSunset){
      updateSkyPalette('#2b2574', '#e8685c', '#ffd070', '#c86042', true, 'coast', 'sunburst');
      scene.fog.color.set('#f5b47a'); scene.fog.density = 0.00072;
      sunLight.color.set('#ffd288'); sunLight.intensity = 0.98;
      hemiLight.intensity = 0.68;
      oceanUniforms.uDeepCol.value.set('#0a325c');
      oceanUniforms.uShallowCol.value.set('#106d8c');
      oceanUniforms.uSubsurfCol.value.set('#28c8b8');
      oceanUniforms.uSkyRefCol.value.set('#ffbe78');
      oceanUniforms.uSunCol.value.set('#ffe094');
      oceanUniforms.uFogCol.value.set('#f5b47a');
      godRayMat.uniforms.uOpacity.value = highQuality ? 0.22 : 0.12;
      godRayMat.uniforms.uColor.value.set('#ffd480');
    } else {
      updateSkyPalette('#0082d8', '#38bdf8', '#c8f2ff', '#1692c4', true, 'coast', 'clear_valley');
      scene.fog.color.set('#b8ecff'); scene.fog.density = 0.00062;
      sunLight.color.set('#fff9e2'); sunLight.intensity = 1.08;
      hemiLight.intensity = 0.78;
      oceanUniforms.uDeepCol.value.set('#04427c');
      oceanUniforms.uShallowCol.value.set('#089bc4');
      oceanUniforms.uSubsurfCol.value.set('#24e8d8');
      oceanUniforms.uSkyRefCol.value.set('#9be8ff');
      oceanUniforms.uSunCol.value.set('#fff7d6');
      oceanUniforms.uFogCol.value.set('#b8ecff');
      godRayMat.uniforms.uOpacity.value = highQuality ? 0.16 : 0.09;
      godRayMat.uniforms.uColor.value.set('#fff7cc');
    }

    // Wave amplitude swells gently during strong headwind/current segments!
    const swellAmp = 0.90 + Math.min(0.65, Math.max(0, (grade || 0) * 0.14));
    oceanUniforms.uTime.value = nowS;
    oceanUniforms.uOffsetX.value = 0;
    oceanUniforms.uOffsetZ.value = -me.d;
    oceanUniforms.uAmpScale.value = swellAmp;
    godRayMat.uniforms.uTime.value = nowS;

    // 2. Place & Animate Floating Instanced Triathlon Sight Buoys along both sides of the swim lane!
    if (!_instDummy) _instDummy = new THREE.Object3D();
    const buoySpacing = 22;
    const baseStep = Math.floor((me.d - 20) / buoySpacing);
    const BUOY_COUNT = buoyInst.count;
    const halfPairs = BUOY_COUNT / 2;
    for (let i = 0; i < halfPairs; i++){
      const dBuoy = (baseStep + i) * buoySpacing;
      const valid = dBuoy >= 15 && dBuoy <= (course.len - 15) && Math.abs(dBuoy - 10000) > 16;
      const sp = sampleSpinePosition(Math.max(me.d - 22, Math.min(me.d + 440, dBuoy)));
      const cosY = Math.cos(sp.yaw), sinY = Math.sin(sp.yaw);
      for (let sideIdx = 0; sideIdx < 2; sideIdx++){
        const idx = i * 2 + sideIdx;
        if (!valid || dBuoy < me.d - 20 || dBuoy > me.d + 430){
          _instDummy.scale.set(0, 0, 0);
        } else {
          const lat = sideIdx === 0 ? -7.2 : 7.2;
          const bx = sp.x + cosY * lat;
          const bz = sp.z - sinY * lat;
          const by = waveHeightAt(bx, bz - me.d, nowS, swellAmp) - 0.12;
          _instDummy.position.set(bx, by, bz);
          _instDummy.rotation.set(
            Math.sin(nowS * 2.1 + dBuoy * 0.05) * 0.16,
            -sp.yaw + (i % 4) * 0.4,
            Math.cos(nowS * 1.9 + dBuoy * 0.07) * 0.14
          );
          _instDummy.scale.set(1, 1, 1);
        }
        _instDummy.updateMatrix();
        buoyInst.setMatrixAt(idx, _instDummy.matrix);
        buoyCapInst.setMatrixAt(idx, _instDummy.matrix);
      }
    }
    buoyInst.instanceMatrix.needsUpdate = true;
    buoyCapInst.instanceMatrix.needsUpdate = true;

    // 3. 10.0km GIANT TURNAROUND U-TURN ARCH BUOY!
    const turnD = course.turnDist || 10000;
    if (turnD >= me.d - 30 && turnD <= me.d + 440){
      const sp = sampleSpinePosition(turnD);
      turnaroundGroup.visible = true;
      const ty = waveHeightAt(sp.x, sp.z - me.d, nowS, swellAmp) * 0.7;
      turnaroundGroup.position.set(sp.x, ty, sp.z);
      turnaroundGroup.rotation.set(Math.sin(nowS * 1.4) * 0.03, -sp.yaw, Math.cos(nowS * 1.2) * 0.03);
      if (turnaroundGroup.userData.beacon){
        const flash = Math.sin(nowS * 8.0) > 0;
        turnaroundGroup.userData.beacon.material.color.set(flash ? '#fde047' : '#ef4444');
      }
    } else {
      turnaroundGroup.visible = false;
    }

    // 4. GOLDEN TROPICAL BEACH SHORELINE (Visible behind at 0~420m launch AND approaching at 19.55km~20.0km Finish!)
    const nearFinishBeach = (course.len - me.d) < 430;
    const nearStartBeach  = me.d < 360;
    if (nearFinishBeach){
      const sp = sampleSpinePosition(course.len);
      beachGroup.visible = true;
      beachGroup.position.set(sp.x, 0, sp.z);
      beachGroup.rotation.set(0, -sp.yaw, 0);
    } else if (nearStartBeach){
      const sp = sampleSpinePosition(Math.max(me.d - 22, 0));
      beachGroup.visible = true;
      beachGroup.position.set(sp.x, 0, sp.z + 24);
      beachGroup.rotation.set(0, -sp.yaw + Math.PI, 0);
    } else {
      beachGroup.visible = false;
    }

    // 5. Place Lifeguard Kayaks, Sailboats, Leaping Dolphins & Soaring Seagulls!
    const placePool = (pool, stepM, latFn, phaseOff, animFn) => {
      const first = Math.floor((me.d - 16) / stepM);
      let used = 0;
      for (let s = first; s <= first + 10 && used < pool.length; s++){
        const dd = s * stepM + phaseOff;
        if (dd < 40 || dd > course.len - 80 || dd < me.d - 18 || dd > me.d + 410) continue;
        const m = pool[used++];
        const sp = sampleSpinePosition(dd);
        const lat = latFn(s);
        const cosY = Math.cos(sp.yaw), sinY = Math.sin(sp.yaw);
        const px = sp.x + cosY * lat, pz = sp.z - sinY * lat;
        const wy = waveHeightAt(px, pz - me.d, nowS, swellAmp);
        m.visible = true;
        m.position.set(px, wy, pz);
        m.rotation.set(0, -sp.yaw, 0);
        if (animFn) animFn(m, s, wy, nowS);
      }
      for (let k = used; k < pool.length; k++) pool[k].visible = false;
    };

    placePool(kayakPool, 135, s => (s % 2 === 0 ? -11.5 : 11.5), 40, (m, s, wy, t) => {
      m.rotation.z = Math.sin(t * 2.2 + s) * 0.10;
      if (m.userData.paddle) m.userData.paddle.rotation.z = Math.sin(t * 3.6 + s) * 0.38;
    });
    placePool(yachtPool, 160, s => (s % 2 === 0 ? -42 - (Math.abs(s) % 3) * 14 : 42 + (Math.abs(s) % 3) * 14), 75, (m, s, wy, t) => {
      m.position.y = wy * 0.5;
      m.rotation.y += (s % 2 === 0 ? 0.55 : -0.55);
      m.rotation.z = Math.sin(t * 1.1 + s) * 0.08;
    });
    placePool(dolphinPool, 150, s => (s % 2 === 0 ? -14.8 : 14.8), 95, (m, s, wy, t) => {
      // Graceful parabolic dolphin leap emerging out of the waves!
      const cyc = ((t * 0.55 + (m.userData.phase || 0)) % 1.0);
      if (cyc < 0.62){
        const u = cyc / 0.62; // 0..1 leap arc
        m.position.y = wy - 0.65 + Math.sin(u * Math.PI) * 3.15;
        m.rotation.x = Math.cos(u * Math.PI) * 0.88;
      } else {
        m.visible = false;
      }
    });

    // Overhead soaring seagulls circling gently in the sea breeze
    for (let i = 0; i < gullPool.length; i++){
      const gM = gullPool[i];
      const ang = nowS * (0.22 + (i % 3) * 0.07) + i * 0.85;
      const rad = 22 + (i % 4) * 12;
      gM.position.set(Math.cos(ang) * rad, 11 + (i % 3) * 4.5 + Math.sin(nowS * 2 + i) * 0.8, -32 + Math.sin(ang) * rad * 0.8);
      gM.rotation.y = -ang;
      const flap = Math.sin(nowS * 7.5 + i * 1.4) * 0.45;
      if (gM.userData.wL) gM.userData.wL.rotation.z =  flap;
      if (gM.userData.wR) gM.userData.wR.rotation.z = -flap;
    }

    // Drift sunlit 3D volumetric-style clouds
    if (oceanCloudGroup){
      oceanCloudGroup.position.set(0, 0, 0);
      for (const cg of oceanCloudGroup.children){
        cg.userData.ang += cg.userData.spd * dt;
        cg.position.x = Math.cos(cg.userData.ang) * cg.userData.rad;
        cg.position.z = Math.sin(cg.userData.ang) * cg.userData.rad;
        cg.lookAt(0, cg.position.y, 0);
      }
    }

    // 6. Position & Animate All 3D Freestyle Swimmers directly on the live 3D wave surface!
    S.riders.forEach((r, idx) => {
      const mObj = riderMeshes[idx];
      if (!mObj) return;
      if (r.d < me.d - 22 || r.d > me.d + 410){
        mObj.root.visible = false;
        return;
      }
      mObj.root.visible = !(r.me && camModeIdx === 2);
      const sp = sampleSpinePosition(r.d);
      const cosY = Math.cos(sp.yaw), sinY = Math.sin(sp.yaw);
      const sx = sp.x + cosY * r.lane;
      const sz = sp.z - sinY * r.lane;
      const wy = waveHeightAt(sx, sz - me.d, nowS, swellAmp);
      mObj.root.position.set(sx, wy, sz);
      mObj.root.rotation.order = 'YXZ';
      mObj.root.rotation.set(0, -sp.yaw, 0);
      if (mObj.isSwimmer){
        const duel = S && S.arcade && S.arcade.duel;
        const isDuelTarget = !r.me && duel && S.riders[duel.rivalIdx] === r;
        const feverActive = !!r.me && S && S.arcade && S.arcade.feverT > 0;
        animateSwimmer3D(mObj, r, dt, curCurve, nowS, isDuelTarget, feverActive);
      }
    });

    // 7. Dynamic Water-Skimming Open-Water Camera (Strictly Level Horizon — ZERO seasickness!)
    const sprintBoost = Math.min(8.0, Math.max(0, ((me.rpm || 0) - 74) * 0.22) + (S.arcade && S.arcade.feverT > 0 ? 3.5 : 0));
    const baseFov = camModeIdx === 0 ? 58 : (camModeIdx === 1 ? 60 : 65);
    camera.fov += (baseFov + sprintBoost - camera.fov) * Math.min(1, dt * 3.8);
    camera.updateProjectionMatrix();

    const pSp = sampleSpinePosition(me.d);
    const lookSp = sampleSpinePosition(me.d + 28);
    const meWaveY = waveHeightAt(pSp.x, pSp.z - me.d, nowS, swellAmp) * 0.35; // gently damped wave follow

    if (camModeIdx === 0){
      // 3인칭: Sleek low-water broadcast chase behind swimmer's splashing wake!
      camera.position.set(pSp.x, 1.52 + meWaveY, pSp.z + 3.45);
      camera.lookAt(lookSp.x, -0.45, lookSp.z);
    } else if (camModeIdx === 1){
      // 근접: Dramatic water-level action view right beside the splashing stroke!
      camera.position.set(pSp.x + 0.58, 1.05 + meWaveY, pSp.z + 2.35);
      camera.lookAt(lookSp.x, -0.35, lookSp.z);
    } else {
      // 1인칭: Swim Goggle open-water POV skimming over waves toward the buoys!
      camera.position.set(pSp.x, 0.56 + meWaveY * 1.4, pSp.z - 0.55);
      camera.lookAt(lookSp.x, 0.42, lookSp.z);
    }
    camera.up.set(0, 1, 0);

    sunLight.position.set(22, 42, -52);
    sunLight.target.position.set(0, 0, -24);
    sunLight.target.updateMatrixWorld();

    if (skyDome) skyDome.position.copy(camera.position);
    if (horizonRing){
      horizonRing.visible = false;
    }
    if (cloudGroup) cloudGroup.visible = false;
  }

  function hideOceanWorld(){
    if (oceanGroup) oceanGroup.visible = false;
  }

  window.FUNRIDE_SWIM = {
    SWIM_KITS,
    SWIM_KIT_LIST,
    getSwimKit,
    waveHeightAt,
    createSwimmerMesh3D,
    animateSwimmer3D,
    updateOceanWorld3D,
    hideOceanWorld
  };
})();
