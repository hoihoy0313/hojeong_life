import { db } from '../db.js';
import { todayStr, thisYM, shiftMonth, shortDate, prettyDate, esc, escBr } from '../util.js';
import { reward, toast, pageHead, seg, onSeg, monthNav, onMonthNav, calendar, onCalendar, empty } from '../ui.js';

const st = { tab: 'list', ym: thisYM(), sel: todayStr() };

/** 할 일 한 줄 (오늘 화면에서도 재사용) */
export function todoItem(x, goals = {}) {
  const goal = x.goalId && goals[x.goalId] ? `<span class="tag" style="background:#ffd6e0">🌈 ${esc(goals[x.goalId])}</span>` : '';
  return `<li data-id="${x.id}">
    <input type="checkbox" data-act="toggle" ${x.done ? 'checked' : ''} aria-label="완료">
    <div class="body"><span class="${x.done ? 'done-text' : ''}">${esc(x.text)}</span>
      <div class="meta">${shortDate(x.date)} ${goal}</div></div>
    <button class="icon-btn" data-act="del" aria-label="삭제">✕</button>
  </li>`;
}

export function bindTodoList(ul, rerender) {
  ul.querySelectorAll('li[data-id]').forEach((li) => {
    const id = li.dataset.id;
    const toggle = li.querySelector('[data-act="toggle"]');
    if (!toggle) return; // 할 일이 아닌 목록(브레인덤프)
    toggle.onchange = async () => {
      const rec = await db.get(id);
      rec.done = !rec.done;
      const first = rec.done && !rec.rewarded;
      if (first) rec.rewarded = true;
      await db.put(rec);
      if (first) await reward('todo');
      rerender();
    };
    li.querySelector('[data-act="del"]').onclick = async () => {
      if (!confirm('이 할 일을 지울까요?')) return;
      await db.del(id);
      rerender();
    };
  });
}

export async function render(el) {
  const [todos, dumps, visions] = await Promise.all([db.all('todo'), db.all('dump'), db.all('vision')]);
  const goals = Object.fromEntries(visions.map((v) => [v.id, v.title]));
  const t = todayStr();
  const rerender = () => render(el);
  const goalSelect = `<select name="goalId"><option value="">연결할 목표 없음</option>${visions.map((v) => `<option value="${v.id}">🌈 ${esc(v.title)}</option>`).join('')}</select>`;
  const addForm = (date) => `
    <form id="add" class="stack">
      <input name="text" placeholder="할 일" required maxlength="200">
      <div class="grid2"><input name="date" type="date" value="${date}" required>${goalSelect}</div>
      <button class="btn full">추가하기</button>
    </form>`;
  const sortT = (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt;

  let body = '';
  if (st.tab === 'list') {
    const overdue = todos.filter((x) => !x.done && x.date < t).sort(sortT);
    const today = todos.filter((x) => x.date === t).sort((a, b) => a.done - b.done || a.createdAt - b.createdAt);
    const upcoming = todos.filter((x) => !x.done && x.date > t).sort(sortT);
    const done = todos.filter((x) => x.done && x.date !== t).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 15);
    const block = (title, arr, msg) => `<section class="card"><h2>${title}</h2><ul class="list">${arr.map((x) => todoItem(x, goals)).join('') || `<li>${empty(msg)}</li>`}</ul></section>`;
    body = `
      <section class="card"><details class="adder"><summary>새 할 일</summary>${addForm(t)}</details></section>
      ${overdue.length ? block('⏰ 밀린 일', overdue, '') : ''}
      ${block('☀️ 오늘', today, '오늘 할 일이 없어요')}
      ${block('📅 예정', upcoming, '예정된 일이 없어요')}
      ${done.length ? block('🎉 최근 완료', done, '') : ''}`;
  } else if (st.tab === 'month') {
    const ofMonth = todos.filter((x) => x.date.startsWith(st.ym));
    const dayTodos = todos.filter((x) => x.date === st.sel).sort((a, b) => a.done - b.done || a.createdAt - b.createdAt);
    body = `
      <section class="card">${monthNav(st.ym)}${calendar(st.ym, (ds) => {
        const d = ofMonth.filter((x) => x.date === ds);
        if (!d.length) return '';
        const n = d.filter((x) => x.done).length;
        return `${n === d.length ? '🌸' : '🌱'}<small>${n}/${d.length}</small>`;
      }, st.sel)}</section>
      <section class="card"><h2>${prettyDate(st.sel)}</h2>
        <ul class="list">${dayTodos.map((x) => todoItem(x, goals)).join('') || `<li>${empty('이 날의 할 일이 없어요')}</li>`}</ul>
        <details class="adder" style="margin-top:8px"><summary>이 날에 추가</summary>${addForm(st.sel)}</details>
      </section>`;
  } else {
    const list = dumps.sort((a, b) => b.createdAt - a.createdAt);
    body = `
      <section class="card">
        <h2>🧺 브레인덤프</h2>
        <p class="sub" style="margin-top:-6px;font-size:13px">머릿속에 떠다니는 걸 전부 쏟아내 보세요. 나중에 할 일로 옮길 수 있어요.</p>
        <form id="dump" class="stack"><textarea name="text" rows="4" required placeholder="생각나는 대로 적기…"></textarea><button class="btn full">쏟아내기 ⭐</button></form>
      </section>
      <section class="card"><ul class="list">${list.map((d) => `
        <li data-id="${d.id}"><div class="body"><div class="${d.moved ? 'done-text' : ''}">${escBr(d.text)}</div>
          <div class="meta">${shortDate(d.date)}${d.moved ? ' · 할 일로 옮김' : ''}</div></div>
          <div class="row">${d.moved ? '' : '<button class="btn small ghost" data-act="move">할 일로</button>'}<button class="icon-btn" data-act="del" aria-label="삭제">✕</button></div>
        </li>`).join('') || `<li>${empty('아직 비어 있어요')}</li>`}</ul></section>`;
  }

  el.innerHTML = pageHead('todo') + seg([['list', '체크리스트'], ['month', '먼슬리'], ['dump', '브레인덤프']], st.tab) + body;

  onSeg(el, (k) => { st.tab = k; rerender(); });
  onMonthNav(el, (d) => { st.ym = shiftMonth(st.ym, d); rerender(); });
  onCalendar(el, (ds) => { st.sel = ds; rerender(); });
  el.querySelectorAll('.list').forEach((ul) => bindTodoList(ul, rerender));

  const add = el.querySelector('#add');
  if (add) add.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    await db.put({ type: 'todo', text: f.text.value.trim(), date: f.date.value, goalId: f.goalId.value || null, done: false });
    toast('할 일을 추가했어요');
    rerender();
  };

  const dump = el.querySelector('#dump');
  if (dump) {
    dump.onsubmit = async (e) => {
      e.preventDefault();
      await db.put({ type: 'dump', text: e.target.text.value.trim(), date: t });
      await reward('todo');
      rerender();
    };
    el.querySelectorAll('li[data-id]').forEach((li) => {
      const id = li.dataset.id;
      const mv = li.querySelector('[data-act="move"]');
      if (mv) mv.onclick = async () => {
        const d = await db.get(id);
        await db.put({ type: 'todo', text: d.text.slice(0, 200), date: t, done: false });
        d.moved = true;
        await db.put(d);
        toast('오늘 할 일로 옮겼어요');
        rerender();
      };
      li.querySelector('[data-act="del"]').onclick = async () => {
        if (!confirm('지울까요?')) return;
        await db.del(id);
        rerender();
      };
    });
  }
}
