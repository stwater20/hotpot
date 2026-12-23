import test from 'node:test';
import assert from 'node:assert/strict';
import { autoJudge, verdictOf, tierOf, JUDGES, DEMON, DARK_DIMS } from '../js/judge.js';
import { DARK } from '../js/looks.js';
import { FOODS } from '../js/foods.js';
const id = (k) => FOODS.findIndex((f) => f.key === k), who = (name, ...ks) => ({ name, items: ks.map((k) => ({ f: id(k) })), time: 0 });
const pot = (base, ...people) => ({ base, people, seed: 'abc', end: 120 });

test('同一鍋不管誰打開，結果都一樣', () => { const p = pot(0, who('甲', 'corn', 'duckblood'), who('乙', 'tofu', 'beef')); assert.deepEqual(autoJudge(p, 0), autoJudge(p, 0)); });
test('認真煮的贏過亂丟的', () => {
  const good = pot(4, who('甲', 'corn', 'daikon', 'shiitake'), who('乙', 'gongwan', 'cabbage', 'dumpling'), who('丙', 'beef', 'shrimp', 'enoki'));
  const bad = pot(0, who('甲', 'pudding', 'icecream', 'beef'), who('乙', 'durian', 'slipper'), who('丙', 'usb', 'duck', 'slipper'));
  for (const i of [0, 1, 2]) assert.ok(autoJudge(good, i).score > autoJudge(bad, i).score + 15, `${JUDGES[i].name} ${autoJudge(good, i).score} vs ${autoJudge(bad, i).score}`);
});
test('耐煮的先丟、秒熟的後丟，火候比較高', () => assert.ok(autoJudge(pot(0, who('甲', 'corn'), who('乙', 'beef'))).dims.timing > autoJudge(pot(0, who('甲', 'beef'), who('乙', 'corn'))).dims.timing + 30));
test('湊得出組合，分數不會爆表', () => { const r = autoJudge(pot(0, who('甲', 'duckblood'), who('乙', 'tofu'))); assert.ok(r.combos.some((c) => c.name === '麻辣雙寶')); assert.ok(r.score >= 0 && r.score <= 100); });
test('隨機亂煮 500 鍋都評得出來，分數有高有低', () => {
  const s = []; let x = 7; const rnd = (n) => (x = (x * 48271) % 2147483647) % n;
  for (let i = 0; i < 500; i++) { const p = { base: rnd(6), seed: String(i), end: rnd(9000), people: Array.from({ length: 1 + rnd(10) }, (_, k) => ({ name: '人' + k, time: 0, items: Array.from({ length: 1 + rnd(6) }, () => (rnd(12) ? { f: rnd(FOODS.length) } : { f: 255, label: '滷蛋' })) })) }; const r = autoJudge(p, rnd(3)); assert.ok(Number.isInteger(r.score) && r.say.every((t) => !/undefined|NaN/.test(t))); s.push(r.score); }
  s.sort((a, b) => a - b); console.log('分數分布', [0, 50, 125, 250, 375, 450, 499].map((i) => s[i]).join(' ')); assert.ok(s[450] - s[50] > 20);
});

/* ---------- 黑暗鍋 ---------- */
const weird = pot(1, who('甲', 'slipper', 'usb', 'duck'), who('乙', 'durian', 'century', 'stinky'), who('丙', 'icecream', 'pudding', 'boba'));
test('大魔王：離譜的贏過正常的，一般評審剛好相反', () => {
  const plain = pot(1, who('甲', 'corn', 'daikon', 'shiitake'), who('乙', 'gongwan', 'cabbage', 'dumpling'), who('丙', 'beef', 'shrimp', 'enoki'));
  assert.ok(autoJudge(weird, DEMON).score > autoJudge(plain, DEMON).score + 30); assert.ok(autoJudge(plain, 0).score > autoJudge(weird, 0).score + 30);
});
test('大魔王：平常扣分的隱藏菜變成加分，其他評審照舊扣分', () => {
  assert.ok(autoJudge(weird, DEMON).combos.every((c) => c.pts > 0)); assert.ok(autoJudge(weird, 0).combos.some((c) => c.pts < 0));
});
test('大魔王：全部丟同一樣，輸給每樣都不同；正常的料會被點名', () => {
  const same = pot(1, who('甲', 'slipper', 'slipper'), who('乙', 'slipper', 'slipper')), mix = pot(1, who('甲', 'slipper', 'usb'), who('乙', 'icecream', 'cloud'));
  assert.ok(autoJudge(mix, DEMON).score > autoJudge(same, DEMON).score + 15);
  const r = autoJudge(pot(1, who('甲', 'slipper', 'usb'), who('乙', 'beef')), DEMON); assert.equal(r.culprit.k, 1); assert.match(r.culprit.why, /牛五花太正常了/);
});
test('大魔王：隨機亂煮 500 鍋都評得出來，沒有漏字', () => {
  let x = 5; const rnd = (n) => (x = (x * 48271) % 2147483647) % n;
  for (let i = 0; i < 500; i++) {
    const p = { base: rnd(6), seed: String(i), end: rnd(9000), people: Array.from({ length: 1 + rnd(12) }, (_, k) => ({ name: '人' + k, time: 0, items: Array.from({ length: 1 + rnd(8) }, () => (rnd(6) ? { f: rnd(FOODS.length) } : { f: 255, label: '滷蛋' + rnd(3) })) })) }, r = autoJudge(p, DEMON);
    assert.ok(r.score >= 0 && r.score <= 100 && DARK_DIMS.every((d) => r.dims[d.id] >= 0 && r.dims[d.id] <= 100)); assert.ok(!/undefined|NaN|null/.test(JSON.stringify([r.say, r.mvp.why, r.culprit?.why ?? '', r.combos, tierOf(r.score, true)])));
  }
});
test('黑暗鍋請真人評，四個分數對到黑暗鍋的項目；連結寫了不存在的評審也不會壞', () => {
  const v = { sealed: true, look: DARK, base: 0, people: weird.people, seal: { id: 'a', time: 9 }, open: { judge: 255 }, verdict: { data: { judge: 255, scores: [9, 8, 7, 6], mvp: 0, culprit: 255, comment: '', name: '老闆' } } };
  assert.deepEqual(verdictOf(v).dims, { daring: 90, timing: 80, variety: 70, surprise: 60 }); assert.equal(verdictOf({ ...v, look: 0 }).dims.taste, 90);
  assert.equal(autoJudge(weird, 200).judge, JUDGES[0].name);
});
