import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, MENU } from '../js/foods.js';
import { DISHES } from '../js/judge.js';
import { dailyOf, judgeDaily, bestOf, starsOf, streakOf } from '../js/daily.js';

const days = (n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10));

test('今日菜單：同一天永遠同一題，冰箱是 12 樣不重複的基本食材', () => {
  for (const day of days(400)) {
    const d = dailyOf(day); assert.deepEqual(d, dailyOf(day));
    assert.equal(new Set(d.fridge).size, 12, day); assert.ok(d.fridge.every((i) => MENU.includes(i)), day);
  }
  assert.notDeepEqual(dailyOf('2026-12-23').fridge, dailyOf('2026-12-24').fridge);
});
test('今日菜單：湯底和評審會輪流，18 天內每種搭配都出現', () => {
  assert.equal(new Set(days(18).map((x) => { const d = dailyOf(x); return `${d.base}${d.who}`; })).size, 18);
});
test('今日菜單：亂煮不會超過算出來的最高分，而且每天都拿得到三顆星', () => {
  for (const day of days(20)) {
    const d = dailyOf(day), b = bestOf(d); assert.equal(judgeDaily(d, b.rounds).score, b.score); assert.equal(new Set(b.rounds.flat()).size, 9); assert.equal(starsOf(b.score, b.score), 3);
    for (let k = 0; k < 150; k++) { const a = [...d.fridge].sort(() => Math.random() - .5), s = judgeDaily(d, [a.slice(0, 3), a.slice(3, 6), a.slice(6, 9)]).score; assert.ok(s <= b.score, `${day} ${s} > ${b.score}`); }
  }
});
test('連續天數：今天還沒煮時不歸零，中斷才歸零，跨年照算', () => {
  const log = { '2026-12-30': 1, '2026-12-31': 1, '2027-01-01': 1 };
  assert.equal(streakOf(log, '2027-01-01'), 3); assert.equal(streakOf(log, '2027-01-02'), 3); assert.equal(streakOf(log, '2027-01-03'), 0); assert.equal(streakOf({}, '2027-01-03'), 0);
});
test('隱藏菜圖鑑：每道菜都有提示和畫得出來的食材，名字不重複', () => {
  assert.equal(new Set(DISHES.map((d) => d.name)).size, DISHES.length);
  for (const d of DISHES) { assert.ok(d.hint && !d.hint.includes(d.name), d.name); assert.ok(d.art.length && d.art.every((f) => FOODS.includes(f)), d.name); }
});
