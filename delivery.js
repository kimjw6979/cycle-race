/* =========================================================================
   FUN-RIDE 3D (펀라) — Event Game: Bicycle Delivery Rider 24km (delivery.js v32)
   Eight orders, one every 3 km: ride through the PICK UP arch, carry the food,
   ride through the delivery arch before the promised time.
     0-6km market street (day) | 6-12km hillside homes (sunset)
     12-14.4km park descent    | 14.4-18km riverside | 18-24km night market
   - Late is never game over: only the stars and the tip go down
   - The promised time comes from the recommended cadence on the real gradient,
     so it is fair on climbs, descents and with every dial setting
   - Heavier food is slower uphill (and the promised time knows it)
   Needs mine_race.js (ribbons, grid, metal helpers). Riders are the normal cyclists.
   ========================================================================= */
(function(){
  const GFX = window.FUNRIDE_GFX, ST = window.FUNRIDE_STRIP, MN = window.FUNRIDE_MINE;
  if (!GFX || !ST || !MN) return;
  const { Strip, stripMaterial, COMMON, lerp, sstep, hash } = ST, { mat, lit, box, cyl, halo, haloTex, grid, ensure } = MN;
  const TAU = Math.PI * 2, LEG = 3000, HILL = 6000, PARK = 12000, RIVER = 14400, NIGHT = 18000, END = 24000;
  const zoneOf = d => d < HILL ? 'market' : d < PARK ? 'hill' : d < RIVER ? 'park' : d < NIGHT ? 'river' : 'night';

  /* =====================================================================
     1. Orders
     ===================================================================== */
  const ORDERS = [
    { icon:'🍢', food:'떡볶이 1인분',      shop:'엄마손 분식',   to:'은행나무 세탁소',     kg:1,  fee:3000, tip:1000, color:'#f0414f' },
    { icon:'🥟', food:'왕만두 3판',        shop:'김 모락 만두',   to:'시장 끝 문방구',      kg:2,  fee:3000, tip:1500, color:'#ff8a1f' },
    { icon:'🍜', food:'짜장면 4그릇',      shop:'동네 중국집',   to:'빨간 벽돌 빌라',      kg:4,  fee:3500, tip:2000, color:'#c8322e' },
    { icon:'🍱', food:'도시락 10개',       shop:'정성 도시락',   to:'언덕 위 하늘아파트',  kg:6,  fee:4000, tip:2500, color:'#2fa36b', hill:true },
    { icon:'🍧', food:'눈꽃빙수 3개',      shop:'눈꽃 빙수',     to:'강변 피크닉 돗자리',  kg:3,  fee:3500, tip:2500, color:'#2f8ff0',
      say: { 5: '하나도 안 녹았어요! 눈꽃 그대로예요!', 4: '살짝 녹았는데 그게 더 맛있네요!', 3: '빙수랑 우유 사이 어딘가네요…', 2: '빙수를 시켰는데 주스가 왔어요…', 1: '팥물… 시원하게 마실게요!' } },
    { icon:'🍕', food:'피자 5판',          shop:'화덕 피자',     to:'강변 농구장',         kg:7,  fee:4000, tip:3000, color:'#e8553a' },
    { icon:'🍗', food:'치킨 5마리',        shop:'바삭 치킨',     to:'언덕 위 별빛아파트',  kg:9,  fee:4500, tip:3500, color:'#ffb61f', hill:true },
    { icon:'🎉', food:'치킨 10마리 + 콜라', shop:'잔치 통닭',     to:'야시장 축제 무대',    kg:12, fee:5000, tip:5000, color:'#9a5cf0' }
  ];
  const pickAt = i => i * LEG + 60, dropAt = i => (i + 1) * LEG - 90;
  const DOOR = 25;                                                 // the customer waits this far past the arch, in full view
  const TIP_RATE = [0, 0, 0.1, 0.3, 0.6, 1];                       // index = stars
  const starsFor = late => late <= 0 ? 5 : late <= 20 ? 4 : late <= 50 ? 3 : late <= 100 ? 2 : 1;
  const SLACK = { easy: 1.15, normal: 1.05, hard: 1.01, pro: 0.99 };
  const REVIEW = {
    5: ['아직도 뜨끈뜨끈해요! 최고!', '문 열자마자 도착… 순간이동 하셨어요?', '사장님보다 기사님 단골 할래요!', '자전거 맞아요? 로켓 아니고요?'],
    4: ['조금 늦었지만 맛있어요!', '배고파서 창밖만 봤어요. 그래도 감사합니다!'],
    3: ['젓가락 들고 기다렸어요…', '기다리다 물 세 컵 마셨어요.'],
    2: ['라면 끓일 뻔했어요…', '제 배에서 천둥이 쳤습니다.'],
    1: ['어… 제가 뭘 시켰더라?', '그래도 와 주셔서 감사해요. 다음엔 힘내요!']
  };
  const won = n => Math.round(n).toLocaleString('ko-KR') + '원', starText = n => '★'.repeat(n) + '☆'.repeat(5 - n);
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* Extra weight only hurts uphill */
  const load = (kg, g) => 1 - Math.max(0, Math.min(1, g / 6)) * kg / (80 + kg);

  function newState(race, saved){
    const me = race.riders[0];
    if (saved && saved.dlv && Array.isArray(saved.dlv.res)) return Object.assign({ shown: -1 }, saved.dlv, { res: saved.dlv.res.slice(), table: null });
    let i = 0; while (i < ORDERS.length && pickAt(i) < me.d) i++;
    return { i, carry: false, el: 0, limit: 0, res: [], money: 0, tips: 0, streak: 0, best: 0, table: null, shown: -1 };
  }
  const snapshot = race => { const q = race.dlv; return q ? { i: q.i, carry: q.carry, el: q.el, limit: q.limit, res: q.res.slice(), money: q.money, tips: q.tips, streak: q.streak, best: q.best } : undefined; };
  const carrying = race => race && race.dlv && race.dlv.carry ? ORDERS[race.dlv.i] : null;
  /* speed factor for the player's load */
  const drag = (race, g) => { const o = carrying(race); return o ? load(o.kg, g) : 1; };

  /* seconds still needed from every 20 m mark to the door at the recommended pace */
  function makeTable(i, api){
    const a = pickAt(i), b = dropAt(i), n = Math.ceil((b - a) / 20), t = new Float32Array(n + 1);
    for (let k = n - 1; k >= 0; k--){ const d = a + k * 20, g = api.gradeAt(d); t[k] = t[k + 1] + Math.min(20, b - d) / Math.max(1.2, api.paceAt(g) * load(ORDERS[i].kg, g)); }
    return t;
  }
  const needFrom = (q, d) => { const t = q.table; if (!t) return 0; const x = Math.max(0, Math.min(t.length - 1, (d - pickAt(q.i)) / 20)), k = Math.floor(x); return k >= t.length - 1 ? 0 : lerp(t[k], t[k + 1], x - k); };
  /* seconds in hand (+) or behind (-) if the rider keeps to the recommended pace from here */
  const slack = (q, d) => q.limit - q.el - needFrom(q, d) * 0.99;

  function play(race, me, prev, dt, api){
    const q = race.dlv || (race.dlv = newState(race)), Y = race.arcade;
    if (q.i >= ORDERS.length) return;
    const o = ORDERS[q.i];
    if (!q.carry){
      if (me.d < pickAt(q.i)) return;
      q.carry = true; q.el = 0; q.table = makeTable(q.i, api); q.limit = Math.round(q.table[0] * (SLACK[api.diff] || 1.1) + (q.i === 0 ? 12 : 4)); q.warned = false; q.half = false;
      api.SoundFX.orderChime(); api.ring(`${o.icon} 픽업 완료! ${o.food}`);
      api.toast(`${o.icon} ${o.to}까지 ${mmss(q.limit)} 안에! ${o.hill ? '⛰️ 언덕 배달 · 팁 2배' : ''}`, 3.6);
      api.say(`${o.food} 픽업 완료! ${o.to}까지 ${Math.round(q.limit / 60 * 2) / 2}분 안에 갑니다!${o.hill ? ' 언덕 배달이라 팁이 두 배예요!' : ''}`);
      return;
    }
    if (!q.table) q.table = makeTable(q.i, api);      // after "resume ride"
    q.el += dt;
    const s = slack(q, me.d), left = dropAt(q.i) - me.d;
    if (!q.warned && s < -4 && q.el > 25 && left > 250){ q.warned = true; api.toast('⏰ 이대로면 지각이에요! 조금만 더 밟아 주세요!', 3); api.say('이대로면 늦겠어요! 조금만 더 밟아 볼까요?'); api.SoundFX.beep(420, 0.12, 0.08, 'triangle'); }
    if (!q.half && left < 400 && left > 100){ q.half = true; api.toast(`📍 ${o.to}까지 400m!`, 2.2); }
    if (left > 0) return;
    /* delivered */
    const late = q.el - q.limit, st = starsFor(late), tip = Math.round(o.tip * (o.hill ? 2 : 1) * TIP_RATE[st] / 100) * 100, early = st === 5 ? Math.min(1500, Math.floor(-late / 5) * 100) : 0;
    q.streak = st === 5 ? q.streak + 1 : 0; q.best = Math.max(q.best, q.streak);
    const combo = q.streak >= 2 ? Math.min(3000, (q.streak - 1) * 500) : 0, pay = o.fee + tip + early + combo;
    q.money += pay; q.tips += tip + early + combo;
    q.res.push({ i: q.i, st, late: Math.round(late), pay });
    const R = REVIEW[st], rv = (o.say && o.say[st]) || R[(q.i * 3 + Math.floor(race.t)) % R.length];
    fly = { t: 0, from: me.d, lane: me.lane || 0, i: q.i, st }; guestSay(rv, st);
    api.SoundFX.doorbell(); setTimeout(() => api.SoundFX.cashRegister(), 480);
    api.ring(`${starText(st)}  +${won(pay)}`);
    api.toast(`${o.icon} 배달 완료! “${rv}”${combo ? ` · 🔥 ${q.streak}연속 별 다섯 개 +${won(combo)}` : ''}`, 4.2);
    api.say(st === 5 ? `배달 완료! 별 다섯 개예요! ${rv}` : `배달 완료! 별 ${['', '한', '두', '세', '네'][st]} 개. 다음 배달에서 만회해 봐요!`);
    if (Y){ Y.sessionPts += st * 60; Y.combo += st >= 4 ? 2 : 1; Y.fever = Math.min(100, Y.fever + st * 8); }
    q.carry = false; q.table = null; q.i++;
  }

  const avgStars = q => q.res.length ? q.res.reduce((a, b) => a + b.st, 0) / q.res.length : 0;
  const rankOf = a => a >= 4.9 ? '👑 전설의 라이더' : a >= 4.3 ? '🏅 동네 에이스' : a >= 3.5 ? '🚴 믿음직한 라이더' : a >= 2.5 ? '🌱 성장하는 라이더' : '🐢 여유로운 라이더';

  /* ---- order card under the route bar ---- */
  function hud(race, card){
    if (!card) return;
    const q = race.dlv; card.hidden = !q || race.state === 'count' && race.riders[0].d < 1; if (card.hidden) return;
    const me = race.riders[0], $ = k => card.querySelector('[data-k=' + k + ']'), set = (k, t) => { const e = $(k); if (e.textContent !== t) e.textContent = t; };
    const done = q.i >= ORDERS.length, o = ORDERS[Math.min(q.i, ORDERS.length - 1)];
    set('money', '💰 ' + won(q.money)); set('no', done ? '8/8' : `${q.i + 1}/8`);
    if (done){ card.className = 'dlv-card ok'; set('icon', '🏁'); set('title', '모든 배달 완료! 피니시까지 질주!'); set('time', ''); set('stars', starText(Math.round(avgStars(q)))); set('left', `평균 ★${avgStars(q).toFixed(1)}`); $('fill').style.width = '100%'; return; }
    set('icon', o.icon);
    if (!q.carry){ card.className = 'dlv-card wait'; set('title', `${o.shop}에서 픽업`); set('time', `${Math.max(0, Math.round(pickAt(q.i) - me.d))}m`); set('stars', o.food); set('left', `${o.kg}kg · 팁 ${won(o.tip * (o.hill ? 2 : 1))}`); $('fill').style.width = '0%'; return; }
    const s = slack(q, me.d), over = q.el - q.limit, left = Math.max(0, dropAt(q.i) - me.d), st = starsFor(Math.max(over, -s));
    card.className = 'dlv-card ' + (over > 0 ? 'late' : s < 0 ? 'hurry' : 'ok');
    set('title', `${o.food} → ${o.to}`); set('time', over > 0 ? `+${mmss(over)}` : mmss(-over));
    set('stars', starText(st)); set('left', `${left >= 1000 ? (left / 1000).toFixed(1) + 'km' : Math.round(left) + 'm'} · ${over > 0 ? '지각 중' : s >= 0 ? `여유 ${Math.round(s)}초` : `${Math.round(-s)}초 부족`}`);
    $('fill').style.width = `${Math.max(0, Math.min(100, (me.d - pickAt(q.i)) / (dropAt(q.i) - pickAt(q.i)) * 100)).toFixed(1)}%`;
  }

  /* ---- pay slip on the result sheet ---- */
  function fillResult(race, el, bestMoney){
    if (!el) return; const q = race.dlv; el.hidden = !q; if (el.hidden) return;
    const a = avgStars(q);
    el.innerHTML = `<div class="dlv-sum"><b>${won(q.money)}</b><span>${q.res.length ? `${rankOf(a)} · 평균 ★${a.toFixed(1)} · ${q.res.length}/8건 배달` : '배달 완료 전 종료'}${bestMoney ? ` · ${bestMoney}` : ''}</span></div>`
      + `<div class="dlv-list">${q.res.map(r => { const o = ORDERS[r.i]; return `<div class="dlv-row"><span>${o.icon} ${o.food}</span><span class="dlv-st">${starText(r.st)}</span><span>${r.late > 0 ? `${r.late}초 지각` : `${-r.late}초 빠름`}</span><b>${won(r.pay)}</b></div>`; }).join('')}</div>`;
  }

  /* =====================================================================
     2. Painted surfaces
     ===================================================================== */
  function paint(w, h, fn){ const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  const surf = (map, rough, ground) => { const m = new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.3 }); m.defines = { STANDARD: '', GFX_GROUND: ground ? '1.0' : '0.55', GFX_MIXB: '0.0', GFX_RIM: '0.10', GFX_PAINT: '' }; return m; };
  const speck = (g, w, h, n, cols, a, b) => { for (let i = 0; i < n; i++){ g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(hash(i * 1.7) * w, hash(i * 2.9) * h, a + hash(i * 3.3) * b, 0, 7); g.fill(); } };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const edges = (g, w, h, c) => { g.fillStyle = c; g.fillRect(26, 0, 18, h); g.fillRect(w - 44, 0, 18, h); };
  const SURF = {
    // market street: warm block paving with a coloured guide band
    rMarket: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#a98f78'; g.fillRect(0, 0, w, h); const C = ['#dcc4a2', '#d2b792', '#e4cfae', '#cbb08c'];
      for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++){ g.fillStyle = C[Math.floor(hash(y * 7.1 + ((x + 8) % 8) * 3.7) * 4)]; g.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); }
      for (const x of [70, w - 134]) for (let y = 0; y < 16; y++){ g.fillStyle = y % 2 ? '#e8836a' : '#f2b25c'; g.fillRect(x + 3, y * 64 + 3, 58, 58); }
      speck(g, w, h, 500, ['rgba(255,255,255,.16)', 'rgba(90,60,40,.12)'], 2, 4);
    }), 0.9),
    // hillside lane: fresh asphalt, yellow centre line, slow-down chevrons
    rHill: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#77819a'; g.fillRect(0, 0, w, h); speck(g, w, h, 2200, ['rgba(24,28,44,.22)', 'rgba(200,212,236,.18)'], 1.5, 3.2); edges(g, w, h, '#fff8e0');
      g.fillStyle = '#ffd23f'; g.fillRect(w / 2 - 20, 0, 12, h); g.fillRect(w / 2 + 8, 0, 12, h);
      g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 26; for (const y of [500, 620]) for (const x of [270, 760]){ g.beginPath(); g.moveTo(x - 90, y + 60); g.lineTo(x, y); g.lineTo(x + 90, y + 60); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.80)'; g.textAlign = 'center'; g.font = '900 150px sans-serif'; g.fillText('천천히', 262, 1500); g.fillText('천천히', 768, 1500);
    }), 0.9),
    // riverside cycle path
    rRiver: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#c9634c'; g.fillRect(0, 0, w, h); g.fillStyle = '#4f9f86'; g.fillRect(w * 0.70, 0, w * 0.30, h); speck(g, w, h, 2400, ['rgba(70,20,16,.18)', 'rgba(255,226,206,.20)'], 1.5, 3); edges(g, w, h, '#fffdf0');
      g.fillStyle = '#fffdf0'; g.fillRect(w * 0.70 - 9, 0, 18, h); for (let y = 0; y < h; y += 512) g.fillRect(w * 0.35 - 8, y, 16, 270);
      g.strokeStyle = '#fffdf0'; g.lineWidth = 15; const y = 1180, x = 200; for (const q of [-74, 74]){ g.beginPath(); g.arc(x + q, y, 54, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - 74, y); g.lineTo(x - 30, y - 84); g.lineTo(x + 42, y - 84); g.lineTo(x + 74, y); g.moveTo(x - 30, y - 84); g.lineTo(x + 4, y); g.lineTo(x + 42, y - 84); g.moveTo(x + 42, y - 84); g.lineTo(x + 34, y - 122); g.lineTo(x + 66, y - 126); g.stroke();
    }), 0.9),
    // night market asphalt with puddles of neon paint
    rNight: () => surf(paint(1024, 2048, (g, w, h) => {
      g.fillStyle = '#4b5072'; g.fillRect(0, 0, w, h); speck(g, w, h, 2200, ['rgba(12,14,32,.26)', 'rgba(170,180,240,.18)'], 1.5, 3.2); edges(g, w, h, '#ffe9b0');
      for (let y = 0; y < h; y += 512){ g.fillStyle = '#ffe9b0'; g.fillRect(w / 2 - 9, y + 60, 18, 260); }
      for (const [x, y, r, c] of [[240, 300, 170, '#ff5fb0'], [800, 760, 190, '#38d6ff'], [260, 1240, 200, '#ffb020'], [780, 1720, 180, '#9a6bff']]){ const q = g.createRadialGradient(x, y, 10, x, y, r); q.addColorStop(0, c + '66'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    }), 0.85),
    walk: (a, b, c) => surf(paint(512, 512, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++){ g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 128 + 3, y * 64 + 3, 122, 58); } }), 0.92),
    plaza: (a, b) => surf(paint(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 5; for (let i = 0; i <= 4; i++){ g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } speck(g, w, h, 220, ['rgba(255,255,255,.10)', 'rgba(40,40,60,.08)'], 2, 4); }), 0.95, true),
    grass: () => surf(paint(1024, 1024, (g, w, h) => {
      g.fillStyle = '#86c65a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(160,216,100,.40)'; g.fillRect(0, 0, w, h / 2);
      for (let i = 0; i < 1300; i++){ const x = hash(i * 1.3) * w, y = hash(i * 2.7) * h, l = 9 + hash(i) * 15; g.strokeStyle = i % 3 ? 'rgba(70,146,56,.40)' : 'rgba(206,240,140,.46)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (hash(i * 7) - 0.5) * 11, y - l); g.stroke(); }
    }), 0.95, true)
  };
  const waterMat = stripMaterial(`
    uniform vec3 uA, uB, uGl;
    void main(){
      vec2 p = vec2( vI.x * 0.030, vI.z * 0.016 );
      float a = nz( p + vec2( uTime * 0.010, uTime * 0.016 ) ).r, b = nz( p * 2.3 - vec2( uTime * 0.014, 0.0 ) ).g, k = a * 0.6 + b * 0.4;
      vec3 c = mix( uA, uB, smoothstep( 0.42, 0.46, k ) ); c = mix( c, uGl, smoothstep( 0.575, 0.590, k ) * 0.85 );
      gl_FragColor = finish( c, 0.25 );
    }`, { uA: { value: new THREE.Color('#3f7fa8') }, uB: { value: new THREE.Color('#5aa0bf') }, uGl: { value: new THREE.Color('#ffe2a0') } });

  /* =====================================================================
     3. Ribbons
     ===================================================================== */
  const GX = [-130, -80, -50, -30, -18, -11, -5.2, 5.2, 11, 18, 30, 50, 80, 130];
  const ground = (amp, from) => (d, o, info) => { GX.forEach((x, i) => { const a = Math.abs(x); o[i * 2] = x; o[i * 2 + 1] = -0.08 + (amp && a > from ? (Math.sin(d * 0.012 + x * 0.03) * 0.5 + 0.7) * Math.pow((a - from) / 110, 1.2) * amp : 0); }); info[0] = 130; info[1] = info[2] = 0; };
  const roadP = (d, o, info) => { [-5.15, -0.06, -5.10, 0.01, -4.9, 0.01, 4.9, 0.01, 5.10, 0.01, 5.15, -0.06].forEach((v, i) => { o[i] = v; }); info[0] = 5; info[1] = info[2] = 0; };
  const walkP = s => (d, o, info) => { [5.02, 0, 5.02, 0.17, 5.28, 0.19, 9.4, 0.19, 9.5, -0.1].forEach((v, i) => { o[i] = i % 2 ? v : v * s; }); info[0] = 5; info[1] = info[2] = 0; };
  const bankP = (d, o, info) => { const k = sstep((d - RIVER) / 120) * (1 - sstep((d - NIGHT + 130) / 110)); [-5.15, -0.05, -8.6, -0.10, -10.2, -0.2 - 0.5 * k, -15, -0.3 - 2.9 * k, -24, -0.4 - 3.4 * k].forEach((v, i) => { o[i] = v; }); info[0] = 24; info[1] = info[2] = 0; };
  const waterP = (d, o, info) => { [-13, -2.45, -40, -2.45, -95, -2.45, -240, -2.45].forEach((v, i) => { o[i] = v; }); info[0] = 240; info[1] = info[2] = 0; };
  const GXR = GX.filter(x => x > 0), groundR = (d, o, info) => { GXR.forEach((x, i) => { o[i * 2] = x; o[i * 2 + 1] = -0.08 + (x > 16 ? Math.pow((x - 16) / 114, 1.1) * 15 : 0); }); info[0] = 130; info[1] = info[2] = 0; };

  let S = null;
  function build(scene){
    if (S) return;
    const mk = (cols, m, uv) => { const s = new Strip(cols, [[0, cols - 1]], m, { uv }); s.mesh.receiveShadow = true; return s; };
    const w1 = SURF.walk('#e6d3bc', '#dcc6ac', '#a88f78'), w2 = SURF.walk('#cfd3da', '#c0c6cf', '#8a909c'), w3 = SURF.walk('#6a6a94', '#5f5f88', '#3c3c5e');
    S = {
      r1: mk(6, SURF.rMarket(), [9.8, 9.6]), r2: mk(6, SURF.rHill(), [9.8, 19.2]), r3: mk(6, SURF.rRiver(), [9.8, 19.2]), r4: mk(6, SURF.rNight(), [9.8, 19.2]),
      g1: mk(14, SURF.plaza('#cdbb9f', '#b7a386'), [12.8, 12.8]), g2: mk(14, SURF.grass(), [12.8, 12.8]), g3: mk(14, SURF.grass(), [12.8, 12.8]), g3R: mk(GXR.length, SURF.grass(), [12.8, 12.8]), g4: mk(14, SURF.plaza('#44446a', '#55558a'), [12.8, 12.8]),
      bank: mk(5, SURF.grass(), [12.8, 12.8]), water: new Strip(4, [[0, 3]], waterMat),
      wL1: mk(5, w1, [6.4, 6.4, 1]), wR1: mk(5, w1, [6.4, 6.4, 1]), wL2: mk(5, w2, [6.4, 6.4, 1]), wR2: mk(5, w2, [6.4, 6.4, 1]), wL4: mk(5, w3, [6.4, 6.4, 1]), wR4: mk(5, w3, [6.4, 6.4, 1])
    };
    for (const k of ['g3', 'g3R', 'bank']) S[k].mesh.material.color.set('#dcd0a4');   // evening grass
    for (const k in S) scene.add(S[k].mesh);
    buildActors(scene);
  }

  /* =====================================================================
     4. Props
     ===================================================================== */
  const C = { red: '#f0414f', org: '#ff8a1f', yel: '#ffd22e', grn: '#36b85a', blu: '#2f8ff0', pur: '#9a5cf0', pnk: '#ff7fb5', wht: '#fff8ea', ink: '#3a2f45', wood: '#b57a44', mint: '#63cfae' };
  const pl = (c, r) => mat(c, r === undefined ? 0.7 : r);
  const ball = (p, r, m, x, y, z, sx, sy, sz) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m); q.position.set(x || 0, y || 0, z || 0); if (sx) q.scale.set(sx, sy, sz); p.add(q); return q; };
  const ex = (g, more) => { g.userData = Object.assign({ exemptOcc: true }, more || {}); return g; };

  /* one atlas holds every shop sign (4 x 8 cells) */
  const SIGNS = [
    ['🍢 엄마손 분식', '#f0414f', '#fff'], ['🥟 김 모락 만두', '#ff8a1f', '#fff'], ['🍜 동네 중국집', '#b3221f', '#ffe14d'], ['🍱 정성 도시락', '#2fa36b', '#fff'],
    ['🍧 눈꽃 빙수', '#2f8ff0', '#fff'], ['🍕 화덕 피자', '#e8553a', '#fff6cf'], ['🍗 바삭 치킨', '#ffb61f', '#5a2410'], ['🎉 잔치 통닭', '#9a5cf0', '#fff'],
    ['🍎 과일나라', '#36b85a', '#fff'], ['🌼 꽃보다 꽃집', '#ff7fb5', '#fff'], ['🍘 동네 떡집', '#8a5a3a', '#ffeec9'], ['🥬 반찬가게', '#5ba33a', '#fff'],
    ['💈 가위손 미용실', '#3a5fd0', '#fff'], ['🔧 만능 철물점', '#4b5566', '#ffd23f'], ['📚 문방구', '#14a3a0', '#fff'], ['🧺 은행나무 세탁소', '#f2c52e', '#3a2f45'],
    ['🎤 별밤 노래방', '#e0388f', '#fff'], ['🍲 국밥 24시', '#c8322e', '#fff6cf'], ['🕹️ 오락실', '#5b3fe0', '#7df9ff'], ['🍡 꼬치구이', '#e86a1f', '#fff'],
    ['🍓 과일사탕', '#f0315f', '#fff'], ['🥞 달빛 호떡', '#c98a2e', '#fff'], ['🍥 심야 라면', '#1f2f6a', '#ffe14d'], ['🏪 24시 편의점', '#1aa06a', '#fff'],
    ['야', '#e0388f', '#fff'], ['맛', '#ff8a1f', '#fff'], ['밤', '#5b3fe0', '#fff'], ['★', '#1aa0d0', '#fff6a0'], ['101동', '#3f5f9f', '#fff'], ['102동', '#3f5f9f', '#fff'], ['103동', '#3f5f9f', '#fff'], ['천막', '#f0414f', '#fff']
  ];
  let _atlas = null, _day = null, _neon = null;
  function atlas(){
    if (_atlas) return _atlas;
    _atlas = paint(2048, 1024, g => { SIGNS.forEach(([t, bg, fg], i) => {
      const x = (i % 4) * 512, y = Math.floor(i / 4) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, 512, 40); g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(x + 9, y + 9, 494, 110);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 76; do { g.font = `900 ${s}px sans-serif`; s -= 4; } while (g.measureText(t).width > 460); g.fillText(t, x + 256, y + 68);
    }); });
    _atlas.encoding = THREE.LinearEncoding; return _atlas;
  }
  function sign(p, i, w, h, x, y, z, ry, neon){
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, cx = (i % 4) / 4, cy = 1 - (Math.floor(i / 4) + 1) / 8; for (let k = 0; k < 4; k++) uv.setXY(k, cx + uv.getX(k) / 4, cy + uv.getY(k) / 8);
    const m = neon ? (_neon || (_neon = new THREE.MeshBasicMaterial({ map: atlas() }))) : (_day || (_day = new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.7 })));
    const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; p.add(q); return q;
  }
  // small square sign that sticks out towards the riders
  function flag(p, i, x, y, z, neon){ box(1.5, 1.15, 0.16, pl('#4b4458'), x, y, z, p); sign(p, i, 1.4, 1.02, x, y, z + 0.10, 0, neon); sign(p, i, 1.4, 1.02, x, y, z - 0.10, Math.PI, neon); }

  const WALLS = ['#f6d8a8', '#bfe3e8', '#f7c3b4', '#d9e8b4', '#f4e6c8', '#d6c8ee', '#ffd9a0', '#c4d8ee'];
  const NWALL = ['#6a5f9a', '#4f6a9e', '#8a5f8c', '#4f7f92', '#7a6a8e', '#5a5aa0', '#8c6a7a', '#566a98'];
  /* three joined shops, 26 m of street; the front looks along +x */
  function shopBlock(v, night){
    const g = new THREE.Group();
    for (let n = 0; n < 3; n++){
      const k = v * 3 + n, z = (1 - n) * 8.6, fl = 1 + Math.floor(hash(k * 2.3 + 1) * 3), H = 4.3 + fl * 2.9, w = mat((night ? NWALL : WALLS)[k % 8], 0.95), wh = pl('#fff6e6'), trim = pl(night ? '#3c3660' : '#a88a70');
      box(7, H + 2, 8.5, w, 0, H / 2 - 1, z, g); box(7.3, 0.35, 8.7, trim, 0, H + 0.1, z, g);
      const glass = night ? lit(['#ffd27a', '#ffc25a', '#ffe0a0'][k % 3], 1.0) : pl('#8fd0e4', 0.15);
      box(0.14, 2.35, 7.2, glass, 3.50, 1.45, z, g); for (const q of [-3.6, -1.2, 1.2, 3.6]) box(0.24, 2.6, 0.18, wh, 3.52, 1.35, z + q, g); box(0.26, 0.34, 7.5, trim, 3.54, 0.25, z, g);
      // striped awning
      const A = [C.red, C.grn, C.blu, C.org, C.pur, '#14a3a0'][k % 6]; for (let i = 0; i < 8; i++){ const q = box(1.9, 0.10, 0.98, pl(i % 2 ? '#fffaf0' : A), 4.25, 2.95, z - 3.43 + i * 0.98, g); q.rotation.z = -0.34; box(0.08, 0.34, 0.98, pl(i % 2 ? '#fffaf0' : A), 5.14, 2.50, z - 3.43 + i * 0.98, g); }
      const si = night ? (k % 3 === 0 ? [7, 6, 5, 2, 0, 23][v % 6] : 16 + (k * 5) % 8) : (k * 7) % 16; sign(g, si, 7.4, 1.5, 3.62, 4.0, z, Math.PI / 2, night); box(0.2, 1.7, 7.7, trim, 3.46, 4.0, z, g);
      for (let f = 0; f < fl; f++) for (const q of [-2.5, 0, 2.5]){ const on = night && hash(k * 5 + f * 3 + q) > 0.35; box(0.16, 1.5, 1.5, wh, 3.48, 6.1 + f * 2.9, z + q, g); box(0.20, 1.22, 1.22, on ? lit('#ffdf94', 0.95) : pl(night ? '#39406e' : '#7fc2da', 0.2), 3.50, 6.1 + f * 2.9, z + q, g); }
      if (k % 2 === 0) flag(g, night ? 24 + k % 4 : si, 4.5, 5.6, z + 3.7, night);
      if (k % 3 === 1){ cyl(1.0, 1.0, 1.7, 14, pl(k % 2 ? '#f2c52e' : '#3f8fd8'), -1, H + 1.1, z, g); }
      // goods on the pavement
      if (k % 3 === 0) for (let i = 0; i < 3; i++){ box(1.1, 0.7, 1.5, pl(C.wood), 5.0, 0.55, z - 2 + i * 1.8, g); for (let b = 0; b < 6; b++) ball(g, 0.24, pl([C.red, C.org, C.yel, C.grn, C.pur][(i + k) % 5], 0.4), 4.75 + (b % 2) * 0.5, 1.02, z - 2.5 + i * 1.8 + (b >> 1) * 0.48); }
      else if (k % 3 === 2){ for (const q of [-1.6, 1.6]){ cyl(0.35, 0.42, 0.7, 12, pl('#c86a44'), 5.0, 0.5, z + q, g); ball(g, 0.55, pl('#4fae4a', 0.9), 5.0, 1.25, z + q); ball(g, 0.16, pl(C.pnk), 5.35, 1.5, z + q + 0.1); } }
    }
    return ex(g);
  }

  const SKIN = ['#f8c49a', '#f2b488', '#e9a67a'], HAIR = ['#3a2a24', '#5a3820', '#2c2430', '#8a8a92', '#c9803a'];
  // eyes, cheeks and a smile painted on a patch of the head, so they stay crisp at any distance
  let _face = null;
  const faceMat = () => _face || (_face = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.8, map: paint(256, 192, g => {
    g.fillStyle = 'rgba(255,120,110,.62)'; for (const x of [46, 210]){ g.beginPath(); g.ellipse(x, 112, 23, 14, 0, 0, 7); g.fill(); }
    g.fillStyle = '#2c2433'; for (const x of [84, 172]){ g.beginPath(); g.ellipse(x, 72, 14, 19, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; for (const x of [79, 167]){ g.beginPath(); g.arc(x, 65, 5.5, 0, 7); g.fill(); }
    g.fillStyle = '#9a2f38'; g.strokeStyle = '#2c2433'; g.lineWidth = 6; g.beginPath(); g.arc(128, 104, 27, 0.12, Math.PI - 0.12); g.closePath(); g.fill(); g.stroke(); }) }));
  /* big-head cartoon adult, about 1.7 m, looks along -z (towards the riders when turned) */
  function person(v, o){
    o = o || {}; const g = new THREE.Group(), sk = pl(SKIN[v % 3]), top = pl(o.top || [C.red, C.blu, C.yel, C.grn, C.pnk, C.pur, C.mint, C.org][v % 8]), bt = pl(['#3c4a66', '#6a4a3a', '#2f5f7a', '#5a4a7a'][v % 4]), hr = pl(HAIR[v % 5]);
    for (const s of [-1, 1]){ cyl(0.10, 0.09, 0.62, 9, bt, s * 0.14, 0.40, 0, g); ball(g, 0.13, pl(['#fff8ea', C.red, C.ink][v % 3]), s * 0.14, 0.09, -0.05, 1, 0.7, 1.5); }
    ball(g, 0.31, top, 0, 0.95, 0, 1, 1.25, 0.86); if (o.apron){ box(0.44, 0.62, 0.06, pl('#fffdf5'), 0, 0.82, -0.27, g); }
    ball(g, 0.36, sk, 0, 1.56, 0); ball(g, 0.385, hr, 0, 1.64, 0.07, 1, 0.92, 1); if (v % 2) ball(g, 0.16, hr, 0, 1.70, 0.40);
    { const f = new THREE.Mesh(new THREE.SphereGeometry(0.368, 20, 14, Math.PI * 1.5 - 0.95, 1.9, 0.95, 1.35), faceMat()); f.position.set(0, 1.56, 0); f.userData.noShadow = true; f.renderOrder = 1; g.add(f); }
    if (o.hat){ cyl(0.30, 0.28, 0.34, 14, pl('#fffdf5'), 0, 2.02, 0.03, g); ball(g, 0.36, pl('#fffdf5'), 0, 2.22, 0.03, 1, 0.55, 1); }
    const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 0.29, 1.16, 0); g.add(a); cyl(0.085, 0.075, 0.52, 8, top, 0, -0.24, 0, a); ball(a, 0.10, sk, 0, -0.53, 0); a.rotation.z = s * 0.35; return a; });
    return ex(g, o.still ? {} : { arms });
  }

  function createStall(v, night){
    const g = new THREE.Group(), A = [C.red, C.org, C.blu, C.grn][v % 4], wh = pl('#fffaf0'), a = pl(A), st = pl('#c8ccd6', 0.4);
    box(1.5, 0.95, 3.4, pl(C.wood), 0, 0.55, 0, g); box(1.7, 0.10, 3.6, st, 0, 1.06, 0, g); for (const x of [-0.75, 0.75]) for (const z of [-1.7, 1.7]) cyl(0.05, 0.05, 2.5, 7, st, x, 1.35, z, g);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]){ const q = box(1.25, 0.09, 0.66, i % 2 ? wh : a, s * 0.55, 2.78, -1.65 + i * 0.66, g); q.rotation.z = -s * 0.36; }
    for (let i = 0; i < 6; i++) box(0.06, 0.32, 0.66, i % 2 ? a : wh, 1.14, 2.44, -1.65 + i * 0.66, g);
    if (v % 2 === 0){ for (const z of [-0.9, 0.2]){ cyl(0.48, 0.42, 0.16, 18, st, 0.05, 1.19, z, g); cyl(0.42, 0.42, 0.06, 18, pl(z < 0 ? '#e8401f' : '#f2d8a0', 0.3), 0.05, 1.27, z, g); for (let i = 0; i < 7; i++) cyl(0.055, 0.055, 0.30, 7, pl(z < 0 ? '#ffd9b0' : '#e0b070'), 0.05 + Math.cos(i * 2.4) * 0.24, 1.33, z + Math.sin(i * 2.4) * 0.24, g).rotation.set(1.57, 0, i * 1.1); } }
    else for (let i = 0; i < 9; i++) ball(g, 0.19, pl([C.red, C.yel, C.org][i % 3], 0.35), -0.3 + (i % 3) * 0.33, 1.26, -1.0 + Math.floor(i / 3) * 0.5);
    const c = person(v + 3, { apron: true, still: true }); c.position.set(-1.15, 0.05, 0.3); c.rotation.y = -Math.PI / 2; g.add(c);
    for (const z of [-1.1, 1.1]){ cyl(0.24, 0.20, 0.5, 10, pl([C.blu, C.red][v % 2]), 1.45, 0.28, z, g); }
    if (night){ for (const z of [-1.3, 0, 1.3]) ball(g, 0.13, lit('#ffd27a', 2.2), 0.4, 2.28, z); halo(g, '#ffb050', 4.6, 0.42, 0.6, 2.1, 0); const q = halo(g, '#ffb050', 4.6, 0.42, 0.6, 2.1, 0); q.rotation.y = Math.PI / 2; }
    return ex(g);
  }
  function createBunting(v){
    const g = new THREE.Group(), R = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#4cd964', '#38bdf8', '#9a6bff'], rope = pl('#fffaf0');
    for (let i = 0; i < 15; i++){ const x = -7 + i, y = 7.1 - 1.15 * (1 - Math.pow(x / 7, 2)); const q = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 3), pl(R[(i + v) % 6])); q.scale.z = 0.14; q.rotation.x = Math.PI; q.position.set(x, y - 0.35, 0); g.add(q); if (i < 14){ const y2 = 7.1 - 1.15 * (1 - Math.pow((x + 1) / 7, 2)), b = box(Math.hypot(1, y2 - y), 0.04, 0.04, rope, x + 0.5, (y + y2) / 2, 0, g); b.rotation.z = Math.atan2(y2 - y, 1); } }
    return ex(g);
  }
  // paper lanterns strung over the night market
  function createLanterns(v){
    const g = new THREE.Group(), R = ['#ff5a4a', '#ffc23a', '#ff6fb0', '#5ad0ff', '#8dff9a', '#c08aff'], rope = pl('#2c2848');
    for (let i = 0; i < 9; i++){ const x = -7.2 + i * 1.8, y = 7.4 - 1.3 * (1 - Math.pow(x / 7.2, 2)), c = R[(i + v) % 6]; ball(g, 0.40, lit(c, 1.25), x, y - 0.55, 0, 1, 1.15, 1); cyl(0.17, 0.17, 0.10, 9, pl('#2a2038'), x, y - 0.07, 0, g); cyl(0.17, 0.17, 0.10, 9, pl('#2a2038'), x, y - 1.03, 0, g); halo(g, c, 2.3, 0.36, x, y - 0.55, 0.25); if (i < 8){ const x2 = x + 1.8, y2 = 7.4 - 1.3 * (1 - Math.pow(x2 / 7.2, 2)), b = box(Math.hypot(1.8, y2 - y), 0.05, 0.05, rope, x + 0.9, (y + y2) / 2, 0, g); b.rotation.z = Math.atan2(y2 - y, 1.8); } }
    return ex(g);
  }
  /* street gate; the title is painted once per gate */
  function createGate(line, sub, c1, c2, night){
    const g = new THREE.Group(), a = pl(c1, 0.5), b = pl(c2, 0.5); for (const s of [-1, 1]){ cyl(0.55, 0.65, 6.8, 18, a, s * 7.3, 3.4, 0, g); for (const y of [1.4, 3.0, 4.4]) cyl(0.68, 0.68, 0.45, 18, b, s * 7.3, y, 0, g); ball(g, 0.95, b, s * 7.3, 7.6, 0); }
    const t = paint(1024, 256, (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.strokeStyle = c2; x.lineWidth = 16; x.strokeRect(14, 14, w - 28, h - 28); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fffdf0'; x.font = '900 112px sans-serif'; x.fillText(line, w / 2, 106); x.font = '800 46px sans-serif'; x.fillStyle = c2; x.fillText(sub, w / 2, 202); });
    box(15.4, 3.3, 0.6, a, 0, 6.3, 0, g); const q = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 3.0), night ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); q.position.set(0, 6.3, 0.34); g.add(q);
    for (let i = 0; i < 9; i++) ball(g, 0.34, night ? lit(i % 2 ? '#ffe14d' : '#ff6fb0', 1.8) : pl(i % 2 ? c2 : '#fffdf0'), -6.8 + i * 1.7, 8.2, 0);
    return ex(g);
  }

  function createVilla(v){
    const g = new THREE.Group(), fl = 3 + v % 2, H = fl * 2.9 + 0.8, br = pl(['#c8624a', '#d98a5f', '#b8564a', '#e0c9a4'][v % 4], 0.95), wh = pl('#fff4e2'), gl = pl('#8cc6dc', 0.2), rail = pl('#5f6b7c', 0.5), warm = lit('#ffd48a', 0.9);
    box(8, H + 4, 10.5, br, 0, H / 2 - 2, 0, g); box(8.4, 0.4, 10.9, wh, 0, H + 0.1, 0, g);
    for (let f = 0; f < fl; f++){ box(0.12, 0.16, 10.5, wh, 4.02, 0.9 + f * 2.9, 0, g); for (const z of [-2.9, 2.9]){ const y = 2.4 + f * 2.9, on = hash(v * 7 + f * 3 + z) > 0.62; if (f || z > 0){ box(0.14, 1.5, 2.5, wh, 4.0, y, z, g); box(0.18, 1.22, 2.2, on ? warm : gl, 4.02, y, z, g); box(0.20, 1.24, 0.10, wh, 4.05, y, z, g); } if (f){ box(1.1, 0.16, 3.3, wh, 4.5, y - 1.05, z, g); for (let i = 0; i < 7; i++) box(0.06, 0.8, 0.06, rail, 5.0, y - 0.58, z - 1.5 + i * 0.5, g); box(0.08, 0.08, 3.3, rail, 5.0, y - 0.16, z, g); } } }
    box(0.3, 2.5, 2.2, pl('#4a7a5c'), 4.0, 1.35, -2.9, g); box(1.7, 0.22, 2.9, wh, 4.6, 2.85, -2.9, g); cyl(1.15, 1.15, 1.8, 16, pl(v % 2 ? '#f2c52e' : '#3f8fd8'), -1.2, H + 1.2, 2.4, g);
    // washing on the roof
    for (const z of [-4, 0.4]) cyl(0.05, 0.05, 1.8, 6, rail, 1.5, H + 1.1, z, g); box(0.03, 0.03, 4.4, rail, 1.5, H + 1.9, -1.8, g); for (let i = 0; i < 4; i++) box(0.05, 0.9, 0.75, pl([C.red, '#fffdf5', C.blu, C.yel][(i + v) % 4]), 1.5, H + 1.42, -3.4 + i * 1.05, g);
    return ex(g);
  }
  // garden wall with roof tiles, soy-sauce jars and flowers
  function createWall(v){
    const g = new THREE.Group(), w = pl(['#f0dcb8', '#dfe5ea', '#f4cdb8'][v % 3], 0.95), t = pl(['#3f6f9f', '#b8543f', '#4f8a68'][v % 3]);
    box(0.5, 3.2, 11.6, w, 0, 0.1, 0, g); for (const s of [-1, 1]){ const q = box(0.62, 0.12, 11.8, t, s * 0.25, 1.82, 0, g); q.rotation.z = -s * 0.5; } cyl(0.13, 0.13, 11.8, 8, t, 0, 2.0, 0, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++){ const z = -4.4 + i * 2.2; if ((i + v) % 3 === 0){ ball(g, 0.42, pl('#6a3f2c', 0.35), 0.85, 0.42, z, 1, 1.1, 1); cyl(0.30, 0.34, 0.12, 12, pl('#54301f', 0.4), 0.85, 0.90, z, g); } else { cyl(0.28, 0.22, 0.45, 10, pl('#d07a50'), 0.8, 0.25, z, g); ball(g, 0.38, pl('#58aa48'), 0.8, 0.72, z); ball(g, 0.13, pl([C.red, C.yel, C.pnk][i % 3]), 1.05, 0.92, z + 0.12); ball(g, 0.13, pl([C.red, C.yel, C.pnk][i % 3]), 1.0, 0.72, z - 0.2); } }
    return ex(g);
  }
  // power pole with sagging wires to the next one (32 m)
  function createPole(){
    const g = new THREE.Group(), c = pl('#b9b4aa', 0.95), k = pl('#4a4f5c', 0.6), w = pl('#3a3a4a', 0.8); cyl(0.16, 0.24, 9.6, 12, c, 0, 4.0, 0, g); for (let i = 0; i < 4; i++) cyl(0.205, 0.215, 0.22, 12, pl(i % 2 ? '#2f2f38' : C.yel), 0, 0.7 + i * 0.22, 0, g); box(1.9, 0.12, 0.12, k, 0, 8.3, 0, g); box(1.5, 0.12, 0.12, k, 0, 7.6, 0, g); cyl(0.30, 0.30, 0.95, 12, k, 0.45, 6.7, 0, g);
    for (const [x, y, s] of [[-0.85, 8.4, 0.9], [0.85, 8.4, 0.75], [-0.65, 7.7, 1.1]]) for (let i = 0; i < 8; i++){ const z0 = -i * 4, z1 = -(i + 1) * 4, f = z => y - s * (1 - Math.pow((z + 16) / 16, 2)), y0 = f(z0), y1 = f(z1), b = box(0.045, 0.045, Math.hypot(4, y1 - y0), w, x, (y0 + y1) / 2, (z0 + z1) / 2, g); b.rotation.x = Math.atan2(y1 - y0, 4); }
    return ex(g);
  }
  let _apt = null, _aptN = null;
  function aptTex(night){
    const make = () => paint(512, 512, (g, w, h) => { g.fillStyle = night ? '#4a5288' : '#f4ecdc'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++){ const X = x * 128, Y = y * 64, on = hash(x * 3.1 + y * 7.7 + 2) > (night ? 0.42 : 2); g.fillStyle = night ? '#5c66a4' : '#ddd2bd'; g.fillRect(X + 8, Y + 48, 112, 9); g.fillStyle = on ? ['#ffdf8a', '#ffe9b4', '#ffc968'][(x + y) % 3] : night ? '#2a3060' : '#7fb8d4'; g.fillRect(X + 16, Y + 12, 42, 34); g.fillRect(X + 68, Y + 12, 42, 34); } });
    return night ? _aptN || (_aptN = make()) : _apt || (_apt = make());
  }
  function createApt(v, night){
    const g = new THREE.Group(), fl = 12 + (v % 3) * 2, H = fl * 2.8, L = 26, t = aptTex(night), m = night ? new THREE.MeshBasicMaterial({ map: t, color: '#c8c8d8' }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), side = pl(night ? '#454d84' : ['#f2e4cc', '#e4ecf2', '#f4dccb'][v % 3]), band = pl([C.blu, C.org, C.grn][v % 3]);
    box(11, H + 6, L, side, 0, H / 2 - 3, 0, g); for (const s of [-1, 1]){ const geo = new THREE.PlaneGeometry(L - 1.2, H), uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * fl / 8); const q = new THREE.Mesh(geo, m); q.position.set(s * 5.54, H / 2, 0); q.rotation.y = s * Math.PI / 2; g.add(q); }
    for (const s of [-1, 1]){ box(11.1, H * 0.34, 0.14, band, 0, H * 0.80, s * (L / 2 + 0.03), g); sign(g, 28 + v % 3, 7.4, 2.6, 0, H * 0.80, s * (L / 2 + 0.14), s > 0 ? 0 : Math.PI, night); } box(4, 2.4, 5, side, 0, H + 1.1, 0, g); box(11.4, 0.5, L + 0.4, band, 0, H + 0.1, 0, g);
    return ex(g);
  }
  function createScooter(v){ const g = new THREE.Group(), m = pl([C.red, C.mint, C.yel, '#fffaf0'][v % 4], 0.35), k = pl('#2f2f3a'); for (const z of [-0.62, 0.62]){ const q = cyl(0.25, 0.25, 0.14, 16, k, 0, 0.25, z, g); q.rotation.z = Math.PI / 2; } box(0.34, 0.12, 0.9, m, 0, 0.38, 0, g); ball(g, 0.34, m, 0, 0.62, 0.48, 0.62, 0.75, 1.25); box(0.32, 0.14, 0.72, k, 0, 0.90, 0.38, g); const f = box(0.42, 0.75, 0.10, m, 0, 0.78, -0.50, g); f.rotation.x = 0.25; cyl(0.03, 0.03, 0.62, 7, k, 0, 1.22, -0.46, g).rotation.z = Math.PI / 2; ball(g, 0.12, lit('#fff2c0', 0.9), 0, 1.10, -0.56); return ex(g); }
  function createCat(v){ const g = new THREE.Group(), m = pl(['#f0a04a', '#f6f0e6', '#5a5560'][v % 3]), n = pl('#ff9aa8'), k = pl(C.ink, 0.3); ball(g, 0.24, m, 0, 0.26, 0.1, 0.9, 1.05, 1.2); ball(g, 0.20, m, 0, 0.58, -0.10); for (const s of [-1, 1]){ const e = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 4), m); e.position.set(s * 0.11, 0.78, -0.08); g.add(e); ball(g, 0.03, k, s * 0.075, 0.61, -0.285); ball(g, 0.07, m, s * 0.1, 0.07, -0.14); } ball(g, 0.025, n, 0, 0.55, -0.30); const t = new THREE.Group(); t.position.set(0, 0.22, 0.36); g.add(t); cyl(0.045, 0.035, 0.52, 7, m, 0, 0.24, 0.05, t); return ex(g, { tail: t }); }
  function createMat(v){ const g = new THREE.Group(), a = pl([C.red, C.blu, C.grn][v % 3]), b = pl('#fffaf0'); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) box(0.7, 0.05, 0.7, (i + j) % 2 ? a : b, -1.05 + j * 0.7, 0.03, -1.75 + i * 0.7, g); for (let i = 0; i < 2; i++){ const p = person(v * 2 + i, { still: true }); p.position.set(i ? 0.6 : -0.6, -0.45, i ? -0.7 : 0.8); p.rotation.y = i ? 2.6 : -0.4; g.add(p); } box(0.7, 0.4, 0.5, pl(C.wood), 0.1, 0.25, 0.1, g); ball(g, 0.15, pl(C.red, 0.3), -0.3, 0.2, 0.2); return ex(g); }
  function createBridge(){ const g = new THREE.Group(), c = pl('#c9ced8', 0.95), d = pl('#9aa2b2', 0.95); box(70, 1.5, 11, c, -14, 9.6, 0, g); box(70, 0.9, 0.5, d, -14, 10.7, 5.2, g); box(70, 0.9, 0.5, d, -14, 10.7, -5.2, g); for (const x of [-26, -12, 9.5]){ box(2.2, 13, 6, d, x, 3.0, 0, g); box(3.4, 1.2, 8, c, x, 8.5, 0, g); } for (let i = 0; i < 7; i++) ball(g, 0.3, lit('#ffd98a', 1.4), -42 + i * 9.5, 11.9, 5.2); return ex(g); }
  function createHoop(){ const g = new THREE.Group(), k = pl('#3f5f9f', 0.5); box(9, 0.06, 15, pl('#3f8fb8'), 0, 0.02, 0, g); for (const s of [-1, 1]){ box(8.6, 0.07, 0.14, pl('#fffdf0'), 0, 0.04, s * 7.1, g); cyl(0.13, 0.13, 3.6, 10, k, 0, 1.8, s * 7.3, g); box(1.9, 1.2, 0.08, pl('#fffdf0'), 0, 3.5, s * 6.7, g); const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 7, 18), pl(C.org)); r.rotation.x = Math.PI / 2; r.position.set(0, 3.1, s * 6.35); g.add(r); } const p = person(5, { still: true }); p.position.set(1, 0, 2); g.add(p); const q = person(2, { still: true }); q.position.set(-1.4, 0, -1.5); q.rotation.y = 2; g.add(q); ball(g, 0.16, pl(C.org), 0.2, 2.3, 0.6); return ex(g); }
  function createStreetLamp(night){ const g = new THREE.Group(), k = pl(night ? '#2c2a48' : '#4f5f78', 0.5); cyl(0.07, 0.10, 5.4, 10, k, 0, 2.7, 0, g); box(1.3, 0.09, 0.09, k, 0.6, 5.35, 0, g); ball(g, 0.25, lit('#ffe2a0', night ? 2.4 : 1.0), 1.15, 5.15, 0); if (night){ halo(g, '#ffc870', 3.4, 0.55, 1.15, 5.15, 0.1); const q = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.5), new THREE.MeshBasicMaterial({ color: '#ffb860', map: haloTex(), transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); q.rotation.x = -Math.PI / 2; q.position.set(3.0, 0.24, 0); q.userData.noShadow = true; q.renderOrder = 3; g.add(q); } return ex(g); }
  // the last customer is a whole festival
  function createStage(){
    const g = new THREE.Group(), k = pl('#3a3468', 0.6), R = ['#ff5a4a', '#ffc23a', '#5ad0ff', '#c08aff']; box(8, 1.1, 15, pl('#6a4fb0'), 0, 0.5, 0, g); box(0.4, 8, 15, k, -3.6, 4.8, 0, g); for (const z of [-7.2, 7.2]) for (const x of [-3.4, 3.4]) cyl(0.18, 0.18, 8.2, 10, pl('#c8ccd6', 0.4), x, 4.9, z, g); box(7.4, 0.35, 15, k, 0, 9.0, 0, g);
    for (let i = 0; i < 8; i++) ball(g, 0.26, lit(R[i % 4], 1.9), 3.5, 8.7, -6.6 + i * 1.9); const t = paint(1024, 256, (x, w, h) => { const q = x.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#e0388f'); q.addColorStop(0.5, '#5b3fe0'); q.addColorStop(1, '#1aa0d0'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fffdf0'; x.font = '900 118px sans-serif'; x.fillText('달빛 야시장 축제', w / 2, h / 2 + 4); }), q = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 3.4), new THREE.MeshBasicMaterial({ map: t })); q.position.set(-3.36, 5.6, 0); q.rotation.y = Math.PI / 2; g.add(q);
    for (let i = 0; i < 4; i++){ const p = person(i * 2 + 1, { still: true }); p.position.set(0.5, 1.05, -4.5 + i * 3); p.rotation.y = -Math.PI / 2; g.add(p); } return ex(g);
  }

  /* ---- pick-up and delivery arches: one of each, repainted for the current order ---- */
  function archTex(){ const c = document.createElement('canvas'); c.width = 1280; c.height = 268; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
  function paintArch(t, head, line, col, ic){
    const c = t.image, g = c.getContext('2d'), w = c.width, h = c.height; g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(0, 0, w, 80); g.strokeStyle = '#fffdf0'; g.lineWidth = 16; g.strokeRect(16, 16, w - 32, h - 32); g.textBaseline = 'middle'; g.fillStyle = '#fffdf0';
    g.font = '150px sans-serif'; g.textAlign = 'left'; g.fillText(ic, 52, h / 2 + 8); g.font = '900 72px sans-serif'; g.textAlign = 'center'; g.fillText(head, 740, 84); let s = 96; do { g.font = `900 ${s}px sans-serif`; s -= 4; } while (g.measureText(line).width > 970); g.fillText(line, 740, 184); t.needsUpdate = true;
  }
  function createArch(kind){
    const g = new THREE.Group(), a = pl(kind ? '#ff4f7f' : '#1fb5a6', 0.4), w = pl('#fffdf0', 0.5), t = archTex();
    for (const s of [-1, 1]){ for (let i = 0; i < 6; i++) cyl(0.36, 0.36, 0.95, 16, i % 2 ? w : a, s * 5.9, 0.5 + i * 0.95, 0, g); ball(g, 0.56, kind ? pl(C.yel, 0.4) : pl(C.org, 0.4), s * 5.9, 6.5, 0); }
    box(11.4, 2.5, 0.4, a, 0, 4.85, 0, g); const q = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.3), new THREE.MeshBasicMaterial({ map: t })); q.position.set(0, 4.85, 0.23); g.add(q);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 9.4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false, map: paint(512, 512, x => { x.strokeStyle = kind ? '#ff4f7f' : '#1fd5c0'; x.lineWidth = 26; x.beginPath(); x.arc(256, 256, 225, 0, 7); x.stroke(); x.strokeStyle = '#fffdf0'; x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 198, 0, 7); x.stroke(); x.fillStyle = '#fffdf0'; x.font = '900 108px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(kind ? '도착' : '픽업', 256, 262); }) })); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.05, 0); d.userData.noShadow = true; d.renderOrder = 2; g.add(d);
    g.userData = { exemptOcc: true, tex: t, mark: d }; return g;
  }
  // front door with a mat: stands beside the delivery arch
  function createDoor(){ const g = new THREE.Group(), w = pl('#fff2dc'), r = pl('#e0574a'); box(2.2, 3.6, 3.6, w, -1.2, 1.8, 0, g); for (const s of [-1, 1]){ const q = box(0.2, 2.5, 4.2, r, -1.2 + s * 0.9, 4.1, 0, g); q.rotation.z = s * 0.95; } box(0.14, 2.3, 1.2, pl('#3f8f6a'), -0.05, 1.3, 0, g); ball(g, 0.07, pl(C.yel, 0.3), 0.06, 1.25, 0.42); box(0.12, 0.34, 0.22, pl('#fffdf0'), -0.05, 1.6, 0.95, g); ball(g, 0.05, lit('#ff6a4a', 1.4), 0.03, 1.58, 0.95); box(1.0, 0.06, 1.4, pl('#c8843f'), 0.7, 0.04, 0, g); ball(g, 0.16, lit('#ffe2a0', 1.5), 0.1, 2.75, 0); return ex(g); }

  function makePools(makePool, makeVariantPool){
    return {
      dlShop: makeVariantPool(v => shopBlock(v, false), 30, 6), dlShopN: makeVariantPool(v => shopBlock(v, true), 30, 6), dlStall: makeVariantPool(v => createStall(v, false), 12, 4), dlStallN: makeVariantPool(v => createStall(v, true), 16, 4),
      dlFlags: makeVariantPool(v => createBunting(v), 10, 3), dlLant: makeVariantPool(v => createLanterns(v), 14, 3), dlFolk: makeVariantPool(v => person(v, { still: true }), 26, 8),
      dlVilla: makeVariantPool(v => createVilla(v), 30, 4), dlWall: makeVariantPool(v => createWall(v), 34, 3), dlPole: makePool(() => createPole(), 15), dlApt: makeVariantPool(v => createApt(v, false), 14, 3), dlAptN: makeVariantPool(v => createApt(v, true), 14, 3),
      dlMoped: makeVariantPool(v => createScooter(v), 9, 4), dlCat: makeVariantPool(v => createCat(v), 6, 3), dlMat: makeVariantPool(v => createMat(v), 8, 3), dlBridge: makePool(() => createBridge(), 2), dlHoop: makePool(() => createHoop(), 1), dlLamp: makePool(() => createStreetLamp(false), 16), dlLampN: makePool(() => createStreetLamp(true), 24),
      dlGate1: makePool(() => createGate('펀라 전통시장', '어서오세요 · 오늘도 맛있는 하루', '#e0483f', '#ffe14d'), 1), dlGate2: makePool(() => createGate('하늘마을 언덕길', '천천히 걸어도 좋은 동네', '#2f7fb8', '#ffe9a0'), 1), dlGate3: makePool(() => createGate('달빛 야시장', '밤에 더 맛있는 거리', '#4a2fa0', '#ffd23f', true), 1),
      dlStage: makePool(() => createStage(), 1), dlDoor: makePool(() => createDoor(), 1), dlGuest: makeVariantPool(v => person([1, 4, 6, 3, 2, 0, 5, 7][v]), 8, 8), dlChef: makePool(() => person(2, { apron: true, hat: true, top: '#fffdf5' }), 1)
    };
  }

  /* arches, thrown food and the speech bubble keep their own live textures, so they stay out of the baked pools */
  let arches = null, bag = null, bubble = null, bubbleT = 0, fly = null, lastArch = [-1, -1];
  function buildActors(scene){
    arches = [createArch(0), createArch(1)]; arches.forEach(a => { a.visible = false; a.traverse(o => { if (o.isMesh && !o.userData.noShadow) o.castShadow = true; }); scene.add(a); });
    bag = new THREE.Group(); box(0.42, 0.40, 0.34, pl('#fff6e0'), 0, 0, 0, bag); box(0.44, 0.10, 0.36, pl(C.red), 0, 0.04, 0, bag); for (const z of [-0.10, 0.10]){ const r = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.018, 6, 14, Math.PI), pl(C.wood)); r.position.set(0, 0.20, z); bag.add(r); } window.FUNRIDE_BATCH.compact(bag); bag.visible = false; scene.add(bag);
    const c = document.createElement('canvas'); c.width = 768; c.height = 224; const t = new THREE.CanvasTexture(c); bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); bubble.scale.set(4.0, 1.17, 1); bubble.visible = false; bubble.renderOrder = 9; bubble.userData.noShadow = true; scene.add(bubble);
  }
  function guestSay(text, st){
    if (!bubble) return; const c = bubble.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, 768, 224); g.fillStyle = '#fffdf5'; g.strokeStyle = C.ink; g.lineWidth = 9; rr(g, 10, 10, 748, 160, 46); g.fill(); g.stroke(); g.beginPath(); g.moveTo(340, 166); g.lineTo(372, 214); g.lineTo(414, 166); g.fill(); g.stroke(); g.fillRect(346, 158, 62, 12);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2a01f'; g.font = '900 54px sans-serif'; g.fillText(starText(st), 384, 56); g.fillStyle = C.ink; let s = 48; do { g.font = `800 ${s}px sans-serif`; s -= 3; } while (g.measureText(text).width > 690); g.fillText(text, 384, 122); bubble.material.map.needsUpdate = true; bubbleT = 4.5;
  }

  /* =====================================================================
     5. Light: day -> golden hour -> sunset -> night
     ===================================================================== */
  const LK = [
    { d: 0,     s: ['#2f9be8', '#86d0f6', '#fff0c4', '#8fb07c'], f: '#d8ecf4', fd: 0.0016, sun: '#fff4da', si: 0.92, hi: 0.60 },
    { d: 8000,  s: ['#2f9be8', '#86d0f6', '#fff0c4', '#8fb07c'], f: '#d8ecf4', fd: 0.0016, sun: '#fff4da', si: 0.92, hi: 0.60 },
    { d: 10000, s: ['#3a7fcf', '#f4b884', '#ffdf9a', '#a08a70'], f: '#f8dcb4', fd: 0.0018, sun: '#ffe2ae', si: 0.90, hi: 0.58 },
    { d: 12500, s: ['#4a3a9c', '#f07a62', '#ffc862', '#7a4a52'], f: '#f2ac78', fd: 0.0020, sun: '#ffcf8c', si: 0.86, hi: 0.56 },
    { d: 15500, s: ['#3c2a88', '#e0586c', '#ffb65c', '#5c3450'], f: '#e0926e', fd: 0.0020, sun: '#ffc27c', si: 0.84, hi: 0.54 },
    { d: 17400, s: ['#1c1a5a', '#7a3f8c', '#f08a6c', '#2c2450'], f: '#8a5a86', fd: 0.0022, sun: '#e8a8a0', si: 0.74, hi: 0.54 },
    { d: 18000, s: ['#070e2e', '#162c6c', '#3a4f9c', '#101a42'], f: '#26336c', fd: 0.0024, sun: '#b4c8ff', si: 0.62, hi: 0.56 },
    { d: 30000, s: ['#070e2e', '#162c6c', '#3a4f9c', '#101a42'], f: '#26336c', fd: 0.0024, sun: '#b4c8ff', si: 0.62, hi: 0.56 }
  ];
  const _a = new THREE.Color(), _b = new THREE.Color(), _fog = new THREE.Color(), _sun = new THREE.Color(); let fogD = 0.0016, alive = false, skyQ = -1, skyNow = null;
  const mixHex = (a, b, t) => '#' + _a.set(a).lerp(_b.set(b), t).getHexString();
  function look(d, dt, fresh, mode){
    if (mode === 'day') d = 0; else if (mode === 'sunset') d = 14000; else if (mode === 'night') d = 20000;
    const pick = x => { let i = 0; while (i < LK.length - 2 && x >= LK[i + 1].d) i++; return [LK[i], LK[i + 1], Math.max(0, Math.min(1, (x - LK[i].d) / (LK[i + 1].d - LK[i].d)))]; };
    const q = Math.floor(d / 400) * 400, night = d >= NIGHT;      // the sky is repainted every 400 m at most
    if (q !== skyQ || !skyNow){ skyQ = q; const [A, B, t] = pick(night ? NIGHT : Math.min(q, 17400)); skyNow = A.s.map((c, i) => mixHex(c, B.s[i], t)).concat([!night, 'anime_neon_city', night ? 'night_highway' : 'anime_city']); }
    const [A, B, t] = pick(d), k = fresh || !alive ? 1 : Math.min(1, dt * 2.2); alive = true;
    _fog.lerp(_a.set(A.f).lerp(_b.set(B.f), t), k); _sun.lerp(_a.set(A.sun).lerp(_b.set(B.sun), t), k); fogD += (lerp(A.fd, B.fd, t) - fogD) * k; COMMON.uFog.value.copy(_fog); COMMON.uFogD.value = fogD;
    const phase = night ? 'night' : d >= 11000 ? 'sunset' : 'day', W = waterMat.uniforms;
    if (phase === 'sunset'){ W.uA.value.set('#5a5a96'); W.uB.value.set('#8a6a9c'); W.uGl.value.set('#ffd08a'); } else if (night){ W.uA.value.set('#1c2a5c'); W.uB.value.set('#2a3f7c'); W.uGl.value.set('#ffd98a'); } else { W.uA.value.set('#3f8fc4'); W.uB.value.set('#5fb4dc'); W.uGl.value.set('#f4fcff'); }
    return { zone: zoneOf(d), rig: 'delivery_' + phase, phase, sky: skyNow, fog: _fog, fogD, sun: _sun, si: lerp(A.si, B.si, t), hi: lerp(A.hi, B.hi, t), outside: !night, horizon: true };
  }

  /* =====================================================================
     6. Frame update
     ===================================================================== */
  let raceRef = null;
  function update(ctx){
    const { scene, pools: P, sample, meD, dt, now, race } = ctx, E = window.FUNRIDE_PARTICLES && window.FUNRIDE_PARTICLES.emit;
    build(scene);
    if (raceRef !== race){ raceRef = race; fly = null; bubbleT = 0; lastArch = [-1, -1]; }
    const q = race.dlv || (race.dlv = newState(race));
    /* ribbons */
    S.r1.update(sample, meD, -40, HILL, roadP); S.r2.update(sample, meD, HILL, PARK, roadP); S.r3.update(sample, meD, PARK, NIGHT, roadP); S.r4.update(sample, meD, NIGHT, END + 420, roadP);
    S.g1.update(sample, meD, -40, HILL, ground(0, 0)); S.g2.update(sample, meD, HILL, PARK, ground(26, 30)); S.g3.update(sample, meD, PARK, RIVER, ground(20, 16)); S.g3R.update(sample, meD, RIVER, NIGHT, groundR); S.g4.update(sample, meD, NIGHT, END + 420, ground(0, 0));
    S.bank.update(sample, meD, RIVER, NIGHT, bankP); S.water.update(sample, meD, RIVER + 20, NIGHT - 20, waterP);
    S.wL1.update(sample, meD, -40, HILL, walkP(-1)); S.wR1.update(sample, meD, -40, HILL, walkP(1)); S.wL2.update(sample, meD, HILL, PARK, walkP(-1)); S.wR2.update(sample, meD, HILL, PARK, walkP(1)); S.wL4.update(sample, meD, NIGHT, END + 420, walkP(-1)); S.wR4.update(sample, meD, NIGHT, END + 420, walkP(1));
    const sd = s => s % 2 === 0 ? -1 : 1, turn = s => sd(s) < 0 ? 0 : Math.PI, near = (d, r) => { for (let i = 0; i < 8; i++) if (Math.abs(d - dropAt(i)) < r || Math.abs(d - dropAt(i) - DOOR) < r || Math.abs(d - pickAt(i)) < r) return true; return false; };
    const one = (pool, d, lat, ry, y) => { ensure(pool); const m = pool[0]; if (d < meD - 24 || d > meD + 448) return null; const sp = sample(d), c = Math.cos(sp.yaw), n = Math.sin(sp.yaw); m.visible = true; m.position.set(sp.x + c * (lat || 0), sp.y + (y || 0), sp.z - n * (lat || 0)); m.rotation.set(0, -sp.yaw + (ry || 0), 0); return m; };
    const shops = (pool, a, b) => grid(ctx, pool, 13.1, 8, a, b, s => [sd(s) * 14.1, 0.05, turn(s)]);
    // people stroll along the pavement; they face the road or walk beside it
    const folk = (gap, a, b, lat) => grid(ctx, P.dlFolk, gap, 7, a, b, (s, d) => near(d, 9) ? null : [(hash(s * 1.9) < 0.5 ? -1 : 1) * (lat + hash(s * 3.7) * 1.3), 0.18 + Math.abs(Math.sin(now * 5 + s)) * 0.04, hash(s * 5.1) < 0.5 ? 0.2 : Math.PI, 0, Math.sin(now * 5 + s) * 0.04]);
    if (meD < HILL + 30){
      shops(P.dlShop, 0, HILL - 20); grid(ctx, P.dlFlags, 46, 30, 0, HILL - 30, (s, d) => near(d, 16) ? null : [0, 0]); folk(17, 0, HILL - 10, 6.5);
      grid(ctx, P.dlStall, 37, 21, 0, HILL - 20, (s, d) => near(d, 12) ? null : [-sd(s) * 8.1, 0.18, turn(s + 1)]); grid(ctx, P.dlMoped, 71, 40, 0, HILL - 20, s => [sd(s) * 5.9, 0.18, sd(s) * 0.25]);
      one(P.dlGate1, 24);
    }
    if (meD > HILL - 460 && meD < PARK + 30){
      one(P.dlGate2, HILL + 4);
      grid(ctx, P.dlVilla, 15, 9, HILL + 10, PARK - 30, s => [sd(s) * 17, 0.1, turn(s)]); grid(ctx, P.dlWall, 12.2, 5, HILL + 12, PARK - 20, (s, d) => near(d, 9) ? null : [sd(s) * 9.9, 0.15, turn(s)]); grid(ctx, P.dlPole, 32, 14, HILL + 10, PARK - 40, () => [8.7, 0.1, 0]);
      grid(ctx, P.dlApt, 38, 22, HILL + 200, PARK + 30, (s, d) => [sd(s) * (d > PARK - 900 ? 33 : 52), d > PARK - 900 ? 0 : 3, turn(s)]); folk(44, HILL + 10, PARK - 10, 6.4); grid(ctx, P.dlCat, 88, 52, HILL + 10, PARK - 10, s => [sd(s) * 6.6, 0.19, sd(s) < 0 ? -1.2 : 1.2 + Math.PI * 0]);
      grid(ctx, P.dlMoped, 96, 33, HILL + 10, PARK - 10, s => [-sd(s) * 5.9, 0.18, 0.2]); grid(ctx, P.cherry, 54, 41, HILL + 30, PARK - 20, s => [sd(s + 1) * 24, 0.5, hash(s) * 6]);
      for (const m of P.dlCat) if (m.visible && m.userData.tail) m.userData.tail.rotation.x = 0.35 + Math.sin(now * 2.4 + m.position.x) * 0.3;
    }
    if (meD > PARK - 460 && meD < RIVER + 30){
      grid(ctx, P.mapleRed, 17, 4, PARK + 12, RIVER + 10, s => [sd(s) * (9.5 + hash(s) * 3), 0, hash(s) * 6]); grid(ctx, P.ginkgo, 23, 12, PARK + 12, RIVER - 4, s => [sd(s + 1) * (14 + hash(s * 3) * 6), 0.4, hash(s) * 6]); grid(ctx, P.cherry, 29, 20, PARK + 12, RIVER - 4, s => [sd(s) * (20 + hash(s * 5) * 8), 0.9, hash(s) * 6]);
      grid(ctx, P.dlLamp, 42, 25, PARK + 12, RIVER, s => [sd(s) * 6.0, 0, turn(s)]); grid(ctx, P.parkBench, 66, 34, PARK + 12, RIVER, s => [sd(s) * 7.1, 0, 0]);
    }
    if (meD > RIVER - 460 && meD < NIGHT + 30){
      grid(ctx, P.dlLamp, 38, 15, RIVER + 1, NIGHT - 10, () => [-6.1, 0, 0]); grid(ctx, P.cityTree, 26, 8, RIVER + 20, NIGHT - 30, s => [12 + hash(s) * 7, 0, hash(s) * 6]); grid(ctx, P.cherry, 41, 20, RIVER + 20, NIGHT - 30, s => [22 + hash(s) * 8, 0.8, hash(s) * 6]);
      grid(ctx, P.dlMat, 64, 40, RIVER + 20, NIGHT - 60, (s, d) => near(d, 12) ? null : [8.6 + hash(s) * 1.5, 0, hash(s) * 3]); folk(52, RIVER + 20, NIGHT - 40, 6.0); grid(ctx, P.canola, 24, 3, RIVER + 30, NIGHT - 90, () => [-8.4, -0.1]);
      for (const [pool, ph] of [[P.citySkyA, 10], [P.citySkyB, 42], [P.citySkyC, 74], [P.citySkyD, 106]]) grid(ctx, pool, 128, ph, RIVER - 200, NIGHT - 30, s => [-128 - hash(s + ph) * 14, -3]);
      one(P.dlBridge, meD < 16500 ? 15900 : 17940);
      one(P.dlHoop, dropAt(5) - 2, 12.5, 0, 0);
    }
    if (meD > NIGHT - 460){
      one(P.dlGate3, NIGHT + 8);
      shops(P.dlShopN, NIGHT + 12, END + 380); grid(ctx, P.dlLant, 31, 24, NIGHT + 20, END - 40, (s, d) => near(d, 14) ? null : [0, 0]); grid(ctx, P.dlStallN, 26, 15, NIGHT + 16, END + 100, (s, d) => near(d, 12) ? null : [-sd(s) * 8.1, 0.18, turn(s + 1)]);
      grid(ctx, P.dlLampN, 22, 10, NIGHT + 14, END + 300, s => [sd(s) * 5.75, 0.18, turn(s)]); folk(12, NIGHT + 12, END + 90, 6.5); grid(ctx, P.dlMoped, 83, 50, NIGHT + 10, END - 20, s => [sd(s) * 6.0, 0.18, 0.2]);
      grid(ctx, P.dlAptN, 40, 30, 20100, 21300, s => [sd(s) * 30, 0, turn(s)]);
      one(P.dlStage, dropAt(7) + DOOR + 12, -11.2, 0, 0.1);
    }

    /* arches */
    arches.forEach(a => { a.visible = false; });
    const show = (k, i) => {
      if (i < 0 || i > 7) return; const d = k ? dropAt(i) : pickAt(i); if (d < meD - 24 || d > meD + 448) return; const a = arches[k], o = ORDERS[i];
      if (lastArch[k] !== i){ lastArch[k] = i; paintArch(a.userData.tex, k ? '🏠 배달 도착' : '🛍️ PICK UP', k ? o.to : o.shop, k ? '#d8366a' : '#128f84', o.icon); }
      const sp = sample(d); a.visible = true; a.position.set(sp.x, sp.y, sp.z); a.rotation.set(0, -sp.yaw, 0); a.userData.mark.material.opacity = 0.72 + Math.sin(now * 5) * 0.22;
    };
    show(0, meD > pickAt(Math.min(7, q.i)) + 24 ? q.i + 1 : q.i); show(0, q.carry ? q.i : -1); if (meD < pickAt(Math.min(7, q.i)) && q.i > 0 && !q.carry && meD < dropAt(q.i - 1) + 24) show(1, q.i - 1); else show(1, q.i);

    /* the cook waves the rider off, the customer waits at the door */
    const ci = Math.min(7, q.i), cook = one(P.dlChef, pickAt(q.carry || q.i > 7 ? ci : q.i) + 9, 5.9, Math.PI - 0.5, 0.19);
    if (cook) wave(cook, now, 1);
    const last = q.i > 0 && meD < dropAt(q.i - 1) + DOOR + 24, gi = last ? q.i - 1 : ci, gd = dropAt(gi) + DOOR, river = zoneOf(gd) === 'river'; ensure(P.dlGuest);
    if (!river && gi !== 7) one(P.dlDoor, gd + 1.2, -8.2, 0, 0.19);
    const gm = P.dlGuest[gi], sp = gd > meD - 24 && gd < meD + 448 ? sample(gd) : null, glat = -5.45;
    if (gm && sp){ const r = race.dlv.res.find(x => x.i === gi), happy = r && r.st >= 4, jump = happy ? Math.abs(Math.sin(now * 7)) * 0.42 : 0; gm.visible = true; gm.scale.setScalar(1.12); gm.position.set(sp.x + Math.cos(sp.yaw) * glat, sp.y + (river ? 0 : 0.19) + jump, sp.z - Math.sin(sp.yaw) * glat); gm.rotation.set(0, -sp.yaw + Math.PI + 0.62, r && !happy ? Math.sin(now * 3) * 0.05 : 0); wave(gm, now, happy ? 2 : r ? 0 : 1);
      if (bubbleT > 0){ bubbleT -= dt; bubble.visible = true; bubble.position.set(gm.position.x + 1.3, gm.position.y + 2.75, gm.position.z); bubble.material.color.setScalar(GFX.U.uUnlit.value); } else bubble.visible = false; }
    else { bubble.visible = false; if (bubbleT > 0) bubbleT -= dt; }

    /* the bag flies from the bike into the customer's arms */
    bag.visible = false;
    if (fly){
      fly.t += dt; const k = Math.min(1, fly.t / 0.80), a = sample(fly.from), bD = dropAt(fly.i) + DOOR, b = sample(bD), ax = a.x + Math.cos(a.yaw) * fly.lane, az = a.z - Math.sin(a.yaw) * fly.lane, bx = b.x + Math.cos(b.yaw) * glat, bz = b.z - Math.sin(b.yaw) * glat;
      bag.visible = fly.t < 4; bag.scale.setScalar(1.25); bag.position.set(lerp(ax, bx, k), lerp(a.y + 1.3, b.y + 1.35, k) + Math.sin(k * Math.PI) * 2.3, lerp(az, bz + 0.42, k)); bag.rotation.set(k < 1 ? k * 9 : 0, k * 5, 0);
      if (k >= 1 && !fly.hit){ fly.hit = true; if (E) for (let i = 0; i < (fly.st >= 4 ? 46 : 12); i++){ const r = Math.random, an = r() * TAU, v = 1.5 + r() * 2.6; E(bx, b.y + 1.9, bz, Math.cos(an) * v, 2.2 + r() * 3.2, Math.sin(an) * v, { g: 4.2, life: 1.2 + r() * 0.8, size: 0.07 + r() * 0.06, shape: 6, color: ['#ff4d6d', '#ffd23f', '#3ec6ff', '#7ae582', '#c77dff'][(r() * 5) | 0] }); } }
      if (fly.t > 4) fly = null;
    }
    /* steam from the kitchens, petals on the hill, sparks at the market */
    if (E && dt > 0){ const R = Math.random, z = zoneOf(meD);
      if ((z === 'market' || z === 'night') && R() < dt * 9){ const d = Math.min(END, meD + 8 + R() * 50), p = sample(d), x = (R() < 0.5 ? -1 : 1) * (7.6 + R()); E(p.x + Math.cos(p.yaw) * x, p.y + 1.6, p.z - Math.sin(p.yaw) * x, 0.1, 0.9 + R() * 0.5, 0, { g: -0.1, life: 1.8, size: 0.34, shape: 0, color: z === 'night' ? '#b8a8d8' : '#fffaf0' }); }
      if (z === 'park' && R() < dt * 12){ const p = sample(meD + 6 + R() * 36), x = (R() - 0.5) * 18; E(p.x + x, p.y + 4 + R() * 4, p.z, (R() - 0.5) * 0.8, -0.6, 0.2, { g: 0.5, life: 4, size: 0.065, shape: 1, color: ['#e6402a', '#fbc72a', '#ffb6cf'][(R() * 3) | 0] }); }
      if (meD > END - 260 && R() < dt * 40){ const p = sample(Math.min(END + 20, meD + 6 + R() * 40)), x = (R() - 0.5) * 14; E(p.x + x, p.y + 7 + R() * 4, p.z, R() - 0.5, -0.5, 0, { g: 0.9, life: 3.2, size: 0.10 + R() * 0.06, shape: 6, color: ['#ff4d6d', '#ffd23f', '#3ec6ff', '#7ae582', '#c77dff'][(R() * 5) | 0] }); }
    }
  }
  function wave(m, now, k){ const a = m.userData.arms; if (!a) return; const t = now * (k > 1 ? 11 : 6) + m.position.x * 0.01; a[1].rotation.z = k ? 2.55 + Math.sin(t) * 0.35 : 0.35; a[0].rotation.z = k > 1 ? -2.55 - Math.sin(t) * 0.35 : -0.35; }
  function hide(){ alive = false; skyNow = null; if (S){ for (const k in S) S[k].hide(); arches.forEach(a => { a.visible = false; }); bag.visible = false; bubble.visible = false; } fly = null; }

  /* =====================================================================
     7. Delivery boxes on the bikes
     ===================================================================== */
  const BOX_KITS = {
    mint:   { id: 'mint',   icon: '🛵', name: '민트 번개',     sub: '민트 통 · 노랑 번개',       body: '#3fd0b4', trim: '#fffdf5', mark: '#ffd22e', art: '⚡' },
    chick:  { id: 'chick',  icon: '🐥', name: '병아리 배달통', sub: '노랑 통 · 병아리 얼굴',     body: '#ffd22e', trim: '#ff8a1f', mark: '#3a2f45', art: 'face' },
    iron:   { id: 'iron',   icon: '🥡', name: '추억의 철가방', sub: '반짝 은색 · 빨간 손잡이',   body: '#cfd6e0', trim: '#e0483f', mark: '#e0483f', art: '中' },
    pig:    { id: 'pig',    icon: '🐷', name: '꿀꿀 돼지통',   sub: '핑크 통 · 돼지 코',         body: '#ff9dbd', trim: '#ff6f9f', mark: '#8a3050', art: 'pig' },
    pizza:  { id: 'pizza',  icon: '🍕', name: '피자 특급',     sub: '빨강 통 · 체크무늬',        body: '#f0414f', trim: '#fffdf5', mark: '#fffdf5', art: '🍕' },
    galaxy: { id: 'galaxy', icon: '🌌', name: '은하 특송',     sub: '보라 통 · 별무늬',          body: '#6a4fd0', trim: '#ffe14d', mark: '#ffe14d', art: '★' }
  };
  const BOX_KIT_LIST = Object.values(BOX_KITS), getBoxKit = id => BOX_KITS[id] || BOX_KITS.mint, protos = {};
  function boxProto(k){
    if (protos[k.id]) return protos[k.id];
    const g = new THREE.Group(), b = pl(k.body, 0.45), t = pl(k.trim, 0.45), dk = pl('#3a3a48', 0.6);
    // rack
    for (const s of [-1, 1]){ const q = cyl(0.012, 0.012, 0.50, 6, dk, s * 0.085, 0.74, 0.47, g); q.rotation.x = -0.25; } box(0.24, 0.022, 0.42, dk, 0, 0.975, 0.54, g);
    box(0.42, 0.38, 0.40, b, 0, 1.18, 0.56, g); box(0.45, 0.065, 0.43, t, 0, 1.39, 0.56, g); box(0.45, 0.04, 0.43, t, 0, 1.01, 0.56, g); box(0.14, 0.03, 0.03, dk, 0, 1.445, 0.56, g); for (const s of [-1, 1]) box(0.03, 0.05, 0.03, dk, s * 0.06, 1.43, 0.56, g);
    const art = paint(256, 256, x => { x.fillStyle = k.body; x.fillRect(0, 0, 256, 256); x.fillStyle = k.mark; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (k.art === 'face'){ for (const q of [76, 180]){ x.beginPath(); x.arc(q, 92, 17, 0, 7); x.fill(); } x.fillStyle = '#ff8a1f'; x.beginPath(); x.moveTo(98, 118); x.lineTo(158, 118); x.lineTo(128, 156); x.fill(); x.fillStyle = '#ffab8a'; for (const q of [44, 212]){ x.beginPath(); x.arc(q, 128, 17, 0, 7); x.fill(); } }
      else if (k.art === 'pig'){ for (const q of [72, 184]){ x.beginPath(); x.arc(q, 78, 14, 0, 7); x.fill(); } x.fillStyle = '#ff6f9f'; x.beginPath(); x.ellipse(128, 128, 48, 34, 0, 0, 7); x.fill(); x.fillStyle = k.mark; for (const q of [111, 145]){ x.beginPath(); x.ellipse(q, 128, 8, 13, 0, 0, 7); x.fill(); } }
      else { if (k.id === 'pizza') for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++){ x.fillStyle = (i + j) % 2 ? '#fffdf5' : '#3a2f45'; x.fillRect(i * 32, j * 16, 32, 16); } x.fillStyle = k.mark; x.font = '900 128px sans-serif'; x.fillText(k.art, 128, 112); }
      x.fillStyle = k.mark; x.font = '900 46px sans-serif'; x.fillText('펀라배달', 128, 218); });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.35), new THREE.MeshStandardMaterial({ map: art, roughness: 0.5 })); q.position.set(0, 1.20, 0.764); g.add(q);
    ball(g, 0.022, lit('#ff2a3c', 2.2), -0.17, 1.02, 0.785); ball(g, 0.022, lit('#ff2a3c', 2.2), 0.17, 1.02, 0.785);
    // extra food strapped on top: more with every bigger order
    const pile = [0, 1, 2, 3].map(i => { const p = new THREE.Group(); g.add(p); box(0.38 - i * 0.02, 0.085, 0.36 - i * 0.015, pl(['#fff3d8', '#f2c98a', '#fff3d8', '#f2c98a'][i]), (i % 2 - 0.5) * 0.02, 1.475 + i * 0.09, 0.56, p); box(0.385 - i * 0.02, 0.03, 0.365 - i * 0.015, pl([C.red, C.grn, C.org, C.blu][i]), (i % 2 - 0.5) * 0.02, 1.475 + i * 0.09, 0.56, p); return p; });
    g.userData = { pile }; return protos[k.id] = window.FUNRIDE_BATCH.compact(g);
  }
  function attachBox(rig, kit){ const b = window.FUNRIDE_BATCH.cloneProp(boxProto(kit)); rig.bikeGroup.add(b); rig.dlvBox = b; b.userData.pile.forEach(p => { p.visible = false; }); return rig; }
  function animateBox(rig, r, race, now){
    const b = rig.dlvBox; if (!b) return; const o = r.me ? carrying(race) : null, n = r.me ? (o ? [0, 1, 2, 2, 1, 3, 3, 4][ORDERS.indexOf(o)] : 0) : (r.num2 || 0);
    b.userData.pile.forEach((p, i) => { p.visible = i < n; p.rotation.z = Math.sin(now * 7 + i * 0.6) * 0.012 * i * Math.min(1, (r.v || 0) / 6); });
  }
  const NICK = ['번개손 철수', '총알배송 영희', '국물사수 만식', '단무지 두배', '오토바이보다 민수', '언덕위의 제왕', '골목길 박사', '초인종 장인', '식기전에 도착', '별다섯 수집가', '리뷰천사 지은', '곱빼기 상민', '김치국물 안흘림', '지름길의 신', '콜라 안흔듦'];
  const pickRivals = list => { const n = NICK.slice().sort(() => Math.random() - 0.5); return list.map((r, i) => Object.assign({}, r, { name: n[i % n.length], num2: i % 4 })); };
  const rivalBox = i => BOX_KIT_LIST[(i * 5 + 1) % 6];

  window.FUNRIDE_DELIVERY = { ORDERS, BOX_KITS, BOX_KIT_LIST, getBoxKit, rivalBox, pickRivals, attachBox, animateBox, makePools, look, update, hide, zoneOf, play, hud, newState, snapshot, drag, fillResult, avgStars, won, pickAt, dropAt, starsFor,
    kit: { paint, surf, speck, edges, SURF, waterMat, pl, ball, ex, person, createGate, rr } };
})();
