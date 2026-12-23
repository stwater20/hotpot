import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/chain.js';

const start = () => C.createPot({ name: '週五加班鍋', base: 0, seats: 6, per: 5 });
const food = (name, ...ids) => ({ name, note: '', items: ids.map((f) => ({ f })) });
const pass = async (pot) => C.decode(await C.encode(pot)); // 經過網址傳給下一個人
const rejects = (p, code) => assert.rejects(p, (e) => e.code === code);

test('接力：每一棒都保留前面的料', async () => {
  let pot = await start();
  for (const [i, n] of ['阿明', '小華', '👩‍🍳 主廚'].entries()) pot = await pass((await C.addFood(pot, food(n, i, i + 1))).pot);
  const v = C.view(pot);
  assert.deepEqual(v.people.map((p) => p.name), ['阿明', '小華', '👩‍🍳 主廚']);
  assert.equal(v.name, '週五加班鍋');
});

test('自己帶的料與留言可往返', async () => {
  const { pot } = await C.addFood(await start(), { name: '阿明', note: '不要放香菜', items: [{ f: C.CUSTOM, label: '阿嬤的滷蛋' }] });
  const [p] = C.view(await pass(pot)).people;
  assert.deepEqual([p.note, p.items[0].label], ['不要放香菜', '阿嬤的滷蛋']);
});

test('連結被截斷或打錯字，說得出是連結不完整', async () => {
  const code = await C.encode((await C.addFood(await start(), food('阿明', 1))).pot);
  await rejects(C.decode(code.slice(0, -20)), 'truncated');
  await rejects(C.decode(code.slice(0, 60) + (code[60] === 'A' ? 'B' : 'A') + code.slice(61)), 'truncated');
});

test('後面的人改不了前面的料，就算重算檢查碼也一樣', async () => {
  let pot = (await C.addFood(await start(), food('阿明', 1))).pot;
  pot = await pass(pot);
  const ming = [...pot.blocks.values()].find((b) => b.type === C.TYPE.FOOD);
  ming.raw = ming.raw.slice(); ming.raw[ming.raw.length - 1] = 9; // 牛肉偷換
  await rejects(C.decode(await C.encode(pot)), 'forged');
});

test('拿別把鑰匙簽不過', async () => {
  const a = await pass((await C.addFood(await start(), food('阿明', 1))).pot);
  const other = await start();
  const tip = C.tips(a)[0];
  a.batons.set(tip.id, [...other.batons.values()][0]);
  await assert.rejects((async () => C.decode(await C.encode((await C.addFood(a, food('路人', 2))).pot)))());
});

test('兩個人同時丟：併鍋後兩份都在，誰併結果都一樣，下一棒接得下去', async () => {
  const base = await C.encode((await C.addFood(await start(), food('主揪', 1))).pot);
  const a = await pass((await C.addFood(await C.decode(base), food('阿明', 2))).pot);
  const b = await pass((await C.addFood(await C.decode(base), food('小華', 3))).pot);
  const ab = C.merge(a, b), ba = C.merge(b, a);
  assert.deepEqual(C.order(ab).map((x) => x.id), C.order(ba).map((x) => x.id));
  assert.equal(C.view(ab).people.length, 3);
  const next = await pass((await C.addFood(await pass(ab), food('第四人', 4))).pot);
  assert.equal(C.view(next).people.length, 4);
  assert.equal(C.tips(next).length, 1);
});

test('不同鍋不能併', async () => { const a = await start(), b = await start(); assert.throws(() => C.merge(a, b), (e) => e.code === 'otherpot'); });

test('開鍋後才到的料算遲到，可以撿回來重開', async () => {
  const base = await pass((await C.addFood(await start(), food('主揪', 1))).pot);
  const slow = (await C.addFood(base, food('慢郎中', 2))).pot;
  const done = await pass((await C.sealPot(base, { name: '主揪', judge: 0 })).pot);
  const v = C.view(C.merge(done, slow));
  assert.deepEqual([v.sealed, v.people.length, v.late.map((p) => p.name)], [true, 1, ['慢郎中']]);
  const again = C.unseal(C.merge(done, slow));
  assert.deepEqual([C.view(again).sealed, C.view(again).people.length], [false, 2]);
  await C.sealPot(again, { name: '主揪', judge: 1 });
});

test('真人評審的結果可往返', async () => {
  let pot = (await C.addFood(await start(), food('阿明', 1))).pot;
  pot = await pass((await C.sealPot(pot, { name: '阿明', judge: C.HUMAN })).pot);
  assert.equal(C.view(pot).verdict, null);
  pot = await pass((await C.judgePot(pot, { name: '老闆', judge: C.HUMAN, scores: [8, 7, 3, 10], mvp: 0, culprit: 255, comment: '湯頭可以，人不行' })).pot);
  assert.deepEqual(C.view(pot).verdict.data.scores, [8, 7, 3, 10]);
});

test('貼整段聊天紀錄也撈得到連結', async () => {
  const a = await C.encode(await start()), b = await C.encode(await start());
  const chat = `14:02 阿明 換你 https://hotpot.sectools.tw/?openExternalBrowser=1#${a}\n14:03 小華：https://hotpot.sectools.tw/#${b}，快`;
  assert.deepEqual(C.findCodes(chat), [a, b]);
});

test('12 人滿桌，網址長度仍在聊天軟體可接受範圍', async () => {
  let pot = await start();
  for (let i = 0; i < 12; i++) pot = (await C.addFood(pot, { ...food('八個字的暱稱唷呵', 1, 2, 3, 4, 5), note: '這是一句留言' })).pot;
  const len = (await C.encode(pot)).length;
  assert.ok(len < 3200, String(len));
});
