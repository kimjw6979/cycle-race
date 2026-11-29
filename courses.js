// 1세그먼트 = 10m 기준 코스 생성기
window.COURSE_UTILS = {
  SEG_LEN: 200,      // 월드 좌표상 세그먼트 길이 (10m = 200)
  M_TO_WORLD: 20,    // 1m -> 20 world units

  buildSegments(distanceM, sections, landmarkEvery = 6) {
    const count = Math.ceil(distanceM / 10);
    const segments = [];
    let currentY = 0;

    for (let i = 0; i < count; i++) {
      const distM = i * 10;
      const sec = sections.find(s => distM >= s.start && distM < s.end) || { grade: 0, curve: 0, label: '' };
      const grade = sec.grade || 0;
      const curve = sec.curve || 0;

      // 아케이드 체감을 위해 경사 시각 높이를 2.8배 강조
      const nextY = currentY + (this.SEG_LEN * (grade / 100) * 2.8);

      segments.push({
        index: i,
        p1: { world: { x: 0, y: currentY, z: i * this.SEG_LEN }, screen: {} },
        p2: { world: { x: 0, y: nextY, z: (i + 1) * this.SEG_LEN }, screen: {} },
        curve,
        grade,
        label: sec.label || '',
        prop: (i > 2 && i % landmarkEvery === 0) ? (i % (landmarkEvery * 2) === 0 ? 'both' : 'alt') : null
      });
      currentY = nextY;
    }
    return segments;
  }
};

window.COURSES = [
  {
    id: 'namsan',
    name: '서울 남산 업힐',
    subtitle: '국립극장 → 벚꽃 와인딩 → N서울타워',
    distanceM: 1800,
    difficulty: '★★★★☆',
    theme: {
      skyTop: '#1e1b4b',
      skyBottom: '#f97316',
      horizonType: 'namsan',
      grassLight: '#2e4c36',
      grassDark: '#233b2a',
      roadLight: '#475569',
      roadDark: '#3f4c5e',
      rumbleLight: '#f43f5e',
      rumbleDark: '#f8fafc',
      propType: 'cherry',
      accent: '#fb7185'
    },
    sections: [
      { start: 0, end: 350, grade: 4.5, curve: 0.6, label: '국립극장 출발' },
      { start: 350, end: 750, grade: 6.5, curve: -2.4, label: '벚꽃 숲 와인딩' },
      { start: 750, end: 1150, grade: 5.0, curve: 2.8, label: '남산 중턱 S커브' },
      { start: 1150, end: 1550, grade: 10.5, curve: -3.2, label: '🔥 깔딱고개 급경사' },
      { start: 1550, end: 1800, grade: 7.5, curve: 1.0, label: 'N서울타워 피니시!' }
    ]
  },
  {
    id: 'hangang',
    name: '한강 야경 투어',
    subtitle: '여의도 → 반포 무지개분수 → 잠실 타워',
    distanceM: 3500,
    difficulty: '★★☆☆☆',
    theme: {
      skyTop: '#020617',
      skyBottom: '#1e293b',
      horizonType: 'hangang',
      grassLight: '#0f2942',
      grassDark: '#0b1f33',
      roadLight: '#334155',
      roadDark: '#2a3648',
      rumbleLight: '#38bdf8',
      rumbleDark: '#0f172a',
      propType: 'lamp',
      accent: '#38bdf8'
    },
    sections: [
      { start: 0, end: 800, grade: 0, curve: 0.3, label: '여의도 강변 직선' },
      { start: 800, end: 1500, grade: 1.0, curve: -1.6, label: '반포대교 야경 구간' },
      { start: 1500, end: 2200, grade: -0.8, curve: 1.8, label: '강변 고속 질주' },
      { start: 2200, end: 2900, grade: 1.5, curve: -1.2, label: '잠실대교 접근' },
      { start: 2900, end: 3500, grade: 0, curve: 0.2, label: '롯데타워 파이널 스프린트!' }
    ]
  },
  {
    id: 'jeju',
    name: '제주 환상 해안도로',
    subtitle: '에메랄드 바다 · 현무암 돌담 · 풍력발전기',
    distanceM: 3000,
    difficulty: '★★★☆☆',
    theme: {
      skyTop: '#0284c7',
      skyBottom: '#bae6fd',
      horizonType: 'jeju',
      grassLight: '#14b8a6',
      grassDark: '#0d9488',
      roadLight: '#4b5563',
      roadDark: '#3f4854',
      rumbleLight: '#facc15',
      rumbleDark: '#ffffff',
      propType: 'turbine',
      accent: '#facc15'
    },
    sections: [
      { start: 0, end: 700, grade: 1.5, curve: 1.8, label: '해안도로 출발' },
      { start: 700, end: 1300, grade: 4.5, curve: -2.2, label: '바닷바람 언덕' },
      { start: 1300, end: 1900, grade: -3.5, curve: 2.5, label: '시원한 해안 내리막' },
      { start: 1900, end: 2500, grade: 5.5, curve: -2.0, label: '풍력발전기 오르막' },
      { start: 2500, end: 3000, grade: 0.5, curve: 0.8, label: '유채꽃 피니시 라인!' }
    ]
  }
];