import { db } from '../db.js';
import { todayStr, prettyDate, esc, pick, josa } from '../util.js';
import { reward, toast } from '../ui.js';
import { getState, AREAS, AREA_KEYS, stageOf } from '../rewards.js';
import { petSVG } from '../petart.js';
import { todoItem, bindTodoList } from './todo.js';

export const MOODS = ['😢', '😕', '😐', '🙂', '😆'];
export const MOOD_NAMES = ['힘듦', '별로', '보통', '좋음', '최고'];

const LINES_SLEEPY = ['오늘 이야기 들려줄 거지? 😴', '기록 하나만 해주면 눈을 뜰 거야…', '기다리고 있었어!'];
const LINES_HAPPY = ['오늘도 기록해줘서 고마워! 💗', '기록할수록 내가 쑥쑥 자라!', '오늘의 너도 멋져 ✨', '다른 영역도 기록하면 보너스 별이야!'];

export async function render(el) {
  const t = todayStr();
  const id = 'checkin-' + t;
  const saved = await db.get(id);
  const ci = saved || { id, type: 'checkin', date: t, mood: null, energy: null, sleep: '', water: 0, note: '' };
  const todos = (await db.all('todo'))
    .filter((x) => x.date === t)
    .sort((a, b) => a.done - b.done || a.createdAt - b.createdAt);
  const s = await getState();
  const active = s.today.date === t;
  const doneAreas = active ? s.today.areas : [];
  const stage = stageOf(s.xp);
  const line = stage === 0
    ? `${josa(s.petName, '은', '는')} 아직 알 속에 있어요. 기록하면 부화해요!`
    : pick(active ? LINES_HAPPY : LINES_SLEEPY);

  el.innerHTML = `
  <section class="card hero">
    <a href="#/pet">${petSVG({ xp: s.xp, equipped: s.equipped, happy: active, size: 112 })}</a>
    <div class="grow">
      <p class="date">${prettyDate(t)}</p>
      <div class="bubble">${esc(line)}</div>
      <p class="streak">🔥 ${s.streak}일 연속 · 🛡️ 보호권 ${s.shields} · 오늘 ⭐ ${active ? s.today.stars : 0}/60</p>
    </div>
  </section>

  <section class="card">
    <h2>오늘 체크인</h2>
    <form id="ci">
      <label class="lbl">기분</label>
      <div class="pick big" data-name="mood">${MOODS.map((m, i) => `<button type="button" data-v="${i + 1}" title="${MOOD_NAMES[i]}" class="${ci.mood == i + 1 ? 'on' : ''}">${m}</button>`).join('')}</div>
      <label class="lbl">에너지</label>
      <div class="pick" data-name="energy">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-v="${v}" class="${ci.energy == v ? 'on' : ''}">⚡${v}</button>`).join('')}</div>
      <div class="grid2">
        <div><label class="lbl">수면 (시간)</label><input name="sleep" type="number" min="0" max="24" step="0.5" inputmode="decimal" value="${esc(ci.sleep)}" placeholder="7.5"></div>
        <div><label class="lbl">물 <span id="water-n">${ci.water}</span>/8잔</label>
          <div class="cups">${Array.from({ length: 8 }, (_, i) => `<button type="button" data-cup="${i + 1}" class="${i < ci.water ? 'on' : ''}" aria-label="물 ${i + 1}잔">💧</button>`).join('')}</div>
        </div>
      </div>
      <label class="lbl">한 줄 일기</label>
      <textarea name="note" rows="2" placeholder="오늘 가장 기억에 남는 순간은?">${esc(ci.note)}</textarea>
      <button class="btn full">${saved ? '체크인 수정하기' : '체크인 저장 ⭐'}</button>
    </form>
  </section>

  <section class="card">
    <div class="between"><h2>오늘 할 일</h2><a href="#/area/todo" class="sub">전체 보기 ›</a></div>
    <ul class="list" id="todo-list">${todos.map(todoItem).join('') || '<li class="empty grow">할 일을 적어볼까요?</li>'}</ul>
    <form id="todo-add" class="row" style="margin-top:8px">
      <input name="text" class="grow" placeholder="할 일 추가" required maxlength="200">
      <button class="btn">추가</button>
    </form>
  </section>

  <section class="card">
    <h2>오늘의 기록</h2>
    <div class="area-chips">
      ${AREA_KEYS.map((k) => `<a href="#/area/${k}" class="area-chip ${doneAreas.includes(k) ? 'done' : ''}" style="--c:${AREAS[k].color}"><b>${AREAS[k].emoji}</b>${AREAS[k].name}</a>`).join('')}
    </div>
    <p class="sub" style="font-size:12px;margin:10px 0 0">영역마다 오늘 첫 기록은 보너스 별 +5개!</p>
  </section>`;

  // 체크인
  const form = el.querySelector('#ci');
  form.querySelectorAll('.pick').forEach((group) => {
    group.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        ci[group.dataset.name] = Number(b.dataset.v);
        group.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      };
    });
  });
  form.querySelectorAll('[data-cup]').forEach((b) => {
    b.onclick = () => {
      const n = Number(b.dataset.cup);
      ci.water = ci.water === n ? n - 1 : n;
      form.querySelectorAll('[data-cup]').forEach((x) => x.classList.toggle('on', Number(x.dataset.cup) <= ci.water));
      el.querySelector('#water-n').textContent = ci.water;
    };
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!ci.mood) return toast('오늘 기분을 골라주세요 🙂');
    ci.sleep = form.sleep.value;
    ci.note = form.note.value.trim();
    const isNew = !(await db.get(id));
    await db.put(ci);
    if (isNew) await reward('mind');
    else toast('체크인을 수정했어요');
    render(el);
  };

  // 할 일
  bindTodoList(el.querySelector('#todo-list'), () => render(el));
  el.querySelector('#todo-add').onsubmit = async (e) => {
    e.preventDefault();
    const text = e.target.text.value.trim();
    if (!text) return;
    await db.put({ type: 'todo', text, date: t, done: false });
    render(el);
  };
}
