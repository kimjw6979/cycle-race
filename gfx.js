/* =========================================================================
   FUN-RIDE 3D (펀라) — Animated-Film Graphics Core (gfx.js v21)
   - 선형 색공간 + HDR 렌더 타깃(MSAA)            : Linear-space HDR frame
   - HDR 하늘(절차적 노이즈 구름) → PMREM 환경광    : HDRI-style image based lighting
   - 범프 텍스처 → 노멀 맵 자동 변환                : Normal mapping
   - 서브서피스 스캐터링(피부·나뭇잎) + 림 라이트    : Subsurface scattering
   - 볼류메트릭 라이트(그림자맵 레이마칭 + 태양 광선) : Volumetric light
   - 블룸 · 톤매핑 · 코스별 컬러그레이딩             : Post processing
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
    return _setStyle.call(this, s);           // colour names end up in setHex above
  };
  const clamp01 = x => Math.max(0, Math.min(1, x));
  CP.getHex = function(){
    return (Math.round(clamp01(l2s(this.r)) * 255) << 16) ^ (Math.round(clamp01(l2s(this.g)) * 255) << 8) ^ Math.round(clamp01(l2s(this.b)) * 255);
  };

  /* ---------------------------------------------------------------------
     2. Deterministic tiling noise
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
    const ax = x0 % p, ay = y0 % p, bx = (x0 + 1) % p, by = (y0 + 1) % p;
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
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
  // R: smooth fbm  G: second fbm  B: puffy worley fbm  A: fine grain
  const noiseTex = dataTex(256, (u, v) => [
    fbm(u, v, 4, 5, 11), fbm(u, v, 5, 5, 57),
    worley(u, v, 5, 3) * 0.55 + worley(u, v, 10, 13) * 0.29 + worley(u, v, 21, 23) * 0.16,
    fbm(u, v, 24, 3, 91)
  ]);
  // Tiling water-surface normal (RG) + height (B) + foam cells (A)
  const waterNormalTex = (function(){
    const N = 256, h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N;
      const r = 1 - Math.abs(fbm(u, v, 5, 4, 5) * 2 - 1);
      h[y * N + x] = r * r * 0.62 + fbm(u, v, 9, 4, 41) * 0.38;
    }
    const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
    return dataTex(N, (u, v) => {
      const x = Math.round(u * N), y = Math.round(v * N);
      const dx = (at(x - 1, y) - at(x + 1, y)) * 9, dy = (at(x, y - 1) - at(x, y + 1)) * 9, l = Math.hypot(dx, dy, 1);
      return [dx / l * 0.5 + 0.5, dy / l * 0.5 + 0.5, at(x, y), Math.pow(worley(u, v, 11, 77), 2.2)];
    });
  })();

  // Fine asphalt / plaster grain as a tiling normal map
  const grainNormalTex = (function(){
    const N = 256, h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = fbm(x / N, y / N, 30, 3, 7) * 0.75 + worley(x / N, y / N, 44, 9) * 0.25;
    const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
    return dataTex(N, (u, v) => { const x = Math.round(u * N), y = Math.round(v * N), dx = (at(x - 1, y) - at(x + 1, y)) * 2.2, dy = (at(x, y - 1) - at(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1); return [dx / l * 0.5 + 0.5, dy / l * 0.5 + 0.5, 1 / l * 0.5 + 0.5, at(x, y)]; });
  })();

  // Tactile 3D Polymer Clay map: soft hand-kneaded dimples + sculpted thumbprint ridges + matte clay micro-grain
  const clayTex = (function(){
    const N = 256, h = new Float32Array(N * N);
    const prints = [
      [0.24, 0.28, 0.19, 0.12,  0.40],
      [0.72, 0.22, 0.17, 0.11, -0.70],
      [0.48, 0.56, 0.21, 0.13,  1.10],
      [0.18, 0.78, 0.18, 0.11, -0.30],
      [0.80, 0.76, 0.20, 0.12,  0.80]
    ];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
      const u = x / N, v = y / N;
      const dimple = fbm(u, v, 6, 3, 211);
      const fine   = fbm(u, v, 24, 2, 307);
      let fp = 0;
      for (const [cx, cy, rx, ry, ang] of prints){
        let dx = u - cx; if (dx > 0.5) dx -= 1; if (dx < -0.5) dx += 1;
        let dy = v - cy; if (dy > 0.5) dy -= 1; if (dy < -0.5) dy += 1;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const lx = (dx * ca - dy * sa) / rx, ly = (dx * sa + dy * ca) / ry;
        const d = Math.hypot(lx, ly);
        if (d < 1.0){
          const mask = Math.pow(1 - d * d, 1.6);
          const ridge = Math.sin(d * 26.0 + (dimple - 0.5) * 3.8) * 0.5 + 0.5;
          fp += (ridge - 0.5) * mask * 0.34;
        }
      }
      h[y * N + x] = Math.max(0, Math.min(1, dimple * 0.62 + fine * 0.24 + 0.07 + fp));
    }
    const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
    return dataTex(N, (u, v) => {
      const x = Math.round(u * N), y = Math.round(v * N);
      const dx = (at(x - 1, y) - at(x + 1, y)) * 1.4;
      const dy = (at(x, y - 1) - at(x, y + 1)) * 1.4;
      const hv = at(x, y);
      return [dx * 0.5 + 0.5, dy * 0.5 + 0.5, hv, Math.min(1, 0.72 + hv * 0.45)];
    });
  })();

  /* ---------------------------------------------------------------------
     3. Shared uniforms + bump → normal map conversion
     --------------------------------------------------------------------- */
  const U = {
    uSunDirV:  { value: new THREE.Vector3(0, 1, 0) },
    uSunDir:   { value: new THREE.Vector3(0, 1, 0) },
    uSunCol:   { value: new THREE.Color(1, 1, 1) },
    uFogSun:   { value: new THREE.Color(0, 0, 0) },
    uRimCol:   { value: new THREE.Color(0.4, 0.5, 0.6) },
    uUnlit:    { value: 1.9 },
    uTime:     { value: 0 },
    uWind:     { value: 1 },
    uNoise:    { value: noiseTex },
    uClay:     { value: clayTex },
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
    const k = Math.min(2.4, 0.22 / dev) * 1.6;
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

  const MP = THREE.Material.prototype;
  const _setValues = MP.setValues;
  MP.setValues = function(v){
    if (v){
      if (v.map){ v.map.encoding = THREE.sRGBEncoding; if (v.map.anisotropy < 8) v.map.anisotropy = 8; }
      if (v.emissiveMap) v.emissiveMap.encoding = THREE.sRGBEncoding;
      if (this.isMeshStandardMaterial){
        this.extensions = Object.assign({}, this.extensions, { derivatives: true });
        v = Object.assign({}, v);
        delete v.envMap;                              // lit by the live HDR sky (scene.environment)
        if (v.bumpMap){
          const nt = bumpToNormal(v.bumpMap);
          if (nt){ v.normalMap = nt; const s = Math.min(1.0, 0.12 + (v.bumpScale || 0.05) * 3.2); v.normalScale = new THREE.Vector2(s, s); }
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
      float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
    #else
      float fogFactor = smoothstep( fogNear, fogFar, fogDepth );
    #endif
    float fogS = max( dot( normalize( vFogV ), uSunDirV ), 0.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + uFogSun * ( pow( fogS, 5.0 ) * 0.7 + pow( fogS, 24.0 ) ), fogFactor );
  #endif`;
  // Wrapped, colour-bleeding diffuse + back-lit translucency (subsurface scattering approximation)
  SC.lights_physical_pars_fragment = SC.lights_physical_pars_fragment.replace(
    /reflectedLight\.directDiffuse \+= \( 1\.0 - clearcoatDHR \) \* irradiance \* BRDF_Diffuse_Lambert\( material\.diffuseColor \);/,
    `#ifdef GFX_SSS
      float sssNL = dot( geometry.normal, directLight.direction );
      vec3 sssW = vec3( 0.55, 0.26, 0.16 ) * gSss;
      vec3 sssD = saturate( ( vec3( sssNL ) + sssW ) / ( 1.0 + sssW ) );
      float sssB = pow( saturate( dot( geometry.viewDir, - normalize( directLight.direction + geometry.normal * 0.42 ) ) ), 3.2 );
      vec3 sssI = ( sssD + sssB * gSss * vec3( 1.15, 0.66, 0.42 ) ) * directLight.color * PI;
      reflectedLight.directDiffuse += sssI * BRDF_Diffuse_Lambert( material.diffuseColor );
    #elif defined( GFX_LEAF )
      float lfNL = dot( geometry.normal, directLight.direction );
      float lfD = saturate( lfNL * 0.62 + 0.38 );
      float lfB = pow( saturate( dot( geometry.viewDir, - directLight.direction ) * 0.5 + 0.5 ), 3.0 );
      vec3 lfC = material.diffuseColor;
      reflectedLight.directDiffuse += directLight.color * lfC * ( lfD * lfD * 0.95 + lfB * saturate( 0.75 - lfNL * 0.4 ) * vec3( 1.05, 1.0, 0.45 ) * 0.62 );
    #else
      float clNL = dot( geometry.normal, directLight.direction );
      float clWrap = saturate( ( clNL + 0.24 ) / 1.24 );
      float clBack = pow( saturate( dot( geometry.viewDir, - normalize( directLight.direction + geometry.normal * 0.45 ) ) ), 3.0 );
      vec3 clIrr = ( clWrap + clBack * 0.14 * vec3( 1.08, 0.88, 0.72 ) ) * directLight.color * PI;
      reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * clIrr * BRDF_Diffuse_Lambert( material.diffuseColor );
    #endif`);

  const NOISE_GLSL = `
    uniform sampler2D uNoise;
    float gnoise( vec2 p ){ return texture2D( uNoise, p ).r; }`;

  MP.onBeforeCompile = function gfxHook(shader){
    for (const k in U) if (!(k in shader.uniforms)) shader.uniforms[k] = U[k];
    const isStd = !!this.isMeshStandardMaterial;
    if (isStd){
      this.extensions = Object.assign({}, this.extensions, { derivatives: true });
      const D = this.defines || {};
      shader.vertexShader = shader.vertexShader
        .replace('#define STANDARD', `#define STANDARD
          uniform float uTime; uniform float uWind;
          varying vec3 vClayP;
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
          #ifdef GFX_PAT
            vClayP = position * 2.4;
          #else
            #ifdef USE_INSTANCING
              vClayP = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz * 0.42;
            #else
              vClayP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz * 0.42;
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
            float swP = uTime * 1.35 + swO.x * 0.21 + swO.z * 0.17;
            float swA = aSway * uWind;
            transformed.x += ( sin( swP ) * 0.10 + sin( swP * 2.3 + position.y ) * 0.035 ) * swA;
            transformed.z += ( cos( swP * 0.83 ) * 0.07 + sin( swP * 3.1 + position.x * 2.0 ) * 0.03 ) * swA;
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#define STANDARD', `#define STANDARD
          uniform vec3 uRimCol; uniform float uUnlit; uniform float uTime; uniform vec3 uScroll;
          uniform sampler2D uClay;
          varying vec3 vClayP;
          #ifndef USE_FOG
            uniform vec3 uSunDirV;
          #endif
          ${NOISE_GLSL}
          float gSss = 0.0;
          vec3 clayBump( vec3 P, vec3 N, float h ){
            vec3 sx = dFdx( P ), sy = dFdy( P ), r1 = cross( sy, N ), r2 = cross( N, sx );
            float det = dot( sx, r1 );
            if ( abs( det ) < 1e-7 ) return N;
            vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 );
            return normalize( abs( det ) * N - g );
          }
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
            // Procedural fbm break-up: hides texture tiling and paints broad warm/cool patches
            vec2 gUv = vUv;
            float gN1 = gnoise( gUv * GFX_GROUND * 0.31 );
            float gN2 = gnoise( gUv.yx * GFX_GROUND * 1.27 + 0.37 );
            vec4 texelColor = mapTexelToLinear( texture2D( map, gUv ) );
            vec4 texelB = mapTexelToLinear( texture2D( map, gUv * 0.43 + 0.19 ) );
            texelColor.rgb = mix( texelColor.rgb, texelB.rgb, smoothstep( 0.42, 0.66, gN2 ) * GFX_MIXB );
            texelColor.rgb *= 0.80 + 0.42 * gN1 + 0.14 * ( gN2 - 0.5 );
            texelColor.rgb *= mix( vec3( 0.95, 1.0, 1.06 ), vec3( 1.07, 1.01, 0.90 ), smoothstep( 0.3, 0.7, gN1 ) );
            #ifdef GFX_NUV
              texelColor.rgb *= 0.84 + 0.32 * texture2D( normalMap, vUv * GFX_NUV ).a;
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
          float gClayMask = smoothstep( 0.20, 0.38, roughnessFactor ) * ( 1.0 - metalnessFactor * 0.85 );
          #if defined( GFX_GROUND ) && defined( USE_MAP )
            vec4 gClayS = texture2D( uClay, vUv * 4.5 );
          #else
            vec4 gClayS = texture2D( uClay, vClayP.xy * 0.45 + vClayP.z * 0.17 ) * 0.55
                        + texture2D( uClay, vClayP.zy * 0.52 - vClayP.x * 0.19 ) * 0.45;
          #endif
          roughnessFactor = mix( roughnessFactor, clamp( roughnessFactor * 0.45 + 0.40, 0.58, 0.84 ), gClayMask * 0.86 );
          diffuseColor.rgb *= mix( 1.0, 0.93 + 0.13 * gClayS.b, gClayMask );
          #ifdef GFX_PBR
            totalEmissiveRadiance += diffuseColor.rgb * vPBR.w * uUnlit;
            diffuseColor.rgb *= 1.0 - min( vPBR.w, 0.92 );
          #endif`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          #ifdef GFX_LEAF
            normal = normalize( vNormal );      // crown-shaped normals: never flip on back faces
          #endif`)
        .replace('#include <normal_fragment_maps>', `${D.GFX_NUV ? SC.normal_fragment_maps.replace(/vUv/g, '( vUv * GFX_NUV )') : '#include <normal_fragment_maps>'}
          #ifdef GFX_PAT
            normal = gfxBump( - vViewPosition, normal, ( gPatH + ( gClayS.b - 0.5 ) * 0.009 * gClayMask ) * smoothstep( 22.0, 4.0, vViewPosition.z ) );
          #else
            #ifndef GFX_LEAF
              normal = clayBump( - vViewPosition, normal, ( gClayS.b - 0.5 ) * 0.017 * gClayMask * smoothstep( 30.0, 3.5, vViewPosition.z ) );
            #endif
          #endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          float rimF = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.4 );
          reflectedLight.indirectDiffuse += uRimCol * rimF * GFX_RIM * ( 0.30 + diffuseColor.rgb ) * ( 0.55 + 0.45 * saturate( dot( normal, uSunDirV ) + 0.5 ) );`)
        .replace('GFX_PAT_CODE', D.GFX_PAT !== undefined ? (PATTERNS[D.GFX_PAT] || '') : '');
      shader.fragmentShader = `#ifndef GFX_RIM\n#define GFX_RIM 0.35\n#endif\n` + shader.fragmentShader;
      if (D.GFX_PAT !== undefined) shader.uniforms.uKit = this.userData.kit || NO_KIT;
    } else if (this.isMeshBasicMaterial){
      shader.fragmentShader = shader.fragmentShader
        .replace('uniform vec3 diffuse;', 'uniform vec3 diffuse; uniform float uUnlit;')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( outgoingLight * uUnlit, diffuseColor.a );');
    }
  };
  // Materials that share the same source share one GPU program; patterns need their own key.
  MP.customProgramCacheKey = function(){ return 'gfx24bclay' + ((this.defines && this.defines.GFX_PAT) || '') + (this.defines && this.defines.GFX_NUV ? 'n' : ''); };

  const PATTERNS = {};   // filled by actor.js
  const NO_KIT = { value: Array.from({ length: 14 }, () => new THREE.Color(1, 1, 1)) };

  /* ---------------------------------------------------------------------
     5. HDR sky dome (procedural clouds, sun, stars, rainbow) → environment light
     --------------------------------------------------------------------- */
  const skyU = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() },
    uGround: { value: new THREE.Color('#7a6a50') },
    uPaint: { value: null }, uPaintMix: { value: 0 },
    uCloud: { value: 0.6 }, uNight: { value: 0 }, uRainbow: { value: 0 }, uSunAmt: { value: 1 },
    uCloudLit: { value: new THREE.Color(1, 1, 1) }, uCloudShade: { value: new THREE.Color(0.6, 0.7, 0.9) },
    uEnv: { value: 0 }, uUnlit: U.uUnlit, uSunDir: U.uSunDir, uSunCol: U.uSunCol, uTime: U.uTime, uNoise: U.uNoise
  };
  const SKY_FRAG = `
    varying vec3 vDir;
    uniform vec3 uTop, uMid, uBot, uGround, uSunDir, uSunCol, uCloudLit, uCloudShade;
    uniform sampler2D uPaint, uNoise;
    uniform float uPaintMix, uCloud, uNight, uRainbow, uSunAmt, uEnv, uUnlit, uTime;
    float puff( vec2 p ){
      vec4 a = texture2D( uNoise, p );
      vec4 b = texture2D( uNoise, p * 2.7 + 0.31 );
      vec4 c = texture2D( uNoise, p * 6.1 + a.r * 0.12 );
      return a.b * 0.50 + a.r * 0.26 + b.b * 0.17 + c.b * 0.07;
    }
    void main(){
      vec3 d = normalize( vDir );
      float h = d.y;
      vec3 col = mix( uBot, uMid, smoothstep( 0.0, 0.17, h ) );
      col = mix( col, uTop, smoothstep( 0.10, 0.62, h ) );
      float sd = max( dot( d, uSunDir ), 0.0 );
      col += uSunCol * uSunAmt * ( pow( sd, 6.0 ) * 0.10 + pow( sd, 48.0 ) * 0.30 );
      if ( uPaintMix > 0.0 ){
        vec2 uv = vec2( atan( d.x, -d.z ) / 6.2831853 + 0.5, asin( clamp( h, -1.0, 1.0 ) ) / 3.14159265 + 0.5 );
        col = mix( col, pow( texture2D( uPaint, uv ).rgb, vec3( 2.2 ) ), uPaintMix );
      }
      if ( uNight > 0.0 && h > 0.0 ){
        vec2 sp = vec2( atan( d.x, -d.z ) * 42.0, h * 74.0 );
        vec2 ci = floor( sp ), cf = fract( sp ) - 0.5;
        float r = fract( sin( dot( ci, vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
        vec2 o = vec2( fract( r * 17.3 ), fract( r * 91.7 ) ) * 0.7 - 0.35;
        float tw = 0.7 + 0.3 * sin( uTime * ( 1.0 + r * 3.0 ) + r * 40.0 );
        col += vec3( 0.85, 0.92, 1.0 ) * step( 0.80, r ) * smoothstep( 0.13, 0.0, length( cf - o ) ) * tw * uNight * ( 0.4 + r ) * smoothstep( 0.02, 0.2, h );
      }
      if ( uRainbow > 0.0 ){
        float ra = acos( clamp( dot( d, normalize( vec3( 0.10, -0.16, -1.0 ) ) ), -1.0, 1.0 ) );
        float t = ( ra - 0.50 ) / 0.085;
        vec3 rb = clamp( abs( mod( ( 0.02 + ( 1.0 - t ) * 0.76 ) * 6.0 + vec3( 0.0, 4.0, 2.0 ), 6.0 ) - 3.0 ) - 1.0, 0.0, 1.0 );
        col = mix( col, mix( rb, vec3( 1.0 ), 0.25 ), smoothstep( 0.0, 0.18, t ) * smoothstep( 1.0, 0.82, t ) * uRainbow * smoothstep( 0.0, 0.10, h ) );
      }
      if ( uCloud > 0.0 && h > 0.0 ){
        // Cumulus banks (azimuth × elevation) + high streaky cirrus
        float az = atan( d.x, -d.z ) / 6.2831853;
        vec2 p = vec2( az * 3.0 + uTime * 0.0009, h * 1.55 + 0.13 );
        vec2 ld = normalize( vec2( uSunDir.x, uSunDir.y + 0.35 ) );
        float n0 = puff( p );
        float th = 0.700 - uCloud * 0.150 + smoothstep( 0.10, 0.56, h ) * 0.24 + smoothstep( 0.05, 0.0, h ) * 0.05;
        float den = smoothstep( th, th + 0.045, n0 );
        float n1 = puff( p + ld * vec2( 0.014, 0.022 ) );
        float lit = clamp( 0.58 + ( n0 - n1 ) * 7.5, 0.0, 1.0 );
        vec3 cc = mix( uCloudShade, uCloudLit, smoothstep( 0.10, 0.92, lit ) );
        cc += uSunCol * pow( sd, 10.0 ) * 0.35 * uSunAmt * ( 1.0 - den * 0.5 );
        col = mix( col, cc, den * smoothstep( 0.0, 0.05, h ) * 0.94 );
        vec2 q = d.xz / ( h + 0.22 );
        float ci = texture2D( uNoise, vec2( q.x * 0.035, q.y * 0.11 ) + uTime * 0.0006 ).r * texture2D( uNoise, q * 0.05 ).g;
        col = mix( col, uCloudLit, smoothstep( 0.27, 0.48, ci ) * 0.34 * uCloud * smoothstep( 0.12, 0.42, h ) );
      }
      if ( uEnv > 0.5 ){
        col = mix( uGround, col, smoothstep( -0.10, 0.06, h ) );
        col += uSunCol * uSunAmt * pow( sd, 90.0 ) * 1.6;
        col = mix( vec3( dot( col, vec3( 0.25, 0.55, 0.20 ) ) ), col, 0.52 );   // soft, film-like fill light
        gl_FragColor = vec4( min( col * uUnlit, vec3( 24.0 ) ), 1.0 );
        #include <encodings_fragment>
      } else {
        col += uSunCol * uSunAmt * ( smoothstep( 0.99955, 0.99975, sd ) * 9.0 + pow( sd, 700.0 ) * 1.4 );
        gl_FragColor = vec4( col * uUnlit, 1.0 );
      }
    }`;
  const SKY_VERT = 'varying vec3 vDir; void main(){ vDir = ( modelMatrix * vec4( position, 0.0 ) ).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
  function makeSkyMaterial(){
    return new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false });
  }

  // Styles whose hand-painted sky carries story elements (planets, ceiling, reef light…) keep the painting.
  const PAINTED = { giant_room: 1, space_station: 1, undersea: 1 };
  const CLOUDS = { calm_trail: 0.86, sky_island: 0.92, clear_valley: 0.72, dessert_bakery: 0.80, swiss_alps: 0.66, ocean_open: 0.62, desert_oasis: 0.26, night_highway: 0.22, anime_city: 0.72, rainbow_pop: 0.66, rainbow_country: 0.74, venice_canal: 0.58, secret_garden: 0.60, canyon_3d: 0.60 };
  let skyKey = '', envDirty = true;
  function setSky(top, mid, bot, ridge, sunGlow, horizonStyle, skyStyle, paintedTex, indoor){
    const key = [top, mid, bot, ridge, sunGlow, skyStyle, indoor].join('|');
    if (key === skyKey) return;
    skyKey = key; envDirty = true;
    skyU.uTop.value.set(top); skyU.uMid.value.set(mid); skyU.uBot.value.set(bot);
    skyU.uGround.value.set(ridge).lerp(skyU.uBot.value, 0.35).multiplyScalar(0.55);
    skyU.uPaint.value = paintedTex; paintedTex.encoding = THREE.LinearEncoding;
    skyU.uPaintMix.value = PAINTED[skyStyle] ? 0.92 : 0;
    const lum = skyU.uTop.value.r * 0.2 + skyU.uTop.value.g * 0.7 + skyU.uTop.value.b * 0.1;
    const night = !sunGlow || skyStyle === 'night_highway' || lum < 0.012;
    skyU.uNight.value = (night && !PAINTED[skyStyle]) ? 1 : 0;
    skyU.uRainbow.value = (skyStyle === 'rainbow_country' || skyStyle === 'rainbow_pop') && !night ? 0.42 : 0;
    skyU.uCloud.value = indoor || PAINTED[skyStyle] ? 0 : (CLOUDS[skyStyle] !== undefined ? CLOUDS[skyStyle] : 0.66) * (night ? 0.75 : 1);
    if (night){
      skyU.uCloudLit.value.copy(skyU.uBot.value).multiplyScalar(1.7);
      skyU.uCloudShade.value.copy(skyU.uMid.value).multiplyScalar(0.85);
    } else {
      skyU.uCloudLit.value.setRGB(1.06, 1.03, 0.98).lerp(skyU.uBot.value, 0.20);
      skyU.uCloudShade.value.copy(skyU.uMid.value).lerp(skyU.uBot.value, 0.55).lerp(new THREE.Color(0.55, 0.62, 0.80), 0.35).multiplyScalar(0.80);
    }
  }

  /* ---------------------------------------------------------------------
     6. Light rig + colour grade per world
     --------------------------------------------------------------------- */
  const D2R = Math.PI / 180;
  const dirFrom = (az, el) => new THREE.Vector3(Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R));
  // az: 0 = straight ahead, negative = left.  key/amb multiply the game's own light levels.
  const RIG = {
    day:    { az: -62, el: 41, key: 3.9, amb: 0.86, hemi: 0.62, exp: 0.60, fog: 2.1, sunGlow: 0.75, rays: 0.55, bloom: 0.55, sat: 1.12, con: 1.06, lift: [0.004, 0.004, 0.012], gain: [1.03, 1.00, 0.97], vig: 0.20 },
    sunset: { az: -23, el: 11, key: 4.4, amb: 0.95, hemi: 0.60, exp: 0.66, fog: 2.2, sunGlow: 0.95, rays: 0.85, bloom: 0.80, sat: 1.14, con: 1.07, lift: [0.014, 0.004, 0.020], gain: [1.08, 0.99, 0.91], vig: 0.26 },
    night:  { az: 34,  el: 34, key: 2.6, amb: 1.25, hemi: 0.75, exp: 0.98, fog: 1.7, sunGlow: 0.4, rays: 0.55, bloom: 1.15, sat: 1.08, con: 1.05, lift: [0.004, 0.007, 0.022], gain: [0.96, 1.00, 1.09], vig: 0.30 }
  };
  const WORLD = {
    velodrome:     { az: 40, el: 68, key: 2.7, amb: 1.0, hemi: 0.9, exp: 0.62, fog: 1, rays: 0, sunGlow: 0, bloom: 0.45 },
    keirin:        { az: 40, el: 68, key: 2.7, amb: 1.0, hemi: 0.9, exp: 0.62, fog: 1, rays: 0, sunGlow: 0, bloom: 0.45 },
    undersea:      { az: -18, el: 62, key: 2.6, amb: 1.25, hemi: 0.9, exp: 0.86, fog: 2.6, rays: 1.5, sunGlow: 0.9, bloom: 0.9, gain: [0.90, 1.03, 1.08], sat: 1.12 },
    space_station: { az: -40, el: 34, key: 3.4, amb: 1.2, hemi: 0.8, exp: 0.84, fog: 1.0, rays: 0.12, sunGlow: 0.2, bloom: 1.35, gain: [1.0, 0.98, 1.10] },
    giant_room:    { az: -70, el: 46, key: 3.6, amb: 0.62, hemi: 0.45, exp: 0.60, fog: 1.7, rays: 1.1, sunGlow: 0.5, gain: [1.05, 1.0, 0.92], bloom: 0.55 },
    calm_trail:    { key: 3.1, amb: 0.80, exp: 0.60, fog: 3.0, rays: 0.85, sat: 1.02, gain: [1.0, 1.01, 1.0], con: 1.02 },
    secret_garden: { az: -48, el: 34, rays: 1.15, gain: [1.05, 1.01, 0.92] },
    savanna:       { az: -54, el: 30, gain: [1.0, 1.0, 1.0], fog: 1.7, sunGlow: 0.35, rays: 0.45, sat: 0.98, amb: 0.95 },
    desert_oasis:  { az: -52, el: 32, gain: [1.0, 1.0, 1.0], sunGlow: 0.45, fog: 1.7, sat: 1.02 },
    japan_autumn:  { az: -46, el: 30, gain: [1.06, 0.99, 0.92], rays: 0.9 },
    snow:          { key: 3.7, amb: 0.52, exp: 0.52, sat: 1.10, gain: [0.98, 1.0, 1.05] },
    swiss_alps:    { gain: [1.0, 1.01, 1.02] },
    dessert_bakery:{ sat: 1.10, gain: [1.05, 0.99, 1.0], bloom: 0.75, exp: 0.56 },
    rainbow_pop:   { sat: 1.12, bloom: 0.6, exp: 0.55 },
    horse_derby:   { az: -52, el: 34, rays: 0.72, gain: [1.03, 1.02, 0.94], fog: 1.9, sat: 1.10 },
    dino_flume:    { az: -50, el: 36, rays: 1.2, gain: [1.02, 1.03, 0.92], fog: 2.7 },
    ocean_swim:    { az: -26, el: 24, key: 4.2, amb: 0.75, fog: 2.3, sunGlow: 0.9, rays: 0.5, gain: [1.0, 1.01, 1.02], bloom: 0.75 },
    coast:         { gain: [1.03, 1.01, 0.98] },
    city:          { az: -38, el: 56, amb: 1.25, hemi: 0.95, exp: 0.66, gain: [1.0, 1.0, 1.04] },
    f1_circuit:    { az: -30, el: 60, amb: 1.30, hemi: 1.0, exp: 0.68 },
    venice_canal:  { az: -66, el: 44 },
    night_highway: { az: 34, el: 34, key: 2.5, amb: 1.2, hemi: 0.75, exp: 0.98, fog: 1.4, bloom: 1.4, rays: 0.10, sunGlow: 0.10, lift: [0.004, 0.006, 0.020], gain: [0.98, 1.0, 1.08] }
  };
  const cur = { key: 4, amb: 0.6, hemi: 0.4, exp: 0.6, fog: 2, sunGlow: 0.7, rays: 0.5, bloom: 0.5, sat: 1.1, con: 1.06, vig: 0.2, lift: [0, 0, 0], gain: [1, 1, 1], dir: dirFrom(-62, 41) };
  let rigKey = '';
  function updateRig(env, phase, dt){
    const base = RIG[phase] || RIG.day, w = WORLD[env] || {};
    const fixed = env === 'undersea' || env === 'space_station' || env === 'night_highway' || env === 'giant_room' || env === 'velodrome' || env === 'keirin';
    const use = (phase === 'day' || fixed) ? Object.assign({}, base, w) : Object.assign({}, base, { rays: Math.max(base.rays, (w.rays || 0) * 0.8), fog: Math.max(base.fog, (w.fog || 0) * 0.8) });
    const key = env + phase, k = (rigKey === '' || rigKey.indexOf(env) !== 0 && dt === 0) ? 1 : Math.min(1, dt * 1.6);
    if (key !== rigKey){ rigKey = key; envDirty = true; cur.dir.copy(dirFrom(use.az, use.el)); }
    for (const p of ['key', 'amb', 'hemi', 'exp', 'fog', 'sunGlow', 'rays', 'bloom', 'sat', 'con', 'vig']) cur[p] += (use[p] - cur[p]) * k;
    for (let i = 0; i < 3; i++){ cur.lift[i] += (use.lift[i] - cur.lift[i]) * k; cur.gain[i] += (use.gain[i] - cur.gain[i]) * k; }
  }

  /* ---------------------------------------------------------------------
     7. Post-processing chain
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
      float l = max( c.r, max( c.g, c.b ) );
      gl_FragColor = vec4( c * smoothstep( uK, uK * 2.4, l ), 1.0 );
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
  // Volumetric light: ray-march the sun's shadow map + streaks from the bright sky around the sun
  const volU = {
    tDepth: { value: null }, tCol: { value: null }, tShadow: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uHasShadow: { value: 0 },
    uInvVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSunDir: U.uSunDir, uSunScr: { value: new THREE.Vector3() }, uAspect: { value: 1.7 }, uFrame: { value: 0 }
  };
  const mVol = pass(volU, `
    #include <packing>
    uniform sampler2D tDepth, tCol, tShadow; uniform mat4 uShadowMat, uInvVP; uniform vec3 uCam, uSunDir, uSunScr;
    uniform float uHasShadow, uAspect, uFrame;
    void main(){
      float dz = texture2D( tDepth, vUv ).r;
      vec4 wp = uInvVP * vec4( vUv * 2.0 - 1.0, dz * 2.0 - 1.0, 1.0 ); wp.xyz /= wp.w;
      vec3 rd = wp.xyz - uCam; float len = length( rd ); rd /= len;
      float jit = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
      float mu = max( dot( rd, uSunDir ), 0.0 );
      float acc = 0.0;
      if ( uHasShadow > 0.5 ){
        float maxL = min( len, 62.0 ), st = maxL / 14.0;
        for ( int i = 0; i < 14; i ++ ){
          vec3 p = uCam + rd * ( ( float( i ) + jit ) * st );
          vec4 s = uShadowMat * vec4( p, 1.0 ); s.xyz /= s.w;
          float lit = 1.0;
          if ( s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0 ) lit = step( s.z - 0.002, unpackRGBAToDepth( texture2D( tShadow, s.xy ) ) );
          acc += lit * exp( - max( p.y - uCam.y + 1.5, 0.0 ) * 0.05 );
        }
        acc *= st / 62.0 * ( 0.10 + 0.62 * pow( mu, 3.0 ) + 0.5 * pow( mu, 14.0 ) );
      }
      float ray = 0.0;
      if ( uSunScr.z > 0.0 ){
        vec2 dl = ( uSunScr.xy - vUv ) * 0.82 / 18.0; vec2 uv = vUv + dl * jit; float w = 1.0;
        for ( int i = 0; i < 18; i ++ ){
          vec2 q = clamp( uv, 0.002, 0.998 );
          float sky = step( 0.99998, texture2D( tDepth, q ).r );
          float r = length( ( q - uSunScr.xy ) * vec2( uAspect, 1.0 ) );
          ray += sky * w * smoothstep( 1.05, 0.05, r );
          w *= 0.94; uv += dl;
        }
        ray = ray / 12.0 * uSunScr.z;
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
    t: { value: null }, tBloom: { value: null }, tVol: { value: null }, uBloom: { value: 0.5 }, uRays: { value: 0.5 }, uExp: { value: 0.6 }, uSat: { value: 1.1 }, uCon: { value: 1.05 },
    uVig: { value: 0.2 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uRayCol: { value: new THREE.Color(1, 1, 1) }, uTime: U.uTime
  };
  const mFinal = pass(finU, `
    uniform sampler2D t, tBloom, tVol; uniform float uBloom, uRays, uExp, uSat, uCon, uVig, uTime; uniform vec3 uLift, uGain, uRayCol;
    // Hue-preserving highlight compression keeps the base colours true (Khronos PBR Neutral curve)
    vec3 neutral( vec3 c ){
      float x = min( c.r, min( c.g, c.b ) ); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o;
      float p = max( c.r, max( c.g, c.b ) ); const float s = 0.70; if ( p < s ) return c;
      float d = 1.0 - s; float np = 1.0 - d * d / ( p + d - s ); c *= np / p;
      float g = 1.0 - 1.0 / ( 0.18 * ( p - np ) + 1.0 ); return mix( c, vec3( np ), g );
    }
    void main(){
      vec3 c = texture2D( t, vUv ).rgb;
      c += texture2D( tBloom, vUv ).rgb * uBloom * 0.16;
      vec2 v = texture2D( tVol, vUv ).rg;
      c += uRayCol * ( v.x * 1.25 + v.y * 0.42 ) * uRays;
      c = neutral( c * uExp * uGain );
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      c = max( mix( vec3( l ), c, uSat ), 0.0 );
      c = pow( c, vec3( 0.41666 ) ) * 1.055 - 0.055; c = clamp( c, 0.0, 1.0 );
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), ( uCon - 1.0 ) * 3.6 );
      c = c * ( 1.0 - uLift ) + uLift;
      vec2 q = vUv - 0.5; c *= 1.0 - uVig * smoothstep( 0.20, 0.95, dot( q, q ) * 2.2 );
      c += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) / 255.0;
      gl_FragColor = vec4( c, 1.0 );
    }`);

  let spot = null;
  let R = null, pmrem = null, envRT = null, envScene = null, envMesh = null, HQ = true;
  let rtScene = null, rtBloom = [], rtVol = [], rtW = 0, rtH = 0;
  const _white = new THREE.Color(1, 1, 1);
  const _v2 = new THREE.Vector2(), _v3 = new THREE.Vector3(), _m4 = new THREE.Matrix4();
  const half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };

  function allocate(w, h){
    if (rtScene) rtScene.dispose();
    rtBloom.forEach(r => r.dispose()); rtVol.forEach(r => r.dispose()); rtBloom = []; rtVol = [];
    const o = Object.assign({}, half, { depthBuffer: true });
    rtScene = HQ && R.capabilities.isWebGL2 ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o);
    if (rtScene.isWebGLMultisampleRenderTarget) rtScene.samples = 4;
    rtScene.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    let bw = w, bh = h;
    for (let i = 0; i < 6; i++){ bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); rtBloom.push([new THREE.WebGLRenderTarget(bw, bh, half), new THREE.WebGLRenderTarget(bw, bh, half)]); }
    rtBloom.forEach(p => { p.dispose = () => { p[0].dispose(); p[1].dispose(); }; });
    const s = HQ ? 2 : 4;
    rtVol = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, Math.floor(w / s)), Math.max(2, Math.floor(h / s)), half));
    rtW = w; rtH = h;
  }
  function blit(mat, target){ quad.material = mat; R.setRenderTarget(target); R.render(quadScene, quadCam); }

  function bakeEnvironment(scene){
    if (!pmrem){
      pmrem = new THREE.PMREMGenerator(R);
      envScene = new THREE.Scene();
      envMesh = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), makeSkyMaterial());
      envScene.add(envMesh);
    }
    skyU.uEnv.value = 1;
    const prev = envRT;
    envRT = pmrem.fromScene(envScene, 0.025, 0.1, 100);
    skyU.uEnv.value = 0;
    scene.environment = envRT.texture;
    if (prev) prev.dispose();
    envDirty = false;
  }

  /* ---------------------------------------------------------------------
     8. Frame
     --------------------------------------------------------------------- */
  const pre = [];          // hooks run before the main view (water reflection, particles…)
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
    const { sunLight: sun, hemiLight: hemi, rimLight: rim } = ctx;
    // Remember the game's values; the film rig only scales them for this frame.
    const keep = [sun.intensity, hemi.intensity, rim ? rim.intensity : 0, scene.fog.density, hemi.color.clone(), hemi.groundColor.clone()];
    hemi.color.lerp(_white, 0.55); hemi.groundColor.lerp(_white, 0.25);
    const dirL = cur.dir;
    U.uSunDir.value.copy(dirL);
    sun.position.copy(sun.target.position).addScaledVector(dirL, 95);
    sun.intensity *= cur.key; hemi.intensity *= cur.hemi; if (rim) rim.intensity = 0;
    scene.fog.density *= cur.fog;
    U.uSunCol.value.copy(sun.color);
    U.uFogSun.value.copy(sun.color).multiplyScalar(cur.sunGlow * 0.55);
    U.uRimCol.value.copy(skyU.uMid.value).lerp(sun.color, 0.45).multiplyScalar(1.25);
    U.uUnlit.value = 1.06 / cur.exp;
    scene.fog.color.multiplyScalar(U.uUnlit.value * 0.94);
    skyU.uSunAmt.value = ctx.phase === 'night' && ctx.env !== 'undersea' ? 0.35 : 1;
    if (envDirty) bakeEnvironment(scene);
    if (envInt !== cur.amb){ envInt = cur.amb; ENV_INT.value = envInt; }

    // Painted horizon follows the time of day
    if (ctx.horizonRing){ const own = ['space_station', 'night_highway', 'undersea', 'giant_room', 'hanriver'].includes(ctx.env), c = ctx.horizonRing.material.color; if (own || ctx.phase === 'day') c.setRGB(1, 1, 1); else if (ctx.phase === 'sunset') c.setRGB(1.0, 0.66, 0.55); else c.setRGB(0.15, 0.22, 0.42); }
    // Player headlight: a real spot light on the road at night
    if (!spot){ spot = new THREE.SpotLight('#e6f2ff', 0, 46, 0.42, 0.75, 1.4); scene.add(spot, spot.target); }
    const me0 = ctx.riders && ctx.riders[0], lit = me0 && me0.root && ctx.phase === 'night' && ctx.env !== 'undersea' && ctx.env !== 'ocean_swim';
    spot.intensity = lit ? 5.2 : 0;
    if (lit){ const o = me0.root.position; spot.position.set(o.x, o.y + 1.15, o.z - 0.7); spot.target.position.set(o.x, o.y - 0.9, o.z - 13); }

    scene.updateMatrixWorld(); if (camera.parent === null) camera.updateMatrixWorld();
    const autoU = scene.autoUpdate; scene.autoUpdate = false;
    for (const f of pre) f(renderer, scene, camera, ctx, rawDt, setCam);
    setCam(camera);
    renderer.setRenderTarget(rtScene);
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = true;
    scene.autoUpdate = autoU;

    // Bloom pyramid
    mBright.uniforms.t.value = rtScene.texture; mBright.uniforms.uK.value = 1.02 / cur.exp;
    blit(mBright, rtBloom[0][0]);
    const levels = HQ ? 6 : 4;
    for (let i = 1; i < levels; i++){
      mDown.uniforms.t.value = rtBloom[i - 1][0].texture; mDown.uniforms.px.value.set(1 / rtBloom[i - 1][0].width, 1 / rtBloom[i - 1][0].height);
      blit(mDown, rtBloom[i][0]);
    }
    let src = rtBloom[levels - 1][0];
    for (let i = levels - 2; i >= 0; i--){
      mUp.uniforms.t.value = src.texture; mUp.uniforms.tB.value = rtBloom[i][0].texture; mUp.uniforms.px.value.set(0.5 / src.width, 0.5 / src.height); mUp.uniforms.uMix.value = 0.92;
      blit(mUp, rtBloom[i][1]); src = rtBloom[i][1];
    }
    // Volumetric light
    if (cur.rays > 0.01){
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
    finU.t.value = rtScene.texture; finU.tBloom.value = src.texture; finU.tVol.value = rtVol[0].texture;
    finU.uBloom.value = cur.bloom; finU.uRays.value = cur.rays; finU.uExp.value = cur.exp; finU.uSat.value = cur.sat; finU.uCon.value = cur.con; finU.uVig.value = cur.vig;
    finU.uLift.value.fromArray(cur.lift); finU.uGain.value.fromArray(cur.gain);
    finU.uRayCol.value.copy(sun.color).multiplyScalar(1.15);
    blit(mFinal, null);

    sun.intensity = keep[0]; hemi.intensity = keep[1]; if (rim) rim.intensity = keep[2]; scene.fog.density = keep[3]; hemi.color.copy(keep[4]); hemi.groundColor.copy(keep[5]);
    frameNo++;
  }
  function setCam(c){ U.uSunDirV.value.copy(U.uSunDir.value).transformDirection(c.matrixWorldInverse); }

  // The world mood scales every material's environment light through one knob.
  const ENV_INT = { value: 1 };
  U.uEnvAmt = ENV_INT;
  SC.envmap_common_pars_fragment = SC.envmap_common_pars_fragment.replace('uniform float envMapIntensity;', 'uniform float envMapIntensity; uniform float uEnvAmt;');
  SC.envmap_physical_pars_fragment = SC.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* mix( envMapIntensity, 1.0, 0.72 ) * uEnvAmt');

  // Keeps the ride smooth: drops render resolution when frames get slow, restores it when there is headroom.
  function autoResolution(dt, ctx){
    if (document.hidden || dt > 0.09 || window.FUNRIDE_NO_AUTORES) return;
    msAvg += (dt * 1000 - msAvg) * 0.04;
    slowT = msAvg > 24 ? slowT + dt : 0; fastT = msAvg < 17.5 ? fastT + dt : 0;
    let s = resScale;
    if (slowT > 2.5 && s > 0.6){ s = Math.max(0.6, s - 0.12); slowT = 0; }
    else if (fastT > 14 && s < 1){ s = Math.min(1, s + 0.08); fastT = 0; }
    if (s !== resScale){ resScale = s; ctx.setResolution && ctx.setResolution(s); }
  }

  function init(renderer){
    R = renderer;
    R.toneMapping = THREE.NoToneMapping; R.outputEncoding = THREE.LinearEncoding;
    R.info.autoReset = false;
    allocate(2, 2);
  }

  window.FUNRIDE_GFX = {
    U, PATTERNS, noiseTex, waterNormalTex, grainNormalTex, bumpToNormal, hash, fbm, skyU, cur, pre,
    makeSkyMaterial, setSky, render, get resScale(){ return resScale; },
    stats: () => R ? R.info.render.calls : 0,
    get reflectionScale(){ return HQ ? 0.5 : 0.25; }
  };
})();
