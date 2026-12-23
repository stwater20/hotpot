import test from 'node:test';
import assert from 'node:assert/strict';
import { PublicPot, schnorr, parseDrop, aliasOf, dayKey, TABLE } from '../js/public.js';
import { startRelay } from './relay.mjs';
const h = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));

test('Schnorr 簽章符合 BIP-340 官方測試向量', async () => {
  for (const [sk, aux, msg, pub, sig] of [
    ['0'.repeat(63) + '3', '0'.repeat(64), '0'.repeat(64), 'F9308A019258C31049344F85F89D5229B531C845836F99B08601F113BCE036F9', 'E907831F80848D1069A5371B402410364BDF1C5F8307B0084C55F1CE2DCA821525F66A4A85EA8B71E482A74F382D2CE5EBEEE8FDB2172F477DF4900D310536C0'],
    ['B7E151628AED2A6ABF7158809CF4F3C762E7160F38B4DA56A784D9045190CFEF', '0'.repeat(63) + '1', '243F6A8885A308D313198A2E03707344A4093822299F31D0082EFA98EC4E6C89', 'DFF1D77F2A671C5F36183726DB2341BE58FEAE1DA2DECED843240F7B502BA659', '6896BD60EEAE296DB48A229FF71DFE071BDE413E6D43F917DC8DCF8C78DE33418906D11AC976ABCCB20B091292BFF4EA897EFCB639EA871CFA95F6DE339E4B0A'],
  ]) assert.deepEqual(await schnorr(h(sk), h(msg), h(aux)), { pub: pub.toLowerCase(), sig: sig.toLowerCase() });
});
test('陌生人只能送編號，任何文字或超量都丟掉', () => {
  assert.deepEqual(parseDrop('1.7.0-12-40'), { alias: 7, items: [{ f: 0 }, { f: 12 }, { f: 40 }] });
  for (const bad of ['<img src=x>', '1.300.1', '1.1.99', '1.1.1-2-3-4-5', '1.1.', '1.1.1 髒話', '2.1.1']) assert.equal(parseDrop(bad), null, bad);
  assert.equal(new Set(Array.from({ length: 256 }, (_, i) => aliasOf(i))).size, 256);
});
test('路人鍋：別人丟的會即時出現，滿桌換下一桌，偽造的內容不收', async () => {
  const relay = await startRelay(0), relays = [`ws://localhost:${relay.port}`], open = () => new Promise((ok) => { const p = new PublicPot(dayKey(), { relays, onChange: () => ok(p) }); });
  const a = await open(), b = await open();
  for (let i = 0; i <= TABLE; i++) assert.ok(await a.drop({ alias: i, items: [{ f: i }] }));
  await new Promise((r) => setTimeout(r, 80));
  assert.deepEqual(b.tables().map((t) => [t.people.length, t.done]), [[TABLE, true], [1, false]]);
  b.take({ ...relay.events[0], id: 'f'.repeat(64), content: '髒話' }); assert.equal(b.drops.size, TABLE + 1);
  a.close(); b.close(); relay.close();
});
