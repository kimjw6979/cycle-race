/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Realistic Human Athletes (human.js v25-NGR)
   One seamless body (cyclist, swimmer, duck-boat pilot) grown around the
   game's IK joints, dressed by a per-pixel kit shader: jersey bands, side
   panels, cuffs, socks, skin with subsurface scattering, cloth folds.
   ========================================================================= */
(function(){
  const A = window.FUNRIDE_ACTOR, GFX = window.FUNRIDE_GFX, BATCH = window.FUNRIDE_BATCH;
  if (!A) return;
  const V3 = THREE.Vector3, v3 = (x, y, z) => new V3(x, y, z);
  const mix = (a, b, t) => a.clone().lerp(b, t);

  const HEAD = 1.02;    // true photorealistic athletic human head proportion
  /* Kit slots shared with the shader */
  const K = { jersey:0, accent:1, stripe:2, sleeve:3, shorts:4, skin:5, grip:6, sock:7, shoe:8, glove:9, hair:10, helmet:11, frame:12, lens:13 };
  const HAIR = ['#2a1a12', '#17120f', '#5a3318', '#8a5a2a', '#3a2418', '#c08a4a', '#101014', '#6b2d1a'];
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
      float skinN = n3( vBind * 2.4 );
      vec3 skin = uKit[ 5 ] * mix( vec3( 0.96, 0.93, 0.91 ), vec3( 1.03, 1.00, 0.97 ), skinN );
      #define EDGE( a, v, w ) smoothstep( ( a ) - ( w ), ( a ) + ( w ), v )
      #define BAND( a, b ) ( EDGE( a, T, fw ) * ( 1.0 - EDGE( b, T, fw ) ) )
      vec3 c = uKit[ 0 ];
      float vee = abs( X ) * 0.55;
      #define VBAND( a, b ) ( EDGE( a, T + vee, fw ) * ( 1.0 - EDGE( b, T + vee, fw ) ) )
      c = mix( c, uKit[ 1 ], VBAND( 0.62, 0.80 ) ); c = mix( c, uKit[ 2 ], VBAND( 0.80, 0.865 ) );
      c = mix( c, uKit[ 2 ], BAND( 0.36, 0.445 ) ); c = mix( c, uKit[ 1 ], BAND( 0.445, 0.475 ) );
      float side = EDGE( 0.124 - 0.05 * T, abs( X ), fx ) * ( 1.0 - EDGE( 0.72, T, 0.05 ) ); c = mix( c, uKit[ 4 ] * 1.5 + 0.01, side * 0.9 );
      float bmask = smoothstep( 0.0, 0.03, bk );
      float pk = max( BAND( 0.300, 0.309 ), max( ( 1.0 - EDGE( 0.0022, abs( abs( X ) - 0.036 ), fx ) ), 0.0 ) * BAND( 0.09, 0.30 ) ) * bmask * step( abs( X ), 0.105 );
      c *= 1.0 - 0.42 * pk;
      c = mix( uKit[ 4 ], c, EDGE( 0.060, T, fw ) );
      c = mix( c, uKit[ 1 ], EDGE( 0.965, T, fw ) );
      float sk = EDGE( 1.035, T, fw ); c = mix( c, skin, sk );
      float t = vPat.z, ft = min( fwidth( t ), 0.08 ) + 0.004;
      float am = smoothstep( -0.0015, 0.0015, vPat.x ), lm = smoothstep( -0.0015, 0.0015, vPat.y ) * ( 1.0 - am );
      vec3 ac = mix( uKit[ 3 ], uKit[ 6 ], EDGE( ${f.cuff[0]}, t, ft ) ); float as = EDGE( ${f.cuff[1]}, t, ft ); ac = mix( ac, skin, as );
      float gl = EDGE( 1.93, t, ft ) * ${f.glove}; ac = mix( ac, uKit[ 9 ], gl ); as *= 1.0 - gl;
      vec3 lc = mix( uKit[ 4 ], uKit[ 6 ], EDGE( ${f.hem[0]}, t, ft ) ); float ls = EDGE( ${f.hem[1]}, t, ft ); lc = mix( lc, skin, ls );
      float so = EDGE( 1.50, t, ft ) * ${f.shod}; lc = mix( lc, uKit[ 7 ], so ); lc = mix( lc, uKit[ 1 ], so * EDGE( 1.56, t, ft ) * ( 1.0 - EDGE( 1.62, t, ft ) ) );
      float sh = EDGE( 1.90, t, ft ) * ${f.shod}; lc = mix( lc, uKit[ 8 ], sh ); ls *= 1.0 - so;
      c = mix( c, ac, am ); c = mix( c, lc, lm );
      float isSkin = mix( mix( sk, as, am ), ls, lm );
      vec3 fp = vBind / S;
      float fold = n3( fp * vec3( 1.6, 3.4, 2.0 ) + n3( fp * 1.2 ) * 0.45 );
      float knit = sin( fp.x * 160.0 ) * sin( fp.y * 160.0 ) * 0.5 + 0.5;
      gPatH = ( 1.0 - isSkin ) * ( smoothstep( 0.24, 0.76, fold ) * 0.011 + ( knit - 0.5 ) * 0.0014 ) * S;
      gPatH -= pk * 0.0022 * S;
      diffuseColor.rgb = c * ( 0.46 + 0.54 * ao ) * mix( 0.90 + 0.16 * fold + ( knit - 0.5 ) * 0.03, 1.0, isSkin );
      gSss = mix( 0.08, 0.88, isSkin ) * ( 0.65 + 0.35 * vPBR.z );
      float clothR = mix( 0.54, 0.68, so * lm );
      float skinR = 0.40;
      #ifdef GFX_NGR
        skinR = mix( skinR, 0.15, clamp( uWetness * 1.15, 0.0, 0.92 ) );
        clothR = mix( clothR, 0.22, clamp( uWetness * 0.95, 0.0, 0.85 ) );
      #endif
      roughnessFactor = mix( clothR, skinR, isSkin );
      roughnessFactor = mix( roughnessFactor, 0.22, sh * lm );
    }`;
  }

  /* ---- body shapes around the joints ---- */
  function bodyPrims(J, B, s){
    const P = [], add = (p, bone, grp, k, sigma) => { p.bone = bone; p.grp = grp; p.k = (k || 0.05) * s; p.sigma = (sigma || 0.03) * s; p.col = [1, 1, 1]; p.pbr = [0.6, 0, 0.8, 0]; P.push(p); return p; };
    const { hip, up, back, right, neck, len } = J;
    const at = (x, t, b) => hip.clone().addScaledVector(right, x * s).addScaledVector(up, t * len).addScaledVector(back, b * s);
    const ell = (c, rx, ru, rb, ax = right, ay = up, az = back) => A.ellipsoid(new THREE.Matrix4().makeBasis(ax.clone().multiplyScalar(rx * s), ay.clone().multiplyScalar(ru * s), az.clone().multiplyScalar(rb * s)).setPosition(c));
    const f = 1.0;
    // pelvis, glutes, waist, ribcage, shoulder girdle
    add(ell(at(0, 0.02, 0.0), 0.152, 0.110, 0.108), B.pelvis, 'T');
    for (const q of [-1, 1]) add(ell(at(q * 0.070, -0.045, 0.042), 0.082, 0.098, 0.082), B.pelvis, 'T', 0.06);
    add(A.cone(at(0, 0.05, 0.004), at(0, 0.45, 0.012), 0.124 * s, 0.128 * s, back, 0.80), B.torso, 'T', 0.09, 0.05);
    add(ell(at(0, 0.66, 0.006), 0.160, 0.170, 0.110), B.torso, 'T', 0.09, 0.05);
    add(A.cone(at(-0.120, 0.90, 0.012), at(0.120, 0.90, 0.012), 0.070 * s, 0.070 * s), B.torso, 'T', 0.08);
    for (const q of [-1, 1]){
      add(A.cone(at(q * 0.062, 0.34, 0.052), at(q * 0.115, 0.76, 0.040), 0.040 * s, 0.062 * s), B.torso, 'T', 0.07);          // lats
      add(A.cone(at(q * 0.028, 1.02, 0.018), at(q * 0.135, 0.93, 0.020), 0.034 * s, 0.040 * s), B.torso, 'T', 0.06);          // traps
      add(ell(at(q * 0.070, 0.72, -0.066), 0.080, 0.070, 0.048), B.torso, 'T', 0.06);                                          // chest
    }
    // neck + head
    const H = J.head, hc = H.c, hs = s * (J.headScale || 1), hu = H.up, hf = H.fwd, hr = H.right;
    const hat = (x, y, z) => hc.clone().addScaledVector(hr, x * hs).addScaledVector(hu, y * hs).addScaledVector(hf, z * hs);
    const he = (x, y, z, rx, ry, rz) => A.ellipsoid(new THREE.Matrix4().makeBasis(hr.clone().multiplyScalar(rx * hs), hu.clone().multiplyScalar(ry * hs), hf.clone().multiplyScalar(rz * hs)).setPosition(hat(x, y, z)));
    add(A.cone(mix(neck, hip, 0.05), hat(0, -0.050, -0.018), 0.056 * s, 0.050 * s), B.torso, 'T', 0.05, 0.035);
    add(he(0, 0.018, -0.006, 0.090, 0.104, 0.106), B.head, 'H', 0.05, 0.03);
    add(he(0, -0.052, 0.030, 0.064, 0.056, 0.064), B.head, 'H', 0.05, 0.03);
    add(he(0, -0.088, 0.066, 0.026, 0.020, 0.022), B.head, 'H', 0.03);
    for (const q of [-1, 1]){ add(he(q * 0.044, -0.034, 0.066, 0.032, 0.028, 0.026), B.head, 'H', 0.03); add(he(q * 0.092, -0.008, -0.004, 0.012, 0.030, 0.020), B.head, 'H', 0.010); }
    add(A.cone(hat(0, 0.002, 0.096), hat(0, -0.030, 0.114), 0.010 * hs, 0.017 * hs), B.head, 'H', 0.018);
    // limbs
    for (const L of J.arms){
      const g = 'A' + L.side, b = L.bones, e = L.el, dirU = e.clone().sub(L.sh).normalize(), dirF = L.wr.clone().sub(e).normalize();
      const bend = dirF.clone().sub(dirU).normalize();                          // inside of the elbow
      add(A.cone(L.sh, L.sh.clone().addScaledVector(dirU, 0.05 * s), 0.066 * s, 0.062 * s), b[0], g, 0.06, 0.045);
      add(A.cone(L.sh, e, 0.054 * s, 0.038 * s), b[0], g, 0.05);
      add(A.cone(mix(L.sh, e, 0.30).addScaledVector(bend, 0.014 * s), mix(L.sh, e, 0.72).addScaledVector(bend, 0.010 * s), 0.042 * s, 0.034 * s), b[0], g, 0.05);
      add(A.cone(mix(L.sh, e, 0.22).addScaledVector(bend, -0.016 * s), mix(L.sh, e, 0.62).addScaledVector(bend, -0.012 * s), 0.038 * s, 0.032 * s), b[0], g, 0.05);
      add(A.cone(e, L.wr, 0.038 * s, 0.026 * s), b[1], g, 0.05);
      add(A.cone(mix(e, L.wr, 0.10), mix(e, L.wr, 0.45), 0.043 * s, 0.036 * s), b[1], g, 0.05);
      const hd = L.hand, hx = L.handSide || right, hn = new V3().crossVectors(hd, hx).normalize();
      const he2 = (c, rl, rw, rn) => A.ellipsoid(new THREE.Matrix4().makeBasis(hd.clone().multiplyScalar(rl * s), hx.clone().multiplyScalar(rw * s), hn.clone().multiplyScalar(rn * s)).setPosition(c));
      add(he2(L.wr.clone().addScaledVector(hd, 0.045 * s), 0.052, 0.038, 0.022), b[2], g, 0.03);
      const curl = L.curl === undefined ? 1 : L.curl;
      for (let q = 0; q < 4; q++){
        const o = (q - 1.5) * 0.0185 * s, a = L.wr.clone().addScaledVector(hd, 0.078 * s).addScaledVector(hx, o), m = a.clone().addScaledVector(hd, 0.034 * s).addScaledVector(hn, curl * -0.010 * s), t = m.clone().addScaledVector(hd, 0.026 * s * (1 - curl * 0.9)).addScaledVector(hn, curl * -0.032 * s);
        add(A.cone(a, m, 0.0115 * s, 0.0105 * s), b[2], g, 0.010); add(A.cone(m, t, 0.0105 * s, 0.0090 * s), b[2], g, 0.010);
      }
      const ts = L.side < 0 ? 1 : -1, ta = L.wr.clone().addScaledVector(hd, 0.028 * s).addScaledVector(hx, ts * 0.028 * s);
      add(A.cone(ta, ta.clone().addScaledVector(hd, 0.036 * s).addScaledVector(hx, ts * 0.018 * s).addScaledVector(hn, curl * -0.016 * s), 0.014 * s, 0.011 * s), b[2], g, 0.014);
    }
    for (const L of J.legs){
      const g = 'L' + L.side, b = L.bones, dirT = L.kn.clone().sub(L.hip).normalize(), dirC = L.an.clone().sub(L.kn).normalize();
      let front = dirT.clone().sub(dirC); front.lengthSq() < 0.02 ? front.copy(J.kneeFwd) : front.normalize();
      add(A.cone(L.hip, L.kn, 0.086 * s, 0.050 * s), b[0], g, 0.07, 0.05);
      add(A.cone(mix(L.hip, L.kn, 0.25).addScaledVector(front, 0.026 * s), mix(L.hip, L.kn, 0.74).addScaledVector(front, 0.020 * s), 0.064 * s, 0.046 * s), b[0], g, 0.06);
      add(A.cone(mix(L.hip, L.kn, 0.20).addScaledVector(front, -0.022 * s), mix(L.hip, L.kn, 0.74).addScaledVector(front, -0.016 * s), 0.062 * s, 0.040 * s), b[0], g, 0.06);
      add(A.cone(mix(L.hip, L.kn, 0.97).addScaledVector(front, 0.006 * s), mix(L.kn, L.an, 0.05).addScaledVector(front, 0.006 * s), 0.047 * s, 0.044 * s), b[1], g, 0.05, 0.05);
      add(A.cone(L.kn, L.an, 0.045 * s, 0.028 * s), b[1], g, 0.05);
      for (const q of [-1, 1]) add(A.cone(mix(L.kn, L.an, 0.14).addScaledVector(front, -0.020 * s).addScaledVector(right, q * 0.014 * s), mix(L.kn, L.an, 0.50).addScaledVector(front, -0.014 * s).addScaledVector(right, q * 0.006 * s), 0.036 * s, 0.026 * s), b[1], g, 0.045);
      const td = L.toe, dn = L.down, heel = L.an.clone().addScaledVector(td, -0.028 * s).addScaledVector(dn, 0.040 * s), ball = L.an.clone().addScaledVector(td, 0.118 * s).addScaledVector(dn, 0.052 * s);
      add(A.cone(heel, ball, 0.036 * s, 0.036 * s, dn, 0.80), b[2], g, 0.04);
      add(A.cone(L.an, mix(heel, ball, 0.55), 0.033 * s, 0.034 * s), b[2], g, 0.04);
      add(A.cone(ball, ball.clone().addScaledVector(td, 0.048 * s).addScaledVector(dn, 0.004 * s), 0.036 * s, 0.027 * s, dn, 0.68), b[2], g, 0.035);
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
      h: (h || 0.0155) * s, k: 0.05 * s, sigma: 0.03 * s, bones, aoScale: 0.9 * s, adj: (a, b) => flow(a.grp, b.grp),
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
        if (g === 'L') af = -0.05; else if (g === 'A') lf = -0.05; else if (g === 'H'){ af = -0.05; lf = -0.05; }
        if (g === 'A') af = Math.max(af, 0.01); if (g === 'L') lf = Math.max(lf, 0.01);
        pat[i] = af; pat[i + 1] = lf; pat[i + 2] = g === 'A' || (g !== 'L' && af > lf) ? ta : tl;
      }
    });
    return chunk;
  }

  /* ---- gear ---- */
  const std = (color, rough, metal, kit) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal || 0 }); m.userData.soft = false; if (kit !== undefined) m.userData.kit = kit; return m; };
  const tag = (chunk, fn) => { for (let i = 0; i < chunk.nv; i++) fn(i, chunk); return chunk; };
  // Vented road helmet, sculpted: shell with carved air channels over a dark liner
  function helmet(H, hs, bone, bones){
    const m4 = (x, y, z, rx, ry, rz, tilt = 0) => {
      const up = H.up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(H.fwd, Math.sin(tilt)), fw = H.fwd.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(H.up, -Math.sin(tilt));
      return new THREE.Matrix4().makeBasis(H.right.clone().multiplyScalar(rx * hs), up.multiplyScalar(ry * hs), fw.multiplyScalar(rz * hs)).setPosition(H.c.clone().addScaledVector(H.right, x * hs).addScaledVector(H.up, y * hs).addScaledVector(H.fwd, z * hs));
    };
    const outer = A.ellipsoid(m4(0, 0.034, -0.012, 0.113, 0.112, 0.150)), tail = A.ellipsoid(m4(0, 0.040, -0.115, 0.074, 0.060, 0.062, 0.2));
    const liner = A.ellipsoid(m4(0, 0.032, -0.010, 0.101, 0.099, 0.132));
    const slots = [[0, 0.125, -0.005, 0.0105, 0.060, 0.085], [-0.040, 0.112, -0.005, 0.0095, 0.062, 0.082], [0.040, 0.112, -0.005, 0.0095, 0.062, 0.082], [-0.077, 0.082, 0.0, 0.0095, 0.055, 0.066], [0.077, 0.082, 0.0, 0.0095, 0.055, 0.066],
                   [0, 0.088, -0.150, 0.016, 0.030, 0.050], [-0.040, 0.078, -0.142, 0.013, 0.026, 0.050], [0.040, 0.078, -0.142, 0.013, 0.026, 0.050]].map(q => A.ellipsoid(m4(...q)));
    const pl = [H.up.x, H.up.y, H.up.z], pf = [H.fwd.x, H.fwd.y, H.fwd.z];
    for (const p of [outer, tail]) Object.assign(p, { bone, grp: 'h', k: 0.05 * hs, col: [1, 1, 1], pbr: [0.22, 0, 0.05, 0] });
    const chunk = A.sculpt([outer, tail], {
      h: 0.0072 * hs, k: 0.05 * hs, bones, adj: () => true, aoScale: 0.45 * hs,
      cut: (x, y, z, d) => {
        let sl = 1e9; for (const q of slots) sl = Math.min(sl, q.d(x, y, z));
        const px = x - H.c.x, py = y - H.c.y, pz = z - H.c.z, u = (px * pl[0] + py * pl[1] + pz * pl[2]) / hs, f = (px * pf[0] + py * pf[1] + pz * pf[2]) / hs;
        let r = Math.max(d, -sl + 0.002);
        r = Math.min(r, liner.d(x, y, z));
        return Math.max(r, (0.030 + f * 0.17 + f * f * 1.1 - u) * hs * 0.9);
      }
    });
    return tag(chunk, (i, c) => {
      const x = c.pos[i * 3], y = c.pos[i * 3 + 1], z = c.pos[i * 3 + 2], dark = Math.min(outer.d(x, y, z), tail.d(x, y, z)) < -0.0062 * hs;
      const ao = c.pat[i * 4 + 3]; c.pat.set([-10, dark ? -1 : K.helmet, 0, 1], i * 4);
      if (dark){ c.col.set([0.012, 0.014, 0.02], i * 3); c.pbr.set([0.8, 0, 0, 0], i * 4); } else c.pbr.set([0.24, 0, 0.05, 0], i * 4);
    });
  }
  function headGear(group, style){   // group: Object3D already placed at the head joint, y up, -z forward
    const add = (g, m, x, y, z, rx, ry, rz) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); if (rx || ry || rz) q.rotation.set(rx || 0, ry || 0, rz || 0); group.add(q); return q; };
    const hair = std('#241710', 0.54, 0, K.hair), dark = std('#12151c', 0.40, 0.08), lens = std('#1478db', 0.04, 0.86, K.lens);
    if (style !== 'swim'){
      const h = add(new THREE.SphereGeometry(0.099, 20, 14), hair, 0, 0.010, 0.022); h.scale.set(0.99, 0.98, 0.98);
      const visor = new THREE.SphereGeometry(0.114, 32, 10, Math.PI * 1.5 - 1.25, 2.5, 1.36, 0.40);
      const v = add(visor, lens, 0, 0.004, 0.002); v.scale.set(0.95, 1.0, 1.10);
      for (const q of [-1, 1]){ const t = add(new THREE.BoxGeometry(0.004, 0.012, 0.085), dark, q * 0.099, 0.008, -0.012); t.rotation.y = q * 0.04; const st = add(new THREE.CylinderGeometry(0.003, 0.003, 0.115, 6), dark, q * 0.072, -0.052, -0.022); st.rotation.set(0.35, 0, q * 0.42); }
    }
  }

  // Silicone cap + goggles (group: y = crown, -z = face)
  function swimGear(group){
    const cap = std('#ffffff', 0.22, 0.02, K.helmet), line = std('#ffffff', 0.22, 0.02, K.accent), dark = std('#12151c', 0.36, 0.06), lens = std('#1478db', 0.04, 0.88, K.lens);
    const add = (g, m, x, y, z) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); group.add(q); return q; };
    const c = add(new THREE.SphereGeometry(0.1125, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.54), cap, 0, 0.014, 0.010); c.rotation.x = 0.30; c.scale.set(0.93, 1.02, 1.05);
    const l = add(new THREE.TorusGeometry(0.1125, 0.0045, 6, 40, Math.PI), line, 0, 0.014, 0.010); l.rotation.set(0.30, Math.PI / 2, 0, 'YXZ'); l.scale.set(1.05, 1.02, 3.6);
    const st = add(new THREE.TorusGeometry(0.106, 0.0045, 6, 40), dark, 0, 0.004, 0.004); st.rotation.x = Math.PI / 2 - 0.12; st.scale.set(0.96, 1.08, 1);
    for (const q of [-1, 1]){ const e = add(new THREE.SphereGeometry(0.027, 16, 12), lens, q * 0.036, 0.002, -0.094); e.scale.set(1.2, 0.86, 0.72); e.rotation.y = -q * 0.30; const r = add(new THREE.TorusGeometry(0.027, 0.005, 6, 20), dark, q * 0.036, 0.002, -0.096); r.scale.set(1.2, 0.86, 1); r.rotation.y = -q * 0.30; }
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
    const hg = node(parts.headPivot); hg.position.set(0, 0.012, -0.135); hg.rotation.x = -Math.PI / 2 + 0.38; hg.scale.setScalar(1.02); swimGear(hg);
    root.updateMatrixWorld(true);
    const s = 1.22 * 1.10, hip = pt(body, 0, 0.0, 0.285), neck = pt(body, 0, 0.020, -0.395), up = neck.clone().sub(hip), len = up.length(); up.normalize();
    const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize(), H = frame(hg);
    A.fuse(root, parts, { pattern:'human_swim', rigid: () => true, extra: ({ boneIdx: bi, chunks }) => {
      const B = { pelvis: bi(body), torso: bi(body), head: bi(parts.headPivot) };
      const arms = [parts.armL, parts.armR].map(a => { const el = pt(a.upper, 0, 0.5, 0), sh = pt(a.upper, 0, -0.5, 0), wr = pt(a.forearm, 0, 0.5, 0), d = wr.clone().sub(el).normalize();
        return { side: a.side, sh, el, wr: wr.clone().addScaledVector(d, -0.03), hand: d, handSide: new V3().crossVectors(d, v3(0, 1, 0)).normalize(), curl: 0.15, bones: [bi(a.upper), bi(a.forearm), bi(a.hand)] }; });
      const legs = [parts.legL, parts.legR].map(l => ({ side: l.side, hip: pt(l.hip, 0, 0, 0), kn: pt(l.knee, 0, 0, 0), an: pt(l.ankle, 0, 0, 0), toe: v3(0, -0.30, 1).normalize(), down: v3(0, 1, 0.30).normalize(), bones: [bi(l.hip), bi(l.knee), bi(l.ankle)] }));
      const J = { hip, up, back, right, neck, len, head: H, headScale: 1.0, arms, legs, kneeFwd: v3(0, -1, 0) };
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
    const hg = new THREE.Group(); parts.headPivot.add(hg); hg.position.set(0, 0.075, 0); hg.scale.setScalar(HEAD); headGear(hg, 'boat');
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
    GFX.PATTERNS[name] = kitShader(Object.assign({ hip: J.hip, up: J.up, back: J.back, right: J.right, len: J.len, s }, o));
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
    const wheel = () => {
      const g = new THREE.Group();
      const lathe = (prof, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), 40), m); q.rotation.z = Math.PI / 2; g.add(q); return q; };
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.346, 0.0215, 9, 44), rubber); tire.rotation.y = Math.PI / 2; g.add(tire);
      lathe([[0.336, 0.0165], [0.330, 0.0185], [0.300, 0.0150], [0.283, 0.0060], [0.280, 0.0]].concat([[0.283, -0.0060], [0.300, -0.0150], [0.330, -0.0185], [0.336, -0.0165]]), carbon).material.side = THREE.DoubleSide;
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]){ const d = new THREE.Mesh(new THREE.RingGeometry(0.303, 0.325, 14, 1, i * 2.094, 0.95), accent); d.rotation.y = s * Math.PI / 2; d.position.x = s * 0.0182; g.add(d); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.086, 14), carbon); hub.rotation.z = Math.PI / 2; g.add(hub);
      for (let i = 0; i < 20; i++){ const a = i / 20 * Math.PI * 2, s = i % 2 ? 1 : -1; tubeBetween(g, [s * 0.030, Math.cos(a + 0.12) * 0.016, Math.sin(a + 0.12) * 0.016], [0, Math.cos(a) * 0.284, Math.sin(a) * 0.284], 0.0011, 0.0011, metal, 1, 4); }
      const rotor = new THREE.Mesh(new THREE.RingGeometry(0.052, 0.072, 28), metal); rotor.rotation.y = -Math.PI / 2; rotor.position.x = -0.044; g.add(rotor);
      return g;
    };
    const rearWheel = wheel(); rearWheel.position.set(0, 0.370, 0.54); bikeGroup.add(rearWheel);
    for (let i = 0; i < 5; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.052 - i * 0.007, 0.052 - i * 0.007, 0.003, 22), i === 1 ? gold : metal); c.rotation.z = Math.PI / 2; c.position.x = 0.030 + i * 0.0052; rearWheel.add(c); }
    const steerGroup = new THREE.Group(); steerGroup.position.set(0, 0.78, -0.40); bikeGroup.add(steerGroup);
    const frontWheel = wheel(); frontWheel.position.set(0, -0.410, -0.18); steerGroup.add(frontWheel);
    // fork, head tube, one-piece cockpit
    for (const s of [-1, 1]) pipe(steerGroup, [[s * 0.018, 0.0, -0.012], [s * 0.044, -0.06, -0.035], [s * 0.048, -0.24, -0.105], [s * 0.047, -0.412, -0.18]], 0.0125, frame);
    tubeBetween(steerGroup, [0, -0.035, 0.0], [0, 0.125, 0.040], 0.029, 0.024, frame);
    tubeBetween(steerGroup, [0, 0.128, 0.036], [0, 0.150, -0.098], 0.021, 0.017, carbon);
    for (const s of [-1, 1]){
      pipe(steerGroup, [[0, 0.150, -0.098], [s * 0.10, 0.152, -0.100], [s * 0.19, 0.150, -0.105], [s * 0.208, 0.150, -0.150], [s * 0.212, 0.120, -0.196], [s * 0.216, 0.060, -0.186], [s * 0.222, 0.018, -0.130], [s * 0.226, 0.014, -0.050]], 0.0140, tape, 34);
      const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), gum); hood.scale.set(0.0165, 0.024, 0.046); hood.position.set(s * 0.210, 0.170, -0.188); hood.rotation.x = -0.35; steerGroup.add(hood);
      pipe(steerGroup, [[s * 0.211, 0.158, -0.222], [s * 0.214, 0.110, -0.236], [s * 0.218, 0.050, -0.214]], 0.0052, metal, 10);
      const plug = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 10, 8), accent); plug.position.set(s * 0.226, 0.014, -0.046); steerGroup.add(plug);
    }
    const comp = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.012, 0.074), tape); comp.position.set(0, 0.170, -0.165); steerGroup.add(comp);
    const scrMat = new THREE.MeshBasicMaterial({ color:'#48e0ff' }), scr = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.002, 0.054), scrMat); scr.position.set(0, 0.177, -0.165); steerGroup.add(scr);
    // frame
    tubeBetween(bikeGroup, [0, 0.31, 0.06], [0, 0.82, 0.22], 0.024, 0.030, frame, 0.62);
    tubeBetween(bikeGroup, [0, 0.805, 0.212], [0, 0.880, -0.365], 0.021, 0.025, frame, 0.80);
    tubeBetween(bikeGroup, [0, 0.31, 0.06], [0, 0.785, -0.388], 0.033, 0.036, frame, 0.70);
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.076, 18), frame); bb.rotation.z = Math.PI / 2; bb.position.set(0, 0.31, 0.06); bikeGroup.add(bb);
    for (const s of [-1, 1]){
      pipe(bikeGroup, [[s * 0.022, 0.312, 0.078], [s * 0.034, 0.322, 0.20], [s * 0.050, 0.370, 0.54]], 0.0115, frame);
      pipe(bikeGroup, [[s * 0.012, 0.690, 0.182], [s * 0.034, 0.600, 0.290], [s * 0.050, 0.370, 0.54]], 0.0085, frame);
    }
    const band = tubeBetween(bikeGroup, [0, 0.520, -0.138], [0, 0.640, -0.251], 0.0352, 0.0356, accent, 0.71); band.userData.t = 1;
    tubeBetween(bikeGroup, [0, 0.80, 0.214], [0, 0.945, 0.262], 0.0135, 0.0135, carbon, 0.7);
    // saddle
    const sm = std('#14161c', 0.55);
    for (const [x, y, z, a, b, c] of [[0, 0.962, 0.312, 0.070, 0.017, 0.062], [0, 0.960, 0.235, 0.036, 0.015, 0.085], [0, 0.957, 0.150, 0.020, 0.013, 0.050]]){ const q = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), sm); q.scale.set(a, b, c); q.position.set(x, y, z); bikeGroup.add(q); }
    for (const s of [-1, 1]) pipe(bikeGroup, [[s * 0.020, 0.952, 0.165], [s * 0.022, 0.938, 0.235], [s * 0.022, 0.948, 0.325]], 0.0035, metal, 10);
    // bottles, drivetrain
    const bottle = std('#f2f5f8', 0.42);
    const b1 = tubeBetween(bikeGroup, [0, 0.440, -0.020], [0, 0.585, -0.160], 0.033, 0.033, bottle), cap = tubeBetween(bikeGroup, [0, 0.585, -0.160], [0, 0.612, -0.186], 0.017, 0.028, accent);
    const chainRing = new THREE.Group(); 
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.0075, 6, 40), carbon); ring.rotation.y = Math.PI / 2; ring.scale.z = 0.45; ring.position.set(0.052, 0.31, 0.06); bikeGroup.add(ring);
    tubeBetween(bikeGroup, [0.052, 0.404, 0.06], [0.044, 0.408, 0.54], 0.0035, 0.0035, metal, 1, 5); tubeBetween(bikeGroup, [0.052, 0.216, 0.06], [0.050, 0.262, 0.556], 0.0035, 0.0035, metal, 1, 5);
    tubeBetween(bikeGroup, [0.056, 0.335, 0.552], [0.056, 0.248, 0.566], 0.011, 0.008, carbon, 1, 8);
    const crankPivot = new THREE.Group(); crankPivot.position.set(0, 0.31, 0.06); bikeGroup.add(crankPivot);
    for (const s of [-1, 1]) tubeBetween(crankPivot, [s * 0.066, 0, 0], [s * 0.088, -s * 0.175, 0], 0.0135, 0.0100, carbon, 1, 10);
    for (let i = 0; i < 4; i++){ const a = i / 4 * Math.PI * 2 + 0.4; tubeBetween(crankPivot, [0.054, 0, 0], [0.052, Math.cos(a) * 0.092, Math.sin(a) * 0.092], 0.010, 0.0065, carbon, 1, 6); }
    const pedal = () => { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.012, 0.070), carbon); g.add(q); bikeGroup.add(g); return g; };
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
    const hg = node(headPivot, 0, 0.060, -0.010); hg.scale.setScalar(HEAD); headGear(hg, 'bike');
    pose(parts); root.updateMatrixWorld(true);

    const T = torsoPivot, hip = pt(T, 0, -0.03, 0.02), neck = pt(T, 0, 0.525, 0.0), up = neck.clone().sub(hip), len = up.length(); up.normalize();
    const right = v3(1, 0, 0), back = new V3().crossVectors(right, up).normalize();
    const H = frame(headPivot); H.c = pt(headPivot, 0, 0.060, -0.01);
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

  window.FUNRIDE_HUMAN = { K, kitColors, sculptBody, headGear, helmet, frame, pt, registerPattern, createCyclist, dressSwimmer, dressPilot, std, tubeBetween, pipe };
})();
