/* =========================================================================
   FUN-RIDE 3D (펀라) — Grand Derby 30km Horse Racing & Steeplechase (horse_derby.js v22)
   - 8 Playable Mounts: 6 Classic Thoroughbreds + Mini Pony + Star Unicorn!
   - One-Piece Skinned Horse Body (FUNRIDE_ACTOR.fuse) + Animated Crouched Jockey!
   - Authentic 4-Beat Gallop Kinematics + Parabolic Steeplechase Obstacle Jumping!
   - 4 Steeplechase Obstacles (Hedge, Timber Log, Flower Stone Wall, Water Jump)
     + Animated Metal Starting Gate + Royal Grandstands + Country Stone Cottages!
   ========================================================================= */
(function(){
  const HORSE_ROSTER = [
    {
      id:'royal_bay', name:'로열 베이', icon:'🐎', tactic:'선행', style:'steady',
      sub:'적갈색 서러브레드 · 밸런스 · 크림슨 실크',
      coat:'#8b451c', mane:'#1a110b', belly:'#b06834', socks:'#f4efe6', hoof:'#1e1a18',
      silk:'#dc2626', silk2:'#fde047', helmet:'#dc2626', saddle:'#3b2314',
      scale:1.0, jumpBonus:1.0, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'snow_prince', name:'스노우 프린스', icon:'🤍', tactic:'선입', style:'steady',
      sub:'순백의 백마 · 안정적 도약 · 로열 블루 실크',
      coat:'#f2f0ec', mane:'#d8d4cc', belly:'#ffffff', socks:'#e8e4dc', hoof:'#33302e',
      silk:'#2563eb', silk2:'#ffffff', helmet:'#2563eb', saddle:'#1e293b',
      scale:1.02, jumpBonus:1.04, dirtBonus:1.0, pattern:'fur'
    },
    {
      id:'black_thunder', name:'블랙 썬더', icon:'🖤', tactic:'추입', style:'sprinter',
      sub:'칠흑빛 흑마 · 라스트 폭풍 추입 · 골드 실크',
      coat:'#1c1d24', mane:'#0a0a0e', belly:'#2c2e38', socks:'#f8fafc', hoof:'#0f0f12',
      silk:'#facc15', silk2:'#111827', helmet:'#111827', saddle:'#451a03',
      scale:1.04, jumpBonus:1.02, dirtBonus:1.01, pattern:'fur'
    },
    {
      id:'red_hare', name:'크림슨 적토마', icon:'🔥', tactic:'도주', style:'climber',
      sub:'불꽃 적토마 · 더트 업힐 강자 · 에메랄드 실크',
      coat:'#a82a1a', mane:'#3a0e08', belly:'#cf4e32', socks:'#f5e6d8', hoof:'#1b1412',
      silk:'#10b981', silk2:'#fde047', helmet:'#059669', saddle:'#3f1d0e',
      scale:1.05, jumpBonus:1.03, dirtBonus:1.05, pattern:'fur'
    },
    {
      id:'golden_derby', name:'골든 더비', icon:'✨', tactic:'선행', style:'attacker',
      sub:'황금 팔로미노 · 평지 스프린터 · 퍼플 실크',
      coat:'#d99b38', mane:'#fff7dc', belly:'#f0c46c', socks:'#fffaf0', hoof:'#2e241b',
      silk:'#7c3aed', silk2:'#fde047', helmet:'#7c3aed', saddle:'#4c2a12',
      scale:1.01, jumpBonus:1.01, dirtBonus:1.01, pattern:'fur'
    },
    {
      id:'appaloosa', name:'스팟 아팔루사', icon:'🤠', tactic:'선입', style:'climber',
      sub:'얼룩 점박이 명마 · 장애물 특화 · 오렌지 실크',
      coat:'#e8dfd2', mane:'#3d281a', belly:'#ffffff', socks:'#6b4428', hoof:'#26201c',
      silk:'#f97316', silk2:'#ffffff', helmet:'#ea580c', saddle:'#5c3317',
      scale:0.99, jumpBonus:1.07, dirtBonus:1.03, pattern:'cheetah'
    },
    {
      id:'mini_pony', name:'미니 포니', icon:'🐴', tactic:'도주', style:'attacker',
      sub:'귀여운 꼬마 조랑말 · 초고속 뜀박질 · 핑크 실크',
      coat:'#b87442', mane:'#fff1d6', belly:'#e8b88c', socks:'#ffffff', hoof:'#2e2018',
      silk:'#ec4899', silk2:'#38bdf8', helmet:'#ec4899', saddle:'#7c2d12',
      scale:0.74, isPony:true, jumpBonus:1.06, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'unicorn', name:'스타 유니콘', icon:'🦄', tactic:'추입', style:'sprinter',
      sub:'황금 뿔 · 무지개 갈기 & 스파크 · 로열 스타 실크',
      coat:'#faf8ff', mane:'#f472b6', belly:'#fff5fc', socks:'#e0f2fe', hoof:'#f59e0b',
      silk:'#38bdf8', silk2:'#f472b6', helmet:'#facc15', saddle:'#6d28d9',
      scale:1.03, isUnicorn:true, jumpBonus:1.08, dirtBonus:1.02, pattern:'fur'
    }
  ];

  const HORSE_MAP = {};
  HORSE_ROSTER.forEach(h => { HORSE_MAP[h.id] = h; });

  function getHorseById(id){
    return HORSE_MAP[id] || HORSE_ROSTER[0];
  }

  function mkMat(THREE, color, extra){
    const ex = extra || {};
    const opts = {
      color,
      roughness: ex.roughness !== undefined ? ex.roughness : 0.62,
      metalness: ex.metalness !== undefined ? ex.metalness : 0.04
    };
    if (ex.map) opts.map = ex.map;
    if (ex.emissive) opts.emissive = ex.emissive;
    if (ex.emissiveIntensity !== undefined) opts.emissiveIntensity = ex.emissiveIntensity;
    if (ex.side !== undefined) opts.side = ex.side;
    const m = new THREE.MeshStandardMaterial(opts);
    if (ex.soft !== undefined) m.userData.soft = ex.soft;
    if (ex.pat) m.userData.pat = true;
    return m;
  }

  function makeTube(THREE, ptsArr, rad, segs, radSegs, mat){
    const pts = ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, segs || 10, rad, radSegs || 8, false), mat);
  }

  const _silkCache = {};
  function getJockeySilkTex(THREE, c1, c2){
    const key = `${c1}|${c2}`;
    if (_silkCache[key]) return _silkCache[key];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = c1; g.fillRect(0, 0, 256, 256);
    // Bold racing jockey diagonal sash + chest star/diamonds!
    g.fillStyle = c2;
    g.beginPath(); g.moveTo(0, 32); g.lineTo(256, 152); g.lineTo(256, 204); g.lineTo(0, 84); g.closePath(); g.fill();
    g.fillRect(0, 0, 256, 24);
    g.fillRect(0, 224, 256, 32);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    _silkCache[key] = t;
    return t;
  }

  /* =========================================================================
     1. BUILD SCULPTED RACEHORSE + CROUCHED RACING JOCKEY (v21 ACTOR ENGINE!)
     ========================================================================= */
  function buildHorseRig(spec, skinHex, THREE, texShadow){
    const root = new THREE.Group();
    const scaleGroup = new THREE.Group();
    const sc = spec.scale || 1.0;
    scaleGroup.scale.setScalar(sc);
    root.add(scaleGroup);

    // Soft ground contact shadow
    if (texShadow){
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 2.7),
        new THREE.MeshBasicMaterial({ map:texShadow, transparent:true, opacity:0.55, depthWrite:false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.03, 0);
      sh.userData.noShadow = true;
      scaleGroup.add(sh);
    }

    const mCoat   = mkMat(THREE, spec.coat,   { roughness:0.64, pat:true });
    const mBelly  = mkMat(THREE, spec.belly,  { roughness:0.68, pat:true });
    const mMane   = mkMat(THREE, spec.mane,   { roughness:0.78 });
    const mSock   = mkMat(THREE, spec.socks,  { roughness:0.66 });
    const mHoof   = mkMat(THREE, spec.hoof,   { roughness:0.32, metalness:0.15, soft:false });
    const mSaddle = mkMat(THREE, spec.saddle, { roughness:0.46, soft:false });
    const mBridle = mkMat(THREE, '#1c1917',   { roughness:0.42, soft:false });
    const mMetal  = mkMat(THREE, '#e2e8f0',   { roughness:0.22, metalness:0.82, soft:false });
    const mHorn   = mkMat(THREE, '#fde047',   { roughness:0.18, metalness:0.72, emissive:'#f59e0b', emissiveIntensity:0.35, soft:false });
    const mBlanket = mkMat(THREE, spec.silk,  { roughness:0.55, soft:false });

    // 1A. Main Horse Body Assembly (baseY = 1.28m above ground at shoulder/hip level)
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 1.26, 0);
    scaleGroup.add(bodyGroup);

    // Muscular Chest (front) + Barrel + Powerful Hindquarters (rear)
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), mCoat);
    chest.scale.set(0.84, 1.04, 1.25);
    chest.position.set(0, 0.04, -0.52);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.96, 14), mCoat);
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(0.86, 1.0, 0.98);
    barrel.position.set(0, 0.02, 0.0);

    const croup = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), mCoat);
    croup.scale.set(0.88, 1.02, 1.18);
    croup.position.set(0, 0.06, 0.56);

    const under = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mBelly);
    under.scale.set(0.80, 0.62, 2.25);
    under.position.set(0, -0.14, 0.02);

    bodyGroup.add(chest, barrel, croup, under);

    // Racing Saddle Cloth + Leather Saddle + Stirrups (Rigid!)
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.16, 0.66), mBlanket);
    cloth.position.set(0, 0.30, -0.02);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.52), mSaddle);
    saddle.position.set(0, 0.38, -0.02);
    bodyGroup.add(cloth, saddle);

    // 1B. Arched Muscular Horse Neck + Sculpted Head + Ears + Flowing Mane + Optional Unicorn Horn!
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.18, -0.74);
    bodyGroup.add(neckPivot);

    const neck = makeTube(THREE, [[0, -0.08, 0.08], [0, 0.30, -0.16], [0, 0.66, -0.34]], 0.185, 10, 10, mCoat);
    neckPivot.add(neck);

    // Sculpted Mane Crest along back of neck (Rainbow hues for Star Unicorn!)
    const rainbowCols = ['#f43f5e', '#f59e0b', '#facc15', '#34d399', '#38bdf8', '#a855f7'];
    for (let i = 0; i < 6; i++){
      const mc = spec.isUnicorn ? mkMat(THREE, rainbowCols[i], { roughness:0.55, emissive:rainbowCols[i], emissiveIntensity:0.18 }) : mMane;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mc);
      tuft.scale.set(0.45, 1.35, 1.25);
      tuft.position.set(0, 0.08 + i * 0.115, 0.10 - i * 0.072);
      neckPivot.add(tuft);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.68, -0.36);
    neckPivot.add(headPivot);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mCoat);
    cranium.scale.set(0.84, 0.92, 1.18);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.132, 0.44, 10), mCoat);
    muzzle.rotation.x = Math.PI * 0.36;
    muzzle.position.set(0, -0.14, -0.24);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), mBelly);
    nose.scale.set(0.95, 0.85, 1.05);
    nose.position.set(0, -0.24, -0.43);

    // Bridle & Bit Ring
    const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.015, 6, 14), mBridle);
    noseband.position.set(0, -0.18, -0.32);
    noseband.rotation.x = 0.45;
    const cheekStrap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.32), mBridle);
    cheekStrap.position.set(0, -0.06, -0.16);
    headPivot.add(cranium, muzzle, nose, noseband, cheekStrap);

    // Alert Pointed Horse Ears
    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.19, 6), mCoat);
      ear.position.set(s * 0.095, 0.17, 0.02);
      ear.rotation.z = -s * 0.18;
      ear.rotation.x = 0.14;
      headPivot.add(ear);
    }

    // Glossy Expressive Eyes (v21 FUNRIDE_ACTOR.addEyes!)
    if (window.FUNRIDE_ACTOR && window.FUNRIDE_ACTOR.addEyes){
      window.FUNRIDE_ACTOR.addEyes(headPivot, 0.115, 0.02, -0.12, 0.036, spec.isUnicorn ? '#38bdf8' : '#2a180e');
    }

    // Golden Spiral Horn for Star Unicorn!
    if (spec.isUnicorn){
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.46, 10), mHorn);
      horn.position.set(0, 0.24, -0.18);
      horn.rotation.x = -0.58;
      headPivot.add(horn);
    }

    // 1C. Flowing Horse Tail Pivot
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.12, 0.86);
    bodyGroup.add(tailPivot);
    const tailMat = spec.isUnicorn ? mkMat(THREE, '#c084fc', { roughness:0.55, emissive:'#f472b6', emissiveIntensity:0.22 }) : mMane;
    const tailMesh = makeTube(THREE, [[0, 0, 0], [0, -0.12, 0.28], [0, -0.44, 0.50], [0, -0.78, 0.58]], 0.095, 10, 8, tailMat);
    tailPivot.add(tailMesh);

    // 1D. 4 Articulated 2-Segment Galloping Legs (Upper + Knee/Hock + Lower Cannon + Hoof!)
    function makeHorseLeg(side, isFront){
      const hip = new THREE.Group();
      hip.position.set(side * (isFront ? 0.21 : 0.22), -0.06, isFront ? -0.58 : 0.56);
      bodyGroup.add(hip);

      const upperLen = isFront ? 0.56 : 0.60;
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(isFront ? 0.115 : 0.145, 0.075, upperLen, 10), mCoat);
      upper.position.set(0, -upperLen * 0.5, 0);
      hip.add(upper);

      const knee = new THREE.Group();
      knee.position.set(0, -upperLen, 0);
      hip.add(knee);

      const lowerLen = 0.58;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.050, lowerLen, 9), mSock);
      lower.position.set(0, -lowerLen * 0.5, 0);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.070, 0.12, 8), mHoof);
      hoof.position.set(0, -lowerLen - 0.04, -0.01);
      knee.add(lower, hoof);

      return { hip, knee, side, isFront };
    }
    const legFL = makeHorseLeg(-1, true);
    const legFR = makeHorseLeg( 1, true);
    const legRL = makeHorseLeg(-1, false);
    const legRR = makeHorseLeg( 1, false);

    // 1E. CROUCHED RACING JOCKEY ON TOP OF SADDLE (Silk Jersey + Racing Helmet + Goggles + Whip Arm!)
    const jockeyPivot = new THREE.Group();
    jockeyPivot.position.set(0, 0.44, -0.04);
    bodyGroup.add(jockeyPivot);

    const mSilk   = mkMat(THREE, '#ffffff', { map:getJockeySilkTex(THREE, spec.silk, spec.silk2), roughness:0.55, soft:false });
    const mPants  = mkMat(THREE, '#f8fafc', { roughness:0.65, soft:false });
    const mBoot   = mkMat(THREE, '#18181b', { roughness:0.35, soft:false });
    const mSkin   = mkMat(THREE, skinHex || '#f5bc92', { roughness:0.52, soft:false });
    const mHelm   = mkMat(THREE, spec.helmet, { roughness:0.25, metalness:0.08, soft:false });
    const mGoggle = mkMat(THREE, '#0284c7', { roughness:0.12, metalness:0.45, soft:false });

    // Crouched jockey pelvis & legs gripping saddle stirrups
    const jPelvis = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mPants);
    jPelvis.scale.set(1.12, 0.85, 1.05);
    jPelvis.position.set(0, 0.18, 0.16);
    jockeyPivot.add(jPelvis);

    for (const s of [-1, 1]){
      const jThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.080, 0.42, 8), mPants);
      jThigh.position.set(s * 0.24, 0.12, 0.0);
      jThigh.rotation.x = 1.15;
      const jBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.40, 8), mBoot);
      jBoot.position.set(s * 0.27, -0.06, -0.02);
      jBoot.rotation.x = -0.35;
      const stirrup = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 10), mMetal);
      stirrup.position.set(s * 0.27, -0.25, -0.04);
      jockeyPivot.add(jThigh, jBoot, stirrup);
    }

    // Forward-crouched aerodynamic jockey torso!
    const jTorso = new THREE.Group();
    jTorso.position.set(0, 0.24, 0.12);
    jTorso.rotation.x = -0.92; // Classic flat-backed horse racing crouch!
    jockeyPivot.add(jTorso);

    const jBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.140, 0.50, 12), mSilk);
    jBody.scale.set(1.08, 1.0, 0.78);
    jBody.position.set(0, 0.25, 0);
    jTorso.add(jBody);

    // Jockey Head + Visored Racing Helmet + Mirror Goggles
    const jHead = new THREE.Group();
    jHead.position.set(0, 0.56, -0.04);
    jHead.rotation.x = 0.78; // Looks straight forward over the horse's ears!
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mSkin);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mHelm);
    helm.position.set(0, 0.03, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.11), mBridle);
    brim.position.set(0, 0.04, -0.15);
    const gog = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.052, 0.06), mGoggle);
    gog.position.set(0, 0.00, -0.10);
    jHead.add(skull, helm, brim, gog);
    jTorso.add(jHead);

    // Left arm holding reins, Right arm holding racing crop (whip) for Fever/Sprint!
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.48, 8), mSilk);
    armL.position.set(-0.20, 0.44, -0.22);
    armL.rotation.x = 0.85;
    jTorso.add(armL);

    const whipArm = new THREE.Group();
    whipArm.position.set(0.20, 0.44, -0.04);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.46, 8), mSilk);
    armR.position.set(0, 0.0, -0.20);
    armR.rotation.x = 0.85;
    const crop = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.56, 6), mBridle);
    crop.position.set(0.04, 0.04, -0.44);
    crop.rotation.x = 0.55;
    whipArm.add(armR, crop);
    jTorso.add(whipArm);

    // Glowing Ground Aura Ring (Overdrive / Fever / Duel Target)
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 28),
      new THREE.MeshBasicMaterial({ color:'#facc15', transparent:true, opacity:0.75, side:THREE.DoubleSide, depthWrite:false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.06, 0);
    auraRing.visible = false;
    auraRing.userData.noShadow = true;
    root.add(auraRing);

    return {
      root, scaleGroup, bodyGroup, neckPivot, headPivot, tailPivot,
      legFL, legFR, legRL, legRR,
      jockeyPivot, jTorso, whipArm, auraRing,
      spec, isHorse: true, pitchSmooth: 0, baseY: 1.26, gallopPhase: Math.random() * 6.28
    };
  }

  function createHorseRider3D(horseId, skinHex, THREE, texToonGrad, texShadow){
    const spec = getHorseById(horseId);
    const key = `horse_${spec.id}_${skinHex || 'ivory'}`;
    if (window.FUNRIDE_ACTOR && window.FUNRIDE_ACTOR.instance){
      const rig = window.FUNRIDE_ACTOR.instance(key, () => {
        const parts = buildHorseRig(spec, skinHex, THREE, texShadow);
        // Sculpt the organic horse coat & legs into ONE seamless skinned body while keeping saddle & jockey crisp!
        window.FUNRIDE_ACTOR.fuse(parts.root, parts, {
          pattern: spec.pattern || 'fur',
          h: spec.isPony ? 0.024 : 0.030,
          k: spec.isPony ? 0.075 : 0.095,
          sigma: 0.048,
          minR: 0.042,
          sss: 0.36
        });
        return window.FUNRIDE_BATCH ? window.FUNRIDE_BATCH.compact(parts.root) : parts.root;
      });
      rig.spec = spec;
      rig.isHorse = true;
      rig.baseY = 1.26;
      rig.pitchSmooth = 0;
      rig.gallopPhase = Math.random() * 6.28;
      return rig;
    }
    return buildHorseRig(spec, skinHex, THREE, texShadow);
  }

  /* =========================================================================
     2. 4-BEAT GALLOP + PARABOLIC STEEPLECHASE OBSTACLE JUMP ANIMATION!
     ========================================================================= */
  function animateHorse3D(mObj, r, dt, grade, curveVal, nowS, isDuelTarget, feverActive){
    const spec = mObj.spec || HORSE_ROSTER[0];
    const spd = r.v || 0;
    const rpm = r.rpm || 0;
    const moving = Math.min(1, spd / 2.8);
    // Pony trots/gallops with faster adorable leg cadence!
    const cadenceMult = spec.isPony ? 1.32 : 1.0;
    mObj.gallopPhase = (mObj.gallopPhase || 0) + (1.8 + spd * 0.68) * cadenceMult * dt * (moving > 0.05 ? 1 : 0);
    const ph = mObj.gallopPhase;

    // Steeplechase Obstacle Jump State (r.jumpT runs 0..1 across jump duration!)
    const inJump = (r.jumpT > 0 && r.jumpT < 1);
    const u = inJump ? r.jumpT : 0;
    const jumpArcY = inJump ? (Math.sin(u * Math.PI) * (r.jumpPeak || 1.95)) : 0;

    // 1. Body Height, Suspension Bounce & Gallop/Jump Pitch
    const gallopBounce = moving * Math.sin(ph * 2) * 0.095;
    mObj.bodyGroup.position.y = (mObj.baseY || 1.26) + (inJump ? jumpArcY : gallopBounce);

    const gallopPitch = moving * Math.cos(ph) * 0.09;
    const jumpPitch = inJump ? Math.cos(u * Math.PI) * 0.44 : 0; // Nose up on takeoff, level over crest, tilt down on landing!
    mObj.bodyGroup.rotation.x = inJump ? jumpPitch : gallopPitch;

    const targetRoll = Math.max(-0.24, Math.min(0.24, -curveVal * 0.65));
    mObj.bodyGroup.rotation.z += (targetRoll - mObj.bodyGroup.rotation.z) * Math.min(1, dt * 8);

    // 2. Neck & Head Pumping with Gallop (stretches forward cleanly during Jump!)
    if (mObj.neckPivot){
      mObj.neckPivot.rotation.x = inJump
        ? (-0.18 + Math.sin(u * Math.PI) * 0.34)
        : (moving * (0.14 + Math.sin(ph - 0.5) * 0.16));
    }
    if (mObj.headPivot){
      mObj.headPivot.rotation.x = inJump ? 0.12 : (-moving * Math.sin(ph - 0.5) * 0.12);
      mObj.headPivot.rotation.y = Math.max(-0.28, Math.min(0.28, -curveVal * 0.55));
    }

    // 3. Flowing Horse Tail Streaming in the Wind!
    if (mObj.tailPivot){
      mObj.tailPivot.rotation.x = 0.25 + moving * 0.48 + Math.sin(ph * 1.5) * 0.14;
      mObj.tailPivot.rotation.y = Math.sin(nowS * 4.5 + (mObj.gallopPhase || 0)) * 0.18;
    }

    // 4. 4-Beat Asymmetric Gallop vs. Tucked Steeplechase Jump Legs!
    const driveLeg = (leg, phaseOff) => {
      if (!leg) return;
      if (inJump){
        if (leg.isFront){
          // Forelegs tuck tightly up under chest on ascent/crest, then extend cleanly forward for landing!
          const tuck = Math.sin(Math.min(1, u * 1.25) * Math.PI);
          const reach = Math.max(0, (u - 0.52) / 0.48);
          leg.hip.rotation.x = -0.78 * tuck - 0.52 * reach;
          leg.knee.rotation.x = 1.65 * tuck * (1 - reach * 0.75);
        } else {
          // Hindlegs push powerfully backward on takeoff, then tuck to clear fence!
          const push = Math.sin(u * Math.PI);
          leg.hip.rotation.x = 0.82 * push;
          leg.knee.rotation.x = -0.75 * push;
        }
      } else {
        const s = Math.sin(ph + phaseOff);
        const c = Math.cos(ph + phaseOff);
        const amp = 0.72 * moving;
        leg.hip.rotation.x = s * amp;
        // Forelegs bend backward at knee (+x), hindlegs bend forward at hock (-x)
        if (leg.isFront){
          leg.knee.rotation.x = Math.max(0, -c) * 1.15 * moving;
        } else {
          leg.knee.rotation.x = -Math.max(0, c) * 0.85 * moving;
        }
      }
    };
    driveLeg(mObj.legRL, 0.0);
    driveLeg(mObj.legRR, 0.55);
    driveLeg(mObj.legFL, 2.35);
    driveLeg(mObj.legFR, 2.95);

    // 5. Crouched Jockey Balance & Fever/Sprint Whip Motion!
    if (mObj.jockeyPivot){
      mObj.jockeyPivot.position.y = 0.44 + (inJump ? 0.14 * Math.sin(u * Math.PI) : Math.abs(Math.sin(ph)) * 0.05 * moving);
      mObj.jTorso.rotation.x = inJump ? -1.16 : (-0.90 - moving * 0.12 + Math.sin(ph) * 0.06 * moving);
    }
    if (mObj.whipArm){
      const urging = feverActive || (rpm >= 92) || (r.jumpBoostT > 0);
      mObj.whipArm.rotation.x = urging ? (Math.sin(nowS * 16) * 0.55) : (Math.sin(ph) * 0.12 * moving);
    }

    // 6. Star Unicorn Rainbow Sparkle Trail & Overdrive/Duel Ground Aura
    const FX = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.FX;
    if (FX && mObj.root.visible && moving > 0.2 && Math.abs(mObj.root.position.z) < 42){
      if (spec.isUnicorn && (feverActive || inJump || Math.random() < 0.28)){
        FX.sparks(mObj.root, (Math.random() - 0.5) * 0.35, 0.9 + jumpArcY, 0.95, inJump ? 4 : 2, ['#f472b6', '#facc15', '#38bdf8', '#a855f7']);
      }
    }
    if (mObj.auraRing){
      const showAura = (!!r.me && (rpm >= 95 || feverActive || r.jumpBoostT > 0)) || isDuelTarget;
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 14) * 0.10;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : (r.jumpBoostT > 0 ? '#4ade80' : '#facc15')));
      }
    }
  }

  /* =========================================================================
     3. STEEPLECHASE OBSTACLES & ROYAL GRAND DERBY WORLD PROPS!
     ========================================================================= */
  function makeSignTex(THREE, line1, line2, bg, fg, trim){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 144;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 144);
    g.fillStyle = trim; g.fillRect(0, 0, 512, 12); g.fillRect(0, 132, 512, 12);
    g.textAlign = 'center';
    g.fillStyle = fg; g.font = '900 46px sans-serif';
    g.fillText(line1, 256, 76);
    g.fillStyle = trim; g.font = '700 24px sans-serif';
    g.fillText(line2, 256, 114);
    return new THREE.CanvasTexture(c);
  }

  // 3A. Animated Steel Horse Racing Starting Gate (Doors Swing Open on GO!)
  function createDerbyStartGate3D(THREE){
    const g = new THREE.Group();
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.35, metalness:0.25 });
    const mGreen = mkMat(THREE, '#15803d', { roughness:0.42 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.28, metalness:0.45 });
    const mDark  = mkMat(THREE, '#1e293b', { roughness:0.40 });

    const doors = [];
    const spanW = 10.6;
    const stalls = 8;
    const stallW = spanW / stalls;

    // Overhead frame & Royal Grand Derby sign
    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.8, 2.2), mWhite);
      post.position.set(s * (spanW * 0.5 + 0.35), 2.4, 0);
      g.add(post);
    }
    const bTex = makeSignTex(THREE, 'GRAND DERBY 30KM', 'ROYAL STEEPLECHASE · STARTING GATE', '#064e3b', '#ffffff', '#facc15');
    const bMat = new THREE.MeshBasicMaterial({ map:bTex });
    const header = new THREE.Mesh(new THREE.BoxGeometry(spanW + 1.4, 1.35, 0.8), [mGreen, mGreen, mGreen, mGreen, bMat, bMat]);
    header.position.set(0, 4.5, 0);
    g.add(header);

    // Individual stall dividers + hinged metal doors that fly open at race start!
    for (let i = 0; i <= stalls; i++){
      const x = -spanW * 0.5 + i * stallW;
      const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 2.2), mWhite);
      div.position.set(x, 1.2, 0);
      g.add(div);
      if (i < stalls){
        const dL = new THREE.Group();
        dL.position.set(x + 0.04, 1.05, -1.05);
        const leafL = new THREE.Mesh(new THREE.BoxGeometry(stallW * 0.46, 1.55, 0.06), i % 2 === 0 ? mGreen : mGold);
        leafL.position.x = stallW * 0.23;
        dL.add(leafL);

        const dR = new THREE.Group();
        dR.position.set(x + stallW - 0.04, 1.05, -1.05);
        const leafR = new THREE.Mesh(new THREE.BoxGeometry(stallW * 0.46, 1.55, 0.06), i % 2 === 0 ? mGreen : mGold);
        leafR.position.x = -stallW * 0.23;
        dR.add(leafR);

        g.add(dL, dR);
        doors.push({ dL, dR });
      }
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(spanW + 1.2, 0.16, 2.4), mDark);
    roof.position.set(0, 3.85, 0);
    g.add(roof);

    g.userData = { doors, exemptOcc: true };
    return g;
  }

  // 3B. 4 Distinct Steeplechase Obstacle Hurdles spanning the track!
  function addObstacleWings(THREE, g){
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.42 });
    const mRed   = mkMat(THREE, '#dc2626', { roughness:0.42 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.35 });
    for (const s of [-1, 1]){
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 1.25), mWhite);
      wing.position.set(s * 5.05, 0.92, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 1.32), s < 0 ? mRed : mWhite);
      topBar.position.set(s * 5.05, 1.78, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), mWhite);
      pole.position.set(s * 5.05, 1.4, -0.35);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.04), s < 0 ? mRed : mGold);
      flag.position.set(s * 4.82, 2.55, -0.35);
      g.add(wing, topBar, pole, flag);
    }
  }

  // Obstacle 1: Classic Lush Brushwood Hedge Jump (생울타리 허들)
  function createObstacleHedge3D(THREE){
    const g = new THREE.Group();
    const mHedge1 = mkMat(THREE, '#256028', { roughness:0.86 });
    const mHedge2 = mkMat(THREE, '#3a8436', { roughness:0.84 });
    const mWhite  = mkMat(THREE, '#ffffff', { roughness:0.45 });
    const mWood   = mkMat(THREE, '#7c4a24', { roughness:0.78 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.88, 0.95), mHedge1);
    base.position.set(0, 0.44, 0);
    g.add(base);
    for (let x = -4.4; x <= 4.41; x += 0.88){
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), mHedge2);
      puff.scale.set(1.15, 0.85, 0.95);
      puff.position.set(x, 0.95 + (Math.abs(x) % 0.3) * 0.25, 0);
      g.add(puff);
    }
    // Crisp white takeoff guardrail bar on front face (aids horse & player depth perception!)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.16, 0.12), mWhite);
    rail.position.set(0, 0.56, 0.52);
    const kick = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 0.14), mWood);
    kick.position.set(0, 0.12, 0.54);
    g.add(rail, kick);
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  // Obstacle 2: Cross-Country Stacked Timber Log Fence (통나무 장애물)
  function createObstacleLog3D(THREE){
    const g = new THREE.Group();
    const mLog  = mkMat(THREE, '#6b4226', { roughness:0.84 });
    const mCut  = mkMat(THREE, '#d6b286', { roughness:0.78 });
    const mWarn = mkMat(THREE, '#facc15', { roughness:0.45 });
    for (const [ly, lz, r] of [[0.28, 0.24, 0.28], [0.28, -0.24, 0.28], [0.76, 0.0, 0.26]]){
      const log = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 9.8, 10), mLog);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, ly, lz);
      g.add(log);
    }
    for (const s of [-1, 1]){
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.24, 8), mCut);
      cap.rotation.y = s * Math.PI / 2;
      cap.position.set(s * 4.92, 0.76, 0);
      g.add(cap);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.10, 0.10), mWarn);
    bar.position.set(0, 1.04, 0.14);
    g.add(bar);
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  // Obstacle 3: Royal Flowerbed Stone Wall Hurdle (화단 석조 허들)
  function createObstacleWall3D(THREE){
    const g = new THREE.Group();
    const mStone = mkMat(THREE, '#cbd5e1', { roughness:0.80 });
    const mBrick = mkMat(THREE, '#94a3b8', { roughness:0.82 });
    const mLeaf  = mkMat(THREE, '#2e7d32', { roughness:0.82 });
    const fCols  = ['#ef4444', '#facc15', '#ec4899', '#38bdf8'];

    const wall = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.96, 0.74), mStone);
    wall.position.set(0, 0.48, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 0.86), mBrick);
    cap.position.set(0, 1.00, 0);
    g.add(wall, cap);

    // Colorful flower boxes lining the front base of the wall
    const box = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 0.36), mLeaf);
    box.position.set(0, 0.20, 0.52);
    g.add(box);
    for (let i = 0; i < 16; i++){
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), mkMat(THREE, fCols[i % fCols.length], { roughness:0.6 }));
      fl.position.set(-4.3 + i * 0.57, 0.36, 0.52);
      g.add(fl);
    }
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  // Obstacle 4: Steeplechase Water Jump (저수지 도약 — 낮은 생울타리 + 3.8m 반짝이는 파란 수조!)
  function createObstacleWater3D(THREE){
    const g = new THREE.Group();
    const mHedge = mkMat(THREE, '#2b6e2e', { roughness:0.84 });
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.40 });
    const mWater = mkMat(THREE, '#0ea5e9', { roughness:0.14, metalness:0.12, emissive:'#0369a1', emissiveIntensity:0.25 });

    // Low takeoff brush fence at front (+Z)
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.68, 0.58), mHedge);
    hedge.position.set(0, 0.34, 1.45);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.14, 0.10), mWhite);
    bar.position.set(0, 0.62, 1.76);
    // Gleaming turquoise water trench behind the fence (-Z)
    const rim = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.10, 3.6), mWhite);
    rim.position.set(0, 0.04, -0.55);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.11, 3.3), mWater);
    pool.position.set(0, 0.06, -0.55);
    g.add(hedge, bar, rim, pool);
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  // 3C. Royal Racecourse Grandstand Pavilion (관중석)
  function createDerbyGrandstand3D(THREE){
    const g = new THREE.Group();
    const mCream = mkMat(THREE, '#f5f0e6', { roughness:0.65 });
    const mGreen = mkMat(THREE, '#14532d', { roughness:0.55 });
    const mRoof  = mkMat(THREE, '#1e3a5f', { roughness:0.50 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.30, metalness:0.45 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.2, 18.0), mCream);
    base.position.set(0, 3.1, 0);
    g.add(base);

    // Tiered spectator seating rows facing track
    const seatCols = ['#dc2626', '#2563eb', '#facc15', '#16a34a', '#ec4899'];
    for (let r = 0; r < 4; r++){
      const tier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 17.2), mkMat(THREE, seatCols[r % seatCols.length], { roughness:0.75 }));
      tier.position.set(3.2 - r * 0.9, 1.4 + r * 1.1, 0);
      g.add(tier);
    }
    // Sweeping Royal Canopy Roof + Pennant Flags
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.45, 19.2), mRoof);
    roof.position.set(0.6, 8.2, 0);
    roof.rotation.z = -0.10;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 19.2), mGreen);
    fascia.position.set(5.1, 7.6, 0);
    g.add(roof, fascia);

    for (const pz of [-7.5, 0, 7.5]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 7.8, 7), mCream);
      col.position.set(4.4, 3.9, pz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), mGold);
      pole.position.set(4.4, 9.6, pz);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 1.2), mkMat(THREE, pz === 0 ? '#dc2626' : '#facc15', { roughness:0.5 }));
      flag.position.set(4.4, 10.6, pz + 0.55);
      g.add(col, pole, flag);
    }
    g.userData = { mirrorOnRight: true };
    return g;
  }

  // 3D. Crisp White Racecourse Track Rail & Furlong Marker
  function createDerbyRail3D(THREE){
    const g = new THREE.Group();
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.48 });
    const mGreen = mkMat(THREE, '#15803d', { roughness:0.55 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 12.0), mWhite);
    rail.position.set(0, 1.05, 0);
    const lowRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 12.0), mWhite);
    lowRail.position.set(0, 0.58, 0);
    g.add(rail, lowRail);
    for (const pz of [-4.0, 0, 4.0]){
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), mWhite);
      post.position.set(0, 0.57, pz);
      g.add(post);
    }
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), mGreen);
    marker.position.set(0, 1.24, 0);
    g.add(marker);
    g.userData = { exemptOcc: true };
    return g;
  }

  // 3E. English Country Stone Stable & Cottage (for Zone 1~2 Cross-Country!)
  function createDerbyCottage3D(THREE){
    const g = new THREE.Group();
    const mStone = mkMat(THREE, '#d6cfc2', { roughness:0.86 });
    const mRoof  = mkMat(THREE, '#7c3a24', { roughness:0.78 });
    const mWood  = mkMat(THREE, '#5c381e', { roughness:0.80 });
    const mWin   = mkMat(THREE, '#fef08a', { roughness:0.25, emissive:'#f59e0b', emissiveIntensity:0.35 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.2, 8.6), mStone);
    body.position.set(0, 2.1, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.2, 4), mRoof);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.88, 1.0, 1.22);
    roof.position.set(0, 5.8, 0);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 1.5), mWood);
    door.position.set(3.12, 1.1, 0);
    g.add(body, roof, door);
    for (const wz of [-2.4, 2.4]){
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 1.2), mWin);
      win.position.set(3.12, 2.4, wz);
      g.add(win);
    }
    g.userData = { mirrorOnRight: true };
    return g;
  }

  function animateDerbyProps(propPools, gateOpenAmt){
    if (propPools.derbyGate){
      const openAng = Math.max(0, Math.min(1, gateOpenAmt || 0)) * (Math.PI * 0.48);
      for (const m of propPools.derbyGate){
        if (!m.visible || !m.userData.doors) continue;
        for (const d of m.userData.doors){
          d.dL.rotation.y = -openAng;
          d.dR.rotation.y =  openAng;
        }
      }
    }
  }

  window.FUNRIDE_DERBY = {
    HORSE_ROSTER,
    HORSE_MAP,
    getHorseById,
    createHorseRider3D,
    animateHorse3D,
    createDerbyStartGate3D,
    createObstacleHedge3D,
    createObstacleLog3D,
    createObstacleWall3D,
    createObstacleWater3D,
    createDerbyGrandstand3D,
    createDerbyRail3D,
    createDerbyCottage3D,
    animateDerbyProps
  };
})();
