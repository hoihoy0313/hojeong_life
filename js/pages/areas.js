import { db } from '../db.js';
import { AREAS, AREA_KEYS } from '../rewards.js';

export async function render(el) {
  const all = await db.all();
  const count = (k) => all.filter((r) => AREAS[k].types.includes(r.type)).length;
  el.innerHTML = `
  <h1 style="font-size:30px;margin:4px 4px 12px">📒 나의 기록장</h1>
  <div class="area-grid">
    ${AREA_KEYS.map((k) => `<a href="#/area/${k}" class="area-card" style="--c:${AREAS[k].color}">
      <span class="em">${AREAS[k].emoji}</span><h3>${AREAS[k].name}</h3><p>${AREAS[k].desc}</p>
      <span class="cnt">기록 ${count(k)}개</span></a>`).join('')}
  </div>`;
}
