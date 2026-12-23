// 今日菜單：每天一題的單人挑戰。湯底、評審和冰箱裡的 12 樣料只由日期決定，所以大家拿到的題目都一樣。
// 分三輪下鍋、每輪三樣，剩下三樣不用。星星看的是「離今天的最高分多近」，難題和簡單題才公平。
import { FOODS, MENU, CATS } from './foods.js';
import { autoJudge, rng } from './judge.js';

export const ROUNDS = 3, EACH = 3, TRIES = 3, ROUND_NAMES = ['第一輪', '第二輪', '第三輪'];
const QUOTA = { meat: 2, sea: 2, veg: 3, side: 2, carb: 1, dark: 1 }, CAT_DAY = { meat: 1, sea: 4, veg: 3, side: 1, carb: 1, dark: 1 }; // 貓只看海鮮，牠當評審那天多進一點
const dayNo = (day) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 864e5);
const potOf = (d, rounds) => ({ base: d.base, seed: `daily/${d.day}`, end: 0, people: rounds.map((r, i) => ({ id: `r${i}`, name: ROUND_NAMES[i], note: '', time: 0, items: r.map((f) => ({ f })) })) });

export function dailyOf(day) {
  const n = dayNo(day), d = { day, base: (n * 5 + 2) % 6, who: (n + Math.floor(n / 6)) % 3 }, r = rng(`fridge/${day}`);
  const draw = (pool, k, out) => { pool = pool.filter((i) => !out.includes(i)); while (k-- && pool.length) out.push(...pool.splice(Math.floor(r() * pool.length), 1)); };
  for (let t = 0; t < 60; t++) {
    const f = []; for (const [cat, k] of Object.entries(d.who === 2 ? CAT_DAY : QUOTA)) draw(MENU.filter((i) => FOODS[i].cat === cat), k, f); draw(MENU, 1, f);
    d.fridge = f.sort((a, b) => CATS.findIndex((c) => c.id === FOODS[a].cat) - CATS.findIndex((c) => c.id === FOODS[b].cat) || a - b);
    // 前後段都要有料可以排，而且至少湊得出一道加分的菜，不然這題沒什麼好想的
    const cooks = (c) => f.filter((i) => FOODS[i].cook === c).length;
    if (cooks(2) >= 2 && cooks(0) >= 3 && autoJudge(potOf(d, [f]), d.who).combos.some((c) => c.pts > 0)) break;
  }
  return d;
}
export const judgeDaily = (d, rounds) => autoJudge(potOf(d, rounds), d.who);
export const dailyPot = potOf;

/* 今天的最高分：從不同起點開始，一直換到不能更好為止。同一天算出來的答案固定。 */
export function bestOf(d, starts = 14) {
  const r = rng(`best/${d.day}`), score = (a) => judgeDaily(d, [a.slice(0, 3), a.slice(3, 6), a.slice(6, 9)]);
  // 分數會四捨五入，同分時比四個面向的總和，才不會卡在平坡上
  const rate = (a) => { const v = score(a); return v.score * 1000 + Object.values(v.dims).reduce((x, y) => x + y, 0); };
  let best = { v: -1 };
  for (let s = 0; s < starts; s++) {
    let a = [...d.fridge]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (!s) a = [...a].sort((x, y) => FOODS[y].cook - FOODS[x].cook); // 第一個起點用常識排：耐煮的先下
    let v = rate(a);
    for (let moved = true; moved;) {
      moved = false; let top = v, sw = null;
      for (let i = 0; i < 9; i++) for (let j = (Math.floor(i / 3) + 1) * 3; j < a.length; j++) { [a[i], a[j]] = [a[j], a[i]]; const w = rate(a); if (w > top) { top = w; sw = [i, j]; } [a[i], a[j]] = [a[j], a[i]]; }
      if (sw) { [a[sw[0]], a[sw[1]]] = [a[sw[1]], a[sw[0]]]; v = top; moved = true; }
    }
    if (v > best.v) best = { v, a: [...a] };
  }
  return { score: Math.floor(best.v / 1000), rounds: [0, 3, 6].map((i) => best.a.slice(i, i + 3)) };
}
export const STARS = [.8, .9, .97];
export const starsOf = (score, best) => STARS.filter((s) => score >= best * s).length;

/* 連續幾天：今天還沒煮時，昨天以前的紀錄先留著 */
export function streakOf(log, today) {
  const back = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  let day = log[today] ? today : back(today), n = 0; while (log[day]) { n++; day = back(day); } return n;
}
