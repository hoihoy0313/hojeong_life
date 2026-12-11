import { db } from '../db.js';
import { todayStr, thisYM, shortDate, prettyDate, esc, escBr, pick, pad } from '../util.js';
import { reward, toast, pageHead, seg, onSeg, formData, empty, byDateDesc } from '../ui.js';

const QUESTIONS = [
  '지금 내가 내려놓아야 할 것은 무엇일까?',
  '오늘 나에게 가장 필요한 메시지는?',
  '내가 진짜 원하는 것은 무엇일까?',
  '두려움이 없다면 나는 무엇을 할까?',
  '지금 이 상황이 나에게 가르쳐주려는 것은?',
  '10년 뒤의 나는 지금의 나에게 뭐라고 말할까?',
  '나는 무엇을 할 때 가장 나다운가?',
  '요즘 반복해서 보이는 신호는 무엇을 뜻할까?',
  '내가 나를 사랑한다면 오늘 어떻게 행동할까?',
  '지금 붙잡고 있는 믿음 중 더 이상 필요 없는 것은?',
  '내 몸이 나에게 하고 싶은 말은?',
  '감사함으로 바라보면 오늘은 어떻게 보일까?',
  '내 삶의 다음 한 걸음은 무엇일까?',
  '나를 힘들게 하는 사람에게서 배울 점은?',
  '내 영혼이 기뻐하는 일은 무엇일까?',
  '지금 나는 무엇을 용서할 준비가 되었을까?',
  '내가 세상에 주고 싶은 선물은?',
  '오늘 나를 위해 할 수 있는 가장 다정한 일은?',
];
const DREAM_KINDS = { dream: '🌙 꿈', sync: '✨ 동시성', intuition: '🔮 직관 메시지' };

const st = { tab: 'med', dreamKind: 'dream' };
const timer = { total: 600, left: 600, running: false, endAt: 0, h: null, finished: false };
const talk = { question: '', msgs: [], who: 'me' };

function bell() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    [528, 792].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = f;
      o.type = 'sine';
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.25 / (i + 1), ac.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 4);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + 4.1);
    });
  } catch { /* 소리 없이 진행 */ }
}

const fmt = (sec) => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

function paintTimer() {
  const t = document.getElementById('med-time');
  const ring = document.getElementById('med-ring');
  if (!t || !ring) return;
  t.textContent = fmt(timer.left);
  ring.style.setProperty('--p', `${((timer.total - timer.left) / timer.total) * 100}%`);
}

export async function render(el) {
  const rerender = () => render(el);
  let body = '';

  if (st.tab === 'med') {
    const meds = (await db.all('meditation')).sort(byDateDesc);
    const monthMin = meds.filter((m) => m.date.startsWith(thisYM())).reduce((a, m) => a + Number(m.minutes || 0), 0);
    const doneMin = Math.max(1, Math.round((timer.total - timer.left) / 60));
    body = `
    <section class="card timer">
      <div class="ring" id="med-ring"><div><div class="time" id="med-time">${fmt(timer.left)}</div></div></div>
      <div class="pick" style="justify-content:center;margin-bottom:10px">${[3, 5, 10, 15, 20, 30].map((m) => `<button type="button" data-min="${m}" class="${timer.total === m * 60 ? 'on' : ''}" ${timer.running ? 'disabled' : ''}>${m}분</button>`).join('')}</div>
      <div class="row" style="justify-content:center">
        <button class="btn lav" id="med-go">${timer.running ? '잠시 멈춤' : timer.left < timer.total ? '이어서' : '명상 시작 🕯️'}</button>
        ${timer.left < timer.total ? '<button class="btn ghost" id="med-reset">처음부터</button>' : ''}
      </div>
      <p class="sub" style="font-size:13px;margin:10px 0 0">이번 달 명상 ${monthMin}분</p>
    </section>
    <section class="card" ${timer.finished ? 'style="box-shadow:0 0 0 3px #c9b6ff"' : ''}>
      <h2>${timer.finished ? '🔔 명상을 마쳤어요. 무엇을 느꼈나요?' : '명상 후 기록'}</h2>
      <form id="mf" class="stack">
        <input name="minutes" type="number" min="1" inputmode="numeric" value="${timer.finished || timer.left < timer.total ? doneMin : ''}" placeholder="명상한 시간 (분)" required>
        <textarea name="body" rows="2" placeholder="몸의 감각 (따뜻함, 무거움, 호흡…)"></textarea>
        <textarea name="thoughts" rows="2" placeholder="떠오른 생각·이미지"></textarea>
        <textarea name="message" rows="2" placeholder="받은 메시지·깨달음"></textarea>
        <button class="btn full lav">명상 기록 ⭐</button>
      </form>
    </section>
    <section class="card"><h2>지난 명상</h2><ul class="list">${meds.slice(0, 20).map((m) => `<li data-id="${m.id}"><span>🕯️</span>
      <div class="body"><b>${m.minutes}분</b> <span class="meta">${shortDate(m.date)}</span>
      ${m.body ? `<div>🫧 ${escBr(m.body)}</div>` : ''}${m.thoughts ? `<div>💭 ${escBr(m.thoughts)}</div>` : ''}${m.message ? `<div>💌 ${escBr(m.message)}</div>` : ''}</div>
      <button class="icon-btn" data-act="del">✕</button></li>`).join('') || `<li>${empty('첫 명상을 시작해 볼까요?')}</li>`}</ul></section>`;
  } else if (st.tab === 'talk') {
    const past = (await db.all('dialogue')).sort(byDateDesc);
    body = `
    <section class="card">
      <h2>상위자아와의 대화</h2>
      <p class="sub" style="font-size:13px;margin-top:-6px">질문을 던지고, 떠오르는 답을 판단 없이 '상위자아' 말풍선에 그대로 적어보세요.</p>
      <div class="qcard" id="qcard">${talk.question ? esc(talk.question) : '🔮 질문 카드를 뽑아보세요'}</div>
      <div class="row" style="margin-bottom:10px"><button class="btn small ghost grow" id="draw">카드 뽑기</button><button class="btn small ghost grow" id="own">내 질문 쓰기</button></div>
      <div class="chat" id="chat">${talk.msgs.map((m) => `<div class="msg ${m.who}"><span class="who">${m.who === 'me' ? '나' : '상위자아'}</span>${escBr(m.text)}</div>`).join('') || '<p class="empty">대화가 여기에 쌓여요</p>'}</div>
      <div class="speaker">${seg([['me', '🙋 나'], ['higher', '✨ 상위자아']], talk.who)}</div>
      <form id="say" class="row"><textarea name="text" rows="2" class="grow" placeholder="${talk.who === 'me' ? '내가 묻고 싶은 것…' : '떠오르는 대로…'}" required></textarea><button class="btn lav">보내기</button></form>
      ${talk.msgs.length ? '<button class="btn full" id="save-talk">대화 저장 ⭐</button>' : ''}
    </section>
    <section class="card"><h2>지난 대화</h2>${past.map((d) => `<details style="border-bottom:1px dashed var(--line);padding:8px 0" data-id="${d.id}">
      <summary style="cursor:pointer"><b>${esc(d.question || '자유 대화')}</b> <span class="sub" style="font-size:12px">${shortDate(d.date)}</span></summary>
      <div class="chat" style="margin-top:8px">${d.msgs.map((m) => `<div class="msg ${m.who}"><span class="who">${m.who === 'me' ? '나' : '상위자아'}</span>${escBr(m.text)}</div>`).join('')}</div>
      <button class="btn small ghost" data-act="deld" style="margin-top:6px">지우기</button></details>`).join('') || empty('저장된 대화가 없어요')}</section>`;
  } else if (st.tab === 'dream') {
    const dreams = (await db.all('dream')).sort(byDateDesc);
    body = `
    <section class="card">
      <div class="pick" id="dk">${Object.entries(DREAM_KINDS).map(([k, v]) => `<button type="button" data-k="${k}" class="${k === st.dreamKind ? 'on' : ''}">${v}</button>`).join('')}</div>
      <form id="df" class="stack" style="margin-top:10px">
        <textarea name="text" rows="3" required placeholder="${st.dreamKind === 'dream' ? '어떤 꿈을 꾸었나요? 장면, 사람, 감정…' : st.dreamKind === 'sync' ? '어떤 우연이 겹쳤나요? (반복되는 숫자, 만난 사람…)' : '어떤 직감이나 메시지가 왔나요?'}"></textarea>
        <input name="meaning" maxlength="150" placeholder="내가 느낀 의미 (선택)">
        <input name="date" type="date" value="${todayStr()}" required>
        <button class="btn full lav">기록 ⭐</button>
      </form>
    </section>
    <section class="card"><h2>기록 모음</h2><ul class="list">${dreams.map((d) => `<li data-id="${d.id}"><span>${DREAM_KINDS[d.kind].split(' ')[0]}</span>
      <div class="body">${escBr(d.text)}${d.meaning ? `<div class="meta">💭 ${esc(d.meaning)}</div>` : ''}<div class="meta">${shortDate(d.date)}${d.realized ? ` · 🌟 실현됨 (${shortDate(d.realized)})` : ''}</div></div>
      <div class="row"><button class="btn small ${d.realized ? 'ghost' : 'lav'}" data-act="real">${d.realized ? '취소' : '실현됨'}</button><button class="icon-btn" data-act="del">✕</button></div></li>`).join('') || `<li>${empty('아직 기록이 없어요')}</li>`}</ul></section>`;
  } else {
    const t = todayStr();
    const days = (await db.all('spiritday')).sort(byDateDesc);
    const cur = days.find((d) => d.date === t) || {};
    body = `
    <section class="card">
      <h2>☀️ 아침 의도</h2>
      <form id="sd" class="stack">
        <textarea name="intention" rows="2" placeholder="오늘 나는 어떤 에너지로 살고 싶나요?">${esc(cur.intention)}</textarea>
        <h2 style="margin-top:14px">🌙 저녁 회고</h2>
        <textarea name="reflection" rows="3" placeholder="의도대로 살았나요? 오늘 배운 것, 놓아줄 것은?">${esc(cur.reflection)}</textarea>
        <button class="btn full lav">${cur.id ? '수정하기' : '저장 ⭐'}</button>
      </form>
    </section>
    <section class="card"><h2>지난 날들</h2><ul class="list">${days.filter((d) => d.date !== t).slice(0, 14).map((d) => `<li><div class="body"><b>${prettyDate(d.date)}</b>
      ${d.intention ? `<div>☀️ ${escBr(d.intention)}</div>` : ''}${d.reflection ? `<div>🌙 ${escBr(d.reflection)}</div>` : ''}</div></li>`).join('') || `<li>${empty('지난 기록이 여기에 보여요')}</li>`}</ul></section>`;
  }

  el.innerHTML = pageHead('spirit') + `<div id="spirit-tabs">${seg([['med', '🕯️ 명상'], ['talk', '💬 대화'], ['dream', '🌙 꿈·신호'], ['day', '☀️ 의도·회고']], st.tab)}</div>` + body;

  el.querySelectorAll('#spirit-tabs [data-seg]').forEach((b) => (b.onclick = () => { st.tab = b.dataset.seg; rerender(); }));
  const delBtns = (sel, msg) => el.querySelectorAll(sel).forEach((b) => (b.onclick = async () => {
    if (!confirm(msg)) return;
    await db.del(b.closest('[data-id]').dataset.id);
    rerender();
  }));

  if (st.tab === 'med') {
    paintTimer();
    el.querySelectorAll('[data-min]').forEach((b) => (b.onclick = () => {
      timer.total = timer.left = Number(b.dataset.min) * 60;
      timer.finished = false;
      rerender();
    }));
    el.querySelector('#med-go').onclick = () => {
      if (timer.running) {
        clearInterval(timer.h);
        timer.running = false;
        timer.left = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
      } else {
        timer.finished = false;
        timer.running = true;
        timer.endAt = Date.now() + timer.left * 1000;
        timer.h = setInterval(() => {
          timer.left = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
          paintTimer();
          if (timer.left === 0) {
            clearInterval(timer.h);
            timer.running = false;
            timer.finished = true;
            bell();
            if (el.isConnected && el.className.includes('page-spirit') && st.tab === 'med') rerender();
            else toast('🔔 명상 시간이 끝났어요');
          }
        }, 250);
      }
      rerender();
    };
    const reset = el.querySelector('#med-reset');
    if (reset) reset.onclick = () => {
      clearInterval(timer.h);
      Object.assign(timer, { left: timer.total, running: false, finished: false });
      rerender();
    };
    el.querySelector('#mf').onsubmit = async (e) => {
      e.preventDefault();
      const d = formData(e.target);
      await db.put({ type: 'meditation', date: todayStr(), minutes: Number(d.minutes), body: d.body.trim(), thoughts: d.thoughts.trim(), message: d.message.trim() });
      clearInterval(timer.h);
      Object.assign(timer, { left: timer.total, running: false, finished: false });
      await reward('spirit');
      rerender();
    };
    delBtns('[data-act="del"]', '이 명상 기록을 지울까요?');
  }

  if (st.tab === 'talk') {
    el.querySelectorAll('.speaker [data-seg]').forEach((b) => (b.onclick = () => { talk.who = b.dataset.seg; rerender(); }));
    el.querySelector('#draw').onclick = () => {
      let q;
      do q = pick(QUESTIONS); while (q === talk.question && QUESTIONS.length > 1);
      talk.question = q;
      rerender();
    };
    el.querySelector('#own').onclick = () => {
      const q = prompt('상위자아에게 묻고 싶은 질문', talk.question);
      if (q !== null) { talk.question = q.trim().slice(0, 120); rerender(); }
    };
    const say = el.querySelector('#say');
    say.onsubmit = (e) => {
      e.preventDefault();
      const text = say.text.value.trim();
      if (!text) return;
      talk.msgs.push({ who: talk.who, text });
      talk.who = talk.who === 'me' ? 'higher' : 'me'; // 번갈아 쓰기
      rerender();
      setTimeout(() => {
        const c = document.getElementById('chat');
        if (c) c.scrollTop = c.scrollHeight;
        document.querySelector('#say textarea')?.focus();
      });
    };
    say.text.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) say.requestSubmit(); };
    const save = el.querySelector('#save-talk');
    if (save) save.onclick = async () => {
      await db.put({ type: 'dialogue', date: todayStr(), question: talk.question, msgs: talk.msgs });
      Object.assign(talk, { question: '', msgs: [], who: 'me' });
      await reward('spirit');
      rerender();
    };
    delBtns('[data-act="deld"]', '이 대화를 지울까요?');
  }

  if (st.tab === 'dream') {
    el.querySelectorAll('#dk button').forEach((b) => (b.onclick = () => { st.dreamKind = b.dataset.k; rerender(); }));
    el.querySelector('#df').onsubmit = async (e) => {
      e.preventDefault();
      const d = formData(e.target);
      await db.put({ type: 'dream', kind: st.dreamKind, text: d.text.trim(), meaning: d.meaning.trim(), date: d.date, realized: null });
      await reward('spirit');
      rerender();
    };
    el.querySelectorAll('[data-act="real"]').forEach((b) => (b.onclick = async () => {
      const rec = await db.get(b.closest('li').dataset.id);
      rec.realized = rec.realized ? null : todayStr();
      await db.put(rec);
      if (rec.realized) toast('🌟 신호가 현실이 되었네요!', true);
      rerender();
    }));
    delBtns('[data-act="del"]', '지울까요?');
  }

  if (st.tab === 'day') {
    el.querySelector('#sd').onsubmit = async (e) => {
      e.preventDefault();
      const d = formData(e.target);
      if (!d.intention.trim() && !d.reflection.trim()) return toast('의도나 회고를 적어주세요 ☀️');
      const id = 'spiritday-' + todayStr();
      const old = await db.get(id);
      await db.put({ ...(old || {}), id, type: 'spiritday', date: todayStr(), intention: d.intention.trim(), reflection: d.reflection.trim() });
      if (old) toast('수정했어요');
      else await reward('spirit');
      rerender();
    };
  }
}
