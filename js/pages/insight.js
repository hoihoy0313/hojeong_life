import { db } from '../db.js';
import { todayStr, shortDate, esc, escBr, pick } from '../util.js';
import { reward, toast, pageHead, formData, empty, byDateDesc } from '../ui.js';

const SOURCES = { video: '📺 영상', book: '📚 책', talk: '💬 대화', etc: '📝 기타' };
const st = { source: '', tag: '', q: '', random: null };

const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

export async function render(el) {
  const all = (await db.all('insight')).sort(byDateDesc);
  const rerender = () => render(el);
  const tags = [...new Set(all.flatMap((x) => x.tags || []))].sort();
  const q = st.q.toLowerCase();
  const shown = all.filter((x) =>
    (!st.source || x.source === st.source) &&
    (!st.tag || (x.tags || []).includes(st.tag)) &&
    (!q || [x.title, x.text, x.apply, x.by].join(' ').toLowerCase().includes(q)));

  if (!st.random || !all.find((x) => x.id === st.random)) st.random = all.length ? pick(all).id : null;
  const r = all.find((x) => x.id === st.random);

  const card = (x) => `<li data-id="${x.id}"><div class="body">
    <div class="between"><b>${SOURCES[x.source]?.split(' ')[0] || '📝'} ${esc(x.title)}</b><span class="meta">${shortDate(x.date)}</span></div>
    ${x.by ? `<div class="meta">${esc(x.by)}</div>` : ''}
    ${x.text ? `<p style="margin:6px 0">${escBr(x.text)}</p>` : ''}
    ${x.apply ? `<p style="margin:6px 0;background:#fff7e8;border-radius:10px;padding:6px 10px">🌱 <b>적용할 점</b> ${escBr(x.apply)}</p>` : ''}
    <div>${(x.tags || []).map((t) => `<span class="tag" style="background:#fde2c8">#${esc(t)}</span>`).join('')}
      ${safeUrl(x.link) ? `<a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer" class="tag">🔗 링크</a>` : ''}</div>
    <div class="row" style="margin-top:6px">${x.apply && !x.sentTodo ? '<button class="btn small ghost" data-act="todo">적용점을 할 일로</button>' : ''}<button class="icon-btn" data-act="del">✕</button></div>
  </div></li>`;

  el.innerHTML = `${pageHead('insight')}
  ${r ? `<section class="card" style="background:linear-gradient(135deg,#fff1c1,#fde2c8)">
    <div class="between"><h2>✨ 다시 꺼내보는 인사이트</h2><button class="btn small ghost" id="shuffle">다른 거</button></div>
    <b>${esc(r.title)}</b>${r.text ? `<p style="margin:4px 0">${escBr(r.text)}</p>` : ''}${r.apply ? `<p style="margin:4px 0">🌱 ${escBr(r.apply)}</p>` : ''}
    <small class="sub">${shortDate(r.date)}에 기록</small></section>` : ''}

  <section class="card"><details class="adder" ${all.length ? '' : 'open'}><summary>새 인사이트</summary>
    <form id="inf" class="stack" style="margin-top:10px">
      <div class="grid2"><select name="source">${Object.entries(SOURCES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <input name="title" required maxlength="80" placeholder="제목 (책·영상 이름)"></div>
      <input name="by" maxlength="60" placeholder="저자 / 채널 / 사람 (선택)">
      <input name="link" type="url" maxlength="500" placeholder="링크 (선택)">
      <textarea name="text" rows="3" placeholder="얻은 영감, 밑줄 그은 문장"></textarea>
      <textarea name="apply" rows="2" placeholder="내 삶에 어떻게 적용해볼까?"></textarea>
      <input name="tags" maxlength="100" placeholder="태그 (쉼표로 구분: 습관, 돈, 관계)">
      <button class="btn full">인사이트 저장 ⭐</button>
    </form></details></section>

  <section class="card">
    <input id="q" placeholder="🔍 검색" value="${esc(st.q)}">
    <div class="pick" style="margin-top:8px" id="src">
      <button type="button" data-s="" class="${!st.source ? 'on' : ''}">전체</button>
      ${Object.entries(SOURCES).map(([k, v]) => `<button type="button" data-s="${k}" class="${st.source === k ? 'on' : ''}">${v}</button>`).join('')}
    </div>
    ${tags.length ? `<div style="margin-top:8px" id="tags">${tags.map((t) => `<button type="button" class="tag" data-t="${esc(t)}" style="border:none;cursor:pointer;background:${st.tag === t ? '#ff8fab;color:#fff' : '#fde2c8'}">#${esc(t)}</button>`).join('')}</div>` : ''}
    <ul class="list" style="margin-top:8px">${shown.map(card).join('') || `<li>${empty(all.length ? '조건에 맞는 인사이트가 없어요' : '첫 영감을 기록해 보세요 💡')}</li>`}</ul>
  </section>`;

  const sh = el.querySelector('#shuffle');
  if (sh) sh.onclick = () => {
    if (all.length > 1) { let n; do n = pick(all).id; while (n === st.random); st.random = n; }
    rerender();
  };
  el.querySelector('#inf').onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    await db.put({
      type: 'insight', date: todayStr(), source: d.source, title: d.title.trim(), by: d.by.trim(), link: d.link.trim(),
      text: d.text.trim(), apply: d.apply.trim(),
      tags: [...new Set(d.tags.split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean))],
    });
    await reward('insight');
    rerender();
  };
  const qi = el.querySelector('#q');
  qi.oninput = () => {
    st.q = qi.value;
    clearTimeout(qi._t);
    qi._t = setTimeout(async () => {
      await rerender();
      const n = document.getElementById('q');
      n.focus();
      n.setSelectionRange(n.value.length, n.value.length);
    }, 250);
  };
  el.querySelectorAll('#src [data-s]').forEach((b) => (b.onclick = () => { st.source = b.dataset.s; rerender(); }));
  el.querySelectorAll('#tags [data-t]').forEach((b) => (b.onclick = () => { st.tag = st.tag === b.dataset.t ? '' : b.dataset.t; rerender(); }));
  el.querySelectorAll('li[data-id]').forEach((li) => {
    const id = li.dataset.id;
    li.querySelector('[data-act="del"]').onclick = async () => {
      if (!confirm('이 인사이트를 지울까요?')) return;
      await db.del(id);
      rerender();
    };
    const td = li.querySelector('[data-act="todo"]');
    if (td) td.onclick = async () => {
      const x = await db.get(id);
      await db.put({ type: 'todo', text: `💡 ${x.apply}`.slice(0, 200), date: todayStr(), done: false });
      x.sentTodo = true;
      await db.put(x);
      toast('오늘 할 일에 추가했어요');
      rerender();
    };
  });
}
