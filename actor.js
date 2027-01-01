/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Skinned Actors (actor.js v25-NGR)
   1. Shapes (spheres, cones, lathes, tubes) are read as signed distance fields
   2. Fields are blended smoothly and re-meshed (surface nets) into ONE body
   3. Every vertex gets bone weights from the joints that shaped it
   4. The game's own IK joints act as bones, so pedalling stays locked to real RPM
   Ambient occlusion and thickness (for subsurface light) are baked from the field.
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX, BATCH = window.FUNRIDE_BATCH;
  if (!GFX || !BATCH) return;
  const V3 = THREE.Vector3;

  /* ---------------------------------------------------------------------
     Primitives: each has d(x,y,z), a bounding sphere and a "paint" record
     --------------------------------------------------------------------- */
  function cone(a, b, ra, rb, flatDir, flat){
    const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, l2 = Math.max(1e-9, bx * bx + by * by + bz * bz);
    const p = { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, cz: (a.z + b.z) / 2, cr: Math.sqrt(l2) / 2 + Math.max(ra, rb) };
    if (flatDir){
      const f = 1 / flat - 1, nx = flatDir.x, ny = flatDir.y, nz = flatDir.z;
      p.d = (x, y, z) => {
        let px = x - a.x, py = y - a.y, pz = z - a.z;
        const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2));
        px -= bx * t; py -= by * t; pz -= bz * t;
        const s = (px * nx + py * ny + pz * nz) * f;
        px += nx * s; py += ny * s; pz += nz * s;
        return (Math.sqrt(px * px + py * py + pz * pz) - (ra + (rb - ra) * t)) * (flat + (1 - flat) * 0.35);
      };
    } else p.d = (x, y, z) => {
      let px = x - a.x, py = y - a.y, pz = z - a.z;
      const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2));
      px -= bx * t; py -= by * t; pz -= bz * t;
      return Math.sqrt(px * px + py * py + pz * pz) - (ra + (rb - ra) * t);
    };
    return p;
  }
  // matrix maps the unit sphere to the ellipsoid
  function ellipsoid(m){
    const e = m.elements, inv = new THREE.Matrix4().copy(m).invert().elements;
    const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
    const p = { cx: e[12], cy: e[13], cz: e[14], cr: Math.max(sx, sy, sz) };
    p.d = (x, y, z) => {
      const u = inv[0] * x + inv[4] * y + inv[8] * z + inv[12], v = inv[1] * x + inv[5] * y + inv[9] * z + inv[13], w = inv[2] * x + inv[6] * y + inv[10] * z + inv[14];
      const l = Math.sqrt(u * u + v * v + w * w);
      if (l < 1e-5) return -Math.min(sx, sy, sz);
      const gx = (inv[0] * u + inv[1] * v + inv[2] * w) / l, gy = (inv[4] * u + inv[5] * v + inv[6] * w) / l, gz = (inv[8] * u + inv[9] * v + inv[10] * w) / l;
      return (l - 1) / Math.sqrt(gx * gx + gy * gy + gz * gz);
    };
    return p;
  }
  // Surface of revolution around local Y with profile [[r,y]…], placed by matrix m
  function lathe(profile, m){
    const e = m.elements, inv = new THREE.Matrix4().copy(m).invert().elements;
    const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
    const s = (Math.min(sx, sz) * 0.6 + sy * 0.4);
    const pts = profile.map(q => new THREE.Vector2(q[0], q[1])).sort((a, b) => a.y - b.y);
    const cur = new THREE.SplineCurve(pts), N = 20, R = new Float32Array(N + 1), Y = new Float32Array(N + 1);
    let y0 = 1e9, y1 = -1e9, rm = 0;
    for (let i = 0; i <= N; i++){ const q = cur.getPoint(i / N); R[i] = Math.max(0.001, q.x); Y[i] = q.y; y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); rm = Math.max(rm, q.x); }
    const c = new V3(0, (y0 + y1) / 2, 0).applyMatrix4(m);
    const p = { cx: c.x, cy: c.y, cz: c.z, cr: Math.max(rm * Math.max(sx, sz), (y1 - y0) / 2 * sy) * 1.05 };
    p.d = (x, y, z) => {
      const u = inv[0] * x + inv[4] * y + inv[8] * z + inv[12], v = inv[1] * x + inv[5] * y + inv[9] * z + inv[13], w = inv[2] * x + inv[6] * y + inv[10] * z + inv[14];
      const r = Math.sqrt(u * u + w * w);
      let best = 1e9, rad = -1;
      for (let i = 0; i < N; i++){
        const ar = R[i], ay = Y[i], br = R[i + 1] - ar, by = Y[i + 1] - ay;
        const t = Math.max(0, Math.min(1, ((r - ar) * br + (v - ay) * by) / (br * br + by * by + 1e-9)));
        const dx = r - ar - br * t, dy = v - ay - by * t, q = dx * dx + dy * dy;
        if (q < best) best = q;
        if (v >= ay && v <= Y[i + 1]) rad = ar + br * ((v - ay) / (by || 1e-6));
      }
      const d = Math.sqrt(best) * s;
      return r < rad ? -d : d;
    };
    return p;
  }

  /* ---------------------------------------------------------------------
     Field → mesh (surface nets) with skin weights, colour, AO and thickness
     prims[i] = {d,cx..,cr, bone, grp, k, col:[r,g,b], pbr:[rough,metal,sss,glow], pat}
     adj(grpA, grpB): may these two flow into each other?
     --------------------------------------------------------------------- */
  function sculpt(prims, o){
    const h = o.h, n = prims.length, adj = o.adj, K = o.k || 0.05, sig = o.sigma || 0.03;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const p of prims){ x0 = Math.min(x0, p.cx - p.cr); y0 = Math.min(y0, p.cy - p.cr); z0 = Math.min(z0, p.cz - p.cr); x1 = Math.max(x1, p.cx + p.cr); y1 = Math.max(y1, p.cy + p.cr); z1 = Math.max(z1, p.cz + p.cr); }
    const pad = h * 3; x0 -= pad; y0 -= pad; z0 -= pad; x1 += pad; y1 += pad; z1 += pad;
    const B = 4, nx = Math.ceil((x1 - x0) / h / B) * B + 1, ny = Math.ceil((y1 - y0) / h / B) * B + 1, nz = Math.ceil((z1 - z0) / h / B) * B + 1;
    const ds = new Float32Array(n), ok = new Uint8Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ok[i * n + j] = adj(prims[i], prims[j]) ? 1 : 0;
    const chOf = new Int32Array(n), chIds = [0]; for (let i = 0; i < n; i++) if (prims[i].chain){ let q = chIds.indexOf(prims[i].chain); if (q < 0){ q = chIds.length; chIds.push(prims[i].chain); } chOf[i] = q; }
    const nCh = chIds.length, chMin = new Float32Array(nCh), chAt = new Int32Array(nCh);
    const cut = o.cut || null;
    // Only shapes that can matter inside a small ball are evaluated there (≈5× faster)
    const cand = new Int32Array(n); let nc = n;
    const allCand = () => { nc = n; for (let i = 0; i < n; i++) cand[i] = i; };
    const near = (x, y, z, r) => {
      allCand(); field(x, y, z);
      const lim = field.m + r * 2.6 + K * 1.1; let c = 0;
      for (let i = 0; i < n; i++) if (ds[i] <= lim) cand[c++] = i; else ds[i] = 1e3;
      nc = c;
    };
    allCand();
    function field(x, y, z){
      let m = 1e9, mi = 0;
      for (let q = 0; q < nc; q++){
        const i = cand[q], p = prims[i], a = x - p.cx, b = y - p.cy, c = z - p.cz, far = Math.sqrt(a * a + b * b + c * c) - p.cr;
        const v = far > m + K * 1.6 ? far + 0.02 : p.d(x, y, z);
        ds[i] = v; if (v < m){ m = v; mi = i; }
      }
      let r = m;
      // A tube is a chain of cones: only its closest link takes part in blending
      if (nCh > 1){ for (let c = 1; c < nCh; c++) chMin[c] = 1e9; for (let c = 0; c < nc; c++){ const j = cand[c], q = chOf[j]; if (q && ds[j] < chMin[q]){ chMin[q] = ds[j]; chAt[q] = j; } } }
      const cm = chOf[mi];
      for (let c = 0; c < nc; c++){
        const j = cand[c], cj = chOf[j];
        if (j === mi || !ok[mi * n + j] || (cj && (cj === cm || chAt[cj] !== j))) continue;
        const k = Math.min(prims[j].k || K, prims[mi].k || K), q = k - (ds[j] - m);
        if (q > 0) r -= q * q / k * 0.25;
      }
      if (cut) r = cut(x, y, z, r);
      field.mi = mi; field.m = m;
      return r;
    }
    const val = new Float32Array(nx * ny * nz), hd = h * B * 0.87;
    for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B){
      const X = x0 + (bx + B / 2) * h, Y = y0 + (by + B / 2) * h, Z = z0 + (bz + B / 2) * h;
      allCand(); const f = field(X, Y, Z);
      const active = Math.abs(f) < hd * 1.7 + K * 0.3;
      if (active) near(X, Y, Z, hd * 1.2);
      for (let k = bz; k < Math.min(nz, bz + B); k++) for (let j = by; j < Math.min(ny, by + B); j++) for (let i = bx; i < Math.min(nx, bx + B); i++)
        val[(k * ny + j) * nx + i] = active ? field(x0 + i * h, y0 + j * h, z0 + k * h) : f;
    }
    const cellV = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], sxy = nx * ny;
    const corner = [0, 1, nx, nx + 1, sxy, sxy + 1, sxy + nx, sxy + nx + 1];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++){
      const c = (k * ny + j) * nx + i; let mask = 0;
      for (let q = 0; q < 8; q++) if (val[c + corner[q]] < 0) mask |= 1 << q;
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      for (const [a, b] of E){
        const ia = (mask >> a) & 1, ib = (mask >> b) & 1; if (ia === ib) continue;
        const va = val[c + corner[a]], vb = val[c + corner[b]], t = va / (va - vb);
        sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cnt++;
      }
      cellV[c] = P.length / 3;
      P.push(x0 + (i + sx / cnt) * h, y0 + (j + sy / cnt) * h, z0 + (k + sz / cnt) * h);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++){
      const c = (k * ny + j) * nx + i, s = val[c] < 0;
      if (s !== val[c + 1] < 0) quad(cellV[c - nx - sxy], cellV[c - sxy], cellV[c], cellV[c - nx], !s);
      if (s !== val[c + nx] < 0) quad(cellV[c - 1 - sxy], cellV[c - 1], cellV[c], cellV[c - sxy], !s);
      if (s !== val[c + sxy] < 0) quad(cellV[c - 1 - nx], cellV[c - nx], cellV[c], cellV[c - 1], !s);
    }
    const nv = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), pbr = new Float32Array(nv * 4), pat = new Float32Array(nv * 4);
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), e = h * (o.soft || 0.5);
    const grad = (x, y, z, out) => {
      out[0] = field(x + e, y, z) - field(x - e, y, z); out[1] = field(x, y + e, z) - field(x, y - e, z); out[2] = field(x, y, z + e) - field(x, y, z - e);
      const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l;
    };
    const g = [0, 0, 0], acc = new Float32Array(96), best4 = [];
    for (let v = 0; v < nv; v++){
      let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      near(x, y, z, 0.10 * (o.aoScale || 1) + h);
      for (let it = 0; it < 2; it++){ grad(x, y, z, g); const f = Math.max(-h * 0.6, Math.min(h * 0.6, field(x, y, z))); x -= g[0] * f; y -= g[1] * f; z -= g[2] * f; }
      grad(x, y, z, g);
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 3] = g[0]; nor[v * 3 + 1] = g[1]; nor[v * 3 + 2] = g[2];
      // ambient occlusion + thickness straight from the field
      let occ = 0, wt = 0;
      for (const q of [0.035, 0.08, 0.15]){ const t = q * (o.aoScale || 1), f = field(x + g[0] * t, y + g[1] * t, z + g[2] * t); const w = 1 / (0.6 + q * 8); occ += Math.max(0, t - f) / t * w; wt += w; }
      const ao = 1 - 0.78 * Math.min(1, occ / wt * 1.25);
      const td = 0.055 * (o.aoScale || 1), thin = Math.max(0, Math.min(1, 1 + field(x - g[0] * td, y - g[1] * td, z - g[2] * td) / td));
      field(x, y, z);
      const m = field.m, mi = field.mi;
      let cw = 0, r = 0, gg = 0, b = 0, p0 = 0, p1 = 0, p2 = 0, p3 = 0, pm = 0;
      acc.fill(0);
      for (let q = 0; q < nc; q++){
        const i = cand[q], dd = ds[i] - m; if (dd > 0.25 + sig * 5 || !ok[mi * n + i]) continue;
        const p = prims[i], w = Math.exp(-dd / (o.colorSharp || 0.007));
        if (w > 0.002){ cw += w; r += p.col[0] * w; gg += p.col[1] * w; b += p.col[2] * w; p0 += p.pbr[0] * w; p1 += p.pbr[1] * w; p2 += p.pbr[2] * w; p3 += p.pbr[3] * w; pm += (p.pat || 0) * w; }
        const e2 = Math.exp(-dd / (p.sigma || sig)); if (e2 > acc[p.bone]) acc[p.bone] = e2;
      }
      col[v * 3] = r / cw; col[v * 3 + 1] = gg / cw; col[v * 3 + 2] = b / cw;
      pbr[v * 4] = p0 / cw; pbr[v * 4 + 1] = p1 / cw; pbr[v * 4 + 2] = p2 / cw * (0.55 + 0.75 * thin); pbr[v * 4 + 3] = p3 / cw;
      pat[v * 4] = pm / cw; pat[v * 4 + 1] = pm / cw < -5 ? -1 : 0; pat[v * 4 + 3] = ao;
      best4.length = 0;
      for (let i = 0; i < o.bones; i++) if (acc[i] > 0.02) best4.push(i);
      best4.sort((a, c) => acc[c] - acc[a]);
      let tw = 0; for (let i = 0; i < Math.min(4, best4.length); i++) tw += acc[best4[i]];
      for (let i = 0; i < 4; i++){ si[v * 4 + i] = best4[i] || 0; sw[v * 4 + i] = i < best4.length ? acc[best4[i]] / tw : 0; }
      if (o.extra) o.extra(x, y, z, pat, v * 4, prims[mi]);
    }
    return { pos, nor, col, pbr, pat, si, sw, idx: I, nv };
  }

  /* ---------------------------------------------------------------------
     Rigid parts (eyes, hooves, bikes, helmets): one bone, own colours
     pat.x = -10 marks "use vertex colour", pat.y >= 0 picks a team colour
     --------------------------------------------------------------------- */
  function rigidPart(mesh, bone, rootInv){
    let g = mesh.geometry;
    const m = new THREE.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(m), flip = m.determinant() < 0;
    const P = g.attributes.position, N = g.attributes.normal, nv = P.count, v = new V3();
    const out = { nv, pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), col: new Float32Array(nv * 3), pbr: new Float32Array(nv * 4), pat: new Float32Array(nv * 4), si: new Uint16Array(nv * 4), sw: new Float32Array(nv * 4), idx: [] };
    const p = BATCH.paintOf(mesh.material), kit = mesh.material.userData && mesh.material.userData.kit !== undefined ? mesh.material.userData.kit : -1;
    const C = g.attributes.color, KI = g.attributes.kitIdx;
    for (let i = 0; i < nv; i++){
      v.fromBufferAttribute(P, i).applyMatrix4(m); out.pos.set([v.x, v.y, v.z], i * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); out.nor.set([v.x, v.y, v.z], i * 3);
      out.col.set(C ? [p.c.r * C.getX(i), p.c.g * C.getY(i), p.c.b * C.getZ(i)] : [p.c.r, p.c.g, p.c.b], i * 3);
      out.pbr.set(p.v, i * 4); out.pat.set([-10, KI ? KI.getX(i) : kit, 0, 1], i * 4);
      out.si[i * 4] = bone; out.sw[i * 4] = 1;
    }
    const idx = g.index, cnt = idx ? idx.count : nv;
    for (let i = 0; i < cnt; i += 3){ const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2; out.idx.push(a, flip ? c : b, flip ? b : c); }
    return out;
  }

  function assemble(chunks){
    let nv = 0, ni = 0; for (const c of chunks){ nv += c.nv; ni += c.idx.length; }
    const A = { pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), col: new Float32Array(nv * 3), pbr: new Float32Array(nv * 4), pat: new Float32Array(nv * 4), si: new Uint16Array(nv * 4), sw: new Float32Array(nv * 4) };
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, q = 0;
    for (const c of chunks){
      A.pos.set(c.pos, v * 3); A.nor.set(c.nor, v * 3); A.col.set(c.col, v * 3); A.pbr.set(c.pbr, v * 4); A.pat.set(c.pat, v * 4); A.si.set(c.si, v * 4); A.sw.set(c.sw, v * 4);
      for (let i = 0; i < c.idx.length; i++) idx[q++] = c.idx[i] + v;
      v += c.nv;
    }
    const g = new THREE.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s));
    at('position', A.pos, 3); at('normal', A.nor, 3); at('color', A.col, 3); at('aPBR', A.pbr, 4); at('aPat', A.pat, 4); at('skinIndex', A.si, 4); at('skinWeight', A.sw, 4);
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.35;
    return g;
  }

  /* ---------------------------------------------------------------------
     Actor material (fur, scales, cloth, skin are painted per pixel in bind space)
     --------------------------------------------------------------------- */
  const GL_COMMON = `
    vec2 kseg( vec3 p, vec3 a, vec3 b ){ vec3 d = b - a; float r = dot( p - a, d ) / dot( d, d ); return vec2( length( p - a - d * clamp( r, 0.0, 1.0 ) ), r ); }
    vec3 h33( vec3 p ){ p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
    float n3( vec3 p ){ return gnoise( p.xy + p.z * 0.37 ) * 0.5 + gnoise( p.zy * 1.13 + p.x * 0.41 ) * 0.5; }
    vec2 cell3( vec3 x ){
      vec3 b = floor( x ), f = fract( x ); vec2 r = vec2( 8.0 );
      for ( int k = -1; k <= 1; k ++ ) for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ){
        vec3 g = vec3( float( i ), float( j ), float( k ) ); vec3 o = g + h33( b + g ) * 0.86 - f; float d = dot( o, o );
        if ( d < r.x ){ r.y = r.x; r.x = d; } else if ( d < r.y ) r.y = d;
      }
      return sqrt( r );
    }`;
  const P = GFX.PATTERNS;
  P.common = GL_COMMON;
  // Fur / hide markings. coat = where markings apply, belly = underside
  const furBase = (body, roughExpr, sssVal, bumpScale) => `
    if ( vPat.x > -5.0 ){
      float coat = saturate( vPat.x ), belly = smoothstep( -0.25, -0.85, vBindN.y ), ao = vPat.w;
      float fn = n3( vBind * vec3( 3.6, 3.6, 2.0 ) ), ff = n3( vBind * vec3( 9.5, 8.5, 4.0 ) );
      vec3 c = diffuseColor.rgb;
      ${body}
      c *= 0.80 + 0.20 * smoothstep( 0.30, 0.42, ao );
      diffuseColor.rgb = c;
      gPatH = ( ff * 0.0014 + fn * 0.0040 ) * ${bumpScale || '1.0'}; gToonK = 0.45;
      roughnessFactor = clamp( ${roughExpr || 'mix( 0.36, 0.54, fn )'}, 0.14, 0.90 );
      gSss = max( gSss, ${sssVal || '0.24'} );
    }`;
  // Sleek thoroughbred / mammal coat sheen (responds to muscle curves & sunlight!)
  P.fur = furBase(
    'c = mix( c, c * 1.28 + vec3( 0.08, 0.06, 0.04 ), belly * 0.48 * coat );',
    'mix( 0.34, 0.52, fn )', '0.26', '1.15'
  );
  P.cheetah = furBase(`c = mix( c, vec3( 0.86, 0.76, 0.56 ), belly * 0.78 );
      vec2 s = cell3( vBind * 12.5 ); float sp = smoothstep( 0.36, 0.28, s.x + ( fn - 0.5 ) * 0.10 ) * ( 1.0 - belly * 0.85 );
      c = mix( c, vec3( 0.025, 0.015, 0.009 ) * ( 0.5 + ao ), sp * smoothstep( 0.05, 0.4, coat ) );`,
    'mix( 0.40, 0.56, fn )', '0.24', '1.1'
  );
  P.tiger = furBase(`c = mix( c, vec3( 0.88, 0.82, 0.70 ), belly * 0.86 );
      float ss = vBind.z * 24.0 + n3( vBind * 2.2 ) * 9.0 + abs( vBind.x ) * 6.0 * sign( vBind.z ); float th = 0.35 + 0.55 * n3( vBind * 3.7 + 4.0 );
      float st = smoothstep( th, th + 0.16, sin( ss ) ) * ( 1.0 - belly * 0.75 );
      c = mix( c, vec3( 0.018, 0.012, 0.010 ), st * smoothstep( 0.05, 0.4, coat ) );`,
    'mix( 0.42, 0.58, fn )', '0.24', '1.15'
  );
  P.zebra = furBase(`float ss = vBind.z * 26.0 + n3( vBind * 1.7 ) * 7.0 + vBind.y * 8.0; float st = smoothstep( -0.10, 0.12, sin( ss ) );
      c = mix( c, mix( vec3( 0.84, 0.82, 0.76 ), vec3( 0.018, 0.016, 0.018 ), st * ( 1.0 - belly * 0.6 ) ), smoothstep( 0.05, 0.4, coat ) );`,
    'mix( 0.36, 0.50, fn )', '0.22', '1.05'
  );
  P.giraffe = furBase(`vec2 s = cell3( vBind * vec3( 3.6, 3.1, 3.6 ) ); float e = s.y - s.x + ( fn - 0.5 ) * 0.10; float pt = smoothstep( 0.10, 0.17, e );
      vec3 brown = mix( vec3( 0.28, 0.11, 0.030 ), vec3( 0.44, 0.19, 0.05 ), fn );
      c = mix( c, mix( vec3( 0.82, 0.66, 0.40 ), brown, pt * ( 1.0 - belly * 0.7 ) ), smoothstep( 0.05, 0.4, coat ) );`,
    'mix( 0.42, 0.58, fn )', '0.22', '1.05'
  );
  // Deeply wrinkled dry elephant / rhino hide
  P.hide = furBase(`c = mix( c, c * 1.18 + 0.015, belly * 0.35 ); float w = n3( vBind * vec3( 1.2, 2.4, 1.2 ) );
      float cr = smoothstep( 0.32, 0.62, w ); c *= 0.78 + 0.34 * cr; ff = cr * 4.2;`,
    'mix( 0.68, 0.86, 1.0 - cr )', '0.12', '2.1'
  );
  // Embossed reptile scales + glistening wet jungle skin on dinosaurs!
  P.scales = furBase(`vec2 s = cell3( vBind * 11.5 ); float scEdge = smoothstep( 0.02, 0.28, s.y - s.x );
      float back = smoothstep( 0.05, 0.85, vBindN.y ); float mot = smoothstep( 0.48, 0.64, n3( vBind * 1.6 + 2.0 ) );
      c = mix( c, c * vec3( 0.46, 0.52, 0.46 ), max( back * 0.72, mot * 0.58 ) * coat );
      c = mix( c, c * 1.25 + vec3( 0.10, 0.09, 0.05 ), belly * 0.68 * coat );
      c *= 0.78 + 0.30 * scEdge;
      ff = scEdge * 3.4; fn = 0.5 + ( scEdge - 0.5 ) * 0.4;`,
    'mix( 0.44, 0.24, scEdge * 0.6 + back * 0.4 )', '0.18', '2.2'
  );
  P.feather = furBase(`float bar = smoothstep( 0.1, 0.5, sin( vBind.z * 62.0 + n3( vBind * 6.0 ) * 5.0 ) ) * belly;
      c = mix( c, c * 0.42, bar * 0.62 * coat ); vec2 s = cell3( vBind * vec3( 15.0, 15.0, 8.0 ) ); ff = s.x * 1.2;`,
    'mix( 0.38, 0.54, fn )', '0.20', '1.2'
  );
  P.plain = `if ( vPat.x > -5.0 ){ gPatH = 0.0; }`;

  const matCache = {};
  function actorMaterial(pattern, kit){
    const key = pattern;
    let m = kit ? null : matCache[key];
    if (!m){
      m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0 });
      m.vertexColors = true; m.skinning = true;
      m.defines = { STANDARD: '', GFX_PBR: '', GFX_SSS: '', GFX_PAT: pattern, GFX_RIM: '0.24' };
      if (kit) m.userData.kit = { value: kit }; else matCache[key] = m;
    }
    return m;
  }

  /* ---------------------------------------------------------------------
     Read an existing THREE mesh as a primitive
     --------------------------------------------------------------------- */
  let chainN = 0;
  function primFromMesh(mesh, rootInv, thin=0){
    const g = mesh.geometry, q = g.parameters || {}, m = new THREE.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld);
    const scl = new V3().setFromMatrixScale(m), avg = (Math.abs(scl.x) + Math.abs(scl.z)) / 2;
    if (g.type === 'SphereGeometry' && (q.thetaLength === undefined || q.thetaLength > 3.1)) return [ellipsoid(m.clone().multiply(new THREE.Matrix4().makeScale(q.radius, q.radius, q.radius)))];
    if (g.type === 'IcosahedronGeometry') return [ellipsoid(m.clone().multiply(new THREE.Matrix4().makeScale(q.radius, q.radius, q.radius)))];
    if (g.type === 'CylinderGeometry'){
      // Rotated geometry (rotateX) no longer matches its parameters: use its own bounding box axis
      g.computeBoundingBox(); const s = g.boundingBox.getSize(new V3());
      if (Math.abs(s.y - q.height) > 0.02 * q.height + 1e-4) return null;
      const rt = q.radiusTop * avg, rb = q.radiusBottom * avg, H = q.height / 2, sy = Math.abs(scl.y);
      if (Math.max(rt, rb) > H * sy * 1.25) return null;      // flat discs stay as they are
      const ia = Math.min(0.85, rt * 0.55 / (H * sy)), ib = Math.min(0.85, rb * 0.55 / (H * sy));
      const a = new V3(0, H * (1 - ia), 0).applyMatrix4(m), b = new V3(0, -H * (1 - ib), 0).applyMatrix4(m);
      let fd = null, fl = 1;
      if (Math.abs(scl.x) > Math.abs(scl.z) * 1.12){ fd = new V3(0, 0, 1).transformDirection(m); fl = Math.abs(scl.z / scl.x); }
      else if (Math.abs(scl.z) > Math.abs(scl.x) * 1.12){ fd = new V3(1, 0, 0).transformDirection(m); fl = Math.abs(scl.x / scl.z); }
      const big = Math.max(Math.abs(scl.x), Math.abs(scl.z)) / avg;
      return [cone(a, b, rt * big, rb * big, fd, fl)];
    }
    if (g.type === 'LatheGeometry'){
      const pts = q.points.map(p => [p.x, p.y]);
      g.computeBoundingBox(); const s = g.boundingBox.getSize(new V3());
      const len = Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1]));
      const rot = Math.abs(s.y - len) > 0.02 * len + 1e-4;    // geometry was rotated onto Z by makeSculptedBody
      return [lathe(pts, rot ? m.clone().multiply(new THREE.Matrix4().makeRotationX(mesh.userData.latheSign || -Math.PI / 2)) : m)];
    }
    // Tubes and lofts: recover ring centres from the vertex grid
    const ringN = g.type === 'TubeGeometry' ? q.radialSegments + 1 : (mesh.userData.ring || 0);
    if (ringN){
      const Pn = g.attributes.position, rings = Pn.count / ringN, out = [], v = new V3(), cs = [], rs = [];
      for (let r = 0; r < rings; r++){
        const c = new V3(); for (let i = 0; i < ringN - 1; i++) c.add(v.fromBufferAttribute(Pn, r * ringN + i)); c.multiplyScalar(1 / (ringN - 1));
        const rad = v.fromBufferAttribute(Pn, r * ringN).distanceTo(c); if (rad * avg < thin) return null; cs.push(c.applyMatrix4(m)); rs.push(rad * avg);
      }
      const step = Math.max(1, Math.floor(rings / 11)), chain = ++chainN;
      for (let r = 0; r < rings - 1; r += step){ const e = Math.min(rings - 1, r + step); const c = cone(cs[r], cs[e], rs[r], rs[e]); c.chain = chain; out.push(c); }
      return out;
    }
    return null;
  }

  /* ---------------------------------------------------------------------
     fuse(root, parts, opts): turn a jointed toy into one skinned body
     opts.pattern, opts.h (voxel), opts.rigid(mesh)→bool, opts.k, opts.sigma
     --------------------------------------------------------------------- */
  const _I = new THREE.Matrix4();
  function fuse(root, parts, opts){
    opts = opts || {};
    if (parts) root.userData.rig = parts;
    root.updateMatrixWorld(true);
    const rootInv = root.matrixWorld.clone().invert();
    const dyn = BATCH.gatherDynamic(root); dyn.add(root);
    const nodes = [], boneOf = new Map();
    const boneIdx = n => { if (!boneOf.has(n)){ boneOf.set(n, nodes.length); nodes.push(n); } return boneOf.get(n); };
    const prims = [], chunks = [], used = [];
    const wp = n => new V3().setFromMatrixPosition(n.matrixWorld);
    root.traverse(o => {
      if (!o.isMesh || !o.visible || o.userData.noShadow || !o.material || o.material.transparent || o.isSkinnedMesh) return;
      if (Array.isArray(o.material) || o.material.side === THREE.DoubleSide) return;
      if (o.material.map && !o.material.userData.pat) return;
      let a = o; while (!dyn.has(a)) a = a.parent;
      const size = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere.radius);
      const sc = new V3().setFromMatrixScale(o.matrixWorld), minR = size * Math.min(sc.x, sc.y, sc.z);
      const soft = o.material.userData.soft !== undefined ? o.material.userData.soft : !o.material.isMeshBasicMaterial;
      let ps = null;
      if (soft && !(opts.rigid && opts.rigid(o, minR)) && (minR > (opts.minR || 0.05) || o.material.userData.soft)) ps = primFromMesh(o, rootInv, (opts.h || 0.024) * 2.2);
      const bone = boneIdx(a);
      if (ps){
        const pt = BATCH.paintOf(o.material);
        for (const p of ps){ p.bone = bone; p.grp = a; p.col = [pt.c.r, pt.c.g, pt.c.b]; p.pbr = [pt.v[0], pt.v[1], opts.sss === undefined ? 0.35 : opts.sss, pt.v[3]]; p.pat = o.material.userData.pat ? 1 : (opts.pat0 || 0); prims.push(p); }
      } else chunks.push(rigidPart(o, bone, rootInv));
      used.push(o);
    });
    if (opts.extra) opts.extra({ boneIdx, chunks, rootInv, dyn });
    // Joints may blend when one hangs from the other, or when two pivots share a spot (split spine)
    const link = new Map();
    const parentDyn = n => { let q = n.parent; while (q && q !== root && !dyn.has(q)) q = q.parent; return n === root ? null : (q || root); };
    const near = (a, b) => {
      if (a === b) return true;
      const k = a.id < b.id ? a.id + '_' + b.id : b.id + '_' + a.id;
      if (!link.has(k)){
        const pa = parentDyn(a), pb = parentDyn(b);
        let r = pa === b || pb === a || (pa === pb && wp(a).distanceTo(wp(b)) < 0.02);
        if (!r && pa && pb && (parentDyn(pa) === b || parentDyn(pb) === a)) r = false;
        // legs hang from one half of a split spine but touch the other
        if (!r && pa && pb && ((pa !== root && parentDyn(pa) === parentDyn(b) && wp(pa).distanceTo(wp(b)) < 0.02) || (pb !== root && parentDyn(pb) === parentDyn(a) && wp(pb).distanceTo(wp(a)) < 0.02))) r = true;
        link.set(k, r);
      }
      return link.get(k);
    };
    if (prims.length) chunks.unshift(sculpt(prims, { h: opts.h || 0.024, k: opts.k || 0.07, sigma: opts.sigma || 0.045, adj: (a, b) => near(a.grp, b.grp), bones: 64, aoScale: opts.aoScale || 1, colorSharp: opts.colorSharp }));
    used.forEach(o => o.parent && dyn.has(o) ? (o.geometry = EMPTY) : o.parent.remove(o));
    const mesh = new THREE.SkinnedMesh(assemble(chunks), actorMaterial(opts.pattern || 'plain'));
    root.add(mesh);
    mesh.updateMatrixWorld(true);
    const inv = nodes.map(n => new THREE.Matrix4().multiplyMatrices(rootInv, n.matrixWorld).invert());
    mesh.bind(new THREE.Skeleton(nodes, inv), _I.clone());
    mesh.castShadow = true; mesh.receiveShadow = true;
    GFX.addInk(mesh, 'skin');
    return mesh;
  }
  const EMPTY = new THREE.BufferGeometry();
  EMPTY.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));

  /* Free the per-rider GPU resources (shared geometry stays cached) */
  function release(root){
    root.traverse(o => {
      if (!o.isMesh || o.isInk) return;
      if (o.isSkinnedMesh){ o.skeleton.dispose(); if (o.material.userData.kit) o.material.dispose(); }
      else if (o.material.transparent) o.material.dispose();
    });
  }

  /* Drop placeholder meshes but keep their nodes as joints */
  function hollow(group, parts){
    const keep = new Set(); const scan = (v, d) => { if (!v || d > 3) return; if (v.isObject3D) keep.add(v); else if (Array.isArray(v)) v.forEach(x => scan(x, d + 1)); else if (v.constructor === Object) for (const k in v) scan(v[k], d + 1); };
    scan(parts, 0);
    const kill = [];
    group.traverse(o => { if (!o.isMesh || o.material.transparent) return; if (keep.has(o)){ o.geometry = EMPTY; o.userData.noShadow = true; } else kill.push(o); });
    kill.forEach(o => { while (o.children.length) o.parent.add(o.children[0]); o.parent.remove(o); });
  }

  /* A prototype is sculpted once; riders are cheap copies with their own joints */
  const protoCache = {};
  function instance(key, build, kit){
    if (!protoCache[key]) protoCache[key] = build();
    const root = BATCH.cloneProp(protoCache[key]);
    root.traverse(o => {
      if (!o.isMesh || o.isInk) return;
      if (o.isSkinnedMesh){ if (kit){ const pat = o.material.defines.GFX_PAT; o.material = actorMaterial(pat, kit); } }
      else if (o.material.transparent) o.material = o.material.clone();   // rings, trails and foam fade per rider
    });
    const rig = root.userData.rig; rig.root = root;
    return rig;
  }

  /* Big friendly toy-film eyes: white, coloured iris, pupil and two catch-lights */
  const eyeMat = {};
  function em(key, o, basic){ return eyeMat[key] || (eyeMat[key] = basic ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial(o)); }
  function addEyes(parent, x, y, z, r, iris){
    const R = r * 1.14, W = em('w', { color:'#f6f2ea', roughness:0.14, metalness:0 }), I = em('i' + iris, { color: iris, roughness:0.06, metalness:0.06 }), B = em('b', { color:'#060608', roughness:0.04, metalness:0.08 }), G = em('g', { color:'#ffffff' }, true);
    for (const s of [-1, 1]){
      const eye = new THREE.Group(); eye.position.set(s * x, y, z); eye.rotation.y = -s * 0.62; parent.add(eye);
      const add = (m, rad, dz, dx, dy, sx) => { const q = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), m); q.position.set(dx || 0, dy || 0, dz); if (sx) q.scale.set(sx, sx, 0.55); m.userData.soft = false; eye.add(q); };
      add(W, R, 0); add(I, R * 0.68, -R * 0.66, 0, 0, 1); add(B, R * 0.45, -R * 0.84, 0, 0, 1); add(G, R * 0.17, -R * 1.02, -R * 0.20, R * 0.26); add(G, R * 0.085, -R * 1.02, R * 0.20, -R * 0.22);
    }
  }

  window.FUNRIDE_ACTOR = { addEyes, cone, ellipsoid, lathe, sculpt, rigidPart, assemble, actorMaterial, fuse, hollow, release, instance, primFromMesh, identity: _I };
})();
