/* =========================================================================
   FUN-RIDE 3D (펀라) — FunRide Original Toy-Film Riders (human.js v26-TOON)
   One seamless body (cyclist, swimmer, duck-boat pilot) grown around the
   game's IK joints, dressed by a per-pixel kit shader: jersey bands, side
   panels, cuffs, socks, skin with subsurface scattering, cloth folds.
   ========================================================================= */
(function(){
  const A = window.FUNRIDE_ACTOR, GFX = window.FUNRIDE_GFX, BATCH = window.FUNRIDE_BATCH;
  if (!A) return;
  const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z);
  const mix = (a, b, t) => a.clone().lerp(b, t);

  const HEAD = 2.12;    // big-headed 3.5-head FunRide character proportion
  const HEAD_Y = 0.196, HEAD_Z = -0.036;   // head centre above / ahead of the neck joint
  /* Kit slots shared with the shader */
  const K = { jersey:0, accent:1, stripe:2, sleeve:3, shorts:4, skin:5, grip:6, sock:7, shoe:8, glove:9, hair:10, helmet:11, frame:12, lens:13 };
  const HAIR = ['#4a2a16', '#2a1c18', '#8a4a1e', '#c8862e', '#5a3320', '#e0a844', '#232028', '#a8431e'];
  let hairN = 0;
  function kitColors(k){
    const c = h => new THREE.Color(h);
    return [
      c(k.jersey || '#fffdf7'), c(k.accent || '#ff542e'), c(k.stripe2 || '#0095e8'), c(k.sleeve || k.accent || '#00a8f0'), c(k.shorts || '#121b30'),
      c(k.skinHex || '#f5bc92'), c(k.gripper || k.stripe2 || '#facc15'), c(k.sock || '#fbfaf4'), c(k.shoe || k.accent || '#f4f5f7'), c(k.glove || '#1b2338'),
      c(k.hair || HAIR[hairN++ % HAIR.length]), c(k.helmet || '#fffdf7'), c(k.frame || k.jersey || '#ff542e'), c(k.lens || '#1d8cff')
    ];
  }

  function kitShader(f){
    const v = p => `vec3( ${p.x.toFixed(5)}, ${p.y.toFixed(5)}, ${p.z.toFixed(5)} )`;
    return `
    if ( vPat.x > -5.0 ){
      vec3 hq = vBind - ${v(f.hip)}; float S = ${f.s.toFixed(4)};
      float T = dot( hq, ${v(f.up)} ) / ${f.len.toFixed(5)}, bk = dot( hq, ${v(f.back)} ) / S, X = dot( hq, ${v(f.right)} ) / S;
      float fw = fwidth( T ) + 0.002, fx = fwidth( X ) + 0.0008, ao = vPat.w;
      vec3 skin = uKit[ 5 ];
      #define EDGE( a, v, w ) smoothstep( ( a ) - ( w ), ( a ) + ( w ), v )
      #define BAND( a, b ) ( EDGE( a, T, fw ) * ( 1.0 - EDGE( b, T, fw ) ) )
      // round cheeks get a soft blush
      vec3 fq = ( vBind - ${v(f.head.c)} ) / ${f.hs.toFixed(5)};
      vec3 fc = vec3( dot( fq, ${v(f.head.right)} ), dot( fq, ${v(f.head.up)} ), dot( fq, ${v(f.head.fwd)} ) );
      float blush = smoothstep( 0.034, 0.006, length( vec2( abs( fc.x ) - 0.066, ( fc.y + 0.042 ) * 1.25 ) ) ) * step( 0.0, fc.z );
      skin = mix( skin, skin * vec3( 1.04, 0.56, 0.50 ), blush * 0.62 );
      // jersey: clean two-colour chevrons, hem band, round wheel-and-bolt badge on the back
      vec3 c = uKit[ 0 ];
      float vee = abs( X ) * 0.62;
      #define VBAND( a, b ) ( EDGE( a, T + vee, fw ) * ( 1.0 - EDGE( b, T + vee, fw ) ) )
      c = mix( c, uKit[ 2 ], VBAND( 0.735, 0.785 ) ); c = mix( c, uKit[ 1 ], EDGE( 0.785, T + vee, fw ) );
      float side = EDGE( 0.132 - 0.04 * T, abs( X ), fx ) * ( 1.0 - EDGE( 0.66, T, 0.04 ) ); c = mix( c, uKit[ 2 ], side );
      float hemT = mix( 0.36, 0.060, smoothstep( -0.075, 0.050, bk ) );      // jersey rides up in front over bib shorts
      c = mix( c, uKit[ 1 ], 1.0 - EDGE( hemT + 0.090, T, fw ) );
      float bmask = smoothstep( 0.02, 0.05, bk );
      vec2 bp = vec2( X, ( T - 0.440 ) * ${f.len.toFixed(5)} / S ); float br = length( bp ), bw = fwidth( br ) + 0.0006;
      float disc = ( 1.0 - EDGE( 0.074, br, bw ) ) * bmask, ringM = EDGE( 0.058, br, bw ) * ( 1.0 - EDGE( 0.068, br, bw ) ) * bmask;
      c = mix( c, vec3( 0.93, 0.92, 0.88 ), disc ); c = mix( c, uKit[ 1 ], ringM );
      #define SEG( a, b ) length( bp - ( a ) - ( ( b ) - ( a ) ) * clamp( dot( bp - ( a ), ( b ) - ( a ) ) / dot( ( b ) - ( a ), ( b ) - ( a ) ), 0.0, 1.0 ) )
      float bd = min( SEG( vec2( 0.016, 0.040 ), vec2( -0.016, -0.002 ) ), min( SEG( vec2( -0.016, -0.002 ), vec2( 0.016, 0.004 ) ), SEG( vec2( 0.016, 0.004 ), vec2( -0.014, -0.042 ) ) ) );
      float bolt = 1.0 - EDGE( 0.0078, bd, bw );
      c = mix( c, uKit[ 4 ], bolt * bmask );
      float seam = ( 1.0 - EDGE( 0.0035, abs( T + vee - 0.735 ), fw * 0.7 ) ) + ( 1.0 - EDGE( 0.0040, abs( T - hemT - 0.090 ), fw * 0.7 ) );
      c = mix( uKit[ 4 ], c, EDGE( hemT, T, fw ) );
      c = mix( c, uKit[ 2 ], EDGE( 0.960, T, fw ) );
      float sk = max( EDGE( 1.045, T, fw ), smoothstep( 4.0, 6.0, vPat.z ) ); c = mix( c, skin, sk );
      float t = vPat.z, ft = min( fwidth( t ), 0.08 ) + 0.004;
      float am = smoothstep( -0.0015, 0.0015, vPat.x ), lm = smoothstep( -0.0015, 0.0015, vPat.y ) * ( 1.0 - am );
      vec3 ac = mix( uKit[ 3 ], uKit[ 6 ], EDGE( ${f.cuff[0]}, t, ft ) ); float as = EDGE( ${f.cuff[1]}, t, ft ); ac = mix( ac, skin, as );
      float gl = EDGE( 1.80, t, ft ) * ${f.glove}; ac = mix( ac, mix( uKit[ 9 ], uKit[ 1 ], 1.0 - EDGE( 1.90, t, ft ) ), gl ); as *= 1.0 - gl;
      vec3 lc = mix( uKit[ 4 ], uKit[ 6 ], EDGE( ${f.hem[0]}, t, ft ) ); float ls = EDGE( ${f.hem[1]}, t, ft ); lc = mix( lc, skin, ls );
      float so = EDGE( 1.46, t, ft ) * ${f.shod}; lc = mix( lc, uKit[ 7 ], so ); lc = mix( lc, uKit[ 1 ], so * EDGE( 1.54, t, ft ) * ( 1.0 - EDGE( 1.64, t, ft ) ) );
      float sh = EDGE( 1.86, t, ft ) * ${f.shod}; lc = mix( lc, uKit[ 8 ], sh ); ls *= 1.0 - so;
      c = mix( c, ac, am ); c = mix( c, lc, lm );
      float torso = ( 1.0 - am ) * ( 1.0 - lm ), isSkin = mix( mix( sk, as, am ), ls, lm );
      // smooth vinyl-soft cloth: only a few broad folds and stitched seams
      float fold = n3( vBind / S * vec3( 0.9, 1.7, 1.1 ) );
      gPatH = ( 1.0 - isSkin ) * smoothstep( 0.30, 0.70, fold ) * 0.010 * S - seam * torso * ( 1.0 - sk ) * 0.0040 * S;
      diffuseColor.rgb = c * ( 0.60 + 0.40 * ao ) * ( 1.0 - 0.16 * clamp( seam, 0.0, 1.0 ) * torso * ( 1.0 - sk ) );
      gToonK = 1.0 - 0.80 * isSkin;
      gSss = mix( 0.12, 0.95, isSkin ) * ( 0.65 + 0.35 * vPBR.z );
      float clothR = mix( 0.52, 0.64, so * lm ), skinR = 0.44;
      #ifdef GFX_NGR
        skinR = mix( skinR, 0.18, clamp( uWetness * 1.15, 0.0, 0.92 ) );
        clothR = mix( clothR, 0.26, clamp( uWetness * 0.95, 0.0, 0.85 ) );
      #endif
      roughnessFactor = mix( clothR, skinR, isSkin );
      roughnessFactor = mix( roughnessFactor, 0.24, max( sh * lm, gl * am * 0.6 ) );
    }`;
  }

  /* ---- body shapes around the joints ---- */
  function bodyPrims(J, B, s){
    const P = [], add = (p, bone, grp, k, sigma) => { p.bone = bone; p.grp = grp; p.k = (k || 0.05) * s; p.sigma = (sigma || 0.03) * s; p.col = [1, 1, 1]; p.pbr = [0.6, 0, 0.8, 0]; P.push(p); return p; };
    const { hip, up, back, right, neck, len } = J;
    const at = (x, t, b) => hip.clone().addScaledVector(right, x * s).addScaledVector(up, t * len).addScaledVector(back, b * s);
    const ell = (c, rx, ru, rb, ax = right, ay = up, az = back) => A.ellipsoid(new THREE.Matrix4().makeBasis(ax.clone().multiplyScalar(rx * s), ay.clone().multiplyScalar(ru * s), az.clone().multiplyScalar(rb * s)).setPosition(c));
    const f = 1.0;
    // one soft pear-shaped torso: no muscle relief, just clean rounded volumes
    add(ell(at(0, 0.02, 0.004), 0.158, 0.122, 0.124), B.pelvis, 'T', 0.08);
    for (const q of [-1, 1]) add(ell(at(q * 0.066, -0.040, 0.040), 0.090, 0.100, 0.090), B.pelvis, 'T', 0.08);
    add(A.cone(at(0, 0.06, 0.006), at(0, 0.48, 0.010), 0.142 * s, 0.140 * s, back, 0.86), B.torso, 'T', 0.10, 0.05);
    add(ell(at(0, 0.64, 0.004), 0.166, 0.176, 0.128), B.torso, 'T', 0.10, 0.05);
    add(A.cone(at(-0.118, 0.88, 0.008), at(0.118, 0.88, 0.008), 0.076 * s, 0.076 * s), B.torso, 'T', 0.10);
    // neck + big friendly head
    const H = J.head, hc = H.c, hs = s * (J.headScale || 1), hu = H.up, hf = H.fwd, hr = H.right;
    const hat = (x, y, z) => hc.clone().addScaledVector(hr, x * hs).addScaledVector(hu, y * hs).addScaledVector(hf, z * hs);
    const he = (x, y, z, rx, ry, rz) => A.ellipsoid(new THREE.Matrix4().makeBasis(hr.clone().multiplyScalar(rx * hs), hu.clone().multiplyScalar(ry * hs), hf.clone().multiplyScalar(rz * hs)).setPosition(hat(x, y, z)));
    add(A.cone(mix(neck, hip, 0.05), hat(0, -0.060, -0.012), 0.060 * s, 0.056 * s), B.torso, 'T', 0.05, 0.035);
    add(he(0, 0.018, -0.002, 0.104, 0.097, 0.099), B.head, 'H', 0.10, 0.03);
    add(he(0, -0.040, 0.022, 0.082, 0.049, 0.070), B.head, 'H', 0.10, 0.03);
    for (const q of [-1, 1]) add(he(q * 0.048, -0.046, 0.050, 0.032, 0.027, 0.028), B.head, 'H', 0.10);
    add(he(0, -0.078, 0.056, 0.024, 0.013, 0.016), B.head, 'H', 0.09);
    // limbs: tapered and plump, oversized gloves and trainers
    for (const L of J.arms){
      const g = 'A' + L.side, b = L.bones, e = L.el, dirU = e.clone().sub(L.sh).normalize();
      add(A.cone(L.sh, L.sh.clone().addScaledVector(dirU, 0.05 * s), 0.076 * s, 0.072 * s), b[0], g, 0.07, 0.045);
      add(A.cone(L.sh, e, 0.066 * s, 0.047 * s), b[0], g, 0.06);
      add(A.cone(e, L.wr, 0.047 * s, 0.040 * s), b[1], g, 0.06);
      const gs = L.glove === undefined ? 1 : L.glove;
      if (gs) add(A.cone(mix(e, L.wr, 0.84), mix(e, L.wr, 0.98), 0.052 * s, 0.049 * s), b[1], g, 0.020);      // padded cuff
      const hd = L.hand, hx = L.handSide || right, hn = new V3().crossVectors(hd, hx).normalize(), G = gs ? 1.42 : 1.16;
      const he2 = (c, rl, rw, rn) => A.ellipsoid(new THREE.Matrix4().makeBasis(hd.clone().multiplyScalar(rl * s), hx.clone().multiplyScalar(rw * s), hn.clone().multiplyScalar(rn * s)).setPosition(c));
      add(he2(L.wr.clone().addScaledVector(hd, 0.040 * s), 0.052 * G, 0.041 * G, 0.030 * G), b[2], g, 0.03);
      const curl = L.curl === undefined ? 1 : L.curl;
      for (let q = 0; q < 3; q++){
        const o = (q - 1) * 0.0235 * G * s, a = L.wr.clone().addScaledVector(hd, 0.066 * G * s).addScaledVector(hx, o), m = a.clone().addScaledVector(hd, 0.026 * G * s).addScaledVector(hn, curl * -0.012 * G * s), t = m.clone().addScaledVector(hd, 0.022 * s * (1 - curl * 0.9)).addScaledVector(hn, curl * -0.030 * s);
        add(A.cone(a, m, 0.0165 * G * s, 0.0160 * G * s), b[2], g, 0.012); add(A.cone(m, t, 0.0160 * G * s, 0.0145 * G * s), b[2], g, 0.012);
      }
      const ts = L.side < 0 ? 1 : -1, ta = L.wr.clone().addScaledVector(hd, 0.028 * s).addScaledVector(hx, ts * 0.036 * G * s);
      add(A.cone(ta, ta.clone().addScaledVector(hd, 0.034 * s).addScaledVector(hx, ts * 0.014 * s).addScaledVector(hn, curl * -0.014 * s), 0.0185 * G * s, 0.0165 * G * s), b[2], g, 0.016);
    }
    for (const L of J.legs){
      const g = 'L' + L.side, b = L.bones, dirT = L.kn.clone().sub(L.hip).normalize(), dirC = L.an.clone().sub(L.kn).normalize();
      let front = dirT.clone().sub(dirC); front.lengthSq() < 0.02 ? front.copy(J.kneeFwd) : front.normalize();
      add(A.cone(L.hip, L.kn, 0.100 * s, 0.063 * s), b[0], g, 0.08, 0.05);
      add(A.cone(mix(L.hip, L.kn, 0.20).addScaledVector(front, 0.012 * s), mix(L.hip, L.kn, 0.66).addScaledVector(front, 0.010 * s), 0.088 * s, 0.066 * s), b[0], g, 0.08);
      add(A.cone(mix(L.hip, L.kn, 0.97), mix(L.kn, L.an, 0.05), 0.060 * s, 0.056 * s), b[1], g, 0.06, 0.05);
      add(A.cone(L.kn, L.an, 0.056 * s, 0.042 * s), b[1], g, 0.06);
      add(A.cone(mix(L.kn, L.an, 0.16).addScaledVector(front, -0.012 * s), mix(L.kn, L.an, 0.48).addScaledVector(front, -0.008 * s), 0.052 * s, 0.042 * s), b[1], g, 0.06);
      const td = L.toe, dn = L.down, shod = L.shod === undefined ? 1 : L.shod, W = shod ? 1.36 : 1.08, low = shod ? 0.034 : 0.042;
      if (shod) add(A.cone(mix(L.kn, L.an, 0.90), L.an.clone().addScaledVector(dn, 0.006 * s), 0.050 * s, 0.051 * s), b[2], g, 0.020);     // padded ankle collar
      const heel = L.an.clone().addScaledVector(td, -0.024 * s).addScaledVector(dn, low * s), ball = L.an.clone().addScaledVector(td, 0.112 * s).addScaledVector(dn, (low + 0.008) * s);
      add(A.cone(heel, ball, 0.040 * W * s, 0.042 * W * s, dn, 0.84), b[2], g, 0.045);
      add(A.cone(L.an, mix(heel, ball, 0.55), 0.042 * s, 0.044 * s), b[2], g, 0.045);
      add(A.cone(ball, ball.clone().addScaledVector(td, 0.040 * s).addScaledVector(dn, 0.002 * s), 0.043 * W * s, 0.037 * W * s, dn, 0.80), b[2], g, 0.040);
    }
    return P;
  }
  function distSeg(p, a, b){
    const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, px = p[0] - a.x, py = p[1] - a.y, pz = p[2] - a.z;
    const raw = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), t = Math.max(0, Math.min(1, raw));
    return [Math.hypot(px - bx * t, py - by * t, pz - bz * t), raw];
  }

  /* J: joints in root space, B: bone numbers → one skinned chunk */
  function sculptBody(J, B, s, bones, h){
    const prims = bodyPrims(J, B, s);
    const flow = (a, b) => a === b || (a === 'T' || b === 'T');
    const chunk = A.sculpt(prims, {
      h: (h || 0.0155) * s, k: 0.135 * s, sigma: 0.03 * s, bones, aoScale: 0.9 * s, adj: (a, b) => flow(a.grp, b.grp),
      extra: (x, y, z, pat, i, pr) => {
        const p = [x, y, z]; let af = -1, lf = -1, ta = 0, tl = 0;
        for (const L of J.arms){
          const u = distSeg(p, L.sh, L.el), v = distSeg(p, L.el, L.wr), w = distSeg(p, L.wr, L.wr.clone().addScaledVector(L.hand, 0.11 * s));
          const d = Math.min(u[0], v[0], w[0]), f = 0.078 * s - d;
          if (f > af){ af = f; ta = d === u[0] ? Math.min(1, u[1]) : (d === v[0] ? 1 + Math.max(0, Math.min(1, v[1])) : 2.1); }
        }
        for (const L of J.legs){
          const u = distSeg(p, L.hip, L.kn), v = distSeg(p, L.kn, L.an), w = distSeg(p, L.an, L.an.clone().addScaledVector(L.toe, 0.14 * s).addScaledVector(L.down, 0.045 * s));
          const d = Math.min(u[0], v[0], w[0]), f = 0.118 * s - d;
          if (f > lf){ lf = f; tl = d === u[0] ? Math.min(1, u[1]) : (d === v[0] ? 1 + Math.max(0, Math.min(1, v[1])) : 2.1); }
        }
        const g = pr.grp[0];
        if (g === 'T'){ const tt = ((x - J.hip.x) * J.up.x + (y - J.hip.y) * J.up.y + (z - J.hip.z) * J.up.z) / J.len; lf -= Math.max(0, tt - 0.02) * 0.9 * s; if (tt < 0.55) af = Math.min(af, -0.02); }
        if (g === 'L') af = -0.05; else if (g === 'A') lf = -0.05; else if (g === 'H'){ af = -0.05; lf = -0.05; }
        if (g === 'A') af = Math.max(af, 0.01); if (g === 'L') lf = Math.max(lf, 0.01);
        pat[i] = af; pat[i + 1] = lf; pat[i + 2] = g === 'H' ? 9 : (g === 'A' || (g !== 'L' && af > lf) ? ta : tl);
      }
    });
    return chunk;
  }

  /* ---- gear ---- */
  const std = (color, rough, metal, kit) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal || 0 }); m.userData.soft = false; if (kit !== undefined) m.userData.kit = kit; return m; };
  const tag = (chunk, fn) => { for (let i = 0; i < chunk.nv; i++) fn(i, chunk); return chunk; };
  // The FunRide helmet is built from crisp mesh panels in headGear(); this keeps the older call sites valid
  function helmet(){ return { nv: 0, pos: [], nor: [], col: [], pbr: [], pat: [], si: [], sw: [], idx: [] }; }
  // Panel of a sphere whose poles sit on the ears: a0..a1 runs nape → crown → brow, t0..t1 runs ear → ear
  function panel(r, a0, a1, t0, t1, na, nt){
    const g = new THREE.SphereGeometry(r, na || 30, nt || 12, a0, a1 - a0, t0, t1 - t0); g.rotateZ(Math.PI / 2); return g;
  }
  function face(add, hair){
    const white = std('#f7f4ee', 0.16), iris = std('#1f8f96', 0.10), pupil = std('#0b0c12', 0.06), spark = new THREE.MeshBasicMaterial({ color:'#ffffff' }), lip = std('#7c2226', 0.45), tongue = std('#e8747a', 0.50);
    spark.userData.soft = false;
    for (const q of [-1, 1]){
      const eye = new THREE.Group(); eye.position.set(q * 0.0400, -0.0030, -0.0905); eye.rotation.set(0.04, -q * 0.34, 0); add.group.add(eye);
      const e = (m, rx, ry, rz, x, y, z) => { const big = rx > 0.02, w = new THREE.Mesh(new THREE.SphereGeometry(1, big ? 20 : (rx > 0.008 ? 16 : 8), big ? 12 : (rx > 0.008 ? 8 : 6)), m); w.scale.set(rx, ry, rz); w.position.set(x, y, z); eye.add(w); };
      e(white, 0.0265, 0.0345, 0.0130, 0, 0, 0); e(iris, 0.0180, 0.0250, 0.0070, -q * 0.0030, -0.0015, -0.0082); e(pupil, 0.0115, 0.0170, 0.0052, -q * 0.0032, -0.0015, -0.0112);
      e(spark, 0.0052, 0.0068, 0.0026, -q * 0.0032 - 0.0055, 0.0085, -0.0150); e(spark, 0.0026, 0.0032, 0.0020, -q * 0.0032 + 0.0055, -0.0095, -0.0150);
      const brow = add(new THREE.SphereGeometry(1, 14, 8), hair, q * 0.0430, 0.0430, -0.0930, 0.3, -q * 0.38, -q * 0.16); brow.scale.set(0.0200, 0.0052, 0.0060);
    }
    const sk = std('#f5bc92', 0.42, 0, K.skin); sk.userData.sss = 0.95;
    const n = add(new THREE.SphereGeometry(1, 20, 14), sk, 0, -0.0240, -0.1040); n.scale.set(0.0165, 0.0135, 0.0150);
    const m = add(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lip, 0, -0.0525, -0.0985, 0.10); m.scale.set(0.0225, 0.0185, 0.0075);
    const t = add(new THREE.SphereGeometry(1, 14, 8), tongue, 0, -0.0655, -0.1020, 0.10); t.scale.set(0.0125, 0.0048, 0.0040);
    const w = add(new THREE.SphereGeometry(1, 16, 8), white, 0, -0.0540, -0.1000, 0.10); w.scale.set(0.0190, 0.0036, 0.0066);
  }
  function headGear(group, style){   // group: Object3D already placed at the head joint, y up, -z forward
    const add = (g, m, x, y, z, rx, ry, rz) => { const q = new THREE.Mesh(g, m); q.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) q.rotation.set(rx || 0, ry || 0, rz || 0); group.add(q); return q; };
    add.group = group;
    const hair = std('#4a2a16', 0.46, 0, K.hair), dark = std('#171b26', 0.42, 0.04), lens = std('#1478db', 0.05, 0.62, K.lens);
    face(add, hair);
    if (style === 'swim') return;
    const shell = std('#ffffff', 0.20, 0.0, K.helmet), accent = std('#ff542e', 0.22, 0.0, K.accent), trim = std('#0095e8', 0.24, 0.0, K.stripe), white = std('#f6f3ec', 0.30);
    // hair: nape, side locks and a swept fringe peeking out under the shell
    const tuft = (x, y, z, rx, ry, rz, ax, ay, az) => { const t = add(new THREE.SphereGeometry(1, 11, 8), hair, x, y, z, ax, ay, az); t.scale.set(rx, ry, rz); };
    tuft(0, -0.034, 0.052, 0.094, 0.056, 0.060);
    tuft(-0.042, -0.082, 0.082, 0.018, 0.034, 0.016, 0.55, 0, -0.25); tuft(0.004, -0.088, 0.088, 0.020, 0.036, 0.016, 0.60); tuft(0.046, -0.080, 0.080, 0.018, 0.032, 0.016, 0.55, 0, 0.28);
    for (const q of [-1, 1]) tuft(q * 0.100, -0.030, -0.030, 0.012, 0.034, 0.020, 0.2, 0, q * 0.12);
    tuft(-0.046, 0.066, -0.088, 0.034, 0.014, 0.022, 0.5, 0.35, 0.34); tuft(-0.006, 0.072, -0.100, 0.030, 0.014, 0.018, 0.5, 0, 0.30); tuft(0.040, 0.070, -0.092, 0.030, 0.013, 0.020, 0.5, -0.35, 0.10);
    // round shell with crown stripe, sunk air slots, rolled rim
    const A0 = Math.PI / 2 - 0.50, A1 = Math.PI * 1.5 - 0.58, mid = Math.PI / 2, R = 0.1245, shellG = new THREE.Group(); shellG.position.set(0, 0.014, 0.004); shellG.scale.set(1, 1, 1.06); group.add(shellG);
    const put = (g, m) => { const q = new THREE.Mesh(g, m); shellG.add(q); return q; };
    put(panel(R, A0, A1, 0, Math.PI, 40, 30), shell);
    put(panel(R * 1.010, A0 + 0.02, A1 - 0.02, mid - 0.235, mid + 0.235, 40, 8), accent);
    for (const q of [-1, 1]){
      put(panel(R * 1.013, A0 + 0.02, A1 - 0.02, mid + q * 0.235 - 0.032, mid + q * 0.235 + 0.032, 40, 3), trim);
      for (const [b0, b1, o, w] of [[Math.PI * 0.60, Math.PI * 0.86, 0.50, 0.062], [Math.PI * 0.94, Math.PI * 1.16, 0.50, 0.062], [Math.PI * 0.68, Math.PI * 0.98, 0.80, 0.050]]){
        // capsule-shaped slot: concentric rings hugging the dome
        const P = [], N = [], I = [], n = 28, m = 5, c0 = (b0 + b1) / 2, hw = (b1 - b0) / 2;
        const at = (a, t) => { const d = [-Math.cos(t), -Math.cos(a) * Math.sin(t), Math.sin(a) * Math.sin(t)]; P.push(d[0] * R * 1.011, d[1] * R * 1.011, d[2] * R * 1.011); N.push(...d); };
        for (let r = 0; r <= m; r++) for (let i = 0; i < n; i++){ const k = i / n * Math.PI * 2, ca = Math.cos(k), sa = Math.sin(k), f = r / m; at(c0 + f * Math.sign(ca) * Math.pow(Math.abs(ca), 0.55) * hw, mid + q * (o + f * Math.sign(sa) * Math.pow(Math.abs(sa), 0.8) * w)); }
        for (let r = 0; r < m; r++) for (let i = 0; i < n; i++){ const a = r * n + i, b = r * n + (i + 1) % n; q > 0 ? I.push(a, b, a + n, b, b + n, a + n) : I.push(a, a + n, b, b, a + n, b + n); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
        { const a = I[0] * 3 + 0, e = k => [P[I[k] * 3], P[I[k] * 3 + 1], P[I[k] * 3 + 2]], A1 = e(n * 6), B1 = e(n * 6 + 1), C1 = e(n * 6 + 2), u = B1.map((v, i) => v - A1[i]), w1 = C1.map((v, i) => v - A1[i]);
          if ((u[1] * w1[2] - u[2] * w1[1]) * A1[0] + (u[2] * w1[0] - u[0] * w1[2]) * A1[1] + (u[0] * w1[1] - u[1] * w1[0]) * A1[2] < 0) for (let i = 0; i < I.length; i += 3){ const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
        g.setIndex(I);
        put(g, dark);
      }
    }
    const rim = a => { const pts = []; for (let i = 0; i <= 18; i++){ const t = 0.06 + i / 18 * (Math.PI - 0.12); pts.push(v3(-R * Math.cos(t), -R * Math.cos(a) * Math.sin(t), R * Math.sin(a) * Math.sin(t))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0066, 8, false); };
    put(rim(A0), white); put(rim(A1), white);
    // ear pucks with little swept wings: the FunRide silhouette
    for (const q of [-1, 1]){
      const puck = [[0.001, 0.016], [0.020, 0.0155], [0.031, 0.012], [0.036, 0.004], [0.036, -0.010], [0.001, -0.012]].map(p => new THREE.Vector2(p[0], p[1])).reverse();
      const a = new THREE.Mesh(new THREE.LatheGeometry(puck, 24), accent); a.rotation.z = -q * Math.PI / 2; a.position.set(q * 0.121, 0.004, 0.002); group.add(a);
      const d = add(new THREE.SphereGeometry(1, 16, 10), white, q * 0.134, 0.004, 0.002); d.scale.set(0.006, 0.017, 0.017);
      for (let i = 0; i < 3; i++){ const f = add(new THREE.SphereGeometry(1, 10, 7), i === 1 ? trim : white, q * (0.132 + i * 0.002), 0.030 - i * 0.017, 0.046 - i * 0.002, 0.52 - i * 0.30, q * 0.30, 0); f.scale.set(0.0068, 0.0120, 0.038 - i * 0.006); }
    }
    // goggles parked on the brow
    const gl = (r, a0, a1, t0, t1, m) => put(panel(r, a0, a1, t0, t1, 10, 22), m), gA = A1 - 0.10;
    put(panel(R * 1.030, gA - 0.40, gA, 0.30, Math.PI - 0.30, 8, 26), dark);
    gl(R * 1.075, gA - 0.45, gA + 0.02, mid - 0.66, mid + 0.66, white); gl(R * 1.095, gA - 0.39, gA - 0.04, mid - 0.58, mid + 0.58, lens);
  }

  // Silicone cap + goggles (group: y = crown, -z = face)
  function swimGear(group){
    const cap = std('#ffffff', 0.22, 0.02, K.helmet), line = std('#ffffff', 0.22, 0.02, K.accent), dark = std('#12151c', 0.36, 0.06), lens = std('#1478db', 0.04, 0.88, K.lens);
    const add = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); group.add(q); return q; };
    const fa = (g, m, x, y, z, rx, ry, rz) => { const q = add(g, m, x || 0, y || 0, z || 0); if (rx || ry || rz) q.rotation.set(rx || 0, ry || 0, rz || 0); return q; }; fa.group = group; face(fa, std('#4a2a16', 0.46, 0, K.hair));
    const c = add(new THREE.SphereGeometry(0.1125, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.53), cap, 0, 0.018, 0.006); c.rotation.x = 0.34; c.scale.set(1.0, 0.97, 1.0);
    const l = add(new THREE.TorusGeometry(0.1125, 0.0045, 6, 40, Math.PI), line, 0, 0.018, 0.006); l.rotation.set(0.34, Math.PI / 2, 0, 'YXZ'); l.scale.set(1.0, 0.98, 3.6);
    const st = add(new THREE.TorusGeometry(0.106, 0.0045, 6, 40), dark, 0, 0.004, 0.004); st.rotation.x = Math.PI / 2 - 0.12; st.scale.set(1.05, 1.03, 1);
    for (const q of [-1, 1]){ const e = add(new THREE.SphereGeometry(0.027, 16, 12), lens, q * 0.040, 0.002, -0.096); e.scale.set(1.25, 1.10, 0.72); e.rotation.y = -q * 0.30; const r = add(new THREE.TorusGeometry(0.027, 0.005, 6, 20), dark, q * 0.040, 0.002, -0.098); r.scale.set(1.25, 1.10, 1); r.rotation.y = -q * 0.30; }
  }

  /* =====================================================================
     SWIMMER  — nodes come from swim.js; pose() lays the body out for binding
     ===================================================================== */
  // Old puff / droplet meshes are replaced by GPU particles
  function dropMeshes(parts, keys){ for (const k of keys){ (parts[k] || []).forEach(m => m.parent && m.parent.remove(m)); parts[k] = []; } }
  function dressSwimmer(parts, pose){
    dropMeshes(parts, ['handSplashes', 'wakePuffs', 'diveSplashDrops']);
    const root = parts.root, body = parts.bodyRollGroup, node = p => { const g = new THREE.Group(); p.add(g); return g; };
    A.hollow(body, parts);
    pose(parts);
    const hg = node(parts.headPivot); hg.position.set(0, 0.045, -0.250); hg.rotation.x = -Math.PI / 2 + 0.42; hg.scale.setScalar(1.80); swimGear(hg);
    root.updateMatrixWorld(true);
    const s = 1.22 * 1.10, hip = pt(body, 0, 0.0, 0.285), neck = pt(body, 0, 0.020, -0.395), up = neck.clone().sub(hip), len = up.length(); up.normalize();
    const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize(), H = frame(hg);
    A.fuse(root, parts, { pattern:'human_swim', rigid: () => true, extra: ({ boneIdx: bi, chunks }) => {
      const B = { pelvis: bi(body), torso: bi(body), head: bi(parts.headPivot) };
      const arms = [parts.armL, parts.armR].map(a => { const el = pt(a.upper, 0, 0.5, 0), sh = pt(a.upper, 0, -0.5, 0), wr = pt(a.forearm, 0, 0.5, 0), d = wr.clone().sub(el).normalize();
        return { side: a.side, sh, el, wr: wr.clone().addScaledVector(d, -0.03), hand: d, handSide: new V3().crossVectors(d, v3(0, 1, 0)).normalize(), curl: 0.15, glove: 0, bones: [bi(a.upper), bi(a.forearm), bi(a.hand)] }; });
      const legs = [parts.legL, parts.legR].map(l => ({ side: l.side, hip: pt(l.hip, 0, 0, 0), kn: pt(l.knee, 0, 0, 0), an: pt(l.ankle, 0, 0, 0), toe: v3(0, -0.30, 1).normalize(), down: v3(0, 1, 0.30).normalize(), shod: 0, bones: [bi(l.hip), bi(l.knee), bi(l.ankle)] }));
      const J = { hip, up, back, right, neck, len, head: H, headScale: 1.80 / s, arms, legs, kneeFwd: v3(0, -1, 0) };
      registerPattern('human_swim', J, s, { cuff: ['0.46', '0.56'], hem: ['0.60', '0.70'], glove: '0.0', shod: '0.0' });
      chunks.push(sculptBody(J, B, s, 64, 0.0165));
    } });
    return BATCH.compact(root);
  }

  /* =====================================================================
     DUCK-BOAT PILOT — recumbent rider sculpted into the sculpted boat
     ===================================================================== */
  let pilotCache = null;
  function dressPilot(parts, pose){
    dropMeshes(parts, ['wheelSpray', 'splashDrops']);
    const root = parts.root, T = parts.torsoPivot;
    A.hollow(parts.riderGroup, parts);
    pose(parts);
    const hg = new THREE.Group(); parts.headPivot.add(hg); hg.position.set(0, HEAD_Y + 0.010, HEAD_Z + 0.02); hg.scale.setScalar(HEAD); headGear(hg, 'boat');
    root.updateMatrixWorld(true);
    const hip = pt(T, 0, -0.02, 0), neck = pt(T, 0, 0.545, 0), up = neck.clone().sub(hip), len = up.length(); up.normalize();
    const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize(), H = frame(hg);
    A.fuse(root, parts, { pattern:'human_boat', h: 0.044, k: 0.12, sigma: 0.05, minR: 0.07, sss: 0.10, pat0: -10, aoScale: 1.4, extra: ({ boneIdx: bi, chunks }) => {
      const B = { pelvis: bi(parts.riderGroup), torso: bi(T), head: bi(parts.headPivot) };
      const arms = [parts.armL, parts.armR].map(a => { const el = pt(a.upper, 0, 0.5, 0), sh = pt(a.upper, 0, -0.5, 0), wr = pt(a.forearm, 0, 0.5, 0), d = wr.clone().sub(el).normalize();
        return { side: a.side, sh, el, wr: wr.clone().addScaledVector(d, -0.05), hand: v3(-a.side * 0.35, 0.05, -1).normalize(), handSide: v3(1, 0, 0), curl: 1, bones: [bi(a.upper), bi(a.forearm), bi(a.hand)] }; });
      const legs = [parts.legL, parts.legR].map(l => ({ side: l.side, hip: pt(l.thigh, 0, -0.5, 0), kn: pt(l.thigh, 0, 0.5, 0), an: pt(l.calf, 0, 0.5, 0), toe: v3(0, 0.80, -0.60), down: v3(0, -0.60, -0.80), bones: [bi(l.thigh), bi(l.calf), bi(l.shoe)] }));
      const J = { hip, up, back, right, neck, len, head: H, headScale: HEAD, arms, legs, kneeFwd: v3(0, 1, 0) };
      registerPattern('human_boat', J, 1, { cuff: ['0.60', '0.69'], hem: ['0.66', '0.745'], glove: '1.0', shod: '1.0' });
      // All six boats share the same pilot body
      const sig = Object.values(B).concat(...arms.map(a => a.bones), ...legs.map(l => l.bones)).join();
      if (!pilotCache || pilotCache.sig !== sig) pilotCache = { sig, c: [sculptBody(J, B, 1, 64, 0.0165), helmet(H, HEAD, B.head, 64)] };
      chunks.push(...pilotCache.c);
    } });
    return BATCH.compact(root);
  }

  const UP = v3(0, 1, 0);
  // World-space helper: joints read from the posed rig
  function frame(node){ const m = node.matrixWorld; return { c: new V3().setFromMatrixPosition(m), up: v3(0, 1, 0).transformDirection(m), right: v3(1, 0, 0).transformDirection(m), fwd: v3(0, 0, -1).transformDirection(m) }; }
  const pt = (node, x, y, z) => v3(x, y, z).applyMatrix4(node.matrixWorld);

  function registerPattern(name, J, s, o){
    GFX.PATTERNS[name] = kitShader(Object.assign({ hip: J.hip, up: J.up, back: J.back, right: J.right, len: J.len, s, head: J.head, hs: s * (J.headScale || 1) }, o));
  }

  /* =====================================================================
     ROAD CYCLIST + BIKE (single skinned mesh)
     ===================================================================== */
  function tubeBetween(parent, p1, p2, r1, r2, mat, sx = 1, seg = 14){
    const a = v3(...p1), b = v3(...p2), c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, a.distanceTo(b), seg), mat);
    c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
    if (sx !== 1) c.scale.set(sx, 1, 1);
    parent.add(c); return c;
  }
  function pipe(parent, pts, r, mat, seg = 14){ const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p))), seg, r, 8, false), mat); parent.add(m); return m; }
  function buildBike(bikeGroup){
    const frame = std('#d94426', 0.16, 0.24, K.frame), accent = std('#f4f4f2', 0.22, 0.08, K.accent), carbon = std('#191d24', 0.24, 0.22), rubber = std('#111215', 0.88), gum = std('#1e1814', 0.78),
          metal = std('#d2d8e0', 0.16, 0.92), tape = std('#161920', 0.80), gold = std('#cfa852', 0.20, 0.94);
    const rimInk = std('#f4efe2', 0.55);
    const wheel = () => {
      const g = new THREE.Group();
      const lathe = (prof, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 40), m); q.rotation.z = Math.PI / 2; g.add(q); return q; };
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.333, 0.0360, 11, 46), rubber); tire.rotation.y = Math.PI / 2; g.add(tire);
      lathe([[0.318, 0.0260], [0.306, 0.0290], [0.276, 0.0230], [0.254, 0.0100], [0.250, 0.0]].concat([[0.254, -0.0100], [0.276, -0.0230], [0.306, -0.0290], [0.318, -0.0260]]), accent).material.side = THREE.DoubleSide;
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]){ const d = new THREE.Mesh(new THREE.RingGeometry(0.322, 0.340, 18, 1, i * 2.094, 1.30), rimInk); d.rotation.y = s * Math.PI / 2; d.position.x = s * 0.0350; g.add(d); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.092, 16), accent); hub.rotation.z = Math.PI / 2; g.add(hub);
      for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2, s = i % 2 ? 1 : -1; tubeBetween(g, [s * 0.030, Math.cos(a + 0.12) * 0.016, Math.sin(a + 0.12) * 0.016], [0, Math.cos(a) * 0.256, Math.sin(a) * 0.256], 0.0030, 0.0030, metal, 1, 6); }
      const rotor = new THREE.Mesh(new THREE.RingGeometry(0.052, 0.072, 28), metal); rotor.rotation.y = -Math.PI / 2; rotor.position.x = -0.044; g.add(rotor);
      return g;
    };
    const rearWheel = wheel(); rearWheel.position.set(0, 0.370, 0.54); bikeGroup.add(rearWheel);
    for (let i = 0; i < 5; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.052 - i * 0.007, 0.052 - i * 0.007, 0.003, 22), i === 1 ? gold : metal); c.rotation.z = Math.PI / 2; c.position.x = 0.030 + i * 0.0052; rearWheel.add(c); }
    const steerGroup = new THREE.Group(); steerGroup.position.set(0, 0.78, -0.40); bikeGroup.add(steerGroup);
    const frontWheel = wheel(); frontWheel.position.set(0, -0.410, -0.18); steerGroup.add(frontWheel);
    // fork, head tube, one-piece cockpit
    for (const s of [-1, 1]) pipe(steerGroup, [[s * 0.018, 0.0, -0.012], [s * 0.056, -0.05, -0.035], [s * 0.062, -0.24, -0.105], [s * 0.058, -0.412, -0.18]], 0.0190, frame);
    tubeBetween(steerGroup, [0, -0.035, 0.0], [0, 0.125, 0.040], 0.042, 0.036, frame);
    tubeBetween(steerGroup, [0, 0.128, 0.036], [0, 0.150, -0.098], 0.021, 0.017, carbon);
    for (const s of [-1, 1]){
      pipe(steerGroup, [[0, 0.150, -0.098], [s * 0.10, 0.152, -0.100], [s * 0.19, 0.150, -0.105], [s * 0.208, 0.150, -0.150], [s * 0.212, 0.120, -0.196], [s * 0.216, 0.060, -0.186], [s * 0.222, 0.018, -0.130], [s * 0.226, 0.014, -0.050]], 0.0190, tape, 34);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), gum); hood.scale.set(0.0165, 0.024, 0.046); hood.position.set(s * 0.210, 0.170, -0.188); hood.rotation.x = -0.35; steerGroup.add(hood);
      pipe(steerGroup, [[s * 0.211, 0.158, -0.222], [s * 0.214, 0.110, -0.236], [s * 0.218, 0.050, -0.214]], 0.0052, metal, 10);
      const plug = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 10, 8), accent); plug.position.set(s * 0.226, 0.014, -0.046); steerGroup.add(plug);
    }
    const comp = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.012, 0.074), tape); comp.position.set(0, 0.170, -0.165); steerGroup.add(comp);
    const scrMat = new THREE.MeshBasicMaterial({ color:'#48e0ff' }), scr = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.002, 0.054), scrMat); scr.position.set(0, 0.177, -0.165); steerGroup.add(scr);
    // frame
    tubeBetween(bikeGroup, [0, 0.31, 0.06], [0, 0.82, 0.22], 0.036, 0.042, frame, 0.85);
    tubeBetween(bikeGroup, [0, 0.805, 0.212], [0, 0.880, -0.365], 0.034, 0.040, frame, 0.90);
    tubeBetween(bikeGroup, [0, 0.31, 0.06], [0, 0.785, -0.388], 0.050, 0.054, frame, 0.82);
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.082, 20), frame); bb.rotation.z = Math.PI / 2; bb.position.set(0, 0.31, 0.06); bikeGroup.add(bb);
    for (const s of [-1, 1]){
      pipe(bikeGroup, [[s * 0.022, 0.312, 0.078], [s * 0.046, 0.322, 0.20], [s * 0.060, 0.370, 0.54]], 0.0175, frame);
      pipe(bikeGroup, [[s * 0.012, 0.690, 0.182], [s * 0.046, 0.600, 0.290], [s * 0.060, 0.370, 0.54]], 0.0150, frame);
    }
    const band = tubeBetween(bikeGroup, [0, 0.520, -0.138], [0, 0.640, -0.251], 0.0530, 0.0536, accent, 0.825); band.userData.t = 1;
    tubeBetween(bikeGroup, [0, 0.80, 0.214], [0, 0.945, 0.262], 0.0135, 0.0135, carbon, 0.7);
    // saddle
    const sm = std('#14161c', 0.55);
    for (const [x, y, z, a, b, c] of [[0, 0.950, 0.318, 0.098, 0.032, 0.076], [0, 0.950, 0.235, 0.054, 0.028, 0.096], [0, 0.948, 0.150, 0.032, 0.024, 0.060]]){ const q = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), sm); q.scale.set(a, b, c); q.position.set(x, y, z); bikeGroup.add(q); }
    for (const s of [-1, 1]) pipe(bikeGroup, [[s * 0.020, 0.952, 0.165], [s * 0.022, 0.938, 0.235], [s * 0.022, 0.948, 0.325]], 0.0035, metal, 10);
    // bottles, drivetrain
    const bottle = std('#f2f5f8', 0.42);
    const b1 = tubeBetween(bikeGroup, [0, 0.440, -0.020], [0, 0.585, -0.160], 0.041, 0.041, bottle), cap = tubeBetween(bikeGroup, [0, 0.585, -0.160], [0, 0.612, -0.186], 0.021, 0.036, accent);
    const chainRing = new THREE.Group(); 
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.0075, 6, 40), carbon); ring.rotation.y = Math.PI / 2; ring.scale.z = 0.45; ring.position.set(0.052, 0.31, 0.06); bikeGroup.add(ring);
    tubeBetween(bikeGroup, [0.052, 0.404, 0.06], [0.044, 0.408, 0.54], 0.0035, 0.0035, metal, 1, 5); tubeBetween(bikeGroup, [0.052, 0.216, 0.06], [0.050, 0.262, 0.556], 0.0035, 0.0035, metal, 1, 5);
    tubeBetween(bikeGroup, [0.056, 0.335, 0.552], [0.056, 0.248, 0.566], 0.011, 0.008, carbon, 1, 8);
    const crankPivot = new THREE.Group(); crankPivot.position.set(0, 0.31, 0.06); bikeGroup.add(crankPivot);
    for (const s of [-1, 1]) tubeBetween(crankPivot, [s * 0.066, 0, 0], [s * 0.088, -s * 0.175, 0], 0.0135, 0.0100, carbon, 1, 10);
    for (let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.4; tubeBetween(crankPivot, [0.054, 0, 0], [0.052, Math.cos(a) * 0.092, Math.sin(a) * 0.092], 0.010, 0.0065, carbon, 1, 6); }
    const pedal = () => { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.022, 0.092), carbon); g.add(q); bikeGroup.add(g); return g; };
    const pedalL = pedal(), pedalR = pedal();
    // lights
    const tl = new THREE.MeshStandardMaterial({ color:'#ff1530', emissive:'#ff1530', emissiveIntensity: 2.4, roughness: 0.3 }); tl.userData.soft = false;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.058, 0.020), tl); tail.position.set(0, 0.872, 0.258); tail.rotation.x = 0.32; bikeGroup.add(tail);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.040), new THREE.MeshBasicMaterial({ color:'#f0f9ff' })); hl.position.set(0, 0.118, -0.150); steerGroup.add(hl);
    return { steerGroup, rearWheel, frontWheel, crankPivot, pedalL, pedalR };
  }

  function cyclistProto(texShadow, pose){
    const root = new THREE.Group(), bikeGroup = new THREE.Group(); root.add(bikeGroup);
    const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.90, 22), new THREE.MeshBasicMaterial({ map: texShadow, transparent: true, depthWrite: false, opacity: 0.55 }));
    shadowDisc.rotation.x = -Math.PI / 2; shadowDisc.scale.set(0.46, 1.30, 1); shadowDisc.position.y = 0.025; shadowDisc.userData.noShadow = true; root.add(shadowDisc);
    const parts = Object.assign({ root, bikeGroup, danceAmt: 0, tuckAmt: 0, swaySmooth: 0, pitchSmooth: 0 }, buildBike(bikeGroup));
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), new THREE.MeshBasicMaterial({ color:'#ff2442', transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false }));
    halo.position.set(0, 0.872, 0.285); halo.userData.noShadow = true; bikeGroup.add(halo); parts.tailHalo = halo;
    const beamGeo = new THREE.ConeGeometry(1.15, 7.8, 20, 1, true); beamGeo.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vL; varying vec3 vN, vV; void main(){ vL = uv.y; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalMatrix * normal; vV = - mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vL; varying vec3 vN, vV; void main(){ float f = pow( abs( dot( normalize( vN ), normalize( vV ) ) ), 2.2 ); gl_FragColor = vec4( vec3( 0.80, 0.92, 1.0 ) * f * vL * vL * 0.10, 1.0 ); }' }));
    beam.position.set(0, 0.62, -4.3); beam.visible = false; beam.userData.noShadow = true; bikeGroup.add(beam); parts.headBeam = beam;
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.02, 40), new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false }));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.055; aura.visible = false; aura.userData.noShadow = true; root.add(aura); parts.auraRing = aura;

    // Joint rig driven by animateCyclist3D
    const riderGroup = new THREE.Group(); bikeGroup.add(riderGroup);
    const node = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const pelvisGroup = node(riderGroup, 0, 1.0, 0.25), torsoPivot = node(pelvisGroup, 0, 0.03, -0.02), headPivot = node(torsoPivot, 0, 0.58, -0.02);
    const arm = () => ({ upper: node(riderGroup), elbow: node(riderGroup), forearm: node(riderGroup), hand: node(riderGroup) });
    const leg = () => ({ thigh: node(riderGroup), knee: node(riderGroup), calf: node(riderGroup), footGroup: node(riderGroup) });
    Object.assign(parts, { riderGroup, pelvisGroup, torsoPivot, headPivot, leftArm: arm(), rightArm: arm(), leftLeg: leg(), rightLeg: leg() });
    const hg = node(headPivot, 0, HEAD_Y, HEAD_Z); hg.scale.setScalar(HEAD); headGear(hg, 'bike');
    // short racing scarf: knot hugs the neck, the tail flutters (animateCyclist3D)
    const scarf = node(torsoPivot, -0.075, 0.515, 0.070), scarfTip = node(scarf, -0.030, 0.0, 0.130);
    Object.assign(parts, { scarf, scarfTip });
    const mS = std('#facc15', 0.62, 0, K.accent), mS2 = std('#0095e8', 0.62, 0, K.stripe);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.031, 10, 26), mS); collar.rotation.x = Math.PI / 2; collar.scale.set(1.15, 1, 0.92); collar.position.set(0, 0.528, 0.004); torsoPivot.add(collar);
    const flap = (p, m, x, y, z, rx, ry, rz, yaw) => { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), m); q.position.set(x, y, z); q.scale.set(rx, ry, rz); q.rotation.y = yaw; p.add(q); };
    flap(scarf, mS, 0, 0, 0.0, 0.036, 0.032, 0.036, 0); flap(scarf, mS, -0.016, 0, 0.075, 0.040, 0.013, 0.082, -0.20);
    flap(scarfTip, mS, -0.010, 0, 0.050, 0.046, 0.012, 0.082, -0.22); flap(scarfTip, mS2, -0.028, 0, 0.118, 0.045, 0.0125, 0.026, -0.22);
    pose(parts); root.updateMatrixWorld(true);

    const T = torsoPivot, hip = pt(T, 0, -0.03, 0.02), neck = pt(T, 0, 0.525, 0.0), up = neck.clone().sub(hip), len = up.length(); up.normalize();
    const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize();
    const H = frame(headPivot); H.c = pt(headPivot, 0, HEAD_Y, HEAD_Z);
    const mk = (n, q) => [pt(n, 0, -0.5, 0), pt(n, 0, 0.5, 0)];
    A.fuse(root, parts, {
      pattern: 'human_bike', rigid: () => true,
      extra: ({ boneIdx, chunks }) => {
        const b = {}; const bi = n => boneIdx(n);
        const B = { pelvis: bi(pelvisGroup), torso: bi(T), head: bi(headPivot) };
        const arms = [[parts.leftArm, -1], [parts.rightArm, 1]].map(([a, side]) => {
          const [sh, el] = mk(a.upper), [, wr] = mk(a.forearm);
          return { side, sh, el, wr: wr.clone().addScaledVector(wr.clone().sub(el).normalize(), -0.028), hand: v3(-side * 0.12, -0.10, -1).normalize(), handSide: v3(1, 0, 0), curl: 1, bones: [bi(a.upper), bi(a.forearm), bi(a.hand)] };
        });
        const legs = [[parts.leftLeg, -1], [parts.rightLeg, 1]].map(([l, side]) => {
          const [hp, kn] = mk(l.thigh), [, an] = mk(l.calf), ff = frame(l.footGroup);
          return { side, hip: hp, kn, an, toe: ff.fwd, down: ff.up.clone().negate(), bones: [bi(l.thigh), bi(l.calf), bi(l.footGroup)] };
        });
        const J = { hip, up, back, right, neck, len, head: H, headScale: HEAD, arms, legs, kneeFwd: v3(0, 0, -1) };
        registerPattern('human_bike', J, 1, { cuff: ['0.60', '0.69'], hem: ['0.66', '0.745'], glove: '1.0', shod: '1.0' });
        chunks.push(sculptBody(J, B, 1, 64, 0.0185), helmet(H, HEAD, B.head, 64));
      }
    });
    return BATCH.compact(root);
  }

  function createCyclist(kit, texShadow, pose){
    return A.instance('cyclist_ngr', () => cyclistProto(texShadow, pose), kitColors(kit));
  }

  window.FUNRIDE_HUMAN = { HEAD, HEAD_Y, HEAD_Z, K, kitColors, sculptBody, headGear, helmet, frame, pt, registerPattern, createCyclist, dressSwimmer, dressPilot, std, tubeBetween, pipe };
})();
