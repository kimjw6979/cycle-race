/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Water (water.js v25-NGR)
   - 거스트너 파도  : identical Gerstner physics in GLSL & JS for swimmers/boats
   - 4중 마이크로 파문 : capillary detail + distance specular anti-aliasing
   - 비어-람베르트 수심 : physical depth absorption + refracted rocky/sandy bed
   - 이중 색수차 코스틱 : animated refracted underwater caustics in shallows
   - 입체 거품/급류  : aerated whitewater streaks (flume) & crest whitecaps
   - 평면 반사 블렌드 : half-res planar reflection + Rayleigh sky fallback
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;
  const TAU = Math.PI * 2, LOOP = 512;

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

  function heightAt(W, x, z, t, amp){
    const Z = ((z % LOOP) + LOOP) % LOOP; let px = x, pz = Z, y = 0;
    for (let i = 0; i < 3; i++){
      let dx = 0, dz = 0; y = 0;
      for (const w of W){ const f = w.kx * px + w.kz * pz - w.w * t, s = Math.sin(f); dx -= w.q * w.dx * s; dz -= w.q * w.dz * s; y += w.amp * Math.cos(f); }
      px = x - dx * amp; pz = Z - dz * amp;
    }
    return y * amp;
  }

  /* ---- shared photorealistic water shader ---- */
  const reflU = { tRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 } };
  const SK = GFX.skyU, U = GFX.U;
  const LOOK = () => ({
    uTime: { value: 0 }, uAmp: { value: 1 },
    uDeep: { value: new THREE.Color('#06364f') }, uShallow: { value: new THREE.Color('#289496') }, uScatter: { value: new THREE.Color('#2cd4b2') },
    uBed: { value: new THREE.Color('#7a7054') },
    uFoam: { value: 1 }, uShoreW: { value: 1 }, uRip: { value: 1 }, uFlow: { value: 0 }, uShoreA: { value: 1 }, uShoreB: { value: 0 }, uClarity: { value: 0.72 },
    tNorm: { value: GFX.waterNormalTex }, uNoise: U.uNoise, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uUnlit: U.uUnlit, uTop: SK.uTop, uMid: SK.uMid, uBot: SK.uBot,
    fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.001 }, uFogSun: U.uFogSun, uSunAmt: SK.uSunAmt,
    tRefl: reflU.tRefl, uReflMat: reflU.uReflMat, uReflOn: reflU.uReflOn
  });

  const FRAG = `
    varying vec3 vW; varying vec3 vN; varying vec2 vP; varying float vH; varying float vShore; varying vec4 vR;
    uniform sampler2D tNorm, uNoise, tRefl;
    uniform float uTime, uReflOn, uFoam, uShoreW, uRip, uFlow, uClarity, uUnlit, fogDensity, uSunAmt;
    uniform vec3 uDeep, uShallow, uScatter, uBed, uSunDir, uSunCol, uTop, uMid, uBot, fogColor, uFogSun;

    vec3 sky( vec3 d ){
      float h = max( d.y, 0.0 );
      float hz = pow( 1.0 - clamp( h, 0.0, 1.0 ), 3.4 );
      vec3 c = mix( uBot, uMid, smoothstep( 0.0, 0.18, h ) );
      c = mix( c, uTop, smoothstep( 0.09, 0.66, h ) );
      c = mix( c, uBot * 1.05, hz * 0.30 );
      float s = max( dot( d, uSunDir ), 0.0 );
      return ( c + uSunCol * uSunAmt * ( pow( s, 6.0 ) * 0.12 + pow( s, 44.0 ) * 0.34 ) ) * uUnlit;
    }

    void main(){
      vec3 V = cameraPosition - vW; float dist = length( V ); V /= max( dist, 0.001 );
      vec2 fl = vec2( 0.0, uFlow * uTime );
      float nearF = 1.0 - smoothstep( 4.0, 42.0, dist );
      float far = smoothstep( 12.0, 175.0, dist );

      // 4-octave multi-scale normal synthesis (swell + chop + wind ripple + capillary micro-glint)
      vec3 a = texture2D( tNorm, ( vP + fl ) / 7.8 + vec2( 0.022, 0.036 ) * uTime ).xyz * 2.0 - 1.0;
      vec3 b = texture2D( tNorm, ( vP.yx + fl.yx * 0.85 ) / 3.1 + vec2( -0.048, 0.028 ) * uTime ).xyz * 2.0 - 1.0;
      vec4 c4 = texture2D( tNorm, ( vP + fl * 1.15 ) / 24.0 + vec2( 0.007, -0.013 ) * uTime );
      vec3 c = c4.xyz * 2.0 - 1.0;
      vec3 cap = texture2D( tNorm, ( vP + fl * 1.35 ) / 1.15 + vec2( 0.075, -0.062 ) * uTime ).xyz * 2.0 - 1.0;

      // Subtle wind-gust calm/rippled surface patches
      float windPatch = 0.72 + 0.52 * texture2D( uNoise, vP * 0.014 + vec2( 0.004, 0.002 ) * uTime ).r;
      vec2 rip = ( a.xy * 0.42 + b.xy * 0.30 * ( 1.0 - far ) + c.xy * 0.38 + cap.xy * 0.22 * nearF ) * uRip * windPatch * mix( 0.66, 0.26, far );
      vec3 N = normalize( vec3( vN.x + rip.x, vN.y, vN.z - rip.y ) );

      // Physical dielectric Fresnel (water IOR = 1.333 -> F0 = 0.0204)
      float ndv = max( dot( N, V ), 0.0 );
      float fr = 0.0204 + 0.9796 * pow( 1.0 - ndv, 5.0 );
      fr = min( fr, 0.94 );

      // Reflection: half-res planar RT blended smoothly with physical sky near screen edges
      vec3 Rf = reflect( -V, N ); Rf.y = abs( Rf.y );
      vec3 skyRefl = sky( Rf );
      vec3 refl = skyRefl;
      if ( uReflOn > 0.5 ){
        vec2 rawRuv = vR.xy / max( vR.w, 0.0001 );
        vec2 ruv = rawRuv + ( N.xz - vN.xz * 0.35 ) * vec2( 0.14, 0.26 ) * mix( 1.0, 0.32, far );
        float edgeMask = smoothstep( 0.0, 0.06, ruv.x ) * smoothstep( 1.0, 0.94, ruv.x ) * smoothstep( 0.0, 0.06, ruv.y ) * smoothstep( 1.0, 0.94, ruv.y );
        vec3 planRefl = texture2D( tRefl, clamp( ruv, 0.002, 0.998 ) ).rgb;
        refl = mix( skyRefl, planRefl, edgeMask * mix( 0.92, 0.45, far ) );
      }

      // Optical depth + Beer-Lambert spectral absorption
      float depth = 1.0 - exp( - vShore * 0.18 );
      float optPath = depth / max( 0.28 + ndv * 0.72, 0.28 );
      vec3 absorb = exp( - optPath * vec3( 2.35, 0.78, 0.42 ) );
      vec3 body = mix( uShallow, uDeep, clamp( depth * 0.85 + ( 1.0 - ndv ) * 0.22, 0.0, 1.0 ) );

      vec3 amb = mix( vec3( dot( uMid, vec3( 0.33 ) ) ), uMid, 0.42 ) * uUnlit * 0.68 + uSunCol * max( uSunDir.y, 0.12 ) * 0.92;

      // Refracted underwater pebble/sand bed + dual-layer chromatic caustics visible in clear shallows
      vec2 refrP = vP + N.xz * ( 0.45 + 0.55 * depth );
      vec4 bedN1 = texture2D( uNoise, refrP * 0.14 );
      vec4 bedN2 = texture2D( uNoise, refrP * 0.62 );
      float pebbles = smoothstep( 0.25, 0.78, bedN1.b * 0.6 + bedN2.b * 0.4 );
      vec3 bedCol = uBed * ( 0.68 + 0.55 * pebbles + 0.22 * ( bedN2.r - 0.5 ) ) * amb;

      float cauR = texture2D( tNorm, refrP / 3.6 + vec2( 0.014, 0.0 ) + uTime * 0.024 ).a * texture2D( tNorm, refrP / 5.8 - uTime * 0.028 ).a;
      float cauG = texture2D( tNorm, refrP / 3.6 + uTime * 0.024 ).a * texture2D( tNorm, refrP / 5.8 - uTime * 0.028 ).a;
      float cauB = texture2D( tNorm, refrP / 3.6 - vec2( 0.014, 0.0 ) + uTime * 0.024 ).a * texture2D( tNorm, refrP / 5.8 - uTime * 0.028 ).a;
      vec3 caustics = vec3( cauR, cauG, cauB ) * uSunCol * 3.2 * max( uSunDir.y, 0.08 );

      float shallowVis = ( 1.0 - smoothstep( 0.15, 0.96, depth ) ) * uClarity * ( 1.0 - far * 0.7 );
      vec3 waterCol = body * amb * ( 0.58 + 0.42 * N.y ) + body * caustics * 0.55 * ( 1.0 - depth );
      vec3 col = mix( waterCol, ( bedCol + caustics * 0.95 ) * absorb + body * amb * ( 1.0 - absorb ), shallowVis );

      // Volumetric wave-crest subsurface scattering
      vec3 sssDir = normalize( vec3( uSunDir.x, uSunDir.y * 0.22, uSunDir.z ) + N * 0.52 );
      float back = pow( max( dot( V, - sssDir ), 0.0 ), 2.8 );
      float crestThin = smoothstep( -0.08, 0.38, vH ) * ( 0.45 + 0.55 * ( 1.0 - ndv ) );
      col += uScatter * uSunCol * ( back * 2.15 + 0.24 ) * crestThin;

      // Combine refracted body with reflection via physical Fresnel
      col = mix( col, refl, fr );

      // Specular AA sun glitter & micro-capillary bokeh sparkles
      vec3 Hv = normalize( V + uSunDir );
      float nh = max( dot( N, Hv ), 0.0 );
      float specPow = mix( 780.0, 180.0, far );
      float glintMask = smoothstep( 0.52, 0.88, cap.x * 0.5 + 0.5 ) * nearF;
      col += uSunCol * uSunAmt * ( pow( nh, specPow ) * mix( 32.0, 10.0, far ) + pow( nh, 95.0 ) * 0.52 + pow( nh, 1400.0 ) * 48.0 * glintMask ) * ( 0.28 + fr * 0.85 );

      // Multi-layer foam: shoreline lace, breaking wave whitecaps & rapid chute streaks
      float flowAbs = abs( uFlow );
      vec2 foamUv = vP + vec2( 0.0, uFlow * uTime );
      float laceA = texture2D( tNorm, foamUv / 4.6 + N.xz * 0.06 ).a;
      float laceB = texture2D( uNoise, foamUv / 7.2 + vec2( 0.01, uFlow * 0.05 ) * uTime ).b;
      float lace = laceA * 0.62 + laceB * 0.56;
      float edge = smoothstep( ( 1.65 + 0.45 * sin( uTime * 1.05 + vP.y * 0.38 ) ) * uShoreW, 0.04 * uShoreW, vShore );
      float crest = smoothstep( 0.20, 0.44, vH + ( c4.b - 0.5 ) * 0.24 );
      float streakN = texture2D( uNoise, vec2( vP.x * 0.48, ( vP.y + uFlow * uTime * 1.15 ) * 0.075 ) ).r;
      float rapids = smoothstep( 0.55, 0.88, streakN * 0.72 + laceA * 0.48 ) * smoothstep( 0.8, 3.8, flowAbs );
      float foam = clamp(
        smoothstep( 0.58, 0.92, lace + edge * 0.68 ) * edge +
        smoothstep( 0.48, 0.84, lace + crest * 0.36 ) * crest * 0.82 +
        rapids * 0.78,
        0.0, 1.0
      ) * uFoam;
      float foamLit = 0.55 + 0.45 * max( dot( N, uSunDir ), 0.0 );
      vec3 foamCol = mix( uShallow * 0.55 + vec3( 0.38, 0.46, 0.50 ), vec3( 0.96, 0.99, 1.0 ), foamLit ) * ( amb * 0.68 + uSunCol * 0.44 );
      col = mix( col, foamCol, foam * 0.90 );

      // Poster water: two flat tones, long drawn ripple strokes, crisp foam
      {
        float day = clamp( dot( uMid, vec3( 0.25, 0.55, 0.20 ) ) * 1.9, 0.16, 1.0 );
        vec3 cA = uShallow * 1.10 + vec3( 0.02, 0.07, 0.08 ), cB = mix( uDeep, uShallow, 0.42 ) + vec3( 0.0, 0.03, 0.06 );
        float tone = smoothstep( 0.46, 0.50, depth * 0.62 + texture2D( uNoise, ( vP + fl ) * vec2( 0.012, 0.006 ) ).r * 0.40 );
        vec3 fc = mix( cA, cB, tone );
        float st = texture2D( uNoise, vec2( vP.x * 0.045 + N.x * 0.05, ( vP.y + uFlow * uTime ) * 0.16 + uTime * 0.012 ) ).r;
        float aaS = fwidth( st ) + 0.004, swell = smoothstep( 0.02, 0.05, vN.x * 0.5 + vN.z * 0.5 );
        fc = mix( fc, fc * 1.14 + 0.015, swell * 0.7 );
        fc = mix( fc, mix( fc, vec3( 0.90, 0.99, 0.96 ), 0.55 ), smoothstep( 0.640 - aaS, 0.640 + aaS, st ) * ( 1.0 - far * 0.55 ) );
        fc = mix( fc, mix( uBot, uMid, 0.5 ), fr * 0.30 );
        fc = mix( fc, vec3( 0.97, 1.0, 0.98 ), smoothstep( 0.42, 0.50, foam ) * 0.92 );
        col = mix( fc * uUnlit * day, col, 0.06 );
      }
      // Atmospheric aerial perspective fog with Mie solar in-scattering
      float ff = 1.0 - exp( - fogDensity * fogDensity * dist * dist );
      float fs = max( dot( - V, uSunDir ), 0.0 );
      col = mix( col, fogColor + uFogSun * ( pow( fs, 6.0 ) * 0.52 + pow( fs, 28.0 ) * 0.85 ), clamp( ff, 0.0, 1.0 ) );
      gl_FragColor = vec4( col, 1.0 );
    }`;

  /* =====================================================================
     River / canal / lake / dino flume
     ===================================================================== */
  const N_SP = 62;
  const spineTex = new THREE.DataTexture(new Float32Array(N_SP * 4), N_SP, 1, THREE.RGBAFormat, THREE.FloatType);
  spineTex.magFilter = spineTex.minFilter = THREE.NearestFilter;
  let river = null, riverU = null;
  function buildRiver(scene){
    const na = 196, nc = 36, P = new Float32Array((na + 1) * (nc + 1) * 3), I = [];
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
        vec3 d, n; waves( vP, uTime, uAmp * smoothstep( 0.0, 3.6, vShore ) * smoothstep( 240.0, 60.0, along ), d, n );
        float cs = cos( S.w ), sn = sin( S.w );
        vec3 w = vec3( S.x + cs * ( lat + d.x ), S.y + uLat.z + d.y, S.z - sn * ( lat + d.x ) - d.z );
        vN = vec3( n.x * cs, n.y, - n.z - n.x * sn ); vH = d.y * 2.2; vW = w; vR = uReflMat * vec4( w, 1.0 );
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
      }`, fragmentShader: FRAG }));
    river.frustumCulled = false; river.visible = false; scene.add(river);
  }
  const TONE = {
    hanriver:     ['#0a364d', '#246d78', '#228b7e', 1.0, 1.05, 0.25, 0.78, '#54584c', 0.45],
    coast:        ['#03547a', '#29b8b4', '#2dd6be', 1.9, 1.20, 0.0,  1.05, '#a8966e', 0.85],
    calm_trail:   ['#29474e', '#62857c', '#5d9184', 0.35, 0.48, 0.05, 0.28, '#5a5a48', 0.55],
    swiss_alps:   ['#095d78', '#3fc4be', '#36d6c4', 0.8, 0.88, 0.05, 0.62, '#7d827a', 0.82],
    japan_autumn: ['#0a4c57', '#39998d', '#3cb096', 0.9, 1.15, 1.35, 1.05, '#685e4a', 0.76],
    dino_flume:   ['#075e75', '#2ec4c4', '#2dd8c8', 1.15, 1.48, 4.6, 1.25, '#5e664b', 0.80]
  };
  const isWaterEnv = env => !!TONE[env];

  function updateRiver(scene, o){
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
    riverU.uAmp.value = t[3]; riverU.uRip.value = t[4]; riverU.uFlow.value = -t[5]; riverU.uFoam.value = t[6]; riverU.uShoreW.value = o.env === 'dino_flume' ? 0.26 : 1;
    riverU.uDeep.value.set(t[0]); riverU.uShallow.value.set(t[1]); riverU.uScatter.value.set(t[2]).multiplyScalar(0.58);
    riverU.uBed.value.set(t[7]); riverU.uClarity.value = t[8];
  }
  function hideRiver(){ if (river) river.visible = false; }

  /* =====================================================================
     Open ocean (ocean_swim)
     ===================================================================== */
  let ocean = null, oceanU = null;
  function createOcean(){
    const nx = 154, nz = 234, P = new Float32Array((nx + 1) * (nz + 1) * 3), I = [];
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++){
      const k = (i * (nx + 1) + j) * 3, u = j / nx * 2 - 1, v = i / nz;
      P[k] = Math.sign(u) * (Math.abs(u) * 14 + Math.pow(Math.abs(u), 3.2) * 420); P[k + 1] = 0; P[k + 2] = 16 - v * 46 - Math.pow(v, 3.4) * 440;
    }
    for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++){ const a = i * (nx + 1) + j, b = a + 1, c = a + nx + 1; I.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    oceanU = Object.assign(LOOK(), { uD: { value: 0 } });
    oceanU.uDeep.value.set('#043659'); oceanU.uShallow.value.set('#148c9c'); oceanU.uBed.value.set('#969474'); oceanU.uClarity.value = 0.68;
    ocean = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: oceanU, side: THREE.DoubleSide, vertexShader: `
      uniform float uD, uTime, uAmp; uniform mat4 uReflMat;
      varying vec3 vW; varying vec3 vN; varying vec2 vP; varying float vH; varying float vShore; varying vec4 vR;
      ${glsl(OCEAN, 'waves')}
      void main(){
        vec4 w = modelMatrix * vec4( position, 1.0 ); vP = vec2( w.x, w.z - uD ); vShore = 40.0;
        vec3 d, n; waves( vP, uTime, uAmp, d, n ); w.xyz += d;
        vN = n; vH = d.y; vW = w.xyz; vR = uReflMat * w; gl_Position = projectionMatrix * viewMatrix * w;
      }`, fragmentShader: FRAG.replace('float depth = 1.0 - exp( - vShore * 0.18 );', 'float depth = clamp( 0.58 - smoothstep( -0.32, 0.52, vH ) * 0.44 + smoothstep( 10.0, 68.0, abs( vW.x ) ) * 0.36, 0.12, 1.0 );') }));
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
    return;   // drawn water does not mirror the scene, so the second render is skipped
    let slope = 0; if (w === river){ const Y = ctx.spineY; slope = (Y[8] - Y[2]) / 48; }
    n.set(0, 1, slope).normalize(); p0.set(0, w.userData.level, 0);
    cp.setFromMatrixPosition(camera.matrixWorld);
    view.subVectors(p0, cp); if (view.dot(n) > -0.05) return;
    view.reflect(n).negate().add(p0);
    rot.extractRotation(camera.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cp); tgt.subVectors(p0, look).reflect(n).negate().add(p0);
    vcam.position.copy(view); vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vcam.lookAt(tgt); vcam.near = camera.near; vcam.far = camera.far;
    vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert(); vcam.projectionMatrix.copy(camera.projectionMatrix);
    reflU.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(n, p0); plane.applyMatrix4(vcam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant + 0.03);
    const pm = vcam.projectionMatrix, e = pm.elements; q4.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q4)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    renderer.getDrawingBufferSize(size); const W = Math.max(8, size.x >> 1), H = Math.max(8, size.y >> 1);
    if (!rt) rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (rt.width !== W || rt.height !== H) rt.setSize(W, H);
    w.visible = false; setCam(vcam);
    renderer.setRenderTarget(rt); renderer.render(scene, vcam);
    w.visible = true;
    reflU.tRefl.value = rt.texture; reflU.uReflOn.value = 1;
    renderer.shadowMap.autoUpdate = false;
  });

  window.FUNRIDE_WATER = { OCEAN, LAKE, heightAt, isWaterEnv, updateRiver, hideRiver, createOcean, updateOcean, oceanHeight };
})();
