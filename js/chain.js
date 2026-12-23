// 揪團鍋的接力鏈。整鍋資料都在網址 # 後面，沒有伺服器。
//
// 每個人的料是一個「區塊」。連結裡帶著一把一次性私鑰(接力棒)：
//   收到連結的人用它簽自己的區塊，同時產生下一把鑰匙，再把新的私鑰放進新連結。
// 所以後面的人改不了前面的料，因為他手上沒有前面那把鑰匙。
// 兩個人同時丟會分岔成兩條，區塊記的是「所有已知的末端」，因此可以像 git 一樣併回來。

const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: true });
const subtle = globalThis.crypto?.subtle;
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', hash: 'SHA-256' };
const DOMAIN = enc.encode('sectools-hotpot/1');

export const TYPE = { GENESIS: 0, FOOD: 1, SEAL: 2, JUDGE: 3 };
export const LIMIT = { blocks: 60, name: 8, pot: 12, note: 24, custom: 6, comment: 60, items: 8, seats: 12 };
export const CUSTOM = 255; // 自己帶的料
export const HUMAN = 255; // 真人評審
const EPOCH_MIN = Date.UTC(2026, 0, 1) / 60000;

export class PotError extends Error {
  constructor(code) { super(code); this.code = code; }
}

/* ---------- bytes ---------- */
class Writer {
  constructor() { this.a = []; }
  u8(n) { this.a.push(n & 255); return this; }
  varint(n) { while (n > 127) { this.a.push((n & 127) | 128); n = Math.floor(n / 128); } this.a.push(n); return this; }
  bytes(b) { for (const x of b) this.a.push(x); return this; }
  str(s) { const b = enc.encode(s); return this.varint(b.length).bytes(b); }
  done() { return Uint8Array.from(this.a); }
}
class Reader {
  constructor(b) { this.b = b; this.i = 0; }
  need(n) { if (this.i + n > this.b.length) throw new PotError('truncated'); }
  u8() { this.need(1); return this.b[this.i++]; }
  varint() { let n = 0, m = 1; for (let k = 0; k < 6; k++) { const x = this.u8(); n += (x & 127) * m; if (x < 128) return n; m *= 128; } throw new PotError('broken'); }
  bytes(n) { this.need(n); return this.b.slice(this.i, this.i += n); }
  str() { try { return dec.decode(this.bytes(this.varint())); } catch (e) { throw e instanceof PotError ? e : new PotError('broken'); } }
  get end() { return this.i === this.b.length; }
}
const concat = (...xs) => { const w = new Writer(); xs.forEach((x) => w.bytes(x)); return w.done(); };
export const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (b) => new Uint8Array(await subtle.digest('SHA-256', b));
export function b64(bytes) {
  let s = ''; for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64(s) {
  try { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); } catch { throw new PotError('truncated'); }
}

/* ---------- 文字清理：長度以「字」計，去掉控制字元與雙向覆寫 ---------- */
export function clean(s, max) {
  const t = String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cs}\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/gu, ' ').replace(/\s+/g, ' ').trim();
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter('zh-Hant').segment(t), (x) => x.segment) : Array.from(t);
  return seg.slice(0, max).join('').trim();
}

/* ---------- P-256 公鑰壓縮，每人省 32 bytes ---------- */
const P = 2n ** 256n - 2n ** 224n + 2n ** 192n + 2n ** 96n - 1n;
const B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
const pow = (b, e) => { let r = 1n; b %= P; while (e) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; };
const toBig = (b) => BigInt('0x' + hex(b));
const fromBig = (n) => Uint8Array.from(n.toString(16).padStart(64, '0').match(/../g), (h) => parseInt(h, 16));
export function compress(raw) { return concat([2 + (raw[64] & 1)], raw.slice(1, 33)); }
export function decompress(c) {
  if (c[0] !== 2 && c[0] !== 3) throw new PotError('broken');
  const x = toBig(c.slice(1));
  if (x >= P) throw new PotError('broken');
  const y2 = (((x * x % P) * x - 3n * x + B) % P + P) % P;
  let y = pow(y2, (P + 1n) / 4n);
  if (y * y % P !== y2) throw new PotError('broken');
  if (Number(y & 1n) !== (c[0] & 1)) y = P - y;
  return concat([4], c.slice(1), fromBig(y));
}
async function newKey() {
  const k = await subtle.generateKey(ALG, true, ['sign', 'verify']);
  const raw = new Uint8Array(await subtle.exportKey('raw', k.publicKey));
  const jwk = await subtle.exportKey('jwk', k.privateKey);
  return { pub: compress(raw), d: unb64(jwk.d) };
}
async function sign(d, pub, msg) {
  const raw = decompress(pub);
  const jwk = { kty: 'EC', crv: 'P-256', d: b64(d), x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)), ext: true };
  const k = await subtle.importKey('jwk', jwk, ALG, false, ['sign']);
  return new Uint8Array(await subtle.sign(SIGN, k, msg));
}
async function verify(pub, sig, msg) {
  try {
    const k = await subtle.importKey('raw', decompress(pub), ALG, false, ['verify']);
    return await subtle.verify(SIGN, k, sig, msg);
  } catch { return false; }
}

/* ---------- 區塊 ---------- */
function encodePayload(type, p) {
  const w = new Writer();
  if (type === TYPE.GENESIS) w.u8((p.blind ? 1 : 0) | (p.look & 31) << 1).u8(p.base).u8(p.seats).u8(p.per).str(clean(p.name, LIMIT.pot));
  if (type === TYPE.FOOD) {
    w.str(clean(p.name, LIMIT.name)).str(clean(p.note, LIMIT.note)).u8(p.items.length);
    for (const it of p.items) { w.u8(it.f); if (it.f === CUSTOM) w.str(clean(it.label, LIMIT.custom)); }
  }
  if (type === TYPE.SEAL) w.str(clean(p.name, LIMIT.name)).u8(p.judge);
  if (type === TYPE.JUDGE) {
    w.str(clean(p.name, LIMIT.name)).u8(p.judge);
    if (p.judge === HUMAN) { p.scores.forEach((s) => w.u8(s)); w.u8(p.mvp).u8(p.culprit).str(clean(p.comment, LIMIT.comment)); }
  }
  return w.done();
}
function decodePayload(type, bytes) {
  const r = new Reader(bytes);
  const bad = (c) => { if (c) throw new PotError('broken'); };
  const text = (max) => { const s = r.str(); bad(s !== clean(s, max)); return s; };
  let p;
  if (type === TYPE.GENESIS) {
    const flags = r.u8(); // 第 0 位是盲丟，再上面五位是桌面風格
    p = { blind: (flags & 1) === 1, look: flags >> 1 & 31, base: r.u8(), seats: r.u8(), per: r.u8(), name: text(LIMIT.pot) };
    bad(p.base > 5 || p.seats < 2 || p.seats > LIMIT.seats || p.per < 1 || p.per > LIMIT.items || !p.name);
  } else if (type === TYPE.FOOD) {
    p = { name: text(LIMIT.name), note: text(LIMIT.note), items: [] };
    const n = r.u8(); bad(!p.name || n < 1 || n > LIMIT.items);
    for (let i = 0; i < n; i++) { const f = r.u8(); const it = { f }; if (f === CUSTOM) { it.label = text(LIMIT.custom); bad(!it.label); } p.items.push(it); }
  } else if (type === TYPE.SEAL) {
    p = { name: text(LIMIT.name), judge: r.u8() };
  } else if (type === TYPE.JUDGE) {
    p = { name: text(LIMIT.name), judge: r.u8() };
    if (p.judge === HUMAN) {
      p.scores = [r.u8(), r.u8(), r.u8(), r.u8()]; bad(p.scores.some((s) => s > 10) || !p.name);
      p.mvp = r.u8(); p.culprit = r.u8(); p.comment = text(LIMIT.comment);
    }
  } else bad(true);
  bad(!r.end);
  return p;
}
const signedBytes = (b) => {
  const w = new Writer().bytes(DOMAIN).u8(b.type).u8(b.parents.length);
  b.parents.forEach((id) => w.bytes(Uint8Array.from(id.match(/../g), (h) => parseInt(h, 16))));
  return w.varint(b.time).varint(b.raw.length).bytes(b.raw).bytes(b.pub).done();
};
const now = () => Math.floor(Date.now() / 60000 - EPOCH_MIN);
export const toDate = (t) => new Date((t + EPOCH_MIN) * 60000);

/* ---------- 鍋 ----------
   pot = { id, blocks: Map<id, block>, batons: Map<id, privateKey> } */
const wrap = (blocks, batons) => ({ id: [...blocks.values()].find((b) => b.type === TYPE.GENESIS).id, blocks, batons });

export async function createPot({ name, base, seats, per, blind = false, look = 0 }) {
  const raw = encodePayload(TYPE.GENESIS, { name, base, seats, per, blind, look });
  const key = await newKey();
  const b = { type: TYPE.GENESIS, parents: [], time: now(), raw, data: decodePayload(TYPE.GENESIS, raw), pub: key.pub, sig: null };
  b.id = hex(await sha(signedBytes(b)));
  return wrap(new Map([[b.id, b]]), new Map([[b.id, key.d]]));
}

export function tips(pot, type = null) {
  const used = new Set();
  for (const b of pot.blocks.values()) b.parents.forEach((p) => used.add(p));
  return order(pot).filter((b) => !used.has(b.id) && (type === null || b.type === type));
}

/* 固定排序：父先子後，同層看時間再看 id。每個人併出來的順序都一樣。 */
export function order(pot) {
  const left = new Set(pot.blocks.values()), done = new Set(), out = [];
  while (left.size) {
    const ready = [...left].filter((b) => b.parents.every((p) => done.has(p)));
    if (!ready.length) throw new PotError('broken');
    ready.sort((a, b) => a.time - b.time || (a.id < b.id ? -1 : 1));
    out.push(ready[0]); done.add(ready[0].id); left.delete(ready[0]);
  }
  return out;
}

async function append(pot, type, data, among) {
  const ends = among.map((b) => b.id);
  const signer = ends.find((id) => pot.batons.has(id)) ?? order(pot).reverse().find((b) => pot.batons.has(b.id))?.id;
  if (!signer) throw new PotError('nobaton');
  if (pot.blocks.size >= LIMIT.blocks) throw new PotError('full');
  const parents = [...new Set([signer, ...ends])];
  const raw = encodePayload(type, data);
  const key = await newKey();
  const floor = Math.max(...parents.map((p) => pot.blocks.get(p).time));
  const b = { type, parents, time: Math.max(now(), floor), raw, data: decodePayload(type, raw), pub: key.pub };
  const msg = signedBytes(b);
  b.id = hex(await sha(msg));
  b.sig = await sign(pot.batons.get(signer), pot.blocks.get(signer).pub, msg);
  return { pot: wrap(new Map(pot.blocks).set(b.id, b), new Map(pot.batons).set(b.id, key.d)), id: b.id };
}
export const addFood = (pot, data) => append(pot, TYPE.FOOD, data, tips(pot));
export const sealPot = (pot, data) => append(pot, TYPE.SEAL, data, tips(pot));
export function judgePot(pot, data) {
  const s = view(pot).seal; if (!s) throw new PotError('broken');
  return append(pot, TYPE.JUDGE, data, [s]);
}

/* ---------- 網址 ---------- */
export async function encode(pot) {
  const list = order(pot), at = new Map(list.map((b, i) => [b.id, i]));
  const w = new Writer().u8(1).u8(list.length);
  for (const b of list) {
    w.u8(b.type << 5 | b.parents.length);
    b.parents.forEach((p) => w.u8(at.get(p)));
    w.varint(b.time).varint(b.raw.length).bytes(b.raw).bytes(b.pub);
    if (b.type !== TYPE.GENESIS) w.bytes(b.sig);
  }
  const holder = [...list].reverse().find((b) => pot.batons.has(b.id));
  if (holder) w.u8(at.get(holder.id)).bytes(pot.batons.get(holder.id)); else w.u8(255);
  const body = w.done();
  // 尾巴固定一個字母 z：聊天軟體切網址時不會吃掉 - 或 _，也能一眼看出連結有沒有被截斷
  return b64(concat(body, (await sha(body)).slice(0, 3))) + 'z';
}

export async function decode(code) {
  if (!subtle) throw new PotError('nocrypto');
  if (!/^[A-Za-z0-9_-]{40,}z$/.test(code)) throw new PotError('truncated');
  const all = unb64(code.slice(0, -1)), body = all.slice(0, -3);
  if (hex((await sha(body)).slice(0, 3)) !== hex(all.slice(-3))) throw new PotError('truncated');
  const r = new Reader(body);
  if (r.u8() !== 1) throw new PotError('version');
  const n = r.u8(), list = [], checks = [];
  if (!n || n > LIMIT.blocks) throw new PotError('broken');
  for (let i = 0; i < n; i++) {
    const head = r.u8(), type = head >> 5, np = head & 31;
    const idx = Array.from({ length: np }, () => r.u8());
    if ((type === TYPE.GENESIS) !== (i === 0) || (i > 0 && !np) || (i === 0 && np) || idx.some((k) => k >= i) || new Set(idx).size !== np) throw new PotError('broken');
    const time = r.varint(), raw = r.bytes(r.varint()), pub = r.bytes(33), sig = i ? r.bytes(64) : null;
    const b = { type, parents: idx.map((k) => list[k].id), time, raw, data: decodePayload(type, raw), pub, sig };
    if (type === TYPE.JUDGE && list[idx[0]].type !== TYPE.SEAL) throw new PotError('broken');
    const msg = signedBytes(b);
    b.id = hex(await sha(msg));
    if (i) checks.push(verify(list[idx[0]].pub, sig, msg));
    list.push(b);
  }
  if ((await Promise.all(checks)).includes(false)) throw new PotError('forged');
  const batons = new Map(), h = r.u8();
  if (h !== 255) { if (h >= n) throw new PotError('broken'); batons.set(list[h].id, r.bytes(32)); }
  if (!r.end) throw new PotError('broken');
  return wrap(new Map(list.map((b) => [b.id, b])), batons);
}

export const samePot = (a, b) => a.id === b.id;
export function merge(a, b) {
  if (!samePot(a, b)) throw new PotError('otherpot');
  return wrap(new Map([...a.blocks, ...b.blocks]), new Map([...a.batons, ...b.batons]));
}
/* 拆掉封蓋，把沒趕上的料撿回來重開 */
export function unseal(pot) {
  const keep = [...pot.blocks].filter(([, b]) => b.type <= TYPE.FOOD), ids = new Set(keep.map(([id]) => id));
  return wrap(new Map(keep), new Map([...pot.batons].filter(([id]) => ids.has(id))));
}
/* 從一整段聊天紀錄裡撈出所有火鍋連結 */
export const findCodes = (text) => [...new Set([...String(text).matchAll(/#([A-Za-z0-9_-]{40,}z)(?![A-Za-z0-9_-])/g)].map((m) => m[1]))];

/* ---------- 給畫面用的整理 ---------- */
export function view(pot) {
  const list = order(pot), g = list[0];
  const verdictOf = (s) => list.find((b) => b.type === TYPE.JUDGE && b.parents[0] === s.id);
  const seals = list.filter((b) => b.type === TYPE.SEAL);
  const seal = seals.find(verdictOf) ?? seals[0] ?? null;
  let foods = list.filter((b) => b.type === TYPE.FOOD), late = [];
  if (seal) {
    const inside = new Set(), walk = [seal.id];
    while (walk.length) { const id = walk.pop(); if (inside.has(id)) continue; inside.add(id); walk.push(...pot.blocks.get(id).parents); }
    late = foods.filter((b) => !inside.has(b.id)); foods = foods.filter((b) => inside.has(b.id));
  }
  const people = (xs) => xs.map((b) => ({ id: b.id, name: b.data.name, note: b.data.note, items: b.data.items, time: b.time }));
  return {
    id: pot.id, code: pot.id.slice(0, 4).toUpperCase(), ...g.data, time: g.time, people: people(foods), late: people(late),
    seal, verdict: seal ? verdictOf(seal) ?? null : null, sealed: !!seal, open: seal?.data ?? null,
  };
}
