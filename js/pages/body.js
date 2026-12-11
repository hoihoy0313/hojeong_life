import { db } from '../db.js';
import { todayStr, thisYM, shiftMonth, prettyDate, esc } from '../util.js';
import { reward, pageHead, seg, onSeg, monthNav, onMonthNav, calendar, onCalendar, formData, empty } from '../ui.js';

const MEALS = ['아침', '점심', '저녁', '간식'];
const WORKOUTS = ['걷기', '러닝', '요가', '필라테스', '헬스', '스트레칭', '수영', '자전거', '홈트', '기타'];
const st = { ym: thisYM(), sel: todayStr(), form: 'workout' };

export async function render(el) {
  const [workouts, meals, logs, checkins] = await Promise.all([db.all('workout'), db.all('meal'), db.all('bodylog'), db.all('checkin')]);
  const rerender = () => render(el);
  const inMonth = (x) => x.date.startsWith(st.ym);
  const mw = workouts.filter(inMonth);
  const mc = checkins.filter(inMonth);
  const sleeps = mc.map((c) => Number(c.sleep)).filter((n) => n > 0);
  const avgSleep = sleeps.length ? (sleeps.reduce((a, b) => a + b, 0) / sleeps.length).toFixed(1) : '-';
  const lastWeight = logs.filter((l) => l.weight).sort((a, b) => b.date.localeCompare(a.date))[0];

  const day = (arr) => arr.filter((x) => x.date === st.sel);
  const dw = day(workouts), dm = day(meals).sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal)), dl = day(logs);
  const dc = checkins.find((c) => c.date === st.sel);

  const forms = {
    workout: `<form id="bf" class="stack">
      <div class="grid2"><select name="kind">${WORKOUTS.map((w) => `<option>${w}</option>`).join('')}</select>
      <input name="minutes" type="number" min="1" inputmode="numeric" placeholder="분" required></div>
      <input name="memo" maxlength="100" placeholder="메모 (강도, 느낌 등)">
      <button class="btn full mint">운동 기록 ⭐</button></form>`,
    meal: `<form id="bf" class="stack">
      <div class="pick" id="meal-pick">${MEALS.map((m, i) => `<label><input type="radio" name="meal" value="${m}" ${i === 0 ? 'checked' : ''} hidden><span class="tag" style="font-size:14px;padding:6px 12px;cursor:pointer">${m}</span></label>`).join('')}</div>
      <input name="text" maxlength="120" placeholder="무엇을 먹었나요?" required>
      <label class="row" style="font-size:14px"><input type="checkbox" name="good"> 몸에 좋은 한 끼였어요 🥗</label>
      <button class="btn full mint">식단 기록 ⭐</button></form>`,
    bodylog: `<form id="bf" class="stack">
      <input name="weight" type="number" step="0.1" min="0" inputmode="decimal" placeholder="체중 (kg, 선택)">
      <textarea name="memo" rows="2" placeholder="몸 상태 (컨디션, 통증, 병원, 생리 등)"></textarea>
      <button class="btn full mint">몸 상태 기록 ⭐</button></form>`,
  };

  el.innerHTML = `${pageHead('body')}
  <section class="card">
    ${monthNav(st.ym)}
    ${calendar(st.ym, (ds) => {
      const w = workouts.some((x) => x.date === ds) ? '💪' : '';
      const n = meals.filter((x) => x.date === ds).length;
      const c = checkins.find((x) => x.date === ds);
      return `${w}${n ? `<small>🍚${n}</small>` : ''}${c?.sleep ? `<small>😴${c.sleep}</small>` : ''}`;
    }, st.sel)}
    <div class="grid2" style="margin-top:12px;text-align:center">
      <div><small class="sub">운동한 날</small><div class="big-num">${new Set(mw.map((x) => x.date)).size}일</div></div>
      <div><small class="sub">운동 시간</small><div class="big-num">${mw.reduce((a, x) => a + Number(x.minutes), 0)}분</div></div>
      <div><small class="sub">평균 수면</small><div class="big-num">${avgSleep}h</div></div>
      <div><small class="sub">최근 체중</small><div class="big-num">${lastWeight ? lastWeight.weight + 'kg' : '-'}</div></div>
    </div>
  </section>

  <section class="card">
    <h2>${prettyDate(st.sel)}</h2>
    ${dc ? `<p class="sub" style="margin:-4px 0 8px;font-size:13px">😴 수면 ${dc.sleep || '-'}시간 · 💧 물 ${dc.water || 0}잔 (오늘 체크인에서)</p>` : ''}
    <ul class="list">
      ${dw.map((x) => `<li data-id="${x.id}"><span>💪</span><div class="body"><b>${esc(x.kind)}</b> ${x.minutes}분<div class="meta">${esc(x.memo)}</div></div><button class="icon-btn" data-act="del">✕</button></li>`).join('')}
      ${dm.map((x) => `<li data-id="${x.id}"><span>🍚</span><div class="body"><b>${esc(x.meal)}</b> ${esc(x.text)} ${x.good ? '🥗' : ''}</div><button class="icon-btn" data-act="del">✕</button></li>`).join('')}
      ${dl.map((x) => `<li data-id="${x.id}"><span>🩺</span><div class="body">${x.weight ? `<b>${x.weight}kg</b> ` : ''}${esc(x.memo)}</div><button class="icon-btn" data-act="del">✕</button></li>`).join('')}
      ${dw.length + dm.length + dl.length ? '' : `<li>${empty('이 날의 몸 기록이 없어요')}</li>`}
    </ul>
  </section>

  <section class="card">
    <h2>기록하기</h2>
    ${seg([['workout', '💪 운동'], ['meal', '🍚 식단'], ['bodylog', '🩺 몸 상태']], st.form)}
    ${forms[st.form]}
  </section>`;

  onMonthNav(el, (d) => { st.ym = shiftMonth(st.ym, d); rerender(); });
  onCalendar(el, (ds) => { st.sel = ds; rerender(); });
  onSeg(el, (k) => { st.form = k; rerender(); });

  // 식단 끼니 고르기 표시
  const mp = el.querySelector('#meal-pick');
  if (mp) {
    const paint = () => mp.querySelectorAll('label').forEach((l) => (l.querySelector('.tag').style.background = l.querySelector('input').checked ? '#ffd6e0' : ''));
    mp.onchange = paint;
    paint();
  }

  el.querySelector('#bf').onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    const base = { type: st.form, date: st.sel };
    if (st.form === 'workout') Object.assign(base, { kind: d.kind, minutes: Number(d.minutes), memo: d.memo.trim() });
    if (st.form === 'meal') Object.assign(base, { meal: d.meal, text: d.text.trim(), good: !!d.good });
    if (st.form === 'bodylog') {
      if (!d.weight && !d.memo.trim()) return;
      Object.assign(base, { weight: d.weight ? Number(d.weight) : null, memo: d.memo.trim() });
    }
    await db.put(base);
    await reward('body');
    rerender();
  };
  el.querySelectorAll('[data-act="del"]').forEach((b) => (b.onclick = async () => {
    if (!confirm('지울까요?')) return;
    await db.del(b.closest('li').dataset.id);
    rerender();
  }));
}
