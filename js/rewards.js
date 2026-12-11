import { db } from './db.js';
import { todayStr, dayDiff } from './util.js';

export const AREAS = {
  vision:   { name: '비전보드', emoji: '🌈', color: '#ffd6e0', desc: '사진과 글로 그리는 나의 목표', types: ['vision'] },
  todo:     { name: '해야할일', emoji: '✅', color: '#d6ecff', desc: '체크리스트 · 먼슬리 · 브레인덤프', types: ['todo', 'dump'] },
  finance:  { name: '재정',     emoji: '💰', color: '#fff1c1', desc: '수입 · 지출 · 저축 · 투자 · 통계', types: ['finance'] },
  body:     { name: '육체',     emoji: '💪', color: '#d4f4e8', desc: '운동 · 식단 · 몸 상태 먼슬리', types: ['workout', 'meal', 'bodylog'] },
  mind:     { name: '정신',     emoji: '🧠', color: '#e6dcff', desc: '기분 · 에너지 · 감사 · 감정', types: ['checkin', 'mindlog'] },
  relation: { name: '관계',     emoji: '💞', color: '#ffe3d1', desc: '가족 · 친구 · 지인과의 이야기', types: ['person', 'rellog'] },
  spirit:   { name: '영성',     emoji: '🕯️', color: '#ead9f7', desc: '명상 · 상위자아와의 대화 · 꿈', types: ['meditation', 'dialogue', 'dream', 'spiritday'] },
  insight:  { name: '인사이트', emoji: '💡', color: '#fde2c8', desc: '영상 · 책 · 대화에서 얻은 영감', types: ['insight'] },
};
export const AREA_KEYS = Object.keys(AREAS);

const PER_RECORD = 5;     // 기록 1개당 별
const FIRST_BONUS = 5;    // 그날 그 영역 첫 기록 보너스 (다양하게 기록할수록 이득)
const DAILY_CAP = 60;     // 하루 최대 별
const MAX_SHIELDS = 2;    // 연속기록 보호권 최대 보유

export const STAGES = [
  { min: 0, name: '알' },
  { min: 5, name: '아기' },
  { min: 30, name: '어린이' },
  { min: 100, name: '어른' },
];
export const stageOf = (xp) => STAGES.reduce((acc, s, i) => (xp >= s.min ? i : acc), 0);

const DEFAULT_STATE = {
  stars: 0, xp: 0, stats: {}, owned: [], equipped: {},
  shields: 0, streak: 0, best: 0, lastDay: null,
  today: { date: null, stars: 0, areas: [] },
  petName: '몽글이',
};

export async function getState() {
  return { ...DEFAULT_STATE, ...(await db.getKV('state', {})) };
}
export const saveState = (s) => db.setKV('state', s);

/** 새로운 날이 시작되면 연속기록을 갱신 (보호권으로 빠진 날 메우기) */
function rollDay(s, t) {
  if (s.today.date === t) return 0;
  let usedShield = 0;
  if (s.lastDay) {
    const missed = dayDiff(s.lastDay, t) - 1;
    if (missed <= 0) s.streak += 1;
    else if (s.shields >= missed) {
      s.shields -= missed;
      usedShield = missed;
      s.streak += 1;
    } else s.streak = 1;
  } else s.streak = 1;
  if (s.streak % 7 === 0) s.shields = Math.min(MAX_SHIELDS, s.shields + 1);
  s.best = Math.max(s.best, s.streak);
  s.lastDay = t;
  s.today = { date: t, stars: 0, areas: [] };
  return usedShield;
}

/** 기록할 때마다 호출: 별·경험치·스탯·연속기록 반영 */
export async function earn(area) {
  const s = await getState();
  const t = todayStr();
  const usedShield = rollDay(s, t);

  const firstInArea = !s.today.areas.includes(area);
  if (firstInArea) s.today.areas.push(area);
  let gained = PER_RECORD + (firstInArea ? FIRST_BONUS : 0);
  gained = Math.max(0, Math.min(gained, DAILY_CAP - s.today.stars));
  s.stars += gained;
  s.today.stars += gained;

  const before = stageOf(s.xp);
  s.xp += 1;
  s.stats[area] = (s.stats[area] || 0) + 1;
  const after = stageOf(s.xp);

  await saveState(s);
  return { gained, firstInArea, grew: after > before, stage: after, streak: s.streak, usedShield, petName: s.petName };
}
