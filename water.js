/* =========================================================================
   FUN-RIDE 3D (펀라) — Living Water (water.js v21)
   - 거스트너 파도  : the same Gerstner wave set runs in GLSL and in JS, so
                      swimmers, buoys and boats ride exactly on the surface
   - 노멀 맵        : three scrolling layers of a tiling ripple normal map
   - 평면 반사      : mirrored half-resolution render of the world (HQ)
   - 서브서피스     : sun glowing through wave crests + depth tinted body
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;
  const TAU = Math.PI * 2, LOOP = 512;     // every wave repeats after 512 m → no precision loss on 80 km courses

  /* wave: [direction across, direction along (integer cycles per 512 m), wavelength-derived, amplitude, steepness] */
  function makeWaves(list){
    return list.map(([kx, cyc, amp, steep]) => {
      const kz = cyc * TAU / LOOP, k = Math.hypot(kx, kz), w = Math.sqrt(9.81 * k);
      return { kx, kz, k, w, amp, q: Math.min(steep / (k * amp * list.length), 1.2) * amp, dx: kx / k, dz: kz / k };
    });
  }
  const OCEAN = makeWaves([[0.075, 17, 0.250, 0.62], [-0.115, 29, 0.150, 0.66], [0.210, 41, 0.085, 0.70], [-0.330, 66, 0.046, 0.70], [0.420, -92, 0.028, 0.65], [-0.800, 118, 0.015, 0.6]]);
  const LAKE = makeWaves([[0.16, 20, 0.040, 0.5], [-0.24, 37, 0.024, 0.5], [0.42, -58, 0.014, 0.5], [-0.70, 95, 0.008, 0.5]]);

  const glsl = (W, name) => `
    void ${name}( vec2 p, float t, float amp, out vec3 disp, out vec3 nrm ){
      disp = vec3( 0.0 ); nrm = vec3( 0.0, 1.0, 0.0 ); float f, s, c;
      ${W.map(w => `f = ${w.kx.toFixed(6)} * p.x + ${w.kz.toFixed(8)} * p.y - ${w.w.toFixed(6)} * t; s = sin( f ); c = cos( f );
      disp += amp * vec3( ${(-w.q * w.dx).toFixed(6)} * s, ${w.amp.toFixed(6)} * c, ${(-w.q * w.dz).toFixed(6)} * s );
      nrm += amp * vec3( ${(w.amp * w.kx).toFixed(6)} * s, ${(-w.q * w.k).toFixed(6)} * c, ${(w.amp * w.kz).toFixed(6)} * s );`).join('\n      ')}
      nrm = normalize( nrm );
    }`;
  /* Height of the displaced surface above world point (x,z): invert the sideways motion, then read the crest */
  function heightAt(W, x, z, t, amp){
    const Z = ((z % LOOP) + LOOP) % LOOP; let px = x, pz = Z, y = 0;
    for (let i = 0; i < 3; i++){
      let dx = 0, dz = 0; y = 0;
      for (const w of W){ const f = w.kx * px + w.kz * pz - w.w * t, s = Math.sin(f); dx -= w.q * w.dx * s; dz -= w.q * w.dz * s; y += w.amp * Math.cos(f); }
      px = x - dx * amp; pz = Z - dz * amp;
    }
    return y * amp;
  }

  /* ---- shared look ---- */
  const reflU = { tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 } };
  const SK = GFX.skyU, U = GFX.U;
  const LOOK = () => ({
    uTime: { value: 0 }, uAmp: { value: 1 }, uDeep: { value: new THREE.Color('#0a4a6a') }, uShallow: { value: new THREE.Color('#3aa0a8') }, uScatter: { value: new THREE.Color('#38d8b8') },
    uFoam: { value: 1 }, uRip: { value: 1 }, uFlow: { value: 0 }, uShoreA: { value: 1 }, uShoreB: { value: 0 },
    tNorm: { value: GFX.waterNormalTex }, uNoise: U.uNoise, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uUnlit: U.uUnlit, uTop: SK.uTop, uMid: SK.uMid, uBot: SK.uBot,
    fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.001 }, uFogSun: U.uFogSun, uSunAmt: SK.uSunAmt,
    tRefl: reflU.tRefl, uReflMat: reflU.uReflMat, uReflOn: reflU.uReflOn
  });
  const FRAG = `
    varying vec3 vW; varying vec3 vN; varying vec2 vP; varying float vH; varying float vShore; varying vec4 vR;
    uniform sampler2D tNorm, uNoise, tRefl; uniform float uTime, uReflOn, uFoam, uRip, uFlow, uUnlit, fogDensity, uSunAmt;
    uniform vec3 uDeep, uShallow, uScatter, uSunDir, uSunCol, uTop, uMid, uBot, fogColor, uFogSun;
    vec3 sky( vec3 d ){
      float h = max( d.y, 0.0 ); vec3 c = mix( uBot, uMid, smoothstep( 0.0, 0.17, h ) ); c = mix( c, uTop, smoothstep( 0.10, 0.62, h ) );
      float s = max( dot( d, uSunDir ), 0.0 ); return ( c + uSunCol * uSunAmt * ( pow( s, 6.0 ) * 0.10 + pow( s, 48.0 ) * 0.30 ) ) * uUnlit;
    }
    void main(){
      vec3 V = cameraPosition - vW; float dist = length( V ); V /= dist;
      vec2 fl = vec2( 0.0, uFlow * uTime );
      vec3 a = texture2D( tNorm, ( vP + fl ) / 8.0 + vec2( 0.021, 0.034 ) * uTime ).xyz * 2.0 - 1.0;
      vec3 b = texture2D( tNorm, ( vP.yx + fl.yx * 0.8 ) / 3.2 + vec2( -0.047, 0.026 ) * uTime ).xyz * 2.0 - 1.0;
      vec4 c4 = texture2D( tNorm, ( vP + fl * 1.1 ) / 25.6 + vec2( 0.006, -0.012 ) * uTime ); vec3 c = c4.xyz * 2.0 - 1.0;
      float far = smoothstep( 10.0, 170.0, dist );
      vec2 rip = ( a.xy * 0.42 + b.xy * 0.30 * ( 1.0 - far ) + c.xy * 0.42 ) * uRip * mix( 0.62, 0.30, far );
      vec3 N = normalize( vec3( vN.x + rip.x, vN.y, vN.z - rip.y ) );
      float ndv = max( dot( N, V ), 0.0 ), fr = 0.022 + 0.978 * pow( 1.0 - ndv, 5.0 ); fr = min( fr, 0.92 );
      vec3 Rf = reflect( -V, N ); Rf.y = abs( Rf.y );
      vec3 refl = sky( Rf );
      if ( uReflOn > 0.5 ){
        vec2 ruv = vR.xy / vR.w + ( N.xz - vN.xz * 0.4 ) * vec2( 0.16, 0.30 ) * mix( 1.0, 0.35, far );
        refl = texture2D( tRefl, clamp( ruv, 0.002, 0.998 ) ).rgb;
      }
      // Water body: shallow turquoise near the bank, deep tone outside, light from the sky
      float depth = 1.0 - exp( - vShore * 0.16 ); depth = mix( depth, 1.0, 0.25 * ( 1.0 - ndv ) );
      vec3 body = mix( uShallow, uDeep, depth );
      vec3 amb = mix( vec3( dot( uMid, vec3( 0.33 ) ) ), uMid, 0.4 ) * uUnlit * 0.75 + uSunCol * max( uSunDir.y, 0.12 ) * 0.95;
      float cau = texture2D( tNorm, vP / 4.0 + N.xz * 0.12 + uTime * 0.02 ).a * texture2D( tNorm, vP / 6.4 - uTime * 0.024 ).a;
      vec3 col = body * amb * ( 0.62 + 0.5 * N.y * 0.6 ) + body * uSunCol * cau * 2.6 * ( 1.0 - depth ) * uSunDir.y;
      // Subsurface scattering: low sun shining through the thin crest towards the viewer
      float back = pow( max( dot( V, - normalize( vec3( uSunDir.x, uSunDir.y * 0.25, uSunDir.z ) + N * 0.55 ) ), 0.0 ), 2.6 );
      col += uScatter * uSunCol * ( back * 1.9 + 0.20 ) * smoothstep( -0.10, 0.42, vH ) ;
      col = mix( col, refl, fr );
      // Sun glitter
      vec3 Hv = normalize( V + uSunDir ); float nh = max( dot( N, Hv ), 0.0 );
      col += uSunCol * uSunAmt * ( pow( nh, 620.0 ) * 26.0 + pow( nh, 90.0 ) * 0.55 ) * ( 0.3 + fr );
      // Foam: lacy edge at the bank and on breaking crests
      float lace = texture2D( tNorm, vP / 5.12 + N.xz * 0.05 + vec2( 0.0, uFlow * uTime / 5.12 ) ).a * 0.65 + texture2D( uNoise, vP / 8.0 + uTime * 0.01 ).b * 0.55;
      float edge = smoothstep( 1.55 + 0.5 * sin( uTime * 0.9 + vP.y * 0.35 ), 0.05, vShore );
      float crest = smoothstep( 0.22, 0.46, vH + ( c4.b - 0.5 ) * 0.22 );
      float foam = clamp( smoothstep( 0.62, 0.95, lace + edge * 0.62 ) * edge + smoothstep( 0.52, 0.86, lace + crest * 0.30 ) * crest * 0.75, 0.0, 1.0 ) * uFoam;
      col = mix( col, vec3( 0.92, 0.97, 1.0 ) * ( amb * 0.72 + uSunCol * 0.35 ), foam * 0.86 );
      float ff = 1.0 - exp( - fogDensity * fogDensity * dist * dist ), fs = max( dot( - V, uSunDir ), 0.0 );
      col = mix( col, fogColor + uFogSun * ( pow( fs, 5.0 ) * 0.7 + pow( fs, 24.0 ) ), ff );
      gl_FragColor = vec4( col, 1.0 );
    }`;

  /* =====================================================================
     River / canal / lake: a fine grid bent along the course spine on the GPU
     ===================================================================== */
  const N_SP = 62;
  const spineTex = new THREE.DataTexture(new Float32Array(N_SP * 4), N_SP, 1, THREE.RGBAFormat, THREE.FloatType);
  spineTex.magFilter = spineTex.minFilter = THREE.NearestFilter;
  let river = null, riverU = null;
  function buildRiver(scene){
    const na = 190, nc = 34, P = new Float32Array((na + 1) * (nc + 1) * 3), I = [];
    for (let i = 0; i <= na; i++) for (let j = 0; j <= nc; j++){ const k = (i * (nc + 1) + j) * 3; P[k] = j / nc; P[k + 1] = 0; P[k + 2] = i / na; }
    for (let i = 0; i < na; i++) for (let j = 0; j < nc; j++){ const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1; I.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    riverU = Object.assign(LOOK(), { tSpine: { value: spineTex }, uLat: { value: new THREE.Vector4(0, 1, 0, 0) }, uD: { value: 0 } });
    river = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: riverU, side: THREE.DoubleSide, vertexShader: `
      uniform sampler2D tSpine; uniform vec4 uLat; uniform float uD, uTime, uAmp; uniform mat4 uReflMat;
      varying vec3 vW; varying vec3 vN; varying vec2 vP; varying float vH; varying float vShore; varying vec4 vR;
      ${glsl(LAKE, 'waves')}
      vec4 sp( float i ){ return texture2D( tSpine, vec2( ( i + 0.5 ) / ${N_SP}.0, 0.5 ) ); }
      void main(){
        float along = pow( position.z, 1.75 ) * 470.0, idx = clamp( along / 8.0, 0.0, ${N_SP - 1.001} ), i0 = floor( idx ), f = idx - i0;
        vec4 A = sp( i0 ), B = sp( i0 + 1.0 ), S = mix( A, B, f );
        float sh = pow( position.x, 1.6 ), lat = mix( uLat.x, uLat.y, sh ); vShore = abs( lat - uLat.x ); if ( uLat.w > 0.5 ) vShore = min( vShore, abs( uLat.y - lat ) );
        if ( uLat.w > 0.5 ) lat = mix( uLat.x, uLat.y, position.x );
        if ( uLat.w > 0.5 ) vShore = min( abs( lat - uLat.x ), abs( uLat.y - lat ) );
        vP = vec2( lat, uD + along );
        vec3 d, n; waves( vP, uTime, uAmp * smoothstep( 0.0, 4.0, vShore ) * smoothstep( 240.0, 60.0, along ), d, n );
        float cs = cos( S.w ), sn = sin( S.w );
        vec3 w = vec3( S.x + cs * ( lat + d.x ), S.y + uLat.z + d.y, S.z - sn * ( lat + d.x ) - d.z );
        vN = vec3( n.x * cs, n.y, - n.z - n.x * sn ); vH = d.y * 2.2; vW = w; vR = uReflMat * vec4( w, 1.0 );
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`, fragmentShader: FRAG }));
    river.frustumCulled = false; river.visible = false; scene.add(river);
  }
  // env → [deep, shallow, scatter, wave amplitude, ripple, flow m/s, foam]
  const TONE = {
    hanriver:     ['#0b4668', '#2f93a0', '#2fae9c', 1.0, 1.0, 0.25, 0.8],
    coast:        ['#04709c', '#4fe3d6', '#46f0cc', 1.9, 1.15, 0.0, 1.0],
    calm_trail:   ['#3c6068', '#86aaa0', '#7fb0a0', 0.35, 0.45, 0.05, 0.25],
    venice_canal: ['#0a5c5c', '#48b59c', '#46c8a4', 0.8, 0.9, 0.15, 0.7],
    swiss_alps:   ['#0b7794', '#6fe6da', '#5cf0d8', 0.8, 0.85, 0.05, 0.6],
    japan_autumn: ['#0c5f6c', '#58c0b0', '#58d0b0', 0.9, 1.1, 1.3, 1.0],
    dino_flume:   ['#0787a6', '#5fe6ea', '#58f0e4', 1.0, 1.35, 4.2, 1.15]
  };
  const isWaterEnv = env => !!TONE[env];

  function updateRiver(scene, o){   // o: env, phase, spineX.., base d, levels
    if (!river) buildRiver(scene);
    const t = TONE[o.env];
    river.visible = !!t;
    if (!t) return;
    const D = spineTex.image.data;
    for (let i = 0; i < N_SP; i++){ D[i * 4] = o.spineX[i]; D[i * 4 + 1] = o.spineY[i]; D[i * 4 + 2] = o.spineZ[i]; D[i * 4 + 3] = o.spineYaw[i]; }
    spineTex.needsUpdate = true;
    const L = riverU.uLat.value;
    if (o.env === 'dino_flume') L.set(-4.82, 4.82, 0.03, 1);
    else if (o.env === 'japan_autumn') L.set(5.35, 5.25 + 86 * 0.36, o.levelR + 0.05, 0);
    else L.set(-5.30, -5.25 - 86, o.levelL, 0);
    river.userData.level = L.z;
    riverU.uD.value = ((o.baseD % LOOP) + LOOP) % LOOP;
    riverU.uAmp.value = t[3]; riverU.uRip.value = t[4]; riverU.uFlow.value = -t[5]; riverU.uFoam.value = t[6];
    riverU.uDeep.value.set(t[0]); riverU.uShallow.value.set(t[1]); riverU.uScatter.value.set(t[2]).multiplyScalar(0.55);
  }
  function hideRiver(){ if (river) river.visible = false; }

  /* =====================================================================
     Open ocean
     ===================================================================== */
  let ocean = null, oceanU = null;
  function createOcean(){
    const nx = 150, nz = 230, P = new Float32Array((nx + 1) * (nz + 1) * 3), I = [];
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++){
      const k = (i * (nx + 1) + j) * 3, u = j / nx * 2 - 1, v = i / nz;
      P[k] = Math.sign(u) * (Math.abs(u) * 14 + Math.pow(Math.abs(u), 3.2) * 420); P[k + 1] = 0; P[k + 2] = 16 - v * 46 - Math.pow(v, 3.4) * 440;
    }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++){ const a = i * (nx + 1) + j, b = a + 1, c = a + nx + 1; I.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    oceanU = Object.assign(LOOK(), { uD: { value: 0 } });
    oceanU.uDeep.value.set('#033a63'); oceanU.uShallow.value.set('#0f7ea6');
    ocean = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: oceanU, side: THREE.DoubleSide, vertexShader: `
      uniform float uD, uTime, uAmp; uniform mat4 uReflMat;
      varying vec3 vW; varying vec3 vN; varying vec2 vP; varying float vH; varying float vShore; varying vec4 vR;
      ${glsl(OCEAN, 'waves')}
      void main(){
        vec4 w = modelMatrix * vec4( position, 1.0 ); vP = vec2( w.x, w.z - uD ); vShore = 40.0;
        vec3 d, n; waves( vP, uTime, uAmp, d, n ); w.xyz += d;
        vN = n; vH = d.y; vW = w.xyz; vR = uReflMat * w; gl_Position = projectionMatrix * viewMatrix * w;
      }`, fragmentShader: FRAG.replace('float depth = 1.0 - exp( - vShore * 0.16 );', 'float depth = 1.0 - smoothstep( -0.30, 0.55, vH ) * 0.55;') }));
    ocean.frustumCulled = false; ocean.userData.level = 0;
    return ocean;
  }
  function updateOcean(meD, t, amp, deep, shallow, scatter){
    oceanU.uTime.value = t; oceanU.uAmp.value = amp; oceanU.uD.value = ((meD % LOOP) + LOOP) % LOOP;
    if (deep) oceanU.uDeep.value.copy(deep); if (shallow) oceanU.uShallow.value.copy(shallow); if (scatter) oceanU.uScatter.value.copy(scatter);
  }
  const oceanHeight = (x, zWorld, t, amp) => heightAt(OCEAN, x, zWorld, t, amp);

  /* =====================================================================
     Planar reflection
     ===================================================================== */
  let rt = null; const vcam = new THREE.PerspectiveCamera(), n = new THREE.Vector3(), p0 = new THREE.Vector3(), cp = new THREE.Vector3(), rot = new THREE.Matrix4(), view = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q4 = new THREE.Vector4(), size = new THREE.Vector2();
  GFX.pre.push((renderer, scene, camera, ctx, dt, setCam) => {
    const w = river && river.visible ? river : (ocean && ocean.visible && ocean.parent && ocean.parent.visible ? ocean : null);
    reflU.uReflOn.value = 0;
    if (!w) return;
    const u = w === river ? riverU : oceanU;
    if (w === river) u.uTime.value = U.uTime.value;
    u.fogColor.value.copy(scene.fog.color); u.fogDensity.value = scene.fog.density;
    if (!ctx.highQuality) return;
    // Plane follows the local road grade so canals on slopes still mirror correctly
    let slope = 0; if (w === river){ const Y = ctx.spineY; slope = (Y[8] - Y[2]) / 48; }
    n.set(0, 1, slope).normalize(); p0.set(0, w.userData.level, 0);
    cp.setFromMatrixPosition(camera.matrixWorld);
    view.subVectors(p0, cp); if (view.dot(n) > -0.05) return;
    view.reflect(n).negate().add(p0);
    rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cp); tgt.subVectors(p0, look).reflect(n).negate().add(p0);
    vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vcam.lookAt(tgt); vcam.near = camera.near; vcam.far = camera.far;
    vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert(); vcam.projectionMatrix.copy(camera.projectionMatrix);
    reflU.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    // Oblique near plane: drop everything under the surface
    plane.setFromNormalAndCoplanarPoint(n, p0); plane.applyMatrix4(vcam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant + 0.03);
    const pm = vcam.projectionMatrix, e = pm.elements; q4.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q4)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    renderer.getDrawingBufferSize(size); const W = Math.max(8, size.x >> 1), H = Math.max(8, size.y >> 1);
    if (!rt) rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    w.visible = false; setCam(vcam);
    renderer.setRenderTarget(rt); renderer.render(scene, vcam);
    w.visible = true;
    reflU.tRefl.value = rt.texture; reflU.uReflOn.value = 1;
    renderer.shadowMap.autoUpdate = false;      // this frame's shadow map is already up to date
  });

  window.FUNRIDE_WATER = { OCEAN, LAKE, heightAt, isWaterEnv, updateRiver, hideRiver, createOcean, updateOcean, oceanHeight };
})();
