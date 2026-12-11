import { db } from '../db.js';
import { todayStr, thisYM, shiftMonth, prettyDate, esc, escBr } from '../util.js';
import { reward, toast, pageHead, monthNav, onMonthNav, calendar, onCalendar, empty } from '../ui.js';
import { MOODS, MOOD_NAMES } from './today.js';

const FEELINGS = ['기쁨', '설렘', '평온', '뿌듯', '감사', '지침', '불안', '서운', '짜증', '외로움', '슬픔', '무기력'];
const st = { ym: thisYM(), sel: todayStr() };

export async function render(el) {
  const [checkins, logs] = await Promise.all([db.all('checkin'), db.all('mindlog')]);
  const rerender = () => render(el);
  const mc = checkins.filter((c) => c.date.startsWith(st.ym));
  const avg = (k) => {
    const v = mc.map((c) => Number(c[k])).filter(Boolean);
    return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '-';
  };
  const dist = MOODS.map((_, i) => mc.filter((c) => c.mood === i + 1).length);
  const dc = checkins.find((c) => c.date === st.sel);
  const dl = logs.filter((l) => l.date === st.sel).sort((a, b) => b.createdAt - a.createdAt);
  const picked = new Set();

  el.innerHTML = `${pageHead('mind')}
  <section class="card">
    ${monthNav(st.ym)}
    ${calendar(st.ym, (ds) => {
      const c = checkins.find((x) => x.date === ds);
      const l = logs.some((x) => x.date === ds);
      if (!c && !l) return '';
      return `${c?.mood ? MOODS[c.mood - 1] : '📝'}${c?.energy ? `<small>⚡${c.energy}</small>` : ''}`;
    }, st.sel)}
    <div class="between" style="margin-top:12px;text-align:center">
      ${MOODS.map((m, i) => `<div><div style="font-size:22px">${m}</div><small class="sub">${dist[i]}일</small></div>`).join('')}
    </div>
    <p class="sub" style="text-align:center;font-size:13px;margin:8px 0 0">평균 기분 ${avg('mood')} · 평균 에너지 ${avg('energy')} (5점 만점)</p>
  </section>

  <section class="card">
    <h2>${prettyDate(st.sel)}</h2>
    ${dc ? `<p style="margin:0 0 6px">${dc.mood ? `${MOODS[dc.mood - 1]} ${MOOD_NAMES[dc.mood - 1]}` : ''} ${dc.energy ? `· ⚡${dc.energy}` : ''}</p>${dc.note ? `<p class="bubble" style="background:#fff7f9">${escBr(dc.note)}</p>` : ''}`
      : `<p class="sub" style="font-size:13px">체크인 기록이 없어요. 기분·에너지는 <a href="#/today" style="color:#e07a98">오늘 화면</a>에서 기록해요.</p>`}
    <ul class="list">${dl.map((l) => `<li data-id="${l.id}"><div class="body">
      ${l.feelings?.length ? l.feelings.map((f) => `<span class="tag" style="background:#e6dcff">${esc(f)}</span>`).join('') : ''}
      ${l.cause ? `<p style="margin:4px 0"><b>왜?</b> ${escBr(l.cause)}</p>` : ''}
      ${l.gratitude?.filter(Boolean).length ? `<p style="margin:4px 0"><b>감사</b><br>${l.gratitude.filter(Boolean).map((g) => '🌼 ' + esc(g)).join('<br>')}</p>` : ''}
      ${l.self ? `<p style="margin:4px 0"><b>나에게</b> ${escBr(l.self)}</p>` : ''}
      </div><button class="icon-btn" data-act="del">✕</button></li>`).join('')}</ul>
  </section>

  <section class="card">
    <h2>마음 기록</h2>
    <form id="mf" class="stack">
      <label class="lbl">지금 느끼는 감정 (여러 개 가능)</label>
      <div class="pick" id="feel">${FEELINGS.map((f) => `<button type="button" data-f="${f}">${f}</button>`).join('')}</div>
      <textarea name="cause" rows="2" placeholder="이 감정은 어디서 왔을까?"></textarea>
      <label class="lbl">오늘 감사한 3가지</label>
      <input name="g1" placeholder="1." maxlength="100"><input name="g2" placeholder="2." maxlength="100"><input name="g3" placeholder="3." maxlength="100">
      <textarea name="self" rows="2" placeholder="나에게 해주고 싶은 말"></textarea>
      <button class="btn full lav">${st.sel === todayStr() ? '오늘' : prettyDate(st.sel)}의 마음 저장 ⭐</button>
    </form>
  </section>`;

  onMonthNav(el, (d) => { st.ym = shiftMonth(st.ym, d); rerender(); });
  onCalendar(el, (ds) => { st.sel = ds; rerender(); });
  el.querySelectorAll('#feel button').forEach((b) => (b.onclick = () => {
    const f = b.dataset.f;
    picked.has(f) ? picked.delete(f) : picked.add(f);
    b.classList.toggle('on', picked.has(f));
  }));
  el.querySelector('#mf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const rec = {
      type: 'mindlog', date: st.sel, feelings: [...picked], cause: f.cause.value.trim(),
      gratitude: [f.g1.value.trim(), f.g2.value.trim(), f.g3.value.trim()], self: f.self.value.trim(),
    };
    if (!rec.feelings.length && !rec.cause && !rec.gratitude.some(Boolean) && !rec.self) return toast('한 가지라도 적어주세요 🌷');
    await db.put(rec);
    await reward('mind');
    rerender();
  };
  el.querySelectorAll('[data-act="del"]').forEach((b) => (b.onclick = async () => {
    if (!confirm('지울까요?')) return;
    await db.del(b.closest('li').dataset.id);
    rerender();
  }));
}
