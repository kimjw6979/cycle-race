/* =========================================================================
   FUN-RIDE 3D (펀라) — Modular Course Catalog (courses.js)
   - Removed: cyber_neon80, osaka_sakura40 (and replaced inside Multi-Theme Tours)
   - Preserved: Gwangmyeong Keirin (60 Laps) & Indoor Velodrome (80 Laps)
   - Added: 3 F1 Grand Prix Circuits (Spain Madring 30L, UK Silverstone 40L, Belgium Spa 50L)
   - Added: Event Game 'Animal Run' (African Savanna 60km)
   ========================================================================= */
(function(){
  const ENV_META = {
    mountain:      { label:'산악 성곽',       tagClass:'mountain' },
    hanriver:      { label:'한강 강변',       tagClass:'hanriver' },
    coast:         { label:'제주 해안',       tagClass:'coast' },
    velodrome:     { label:'트랙 20km',       tagClass:'velodrome' },
    keirin:        { label:'경륜 20km',       tagClass:'keirin' },
    f1_circuit:    { label:'F1 그랑프리',     tagClass:'f1' },
    savanna:       { label:'애니멀 런 60km',  tagClass:'savanna' },
    taebaek:       { label:'태백 고원',       tagClass:'taebaek' },
    snow:          { label:'겨울 눈길',       tagClass:'snow' },
    city:          { label:'네온 도심',       tagClass:'city' },
    countryside:   { label:'무지개 시골길',   tagClass:'countryside' },
    rainbow_pop:   { label:'레인보우 팝',     tagClass:'rainbowpop' },
    undersea:      { label:'해저 터널',       tagClass:'undersea' },
    night_highway: { label:'야간 고속',       tagClass:'nighthwy' },
    giant_room:    { label:'거인의 방',       tagClass:'giant' },
    secret_garden: { label:'비밀정원',        tagClass:'secretgarden' },
    calm_trail:    { label:'수변 힐링',       tagClass:'calmtrail' },
    space_station: { label:'우주 은하수',     tagClass:'spacestation' },
    desert_oasis:  { label:'사막 피라미드',   tagClass:'desertoasis' },
    sky_island:    { label:'하늘섬 열기구',   tagClass:'skyisland' },
    venice_canal:  { label:'베네치아 운하',   tagClass:'venice' },
    swiss_alps:    { label:'스위스 알프스',   tagClass:'swiss' },
    dessert_bakery:{ label:'디저트 서킷',     tagClass:'bakery' },
    japan_autumn:  { label:'단풍 계곡',       tagClass:'autumn' },
    multitour:     { label:'멀티 투어',       tagClass:'multitour' }
  };

  function buildVelodromeSegs(laps){
    const segs = [];
    for (let i = 0; i < laps; i++){
      segs.push([60, 0, 0]);
      segs.push([65, 0, -0.36]);
      segs.push([60, 0, 0]);
      segs.push([65, 0, -0.36]);
    }
    return segs;
  }

  function buildKeirinSegs(laps){
    const segs = [];
    for (let i = 0; i < laps; i++){
      segs.push([76, 0, 0]);
      segs.push([91, 0, -0.34]);
      segs.push([76, 0, 0]);
      segs.push([90, 0, -0.34]);
    }
    return segs;
  }

  function buildDessertCircuitSegs(laps){
    const segs = [];
    for (let i = 0; i < laps; i++){
      segs.push([700,  0.3,  0.03]);
      segs.push([450,  2.2, -0.20]);
      segs.push([650, -1.6,  0.05]);
      segs.push([500,  0.4,  0.22]);
      segs.push([700, -0.3, -0.04]);
    }
    return segs;
  }

  function repeatLapSegs(lapSegs, laps){
    const out = [];
    for (let i = 0; i < laps; i++){
      for (const s of lapSegs) out.push([s[0], s[1], s[2]]);
    }
    return out;
  }

  // Exact normalized [x, y] closed-loop 2D silhouettes traced from the 3 F1 Circuit diagrams
  // (Silverstone UK, Spa-Francorchamps Belgium, Madring Spain)
  const F1_SILHOUETTES = {
    // 영국 그랑프리 · 실버스톤 (18코너, 시계방향)
    uk: [
      [0.33,0.16], [0.43,0.28], [0.50,0.36], [0.50,0.44], [0.49,0.52],
      [0.54,0.61], [0.57,0.64], [0.50,0.68], [0.54,0.72], [0.60,0.71],
      [0.67,0.58], [0.76,0.45], [0.79,0.37], [0.75,0.34], [0.71,0.32],
      [0.72,0.26], [0.79,0.29], [0.84,0.38], [0.87,0.56], [0.88,0.69],
      [0.84,0.73], [0.72,0.76], [0.64,0.77], [0.60,0.80], [0.55,0.78],
      [0.48,0.81], [0.44,0.74], [0.32,0.64], [0.19,0.54], [0.12,0.47],
      [0.14,0.41], [0.22,0.34], [0.27,0.27], [0.24,0.23], [0.26,0.19],
      [0.30,0.15], [0.33,0.16]
    ],
    // 벨기에 그랑프리 · 스파-프랑코르샹 (19코너, 시계방향)
    belgium: [
      [0.26,0.66], [0.20,0.74], [0.15,0.80], [0.16,0.71], [0.21,0.58],
      [0.27,0.48], [0.29,0.43], [0.35,0.40], [0.44,0.30], [0.58,0.20],
      [0.68,0.12], [0.71,0.15], [0.76,0.12], [0.82,0.19], [0.85,0.26],
      [0.82,0.29], [0.78,0.21], [0.68,0.28], [0.60,0.34], [0.60,0.42],
      [0.63,0.46], [0.72,0.49], [0.77,0.52], [0.77,0.58], [0.83,0.63],
      [0.86,0.68], [0.84,0.75], [0.79,0.76], [0.69,0.70], [0.61,0.57],
      [0.54,0.52], [0.49,0.53], [0.41,0.60], [0.33,0.64], [0.31,0.60],
      [0.26,0.66]
    ],
    // 스페인 그랑프리 · 마드링 마드리드 (22코너, 시계방향)
    spain: [
      [0.21,0.68], [0.19,0.48], [0.18,0.40], [0.15,0.35], [0.17,0.30],
      [0.29,0.22], [0.40,0.16], [0.47,0.17], [0.51,0.20], [0.54,0.19],
      [0.61,0.17], [0.65,0.13], [0.68,0.17], [0.72,0.15], [0.79,0.15],
      [0.83,0.20], [0.90,0.17], [0.94,0.23], [0.92,0.31], [0.84,0.28],
      [0.75,0.20], [0.70,0.26], [0.62,0.28], [0.56,0.34], [0.57,0.44],
      [0.50,0.50], [0.49,0.61], [0.44,0.64], [0.35,0.67], [0.36,0.75],
      [0.30,0.78], [0.23,0.78], [0.21,0.68]
    ]
  };

  function makeF1LapSegments(laps, lapLen, s1Name, s2Name, s3Name, isSpa){
    const segs = [];
    const marks = laps <= 30 ? [10, 20, 30] : (laps <= 40 ? [10, 20, 30, 40] : [10, 25, 40, 50]);
    marks.forEach((lapNum, idx) => {
      const baseD = (lapNum - 1) * lapLen;
      if (lapNum === laps){
        segs.push({ name:`파이널 ${laps}랩 체커기 SPRINT`, kind:'sprint', start:Math.round(baseD + lapLen * 0.45), end:Math.round(laps * lapLen) });
      } else if (isSpa && idx === 1){
        segs.push({ name:`${lapNum}랩 오 루즈~라디용 KOM`, kind:'kom', start:Math.round(baseD + lapLen * 0.14), end:Math.round(baseD + lapLen * 0.44) });
      } else {
        const label = idx === 0 ? `${lapNum}랩 ${s1Name}` : (idx === 1 ? `${lapNum}랩 ${s2Name}` : `${lapNum}랩 ${s3Name}`);
        segs.push({ name:label, kind:'sprint', start:Math.round(baseD + lapLen * 0.30), end:Math.round(baseD + lapLen * 0.65) });
      }
    });
    return segs;
  }

  // 1-Lap geometry for each F1 circuit (bicycle-scaled 1.35 ~ 1.45 km per lap)
  const F1_SPAIN_LAP = [
    [160,  0.0,  0.00], // Start/Finish Straight (Straight Mode)
    [110,  0.4,  0.26], // T1-T3 Sweeping Right
    [175,  0.5,  0.03], // Sector 1 Straight Mode Zone
    [115,  0.3,  0.22], // T4-T6 Speed Trap Chicane
    [125, -0.4, -0.18], // T7-T9 Technical S-Bends
    [130,  0.8,  0.28], // T10-T12 Banked Hairpin Loop
    [120, -0.8, -0.20], // T13-T15 Fast Exit
    [135, -0.6,  0.18], // T16-T18 Stadium Section
    [140, -0.2, -0.16], // T19-T20B Sector 3 Chicane
    [140,  0.0,  0.24]  // T21-T22 Overtake Activation -> Home Straight
  ]; // Sum = 1350m (30 Laps = 40.5 km, smooth ±1~2 dial swing)

  const F1_UK_LAP = [
    [165,  0.0,  0.00], // Hamilton Straight (Start/Finish)
    [115,  0.3,  0.22], // Abbey & Farm (T1-T2)
    [120,  0.4, -0.26], // Village & The Loop (T3-T4)
    [185,  0.2,  0.02], // Wellington Straight (Straight Mode Zone)
    [130,  0.6,  0.28], // Brooklands & Luffield (T6-T7)
    [135, -0.5,  0.18], // Woodcote & Copse (T8-T9)
    [145, -0.4, -0.24], // Maggotts & Becketts High-Speed S-Curves (T10-T13)
    [195, -0.3,  0.01], // Hangar Straight (Speed Trap & Straight Mode)
    [110,  0.1,  0.26], // Stowe & Vale (T15-T16)
    [100, -0.2, -0.18]  // Club Corner (T17-T18 Overtake Zone)
  ]; // Sum = 1400m (40 Laps = 56.0 km, smooth ±1 dial swing)

  const F1_BELGIUM_LAP = [
    [140, -0.5,  0.02], // Start Straight -> La Source Hairpin
    [100, -0.8,  0.30], // La Source Descent toward Eau Rouge
    [165,  1.8, -0.22], // Eau Rouge & Raidillon Uphill (Balanced for 50-lap rhythm!)
    [215,  0.4,  0.02], // Kemmel Straight (Speed Trap & Straight Mode Zone)
    [120, -0.4,  0.24], // Les Combes & Malmedy (T5-T7)
    [125, -0.9,  0.28], // Bruxelles Hairpin (T8-T9)
    [155, -1.0, -0.24], // Pouhon Double-Left Downhill (T10-T11)
    [135, -0.4,  0.20], // Campus & Stavelot (T12-T14)
    [185,  0.8, -0.06], // Blanchimont High-Speed Sweeper (T15-T17)
    [110,  0.0,  0.26]  // Bus Stop Chicane (T18-T19 Overtake Zone)
  ]; // Sum = 1450m (50 Laps = 72.5 km, smooth ±2~3 dial swing)

  const SUB_DISTRICTS = {
    savanna: [
      { name:'아침 황금 사바나 · 바오밥 & 기린', phase:'day' },
      { name:'오아시스 물웅덩이 · 코끼리 & 얼룩말', phase:'day' },
      { name:'붉은 바위 언덕 · 코뿔소 & 미어캣', phase:'day' },
      { name:'붉은 아프리카 석양 · 사바나 피니시', phase:'sunset' }
    ],
    f1_circuit: [
      { name:'오프닝 스틴트 · F1 그린 라이트', phase:'day' },
      { name:'미들 스틴트 · 타이어 전략 싸움', phase:'day' },
      { name:'후반 어택 · 패스티스트 랩 도전', phase:'day' },
      { name:'파이널 스틴트 · 노을빛 체커기 승부', phase:'sunset' }
    ],
    venice_canal: [
      { name:'대운하 팔라초 저택가', phase:'day' },
      { name:'산마르코 석조 아치 회랑', phase:'day' },
      { name:'부라노 운하 정원길', phase:'day' },
      { name:'리알토 황금 노을 대운하', phase:'sunset' }
    ],
    swiss_alps: [
      { name:'브리엔츠 호숫가 샬레 마을', phase:'day' },
      { name:'빙하 철교 석조 고가 협곡', phase:'day' },
      { name:'융프라우 만년설 눈발 고원', phase:'day', weather:'snow' },
      { name:'그린델발트 석양 초원 활강', phase:'sunset' }
    ],
    city: [
      { name:'테헤란로 초고층 오피스', phase:'day' },
      { name:'여의도 가로수길 대로', phase:'day' },
      { name:'강남 네온 번화가 노을', phase:'sunset' },
      { name:'광화문 미드나잇 야경 시티', phase:'night' }
    ],
    hanriver: [
      { name:'아라뱃길 유채꽃 수변길' },
      { name:'여의도 스카이라인 강변' },
      { name:'잠실 노을 단풍 강변' },
      { name:'팔당 별빛 야경 대교' }
    ],
    coast: [
      { name:'김녕 야자수 에메랄드 해변', phase:'day' },
      { name:'월정 풍력발전 해안 절벽', phase:'day' },
      { name:'성산 유채꽃 오름 전망길', phase:'day' },
      { name:'표선 황금 노을 등대 해안', phase:'sunset' }
    ],
    taebaek: [
      { name:'구문소 테라코타 암봉 협곡', phase:'day' },
      { name:'만항재 붉은 단풍 숲 능선', phase:'day', weather:'autumn' },
      { name:'삼수령 바람의 언덕 풍차길', phase:'day' },
      { name:'매봉산 황금 노을 협곡 활강', phase:'sunset' }
    ],
    japan_autumn: [
      { name:'아라시야마 붉은 단풍 계곡', phase:'day', weather:'autumn' },
      { name:'도리이 신사 은행나무 회랑', phase:'day', weather:'autumn' },
      { name:'석조 아치교 에메랄드 계곡', phase:'sunset', weather:'autumn' },
      { name:'교토 황혼 오층탑 단풍길', phase:'sunset', weather:'autumn' }
    ],
    snow: [
      { name:'대관령 눈 덮인 전나무 숲', phase:'day', weather:'snow' },
      { name:'설원 풍력발전 고원 능선', phase:'day', weather:'snow' },
      { name:'알프스 설봉 빙하 전망길', phase:'sunset', weather:'snow' },
      { name:'별빛 야간 설원 가로등길', phase:'night', weather:'snow' }
    ],
    countryside: [
      { name:'햇살 전봇대 시골 숲길', phase:'day' },
      { name:'시골 마을·초록 들판길', phase:'day' },
      { name:'무지개 유채꽃 언덕', phase:'day' },
      { name:'노을빛 전원 오두막 귀갓길', phase:'sunset' }
    ],
    rainbow_pop: [
      { name:'스카이 아치 팝 하이웨이', phase:'day' },
      { name:'파스텔 블록 토이 시티', phase:'day' },
      { name:'열기구 쌍무지개 광장', phase:'day' },
      { name:'선셋 팝 아케이드 피니시', phase:'sunset' }
    ],
    night_highway: [
      { name:'심야 도심 고속도로 진입' },
      { name:'IC 대형 표지판 갠트리 구간' },
      { name:'하이패스 톨게이트 야경 직선' },
      { name:'강변 스카이라인 야경 피니시' }
    ],
    undersea: [
      { name:'형광 산호초 유리 터널' },
      { name:'만타가오리·돌고래 아쿠아 돔' },
      { name:'심해 상어·해파리 해구 구간' },
      { name:'아틀란티스 심해 중앙 기지' }
    ],
    giant_room: [
      { name:'나무 자·연필 아치 책상길' },
      { name:'거인의 책탑·레고 캐년' },
      { name:'커피 머그잔·콜라캔 광장' },
      { name:'루빅스 큐브·주사위 타운' }
    ],
    secret_garden: [
      { name:'마루 밑 들보 햇살 길', phase:'day' },
      { name:'점박이 버섯 요정 마을', phase:'day' },
      { name:'꽃덩굴 아치·작은 집 정원', phase:'day' },
      { name:'황혼 등불 비밀 꽃밭', phase:'sunset' }
    ],
    calm_trail: [
      { name:'아침 안개 잔잔한 호숫길', phase:'day' },
      { name:'자작나무 숲 수변 산책로', phase:'day' },
      { name:'오후 햇살 쉼터 벤치 구간', phase:'day' },
      { name:'노을빛 고요한 호수 귀환', phase:'sunset' }
    ],
    space_station: [
      { name:'저궤도 회전 링 게이트' },
      { name:'태양광 어레이 궤도 브릿지' },
      { name:'토성·행성 관측 스카이웨이' },
      { name:'은하수 최종 도킹 구역' }
    ],
    desert_oasis: [
      { name:'사암 신전 열주 대로', phase:'day' },
      { name:'대피라미드·오벨리스크 사구', phase:'day' },
      { name:'초록 야자수 오아시스 마을', phase:'day' },
      { name:'타오르는 횃불 사막 석양', phase:'sunset' }
    ],
    sky_island: [
      { name:'구름 바다 천공 다리', phase:'day' },
      { name:'초대형 열기구 축제 하늘', phase:'day' },
      { name:'폭포·풍차 공중 섬 군락', phase:'day' },
      { name:'황금 노을 하늘 성채', phase:'sunset' }
    ],
    dessert_bakery: [
      { name:'슈가 도넛 아치 대로', phase:'day' },
      { name:'휘낭시에·크림빵 오두막 마을', phase:'day' },
      { name:'마카롱·롤리팝 캔디 광장', phase:'day' },
      { name:'노을빛 딸기 케이크 피니시', phase:'sunset' }
    ],
    mountain: [
      { name:'산악 성곽 침엽수 숲길', phase:'day' },
      { name:'가을 단풍 능선 고갯길', phase:'day', weather:'autumn' },
      { name:'암벽 전망대 산마루 구간', phase:'day' },
      { name:'황금 노을 성곽 다운힐', phase:'sunset' }
    ]
  };

  const BUILTIN_COURSES = {
    /* ===== EVENT GAME: ANIMAL RUN (AFRICAN SAVANNA 60KM) ===== */
    animal_run60: {
      name:'🦁 이벤트 · 애니멀 런 (아프리카 초원 60km)', env:'savanna', group:'event',
      isAnimalRun:true,
      longBadge:'🐾 애니멀 런 60km', badgeClass:'savanna',
      desc:'자전거 대신 10종의 야생동물이 되어 달리는 특별 이벤트! 바오밥나무 원숭이·미어캣·기린·코끼리·얼룩말·코뿔소가 응원하는 아프리카 초원 60km 대질주!',
      segments:[
        { name:'황금 초원 1차 SPRINT',    kind:'sprint', start:10000, end:11000 },
        { name:'오아시스 물가 SPRINT',    kind:'sprint', start:24000, end:25000 },
        { name:'붉은 바위 언덕 KOM',      kind:'kom',    start:34000, end:37500 },
        { name:'사바나 석양 피니시 SPRINT', kind:'sprint', start:58000, end:60000 }
      ],
      tdfMarks:[
        { d:11000, text:'🦒 황금 사바나 통과! 바오밥나무 원숭이와 기린들이 힘차게 응원합니다!' },
        { d:25000, text:'🐘 오아시스 물웅덩이 통과! 코끼리 가족과 얼룩말 무리가 지나가는 모습을 지켜봅니다!' },
        { d:37500, text:'🦏 붉은 바위 언덕 KOM 정복! 코뿔소와 미어캣 무리를 지나 시원한 초원 활강!' },
        { d:58000, text:'🌅 아프리카 석양 마지막 2km! 야생의 본능으로 피니시까지 전력 질주!' }
      ],
      segs:[
        [3000,  0.2,  0.04], [2500,  1.2, -0.08], [2500, -1.0,  0.07], [2000,  0.4, -0.05], [1000,  0.0,  0.02],
        [3000,  0.6,  0.06], [2500,  1.6, -0.09], [2500, -1.4,  0.08], [2500,  0.5, -0.05], [2500,  0.2,  0.04],
        [1000,  0.0,  0.02],
        [2500,  0.8, -0.07], [2500,  1.8,  0.09], [2000,  2.4, -0.11], [2000,  3.2,  0.12],
        [1750,  4.8, -0.15], [1750,  5.6,  0.17],
        [3000, -4.4, -0.14], [3000, -2.6,  0.10], [3000,  0.4, -0.06], [2500,  1.4,  0.08], [2500, -1.2, -0.07],
        [3000,  0.5,  0.05], [2500, -0.6, -0.05], [2000,  0.2,  0.03], [1000,  0.2, -0.02], [1000,  0.0,  0.01]
      ]
    },

    /* ===== TRACK & F1 GRAND PRIX CIRCUITS (KEIRIN + VELODROME + 3 F1 CIRCUITS) ===== */
    f1_spain30: {
      name:'2027 F1 스페인 그랑프리 (30랩)', env:'f1_circuit', group:'track',
      isF1:true, f1Key:'spain',
      longBadge:'🏁 F1 스페인 30랩', badgeClass:'f1',
      desc:'마드리드 마드링 신설 서킷(22코너 · 2026 데뷔) · 자전거 스케일 1.35km × 30랩(40.5km) · STRAIGHT MODE & SPEED TRAP 반영!',
      lapLen:1350, totalLaps:30,
      f1MapRaw:F1_SILHOUETTES.spain,
      f1Sectors:[0.33, 0.66],
      f1SpeedTrap:0.27,
      f1StraightZones:[[0.0, 0.11], [0.18, 0.30]],
      segments:makeF1LapSegments(30, 1350, '마드링 S1 SPRINT', '마드링 중앙 SPRINT', '마드링 20랩 어택', false),
      tdfMarks:[
        { d:13500, text:'🏁 10랩(13.5km) 돌파! 마드링 22개 코너 리듬을 완벽하게 타고 있습니다!' },
        { d:27000, text:'🔥 20랩(27.0km) 통과! 남은 10랩, 패스티스트 랩을 노려보세요!' },
        { d:39150, text:'🔔 파이널 30랩! 마드리드 체커기가 바로 앞입니다!' }
      ],
      segs:repeatLapSegs(F1_SPAIN_LAP, 30)
    },
    f1_uk40: {
      name:'2027 F1 영국 그랑프리 (40랩)', env:'f1_circuit', group:'track',
      isF1:true, f1Key:'uk',
      longBadge:'🏁 F1 영국 40랩', badgeClass:'f1',
      desc:'1950년 F1 초대 개최지 실버스톤(18코너) · 자전거 스케일 1.40km × 40랩(56.0km) · 마곳-베켓 고속 S자 & 행거 스트레이트!',
      lapLen:1400, totalLaps:40,
      f1MapRaw:F1_SILHOUETTES.uk,
      f1Sectors:[0.34, 0.68],
      f1SpeedTrap:0.78,
      f1StraightZones:[[0.0, 0.10], [0.28, 0.41], [0.72, 0.85]],
      segments:makeF1LapSegments(40, 1400, '웰링턴 스트레이트 SPRINT', '행거 스트레이트 SPRINT', '실버스톤 30랩 어택', false),
      tdfMarks:[
        { d:14000, text:'🇬🇧 10랩(14.0km) 돌파! 실버스톤 고속 코너 구간 페이스 최고입니다!' },
        { d:28000, text:'⚡ 20랩(28.0km) 반환점! 행거 스트레이트 스피드 트랩 최고속 갱신!' },
        { d:42000, text:'🔥 30랩(42.0km) 통과! 마지막 10랩 영국 그랑프리 승부처!' },
        { d:54600, text:'🔔 파이널 40랩! 실버스톤 결승선 체커기까지 풀 스퍼트!' }
      ],
      segs:repeatLapSegs(F1_UK_LAP, 40)
    },
    f1_belgium50: {
      name:'2027 F1 벨기에 그랑프리 (50랩)', env:'f1_circuit', group:'track',
      isF1:true, f1Key:'belgium',
      longBadge:'🏁 F1 벨기에 50랩', badgeClass:'f1',
      desc:'F1 최장 명문 서킷 스파-프랑코르샹(19코너) · 자전거 스케일 1.45km × 50랩(72.5km) · 오 루즈~라디용 업힐 & 케멜 스트레이트!',
      lapLen:1450, totalLaps:50,
      f1MapRaw:F1_SILHOUETTES.belgium,
      f1Sectors:[0.34, 0.72],
      f1SpeedTrap:0.24,
      f1StraightZones:[[0.0, 0.08], [0.24, 0.42], [0.80, 0.92]],
      segments:makeF1LapSegments(50, 1450, '케멜 스트레이트 SPRINT', '오 루즈~라디용 KOM', '블랑시몽 40랩 어택', true),
      tdfMarks:[
        { d:14500, text:'🇧🇪 10랩(14.5km) 돌파! 오 루즈와 라디용 언덕의 리듬을 완벽히 잡았습니다!' },
        { d:36250, text:'⛰️ 25랩(36.3km) 하프웨이! 스파-프랑코르샹의 고저차를 즐기며 후반전 돌입!' },
        { d:58000, text:'🔥 40랩(58.0km) 통과! 남은 10랩, 전설의 스파 우승이 눈앞입니다!' },
        { d:71050, text:'🔔 파이널 50랩! 버스스톱 시케인 통과 후 최종 체커기 스퍼트!' }
      ],
      segs:repeatLapSegs(F1_BELGIUM_LAP, 50)
    },
    keirin10: {
      name:'광명 경륜 그랑프리', env:'keirin', group:'track', longBadge:'경륜 20km',
      desc:'333m 60랩 · 7인 장거리 경륜 · 중간 스프린트 & 타종 승부',
      lapLen:333, totalLaps:60, isKeirin:true, bellDist:19480,
      segments:[
        { name:'15랩 포인트 스프린트', kind:'sprint', start:4662,  end:4995 },
        { name:'30랩 중간 스프린트',   kind:'sprint', start:9657,  end:9990 },
        { name:'45랩 어택 스프린트',   kind:'sprint', start:14652, end:14985 },
        { name:'타종 최종 500m 승부',  kind:'sprint', start:19480, end:19980 }
      ],
      segs:buildKeirinSegs(60)
    },
    velodrome10: {
      name:'실내 벨로드롬 트랙', env:'velodrome', group:'track', longBadge:'트랙 20km',
      desc:'250m 목재 오벌 80랩 · 뱅크 코너 · 파이널 벨',
      lapLen:250, totalLaps:80,
      segments:[
        { name:'20랩 스프린트',      kind:'sprint', start:4750,  end:5000 },
        { name:'40랩 중간 스프린트', kind:'sprint', start:9750,  end:10000 },
        { name:'60랩 어택 스프린트', kind:'sprint', start:14750, end:15000 },
        { name:'파이널 벨 랩',       kind:'sprint', start:19750, end:20000 }
      ],
      segs:buildVelodromeSegs(80)
    },

    /* ===== MULTI-THEME TOURS (CLEANED: NO CYBER, NO OSAKA SAKURA) ===== */
    korea_tour80: {
      name:'🇰🇷 대한민국 국토종주 80km (6테마)', env:'city', group:'multitour',
      longBadge:'🇰🇷 6테마 80km', badgeClass:'multitour',
      desc:'서울 네온 도심 → 한강 강변 → 무지개 시골길 → 태백 붉은 협곡 → 에메랄드 해안 노을 → 심야 고속도로 야경까지 6개 풍경 종주!',
      zones:[
        { start:0,     end:12000, env:'city',          name:'1구간 · 서울 네온 도심',         phase:'day' },
        { start:12000, end:26000, env:'hanriver',      name:'2구간 · 한강 강변 자전거길',     phase:'day' },
        { start:26000, end:40000, env:'countryside',   name:'3구간 · 양평 무지개 시골길',     phase:'day' },
        { start:40000, end:55000, env:'taebaek',       name:'4구간 · 태백 붉은 협곡 고개',    phase:'day' },
        { start:55000, end:68000, env:'coast',         name:'5구간 · 동해 에메랄드 노을 해안', phase:'sunset' },
        { start:68000, end:80000, env:'night_highway', name:'6구간 · 심야 익스프레스 피니시', phase:'night' }
      ],
      segments:[
        { name:'도심 대로 SPRINT',       kind:'sprint', start:10000, end:11000 },
        { name:'한강 강변 SPRINT',       kind:'sprint', start:23000, end:24000 },
        { name:'태백 협곡 메인 KOM',     kind:'kom',    start:45000, end:49000 },
        { name:'동해 해안 SPRINT',       kind:'sprint', start:63000, end:64000 },
        { name:'국토종주 피니시 SPRINT', kind:'sprint', start:78000, end:80000 }
      ],
      bridges:[
        { d:16500, name:'반포대교' },
        { d:22500, name:'팔당대교' }
      ],
      lighthouses:[
        { d:59500, name:'동해 하얀 등대', red:false },
        { d:65000, name:'포항 빨간 등대', red:true }
      ],
      booths:[
        { d:20000, name:'20km 여의도 인증센터' },
        { d:49000, name:'49km 이화령 정상 인증센터' },
        { d:66000, name:'66km 동해안 인증센터' }
      ],
      segs:[
        [3000, 0.3, 0.05], [3000, 1.4, -0.09], [3000, -1.0, 0.08], [3000, 0.2, -0.04],
        [3500, 0.2, 0.04], [3500, 0.8, -0.06], [3500, -0.8, 0.05], [3500, 0.3, -0.04],
        [3500, 1.2, 0.08], [3500, 2.2, -0.11], [3500, -1.8, 0.09], [3500, 0.6, -0.06],
        [3000, 2.2, 0.12], [2000, 3.8, -0.15], [2000, 5.4, 0.18], [2000, 6.6, -0.20], [3000, -5.0, 0.15], [3000, -3.2, -0.11],
        [3500, 0.4, 0.06], [3000, 1.8, -0.09], [3500, -1.6, 0.08], [3000, 0.2, -0.05],
        [3000, 0.4, 0.05], [3000, 1.2, -0.07], [3000, -1.0, 0.06], [2000, 0.2, -0.03], [1000, 0.0, 0.01]
      ]
    },
    world_tour70: {
      name:'🌍 월드 그랜드 투어 70km (4개국)', env:'venice_canal', group:'multitour',
      longBadge:'🌍 4개국 70km', badgeClass:'multitour',
      desc:'이탈리아 베네치아 운하 → 스위스 알프스 빙하열차 → 이집트 고대 사막 피라미드 → 네온 메트로폴리스 야경까지 세계 4대 명소 일주!',
      zones:[
        { start:0,     end:18000, env:'venice_canal', name:'1국 · 이탈리아 베네치아 운하',     phase:'day' },
        { start:18000, end:36000, env:'swiss_alps',   name:'2국 · 스위스 알프스 빙하 열차',   phase:'day' },
        { start:36000, end:54000, env:'desert_oasis', name:'3국 · 이집트 고대 사막 피라미드', phase:'day' },
        { start:54000, end:70000, env:'city',         name:'4국 · 메트로폴리스 네온 야경',    phase:'night' }
      ],
      segments:[
        { name:'베네치아 대운하 SPRINT',  kind:'sprint', start:12000, end:13000 },
        { name:'알프스 빙하 패스 KOM',    kind:'kom',    start:24000, end:28000 },
        { name:'피라미드 사구 SPRINT',    kind:'sprint', start:46000, end:47000 },
        { name:'월드 투어 피니시 SPRINT', kind:'sprint', start:68000, end:70000 }
      ],
      segs:[
        [3000, 0.2, 0.05], [3000, 1.0, -0.08], [3000, -0.8, 0.07], [3000, 0.4, -0.05], [3000, 0.2, 0.04], [3000, 0.8, -0.06],
        [3000, 1.8, 0.09], [3000, 3.2, -0.13], [2000, 5.2, 0.17], [2000, 6.6, -0.19], [4000, -4.8, 0.14], [4000, -2.6, -0.10],
        [3500, 0.3, 0.05], [3500, 1.4, -0.08], [3500, -1.2, 0.07], [3500, 0.4, -0.05], [4000, 0.2, 0.04],
        [3500, 0.5, -0.06], [3500, 2.0, 0.10], [3500, -1.6, -0.08], [3500, 0.4, 0.05], [1000, 0.2, -0.02], [1000, 0.0, 0.01]
      ]
    },
    four_seasons60: {
      name:'🌿☀️🍁❄️ 사계절 4-Season 투어 60km', env:'secret_garden', group:'multitour',
      longBadge:'🍀 사계절 60km', badgeClass:'multitour',
      desc:'봄(햇살 가득 꽃핀 비밀정원) → 여름(에메랄드 바다와 야자수) → 가을(붉은 단풍 계곡과 석교) → 겨울(눈발 날리는 설원) 사계절 완주!',
      zones:[
        { start:0,     end:15000, env:'secret_garden', name:'🌿 봄 · 꽃이 핀 비밀정원',     phase:'day' },
        { start:15000, end:30000, env:'coast',         name:'☀️ 여름 · 에메랄드 바다 해안', phase:'day' },
        { start:30000, end:45000, env:'japan_autumn',  name:'🍁 가을 · 붉은 단풍 계곡',     phase:'sunset' },
        { start:45000, end:60000, env:'snow',          name:'❄️ 겨울 · 눈발 날리는 설원',   phase:'day' }
      ],
      segments:[
        { name:'봄 비밀정원 SPRINT',  kind:'sprint', start:11000, end:12000 },
        { name:'여름 해안 SPRINT',    kind:'sprint', start:25000, end:26000 },
        { name:'가을 단풍 고개 KOM',  kind:'kom',    start:35000, end:39000 },
        { name:'겨울 설원 피니시',    kind:'sprint', start:58000, end:60000 }
      ],
      lighthouses:[
        { d:21500, name:'여름 하얀 등대', red:false }
      ],
      segs:[
        [3000, 0.3, 0.05], [3000, 1.2, -0.08], [3000, -1.0, 0.07], [3000, 0.4, -0.05], [3000, 0.2, 0.04],
        [3000, 0.4, -0.06], [3000, 1.6, 0.09], [3000, -1.4, -0.08], [3000, 0.6, 0.06], [3000, 0.2, -0.04],
        [3000, 1.6, 0.08], [2000, 3.0, -0.12], [2000, 4.8, 0.16], [2000, 6.0, -0.18], [3000, -4.4, 0.14], [3000, -2.4, -0.10],
        [3000, 0.6, 0.06], [3000, 2.2, -0.10], [3000, -1.8, 0.08], [3000, 0.8, -0.05], [2000, 0.2, 0.03], [1000, 0.0, 0.01]
      ]
    },
    timewarp80: {
      name:'🚀 시공간 타임워프 80km (6차원)', env:'calm_trail', group:'multitour',
      longBadge:'🚀 6차원 80km', badgeClass:'multitour',
      desc:'고요한 호숫길 → 동화 비밀정원 → 고대 사막 피라미드 → 구름 위 하늘섬 → 심해 해저 유리터널 → 은하수 우주 정거장까지 6차원 워프!',
      zones:[
        { start:0,     end:12000, env:'calm_trail',    name:'1차원 · 고요한 아침 호숫길',     phase:'day' },
        { start:12000, end:26000, env:'secret_garden', name:'2차원 · 동화 속 비밀정원',       phase:'day' },
        { start:26000, end:40000, env:'desert_oasis',  name:'3차원 · 고대 이집트 피라미드',   phase:'day' },
        { start:40000, end:54000, env:'sky_island',    name:'4차원 · 구름 위 하늘섬 열기구',  phase:'day' },
        { start:54000, end:67000, env:'undersea',      name:'5차원 · 심해 해저 유리터널',     phase:'day' },
        { start:67000, end:80000, env:'space_station', name:'6차원 · 은하수 우주 정거장',     phase:'night' }
      ],
      segments:[
        { name:'비밀정원 1차 SPRINT',  kind:'sprint', start:21000, end:22000 },
        { name:'피라미드 사구 KOM',    kind:'kom',    start:32000, end:35500 },
        { name:'하늘섬 열기구 SPRINT', kind:'sprint', start:48000, end:49000 },
        { name:'심해 해구 메인 KOM',   kind:'kom',    start:59000, end:62500 },
        { name:'은하수 워프 피니시',   kind:'sprint', start:78000, end:80000 }
      ],
      segs:[
        [3000, 0.2, 0.04], [3000, 0.8, -0.05], [3000, -0.6, 0.04], [3000, 0.2, -0.03],
        [3500, 0.6, 0.06], [3500, 1.8, -0.09], [3500, -1.4, 0.08], [3500, 0.4, -0.05],
        [3000, 1.4, 0.07], [3000, 2.2, -0.10], [1750, 4.4, 0.14], [1750, 5.4, -0.16], [2500, -4.0, 0.12], [2000, -1.8, -0.08],
        [3500, 0.4, 0.06], [3500, 1.6, -0.08], [3500, -1.2, 0.07], [3500, 0.3, -0.05],
        [2500, 1.2, 0.08], [2500, 2.0, -0.10], [1750, 4.6, 0.15], [1750, 5.8, -0.17], [2500, -4.4, 0.13], [2000, -2.0, -0.09],
        [3000, 0.4, 0.06], [3000, 1.4, -0.08], [3000, -1.2, 0.07], [2000, 0.4, -0.04], [1000, 0.2, 0.02], [1000, 0.0, 0.01]
      ]
    },

    /* ===== DOMESTIC GRANFONDO & LONG COURSES ===== */
    taebaek100: {
      name:'2026 어라운드 태백 그란폰도', env:'taebaek', group:'granfondo',
      longBadge:'그란폰도 100km', badgeClass:'taebaek',
      desc:'태백 종합운동장→구문소→만항재(1,330m)→삼수령→매봉산 바람의 언덕 순환',
      segments:[
        { name:'태백 고원 SPRINT',       kind:'sprint', start:14000, end:15000 },
        { name:'만항재 업힐 KOM',        kind:'kom',    start:33000, end:38000 },
        { name:'삼수령(피재) KOM',       kind:'kom',    start:64000, end:68500 },
        { name:'태백 종합운동장 SPRINT', kind:'sprint', start:97500, end:100000 }
      ],
      booths:[
        { d:25000, name:'25km 제1보급소(구문소)' },
        { d:55000, name:'55km 제2보급소(함백산)' },
        { d:85000, name:'85km 제3보급소(매봉산)' }
      ],
      tdfMarks:[
        { d:38000, text:'⛰️ 만항재 정상(해발 1,330m) 정복! 장쾌한 다운힐 시작!' },
        { d:68500, text:'⛰️ 삼수령(피재) 정상 통과! 이제 매봉산 능선 구간!' },
        { d:90000, text:'🔥 태백 그란폰도 마지막 10km! 완주가 눈앞입니다!' }
      ],
      segs:[
        [3000,  0.5,  0.06], [2500,  1.6, -0.10], [2500, -1.6,  0.08], [3000,  0.8, -0.08], [4000,  0.2,  0.05],
        [3500,  0.8, -0.10], [3500, -1.6,  0.10], [3000,  1.4, -0.12], [4000,  2.0,  0.14], [4000,  3.2, -0.18],
        [2500,  6.2,  0.22], [2500, 10.5, -0.26],
        [4000, -6.8,  0.20], [4000, -6.2, -0.16], [4000,  0.8,  0.08], [4000, -2.0, -0.09], [4000,  1.2,  0.10],
        [3000,  1.6, -0.14], [3000,  3.2,  0.16], [2500,  5.4, -0.22], [2000,  7.4,  0.24], [3000, -6.8, -0.18], [2500, -6.4,  0.14],
        [4000,  2.0, -0.12], [4000, -3.2,  0.10], [3000,  2.8, -0.16], [3500, -4.4,  0.12], [3500,  1.2, -0.08],
        [4000, -2.2,  0.07], [4000, -0.3,  0.04]
      ]
    },
    taebaek72: {
      name:'2026 어라운드 태백 메디오폰도', env:'taebaek', group:'granfondo',
      longBadge:'메디오폰도 72km', badgeClass:'taebaek',
      desc:'태백 종합운동장→구문소→만항재→삼수령(피재) 고원 산악 순환',
      segments:[
        { name:'구문소 강변 SPRINT', kind:'sprint', start:12000, end:13000 },
        { name:'만항재 업힐 KOM',    kind:'kom',    start:28000, end:33000 },
        { name:'삼수령(피재) KOM',   kind:'kom',    start:52000, end:56000 },
        { name:'태백 피니시 SPRINT', kind:'sprint', start:70000, end:72000 }
      ],
      booths:[
        { d:22000, name:'22km 제1보급소(구문소)' },
        { d:48000, name:'48km 제2보급소(태백 고원)' }
      ],
      tdfMarks:[
        { d:33000, text:'⛰️ 만항재 정상(해발 1,330m) 정복! 시원한 다운힐!' },
        { d:56000, text:'⛰️ 삼수령(피재) 정상 통과! 마지막 16km 질주!' },
        { d:67000, text:'🔥 태백 메디오폰도 마지막 5km! 피니시 스퍼트!' }
      ],
      segs:[
        [3000,  0.6,  0.06], [2500,  1.8, -0.10], [2500, -1.8,  0.08], [3000,  1.0, -0.08], [3000,  0.4,  0.05],
        [4000,  1.4, -0.10], [4000, -1.8,  0.10], [3000,  2.4, -0.14], [3000,  4.0,  0.18], [2500,  6.4, -0.22], [2500,  9.8,  0.25],
        [4000, -6.8, -0.20], [3500, -6.2,  0.15], [4000,  1.2, -0.09], [3500, -2.4,  0.08],
        [4000,  2.8, -0.14], [2000,  5.8,  0.20], [2000,  7.6, -0.24], [3000, -7.2,  0.18], [3000, -6.0, -0.14],
        [3500,  1.6,  0.10], [3500, -2.6, -0.08], [3000, -0.8,  0.04]
      ]
    },
    jeju50: {
      name:'제주 환상 해안길 50km', env:'coast', group:'granfondo',
      longBadge:'해안 50km', badgeClass:'coast',
      desc:'김녕→월정→세화→성산→표선 · 에메랄드 바다와 완만한 해안 언덕 50km 크루징',
      segments:[
        { name:'월정리 해안 SPRINT',   kind:'sprint', start:10500, end:11500 },
        { name:'종달리 언덕 KOM',      kind:'kom',    start:22000, end:24000 },
        { name:'성산 해안도로 SPRINT', kind:'sprint', start:32000, end:33000 },
        { name:'표선 피니시 SPRINT',   kind:'sprint', start:48000, end:50000 }
      ],
      booths:[
        { d:15000, name:'15km 김녕성세기 인증센터' },
        { d:30000, name:'30km 성산일출봉 인증센터' },
        { d:49950, name:'50km 표선해비치 최종 인증센터' }
      ],
      lighthouses:[
        { d:7500,  name:'김녕 하얀 등대', red:false },
        { d:31500, name:'성산 빨간 등대', red:true },
        { d:44500, name:'표선 해안 등대', red:false }
      ],
      tdfMarks:[
        { d:11500, text:'🌊 월정리 에메랄드 해안 통과! 쾌적한 평지 리듬 유지!' },
        { d:24000, text:'⛰️ 종달리 완만한 해안 언덕 정복! 시원한 바다 다운힐!' },
        { d:35000, text:'🌬️ 제주 해안 풍력 도로 35km 돌파! 후반 페이스 좋아요!' }
      ],
      segs:[
        [2500,  0.4,  0.05], [2000,  1.6, -0.08], [2000, -1.6,  0.07], [2000,  0.8, -0.05], [2000, -0.8,  0.06],
        [1000,  0.0,  0.03],
        [2000,  0.4, -0.07], [1500,  2.4,  0.10], [1500, -2.4, -0.09], [2500,  0.2,  0.06], [1500,  2.6, -0.10], [1500, -2.6,  0.08],
        [1000,  3.2, -0.12], [1000,  4.2,  0.14],
        [1500, -3.0, -0.10], [1500, -2.2,  0.08], [2000,  0.2, -0.06], [1500,  1.8,  0.09], [1500, -1.8, -0.07],
        [1000,  0.2,  0.04],
        [2000,  0.4, -0.06], [1500,  2.6,  0.10], [1000,  3.6, -0.12], [1500, -2.8,  0.09], [1500, -2.2, -0.05], [2500,  0.2,  0.07],
        [1500,  2.0, -0.06], [1500, -2.0,  0.05], [2000,  0.2, -0.08],
        [1000, -0.4,  0.04], [1000,  0.0,  0.02]
      ]
    },
    hangang50: {
      name:'한강·아라뱃길 풀코스 50km', env:'hanriver', group:'granfondo',
      longBadge:'한강 50km', badgeClass:'hanriver',
      desc:'아라뱃길→여의도→반포→잠실→팔당 · 초평탄 강변 50km · 오후→노을→야경',
      segments:[
        { name:'여의도 강변 SPRINT',  kind:'sprint', start:14000, end:15000 },
        { name:'잠실 야경 SPRINT',    kind:'sprint', start:30000, end:31000 },
        { name:'암사 강변 언덕 KOM',  kind:'kom',    start:38000, end:39500 },
        { name:'팔당 피니시 SPRINT',  kind:'sprint', start:48000, end:50000 }
      ],
      bridges:[
        { d:9500,  name:'행주대교' },
        { d:17500, name:'성산대교' },
        { d:23500, name:'반포대교' },
        { d:28000, name:'성수대교' },
        { d:33500, name:'잠실대교' },
        { d:47500, name:'팔당대교' }
      ],
      booths:[
        { d:15000, name:'15km 여의도 한강 인증센터' },
        { d:32000, name:'32km 잠실 한강 인증센터' },
        { d:49950, name:'50km 팔당 최종 인증센터' }
      ],
      tdfMarks:[
        { d:15000, text:'🌊 여의도 한강공원 통과! 평탄한 강변 리듬 좋아요!' },
        { d:25000, text:'🌅 한강 25km 반환점 돌파! 붉은 노을이 깔리기 시작합니다!' },
        { d:39500, text:'✨ 암사 언덕 통과! 반짝이는 한강 야경 속 팔당으로!' }
      ],
      segs:[
        [3500,  0.2,  0.04], [2500,  1.2, -0.06], [2500, -1.0,  0.05], [3000,  0.3, -0.05], [2500,  0.8,  0.06],
        [1000,  0.0,  0.02],
        [2500, -0.6, -0.05], [2000,  1.6,  0.08], [2000, -1.6, -0.07], [3000,  0.2,  0.04], [2000,  1.8, -0.08], [2000, -1.6,  0.07], [1500,  0.4, -0.04],
        [1000,  0.0,  0.03],
        [2500,  0.5, -0.05], [2000,  1.4,  0.07], [2500, -1.2, -0.06],
        [750,   2.4,  0.10], [750,   3.2, -0.12],
        [1500, -2.4,  0.09], [2500,  0.3, -0.05], [2000,  1.2,  0.06], [2500, -0.8, -0.04],
        [1000,  0.2,  0.03], [1000,  0.0,  0.02]
      ]
    },
    city50: {
      name:'서울 비비드 시티 투어 50km', env:'city', group:'granfondo',
      longBadge:'애니 도심 50km', badgeClass:'city',
      desc:'광화문→테헤란로→강남→여의도 · 애니 네온 빌딩 숲 · 전망 타워 · 가로수 50km',
      segments:[
        { name:'테헤란로 시티 SPRINT', kind:'sprint', start:11000, end:12000 },
        { name:'강남 언덕 KOM',        kind:'kom',    start:25000, end:27000 },
        { name:'여의도 대로 SPRINT',   kind:'sprint', start:37000, end:38000 },
        { name:'광화문 피니시 SPRINT', kind:'sprint', start:48000, end:50000 }
      ],
      tdfMarks:[
        { d:12000, text:'🏙️ 테헤란로 애니풍 빌딩 숲 돌파! 상쾌한 도심 크루징!' },
        { d:27000, text:'⛰️ 강남 언덕 KOM 정복! 시원한 도심 다운힐 진입!' },
        { d:38000, text:'☀️ 여의도 대로 38km 통과! 광화문 피니시까지 질주!' }
      ],
      segs:[
        [2500,  0.4,  0.05], [2000,  2.2, -0.12], [2000, -1.8,  0.10], [2500,  0.6, -0.06], [2000, -0.8,  0.08],
        [1000,  0.2,  0.02],
        [2500,  0.5, -0.08], [1500,  2.8,  0.14], [2000, -2.2, -0.11], [2500,  0.4,  0.07], [2000,  2.4, -0.12], [2000, -2.0,  0.09],
        [1000,  3.4, -0.14], [1000,  4.5,  0.16],
        [1500, -3.2, -0.12], [1500, -2.0,  0.09], [2500,  0.3, -0.06], [2000,  2.2,  0.11], [2500, -1.8, -0.08],
        [1000,  0.0,  0.03],
        [2500,  0.6, -0.08], [1500,  3.0,  0.13], [2000, -2.4, -0.10], [2000,  1.6,  0.08], [2000, -1.4, -0.06],
        [1000,  0.3,  0.04], [1000,  0.0,  0.02]
      ]
    },

    /* ===== WORLD THEME & CIRCUIT COURSES ===== */
    venice_canal70: {
      name:'이탈리아 베네치아 운하 · 석조 아치길 70km', env:'venice_canal',
      longBadge:'🚤 베네치아 70km', badgeClass:'venice',
      desc:'에메랄드 운하 산책로 · 흰 대리석 석조 아치 다리 · 곤돌라 · 테라코타 베네치아 저택 · 클래식 가로등 70km 수변 투어',
      segments:[
        { name:'대운하 1차 SPRINT',       kind:'sprint', start:11000, end:12000 },
        { name:'리알토 석조 아치 KOM',    kind:'kom',    start:21000, end:24000 },
        { name:'산마르코 광장 SPRINT',    kind:'sprint', start:35000, end:36000 },
        { name:'운하 종탑 메인 KOM',      kind:'kom',    start:48000, end:52000 },
        { name:'곤돌라 대로 SPRINT',      kind:'sprint', start:60000, end:61000 },
        { name:'베네치아 피니시 SPRINT',  kind:'sprint', start:68000, end:70000 }
      ],
      tdfMarks:[
        { d:12000, text:'🚤 대운하 1차 스프린트 통과! 에메랄드빛 운하 위로 곤돌라들이 미끄러집니다!' },
        { d:24000, text:'🌉 리알토 석조 아치 정상 정복! 클래식한 베네치아 저택을 따라 내려갑니다!' },
        { d:35000, text:'🏛️ 베네치아 35km 반환점! 산마르코 종탑과 아치 다리가 어우러진 절경입니다!' },
        { d:52000, text:'✨ 운하 종탑 메인 KOM 정복! 물빛이 반짝이는 운하 직선 구간 진입!' },
        { d:68000, text:'🏁 베네치아 운하 마지막 2km! 대운하 피니시 아치까지 힘차게 달려볼까요!' }
      ],
      segs:[[3000, 0.2, 0.05], [2500, 1.2, -0.08], [2500, -1.0, 0.07], [3000, 0.4, -0.05], [1000, 0.0, 0.02], [3000, 0.6, 0.06], [3000, 1.4, -0.09], [3000, 2.0, 0.1], [1500, 3.4, -0.13], [1500, 4.2, 0.14], [3000, -3.2, -0.11], [2500, -1.6, 0.08], [2500, 0.3, -0.05], [3000, 0.6, 0.06], [1000, 0.0, 0.02], [3000, 0.9, -0.07], [3000, -0.8, 0.06], [3000, 1.4, -0.08], [3000, 2.2, 0.1], [2000, 3.6, -0.13], [2000, 4.4, 0.14], [3000, -3.4, -0.11], [2500, -1.8, 0.08], [2500, 0.4, -0.05], [1000, 0.0, 0.02], [2500, 1.0, 0.07], [2500, -0.9, -0.06], [2000, 0.3, 0.04], [1000, 0.2, -0.02], [1000, 0.0, 0.01]]
    },
    swiss_alps70: {
      name:'스위스 알프스 · 빙하 열차 로드 70km', env:'swiss_alps',
      longBadge:'🏔️ 알프스 70km', badgeClass:'swiss',
      desc:'만년설 봉우리 · 에메랄드 빙하 호수 · 도로 옆을 달리는 빨간 산악열차 · 석조 철교 아치 · 알프스 샬레 70km 고산 투어',
      segments:[
        { name:'알프스 호숫가 SPRINT',   kind:'sprint', start:11000, end:12000 },
        { name:'빙하 철교 1차 KOM',      kind:'kom',    start:20000, end:24000 },
        { name:'그린델발트 초원 SPRINT', kind:'sprint', start:35000, end:36000 },
        { name:'마터호른 패스 메인 KOM', kind:'kom',    start:47000, end:51000 },
        { name:'알프스 계곡 SPRINT',     kind:'sprint', start:60000, end:61000 },
        { name:'빙하역 피니시 SPRINT',   kind:'sprint', start:68000, end:70000 }
      ],
      tdfMarks:[
        { d:12000, text:'🚂 알프스 호숫가 스프린트 통과! 오른편 언덕 위로 빨간 빙하 열차가 나란히 달립니다!' },
        { d:24000, text:'⛰️ 빙하 철교 1차 KOM 정복! 만년설을 보며 시원한 알프스 다운힐 시작!' },
        { d:35000, text:'🏡 스위스 알프스 35km 반환점! 꽃이 만발한 샬레 마을과 초록 초원이 펼쳐집니다!' },
        { d:51000, text:'🏔️ 마터호른 패스 메인 KOM 정복! 가슴이 뻥 뚫리는 빙하 계곡 활강!' },
        { d:68000, text:'🔔 스위스 알프스 마지막 2km! 빙하 열차 종착역 결승선까지 전력 질주!' }
      ],
      segs:[[3000, 0.4, 0.05], [2500, 1.8, -0.09], [2500, -1.4, 0.08], [3000, 0.8, -0.06], [1000, 0.0, 0.02], [3000, 1.4, 0.08], [3000, 2.6, -0.11], [2000, 4.2, 0.14], [2000, 5.8, -0.18], [2000, 7.0, 0.2], [3000, -5.2, -0.16], [3000, -3.6, 0.12], [2000, 0.4, -0.06], [3000, 0.8, 0.07], [1000, 0.0, 0.02], [3000, 1.6, -0.09], [3000, -1.2, 0.08], [3000, 2.4, -0.11], [2000, 4.4, 0.15], [2000, 6.2, -0.19], [2000, 7.2, 0.21], [3500, -5.6, -0.16], [3000, -3.2, 0.11], [2500, 0.4, -0.05], [1000, 0.0, 0.02], [2500, 1.8, 0.09], [2500, -1.6, -0.08], [2000, 0.4, 0.04], [1000, 0.2, -0.02], [1000, 0.0, 0.01]]
    },
    dessert_bakery60: {
      name:'디저트 베이커리 타운 서킷 60km', env:'dessert_bakery',
      longBadge:'🍩 베이커리 20랩', badgeClass:'bakery',
      desc:'황금 와플 도로 · 초대형 도넛 아치 · 크림빵 돔하우스 · 휘낭시에 벽돌 오두막 · 마카롱 가로등 · 3km 20랩(60km) 서킷',
      lapLen:3000, totalLaps:20,
      segments:[
        { name:'5랩 도넛 아치 SPRINT',     kind:'sprint', start:14200, end:15000 },
        { name:'10랩 크림빵 언덕 SPRINT',  kind:'sprint', start:29200, end:30000 },
        { name:'15랩 휘낭시에 거리 SPRINT', kind:'sprint', start:44200, end:45000 },
        { name:'파이널 베이커리 SPRINT',   kind:'sprint', start:58000, end:60000 }
      ],
      tdfMarks:[
        { d:15000, text:'🍩 5랩(15km) 돌파! 거대한 슈가 글레이즈 도넛 아치를 시원하게 통과!' },
        { d:30000, text:'🥐 10랩(30km) 반환점! 달콤한 크림빵과 휘낭시에 향기 속에서 칼로리 폭발!' },
        { d:45000, text:'🧁 15랩(45km) 통과! 마카롱 가로등과 딸기 쇼트케이크 언덕을 질주합니다!' },
        { d:58000, text:'🔥 파이널 랩 구간! 디저트 베이커리 타운 마지막 2km 달콤한 풀 스퍼트!' }
      ],
      segs:buildDessertCircuitSegs(20)
    },

    /* ===== SPECIAL FANTASY & SCENIC WORLDS ===== */
    space_station60: {
      name:'우주 정거장 · 은하수 스카이웨이 60km', env:'space_station', group:'special',
      longBadge:'🌌 우주정거장 60km', badgeClass:'spacestation',
      desc:'우주 궤도 유리 스카이웨이 · 회전 링 게이트 · 푸른 지구 & 토성 고리 · 태양광 어레이 · 별똥별 60km 우주 질주',
      segments:[
        { name:'저궤도 1차 SPRINT',     kind:'sprint', start:10000, end:11000 },
        { name:'은하수 브릿지 KOM',     kind:'kom',    start:20000, end:23000 },
        { name:'토성 관측소 SPRINT',    kind:'sprint', start:33000, end:34000 },
        { name:'성운 스카이웨이 KOM',   kind:'kom',    start:44000, end:47000 },
        { name:'우주정거장 피니시',     kind:'sprint', start:58000, end:60000 }
      ],
      tdfMarks:[
        { d:11000, text:'🛰️ 저궤도 1차 스프린트 통과! 회전하는 우주 정거장 링 게이트를 통과합니다!' },
        { d:23000, text:'🌌 은하수 브릿지 정상 정복! 발아래 푸른 지구와 별빛 바다가 펼쳐집니다!' },
        { d:34000, text:'🪐 토성 관측소 34km 돌파! 황금빛 고리를 두른 행성이 시야에 들어옵니다!' },
        { d:47000, text:'✨ 성운 스카이웨이 메인 KOM 정복! 무중력 활강 구간으로 내려갑니다!' },
        { d:58000, text:'🚀 우주 정거장 마지막 2km! 최종 도킹 결승선까지 전력 스퍼트!' }
      ],
      segs:[[2500, 0.2, 0.05], [2500, 1.2, -0.08], [2500, -1.0, 0.07], [2500, 0.4, -0.04], [1000, 0.0, 0.02], [3000, 0.6, -0.07], [3000, 1.4, 0.09], [3000, 2.0, -0.1], [1500, 3.8, 0.14], [1500, 4.8, -0.16], [2500, -3.6, 0.12], [2500, -2.0, -0.09], [2500, 0.4, 0.06], [2500, 0.8, -0.07], [1000, 0.0, 0.02], [2500, 1.2, 0.08], [2500, -1.0, -0.07], [2500, 1.6, 0.09], [2500, 2.2, -0.11], [1500, 4.2, 0.15], [1500, 5.2, -0.17], [3000, -4.0, 0.13], [2500, -2.2, -0.09], [2500, 0.6, 0.06], [3000, 0.2, -0.05], [1000, 0.2, 0.03], [1000, 0.0, 0.01]]
    },
    desert_oasis70: {
      name:'고대 사막 · 피라미드 오아시스 70km', env:'desert_oasis', group:'special',
      longBadge:'🏜️ 사막 70km', badgeClass:'desertoasis',
      desc:'황금 사암 도로 · 거대 신전 기둥 아치 · 태양빛 피라미드 · 야자수 오아시스 · 타오르는 횃불 70km 대장정',
      segments:[
        { name:'사막 대상로 1차 SPRINT', kind:'sprint', start:11000, end:12000 },
        { name:'피라미드 언덕 KOM',      kind:'kom',    start:21000, end:24000 },
        { name:'오아시스 야자길 SPRINT', kind:'sprint', start:35000, end:36000 },
        { name:'태양 신전 메인 KOM',     kind:'kom',    start:48000, end:52000 },
        { name:'황금 사구 SPRINT',       kind:'sprint', start:60000, end:61000 },
        { name:'피라미드 피니시 SPRINT', kind:'sprint', start:68000, end:70000 }
      ],
      tdfMarks:[
        { d:12000, text:'🏜️ 사막 대상로 1차 스프린트 통과! 거대한 고대 신전 기둥 아치가 반겨줍니다!' },
        { d:24000, text:'🔺 피라미드 언덕 정복! 황금빛 사막 능선을 따라 시원하게 내려갑니다!' },
        { d:35000, text:'🌴 고대 사막 35km 반환점! 초록 야자수가 우거진 오아시스 구간입니다!' },
        { d:52000, text:'🔥 태양 신전 메인 KOM 정복! 횃불이 타오르는 황금 사구 고속 구간!' },
        { d:68000, text:'🌅 피라미드 오아시스 마지막 2km! 붉은 사막 석양을 뚫고 결승선으로!' }
      ],
      segs:[[3000, 0.3, 0.04], [2500, 1.4, -0.07], [2500, -1.2, 0.06], [3000, 0.5, -0.05], [1000, 0.0, 0.02], [3000, 0.8, 0.07], [3000, 1.6, -0.09], [3000, 2.4, 0.11], [1500, 4.4, -0.15], [1500, 5.6, 0.17], [3000, -4.0, -0.13], [2500, -2.0, 0.09], [2500, 0.4, -0.06], [3000, 0.8, 0.07], [1000, 0.0, 0.02], [3000, 1.2, -0.08], [3000, -1.0, 0.07], [3000, 1.8, -0.09], [3000, 2.6, 0.11], [2000, 4.8, -0.16], [2000, 6.0, 0.18], [3000, -4.6, -0.14], [2500, -2.4, 0.1], [2500, 0.4, -0.05], [1000, 0.0, 0.02], [2500, 1.4, 0.08], [2500, -1.2, -0.07], [2000, 0.4, 0.04], [1000, 0.2, -0.02], [1000, 0.0, 0.01]]
    },
    sky_island80: {
      name:'구름 위 하늘섬 · 열기구 축제 80km', env:'sky_island', group:'special',
      longBadge:'🎈 하늘섬 80km', badgeClass:'skyisland',
      desc:'구름 바다 위 천공 다리 · 형형색색 초대형 열기구 · 풍차 도는 공중 섬과 폭포 · 축제 리본 아치 80km 힐링 투어',
      segments:[
        { name:'구름다리 1차 SPRINT',    kind:'sprint', start:13000, end:14000 },
        { name:'바람개비 섬 KOM',        kind:'kom',    start:23000, end:26000 },
        { name:'열기구 광장 SPRINT',     kind:'sprint', start:39000, end:40000 },
        { name:'천공 성채 메인 KOM',     kind:'kom',    start:52000, end:56000 },
        { name:'무지개 구름길 SPRINT',   kind:'sprint', start:66000, end:67000 },
        { name:'하늘섬 피니시 SPRINT',   kind:'sprint', start:78000, end:80000 }
      ],
      tdfMarks:[
        { d:14000, text:'🎈 구름다리 1차 스프린트 통과! 형형색색 초대형 열기구들이 하늘을 수놓습니다!' },
        { d:26000, text:'🌬️ 바람개비 하늘섬 정상 정복! 구름 바다 위를 시원하게 활강합니다!' },
        { d:40000, text:'☁️ 하늘섬 40km 반환점 돌파! 폭포가 쏟아지는 떠 있는 섬 옆을 지나갑니다!' },
        { d:56000, text:'✨ 천공 성채 메인 KOM 정복! 탁 트인 파스텔 하늘 아래 리듬 최고!' },
        { d:78000, text:'🎉 열기구 축제 마지막 2km! 구름 위 결승선까지 기분 좋게 피니시!' }
      ],
      segs:[[3500, 0.2, 0.04], [3000, 1.2, -0.07], [3000, -1.0, 0.06], [3500, 0.4, -0.05], [1000, 0.0, 0.02], [3000, 0.6, 0.06], [3000, 1.4, -0.08], [3000, 2.0, 0.1], [1500, 3.8, -0.13], [1500, 4.6, 0.15], [3000, -3.6, -0.12], [3000, -1.6, 0.08], [3500, 0.3, -0.05], [3500, 0.8, 0.06], [1000, 0.0, 0.02], [3000, 1.0, -0.07], [3000, -0.8, 0.06], [3000, 1.6, -0.08], [3000, 2.2, 0.1], [2000, 4.0, -0.14], [2000, 5.0, 0.16], [3000, -3.8, -0.13], [3000, -2.0, 0.09], [4000, 0.3, -0.05], [1000, 0.0, 0.02], [3000, 1.2, 0.07], [3000, -1.0, -0.06], [3000, 0.8, 0.05], [2000, -0.4, -0.04], [1000, 0.2, 0.02], [1000, 0.0, 0.01]]
    },
    secret_garden70: {
      name:'비밀정원 70km', env:'secret_garden', group:'special',
      longBadge:'🌿 비밀정원 70km', badgeClass:'secretgarden',
      desc:'나무 마루판 길 · 머리 위 마루 들보 사이로 쏟아지는 햇살 · 꽃덩굴 아치 · 점박이 버섯·실타래·찻잔·작은 집 70km',
      segments:[
        { name:'나무 마루길 1차 SPRINT',    kind:'sprint', start:10000, end:11000 },
        { name:'이끼 돌담 언덕 KOM',        kind:'kom',    start:18000, end:21000 },
        { name:'꽃무늬 찻잔 테라스 SPRINT', kind:'sprint', start:33000, end:34000 },
        { name:'마루 밑 들보 메인 KOM',     kind:'kom',    start:46000, end:49500 },
        { name:'요정 버섯길 SPRINT',        kind:'sprint', start:57000, end:58000 },
        { name:'비밀 꽃밭 언덕 KOM',        kind:'kom',    start:62000, end:64500 },
        { name:'비밀정원 피니시 SPRINT',    kind:'sprint', start:68000, end:70000 }
      ],
      tdfMarks:[
        { d:11000, text:'🪵 나무 마루길 1차 스프린트 통과! 들보 사이로 따뜻한 햇살이 쏟아집니다!' },
        { d:21000, text:'🍄 이끼 돌담 언덕 정복! 알록달록 점박이 버섯 정원길로 내려갑니다!' },
        { d:35000, text:'☕ 비밀정원 35km 반환점! 실타래 테이블과 꽃무늬 찻잔 옆을 지나갑니다!' },
        { d:49500, text:'🌿 마루 밑 들보 메인 KOM 정복! 덩굴 꽃아치와 꼬마전구가 반겨줍니다!' },
        { d:68000, text:'✨ 비밀정원 마지막 2km! 따뜻한 작은 집 결승선까지 힘차게!' }
      ],
      segs:[
        [2500,  0.4,  0.06], [2500,  1.4, -0.09], [2500, -1.2,  0.08], [2500,  0.6, -0.05], [1000,  0.0,  0.03],
        [3000,  0.8, -0.07], [2000,  1.6,  0.08], [2000,  2.2, -0.10], [1500,  3.8,  0.13], [1500,  4.4, -0.15],
        [3000, -3.4,  0.12], [2000, -1.6, -0.08], [2000,  0.3,  0.05], [2500,  0.8, -0.07], [2500, -0.8,  0.07],
        [1000,  0.0,  0.02], [2500,  1.5, -0.09], [2500, -1.2,  0.08], [3000,  1.2, -0.09], [2000,  1.8,  0.10],
        [2000,  2.4, -0.11], [1750,  4.0,  0.14], [1750,  4.8, -0.16], [3000, -3.8, -0.13], [2000, -2.0,  0.09],
        [1500,  0.4, -0.05], [1000,  0.2,  0.03], [1000,  0.0,  0.02], [2000,  1.0, -0.06], [2000,  1.6,  0.08],
        [1250,  3.4, -0.12], [1250,  4.2,  0.13], [2000, -3.2, -0.10], [1500, -1.4,  0.07], [1000,  0.2, -0.03],
        [1000,  0.0,  0.02]
      ]
    },
    calm_trail70: {
      name:'고요한 수변 힐링 로드 70km', env:'calm_trail', group:'special',
      longBadge:'🌿 힐링 70km · 200m', badgeClass:'calmtrail',
      desc:'눈이 편안한 담백한 수변 산책길 · 최대경사 3% · 누적 상승 200m · 잔잔한 호수와 자작나무 70km Z2 투어',
      segments:[
        { name:'호숫가 산책로 1차 SPRINT', kind:'sprint', start:20500, end:21500 },
        { name:'완만한 둔치 1차 KOM',      kind:'kom',    start:25000, end:26000 },
        { name:'자작나무 숲길 SPRINT',     kind:'sprint', start:40000, end:41000 },
        { name:'수변 3% 언덕 KOM',         kind:'kom',    start:47000, end:48000 },
        { name:'고요한 피니시 SPRINT',     kind:'sprint', start:68000, end:70000 }
      ],
      tdfMarks:[
        { d:15000, text:'🌿 15km 통과! 호흡이 편안한 Z2 페이스로 길게 타기 딱 좋은 길입니다.' },
        { d:35000, text:'💧 고요한 수변 힐링 35km 반환점! 누적 상승 65m 지점입니다.' },
        { d:48000, text:'🌳 마지막 3% 완만한 언덕 통과! 이제 잔잔한 평지 위주로 이어집니다.' },
        { d:68000, text:'🏁 마지막 2km! 부담 없이 기분 좋게 마무리해 보세요.' }
      ],
      segs:[
        [4000,  0.0,  0.03], [3000,  0.0, -0.04], [1500,  1.0,  0.04], [2000,  0.0, -0.03], [1500, -1.0,  0.03],
        [2000,  0.0, -0.02], [3000,  0.0,  0.04], [1000,  2.0, -0.06], [1000,  0.0,  0.02], [1000, -1.5,  0.04],
        [500, -1.0, -0.03], [1500,  0.0,  0.02], [3000,  0.0, -0.03], [1000,  3.0,  0.08], [1000,  0.0, -0.04],
        [1000, -2.0,  0.05], [500, -2.0, -0.04], [3500,  0.0,  0.03], [3000,  0.0, -0.03], [1500,  2.0,  0.06],
        [1500,  0.0, -0.02], [1500, -2.0,  0.04], [2500,  0.0, -0.03], [1000,  1.5,  0.05], [1000, -1.5, -0.04],
        [3000,  0.0,  0.03], [1000,  3.0, -0.07], [1500,  0.0,  0.02], [1500, -2.0,  0.04], [3000,  0.0, -0.03],
        [2000,  0.0,  0.02], [1500,  2.0,  0.05], [2000, -1.5, -0.05], [2500,  0.0,  0.03], [1500,  1.0, -0.03],
        [1500, -1.0,  0.03], [1500,  1.0,  0.04], [1500, -1.0, -0.03], [2000,  0.0,  0.01]
      ]
    },
    giant_room75: {
      name:'거인의 방 미니어처 75km', env:'giant_room', group:'special',
      longBadge:'🧸 소인국 75km', badgeClass:'giant',
      desc:'거대한 나무 자(Ruler) 트랙 · 24m 연필 아치 · 책탑·레고·머그컵·루빅스 큐브·거인 책상 밑 75km 대모험',
      segments:[
        { name:'나무 자 직선 1차 SPRINT',  kind:'sprint', start:12000, end:13000 },
        { name:'거인의 책탑 업힐 KOM',     kind:'kom',    start:21000, end:24500 },
        { name:'레고 블록 캐년 SPRINT',    kind:'sprint', start:36000, end:37000 },
        { name:'거인의 책상 메인 KOM',     kind:'kom',    start:47000, end:51000 },
        { name:'커피 머그잔 대로 SPRINT',  kind:'sprint', start:60000, end:61000 },
        { name:'루빅스 큐브 언덕 KOM',     kind:'kom',    start:65000, end:68000 },
        { name:'소인국 피니시 SPRINT',     kind:'sprint', start:73000, end:75000 }
      ],
      tdfMarks:[
        { d:13000, text:'📏 거대한 나무 자 1차 스프린트 돌파! 24m 연필 아치를 통과합니다!' },
        { d:24500, text:'📚 거인의 책탑 정상 정복! 노트북 경사로로 시원한 다운힐!' },
        { d:37500, text:'🧱 거인의 방 37.5km 반환점 돌파! 초대형 레고 블록 사이를 질주!' },
        { d:51000, text:'☕ 거인의 책상 메인 KOM 정복! 15m 머그컵과 콜라캔이 보입니다!' },
        { d:73000, text:'🎲 소인국 레이스 마지막 2km! 거인의 방 결승선까지 풀 스퍼트!' }
      ],
      segs:[
        [3000,  0.2,  0.05], [2500,  1.4, -0.09], [2500, -1.2,  0.08], [2000,  0.6, -0.06], [2000,  0.2,  0.04],
        [1000,  0.0,  0.02], [2000,  0.8, -0.07], [3000,  1.2,  0.09], [3000,  2.0, -0.11], [1750,  4.6,  0.15],
        [1750,  6.0, -0.18], [2500, -4.4,  0.14], [3000, -2.2, -0.10], [3000,  0.4,  0.07], [3000, -0.6, -0.08],
        [1000,  0.0,  0.02], [2500,  1.4, -0.09], [2500, -1.2,  0.08], [3000,  1.6, -0.10], [2000,  2.2,  0.11],
        [2000,  5.2, -0.17], [2000,  6.8,  0.20], [2500, -5.0, -0.15], [2500, -3.0,  0.11], [2000,  0.4, -0.06],
        [2000,  0.2,  0.04], [1000,  0.0,  0.02], [2000,  1.0, -0.07], [2000,  1.8,  0.09], [1500,  4.2, -0.14],
        [1500,  5.6,  0.16], [2500, -4.2, -0.12], [2500, -1.8,  0.08], [1000,  0.2, -0.03], [1000,  0.0,  0.02]
      ]
    },
    undersea75: {
      name:'심해 해저 유리터널 75km', env:'undersea', group:'special',
      longBadge:'🌊 해저터널 75km', badgeClass:'undersea',
      desc:'편안한 매트 바닥 투명 유리 돔 · 가오리·상어·돌고래·해파리·형광 산호초 · 심해 횡단 75km',
      segments:[
        { name:'산호초 터널 1차 SPRINT',  kind:'sprint', start:12000, end:13000 },
        { name:'해저 해구 탈출 KOM',       kind:'kom',    start:22000, end:25000 },
        { name:'아쿠아 돔 중앙 SPRINT',    kind:'sprint', start:37000, end:38000 },
        { name:'심해 능선 메인 KOM',       kind:'kom',    start:49000, end:53000 },
        { name:'만타가오리 아치 SPRINT',   kind:'sprint', start:62000, end:63000 },
        { name:'해저터널 피니시 SPRINT',   kind:'sprint', start:73000, end:75000 }
      ],
      tdfMarks:[
        { d:13000, text:'🐠 산호초 터널 13km 돌파! 유리 돔 밖으로 형광 산호초가 펼쳐집니다!' },
        { d:25000, text:'🌊 해저 해구 탈출 KOM 정복! 심해 중앙 구간으로 쾌속 하강!' },
        { d:37500, text:'💠 심해 아쿠아 돔 37.5km 반환점 통과! 절반 완주!' },
        { d:53000, text:'🦈 심해 능선 메인 KOM 정복! 만타가오리가 머리 위를 스쳐 지나갑니다!' },
        { d:73000, text:'🔥 해저 유리터널 마지막 2km! 지상 출구를 향해 전력 스퍼트!' }
      ],
      segs:[
        [2500, -2.6,  0.05], [2500, -1.8, -0.07], [2500,  0.2,  0.06], [2500,  0.8, -0.08], [2000, -0.6,  0.05],
        [1000,  0.0,  0.02], [2000,  0.6, -0.06], [2500, -1.2,  0.08], [2500,  1.0, -0.09], [2000,  2.2,  0.11],
        [1500,  4.2, -0.14], [1500,  5.2,  0.16], [2500, -3.6, -0.12], [2500, -1.8,  0.09], [2500,  0.2, -0.06],
        [2500,  0.8,  0.07], [2000, -0.6, -0.05], [1000,  0.0,  0.02], [2500,  0.6,  0.08], [2500, -0.8, -0.07],
        [2000,  1.2,  0.09], [2000,  1.8, -0.10], [2000,  2.6,  0.12], [2000,  4.8, -0.16], [2000,  5.8,  0.18],
        [2500, -4.4, -0.14], [2500, -2.6,  0.10], [2000,  0.3, -0.06], [2000,  0.4,  0.05], [1000,  0.0,  0.02],
        [2500,  1.6, -0.09], [2500, -1.2,  0.08], [2500,  2.2, -0.10], [2500,  1.4,  0.07], [1000,  0.2, -0.03],
        [1000,  0.0,  0.02]
      ]
    },
    night_highway80: {
      name:'야간 고속도로 익스프레스 80km', env:'night_highway', group:'special',
      longBadge:'🌃 야간고속 80km', badgeClass:'nighthwy',
      desc:'심야 고속도로 가로등 · 대형 표지판 갠트리 · 하이패스 톨게이트 · 도시 야경 80km 고속 질주',
      segments:[
        { name:'심야 직선 1차 SPRINT',     kind:'sprint', start:13000, end:14000 },
        { name:'IC 고가 램프 1차 KOM',     kind:'kom',    start:21000, end:24000 },
        { name:'하이패스 톨게이트 SPRINT', kind:'sprint', start:38000, end:39000 },
        { name:'야간 고개 메인 KOM',       kind:'kom',    start:51000, end:55000 },
        { name:'강변 야경 직선 SPRINT',    kind:'sprint', start:65000, end:66000 },
        { name:'익스프레스 피니시 SPRINT', kind:'sprint', start:78000, end:80000 }
      ],
      tdfMarks:[
        { d:14000, text:'🌃 심야 고속도로 1차 스프린트 통과! 가로등 불빛 아래 리듬 최고!' },
        { d:24000, text:'🛣️ IC 고가 램프 정복! 시원한 야간 고속 다운힐!' },
        { d:40000, text:'🚙 야간 고속도로 40km 반환점 돌파! 하이패스 게이트 통과!' },
        { d:55000, text:'🌙 야간 고개 메인 KOM 정복! 반짝이는 도심 야경 구간 진입!' },
        { d:78000, text:'🔥 야간 고속도로 마지막 2km! 헤드라이트 켜고 최종 피니시 스퍼트!' }
      ],
      segs:[
        [3000,  0.2,  0.04], [2500,  1.2, -0.07], [2500, -1.0,  0.06], [2500,  0.5, -0.05], [2500,  0.2,  0.04],
        [1000,  0.0,  0.02], [1000, -0.3, -0.04], [3000,  0.8,  0.07], [3000,  1.8, -0.09], [1500,  4.2,  0.13],
        [1500,  5.4, -0.15], [3000, -3.8,  0.11], [3000, -1.8, -0.08], [3000,  0.3,  0.05], [2500, -0.5, -0.06],
        [2500,  0.4,  0.04], [1000,  0.0,  0.02], [3000,  1.0, -0.07], [3000, -0.8,  0.06], [3000,  1.4, -0.08],
        [3000,  2.4,  0.10], [2000,  4.8, -0.14], [2000,  6.0,  0.16], [2500, -4.4, -0.12], [2500, -2.4,  0.09],
        [2500,  0.2, -0.05], [2500,  0.6,  0.05], [1000,  0.0,  0.02], [2000,  1.8, -0.08], [2000, -1.4,  0.07],
        [2500,  1.2, -0.06], [2500, -1.0,  0.05], [3000,  0.4, -0.04], [1000,  0.2,  0.02], [1000,  0.0,  0.01]
      ]
    },
    countryside42: {
      name:'무지개 시골 언덕길 42km', env:'countryside', group:'special',
      longBadge:'🌈 시골길 42km', badgeClass:'countryside',
      desc:'햇살과 나뭇잎 그림자 · 전봇대 · 시골 마을 · 파스텔 무지개 하늘 42km 힐링 투어',
      segments:[
        { name:'시골 마을 진입 SPRINT',   kind:'sprint', start:8000,  end:9000 },
        { name:'무지개 언덕 1차 KOM',     kind:'kom',    start:16000, end:19000 },
        { name:'전원 들판 SPRINT',        kind:'sprint', start:27000, end:28000 },
        { name:'무지개 고개 메인 KOM',    kind:'kom',    start:33500, end:36500 },
        { name:'시골길 피니시 SPRINT',    kind:'sprint', start:40000, end:42000 }
      ],
      tdfMarks:[
        { d:9000,  text:'🏡 평화로운 시골 마을 숲길 진입! 나뭇잎 그림자가 시원합니다!' },
        { d:19000, text:'🌈 무지개 언덕 1차 정상 돌파! 초록 능선 다운힐 시작!' },
        { d:28000, text:'⚡ 전원 들판 28km 통과! 선선한 시골 바람을 맞으며 질주!' },
        { d:36500, text:'⛰️ 무지개 고개 정상 정복! 이제 피니시까지 5.5km 남았습니다!' }
      ],
      segs:[
        [2500,  0.4,  0.07], [2000,  1.8, -0.11], [2000, -1.4,  0.09], [1500,  0.6, -0.06], [1000,  0.2,  0.04],
        [2500,  1.2, -0.10], [2500, -1.0,  0.11], [2000,  2.2, -0.13],
        [1500,  4.8,  0.18], [1500,  6.2, -0.21],
        [2000, -4.4,  0.16], [2000, -2.6, -0.12], [2000,  0.5,  0.08], [2000,  1.6, -0.09], [1000,  0.0,  0.04],
        [2000, -1.2,  0.08], [2000,  2.4, -0.12], [1500,  3.2,  0.15],
        [1500,  5.6, -0.20], [1500,  6.8,  0.22],
        [2000, -4.8, -0.16], [1500, -2.2,  0.11], [1000,  0.4, -0.05], [1000,  0.0,  0.03]
      ]
    },
    rainbow_pop45: {
      name:'레인보우 스카이웨이 45km', env:'rainbow_pop', group:'special',
      longBadge:'🌈 팝 하이웨이 45km', badgeClass:'rainbowpop',
      desc:'블루·핑크 팝 트랙 · 하늘을 가로지르는 쌍무지개 · 파스텔 아케이드 시티 45km 고속 질주',
      segments:[
        { name:'스카이 아치 1차 SPRINT',  kind:'sprint', start:9000,  end:10000 },
        { name:'레인보우 브릿지 KOM',     kind:'kom',    start:18500, end:21000 },
        { name:'파스텔 대로 SPRINT',      kind:'sprint', start:30000, end:31000 },
        { name:'쌍무지개 파이널 SPRINT',  kind:'sprint', start:43000, end:45000 }
      ],
      tdfMarks:[
        { d:10000, text:'🌈 스카이 아치 10km 돌파! 블루·핑크 팝 트랙 쾌속 질주!' },
        { d:21000, text:'✨ 레인보우 브릿지 정상 통과! 시원한 아케이드 다운힐!' },
        { d:31000, text:'🎉 파스텔 시티 대로 31km 통과! 쌍무지개가 하늘을 수놓습니다!' },
        { d:43000, text:'🔥 레인보우 스카이웨이 마지막 2km! 풀 스퍼트!' }
      ],
      segs:[
        [3000,  0.2,  0.05], [2000,  1.4, -0.09], [2000, -1.2,  0.08], [2000,  0.5, -0.06], [1000,  0.0,  0.03],
        [2500,  0.6, -0.08], [2000,  2.2,  0.12], [2000, -1.8, -0.10], [2000,  1.2,  0.08],
        [1250,  4.2, -0.15], [1250,  5.2,  0.17],
        [2000, -3.8, -0.13], [2000, -2.0,  0.09], [2500,  0.3, -0.06], [2500,  1.0,  0.07], [1000,  0.0,  0.03],
        [2500, -0.8, -0.07], [2000,  2.4,  0.11], [2000, -2.0, -0.09], [2500,  0.8,  0.06], [3000, -0.6, -0.05],
        [1000,  0.2,  0.03], [1000,  0.0,  0.02]
      ]
    }
  };

  const COURSE_GROUPS = [
    { key:'event',     label:'🐾 NEW 이벤트 게임 · 애니멀 런 (아프리카 초원 60km)', test:c => !c.custom && c.group === 'event' },
    { key:'track',     label:'🏎️ 경륜 · 벨로드롬 · F1 그랑프리 서킷 (30~80랩)', test:c => !c.custom && (c.group === 'track' || c.env === 'keirin' || c.env === 'velodrome' || c.env === 'f1_circuit') },
    { key:'multitour', label:'🌍 멀티-테마 투어 (터널 통과마다 풍경·건물·계절 변화 60~80km)', test:c => !c.custom && c.group === 'multitour' },
    { key:'special',   label:'🌌 우주 · 사막 · 하늘섬 · 비밀정원 · 수변 · 거인 · 해저 (42~80km)', test:c => !c.custom && c.group === 'special' },
    { key:'granfondo', label:'🏔️ 국내 그란폰도 · 장거리 (50~100km)', test:c => !c.custom && c.group === 'granfondo' },
    { key:'world',     label:'🌏 세계 테마 · 서킷 코스 (베네치아 · 알프스 · 베이커리)', test:c => !c.custom && !['event','track','multitour','special','granfondo'].includes(c.group) && c.env !== 'keirin' && c.env !== 'velodrome' && c.env !== 'f1_circuit' },
    { key:'custom',    label:'📍 내 동네 GPX 코스', test:c => !!c.custom }
  ];

  window.FUNRIDE_COURSES = {
    ENV_META,
    SUB_DISTRICTS,
    BUILTIN_COURSES,
    COURSE_GROUPS,
    F1_SILHOUETTES,
    buildVelodromeSegs,
    buildKeirinSegs,
    buildDessertCircuitSegs
  };
})();
