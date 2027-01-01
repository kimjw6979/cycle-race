/* =========================================================================
   FUN-RIDE 3D (펀라) — Draw-call Batcher (batch.js v21)
   Bakes a prop built from dozens of small meshes into 1–4 merged meshes.
   Colour, roughness, metalness and glow move into vertex attributes, so parts
   with different materials can share a single draw call.
   Anything referenced from userData (wheels, rotors, wings…) keeps its own node.
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX;
  if (!GFX) return;

  /* ---- shared "paint" material: every property comes from vertex attributes ---- */
  const paintCache = {};
  function paintMaterial(side){
    if (!paintCache[side]){
      const m = new THREE.MeshStandardMaterial({ color:'#ffffff', roughness:0.7, metalness:0, side });
      m.vertexColors = true;
      m.defines = { STANDARD:'', GFX_PBR:'', GFX_SSS:'' };
      paintCache[side] = m;
    }
    return paintCache[side];
  }

  function gatherDynamic(root){
    const dyn = new Set();
    const scan = (v, depth) => {
      if (!v || depth > 3) return;
      if (v.isObject3D){ dyn.add(v); return; }
      if (Array.isArray(v)) v.forEach(x => scan(x, depth + 1));
      else if (typeof v === 'object' && v.constructor === Object) for (const k in v) scan(v[k], depth + 1);
    };
    root.traverse(o => { for (const k in o.userData) scan(o.userData[k], 0); });
    dyn.delete(root);
    return dyn;
  }

  const lum = c => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
  function paintOf(mat){
    const c = mat.color ? mat.color.clone() : new THREE.Color(1, 1, 1);
    let rough = 0.7, metal = 0.0, sss = 0, glow = 0;
    if (mat.isMeshBasicMaterial){ glow = 1; rough = 0.8; }
    else if (mat.isMeshStandardMaterial){ rough = mat.roughness; metal = mat.metalness; }
    else if (mat.shininess !== undefined) rough = Math.max(0.15, 1 - Math.sqrt(mat.shininess / 160));
    if (mat.emissive && !mat.isMeshBasicMaterial){
      const e = mat.emissive, k = mat.emissiveIntensity === undefined ? 1 : mat.emissiveIntensity;
      const el = lum(e) * k;
      if (el > 0.004){
        glow = Math.min(1.5, el / Math.max(0.02, lum(c)));
        c.setRGB(Math.max(c.r, e.r * k), Math.max(c.g, e.g * k), Math.max(c.b, e.b * k));
      }
    }
    if (mat.userData && mat.userData.sss) sss = mat.userData.sss;
    return { c, v: [rough, metal, sss, glow] };
  }

  const ids = new WeakMap(); let nid = 1;
  const idOf = o => { if (!o) return 0; if (!ids.has(o)) ids.set(o, nid++); return ids.get(o); };
  const matCache = {};
  function classify(mat){
    const t = mat.transparent, tex = mat.map || mat.emissiveMap || mat.alphaMap;
    if (!t && !tex && !(mat.defines && mat.defines.GFX_LEAF)) return { key: 'P' + mat.side, paint: true, make: () => paintMaterial(mat.side) };
    const key = ['T', mat.type, mat.side, mat.transparent, mat.opacity, mat.blending, mat.depthWrite, mat.alphaTest, mat.fog, idOf(mat.map), idOf(mat.emissiveMap), idOf(mat.alphaMap), idOf(mat.normalMap),
      mat.emissive ? mat.emissive.getHex() : '', mat.emissiveIntensity, (mat.roughness || 0).toFixed(1), (mat.metalness || 0).toFixed(1), mat.vertexColors, mat.defines ? Object.keys(mat.defines).join() : ''].join('|');
    return { key, paint: false, make: () => {
      if (!matCache[key]){
        { const m = mat.clone(); m.defines = mat.defines ? Object.assign({}, mat.defines) : m.defines; if (m.color) m.color.setRGB(1, 1, 1); m.vertexColors = true; m.userData = Object.assign({}, mat.userData); matCache[key] = m; }
      }
      return matCache[key];
    } };
  }

  function mergeGroup(items, paint){
    let nv = 0, ni = 0;
    const src = items.map(it => {
      let g = it.mesh.geometry;
      if (it.mat.flatShading && g.index){ g = g.toNonIndexed(); g.computeVertexNormals(); }
      const n = g.attributes.position.count, idx = g.index;
      nv += n; ni += idx ? idx.count : n;
      return { g, n, idx };
    });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
    const uv = paint ? null : new Float32Array(nv * 2), pbr = paint ? new Float32Array(nv * 4) : null;
    const sway = items.some(it => it.mesh.geometry.attributes.aSway) ? new Float32Array(nv) : null;
    const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    items.forEach((it, k) => {
      const { g, n, idx } = src[k], P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color, S = g.attributes.aSway;
      const m = it.matrix; nm.getNormalMatrix(m);
      const flip = m.determinant() < 0;
      const p = paintOf(it.mat), c = p.c;
      for (let i = 0; i < n; i++){
        v.fromBufferAttribute(P, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
        if (N){ v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z; }
        let r = c.r, gg = c.g, b = c.b;
        if (C && it.mat.vertexColors){ r *= C.getX(i); gg *= C.getY(i); b *= C.getZ(i); }
        col[(vo + i) * 3] = r; col[(vo + i) * 3 + 1] = gg; col[(vo + i) * 3 + 2] = b;
        if (uv && T){ uv[(vo + i) * 2] = T.getX(i); uv[(vo + i) * 2 + 1] = T.getY(i); }
        if (pbr) pbr.set(p.v, (vo + i) * 4);
        if (sway && S) sway[vo + i] = S.getX(i);
      }
      const cnt = idx ? idx.count : n;
      for (let i = 0; i < cnt; i += 3){
        const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, d = idx ? idx.getX(i + 2) : i + 2;
        index[io++] = vo + a; index[io++] = vo + (flip ? d : b); index[io++] = vo + (flip ? b : d);
      }
      vo += n;
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (pbr) out.setAttribute('aPBR', new THREE.BufferAttribute(pbr, 4));
    if (sway) out.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    out.setIndex(new THREE.BufferAttribute(index, 1));
    out.computeBoundingSphere();
    return out;
  }

  function compact(root){
    const p0 = root.position.clone(), r0 = root.rotation.clone(), s0 = root.scale.clone();
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
    root.updateMatrixWorld(true);
    const dyn = gatherDynamic(root), groups = new Map(), drop = [];
    root.traverse(o => {
      if (!o.isMesh || o.isInk || o.isSkinnedMesh || o.isInstancedMesh || o === root || dyn.has(o) || !o.visible || !o.material || Array.isArray(o.material)) return;
      if (!o.geometry || !o.geometry.attributes.position) return;
      let anchor = o.parent, hidden = false;
      for (let q = o.parent; q && q !== root; q = q.parent) if (!q.visible) hidden = true;
      if (hidden) return;
      while (anchor !== root && !dyn.has(anchor)) anchor = anchor.parent;
      const cl = classify(o.material);
      const key = idOf(anchor) + '#' + cl.key + '#' + (o.renderOrder || 0) + (o.userData.noShadow ? 'n' : '');
      if (!groups.has(key)) groups.set(key, { anchor, cl, items: [], noShadow: !!o.userData.noShadow, order: o.renderOrder || 0 });
      groups.get(key).items.push({ mesh: o, mat: o.material, matrix: new THREE.Matrix4().copy(anchor.matrixWorld).invert().multiply(o.matrixWorld) });
      drop.push(o);
    });
    // Reparent dynamic nodes that lived under a mesh we are about to remove.
    dyn.forEach(d => {
      let q = d.parent;
      while (q && q !== root && !dyn.has(q)) q = q.parent;
      if (!q || q === d.parent) return;
      const m = new THREE.Matrix4().copy(q.matrixWorld).invert().multiply(d.matrixWorld);
      m.decompose(d.position, d.quaternion, d.scale); q.add(d);
    });
    drop.forEach(o => { while (o.children.length && dyn.has(o.children[0])) o.parent.add(o.children[0]); o.parent.remove(o); });
    groups.forEach(g => {
      const mesh = new THREE.Mesh(mergeGroup(g.items, g.cl.paint), g.cl.make());
      const solid = !mesh.material.transparent && !g.noShadow;
      mesh.castShadow = solid; mesh.receiveShadow = solid; mesh.renderOrder = g.order;
      if (!solid) mesh.userData.noShadow = true;
      if (mesh.material.userData.leafKind) mesh.customDepthMaterial = window.FUNRIDE_TREES.depthMaterial(mesh.material.userData.leafKind);
      g.anchor.add(mesh);
      if (solid && g.cl.paint && mesh.material.side === THREE.FrontSide) GFX.addInk(mesh, 'prop');
      else if (solid && mesh.material.userData.leafKind === 'blob') GFX.addInk(mesh, 'leaf');
    });
    const empties = [];
    root.traverse(o => { if (o !== root && !dyn.has(o) && !o.isMesh && !o.isLine && !o.isLight && !o.isSprite && !o.isBone && !o.children.length) empties.push(o); });
    empties.forEach(o => o.parent && o.parent.remove(o));
    root.position.copy(p0); root.rotation.copy(r0); root.scale.copy(s0);
    return root;
  }

  /* ---- cheap instances: shared geometry/material, own transforms and userData ---- */
  function cloneProp(proto){
    const map = new Map();
    const dup = o => {
      const keep = o.userData; o.userData = {};
      const c = o.clone(false); o.userData = keep;
      if (o.isSkinnedMesh){ c.skeleton = o.skeleton; c.bindMatrix.copy(o.bindMatrix); c.bindMatrixInverse.copy(o.bindMatrixInverse); }
      map.set(o, c);
      if (o.customDepthMaterial) c.customDepthMaterial = o.customDepthMaterial;
      o.children.forEach(ch => c.add(dup(ch)));
      return c;
    };
    const root = dup(proto);
    const remap = (v, d) => {
      if (!v || typeof v !== 'object' || d > 3) return v;
      if (v.isObject3D) return map.get(v) || v;
      if (Array.isArray(v)) return v.map(x => remap(x, d + 1));
      if (v.constructor === Object){ const o = {}; for (const k in v) o[k] = remap(v[k], d + 1); return o; }
      return v;
    };
    map.forEach((c, o) => {
      c.userData = remap(o.userData, 0);
      if (o.isInk){ c.inkOf = map.get(o.inkOf); GFX.regInk(c); }
      else if (o.isSkinnedMesh) c.skeleton = new THREE.Skeleton(o.skeleton.bones.map(b => map.get(b)), o.skeleton.boneInverses);
    });
    map.forEach((c, o) => { if (o.isInk && o.isSkinnedMesh) c.skeleton = map.get(o.inkOf).skeleton; });
    for (const k of ['phase', 'bobPhase']) if (typeof root.userData[k] === 'number') root.userData[k] = Math.random() * 6.28;
    return root;
  }

  window.FUNRIDE_BATCH = { compact, cloneProp, paintMaterial, mergeGroup, paintOf, gatherDynamic };
})();
