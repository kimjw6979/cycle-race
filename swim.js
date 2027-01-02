/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Ocean Swim 20km (swim.js v25-NGR)
   - Full Swimmer Body & Motion Rebuild Matching Cartoon Sports Cyclist Quality:
     * 2D Canvas Multi-Stripe Cartoon Wetsuit & Racing Swim Cap Textures (Zero Boxy Add-ons!)
     * Sculpted Athletic Torso + Rounded Pelvis + Muscular LatheGeometry Thighs & Calves
     * Arms Mounted INSIDE bodyRollGroup (Zero Shoulder Detachment!) with Smooth
       World-to-Local 2-Bone Analytical IK (Reach -> EVF Deep S-Pull -> Hip Push ->
       Textbook High-Elbow Over-Water Recovery)
     * 3-Joint Phase-Delayed Elastic Wave Flutter Kick (Hip -> Knee -> Ankle Whip!)
     * Soft Radial-Feathered Procedural Foam Wake & Hand-Entry Water Spray
   - 60fps Deep-Cobalt/Emerald Ocean GLSL Wave Shader + Instanced Race Buoys +
     10km Giant Turnaround Arch + Tropical Beach + Kayaks + Sailboats + Dolphins
   ========================================================================= */
(function(){
  const SWIM_KITS = {
    neon_orange: { id:'neon_orange', name:'선버스트 트라이 프로', sub:'화이트 · 오렌지 · 블루 트라이슈트', cap:'#ff542e', suit:'#fffdf7', stripe:'#ff542e', stripe2:'#0095e8', sleeve:'#00a8f0', shorts:'#0d182e', gripper:'#facc15', goggle:'#0088ee' },
    elec_yellow: { id:'elec_yellow', name:'선샤인 골드 트라이',   sub:'골드 옐로 · 네이비 · 오렌지',       cap:'#ffd426', suit:'#ffd426', stripe:'#162036', stripe2:'#ff5a2a', sleeve:'#ff8c1a', shorts:'#0d182e', gripper:'#ff5a2a', goggle:'#0088ee' },
    aqua_cyan:   { id:'aqua_cyan',   name:'오션 블루·핑크 트라이', sub:'화이트 · 코발트 · 핑크 스트라이프', cap:'#22d3ee', suit:'#fffdf7', stripe:'#0095e8', stripe2:'#f472b6', sleeve:'#0284c7', shorts:'#0e172a', gripper:'#f472b6', goggle:'#38bdf8' },
    hot_pink:    { id:'hot_pink',    name:'비비드 핑크 레이서',   sub:'핫핑크 · 화이트 · 골드 트라이슈트', cap:'#fde047', suit:'#ff4d94', stripe:'#fffdf7', stripe2:'#fde047', sleeve:'#ec4899', shorts:'#121826', gripper:'#22d3ee', goggle:'#38bdf8' },
    lime_pro:    { id:'lime_pro',    name:'에메랄드 라임 트라이', sub:'에메랄드 · 골드 · 시안 팀킷',       cap:'#fffdf7', suit:'#18c96c', stripe:'#fde047', stripe2:'#00a8f0', sleeve:'#0ea5e9', shorts:'#0d182e', gripper:'#fde047', goggle:'#0088ee' },
    coral_red:   { id:'coral_red',   name:'블레이즈 코랄 챔피언', sub:'코랄 레드 · 화이트 · 블루',         cap:'#ff4b36', suit:'#ff4b36', stripe:'#fffdf7', stripe2:'#0095e8', sleeve:'#ff7a29', shorts:'#0d182e', gripper:'#38bdf8', goggle:'#fde047' }
  };

  const SWIM_KIT_LIST = Object.values(SWIM_KITS);

  function getSwimKit(id){
    return SWIM_KITS[id] || SWIM_KITS.neon_orange;
  }

  // v21: the exact Gerstner surface drawn by water.js, so everything floats on the real waves
  function waveHeightAt(wx, wz, t, ampScale=1.0){
    return window.FUNRIDE_WATER.oceanHeight(wx, wz, t, ampScale);
  }

  let _swimOutlineMat = null;
  function mkToon(THREE, color, texToonGrad, extra){
    const pbr = (typeof window !== 'undefined' && window.FUNRIDE_PBR) ? window.FUNRIDE_PBR : null;
    const ex = extra || {};
    const opts = {
      color,
      roughness: ex.roughness !== undefined ? ex.roughness : 0.56,
      metalness: ex.metalness !== undefined ? ex.metalness : 0.05,
      envMap: pbr ? pbr.envMapOutdoor : null,
      envMapIntensity: ex.envMapIntensity !== undefined ? ex.envMapIntensity : 0.62
    };
    if (ex.map) opts.map = ex.map;
    if (ex.normalMap){ opts.normalMap = ex.normalMap; opts.normalScale = ex.normalScale || new THREE.Vector2(0.85, 0.85); }
    if (ex.side !== undefined) opts.side = ex.side;
    if (ex.transparent) opts.transparent = true;
    if (ex.opacity !== undefined) opts.opacity = ex.opacity;
    return new THREE.MeshStandardMaterial(opts);
  }
  function addOutline(THREE, mesh, sx=1.07, sy=1.02, sz=1.07){
    return null;   // v21: film look, no ink shell
    if (!_swimOutlineMat){
      _swimOutlineMat = new THREE.MeshBasicMaterial({ color:'#121826', side:THREE.BackSide });
    }
    const sh = new THREE.Mesh(mesh.geometry, _swimOutlineMat);
    sh.scale.set(sx, sy, sz);
    sh.userData.noShadow = true;
    mesh.add(sh);
    return sh;
  }

  const _wetsuitTexCache = {};
  function getCartoonWetsuitTex(THREE, kit){
    const key = `${kit.suit}|${kit.stripe}|${kit.stripe2 || kit.cap}|${kit.shorts || ''}`;
    if (_wetsuitTexCache[key]) return _wetsuitTexCache[key];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    const ink = '#141b2d';
    const base = kit.suit || '#fffdf7';
    const b1 = kit.stripe || '#ff542e';
    const b2 = kit.stripe2 || '#0095e8';
    const shortsCol = kit.shorts || '#0d182e';

    // Bright Cartoon Sports Tri-Suit Jersey Base (identical aesthetic to cyclist getCartoonJerseyTex!)
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);

    const drawBand = (y, bh, col) => {
      g.fillStyle = col;
      g.fillRect(0, y, 256, bh);
      g.fillStyle = ink;
      g.fillRect(0, y, 256, 3.5);
      g.fillRect(0, y + bh - 3.5, 256, 3.5);
    };
    drawBand(54, 34, b1);
    drawBand(100, 32, b2);
    drawBand(144, 28, b1);

    // Crisp Dark Aero Tri-Shorts Waistband Transition at bottom of torso
    g.fillStyle = shortsCol;
    g.fillRect(0, 206, 256, 50);
    g.fillStyle = ink;
    g.fillRect(0, 203, 256, 4);

    // Crisp Comic Side Seam & Center Back Zipper Lines (exact cyclist jersey feel!)
    g.fillStyle = 'rgba(20,27,45,.52)';
    g.fillRect(126, 0, 4, 206);
    g.fillRect(62, 0, 3, 256);
    g.fillRect(191, 0, 3, 256);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.fillRect(127, 8, 2, 180);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    _wetsuitTexCache[key] = tex;
    return tex;
  }

  const _bibTexCache = {};
  function getTriBibTex(THREE, num, accentHex){
    const label = String(num || 1).padStart(2, '0');
    const key = `${label}|${accentHex || '#ff542e'}`;
    if (_bibTexCache[key]) return _bibTexCache[key];
    const c = document.createElement('canvas');
    c.width = 128; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#fffef8';
    g.fillRect(0, 0, 128, 96);
    g.fillStyle = accentHex || '#ff542e';
    g.fillRect(0, 0, 128, 20);
    g.fillStyle = '#141b2d';
    g.font = '900 12px sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.fillText('IRONMAN', 64, 14);
    g.fillStyle = '#141b2d';
    g.font = '900 54px sans-serif';
    g.fillText(label, 64, 76);
    g.strokeStyle = '#141b2d';
    g.lineWidth = 6;
    g.strokeRect(3, 3, 122, 90);
    const tex = new THREE.CanvasTexture(c);
    _bibTexCache[key] = tex;
    return tex;
  }

  const _capTexCache = {};
  function getCartoonCapTex(THREE, kit){
    const key = `${kit.cap}|${kit.stripe}|${kit.stripe2 || ''}`;
    if (_capTexCache[key]) return _capTexCache[key];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = kit.cap || '#ff542e';
    g.fillRect(0, 0, 256, 128);
    // Bold racing center double stripe + crisp comic ink borders (mirrors cyclist helmet graphic!)
    g.fillStyle = '#141b2d';
    g.fillRect(108, 0, 40, 128);
    g.fillStyle = '#fffdf7';
    g.fillRect(112, 0, 32, 128);
    g.fillStyle = kit.stripe2 || kit.stripe || '#0095e8';
    g.fillRect(121, 0, 14, 128);
    // Bold graphic side chevron accent
    g.fillStyle = kit.stripe || '#141b2d';
    g.fillRect(0, 98, 256, 16);
    g.fillStyle = '#141b2d';
    g.fillRect(0, 114, 256, 14);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    _capTexCache[key] = tex;
    return tex;
  }

  let _texFoam = null, _texWake = null, _woodMaps = null, _sandMaps = null;
  function getSwimWoodMaps(THREE){
    if (_woodMaps) return _woodMaps;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), GFX = window.FUNRIDE_GFX;
    const im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const u = x / S, v = y / S;
      const grain = GFX ? GFX.fbm(u * 0.25, v * 2.4, 8, 4, 41) : 0.5;
      const plank = (y % 32 < 2) ? 0.22 : 1.0;
      const k = (0.62 + grain * 0.45) * plank;
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, Math.round(176 * k));
      d[i + 1] = Math.min(255, Math.round(134 * k));
      d[i + 2] = Math.min(255, Math.round(92 * k));
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(3, 3); map.anisotropy = 8;
    const norm = GFX && GFX.bumpToNormal ? GFX.bumpToNormal(map) : null;
    _woodMaps = { map, norm };
    return _woodMaps;
  }
  function getSwimSandMaps(THREE){
    if (_sandMaps) return _sandMaps;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), GFX = window.FUNRIDE_GFX;
    const im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const u = x / S, v = y / S;
      const ripple = Math.sin(v * 38 + (GFX ? GFX.fbm(u, v, 5, 3, 61) * 4.5 : 0)) * 0.5 + 0.5;
      const grit = GFX ? GFX.fbm(u, v, 28, 2, 107) : 0.5;
      const k = 0.78 + ripple * 0.14 + grit * 0.16;
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, Math.round(218 * k));
      d[i + 1] = Math.min(255, Math.round(196 * k));
      d[i + 2] = Math.min(255, Math.round(154 * k));
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(16, 4); map.anisotropy = 8;
    const norm = GFX && GFX.bumpToNormal ? GFX.bumpToNormal(map) : null;
    _sandMaps = { map, norm };
    return _sandMaps;
  }
  function ensureWaterFxTextures(THREE){
    if (!_texFoam){
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(64, 64, 6, 64, 64, 60);
      rg.addColorStop(0.00, 'rgba(255,255,255,0.92)');
      rg.addColorStop(0.36, 'rgba(224,248,255,0.62)');
      rg.addColorStop(0.72, 'rgba(165,232,252,0.18)');
      rg.addColorStop(1.00, 'rgba(165,232,252,0.0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (const [bx, by, br] of [[44,50,7],[76,46,6],[60,78,8],[82,70,5],[48,74,5]]){
        g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
      }
      _texFoam = new THREE.CanvasTexture(c);
    }
    if (!_texWake){
      const c = document.createElement('canvas');
      c.width = 256; c.height = 512;
      const g = c.getContext('2d');
      g.clearRect(0, 0, 256, 512);
      for (const side of [-1, 1]){
        const gr = g.createLinearGradient(0, 10, 0, 500);
        gr.addColorStop(0.00, 'rgba(240,252,255,0.0)');
        gr.addColorStop(0.10, 'rgba(240,252,255,0.58)');
        gr.addColorStop(0.45, 'rgba(204,244,255,0.34)');
        gr.addColorStop(0.82, 'rgba(160,228,250,0.10)');
        gr.addColorStop(1.00, 'rgba(160,228,250,0.0)');
        g.strokeStyle = gr;
        g.lineCap = 'round';
        g.lineWidth = 22;
        g.beginPath();
        g.moveTo(128 + side * 12, 22);
        g.quadraticCurveTo(128 + side * 56, 210, 128 + side * 102, 492);
        g.stroke();
        g.lineWidth = 14;
        g.beginPath();
        g.moveTo(128 + side * 6, 16);
        g.quadraticCurveTo(128 + side * 26, 195, 128 + side * 44, 460);
        g.stroke();
      }
      const cg = g.createLinearGradient(0, 0, 0, 360);
      cg.addColorStop(0.00, 'rgba(255,255,255,0.0)');
      cg.addColorStop(0.12, 'rgba(255,255,255,0.52)');
      cg.addColorStop(0.55, 'rgba(210,245,255,0.22)');
      cg.addColorStop(1.00, 'rgba(210,245,255,0.0)');
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(128, 130, 26, 140, 0, 0, Math.PI * 2);
      g.fill();
      _texWake = new THREE.CanvasTexture(c);
    }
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
    const maxD = L1 + L2 - 0.012;
    const minD = Math.abs(L1 - L2) + 0.06;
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

  function buildSwimmerRig(kit, skinHex, THREE, texToonGrad, bibNum){
    ensureWaterFxTextures(THREE);
    const root = new THREE.Group();
    const swimmerRig = new THREE.Group();
    swimmerRig.scale.setScalar(1.22);
    root.add(swimmerRig);

    const bodyRollGroup = new THREE.Group();
    swimmerRig.add(bodyRollGroup);

    const suitTex = getCartoonWetsuitTex(THREE, kit);
    const capTex  = getCartoonCapTex(THREE, kit);
    const bibTex  = getTriBibTex(THREE, bibNum || 1, kit.stripe || kit.cap);

    const mTorso  = mkToon(THREE, '#ffffff', texToonGrad, { map: suitTex });
    const mShorts = mkToon(THREE, kit.shorts  || '#0d182e', texToonGrad);
    const mAccent = mkToon(THREE, kit.stripe  || '#ff542e', texToonGrad);
    const mSleeve = mkToon(THREE, kit.sleeve  || kit.stripe2 || '#00a8f0', texToonGrad);
    const mGrip   = mkToon(THREE, kit.gripper || kit.stripe2 || '#facc15', texToonGrad);
    const mCap    = mkToon(THREE, '#ffffff', texToonGrad, { map: capTex });
    const mSkin   = mkToon(THREE, skinHex     || '#f5bc92', texToonGrad);
    const mBib    = new THREE.MeshBasicMaterial({ map: bibTex });
    const mGoggle = new THREE.MeshPhongMaterial({ color: kit.goggle || '#0088ee', shininess:180, specular:'#d8f6ff' });
    const mStrap  = mkToon(THREE, '#141b2d', texToonGrad);
    const mSuit   = mShorts;

    // 1A. Sculpted Cartoon Sports Tri-Suit Torso (Matching Cyclist Multi-Stripe Pro Jersey + Dark Bib Shorts!)
    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.148, 0.184, 0.34, 14).rotateX(Math.PI / 2),
      mTorso
    );
    chest.scale.set(1.08, 0.74, 1.0);
    chest.position.set(0, 0.015, -0.22);
    addOutline(THREE, chest, 1.06, 1.08, 1.02);
    bodyRollGroup.add(chest);

    // Cyclist-style 3D Accent Chest/Back Team Band (pops cleanly from 3rd-person camera!)
    const backBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168, 0.175, 0.088, 14).rotateX(Math.PI / 2),
      mAccent
    );
    backBand.scale.set(1.09, 0.76, 1.0);
    backBand.position.set(0, 0.016, -0.23);
    bodyRollGroup.add(backBand);

    const waist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.142, 0.148, 0.28, 14).rotateX(Math.PI / 2),
      mTorso
    );
    waist.scale.set(1.05, 0.74, 1.0);
    waist.position.set(0, 0.010, 0.07);
    addOutline(THREE, waist, 1.06, 1.08, 1.02);
    bodyRollGroup.add(waist);

    // Crisp Ironman Race Bib Number Plate mounted neatly on lower back (clearly readable from behind!)
    const bibPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.165, 0.125), mBib);
    bibPlate.rotation.x = -Math.PI * 0.5;
    bibPlate.position.set(0, 0.122, 0.05);
    bodyRollGroup.add(bibPlate);

    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.158, 14, 10), mShorts);
    pelvis.scale.set(1.12, 0.75, 1.18);
    pelvis.position.set(0, 0.005, 0.27);
    addOutline(THREE, pelvis, 1.07, 1.08, 1.06);
    bodyRollGroup.add(pelvis);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.088, 0.065, 10).rotateX(Math.PI / 2),
      mAccent
    );
    collar.position.set(0, 0.025, -0.40);
    bodyRollGroup.add(collar);

    for (const s of [-1, 1]){
      const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), mSleeve);
      deltoid.scale.set(1.04, 0.94, 1.08);
      deltoid.position.set(s * 0.205, 0.025, -0.33);
      addOutline(THREE, deltoid, 1.10, 1.10, 1.10);
      bodyRollGroup.add(deltoid);
    }

    // 1B. Articulated Breathing Head (Vivid Striped Silicone Cap + Mirror Goggles)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.035, -0.44);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.064, 0.11, 10), mSkin);
    neck.rotation.x = Math.PI * 0.5;
    neck.position.set(0, 0, -0.02);
    headPivot.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.116, 14, 10), mSkin);
    head.scale.set(0.92, 0.95, 1.08);
    head.position.set(0, 0.005, -0.12);
    addOutline(THREE, head, 1.07, 1.07, 1.07);
    headPivot.add(head);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.126, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.66), mCap);
    cap.scale.set(0.96, 0.96, 1.14);
    cap.rotation.x = 0.24;
    cap.position.set(0, 0.018, -0.115);
    addOutline(THREE, cap, 1.07, 1.07, 1.07);
    headPivot.add(cap);

    // Bold Cartoon Sports Center Cap Stripe (mirrors cyclist helmet stripe!)
    const capStripe = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.22), mAccent);
    capStripe.position.set(0, 0.125, -0.115);
    headPivot.add(capStripe);

    const gogFrame = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.044, 0.052), mStrap);
    gogFrame.position.set(0, -0.056, -0.19);
    for (const s of [-1, 1]){
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mGoggle);
      lens.scale.set(1.15, 0.72, 0.55);
      lens.position.set(s * 0.043, -0.058, -0.215);
      headPivot.add(lens);
    }
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.010, 6, 16), mStrap);
    strap.rotation.x = Math.PI * 0.45;
    strap.position.set(0, 0.002, -0.115);
    headPivot.add(gogFrame, strap);
    bodyRollGroup.add(headPivot);

    // 1C. Integrated Local-Space 2-Bone IK Arms (Children of bodyRollGroup — ZERO Detachment!)
    function makeIKSwimArm(side){
      const upper = new THREE.Group();
      const uSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.064, 0.50, 10), mSleeve);
      uSleeve.position.y = -0.25;
      addOutline(THREE, uSleeve, 1.10, 1.01, 1.10);
      const uCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.051, 0.052, 0.08, 10), mGrip);
      uCuff.position.y = 0.03;
      const uSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.050, 0.44, 10), mSkin);
      uSkin.position.y = 0.28;
      addOutline(THREE, uSkin, 1.10, 1.01, 1.10);
      upper.add(uSleeve, uCuff, uSkin);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), mSkin);
      addOutline(THREE, elbow, 1.11, 1.11, 1.11);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.044, 1.0, 10), mSkin);
      addOutline(THREE, forearm, 1.11, 1.01, 1.11);

      const hand = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mSkin);
      palm.scale.set(0.84, 1.48, 0.34);
      palm.position.y = 0.062;
      addOutline(THREE, palm, 1.08, 1.06, 1.12);
      hand.add(palm);

      bodyRollGroup.add(upper, elbow, forearm, hand);
      return { upper, elbow, forearm, hand, side };
    }
    const armL = makeIKSwimArm(-1);
    const armR = makeIKSwimArm(1);

    // 1D. Sculpted Muscular 3-Joint Wave-Kick Legs (LatheGeometry Thigh & Calf matching Cyclist!)
    const thighProf = [
      new THREE.Vector2(0.074, 0.00),
      new THREE.Vector2(0.076, 0.11),
      new THREE.Vector2(0.068, 0.24),
      new THREE.Vector2(0.058, 0.35)
    ];
    const thighSuitGeo = new THREE.LatheGeometry(thighProf, 12);
    thighSuitGeo.rotateX(Math.PI / 2);

    const calfProf = [
      new THREE.Vector2(0.048, 0.00),
      new THREE.Vector2(0.054, 0.11),
      new THREE.Vector2(0.050, 0.23),
      new THREE.Vector2(0.038, 0.34),
      new THREE.Vector2(0.031, 0.41)
    ];
    const calfGeo = new THREE.LatheGeometry(calfProf, 12);
    calfGeo.rotateX(Math.PI / 2);

    function makeWaveSwimLeg(side){
      const hipPiv = new THREE.Group();
      hipPiv.position.set(side * 0.095, 0.00, 0.32);

      const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), mSuit);
      addOutline(THREE, hipCap, 1.07, 1.07, 1.07);
      hipPiv.add(hipCap);

      const thighSuit = new THREE.Mesh(thighSuitGeo, mSuit);
      addOutline(THREE, thighSuit, 1.08, 1.08, 1.01);
      hipPiv.add(thighSuit);

      const gripper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.061, 0.048, 12).rotateX(Math.PI / 2), mGrip);
      gripper.position.set(0, 0, 0.345);
      hipPiv.add(gripper);

      const lowerQuad = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.057, 0.095, 12).rotateX(Math.PI / 2), mSkin);
      lowerQuad.position.set(0, 0, 0.39);
      addOutline(THREE, lowerQuad, 1.09, 1.09, 1.01);
      hipPiv.add(lowerQuad);

      const kneePiv = new THREE.Group();
      kneePiv.position.set(0, 0, 0.42);
      const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.047, 10, 8), mSkin);
      addOutline(THREE, kneeBall, 1.09, 1.09, 1.09);
      kneePiv.add(kneeBall);

      const calfMesh = new THREE.Mesh(calfGeo, mSkin);
      addOutline(THREE, calfMesh, 1.09, 1.09, 1.01);
      kneePiv.add(calfMesh);

      const anklePiv = new THREE.Group();
      anklePiv.position.set(0, 0, 0.41);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.050, 10, 8), mSkin);
      foot.scale.set(0.76, 0.34, 1.95);
      foot.position.set(0, 0.005, 0.088);
      foot.rotation.x = 0.18;
      addOutline(THREE, foot, 1.08, 1.12, 1.06);
      anklePiv.add(foot);

      kneePiv.add(anklePiv);
      hipPiv.add(kneePiv);
      bodyRollGroup.add(hipPiv);
      return { hip: hipPiv, knee: kneePiv, ankle: anklePiv, side };
    }
    const legL = makeWaveSwimLeg(-1);
    const legR = makeWaveSwimLeg(1);

    // 1E. Soft Natural Water Foam Wake & Fine Hand-Entry Spray
    const wakeMat = new THREE.MeshBasicMaterial({
      map: _texWake, transparent:true, opacity:0.55, side:THREE.DoubleSide, depthWrite:false
    });
    const wakePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 4.4), wakeMat);
    wakePlane.rotation.x = -Math.PI / 2;
    wakePlane.position.set(0, 0.05, 2.55);
    wakePlane.userData.noShadow = true;
    root.add(wakePlane);

    const foamGeo = new THREE.PlaneGeometry(0.52, 0.52);
    foamGeo.rotateX(-Math.PI / 2);
    const wakePuffs = [];
    for (let i = 0; i < 10; i++){
      const mat = new THREE.MeshBasicMaterial({ map:_texFoam, transparent:true, opacity:0, depthWrite:false });
      const m = new THREE.Mesh(foamGeo, mat);
      m.visible = false;
      m.userData = { noShadow:true, phaseOff: i / 10, side: (i % 2 === 0 ? -1 : 1) };
      root.add(m);
      wakePuffs.push(m);
    }

    const dropGeo = new THREE.SphereGeometry(0.038, 6, 5);
    const handSplashes = [];
    for (let i = 0; i < 12; i++){
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffffff' : '#d8f6ff', transparent:true, opacity:0, depthWrite:false });
      const m = new THREE.Mesh(dropGeo, mat);
      m.visible = false;
      m.userData = { noShadow:true, side: i < 6 ? -1 : 1, idx: i % 6 };
      root.add(m);
      handSplashes.push(m);
    }

    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.94, 28),
      new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:0.68, side:THREE.DoubleSide, depthWrite:false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.06, 0.10);
    auraRing.visible = false;
    auraRing.userData.noShadow = true;
    root.add(auraRing);

    // 1F. Dramatic Dive-Entry Water Splash Plume & Expanding Foam Ring!
    const diveSplashRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4),
      new THREE.MeshBasicMaterial({ map:_texFoam, color:'#eefaff', transparent:true, opacity:0, side:THREE.DoubleSide, depthWrite:false })
    );
    diveSplashRing.rotation.x = -Math.PI / 2;
    diveSplashRing.position.set(0, 0.08, 0);
    diveSplashRing.visible = false;
    diveSplashRing.userData.noShadow = true;
    root.add(diveSplashRing);

    const plumeGeo = new THREE.SphereGeometry(0.11, 7, 6);
    const diveSplashDrops = [];
    for (let i = 0; i < 14; i++){
      const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.14;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#ffffff' : '#bae6fd',
        transparent:true, opacity:0, depthWrite:false
      });
      const dm = new THREE.Mesh(plumeGeo, mat);
      dm.visible = false;
      dm.userData = { noShadow:true, ang, radSpd: 0.75 + (i % 4) * 0.32, peakH: 1.35 + (i % 3) * 0.55 };
      root.add(dm);
      diveSplashDrops.push(dm);
    }

    return {
      root, swimmerRig, bodyRollGroup, headPivot, armL, armR, legL, legR,
      wakePlane, handSplashes, wakePuffs, auraRing,
      diveSplashRing, diveSplashDrops,
      isSwimmer: true, strokePhase: Math.random() * Math.PI * 2,
      runPhase: Math.random() * Math.PI * 2,
      sprintSmooth: 0, didSplash: false, splashT: 0
    };
  }

  // v21: the rig above only supplies joints; human.js grows one skinned body around them
  function createSwimmerMesh3D(kit, skinHex, THREE, texToonGrad, bibNum){
    const H = window.FUNRIDE_HUMAN;
    const colors = H.kitColors({ jersey:kit.suit, accent:kit.stripe, stripe2:kit.stripe2, sleeve:kit.sleeve || kit.stripe2, shorts:kit.shorts, gripper:kit.gripper, helmet:kit.cap, lens:kit.goggle, skinHex });
    const rig = window.FUNRIDE_ACTOR.instance('swimmer', () => H.dressSwimmer(buildSwimmerRig(kit, skinHex, THREE, texToonGrad, bibNum), p => {
      p.bodyRollGroup.rotation.set(0, 0, 0); p.bodyRollGroup.position.set(0, 0, 0); p.headPivot.rotation.set(0, 0, 0);
      poseArmLocalIK(THREE, p.armL, -0.80, -0.06, -0.44, -0.3, 0.9, 0.3);
      poseArmLocalIK(THREE, p.armR,  0.80, -0.06, -0.44,  0.3, 0.9, 0.3);
    }), colors);
    rig.strokePhase = Math.random() * 6.28; rig.runPhase = Math.random() * 6.28;
    return rig;
  }

  const START_DECK_Y   = 1.25;
  const DIVE_TAKEOFF_D = 10.0;
  const DIVE_ENTRY_D   = 18.0;
  const SWIM_SURFACE_D = 25.0;

  function poseArmLocalIK(THREE, arm, tx, ty, tz, px, py, pz){
    const side = arm.side;
    const sx = side * 0.205, sy = 0.025, sz = -0.33;
    const ik = solve2BoneIK(sx, sy, sz, tx, ty, tz, 0.34, 0.34, px, py, pz);
    alignLimb(THREE, arm.upper, sx, sy, sz, ik.ex, ik.ey, ik.ez);
    arm.elbow.position.set(ik.ex, ik.ey, ik.ez);
    alignLimb(THREE, arm.forearm, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
    arm.hand.position.set(ik.hx, ik.hy, ik.hz);
    arm.hand.quaternion.copy(arm.forearm.quaternion);
  }

  function animateSwimmer3D(mObj, r, dt, curveVal, nowS, isDuelTarget, feverActive, THREE, swimStage){
    const rpm = r.rpm || 0;
    const spd = r.v || 0;
    const moving = Math.min(1, spd / 2.2);
    const rawSprint = Math.min(1, Math.max(0, (rpm - 60) / 45) + (feverActive ? 0.35 : 0));
    mObj.sprintSmooth = (mObj.sprintSmooth || 0) + (rawSprint - (mObj.sprintSmooth || 0)) * Math.min(1, dt * 6);
    const sp = mObj.sprintSmooth * moving;
    const stage = swimStage || 'swim';

    // Reset splash state cleanly on new race start
    if (r.d < 4.0){
      mObj.didSplash = false;
      mObj.splashT = 0;
    }

    // Update dive entry splash plume burst animation (independent of stage!)
    if (mObj.splashT > 0 && mObj.splashT < 1.15){
      mObj.splashT += dt;
      const u = Math.min(1, mObj.splashT / 1.05);
      if (mObj.diveSplashRing){
        mObj.diveSplashRing.visible = u < 0.98;
        const rs = 0.7 + u * 3.8;
        mObj.diveSplashRing.scale.set(rs, rs, 1);
        mObj.diveSplashRing.position.y = Math.max(0.06, -mObj.root.position.y + 0.08);
        mObj.diveSplashRing.material.opacity = (1 - u) * 0.85;
      }
      if (mObj.diveSplashDrops){
        for (const dm of mObj.diveSplashDrops){
          dm.visible = u < 0.98;
          const rad = 0.35 + u * dm.userData.radSpd * 2.4;
          const arcY = Math.sin(u * Math.PI) * dm.userData.peakH;
          dm.position.set(Math.cos(dm.userData.ang) * rad, Math.max(0, -mObj.root.position.y) + arcY, Math.sin(dm.userData.ang) * rad);
          const sc = (0.75 + u * 1.15) * (1 - u * 0.45);
          dm.scale.set(sc, sc * 1.25, sc);
          dm.material.opacity = (1 - u) * 0.92;
        }
      }
    } else {
      if (mObj.diveSplashRing) mObj.diveSplashRing.visible = false;
      if (mObj.diveSplashDrops){ for (const dm of mObj.diveSplashDrops) dm.visible = false; }
    }

    // -----------------------------------------------------------------------
    // PHASE 1: LAND START PIER — READY CROUCH & EXPLOSIVE BEACH/DECK SPRINT!
    // -----------------------------------------------------------------------
    if (stage === 'land'){
      const runRate = moving > 0.05 ? (6.8 + (rpm / 85) * 4.5 + sp * 2.2) : 0;
      mObj.runPhase = (mObj.runPhase || 0) + runRate * dt;
      const rPh = mObj.runPhase;
      const takeoffPrep = Math.max(0, Math.min(1, (r.d - (DIVE_TAKEOFF_D - 1.6)) / 1.6));

      mObj.swimmerRig.rotation.y = Math.max(-0.22, Math.min(0.22, -curveVal * 0.35));
      if (moving < 0.06){
        // Athletic forward-crouched dive-start ready stance on wooden start pier!
        const breath = Math.sin(nowS * 2.6 + (mObj.strokePhase || 0)) * 0.025;
        mObj.bodyRollGroup.rotation.set(Math.PI * 0.34 + breath, 0, 0);
        mObj.bodyRollGroup.position.y = 1.08 + breath * 0.4;
        mObj.headPivot.rotation.set(0.32, 0, 0);
        // Ready-stance knees slightly bent, arms poised back/down
        mObj.legL.hip.rotation.x = 0.56;  mObj.legL.knee.rotation.x = -0.62; mObj.legL.ankle.rotation.x = 0.12;
        mObj.legR.hip.rotation.x = 0.24;  mObj.legR.knee.rotation.x = -0.42; mObj.legR.ankle.rotation.x = 0.16;
        poseArmLocalIK(THREE, mObj.armL, -0.26, 0.26, 0.08, -0.6, 0.8, 0.4);
        poseArmLocalIK(THREE, mObj.armR,  0.26, 0.26, 0.08,  0.6, 0.8, 0.4);
      } else {
        // Energetic upright sprint down the wooden start deck toward the ocean!
        const bounce = Math.abs(Math.sin(rPh)) * 0.14 * (1 - takeoffPrep * 0.65);
        const leanFwd = Math.PI * (0.40 - takeoffPrep * 0.12);
        mObj.bodyRollGroup.rotation.set(leanFwd, Math.sin(rPh) * 0.10, Math.sin(rPh) * 0.06);
        mObj.bodyRollGroup.position.y = 1.22 + bounce - takeoffPrep * 0.14;
        mObj.headPivot.rotation.set(0.20 + takeoffPrep * 0.18, 0, 0);

        const driveRunLeg = (leg, lp) => {
          const s = Math.sin(lp), c = Math.cos(lp);
          leg.hip.rotation.x = 0.28 + s * 0.72 * (1 - takeoffPrep * 0.35);
          leg.knee.rotation.x = -(0.16 + Math.max(0, -c) * 1.15 + takeoffPrep * 0.35);
          leg.ankle.rotation.x = c * 0.28;
        };
        driveRunLeg(mObj.legL, rPh);
        driveRunLeg(mObj.legR, rPh + Math.PI);

        // Cross-swinging running arms (pumping smoothly in opposite phase to legs, then swinging back for dive!)
        const driveRunArm = (arm, ap) => {
          const sw = Math.sin(ap);
          const side = arm.side;
          const tx = side * (0.28 - takeoffPrep * 0.04);
          const ty = (-0.28 * sw) * (1 - takeoffPrep) + (0.28 * takeoffPrep);
          const tz = (0.04 + 0.14 * Math.cos(ap)) * (1 - takeoffPrep) + (0.06 * takeoffPrep);
          poseArmLocalIK(THREE, arm, tx, ty, tz, side * 0.45, 0.85, 0.35);
        };
        driveRunArm(mObj.armL, rPh + Math.PI);
        driveRunArm(mObj.armR, rPh);
      }

      if (mObj.wakePlane) mObj.wakePlane.visible = false;
      for (const p of mObj.wakePuffs) p.visible = false;
      for (const sM of mObj.handSplashes) sM.visible = false;
      if (mObj.auraRing) mObj.auraRing.visible = false;
      return;
    }

    // -----------------------------------------------------------------------
    // PHASE 2: AIRBORNE PARABOLIC SWAN DIVE INTO THE OCEAN!
    // -----------------------------------------------------------------------
    if (stage === 'dive_air'){
      const u = Math.max(0, Math.min(1, (r.d - DIVE_TAKEOFF_D) / (DIVE_ENTRY_D - DIVE_TAKEOFF_D)));
      // Smooth takeoff (+38°) -> horizontal arch -> crisp headfirst entry (-42°)!
      const divePitch = 0.66 * (1 - u) * (1 - u) - 0.74 * u * u;
      mObj.bodyRollGroup.rotation.set(divePitch, 0, 0);
      mObj.bodyRollGroup.position.y = 0.52 * (1 - u) * (1 - u);
      mObj.swimmerRig.rotation.y = Math.max(-0.22, Math.min(0.22, -curveVal * 0.30));

      // Head tucked tightly between outstretched streamlined arms!
      mObj.headPivot.rotation.set(-0.18, 0, 0);

      // Arms sweep swiftly overhead into a razor-sharp streamline spear!
      const reachU = Math.min(1, u * 2.2);
      const ax = 0.24 * (1 - reachU) + 0.065 * reachU;
      const ay = 0.16 * (1 - reachU) + 0.02 * reachU;
      const az = -0.36 * (1 - reachU) - 0.96 * reachU;
      poseArmLocalIK(THREE, mObj.armL, -ax, ay, az, -0.5, 0.75, 0.2);
      poseArmLocalIK(THREE, mObj.armR,  ax, ay, az,  0.5, 0.75, 0.2);

      // Legs straight, unified, slight graceful arch & pointed toes!
      const archLeg = -0.10 * Math.sin(u * Math.PI);
      mObj.legL.hip.rotation.x = archLeg;   mObj.legL.knee.rotation.x = -0.05; mObj.legL.ankle.rotation.x = 0.34;
      mObj.legR.hip.rotation.x = archLeg;   mObj.legR.knee.rotation.x = -0.05; mObj.legR.ankle.rotation.x = 0.34;

      if (mObj.wakePlane) mObj.wakePlane.visible = false;
      for (const p of mObj.wakePuffs) p.visible = false;
      for (const sM of mObj.handSplashes) sM.visible = false;
      if (mObj.auraRing) mObj.auraRing.visible = false;
      return;
    }

    // -----------------------------------------------------------------------
    // PHASE 3: UNDERWATER STREAMLINE DOLPHIN-KICK GLIDE & RESURFACE!
    // -----------------------------------------------------------------------
    if (stage === 'dive_glide'){
      const u = Math.max(0, Math.min(1, (r.d - DIVE_ENTRY_D) / (SWIM_SURFACE_D - DIVE_ENTRY_D)));
      const dPh = nowS * 11.5 + (mObj.strokePhase || 0);
      // Curve smoothly from downward entry (-32°) -> level underwater glide -> upward breakout (+18°)!
      const glidePitch = u < 0.35
        ? (-0.56 * (1 - u / 0.35))
        : (Math.sin(((u - 0.35) / 0.65) * Math.PI) * 0.28);
      mObj.bodyRollGroup.rotation.set(glidePitch + Math.sin(dPh) * 0.08, 0, 0);
      mObj.bodyRollGroup.position.y = 0.02;
      mObj.headPivot.rotation.set(-0.14, 0, 0);

      // Streamline arms forward until near surface breakout
      poseArmLocalIK(THREE, mObj.armL, -0.075, 0.01, -0.96, -0.6, 0.7, 0.2);
      poseArmLocalIK(THREE, mObj.armR,  0.075, 0.01, -0.96,  0.6, 0.7, 0.2);

      // Synchronized underwater dolphin wave kick!
      const dHip  = Math.sin(dPh) * 0.34;
      const dKnee = -(0.08 + (0.5 + 0.5 * Math.sin(dPh - 0.85)) * 0.42);
      const dAnk  = Math.sin(dPh - 1.55) * 0.32;
      mObj.legL.hip.rotation.x = dHip; mObj.legL.knee.rotation.x = dKnee; mObj.legL.ankle.rotation.x = dAnk;
      mObj.legR.hip.rotation.x = dHip; mObj.legR.knee.rotation.x = dKnee; mObj.legR.ankle.rotation.x = dAnk;

      if (mObj.wakePlane){
        mObj.wakePlane.visible = true;
        mObj.wakePlane.material.opacity = 0.45 * u;
      }
      for (const sM of mObj.handSplashes) sM.visible = false;
      return;
    }

    // -----------------------------------------------------------------------
    // PHASE 4: FULL OPEN-WATER FREESTYLE CRAWL SWIM!
    // -----------------------------------------------------------------------
    const strokeRate = moving > 0.05 ? (3.3 + (rpm / 90) * 3.0 + sp * 0.95) : 0.65;
    mObj.strokePhase = (mObj.strokePhase || 0) + strokeRate * dt;
    const ph = mObj.strokePhase;

    const rollAmp = (0.56 + sp * 0.14) * moving + 0.03;
    const bodyRoll = Math.sin(ph) * rollAmp;
    const rigY = 0.035 + Math.sin(ph * 2) * 0.022 * moving + sp * 0.025;
    mObj.bodyRollGroup.rotation.z = bodyRoll;
    mObj.bodyRollGroup.rotation.x = 0.02 + Math.sin(ph * 2) * 0.026 * moving;
    mObj.bodyRollGroup.position.y = rigY;
    mObj.swimmerRig.rotation.y = Math.max(-0.22, Math.min(0.22, -curveVal * 0.40));

    const L1 = 0.34, L2 = 0.34;
    const cosInv = Math.cos(-bodyRoll), sinInv = Math.sin(-bodyRoll);

    function driveConnectedSwimArm(arm, armPh){
      const side = arm.side;
      const sx = side * 0.205, sy = 0.025, sz = -0.33;
      const reach = 0.48 + 0.52 * moving;
      const hx_w = side * (0.27 - 0.13 * Math.sin(armPh) - 0.03 * Math.cos(armPh));
      const hy_w = (-0.08 - 0.33 * Math.sin(armPh) + 0.06 * Math.cos(2 * armPh)) * reach - (1 - reach) * 0.10;
      const hz_w = -0.30 - (0.62 * Math.cos(armPh)) * reach;

      const hy0 = hy_w - rigY;
      const tx = hx_w * cosInv - hy0 * sinInv;
      const ty = hx_w * sinInv + hy0 * cosInv;
      const tz = hz_w;

      const rec = 0.5 - 0.5 * Math.sin(armPh);
      const px_w = side * (0.94 - 0.20 * rec);
      const py_w = 0.12 + 0.96 * rec;
      const pz_w = 0.12;
      const px = px_w * cosInv - py_w * sinInv;
      const py = px_w * sinInv + py_w * cosInv;
      const pz = pz_w;

      const ik = solve2BoneIK(sx, sy, sz, tx, ty, tz, L1, L2, px, py, pz);
      alignLimb(THREE, arm.upper, sx, sy, sz, ik.ex, ik.ey, ik.ez);
      arm.elbow.position.set(ik.ex, ik.ey, ik.ez);
      alignLimb(THREE, arm.forearm, ik.ex, ik.ey, ik.ez, ik.hx, ik.hy, ik.hz);
      arm.hand.position.set(ik.hx, ik.hy, ik.hz);
      arm.hand.quaternion.copy(arm.forearm.quaternion);
    }
    driveConnectedSwimArm(mObj.armL, ph);
    driveConnectedSwimArm(mObj.armR, ph + Math.PI);

    const breathCyc = ((ph * 0.5) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    let breathAmt = 0;
    if (breathCyc > 0.22 && breathCyc < 1.48){
      const bt = (breathCyc - 0.22) / 1.26;
      breathAmt = Math.sin(bt * Math.PI);
      breathAmt = breathAmt * breathAmt;
    }
    mObj.headPivot.rotation.z = -bodyRoll * 0.86 + breathAmt * 0.92 * moving;
    mObj.headPivot.rotation.x = -0.08 + breathAmt * 0.10 * moving;

    const kickPh = ph * 3.0;
    const kickAmp = (0.21 + sp * 0.13) * moving + 0.025;
    const driveWaveLeg = (leg, kp) => {
      leg.hip.rotation.x = Math.sin(kp) * kickAmp;
      const kneeWave = 0.5 + 0.5 * Math.sin(kp - 0.85);
      leg.knee.rotation.x = -(0.04 + kneeWave * (0.20 + sp * 0.12)) * (0.30 + 0.70 * moving);
      leg.ankle.rotation.x = Math.sin(kp - 1.55) * (0.22 + sp * 0.14) * moving;
    };
    driveWaveLeg(mObj.legL, kickPh);
    driveWaveLeg(mObj.legR, kickPh + Math.PI);

    // v21: hand-entry splash, forearm drip and kick spray (GPU particles)
    const FX = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.FX, seen = mObj.root.visible && mObj.root.position.z > -34 && mObj.root.position.z < 6;
    if (FX && seen && moving > 0.12 && dt > 0){
      const cl = Math.floor(ph / (Math.PI * 2)), cr = Math.floor((ph + Math.PI) / (Math.PI * 2));
      if (mObj.strokeL !== undefined && cl !== mObj.strokeL) FX.spray(mObj.root, -0.22, 0.08, -1.10, 20, 1.9 + sp, 0.95, 1.0);
      if (mObj.strokeR !== undefined && cr !== mObj.strokeR) FX.spray(mObj.root,  0.22, 0.08, -1.10, 20, 1.9 + sp, 0.95, 1.0);
      mObj.strokeL = cl; mObj.strokeR = cr;
      if (Math.random() < dt * (26 + sp * 30)) FX.spray(mObj.root, (Math.random() - 0.5) * 0.3, 0.06, 1.25, 3, 1.5 + sp * 1.2, 0.55, 1.15);
      if (Math.random() < dt * 10) FX.spray(mObj.root, (Math.random() - 0.5) * 0.5, 0.05, -0.5, 1, 0.6, 0.4, 1.3);
    }

    const cycL = (((ph) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    const cycR = (((ph + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    for (let i = 0; i < mObj.handSplashes.length; i++){
      const spM = mObj.handSplashes[i];
      const isL = spM.userData.side < 0;
      const cVal = isL ? cycL : cycR;
      const subIdx = spM.userData.idx;
      if (moving > 0.12 && cVal < 0.26){
        const u = cVal / 0.26;
        spM.visible = true;
        const spreadX = spM.userData.side * (0.24 + (subIdx % 3) * 0.08 + u * 0.34);
        const arcY = Math.sin(u * Math.PI) * (0.30 + sp * 0.22 + (subIdx % 3) * 0.08);
        const zPos = -1.04 + (subIdx % 3) * 0.11 + u * 0.52;
        spM.position.set(spreadX, 0.04 + arcY, zPos);
        const sc = (0.55 + u * 0.75) * (0.75 + sp * 0.45);
        spM.scale.set(sc, sc * 0.85, sc);
        spM.material.opacity = (1 - u) * 0.85 * moving;
      } else {
        spM.visible = false;
      }
    }

    if (mObj.wakePlane){
      mObj.wakePlane.visible = moving > 0.08;
      if (mObj.wakePlane.visible){
        const pulseW = 1.0 + Math.sin(nowS * 9.0 + ph) * 0.06;
        mObj.wakePlane.scale.set((0.88 + sp * 0.32) * pulseW, 1, 0.80 + sp * 0.45);
        mObj.wakePlane.material.opacity = (0.20 + sp * 0.18) * moving;
        mObj.wakePlane.position.y = 0.09;
      }
    }

    const wakeRate = 2.0 + sp * 2.0;
    for (let i = 0; i < mObj.wakePuffs.length; i++){
      const p = mObj.wakePuffs[i];
      if (moving < 0.08){ p.visible = false; continue; }
      const life = ((nowS * wakeRate) + p.userData.phaseOff) % 1;
      p.visible = true;
      const spread = p.userData.side * (0.12 + life * 0.48);
      p.position.set(spread, 0.055, 1.18 + life * (2.6 + sp * 1.3));
      const sc = (0.55 + life * (1.35 + sp * 0.55)) * moving;
      p.scale.set(sc, 1, sc * 1.25);
      p.material.opacity = Math.sin(life * Math.PI) * 0.62 * moving;
    }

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

  let oceanGroup = null;
  let oceanMesh = null, oceanUniforms = null;
  let buoyInst = null, buoyStripeInst = null, buoyTopInst = null;
  let godRayGroup = null, godRayMat = null;
  let oceanCloudGroup = null;
  let turnaroundGroup = null;
  let beachGroup = null, startBeachGroup = null, camYSmooth = null;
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
    const mHull = mkToon(THREE, '#d9a016', texToonGrad, { roughness:0.22, metalness:0.06 });
    const mRed  = mkToon(THREE, '#c42626', texToonGrad, { roughness:0.32 });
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
    const mHull = mkToon(THREE, '#e6ebef', texToonGrad, { roughness:0.18, metalness:0.08 });
    const mTrim = mkToon(THREE, '#0b5280', texToonGrad, { roughness:0.24, metalness:0.08 });
    const mMast = mkToon(THREE, '#b0bcc8', texToonGrad, { roughness:0.24, metalness:0.86 });
    const mSail = mkToon(THREE, sailColor || '#f4f4f0', texToonGrad, { side:THREE.DoubleSide, roughness:0.68 });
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
    const mTop = mkToon(THREE, '#3d5a73', texToonGrad, { roughness:0.15, metalness:0.08 });
    const mBot = mkToon(THREE, '#d4dce3', texToonGrad, { roughness:0.18, metalness:0.04 });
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

  function createStartBeachPier3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const sm = getSwimSandMaps(THREE), wm = getSwimWoodMaps(THREE);
    const mSand  = mkToon(THREE, '#e2cfa8', texToonGrad, { map:sm.map, normalMap:sm.norm, roughness:0.88, metalness:0.0 });
    const mWet   = mkToon(THREE, '#9c8660', texToonGrad, { map:sm.map, normalMap:sm.norm, roughness:0.16, metalness:0.05 });
    const mWood  = mkToon(THREE, '#a8845d', texToonGrad, { map:wm.map, normalMap:wm.norm, roughness:0.72, metalness:0.02 });
    const mWoodD = mkToon(THREE, '#6b4c30', texToonGrad, { map:wm.map, normalMap:wm.norm, roughness:0.80, metalness:0.02 });
    const mBlue  = mkToon(THREE, '#0284c7', texToonGrad);
    const mYel   = mkToon(THREE, '#facc15', texToonGrad);
    const mRed   = mkToon(THREE, '#ef4444', texToonGrad);
    const mWhite = mkToon(THREE, '#f8fafc', texToonGrad);
    const mTrunk = mkToon(THREE, '#7c4d25', texToonGrad);
    const mLeaf  = mkToon(THREE, '#2a8c3c', texToonGrad);

    // 1. Broad Golden Beach Shoreline behind the start deck (z = +5..+47m behind start line)
    const sand = new THREE.Mesh(new THREE.BoxGeometry(180, 2.5, 42), mSand);
    sand.position.set(0, 0.25, 26);
    const wetSlope = new THREE.Mesh(new THREE.BoxGeometry(180, 0.7, 14), mWet);
    wetSlope.rotation.x = -0.09;
    wetSlope.position.set(0, -0.05, 3.5);
    g.add(sand, wetSlope);

    // 2. Sturdy Ironman Wooden Start & Diving Pier extending out over the surf (d = -8m..+10m -> z = +8m..-10m, top y = 1.25m!)
    const pierW = 19.0, pierLen = 18.0;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(pierW, 0.34, pierLen), mWood);
    deck.position.set(0, START_DECK_Y - 0.17, -1.0);
    addOutline(THREE, deck, 1.008, 1.08, 1.008);
    g.add(deck);

    // Plank seam slats + Yellow side caution rails + Red/White Dive Takeoff Line at z = -9.6m!
    for (let pz = 7.2; pz >= -9.2; pz -= 1.25){
      const slat = new THREE.Mesh(new THREE.BoxGeometry(pierW - 0.6, 0.04, 0.12), mWoodD);
      slat.position.set(0, START_DECK_Y + 0.01, pz);
      g.add(slat);
    }
    for (const s of [-1, 1]){
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, pierLen), mYel);
      curb.position.set(s * (pierW * 0.5 - 0.22), START_DECK_Y + 0.09, -1.0);
      g.add(curb);
    }
    // Start Line at z = 0 & Dive Takeoff Stripe at z = -9.55m
    const startLine = new THREE.Mesh(new THREE.BoxGeometry(pierW - 1.2, 0.03, 0.48), mWhite);
    startLine.position.set(0, START_DECK_Y + 0.015, 0);
    const diveEdge = new THREE.Mesh(new THREE.BoxGeometry(pierW - 1.0, 0.04, 0.82), mRed);
    diveEdge.position.set(0, START_DECK_Y + 0.02, -9.55);
    const diveEdgeW = new THREE.Mesh(new THREE.BoxGeometry(pierW - 1.2, 0.045, 0.22), mWhite);
    diveEdgeW.position.set(0, START_DECK_Y + 0.024, -9.55);
    g.add(startLine, diveEdge, diveEdgeW);

    // Heavy Timber Support Pilings anchored into the seabed below the pier
    for (const px of [-8.8, -4.4, 0, 4.4, 8.8]){
      for (const pz of [6.5, 1.0, -4.5, -9.4]){
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.6, 8), mWoodD);
        pile.position.set(px, START_DECK_Y - 1.85, pz);
        g.add(pile);
      }
    }

    // 3. Grand IRONMAN SWIM START Arch Gate right over the start deck (z = -1.2m)!
    for (const s of [-1, 1]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 6.8, 10), mBlue);
      col.position.set(s * 8.6, START_DECK_Y + 3.4, -1.2);
      addOutline(THREE, col, 1.05, 1.02, 1.05);
      // Tall flutter flags at pier dive edge (z = -9.4m)
      const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), mWhite);
      fPole.position.set(s * 9.0, START_DECK_Y + 1.9, -9.4);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.95), s < 0 ? mRed : mYel);
      flag.position.set(s * 9.0, START_DECK_Y + 3.0, -8.9);
      g.add(col, fPole, flag);
    }
    const sTex = makeBannerTex(THREE, 'SWIM START · DIVE!', 'IRONMAN OPEN WATER 20KM · RUN & DIVE', '#0369a1', '#0ea5e9', '#fde047');
    const sMat = new THREE.MeshBasicMaterial({ map: sTex });
    const sBan = new THREE.Mesh(new THREE.BoxGeometry(18.6, 2.35, 1.1), [mBlue, mBlue, mBlue, mBlue, sMat, sMat]);
    sBan.position.set(0, START_DECK_Y + 7.2, -1.2);
    addOutline(THREE, sBan, 1.015, 1.04, 1.06);
    g.add(sBan);

    // 4. Tropical Palm Trees & Beach Umbrellas flanking the Start Beach!
    const umbCols = ['#ef4444', '#facc15', '#0284c7', '#ec4899', '#22c55e'];
    for (let i = -5; i <= 5; i++){
      if (Math.abs(i) <= 1) continue;
      const px = i * 11.8;
      const pz = 14 + Math.abs(i % 2) * 5;
      if (window.FUNRIDE_TREES && window.FUNRIDE_TREES.palm){
        const pt = window.FUNRIDE_TREES.palm({ height:8.8 + (Math.abs(i) % 3) * 1.4, radius:0.26, lean:(i < 0 ? 1.1 : -1.1), fronds:15, frond:3.6, leaflet:0.86, droop:0.65, tint: i % 2 ? '#2f6828' : '#3d7830', bark:'#6d563f', seed: 10 + Math.abs(i), coco: true });
        pt.position.set(px, 0.9, pz);
        pt.rotation.y = i * 1.1;
        g.add(pt);
      } else {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 8.6, 7), mTrunk);
        tr.position.set(px, 5.2, pz); g.add(tr);
      }
      const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), mYel);
      uPole.position.set(px + 3.0, 2.5, pz - 4.0);
      const uTop = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.85, 8), mkToon(THREE, umbCols[Math.abs(i) % umbCols.length], texToonGrad));
      uTop.position.set(px + 3.0, 3.9, pz - 4.0);
      g.add(uPole, uTop);
    }
    return g;
  }

  function createBeachShoreline3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const sm = getSwimSandMaps(THREE);
    const mSand  = mkToon(THREE, '#e0cca4', texToonGrad, { map:sm.map, normalMap:sm.norm, roughness:0.88 });
    const mWet   = mkToon(THREE, '#9c8660', texToonGrad, { map:sm.map, normalMap:sm.norm, roughness:0.16, metalness:0.05 });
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
      if (window.FUNRIDE_TREES && window.FUNRIDE_TREES.palm){
        const pt = window.FUNRIDE_TREES.palm({ height:8.6 + (Math.abs(i) % 3) * 1.5, radius:0.26, lean:(i < 0 ? 1.1 : -1.1), fronds:15, frond:3.6, leaflet:0.86, droop:0.65, tint: i % 2 ? '#2f6828' : '#3d7830', bark:'#6d563f', seed: 25 + Math.abs(i), coco: true });
        pt.position.set(px, 0.9, pz);
        pt.rotation.y = i * 1.3;
        g.add(pt);
      } else {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 8.5, 7), mTrunk);
        tr.position.set(px, 5.2, pz); g.add(tr);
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

    oceanMesh = window.FUNRIDE_WATER.createOcean();
    oceanGroup.add(oceanMesh);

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

    const BUOY_COUNT = 44;
    const bGeo = new THREE.CylinderGeometry(0.36, 0.44, 1.48, 12);
    bGeo.translate(0, 0.62, 0);
    const bMat = mkToon(THREE, '#d95414', texToonGrad, { roughness:0.26, metalness:0.06 });
    buoyInst = new THREE.InstancedMesh(bGeo, bMat, BUOY_COUNT);
    buoyInst.frustumCulled = false;

    const stGeo = new THREE.CylinderGeometry(0.39, 0.41, 0.28, 12);
    stGeo.translate(0, 0.92, 0);
    const stMat = new THREE.MeshBasicMaterial({ color:'#f8fafc' });
    buoyStripeInst = new THREE.InstancedMesh(stGeo, stMat, BUOY_COUNT);
    buoyStripeInst.frustumCulled = false;

    const topGeo = new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
    topGeo.translate(0, 1.36, 0);
    const topMat = mkToon(THREE, '#e8bc1c', texToonGrad, { roughness:0.24, metalness:0.06 });
    buoyTopInst = new THREE.InstancedMesh(topGeo, topMat, BUOY_COUNT);
    buoyTopInst.frustumCulled = false;

    oceanGroup.add(buoyInst, buoyStripeInst, buoyTopInst);

    turnaroundGroup = createTurnaroundArch3D(THREE, texToonGrad);
    turnaroundGroup.visible = false;
    oceanGroup.add(turnaroundGroup);

    beachGroup = createBeachShoreline3D(THREE, texToonGrad);
    beachGroup.visible = false;
    oceanGroup.add(beachGroup);

    startBeachGroup = createStartBeachPier3D(THREE, texToonGrad);
    startBeachGroup.visible = false;
    oceanGroup.add(startBeachGroup);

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
      updateSkyPalette('#2b3f86', '#d98a86', '#ffcf94', '#8f4438', true, 'coast', 'ocean_open');
      scene.fog.color.set('#e8ac86'); scene.fog.density = 0.00065;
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
      updateSkyPalette('#1a5c9e', '#5298cc', '#a8d4ec', '#165e84', true, 'coast', 'ocean_open');
      scene.fog.color.set('#8ec4df'); scene.fog.density = 0.00052;
      sunLight.color.set('#fff6e2'); sunLight.intensity = 1.12;
      hemiLight.intensity = 0.74;
      oceanUniforms.uDeepCol.value.set('#043659');
      oceanUniforms.uShallowCol.value.set('#148c9c');
      oceanUniforms.uSubsurfCol.value.set('#28c4b0');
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
    window.FUNRIDE_WATER.updateOcean(me.d, nowS, swellAmp, isNight ? oceanUniforms.uDeepCol.value : null, isNight ? oceanUniforms.uShallowCol.value : null, oceanUniforms.uSubsurfCol.value);
    godRayGroup.visible = false; oceanCloudGroup.visible = false;
    godRayMat.uniforms.uTime.value = nowS;

    if (!_instDummy) _instDummy = new THREE.Object3D();
    const buoySpacing = 30;
    const baseStep = Math.floor((me.d - 22) / buoySpacing);
    const BUOY_COUNT = buoyInst.count;
    const halfPairs = BUOY_COUNT / 2;
    for (let i = 0; i < halfPairs; i++){
      const dBuoy = (baseStep + i) * buoySpacing;
      const valid = dBuoy >= 28 && dBuoy <= (course.len - 18) && Math.abs(dBuoy - 10000) > 18;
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

    const nearFinishBeach = (course.len - me.d) < 430;
    if (nearFinishBeach){
      const sp = sampleSpinePosition(course.len);
      beachGroup.visible = true;
      beachGroup.position.set(sp.x, 0, sp.z);
      beachGroup.rotation.set(0, -sp.yaw, 0);
    } else {
      beachGroup.visible = false;
    }

    // Dedicated Start Beach & Wooden Diving Pier fixed accurately at d = 0!
    if (startBeachGroup){
      if (me.d < 360){
        startBeachGroup.visible = true;
        if (me.d <= 22){
          const sp0 = sampleSpinePosition(0);
          startBeachGroup.position.set(sp0.x, 0, sp0.z);
          startBeachGroup.rotation.set(0, -sp0.yaw, 0);
        } else {
          const backD = me.d - 22;
          const spB = sampleSpinePosition(backD);
          const extraBack = backD;
          startBeachGroup.position.set(
            spB.x - Math.sin(spB.yaw) * extraBack,
            0,
            spB.z + Math.cos(spB.yaw) * extraBack
          );
          startBeachGroup.rotation.set(0, -spB.yaw, 0);
        }
      } else {
        startBeachGroup.visible = false;
      }
    }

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

    let meHeightY = 0;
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

      // Determine Ironman Beach/Pier Start -> Parabolic Dive -> Splash Glide -> Freestyle Swim Stage!
      let swimStage = 'swim';
      let posY = wy;
      if (r.d < DIVE_TAKEOFF_D){
        swimStage = 'land';
        posY = START_DECK_Y;
      } else if (r.d < DIVE_ENTRY_D){
        swimStage = 'dive_air';
        const u = (r.d - DIVE_TAKEOFF_D) / (DIVE_ENTRY_D - DIVE_TAKEOFF_D);
        posY = START_DECK_Y * (1 - u) + (wy - 0.18) * u + Math.sin(u * Math.PI) * 1.48;
      } else if (r.d < SWIM_SURFACE_D){
        swimStage = 'dive_glide';
        const u = (r.d - DIVE_ENTRY_D) / (SWIM_SURFACE_D - DIVE_ENTRY_D);
        posY = wy - Math.sin(u * Math.PI) * 0.62;
        if (!mObj.didSplash){
          mObj.didSplash = true;
          mObj.splashT = 0.001;
          if (window.FUNRIDE_PARTICLES) window.FUNRIDE_PARTICLES.FX.burst(mObj.root, 170, 3.4, 1.1);
          if (r.me && typeof ctx.onDiveSplash === 'function') ctx.onDiveSplash();
        }
      }

      if (r.me) meHeightY = posY;
      mObj.root.position.set(sx, posY, sz);
      mObj.root.rotation.order = 'YXZ';
      mObj.root.rotation.set(0, -sp.yaw, 0);
      if (mObj.isSwimmer){
        const duel = S && S.arcade && S.arcade.duel;
        const isDuelTarget = !!(!r.me && duel && S.riders[duel.rivalIdx] === r);
        const feverActive = !!r.me && S && S.arcade && S.arcade.feverT > 0;
        animateSwimmer3D(mObj, r, dt, curCurve, nowS, isDuelTarget, feverActive, THREE, swimStage);
      }
    });

    const sprintBoost = Math.min(7.5, Math.max(0, ((me.rpm || 0) - 74) * 0.20) + (S.arcade && S.arcade.feverT > 0 ? 3.2 : 0));
    const baseFov = camModeIdx === 0 ? 55 : (camModeIdx === 1 ? 50 : 64);
    camera.fov += (baseFov + sprintBoost - camera.fov) * Math.min(1, dt * 3.8);
    camera.updateProjectionMatrix();

    const pSp = sampleSpinePosition(me.d);
    const lookSp = sampleSpinePosition(me.d + 28);
    const meWaveY = waveHeightAt(pSp.x, pSp.z - me.d, nowS, swellAmp) * 0.28;
    const isStartSeq = me.d < SWIM_SURFACE_D + 4;
    const targetCamOffY = me.d < DIVE_TAKEOFF_D
      ? (START_DECK_Y + 1.45)
      : (me.d < DIVE_ENTRY_D ? (meHeightY + 0.85) : (me.d < SWIM_SURFACE_D ? Math.max(0.25, meHeightY + 0.35) : 0));
    if (camYSmooth === null || me.d < 0.2) camYSmooth = targetCamOffY;
    camYSmooth += (targetCamOffY - camYSmooth) * Math.min(1, dt * 5.2);

    if (camModeIdx === 0){
      const extraZ = isStartSeq ? 1.15 : 0;
      camera.position.set(pSp.x, 1.85 + meWaveY + camYSmooth, pSp.z + 3.65 + extraZ);
      camera.lookAt(lookSp.x, -0.50 + camYSmooth * 0.45, lookSp.z);
    } else if (camModeIdx === 1){
      // high angle: crane shot over the whole pack
      camera.position.set(pSp.x, 7.8 + meWaveY + camYSmooth * 0.5, pSp.z + 8.6);
      camera.lookAt(pSp.x + (lookSp.x - pSp.x) * 0.25, 0.1 + camYSmooth * 0.5, pSp.z - 6);
    } else {
      const fpvY = me.d < DIVE_TAKEOFF_D ? (START_DECK_Y + 1.48) : (me.d < DIVE_ENTRY_D ? (meHeightY + 0.55) : (0.58 + meWaveY * 1.2));
      camera.position.set(pSp.x, fpvY, pSp.z - 0.65);
      camera.lookAt(lookSp.x, Math.max(-0.2, fpvY - 0.45), lookSp.z);
    }
    camera.up.set(0, 1, 0);

    sunLight.position.set(24, 46, 26);
    sunLight.target.position.set(0, 0, -10);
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
