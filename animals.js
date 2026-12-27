/* =========================================================================
   FUN-RIDE 3D (펀라) — Animal Run 10-Species 3D Models, Animations & Savanna Wildlife (animals.js)
   - 10 Playable / AI Rival Animals with Terrain Specialties (±4~6% balanced bonus)
   - Falcon: Aerial Flight + RPM-Linked Wing Flapping + Downhill Stoop Glide
   - Quadrupeds (Cheetah, Lion, Tiger, Greyhound, Elk, Blackbuck): 4-Leg Gallop
   - Biped (Ostrich): 2-Leg High-Speed Stride + S-Neck Bob + Wing Plumes
   - Hoppers (Rabbit, Kangaroo): Parabolic Hopping + Ears/Tail Balance
   - Savanna Spectators: Baobab/Acacia w/ Swinging Monkeys, Upright Meerkats,
     Giraffes, Elephants, Rhinos, Zebras & Red Kopje Rocks
   ========================================================================= */
(function(){
  const ANIMAL_ROSTER = [
    {
      id:'cheetah', name:'치타', icon:'🐆', locomotion:'quad',
      color:'#f5b942', accent:'#1f1610', belly:'#fff4d4',
      trait:'평지 스퍼트 +6%', sub:'최고속 평지 가속 · 4족 갤럽',
      style:'sprinter'
    },
    {
      id:'falcon', name:'송골매', icon:'🦅', locomotion:'fly',
      color:'#475569', accent:'#fef3c7', belly:'#f8fafc',
      trait:'내리막 활공 +6%', sub:'공중 비행 · 날개 파닥파닥 & 급강하',
      style:'attacker'
    },
    {
      id:'ostrich', name:'타조', icon:'🦤', locomotion:'biped',
      color:'#1e293b', accent:'#f8fafc', belly:'#fca5a5',
      trait:'평지 지구력 +5%', sub:'장거리 적정 RPM 유지 · 2족 쾌속 질주',
      style:'steady'
    },
    {
      id:'rabbit', name:'토끼', icon:'🐇', locomotion:'hop',
      color:'#f8fafc', accent:'#f9a8d4', belly:'#ffffff',
      trait:'민첩 · 피버 +25%', sub:'빠른 가속 & 피버 충전 · 깡충 도약',
      style:'sprinter'
    },
    {
      id:'elk', name:'엘크', icon:'🦌', locomotion:'quad',
      color:'#9a5b32', accent:'#e7d3b0', belly:'#d6b48a',
      trait:'업힐 클라이밍 +6%', sub:'오르막 저항 감소 최강 · 대형 가지뿔',
      style:'climber'
    },
    {
      id:'blackbuck', name:'블랙벅', icon:'🐐', locomotion:'quad',
      color:'#2b1e16', accent:'#ffffff', belly:'#f8fafc',
      trait:'업힐 탄력 +5%', sub:'완만 오르막 가속 · 나선형 뿔',
      style:'climber'
    },
    {
      id:'lion', name:'사자', icon:'🦁', locomotion:'quad',
      color:'#e2a43b', accent:'#854d0e', belly:'#fde68a',
      trait:'추월·피니시 +6%', sub:'후반 승부 & 1:1 추월 파워 · 갈기',
      style:'attacker'
    },
    {
      id:'tiger', name:'호랑이', icon:'🐯', locomotion:'quad',
      color:'#f97316', accent:'#111827', belly:'#fff7ed',
      trait:'올라운더 +4.5%', sub:'업힐·평지 균형 파워 · 호피 줄무늬',
      style:'attacker'
    },
    {
      id:'kangaroo', name:'캥거루', icon:'🦘', locomotion:'hop',
      color:'#c97a40', accent:'#7c3f1d', belly:'#fde8c8',
      trait:'다운힐 탄력 +5.5%', sub:'구릉·내리막 도약 가속 · 긴 꼬리',
      style:'steady'
    },
    {
      id:'greyhound', name:'그레이하운드', icon:'🐕', locomotion:'quad',
      color:'#94a3b8', accent:'#334155', belly:'#f1f5f9',
      trait:'드래프팅·고속 +6%', sub:'슬림 고속 유지 & 슬립스트림 강화',
      style:'steady'
    }
  ];

  const ANIMAL_MAP = {};
  ANIMAL_ROSTER.forEach(a => { ANIMAL_MAP[a.id] = a; });

  function getAnimalById(id){
    return ANIMAL_MAP[id] || ANIMAL_ROSTER[0];
  }

  // Balanced terrain specialty speed multiplier (±4~6% so every animal is fun & competitive!)
  function getTerrainBonus(animalId, ctx){
    const grade = ctx.grade || 0;
    const draft = !!ctx.draft;
    const rpm = ctx.rpm || 0;
    const isFinal = !!ctx.isFinal;
    const isDuel = !!ctx.isDuel;
    const inSprint = !!ctx.inSprint;
    let spdMult = 1.0;
    let feverMult = 1.0;

    switch (animalId){
      case 'cheetah':
        if (Math.abs(grade) <= 1.6) spdMult = inSprint ? 1.065 : 1.045;
        else if (grade > 3.5) spdMult = 0.985;
        break;
      case 'falcon':
        if (grade <= -1.2) spdMult = 1.065;
        else if (Math.abs(grade) < 1.2) spdMult = 1.02;
        break;
      case 'ostrich':
        if (Math.abs(grade) <= 2.2 && rpm >= 70 && rpm <= 105) spdMult = 1.05;
        break;
      case 'rabbit':
        if (rpm >= 88) spdMult = 1.035;
        feverMult = 1.25;
        break;
      case 'elk':
        if (grade >= 2.0) spdMult = 1.065;
        else if (grade >= 0.8) spdMult = 1.03;
        break;
      case 'blackbuck':
        if (grade >= 1.0 && grade <= 4.5) spdMult = 1.055;
        else if (grade > 4.5) spdMult = 1.035;
        break;
      case 'lion':
        if (isFinal || isDuel || inSprint) spdMult = 1.06;
        else spdMult = 1.015;
        break;
      case 'tiger':
        if (grade >= 1.5 || Math.abs(grade) <= 1.5) spdMult = 1.038;
        break;
      case 'kangaroo':
        if (grade <= -0.8) spdMult = 1.055;
        else if (Math.abs(grade) <= 2.2) spdMult = 1.02;
        break;
      case 'greyhound':
        if (draft) spdMult = 1.06;
        else if (Math.abs(grade) <= 1.5) spdMult = 1.03;
        break;
    }
    return { spdMult, feverMult };
  }

  function mkToon(THREE, color, texToonGrad, extra){
    const opts = Object.assign({ color, gradientMap:texToonGrad || null }, extra || {});
    return new THREE.MeshToonMaterial(opts);
  }

  function addOutline(THREE, mesh, sx, sy, sz){
    const mat = new THREE.MeshBasicMaterial({ color:'#121826', side:THREE.BackSide });
    const sh = new THREE.Mesh(mesh.geometry, mat);
    sh.scale.set(sx || 1.07, sy || 1.05, sz || 1.07);
    sh.userData.noShadow = true;
    mesh.add(sh);
    return sh;
  }

  function makeBox(THREE, w, h, d, mat, outline=true){
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (outline) addOutline(THREE, m, 1.07, 1.06, 1.07);
    return m;
  }

  function makeCyl(THREE, rt, rb, h, seg, mat, outline=true){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    if (outline) addOutline(THREE, m, 1.08, 1.03, 1.08);
    return m;
  }

  function makeSphere(THREE, r, seg, mat, outline=true){
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), mat);
    if (outline) addOutline(THREE, m, 1.07, 1.07, 1.07);
    return m;
  }

  function makeShadowMesh(THREE, rad, texShadow){
    const mat = texShadow
      ? new THREE.MeshBasicMaterial({ map:texShadow, transparent:true, opacity:0.62, depthWrite:false })
      : new THREE.MeshBasicMaterial({ color:'#0f172a', transparent:true, opacity:0.38, depthWrite:false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2.4), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    m.userData.noShadow = true;
    return m;
  }

  function makeAuraRing(THREE){
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.88, 28),
      new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:0.75, side:THREE.DoubleSide, depthWrite:false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    ring.visible = false;
    ring.userData.noShadow = true;
    return ring;
  }

  function addEyes(THREE, parent, xOff, yOff, zOff, r){
    const matW = new THREE.MeshBasicMaterial({ color:'#ffffff' });
    const matB = new THREE.MeshBasicMaterial({ color:'#0f172a' });
    for (const s of [-1, 1]){
      const ew = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), matW);
      ew.position.set(s * xOff, yOff, zOff);
      const eb = new THREE.Mesh(new THREE.SphereGeometry(r * 0.56, 6, 6), matB);
      eb.position.set(s * xOff * 1.04, yOff, zOff - r * 0.65);
      parent.add(ew, eb);
    }
  }

  // Helper: Articulated leg pivot (rotates around hip/shoulder at local y=0, extends downward)
  function makeLimbPivot(THREE, x, y, z, w, len, mat, hoofMat){
    const pv = new THREE.Group();
    pv.position.set(x, y, z);
    const upper = makeCyl(THREE, w * 0.9, w * 0.65, len * 0.56, 8, mat, true);
    upper.position.y = -len * 0.28;
    const lower = makeCyl(THREE, w * 0.62, w * 0.48, len * 0.48, 8, mat, true);
    lower.position.y = -len * 0.76;
    pv.add(upper, lower);
    if (hoofMat){
      const paw = makeBox(THREE, w * 1.4, w * 0.85, w * 1.8, hoofMat, true);
      paw.position.set(0, -len * 0.96, -w * 0.2);
      pv.add(paw);
    }
    return pv;
  }

  /* =========================================================================
     BUILD PLAYABLE / RIVAL 3D ANIMAL (10 SPECIES)
     Faces -Z (forward down the road), same coordinate system as cyclists!
     ========================================================================= */
  function createAnimalMesh3D(animalId, THREE, texToonGrad, texShadow){
    const spec = getAnimalById(animalId);
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const shadow = makeShadowMesh(THREE, spec.locomotion === 'fly' ? 0.72 : 0.86, texShadow);
    const auraRing = makeAuraRing(THREE);
    root.add(shadow, auraRing);

    const mMain   = mkToon(THREE, spec.color, texToonGrad);
    const mAccent = mkToon(THREE, spec.accent, texToonGrad);
    const mBelly  = mkToon(THREE, spec.belly, texToonGrad);
    const mDark   = mkToon(THREE, '#18181b', texToonGrad);
    const mGold   = mkToon(THREE, '#facc15', texToonGrad);

    const parts = {
      root, bodyGroup, shadow, auraRing,
      isAnimal:true, animalId:spec.id, locomotion:spec.locomotion,
      pitchSmooth:0, baseY:0
    };

    if (spec.id === 'falcon'){
      /* ---------- PEREGRINE FALCON (AERIAL + ARTICULATED FLAPPING WINGS) ---------- */
      parts.baseY = 2.05;
      bodyGroup.position.y = parts.baseY;

      const torso = makeSphere(THREE, 0.28, 12, mMain, true);
      torso.scale.set(0.85, 0.78, 1.95);
      bodyGroup.add(torso);

      const chest = makeSphere(THREE, 0.22, 10, mBelly, false);
      chest.scale.set(0.84, 0.66, 1.45);
      chest.position.set(0, -0.07, -0.10);
      bodyGroup.add(chest);

      // Head + sharp golden hooked beak + dark falcon facial mask
      const head = makeSphere(THREE, 0.17, 10, mMain, true);
      head.position.set(0, 0.12, -0.52);
      const mask = makeBox(THREE, 0.26, 0.09, 0.16, mDark, false);
      mask.position.set(0, 0.11, -0.58);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.20, 6), mGold);
      beak.rotation.x = -Math.PI * 0.56;
      beak.position.set(0, 0.08, -0.73);
      addOutline(THREE, beak, 1.12, 1.06, 1.12);
      addEyes(THREE, head, 0.11, 0.02, -0.09, 0.036);
      bodyGroup.add(head, mask, beak);

      // Tail fan feathers
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.02, 0.50);
      const tailFan = makeBox(THREE, 0.44, 0.04, 0.52, mMain, true);
      tailFan.position.set(0, 0, 0.24);
      const tailBar = makeBox(THREE, 0.45, 0.045, 0.10, mDark, false);
      tailBar.position.set(0, 0.005, 0.42);
      tailPivot.add(tailFan, tailBar);
      bodyGroup.add(tailPivot);
      parts.tailPivot = tailPivot;

      // Tucked talons underneath
      for (const s of [-1, 1]){
        const tal = makeCyl(THREE, 0.03, 0.02, 0.16, 6, mGold, false);
        tal.position.set(s * 0.10, -0.22, 0.12);
        tal.rotation.x = 0.7;
        bodyGroup.add(tal);
      }

      // Articulated 2-Stage Wings (Inner Arm + Outer Primary Feathers) for expressive flapping!
      const makeWing = (side) => {
        const wRoot = new THREE.Group();
        wRoot.position.set(side * 0.22, 0.06, -0.08);
        const inner = makeBox(THREE, 0.72, 0.055, 0.42, mMain, true);
        inner.position.set(side * 0.36, 0, 0.02);
        const innerUnder = makeBox(THREE, 0.68, 0.03, 0.34, mBelly, false);
        innerUnder.position.set(side * 0.35, -0.025, 0.03);
        wRoot.add(inner, innerUnder);

        const tipPivot = new THREE.Group();
        tipPivot.position.set(side * 0.70, 0, 0.02);
        const outer = makeBox(THREE, 0.76, 0.042, 0.32, mDark, true);
        outer.position.set(side * 0.36, 0, 0.06);
        outer.rotation.y = -side * 0.18;
        // Wingtip primary feathers
        for (let f = 0; f < 3; f++){
          const ft = makeBox(THREE, 0.24, 0.03, 0.075, mDark, false);
          ft.position.set(side * (0.72 + f * 0.05), 0, -0.02 + f * 0.09);
          ft.rotation.y = -side * (0.12 + f * 0.14);
          tipPivot.add(ft);
        }
        tipPivot.add(outer);
        wRoot.add(tipPivot);
        return { root:wRoot, tip:tipPivot };
      };
      const wL = makeWing(-1);
      const wR = makeWing(1);
      bodyGroup.add(wL.root, wR.root);
      parts.wingL = wL.root; parts.wingTipL = wL.tip;
      parts.wingR = wR.root; parts.wingTipR = wR.tip;
      parts.headPivot = head;
      return parts;
    }

    if (spec.id === 'ostrich'){
      /* ---------- OSTRICH (2-LEG HIGH-SPEED BIPED + LONG S-NECK + FLUFFY PLUMES) ---------- */
      const torso = makeSphere(THREE, 0.44, 12, mMain, true);
      torso.scale.set(0.88, 0.86, 1.28);
      torso.position.set(0, 1.18, 0.05);
      bodyGroup.add(torso);

      // Fluffy white tail feathers
      const tailPlume = makeSphere(THREE, 0.26, 10, mAccent, true);
      tailPlume.scale.set(1.0, 0.85, 1.25);
      tailPlume.position.set(0, 1.24, 0.58);
      bodyGroup.add(tailPlume);

      // Fluttering side wing plumes
      const makePlume = (side) => {
        const pv = new THREE.Group();
        pv.position.set(side * 0.36, 1.20, 0.04);
        const w = makeBox(THREE, 0.12, 0.30, 0.62, mMain, true);
        const trim = makeBox(THREE, 0.13, 0.10, 0.54, mAccent, false);
        trim.position.set(side * 0.02, -0.10, 0.05);
        pv.add(w, trim);
        return pv;
      };
      parts.wingL = makePlume(-1);
      parts.wingR = makePlume(1);
      bodyGroup.add(parts.wingL, parts.wingR);

      // Tall pink-tan neck & head pivot
      const neckPivot = new THREE.Group();
      neckPivot.position.set(0, 1.38, -0.34);
      const neck = makeCyl(THREE, 0.075, 0.095, 0.88, 8, mBelly, true);
      neck.position.set(0, 0.42, -0.06);
      neck.rotation.x = 0.16;
      const head = makeSphere(THREE, 0.13, 10, mBelly, true);
      head.scale.set(0.95, 0.88, 1.25);
      head.position.set(0, 0.86, -0.16);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), mGold);
      beak.rotation.x = -Math.PI * 0.5;
      beak.position.set(0, 0.84, -0.36);
      addEyes(THREE, head, 0.09, 0.03, -0.06, 0.035);
      neckPivot.add(neck, head, beak);
      bodyGroup.add(neckPivot);
      parts.neckPivot = neckPivot;

      // Two long powerful running legs
      parts.legL = makeLimbPivot(THREE, -0.18, 0.96, 0.04, 0.075, 0.94, mBelly, mDark);
      parts.legR = makeLimbPivot(THREE,  0.18, 0.96, 0.04, 0.075, 0.94, mBelly, mDark);
      bodyGroup.add(parts.legL, parts.legR);
      return parts;
    }

    if (spec.id === 'rabbit' || spec.id === 'kangaroo'){
      /* ---------- HOPPERS: RABBIT & KANGAROO ---------- */
      const isKanga = (spec.id === 'kangaroo');
      const sc = isKanga ? 1.0 : 0.72;

      const torso = makeSphere(THREE, 0.36 * sc, 12, mMain, true);
      torso.scale.set(0.86, isKanga ? 1.26 : 0.92, isKanga ? 1.05 : 1.38);
      torso.position.set(0, (isKanga ? 0.92 : 0.52), 0.06);
      torso.rotation.x = isKanga ? -0.34 : -0.10;
      bodyGroup.add(torso);

      const belly = makeSphere(THREE, 0.27 * sc, 10, mBelly, false);
      belly.scale.set(0.85, 1.0, 0.95);
      belly.position.set(0, isKanga ? 0.88 : 0.48, -0.08 * sc);
      bodyGroup.add(belly);

      // Head + Long Expressive Ears
      const headPivot = new THREE.Group();
      headPivot.position.set(0, isKanga ? 1.44 : 0.74, isKanga ? -0.26 : -0.32);
      const head = makeSphere(THREE, 0.22 * sc, 10, mMain, true);
      head.scale.set(0.92, 0.88, isKanga ? 1.35 : 1.10);
      addEyes(THREE, head, 0.13 * sc, 0.04 * sc, -0.11 * sc, 0.04 * sc);
      const nose = makeSphere(THREE, 0.045 * sc, 6, isKanga ? mDark : mAccent, false);
      nose.position.set(0, -0.02 * sc, -0.26 * sc);
      headPivot.add(head, nose);

      const earLen = isKanga ? 0.34 : 0.42;
      const mkEar = (side) => {
        const ep = new THREE.Group();
        ep.position.set(side * 0.10 * sc, 0.16 * sc, 0.02);
        const ear = makeCyl(THREE, 0.045 * sc, 0.06 * sc, earLen, 8, mMain, true);
        ear.position.y = earLen * 0.48;
        const inner = makeBox(THREE, 0.04 * sc, earLen * 0.72, 0.02, mAccent, false);
        inner.position.set(0, earLen * 0.48, -0.04 * sc);
        ep.add(ear, inner);
        ep.rotation.z = -side * 0.20;
        ep.rotation.x = -0.22;
        return ep;
      };
      parts.earL = mkEar(-1);
      parts.earR = mkEar(1);
      headPivot.add(parts.earL, parts.earR);
      bodyGroup.add(headPivot);
      parts.headPivot = headPivot;

      // Tail (giant balancing tail for Kangaroo, fluffy puff for Rabbit)
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, isKanga ? 0.62 : 0.48, isKanga ? 0.34 : 0.38);
      if (isKanga){
        const tail = makeCyl(THREE, 0.055, 0.13, 1.15, 8, mMain, true);
        tail.rotation.x = Math.PI * 0.38;
        tail.position.set(0, -0.16, 0.48);
        tailPivot.add(tail);
      } else {
        const puff = makeSphere(THREE, 0.13, 8, mBelly, true);
        puff.position.set(0, 0.04, 0.08);
        tailPivot.add(puff);
      }
      bodyGroup.add(tailPivot);
      parts.tailPivot = tailPivot;

      // Forepaws tucked + Strong Hind Jumping Legs
      const fpY = isKanga ? 1.08 : 0.44;
      const fpZ = isKanga ? -0.24 : -0.24;
      parts.legFL = makeLimbPivot(THREE, -0.15 * sc, fpY, fpZ, 0.05 * sc, 0.28 * sc, mMain, mAccent);
      parts.legFR = makeLimbPivot(THREE,  0.15 * sc, fpY, fpZ, 0.05 * sc, 0.28 * sc, mMain, mAccent);
      parts.legRL = makeLimbPivot(THREE, -0.22 * sc, isKanga ? 0.68 : 0.44, 0.12, 0.095 * sc, isKanga ? 0.66 : 0.42, mMain, mAccent);
      parts.legRR = makeLimbPivot(THREE,  0.22 * sc, isKanga ? 0.68 : 0.44, 0.12, 0.095 * sc, isKanga ? 0.66 : 0.42, mMain, mAccent);
      bodyGroup.add(parts.legFL, parts.legFR, parts.legRL, parts.legRR);
      return parts;
    }

    /* ---------- QUADRUPEDS: CHEETAH, LION, TIGER, GREYHOUND, ELK, BLACKBUCK ---------- */
    const isSlim = (spec.id === 'greyhound' || spec.id === 'cheetah' || spec.id === 'blackbuck');
    const isTall = (spec.id === 'elk' || spec.id === 'blackbuck');
    const bodyW = isSlim ? 0.30 : 0.38;
    const bodyH = isSlim ? 0.30 : 0.38;
    const bodyL = isTall ? 1.22 : (spec.id === 'greyhound' ? 1.18 : 1.28);
    const bodyY = isTall ? 1.10 : (spec.id === 'greyhound' ? 0.88 : 0.84);
    const legLen = bodyY - 0.08;

    // Main torso
    const torso = makeBox(THREE, bodyW * 1.45, bodyH * 1.35, bodyL, mMain, true);
    torso.position.set(0, bodyY, 0);
    bodyGroup.add(torso);

    const under = makeBox(THREE, bodyW * 1.18, bodyH * 0.42, bodyL * 0.82, mBelly, false);
    under.position.set(0, bodyY - bodyH * 0.52, 0);
    bodyGroup.add(under);

    // Coat Pattern Markings (Cheetah Spots / Tiger Stripes / Blackbuck Two-Tone)
    if (spec.id === 'cheetah'){
      for (let i = 0; i < 10; i++){
        const side = i % 2 === 0 ? -1 : 1;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.08), mAccent);
        sp.position.set(side * (bodyW * 0.74), bodyY + ((i % 3) - 1) * 0.09, -0.42 + Math.floor(i / 2) * 0.21);
        bodyGroup.add(sp);
      }
    } else if (spec.id === 'tiger'){
      for (let i = 0; i < 6; i++){
        const st = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 1.50, bodyH * 1.18, 0.075), mAccent);
        st.position.set(0, bodyY + 0.03, -0.45 + i * 0.18);
        bodyGroup.add(st);
      }
    } else if (spec.id === 'blackbuck'){
      // High-contrast bright white lower flanks
      const flank = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 1.49, bodyH * 0.56, bodyL * 0.88), mBelly);
      flank.position.set(0, bodyY - bodyH * 0.36, 0);
      bodyGroup.add(flank);
    }

    // Neck + Head Pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, bodyY + (isTall ? 0.28 : 0.14), -bodyL * 0.52);
    const neckLen = isTall ? 0.48 : 0.28;
    const neck = makeCyl(THREE, bodyW * 0.36, bodyW * 0.48, neckLen, 8, mMain, true);
    neck.position.set(0, neckLen * 0.32, -0.06);
    neck.rotation.x = isTall ? 0.28 : 0.55;
    headPivot.add(neck);

    const hY = isTall ? 0.54 : 0.24;
    const hZ = isTall ? -0.18 : -0.22;
    const head = makeBox(THREE, bodyW * 0.96, bodyH * 0.86, isSlim ? 0.42 : 0.36, mMain, true);
    head.position.set(0, hY, hZ);
    const snout = makeBox(THREE, bodyW * 0.58, bodyH * 0.46, 0.20, mBelly, true);
    snout.position.set(0, hY - 0.06, hZ - 0.22);
    const nose = makeBox(THREE, 0.08, 0.06, 0.05, mDark, false);
    nose.position.set(0, hY - 0.01, hZ - 0.32);
    addEyes(THREE, headPivot, bodyW * 0.48, hY + 0.06, hZ - 0.14, 0.042);
    headPivot.add(head, snout, nose);

    // Ears
    for (const s of [-1, 1]){
      const ear = makeBox(THREE, 0.08, 0.13, 0.05, spec.id === 'tiger' ? mAccent : mMain, true);
      ear.position.set(s * bodyW * 0.44, hY + 0.18, hZ + 0.04);
      ear.rotation.z = -s * 0.25;
      headPivot.add(ear);
    }

    // Species Signature Crowns: Lion Mane / Elk Antlers / Blackbuck Spiral Horns!
    if (spec.id === 'lion'){
      const mane = makeSphere(THREE, 0.34, 10, mAccent, true);
      mane.scale.set(1.06, 1.08, 0.78);
      mane.position.set(0, hY + 0.02, hZ + 0.12);
      headPivot.add(mane);
    } else if (spec.id === 'elk'){
      const mHorn = mkToon(THREE, '#efe3c8', texToonGrad);
      for (const s of [-1, 1]){
        const mainAnt = makeCyl(THREE, 0.028, 0.04, 0.72, 6, mHorn, true);
        mainAnt.position.set(s * 0.24, hY + 0.42, hZ + 0.06);
        mainAnt.rotation.set(-0.35, 0, -s * 0.48);
        const tine1 = makeCyl(THREE, 0.018, 0.026, 0.34, 6, mHorn, false);
        tine1.position.set(s * 0.32, hY + 0.56, hZ - 0.04);
        tine1.rotation.set(0.35, 0, -s * 0.22);
        const tine2 = makeCyl(THREE, 0.016, 0.024, 0.30, 6, mHorn, false);
        tine2.position.set(s * 0.46, hY + 0.64, hZ + 0.12);
        tine2.rotation.set(-0.20, 0, -s * 0.75);
        headPivot.add(mainAnt, tine1, tine2);
      }
    } else if (spec.id === 'blackbuck'){
      const mHorn = mkToon(THREE, '#3f3026', texToonGrad);
      for (const s of [-1, 1]){
        const horn = makeCyl(THREE, 0.015, 0.036, 0.76, 8, mHorn, true);
        horn.position.set(s * 0.14, hY + 0.42, hZ + 0.18);
        horn.rotation.set(-0.62, 0, -s * 0.24);
        headPivot.add(horn);
      }
    }
    bodyGroup.add(headPivot);
    parts.headPivot = headPivot;

    // Tail Pivot
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.08, bodyL * 0.50);
    const tailLen = isTall ? 0.24 : 0.68;
    const tail = makeCyl(THREE, 0.028, 0.048, tailLen, 6, mMain, true);
    tail.rotation.x = Math.PI * 0.42;
    tail.position.set(0, -0.06, tailLen * 0.45);
    tailPivot.add(tail);
    if (spec.id === 'lion'){
      const tuft = makeSphere(THREE, 0.09, 8, mAccent, true);
      tuft.position.set(0, -0.14, tailLen * 0.90);
      tailPivot.add(tuft);
    }
    bodyGroup.add(tailPivot);
    parts.tailPivot = tailPivot;

    // 4 Articulated Legs
    const legX = bodyW * 0.56;
    const legW = isSlim ? 0.062 : 0.082;
    const fZ = -bodyL * 0.36, rZ = bodyL * 0.36;
    parts.legFL = makeLimbPivot(THREE, -legX, bodyY - 0.12, fZ, legW, legLen, mMain, mDark);
    parts.legFR = makeLimbPivot(THREE,  legX, bodyY - 0.12, fZ, legW, legLen, mMain, mDark);
    parts.legRL = makeLimbPivot(THREE, -legX, bodyY - 0.12, rZ, legW, legLen, mMain, mDark);
    parts.legRR = makeLimbPivot(THREE,  legX, bodyY - 0.12, rZ, legW, legLen, mMain, mDark);
    bodyGroup.add(parts.legFL, parts.legFR, parts.legRL, parts.legRR);

    return parts;
  }

  /* =========================================================================
     ANIMATE PLAYABLE / RIVAL 3D ANIMAL (SYNCED TO RPM & SPEED!)
     ========================================================================= */
  function animateAnimal3D(mObj, r, dt, grade, curveVal, nowS, isDuelTarget, feverActive){
    const rpm = r.rpm || 0;
    const spd = r.v || 0;
    const moving = Math.min(1, spd / 4.5);
    const ph = r.phase || 0;
    const loco = mObj.locomotion;

    // Subtle banking into turns
    const leanT = Math.max(-0.28, Math.min(0.28, -curveVal * 0.55));
    mObj.bodyGroup.rotation.z += (leanT - mObj.bodyGroup.rotation.z) * Math.min(1, dt * 8);

    if (loco === 'fly'){
      /* ---------- PEREGRINE FALCON: RPM-LINKED WING FLAPPING + DOWNHILL STOOP GLIDE! ---------- */
      const isStoop = (grade <= -2.0 && spd > 9.0) || (spd > 13.5 && rpm < 60);
      // Flap cadence scales smoothly with pedal phase & RPM
      const flapWave = Math.sin(ph * 1.15);
      const flapAmp = isStoop ? 0.10 : (0.58 + Math.min(0.32, rpm / 260));
      const flapAngle = isStoop ? (-0.28 + flapWave * 0.08) : (0.14 + flapWave * flapAmp);
      const tipLag = isStoop ? -0.35 : (Math.sin(ph * 1.15 - 0.75) * 0.48);

      mObj.wingL.rotation.z = -flapAngle;
      mObj.wingR.rotation.z =  flapAngle;
      // Sweep wings back aerodynamically on descents!
      const sweepY = isStoop ? 0.42 : 0.06;
      mObj.wingL.rotation.y += ( sweepY - mObj.wingL.rotation.y) * Math.min(1, dt * 6);
      mObj.wingR.rotation.y += (-sweepY - mObj.wingR.rotation.y) * Math.min(1, dt * 6);
      if (mObj.wingTipL && mObj.wingTipR){
        mObj.wingTipL.rotation.z = -tipLag;
        mObj.wingTipR.rotation.z =  tipLag;
      }
      // Gentle aerodynamic lift & dive bobbing while shadow stays locked on the ground!
      const bobY = isStoop ? (-0.18 + Math.sin(nowS * 4) * 0.05) : (-flapWave * 0.14 * moving + Math.sin(nowS * 2.8) * 0.06);
      mObj.bodyGroup.position.y = (mObj.baseY || 2.05) + bobY;
      mObj.bodyGroup.rotation.x = isStoop ? -0.22 : (flapWave * 0.06 * moving);
      if (mObj.tailPivot) mObj.tailPivot.rotation.x = isStoop ? 0.12 : (-flapWave * 0.12 * moving);
    } else if (loco === 'biped'){
      /* ---------- OSTRICH: HIGH-CADENCE 2-LEG STRIDE + NECK BOB + WING PLUMES ---------- */
      const stride = Math.sin(ph * 1.25) * 0.82 * moving;
      mObj.legL.rotation.x =  stride;
      mObj.legR.rotation.x = -stride;
      mObj.bodyGroup.position.y = Math.abs(Math.sin(ph * 1.25)) * 0.16 * moving;
      mObj.bodyGroup.rotation.x = -0.06 * moving + Math.cos(ph * 2.5) * 0.05 * moving;
      if (mObj.neckPivot) mObj.neckPivot.rotation.x = Math.sin(ph * 2.5) * 0.14 * moving;
      if (mObj.wingL && mObj.wingR){
        const fl = 0.25 + Math.abs(Math.sin(ph * 1.25)) * 0.45 * moving;
        mObj.wingL.rotation.z = -fl;
        mObj.wingR.rotation.z =  fl;
      }
    } else if (loco === 'hop'){
      /* ---------- RABBIT & KANGAROO: PARABOLIC HOPPING + EAR/TAIL BALANCE ---------- */
      const hopSin = Math.sin(ph * 0.95);
      const lift = Math.max(0, hopSin);
      const hopHeight = (mObj.animalId === 'kangaroo' ? 0.62 : 0.42) * moving;
      mObj.bodyGroup.position.y = lift * hopHeight;
      mObj.bodyGroup.rotation.x = Math.cos(ph * 0.95) * 0.22 * moving;
      const kick = Math.sin(ph * 0.95 - 0.5) * 0.85 * moving;
      mObj.legRL.rotation.x = kick;
      mObj.legRR.rotation.x = kick;
      mObj.legFL.rotation.x = -0.35 - lift * 0.45 * moving;
      mObj.legFR.rotation.x = -0.35 - lift * 0.45 * moving;
      if (mObj.earL && mObj.earR){
        const earFlop = -0.22 - lift * 0.45 * moving;
        mObj.earL.rotation.x = earFlop;
        mObj.earR.rotation.x = earFlop;
      }
      if (mObj.tailPivot) mObj.tailPivot.rotation.x = -lift * 0.35 * moving;
    } else {
      /* ---------- QUADRUPEDS: 4-LEG GALLOP + SPINE UNDULATION ---------- */
      const gWaveF = Math.sin(ph * 1.15) * 0.78 * moving;
      const gWaveR = Math.sin(ph * 1.15 + Math.PI * 0.85) * 0.78 * moving;
      mObj.legFL.rotation.x = gWaveF;
      mObj.legFR.rotation.x = Math.sin(ph * 1.15 + 0.55) * 0.78 * moving;
      mObj.legRL.rotation.x = gWaveR;
      mObj.legRR.rotation.x = Math.sin(ph * 1.15 + Math.PI * 0.85 + 0.55) * 0.78 * moving;
      mObj.bodyGroup.position.y = Math.abs(Math.sin(ph * 1.15)) * 0.16 * moving;
      mObj.bodyGroup.rotation.x = Math.cos(ph * 1.15) * 0.10 * moving;
      if (mObj.headPivot) mObj.headPivot.rotation.x = -Math.cos(ph * 1.15) * 0.08 * moving;
      if (mObj.tailPivot) mObj.tailPivot.rotation.y = Math.sin(ph * 1.15) * 0.35 * moving;
    }

    // Aura ring (Overdrive / Fever / Duel target)
    if (mObj.auraRing){
      const showAura = (!!r.me && (rpm >= 95 || feverActive)) || isDuelTarget;
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 15) * 0.14;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : '#22d3ee'));
      }
    }
  }

  /* =========================================================================
     AFRICAN SAVANNA SCENERY & SPECTATOR WILDLIFE BUILDERS
     (Baobab + Monkey, Acacia + Monkey, Giraffe, Meerkat Mound, Elephant, Rhino, Zebra, Rocks)
     ========================================================================= */
  function createMonkey3D(THREE, texToonGrad){
    const piv = new THREE.Group();
    const mFur  = mkToon(THREE, '#7c4a26', texToonGrad);
    const mFace = mkToon(THREE, '#f2c79d', texToonGrad);
    const mDark = mkToon(THREE, '#1e1b18', texToonGrad);

    // Raised hanging arm attached at pivot (0,0,0)
    const armUp = makeCyl(THREE, 0.07, 0.06, 0.65, 6, mFur, true);
    armUp.position.set(0, -0.32, 0);
    const body = makeSphere(THREE, 0.24, 8, mFur, true);
    body.scale.set(0.85, 1.15, 0.85);
    body.position.set(0, -0.82, 0);
    const head = makeSphere(THREE, 0.20, 8, mFur, true);
    head.position.set(0, -0.56, 0.12);
    const muzzle = makeSphere(THREE, 0.12, 8, mFace, false);
    muzzle.position.set(0, -0.59, 0.26);
    for (const s of [-1, 1]){
      const ear = makeSphere(THREE, 0.075, 6, mFace, true);
      ear.position.set(s * 0.21, -0.54, 0.10);
      piv.add(ear);
    }
    const waveArm = makeCyl(THREE, 0.06, 0.05, 0.50, 6, mFur, true);
    waveArm.position.set(0.28, -0.78, 0.06);
    waveArm.rotation.z = 0.85;
    const tail = makeCyl(THREE, 0.04, 0.04, 0.85, 6, mFur, true);
    tail.position.set(-0.22, -0.68, -0.14);
    tail.rotation.z = -0.65;
    for (const s of [-1, 1]){
      const leg = makeCyl(THREE, 0.06, 0.05, 0.42, 6, mFur, true);
      leg.position.set(s * 0.11, -1.18, 0.02);
      piv.add(leg);
    }
    // Cute eyes
    for (const s of [-1, 1]){
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mDark);
      eye.position.set(s * 0.07, -0.53, 0.29);
      piv.add(eye);
    }
    piv.add(armUp, body, head, muzzle, waveArm, tail);
    return piv;
  }

  function createBaobabTree3D(THREE, texToonGrad, withMonkey){
    const g = new THREE.Group();
    const mBark = mkToon(THREE, '#8c6244', texToonGrad);
    const mLeaf = mkToon(THREE, '#4e9436', texToonGrad);
    const mLeaf2 = mkToon(THREE, '#72b43e', texToonGrad);

    // Iconic massive thick bottle-shaped Baobab trunk!
    const base = makeCyl(THREE, 1.35, 1.85, 2.4, 10, mBark, true);
    base.position.y = 1.2;
    const mid = makeCyl(THREE, 1.25, 1.40, 4.4, 10, mBark, true);
    mid.position.y = 4.4;
    g.add(base, mid);

    // Thick spreading root-like upper branches + crown puffs
    const branches = [
      [-1.5, 7.6,  0.4,  0.55, 0.0,  0.52],
      [ 1.7, 7.5, -0.3, -0.52, 0.0, -0.55],
      [ 0.2, 8.0, -1.5, -0.45, 0.0,  0.10],
      [-0.4, 7.8,  1.5,  0.48, 0.0, -0.12]
    ];
    branches.forEach((b, i) => {
      const br = makeCyl(THREE, 0.24, 0.48, 3.0, 7, mBark, true);
      br.position.set(b[0] * 0.65, 6.8, b[2] * 0.65);
      br.rotation.set(b[3], b[4], b[5]);
      const puff = makeSphere(THREE, 1.65 + (i % 2) * 0.35, 9, i % 2 === 0 ? mLeaf : mLeaf2, true);
      puff.scale.set(1.25, 0.56, 1.15);
      puff.position.set(b[0] * 1.45, b[1] + 0.4, b[2] * 1.45);
      g.add(br, puff);
    });
    const topPuff = makeSphere(THREE, 2.15, 10, mLeaf2, true);
    topPuff.scale.set(1.35, 0.52, 1.30);
    topPuff.position.set(0, 8.6, 0);
    g.add(topPuff);

    if (withMonkey){
      // Horizontal lower branch reaching toward the road with a playful swinging monkey!
      const lowBr = makeCyl(THREE, 0.16, 0.26, 3.2, 6, mBark, true);
      lowBr.rotation.z = Math.PI * 0.46;
      lowBr.position.set(2.2, 5.2, 0.2);
      g.add(lowBr);

      const monkey = createMonkey3D(THREE, texToonGrad);
      monkey.position.set(3.2, 5.05, 0.2);
      monkey.scale.setScalar(1.18);
      g.add(monkey);
      g.userData.monkeyPivot = monkey;
      g.userData.phase = Math.random() * Math.PI * 2;
    }
    g.userData.mirrorOnRight = true;
    return g;
  }

  function createAcaciaTree3D(THREE, texToonGrad, withMonkey){
    const g = new THREE.Group();
    const mBark = mkToon(THREE, '#6b472e', texToonGrad);
    const mLeaf = mkToon(THREE, '#5da234', texToonGrad);
    const mLeafTop = mkToon(THREE, '#8ec644', texToonGrad);

    const trunk = makeCyl(THREE, 0.28, 0.44, 5.0, 8, mBark, true);
    trunk.position.y = 2.5;
    trunk.rotation.z = 0.06;
    g.add(trunk);

    for (const s of [-1, 1]){
      const fork = makeCyl(THREE, 0.14, 0.22, 2.8, 6, mBark, true);
      fork.position.set(s * 1.05, 5.2, 0);
      fork.rotation.z = -s * 0.65;
      g.add(fork);
    }

    // Iconic wide flat-topped African umbrella canopy
    const disc1 = makeCyl(THREE, 3.8, 2.8, 0.72, 12, mLeaf, true);
    disc1.position.set(0, 6.2, 0);
    const disc2 = makeCyl(THREE, 2.9, 3.4, 0.55, 12, mLeafTop, true);
    disc2.position.set(0.5, 6.72, -0.3);
    g.add(disc1, disc2);

    if (withMonkey){
      const monkey = createMonkey3D(THREE, texToonGrad);
      monkey.position.set(2.2, 5.75, 0.4);
      monkey.scale.setScalar(1.10);
      g.add(monkey);
      g.userData.monkeyPivot = monkey;
      g.userData.phase = Math.random() * Math.PI * 2;
    }
    g.userData.mirrorOnRight = true;
    return g;
  }

  function createGiraffeSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mBody = mkToon(THREE, '#f6c358', texToonGrad);
    const mSpot = mkToon(THREE, '#854d1e', texToonGrad);
    const mHoof = mkToon(THREE, '#292524', texToonGrad);

    const body = makeBox(THREE, 1.05, 0.95, 1.75, mBody, true);
    body.position.set(0, 2.25, 0);
    g.add(body);
    for (let i = 0; i < 8; i++){
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.24, 0.24), mSpot);
      sp.position.set((i % 2 === 0 ? -0.52 : 0.52), 2.15 + ((i % 3) - 1) * 0.22, -0.55 + Math.floor(i / 2) * 0.36);
      g.add(sp);
    }
    for (const sx of [-0.36, 0.36]){
      for (const sz of [-0.62, 0.62]){
        const leg = makeCyl(THREE, 0.11, 0.09, 2.15, 7, mBody, true);
        leg.position.set(sx, 1.08, sz);
        const hf = makeBox(THREE, 0.18, 0.14, 0.22, mHoof, false);
        hf.position.set(sx, 0.07, sz);
        g.add(leg, hf);
      }
    }
    // Tall animated neck watching passing runners!
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 2.55, -0.70);
    const neck = makeCyl(THREE, 0.18, 0.30, 3.0, 8, mBody, true);
    neck.position.set(0, 1.45, -0.22);
    neck.rotation.x = 0.18;
    const head = makeBox(THREE, 0.42, 0.38, 0.72, mBody, true);
    head.position.set(0, 2.95, -0.55);
    for (const s of [-1, 1]){
      const oss = makeCyl(THREE, 0.035, 0.04, 0.28, 6, mSpot, false);
      oss.position.set(s * 0.11, 3.25, -0.44);
      neckPivot.add(oss);
    }
    addEyes(THREE, neckPivot, 0.21, 2.98, -0.72, 0.055);
    neckPivot.add(neck, head);
    g.add(neckPivot);
    g.userData.neckPivot = neckPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createMeerkatGroup3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mMound = mkToon(THREE, '#c96d38', texToonGrad);
    const mFur   = mkToon(THREE, '#d9a46c', texToonGrad);
    const mBelly = mkToon(THREE, '#fef3c7', texToonGrad);
    const mMask  = mkToon(THREE, '#292018', texToonGrad);

    // Terracotta savanna mound / termite hill
    const mound = makeCyl(THREE, 0.62, 1.25, 0.72, 9, mMound, true);
    mound.position.y = 0.36;
    g.add(mound);

    const heads = [];
    const poses = [
      { x: 0.0,  y:0.72, z: 0.0,  sc:1.15 },
      { x:-0.52, y:0.48, z: 0.28, sc:0.95 },
      { x: 0.54, y:0.46, z:-0.20, sc:0.92 }
    ];
    poses.forEach(p => {
      const mk = new THREE.Group();
      mk.position.set(p.x, p.y, p.z);
      mk.scale.setScalar(p.sc);
      const body = makeCyl(THREE, 0.14, 0.18, 0.62, 8, mFur, true);
      body.position.y = 0.31;
      const bel = makeSphere(THREE, 0.14, 8, mBelly, false);
      bel.scale.set(0.85, 1.35, 0.65);
      bel.position.set(0, 0.30, 0.10);
      const tail = makeCyl(THREE, 0.035, 0.05, 0.42, 6, mFur, false);
      tail.position.set(0, 0.14, -0.18);
      tail.rotation.x = -0.75;
      // Cute tucked paws on belly
      for (const s of [-1, 1]){
        const paw = makeBox(THREE, 0.06, 0.14, 0.07, mMask, false);
        paw.position.set(s * 0.10, 0.44, 0.14);
        mk.add(paw);
      }
      // Swiveling lookout head
      const hPv = new THREE.Group();
      hPv.position.set(0, 0.68, 0);
      const head = makeSphere(THREE, 0.16, 8, mFur, true);
      const snout = makeBox(THREE, 0.10, 0.08, 0.12, mBelly, false);
      snout.position.set(0, -0.02, 0.14);
      // Iconic dark eye patches!
      for (const s of [-1, 1]){
        const patch = makeSphere(THREE, 0.052, 6, mMask, false);
        patch.position.set(s * 0.075, 0.02, 0.12);
        const ear = makeSphere(THREE, 0.045, 6, mMask, false);
        ear.position.set(s * 0.14, 0.06, 0);
        hPv.add(patch, ear);
      }
      hPv.add(head, snout);
      mk.add(body, bel, tail, hPv);
      g.add(mk);
      heads.push(hPv);
    });
    g.userData.meerkatHeads = heads;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoadPosZ = true;
    return g;
  }

  function createElephantSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mSkin = mkToon(THREE, '#7c8594', texToonGrad);
    const mEarIn = mkToon(THREE, '#b09898', texToonGrad);
    const mIvory = mkToon(THREE, '#fffbeb', texToonGrad);

    const body = makeSphere(THREE, 1.45, 12, mSkin, true);
    body.scale.set(0.95, 0.96, 1.30);
    body.position.set(0, 2.15, 0);
    g.add(body);

    // 4 thick pillar legs
    for (const sx of [-0.68, 0.68]){
      for (const sz of [-0.88, 0.88]){
        const leg = makeCyl(THREE, 0.34, 0.38, 1.75, 8, mSkin, true);
        leg.position.set(sx, 0.88, sz);
        g.add(leg);
      }
    }

    const head = makeSphere(THREE, 0.92, 10, mSkin, true);
    head.position.set(0, 2.55, -1.65);
    g.add(head);

    // Large flapping African elephant ears!
    const mkEar = (side) => {
      const pv = new THREE.Group();
      pv.position.set(side * 0.78, 2.65, -1.45);
      const ear = makeBox(THREE, 0.16, 1.48, 1.15, mSkin, true);
      ear.position.set(side * 0.45, -0.05, 0.25);
      ear.rotation.y = side * 0.45;
      const inner = makeBox(THREE, 0.06, 1.12, 0.82, mEarIn, false);
      inner.position.set(side * 0.42, -0.05, 0.20);
      inner.rotation.y = side * 0.45;
      pv.add(ear, inner);
      return pv;
    };
    const earL = mkEar(-1), earR = mkEar(1);
    g.add(earL, earR);

    // Curved ivory tusks
    for (const s of [-1, 1]){
      const tusk = makeCyl(THREE, 0.03, 0.11, 1.15, 7, mIvory, true);
      tusk.position.set(s * 0.36, 2.02, -2.52);
      tusk.rotation.set(Math.PI * 0.42, 0, -s * 0.16);
      g.add(tusk);
    }

    // Swaying long elephant trunk
    const trunkPivot = new THREE.Group();
    trunkPivot.position.set(0, 2.25, -2.42);
    const t1 = makeCyl(THREE, 0.22, 0.15, 1.25, 8, mSkin, true);
    t1.position.set(0, -0.58, -0.10);
    t1.rotation.x = 0.18;
    const t2 = makeCyl(THREE, 0.14, 0.10, 0.85, 8, mSkin, true);
    t2.position.set(0, -1.42, -0.34);
    t2.rotation.x = -0.32;
    trunkPivot.add(t1, t2);
    g.add(trunkPivot);

    addEyes(THREE, g, 0.62, 2.68, -2.26, 0.08);
    g.userData.earL = earL;
    g.userData.earR = earR;
    g.userData.trunkPivot = trunkPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createRhinoSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mArmor = mkToon(THREE, '#6b7280', texToonGrad);
    const mPlate = mkToon(THREE, '#4b5563', texToonGrad);
    const mHorn  = mkToon(THREE, '#e7e5e4', texToonGrad);

    const body = makeBox(THREE, 1.32, 1.18, 2.35, mArmor, true);
    body.position.set(0, 1.35, 0);
    // Iconic armored shoulder & hip plates
    const plateF = makeBox(THREE, 1.40, 1.12, 0.64, mPlate, true);
    plateF.position.set(0, 1.35, -0.62);
    const plateR = makeBox(THREE, 1.38, 1.08, 0.56, mPlate, true);
    plateR.position.set(0, 1.35, 0.66);
    g.add(body, plateF, plateR);

    for (const sx of [-0.46, 0.46]){
      for (const sz of [-0.78, 0.78]){
        const leg = makeCyl(THREE, 0.24, 0.26, 0.95, 8, mArmor, true);
        leg.position.set(sx, 0.48, sz);
        g.add(leg);
      }
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.32, -1.25);
    const head = makeBox(THREE, 0.78, 0.68, 1.08, mArmor, true);
    head.position.set(0, -0.04, -0.45);
    // Twin curved horns!
    const hornBig = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 7), mHorn);
    hornBig.position.set(0, 0.48, -0.82);
    hornBig.rotation.x = 0.28;
    addOutline(THREE, hornBig, 1.10, 1.04, 1.10);
    const hornSm = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 7), mHorn);
    hornSm.position.set(0, 0.36, -0.46);
    hornSm.rotation.x = 0.14;
    addOutline(THREE, hornSm, 1.10, 1.04, 1.10);
    for (const s of [-1, 1]){
      const ear = makeBox(THREE, 0.10, 0.22, 0.08, mPlate, true);
      ear.position.set(s * 0.34, 0.36, -0.10);
      headPivot.add(ear);
    }
    addEyes(THREE, headPivot, 0.38, 0.06, -0.45, 0.055);
    headPivot.add(head, hornBig, hornSm);
    g.add(headPivot);

    g.userData.headPivot = headPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createZebraSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mWhite = mkToon(THREE, '#f8fafc', texToonGrad);
    const mBlack = mkToon(THREE, '#18181b', texToonGrad);

    const body = makeBox(THREE, 0.78, 0.76, 1.68, mWhite, true);
    body.position.set(0, 1.32, 0);
    g.add(body);
    // Bold black-and-white zebra stripes!
    for (let i = 0; i < 6; i++){
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.81, 0.68, 0.10), mBlack);
      st.position.set(0, 1.35, -0.58 + i * 0.23);
      g.add(st);
    }
    for (const sx of [-0.26, 0.26]){
      for (const sz of [-0.56, 0.56]){
        const leg = makeCyl(THREE, 0.09, 0.075, 1.18, 7, mWhite, true);
        leg.position.set(sx, 0.59, sz);
        const hf = makeBox(THREE, 0.14, 0.12, 0.16, mBlack, false);
        hf.position.set(sx, 0.06, sz);
        g.add(leg, hf);
      }
    }
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.56, -0.72);
    const neck = makeBox(THREE, 0.36, 0.74, 0.42, mWhite, true);
    neck.position.set(0, 0.30, -0.14);
    neck.rotation.x = 0.42;
    const mane = makeBox(THREE, 0.10, 0.76, 0.12, mBlack, false);
    mane.position.set(0, 0.36, 0.06);
    mane.rotation.x = 0.42;
    const head = makeBox(THREE, 0.34, 0.34, 0.68, mWhite, true);
    head.position.set(0, 0.62, -0.44);
    const muzzle = makeBox(THREE, 0.30, 0.24, 0.18, mBlack, false);
    muzzle.position.set(0, 0.56, -0.78);
    addEyes(THREE, neckPivot, 0.18, 0.68, -0.48, 0.045);
    neckPivot.add(neck, mane, head, muzzle);
    g.add(neckPivot);

    g.userData.neckPivot = neckPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createSavannaRock3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mRock1 = mkToon(THREE, '#c46a38', texToonGrad);
    const mRock2 = mkToon(THREE, '#a64d26', texToonGrad);
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), mRock1);
    r1.scale.set(1.3, 0.78, 1.1);
    r1.position.set(0, 1.1, 0);
    addOutline(THREE, r1, 1.04, 1.04, 1.04);
    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), mRock2);
    r2.position.set(1.6, 0.7, 0.8);
    addOutline(THREE, r2, 1.05, 1.05, 1.05);
    g.add(r1, r2);
    return g;
  }

  function animateSavannaProps(propPools, nowS){
    const swingMonkeys = (arr) => {
      if (!arr) return;
      for (const m of arr){
        if (!m.visible || !m.userData.monkeyPivot) continue;
        const ph = m.userData.phase || 0;
        m.userData.monkeyPivot.rotation.z = Math.sin(nowS * 2.8 + ph) * 0.28;
        m.userData.monkeyPivot.rotation.y = Math.sin(nowS * 1.4 + ph) * 0.20;
      }
    };
    swingMonkeys(propPools.savBaobab);
    swingMonkeys(propPools.savAcacia);

    if (propPools.savMeerkat){
      for (const m of propPools.savMeerkat){
        if (!m.visible || !m.userData.meerkatHeads) continue;
        const ph = m.userData.phase || 0;
        m.userData.meerkatHeads.forEach((h, idx) => {
          h.rotation.y = Math.sin(nowS * (2.2 + idx * 0.5) + ph + idx * 1.7) * 0.65;
        });
      }
    }
    if (propPools.savGiraffe){
      for (const m of propPools.savGiraffe){
        if (!m.visible || !m.userData.neckPivot) continue;
        const ph = m.userData.phase || 0;
        m.userData.neckPivot.rotation.x = Math.sin(nowS * 1.6 + ph) * 0.10;
        m.userData.neckPivot.rotation.y = Math.sin(nowS * 1.1 + ph) * 0.22;
      }
    }
    if (propPools.savElephant){
      for (const m of propPools.savElephant){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        const flap = Math.sin(nowS * 2.6 + ph) * 0.22;
        if (m.userData.earL) m.userData.earL.rotation.y =  flap;
        if (m.userData.earR) m.userData.earR.rotation.y = -flap;
        if (m.userData.trunkPivot) m.userData.trunkPivot.rotation.x = Math.sin(nowS * 1.8 + ph) * 0.24;
      }
    }
    if (propPools.savRhino){
      for (const m of propPools.savRhino){
        if (!m.visible || !m.userData.headPivot) continue;
        m.userData.headPivot.rotation.x = Math.sin(nowS * 1.5 + (m.userData.phase || 0)) * 0.08;
      }
    }
    if (propPools.savZebra){
      for (const m of propPools.savZebra){
        if (!m.visible || !m.userData.neckPivot) continue;
        m.userData.neckPivot.rotation.x = Math.sin(nowS * 2.0 + (m.userData.phase || 0)) * 0.12;
      }
    }
  }

  window.FUNRIDE_ANIMALS = {
    ANIMAL_ROSTER,
    ANIMAL_MAP,
    getAnimalById,
    getTerrainBonus,
    createAnimalMesh3D,
    animateAnimal3D,
    createBaobabTree3D,
    createAcaciaTree3D,
    createGiraffeSpectator3D,
    createMeerkatGroup3D,
    createElephantSpectator3D,
    createRhinoSpectator3D,
    createZebraSpectator3D,
    createSavannaRock3D,
    animateSavannaProps
  };
})();
