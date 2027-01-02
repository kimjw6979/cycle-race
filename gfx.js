/* =========================================================================
   FUN-RIDE 3D (펀라) — Toy-Film 3D Graphics Core (gfx.js v26-TOON)
   - 선형 색공간 + HDR 렌더 타깃(WebGL2 MSAA)        : Linear HDR pipeline
   - 물리 기반 대기 산란(Rayleigh/Mie) + 입체 구름   : Physical HDR Sky & PMREM IBL
   - 실사 마이크로 디테일 PBR + 동적 습윤(Wetness)   : Photorealistic Micro-Surface PBR
   - 화면 공간 접촉 그림자(Depth GTAO + 양방향 블러) : Screen-Space Ambient Occlusion
   - 그림자맵 레이마칭 볼류메트릭 태양광              : Henyey-Greenstein God-Rays
   - 물리 블룸 · ACES 필르믹 톤매핑 · CAS 선명화     : Cinematic Post-Processing
   Loaded right after three.js r128 and before every other game script.
   ========================================================================= */
(function(){
  if (typeof THREE === 'undefined') return;

  /* ---------------------------------------------------------------------
     1. Linear colour workflow: every '#rrggbb' in the game is authored in sRGB
     --------------------------------------------------------------------- */
  const s2l = c => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
  const l2s = c => (c < 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 0.41666) - 0.055);
  const CP = THREE.Color.prototype;
  const toLinear = c => { c.r = s2l(c.r); c.g = s2l(c.g); c.b = s2l(c.b); return c; };
  const _setHex = CP.setHex, _setStyle = CP.setStyle;
  CP.setHex = function(h){ _setHex.call(this, h); return toLinear(this); };
  CP.setStyle = function(s){
    if (/^(#|rgb|hsl)/i.test(s)){ _setStyle.call(this, s); return toLinear(this); }
    return _setStyle.call(this, s);
  };
  const clamp01 = x => Math.max(0, Math.min(1, x));
  CP.getHex = function(){
    return (Math.round(clamp01(l2s(this.r)) * 255) << 16) ^ (Math.round(clamp01(l2s(this.g)) * 255) << 8) ^ Math.round(clamp01(l2s(this.b)) * 255);
  };

  /* ---------------------------------------------------------------------
     2. Deterministic tiling procedural textures
     --------------------------------------------------------------------- */
  function hash(ix, iy, seed){
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(x, y, p, seed){
    const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0;
    const ux = tx * tx * tx * (tx * (tx * 6 - 15) + 10), uy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
    const ax = ((x0 % p) + p) % p, ay = ((y0 % p) + p) % p, bx = (ax + 1) % p, by = (ay + 1) % p;
    const a = hash(ax, ay, seed), b = hash(bx, ay, seed), c = hash(ax, by, seed), d = hash(bx, by, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(u, v, base, oct, seed){
    let s = 0, a = 0.5, n = 0, f = base;
    for (let o = 0; o < oct; o++){ s += a * vnoise(u * f, v * f, f, seed + o * 31); n += a; a *= 0.5; f *= 2; }
    return s / n;
  }
  function worley(u, v, p, seed){
    const x = u * p, y = v * p, x0 = Math.floor(x), y0 = Math.floor(y);
    let m = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++){
      const cx = x0 + i, cy = y0 + j, wx = ((cx % p) + p) % p, wy = ((cy % p) + p) % p;
      const dx = cx + hash(wx, wy, seed) - x, dy = cy + hash(wx, wy, seed + 7) - y;
      m = Math.min(m, dx * dx + dy * dy);
    }
    return 1 - Math.min(1, Math.sqrt(m));
  }
  function dataTex(size, fn){
    const d = new Uint8Array(size * size * 4);
    for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4){
      const c = fn(x / size, y / size);
      d[k] = clamp01(c[0]) * 255; d[k + 1] = clamp01(c[1]) * 255; d[k + 2] = clamp01(c[2]) * 255; d[k + 3] = clamp01(c[3]) * 255;
    }
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  }
  // R: smooth fbm  G: second fbm  B: puffy worley fbm  A: fine micro grain
  const noiseTex = dataTex(256, (u, v) => [
    fbm(u, v, 4, 5, 11), fbm(u, v, 5, 5, 57),
    worley(u, v, 5, 3) * 0.52 + worley(u, v, 10, 13) * 0.30 + worley(u, v, 21, 23) * 0.18,
    fbm(u, v, 24, 3, 91)
  ]);

  // Higher-definition tiling water-surface normal (RG) + ridge height (B) + cellular foam mask (A)
  const waterNormalTex = (function(){
    const N = 256, h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N;
      const r1 = 1 - Math.abs(fbm(u, v, 5, 4, 5) * 2 - 1);
      const r2 = 1 - Math.abs(fbm(u, v, 13, 3, 83) * 2 - 1);
      h[y * N + x] = r1 * r1 * 0.52 + r2 * r2 * 0.22 + fbm(u, v, 9, 4, 41) * 0.26;
    }
    const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
    return dataTex(N, (u, v) => {
      const x = Math.round(u * N), y = Math.round(v * N);
      const dx = (at(x - 1, y) - at(x + 1, y)) * 10.5, dy = (at(x, y - 1) - at(x, y + 1)) * 10.5, l = Math.hypot(dx, dy, 1);
      const foam = Math.pow(worley(u, v, 10, 77), 2.1) * 0.65 + Math.pow(worley(u, v, 22, 131), 2.4) * 0.35;
      return [dx / l * 0.5 + 0.5, dy / l * 0.5 + 0.5, at(x, y), foam];
    });
  })();

  // Fine rock / asphalt / soil aggregate normal map
  const grainNormalTex = (function(){
    const N = 256, h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N;
      h[y * N + x] = fbm(u, v, 28, 3, 7) * 0.65 + worley(u, v, 42, 9) * 0.25 + fbm(u, v, 64, 2, 149) * 0.10;
    }
    const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
    return dataTex(N, (u, v) => {
      const x = Math.round(u * N), y = Math.round(v * N);
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.8, dy = (at(x, y - 1) - at(x, y + 1)) * 2.8, l = Math.hypot(dx, dy, 1);
      return [dx / l * 0.5 + 0.5, dy / l * 0.5 + 0.5, 1 / l * 0.5 + 0.5, at(x, y)];
    });
  })();

  // Photorealistic Micro-Surface Detail Texture (replaces v24c polymer clay texture):
  // R/G: micro tangent slope, B: high-frequency organic/mineral height, A: micro-cavity AO
  const microTex = (function(){
    const N = 256, h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N;
      const macro  = fbm(u, v, 8, 3, 211);
      const grit   = fbm(u, v, 26, 3, 307);
      const pores  = worley(u, v, 32, 419);
      const ridge  = 1 - Math.abs(fbm(u, v, 14, 2, 509) * 2 - 1);
      h[y * N + x] = clamp01(macro * 0.34 + grit * 0.36 + pores * 0.18 + ridge * ridge * 0.12);
    }
    const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
    return dataTex(N, (u, v) => {
      const x = Math.round(u * N), y = Math.round(v * N);
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.1;
      const dy = (at(x, y - 1) - at(x, y + 1)) * 2.1;
      const hv = at(x, y);
      const cav = clamp01(0.78 + hv * 0.34);
      return [dx * 0.5 + 0.5, dy * 0.5 + 0.5, hv, cav];
    });
  })();

  /* ---------------------------------------------------------------------
     3. Shared uniforms + bump -> normal map conversion
     --------------------------------------------------------------------- */
  const U = {
    uSunDirV:  { value: new THREE.Vector3(0, 1, 0) },
    uSunDir:   { value: new THREE.Vector3(0, 1, 0) },
    uSunCol:   { value: new THREE.Color(1, 1, 1) },
    uFogSun:   { value: new THREE.Color(0, 0, 0) },
    uRimCol:   { value: new THREE.Color(0.35, 0.45, 0.58) },
    uUnlit:    { value: 1.9 },
    uTime:     { value: 0 },
    uWind:     { value: 1 },
    uNoise:    { value: noiseTex },
    uClay:     { value: microTex },   // alias preserved for backwards compatibility
    uMicro:    { value: microTex },
    uWetness:  { value: 0.0 },
    uWarm:     { value: 0.8 },
    uInkRes:   { value: 720 },
    uScroll:   { value: new THREE.Vector3() }
  };

  const normalCache = new WeakMap();
  function bumpToNormal(tex){
    if (!tex || !tex.image) return null;
    let n = normalCache.get(tex);
    if (n) return n;
    const img = tex.image, w = Math.min(512, img.width), h = Math.min(512, img.height);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const src = g.getImageData(0, 0, w, h), s = src.data, H = new Float32Array(w * h);
    let mean = 0;
    for (let i = 0; i < H.length; i++){ H[i] = (s[i * 4] + s[i * 4 + 1] + s[i * 4 + 2]) / 765; mean += H[i]; }
    mean /= H.length;
    let dev = 0;
    for (let i = 0; i < H.length; i++) dev += (H[i] - mean) * (H[i] - mean);
    dev = Math.sqrt(dev / H.length) || 1;
    const k = Math.min(2.8, 0.26 / dev) * 1.85;
    const out = g.createImageData(w, h), o = out.data;
    for (let y = 0; y < h; y++){
      const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, y0 = y * w;
      for (let x = 0; x < w; x++){
        const xl = (x + w - 1) % w, xr = (x + 1) % w;
        const dx = ((H[y0 + xl] - H[y0 + xr]) * 2 + H[yu + xl] - H[yu + xr] + H[yd + xl] - H[yd + xr]) * k;
        const dy = ((H[yd + x] - H[yu + x]) * 2 + H[yd + xl] - H[yu + xl] + H[yd + xr] - H[yu + xr]) * k;
        const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y0 + x) * 4;
        o[i] = (dx * l * 0.5 + 0.5) * 255; o[i + 1] = (dy * l * 0.5 + 0.5) * 255; o[i + 2] = (l * 0.5 + 0.5) * 255; o[i + 3] = 255;
      }
    }
    g.putImageData(out, 0, 0);
    n = new THREE.CanvasTexture(c);
    n.wrapS = tex.wrapS; n.wrapT = tex.wrapT; n.repeat.copy(tex.repeat); n.offset.copy(tex.offset); n.anisotropy = 8;
    normalCache.set(tex, n);
    return n;
  }

  /* Next-Gen Realism quality level with automatic GPU watchdog fallback:
       2 = full micro-surface PBR (bump + roughness + wetness + cavity)
       1 = micro-roughness + wetness + physical scatter (no derivative bump)
       0 = clean baseline PBR
     Force for testing via  ?ngr=0/1/2  (or legacy ?clay=0/1/2) */
  const ngrForced = (/[?&](?:ngr|clay)=([012])/.exec(location.search) || [])[1];
  let ngrLevel = ngrForced === undefined ? 1 : +ngrForced;   // cel paint needs no micro-surface textures
  const ngrLog = [], litMaterials = new Set();

  const MP = THREE.Material.prototype;
  const _setValues = MP.setValues;
  MP.setValues = function(v){
    if (v){
      if (v.map){ v.map.encoding = THREE.sRGBEncoding; if (v.map.anisotropy < 8) v.map.anisotropy = 8; }
      if (v.emissiveMap) v.emissiveMap.encoding = THREE.sRGBEncoding;
      if (this.isMeshStandardMaterial){
        v = Object.assign({}, v);
        delete v.envMap;                              // lit by live physical HDR sky PMREM
        if (v.bumpMap){
          const nt = bumpToNormal(v.bumpMap);
          if (nt){ v.normalMap = nt; const s = Math.min(1.25, 0.16 + (v.bumpScale || 0.05) * 3.8); v.normalScale = new THREE.Vector2(s, s); }
        }
        delete v.bumpMap; delete v.bumpScale;
      } else if (v.bumpMap === null) { v = Object.assign({}, v); delete v.bumpMap; delete v.bumpScale; }
    }
    return _setValues.call(this, v);
  };

  /* ---------------------------------------------------------------------
     4. Shader chunk upgrades shared by every built-in material
     --------------------------------------------------------------------- */
  const SC = THREE.ShaderChunk;
  SC.fog_pars_vertex = '#ifdef USE_FOG\n varying float fogDepth; varying vec3 vFogV;\n#endif';
  SC.fog_vertex = '#ifdef USE_FOG\n fogDepth = - mvPosition.z; vFogV = mvPosition.xyz;\n#endif';
  SC.fog_pars_fragment = SC.fog_pars_fragment.replace('varying float fogDepth;', 'varying float fogDepth; varying vec3 vFogV;\n uniform vec3 uSunDirV; uniform vec3 uFogSun;')
    .replace(/^/, '#define GFX_FOG_PARS\n');
  SC.fog_fragment = `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float hAtten = exp( - max( vFogV.y, 0.0 ) * 0.012 );
      float fogEff = fogDensity * mix( 0.72, 1.08, hAtten );
      float fogFactor = 1.0 - exp( - fogEff * fogEff * fogDepth * fogDepth );
    #else
      float fogFactor = smoothstep( fogNear, fogFar, fogDepth );
    #endif
    float fogS = max( dot( normalize( vFogV ), uSunDirV ), 0.0 );
    vec3 mieInscatter = uFogSun * ( pow( fogS, 6.0 ) * 0.52 + pow( fogS, 28.0 ) * 0.85 );
    vec3 aerialCol = fogColor + mieInscatter;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, aerialCol, clamp( fogFactor, 0.0, 1.0 ) );
  #endif`;

  // Physically grounded diffuse + organic SSS + chlorophyll backlit foliage + micro-roughness scatter
  SC.lights_physical_pars_fragment = SC.lights_physical_pars_fragment.replace(
    /reflectedLight\.directDiffuse \+= \( 1\.0 - clearcoatDHR \) \* irradiance \* BRDF_Diffuse_Lambert\( material\.diffuseColor \);/,
    `float celNL = dot( geometry.normal, directLight.direction );
    #ifdef GFX_LEAF
      float celB = 0.66 + 0.34 * smoothstep( 0.02, 0.10, celNL );
    #elif defined( GFX_GROUND )
      float celB = 0.92;
    #else
      // three flat tones: shade, mid, light — with only a hair of softness on the edges
      float celB = 0.14 + 0.52 * smoothstep( -0.03, 0.03, celNL ) + 0.34 * smoothstep( 0.46, 0.52, celNL );
      celB *= step( -0.03, celNL ) * 0.86 + 0.14;
    #endif
    reflectedLight.directDiffuse += celB * directLight.color * PI * BRDF_Diffuse_Lambert( material.diffuseColor );`);

  const NOISE_GLSL = `
    uniform sampler2D uNoise;
    float gnoise( vec2 p ){ return texture2D( uNoise, p ).r; }`;

  function forgetMaterial(e){ litMaterials.delete(e.target); }
  MP.onBeforeCompile = function gfxHook(shader){
    for (const k in U) if (!(k in shader.uniforms)) shader.uniforms[k] = U[k];
    const isStd = !!this.isMeshStandardMaterial;
    if (isStd){
      if (!litMaterials.has(this)){ litMaterials.add(this); this.addEventListener('dispose', forgetMaterial); }
      const ngr = ngrLevel;
      const D = this.defines || {};
      shader.vertexShader = shader.vertexShader
        .replace('#define STANDARD', `#define STANDARD
          uniform float uTime; uniform float uWind;
          #ifdef GFX_NGR_TEX
            varying vec3 vMicroP;
            varying vec3 vWorldNrm;
          #endif
          #ifdef GFX_PBR
            attribute vec4 aPBR; varying vec4 vPBR;
          #endif
          #ifdef GFX_PAT
            attribute vec4 aPat; varying vec4 vPat; varying vec3 vBind; varying vec3 vBindN; varying vec4 vKitC;
            uniform vec3 uKit[14];
          #endif
          #ifdef GFX_LEAF
            attribute float aSway;
          #endif`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef GFX_NGR_TEX
            vec4 microW = vec4( position, 1.0 );
            #ifdef GFX_PAT
              vMicroP = position * 3.6;
              vWorldNrm = normalize( mat3( modelMatrix ) * objectNormal + vec3( 0.0, 1e-4, 0.0 ) );
            #else
              #ifdef USE_INSTANCING
                microW = instanceMatrix * microW;
                vWorldNrm = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * objectNormal + vec3( 0.0, 1e-4, 0.0 ) );
              #else
                vWorldNrm = normalize( mat3( modelMatrix ) * objectNormal + vec3( 0.0, 1e-4, 0.0 ) );
              #endif
              microW = modelMatrix * microW;
              vMicroP = microW.xyz * 0.68;
            #endif
          #endif
          #ifdef GFX_PBR
            vPBR = aPBR;
          #endif
          #ifdef GFX_PAT
            vPat = aPat; vBind = position; vBindN = normal;
            vKitC = vec4( 0.0 );
            if ( aPat.x < -5.0 && aPat.y >= 0.0 ) vKitC = vec4( uKit[ int( aPat.y + 0.5 ) ], 1.0 );
          #endif
          #ifdef GFX_LEAF
            #ifdef USE_INSTANCING
              vec3 swO = instanceMatrix[3].xyz;
            #else
              vec3 swO = modelMatrix[3].xyz;
            #endif
            float swP = uTime * 1.45 + swO.x * 0.21 + swO.z * 0.17;
            float swGust = 0.72 + 0.45 * sin( uTime * 0.42 + swO.z * 0.04 );
            float swA = aSway * uWind * swGust;
            transformed.x += ( sin( swP ) * 0.11 + sin( swP * 2.5 + position.y * 1.4 ) * 0.04 ) * swA;
            transformed.z += ( cos( swP * 0.85 ) * 0.075 + sin( swP * 3.3 + position.x * 2.2 ) * 0.032 ) * swA;
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#define STANDARD', `#define STANDARD
          uniform vec3 uRimCol; uniform float uUnlit; uniform float uTime; uniform vec3 uScroll; uniform float uWetness; uniform float uWarm;
          #ifdef GFX_NGR_TEX
            uniform sampler2D uMicro;
            varying vec3 vMicroP;
            varying vec3 vWorldNrm;
          #endif
          #ifndef USE_FOG
            uniform vec3 uSunDirV;
          #endif
          ${NOISE_GLSL}
          float gSss = 0.0;
          float gToonK = 1.0;   // 1 = enrich paint colours, 0 = leave alone (skin)
          float gWetFactor = 0.0;
          float ngrRoughMask = 0.0;
          #ifdef GFX_PBR
            varying vec4 vPBR;
          #endif
          #ifdef GFX_PAT
            varying vec4 vPat; varying vec3 vBind; varying vec3 vBindN; varying vec4 vKitC;
            uniform vec3 uKit[14]; float gPatH = 0.0;
            vec3 gfxBump( vec3 P, vec3 N, float h ){
              vec3 sx = dFdx( P ), sy = dFdy( P ), r1 = cross( sy, N ), r2 = cross( N, sx ); float det = dot( sx, r1 );
              vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 );
              return normalize( abs( det ) * N - g );
            }
            ${PATTERNS.common || ''}
          #endif`)
        .replace('#include <map_fragment>', `
          #if defined( GFX_GROUND ) && defined( USE_MAP )
            // Multi-scale anti-tiling + organic colour variation + micro-aggregate relief
            vec2 gUv = vUv;
            float gN1 = gnoise( gUv * GFX_GROUND * 0.27 );
            float gN2 = gnoise( gUv.yx * GFX_GROUND * 1.13 + 0.37 );
            float gN3 = texture2D( uNoise, gUv * GFX_GROUND * 3.8 ).a;
            vec4 texelColor = mapTexelToLinear( texture2D( map, gUv, 1.1 ) );
            vec4 texelB = mapTexelToLinear( texture2D( map, gUv * 0.41 + 0.19 ) );
            texelColor.rgb = mix( texelColor.rgb, texelB.rgb, smoothstep( 0.38, 0.68, gN2 ) * GFX_MIXB );
            texelColor.rgb *= 0.97 + 0.08 * smoothstep( 0.46, 0.50, gN1 );   // large flat brush patches only
            
            #ifdef GFX_NUV
              
            #endif
            diffuseColor *= texelColor;
          #else
            #include <map_fragment>
          #endif`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          #ifdef GFX_PBR
            roughnessFactor = vPBR.x;
          #endif`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          #ifdef GFX_PBR
            metalnessFactor = vPBR.y; gSss = vPBR.z;
          #endif
          #ifdef GFX_PAT
            if ( vKitC.a > 0.5 ) diffuseColor.rgb = vKitC.rgb;
            GFX_PAT_CODE
          #endif
          #ifdef GFX_NGR
            float gMicroH = 0.5;
            float gMicroCav = 1.0;
            float gUpMask = 0.5;
            #ifdef GFX_NGR_TEX
              #if defined( GFX_GROUND ) && defined( USE_MAP )
                vec4 mSamp = texture2D( uMicro, vUv * 7.5 );
                gMicroH = mSamp.b; gMicroCav = mSamp.a;
                gUpMask = 0.92;
              #else
                vec3 mW = abs( normalize( vWorldNrm + vec3( 1e-4 ) ) );
                mW = pow( mW, vec3( 3.0 ) ); mW /= ( mW.x + mW.y + mW.z );
                vec4 mXY = texture2D( uMicro, vMicroP.xy * 0.65 );
                vec4 mZY = texture2D( uMicro, vMicroP.zy * 0.65 );
                vec4 mXZ = texture2D( uMicro, vMicroP.xz * 0.65 );
                vec4 mSamp = mXY * mW.z + mZY * mW.x + mXZ * mW.y;
                gMicroH = mSamp.b; gMicroCav = mSamp.a;
                gUpMask = saturate( vWorldNrm.y * 0.75 + 0.25 );
              #endif
            #endif
            // Realistic micro-surface roughness & subtle cavity contrast (preserves metals & glossy surfaces!)
            ngrRoughMask = smoothstep( 0.14, 0.36, roughnessFactor ) * ( 1.0 - metalnessFactor * 0.9 );
            roughnessFactor = clamp( roughnessFactor + ( gMicroH - 0.5 ) * 0.14 * ngrRoughMask, 0.06, 0.96 );
            diffuseColor.rgb *= mix( 1.0, 0.90 + 0.18 * gMicroCav, 0.0 );
            // Dynamic physical wetness: darkens porous albedo & creates realistic wet specular glints
            if ( uWetness > 0.01 ){
              float wetNoise = smoothstep( 0.28, 0.74, gMicroH * 0.65 + gUpMask * 0.55 );
              gWetFactor = clamp( uWetness * wetNoise * ( 1.0 - metalnessFactor * 0.75 ), 0.0, 0.92 );
              diffuseColor.rgb *= mix( 1.0, 0.64, gWetFactor * 0.72 );
              roughnessFactor = mix( roughnessFactor, 0.10, gWetFactor * 0.85 );
            }
          #endif
          // Toy-film paint: richer albedo and smoother, slightly glossier surfaces
          #if defined( GFX_PAT ) && defined( GFX_PBR )
            if ( vPat.x < -5.0 ) gToonK = 1.0 - 0.80 * step( 0.8, vPBR.z );
          #endif
          {
            float tMx = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), tMn = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
            float tS = ( tMx - tMn ) / max( tMx, 1e-4 ), tL = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
            diffuseColor.rgb = max( mix( vec3( tL ), diffuseColor.rgb, 1.0 + 0.14 * gToonK * ( 1.0 - 0.70 * smoothstep( 0.0, 0.08, diffuseColor.r - diffuseColor.g ) * step( diffuseColor.b, diffuseColor.g ) ) * smoothstep( 0.08, 0.38, tS ) * ( 1.0 - 0.55 * smoothstep( 0.70, 1.0, tS ) ) ), 0.0 );
            #if defined( GFX_GROUND ) && ! defined( GFX_PAINT )
              // slate-blue asphalt reads as clean neutral grey instead of navy
              float tBl = ( 1.0 - smoothstep( 0.84, 0.94, tS ) ) * step( diffuseColor.r, diffuseColor.b ) * step( diffuseColor.g, diffuseColor.b );
              diffuseColor.rgb = mix( diffuseColor.rgb, vec3( tL ), 0.93 * tBl * step( -0.5, uWarm ) );
              // keep lawns and meadows in the bright poster range
              float grn = smoothstep( 0.0, 0.03, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ) * ( 1.0 - smoothstep( 0.16, 0.34, tL ) );
              diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.55 + vec3( 0.030, 0.070, 0.004 ), grn * max( uWarm, 0.0 ) );
              // sunlit asphalt is painted warm olive-gold by day, neutral at night
              float aMx = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), aMn = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
              float asphalt = ( 1.0 - smoothstep( 0.25, 0.55, ( aMx - aMn ) / max( aMx, 1e-4 ) ) ) * ( 1.0 - smoothstep( 0.20, 0.42, tL ) );
              diffuseColor.rgb = mix( diffuseColor.rgb, ( vec3( 0.262, 0.206, 0.098 ) + tL * vec3( 1.45, 1.22, 0.70 ) ), asphalt * max( uWarm, 0.0 ) );
            #endif
            #ifdef GFX_PAT
              roughnessFactor = clamp( roughnessFactor * 0.86, 0.10, 0.66 );
            #endif
          }
          #ifdef GFX_PBR
            totalEmissiveRadiance += diffuseColor.rgb * vPBR.w * uUnlit;
            diffuseColor.rgb *= 1.0 - min( vPBR.w, 0.92 );
          #endif`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          #ifdef GFX_LEAF
            normal = normalize( vNormal );      // crown-shaped normals: never flip on back faces
          #endif`)
        .replace('#include <normal_fragment_maps>', `${D.GFX_NUV ? SC.normal_fragment_maps.replace(/vUv/g, '( vUv * GFX_NUV )') : '#include <normal_fragment_maps>'}
          #ifdef GFX_GROUND
            normal = normalize( vNormal );
            #ifdef DOUBLE_SIDED
              normal *= gl_FrontFacing ? 1.0 : - 1.0;
            #endif
          #elif defined( GFX_PAT )
            float ngrPatH = 0.0;
            #ifdef GFX_NGR_TEX
              ngrPatH += 0.0 * ( gMicroH - 0.5 ) * ngrRoughMask * ( 1.0 - gWetFactor * 0.6 );
            #endif
            
          #elif defined( GFX_NGR_TEX ) && ! defined( GFX_LEAF )
            // Distance-faded photorealistic micro-normal perturbation (safe straight-line math)
            float ngrH = 0.0 * ( gMicroH - 0.5 ) * ngrRoughMask * ( 1.0 - gWetFactor * 0.65 ) * ( 1.0 - smoothstep( 4.0, 38.0, vViewPosition.z ) );
            vec3 ngrDx = dFdx( vViewPosition );
            vec3 ngrDy = dFdy( vViewPosition );
            float ngrHx = dFdx( ngrH );
            float ngrHy = dFdy( ngrH );
            vec3 ngrR1 = cross( normal, ngrDy );
            vec3 ngrR2 = cross( ngrDx, normal );
            float ngrDet = - dot( ngrDx, ngrR1 );
            vec3 ngrG = ( ngrDet < 0.0 ? -1.0 : 1.0 ) * ( ngrHx * ngrR1 + ngrHy * ngrR2 );
            vec3 ngrN = abs( ngrDet ) * normal - ngrG;
            float ngrL = dot( ngrN, ngrN );
            normal = ngrL > 1e-20 ? ngrN * inversesqrt( max( ngrL, 1e-20 ) ) : normal;
          #endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          // Energy-conserving grazing Fresnel sky bounce + wet clearcoat sheen
          float ngrNdv = saturate( dot( normal, normalize( vViewPosition ) ) );
          float ngrFresnel = pow( 1.0 - ngrNdv, 4.2 );
          float ngrSunFace = 0.35 + 0.65 * saturate( dot( normal, uSunDirV ) + 0.35 );
          float ngrRimWeight = 0.0 * mix( 0.42, 0.95, 1.0 - roughnessFactor );
          reflectedLight.indirectDiffuse += uRimCol * ngrFresnel * ngrRimWeight * ( 0.22 + diffuseColor.rgb * 0.78 ) * ngrSunFace;
          #ifdef GFX_NGR
            if ( gWetFactor > 0.02 ){
              reflectedLight.indirectSpecular += uRimCol * pow( 1.0 - ngrNdv, 5.0 ) * gWetFactor * 0.55;
            }
          #endif`)
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;', `
          float celM = smoothstep( 0.35, 0.8, metalnessFactor );
          vec3 celSpec = reflectedLight.indirectSpecular * mix( 0.05, 0.80, celM );
          #ifndef GFX_GROUND
            // one crisp highlight shape on glossy paint and metal only
            vec3 celD = reflectedLight.directSpecular; float celH = max( celD.r, max( celD.g, celD.b ) );
            celSpec += uRimCol * 0.0 + vec3( smoothstep( 1.6, 2.1, celH ) * ( 1.0 - smoothstep( 0.20, 0.34, roughnessFactor ) ) * 1.1 );
          #endif
          vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + celSpec + totalEmissiveRadiance;`)
        .replace('GFX_PAT_CODE', D.GFX_PAT !== undefined ? (PATTERNS[D.GFX_PAT] || '') : '');
      const ngrDefs = (ngr >= 1 ? '#define GFX_NGR\n' : '') + (ngr >= 2 ? '#define GFX_NGR_TEX\n' : '');
      shader.vertexShader = ngrDefs + shader.vertexShader;
      shader.fragmentShader = ngrDefs + `#ifndef GFX_RIM\n#define GFX_RIM 0.28\n#endif\n` + shader.fragmentShader;
      if (D.GFX_PAT !== undefined) shader.uniforms.uKit = this.userData.kit || NO_KIT;
    } else if (this.isMeshBasicMaterial){
      shader.fragmentShader = shader.fragmentShader
        .replace('uniform vec3 diffuse;', 'uniform vec3 diffuse; uniform float uUnlit;')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( outgoingLight * uUnlit, diffuseColor.a );');
    }
  };
  MP.customProgramCacheKey = function(){ return 'gfx27cel' + (this.isMeshStandardMaterial ? 'r' + ngrLevel : '') + ((this.defines && this.defines.GFX_PAT) || '') + (this.defines && this.defines.GFX_NUV ? 'n' : ''); };

  const PATTERNS = {};   // filled by actor.js
  const NO_KIT = { value: Array.from({ length: 14 }, () => new THREE.Color(1, 1, 1)) };

  /* ---------------------------------------------------------------------
     5. Physical HDR sky dome (Rayleigh/Mie scatter + volumetric clouds) -> PMREM IBL
     --------------------------------------------------------------------- */
  const skyU = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uGround: { value: new THREE.Color('#4a463d') },
    uPaint: { value: null }, uPaintMix: { value: 0 },
    uCloud: { value: 0.6 }, uNight: { value: 0 }, uRainbow: { value: 0 }, uSunAmt: { value: 1 },
    uCloudLit: { value: new THREE.Color(1, 1, 1) }, uCloudShade: { value: new THREE.Color(0.52, 0.60, 0.76) },
    uEnv: { value: 0 }, uUnlit: U.uUnlit, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uTime: U.uTime, uNoise: U.uNoise
  };
  const SKY_FRAG = `
    varying vec3 vDir;
    uniform vec3 uTop, uMid, uBot, uGround, uSunDir, uSunCol, uCloudLit, uCloudShade;
    uniform sampler2D uPaint, uNoise;
    uniform float uPaintMix, uCloud, uNight, uRainbow, uSunAmt, uEnv, uUnlit, uTime;
    float puff( vec2 p ){
      vec4 a = texture2D( uNoise, p );
      vec4 b = texture2D( uNoise, p * 2.0 + 0.31 );
      vec4 c = texture2D( uNoise, p * 6.0 + a.r * 0.10 );
      float base = a.b * 0.46 + a.r * 0.24 + b.b * 0.20 + c.b * 0.10;
      float detail = ( c.a - 0.5 ) * 0.08;
      return clamp( base + detail, 0.0, 1.0 );
    }
    void main(){
      vec3 d = normalize( vDir );
      float h = d.y;
      // Physical Rayleigh-like atmospheric horizon-to-zenith gradient
      float hz = pow( 1.0 - clamp( h, 0.0, 1.0 ), 3.4 );
      vec3 col = mix( uBot, uMid, smoothstep( 0.0, 0.18, h ) );
      col = mix( col, uTop, smoothstep( 0.09, 0.68, h ) );
      col = mix( col, uBot * 1.06, hz * 0.32 );
      // Storybook sky: deeper, cleaner hue by day (painted and night skies untouched)
      { float sl = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) ), sk = ( 1.0 - uNight ) * ( 1.0 - uPaintMix ) * ( 1.0 - uEnv * 0.6 );
        col = max( mix( vec3( sl ), col, 1.0 + 0.62 * sk ), 0.0 ) * mix( 1.0, 0.76, sk * smoothstep( 0.02, 0.45, h ) ); }
      // Mie forward-scattering solar aureole & horizon glow
      float sd = max( dot( d, uSunDir ), 0.0 );
      float mie = pow( sd, 5.0 ) * 0.14 + pow( sd, 36.0 ) * 0.34 + pow( sd, 220.0 ) * 0.72;
      col += uSunCol * uSunAmt * 0.35 * mie * mix( 0.75, 1.35, hz );
      if ( uPaintMix > 0.0 ){
        vec2 uv = vec2( atan( d.x, -d.z ) / 6.2831853 + 0.5, asin( clamp( h, -1.0, 1.0 ) ) / 3.14159265 + 0.5 );
        col = mix( col, pow( texture2D( uPaint, uv ).rgb, vec3( 2.2 ) ), uPaintMix );
      }
      if ( uNight > 0.0 && h > 0.0 ){
        vec2 sp = vec2( atan( d.x, -d.z ) * 52.0, h * 88.0 );
        vec2 ci = floor( sp ), cf = fract( sp ) - 0.5;
        float r = fract( sin( dot( ci, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        vec2 o = vec2( fract( r * 17.3 ), fract( r * 91.7 ) ) * 0.7 - 0.35;
        float tw = 0.72 + 0.28 * sin( uTime * ( 1.1 + r * 3.2 ) + r * 40.0 );
        vec3 starCol = mix( vec3( 0.78, 0.88, 1.0 ), vec3( 1.0, 0.92, 0.80 ), fract( r * 43.1 ) );
        col += starCol * step( 0.81, r ) * smoothstep( 0.11, 0.0, length( cf - o ) ) * tw * uNight * ( 0.45 + r ) * smoothstep( 0.02, 0.22, h );
      }
      if ( uRainbow > 0.0 ){
        float ra = acos( clamp( dot( d, normalize( vec3( 0.10, -0.16, -1.0 ) ) ), -1.0, 1.0 ) );
        float t = ( ra - 0.50 ) / 0.085;
        vec3 rb = clamp( abs( mod( ( 0.02 + ( 1.0 - t ) * 0.76 ) * 6.0 + vec3( 0.0, 4.0, 2.0 ), 6.0 ) - 3.0 ) - 1.0, 0.0, 1.0 );
        col = mix( col, mix( rb, vec3( 1.0 ), 0.32 ), smoothstep( 0.0, 0.18, t ) * smoothstep( 1.0, 0.82, t ) * uRainbow * smoothstep( 0.0, 0.10, h ) );
      }
      if ( uCloud > 0.0 && h > 0.0 ){
        // Volumetric-shaded cumulus layer with Beer-Lambert optical depth & silver lining
        float az = atan( d.x, -d.z ) / 6.2831853;
        vec2 p = vec2( az * 3.0 + uTime * 0.00075, h * 1.48 + 0.12 );
        vec2 ld = normalize( vec2( uSunDir.x, uSunDir.y + 0.38 ) );
        float n0 = puff( p );
        float th = 0.690 - uCloud * 0.155 + smoothstep( 0.10, 0.58, h ) * 0.24 + smoothstep( 0.05, 0.0, h ) * 0.05;
        float den = smoothstep( th, th + 0.006, n0 ), rimL = den * ( 1.0 - smoothstep( th + 0.010, th + 0.016, n0 ) );
        float n1 = puff( p + ld * vec2( 0.012, 0.020 ) );
        float n2 = puff( p + ld * vec2( 0.028, 0.044 ) );
        float optDepth = clamp( ( n1 * 0.65 + n2 * 0.35 - n0 ) * 6.5 + 0.35, 0.0, 1.0 );
        float beer = exp( - optDepth * 1.85 );
        float powder = 1.0 - exp( - den * 2.8 );
        float lit = clamp( beer * ( 0.65 + 0.55 * powder ), 0.0, 1.0 );
        vec3 cc = mix( mix( uCloudShade, uCloudLit, 0.66 ), uCloudLit, smoothstep( 0.34, 0.38, lit ) );
        cc = mix( cc, uCloudLit * vec3( 1.0, 0.80, 0.50 ), rimL * 0.75 * ( 1.0 - uNight ) );
        float silver = pow( sd, 9.0 ) * ( 1.0 - den * 0.55 ) * smoothstep( 0.02, 0.35, den );
        
        cc = mix( cc, uBot * 1.04, hz * 0.45 );
        col = mix( col, cc, den * smoothstep( 0.0, 0.045, h ) * 0.94 );
        vec2 q = d.xz / ( h + 0.20 );
        float ci = texture2D( uNoise, vec2( q.x * 0.032, q.y * 0.12 ) + uTime * 0.0005 ).r * texture2D( uNoise, q * 0.048 ).g;
        col = mix( col, uCloudLit * 1.05, smoothstep( 0.28, 0.50, ci ) * 0.0 * uCloud * smoothstep( 0.10, 0.44, h ) );
      }
      if ( uEnv > 0.5 ){
        col = mix( uGround, col, smoothstep( -0.10, 0.05, h ) );
        col += uSunCol * uSunAmt * pow( sd, 110.0 ) * 2.4;
        col = mix( vec3( dot( col, vec3( 0.25, 0.55, 0.20 ) ) ), col, 0.68 );
        gl_FragColor = vec4( min( col * uUnlit, vec3( 28.0 ) ), 1.0 );
        #include <encodings_fragment>
      } else {
        col += uSunCol * uSunAmt * ( smoothstep( 0.99952, 0.99974, sd ) * 11.0 + pow( sd, 620.0 ) * 1.8 );
        gl_FragColor = vec4( col * uUnlit, 1.0 );
      }
    }`;
  const SKY_VERT = 'varying vec3 vDir; void main(){ vDir = ( modelMatrix * vec4( position, 0.0 ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
  function makeSkyMaterial(){
    return new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false });
  }

  const PAINTED = { giant_room: 1, space_station: 1, undersea: 1 };
  const CLOUDS = { calm_trail: 0.82, clear_valley: 0.68, dessert_bakery: 0.72, swiss_alps: 0.64, ocean_open: 0.54, desert_oasis: 0.22, night_highway: 0.20, anime_city: 0.66, rainbow_pop: 0.62, rainbow_country: 0.70, secret_garden: 0.58, canyon_3d: 0.56 };
  let skyKey = '', envDirty = true;
  function setSky(top, mid, bot, ridge, sunGlow, horizonStyle, skyStyle, paintedTex, indoor){
    const key = [top, mid, bot, ridge, sunGlow, skyStyle, indoor].join('|');
    if (key === skyKey) return;
    skyKey = key; envDirty = true;
    skyU.uTop.value.set(top); skyU.uMid.value.set(mid); skyU.uBot.value.set(bot);
    if (!PAINTED[skyStyle] && !indoor && sunGlow && skyStyle !== 'night_highway'){
      const lumT = skyU.uTop.value.r * 0.2 + skyU.uTop.value.g * 0.7 + skyU.uTop.value.b * 0.1;
      if (lumT > 0.03){ skyU.uBot.value.lerp(new THREE.Color('#ffe7ae'), 0.62); skyU.uMid.value.lerp(new THREE.Color('#bfe6df'), 0.34); skyU.uTop.value.lerp(new THREE.Color('#38b2e0'), 0.30); }
    }
    skyU.uGround.value.set(ridge).lerp(skyU.uBot.value, 0.28).multiplyScalar(0.45);
    skyU.uPaint.value = paintedTex; paintedTex.encoding = THREE.LinearEncoding;
    skyU.uPaintMix.value = PAINTED[skyStyle] ? 0.92 : 0;
    const lum = skyU.uTop.value.r * 0.2 + skyU.uTop.value.g * 0.7 + skyU.uTop.value.b * 0.1;
    const night = !sunGlow || skyStyle === 'night_highway' || lum < 0.012;
    skyU.uNight.value = (night && !PAINTED[skyStyle]) ? 1 : 0;
    skyU.uRainbow.value = (skyStyle === 'rainbow_country' || skyStyle === 'rainbow_pop') && !night ? 0.38 : 0;
    skyU.uCloud.value = indoor || PAINTED[skyStyle] ? 0 : (CLOUDS[skyStyle] !== undefined ? CLOUDS[skyStyle] : 0.62) * (night ? 0.72 : 1);
    if (night){
      skyU.uCloudLit.value.copy(skyU.uBot.value).multiplyScalar(1.55);
      skyU.uCloudShade.value.copy(skyU.uMid.value).multiplyScalar(0.75);
    } else {
      skyU.uCloudLit.value.setRGB(1.0, 0.96, 0.84).lerp(skyU.uBot.value, 0.16);
      skyU.uCloudShade.value.copy(skyU.uMid.value).lerp(skyU.uBot.value, 0.45).lerp(new THREE.Color(0.42, 0.50, 0.66), 0.40).multiplyScalar(0.70);
    }
  }

  /* ---------------------------------------------------------------------
     6. Photorealistic Light Rig, Wetness & Filmic Colour Grade per World
     --------------------------------------------------------------------- */
  const D2R = Math.PI / 180;
  const dirFrom = (az, el) => new THREE.Vector3(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R));
  const RIG = {
    day:    { az: -58, el: 38, key: 4.35, amb: 0.80, hemi: 0.54, exp: 0.62, fog: 1.85, sunGlow: 0.82, rays: 0.58, bloom: 0.44, sat: 1.06, con: 1.08, lift: [0.002, 0.003, 0.008], gain: [1.02, 1.00, 0.98], vig: 0.22, ao: 0.52, wet: 0.0 },
    sunset: { az: -24, el: 12, key: 4.80, amb: 0.88, hemi: 0.52, exp: 0.68, fog: 2.15, sunGlow: 1.05, rays: 0.92, bloom: 0.68, sat: 1.10, con: 1.09, lift: [0.010, 0.003, 0.016], gain: [1.07, 0.98, 0.90], vig: 0.28, ao: 0.56, wet: 0.0 },
    night:  { az: 34,  el: 34, key: 2.75, amb: 1.15, hemi: 0.68, exp: 1.00, fog: 1.65, sunGlow: 0.38, rays: 0.50, bloom: 1.05, sat: 1.04, con: 1.07, lift: [0.003, 0.006, 0.018], gain: [0.95, 1.00, 1.08], vig: 0.32, ao: 0.46, wet: 0.12 }
  };
  const WORLD = {
    velodrome:     { az: 40, el: 68, key: 2.8, amb: 0.95, hemi: 0.85, exp: 0.64, fog: 0.95, rays: 0, sunGlow: 0, bloom: 0.40, ao: 0.50, wet: 0.0 },
    keirin:        { az: 40, el: 68, key: 2.8, amb: 0.95, hemi: 0.85, exp: 0.64, fog: 0.95, rays: 0, sunGlow: 0, bloom: 0.40, ao: 0.50, wet: 0.0 },
    undersea:      { az: -18, el: 62, key: 2.8, amb: 1.18, hemi: 0.85, exp: 0.88, fog: 2.5, rays: 1.65, sunGlow: 0.95, bloom: 0.80, gain: [0.88, 1.03, 1.09], sat: 1.08, ao: 0.48, wet: 0.85 },
    space_station: { az: -40, el: 34, key: 3.6, amb: 1.10, hemi: 0.72, exp: 0.86, fog: 0.95, rays: 0.12, sunGlow: 0.22, bloom: 1.25, gain: [0.99, 0.99, 1.08], ao: 0.55, wet: 0.0 },
    giant_room:    { az: -70, el: 46, key: 3.9, amb: 0.58, hemi: 0.42, exp: 0.62, fog: 1.55, rays: 1.15, sunGlow: 0.52, gain: [1.04, 1.00, 0.93], bloom: 0.45, ao: 0.62, wet: 0.0 },
    calm_trail:    { key: 4.1, amb: 0.90, exp: 0.66, fog: 1.60, rays: 0.45, sat: 1.16, gain: [1.02, 1.01, 0.99], con: 1.08, ao: 0.54, wet: 0.18 },
    secret_garden: { az: -48, el: 40, rays: 0.50, fog: 1.30, gain: [1.02, 1.01, 0.97], ao: 0.56, wet: 0.14 },
    trike_room:    { az: -40, el: 52, key: 3.9, amb: 0.95, hemi: 0.80, exp: 0.64, fog: 1, rays: 0.15, sunGlow: 0, bloom: 0.42, sat: 1.10, con: 1.06, vig: 0.16, gain: [1.04, 1.00, 0.95], wet: 0.0 },
    trike_out:     { az: -50, el: 44, key: 4.5, amb: 0.95, hemi: 0.74, exp: 0.62, fog: 1, rays: 0.40, sunGlow: 0.55, bloom: 0.48, sat: 1.12, con: 1.07, vig: 0.16, gain: [1.02, 1.01, 0.97], wet: 0.0 },
    ghost_in:        { az: -28, el: 62, key: 3.0, amb: 1.10, hemi: 1.05, exp: 0.92, fog: 1, rays: 0, sunGlow: 0.05, bloom: 1.00, sat: 1.12, con: 1.08, vig: 0.26, gain: [1.01, 0.99, 1.04], wet: 0.0 },
    ghost_out:       { az: -30, el: 46, key: 3.0, amb: 1.20, hemi: 0.98, exp: 0.92, fog: 1, rays: 0.05, sunGlow: 0.10, bloom: 1.00, sat: 1.12, con: 1.07, vig: 0.24, gain: [0.98, 1.00, 1.08], wet: 0.0 },
    ghost_dawn:      { az: -20, el: 22, key: 4.5, amb: 1.00, hemi: 0.78, exp: 0.66, fog: 1, rays: 0.60, sunGlow: 0.90, bloom: 0.60, sat: 1.08, con: 1.05, vig: 0.14, gain: [1.04, 1.00, 0.95], wet: 0.0 },
    delivery_day:    { az: -48, el: 44, key: 4.5, amb: 1.00, hemi: 0.76, exp: 0.62, fog: 1, rays: 0.35, sunGlow: 0.55, bloom: 0.46, sat: 1.10, con: 1.07, vig: 0.16, gain: [1.02, 1.01, 0.97], wet: 0.0 },
    delivery_sunset: { az: -40, el: 24, key: 4.6, amb: 0.98, hemi: 0.74, exp: 0.66, fog: 1, rays: 0.60, sunGlow: 0.85, bloom: 0.60, sat: 1.10, con: 1.07, vig: 0.20, gain: [1.05, 0.99, 0.93], wet: 0.0 },
    delivery_night:  { az: 30,  el: 42, key: 2.9, amb: 1.20, hemi: 0.95, exp: 0.92, fog: 1, rays: 0.05, sunGlow: 0.12, bloom: 1.05, sat: 1.12, con: 1.06, vig: 0.22, gain: [1.00, 0.99, 1.06], wet: 0.0 },
    desert_oasis:  { az: -52, el: 30, key: 4.7, gain: [1.05, 1.00, 0.93], sunGlow: 0.60, fog: 1.65, sat: 1.00, ao: 0.56, wet: 0.0 },
    japan_autumn:  { az: -44, el: 28, key: 4.3, gain: [1.06, 0.99, 0.92], rays: 0.95, sat: 1.07, ao: 0.56, wet: 0.22 },
    snow:          { key: 4.1, amb: 0.92, hemi: 0.80, exp: 0.66, sat: 0.94, rays: 0.30, gain: [0.97, 1.00, 1.05], ao: 0.54, wet: 0.10 },
    swiss_alps:    { key: 4.4, gain: [0.99, 1.01, 1.03], sat: 1.05, ao: 0.56, wet: 0.12 },
    dessert_bakery:{ sat: 1.06, gain: [1.04, 0.99, 1.00], bloom: 0.62, exp: 0.58, ao: 0.50, wet: 0.0 },
    rainbow_pop:   { sat: 1.08, bloom: 0.52, exp: 0.58, ao: 0.48, wet: 0.0 },
    mine_out:      { az: -50, el: 38, key: 4.5, gain: [1.04, 1.00, 0.95], fog: 1.6, rays: 0.35, sat: 1.06, con: 1.08, wet: 0.0 },
    mine_exit:     { az: -50, el: 38, key: 4.6, gain: [1.05, 1.01, 0.95], fog: 1.6, rays: 0.45, sat: 1.06, con: 1.08, bloom: 0.7, wet: 0.0 },
    mine_wood:     { az: -32, el: 58, key: 3.3, amb: 0.62, hemi: 0.60, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 0.95, sat: 1.10, con: 1.10, vig: 0.34, gain: [1.05, 0.99, 0.92], wet: 0.0 },
    mine_crystal:  { az: -32, el: 58, key: 3.2, amb: 0.62, hemi: 0.72, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 1.20, sat: 1.14, con: 1.08, vig: 0.30, gain: [0.98, 0.98, 1.08], wet: 0.0 },
    mine_lava:     { az: 24, el: 40, key: 3.5, amb: 0.62, hemi: 0.60, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 1.10, sat: 1.12, con: 1.10, vig: 0.32, gain: [1.07, 0.97, 0.92], wet: 0.0 },
    mine_coal:     { az: -32, el: 58, key: 3.3, amb: 0.62, hemi: 0.62, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 0.95, sat: 1.08, con: 1.10, vig: 0.34, gain: [1.04, 0.99, 0.95], wet: 0.0 },
    clock_boiler:  { az: -32, el: 56, key: 3.4, amb: 0.62, hemi: 0.60, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 1.05, sat: 1.08, con: 1.10, vig: 0.34, gain: [1.07, 0.98, 0.90], wet: 0.0 },
    clock_pipe:    { az: -32, el: 56, key: 3.5, amb: 0.62, hemi: 0.64, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 0.90, sat: 1.08, con: 1.10, vig: 0.30, gain: [1.05, 0.99, 0.93], wet: 0.0 },
    clock_gear:    { az: -38, el: 52, key: 3.6, amb: 0.62, hemi: 0.66, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 0.90, sat: 1.06, con: 1.10, vig: 0.30, gain: [1.04, 0.99, 0.95], wet: 0.0 },
    clock_spring:  { az: -32, el: 56, key: 3.4, amb: 0.62, hemi: 0.60, exp: 0.66, fog: 1, rays: 0, sunGlow: 0, bloom: 1.10, sat: 1.10, con: 1.12, vig: 0.36, gain: [1.08, 0.96, 0.90], wet: 0.0 },
    clock_sky:     { az: 20, el: 34, key: 3.4, amb: 0.90, hemi: 0.72, exp: 0.78, fog: 1, rays: 0.05, sunGlow: 0.10, bloom: 1.20, sat: 1.10, con: 1.08, vig: 0.22, gain: [0.99, 1.00, 1.07], wet: 0.0 },
    dino_flume:    { az: -46, el: 42, key: 4.45, amb: 1.00, hemi: 0.78, exp: 0.72, rays: 0.50, gain: [1.01, 1.02, 0.97], fog: 1.80, sat: 1.12, con: 1.10, bloom: 0.52, ao: 0.64, wet: 0.58 },
    coast:         { key: 4.45, gain: [1.02, 1.01, 0.99], ao: 0.52, wet: 0.30 },
    hanriver:      { key: 4.25, gain: [1.01, 1.01, 1.00], ao: 0.52, wet: 0.22 },
    city:          { az: -38, el: 54, amb: 1.12, hemi: 0.86, exp: 0.66, gain: [1.00, 1.00, 1.03], ao: 0.56, wet: 0.08 },
    f1_circuit:    { az: -32, el: 56, key: 4.4, amb: 1.10, hemi: 0.88, exp: 0.66, con: 1.10, ao: 0.58, wet: 0.05 },
    night_highway: { az: 34, el: 34, key: 2.6, amb: 1.15, hemi: 0.70, exp: 0.98, fog: 1.35, bloom: 1.30, rays: 0.10, sunGlow: 0.10, lift: [0.003, 0.005, 0.018], gain: [0.97, 1.00, 1.08], ao: 0.48, wet: 0.42 }
  };
  const cur = { key: 4.3, amb: 0.8, hemi: 0.54, exp: 0.62, fog: 1.85, sunGlow: 0.82, rays: 0.58, bloom: 0.44, sat: 1.06, con: 1.08, vig: 0.22, ao: 0.52, wet: 0.0, lift: [0, 0, 0], gain: [1, 1, 1], dir: dirFrom(-58, 38) };
  let rigKey = '';
  function updateRig(env, phase, dt){
    const base = RIG[phase] || RIG.day, w = WORLD[env] || {};
    const fixed = /^(mine|clock|trike|delivery|ghost)_/.test(env) || env === 'undersea' || env === 'space_station' || env === 'night_highway' || env === 'giant_room' || env === 'velodrome' || env === 'keirin';
    const use = (phase === 'day' || fixed) ? Object.assign({}, base, w) : Object.assign({}, base, {
      rays: Math.max(base.rays, (w.rays || 0) * 0.8),
      fog: Math.max(base.fog, (w.fog || 0) * 0.8),
      wet: Math.max(base.wet || 0, w.wet || 0),
      ao: w.ao !== undefined ? w.ao : base.ao
    });
    const key = env + phase, k = (rigKey === '' || rigKey.indexOf(env) !== 0 && dt === 0) ? 1 : Math.min(1, dt * 1.6);
    if (key !== rigKey){ rigKey = key; envDirty = true; cur.dir.copy(dirFrom(use.az, use.el)); }
    for (const p of ['key', 'amb', 'hemi', 'exp', 'fog', 'sunGlow', 'rays', 'bloom', 'sat', 'con', 'vig', 'ao', 'wet']) cur[p] += ((use[p] !== undefined ? use[p] : cur[p]) - cur[p]) * k;
    for (let i = 0; i < 3; i++){ cur.lift[i] += (use.lift[i] - cur.lift[i]) * k; cur.gain[i] += (use.gain[i] - cur.gain[i]) * k; }
  }

  /* ---------------------------------------------------------------------
     7. Next-Gen Post-Processing Chain (SSAO + Volumetric + Bloom + ACES + CAS)
     --------------------------------------------------------------------- */
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.BufferGeometry();
  quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(quadGeo, null); quad.frustumCulled = false;
  const quadScene = new THREE.Scene(); quadScene.add(quad); quadScene.autoUpdate = false;
  const QV = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const pass = (uniforms, frag, extra) => new THREE.ShaderMaterial(Object.assign({ uniforms, vertexShader: QV, fragmentShader: 'varying vec2 vUv;\n' + frag, depthTest: false, depthWrite: false, toneMapped: false }, extra || {}));

  const mBright = pass({ t: { value: null }, uK: { value: 1.35 } }, `
    uniform sampler2D t; uniform float uK;
    void main(){
      vec3 c = min( texture2D( t, vUv ).rgb, vec3( 18.0 ) );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      float mx = max( c.r, max( c.g, c.b ) );
      float w = smoothstep( uK, uK * 2.5, max( l, mx * 0.85 ) );
      gl_FragColor = vec4( c * w, 1.0 );
    }`);
  const mDown = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `
    uniform sampler2D t; uniform vec2 px;
    void main(){
      vec3 c = texture2D( t, vUv ).rgb * 4.0;
      c += texture2D( t, vUv + px ).rgb + texture2D( t, vUv - px ).rgb + texture2D( t, vUv + vec2( px.x, -px.y ) ).rgb + texture2D( t, vUv - vec2( px.x, -px.y ) ).rgb;
      gl_FragColor = vec4( c / 8.0, 1.0 );
    }`);
  const mUp = pass({ t: { value: null }, tB: { value: null }, px: { value: new THREE.Vector2() }, uMix: { value: 0.6 } }, `
    uniform sampler2D t, tB; uniform vec2 px; uniform float uMix;
    void main(){
      vec3 c = texture2D( t, vUv + vec2( px.x * 2.0, 0.0 ) ).rgb + texture2D( t, vUv - vec2( px.x * 2.0, 0.0 ) ).rgb + texture2D( t, vUv + vec2( 0.0, px.y * 2.0 ) ).rgb + texture2D( t, vUv - vec2( 0.0, px.y * 2.0 ) ).rgb;
      c += 2.0 * ( texture2D( t, vUv + px ).rgb + texture2D( t, vUv - px ).rgb + texture2D( t, vUv + vec2( px.x, -px.y ) ).rgb + texture2D( t, vUv - vec2( px.x, -px.y ) ).rgb );
      gl_FragColor = vec4( texture2D( tB, vUv ).rgb + c / 12.0 * uMix, 1.0 );
    }`);

  // Screen-Space Contact Ambient Occlusion (half-res depth-reconstructed GTAO-style hemisphere)
  const aoU = {
    tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uRad: { value: 0.72 }
  };
  const mAO = pass(aoU, `
    uniform sampler2D tDepth; uniform mat4 uInvProj; uniform vec2 uPx; uniform float uRad;
    vec3 viewPos( vec2 uv, float d ){
      vec4 p = uInvProj * vec4( uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 );
      return p.xyz / p.w;
    }
    void main(){
      float d0 = texture2D( tDepth, vUv ).r;
      if ( d0 >= 0.9998 || d0 <= 0.0001 ){ gl_FragColor = vec4( 1.0, 1.0, 0.0, 1.0 ); return; }
      vec3 P = viewPos( vUv, d0 );
      float dist = -P.z;
      if ( dist > 78.0 ){ gl_FragColor = vec4( 1.0, clamp( dist / 120.0, 0.0, 1.0 ), 0.0, 1.0 ); return; }
      float dR = texture2D( tDepth, clamp( vUv + vec2( uPx.x, 0.0 ), 0.001, 0.999 ) ).r;
      float dL = texture2D( tDepth, clamp( vUv - vec2( uPx.x, 0.0 ), 0.001, 0.999 ) ).r;
      float dU = texture2D( tDepth, clamp( vUv + vec2( 0.0, uPx.y ), 0.001, 0.999 ) ).r;
      float dD = texture2D( tDepth, clamp( vUv - vec2( 0.0, uPx.y ), 0.001, 0.999 ) ).r;
      vec3 dPdx = abs( dR - d0 ) < abs( dL - d0 ) ? ( viewPos( vUv + vec2( uPx.x, 0.0 ), dR ) - P ) : ( P - viewPos( vUv - vec2( uPx.x, 0.0 ), dL ) );
      vec3 dPdy = abs( dU - d0 ) < abs( dD - d0 ) ? ( viewPos( vUv + vec2( 0.0, uPx.y ), dU ) - P ) : ( P - viewPos( vUv - vec2( 0.0, uPx.y ), dD ) );
      vec3 N = normalize( cross( dPdx, dPdy ) + vec3( 0.0, 0.0, 1e-5 ) );
      float ang0 = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
      float radPx = clamp( ( uRad * 190.0 ) / max( dist, 1.2 ), 3.0, 26.0 );
      float occ = 0.0;
      for ( int i = 0; i < 8; i++ ){
        float fi = float( i );
        float a = ang0 + fi * 0.78539816;
        float r = ( 0.25 + 0.75 * fract( fi * 0.381966 + 0.21 ) ) * radPx;
        vec2 suv = clamp( vUv + vec2( cos( a ), sin( a ) ) * r * uPx, 0.002, 0.998 );
        float sd = texture2D( tDepth, suv ).r;
        if ( sd < 0.9998 ){
          vec3 diff = viewPos( suv, sd ) - P;
          float dlen = length( diff );
          if ( dlen > 0.02 ){
            float nd = dot( N, diff / dlen );
            float fall = clamp( 1.0 - dlen / ( uRad * 2.15 ), 0.0, 1.0 );
            occ += max( nd - 0.12, 0.0 ) * fall * fall;
          }
        }
      }
      float fade = 1.0 - smoothstep( 40.0, 76.0, dist );
      float ao = clamp( 1.0 - ( occ / 8.0 ) * 1.85 * fade, 0.38, 1.0 );
      gl_FragColor = vec4( ao, clamp( dist / 120.0, 0.0, 1.0 ), 0.0, 1.0 );
    }`);

  const mAOBlur = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `
    uniform sampler2D t; uniform vec2 px;
    void main(){
      vec2 c0 = texture2D( t, vUv ).rg;
      float sum = c0.r * 0.30, wSum = 0.30;
      for ( int i = -2; i <= 2; i++ ){
        if ( i == 0 ) continue;
        vec2 s = texture2D( t, clamp( vUv + px * float( i ) * 1.45, 0.001, 0.999 ) ).rg;
        float dw = exp( - abs( s.g - c0.g ) * 48.0 );
        float w = ( abs( i ) == 1 ? 0.24 : 0.11 ) * dw;
        sum += s.r * w; wSum += w;
      }
      gl_FragColor = vec4( sum / wSum, c0.g, 0.0, 1.0 );
    }`);

  // Volumetric light: 16-step jittered shadow-map raymarch + Henyey-Greenstein phase + sky shafts
  const volU = {
    tDepth: { value: null }, tCol: { value: null }, tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uHasShadow: { value: 0 },
    uInvVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSunDir: U.uSunDir, uSunScr: { value: new THREE.Vector3() }, uAspect: { value: 1.7 }, uFrame: { value: 0 }
  };
  const mVol = pass(volU, `
    #include <packing>
    uniform sampler2D tDepth, tCol, tShadow; uniform mat4 uShadowMat, uInvVP; uniform vec3 uCam, uSunDir, uSunScr;
    uniform float uHasShadow, uAspect, uFrame;
    float hgPhase( float mu, float g ){
      float g2 = g * g;
      return ( 1.0 - g2 ) / ( 4.0 * 3.14159265 * pow( max( 1.0 + g2 - 2.0 * g * mu, 0.001 ), 1.5 ) );
    }
    void main(){
      float dz = texture2D( tDepth, vUv ).r;
      vec4 wp = uInvVP * vec4( vUv * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0 ); wp.xyz /= wp.w;
      vec3 rd = wp.xyz - uCam; float len = length( rd ); rd /= len;
      float jit = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
      float mu = dot( rd, uSunDir );
      float acc = 0.0;
      if ( uHasShadow > 0.5 ){
        float maxL = min( len, 68.0 ), st = maxL / 16.0;
        for ( int i = 0; i < 16; i ++ ){
          vec3 p = uCam + rd * ( ( float( i ) + jit ) * st );
          vec4 s = uShadowMat * vec4( p, 1.0 ); s.xyz /= s.w;
          float lit = 1.0;
          if ( s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0 ) lit = step( s.z - 0.002, unpackRGBAToDepth( texture2D( tShadow, s.xy ) ) );
          acc += lit * exp( - max( p.y - uCam.y + 1.5, 0.0 ) * 0.045 );
        }
        float phase = 0.14 + hgPhase( mu, 0.68 ) * 0.42 + hgPhase( mu, 0.25 ) * 0.35;
        acc *= ( st / 68.0 ) * phase;
      }
      float ray = 0.0;
      if ( uSunScr.z > 0.0 ){
        vec2 dl = ( uSunScr.xy - vUv ) * 0.84 / 20.0; vec2 uv = vUv + dl * jit; float w = 1.0;
        for ( int i = 0; i < 20; i ++ ){
          vec2 q = clamp( uv, 0.002, 0.998 );
          float sky = step( 0.99998, texture2D( tDepth, q ).r );
          float r = length( ( q - uSunScr.xy ) * vec2( uAspect, 1.0 ) );
          ray += sky * w * smoothstep( 1.08, 0.04, r );
          w *= 0.94; uv += dl;
        }
        ray = ray / 13.0 * uSunScr.z;
      }
      gl_FragColor = vec4( acc, ray, 0.0, 1.0 );
    }`);
  const mBlur = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `
    uniform sampler2D t; uniform vec2 px;
    void main(){
      vec4 c = texture2D( t, vUv ) * 0.227 + ( texture2D( t, vUv + px * 1.385 ) + texture2D( t, vUv - px * 1.385 ) ) * 0.316 + ( texture2D( t, vUv + px * 3.231 ) + texture2D( t, vUv - px * 3.231 ) ) * 0.0703;
      gl_FragColor = c;
    }`);

  const finU = {
    t: { value: null }, tBloom: { value: null }, tVol: { value: null }, tAO: { value: null },
    uBloom: { value: 0.44 }, uRays: { value: 0.58 }, uAO: { value: 0.52 }, uHasAO: { value: 0 },
    uExp: { value: 0.62 }, uSat: { value: 1.06 }, uCon: { value: 1.08 }, uSharp: { value: 0.26 },
    uVig: { value: 0.22 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
    uRayCol: { value: new THREE.Color(1, 1, 1) }, uPx: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uTime: U.uTime
  };
  const mFinal = pass(finU, `
    uniform sampler2D t, tBloom, tVol, tAO;
    uniform float uBloom, uRays, uAO, uHasAO, uExp, uSat, uCon, uSharp, uVig, uTime;
    uniform vec3 uLift, uGain, uRayCol;
    uniform vec2 uPx;

    // Fitted ACES Filmic RRT + ODT (WebGL1/2 safe, cinematic highlight roll-off & shadow depth)
    vec3 acesFilmic( vec3 x ){
      mat3 m1 = mat3(
        0.59719, 0.07600, 0.02840,
        0.35458, 0.90834, 0.13383,
        0.04823, 0.01566, 0.83777
      );
      mat3 m2 = mat3(
        1.60475, -0.10208, -0.00327,
       -0.53108,  1.10813, -0.07276,
       -0.07367, -0.00605,  1.07602
      );
      vec3 v = m1 * x;
      vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
      vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
      return clamp( m2 * ( a / b ), 0.0, 1.0 );
    }

    void main(){
      vec3 c = texture2D( t, vUv ).rgb;
      // Contrast-Adaptive Sharpening (CAS) in HDR linear domain before AO/bloom/tonemap
      if ( uSharp > 0.01 ){
        vec3 n = texture2D( t, vUv + vec2( 0.0, uPx.y ) ).rgb;
        vec3 s = texture2D( t, vUv - vec2( 0.0, uPx.y ) ).rgb;
        vec3 e = texture2D( t, vUv + vec2( uPx.x, 0.0 ) ).rgb;
        vec3 w = texture2D( t, vUv - vec2( uPx.x, 0.0 ) ).rgb;
        vec3 mn = min( c, min( min( n, s ), min( e, w ) ) );
        vec3 mx = max( c, max( max( n, s ), max( e, w ) ) );
        vec3 amp = clamp( min( mn, 2.0 - mx ) / max( mx, vec3( 1e-4 ) ), 0.0, 1.0 );
        vec3 wt = sqrt( amp ) * ( -0.145 * uSharp );
        c = max( ( c + ( n + s + e + w ) * wt ) / ( 1.0 + 4.0 * wt ), vec3( 0.0 ) );
      }
      if ( uHasAO > 0.5 ){
        float ao = texture2D( tAO, vUv ).r;
        float lum = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c *= mix( 1.0, ao, uAO * ( 1.0 - smoothstep( 1.2, 4.0, lum ) ) );
      }
      c += texture2D( tBloom, vUv ).rgb * uBloom * 0.14;
      vec2 v = texture2D( tVol, vUv ).rg;
      c += uRayCol * ( v.x * 1.18 + v.y * 0.36 ) * uRays;
      // Poster tone curve: colours land as painted, only the very top rolls off
      c *= uExp * 0.44 * uGain;
      { vec3 hi = max( c - 0.72, 0.0 ); c = min( c, 0.72 ) + 0.28 * ( 1.0 - exp( - hi / 0.28 ) ); }
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      // Vibrance that lifts dull paint most and leaves skin tones natural; warm light, cool shade
      float cMx = max( c.r, max( c.g, c.b ) ), cMn = min( c.r, min( c.g, c.b ) ), cS = ( cMx - cMn ) / max( cMx, 1e-4 );
      float skinK = smoothstep( 0.0, 0.10, c.r - c.g ) * smoothstep( 0.0, 0.06, c.g - c.b ) * smoothstep( 0.10, 0.30, cS ) * ( 1.0 - smoothstep( 0.70, 0.92, cS ) );
      c = max( mix( vec3( l ), c, uSat * ( 1.0 + 0.16 * ( 1.0 - cS ) * smoothstep( 0.05, 0.25, cS ) * ( 1.0 - 0.75 * skinK ) ) ), 0.0 );
      c *= mix( vec3( 0.985, 0.995, 1.030 ), vec3( 1.020, 1.005, 0.965 ), smoothstep( 0.03, 0.42, l ) );
      c = pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055; c = clamp( c, 0.0, 1.0 );
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), ( uCon - 1.0 ) * 1.2 );
      c = c * ( 1.0 - uLift ) + uLift;
      vec2 q = vUv - 0.5; c *= 1.0 - uVig * smoothstep( 0.22, 0.96, dot( q, q ) * 2.1 );
      // Subtle filmic anti-banding dither
      c += ( fract( sin( dot( gl_FragCoord.xy + fract( uTime ) * 13.0, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 215.0;
      gl_FragColor = vec4( c, 1.0 );
    }`);

  /* ---------------------------------------------------------------------
     7b. Shader watchdog: guarantees every GPU renders cleanly
     --------------------------------------------------------------------- */
  function dropNGR(reason, detail){
    ngrLog.push({ level: ngrLevel, reason, detail: String(detail || '').slice(0, 1200) });
    if (ngrLevel <= 0) return false;
    ngrLevel--;
    console.warn('[FUN-RIDE] next-gen shader fallback (' + reason + '); level ' + ngrLevel + '\n' + (detail || ''));
    litMaterials.forEach(m => { m.needsUpdate = true; });
    return true;
  }
  function probeNGR(){
    const rt = new THREE.WebGLRenderTarget(4, 4), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 10);
    const geo = new THREE.PlaneGeometry(6, 6), mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
    const sun = new THREE.DirectionalLight('#ffffff', 1); sun.position.set(0.3, 0.5, 1);
    sc.add(new THREE.Mesh(geo, mat), sun, sun.target, new THREE.AmbientLight('#ffffff', 0.5)); cam.position.z = 2;
    const col = R.getClearColor(new THREE.Color()).clone(), al = R.getClearAlpha(), prev = R.getRenderTarget(), sh = R.shadowMap.enabled, px = new Uint8Array(4);
    R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setClearColor(0x000000, 0);
    try {
      for (;;){
        px.fill(0); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 2, 2, 1, 1, px);
        if (px[3] > 200 && px[0] + px[1] + px[2] > 30) break;
        const bad = brokenProgram();
        if (!dropNGR(bad ? 'link' : 'blank', bad ? programLog(bad) : 'pixel ' + Array.from(px).join(','))) break;
      }
    } finally {
      R.setRenderTarget(prev); R.setClearColor(col, al); R.shadowMap.enabled = sh;
      mat.dispose(); geo.dispose(); rt.dispose();
    }
  }
  const seenPrograms = new WeakSet();
  function programLog(p){ const d = p.diagnostics || {}; return [d.programLog, d.vertexShader && d.vertexShader.log, d.fragmentShader && d.fragmentShader.log].filter(Boolean).join('\n'); }
  function brokenProgram(){
    let bad = null;
    for (const p of R.info.programs){
      if (seenPrograms.has(p)) continue;
      seenPrograms.add(p);
      if (p.diagnostics && p.diagnostics.runnable === false && /gfx27celr[12]/.test(p.cacheKey)) bad = bad || p;
    }
    return bad;
  }
  function clayReport(){
    const gl = R && R.getContext(), ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return { mode: 'cel-ink-v27', level: ngrLevel, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '?', webgl2: !!(R && R.capabilities.isWebGL2), failures: ngrLog.slice() };
  }

  let spot = null;
  let R = null, pmrem = null, envRT = null, envScene = null, envMesh = null, HQ = true;
  let rtScene = null, rtBloom = [], rtVol = [], rtAO = [], rtW = 0, rtH = 0;
  const _white = new THREE.Color(1, 1, 1);
  const _v2 = new THREE.Vector2(), _v3 = new THREE.Vector3();
  const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };

  function allocate(w, h){
    if (rtScene) rtScene.dispose();
    rtBloom.forEach(r => r.dispose()); rtVol.forEach(r => r.dispose()); rtAO.forEach(r => r.dispose());
    rtBloom = []; rtVol = []; rtAO = [];
    const o = Object.assign({}, half, { depthBuffer: true });
    rtScene = HQ && R.capabilities.isWebGL2 ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o);
    if (rtScene.isWebGLMultisampleRenderTarget) rtScene.samples = 4;
    rtScene.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    let bw = w, bh = h;
    for (let i = 0; i < 6; i++){ bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); rtBloom.push([new THREE.WebGLRenderTarget(bw, bh, half), new THREE.WebGLRenderTarget(bw, bh, half)]); }
    rtBloom.forEach(p => { p.dispose = () => { p[0].dispose(); p[1].dispose(); }; });
    const s = HQ ? 2 : 4;
    rtVol = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w / s)), Math.max(2, Math.floor(h / s)), half));
    const aw = Math.max(2, w >> 1), ah = Math.max(2, h >> 1);
    rtAO = [0, 1].map(() => new THREE.WebGLRenderTarget(aw, ah, half));
    rtW = w; rtH = h;
  }
  function blit(mat, target){ quad.material = mat; R.setRenderTarget(target); R.render(quadScene, quadCam); }

  function bakeEnvironment(scene){
    if (!pmrem){
      pmrem = new THREE.PMREMGenerator(R);
      envScene = new THREE.Scene();
      envMesh = new THREE.Mesh(new THREE.SphereGeometry(50, 28, 18), makeSkyMaterial());
      envScene.add(envMesh);
    }
    skyU.uEnv.value = 1;
    const prev = envRT;
    envRT = pmrem.fromScene(envScene, 0.02, 0.1, 100);
    skyU.uEnv.value = 0;
    scene.environment = envRT.texture;
    if (prev) prev.dispose();
    envDirty = false;
  }

  /* ---------------------------------------------------------------------
     8. Frame
     --------------------------------------------------------------------- */
  const TONE_K = 0.44;
  const pre = [];
  let last = 0, msAvg = 16, slowT = 0, fastT = 0, resScale = 1, envInt = 1, frameNo = 0;
  function render(renderer, scene, camera, ctx){
    if (!R) init(renderer);
    const now = performance.now(), rawDt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
    HQ = ctx.highQuality; autoResolution(rawDt, ctx);
    renderer.info.reset();
    renderer.getDrawingBufferSize(_v2);
    const w = Math.max(2, _v2.x), h = Math.max(2, _v2.y);
    if (w !== rtW || h !== rtH || (HQ !== !!rtScene.isWebGLMultisampleRenderTarget && renderer.capabilities.isWebGL2)) allocate(w, h);

    updateRig(ctx.env, ctx.phase, ctx.jump ? 0 : rawDt);
    U.uTime.value = (now * 0.001) % 3600;
    U.uWetness.value = 0;   // flat paint: no wet sheen
    { const w = ctx.env === 'undersea' || ctx.env === 'space_station' ? -1 : ctx.phase === 'night' || ['night_highway', 'snow'].includes(ctx.env) ? 0 : (ctx.phase === 'sunset' ? 1 : 0.85); U.uWarm.value += (w - U.uWarm.value) * (ctx.jump ? 1 : Math.min(1, rawDt * 2)); U.uInkRes.value = h; }
    const { sunLight: sun, hemiLight: hemi, rimLight: rim } = ctx;
    const keep = [sun.intensity, hemi.intensity, rim ? rim.intensity : 0, scene.fog.density, hemi.color.clone(), hemi.groundColor.clone()];
    hemi.color.lerp(_white, 0.42); hemi.groundColor.lerp(_white, 0.18);
    const dirL = cur.dir;
    U.uSunDir.value.copy(dirL);
    sun.position.copy(sun.target.position).addScaledVector(dirL, 95);
    sun.intensity *= cur.key; hemi.intensity *= cur.hemi; if (rim) rim.intensity = 0;
    scene.fog.density *= cur.fog * 0.45;   // clear, sunny film air
    U.uSunCol.value.copy(sun.color);
    U.uFogSun.value.copy(sun.color).multiplyScalar(cur.sunGlow * 0.24);
    U.uRimCol.value.copy(skyU.uMid.value).lerp(sun.color, 0.40).multiplyScalar(1.05);
    U.uUnlit.value = 1.0 / (cur.exp * TONE_K);
    scene.fog.color.multiplyScalar(U.uUnlit.value * 0.92);
    skyU.uSunAmt.value = ctx.phase === 'night' && ctx.env !== 'undersea' ? 0.35 : 1;
    if (envDirty) bakeEnvironment(scene);
    if (envInt !== cur.amb){ envInt = cur.amb; ENV_INT.value = envInt; }

    if (ctx.horizonRing){ const own = /^(mine|clock|trike|delivery)_/.test(ctx.env) || ['space_station', 'night_highway', 'undersea', 'giant_room', 'hanriver'].includes(ctx.env), c = ctx.horizonRing.material.color; if (own || ctx.phase === 'day') c.setRGB(1, 1, 1); else if (ctx.phase === 'sunset') c.setRGB(1.0, 0.66, 0.52); else c.setRGB(0.14, 0.20, 0.38); }
    if (!spot){ spot = new THREE.SpotLight('#eef5ff', 0, 52, 0.44, 0.78, 1.35); scene.add(spot, spot.target); }
    const me0 = ctx.riders && ctx.riders[0], lit = me0 && me0.root && ctx.phase === 'night' && ctx.env !== 'undersea';
    spot.intensity = lit ? 5.6 : 0;
    if (lit){ const o = me0.root.position; spot.position.set(o.x, o.y + 1.15, o.z - 0.7); spot.target.position.set(o.x, o.y - 0.9, o.z - 14); }

    scene.updateMatrixWorld(); if (camera.parent === null) camera.updateMatrixWorld();
    const autoU = scene.autoUpdate; scene.autoUpdate = false;
    for (const f of pre) f(renderer, scene, camera, ctx, rawDt, setCam);
    setCam(camera);
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);
    for (let bad; (bad = brokenProgram()) && dropNGR('link', programLog(bad));) renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = true;
    scene.autoUpdate = autoU;

    // Half-res Contact SSAO (HQ only)
    const useAO = false;   // flat shading: no screen-space occlusion pass
    if (useAO){
      aoU.tDepth.value = rtScene.depthTexture;
      aoU.uInvProj.value.copy(camera.projectionMatrix).invert();
      aoU.uPx.value.set(1 / rtAO[0].width, 1 / rtAO[0].height);
      blit(mAO, rtAO[0]);
      mAOBlur.uniforms.t.value = rtAO[0].texture; mAOBlur.uniforms.px.value.set(1 / rtAO[0].width, 0);
      blit(mAOBlur, rtAO[1]);
      mAOBlur.uniforms.t.value = rtAO[1].texture; mAOBlur.uniforms.px.value.set(0, 1 / rtAO[0].height);
      blit(mAOBlur, rtAO[0]);
    }

    // Bloom pyramid
    mBright.uniforms.t.value = rtScene.texture; mBright.uniforms.uK.value = 1.35 / (cur.exp * TONE_K);
    blit(mBright, rtBloom[0][0]);
    const levels = HQ ? 6 : 4;
    for (let i = 1; i < levels; i++){
      mDown.uniforms.t.value = rtBloom[i - 1][0].texture; mDown.uniforms.px.value.set(1 / rtBloom[i - 1][0].width, 1 / rtBloom[i - 1][0].height);
      blit(mDown, rtBloom[i][0]);
    }
    let src = rtBloom[levels - 1][0];
    for (let i = levels - 2; i >= 0; i--){
      mUp.uniforms.t.value = src.texture; mUp.uniforms.tB.value = rtBloom[i][0].texture; mUp.uniforms.px.value.set(0.5 / src.width, 0.5 / src.height); mUp.uniforms.uMix.value = 0.88;
      blit(mUp, rtBloom[i][1]); src = rtBloom[i][1];
    }

    // Volumetric light
    if (false){            // flat shading: no ray-marched light shafts
      volU.tDepth.value = rtScene.depthTexture; volU.tCol.value = rtScene.texture;
      const sm = sun.castShadow && sun.shadow.map ? sun.shadow.map.texture : null;
      volU.uHasShadow.value = sm && HQ ? 1 : 0; volU.tShadow.value = sm;
      if (sm) volU.uShadowMat.value.copy(sun.shadow.matrix);
      volU.uInvVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      volU.uCam.value.setFromMatrixPosition(camera.matrixWorld);
      volU.uAspect.value = w / h;
      const facing = U.uSunDirV.value.z < 0 ? Math.min(1, -U.uSunDirV.value.z * 2.2) : 0;
      _v3.copy(dirL).multiplyScalar(100).add(volU.uCam.value).project(camera);
      volU.uSunScr.value.set(_v3.x * 0.5 + 0.5, _v3.y * 0.5 + 0.5, facing);
      blit(mVol, rtVol[0]);
      for (let k = 0; k < 2; k++){
        mBlur.uniforms.t.value = rtVol[k].texture;
        mBlur.uniforms.px.value.set(k ? 0 : 1 / rtVol[0].width, k ? 1 / rtVol[0].height : 0);
        blit(mBlur, rtVol[1 - k]);
      }
    }

    finU.t.value = rtScene.texture; finU.tBloom.value = src.texture; finU.tVol.value = rtVol[0].texture; finU.tAO.value = rtAO[0].texture;
    finU.uHasAO.value = useAO ? 1 : 0; finU.uAO.value = cur.ao * 0.30;
    finU.uBloom.value = cur.bloom; finU.uRays.value = 0; finU.uExp.value = cur.exp; finU.uSat.value = cur.sat; finU.uCon.value = cur.con; finU.uVig.value = cur.vig * 0.25;
    finU.uSharp.value = 0.0;
    finU.uPx.value.set(1 / w, 1 / h);
    finU.uLift.value.fromArray(cur.lift); finU.uGain.value.fromArray(cur.gain);
    finU.uRayCol.value.copy(sun.color).multiplyScalar(1.12);
    blit(mFinal, null);

    sun.intensity = keep[0]; hemi.intensity = keep[1]; if (rim) rim.intensity = keep[2]; scene.fog.density = keep[3]; hemi.color.copy(keep[4]); hemi.groundColor.copy(keep[5]);
    frameNo++;
  }
  function setCam(c){ U.uSunDirV.value.copy(U.uSunDir.value).transformDirection(c.matrixWorldInverse); }

  const ENV_INT = { value: 1 };
  U.uEnvAmt = ENV_INT;
  SC.envmap_common_pars_fragment = SC.envmap_common_pars_fragment.replace('uniform float envMapIntensity;', 'uniform float envMapIntensity; uniform float uEnvAmt;');
  SC.envmap_physical_pars_fragment = SC.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* mix( envMapIntensity, 1.0, 0.78 ) * uEnvAmt');

  function autoResolution(dt, ctx){
    if (document.hidden || dt > 0.09 || window.FUNRIDE_NO_AUTORES) return;
    msAvg += (dt * 1000 - msAvg) * 0.04;
    slowT = msAvg > 24 ? slowT + dt : 0; fastT = msAvg < 17.5 ? fastT + dt : 0;
    let s = resScale;
    // one decisive step instead of five small ones: every step reallocates the render targets and costs a hitch
    if (slowT > 1.1 && s > 0.6){ s = Math.max(0.6, Math.min(s - 0.10, s * Math.sqrt(18 / msAvg))); slowT = 0; msAvg = 18; }
    else if (fastT > 14 && s < 1){ s = Math.min(1, s + 0.08); fastT = 0; }
    if (s !== resScale){ resScale = s; ctx.setResolution && ctx.setResolution(s); }
  }

  function init(renderer){
    R = renderer;
    R.toneMapping = THREE.NoToneMapping; R.outputEncoding = THREE.LinearEncoding;
    R.info.autoReset = false;
    allocate(2, 2);
    probeNGR();
  }

  /* ---------------------------------------------------------------------
     Ink: every character and prop wears a dark drawn contour (inverted hull,
     constant width on screen up close, thinning with distance)
     --------------------------------------------------------------------- */
  const inkMats = {}, inks = [];
  function inkMaterial(kind){
    if (!inkMats[kind]){
      const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uInkRes: U.uInkRes, uW: { value: kind === 'prop' ? 1.9 : (kind === 'leaf' ? 1.5 : 2.5) }, uTime: U.uTime, uWind: U.uWind, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.001 }, uInkK: { value: 1 } },
        defines: kind === 'leaf' ? { INK_LEAF: '' } : {},
        vertexShader: `
          #include <common>
          #include <skinning_pars_vertex>
          attribute vec3 aInk; uniform float uInkRes, uW, uTime, uWind; varying float vD;
          #ifdef INK_LEAF
            attribute float aSway;
          #endif
          void main(){
            vec3 objectNormal = aInk;
            #include <skinbase_vertex>
            #include <skinnormal_vertex>
            #include <begin_vertex>
            #ifdef USE_INSTANCING
              objectNormal = mat3( instanceMatrix ) * objectNormal;
            #endif
            #ifdef INK_LEAF
              #ifdef USE_INSTANCING
                vec3 swO = instanceMatrix[3].xyz;
              #else
                vec3 swO = modelMatrix[3].xyz;
              #endif
              float swP = uTime * 1.45 + swO.x * 0.21 + swO.z * 0.17, swA = aSway * uWind * ( 0.72 + 0.45 * sin( uTime * 0.42 + swO.z * 0.04 ) );
              transformed.x += ( sin( swP ) * 0.11 + sin( swP * 2.5 + position.y * 1.4 ) * 0.04 ) * swA;
              transformed.z += ( cos( swP * 0.85 ) * 0.075 + sin( swP * 3.3 + position.x * 2.2 ) * 0.032 ) * swA;
            #endif
            #include <skinning_vertex>
            #include <project_vertex>
            vD = - mvPosition.z;
            vec3 n = mat3( modelViewMatrix ) * objectNormal; n /= max( length( n ), 1e-5 );
            float px = 2.0 * min( max( vD, 0.4 ), 13.0 ) / ( projectionMatrix[1][1] * uInkRes );
            mvPosition.xyz += n * px * uW * ( uInkRes / 720.0 ) ;
            gl_Position = projectionMatrix * mvPosition;
          }`,
        fragmentShader: `uniform vec3 fogColor; uniform float fogDensity; varying float vD;
          void main(){ float f = 1.0 - exp( - fogDensity * fogDensity * vD * vD ); gl_FragColor = vec4( mix( vec3( 0.0075, 0.0095, 0.020 ), fogColor * 0.5, clamp( f + smoothstep( 20.0, 90.0, vD ) * 0.25, 0.0, 1.0 ) ), 1.0 ); }` });
      m.skinning = kind === 'skin'; inkMats[kind] = m;
    }
    return inkMats[kind];
  }
  // smooth hull normals: corners that share a point share a direction, so boxes stay closed
  function weldInk(g){
    if (g.attributes.aInk) return g;
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, map = new Map(), id = new Int32Array(n), acc = [];
    for (let i = 0; i < n; i++){
      const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000) + (g.attributes.skinIndex ? ',' + g.attributes.skinIndex.getX(i) : '');
      let q = map.get(k); if (q === undefined){ q = acc.length / 3; map.set(k, q); acc.push(0, 0, 0); } id[i] = q;
    }
    const seen = new Set();
    for (let i = 0; i < n; i++){ const q = id[i] * 3, x = N.getX(i), y = N.getY(i), z = N.getZ(i), key = id[i] + '|' + Math.round(x * 20) + ',' + Math.round(y * 20) + ',' + Math.round(z * 20); if (seen.has(key)) continue; seen.add(key); acc[q] += x; acc[q + 1] += y; acc[q + 2] += z; }
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++){ const q = id[i] * 3; let x = acc[q], y = acc[q + 1], z = acc[q + 2], l = Math.hypot(x, y, z); if (l < 1e-4){ x = N.getX(i); y = N.getY(i); z = N.getZ(i); l = Math.hypot(x, y, z) || 1; } a[i * 3] = x / l; a[i * 3 + 1] = y / l; a[i * 3 + 2] = z / l; }
    g.setAttribute('aInk', new THREE.BufferAttribute(a, 3));
    return g;
  }
  function regInk(m){ m.isInk = true; m.castShadow = m.receiveShadow = false; m.userData.noShadow = true; inks.push(m); return m; }
  function addInk(mesh, kind){
    if (!mesh.geometry.attributes.normal || !mesh.geometry.attributes.position.count) return null;
    weldInk(mesh.geometry); let o;
    if (mesh.isInstancedMesh){ o = new THREE.InstancedMesh(mesh.geometry, inkMaterial(kind || 'leaf'), 0); o.instanceMatrix = mesh.instanceMatrix; o.count = mesh.count; o.frustumCulled = false; }
    else if (mesh.isSkinnedMesh){ o = new THREE.SkinnedMesh(mesh.geometry, inkMaterial('skin')); o.bindMode = mesh.bindMode; o.skeleton = mesh.skeleton; o.bindMatrix.copy(mesh.bindMatrix); o.bindMatrixInverse.copy(mesh.bindMatrixInverse); }
    else o = new THREE.Mesh(mesh.geometry, inkMaterial(kind || 'prop'));
    o.inkOf = mesh; o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale); o.layers.mask = 2;   // layer 1: main view only, never in reflections
    mesh.parent.add(o); return regInk(o);
  }
  let inkTick = 0;
  pre.push((renderer, scene, camera, ctx) => {
    camera.layers.enable(1);
    const cz = camera.matrixWorld.elements[14], far = ctx.highQuality ? 48 : 22;
    for (const k in inkMats){ const u = inkMats[k].uniforms; u.fogColor.value.copy(scene.fog.color); u.fogDensity.value = scene.fog.density; }
    if ((inkTick = (inkTick + 1) % 400) === 0) for (let i = inks.length - 1; i >= 0; i--){ let q = inks[i]; while (q.parent) q = q.parent; if (q !== scene) { if (inks[i].dead) inks.splice(i, 1); else inks[i].dead = true; } else inks[i].dead = false; }
    for (const m of inks) if (!m.isInstancedMesh) m.visible = m.parent !== null && Math.abs(m.parent.matrixWorld.elements[14] - cz) < far;
  });

  window.FUNRIDE_GFX = {
    addInk, regInk, weldInk,
    U, PATTERNS, noiseTex, waterNormalTex, grainNormalTex, microTex, bumpToNormal, hash, fbm, skyU, cur, pre,
    makeSkyMaterial, setSky, render, clayReport, nextGenReport: clayReport,
    get resScale(){ return resScale; },
    stats: () => R ? R.info.render.calls : 0,
    get reflectionScale(){ return HQ ? 0.5 : 0.25; }
  };
})();
