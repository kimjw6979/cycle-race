/* =========================================================================
   FUN-RIDE 3D (펀라) — Event Game: Steampunk Clock Tower 10km (clock_tower.js v28)
   Uphill-only course: boiler room -> copper pipe spiral -> pendulum & gear
   bridge -> mainspring ramp -> out through the glass dial into the night sky.
   Needs mine_race.js (FUNRIDE_STRIP ribbons and the shared metal helpers).
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX, ST = window.FUNRIDE_STRIP, MN = window.FUNRIDE_MINE;
  if (!GFX || !ST || !MN) return;
  const { Strip, stripMaterial, COMMON, lerp, sstep, hash } = ST, { mat, lit, box, cyl, halo, glowMat, gearMesh, grid, ensure } = MN;
  const DIAL = 9000, Z1 = 2000, Z2 = 5000, Z3 = 7500, TOP = 10000;

  /* ---- layout: distance, half width, height, floor level, lamp position, zone ---- */
  const KEYS = [
    [-40, 11.5, 9.6, -0.30, 10.9, 0], [1940, 11.5, 9.6, -0.30, 10.9, 0],
    [2080, 13.5, 15.5, -0.55, 12.8, 1], [4920, 13.5, 15.5, -0.55, 12.8, 1],
    [5090, 31.0, 42.0, -24.0, 5.35, 2], [7400, 31.0, 42.0, -24.0, 5.35, 2],
    [7540, 9.8, 12.5, -0.35, 9.2, 3], [9000, 9.8, 12.5, -0.35, 9.2, 3]
  ];
  const _k = new Float32Array(5);
  function keyAt(d){
    let i = 0; while (i < KEYS.length - 2 && d > KEYS[i + 1][0]) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = sstep((d - A[0]) / (B[0] - A[0]));
    for (let q = 0; q < 5; q++) _k[q] = lerp(A[q + 1], B[q + 1], t);
    return _k;
  }
  const zoneOf = d => d < Z1 ? 'boiler' : d < Z2 ? 'pipe' : d < Z3 ? 'gear' : d < DIAL ? 'spring' : 'sky';
  const TC = 27;
  function wallProfile(d, o, info){
    const k = keyAt(d), w = k[0], h = k[1], f = k[2], deep = f < -3, pt = (c, x, y) => { o[c * 2] = x; o[c * 2 + 1] = y; };
    const side = (s, a, b, c, e) => { pt(a, s * 5.0, deep ? f : -0.12); pt(b, s * (deep ? 9 : 5.45), f); pt(c, s * lerp(5.45, w, 0.5), f); pt(e, s * w, f); };
    side(-1, 0, 1, 2, 3); side(1, 26, 25, 24, 23);
    for (let i = 0; i < 19; i++){ const a = (i + 0.5) / 19 * Math.PI, c = -Math.cos(a), s = Math.sin(a); pt(4 + i, Math.sign(c) * Math.pow(Math.abs(c), 0.50) * w, f + Math.pow(s, 0.70) * (h - f)); }
    info[0] = w; info[1] = k[3]; info[2] = k[4];
  }
  const ZW = `float z = vS.z; float z0 = 1.0 - smoothstep( 0.1, 0.9, z ), z1 = smoothstep( 0.1, 0.9, z ) * ( 1.0 - smoothstep( 1.1, 1.9, z ) ), z2 = smoothstep( 1.1, 1.9, z ) * ( 1.0 - smoothstep( 2.1, 2.9, z ) ), z3 = smoothstep( 2.1, 2.9, z ) * ( 1.0 - smoothstep( 3.1, 3.9, z ) ), z4 = smoothstep( 3.1, 3.9, z );
      float day = z4;
      float L = cel( lamps( mix( 0.120, 0.070, z1 ), 2.9 ) * 1.10 );
      float fk = floor( vI.z / 32.0 ), furnace = 0.0;
      for ( int i = -1; i <= 1; i++ ){ float k = fk + float( i ); for ( int s = 0; s < 2; s++ ){ vec3 q = vec3( vI.x - ( float( s ) * 2.0 - 1.0 ) * 6.4, vI.y - 1.5, vI.z - ( k * 32.0 + float( s ) * 16.0 ) ); furnace += ( 0.9 + 0.1 * sin( uTime * 9.0 + k * 4.0 ) ) / ( 1.0 + dot( q, q ) * 0.085 ); } }
      vec3 light = vec3( 0.185, 0.145, 0.150 ) * z0 + vec3( 0.235, 0.190, 0.190 ) * z1 + vec3( 0.240, 0.215, 0.285 ) * z2 + vec3( 0.185, 0.135, 0.145 ) * z3
        + vec3( 1.00, 0.60, 0.24 ) * L * ( z0 * 1.5 + z1 * 2.3 + z2 * 1.6 + z3 * 2.0 ) + vec3( 1.0, 0.36, 0.08 ) * cel( furnace * 0.95 ) * z0 * 2.3
        + vec3( 1.0, 0.30, 0.05 ) * uPulse * z3 * 1.7;`;

  const wallMat = stripMaterial(`
    void main(){ ${ZW}
      float d = vI.z, s = vS.x; vec2 uv = vec2( d, s );
      vec3 N = facet(); float fac = 0.72 + 0.40 * abs( dot( N, normalize( vec3( 0.55, 0.60, 0.58 ) ) ) );
      // riveted iron plates 4 x 2.4 m
      vec2 pq = vec2( d / 4.0 + 0.5 * mod( floor( s / 2.4 ), 2.0 ), s / 2.4 ), pf = fract( pq ), pid = floor( pq );
      float seam = 1.0 - bandAA( pf.x, 0.018, 0.982 ) * bandAA( pf.y, 0.030, 0.970 );
      vec2 rv = vec2( fract( pf.x * 10.0 ) - 0.5, ( pf.y < 0.5 ? pf.y : 1.0 - pf.y ) * 2.4 - 0.17 ); float riv = smoothstep( 0.055, 0.035, length( rv * vec2( 0.40, 1.0 ) ) ) * ( 1.0 - smoothstep( 14.0, 34.0, vDist ) );
      float tone = h1( pid.x * 3.1 + pid.y * 7.7 ), rust = nz( uv * 0.075 ).r;
      vec3 iron = mix( vec3( 0.155, 0.150, 0.165 ), vec3( 0.225, 0.212, 0.220 ), tone ); iron = mix( iron, vec3( 0.300, 0.155, 0.085 ), smoothstep( 0.52, 0.58, rust ) * 0.75 );
      // brick in the boiler room, brass ribs, tall windows in the gear hall
      vec2 bq = vec2( d / 0.84 + 0.5 * mod( floor( s / 0.36 ), 2.0 ), s / 0.36 ), bf = fract( bq ); float mort = bandAA( bf.x, 0.05, 0.95 ) * bandAA( bf.y, 0.10, 0.90 );
      float bfar = smoothstep( 18.0, 46.0, vDist );
      vec3 brick = mix( vec3( 0.085, 0.060, 0.055 ), vec3( 0.330, 0.145, 0.098 ) * ( 0.70 + 0.55 * h1( floor( bq.x ) * 1.7 + floor( bq.y ) * 9.3 ) ), mix( mort, 0.82, bfar ) );
      vec3 c = mix( iron * ( 1.0 - seam * 0.72 ) + riv * 0.20, brick, z0 * step( 0.1, vI.y ) * 0.92 );
      float rib = bandAA( fract( d / 16.0 ), 0.455, 0.545 ), ribE = rib - bandAA( fract( d / 16.0 ), 0.468, 0.532 );
      vec3 brass = vec3( 0.720, 0.445, 0.140 ) * ( 0.74 + 0.40 * step( 0.5, fract( s * 0.5 + tone ) ) );
      c = mix( c, brass * ( 1.0 - ribE * 0.55 ), rib * ( z1 + z2 + z3 ) * 0.95 );
      float band = bandAA( vI.y, 3.9, 4.5 ); c = mix( c, brass * 0.9, band * ( z3 + z1 * 0.6 ) * ( 1.0 - z2 ) );
      // moonlit lancet windows high up in the gear hall
      float wq = fract( d / 16.0 ) - 0.0, wx = abs( fract( d / 16.0 + 0.5 ) - 0.5 ) * 16.0, hh = vI.y; float win = z2 * step( hh, 21.0 - wx * wx * 0.9 ) * step( 5.0, hh ) * step( wx, 2.5 ) * step( 16.0, abs( vI.x ) );
      float mull = bandAA( fract( wx / 1.25 ), 0.08, 0.92 ) * bandAA( fract( hh / 2.2 ), 0.05, 0.95 );
      c *= fac;
      vec3 col = c * light; col = mix( col, mix( vec3( 0.05, 0.05, 0.08 ), vec3( 0.42, 0.56, 0.95 ) * ( 0.75 + 0.35 * step( 0.5, nz( vec2( d, hh ) * 0.03 ).r ) ), mull ), win );
      float abyss = z2 * smoothstep( -3.0, -20.0, vI.y ); col = mix( col, vec3( 0.30, 0.115, 0.040 ), abyss * 0.75 );
      gl_FragColor = finish( col, win * 0.6 );
    }`);

  const deckMat = stripMaterial(`
    void main(){ ${ZW}
      float x = vI.x, d = vI.z, far = smoothstep( 16.0, 52.0, vDist ), up = step( 0.10, vI.y ) + step( vI.y, -0.02 );
      vec3 brass = vec3( 0.760, 0.480, 0.150 ), iron = vec3( 0.205, 0.200, 0.215 ), copper = vec3( 0.560, 0.265, 0.135 );
      // boiler room: steel grating over the fires
      vec2 g = vec2( x / 0.34, d / 0.34 ); float bars = 1.0 - bandAA( fract( g.x ), 0.18, 0.82 ) * bandAA( fract( g.y ), 0.30, 0.70 ); bars = mix( bars, 0.62, far );
      float frame = 1.0 - bandAA( fract( d / 4.0 ), 0.025, 0.975 ) * bandAA( fract( ( x + 4.8 ) / 2.4 ), 0.03, 0.97 );
      vec3 under = mix( vec3( 0.20, 0.045, 0.015 ), vec3( 1.25, 0.42, 0.07 ), smoothstep( 0.46, 0.60, nz( vec2( x * 0.06, d * 0.05 + uTime * 0.03 ) ).r ) );
      vec3 A = mix( under / max( light, vec3( 0.25 ) ), iron * 1.15, max( bars, frame ) );
      // pipe spiral: copper plates with a brass centre line
      float pl = bandAA( fract( d / 3.2 ), 0.014, 0.986 ) * bandAA( fract( ( x + 4.8 ) / 3.2 ), 0.016, 0.984 ), pt = h1( floor( d / 3.2 ) * 3.7 + floor( ( x + 4.8 ) / 3.2 ) * 1.9 );
      vec2 rq = vec2( abs( fract( d / 3.2 ) - 0.5 ) * 3.2, abs( fract( ( x + 4.8 ) / 3.2 ) - 0.5 ) * 3.2 ); float riv = smoothstep( 0.10, 0.07, length( vec2( rq.x - 1.38, rq.y - 1.38 ) ) ) * ( 1.0 - far );
      vec3 B = copper * ( 0.74 + 0.34 * pt ) * ( 0.45 + 0.55 * pl ) + riv * 0.25; B = mix( B, brass * 0.95, bandAA( abs( x ), 0.0, 0.11 ) * step( fract( d / 6.4 ), 0.55 ) );
      // gear bridge: brass planks and dark slots
      float sl = fract( d / 1.6 ), slot = 1.0 - bandAA( sl, 0.05, 0.95 ); vec3 C = mix( brass * ( 0.55 + 0.30 * h1( floor( d / 1.6 ) * 2.3 ) ), vec3( 0.05, 0.035, 0.03 ), slot * ( 1.0 - far * 0.6 ) );
      float ring = abs( length( vec2( x, ( fract( d / 32.0 ) - 0.5 ) * 32.0 ) ) - 3.6 ); C = mix( C, brass * 1.25, smoothstep( 0.20, 0.14, ring ) );
      // spring ramp: cleats and warning chevrons that march uphill
      float cl = bandAA( fract( d / 0.8 ), 0.06, 0.34 ); vec3 D = mix( iron * 0.92, brass * 0.72, mix( cl, 0.28, far ) );
      float ch = step( 0.5, fract( ( d - abs( x ) * 0.9 ) / 3.2 - uTime * 0.55 ) ) * bandAA( abs( x ), 3.55, 4.55 ); D = mix( D, vec3( 0.95, 0.42, 0.05 ) * ( 0.55 + uPulse * 0.55 ) / max( light, vec3( 0.55 ) ), ch );
      // dial terrace: ivory and navy marble with gold inlay
      float chk = mod( floor( d / 2.4 ) + floor( ( x + 4.8 ) / 2.4 ), 2.0 ); vec3 E = mix( vec3( 0.145, 0.190, 0.340 ), vec3( 0.640, 0.640, 0.700 ), mix( chk, 0.45, far * 0.8 ) ); E = mix( E, vec3( 1.15, 0.78, 0.26 ), 1.0 - bandAA( abs( x ), 0.0, 4.20 ) * ( 1.0 - bandAA( abs( x ), 3.96, 4.12 ) ) );
      vec3 c = A * z0 + B * z1 + C * z2 + D * z3 + E * z4; c = mix( c, mix( brass, vec3( 1.0, 0.74, 0.28 ), z4 ) * 0.85, clamp( up, 0.0, 1.0 ) );
      vec3 lt = mix( light, vec3( 0.62, 0.70, 1.02 ) + vec3( 1.0, 0.62, 0.22 ) * L * 1.5, z4 );
      gl_FragColor = finish( c * lt, 0.0 );
    }`);

  const pipeMat = stripMaterial(`
    void main(){ ${ZW}
      float d = vI.z, a = vS.x; vec3 N = facet(); if ( dot( N, cameraPosition - vW ) < 0.0 ) N = -N;
      float id = floor( vI.w + 0.5 ), up = N.y * 0.5 + 0.5;
      vec3 cu = mix( vec3( 0.640, 0.300, 0.150 ), vec3( 0.720, 0.455, 0.150 ), step( 0.5, h1( id * 3.3 ) ) );
      float ver = smoothstep( 0.55, 0.61, nz( vec2( d * 0.035, id * 0.13 + a * 0.03 ) ).r ); cu = mix( cu, vec3( 0.200, 0.440, 0.360 ), ver * 0.72 );
      float fl = bandAA( fract( d / 8.0 ), 0.465, 0.535 ); cu = mix( cu, vec3( 0.80, 0.55, 0.20 ), fl );
      float e = 1.0 - bandAA( fract( d / 8.0 ), 0.455, 0.545 ) + bandAA( fract( d / 8.0 ), 0.465, 0.535 ); cu *= mix( 0.45, 1.0, clamp( e, 0.0, 1.0 ) );
      float sh = smoothstep( 0.24, 0.30, up ) * 0.42 + smoothstep( 0.62, 0.68, up ) * 0.50, sp = smoothstep( 0.90, 0.93, up );
      vec3 c = cu * ( 0.42 + sh ) * light * 1.25 + vec3( 1.0, 0.78, 0.45 ) * sp * ( 0.10 + L * 0.55 );
      gl_FragColor = finish( c, 0.0 );
    }`);
  const cloudMat = stripMaterial(`
    void main(){
      vec2 p = vec2( vI.x, vS.w ); float t = uTime * 0.6;
      float a = nz( vec2( p.x, p.y + t ) * 0.0062 ).r, b = nz( vec2( p.x - t, p.y ) * 0.017 + 0.3 ).b, k = a * 0.66 + b * 0.40;
      vec3 lo = vec3( 0.050, 0.075, 0.190 ), mi = vec3( 0.125, 0.175, 0.370 ), hi = vec3( 0.360, 0.440, 0.700 ), tp = vec3( 0.720, 0.780, 0.980 );
      vec3 c = mix( lo, mi, smoothstep( 0.445, 0.455, k ) ); c = mix( c, hi, smoothstep( 0.515, 0.525, k ) ); c = mix( c, tp, smoothstep( 0.585, 0.595, k ) );
      c += vec3( 1.0, 0.55, 0.20 ) * 0.34 * smoothstep( 34.0, 4.0, abs( vI.x ) ) * step( 0.5, k );
      gl_FragColor = finish( c, 0.0 );
    }`);
  const railMat = stripMaterial(`
    void main(){ ${ZW} vec3 c = vec3( 0.80, 0.53, 0.18 ) * ( 0.62 + 0.5 * step( 0.5, fract( vI.y * 9.0 ) ) ); gl_FragColor = finish( c * mix( light + 0.25, vec3( 0.75, 0.80, 1.05 ), z4 ), 0.0 ); }`);

  /* ---- pipes that run along the walls ---- */
  const PIPES = [[-1, 1.55, 1.9, 0.85], [-1, 1.9, 4.9, 1.30], [-1, 1.15, 7.6, 0.55], [1, 1.35, 1.5, 0.65], [1, 1.75, 4.2, 1.10], [1, 1.2, 6.9, 0.70], [-1, 7.4, -1.6, 0.48], [1, 7.0, -1.5, 0.62]];   // side, gap to wall, height (negative: from ceiling), radius
  const PN = 11, pipeGroups = PIPES.map((_, i) => [i * PN, i * PN + PN - 1]);
  function pipeProfile(d, o, info){
    const k = keyAt(d), w = k[0], top = k[1], grow = Math.min(1, Math.max(0.001, (d + 40) / 20)) * (1 - sstep((d - 4880) / 130));
    PIPES.forEach(([s, gap, h, r], i) => { const cx = s * (w - gap), cy = h < 0 ? top + h : h + (w > 12.5 ? h * 0.35 : 0), R = Math.max(0.01, r * grow); for (let q = 0; q < PN; q++){ const a = q / (PN - 1) * Math.PI * 2, c = (i * PN + q) * 2; o[c] = cx + Math.cos(a) * R; o[c + 1] = cy + Math.sin(a) * R; } });
    info[0] = 1; info[1] = k[3]; info[2] = k[4];
  }
  const zOf = d => d >= DIAL ? 4 : keyAt(d)[4], lamp = d => d >= DIAL ? 5.0 : keyAt(d)[3];
  const deckProf = (d, o, info) => { const e = d >= Z2 - 60 ? -0.85 : -0.14; [-5.08, e, -5.08, 0.15, -4.84, 0.15, -4.84, 0, 4.84, 0, 4.84, 0.15, 5.08, 0.15, 5.08, e].forEach((v, i) => { o[i] = v; }); info[0] = 5; info[1] = lamp(d); info[2] = zOf(d); };
  const railProf = (d, o, info) => { let q = 0; for (const s of [-1, 1]) for (const h of [1.18, 0.66]){ o[q++] = s * 5.0; o[q++] = h; o[q++] = s * 5.0; o[q++] = h + 0.085; } info[0] = 5; info[1] = lamp(d); info[2] = zOf(d); };
  const cloudProf = (d, o, info) => { const X = [-330, -190, -110, -60, -28, -8, 8, 28, 60, 110, 190, 330]; X.forEach((x, i) => { o[i * 2] = x; o[i * 2 + 1] = -15 + Math.sin(d * 0.03 + x * 0.05) * 1.6 + Math.abs(x) * 0.018; }); info[0] = 330; info[1] = 5; info[2] = 4; };

  let S = null, moon = null, stars = null;
  function build(scene){
    if (S) return;
    S = { wall: new Strip(TC, [[0, TC - 1]], wallMat), deck: new Strip(8, [[0, 7]], deckMat), pipe: new Strip(PIPES.length * PN, pipeGroups, pipeMat), rail: new Strip(8, [[0, 1], [2, 3], [4, 5], [6, 7]], railMat), cloud: new Strip(12, [[0, 11]], cloudMat) };
    for (const k in S) scene.add(S[k].mesh);
    // full moon with painted seas
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R = 200;
    const gr = g.createRadialGradient(256, 256, R * 0.9, 256, 256, 256); gr.addColorStop(0, 'rgba(255,240,200,.60)'); gr.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(256, 256, R, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(214,190,150,.72)'; for (const [x, y, r] of [[190, 190, 62], [265, 165, 38], [330, 230, 50], [215, 300, 44], [300, 335, 66], [160, 260, 24], [370, 310, 20]]){ g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = 'rgba(120,120,170,.22)'; g.beginPath(); g.arc(330, 300, R, 0, 7); g.arc(270, 262, R, 0, 7, true); g.fill('evenodd'); g.restore();
    moon = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); moon.renderOrder = -5; moon.userData.noShadow = true; moon.visible = false; scene.add(moon);
  }

  /* =====================================================================
     Props
     ===================================================================== */
  const BRASS = '#c8922e', COPPER = '#b35a2c', IRON = '#3a3d45', DARK = '#24252b';
  const mB = () => mat(BRASS, 0.32, 0.75), mC = () => mat(COPPER, 0.34, 0.70), mI = () => mat(IRON, 0.48, 0.65), mD = () => mat(DARK, 0.6, 0.4);
  const torus = (R, r, m, x, y, z, p, arc) => { const q = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 30, arc || Math.PI * 2), m); q.position.set(x || 0, y || 0, z || 0); if (p) p.add(q); return q; };

  function createBoiler(){
    const g = new THREE.Group(), iron = mI(), brass = mB(), cop = mC(), dark = mD(), fire = lit('#ff7a1c', 2.8), core = lit('#ffd25c', 3);
    const B = cyl(2.35, 2.35, 5.2, 22, iron, -1.3, 2.35, 0, g); B.rotation.z = Math.PI / 2;
    for (const x of [-3.5, -1.6, 0.3, 1.25]) torus(2.38, 0.11, brass, x, 2.35, 0, g).rotation.y = Math.PI / 2;
    const face = cyl(2.25, 2.25, 0.16, 22, dark, 1.38, 2.35, 0, g); face.rotation.z = Math.PI / 2;
    const door = cyl(1.02, 1.02, 0.16, 18, fire, 1.48, 1.55, 0, g); door.rotation.z = Math.PI / 2; const c2 = cyl(0.58, 0.58, 0.18, 14, core, 1.50, 1.45, 0, g); c2.rotation.z = Math.PI / 2;
    torus(1.06, 0.13, brass, 1.52, 1.55, 0, g).rotation.y = Math.PI / 2; for (let i = -2; i <= 2; i++) box(0.10, 2.0, 0.09, dark, 1.60, 1.55, i * 0.36, g);
    gauge(g, 1.58, 3.55, -0.72, 0.42, 0.6); gauge(g, 1.58, 3.55, 0.72, 0.42, -0.9);
    const st = cyl(0.62, 0.74, 8, 14, cop, -2.3, 7.4, 0, g); void st; for (const y of [5.2, 7.4]) torus(0.72, 0.12, brass, -2.3, y, 0, g).rotation.x = Math.PI / 2;
    const pg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.4, 4.5, 1.2], [0.6, 5.8, 1.3], [1.6, 6.5, 2.2], [1.8, 6.6, 4.4]].map(p => new THREE.Vector3(...p))), 18, 0.27, 9), cop); g.add(pg);
    box(5.4, 0.5, 3.4, dark, -1.2, 0.05, 0, g); halo(g, '#ff7a24', 7.5, 0.55, 2.0, 1.5, 0.9); halo(g, '#ff7a24', 9, 0.20, 2.6, 0.6, 2.2);
    g.userData = { exemptOcc: true };
    return g;
  }
  function gauge(p, x, y, z, r, ang){
    const brass = mB(), ivory = mat('#f6ecd2', 0.7), red = mat('#d3341c', 0.5), dark = mD();
    const f = cyl(r, r, 0.10, 20, ivory, x, y, z, p); f.rotation.z = Math.PI / 2; torus(r, r * 0.13, brass, x + 0.05, y, z, p).rotation.y = Math.PI / 2;
    for (let i = 0; i < 9; i++){ const a = -2.2 + i * 0.55, q = box(0.03, r * 0.20, r * 0.07, i > 6 ? red : dark, x + 0.07, y + Math.cos(a) * r * 0.76, z + Math.sin(a) * r * 0.76, p); q.rotation.x = a; }
    const N = new THREE.Group(); N.position.set(x + 0.09, y, z); N.rotation.x = ang; p.add(N); box(0.03, r * 0.78, r * 0.08, red, 0, r * 0.28, 0, N); cyl(r * 0.11, r * 0.11, 0.05, 8, dark, 0, 0, 0, N).rotation.z = Math.PI / 2;
    return N;
  }
  function createGaugeStand(){
    const g = new THREE.Group(); const cop = mC(), brass = mB();
    cyl(0.20, 0.26, 3.0, 10, cop, 0, 1.3, 0, g); torus(0.27, 0.08, brass, 0, 0.4, 0, g).rotation.x = Math.PI / 2; torus(0.25, 0.08, brass, 0, 2.3, 0, g).rotation.x = Math.PI / 2;
    const needle = gauge(g, 0.14, 3.85, 0, 1.12, 0); const back = cyl(1.20, 1.20, 0.22, 20, mD(), -0.02, 3.85, 0, g); back.rotation.z = Math.PI / 2;
    halo(g, '#ffb659', 3.4, 0.30, 0.3, 3.85, 0.3);
    g.userData = { needle, exemptOcc: true };
    return g;
  }
  function createValve(){
    const g = new THREE.Group(), cop = mC(), brass = mB(), red = mat('#c42e1a', 0.4, 0.3), iron = mI();
    cyl(0.62, 0.62, 3.1, 14, cop, 0.3, 1.1, 0, g); torus(0.66, 0.14, brass, 0.3, 0.3, 0, g).rotation.x = Math.PI / 2; torus(0.66, 0.14, brass, 0.3, 2.35, 0, g).rotation.x = Math.PI / 2;
    const n = cyl(0.25, 0.36, 1.2, 12, brass, -0.35, 2.0, 0, g); n.rotation.z = 1.15; cyl(0.34, 0.34, 0.12, 12, iron, -0.92, 2.25, 0, g).rotation.z = 1.15;
    const W = new THREE.Group(); W.position.set(0.3, 3.15, 0); g.add(W); torus(0.72, 0.10, red, 0, 0, 0, W).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) box(1.40, 0.08, 0.10, red, 0, 0, 0, W).rotation.y = i * Math.PI / 3; cyl(0.08, 0.08, 0.7, 8, brass, 0, -0.25, 0, W);
    cyl(0.14, 0.14, 0.2, 10, lit('#ff8a1c', 3), 0.3, 1.5, -0.68, g).rotation.x = Math.PI / 2;
    g.userData = { wheel: W, exemptOcc: true };
    return g;
  }
  function createPipeRing(){
    const g = new THREE.Group(), cop = mC(), brass = mB();
    const a = torus(9.6, 0.95, cop, 0, 0.2, 0, g, Math.PI); a.scale.y = 1.28; const b = torus(11.6, 0.42, brass, 0, 0.2, 0.9, g, Math.PI); b.scale.y = 1.16;
    for (const s of [0.16, 0.33, 0.5, 0.67, 0.84]){ const t = s * Math.PI, q = cyl(1.16, 1.16, 0.55, 14, brass, Math.cos(t) * 9.6, 0.2 + Math.sin(t) * 9.6 * 1.28, 0, g); q.rotation.z = Math.atan2(Math.cos(t) * 1.28, -Math.sin(t)) - Math.PI / 2; }
    g.userData = { exemptOcc: true };
    return g;
  }
  function createLamp(post){
    const g = new THREE.Group(), brass = mB(), iron = mI(), glass = lit('#ffb648', 3);
    if (post){ cyl(0.10, 0.15, 2.9, 9, brass, 0, 1.35, 0, g); torus(0.16, 0.05, iron, 0, 0.5, 0, g).rotation.x = Math.PI / 2; }
    else { box(0.14, 0.9, 0.34, iron, 0.10, 2.9, 0, g); const arm = cyl(0.05, 0.05, 0.62, 7, brass, 0.38, 3.1, 0, g); arm.rotation.z = 1.2; }
    const x = post ? 0 : 0.66; const s = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), glass); s.position.set(x, 2.98, 0); g.add(s); torus(0.27, 0.035, brass, x, 2.98, 0, g); torus(0.27, 0.035, brass, x, 2.98, 0, g).rotation.y = Math.PI / 2; cyl(0.06, 0.22, 0.16, 9, brass, x, 3.27, 0, g);
    halo(g, '#ffa23c', 2.9, 0.58, x, 2.98, 0.3);
    g.userData = { exemptOcc: true };
    return g;
  }
  // Pendulum hung from a gantry: the bob sweeps across the track four metres up
  function createPendulum(){
    const g = new THREE.Group(), brass = mB(), iron = mI(), gold = new THREE.MeshStandardMaterial({ color: '#ffc24a', emissive: '#c8741a', emissiveIntensity: 0.25, roughness: 0.16, metalness: 0.85 });
    for (const s of [-1, 1]){ const p = box(0.7, 26, 0.9, iron, s * 9.4, 4.5, 0, g); p.rotation.z = s * 0.05; for (const y of [2, 8, 14]) box(0.95, 0.3, 1.1, brass, s * (9.9 - y * 0.05), y, 0, g); }
    box(20, 1.1, 1.2, iron, 0, 17.2, 0, g); box(17, 0.3, 1.35, brass, 0, 16.5, 0, g);
    const P = new THREE.Group(); P.position.set(0, 16.4, 0); g.add(P);
    cyl(0.14, 0.14, 10.2, 9, brass, 0, -5.1, 0, P); cyl(0.5, 0.5, 1.0, 14, brass, 0, 0, 0, P).rotation.x = Math.PI / 2;
    const bob = cyl(1.95, 1.95, 0.55, 30, gold, 0, -10.4, 0, P); bob.rotation.x = Math.PI / 2; torus(1.95, 0.17, brass, 0, -10.4, 0, P); torus(1.15, 0.10, iron, 0, -10.4, 0.28, P); cyl(0.38, 0.38, 0.75, 12, iron, 0, -10.4, 0, P).rotation.x = Math.PI / 2;
    halo(P, '#ffb23e', 7.0, 0.26, 0, -10.4, 0.6);
    g.userData = { arm: P, exemptOcc: true };
    return g;
  }
  function createFloorGear(v){
    const g = new THREE.Group(), w = gearMesh(v ? 10.5 : 14.5, v ? 26 : 34, 0.9, v ? mC() : mB(), 6), T = new THREE.Group(); T.rotation.x = Math.PI / 2; T.add(w); g.add(T);
    cyl(1.6, 2.1, 20, 14, mI(), 0, -10.5, 0, g); g.userData = { rot: w, exemptOcc: true };
    return g;
  }
  function createWallGear(v){
    const g = new THREE.Group(), w = gearMesh([8.5, 5.8, 4.2][v % 3], [28, 20, 15][v % 3], 1.0, [mB(), mC(), mat('#6a6f7a', 0.4, 0.75)][v % 3], 5 + v % 2), T = new THREE.Group(); T.rotation.y = Math.PI / 2; T.add(w); g.add(T);
    const ax = cyl(0.55, 0.55, 16, 12, mI(), -8, 0, 0, g); ax.rotation.z = Math.PI / 2; g.userData = { rot: w, teeth: [28, 20, 15][v % 3], exemptOcc: true };
    return g;
  }
  // Wound mainspring in a brass barrel
  function createMainspring(){
    const g = new THREE.Group(), brass = mB(), steel = mat('#8fa4c4', 0.22, 0.85), dark = mD(), pts = [];
    for (let i = 0; i <= 150; i++){ const t = i / 150, a = t * Math.PI * 2 * 5.5, r = 0.45 + t * 2.35; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
    const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 190, 0.13, 5), steel); sp.scale.z = 3.2; const W = new THREE.Group(); W.add(sp); cyl(0.48, 0.48, 1.3, 14, brass, 0, 0, 0, W).rotation.x = Math.PI / 2; box(0.95, 0.20, 1.42, dark, 0, 0, 0, W);
    const T = new THREE.Group(); T.rotation.y = Math.PI / 2; T.position.y = 3.3; T.add(W); g.add(T);
    const r1 = torus(3.10, 0.26, brass, 0, 3.3, 0, g); r1.rotation.y = Math.PI / 2; const back = cyl(3.05, 3.05, 0.22, 30, dark, -0.62, 3.3, 0, g); back.rotation.z = Math.PI / 2;
    for (let i = 0; i < 10; i++){ const a = i / 10 * 6.283; const q = cyl(0.13, 0.13, 0.5, 8, brass, 0.16, 3.3 + Math.cos(a) * 3.1, Math.sin(a) * 3.1, g); q.rotation.z = Math.PI / 2; }
    box(1.5, 0.7, 4.0, mI(), -0.2, 0.1, 0, g);
    g.userData = { coil: W, exemptOcc: true };
    return g;
  }
  function createCoilPost(){
    const g = new THREE.Group(), steel = mat('#9fb0cb', 0.24, 0.85), brass = mB(), pts = []; for (let i = 0; i <= 110; i++){ const t = i / 110, a = t * Math.PI * 2 * 9; pts.push(new THREE.Vector3(Math.cos(a) * 0.52, t * 4.6, Math.sin(a) * 0.52)); }
    const c = new THREE.Group(); c.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 170, 0.095, 6), steel)); g.add(c); cyl(0.16, 0.16, 5.4, 9, brass, 0, 2.6, 0, g); cyl(0.78, 0.86, 0.3, 14, brass, 0, 0.05, 0, g);
    g.userData = { coil: c, exemptOcc: true };
    return g;
  }
  function createWarnLight(){
    const g = new THREE.Group(); box(0.34, 0.5, 0.34, mD(), 0, 4.15, 0, g); box(0.12, 4.2, 0.12, mI(), 0, 2.0, 0, g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 9), lit('#ff6a12', 3)); s.position.y = 4.55; g.add(s);
    const h = halo(g, '#ff5a10', 5.2, 0.8, 0, 4.55, 0.3); g.userData = { glow: h, exemptOcc: true };
    return g;
  }

  /* ---- the great glass dial ---- */
  const DR = 15.5, DY = 8.6;
  function createDial(){
    const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    const rg = x.createRadialGradient(512, 512, 40, 512, 512, 512); rg.addColorStop(0, '#fff6d6'); rg.addColorStop(0.55, '#ffdf9a'); rg.addColorStop(1, '#f0a848'); x.fillStyle = rg; x.fillRect(0, 0, 1024, 1024);
    x.strokeStyle = 'rgba(96,56,20,.55)'; x.lineWidth = 5; for (let i = 0; i < 12; i++){ const a = (i + 0.5) / 12 * 6.283; x.beginPath(); x.moveTo(512 + Math.cos(a) * 90, 512 + Math.sin(a) * 90); x.lineTo(512 + Math.cos(a) * 350, 512 + Math.sin(a) * 350); x.stroke(); } for (const r of [90, 220, 350, 462]){ x.beginPath(); x.arc(512, 512, r, 0, 7); x.stroke(); }
    x.strokeStyle = '#2c1a0c'; for (let i = 0; i < 60; i++){ const a = i / 60 * 6.283; x.lineWidth = i % 5 ? 5 : 15; x.beginPath(); x.moveTo(512 + Math.cos(a) * 468, 512 + Math.sin(a) * 468); x.lineTo(512 + Math.cos(a) * 500, 512 + Math.sin(a) * 500); x.stroke(); }
    x.fillStyle = '#2c1a0c'; x.font = '900 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i / 12 * 6.283; x.save(); x.translate(512 + Math.sin(a) * 406, 512 - Math.cos(a) * 406); x.rotate(a); x.fillText(t, 0, 0); x.restore(); });
    const s = new THREE.Shape(); s.absarc(0, 0, DR, 0, Math.PI * 2, false);
    // broken-glass opening around the track
    const hole = new THREE.Path(), by = -DY - 0.1, H = [[-5.9, by], [-6.3, by + 2.2], [-5.4, by + 3.6], [-6.0, by + 5.3], [-4.5, by + 6.2], [-3.7, by + 8.0], [-2.1, by + 7.4], [-0.6, by + 8.9], [0.9, by + 7.6], [2.4, by + 8.3], [3.6, by + 6.9], [5.1, by + 6.5], [5.6, by + 4.7], [6.4, by + 3.2], [5.8, by + 1.6], [5.9, by]];
    H.forEach(([a, b], i) => i ? hole.lineTo(a, b) : hole.moveTo(a, b)); hole.closePath(); s.holes.push(hole);
    const geo = new THREE.ShapeGeometry(s, 48), P = geo.attributes.position, UV = geo.attributes.uv; for (let i = 0; i < P.count; i++) UV.setXY(i, 0.5 + P.getX(i) / (2 * DR), 0.5 + P.getY(i) / (2 * DR));
    const face = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide, transparent: true, opacity: 0.94 })); face.position.y = DY; face.userData.noShadow = true; g.add(face);
    torus(DR + 0.5, 0.8, mB(), 0, DY, 0, g); const iron = mD(), brass = mB();
    const M = new THREE.Group(), Hh = new THREE.Group(); M.position.set(0, DY, 0.5); Hh.position.set(0, DY, 0.35); g.add(M, Hh);
    const hand = (p, L, w) => { box(w, L, 0.16, iron, 0, L * 0.46, 0, p); const t = new THREE.Mesh(new THREE.ConeGeometry(w * 1.5, L * 0.16, 4), iron); t.position.y = L * 0.99; t.scale.z = 0.3; p.add(t); const r = torus(w * 1.5, w * 0.32, brass, 0, L * 0.70, 0, p); void r; }; hand(M, 12.0, 0.42); hand(Hh, 8.0, 0.62); cyl(0.85, 0.85, 0.5, 20, brass, 0, DY, 0.6, g).rotation.x = Math.PI / 2;
    // tower masonry behind the rim hides the outside edge
    const ms = new THREE.Shape(); ms.moveTo(-34, -30); ms.lineTo(34, -30); ms.lineTo(34, 40); ms.lineTo(-34, 40); ms.closePath(); const mh = new THREE.Path(); mh.absarc(0, 0, DR + 0.3, 0, Math.PI * 2, true); ms.holes.push(mh); const wall = new THREE.Mesh(new THREE.ShapeGeometry(ms, 40), mat('#34343f', 0.9)); wall.position.set(0, DY, -0.3); g.add(wall);
    halo(g, '#ffdc98', 20, 0.22, 0, 5, 0.9);
    g.userData = { min: M, hour: Hh, exemptOcc: true };
    return g;
  }
  function createSpire(v){
    const g = new THREE.Group(), st = mat(['#39426e', '#434d7e', '#343c66'][v % 3], 0.9), rf = mat(['#4f3a6a', '#2f5a78', '#6a3a48'][v % 3], 0.7), win = lit('#ffc35a', 2.6), brass = mB(), h = 20 + v * 6;
    box(5.4, h, 5.4, st, 0, h * 0.5 - 14, 0, g); box(6.2, 0.7, 6.2, brass, 0, h - 14, 0, g); const r = new THREE.Mesh(new THREE.ConeGeometry(4.5, 9 + v * 2, 4), rf); r.rotation.y = Math.PI / 4; r.position.y = h - 14 + 4.8 + v; g.add(r); cyl(0.06, 0.12, 3.4, 6, brass, 0, h - 14 + 10.6 + v * 2, 0, g);
    for (const s of [-1, 1]) for (let y = 0; y < 3 + v; y++) for (const z of [-1.3, 1.3]) { box(0.1, 1.5, 0.75, win, s * 2.72, h - 17.5 - y * 3.2, z, g); box(0.75, 1.5, 0.1, win, z, h - 17.5 - y * 3.2, 2.72, g); }
    if (v % 2 === 0){ const d = cyl(1.5, 1.5, 0.12, 20, lit('#ffe6b0', 2), 0, h - 11.8 - 3.4, 2.75, g); d.rotation.x = Math.PI / 2; }
    g.userData = { exemptOcc: true };
    return g;
  }
  function createSkyArch(){
    const g = new THREE.Group(), brass = mB(), iron = mI(); for (const s of [-1, 1]){ cyl(0.24, 0.34, 6.8, 10, brass, s * 5.9, 3.0, 0, g); box(0.95, 0.5, 0.95, iron, s * 5.9, 0, 0, g); } const a = torus(5.9, 0.26, brass, 0, 6.3, 0, g, Math.PI); a.scale.y = 0.55;
    const w = gearMesh(1.35, 12, 0.3, brass, 4); w.position.set(0, 9.6, 0); g.add(w); for (const s of [-1, 0, 1]){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 9), lit('#ffcf6b', 3)); b.position.set(s * 3.4, 6.3 + (s ? 2.45 : 3.0) - 0.75, 0); g.add(b); halo(g, '#ffb548', 2.4, 0.55, s * 3.4, b.position.y, 0.3); }
    for (const s of [-1, 1]) box(0.5, 9, 0.5, iron, s * 4.2, -4.9, 0, g);
    g.userData = { rot: w, exemptOcc: true };
    return g;
  }

  function makePools(makePool, makeVariantPool){
    return {
      ckBoiler: makePool(() => createBoiler(), 30), ckLampW: makePool(() => createLamp(false), 32), ckLampP: makePool(() => createLamp(true), 32), ckGauge: makePool(() => createGaugeStand(), 8), ckValve: makePool(() => createValve(), 4), ckRing: makePool(() => createPipeRing(), 9),
      ckPend: makePool(() => createPendulum(), 8), ckFloor: makeVariantPool(v => createFloorGear(v), 14, 2), ckWall: makeVariantPool(v => createWallGear(v), 24, 3),
      ckSpring: makePool(() => createMainspring(), 22), ckCoil: makePool(() => createCoilPost(), 30), ckWarn: makePool(() => createWarnLight(), 24),
      ckDial: makePool(() => createDial(), 1), ckSpire: makeVariantPool(v => createSpire(v), 24, 3), ckArch: makePool(() => createSkyArch(), 12)
    };
  }

  /* =====================================================================
     World update
     ===================================================================== */
  const NIGHT = ['#050a20', '#101e50', '#2c4684', '#0a1230', false, 'night_express', 'clear_valley'];
  const LOOK = {
    boiler: { fog: '#1c0d07', fd: 0.0105, sun: '#ffa45c', si: 0.66, hi: 0.52 },
    pipe:   { fog: '#1a100a', fd: 0.0090, sun: '#ffbd78', si: 0.72, hi: 0.56 },
    gear:   { fog: '#170f14', fd: 0.0060, sun: '#ffc98c', si: 0.76, hi: 0.60 },
    spring: { fog: '#1e0c07', fd: 0.0092, sun: '#ffa868', si: 0.68, hi: 0.52 },
    sky:    { fog: '#16244e', fd: 0.0020, sun: '#cfdcff', si: 0.78, hi: 0.72 }
  };
  const _fog = new THREE.Color(), _c = new THREE.Color(); let fogD = 0.01, alive = false;
  function look(d, dt, fresh){
    const z = zoneOf(d), L = LOOK[z], t = fresh || !alive ? 1 : Math.min(1, dt * (z === 'sky' ? 3.5 : 2.2)); alive = true;
    _fog.lerp(_c.set(L.fog), t); fogD += (L.fd - fogD) * t; COMMON.uFog.value.copy(_fog); COMMON.uFogD.value = fogD;
    const a = z === 'spring' ? COMMON.uPulse.value : 0;
    return { zone: z, rig: 'clock_' + z, sky: NIGHT, fog: _fog, fogD, sun: L.sun, si: L.si * (1 + a * 0.35), hi: L.hi, outside: z === 'sky' };
  }
  // seconds between ticks: a calm second in the gear hall, frantic at the top of the ramp
  const tickGap = d => d < Z2 ? 0 : d < Z3 ? 1.0 : d < DIAL ? lerp(0.9, 0.26, (d - Z3) / (DIAL - Z3)) : 0;
  let tickPh = 0, tickSide = 0;

  function update(ctx){
    const { scene, pools: P, sample, meD, dt, v, now, highQuality: HQ } = ctx;
    build(scene);
    const gap = tickGap(meD); if (gap){ tickPh += dt / gap; if (tickPh > 1000) tickPh = 0; }
    const beat = tickPh % 1; COMMON.uPulse.value = meD > Z3 - 120 && meD < DIAL ? Math.pow(Math.max(0, 1 - beat * 1.35), 1.6) : 0;
    S.wall.update(sample, meD, -40, DIAL, wallProfile, true); S.pipe.update(sample, meD, -40, 5010, pipeProfile);
    S.deck.update(sample, meD, -40, TOP + 400, deckProf); S.rail.update(sample, meD, meD < 8000 ? Z2 - 60 : DIAL + 2, meD < 8000 ? Z3 + 40 : TOP + 400, railProf);
    S.cloud.update(sample, meD, DIAL + 1, TOP + 460, cloudProf);

    const side = s => s % 2 === 0 ? -1 : 1;
    grid(ctx, P.ckLampW, 16, 8, 0, Z2, (s, d) => { const q = side(s); return [q * (keyAt(d)[3]), 0, q < 0 ? 0 : Math.PI]; });
    if (meD > 6900) grid(ctx, P.ckLampW, 16, 8, 7560, DIAL - 8, (s, d) => { const q = side(s); return [q * keyAt(d)[3], 0, q < 0 ? 0 : Math.PI]; });
    if (meD < 7700) grid(ctx, P.ckLampP, 16, 8, 5040, 7530, s => [side(s) * 5.35, -0.1]);
    else grid(ctx, P.ckLampP, 16, 8, DIAL + 10, TOP + 300, s => [side(s) * 5.0, 0.1]);
    // 1 boiler room
    grid(ctx, P.ckBoiler, 16, 0, 8, 1930, s => { const q = s % 2 === 0 ? -1 : 1; return [q * 8.0, -0.25, q < 0 ? 0 : Math.PI]; });
    // 2 pipe spiral
    grid(ctx, P.ckRing, 62, 30, 2090, 4900, () => [0, 0]);
    grid(ctx, P.ckGauge, 100, 50, 2050, 4950, () => [-6.4, -0.5, 0]);
    grid(ctx, P.ckValve, 500, 0, 2400, 5001, () => [6.5, -0.45, 0]);
    const press = Math.max(0, Math.min(1, (meD - Z1) / (Z2 - Z1)));
    for (const m of P.ckGauge) if (m.visible) m.userData.needle.rotation.x = -2.1 + press * 4.2 + Math.sin(now * 13 + m.position.z) * 0.035 * (0.4 + press);
    for (const m of P.ckValve) if (m.visible) m.userData.wheel.rotation.y = now * 2.2;
    // 3 pendulums and gears
    grid(ctx, P.ckPend, 72, 36, 5110, 7400, () => [0, 0]);
    grid(ctx, P.ckFloor, 46, 20, 5060, 7460, s => [side(s) * (s % 4 < 2 ? 6.5 : 9.5), s % 2 === 0 ? -2.3 : -4.4, 0]);
    grid(ctx, P.ckWall, 26, 9, 5090, 7430, s => [side(s) * (18 + hash(s) * 5), [3.5, 11, -4][((s % 3) + 3) % 3] + hash(s * 3) * 4, side(s) < 0 ? 0 : Math.PI]);
    for (const m of P.ckPend) if (m.visible) m.userData.arm.rotation.z = Math.sin(now * 1.55 + Math.round((meD - m.position.z) / 72) * 1.3) * 0.62;
    for (const q of [P.ckFloor, P.ckWall]) q.forEach((m, i) => { if (m.visible) m.userData.rot.rotation.z = (i % 2 ? 1 : -1) * now * (m.userData.teeth ? 9 / m.userData.teeth : 0.22); });
    // 4 mainsprings
    grid(ctx, P.ckSpring, 24, 12, 7560, DIAL - 20, s => [side(s) * 7.9, -0.3, side(s) < 0 ? 0 : Math.PI]);
    grid(ctx, P.ckCoil, 24, 0, 7560, DIAL - 12, s => [side(s) * 6.5, -0.3, 0]);
    grid(ctx, P.ckWarn, 24, 6, 7540, DIAL - 14, s => [side(s + 1) * 5.9, -0.1]);
    const pulse = COMMON.uPulse.value;
    for (const m of P.ckWarn) if (m.visible){ m.userData.glow.material.opacity = 0.10 + pulse * 0.90; break; }
    for (const m of P.ckSpring) if (m.visible){ const k = 1 - pulse * 0.07; m.userData.coil.rotation.z = -Math.floor(tickPh) * 0.16 - Math.min(1, beat * 5) * 0.16; m.userData.coil.scale.set(k, k, 1); }
    for (const m of P.ckCoil) if (m.visible) m.userData.coil.scale.y = 1 - pulse * 0.16;
    // 5 dial and night sky
    ensure(P.ckDial); const dl = P.ckDial[0]; if (DIAL > meD - 20 && DIAL < meD + 440){ const sp = sample(DIAL); dl.visible = true; dl.position.set(sp.x, sp.y, sp.z); dl.rotation.set(0, -sp.yaw, 0); const q = Math.max(0, Math.min(1, (meD - 8600) / 395)), mins = -20 * (1 - q); dl.userData.min.rotation.z = -mins / 60 * 6.283; dl.userData.hour.rotation.z = -mins / 720 * 6.283; }
    grid(ctx, P.ckArch, 60, 40, DIAL + 30, TOP - 30, () => [0, 0]); for (const m of P.ckArch) if (m.visible) m.userData.rot.rotation.z = now * 0.9;
    grid(ctx, P.ckSpire, 21, 9, DIAL + 50, TOP + 400, s => [side(s) * (30 + hash(s * 3.1) * 70), -7 - hash(s) * 7, hash(s * 9) * 0.6, 0, 0, 0.85 + hash(s * 5) * 0.5]);
    const showMoon = meD > DIAL - 330; moon.visible = showMoon; if (showMoon){ const c = ctx.camera.position; moon.position.set(c.x + 96, c.y + 92, c.z - 400); moon.lookAt(c); }

    particles(ctx);
  }

  function particles(ctx){
    const E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit, { sample, meD, dt, v, now, highQuality: HQ } = ctx; if (!E || dt <= 0) return;
    const q = HQ ? 1 : 0.45, n = r => { const f = r * dt * q; return Math.floor(f) + (Math.random() < f % 1 ? 1 : 0); }, R = Math.random, z = zoneOf(meD);
    const at = (d, lat) => { const sp = sample(d); return [sp.x + Math.cos(sp.yaw) * lat, sp.y, sp.z - Math.sin(sp.yaw) * lat]; };
    const steam = (x, y, zz, vx, vy, vz, size, life) => E(x, y, zz, vx, vy, vz, { g: -0.2, life, size, shape: 0, grow: 4, color: '#e9dccb' });
    if (z === 'boiler'){
      // vents in the floor grating, every 20 m, alternating sides
      for (let k = Math.ceil((meD + 4) / 20); k * 20 < meD + 62; k++) for (let i = n(8); i > 0; i--){ const [x, y, zz] = at(k * 20, (k % 2 ? 1 : -1) * 3.9 + (R() - 0.5) * 0.5); steam(x, y + 0.05, zz, (R() - 0.5) * 0.4, 2.0 + R() * 1.2, 0, 0.20 + R() * 0.12, 1.5 + R() * 0.6); }
      for (let i = n(10); i > 0; i--){ const [x, y, zz] = at(meD + 6 + R() * 34, (R() < 0.5 ? -1 : 1) * (5.4 + R())); E(x, y + 1, zz, (R() - 0.5), 1.4 + R() * 1.6, 0, { g: 0.4, life: 1.5, size: 0.045, shape: 5, glow: 1, color: '#ff9a3c' }); }
    } else if (z === 'pipe'){
      const near = Math.round(meD / 500) * 500; for (const d of [near, near + 500]) if (d >= 2400 && d <= 5000 && d - meD < 70 && d - meD > -6) for (let i = n(54); i > 0; i--){ const [x, y, zz] = at(d, 5.5); steam(x, y + 2.0, zz, -3.6 - R() * 2.6, 1.0 + R() * 1.0, (R() - 0.5) * 1.2, 0.24 + R() * 0.16, 1.1 + R() * 0.5); }
      for (let i = n(5); i > 0; i--){ const [x, y, zz] = at(meD + 8 + R() * 40, (R() < 0.5 ? -1 : 1) * 9.5); steam(x, y + 4 + R() * 3, zz, 0, 0.5, 0, 0.3, 2); }
    } else if (z === 'gear'){
      for (let i = n(12); i > 0; i--){ const [x, y, zz] = at(meD + 6 + R() * 40, (R() - 0.5) * 26); E(x, y + 2 + R() * 9, zz, (R() - 0.5) * 0.4, -0.2, 0, { g: 0.05, life: 2.4, size: 0.04 + R() * 0.05, shape: 5, glow: 1, color: '#ffc96b' }); }
    } else if (z === 'spring'){
      for (let i = n(20); i > 0; i--){ const s = R() < 0.5 ? -1 : 1, [x, y, zz] = at(meD + 5 + R() * 26, s * 6.6); E(x, y + 1 + R() * 4, zz, -s * (0.6 + R() * 1.4), 1 + R() * 1.6, 0, { g: 5, life: 0.9, size: 0.05 + R() * 0.05, shape: 5, glow: 1, color: R() < 0.5 ? '#ff8a2a' : '#ffd05c' }); }
    } else {
      // golden sparkle, heavier near the dial and the finish line
      const r = meD < DIAL + 120 ? 150 : (meD > TOP - 260 ? 110 : 30);
      for (let i = n(r); i > 0; i--){ const [x, y, zz] = at(meD + 3 + R() * 34, (R() - 0.5) * 20); E(x, y + 0.5 + R() * 8, zz, (R() - 0.5) * 0.8, 0.3 - R() * 0.9, 0, { g: 0.15, life: 2.2 + R(), size: 0.05 + R() * 0.09, shape: 5, glow: 1, color: ['#ffd76b', '#ffb53c', '#fff3c2'][(R() * 3) | 0] }); }
    }
    void now; void v;
  }

  /* ---- sound cues, called from the simulation step ---- */
  let lastTick = 0;
  function sound(d, prev, FX){
    if (!FX) return;
    const k = Math.floor((d + 14) / 500); if (k !== Math.floor((prev + 14) / 500) && k * 500 >= 2500 && k * 500 <= 5000 && FX.steamHiss) FX.steamHiss();
    const t = Math.floor(tickPh); if (t !== lastTick && tickGap(d)){ lastTick = t; tickSide ^= 1; if (FX.clockTick) FX.clockTick(tickSide, d >= Z3 ? 0.5 + 0.5 * (d - Z3) / (DIAL - Z3) : 0.25); }
    if (prev < DIAL && d >= DIAL && FX.towerBell) FX.towerBell(3);
    if (prev < TOP && d >= TOP && FX.towerBell) FX.towerBell(6);
  }
  function burst(root){
    const E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit; if (!E || !root) return; const R = Math.random, p = root.position;
    for (let i = 0; i < 260; i++) E(p.x + (R() - 0.5) * 9, p.y + 1 + R() * 6, p.z - 2 - R() * 4, (R() - 0.5) * 9, 1 + R() * 5, -4 - R() * 10, { g: 3.2, life: 1.6 + R() * 1.2, size: 0.07 + R() * 0.12, shape: i % 3 ? 5 : 6, glow: 1, color: ['#ffd76b', '#ffb53c', '#fff3c2', '#bfe0ff'][(R() * 4) | 0] });
  }
  function hide(){ alive = false; if (S){ for (const k in S) S[k].hide(); if (moon) moon.visible = false; } }

  const ceil = d => d > DIAL + 14 ? 99 : Math.min(keyAt(d - 12)[1], keyAt(d)[1], keyAt(d + 22)[1]);
  window.FUNRIDE_CLOCK = { makePools, ceil, look, update, hide, zoneOf, sound, burst, DIAL };
})();
