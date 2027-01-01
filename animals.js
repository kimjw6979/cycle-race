/* =========================================================================
   FUN-RIDE 3D (펀라) — Next-Gen Photorealistic Wildlife & Savanna (animals.js v25-NGR)
   - LatheGeometry anatomical torsos & heads (zero blocky boxes!)
   - True 2-joint articulated legs (hip + knee/hock bend + paw/hoof)
   - CatmullRomCurve3 TubeGeometry tails, curved antlers, spiral horns, trunks & tusks
   - ExtrudeGeometry swept scythe Peregrine Falcon wings + layered feather textures
   - Procedural 512x512 CanvasTextures for cheetah spots, tiger/zebra stripes,
     giraffe reticulated patches, falcon plumage, elephant wrinkles & meerkat bands
   ========================================================================= */
(function(){
  const ANIMAL_ROSTER = [
    {
      id:'cheetah', name:'치타', icon:'🐆', locomotion:'quad',
      color:'#d6a048', accent:'#1a130d', belly:'#ede0bc',
      trait:'평지 스퍼트 +6%', sub:'최고속 평지 가속 · 4족 탄성 갤럽',
      style:'sprinter'
    },
    {
      id:'falcon', name:'송골매', icon:'🦅', locomotion:'fly',
      color:'#445264', accent:'#d9be6a', belly:'#eceef0',
      trait:'내리막 활공 +6%', sub:'공중 비행 · 날개 파닥파닥 & 급강하',
      style:'attacker'
    },
    {
      id:'ostrich', name:'타조', icon:'🦤', locomotion:'biped',
      color:'#1c2331', accent:'#f8fafc', belly:'#e8a89a',
      trait:'평지 지구력 +5%', sub:'장거리 적정 RPM 유지 · 2족 쾌속 질주',
      style:'steady'
    },
    {
      id:'rabbit', name:'토끼', icon:'🐇', locomotion:'hop',
      color:'#e8e3d9', accent:'#d89cb4', belly:'#f2efe8',
      trait:'민첩 · 피버 +25%', sub:'빠른 가속 & 피버 충전 · 깡충 도약',
      style:'sprinter'
    },
    {
      id:'elk', name:'엘크', icon:'🦌', locomotion:'quad',
      color:'#855434', accent:'#3e2416', belly:'#d4be9a',
      trait:'업힐 클라이밍 +6%', sub:'오르막 저항 감소 최강 · 대형 가지뿔',
      style:'climber'
    },
    {
      id:'blackbuck', name:'블랙벅', icon:'🐐', locomotion:'quad',
      color:'#231a14', accent:'#ffffff', belly:'#f8fafc',
      trait:'업힐 탄력 +5%', sub:'완만 오르막 가속 · 나선형 뿔',
      style:'climber'
    },
    {
      id:'lion', name:'사자', icon:'🦁', locomotion:'quad',
      color:'#c89242', accent:'#633814', belly:'#e6cfa0',
      trait:'추월·피니시 +6%', sub:'후반 승부 & 1:1 추월 파워 · 풍성한 갈기',
      style:'attacker'
    },
    {
      id:'tiger', name:'호랑이', icon:'🐯', locomotion:'quad',
      color:'#d16824', accent:'#161310', belly:'#f0e5d6',
      trait:'올라운더 +4.5%', sub:'업힐·평지 균형 파워 · 호피 줄무늬',
      style:'attacker'
    },
    {
      id:'kangaroo', name:'캥거루', icon:'🦘', locomotion:'hop',
      color:'#ad6738', accent:'#5e3118', belly:'#e6d2b4',
      trait:'다운힐 탄력 +5.5%', sub:'구릉·내리막 도약 가속 · 강한 뒷다리',
      style:'steady'
    },
    {
      id:'greyhound', name:'그레이하운드', icon:'🐕', locomotion:'quad',
      color:'#828e9c', accent:'#2d3846', belly:'#dde3ea',
      trait:'드래프팅·고속 +6%', sub:'슬림 고속 유지 & 슬립스트림 강화',
      style:'steady'
    }
  ];

  const ANIMAL_MAP = {};
  ANIMAL_ROSTER.forEach(a => { ANIMAL_MAP[a.id] = a; });

  function getAnimalById(id){
    return ANIMAL_MAP[id] || ANIMAL_ROSTER[0];
  }

  function getTerrainBonus(animalId, ctx){
    const grade = ctx.grade || 0;
    const draft = !!ctx.draft;
    const rpm = ctx.rpm || 0;
    const isFinal = !!ctx.isFinal;
    const isDuel = !!ctx.isDuel;
    const inSprint = !!ctx.inSprint;
    let spdMult = 1.0;
    let feverMult = 1.0;

    switch (animalId){
      case 'cheetah':
        if (Math.abs(grade) <= 1.6) spdMult = inSprint ? 1.065 : 1.045;
        else if (grade > 3.5) spdMult = 0.985;
        break;
      case 'falcon':
        if (grade <= -1.2) spdMult = 1.065;
        else if (Math.abs(grade) < 1.2) spdMult = 1.02;
        break;
      case 'ostrich':
        if (Math.abs(grade) <= 2.2 && rpm >= 70 && rpm <= 105) spdMult = 1.05;
        break;
      case 'rabbit':
        if (rpm >= 88) spdMult = 1.035;
        feverMult = 1.25;
        break;
      case 'elk':
        if (grade >= 2.0) spdMult = 1.065;
        else if (grade >= 0.8) spdMult = 1.03;
        break;
      case 'blackbuck':
        if (grade >= 1.0 && grade <= 4.5) spdMult = 1.055;
        else if (grade > 4.5) spdMult = 1.035;
        break;
      case 'lion':
        if (isFinal || isDuel || inSprint) spdMult = 1.06;
        else spdMult = 1.015;
        break;
      case 'tiger':
        if (grade >= 1.5 || Math.abs(grade) <= 1.5) spdMult = 1.038;
        break;
      case 'kangaroo':
        if (grade <= -0.8) spdMult = 1.055;
        else if (Math.abs(grade) <= 2.2) spdMult = 1.02;
        break;
      case 'greyhound':
        if (draft) spdMult = 1.06;
        else if (Math.abs(grade) <= 1.5) spdMult = 1.03;
        break;
    }
    return { spdMult, feverMult };
  }

  /* =========================================================================
     SHARED PROCEDURAL COAT / FEATHER TEXTURE CACHE & SCULPTING HELPERS
     ========================================================================= */
  const _texCache = {};
  let _outlineMat = null;

  function hash2(a, b, seed){
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function makeTex(THREE, key, w, h, drawFn){
    if (_texCache[key]) return _texCache[key];
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d');
    drawFn(g, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    _texCache[key] = t;
    return t;
  }

  function getCoatTexture(THREE, kind){
    return makeTex(THREE, 'coat_' + kind, 512, 512, (g, w, h) => {
      // Note for LatheGeometry rotated -PI/2 around X:
      // u (0..1) wraps circumferentially around torso (0.25 & 0.75 = sides, 0.0/1.0 = top/bottom depending on phase)
      // v (0..1) runs along body length from rear (bottom) to chest (top)
      if (kind === 'cheetah'){
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#e39d2f');
        gr.addColorStop(0.22, '#f5c056');
        gr.addColorStop(0.50, '#fff2c8');
        gr.addColorStop(0.78, '#f5c056');
        gr.addColorStop(1.00, '#e39d2f');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // Subtle fur stroke sheen
        for (let i = 0; i < 160; i++){
          g.fillStyle = i % 2 === 0 ? 'rgba(255,246,204,.16)' : 'rgba(130,72,14,.10)';
          g.fillRect(hash2(i,1,11)*w, hash2(i,2,11)*h, 3, 22);
        }
        // Organic dense black cheetah spots (denser on back/flanks, sparse on cream belly)
        for (let i = 0; i < 165; i++){
          const ux = hash2(i, 3, 17);
          const uy = hash2(i, 4, 17);
          const distBelly = Math.abs(ux - 0.5);
          if (distBelly < 0.14 && hash2(i, 5, 17) > 0.25) continue;
          const r = 5.5 + hash2(i, 6, 17) * 7.5;
          g.fillStyle = '#1b130d';
          g.beginPath();
          g.ellipse(ux * w, uy * h, r * 0.9, r * 1.15, hash2(i, 7, 17) * Math.PI, 0, Math.PI * 2);
          g.fill();
        }
      } else if (kind === 'tiger'){
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#dc580e');
        gr.addColorStop(0.24, '#f88626');
        gr.addColorStop(0.50, '#fff4e0');
        gr.addColorStop(0.76, '#f88626');
        gr.addColorStop(1.00, '#dc580e');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // Tapered organic black Bengal tiger stripes wrapping around the spine & flanks
        g.fillStyle = '#16110e';
        for (let s = 0; s < 14; s++){
          const y0 = 24 + s * (h / 14);
          const sw = 12 + (s % 3) * 5;
          // Left flank stripe
          g.beginPath();
          g.moveTo(0, y0 - sw * 0.5);
          g.quadraticCurveTo(w * 0.16, y0 + ((s % 2) ? 14 : -12), w * 0.36, y0 + 2);
          g.quadraticCurveTo(w * 0.18, y0 + sw * 0.6, 0, y0 + sw * 0.5);
          g.closePath(); g.fill();
          // Right flank stripe
          g.beginPath();
          g.moveTo(w, y0 - sw * 0.5);
          g.quadraticCurveTo(w * 0.84, y0 + ((s % 2) ? -12 : 14), w * 0.64, y0 + 2);
          g.quadraticCurveTo(w * 0.82, y0 + sw * 0.6, w, y0 + sw * 0.5);
          g.closePath(); g.fill();
        }
      } else if (kind === 'zebra'){
        g.fillStyle = '#fafaf9'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#18181b';
        for (let s = 0; s < 16; s++){
          const y0 = 14 + s * (h / 16);
          const sw = 10 + (s % 3) * 4;
          g.beginPath();
          g.moveTo(0, y0 - sw * 0.55);
          g.bezierCurveTo(w * 0.25, y0 + 18, w * 0.75, y0 - 18, w, y0 - sw * 0.45);
          g.lineTo(w, y0 + sw * 0.55);
          g.bezierCurveTo(w * 0.75, y0 - 6, w * 0.25, y0 + 28, 0, y0 + sw * 0.45);
          g.closePath(); g.fill();
        }
      } else if (kind === 'giraffe'){
        // High-res cellular Voronoi reticulated giraffe coat (seamless periodic tiling!)
        const gxN = 7, gyN = 8;
        const seeds = [];
        for (let gy = 0; gy < gyN; gy++){
          for (let gx = 0; gx < gxN; gx++){
            seeds.push({
              x: (gx + 0.16 + hash2(gx, gy, 31) * 0.68) / gxN,
              y: (gy + 0.16 + hash2(gx, gy, 37) * 0.68) / gyN,
              tone: hash2(gx, gy, 43)
            });
          }
        }
        const img = g.createImageData(w, h);
        const d = img.data;
        const borderThresh = 0.0155;
        for (let py = 0; py < h; py++){
          const v = py / h;
          const cy = Math.floor(v * gyN);
          for (let px = 0; px < w; px++){
            const u = px / w;
            const cx = Math.floor(u * gxN);
            let d1 = 9, d2 = 9, bestTone = 0.5;
            for (let oy = -1; oy <= 1; oy++){
              const ny = (cy + oy + gyN) % gyN;
              for (let ox = -1; ox <= 1; ox++){
                const nx = (cx + ox + gxN) % gxN;
                const s = seeds[ny * gxN + nx];
                let dx = u - s.x;
                if (dx > 0.5) dx -= 1; else if (dx < -0.5) dx += 1;
                let dy = v - s.y;
                if (dy > 0.5) dy -= 1; else if (dy < -0.5) dy += 1;
                const dist = Math.hypot(dx, dy);
                if (dist < d1){ d2 = d1; d1 = dist; bestTone = s.tone; }
                else if (dist < d2){ d2 = dist; }
              }
            }
            const edge = d2 - d1;
            const idx = (py * w + px) * 4;
            if (edge < borderThresh){
              // Crisp warm creamy-ivory reticulation network between polygonal patches
              d[idx] = 250; d[idx + 1] = 228; d[idx + 2] = 172; d[idx + 3] = 255;
            } else {
              // Rich mahogany-chestnut giraffe patch with warm golden-amber inner rim
              const rim = Math.min(1, (edge - borderThresh) / 0.013);
              const richR = 132 + bestTone * 38;
              const richG = 64  + bestTone * 24;
              const richB = 22  + bestTone * 10;
              d[idx]     = Math.round(196 * (1 - rim) + richR * rim);
              d[idx + 1] = Math.round(126 * (1 - rim) + richG * rim);
              d[idx + 2] = Math.round(54  * (1 - rim) + richB * rim);
              d[idx + 3] = 255;
            }
          }
        }
        g.putImageData(img, 0, 0);
      } else if (kind === 'falcon_body'){
        // Peregrine Falcon: Slate-blue dorsal feathers + barred creamy white breast!
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#334155');
        gr.addColorStop(0.24, '#475569');
        gr.addColorStop(0.36, '#f8fafc');
        gr.addColorStop(0.64, '#f8fafc');
        gr.addColorStop(0.76, '#475569');
        gr.addColorStop(1.00, '#334155');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // Classic Peregrine dark horizontal barring on cream chest
        g.fillStyle = 'rgba(30,41,59,.72)';
        for (let y = 40; y < h - 40; y += 22){
          for (let x = w * 0.36; x < w * 0.64; x += 26){
            g.beginPath(); g.ellipse(x + (y % 44 ? 8 : 0), y, 9, 3.2, 0, 0, Math.PI * 2); g.fill();
          }
        }
        // Scalloped dorsal slate feathers
        g.strokeStyle = 'rgba(15,23,42,.38)'; g.lineWidth = 2;
        for (let y = 20; y < h; y += 26){
          for (let x = 0; x < w * 0.28; x += 26){
            g.beginPath(); g.arc(x, y, 12, 0, Math.PI); g.stroke();
            g.beginPath(); g.arc(w - x, y, 12, 0, Math.PI); g.stroke();
          }
        }
      } else if (kind === 'falcon_wing'){
        const gr = g.createLinearGradient(0, 0, w, h);
        gr.addColorStop(0.0, '#334155');
        gr.addColorStop(0.5, '#475569');
        gr.addColorStop(1.0, '#1e293b');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // Layered covert & primary flight feathers
        for (let row = 0; row < 6; row++){
          const y = row * (h / 6);
          g.fillStyle = row % 2 === 0 ? 'rgba(203,213,225,.22)' : 'rgba(15,23,42,.26)';
          g.fillRect(0, y, w, h / 12);
          g.strokeStyle = 'rgba(15,23,42,.55)'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        }
        g.strokeStyle = 'rgba(241,245,249,.28)'; g.lineWidth = 2.5;
        for (let x = 24; x < w; x += 32){
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 28, h); g.stroke();
        }
      } else if (kind === 'blackbuck'){
        // Sleek glossy jet-black back & flanks with sharp snow-white underbelly
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#181310');
        gr.addColorStop(0.32, '#2d211a');
        gr.addColorStop(0.38, '#f8fafc');
        gr.addColorStop(0.62, '#f8fafc');
        gr.addColorStop(0.68, '#2d211a');
        gr.addColorStop(1.00, '#181310');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      } else if (kind === 'elk'){
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0.00, '#e9d3ad'); // Cream rump patch
        gr.addColorStop(0.22, '#9c623a'); // Warm chestnut body
        gr.addColorStop(0.70, '#854e2c');
        gr.addColorStop(1.00, '#442616'); // Dark chocolate shaggy neck/chest
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 140; i++){
          g.fillStyle = i % 2 === 0 ? 'rgba(255,235,200,.12)' : 'rgba(42,20,10,.14)';
          g.fillRect(hash2(i,1,51)*w, hash2(i,2,51)*h, 3, 24);
        }
      } else if (kind === 'lion'){
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#cf8b2c');
        gr.addColorStop(0.24, '#e6ab46');
        gr.addColorStop(0.50, '#fce6b0');
        gr.addColorStop(0.76, '#e6ab46');
        gr.addColorStop(1.00, '#cf8b2c');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 120; i++){
          g.fillStyle = 'rgba(255,244,204,.16)';
          g.fillRect(hash2(i,1,61)*w, hash2(i,2,61)*h, 3, 20);
        }
      } else if (kind === 'greyhound'){
        // Sleek silver-fawn brindle racing hound coat
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#6c7c8e');
        gr.addColorStop(0.24, '#94a3b8');
        gr.addColorStop(0.50, '#eef2f7');
        gr.addColorStop(0.76, '#94a3b8');
        gr.addColorStop(1.00, '#6c7c8e');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 65; i++){
          g.fillStyle = 'rgba(51,65,85,.14)';
          g.fillRect(hash2(i,1,71)*w, hash2(i,2,71)*h, 16, 5);
        }
      } else if (kind === 'elephant'){
        g.fillStyle = '#7b8492'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(42,48,58,.24)'; g.lineWidth = 3;
        for (let y = 12; y < h; y += 24){
          g.beginPath(); g.moveTo(0, y);
          for (let x = 0; x <= w; x += 48) g.lineTo(x, y + Math.sin(x * 0.04 + y) * 5);
          g.stroke();
        }
      } else if (kind === 'meerkat'){
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0.00, '#c6925c');
        gr.addColorStop(0.32, '#ddb07a');
        gr.addColorStop(0.50, '#fdf0d5');
        gr.addColorStop(0.68, '#ddb07a');
        gr.addColorStop(1.00, '#c6925c');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // Classic horizontal dark-brown back bands
        g.fillStyle = 'rgba(92,54,26,.48)';
        for (let y = 80; y < h - 80; y += 44){
          g.fillRect(0, y, w * 0.28, 14);
          g.fillRect(w * 0.72, y, w * 0.28, 14);
        }
      } else {
        g.fillStyle = '#e5b278'; g.fillRect(0, 0, w, h);
      }
    });
  }

  function mkToon(THREE, color, texToonGrad, extra){
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness:0.56, metalness:0.01 }, extra || {}));
  }
  // Fur / hide that carries the species' markings (painted per pixel in actor.js)
  function mkCoat(THREE, color){
    const m = mkToon(THREE, color, null, { roughness:0.48 });
    m.userData.pat = 1;
    return m;
  }

  function addOutline(THREE, mesh, sx, sy, sz){
    return null;   // v21: film look, no ink shell
    if (!_outlineMat){
      _outlineMat = new THREE.MeshBasicMaterial({ color:'#141926', side:THREE.BackSide });
    }
    const sh = new THREE.Mesh(mesh.geometry, _outlineMat);
    sh.scale.set(sx || 1.055, sy || 1.04, sz || 1.055);
    sh.userData.noShadow = true;
    mesh.add(sh);
    return sh;
  }

  // Smooth sculpted Lathe body oriented along Z-axis (from tail +Z to chest -Z!)
  function makeSculptedBody(THREE, profilePts, segs, scaleX, scaleY, mat, outline=true){
    const vecs = profilePts.map(p => new THREE.Vector2(Math.max(0.001, p[0]), p[1]));
    const geo = new THREE.LatheGeometry(vecs, segs || 14);
    // Rotate so Lathe Y-axis maps to -Z (tail at +Z, chest at -Z)
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(scaleX || 1, scaleY || 1, 1);
    if (outline) addOutline(THREE, m, 1.05, 1.05, 1.03);
    return m;
  }

  // Smoothly tapering curved organic loft along a 3D spline with uniform radial cartoon ink outline!
  function makeTaperedLoftTube(THREE, ptsArr, radStart, radEnd, segs, radSegs, mat, outline=true){
    const pts = ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const frames = curve.computeFrenetFrames(segs, false);
    const buildGeo = (pad) => {
      const verts = [], uvs = [], idx = [];
      const ringStride = radSegs + 1;
      for (let i = 0; i <= segs; i++){
        const t = i / segs;
        const center = curve.getPointAt(t);
        const N = frames.normals[i];
        const B = frames.binormals[i];
        const rad = radStart + (radEnd - radStart) * Math.pow(t, 0.85) + pad;
        for (let j = 0; j <= radSegs; j++){
          const u = j / radSegs;
          const ang = u * Math.PI * 2;
          const cs = Math.cos(ang), sn = Math.sin(ang);
          verts.push(
            center.x + rad * (cs * N.x + sn * B.x),
            center.y + rad * (cs * N.y + sn * B.y),
            center.z + rad * (cs * N.z + sn * B.z)
          );
          uvs.push(u, t);
        }
        if (i < segs){
          for (let j = 0; j < radSegs; j++){
            const a = i * ringStride + j;
            const b = a + 1;
            const c = (i + 1) * ringStride + j;
            const d = c + 1;
            idx.push(a, b, c, b, d, c);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };
    const m = new THREE.Mesh(buildGeo(0), mat);
    m.userData.ring = radSegs + 1;
    if (outline){
      if (!_outlineMat){
        _outlineMat = new THREE.MeshBasicMaterial({ color:'#141926', side:THREE.BackSide });
      }
      const shell = new THREE.Mesh(buildGeo(Math.max(0.012, radEnd * 0.085)), _outlineMat);
      shell.userData.noShadow = true;
      m.add(shell);
    }
    return m;
  }

  // Smooth curved TubeGeometry along 3D Catmull-Rom spline points
  function makeCurvedTube(THREE, ptsArr, rad, segs, radSegs, mat, outline=true){
    const pts = ptsArr.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, segs || 12, rad, radSegs || 7, false);
    const m = new THREE.Mesh(geo, mat);
    if (outline) addOutline(THREE, m, 1.12, 1.04, 1.12);
    return m;
  }

  function makeSphere(THREE, r, seg, mat, outline=true){
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 12, Math.max(8, (seg || 12) - 2)), mat);
    if (outline) addOutline(THREE, m, 1.06, 1.06, 1.06);
    return m;
  }

  function makeTaperedCyl(THREE, rt, rb, h, seg, mat, outline=true){
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat);
    if (outline) addOutline(THREE, m, 1.07, 1.02, 1.07);
    return m;
  }

  function makeShadowMesh(THREE, rad, texShadow){
    const mat = texShadow
      ? new THREE.MeshBasicMaterial({ map:texShadow, transparent:true, opacity:0.65, depthWrite:false })
      : new THREE.MeshBasicMaterial({ color:'#0f172a', transparent:true, opacity:0.38, depthWrite:false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2.1, rad * 2.7), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03;
    m.userData.noShadow = true;
    return m;
  }

  function makeAuraRing(THREE){
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.90, 28),
      new THREE.MeshBasicMaterial({ color:'#22d3ee', transparent:true, opacity:0.75, side:THREE.DoubleSide, depthWrite:false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    ring.visible = false;
    ring.userData.noShadow = true;
    return ring;
  }

  function attachDustPuffs(THREE, root, count=6){
    const puffs = [];
    const geo = new THREE.IcosahedronGeometry(0.16, 1);
    for (let i = 0; i < count; i++){
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#f0cf92' : '#d69c56',
        transparent:true, opacity:0.0, depthWrite:false
      });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      m.userData = { noShadow:true, phaseOff: i / count, side: (i % 2 === 0 ? -1 : 1) };
      root.add(m);
      puffs.push(m);
    }
    return puffs;
  }

  function attachAirTrails(THREE, parent, xOff, yOff, zStart, len=1.65, col='#f8fafc'){
    const trails = [];
    const geo = new THREE.PlaneGeometry(0.085, len);
    geo.rotateX(-Math.PI / 2);
    for (const s of [-1, 1]){
      const mat = new THREE.MeshBasicMaterial({
        color:col, transparent:true, opacity:0.0, side:THREE.DoubleSide, depthWrite:false
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(s * xOff, yOff, zStart + len * 0.5);
      m.visible = false;
      m.userData.noShadow = true;
      parent.add(m);
      trails.push(m);
    }
    return trails;
  }

  // Expressive anime/cartoon eyes with glossy white highlight catchlights!
  function addCuteEyes(THREE, parent, xOff, yOff, zOff, r, irisHex='#1e1b18'){
    window.FUNRIDE_ACTOR.addEyes(parent, xOff, yOff, zOff, r, irisHex);
  }

  // Sculpted 2-Joint Articulated Anatomical Leg (Hip Pivot -> Muscular Thigh -> Knee Pivot -> Tapered Shin -> Paw/Hoof!)
  function makeJointedLeg(THREE, opts){
    const { x, y, z, upperLen, lowerLen, matUpper, matLower, pawMat, isHoof, isBird } = opts, topR = opts.topR * 1.14, midR = opts.midR * 1.24, botR = opts.botR * 1.14;   // plump toy limbs
    const hip = new THREE.Group();
    hip.position.set(x, y, z);

    // Muscular rounded shoulder/hip cap
    const cap = makeSphere(THREE, topR * 1.08, 10, matUpper, true);
    cap.scale.set(0.85, 1.15, 1.15);
    hip.add(cap);

    // Sculpted upper limb (tapered muscular thigh/upper arm)
    const upper = makeTaperedCyl(THREE, topR, midR, upperLen, 10, matUpper, true);
    upper.position.y = -upperLen * 0.5;
    hip.add(upper);

    // Articulated Knee / Hock Pivot!
    const knee = new THREE.Group();
    knee.position.set(0, -upperLen, 0);
    const kneeJoint = makeSphere(THREE, midR * 1.02, 8, matLower || matUpper, false);
    knee.add(kneeJoint);

    const lower = makeTaperedCyl(THREE, midR * 0.94, botR, lowerLen, 9, matLower || matUpper, true);
    lower.position.y = -lowerLen * 0.5;
    knee.add(lower);

    // Sculpted Paw, Hoof, or Bird Foot at ankle
    const footGroup = new THREE.Group();
    footGroup.position.set(0, -lowerLen, 0);
    if (isBird){
      for (const ang of [-0.26, 0.22]){
        const toe = makeTaperedCyl(THREE, botR * 0.55, botR * 0.30, 0.22, 6, pawMat, true);
        toe.rotation.x = Math.PI * 0.5;
        toe.rotation.z = ang;
        toe.position.set(Math.sin(ang) * 0.05, -0.02, -0.10);
        footGroup.add(toe);
      }
    } else if (isHoof){
      const hoof = makeTaperedCyl(THREE, botR * 1.10, botR * 1.32, 0.11, 8, pawMat, true);
      hoof.position.set(0, -0.04, -0.02);
      footGroup.add(hoof);
    } else {
      const paw = makeSphere(THREE, botR * 1.48, 8, pawMat, true);
      paw.scale.set(1.0, 0.55, 1.45);
      paw.position.set(0, -0.02, -botR * 0.65);
      footGroup.add(paw);
    }
    knee.add(footGroup);
    hip.add(knee);
    return { hip, knee, foot:footGroup };
  }

  /* =========================================================================
     BUILD PLAYABLE / RIVAL 3D ANIMAL (10 HIGH-QUALITY SCULPTED SPECIES)
     ========================================================================= */
  function sculptAnimal(animalId, THREE, texToonGrad, texShadow){
    const spec = getAnimalById(animalId);
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const shadow = makeShadowMesh(THREE, spec.locomotion === 'fly' ? 0.78 : 0.92, texShadow);
    const auraRing = makeAuraRing(THREE);
    root.add(shadow, auraRing);

    const mDark = mkToon(THREE, '#1a1a1f', texToonGrad);
    const mGold = mkToon(THREE, '#facc15', texToonGrad);
    const mWhite = mkToon(THREE, '#f8fafc', texToonGrad);
    const mPink = mkToon(THREE, '#f9a8d4', texToonGrad);

    const dustPuffs = spec.locomotion === 'fly' ? null : attachDustPuffs(THREE, root, 6);
    const parts = {
      root, bodyGroup, shadow, auraRing, dustPuffs, airTrails:null,
      isAnimal:true, animalId:spec.id, locomotion:spec.locomotion,
      pitchSmooth:0, baseY:0, sprintSmooth:0
    };

    /* =======================================================================
       1. PEREGRINE FALCON — Sculpted Aerodynamic Raptor + Swept Scythe Wings
       ======================================================================= */
    if (spec.id === 'falcon'){
      parts.baseY = 2.08;
      bodyGroup.position.y = parts.baseY;

      const texWing = getCoatTexture(THREE, 'falcon_wing');
      const mBody   = mkCoat(THREE, '#5a6a80');
      const mSlate  = mkToon(THREE, '#3d4c63', texToonGrad);
      const mDarkW  = mkToon(THREE, '#1e293b', texToonGrad);
      const mWing   = mkToon(THREE, '#ffffff', texToonGrad, { map:texWing });
      const mChest  = mkToon(THREE, '#f8fafc', texToonGrad);

      // Teardrop aerodynamic raptor body (LatheGeometry along Z)
      const bodyProf = [
        [0.01, -0.58], [0.11, -0.46], [0.21, -0.26], [0.27, -0.04],
        [0.26,  0.18], [0.20,  0.38], [0.11,  0.54], [0.02,  0.62]
      ];
      const torso = makeSculptedBody(THREE, bodyProf, 14, 0.96, 0.88, mBody, true);
      bodyGroup.add(torso);

      // Sculpted Peregrine Head (rounded crown, dark malar mustache mask, yellow cere, curved hooked beak!)
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.14, -0.52);
      const head = makeSphere(THREE, 0.165, 12, mSlate, true);
      head.scale.set(0.95, 0.92, 1.18);
      const cheek = makeSphere(THREE, 0.135, 10, mChest, false);
      cheek.scale.set(1.04, 0.70, 0.86);
      cheek.position.set(0, -0.055, -0.03);
      // Iconic Peregrine black helmet cap & cheek stripes
      const cap = makeSphere(THREE, 0.168, 10, mDarkW, false);
      cap.scale.set(0.98, 0.65, 1.12);
      cap.position.set(0, 0.055, -0.02);
      // Yellow cere + sharply hooked raptor beak
      const cere = makeSphere(THREE, 0.058, 8, mGold, false);
      cere.position.set(0, -0.01, -0.17);
      const beak = makeCurvedTube(THREE, [[0, 0.0, -0.17], [0, -0.01, -0.27], [0, -0.09, -0.32]], 0.038, 8, 7, mDarkW, true);
      addCuteEyes(THREE, headPivot, 0.115, 0.025, -0.10, 0.040, '#f59e0b');
      headPivot.add(head, cheek, cap, cere, beak);
      headPivot.scale.setScalar(1.42); headPivot.position.y += 0.03;
      bodyGroup.add(headPivot);
      parts.headPivot = headPivot;

      // Fanned Extruded Raptor Tail with Barred Tail Feather Band
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.01, 0.50);
      const mTailA = mkToon(THREE, '#3a475c', texToonGrad), mTailB = mkToon(THREE, '#232d3d', texToonGrad);
      for (let f = -4; f <= 4; f++){
        const m = f % 2 ? mTailB : mTailA, q = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m);
        m.userData.soft = false; q.geometry.translate(0, 0, 0.85);
        q.scale.set(0.052, 0.010, 0.31 - Math.abs(f) * 0.012); q.rotation.y = f * 0.085; q.position.set(f * 0.012, 0.004 * (f & 1), 0);
        tailPivot.add(q);
      }
      bodyGroup.add(tailPivot);
      parts.tailPivot = tailPivot;

      // Tucked Golden Talons
      for (const s of [-1, 1]){
        const tal = makeCurvedTube(THREE, [[s*0.09, -0.16, 0.12], [s*0.10, -0.24, 0.24], [s*0.08, -0.22, 0.32]], 0.024, 6, 6, mGold, false);
        bodyGroup.add(tal);
      }

      // Swept Scythe-Shaped Articulated 2-Stage Raptor Wings (Inner Cambered Wing + Outer Swept Primaries!)
      const makeFalconWing = (side) => {
        const wRoot = new THREE.Group();
        wRoot.position.set(side * 0.20, 0.08, -0.14);

        // v21: layered flight feathers over a muscular leading edge
        const mTipF = mkToon(THREE, '#1b2432', texToonGrad), mMid = mkToon(THREE, '#46566e', texToonGrad), mPale = mkToon(THREE, '#93a2b6', texToonGrad);
        const feather = (parent, mat, x, z, len, wid, yaw, y) => {
          const f = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat);
          f.geometry.translate(0, 0, 0.86); mat.userData.soft = false;
          f.scale.set(wid, 0.010, len * 0.5); f.position.set(side * x, y || 0, z); f.rotation.set(0.05, side * yaw, side * 0.05, 'YXZ');
          parent.add(f);
        };
        wRoot.add(makeCurvedTube(THREE, [[0, 0, 0.0], [side * 0.30, 0.03, -0.09], [side * 0.58, 0.02, -0.08], [side * 0.77, 0, -0.02]], 0.046, 14, 8, mSlate, false));
        for (let f = 0; f < 11; f++) feather(wRoot, f % 2 ? mMid : mSlate, 0.02 + f * 0.073, -0.03, 0.46 - Math.abs(f - 3) * 0.012, 0.062, 0.05 + f * 0.012, -0.004 * (f % 2));
        for (let f = 0; f < 10; f++) feather(wRoot, mPale, 0.04 + f * 0.076, -0.07, 0.24, 0.052, 0.06, 0.016 + 0.003 * (f % 2));

        const tipPivot = new THREE.Group();
        tipPivot.position.set(side * 0.76, 0, -0.02);
        tipPivot.add(makeCurvedTube(THREE, [[0, 0, 0], [side * 0.20, 0.01, -0.03], [side * 0.42, 0, 0.02]], 0.034, 10, 8, mDarkW, false));
        for (let f = 0; f < 10; f++) feather(tipPivot, f % 2 ? mTipF : mDarkW, 0.02 + f * 0.044, -0.01 + f * 0.003, 0.46 + f * 0.034, 0.046 - f * 0.0012, 0.16 + f * 0.118, 0.003 * (f % 2));
        for (let f = 0; f < 6; f++) feather(tipPivot, mMid, 0.02 + f * 0.068, -0.05, 0.22, 0.046, 0.20 + f * 0.10, 0.016);
        wRoot.add(tipPivot);
        return { root:wRoot, tip:tipPivot };
      };
      const wL = makeFalconWing(-1);
      const wR = makeFalconWing(1);
      bodyGroup.add(wL.root, wR.root);
      parts.wingL = wL.root; parts.wingTipL = wL.tip;
      parts.wingR = wR.root; parts.wingTipR = wR.tip;
      parts.airTrails = attachAirTrails(THREE, bodyGroup, 1.38, 0.04, 0.08, 2.25, '#e0f2fe');
      return parts;
    }

    /* =======================================================================
       2. OSTRICH — Sculpted Plumed Runner + S-Curved Neck + 2-Joint Bird Legs
       ======================================================================= */
    if (spec.id === 'ostrich'){
      const mPlume = mkCoat(THREE, '#232a38');
      const mSkin  = mkToon(THREE, '#e7a99a', texToonGrad);
      const mBeak  = mkToon(THREE, '#f59e0b', texToonGrad);

      // Plump sculpted ovoid ostrich body
      const bProf = [
        [0.02, -0.56], [0.22, -0.44], [0.38, -0.20], [0.43, 0.06],
        [0.39,  0.30], [0.26,  0.50], [0.08,  0.60], [0.01, 0.64]
      ];
      const torso = makeSculptedBody(THREE, bProf, 14, 0.92, 0.92, mPlume, true);
      torso.position.set(0, 1.24, 0.04);
      bodyGroup.add(torso);

      // Multi-puff white ruffled ostrich tail feathers
      for (let i = 0; i < 4; i++){
        const tp = makeSphere(THREE, 0.17 - i * 0.015, 9, mWhite, true);
        tp.scale.set(0.95, 0.85, 1.35);
        tp.position.set((i - 1.5) * 0.08, 1.26 + (i % 2) * 0.06, 0.58 + (i % 2) * 0.07);
        bodyGroup.add(tp);
      }

      // Layered curved fluttering wing plumes with white feather tips!
      const mkOstrichWing = (side) => {
        const pv = new THREE.Group();
        pv.position.set(side * 0.35, 1.28, 0.04);
        const w1 = makeSphere(THREE, 0.24, 10, mPlume, true);
        w1.scale.set(0.45, 0.95, 1.85);
        w1.position.set(side * 0.04, -0.04, 0.06);
        const wTrim = makeSphere(THREE, 0.18, 9, mWhite, true);
        wTrim.scale.set(0.42, 0.65, 1.55);
        wTrim.position.set(side * 0.07, -0.14, 0.18);
        pv.add(w1, wTrim);
        return pv;
      };
      parts.wingL = mkOstrichWing(-1);
      parts.wingR = mkOstrichWing(1);
      bodyGroup.add(parts.wingL, parts.wingR);

      // Graceful S-Curved Ostrich Neck + Expressive Big-Eyed Head!
      const neckPivot = new THREE.Group();
      neckPivot.position.set(0, 1.38, -0.36);
      const collarRing = makeSphere(THREE, 0.14, 10, mWhite, false);
      collarRing.scale.set(1.0, 0.55, 1.0);
      neckPivot.add(collarRing);
      const neckTube = makeCurvedTube(THREE, [[0, 0, 0], [0, 0.28, -0.14], [0, 0.62, -0.06], [0, 0.90, -0.14]], 0.068, 12, 8, mSkin, true);
      const head = makeSphere(THREE, 0.125, 11, mSkin, true);
      head.scale.set(0.92, 0.86, 1.24);
      head.position.set(0, 0.94, -0.20);
      const beak = makeTaperedCyl(THREE, 0.014, 0.055, 0.22, 7, mBeak, true);
      beak.rotation.x = -Math.PI * 0.5;
      beak.scale.set(1.25, 1, 0.55);
      beak.position.set(0, 0.91, -0.38);
      addCuteEyes(THREE, neckPivot, 0.118, 1.02, -0.285, 0.056);
      head.scale.multiplyScalar(1.42); head.position.y += 0.03; beak.scale.multiplyScalar(1.38); beak.position.z -= 0.05;
      neckPivot.add(neckTube, head, beak);
      bodyGroup.add(neckPivot);
      parts.neckPivot = neckPivot;

      // Muscular drumsticks + true 2-joint avian legs!
      parts.legL = makeJointedLeg(THREE, { x:-0.19, y:1.05, z:0.04, upperLen:0.46, lowerLen:0.56, topR:0.125, midR:0.055, botR:0.042, matUpper:mSkin, matLower:mSkin, pawMat:mDark, isBird:true });
      parts.legR = makeJointedLeg(THREE, { x: 0.19, y:1.05, z:0.04, upperLen:0.46, lowerLen:0.56, topR:0.125, midR:0.055, botR:0.042, matUpper:mSkin, matLower:mSkin, pawMat:mDark, isBird:true });
      bodyGroup.add(parts.legL.hip, parts.legR.hip);
      return parts;
    }

    /* =======================================================================
       3. HOPPERS: KANGAROO & RABBIT — Sculpted Pear Body + Articulated Z-Legs
       ======================================================================= */
    if (spec.id === 'rabbit' || spec.id === 'kangaroo'){
      const isKanga = (spec.id === 'kangaroo');
      const sc = isKanga ? 1.0 : 0.76;
      const mMain  = mkCoat(THREE, spec.color);
      const mBelly = mkToon(THREE, spec.belly, texToonGrad);
      const mAcc   = mkToon(THREE, spec.accent, texToonGrad);

      // Sculpted organic teardrop/pear body
      const bProf = isKanga
        ? [[0.02,-0.52], [0.16,-0.40], [0.24,-0.16], [0.32,0.12], [0.35,0.34], [0.24,0.52], [0.04,0.60]]
        : [[0.02,-0.46], [0.20,-0.34], [0.29,-0.10], [0.33,0.16], [0.31,0.38], [0.18,0.52], [0.02,0.56]];
      const torso = makeSculptedBody(THREE, bProf, 14, 0.90 * sc, (isKanga ? 1.08 : 0.94) * sc, mMain, true);
      torso.position.set(0, isKanga ? 0.96 : 0.56, 0.04);
      torso.rotation.x = isKanga ? 0.55 : 0.16;
      bodyGroup.add(torso);

      const chestBelly = makeSphere(THREE, 0.25 * sc, 10, mBelly, false);
      chestBelly.scale.set(0.82, 1.25, 0.85);
      chestBelly.position.set(0, isKanga ? 0.94 : 0.50, -0.10 * sc);
      bodyGroup.add(chestBelly);

      // Sculpted Head + Rounded Cheeks + Tapered Expressive Ears!
      const headPivot = new THREE.Group();
      headPivot.position.set(0, isKanga ? 1.50 : 0.78, isKanga ? -0.34 : -0.36);
      const head = makeSphere(THREE, 0.19 * sc, 12, mMain, true);
      head.scale.set(0.92, 0.90, isKanga ? 1.32 : 1.08);
      const muzzle = makeSphere(THREE, 0.12 * sc, 10, mBelly, true);
      muzzle.scale.set(0.88, 0.72, 1.15);
      muzzle.position.set(0, -0.05 * sc, -0.19 * sc);
      const nose = makeSphere(THREE, 0.044 * sc, 8, isKanga ? mDark : mPink, false);
      nose.position.set(0, -0.01 * sc, -0.31 * sc);
      addCuteEyes(THREE, headPivot, 0.125 * sc, 0.045 * sc, -0.12 * sc, 0.044 * sc);
      headPivot.add(head, muzzle, nose);

      const earLen = isKanga ? 0.36 : 0.46;
      const mkSculptEar = (side) => {
        const ep = new THREE.Group();
        ep.position.set(side * 0.095 * sc, 0.14 * sc, 0.02);
        const ear = makeSphere(THREE, 0.068 * sc, 10, mMain, true);
        ear.scale.set(0.85, earLen / (0.13 * sc), 0.42);
        ear.position.y = earLen * 0.48;
        const inner = makeSphere(THREE, 0.045 * sc, 8, isKanga ? mBelly : mPink, false);
        inner.scale.set(0.75, (earLen * 0.78) / (0.09 * sc), 0.30);
        inner.position.set(0, earLen * 0.46, -0.024 * sc);
        ep.add(ear, inner);
        ep.rotation.z = -side * 0.22;
        ep.rotation.x = -0.24;
        return ep;
      };
      parts.earL = mkSculptEar(-1);
      parts.earR = mkSculptEar(1);
      headPivot.add(parts.earL, parts.earR);
      headPivot.scale.setScalar(1.46); headPivot.position.y += 0.10 * sc;
      bodyGroup.add(headPivot);
      parts.headPivot = headPivot;

      // Curved Thick Balancing Tail (Kangaroo) or Fluffy Cotton-Puff Tail (Rabbit)
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, isKanga ? 0.64 : 0.48, isKanga ? 0.36 : 0.38);
      if (isKanga){
        const kTail = makeCurvedTube(THREE, [[0,0,0], [0,-0.16,0.42], [0,-0.22,0.88], [0,-0.08,1.25]], 0.095, 12, 8, mMain, true);
        tailPivot.add(kTail);
      } else {
        const puff = makeSphere(THREE, 0.145, 10, mWhite, true);
        puff.position.set(0, 0.04, 0.08);
        tailPivot.add(puff);
      }
      bodyGroup.add(tailPivot);
      parts.tailPivot = tailPivot;

      // Forepaws + Articulated 2-Joint Springy Hind Jumping Legs!
      const fpY = isKanga ? 1.12 : 0.48;
      const fpZ = isKanga ? -0.26 : -0.26;
      parts.legFL = makeJointedLeg(THREE, { x:-0.15*sc, y:fpY, z:fpZ, upperLen:0.16*sc, lowerLen:0.16*sc, topR:0.055*sc, midR:0.042*sc, botR:0.036*sc, matUpper:mMain, matLower:mMain, pawMat:mAcc });
      parts.legFR = makeJointedLeg(THREE, { x: 0.15*sc, y:fpY, z:fpZ, upperLen:0.16*sc, lowerLen:0.16*sc, topR:0.055*sc, midR:0.042*sc, botR:0.036*sc, matUpper:mMain, matLower:mMain, pawMat:mAcc });
      parts.legRL = makeJointedLeg(THREE, { x:-0.23*sc, y:isKanga ? 0.72 : 0.46, z:0.14, upperLen:(isKanga ? 0.36 : 0.24), lowerLen:(isKanga ? 0.38 : 0.24), topR:0.14*sc, midR:0.075*sc, botR:0.058*sc, matUpper:mMain, matLower:mMain, pawMat:mAcc });
      parts.legRR = makeJointedLeg(THREE, { x: 0.23*sc, y:isKanga ? 0.72 : 0.46, z:0.14, upperLen:(isKanga ? 0.36 : 0.24), lowerLen:(isKanga ? 0.38 : 0.24), topR:0.14*sc, midR:0.075*sc, botR:0.058*sc, matUpper:mMain, matLower:mMain, pawMat:mAcc });
      bodyGroup.add(parts.legFL.hip, parts.legFR.hip, parts.legRL.hip, parts.legRR.hip);
      return parts;
    }

    /* =======================================================================
       4. QUADRUPEDS: CHEETAH, LION, TIGER, GREYHOUND, ELK, BLACKBUCK
       Sculpted Lathe Torso + Painted Coat Texture + 2-Joint Articulated Legs!
       ======================================================================= */
    const isSlim = (spec.id === 'greyhound' || spec.id === 'cheetah' || spec.id === 'blackbuck');
    const isHoofed = (spec.id === 'elk' || spec.id === 'blackbuck');
    const mCoat   = mkCoat(THREE, spec.color);
    const mMain   = mkCoat(THREE, spec.color);
    const mBelly  = mkToon(THREE, spec.belly, texToonGrad);
    const mAccent = mkToon(THREE, spec.accent, texToonGrad);

    const bodyY   = spec.id === 'elk' ? 1.18 : (spec.id === 'blackbuck' ? 1.04 : (spec.id === 'greyhound' ? 0.92 : 0.88));
    const bodySX  = isSlim ? 0.82 : 1.02;
    const bodySY  = isSlim ? 0.88 : 1.02;
    const torsoL  = isHoofed ? 1.06 : 1.04;

    const spinePivotZ = 0.04;
    const frontSpine = new THREE.Group();
    frontSpine.position.set(0, bodyY, spinePivotZ);
    const rearSpine = new THREE.Group();
    rearSpine.position.set(0, bodyY, spinePivotZ);
    bodyGroup.add(frontSpine, rearSpine);
    parts.frontSpine = frontSpine;
    parts.rearSpine  = rearSpine;
    parts.spineBaseZ = spinePivotZ;

    const frontProf = isSlim
      ? [[0.02,-0.16], [0.19,-0.10], [0.22,0.04], [0.27,0.22], [0.31,0.44], [0.23,0.62], [0.02,0.74]]
      : [[0.02,-0.18], [0.25,-0.10], [0.28,0.06], [0.32,0.24], [0.36,0.46], [0.27,0.64], [0.02,0.76]];
    const frontTorso = makeSculptedBody(THREE, frontProf, 16, bodySX, bodySY, mCoat, true);
    frontTorso.scale.z = torsoL;
    frontSpine.add(frontTorso);

    const rearProf = isSlim
      ? [[0.02,-0.68], [0.21,-0.58], [0.27,-0.38], [0.22,-0.14], [0.19,0.06], [0.02,0.16]]
      : [[0.02,-0.70], [0.24,-0.60], [0.33,-0.40], [0.28,-0.14], [0.24,0.06], [0.02,0.18]];
    const rearTorso = makeSculptedBody(THREE, rearProf, 16, bodySX, bodySY, mCoat, true);
    rearTorso.scale.z = torsoL;
    rearSpine.add(rearTorso);

    if (spec.id === 'greyhound'){
      const col = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 16), mkToon(THREE, '#ef4444', texToonGrad));
      col.position.set(0, 0.16, -0.58 - spinePivotZ);
      col.rotation.x = 0.65;
      frontSpine.add(col);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, (isHoofed ? 0.22 : 0.14), -0.56 * torsoL - spinePivotZ);

    const neckLen = isHoofed ? 0.56 : (spec.id === 'greyhound' ? 0.40 : 0.30);
    const neckMat = (spec.id === 'elk') ? mAccent : mMain;
    const neck = makeCurvedTube(
      THREE,
      [[0, -0.02, 0.06], [0, neckLen * 0.45, -0.08], [0, neckLen * 0.90, -0.18]],
      isSlim ? 0.125 : 0.165, 8, 10, neckMat, true
    );
    headPivot.add(neck);

    const hY = neckLen * 0.92;
    const hZ = -0.22;
    const hR = isSlim ? 0.165 : 0.215;

    // Rounded Cranium + Sculpted Tapered Snout (ZERO Box Heads!)
    const cranium = makeSphere(THREE, hR, 12, mMain, true);
    cranium.scale.set(0.96, 0.90, 1.15);
    cranium.position.set(0, hY, hZ);
    const snoutLen = (spec.id === 'greyhound' || isHoofed) ? 0.28 : 0.06;
    const snout = makeSphere(THREE, hR * 0.68, 10, (spec.id === 'blackbuck') ? mMain : mBelly, true);
    snout.scale.set(0.82, 0.68, 1.0 + snoutLen * 2.2);
    snout.position.set(0, hY - hR * 0.24, hZ - hR * 0.92);
    const nose = makeSphere(THREE, hR * 0.24, 8, mDark, false);
    nose.scale.set(1.15, 0.78, 0.85);
    nose.position.set(0, hY - hR * 0.14, hZ - hR * 0.92 - hR * 0.68 * (1.0 + snoutLen * 2.2) * 0.85);
    headPivot.add(cranium, snout, nose);

    // Glossy Cute Eyes + Cheetah Malar Tear Stripes!
    addCuteEyes(THREE, headPivot, hR * 0.74, hY + hR * 0.20, hZ - hR * 0.66, hR * 0.22, spec.id === 'tiger' || spec.id === 'lion' ? '#f59e0b' : '#18181b');
    if (spec.id === 'cheetah'){
      for (const s of [-1, 1]){
        const tear = makeCurvedTube(THREE, [[s*0.09, hY+0.02, hZ-0.14], [s*0.075, hY-0.06, hZ-0.22]], 0.014, 5, 5, mDark, false);
        headPivot.add(tear);
      }
    }

    // Sculpted Curved Ears (with dynamic bounce pivots!)
    const quadEars = [];
    for (const s of [-1, 1]){
      const ep = new THREE.Group();
      ep.position.set(s * hR * 0.76, hY + hR * 0.78, hZ + 0.02);
      ep.rotation.z = -s * (isHoofed ? 0.58 : 0.25);
      const ear = makeSphere(THREE, isHoofed ? 0.085 : 0.068, 8, (spec.id === 'tiger' || spec.id === 'blackbuck') ? mAccent : mMain, true);
      ear.scale.set(isHoofed ? 0.62 : 1.0, isHoofed ? 1.55 : 1.10, isHoofed ? 0.60 : 0.55);
      ear.position.y = 0.04;
      ep.add(ear);
      headPivot.add(ep);
      quadEars.push({ piv:ep, baseZ:-s * (isHoofed ? 0.58 : 0.25), side:s });
    }
    parts.quadEars = quadEars;

    // Species Crown Masterpieces: Lush Lion Mane / Sweeping Elk Antlers / Helical Blackbuck Horns!
    if (spec.id === 'lion'){
      const mMane1 = mkToon(THREE, '#854614', texToonGrad);
      const mMane2 = mkToon(THREE, '#a85a1c', texToonGrad);
      for (let k = 0; k < 14; k++){
        const ang = (k / 14) * Math.PI * 2;
        const tuft = makeSphere(THREE, 0.135, 8, k % 2 === 0 ? mMane1 : mMane2, true);
        tuft.scale.set(0.85, 1.25, 1.10);
        tuft.position.set(Math.cos(ang) * 0.25, hY + Math.sin(ang) * 0.25 - 0.02, hZ + 0.10 + (k % 2) * 0.05);
        tuft.rotation.z = ang - Math.PI * 0.5;
        headPivot.add(tuft);
      }
      // Lush chest mane collar
      const ruff = makeSphere(THREE, 0.28, 10, mMane1, true);
      ruff.scale.set(1.05, 1.15, 0.92);
      ruff.position.set(0, hY - 0.24, hZ + 0.16);
      headPivot.add(ruff);
    } else if (spec.id === 'elk'){
      const mAntler = mkToon(THREE, '#efe4cc', texToonGrad);
      for (const s of [-1, 1]){
        // Grand sweeping curved main beam + 3 curved royal tines!
        headPivot.add(makeCurvedTube(THREE, [
          [s*0.09, hY+0.14, hZ+0.02],
          [s*0.26, hY+0.42, hZ+0.14],
          [s*0.48, hY+0.70, hZ+0.34],
          [s*0.56, hY+0.96, hZ+0.46]
        ], 0.026, 12, 6, mAntler, true));
        headPivot.add(makeCurvedTube(THREE, [[s*0.20, hY+0.34, hZ+0.10], [s*0.24, hY+0.54, hZ-0.12]], 0.018, 6, 5, mAntler, false));
        headPivot.add(makeCurvedTube(THREE, [[s*0.36, hY+0.55, hZ+0.24], [s*0.46, hY+0.82, hZ+0.06]], 0.017, 6, 5, mAntler, false));
        headPivot.add(makeCurvedTube(THREE, [[s*0.50, hY+0.76, hZ+0.38], [s*0.66, hY+0.92, hZ+0.24]], 0.015, 6, 5, mAntler, false));
      }
    } else if (spec.id === 'blackbuck'){
      // Iconic helical corkscrew spiral V-horns!
      const mHorn = mkToon(THREE, '#3d2e24', texToonGrad);
      for (const s of [-1, 1]){
        const hPts = [];
        for (let t = 0; t <= 12; t++){
          const f = t / 12;
          const spAng = f * Math.PI * 5.0;
          const spR = 0.032 * (1 - f * 0.45);
          hPts.push([
            s * (0.06 + f * 0.24) + Math.cos(spAng) * spR,
            hY + 0.14 + f * 0.72,
            hZ + 0.04 + f * 0.36 + Math.sin(spAng) * spR
          ]);
        }
        headPivot.add(makeCurvedTube(THREE, hPts, 0.022, 18, 6, mHorn, true));
      }
    }
    headPivot.scale.setScalar(isHoofed ? 1.24 : 1.40);   // storybook proportion
    frontSpine.add(headPivot);
    parts.headPivot = headPivot;

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.08, 0.62 * torsoL - spinePivotZ);
    if (isHoofed){
      const sTail = makeSphere(THREE, 0.09, 8, mBelly, true);
      sTail.scale.set(0.8, 1.3, 1.1);
      sTail.position.set(0, -0.04, 0.08);
      tailPivot.add(sTail);
    } else {
      const tPts = [[0, 0, 0], [0, -0.14, 0.28], [0, -0.22, 0.58], [0, -0.06, 0.84]];
      const tTube = makeCurvedTube(THREE, tPts, 0.038, 10, 7, mMain, true);
      tailPivot.add(tTube);
      if (spec.id === 'lion'){
        const tuft = makeSphere(THREE, 0.095, 8, mAccent, true);
        tuft.scale.set(0.85, 0.85, 1.35);
        tuft.position.set(0, -0.05, 0.86);
        tailPivot.add(tuft);
      } else if (spec.id === 'cheetah'){
        const tip = makeSphere(THREE, 0.046, 7, mWhite, false);
        tip.position.set(0, -0.06, 0.84);
        tailPivot.add(tip);
      }
    }
    rearSpine.add(tailPivot);
    parts.tailPivot = tailPivot;

    const legX = isSlim ? 0.175 : 0.225;
    const upL  = (bodyY - 0.10) * 0.50;
    const loL  = (bodyY - 0.10) * 0.52;
    const topR = isSlim ? 0.082 : 0.105;
    const midR = isSlim ? 0.048 : 0.064;
    const botR = isSlim ? 0.036 : 0.048;
    const legMat = mMain;
    const pawMat = isHoofed ? mDark : (spec.id === 'tiger' || spec.id === 'cheetah' ? mBelly : mMain);

    parts.legFL = makeJointedLeg(THREE, { x:-legX, y:-0.10, z:-0.42*torsoL - spinePivotZ, upperLen:upL, lowerLen:loL, topR, midR, botR, matUpper:legMat, matLower:legMat, pawMat, isHoof:isHoofed });
    parts.legFR = makeJointedLeg(THREE, { x: legX, y:-0.10, z:-0.42*torsoL - spinePivotZ, upperLen:upL, lowerLen:loL, topR, midR, botR, matUpper:legMat, matLower:legMat, pawMat, isHoof:isHoofed });
    parts.legRL = makeJointedLeg(THREE, { x:-legX, y:-0.10, z: 0.42*torsoL - spinePivotZ, upperLen:upL*1.04, lowerLen:loL*0.98, topR:topR*1.12, midR, botR, matUpper:legMat, matLower:legMat, pawMat, isHoof:isHoofed });
    parts.legRR = makeJointedLeg(THREE, { x: legX, y:-0.10, z: 0.42*torsoL - spinePivotZ, upperLen:upL*1.04, lowerLen:loL*0.98, topR:topR*1.12, midR, botR, matUpper:legMat, matLower:legMat, pawMat, isHoof:isHoofed });
    frontSpine.add(parts.legFL.hip, parts.legFR.hip);
    rearSpine.add(parts.legRL.hip, parts.legRR.hip);

    parts.airTrails = attachAirTrails(THREE, bodyGroup, isSlim ? 0.34 : 0.42, bodyY + 0.08, 0.25, 1.55, '#fef3c7');
    return parts;
  }

  /* =========================================================================
     ANIMATE PLAYABLE / RIVAL 3D ANIMAL (2-SEGMENT SPINE FLEX + DUST + WIND TRAILS!)
     ========================================================================= */
  function animateAnimal3D(mObj, r, dt, grade, curveVal, nowS, isDuelTarget, feverActive){
    const rpm = r.rpm || 0;
    const spd = r.v || 0;
    const targetMove = Math.min(1, spd / 3.2);
    if (mObj.moveSmooth === undefined) mObj.moveSmooth = targetMove;
    mObj.moveSmooth += (targetMove - mObj.moveSmooth) * Math.min(1, dt * 7.5);
    const moving = mObj.moveSmooth;

    const rawSprint = Math.min(1, Math.max(0, (rpm - 55) / 45) + (feverActive ? 0.35 : 0));
    mObj.sprintSmooth = (mObj.sprintSmooth || 0) + (rawSprint - (mObj.sprintSmooth || 0)) * Math.min(1, dt * 5.5);
    const sp = mObj.sprintSmooth * moving;
    const ph = r.phase || 0;
    const loco = mObj.locomotion;
    const idleBreath = Math.sin(nowS * 2.6 + (mObj._idleSeed || (mObj._idleSeed = Math.random() * 6.28)));

    const leanT = Math.max(-0.44, Math.min(0.44, -curveVal * (0.72 + sp * 0.42)));
    mObj.bodyGroup.rotation.z += (leanT - mObj.bodyGroup.rotation.z) * Math.min(1, dt * 7.5);
    mObj.bodyGroup.scale.set(1, 1, 1);

    if (loco === 'fly'){
      // Organic Raptor Figure-8 Wingbeat + Natural Flap-Then-Glide Rhythm!
      const isStoop = (grade <= -1.6 && spd > 8.5) || (spd > 13.5 && rpm < 60);
      const wPh = ph * (1.08 + sp * 0.24);
      // Natural bird rhythm: 3-4 energetic wingbeats followed by a brief soaring glide!
      const glideCycle = Math.sin(nowS * 1.15 + (mObj._idleSeed || 0));
      const glideMix = isStoop ? 1.0 : Math.max(0, Math.min(0.82, (glideCycle - 0.48) * 1.85)) * (1 - sp * 0.55);

      // Asymmetric power downstroke vs tucked recovery upstroke
      const rawFlap = Math.sin(wPh) - 0.22 * Math.sin(2 * wPh);
      const flapAmp = (0.64 + sp * 0.36) * (1 - glideMix * 0.86);
      const flapAngle = isStoop ? (-0.30 + Math.sin(wPh) * 0.04) : (0.12 + rawFlap * flapAmp);
      // Wingtip lags smoothly and folds softly on upstroke to slice through air!
      const upstrokeFold = Math.max(0, Math.cos(wPh)) * (0.68 + sp * 0.22) * (1 - glideMix * 0.82);
      const tipAngle = isStoop ? -0.40 : (Math.sin(wPh - 1.05) * (0.56 + sp * 0.22) * (1 - glideMix * 0.85) - upstrokeFold * 0.35);

      mObj.wingL.rotation.z = -flapAngle;
      mObj.wingR.rotation.z =  flapAngle;
      // Figure-8 forward/back sweep during each wing stroke!
      const sweepY = isStoop ? 0.60 : (0.10 + sp * 0.20 + Math.cos(wPh - 0.35) * 0.24 * moving * (1 - glideMix * 0.75));
      mObj.wingL.rotation.y += ( sweepY - mObj.wingL.rotation.y) * Math.min(1, dt * 9);
      mObj.wingR.rotation.y += (-sweepY - mObj.wingR.rotation.y) * Math.min(1, dt * 9);
      // Subtle wing pitch twist (pronation on downstroke, supination on upstroke)
      const wingTwist = Math.cos(wPh) * 0.22 * (1 - glideMix);
      mObj.wingL.rotation.x = wingTwist;
      mObj.wingR.rotation.x = wingTwist;

      if (mObj.wingTipL && mObj.wingTipR){
        mObj.wingTipL.rotation.z = -tipAngle;
        mObj.wingTipR.rotation.z =  tipAngle;
      }

      const bobY = isStoop
        ? (-0.32 + Math.sin(nowS * 4.5) * 0.05)
        : (-rawFlap * (0.22 + sp * 0.12) * moving * (1 - glideMix * 0.75) + Math.sin(nowS * 2.1) * 0.11);
      mObj.bodyGroup.position.y = (mObj.baseY || 2.08) + bobY;
      mObj.bodyGroup.rotation.x = isStoop ? -0.32 : (rawFlap * (0.09 + sp * 0.04) * moving * (1 - glideMix * 0.7) - sp * 0.07);
      if (mObj.headPivot){
        mObj.headPivot.rotation.x = isStoop ? 0.26 : (-mObj.bodyGroup.rotation.x * 0.72);
        mObj.headPivot.rotation.y = Math.sin(nowS * 1.6 + (mObj._idleSeed || 0)) * 0.12 * (1 - sp * 0.5);
      }
      if (mObj.tailPivot){
        mObj.tailPivot.rotation.x = isStoop ? 0.18 : (-rawFlap * 0.18 * moving + Math.sin(nowS * 2.2) * 0.06);
        mObj.tailPivot.rotation.z = leanT * 0.45;
        mObj.tailPivot.scale.x = isStoop ? 0.64 : (1.06 + glideMix * 0.18 + sp * 0.12);
      }
      if (mObj.shadow){
        const altScale = Math.max(0.55, 1.0 - bobY * 0.28);
        mObj.shadow.scale.set(altScale, altScale, 1);
      }
      if (mObj.airTrails){
        const trAlpha = Math.min(0.32, Math.max(0, (spd - 5.5) / 16) * (isStoop ? 1.15 : 0.70));
        mObj.airTrails.forEach((tr, ti) => {
          tr.visible = trAlpha > 0.05;
          if (tr.visible){
            tr.material.opacity = trAlpha;
            const sgn = ti === 0 ? -1 : 1;
            tr.position.x = sgn * (isStoop ? 0.96 : 1.38 - Math.abs(flapAngle) * 0.25);
            tr.position.y = 0.04 + Math.sin(flapAngle) * 0.68;
            tr.scale.z = 0.85 + sp * 0.75;
          }
        });
      }
    } else if (loco === 'biped'){
      // High-Knee Ostrich Stride + Ankle Flex + Hip Roll + Classic Bird Head-Bob Stabilization!
      const pL = ph * 1.22;
      const pR = pL + Math.PI;
      const strideMult = 1.0 + sp * 0.34;
      const driveBirdLeg = (leg, p) => {
        const s = Math.sin(p), c = Math.cos(p);
        const swingLift = Math.max(0, c);
        leg.hip.rotation.x  = (0.16 + (s + 0.18 * Math.sin(2 * p)) * 0.82 * strideMult) * moving;
        leg.knee.rotation.x = (-0.18 - Math.pow(swingLift, 0.85) * (1.05 + sp * 0.30)) * moving;
        if (leg.foot){
          leg.foot.rotation.x = (swingLift * 0.75 - Math.max(0, -c) * 0.42) * moving;
        }
      };
      driveBirdLeg(mObj.legL, pL);
      driveBirdLeg(mObj.legR, pR);

      const stepLift = Math.pow(Math.abs(Math.sin(pL)), 1.25);
      mObj.bodyGroup.position.y = stepLift * (0.24 + sp * 0.14) * moving + (1 - moving) * idleBreath * 0.02;
      mObj.bodyGroup.rotation.x = (-0.10 - sp * 0.14 + Math.cos(pL * 2) * 0.08) * moving;
      mObj.bodyGroup.rotation.y = Math.sin(pL) * 0.11 * moving;
      mObj.bodyGroup.rotation.z += Math.sin(pL) * 0.075 * moving;
      const sq = 1 + (stepLift * 0.05 - (1 - stepLift) * 0.04) * moving;
      mObj.bodyGroup.scale.set(1 / Math.sqrt(sq), sq, 1);

      if (mObj.neckPivot){
        // Iconic forward-back counter-bobbing neck stabilization!
        mObj.neckPivot.rotation.x = (0.16 * sp + Math.sin(pL * 2 - 0.55) * (0.22 + sp * 0.11)) * moving + (1 - moving) * idleBreath * 0.05;
        mObj.neckPivot.rotation.z = -Math.sin(pL) * 0.09 * moving;
      }
      if (mObj.wingL && mObj.wingR){
        const wL = 0.24 + Math.max(0, Math.sin(pL - 0.4)) * (0.52 + sp * 0.32) * moving;
        const wR = 0.24 + Math.max(0, Math.sin(pR - 0.4)) * (0.52 + sp * 0.32) * moving;
        mObj.wingL.rotation.z = -wL;
        mObj.wingR.rotation.z =  wR;
        mObj.wingL.rotation.y =  (0.18 + sp * 0.20) * moving;
        mObj.wingR.rotation.y = -(0.18 + sp * 0.20) * moving;
      }
    } else if (loco === 'hop'){
      // True 4-Phase Elastic Parabolic Bounding Hop (Crouch -> Launch Extension -> Apex Tuck -> Cushion Landing!)
      const hPh = ph * 0.94;
      const cyc = (((hPh / (Math.PI * 2)) % 1) + 1) % 1;
      // Ground contact crouch (0..0.28), Explosive airborne parabolic arc (0.28..1.0)
      let lift = 0, crouch = 0, launchSlope = 0;
      if (cyc < 0.28){
        const u = cyc / 0.28;
        crouch = Math.sin(u * Math.PI);
        launchSlope = (u - 0.5) * 1.4;
      } else {
        const u = (cyc - 0.28) / 0.72;
        lift = Math.sin(u * Math.PI);
        launchSlope = Math.cos(u * Math.PI);
      }

      const hopHeight = (mObj.animalId === 'kangaroo' ? (0.88 + sp * 0.36) : (0.56 + sp * 0.24)) * moving;
      mObj.bodyGroup.position.y = (lift * hopHeight - crouch * 0.08 * moving) + (1 - moving) * Math.max(0, idleBreath) * 0.015;
      mObj.bodyGroup.rotation.x = (launchSlope * (0.34 + sp * 0.14) - crouch * 0.16) * moving;

      // Expressive Squash & Stretch during crouch & takeoff!
      const sy = 1 + (lift * 0.13 - crouch * 0.14) * moving;
      const sz = 1 + (lift * 0.11 - crouch * 0.07) * moving;
      mObj.bodyGroup.scale.set(1 / Math.sqrt(sy), sy, sz);

      // Articulated 3-joint spring hind legs (Hip + Knee + Foot toe-off extension!)
      const hipAng  = (0.28 + crouch * 0.58 - lift * (0.88 + sp * 0.20) + launchSlope * 0.34) * moving;
      const kneeAng = (-0.52 - crouch * 0.68 + lift * 0.44) * moving;
      const footAng = (-0.25 + launchSlope * 0.62 - crouch * 0.30) * moving;
      mObj.legRL.hip.rotation.x = hipAng;
      mObj.legRR.hip.rotation.x = hipAng;
      mObj.legRL.knee.rotation.x = kneeAng;
      mObj.legRR.knee.rotation.x = kneeAng;
      if (mObj.legRL.foot && mObj.legRR.foot){
        mObj.legRL.foot.rotation.x = footAng;
        mObj.legRR.foot.rotation.x = footAng;
      }

      // Forepaws tuck cleanly at chest during flight, reach slightly before landing
      const fpHip = (-0.42 - lift * 0.52 + crouch * 0.35) * moving;
      mObj.legFL.hip.rotation.x = fpHip;
      mObj.legFR.hip.rotation.x = fpHip;
      mObj.legFL.knee.rotation.x = 0.68;
      mObj.legFR.knee.rotation.x = 0.68;

      if (mObj.headPivot){
        mObj.headPivot.rotation.x = (-mObj.bodyGroup.rotation.x * 0.55) + (1 - moving) * idleBreath * 0.05;
      }
      if (mObj.earL && mObj.earR){
        // Phase-delayed elastic ear flop!
        const earLag = Math.sin(hPh - 0.72);
        const earFlop = -0.22 - (lift * 0.42 + sp * 0.26 - earLag * 0.20) * moving + (1 - moving) * idleBreath * 0.06;
        mObj.earL.rotation.x = earFlop;
        mObj.earR.rotation.x = earFlop * 0.96;
      }
      if (mObj.tailPivot){
        // Kangaroo tail swings powerfully as a dynamic pitch counterbalance!
        mObj.tailPivot.rotation.x = (-launchSlope * 0.48 + crouch * 0.24) * moving + (1 - moving) * idleBreath * 0.06;
        mObj.tailPivot.rotation.y = -curveVal * 0.65;
      }
      if (mObj.shadow){
        const shS = Math.max(0.50, 1.0 - lift * 0.42);
        mObj.shadow.scale.set(shS, shS, 1);
      }
    } else {
      // QUADRUPED BIOMECHANICAL ROTARY GALLOP (3-Joint Legs + Paw/Hoof Flick + Spine Wave + Shoulder/Hip Roll + Head Gyro!)
      const gPh = ph * (1.16 + sp * 0.16);
      const strideMult = 1.0 + sp * 0.36;
      const isCatHound = (mObj.animalId === 'cheetah' || mObj.animalId === 'greyhound' || mObj.animalId === 'lion' || mObj.animalId === 'tiger');
      const flexAmp = (isCatHound ? 0.17 : 0.12) + sp * (isCatHound ? 0.12 : 0.08);   // calmer spine suits the bigger head

      // Asymmetric rotary gallop wave (snappy reach forward + powerful grounded push-off!)
      const gallopWave = (p) => Math.sin(p) + 0.22 * Math.sin(2 * p - 0.55);

      const spineWave = Math.sin(gPh - 0.15);
      const spineFlex = spineWave * flexAmp * moving;
      if (mObj.frontSpine && mObj.rearSpine){
        mObj.frontSpine.rotation.x =  spineFlex * 1.02 - sp * 0.08 + (1 - moving) * idleBreath * 0.018;
        mObj.rearSpine.rotation.x  = -spineFlex * 1.24;
        // Subtle anatomical shoulder & pelvis counter-roll and yaw twist during lead-leg strike!
        const rollTw = Math.cos(gPh) * (isCatHound ? 0.085 : 0.055) * moving;
        const yawTw  = Math.sin(gPh + 0.4) * (isCatHound ? 0.065 : 0.04) * moving;
        mObj.frontSpine.rotation.z =  rollTw;
        mObj.rearSpine.rotation.z  = -rollTw * 0.85;
        mObj.frontSpine.rotation.y =  yawTw;
        mObj.rearSpine.rotation.y  = -yawTw * 0.85;

        // Elastic spine extension (gathered coil -> full airborne suspension stretch!)
        const stretch = spineWave * (0.062 + sp * 0.042) * moving;
        const baseZ = mObj.spineBaseZ || 0.04;
        mObj.frontSpine.position.z = baseZ - stretch;
        mObj.rearSpine.position.z  = baseZ + stretch;
        const sScaleZ = 1 + spineWave * (isCatHound ? 0.065 : 0.035) * moving;
        mObj.frontSpine.scale.set(1, 1 + (1 - sScaleZ) * 0.4, sScaleZ);
        mObj.rearSpine.scale.set(1, 1 + (1 - sScaleZ) * 0.4, sScaleZ);
      }

      // 3-Joint Front Leg (Shoulder + Elbow fold during swing + Wrist/Paw flick!)
      const driveFront = (leg, p) => {
        const w = gallopWave(p);
        const swingPhase = Math.max(0, Math.cos(p - 0.25));
        const pushPhase  = Math.max(0, -Math.cos(p - 0.25));
        leg.hip.rotation.x  = (w * 0.82 * strideMult) * moving;
        leg.knee.rotation.x = (0.10 + Math.pow(swingPhase, 0.82) * (1.12 + sp * 0.30) - pushPhase * 0.14) * moving;
        if (leg.foot){
          leg.foot.rotation.x = (swingPhase * 0.68 - pushPhase * 0.46) * moving;
        }
      };
      // 3-Joint Hind Leg (Hip thrust + Hock bend + Ankle/Hoof snap!)
      const driveRear = (leg, p) => {
        const w = gallopWave(p);
        const foldPhase = Math.max(0, -Math.cos(p + 0.15));
        const kickPhase = Math.max(0,  Math.cos(p + 0.15));
        leg.hip.rotation.x  = (w * 0.88 * strideMult) * moving;
        leg.knee.rotation.x = (-0.18 - Math.pow(foldPhase, 0.85) * (0.98 + sp * 0.28) + kickPhase * 0.16) * moving;
        if (leg.foot){
          leg.foot.rotation.x = (-foldPhase * 0.62 + kickPhase * 0.54) * moving;
        }
      };

      // True Rotary Gallop Lead-Lag Phase Offsets (FL -> FR -> RR -> RL!)
      const leadLag = isCatHound ? 0.52 : 0.62;
      driveFront(mObj.legFL, gPh);
      driveFront(mObj.legFR, gPh + leadLag);
      driveRear(mObj.legRR,  gPh + Math.PI * 0.92);
      driveRear(mObj.legRL,  gPh + Math.PI * 0.92 + leadLag);

      // Suspended Gallop Flight Arc (smooth double-beat bounce!)
      const airLift = Math.pow(Math.max(0, Math.sin(gPh - 0.35)), 1.35) * (0.26 + sp * 0.20) * moving;
      mObj.bodyGroup.position.y = airLift + (1 - moving) * idleBreath * 0.015;
      mObj.bodyGroup.rotation.x = (Math.cos(gPh - 0.15) * (0.14 + sp * 0.07)) * moving;

      // Head Gyro-Stabilization + Sprint Neck Extension + Natural Ear Bounce!
      if (mObj.headPivot){
        const headCounter = (-spineFlex * 0.92 - Math.cos(gPh - 0.15) * 0.11 - sp * 0.18) * moving;
        mObj.headPivot.rotation.x = headCounter + (1 - moving) * idleBreath * 0.04;
        mObj.headPivot.rotation.y = (1 - moving) * Math.sin(nowS * 1.1 + (mObj._idleSeed || 0)) * 0.16 - curveVal * 0.35;
      }
      if (mObj.quadEars){
        const earBounce = Math.sin(gPh * 2 - 0.6) * (0.14 + sp * 0.12) * moving;
        for (const e of mObj.quadEars){
          e.piv.rotation.z = e.baseZ - e.side * earBounce;
          e.piv.rotation.x = -sp * 0.22 - Math.max(0, Math.sin(gPh - 0.5)) * 0.14 * moving;
        }
      }
      if (mObj.tailPivot){
        mObj.tailPivot.rotation.x = (0.12 + Math.sin(gPh - 0.65) * (0.38 + sp * 0.18)) * moving + (1 - moving) * idleBreath * 0.08;
        mObj.tailPivot.rotation.y = (Math.cos(gPh * 0.5) * 0.42 - curveVal * 1.05) * moving + (1 - moving) * Math.sin(nowS * 1.8) * 0.14;
      }
      if (mObj.shadow){
        const shS = Math.max(0.64, 1.0 - airLift * 0.58);
        mObj.shadow.scale.set(shS, shS, 1);
      }
      if (mObj.airTrails){
        const trAlpha = Math.min(0.26, Math.max(0, (rpm - 84) / 40) + (feverActive ? 0.22 : 0));
        mObj.airTrails.forEach(tr => {
          tr.visible = trAlpha > 0.05;
          if (tr.visible){
            tr.material.opacity = trAlpha * (0.75 + Math.sin(nowS * 24) * 0.25);
            tr.scale.z = 0.72 + sp * 0.92;
          }
        });
      }
    }

    if (mObj.dustPuffs){
      const dustIntensity = Math.min(1, Math.max(0, (spd - 2.2) / 10.0));
      const cycleRate = 1.65 + sp * 2.3;
      for (let i = 0; i < mObj.dustPuffs.length; i++){
        const p = mObj.dustPuffs[i];
        if (dustIntensity < 0.06){ p.visible = false; continue; }
        const life = ((nowS * cycleRate) + p.userData.phaseOff) % 1;
        p.visible = true;
        const spread = p.userData.side * (0.22 + life * 0.44);
        p.position.set(spread, 0.08 + life * (0.50 + sp * 0.30), 0.38 + life * (1.70 + sp * 1.15));
        const sc = (0.45 + life * (1.28 + sp * 0.75)) * (0.65 + dustIntensity * 0.55);
        p.scale.set(sc, sc * 0.78, sc * 1.15);
        p.material.opacity = Math.sin(life * Math.PI) * 0.54 * dustIntensity;
      }
    }

    if (mObj.auraRing){
      const showAura = !!((r.me && (rpm >= 95 || feverActive)) || isDuelTarget);
      mObj.auraRing.visible = showAura;
      if (showAura){
        const pulse = 1 + Math.sin(nowS * 15) * 0.14;
        mObj.auraRing.scale.set(pulse, pulse, 1);
        mObj.auraRing.material.color.set(isDuelTarget ? '#f43f5e' : (feverActive ? '#ec4899' : '#22d3ee'));
      }
    }
  }

  /* =========================================================================
     SCULPTED SAVANNA TREES & SPECTATOR WILDLIFE
     (Baobab+Monkey, Acacia+Monkey, Giraffe, Meerkat, Elephant, Rhino, Zebra, Rocks)
     ========================================================================= */
  function createMonkey3D(THREE, texToonGrad){
    const piv = new THREE.Group();
    const mFur  = mkToon(THREE, '#7c4824', texToonGrad);
    const mFace = mkToon(THREE, '#f4caa0', texToonGrad);

    const armUp = makeCurvedTube(THREE, [[0,0,0], [-0.04,-0.32,0.02], [0,-0.62,0]], 0.055, 6, 6, mFur, true);
    const body = makeSphere(THREE, 0.22, 10, mFur, true);
    body.scale.set(0.86, 1.22, 0.86);
    body.position.set(0, -0.84, 0);
    const head = makeSphere(THREE, 0.19, 10, mFur, true);
    head.position.set(0, -0.56, 0.10);
    const face = makeSphere(THREE, 0.13, 9, mFace, false);
    face.scale.set(1.05, 0.88, 0.82);
    face.position.set(0, -0.59, 0.22);
    for (const s of [-1, 1]){
      const ear = makeSphere(THREE, 0.072, 7, mFace, true);
      ear.scale.set(0.75, 0.95, 0.45);
      ear.position.set(s * 0.20, -0.54, 0.09);
      piv.add(ear);
    }
    const waveArm = makeCurvedTube(THREE, [[0.14,-0.74,0.04], [0.34,-0.68,0.12], [0.46,-0.52,0.16]], 0.048, 6, 6, mFur, true);
    const tail = makeCurvedTube(THREE, [[-0.08,-0.98,-0.12], [-0.30,-0.82,-0.22], [-0.26,-0.35,-0.12], [-0.10,-0.02,-0.04]], 0.038, 10, 6, mFur, true);
    for (const s of [-1, 1]){
      const leg = makeCurvedTube(THREE, [[s*0.10,-1.02,0], [s*0.12,-1.24,0.08], [s*0.09,-1.38,0.02]], 0.050, 6, 6, mFur, true);
      piv.add(leg);
    }
    addCuteEyes(THREE, piv, 0.068, -0.53, 0.27, 0.032);
    piv.add(armUp, body, head, face, waveArm, tail);
    return piv;
  }

  function createBaobabTree3D(THREE, texToonGrad, withMonkey){
    const g = new THREE.Group();
    const mBark  = (window.FUNRIDE_TREES && window.FUNRIDE_TREES.barkMaterial) ? window.FUNRIDE_TREES.barkMaterial('#785842') : mkToon(THREE, '#785842', texToonGrad, { roughness:0.88 });
    const mLeaf1 = mkToon(THREE, '#4a9034', texToonGrad);
    const mLeaf2 = mkToon(THREE, '#72b63e', texToonGrad);

    // Gnarled sculpted bottle-shaped Baobab trunk (LatheGeometry!)
    const tProf = [
      [2.10, 0.0], [1.75, 0.9], [1.52, 2.4], [1.46, 4.4], [1.32, 6.2], [0.92, 7.0], [0.10, 7.2]
    ];
    const trunkVecs = tProf.map(p => new THREE.Vector2(p[0], p[1]));
    const tGeo = new THREE.LatheGeometry(new THREE.SplineCurve(trunkVecs).getPoints(24).map(p => p.set(Math.max(0.01, p.x), p.y)), 26);
    const tCnt = tGeo.attributes.position.count, tCol = new Float32Array(tCnt * 3);
    for (let i = 0; i < tCnt; i++){ const y = tGeo.attributes.position.getY(i), s = 0.68 + 0.32 * Math.min(1, y / 6.5); tCol[i*3] = tCol[i*3+1] = tCol[i*3+2] = s; }
    tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
    const trunk = new THREE.Mesh(tGeo, mBark);
    addOutline(THREE, trunk, 1.03, 1.01, 1.03);
    g.add(trunk);

    // v21: L-system limbs and crown on the bottle trunk
    g.add(window.FUNRIDE_TREES.make('baobab', { height:10.8, tint:withMonkey ? '#687d34' : '#586e2e', bark:'#785842', seed:withMonkey ? 6 : 9, width:1.0 }));

    if (withMonkey){
      const lowBr = makeCurvedTube(THREE, [[1.0,5.3,0], [2.4,5.5,0.1], [3.6,5.2,0.2]], 0.18, 7, 6, mkToon(THREE, '#785842', texToonGrad, { roughness:0.88 }), false);
      g.add(lowBr);
      const monkey = createMonkey3D(THREE, texToonGrad);
      monkey.position.set(3.2, 5.2, 0.2);
      monkey.scale.setScalar(1.22);
      g.add(monkey);
      g.userData.monkeyPivot = monkey;
      g.userData.phase = Math.random() * Math.PI * 2;
    }
    g.userData.mirrorOnRight = true;
    return g;
  }

  function createAcaciaTree3D(THREE, texToonGrad, withMonkey){
    const g = new THREE.Group();
    const mBark  = mkToon(THREE, '#6b472e', texToonGrad);
    const mLeaf1 = mkToon(THREE, '#569c34', texToonGrad);
    const mLeaf2 = mkToon(THREE, '#8bc442', texToonGrad);

    g.add(window.FUNRIDE_TREES.make('acacia', { height:7.6, tint:withMonkey ? '#6f8236' : '#5d702e', bark:'#5c422c', seed:withMonkey ? 5 : 12, width:0.95 }));

    if (withMonkey){
      const monkey = createMonkey3D(THREE, texToonGrad);
      monkey.position.set(2.3, 5.85, 0.4);
      monkey.scale.setScalar(1.12);
      g.add(monkey);
      g.userData.monkeyPivot = monkey;
      g.userData.phase = Math.random() * Math.PI * 2;
    }
    g.userData.mirrorOnRight = true;
    return g;
  }

  function createGiraffeSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mCoat   = mkCoat(THREE, '#e8bd72');
    const mGold   = mkToon(THREE, '#f2c66d', texToonGrad);
    const mCream  = mkToon(THREE, '#fbf0cf', texToonGrad);
    const mBelly  = mkToon(THREE, '#f6e2b2', texToonGrad);
    const mMane   = mkToon(THREE, '#5c2d10', texToonGrad);
    const mDark   = mkToon(THREE, '#1e1916', texToonGrad);
    const mEarIn  = mkToon(THREE, '#e8a898', texToonGrad);
    const mChest  = mkToon(THREE, '#8e4a18', texToonGrad);

    // 1. Grounded Contact Shadow
    const sh = makeShadowMesh(THREE, 1.38, null);
    sh.scale.set(0.86, 1.18, 1);
    g.add(sh);

    // 2. Anatomically Sloping Giraffe Torso (Tall Muscular Withers at -Z -> Sloped Lower Croup at +Z!)
    // makeSculptedBody (rotateX(-PI/2)): +y_lathe -> -Z (front chest), -y_lathe -> +Z (rump)
    // Positive X rotation (+0.24) lifts -Z (front shoulders) UP and slopes +Z (rump) DOWN!
    const gProf = [
      [0.02, -1.02], [0.32, -0.90], [0.49, -0.62], [0.54, -0.22],
      [0.62,  0.22], [0.64,  0.56], [0.40,  0.88], [0.02,  1.02]
    ];
    const body = makeSculptedBody(THREE, gProf, 16, 0.86, 1.06, mCoat, true);
    body.position.set(0, 2.46, 0.04);
    body.rotation.x = 0.24;
    g.add(body);

    // Prominent muscular giraffe shoulder withers hump + deep brisket chest + rounded croup
    const withers = makeSphere(THREE, 0.55, 12, mCoat, true);
    withers.scale.set(0.86, 1.12, 1.06);
    withers.position.set(0, 2.74, -0.54);
    const brisket = makeSphere(THREE, 0.43, 10, mBelly, false);
    brisket.scale.set(0.84, 0.96, 1.10);
    brisket.position.set(0, 2.28, -0.64);
    const rump = makeSphere(THREE, 0.48, 12, mCoat, true);
    rump.scale.set(0.88, 0.94, 1.02);
    rump.position.set(0, 2.22, 0.68);
    g.add(withers, brisket, rump);

    // 3. Sculpted 3-Segment Giraffe Legs (Spotted Upper -> Rounded Knee/Hock -> Pale Cream Lower Leg -> Angled Fetlock -> Cloven Hoof!)
    const buildFrontLeg = (side, zShift) => {
      const lg = new THREE.Group();
      const x = side * 0.35;
      const z0 = -0.54 + zShift;
      const shCap = makeSphere(THREE, 0.21, 10, mCoat, true);
      shCap.scale.set(0.82, 1.25, 1.15);
      shCap.position.set(x, 2.38, z0);
      const upper = makeTaperedCyl(THREE, 0.165, 0.095, 1.26, 10, mCoat, true);
      upper.position.set(x, 1.78, z0 - 0.02);
      upper.rotation.x = -0.04;
      const knee = makeSphere(THREE, 0.105, 9, mGold, true);
      knee.scale.set(0.92, 1.15, 1.08);
      knee.position.set(x, 1.16, z0 - 0.05);
      // Iconic slender pale-cream unspotted lower shin (cannon bone)
      const lower = makeTaperedCyl(THREE, 0.078, 0.060, 0.96, 9, mCream, true);
      lower.position.set(x, 0.68, z0 - 0.04);
      const fet = makeSphere(THREE, 0.068, 8, mCream, false);
      fet.position.set(x, 0.22, z0 - 0.03);
      const pastern = makeTaperedCyl(THREE, 0.055, 0.062, 0.16, 8, mCream, true);
      pastern.position.set(x, 0.14, z0 - 0.08);
      pastern.rotation.x = 0.45;
      const hoof = makeTaperedCyl(THREE, 0.074, 0.098, 0.13, 9, mDark, true);
      hoof.scale.set(0.95, 1, 1.25);
      hoof.position.set(x, 0.065, z0 - 0.13);
      lg.add(shCap, upper, knee, lower, fet, pastern, hoof);
      return lg;
    };

    const buildHindLeg = (side, zShift) => {
      const lg = new THREE.Group();
      const x = side * 0.34;
      const z0 = 0.60 + zShift;
      const thigh = makeSphere(THREE, 0.24, 10, mCoat, true);
      thigh.scale.set(0.78, 1.35, 1.20);
      thigh.position.set(x, 2.04, z0);
      const gaskin = makeTaperedCyl(THREE, 0.16, 0.092, 1.06, 10, mCoat, true);
      gaskin.position.set(x, 1.54, z0 + 0.10);
      gaskin.rotation.x = -0.18;
      const hock = makeSphere(THREE, 0.098, 9, mGold, true);
      hock.scale.set(0.88, 1.20, 1.18);
      hock.position.set(x, 1.05, z0 + 0.18);
      const lower = makeTaperedCyl(THREE, 0.075, 0.058, 0.88, 9, mCream, true);
      lower.position.set(x, 0.62, z0 + 0.11);
      lower.rotation.x = 0.15;
      const fet = makeSphere(THREE, 0.065, 8, mCream, false);
      fet.position.set(x, 0.21, z0 + 0.04);
      const pastern = makeTaperedCyl(THREE, 0.052, 0.060, 0.15, 8, mCream, true);
      pastern.position.set(x, 0.14, z0 - 0.01);
      pastern.rotation.x = 0.42;
      const hoof = makeTaperedCyl(THREE, 0.072, 0.095, 0.13, 9, mDark, true);
      hoof.scale.set(0.95, 1, 1.25);
      hoof.position.set(x, 0.065, z0 - 0.06);
      lg.add(thigh, gaskin, hock, lower, fet, pastern, hoof);
      return lg;
    };

    // Slight natural walking/watching stance asymmetry
    g.add(buildFrontLeg(-1, -0.09), buildFrontLeg(1, 0.08));
    g.add(buildHindLeg(-1, 0.07), buildHindLeg(1, -0.07));

    // 4. Dynamic Swishing Giraffe Tail w/ Lush Dark Tuft
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 2.16, 0.98);
    const tailCord = makeTaperedLoftTube(THREE, [[0,0,0], [0,-0.42,0.16], [0,-0.88,0.12], [0,-1.18,0.06]], 0.052, 0.028, 10, 7, mGold, true);
    const tailTuft = makeSphere(THREE, 0.115, 9, mMane, true);
    tailTuft.scale.set(0.78, 1.65, 0.85);
    tailTuft.position.set(0, -1.26, 0.05);
    tailPivot.add(tailCord, tailTuft);
    g.add(tailPivot);

    // 5. Gracefully Curved Tapering Giraffe Neck + Serrated Upright Mane!
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 2.74, -0.60);

    const neckPts = [
      [0,  0.00,  0.04],
      [0,  1.05, -0.26],
      [0,  2.18, -0.50],
      [0,  3.22, -0.70]
    ];
    const neckMesh = makeTaperedLoftTube(THREE, neckPts, 0.39, 0.165, 18, 12, mCoat, true);
    neckPivot.add(neckMesh);

    // Sculpted Serrated Upright Mane Tufts running cleanly along the dorsal (+Z) ridge of the neck!
    const neckCurve = new THREE.CatmullRomCurve3(neckPts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    for (let i = 0; i < 14; i++){
      const t = 0.04 + (i / 13) * 0.90;
      const pt = neckCurve.getPointAt(t);
      const radAtT = 0.39 + (0.165 - 0.39) * Math.pow(t, 0.85);
      const tuft = makeSphere(THREE, 0.095 - t * 0.025, 7, i % 2 === 0 ? mMane : mChest, true);
      tuft.scale.set(0.45, 1.35, 1.25);
      tuft.position.set(0, pt.y + 0.04, pt.z + radAtT * 0.96);
      tuft.rotation.x = 0.25;
      neckPivot.add(tuft);
    }

    // 6. Independently Animated High-Detail Sculpted Giraffe Head!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 3.22, -0.72);

    // Elongated sculpted tapering giraffe head (+y_lathe -> -Z front snout, -y_lathe -> +Z back cranium!)
    const hProf = [
      [0.02, -0.24], [0.15, -0.20], [0.23, -0.06], [0.24,  0.10],
      [0.17,  0.28], [0.13,  0.46], [0.10,  0.60], [0.02,  0.65]
    ];
    const skull = makeSculptedBody(THREE, hProf, 14, 0.86, 0.88, mGold, true);
    skull.position.set(0, 0.04, -0.02);
    skull.rotation.x = -0.16; // Gentle natural downward gaze toward the road!
    headPivot.add(skull);

    // Warm chestnut forehead spot & classic giraffe median forehead bump
    const foreBump = makeSphere(THREE, 0.092, 9, mChest, false);
    foreBump.scale.set(0.85, 0.72, 1.25);
    foreBump.position.set(0, 0.17, -0.20);
    headPivot.add(foreBump);

    // Velvety pale-cream sculpted muzzle, chin & dark nostrils!
    const muzzle = makeSphere(THREE, 0.135, 11, mCream, true);
    muzzle.scale.set(0.88, 0.80, 1.24);
    muzzle.position.set(0, -0.06, -0.60);
    const lowerJaw = makeSphere(THREE, 0.100, 9, mCream, true);
    lowerJaw.scale.set(0.76, 0.54, 1.32);
    lowerJaw.position.set(0, -0.14, -0.50);
    for (const s of [-1, 1]){
      const nostril = makeSphere(THREE, 0.026, 6, mDark, false);
      nostril.scale.set(0.75, 0.55, 1.35);
      nostril.position.set(s * 0.064, -0.02, -0.73);
      headPivot.add(nostril);
    }
    headPivot.add(muzzle, lowerJaw);

    // Iconic Twin Skin-Covered Ossicones (Horns) with Fluffy Dark Hair Tufts!
    for (const s of [-1, 1]){
      const oss = makeTaperedLoftTube(THREE, [[s*0.095, 0.18, -0.02], [s*0.115, 0.34, 0.01], [s*0.125, 0.48, 0.03]], 0.044, 0.032, 6, 7, mGold, true);
      const tuftMain = makeSphere(THREE, 0.064, 8, mMane, true);
      tuftMain.scale.set(1.0, 1.18, 1.0);
      tuftMain.position.set(s * 0.128, 0.51, 0.035);
      headPivot.add(oss, tuftMain);
    }

    // Sculpted Leaf-Shaped Cupped Ears (with independent ear-twitch pivots!)
    const mkGiraffeEar = (side) => {
      const ep = new THREE.Group();
      ep.position.set(side * 0.20, 0.15, 0.06);
      const outer = makeSphere(THREE, 0.10, 9, mGold, true);
      outer.scale.set(2.15, 0.62, 0.48);
      outer.position.set(side * 0.16, 0.04, 0.02);
      const inner = makeSphere(THREE, 0.068, 7, mEarIn, false);
      inner.scale.set(1.75, 0.42, 0.28);
      inner.position.set(side * 0.16, 0.04, -0.015);
      ep.add(outer, inner);
      ep.rotation.z = side * 0.22;
      ep.rotation.y = -side * 0.18;
      return ep;
    };
    const earL = mkGiraffeEar(-1);
    const earR = mkGiraffeEar(1);
    headPivot.add(earL, earR);

    // Expressive Large Warm Giraffe Eyes + Dark Eyelash Arch!
    addCuteEyes(THREE, headPivot, 0.175, 0.09, -0.25, 0.062, '#3b1d0a');
    for (const s of [-1, 1]){
      const lash = makeCurvedTube(THREE, [[s*0.16, 0.145, -0.22], [s*0.185, 0.15, -0.26], [s*0.17, 0.135, -0.30]], 0.014, 5, 5, mDark, false);
      headPivot.add(lash);
    }

    neckPivot.add(headPivot);
    g.add(neckPivot);

    g.userData.neckPivot = neckPivot;
    g.userData.headPivot = headPivot;
    g.userData.earL = earL;
    g.userData.earR = earR;
    g.userData.tailPivot = tailPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createMeerkatGroup3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mMound = mkToon(THREE, '#c86a34', texToonGrad);
    const mRock2 = mkToon(THREE, '#a85224', texToonGrad);
    const mBody  = mkCoat(THREE, '#c98f58');
    const mFur   = mkToon(THREE, '#d9a46c', texToonGrad);
    const mBelly = mkToon(THREE, '#fef3c7', texToonGrad);
    const mMask  = mkToon(THREE, '#261d16', texToonGrad);

    // Sculpted organic red savanna termite mound!
    const mProf = [[1.40,0], [1.18,0.36], [0.85,0.68], [0.64,0.82], [0.05,0.88]];
    const mound = new THREE.Mesh(new THREE.LatheGeometry(mProf.map(p => new THREE.Vector2(p[0], p[1])), 28), mMound);
    addOutline(THREE, mound, 1.03, 1.02, 1.03);
    const sideBump = makeSphere(THREE, 0.62, 9, mRock2, true);
    sideBump.scale.set(1.2, 0.65, 1.0);
    sideBump.position.set(0.75, 0.25, 0.35);
    g.add(mound, sideBump);

    const heads = [];
    const poses = [
      { x: 0.00, y:0.84, z: 0.00, sc:1.18 },
      { x:-0.60, y:0.54, z: 0.28, sc:0.96 },
      { x: 0.62, y:0.50, z:-0.18, sc:0.94 }
    ];
    poses.forEach(p => {
      const mk = new THREE.Group();
      mk.position.set(p.x, p.y, p.z);
      mk.scale.setScalar(p.sc);
      // Plump upright pear-shaped meerkat body
      const bProf = [[0.02,0.0], [0.20,0.12], [0.21,0.32], [0.16,0.52], [0.11,0.68], [0.02,0.72]];
      const body = new THREE.Mesh(new THREE.LatheGeometry(bProf.map(v => new THREE.Vector2(v[0], v[1])), 12), mBody);
      addOutline(THREE, body, 1.07, 1.03, 1.07);
      const tail = makeCurvedTube(THREE, [[0,0.12,-0.16], [0,0.04,-0.38], [0,0.02,-0.52]], 0.036, 7, 6, mFur, true);
      // Cute tucked front paws resting on belly
      for (const s of [-1, 1]){
        const arm = makeCurvedTube(THREE, [[s*0.14,0.52,0.04], [s*0.13,0.42,0.16], [s*0.07,0.40,0.18]], 0.036, 5, 6, mFur, false);
        mk.add(arm);
      }
      // Expressive swiveling lookout head with dark bandit eye-patches!
      const hPv = new THREE.Group();
      hPv.position.set(0, 0.74, 0.02);
      const head = makeSphere(THREE, 0.165, 11, mFur, true);
      head.scale.set(1.06, 0.88, 0.96);
      const snout = makeSphere(THREE, 0.085, 8, mBelly, false);
      snout.scale.set(0.85, 0.72, 1.25);
      snout.position.set(0, -0.02, 0.14);
      const nose = makeSphere(THREE, 0.032, 6, mMask, false);
      nose.position.set(0, -0.01, 0.23);
      for (const s of [-1, 1]){
        const patch = makeSphere(THREE, 0.056, 7, mMask, false);
        patch.scale.set(1.15, 0.90, 0.65);
        patch.position.set(s * 0.078, 0.02, 0.13);
        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), new THREE.MeshBasicMaterial({ color:'#ffffff' }));
        glint.position.set(s * 0.082, 0.035, 0.175);
        const ear = makeSphere(THREE, 0.048, 6, mMask, false);
        ear.position.set(s * 0.155, 0.04, -0.01);
        hPv.add(patch, glint, ear);
      }
      hPv.add(head, snout, nose);
      mk.add(body, tail, hPv);
      g.add(mk);
      heads.push(hPv);
    });
    g.userData.meerkatHeads = heads;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoadPosZ = true;
    return g;
  }

  function createElephantSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mSkin  = mkCoat(THREE, '#8a90a0');
    const mGray  = mkToon(THREE, '#7b8492', texToonGrad);
    const mEarIn = mkToon(THREE, '#a89296', texToonGrad);
    const mIvory = mkToon(THREE, '#fff9e6', texToonGrad);
    const mNail  = mkToon(THREE, '#d6d3cb', texToonGrad);

    // Massive sculpted African elephant torso (LatheGeometry with sloped back!)
    const eProf = [[0.05,-1.72], [0.95,-1.42], [1.42,-0.75], [1.46,0.10], [1.34,0.92], [0.94,1.52], [0.05,1.76]];
    const body = makeSculptedBody(THREE, eProf, 14, 0.94, 0.98, mSkin, true);
    body.position.set(0, 2.24, 0);
    g.add(body);

    // 4 thick sturdy pillar legs with subtle toenails
    for (const sx of [-0.68, 0.68]){
      for (const sz of [-0.90, 0.90]){
        const leg = makeTaperedCyl(THREE, 0.38, 0.34, 1.85, 10, mGray, true);
        leg.position.set(sx, 0.92, sz);
        const foot = makeTaperedCyl(THREE, 0.34, 0.40, 0.24, 10, mGray, true);
        foot.position.set(sx, 0.12, sz);
        for (const nx of [-0.14, 0, 0.14]){
          const nail = makeSphere(THREE, 0.065, 6, mNail, false);
          nail.position.set(sx + nx, 0.07, sz - 0.36);
          g.add(nail);
        }
        g.add(leg, foot);
      }
    }

    // Domed Sculpted African Elephant Head
    const head = makeSphere(THREE, 0.96, 12, mSkin, true);
    head.scale.set(0.95, 1.06, 1.05);
    head.position.set(0, 2.62, -1.72);
    g.add(head);

    // Iconic Fan-Shaped Curved African Elephant Ears (ExtrudeGeometry!)
    const mkEleEar = (side) => {
      const pv = new THREE.Group();
      pv.position.set(side * 0.76, 2.75, -1.52);
      const s = new THREE.Shape();
      s.moveTo(0, 0.52);
      s.quadraticCurveTo(side * 0.85, 0.72, side * 1.15, 0.15);
      s.quadraticCurveTo(side * 1.05, -0.68, side * 0.32, -0.88);
      s.quadraticCurveTo(0, -0.65, 0, 0.52);
      const eGeo = new THREE.ExtrudeGeometry(s, { depth:0.10, bevelEnabled:true, bevelThickness:0.03, bevelSize:0.03, bevelSegments:2 });
      const ear = new THREE.Mesh(eGeo, mGray);
      ear.rotation.y = side * 0.35;
      addOutline(THREE, ear, 1.04, 1.04, 1.12);
      const inner = new THREE.Mesh(eGeo, mEarIn);
      inner.scale.set(0.75, 0.75, 0.55);
      inner.position.set(side * 0.08, -0.04, -0.03);
      inner.rotation.y = side * 0.35;
      pv.add(ear, inner);
      return pv;
    };
    const earL = mkEleEar(-1), earR = mkEleEar(1);
    g.add(earL, earR);

    // Gracefully Sweeping Curved Ivory Tusks (TubeGeometry!)
    for (const s of [-1, 1]){
      const tusk = makeCurvedTube(THREE, [
        [s*0.36, 2.15, -2.30],
        [s*0.48, 1.88, -2.85],
        [s*0.44, 2.02, -3.42]
      ], 0.095, 10, 7, mIvory, true);
      g.add(tusk);
    }

    // Smooth S-Curved Swaying Elephant Trunk (TubeGeometry!)
    const trunkPivot = new THREE.Group();
    trunkPivot.position.set(0, 2.38, -2.46);
    const trunk = makeCurvedTube(THREE, [
      [0,  0.00,  0.00],
      [0, -0.65, -0.22],
      [0, -1.35, -0.18],
      [0, -1.68, -0.52]
    ], 0.18, 14, 9, mSkin, true);
    trunkPivot.add(trunk);
    g.add(trunkPivot);

    // Tail
    g.add(makeCurvedTube(THREE, [[0,2.20,1.65], [0,1.60,1.86], [0,1.15,1.82]], 0.055, 7, 6, mGray, false));

    addCuteEyes(THREE, g, 0.64, 2.74, -2.38, 0.088);
    g.userData.earL = earL;
    g.userData.earR = earR;
    g.userData.trunkPivot = trunkPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createRhinoSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mArmor = mkToon(THREE, '#6b7280', texToonGrad);
    const mPlate = mkToon(THREE, '#525b68', texToonGrad);
    const mHorn  = mkToon(THREE, '#e7e2d6', texToonGrad);

    // Heavy sculpted armored Rhino barrel torso + shoulder hump
    const rProf = [[0.04,-1.28], [0.68,-1.04], [0.84,-0.48], [0.76,0.16], [0.78,0.74], [0.56,1.14], [0.04,1.28]];
    const body = makeSculptedBody(THREE, rProf, 14, 0.88, 0.94, mArmor, true);
    body.position.set(0, 1.44, 0);
    // Rounded sculpted armored shoulder & hip plates
    const hump = makeSphere(THREE, 0.72, 10, mPlate, true);
    hump.scale.set(1.04, 1.02, 0.72);
    hump.position.set(0, 1.54, -0.54);
    const hipArmor = makeSphere(THREE, 0.68, 10, mPlate, true);
    hipArmor.scale.set(1.04, 0.96, 0.70);
    hipArmor.position.set(0, 1.44, 0.64);
    g.add(body, hump, hipArmor);

    for (const sx of [-0.46, 0.46]){
      for (const sz of [-0.76, 0.76]){
        const leg = makeTaperedCyl(THREE, 0.25, 0.23, 1.02, 9, mArmor, true);
        leg.position.set(sx, 0.51, sz);
        g.add(leg);
      }
    }

    // Sculpted Heavy Rhino Head + Sweeping Curved Twin Horns (TubeGeometry!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.38, -1.24);
    const head = makeSphere(THREE, 0.46, 11, mArmor, true);
    head.scale.set(0.88, 0.86, 1.38);
    head.position.set(0, -0.05, -0.38);
    const snout = makeSphere(THREE, 0.34, 10, mPlate, true);
    snout.scale.set(0.88, 0.78, 1.15);
    snout.position.set(0, -0.14, -0.82);

    const hornBig = makeCurvedTube(THREE, [[0,0.06,-0.92], [0,0.44,-1.02], [0,0.82,-0.88]], 0.105, 10, 8, mHorn, true);
    const hornSm  = makeCurvedTube(THREE, [[0,0.14,-0.52], [0,0.40,-0.56], [0,0.56,-0.48]], 0.068, 7, 7, mHorn, true);
    for (const s of [-1, 1]){
      const ear = makeSphere(THREE, 0.11, 8, mPlate, true);
      ear.scale.set(0.55, 1.45, 0.85);
      ear.position.set(s * 0.34, 0.32, -0.10);
      ear.rotation.z = -s * 0.28;
      headPivot.add(ear);
    }
    addCuteEyes(THREE, headPivot, 0.36, 0.04, -0.52, 0.056);
    headPivot.add(head, snout, hornBig, hornSm);
    g.add(headPivot);

    g.userData.headPivot = headPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createZebraSpectator3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const mCoat  = mkCoat(THREE, '#f0ece2');
    const mBlack = mkToon(THREE, '#18181b', texToonGrad);

    // Athletic sculpted equine body wrapped in wavy zebra stripes!
    const zProf = [[0.02,-0.88], [0.36,-0.68], [0.44,-0.24], [0.40,0.20], [0.44,0.62], [0.28,0.84], [0.02,0.92]];
    const body = makeSculptedBody(THREE, zProf, 14, 0.88, 0.96, mCoat, true);
    body.position.set(0, 1.38, 0);
    g.add(body);

    for (const sx of [-0.26, 0.26]){
      for (const sz of [-0.56, 0.56]){
        const leg = makeTaperedCyl(THREE, 0.105, 0.068, 1.24, 8, mCoat, true);
        leg.position.set(sx, 0.62, sz);
        const hf = makeTaperedCyl(THREE, 0.072, 0.088, 0.13, 8, mBlack, true);
        hf.position.set(sx, 0.065, sz);
        g.add(leg, hf);
      }
    }

    // Curved arched neck + upright striped mane + sculpted equine head
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.54, -0.68);
    const neck = makeCurvedTube(THREE, [[0,0,0.06], [0,0.34,-0.12], [0,0.66,-0.26]], 0.19, 8, 9, mCoat, true);
    const mane = makeCurvedTube(THREE, [[0,0.08,0.22], [0,0.42,0.04], [0,0.74,-0.10]], 0.065, 8, 6, mBlack, false);
    const head = makeSphere(THREE, 0.20, 11, mCoat, true);
    head.scale.set(0.84, 0.88, 1.48);
    head.position.set(0, 0.68, -0.44);
    const muzzle = makeSphere(THREE, 0.13, 9, mBlack, true);
    muzzle.scale.set(0.88, 0.80, 1.15);
    muzzle.position.set(0, 0.60, -0.74);
    for (const s of [-1, 1]){
      const ear = makeSphere(THREE, 0.075, 7, mCoat, true);
      ear.scale.set(0.55, 1.55, 0.72);
      ear.position.set(s * 0.14, 0.88, -0.34);
      neckPivot.add(ear);
    }
    addCuteEyes(THREE, neckPivot, 0.155, 0.72, -0.52, 0.046);
    neckPivot.add(neck, mane, head, muzzle);
    g.add(neckPivot);

    // Tail
    g.add(makeCurvedTube(THREE, [[0,1.38,0.88], [0,1.02,1.04], [0,0.74,1.00]], 0.042, 7, 6, mBlack, false));

    g.userData.neckPivot = neckPivot;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.faceRoad = true;
    return g;
  }

  function createSavannaRock3D(THREE, texToonGrad){
    const g = new THREE.Group();
    const GFX = window.FUNRIDE_GFX;
    const mRock1 = mkToon(THREE, '#9c6342', texToonGrad, { roughness:0.88, normalMap: GFX ? GFX.grainNormalTex : null, normalScale: new THREE.Vector2(1.4, 1.4) });
    const mRock2 = mkToon(THREE, '#7c4c32', texToonGrad, { roughness:0.90, normalMap: GFX ? GFX.grainNormalTex : null, normalScale: new THREE.Vector2(1.4, 1.4) });
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), mRock1);
    r1.scale.set(1.42, 0.68, 1.18); r1.position.set(0, 0.95, 0); r1.rotation.y = 0.4;
    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.40, 1), mRock2);
    r2.scale.set(1.15, 0.78, 1.05); r2.position.set(1.6, 0.62, 0.8);
    const r3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), mRock2);
    r3.scale.set(1.25, 0.55, 1.10); r3.position.set(-1.5, 0.42, -0.7);
    g.add(r1, r2, r3);
    return g;
  }

  function animateSavannaProps(propPools, nowS){
    const swingMonkeys = (arr) => {
      if (!arr) return;
      for (const m of arr){
        if (!m.visible || !m.userData.monkeyPivot) continue;
        const ph = m.userData.phase || 0;
        m.userData.monkeyPivot.rotation.z = Math.sin(nowS * 2.8 + ph) * 0.28;
        m.userData.monkeyPivot.rotation.y = Math.sin(nowS * 1.4 + ph) * 0.20;
      }
    };
    swingMonkeys(propPools.savBaobab);
    swingMonkeys(propPools.savAcacia);

    if (propPools.savMeerkat){
      for (const m of propPools.savMeerkat){
        if (!m.visible || !m.userData.meerkatHeads) continue;
        const ph = m.userData.phase || 0;
        m.userData.meerkatHeads.forEach((h, idx) => {
          h.rotation.y = Math.sin(nowS * (2.2 + idx * 0.5) + ph + idx * 1.7) * 0.68;
        });
      }
    }
    if (propPools.savGiraffe){
      for (const m of propPools.savGiraffe){
        if (!m.visible || !m.userData.neckPivot) continue;
        const ph = m.userData.phase || 0;
        const neckPitch = Math.sin(nowS * 1.25 + ph) * 0.09;
        const neckYaw   = Math.sin(nowS * 0.85 + ph) * 0.18;
        m.userData.neckPivot.rotation.x = neckPitch;
        m.userData.neckPivot.rotation.y = neckYaw;
        if (m.userData.headPivot){
          // Counter-stabilized curious head gaze looking down at passing animals!
          m.userData.headPivot.rotation.x = -neckPitch * 0.55 + Math.sin(nowS * 2.1 + ph) * 0.08;
          m.userData.headPivot.rotation.y = Math.sin(nowS * 1.4 + ph * 1.3) * 0.22;
          m.userData.headPivot.rotation.z = Math.sin(nowS * 1.1 + ph) * 0.06;
        }
        if (m.userData.earL && m.userData.earR){
          const flick = Math.pow(Math.max(0, Math.sin(nowS * 2.4 + ph * 2.0)), 6) * 0.35;
          m.userData.earL.rotation.z = -0.22 - flick;
          m.userData.earR.rotation.z =  0.22 + flick * 0.7;
        }
        if (m.userData.tailPivot){
          m.userData.tailPivot.rotation.z = Math.sin(nowS * 2.6 + ph) * 0.24;
        }
      }
    }
    if (propPools.savElephant){
      for (const m of propPools.savElephant){
        if (!m.visible) continue;
        const ph = m.userData.phase || 0;
        const flap = Math.sin(nowS * 2.6 + ph) * 0.24;
        if (m.userData.earL) m.userData.earL.rotation.y =  flap;
        if (m.userData.earR) m.userData.earR.rotation.y = -flap;
        if (m.userData.trunkPivot) m.userData.trunkPivot.rotation.x = Math.sin(nowS * 1.8 + ph) * 0.26;
      }
    }
    if (propPools.savRhino){
      for (const m of propPools.savRhino){
        if (!m.visible || !m.userData.headPivot) continue;
        m.userData.headPivot.rotation.x = Math.sin(nowS * 1.5 + (m.userData.phase || 0)) * 0.09;
      }
    }
    if (propPools.savZebra){
      for (const m of propPools.savZebra){
        if (!m.visible || !m.userData.neckPivot) continue;
        m.userData.neckPivot.rotation.x = Math.sin(nowS * 2.0 + (m.userData.phase || 0)) * 0.12;
      }
    }
  }

  /* v21: each species is sculpted once into a single skinned body, then shared */
  const PATTERN_OF = { cheetah:'cheetah', tiger:'tiger', falcon:'feather', ostrich:'feather' };
  function createAnimalMesh3D(animalId, THREE, texToonGrad, texShadow){
    const spec = getAnimalById(animalId);
    return window.FUNRIDE_ACTOR.instance('animal_ngr_' + spec.id, () => {
      const parts = sculptAnimal(spec.id, THREE, texToonGrad, texShadow);
      if (parts.dustPuffs){ parts.dustPuffs.forEach(p => p.parent.remove(p)); parts.dustPuffs = null; }
      if (parts.baseY) parts.bodyGroup.position.y = parts.baseY;
      const small = spec.id === 'rabbit';
      window.FUNRIDE_ACTOR.fuse(parts.root, parts, {
        pattern: PATTERN_OF[spec.id] || 'fur', h: small ? 0.018 : 0.023, k: small ? 0.06 : 0.085, sigma: 0.04, minR: 0.036, sss: 0.42
      });
      return window.FUNRIDE_BATCH.compact(parts.root);
    });
  }
  const fused = (fn, o) => (THREE, g, x) => { const m = fn(THREE, g, x); window.FUNRIDE_ACTOR.fuse(m, null, o); return m; };

  window.FUNRIDE_ANIMALS = {
    ANIMAL_ROSTER,
    ANIMAL_MAP,
    getAnimalById,
    getTerrainBonus,
    createAnimalMesh3D,
    animateAnimal3D,
    createBaobabTree3D,
    createAcaciaTree3D,
    createGiraffeSpectator3D: fused(createGiraffeSpectator3D, { pattern:'giraffe', h:0.060, k:0.16, sigma:0.10, minR:0.04, aoScale:1.8 }),
    createMeerkatGroup3D: fused(createMeerkatGroup3D, { pattern:'fur', h:0.036, k:0.09, sigma:0.04, minR:0.03, rigid:(m, r) => r > 0.38 }),
    createElephantSpectator3D: fused(createElephantSpectator3D, { pattern:'hide', h:0.065, k:0.30, sigma:0.14, minR:0.05, aoScale:2.4 }),
    createRhinoSpectator3D: fused(createRhinoSpectator3D, { pattern:'hide', h:0.05, k:0.20, sigma:0.10, minR:0.05, aoScale:2.0 }),
    createZebraSpectator3D: fused(createZebraSpectator3D, { pattern:'zebra', h:0.044, k:0.12, sigma:0.06, minR:0.04, aoScale:1.4 }),
    createSavannaRock3D,
    animateSavannaProps
  };
})();
