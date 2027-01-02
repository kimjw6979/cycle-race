/* =========================================================================
   FUN-RIDE 3D (펀라) — Event Game: Mine Race 25km (mine_race.js v28)
   - FUNRIDE_STRIP : continuous ribbons that follow the course spine (tunnel
     walls, rails, lava, pipes), shared with clock_tower.js
   - 6 pedal mine carts (seated pilot + pedals come from dino_flume.js)
   - 0.70km open canyon -> timber gallery -> crystal cave -> lava gorge on a
     trestle bridge -> coal sprint beside runaway carts -> daylight
   - Lantern light is computed in the wall / track shaders, so a hundred
     lanterns cost no real lights
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;
  const U = GFX.U, V3 = THREE.Vector3;
  const LOOP = 4800;                       // shader distance wraps here (multiple of every pattern period)
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* =====================================================================
     1. Spine strips
     ===================================================================== */
  const ROWS = 122, ROW_STEP = 4;
  class Strip {
    // groups: [[firstCol, lastCol], ...] columns inside a group are joined by quads
    // opts.uv = [metres per texture width, metres per texture length]: a lit, shadow-receiving surface with a normal canvas texture
    constructor(cols, groups, material, opts){
      this.cols = cols; this.P = new Float32Array(ROWS * cols * 3); this.I = new Float32Array(ROWS * cols * 4); this.S = new Float32Array(ROWS * cols * 4);
      const idx = [];
      for (let i = 0; i < ROWS - 1; i++) for (const [a, b] of groups) for (let c = a; c < b; c++){ const p = i * cols + c, q = p + cols; idx.push(p, p + 1, q, p + 1, q + 1, q); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aI', new THREE.BufferAttribute(this.I, 4).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aS', new THREE.BufferAttribute(this.S, 4).setUsage(THREE.DynamicDrawUsage));
      if (opts && opts.uv){ this.uv = opts.uv; this.T = new Float32Array(ROWS * cols * 2); g.setAttribute('uv', new THREE.BufferAttribute(this.T, 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ROWS * cols * 3), 3).setUsage(THREE.DynamicDrawUsage)); }
      g.setIndex(idx);
      this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.userData.noShadow = true;
      this.out = new Float32Array(cols * 2); this.rowInfo = new Float32Array(3);
    }
    /* prof(d, out, info): out = lat/height pairs, info = [halfWidth, lanternLat, zone] */
    update(sample, meD, d0, d1, prof, cap){
      if (meD + 460 < d0 || meD - 26 > d1){ this.mesh.visible = false; return; }
      this.mesh.visible = true;
      const base = Math.floor((meD - 22) / ROW_STEP) * ROW_STEP, wrap = Math.floor(meD / LOOP) * LOOP, { cols, P, I, S, out, rowInfo } = this;
      for (let i = 0; i < ROWS; i++){
        const d = Math.max(d0, Math.min(d1, base + i * ROW_STEP)), sp = sample(d), cs = Math.cos(sp.yaw), sn = Math.sin(sp.yaw);
        prof(d, out, rowInfo);
        if (cap && i === ROWS - 1 && d < d1) for (let c = 0; c < cols; c++){ out[c * 2] = 0; out[c * 2 + 1] = 3; }
        let arc = 0;
        for (let c = 0; c < cols; c++){
          const lat = out[c * 2], h = out[c * 2 + 1], k = i * cols + c, k3 = k * 3, k4 = k * 4;
          if (c) arc += Math.hypot(lat - out[c * 2 - 2], h - out[c * 2 - 1]);
          P[k3] = sp.x + cs * lat; P[k3 + 1] = sp.y + h; P[k3 + 2] = sp.z - sn * lat;
          I[k4] = lat; I[k4 + 1] = h; I[k4 + 2] = d - wrap; I[k4 + 3] = rowInfo[0];
          if (this.uv){ this.T[k * 2] = (this.uv[2] ? arc : lat) / this.uv[0] + 0.5; this.T[k * 2 + 1] = (d - wrap) / this.uv[1]; }
          S[k4] = arc; S[k4 + 1] = rowInfo[1]; S[k4 + 2] = rowInfo[2]; S[k4 + 3] = d;
        }
      }
      const a = this.mesh.geometry.attributes; a.position.needsUpdate = a.aI.needsUpdate = a.aS.needsUpdate = true;
      if (this.uv){ a.uv.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); }
    }
    hide(){ this.mesh.visible = false; }
  }

  const COMMON = {
    uTime: U.uTime, uUnlit: U.uUnlit, uNoise: U.uNoise,
    uFog: { value: new THREE.Color('#1a1210') }, uFogD: { value: 0.010 }, uPulse: { value: 0 }
  };
  const VERT = `
    attribute vec4 aI, aS; varying vec4 vI, vS; varying vec3 vW; varying float vDist;
    void main(){ vI = aI; vS = aS; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; vec4 mv = viewMatrix * w; vDist = - mv.z; gl_Position = projectionMatrix * mv; }`;
  const HEAD = `
    varying vec4 vI, vS; varying vec3 vW; varying float vDist;
    uniform sampler2D uNoise; uniform float uTime, uUnlit, uFogD, uPulse; uniform vec3 uFog;
    vec4 nz( vec2 p ){ return texture2D( uNoise, p ); }
    float h1( float n ){ return fract( sin( n * 127.1 + 311.7 ) * 43758.5453 ); }
    float cel( float x ){ float k = clamp( x, 0.0, 1.6 ) * 4.0, f = fract( k ); return ( floor( k ) + smoothstep( 0.40, 0.60, f ) ) / 4.0; }
    float bandAA( float x, float a, float b ){ float w = fwidth( x ) + 1e-4; return smoothstep( a - w, a + w, x ) * ( 1.0 - smoothstep( b - w, b + w, x ) ); }
    // light from lamps that hang every 16 m, alternating left and right, in course space
    float lamps( float reach, float lampH ){
      float k0 = floor( vI.z / 16.0 ), s = 0.0;
      for ( int i = -1; i <= 1; i++ ){
        float k = k0 + float( i ), side = mod( k, 2.0 ) < 0.5 ? -1.0 : 1.0;
        vec3 q = vec3( vI.x - side * vS.y, vI.y - lampH, vI.z - ( k * 16.0 + 8.0 ) );
        float flick = 0.92 + 0.08 * sin( uTime * ( 7.0 + h1( k ) * 5.0 ) + k * 3.1 );
        s += flick / ( 1.0 + dot( q, q ) * reach );
      }
      return s;
    }
    vec3 facet(){ return normalize( cross( dFdx( vW ), dFdy( vW ) ) ); }
    vec4 finish( vec3 c, float glow ){
      float f = 1.0 - exp( - uFogD * uFogD * vDist * vDist );
      return vec4( mix( c, uFog, f * ( 1.0 - 0.55 * glow ) ) * uUnlit, 1.0 );
    }`;
  function stripMaterial(body, uniforms){
    return new THREE.ShaderMaterial({ uniforms: Object.assign({}, COMMON, uniforms || {}), side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: HEAD + body, extensions: { derivatives: true } });
  }
  window.FUNRIDE_STRIP = { Strip, stripMaterial, COMMON, LOOP, lerp, sstep, hash };

  /* =====================================================================
     2. Mine layout
     ===================================================================== */
  const PORTAL = 700, EXIT = 24600;
  // distance, half width, height, floor level beside the track, rock roughness, zone id (0 timber, 1 crystal, 2 lava, 3 coal)
  const KEYS = [
    [700,   6.6,  6.3, -0.20, 0.22, 0], [6160,  6.6,  6.3, -0.20, 0.22, 0],
    [6340, 13.0, 14.0, -0.85, 1.25, 1], [12380, 13.5, 14.5, -0.85, 1.25, 1],
    [12600, 27.0, 35.0, -7.4, 3.0, 2], [18620, 27.0, 34.0, -7.4, 3.0, 2],
    [18840, 10.2, 8.6, -0.22, 0.40, 3], [24600, 10.2, 8.6, -0.22, 0.40, 3]
  ];
  const _k = new Float32Array(5);
  function keyAt(d){
    let i = 0; while (i < KEYS.length - 2 && d > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = sstep((d - A[0]) / (B[0] - A[0]));
    for (let q = 0; q < 5; q++) _k[q] = lerp(A[q + 1], B[q + 1], t);
    return _k;
  }
  const zoneOf = d => d < PORTAL ? 'out' : d < 6250 ? 'wood' : d < 12500 ? 'crystal' : d < 18730 ? 'lava' : d < EXIT ? 'coal' : 'exit';
  // roof height over the cart, looking a little ahead and behind
  const ceil = d => d < PORTAL - 24 || d > EXIT + 14 ? 99 : Math.min(keyAt(d - 12)[1], keyAt(d)[1], keyAt(d + 22)[1]);
  const lampLat = d => { const k = keyAt(d); return k[4] > 0.25 && k[4] < 2.75 ? lerp(k[0] - 0.55, 5.35, Math.min(1, Math.min(k[4], 3 - k[4]) * 2.2)) : k[0] - 0.55; };
  const lampH = 2.75;

  const TC = 27;      // 4 floor + 19 arch + 4 floor
  function tunnelProfile(d, o, info){
    const k = keyAt(d), mouth = d <= PORTAL + 0.01 || d >= EXIT - 0.01, w = k[0] + (mouth ? 9 : 0), h = k[1] + (mouth ? 11 : 0), f = k[2], rough = k[3], row = Math.round(d / 4), deep = f < -2;
    const pt = (c, x, y) => { o[c * 2] = x; o[c * 2 + 1] = y; };
    const side = (s, a, b, c2, e) => {
      pt(a, s * 5.02, deep ? f : -0.10); pt(b, s * (deep ? 9 : 5.5), f); pt(c2, s * lerp(5.5, w, 0.55), f + (hash(row * 3.1 + s) - 0.4) * rough * 0.5); pt(e, s * w * 0.97, f + 0.1);
    };
    side(-1, 0, 1, 2, 3); side(1, 26, 25, 24, 23);
    for (let i = 0; i < 19; i++){
      const a = (i + 0.5) / 19 * Math.PI, cx = -Math.cos(a), sy = Math.sin(a), e = 0.62;
      const n = (hash(row * 7.3 + i * 13.7) - 0.28) * rough * (i < 2 || i > 16 ? 0.5 : 1);
      const x = Math.sign(cx) * Math.pow(Math.abs(cx), e) * (w - n), y = f + Math.pow(sy, e) * (h - f - n);
      pt(4 + i, x, y);
    }
    info[0] = w; info[1] = lampLat(d); info[2] = k[4];
  }

  // open canyon: two walls that lean away and end in flat mesas
  function canyonProfile(side){
    const C = [[5.0, -0.1, 0], [9, -0.3, 0.4], [13.5, 0.6, 1.2], [15.5, 7.5, 2.2], [18.5, 9.5, 2.0], [20, 19, 3.0], [25, 22, 3.0], [27, 33, 3.5], [44, 36, 3], [90, 38, 2]];
    return (d, o, info) => {
      const row = Math.round(d / 4), open = d < 5000 ? 1 : 1.25;
      C.forEach(([x, y, r], i) => { const n = hash(row * 5.1 + i * 9.7 + side * 3) - 0.5, slow = Math.sin(d * 0.021 + i * 0.8 + side) * r; o[i * 2] = side * (x * (i > 1 ? open : 1) + n * r + slow * 0.7); o[i * 2 + 1] = y + n * r * 0.7 + slow * 0.5; });
      info[0] = 16; info[1] = 0; info[2] = 0;
    };
  }

  /* ---- wall shader ---- */
  const wallMat = stripMaterial(`
    void main(){
      float z = vS.z, d = vI.z, s = vS.x;
      float wood = 1.0 - smoothstep( 0.1, 0.9, z ), cry = smoothstep( 0.1, 0.9, z ) * ( 1.0 - smoothstep( 1.1, 1.9, z ) ), lav = smoothstep( 1.1, 1.9, z ) * ( 1.0 - smoothstep( 2.1, 2.9, z ) ), coal = smoothstep( 2.1, 2.9, z );
      vec2 uv = vec2( d, s );
      float n1 = nz( uv * 0.0325 ).r, n2 = nz( uv * 0.115 + 0.3 ).b, n3 = nz( uv * 0.41 ).r;
      vec3 N = facet(); float fac = 0.5 + 0.5 * dot( N, normalize( vec3( 0.35, 0.55, 0.75 ) ) );
      vec3 rockA = vec3( 0.215, 0.140, 0.098 ) * wood + vec3( 0.105, 0.085, 0.175 ) * cry + vec3( 0.130, 0.074, 0.066 ) * lav + vec3( 0.118, 0.112, 0.125 ) * coal;
      float crack = smoothstep( 0.035, 0.0, abs( n2 - 0.5 ) ) * 0.55;
      vec3 c = rockA * ( 0.66 + 0.42 * smoothstep( 0.35, 0.60, n1 ) + 0.30 * step( 0.55, n3 ) * 0.5 ) * ( 0.62 + 0.72 * fac ) * ( 1.0 - crack );
      // lagging boards behind the timber sets
      float onWall = smoothstep( 0.3, 0.9, vI.y );
      float brd = fract( s / 0.52 ), bid = floor( s / 0.52 ), run = floor( ( d + h1( bid ) * 8.0 ) / 8.0 );
      float has = step( 0.34, h1( bid * 3.7 + run * 1.9 ) ) * onWall * ( wood + coal * 0.55 );
      float gap = bandAA( brd, 0.06, 0.94 );
      vec3 plank = vec3( 0.340, 0.205, 0.108 ) * ( 0.70 + 0.45 * h1( bid * 1.3 + run ) ) * ( 0.88 + 0.22 * nz( vec2( d * 0.09, s * 1.7 ) ).r );
      c = mix( c, mix( vec3( 0.035, 0.022, 0.016 ), plank, gap ), has );
      // gold seams
      vec2 gq = uv / 2.6, gi = floor( gq ); float gr = h1( gi.x * 17.3 + gi.y * 5.1 );
      vec2 gp = fract( gq ) - vec2( 0.3 + 0.4 * h1( gi.x + 3.0 * gi.y ), 0.5 );
      float gold = step( 0.86, gr ) * ( 1.0 - has ) * step( length( gp * vec2( 1.0, 1.5 + gr ) ) + ( n3 - 0.5 ) * 0.34, 0.17 ) * onWall * ( 1.0 - lav );
      c = mix( c, vec3( 0.98, 0.66, 0.14 ) * ( 0.55 + 0.9 * step( 0.52, n3 ) ), gold );
      // light
      float L = cel( lamps( mix( 0.150, 0.085, coal ), 2.75 ) * 1.10 );
      vec3 warm = vec3( 1.00, 0.53, 0.17 ) * L * ( wood * 4.6 + coal * 4.0 + cry * 0.80 + lav * 0.55 );
      float cell = floor( d / 26.0 ), cx = ( h1( cell ) - 0.5 ) * 2.0, cz = ( cell + 0.5 ) * 26.0;
      float pool = 0.0; vec3 cc = vec3( 0.0 );
      for ( int i = -1; i <= 1; i++ ){
        float k = cell + float( i ), sd = mod( k, 2.0 ) < 0.5 ? -1.0 : 1.0; vec3 q = vec3( vI.x - sd * 9.0, vI.y - 1.6, d - ( k + 0.5 ) * 26.0 );
        float g = 1.0 / ( 1.0 + dot( q, q ) * 0.046 ); float w3 = mod( k, 3.0 );
        cc += g * ( w3 < 0.5 ? vec3( 0.52, 0.20, 1.00 ) : ( w3 < 1.5 ? vec3( 0.05, 0.95, 0.72 ) : vec3( 0.95, 0.24, 0.80 ) ) ); pool += g;
      }
      vec3 crystalL = cc / max( pool, 0.001 ) * cel( pool * 1.15 ) * cry * 4.2;
      float up = exp( - max( vI.y + 6.0, 0.0 ) * 0.105 );
      vec3 lavaL = vec3( 1.00, 0.24, 0.05 ) * cel( up * ( 0.94 + 0.10 * sin( uTime * 1.7 + d * 0.05 ) ) + 0.10 ) * lav * 5.4;
      vec3 amb = vec3( 0.200, 0.150, 0.165 ) * wood + vec3( 0.34, 0.27, 0.62 ) * cry + vec3( 0.42, 0.17, 0.16 ) * lav + vec3( 0.215, 0.200, 0.265 ) * coal;
      c = c * ( amb + warm + crystalL + lavaL );
      // glittering specks
      float sp = step( 0.965, nz( uv * 0.73 ).r ) * ( 0.5 + 0.5 * sin( uTime * 3.0 + d * 2.0 + s * 5.0 ) );
      c += ( cry * vec3( 0.55, 0.85, 1.0 ) + coal * vec3( 0.25, 0.28, 0.34 ) ) * sp * 0.7;
      float glow = gold * 0.8 + cry * 0.35 * cel( pool ) ;
      gl_FragColor = finish( c, clamp( glow, 0.0, 1.0 ) );
    }`);

  const canyonMat = stripMaterial(`
    void main(){
      vec2 uv = vec2( vS.w, vS.x ); float n1 = nz( uv * 0.018 ).r, n2 = nz( uv * 0.09 ).b;
      float strata = nz( vec2( vS.w * 0.0035, vI.y * 0.055 ) ).r;
      vec3 N = facet(); float l = smoothstep( 0.02, 0.10, dot( N, normalize( vec3( -0.62, 0.55, 0.42 ) ) ) * sign( N.y + 0.001 ) * 0.5 + 0.22 );
      vec3 a = mix( vec3( 0.66, 0.30, 0.15 ), vec3( 0.84, 0.47, 0.22 ), smoothstep( 0.42, 0.52, strata ) ); a = mix( a, vec3( 0.93, 0.66, 0.36 ), smoothstep( 0.58, 0.62, strata ) );
      float ground = 1.0 - smoothstep( 0.6, 2.4, vI.y ); a = mix( a, mix( vec3( 0.72, 0.47, 0.26 ), vec3( 0.80, 0.56, 0.33 ), step( 0.5, n1 ) ), ground );
      vec3 c = a * mix( vec3( 0.52, 0.44, 0.56 ), vec3( 1.06, 1.0, 0.90 ), l ) * ( 0.90 + 0.18 * step( 0.55, n2 ) );
      gl_FragColor = finish( c, 0.0 );
    }`);

  /* ---- track bed: five narrow-gauge tracks side by side; on the bridge the gaps are open ---- */
  const LANES = [-3.20, -1.60, 0, 1.60, 3.20];
  const trackMat = stripMaterial(`
    void main(){
      float x = vI.x, d = vI.z, z = vS.z, far = smoothstep( 26.0, 95.0, vDist );
      float bridge = smoothstep( 1.55, 1.60, z ) * ( 1.0 - smoothstep( 2.40, 2.45, z ) );
      float pitch = 0.80, sy = d / pitch, si = floor( sy ), sf = fract( sy );
      float lane = ( x + 4.0 ) / 1.6, li = floor( lane ), lx = ( fract( lane ) - 0.5 ) * 1.6;
      float jitter = ( h1( si * 1.7 + li * 9.1 ) - 0.5 ) * 0.10;
      float wid = mix( 0.66, 0.80, bridge );
      float tie = bandAA( sf + jitter, 0.20, mix( 0.64, 0.74, bridge ) ) * ( 1.0 - smoothstep( wid, wid + 0.03 + fwidth( lx ), abs( lx ) ) );
      float beam = bridge * bandAA( abs( lx ), 0.72, 0.82 );
      tie = mix( tie, 0.50, far );
      vec3 wood = vec3( 0.360, 0.215, 0.118 ) * ( 0.70 + 0.50 * h1( si * 3.3 + li * 1.1 ) ) * ( 0.85 + 0.26 * nz( vec2( x * 0.6, d * 2.3 ) ).r );
      float gr = nz( vec2( x, d ) * 0.42 ).r, gr2 = nz( vec2( x, d ) * 0.13 ).b;
      float out0 = 1.0 - vS.z * 0.0;
      vec3 bed = mix( vec3( 0.145, 0.108, 0.088 ), vec3( 0.235, 0.178, 0.142 ), step( 0.53, gr ) ) * ( 0.8 + 0.4 * gr2 );
      bed = mix( bed, bed * vec3( 0.62, 0.64, 0.78 ), smoothstep( 2.2, 2.9, z ) ); bed = mix( bed, bed * vec3( 0.80, 0.72, 1.25 ), smoothstep( 0.1, 0.9, z ) * ( 1.0 - smoothstep( 1.1, 1.9, z ) ) );
      if ( bridge > 0.5 && far < 0.35 && tie < 0.5 && beam < 0.5 && abs( x ) < 4.75 ) discard;
      vec3 c = mix( bed, wood, max( tie, beam ) ); c = mix( c, wood * 0.72, beam );
      // contact shade beside each rail
      c *= 1.0 - 0.34 * ( 1.0 - far ) * ( 1.0 - smoothstep( 0.05, 0.13, abs( abs( lx ) - 0.40 ) ) );
      float wood0 = 1.0 - smoothstep( 0.1, 0.9, z ), cry = smoothstep( 0.1, 0.9, z ) * ( 1.0 - smoothstep( 1.1, 1.9, z ) ), lav = smoothstep( 1.1, 1.9, z ) * ( 1.0 - smoothstep( 2.1, 2.9, z ) ), coal = smoothstep( 2.1, 2.9, z );
      float L = cel( lamps( 0.095, 2.75 ) * 1.15 );
      float day = step( vS.y, 0.01 );
      vec3 light = vec3( 0.30, 0.245, 0.26 ) + vec3( 1.0, 0.56, 0.20 ) * L * ( wood0 * 3.4 + coal * 3.2 + cry * 1.0 + lav * 1.1 ) + vec3( 0.48, 0.55, 1.05 ) * cry * 1.0 + vec3( 1.0, 0.34, 0.14 ) * lav * 1.2;
      light = mix( light, vec3( 1.75, 1.60, 1.42 ), day );
      gl_FragColor = finish( c * light, 0.0 );
    }`);
  const railMat = stripMaterial(`
    void main(){
      float top = step( 0.085, vI.y ), day = step( vS.y, 0.01 ), lav = smoothstep( 1.1, 1.9, vS.z ) * ( 1.0 - smoothstep( 2.1, 2.9, vS.z ) ), cry = smoothstep( 0.1, 0.9, vS.z ) * ( 1.0 - smoothstep( 1.1, 1.9, vS.z ) );
      float joint = bandAA( fract( vI.z / 8.0 ), 0.0, 0.006 );
      vec3 c = mix( vec3( 0.20, 0.105, 0.070 ), vec3( 0.62, 0.66, 0.72 ), top ) * ( 1.0 - 0.6 * joint );
      float L = lamps( 0.040, 2.75 );
      float run = smoothstep( 0.45, 0.95, L ) * top;
      vec3 light = mix( vec3( 0.55, 0.50, 0.52 ) + vec3( 1.0, 0.60, 0.25 ) * L * 1.5 + lav * vec3( 1.3, 0.35, 0.10 ) + cry * vec3( 0.25, 0.35, 0.75 ), vec3( 1.5, 1.42, 1.3 ), day );
      gl_FragColor = finish( c * light + vec3( 1.0, 0.72, 0.38 ) * run * 0.8 * ( 1.0 - day ), 0.3 );
    }`);
  const lavaMat = stripMaterial(`
    void main(){
      vec2 p = vec2( vI.x, vI.z ); float t = uTime;
      vec2 w = vec2( nz( p * 0.021 + t * 0.004 ).r, nz( p * 0.019 - t * 0.005 ).b ) - 0.5;
      float a = nz( p * 0.030 + w * 0.34 + vec2( 0.0, t * 0.010 ) ).r, b = nz( p * 0.090 - w * 0.25 + vec2( t * 0.006, 0.0 ) ).b;
      float k = a * 0.68 + b * 0.38, aa = fwidth( k ) + 0.004;
      vec3 crust = vec3( 0.135, 0.030, 0.026 ), red = vec3( 0.92, 0.14, 0.03 ), org = vec3( 1.70, 0.52, 0.06 ), yel = vec3( 2.40, 1.45, 0.35 );
      vec3 c = mix( crust, red, smoothstep( 0.455 - aa, 0.455 + aa, k ) ); c = mix( c, org, smoothstep( 0.505 - aa, 0.505 + aa, k ) ); c = mix( c, yel, smoothstep( 0.585 - aa, 0.585 + aa, k ) );
      float edge = smoothstep( vI.w - 1.0, vI.w - 3.5, abs( vI.x ) ); c = mix( yel, c, 0.35 + 0.65 * edge );
      gl_FragColor = finish( c * 1.15, 0.85 );
    }`);
  const ropeMat = stripMaterial(`
    void main(){ float tw = 0.75 + 0.4 * step( 0.5, fract( vI.z * 3.0 + vI.y * 9.0 ) ); float lav = smoothstep( 1.1, 1.9, vS.z ) * ( 1.0 - smoothstep( 2.1, 2.9, vS.z ) );
      gl_FragColor = finish( vec3( 0.60, 0.40, 0.20 ) * tw * ( vec3( 0.55 ) + vec3( 1.0, 0.40, 0.14 ) * lav * 1.2 + vec3( 1.0, 0.6, 0.25 ) * lamps( 0.05, 2.75 ) ), 0.0 ); }`);

  const RAIL_OFF = []; LANES.forEach(l => RAIL_OFF.push(l - 0.40, l + 0.40));
  const railGroups = RAIL_OFF.map((_, i) => [i * 4, i * 4 + 3]);
  function railProfile(offs){
    return (d, o, info) => { offs.forEach((x, i) => { const q = i * 8; o[q] = x - 0.045; o[q + 1] = 0; o[q + 2] = x - 0.032; o[q + 3] = 0.105; o[q + 4] = x + 0.032; o[q + 5] = 0.105; o[q + 6] = x + 0.045; o[q + 7] = 0; }); lampInfo(d, info); };
  }
  function lampInfo(d, info){ const inside = d >= PORTAL && d <= EXIT; info[0] = 4.8; info[1] = inside ? lampLat(d) : 0; info[2] = inside ? keyAt(d)[4] : 0; }
  const SIDE_TRACK = 7.55;

  let S = null;
  function build(scene){
    if (S) return;
    S = {
      tunnel: new Strip(TC, [[0, TC - 1]], wallMat),
      canL: new Strip(10, [[0, 9]], canyonMat), canR: new Strip(10, [[0, 9]], canyonMat),
      track: new Strip(4, [[0, 3]], trackMat), rails: new Strip(RAIL_OFF.length * 4, railGroups, railMat),
      side: new Strip(8, [[0, 3], [4, 7]], railMat), sideBed: new Strip(2, [[0, 1]], trackMat),
      lava: new Strip(2, [[0, 1]], lavaMat), rope: new Strip(8, [[0, 1], [2, 3], [4, 5], [6, 7]], ropeMat)
    };
    for (const k in S) scene.add(S[k].mesh);
  }
  /* ---- crossover rails: an S-curve laid from one track to the next wherever a cart changes track ---- */
  const XN = 18, XV = 8; let cross = null;
  function buildCross(scene){
    cross = []; const idx = []; for (let i = 0; i < XN; i++) for (const b of [0, 4]) for (let k = 0; k < 3; k++){ const a = i * XV + b + k, c = a + XV; idx.push(a, a + 1, c, a + 1, c + 1, c); }
    for (let n = 0; n < 12; n++){
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((XN + 1) * XV * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((XN + 1) * XV * 3), 3)); g.setIndex(idx);
      const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#d5dbe4', emissive: '#ffae3a', emissiveIntensity: 0.2, roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide })); q.frustumCulled = false; q.visible = false; q.userData.noShadow = true; scene.add(q); cross.push(q);
    }
  }
  function drawCross(ctx){
    if (!cross) buildCross(ctx.scene); let u = 0; const R = ctx.race && ctx.race.riders;
    if (R) for (const r of R) for (const w of [r.swap, r.swapped]){
      if (!w || u >= cross.length || w.d1 < ctx.meD - 9 || w.d0 > ctx.meD + 110) continue;
      const q = cross[u++], P = q.geometry.attributes.position; q.visible = true;
      for (let i = 0; i <= XN; i++){
        const k = i / XN, d = w.d0 + (w.d1 - w.d0) * k, lat = w.from + (w.to - w.from) * k * k * (3 - 2 * k), sp = ctx.sample(d), c = Math.cos(sp.yaw), s = Math.sin(sp.yaw);
        [-0.40, 0.40].forEach((o, b) => { const e = [[-0.060, 0.02], [-0.042, 0.116], [0.042, 0.116], [0.060, 0.02]]; for (let v = 0; v < 4; v++){ const x = lat + o + e[v][0]; P.setXYZ(i * XV + b * 4 + v, sp.x + c * x, sp.y + e[v][1], sp.z - s * x); } });
      }
      P.needsUpdate = true; q.geometry.computeVertexNormals(); q.material.emissiveIntensity = r.me ? 1.5 : 0.45;
    }
    for (; u < cross.length; u++) cross[u].visible = false;
  }
  const canL = canyonProfile(-1), canR = canyonProfile(1);
  const trackProf = (d, o, info) => { o[0] = -5.05; o[1] = -0.16; o[2] = -4.85; o[3] = 0; o[4] = 4.85; o[5] = 0; o[6] = 5.05; o[7] = -0.16; lampInfo(d, info); };
  const lavaProf = (d, o, info) => { const w = keyAt(d)[0]; o[0] = -w - 4; o[1] = -5.9; o[2] = w + 4; o[3] = -5.9; info[0] = w; info[1] = 5; info[2] = 2; };
  const sideBedProf = (d, o, info) => { o[0] = SIDE_TRACK - 0.80; o[1] = -0.06; o[2] = SIDE_TRACK + 0.80; o[3] = -0.06; lampInfo(d, info); };
  const ropeProf = (d, o, info) => { const sag = Math.sin(((d % 16) / 16) * Math.PI), sw = Math.sin(performance.now() * 0.0016 + d * 0.04) * 0.10 * sag; let q = 0; for (const s of [-1, 1]) for (const [h, drop] of [[1.34, 0.30], [0.72, 0.18]]){ o[q++] = s * 5.2 + sw; o[q++] = h - sag * drop; o[q++] = s * 5.2 + sw; o[q++] = h - sag * drop + 0.085; } lampInfo(d, info); };
  const railsP = railProfile(RAIL_OFF), sideP = railProfile([SIDE_TRACK - 0.40, SIDE_TRACK + 0.40]);

  /* =====================================================================
     3. Props
     ===================================================================== */
  const mat = (color, rough, metal, extra) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough === undefined ? 0.8 : rough, metalness: (metal || 0) * 0.30 }, extra || {})); m.userData.soft = false; return m; };
  const lit = (color, k) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k === undefined ? 2.4 : k, roughness: 0.35 });
  const box = (w, h, d, m, x, y, z, p) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x || 0, y || 0, z || 0); if (p) p.add(q); return q; };
  const cyl = (r0, r1, h, seg, m, x, y, z, p) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); q.position.set(x || 0, y || 0, z || 0); if (p) p.add(q); return q; };
  let _halo = null, _trail = null;
  function haloTex(){
    if (_halo) return _halo;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 63);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.16, 'rgba(255,255,255,.52)'); r.addColorStop(0.45, 'rgba(255,255,255,.15)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return _halo = new THREE.CanvasTexture(c);
  }
  function trailTex(){
    if (_trail) return _trail;
    const c = document.createElement('canvas'); c.width = 32; c.height = 256; const g = c.getContext('2d'), im = g.createImageData(32, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 32; x++){ const a = Math.pow(Math.sin(x / 31 * Math.PI), 2.2) * Math.pow(y / 255, 1.7), i = (y * 32 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; }
    g.putImageData(im, 0, 0); return _trail = new THREE.CanvasTexture(c);
  }
  const glowMat = (color, o, map) => new THREE.MeshBasicMaterial({ color, map: map || haloTex(), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  function halo(p, color, size, o, x, y, z){ const q = new THREE.Mesh(new THREE.PlaneGeometry(size, size), glowMat(color, o)); q.position.set(x || 0, y || 0, z || 0); q.userData.noShadow = true; q.renderOrder = 4; p.add(q); return q; }

  const WOOD = '#7a4b27', WOOD2 = '#5c3719', IRON = '#3b4048', RUST = '#7c4024', BRASS = '#c8922e';

  // Lantern with a light trail that stretches with speed
  function createLantern(post){
    const g = new THREE.Group(), iron = mat('#2a2622', 0.5, 0.6), glass = lit('#ffb347', 3.0);
    if (post){ cyl(0.09, 0.11, 2.9, 7, mat(WOOD2), 0, 1.35, 0, g); box(0.62, 0.09, 0.09, mat(WOOD2), 0.20, 2.84, 0, g); }
    else { box(0.10, 0.62, 0.10, iron, 0, 2.95, 0, g); box(0.44, 0.07, 0.07, iron, 0.20, 3.22, 0, g); }
    const L = new THREE.Group(); L.position.set(0.46, 2.62, 0); L.scale.setScalar(1.55); g.add(L);
    cyl(0.13, 0.15, 0.30, 8, glass, 0, 0, 0, L); cyl(0.05, 0.19, 0.12, 8, iron, 0, 0.21, 0, L); cyl(0.17, 0.17, 0.05, 8, iron, 0, -0.17, 0, L);
    halo(L, '#ff9430', 2.9, 0.80, 0, 0, 0.18);
    const tr = new THREE.Group(); tr.position.copy(L.position); g.add(tr);
    for (const r of [0, Math.PI / 2]){ const geo = new THREE.PlaneGeometry(0.46, 1); geo.translate(0, -0.5, 0); geo.rotateX(Math.PI / 2); geo.rotateZ(r); const q = new THREE.Mesh(geo, glowMat('#ffa548', 0.85, trailTex())); q.userData.noShadow = true; q.renderOrder = 5; tr.add(q); }
    g.userData = { trail: tr, exemptOcc: true };
    return g;
  }
  function createTimberSet(w, h){
    const g = new THREE.Group(), a = mat(WOOD), b = mat(WOOD2), iron = mat(IRON, 0.5, 0.6);
    for (const s of [-1, 1]){
      const p = box(0.46, h + 0.3, 0.46, a, s * w, h * 0.5 - 0.15, 0, g); p.rotation.z = s * 0.045;
      const br = box(0.26, 1.9, 0.26, b, s * (w - 0.72), h - 0.78, 0, g); br.rotation.z = s * 0.80;
      box(0.56, 0.15, 0.56, iron, s * (w - 0.10), h - 0.55, 0, g); box(0.62, 0.26, 0.62, b, s * w, 0.02, 0, g);
    }
    box(w * 2 + 1.3, 0.48, 0.52, a, 0, h + 0.10, 0, g);
    for (const x of [-w * 0.5, 0, w * 0.5]) box(0.16, 0.56, 0.60, iron, x, h + 0.10, 0, g);
    g.userData = { exemptOcc: true };
    return g;
  }
  const CRYSTAL = [['#8b3dff', '#c79bff'], ['#0fd9a4', '#9dffe2'], ['#ff3fc0', '#ffb0e8']];
  function crystalShard(r, h, m){ const geo = new THREE.CylinderGeometry(0.0, r, h * 0.34, 6, 1); geo.translate(0, h * 0.83, 0); const b = new THREE.CylinderGeometry(r, r * 0.72, h * 0.66, 6, 1); b.translate(0, h * 0.33, 0); const g = new THREE.Group(); const A = new THREE.Mesh(geo, m[1]), B = new THREE.Mesh(b, m[0]); g.add(A, B); return g; }
  function createCrystalCluster(v, big){
    const g = new THREE.Group(), [c0, c1] = CRYSTAL[v % 3], m = [new THREE.MeshStandardMaterial({ color: c0, emissive: c0, emissiveIntensity: 0.62, roughness: 0.12, flatShading: true }), new THREE.MeshStandardMaterial({ color: c1, emissive: c1, emissiveIntensity: 0.95, roughness: 0.10, flatShading: true })];
    const n = big ? 9 : 6, k = big ? 2.5 : 1;
    for (let i = 0; i < n; i++){
      const a = i * 2.4 + v, r = (i ? 0.45 + hash(i + v * 9) * 0.75 : 0) * k, h = (i ? 1.0 + hash(i * 3.1 + v) * 1.7 : 3.1) * k, s = crystalShard((0.20 + hash(i * 5.7 + v) * 0.18) * k, h, m);
      s.position.set(Math.cos(a) * r, -0.35, Math.sin(a) * r * 0.9); s.rotation.set(Math.sin(a) * 0.55 * (i ? 1 : 0.1), a, -Math.cos(a) * 0.55 * (i ? 1 : 0.1)); g.add(s);
    }
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25 * k, 0), mat('#2c2342', 0.9)); rock.scale.set(1.25, 0.42, 1.0); g.add(rock);
    halo(g, c0, 7.5 * k, 0.42, 0, 1.6 * k, 0.5);
    g.userData = { exemptOcc: true };
    return g;
  }
  function createCrystalArch(v){
    const g = new THREE.Group(), [c0, c1] = CRYSTAL[v % 3], m = [new THREE.MeshStandardMaterial({ color: c0, emissive: c0, emissiveIntensity: 0.62, roughness: 0.12, flatShading: true }), new THREE.MeshStandardMaterial({ color: c1, emissive: c1, emissiveIntensity: 0.95, roughness: 0.10, flatShading: true })];
    for (const s of [-1, 1]){ for (let i = 0; i < 4; i++){ const q = crystalShard(0.62 - i * 0.08, 9.8 - i * 1.9, m); q.position.set(s * (7.6 + i * 1.0), -1.0, (i % 2 - 0.5) * 1.8); q.rotation.set(0, i, s * (0.46 - i * 0.17)); g.add(q); } halo(g, c0, 13, 0.30, s * 7.2, 4, 0.6); }
    g.userData = { exemptOcc: true };
    return g;
  }
  function createGoldOre(){
    const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: '#ffc233', emissive: '#ff9d12', emissiveIntensity: 0.42, roughness: 0.18, metalness: 0.75, flatShading: true }), rock = mat('#4b3528', 0.9);
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rock); b.scale.set(0.55, 1, 1.15); g.add(b);
    for (let i = 0; i < 7; i++){ const q = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16 + hash(i * 3.3) * 0.20, 0), gold); q.position.set(0.34 + hash(i) * 0.12, (hash(i * 7.7) - 0.5) * 1.25, (hash(i * 2.9) - 0.5) * 1.5); g.add(q); }
    halo(g, '#ffc24a', 2.3, 0.34, 0.5, 0, 0.5);
    g.userData = { exemptOcc: true };
    return g;
  }
  // Trestle bent: stands in the lava and carries the bridge deck
  function createTrestle(){
    const g = new THREE.Group(), a = mat(WOOD), b = mat(WOOD2), iron = mat(IRON, 0.45, 0.7);
    for (const s of [-1, 1]){
      const p = box(0.55, 8.4, 0.55, a, s * 5.1, -4.3, 0, g); p.rotation.z = s * 0.09;
      box(0.20, 1.75, 0.20, b, s * 5.2, 0.70, 0, g); cyl(0.17, 0.17, 0.10, 8, iron, s * 5.2, 1.60, 0, g);
    }
    for (const y of [-0.42, -3.1]) box(11.6 + (-y) * 0.18, 0.40, 0.42, y > -1 ? iron : b, 0, y, 0, g);
    for (const s of [-1, 1]){ const d = box(0.24, 11.2, 0.24, b, 0, -1.8, s * 0.28, g); d.rotation.z = s * 1.30; const e = box(0.24, 11.2, 0.24, b, 0, -4.6, s * 0.28, g); e.rotation.z = s * 1.30; }
    g.userData = { exemptOcc: true };
    return g;
  }
  function createSteelArch(){
    const g = new THREE.Group(), iron = mat('#4a4f59', 0.42, 0.75), rust = mat(RUST, 0.7, 0.3);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.26, 8, 26, Math.PI), iron); arc.scale.y = 1.12; g.add(arc);
    const arc2 = new THREE.Mesh(new THREE.TorusGeometry(7.1, 0.16, 6, 26, Math.PI), rust); arc2.scale.y = 1.10; g.add(arc2);
    for (let i = 1; i < 12; i++){ const a = i / 12 * Math.PI, q = box(0.12, 0.98, 0.12, iron, Math.cos(a) * 6.7, Math.sin(a) * 7.4, 0, g); q.rotation.z = a - Math.PI / 2; }
    for (const s of [-1, 1]) box(1.5, 0.7, 1.0, iron, s * 6.7, -0.15, 0, g);
    g.userData = { exemptOcc: true };
    return g;
  }
  function createLavaFall(){
    const g = new THREE.Group(), rock = mat('#33191a', 0.9), hot = lit('#ff5a14', 2.6), core = lit('#ffc24a', 2.8);
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 1), rock); r.scale.set(0.9, 2.7, 1.3); r.position.set(-2.6, 1.0, 0); g.add(r);
    const f = box(0.9, 19, 3.1, hot, 1.9, 0, 0, g); f.rotation.z = 0.05; box(1.0, 19, 1.3, core, 2.0, 0, 0, g).rotation.z = 0.05;
    halo(g, '#ff5a1c', 22, 0.38, 3.0, -4, 2.2);
    g.userData = { mirrorOnRight: true, exemptOcc: true };
    return g;
  }
  function createSpire(){
    const g = new THREE.Group(), rock = mat('#3a1f1f', 0.9), hot = lit('#ff4a10', 1.8);
    const a = new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 7), rock); a.position.y = -3.5; g.add(a);
    const b = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 6), rock); b.position.set(2.1, -6, 1); g.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.7, 0.7, 9), hot); c.position.y = -5.7; g.add(c);
    g.userData = { exemptOcc: true };
    return g;
  }
  function gearShape(R, teeth, depth, hole){
    const s = new THREE.Shape(), n = teeth * 4;
    for (let i = 0; i <= n; i++){ const a = i / n * Math.PI * 2, r = (i % 4 === 1 || i % 4 === 2) ? R : R - depth; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const ring = new THREE.Path(); ring.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(ring);
    return s;
  }
  function gearMesh(R, teeth, thick, m, spokes){
    const g = new THREE.Group(), depth = Math.PI * R / teeth * 0.85;
    const geo = new THREE.ExtrudeGeometry(gearShape(R, teeth, depth, R * 0.66), { depth: thick, bevelEnabled: false, curveSegments: 18 }); geo.translate(0, 0, -thick / 2);
    g.add(new THREE.Mesh(geo, m));
    for (let i = 0; i < (spokes || 5); i++){ const q = box(R * 0.16, R * 1.44, thick * 0.62, m, 0, 0, 0, g); q.rotation.z = i / (spokes || 5) * Math.PI; }
    const hub = cyl(R * 0.24, R * 0.24, thick * 1.5, 14, m, 0, 0, 0, g); hub.rotation.x = Math.PI / 2;
    return g;
  }
  // Giant gear train on the wall: faces the track
  function createGearWall(){
    const g = new THREE.Group(), a = mat('#8a5a2a', 0.45, 0.6), b = mat('#5b626d', 0.42, 0.7), c = mat(BRASS, 0.35, 0.75);
    const mk = (R, t, m, z, y, x) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = Math.PI / 2; const w = gearMesh(R, t, 0.5, m); p.add(w); g.add(p); return w; };
    const w1 = mk(2.9, 22, a, 0, 3.5, 0), w2 = mk(1.55, 12, c, 4.1, 2.3, 0.05), w3 = mk(1.15, 9, b, -3.4, 5.2, 0.05);
    box(0.5, 0.5, 11, mat(IRON, 0.5, 0.6), -0.5, 0.25, 0, g);
    g.userData = { g1: w1, g2: w2, g3: w3, mirrorOnRight: true, exemptOcc: true };
    return g;
  }
  function createConveyor(){
    const g = new THREE.Group(), iron = mat(IRON, 0.5, 0.65), belt = mat('#1e1d20', 0.9), coal = mat('#17171b', 0.55, 0.1, { flatShading: true }), gold = new THREE.MeshStandardMaterial({ color: '#ffc233', emissive: '#ff9d12', emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.7, flatShading: true });
    box(1.5, 0.16, 15.6, belt, 0, 1.62, 0, g); for (const s of [-1, 1]){ box(0.14, 0.36, 15.8, iron, s * 0.82, 1.58, 0, g); for (const z of [-7, -2.4, 2.4, 7]) box(0.16, 1.6, 0.16, iron, s * 0.78, 0.75, z, g); }
    const rollers = []; for (let i = 0; i < 9; i++){ const r = cyl(0.12, 0.12, 1.5, 8, iron, 0, 1.46, -7 + i * 1.75, g); r.rotation.z = Math.PI / 2; }
    const load = new THREE.Group(); g.add(load);
    for (let i = 0; i < 12; i++){ const q = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 + hash(i * 4.4) * 0.16, 0), i % 5 === 2 ? gold : coal); q.position.set((hash(i) - 0.5) * 0.8, 1.88, -7.3 + i * 1.3); load.add(q); }
    g.userData = { load, exemptOcc: true };
    return g;
  }
  function createPortal(out){
    const g = new THREE.Group(), R = mat('#c9733c', 0.9, 0, { flatShading: true, emissive: '#8a4420', emissiveIntensity: 0.55 }), R2 = mat('#b5632f', 0.9, 0, { flatShading: true, emissive: '#74381a', emissiveIntensity: 0.5 }), a = mat(WOOD), b = mat(WOOD2), iron = mat(IRON, 0.5, 0.6);
    // rock face with a clean opening
    const blk = (w, h, d, x, y, m, r) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 3, 3, 1), m), p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++){ const s = hash(Math.round(p.getX(i) * 7 + x) * 1.3 + Math.round(p.getY(i) * 5 + y) * 2.1) - 0.5; p.setZ(i, p.getZ(i) + s * r); } q.geometry.computeVertexNormals(); q.position.set(x, y, 0); g.add(q); };
    for (const s of [-1, 1]){ blk(24, 40, 5, s * 19.6, 18, R, 3); blk(9, 15, 6, s * 13.0, 5, R2, 2.4); blk(30, 46, 6, s * 44, 20, R2, 4); }
    blk(34, 30, 4.4, 0, 23.6, R, 3); blk(15, 5, 6, 0, 10.6, R2, 1.8);
    for (const s of [-1, 1]){ box(0.95, 8.6, 1.1, a, s * 7.3, 3.9, 3.0, g); box(0.5, 3.2, 0.5, b, s * 6.0, 6.7, 3.0, g).rotation.z = s * 0.8; box(1.1, 0.3, 1.25, iron, s * 7.3, 6.9, 3.0, g); }
    box(17.6, 1.0, 1.2, a, 0, 8.3, 3.0, g); box(15.2, 0.34, 2.0, b, 0, 9.0, 3.1, g);
    const c = document.createElement('canvas'); c.width = 768; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#4a2c14'; x.fillRect(0, 0, 768, 160); x.strokeStyle = '#2b180a'; x.lineWidth = 5; for (let i = 1; i < 4; i++){ x.beginPath(); x.moveTo(0, i * 40); x.lineTo(768, i * 40); x.stroke(); } x.strokeStyle = '#ffcf6b'; x.lineWidth = 8; x.strokeRect(10, 10, 748, 140);
    x.textAlign = 'center'; x.fillStyle = '#ffd76f'; x.font = '900 76px sans-serif'; x.fillText('⛏ GOLD MINE RACE', 384, 86); x.fillStyle = '#ffeccb'; x.font = '700 34px sans-serif'; x.fillText('광산 갱도 입구 · 25KM', 384, 132);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.05), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sg.position.set(0, 10.6, 3.9); if (!out) g.add(sg);
    for (const s of [-1, 1]){ cyl(0.22, 0.26, 0.5, 8, lit('#ffb347', 3), s * 6.7, 5.4, 3.7, g); halo(g, '#ff9a3c', 3.6, 0.6, s * 6.7, 5.4, 4.0); }
    g.userData = { exemptOcc: true };
    return g;
  }
  function createExitGlow(){
    const g = new THREE.Group();
    halo(g, '#fff0c8', 30, 0.95, 0, 4.2, 0); halo(g, '#ffd98a', 52, 0.45, 0, 4.2, -0.4);
    g.userData = { exemptOcc: true };
    return g;
  }
  function createRunawayCart(v){
    const g = new THREE.Group(), body = mat(['#8f3b24', '#4c5563', '#6a4a22'][v % 3], 0.55, 0.45), rim = mat('#2b2f36', 0.4, 0.7), wood = mat(WOOD2);
    const ore = v % 3 === 1 ? new THREE.MeshStandardMaterial({ color: '#8b3dff', emissive: '#8b3dff', emissiveIntensity: 0.7, roughness: 0.15, flatShading: true }) : v % 3 === 2 ? new THREE.MeshStandardMaterial({ color: '#ffc233', emissive: '#ff9d12', emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.7, flatShading: true }) : mat('#1b1b20', 0.6, 0.1, { flatShading: true });
    tub(g, body, rim, 1.18, 0.86, 1.9, 0.34);
    for (let i = 0; i < 11; i++){ const q = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + hash(i * 3.7 + v) * 0.16, 0), ore); q.position.set((hash(i) - 0.5) * 0.85, 1.20 + hash(i * 9) * 0.22, (hash(i * 5) - 0.5) * 1.5); g.add(q); }
    box(1.1, 0.12, 2.1, wood, 0, 0.30, 0, g);
    cyl(0.11, 0.11, 0.16, 8, lit('#ff3b2a', 3), 0, 0.95, 1.12, g).rotation.x = Math.PI / 2; halo(g, '#ff4a2a', 1.5, 0.7, 0, 0.95, 1.28);
    const wheels = wheelSet(g, rim, 0.24, 0.62, 0.24);
    g.userData = { wheels, exemptOcc: true };
    return g;
  }
  // open-topped tapered tub with riveted bands
  function tub(g, body, rim, w, h, l, y){
    const t = 0.06, lean = 0.13;
    for (const s of [-1, 1]){ const a = box(t, h, l, body, s * (w * 0.5 - 0.02), y + h * 0.5, 0, g); a.rotation.z = -s * lean; const b = box(w * 0.96, h, t, body, 0, y + h * 0.5, s * (l * 0.5), g); b.rotation.x = s * lean * 0.7; }
    box(w * 0.9, t, l * 0.96, body, 0, y + 0.03, 0, g);
    for (const s of [-1, 1]){ box(0.11, 0.09, l + 0.24, rim, s * (w * 0.5 + 0.05), y + h, 0, g); box(w + 0.20, 0.09, 0.11, rim, 0, y + h, s * (l * 0.5 + 0.06), g); for (const z of [-l * 0.30, l * 0.30]){ const q = box(0.05, h, 0.11, rim, s * (w * 0.5 + 0.025), y + h * 0.5, z, g); q.rotation.z = -s * lean; } for (const x of [-w * 0.27, w * 0.27]){ const q = box(0.11, h, 0.05, rim, x, y + h * 0.5, s * (l * 0.5 + 0.045), g); q.rotation.x = s * lean * 0.7; } }
  }
  function wheelSet(g, m, r, z, y){
    const out = [], hub = mat('#8b929c', 0.35, 0.8);
    for (const dz of [-z, z]){ const ax = new THREE.Group(); ax.position.set(0, y, dz); g.add(ax); const a = cyl(0.035, 0.035, 0.90, 7, hub, 0, 0, 0, ax); a.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]){ const w = cyl(r, r, 0.085, 14, m, s * 0.37, 0, 0, ax); w.rotation.z = Math.PI / 2; const f = cyl(r + 0.045, r + 0.045, 0.03, 14, m, s * 0.345, 0, 0, ax); f.rotation.z = Math.PI / 2; for (let k = 0; k < 4; k++){ const q = box(0.03, r * 1.5, 0.05, hub, s * 0.455, 0, 0, ax); q.rotation.x = k * Math.PI / 4; } } out.push(ax); }
    return out;
  }

  function makePools(makePool, makeVariantPool){
    return {
      mineTimber:  makePool(() => createTimberSet(6.05, 5.3), 32), mineTimberW: makePool(() => createTimberSet(9.5, 7.3), 32),
      mineLampW:   makePool(() => createLantern(false), 32), mineLampP: makePool(() => createLantern(true), 32),
      mineCrystal: makeVariantPool(v => createCrystalCluster(v, false), 54, 3), mineCrystalB: makeVariantPool(v => createCrystalCluster(v, true), 21, 3), mineCrystalA: makeVariantPool(v => createCrystalArch(v), 6, 3),
      mineGold:    makePool(() => createGoldOre(), 18), mineTrestle: makePool(() => createTrestle(), 32), mineSteel: makePool(() => createSteelArch(), 10),
      mineFall:    makePool(() => createLavaFall(), 8), mineSpire: makePool(() => createSpire(), 14),
      mineGear:    makePool(() => createGearWall(), 9), mineBelt: makePool(() => createConveyor(), 12),
      minePortal:  makePool(() => createPortal(false), 1), minePortalX: makePool(() => createPortal(true), 1), mineExit: makePool(() => createExitGlow(), 1),
      mineRun:     makeVariantPool(v => createRunawayCart(v), 6, 3)
    };
  }

  /* =====================================================================
     4. World update (called every frame by index.html)
     ===================================================================== */
  const ensure = p => { if (p && !p.length && p.build) p.build(); return p; };
  /* puts pool items on a fixed grid so a given spot always shows the same object */
  function grid(ctx, pool, space, phase, d0, d1, fn){
    ensure(pool); const n = pool.length, lo = Math.max(d0, ctx.meD - 22), hi = Math.min(d1, ctx.meD + 448);
    let used = 0;
    for (let s = Math.ceil((lo - phase) / space); used < n; s++){
      const d = s * space + phase; if (d > hi) break; if (d < 0) continue;
      const m = pool[((s % n) + n) % n], r = fn(s, d); if (!r) continue;
      const sp = ctx.sample(d); used++; m.visible = true;
      m.position.set(sp.x + Math.cos(sp.yaw) * r[0], sp.y + r[1], sp.z - Math.sin(sp.yaw) * r[0]);
      m.rotation.set(r[3] || 0, -sp.yaw + (r[2] || 0), r[4] || 0);
      if (r[5]) m.scale.setScalar(r[5]);
    }
  }
  const LOOK = {
    out:     { sky: ['#1f86d6', '#7cc8ee', '#ffe3b0', '#a8592e', true, 'canyon_spires', 'canyon_3d'], fog: '#f0cfa0', fd: 0.0022, sun: '#fff0d2', si: 1.0, hi: 0.66 },
    wood:    { fog: '#1b0f09', fd: 0.0125, sun: '#ffb063', si: 0.60, hi: 0.52 },
    crystal: { fog: '#150e2e', fd: 0.0082, sun: '#b9a2ff', si: 0.66, hi: 0.66 },
    lava:    { fog: '#3a100a', fd: 0.0062, sun: '#ff9a62', si: 0.80, hi: 0.60 },
    coal:    { fog: '#120d0c', fd: 0.0105, sun: '#ffb873', si: 0.64, hi: 0.54 },
    exit:    { sky: ['#1f86d6', '#7cc8ee', '#ffe3b0', '#a8592e', true, 'canyon_spires', 'canyon_3d'], fog: '#f6d8a8', fd: 0.0018, sun: '#fff0d2', si: 1.0, hi: 0.68 }
  };
  const _fog = new THREE.Color(), _c = new THREE.Color(); let fogD = 0.002, lastEnv = false;
  // lanterns passing overhead make the cart brighter, then darker
  function lampPulse(d){ const q = ((d - 8) % 16 + 16) % 16, a = Math.min(q, 16 - q); return Math.exp(-a * a * 0.055); }
  function look(d, dt, fresh){
    const z = zoneOf(d), L = LOOK[z], t = fresh || !lastEnv ? 1 : Math.min(1, dt * 2.2);
    _fog.lerp(_c.set(L.fog), t); fogD += (L.fd - fogD) * t; lastEnv = true;
    COMMON.uFog.value.copy(_fog); COMMON.uFogD.value = fogD;
    const k = z === 'wood' || z === 'coal' ? 0.82 + 0.34 * lampPulse(d) : 1;
    return { zone: z, rig: 'mine_' + z, sky: LOOK.out.sky, fog: _fog, fogD: fogD, sun: L.sun, si: L.si * k, hi: L.hi * (0.5 + 0.5 * k), outside: z === 'out' || z === 'exit' };
  }

  const runners = [{ off: -40, v: 0 }, { off: 30, v: 0 }, { off: 110, v: 0 }, { off: 190, v: 0 }];
  const wm = new Map();   // previous wheel angles per runner
  function update(ctx){
    const { scene, pools: P, sample, meD, dt, v, now, highQuality: HQ } = ctx;
    build(scene);
    S.tunnel.update(sample, meD, PORTAL, EXIT, tunnelProfile, true);
    const first = meD < 12000;
    S.canL.update(sample, meD, first ? -24 : EXIT, first ? PORTAL : 25400, canL); S.canR.update(sample, meD, first ? -24 : EXIT, first ? PORTAL : 25400, canR);
    drawCross(ctx); S.track.update(sample, meD, -24, 25400, trackProf); S.rails.update(sample, meD, -24, 25400, railsP);
    S.lava.update(sample, meD, 12470, 18760, lavaProf); S.rope.update(sample, meD, 12600, 18640, ropeProf);
    S.side.update(sample, meD, 18860, EXIT, sideP); S.sideBed.update(sample, meD, 18860, EXIT, sideBedProf);

    const lampR = (s, d) => { const side = s % 2 === 0 ? -1 : 1, L = lampLat(d); return [side * L, 0, side < 0 ? 0 : Math.PI]; };
    grid(ctx, P.mineLampW, 16, 8, PORTAL, 6260, lampR);
    if (meD > 18300 || !P.mineLampW.some(m => m.visible)) grid(ctx, P.mineLampW, 16, 8, 18730, EXIT, lampR);
    grid(ctx, P.mineLampP, 16, 8, 6260, 18730, (s, d) => { const side = s % 2 === 0 ? -1 : 1; return [side * lampLat(d), d > 12560 && d < 18660 ? 0 : -0.1, side < 0 ? 0 : Math.PI]; });
    const stretch = Math.max(0, Math.min(1, (v * 3.6 - 24) / 22)) * 7.5 + 0.02;
    for (const q of [P.mineLampW, P.mineLampP]) for (const m of q) if (m.visible && m.userData.trail) m.userData.trail.scale.set(1, 1, (m.rotation.y > 1.5 || m.rotation.y < -1.5 ? -1 : 1) * stretch);

    grid(ctx, P.mineTimber, 16, 0, PORTAL + 4, 6190, () => [0, 0]);
    grid(ctx, P.mineTimberW, 16, 0, 18850, EXIT - 4, () => [0, 0]);
    grid(ctx, P.mineGold, 29, 11, 900, 6150, s => [(s % 2 ? 1 : -1) * 6.15, 1.6 + hash(s) * 2.0, s % 2 ? Math.PI : 0]);
    if (meD > 18400) grid(ctx, P.mineGold, 31, 5, 18900, EXIT, s => [-9.5, 2.9 + hash(s) * 2.4, 0]);
    // crystal cave
    grid(ctx, P.mineCrystal, HQ ? 9 : 16, 3, 6290, 12460, s => { const side = hash(s * 1.7) < 0.5 ? -1 : 1, lat = 6.6 + hash(s * 3.3) * 4.6; return [side * lat, -0.75, hash(s) * 6.28, 0, 0, 0.75 + hash(s * 9.1) * 0.75]; });
    grid(ctx, P.mineCrystalB, 26, 13, 6330, 12420, s => [(s % 2 === 0 ? -1 : 1) * (9.6 + hash(s) * 1.6), -0.9, hash(s * 4) * 6.28]);
    grid(ctx, P.mineCrystalA, 130, 60, 6400, 12360, () => [0, 0]);
    // lava gorge
    grid(ctx, P.mineTrestle, 16, 0, 12600, 18640, () => [0, 0]);
    grid(ctx, P.mineSteel, 64, 32, 12640, 18600, () => [0, 0]);
    grid(ctx, P.mineFall, 92, 30, 12660, 18560, s => [(s % 2 === 0 ? -1 : 1) * 22.5, 3, s % 2 === 0 ? 0 : Math.PI]);
    grid(ctx, P.mineSpire, 41, 17, 12640, 18580, s => [(s % 2 === 0 ? 1 : -1) * (12 + hash(s) * 6), -1.4 - hash(s * 3) * 2, hash(s * 7) * 6.28, 0, 0, 0.7 + hash(s * 5) * 0.55]);
    // coal sprint: gears and conveyors on the left, runaway carts on the right-hand track
    grid(ctx, P.mineBelt, 48, 0, 18900, EXIT - 20, () => [-8.1, 0, 0]);
    grid(ctx, P.mineGear, 48, 24, 18900, EXIT - 20, () => [-8.9, 0.2, 0]);
    for (const m of P.mineBelt) if (m.visible) m.userData.load.position.z = -((now * 1.5) % 1.3);
    for (const m of P.mineGear) if (m.visible){ m.userData.g1.rotation.z = now * 0.7; m.userData.g2.rotation.z = -now * 0.7 * 22 / 12 + 0.13; m.userData.g3.rotation.z = -now * 0.7 * 22 / 9; }
    if (meD > 18500 && meD < EXIT){
      ensure(P.mineRun);
      runners.forEach((r, i) => {
        const m = P.mineRun[i], want = v * (i % 2 ? 0.90 : 1.0) + [2.6, -0.4, 1.9, -1.1][i] + Math.sin(now * 0.33 + i * 2) * 2.1;
        r.v += (Math.max(4, want) - r.v) * Math.min(1, dt * 0.8); r.off += (r.v - v) * dt;
        if (r.off > 260) r.off -= 300; if (r.off < -42) r.off += 260;
        for (let j = 0; j < i; j++) if (Math.abs(runners[j].off - r.off) < 5) r.off += 5.5;
        const d = meD + r.off; if (d < 18880 || d > EXIT - 6 || r.off < -20) return;
        const sp = sample(d), cs = Math.cos(sp.yaw), sn = Math.sin(sp.yaw); m.visible = true;
        m.position.set(sp.x + cs * SIDE_TRACK, sp.y + 0.10 + Math.abs(Math.sin(now * 17 + i)) * 0.018, sp.z - sn * SIDE_TRACK); m.rotation.set(0, -sp.yaw, Math.sin(now * 9 + i) * 0.014);
        for (const w of m.userData.wheels) w.rotation.x -= r.v / 0.24 * dt;
        const FX = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.FX;
        if (FX && r.off < 60 && r.off > -4 && Math.random() < dt * 16) FX.sparks(m, (Math.random() < 0.5 ? -1 : 1) * 0.4, 0.05, 0.9, 3, ['#ffcf5c', '#ff8a2a', '#fff2b8']);
      });
    }
    // portals
    const one = (pool, d, lat, h) => { ensure(pool); const m = pool[0]; if (d < meD - 20 || d > meD + 450) return null; const sp = sample(d); m.visible = true; m.position.set(sp.x, sp.y + (h || 0), sp.z); m.rotation.set(0, -sp.yaw, 0); return m; };
    one(P.minePortal, meD < PORTAL + 20 ? Math.min(PORTAL - 1.5, meD + 436) : PORTAL - 1.5, 0);   // closes the far end of the canyon until the real entrance comes into view
    one(P.minePortalX, EXIT + 3.0, 0);
    const ex = one(P.mineExit, Math.min(EXIT + 1, meD + 420), 0); if (ex){ const gap = EXIT - meD; ex.visible = gap > 6 && gap < 1500; ex.scale.setScalar(Math.max(0.05, Math.min(1, gap / 130))); }

    // ceiling dust and falling embers
    const E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit;
    if (E && dt > 0 && v > 0.4 && meD > PORTAL){
      const z = zoneOf(meD), rate = (z === 'lava' ? 34 : z === 'crystal' ? 12 : z === 'exit' ? 0 : 26) * (HQ ? 1 : 0.4);
      for (let i = (Math.random() < (rate * dt) % 1 ? 1 : 0) + Math.floor(rate * dt); i > 0; i--){
        const d = meD + 7 + Math.random() * 30, sp = sample(d), k = keyAt(d), lat = (Math.random() - 0.5) * Math.min(13, k[0] * 1.7), x = sp.x + Math.cos(sp.yaw) * lat, zz = sp.z - Math.sin(sp.yaw) * lat;
        if (z === 'lava') E(x, sp.y - 6 + Math.random() * 3, zz, (Math.random() - 0.5) * 0.8, 2.6 + Math.random() * 2.2, 0, { g: -0.3, life: 2.2 + Math.random(), size: 0.045 + Math.random() * 0.06, shape: 5, glow: 1, color: Math.random() < 0.5 ? '#ff8a2a' : '#ffd05c' });
        else if (z === 'crystal') E(x, sp.y + 1 + Math.random() * 5, zz, 0, -0.1, 0, { g: 0.02, life: 2.2, size: 0.05 + Math.random() * 0.07, shape: 5, glow: 1, color: ['#c79bff', '#9dffe2', '#ffb0e8'][(Math.random() * 3) | 0] });
        else if (Math.random() < 0.30) E(x, sp.y + k[1] - 0.6, zz, (Math.random() - 0.5) * 0.7, -0.4, 0, { g: 6.5, life: 1.25, size: 0.05 + Math.random() * 0.04, shape: 5, glow: 1, color: Math.random() < 0.5 ? '#ff9a3c' : '#ffd05c' });
        else E(x, sp.y + k[1] - 0.5, zz, (Math.random() - 0.5) * 0.3, -0.5, 0, { g: 3.6, life: 1.5, size: 0.035 + Math.random() * 0.045, shape: 6, color: '#8a6a4c' });
      }
    }
  }
  function hide(){ lastEnv = false; if (S) for (const k in S) S[k].hide(); if (cross) for (const q of cross) q.visible = false; }

  /* =====================================================================
     5. Pedal mine carts
     ===================================================================== */
  const CART_KITS = {
    gold_rush:  { id: 'gold_rush',  name: '골드러시 카트',     icon: '🥇', sub: '황금 밴드 · 버건디 철판',     hull: '#8e2f22', band: '#e0a92e', trim: '#e0a92e', seat: '#3a2418', jersey: '#fffdf7', accent: '#d94a24', stripe2: '#f2b631', helmet: '#f5b82e', lamp: '#ffcf6b' },
    emerald:    { id: 'emerald',    name: '에메랄드 광부',     icon: '💚', sub: '에메랄드 철판 · 구리 밴드',   hull: '#157a55', band: '#c87a3c', trim: '#c87a3c', seat: '#23302a', jersey: '#18c96c', accent: '#fde047', stripe2: '#fffdf7', helmet: '#22c55e', lamp: '#9dffe2' },
    amethyst:   { id: 'amethyst',   name: '자수정 익스프레스', icon: '🔮', sub: '자수정 보라 · 실버 밴드',     hull: '#6a35b8', band: '#c3cad6', trim: '#c3cad6', seat: '#2b1f45', jersey: '#8b5cf6', accent: '#f472b6', stripe2: '#fffdf7', helmet: '#c084fc', lamp: '#d9b8ff' },
    lava_red:   { id: 'lava_red',   name: '라바 레드',         icon: '🌋', sub: '용암 레드 · 블랙 밴드',       hull: '#d8401c', band: '#25282e', trim: '#25282e', seat: '#2a1a16', jersey: '#ff542e', accent: '#162036', stripe2: '#ffd426', helmet: '#ff4b36', lamp: '#ffb347' },
    blue_steel: { id: 'blue_steel', name: '블루 스틸',         icon: '🔩', sub: '코발트 철판 · 브라스 밴드',   hull: '#1f62b0', band: '#d3a03a', trim: '#d3a03a', seat: '#1b2436', jersey: '#00a8f0', accent: '#fffdf7', stripe2: '#fde047', helmet: '#38bdf8', lamp: '#bfe6ff' },
    black_coal: { id: 'black_coal', name: '블랙 다이아',       icon: '⚫', sub: '무광 블랙 · 오렌지 밴드',     hull: '#33363d', band: '#ef7a1f', trim: '#ef7a1f', seat: '#1a1a1e', jersey: '#2c3442', accent: '#ef7a1f', stripe2: '#fffdf7', helmet: '#f97316', lamp: '#ffb347' }
  };
  const CART_KIT_LIST = Object.values(CART_KITS);
  const getCartKit = id => CART_KITS[id] || CART_KITS.gold_rush;
  const LIFT = 0.36;

  function buildCartRig(kit, skinHex, grad, texShadow){
    const FL = window.FUNRIDE_FLUME, root = new THREE.Group(), boatGroup = new THREE.Group(); root.add(boatGroup); boatGroup.position.y = LIFT;
    const body = mat(kit.hull, 0.42, 0.35), band = mat(kit.band, 0.30, 0.72), iron = mat('#2b2f36', 0.42, 0.7), wood = mat(WOOD2);
    const H = new THREE.Group(); boatGroup.add(H);
    tub(H, body, band, 1.00, 0.54, 1.86, -0.06);
    box(0.94, 0.13, 1.98, wood, 0, -0.10, 0, H); for (const s of [-1, 1]){ box(0.12, 0.17, 2.14, iron, s * 0.34, -0.19, 0, H); cyl(0.11, 0.11, 0.10, 10, iron, s * 0.34, -0.12, 1.12, H).rotation.x = Math.PI / 2; cyl(0.11, 0.11, 0.10, 10, iron, s * 0.34, -0.12, -1.12, H).rotation.x = Math.PI / 2; }
    // rivets, tail lamps, number plate
    for (const s of [-1, 1]) for (const z of [-0.80, -0.30, 0.30, 0.80]) cyl(0.03, 0.03, 0.05, 6, band, s * 0.55, 0.40, z, H).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) cyl(0.052, 0.052, 0.06, 9, lit('#ff3b2a', 2.2), s * 0.37, 0.24, 1.02, H).rotation.x = Math.PI / 2;
    box(0.36, 0.18, 0.03, band, 0, 0.20, 1.01, H);
    // headlamp on a short mast
    cyl(0.035, 0.035, 0.40, 7, iron, 0, 0.62, -0.95, H); const lamp = cyl(0.15, 0.10, 0.18, 12, band, 0, 0.84, -0.98, H); lamp.rotation.x = -Math.PI / 2; cyl(0.145, 0.145, 0.03, 12, lit(kit.lamp, 3), 0, 0.84, -1.085, H).rotation.x = Math.PI / 2;
    const beam = halo(boatGroup, kit.lamp, 2.0, 0.45, 0, 0.84, -1.15);
    // a few nuggets and a coiled rope on the back shelf
    const nug = new THREE.MeshStandardMaterial({ color: '#ffc233', emissive: '#ff9d12', emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.7, flatShading: true }); nug.userData.soft = false;
    for (let i = 0; i < 4; i++){ const q = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085 + hash(i * 3) * 0.05, 0), nug); q.position.set(-0.28 + i * 0.13, 0.42, 0.80); H.add(q); }
    const wheels = wheelSet(boatGroup, iron, 0.215, 0.58, -0.13);
    const pilot = FL.buildSeatedPilot(kit, skinHex, THREE, grad, boatGroup);
    if (texShadow){ const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.9), new THREE.MeshBasicMaterial({ map: texShadow, transparent: true, opacity: 0.55, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.118; sh.userData.noShadow = true; root.add(sh); }
    const auraRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.32, 30), new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.60, side: THREE.DoubleSide, depthWrite: false })); auraRing.rotation.x = -Math.PI / 2; auraRing.position.y = 0.13; auraRing.visible = false; auraRing.userData.noShadow = true; root.add(auraRing);
    return { root, boatGroup, ...pilot, wheelF: wheels[0], wheelR: wheels[1], beam, auraRing, isMineCart: true, pitchSmooth: 0, wheelSpray: [], splashDrops: [], rattle: Math.random() * 6.28 };
  }
  function poseCart(m, ph, moving, curve, grade){ window.FUNRIDE_FLUME.drivePilot(m, ph, moving, curve, false, grade, THREE); }
  function createMineCart3D(kit, skinHex, grad, texShadow){
    const H = window.FUNRIDE_HUMAN, colors = H.kitColors({ jersey: kit.jersey, accent: kit.accent, stripe2: kit.stripe2, helmet: kit.helmet, skinHex });
    const rig = window.FUNRIDE_ACTOR.instance('cart_' + kit.id, () => H.dressPilot(buildCartRig(kit, skinHex, grad, texShadow), p => poseCart(p, Math.PI * 0.5, 0, 0, 0)), colors);
    rig.rattle = Math.random() * 6.28;
    return rig;
  }
  function animateMineCart3D(m, r, dt, grade, curve, now, isDuel, fever){
    const v = r.v || 0, rpm = r.rpm || 0, moving = Math.min(1, v / 2.6), B = m.boatGroup;
    poseCart(m, r.phase || 0, moving, curve, grade);
    // rail joints every 8 m knock the cart, curves lean it
    const joint = ((r.d || 0) % 8) / 8, knock = Math.exp(-joint * 14) * moving;
    B.position.y = LIFT + 0.115 + knock * 0.035 + Math.sin(now * 31 + m.rattle) * 0.005 * moving;
    B.rotation.x = -knock * 0.018; B.rotation.z += (Math.max(-0.16, Math.min(0.16, -curve * 0.40)) + Math.sin(now * 23 + m.rattle) * 0.006 * moving - B.rotation.z) * Math.min(1, dt * 8);
    if (r.laneYaw) B.rotation.z -= r.laneYaw * 0.5 * Math.min(1, dt * 8);
    m.wheelF.rotation.x -= v / 0.225 * dt; m.wheelR.rotation.x -= v / 0.225 * dt;
    if (m.beam) m.beam.material.opacity = 0.42 + 0.06 * Math.sin(now * 19 + m.rattle);
    const FX = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.FX;
    if (FX && dt > 0 && m.root.visible && m.root.position.z > -30 && m.root.position.z < 5 && moving > 0.3){
      const rate = (Math.abs(curve) > 0.05 ? 12 : 3) + (rpm > 95 ? 12 : 0) + (r.laneYaw ? 34 : 0) + (fever ? 22 : 0) + (grade < -3 ? 14 : 0);
      if (Math.random() < rate * dt) FX.sparks(m.root, (Math.random() < 0.5 ? -1 : 1) * 0.42, 0.02, 0.75, 3, ['#ffcf5c', '#ff8a2a', '#fff2b8']);
    }
    if (m.auraRing){
      const on = !!((r.me && (rpm >= 95 || fever)) || isDuel); m.auraRing.visible = on;
      if (on){ const p = 1 + Math.sin(now * 13) * 0.06; m.auraRing.scale.set(p, p, 1); m.auraRing.material.color.set(isDuel ? '#f43f5e' : (fever ? '#ec4899' : '#facc15')); }
    }
  }

  window.FUNRIDE_MINE = { CART_KITS, CART_KIT_LIST, getCartKit, createMineCart3D, animateMineCart3D, makePools, look, update, hide, zoneOf, ceil, gearMesh, mat, lit, box, cyl, halo, haloTex, glowMat, grid, ensure };
})();
