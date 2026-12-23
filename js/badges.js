// 成就：只存在玩家自己的瀏覽器，沒有帳號也沒有排行榜。
import { FOODS, BAG, MYSTERY, foodSvg } from './foods.js';
const art = (key, mood) => ({ food: key === 'bag' ? BAG : FOODS.find((f) => f.key === key), mood });
export const BADGES = [
  { id: 'first', name: '初次下鍋', how: '丟出第一份料', ...art('corn', 'idle') },
  { id: 'host', name: '起鍋人', how: '自己揪一鍋', ...art('tomato', 'love') },
  { id: 'public', name: '路過的陌生人', how: '在路人鍋丟一份料', ...art('boba', 'idle') },
  { id: 'merge', name: '併鍋達人', how: '把兩條分岔的鍋併成一鍋', ...art('dumpling', 'love') },
  { id: 'judge', name: '鐵面評審', how: '當一次真人評審', ...art('crab', 'idle') },
  { id: 'mvp', name: '今日主廚', how: '開鍋時當上 MVP', ...art('shrimp', 'love') },
  { id: 'culprit', name: '背鍋俠', how: '開鍋時被點名背鍋', ...art('duckblood', 'sad') },
  { id: 'god', name: '神鍋降臨', how: '一起煮出 88 分以上', ...art('beef', 'love') },
  { id: 'crash', name: '廚房事故', how: '一起煮出不到 40 分', ...art('stinky', 'dizzy') },
  { id: 'combo', name: '湊出一道菜', how: '鍋裡湊成一組隱藏菜色', ...art('shiitake', 'love') },
  { id: 'crowd', name: '辦桌規模', how: '8 個人以上合煮一鍋', ...art('cabbage', 'bath') },
  { id: 'aged', name: '老滷汁', how: '一鍋燉超過一整天', ...art('daikon', 'dizzy') },
  { id: 'dark', name: '黑暗料理人', how: '一次丟 3 樣以上，全是黑暗料理', ...art('durian', 'love') },
  { id: 'cilantro', name: '香菜戰士', how: '一個人丟 3 份香菜', ...art('cilantro', 'love') },
  { id: 'slipper', name: '光腳回家', how: '把藍白拖丟下鍋', ...art('slipper', 'shock') },
  { id: 'usb', name: '資安長關注名單', how: '把路邊撿的隨身碟丟下鍋', ...art('usb', 'shock') },
  { id: 'own', name: '自備便當', how: '帶一樣菜單上沒有的料', ...art('bag', 'love') },
  { id: 'blind', name: '盲丟勇者', how: '參加一鍋盲丟', food: MYSTERY, mood: 'idle' },
  { id: 'night', name: '宵夜場', how: '半夜 12 點到 5 點之間丟料', ...art('noodles', 'dizzy') },
  { id: 'stir', name: '人體攪拌機', how: '一次攪暈 8 樣料', ...art('octodog', 'dizzy') },
  { id: 'collect', name: '冷凍櫃管理員', how: '丟過 20 種不同的料', goal: 20, ...art('eggdump', 'love') },
];
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('hotpot:' + k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem('hotpot:' + k, JSON.stringify(v)); } catch { /* 無痕模式 */ } };
let got = new Set(read('badges', [])), onUnlock = () => {};
export const setUnlockHandler = (f) => { onUnlock = f; };
export const count = () => BADGES.filter((b) => got.has(b.id)).length;
export function unlock(...ids) {
  const fresh = BADGES.filter((b) => ids.includes(b.id) && !got.has(b.id)); if (!fresh.length) return;
  got = new Set([...read('badges', []), ...got, ...fresh.map((b) => b.id)]); write('badges', [...got]); fresh.forEach((b) => onUnlock(b));
}
/* 丟料當下看得出來的成就 */
export function onToss(items, { host, pub, blind, hour = new Date().getHours() } = {}) {
  const fs = items.map((i) => (i.f === 255 ? 'own' : FOODS[i.f].key)), ids = ['first'];
  const seen = new Set([...read('tried', []), ...fs.filter((k) => k !== 'own')]); write('tried', [...seen]);
  if (host) ids.push('host'); if (pub) ids.push('public'); if (blind) ids.push('blind');
  if (hour < 5) ids.push('night'); if (seen.size >= 20) ids.push('collect');
  for (const k of ['slipper', 'usb', 'own']) if (fs.includes(k)) ids.push(k);
  if (fs.filter((k) => k === 'cilantro').length >= 3) ids.push('cilantro');
  if (items.length >= 3 && items.every((i) => i.f !== 255 && FOODS[i.f].cat === 'dark')) ids.push('dark');
  unlock(...ids);
}
/* 開鍋結果：只有自己也丟過料的鍋才算 */
export function onVerdict(r, people, mine, minutes) {
  const me = people.map((p, i) => (mine.includes(p.id) ? i : -1)).filter((i) => i >= 0); if (!me.length) return;
  const ids = []; if (me.includes(r.mvp?.k)) ids.push('mvp'); if (me.includes(r.culprit?.k)) ids.push('culprit');
  if (r.score >= 88) ids.push('god'); if (r.score < 40) ids.push('crash'); if (r.combos.some((c) => c.pts > 0)) ids.push('combo');
  if (people.length >= 8) ids.push('crowd'); if (minutes >= 1440) ids.push('aged');
  unlock(...ids);
}
export const badgeSvg = (b) => foodSvg(b.food, b.mood);
export const badgesHtml = () => `<ul class="badges">${BADGES.map((b) => { const ok = got.has(b.id), n = b.goal && !ok ? `（${read('tried', []).length}/${b.goal}）` : ''; return `<li class="${ok ? 'got' : ''}"><span class="sticker">${badgeSvg(b)}</span><b>${b.name}</b><small>${ok ? '已解鎖' : b.how + n}</small></li>`; }).join('')}</ul>`;
