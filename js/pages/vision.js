import { db } from '../db.js';
import { todayStr, esc, escBr } from '../util.js';
import { reward, toast, pageHead, imageToDataURL, formData, empty } from '../ui.js';
import { AREAS, AREA_KEYS } from '../rewards.js';

export async function render(el) {
  const [visions, todos] = await Promise.all([db.all('vision'), db.all('todo')]);
  visions.sort((a, b) => (a.achieved - b.achieved) || b.createdAt - a.createdAt);
  const rerender = () => render(el);

  el.innerHTML = `${pageHead('vision')}
  <section class="card">
    <details class="adder"><summary>새 목표 그리기</summary>
      <form id="vf" class="stack" style="margin-top:10px">
        <input name="title" required maxlength="60" placeholder="이루고 싶은 것 (예: 제주에서 한 달 살기)">
        <textarea name="desc" rows="3" placeholder="이뤘을 때 나는 어떤 모습일까? 왜 이루고 싶어?"></textarea>
        <div class="grid2">
          <select name="area">${AREA_KEYS.filter((k) => k !== 'vision').map((k) => `<option value="${k}">${AREAS[k].emoji} ${AREAS[k].name}</option>`).join('')}</select>
          <input name="due" type="month" title="목표 시기">
        </div>
        <label class="lbl">사진 (선택)</label>
        <input name="img" type="file" accept="image/*">
        <button class="btn full">비전보드에 붙이기 ⭐</button>
      </form>
    </details>
  </section>
  <div class="vision-grid">
    ${visions.map((v) => {
      const linked = todos.filter((x) => x.goalId === v.id);
      const done = linked.filter((x) => x.done).length;
      const pct = linked.length ? Math.round((done / linked.length) * 100) : 0;
      const a = AREAS[v.area] || AREAS.todo;
      return `<article class="vision-card" data-id="${v.id}" style="${v.achieved ? 'opacity:.75' : ''}">
        ${v.img ? `<img src="${v.img}" alt="">` : `<div style="height:70px;background:${a.color};display:grid;place-items:center;font-size:34px">${a.emoji}</div>`}
        <div class="vc-body">
          <h3>${v.achieved ? '🏆 ' : ''}${esc(v.title)}</h3>
          ${v.desc ? `<p>${escBr(v.desc)}</p>` : ''}
          <span class="tag" style="background:${a.color}">${a.emoji} ${a.name}</span>${v.due ? `<span class="tag">🗓 ${esc(v.due)}</span>` : ''}
          <div class="progress"><i style="width:${pct}%"></i></div>
          <p class="sub" style="font-size:12px">연결된 할 일 ${done}/${linked.length}</p>
          <div class="row">
            <button class="btn small ghost grow" data-act="achieve">${v.achieved ? '되돌리기' : '이뤘어요!'}</button>
            <button class="icon-btn" data-act="del" aria-label="삭제">🗑</button>
          </div>
        </div>
      </article>`;
    }).join('')}
  </div>
  ${visions.length ? '<p class="sub" style="font-size:12px;text-align:center">할 일을 추가할 때 목표를 연결하면 진행률이 채워져요.</p>' : `<div class="card">${empty('첫 번째 꿈을 붙여볼까요? 🌈')}</div>`}`;

  el.querySelector('#vf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const d = formData(f);
    let img = null;
    const file = f.img.files[0];
    if (file) {
      try { img = await imageToDataURL(file); } catch (err) { return toast(err.message); }
    }
    await db.put({ type: 'vision', title: d.title.trim(), desc: d.desc.trim(), area: d.area, due: d.due, img, achieved: false, date: todayStr() });
    await reward('vision');
    rerender();
  };

  el.querySelectorAll('.vision-card').forEach((card) => {
    const id = card.dataset.id;
    card.querySelector('[data-act="achieve"]').onclick = async () => {
      const v = await db.get(id);
      v.achieved = !v.achieved;
      await db.put(v);
      if (v.achieved) toast('🏆 축하해요! 꿈을 이뤘어요!', true);
      rerender();
    };
    card.querySelector('[data-act="del"]').onclick = async () => {
      if (!confirm('이 목표를 비전보드에서 뗄까요?')) return;
      await db.del(id);
      rerender();
    };
  });
}
