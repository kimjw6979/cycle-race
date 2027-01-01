/* =========================================================================
   FUN-RIDE 3D (펀라) — GPU Particles (particles.js v21)
   Ambient : thousands of world-anchored flakes, leaves, petals, bubbles,
             pollen and fireflies wrapped around the camera in ONE draw call
   Emitters: ballistic spray, dust, sparks and confetti simulated in the
             vertex shader (CPU only writes the birth data)
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;
  const U = GFX.U, BOX = 64;
  // shape: 0 soft dot, 1 leaf, 2 petal, 3 bubble, 4 snow, 5 sparkle, 6 sprinkle
  const KIND = {
    snow:     { n:3000, shape:4, size:[0.030, 0.075], vel:[0.5, -1.35, 0.2], sway:0.7, cols:['#ffffff', '#eef6ff'], alpha:0.95 },
    leaves:   { n:620,  shape:1, size:[0.10, 0.20], vel:[0.7, -0.75, 0.3], sway:1.3, cols:['#f2701c', '#e63a22', '#ffb52c', '#c9411c'], alpha:1 },
    petals:   { n:900,  shape:2, size:[0.055, 0.10], vel:[0.6, -0.55, 0.2], sway:1.1, cols:['#ffc4dc', '#ffe2ee', '#ff9cc4'], alpha:1 },
    pollen:   { n:760,  shape:0, size:[0.022, 0.060], vel:[0.16, 0.05, 0.05], sway:0.8, cols:['#fff4c4', '#ffffff'], alpha:0.75, glow:1.5 },
    dust:     { n:620,  shape:0, size:[0.03, 0.10], vel:[1.3, 0.05, 0.1], sway:0.5, cols:['#ffe2a8', '#f4c67c'], alpha:0.42, glow:0.8 },
    firefly:  { n:240,  shape:0, size:[0.05, 0.085], vel:[0.1, 0.05, 0.1], sway:1.6, cols:['#d8ff7a', '#fff08a'], alpha:1, glow:5.5, blink:1, low:1 },
    bubbles:  { n:900,  shape:3, size:[0.04, 0.17], vel:[0.0, 0.85, 0.0], sway:0.35, cols:['#c8f6ff', '#ffffff'], alpha:0.75, glow:0.9 },
    stars:    { n:700,  shape:5, size:[0.03, 0.10], vel:[0.0, 0.05, 0.0], sway:0.2, cols:['#8fe0ff', '#cdb8ff', '#ffffff'], alpha:0.95, glow:4.0, blink:1 },
    sprinkle: { n:620,  shape:6, size:[0.05, 0.095], vel:[0.1, -0.42, 0.05], sway:0.6, cols:['#ff8fc0', '#ffe066', '#7fd8ff', '#fff6e8', '#b6f09c'], alpha:1 },
    motes:    { n:620,  shape:0, size:[0.018, 0.05], vel:[0.06, -0.03, 0.03], sway:0.6, cols:['#fff2cc'], alpha:0.8, glow:1.6 },
    salt:     { n:480,  shape:0, size:[0.02, 0.055], vel:[1.0, 0.1, 0.2], sway:0.5, cols:['#ffffff', '#dff6ff'], alpha:0.5, glow:0.9 },
    ember:    { n:360,  shape:0, size:[0.03, 0.075], vel:[0.3, 0.7, 0.0], sway:1.1, cols:['#ff9a3c', '#ffd36a'], alpha:1, glow:4.5, blink:1 }
  };
  function pick(env, phase, weather, grade){
    if (weather === 'snow' || env === 'snow') return 'snow';
    if (weather === 'autumn' || env === 'japan_autumn') return 'leaves';
    if (env === 'undersea') return 'bubbles'; if (env === 'space_station') return 'stars';
    if (env === 'giant_room') return 'motes'; if (env === 'dessert_bakery') return 'sprinkle';
    if (env === 'desert_oasis') return phase === 'day' ? 'dust' : 'ember'; if (env === 'savanna') return phase === 'night' ? 'firefly' : 'dust';
    if (env === 'horse_derby') return phase === 'night' ? 'firefly' : 'pollen';
    if (env === 'dino_flume') return grade >= 4.2 ? 'ember' : (phase === 'night' ? 'firefly' : 'pollen');
    if (phase === 'night' && ['secret_garden', 'calm_trail', 'countryside', 'hanriver', 'mountain', 'swiss_alps', 'coast'].includes(env)) return 'firefly';
    if (env === 'namsan' || env === 'city') return 'petals';
    if (env === 'coast' || env === 'ocean_swim') return 'salt';
    if (['secret_garden', 'countryside', 'mountain', 'swiss_alps', 'taebaek', 'hanriver', 'calm_trail', 'sky_island', 'venice_canal', 'f1_circuit', 'rainbow_pop'].includes(env)) return 'pollen';
    return null;
  }
  const SPRITE = `
    vec4 sprite( float shape, vec2 p, float ang, float fl ){   // p in -1..1 → (shade, spec, _, alpha)
      float c = cos( ang ), s = sin( ang ); vec2 q = vec2( c * p.x - s * p.y, s * p.x + c * p.y );
      if ( shape < 0.5 ){ float r = length( p ); return vec4( 1.0, 0.0, 0.0, smoothstep( 1.0, 0.0, r ) * smoothstep( 1.0, 0.25, r ) ); }
      if ( shape < 1.5 ){ q.y /= mix( 0.35, 1.0, abs( fl ) ); float w = 0.55 * ( 1.0 - q.x * q.x ) * ( 1.0 + 0.25 * sin( q.x * 13.0 ) ); float a = smoothstep( 0.05, -0.03, abs( q.y ) - w ) * step( abs( q.x ), 1.0 ); return vec4( 0.78 + 0.3 * fl - 0.35 * smoothstep( 0.07, 0.0, abs( q.y ) ), 0.0, 0.0, a ); }
      if ( shape < 2.5 ){ q.x /= mix( 0.35, 1.0, abs( fl ) ); float r = length( q * vec2( 1.45, 1.0 ) ) + 0.30 * smoothstep( 0.35, 0.0, abs( q.x ) ) * step( 0.0, q.y ) * q.y; return vec4( 0.88 + 0.22 * fl, 0.0, 0.0, smoothstep( 0.92, 0.80, r ) ); }
      if ( shape < 3.5 ){ float r = length( p ); float rim = smoothstep( 0.62, 0.90, r ) * smoothstep( 1.0, 0.92, r ); float hl = smoothstep( 0.24, 0.06, length( p - vec2( -0.34, 0.38 ) ) ); return vec4( 1.0, hl, 0.0, max( rim * 0.75 + 0.07 * step( r, 0.95 ), hl ) ); }
      if ( shape < 4.5 ){ float r = length( p ); return vec4( 1.0, 0.0, 0.0, smoothstep( 1.0, 0.35, r ) ); }
      if ( shape < 5.5 ){ vec2 a = abs( p ); float r = length( p ); float st = max( smoothstep( 0.10, 0.0, a.x ) * smoothstep( 1.0, 0.0, a.y ), smoothstep( 0.10, 0.0, a.y ) * smoothstep( 1.0, 0.0, a.x ) ); return vec4( 1.0, 0.0, 0.0, max( st, smoothstep( 0.34, 0.0, r ) ) ); }
      vec2 d = vec2( max( abs( q.x ) - 0.55, 0.0 ), q.y ); return vec4( 0.92 + 0.25 * smoothstep( 0.3, -0.3, q.y ), 0.0, 0.0, smoothstep( 0.36, 0.28, length( d ) ) );
    }`;
  const FOG = `uniform vec3 fogColor; uniform float fogDensity; vec3 fogIt( vec3 c, float d ){ return mix( c, fogColor, 1.0 - exp( - fogDensity * fogDensity * d * d ) ); }`;
  const shared = { fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.001 }, uSunCol: U.uSunCol, uUnlit: U.uUnlit, uAmb: { value: 1 }, uPx: { value: 700 } };

  let amb = null, ambU = null, scrollZ = 0;
  function buildAmbient(scene){
    const N = 3000, seed = new Float32Array(N * 3), rnd = new Float32Array(N * 4), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++){ seed.set([Math.random(), Math.random(), Math.random()], i * 3); rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    ambU = Object.assign({ uTime: { value: 0 }, uVel: { value: new THREE.Vector3() }, uSway: { value: 1 }, uSize: { value: new THREE.Vector2(0.05, 0.1) }, uShape: { value: 0 }, uGlow: { value: 1 }, uAlpha: { value: 1 }, uBlink: { value: 0 }, uC: { value: new THREE.Vector3() }, uZ: { value: 0 }, uLow: { value: 0 }, uFade: { value: 1 } }, shared);
    amb = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: ambU, transparent: true, depthWrite: false, vertexShader: `
      attribute vec4 aRnd; attribute vec3 aCol; uniform float uTime, uSway, uShape, uBlink, uZ, uPx, uLow, uFade, uAlpha; uniform vec3 uVel, uC; uniform vec2 uSize;
      varying vec3 vC; varying float vAng, vA, vD, vFl;
      void main(){
        vec3 b = vec3( ${BOX}.0, uLow > 0.5 ? 9.0 : 26.0, ${BOX}.0 ), v = uVel * ( 0.65 + 0.7 * aRnd.x );
        vec3 p = position * b + v * uTime + vec3( 0.0, 0.0, uZ ); float ph = aRnd.y * 6.283;
        p += vec3( sin( uTime * ( 0.7 + aRnd.z ) + ph ), sin( uTime * 1.3 + ph * 1.7 ) * 0.35, cos( uTime * ( 0.6 + aRnd.w ) + ph ) ) * uSway * 0.55;
        vec3 c = uC + vec3( 0.0, uLow > 0.5 ? 1.6 : 6.5, -${(BOX * 0.36).toFixed(1)} );
        p = mod( p - c + b * 0.5, b ) - b * 0.5 + c;
        vec4 mv = viewMatrix * vec4( p, 1.0 ); vD = - mv.z; gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp( mix( uSize.x, uSize.y, aRnd.x ) * uPx / max( vD, 0.1 ), 1.0, 90.0 );
        vAng = uTime * ( 0.6 + aRnd.z * 2.6 ) * ( aRnd.w > 0.5 ? 1.0 : -1.0 ) + ph; vFl = sin( uTime * ( 2.0 + aRnd.z * 3.0 ) + ph ); vC = aCol;
        vec3 e = abs( p - c ) / ( b * 0.5 );
        vA = uAlpha * uFade * smoothstep( 0.7, 2.2, vD ) * ( 1.0 - smoothstep( 0.78, 1.0, max( e.x, max( e.y, e.z ) ) ) );
        if ( uBlink > 0.5 ) vA *= 0.25 + 0.75 * pow( 0.5 + 0.5 * sin( uTime * ( 1.4 + aRnd.w * 2.0 ) + ph ), 2.0 );
      }`, fragmentShader: `
      varying vec3 vC; varying float vAng, vA, vD, vFl; uniform float uShape, uGlow, uUnlit, uAmb; uniform vec3 uSunCol; ${FOG} ${SPRITE}
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y; vec4 s = sprite( uShape, p, vAng, vFl ); float a = s.a * vA; if ( a < 0.012 ) discard;
        vec3 c = vC * s.x * ( uGlow > 0.0 ? vec3( uGlow * uUnlit * 0.62 ) : ( uSunCol * 0.9 + 0.75 ) * uUnlit * uAmb ) + s.y * 3.0;
        gl_FragColor = vec4( fogIt( c, vD ), a );
      }` }));
    amb.frustumCulled = false; amb.layers.set(1); amb.renderOrder = 20; scene.add(amb);
  }
  let kind = '', fade = 0;
  function setKind(k){
    kind = k; const o = KIND[k]; if (!o) return;
    const g = amb.geometry; g.setDrawRange(0, o.n);
    const C = o.cols.map(c => new THREE.Color(c)), a = g.attributes.aCol; for (let i = 0; i < a.count; i++){ const c = C[i % C.length]; a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true;
    ambU.uVel.value.fromArray(o.vel); ambU.uSway.value = o.sway; ambU.uSize.value.fromArray(o.size); ambU.uShape.value = o.shape; ambU.uGlow.value = o.glow || 0; ambU.uAlpha.value = o.alpha; ambU.uBlink.value = o.blink || 0; ambU.uLow.value = o.low || 0;
  }

  /* ---- ballistic emitter ring buffer ---- */
  const M = 4096; let em = null, emU = null, head = 0, dirty = false, clock = 0, scrollAcc = 0;
  let aP, aV, aI, aK;
  function buildEmitter(scene){
    const g = new THREE.BufferGeometry(), mk = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(M * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    aP = mk('position', 3); aV = mk('aVel', 4); aI = mk('aInfo', 4); aK = mk('aCol', 4);
    for (let i = 0; i < M; i++) aI.setXYZW(i, -100, 1, 0, 0);
    emU = Object.assign({ uNow: { value: 0 }, uScr: { value: 0 } }, shared);
    em = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: emU, transparent: true, depthWrite: false, vertexShader: `
      attribute vec4 aVel, aInfo, aCol; uniform float uNow, uScr, uPx; varying vec4 vC; varying float vS, vD, vAng, vFl, vGl;
      // aVel.w gravity, aInfo = birth, life, size, shape(+10*grow), aCol.a = birth scroll
      void main(){
        float age = uNow - aInfo.x, k = age / aInfo.y; vS = mod( aInfo.w, 10.0 ); float grow = floor( aInfo.w / 10.0 ); vGl = floor( grow / 10.0 ); grow = mod( grow, 10.0 );
        if ( k < 0.0 || k > 1.0 ){ gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); gl_PointSize = 0.0; return; }
        float dr = 1.0 / ( 1.0 + age * ( grow > 0.5 ? 1.6 : 0.25 ) );
        vec3 p = position + aVel.xyz * age * dr + vec3( 0.0, -0.5 * aVel.w * age * age, 0.0 ); p.z += uScr - aCol.a;
        vec4 mv = viewMatrix * vec4( p, 1.0 ); vD = - mv.z; gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp( aInfo.z * ( 1.0 + grow * k ) * uPx / max( vD, 0.1 ), 1.0, 220.0 );
        float a = grow > 0.5 ? smoothstep( 0.0, 0.12, k ) * pow( 1.0 - k, 1.6 ) * 0.30 : smoothstep( 1.0, 0.65, k ) * 0.92;
        vC = vec4( aCol.rgb, a * smoothstep( 0.7, 2.1, vD ) ); vAng = age * ( aVel.x * 3.0 + 5.0 ); vFl = sin( age * 11.0 + aVel.y * 5.0 );
      }`, fragmentShader: `
      varying vec4 vC; varying float vS, vD, vAng, vFl, vGl; uniform float uUnlit, uAmb; uniform vec3 uSunCol; ${FOG} ${SPRITE}
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y; vec4 s = sprite( vS, p, vAng, vFl ); float a = s.a * vC.a; if ( a < 0.012 ) discard;
        vec3 l = vGl > 0.5 ? vec3( 3.2 * uUnlit ) : ( uSunCol * ( 0.65 + 0.35 * p.y ) + 0.62 ) * uUnlit * uAmb;
        gl_FragColor = vec4( fogIt( vC.rgb * s.x * l, vD ), a );
      }` }));
    em.frustumCulled = false; em.layers.set(1); em.renderOrder = 21; scene.add(em);
  }
  const _c = new THREE.Color(), cols = {};
  const colour = c => cols[c] || (cols[c] = new THREE.Color(c));
  /* emit(x,y,z, vx,vy,vz, {g,life,size,shape,grow,glow,color}) in world space */
  function emit(x, y, z, vx, vy, vz, o){
    if (!aP) return;
    const i = head; head = (head + 1) % M; const c = colour(o.color || '#ffffff');
    aP.setXYZ(i, x, y, z); aV.setXYZW(i, vx, vy, vz, o.g === undefined ? 9 : o.g); aI.setXYZW(i, clock, o.life || 0.8, o.size || 0.07, (o.shape || 0) + 10 * (o.grow || 0) + 100 * (o.glow ? 1 : 0)); aK.setXYZW(i, c.r, c.g, c.b, scrollAcc);
    dirty = true;
  }
  const R = Math.random, rs = a => (R() - 0.5) * 2 * a;
  const DROP = { g: 9.4, life: 0.75, size: 0.036, shape: 4, color: '#f4fdff' }, MIST = { g: 1.2, life: 0.65, size: 0.15, shape: 0, grow: 3, color: '#eefaff' };
  const FX = {
    // local offsets are rotated by the rider's heading
    at(o, lx, lz){ const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y); return [o.position.x + c * lx + s * lz, o.position.z - s * lx + c * lz]; },
    spray(o, lx, y, lz, n, up, spread, k = 1){ const [x, z] = FX.at(o, lx, lz); for (let i = 0; i < n; i++){ emit(x + rs(0.10), o.position.y + y, z + rs(0.12), rs(spread), up * (0.55 + R() * 0.75), rs(spread) + 0.6, R() < 0.14 ? Object.assign({}, MIST, { size: MIST.size * k }) : Object.assign({}, DROP, { size: DROP.size * (0.5 + R()) * k })); } },
    dust(o, lx, lz, n, color, k = 1){ const [x, z] = FX.at(o, lx, lz); for (let i = 0; i < n; i++) emit(x + rs(0.12), o.position.y + 0.06, z + rs(0.12), rs(0.7), 0.45 + R() * 0.8, 0.9 + R() * 1.2, { g: 0.5, life: 0.8 + R() * 0.7, size: (0.16 + R() * 0.16) * k, shape: 0, grow: 4, color }); },
    kick(o, lx, lz, n, shape, colors, size){ const [x, z] = FX.at(o, lx, lz); for (let i = 0; i < n; i++) emit(x + rs(0.12), o.position.y + 0.05, z, rs(1.4), 1.2 + R() * 2.0, 1.0 + R() * 2.0, { g: shape === 4 ? 7 : 3.4, life: 0.7 + R() * 0.7, size: size * (0.7 + R() * 0.7), shape, color: colors[(R() * colors.length) | 0] }); },
    sparks(o, lx, y, lz, n, colors){ const [x, z] = FX.at(o, lx, lz); for (let i = 0; i < n; i++) emit(x + rs(0.15), o.position.y + y + rs(0.2), z + rs(0.1), rs(1.3), 0.6 + R() * 2.0, 0.6 + R() * 1.8, { g: 1.5, life: 0.5 + R() * 0.5, size: 0.05 + R() * 0.07, shape: 5, glow: 1, color: colors[(R() * colors.length) | 0] }); },
    burst(o, n, power, k){ for (let i = 0; i < n; i++){ const a = R() * 6.283, r = 0.5 + R() * 0.8; emit(o.position.x + Math.cos(a) * r * 0.5, o.position.y + 0.1, o.position.z + Math.sin(a) * r * 0.5, Math.cos(a) * power * (0.3 + R() * 0.7), power * (0.7 + R() * 1.0), Math.sin(a) * power * (0.3 + R() * 0.7), i % 4 === 0 ? { g: 2, life: 1.1, size: 0.5 * k, shape: 0, grow: 4, color: '#f2fcff' } : { g: 9.4, life: 1.1 + R() * 0.5, size: (0.03 + R() * 0.06) * k, shape: 4, color: '#f4fdff' }); } },
    confetti(x, y, z, n){ const C = ['#ff4d6d', '#ffd23f', '#3ec6ff', '#7ae582', '#c77dff', '#ffffff']; for (let i = 0; i < n; i++) emit(x + rs(5), y + R() * 3, z + rs(2), rs(2.2), 1.5 + R() * 3.5, rs(1.5), { g: 2.1, life: 3 + R() * 2, size: 0.10 + R() * 0.08, shape: 6, color: C[(R() * 6) | 0] }); }
  };

  /* Tyre / foot effects chosen by the ground the riders are on */
  const GROUND = { savanna: ['dust', '#e2b878'], horse_derby: ['dust', '#b8945e'], desert_oasis: ['dust', '#ecca90'], snow: ['snow'], japan_autumn: ['leaf'], taebaek: null };
  let ringPrev = 0, donePrev = false;
  function riders(ctx, dt, weather){
    const S = ctx.state, list = ctx.riders; if (!S || !list || dt <= 0 || S.paused) return;
    const g = weather === 'snow' ? ['snow'] : (weather === 'autumn' ? ['leaf'] : GROUND[ctx.env]);
    S.riders.forEach((r, i) => {
      const m = list[i]; if (!m || !m.root || !m.root.visible || !(r.v > 1.2)) return;
      const o = m.root, near = Math.abs(o.position.z - ctx.camera.position.z); if (near > 46) return;
      const q = near < 14 ? 1 : 0.4, n = rate => { const f = rate * dt * q; return (f | 0) + (R() < f - (f | 0) ? 1 : 0); };
      const fever = r.me && S.arcade && S.arcade.feverT > 0;
      if (m.isSwimmer || m.isDuckBoat){ /* water handled by their own animation hooks */ }
      else if (g){
        const back = (m.isAnimal || m.isHorse) ? 0.45 : 0.72, sp = Math.min(1.6, r.v / 9), w = (m.isAnimal || m.isHorse) ? 0.28 : 0.05;
        if ((m.isAnimal && m.locomotion === 'fly') || (m.isHorse && r.jumpT > 0 && r.jumpT < 1)) {/* airborne */}
        else if (g[0] === 'dust') FX.dust(o, rs(w), back, n((m.isAnimal ? 26 : 13) * sp), g[1], m.isAnimal ? 1.25 : 0.9);
        else if (g[0] === 'snow') FX.kick(o, rs(w), back, n(24 * sp), 4, ['#ffffff', '#eaf4ff'], 0.03);
        else FX.kick(o, rs(w + 0.1), back, n(5 * sp), 1, ['#f2701c', '#e63a22', '#ffb52c'], 0.13);
      }
      if (fever) FX.sparks(o, rs(0.25), m.isDuckBoat ? 0.5 : 0.45, m.isSwimmer ? 1.3 : 0.75, n(46), ['#ff5fb0', '#ffd23f', '#6be4ff']);
      else if (r.me && r.rpm >= 95) FX.sparks(o, rs(0.2), 0.35, 0.7, n(14), ['#6be4ff', '#bff4ff']);
    });
    const done = S.state === 'done'; if (done && !donePrev) for (let k = 0; k < 3; k++) FX.confetti(0, 3.2, -7 - k * 5, 130); donePrev = done;
  }

  GFX.pre.push((renderer, scene, camera, ctx, dt) => {
    if (!amb){ buildAmbient(scene); buildEmitter(scene); }
    camera.layers.enable(1);
    const v = ctx.player ? (ctx.travel || 0) : 0; clock += dt; scrollAcc += v; scrollZ = (scrollZ + v) % BOX;
    if (scrollAcc > 5000){ for (let i = 0; i < M; i++) aK.setW(i, aK.getW(i) - scrollAcc); scrollAcc = 0; dirty = true; }
    if (clock > 3000){ for (let i = 0; i < M; i++) aI.setX(i, aI.getX(i) - clock); clock = 0; dirty = true; }
    const want = ctx.highQuality || ctx.env === 'snow' ? pick(ctx.env, ctx.phase, ctx.weather, ctx.grade || 0) : null;
    if (want !== kind){ fade = Math.max(0, fade - dt * 2); if (fade === 0) setKind(want); } else fade = Math.min(1, fade + dt * 1.2);
    amb.visible = !!KIND[kind];
    ambU.uFade.value = fade; ambU.uTime.value = U.uTime.value % 1024; ambU.uC.value.setFromMatrixPosition(camera.matrixWorld); ambU.uZ.value = scrollZ;
    renderer.getDrawingBufferSize(sz); shared.uPx.value = sz.y * camera.projectionMatrix.elements[5] * 0.5 * 2.0;
    shared.fogColor.value.copy(scene.fog.color); shared.fogDensity.value = scene.fog.density; shared.uAmb.value = ctx.phase === 'night' ? 0.42 : 0.62;
    riders(Object.assign({ camera }, ctx), dt, ctx.weather);
    emU.uNow.value = clock; emU.uScr.value = scrollAcc;
    if (dirty){ aP.needsUpdate = aV.needsUpdate = aI.needsUpdate = aK.needsUpdate = true; dirty = false; }
  });
  const sz = new THREE.Vector2();
  window.FUNRIDE_PARTICLES = { emit, FX, KIND };
})();
