/* =========================================================================
   FUN-RIDE 3D (펀라) — Open-Water Ocean Swim 20km Engine (swim.js v10)
   - Rich Deep Cobalt-to-Emerald Ocean GLSL Shader (60fps Locked, Zero Glare!)
   - True 3D Analytical 2-Bone IK Olympic Freestyle (Front Crawl) Biomechanics:
     * Smooth C2 Continuous Hand Trajectory (Reach -> Deep S-Pull -> Hip Exit ->
       Textbook High-Elbow Over-Water Recovery — Zero Gimbal Flip / Zero Stutter!)
     * Synchronized 38-deg Body Roll & Rhythmic Side Breathing
     * Anatomically Accurate Face-Down 6-Beat Flutter Kick (Upward Knee Flex!)
     * Crisp Hand-Entry Water Spray Bursts & Frothy White V-Wake Trail
   - Sleek Inflatable Cylindrical Triathlon Race Buoys (InstancedMesh)
   - 10km Giant Turnaround Arch Buoy + Tropical Beach Start/Finish +
     Stable Non-Popping Kayaks, Sailboats, Leaping Dolphins & Seagulls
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
    const w1 = Math.sin(wx * 0.085 + wz * 0.135 + t * 1.75) * 0.24;
    const w2 = Math.sin(-wx * 0.125 + wz * 0.095 + t * 2.20) * 0.15;
    const w3 = Math.cos(wx * 0.220 + wz * 0.195 - t * 2.85) * 0.065;
    const w4 = Math.sin(wz * 0.360 - t * 3.60) * 0.025;
    return (w1 + w2 + w3 + w4) * ampScale;
  }

  let _swimOutlineMat = null;
  function mkToon(THREE, color, texToonGrad, extra){
    return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: texToonGrad || null }, extra || {}));
  }
  function addOutline(THREE, mesh, sx=1.07, sy=1.03, sz=1.07){
    if (!_swimOutlineMat){
      _swimOutlineMat = new THREE.MeshBasicMaterial({ color:'#0c1424', side:THREE.BackSide });
    }
    const sh = new THREE.Mesh(mesh.geometry, _swimOutlineMat);
    sh.scale.set(sx, sy, sz);
    sh.userData.noShadow = true;
    mesh.add(sh);
    return sh;
  }

  // Zero-GC reusable scratch vectors for smooth 60fps 2-Bone Analytical Arm IK
  let _vA = null, _vB = null, _vDir = null, _vUp = null;
  function alignLimb(THREE, mesh, x1, y1, z1, x2, y2, z2){
    if (!_vA){
      _vA = new THREE.Vector3(); _vB = new THREE.Vector3();
      _vDir = new THREE.Vector3(); _vUp = new THREE.Vector3(0, 1, 0);
    }
    _vA.set(x1, y1, z1);
    _vB.set(x2, y2, z2);
    const len = _vA.distanceTo(_vB);
    mesh.position.copy(_vA).add(_vB).multiplyScalar(0.5);
    _vDir.subVectors(_vB, _vA);
    if (len > 1e-4){
      _vDir.divideScalar(len);
      mesh.quaternion.setFromUnitVectors(_vUp, _vDir);
      mesh.scale.set(1, len, 1);
    }
  }

  function solve2BoneIK(sx, sy, sz, tx, ty, tz, L1, L2, px0, py0, pz0){
    const dx = tx - sx, dy = ty - sy, dz = tz - sz;
    const d = Math.max(1e-5, Math.hypot(dx, dy, dz));
    const maxD = L1 + L2 - 0.015;
    const minD = Math.abs(L1 - L2) + 0.08;
    const dc = Math.max(minD, Math.min(maxD, d));
    const ux = dx / d, uy = dy / d, uz = dz / d;
    // Project pole direction perpendicular to Shoulder->Target axis
    const dotp = px0 * ux + py0 * uy + pz0 * uz;
    let px = px0 - dotp * ux, py = py0 - dotp * uy, pz = pz0 - dotp * uz;
    const pl = Math.hypot(px, py, pz);
    if (pl < 1e-4){ px = 0; py = 1; pz = 0; }
    else { px /= pl; py /= pl; pz /= pl; }
    const a = (L1 * L1 - L2 * L2 + dc * dc) / (2 * dc);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    return {
      ex: sx + ux * a + px * h,
      ey: sy + uy * a + py * h,
      ez: sz + uz * a + pz * h,
      hx: sx + ux * dc,
      hy: sy + uy * dc,
      hz: sz + uz * dc
    };
  }

  /* =========================================================================
     1. SCULPTED ATHLETIC 3D OLYMPIC FREESTYLE (FRONT CRAWL) SWIMMER
     ========================================================================= */
  function createSwimmerMesh3D(kit, skinHex, THREE, texToonGrad){
    const root = new THREE.Group();
    const swimmerRig = new THREE.Group();
    swimmerRig.scale.setScalar(1.16);
    root.add(swimmerRig);

    const bodyRollGroup = new THREE.Group();
    swimmerRig.add(bodyRollGroup);

    const mSuit   = mkToon(THREE, kit.suit   || '#141c2c', texToonGrad);
    const mStripe = mkToon(THREE, kit.stripe || '#22d3ee', texToonGrad);
    const mCap    = mkToon(THREE, kit.cap    || '#ff5500', texToonGrad);
    const mSkin   = mkToon(THREE, skinHex    || '#f5bc92', texToonGrad);
    const mGoggle = new THREE.MeshPhongMaterial({ color: kit.goggle || '#38bdf8', shininess:180, specular:'#ffffff' });
    const mStrap  = mkToon(THREE, '#0f172a', texToonGrad);

    // --- Streamlined Sculpted Athlete Torso (-Z forward, +Z rear) ---
    const torsoPts = [
      [0.02, -0.44], [0.14, -0.36], [0.16, -0.18], [0.17, 0.04],
      [0.21,  0.24], [0.22,  0.38], [0.15,  0.48], [0.02, 0.52]
    ].map(p => new THREE.Vector2(p[0], p[1]));
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
    torsoGeo.rotateX(-Math.PI / 2);
    const torso = new THREE.Mesh(torsoGeo, mSuit);
    torso.scale.set(1.08, 0.68, 1.0);
    addOutline(THREE, torso, 1.06, 1.08, 1.03);
    bodyRollGroup.add(torso);

    // Sleek Triathlon Wetsuit Spine & Flank Accent Stripes
    const spineStripe = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.028, 0.72), mStripe);
    spineStripe.position.set(0, 0.136, 0.02);
    bodyRollGroup.add(spineStripe);
    for (const s of [-1, 1]){
      const flk = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.052, 0.58), mStripe);
      flk.position.set(s * 0.19, 0.02, 0.02);
      bodyRollGroup.add(flk);
      // Rounded wetsuit deltoid shoulder cap on torso
      const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), mStripe);
      shCap.position.set(s * 0.23, 0.05, -0.34);
      addOutline(THREE, shCap, 1.08, 1.08, 1.08);
      bodyRollGroup.add(shCap);
    }

    // --- Articulated Breathing Head (Vivid Silicone Swim Cap + Mirror Goggles) ---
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

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.127, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), mCap);
    cap.scale.set(0.95, 0.96, 1.12);
    cap.rotation.x = 0.26;
    cap.position.set(0, 0.022, -0.065);
    addOutline(THREE, cap, 1.06, 1.06, 1.06);
    headPivot.add(cap);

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

    // --- True 2-Bone Analytical IK Arms (Mounted in swimmerRig space for smooth water-accurate trajectories!) ---
    function makeIKSwimArm(side){
      // Upper arm (unit height along +Y for alignLimb: wetsuit sleeve upper half + toned bicep skin)
      const upper = new THREE.Group();
      const uSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.066, 0.52, 10), mSuit);
      uSleeve.position.y = -0.24;
      addOutline(THREE, uSleeve, 1.09, 1.01, 1.09);
      const uTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.08, 10), mStripe);
      uTrim.position.y = 0.04;
      const uSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.053, 0.44, 10), mSkin);
      uSkin.position.y = 0.28;
      addOutline(THREE, uSkin, 1.09, 1.01, 1.09);
      upper.add(uSleeve, uTrim, uSkin);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), mSkin);
      addOutline(THREE, elbow, 1.10, 1.10, 1.10);

      // Sculpted tapered forearm (unit height along +Y)
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.046, 1.0, 10), mSkin);
      addOutline(THREE, forearm, 1.10, 1.01, 1.10);

      // Rounded cupped swimmer hand (aligned smoothly along forearm!)
      const hand = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mSkin);
      palm.scale.set(0.85, 1.45, 0.34);
      palm.position.y = 0.065;
      addOutline(THREE, palm, 1.08, 1.06, 1.12);
      hand.add(palm);

      swimmerRig.add(upper, elbow, forearm, hand);
      return { upper, elbow, forearm, hand, side };
    }
    const armL = makeIKSwimArm(-1);
    const armR = makeIKSwimArm(1);

    // --- Anatomically Correct Face-Down 2-Joint Flutter-Kick Legs ---
    function makeSwimLeg(side){
      const hipPiv = new THREE.Group();
      hipPiv.position.set(side * 0.115, -0.01, 0.42);

      const tLen = 0.44;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, tLen, 10), mSuit);
      thigh.rotation.x = Math.PI * 0.5;
      thigh.position.set(0, 0, tLen * 0.5);
      addOutline(THREE, thigh, 1.08, 1.02, 1.08);
      hipPiv.add(thigh);

      const kneePiv = new THREE.Group();
      kneePiv.position.set(0, 0, tLen);
      const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), mSuit);
      kneePiv.add(kneeBall);

      const sLen = 0.43;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.032, sLen, 10), mSkin);
      shin.rotation.x = Math.PI * 0.5;
      shin.position.set(0, 0, sLen * 0.5);
      addOutline(THREE, shin, 1.09, 1.02, 1.09);
      kneePiv.add(shin);

      // Pointed Streamlined Swimmer Foot (plantarflexed along +Z!)
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.054, 8, 6), mSkin);
      foot.scale.set(0.75, 0.36, 1.95);
      foot.position.set(0, 0.01, sLen + 0.095);
      foot.rotation.x = 0.22;
      kneePiv.add(foot);

      hipPiv.add(kneePiv);
      bodyRollGroup.add(hipPiv);
      return { hip: hipPiv, knee: kneePiv, side };
    }
    const legL = makeSwimLeg(-1);
    const legR = makeSwimLeg(1);

    // --- Crisp Water Splash Droplets (Hand Entry) + Frothy Flutter-Kick Foam Wake ---
    const dropGeo = new THREE.IcosahedronGeometry(0.058, 0);
    const handSplashes = [];
    for (let i = 0; i < 12; i++){
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffffff' : '#dff6ff', transparent:true, opacity:0, depthWrite:false });
      const m = new THREE.Mesh(dropGeo, mat);
      m.visible = false;
      m.userData = { noShadow:true, side: i < 6 ? -1 : 1, idx: i % 6 };
      root.add(m);
      handSplashes.push(m);
    }

    const wakePuffs = [];
    const wakeGeo = new THREE.IcosahedronGeometry(0.095, 1);
    for (let i = 0; i < 12; i++){
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffffff' : '#d6f4ff', transparent:true, opacity:0, depthWrite:false });
      const m = new THREE.Mesh(wakeGeo, mat);
      m.visible = false;
      m.userData = { noShadow:true, phaseOff: i / 12, side: (i % 2 === 0 ? -1 : 1) };
      root.add(m);
      wakePuffs.push(m);
    }

    // Sleek Translucent V-Wake Surface Foam Trails behind the kicking feet!
    const wakeRibbons = [];
    const ribGeo = new THREE.PlaneGeometry(0.22, 3.8);
    ribGeo.rotateX(-Math.PI / 2);
    for (const s of [-1, 1]){
      const mat = new THREE.MeshBasicMaterial({ color:'#e8f9ff', transparent:true, opacity:0.34, side:THREE.DoubleSide, depthWrite:false });
      const m = new THREE.Mesh(ribGeo, mat);
      m.position.set(s * 0.38, 0.05, 2.35);
      m.rotation.y = -s * 0.13;
      m.userData.noShadow = true;
      root.add(m);
      wakeRibbons.push(m);
    }

    // Overdrive / Fever / Duel Lock-On Subtle Ring (only visible on Overdrive/Fever/Target!)
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.98, 28),
      new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:0.75, side:THREE.DoubleSide, depthWrite:false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.07, 0.10);
    auraRing.visible = false;
    auraRing.userData.noShadow = true;
    root.add(auraRing);

    return {
      root, swimmerRig, bodyRollGroup, headPivot, armL, armR, legL, legR,
      handSplashes, wakePuffs, wakeRibbons, auraRing,
      isSwimmer: true, strokePhase: Math.random() * Math.PI * 2,
      sprintSmooth: 0
    };
  }

  /* =========================================================================
     2. ANIMATE FLUID OLYMPIC FREESTYLE (2-BONE IK ARMS + BODY ROLL + 6-BEAT KICK!)
     ========================================================================= */
  function animateSwimmer3D(mObj, r, dt, curveVal, nowS, isDuelTarget, feverActive, THREE){
    const rpm = r.rpm || 0;
    const spd = r.v || 0;
    const moving = Math.min(1, spd / 2.8);
    const rawSprint = Math.min(1, Math.max(0, (rpm - 60) / 45) + (feverActive ? 0.35 : 0));
    mObj.sprintSmooth = (mObj.sprintSmooth || 0) + (rawSprint - (mObj.sprintSmooth || 0)) * Math.min(1, dt * 6);
    const sp = mObj.sprintSmooth * moving;

    // Fluid, natural Olympic freestyle cadence (0.72 Hz easy cruise -> 1.25 Hz sprint — never frantic or choppy!)
    const strokeRate = moving > 0.05 ? (3.5 + (rpm / 90) * 3.1 + sp * 1.0) : 0.7;
    mObj.strokePhase = (mObj.strokePhase || 0) + strokeRate * dt;
    const ph = mObj.strokePhase;

    // 1. Authentic Freestyle Body Roll (±38° shoulder rotation in exact phase with arm recovery!)
    // When ph = 3*PI/2 (Left arm high-elbow recovery), sin(ph) = -1 -> roll < 0 -> Left shoulder lifts UP out of water!
    const rollAmp = (0.58 + sp * 0.14) * moving + 0.04;
    const bodyRoll = Math.sin(ph) * rollAmp;
    mObj.bodyRollGroup.rotation.z = bodyRoll;
    mObj.bodyRollGroup.rotation.x = 0.03 + Math.sin(ph * 2) * 0.032 * moving;
    mObj.bodyRollGroup.position.y = 0.04 + Math.sin(ph * 2) * 0.025 * moving + sp * 0.03;
    mObj.swimmerRig.rotation.y = Math.max(-0.24, Math.min(0.24, -curveVal * 0.42));

    // 2. Smooth 3D Analytical 2-Bone IK Freestyle Arms (Zero Euler Flips, Textbook High-Elbow Recovery!)
    const L1 = 0.36, L2 = 0.36;
    const cosR = Math.cos(bodyRoll), sinR = Math.sin(bodyRoll);
    const rigY = mObj.bodyRollGroup.position.y;

    function driveIKSwimArm(arm, armPh){
      const side = arm.side;
      // Shoulder world position in swimmerRig space after bodyRoll around Z
      const sx0 = side * 0.23, sy0 = 0.05, sz0 = -0.34;
      const sx = sx0 * cosR - sy0 * sinR;
      const sy = sx0 * sinR + sy0 * cosR + rigY;
      const sz = sz0;

      // Smooth C2 harmonic hand trajectory:
      // armPh = 0:      Water Entry & Streamlined Reach ahead (-Z = -0.96, Y = -0.02)
      // armPh = PI/2:   Deep Underwater S-Pull under chest (-Z = -0.30, Y = -0.52)
      // armPh = PI:     Power Push & Hip Exit (+Z = +0.35, Y = -0.02)
      // armPh = 3*PI/2: High-Elbow Over-Water Recovery (Hand glides low at Y = +0.16 while Elbow arches high at Y = +0.52!)
      const reachScale = 0.45 + 0.55 * moving;
      const hx = side * (0.28 - 0.14 * Math.sin(armPh) - 0.04 * Math.cos(armPh));
      const hy = (-0.10 - 0.34 * Math.sin(armPh) + 0.08 * Math.cos(2 * armPh)) * reachScale - (1 - reachScale) * 0.12;
      const hz = -0.30 - (0.66 * Math.cos(armPh) + 0.05 * Math.sin(2 * armPh)) * reachScale;

      // Smooth pole vector blend: outward during underwater pull -> HIGH & OUTWARD during over-water recovery!
      const recBlend = 0.5 - 0.5 * Math.sin(armPh); // 0 at mid-pull, 1 at mid-recovery (C-infinity smooth!)
      const px = side * (0.85 - 0.25 * recBlend);
      const py = 0.15 + 0.95 * recBlend;
      const pz = 0.22;

      const ik = solve2BoneIK(sx, sy, sz, hx, hy, hz, L1, L2, px, py, pz);
      alignLimb(THREE, arm.upper, sx, sy, sz, ik.ex, ik.ey, ik.ez);
      arm.elbow.position.set(ik.ex, ik.ey, ik.ez);
      alignLimb(THREE, arm.forearm, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
      arm.hand.position.set(ik.hx, ik.hy, ik.hz);
      arm.hand.quaternion.copy(arm.forearm.quaternion);
    }
    driveIKSwimArm(mObj.armL, ph);
    driveIKSwimArm(mObj.armR, ph + Math.PI);

    // 3. Rhythmic Side-Breathing Head Turn (Breathes smoothly to right every 2 full strokes!)
    const breathCyc = ((ph * 0.5) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    // Smooth raised-cosine breath pulse when right shoulder is lifted (near ph = PI/2 -> breathCyc ≈ PI/4)
    let breathAmt = 0;
    if (breathCyc > 0.20 && breathCyc < 1.45){
      const bt = (breathCyc - 0.20) / 1.25;
      breathAmt = Math.sin(bt * Math.PI);
      breathAmt = breathAmt * breathAmt;
    }
    // Head stays steady facing down between breaths, then rotates cleanly to right side pocket to breathe!
    mObj.headPivot.rotation.z = -bodyRoll * 0.85 + breathAmt * 0.95 * moving;
    mObj.headPivot.rotation.x = -0.10 + breathAmt * 0.12 * moving;

    // 4. Anatomically Correct Face-Down 6-Beat Flutter Kick (Knees flex UPWARD toward sky on upbeat, NEVER backward!)
    const kickPh = ph * 3.0;
    const kickAmp = (0.25 + sp * 0.14) * moving + 0.03;
    const driveLeg = (leg, kp) => {
      const s = Math.sin(kp);
      const c = Math.cos(kp);
      leg.hip.rotation.x = s * kickAmp;
      // Smooth negative rotation lifts shin/foot UP (+Y) on upbeat, extends cleanly on downbeat whip!
      leg.knee.rotation.x = -(0.06 + 0.18 * (0.5 - 0.5 * c)) * (0.35 + 0.65 * moving);
    };
    driveLeg(mObj.legL, kickPh);
    driveLeg(mObj.legR, kickPh + Math.PI);

    // 5. Crisp Hand-Entry Water Splash Droplets (Trigger right when hand spears into water near armPh == 0!)
    const cycL = (((ph) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    const cycR = (((ph + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    for (let i = 0; i < mObj.handSplashes.length; i++){
      const spM = mObj.handSplashes[i];
      const isL = spM.userData.side < 0;
      const cVal = isL ? cycL : cycR;
      const subIdx = spM.userData.idx;
      if (moving > 0.12 && cVal < 0.28){
        const u = cVal / 0.28;
        spM.visible = true;
        const spreadX = spM.userData.side * (0.28 + (subIdx % 3) * 0.09 + u * 0.36);
        const arcY = Math.sin(u * Math.PI) * (0.34 + sp * 0.24 + (subIdx % 3) * 0.10);
        const zPos = -1.08 + (subIdx % 3) * 0.12 + u * 0.55;
        spM.position.set(spreadX, 0.04 + arcY, zPos);
        const sc = (0.60 + u * 0.85) * (0.75 + sp * 0.45);
        spM.scale.set(sc, sc * 0.85, sc);
        spM.material.opacity = (1 - u) * 0.88 * moving;
      } else {
        spM.visible = false;
      }
    }

    // 6. Churning Flutter-Kick Whitewater Foam Wake behind the feet!
    const wakeRate = 2.2 + sp * 2.2;
    for (let i = 0; i < mObj.wakePuffs.length; i++){
      const p = mObj.wakePuffs[i];
      if (moving < 0.08){ p.visible = false; continue; }
      const life = ((nowS * wakeRate) + p.userData.phaseOff) % 1;
      p.visible = true;
      const spread = p.userData.side * (0.14 + life * 0.44);
      p.position.set(spread, 0.05 + Math.sin(life * Math.PI) * (0.14 + sp * 0.12), 1.32 + life * (2.5 + sp * 1.4));
      const sc = (0.52 + life * (1.25 + sp * 0.65)) * moving;
      p.scale.set(sc, sc * 0.36, sc * 1.35);
      p.material.opacity = Math.sin(life * Math.PI) * 0.68 * moving;
    }

    if (mObj.wakeRibbons){
      for (const rb of mObj.wakeRibbons){
        rb.visible = moving > 0.1;
        if (rb.visible){
          rb.material.opacity = (0.22 + sp * 0.24) * moving;
          rb.scale.set(0.8 + sp * 0.45, 1, 0.8 + sp * 0.6);
        }
      }
    }

    // 7. Overdrive / Fever / 1:1 Duel Lock-On Ring
    if (mObj.auraRing){
      const showAura = (!!r.me && (rpm >= 95 || feverActive)) || isDuelTarget;
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 14) * 0.10;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : '#22d3ee'));
      }
    }
  }

  /* =========================================================================
     3. 60FPS DEEP-BLUE OCEAN WORLD ENGINE (NO GLARE, ZERO STUTTER!)
     ========================================================================= */
  let oceanGroup = null;
  let oceanMesh = null, oceanUniforms = null;
  let buoyInst = null, buoyStripeInst = null, buoyTopInst = null;
  let godRayGroup = null, godRayMat = null;
  let oceanCloudGroup = null;
  let turnaroundGroup = null;
  let beachGroup = null;
  let kayakPool = [], yachtPool = [], dolphinPool = [], gullPool = [];
  let _builtHighQ = null;
  let _instDummy = null;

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
    const mHull = mkToon(THREE, '#eab308', texToonGrad);
    const mRed  = mkToon(THREE, '#dc2626', texToonGrad);
    const mSkin = mkToon(THREE, '#e8a87c', texToonGrad);
    const mDark = mkToon(THREE, '#1e293b', texToonGrad);
    const hPts = [[0.01,-1.8], [0.24,-1.2], [0.38,-0.3], [0.38,0.4], [0.22,1.2], [0.01,1.8]].map(p => new THREE.Vector2(p[0], p[1]));
    const hGeo = new THREE.LatheGeometry(hPts, 10);
    hGeo.rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(hGeo, mHull);
    hull.scale.set(1.1, 0.55, 1.0);
    addOutline(THREE, hull, 1.05, 1.08, 1.03);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.55, 8), mRed);
    torso.position.set(0, 0.42, 0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 9, 8), mSkin);
    head.position.set(0, 0.82, 0.05);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 10), mHull);
    hat.position.set(0, 0.92, 0.05);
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
    const mHull = mkToon(THREE, '#e2e8f0', texToonGrad);
    const mTrim = mkToon(THREE, '#0369a1', texToonGrad);
    const mMast = mkToon(THREE, '#94a3b8', texToonGrad);
    const mSail = mkToon(THREE, sailColor || '#f1f5f9', texToonGrad, { side:THREE.DoubleSide });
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
    const mTop = mkToon(THREE, '#336b99', texToonGrad);
    const mBot = mkToon(THREE, '#cbd5e1', texToonGrad);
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
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), mTop);
    fin.scale.set(0.35, 1.0, 1.4);
    fin.rotation.x = -0.45;
    fin.position.set(0, 0.34, 0.08);
    const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.24), mTop);
    fluke.position.set(0, 0, 1.18);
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
    const mW = new THREE.MeshBasicMaterial({ color:'#f8fafc', side:THREE.DoubleSide });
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
    const mRed  = mkToon(THREE, '#dc2626', texToonGrad);
    const mYel  = mkToon(THREE, '#eab308', texToonGrad);
    const mGlow = new THREE.MeshBasicMaterial({ color:'#fde047' });
    for (const s of [-1, 1]){
      const pontoon = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 7.6, 12), mYel);
      pontoon.rotation.x = Math.PI * 0.5;
      pontoon.position.set(s * 8.2, 0.3, 0);
      addOutline(THREE, pontoon, 1.04, 1.04, 1.02);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 8.6, 12), mRed);
      pillar.position.set(s * 8.2, 4.5, 0);
      addOutline(THREE, pillar, 1.05, 1.02, 1.05);
      g.add(pontoon, pillar);
    }
    const banTex = makeBannerTex(THREE, '10KM TURNAROUND', 'IRONMAN OPEN WATER · U-TURN BUOY', '#991b1b', '#dc2626', '#fde047');
    const banMat = new THREE.MeshBasicMaterial({ map:banTex });
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(18.6, 2.7, 1.5), [mRed, mRed, mRed, mRed, banMat, banMat]);
    topArch.position.set(0, 9.2, 0);
    addOutline(THREE, topArch, 1.02, 1.04, 1.08);
    g.add(topArch);

    const giantBuoy = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.1, 5.2, 14), mYel);
    giantBuoy.position.set(-11.5, 2.4, -3.5);
    addOutline(THREE, giantBuoy, 1.04, 1.03, 1.04);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), mGlow);
    beacon.position.set(-11.5, 5.3, -3.5);
    g.add(giantBuoy, beacon);
    g.userData.beacon = beacon;
    return g;
  }

  function createBeachShoreline3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mSand  = mkToon(THREE, '#e5c17d', texToonGrad);
    const mWet   = mkToon(THREE, '#bfa065', texToonGrad);
    const mTrunk = mkToon(THREE, '#7c4d25', texToonGrad);
    const mLeaf  = mkToon(THREE, '#2a8c3c', texToonGrad);
    const mBlue  = mkToon(THREE, '#0369a1', texToonGrad);
    const mYel   = mkToon(THREE, '#eab308', texToonGrad);

    const sand = new THREE.Mesh(new THREE.BoxGeometry(160, 2.4, 42), mSand);
    sand.position.set(0, 0.25, -26);
    const wetSlope = new THREE.Mesh(new THREE.BoxGeometry(160, 0.6, 12), mWet);
    wetSlope.rotation.x = 0.08;
    wetSlope.position.set(0, -0.15, -3.5);
    g.add(sand, wetSlope);

    for (const s of [-1, 1]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 7.2, 10), mBlue);
      col.position.set(s * 6.8, 4.4, -10);
      addOutline(THREE, col, 1.05, 1.02, 1.05);
      g.add(col);
    }
    const fTex = makeBannerTex(THREE, 'SWIM FINISH · 20KM', 'FUN-RIDE IRONMAN OPEN WATER', '#075985', '#0284c7', '#fde047');
    const fMat = new THREE.MeshBasicMaterial({ map:fTex });
    const fBan = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.5, 1.3), [mBlue, mBlue, mBlue, mBlue, fMat, fMat]);
    fBan.position.set(0, 8.2, -10);
    g.add(fBan);

    const umbCols = ['#dc2626', '#eab308', '#0284c7', '#db2777', '#16a34a'];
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

    // 1. ULTRA-FAST 60FPS RICH DEEP-BLUE OCEAN GLSL SHADER (Zero Glare, Crisp Rolling Waves!)
    const segs = highQuality ? 64 : 42;
    const oGeo = new THREE.PlaneGeometry(460, 460, segs, segs);
    oGeo.rotateX(-Math.PI / 2);

    oceanUniforms = {
      uTime:      { value: 0 },
      uOffsetX:   { value: 0 },
      uOffsetZ:   { value: 0 },
      uAmpScale:  { value: 1.0 },
      uSunDir:    { value: new THREE.Vector3(0.24, 0.48, -0.84).normalize() },
      uDeepCol:   { value: new THREE.Color('#04244a') },
      uShallowCol:{ value: new THREE.Color('#08527a') },
      uSubsurfCol:{ value: new THREE.Color('#149cb0') },
      uSkyRefCol: { value: new THREE.Color('#3484c0') },
      uSunCol:    { value: new THREE.Color('#fff2c4') },
      uFogCol:    { value: new THREE.Color('#5ca6d8') },
      uFogDensity:{ value: 0.0024 }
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
        float w1 = sin(p.x * 0.085 + p.y * 0.135 + t * 1.75) * 0.24;
        float w2 = sin(-p.x * 0.125 + p.y * 0.095 + t * 2.20) * 0.15;
        float w3 = cos(p.x * 0.220 + p.y * 0.195 - t * 2.85) * 0.065;
        float w4 = sin(p.y * 0.360 - t * 3.60) * 0.025;
        return (w1 + w2 + w3 + w4) * uAmpScale;
      }

      void main(){
        vec3 pos = position;
        vec2 wp = vec2(pos.x + uOffsetX, pos.z + uOffsetZ);
        float h = waveH(wp, uTime);
        float eps = 0.70;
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

    // Pure analytical trig wavelets — ZERO per-pixel loops -> locked 60fps on every GPU & rich deep ocean tones!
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

      void main(){
        vec2 wp = vec2(vWorldPos.x + uOffsetX, vWorldPos.z + uOffsetZ);
        // Ultra-fast 3-band directional capillary ripple perturbation (crisp wave texture, 60fps!)
        float r1 = sin(wp.x * 0.65 + wp.y * 0.92 + uTime * 2.4);
        float r2 = cos(wp.x * 1.15 - wp.y * 0.78 - uTime * 3.1);
        float r3 = sin(wp.x * 1.85 + wp.y * 1.65 + uTime * 3.8);
        vec3 N = normalize(vNormalW + vec3((r1 * 0.10 + r3 * 0.05), 0.0, (r2 * 0.10 - r3 * 0.05)));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // 1. Directional wave slope shading (makes every ocean swell clearly 3D and sculpted!)
        float diff = 0.55 + 0.45 * clamp(dot(N, L), 0.0, 1.0);
        float crestFactor = smoothstep(-0.22, 0.34, vCrest);
        vec3 waterCol = mix(uDeepCol, uShallowCol, 0.25 + crestFactor * 0.75) * diff;

        // 2. Subtle emerald-turquoise subsurface glow ONLY on sunlit wave crests
        float sss = pow(clamp(dot(V, -L + N * 0.50), 0.0, 1.0), 3.0) * crestFactor;
        waterCol += uSubsurfCol * sss * 0.30;

        // 3. Controlled Fresnel marine sky reflection (capped at 0.38 so water NEVER turns white!)
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 3.6);
        vec3 col = mix(waterCol, uSkyRefCol, clamp(fresnel * 0.38, 0.0, 0.40));

        // 4. Crisp sparkling sun glitter points (NO blinding white sheet!)
        vec3 H = normalize(L + V);
        float specSharp = pow(max(dot(N, H), 0.0), 180.0);
        float specSoft  = pow(max(dot(N, H), 0.0), 28.0);
        col += uSunCol * (specSharp * 0.85 + specSoft * 0.08);

        // 5. Delicate whitecap sea foam ONLY along the steepest wave peaks
        float foamPat = 0.5 + 0.28 * r1 + 0.22 * r2;
        float whitecap = smoothstep(0.66, 0.90, crestFactor * 0.78 + foamPat * 0.38);
        col = mix(col, vec3(0.86, 0.95, 0.99), whitecap * 0.34);

        // 6. Clean marine horizon atmospheric perspective (zero washed-out glare!)
        float fogF = 1.0 - exp(-pow(vDist * uFogDensity, 1.65));
        col = mix(col, uFogCol, clamp(fogF, 0.0, 0.92));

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

    // 2. SUBTLE VOLUMETRIC 3D SUN GOD-RAYS (Soft Cinematic Shafts — Never Glaring!)
    godRayGroup = new THREE.Group();
    godRayMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#ffefc4') },
        uOpacity: { value: highQuality ? 0.055 : 0.035 },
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
          float edgeX = sin(vUv.x * 3.14159);
          float fadeY = smoothstep(0.0, 0.40, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float shimmer = 0.85 + 0.15 * sin(uTime * 1.1 + vUv.x * 5.0);
          gl_FragColor = vec4(uColor, pow(edgeX, 1.8) * fadeY * uOpacity * shimmer);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const rayGeo = new THREE.PlaneGeometry(16, 95);
    const rayCount = highQuality ? 6 : 3;
    for (let i = 0; i < rayCount; i++){
      const m = new THREE.Mesh(rayGeo, godRayMat);
      m.position.set(-45 + i * (90 / Math.max(1, rayCount - 1)), 42, -135 - (i % 2) * 28);
      m.rotation.z = -0.26 + (i % 3) * 0.03;
      m.userData.noShadow = true;
      godRayGroup.add(m);
    }
    oceanGroup.add(godRayGroup);

    // 3. SOFT HIGH-ALTITUDE SCULPTED 3D CLOUDS (Well above horizon — never blocks the blue sky!)
    oceanCloudGroup = new THREE.Group();
    const mCloudTop = new THREE.MeshBasicMaterial({ color:'#eaf4fc', transparent:true, opacity:0.68, depthWrite:false });
    const mCloudBot = new THREE.MeshBasicMaterial({ color:'#9bc0de', transparent:true, opacity:0.54, depthWrite:false });
    for (let i = 0; i < 8; i++){
      const cg = new THREE.Group();
      const ang = (i / 8) * Math.PI * 2 + 0.2;
      const rad = 215 + (i % 2) * 45;
      cg.position.set(Math.cos(ang) * rad, 56 + (i % 3) * 14, Math.sin(ang) * rad);
      for (let p = 0; p < 4; p++){
        const pr = 6.5 + (p === 1 ? 3.5 : (p % 2) * 1.8);
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(pr, 1), p === 0 ? mCloudBot : mCloudTop);
        puff.position.set((p - 1.5) * 6.8, (p === 1 ? 2.4 : 0), (p % 2 ? 1.8 : -1.8));
        puff.scale.set(1.4, 0.46, 1.0);
        cg.add(puff);
      }
      cg.lookAt(0, cg.position.y, 0);
      cg.userData = { ang, rad, spd: 0.0018 + (i % 3) * 0.0008 };
      oceanCloudGroup.add(cg);
    }
    oceanGroup.add(oceanCloudGroup);

    // 4. SLEEK INFLATABLE CYLINDRICAL TRIATHLON RACE BUOYS (InstancedMesh — clean & proportionate!)
    const BUOY_COUNT = 44;
    const bGeo = new THREE.CylinderGeometry(0.36, 0.44, 1.48, 12);
    bGeo.translate(0, 0.62, 0);
    const bMat = mkToon(THREE, '#ea580c', texToonGrad);
    buoyInst = new THREE.InstancedMesh(bGeo, bMat, BUOY_COUNT);
    buoyInst.frustumCulled = false;

    const stGeo = new THREE.CylinderGeometry(0.39, 0.41, 0.28, 12);
    stGeo.translate(0, 0.92, 0);
    const stMat = new THREE.MeshBasicMaterial({ color:'#f8fafc' });
    buoyStripeInst = new THREE.InstancedMesh(stGeo, stMat, BUOY_COUNT);
    buoyStripeInst.frustumCulled = false;

    const topGeo = new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    topGeo.translate(0, 1.36, 0);
    const topMat = mkToon(THREE, '#facc15', texToonGrad);
    buoyTopInst = new THREE.InstancedMesh(topGeo, topMat, BUOY_COUNT);
    buoyTopInst.frustumCulled = false;

    oceanGroup.add(buoyInst, buoyStripeInst, buoyTopInst);

    // 5. 10KM GIANT TURNAROUND ARCH BUOY & BEACH START/FINISH SHORELINE
    turnaroundGroup = createTurnaroundArch3D(THREE, texToonGrad);
    turnaroundGroup.visible = false;
    oceanGroup.add(turnaroundGroup);

    beachGroup = createBeachShoreline3D(THREE, texToonGrad);
    beachGroup.visible = false;
    oceanGroup.add(beachGroup);

    // 6. LIVING OCEAN PROPS (Deterministic Slot Placement — Zero Popping!)
    kayakPool = Array.from({ length: 4 }, () => { const m = createLifeguardKayak3D(THREE, texToonGrad); m.visible = false; oceanGroup.add(m); return m; });
    const sailCols = ['#f1f5f9', '#fde047', '#38bdf8', '#fb7185'];
    yachtPool = Array.from({ length: 6 }, (_, i) => { const m = createSailboat3D(THREE, texToonGrad, sailCols[i % sailCols.length]); m.visible = false; oceanGroup.add(m); return m; });
    dolphinPool = Array.from({ length: 4 }, (_, i) => { const m = createDolphin3D(THREE, texToonGrad); m.visible = false; m.userData.phase = i * 1.7; oceanGroup.add(m); return m; });
    gullPool = Array.from({ length: 6 }, (_, i) => { const m = createSeagull3D(THREE); m.userData.phase = i * 0.9; oceanGroup.add(m); return m; });

    scene.add(oceanGroup);
    return oceanGroup;
  }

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

    // 1. Rich, Eye-Comfortable Ocean Palette & Marine Sky (Zero Glare!)
    const isSunset = phase === 'sunset';
    const isNight  = phase === 'night';
    if (isNight){
      updateSkyPalette('#050e24', '#0e2248', '#193868', '#0a1c3a', false, 'coast', 'night_highway');
      scene.fog.color.set('#122a52'); scene.fog.density = 0.0009;
      sunLight.color.set('#9ec5ff'); sunLight.intensity = 0.56;
      hemiLight.intensity = 0.46;
      oceanUniforms.uDeepCol.value.set('#020e22');
      oceanUniforms.uShallowCol.value.set('#062848');
      oceanUniforms.uSubsurfCol.value.set('#0c6482');
      oceanUniforms.uSkyRefCol.value.set('#224472');
      oceanUniforms.uSunCol.value.set('#bfd8ff');
      oceanUniforms.uFogCol.value.set('#122a52');
      godRayMat.uniforms.uOpacity.value = 0.02;
      godRayMat.uniforms.uColor.value.set('#93c5fd');
    } else if (isSunset){
      updateSkyPalette('#1e2462', '#b85050', '#e09a64', '#8f4438', true, 'coast', 'ocean_open');
      scene.fog.color.set('#c48462'); scene.fog.density = 0.00065;
      sunLight.color.set('#ffcb80'); sunLight.intensity = 0.90;
      hemiLight.intensity = 0.60;
      oceanUniforms.uDeepCol.value.set('#082448');
      oceanUniforms.uShallowCol.value.set('#0c5070');
      oceanUniforms.uSubsurfCol.value.set('#189894');
      oceanUniforms.uSkyRefCol.value.set('#c8825a');
      oceanUniforms.uSunCol.value.set('#ffd488');
      oceanUniforms.uFogCol.value.set('#c48462');
      godRayMat.uniforms.uOpacity.value = highQuality ? 0.085 : 0.05;
      godRayMat.uniforms.uColor.value.set('#ffca78');
    } else {
      updateSkyPalette('#0a4e98', '#227cc0', '#6bb8e2', '#126498', true, 'coast', 'ocean_open');
      scene.fog.color.set('#5ca6d8'); scene.fog.density = 0.00055;
      sunLight.color.set('#fff4d8'); sunLight.intensity = 0.96;
      hemiLight.intensity = 0.68;
      oceanUniforms.uDeepCol.value.set('#04244a');
      oceanUniforms.uShallowCol.value.set('#08527a');
      oceanUniforms.uSubsurfCol.value.set('#149cb0');
      oceanUniforms.uSkyRefCol.value.set('#3484c0');
      oceanUniforms.uSunCol.value.set('#fff2c4');
      oceanUniforms.uFogCol.value.set('#5ca6d8');
      godRayMat.uniforms.uOpacity.value = highQuality ? 0.055 : 0.032;
      godRayMat.uniforms.uColor.value.set('#ffefc4');
    }

    const swellAmp = 0.92 + Math.min(0.55, Math.max(0, (grade || 0) * 0.12));
    oceanUniforms.uTime.value = nowS;
    oceanUniforms.uOffsetX.value = 0;
    oceanUniforms.uOffsetZ.value = -me.d;
    oceanUniforms.uAmpScale.value = swellAmp;
    godRayMat.uniforms.uTime.value = nowS;

    // 2. Place Sleek Inflatable Triathlon Race Buoys along ±8.4m swim lane corridor!
    if (!_instDummy) _instDummy = new THREE.Object3D();
    const buoySpacing = 30;
    const baseStep = Math.floor((me.d - 22) / buoySpacing);
    const BUOY_COUNT = buoyInst.count;
    const halfPairs = BUOY_COUNT / 2;
    for (let i = 0; i < halfPairs; i++){
      const dBuoy = (baseStep + i) * buoySpacing;
      const valid = dBuoy >= 18 && dBuoy <= (course.len - 18) && Math.abs(dBuoy - 10000) > 18;
      const sp = sampleSpinePosition(Math.max(me.d - 22, Math.min(me.d + 440, dBuoy)));
      const cosY = Math.cos(sp.yaw), sinY = Math.sin(sp.yaw);
      for (let sideIdx = 0; sideIdx < 2; sideIdx++){
        const idx = i * 2 + sideIdx;
        if (!valid || dBuoy < me.d - 20 || dBuoy > me.d + 430){
          _instDummy.scale.set(0, 0, 0);
        } else {
          const lat = sideIdx === 0 ? -8.4 : 8.4;
          const bx = sp.x + cosY * lat;
          const bz = sp.z - sinY * lat;
          const by = waveHeightAt(bx, bz - me.d, nowS, swellAmp) - 0.08;
          _instDummy.position.set(bx, by, bz);
          _instDummy.rotation.set(
            Math.sin(nowS * 2.0 + dBuoy * 0.05) * 0.14,
            -sp.yaw,
            Math.cos(nowS * 1.8 + dBuoy * 0.07) * 0.12
          );
          _instDummy.scale.set(1, 1, 1);
        }
        _instDummy.updateMatrix();
        buoyInst.setMatrixAt(idx, _instDummy.matrix);
        buoyStripeInst.setMatrixAt(idx, _instDummy.matrix);
        buoyTopInst.setMatrixAt(idx, _instDummy.matrix);
      }
    }
    buoyInst.instanceMatrix.needsUpdate = true;
    buoyStripeInst.instanceMatrix.needsUpdate = true;
    buoyTopInst.instanceMatrix.needsUpdate = true;

    // 3. 10.0km GIANT TURNAROUND U-TURN ARCH BUOY
    const turnD = course.turnDist || 10000;
    if (turnD >= me.d - 30 && turnD <= me.d + 440){
      const sp = sampleSpinePosition(turnD);
      turnaroundGroup.visible = true;
      const ty = waveHeightAt(sp.x, sp.z - me.d, nowS, swellAmp) * 0.7;
      turnaroundGroup.position.set(sp.x, ty, sp.z);
      turnaroundGroup.rotation.set(Math.sin(nowS * 1.4) * 0.03, -sp.yaw, Math.cos(nowS * 1.2) * 0.03);
      if (turnaroundGroup.userData.beacon){
        turnaroundGroup.userData.beacon.material.color.set(Math.sin(nowS * 8.0) > 0 ? '#fde047' : '#ef4444');
      }
    } else {
      turnaroundGroup.visible = false;
    }

    // 4. GOLDEN TROPICAL BEACH SHORELINE (Start & Finish!)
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

    // 5. Deterministic Non-Popping Placement for Kayaks, Sailboats & Leaping Dolphins!
    const placePoolStable = (pool, stepM, latFn, phaseOff, animFn) => {
      for (const m of pool) m.visible = false;
      const first = Math.floor((me.d - 16) / stepM);
      for (let s = first; s <= first + pool.length + 1; s++){
        const dd = s * stepM + phaseOff;
        if (dd < 40 || dd > course.len - 80 || dd < me.d - 18 || dd > me.d + 410) continue;
        const slot = ((s % pool.length) + pool.length) % pool.length;
        const m = pool[slot];
        if (m.visible) continue;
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
    };

    placePoolStable(kayakPool, 145, s => (s % 2 === 0 ? -12.5 : 12.5), 40, (m, s, wy, t) => {
      m.rotation.z = Math.sin(t * 2.2 + s) * 0.10;
      if (m.userData.paddle) m.userData.paddle.rotation.z = Math.sin(t * 3.6 + s) * 0.38;
    });
    placePoolStable(yachtPool, 165, s => (s % 2 === 0 ? -44 - (Math.abs(s) % 3) * 14 : 44 + (Math.abs(s) % 3) * 14), 75, (m, s, wy, t) => {
      m.position.y = wy * 0.5;
      m.rotation.y += (s % 2 === 0 ? 0.55 : -0.55);
      m.rotation.z = Math.sin(t * 1.1 + s) * 0.08;
    });
    placePoolStable(dolphinPool, 155, s => (s % 2 === 0 ? -15.5 : 15.5), 95, (m, s, wy, t) => {
      const cyc = ((t * 0.50 + Math.abs(s) * 0.37) % 1.0);
      if (cyc < 0.62){
        const u = cyc / 0.62;
        m.position.y = wy - 0.65 + Math.sin(u * Math.PI) * 3.10;
        m.rotation.x = Math.cos(u * Math.PI) * 0.88;
      } else {
        m.visible = false;
      }
    });

    for (let i = 0; i < gullPool.length; i++){
      const gM = gullPool[i];
      const ang = nowS * (0.20 + (i % 3) * 0.06) + i * 1.05;
      const rad = 28 + (i % 3) * 14;
      gM.position.set(Math.cos(ang) * rad, 14 + (i % 3) * 4.5 + Math.sin(nowS * 2 + i) * 0.8, -38 + Math.sin(ang) * rad * 0.8);
      gM.rotation.y = -ang;
      const flap = Math.sin(nowS * 7.0 + i * 1.4) * 0.42;
      if (gM.userData.wL) gM.userData.wL.rotation.z =  flap;
      if (gM.userData.wR) gM.userData.wR.rotation.z = -flap;
    }

    if (oceanCloudGroup){
      oceanCloudGroup.position.set(0, 0, 0);
      for (const cg of oceanCloudGroup.children){
        cg.userData.ang += cg.userData.spd * dt;
        cg.position.x = Math.cos(cg.userData.ang) * cg.userData.rad;
        cg.position.z = Math.sin(cg.userData.ang) * cg.userData.rad;
        cg.lookAt(0, cg.position.y, 0);
      }
    }

    // 6. Position & Animate All 3D Olympic Freestyle Swimmers on Live Waves!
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
        animateSwimmer3D(mObj, r, dt, curCurve, nowS, isDuelTarget, feverActive, THREE);
      }
    });

    // 7. Broadcast Water-Skimming Camera (Clear Freestyle Form + Level Horizon!)
    const sprintBoost = Math.min(7.5, Math.max(0, ((me.rpm || 0) - 74) * 0.20) + (S.arcade && S.arcade.feverT > 0 ? 3.2 : 0));
    const baseFov = camModeIdx === 0 ? 56 : (camModeIdx === 1 ? 56 : 64);
    camera.fov += (baseFov + sprintBoost - camera.fov) * Math.min(1, dt * 3.8);
    camera.updateProjectionMatrix();

    const pSp = sampleSpinePosition(me.d);
    const lookSp = sampleSpinePosition(me.d + 28);
    const meWaveY = waveHeightAt(pSp.x, pSp.z - me.d, nowS, swellAmp) * 0.30;

    if (camModeIdx === 0){
      // 3인칭: Elevated crisp chase showing full high-elbow freestyle strokes, body roll & churning wake!
      camera.position.set(pSp.x, 2.02 + meWaveY, pSp.z + 3.95);
      camera.lookAt(lookSp.x, -0.55, lookSp.z);
    } else if (camModeIdx === 1){
      // 근접: Cinematic 3/4 side-rear broadcast drone view showcasing the high-elbow crawl & side breathing!
      camera.position.set(pSp.x + 1.55, 1.28 + meWaveY, pSp.z + 2.35);
      camera.lookAt(pSp.x - 0.15, 0.08, pSp.z - 2.6);
    } else {
      // 1인칭: Swim Goggle POV skimming across the deep cobalt ocean swells!
      camera.position.set(pSp.x, 0.58 + meWaveY * 1.2, pSp.z - 0.65);
      camera.lookAt(lookSp.x, 0.42, lookSp.z);
    }
    camera.up.set(0, 1, 0);

    sunLight.position.set(22, 42, -52);
    sunLight.target.position.set(0, 0, -24);
    sunLight.target.updateMatrixWorld();

    if (skyDome) skyDome.position.copy(camera.position);
    if (horizonRing) horizonRing.visible = false;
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
