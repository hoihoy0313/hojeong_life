import { db } from '../db.js';
import { thisYM, shiftMonth, ymLabel, won, esc } from '../util.js';
import { monthNav, onMonthNav, empty } from '../ui.js';
import { AREAS, AREA_KEYS } from '../rewards.js';
import { MOODS } from './today.js';

const st = { ym: thisYM() };

export async function render(el) {
  const all = await db.all();
  const rerender = () => render(el);
  const month = all.filter((r) => (r.date || '').startsWith(st.ym) && r.type !== 'person');
  const counts = Object.fromEntries(AREA_KEYS.map((k) => [k, month.filter((r) => AREAS[k].types.includes(r.type)).length]));
  const max = Math.max(1, ...Object.values(counts));
  const ranked = AREA_KEYS.slice().sort((a, b) => counts[b] - counts[a]);
  const top = ranked[0];
  const missing = AREA_KEYS.filter((k) => !counts[k]);
  const activeDays = new Set(month.map((r) => r.date)).size;

  const checkins = month.filter((r) => r.type === 'checkin' && r.mood);
  const moodDist = MOODS.map((_, i) => checkins.filter((c) => c.mood === i + 1).length);
  const fin = month.filter((r) => r.type === 'finance');
  const inc = fin.filter((r) => r.kind === 'income').reduce((a, r) => a + Number(r.amount), 0);
  const exp = fin.filter((r) => r.kind === 'expense').reduce((a, r) => a + Number(r.amount), 0);
  const todos = month.filter((r) => r.type === 'todo');
  const workMin = month.filter((r) => r.type === 'workout').reduce((a, r) => a + Number(r.minutes), 0);
  const medMin = month.filter((r) => r.type === 'meditation').reduce((a, r) => a + Number(r.minutes), 0);
  const gratitude = month.filter((r) => r.type === 'mindlog').flatMap((r) => (r.gratitude || []).filter(Boolean));
  const notes = checkins.filter((c) => c.note).slice(-3);

  el.innerHTML = `
  <h1 style="font-size:30px;margin:4px 4px 12px">📊 한 달 회고</h1>
  <section class="card">${monthNav(st.ym)}
    <div class="grid2" style="text-align:center">
      <div><small class="sub">기록한 날</small><div class="big-num">${activeDays}일</div></div>
      <div><small class="sub">전체 기록</small><div class="big-num">${month.length}개</div></div>
    </div>
    ${month.length ? `<p style="margin:10px 0 0;text-align:center">${ymLabel(st.ym)}에는 <b>${AREAS[top].emoji} ${AREAS[top].name}</b>에 가장 많은 마음을 썼어요.
      ${missing.length && missing.length < 8 ? `<br><span class="sub" style="font-size:13px">다음 달엔 ${missing.map((k) => AREAS[k].emoji + AREAS[k].name).join(', ')}도 챙겨볼까요?</span>` : ''}</p>` : ''}
  </section>

  <section class="card"><h2>영역별 기록</h2>
    ${AREA_KEYS.map((k) => `<div class="bar-row"><span>${AREAS[k].emoji} ${AREAS[k].name}</span><div class="progress"><i style="width:${(counts[k] / max) * 100}%;background:${AREAS[k].color};filter:saturate(2.2) brightness(.92)"></i></div><span>${counts[k]}개</span></div>`).join('')}
  </section>

  <section class="card"><h2>한눈에 보기</h2>
    <div class="between" style="text-align:center;margin-bottom:10px">${MOODS.map((m, i) => `<div><div style="font-size:22px">${m}</div><small class="sub">${moodDist[i]}일</small></div>`).join('')}</div>
    <ul class="list">
      <li><span>✅</span><div class="body">할 일 완료</div><b>${todos.filter((t) => t.done).length}/${todos.length}</b></li>
      <li><span>💰</span><div class="body">수입 − 지출</div><b class="${inc - exp >= 0 ? 'plus' : 'minus'}">${won(inc - exp)}</b></li>
      <li><span>💪</span><div class="body">운동 시간</div><b>${workMin}분</b></li>
      <li><span>🕯️</span><div class="body">명상 시간</div><b>${medMin}분</b></li>
    </ul>
  </section>

  <section class="card"><h2>🌼 이달의 감사</h2>
    ${gratitude.length ? `<ul style="margin:0;padding-left:18px">${gratitude.slice(-10).map((g) => `<li>${esc(g)}</li>`).join('')}</ul>` : empty('감사 기록은 정신 영역에서 할 수 있어요')}
  </section>
  ${notes.length ? `<section class="card"><h2>📝 최근 한 줄 일기</h2>${notes.map((n) => `<p class="bubble" style="background:#fff7f9">${MOODS[n.mood - 1]} ${esc(n.note)}</p>`).join('')}</section>` : ''}`;

  onMonthNav(el, (d) => { st.ym = shiftMonth(st.ym, d); rerender(); });
}
