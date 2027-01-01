/* =========================================================================
   FUN-RIDE 3D (펀라) — Grand Derby 30km Horse Racing & Steeplechase (horse_derby.js v23)
   - Film-Grade Anatomical Sculpted Thoroughbred Racehorses (LatheGeometry Torso,
     Tapered Loft Neck, Refined Equine Head, Multi-Strand Flowing Mane & Tail,
     Contoured Curved Racing Saddle & Numbered Saddlecloth, Bridle & Reins!)
   - True FUNRIDE_HUMAN Sculpted Pixar-Grade Crouched Racing Jockey (sculptBody +
     vented helmet + mirror goggles + long silk sleeves + white breeches + tall boots!)
   - 8 Playable Mounts: 6 Classic Thoroughbreds + Mini Pony + Star Unicorn!
   - Rich Racecourse Scenery: Continuous Paired White Rails w/ Boxwood Hedge,
     Royal Grandstands w/ Crowd Texture, Live Tote Board, Ceremonial Floral Arches,
     Pennant Flagpoles, English Stone Cottages, Rotating Windmills & 4 Detailed Hurdles!
   ========================================================================= */
(function(){
  const HORSE_ROSTER = [
    {
      id:'royal_bay', name:'로열 베이', icon:'🐎', num:1, tactic:'선행', style:'steady',
      sub:'적갈색 서러브레드 · 밸런스 · 크림슨 실크',
      coat:'#8c441c', mane:'#1a110b', belly:'#b26938', socks:'#f4efe6', hoof:'#1a1715',
      silk:'#dc2626', silk2:'#fde047', stripe2:'#ffffff', helmet:'#dc2626', saddle:'#3b2314',
      scale:1.00, jumpBonus:1.00, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'snow_prince', name:'스노우 프린스', icon:'🤍', num:2, tactic:'선입', style:'steady',
      sub:'순백의 백마 · 안정적 도약 · 로열 블루 실크',
      coat:'#eeece6', mane:'#d4d0c8', belly:'#ffffff', socks:'#e6e2da', hoof:'#2e2b29',
      silk:'#2563eb', silk2:'#ffffff', stripe2:'#fde047', helmet:'#2563eb', saddle:'#1e293b',
      scale:1.02, jumpBonus:1.04, dirtBonus:1.00, pattern:'fur'
    },
    {
      id:'black_thunder', name:'블랙 썬더', icon:'🖤', num:3, tactic:'추입', style:'sprinter',
      sub:'칠흑빛 흑마 · 라스트 폭풍 추입 · 골드 실크',
      coat:'#1d1e26', mane:'#0a0a0e', belly:'#2d303c', socks:'#f8fafc', hoof:'#0e0e12',
      silk:'#eab308', silk2:'#111827', stripe2:'#ffffff', helmet:'#111827', saddle:'#451a03',
      scale:1.03, jumpBonus:1.02, dirtBonus:1.01, pattern:'fur'
    },
    {
      id:'red_hare', name:'크림슨 적토마', icon:'🔥', num:4, tactic:'도주', style:'climber',
      sub:'불꽃 적토마 · 더트 업힐 강자 · 에메랄드 실크',
      coat:'#9e2a18', mane:'#320d07', belly:'#c84d30', socks:'#f5e6d8', hoof:'#1a1412',
      silk:'#059669', silk2:'#fde047', stripe2:'#ffffff', helmet:'#047857', saddle:'#3f1d0e',
      scale:1.04, jumpBonus:1.03, dirtBonus:1.05, pattern:'fur'
    },
    {
      id:'golden_derby', name:'골든 더비', icon:'✨', num:5, tactic:'선행', style:'attacker',
      sub:'황금 팔로미노 · 평지 스프린터 · 퍼플 실크',
      coat:'#d49538', mane:'#fff7dc', belly:'#edc06a', socks:'#fffaf0', hoof:'#2b221a',
      silk:'#7c3aed', silk2:'#fde047', stripe2:'#ffffff', helmet:'#6d28d9', saddle:'#4c2a12',
      scale:1.01, jumpBonus:1.01, dirtBonus:1.01, pattern:'fur'
    },
    {
      id:'appaloosa', name:'스팟 아팔루사', icon:'🤠', num:6, tactic:'선입', style:'climber',
      sub:'얼룩 점박이 명마 · 장애물 특화 · 오렌지 실크',
      coat:'#e8dfd2', mane:'#3d281a', belly:'#ffffff', socks:'#6b4428', hoof:'#26201c',
      silk:'#ea580c', silk2:'#ffffff', stripe2:'#fde047', helmet:'#ea580c', saddle:'#5c3317',
      scale:0.99, jumpBonus:1.07, dirtBonus:1.03, pattern:'cheetah'
    },
    {
      id:'mini_pony', name:'미니 포니', icon:'🐴', num:7, tactic:'도주', style:'attacker',
      sub:'귀여운 꼬마 조랑말 · 초고속 뜀박질 · 핑크 실크',
      coat:'#b87442', mane:'#fff2d8', belly:'#e8b88c', socks:'#ffffff', hoof:'#2e2018',
      silk:'#ec4899', silk2:'#38bdf8', stripe2:'#ffffff', helmet:'#db2777', saddle:'#7c2d12',
      scale:0.78, isPony:true, jumpBonus:1.06, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'unicorn', name:'스타 유니콘', icon:'🦄', num:8, tactic:'추입', style:'sprinter',
      sub:'황금 뿔 · 무지개 갈기 & 스파크 · 로열 스타 실크',
      coat:'#f9f6ff', mane:'#f472b6', belly:'#fff5fc', socks:'#e0f2fe', hoof:'#f59e0b',
      silk:'#0ea5e9', silk2:'#f472b6', stripe2:'#fde047', helmet:'#facc15', saddle:'#6d28d9',
      scale:1.02, isUnicorn:true, jumpBonus:1.08, dirtBonus:1.02, pattern:'fur'
    }
  ];

  const HORSE_MAP = {};
  HORSE_ROSTER.forEach(h => { HORSE_MAP[h.id] = h; });
  function getHorseById(id){ return HORSE_MAP[id] || HORSE_ROSTER[0]; }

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
    if (ex.pat) m.userData.pat = 1;
    return m;
  }

  function makeLatheBody(THREE, profPts, segs, sx, sy, mat){
    const vecs = profPts.map(p => new THREE.Vector2(Math.max(0.002, p[0]), p[1]));
    const geo = new THREE.LatheGeometry(vecs, segs || 16);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx || 1, sy || 1, 1);
    return m;
  }

  function makeTaperedLoft(THREE, ptsArr, r0, r1, segs, radSegs, mat){
    const pts = ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const frames = curve.computeFrenetFrames(segs, false);
    const verts = [], uvs = [], idx = [];
    const stride = radSegs + 1;
    for (let i = 0; i <= segs; i++){
      const t = i / segs;
      const c = curve.getPointAt(t), N = frames.normals[i], B = frames.binormals[i];
      const rad = r0 + (r1 - r0) * Math.pow(t, 0.85);
      for (let j = 0; j <= radSegs; j++){
        const u = j / radSegs, a = u * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
        verts.push(c.x + rad * (cs * N.x + sn * B.x), c.y + rad * (cs * N.y + sn * B.y), c.z + rad * (cs * N.z + sn * B.z));
        uvs.push(u, t);
      }
      if (i < segs){
        for (let j = 0; j < radSegs; j++){
          const a = i * stride + j, b = a + 1, cc = (i + 1) * stride + j, d = cc + 1;
          idx.push(a, b, cc, b, d, cc);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.userData.ring = stride;
    return m;
  }

  function makeTube(THREE, ptsArr, rad, segs, radSegs, mat){
    const pts = ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, segs || 10, rad, radSegs || 8, false), mat);
  }

  /* =========================================================================
     1. PIXAR-GRADE SCULPTED HUMAN JOCKEY (Powered by FUNRIDE_HUMAN.sculptBody!)
     ========================================================================= */
  let _jockeyPatternReady = false;
  let _jockeyBodyCache = null;

  function registerJockeyShader(J, s){
    if (_jockeyPatternReady || !window.FUNRIDE_GFX) return;
    _jockeyPatternReady = true;
    const v = p => `vec3( ${p.x.toFixed(5)}, ${p.y.toFixed(5)}, ${p.z.toFixed(5)} )`;
    window.FUNRIDE_GFX.PATTERNS['human_jockey'] = `
    if ( vPat.x > -5.0 ){
      vec3 hq = vBind - ${v(J.hip)}; float S = ${s.toFixed(4)};
      float T = dot( hq, ${v(J.up)} ) / ${J.len.toFixed(5)}, bk = dot( hq, ${v(J.back)} ) / S, X = dot( hq, ${v(J.right)} ) / S;
      float fw = fwidth( T ) + 0.002, fx = fwidth( X ) + 0.0008, ao = vPat.w;
      vec3 skin = uKit[ 5 ] * ( 0.97 + 0.06 * n3( vBind * 1.6 ) );
      #define EDGE( a, val, w ) smoothstep( ( a ) - ( w ), ( a ) + ( w ), val )
      vec3 c = uKit[ 0 ];
      // Racing jockey diagonal sash & chevron chest/back stripe!
      float diag = T + X * 1.65;
      float sash = EDGE( 0.34, diag, fw * 2.0 ) * ( 1.0 - EDGE( 0.56, diag, fw * 2.0 ) );
      c = mix( c, uKit[ 1 ], sash );
      float vee = abs( X ) * 0.55;
      float vband = EDGE( 0.68, T + vee, fw ) * ( 1.0 - EDGE( 0.80, T + vee, fw ) );
      c = mix( c, uKit[ 2 ], vband * 0.85 );
      // White riding breeches below waist (T < 0.08) + neat collar (T > 0.94)
      c = mix( uKit[ 4 ], c, EDGE( 0.08, T, fw ) );
      c = mix( c, uKit[ 1 ], EDGE( 0.94, T, fw ) );
      float sk = EDGE( 1.03, T, fw ); c = mix( c, skin, sk );
      float t = vPat.z, ft = min( fwidth( t ), 0.08 ) + 0.004;
      float am = smoothstep( -0.0015, 0.0015, vPat.x ), lm = smoothstep( -0.0015, 0.0015, vPat.y ) * ( 1.0 - am );
      // Long silk sleeves with accent armband + black riding gloves
      vec3 ac = mix( uKit[ 3 ], uKit[ 1 ], EDGE( 0.65, t, ft ) * ( 1.0 - EDGE( 0.92, t, ft ) ) );
      float gl = EDGE( 1.84, t, ft ); ac = mix( ac, uKit[ 9 ], gl );
      // White riding breeches over thigh & knee -> tall glossy black leather boots (t > 1.14)
      vec3 lc = uKit[ 4 ];
      float boot = EDGE( 1.14, t, ft );
      lc = mix( lc, uKit[ 7 ], boot );
      float cuff = EDGE( 1.14, t, ft ) * ( 1.0 - EDGE( 1.24, t, ft ) );
      lc = mix( lc, vec3( 0.42, 0.24, 0.11 ), cuff );
      c = mix( c, ac, am ); c = mix( c, lc, lm );
      float isSkin = sk * ( 1.0 - am ) * ( 1.0 - lm );
      float isLeather = max( boot * lm, gl * am );
      vec3 fp = vBind / S; float fold = n3( fp * vec3( 1.6, 3.2, 1.9 ) + n3( fp * 1.1 ) * 0.5 );
      gPatH = ( 1.0 - isSkin ) * smoothstep( 0.25, 0.75, fold ) * 0.011 * S;
      diffuseColor.rgb = c * ( 0.44 + 0.56 * ao ) * mix( 0.91 + 0.16 * fold, 1.0, isSkin );
      gSss = mix( 0.10, 0.92, isSkin ) * ( 0.6 + 0.4 * vPBR.z );
      roughnessFactor = mix( mix( 0.62, 0.46, isSkin ), 0.24, isLeather );
    }`;
  }

  function buildSculptedJockey(THREE, spec){
    const A = window.FUNRIDE_ACTOR, H = window.FUNRIDE_HUMAN;
    const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z);
    const HEAD = 1.22, S = 0.92;

    const jockeyRoot = new THREE.Group();
    const node = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); p.add(g); return g; };

    const pelvisNode = node(jockeyRoot, 0, 0.28, 0.18);
    const torsoNode  = node(pelvisNode, 0, 0.03, -0.02);
    torsoNode.rotation.x = -0.96;
    const headNode   = node(torsoNode, 0, 0.49, -0.02);
    headNode.rotation.x = 0.78;

    const hg = node(headNode, 0, 0.055, -0.01);
    hg.scale.setScalar(HEAD * S);
    if (H && H.headGear) H.headGear(hg, 'bike');

    // Verified exact torsoNode local coordinates so jockey hands grip reins cleanly above horse withers!
    const armL = { upper: node(torsoNode, -0.17, 0.43, -0.02), fore: node(torsoNode, -0.21, 0.422, -0.234), hand: node(torsoNode, -0.14, 0.650, -0.345) };
    const whipPivot = node(torsoNode, 0.17, 0.43, -0.02);
    const armR = { upper: whipPivot, fore: node(whipPivot, 0.04, -0.008, -0.214), hand: node(whipPivot, -0.03, 0.220, -0.325) };

    const mCrop = mkMat(THREE, '#18181b', { roughness:0.35, soft:false });
    const mGrip = mkMat(THREE, spec.silk2 || '#facc15', { roughness:0.45, soft:false });
    const cropShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 0.56, 6), mCrop);
    cropShaft.rotation.x = -0.85;
    cropShaft.position.set(0.02, 0.14, 0.18);
    const cropPop = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 0.08), mGrip);
    cropPop.position.set(0.02, 0.34, 0.38);
    armR.hand.add(cropShaft, cropPop);

    const legL = { thigh: node(pelvisNode, -0.22, -0.04, -0.02), calf: node(pelvisNode, -0.28, -0.14, -0.26), foot: node(pelvisNode, -0.27, -0.46, -0.10) };
    const legR = { thigh: node(pelvisNode,  0.22, -0.04, -0.02), calf: node(pelvisNode,  0.28, -0.14, -0.26), foot: node(pelvisNode,  0.27, -0.46, -0.10) };

    const jRig = { pelvisNode, torsoNode, headNode, whipPivot, armL, armR, legL, legR };
    jockeyRoot.userData.rig = jRig;
    jockeyRoot.updateMatrixWorld(true);

    if (A && H && H.sculptBody){
      const hip  = H.pt(torsoNode, 0, -0.02, 0.02);
      const neck = H.pt(torsoNode, 0, 0.46, 0.0);
      const up = neck.clone().sub(hip), len = up.length(); up.normalize();
      const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize();
      const Hframe = H.frame(headNode);
      Hframe.c = H.pt(headNode, 0, 0.055, -0.01);

      const mesh = A.fuse(jockeyRoot, jRig, {
        pattern: 'human_jockey',
        rigid: () => true,
        extra: ({ boneIdx: bi, chunks }) => {
          const B = { pelvis: bi(pelvisNode), torso: bi(torsoNode), head: bi(headNode) };
          const arms = [[-1, armL], [1, armR]].map(([side, a]) => {
            const sh = H.pt(a.upper, 0, 0, 0), el = H.pt(a.fore, 0, 0, 0), wr = H.pt(a.hand, 0, 0, 0);
            return { side, sh, el, wr, hand: v3(-side * 0.12, -0.15, -1).normalize(), handSide: v3(1, 0, 0), curl: 1, bones: [bi(a.upper), bi(a.fore), bi(a.hand)] };
          });
          const legs = [[-1, legL], [1, legR]].map(([side, l]) => {
            const hp = H.pt(pelvisNode, side * 0.13, -0.03, 0.02);
            const kn = H.pt(l.calf, 0, 0, 0);
            const an = H.pt(l.foot, 0, 0, 0);
            return { side, hip: hp, kn, an, toe: v3(0, -0.12, -1).normalize(), down: v3(0, -1, 0.12).normalize(), bones: [bi(l.thigh), bi(l.calf), bi(l.foot)] };
          });
          const J = { hip, up, back, right, neck, len, head: Hframe, headScale: HEAD, arms, legs, kneeFwd: v3(0, 0.25, -1).normalize() };
          registerJockeyShader(J, S);
          const sig = [B.pelvis, B.torso, B.head, ...arms.flatMap(a => a.bones), ...legs.flatMap(l => l.bones)].join();
          if (!_jockeyBodyCache || _jockeyBodyCache.sig !== sig){
            _jockeyBodyCache = {
              sig,
              c: [H.sculptBody(J, B, S, 64, 0.0175), H.helmet(Hframe, S * HEAD, B.head, 64)]
            };
          }
          chunks.push(..._jockeyBodyCache.c);
        }
      });
      mesh.material = A.actorMaterial('human_jockey');
    }
    return { jockeyRoot, jRig };
  }

  /* =========================================================================
     2. FILM-GRADE ANATOMICAL THOROUGHBRED RACEHORSE + CONTOURED SADDLE + REINS
     ========================================================================= */
  function buildHorseOnly(spec, THREE, texShadow){
    const horseRoot = new THREE.Group();
    const scaleGroup = new THREE.Group();
    scaleGroup.scale.setScalar(spec.scale || 1.0);
    horseRoot.add(scaleGroup);

    if (texShadow){
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 2.75),
        new THREE.MeshBasicMaterial({ map:texShadow, transparent:true, opacity:0.52, depthWrite:false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.03, 0);
      sh.userData.noShadow = true;
      scaleGroup.add(sh);
    }

    const mCoat    = mkMat(THREE, spec.coat,   { roughness:0.60, pat:1 });
    const mMane    = mkMat(THREE, spec.mane,   { roughness:0.74 });
    const mSock    = mkMat(THREE, spec.socks,  { roughness:0.62 });
    const mHoof    = mkMat(THREE, spec.hoof,   { roughness:0.26, metalness:0.12, soft:false });
    const mSaddle  = mkMat(THREE, spec.saddle, { roughness:0.38, metalness:0.06, soft:false });
    const mLeather = mkMat(THREE, '#211812',   { roughness:0.36, soft:false });
    const mMetal   = mkMat(THREE, '#e2e8f0',   { roughness:0.18, metalness:0.86, soft:false });
    const mGold    = mkMat(THREE, '#facc15',   { roughness:0.24, metalness:0.65, soft:false });
    const mHorn    = mkMat(THREE, '#fde047',   { roughness:0.16, metalness:0.74, emissive:'#f59e0b', emissiveIntensity:0.42, soft:false });
    const mCloth   = mkMat(THREE, spec.silk,   { roughness:0.52, soft:false });
    const mClothB  = mkMat(THREE, spec.silk2,  { roughness:0.48, soft:false });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 1.28, 0);
    scaleGroup.add(bodyGroup);

    const torsoProf = [
      [0.02, -0.92], [0.24, -0.82], [0.35, -0.60], [0.34, -0.32],
      [0.29, -0.05], [0.33,  0.26], [0.36,  0.54], [0.27,  0.78], [0.02, 0.90]
    ];
    const torso = makeLatheBody(THREE, torsoProf, 16, 0.80, 0.98, mCoat);
    torso.position.set(0, 0.02, 0.0);
    bodyGroup.add(torso);

    const withers = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mCoat);
    withers.scale.set(0.76, 1.05, 1.35);
    withers.position.set(0, 0.24, -0.44);
    bodyGroup.add(withers);

    // Contoured Curved Saddlecloth & English Racing Saddle (Zero Flat Bricks!)
    const clothGeo = new THREE.CylinderGeometry(0.325, 0.325, 0.68, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
    clothGeo.rotateZ(Math.PI / 2);
    clothGeo.rotateY(Math.PI / 2);
    const clothMesh = new THREE.Mesh(clothGeo, mCloth);
    clothMesh.scale.set(0.94, 1.08, 1.0);
    clothMesh.position.set(0, 0.06, -0.02);
    clothMesh.material.side = THREE.DoubleSide;
    bodyGroup.add(clothMesh);

    const trimGeo = new THREE.CylinderGeometry(0.332, 0.332, 0.71, 16, 1, true, -Math.PI * 0.44, Math.PI * 0.88);
    trimGeo.rotateZ(Math.PI / 2);
    trimGeo.rotateY(Math.PI / 2);
    const trimMesh = new THREE.Mesh(trimGeo, mClothB);
    trimMesh.scale.set(0.94, 1.08, 0.14);
    trimMesh.position.set(0, 0.06, 0.30);
    trimMesh.material.side = THREE.DoubleSide;
    bodyGroup.add(trimMesh);

    const seatCurve = makeTube(THREE, [[0, 0.37, -0.24], [0, 0.32, 0.0], [0, 0.38, 0.24]], 0.145, 10, 10, mSaddle);
    seatCurve.scale.set(1.42, 0.45, 1.0);
    bodyGroup.add(seatCurve);

    for (const s of [-1, 1]){
      const flap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mSaddle);
      flap.scale.set(0.20, 1.15, 0.92);
      flap.position.set(s * 0.28, 0.12, -0.04);
      flap.rotation.z = s * 0.18;
      // Stirrup leather strap + steel stirrup iron directly under jockey's riding boots!
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.28, 0.026), mLeather);
      strap.position.set(s * 0.29, 0.18, 0.02);
      const iron = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 6, 12), mMetal);
      iron.position.set(s * 0.29, 0.04, 0.02);
      bodyGroup.add(flap, strap, iron);
    }
    const girth = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.022, 6, 18), mLeather);
    girth.scale.set(0.84, 1.06, 1.0);
    girth.position.set(0, 0.02, -0.14);
    bodyGroup.add(girth);

    // Graceful Arched Tapering Thoroughbred Neck + Flowing Mane Locks
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.14, -0.68);
    bodyGroup.add(neckPivot);

    neckPivot.add(makeTaperedLoft(THREE, [[0, -0.06, 0.12], [0, 0.24, -0.12], [0, 0.56, -0.28], [0, 0.80, -0.38]], 0.215, 0.125, 12, 10, mCoat));

    const rainbowCols = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#38bdf8', '#a855f7', '#ec4899'];
    for (let i = 0; i < 7; i++){
      const t = i / 6;
      const mc = spec.isUnicorn
        ? mkMat(THREE, rainbowCols[i], { roughness:0.48, emissive:rainbowCols[i], emissiveIntensity:0.24 })
        : mMane;
      neckPivot.add(makeTaperedLoft(
        THREE,
        [
          [0, 0.06 + t * 0.72, 0.14 - t * 0.44],
          [0.05 * (i % 2 === 0 ? 1 : -1), 0.10 + t * 0.72, 0.24 - t * 0.40],
          [0.09 * (i % 2 === 0 ? 1 : -1), 0.00 + t * 0.70, 0.34 - t * 0.36]
        ],
        0.058, 0.018, 6, 6, mc
      ));
    }

    // Refined Sculpted Equine Head + Leather Bridle + Curved Reins
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.80, -0.38);
    neckPivot.add(headPivot);

    const headProf = [
      [0.02, -0.18], [0.11, -0.14], [0.145, -0.02], [0.125, 0.14],
      [0.092, 0.30], [0.078, 0.46], [0.055, 0.54], [0.02, 0.57]
    ];
    const skull = makeLatheBody(THREE, headProf, 14, 0.82, 0.90, mCoat);
    skull.rotation.x = -0.42;
    skull.position.set(0, -0.04, -0.06);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mCoat);
    cheek.scale.set(0.95, 0.92, 0.96);
    cheek.position.set(0, -0.06, -0.02);
    headPivot.add(skull, cheek);

    const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 6, 14), mLeather);
    noseband.position.set(0, -0.18, -0.36);
    noseband.rotation.x = 0.55;
    const browband = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 6, 14), mGold);
    browband.position.set(0, 0.05, -0.12);
    browband.rotation.x = 0.85;
    headPivot.add(noseband, browband);

    for (const s of [-1, 1]){
      const bitRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 10), mMetal);
      bitRing.rotation.y = Math.PI / 2;
      bitRing.position.set(s * 0.078, -0.25, -0.40);
      const cheekStr = makeTube(THREE, [[s*0.095, 0.04, -0.06], [s*0.082, -0.24, -0.40]], 0.009, 5, 5, mLeather);
      const rein = makeTube(THREE, [[s*0.082, -0.25, -0.40], [s*0.14, -0.22, -0.05], [s*0.15, -0.16, 0.34]], 0.009, 8, 5, mLeather);
      headPivot.add(bitRing, cheekStr, rein);
    }

    for (const s of [-1, 1]){
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.17, 7), mCoat);
      ear.position.set(s * 0.082, 0.14, -0.01);
      ear.rotation.z = -s * 0.16;
      ear.rotation.x = -0.12;
      headPivot.add(ear);
    }

    if (window.FUNRIDE_ACTOR && window.FUNRIDE_ACTOR.addEyes){
      window.FUNRIDE_ACTOR.addEyes(headPivot, 0.104, -0.01, -0.15, 0.034, spec.isUnicorn ? '#38bdf8' : '#2a160c');
    }

    if (spec.isUnicorn){
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.44, 12), mHorn);
      horn.position.set(0, 0.18, -0.22);
      horn.rotation.x = -0.68;
      headPivot.add(horn);
    }

    // Lush Multi-Strand Cascading Tail (5 Tapered Flowing Locks!)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.14, 0.84);
    bodyGroup.add(tailPivot);

    const tailLocks = [
      [0.00,  0.00, 0.068, 0.020, 0.92],
      [-0.05, 0.02, 0.052, 0.016, 0.82],
      [ 0.05, 0.02, 0.052, 0.016, 0.82],
      [-0.03,-0.04, 0.048, 0.015, 0.76],
      [ 0.03,-0.04, 0.048, 0.015, 0.76]
    ];
    tailLocks.forEach(([ox, oy, r0, r1, L], idx) => {
      const tMat = spec.isUnicorn
        ? mkMat(THREE, rainbowCols[(idx + 2) % rainbowCols.length], { roughness:0.48, emissive:rainbowCols[(idx + 2) % rainbowCols.length], emissiveIntensity:0.20 })
        : mMane;
      tailPivot.add(makeTaperedLoft(
        THREE,
        [
          [ox * 0.4, oy * 0.4, 0.0],
          [ox * 1.1, oy - 0.10, 0.24 * L],
          [ox * 1.5, oy - 0.36 * L, 0.48 * L],
          [ox * 1.2, oy - 0.72 * L, 0.56 * L]
        ],
        r0, r1, 8, 7, tMat
      ));
    });

    // Anatomical Muscular 3-Segment Thoroughbred Legs
    function makeHorseLeg(side, isFront){
      const hip = new THREE.Group();
      hip.position.set(side * (isFront ? 0.195 : 0.205), -0.04, isFront ? -0.58 : 0.58);
      bodyGroup.add(hip);

      const upperCap = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.135 : 0.175, 10, 8), mCoat);
      upperCap.scale.set(0.78, 1.18, 1.15);
      hip.add(upperCap);

      const upperLen = isFront ? 0.56 : 0.60;
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(isFront ? 0.108 : 0.138, 0.064, upperLen, 10), mCoat);
      upper.position.set(0, -upperLen * 0.5, 0);
      hip.add(upper);

      const knee = new THREE.Group();
      knee.position.set(0, -upperLen, 0);
      hip.add(knee);

      const kBall = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 7), mCoat);
      knee.add(kBall);

      const lowerLen = 0.54;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.040, lowerLen, 9), mSock);
      lower.position.set(0, -lowerLen * 0.5, 0);

      const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), mSock);
      fetlock.position.set(0, -lowerLen, 0.01);
      const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.11, 7), mSock);
      pastern.position.set(0, -lowerLen - 0.045, -0.025);
      pastern.rotation.x = 0.42;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.10, 8), mHoof);
      hoof.scale.set(0.95, 1.0, 1.15);
      hoof.position.set(0, -lowerLen - 0.095, -0.048);
      knee.add(lower, fetlock, pastern, hoof);

      return { hip, knee, side, isFront };
    }
    const legFL = makeHorseLeg(-1, true);
    const legFR = makeHorseLeg( 1, true);
    const legRL = makeHorseLeg(-1, false);
    const legRR = makeHorseLeg( 1, false);

    const jockeyPivot = new THREE.Group();
    jockeyPivot.position.set(0, 0.28, -0.04);
    bodyGroup.add(jockeyPivot);

    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.86, 28),
      new THREE.MeshBasicMaterial({ color:'#facc15', transparent:true, opacity:0.46, side:THREE.DoubleSide, depthWrite:false })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.set(0, 0.05, 0);
    auraRing.visible = false;
    auraRing.userData.noShadow = true;
    horseRoot.add(auraRing);

    return {
      root: horseRoot, scaleGroup, bodyGroup, neckPivot, headPivot, tailPivot,
      legFL, legFR, legRL, legRR, jockeyPivot, auraRing
    };
  }

  function createHorseRider3D(horseId, skinHex, THREE, texToonGrad, texShadow){
    const spec = getHorseById(horseId);
    const key = `horse_v23_${spec.id}`;
    if (window.FUNRIDE_ACTOR && window.FUNRIDE_ACTOR.instance){
      const rig = window.FUNRIDE_ACTOR.instance(key, () => {
        const hParts = buildHorseOnly(spec, THREE, texShadow);
        window.FUNRIDE_ACTOR.fuse(hParts.root, hParts, {
          pattern: spec.pattern || 'fur',
          h: spec.isPony ? 0.022 : 0.026,
          k: spec.isPony ? 0.072 : 0.088,
          sigma: 0.046,
          minR: 0.038,
          sss: 0.38
        });
        const { jockeyRoot, jRig } = buildSculptedJockey(THREE, spec);
        hParts.jockeyPivot.add(jockeyRoot);

        const fullRig = Object.assign({}, hParts, {
          jockeyRoot,
          jPelvis: jRig.pelvisNode,
          jTorso:  jRig.torsoNode,
          jHead:   jRig.headNode,
          whipArm: jRig.whipPivot,
          spec, isHorse: true, baseY: 1.28, pitchSmooth: 0, gallopPhase: Math.random() * 6.28
        });
        hParts.root.userData.rig = fullRig;
        return window.FUNRIDE_BATCH ? window.FUNRIDE_BATCH.compact(hParts.root) : hParts.root;
      });

      if (window.FUNRIDE_HUMAN){
        const jColors = window.FUNRIDE_HUMAN.kitColors({
          jersey: spec.silk, accent: spec.silk2, stripe2: spec.stripe2 || '#ffffff',
          sleeve: spec.silk, shorts: '#f8fafc', skinHex: skinHex || '#f5bc92',
          gripper: spec.silk2, sock: '#14161c', shoe: '#14161c', glove: '#181c24',
          helmet: spec.helmet, lens: '#0284c7'
        });
        rig.root.traverse(o => {
          if (o.isSkinnedMesh && o.material && o.material.defines && o.material.defines.GFX_PAT === 'human_jockey'){
            o.material = window.FUNRIDE_ACTOR.actorMaterial('human_jockey', jColors);
          }
        });
      }
      rig.spec = spec;
      rig.isHorse = true;
      rig.baseY = 1.28;
      rig.pitchSmooth = 0;
      rig.gallopPhase = Math.random() * 6.28;
      return rig;
    }
    return buildHorseOnly(spec, THREE, texShadow);
  }

  /* =========================================================================
     3. 4-BEAT GALLOP + PARABOLIC STEEPLECHASE OBSTACLE JUMP ANIMATION!
     ========================================================================= */
  function animateHorse3D(mObj, r, dt, grade, curveVal, nowS, isDuelTarget, feverActive){
    const spec = mObj.spec || HORSE_ROSTER[0];
    const spd = r.v || 0;
    const rpm = r.rpm || 0;
    const moving = Math.min(1, spd / 2.8);
    const cadenceMult = spec.isPony ? 1.32 : 1.0;
    mObj.gallopPhase = (mObj.gallopPhase || 0) + (1.8 + spd * 0.68) * cadenceMult * dt * (moving > 0.05 ? 1 : 0);
    const ph = mObj.gallopPhase;

    const inJump = (r.jumpT > 0 && r.jumpT < 1);
    const u = inJump ? r.jumpT : 0;
    const jumpArcY = inJump ? (Math.sin(u * Math.PI) * (r.jumpPeak || 1.95)) : 0;

    const gallopBounce = moving * Math.sin(ph * 2) * 0.09;
    mObj.bodyGroup.position.y = (mObj.baseY || 1.28) + (inJump ? jumpArcY : gallopBounce);

    const gallopPitch = moving * Math.cos(ph) * 0.085;
    const jumpPitch = inJump ? Math.cos(u * Math.PI) * 0.42 : 0;
    mObj.bodyGroup.rotation.x = inJump ? jumpPitch : gallopPitch;

    const targetRoll = Math.max(-0.24, Math.min(0.24, -curveVal * 0.65));
    mObj.bodyGroup.rotation.z += (targetRoll - mObj.bodyGroup.rotation.z) * Math.min(1, dt * 8);

    if (mObj.neckPivot){
      mObj.neckPivot.rotation.x = inJump
        ? (-0.16 + Math.sin(u * Math.PI) * 0.32)
        : (moving * (0.12 + Math.sin(ph - 0.5) * 0.15));
    }
    if (mObj.headPivot){
      mObj.headPivot.rotation.x = inJump ? 0.14 : (-moving * Math.sin(ph - 0.5) * 0.10);
      mObj.headPivot.rotation.y = Math.max(-0.26, Math.min(0.26, -curveVal * 0.50));
    }
    if (mObj.tailPivot){
      mObj.tailPivot.rotation.x = 0.28 + moving * 0.52 + Math.sin(ph * 1.5) * 0.14;
      mObj.tailPivot.rotation.y = Math.sin(nowS * 4.2 + ph) * 0.16 - curveVal * 0.4;
    }

    const driveLeg = (leg, phaseOff) => {
      if (!leg) return;
      if (inJump){
        if (leg.isFront){
          const tuck = Math.sin(Math.min(1, u * 1.25) * Math.PI);
          const reach = Math.max(0, (u - 0.52) / 0.48);
          leg.hip.rotation.x = -0.78 * tuck - 0.52 * reach;
          leg.knee.rotation.x = 1.62 * tuck * (1 - reach * 0.75);
        } else {
          const push = Math.sin(u * Math.PI);
          leg.hip.rotation.x = 0.80 * push;
          leg.knee.rotation.x = -0.72 * push;
        }
      } else {
        const s = Math.sin(ph + phaseOff);
        const c = Math.cos(ph + phaseOff);
        const amp = 0.72 * moving;
        leg.hip.rotation.x = s * amp;
        if (leg.isFront) leg.knee.rotation.x = Math.max(0, -c) * 1.15 * moving;
        else leg.knee.rotation.x = -Math.max(0, c) * 0.85 * moving;
      }
    };
    driveLeg(mObj.legRL, 0.0);
    driveLeg(mObj.legRR, 0.55);
    driveLeg(mObj.legFL, 2.35);
    driveLeg(mObj.legFR, 2.95);

    if (mObj.jockeyPivot){
      mObj.jockeyPivot.position.y = 0.28 + (inJump ? 0.12 * Math.sin(u * Math.PI) : Math.abs(Math.sin(ph)) * 0.045 * moving);
    }
    if (mObj.jTorso){
      mObj.jTorso.rotation.x = inJump ? -1.16 : (-0.94 - moving * 0.10 + Math.sin(ph) * 0.06 * moving);
      mObj.jTorso.rotation.z = -curveVal * 0.22;
    }
    if (mObj.whipArm){
      const urging = feverActive || (rpm >= 95) || (r.jumpBoostT > 0);
      mObj.whipArm.rotation.x = urging ? (Math.sin(nowS * 16) * 0.45) : (Math.sin(ph) * 0.08 * moving);
    }

    const FX = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.FX;
    if (FX && mObj.root.visible && moving > 0.2 && Math.abs(mObj.root.position.z) < 42){
      if (spec.isUnicorn && (feverActive || inJump || Math.random() < 0.28)){
        FX.sparks(mObj.root, (Math.random() - 0.5) * 0.32, 0.9 + jumpArcY, 0.95, inJump ? 4 : 2, ['#f472b6', '#facc15', '#38bdf8', '#a855f7']);
      }
    }
    if (mObj.auraRing){
      const showAura = (!!r.me && (feverActive || r.jumpBoostT > 0)) || isDuelTarget;
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 12) * 0.07;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : '#4ade80'));
      }
    }
  }

  /* =========================================================================
     4. MOVIE-GRADE ROYAL RACECOURSE & ENGLISH COUNTRYSIDE WORLD PROPS!
     ========================================================================= */
  function makeSignTex(THREE, line1, line2, bg, fg, trim){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 144;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, bg); gr.addColorStop(0.5, '#0b5d3b'); gr.addColorStop(1, bg);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 144);
    g.fillStyle = trim; g.fillRect(0, 0, 512, 12); g.fillRect(0, 132, 512, 12);
    g.textAlign = 'center';
    g.fillStyle = fg; g.font = '900 44px sans-serif';
    g.fillText(line1, 256, 74);
    g.fillStyle = trim; g.font = '700 23px sans-serif';
    g.fillText(line2, 256, 112);
    return new THREE.CanvasTexture(c);
  }

  function makeToteTex(THREE){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#0a1426'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#14532d'; g.fillRect(0, 0, 512, 52);
    g.fillStyle = '#facc15'; g.fillRect(0, 48, 512, 6);
    g.textAlign = 'center';
    g.fillStyle = '#fef9c3'; g.font = '900 28px sans-serif';
    g.fillText('🏆 ROYAL GRAND DERBY 30KM', 256, 36);
    const rows = [
      ['1  로열 베이', '2.4', '#4ade80'],
      ['2  스노우 프린스', '3.1', '#38bdf8'],
      ['3  블랙 썬더', '3.8', '#facc15'],
      ['7  미니 포니', '5.5', '#f472b6'],
      ['8  스타 유니콘', '1.9', '#c084fc']
    ];
    rows.forEach(([nm, odds, col], i) => {
      const y = 84 + i * 33;
      g.fillStyle = i % 2 === 0 ? '#111d36' : '#162442';
      g.fillRect(16, y - 22, 480, 28);
      g.textAlign = 'left'; g.fillStyle = '#f8fafc'; g.font = '700 18px sans-serif';
      g.fillText(nm, 28, y - 2);
      g.textAlign = 'right'; g.fillStyle = col; g.font = '900 20px sans-serif';
      g.fillText('x ' + odds, 482, y - 2);
    });
    return new THREE.CanvasTexture(c);
  }

  function createDerbyStartGate3D(THREE){
    const g = new THREE.Group();
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.32, metalness:0.25 });
    const mGreen = mkMat(THREE, '#14532d', { roughness:0.42 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.26, metalness:0.48 });
    const mDark  = mkMat(THREE, '#1e293b', { roughness:0.40 });

    const doors = [];
    const spanW = 10.6;
    const stalls = 8;
    const stallW = spanW / stalls;

    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.2, 2.3), mWhite);
      post.position.set(s * (spanW * 0.5 + 0.35), 2.6, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.24, 2.4), mGold);
      cap.position.set(s * (spanW * 0.5 + 0.35), 5.2, 0);
      g.add(post, cap);
    }
    const bTex = makeSignTex(THREE, 'GRAND DERBY 30KM', 'ROYAL STEEPLECHASE · STARTING GATE', '#064e3b', '#ffffff', '#facc15');
    const bMat = new THREE.MeshBasicMaterial({ map:bTex });
    const header = new THREE.Mesh(new THREE.BoxGeometry(spanW + 1.5, 1.45, 0.8), [mGreen, mGreen, mGreen, mGreen, bMat, bMat]);
    header.position.set(0, 4.75, 0);
    g.add(header);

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
    const roof = new THREE.Mesh(new THREE.BoxGeometry(spanW + 1.4, 0.18, 2.5), mDark);
    roof.position.set(0, 3.95, 0);
    g.add(roof);

    g.userData = { doors, exemptOcc: true };
    return g;
  }

  function createDerbyRail3D(THREE){
    const g = new THREE.Group();
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.38 });
    const mHedge = mkMat(THREE, '#265c28', { roughness:0.86 });
    const mRed   = mkMat(THREE, '#dc2626', { roughness:0.42 });

    for (const s of [-1, 1]){
      const x = s * 5.25;
      const topR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 12.05), mWhite);
      topR.position.set(x, 1.12, 0);
      const midR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 12.05), mWhite);
      midR.position.set(x, 0.62, 0);
      g.add(topR, midR);

      for (const pz of [-4.0, 0, 4.0]){
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, 0.14), mWhite);
        post.position.set(x + s * 0.04, 0.62, pz);
        g.add(post);
      }
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.46, 12.0), mHedge);
      hedge.position.set(x + s * 0.42, 0.23, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), mRed);
      cap.position.set(x, 1.28, 0);
      g.add(hedge, cap);
    }
    g.userData = { exemptOcc: true };
    return g;
  }

  function createDerbyGrandstand3D(THREE, texCrowd){
    const g = new THREE.Group();
    const mCream = mkMat(THREE, '#f4eee1', { roughness:0.62 });
    const mGreen = mkMat(THREE, '#14532d', { roughness:0.48 });
    const mRoof  = mkMat(THREE, '#1e3a5f', { roughness:0.46 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.28, metalness:0.52 });
    const mRed   = mkMat(THREE, '#dc2626', { roughness:0.45 });
    const mCrowd = texCrowd
      ? mkMat(THREE, '#ffffff', { map:texCrowd, roughness:0.75 })
      : mkMat(THREE, '#334155', { roughness:0.78 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(8.5, 6.8, 22.0), mCream);
    base.position.set(-1.0, 3.4, 0);
    g.add(base);

    const stands = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.0, 21.2), mCrowd);
    stands.position.set(3.8, 3.5, 0);
    stands.rotation.z = 0.36;
    g.add(stands);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.6, 22.0), mCream);
    frontWall.position.set(5.2, 0.8, 0);
    const greenBand = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.38, 22.0), mGreen);
    greenBand.position.set(5.2, 1.55, 0);
    g.add(frontWall, greenBand);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.55, 23.2), mRoof);
    roof.position.set(0.6, 9.4, 0);
    roof.rotation.z = -0.10;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.05, 23.2), mGreen);
    fascia.position.set(6.1, 8.6, 0);
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.16, 23.2), mGold);
    goldTrim.position.set(6.1, 8.08, 0);
    g.add(roof, fascia, goldTrim);

    for (const pz of [-9.5, -3.2, 3.2, 9.5]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.6, 8), mCream);
      col.position.set(5.2, 4.3, pz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6), mGold);
      pole.position.set(5.4, 10.9, pz);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 1.55), Math.abs(pz) > 5 ? mRed : mGold);
      flag.position.set(5.4, 12.1, pz + 0.72);
      g.add(col, pole, flag);
    }
    g.userData = { mirrorOnRight: true };
    return g;
  }

  function createDerbyToteBoard3D(THREE){
    const g = new THREE.Group();
    const mDark = mkMat(THREE, '#1e293b', { roughness:0.42 });
    const mGold = mkMat(THREE, '#facc15', { roughness:0.28, metalness:0.48 });
    const screenMat = new THREE.MeshBasicMaterial({ map:makeToteTex(THREE) });

    for (const sx of [-3.4, 3.4]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 5.4, 8), mDark);
      leg.position.set(sx, 2.7, 0);
      g.add(leg);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.8, 0.65), [mDark, mDark, mGold, mGold, screenMat, screenMat]);
    frame.position.set(0, 6.8, 0);
    g.add(frame);
    g.userData = { faceRoad: true };
    return g;
  }

  function createDerbyFlagBanner3D(THREE){
    const g = new THREE.Group();
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.35 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.26, metalness:0.55 });
    const mRed   = mkMat(THREE, '#dc2626', { roughness:0.48 });
    const mBush  = mkMat(THREE, '#2e7d32', { roughness:0.84 });

    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 1.1), mWhite);
    pot.position.set(0, 0.36, 0);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), mBush);
    bush.position.set(0, 0.82, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.4, 7), mWhite);
    pole.position.set(0, 3.2, 0);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mGold);
    finial.position.set(0, 6.45, 0);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.85), mRed);
    banner.position.set(0, 5.1, 0.48);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.36, 0.88), mGold);
    stripe.position.set(0, 5.1, 0.48);
    g.add(pot, bush, pole, finial, banner, stripe);
    return g;
  }

  function createDerbyArch3D(THREE){
    const g = new THREE.Group();
    const mCream = mkMat(THREE, '#f5f0e6', { roughness:0.55 });
    const mGreen = mkMat(THREE, '#14532d', { roughness:0.45 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.26, metalness:0.55 });
    const bTex = makeSignTex(THREE, 'ROYAL GRAND DERBY', 'STEEPLECHASE CHAMPIONSHIP · 30KM', '#064e3b', '#ffffff', '#facc15');
    const bMat = new THREE.MeshBasicMaterial({ map:bTex });

    for (const s of [-1, 1]){
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.8, 1.25), mCream);
      col.position.set(s * 6.0, 3.9, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.42, 1.42), mGold);
      trim.position.set(s * 6.0, 7.6, 0);
      g.add(col, trim);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.6, 2.0, 1.15), [mGreen, mGreen, mGold, mGold, bMat, bMat]);
    lintel.position.set(0, 7.9, 0);
    g.add(lintel);
    g.userData = { exemptOcc: true };
    return g;
  }

  function createDerbyCottage3D(THREE){
    const g = new THREE.Group();
    const mStone = mkMat(THREE, '#dcd5c6', { roughness:0.84 });
    const mRoof  = mkMat(THREE, '#8b3a24', { roughness:0.74 });
    const mWood  = mkMat(THREE, '#5c381e', { roughness:0.78 });
    const mHay   = mkMat(THREE, '#eab308', { roughness:0.88 });
    const mWin   = mkMat(THREE, '#fef08a', { roughness:0.22, emissive:'#f59e0b', emissiveIntensity:0.42 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.4, 9.6), mStone);
    body.position.set(0, 2.2, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.6, 4), mRoof);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.86, 1.0, 1.24);
    roof.position.set(0, 6.2, 0);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.9), mStone);
    chim.position.set(-1.2, 7.2, -2.0);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.20, 2.4, 1.7), mWood);
    door.position.set(3.42, 1.2, 0);
    g.add(body, roof, chim, door);
    for (const wz of [-2.8, 2.8]){
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.2, 1.3), mWin);
      win.position.set(3.42, 2.6, wz);
      g.add(win);
    }
    for (const [hx, hy, hz] of [[4.6, 0.72, -3.4], [4.6, 0.72, -1.8], [4.6, 1.95, -2.6]]){
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.25, 10), mHay);
      bale.rotation.z = Math.PI / 2;
      bale.position.set(hx, hy, hz);
      g.add(bale);
    }
    g.userData = { mirrorOnRight: true };
    return g;
  }

  function createDerbyWindmill3D(THREE){
    const g = new THREE.Group();
    const mStone = mkMat(THREE, '#e6dfd3', { roughness:0.80 });
    const mRoof  = mkMat(THREE, '#7c3a24', { roughness:0.75 });
    const mWood  = mkMat(THREE, '#6b4226', { roughness:0.78 });
    const mSail  = mkMat(THREE, '#fef9e7', { roughness:0.65 });

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.1, 10.2, 12), mStone);
    tower.position.y = 5.1;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.6, 10), mRoof);
    cap.position.y = 11.4;
    g.add(tower, cap);

    const rotor = new THREE.Group();
    rotor.position.set(0, 9.6, 2.15);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.6, 8), mWood);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    for (let i = 0; i < 4; i++){
      const arm = new THREE.Group();
      arm.rotation.z = (i / 4) * Math.PI * 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.8, 0.14), mWood);
      spar.position.y = 2.4;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.8, 0.05), mSail);
      cloth.position.set(0.42, 2.7, 0.04);
      arm.add(spar, cloth);
      rotor.add(arm);
    }
    g.add(rotor);
    g.userData = { rotor, faceRoad: true };
    return g;
  }

  function addObstacleWings(THREE, g){
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.38 });
    const mRed   = mkMat(THREE, '#dc2626', { roughness:0.42 });
    const mGold  = mkMat(THREE, '#facc15', { roughness:0.32 });
    const mBush  = mkMat(THREE, '#2e7d32', { roughness:0.84 });
    for (const s of [-1, 1]){
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.95, 1.35), mWhite);
      wing.position.set(s * 5.02, 0.97, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 1.42), s < 0 ? mRed : mGold);
      topBar.position.set(s * 5.02, 1.88, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.1, 6), mWhite);
      pole.position.set(s * 5.02, 1.55, -0.35);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.40, 0.04), s < 0 ? mRed : mGold);
      flag.position.set(s * 4.74, 2.82, -0.35);
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.85), mWhite);
      pot.position.set(s * 5.65, 0.28, 0.35);
      const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 6), mBush);
      shrub.position.set(s * 5.65, 0.72, 0.35);
      g.add(wing, topBar, pole, flag, pot, shrub);
    }
  }

  function createObstacleHedge3D(THREE){
    const g = new THREE.Group();
    const mHedge1 = mkMat(THREE, '#215824', { roughness:0.88 });
    const mHedge2 = mkMat(THREE, '#347d32', { roughness:0.84 });
    const mWhite  = mkMat(THREE, '#ffffff', { roughness:0.42 });
    const mWood   = mkMat(THREE, '#6b3e1e', { roughness:0.78 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.90, 0.98), mHedge1);
    base.position.set(0, 0.45, 0);
    g.add(base);
    for (let x = -4.4; x <= 4.41; x += 0.78){
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), mHedge2);
      puff.scale.set(1.15, 0.88, 0.96);
      puff.position.set(x, 0.96 + (Math.abs(x) % 0.35) * 0.22, 0);
      g.add(puff);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.18, 0.12), mWhite);
    rail.position.set(0, 0.58, 0.55);
    const kick = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 0.16), mWood);
    kick.position.set(0, 0.13, 0.58);
    g.add(rail, kick);
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  function createObstacleLog3D(THREE){
    const g = new THREE.Group();
    const mLog  = mkMat(THREE, '#633c22', { roughness:0.84 });
    const mCut  = mkMat(THREE, '#d8b68a', { roughness:0.76 });
    const mWarn = mkMat(THREE, '#facc15', { roughness:0.42 });
    for (const [ly, lz, r] of [[0.28, 0.26, 0.28], [0.28, -0.26, 0.28], [0.78, 0.0, 0.27]]){
      const log = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 9.8, 12), mLog);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, ly, lz);
      g.add(log);
    }
    for (const s of [-1, 1]){
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.25, 10), mCut);
      cap.rotation.y = s * Math.PI / 2;
      cap.position.set(s * 4.92, 0.78, 0);
      g.add(cap);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.12, 0.12), mWarn);
    bar.position.set(0, 1.08, 0.14);
    g.add(bar);
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  function createObstacleWall3D(THREE){
    const g = new THREE.Group();
    const mStone = mkMat(THREE, '#d6cfc2', { roughness:0.80 });
    const mBrick = mkMat(THREE, '#a89f91', { roughness:0.82 });
    const mLeaf  = mkMat(THREE, '#2e7d32', { roughness:0.82 });
    const fCols  = ['#ef4444', '#facc15', '#ec4899', '#38bdf8'];

    const wall = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.96, 0.76), mStone);
    wall.position.set(0, 0.48, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.16, 0.88), mBrick);
    cap.position.set(0, 1.02, 0);
    g.add(wall, cap);

    const box = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.30, 0.38), mLeaf);
    box.position.set(0, 0.22, 0.56);
    g.add(box);
    for (let i = 0; i < 18; i++){
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), mkMat(THREE, fCols[i % fCols.length], { roughness:0.55 }));
      fl.position.set(-4.35 + i * 0.51, 0.40, 0.56);
      g.add(fl);
    }
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  function createObstacleWater3D(THREE){
    const g = new THREE.Group();
    const mHedge = mkMat(THREE, '#26682a', { roughness:0.84 });
    const mWhite = mkMat(THREE, '#f8fafc', { roughness:0.38 });
    const mWater = mkMat(THREE, '#0284c7', { roughness:0.12, metalness:0.18, emissive:'#0369a1', emissiveIntensity:0.26 });

    const hedge = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.68, 0.60), mHedge);
    hedge.position.set(0, 0.34, 1.50);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.15, 0.11), mWhite);
    bar.position.set(0, 0.64, 1.82);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.10, 3.8), mWhite);
    rim.position.set(0, 0.04, -0.60);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 3.5), mWater);
    pool.position.set(0, 0.06, -0.60);
    g.add(hedge, bar, rim, pool);
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  function animateDerbyProps(propPools, gateOpenAmt, nowS){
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
    if (propPools.derbyWindmill){
      const t = nowS || (performance.now() * 0.001);
      for (const m of propPools.derbyWindmill){
        if (m.visible && m.userData.rotor) m.userData.rotor.rotation.z = t * 0.72;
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
    createDerbyToteBoard3D,
    createDerbyFlagBanner3D,
    createDerbyArch3D,
    createDerbyRail3D,
    createDerbyCottage3D,
    createDerbyWindmill3D,
    animateDerbyProps
  };
})();
