import { db } from '../db.js';
import { todayStr, thisYM, shiftMonth, shortDate, esc, won, pad } from '../util.js';
import { reward, toast, pageHead, monthNav, onMonthNav, formData, empty, byDateDesc } from '../ui.js';

const KINDS = {
  income:  { name: '수입', emoji: '💵', color: '#d4f4e8', cats: ['월급', '부수입', '용돈', '이자·배당', '기타'] },
  expense: { name: '지출', emoji: '🧾', color: '#ffd6e0', cats: ['식비', '카페·간식', '생활', '교통', '쇼핑', '의료·건강', '문화·여가', '자기계발', '경조사·선물', '고정지출', '기타'] },
  saving:  { name: '저축', emoji: '🐷', color: '#d6ecff', cats: ['적금', '비상금', '청약', '기타'] },
  invest:  { name: '투자', emoji: '📈', color: '#fff1c1', cats: ['주식', 'ETF', '연금', '기타'] },
};
const st = { ym: thisYM(), kind: 'expense' };

export async function render(el) {
  const all = await db.all('finance');
  const month = all.filter((x) => x.date.startsWith(st.ym)).sort(byDateDesc);
  const budget = Number(await db.getKV('budget', 0));
  const rerender = () => render(el);

  const sum = (k) => month.filter((x) => x.kind === k).reduce((a, x) => a + Number(x.amount), 0);
  const totals = Object.fromEntries(Object.keys(KINDS).map((k) => [k, sum(k)]));
  const left = totals.income - totals.expense - totals.saving - totals.invest;

  // 지출 카테고리 통계
  const byCat = {};
  month.filter((x) => x.kind === 'expense').forEach((x) => (byCat[x.cat] = (byCat[x.cat] || 0) + Number(x.amount)));
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const maxCat = cats[0]?.[1] || 1;
  const emotional = month.filter((x) => x.kind === 'expense' && x.emotional).reduce((a, x) => a + Number(x.amount), 0);

  // 무지출 데이: 이번 달 오늘까지 지출 없는 날
  const t = todayStr();
  const [y, m] = st.ym.split('-').map(Number);
  const lastDay = st.ym === thisYM() ? Number(t.slice(8)) : st.ym < thisYM() ? new Date(y, m, 0).getDate() : 0;
  const spentDays = new Set(month.filter((x) => x.kind === 'expense').map((x) => x.date));
  let noSpend = 0;
  for (let d = 1; d <= lastDay; d++) if (!spentDays.has(`${st.ym}-${pad(d)}`)) noSpend++;

  const bPct = budget ? Math.round((totals.expense / budget) * 100) : 0;
  const k = KINDS[st.kind];

  el.innerHTML = `${pageHead('finance')}
  <section class="card">
    ${monthNav(st.ym)}
    <div class="money-sum">
      ${Object.entries(KINDS).map(([key, v]) => `<div style="background:${v.color}"><small>${v.emoji} ${v.name}</small><b>${won(totals[key])}</b></div>`).join('')}
    </div>
    <p class="between" style="margin:12px 0 0"><span>남은 돈</span><b class="${left >= 0 ? 'plus' : 'minus'}">${won(left)}</b></p>
  </section>

  <section class="card">
    <h2>기록하기</h2>
    <div class="pick" id="kinds">${Object.entries(KINDS).map(([key, v]) => `<button type="button" data-k="${key}" class="${key === st.kind ? 'on' : ''}">${v.emoji} ${v.name}</button>`).join('')}</div>
    <form id="ff" class="stack" style="margin-top:10px">
      <div class="grid2">
        <input name="amount" type="number" min="1" step="1" inputmode="numeric" required placeholder="금액 (원)">
        <select name="cat">${k.cats.map((c) => `<option>${c}</option>`).join('')}</select>
      </div>
      <div class="grid2">
        <input name="memo" maxlength="80" placeholder="메모 (어디서, 무엇을)">
        <input name="date" type="date" value="${st.ym === thisYM() ? t : st.ym + '-01'}" required>
      </div>
      ${st.kind === 'expense' ? `<label class="row" style="font-size:14px"><input type="checkbox" name="emotional"> 기분 따라 쓴 감정소비였어요 🥲</label>` : ''}
      <button class="btn full">저장 ⭐</button>
    </form>
  </section>

  <section class="card">
    <h2>📊 이번 달 통계</h2>
    <div class="between"><span>월 예산</span>
      <form id="bf" class="row" style="width:60%"><input name="budget" type="number" min="0" inputmode="numeric" value="${budget || ''}" placeholder="예산 설정"><button class="btn small">저장</button></form>
    </div>
    ${budget ? `<div class="progress ${bPct > 100 ? 'over' : ''}" style="height:12px"><i style="width:${Math.min(100, bPct)}%"></i></div>
      <p class="sub" style="font-size:13px;margin:4px 0 0">예산의 ${bPct}% 사용 · ${bPct > 100 ? `${won(totals.expense - budget)} 초과` : `${won(budget - totals.expense)} 남음`}</p>` : ''}
    <div class="grid2" style="margin-top:12px">
      <div class="card soft" style="margin:0;text-align:center"><small>🌿 무지출 데이</small><div class="big-num">${noSpend}일</div></div>
      <div class="card soft" style="margin:0;text-align:center"><small>🥲 감정소비</small><div class="big-num" style="font-size:24px">${won(emotional)}</div></div>
    </div>
    <h3 style="margin-top:14px">지출 카테고리</h3>
    ${cats.map(([c, v]) => `<div class="bar-row"><span>${esc(c)}</span><div class="progress"><i style="width:${(v / maxCat) * 100}%"></i></div><span>${won(v)}</span></div>`).join('') || empty('이번 달 지출 기록이 없어요')}
  </section>

  <section class="card">
    <h2>내역</h2>
    <ul class="list">${month.map((x) => {
      const kv = KINDS[x.kind];
      const sign = x.kind === 'income' ? '+' : '-';
      return `<li data-id="${x.id}"><span style="font-size:22px">${kv.emoji}</span>
        <div class="body"><b>${esc(x.cat)}</b> ${x.emotional ? '🥲' : ''}<div class="meta">${shortDate(x.date)} · ${esc(x.memo || kv.name)}</div></div>
        <b class="${x.kind === 'income' ? 'plus' : 'minus'}">${sign}${won(x.amount)}</b>
        <button class="icon-btn" data-act="del" aria-label="삭제">✕</button></li>`;
    }).join('') || `<li>${empty('이번 달 내역이 없어요')}</li>`}</ul>
  </section>`;

  onMonthNav(el, (d) => { st.ym = shiftMonth(st.ym, d); rerender(); });
  el.querySelectorAll('#kinds button').forEach((b) => (b.onclick = () => { st.kind = b.dataset.k; rerender(); }));

  el.querySelector('#ff').onsubmit = async (e) => {
    e.preventDefault();
    const d = formData(e.target);
    await db.put({
      type: 'finance', kind: st.kind, amount: Math.round(Number(d.amount)), cat: d.cat,
      memo: d.memo.trim(), date: d.date, emotional: !!d.emotional,
    });
    st.ym = d.date.slice(0, 7);
    await reward('finance');
    rerender();
  };
  el.querySelector('#bf').onsubmit = async (e) => {
    e.preventDefault();
    await db.setKV('budget', Number(e.target.budget.value) || 0);
    toast('예산을 저장했어요');
    rerender();
  };
  el.querySelectorAll('li[data-id] [data-act="del"]').forEach((b) => (b.onclick = async () => {
    if (!confirm('이 내역을 지울까요?')) return;
    await db.del(b.closest('li').dataset.id);
    rerender();
  }));
}
