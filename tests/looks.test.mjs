import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/chain.js';
import { LOOKS, DARK, DARK_LOOK, lookOf, tableSvg, potSvg } from '../js/looks.js';
import { lookOfDay } from '../js/public.js';
import { FOODS, MENU, SECRET } from '../js/foods.js';
import { BADGES, badgeOf, giftText, open } from '../js/badges.js';
import { autoJudge } from '../js/judge.js';

test('桌面風格跟著連結走，也不影響盲丟', async () => {
  for (const look of LOOKS.keys()) for (const blind of [true, false]) {
    const v = C.view(await C.decode(await C.encode(await C.createPot({ name: '測', base: 2, seats: 4, per: 5, blind, look }))));
    assert.equal(v.look, look); assert.equal(v.blind, blind); assert.equal(v.base, 2);
  }
});
test('黑暗鍋跟著連結走，桌面不會出現在路人鍋', async () => {
  const v = C.view(await C.decode(await C.encode(await C.createPot({ name: '測', base: 2, seats: 4, per: 5, blind: true, look: DARK }))));
  assert.equal(v.look, DARK); assert.equal(v.blind, true); assert.equal(lookOf(v.look), DARK_LOOK); assert.ok(LOOKS.length <= DARK); assert.ok(!/undefined|NaN/.test(tableSvg(DARK_LOOK) + potSvg(DARK_LOOK)));
  for (let i = 0; i < 40; i++) assert.ok(LOOKS[lookOfDay(new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10))]);
});
test('沒選風格就是第一種', async () => assert.equal(C.view(await C.createPot({ name: '測', base: 0, seats: 2, per: 3 })).look, 0));
test('每個要解鎖的東西都有成就可拿，一開始只鎖著獎勵', () => {
  for (const x of [...LOOKS, ...FOODS]) if (x.need) { assert.ok(badgeOf(x.need), x.name); assert.equal(open(x), false); assert.ok(giftText(badgeOf(x.need)).includes(x.name)); }
  assert.ok(open(LOOKS[0])); assert.ok(MENU.every((i) => open(FOODS[i]))); assert.equal(MENU.length + SECRET.length, FOODS.length);
  assert.ok(FOODS.length < 100, '路人鍋的編號只收兩位數'); assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length); assert.equal(new Set(FOODS.map((f) => f.key)).size, FOODS.length);
});
test('風格畫得出來，沒有漏值', () => { for (const l of LOOKS) assert.ok(!/undefined|NaN/.test(tableSvg(l) + potSvg(l)), l.name); });
test('隱藏食材湊得出新菜色', () => {
  const id = (k) => FOODS.findIndex((f) => f.key === k), r = autoJudge({ base: 0, seed: 'a', end: 10, people: [{ name: '甲', time: 0, items: ['lime', 'shrimp'].map((k) => ({ f: id(k) })) }] });
  assert.ok(r.combos.some((c) => c.name === '酸辣冬蔭功'));
});
