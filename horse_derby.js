/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Thoroughbred Racing (horse_derby.js v25-NGR)
   - Hand-Sculpted 3D Polymer Clay Thoroughbred Racehorses inspired by classic
     1~8 numbered turf racers: athletic Lathe torso, prominent withers, crisp
     white girth strap, numbered colored saddlecloths (#1~#8), leather bridle & reins!
   - Full Multi-Bone Articulated Skeleton (~30 bones per horse+jockey):
       * Split 2-segment flexible spine (frontSpine + rearSpine)
       * 2-segment arched neck (neckLower -> neckUpper -> headPivot -> earL/earR)
       * 3-segment flowing cascading tail (tailBase -> tailMid -> tailTip)
       * 4 legs x 3 joints (shoulder/hip -> knee/hock -> fetlock/pastern/hoof)
       * Sculpted FUNRIDE_HUMAN clay crouched racing jockey (2-point suspension)
   - Gwacheon LetsRun Park Start (0~2km) & Finish (28~30km) Grandstands ONLY,
     with 26km of wide-open Mongolian Steppe (Gers, Ovoo prayer flags, grazing
     clay steppe horses & fluffy sheep herds, distant Altai peaks)!
   ========================================================================= */
(function(){
  const HORSE_ROSTER = [
    {
      id:'royal_bay', name:'1번 로열 베이', icon:'🐎', num:1, tactic:'선행', style:'steady',
      sub:'적갈색 서러브레드 · 블루 마번천 #1 · 밸런스 명마',
      coat:'#9b3f1e', mane:'#1a100c', belly:'#bc6238', socks:'#221814', hoof:'#161312',
      cloth:'#1d7ed6', numFg:'#0f172a',
      silk:'#e11d48', silk2:'#38bdf8', stripe2:'#7c3aed', helmet:'#1d4ed8', saddle:'#3b2214',
      scale:1.00, jumpBonus:1.02, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'snow_prince', name:'2번 다크 마하', icon:'🤎', num:2, tactic:'선입', style:'steady',
      sub:'딥 초콜릿 서러브레드 · 옐로우 마번천 #2 · 안정적 도약',
      coat:'#6e4934', mane:'#1c120d', belly:'#8c644b', socks:'#241a15', hoof:'#181412',
      cloth:'#eab308', numFg:'#0f172a',
      silk:'#f59e0b', silk2:'#9333ea', stripe2:'#fde047', helmet:'#eab308', saddle:'#2e1a10',
      scale:1.01, jumpBonus:1.04, dirtBonus:1.01, pattern:'fur'
    },
    {
      id:'red_hare', name:'3번 에메랄드 질풍', icon:'🔥', num:3, tactic:'도주', style:'climber',
      sub:'빛나는 적갈색 서러브레드 · 그린 마번천 #3 · 업힐 강자',
      coat:'#a85026', mane:'#2c150c', belly:'#ca7446', socks:'#3a2216', hoof:'#1c1512',
      cloth:'#16a34a', numFg:'#0f172a',
      silk:'#10b981', silk2:'#fde047', stripe2:'#f97316', helmet:'#059669', saddle:'#3f1e0e',
      scale:1.03, jumpBonus:1.03, dirtBonus:1.05, pattern:'fur'
    },
    {
      id:'black_thunder', name:'4번 블랙 썬더', icon:'🖤', num:4, tactic:'추입', style:'sprinter',
      sub:'칠흑빛 흑마 서러브레드 · 레드 마번천 #4 · 라스트 폭풍 추입',
      coat:'#2d3038', mane:'#0d0e12', belly:'#454a54', socks:'#191b20', hoof:'#0e0f12',
      cloth:'#ea580c', numFg:'#0f172a',
      silk:'#f59e0b', silk2:'#e11d48', stripe2:'#fde047', helmet:'#ea580c', saddle:'#291810',
      scale:1.03, jumpBonus:1.03, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'appaloosa', name:'5번 다크 에스프레소', icon:'🏇', num:5, tactic:'선입', style:'climber',
      sub:'다크 베이 명마 · 딥그린 마번천 #5 · 장애물 점프 특화',
      coat:'#5c2c18', mane:'#170c08', belly:'#7d4329', socks:'#1e120d', hoof:'#16110f',
      cloth:'#15803d', numFg:'#0f172a',
      silk:'#9333ea', silk2:'#22c55e', stripe2:'#ef4444', helmet:'#15803d', saddle:'#331b10',
      scale:1.01, jumpBonus:1.07, dirtBonus:1.03, pattern:'fur'
    },
    {
      id:'golden_derby', name:'6번 골든 팔로미노', icon:'✨', num:6, tactic:'선행', style:'attacker',
      sub:'황금빛 팔로미노 명마 · 핑크 마번천 #6 · 초원 스프린터',
      coat:'#cfa258', mane:'#2c2116', belly:'#e8c584', socks:'#7c5b32', hoof:'#261e16',
      cloth:'#ec4899', numFg:'#0f172a',
      silk:'#06b6d4', silk2:'#ec4899', stripe2:'#10b981', helmet:'#059669', saddle:'#4a2a14',
      scale:1.01, jumpBonus:1.02, dirtBonus:1.02, pattern:'fur'
    },
    {
      id:'mini_pony', name:'7번 몽골 체스넛', icon:'🐴', num:7, tactic:'도주', style:'attacker',
      sub:'밝은 갈색 초원 명마 · 크림슨 마번천 #7 · 경쾌한 고속 주법',
      coat:'#b86d3b', mane:'#2b180e', belly:'#d89362', socks:'#5c361e', hoof:'#221812',
      cloth:'#dc2626', numFg:'#0f172a',
      silk:'#0ea5e9', silk2:'#f97316', stripe2:'#facc15', helmet:'#dc2626', saddle:'#3d2010',
      scale:0.97, jumpBonus:1.06, dirtBonus:1.04, pattern:'fur'
    },
    {
      id:'unicorn', name:'8번 로열 퍼플', icon:'👑', num:8, tactic:'추입', style:'sprinter',
      sub:'불꽃 적갈색 챔피언 · 퍼플 마번천 #8 · 최강 파이널 스퍼트',
      coat:'#94381a', mane:'#1a0d08', belly:'#b85832', socks:'#221410', hoof:'#14100e',
      cloth:'#7c3aed', numFg:'#0f172a',
      silk:'#7c3aed', silk2:'#facc15', stripe2:'#ef4444', helmet:'#9333ea', saddle:'#341b10',
      scale:1.02, jumpBonus:1.06, dirtBonus:1.03, pattern:'fur'
    }
  ];

  const HORSE_MAP = {};
  HORSE_ROSTER.forEach(h => { HORSE_MAP[h.id] = h; });
  function getHorseById(id){ return HORSE_MAP[id] || HORSE_ROSTER[0]; }

  function mkMat(THREE, color, extra){
    const ex = extra || {};
    const opts = {
      color,
      roughness: ex.roughness !== undefined ? ex.roughness : 0.68,
      metalness: ex.metalness !== undefined ? ex.metalness : 0.02
    };
    if (ex.map) opts.map = ex.map;
    if (ex.normalMap){ opts.normalMap = ex.normalMap; opts.normalScale = ex.normalScale || new THREE.Vector2(1.0, 1.0); }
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

  let _derbyStoneMaps = null, _derbyBarkMaps = null, _derbyFeltMaps = null;
  function getDerbyMaps(THREE, kind){
    const GFX = window.FUNRIDE_GFX;
    if (kind === 'stone' && _derbyStoneMaps) return _derbyStoneMaps;
    if (kind === 'bark'  && _derbyBarkMaps)  return _derbyBarkMaps;
    if (kind === 'felt'  && _derbyFeltMaps)  return _derbyFeltMaps;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const u = x / S, v = y / S, i = (y * S + x) * 4;
      if (kind === 'stone'){
        const row = Math.floor(v * 6), off = (row % 2) * 0.5;
        const bx = ((u * 4 + off) % 1), by = ((v * 6) % 1);
        const mortar = (bx < 0.04 || by < 0.06) ? 0.52 : 1.0;
        const n = GFX ? GFX.fbm(u, v, 10, 4, 83) : 0.5;
        const k = (0.68 + n * 0.36) * mortar;
        d[i] = Math.min(255, Math.round(192 * k)); d[i + 1] = Math.min(255, Math.round(184 * k)); d[i + 2] = Math.min(255, Math.round(170 * k)); d[i + 3] = 255;
      } else if (kind === 'bark'){
        const n = GFX ? GFX.fbm(u * 0.3, v * 2.0, 12, 4, 113) : 0.5;
        const k = 0.50 + n * 0.62;
        d[i] = Math.min(255, Math.round(118 * k)); d[i + 1] = Math.min(255, Math.round(78 * k)); d[i + 2] = Math.min(255, Math.round(48 * k)); d[i + 3] = 255;
      } else {
        const wv = (Math.sin(u * 120) * Math.sin(v * 120)) * 0.06 + (GFX ? GFX.fbm(u, v, 14, 3, 193) * 0.18 : 0.09);
        const k = 0.84 + wv;
        d[i] = Math.min(255, Math.round(238 * k)); d[i + 1] = Math.min(255, Math.round(232 * k)); d[i + 2] = Math.min(255, Math.round(218 * k)); d[i + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
    if (kind === 'stone') map.repeat.set(4, 1);
    else if (kind === 'bark') map.repeat.set(2, 5);
    else map.repeat.set(4, 2);
    const norm = GFX && GFX.bumpToNormal ? GFX.bumpToNormal(map) : null;
    const out = { map, norm };
    if (kind === 'stone') _derbyStoneMaps = out;
    else if (kind === 'bark') _derbyBarkMaps = out;
    else _derbyFeltMaps = out;
    return out;
  }
  const _clothTexCache = {};
  function getSaddleclothTex(THREE, spec){
    const key = `${spec.num}_${spec.cloth}`;
    if (_clothTexCache[key]) return _clothTexCache[key];
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = spec.cloth;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 1.5;
    for (let d = -256; d < 768; d += 22){
      g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(d + 256, 0); g.lineTo(d, 256); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 10;
    g.strokeRect(8, 8, 496, 240);
    const drawNum = (cx) => {
      g.save();
      g.translate(cx, 134);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(-58, -76, 116, 148);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '900 132px sans-serif';
      g.lineWidth = 12;
      g.strokeStyle = '#ffffff';
      g.strokeText(String(spec.num), 0, 4);
      g.fillStyle = spec.numFg || '#0f172a';
      g.fillText(String(spec.num), 0, 4);
      g.restore();
    };
    drawNum(112);
    drawNum(400);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    _clothTexCache[key] = tex;
    return tex;
  }

  /* =========================================================================
     1. HAND-SCULPTED CLAY HUMAN JOCKEY (FUNRIDE_HUMAN + Dedicated Racing Silks)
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
      float fw = fwidth( T ) + 0.002, ao = vPat.w;
      vec3 skin = uKit[ 5 ] * ( 0.97 + 0.05 * n3( vBind * 1.4 ) );
      #define EDGE( a, val, w ) smoothstep( ( a ) - ( w ), ( a ) + ( w ), val )
      vec3 c = uKit[ 0 ];
      float diag = T + X * 1.55;
      float sash = EDGE( 0.32, diag, fw * 2.2 ) * ( 1.0 - EDGE( 0.56, diag, fw * 2.2 ) );
      c = mix( c, uKit[ 1 ], sash );
      float vee = abs( X ) * 0.55;
      float vband = EDGE( 0.66, T + vee, fw * 1.5 ) * ( 1.0 - EDGE( 0.80, T + vee, fw * 1.5 ) );
      c = mix( c, uKit[ 2 ], vband * 0.88 );
      c = mix( uKit[ 4 ], c, EDGE( 0.08, T, fw ) );
      c = mix( c, uKit[ 1 ], EDGE( 0.94, T, fw ) );
      float sk = max( EDGE( 1.045, T, fw ), smoothstep( 4.0, 6.0, vPat.z ) ); c = mix( c, skin, sk );
      float t = vPat.z, ft = min( fwidth( t ), 0.08 ) + 0.004;
      float am = smoothstep( -0.0015, 0.0015, vPat.x ), lm = smoothstep( -0.0015, 0.0015, vPat.y ) * ( 1.0 - am );
      vec3 ac = mix( uKit[ 3 ], uKit[ 1 ], EDGE( 0.52, t, ft ) * ( 1.0 - EDGE( 0.88, t, ft ) ) );
      float gl = EDGE( 1.84, t, ft ); ac = mix( ac, uKit[ 9 ], gl );
      vec3 lc = uKit[ 4 ];
      float boot = EDGE( 1.12, t, ft );
      lc = mix( lc, uKit[ 7 ], boot );
      float cuff = EDGE( 1.12, t, ft ) * ( 1.0 - EDGE( 1.24, t, ft ) );
      lc = mix( lc, vec3( 0.45, 0.25, 0.12 ), cuff );
      c = mix( c, ac, am ); c = mix( c, lc, lm );
      float isSkin = sk * ( 1.0 - am ) * ( 1.0 - lm );
      float isLeather = max( boot * lm, gl * am );
      vec3 fp = vBind / S; float fold = n3( fp * vec3( 1.5, 2.8, 1.8 ) );
      gPatH = ( 1.0 - isSkin ) * smoothstep( 0.25, 0.75, fold ) * 0.006 * S; gToonK = 1.0 - 0.80 * isSkin;
      diffuseColor.rgb = c * ( 0.48 + 0.52 * ao ) * mix( 0.93 + 0.12 * fold, 1.0, isSkin );
      gSss = mix( 0.10, 0.88, isSkin ) * ( 0.65 + 0.35 * vPBR.z );
      float isBreeches = ( 1.0 - boot ) * lm;
      float silkR = mix( 0.34, 0.68, isBreeches );
      roughnessFactor = mix( mix( silkR, 0.42, isSkin ), 0.20, isLeather );
    }`;
  }

  function buildSculptedJockey(THREE, spec){
    const A = window.FUNRIDE_ACTOR, H = window.FUNRIDE_HUMAN;
    const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z);
    const HEAD = H ? H.HEAD : 1.00, S = 0.90, HY = H ? H.HEAD_Y * S : 0.055, HZ = H ? H.HEAD_Z * S : -0.01;

    const jockeyRoot = new THREE.Group();
    const node = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); p.add(g); return g; };

    const pelvisNode = node(jockeyRoot, 0, 0.27, 0.17);
    const torsoNode  = node(pelvisNode, 0, 0.03, -0.02);
    torsoNode.rotation.x = -1.04;
    const headNode   = node(torsoNode, 0, 0.49, -0.02);
    headNode.rotation.x = 0.86;

    const hg = node(headNode, 0, HY, HZ);
    hg.scale.setScalar(HEAD * S);
    if (H && H.headGear) H.headGear(hg, 'bike');

    const armL = { upper: node(torsoNode, -0.17, 0.43, -0.02), fore: node(torsoNode, -0.20, 0.43, -0.23), hand: node(torsoNode, -0.13, 0.66, -0.34) };
    const whipPivot = node(torsoNode, 0.17, 0.43, -0.02);
    const armR = { upper: whipPivot, fore: node(whipPivot, 0.03, 0.00, -0.21), hand: node(whipPivot, -0.04, 0.23, -0.32) };

    const mCrop = mkMat(THREE, '#1a181c', { roughness:0.42, soft:false });
    const mGrip = mkMat(THREE, spec.silk2 || '#facc15', { roughness:0.52, soft:false });
    const cropShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 0.56, 6), mCrop);
    cropShaft.rotation.x = -0.85;
    cropShaft.position.set(0.02, 0.14, 0.18);
    const cropPop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.08), mGrip);
    cropPop.position.set(0.02, 0.34, 0.38);
    armR.hand.add(cropShaft, cropPop);

    const legL = { thigh: node(pelvisNode, -0.21, -0.04, -0.02), calf: node(pelvisNode, -0.27, -0.13, -0.25), foot: node(pelvisNode, -0.26, -0.44, -0.09) };
    const legR = { thigh: node(pelvisNode,  0.21, -0.04, -0.02), calf: node(pelvisNode,  0.27, -0.13, -0.25), foot: node(pelvisNode,  0.26, -0.44, -0.09) };

    const jRig = { pelvisNode, torsoNode, headNode, whipPivot, armL, armR, legL, legR };
    jockeyRoot.userData.rig = jRig;
    jockeyRoot.updateMatrixWorld(true);

    if (A && H && H.sculptBody){
      const hip  = H.pt(torsoNode, 0, -0.02, 0.02);
      const neck = H.pt(torsoNode, 0, 0.46, 0.0);
      const up = neck.clone().sub(hip), len = up.length(); up.normalize();
      const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize();
      const Hframe = H.frame(headNode);
      Hframe.c = H.pt(headNode, 0, HY, HZ);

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
     2. MULTI-BONE CLAY THOROUGHBRED RACEHORSE (30+ BONES, #1~#8 SADDLECLOTH,
        CRISP WHITE GIRTH STRAP, FLEXIBLE SPINE, 3-JOINT LEGS & 3-JOINT TAIL!)
     ========================================================================= */
  function buildHorseOnly(spec, THREE, texShadow){
    const horseRoot = new THREE.Group();
    const scaleGroup = new THREE.Group();
    scaleGroup.scale.setScalar(spec.scale || 1.0);
    horseRoot.add(scaleGroup);

    if (texShadow){
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.62, 2.95),
        new THREE.MeshBasicMaterial({ map:texShadow, transparent:true, opacity:0.50, depthWrite:false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.03, 0);
      sh.userData.noShadow = true;
      scaleGroup.add(sh);
    }

    const mCoat    = mkMat(THREE, spec.coat,   { roughness:0.38, metalness:0.02, pat:1 });
    const mMane    = mkMat(THREE, spec.mane,   { roughness:0.56 });
    const mSock    = mkMat(THREE, spec.socks,  { roughness:0.44 });
    const mHoof    = mkMat(THREE, spec.hoof,   { roughness:0.26, metalness:0.08, soft:false });
    const mSaddle  = mkMat(THREE, spec.saddle, { roughness:0.28, metalness:0.05, soft:false });
    const mLeather = mkMat(THREE, '#241710',   { roughness:0.28, metalness:0.05, soft:false });
    const mWhiteG  = mkMat(THREE, '#f2eee4',   { roughness:0.62, soft:false });
    const mMetal   = mkMat(THREE, '#e2e8f0',   { roughness:0.14, metalness:0.94, soft:false });
    const mGold    = mkMat(THREE, '#d9b232',   { roughness:0.18, metalness:0.86, soft:false });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 1.32, 0);
    scaleGroup.add(bodyGroup);

    // 2A. SPLIT 2-SEGMENT FLEXIBLE SPINE
    const frontSpine = new THREE.Group();
    const rearSpine  = new THREE.Group();
    bodyGroup.add(frontSpine, rearSpine);

    const frontProf = [
      [0.02, -0.98], [0.22, -0.88], [0.35, -0.66], [0.355, -0.36],
      [0.31, -0.08], [0.275, 0.14], [0.02, 0.24]
    ];
    const chestBody = makeLatheBody(THREE, frontProf, 16, 0.78, 1.00, mCoat);
    chestBody.position.set(0, 0.02, 0.0);
    frontSpine.add(chestBody);

    const withers = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10), mCoat);
    withers.scale.set(0.74, 1.12, 1.42);
    withers.position.set(0, 0.25, -0.46);
    frontSpine.add(withers);

    const rearProf = [
      [0.02, -0.22], [0.275, -0.10], [0.325, 0.22], [0.365, 0.56],
      [0.295, 0.82], [0.16, 0.94], [0.02, 0.98]
    ];
    const haunchBody = makeLatheBody(THREE, rearProf, 16, 0.80, 1.00, mCoat);
    haunchBody.position.set(0, 0.03, 0.0);
    rearSpine.add(haunchBody);

    // 2B. AUTHENTIC NUMBERED SADDLECLOTH (#1~#8) + CONTOURED SADDLE + CRISP WHITE GIRTH STRAP!
    const clothGeo = new THREE.CylinderGeometry(0.322, 0.322, 0.68, 18, 1, true, -Math.PI * 0.43, Math.PI * 0.86);
    clothGeo.rotateZ(Math.PI / 2);
    clothGeo.rotateY(Math.PI / 2);
    const clothMat = mkMat(THREE, '#ffffff', { map:getSaddleclothTex(THREE, spec), roughness:0.74, side:THREE.DoubleSide, soft:false });
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.scale.set(0.92, 1.09, 1.02);
    clothMesh.position.set(0, 0.06, 0.00);
    frontSpine.add(clothMesh);

    const girthGeo = new THREE.TorusGeometry(0.315, 0.036, 8, 22);
    const girth = new THREE.Mesh(girthGeo, mWhiteG);
    girth.scale.set(0.83, 1.08, 1.15);
    girth.position.set(0, 0.02, -0.14);
    frontSpine.add(girth);

    const seatCurve = makeTube(THREE, [[0, 0.37, -0.22], [0, 0.32, 0.02], [0, 0.38, 0.25]], 0.142, 10, 10, mSaddle);
    seatCurve.scale.set(1.38, 0.44, 1.0);
    frontSpine.add(seatCurve);

    for (const s of [-1, 1]){
      const flap = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), mSaddle);
      flap.scale.set(0.18, 1.12, 0.90);
      flap.position.set(s * 0.275, 0.13, -0.02);
      flap.rotation.z = s * 0.18;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.28, 0.026), mLeather);
      strap.position.set(s * 0.285, 0.18, 0.02);
      const iron = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.011, 6, 12), mMetal);
      iron.position.set(s * 0.285, 0.04, 0.02);
      frontSpine.add(flap, strap, iron);
    }

    // 2C. 2-SEGMENT ARTICULATED ARCHED NECK -> REFINED EQUINE HEAD -> ANIMATED EARS!
    const neckLower = new THREE.Group();
    neckLower.position.set(0, 0.16, -0.68);
    frontSpine.add(neckLower);

    neckLower.add(makeTaperedLoft(THREE, [[0, -0.06, 0.14], [0, 0.18, -0.08], [0, 0.40, -0.24]], 0.225, 0.168, 8, 10, mCoat));
    for (let i = 0; i < 3; i++){
      const t = i / 3;
      neckLower.add(makeTaperedLoft(
        THREE,
        [[0, 0.06 + t * 0.36, 0.14 - t * 0.24], [0.04 * (i % 2 ? -1 : 1), 0.10 + t * 0.36, 0.24 - t * 0.22], [0.07 * (i % 2 ? -1 : 1), 0.02 + t * 0.35, 0.33 - t * 0.20]],
        0.056, 0.018, 5, 6, mMane
      ));
    }

    const neckUpper = new THREE.Group();
    neckUpper.position.set(0, 0.38, -0.22);
    neckLower.add(neckUpper);

    neckUpper.add(makeTaperedLoft(THREE, [[0, -0.04, 0.04], [0, 0.18, -0.10], [0, 0.38, -0.22]], 0.168, 0.118, 8, 10, mCoat));
    for (let i = 0; i < 4; i++){
      const t = i / 3;
      neckUpper.add(makeTaperedLoft(
        THREE,
        [[0, 0.02 + t * 0.36, 0.06 - t * 0.22], [0.04 * (i % 2 ? 1 : -1), 0.06 + t * 0.36, 0.16 - t * 0.20], [0.08 * (i % 2 ? 1 : -1), -0.02 + t * 0.35, 0.26 - t * 0.18]],
        0.052, 0.016, 5, 6, mMane
      ));
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.38, -0.22);
    neckUpper.add(headPivot);

    const headProf = [
      [0.02, -0.18], [0.115, -0.13], [0.148, -0.01], [0.122, 0.15],
      [0.088, 0.32], [0.074, 0.48], [0.052, 0.56], [0.02, 0.59]
    ];
    const skull = makeLatheBody(THREE, headProf, 14, 0.80, 0.88, mCoat);
    skull.rotation.x = -0.44;
    skull.position.set(0, -0.04, -0.06);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 8), mCoat);
    cheek.scale.set(0.94, 0.92, 0.96);
    cheek.position.set(0, -0.06, -0.02);
    headPivot.add(skull, cheek);

    const noseband = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.012, 6, 14), mWhiteG);
    noseband.position.set(0, -0.19, -0.37);
    noseband.rotation.x = 0.55;
    const browband = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.011, 6, 14), mGold);
    browband.position.set(0, 0.05, -0.12);
    browband.rotation.x = 0.85;
    headPivot.add(noseband, browband);

    for (const s of [-1, 1]){
      const bitRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 10), mMetal);
      bitRing.rotation.y = Math.PI / 2;
      bitRing.position.set(s * 0.076, -0.26, -0.41);
      const cheekStr = makeTube(THREE, [[s*0.094, 0.04, -0.06], [s*0.080, -0.25, -0.41]], 0.009, 5, 5, mLeather);
      const rein = makeTube(THREE, [[s*0.080, -0.26, -0.41], [s*0.14, -0.22, -0.04], [s*0.15, -0.14, 0.36]], 0.009, 8, 5, mWhiteG);
      headPivot.add(bitRing, cheekStr, rein);
    }

    const makeEar = (s) => {
      const piv = new THREE.Group();
      piv.position.set(s * 0.078, 0.11, -0.01);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.175, 7), mCoat);
      ear.position.set(0, 0.07, 0);
      ear.rotation.z = -s * 0.15;
      ear.rotation.x = -0.12;
      piv.add(ear);
      headPivot.add(piv);
      return piv;
    };
    const earL = makeEar(-1);
    const earR = makeEar( 1);

    if (window.FUNRIDE_ACTOR && window.FUNRIDE_ACTOR.addEyes){
      window.FUNRIDE_ACTOR.addEyes(headPivot, 0.102, -0.01, -0.15, 0.033, '#28150c');
    }

    // 2D. 3-SEGMENT ARTICULATED FLOWING CLAY TAIL (tailBase -> tailMid -> tailTip!)
    const tailBase = new THREE.Group();
    tailBase.position.set(0, 0.15, 0.88);
    rearSpine.add(tailBase);
    tailBase.add(makeTaperedLoft(THREE, [[0, 0, 0], [0, -0.06, 0.16], [0, -0.16, 0.30]], 0.072, 0.062, 6, 8, mMane));
    for (const s of [-1, 1]){
      tailBase.add(makeTaperedLoft(THREE, [[s*0.03, 0, 0.02], [s*0.055, -0.08, 0.18], [s*0.06, -0.18, 0.30]], 0.044, 0.036, 5, 6, mMane));
    }

    const tailMid = new THREE.Group();
    tailMid.position.set(0, -0.16, 0.30);
    tailBase.add(tailMid);
    tailMid.add(makeTaperedLoft(THREE, [[0, 0, 0], [0, -0.14, 0.16], [0, -0.28, 0.28]], 0.062, 0.044, 6, 7, mMane));
    for (const s of [-1, 1]){
      tailMid.add(makeTaperedLoft(THREE, [[s*0.05, 0, 0], [s*0.065, -0.15, 0.16], [s*0.05, -0.28, 0.26]], 0.038, 0.024, 5, 6, mMane));
    }

    const tailTip = new THREE.Group();
    tailTip.position.set(0, -0.28, 0.28);
    tailMid.add(tailTip);
    tailTip.add(makeTaperedLoft(THREE, [[0, 0, 0], [0, -0.18, 0.10], [0, -0.34, 0.14]], 0.044, 0.014, 5, 6, mMane));

    // 2E. ANATOMICAL 3-JOINT ARTICULATED THOROUGHBRED LEGS (hip -> knee/hock -> fetlock/hoof!)
    function makeHorseLeg(side, isFront){
      const parentSpine = isFront ? frontSpine : rearSpine;
      const hip = new THREE.Group();
      hip.position.set(side * (isFront ? 0.192 : 0.205), -0.04, isFront ? -0.62 : 0.62);
      parentSpine.add(hip);

      const upperCap = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.142 : 0.185, 10, 8), mCoat);
      upperCap.scale.set(0.76, 1.22, 1.18);
      hip.add(upperCap);

      const upperLen = isFront ? 0.56 : 0.61;
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(isFront ? 0.112 : 0.146, 0.064, upperLen, 10), mCoat);
      upper.position.set(0, -upperLen * 0.5, 0);
      hip.add(upper);

      const knee = new THREE.Group();
      knee.position.set(0, -upperLen, 0);
      hip.add(knee);

      knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 7), mCoat));

      const lowerLen = 0.52;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.039, lowerLen, 9), mSock);
      lower.position.set(0, -lowerLen * 0.5, 0);
      knee.add(lower);

      const fetlock = new THREE.Group();
      fetlock.position.set(0, -lowerLen, 0);
      knee.add(fetlock);

      const fetBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mSock);
      const pastern = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.043, 0.12, 7), mSock);
      pastern.position.set(0, -0.05, -0.028);
      pastern.rotation.x = 0.44;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.105, 8), mHoof);
      hoof.scale.set(0.95, 1.0, 1.16);
      hoof.position.set(0, -0.105, -0.052);
      fetlock.add(fetBall, pastern, hoof);

      return { hip, knee, fetlock, side, isFront };
    }
    const legFL = makeHorseLeg(-1, true);
    const legFR = makeHorseLeg( 1, true);
    const legRL = makeHorseLeg(-1, false);
    const legRR = makeHorseLeg( 1, false);

    const jockeyPivot = new THREE.Group();
    jockeyPivot.position.set(0, 0.28, -0.02);
    frontSpine.add(jockeyPivot);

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
      root: horseRoot, scaleGroup, bodyGroup, frontSpine, rearSpine,
      neckLower, neckUpper, headPivot, earL, earR,
      tailBase, tailMid, tailTip,
      legFL, legFR, legRL, legRR, jockeyPivot, auraRing
    };
  }

  function createHorseRider3D(horseId, skinHex, THREE, texToonGrad, texShadow){
    const spec = getHorseById(horseId);
    const key = `horse_ngr_v25_${spec.id}`;
    if (window.FUNRIDE_ACTOR && window.FUNRIDE_ACTOR.instance){
      const rig = window.FUNRIDE_ACTOR.instance(key, () => {
        const hParts = buildHorseOnly(spec, THREE, texShadow);
        window.FUNRIDE_ACTOR.fuse(hParts.root, hParts, {
          pattern: spec.pattern || 'fur',
          h: 0.025,
          k: 0.088,
          sigma: 0.048,
          minR: 0.036,
          sss: 0.44
        });
        const { jockeyRoot, jRig } = buildSculptedJockey(THREE, spec);
        hParts.jockeyPivot.add(jockeyRoot);

        const fullRig = Object.assign({}, hParts, {
          jockeyRoot,
          jPelvis: jRig.pelvisNode,
          jTorso:  jRig.torsoNode,
          jHead:   jRig.headNode,
          whipArm: jRig.whipPivot,
          spec, isHorse: true, baseY: 1.32, pitchSmooth: 0, gallopPhase: Math.random() * 6.28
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
      rig.baseY = 1.32;
      rig.pitchSmooth = 0;
      rig.gallopPhase = Math.random() * 6.28;
      return rig;
    }
    return buildHorseOnly(spec, THREE, texShadow);
  }

  /* =========================================================================
     3. NATURAL MULTI-BONE 4-BEAT ROTARY GALLOP + STEEPLECHASE JUMP ANIMATION!
     ========================================================================= */
  function animateHorse3D(mObj, r, dt, grade, curveVal, nowS, isDuelTarget, feverActive){
    const spd = r.v || 0;
    const rpm = r.rpm || 0;
    const moving = Math.min(1, spd / 2.6);
    const sp = Math.min(1, Math.max(0, (spd - 7.5) / 8.5));
    mObj.gallopPhase = (mObj.gallopPhase || 0) + (2.0 + spd * 0.66) * dt * (moving > 0.05 ? 1 : 0);
    const ph = mObj.gallopPhase;
    const idleBreath = Math.sin(nowS * 2.2 + (mObj.gallopPhase || 0));

    const inJump = (r.jumpT > 0 && r.jumpT < 1);
    const u = inJump ? r.jumpT : 0;
    const jumpArcY = inJump ? (Math.sin(u * Math.PI) * (r.jumpPeak || 2.05)) : 0;

    const airBounce = Math.pow(Math.max(0, Math.sin(ph - 0.3)), 1.3) * (0.14 + sp * 0.08) * moving;
    mObj.bodyGroup.position.y = (mObj.baseY || 1.32) + (inJump ? jumpArcY : airBounce);

    const gallopPitch = moving * Math.cos(ph - 0.15) * (0.095 + sp * 0.035);
    const jumpPitch = inJump ? Math.cos(u * Math.PI) * 0.44 : 0;
    mObj.bodyGroup.rotation.x = inJump ? jumpPitch : gallopPitch;

    const targetRoll = Math.max(-0.24, Math.min(0.24, -curveVal * 0.68));
    mObj.bodyGroup.rotation.z += (targetRoll - mObj.bodyGroup.rotation.z) * Math.min(1, dt * 8);

    // Flexible 2-Segment Spine Coiling & Extension
    const spineWave = Math.sin(ph - 0.18);
    const spineFlex = spineWave * (0.11 + sp * 0.06) * moving;
    if (mObj.frontSpine && mObj.rearSpine){
      if (inJump){
        const arch = Math.sin(u * Math.PI) * 0.22;
        mObj.frontSpine.rotation.x = -arch * 0.7;
        mObj.rearSpine.rotation.x  =  arch * 0.9;
        mObj.frontSpine.rotation.z = 0;
        mObj.rearSpine.rotation.z  = 0;
      } else {
        mObj.frontSpine.rotation.x =  spineFlex * 0.95 - sp * 0.05 + (1 - moving) * idleBreath * 0.014;
        mObj.rearSpine.rotation.x  = -spineFlex * 1.15;
        const twist = Math.cos(ph) * 0.045 * moving;
        mObj.frontSpine.rotation.z =  twist;
        mObj.rearSpine.rotation.z  = -twist * 0.85;
      }
    }

    // 2-Segment Neck Pump + Gyro-Stabilized Head + Pinning Sprint Ears
    if (mObj.neckLower){
      mObj.neckLower.rotation.x = inJump
        ? (-0.18 + Math.sin(u * Math.PI) * 0.34)
        : (moving * (0.16 + sp * 0.12 + Math.sin(ph - 0.5) * 0.16) + (1 - moving) * idleBreath * 0.03);
    }
    if (mObj.neckUpper){
      mObj.neckUpper.rotation.x = inJump
        ? (0.10 - Math.sin(u * Math.PI) * 0.14)
        : (moving * (0.06 + Math.sin(ph - 0.9) * 0.12));
      mObj.neckUpper.rotation.y = Math.max(-0.22, Math.min(0.22, -curveVal * 0.35));
    }
    if (mObj.headPivot){
      mObj.headPivot.rotation.x = inJump ? 0.16 : (-moving * (0.14 + Math.sin(ph - 0.6) * 0.14));
      mObj.headPivot.rotation.y = Math.max(-0.26, Math.min(0.26, -curveVal * 0.45));
    }
    const earPin = (sp > 0.45 || feverActive) ? (0.38 * sp + (feverActive ? 0.22 : 0)) : 0;
    const earBob = Math.sin(ph * 2 - 0.4) * 0.10 * moving;
    if (mObj.earL){ mObj.earL.rotation.x = earPin + earBob; mObj.earL.rotation.z = 0.08 + earBob * 0.5; }
    if (mObj.earR){ mObj.earR.rotation.x = earPin - earBob; mObj.earR.rotation.z = -0.08 - earBob * 0.5; }

    // 3-Segment Delayed Traveling-Wave Cascading Tail
    if (mObj.tailBase){
      mObj.tailBase.rotation.x = 0.36 + moving * (0.48 + sp * 0.24) + Math.sin(ph - 0.3) * 0.16 * moving;
      mObj.tailBase.rotation.y = Math.sin(nowS * 3.8 + ph) * 0.14 - curveVal * 0.45;
    }
    if (mObj.tailMid){
      mObj.tailMid.rotation.x = moving * 0.22 + Math.sin(ph - 1.1) * 0.24 * moving + (1 - moving) * Math.sin(nowS * 2.1) * 0.06;
      mObj.tailMid.rotation.y = Math.sin(nowS * 4.2 + ph - 0.9) * 0.20;
    }
    if (mObj.tailTip){
      mObj.tailTip.rotation.x = Math.sin(ph - 1.9) * 0.32 * moving;
      mObj.tailTip.rotation.y = Math.sin(nowS * 4.8 + ph - 1.7) * 0.26;
    }

    // 3-Joint Articulated 4-Beat Gallop (Shoulder/Hip -> Knee/Hock -> Fetlock/Hoof Snap!)
    const gallopWave = (p) => Math.sin(p) + 0.20 * Math.sin(2 * p - 0.5);
    const driveLeg = (leg, phaseOff) => {
      if (!leg) return;
      if (inJump){
        if (leg.isFront){
          const tuck = Math.sin(Math.min(1, u * 1.25) * Math.PI);
          const reach = Math.max(0, (u - 0.52) / 0.48);
          leg.hip.rotation.x = -0.82 * tuck - 0.56 * reach;
          leg.knee.rotation.x = 1.66 * tuck * (1 - reach * 0.78);
          if (leg.fetlock) leg.fetlock.rotation.x = 0.72 * tuck - 0.25 * reach;
        } else {
          const push = Math.sin(u * Math.PI);
          leg.hip.rotation.x = 0.84 * push;
          leg.knee.rotation.x = -0.78 * push;
          if (leg.fetlock) leg.fetlock.rotation.x = 0.48 * push;
        }
      } else {
        const p = ph + phaseOff;
        const w = gallopWave(p);
        const swing = Math.max(0, Math.cos(p - 0.22));
        const push  = Math.max(0, -Math.cos(p - 0.22));
        const amp = (0.76 + sp * 0.14) * moving;
        leg.hip.rotation.x = w * amp;
        if (leg.isFront){
          leg.knee.rotation.x = (0.08 + Math.pow(swing, 0.85) * (1.22 + sp * 0.24) - push * 0.12) * moving;
          if (leg.fetlock) leg.fetlock.rotation.x = (swing * 0.72 - push * 0.42) * moving;
        } else {
          const fold = Math.max(0, -Math.cos(p + 0.15));
          const kick = Math.max(0,  Math.cos(p + 0.15));
          leg.knee.rotation.x = (-0.16 - Math.pow(fold, 0.85) * (0.98 + sp * 0.22) + kick * 0.14) * moving;
          if (leg.fetlock) leg.fetlock.rotation.x = (-fold * 0.58 + kick * 0.52) * moving;
        }
      }
    };
    driveLeg(mObj.legRL, 0.0);
    driveLeg(mObj.legRR, 0.58);
    driveLeg(mObj.legFL, 2.32);
    driveLeg(mObj.legFR, 2.94);

    // Sculpted Clay Jockey 2-Point Suspension Balance & Whip Urging
    if (mObj.jockeyPivot){
      mObj.jockeyPivot.position.y = 0.28 + (inJump ? 0.12 * Math.sin(u * Math.PI) : Math.abs(Math.sin(ph)) * 0.042 * moving);
    }
    if (mObj.jTorso){
      mObj.jTorso.rotation.x = inJump ? -1.22 : (-1.02 - sp * 0.10 + Math.sin(ph) * 0.06 * moving);
      mObj.jTorso.rotation.z = -curveVal * 0.22;
    }
    if (mObj.jHead){
      mObj.jHead.rotation.x = inJump ? 0.96 : (0.86 + sp * 0.08 - Math.sin(ph) * 0.04 * moving);
    }
    if (mObj.whipArm){
      const urging = feverActive || (rpm >= 95) || (r.jumpBoostT > 0);
      mObj.whipArm.rotation.x = urging ? (Math.sin(nowS * 16) * 0.44) : (Math.sin(ph) * 0.08 * moving);
    }

    // Photorealistic flying dirt clods & sunlit hoof dust are emitted directly by particles.js v25-NGR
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
     4. GWACHEON LETSRUN PARK (START/FINISH) & MONGOLIAN STEPPE (2~28KM) PROPS!
     ========================================================================= */
  function makeSignTex(THREE, line1, line2, bg, fg, trim){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 144;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, bg); gr.addColorStop(0.5, '#0f5132'); gr.addColorStop(1, bg);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 144);
    g.fillStyle = trim; g.fillRect(0, 0, 512, 12); g.fillRect(0, 132, 512, 12);
    g.textAlign = 'center';
    g.fillStyle = fg; g.font = '900 40px sans-serif';
    g.fillText(line1, 256, 72);
    g.fillStyle = trim; g.font = '700 22px sans-serif';
    g.fillText(line2, 256, 112);
    return new THREE.CanvasTexture(c);
  }

  function makeToteTex(THREE){
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#0a1426'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#0e4a2f'; g.fillRect(0, 0, 512, 52);
    g.fillStyle = '#facc15'; g.fillRect(0, 48, 512, 6);
    g.textAlign = 'center';
    g.fillStyle = '#fef9c3'; g.font = '900 26px sans-serif';
    g.fillText('🏆 과천 렛츠런파크 · 몽골 대초원 30KM', 256, 36);
    const rows = [
      ['1  로열 베이',      '2.2', '#38bdf8'],
      ['4  블랙 썬더',      '3.1', '#fb923c'],
      ['6  골든 팔로미노',  '2.8', '#f472b6'],
      ['7  몽골 체스넛',    '4.4', '#f87171'],
      ['8  로열 퍼플',      '2.5', '#c084fc']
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
    const mWhite = mkMat(THREE, '#eceae4', { roughness:0.32, metalness:0.42 });
    const mGreen = mkMat(THREE, '#125430', { roughness:0.36, metalness:0.35 });
    const mGold  = mkMat(THREE, '#d9a426', { roughness:0.26, metalness:0.75 });
    const mDark  = mkMat(THREE, '#202938', { roughness:0.40, metalness:0.62 });

    const doors = [];
    const spanW = 10.6, stalls = 8, stallW = spanW / stalls;

    for (const s of [-1, 1]){
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.2, 2.3), mWhite);
      post.position.set(s * (spanW * 0.5 + 0.35), 2.6, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.24, 2.4), mGold);
      cap.position.set(s * (spanW * 0.5 + 0.35), 5.2, 0);
      g.add(post, cap);
    }
    const bTex = makeSignTex(THREE, 'LETSRUN PARK · 30KM', '과천 경마장 출발 → 몽골 대초원 그랜드 더비', '#0a3d24', '#ffffff', '#facc15');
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
    const mWhite = mkMat(THREE, '#f0eee8', { roughness:0.32, metalness:0.06 });
    const mHedge = mkMat(THREE, '#2f6a2e', { roughness:0.84 });
    const mBlue  = mkMat(THREE, '#0284c7', { roughness:0.55 });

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
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 12.0), mHedge);
      hedge.position.set(x + s * 0.42, 0.22, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), mBlue);
      cap.position.set(x, 1.28, 0);
      g.add(hedge, cap);
    }
    g.userData = { exemptOcc: true };
    return g;
  }

  function createDerbyGrandstand3D(THREE, texCrowd){
    const g = new THREE.Group();
    const mWhite = mkMat(THREE, '#f2eee6', { roughness:0.65 });
    const mGlass = mkMat(THREE, '#2a4d66', { roughness:0.06, metalness:0.78 });
    const mNavy  = mkMat(THREE, '#1b365d', { roughness:0.55 });
    const mTeal  = mkMat(THREE, '#0d9488', { roughness:0.55 });
    const mGold  = mkMat(THREE, '#f5b82e', { roughness:0.42 });
    const mRed   = mkMat(THREE, '#e11d48', { roughness:0.58 });
    const mCrowd = texCrowd
      ? mkMat(THREE, '#ffffff', { map:texCrowd, roughness:0.78 })
      : mkMat(THREE, '#334155', { roughness:0.78 });

    const rearBlock = new THREE.Mesh(new THREE.BoxGeometry(7.2, 11.2, 24.0), mWhite);
    rearBlock.position.set(-2.4, 5.6, 0);
    const vipGlass = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 22.8), mGlass);
    vipGlass.position.set(1.3, 8.2, 0);
    g.add(rearBlock, vipGlass);

    const stands = new THREE.Mesh(new THREE.BoxGeometry(1.3, 6.2, 23.2), mCrowd);
    stands.position.set(3.5, 3.4, 0);
    stands.rotation.z = 0.40;
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.50, 1.5, 24.0), mWhite);
    frontWall.position.set(5.2, 0.75, 0);
    const tealStripe = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 24.0), mTeal);
    tealStripe.position.set(5.2, 1.45, 0);
    g.add(stands, frontWall, tealStripe);

    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.55, 25.0), mWhite);
    roofBase.position.set(0.8, 11.5, 0);
    roofBase.rotation.z = -0.14;
    const roofEdge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 25.0), mNavy);
    roofEdge.position.set(7.0, 10.6, 0);
    const roofGold = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.22, 25.0), mGold);
    roofGold.position.set(7.0, 10.05, 0);
    g.add(roofBase, roofEdge, roofGold);

    for (const pz of [-10.0, -3.3, 3.3, 10.0]){
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 10.2, 8), mWhite);
      col.position.set(5.0, 5.1, pz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6), mGold);
      pole.position.set(6.4, 12.6, pz);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.70, 1.65), Math.abs(pz) > 5 ? mRed : mTeal);
      flag.position.set(6.4, 13.9, pz + 0.76);
      g.add(col, pole, flag);
    }
    g.userData = { mirrorOnRight: true };
    return g;
  }

  function createDerbyToteBoard3D(THREE){
    const g = new THREE.Group();
    const mDark = mkMat(THREE, '#1e293b', { roughness:0.55 });
    const mGold = mkMat(THREE, '#f5b82e', { roughness:0.45 });
    const screenMat = new THREE.MeshBasicMaterial({ map:makeToteTex(THREE) });

    for (const sx of [-3.6, 3.6]){
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 5.6, 8), mDark);
      leg.position.set(sx, 2.8, 0);
      g.add(leg);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.9, 0.65), [mDark, mDark, mGold, mGold, screenMat, screenMat]);
    frame.position.set(0, 7.0, 0);
    g.add(frame);
    g.userData = { faceRoad: true };
    return g;
  }

  function createDerbyArch3D(THREE){
    const g = new THREE.Group();
    const mCream = mkMat(THREE, '#f2ede4', { roughness:0.65 });
    const mGreen = mkMat(THREE, '#135e37', { roughness:0.60 });
    const mGold  = mkMat(THREE, '#f5b82e', { roughness:0.45 });
    const bTex = makeSignTex(THREE, 'LETSRUN PARK × MONGOLIA', '과천 경마장 · 몽골 대초원 그랜드 더비', '#0a3d24', '#ffffff', '#facc15');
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

  function createMongolianGer3D(THREE){
    const g = new THREE.Group();
    const fm = getDerbyMaps(THREE, 'felt');
    const mFelt  = mkMat(THREE, '#f2ede0', { map:fm.map, normalMap:fm.norm, roughness:0.88 });
    const mBand  = mkMat(THREE, '#2563eb', { roughness:0.68 });
    const mDoor  = mkMat(THREE, '#d95328', { roughness:0.68 });
    const mGold  = mkMat(THREE, '#f5b82e', { roughness:0.55 });
    const mWood  = mkMat(THREE, '#6b4226', { roughness:0.80 });
    const mSmoke = mkMat(THREE, '#eef2f6', { roughness:0.90 });

    const buildOneGer = (ox, oz, sc, rotY) => {
      const y = new THREE.Group();
      y.position.set(ox, 0, oz);
      y.scale.setScalar(sc);
      y.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 2.05, 16), mFelt);
      wall.position.y = 1.02;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(3.52, 3.52, 0.24, 16), mBand);
      belt.position.y = 1.58;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.72, 1.85, 16), mFelt);
      roof.position.y = 2.95;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 0.34, 12), mDoor);
      crown.position.y = 3.85;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.72, 0.28), mGold);
      doorFrame.position.set(3.42, 0.86, 0);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.52, 0.32), mDoor);
      doorLeaf.position.set(3.45, 0.82, 0);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 7), mWood);
      pipe.position.set(0.15, 4.4, 0);
      y.add(wall, belt, roof, crown, doorFrame, doorLeaf, pipe);
      if (sc > 0.9){
        const sm1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), mSmoke);
        sm1.position.set(0.25, 5.2, 0.1);
        const sm2 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 7, 6), mSmoke);
        sm2.position.set(0.55, 5.85, 0.35);
        y.add(sm1, sm2);
      }
      g.add(y);
    };

    buildOneGer(0, 0, 1.05, 0);
    buildOneGer(-4.8, 6.2, 0.80, 0.4);
    for (const pz of [-4.6, -2.4, 4.8]){
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 1.5, 6), mWood);
      post.position.set(4.8, 0.75, pz);
      g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), mWood);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(4.8, 1.25, -3.5);
    g.add(bar);

    g.userData = { mirrorOnRight: true };
    return g;
  }

  function createMongolianOvoo3D(THREE){
    const g = new THREE.Group();
    const mStone1 = mkMat(THREE, '#8e887e', { roughness:0.86 });
    const mStone2 = mkMat(THREE, '#b2aa9c', { roughness:0.84 });
    const mWood   = mkMat(THREE, '#5c3c22', { roughness:0.82 });
    const flagCols = ['#0284c7', '#f8fafc', '#dc2626', '#16a34a', '#eab308'];

    const baseMound = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.9, 10), mStone1);
    baseMound.position.y = 0.95;
    g.add(baseMound);
    for (let i = 0; i < 10; i++){
      const a = (i / 10) * Math.PI * 2;
      const r = 1.15 + (i % 3) * 0.42;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 2) * 0.18, 0), i % 2 === 0 ? mStone1 : mStone2);
      rock.scale.set(1.2, 0.75, 1.0);
      rock.position.set(Math.cos(a) * r, 0.35 + (i % 2) * 0.25, Math.sin(a) * r);
      g.add(rock);
    }

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.2, 7), mWood);
    pole.position.y = 3.1;
    g.add(pole);

    const flags = [];
    for (let i = 0; i < 5; i++){
      const piv = new THREE.Group();
      piv.position.set(0, 5.8 - i * 0.62, 0);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.65), mkMat(THREE, flagCols[i], { roughness:0.65 }));
      cloth.position.set(0, 0, 0.85);
      piv.add(cloth);
      g.add(piv);
      flags.push(piv);
    }
    g.userData = { flags, phase: Math.random() * 6.28 };
    return g;
  }

  function createSteppeHerd3D(THREE){
    const g = new THREE.Group();
    const mWool = mkMat(THREE, '#f6f2e8', { roughness:0.86 });
    const mFace = mkMat(THREE, '#3a302a', { roughness:0.78 });
    const horseCoats = ['#9c4b26', '#d4a35c', '#f0ece4'];
    const heads = [], tails = [];

    for (let i = 0; i < 2; i++){
      const h = new THREE.Group();
      h.position.set(i === 0 ? -1.4 : 2.0, 0, i === 0 ? -2.2 : 1.6);
      h.rotation.y = i === 0 ? 0.85 : -1.1;
      const mH = mkMat(THREE, horseCoats[(i + Math.floor(Math.random() * 3)) % 3], { roughness:0.72 });
      const mM = mkMat(THREE, '#241812', { roughness:0.78 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), mH);
      body.scale.set(0.84, 0.92, 1.65);
      body.position.set(0, 1.18, 0);
      h.add(body);
      for (const [lx, lz] of [[-0.22,-0.46], [0.22,-0.46], [-0.22,0.46], [0.22,0.46]]){
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.055, 1.05, 7), mH);
        leg.position.set(lx, 0.52, lz);
        h.add(leg);
      }
      const nPiv = new THREE.Group();
      nPiv.position.set(0, 1.24, -0.58);
      const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.68, 8), mH);
      nk.position.set(0, -0.10, -0.24);
      nk.rotation.x = 1.95;
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), mH);
      hd.scale.set(0.8, 0.85, 1.55);
      hd.position.set(0, -0.32, -0.56);
      nPiv.add(nk, hd);
      h.add(nPiv);
      heads.push(nPiv);

      const tPiv = new THREE.Group();
      tPiv.position.set(0, 1.22, 0.68);
      const tl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.68, 6), mM);
      tl.position.set(0, -0.32, 0.12);
      tl.rotation.x = 0.25;
      tPiv.add(tl);
      h.add(tPiv);
      tails.push(tPiv);

      g.add(h);
    }

    for (const [sx, sz, ry] of [[-3.2, 2.4, 0.5], [-1.8, 3.8, -0.8], [0.4, 3.2, 1.2], [3.4, -2.0, -0.4]]){
      const sh = new THREE.Group();
      sh.position.set(sx, 0, sz);
      sh.rotation.y = ry;
      const wool = new THREE.Mesh(new THREE.SphereGeometry(0.42, 9, 8), mWool);
      wool.scale.set(0.95, 0.88, 1.28);
      wool.position.y = 0.64;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mFace);
      head.position.set(0, 0.72, -0.52);
      for (const [lx, lz] of [[-0.16,-0.22], [0.16,-0.22], [-0.16,0.22], [0.16,0.22]]){
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.45, 6), mFace);
        lg.position.set(lx, 0.22, lz);
        sh.add(lg);
      }
      sh.add(wool, head);
      g.add(sh);
    }

    g.userData = { heads, tails, phase: Math.random() * 6.28 };
    return g;
  }

  function createSteppeTrailPost3D(THREE){
    const g = new THREE.Group();
    const mWood   = mkMat(THREE, '#7c5230', { roughness:0.84 });
    const mRibbon = mkMat(THREE, '#38bdf8', { roughness:0.65 });
    const mRock   = mkMat(THREE, '#9c9588', { roughness:0.86 });
    const mBush   = mkMat(THREE, '#4a7c38', { roughness:0.86 });

    for (const s of [-1, 1]){
      const x = s * 5.85;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.45, 7), mWood);
      post.position.set(x, 0.72, 0);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.24, 7), mRibbon);
      band.position.set(x, 1.18, 0);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), mRock);
      rock.scale.set(1.2, 0.65, 1.0);
      rock.position.set(x + s * 0.55, 0.20, 0.4);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 6), mBush);
      bush.scale.set(1.15, 0.68, 1.0);
      bush.position.set(x + s * 0.45, 0.24, -0.55);
      g.add(post, band, rock, bush);
    }
    g.userData = { exemptOcc: true };
    return g;
  }

  function addObstacleWings(THREE, g){
    const mWhite = mkMat(THREE, '#f6f3eb', { roughness:0.60 });
    const mRed   = mkMat(THREE, '#dc2626', { roughness:0.62 });
    const mBlue  = mkMat(THREE, '#0284c7', { roughness:0.62 });
    const mBush  = mkMat(THREE, '#3a7a34', { roughness:0.85 });
    for (const s of [-1, 1]){
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.95, 1.35), mWhite);
      wing.position.set(s * 5.02, 0.97, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 1.42), s < 0 ? mRed : mBlue);
      topBar.position.set(s * 5.02, 1.88, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.1, 6), mWhite);
      pole.position.set(s * 5.02, 1.55, -0.35);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.40, 0.04), s < 0 ? mRed : mBlue);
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
    const mHedge1 = mkMat(THREE, '#2a6228', { roughness:0.86 });
    const mHedge2 = mkMat(THREE, '#428436', { roughness:0.84 });
    const mWhite  = mkMat(THREE, '#f6f3eb', { roughness:0.60 });
    const mWood   = mkMat(THREE, '#744624', { roughness:0.82 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.90, 0.98), mHedge1);
    base.position.set(0, 0.45, 0);
    g.add(base);
    for (let x = -4.4; x <= 4.41; x += 0.78){
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.50, 8, 6), mHedge2);
      puff.scale.set(1.12, 0.86, 0.94);
      puff.position.set(x, 0.96 + (Math.abs(x) % 0.35) * 0.20, 0);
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
    const bm = getDerbyMaps(THREE, 'bark');
    const mLog  = mkMat(THREE, '#7c563a', { map:bm.map, normalMap:bm.norm, normalScale:new THREE.Vector2(1.2, 1.2), roughness:0.86 });
    const mCut  = mkMat(THREE, '#dfc096', { roughness:0.78 });
    const mWarn = mkMat(THREE, '#f5b82e', { roughness:0.58 });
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
    const sm = getDerbyMaps(THREE, 'stone');
    const mStone = mkMat(THREE, '#ccc4b6', { map:sm.map, normalMap:sm.norm, normalScale:new THREE.Vector2(1.25, 1.25), roughness:0.86 });
    const mBrick = mkMat(THREE, '#a89f91', { roughness:0.84 });
    const mLeaf  = mkMat(THREE, '#3a7a34', { roughness:0.84 });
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
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), mkMat(THREE, fCols[i % fCols.length], { roughness:0.65 }));
      fl.position.set(-4.35 + i * 0.51, 0.40, 0.56);
      g.add(fl);
    }
    addObstacleWings(THREE, g);
    g.userData = { exemptOcc: true };
    return g;
  }

  function createObstacleWater3D(THREE){
    const g = new THREE.Group();
    const mHedge = mkMat(THREE, '#2e6b2e', { roughness:0.84 });
    const mWhite = mkMat(THREE, '#f6f3eb', { roughness:0.58 });
    const mWater = mkMat(THREE, '#0b526e', { roughness:0.05, metalness:0.32, emissive:'#063044', emissiveIntensity:0.14 });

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
    const t = nowS || (performance.now() * 0.001);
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
    if (propPools.derbyOvoo){
      for (const m of propPools.derbyOvoo){
        if (!m.visible || !m.userData.flags) continue;
        const ph = m.userData.phase || 0;
        m.userData.flags.forEach((f, idx) => {
          f.rotation.y = Math.sin(t * 3.8 + ph + idx * 0.7) * 0.38;
        });
      }
    }
    if (propPools.derbyHerd){
      for (const m of propPools.derbyHerd){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        if (m.userData.heads){
          m.userData.heads.forEach((hd, idx) => {
            hd.rotation.x = Math.sin(t * 1.4 + ph + idx * 2.1) * 0.16;
            hd.rotation.y = Math.sin(t * 0.9 + ph + idx) * 0.14;
          });
        }
        if (m.userData.tails){
          m.userData.tails.forEach((tl, idx) => {
            tl.rotation.z = Math.sin(t * 3.2 + ph + idx * 1.3) * 0.28;
          });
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
    createDerbyToteBoard3D,
    createDerbyArch3D,
    createDerbyRail3D,
    createMongolianGer3D,
    createMongolianOvoo3D,
    createSteppeHerd3D,
    createSteppeTrailPost3D,
    animateDerbyProps
  };
})();
