export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const pad = (n) => String(n).padStart(2, '0');
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => toDateStr(new Date());
export const ymOf = (ds) => ds.slice(0, 7);
export const thisYM = () => ymOf(todayStr());

export const parseDate = (ds) => {
  const [y, m, d] = ds.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** a에서 b까지 며칠 (b가 뒤면 양수) */
export const dayDiff = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);

export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const ymLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${y}년 ${m}월`;
};
export const prettyDate = (ds) => {
  const d = parseDate(ds);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
};
export const shortDate = (ds) => {
  const d = parseDate(ds);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** 줄바꿈을 살린 안전한 텍스트 */
export const escBr = (s) => esc(s).replace(/\n/g, '<br>');

export const won = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';

/** 받침에 따라 조사 선택: josa('몽글이','이','가') → '몽글이가' */
export const josa = (word, withBatchim, without) => {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + without;
  return word + ((c - 0xac00) % 28 ? withBatchim : without);
};

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
