import { AREA_KEYS } from './rewards.js';
import { refreshStars } from './ui.js';

const TOP_PAGES = ['today', 'areas', 'pet', 'review', 'settings'];
const view = document.getElementById('view');
let renderToken = 0;

async function route() {
  const [name = 'today', arg] = location.hash.replace(/^#\/?/, '').split('/');
  let modPath;
  if (name === 'area' && AREA_KEYS.includes(arg)) modPath = `./pages/${arg}.js`;
  else if (TOP_PAGES.includes(name)) modPath = `./pages/${name}.js`;
  else {
    location.hash = '#/today';
    return;
  }

  const token = ++renderToken;
  const mod = await import(modPath);
  if (token !== renderToken) return; // 그 사이 다른 화면으로 이동함

  const navKey = name === 'area' ? 'areas' : name;
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.nav === navKey));
  view.className = `view page-${name === 'area' ? arg : name}`;
  view.innerHTML = '';
  window.scrollTo(0, 0);
  try {
    await mod.render(view, arg);
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="card empty">앗, 화면을 그리다 문제가 생겼어요 🥲<br><small>${String(err.message || err)}</small></div>`;
  }
  refreshStars();
}

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('서비스워커 등록 실패', e));
}
