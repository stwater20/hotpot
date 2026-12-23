// 桌面風格：底色、桌布、鍋子。開鍋的人選的風格會寫進連結，全桌看到的都一樣。
// 陣列順序就是連結裡的編號，只能往後加，不能重排或刪除。
import { INK } from './foods.js';
const C = 500, POT = 326, R = 280;
const ring = (n, r, f) => Array.from({ length: n }, (_, i) => { const a = i / n * 360; return `<g transform="rotate(${a.toFixed(2)} ${C} ${C}) translate(${C} ${C - r})">${f(i)}</g>`; }).join('');
const disc = (r, fill, extra = '') => `<circle cx="${C}" cy="${C}" r="${r}" fill="${fill}" ${extra}/>`;
const line = (r, c, w, extra = '') => disc(r, 'none', `stroke="${c}" stroke-width="${w}" ${extra}`);
const lace = (fill, n = 36, size = 26, at = 472) => `<g fill="${fill}" stroke="${INK}" stroke-width="5">${ring(n, at, () => `<circle r="${size}"/>`)}</g>${disc(474, fill)}`;
const stripes = (r, w, n, colors) => line(r, INK, w + 10) + colors.map((c, i) => line(r, c, w, `pathLength="${n * colors.length}" stroke-dasharray="1 ${colors.length - 1}" stroke-dashoffset="${-i}"`)).join('');
const wood = (fill, grain) => disc(494, fill, `stroke="${INK}" stroke-width="5"`) + line(481, grain, 4);
const stitch = (c) => line(458, c, 6, 'stroke-dasharray="4 18" stroke-linecap="round"');
const tile = (id, w, h, art, r = 458) => `<defs><pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${art}</pattern></defs>${disc(r, `url(#${id})`)}`;
const wave = [[0, 34], [68, 34], [34, 17], [0, 0], [68, 0], [34, 51]].map(([x, y]) => [30, 20, 10].map((r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')).join('');

export const LOOKS = [
  { name: '經典黃桌布', floor: '#BFE3F7', seat: '#FFDD8A', soup: '#D8412F',
    pot: { body: '#C9D4DC', hi: '#fff', low: '#97A6B2', inner: '#8B99A6', handle: '#AEBBC6' },
    table: () => lace('#FFF6E0') + disc(458, '#FFC94D') + stitch('#F2A93B') + disc(372, '#F5B03A', 'opacity=".55"') },
  { name: '台式辦桌', need: 'host', floor: '#FFDADF', seat: '#FFE1E1', soup: '#C98A45',
    pot: { body: '#D5DDE3', hi: '#fff', low: '#A3B0BA', inner: '#8B99A6', handle: '#E8473B' },
    table: () => stripes(476, 34, 18, ['#2F7DD1', '#fff', '#E8473B', '#fff']) + disc(454, '#E94F5F') + ring(20, 414, (i) => (i % 2 ? '<circle r="6" fill="#FFC94D"/>' : `<g fill="#FFE3E3">${[0, 72, 144, 216, 288].map((a) => `<circle r="9" transform="rotate(${a}) translate(0 -11)"/>`).join('')}</g><circle r="6" fill="#FFC94D"/>`)) + disc(372, '#C8384B', 'opacity=".55"') },
  { name: '日式壽喜燒', need: 'sukiyaki', floor: '#DADFF5', seat: '#DCE4F8', soup: '#A66A2B',
    pot: { body: '#5D5868', hi: '#A9A3B6', low: '#3F3A49', inner: '#35303E', handle: '#4B4655' },
    table: () => wood('#D9A56A', '#B9824A') + disc(462, '#35518F', `stroke="${INK}" stroke-width="4"`) + tile('lk-wave', 68, 34, `<g fill="#35518F" stroke="#5470B0" stroke-width="3">${wave}</g>`, 459) + disc(372, '#22386C', 'opacity=".6"') },
  { name: '韓式部隊鍋', need: 'combo', floor: '#E5DCF8', seat: '#FFE9C4', soup: '#E0492F',
    pot: { body: '#F3CB55', hi: '#FFF3C2', low: '#CF9F28', inner: '#B98A1E', handle: '#E0B23A' },
    table: () => stripes(474, 38, 12, ['#E8473B', '#FFC94D', '#fff', '#3E7BD0', '#F48FB1']) + disc(450, '#FFF7E8') + line(434, '#EBCFA6', 4) + disc(372, '#F0D6B4', 'opacity=".75"') },
  { name: '泰式冬蔭', need: 'cilantro', floor: '#FFE3C2', seat: '#F3E2FF', soup: '#F0704A',
    pot: { body: '#D6DCE6', hi: '#fff', low: '#A2ACBC', inner: '#8790A2', handle: '#E9B949', stud: '#E9B949' },
    table: () => `<g fill="#FFC94D" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${ring(36, 468, () => '<path d="M-42 12C-36-14-16-20 0-32C16-20 36-14 42 12Z"/>')}</g>` + disc(462, '#7D4DAB', `stroke="${INK}" stroke-width="4"`) + ring(32, 430, (i) => (i % 2 ? '<circle r="5" fill="#FFC94D"/>' : '<path d="M0-20L12 0L0 20L-12 0Z" fill="#FFC94D"/><path d="M0-9L5 0L0 9L-5 0Z" fill="#E8609A"/>')) + disc(372, '#5D3490', 'opacity=".6"') },
  { name: '川味麻辣', need: 'chili', floor: '#FAD9CB', seat: '#FFDDB0', soup: '#C92F22',
    pot: { body: '#E0935A', hi: '#FFDCB8', low: '#AC5F31', inner: '#8E4A26', handle: '#C2743F' },
    table: () => wood('#5E2B34', '#E9B45C') + disc(466, '#93323A') + ring(26, 430, () => '<path d="M15 14H-15V-14H15V4H-5V-4H5" fill="none" stroke="#E9B45C" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>') + line(462, '#E9B45C', 4) + line(396, '#E9B45C', 4) + disc(372, '#6B1F29', 'opacity=".65"') },
  { name: '瑞士起司鍋', need: 'cheese', floor: '#E4EDF5', seat: '#FFF1D0', soup: '#FFD766',
    pot: { body: '#E5483B', hi: '#FFB1A6', low: '#B42B20', inner: '#FFF1DC', handle: '#B97F48', stick: true },
    table: () => lace('#fff', 48, 21, 476) + disc(462, '#fff') + tile('lk-check', 56, 56, '<path d="M0 0H56V28H0ZM0 0H28V56H0Z" fill="#E8574A" opacity=".5"/>', 456) + disc(372, '#fff', 'opacity=".5"') },
];
/* 黑暗鍋專用的桌面。連結裡的桌面編號是 31 就代表這是黑暗鍋，不能自己挑，也不會出現在路人鍋。 */
export const DARK = 31;
const eye = '<ellipse rx="19" ry="13" fill="#fff"/><circle r="7" fill="#3A1F2B" stroke="none"/>', spark = '<path d="M0-17L5-5L17 0L5 5L0 17L-5 5L-17 0L-5-5Z" fill="#A5E65A" stroke="none"/>';
export const DARK_LOOK = { name: '大魔王的餐桌', floor: '#BDB0E3', seat: '#E3FFC2', soup: '#6FBF3F',
  pot: { body: '#51485F', hi: '#B8ACD6', low: '#322B3E', inner: '#241F2E', handle: '#776A94' },
  table: () => `<g fill="#6A4FA3" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${ring(24, 466, () => '<path d="M-60 18C-52-6-30-10 0-34C30-10 52-6 60 18Z"/>')}</g>` + disc(462, '#44306B', `stroke="${INK}" stroke-width="4"`) + `<g stroke="${INK}" stroke-width="4">${ring(24, 424, (i) => (i % 2 ? spark : eye))}</g>` + line(392, '#A5E65A', 4, 'stroke-dasharray="4 16" stroke-linecap="round"') + disc(372, '#2E2049', 'opacity=".7"') };
export const lookOf = (i) => (i === DARK ? DARK_LOOK : LOOKS[i] ?? LOOKS[0]);
export const tableSvg = (l) => `<circle cx="506" cy="514" r="488" fill="${INK}" opacity=".16"/>${l.table()}`;
export function potSvg({ pot: p }) {
  const loop = '<path d="M186 440C140 436 128 462 128 500S140 564 186 560L186 530C164 532 160 522 160 500S164 468 186 470Z"/>';
  const right = p.stick ? '<path d="M806 470H900C926 470 926 530 900 530H806Z"/>' : '<path d="M814 440C860 436 872 462 872 500S860 564 814 560L814 530C836 532 840 522 840 500S836 468 814 470Z"/>';
  return `<g fill="${p.handle}" stroke="${INK}" stroke-width="7" stroke-linejoin="round">${loop}${right}</g>${disc(POT, p.body, `stroke="${INK}" stroke-width="7"`)}<path d="M236 330A314 314 0 0 1 420 200" fill="none" stroke="${p.hi}" stroke-width="12" stroke-linecap="round" opacity=".9"/><path d="M770 660A314 314 0 0 1 640 776" fill="none" stroke="${p.low}" stroke-width="12" stroke-linecap="round"/>${p.stud ? ring(28, 310, () => `<circle r="6.5" fill="${p.stud}" stroke="${INK}" stroke-width="3"/>`) : ''}${disc(R + 14, p.inner, `stroke="${INK}" stroke-width="5"`)}`;
}
/* 選風格用的小圖，跟真正的桌子共用同一份畫法 */
export const lookSvg = (l) => `<svg viewBox="-40 -40 1080 1080" aria-hidden="true"><rect x="-40" y="-40" width="1080" height="1080" fill="${l.floor}"/>${tableSvg(l)}${potSvg(l)}${disc(R, l.soup, `stroke="${INK}" stroke-width="7"`)}</svg>`;
