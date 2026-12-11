import { earn, getState, AREAS, AREA_KEYS, STAGES } from './rewards.js';
import { esc, todayStr, pad, ymLabel, josa } from './util.js';

export function toast(msg, big = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (big ? ' big' : '');
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.className = ''), big ? 3400 : 2300);
}

export async function refreshStars() {
  const s = await getState();
  const el = document.getElementById('star-count');
  if (el) el.textContent = s.stars;
}

/** 기록 저장 직후 호출 → 별 지급 + 알림 */
export async function reward(area) {
  const r = await earn(area);
  let msg;
  if (r.grew) {
    msg = `🎉 ${josa(r.petName, '이', '가')} '${STAGES[r.stage].name}'(으)로 자랐어요!`;
  } else if (r.gained) {
    msg = `+${r.gained} ⭐ 기록 완료!` + (r.firstInArea ? ` 오늘 첫 ${AREAS[area].name} 보너스` : '');
  } else {
    msg = '저장했어요 💾 (오늘 별은 다 모았어요!)';
  }
  if (r.usedShield) msg += ` · 🛡️ 보호권으로 ${r.streak}일 연속 유지`;
  toast(msg, r.grew);
  const badge = document.querySelector('.star-badge');
  badge?.classList.remove('pop');
  void badge?.offsetWidth;
  badge?.classList.add('pop');
  refreshStars();
  return r;
}

export const formData = (form) => Object.fromEntries(new FormData(form));

export function pageHead(area, sub) {
  const a = AREAS[area];
  return `<div class="page-head" style="--accent:${a.color}">
    <a href="#/areas" class="back" aria-label="기록 목록으로">‹</a>
    <div><h1>${a.emoji} ${a.name}</h1><p>${sub || a.desc}</p></div>
  </div>`;
}

export function seg(list, current) {
  return `<div class="seg">${list
    .map(([k, l]) => `<button type="button" data-seg="${k}" class="${k === current ? 'on' : ''}">${l}</button>`)
    .join('')}</div>`;
}
/** seg 버튼 클릭 연결 */
export function onSeg(el, cb) {
  el.querySelectorAll('[data-seg]').forEach((b) => (b.onclick = () => cb(b.dataset.seg)));
}

export function monthNav(ym) {
  return `<div class="month-nav"><button type="button" data-mnav="-1" aria-label="이전 달">‹</button><b>${ymLabel(ym)}</b><button type="button" data-mnav="1" aria-label="다음 달">›</button></div>`;
}
export function onMonthNav(el, cb) {
  el.querySelectorAll('[data-mnav]').forEach((b) => (b.onclick = () => cb(Number(b.dataset.mnav))));
}

/** 먼슬리 달력. cellFn(dateStr) → 칸 안에 넣을 HTML */
export function calendar(ym, cellFn, selected) {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const t = todayStr();
  let html = '<div class="cal">' + [...'일월화수목금토'].map((d) => `<div class="cal-h">${d}</div>`).join('');
  for (let i = 0; i < first; i++) html += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const ds = `${ym}-${pad(d)}`;
    const cls = ['cal-d', ds === t && 'is-today', ds === selected && 'is-sel'].filter(Boolean).join(' ');
    html += `<button type="button" class="${cls}" data-date="${ds}"><span class="cal-n">${d}</span><span class="cal-c">${cellFn(ds) || ''}</span></button>`;
  }
  return html + '</div>';
}
export function onCalendar(el, cb) {
  el.querySelectorAll('.cal-d').forEach((b) => (b.onclick = () => cb(b.dataset.date)));
}

/** 8개 영역 레이더 차트 */
export function radar(stats) {
  const cx = 130, cy = 120, r = 78;
  const max = Math.max(5, ...AREA_KEYS.map((k) => stats[k] || 0));
  const pt = (i, v) => {
    const a = (Math.PI * 2 * i) / AREA_KEYS.length - Math.PI / 2;
    return [cx + Math.cos(a) * r * v, cy + Math.sin(a) * r * v];
  };
  const ring = (v) => AREA_KEYS.map((_, i) => pt(i, v).join(',')).join(' ');
  const poly = AREA_KEYS.map((k, i) => pt(i, Math.max(0.06, (stats[k] || 0) / max)).join(',')).join(' ');
  const labels = AREA_KEYS.map((k, i) => {
    const [x, y] = pt(i, 1.22);
    return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="12">${AREAS[k].emoji}<tspan font-size="10" fill="#9a8a92"> ${stats[k] || 0}</tspan></text>`;
  }).join('');
  return `<svg viewBox="0 0 260 240" class="radar" role="img" aria-label="영역별 기록 균형">
    ${[0.33, 0.66, 1].map((v) => `<polygon points="${ring(v)}" fill="none" stroke="#eadfe3" stroke-width="1"/>`).join('')}
    <polygon points="${poly}" fill="rgba(255,143,171,.35)" stroke="#ff8fab" stroke-width="2" stroke-linejoin="round"/>
    ${labels}
  </svg>`;
}

/** 이미지를 줄여서 dataURL로 (기기 저장 공간 절약) */
export async function imageToDataURL(file, max = 900) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error('이미지를 읽을 수 없어요'));
      img.src = url;
    });
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * sc);
    c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const empty = (msg) => `<p class="empty">${esc(msg)}</p>`;

/** 날짜 내림차순 정렬 */
export const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt;
