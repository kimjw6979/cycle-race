/* =========================================================================
   FUN-RIDE 3D (펀라) — Event Game: Kick Scooter Race 22km (kick_race.js v33)
     0-5.5km cherry-blossom school run (day) | 5.5-11km skate park (day)
     11-16.5km seaside hill town (sunset)    | 16.5-22km amusement park (night)
   - One foot stands on the deck, the other kicks: one pedal turn = one kick
   - Downhill: stop pedalling, put both feet up and crouch. Coasting fills the
     YAHO gauge, which becomes a turbo kick when the legs start again.
     Keeping the pedals turning downhill is faster, but earns no turbo.
   - Every descent ends in a jump ramp: speed decides the distance and the trick
   Needs mine_race.js (ribbons) and delivery.js (street props, surfaces).
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX, ST = window.FUNRIDE_STRIP, MN = window.FUNRIDE_MINE, DL = window.FUNRIDE_DELIVERY;
  if (!GFX || !ST || !MN || !DL) return;
  const { Strip, COMMON, lerp, sstep, hash } = ST, { mat, lit, box, cyl, halo, grid, ensure } = MN, { paint, surf, speck, edges, SURF, waterMat, pl, ball, ex, person, createGate } = DL.kit;
  const TAU = Math.PI * 2, PARK = 5500, SEA = 11000, FAIR = 16500, END = 22000;
  const zoneOf = d => d < PARK ? 'school' : d < SEA ? 'skate' : d < FAIR ? 'sea' : 'fair';
  const C = { red: '#f0414f', org: '#ff8a1f', yel: '#ffd22e', grn: '#36b85a', blu: '#2f8ff0', pur: '#9a5cf0', pnk: '#ff7fb5', wht: '#fff8ea', ink: '#3a2f45', mint: '#63cfae', wood: '#b57a44' };

  /* =====================================================================
     1. Rules
     ===================================================================== */
  // [start, end] of every descent; the ramp stands 110 m before the end
  const DROPS = [[2500, 3050], [5000, 5500], [7900, 8500], [10300, 11000], [13300, 13950], [15700, 16500], [19100, 19800]];
  const RAMP_L = 7, RAMP_H = 0.95, rampAt = i => DROPS[i][1] - 110, FULL = 26;          // seconds of coasting for a full gauge
  const dropIn = d => { for (let i = 0; i < DROPS.length; i++) if (d >= DROPS[i][0] && d < DROPS[i][1]) return i; return -1; };
  const nextDrop = d => { for (let i = 0; i < DROPS.length; i++) if (d < DROPS[i][0]) return i; return -1; };
  const TRICKS = [[0, '깡총 점프'], [30, '보드 잡기'], [39, '테일휩 · 보드 한 바퀴'], [49, '360도 회전'], [57, '720도 두 바퀴']];
  const trickOf = kmh => { let k = 0; while (k < TRICKS.length - 1 && kmh >= TRICKS[k + 1][0]) k++; return k; };
  const mmss = s => `${Math.floor(s / 60)}분 ${String(Math.floor(s % 60)).padStart(2, '0')}초`;

  function newState(race, saved){
    if (saved && saved.kick && Array.isArray(saved.kick.jumps)) return Object.assign({ hold: false }, saved.kick, { jumps: saved.kick.jumps.slice() });
    return { gauge: 0, turbo: 0, turbos: 0, kicks: 0, glideT: 0, jumps: [], hold: false, drop: -1, glide: false };
  }
  const snapshot = race => { const q = race.kick; return q ? { gauge: q.gauge, turbo: q.turbo, turbos: q.turbos, kicks: q.kicks, glideT: q.glideT, jumps: q.jumps.slice(), drop: q.drop } : undefined; };
  const boost = race => race.kick && race.kick.turbo > 0 ? 1.26 : 1;
  const best = q => q.jumps.reduce((a, b) => Math.max(a, b.m), 0);
  /* most rivals put their feet up downhill too; one in four keeps kicking */
  const rivalGlides = (r, race) => race.riders.indexOf(r) % 4 !== 0;

  function jump(r, race){ const v = r.v, T = 0.42 + v * 0.060; r.air = { t: 0, T, v, k: trickOf(v * 3.6), dir: race.riders.indexOf(r) % 2 ? 1 : -1 }; return v * T; }
  /* height above the road: up the ramp, then a parabola */
  function lift(r){
    const a = r.air; if (a){ const k = Math.min(1, a.t / a.T); return RAMP_H * (1 - k) + 4 * (0.45 + a.v * 0.075) * k * (1 - k); }
    for (let i = 0; i < DROPS.length; i++){ const x = r.d - (rampAt(i) - RAMP_L); if (x > 0 && x < RAMP_L) return RAMP_H * x / RAMP_L; } return 0;
  }

  const camLift = r => lift(r) * 0.80;            // the camera flies along

  function play(race, me, prev, dt, api){
    const q = race.kick, Y = race.arcade, g = api.gradeAt(me.d), rpm = me.rpm || 0, di = dropIn(me.d), fx = api.SoundFX;
    for (const r of race.riders){
      if (r.air){ r.air.t += dt; if (r.air.t >= r.air.T){ r.air = null; if (r.me){ fx.landThump(); r.landT = 0.35; } } }
      const was = r.kd === undefined ? r.d : r.kd; r.kd = r.d;
      if (!r.me && r.v > 5) for (let i = 0; i < DROPS.length; i++) if (was < rampAt(i) && r.d >= rampAt(i)) jump(r, race);
      if (!r.me) r.gl = g < 99 && dropIn(r.d) >= 0 && rivalGlides(r, race);
    }
    if (me.landT > 0) me.landT -= dt;
    q.glide = me.v > 1.2 && (rpm < 6 || (di >= 0 && rpm < 24));
    if (!q.glide && rpm >= 6){ const b = q.kicks; q.kicks += rpm / 60 * dt; if (Math.floor(q.kicks) !== Math.floor(b) && !me.air) fx.kickTap(Math.floor(q.kicks) % 2); }
    /* descents */
    if (di >= 0 && q.drop !== di){
      q.drop = di; q.said = false; q.gauge = 0;
      api.toast(`🙌 야호 내리막 ${DROPS[di][1] - DROPS[di][0]}m! 페달을 멈추고 두 발을 올리세요!`, 3.6); api.say(di % 2 ? '내리막이에요! 두 발 올리고 숨 좀 돌려요!' : '내리막 시작! 페달을 멈추고 두 발을 올려 보세요!');
    }
    if (di >= 0 && q.glide){
      q.glideT += dt; const b = q.gauge; q.gauge = Math.min(100, q.gauge + dt * 100 / FULL);
      if (!q.said && q.gauge > 5){ q.said = true; fx.yahoo(); api.ring('🙌 야호~~~~!'); }
      if (b < 100 && q.gauge >= 100) { fx.ringChime(); api.ring('💯 야호 게이지 가득!'); }
      if (Y){ Y.fever = Math.min(100, Y.fever + dt * 1.2); }
    }
    if (di < 0 && q.hold) q.hold = false;
    if (di < 0 && q.gauge >= 15 && rpm >= 40){
      q.turbo = 4 + q.gauge * 0.10; q.turbos++; q.gauge = 0; fx.turboKick(); api.cut('🚀 터보킥!', `푹 쉰 다리로 ${q.turbo.toFixed(0)}초 동안 로켓 가속!`, '#ffb020'); api.say('터보킥! 푹 쉰 다리로 힘껏 차세요!');
      if (Y) Y.sessionPts += 120;
    }
    if (q.turbo > 0) q.turbo = Math.max(0, q.turbo - dt);
    /* ramps */
    for (let i = 0; i < DROPS.length; i++) if (prev < rampAt(i) && me.d >= rampAt(i)){
      if (me.v < 4){ api.toast('🐢 점프대를 살금살금 넘었어요!', 2.2); continue; }
      const old = best(q), m = Math.round(jump(me, race) * 10) / 10, k = me.air.k; q.jumps.push({ i, m, k }); fx.jumpWhoosh();
      api.ring(`🦘 ${TRICKS[k][1]}! ${m.toFixed(1)}m`); if (m > old && old) api.toast(`✨ 오늘 최고 점프 ${m.toFixed(1)}m!`, 2.6);
      if (Y){ Y.sessionPts += Math.round(m * 10); Y.combo += 1 + k; Y.fever = Math.min(100, Y.fever + 10 + k * 5); }
    }
  }
  /* tapping the YAHO button rests the legs in console / tap mode, where the cadence would not stop by itself */
  function toggleHold(race){ const q = race.kick; if (!q) return ''; if (dropIn(race.riders[0].d) < 0){ q.hold = false; return '🔔 띠링띠링! 킥보드 지나갑니다~'; } q.hold = !q.hold; return q.hold ? '🙌 두 발 올렸어요!' : '🦵 다시 킥!'; }

  function hud(race, card){
    const q = race.kick; card.hidden = !q || race.state === 'count' && race.riders[0].d < 1; if (card.hidden) return;
    const me = race.riders[0], $ = k => card.querySelector('[data-k=' + k + ']'), set = (k, t) => { const e = $(k); if (e.textContent !== t) e.textContent = t; }, di = dropIn(me.d), nx = nextDrop(me.d), fill = p => { $('fill').style.width = Math.max(0, Math.min(100, p)).toFixed(1) + '%'; };
    set('no', `🙌 ${di >= 0 ? di + 1 : nx >= 0 ? nx : 7}/7`); set('stars', `🦵 ${Math.floor(q.kicks).toLocaleString('ko-KR')}킥`); set('left', `🦘 최고 ${best(q).toFixed(1)}m`); set('money', `🚀 터보 ${q.turbos}회`);
    if (q.turbo > 0){ card.className = 'dlv-card hurry'; set('icon', '🚀'); set('title', '터보킥! 지금 힘껏 차세요!'); set('time', `${Math.ceil(q.turbo)}초`); fill(q.turbo / 14 * 100); }
    else if (di >= 0){ const left = Math.round(DROPS[di][1] - me.d); card.className = 'dlv-card ' + (q.glide ? 'ok' : 'wait'); set('icon', q.glide ? '🙌' : '🛴'); set('title', q.glide ? `야호~~~! 게이지 ${Math.round(q.gauge)}%` : '페달을 멈추면 야호 게이지가 차요!'); set('time', `${left}m`); fill(q.gauge); }
    else if (q.gauge >= 15){ card.className = 'dlv-card hurry'; set('icon', '🦵'); set('title', '페달을 밟으면 터보킥 발사!'); set('time', `${Math.round(q.gauge)}%`); fill(q.gauge); }
    else if (nx >= 0){ const a = nx ? DROPS[nx - 1][1] : 0, L = DROPS[nx][0] - me.d; card.className = 'dlv-card ok'; set('icon', '🛴'); set('title', '다음 야호 내리막까지'); set('time', L >= 1000 ? `${(L / 1000).toFixed(1)}km` : `${Math.round(L)}m`); fill((me.d - a) / (DROPS[nx][0] - a) * 100); }
    else { card.className = 'dlv-card ok'; set('icon', '🎆'); set('title', '불꽃놀이 피니시까지 힘껏 킥!'); set('time', `${((END - me.d) / 1000).toFixed(1)}km`); fill((me.d - DROPS[6][1]) / (END - DROPS[6][1]) * 100); }
  }

  function fillResult(race, el, note){
    if (!el) return; const q = race.kick; if (!q) return; el.hidden = false; const b = best(q);
    el.innerHTML = `<div class="dlv-sum"><b>🦵 ${Math.floor(q.kicks).toLocaleString('ko-KR')}킥</b><span>🙌 야호 ${mmss(q.glideT)} · 🚀 터보킥 ${q.turbos}회 · 🦘 최고 점프 ${b.toFixed(1)}m${note ? ` · ${note}` : ''}</span></div>`
      + `<div class="dlv-list">${q.jumps.map(j => `<div class="dlv-row"><span>${j.i + 1}번 점프대 · ${TRICKS[j.k][1]}</span><span class="dlv-st">${'★'.repeat(j.k + 1)}</span><span>${zoneName(rampAt(j.i))}</span><b>${j.m.toFixed(1)}m</b></div>`).join('')}</div>`;
  }
  const zoneName = d => ({ school: '등굣길', skate: '스케이트파크', sea: '바닷가 마을', fair: '놀이공원' })[zoneOf(d)];

  /* =====================================================================
     2. Scooters and the standing rider
     ===================================================================== */
  const BOARD_KITS = {
    bolt:    { id: 'bolt',    icon: '⚡', name: '번개 킥보드',   sub: '빨강 보드 · 노랑 번개',       deck: '#f0414f', trim: '#ffd22e', wheel: '#ffd22e', grip: '#2c2433' },
    shark:   { id: 'shark',   icon: '🦈', name: '아기상어',      sub: '파랑 보드 · 등지느러미',      deck: '#3f9fe0', trim: '#eaf6ff', wheel: '#eaf6ff', grip: '#1f4f86' },
    unicorn: { id: 'unicorn', icon: '🦄', name: '유니콘',        sub: '핑크 보드 · 무지개 꼬리',     deck: '#ff9dce', trim: '#fff6ff', wheel: '#b78cff', grip: '#9a5cf0' },
    rocket:  { id: 'rocket',  icon: '🚀', name: '로켓 부스터',   sub: '은색 보드 · 쌍발 로켓',       deck: '#dfe6f0', trim: '#f0414f', wheel: '#f0414f', grip: '#3a4560' },
    melon:   { id: 'melon',   icon: '🍉', name: '수박 보드',     sub: '초록 보드 · 빨간 속살',       deck: '#3fae57', trim: '#f0415f', wheel: '#f0415f', grip: '#1f5f34' },
    duck:    { id: 'duck',    icon: '🐤', name: '뒤뚱 오리',     sub: '노랑 보드 · 오리 꼬리',       deck: '#ffd22e', trim: '#ff8a1f', wheel: '#ff8a1f', grip: '#8a4a12' }
  };
  const BOARD_KIT_LIST = Object.values(BOARD_KITS), getBoardKit = id => BOARD_KITS[id] || BOARD_KITS.bolt, rivalBoard = i => BOARD_KIT_LIST[(i * 5 + 1) % 6];
  const DECK_Y = 0.135, STEM_Z = -0.40, WR = 0.098;
  function buildBoard(k){ return g => {
    const hard = (c, r) => { const m = pl(c, r === undefined ? 0.35 : r); m.userData.soft = false; return m; }, d = hard(k.deck), t = hard(k.trim), gr = hard(k.grip, 0.7), dk = hard('#2c2f3a', 0.5), st = hard('#cfd6e0', 0.3);
    const wheel = (p, z) => { const w = new THREE.Group(); w.position.set(0, WR, z); p.add(w); const a = cyl(WR, WR, 0.058, 24, hard(k.wheel, 0.5), 0, 0, 0, w); a.rotation.z = Math.PI / 2; const b = cyl(WR * 0.62, WR * 0.62, 0.064, 18, dk, 0, 0, 0, w); b.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++){ const q = box(0.070, WR * 1.0, 0.022, t, 0, 0, 0, w); q.rotation.x = i * Math.PI / 3; } return w; };
    // the deck hangs from the steering column so that it can whip round it in the air
    const deck = new THREE.Group(); deck.position.set(0, 0, STEM_Z); g.add(deck); const D = new THREE.Group(); D.position.z = -STEM_Z; deck.add(D);
    box(0.165, 0.032, 0.62, d, 0, DECK_Y - 0.016, 0.02, D); for (const z of [-0.29, 0.33]){ const q = cyl(0.0825, 0.0825, 0.032, 20, d, 0, DECK_Y - 0.016, z, D); void q; } box(0.130, 0.006, 0.52, gr, 0, DECK_Y + 0.002, 0.02, D); for (const s of [-1, 1]) box(0.012, 0.040, 0.60, t, s * 0.084, DECK_Y - 0.018, 0.02, D);
    { const q = box(0.05, 0.035, 0.20, dk, 0, DECK_Y + 0.03, -0.34, D); q.rotation.x = 0.5; }
    const rearWheel = wheel(D, 0.47); { const q = box(0.085, 0.018, 0.22, t, 0, DECK_Y + 0.072, 0.44, D); q.rotation.x = -0.10; box(0.075, 0.03, 0.03, hard('#ff2a3c'), 0, DECK_Y + 0.055, 0.56, D); }
    const steer = new THREE.Group(); steer.position.set(0, 0, STEM_Z); g.add(steer); const frontWheel = wheel(steer, -0.045); for (const s of [-1, 1]) box(0.016, 0.20, 0.030, st, s * 0.045, 0.185, -0.035, steer); box(0.11, 0.022, 0.05, st, 0, 0.285, -0.03, steer);
    { const q = cyl(0.020, 0.024, 0.74, 14, st, 0, 0.64, 0.005, steer); q.rotation.x = 0.06; const r = cyl(0.030, 0.030, 0.22, 14, d, 0, 0.50, 0, steer); r.rotation.x = 0.06; } { const q = cyl(0.016, 0.016, 0.50, 12, dk, 0, 1.01, 0.028, steer); q.rotation.z = Math.PI / 2; for (const s of [-1, 1]){ const r = cyl(0.025, 0.025, 0.11, 12, t, s * 0.215, 1.01, 0.028, steer); r.rotation.z = Math.PI / 2; } } box(0.075, 0.055, 0.045, t, 0, 1.01, -0.005, steer);
    const tail = new THREE.Group(); tail.position.set(0, DECK_Y + 0.085, 0.47); D.add(tail); const cone = (r, h, m, x, y, z, rx, sx) => { const q = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), m); q.position.set(x, y, z); q.rotation.x = rx || 0; if (sx) q.scale.x = sx; tail.add(q); return q; };
    if (k.id === 'bolt'){ for (const [x, y, rz] of [[0.02, 0.06, -0.5], [-0.02, 0.15, -0.5]]){ const q = box(0.05, 0.13, 0.03, t, x, y, 0.02, tail); q.rotation.z = rz; } }
    else if (k.id === 'shark'){ cone(0.10, 0.26, d, 0, 0.13, 0.00, -0.45, 0.28); for (const s of [-1, 1]){ const q = cone(0.06, 0.16, d, s * 0.10, 0.01, 0.05, 1.9, 1); q.scale.y = 0.9; } }
    else if (k.id === 'unicorn'){ ['#ff5a7a', '#ffb03a', '#ffe14d', '#5ad07a', '#4ab8ff', '#a06bff'].forEach((c, i) => { const q = ball(tail, 0.045, hard(c, 0.5), (i - 2.5) * 0.030, 0.06 + Math.sin(i * 1.1) * 0.03, 0.06, 0.6, 0.9, 2.0); q.rotation.x = -0.5; }); cone(0.022, 0.16, hard('#ffe14d'), 0, 1.02 - DECK_Y, -0.96, -0.5); }
    else if (k.id === 'rocket'){ for (const s of [-1, 1]){ const q = cyl(0.045, 0.045, 0.26, 14, d, s * 0.075, 0.03, -0.02, tail); q.rotation.x = Math.PI / 2; const c = cone(0.045, 0.09, t, s * 0.075, 0.03, -0.19, -Math.PI / 2); void c; const n = cyl(0.050, 0.036, 0.05, 14, dk, s * 0.075, 0.03, 0.13, tail); n.rotation.x = -Math.PI / 2; } cone(0.07, 0.16, t, 0, 0.12, 0.04, -0.3, 0.25); }
    else if (k.id === 'melon'){ const q = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 24, 1, false, 0, Math.PI), d); q.rotation.set(Math.PI / 2, Math.PI / 2, 0); q.position.set(0, 0.0, 0.03); tail.add(q); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.058, 24, 1, false, 0, Math.PI), t); p.rotation.copy(q.rotation); p.position.copy(q.position); tail.add(p); for (let i = 0; i < 5; i++) ball(tail, 0.010, hard('#2c2433'), Math.cos(0.4 + i * 0.58) * 0.075, Math.sin(0.4 + i * 0.58) * 0.075, 0.060, 0.7, 1.3, 0.5); }
    else { ball(tail, 0.105, d, 0, 0.03, 0.0, 1, 0.8, 1.15); for (const x of [-0.035, 0, 0.035]){ const q = cone(0.035, 0.13, d, x, 0.11, 0.07, 0.6); q.rotation.z = -x * 6; } }
    // ribbons on the grips
    const rib = [-1, 1].map(s => { const q = new THREE.Group(); q.position.set(s * 0.275, 1.01, 0.028); steer.add(q); [k.trim, k.deck, k.wheel].forEach((c, i) => { const b = box(0.010, 0.012, 0.17, hard(c, 0.7), s * 0.008, (i - 1) * 0.016, 0.085, q); b.rotation.x = (i - 1) * 0.16; }); return q; });
    return { deck, steerGroup: steer, rearWheel, frontWheel, tail, ribL: rib[0], ribR: rib[1] };
  }; }

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _k = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();
  // the bone's side axis always stays close to the body's right, so a leg can swing from front to back without twisting
  const _x = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
  const align = (m, a, b) => { m.position.copy(a).add(b).multiplyScalar(0.5); _d.subVectors(b, a); const l = _d.length(); if (l < 1e-4) return; _d.divideScalar(l); _x.set(1, 0, 0).addScaledVector(_d, -_d.x).normalize(); _z.crossVectors(_x, _d); m.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _d, _z)); m.scale.set(1, l, 1); };
  /* two-bone limb: a = socket, b = wanted end (pulled in when out of reach), pole = the way the joint points */
  function limb(u, j, f, L1, L2, px, py, pz){
    _d.subVectors(_b, _a); let L = _d.length(); const M = L1 + L2 - 0.008, mn = Math.abs(L1 - L2) + 0.06; if (L > M || L < mn){ const l = Math.max(mn, Math.min(M, L)); _b.copy(_a).addScaledVector(_d, l / Math.max(1e-5, L)); _d.subVectors(_b, _a); L = l; }
    _d.divideScalar(L); _n.set(px, py, pz).addScaledVector(_d, -(px * _d.x + py * _d.y + pz * _d.z)).normalize(); const a = (L1 * L1 - L2 * L2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    _k.copy(_a).addScaledVector(_d, a).addScaledVector(_n, h); j.position.copy(_k); const e = _k.clone(); align(u, _a, e); align(f, e, _b);
  }
  const ANK = 0.082, HIP_X = 0.088;
  const foot = (x, y, z, rx) => ({ x, y, z, rx: rx || 0 }), blendF = (a, b, t) => foot(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t), lerp(a.rx, b.rx, t));
  /* kicking foot: lands beside the front of the deck, pushes back, lifts and swings through */
  function kickFoot(ph, s, k){ const u = ((ph / TAU) % 1 + 1) % 1, x = s * 0.205; if (u < 0.44){ const t = u / 0.44; return foot(x, sstep((t - 0.62) / 0.38) * 0.10 * k, lerp(-0.16, 0.50, t), -0.75 * sstep((t - 0.55) / 0.45)); } const t = (u - 0.44) / 0.56, e = sstep(t); return foot(x + s * 0.02 * Math.sin(t * Math.PI), 0.10 * (1 - t) * k + Math.sin(t * Math.PI) * 0.17, lerp(0.50, -0.16, e), lerp(-0.75, 0.30, sstep(t * 1.3)) * (1 - sstep((t - 0.82) / 0.18))); }

  /* st: { ph, kick 0..1 (one foot down), crouch 0..1, cheer 0..1, lead -1..1 (which foot stands), air } */
  function poseBody(m, st){
    const { ph, kick, crouch: cr, cheer, lead } = st, sn = Math.sin(ph), side = lead >= 0 ? 1 : -1, sw = Math.abs(lead);          // side = the kicking leg
    const push = kick * Math.max(0, Math.sin(Math.min(1, (((ph / TAU) % 1 + 1) % 1) / 0.44) * Math.PI));
    const air = st.air || 0, hy = 1.015 - 0.235 * cr - 0.055 * push - 0.02 * kick - air * 0.13, hz = 0.055 + 0.135 * cr - 0.03 * push, hx = -side * sw * 0.035 * kick;
    const lean = 0.20 + 0.52 * cr + 0.12 * kick + 0.10 * push + (st.fast || 0) * 0.14;
    m.pelvisGroup.position.set(hx, hy, hz); m.pelvisGroup.rotation.z = side * sw * 0.05 * kick * (0.5 - push);
    m.torsoPivot.rotation.set(-lean, 0, side * sw * -0.05 * push); m.headPivot.rotation.set(lean * 0.92 - 0.04, (st.curve || 0) * -0.35, side * sw * 0.03 * push);
    const onA = foot(0.0, DECK_Y, -0.09), onB = foot(0.022, DECK_Y, 0.20), wide = st.bind ? 1 : 0;
    for (const s of [-1, 1]){
      const L = s < 0 ? m.leftLeg : m.rightLeg, kicker = s === side; let f = kicker ? blendF(foot(s * 0.030, onB.y, onB.z), kickFoot(ph, s, 1), kick * sw) : foot(s * 0.030, onA.y, lerp(-0.09, 0.02, kick * sw) - 0.02 * cr);
      if (st.stand && kicker) f = foot(s * 0.20, 0, 0.06); if (wide) f = foot(s * 0.15, 0.05, 0.0); if (air > 0) f.y += air * 0.10; if (st.whip) f.y += st.whip * 0.20;
      _a.set(hx + s * HIP_X, hy - 0.02, hz - 0.005); _b.set(f.x, f.y + ANK, f.z + 0.045); limb(L.thigh, L.knee, L.calf, 0.435, 0.415, s * (0.16 + cr * 0.55), 0.1, -1); L.footGroup.position.copy(_b); L.footGroup.rotation.set(f.rx, -s * 0.10, 0);
    }
    const c = Math.cos(lean), q = Math.sin(lean);
    for (const s of [-1, 1]){ const A = s < 0 ? m.leftArm : m.rightArm, up = s > 0 ? cheer : cheer * (st.both || 0); _a.set(hx + s * 0.178, hy + 0.03 + 0.47 * c, hz - 0.47 * q); _b.set(s * lerp(0.215, 0.36, up), lerp(1.045, hy + 1.02, up), lerp(STEM_Z + 0.055, hz - 0.30, up)); if (up > 0.01) _b.x += Math.sin(st.now * 9 + s) * 0.06 * up; limb(A.upper, A.elbow, A.forearm, 0.30, 0.29, s * (0.9 + cr * 0.5), -0.75, 0.30); A.hand.position.copy(_b); A.hand.rotation.set(up * 1.3, 0, 0); }
  }
  function createRider3D(kit, colors, texShadow){ const m = window.FUNRIDE_HUMAN.createStander(kit.id, colors, texShadow, buildBoard(kit), p => poseBody(p, { ph: 0, kick: 0, crouch: 0, cheer: 0, lead: 1, bind: true })); m.isKick = true; m.kit = kit; m.seed = Math.random() * 6; return m; }

  function animateRider3D(m, r, race, dt, grade, curve, now, isDuel, fever){
    const v = r.v || 0, rpm = r.me ? (race.kick.glide ? 0 : r.rpm || 0) : (r.rpm || 0), gl = r.me ? race.kick.glide : !!r.gl, moving = v > 0.6, o = m.root.position, ease = (k, to, sp) => { m[k] = (m[k] || 0) + (to - (m[k] || 0)) * Math.min(1, dt * sp); return m[k]; };
    const steep = gl && grade < -1.2; const kick = ease('_k', !moving ? 0 : gl || r.air ? 0 : 1, 7), crouch = ease('_c', steep ? 1 : r.landT > 0 ? 0.9 : 0.12 + Math.min(0.25, v / 60), steep ? 3.5 : 7);
    m.glT = gl ? (m.glT || 0) + dt : 0; const cheer = ease('_h', (steep && m.glT > 0.7 && m.glT < 3.6) || (r.air && r.air.k === 0) ? 1 : 0, 6);
    // swap feet every 24 kicks, through both feet on the deck
    const turn = Math.floor((r.phase || 0) / TAU / 24) % 2 ? -1 : 1, want = !r.me && !m.sgn ? (m.sgn = Math.random() < 0.5 ? -1 : 1) : (m.sgn = m.sgn || 1), lead = ease('_l', turn * want, 9);
    const ph = (r.phase || 0) * 1.0 + m.seed * (r.me ? 0 : 1), air = r.air, ak = air ? Math.sin(Math.min(1, air.t / air.T) * Math.PI) : 0, at = air ? sstep(Math.min(1, air.t / air.T)) : 0;
    poseBody(m, { ph, kick, crouch: air ? Math.max(0.5, crouch) : crouch, cheer, both: 1, lead, air: ak, whip: air && air.k === 2 ? ak : 0, stand: !moving, fast: Math.min(1, Math.max(0, (v - 8) / 5)), curve, now });
    m.deck.rotation.y = air && air.k === 2 ? at * TAU * air.dir : 0;
    m.bikeGroup.rotation.y = air && air.k >= 3 ? at * TAU * (air.k - 2) * air.dir : 0;
    const push = kick * Math.sin(ph) * 0.035 * Math.sign(lead); m.bikeGroup.rotation.z += ((-curve * 0.42 - push) - m.bikeGroup.rotation.z) * Math.min(1, dt * 8); m.bikeGroup.rotation.x = air ? 0.16 * Math.cos(Math.min(1, air.t / air.T) * Math.PI) : 0;
    const h = lift(r); o.y += h; m.blob.position.y = 0.025 - h; m.blob.material.opacity = 0.55 / (1 + h); m.auraRing.position.y = 0.055 - h;
    const w = v / WR * dt; m.rearWheel.rotation.x -= Math.min(1.1, w); m.frontWheel.rotation.x -= Math.min(1.1, w); m.steerGroup.rotation.y += (Math.max(-0.22, Math.min(0.22, -curve * 0.4)) - m.steerGroup.rotation.y) * Math.min(1, dt * 8);
    const fl = Math.min(1, v / 8); for (const [q, s] of [[m.ribL, -1], [m.ribR, 1]]) q.rotation.set((1 - fl) * 1.3 + Math.sin(now * 13 + s + m.seed) * 0.22 * fl, s * (0.25 + Math.sin(now * 9 + m.seed) * 0.2), 0); m.tail.rotation.x = Math.sin(now * 11 + m.seed) * 0.05 * fl;
    const turbo = r.me && race.kick.turbo > 0, show = (r.me && (turbo || rpm >= 95 || fever)) || isDuel; m.auraRing.visible = show; if (show){ const p = 1 + Math.sin(now * 16) * 0.14; m.auraRing.scale.set(p, p, 1); m.auraRing.material.color.set(isDuel ? '#f43f5e' : turbo ? '#ffb020' : fever ? '#ec4899' : '#22d3ee'); }
    const E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit; if (!E || dt <= 0 || !m.root.visible) return; const R = Math.random, c = Math.cos(m.root.rotation.y), q = Math.sin(m.root.rotation.y), at3 = (x, z) => [o.x + c * x + q * z, o.z - q * x + c * z];
    if (turbo) for (let i = 0; i < 3; i++) if (R() < dt * 60){ const s = R() < 0.5 ? -1 : 1, [x, z] = at3(s * 0.08, 0.62); E(x, o.y + 0.20, z, (R() - 0.5) * 0.7, 0.3 + R() * 0.6, 2.4 + R() * 2, { g: -0.6, life: 0.35 + R() * 0.25, size: 0.10 + R() * 0.08, shape: 0, glow: 1, color: ['#ffe27a', '#ff9a2e', '#ff5a3a'][(R() * 3) | 0] }); }
    // dust where the shoe pushes off
    const u = ((ph / TAU) % 1 + 1) % 1; if (kick > 0.8 && m.u0 !== undefined && m.u0 > u && Math.abs(o.z) < 30){ const [x, z] = at3(Math.sign(lead) * 0.22, 0.1); for (let i = 0; i < (r.me ? 6 : 2); i++) E(x, o.y + 0.04, z, (R() - 0.5) * 0.9, 0.4 + R() * 0.5, 0.9 + R(), { g: 1.2, life: 0.45, size: 0.07 + R() * 0.05, shape: 0, color: '#e8ddd0' }); } m.u0 = u;
    if (r.me && r.landT > 0.30) for (let i = 0; i < 5; i++){ const a = R() * TAU; E(o.x, o.y + 0.05, o.z, Math.cos(a) * 1.8, 0.5 + R(), Math.sin(a) * 1.8, { g: 1.5, life: 0.6, size: 0.14, shape: 0, color: '#f2e8d8' }); }
  }
  const NICK = ['씽씽이 대장', '무릎보호대 준', '등교 1등 하린', '번개발 태오', '헬멧요정 소율', '브레이크 몰라', '하교길 폭주 지안', '껌정운동화 현우', '야호 메아리 다은', '붕붕발 서준', '점프중독 이솔', '엄마보다 빠른 유나', '왼발의 달인', '오른발의 전설', '두발은 반칙'];
  const pickRivals = list => { const n = NICK.slice().sort(() => Math.random() - 0.5); return list.map((r, i) => Object.assign({}, r, { name: `🛴 ${n[i % n.length]}` })); };

  /* =====================================================================
     3. Surfaces and ribbons
     ===================================================================== */
  const ROADS = {
    // school zone: red patches, a yellow-edged walkway and a chalk hopscotch
    school: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#8791a6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9685a'; g.fillRect(0, 0, w, 620); speck(g, w, h, 2200, ['rgba(24,28,44,.18)', 'rgba(220,228,246,.20)'], 1.5, 3.2); edges(g, w, h, '#ffe14d');
      g.fillStyle = '#fffdf0'; g.textAlign = 'center'; g.font = '900 128px sans-serif'; g.fillText('어린이', w / 2, 270); g.fillText('보호구역', w / 2, 430);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 12; [[1, 0], [1, 1], [0.5, 2], [1.5, 2], [1, 3], [0.5, 4], [1.5, 4], [1, 5]].forEach(([x, y], i) => { const X = 180 + x * 124, Y = 1660 - y * 124; g.strokeRect(X, Y, 124, 124); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '900 78px sans-serif'; g.fillText(String(i + 1), X + 62, Y + 90); });
      g.fillStyle = 'rgba(255,214,90,.9)'; g.beginPath(); g.arc(760, 1230, 74, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,214,90,.9)'; for (let i = 0; i < 10; i++){ const a = i / 10 * TAU; g.beginPath(); g.moveTo(760 + Math.cos(a) * 96, 1230 + Math.sin(a) * 96); g.lineTo(760 + Math.cos(a) * 136, 1230 + Math.sin(a) * 136); g.stroke(); }
      for (let i = 0; i < 70; i++){ g.fillStyle = i % 2 ? 'rgba(255,190,214,.9)' : 'rgba(255,224,236,.9)'; g.beginPath(); g.ellipse(hash(i * 3) * w, hash(i * 7) * h, 10, 6, hash(i) * 6, 0, 7); g.fill(); }
    }), 0.9),
    skate: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#9aa6c4'; g.fillRect(0, 0, w, h); const C2 = ['#ff6a8a', '#ffb02e', '#3ed0c0', '#7a6bff'];
      for (let i = 0; i < 4; i++){ g.save(); g.translate(0, i * 512); g.fillStyle = C2[i]; g.beginPath(); g.moveTo(0, 90); g.lineTo(w, 260); g.lineTo(w, 360); g.lineTo(0, 190); g.fill(); g.fillStyle = C2[(i + 2) % 4]; g.beginPath(); g.moveTo(0, 210); g.lineTo(w, 380); g.lineTo(w, 410); g.lineTo(0, 240); g.fill(); g.restore(); }
      speck(g, w, h, 2200, ['rgba(20,24,60,.16)', 'rgba(255,255,255,.22)'], 1.5, 3.4); edges(g, w, h, '#fffdf0'); g.lineWidth = 16; g.strokeStyle = '#2c2433'; g.fillStyle = '#ffe14d'; g.font = '900 210px sans-serif'; g.textAlign = 'center'; for (const [t, x, y] of [['JUMP', 430, 640], ['FUN!', 600, 1670]]){ g.save(); g.translate(x, y); g.rotate(0.12); g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); }
    }), 0.88),
    sea: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#c6b296'; g.fillRect(0, 0, w, h); const T = ['#f0e2c6', '#e6d4b4', '#f6ead2', '#dcc8a6']; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++){ g.fillStyle = T[Math.floor(hash(x * 3.1 + y * 7.7) * 4)]; g.fillRect(x * 128 + 4, y * 128 + 4, 120, 120); }
      for (const x of [26, w - 90]) for (let y = 0; y < 16; y++){ g.fillStyle = y % 2 ? '#2f8fc4' : '#fffdf5'; g.fillRect(x, y * 64 + 3, 64, 58); } speck(g, w, h, 500, ['rgba(255,255,255,.18)', 'rgba(120,90,60,.12)'], 2, 4);
    }), 0.9),
    fair: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#4e4a86'; g.fillRect(0, 0, w, h); const C3 = ['#ff6fb0', '#ffc23a', '#4ad0ff', '#8dff9a', '#c08aff']; speck(g, w, h, 1800, ['rgba(12,14,40,.24)', 'rgba(190,190,255,.18)'], 1.5, 3.2); edges(g, w, h, '#ffe9b0');
      const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }; for (let i = 0; i < 16; i++) star(150 + hash(i * 3.3) * 720, 70 + i * 126, 34 + hash(i) * 40, C3[i % 5]);
    }), 0.85)
  };
  const GX = [-130, -80, -50, -30, -18, -11, -5.2, 5.2, 11, 18, 30, 50, 80, 130], GXR = GX.filter(x => x > 0), setI = (info, w) => { info[0] = w; info[1] = info[2] = 0; };
  const ground = (amp, from) => (d, o, info) => { GX.forEach((x, i) => { const a = Math.abs(x); o[i * 2] = x; o[i * 2 + 1] = -0.08 + (amp && a > from ? (Math.sin(d * 0.012 + x * 0.03) * 0.5 + 0.7) * Math.pow((a - from) / 110, 1.2) * amp : 0); }); setI(info, 130); };
  const hillR = (d, o, info) => { const k = sstep((d - SEA - 30) / 200) * (1 - sstep((d - FAIR + 230) / 200)); GXR.forEach((x, i) => { o[i * 2] = x; o[i * 2 + 1] = -0.08 + (x > 9 ? Math.pow((x - 9) / 60, 1.05) * 24 * k : 0); }); setI(info, 130); };
  const roadP = (d, o, info) => { [-5.15, -0.06, -5.10, 0.01, -4.9, 0.01, 4.9, 0.01, 5.10, 0.01, 5.15, -0.06].forEach((v, i) => { o[i] = v; }); setI(info, 5); };
  const walkP = s => (d, o, info) => { [5.02, 0, 5.02, 0.17, 5.28, 0.19, 9.4, 0.19, 9.5, -0.1].forEach((v, i) => { o[i] = i % 2 ? v : v * s; }); setI(info, 5); };
  let seaY = -20, smp = null;                                           // the sea is level, just below the lowest bit of road in sight
  const seaRel = d => seaY - smp(d).y;
  const cliffP = (d, o, info) => { const k = sstep((d - SEA) / 90) * (1 - sstep((d - FAIR + 90) / 90)), b = lerp(-0.4, seaRel(d) - 2, k); [-5.15, -0.05, -6.9, -0.08, -7.5, lerp(-0.1, b * 0.25, k), -9.5, lerp(-0.2, b * 0.72, k), -13, lerp(-0.3, b, k), -60, lerp(-0.4, b, k)].forEach((v, i) => { o[i] = v; }); setI(info, 60); };
  const seaP = (d, o, info) => { const y = seaRel(d); [-8, y, -45, y, -110, y, -420, y].forEach((v, i) => { o[i] = v; }); setI(info, 420); };

  let S = null, ramp = null, arch = null, rampI = -1;
  function build(scene){
    if (S) return; const mk = (cols, m, uv) => { const s = new Strip(cols, [[0, cols - 1]], m, { uv }); s.mesh.receiveShadow = true; return s; };
    const w1 = SURF.walk('#f2dfc2', '#e6cfae', '#a8937a'), w2 = SURF.walk('#b8c0dc', '#a8b0d0', '#74799a'), w3 = SURF.walk('#77689e', '#6a5c92', '#443a68'), rock = surf(paint(512, 512, (g, w, h) => { g.fillStyle = '#d8b48c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++){ g.fillStyle = ['#c89f76', '#e4c49e', '#bb9068'][i % 3]; g.beginPath(); const x = hash(i * 3) * w, y = hash(i * 5) * h, r = 24 + hash(i) * 44; for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * 1.05 + i) * r, y + Math.sin(k * 1.05 + i) * r * 0.7); g.fill(); } }), 0.95);
    S = {
      r1: mk(6, ROADS.school(), [9.8, 19.2]), r2: mk(6, ROADS.skate(), [9.8, 19.2]), r3: mk(6, ROADS.sea(), [9.8, 9.6]), r4: mk(6, ROADS.fair(), [9.8, 19.2]),
      g1: mk(14, SURF.grass(), [12.8, 12.8]), g2: mk(14, SURF.plaza('#b4bcd6', '#98a2c4'), [12.8, 12.8]), g3: mk(GXR.length, SURF.grass(), [12.8, 12.8]), cliff: mk(6, rock, [9.6, 9.6, 1]), sea: new Strip(4, [[0, 3]], waterMat), g4: mk(14, SURF.plaza('#4a4480', '#5e5698'), [12.8, 12.8]),
      wL1: mk(5, w1, [6.4, 6.4, 1]), wR1: mk(5, w1, [6.4, 6.4, 1]), wL2: mk(5, w2, [6.4, 6.4, 1]), wR2: mk(5, w2, [6.4, 6.4, 1]), wR3: mk(5, w1, [6.4, 6.4, 1]), wL4: mk(5, w3, [6.4, 6.4, 1]), wR4: mk(5, w3, [6.4, 6.4, 1])
    };
    S.g3.mesh.material.color.set('#e2d2a2'); for (const k in S) scene.add(S[k].mesh);
    ramp = createRamp(); arch = createYahoArch(); for (const m of [ramp, arch]){ m.visible = false; m.traverse(o => { if (o.isMesh && !o.material.transparent){ o.castShadow = true; o.receiveShadow = true; } }); scene.add(m); }
  }

  /* =====================================================================
     4. Props
     ===================================================================== */
  function createRamp(){
    const g = new THREE.Group(), W = 9.6, L = RAMP_L, H = RAMP_H, t = paint(512, 512, (x, w, h) => { x.fillStyle = '#ff9f1c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++){ x.fillStyle = i % 2 ? '#ffe14d' : '#fffdf0'; const y = 470 - i * 165; x.beginPath(); x.moveTo(40, y); x.lineTo(256, y - 130); x.lineTo(472, y); x.lineTo(472, y - 62); x.lineTo(256, y - 192); x.lineTo(40, y - 62); x.fill(); } });
    const geo = new THREE.BufferGeometry(), v = [-W / 2, 0.015, L, W / 2, 0.015, L, W / 2, H, 0, -W / 2, H, 0]; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide }))); const a = pl(C.red, 0.5);
    for (const s of [-1, 1]){ const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(0, H); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }), a); e.rotation.y = -Math.PI / 2; e.position.set(s * (W / 2) + 0.08, 0, 0); g.add(e); cyl(0.12, 0.12, 3.6, 10, pl('#fffdf0'), s * 5.3, 1.8, 0, g); ball(g, 0.3, lit(C.yel, 1.1), s * 5.3, 3.7, 0); for (let i = 0; i < 3; i++) box(0.9, 0.5, 0.05, pl([C.red, C.yel, C.blu][i]), s * 5.75, 3.2 - i * 0.62, 0, g); }
    box(W, H, 0.1, pl('#c8402e'), 0, H / 2, -0.04, g); return g;
  }
  function createYahoArch(){
    const g = new THREE.Group(), a = pl('#36b85a', 0.4), w = pl('#fffdf0', 0.5), t = paint(1280, 300, (x, W, H) => { const q = x.createLinearGradient(0, 0, W, 0); q.addColorStop(0, '#1fa88a'); q.addColorStop(1, '#3f8fe0'); x.fillStyle = q; x.fillRect(0, 0, W, H); x.strokeStyle = '#fffdf0'; x.lineWidth = 16; x.strokeRect(16, 16, W - 32, H - 32); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe14d'; x.font = '900 120px sans-serif'; x.fillText('🙌 야호 내리막 🙌', W / 2, 112); x.fillStyle = '#fffdf0'; x.font = '900 62px sans-serif'; x.fillText('페달 스톱! 두 발을 올리세요', W / 2, 222); });
    for (const s of [-1, 1]){ for (let i = 0; i < 6; i++) cyl(0.36, 0.36, 0.95, 16, i % 2 ? w : a, s * 5.9, 0.5 + i * 0.95, 0, g); for (let i = 0; i < 4; i++) ball(g, 0.42, pl([C.red, C.yel, C.blu, C.pnk][i], 0.3), s * (5.9 + (i % 2) * 0.55), 6.5 + i * 0.42, (i % 3 - 1) * 0.3, 1, 1.15, 1); }
    box(11.4, 2.7, 0.4, a, 0, 4.85, 0, g); const q = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.5), new THREE.MeshBasicMaterial({ map: t })); q.position.set(0, 4.85, 0.23); g.add(q); return g;
  }
  function createSchool(){
    const g = new THREE.Group(), w = pl('#f8dcae', 0.95), b = pl('#d8785a'), wh = pl('#fffdf0'), gl = pl('#86cbe6', 0.2), L = 58; box(13, 15, L, w, 0, 6, 0, g); box(13.6, 0.6, L + 0.8, b, 0, 13.7, 0, g);
    for (let f = 0; f < 3; f++){ box(0.2, 0.35, L, b, 6.55, 0.8 + f * 4.2, 0, g); for (let i = 0; i < 12; i++){ const z = -L / 2 + 3.4 + i * (L - 6.8) / 11; if (Math.abs(z) < 4.5) continue; box(0.2, 2.5, 3.5, wh, 6.52, 3.1 + f * 4.2, z, g); box(0.26, 2.1, 3.1, gl, 6.54, 3.1 + f * 4.2, z, g); box(0.30, 2.1, 0.14, wh, 6.56, 3.1 + f * 4.2, z, g); } }
    box(4, 20, 9, pl('#f2c888', 0.95), 5.2, 8, 0, g); const r = new THREE.Mesh(new THREE.ConeGeometry(6.6, 5, 4), b); r.rotation.y = Math.PI / 4; r.position.set(5.2, 20.4, 0); r.scale.z = 1.3; g.add(r); { const q = cyl(2.0, 2.0, 0.3, 28, wh, 7.3, 14.6, 0, g); q.rotation.z = Math.PI / 2; for (const [h, a] of [[1.5, 0.5], [1.0, 2.3]]){ const k = box(0.08, h, 0.18, pl(C.ink), 7.5, 14.6 + Math.cos(a) * h / 2, Math.sin(a) * h / 2, g); k.rotation.x = a; } }
    box(0.3, 3.6, 4.6, pl('#8a5a3a'), 7.25, 1.9, 0, g); box(3, 0.35, 7, b, 8.2, 4.1, 0, g); const t = paint(1024, 192, (x, W, H) => { x.fillStyle = '#2f8f6a'; x.fillRect(0, 0, W, H); x.fillStyle = '#fffdf0'; x.font = '900 118px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('씽씽 초등학교', W / 2, H / 2 + 4); }), s = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.6), new THREE.MeshStandardMaterial({ map: t })); s.position.set(7.32, 10.4, 0); s.rotation.y = Math.PI / 2; g.add(s);
    for (const z of [-12, 12]){ cyl(0.1, 0.12, 11, 8, pl('#dfe5ee', 0.4), 12, 5.5, z, g); box(0.06, 1.5, 2.4, pl(z < 0 ? C.blu : C.yel), 12, 10, z - 1.3, g); } return ex(g);
  }
  function graffiti(v){ return paint(1024, 384, (g, w, h) => { const B = ['#3a3f78', '#e05a7a', '#20a090'][v], C4 = [['#ffe14d', '#ff5fa0', '#4ae0ff'], ['#fff6cf', '#5b3fe0', '#ffc23a'], ['#ffe14d', '#ff6a4a', '#ffffff']][v]; g.fillStyle = B; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++){ g.fillStyle = C4[i % 3] + '55'; g.beginPath(); g.arc(hash(i * 3 + v) * w, hash(i * 7 + v) * h, 30 + hash(i) * 90, 0, 7); g.fill(); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 210px sans-serif'; g.lineJoin = 'round'; const t = ['야호~!', '씽씽!', 'FUN RIDE'][v]; if (v === 2) g.font = '900 170px sans-serif'; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.06); g.lineWidth = 54; g.strokeStyle = C4[1]; g.strokeText(t, 10, 12); g.lineWidth = 30; g.strokeStyle = '#1c1830'; g.strokeText(t, 0, 0); g.fillStyle = C4[0]; g.fillText(t, 0, 0); g.restore(); for (let i = 0; i < 9; i++){ g.fillStyle = C4[i % 3]; const x = 60 + i * 112; g.fillRect(x, 0, 12, 40 + hash(i + v) * 90); } }); }
  function createGraffiti(v){ const g = new THREE.Group(); box(0.6, 5.4, 14, pl('#c9cfe0', 0.95), 0, 2.2, 0, g); box(0.9, 0.3, 14.4, pl('#8f98b8'), 0, 4.95, 0, g); const q = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 4.5), new THREE.MeshStandardMaterial({ map: graffiti(v), roughness: 0.8 })); q.position.set(0.32, 2.5, 0); q.rotation.y = Math.PI / 2; g.add(q); return ex(g); }
  // quarter pipe with a kid on top
  function createPipe(v){ const g = new THREE.Group(), c = pl(['#f0a04a', '#5ab8e0', '#e06a9a'][v % 3], 0.6), s = new THREE.Shape(); s.moveTo(-3.6, 0); s.lineTo(3.4, 0); for (let i = 0; i <= 12; i++){ const a = i / 12 * Math.PI / 2; s.lineTo(3.4 - Math.sin(a) * 4.2, 4.2 - Math.cos(a) * 4.2); } s.lineTo(-3.6, 4.2); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 13, bevelEnabled: false }), c); e.position.z = -6.5; g.add(e); { const q = cyl(0.09, 0.09, 13, 10, pl('#dfe5ee', 0.3), -0.8, 4.25, 0, g); q.rotation.x = Math.PI / 2; } for (let i = 0; i < 5; i++) cyl(0.05, 0.05, 1.2, 6, pl('#dfe5ee', 0.4), -3.4, 4.8, -6 + i * 3, g); box(0.07, 0.07, 12.2, pl('#dfe5ee', 0.4), -3.4, 5.4, 0, g);
    for (let i = 0; i < 2; i++){ const p = person(v * 2 + i + 1, { still: true }); p.position.set(-1.8, 4.2, -2.5 + i * 4.4); p.rotation.y = -Math.PI / 2; g.add(p); } return ex(g); }
  function createCan(v){ const g = new THREE.Group(), c = pl([C.red, C.blu, C.grn, C.pur][v % 4], 0.3); cyl(1.15, 1.15, 4.4, 24, pl('#dfe5ee', 0.25), 0, 2.2, 0, g); cyl(1.18, 1.18, 2.6, 24, c, 0, 2.1, 0, g); cyl(0.5, 1.1, 0.6, 24, pl('#b8c0d0', 0.3), 0, 4.7, 0, g); cyl(0.38, 0.38, 0.6, 16, c, 0, 5.3, 0, g); ball(g, 0.34, pl('#fffdf0'), 1.16, 2.2, 0, 0.1, 1.4, 1.4); return ex(g); }
  function createBoom(){ const g = new THREE.Group(), k = pl('#3a3f58', 0.5); box(1.8, 3.0, 6.4, k, 0, 1.6, 0, g); for (const z of [-1.9, 1.9]){ const a = cyl(1.1, 1.1, 0.2, 24, pl('#dfe5ee', 0.4), 0.92, 1.4, z, g); a.rotation.z = Math.PI / 2; const b = cyl(0.8, 0.8, 0.26, 24, pl(C.ink), 0.95, 1.4, z, g); b.rotation.z = Math.PI / 2; ball(g, 0.34, pl(C.pnk, 0.3), 1.05, 1.4, z, 0.5, 1, 1); } box(0.2, 0.7, 1.7, lit('#5ad0ff', 1.1), 0.92, 2.4, 0, g); { const q = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.14, 8, 20, Math.PI), pl('#dfe5ee', 0.4)); q.rotation.y = Math.PI / 2; q.position.y = 3.0; g.add(q); } return ex(g); }
  // three rows of cheering friends
  function createStand(v){ const g = new THREE.Group(); for (let i = 0; i < 3; i++){ box(1.3, 0.7 + i * 0.7, 11, pl(['#5ab8e0', '#4aa4d0', '#3a90c0'][i]), 0.9 - i * 1.3, 0.35 + i * 0.35, 0, g); for (let j = 0; j < 5; j++){ if (hash(i * 5 + j + v * 3) < 0.25) continue; const p = person(i * 5 + j * 3 + v, { still: true }); p.position.set(0.9 - i * 1.3, 0.55 + i * 0.7, -4.4 + j * 2.2); p.rotation.y = -Math.PI / 2; g.add(p); } } return ex(g); }

  const HCOL = ['#fff4e0', '#ffd0b8', '#bfe2ee', '#ffe6a0', '#f6c0d0', '#d2eac0'];
  // seaside houses stacked up the hill
  function createSeaHouse(v){ const g = new THREE.Group(), wh = pl('#fffdf5'), gl = pl('#7cc0dc', 0.2), wm = lit('#ffd890', 0.8); for (let n = 0; n < 3; n++){ const k = v * 3 + n, x = -n * 7.5, y = n * 4.4, H = 5 + hash(k) * 2.6, W = 8.2 - n * 0.6, c = pl(HCOL[k % 6], 0.95), rf = pl(['#e06a4a', '#3f8fc4', '#d8553f'][k % 3]), z = n === 1 ? 1.2 : n === 2 ? -1 : 0; box(6.6, H + 5, W, c, x, y + H / 2 - 2.5, z, g);
      if (k % 2){ const q = new THREE.Mesh(new THREE.ConeGeometry(W * 0.74, 2.4, 4), rf); q.rotation.y = Math.PI / 4; q.position.set(x, y + H + 1.2, z); g.add(q); } else { box(6.9, 0.4, W + 0.3, wh, x, y + H + 0.1, z, g); const q = ball(g, 1.9, rf, x, y + H + 0.3, z, 1, 0.9, 1); void q; }
      for (const q of [-W * 0.27, W * 0.27]) for (let f = 0; f < 2; f++){ if (n === 0 && f === 0 && q < 0){ box(0.2, 2.5, 1.5, pl('#2f8fc4'), x + 3.32, y + 1.35, z + q, g); const a = cyl(0.75, 0.75, 0.2, 18, pl('#2f8fc4'), x + 3.32, y + 2.6, z + q, g); a.rotation.z = Math.PI / 2; continue; } box(0.18, 1.5, 1.35, wh, x + 3.32, y + 1.9 + f * 2.5, z + q, g); box(0.24, 1.2, 1.05, hash(k + f * 3 + q) > 0.5 ? wm : gl, x + 3.33, y + 1.9 + f * 2.5, z + q, g); for (const s of [-1, 1]) box(0.14, 1.5, 0.34, pl('#2f8fc4'), x + 3.38, y + 1.9 + f * 2.5, z + q + s * 0.86, g); }
      if (n === 0){ for (let i = 0; i < 4; i++) ball(g, 0.34, pl(i % 2 ? '#ff6fa0' : '#4fae4a'), x + 3.9, 0.5 + (i % 2) * 0.3, z + W * 0.1 + i * 0.5); } } return ex(g); }
  function createRail(){ const g = new THREE.Group(), w = pl('#fffdf5', 0.6), r = pl('#2f8fc4'); for (let i = 0; i < 4; i++){ cyl(0.16, 0.18, 1.1, 12, w, 0, 0.5, -4.5 + i * 3, g); ball(g, 0.2, r, 0, 1.1, -4.5 + i * 3); for (let j = 0; j < 5; j++){ const a = j / 5, b = (j + 1) / 5, f = t => 0.9 - 0.34 * (1 - Math.pow(t * 2 - 1, 2)), q = box(0.07, 0.07, Math.hypot(0.6, f(b) - f(a)) + 0.03, pl('#d8b070'), 0, (f(a) + f(b)) / 2, -4.5 + i * 3 + (a + b) / 2 * 3, g); q.rotation.x = -Math.atan2(f(b) - f(a), 0.6); } } return ex(g); }
  function createBoat(v){ const g = new THREE.Group(), s = pl([C.red, C.blu, C.org][v % 3]), w = pl('#fffdf5'); ball(g, 2.0, s, 0, 0.3, 0, 0.9, 0.42, 2.0); box(2.6, 0.2, 5.6, w, 0, 0.95, 0, g); cyl(0.09, 0.12, 9, 8, pl('#b08a5a'), 0, 5.2, 0.3, g); for (const [a, b, c] of [[0.5, 3.4, w], [-0.2, -2.1, s]]){ const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(b, 0); sh.lineTo(0, 7.4); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), c); q.rotation.y = -Math.PI / 2; q.position.set(0, 1.7, a); g.add(q); } return ex(g); }
  function createGull(){ const g = new THREE.Group(), w = pl('#fffdf5'), k = pl('#5a6478'); ball(g, 0.24, w, 0, 0, 0, 0.8, 0.8, 1.8); ball(g, 0.16, w, 0, 0.12, -0.42); const b = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), pl(C.org)); b.rotation.x = -Math.PI / 2; b.position.set(0, 0.1, -0.64); g.add(b); const wings = [-1, 1].map(s => { const q = new THREE.Group(); q.position.set(s * 0.14, 0.06, 0); g.add(q); box(0.85, 0.05, 0.34, w, s * 0.44, 0, 0, q); box(0.34, 0.05, 0.24, k, s * 0.98, 0, 0.04, q); return q; }); return ex(g, { wings }); }

  const NEON = ['#ff5a7a', '#ffc23a', '#4ad0ff', '#8dff9a', '#c08aff', '#ff8a3a'];
  function createWheel(){ const g = new THREE.Group(), k = pl('#e8e4ff', 0.5), R0 = 15, W = new THREE.Group(); W.position.y = 18.5; g.add(W); for (const s of [-1, 1]){ for (const q of [-1, 1]){ const a = cyl(0.35, 0.5, 20, 12, pl('#6a5cc0', 0.5), s * 1.9, 9.2, q * 4.2, g); a.rotation.x = q * 0.42; } for (const r of [R0, R0 * 0.72]){ const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.20, 8, 60), r === R0 ? lit('#ff8ac0', 1.3) : k); t.rotation.y = Math.PI / 2; t.position.x = s * 1.1; W.add(t); } }
    const cab = []; for (let i = 0; i < 12; i++){ const a = i / 12 * TAU, y = Math.cos(a), z = Math.sin(a); for (const s of [-1, 1]){ const q = box(0.14, R0, 0.14, k, s * 1.1, y * R0 / 2, z * R0 / 2, W); q.rotation.x = a; ball(W, 0.30, lit(NEON[i % 6], 2.0), s * 1.35, y * R0, z * R0); } const p = new THREE.Group(); p.position.set(0, y * R0, z * R0); W.add(p); box(2.2, 1.9, 2.3, pl(NEON[i % 6]), 0, -1.7, 0, p); box(2.3, 0.9, 2.0, lit('#ffe9a8', 0.9), 0, -1.35, 0, p); box(2.5, 0.3, 2.6, pl('#fffdf0'), 0, -0.65, 0, p); cab.push(p); } const h = cyl(1.2, 1.2, 3.2, 20, pl(C.yel, 0.4), 0, 0, 0, W); h.rotation.z = Math.PI / 2; halo(g, '#ff9ad0', 40, 0.20, 1.5, 18.5, 0).rotation.y = Math.PI / 2; return ex(g, { wheel: W, cab }); }
  function createCarousel(){ const g = new THREE.Group(), T = new THREE.Group(); cyl(6.2, 6.4, 0.7, 32, pl('#ff8ac0'), 0, 0.35, 0, g); T.position.y = 0.7; g.add(T); cyl(1.3, 1.3, 5, 20, lit('#ffe2a0', 0.9), 0, 2.5, 0, T); const sg = 12; for (let i = 0; i < sg; i++){ const q = new THREE.Mesh(new THREE.ConeGeometry(7, 3.2, 3, 1, false, i / sg * TAU, TAU / sg), pl(i % 2 ? '#fffdf0' : '#ff5a7a')); q.position.y = 6.6; T.add(q); ball(T, 0.24, lit(NEON[i % 6], 2), Math.sin(i / sg * TAU) * 6.6, 5.1, Math.cos(i / sg * TAU) * 6.6); } ball(g, 0.6, lit(C.yel, 1.4), 0, 9.1, 0); cyl(6.7, 6.7, 0.5, 32, pl(C.yel), 0, 5.1, 0, T);
    for (let i = 0; i < 8; i++){ const a = i / 8 * TAU, p = new THREE.Group(); p.position.set(Math.sin(a) * 4.6, 1.5 + (i % 2) * 0.6, Math.cos(a) * 4.6); p.rotation.y = a + Math.PI / 2; T.add(p); cyl(0.06, 0.06, 5, 8, pl(C.yel, 0.3), 0, 0.6, 0, p); const c = pl(['#fffdf0', '#ffc8e0', '#bfe2ff', '#ffe6a0'][i % 4]); ball(p, 0.5, c, 0, 0, 0, 0.7, 0.8, 1.4); ball(p, 0.28, c, 0, 0.75, -0.85, 0.7, 1, 1.2); const n = cyl(0.17, 0.26, 0.8, 10, c, 0, 0.45, -0.6, p); n.rotation.x = -0.5; ball(p, 0.2, pl(NEON[i % 6]), 0, 0.6, -0.42, 0.5, 1.5, 0.8); for (const x of [-0.22, 0.22]) for (const z of [-0.45, 0.45]) cyl(0.08, 0.07, 0.7, 7, c, x, -0.55, z, p); } return ex(g, { turn: T }); }
  function createTent(v){ const g = new THREE.Group(), A2 = [C.red, '#5b3fe0', '#14a3a0'][v % 3], n = 14; for (let i = 0; i < n; i++){ const a0 = i / n * TAU, m = pl(i % 2 ? '#fffaf0' : A2), q = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.4, 4.2, 2, 1, true, a0, TAU / n), m); q.material.side = THREE.DoubleSide; q.position.y = 2.1; g.add(q); const c = new THREE.Mesh(new THREE.ConeGeometry(6.0, 4.4, 2, 1, true, a0, TAU / n), m); c.position.y = 6.3; g.add(c); } box(0.4, 3, 2.4, lit('#ffd27a', 1.0), 5.1, 1.5, 0, g); cyl(0.07, 0.07, 2, 6, pl('#fffdf0'), 0, 9.3, 0, g); box(0.05, 0.8, 1.4, pl(C.yel), 0, 9.9, 0.7, g); for (let i = 0; i < 12; i++) ball(g, 0.2, lit(NEON[i % 6], 2), Math.sin(i / 12 * TAU) * 5.8, 4.2, Math.cos(i / 12 * TAU) * 5.8); return ex(g); }
  // rolling coaster hills beside the road: 48 m long pieces that join up
  function createCoaster(){ const g = new THREE.Group(), r = lit('#ff6a8a', 0.9), k = pl('#dcd6ff', 0.5), f = z => 9 + 5.5 * Math.sin(z / 48 * TAU), n = 24; for (let i = 0; i < n; i++){ const z0 = -24 + i * 2, z1 = z0 + 2, y0 = f(z0), y1 = f(z1), L = Math.hypot(2, y1 - y0) + 0.05, a = -Math.atan2(y1 - y0, 2); for (const s of [-1, 1]){ const q = box(0.24, 0.24, L, r, s * 0.9, (y0 + y1) / 2, (z0 + z1) / 2, g); q.rotation.x = a; } const t = box(2.1, 0.12, 0.3, k, 0, y0 - 0.18, z0, g); t.rotation.x = a; if (i % 4 === 0){ for (const s of [-1, 1]) cyl(0.16, 0.2, y0 + 1, 8, k, s * 1.1, y0 / 2 - 0.6, z0, g); ball(g, 0.2, lit(C.yel, 2), 1.3, y0 + 0.2, z0); } } return ex(g); }
  function createTrain(){ const g = new THREE.Group(); for (let i = 0; i < 4; i++){ const p = new THREE.Group(); g.add(p); p.name = 'c' + i; box(1.7, 0.9, 2.3, pl(i ? NEON[i] : C.yel, 0.35), 0, 0.6, 0, p); box(1.5, 0.6, 0.3, pl(C.ink), 0, 1.2, 0.9, p); for (const s of [-0.4, 0.4]){ const q = person(i * 2 + (s > 0 ? 1 : 0), { still: true }); q.scale.setScalar(0.8); q.position.set(s, 0.15, 0.2); p.add(q); } } return ex(g, { cars: g.children.slice() }); }
  function createBulbs(v){ const g = new THREE.Group(), k = pl('#5b4fb0', 0.5); for (const s of [-1, 1]) cyl(0.18, 0.22, 6.2, 10, k, s * 5.7, 3.1, 0, g); for (let i = 0; i <= 16; i++){ const a = i / 16 * Math.PI, x = -Math.cos(a) * 5.7, y = 6.1 + Math.sin(a) * 2.0; ball(g, 0.25, lit(NEON[(i + v) % 6], 1.7), x, y, 0); if (i % 4 === 2) halo(g, NEON[(i + v) % 6], 2.6, 0.35, x, y, 0.2); if (i < 16){ const b = (i + 1) / 16 * Math.PI, x2 = -Math.cos(b) * 5.7, y2 = 6.1 + Math.sin(b) * 2.0, q = box(Math.hypot(x2 - x, y2 - y), 0.12, 0.12, k, (x + x2) / 2, (y + y2) / 2, -0.12, g); q.rotation.z = Math.atan2(y2 - y, x2 - x); } } return ex(g); }
  function createBalloons(v){ const g = new THREE.Group(); for (let i = 0; i < 7; i++){ const x = Math.sin(i * 2.1) * 0.9, y = 3.6 + (i % 4) * 0.6, z = Math.cos(i * 2.1) * 0.9; ball(g, 0.48, pl(NEON[(i + v) % 6], 0.25), x, y, z, 1, 1.18, 1); const q = box(0.03, y - 1.2, 0.03, pl('#fffdf0'), x * 0.5, (y + 1.0) / 2, z * 0.5, g); q.rotation.set(z * 0.18, 0, -x * 0.18); } const p = person(v * 3 + 2, { still: true }); p.rotation.y = -Math.PI / 2; g.add(p); return ex(g); }

  function makePools(makePool, V){
    return { kkSchool: makePool(() => createSchool(), 1), kkWall: V(v => createGraffiti(v), 14, 3), kkPipe: V(v => createPipe(v), 10, 3), kkCan: V(v => createCan(v), 8, 4), kkBoom: makePool(() => createBoom(), 4), kkStand: V(v => createStand(v), 6, 2), kkHouse: V(v => createSeaHouse(v), 26, 4), kkRail: makePool(() => createRail(), 32), kkBoat: V(v => createBoat(v), 8, 3), kkGull: makePool(() => createGull(), 8),
      kkWheel: makePool(() => createWheel(), 2), kkCarousel: makePool(() => createCarousel(), 3), kkTent: V(v => createTent(v), 9, 3), kkCoaster: makePool(() => createCoaster(), 9), kkTrain: makePool(() => createTrain(), 2), kkBulbs: V(v => createBulbs(v), 14, 3), kkBalloon: V(v => createBalloons(v), 6, 3),
      kkGate1: makePool(() => createGate('벚꽃 등굣길', '씽씽 달리면 지각은 없다!', '#e86a9a', '#fff0a0'), 1), kkGate2: makePool(() => createGate('야호 스케이트파크', '헬멧 쓰고 신나게!', '#3f4fb0', '#ffc23a'), 1), kkGate3: makePool(() => createGate('바닷가 언덕 마을', '노을이 제일 예쁜 길', '#2f8fc4', '#fff0b0'), 1), kkGate4: makePool(() => createGate('별빛 놀이공원', '오늘 밤은 두 발 다 떼고 놀자', '#7a2fa8', '#ffd23f', true), 1) };
  }

  /* =====================================================================
     5. Light
     ===================================================================== */
  const DAY = ['#2f9be8', '#86d0f6', '#fff0d0', '#8fb07c'], LK = [
    { d: 0, s: DAY, f: '#e4eef6', fd: 0.0015, sun: '#fff4e0', si: 0.92, hi: 0.62 }, { d: 9000, s: DAY, f: '#d8ecf6', fd: 0.0015, sun: '#fff4da', si: 0.92, hi: 0.60 },
    { d: 11000, s: ['#3f86d8', '#f0c090', '#ffe4a4', '#a08a70'], f: '#f6e0bc', fd: 0.0015, sun: '#ffe6b4', si: 0.92, hi: 0.60 }, { d: 13000, s: ['#4a4ab0', '#f4886a', '#ffd070', '#7a5a62'], f: '#f6b888', fd: 0.0016, sun: '#ffd492', si: 0.88, hi: 0.58 },
    { d: 15400, s: ['#3c2f94', '#e65e74', '#ffb860', '#5c3854'], f: '#e29478', fd: 0.0018, sun: '#ffc484', si: 0.84, hi: 0.56 }, { d: 16400, s: ['#201c62', '#84428e', '#f08a70', '#2c2450'], f: '#8a5a88', fd: 0.0020, sun: '#e8aca4', si: 0.74, hi: 0.56 },
    { d: FAIR, s: ['#0a0f34', '#241f6c', '#5a3f9c', '#141a46'], f: '#33306e', fd: 0.0021, sun: '#c0c4ff', si: 0.62, hi: 0.58 }, { d: 99999, s: ['#0a0f34', '#241f6c', '#5a3f9c', '#141a46'], f: '#33306e', fd: 0.0021, sun: '#c0c4ff', si: 0.62, hi: 0.58 }
  ];
  const _ca = new THREE.Color(), _cb = new THREE.Color(), _fog = new THREE.Color(), _sun = new THREE.Color(); let fogD = 0.0015, alive = false, skyQ = -1, skyNow = null;
  function look(d, dt, fresh, mode){
    if (mode === 'day') d = 0; else if (mode === 'sunset') d = 14000; else if (mode === 'night') d = 20000;
    const pick = x => { let i = 0; while (i < LK.length - 2 && x >= LK[i + 1].d) i++; return [LK[i], LK[i + 1], Math.max(0, Math.min(1, (x - LK[i].d) / (LK[i + 1].d - LK[i].d)))]; }, q = Math.floor(d / 400) * 400, night = d >= FAIR;
    if (q !== skyQ || !skyNow){ skyQ = q; const [A, B, t] = pick(night ? FAIR : Math.min(q, 16400)); skyNow = A.s.map((c, i) => '#' + _ca.set(c).lerp(_cb.set(B.s[i]), t).getHexString()).concat([!night, d >= SEA && d < FAIR ? 'coast' : d < PARK ? 'country_hills' : 'anime_neon_city', night ? 'night_highway' : 'ocean_open']); }
    const [A, B, t] = pick(d), k = fresh || !alive ? 1 : Math.min(1, dt * 2.2); alive = true; _fog.lerp(_ca.set(A.f).lerp(_cb.set(B.f), t), k); _sun.lerp(_ca.set(A.sun).lerp(_cb.set(B.sun), t), k); fogD += (lerp(A.fd, B.fd, t) - fogD) * k; COMMON.uFog.value.copy(_fog); COMMON.uFogD.value = fogD;
    const phase = night ? 'night' : d >= 11800 ? 'sunset' : 'day', W = waterMat.uniforms; if (phase === 'sunset'){ W.uA.value.set('#4a6aa8'); W.uB.value.set('#8a7ab0'); W.uGl.value.set('#ffd890'); } else if (night){ W.uA.value.set('#1c2a5c'); W.uB.value.set('#2a3f7c'); W.uGl.value.set('#ffd98a'); } else { W.uA.value.set('#2f9fd0'); W.uB.value.set('#58c4e4'); W.uGl.value.set('#f4fcff'); }
    return { zone: zoneOf(d), rig: 'delivery_' + phase, phase, sky: skyNow, fog: _fog, fogD, sun: _sun, si: lerp(A.si, B.si, t), hi: lerp(A.hi, B.hi, t), outside: !night, horizon: true };
  }

  /* =====================================================================
     6. Frame update
     ===================================================================== */
  let boomT = 0;
  function update(ctx){
    const { scene, pools: P, sample, meD, dt, now } = ctx, E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit; build(scene); smp = sample; { let m = 0; for (let i = 0; i <= 22; i++){ const d = meD - 20 + i * 21; if (d > SEA && d < FAIR) m = Math.min(m, sample(Math.max(d, meD - 20)).y); } seaY = m - 5.5; }
    const R4 = (s, a, b, f) => s.update(sample, meD, a, b, f);
    R4(S.r1, -40, PARK, roadP); R4(S.r2, PARK, SEA, roadP); R4(S.r3, SEA, FAIR, roadP); R4(S.r4, FAIR, END + 420, roadP); R4(S.g1, -40, PARK, ground(22, 34)); R4(S.g2, PARK, SEA, ground(0, 0)); R4(S.g3, SEA, FAIR, hillR); R4(S.cliff, SEA, FAIR, cliffP); R4(S.sea, SEA + 24, FAIR - 24, seaP); R4(S.g4, FAIR, END + 420, ground(0, 0));
    R4(S.wL1, -40, PARK, walkP(-1)); R4(S.wR1, -40, PARK, walkP(1)); R4(S.wL2, PARK, SEA, walkP(-1)); R4(S.wR2, PARK, SEA, walkP(1)); R4(S.wR3, SEA, FAIR, walkP(1)); R4(S.wL4, FAIR, END + 420, walkP(-1)); R4(S.wR4, FAIR, END + 420, walkP(1));
    const sd = s => s % 2 === 0 ? -1 : 1, turn = s => sd(s) < 0 ? 0 : Math.PI, place = (m, d, lat, ry, y) => { if (d < meD - 60 || d > meD + 448) return null; const sp = sample(Math.max(d, meD - 22)), c = Math.cos(sp.yaw), n = Math.sin(sp.yaw); m.visible = true; m.position.set(sp.x + c * (lat || 0), sp.y + (y || 0), sp.z - n * (lat || 0)); m.rotation.set(0, -sp.yaw + (ry || 0), 0); return m; }, one = (pool, d, lat, ry, y) => { ensure(pool); return d < meD - 24 ? null : place(pool[0], d, lat, ry, y); };
    const clear = (d, r) => { for (let i = 0; i < 7; i++) if (Math.abs(d - DROPS[i][0]) < r || Math.abs(d - rampAt(i)) < r + 4) return false; return true; };
    const folk = (gap, a, b, lat, s0) => grid(ctx, P.dlFolk, gap, 7, a, b, (s, d) => clear(d, 6) ? [(s0 || (hash(s * 1.9) < 0.5 ? -1 : 1)) * (lat + hash(s * 3.7) * 1.3), 0.18 + Math.abs(Math.sin(now * 6 + s)) * 0.10, Math.PI, 0, Math.sin(now * 6 + s) * 0.05] : null);
    if (meD < PARK + 30){
      one(P.kkGate1, 24); for (const d of [620, 3700]) if (d > meD - 24 && d < meD + 448) one(P.kkSchool, d, -33, 0, 0);
      grid(ctx, P.cherry, 13, 6, 0, PARK - 12, (s, d) => clear(d, 5) ? [sd(s) * (7.7 + hash(s) * 0.6), 0.1, hash(s) * 6, 0, 0] : null); const sc = d => Math.abs(d - 620) > 46 && Math.abs(d - 3700) > 46;
      grid(ctx, P.dlVilla, 17, 9, 0, PARK - 20, (s, d) => sd(s) < 0 && !sc(d) ? null : [sd(s) * 20, 0.1, turn(s)]); grid(ctx, P.dlWall, 12.2, 5, 0, PARK - 10, (s, d) => sd(s) < 0 && !sc(d) ? null : [sd(s) * 10.8, 0.1, turn(s)]); grid(ctx, P.dlApt, 52, 30, 60, PARK, (s, d) => sd(s) < 0 && !sc(d) ? null : [sd(s) * 48, 2, turn(s)]);
      folk(19, 30, PARK - 10, 6.2); grid(ctx, P.dlCat, 110, 60, 60, PARK - 10, s => [sd(s) * 6.2, 0.19, sd(s) * 1.2]);
    }
    if (meD > PARK - 460 && meD < SEA + 30){
      one(P.kkGate2, PARK + 5); grid(ctx, P.kkWall, 32, 12, PARK + 14, SEA - 14, s => [sd(s) * 11.6, 0.05, turn(s)]); grid(ctx, P.kkPipe, 46, 34, PARK + 20, SEA - 20, s => [sd(s + 1) * 16.5, 0, turn(s + 1)]); grid(ctx, P.kkCan, 58, 22, PARK + 20, SEA - 10, s => [sd(s + 1) * 10.6, 0.1, hash(s) * 6]); grid(ctx, P.kkBoom, 126, 70, PARK + 20, SEA - 20, s => [sd(s) * 9.2, 0.19, turn(s)]);
      for (let i = 2; i < 4; i++) grid(ctx, P.kkStand, 14, 3, rampAt(i) - 32, rampAt(i) + 44, s => [sd(s) * 9.6, 0.19, turn(s)]);
      grid(ctx, P.palm, 27, 5, PARK + 12, SEA - 10, (s, d) => clear(d, 8) ? [sd(s) * 7.6, 0.1, hash(s) * 6] : null); grid(ctx, P.dlFlags, 74, 48, PARK + 20, SEA - 20, (s, d) => clear(d, 16) ? [0, 0] : null); folk(23, PARK + 14, SEA - 10, 6.3); for (const [pool, ph] of [[P.citySkyA, 10], [P.citySkyC, 64]]) grid(ctx, pool, 92, ph, PARK, SEA - 40, s => [sd(s) * 58, -2]);
      for (const m of P.kkBoom) if (m.visible){ const k = 1 + Math.max(0, Math.sin(now * 12)) * 0.05; m.scale.set(1, k, 1); }
    }
    if (meD > SEA - 460 && meD < FAIR + 30){
      one(P.kkGate3, SEA + 6); grid(ctx, P.kkHouse, 10.6, 6, SEA + 16, FAIR - 14, s => [14.4, 0.1, Math.PI]); grid(ctx, P.kkRail, 12, 5, SEA + 12, FAIR - 12, () => [-5.9, 0, 0]); grid(ctx, P.palm, 36, 20, SEA + 20, FAIR - 20, (s, d) => clear(d, 8) ? [6.9, 0.1, hash(s) * 6] : null); folk(31, SEA + 14, FAIR - 10, 6.4, 1); grid(ctx, P.dlCat, 74, 30, SEA + 20, FAIR - 20, s => [-5.5, 0.05, 1.3]); grid(ctx, P.dlLamp, 44, 12, SEA + 14, FAIR - 14, () => [-5.55, 0, 0]);
      ensure(P.kkBoat).forEach((m, i) => { const d = Math.floor((meD + 40) / 90) * 90 + i * 90 * 0.5 + 20; if (d < SEA + 60 || d > FAIR - 60 || i >= P.kkBoat.length) return; const s = Math.round((d - 20) / 45), q = P.kkBoat[((s % 8) + 8) % 8], sp = sample(d); if (d < meD - 20 || d > meD + 440) return; const lat = -48 - hash(s) * 90; q.visible = true; q.position.set(sp.x + Math.cos(sp.yaw) * lat, seaY + Math.sin(now * 1.2 + s) * 0.25, sp.z - Math.sin(sp.yaw) * lat); q.rotation.set(0, hash(s * 3) * 6, Math.sin(now * 0.9 + s) * 0.07); q.scale.setScalar(1.4); });
      ensure(P.lighthouseRed); for (const d of [12600, 15300]) if (d > meD - 20 && d < meD + 440){ const sp = sample(d), m = P.lighthouseRed[0], lat = -42; m.visible = true; m.scale.setScalar(1.8); m.position.set(sp.x + Math.cos(sp.yaw) * lat, seaY - 0.5, sp.z - Math.sin(sp.yaw) * lat); m.rotation.y = -sp.yaw; }
      ensure(P.kkGull).forEach((m, i) => { const d = meD + 18 + i * 13 + Math.sin(now * 0.3 + i) * 8; if (d < SEA + 30 || d > FAIR - 30) return; const sp = sample(d), lat = -9 - (i % 4) * 4 + Math.sin(now * 0.5 + i * 2) * 3; m.visible = true; m.position.set(sp.x + Math.cos(sp.yaw) * lat, sp.y + 4.5 + (i % 3) * 1.6 + Math.sin(now * 0.8 + i) * 0.7, sp.z - Math.sin(sp.yaw) * lat); m.rotation.set(0, -sp.yaw + Math.sin(now * 0.5 + i) * 0.4, Math.sin(now * 0.5 + i * 2) * 0.2); m.userData.wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * (0.15 + Math.sin(now * 5 + i * 1.7) * 0.42); }); });
      for (const m of P.dlCat) if (m.visible && m.userData.tail) m.userData.tail.rotation.x = 0.35 + Math.sin(now * 2.4 + m.position.x) * 0.3;
    }
    if (meD > FAIR - 460){
      one(P.kkGate4, FAIR + 8); ensure(P.kkWheel); [[17250, -42, 0], [20300, 42, 1], [21900, -42, 0]].forEach(([d, lat, i]) => { if (d > meD - 60 && d < meD + 448 && !(i === 0 && d === 17250 && meD > 19000)) place(P.kkWheel[i], d, lat, 0, 0); });
      for (const m of P.kkWheel) if (m.visible){ m.userData.wheel.rotation.x = now * 0.16; m.userData.cab.forEach(c => { c.rotation.x = -now * 0.16; }); }
      grid(ctx, P.kkCarousel, 178, 96, FAIR + 30, END + 300, s => [sd(s) * 18.5, 0.1, 0]); for (const m of P.kkCarousel) if (m.visible) m.userData.turn.rotation.y = now * 0.5;
      grid(ctx, P.kkTent, 52, 30, FAIR + 20, END + 360, (s, d) => Math.abs((d - 96) % 178 - 0) < 15 || Math.abs((d - 96) % 178 - 178) < 15 ? null : [sd(s) * 17, 0.05, turn(s)]); grid(ctx, P.kkCoaster, 48, 24, 17520, 20064, () => [31, 0, 0]);
      const cd = 17520 + ((now * 15) % 2500), near = meD > 17000 && meD < 20000 ? 17520 + (((meD - 17520 + 40 + (now * 9) % 260) % 2500) + 2500) % 2500 : cd; if (near > meD - 20 && near < meD + 440 && near > 17560 && near < 20030){ ensure(P.kkTrain); const T = P.kkTrain[0], sp = sample(near); T.visible = true; T.position.set(0, 0, 0); T.rotation.set(0, 0, 0); void sp; T.userData.cars.forEach((c, i) => { const d = near - i * 2.7, q = sample(d), z = -((d - 24) % 48 - 0), y = 9 + 5.5 * Math.sin(z / 48 * TAU), sl = -5.5 * Math.cos(z / 48 * TAU) * TAU / 48; c.position.set(q.x + Math.cos(q.yaw) * 31, q.y + y, q.z - Math.sin(q.yaw) * 31); c.rotation.order = 'YXZ'; c.rotation.set(Math.atan(sl), -q.yaw, 0); }); }
      grid(ctx, P.kkBulbs, 33, 26, FAIR + 24, END - 30, (s, d) => clear(d, 12) ? [0, 0] : null); grid(ctx, P.dlStallN, 25, 15, FAIR + 16, END + 120, (s, d) => clear(d, 8) ? [sd(s) * 8.1, 0.18, turn(s)] : null); grid(ctx, P.dlLampN, 23, 10, FAIR + 14, END + 300, s => [sd(s) * 5.75, 0.18, turn(s)]); folk(13, FAIR + 12, END + 90, 6.5); grid(ctx, P.kkBalloon, 64, 44, FAIR + 30, END - 10, s => [sd(s) * 6.6, 0.19, turn(s)]);
    }
    /* the next YAHO arch and the next ramp */
    let n = DROPS.findIndex(q => meD < q[1]); arch.visible = ramp.visible = false; if (n >= 0){ const a = DROPS[n][0], r = rampAt(n), put = (m, d) => { if (d < meD - 24 || d > meD + 448) return; const sp = sample(d); m.visible = true; m.position.set(sp.x, sp.y, sp.z); m.rotation.order = 'YXZ'; m.rotation.set(m === ramp ? Math.atan((sample(d - 3).y - sample(d + 3).y) / -6) : 0, -sp.yaw, 0); }; put(arch, a); put(ramp, r); rampI = n; }
    if (E && dt > 0){ const R = Math.random, z = zoneOf(meD);
      if (z === 'school' && R() < dt * 20){ const p = sample(meD + 4 + R() * 36), x = (R() - 0.5) * 17; E(p.x + x, p.y + 3.5 + R() * 3, p.z, (R() - 0.5) * 0.8, -0.5, 0.3, { g: 0.35, life: 4.2, size: 0.055, shape: 1, color: R() < 0.5 ? '#ffb6cf' : '#ffe0ec' }); }
      if (z === 'fair'){ boomT -= dt; if (boomT <= 0){ boomT = meD > END - 1600 ? 0.45 + R() * 0.5 : 1.8 + R() * 2; const p = sample(Math.min(meD + 90 + R() * 80, meD + 200)), x = p.x + (R() < 0.5 ? -1 : 1) * (10 + R() * 38), y = p.y + 24 + R() * 14, c = NEON[(R() * 6) | 0]; for (let i = 0; i < 64; i++){ const a = R() * TAU, u = R() * 2 - 1, q = Math.sqrt(1 - u * u), v = 9 + R() * 3; E(x, y, p.z, Math.cos(a) * q * v, u * v, Math.sin(a) * q * v, { g: 3, life: 1.5 + R() * 0.6, size: 0.42, shape: 0, glow: 1, color: i % 4 ? c : '#fff6d0' }); } } }
      if (meD > END - 260 && R() < dt * 40){ const p = sample(Math.min(END + 20, meD + 6 + R() * 40)); E(p.x + (R() - 0.5) * 14, p.y + 7 + R() * 4, p.z, R() - 0.5, -0.5, 0, { g: 0.9, life: 3.2, size: 0.10 + R() * 0.06, shape: 6, color: NEON[(R() * 6) | 0] }); }
    }
  }
  function hide(){ alive = false; skyNow = null; if (S){ for (const k in S) S[k].hide(); arch.visible = ramp.visible = false; } }

  window.FUNRIDE_KICK = { BOARD_KITS, BOARD_KIT_LIST, getBoardKit, rivalBoard, pickRivals, createRider3D, animateRider3D, makePools, look, update, hide, zoneOf, play, hud, newState, snapshot, boost, rivalGlides, toggleHold, fillResult, dropIn, DROPS, rampAt, best, camLift };
})();
