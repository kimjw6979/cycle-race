/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Jurassic Flume Ride (dino_flume.js v25-NGR)
   - 6 Cute Duck & Animal Open-Top Pedal Boats (Yellow Duck, White Swan, Pink Flamingo,
     Aqua Dolphin, Baby Dino, Golden King Duck) with Spinning Rear Paddle Wheel!
   - Seated Cartoon Sports Cyclist Character Inside Cockpit with 2-Bone Analytical IK
     Recumbent Pedaling + Steering Tiller + Matching Multi-Stripe Jersey & Skin Tone!
   - Full Prehistoric 3D Dinosaur World Props:
     * Timber Dino River Park Entrance Arch with Flame Braziers
     * Towering Brachiosaurus, Stegosaurus, Triceratops, Flapping Pteranodon,
       Velociraptor Pack w/ Broken Electric Hazard Fence, Giant Jungle Ferns & Volcanic Rocks
     * Restricted Lab Industrial Lift-Hill Tunnel Arches w/ Flashing Emergency Beacons
     * Monumental T-Rex Ambush Gantry w/ Animated Snapping Jaw at Every Water-Slide Crest!
   - Dynamic Water-Slide Splashdown Burst, V-Wake Foam & Fever Turbo Water-Jets
   ========================================================================= */
(function(){
  const BOAT_KITS = {
    yellow_duck: {
      id:'yellow_duck', name:'클래식 노란 오리배', icon:'🦆',
      sub:'노란 오리 선체 · 오렌지 부리 · 레드 수차',
      hull:'#ffd426', trim:'#ff6b2b', wing:'#fffdf7', seat:'#0284c7',
      jersey:'#fffdf7', accent:'#ff542e', stripe2:'#0095e8', helmet:'#ffd426',
      wheel:'#ef4444', bowType:'duck'
    },
    white_swan: {
      id:'white_swan', name:'우아한 백조 보트', icon:'🦢',
      sub:'순백 백조 목 · 골드 왕관 · 스카이블루 트림',
      hull:'#f8fafc', trim:'#f97316', wing:'#bae6fd', seat:'#0ea5e9',
      jersey:'#fffdf7', accent:'#0095e8', stripe2:'#38bdf8', helmet:'#fffdf7',
      wheel:'#38bdf8', bowType:'swan'
    },
    pink_flamingo: {
      id:'pink_flamingo', name:'핑크 플라밍고 보트', icon:'🦩',
      sub:'핫핑크 플라밍고 · 옐로 시트 · 트로피컬 킷',
      hull:'#ff5da2', trim:'#fbcfe8', wing:'#fff1f2', seat:'#facc15',
      jersey:'#ff4d94', accent:'#fffdf7', stripe2:'#fde047', helmet:'#fde047',
      wheel:'#facc15', bowType:'flamingo'
    },
    blue_dolphin: {
      id:'blue_dolphin', name:'아쿠아 돌고래 보트', icon:'🐬',
      sub:'코발트·시안 유선형 돌고래 · 민트 배면',
      hull:'#0ea5e9', trim:'#e0f2fe', wing:'#38bdf8', seat:'#1e3a8a',
      jersey:'#00a8f0', accent:'#fde047', stripe2:'#fffdf7', helmet:'#22d3ee',
      wheel:'#22d3ee', bowType:'dolphin'
    },
    green_dino: {
      id:'green_dino', name:'리틀 디노 보트', icon:'🦖',
      sub:'귀여운 에메랄드 아기공룡 · 옐로 등돌기',
      hull:'#22c55e', trim:'#fde047', wing:'#86efac', seat:'#f97316',
      jersey:'#18c96c', accent:'#fde047', stripe2:'#ff6b2b', helmet:'#22c55e',
      wheel:'#f97316', bowType:'dino'
    },
    king_duck: {
      id:'king_duck', name:'골든 킹덕 보트', icon:'👑',
      sub:'로열 골드 오리배 · 미니 왕관 · 크림슨 망토',
      hull:'#f59e0b', trim:'#dc2626', wing:'#fef08a', seat:'#991b1b',
      jersey:'#ffd426', accent:'#dc2626', stripe2:'#162036', helmet:'#f59e0b',
      wheel:'#dc2626', bowType:'king_duck'
    }
  };

  const BOAT_KIT_LIST = Object.values(BOAT_KITS);

  function getBoatKit(id){
    return BOAT_KITS[id] || BOAT_KITS.yellow_duck;
  }

  let _flumeOutlineMat = null;
  function mkToon(THREE, color, texToonGrad, extra){
    const pbr = (typeof window !== 'undefined' && window.FUNRIDE_PBR) ? window.FUNRIDE_PBR : null;
    const ex = extra || {};
    const opts = {
      color,
      roughness: ex.roughness !== undefined ? ex.roughness : 0.62,
      metalness: ex.metalness !== undefined ? ex.metalness : 0.04,
      envMap: pbr ? pbr.envMapOutdoor : null,
      envMapIntensity: ex.envMapIntensity !== undefined ? ex.envMapIntensity : 0.32
    };
    if (ex.map) opts.map = ex.map;
    if (ex.normalMap){ opts.normalMap = ex.normalMap; opts.normalScale = ex.normalScale || new THREE.Vector2(1.0, 1.0); }
    if (ex.side !== undefined) opts.side = ex.side;
    if (ex.transparent) opts.transparent = true;
    if (ex.opacity !== undefined) opts.opacity = ex.opacity;
    const m = new THREE.MeshStandardMaterial(opts);
    if (ex.pat) m.userData.pat = 1;
    return m;
  }

  function addOutline(THREE, mesh, sx=1.06, sy=1.04, sz=1.06){
    return null;   // v21: film look, no ink shell
    if (!_flumeOutlineMat){
      _flumeOutlineMat = new THREE.MeshBasicMaterial({ color:'#121826', side:THREE.BackSide });
    }
    const sh = new THREE.Mesh(mesh.geometry, _flumeOutlineMat);
    sh.scale.set(sx, sy, sz);
    sh.userData.noShadow = true;
    mesh.add(sh);
    return sh;
  }

  function makeCurvedTube(THREE, ptsArr, rad, segs, radSegs, mat, outline=true){
    const pts = ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, segs || 12, rad, radSegs || 8, false);
    const m = new THREE.Mesh(geo, mat);
    if (outline) addOutline(THREE, m, 1.09, 1.03, 1.09);
    return m;
  }

  function makeSphere(THREE, r, seg, mat, outline=true){
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 12, Math.max(8, (seg || 12) - 2)), mat);
    if (outline) addOutline(THREE, m, 1.06, 1.06, 1.06);
    return m;
  }

  function addCuteEyes(THREE, parent, xOff, yOff, zOff, r, irisHex='#141824'){
    window.FUNRIDE_ACTOR.addEyes(parent, xOff, yOff, zOff, r, irisHex);
  }

  let _flumeTimberMaps = null, _flumeBasaltMaps = null;
  function getFlumeTimberMaps(THREE){
    if (_flumeTimberMaps) return _flumeTimberMaps;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), GFX = window.FUNRIDE_GFX;
    const im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const u = x / S, v = y / S;
      const g1 = GFX ? GFX.fbm(u * 1.4, v * 0.25, 10, 4, 29) : 0.5;
      const g2 = GFX ? GFX.fbm(u * 4.0, v * 0.5, 16, 2, 73) : 0.5;
      const k = 0.45 + g1 * 0.45 + g2 * 0.20;
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, Math.round(118 * k));
      d[i + 1] = Math.min(255, Math.round(86 * k));
      d[i + 2] = Math.min(255, Math.round(58 * k));
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 4); map.anisotropy = 8;
    const norm = GFX && GFX.bumpToNormal ? GFX.bumpToNormal(map) : null;
    _flumeTimberMaps = { map, norm };
    return _flumeTimberMaps;
  }
  function getFlumeBasaltMaps(THREE){
    if (_flumeBasaltMaps) return _flumeBasaltMaps;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), GFX = window.FUNRIDE_GFX;
    const im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const u = x / S, v = y / S;
      const rock = GFX ? GFX.fbm(u, v, 8, 4, 151) : 0.5;
      const crag = GFX ? Math.abs(GFX.fbm(u, v, 14, 3, 211) * 2 - 1) : 0.5;
      const moss = rock > 0.58 ? (rock - 0.58) * 1.4 : 0;
      const k = 0.42 + rock * 0.40 + crag * 0.25;
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, Math.round((92 - moss * 34) * k));
      d[i + 1] = Math.min(255, Math.round((88 + moss * 26) * k));
      d[i + 2] = Math.min(255, Math.round((82 - moss * 36) * k));
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 3); map.anisotropy = 8;
    const norm = GFX && GFX.bumpToNormal ? GFX.bumpToNormal(map) : null;
    _flumeBasaltMaps = { map, norm };
    return _flumeBasaltMaps;
  }
  let _texWake = null, _texFoam = null;
  function ensureFxTextures(THREE){
    if (!_texFoam){
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(64, 64, 6, 64, 64, 58);
      rg.addColorStop(0.0, 'rgba(255,255,255,0.94)');
      rg.addColorStop(0.4, 'rgba(218,248,255,0.62)');
      rg.addColorStop(0.8, 'rgba(148,228,250,0.16)');
      rg.addColorStop(1.0, 'rgba(148,228,250,0.0)');
      g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
      _texFoam = new THREE.CanvasTexture(c);
    }
    if (!_texWake){
      const c = document.createElement('canvas');
      c.width = 256; c.height = 512;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 256, 512);
      for (const s of [-1, 1]){
        const gr = g.createLinearGradient(0, 10, 0, 500);
        gr.addColorStop(0.00, 'rgba(255,255,255,0.0)');
        gr.addColorStop(0.10, 'rgba(255,255,255,0.68)');
        gr.addColorStop(0.48, 'rgba(204,244,255,0.36)');
        gr.addColorStop(1.00, 'rgba(160,228,250,0.0)');
        g.strokeStyle = gr;
        g.lineCap = 'round';
        g.lineWidth = 26;
        g.beginPath();
        g.moveTo(128 + s * 22, 18);
        g.quadraticCurveTo(128 + s * 68, 210, 128 + s * 116, 495);
        g.stroke();
      }
      const cg = g.createLinearGradient(0, 0, 0, 340);
      cg.addColorStop(0.00, 'rgba(255,255,255,0.0)');
      cg.addColorStop(0.14, 'rgba(255,255,255,0.60)');
      cg.addColorStop(0.55, 'rgba(204,244,255,0.24)');
      cg.addColorStop(1.00, 'rgba(204,244,255,0.0)');
      g.fillStyle = cg;
      g.beginPath(); g.ellipse(128, 120, 34, 130, 0, 0, Math.PI * 2); g.fill();
      _texWake = new THREE.CanvasTexture(c);
    }
  }

  const _jerseyCache = {};
  function getBoatRiderJerseyTex(THREE, kit){
    const key = `${kit.jersey}|${kit.accent}|${kit.stripe2}`;
    if (_jerseyCache[key]) return _jerseyCache[key];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const ink = '#141b2d';
    g.fillStyle = kit.jersey || '#fffdf7';
    g.fillRect(0, 0, 256, 256);
    const drawBand = (y, bh, col) => {
      g.fillStyle = col; g.fillRect(0, y, 256, bh);
      g.fillStyle = ink; g.fillRect(0, y, 256, 3); g.fillRect(0, y + bh - 3, 256, 3);
    };
    drawBand(60, 36, kit.accent || '#ff542e');
    drawBand(112, 34, kit.stripe2 || '#0095e8');
    drawBand(160, 30, kit.accent || '#ff542e');
    g.fillStyle = '#0e172a'; g.fillRect(0, 212, 256, 44);
    g.fillStyle = 'rgba(20,27,45,.45)';
    g.fillRect(126, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    _jerseyCache[key] = tex;
    return tex;
  }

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
    const minD = Math.abs(L1 - L2) + 0.05;
    const dc = Math.max(minD, Math.min(maxD, d));
    const ux = dx / d, uy = dy / d, uz = dz / d;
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

  /* Seat, tiller, crankset and the pedalling pilot: shared by the duck boats and the mine carts */
  function buildSeatedPilot(kit, skinHex, THREE, texToonGrad, boatGroup){
    const mTrim   = mkToon(THREE, kit.trim   || '#d95826', texToonGrad, { roughness:0.26, metalness:0.04 });
    const mSeat   = mkToon(THREE, kit.seat   || '#145a8a', texToonGrad, { roughness:0.44, metalness:0.02 });
    const mDark   = mkToon(THREE, '#1b222e', texToonGrad, { roughness:0.48, metalness:0.12 });
    const mMetal  = mkToon(THREE, '#cfd6de', texToonGrad, { roughness:0.18, metalness:0.90 });

    // 1C. Open Cockpit Cushioned Seat + Steering Handlebar Column + Front Pedal Crankset
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.48), mSeat);
    seatBase.position.set(0, 0.32, 0.24);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.10), mSeat);
    seatBack.position.set(0, 0.52, 0.48);
    seatBack.rotation.x = -0.24;
    addOutline(THREE, seatBack, 1.04, 1.05, 1.12);
    boatGroup.add(seatBase, seatBack);

    // Steering Column & Handlebar Tiller in front of rider
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.58, 8), mDark);
    stem.position.set(0, 0.56, -0.44);
    stem.rotation.x = -0.24;
    const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.52, 8), mDark);
    hBar.rotation.z = Math.PI / 2;
    hBar.position.set(0, 0.84, -0.36);
    for (const s of [-1, 1]){
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8), mTrim);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(s * 0.22, 0.84, -0.36);
      boatGroup.add(grip);
    }
    boatGroup.add(stem, hBar);

    // Front Recumbent Crankset inside cockpit (at y = 0.40, z = -0.48!)
    const crankPivot = new THREE.Group();
    crankPivot.position.set(0, 0.40, -0.48);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8), mMetal);
    axle.rotation.z = Math.PI / 2;
    const cArmL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.032), mDark);
    cArmL.position.set(-0.12, 0.08, 0);
    const cArmR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.032), mDark);
    cArmR.position.set(0.12, -0.08, 0);
    crankPivot.add(axle, cArmL, cArmR);
    boatGroup.add(crankPivot);

    const pedalL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.11), mDark);
    const pedalR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.11), mDark);
    boatGroup.add(pedalL, pedalR);

    // 1E. SEATED CARTOON SPORTS RIDER INSIDE THE DUCK BOAT (2-Bone IK Recumbent Pedaling!)
    const riderGroup = new THREE.Group();
    boatGroup.add(riderGroup);

    const jTex = getBoatRiderJerseyTex(THREE, kit);
    const mJersey = mkToon(THREE, '#ffffff', texToonGrad, { map:jTex });
    const mSleeve = mkToon(THREE, kit.accent || '#ff542e', texToonGrad);
    const mShorts = mkToon(THREE, '#0e172a', texToonGrad);
    const mSkin   = mkToon(THREE, skinHex || '#f5bc92', texToonGrad);
    const mHelm   = mkToon(THREE, kit.helmet || '#ffd426', texToonGrad);
    const mVisor  = new THREE.MeshPhongMaterial({ color:'#0088ee', shininess:180, specular:'#d8f6ff' });
    const mShoe   = mkToon(THREE, '#141b2d', texToonGrad);
    const mSock   = mkToon(THREE, '#fffef8', texToonGrad);
    const mGrip   = mkToon(THREE, kit.stripe2 || '#facc15', texToonGrad);

    const pelvis = makeSphere(THREE, 0.155, 11, mShorts, true);
    pelvis.scale.set(1.14, 0.72, 1.02);
    pelvis.position.set(0, 0.44, 0.24);
    riderGroup.add(pelvis);

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.46, 0.26);
    torsoPivot.rotation.x = -0.14; // Comfortable upright-slightly-reclined duck boat seat posture!
    riderGroup.add(torsoPivot);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.26, 12), mJersey);
    waist.scale.set(1.08, 1, 0.76);
    waist.position.set(0, 0.15, 0);
    addOutline(THREE, waist, 1.06, 1.01, 1.08);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.180, 0.152, 0.28, 12), mJersey);
    chest.scale.set(1.10, 1, 0.76);
    chest.position.set(0, 0.39, 0);
    addOutline(THREE, chest, 1.06, 1.01, 1.08);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.05, 10), mSleeve);
    collar.position.set(0, 0.54, 0);
    torsoPivot.add(waist, chest, collar);

    for (const s of [-1, 1]){
      const sh = makeSphere(THREE, 0.075, 10, mSleeve, true);
      sh.position.set(s * 0.195, 0.49, 0.0);
      torsoPivot.add(sh);
    }

    // Rider Head + Sporty Adventure Cap/Helmet + Mirror Sunglasses
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.62, -0.01);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.09, 8), mSkin);
    neck.position.set(0, -0.03, 0);
    const head = makeSphere(THREE, 0.112, 12, mSkin, true);
    head.scale.set(0.94, 1.02, 1.02);
    head.position.set(0, 0.055, 0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.126, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), mHelm);
    cap.scale.set(0.98, 0.92, 1.16);
    cap.position.set(0, 0.075, 0);
    addOutline(THREE, cap, 1.07, 1.07, 1.06);
    const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.020, 0.11), mSleeve);
    capBrim.position.set(0, 0.088, -0.14);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.046, 0.062), mVisor);
    shades.position.set(0, 0.052, -0.095);
    headPivot.add(neck, head, cap, capBrim, shades);
    torsoPivot.add(headPivot);

    // 2-Bone IK Seated Arms gripping steering handlebar
    function makeArm(side){
      const upper = new THREE.Group();
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 0.52, 8), mSleeve);
      sl.position.y = -0.24; addOutline(THREE, sl, 1.12, 1.01, 1.12);
      const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.44, 8), mSkin);
      sk.position.y = 0.26; addOutline(THREE, sk, 1.12, 1.01, 1.12);
      upper.add(sl, sk);
      const elbow = makeSphere(THREE, 0.038, 8, mSkin, true);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.038, 1.0, 8), mSkin);
      addOutline(THREE, forearm, 1.12, 1.01, 1.12);
      const hand = makeSphere(THREE, 0.040, 8, mDark, false);
      riderGroup.add(upper, elbow, forearm, hand);
      return { upper, elbow, forearm, hand, side };
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // 2-Bone IK Muscular Recumbent Pedaling Legs (clearly pumping up & down inside open cockpit!)
    function makeLeg(side){
      const thigh = new THREE.Group();
      const tShort = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.076, 0.68, 10), mShorts);
      tShort.position.y = -0.16; addOutline(THREE, tShort, 1.08, 1.01, 1.08);
      const tGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.063, 0.09, 10), mGrip);
      tGrip.position.y = 0.21;
      const tSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.060, 0.26, 10), mSkin);
      tSkin.position.y = 0.37; addOutline(THREE, tSkin, 1.09, 1.01, 1.09);
      thigh.add(tShort, tGrip, tSkin);

      const knee = makeSphere(THREE, 0.054, 9, mSkin, true);
      const calf = new THREE.Group();
      const cSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.052, 0.66, 9), mSkin);
      cSkin.position.y = -0.17; addOutline(THREE, cSkin, 1.10, 1.01, 1.10);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.34, 9), mSock);
      sock.position.y = 0.33; addOutline(THREE, sock, 1.10, 1.01, 1.10);
      calf.add(cSkin, sock);

      const shoe = makeSphere(THREE, 0.058, 9, mShoe, true);
      shoe.scale.set(0.85, 0.65, 1.85);
      riderGroup.add(thigh, knee, calf, shoe);
      return { thigh, knee, calf, shoe, side };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    return { riderGroup, torsoPivot, headPivot, armL, armR, legL, legR, crankPivot, pedalL, pedalR };
  }

  /* =========================================================================
     1. BUILD OPEN-TOP CUTE DUCK / ANIMAL PEDAL BOAT + SEATED IK CYCLIST!
     ========================================================================= */
  function buildBoatRig(kit, skinHex, THREE, texToonGrad, texShadow){
    ensureFxTextures(THREE);
    const root = new THREE.Group();
    const boatGroup = new THREE.Group();
    root.add(boatGroup);

    const mHull   = mkToon(THREE, kit.hull   || '#e8be24', texToonGrad, { roughness:0.20, metalness:0.06 });
    const mTrim   = mkToon(THREE, kit.trim   || '#d95826', texToonGrad, { roughness:0.26, metalness:0.04 });
    const mWing   = mkToon(THREE, kit.wing   || '#f4f2ec', texToonGrad, { roughness:0.24, metalness:0.04 });
    const mSeat   = mkToon(THREE, kit.seat   || '#145a8a', texToonGrad, { roughness:0.44, metalness:0.02 });
    const mWheel  = mkToon(THREE, kit.wheel  || '#c9342c', texToonGrad, { roughness:0.28, metalness:0.08 });
    const mDark   = mkToon(THREE, '#1b222e', texToonGrad, { roughness:0.48, metalness:0.12 });
    const mMetal  = mkToon(THREE, '#cfd6de', texToonGrad, { roughness:0.18, metalness:0.90 });
    const mGold   = mkToon(THREE, '#d9b438', texToonGrad, { roughness:0.22, metalness:0.82 });
    const mWhite  = mkToon(THREE, '#f2f4f6', texToonGrad, { roughness:0.24, metalness:0.04 });

    // 1A. Open-Top Sculpted Rounded Boat Hull (Low-Profile Gunwales so Rider is 100% Visible!)
    const hullFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.24, 16), mHull);
    hullFloor.scale.set(1.02, 1.0, 1.65);
    hullFloor.position.set(0, 0.16, 0.04);
    addOutline(THREE, hullFloor, 1.04, 1.08, 1.03);
    boatGroup.add(hullFloor);

    // Curved Raised Side Pontoons / Gunwales framing the open cockpit
    for (const s of [-1, 1]){
      const gunwale = makeCurvedTube(
        THREE,
        [[s*0.44, 0.34, -0.96], [s*0.64, 0.42, -0.32], [s*0.62, 0.44, 0.40], [s*0.46, 0.42, 0.96]],
        0.135, 14, 9, mHull, true
      );
      boatGroup.add(gunwale);

      // Playful Sculpted Side Wing Panel on Outer Hull
      const wing = makeSphere(THREE, 0.28, 10, mWing, true);
      wing.scale.set(0.32, 0.72, 1.95);
      wing.position.set(s * 0.70, 0.38, 0.14);
      wing.rotation.z = -s * 0.18;
      boatGroup.add(wing);

      // Vibrant Waterline Bumper Stripe
      const bump = makeCurvedTube(
        THREE,
        [[s*0.46, 0.22, -0.94], [s*0.66, 0.22, -0.20], [s*0.64, 0.22, 0.46], [s*0.48, 0.22, 0.94]],
        0.045, 10, 6, mTrim, false
      );
      boatGroup.add(bump);
    }

    // Front Bow Deck & Cute Rear Duck Tail-Lip (Low enough to keep rider back completely visible!)
    const bowCap = makeSphere(THREE, 0.56, 12, mHull, true);
    bowCap.scale.set(0.95, 0.54, 0.96);
    bowCap.position.set(0, 0.34, -0.82);
    boatGroup.add(bowCap);

    const tailLip = makeSphere(THREE, 0.36, 10, mHull, true);
    tailLip.scale.set(1.20, 0.56, 0.85);
    tailLip.position.set(0, 0.44, 0.96);
    tailLip.rotation.x = 0.26;
    boatGroup.add(tailLip);

    // 1B. Sculpted Front Bow Character Head (6 Distinct Cute Animal Designs!)
    const bowHead = new THREE.Group();
    bowHead.position.set(0, 0.52, -1.04);
    boatGroup.add(bowHead);
    const bt = kit.bowType || 'duck';

    if (bt === 'swan' || bt === 'flamingo'){
      // Graceful S-curved tall neck + cute head + beak!
      const isSwan = (bt === 'swan');
      const neck = makeCurvedTube(
        THREE,
        [[0, -0.05, 0.14], [0, 0.32, 0.02], [0, 0.72, -0.14], [0, 0.94, -0.06]],
        0.105, 12, 9, mHull, true
      );
      const hd = makeSphere(THREE, 0.165, 11, mHull, true);
      hd.scale.set(0.90, 0.88, 1.18);
      hd.position.set(0, 0.96, -0.12);
      const beak = makeSphere(THREE, 0.095, 9, isSwan ? mTrim : mDark, true);
      beak.scale.set(0.82, 0.52, 1.48);
      beak.position.set(0, 0.92, -0.34);
      beak.rotation.x = isSwan ? 0.12 : 0.45;
      addCuteEyes(THREE, bowHead, 0.12, 1.00, -0.22, 0.038);
      bowHead.add(neck, hd, beak);
      if (isSwan){
        const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.10, 6), mGold);
        cr.position.set(0, 1.14, -0.10);
        addOutline(THREE, cr, 1.10, 1.08, 1.10);
        bowHead.add(cr);
      }
    } else if (bt === 'dolphin'){
      // Sleek streamlined playful dolphin bow + dorsal crest!
      const dHead = makeSphere(THREE, 0.30, 12, mHull, true);
      dHead.scale.set(0.88, 0.85, 1.45);
      dHead.position.set(0, 0.24, -0.08);
      const rostrum = makeSphere(THREE, 0.14, 10, mHull, true);
      rostrum.scale.set(0.90, 0.56, 1.85);
      rostrum.position.set(0, 0.14, -0.52);
      const belly = makeSphere(THREE, 0.25, 10, mTrim, false);
      belly.scale.set(0.82, 0.55, 1.38);
      belly.position.set(0, 0.08, -0.10);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), mHull);
      fin.scale.set(0.35, 1, 1.25);
      fin.rotation.x = 0.45;
      fin.position.set(0, 0.56, 0.08);
      addCuteEyes(THREE, bowHead, 0.22, 0.28, -0.28, 0.044);
      bowHead.add(dHead, rostrum, belly, fin);
    } else if (bt === 'dino'){
      // Cute Baby T-Rex / Dino Boat Bow with Sunny Yellow Crest Spikes!
      const neck = makeCurvedTube(THREE, [[0,-0.04,0.12], [0,0.28,-0.02], [0,0.56,-0.08]], 0.155, 8, 9, mHull, true);
      const hd = makeSphere(THREE, 0.24, 11, mHull, true);
      hd.scale.set(0.92, 0.88, 1.38);
      hd.position.set(0, 0.62, -0.22);
      const snout = makeSphere(THREE, 0.17, 10, mWing, true);
      snout.scale.set(0.90, 0.72, 1.15);
      snout.position.set(0, 0.54, -0.44);
      for (let i = 0; i < 4; i++){
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 5), mTrim);
        sp.position.set(0, 0.78 - i * 0.14, -0.14 + i * 0.11);
        sp.rotation.x = 0.55;
        bowHead.add(sp);
      }
      addCuteEyes(THREE, bowHead, 0.18, 0.70, -0.34, 0.046);
      bowHead.add(neck, hd, snout);
    } else {
      // Classic Rubber Duck & Golden King Duck Bow!
      const neck = makeCurvedTube(THREE, [[0,-0.04,0.14], [0,0.26,0.04], [0,0.54,-0.04]], 0.155, 8, 9, mHull, true);
      const hd = makeSphere(THREE, 0.26, 12, mHull, true);
      hd.scale.set(0.96, 0.94, 1.06);
      hd.position.set(0, 0.64, -0.08);
      // Iconic wide orange duck bill!
      const bill = makeSphere(THREE, 0.14, 10, mTrim, true);
      bill.scale.set(1.22, 0.44, 1.48);
      bill.position.set(0, 0.58, -0.36);
      // Cute top duck hair tuft (or Royal Crown for King Duck!)
      if (bt === 'king_duck'){
        const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.16, 7), mGold);
        cr.position.set(0, 0.92, -0.06);
        addOutline(THREE, cr, 1.08, 1.06, 1.08);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 6), mTrim);
        gem.position.set(0, 0.93, -0.18);
        bowHead.add(cr, gem);
      } else {
        const tuft = makeSphere(THREE, 0.085, 8, mHull, true);
        tuft.scale.set(0.65, 1.35, 1.15);
        tuft.position.set(0, 0.90, -0.04);
        tuft.rotation.x = 0.35;
        bowHead.add(tuft);
      }
      addCuteEyes(THREE, bowHead, 0.185, 0.70, -0.26, 0.048);
      bowHead.add(neck, hd, bill);
    }

    // 1D. Spinning Rear Water-Paddle Wheel (물레방아 수차!)
    const paddleWheel = new THREE.Group();
    paddleWheel.position.set(0, 0.34, 1.18);
    const wHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 10), mMetal);
    wHub.rotation.z = Math.PI / 2;
    paddleWheel.add(wHub);
    for (const s of [-1, 1]){
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 6, 16), mWhite);
      rim.rotation.y = Math.PI / 2;
      rim.position.x = s * 0.28;
      paddleWheel.add(rim);
    }
    for (let k = 0; k < 6; k++){
      const ang = (k / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.036), k % 2 === 0 ? mWheel : mWhite);
      blade.position.set(0, Math.sin(ang) * 0.30, Math.cos(ang) * 0.30);
      blade.rotation.x = -ang;
      addOutline(THREE, blade, 1.03, 1.08, 1.15);
      paddleWheel.add(blade);
    }
    boatGroup.add(paddleWheel);

    const pilot = buildSeatedPilot(kit, skinHex, THREE, texToonGrad, boatGroup);

    // 1F. V-Wake Foam + Rear Paddle Splash Drops + Fever Turbo Water-Jets + Giant Drop Splashdown Plume!
    const wakePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 5.2),
      new THREE.MeshBasicMaterial({ map:_texWake, transparent:true, opacity:0.65, side:THREE.DoubleSide, depthWrite:false })
    );
    wakePlane.rotation.x = -Math.PI / 2;
    wakePlane.position.set(0, 0.04, 3.1);
    wakePlane.userData.noShadow = true;
    root.add(wakePlane);

    const dropGeo = new THREE.SphereGeometry(0.075, 6, 5);
    const wheelSpray = [];
    for (let i = 0; i < 10; i++){
      const m = new THREE.Mesh(dropGeo, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffffff' : '#bae6fd', transparent:true, opacity:0, depthWrite:false }));
      m.visible = false;
      m.userData = { noShadow:true, phaseOff: i / 10, side: (i % 2 === 0 ? -1 : 1) };
      root.add(m);
      wheelSpray.push(m);
    }

    // Twin Fever Turbo Water-Jet Cones shooting from rear!
    const turboJets = [];
    const jetGeo = new THREE.ConeGeometry(0.24, 2.2, 8, 1, true);
    jetGeo.rotateX(Math.PI / 2);
    for (const s of [-1, 1]){
      const jm = new THREE.Mesh(jetGeo, new THREE.MeshBasicMaterial({ color:'#38bdf8', transparent:true, opacity:0.62, side:THREE.DoubleSide, depthWrite:false }));
      jm.position.set(s * 0.34, 0.34, 2.2);
      jm.visible = false;
      jm.userData.noShadow = true;
      boatGroup.add(jm);
      turboJets.push(jm);
    }

    // Giant Water-Slide Splashdown Ring & Plume Burst
    const splashRing = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ map:_texFoam, color:'#eefaff', transparent:true, opacity:0, side:THREE.DoubleSide, depthWrite:false })
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(0, 0.08, 0);
    splashRing.visible = false;
    splashRing.userData.noShadow = true;
    root.add(splashRing);

    const plumeGeo = new THREE.SphereGeometry(0.18, 7, 6);
    const splashDrops = [];
    for (let i = 0; i < 16; i++){
      const ang = (i / 16) * Math.PI * 2 + (i % 3) * 0.14;
      const dm = new THREE.Mesh(plumeGeo, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffffff' : '#bae6fd', transparent:true, opacity:0, depthWrite:false }));
      dm.visible = false;
      dm.userData = { noShadow:true, ang, radSpd: 1.05 + (i % 4) * 0.42, peakH: 1.85 + (i % 3) * 0.72 };
      root.add(dm);
      splashDrops.push(dm);
    }

    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.28, 28),
      new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:0.72, side:THREE.DoubleSide, depthWrite:false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.06, 0.05);
    auraRing.visible = false;
    auraRing.userData.noShadow = true;
    root.add(auraRing);

    return {
      root, boatGroup, ...pilot,
      paddleWheel, wakePlane, wheelSpray, turboJets,
      splashRing, splashDrops, auraRing,
      isDuckBoat: true, pitchSmooth: 0, splashT: 0, bobPhase: Math.random() * 6.28
    };
  }

  // v21: soft vinyl boat + one-piece skinned pilot (human.js); IK below still drives the pedals
  function createDuckBoatRider3D(kit, skinHex, THREE, texToonGrad, texShadow){
    const H = window.FUNRIDE_HUMAN;
    const colors = H.kitColors({ jersey:kit.jersey, accent:kit.accent, stripe2:kit.stripe2, helmet:kit.helmet, skinHex });
    const rig = window.FUNRIDE_ACTOR.instance('boat_' + kit.id, () => H.dressPilot(buildBoatRig(kit, skinHex, THREE, texToonGrad, texShadow), p => {
      for (let i = 0; i < 3; i++) animateDuckBoat3D(p, { v:0, rpm:0, phase:Math.PI * 0.5, me:false }, 0.016, 0, 0, 0, false, false, THREE);
      p.boatGroup.position.set(0, 0, 0); p.boatGroup.rotation.set(0, 0, 0);
    }), colors);
    rig.bobPhase = Math.random() * 6.28;
    return rig;
  }

  function triggerBoatSplash(mObj){
    if (mObj) mObj.splashT = 0.001;
  }

  function drivePilot(mObj, ph, moving, curveVal, isDrop, grade, THREE){
    // 3. Drive Seated Rider Torso Sway, Head Look & 2-Bone IK Recumbent Pedaling Legs!
    const hipY = 0.45, hipZ = 0.24;
    const crY = 0.40, crZ = -0.48, crR = 0.155;
    const pLY = crY + Math.cos(ph) * crR, pLZ = crZ - Math.sin(ph) * crR;
    const pRY = crY - Math.cos(ph) * crR, pRZ = crZ + Math.sin(ph) * crR;
    mObj.pedalL.position.set(-0.145, pLY, pLZ);
    mObj.pedalR.position.set( 0.145, pRY, pRZ);

    // Subtle upper-body rocking & curve lean while pedaling hard
    mObj.torsoPivot.rotation.z = Math.sin(ph) * 0.045 * moving - curveVal * 0.22;
    mObj.torsoPivot.rotation.x = -0.14 + (isDrop ? -0.14 : (grade >= 4 ? 0.12 : 0));
    mObj.headPivot.rotation.y = Math.max(-0.35, Math.min(0.35, -curveVal * 0.55));
    mObj.headPivot.rotation.x = isDrop ? 0.15 : 0.04;

    // 2-Bone IK Legs (hip -> raised knee -> pedal foot!)
    const driveBoatLeg = (leg, px, py, pz) => {
      const hx = leg.side * 0.125;
      const ik = solve2BoneIK(hx, hipY, hipZ, px, py + 0.04, pz, 0.42, 0.40, leg.side * 0.12, 1.0, -0.18);
      alignLimb(THREE, leg.thigh, hx, hipY, hipZ, ik.ex, ik.ey, ik.ez);
      leg.knee.position.set(ik.ex, ik.ey, ik.ez);
      alignLimb(THREE, leg.calf, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
      leg.shoe.position.set(ik.hx, ik.hy, ik.hz - 0.04);
    };
    driveBoatLeg(mObj.legL, -0.145, pLY, pLZ);
    driveBoatLeg(mObj.legR,  0.145, pRY, pRZ);

    // 2-Bone IK Arms (shoulder -> elbow -> steering bar grips!)
    const driveBoatArm = (arm) => {
      const s = arm.side;
      const sx = s * 0.195 + mObj.torsoPivot.rotation.z * 0.35;
      const sy = 0.94, sz = 0.19 + mObj.torsoPivot.rotation.x * 0.28;
      const gx = s * 0.22, gy = 0.84, gz = -0.36;
      const ik = solve2BoneIK(sx, sy, sz, gx, gy, gz, 0.30, 0.30, s * 0.92, -0.58, 0.24);   // elbows clear of the rising knees
      alignLimb(THREE, arm.upper, sx, sy, sz, ik.ex, ik.ey, ik.ez);
      arm.elbow.position.set(ik.ex, ik.ey, ik.ez);
      alignLimb(THREE, arm.forearm, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
      arm.hand.position.set(ik.hx, ik.hy, ik.hz);
    };
    driveBoatArm(mObj.armL);
    driveBoatArm(mObj.armR);
  }

  /* Rest pose the skinned body is sculpted in: both legs reach forward and both elbows flare out.
     (In a pedalling pose the raised right knee sits so close to the elbow that the two limbs melt into one skin.) */
  function restPilot(mObj, THREE){
    for (const leg of [mObj.legL, mObj.legR]){
      const hx = leg.side * 0.125, ik = solve2BoneIK(hx, 0.45, 0.24, leg.side * 0.145, 0.38, -0.50, 0.42, 0.40, leg.side * 0.12, 1.0, -0.18);
      alignLimb(THREE, leg.thigh, hx, 0.45, 0.24, ik.ex, ik.ey, ik.ez);
      leg.knee.position.set(ik.ex, ik.ey, ik.ez);
      alignLimb(THREE, leg.calf, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
      leg.shoe.position.set(ik.hx, ik.hy, ik.hz - 0.04);
    }
    for (const arm of [mObj.armL, mObj.armR]){
      const s = arm.side, ik = solve2BoneIK(s * 0.195, 0.94, 0.19 + mObj.torsoPivot.rotation.x * 0.28, s * 0.24, 0.86, -0.34, 0.30, 0.30, s, 0.10, 0.10);
      alignLimb(THREE, arm.upper, s * 0.195, 0.94, 0.19 + mObj.torsoPivot.rotation.x * 0.28, ik.ex, ik.ey, ik.ez);
      arm.elbow.position.set(ik.ex, ik.ey, ik.ez);
      alignLimb(THREE, arm.forearm, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
      arm.hand.position.set(ik.hx, ik.hy, ik.hz);
    }
  }

  function animateDuckBoat3D(mObj, r, dt, grade, curveVal, nowS, isDuelTarget, feverActive, THREE){
    const rpm = r.rpm || 0;
    const spd = r.v || 0;
    const moving = Math.min(1, spd / 2.6);
    const ph = r.phase || 0;
    const isDrop = (grade <= -4.5);

    // 1. Buoyant Boat Bobbing, Curve Roll & Drop Pitch!
    const bob = Math.sin(nowS * (2.6 + moving * 2.2) + mObj.bobPhase) * (0.045 + (isDrop ? 0.035 : 0));
    const rollT = Math.max(-0.24, Math.min(0.24, -curveVal * 0.55)) + Math.sin(nowS * 2.1 + mObj.bobPhase) * 0.025;
    mObj.boatGroup.position.y = bob;
    mObj.boatGroup.rotation.z += (rollT - mObj.boatGroup.rotation.z) * Math.min(1, dt * 8);
    mObj.boatGroup.rotation.x = isDrop ? -0.06 : Math.sin(nowS * 3.1 + mObj.bobPhase) * 0.024;

    // 2. Spin Crankset & Rear Paddle Wheel strictly proportional to RPM!
    mObj.crankPivot.rotation.x = -ph;
    mObj.paddleWheel.rotation.x = -ph * 1.15;

    drivePilot(mObj, ph, moving, curveVal, isDrop, grade, THREE);

    // 4. V-Wake Foam & Rear Paddle Wheel Spray Drops
    if (mObj.wakePlane){
      mObj.wakePlane.visible = moving > 0.06;
      if (mObj.wakePlane.visible){
        const pulse = 1 + Math.sin(nowS * 10 + mObj.bobPhase) * 0.06;
        mObj.wakePlane.scale.set((0.85 + (isDrop ? 0.38 : 0)) * pulse, 1, 0.85 + moving * 0.45);
        mObj.wakePlane.material.opacity = (0.38 + (isDrop ? 0.32 : 0.22)) * moving;
      }
    }
    // v21: paddle-wheel spray, bow splash and landing plume (GPU particles)
    const FX = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.FX;
    if (FX && dt > 0 && mObj.root.visible && mObj.root.position.z > -34 && mObj.root.position.z < 6){
      const n = rate => { const f = rate * dt; return (f | 0) + (Math.random() < f - (f | 0) ? 1 : 0); };
      if (moving > 0.08){
        const side = Math.random() < 0.5 ? -1 : 1;
        FX.spray(mObj.root, side * 0.22, 0.36, 1.42, n(46 * moving * (0.5 + rpm / 110) * (isDrop ? 1.8 : 1)), 2.0 + rpm / 90 + (isDrop ? 1.2 : 0), 0.6, 1.1);
        FX.spray(mObj.root, side * 0.62, 0.10, -0.62, n(12 * moving * (isDrop ? 6 : 1)), isDrop ? 2.6 : 0.9, isDrop ? 1.5 : 0.7, 1.2);
      }
      if (mObj.splashT > 0 && !mObj.splashDone){ mObj.splashDone = true; FX.burst(mObj.root, 220, 4.6, 1.5); }
      if (!(mObj.splashT > 0)) mObj.splashDone = false;
    }
    const sprayRate = 2.4 + (rpm / 80) * 2.2 + (isDrop ? 1.8 : 0);
    for (let i = 0; i < mObj.wheelSpray.length; i++){
      const p = mObj.wheelSpray[i];
      if (moving < 0.08){ p.visible = false; continue; }
      const life = ((nowS * sprayRate) + p.userData.phaseOff) % 1;
      p.visible = true;
      p.position.set(p.userData.side * (0.16 + life * 0.38), 0.22 + Math.sin(life * Math.PI) * (0.58 + (isDrop ? 0.36 : 0)), 1.24 + life * 1.65);
      const sc = (0.65 + life * 1.15) * (isDrop ? 1.35 : 1.0);
      p.scale.setScalar(sc);
      p.material.opacity = Math.sin(life * Math.PI) * 0.72 * moving;
    }

    // 5. Fever Time / Steep Water-Slide Turbo Water-Jets!
    const showJets = (feverActive || isDrop) && moving > 0.15;
    for (const jm of mObj.turboJets){
      jm.visible = showJets;
      if (showJets){
        const jp = 0.85 + Math.sin(nowS * 24) * 0.22;
        jm.scale.set(jp, jp, feverActive ? 1.35 : 1.0);
        jm.material.color.set(feverActive ? '#ec4899' : '#7dd3fc');
      }
    }

    // 6. Giant Splashdown Burst at Water-Slide Bottoms!
    if (mObj.splashT > 0 && mObj.splashT < 1.35){
      mObj.splashT += dt;
      const u = Math.min(1, mObj.splashT / 1.25);
      if (mObj.splashRing){
        mObj.splashRing.visible = u < 0.98;
        const rs = 0.9 + u * 4.8;
        mObj.splashRing.scale.set(rs, rs, 1);
        mObj.splashRing.material.opacity = (1 - u) * 0.88;
      }
      for (const dm of mObj.splashDrops){
        dm.visible = u < 0.98;
        const rad = 0.55 + u * dm.userData.radSpd * 3.1;
        const arcY = Math.sin(u * Math.PI) * dm.userData.peakH;
        dm.position.set(Math.cos(dm.userData.ang) * rad, arcY, Math.sin(dm.userData.ang) * rad);
        const sc = (0.8 + u * 1.3) * (1 - u * 0.4);
        dm.scale.set(sc, sc * 1.3, sc);
        dm.material.opacity = (1 - u) * 0.92;
      }
    } else {
      if (mObj.splashRing) mObj.splashRing.visible = false;
      for (const dm of mObj.splashDrops) dm.visible = false;
    }

    // 7. Aura Ring (Overdrive / Fever / Duel)
    if (mObj.auraRing){
      const showAura = !!((r.me && (rpm >= 95 || feverActive)) || isDuelTarget);
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 14) * 0.10;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : '#22d3ee'));
      }
    }
  }

  /* =========================================================================
     2. PREHISTORIC 3D JURASSIC FLUME WORLD PROPS & ANIMATED DINOSAURS!
     ========================================================================= */
  function makeBannerTex(THREE, line1, line2, bg1, bg2, fg1, fg2){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, bg1); gr.addColorStop(0.5, bg2); gr.addColorStop(1, bg1);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 160);
    g.fillStyle = fg2; g.fillRect(0, 0, 512, 14); g.fillRect(0, 146, 512, 14);
    g.textAlign = 'center';
    g.fillStyle = fg1; g.font = '900 50px sans-serif';
    g.fillText(line1, 256, 84);
    g.fillStyle = fg2; g.font = '700 24px sans-serif';
    g.fillText(line2, 256, 126);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }

  // 2A. Iconic Timber Jurassic Dino River Park Entrance Arch w/ Flaming Torches!
  function createDinoParkGate3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const tm = getFlumeTimberMaps(THREE), bm = getFlumeBasaltMaps(THREE);
    const mWood = mkToon(THREE, '#8c694a', texToonGrad, { map:tm.map, normalMap:tm.norm, roughness:0.80 });
    const mStone = mkToon(THREE, '#7c7870', texToonGrad, { map:bm.map, normalMap:bm.norm, roughness:0.88 });
    const mFlame = new THREE.MeshBasicMaterial({ color:'#fb923c' });
    const mCore  = new THREE.MeshBasicMaterial({ color:'#fef08a' });
    const flames = [];

    for (const s of [-1, 1]){
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), mStone);
      base.position.set(s * 7.2, 1.1, 0);
      addOutline(THREE, base, 1.03, 1.03, 1.03);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 10.6, 8), mWood);
      col.position.set(s * 7.2, 6.4, 0);
      addOutline(THREE, col, 1.05, 1.01, 1.05);
      // Stone torch brazier beside each pillar
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.65, 8), mStone);
      bowl.position.set(s * 5.6, 3.6, 0.7);
      const fOut = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 7), mFlame);
      fOut.position.set(s * 5.6, 4.5, 0.7);
      const fIn = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.95, 6), mCore);
      fIn.position.set(s * 5.6, 4.35, 0.7);
      flames.push(fOut, fIn);
      g.add(base, col, bowl, fOut, fIn);
    }

    const bTex = makeBannerTex(THREE, 'DINO RIVER PARK', 'JURASSIC FLUME RIDE · PEDAL DUCK RACE', '#451a03', '#78350f', '#fde047', '#fb923c');
    const bMat = new THREE.MeshBasicMaterial({ map:bTex });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.2, 2.8, 1.6), [mWood, mWood, mWood, mWood, bMat, bMat]);
    lintel.position.set(0, 10.4, 0);
    addOutline(THREE, lintel, 1.02, 1.04, 1.06);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.65, 2.4), mWood);
    roof.position.set(0, 12.1, 0);
    g.add(lintel, roof);
    g.userData.flames = flames;
    return g;
  }

  // 2B. Towering Brachiosaurus (14m Long-Necked Herbivore Swaying Over Riverbank!)
  function createBrachiosaurus3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mBody = mkToon(THREE, '#5c6654', texToonGrad, { pat:1, roughness:0.54 });
    const mBelly = mkToon(THREE, '#8f927a', texToonGrad, { roughness:0.62 });
    const mSpot = mkToon(THREE, '#3f473a', texToonGrad, { roughness:0.56 });

    const torso = makeSphere(THREE, 2.35, 12, mBody, true);
    torso.scale.set(0.88, 1.02, 1.55);
    torso.position.set(0, 4.4, 0);
    torso.rotation.x = 0.24;
    const belly = makeSphere(THREE, 1.95, 10, mBelly, false);
    belly.scale.set(0.84, 0.85, 1.42);
    belly.position.set(0, 3.7, 0.1);
    g.add(torso, belly);

    // 4 Massive Pillar Legs (tall front legs, sturdy rear legs!)
    for (const [sx, sz, h] of [[-1.25,-1.6,4.2], [1.25,-1.6,4.2], [-1.25,1.8,3.4], [1.25,1.8,3.4]]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, h, 9), mBody);
      leg.position.set(sx, h * 0.5, sz);
      addOutline(THREE, leg, 1.06, 1.02, 1.06);
      g.add(leg);
    }

    // Multi-bone Articulated Long Neck (neckPivot -> neckMid -> headPivot) + 2-segment Tail!
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 5.2, -2.2);
    neckPivot.add(makeCurvedTube(THREE, [[0,0,0], [0,2.1,-0.95], [0,4.2,-1.65]], 0.78, 8, 9, mBody, true));

    const neckMid = new THREE.Group();
    neckMid.position.set(0, 4.2, -1.65);
    neckMid.add(makeCurvedTube(THREE, [[0,0,0], [0,2.0,-0.60], [0,4.0,-1.05]], 0.62, 8, 9, mBody, true));
    neckPivot.add(neckMid);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 4.0, -1.05);
    const head = makeSphere(THREE, 0.78, 10, mBody, true);
    head.scale.set(0.85, 0.85, 1.48);
    head.position.set(0, 0.2, -0.5);
    const crest = makeSphere(THREE, 0.44, 8, mSpot, true);
    crest.scale.set(0.65, 1.15, 0.95);
    crest.position.set(0, 0.8, -0.25);
    addCuteEyes(THREE, headPivot, 0.54, 0.4, -0.85, 0.16);
    headPivot.add(head, crest);
    neckMid.add(headPivot);
    g.add(neckPivot);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 3.6, 2.8);
    tailPivot.add(makeCurvedTube(THREE, [[0,0,0], [0,-0.5,1.8], [0,-0.8,3.4]], 0.56, 7, 7, mBody, true));
    const tailTip = new THREE.Group();
    tailTip.position.set(0, -0.8, 3.4);
    tailTip.add(makeCurvedTube(THREE, [[0,0,0], [0,-0.1,1.6], [0,0.4,3.2]], 0.36, 7, 7, mBody, true));
    tailPivot.add(tailTip);
    g.add(tailPivot);

    g.scale.setScalar(1.26);
    g.userData = { neckPivot, neckMid, headPivot, tailPivot, tailTip, phase: Math.random() * 6.28, faceRoad: true };
    return g;
  }

  // 2C. Armored Stegosaurus w/ Vivid Terracotta Dorsal Plates & Spiked Tail!
  function createStegosaurus3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mBody  = mkToon(THREE, '#535f46', texToonGrad, { pat:1, roughness:0.58 });
    const mPlate = mkToon(THREE, '#8c5432', texToonGrad, { roughness:0.50 });
    const mSpike = mkToon(THREE, '#d6ccb2', texToonGrad, { roughness:0.36 });

    const body = makeSphere(THREE, 1.55, 12, mBody, true);
    body.scale.set(0.84, 1.12, 1.58);
    body.position.set(0, 2.25, 0);
    g.add(body);

    for (const [sx, sz, h] of [[-0.85,-1.2,1.6], [0.85,-1.2,1.6], [-0.88,1.2,2.1], [0.88,1.2,2.1]]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, h, 8), mBody);
      leg.position.set(sx, h * 0.5, sz);
      addOutline(THREE, leg, 1.07, 1.02, 1.07);
      g.add(leg);
    }

    // Twin rows of iconic diamond back plates!
    for (let i = 0; i < 6; i++){
      const pz = -1.6 + i * 0.68;
      const py = 3.55 + Math.sin((i / 5) * Math.PI) * 0.65;
      const szP = 0.52 + Math.sin((i / 5) * Math.PI) * 0.38;
      for (const s of [-1, 1]){
        const pl = new THREE.Mesh(new THREE.OctahedronGeometry(szP, 0), mPlate);
        pl.scale.set(0.22, 1.35, 0.95);
        pl.position.set(s * 0.24, py, pz + (s > 0 ? 0.16 : 0));
        addOutline(THREE, pl, 1.18, 1.06, 1.06);
        g.add(pl);
      }
    }

    // Articulated Stegosaurus head bone
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.95, -2.05);
    const head = makeSphere(THREE, 0.48, 10, mBody, true);
    head.scale.set(0.82, 0.78, 1.45);
    head.position.set(0, -0.10, -0.60);
    addCuteEyes(THREE, headPivot, 0.34, 0.0, -0.80, 0.11);
    headPivot.add(head);
    g.add(headPivot);

    // 2-Segment Articulated Swishing Spiked Tail (tailPivot -> tailTip)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 2.2, 2.0);
    tailPivot.add(makeCurvedTube(THREE, [[0,0,0], [0,-0.18,0.8], [0,-0.24,1.5]], 0.40, 6, 7, mBody, true));
    const tailTip = new THREE.Group();
    tailTip.position.set(0, -0.24, 1.5);
    tailTip.add(makeCurvedTube(THREE, [[0,0,0], [0,0.06,0.7], [0,0.14,1.35]], 0.28, 6, 7, mBody, true));
    for (const tz of [0.65, 1.18]){
      for (const s of [-1, 1]){
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 6), mSpike);
        sp.position.set(s * 0.40, 0.32, tz);
        sp.rotation.z = -s * 1.05;
        tailTip.add(sp);
      }
    }
    tailPivot.add(tailTip);
    g.add(tailPivot);

    g.scale.setScalar(1.25);
    g.userData = { headPivot, tailPivot, tailTip, phase: Math.random() * 6.28, faceRoad: true };
    return g;
  }

  // 2D. Triceratops w/ Grand Ornamental Frill & Three Curved Horns!
  function createTriceratops3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mBody = mkToon(THREE, '#6b5748', texToonGrad, { pat:1, roughness:0.60 });
    const mFrill = mkToon(THREE, '#7c5338', texToonGrad, { roughness:0.56 });
    const mHorn = mkToon(THREE, '#dfd6be', texToonGrad, { roughness:0.34 });

    const body = makeSphere(THREE, 1.55, 12, mBody, true);
    body.scale.set(0.95, 0.96, 1.45);
    body.position.set(0, 1.88, 0.2);
    g.add(body);
    for (const sx of [-0.95, 0.95]){
      for (const sz of [-1.0, 1.2]){
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 1.55, 8), mBody);
        leg.position.set(sx, 0.78, sz);
        addOutline(THREE, leg, 1.06, 1.02, 1.06);
        g.add(leg);
      }
    }
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.7, 2.0);
    tailPivot.add(makeCurvedTube(THREE, [[0,0,0], [0,-0.4,1.2], [0,-0.7,2.2]], 0.34, 8, 7, mBody, true));
    g.add(tailPivot);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 2.05, -1.65);
    const frill = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.25, 0.26, 12), mFrill);
    frill.rotation.x = Math.PI * 0.42;
    frill.position.set(0, 0.65, -0.08);
    addOutline(THREE, frill, 1.05, 1.12, 1.05);
    const skull = makeSphere(THREE, 0.85, 10, mBody, true);
    skull.scale.set(0.92, 0.82, 1.38);
    skull.position.set(0, -0.05, -0.78);
    for (const s of [-1, 1]){
      // brow horn: thick at the skull, pointed at the tip
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.75, 9), mHorn);
      horn.position.set(s * 0.60, 0.72, -1.22); horn.rotation.set(-1.18, 0, -s * 0.10);
      headPivot.add(horn);
    }
    const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 7), mHorn);
    noseHorn.position.set(0, 0.42, -1.58);
    noseHorn.rotation.x = -0.35;
    addCuteEyes(THREE, headPivot, 0.64, 0.18, -0.92, 0.14);
    headPivot.add(frill, skull, noseHorn);
    g.add(headPivot);

    g.scale.setScalar(1.25);
    g.userData = { headPivot, tailPivot, phase: Math.random() * 6.28, faceRoad: true };
    return g;
  }

  // 2E. Flapping Pteranodon Gliding High Across the Gorge!
  function createPteranodon3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mBody = mkToon(THREE, '#5e4134', texToonGrad, { pat:1, roughness:0.56 });
    const mWing = mkToon(THREE, '#7a523e', texToonGrad, { side:THREE.DoubleSide, roughness:0.58 });
    const mBeak = mkToon(THREE, '#b58d46', texToonGrad, { roughness:0.38 });

    const torso = makeSphere(THREE, 0.55, 10, mBody, true);
    torso.scale.set(0.75, 0.72, 1.65);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 5), mBody);
    crest.rotation.x = Math.PI * 0.62;
    crest.position.set(0, 0.42, -0.52);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.65, 5), mBeak);
    beak.rotation.x = -Math.PI * 0.5;
    beak.position.set(0, 0.08, -1.55);
    g.add(torso, crest, beak);

    const mkWing = (s) => {
      const piv = new THREE.Group();
      piv.position.set(s * 0.35, 0.12, -0.10);
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.35);
      shape.quadraticCurveTo(s * 1.8, 0.65, s * 3.8, -0.25);
      shape.quadraticCurveTo(s * 1.8, -0.95, 0, -0.65);
      shape.closePath();
      const wg = new THREE.ShapeGeometry(shape);
      wg.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(wg, mWing);
      piv.add(m);
      return piv;
    };
    const wL = mkWing(-1), wR = mkWing(1);
    g.add(wL, wR);
    g.position.y = 9.5;
    g.userData = { wL, wR, baseY: 9.5 + Math.random() * 4.0, phase: Math.random() * 6.28, exemptOcc: true };
    return g;
  }

  // 2F. Velociraptor Pack + Broken Restricted-Zone Warning Fence!
  function createRaptorPack3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mRap  = mkToon(THREE, '#4a573e', texToonGrad, { pat:1, roughness:0.48 });
    const mStr  = mkToon(THREE, '#2a3324', texToonGrad, { roughness:0.52 });
    const mPost = mkToon(THREE, '#545f6e', texToonGrad, { roughness:0.40, metalness:0.74 });
    const mWarn = mkToon(THREE, '#facc15', texToonGrad);
    const mRed  = new THREE.MeshBasicMaterial({ color:'#ef4444' });

    // Broken leaning warning fence posts with yellow hazard stripe + flashing red beacon
    for (const px of [-1.4, 1.4]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 7), mPost);
      post.position.set(px, 1.75, 0.6);
      post.rotation.z = px < 0 ? 0.18 : -0.28;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 7), mWarn);
      band.position.set(px, 2.5, 0.6);
      band.rotation.z = post.rotation.z;
      g.add(post, band);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mRed);
    beacon.position.set(-1.7, 3.5, 0.6);
    g.add(beacon);

    const raptors = [], rapHeads = [], rapTails = [], rapLegsL = [], rapLegsR = [];
    for (const [rx, rz, sc] of [[-0.65, -0.4, 1.0], [0.85, -0.65, 0.88]]){
      const rap = new THREE.Group();
      rap.position.set(rx, 0, rz);
      rap.scale.setScalar(sc);
      const body = makeSphere(THREE, 0.56, 10, mRap, true);
      body.scale.set(0.72, 0.85, 1.68);
      body.position.set(0, 1.25, 0);
      body.rotation.x = -0.18;
      const headPiv = new THREE.Group();
      headPiv.position.set(0, 1.32, -0.65);
      const neck = makeCurvedTube(THREE, [[0,0,0], [0,0.40,-0.33], [0,0.63,-0.63]], 0.22, 8, 7, mRap, true);
      const head = makeSphere(THREE, 0.34, 9, mRap, true);
      head.scale.set(0.76, 0.78, 1.55);
      head.position.set(0, 0.66, -0.90);
      addCuteEyes(THREE, headPiv, 0.22, 0.76, -0.97, 0.08, '#f59e0b');
      headPiv.add(neck, head);

      const tailPiv = new THREE.Group();
      tailPiv.position.set(0, 1.25, 0.75);
      tailPiv.add(makeCurvedTube(THREE, [[0,0,0], [0,0.07,1.20], [0,0.17,2.40]], 0.16, 8, 6, mStr, true));

      const mkRLeg = (s) => {
        const lp = new THREE.Group();
        lp.position.set(s * 0.34, 1.08, 0.12);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 1.08, 7), mRap);
        leg.position.set(0, -0.54, 0);
        lp.add(leg);
        return lp;
      };
      const legL = mkRLeg(-1), legR = mkRLeg(1);
      rap.add(body, headPiv, tailPiv, legL, legR);
      g.add(rap);
      raptors.push(rap); rapHeads.push(headPiv); rapTails.push(tailPiv); rapLegsL.push(legL); rapLegsR.push(legR);
    }

    g.scale.setScalar(1.28);
    g.userData = { raptors, rapHeads, rapTails, rapLegsL, rapLegsR, beacon, phase: Math.random() * 6.28, faceRoad: true };
    return g;
  }

  // 2G. Prehistoric Giant Jungle Palm / Fern Tree & Volcanic Lava Rock
  function createJungleFernTree3D(THREE, texToonGrad){
    const h = 6.2 + Math.random() * 4.2;
    if (window.FUNRIDE_TREES && window.FUNRIDE_TREES.palm){
      const seed = 100 + Math.floor(Math.random() * 14);
      const tints = ['#245926', '#336b2c', '#1e4c24', '#3f7630'];
      const p = window.FUNRIDE_TREES.palm({
        height: h, radius: 0.30, lean: (Math.random() - 0.5) * 1.8,
        fronds: 17, frond: 3.7, leaflet: 0.96, droop: 0.68,
        tint: tints[seed % tints.length], bark: '#5a4430', seed
      });
      p.rotation.y = Math.random() * 6.283;
      return p;
    }
    const g = new THREE.Group();
    const mTrunk = mkToon(THREE, '#5a4430', texToonGrad);
    g.add(makeCurvedTube(THREE, [[0,0,0], [0.4, h*0.5, 0.1], [-0.2, h, 0]], 0.34, 8, 7, mTrunk, false));
    return g;
  }

  function createVolcanoRock3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const bm = getFlumeBasaltMaps(THREE);
    const mBasalt = mkToon(THREE, '#5c5854', texToonGrad, { map:bm.map, normalMap:bm.norm, normalScale:new THREE.Vector2(1.4, 1.4), roughness:0.88 });
    const mMoss   = mkToon(THREE, '#3d5232', texToonGrad, { map:bm.map, normalMap:bm.norm, roughness:0.90 });
    const mLava   = new THREE.MeshStandardMaterial({ color:'#ff5a14', emissive:'#ff4800', emissiveIntensity:3.4, roughness:0.4 });
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 1), mBasalt);
    r1.scale.set(1.05, 2.35, 0.92); r1.position.set(0, 5.0, 0); r1.rotation.y = 0.5;
    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), mBasalt);
    r2.scale.set(1.25, 1.15, 1.10); r2.position.set(-2.6, 2.0, 1.1);
    const r3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), mMoss);
    r3.scale.set(1.30, 0.85, 1.15); r3.position.set(2.4, 1.5, -0.8);
    const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.36, 8.6, 6), mLava);
    vein.position.set(1.1, 4.2, 1.0); vein.rotation.z = -0.22;
    g.add(r1, r2, r3, vein);
    return g;
  }

  // 2H. Restricted Lab Dark Steel Conveyor Lift-Hill Arch (placed automatically on steep climbs >= 4.2%!)
  function createFlumeLiftArch3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mSteel  = mkToon(THREE, '#2b3440', texToonGrad, { roughness:0.42, metalness:0.72 });
    const mHazard = mkToon(THREE, '#facc15', texToonGrad);
    const mRed    = new THREE.MeshBasicMaterial({ color:'#ef4444' });
    const beacons = [];

    for (const s of [-1, 1]){
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.8, 1.25), mSteel);
      col.position.set(s * 5.9, 3.9, 0);
      addOutline(THREE, col, 1.04, 1.02, 1.04);
      const haz = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.9, 1.32), mHazard);
      haz.position.set(s * 5.9, 2.2, 0);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), mRed);
      b.position.set(s * 5.2, 6.4, 0.5);
      beacons.push(b);
      g.add(col, haz, b);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.35, 1.45), mSteel);
    beam.position.set(0, 7.6, 0);
    addOutline(THREE, beam, 1.02, 1.05, 1.05);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.32, 1.52), mRed);
    strip.position.set(0, 7.6, 0);
    g.add(beam, strip);
    g.userData = { beacons, exemptOcc: true };
    return g;
  }

  // 2I. MONUMENTAL T-REX AMBUSH GANTRY AT EVERY WATER-SLIDE DROP CREST!
  function createTRexAmbushGate3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mSteel = mkToon(THREE, '#262f3b', texToonGrad, { roughness:0.44, metalness:0.72 });
    const mWarn  = mkToon(THREE, '#d9a816', texToonGrad, { roughness:0.48, metalness:0.15 });
    const mRed   = new THREE.MeshStandardMaterial({ color:'#ef4444', emissive:'#ff2020', emissiveIntensity:3.0, roughness:0.25 });
    const mRex   = mkToon(THREE, '#594a3a', texToonGrad, { pat:1, roughness:0.44 });
    const mBelly = mkToon(THREE, '#8f7d63', texToonGrad, { roughness:0.52 });
    const mEye   = new THREE.MeshStandardMaterial({ color:'#f59e0b', emissive:'#f59e0b', emissiveIntensity:1.8, roughness:0.12 });
    const mTooth = mkToon(THREE, '#e8e0cf', texToonGrad, { roughness:0.26 });

    // Heavy containment gantry framing the drop crest
    for (const s of [-1, 1]){
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10.2, 1.6), mSteel);
      p.position.set(s * 6.4, 5.1, 0);
      addOutline(THREE, p, 1.03, 1.01, 1.03);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.1, 1.68), mWarn);
      stripe.position.set(s * 6.4, 2.8, 0);
      g.add(p, stripe);
    }
    const banTex = makeBannerTex(THREE, '⚠️ T-REX DANGER DROP!', 'WATER SLIDE PLUNGE AHEAD · HOLD ON!', '#7f1d1d', '#dc2626', '#fef08a', '#ffffff');
    const bMat = new THREE.MeshBasicMaterial({ map:banTex });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(14.6, 2.2, 1.4), [mSteel, mSteel, mSteel, mSteel, bMat, bMat]);
    topBar.position.set(0, 9.6, 0);
    g.add(topBar);

    const alarmL = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mRed);
    alarmL.position.set(-5.6, 8.2, 0.8);
    const alarmR = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mRed);
    alarmR.position.set( 5.6, 8.2, 0.8);
    g.add(alarmL, alarmR);

    // COLOSSAL T-REX LEANING OUT FROM THE RIGHT CLIFF OVER THE CHUTE!
    const rexPivot = new THREE.Group();
    rexPivot.position.set(5.4, 4.6, 1.2);
    rexPivot.rotation.y = 0.62; // Aims directly down at approaching duck boats!

    const rexNeck = makeCurvedTube(THREE, [[1.8, -1.6, -1.0], [0.2, 0.2, 0.4], [-1.8, 1.1, 2.2]], 1.25, 10, 9, mRex, true);
    rexPivot.add(rexNeck);

    // Sculpted Upper Skull + Snapping Lower Jaw + Razor Teeth!
    const headGroup = new THREE.Group();
    headGroup.position.set(-2.2, 1.2, 2.6);

    const upperJaw = makeSphere(THREE, 1.35, 11, mRex, true);
    upperJaw.scale.set(0.88, 0.72, 1.72);
    upperJaw.position.set(0, 0.35, 0.85);
    const brow = makeSphere(THREE, 0.95, 9, mRex, true);
    brow.scale.set(1.12, 0.72, 0.95);
    brow.position.set(0, 0.82, 0.15);
    // Glowing fierce amber T-Rex eyes
    for (const s of [-1, 1]){
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mEye);
      eye.position.set(s * 0.76, 0.82, 0.55);
      headGroup.add(eye);
    }
    // Upper fangs
    for (let t = 0; t < 6; t++){
      for (const s of [-1, 1]){
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.42, 5), mTooth);
        f.rotation.x = Math.PI;
        f.position.set(s * (0.72 - t * 0.06), -0.18, 0.45 + t * 0.36);
        headGroup.add(f);
      }
    }
    headGroup.add(upperJaw, brow);

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.18, 0.10);
    const lowerJaw = makeSphere(THREE, 1.12, 10, mBelly, true);
    lowerJaw.scale.set(0.82, 0.42, 1.68);
    lowerJaw.position.set(0, -0.15, 0.85);
    for (let t = 0; t < 5; t++){
      for (const s of [-1, 1]){
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), mTooth);
        f.position.set(s * (0.64 - t * 0.06), 0.14, 0.55 + t * 0.36);
        jawPivot.add(f);
      }
    }
    jawPivot.add(lowerJaw);
    headGroup.add(jawPivot);
    rexPivot.add(headGroup);
    g.add(rexPivot);

    g.userData = { rexPivot, jawPivot, alarms:[alarmL, alarmR], exemptOcc: true };
    return g;
  }

  function animateDinoFlumeProps(propPools, nowS){
    if (propPools.dinoGate){
      for (const m of propPools.dinoGate){
        if (!m.visible || !m.userData.flames) continue;
        m.userData.flames.forEach((f, idx) => {
          f.scale.set(1, 0.92 + Math.sin(nowS * 11 + idx * 2.1) * 0.18, 1);
        });
      }
    }
    if (propPools.dinoBrachio){
      for (const m of propPools.dinoBrachio){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        if (m.userData.neckPivot){
          m.userData.neckPivot.rotation.x = Math.sin(nowS * 1.1 + ph) * 0.11;
          m.userData.neckPivot.rotation.y = Math.sin(nowS * 0.75 + ph) * 0.18;
        }
        if (m.userData.neckMid){
          m.userData.neckMid.rotation.x = Math.sin(nowS * 1.1 + ph - 0.65) * 0.10;
          m.userData.neckMid.rotation.y = Math.sin(nowS * 0.75 + ph - 0.65) * 0.14;
        }
        if (m.userData.headPivot){
          m.userData.headPivot.rotation.x = -Math.sin(nowS * 1.1 + ph - 1.1) * 0.14;
          m.userData.headPivot.rotation.y = Math.sin(nowS * 1.3 + ph) * 0.16;
        }
        if (m.userData.tailPivot) m.userData.tailPivot.rotation.y = Math.sin(nowS * 1.5 + ph) * 0.22;
        if (m.userData.tailTip)   m.userData.tailTip.rotation.y   = Math.sin(nowS * 1.5 + ph - 0.9) * 0.28;
      }
    }
    if (propPools.dinoStego){
      for (const m of propPools.dinoStego){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        if (m.userData.headPivot){
          m.userData.headPivot.rotation.x = Math.sin(nowS * 1.5 + ph) * 0.14;
          m.userData.headPivot.rotation.y = Math.sin(nowS * 1.1 + ph) * 0.18;
        }
        if (m.userData.tailPivot) m.userData.tailPivot.rotation.y = Math.sin(nowS * 2.4 + ph) * 0.28;
        if (m.userData.tailTip)   m.userData.tailTip.rotation.y   = Math.sin(nowS * 2.4 + ph - 0.85) * 0.36;
      }
    }
    if (propPools.dinoTricera){
      for (const m of propPools.dinoTricera){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        if (m.userData.headPivot){
          m.userData.headPivot.rotation.x = Math.sin(nowS * 1.6 + ph) * 0.14;
          m.userData.headPivot.rotation.y = Math.sin(nowS * 1.0 + ph) * 0.20;
        }
        if (m.userData.tailPivot) m.userData.tailPivot.rotation.y = Math.sin(nowS * 2.1 + ph) * 0.24;
      }
    }
    if (propPools.dinoPtera){
      for (const m of propPools.dinoPtera){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        const fl = Math.sin(nowS * 3.8 + ph) * 0.44;
        if (m.userData.wL) m.userData.wL.rotation.z =  fl;
        if (m.userData.wR) m.userData.wR.rotation.z = -fl;
        m.position.y += (m.userData.baseY || 10.5) + Math.sin(nowS * 1.8 + ph) * 0.95;
      }
    }
    if (propPools.dinoRaptor){
      const flash = Math.sin(nowS * 10) > 0;
      for (const m of propPools.dinoRaptor){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        if (m.userData.beacon) m.userData.beacon.material.color.set(flash ? '#ef4444' : '#7f1d1d');
        if (m.userData.raptors){
          m.userData.raptors.forEach((rp, idx) => {
            const rpPh = nowS * 4.6 + ph + idx * 1.4;
            rp.position.y = Math.abs(Math.sin(rpPh)) * 0.20;
            rp.rotation.y = Math.sin(nowS * 2.0 + ph + idx) * 0.24;
            if (m.userData.rapHeads && m.userData.rapHeads[idx]){
              m.userData.rapHeads[idx].rotation.x = Math.sin(rpPh - 0.5) * 0.18;
              m.userData.rapHeads[idx].rotation.y = Math.sin(nowS * 3.2 + ph + idx) * 0.26;
            }
            if (m.userData.rapTails && m.userData.rapTails[idx]){
              m.userData.rapTails[idx].rotation.y = Math.sin(rpPh - 0.9) * 0.34;
            }
            if (m.userData.rapLegsL && m.userData.rapLegsL[idx]){
              m.userData.rapLegsL[idx].rotation.x =  Math.sin(rpPh) * 0.48;
            }
            if (m.userData.rapLegsR && m.userData.rapLegsR[idx]){
              m.userData.rapLegsR[idx].rotation.x = -Math.sin(rpPh) * 0.48;
            }
          });
        }
      }
    }
    if (propPools.dinoLiftArch){
      const flash = Math.sin(nowS * 9.5) > 0;
      for (const m of propPools.dinoLiftArch){
        if (!m.visible || !m.userData.beacons) continue;
        for (const b of m.userData.beacons){
          b.material.color.set(flash ? '#ef4444' : '#fbbf24');
        }
      }
    }
    if (propPools.dinoTRexGate){
      const flash = Math.sin(nowS * 12.0) > 0;
      for (const m of propPools.dinoTRexGate){
        if (!m.visible) continue;
        if (m.userData.alarms){
          m.userData.alarms.forEach((al, idx) => {
            al.material.color.set((idx === 0 ? flash : !flash) ? '#ef4444' : '#facc15');
          });
        }
        if (m.userData.rexPivot){
          m.userData.rexPivot.rotation.z = Math.sin(nowS * 2.2) * 0.08;
          m.userData.rexPivot.rotation.x = Math.sin(nowS * 2.8) * 0.10;
        }
        if (m.userData.jawPivot){
          // Fierce snapping roaring jaw!
          m.userData.jawPivot.rotation.x = 0.26 + Math.abs(Math.sin(nowS * 4.6)) * 0.42;
        }
      }
    }
  }

  const fused = (fn, o) => (THREE, g) => { const m = fn(THREE, g); window.FUNRIDE_ACTOR.fuse(m, null, o); return m; };

  window.FUNRIDE_FLUME = {
    BOAT_KITS,
    BOAT_KIT_LIST,
    getBoatKit,
    createDuckBoatRider3D,
    animateDuckBoat3D,
    triggerBoatSplash,
    buildSeatedPilot,
    restPilot,
    drivePilot,
    mkToon,
    createDinoParkGate3D,
    createBrachiosaurus3D: fused(createBrachiosaurus3D, { pattern:'scales', h:0.21, k:0.75, sigma:0.40, aoScale:7, minR:0.2 }),
    createStegosaurus3D: fused(createStegosaurus3D, { pattern:'scales', h:0.13, k:0.45, sigma:0.25, aoScale:5, minR:0.14 }),
    createTriceratops3D: fused(createTriceratops3D, { pattern:'scales', h:0.13, k:0.45, sigma:0.22, aoScale:5, minR:0.14 }),
    createPteranodon3D,
    createRaptorPack3D: fused(createRaptorPack3D, { pattern:'scales', h:0.075, k:0.20, sigma:0.10, aoScale:2.6, minR:0.08 }),
    createJungleFernTree3D,
    createVolcanoRock3D,
    createFlumeLiftArch3D,
    createTRexAmbushGate3D: fused(createTRexAmbushGate3D, { pattern:'scales', h:0.15, k:0.55, sigma:0.25, aoScale:5, minR:0.3 }),
    animateDinoFlumeProps
  };
})();
