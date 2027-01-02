/* =========================================================================
   FUN-RIDE 3D (펀라) — Event Game: Tricycle Race 5km (trike_race.js v29)
   Toy-sized riders in a giant world:
     0-1.0km living room play mat | 1.0-2.5km sandbox and a slide ridden uphill
     2.5-4.0km soap-bubble park   | 4.0-5.0km street sprint past scooters & prams
   - Player: 6 tricycles. Rivals: tricycles, ride-on cars, training-wheel bikes
   - The faster the cadence, the sillier it gets: wheels blur, the pinwheel
     becomes a propeller, rainbow chalk dust and bubbles pour out of the back
   Needs mine_race.js (ribbons, metal/plastic helpers) and dino_flume.js (pilot).
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX, ST = window.FUNRIDE_STRIP, MN = window.FUNRIDE_MINE;
  if (!GFX || !ST || !MN) return;
  const { Strip, stripMaterial, COMMON, lerp, sstep, hash } = ST, { mat, lit, box, cyl, halo, glowMat, grid, ensure } = MN;
  const V3 = THREE.Vector3, TAU = Math.PI * 2, ROOM = 1000, SLIDE0 = 1500, SLIDE1 = 2450, PARK = 2500, STREET = 4000, END = 5000;
  const zoneOf = d => d < ROOM ? 'room' : d < SLIDE0 ? 'sand' : d < PARK ? 'slide' : d < STREET ? 'park' : 'street';
  const RAINBOW = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#4cd964', '#38bdf8', '#5b6cff', '#c77dff'];

  /* =====================================================================
     1. Painted surfaces
     ===================================================================== */
  function paint(w, h, fn){
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const surf = (map, rough, ground) => { const m = new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.3 }); m.defines = { STANDARD: '', GFX_GROUND: ground ? '1.0' : '0.55', GFX_MIXB: '0.0', GFX_RIM: '0.10', GFX_PAINT: '' }; return m; };
  const speck = (g, w, h, n, cols, a, b) => { for (let i = 0; i < n; i++){ g.fillStyle = cols[i % cols.length]; const r = a + hash(i * 3.3) * b; g.beginPath(); g.arc(hash(i * 1.7) * w, hash(i * 2.9) * h, r, 0, 7); g.fill(); } };
  const SURF = {
    // jigsaw foam mat: 2 x 2 tiles with interlocking knobs
    mat: () => surf(paint(1024, 1024, (g, w, h) => {
      const C = ['#ff8fa3', '#ffd95a', '#7ed0ff', '#8ce08a'], s = 512, k = 62;
      for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++){ g.fillStyle = C[(((x % 2) + 2) % 2) + 2 * (((y % 2) + 2) % 2)]; g.fillRect(x * s, y * s, s, s); }
      for (let y = -1; y < 3; y++) for (let x = -1; x < 3; x++) for (const o of [0.27, 0.73]){
        const me = C[(((x % 2) + 2) % 2) + 2 * (((y % 2) + 2) % 2)]; g.fillStyle = me; g.strokeStyle = 'rgba(70,50,90,.28)'; g.lineWidth = 5;
        for (const [cx, cy] of [[x * s + s + k * 0.42, y * s + s * o], [x * s + s * o, y * s + s + k * 0.42]]){ g.beginPath(); g.arc(cx, cy, k, 0, TAU); g.fill(); g.stroke(); }
      }
      g.strokeStyle = 'rgba(70,50,90,.30)'; g.lineWidth = 6; for (const q of [0, 512, 1024]){ g.beginPath(); g.moveTo(q, 0); g.lineTo(q, h); g.moveTo(0, q); g.lineTo(w, q); g.stroke(); }
      speck(g, w, h, 900, ['rgba(255,255,255,.16)', 'rgba(60,40,80,.07)'], 1.5, 3);
      g.font = '900 210px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.55)'; ['A', 'B', 'C', '1'].forEach((t, i) => g.fillText(t, 256 + (i % 2) * 512, 262 + (i >> 1) * 512));
    }), 0.86),
    wood: () => surf(paint(1024, 512, (g, w, h) => {
      const C = ['#d79a5c', '#c98a4c', '#e0a86a', '#cf9253']; for (let i = 0; i < 8; i++){ const x = i * 128, off = hash(i) * 512; for (let j = -1; j < 2; j++){ g.fillStyle = C[(i * 3 + j + 4) % 4]; g.fillRect(x, off + j * 512, 126, 509); } g.strokeStyle = 'rgba(110,62,24,.24)'; g.lineWidth = 2; for (let q = 0; q < 5; q++){ g.beginPath(); const bx = x + 14 + q * 24; g.moveTo(bx, 0); g.bezierCurveTo(bx + 10, 170, bx - 10, 340, bx, 512); g.stroke(); } }
    }), 0.55, true),
    sand: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#efcf8b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++){ g.strokeStyle = i % 2 ? 'rgba(255,240,196,.55)' : 'rgba(196,148,82,.30)'; g.lineWidth = 9; const y = i / 70 * h; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * TAU * 2 + i * 0.7) * 11); g.stroke(); }
      speck(g, w, h, 1500, ['rgba(180,126,62,.40)', 'rgba(255,248,214,.70)', 'rgba(150,104,60,.25)'], 1.2, 3.2);
    }), 0.95, true),
    sandRoad: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#e6bf76'; g.fillRect(0, 0, w, h); speck(g, w, h, 1100, ['rgba(170,116,54,.40)', 'rgba(255,244,206,.60)'], 1.5, 4);
      for (const x of [0.10, 0.24, 0.32, 0.46, 0.54, 0.68, 0.76, 0.90]){ g.fillStyle = 'rgba(172,118,58,.55)'; g.fillRect(x * w - 13, 0, 26, h); g.fillStyle = 'rgba(255,238,190,.75)'; g.fillRect(x * w - 19, 0, 6, h); for (let y = 0; y < h; y += 32){ g.fillStyle = 'rgba(130,84,36,.45)'; g.fillRect(x * w - 13, y, 26, 13); } }
    }), 0.95),
    slide: () => surf(paint(1024, 1024, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#f5a90c'); gr.addColorStop(0.16, '#ffd02e'); gr.addColorStop(0.5, '#ffdc57'); gr.addColorStop(0.84, '#ffd02e'); gr.addColorStop(1, '#f5a90c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.50)'; g.fillRect(w * 0.20, 0, 26, h); g.fillRect(w * 0.26, 0, 9, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(w * 0.77, 0, 16, h);
      g.fillStyle = 'rgba(214,122,10,.42)'; g.fillRect(0, 0, w, 16); g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(0, 18, w, 8);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 4; for (let i = 0; i < 16; i++){ const x = hash(i) * w, y = hash(i * 5) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 130 + hash(i * 9) * 160); g.stroke(); }
      g.font = '900 150px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(232,92,40,.55)'; g.fillText('▲', w * 0.5, h * 0.60);
    }), 0.22),
    rubber: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#58b56a'; g.fillRect(0, 0, w, h); const C = ['#4aa9dd', '#ef8a5b', '#f2cf53', '#58b56a']; for (const [x, y, r, c] of [[250, 250, 190, 0], [790, 330, 150, 1], [480, 790, 210, 2], [930, 880, 110, 0], [90, 760, 100, 1]]) for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]){ g.fillStyle = C[c]; g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill(); }
      speck(g, w, h, 2400, ['rgba(20,40,30,.17)', 'rgba(255,255,255,.20)'], 1.5, 3);
    }), 0.95, true),
    grass: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#7fcf52'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(146,218,92,.45)'; g.fillRect(0, 0, w, h / 2); for (let i = 0; i < 1500; i++){ const x = hash(i * 1.3) * w, y = hash(i * 2.7) * h, l = 10 + hash(i) * 18; g.strokeStyle = i % 3 ? 'rgba(66,148,48,.42)' : 'rgba(196,240,128,.50)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 7) - 0.5) * 12, y - l); g.stroke(); }
      for (let i = 0; i < 46; i++){ const x = hash(i * 11) * w, y = hash(i * 13) * h; g.fillStyle = ['#ffffff', '#ffe066', '#ff9cc4'][i % 3]; for (let p = 0; p < 5; p++){ g.beginPath(); g.arc(x + Math.cos(p * 1.257) * 7, y + Math.sin(p * 1.257) * 7, 5.5, 0, 7); g.fill(); } g.fillStyle = '#ffb703'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    }), 0.95, true),
    brick: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#b8876a'; g.fillRect(0, 0, w, h); const C = ['#f0b38c', '#e89f78', '#f6c6a4', '#dd9270', '#f3bb95'], bw = 128, bh = 64; for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++){ g.fillStyle = C[Math.floor(hash(r * 7.1 + ((c + 8) % 8) * 3.3) * 5)]; g.fillRect(c * bw + (r % 2) * 64 + 4, r * bh + 4, bw - 8, bh - 8); }
      speck(g, w, h, 500, ['rgba(255,255,255,.13)', 'rgba(90,50,30,.10)'], 2, 5);
    }), 0.88),
    asphalt: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#747e96'; g.fillRect(0, 0, w, h); speck(g, w, h, 2400, ['rgba(24,28,44,.24)', 'rgba(190,204,232,.18)'], 1.5, 3.2); g.fillStyle = '#fff8e0'; g.fillRect(22, 0, 20, h); g.fillRect(w - 42, 0, 20, h);
      // chalk drawings
      g.lineCap = 'round'; g.lineWidth = 15; const ch = (c, f) => { g.strokeStyle = c; g.beginPath(); f(); g.stroke(); };
      RAINBOW.slice(0, 6).forEach((c, i) => ch(c + 'cc', () => g.arc(300, 520, 200 - i * 20, Math.PI, 0)));
      ch('#ffffffcc', () => { for (const [x, y] of [[700, 300], [700, 440], [630, 580], [770, 580], [700, 720], [630, 860], [770, 860], [700, 1000]]) g.rect(x, y, 128, 128); });
      g.fillStyle = '#ffe14ddd'; g.beginPath(); g.arc(250, 1120, 88, 0, 7); g.fill(); for (let i = 0; i < 10; i++) ch('#ffe14ddd', () => { const a = i / 10 * TAU; g.moveTo(250 + Math.cos(a) * 112, 1120 + Math.sin(a) * 112); g.lineTo(250 + Math.cos(a) * 158, 1120 + Math.sin(a) * 158); });
      ch('#ff9cc4dd', () => { const x = 740, y = 1480; g.moveTo(x, y + 110); g.bezierCurveTo(x - 190, y - 20, x - 100, y - 150, x, y - 50); g.bezierCurveTo(x + 100, y - 150, x + 190, y - 20, x, y + 110); });
      ch('#7ed0ffdd', () => { const x = 270, y = 1680; for (let i = 0; i <= 5; i++){ const a = -Math.PI / 2 + i * TAU * 2 / 5; i ? g.lineTo(x + Math.cos(a) * 130, y + Math.sin(a) * 130) : g.moveTo(x + Math.cos(a) * 130, y + Math.sin(a) * 130); } });
      g.fillStyle = '#ffffffb8'; g.font = '900 150px sans-serif'; g.textAlign = 'center'; g.fillText('GO!', 720, 1900);
    }), 0.90),
    walk: () => surf(paint(512, 512, (g, w, h) => { g.fillStyle = '#8f8a86'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++){ g.fillStyle = ['#c4bcb0', '#b8afa4', '#cdc5b8'][(x + y * 2) % 3]; g.fillRect(x * 256 + 5, y * 128 + 5, 246, 118); } speck(g, w, h, 240, ['rgba(120,110,96,.18)', 'rgba(255,255,255,.30)'], 1.5, 3); }), 0.92)
  };

  const wallMat = stripMaterial(`
    void main(){
      float d = vI.z, h = vI.y, side = step( 40.0, abs( vI.x ) );
      vec3 c = mix( vec3( 0.560, 0.800, 0.780 ), vec3( 0.620, 0.850, 0.825 ), step( 0.5, fract( d / 8.0 ) ) );
      vec2 q = vec2( fract( d / 12.0 ) - 0.5, fract( h / 11.0 ) - 0.5 ) * vec2( 12.0, 11.0 ); float a = atan( q.y, q.x ), r = length( q ); float star = step( r, 1.25 + 0.55 * cos( a * 5.0 - 1.57 ) ); c = mix( c, vec3( 0.980, 0.920, 0.640 ), star );
      // wainscot, rail and skirting board
      c = mix( c, mix( vec3( 0.960, 0.930, 0.860 ), vec3( 0.880, 0.840, 0.760 ), step( 0.93, fract( d / 4.0 ) ) ), step( h, 10.0 ) ); c = mix( c, vec3( 0.990, 0.970, 0.920 ), step( 9.4, h ) * step( h, 10.6 ) ); c = mix( c, vec3( 0.860, 0.800, 0.700 ), step( h, 2.0 ) );
      // sunny window with curtains every 64 m
      float wx = abs( fract( d / 64.0 ) - 0.5 ) * 64.0; float win = step( wx, 12.0 ) * step( 14.0, h ) * step( h, 31.0 ); float fr = 1.0 - step( 0.5, abs( wx - 0.0 ) ) * step( 0.5, abs( h - 22.5 ) ) * step( wx, 11.2 ) * step( 14.8, h ) * step( h, 30.2 );
      vec3 out0 = mix( vec3( 0.560, 0.860, 1.000 ), vec3( 0.960, 0.990, 1.000 ), smoothstep( 31.0, 15.0, h ) ); out0 = mix( out0, vec3( 0.480, 0.800, 0.360 ), step( h, 17.5 + 1.4 * sin( d * 0.3 ) ) ); c = mix( c, mix( out0 * 1.35, vec3( 1.0, 0.985, 0.95 ), fr ), win );
      float cur = step( 12.0, wx ) * step( wx, 17.5 ) * step( 12.0, h ) * step( h, 33.0 ); c = mix( c, mix( vec3( 1.000, 0.560, 0.480 ), vec3( 0.920, 0.440, 0.400 ), step( 0.5, fract( wx * 0.72 + sin( h * 0.3 ) * 0.1 ) ) ), cur );
      vec3 ceil0 = mix( vec3( 1.000, 0.975, 0.910 ), vec3( 0.930, 0.890, 0.820 ), step( 0.94, fract( d / 16.0 ) ) ); c = mix( ceil0, c, side * step( h, 37.5 ) );
      gl_FragColor = finish( c * mix( 0.80, 1.0, smoothstep( 0.0, 14.0, h ) ), 0.0 );
    }`);

  /* =====================================================================
     2. Ribbons
     ===================================================================== */
  const drop = d => d < SLIDE0 - 70 || d > PARK + 10 ? 0 : -11 * sstep((d - SLIDE0 + 70) / 110) * (1 - sstep((d - SLIDE1 + 40) / 100));
  const GX = [-130, -74, -44, -27, -17, -11, -5.3, 5.3, 11, 17, 27, 44, 74, 130];
  const hill = (d, x) => { const a = Math.abs(x); return a < 20 ? 0 : (Math.sin(d * 0.013 + x * 0.03) * 0.5 + 0.6) * Math.pow((a - 20) / 110, 1.25) * 24; };
  const ground = hills => (d, o, info) => { const f = drop(d) - 0.07; GX.forEach((x, i) => { o[i * 2] = x; o[i * 2 + 1] = f + (hills ? hill(d, x) * hills : 0); }); info[0] = 130; info[1] = info[2] = 0; };
  const road = lip => (d, o, info) => { const k = lip, pts = k > 0.5 ? [-5.45, k * 0.55, -5.42, k, -5.06, k, -4.80, 0.02, 4.80, 0.02, 5.06, k, 5.42, k, 5.45, k * 0.55] : [-5.15, -0.06, -5.12, 0.01, -5.05, 0.01, -4.90, 0, 4.90, 0, 5.05, 0.01, 5.12, 0.01, 5.15, -0.06]; pts.forEach((v, i) => { o[i] = v; }); info[0] = 5; info[1] = info[2] = 0; };
  const walkProf = s => (d, o, info) => { [5.15, 0, 5.15, 0.62, 5.45, 0.74, 12.2, 0.74, 12.4, 0.2].forEach((v, i) => { o[i] = i % 2 ? v : v * s; }); info[0] = 5; info[1] = info[2] = 0; };
  const slipProf = s => (d, o, info) => { [4.94, 1.30, 5.02, 1.66, 5.52, 1.66, 5.60, -0.9].forEach((v, i) => { o[i] = i % 2 ? v : v * s; }); info[0] = 5; info[1] = info[2] = 0; };

  let S = null, bubbles = null;
  function build(scene){
    if (S) return;
    const R8 = [[0, 7]], G = [[0, GX.length - 1]], red = surf(paint(8, 8, (g) => { g.fillStyle = '#ef4b5d'; g.fillRect(0, 0, 8, 8); }), 0.35);
    const mk = (cols, gr, m, uv) => { const s = new Strip(cols, gr, m, uv ? { uv } : null); s.mesh.receiveShadow = true; return s; };
    S = {
      wall: new Strip(6, [[0, 5]], wallMat),
      rMat: mk(8, R8, SURF.mat(), [4.8, 4.8]), rSand: mk(8, R8, SURF.sandRoad(), [9.8, 9.6]), rSlide: mk(8, R8, SURF.slide(), [9.8, 16]), rBrick: mk(8, R8, SURF.brick(), [4.9, 4.8]), rStreet: mk(8, R8, SURF.asphalt(), [9.8, 19.2]),
      gWood: mk(14, G, SURF.wood(), [19.2, 9.6]), gSand: mk(14, G, SURF.sand(), [12.8, 12.8]), gRubber: mk(14, G, SURF.rubber(), [38.4, 38.4]), gPark: mk(14, G, SURF.grass(), [12.8, 12.8]), gStreet: mk(14, G, SURF.grass(), [12.8, 12.8]),
      wL: mk(5, [[0, 4]], SURF.walk(), [6.4, 6.4, 1]), wR: mk(5, [[0, 4]], SURF.walk(), [6.4, 6.4, 1]), bL: mk(4, [[0, 3]], red, [8, 8]), bR: mk(4, [[0, 3]], red, [8, 8])
    };
    for (const k in S) scene.add(S[k].mesh);
    // soap bubbles: thin-film rim, almost clear in the middle
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: GFX.U.uTime, uUnlit: GFX.U.uUnlit },
      vertexShader: 'varying vec3 vN, vV, vW; void main(){ vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vV = normalize( - mv.xyz ); vW = ( modelMatrix * vec4( position, 1.0 ) ).xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vN, vV, vW; uniform float uTime, uUnlit; void main(){ float f = 1.0 - abs( dot( normalize( vN ), normalize( vV ) ) ); float t = f * 5.5 + vN.y * 2.2 + uTime * 0.9 + vW.x * 0.3; vec3 film = 0.62 + 0.38 * cos( t + vec3( 0.0, 2.1, 4.2 ) ); float rim = smoothstep( 0.42, 0.98, f ); float gl = smoothstep( 0.965, 0.975, dot( normalize( vN ), normalize( vec3( -0.45, 0.62, 0.64 ) ) ) ) + smoothstep( 0.985, 0.990, dot( normalize( vN ), normalize( vec3( 0.50, -0.42, 0.75 ) ) ) ) * 0.7; gl_FragColor = vec4( mix( film, vec3( 1.0 ), clamp( gl, 0.0, 1.0 ) * 0.9 + rim * 0.15 ) * uUnlit * 1.05, clamp( 0.10 + rim * 0.78 + gl, 0.0, 1.0 ) ); }' });
    const geo = new THREE.SphereGeometry(1, 26, 18); bubbles = [];
    for (let i = 0; i < 72; i++){ const m = new THREE.Mesh(geo, bm); m.visible = false; m.renderOrder = 8; m.userData.noShadow = true; scene.add(m); bubbles.push(m); }
  }

  /* =====================================================================
     3. Giant toys, playground, park and street props
     ===================================================================== */
  const C = { red: '#f0414f', org: '#ff8a1f', yel: '#ffd22e', grn: '#36b85a', blu: '#2f8ff0', pur: '#9a5cf0', pnk: '#ff7fb5', wht: '#fff8ea', wood: '#c98a4c', dwood: '#9a6232', ink: '#3a2f45' };
  const pl = (c, r) => mat(c, r === undefined ? 0.38 : r), ball = (p, r, m, x, y, z, sx, sy, sz) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); q.position.set(x || 0, y || 0, z || 0); if (sx) q.scale.set(sx, sy, sz); p.add(q); return q; };
  const ring = (p, R, r, m, x, y, z, arc) => { const q = new THREE.Mesh(new THREE.TorusGeometry(R, r, 10, 30, arc || TAU), m); q.position.set(x || 0, y || 0, z || 0); p.add(q); return q; };
  const ex = (g, more) => { g.userData = Object.assign({ exemptOcc: true }, more || {}); return g; };
  const letterTex = {};
  function letter(ch, col){
    return letterTex[ch] || (letterTex[ch] = new THREE.MeshStandardMaterial({ roughness: 0.5, map: paint(256, 256, g => { g.fillStyle = '#fff2d6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 34; g.strokeRect(17, 17, 222, 222); g.fillStyle = col; g.font = '900 170px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 128, 138); }) }));
  }
  function createBlocks(v){
    const g = new THREE.Group(), L = [['A', C.red], ['B', C.blu], ['C', C.grn], ['가', C.pur], ['나', C.org], ['1', C.pnk]], cube = (i, s, x, y, z, r) => { const q = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), letter(...L[i % 6])); q.position.set(x, y, z); q.rotation.y = r; g.add(q); };
    cube(v, 3.6, 0, 1.8, 0, 0.15); cube(v + 1, 3.6, 0.3, 1.8, -4.1, -0.2); cube(v + 2, 3.2, 0.2, 5.2, -1.9, 0.4); if (v % 2 === 0) cube(v + 3, 2.6, 0.0, 8.1, -1.8, -0.1); else { const r = new THREE.Mesh(new THREE.CylinderGeometry(0, 2.5, 2.3, 4), pl(C.red)); r.position.set(0.2, 7.95, -1.9); r.rotation.y = 0.9; g.add(r); }
    return ex(g);
  }
  function createBlockArch(v){
    const g = new THREE.Group(), K = [[C.red, C.yel, C.blu], [C.grn, C.org, C.pur], [C.pnk, C.blu, C.yel]][v % 3];
    for (const s of [-1, 1]){ for (let i = 0; i < 3; i++) box(2.3, 2.3, 2.6, pl(K[i]), s * 7.1, 1.15 + i * 2.3, 0, g); cyl(1.5, 1.5, 0.8, 18, pl(K[1]), s * 7.1, 7.3, 0, g); }
    const a = new THREE.Shape(); a.absarc(0, 0, 8.6, 0, Math.PI, false); a.lineTo(-5.8, 0); a.absarc(0, 0, 5.8, Math.PI, 0, true); a.closePath(); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(a, { depth: 2.6, bevelEnabled: false, curveSegments: 22 }), pl(K[0])); q.position.set(0, 7.7, -1.3); q.scale.y = 0.55; g.add(q); ball(g, 1.1, pl(K[2]), 0, 13.4, 0);
    return ex(g);
  }
  function createStacker(){ const g = new THREE.Group(); cyl(4.1, 4.3, 0.9, 26, pl(C.wht), 0, 0.45, 0, g); cyl(0.7, 0.9, 11, 14, pl(C.yel), 0, 5.8, 0, g); [[3.2, C.red], [2.75, C.org], [2.3, C.yel], [1.9, C.grn], [1.5, C.blu]].forEach(([R, c], i) => { ring(g, R, 1.0, pl(c), 0, 1.9 + i * 1.72, 0).rotation.x = Math.PI / 2; }); ball(g, 1.35, pl(C.pur), 0, 11.8, 0); return ex(g); }
  function createTeddy(){
    const g = new THREE.Group(), b = mat('#b87a45', 0.95), l = mat('#eccb9a', 0.95), k = pl(C.ink, 0.3); ball(g, 4.0, b, 0, 4.4, 0, 1, 1.08, 0.92); ball(g, 2.7, l, 1.9, 4.2, 0, 0.9, 1.05, 0.98); ball(g, 3.0, b, 0.3, 10.3, 0, 1, 0.94, 1.08);
    for (const s of [-1, 1]){ ball(g, 1.15, b, 0, 12.9, s * 2.3); ball(g, 0.72, l, 0.65, 12.9, s * 2.35); ball(g, 1.5, b, 2.9, 1.5, s * 2.8, 1.5, 0.95, 0.95); ball(g, 0.95, l, 5.1, 1.55, s * 2.8, 0.4, 1, 1); ball(g, 1.25, b, 1.6, 6.3, s * 3.8, 1.5, 0.9, 0.9); ball(g, 0.36, k, 3.1, 11.0, s * 1.15); }
    ball(g, 1.35, l, 2.9, 9.7, 0, 0.9, 0.8, 1.05); ball(g, 0.5, k, 4.05, 10.2, 0, 0.7, 0.7, 1); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.7, 4), pl(C.red)); q.position.set(3.2, 7.75, s * 0.9); q.rotation.x = s * Math.PI / 2; g.add(q); } return ex(g, { mirrorOnRight: true });
  }
  function createCrayons(){ const g = new THREE.Group(); [[C.red, 0, 0.25], [C.blu, 2.3, -0.2], [C.yel, 4.6, 0.12], [C.grn, 6.9, -0.05]].forEach(([c, x, r]) => { const q = new THREE.Group(); q.position.set(x - 3, 1.05, 0); q.rotation.y = r; g.add(q); const b = cyl(1.05, 1.05, 11, 14, pl(c, 0.7), 0, 0, 0, q); b.rotation.x = Math.PI / 2; const w = cyl(1.1, 1.1, 7, 14, mat('#fff2d6', 0.8), 0, 0, 0.3, q); w.rotation.x = Math.PI / 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.0, 14), pl(c, 0.7)); t.position.z = 6.4; t.rotation.x = Math.PI / 2; q.add(t); }); return ex(g); }
  function createSofa(){ const g = new THREE.Group(), a = mat('#e8684a', 0.95), b = mat('#f58a68', 0.95), y = mat('#ffd05c', 0.95); box(9, 4.2, 26, a, 0, 3.8, 0, g); box(3.4, 15, 26, a, -5.0, 8.4, 0, g); for (const s of [-1, 1]){ box(10.5, 8.4, 3.4, b, -0.4, 5.6, s * 14.2, g); cyl(1.9, 1.9, 10.4, 16, b, -0.4, 9.8, s * 14.2, g).rotation.z = Math.PI / 2; } for (const z of [-8.2, 0, 8.2]) box(8.8, 2.4, 7.7, b, 0.6, 6.8, z, g); const c = box(2.2, 6.2, 6.2, y, -1.8, 11.0, 7.4, g); c.rotation.z = 0.25; for (const x of [-3, 3]) for (const z of [-11, 11]) cyl(0.8, 0.5, 2, 10, mat(C.dwood), x, 0.9, z, g); return ex(g, { mirrorOnRight: true }); }
  function createTable(){ const g = new THREE.Group(), w = mat('#d49a5c', 0.6), d = mat('#b57a40', 0.6); for (const x of [-9.5, 9.5]) for (const z of [-7, 7]) cyl(1.1, 0.75, 20, 14, w, x, 9.6, z, g); box(24, 1.7, 19, w, 0, 20.3, 0, g); box(21, 1.6, 16, d, 0, 18.9, 0, g); return ex(g); }
  function createDuck(){ const g = new THREE.Group(), y = pl('#ffd633', 0.3), o = pl('#ff8a1f', 0.35), k = pl(C.ink, 0.2); ball(g, 2.7, y, 0, 2.3, 0, 1.35, 0.9, 1.0); const t = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 10), y); t.position.set(-3.5, 3.5, 0); t.rotation.z = 0.9; g.add(t); ball(g, 1.85, y, 2.0, 5.7, 0); ball(g, 0.95, o, 3.85, 5.4, 0, 1.1, 0.42, 1.1); for (const s of [-1, 1]){ ball(g, 0.3, k, 3.25, 6.35, s * 0.95); ball(g, 1.5, y, -0.3, 2.7, s * 2.15, 1.2, 0.75, 0.5); } return ex(g, { mirrorOnRight: true }); }
  function createRoomDoor(){ const g = new THREE.Group(), w = pl('#8fd0c8', 0.9), f = pl('#fff6e4', 0.7), y = pl(C.yel, 0.5); for (const s of [-1, 1]) box(40, 42, 1.6, w, s * 28.2, 20.5, 0, g); box(17, 24, 1.6, w, 0, 30.5, 0, g); for (const s of [-1, 1]) box(1.6, 19.6, 2.6, f, s * 8.3, 9.6, 0, g); box(18.4, 1.8, 2.7, f, 0, 19.2, 0, g); for (const s of [-1, 1]){ const q = box(7.4, 17.5, 0.5, pl(C.red, 0.6), s * 11.9, 9, -4.3, g); q.rotation.y = -s * 1.1; ball(g, 0.5, y, s * 10.3, 8.5, -6.9); } for (let i = 0; i < 9; i++){ const q = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 3), pl(RAINBOW[i % 7])); q.position.set(-7 + i * 1.75, 17.3 - Math.cos((i - 4) * 0.35) * 0.5, 1.5); q.rotation.x = Math.PI; g.add(q); } return ex(g); }

  // --- sandbox and playground
  function createBucket(v){ const g = new THREE.Group(), a = pl([C.red, C.blu, C.grn][v % 3]), y = pl(C.yel), s = mat('#eec680', 0.95); cyl(3.3, 2.4, 5.6, 22, a, 0, 2.7, 0, g); ring(g, 3.35, 0.26, y, 0, 5.5, 0).rotation.x = Math.PI / 2; ball(g, 3.1, s, 0, 5.4, 0, 1, 0.42, 1); const h = ring(g, 3.3, 0.16, y, 0, 5.4, 0, Math.PI); h.rotation.x = -0.9; const p = new THREE.Group(); p.position.set(4.9, 0.3, 1.6); p.rotation.z = -0.35; g.add(p); cyl(0.32, 0.32, 5, 10, y, 0, 4.4, 0, p); ring(p, 0.75, 0.24, y, 0, 7.3, 0); box(2.3, 2.9, 0.45, a, 0, 0.9, 0, p); return ex(g); }
  function createCastle(){ const g = new THREE.Group(), s = mat('#f0cb86', 0.95), d = mat('#d9a95f', 0.95); box(9, 4.6, 9, s, 0, 2.2, 0, g); for (const x of [-4.6, 4.6]) for (const z of [-4.6, 4.6]){ cyl(1.9, 2.3, 7.2, 14, s, x, 3.5, z, g); for (let i = 0; i < 6; i++){ const a = i * TAU / 6; box(0.9, 0.9, 0.9, s, x + Math.cos(a) * 1.5, 7.4, z + Math.sin(a) * 1.5, g); } } cyl(2.3, 2.9, 10, 16, s, 0, 6, 0, g); const c = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.6, 16), d); c.position.y = 12.7; g.add(c); cyl(0.09, 0.09, 3, 6, pl(C.wht), 0, 15.6, 0, g); box(0.1, 1.1, 1.8, pl(C.red), 0, 16.5, 0.95, g); for (const x of [-4.55, 4.55]) { const q = cyl(1.3, 1.3, 0.2, 18, mat('#8a5f30', 0.95), x, 1.8, 0, g); q.rotation.z = Math.PI / 2; } return ex(g); }
  function createDump(){ const g = new THREE.Group(), y = pl('#ffc21f'), k = pl('#33343c', 0.7), gr = pl('#8f98a6', 0.5); box(4.2, 1.1, 11, k, 0, 2.2, 0, g); box(4.6, 4.2, 3.4, y, 0, 4.7, 4, g); box(4.0, 1.7, 0.2, pl('#a8e4ff', 0.2), 0, 5.6, 5.75, g); box(5.0, 2.6, 6.4, y, 0, 4.4, -2.0, g); ball(g, 2.5, mat('#eec680', 0.95), 0, 5.7, -2.0, 0.95, 0.6, 1.25); for (const z of [-3.6, 3.7]) for (const s of [-1, 1]){ const w = cyl(1.75, 1.75, 1.3, 20, k, s * 2.4, 1.75, z, g); w.rotation.z = Math.PI / 2; const h = cyl(0.8, 0.8, 1.4, 14, gr, s * 2.4, 1.75, z, g); h.rotation.z = Math.PI / 2; } return ex(g); }
  function createSlidePosts(){ const g = new THREE.Group(); for (const s of [-1, 1]){ cyl(0.42, 0.42, 15, 12, pl(C.blu), s * 5.9, -4.6, 0, g); cyl(0.60, 0.60, 0.5, 12, pl(C.yel), s * 5.9, 2.9, 0, g); ball(g, 0.62, pl(C.red), s * 5.9, 3.4, 0); } box(12.4, 0.5, 0.7, pl(C.blu), 0, -1.5, 0, g); return ex(g); }
  function createHoop(v){ const g = new THREE.Group(), m = pl(RAINBOW[v % 7]); const a = ring(g, 6.3, 0.34, m, 0, 0.4, 0, Math.PI); a.scale.y = 1.12; for (let i = 0; i < 3; i++) ball(g, 0.55, pl(RAINBOW[(v + 2 + i) % 7]), (i - 1) * 3.6, i === 1 ? 7.5 : 6.3, 0); for (const s of [-1, 1]) cyl(0.34, 0.34, 9, 10, m, s * 6.3, -3.9, 0, g); return ex(g); }
  function createTower(v){ const g = new THREE.Group(), K = [[C.red, C.yel, C.blu], [C.pur, C.grn, C.org]][v % 2]; for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) cyl(0.42, 0.42, 21, 10, pl(K[2]), x, 10, z, g); for (const y of [6.5, 13]) box(7.6, 0.6, 7.6, mat(C.wood, 0.8), 0, y, 0, g); for (const s of [-1, 1]) for (const y of [8.2, 14.7]) box(0.4, 2.6, 6.6, pl(K[1]), s * 3.5, y, 0, g); const r = new THREE.Mesh(new THREE.ConeGeometry(6.6, 5, 4), pl(K[0])); r.rotation.y = Math.PI / 4; r.position.y = 23; g.add(r); const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 13.6, 4], [2, 11, 9], [-2, 7, 12], [-1, 2, 16]].map(p => new V3(...p))), 26, 1.5, 12), pl(K[1])); g.add(t); return ex(g); }
  function createSwing(){ const g = new THREE.Group(), m = pl(C.grn), y = pl(C.yel); for (const z of [-7, 7]) for (const s of [-1, 1]){ const q = cyl(0.36, 0.36, 15.5, 10, m, s * 2.7, 7.2, z, g); q.rotation.z = s * 0.36; } const b = cyl(0.36, 0.36, 15, 10, m, 0, 14.4, 0, g); b.rotation.x = Math.PI / 2; const P = [new THREE.Group(), new THREE.Group()]; P.forEach((p, i) => { p.position.set(0, 14.2, i ? 3.2 : -3.2); g.add(p); for (const s of [-1, 1]) cyl(0.08, 0.08, 9.6, 6, pl('#c9d2de'), 0, -4.8, s * 1.3, p); box(1.6, 0.35, 3.1, y, 0, -9.6, 0, p); }); return ex(g, { sw: P }); }

  // --- park
  function createFlower(v){ const g = new THREE.Group(), st = mat('#3f9a3a', 0.9), pc = pl([C.pnk, '#ffffff', C.yel, C.red, C.pur][v % 5], 0.7), H = 6.2 + (v % 3) * 1.5; cyl(0.24, 0.32, H, 8, st, 0, H / 2, 0, g); for (const s of [-1, 1]){ const l = ball(g, 1.5, st, s * 1.1, 1.7 + (s > 0 ? 0.9 : 0), 0, 1, 0.16, 0.45); l.rotation.z = s * 0.55; } const h = new THREE.Group(); h.position.set(0, H, 0); h.rotation.x = 0.55; g.add(h); if (v % 5 === 3){ for (let i = 0; i < 5; i++){ const a = i * TAU / 5; ball(h, 1.1, pc, Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6, 0.75, 1.4, 0.75); } } else { for (let i = 0; i < 9; i++){ const a = i * TAU / 9, q = ball(h, 1.0, pc, Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55, 1.15, 0.24, 0.52); q.rotation.y = -a; } ball(h, 0.95, pl('#ffb61f', 0.8), 0, 0.2, 0, 1, 0.55, 1); } return ex(g); }
  function createBench(){ const g = new THREE.Group(), w = mat('#d08a48', 0.75), k = pl('#4b5566', 0.5); for (const z of [-7.4, 7.4]){ box(4.8, 0.7, 0.8, k, 0, 6.0, z, g); box(0.8, 6.2, 0.8, k, 1.9, 3.0, z, g); box(0.8, 13.5, 0.8, k, -2.2, 6.6, z, g); box(4.4, 0.6, 0.8, k, 0.2, 9.0, z, g); } for (let i = 0; i < 4; i++) box(1.1, 0.45, 18, w, -1.6 + i * 1.28, 6.5, 0, g); for (let i = 0; i < 3; i++) box(0.45, 1.25, 18, w, -2.0, 9.2 + i * 1.65, 0, g); return ex(g, { mirrorOnRight: true }); }
  function createTrunk(v){ const g = new THREE.Group(), b = mat('#9a6538', 0.95), l = mat(['#4fb24a', '#68c24f', '#3fa35a'][v % 3], 0.9); cyl(2.3, 3.6, 24, 14, b, 0, 11, 0, g); for (let i = 0; i < 5; i++){ const a = i * TAU / 5, q = cyl(0.6, 1.5, 4.5, 8, b, Math.cos(a) * 3.3, 0.9, Math.sin(a) * 3.3, g); q.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95); } ball(g, 8.5, l, 0, 27, 0, 1, 0.8, 1); for (let i = 0; i < 5; i++){ const a = i * TAU / 5 + v; ball(g, 5.6, l, Math.cos(a) * 6.5, 24 + (i % 2) * 2.5, Math.sin(a) * 6.5); } if (v % 2){ ball(g, 1.35, pl(C.ink, 0.9), 3.0, 9.5, 0, 0.35, 1.2, 1); } return ex(g); }
  function createBlades(){ const g = new THREE.Group(), A = mat('#58b23c', 0.9), B = mat('#85cf4c', 0.9); for (let i = 0; i < 13; i++){ const h = 1.8 + hash(i) * 2.6, q = new THREE.Mesh(new THREE.ConeGeometry(0.26, h, 4), i % 2 ? A : B); q.position.set((hash(i * 3) - 0.5) * 3.4, h / 2 - 0.1, (hash(i * 7) - 0.5) * 4.2); q.rotation.set((hash(i * 5) - 0.5) * 0.6, i, (hash(i * 9) - 0.5) * 0.6); q.scale.z = 0.35; g.add(q); } return ex(g); }
  function createLadybug(){ const g = new THREE.Group(), r = pl(C.red, 0.3), k = pl(C.ink, 0.5); ball(g, 1.9, r, 0, 1.3, 0, 1, 0.78, 1.15); ball(g, 1.1, k, 0, 1.2, 1.9); for (const [x, z] of [[-0.9, 0.7], [0.9, 0.7], [-1.0, -0.8], [1.0, -0.8], [0, -0.1]]) ball(g, 0.46, k, x, 2.55 - Math.abs(x) * 0.35, z, 1, 0.3, 1); for (const s of [-1, 1]){ ball(g, 0.30, pl(C.wht, 0.3), s * 0.45, 1.7, 2.75); ball(g, 0.15, k, s * 0.45, 1.72, 3.0); const a = cyl(0.06, 0.06, 1.3, 6, k, s * 0.5, 2.6, 2.4, g); a.rotation.set(0.5, 0, -s * 0.4); for (let i = 0; i < 3; i++){ const q = cyl(0.11, 0.11, 1.5, 6, k, s * 1.9, 0.5, -1 + i, g); q.rotation.z = s * 0.8; } } return ex(g); }
  function createPigeon(){ const g = new THREE.Group(), b = mat('#9aa6bd', 0.8), d = mat('#6b7690', 0.8), n = mat('#5fa88f', 0.5), o = pl(C.org, 0.5); ball(g, 2.1, b, 0, 3.3, 0, 0.85, 0.8, 1.35); const t = box(1.8, 0.35, 2.6, d, 0, 3.3, -3.4, g); t.rotation.x = -0.2; for (const s of [-1, 1]){ ball(g, 1.6, d, s * 1.45, 3.5, -0.5, 0.35, 0.65, 1.35); cyl(0.14, 0.14, 1.9, 7, o, s * 0.65, 0.95, 0.2, g); box(0.7, 0.14, 1.1, o, s * 0.65, 0.08, 0.5, g); } const H = new THREE.Group(); H.position.set(0, 4.5, 1.9); g.add(H); cyl(0.75, 1.15, 2.2, 12, n, 0, 0.6, 0, H); ball(H, 1.0, b, 0, 1.9, 0.15); const k = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 8), o); k.position.set(0, 1.8, 1.35); k.rotation.x = Math.PI / 2; H.add(k); for (const s of [-1, 1]){ ball(H, 0.24, pl('#ffb347', 0.3), s * 0.78, 2.1, 0.6); ball(H, 0.13, pl(C.ink, 0.2), s * 0.9, 2.1, 0.7); } return ex(g, { head: H }); }

  // --- street
  function createHouse(v){ const g = new THREE.Group(), w = mat(['#ffd9a8', '#bfe3f5', '#ffc4c9', '#d9efb5'][v % 4], 0.9), r = mat(['#e0574a', '#3f7fc4', '#8c5ad0', '#e88a2a'][v % 4], 0.8), wh = pl(C.wht, 0.8), gl = pl('#8fd4ff', 0.2), dr = pl([C.grn, C.red, C.yel, C.blu][v % 4], 0.6); box(13, 17, 17, w, -7, 8.3, 0, g); const R = new THREE.Mesh(new THREE.CylinderGeometry(0, 13.6, 9, 4), r); R.rotation.y = Math.PI / 4; R.position.set(-7, 21.2, 0); g.add(R); box(0.5, 8.4, 4.4, dr, -0.45, 4.2, 0, g); ball(g, 0.35, pl(C.yel, 0.3), 0.1, 4.2, 1.5); box(2.4, 0.8, 6, wh, 0.6, 0.3, 0, g); for (const z of [-5.6, 5.6]) for (const y of [5.2, 12.6]){ box(0.5, 4.4, 4.2, wh, -0.45, y, z, g); box(0.6, 3.5, 3.3, gl, -0.38, y, z, g); box(0.7, 0.35, 3.3, wh, -0.3, y, z, g); } box(1.5, 1.1, 5, mat('#a86a38'), 0.1, 2.3, 5.6, g); for (let i = 0; i < 4; i++) ball(g, 0.75, pl([C.pnk, C.yel, C.red, '#ffffff'][i], 0.8), 0.2, 3.3, 4 + i * 1.1); box(2, 6, 2, mat('#c97a5a'), -11, 23, 4, g); return ex(g, { mirrorOnRight: true }); }
  function createCar(v){ const g = new THREE.Group(), b = pl([C.red, '#4fb6e8', C.yel, '#8fd06a'][v % 4], 0.25), k = pl('#2d2f38', 0.7), gl = pl('#bfeaff', 0.12), w = pl(C.wht, 0.3); box(7.4, 3.6, 17, b, 0, 4.2, 0, g); ball(g, 4.2, b, 0, 6.0, -0.8, 0.86, 1.0, 1.35); ball(g, 4.0, gl, 0, 6.5, -0.8, 0.90, 0.86, 1.28); box(6.6, 0.7, 7.6, b, 0, 9.9, -0.9, g); for (const s of [-1, 1]){ for (const z of [-5.4, 5.4]){ const q = cyl(2.25, 2.25, 1.6, 22, k, s * 3.4, 2.25, z, g); q.rotation.z = Math.PI / 2; const h = cyl(1.1, 1.1, 1.7, 16, w, s * 3.4, 2.25, z, g); h.rotation.z = Math.PI / 2; } const e = ball(g, 0.95, lit('#fff3c4', 1.2), s * 2.4, 4.6, 8.4); void e; box(1.7, 0.8, 0.3, lit('#ff4a3a', 1.4), s * 2.5, 4.8, -8.5, g); } box(5.6, 0.7, 0.5, w, 0, 3.0, 8.6, g); return ex(g); }
  function createLight(){ const g = new THREE.Group(), k = pl('#3b4252', 0.5), y = pl('#ffc52e', 0.5); cyl(0.5, 0.7, 20, 12, k, 0, 9.8, 0, g); const a = cyl(0.35, 0.35, 9, 10, k, -4.2, 18.8, 0, g); a.rotation.z = Math.PI / 2; box(2.3, 6.6, 1.8, y, -8.4, 17.6, 0, g); ball(g, 0.85, pl('#7a2a2a', 0.4), -8.4, 19.7, 0.8); ball(g, 0.85, pl('#7a682a', 0.4), -8.4, 17.6, 0.8); ball(g, 0.9, lit('#3dff7a', 2.4), -8.4, 15.5, 0.9); halo(g, '#4dff88', 5, 0.5, -8.4, 15.5, 1.9); box(2.2, 2.9, 1.3, y, 0.2, 8.6, 0.9, g); return ex(g, { mirrorOnLeft: true }); }
  function createZebra(){ const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.85 }); for (let i = 0; i < 8; i++) box(0.72, 0.022, 5.2, w, -4.2 + i * 1.2, 0.012, 0, g); return ex(g); }
  function createCone(){ const g = new THREE.Group(), o = pl('#ff6a1f', 0.5), w = pl(C.wht, 0.5); box(2.6, 0.35, 2.6, o, 0, 0.17, 0, g); cyl(0.25, 1.05, 3.7, 16, o, 0, 2.1, 0, g); cyl(0.56, 0.72, 0.75, 16, w, 0, 2.3, 0, g); return ex(g); }
  function createHydrant(){ const g = new THREE.Group(), r = pl(C.red, 0.35), y = pl(C.yel, 0.4); cyl(1.0, 1.15, 4.2, 16, r, 0, 2.2, 0, g); cyl(1.35, 1.35, 0.4, 16, r, 0, 0.3, 0, g); ball(g, 1.15, r, 0, 4.4, 0, 1, 0.75, 1); cyl(0.3, 0.3, 0.6, 8, y, 0, 5.4, 0, g); for (const s of [-1, 1]){ const q = cyl(0.5, 0.5, 0.9, 12, y, s * 1.25, 3.0, 0, g); q.rotation.z = Math.PI / 2; } return ex(g); }
  function createFence(){ const g = new THREE.Group(), w = pl('#fffdf5', 0.8); for (let i = 0; i < 8; i++){ box(0.35, 4.2, 1.05, w, 0, 2.1, -6.9 + i * 1.97, g); const t = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.9, 4), w); t.rotation.y = Math.PI / 4; t.scale.x = 0.35; t.position.set(0, 4.65, -6.9 + i * 1.97); g.add(t); } for (const y of [1.3, 3.1]) box(0.25, 0.5, 15.8, w, 0.28, y, 0, g); return ex(g); }
  function createBunting(v){ const g = new THREE.Group(); for (const s of [-1, 1]) cyl(0.28, 0.34, 11.5, 10, pl(RAINBOW[(v + (s > 0 ? 3 : 0)) % 7]), s * 6.2, 5.6, 0, g); for (let i = 0; i < 13; i++){ const t = i / 12, q = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.35, 3), pl(RAINBOW[(i + v) % 7], 0.7)); q.position.set(-6 + t * 12, 11.0 - Math.sin(t * Math.PI) * 1.5, 0); q.rotation.x = Math.PI; q.scale.z = 0.2; g.add(q); } return ex(g); }

  /* Little people on the pavement: a kicking scooter kid and a pram */
  function kid(g, y, c, hair, k){
    const sk = mat('#f8c49a', 0.7), cl = pl(c, 0.8), hr = mat(hair, 0.9), ink = pl(C.ink, 0.3); const b = new THREE.Group(); b.position.y = y; b.scale.setScalar(k || 1); g.add(b);
    ball(b, 0.33, cl, 0, 0.50, 0, 1, 1.25, 0.85); ball(b, 0.40, sk, 0, 1.18, 0); ball(b, 0.43, hr, 0, 1.28, 0.06, 1, 0.85, 1); for (const s of [-1, 1]) ball(b, 0.05, ink, s * 0.14, 1.18, -0.38); return b;
  }
  function createScooter(v){
    const g = new THREE.Group(), K = [[C.blu, C.yel, '#5a3820'], [C.pnk, C.wht, '#2c2430'], [C.grn, C.org, '#c9803a']][v % 3], m = pl(K[0]), k = pl('#2d2f38', 0.7), w = [];
    box(0.42, 0.10, 1.35, m, 0, 0.30, 0.1, g); const st = cyl(0.045, 0.045, 1.35, 8, pl('#dfe5ee', 0.3), 0, 0.92, -0.62, g); st.rotation.x = 0.12; const hb = cyl(0.045, 0.045, 0.72, 8, k, 0, 1.56, -0.56, g); hb.rotation.z = Math.PI / 2;
    for (const z of [-0.72, 0.74]){ const a = new THREE.Group(); a.position.set(0, 0.18, z); g.add(a); const q = cyl(0.18, 0.18, 0.12, 14, k, 0, 0, 0, a); q.rotation.z = Math.PI / 2; box(0.14, 0.30, 0.06, pl(K[1]), 0, 0, 0, a); w.push(a); }
    const b = kid(g, 0.66, K[1], K[2]); for (const s of [-1, 1]){ const q = cyl(0.07, 0.07, 0.68, 8, pl(K[1], 0.8), s * 0.27, 0.72, -0.28, b); q.rotation.x = 1.15; } cyl(0.09, 0.08, 0.62, 8, pl('#3c4a66', 0.8), -0.11, 0.60, 0, g);
    const L = new THREE.Group(); L.position.set(0.15, 0.86, 0.05); g.add(L); cyl(0.09, 0.08, 0.80, 8, pl('#3c4a66', 0.8), 0, -0.40, 0, L); box(0.15, 0.12, 0.32, pl(C.red), 0, -0.80, -0.06, L);
    return ex(g, { wheels: w, kick: L });
  }
  function createPram(v){
    const g = new THREE.Group(), K = [[C.pnk, '#fff0f5'], ['#6fc7f0', '#f0fbff'], ['#ffd05c', '#fff8e0']][v % 3], m = pl(K[0], 0.7), l = pl(K[1], 0.8), k = pl('#3b3f4c', 0.5), w = [];
    const t = ball(g, 0.72, m, 0, 0.98, 0, 0.72, 0.62, 1.1); void t; const h = new THREE.Mesh(new THREE.SphereGeometry(0.74, 20, 12, 0, Math.PI, 0, Math.PI), m); h.scale.set(0.78, 0.95, 1); h.position.set(0, 1.18, 0.10); h.rotation.set(-0.35, 0, 0); g.add(h); ball(g, 0.58, l, 0, 1.20, -0.25, 0.75, 0.35, 0.95);
    ball(g, 0.25, mat('#f8c49a', 0.7), 0, 1.52, -0.12); ball(g, 0.27, l, 0, 1.60, -0.06, 1, 0.8, 1); ring(g, 0.07, 0.03, pl(C.red), 0, 1.47, -0.38); for (const s of [-1, 1]) ball(g, 0.03, pl(C.ink), s * 0.09, 1.55, -0.35);
    for (const s of [-1, 1]){ const a = cyl(0.04, 0.04, 1.3, 7, k, s * 0.42, 1.32, 0.92, g); a.rotation.x = 0.75; const q = cyl(0.04, 0.04, 1.2, 7, k, s * 0.42, 0.55, 0, g); q.rotation.x = 1.0; } const bar = cyl(0.055, 0.055, 0.95, 8, k, 0, 1.78, 1.36, g); bar.rotation.z = Math.PI / 2;
    for (const z of [-0.52, 0.52]){ const a = new THREE.Group(); a.position.set(0, 0.24, z); g.add(a); for (const s of [-1, 1]){ const q = ring(a, 0.21, 0.05, k, s * 0.44, 0, 0); q.rotation.y = Math.PI / 2; box(0.04, 0.38, 0.05, l, s * 0.44, 0, 0, a); box(0.04, 0.05, 0.38, l, s * 0.44, 0, 0, a); } w.push(a); }
    return ex(g, { wheels: w });
  }
  function createFinish(){
    const g = new THREE.Group(); const c = [C.red, C.yel, C.blu, C.grn];
    for (const s of [-1, 1]){ for (let i = 0; i < 4; i++) box(3.1, 2.7, 3.1, pl(c[(i + (s > 0 ? 2 : 0)) % 4]), s * 7.4, 1.35 + i * 2.7, 0, g); const r = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.6, 4), pl(C.pur)); r.rotation.y = Math.PI / 4; r.position.set(s * 7.4, 15.6, 0); g.add(r); cyl(0.1, 0.1, 2.6, 6, pl(C.wht), s * 7.4, 18.3, 0, g); box(1.7, 1.0, 0.1, pl(C.red), s * 7.4 + 0.9, 19.1, 0, g); }
    const t = paint(1024, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); RAINBOW.forEach((q, i) => gr.addColorStop(i / 6, q)); x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++){ x.fillStyle = (i + j) % 2 ? '#fff' : '#2a2233'; x.fillRect(i * 32, j * 20, 32, 20); x.fillRect(i * 32, h - 40 + j * 20, 32, 20); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 128px sans-serif'; x.lineWidth = 22; x.strokeStyle = '#2a2233'; x.strokeText('★ FINISH ★', w / 2, h / 2 + 4); x.fillStyle = '#fffdf0'; x.fillText('★ FINISH ★', w / 2, h / 2 + 4); });
    const b = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.0, 2.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); b.position.set(0, 9.4, 0); g.add(b); for (let i = 0; i < 7; i++) ball(g, 0.85, pl(RAINBOW[i]), -5.1 + i * 1.7, 11.5, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ball(g, 1.0, pl(RAINBOW[(i * 2 + (s > 0 ? 1 : 0)) % 7], 0.25), s * (10.2 + (i % 2) * 1.3), 7 + i * 1.6, (i % 3 - 1) * 1.2, 1, 1.18, 1);
    const tape = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 5.8, 1.35, 0); g.add(p); box(5.8, 0.34, 0.05, pl(C.red, 0.7), -s * 2.9, 0, 0, p); return p; });
    return ex(g, { tape });
  }

  function makePools(makePool, makeVariantPool){
    return {
      tkBlocks: makeVariantPool(v => createBlocks(v), 12, 3), tkArch: makeVariantPool(v => createBlockArch(v), 6, 3), tkStack: makePool(() => createStacker(), 5), tkTeddy: makePool(() => createTeddy(), 4), tkCrayon: makePool(() => createCrayons(), 6), tkSofa: makePool(() => createSofa(), 4), tkTable: makePool(() => createTable(), 3), tkDuck: makePool(() => createDuck(), 5), tkDoor: makePool(() => createRoomDoor(), 1),
      tkBucket: makeVariantPool(v => createBucket(v), 9, 3), tkCastle: makePool(() => createCastle(), 5), tkDump: makePool(() => createDump(), 4), tkPosts: makePool(() => createSlidePosts(), 32), tkHoop: makeVariantPool(v => createHoop(v), 10, 7), tkTower: makeVariantPool(v => createTower(v), 8, 2), tkSwing: makePool(() => createSwing(), 6),
      tkFlower: makeVariantPool(v => createFlower(v), 40, 5), tkBench: makePool(() => createBench(), 6), tkTrunk: makeVariantPool(v => createTrunk(v), 14, 3), tkBlades: makePool(() => createBlades(), 46), tkBug: makePool(() => createLadybug(), 5), tkPigeon: makePool(() => createPigeon(), 6),
      tkHouse: makeVariantPool(v => createHouse(v), 24, 4), tkCar: makeVariantPool(v => createCar(v), 8, 4), tkLight: makePool(() => createLight(), 6), tkZebra: makePool(() => createZebra(), 7), tkCone: makePool(() => createCone(), 14), tkHydrant: makePool(() => createHydrant(), 6), tkFence: makePool(() => createFence(), 32), tkBunting: makeVariantPool(v => createBunting(v), 9, 7),
      tkScooter: makeVariantPool(v => createScooter(v), 6, 3), tkPram: makeVariantPool(v => createPram(v), 3, 3), tkFinish: makePool(() => createFinish(), 1)
    };
  }

  /* =====================================================================
     4. Frame update
     ===================================================================== */
  const SKY = ['#2f9be8', '#86d0f6', '#fff0c4', '#7cc454', true, 'country_hills', 'clear_valley'];
  const _fog = new THREE.Color(), _c = new THREE.Color(); let fogD = 0.002, alive = false;
  function look(d, dt, fresh){
    const z = zoneOf(d), room = z === 'room', t = fresh || !alive ? 1 : Math.min(1, dt * 2.6); alive = true;
    _fog.lerp(_c.set(room ? '#f6e6cc' : '#cfeafa'), t); fogD += ((room ? 0.0042 : 0.0015) - fogD) * t; COMMON.uFog.value.copy(_fog); COMMON.uFogD.value = fogD;
    return { zone: z, rig: room ? 'trike_room' : 'trike_out', sky: SKY, fog: _fog, fogD, sun: room ? '#fff0d8' : '#fff4da', si: room ? 0.80 : 0.92, hi: room ? 0.66 : 0.60, outside: true, horizon: !room };
  }
  // bubble slots every 5 m; slot position is fixed, popped slots are remembered per race
  const BUB = 5, popped = new Set(); let raceRef = null, popN = 0, passN = 0;
  const slot = s => { const c = hash(s * 1.37) < 0.46, lat = c ? (hash(s * 7.1) - 0.5) * 1.1 : (hash(s * 3.3) < 0.5 ? -1 : 1) * (1.5 + hash(s * 5.9) * 2.1); return { lat, h: 0.95 + hash(s * 2.3) * 0.95, r: 0.42 + hash(s * 9.7) * 0.34 }; };
  const runners = [0, 1, 2, 3, 4, 5, 6].map(i => ({ off: 24 + i * 19, k: 0.55 + hash(i * 3.1) * 0.24, side: i % 2 ? 1 : -1 }));

  function update(ctx){
    const { scene, pools: P, sample, meD, dt, v, now, race } = ctx, E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit;
    build(scene);
    if (raceRef !== race){ raceRef = race; popped.clear(); popN = passN = 0; runners.forEach((r, i) => { r.off = 24 + i * 19; }); }
    S.wall.update(sample, meD, -40, ROOM, (d, o, info) => { [-46, -0.1, -46, 38, -45.5, 38, 45.5, 38, 46, 38, 46, -0.1].forEach((q, i) => { o[i] = q; }); info[0] = 46; info[1] = info[2] = 0; });
    S.rMat.update(sample, meD, -40, ROOM, road(0)); S.rSand.update(sample, meD, ROOM, SLIDE0, road(0)); S.rSlide.update(sample, meD, SLIDE0, PARK, road(1.35)); S.rBrick.update(sample, meD, PARK, STREET, road(0)); S.rStreet.update(sample, meD, STREET, END + 420, road(0));
    S.gWood.update(sample, meD, -40, ROOM, ground(0)); S.gSand.update(sample, meD, ROOM, SLIDE0 - 40, ground(0.5)); S.gRubber.update(sample, meD, SLIDE0 - 40, PARK, ground(0.8)); S.gPark.update(sample, meD, PARK, STREET, ground(1)); S.gStreet.update(sample, meD, STREET, END + 420, ground(0.6));
    S.wL.update(sample, meD, STREET, END + 420, walkProf(-1)); S.wR.update(sample, meD, STREET, END + 420, walkProf(1)); S.bL.update(sample, meD, SLIDE0, PARK, slipProf(-1)); S.bR.update(sample, meD, SLIDE0, PARK, slipProf(1));
    const sd = s => s % 2 === 0 ? -1 : 1, turn = s => sd(s) < 0 ? 0 : Math.PI;
    // 1 living room
    grid(ctx, P.tkArch, 120, 70, 0, 980, () => [0, 0]); grid(ctx, P.tkBlocks, 46, 12, 0, 985, s => [sd(s) * (9.4 + hash(s) * 2.5), 0, hash(s * 3) * 0.9 - 0.4]);
    grid(ctx, P.tkDuck, 130, 36, 0, 985, s => [sd(s) * 10.5, 0, turn(s) + 0.5]); grid(ctx, P.tkStack, 128, 98, 0, 985, s => [-sd(s) * 12.5, 0]); grid(ctx, P.tkTeddy, 150, 58, 0, 985, s => [sd(s) * 16, 0, turn(s) - sd(s) * 0.5]); grid(ctx, P.tkCrayon, 92, 80, 0, 985, s => [sd(s) * 13, 0, hash(s) * 3]); grid(ctx, P.tkSofa, 190, 120, 0, 985, s => [sd(s) * 34, 0, turn(s)]); grid(ctx, P.tkTable, 210, 30, 0, 985, s => [-sd(s) * 29, 0, 0.2]);
    const one = (pool, d) => { ensure(pool); const m = pool[0]; if (d < meD - 20 || d > meD + 450) return null; const sp = sample(d); m.visible = true; m.position.set(sp.x, sp.y, sp.z); m.rotation.set(0, -sp.yaw, 0); return m; };
    one(P.tkDoor, ROOM);
    // 2 sandbox, slide and playground below
    grid(ctx, P.tkBucket, 58, 20, 1015, 1455, s => [sd(s) * (9.6 + hash(s) * 3), -0.2, hash(s) * 6]); grid(ctx, P.tkCastle, 105, 62, 1015, 1455, s => [-sd(s) * 16, -0.1, hash(s) * 1.5]); grid(ctx, P.tkDump, 118, 8, 1015, 1460, s => [sd(s) * 14, 0, 0.5 + hash(s) * 2]);
    grid(ctx, P.tkPosts, 16, 4, SLIDE0 + 4, PARK - 4, () => [0, 0]); grid(ctx, P.tkHoop, 64, 20, SLIDE0 + 10, PARK - 6, () => [0, 0]);
    grid(ctx, P.tkTower, 84, 30, SLIDE0 + 20, SLIDE1 - 20, s => [sd(s) * (19 + hash(s) * 5), -11, hash(s) * 6.28]); grid(ctx, P.tkSwing, 84, 72, SLIDE0 + 20, SLIDE1 - 20, s => [-sd(s) * 17, -11, 0.2]);
    for (const m of P.tkSwing) if (m.visible) m.userData.sw.forEach((p, i) => { p.rotation.z = Math.sin(now * 1.9 + i * 1.5 + m.position.x) * 0.6; });
    // 3 park
    grid(ctx, P.tkFlower, 11, 5, PARK + 6, STREET - 6, s => [(hash(s * 1.9) < 0.5 ? -1 : 1) * (7 + hash(s * 3.7) * 7), -0.1, hash(s) * 6.28, 0, Math.sin(now * 1.3 + s) * 0.05]); grid(ctx, P.tkBlades, 9, 2, PARK + 4, STREET - 4, s => [(hash(s * 5.3) < 0.5 ? -1 : 1) * (6.3 + hash(s * 2.1) * 9), -0.1, hash(s) * 6.28]);
    grid(ctx, P.tkBench, 120, 50, PARK + 10, STREET - 10, s => [sd(s) * 14.5, 0, turn(s)]); grid(ctx, P.tkTrunk, 52, 16, PARK + 10, STREET - 10, s => [sd(s) * (25 + hash(s) * 12), 0.5, hash(s) * 6.28]);
    grid(ctx, P.tkBug, 145, 84, PARK + 10, STREET - 10, s => [-sd(s) * 8.2, 0, -sd(s) * -0.7 + Math.PI]); grid(ctx, P.tkPigeon, 130, 110, PARK + 10, STREET - 10, s => [sd(s) * 9.5, 0, sd(s) < 0 ? 1.1 : -1.1]);
    for (const m of P.tkPigeon) if (m.visible){ const q = Math.sin(now * 5 + m.position.x); m.userData.head.position.z = 1.9 + (q > 0 ? q : 0) * 0.5; }
    // 4 street
    grid(ctx, P.tkHouse, 42, 14, STREET + 4, END + 380, s => [(s % 2 === 0 ? -1 : 1) * 23, 0, turn(s)]); grid(ctx, P.tkFence, 15.8, 6, STREET + 4, END + 380, s => [sd(Math.floor(s / 1)) * 13.2, 0.1, turn(s)]); grid(ctx, P.tkCar, 76, 46, STREET + 20, END - 30, s => [sd(s) * 17.6, 0, sd(s) < 0 ? 0 : Math.PI, 0, 0, 0.72]);
    grid(ctx, P.tkZebra, 96, 40, STREET - 60, END - 10, () => [0, 0]); grid(ctx, P.tkLight, 96, 48, STREET - 10, END - 10, s => [sd(s) * 10.4, 0.5, sd(s) < 0 ? Math.PI : 0, 0, 0, 0.72]); grid(ctx, P.tkCone, 38, 20, STREET + 10, END - 20, s => [-sd(s) * 11.3, 0.72, 0, 0, 0, 0.75]); grid(ctx, P.tkHydrant, 110, 70, STREET + 10, END - 20, s => [sd(s) * 11.2, 0.72, 0, 0, 0, 0.7]); grid(ctx, P.tkBunting, 62, 28, STREET + 30, END - 20, () => [0, 0]);
    const f = one(P.tkFinish, END); if (f){ const on = meD >= END - 0.5; f.userData.tape.forEach((p, i) => { p.rotation.y += ((on ? (i ? -1 : 1) * 1.3 : 0) - p.rotation.y) * Math.min(1, dt * 10); }); }
    // pavement traffic to overtake
    ensure(P.tkScooter); ensure(P.tkPram);
    runners.forEach((r, i) => {
      const m = i % 3 === 2 ? P.tkPram[(i / 3) | 0] : P.tkScooter[i - ((i / 3) | 0)]; if (!m || meD < STREET - 120) return; const d = meD + r.off; if (d < STREET + 6 || d > END - 12 || r.off < -14) return;
      const sp = sample(d), lat = r.side * (6.35 + (i % 3) * 0.55), pr = i % 3 === 2, sv = Math.max(2, v * r.k); m.visible = true; m.scale.setScalar(pr ? 1.45 : 1.40); m.position.set(sp.x + Math.cos(sp.yaw) * lat, sp.y + 0.74, sp.z - Math.sin(sp.yaw) * lat); m.rotation.set(0, -sp.yaw, Math.sin(now * 6 + i) * 0.05);
      for (const w of m.userData.wheels) w.rotation.x -= sv / 0.2 * dt; if (m.userData.kick) m.userData.kick.rotation.x = Math.sin(now * 7 + i) * 0.75;
    });
    // bubbles
    for (const b of bubbles) b.visible = false; let u = 0;
    if (meD > PARK - 420 && meD < STREET + 20){
      for (let s = Math.ceil(Math.max(PARK + 20, meD - 4) / BUB); u < 48; s++){ const d = s * BUB; if (d > Math.min(STREET - 10, meD + 190)) break; if (popped.has(s)) continue; const q = slot(s), sp = sample(d), b = bubbles[u++], x = q.lat + Math.sin(now * 0.8 + s) * 0.18, k = q.r * (1 + Math.sin(now * 3.1 + s * 2) * 0.03); b.visible = true; b.position.set(sp.x + Math.cos(sp.yaw) * x, sp.y + q.h + Math.sin(now * 1.1 + s * 1.7) * 0.16, sp.z - Math.sin(sp.yaw) * x); b.scale.set(k, k * (2 - (1 + Math.sin(now * 3.1 + s * 2) * 0.03)), k); }
      // giants drifting over the lawn
      for (let s = Math.ceil(Math.max(PARK + 10, meD - 8) / 26); u < bubbles.length; s++){ const d = s * 26; if (d > Math.min(STREET, meD + 330)) break; const sp = sample(d), side = s % 2 ? 1 : -1, lat = side * (8 + hash(s * 3) * 16), b = bubbles[u++], k = 1.3 + hash(s * 7) * 2.2; b.visible = true; b.position.set(sp.x + Math.cos(sp.yaw) * lat, sp.y + 4 + hash(s * 11) * 9 + Math.sin(now * 0.7 + s) * 0.7, sp.z - Math.sin(sp.yaw) * lat); b.scale.setScalar(k); }
    }
    if (E && dt > 0){ const R = Math.random, z = zoneOf(meD); if (z === 'room' && R() < dt * 8){ const sp = sample(meD + 6 + R() * 30), x = (R() - 0.5) * 24; E(sp.x + x, sp.y + 1 + R() * 7, sp.z, 0.1, 0.05, 0, { g: 0, life: 3, size: 0.03, shape: 0, color: '#fff3cc' }); } if (meD > END - 300 && R() < dt * 50){ const sp = sample(Math.min(END + 30, meD + 6 + R() * 40)), x = (R() - 0.5) * 14; E(sp.x + x, sp.y + 7 + R() * 4, sp.z, R() - 0.5, -0.5, 0, { g: 0.9, life: 3.4, size: 0.10 + R() * 0.06, shape: 6, color: RAINBOW[(R() * 7) | 0] }); } }
  }
  function hide(){ alive = false; if (S) for (const k in S) S[k].hide(); if (bubbles) for (const b of bubbles) b.visible = false; }

  /* ---- bubble popping and pavement overtakes: called once per simulation step ---- */
  function popFx(root, lat, h, n){
    const E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit; if (!E || !root) return; const R = Math.random, c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), x = root.position.x + c * lat, y = root.position.y + h, z = root.position.z - s * lat - 0.5;
    for (let i = 0; i < n; i++){ const a = i / n * TAU, v = 1.6 + R() * 1.4; E(x + Math.cos(a) * 0.4, y + Math.sin(a) * 0.4, z, Math.cos(a) * v, Math.sin(a) * v + 0.6, 0.5, { g: 3.2, life: 0.55 + R() * 0.3, size: 0.045 + R() * 0.05, shape: i % 3 ? 4 : 5, glow: i % 3 ? 0 : 1, color: ['#c9f1ff', '#ffd6ef', '#fff6bf', '#d8ffd9'][i % 4] }); }
  }
  function play(race, me, prev, dt, api){
    const Y = race.arcade;
    if (me.d > PARK && prev < STREET){
      race.riders.forEach((r, i) => {
        if (!(r.v > 0.5) || r.d < PARK + 15 || r.d > STREET) return; const from = r.me ? prev : r.d - r.v * dt;
        for (let s = Math.ceil((from + 0.7) / BUB); s * BUB <= r.d + 0.7; s++){
          if (s * BUB < PARK + 20 || popped.has(s)) continue; const q = slot(s); if (Math.abs(q.lat - r.lane) > 0.72 + q.r) continue; popped.add(s);
          const m = api.meshes[i]; if (m && m.root && m.root.visible && Math.abs(r.d - me.d) < 30) popFx(m.root, q.lat - r.lane, q.h, r.me ? 14 : 6);
          if (r.me){ popN++; if (api.SoundFX.bubblePop) api.SoundFX.bubblePop(popN); if (Y){ Y.sessionPts += Y.feverT > 0 ? 20 : 10; Y.fever = Math.min(100, Y.fever + 1.6); } if (popN % 10 === 0) api.popRideOn(`🫧 비눗방울 ${popN}개 톡톡! +${Y && Y.feverT > 0 ? 200 : 100}P`); }
        }
      });
    }
    if (me.d > STREET - 60) runners.forEach((r, i) => {
      if (me.d + r.off < STREET + 6 && r.off < 30) { r.off += me.v * dt * 0.2; } const was = r.off; r.off -= me.v * (1 - r.k) * dt;
      if (was > 0 && r.off <= 0 && me.d + r.off > STREET + 6 && me.d < END - 12){ passN++; if (Y){ Y.sessionPts += 40; Y.fever = Math.min(100, Y.fever + 5); Y.combo++; } if (api.SoundFX.hornSqueak && passN % 2 === 1) api.SoundFX.hornSqueak(1); honk(api.meshes[0]); api.popRideOn(`${i % 3 === 2 ? '👶 유모차' : '🛴 킥보드'} 추월! ${passN}대째 +40P`); }
      if (r.off < -16){ r.off += 120 + hash(passN * 3.1 + i) * 30; r.k = 0.52 + hash(passN * 1.7 + i * 5) * 0.27; }
    });
  }
  /* Playground pack: rivals jostle around the player (some ahead, some behind) so there is always somebody to chase.
     In the last kilometre they tire, and the cadence held there decides how many of them get passed. */
  function rivalPace(r, race, rpm, diff, dt){
    const R = race.riders, me = R[0], n = R.length - 1, i = R.indexOf(r) - 1, off = { easy: -22, normal: 0, hard: 14, pro: 30 }[diff] || 0;
    if (i === 0 && me.d > STREET && me.fin === null){ race.tkT = (race.tkT || 0) + dt; race.tkSum = (race.tkSum || 0) + dt * Math.max(0, Math.min(1, (rpm - 74) / 22)); }
    const kick = me.d > STREET ? sstep((me.d - STREET - 120) / 860) * ((race.tkSum || 0) / Math.max(0.1, race.tkT || 0)) : 0;
    const want = -32 + 88 * ((i * 5) % n) / Math.max(1, n - 1) + off + Math.sin(race.t * 0.045 + i * 2.1) * 9 - kick * 104;
    return lerp(1, 1 + Math.max(-0.26, Math.min(0.42, (want - (r.d - me.d)) / 70)), sstep(me.d / 250)) ;
  }
  function honk(m){ if (m) m.honkT = 0.55; }

  /* =====================================================================
     5. Ride-on toys
     ===================================================================== */
  const TRIKE_KITS = {
    cherry_red: { id: 'cherry_red', type: 'trike', name: '체리 레드',   icon: '🍒', sub: '빨강 바디 · 노랑 바퀴 · 하늘 술',   body: '#f0414f', trim: '#ffd22e', wheel: '#2f8ff0', seat: '#ffd22e', jersey: '#fffdf7', accent: '#f0414f', stripe2: '#38bdf8', helmet: '#ffd426' },
    lemon_bee:  { id: 'lemon_bee',  type: 'trike', name: '꿀벌 레몬',   icon: '🐝', sub: '노랑 바디 · 검정 포인트',           body: '#ffd22e', trim: '#3a2f45', wheel: '#ff8a1f', seat: '#3a2f45', jersey: '#ffd426', accent: '#3a2f45', stripe2: '#fffdf7', helmet: '#ffb61f' },
    sky_rocket: { id: 'sky_rocket', type: 'trike', name: '하늘 로켓',   icon: '🚀', sub: '파랑 바디 · 빨강 바퀴',             body: '#2f8ff0', trim: '#fffaf0', wheel: '#f0414f', seat: '#f0414f', jersey: '#00a8f0', accent: '#fffdf7', stripe2: '#fde047', helmet: '#38bdf8' },
    candy_pink: { id: 'candy_pink', type: 'trike', name: '솜사탕 핑크', icon: '🍭', sub: '핑크 바디 · 민트 바퀴',             body: '#ff7fb5', trim: '#fffaf0', wheel: '#4fd1b5', seat: '#9a5cf0', jersey: '#ff4d94', accent: '#fffdf7', stripe2: '#fde047', helmet: '#f9a8d4' },
    frog_green: { id: 'frog_green', type: 'trike', name: '개구리 그린', icon: '🐸', sub: '초록 바디 · 주황 바퀴',             body: '#36b85a', trim: '#ffd22e', wheel: '#ff8a1f', seat: '#ff8a1f', jersey: '#18c96c', accent: '#fde047', stripe2: '#fffdf7', helmet: '#4ade80' },
    grape_star: { id: 'grape_star', type: 'trike', name: '포도 별사탕', icon: '🍇', sub: '보라 바디 · 노랑 바퀴',             body: '#9a5cf0', trim: '#ffd22e', wheel: '#ffd22e', seat: '#ff7fb5', jersey: '#8b5cf6', accent: '#fde047', stripe2: '#fffdf7', helmet: '#c084fc' }
  };
  const TRIKE_KIT_LIST = Object.values(TRIKE_KITS), getTrikeKit = id => TRIKE_KITS[id] || TRIKE_KITS.cherry_red;
  const TYPES = ['car', 'trike', 'quad'], rivalRide = i => { const k = TRIKE_KIT_LIST[(i * 5 + 1) % 6], type = TYPES[i % 3]; return Object.assign({}, k, { id: k.id + '_' + type, type }); };
  const NICK = ['콧물대장 민준', '젤리도둑 서연', '낮잠거부 도윤', '양말한짝 지우', '까까주세요 하준', '공룡박사 이안', '유치원짱 수아', '우유수염 시우', '숨바꼭질 지호', '떼쓰기왕 예준', '곰돌이반장 하은', '세살형님 은우', '물웅덩이 채원', '간식탐정 유준', '엄마몰래 나은'];
  const pickRivals = list => { const n = NICK.slice().sort(() => Math.random() - 0.5); return list.map((r, i) => Object.assign({}, r, { name: `${{ car: '🚗', trike: '🚲', quad: '🚴' }[TYPES[(i + 1) % 3]]} ${n[i % n.length]}`, color: rivalRide(i + 1).body })); };

  let _pin = null, _blur = null;
  const blurTex = () => _blur || (_blur = paint(256, 256, g => { const n = 7; for (let i = 0; i < n; i++){ g.fillStyle = RAINBOW[i]; g.beginPath(); g.arc(128, 128, 124 - i * 15, 0, 7); g.fill(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(128, 128, 16, 0, 7); g.fill(); }));
  const pinTex = () => _pin || (_pin = paint(256, 256, g => { g.translate(128, 128); for (let i = 0; i < 48; i++){ g.rotate(TAU / 48); g.fillStyle = RAINBOW[i % 7] + (i % 2 ? 'ff' : 'a0'); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 124, 0, TAU / 46); g.fill(); } }));
  const blurDisc = (p, r, tex, x, ry) => { const q = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); q.position.x = x || 0; if (ry) q.rotation.y = ry; q.userData.noShadow = true; q.renderOrder = 6; p.add(q); return q; };
  function toyWheel(p, r, w, kit, x){ const k = pl('#33303c', 0.8), c = pl(kit.wheel, 0.35), h = pl(kit.trim, 0.35), t = cyl(r, r, w, 22, k, x, 0, 0, p); t.rotation.z = Math.PI / 2; const d = cyl(r * 0.74, r * 0.74, w + 0.03, 20, c, x, 0, 0, p); d.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++) box(w + 0.05, r * 1.30, r * 0.20, h, x, 0, 0, p).rotation.x = i * Math.PI / 3; const b = cyl(r * 0.22, r * 0.22, w + 0.09, 12, h, x, 0, 0, p); b.rotation.z = Math.PI / 2; }

  function buildRide(kit, skinHex, grad, texShadow){
    const FL = window.FUNRIDE_FLUME, root = new THREE.Group(), boatGroup = new THREE.Group(); root.add(boatGroup); const H = new THREE.Group(); boatGroup.add(H);
    const B = pl(kit.body, 0.30), T = pl(kit.trim, 0.35), K = pl('#33303c', 0.7), W = pl('#fffaf0', 0.4), soft = (c, r) => { const m = FL.mkToon(THREE, c, grad, { roughness: r || 0.3 }); return m; };
    const pts = (a, r, m, seg) => { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map(p => new V3(...p))), seg || 16, r, 10), m); H.add(q); return q; };
    const axle = (y, z) => { const g = new THREE.Group(); g.position.set(0, y, z); boatGroup.add(g); return g; };
    let wheelF, wheelR, discs = [];
    const blurT = blurTex();
    if (kit.type === 'car'){
      // ride-on car: one smooth plastic shell with a face
      const b = soft(kit.body, 0.25), bl = (r, x, y, z, a, c, d) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), b); q.position.set(x, y, z); q.scale.set(a, c, d); H.add(q); };
      bl(0.5, 0, 0.34, 0.12, 0.86, 0.44, 1.75); bl(0.42, 0, 0.42, -0.86, 0.98, 0.58, 0.95); bl(0.36, 0, 0.44, 0.78, 1.05, 0.66, 0.72);
      for (const s of [-1, 1]){ ball(H, 0.11, W, s * 0.20, 0.55, -1.18); ball(H, 0.055, K, s * 0.20, 0.56, -1.27); ball(H, 0.05, lit('#ff5a4a', 1.5), s * 0.26, 0.46, 1.03); box(0.06, 0.10, 0.9, T, s * 0.43, 0.34, 0.05, H); }
      box(0.44, 0.07, 0.06, W, 0, 0.36, -1.24, H); const hb = pts([[-0.28, 0.58, 0.92], [-0.30, 0.86, 1.02], [0.30, 0.86, 1.02], [0.28, 0.58, 0.92]], 0.045, T); void hb;
      wheelF = axle(0.20, -0.72); wheelR = axle(0.20, 0.68); for (const g of [wheelF, wheelR]) for (const s of [-1, 1]){ toyWheel(g, 0.20, 0.13, kit, s * 0.43); discs.push(blurDisc(g, 0.195, blurT, s * 0.515, Math.PI / 2)); }
    } else if (kit.type === 'quad'){
      // first "big kid" bike, training wheels still on
      pts([[0, 0.74, -0.62], [0, 0.44, -0.30], [0, 0.34, 0.02], [0, 0.34, 0.60]], 0.050, B); pts([[0, 0.74, -0.62], [0, 0.50, 0.06], [0, 0.34, 0.60]], 0.045, B); for (const s of [-1, 1]) pts([[s * 0.07, 0.80, -0.62], [s * 0.085, 0.55, -0.78], [s * 0.075, 0.33, -0.98]], 0.030, T);
      wheelF = axle(0.33, -0.98); toyWheel(wheelF, 0.33, 0.09, kit, 0); wheelR = axle(0.33, 0.62); toyWheel(wheelR, 0.33, 0.09, kit, 0); for (const g of [wheelF, wheelR]) for (const s of [-1, 1]) discs.push(blurDisc(g, 0.32, blurT, s * 0.075, Math.PI / 2));
      for (const s of [-1, 1]){ pts([[s * 0.06, 0.34, 0.62], [s * 0.30, 0.30, 0.66], [s * 0.34, 0.14, 0.66]], 0.022, K); const q = cyl(0.135, 0.135, 0.07, 16, T, s * 0.36, 0.135, 0.66, H); q.rotation.z = Math.PI / 2; } box(0.42, 0.26, 0.28, T, 0, 0.86, -0.92, H); ball(H, 0.13, mat('#b87a45', 0.9), 0, 1.06, -0.92); for (const s of [-1, 1]) ball(H, 0.05, mat('#b87a45', 0.9), s * 0.09, 1.17, -0.92);
    } else {
      pts([[0, 0.66, -0.46], [0, 0.56, -0.20], [0, 0.25, 0.10], [0, 0.24, 0.62]], 0.075, B, 20); for (const s of [-1, 1]){ pts([[s * 0.03, 0.72, -0.46], [s * 0.10, 0.62, -0.48], [s * 0.10, 0.40, -0.48]], 0.036, T); pts([[0, 0.24, 0.30], [s * 0.24, 0.22, 0.50], [s * 0.38, 0.22, 0.66]], 0.055, B); }
      box(0.62, 0.07, 0.26, T, 0, 0.27, 0.74, H); for (let i = 0; i < 3; i++) box(0.56, 0.02, 0.03, K, 0, 0.315, 0.67 + i * 0.07, H); cyl(0.20, 0.15, 0.24, 16, B, 0, 0.44, 0.82, H); ring(H, 0.20, 0.022, T, 0, 0.56, 0.82).rotation.x = Math.PI / 2; ball(H, 0.105, pl('#ffe14d', 0.3), -0.05, 0.59, 0.80); ball(H, 0.09, pl('#38bdf8', 0.3), 0.08, 0.58, 0.86);
      wheelF = axle(0.40, -0.48); toyWheel(wheelF, 0.385, 0.10, kit, 0); wheelR = axle(0.22, 0.66); for (const s of [-1, 1]){ toyWheel(wheelR, 0.22, 0.12, kit, s * 0.42); discs.push(blurDisc(wheelR, 0.215, blurT, s * 0.495, Math.PI / 2)); discs.push(blurDisc(wheelF, 0.375, blurT, s * 0.075, Math.PI / 2)); }
      // mud flap over the big wheel
      const fl = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.05, 8, 18, Math.PI * 0.75), B); fl.rotation.y = Math.PI / 2; fl.rotation.x = 0; fl.position.set(0, 0.40, -0.48); fl.scale.z = 1.7; H.add(fl);
    }
    // safety flag
    const fx = kit.type === 'car' ? 0.30 : -0.30, fz = kit.type === 'car' ? 0.92 : 0.80; cyl(0.014, 0.014, 1.35, 6, W, fx, 0.95, fz, H); const fg = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 3), pl('#ff8a1f', 0.6)); fg.rotation.z = fx > 0 ? -Math.PI / 2 : Math.PI / 2; fg.scale.z = 0.12; fg.position.set(fx + (fx > 0 ? 0.15 : -0.15), 1.53, fz); H.add(fg);
    // pinwheel on the left grip
    { const q = cyl(0.016, 0.016, 0.66, 6, W, -0.43, 1.12, -0.38, H); q.rotation.z = 0.38; } const pin = new THREE.Group(); pin.position.set(-0.56, 1.42, -0.33); boatGroup.add(pin); const blade = new THREE.Shape(); blade.moveTo(0, 0); blade.lineTo(0.25, 0.02); blade.quadraticCurveTo(0.20, 0.16, 0.02, 0.17); blade.closePath();
    for (let i = 0; i < 6; i++){ const q = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.015, bevelEnabled: false }), pl(RAINBOW[i], 0.5)); q.rotation.z = i * TAU / 6; pin.add(q); } ball(pin, 0.035, W, 0, 0, 0.03); const pinBlur = blurDisc(pin, 0.27, pinTex(), 0, 0); pinBlur.position.z = 0.04;
    // squeaky horn on the right
    const horn = new THREE.Group(); horn.position.set(0.16, 0.93, -0.40); boatGroup.add(horn); ball(horn, 0.075, pl('#f0414f', 0.35), 0, 0, 0.10); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 14), pl('#ffd22e', 0.3)); cone.rotation.x = Math.PI / 2; cone.position.z = -0.10; cone.rotation.x = Math.PI / 2; horn.add(cone);
    // ribbons at the grips
    const ribs = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.31, 0.84, -0.36); boatGroup.add(g); [0, 1, 2, 3].forEach(i => { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [s * (0.05 + i * 0.03), -0.03 + i * 0.02, 0.14], [s * (0.06 + i * 0.05), (i - 1.5) * 0.05, 0.30 + (i % 2) * 0.07]].map(p => new V3(...p))), 7, 0.014, 4), pl(RAINBOW[(i * 2 + (s > 0 ? 1 : 0)) % 7], 0.5)); g.add(q); }); return g; });
    const pilot = FL.buildSeatedPilot(kit, skinHex, THREE, grad, boatGroup);
    boatGroup.traverse(o => { const q = o.geometry && o.geometry.parameters; if (q && q.width === 0.62 && q.height === 0.42){ o.scale.set(0.72, 0.62, 1); o.position.y -= 0.08; } });   // low toy backrest
    if (texShadow){ const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.4), new THREE.MeshBasicMaterial({ map: texShadow, transparent: true, opacity: 0.42, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.035; sh.userData.noShadow = true; root.add(sh); }
    const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.00, 30), new THREE.MeshBasicMaterial({ color: '#ff7fb5', transparent: true, opacity: 0.60, side: THREE.DoubleSide, depthWrite: false })); auraRing.rotation.x = -Math.PI / 2; auraRing.position.y = 0.05; auraRing.visible = false; auraRing.userData.noShadow = true; root.add(auraRing);
    return { root, boatGroup, ...pilot, wheelF, wheelR, discs, pin, pinBlur, horn, ribL: ribs[0], ribR: ribs[1], auraRing, isTrike: true, kind: kit.type, rF: kit.type === 'car' ? 0.20 : kit.type === 'quad' ? 0.33 : 0.385, rR: kit.type === 'quad' ? 0.33 : 0.21, pitchSmooth: 0, wheelSpray: [], splashDrops: [], wob: 0, pinA: 0, honkT: 0, hue: 0 };
  }
  function pose(m, ph, moving, curve, grade){ window.FUNRIDE_FLUME.drivePilot(m, ph, moving, curve, false, grade, THREE); }
  function createRide3D(kit, skinHex, grad, texShadow){
    const H = window.FUNRIDE_HUMAN, colors = H.kitColors({ jersey: kit.jersey, accent: kit.accent, stripe2: kit.stripe2, helmet: kit.helmet, skinHex });
    const rig = window.FUNRIDE_ACTOR.instance('ride_' + kit.type + '_' + kit.id, () => H.dressPilot(buildRide(kit, skinHex, grad, texShadow), p => pose(p, Math.PI * 0.5, 0, 0, 0)), colors);
    rig.wob = Math.random() * TAU; rig.pinA = Math.random() * TAU; rig.honkT = 0; return rig;
  }
  function animateRide3D(m, r, dt, grade, curve, now, isDuel, fever){
    const v = r.v || 0, rpm = r.rpm || 0, moving = Math.min(1, v / 2.2), ph = r.phase || 0, B = m.boatGroup, z = zoneOf(r.d || 0), R = Math.random;
    pose(m, ph, moving, curve, grade);
    const mad = Math.max(0, Math.min(1, (rpm - 58) / 50)), sand = z === 'sand' ? 1 : 0;
    // waddle: every pedal stroke throws the toy from side to side, more on sand, more when sprinting
    const wob = Math.sin(ph) * (0.045 + mad * 0.055 + sand * 0.05) * moving + Math.sin(now * 37 + m.wob) * 0.008 * mad;
    B.rotation.z += (wob - curve * 0.35 - B.rotation.z) * Math.min(1, dt * 14); B.rotation.y = Math.sin(ph + 0.6) * (0.02 + mad * 0.035) * moving;
    B.rotation.x = Math.sin(ph * 2) * 0.014 * moving + (grade > 4 ? 0.05 : 0); B.position.y = Math.abs(Math.sin(ph)) * (0.018 + mad * 0.03) * moving - sand * 0.045;
    // wheels: true speed, then exaggerated until they melt into a rainbow disc
    const over = 1 + mad * mad * 2.2; m.wheelF.rotation.x -= v / m.rF * over * dt; m.wheelR.rotation.x -= v / m.rR * over * dt;
    const bl = Math.max(0, Math.min(1, (rpm - 72) / 26)) * moving; for (const d of m.discs) d.material.opacity = bl * 0.88;
    m.pinA += (v * 1.4 + Math.pow(rpm / 32, 2.1) * 2.0 * moving) * dt; m.pin.rotation.z = -m.pinA; m.pinBlur.material.opacity = Math.max(0, Math.min(0.85, (rpm - 66) / 34)) * moving; const ps = 1 + mad * 0.45; m.pin.scale.set(ps, ps, 1);
    const fl = Math.sin(now * (9 + mad * 16) + m.wob); m.ribL.rotation.set(-0.9 + Math.min(1, v / 8) * 0.95 + fl * 0.16, fl * 0.22, 0); m.ribR.rotation.set(-0.9 + Math.min(1, v / 8) * 0.95 - fl * 0.16, fl * 0.22, 0);
    if (m.honkT > 0){ m.honkT -= dt; const q = Math.abs(Math.sin(m.honkT * 22)); m.horn.scale.set(1 + q * 0.5, 1 + q * 0.5, 1 - q * 0.35); } else m.horn.scale.set(1, 1, 1);
    // rainbow chalk dust and bubbles from the back
    const E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit, o = m.root.position;
    if (E && dt > 0 && m.root.visible && o.z > -30 && o.z < 4 && moving > 0.25){
      const c = Math.cos(m.root.rotation.y), s = Math.sin(m.root.rotation.y), at = (x, zz) => [o.x + c * x + s * zz, o.z - s * x + c * zz], k = r.me ? 1 : 0.35, n = q => { const f = q * dt * k; return Math.floor(f) + (R() < f % 1 ? 1 : 0); };
      if (rpm > 74) for (let i = n(26 + mad * 74 + (fever ? 30 : 0)); i > 0; i--){ m.hue = (m.hue + 1) % 7; const sd = m.hue / 3 - 1, [x, zz] = at(sd * 0.42, 0.95); const puff = i % 3 === 0; E(x, o.y + 0.16 + R() * 0.14, zz, sd * 1.15 + (R() - 0.5) * 0.35, puff ? 0.3 + R() * 0.4 : 0.8 + R() * 1.1, 0.9 + R() * 1.2, puff ? { g: 0.2, life: 0.8 + R() * 0.4, size: 0.20 + R() * 0.10, shape: 0, grow: 3, glow: 1, color: RAINBOW[m.hue] } : { g: 3.6, life: 0.65 + R() * 0.35, size: 0.030 + R() * 0.035, shape: 6, color: RAINBOW[m.hue] }); }
      if (rpm > 84) for (let i = n(7 + mad * 9); i > 0; i--){ const [x, zz] = at((R() - 0.5) * 0.9, 0.9); E(x, o.y + 0.5 + R() * 0.4, zz, (R() - 0.5) * 1.8, 0.9 + R() * 1.1, 0.5, { g: -0.25, life: 1.5 + R(), size: 0.07 + R() * 0.09, shape: 3, color: R() < 0.5 ? '#c9f1ff' : '#ffd6ef' }); }
      if (sand) for (let i = n(34); i > 0; i--){ const [x, zz] = at((R() < 0.5 ? -1 : 1) * 0.42, 0.78); E(x, o.y + 0.05, zz, (R() - 0.5) * 1.3, 1.0 + R() * 1.5, 0.9 + R(), { g: 8.5, life: 0.55, size: 0.030 + R() * 0.035, shape: 6, color: R() < 0.5 ? '#e6bf76' : '#c99a52' }); }
    }
    if (m.auraRing){ const on = !!((r.me && fever) || isDuel); m.auraRing.visible = on; if (on){ const p = 1 + Math.sin(now * 13) * 0.07; m.auraRing.scale.set(p, p, 1); m.auraRing.material.color.set(isDuel ? '#f43f5e' : RAINBOW[Math.floor(now * 7) % 7]); } }
  }

  window.FUNRIDE_TRIKE = { TRIKE_KITS, TRIKE_KIT_LIST, getTrikeKit, rivalRide, pickRivals, createRide3D, animateRide3D, makePools, look, update, hide, zoneOf, play, honk, rivalPace };
})();
