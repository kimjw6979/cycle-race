/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Botany (trees.js v25-NGR)
   - 512px Botanical Leaf & Conifer Spray Textures (veined leaves, twigs, pine)
   - Procedural Furrowed Tree Bark Texture + Normal Map (with clean trunk UVs)
   - Natural Chlorophyll & Woodland Meadow Palettes + Curved Grass Tufts
   - Wind Sway + Chlorophyll Backlit Subsurface Scattering (GFX_LEAF)
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;
  const V3 = THREE.Vector3;
  function rng(seed){ let s = seed * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0xfffffff; }; }

  /* ---- grammar ---- */
  function expand(axiom, rules, n, rand){
    let s = axiom;
    for (let i = 0; i < n; i++){
      let o = '';
      for (const c of s){ const r = rules[c]; o += r ? (Array.isArray(r) ? r[Math.floor(rand() * r.length)] : r) : c; }
      s = o;
    }
    return s;
  }
  const SPECIES = {
    broad:  { axiom:'FF!A', rules:{ A:['[&&!FA]////[&&!FA]////[&!FA]!FA', '[&&!FA]///[&!FA]////[&&!FA]!FA', '[&&!FA]////[&!FA]///[&&!FAL]!FA'] }, n:3, ang:25, len:0.95, lenK:0.80, rad:0.20, radK:0.74, wob:11, up:0.10, leaf:'round', leafR:1.14, leafN:3, tipOnly:1, spread:0.46 },
    cherry: { axiom:'FF!A', rules:{ A:['[&&!FFA]/////[&&!FFA]/////[&&!FA]!FA', '[&&!FFA]////[&&!FA]/////[&&!FFA]!FA'] }, n:3, ang:24, len:0.86, lenK:0.80, rad:0.22, radK:0.72, wob:15, up:0.04, leaf:'blossom', leafR:0.92, leafN:3, tipOnly:1, spread:0.56, bright:0.16 },
    birch:  { axiom:'FF!A', rules:{ A:['[&!FA]///[&!FAL]F!A', '[&!FAL]////[&!FA]F!A'] }, n:4, ang:28, len:0.80, lenK:0.88, rad:0.13, radK:0.82, wob:7, up:0.14, leaf:'round', leafR:0.74, leafN:3, tipOnly:1, spread:0.30 },
    acacia: { axiom:'FFF!A', rules:{ A:['[&&!FFA]////[&&!FFA]////[&&!FFA]', '[&&!FFA]///[&&!FFA]////[&&!FFA]//[&!FA]'] }, n:3, ang:25, len:0.95, lenK:0.74, rad:0.20, radK:0.70, wob:10, up:0.02, leaf:'round', leafR:1.20, leafN:3, flat:0.28, tipOnly:1, spread:0.68 },
    baobab: { axiom:'A', rules:{ A:['[&&!FFA]////[&&!FFA]////[&&!FFA]///[&!FA]', '[&&!FFA]///[&&!FFA]////[&!FFA]////[&&!FA]'] }, n:3, ang:27, len:0.95, lenK:0.72, rad:0.55, radK:0.60, wob:12, up:0.05, leaf:'round', leafR:1.25, leafN:3, flat:0.40, tipOnly:1, base:6.1, spread:0.56 },
    pine:   { axiom:'FF!W', rules:{ W:'[B][B][B][B]F!W' }, n:27, ang:36, len:0.30, lenK:0.988, rad:0.17, radK:0.935, wob:1.2, up:0, conifer:1, leaf:'needle', spread:0.31 }
  };

  /* ---- 512px high-detail botanical leaf cluster textures ---- */
  const texCache = {};
  function leafTexture(kind){
    if (texCache[kind]) return texCache[kind];
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), rand = rng(kind.length * 31 + kind.charCodeAt(0));
    g.clearRect(0, 0, S, S);
    const shade = (r, gr, b) => `rgb(${r},${gr === undefined ? r : gr},${b === undefined ? r : b})`;

    if (kind === 'needle'){
      g.lineCap = 'round';
      const drawTwig = (x, y, a, L, w) => {
        g.strokeStyle = 'rgb(88,76,62)'; g.lineWidth = w * 1.15;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
        for (let i = 4; i < L; i += 3.2){
          const px = x + Math.cos(a) * i, py = y + Math.sin(a) * i;
          const k = 1 - (i / L) * 0.72;
          const baseV = 105 + 108 * (i / L);
          for (const s of [-1, 1]){
            for (let sub = 0; sub < 2; sub++){
              const v = Math.min(255, Math.floor(baseV + (rand() - 0.35) * 48));
              const b = a + s * (0.64 + rand() * 0.44);
              const nl = (34 + rand() * 14) * k;
              g.strokeStyle = shade(Math.max(55, v - 10), v, Math.max(55, v - 14));
              g.lineWidth = Math.max(1.8, w * (0.52 + rand() * 0.25));
              g.beginPath();
              g.moveTo(px, py);
              g.quadraticCurveTo(
                px + Math.cos(b) * nl * 0.55, py + Math.sin(b) * nl * 0.55 - 2,
                px + Math.cos(b) * nl, py + Math.sin(b) * nl
              );
              g.stroke();
            }
          }
        }
      };
      drawTwig(S / 2, S - 8, -Math.PI / 2, S * 0.92, 5.2);
      for (let i = 0; i < 8; i++){
        const y = S - 42 - i * 52, L = (S * 0.45) * (1 - i / 10.2);
        drawTwig(S / 2, y, -Math.PI / 2 - 0.88 + (rand() - 0.5) * 0.12, L, 4.2);
        drawTwig(S / 2, y - 18, -Math.PI / 2 + 0.88 + (rand() - 0.5) * 0.12, L, 4.2);
      }
    } else {
      g.strokeStyle = 'rgba(78,66,54,0.85)'; g.lineWidth = 4; g.lineCap = 'round';
      for (let t = 0; t < 7; t++){
        const a = (t / 7) * 6.283 + rand() * 0.4, L = S * (0.24 + rand() * 0.14);
        g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + Math.cos(a) * L, S / 2 + Math.sin(a) * L); g.stroke();
      }
      const N = kind === 'blossom' ? 320 : 128;
      for (let i = 0; i < N; i++){
        const a = rand() * 6.283, r = Math.pow(rand(), 0.60) * S * 0.42;
        const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, d = i / N;
        const v = Math.floor(108 + d * 126 + (rand() - 0.5) * 28);
        g.save(); g.translate(x, y); g.rotate(rand() * 6.283);
        if (kind === 'blossom'){
          const R = 10.5 + rand() * 6.5;
          g.fillStyle = shade(Math.min(255, v + 22), Math.min(255, v + 14), Math.min(255, v + 18));
          for (let p = 0; p < 5; p++){
            g.rotate(1.2566);
            g.beginPath();
            g.moveTo(0, 0);
            g.bezierCurveTo(R * 0.52, -R * 0.30, R * 0.48, -R * 1.10, 0, -R * 1.18);
            g.bezierCurveTo(-R * 0.48, -R * 1.10, -R * 0.52, -R * 0.30, 0, 0);
            g.fill();
          }
          g.fillStyle = shade(Math.max(85, v - 65), Math.max(70, v - 80), Math.max(60, v - 85));
          g.beginPath(); g.arc(0, 0, R * 0.19, 0, 6.283); g.fill();
        } else {
          const R = 24 + rand() * 17;
          const gr = g.createLinearGradient(-R * 0.55, 0, R * 0.55, 0);
          gr.addColorStop(0.0, shade(Math.max(48, v - 38)));
          gr.addColorStop(0.48, shade(Math.max(58, v - 6)));
          gr.addColorStop(0.52, shade(Math.min(255, v + 18)));
          gr.addColorStop(1.0, shade(Math.min(255, v + 32)));
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(0, -R);
          g.bezierCurveTo(R * 0.72, -R * 0.50, R * 0.62, R * 0.48, 0, R);
          g.bezierCurveTo(-R * 0.62, R * 0.48, -R * 0.72, -R * 0.50, 0, -R);
          g.fill();
          g.strokeStyle = `rgba(${Math.min(255, v + 42)},${Math.min(255, v + 45)},${Math.min(255, v + 22)},0.42)`;
          g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(0, -R * 0.85); g.lineTo(0, R * 0.88); g.stroke();
          g.lineWidth = 0.9;
          for (let vn = -2; vn <= 2; vn++){
            const vy = vn * R * 0.28;
            g.beginPath();
            g.moveTo(0, vy); g.lineTo(R * 0.34, vy - R * 0.16);
            g.moveTo(0, vy); g.lineTo(-R * 0.34, vy - R * 0.16);
            g.stroke();
          }
        }
        g.restore();
      }
    }
    const im = g.getImageData(0, 0, S, S), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8){ d[i] = d[i + 1] = d[i + 2] = kind === 'needle' ? 142 : 178; d[i + 3] = 1; }
    const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S, THREE.RGBAFormat);
    t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    texCache[kind] = t;
    return t;
  }

  /* ---- Procedural furrowed bark diffuse + normal map ---- */
  let _barkMaps = null;
  function getBarkMaps(){
    if (_barkMaps) return _barkMaps;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
      const u = x / S, v = y / S;
      const ridge = GFX.fbm(u, v * 0.28, 12, 4, 37);
      const crack = Math.pow(1 - Math.abs(GFX.fbm(u, v * 0.18, 16, 3, 91) * 2 - 1), 2.2);
      const fine = GFX.fbm(u, v, 32, 2, 131);
      const h = Math.max(0, Math.min(1, ridge * 0.50 + crack * 0.36 + fine * 0.14));
      const lum = Math.round((0.52 + h * 0.62) * 255);
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, lum);
      d[i + 1] = Math.min(255, Math.round(lum * 0.96));
      d[i + 2] = Math.min(255, Math.round(lum * 0.90));
      d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    const norm = GFX.bumpToNormal(map);
    _barkMaps = { map, norm };
    return _barkMaps;
  }

  const depthMats = {};
  function depthMaterial(kind){ if (kind === 'blob') return undefined; return depthMats[kind] || (depthMats[kind] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTexture(kind), alphaTest: 0.42, side: THREE.DoubleSide })); }
  const leafMats = {};
  function leafMaterial(kind, tint){
    const key = kind + tint;
    if (kind === 'blob' && !leafMats[key]){
      const m = new THREE.MeshStandardMaterial({ color: tint, roughness: 1, metalness: 0 });
      m.vertexColors = true; m.defines = { STANDARD: '', GFX_LEAF: '', GFX_RIM: '0.0' }; m.userData.leafKind = 'blob'; leafMats[key] = m;
    }
    if (!leafMats[key]){
      const rough = kind === 'needle' ? 0.58 : (kind === 'blossom' ? 0.60 : 0.46);
      const m = new THREE.MeshStandardMaterial({ color: tint, map: leafTexture(kind), alphaTest: 0.38, side: THREE.DoubleSide, roughness: rough, metalness: 0 });
      m.vertexColors = true; m.alphaToCoverage = true; m.defines = { STANDARD: '', GFX_LEAF: '', GFX_RIM: '0.22' };
      m.userData.leafKind = kind; leafMats[key] = m;
    }
    return leafMats[key];
  }

  function grow(sp, seed, S = 7){
    const rand = rng(seed), str = expand(sp.axiom, sp.rules, sp.n, rand);
    const P = [], N = [], C = [], UV = [], I = [], leaves = [], branches = [];
    const q = new THREE.Quaternion(), pos = new V3(0, sp.base || 0, 0), st = [];
    let rad = sp.rad, len = sp.len, depth = 0, vCoord = 0;
    const turn = (x, y, z, a) => q.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(x, y, z), a));
    const ang = sp.ang * Math.PI / 180, jit = () => 0.78 + rand() * 0.44, up = new V3(0, 1, 0);
    turn(0, 1, 0, rand() * 6.28);
    const ring = (c, qq, r, sh, vc) => {
      const b = P.length / 3;
      for (let i = 0; i <= S; i++){
        const u = i / S, a = u * 6.283, n = new V3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(qq);
        P.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
        N.push(n.x, n.y, n.z);
        C.push(sh, sh, sh);
        UV.push(u * 2.0, vc);
      }
      return b;
    };
    const link = (a, b) => {
      for (let i = 0; i < S; i++){
        I.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1);
      }
    };
    let prev = -1, whorl = 0;
    for (const c of str){
      if (c === 'F'){
        const r0 = prev < 0 && depth === 0 && !sp.base ? rad * 1.55 : rad, a0 = prev < 0 ? ring(pos, q, r0, 0.58, vCoord) : prev;
        const steps = S > 4 ? 2 : 1, L = len * jit();
        let a = a0;
        for (let k = 1; k <= steps; k++){
          turn(1, 0, 0, (rand() - 0.5) * sp.wob * 0.0349); turn(0, 0, 1, (rand() - 0.5) * sp.wob * 0.0349);
          const d = up.clone().applyQuaternion(q);
          if (sp.up){ const t = d.clone().lerp(new V3(0, 1, 0), sp.up * (depth ? 1 : 0)).normalize(); q.premultiply(new THREE.Quaternion().setFromUnitVectors(d, t)); d.copy(t); }
          pos.addScaledVector(d, L / steps);
          vCoord += (L / steps) * 0.55;
          const rr = r0 + (rad * sp.radK * 1.08 - r0) * (k / steps);
          const b = ring(pos, q, Math.max(0.012, rr), 0.72 + 0.28 * Math.min(1, pos.y / 5), vCoord); link(a, b); a = b;
        }
        prev = a; branches.push(pos.clone());
      } else if (c === '!'){ rad *= sp.radK; len *= sp.lenK; }
      else if (c === '['){ st.push([pos.clone(), q.clone(), rad, len, prev, depth, vCoord]); depth++; prev = -1; }
      else if (c === ']'){ [pos, q].forEach((o, i) => o.copy(st[st.length - 1][i])); [, , rad, len, prev, depth, vCoord] = st.pop(); }
      else if (c === '&') turn(1, 0, 0, ang * jit()); else if (c === '^') turn(1, 0, 0, -ang * jit());
      else if (c === '+') turn(0, 0, 1, ang * jit()); else if (c === '-') turn(0, 0, 1, -ang * jit());
      else if (c === '/') turn(0, 1, 0, 0.62 * jit() * (sp.conifer ? 0.2 : 1)); else if (c === '\\') turn(0, 1, 0, -0.62 * jit());
      else if (c === 'L' || (c === 'A' && sp.tipOnly)) leaves.push({ p: pos.clone(), d: up.clone().applyQuaternion(q), depth });
      else if (c === 'B' && sp.conifer) leaves.push({ p: pos.clone(), q: q.clone(), y: pos.y, i: whorl++ });
    }
    return { P, N, C, UV, I, leaves, top: branches.reduce((m, b) => Math.max(m, b.y), 0) };
  }
  function geo(P, N, C, I, UV, SW){
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
    f('position', P, 3); f('normal', N, 3); f('color', C, 3); if (UV) f('uv', UV, 2); if (SW) f('aSway', SW, 1); g.setIndex(I); return g;
  }

  const plants = {};
  function plant(name, seed, far){
    const key = name + seed + (far ? 'f' : ''); if (plants[key]) return plants[key];
    const base = SPECIES[name], sp = far ? Object.assign({}, base, { leafN: 1, leafR: (base.leafR || 1) * 1.42 }) : base, T = grow(sp, seed, far ? 4 : 7), rand = rng(seed + 99);
    const P = [], N = [], C = [], I = [], UV = [], SW = [];
    const card = (c, ax, ay, w, h, nrm, col, sway, y0) => {
      const b = P.length / 3;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]){
        const x = (u - 0.5) * w, y = (v - (y0 ? 0 : 0.5)) * h;
        const p = new V3(c.x + ax.x * x + ay.x * y, c.y + ax.y * x + ay.y * y, c.z + ax.z * x + ay.z * y);
        const n = typeof nrm === 'function' ? nrm(p) : nrm;
        P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const k = typeof col === 'function' ? col(p, v) : col; C.push(k[0], k[1], k[2]); UV.push(u, y0 ? 1 - v : v); SW.push(sway * (y0 ? 0.35 + v * 0.65 : 1));
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    if (sp.conifer){
      const H = T.top, y0 = T.leaves.length ? T.leaves[0].y : 0.5;
      T.leaves.forEach((L, i) => {
        const t = (L.y - y0) / Math.max(0.1, H - y0), R = 2.08 * Math.pow(1 - t, 0.82) + 0.28, a = i * 2.399 + rand() * 0.5;
        const dir = new V3(Math.cos(a), -0.40 + t * 0.55, Math.sin(a)).normalize(), side = new V3(-Math.sin(a), 0, Math.cos(a));
        for (const roll of [0.42, -0.42]){
          const s2 = side.clone().applyAxisAngle(dir, roll);
          card(L.p.clone().addScaledVector(dir, 0.03), s2, dir, R * 0.94, R * 1.14, p => new V3(p.x, 0.55 + (p.y - L.p.y) * 0.2, p.z).normalize(), (p, v) => { const k = 0.32 + 0.72 * v * v + 0.12 * t; return [k * (0.93 + v * 0.11), k, k * 0.90]; }, 0.35 * R * (0.4 + t), 1);
        }
      });
      for (let i = 0; i < 3; i++){ const a = i * 1.047, s2 = new V3(Math.cos(a), 0, Math.sin(a)); card(new V3(0, H - 0.25, 0).setX(T.leaves.length ? T.leaves[T.leaves.length - 1].p.x : 0), s2, new V3(0, 1, 0), 0.55, 0.95, new V3(s2.z, 0.5, -s2.x).normalize(), [0.95, 1, 0.9], 0.5, 1); }
    } else {
      const ce = new V3(); T.leaves.forEach(L => ce.add(L.p)); ce.multiplyScalar(1 / Math.max(1, T.leaves.length));
      let R = 0.1; T.leaves.forEach(L => R = Math.max(R, L.p.distanceTo(ce)));
      const low = ce.clone(); low.y -= R * 0.35;
      T.leaves.forEach(L => {
        for (let k = 0; k < sp.leafN; k++){
          const c = L.p.clone().add(new V3(rand() - 0.5, (rand() - 0.5) * (sp.flat || 0.9), rand() - 0.5).multiplyScalar(sp.leafR * 1.15));
          const out = c.clone().sub(low).normalize(), s = sp.leafR * (0.95 + rand() * 0.75);
          const ax = new V3(rand() - 0.5, (rand() - 0.5) * 0.5, rand() - 0.5).normalize(), ay = new V3().crossVectors(out, ax).normalize(); ax.crossVectors(ay, out).normalize();
          const tilt = (rand() - 0.5) * 1.5; ax.applyAxisAngle(ay, tilt);
          const hue = rand();
          card(c, ax, ay, s * 1.52, s * 1.52 * (sp.flat ? 0.75 : 1), p => p.clone().sub(low).normalize(), p => {
            const e = Math.min(1, p.distanceTo(ce) / (R + sp.leafR * 0.8)), hgt = Math.max(0, Math.min(1, (p.y - ce.y) / R * 0.5 + 0.5));
            const k = Math.min(1.10, (0.30 + (sp.bright || 0) + 0.44 * e * e + 0.36 * hgt) * (0.88 + hue * 0.22));
            return [k * (0.95 + hue * 0.14), k, k * (0.94 - hue * 0.10)];
          }, 0.5 + c.y * 0.10);
        }
      });
    }
    // Drawn crowns: a few clean round puffs (or stacked skirts for conifers) instead of leaf cards
    { P.length = N.length = C.length = I.length = UV.length = SW.length = 0;
      const put = (g, x, y, z, a, b, c, shade) => { const o = P.length / 3, p = g.attributes.position, n = g.attributes.normal, ix = g.index; for (let i = 0; i < p.count; i++){ const px = x + p.getX(i) * a, py = y + p.getY(i) * b, pz = z + p.getZ(i) * c, v = new V3(n.getX(i) / a, n.getY(i) / b, n.getZ(i) / c).normalize(), k = shade(py); P.push(px, py, pz); N.push(v.x, v.y, v.z); C.push(k, k, k * 0.96); UV.push(0, 0); SW.push(0.25 + py * 0.06); } for (let i = 0; i < ix.count; i++) I.push(o + ix.getX(i)); };
      if (sp.conifer){
        const H = T.top, y0 = H * 0.16, L = 4;
        for (let i = 0; i < L; i++){ const k = i / L, r = 2.0 * (1 - k * 0.72), hh = H * 0.40, g = new THREE.CylinderGeometry(0.02, 1, 1, far ? 9 : 14, 1, false); put(g, 0, y0 + H * 0.235 * i + hh / 2, 0, r, hh, r, y => 0.78 + 0.22 * Math.min(1, (y - y0 - H * 0.235 * i) / hh * 2)); }
      } else {
        const ce = new V3(); T.leaves.forEach(L => ce.add(L.p)); ce.multiplyScalar(1 / Math.max(1, T.leaves.length));
        let R = 0.1, top = -1e9, bot = 1e9; T.leaves.forEach(L => { R = Math.max(R, Math.hypot(L.p.x - ce.x, L.p.z - ce.z)); top = Math.max(top, L.p.y); bot = Math.min(bot, L.p.y); });
        R += sp.leafR * 0.45; const V = sp.flat ? Math.max(0.9, R * 0.34) : Math.max(R * 0.86, (top - bot) * 0.55 + sp.leafR * 0.5), cy = sp.flat ? top - V * 0.1 : (top + bot) / 2 + V * 0.08, ball = new THREE.SphereGeometry(1, far ? 10 : 18, far ? 7 : 12), lit = y => y < cy - V * 0.32 ? 0.66 : (y > cy + V * 0.45 ? 1.10 : 0.94), n = far ? 5 : 7;
        put(ball, ce.x, cy + V * 0.14, ce.z, R * 0.72, V * 0.92, R * 0.72, lit);
        for (let i = 0; i < n; i++){ const a = i / n * 6.283 + rand() * 0.5, q = 0.40 + rand() * 0.12; put(ball, ce.x + Math.cos(a) * R * 0.52, cy - V * (0.10 + 0.22 * rand()), ce.z + Math.sin(a) * R * 0.52, R * q, V * (q + 0.10), R * q, lit); }
      }
    }
    const trunk = geo(T.P, T.N, T.C, T.I, T.UV), crown = geo(P, N, C, I, UV, SW);
    crown.computeBoundingBox(); const b = crown.boundingBox, r = (b.max.x - b.min.x + b.max.z - b.min.z) / 4;
    return plants[key] = { trunk, crown, leaf: 'blob', top: b.max.y, r };
  }

  const palms = {};
  function frondGeo(n, L, w, droop, seed){
    const key = [n, L, w, droop, seed].join(); if (palms[key]) return palms[key];
    const rand = rng(seed), P = [], N = [], C = [], I = [], SW = [];
    for (let f = 0; f < n; f++){
      const a = f / n * 6.283 + rand() * 0.35, tier = f % 3, el = 0.95 - tier * 0.42 + rand() * 0.15, dir = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-Math.sin(a), 0, Math.cos(a)), len = L * (0.88 + rand() * 0.24);
      const spine = t => { const h = Math.sin(el) * t * len * 0.75 - droop * t * t * len; return dir.clone().multiplyScalar(t * len * (0.92 - 0.12 * t)).setY(h); };
      const M = 19;
      for (let i = 1; i < M; i++) for (const s of [-1, 1]){
        const t = i / M, p = spine(t), tan = spine(t + 0.02).sub(p).normalize(), wl = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) * (0.9 + rand() * 0.2), out = side.clone().multiplyScalar(s).addScaledVector(tan, 0.75).normalize();
        const tip = p.clone().addScaledVector(out, wl).add(new V3(0, -wl * 0.46, 0)), hw = L * 0.020, b = P.length / 3, nn = new V3().crossVectors(tan, out).multiplyScalar(s < 0 ? 1 : -1); if (nn.y < 0) nn.negate(); nn.addScaledVector(dir, 0.25).normalize();
        const k = 0.48 + 0.48 * t + (2 - tier) * 0.08;
        for (const [q, c] of [[p.clone().addScaledVector(tan, -hw), k * 0.68], [p.clone().addScaledVector(tan, hw), k * 0.68], [p.clone().lerp(tip, 0.55).addScaledVector(tan, hw * 0.8), k], [tip, k * 1.16]]){ P.push(q.x, q.y, q.z); N.push(nn.x, nn.y, nn.z); C.push(c * 1.00, c, c * 0.88); SW.push(t * 1.6); }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    const g = geo(P, N, C, I, null, SW); return palms[key] = g;
  }
  const bareLeaf = {};
  function frondMaterial(tint){
    if (!bareLeaf[tint]){
      const m = new THREE.MeshStandardMaterial({ color: tint, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.02 });
      m.vertexColors = true; m.defines = { STANDARD: '', GFX_LEAF: '', GFX_RIM: '0.22' };
      bareLeaf[tint] = m;
    }
    return bareLeaf[tint];
  }

  const barks = {};
  function barkMaterial(c){
    if (!barks[c]){
      const bm = getBarkMaps();
      barks[c] = new THREE.MeshStandardMaterial({
        color: c, 
        roughness: 0.88, metalness: 0
      });
      barks[c].vertexColors = true;
    }
    return barks[c];
  }

  function make(name, o){
    const g = new THREE.Group(), pl = plant(name, o.seed || 1), k = o.height / pl.top, w = o.height * SPECIES[name].spread / pl.r * (o.width || 1);
    const t = new THREE.Mesh(pl.trunk, barkMaterial(o.bark || '#5c422f')), c = new THREE.Mesh(pl.crown, leafMaterial(pl.leaf, o.tint));
    t.scale.set(w, k, w); c.scale.set(w, k, w); g.add(t, c);
    return g;
  }
  function palm(o){
    const g = new THREE.Group(), H = o.height, lean = o.lean === undefined ? 0.8 : o.lean, pts = [];
    for (let i = 0; i <= 6; i++){ const t = i / 6; pts.push(new V3(lean * t * t, H * t, 0)); }
    const n = 34, tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 1, 9, false), p = tube.attributes.position, nn = tube.attributes.normal, uv = tube.attributes.uv, col = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= 9; j++){
      const q = i * 10 + j, t = i / n;
      const r = (o.radius || 0.28) * (1.25 - 0.55 * t + (t < 0.06 ? 0.35 * (1 - t / 0.06) : 0)) * (1 + 0.075 * (i % 2));
      const f = r - 1;
      p.setXYZ(q, p.getX(q) + nn.getX(q) * f, p.getY(q) + nn.getY(q) * f, p.getZ(q) + nn.getZ(q) * f);
      if (uv) uv.setXY(q, (j / 9) * 2.0, t * H * 0.55);
      const c = (i % 2 ? 0.94 : 0.64); col.push(c, c, c);
    }
    tube.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.add(new THREE.Mesh(tube, barkMaterial(o.bark || '#6e563e')));
    const cr = new THREE.Mesh(frondGeo(o.fronds || 16, o.frond || 3.2, o.leaflet || 0.88, o.droop || 0.64, o.seed || 3), frondMaterial(o.tint || '#3b742c'));
    cr.position.set(lean, H, 0); g.add(cr);
    if (o.coco){
      const m = new THREE.MeshStandardMaterial({ color:'#5a3a1e', roughness: 0.78 });
      for (let i = 0; i < 4; i++){ const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), m); s.position.set(lean + Math.cos(i * 1.6) * 0.2, H - 0.18, Math.sin(i * 1.6) * 0.2); g.add(s); }
    }
    return g;
  }

  const FOREST = {
    mountain:['broad', 'pine'], hanriver:['broad', 'birch'], coast:['broad', 'pine'], japan_autumn:['broad', 'birch'], swiss_alps:['pine', 'pine'], snow:['pine', 'pine'], taebaek:['broad', 'pine'],
    countryside:['broad', 'birch'], savanna:['acacia', 'acacia'], desert_oasis:['acacia', 'acacia'], secret_garden:['broad', 'birch'], dessert_bakery:['broad', 'broad'], f1_circuit:['pine', 'broad'], calm_trail:['broad', 'birch'], dino_flume:['broad', 'acacia'], horse_derby:['broad', 'birch']
  };
  const EXTRA_PAL = {
    calm_trail:{ cols:['#5d784c', '#6e8758', '#4c6642', '#7d9164'], trunk:'#635446', sy:1.0, sx:1.0 },
    dino_flume:{ cols:['#235228', '#34662c', '#1a3f22', '#477832'], trunk:'#4d3926', sy:1.55, sx:1.32 }
  };
  const MEADOW = {
    mountain:['#2c5724', '#74943e', 0.36, ['#f5f2e8', '#e6c44a']],
    coast:['#2d5e28', '#7d9e48', 0.36, ['#e8cc50', '#f5f4ee']],
    countryside:['#4f9f2a', '#8fcc3c', 0.34, ['#ff7fb0', '#fffaf0', '#ffd23f', '#6f9cff', '#ff9a4a']],
    taebaek:['#366028', '#899848', 0.34, ['#e6c44a']],
    swiss_alps:['#2b5e2a', '#789e48', 0.34, ['#f6f6f2', '#e8c448', '#a87ed4', '#e07a9a']],
    calm_trail:['#44623d', '#829460', 0.42, ['#dedae6']],
    secret_garden:['#2c5e29', '#779e46', 0.64, ['#efc4d6', '#f6f5ef', '#ebd06c']],
    savanna:['#7d6428', '#bfa65c', 0.62, null],
    hanriver:['#34622b', '#7b9c48', 0.32, ['#e6cb52', '#f4f4ee']],
    japan_autumn:['#5f662a', '#ad9242', 0.36, ['#cc6232']],
    dino_flume:['#1e4c22', '#5b8a34', 0.78, null],
    horse_derby:['#265422', '#698e3a', 0.40, ['#f4f4ee', '#e6ca4e', '#dfa0ba']],
    f1_circuit:null
  };
  const hash1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  let grp = null, forest = [], grass = null, flowers = null, curKey = '';
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _c = new THREE.Color(), _y = new V3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function grassGeo(){
    const P = [], N = [], C = [], I = [], SW = [], rand = rng(5);
    for (let b = 0; b < 11; b++){
      const a = rand() * 6.28, r = Math.sqrt(rand()) * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.50 + rand() * 0.50, w = 0.034 + rand() * 0.018, dir = rand() * 6.28, cx = Math.cos(dir), cz = Math.sin(dir), bend = 0.14 + rand() * 0.28, k = P.length / 3;
      const pts = [[-w, 0, 0], [w, 0, 0], [-w * 0.72, h * 0.52, bend * 0.32], [w * 0.72, h * 0.52, bend * 0.32], [0, h, bend]];
      pts.forEach(([u, y, f]) => { P.push(x + cx * u - cz * f, y, z + cz * u + cx * f); N.push(cx * u * 6, 1, cz * u * 6); C.push(y, y, y); SW.push(y * 1.35); });
      I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
    }
    return { P, N, C, I, SW };
  }
  // Five cupped petals around a button centre: reads as a flower even at speed
  function flowerGeo(){
    const P = [], N = [], C = [], I = [], R = 0.125;
    for (let k = 0; k < 5; k++){
      const a = k * 1.2566, c = Math.cos(a), s = Math.sin(a), b = P.length / 3;
      for (const [r, w, y] of [[0.02, 0.020, 0.0], [R * 0.55, 0.050, 0.020], [R * 0.95, 0.038, 0.045], [R * 1.12, 0.0, 0.050]]) for (const q of w ? [-1, 1] : [0]){ P.push(c * r - s * w * q, 1 + y, s * r + c * w * q); N.push(c * 0.25, 1, s * 0.25); const v = 0.72 + 0.28 * r / R; C.push(v, v, v); }
      I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b + 3, b + 5, b + 4, b + 4, b + 5, b + 6);
    }
    const o = P.length / 3; P.push(0, 1.045, 0); N.push(0, 1, 0); C.push(1.0, 0.72, 0.16);
    for (let k = 0; k < 8; k++){ const a = k * 0.7854; P.push(Math.cos(a) * 0.034, 1.022, Math.sin(a) * 0.034); N.push(Math.cos(a), 0.8, Math.sin(a)); C.push(0.95, 0.62, 0.10); I.push(o, o + 1 + k, o + 1 + (k + 1) % 8); }
    return geo(P, N, C, I);
  }
  let _grassMat = null;
  function grassMaterial(){ if (!_grassMat){ _grassMat = new THREE.MeshStandardMaterial({ color:'#ffffff', side: THREE.DoubleSide, roughness: 1.0, metalness: 0, envMapIntensity: 0.25 }); _grassMat.vertexColors = true; _grassMat.defines = { STANDARD: '', GFX_LEAF: '', GFX_RIM: '0.0' }; } return _grassMat; }
  let _flowerMat = null;
  function flowerMaterial(){ if (!_flowerMat){ _flowerMat = new THREE.MeshStandardMaterial({ color:'#ffffff', roughness: 0.55, side: THREE.DoubleSide }); _flowerMat.vertexColors = true; } return _flowerMat; }
  function tintGrass(g, lo, hi){
    const a = new THREE.Color(lo), b = new THREE.Color(hi), c = new Float32Array(g.C.length);
    for (let i = 0; i < c.length; i += 3){
      const t = Math.min(1, g.C[i]);
      _c.copy(a).lerp(b, t * t);
      const k = 0.72 + 0.28 * t;
      c[i] = _c.r * k; c[i + 1] = _c.g * k; c[i + 2] = _c.b * k;
    }
    return c;
  }

  function updateGroundcover(ctx, palettes, heightAt){
    const { scene, highQuality: hq, env, meD, course, waterLeft, waterRight, flatSide, gLInY, gLOutY, gRInY, gROutY, ROAD_HALF_W, CURB_W, TERRAIN_W, sampleSpinePosition } = ctx;
    if (!grp){ grp = new THREE.Group(); scene.add(grp); }
    grp.visible = true;
    const pal = palettes[env] || EXTRA_PAL[env], sp = FOREST[env], md = MEADOW[env];
    const key = env + hq;
    if (key !== curKey){
      curKey = key;
      forest.forEach(f => { grp.remove(f.crown, f.trunk, f.ink); f.crown.dispose(); f.trunk.dispose(); }); forest = [];
      if (grass){ grp.remove(grass); grass.geometry.dispose(); grass.dispose(); grass = null; } if (flowers){ grp.remove(flowers); flowers.dispose(); flowers = null; }
      if (sp && pal) sp.forEach((name, k) => {
        const pl = plant(name, 5 + k * 4, true), n = hq ? 116 : 46;
        const crown = new THREE.InstancedMesh(pl.crown, leafMaterial(pl.leaf, '#ffffff'), n), trunk = new THREE.InstancedMesh(pl.trunk, barkMaterial(pal.trunk), n);
        for (let i = 0; i < n; i++){
          _c.set(pal.cols[(i * 7 + k) % pal.cols.length]);
          const v = 0.88 + hash1(i * 19.3 + k * 7.1) * 0.24;
          _c.multiplyScalar(v);
          crown.setColorAt(i, _c);
        }
        crown.frustumCulled = trunk.frustumCulled = false; crown.receiveShadow = false; if (env === 'dino_flume' || env === 'calm_trail'){ crown.layers.set(1); trunk.layers.set(1); } grp.add(crown, trunk);
        const ink = GFX.addInk(crown, 'leaf'); ink.visible = hq;
        forest.push({ crown, trunk, ink, n, k, top: pl.top, r: pl.r, H: (name === 'pine' ? 8.8 : (name === 'acacia' ? 6.6 : 7.6)) * (pal.sy > 1.3 ? 1.12 : pal.sy < 0.8 ? 0.95 : 1), S: SPECIES[name].spread * (pal.sx > 1.4 ? 1.1 : 1) });
      });
      if (md){
        const g = grassGeo(), bg = geo(g.P, g.N, g.C, g.I, null, g.SW); bg.setAttribute('color', new THREE.BufferAttribute(tintGrass(g, md[0], md[1]), 3));
        grass = new THREE.InstancedMesh(bg, grassMaterial(), hq ? 1300 : 450); grass.frustumCulled = false; grass.receiveShadow = true; grass.layers.set(1); grp.add(grass);
        if (md[3]){
          const fg = flowerGeo();
          flowers = new THREE.InstancedMesh(fg, flowerMaterial(), hq ? 1100 : 220); flowers.frustumCulled = false; flowers.layers.set(1); grp.add(flowers);
          for (let i = 0; i < flowers.count; i++) flowers.setColorAt(i, _c.set(md[3][Math.floor(hash1(i * 3.1) * md[3].length)]));
        }
      }
    }
    const T0 = meD - 22, NT = 118, tab = updateGroundcover.tab || (updateGroundcover.tab = new Float32Array(NT * 5));
    for (let i = 0; i < NT; i++){ const s = sampleSpinePosition(T0 + i * 4); tab[i * 5] = s.x; tab[i * 5 + 1] = s.y; tab[i * 5 + 2] = s.z; tab[i * 5 + 3] = Math.cos(s.yaw); tab[i * 5 + 4] = Math.sin(s.yaw); }
    const inner = ROAD_HALF_W + CURB_W, farBank = env === 'japan_autumn';
    const place = (d, lat, out) => {
      const f = Math.max(0, Math.min(NT - 1.001, (d - T0) / 4)), i = f | 0, t = f - i, a = i * 5, b = a + 5;
      const cs = tab[a + 3] + (tab[b + 3] - tab[a + 3]) * t, sn = tab[a + 4] + (tab[b + 4] - tab[a + 4]) * t, left = lat < 0, la = Math.abs(lat), fr = Math.max(0, Math.min(1, (la - inner) / TERRAIN_W));
      let y;
      if (!left && farBank){ if (fr < 0.36) return false; y = gRInY + 2.5 + (fr - 0.36) / 0.64 * (gROutY - gRInY - 2.5); }
      else y = left ? gLInY + (gLOutY - gLInY) * fr : gRInY + (gROutY - gRInY) * fr;
      const e = Math.pow(fr, 1 / 1.45);
      if (!flatSide && e > 0.02 && (!farBank || left || fr >= 0.38)) y += heightAt(env, d, la, e, left);
      out.set(tab[a] + (tab[b] - tab[a]) * t + cs * lat, tab[a + 1] + (tab[b + 1] - tab[a + 1]) * t + y, tab[a + 2] + (tab[b + 2] - tab[a + 2]) * t - sn * lat);
      return true;
    };
    for (const f of forest){
      const half = f.n >> 1, step = 430 / half, base = Math.floor((meD - 16) / step);
      for (let i = 0; i < half; i++){
        const slot = base + i, r = ((slot % half) + half) % half, d = slot * step + f.k * step * 0.5;
        for (let q = 0; q < 2; q++){
          const idx = r * 2 + q, left = q === 0, h1 = hash1(slot * 13.7 + q * 91.3 + f.k * 7.7), h2 = hash1(slot * 29.1 + q * 53.7 + f.k * 3.1), h3 = hash1(slot * 47.3 + q * 17.9);
          let ok = d >= 0 && d <= course.len + 20 && !(left && waterLeft) && !(!left && waterRight && !farBank);
          const lat = (left ? -1 : 1) * ((!left && farBank ? 42 : (env === 'horse_derby' ? 50 : (env === 'dino_flume' ? 23 : 20))) + h1 * (TERRAIN_W * 0.72));
          ok = ok && place(d + (h3 - 0.5) * step * 0.8, lat, _p);
          if (!ok){ f.crown.setMatrixAt(idx, ZERO); f.trunk.setMatrixAt(idx, ZERO); continue; }
          const H = f.H * (0.72 + h2 * 0.78), sy = H / f.top, sx = H * f.S / f.r; _p.y -= 0.25;
          _m.compose(_p, _q.setFromAxisAngle(_y, h3 * 6.283), _s.set(sx, sy, sx));
          f.crown.setMatrixAt(idx, _m); f.trunk.setMatrixAt(idx, _m);
        }
      }
      f.crown.instanceMatrix.needsUpdate = f.trunk.instanceMatrix.needsUpdate = true;
    }
    if (grass){
      const scatter = (mesh, range, spread, hgt, up) => {
        const n = mesh.count, step = range / n, base = Math.floor((meD - 7) / step);
        for (let i = 0; i < n; i++){
          const slot = base + i, r = ((slot % n) + n) % n, d = slot * step, h1 = hash1(slot * 1.37), h2 = hash1(slot * 2.91 + 5), h3 = hash1(slot * 4.13 + 9);
          let left = h2 < 0.5; if (waterLeft) left = false; if (waterRight && !left) left = true;
          const lat = (left ? -1 : 1) * (inner + 0.42 + spread * h1 * h1 * (0.35 + 0.65 * h3) + (d - meD) * 0.03 * h1), k = 1 - Math.max(0, (d - meD) / range - 0.55) / 0.45;
          if (d < 0 || d > course.len || !place(d, lat, _p)){ mesh.setMatrixAt(r, ZERO); continue; }
          const s = hgt * (0.65 + h3 * 0.78) * Math.min(1, Math.max(0.02, k)); _p.y -= 0.03;
          _m.compose(_p, _q.setFromAxisAngle(_y, h3 * 40), up ? _s.set(1, s, 1) : _s.set(s * 1.25, s, s * 1.25)); mesh.setMatrixAt(r, _m);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      scatter(grass, hq ? 94 : 55, 15, md[2] * 1.15, false);
      if (flowers) scatter(flowers, 80, 14, md[2] * 1.05, true);
    }
  }
  function hideGroundcover(){ if (grp) grp.visible = false; }

  window.FUNRIDE_TREES = { updateGroundcover, hideGroundcover, SPECIES, expand, plant, make, palm, leafMaterial, barkMaterial, depthMaterial, frondMaterial, frondGeo };
})();
