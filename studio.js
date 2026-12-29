/* =========================================================================
   FUN-RIDE 3D (펀라) — Image-Extender Studio Asset Loader (studio.js v12)
   - Direct Import for Image-Extender Exports & Standalone Transparent PNGs:
     * Parallax Studio ZIP (parallax.json + sky.png / far.png / mid.png / near.png)
     * Props Studio ZIP (manifest.json + transparent prop PNGs, skips atlas/sheets)
     * Individual PNG Uploads for Sky / Far / Mid / Near + Multi-Select Props
     * Zero-Click Static GitHub Pages Auto-Loader (./assets/studio/<course|env>/)
   - IndexedDB Persistent Storage (Handles Large 3840px~7680px PNGs Effortlessly!)
   - 3D Multi-Layer 360° Curved Parallax Cylinders + Ground-Anchored Cutout Props
   ========================================================================= */
(function(){
  const DB_NAME = 'funride_studio_assets_v1';
  const DB_VER  = 1;
  const STORE   = 'packs';

  const LAYER_ROLES = ['sky', 'far', 'mid', 'near'];
  const ROLE_SPECS = {
    sky:  { radius: 408, height: 218, yOff: 56, defaultSpeed: 0.05, renderOrder: -1.9, opaque: true,  fog: false },
    far:  { radius: 356, height: 170, yOff: 48, defaultSpeed: 0.20, renderOrder: -1.6, opaque: false, fog: false },
    mid:  { radius: 302, height: 134, yOff: 38, defaultSpeed: 0.50, renderOrder: -1.3, opaque: false, fog: true  },
    near: { radius: 248, height: 98,  yOff: 28, defaultSpeed: 0.88, renderOrder: -1.0, opaque: false, fog: true  }
  };
  const SKIP_PROP_FILES = new Set(['props_atlas.png', 'sheet.png', 'sheet_padded.png', 'strip.png', 'atlas.png']);

  let _dbPromise = null;
  let _cachePacks = {};          // scopeKey -> normalized pack object (loaded from IDB)
  let _staticCache = {};         // key -> pack | null (checked via fetch)
  let _staticPending = {};       // key -> Promise
  let _enabled = true;

  /* =========================================================================
     1. INDEXEDDB PERSISTENCE
     ========================================================================= */
  function openDB(){
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined'){
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)){
          db.createObjectStore(STORE, { keyPath: 'scopeKey' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return _dbPromise;
  }

  function makeEmptyPack(scopeKey){
    return {
      scopeKey,
      updatedAt: Date.now(),
      layers: { sky: null, far: null, mid: null, near: null },
      props: [],
      opts: { propScale: 1.0, propDensity: 'normal', bgYOffset: 0 }
    };
  }

  function normalizePack(raw, scopeKey){
    const base = makeEmptyPack(scopeKey || (raw && raw.scopeKey) || 'global');
    if (!raw) return base;
    base.updatedAt = raw.updatedAt || Date.now();
    if (raw.layers){
      for (const r of LAYER_ROLES){
        if (raw.layers[r] && raw.layers[r].dataUrl){
          base.layers[r] = {
            role: r,
            name: raw.layers[r].name || `${r}.png`,
            dataUrl: raw.layers[r].dataUrl,
            width: raw.layers[r].width || 0,
            height: raw.layers[r].height || 0,
            scrollSpeed: typeof raw.layers[r].scrollSpeed === 'number' ? raw.layers[r].scrollSpeed : ROLE_SPECS[r].defaultSpeed
          };
        }
      }
    }
    if (Array.isArray(raw.props)){
      base.props = raw.props.filter(p => p && p.dataUrl).map((p, i) => ({
        id: p.id || `prop_${i}_${Date.now().toString(36)}`,
        name: p.name || `prop_${i + 1}.png`,
        dataUrl: p.dataUrl,
        width: p.width || 256,
        height: p.height || 256
      }));
    }
    if (raw.opts){
      base.opts.propScale = Number(raw.opts.propScale) || 1.0;
      base.opts.propDensity = raw.opts.propDensity || 'normal';
      base.opts.bgYOffset = Number(raw.opts.bgYOffset) || 0;
    }
    return base;
  }

  async function initStorage(){
    const db = await openDB();
    if (!db) return _cachePacks;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => {
          _cachePacks = {};
          for (const item of (req.result || [])){
            if (item && item.scopeKey){
              _cachePacks[item.scopeKey] = normalizePack(item, item.scopeKey);
            }
          }
          resolve(_cachePacks);
        };
        req.onerror = () => resolve(_cachePacks);
      } catch(e){
        resolve(_cachePacks);
      }
    });
  }

  async function savePack(pack){
    const clean = normalizePack(pack, pack.scopeKey);
    clean.updatedAt = Date.now();
    const hasContent = LAYER_ROLES.some(r => !!clean.layers[r]) || clean.props.length > 0;
    if (!hasContent){
      await deletePack(clean.scopeKey);
      return null;
    }
    _cachePacks[clean.scopeKey] = clean;
    invalidateRuntimePack(clean.scopeKey);
    const db = await openDB();
    if (db){
      await new Promise(resolve => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(clean);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch(e){ resolve(); }
      });
    }
    return clean;
  }

  async function deletePack(scopeKey){
    delete _cachePacks[scopeKey];
    invalidateRuntimePack(scopeKey);
    const db = await openDB();
    if (db){
      await new Promise(resolve => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).delete(scopeKey);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch(e){ resolve(); }
      });
    }
  }

  function getPack(scopeKey){
    return _cachePacks[scopeKey] || null;
  }

  function listPacks(){
    return Object.values(_cachePacks).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function isEnabled(){ return _enabled; }
  function setEnabled(v){ _enabled = !!v; if (!_enabled) hideStudioWorld(); return _enabled; }

  /* =========================================================================
     2. PURE-JS ZIP UNPACKER (STORE + DEFLATE-RAW VIA BROWSER STREAM API!)
     ========================================================================= */
  async function inflateRawBytes(u8){
    if (typeof DecompressionStream === 'undefined'){
      throw new Error('이 브라우저는 ZIP 압축 해제(DecompressionStream)를 지원하지 않습니다. 개별 PNG 파일로 올려주세요.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(u8);
    writer.close();
    const res = new Response(ds.readable);
    return new Uint8Array(await res.arrayBuffer());
  }

  async function unzipEntries(arrayBuffer){
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    // Find End of Central Directory (0x06054b50) scanning backward
    let eocd = -1;
    const minOff = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOff; i--){
      if (dv.getUint32(i, true) === 0x06054b50){
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new Error('유효한 ZIP 파일이 아닙니다.');

    const cdCount  = dv.getUint16(eocd + 10, true);
    const cdOffset = dv.getUint32(eocd + 16, true);
    const dec = new TextDecoder('utf-8');
    const out = [];
    let p = cdOffset;

    for (let idx = 0; idx < cdCount; idx++){
      if (p + 46 > bytes.length || dv.getUint32(p, true) !== 0x02014b50) break;
      const method   = dv.getUint16(p + 10, true);
      const compSize = dv.getUint32(p + 20, true);
      const nameLen  = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const cmtLen   = dv.getUint16(p + 32, true);
      const lfhOff   = dv.getUint32(p + 42, true);
      const rawName  = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extraLen + cmtLen;

      if (rawName.endsWith('/') || rawName.startsWith('__MACOSX/')) continue;
      if (lfhOff + 30 > bytes.length || dv.getUint32(lfhOff, true) !== 0x04034b50) continue;
      const lNameLen  = dv.getUint16(lfhOff + 26, true);
      const lExtraLen = dv.getUint16(lfhOff + 28, true);
      const dataStart = lfhOff + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);

      let data = null;
      if (method === 0) data = slice;
      else if (method === 8) data = await inflateRawBytes(slice);
      else continue;

      const base = rawName.split('/').pop();
      out.push({ path: rawName, name: base, lower: base.toLowerCase(), data });
    }
    return out;
  }

  function bytesToDataUrl(u8, mime='image/png'){
    return new Promise((resolve, reject) => {
      const blob = new Blob([u8], { type: mime });
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('이미지 변환 실패'));
      fr.readAsDataURL(blob);
    });
  }

  function fileToDataUrl(file){
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('파일 읽기 실패'));
      fr.readAsDataURL(file);
    });
  }

  function measureImage(dataUrl){
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth || img.width || 512, height: img.naturalHeight || img.height || 512 });
      img.onerror = () => resolve({ width: 512, height: 512 });
      img.src = dataUrl;
    });
  }

  function detectLayerRole(fileName){
    const low = (fileName || '').toLowerCase();
    for (const r of LAYER_ROLES){
      if (low === `${r}.png` || low === `${r}.webp` || low === `${r}.jpg` || low.startsWith(`${r}_`) || low.includes(`_${r}.`) || low.includes(`-${r}.`)){
        return r;
      }
    }
    return null;
  }

  /* =========================================================================
     3. HIGH-LEVEL IMPORTERS (ZIP + INDIVIDUAL PNGS!)
     ========================================================================= */
  async function importZipFile(scopeKey, file){
    const buf = await file.arrayBuffer();
    const entries = await unzipEntries(buf);
    if (!entries.length) throw new Error('ZIP 안에 읽을 수 있는 파일이 없습니다.');

    const pack = normalizePack(getPack(scopeKey), scopeKey);
    const dec = new TextDecoder('utf-8');
    const byLower = new Map(entries.map(e => [e.lower, e]));

    let addedLayers = 0;
    let addedProps  = 0;
    const consumed  = new Set();

    // A. Check Parallax Studio manifest (parallax.json)
    const pJsonEntry = entries.find(e => e.lower === 'parallax.json');
    if (pJsonEntry){
      try {
        const meta = JSON.parse(dec.decode(pJsonEntry.data));
        if (meta && Array.isArray(meta.layers)){
          for (const layer of meta.layers){
            const role = LAYER_ROLES.includes(layer.role) ? layer.role : detectLayerRole(layer.file);
            const imgEnt = layer.file ? byLower.get(String(layer.file).toLowerCase()) : null;
            if (role && imgEnt){
              const mime = imgEnt.lower.endsWith('.webp') ? 'image/webp' : (imgEnt.lower.endsWith('.jpg') || imgEnt.lower.endsWith('.jpeg') ? 'image/jpeg' : 'image/png');
              const dataUrl = await bytesToDataUrl(imgEnt.data, mime);
              const dims = await measureImage(dataUrl);
              pack.layers[role] = {
                role,
                name: imgEnt.name,
                dataUrl,
                width: dims.width,
                height: dims.height,
                scrollSpeed: typeof layer.scrollSpeed === 'number' ? layer.scrollSpeed : ROLE_SPECS[role].defaultSpeed
              };
              consumed.add(imgEnt.lower);
              addedLayers++;
            }
          }
        }
      } catch(e){}
    }

    // B. Check Props Studio manifest (manifest.json)
    const mJsonEntry = entries.find(e => e.lower === 'manifest.json');
    let isPropArchive = false;
    if (mJsonEntry){
      try {
        const meta = JSON.parse(dec.decode(mJsonEntry.data));
        // Props Studio manifest typically lists items/props/sprites
        const list = Array.isArray(meta.props) ? meta.props : (Array.isArray(meta.items) ? meta.items : null);
        if (list && list.length){
          isPropArchive = true;
          for (const item of list){
            const fn = String(item.file || item.fileName || '').toLowerCase();
            const imgEnt = byLower.get(fn) || byLower.get(fn.endsWith('.png') ? fn : `${fn}.png`);
            if (imgEnt && !SKIP_PROP_FILES.has(imgEnt.lower)){
              const dataUrl = await bytesToDataUrl(imgEnt.data, 'image/png');
              const dims = await measureImage(dataUrl);
              pack.props.push({
                id: `p_${Date.now().toString(36)}_${addedProps}_${Math.random().toString(36).slice(2, 6)}`,
                name: item.name || imgEnt.name,
                dataUrl,
                width: dims.width,
                height: dims.height
              });
              consumed.add(imgEnt.lower);
              addedProps++;
            }
          }
        }
      } catch(e){}
    }

    // C. Fallback scan for remaining PNG/WebP images in the ZIP
    const imgEntries = entries.filter(e =>
      !consumed.has(e.lower) &&
      (e.lower.endsWith('.png') || e.lower.endsWith('.webp') || e.lower.endsWith('.jpg') || e.lower.endsWith('.jpeg')) &&
      !SKIP_PROP_FILES.has(e.lower)
    );
    for (const ent of imgEntries){
      const mime = ent.lower.endsWith('.webp') ? 'image/webp' : (ent.lower.endsWith('.jpg') || ent.lower.endsWith('.jpeg') ? 'image/jpeg' : 'image/png');
      const role = !isPropArchive ? detectLayerRole(ent.name) : null;
      const dataUrl = await bytesToDataUrl(ent.data, mime);
      const dims = await measureImage(dataUrl);
      if (role){
        pack.layers[role] = {
          role,
          name: ent.name,
          dataUrl,
          width: dims.width,
          height: dims.height,
          scrollSpeed: ROLE_SPECS[role].defaultSpeed
        };
        addedLayers++;
      } else {
        pack.props.push({
          id: `p_${Date.now().toString(36)}_${addedProps}_${Math.random().toString(36).slice(2, 6)}`,
          name: ent.name,
          dataUrl,
          width: dims.width,
          height: dims.height
        });
        addedProps++;
      }
    }

    if (addedLayers === 0 && addedProps === 0){
      throw new Error('ZIP 안에서 적용할 배경(sky/far/mid/near) 또는 소품 PNG를 찾지 못했습니다.');
    }
    // Cap prop count gently at 32 per pack to keep memory light
    if (pack.props.length > 32) pack.props = pack.props.slice(-32);
    await savePack(pack);
    return { pack, addedLayers, addedProps };
  }

  async function importLayerPng(scopeKey, role, file){
    if (!LAYER_ROLES.includes(role)) throw new Error('지원하지 않는 레이어입니다.');
    const dataUrl = await fileToDataUrl(file);
    const dims = await measureImage(dataUrl);
    const pack = normalizePack(getPack(scopeKey), scopeKey);
    pack.layers[role] = {
      role,
      name: file.name || `${role}.png`,
      dataUrl,
      width: dims.width,
      height: dims.height,
      scrollSpeed: ROLE_SPECS[role].defaultSpeed
    };
    await savePack(pack);
    return pack;
  }

  async function removeLayerPng(scopeKey, role){
    const pack = normalizePack(getPack(scopeKey), scopeKey);
    pack.layers[role] = null;
    await savePack(pack);
    return getPack(scopeKey);
  }

  async function importPropPngs(scopeKey, files){
    const list = Array.from(files || []).filter(f => f && /\.(png|webp)$/i.test(f.name || ''));
    if (!list.length) throw new Error('PNG 또는 WebP 소품 이미지를 선택해 주세요.');
    const pack = normalizePack(getPack(scopeKey), scopeKey);
    let added = 0;
    for (const f of list){
      const dataUrl = await fileToDataUrl(f);
      const dims = await measureImage(dataUrl);
      pack.props.push({
        id: `p_${Date.now().toString(36)}_${added}_${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        dataUrl,
        width: dims.width,
        height: dims.height
      });
      added++;
    }
    if (pack.props.length > 32) pack.props = pack.props.slice(-32);
    await savePack(pack);
    return { pack, added };
  }

  async function removePropPng(scopeKey, propId){
    const pack = normalizePack(getPack(scopeKey), scopeKey);
    pack.props = pack.props.filter(p => p.id !== propId);
    await savePack(pack);
    return getPack(scopeKey);
  }

  async function clearProps(scopeKey){
    const pack = normalizePack(getPack(scopeKey), scopeKey);
    pack.props = [];
    await savePack(pack);
    return getPack(scopeKey);
  }

  async function updatePackOpts(scopeKey, partial){
    const existing = getPack(scopeKey);
    if (!existing) return null;
    const pack = normalizePack(existing, scopeKey);
    Object.assign(pack.opts, partial || {});
    return await savePack(pack);
  }

  /* =========================================================================
     4. STATIC GITHUB PAGES AUTO-LOADER (./assets/studio/<key>/)
     ========================================================================= */
  function probeStaticPack(key){
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(_staticCache, key)) return _staticCache[key];
    if (_staticPending[key]) return null;
    if (typeof location !== 'undefined' && location.protocol === 'file:'){
      _staticCache[key] = null;
      return null;
    }

    const base = `./assets/studio/${encodeURIComponent(key)}`;
    _staticPending[key] = (async () => {
      const pack = makeEmptyPack(`static:${key}`);
      let found = false;

      // 1. Try parallax.json
      try {
        const res = await fetch(`${base}/parallax.json`, { cache: 'no-cache' });
        if (res.ok){
          const meta = await res.json();
          if (meta && Array.isArray(meta.layers)){
            for (const l of meta.layers){
              const role = LAYER_ROLES.includes(l.role) ? l.role : detectLayerRole(l.file);
              if (role && l.file){
                pack.layers[role] = {
                  role,
                  name: l.file,
                  dataUrl: `${base}/${l.file}`,
                  width: l.width || 3840,
                  height: l.height || 1080,
                  scrollSpeed: typeof l.scrollSpeed === 'number' ? l.scrollSpeed : ROLE_SPECS[role].defaultSpeed
                };
                found = true;
              }
            }
          }
        }
      } catch(e){}

      // 2. Try props/manifest.json
      try {
        const res = await fetch(`${base}/props/manifest.json`, { cache: 'no-cache' });
        if (res.ok){
          const meta = await res.json();
          const list = Array.isArray(meta.props) ? meta.props : (Array.isArray(meta.items) ? meta.items : []);
          list.forEach((item, idx) => {
            const fn = item.file || item.fileName;
            if (fn && !SKIP_PROP_FILES.has(String(fn).toLowerCase())){
              pack.props.push({
                id: `sp_${idx}`,
                name: item.name || fn,
                dataUrl: `${base}/props/${fn}`,
                width: item.width || 256,
                height: item.height || 256
              });
              found = true;
            }
          });
        }
      } catch(e){}

      _staticCache[key] = found ? pack : null;
      delete _staticPending[key];
      if (found) invalidateRuntimePack(pack.scopeKey);
    })();
    return null;
  }

  function resolveEffectivePack(courseId, env){
    if (!_enabled) return null;
    if (courseId && _cachePacks[`course:${courseId}`]) return _cachePacks[`course:${courseId}`];
    if (env && _cachePacks[`env:${env}`]) return _cachePacks[`env:${env}`];
    if (_cachePacks['global']) return _cachePacks['global'];
    // Static folder fallback (non-blocking background probe)
    const sCourse = courseId ? probeStaticPack(courseId) : null;
    if (sCourse) return sCourse;
    const sEnv = env ? probeStaticPack(env) : null;
    if (sEnv) return sEnv;
    return null;
  }

  /* =========================================================================
     5. THREE.JS 3D RUNTIME (MULTI-LAYER 360° PARALLAX + ROADSIDE CUTOUT PROPS!)
     ========================================================================= */
  let _stGroup = null;
  let _bgRings = {};           // role -> THREE.Mesh
  let _propPool = [];          // Array of { group, sprite, shadow }
  let _propPoolHQ = null;
  let _runtimeKey = '';
  let _runtimeVer = 0;
  let _runtimeTexPack = null;  // { scopeKey, updatedAt, layers:{role:tex}, props:[{tex, aspect}] }
  let _shadowTex = null;

  function hash1(n){
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function invalidateRuntimePack(scopeKey){
    if (_runtimeTexPack && (!scopeKey || _runtimeTexPack.scopeKey === scopeKey)){
      disposeRuntimeTextures();
    }
  }

  function disposeRuntimeTextures(){
    if (!_runtimeTexPack) return;
    for (const r of LAYER_ROLES){
      const t = _runtimeTexPack.layers[r];
      if (t && t.dispose) t.dispose();
    }
    for (const p of (_runtimeTexPack.props || [])){
      if (p.tex && p.tex.dispose) p.tex.dispose();
    }
    _runtimeTexPack = null;
    _runtimeKey = '';
  }

  function ensureShadowTex(THREE){
    if (_shadowTex) return _shadowTex;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    rg.addColorStop(0, 'rgba(12,18,36,0.52)');
    rg.addColorStop(0.65, 'rgba(12,18,36,0.22)');
    rg.addColorStop(1, 'rgba(12,18,36,0.0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    _shadowTex = new THREE.CanvasTexture(c);
    return _shadowTex;
  }

  function ensureStudioGroup(THREE, scene, highQuality){
    if (_stGroup && _propPoolHQ === highQuality) return _stGroup;
    if (_stGroup){
      scene.remove(_stGroup);
      _stGroup = null;
      _bgRings = {};
      _propPool = [];
    }
    _propPoolHQ = highQuality;
    _stGroup = new THREE.Group();

    // 1. 4 Concentric 360° Curved Parallax Panorama Rings (Sky / Far / Mid / Near)
    for (const role of LAYER_ROLES){
      const spec = ROLE_SPECS[role];
      const geo = new THREE.CylinderGeometry(spec.radius, spec.radius, spec.height, 64, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: !spec.opaque,
        alphaTest: spec.opaque ? 0 : 0.03,
        side: THREE.BackSide,
        fog: spec.fog,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.renderOrder = spec.renderOrder;
      mesh.frustumCulled = false;
      _stGroup.add(mesh);
      _bgRings[role] = mesh;
    }

    // 2. Pool of Upright Ground-Anchored Cutout 3D Billboard Props (Crisp Alpha-Cutout, Zero Sorting Flicker!)
    const poolSize = highQuality ? 36 : 20;
    const shTex = ensureShadowTex(THREE);
    const shGeo = new THREE.PlaneGeometry(3.2, 1.6);
    shGeo.rotateX(-Math.PI / 2);
    const shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.72, depthWrite: false });
    const planeGeo = new THREE.PlaneGeometry(1, 1);
    planeGeo.translate(0, 0.5, 0); // Pivot at exact bottom center (y = 0)!

    for (let i = 0; i < poolSize; i++){
      const g = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({
        color: '#ffffff',
        transparent: false,
        alphaTest: 0.42,
        side: THREE.DoubleSide
      });
      const sprite = new THREE.Mesh(planeGeo, mat);
      const shadow = new THREE.Mesh(shGeo, shMat);
      shadow.position.y = 0.04;
      shadow.userData.noShadow = true;
      g.add(shadow, sprite);
      g.visible = false;
      g.frustumCulled = false;
      _stGroup.add(g);
      _propPool.push({ group: g, sprite, shadow, texIdx: -1 });
    }

    scene.add(_stGroup);
    return _stGroup;
  }

  function loadPackTextures(THREE, pack, renderer){
    const key = `${pack.scopeKey}@${pack.updatedAt}`;
    if (_runtimeKey === key && _runtimeTexPack) return _runtimeTexPack;
    disposeRuntimeTextures();
    _runtimeKey = key;
    const myVer = ++_runtimeVer;
    const aniso = (renderer && renderer.capabilities) ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : 2;
    const loader = new THREE.TextureLoader();

    const rt = {
      scopeKey: pack.scopeKey,
      updatedAt: pack.updatedAt,
      layers: { sky: null, far: null, mid: null, near: null },
      props: []
    };

    for (const role of LAYER_ROLES){
      const l = pack.layers[role];
      if (!l || !l.dataUrl) continue;
      const tex = loader.load(l.dataUrl, loaded => {
        if (myVer !== _runtimeVer) return;
        const img = loaded.image;
        if (img && img.width && img.height){
          const spec = ROLE_SPECS[role];
          const circ = 2 * Math.PI * spec.radius;
          const aspect = img.width / Math.max(1, img.height);
          // Natural horizontal tiling count around 360° cylinder so artwork keeps true proportions!
          const tiles = Math.max(1, Math.round(circ / Math.max(120, spec.height * aspect)));
          loaded.repeat.set(tiles, 1);
          loaded.needsUpdate = true;
        }
      });
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = aniso;
      rt.layers[role] = tex;
    }

    for (const p of (pack.props || [])){
      if (!p || !p.dataUrl) continue;
      const entry = {
        name: p.name,
        aspect: (p.width && p.height) ? (p.width / Math.max(1, p.height)) : 1.0,
        tex: null
      };
      entry.tex = loader.load(p.dataUrl, loaded => {
        if (myVer !== _runtimeVer) return;
        const img = loaded.image;
        if (img && img.width && img.height){
          entry.aspect = img.width / Math.max(1, img.height);
        }
      });
      entry.tex.wrapS = THREE.ClampToEdgeWrapping;
      entry.tex.wrapT = THREE.ClampToEdgeWrapping;
      entry.tex.anisotropy = aniso;
      rt.props.push(entry);
    }

    _runtimeTexPack = rt;
    return rt;
  }

  function updateStudioWorld3D(ctx){
    const {
      THREE, scene, renderer, camera, horizonRing,
      highQuality, env, phase, dt, meD, meV, curCurve, course,
      waterLeft, waterRight, flatSide,
      gLInY, gLOutY, gRInY, gROutY, ROAD_HALF_W, CURB_W, TERRAIN_W,
      sampleSpinePosition
    } = ctx;

    const pack = resolveEffectivePack(course && course.id, env);
    if (!pack){
      hideStudioWorld();
      return { hasBg: false, hasSky: false, hasProps: false };
    }

    const grp = ensureStudioGroup(THREE, scene, highQuality);
    grp.visible = true;
    const rt = loadPackTextures(THREE, pack, renderer);
    const opts = pack.opts || { propScale: 1.0, propDensity: 'normal', bgYOffset: 0 };

    // Time-of-day subtle tinting so Studio illustrated backgrounds blend with Day / Sunset / Night lighting!
    const bgTint = phase === 'night' ? '#6078a8' : (phase === 'sunset' ? '#ffd0a6' : '#ffffff');

    let hasBg = false;
    let hasSky = false;
    for (const role of LAYER_ROLES){
      const ring = _bgRings[role];
      const tex = rt.layers[role];
      const lMeta = pack.layers[role];
      if (ring && tex && lMeta){
        hasBg = true;
        if (role === 'sky') hasSky = true;
        if (ring.material.map !== tex){
          ring.material.map = tex;
          ring.material.needsUpdate = true;
        }
        ring.material.color.set(bgTint);
        ring.visible = true;
        const spec = ROLE_SPECS[role];
        ring.position.set(camera.position.x, camera.position.y + spec.yOff + (opts.bgYOffset || 0), camera.position.z);
        const spd = typeof lMeta.scrollSpeed === 'number' ? lMeta.scrollSpeed : spec.defaultSpeed;
        // Subtle parallax rotation tracking curves & forward speed!
        ring.rotation.y += ((curCurve || 0) * (meV || 0) * dt * 0.0011 * (0.4 + spd)) + (meV || 0) * dt * 0.00018 * spd;
      } else if (ring){
        ring.visible = false;
      }
    }

    // Hide default painted horizonRing whenever custom Studio parallax layers are active!
    if (hasBg && horizonRing) horizonRing.visible = false;

    // Place Roadside Transparent Cutout Props along the live 3D road & heightmap!
    const propList = rt.props || [];
    const hasProps = propList.length > 0;
    if (!hasProps){
      for (const item of _propPool) item.group.visible = false;
    } else {
      const N = _propPool.length;
      const half = Math.floor(N / 2);
      const stepBase = opts.propDensity === 'dense' ? 14 : (opts.propDensity === 'sparse' ? 32 : 21);
      const stepM = highQuality ? stepBase : stepBase * 1.45;
      const baseSlot = Math.floor((meD - 14) / stepM);
      const innerX = ROAD_HALF_W + CURB_W;
      const scaleMul = Math.max(0.4, Math.min(3.0, Number(opts.propScale) || 1.0));
      const hasH = !!(window.FUNRIDE_WORLD && window.FUNRIDE_WORLD.sampleTerrainHeight);
      const isAutumnFarR = (env === 'japan_autumn');

      for (let i = 0; i < half; i++){
        const slot = baseSlot + i;
        const dPos = slot * stepM;
        const inRange = dPos >= meD - 16 && dPos <= meD + 360 && dPos >= 8 && dPos <= ((course && course.len) || 999999);
        const sp = inRange ? sampleSpinePosition(Math.max(meD - 22, Math.min(meD + 440, dPos))) : null;
        const cosY = sp ? Math.cos(sp.yaw) : 1, sinY = sp ? Math.sin(sp.yaw) : 0;

        for (let sIdx = 0; sIdx < 2; sIdx++){
          const poolIdx = i * 2 + sIdx;
          const item = _propPool[poolIdx];
          if (!item) continue;
          const isLeft = (sIdx === 0);
          let ok = inRange;
          if (isLeft && waterLeft) ok = false;
          if (!isLeft && waterRight && !isAutumnFarR) ok = false;

          if (!ok){
            item.group.visible = false;
            continue;
          }

          const h1 = hash1(slot * 19.3 + sIdx * 71.1);
          const h2 = hash1(slot * 37.7 + sIdx * 43.9);
          const h3 = hash1(slot * 61.1 + sIdx * 23.3);
          const texIdx = Math.floor(h3 * propList.length) % propList.length;
          const pEntry = propList[texIdx];

          if (item.sprite.material.map !== pEntry.tex){
            item.sprite.material.map = pEntry.tex;
            item.sprite.material.needsUpdate = true;
          }
          item.sprite.material.color.set(phase === 'night' ? '#8ea4cc' : (phase === 'sunset' ? '#ffd9b0' : '#ffffff'));

          const minLat = (!isLeft && isAutumnFarR) ? 36 : (innerX + 2.2);
          const maxLat = (!isLeft && isAutumnFarR) ? 54 : (innerX + 16.5);
          const latAbs = minLat + h1 * (maxLat - minLat);
          const edgeFrac = Math.min(1, Math.max(0, (latAbs - innerX) / TERRAIN_W));
          const lat = isLeft ? -latAbs : latAbs;

          let baseY;
          if (!isLeft && isAutumnFarR){
            const fracFar = Math.min(1, Math.max(0, (edgeFrac - 0.38) / 0.62));
            baseY = gRInY + 2.5 + fracFar * (gROutY - gRInY - 2.5);
          } else {
            baseY = isLeft ? (gLInY + (gLOutY - gLInY) * edgeFrac) : (gRInY + (gROutY - gRInY) * edgeFrac);
          }
          const hRelief = (!flatSide && hasH) ? window.FUNRIDE_WORLD.sampleTerrainHeight(env, dPos, latAbs, edgeFrac, isLeft) : 0;
          const px = sp.x + cosY * lat;
          const py = sp.y + baseY + hRelief - 0.08;
          const pz = sp.z - sinY * lat;

          // Natural height 3.4m ~ 6.2m scaled by user propScale, preserving exact PNG aspect ratio!
          const pH = (3.4 + h2 * 2.8) * scaleMul;
          const pW = Math.max(1.2, Math.min(14.0, pH * (pEntry.aspect || 1.0)));

          item.group.visible = true;
          item.group.position.set(px, py, pz);
          // Cylindrical Y-axis billboard facing camera (upright, never tilts backward!)
          item.group.rotation.set(0, Math.atan2(camera.position.x - px, camera.position.z - pz), 0);
          item.sprite.scale.set(pW, pH, 1);
          item.shadow.scale.set(pW * 0.34, pW * 0.34, 1);
        }
      }
    }

    return { hasBg, hasSky, hasProps };
  }

  function hideStudioWorld(){
    if (_stGroup) _stGroup.visible = false;
  }

  window.FUNRIDE_STUDIO = {
    LAYER_ROLES,
    initStorage,
    getPack,
    listPacks,
    savePack,
    deletePack,
    isEnabled,
    setEnabled,
    importZipFile,
    importLayerPng,
    removeLayerPng,
    importPropPngs,
    removePropPng,
    clearProps,
    updatePackOpts,
    resolveEffectivePack,
    updateStudioWorld3D,
    hideStudioWorld
  };
})();
