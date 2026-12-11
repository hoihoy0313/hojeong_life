// 오리지널 캐릭터 '몽글이' (구름 햄스터)와 꾸미기 아이템. 모두 SVG로 직접 그립니다.
import { stageOf } from './rewards.js';

const LINE = '#5b4a4f';
const S = `stroke="${LINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

export const SLOTS = {
  head: '머리', face: '얼굴', neck: '목', left: '왼쪽 소품', right: '오른쪽 소품', sky: '하늘', floor: '바닥',
};

export const ITEMS = [
  { id: 'ribbon',  name: '분홍 리본',     slot: 'head',  price: 30 },
  { id: 'strawhat',name: '딸기 모자',     slot: 'head',  price: 80 },
  { id: 'flower',  name: '꽃 화관',       slot: 'head',  price: 120 },
  { id: 'crown',   name: '반짝 왕관',     slot: 'head',  price: 300 },
  { id: 'glasses', name: '동글 안경',     slot: 'face',  price: 50 },
  { id: 'shades',  name: '하트 선글라스', slot: 'face',  price: 150 },
  { id: 'bowtie',  name: '나비넥타이',    slot: 'neck',  price: 40 },
  { id: 'scarf',   name: '민트 목도리',   slot: 'neck',  price: 60 },
  { id: 'cushion', name: '라벤더 방석',   slot: 'floor', price: 50 },
  { id: 'plant',   name: '몬스테라 화분', slot: 'left',  price: 70 },
  { id: 'lamp',    name: '별 무드등',     slot: 'right', price: 90 },
  { id: 'moon',    name: '노란 초승달',   slot: 'sky',   price: 110 },
];

const heart = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 5 C-11 -3 -8 -12 0 -6 C8 -12 11 -3 0 5 Z" fill="${fill}" ${S} stroke-width="${3 / s}"/>`;
const flower = (x, y, c) =>
  `<circle cx="${x}" cy="${y}" r="7" fill="${c}" ${S} stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="2.6" fill="#ffd166"/>`;

const ART = {
  ribbon: `<g transform="translate(134 60)"><path d="M0 0 L-17 -11 L-17 11 Z" fill="#ff9eb8" ${S}/><path d="M0 0 L17 -11 L17 11 Z" fill="#ff9eb8" ${S}/><circle r="5.5" fill="#ff7096" ${S} stroke-width="2.5"/></g>`,
  strawhat: `<path d="M56 84 Q100 14 144 84 Z" fill="#ff7b93" ${S}/>
    <circle cx="84" cy="64" r="2.2" fill="#fff3b0"/><circle cx="100" cy="56" r="2.2" fill="#fff3b0"/><circle cx="116" cy="64" r="2.2" fill="#fff3b0"/>
    <circle cx="92" cy="74" r="2.2" fill="#fff3b0"/><circle cx="110" cy="74" r="2.2" fill="#fff3b0"/>
    <path d="M100 44 l-14 -6 l9 -3 l5 -9 l5 9 l9 3 z" fill="#7ed6a5" ${S} stroke-width="2.5"/>`,
  flower: [[66, 72, '#ffb3c6'], [82, 62, '#fff1a8'], [100, 58, '#c9b6ff'], [118, 62, '#a8e6cf'], [134, 72, '#ffb3c6']]
    .map(([x, y, c]) => flower(x, y, c)).join(''),
  crown: `<path d="M76 68 L74 38 L88 52 L100 30 L112 52 L126 38 L124 68 Z" fill="#ffd166" ${S}/>
    <circle cx="100" cy="56" r="4" fill="#ff7096"/><circle cx="86" cy="60" r="3" fill="#7fc8f8"/><circle cx="114" cy="60" r="3" fill="#7fc8f8"/>`,
  glasses: `<g fill="rgba(255,255,255,.35)" ${S}><circle cx="80" cy="112" r="13"/><circle cx="120" cy="112" r="13"/></g><path d="M93 111 q7 -4 14 0" fill="none" ${S}/>`,
  shades: `${heart(80, 112, 1.7, '#ff5c8a')}${heart(120, 112, 1.7, '#ff5c8a')}<path d="M93 110 q7 -4 14 0" fill="none" ${S}/>`,
  bowtie: `<g transform="translate(100 154)"><path d="M0 0 L-15 -10 L-15 10 Z" fill="#8ecae6" ${S}/><path d="M0 0 L15 -10 L15 10 Z" fill="#8ecae6" ${S}/><circle r="4.5" fill="#5fa8d3" ${S} stroke-width="2.5"/></g>`,
  scarf: `<path d="M50 144 Q100 166 150 144 L150 157 Q100 179 50 157 Z" fill="#9be3c8" ${S}/>
    <path d="M124 158 l5 24 l13 -3 l-5 -24 z" fill="#9be3c8" ${S}/><path d="M60 151 l0 6 M140 151 l0 6" ${S} stroke-width="2"/>`,
  cushion: `<ellipse cx="100" cy="184" rx="74" ry="13" fill="#d9c8ff" ${S}/><ellipse cx="100" cy="181" rx="56" ry="6" fill="#e9ddff"/>`,
  plant: `<path d="M30 160 q-16 -22 -4 -40 q8 14 4 40" fill="#7ed6a5" ${S}/><path d="M32 160 q16 -28 4 -48 q-10 18 -4 48" fill="#95e0b5" ${S}/>
    <path d="M16 160 h32 l-4 26 h-24 z" fill="#f2b48c" ${S}/>`,
  lamp: `<circle cx="174" cy="132" r="22" fill="#fff6c9" opacity=".7"/>
    <path transform="translate(174 132)" d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4 Z" fill="#ffd166" ${S} stroke-width="2.5"/>
    <path d="M174 146 v30 M164 186 h20 l-3 -10 h-14 z" fill="#f7c59f" ${S} stroke-width="2.5"/>`,
  moon: `<path d="M40 18 A24 24 0 1 0 62 56 A18 18 0 1 1 40 18 Z" fill="#ffe28a" ${S}/>
    <circle cx="160" cy="26" r="2.5" fill="#ffd166"/><circle cx="180" cy="44" r="2" fill="#ffd166"/><circle cx="148" cy="48" r="1.8" fill="#ffd166"/>`,
};

function egg(xp) {
  const crack = xp >= 3 ? `<path d="M76 116 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8" fill="none" ${S} stroke-width="2.5"/>` : '';
  return `<g class="pet-wobble">
    <ellipse cx="100" cy="128" rx="44" ry="54" fill="#fff4e0" ${S}/>
    <circle cx="80" cy="104" r="7" fill="#ffd6e0"/><circle cx="118" cy="150" r="9" fill="#d6ecff"/><circle cx="122" cy="96" r="5" fill="#d4f4e8"/>
    ${crack}
    <circle cx="88" cy="134" r="3.5" fill="${LINE}"/><circle cx="112" cy="134" r="3.5" fill="${LINE}"/>
  </g>`;
}

function body(stage, happy) {
  const eyes = happy
    ? `<circle cx="80" cy="112" r="5.5" fill="${LINE}"/><circle cx="120" cy="112" r="5.5" fill="${LINE}"/>
       <circle cx="82" cy="110" r="1.8" fill="#fff"/><circle cx="122" cy="110" r="1.8" fill="#fff"/>`
    : `<path d="M73 112 q7 5 14 0 M113 112 q7 5 14 0" fill="none" ${S}/>`;
  const sprout = stage >= 3
    ? `<path d="M100 68 q0 -10 3 -16" fill="none" ${S}/><path d="M103 52 q12 -10 18 0 q-10 8 -18 0 z" fill="#95e0b5" ${S} stroke-width="2.5"/>`
    : '';
  return `
    <circle cx="64" cy="74" r="17" fill="#ffe9cc" ${S}/><circle cx="64" cy="74" r="8" fill="#ffc9d3"/>
    <circle cx="136" cy="74" r="17" fill="#ffe9cc" ${S}/><circle cx="136" cy="74" r="8" fill="#ffc9d3"/>
    ${sprout}
    <ellipse cx="100" cy="122" rx="60" ry="56" fill="#ffe9cc" ${S}/>
    <ellipse cx="100" cy="140" rx="33" ry="27" fill="#fff8ee"/>
    <ellipse cx="78" cy="177" rx="13" ry="7" fill="#ffe9cc" ${S}/><ellipse cx="122" cy="177" rx="13" ry="7" fill="#ffe9cc" ${S}/>
    ${eyes}
    <ellipse cx="67" cy="127" rx="8" ry="5" fill="#ffb3c1" opacity=".85"/><ellipse cx="133" cy="127" rx="8" ry="5" fill="#ffb3c1" opacity=".85"/>
    <path d="M94 124 q6 ${happy ? 6 : 3} 12 0" fill="none" ${S}/>`;
}

/**
 * @param {{xp:number, equipped:object, happy?:boolean, size?:number, preview?:string}} o
 * preview: 상점에서 미리 입혀볼 아이템 id
 */
export function petSVG({ xp = 0, equipped = {}, happy = true, size = 200, preview } = {}) {
  const stage = stageOf(xp);
  const eq = { ...equipped };
  if (preview) {
    const it = ITEMS.find((i) => i.id === preview);
    if (it) eq[it.slot] = it.id;
  }
  const art = (slot) => (eq[slot] && ART[eq[slot]]) || '';
  const scale = [1, 0.72, 0.86, 1][stage];

  const pet = stage === 0
    ? egg(xp)
    : `<g transform="translate(100 182) scale(${scale}) translate(-100 -182)">
        <g class="pet-bounce">${body(stage, happy)}${art('neck')}${art('face')}${art('head')}</g>
       </g>`;

  return `<svg class="pet-svg" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="펫 캐릭터">
    ${art('sky')}
    ${eq.floor ? art('floor') : `<ellipse cx="100" cy="186" rx="52" ry="7" fill="#000" opacity=".07"/>`}
    ${art('left')}${art('right')}
    ${pet}
  </svg>`;
}
