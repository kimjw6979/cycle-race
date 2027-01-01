/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic GPU Particles (particles.js v25-NGR)
   Ambient : world-anchored mist, rain-like spray, sunlit pollen, leaves, snow
   Emitters: volumetric FBM dust/mist plumes, sunlit glistening water droplets,
             flying dirt clods (horse_derby), backlit splash bursts (flume/swim)
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;
  const U = GFX.U, BOX = 64;
  // shape: 0 volumetric soft puff (noise-textured), 1 veined leaf, 2 petal, 3 glossy bubble, 4 specular droplet/snow, 5 sparkle, 6 sprinkle/clod
  const KIND = {
    snow:     { n:3000, shape:4, size:[0.026, 0.068], vel:[0.55, -1.35, 0.2], sway:0.75, cols:['#ffffff', '#e8f3ff'], alpha:0.92 },
    leaves:   { n:640,  shape:1, size:[0.095, 0.19], vel:[0.72, -0.78, 0.3], sway:1.35, cols:['#cc5818', '#b8321c', '#d99824', '#8c3b18'], alpha:1 },
    petals:   { n:880,  shape:2, size:[0.048, 0.092], vel:[0.62, -0.55, 0.2], sway:1.15, cols:['#f8c6da', '#fce4ee', '#f2a4c4'], alpha:0.96 },
    pollen:   { n:720,  shape:0, size:[0.022, 0.056], vel:[0.16, 0.05, 0.05], sway:0.8, cols:['#fff3cc', '#f6f2e2'], alpha:0.65, glow:1.25 },
    mist:     { n:520,  shape:0, size:[0.38,  0.95],  vel:[0.28, 0.14, 0.12], sway:0.55, cols:['#e8f6f8', '#d4eef2'], alpha:0.22, glow:0.0, low:1 },
    dust:     { n:660,  shape:0, size:[0.04,  0.14],  vel:[1.35, 0.06, 0.12], sway:0.55, cols:['#e6c896', '#cfa66c'], alpha:0.38, glow:0.5 },
    firefly:  { n:240,  shape:0, size:[0.045, 0.080], vel:[0.1, 0.05, 0.1], sway:1.6, cols:['#d8ff7a', '#ffea80'], alpha:1, glow:5.2, blink:1, low:1 },
    bubbles:  { n:920,  shape:3, size:[0.036, 0.155], vel:[0.0, 0.88, 0.0], sway:0.38, cols:['#c4f2ff', '#ffffff'], alpha:0.78, glow:0.6 },
    stars:    { n:700,  shape:5, size:[0.028, 0.092], vel:[0.0, 0.05, 0.0], sway:0.2, cols:['#8fe0ff', '#cdb8ff', '#ffffff'], alpha:0.95, glow:3.8, blink:1 },
    sprinkle: { n:620,  shape:6, size:[0.048, 0.090], vel:[0.1, -0.42, 0.05], sway:0.6, cols:['#f28ab8', '#f5d460', '#78cce8', '#f8efe0', '#a6df8c'], alpha:1 },
    motes:    { n:620,  shape:0, size:[0.018, 0.048], vel:[0.06, -0.03, 0.03], sway:0.6, cols:['#fff0c8'], alpha:0.72, glow:1.4 },
    salt:     { n:540,  shape:4, size:[0.018, 0.046], vel:[1.05, 0.12, 0.22], sway:0.52, cols:['#ffffff', '#daf4ff'], alpha:0.54, glow:0.6 },
    ember:    { n:360,  shape:0, size:[0.028, 0.070], vel:[0.3, 0.72, 0.0], sway:1.1, cols:['#ff8e30', '#ffca58'], alpha:1, glow:4.6, blink:1 }
  };
  function pick(env, phase, weather, grade){
    if (weather === 'snow' || env === 'snow') return 'snow';
    if (weather === 'autumn' || env === 'japan_autumn') return 'leaves';
    if (env === 'undersea') return 'bubbles'; if (env === 'space_station') return 'stars';
    if (env === 'giant_room') return 'motes'; if (env === 'dessert_bakery') return 'sprinkle';
    if (env === 'desert_oasis') return phase === 'day' ? 'dust' : 'ember';
    if (env === 'savanna') return phase === 'night' ? 'firefly' : 'dust';
    if (env === 'horse_derby') return phase === 'night' ? 'firefly' : 'dust';
    if (env === 'dino_flume') return grade >= 4.2 ? 'ember' : (phase === 'night' ? 'firefly' : 'mist');
    if (phase === 'night' && ['secret_garden', 'calm_trail', 'countryside', 'hanriver', 'mountain', 'swiss_alps', 'coast'].includes(env)) return 'firefly';
    if (env === 'namsan' || env === 'city') return 'petals';
    if (env === 'coast' || env === 'ocean_swim') return 'salt';
    if (['secret_garden', 'countryside', 'mountain', 'swiss_alps', 'taebaek', 'hanriver', 'calm_trail', 'sky_island', 'venice_canal', 'f1_circuit', 'rainbow_pop'].includes(env)) return 'pollen';
    return null;
  }

  const SPRITE = `
    uniform sampler2D uNoise;
    vec4 sprite( float shape, vec2 p, float ang, float fl ){
      float c = cos( ang ), s = sin( ang );
      vec2 q = vec2( c * p.x - s * p.y, s * p.x + c * p.y );
      if ( shape < 0.5 ){
        float r = length( p );
        float n1 = texture2D( uNoise, q * 0.36 + vec2( 0.5 + fl * 0.08, 0.5 ) ).b;
        float n2 = texture2D( uNoise, q * 0.72 - vec2( 0.25, 0.35 ) ).r;
        float puff = mix( 0.55, 1.15, n1 * 0.65 + n2 * 0.35 );
        float a = smoothstep( 1.0, 0.14, r / max( puff, 0.45 ) ) * smoothstep( 1.0, 0.32, r );
        float topLit = 0.76 + 0.34 * p.y + ( n1 - 0.5 ) * 0.26;
        return vec4( clamp( topLit, 0.45, 1.25 ), 0.0, 0.0, a );
      }
      if ( shape < 1.5 ){
        q.y /= mix( 0.35, 1.0, abs( fl ) );
        float w = 0.54 * ( 1.0 - q.x * q.x ) * ( 1.0 + 0.22 * sin( q.x * 13.0 ) );
        float a = smoothstep( 0.05, -0.03, abs( q.y ) - w ) * step( abs( q.x ), 1.0 );
        float vein = smoothstep( 0.06, 0.0, abs( q.y ) ) * 0.26 + smoothstep( 0.04, 0.0, abs( sin( q.x * 14.0 - abs( q.y ) * 16.0 ) ) ) * 0.08;
        return vec4( 0.78 + 0.28 * fl - vein, 0.08 * max( fl, 0.0 ), 0.0, a );
      }
      if ( shape < 2.5 ){
        q.x /= mix( 0.35, 1.0, abs( fl ) );
        float r = length( q * vec2( 1.45, 1.0 ) ) + 0.30 * smoothstep( 0.35, 0.0, abs( q.x ) ) * step( 0.0, q.y ) * q.y;
        return vec4( 0.88 + 0.20 * fl, 0.0, 0.0, smoothstep( 0.92, 0.80, r ) );
      }
      if ( shape < 3.5 ){
        float r = length( p );
        float rim = smoothstep( 0.58, 0.88, r ) * smoothstep( 1.0, 0.91, r );
        float hl = smoothstep( 0.25, 0.05, length( p - vec2( -0.34, 0.38 ) ) );
        float hl2 = smoothstep( 0.16, 0.04, length( p - vec2( 0.28, -0.32 ) ) ) * 0.45;
        return vec4( 1.0, hl + hl2, 0.0, max( rim * 0.78 + 0.08 * step( r, 0.95 ), hl ) );
      }
      if ( shape < 4.5 ){
        float r = length( p );
        float body = smoothstep( 1.0, 0.28, r );
        float hl = smoothstep( 0.36, 0.06, length( p - vec2( -0.24, 0.28 ) ) );
        return vec4( 0.92 + 0.14 * p.y, hl * 0.85, 0.0, body );
      }
      if ( shape < 5.5 ){
        vec2 a = abs( p ); float r = length( p );
        float st = max( smoothstep( 0.10, 0.0, a.x ) * smoothstep( 1.0, 0.0, a.y ), smoothstep( 0.10, 0.0, a.y ) * smoothstep( 1.0, 0.0, a.x ) );
        return vec4( 1.0, 0.0, 0.0, max( st, smoothstep( 0.34, 0.0, r ) ) );
      }
      vec2 d = vec2( max( abs( q.x ) - 0.48, 0.0 ), q.y );
      float clodN = texture2D( uNoise, q * 0.65 + 0.3 ).r * 0.12;
      return vec4( 0.84 + 0.28 * smoothstep( 0.35, -0.35, q.y ), 0.0, 0.0, smoothstep( 0.40, 0.24, length( d ) - clodN ) );
    }`;

  const FOG = `uniform vec3 fogColor; uniform float fogDensity; vec3 fogIt( vec3 c, float d ){ return mix( c, fogColor, 1.0 - exp( - fogDensity * fogDensity * d * d ) ); }`;
  const shared = { fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.001 }, uSunCol: U.uSunCol, uSunDirV: U.uSunDirV, uUnlit: U.uUnlit, uNoise: U.uNoise, uAmb: { value: 1 }, uPx: { value: 700 } };

  let amb = null, ambU = null, scrollZ = 0;
  function buildAmbient(scene){
    const N = 3000, seed = new Float32Array(N * 3), rnd = new Float32Array(N * 4), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++){ seed.set([Math.random(), Math.random(), Math.random()], i * 3); rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    ambU = Object.assign({ uTime: { value: 0 }, uVel: { value: new THREE.Vector3() }, uSway: { value: 1 }, uSize: { value: new THREE.Vector2(0.05, 0.1) }, uShape: { value: 0 }, uGlow: { value: 1 }, uAlpha: { value: 1 }, uBlink: { value: 0 }, uC: { value: new THREE.Vector3() }, uZ: { value: 0 }, uLow: { value: 0 }, uFade: { value: 1 } }, shared);
    amb = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: ambU, transparent: true, depthWrite: false, vertexShader: `
      attribute vec4 aRnd; attribute vec3 aCol; uniform float uTime, uSway, uShape, uBlink, uZ, uPx, uLow, uFade, uAlpha; uniform vec3 uVel, uC, uSunDirV; uniform vec2 uSize;
      varying vec3 vC; varying float vAng, vA, vD, vFl, vSunScat;
      void main(){
        vec3 b = vec3( ${BOX}.0, uLow > 0.5 ? 10.0 : 26.0, ${BOX}.0 ), v = uVel * ( 0.65 + 0.7 * aRnd.x );
        vec3 p = position * b + v * uTime + vec3( 0.0, 0.0, uZ ); float ph = aRnd.y * 6.283;
        p += vec3( sin( uTime * ( 0.7 + aRnd.z ) + ph ), sin( uTime * 1.3 + ph * 1.7 ) * 0.35, cos( uTime * ( 0.6 + aRnd.w ) + ph ) ) * uSway * 0.55;
        vec3 c = uC + vec3( 0.0, uLow > 0.5 ? 1.8 : 6.5, -${(BOX * 0.36).toFixed(1)} );
        p = mod( p - c + b * 0.5, b ) - b * 0.5 + c;
        vec4 mv = viewMatrix * vec4( p, 1.0 ); vD = - mv.z; gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp( mix( uSize.x, uSize.y, aRnd.x ) * uPx / max( vD, 0.1 ), 1.0, 140.0 );
        vAng = uTime * ( 0.5 + aRnd.z * 2.2 ) * ( aRnd.w > 0.5 ? 1.0 : -1.0 ) + ph; vFl = sin( uTime * ( 1.8 + aRnd.z * 2.8 ) + ph ); vC = aCol;
        float mu = max( dot( normalize( mv.xyz ), uSunDirV ), 0.0 );
        vSunScat = pow( mu, 4.0 ) * 0.75 + pow( mu, 16.0 ) * 0.55;
        vec3 e = abs( p - c ) / ( b * 0.5 );
        vA = uAlpha * uFade * smoothstep( 1.0, 3.2, vD ) * ( 1.0 - smoothstep( 0.76, 1.0, max( e.x, max( e.y, e.z ) ) ) );
        if ( uBlink > 0.5 ) vA *= 0.25 + 0.75 * pow( 0.5 + 0.5 * sin( uTime * ( 1.4 + aRnd.w * 2.0 ) + ph ), 2.0 );
      }`, fragmentShader: `
      varying vec3 vC; varying float vAng, vA, vD, vFl, vSunScat; uniform float uShape, uGlow, uUnlit, uAmb; uniform vec3 uSunCol; ${FOG} ${SPRITE}
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y; vec4 s = sprite( uShape, p, vAng, vFl ); float a = s.a * vA; if ( a < 0.010 ) discard;
        vec3 lit = uGlow > 0.0 ? vec3( uGlow * uUnlit * 0.62 ) : ( uSunCol * ( 0.85 + vSunScat * 1.15 ) + 0.68 ) * uUnlit * uAmb;
        vec3 c = vC * s.x * lit + uSunCol * s.y * ( 1.8 + vSunScat * 2.4 ) * uUnlit;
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

  const M = 6144; let em = null, emU = null, head = 0, dirty = false, clock = 0, scrollAcc = 0;
  let aP, aV, aI, aK;
  function buildEmitter(scene){
    const g = new THREE.BufferGeometry(), mk = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(M * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    aP = mk('position', 3); aV = mk('aVel', 4); aI = mk('aInfo', 4); aK = mk('aCol', 4);
    for (let i = 0; i < M; i++) aI.setXYZW(i, -100, 1, 0, 0);
    emU = Object.assign({ uNow: { value: 0 }, uScr: { value: 0 } }, shared);
    em = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: emU, transparent: true, depthWrite: false, vertexShader: `
      attribute vec4 aVel, aInfo, aCol; uniform float uNow, uScr, uPx; uniform vec3 uSunDirV;
      varying vec4 vC; varying float vS, vD, vAng, vFl, vGl, vSunScat;
      void main(){
        float age = uNow - aInfo.x, k = age / aInfo.y; vS = mod( aInfo.w, 10.0 ); float grow = floor( aInfo.w / 10.0 ); vGl = floor( grow / 10.0 ); grow = mod( grow, 10.0 );
        if ( k < 0.0 || k > 1.0 ){ gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); gl_PointSize = 0.0; return; }
        float dr = 1.0 / ( 1.0 + age * ( grow > 0.5 ? 1.85 : 0.28 ) );
        vec3 p = position + aVel.xyz * age * dr + vec3( 0.0, -0.5 * aVel.w * age * age, 0.0 ); p.z += uScr - aCol.a;
        vec4 mv = viewMatrix * vec4( p, 1.0 ); vD = - mv.z; gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp( aInfo.z * ( 1.0 + grow * k ) * uPx / max( vD, 0.1 ), 1.0, 240.0 );
        float a = grow > 0.5 ? smoothstep( 0.0, 0.14, k ) * pow( 1.0 - k, 1.65 ) * 0.34 : smoothstep( 1.0, 0.62, k ) * 0.94;
        float mu = max( dot( normalize( mv.xyz ), uSunDirV ), 0.0 );
        vSunScat = pow( mu, 3.5 ) * 0.85 + pow( mu, 14.0 ) * 0.65;
        vC = vec4( aCol.rgb, a * smoothstep( 0.85, 2.4, vD ) );
        vAng = age * ( aVel.x * 2.6 + 3.8 ) + aCol.r * 6.283;
        vFl = sin( age * 9.5 + aVel.y * 4.5 );
      }`, fragmentShader: `
      varying vec4 vC; varying float vS, vD, vAng, vFl, vGl, vSunScat; uniform float uUnlit, uAmb; uniform vec3 uSunCol; ${FOG} ${SPRITE}
      void main(){
        vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y; vec4 s = sprite( vS, p, vAng, vFl ); float a = s.a * vC.a; if ( a < 0.010 ) discard;
        vec3 l = vGl > 0.5 ? vec3( 3.0 * uUnlit ) : ( uSunCol * ( 0.68 + 0.32 * p.y + vSunScat * 0.95 ) + 0.58 ) * uUnlit * uAmb;
        vec3 spec = uSunCol * s.y * ( 1.6 + vSunScat * 2.2 ) * uUnlit;
        gl_FragColor = vec4( fogIt( vC.rgb * s.x * l + spec, vD ), a );
      }` }));
    em.frustumCulled = false; em.layers.set(1); em.renderOrder = 21; scene.add(em);
  }

  const cols = {};
  const colour = c => cols[c] || (cols[c] = new THREE.Color(c));
  function emit(x, y, z, vx, vy, vz, o){
    if (!aP) return;
    const i = head; head = (head + 1) % M; const c = colour(o.color || '#ffffff');
    aP.setXYZ(i, x, y, z); aV.setXYZW(i, vx, vy, vz, o.g === undefined ? 9 : o.g); aI.setXYZW(i, clock, o.life || 0.8, o.size || 0.07, (o.shape || 0) + 10 * (o.grow || 0) + 100 * (o.glow ? 1 : 0)); aK.setXYZW(i, c.r, c.g, c.b, scrollAcc);
    dirty = true;
  }
  const R = Math.random, rs = a => (R() - 0.5) * 2 * a;
  const DROP = { g: 9.6, life: 0.78, size: 0.036, shape: 4, color: '#f2fcff' };
  const MIST = { g: 1.0, life: 0.78, size: 0.18, shape: 0, grow: 3.6, color: '#ebf8fc' };
  const CLOD_COLS = ['#5b432c', '#6e5236', '#4a3622', '#7d5f3e'];

  const FX = {
    at(o, lx, lz){ const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y); return [o.position.x + c * lx + s * lz, o.position.z - s * lx + c * lz]; },
    spray(o, lx, y, lz, n, up, spread, k = 1){
      const [x, z] = FX.at(o, lx, lz);
      for (let i = 0; i < n; i++){
        const isMist = R() < 0.22;
        emit(
          x + rs(0.12), o.position.y + y, z + rs(0.14),
          rs(spread) * (isMist ? 0.7 : 1.15),
          up * (isMist ? (0.42 + R() * 0.48) : (0.62 + R() * 0.82)),
          rs(spread) + 0.65,
          isMist
            ? Object.assign({}, MIST, { size: MIST.size * (0.8 + R() * 0.5) * k, life: 0.68 + R() * 0.4 })
            : Object.assign({}, DROP, { size: DROP.size * (0.45 + R() * 0.95) * k, life: 0.55 + R() * 0.45 })
        );
      }
    },
    dust(o, lx, lz, n, color, k = 1){
      const [x, z] = FX.at(o, lx, lz);
      for (let i = 0; i < n; i++){
        if (R() < 0.26){
          emit(x + rs(0.16), o.position.y + 0.05, z + rs(0.14), rs(1.05), 1.05 + R() * 1.95, 0.9 + R() * 1.65, {
            g: 9.8, life: 0.48 + R() * 0.42, size: (0.032 + R() * 0.038) * k, shape: 6, color: CLOD_COLS[(R() * CLOD_COLS.length) | 0]
          });
        } else {
          emit(x + rs(0.15), o.position.y + 0.08, z + rs(0.15), rs(0.85), 0.42 + R() * 0.75, 0.85 + R() * 1.25, {
            g: 0.35, life: 0.92 + R() * 0.75, size: (0.20 + R() * 0.18) * k, shape: 0, grow: 4.2, color
          });
        }
      }
    },
    kick(o, lx, lz, n, shape, colors, size){
      const [x, z] = FX.at(o, lx, lz);
      for (let i = 0; i < n; i++) emit(x + rs(0.12), o.position.y + 0.05, z, rs(1.4), 1.2 + R() * 2.0, 1.0 + R() * 2.0, { g: shape === 4 ? 7.5 : 3.4, life: 0.7 + R() * 0.7, size: size * (0.7 + R() * 0.7), shape, color: colors[(R() * colors.length) | 0] });
    },
    sparks(o, lx, y, lz, n, colors){
      const [x, z] = FX.at(o, lx, lz);
      for (let i = 0; i < n; i++) emit(x + rs(0.15), o.position.y + y + rs(0.2), z + rs(0.1), rs(1.3), 0.6 + R() * 2.0, 0.6 + R() * 1.8, { g: 1.5, life: 0.5 + R() * 0.5, size: 0.045 + R() * 0.065, shape: 5, glow: 1, color: colors[(R() * colors.length) | 0] });
    },
    burst(o, n, power, k){
      for (let i = 0; i < n; i++){
        const a = R() * 6.283, r = 0.45 + R() * 0.85;
        const isMist = i % 3 === 0;
        emit(
          o.position.x + Math.cos(a) * r * 0.52, o.position.y + 0.12, o.position.z + Math.sin(a) * r * 0.52,
          Math.cos(a) * power * (0.32 + R() * 0.75),
          power * (isMist ? (0.55 + R() * 0.65) : (0.78 + R() * 1.15)),
          Math.sin(a) * power * (0.32 + R() * 0.75),
          isMist
            ? { g: 1.4, life: 1.25 + R() * 0.4, size: (0.48 + R() * 0.25) * k, shape: 0, grow: 4.2, color: '#eefaff' }
            : { g: 9.8, life: 1.05 + R() * 0.55, size: (0.028 + R() * 0.058) * k, shape: 4, color: '#f6feff' }
        );
      }
    },
    confetti(x, y, z, n){
      const C = ['#ff4d6d', '#ffd23f', '#3ec6ff', '#7ae582', '#c77dff', '#ffffff'];
      for (let i = 0; i < n; i++) emit(x + rs(5), y + R() * 3, z + rs(2), rs(2.2), 1.5 + R() * 3.5, rs(1.5), { g: 2.1, life: 3 + R() * 2, size: 0.095 + R() * 0.075, shape: 6, color: C[(R() * 6) | 0] });
    }
  };

  const GROUND = { savanna: ['dust', '#cfa56b'], horse_derby: ['dust', '#a68252'], desert_oasis: ['dust', '#d9b882'], snow: ['snow'], japan_autumn: ['leaf'], taebaek: null };
  let donePrev = false;
  function riders(ctx, dt, weather){
    const S = ctx.state, list = ctx.riders; if (!S || !list || dt <= 0 || S.paused) return;
    const g = weather === 'snow' ? ['snow'] : (weather === 'autumn' ? ['leaf'] : GROUND[ctx.env]);
    S.riders.forEach((r, i) => {
      const m = list[i]; if (!m || !m.root || !m.root.visible || !(r.v > 1.2)) return;
      const o = m.root, near = Math.abs(o.position.z - ctx.camera.position.z); if (near > 48) return;
      const q = near < 16 ? 1 : 0.42, n = rate => { const f = rate * dt * q; return (f | 0) + (R() < f - (f | 0) ? 1 : 0); };
      const fever = r.me && S.arcade && S.arcade.feverT > 0;
      if (m.isSwimmer || m.isDuckBoat){ /* water hooks handled by swim.js & dino_flume.js */ }
      else if (g){
        const back = (m.isAnimal || m.isHorse) ? 0.45 : 0.72, sp = Math.min(1.7, r.v / 9), w = (m.isAnimal || m.isHorse) ? 0.30 : 0.05;
        if ((m.isAnimal && m.locomotion === 'fly') || (m.isHorse && r.jumpT > 0 && r.jumpT < 1)) {/* airborne */}
        else if (g[0] === 'dust') FX.dust(o, rs(w), back, n((m.isAnimal || m.isHorse ? 30 : 14) * sp), g[1], (m.isAnimal || m.isHorse) ? 1.32 : 0.92);
        else if (g[0] === 'snow') FX.kick(o, rs(w), back, n(24 * sp), 4, ['#ffffff', '#eaf4ff'], 0.03);
        else FX.kick(o, rs(w + 0.1), back, n(5 * sp), 1, ['#cc5818', '#b8321c', '#d99824'], 0.13);
      }
      if (fever) FX.sparks(o, rs(0.25), m.isDuckBoat ? 0.5 : 0.45, m.isSwimmer ? 1.3 : 0.75, n(44), ['#ff5fb0', '#ffd23f', '#6be4ff']);
      else if (r.me && r.rpm >= 95) FX.sparks(o, rs(0.2), 0.35, 0.7, n(12), ['#6be4ff', '#bff4ff']);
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
    shared.fogColor.value.copy(scene.fog.color); shared.fogDensity.value = scene.fog.density; shared.uAmb.value = ctx.phase === 'night' ? 0.44 : 0.66;
    riders(Object.assign({ camera }, ctx), dt, ctx.weather);
    emU.uNow.value = clock; emU.uScr.value = scrollAcc;
    if (dirty){ aP.needsUpdate = aV.needsUpdate = aI.needsUpdate = aK.needsUpdate = true; dirty = false; }
  });
  const sz = new THREE.Vector2();
  window.FUNRIDE_PARTICLES = { emit, FX, KIND };
})();
