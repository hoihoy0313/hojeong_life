import { db } from '../db.js';
import { todayStr, esc } from '../util.js';
import { toast, refreshStars } from '../ui.js';
import { getState, saveState } from '../rewards.js';

export async function render(el) {
  const s = await getState();
  const count = (await db.all()).length;

  el.innerHTML = `
  <h1 style="font-size:30px;margin:4px 4px 12px">⚙️ 설정</h1>
  <section class="card">
    <h2>내 친구 이름</h2>
    <form id="nf" class="row"><input name="name" class="grow" maxlength="12" required value="${esc(s.petName)}"><button class="btn">바꾸기</button></form>
  </section>

  <section class="card">
    <h2>💾 백업</h2>
    <p class="sub" style="font-size:13px;margin-top:-4px">모든 기록(${count}개)은 이 기기의 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 기기를 바꾸면 사라지니, 가끔 백업 파일을 저장해 두세요.</p>
    <button class="btn full mint" id="export">백업 파일 저장하기</button>
    <label class="btn full ghost" style="cursor:pointer">백업 파일로 복원하기<input type="file" id="import" accept=".json,application/json" hidden></label>
  </section>

  <section class="card">
    <h2>📱 앱처럼 설치하기</h2>
    <ul style="margin:0;padding-left:18px;font-size:14px">
      <li>PC 크롬·엣지: 주소창 오른쪽의 설치 아이콘 클릭</li>
      <li>안드로이드: 메뉴 ⋮ → 홈 화면에 추가</li>
      <li>아이폰 사파리: 공유 버튼 → 홈 화면에 추가</li>
    </ul>
  </section>

  <section class="card">
    <h2>🧹 초기화</h2>
    <button class="btn full" style="background:#e0607e" id="wipe">모든 기록과 친구 지우기</button>
  </section>`;

  el.querySelector('#nf').onsubmit = async (e) => {
    e.preventDefault();
    const cur = await getState();
    cur.petName = e.target.name.value.trim() || '몽글이';
    await saveState(cur);
    toast('이름을 바꿨어요 💗');
  };

  el.querySelector('#export').onclick = async () => {
    const data = await db.exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `호정탐구생활-백업-${todayStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('백업 파일을 저장했어요');
  };

  el.querySelector('#import').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm(`백업(${data.exportedAt?.slice(0, 10) || '날짜 모름'}, 기록 ${data.records?.length ?? 0}개)으로 복원할까요?\n지금 기기의 기록은 백업 내용으로 바뀌어요.`)) return;
      await db.importAll(data);
      toast('복원했어요!', true);
      refreshStars();
      render(el);
    } catch (err) {
      toast('복원 실패: ' + (err.message || '파일을 읽을 수 없어요'));
    } finally {
      e.target.value = '';
    }
  };

  el.querySelector('#wipe').onclick = async () => {
    if (!confirm('정말 모든 기록과 친구를 지울까요? 되돌릴 수 없어요.')) return;
    if (!confirm('마지막 확인: 백업은 해 두셨나요? 지우면 복구할 수 없어요.')) return;
    await db.clearAll();
    location.hash = '#/today';
    location.reload();
  };
}
