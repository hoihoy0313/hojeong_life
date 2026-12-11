import { todayStr, esc, josa } from '../util.js';
import { toast, seg, onSeg, radar, refreshStars } from '../ui.js';
import { getState, saveState, STAGES, stageOf } from '../rewards.js';
import { petSVG, ITEMS, SLOTS } from '../petart.js';

const st = { tab: 'friend', slot: '', preview: null };

export async function render(el) {
  const s = await getState();
  const rerender = () => render(el);
  const stage = stageOf(s.xp);
  const next = STAGES[stage + 1];
  const pct = next ? Math.round(((s.xp - STAGES[stage].min) / (next.min - STAGES[stage].min)) * 100) : 100;
  const happy = s.today.date === todayStr();

  const top = `<section class="card pet-stage">
    ${petSVG({ xp: s.xp, equipped: s.equipped, happy, size: 230, preview: st.tab === 'shop' ? st.preview : null })}
    <div class="pet-name">${esc(s.petName)} <small style="font-size:16px;color:#9a8a92">· ${STAGES[stage].name}</small></div>
    ${next ? `<div class="progress" style="max-width:260px;margin:6px auto"><i style="width:${pct}%"></i></div>
      <p class="sub" style="font-size:13px;margin:0">기록 ${next.min - s.xp}개 더 하면 '${next.name}'(으)로 자라요</p>`
      : '<p class="sub" style="font-size:13px;margin:4px 0 0">다 자랐어요! 앞으로도 함께해요 💗</p>'}
  </section>`;

  let body;
  if (st.tab === 'friend') {
    body = `
    <section class="card">
      <div class="stat-row"><span>⭐ 별 ${s.stars}</span><span>🔥 ${s.streak}일 연속</span><span>🏅 최고 ${s.best}일</span><span>🛡️ 보호권 ${s.shields}/2</span></div>
      <p class="sub" style="font-size:12px;text-align:center;margin:6px 0 0">7일 연속 기록하면 보호권을 받아요. 하루 빠져도 보호권이 연속 기록을 지켜줘요.</p>
    </section>
    <section class="card">
      <h2>나의 균형 레이더</h2>
      ${radar(s.stats)}
      <p class="sub" style="font-size:12px;text-align:center;margin:0">${josa(s.petName, '은', '는')} 여러 영역을 고르게 기록할 때 가장 행복해요.</p>
    </section>
    <section class="card">
      <h2>별 모으는 법</h2>
      <ul style="margin:0;padding-left:18px;font-size:14px">
        <li>기록 1개마다 ⭐5</li>
        <li>그날 각 영역의 첫 기록은 보너스 ⭐5</li>
        <li>하루 최대 ⭐60 (많이보다 고르게!)</li>
      </ul>
    </section>`;
  } else {
    const items = ITEMS.filter((i) => !st.slot || i.slot === st.slot);
    body = `
    <div class="pick" style="margin-bottom:12px" id="slots">
      <button type="button" data-slot="" class="${!st.slot ? 'on' : ''}">전체</button>
      ${Object.entries(SLOTS).map(([k, v]) => `<button type="button" data-slot="${k}" class="${st.slot === k ? 'on' : ''}">${v}</button>`).join('')}
    </div>
    <div class="shop-grid">${items.map((it) => {
      const owned = s.owned.includes(it.id);
      const worn = s.equipped[it.slot] === it.id;
      return `<div class="shop-item ${worn ? 'worn' : ''}" data-id="${it.id}">
        <div data-act="preview" style="cursor:pointer">${petSVG({ xp: 100, equipped: {}, preview: it.id, size: 90 })}</div>
        <p><b>${it.name}</b></p>
        ${owned
          ? `<button class="btn small ${worn ? 'ghost' : 'mint'}" data-act="wear" style="width:100%">${worn ? '벗기' : '입히기'}</button>`
          : `<button class="btn small" data-act="buy" style="width:100%" ${s.stars < it.price ? 'disabled' : ''}>⭐ ${it.price}</button>`}
      </div>`;
    }).join('')}</div>
    <p class="sub" style="font-size:12px;text-align:center">그림을 누르면 위에서 미리 입혀볼 수 있어요.</p>`;
  }

  el.innerHTML = top + seg([['friend', '🐹 내 친구'], ['shop', '🛍️ 상점·옷장']], st.tab) + body;

  onSeg(el, (k) => { st.tab = k; st.preview = null; rerender(); });
  el.querySelectorAll('#slots [data-slot]').forEach((b) => (b.onclick = () => { st.slot = b.dataset.slot; rerender(); }));
  el.querySelectorAll('.shop-item').forEach((card) => {
    const it = ITEMS.find((i) => i.id === card.dataset.id);
    card.querySelector('[data-act="preview"]').onclick = () => {
      st.preview = st.preview === it.id ? null : it.id;
      rerender();
    };
    const buy = card.querySelector('[data-act="buy"]');
    if (buy) buy.onclick = async () => {
      const cur = await getState();
      if (cur.stars < it.price) return toast('별이 조금 모자라요. 기록하고 모아볼까요? ⭐');
      if (!confirm(`⭐${it.price}로 '${it.name}'을(를) 살까요?`)) return;
      cur.stars -= it.price;
      cur.owned.push(it.id);
      cur.equipped[it.slot] = it.id;
      await saveState(cur);
      st.preview = null;
      toast(`🎁 ${it.name}을(를) 샀어요! 바로 입혀줬어요`, true);
      refreshStars();
      rerender();
    };
    const wear = card.querySelector('[data-act="wear"]');
    if (wear) wear.onclick = async () => {
      const cur = await getState();
      if (cur.equipped[it.slot] === it.id) delete cur.equipped[it.slot];
      else cur.equipped[it.slot] = it.id;
      await saveState(cur);
      st.preview = null;
      rerender();
    };
  });
}
