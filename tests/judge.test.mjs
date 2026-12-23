import test from 'node:test';
import assert from 'node:assert/strict';
import { autoJudge, JUDGES } from '../js/judge.js';
import { FOODS } from '../js/foods.js';
const id = (k) => FOODS.findIndex((f) => f.key === k), who = (name, ...ks) => ({ name, items: ks.map((k) => ({ f: id(k) })), time: 0 });
const pot = (base, ...people) => ({ base, people, seed: 'abc', end: 120 });

test('同一鍋不管誰打開，結果都一樣', () => { const p = pot(0, who('甲', 'corn', 'duckblood'), who('乙', 'tofu', 'beef')); assert.deepEqual(autoJudge(p, 0), autoJudge(p, 0)); });
test('認真煮的贏過亂丟的', () => {
  const good = pot(4, who('甲', 'corn', 'daikon', 'shiitake'), who('乙', 'gongwan', 'cabbage', 'dumpling'), who('丙', 'beef', 'shrimp', 'enoki'));
  const bad = pot(0, who('甲', 'pudding', 'icecream', 'beef'), who('乙', 'durian', 'slipper'), who('丙', 'usb', 'duck', 'slipper'));
  for (const i of JUDGES.keys()) assert.ok(autoJudge(good, i).score > autoJudge(bad, i).score + 15, `${JUDGES[i].name} ${autoJudge(good, i).score} vs ${autoJudge(bad, i).score}`);
});
test('耐煮的先丟、秒熟的後丟，火候比較高', () => assert.ok(autoJudge(pot(0, who('甲', 'corn'), who('乙', 'beef'))).dims.timing > autoJudge(pot(0, who('甲', 'beef'), who('乙', 'corn'))).dims.timing + 30));
test('湊得出組合，分數不會爆表', () => { const r = autoJudge(pot(0, who('甲', 'duckblood'), who('乙', 'tofu'))); assert.ok(r.combos.some((c) => c.name === '麻辣雙寶')); assert.ok(r.score >= 0 && r.score <= 100); });
test('隨機亂煮 500 鍋都評得出來，分數有高有低', () => {
  const s = []; let x = 7; const rnd = (n) => (x = (x * 48271) % 2147483647) % n;
  for (let i = 0; i < 500; i++) { const p = { base: rnd(6), seed: String(i), end: rnd(9000), people: Array.from({ length: 1 + rnd(10) }, (_, k) => ({ name: '人' + k, time: 0, items: Array.from({ length: 1 + rnd(6) }, () => (rnd(12) ? { f: rnd(FOODS.length) } : { f: 255, label: '滷蛋' })) })) }; const r = autoJudge(p, rnd(3)); assert.ok(Number.isInteger(r.score) && r.say.every((t) => !/undefined|NaN/.test(t))); s.push(r.score); }
  s.sort((a, b) => a - b); console.log('分數分布', [0, 50, 125, 250, 375, 450, 499].map((i) => s[i]).join(' ')); assert.ok(s[450] - s[50] > 20);
});
