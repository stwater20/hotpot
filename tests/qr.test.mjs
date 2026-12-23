import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { qrMatrix, qrSvg } from '../js/qr.js';

// 這四張圖用 macOS 的 CIDetector 掃過，內容一字不差。之後改程式只要雜湊不變就還掃得到。
const GOLD = [[20, 25, '54dd49e4c5bd'], [300, 61, '99bc1c77abec'], [1221, 117, '5548a68fbe9d'], [2288, 157, '9c7e8a34323d']];
test('QR Code：輸出和掃描驗證過的圖一致', () => {
  for (const [n, size, hash] of GOLD) { const m = qrMatrix(`https://hotpot.sectools.tw/#${'aB3-_'.repeat(600)}`.slice(0, n)); assert.equal(m.length, size); assert.equal(createHash('sha256').update(m.map((r) => r.join('')).join('')).digest('hex').slice(0, 12), hash, `${n} 字`); }
});
test('QR Code：裝不下時回傳空值，不會畫出壞掉的圖', () => { assert.equal(qrMatrix('x'.repeat(2953)).length, 177); assert.equal(qrMatrix('x'.repeat(2954)), null); assert.equal(qrSvg('x'.repeat(2954)), ''); });
