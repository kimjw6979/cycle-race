/* =========================================================================
   FUN-RIDE 3D (펀라) — L-System Botany (trees.js v21)
   Every tree is grown from a stochastic, bracketed L-system:
     F  grow a branch segment      [ ]  start / end a side branch
     + - & ^ / \  turn the turtle   !   thinner       L  leaf cluster
   Leaves are soft clusters with crown-shaped normals, baked depth shading,
   sun-through-leaf translucency and wind sway (see GFX_LEAF in gfx.js).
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
    // Round broadleaf crown  (spread = crown radius as a share of height)
    broad:  { axiom:'FF!A', rules:{ A:['[&&!FA]////[&&!FA]////[&!FA]!FA', '[&&!FA]///[&!FA]////[&&!FA]!FA', '[&&!FA]////[&!FA]///[&&!FAL]!FA'] }, n:3, ang:25, len:0.95, lenK:0.80, rad:0.20, radK:0.74, wob:11, up:0.10, leaf:'round', leafR:0.92, leafN:3, tipOnly:1, spread:0.40 },
    // Blossoming cherry: wide and slightly weeping
    cherry: { axiom:'FF!A', rules:{ A:['[&&!FFA]/////[&&!FFA]/////[&&!FA]!FA', '[&&!FFA]////[&&!FA]/////[&&!FFA]!FA'] }, n:3, ang:24, len:0.86, lenK:0.80, rad:0.22, radK:0.72, wob:15, up:0.04, leaf:'blossom', leafR:0.92, leafN:3, tipOnly:1, spread:0.56, bright:0.22 },
    // Tall birch / poplar
    birch:  { axiom:'FF!A', rules:{ A:['[&!FA]///[&!FAL]F!A', '[&!FAL]////[&!FA]F!A'] }, n:4, ang:28, len:0.80, lenK:0.88, rad:0.13, radK:0.82, wob:7, up:0.14, leaf:'round', leafR:0.74, leafN:3, tipOnly:1, spread:0.29 },
    // Flat-topped acacia
    acacia: { axiom:'FFF!A', rules:{ A:['[&&!FFA]////[&&!FFA]////[&&!FFA]', '[&&!FFA]///[&&!FFA]////[&&!FFA]//[&!FA]'] }, n:3, ang:25, len:0.95, lenK:0.74, rad:0.20, radK:0.70, wob:10, up:0.02, leaf:'round', leafR:1.20, leafN:3, flat:0.30, tipOnly:1, spread:0.66 },
    baobab: { axiom:'A', rules:{ A:['[&&!FFA]////[&&!FFA]////[&&!FFA]///[&!FA]', '[&&!FFA]///[&&!FFA]////[&!FFA]////[&&!FA]'] }, n:3, ang:27, len:0.95, lenK:0.72, rad:0.55, radK:0.60, wob:12, up:0.05, leaf:'round', leafR:1.25, leafN:3, flat:0.42, tipOnly:1, base:6.1, spread:0.56 },
    // Conifer: whorled branches along a straight leader
    pine:   { axiom:'FF!W', rules:{ W:'[B][B][B][B]F!W' }, n:27, ang:36, len:0.30, lenK:0.988, rad:0.17, radK:0.935, wob:1.2, up:0, conifer:1, leaf:'needle', spread:0.30 }
  };

  /* ---- leaf cluster textures (white, tinted by vertex/material colour) ---- */
  const texCache = {};
  function leafTexture(kind){
    if (texCache[kind]) return texCache[kind];
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), rand = rng(kind.length * 31 + kind.charCodeAt(0));
    g.fillStyle = kind === 'needle' ? 'rgba(120,120,120,0)' : 'rgba(170,170,170,0)'; g.fillRect(0, 0, S, S);
    const shade = v => `rgb(${v},${v},${v})`;
    if (kind === 'needle'){
      // drooping spray: twig with needles both sides, tip towards +v
      g.lineCap = 'round';
      const spray = (x, y, a, L, w) => {
        for (let i = 0; i < L; i += 2.6){
          const px = x + Math.cos(a) * i, py = y + Math.sin(a) * i, k = 1 - i / L * 0.75, v = Math.floor(120 + 95 * (i / L) + rand() * 40);
          g.strokeStyle = shade(Math.min(255, v)); g.lineWidth = w;
          for (const s of [-1, 1]){ const b = a + s * (0.75 + rand() * 0.3); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * 26 * k, py + Math.sin(b) * 26 * k); g.stroke(); }
        }
      };
      spray(S / 2, S - 4, -Math.PI / 2, S * 0.93, 3.6);
      for (let i = 0; i < 7; i++){ const y = S - 24 - i * 29, L = (S * 0.44) * (1 - i / 9.5); spray(S / 2, y, -Math.PI / 2 - 0.92, L, 3.2); spray(S / 2, y - 10, -Math.PI / 2 + 0.92, L, 3.2); }
    } else {
      const N = kind === 'blossom' ? 270 : 92;
      for (let i = 0; i < N; i++){
        const a = rand() * 6.283, r = Math.pow(rand(), 0.62) * S * 0.41, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, d = i / N;
        const v = Math.floor(128 + d * 112 + rand() * 22 - 10);
        g.save(); g.translate(x, y); g.rotate(rand() * 6.283);
        if (kind === 'blossom'){
          const R = 6.0 + rand() * 3; g.fillStyle = shade(Math.min(255, v + 20));
          for (let p = 0; p < 5; p++){ g.rotate(1.2566); g.beginPath(); g.ellipse(0, -R * 0.66, R * 0.44, R * 0.62, 0, 0, 6.283); g.fill(); }
          g.fillStyle = shade(Math.max(90, v - 70)); g.beginPath(); g.arc(0, 0, R * 0.20, 0, 6.283); g.fill();
        } else {
          const R = 15 + rand() * 9, gr = g.createLinearGradient(-R * 0.5, 0, R * 0.5, 0);
          gr.addColorStop(0, shade(Math.max(60, v - 26))); gr.addColorStop(0.5, shade(v)); gr.addColorStop(0.52, shade(Math.min(255, v + 18))); gr.addColorStop(1, shade(Math.min(255, v + 30)));
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, -R); g.bezierCurveTo(R * 0.72, -R * 0.45, R * 0.58, R * 0.55, 0, R); g.bezierCurveTo(-R * 0.58, R * 0.55, -R * 0.72, -R * 0.45, 0, -R); g.fill();
        }
        g.restore();
      }
    }
    // bleed colour outwards so mip-maps do not darken the edges
    const im = g.getImageData(0, 0, S, S), d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8){ d[i] = d[i + 1] = d[i + 2] = kind === 'needle' ? 150 : 190; d[i + 3] = 1; }
    const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S, THREE.RGBAFormat);
    t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    texCache[kind] = t;
    return t;
  }
  const depthMats = {};
  function depthMaterial(kind){ return depthMats[kind] || (depthMats[kind] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTexture(kind), alphaTest: 0.42, side: THREE.DoubleSide })); }
  const leafMats = {};
  function leafMaterial(kind, tint){
    const key = kind + tint;
    if (!leafMats[key]){
      const m = new THREE.MeshStandardMaterial({ color: tint, map: leafTexture(kind), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.72, metalness: 0 });
      m.vertexColors = true; m.alphaToCoverage = true; m.defines = { STANDARD: '', GFX_LEAF: '', GFX_RIM: '0.30' };
      m.userData.leafKind = kind; leafMats[key] = m;
    }
    return leafMats[key];
  }

  /* ---- turtle: string → branch tubes + leaf anchor points ---- */
  function grow(sp, seed, S = 7){
    const rand = rng(seed), str = expand(sp.axiom, sp.rules, sp.n, rand);
    const P = [], N = [], C = [], I = [], leaves = [], branches = [];
    const q = new THREE.Quaternion(), pos = new V3(0, sp.base || 0, 0), st = [];
    let rad = sp.rad, len = sp.len, depth = 0;
    const turn = (x, y, z, a) => q.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(x, y, z), a));
    const ang = sp.ang * Math.PI / 180, jit = () => 0.78 + rand() * 0.44, up = new V3(0, 1, 0);
    turn(0, 1, 0, rand() * 6.28);
    const ring = (c, qq, r, sh) => { const b = P.length / 3; for (let i = 0; i < S; i++){ const a = i / S * 6.283, n = new V3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(qq); P.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); N.push(n.x, n.y, n.z); C.push(sh, sh, sh); } return b; };
    const link = (a, b) => { for (let i = 0; i < S; i++){ const j = (i + 1) % S; I.push(a + i, b + i, a + j, a + j, b + i, b + j); } };
    let prev = -1, whorl = 0;
    if (!sp.base) prev = -1;
    for (const c of str){
      if (c === 'F'){
        const r0 = prev < 0 && depth === 0 && !sp.base ? rad * 1.55 : rad, a0 = prev < 0 ? ring(pos, q, r0, 0.62) : prev;
        const steps = S > 4 ? 2 : 1, L = len * jit();
        let a = a0;
        for (let k = 1; k <= steps; k++){
          turn(1, 0, 0, (rand() - 0.5) * sp.wob * 0.0349); turn(0, 0, 1, (rand() - 0.5) * sp.wob * 0.0349);
          const d = up.clone().applyQuaternion(q);
          if (sp.up){ const t = d.clone().lerp(new V3(0, 1, 0), sp.up * (depth ? 1 : 0)).normalize(); q.premultiply(new THREE.Quaternion().setFromUnitVectors(d, t)); d.copy(t); }
          pos.addScaledVector(d, L / steps);
          const rr = r0 + (rad * sp.radK * 1.08 - r0) * (k / steps);
          const b = ring(pos, q, Math.max(0.012, rr), 0.72 + 0.28 * Math.min(1, pos.y / 5)); link(a, b); a = b;
        }
        prev = a; branches.push(pos.clone());
      } else if (c === '!'){ rad *= sp.radK; len *= sp.lenK; }
      else if (c === '['){ st.push([pos.clone(), q.clone(), rad, len, prev, depth]); depth++; prev = -1; }
      else if (c === ']'){ [pos, q].forEach((o, i) => o.copy(st[st.length - 1][i])); [, , rad, len, prev, depth] = st.pop(); }
      else if (c === '&') turn(1, 0, 0, ang * jit()); else if (c === '^') turn(1, 0, 0, -ang * jit());
      else if (c === '+') turn(0, 0, 1, ang * jit()); else if (c === '-') turn(0, 0, 1, -ang * jit());
      else if (c === '/') turn(0, 1, 0, 0.62 * jit() * (sp.conifer ? 0.2 : 1)); else if (c === '\\') turn(0, 1, 0, -0.62 * jit());
      else if (c === 'L' || (c === 'A' && sp.tipOnly)) leaves.push({ p: pos.clone(), d: up.clone().applyQuaternion(q), depth });
      else if (c === 'B' && sp.conifer) leaves.push({ p: pos.clone(), q: q.clone(), y: pos.y, i: whorl++ });
    }
    return { P, N, C, I, leaves, top: branches.reduce((m, b) => Math.max(m, b.y), 0) };
  }
  function geo(P, N, C, I, UV, SW){
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
    f('position', P, 3); f('normal', N, 3); f('color', C, 3); if (UV) f('uv', UV, 2); if (SW) f('aSway', SW, 1); g.setIndex(I); return g;
  }

  const plants = {};
  /* Build (and cache) trunk + crown geometry for a species/seed, normalised to height 1:1 metres */
  // far = lighter version for hillsides
  function plant(name, seed, far){
    const key = name + seed + (far ? 'f' : ''); if (plants[key]) return plants[key];
    const base = SPECIES[name], sp = far ? Object.assign({}, base, { leafN: 1, leafR: (base.leafR || 1) * 1.45 }) : base, T = grow(sp, seed, far ? 4 : 7), rand = rng(seed + 99);
    const P = [], N = [], C = [], I = [], UV = [], SW = [];
    const card = (c, ax, ay, w, h, nrm, col, sway, y0) => {   // y0: 0 centred, 1 anchored at the bottom edge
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
        const t = (L.y - y0) / Math.max(0.1, H - y0), R = 2.05 * Math.pow(1 - t, 0.82) + 0.28, a = i * 2.399 + rand() * 0.5;
        const dir = new V3(Math.cos(a), -0.40 + t * 0.55, Math.sin(a)).normalize(), side = new V3(-Math.sin(a), 0, Math.cos(a));
        for (const roll of [0.42, -0.42]){
          const s2 = side.clone().applyAxisAngle(dir, roll);
          card(L.p.clone().addScaledVector(dir, 0.03), s2, dir, R * 0.92, R * 1.12, p => new V3(p.x, 0.55 + (p.y - L.p.y) * 0.2, p.z).normalize(), (p, v) => { const k = 0.34 + 0.72 * v * v + 0.10 * t; return [k * (0.92 + v * 0.12), k, k * 0.92]; }, 0.35 * R * (0.4 + t), 1);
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
          card(c, ax, ay, s * 1.5, s * 1.5 * (sp.flat ? 0.75 : 1), p => p.clone().sub(low).normalize(), p => {
            const e = Math.min(1, p.distanceTo(ce) / (R + sp.leafR * 0.8)), hgt = Math.max(0, Math.min(1, (p.y - ce.y) / R * 0.5 + 0.5));
            const k = Math.min(1.12, (0.36 + (sp.bright || 0) + 0.42 * e * e + 0.34 * hgt) * (0.90 + hue * 0.2));
            return [k * (0.96 + hue * 0.14), k, k * (0.96 - hue * 0.10)];
          }, 0.5 + c.y * 0.10);
        }
      });
    }
    const trunk = geo(T.P, T.N, T.C, T.I), crown = geo(P, N, C, I, UV, SW);
    crown.computeBoundingBox(); const b = crown.boundingBox, r = (b.max.x - b.min.x + b.max.z - b.min.z) / 4;
    return plants[key] = { trunk, crown, leaf: sp.leaf, top: b.max.y, r };
  }

  /* ---- palms / giant ferns: arching fronds with split leaflets ---- */
  const palms = {};
  function frondGeo(n, L, w, droop, seed, coco){
    const key = [n, L, w, droop, seed].join(); if (palms[key]) return palms[key];
    const rand = rng(seed), P = [], N = [], C = [], I = [], SW = [];
    for (let f = 0; f < n; f++){
      const a = f / n * 6.283 + rand() * 0.35, tier = f % 3, el = 0.95 - tier * 0.42 + rand() * 0.15, dir = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-Math.sin(a), 0, Math.cos(a)), len = L * (0.88 + rand() * 0.24);
      const spine = t => { const h = Math.sin(el) * t * len * 0.75 - droop * t * t * len; return dir.clone().multiplyScalar(t * len * (0.92 - 0.12 * t)).setY(h); };
      const M = 17;
      for (let i = 1; i < M; i++) for (const s of [-1, 1]){
        const t = i / M, p = spine(t), tan = spine(t + 0.02).sub(p).normalize(), wl = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) * (0.9 + rand() * 0.2), out = side.clone().multiplyScalar(s).addScaledVector(tan, 0.75).normalize();
        const tip = p.clone().addScaledVector(out, wl).add(new V3(0, -wl * 0.42, 0)), hw = L * 0.021, b = P.length / 3, nn = new V3().crossVectors(tan, out).multiplyScalar(s < 0 ? 1 : -1); if (nn.y < 0) nn.negate(); nn.addScaledVector(dir, 0.25).normalize();
        const k = 0.55 + 0.45 * t + (2 - tier) * 0.08;
        for (const [q, c] of [[p.clone().addScaledVector(tan, -hw), k * 0.72], [p.clone().addScaledVector(tan, hw), k * 0.72], [p.clone().lerp(tip, 0.55).addScaledVector(tan, hw * 0.8), k], [tip, k * 1.18]]){ P.push(q.x, q.y, q.z); N.push(nn.x, nn.y, nn.z); C.push(c * 1.02, c, c * 0.9); SW.push(t * 1.6); }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    const g = geo(P, N, C, I, null, SW); return palms[key] = g;
  }
  const bareLeaf = {};
  function frondMaterial(tint){
    if (!bareLeaf[tint]){ const m = new THREE.MeshStandardMaterial({ color: tint, side: THREE.DoubleSide, roughness: 0.55, metalness: 0 }); m.vertexColors = true; m.defines = { STANDARD: '', GFX_LEAF: '', GFX_RIM: '0.30' }; bareLeaf[tint] = m; }
    return bareLeaf[tint];
  }

  const barks = {};
  function barkMaterial(c){ if (!barks[c]){ barks[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0 }); barks[c].vertexColors = true; } return barks[c]; }

  /* make(species, {height, tint, bark, seed, width}) → Group */
  function make(name, o){
    const g = new THREE.Group(), pl = plant(name, o.seed || 1), k = o.height / pl.top, w = o.height * SPECIES[name].spread / pl.r * (o.width || 1);
    const t = new THREE.Mesh(pl.trunk, barkMaterial(o.bark || '#6b4a32')), c = new THREE.Mesh(pl.crown, leafMaterial(pl.leaf, o.tint));
    t.scale.set(w, k, w); c.scale.set(w, k, w); g.add(t, c);
    return g;
  }
  function palm(o){
    const g = new THREE.Group(), H = o.height, lean = o.lean === undefined ? 0.8 : o.lean, pts = [];
    for (let i = 0; i <= 6; i++){ const t = i / 6; pts.push(new V3(lean * t * t, H * t, 0)); }
    const n = 34, tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 1, 9, false), p = tube.attributes.position, nn = tube.attributes.normal, col = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= 9; j++){ const q = i * 10 + j, t = i / n, r = o.radius * (1.25 - 0.55 * t + (t < 0.06 ? 0.35 * (1 - t / 0.06) : 0)) * (1 + 0.07 * (i % 2)); const f = r - 1; p.setXYZ(q, p.getX(q) + nn.getX(q) * f, p.getY(q) + nn.getY(q) * f, p.getZ(q) + nn.getZ(q) * f); const c = (i % 2 ? 0.95 : 0.66); col.push(c, c, c); }
    tube.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); tube.deleteAttribute('uv');
    g.add(new THREE.Mesh(tube, barkMaterial(o.bark || '#8a6a48')));
    const cr = new THREE.Mesh(frondGeo(o.fronds || 15, o.frond || 3.1, o.leaflet || 0.85, o.droop || 0.62, o.seed || 3), frondMaterial(o.tint || '#4f9a34')); cr.position.set(lean, H, 0); g.add(cr);
    if (o.coco){ const m = new THREE.MeshStandardMaterial({ color:'#6a4322', roughness: 0.8 }); for (let i = 0; i < 4; i++){ const s = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), m); s.position.set(lean + Math.cos(i * 1.6) * 0.2, H - 0.18, Math.sin(i * 1.6) * 0.2); g.add(s); } }
    return g;
  }

  /* =====================================================================
     Hillside forest (L-system trees, instanced) + swaying roadside meadow
     ===================================================================== */
  const FOREST = {
    mountain:['broad', 'pine'], hanriver:['broad', 'birch'], coast:['broad', 'pine'], japan_autumn:['broad', 'birch'], swiss_alps:['pine', 'pine'], snow:['pine', 'pine'], taebaek:['broad', 'pine'],
    countryside:['broad', 'birch'], savanna:['acacia', 'acacia'], desert_oasis:['acacia', 'acacia'], secret_garden:['broad', 'birch'], dessert_bakery:['broad', 'broad'], f1_circuit:['pine', 'broad'], calm_trail:['broad', 'birch'], dino_flume:['broad', 'acacia'], horse_derby:['broad', 'birch']
  };
  const EXTRA_PAL = { calm_trail:{ cols:['#7ea067', '#94b377', '#6b8f5c', '#a9c088'], trunk:'#7a6a5a', sy:1.0, sx:1.0 }, dino_flume:{ cols:['#2f7a34', '#4c9a3a', '#256b3a', '#6aaa3c'], trunk:'#5e442c', sy:1.5, sx:1.3 } };
  const MEADOW = {   // [base colour, tip colour, blade height, flower colours]
    mountain:['#3f7d2c', '#a4cf4e', 0.34, ['#ffffff', '#ffd84a']], coast:['#3f8a32', '#b4d95a', 0.36, ['#ffe14a', '#ffffff']], countryside:['#4b9a3c', '#bfe26c', 0.36, ['#ff9ec0', '#ffffff', '#ffe066']],
    taebaek:['#4b8a34', '#b9cf5a', 0.32, ['#ffd84a']], swiss_alps:['#3c8a36', '#a8d85a', 0.32, ['#ffffff', '#ffd23c', '#c58cff', '#ff7fa8']], calm_trail:['#5e8453', '#a9bf7e', 0.40, ['#e8e4f0']],
    secret_garden:['#3d8a38', '#a6d45c', 0.62, ['#ffd1e6', '#ffffff', '#ffe27a']], savanna:['#a8842e', '#e8cf7a', 0.58, null], hanriver:['#4a8f3a', '#aed65c', 0.30, ['#ffe14a', '#ffffff']],
    japan_autumn:['#7d8a34', '#d9b84e', 0.34, ['#ff7a3c']], dino_flume:['#2c7030', '#86c248', 0.70, null], horse_derby:['#2e6e28', '#8cc244', 0.38, ['#ffffff', '#fde047', '#f9a8d4']], f1_circuit:null
  };
  const hash1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  let grp = null, forest = [], grass = null, flowers = null, curKey = '';
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _c = new THREE.Color(), _y = new V3(0, 1, 0), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function grassGeo(){
    const P = [], N = [], C = [], I = [], SW = [], rand = rng(5);
    for (let b = 0; b < 9; b++){
      const a = rand() * 6.28, r = Math.sqrt(rand()) * 0.20, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.62 + rand() * 0.5, w = 0.030 + rand() * 0.016, dir = rand() * 6.28, cx = Math.cos(dir), cz = Math.sin(dir), bend = 0.12 + rand() * 0.24, k = P.length / 3;
      const pts = [[-w, 0, 0], [w, 0, 0], [-w * 0.75, h * 0.55, bend * 0.32], [w * 0.75, h * 0.55, bend * 0.32], [0, h, bend]];
      pts.forEach(([u, y, f]) => { P.push(x + cx * u - cz * f, y, z + cz * u + cx * f); N.push(cx * u * 6 , 1, cz * u * 6); C.push(y, y, y); SW.push(y * 1.3); });
      I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
    }
    return { P, N, C, I, SW };
  }
  function tintGrass(g, lo, hi){ const a = new THREE.Color(lo), b = new THREE.Color(hi), c = new Float32Array(g.C.length); for (let i = 0; i < c.length; i += 3){ const t = Math.min(1, g.C[i]); _c.copy(a).lerp(b, t * t); const k = 0.45 + 0.55 * t; c[i] = _c.r * k; c[i + 1] = _c.g * k; c[i + 2] = _c.b * k; } return c; }

  function updateGroundcover(ctx, palettes, heightAt){
    const { scene, highQuality: hq, env, meD, course, waterLeft, waterRight, flatSide, gLInY, gLOutY, gRInY, gROutY, ROAD_HALF_W, CURB_W, TERRAIN_W, sampleSpinePosition } = ctx;
    if (!grp){ grp = new THREE.Group(); scene.add(grp); }
    grp.visible = true;
    const pal = palettes[env] || EXTRA_PAL[env], sp = FOREST[env], md = MEADOW[env];
    const key = env + hq;
    if (key !== curKey){
      curKey = key;
      forest.forEach(f => { grp.remove(f.crown, f.trunk); f.crown.dispose(); f.trunk.dispose(); }); forest = [];
      if (grass){ grp.remove(grass); grass.geometry.dispose(); grass.dispose(); grass = null; } if (flowers){ grp.remove(flowers); flowers.dispose(); flowers = null; }
      if (sp && pal) sp.forEach((name, k) => {
        const pl = plant(name, 5 + k * 4, true), n = hq ? 110 : 45;
        const crown = new THREE.InstancedMesh(pl.crown, leafMaterial(pl.leaf, '#ffffff'), n), trunk = new THREE.InstancedMesh(pl.trunk, barkMaterial(pal.trunk), n);
        for (let i = 0; i < n; i++) crown.setColorAt(i, _c.set(pal.cols[(i * 7 + k) % pal.cols.length]));
        crown.frustumCulled = trunk.frustumCulled = false; crown.receiveShadow = false; if (env === 'dino_flume' || env === 'calm_trail'){ crown.layers.set(1); trunk.layers.set(1); } grp.add(crown, trunk);
        forest.push({ crown, trunk, n, k, top: pl.top, r: pl.r, H: (name === 'pine' ? 8.6 : (name === 'acacia' ? 6.4 : 7.4)) * (pal.sy > 1.3 ? 1.1 : pal.sy < 0.8 ? 0.95 : 1), S: SPECIES[name].spread * (pal.sx > 1.4 ? 1.1 : 1) });
      });
      if (md){
        const g = grassGeo(), bg = geo(g.P, g.N, g.C, g.I, null, g.SW); bg.setAttribute('color', new THREE.BufferAttribute(tintGrass(g, md[0], md[1]), 3));
        grass = new THREE.InstancedMesh(bg, frondMaterial('#ffffff'), hq ? 2600 : 700); grass.frustumCulled = false; grass.receiveShadow = true; grass.layers.set(1); grp.add(grass);
        if (md[3]){
          const fg = new THREE.SphereGeometry(0.055, 7, 5); fg.scale(1, 0.7, 1); fg.translate(0, 1, 0);
          flowers = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color:'#ffffff', roughness: 0.7 }), hq ? 420 : 120); flowers.frustumCulled = false; flowers.layers.set(1); grp.add(flowers);
          for (let i = 0; i < flowers.count; i++) flowers.setColorAt(i, _c.set(md[3][Math.floor(hash1(i * 3.1) * md[3].length)]));
        }
      }
    }
    // spine table every 4 m keeps thousands of plants cheap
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
          const lat = (left ? -1 : 1) * ((!left && farBank ? 42 : (env === 'horse_derby' ? 50 : (env === 'dino_flume' ? 24 : 20))) + h1 * (TERRAIN_W * 0.72));
          ok = ok && place(d + (h3 - 0.5) * step * 0.8, lat, _p);
          if (!ok){ f.crown.setMatrixAt(idx, ZERO); f.trunk.setMatrixAt(idx, ZERO); continue; }
          const H = f.H * (0.72 + h2 * 0.75), sy = H / f.top, sx = H * f.S / f.r; _p.y -= 0.25;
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
          const s = hgt * (0.65 + h3 * 0.75) * Math.min(1, Math.max(0.02, k)); _p.y -= 0.03;
          _m.compose(_p, _q.setFromAxisAngle(_y, h3 * 40), up ? _s.set(1, s, 1) : _s.set(s * 1.25, s, s * 1.25)); mesh.setMatrixAt(r, _m);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      scatter(grass, hq ? 92 : 55, 15, md[2] * 1.15, false);
      if (flowers) scatter(flowers, 80, 14, md[2] * 1.05, true);
    }
  }
  function hideGroundcover(){ if (grp) grp.visible = false; }

  window.FUNRIDE_TREES = { updateGroundcover, hideGroundcover, SPECIES, expand, plant, make, palm, leafMaterial, barkMaterial, depthMaterial, frondMaterial, frondGeo };
})();
