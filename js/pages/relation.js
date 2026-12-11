import { db } from '../db.js';
import { todayStr, shortDate, esc, escBr, dayDiff, parseDate, toDateStr } from '../util.js';
import { reward, toast, pageHead, seg, onSeg, formData, empty, byDateDesc } from '../ui.js';

const GROUPS = { family: '👨‍👩‍👧 가족', friend: '🧸 친구', acq: '🤝 지인' };
const FEELS = ['😊', '🥰', '😆', '😌', '😐', '😢', '😤'];
const st = { tab: 'log', who: '' };

/** 다음 생일까지 남은 일수 (birthday: 'MM-DD') */
function daysToBirthday(mmdd) {
  if (!/^\d{2}-\d{2}$/.test(mmdd || '')) return null;
  const t = todayStr();
  const y = Number(t.slice(0, 4));
  let next = `${y}-${mmdd}`;
  if (next < t) next = `${y + 1}-${mmdd}`;
  // 2월 29일 같은 날짜 보정
  next = toDateStr(parseDate(next));
  return dayDiff(t, next);
}

export async function render(el) {
  const [people, logs] = await Promise.all([db.all('person'), db.all('rellog')]);
  people.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  const rerender = () => render(el);
  const nameOf = Object.fromEntries(people.map((p) => [p.id, p.name]));
  const lastContact = {};
  logs.forEach((l) => { if (!lastContact[l.personId] || l.date > lastContact[l.personId]) lastContact[l.personId] = l.date; });

  const soon = people
    .map((p) => ({ p, d: daysToBirthday(p.birthday) }))
    .filter((x) => x.d !== null && x.d <= 30)
    .sort((a, b) => a.d - b.d);

  const banner = soon.length
    ? `<section class="card" style="background:#fff1c1">🎂 ${soon.map(({ p, d }) => `<b>${esc(p.name)}</b> ${d === 0 ? '오늘 생일!' : `생일 D-${d}`}`).join(' · ')}</section>`
    : '';

  let body;
  if (st.tab === 'log') {
    const shown = logs.filter((l) => !st.who || l.personId === st.who).sort(byDateDesc);
    body = `
    <section class="card">
      <h2>이야기 기록</h2>
      ${people.length ? `<form id="lf" class="stack">
        <div class="grid2"><select name="personId" required>${people.map((p) => `<option value="${p.id}" ${p.id === st.who ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        <input name="date" type="date" value="${todayStr()}" required></div>
        <textarea name="text" rows="3" required placeholder="함께 한 일, 나눈 대화, 고마웠던 순간…"></textarea>
        <div class="pick" id="feel">${FEELS.map((f, i) => `<button type="button" data-f="${f}" class="${i === 0 ? 'on' : ''}">${f}</button>`).join('')}</div>
        <button class="btn full">기록하기 ⭐</button></form>`
        : `<p class="empty">먼저 <b>사람들</b> 탭에서 소중한 사람을 추가해 주세요.</p>`}
    </section>
    <section class="card">
      <div class="between"><h2>지난 이야기</h2>
        <select id="who" style="width:auto"><option value="">모두</option>${people.map((p) => `<option value="${p.id}" ${p.id === st.who ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
      <ul class="list">${shown.map((l) => `<li data-id="${l.id}"><span style="font-size:22px">${l.feel || '😊'}</span>
        <div class="body"><b>${esc(nameOf[l.personId] || '(삭제된 사람)')}</b><div>${escBr(l.text)}</div><div class="meta">${shortDate(l.date)}</div></div>
        <button class="icon-btn" data-act="del">✕</button></li>`).join('') || `<li>${empty('아직 기록이 없어요')}</li>`}</ul>
    </section>`;
  } else {
    body = `
    <section class="card"><details class="adder"><summary>사람 추가</summary>
      <form id="pf" class="stack" style="margin-top:10px">
        <div class="grid2"><input name="name" required maxlength="30" placeholder="이름 / 애칭">
        <select name="group">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <input name="birthday" placeholder="생일 (MM-DD, 예: 03-13)" pattern="\\d{2}-\\d{2}" maxlength="5">
        <input name="likes" maxlength="120" placeholder="좋아하는 것 (선물 아이디어)">
        <textarea name="memo" rows="2" placeholder="기억하고 싶은 것"></textarea>
        <button class="btn full">추가하기 ⭐</button></form></details></section>
    ${Object.entries(GROUPS).map(([g, label]) => {
      const ps = people.filter((p) => p.group === g);
      if (!ps.length) return '';
      return `<section class="card"><h2>${label}</h2><ul class="list">${ps.map((p) => {
        const lc = lastContact[p.id];
        const since = lc ? dayDiff(lc, todayStr()) : null;
        return `<li data-id="${p.id}"><div class="body"><b>${esc(p.name)}</b> ${p.birthday ? `<span class="tag">🎂 ${esc(p.birthday)}</span>` : ''}
          ${p.likes ? `<div class="meta">💝 ${esc(p.likes)}</div>` : ''}${p.memo ? `<div class="meta">📝 ${esc(p.memo)}</div>` : ''}
          <div class="meta">${lc ? `마지막 기록 ${since === 0 ? '오늘' : since + '일 전'}` : '아직 기록 없음'}${since !== null && since >= 30 ? ' · 💌 안부 전해볼까요?' : ''}</div></div>
          <button class="btn small ghost" data-act="see">이야기</button><button class="icon-btn" data-act="delp">✕</button></li>`;
      }).join('')}</ul></section>`;
    }).join('') || `<div class="card">${empty('소중한 사람을 추가해 보세요 💞')}</div>`}`;
  }

  el.innerHTML = pageHead('relation') + banner + seg([['log', '💬 기록'], ['people', '👥 사람들']], st.tab) + body;

  onSeg(el, (k) => { st.tab = k; rerender(); });
  const who = el.querySelector('#who');
  if (who) who.onchange = () => { st.who = who.value; rerender(); };

  const lf = el.querySelector('#lf');
  if (lf) {
    let feel = FEELS[0];
    lf.querySelectorAll('#feel button').forEach((b) => (b.onclick = () => {
      feel = b.dataset.f;
      lf.querySelectorAll('#feel button').forEach((x) => x.classList.toggle('on', x === b));
    }));
    lf.onsubmit = async (e) => {
      e.preventDefault();
      const d = formData(lf);
      await db.put({ type: 'rellog', personId: d.personId, date: d.date, text: d.text.trim(), feel });
      await reward('relation');
      rerender();
    };
  }
  const pf = el.querySelector('#pf');
  if (pf) pf.onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(pf);
    await db.put({ type: 'person', name: d.name.trim(), group: d.group, birthday: d.birthday.trim(), likes: d.likes.trim(), memo: d.memo.trim(), date: todayStr() });
    await reward('relation');
    rerender();
  };
  el.querySelectorAll('[data-act="del"]').forEach((b) => (b.onclick = async () => {
    if (!confirm('이 기록을 지울까요?')) return;
    await db.del(b.closest('li').dataset.id);
    rerender();
  }));
  el.querySelectorAll('[data-act="delp"]').forEach((b) => (b.onclick = async () => {
    if (!confirm('이 사람을 목록에서 지울까요? (함께한 기록은 남아요)')) return;
    await db.del(b.closest('li').dataset.id);
    toast('지웠어요');
    rerender();
  }));
  el.querySelectorAll('[data-act="see"]').forEach((b) => (b.onclick = () => {
    st.who = b.closest('li').dataset.id;
    st.tab = 'log';
    rerender();
  }));
}
