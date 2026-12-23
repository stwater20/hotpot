// 路人鍋：每天一鍋，任何人都能進來丟。
//
// 沒有自己的資料庫，資料放在公開的 Nostr 中繼站(任何人可讀寫的 WebSocket 留言板)。
// 每次丟料用一把用完就丟的鑰匙簽名，不留身分。因為誰都能寫，內容只收「編號」：
// 暱稱和食材都從內建清單挑，陌生人沒辦法在這裡打字，收到看不懂的一律丟掉。
import { FOODS } from './foods.js';
import { LOOKS } from './looks.js';
import { hex } from './chain.js';

export const RELAYS = ['wss://nos.lol', 'wss://relay.damus.io', 'wss://relay.primal.net', 'wss://nostr.mom'];
export const TABLE = 8, PER = 4;
const KIND = 30078, APP = 'hotpot.sectools.tw';
const ADJ = ['剛下班的', '沒帶傘的', '還在加班的', '減肥中的', '迷路的', '剛睡醒的', '繳完房租的', '等公車的', '裝忙的', '餓了三小時的', '忘記密碼的', '假裝路過的', '不吃香菜的', '準時下班的', '欠睡的', '自帶碗筷的'];
const NOUN = ['水獺', '工程師', '石虎', '實習生', '藍鵲', '房客', '柴犬', '夜貓子', '黑熊', '會計', '鯨魚', '鄰居', '穿山甲', '客服', '海龜', '主揪'];
export const aliasOf = (n) => ADJ[n >> 4] + NOUN[n & 15];
export const randomAlias = () => crypto.getRandomValues(new Uint8Array(1))[0];

export const dayKey = (ms = Date.now()) => new Date(ms + 8 * 36e5).toISOString().slice(0, 10); // 台北時間換日
const dayStart = (day) => Date.parse(`${day}T00:00:00+08:00`) / 1000;
export const baseOfDay = (day) => Math.floor(dayStart(day) / 86400) % 6;
export const lookOfDay = (day) => Math.floor(dayStart(day) / 86400) % LOOKS.length; // 路人鍋每天換一國
const topic = (day) => `${APP}/${day}`;

const encodeDrop = (d) => `1.${d.alias}.${d.items.map((i) => i.f).join('-')}`;
export function parseDrop(text) {
  const m = /^1\.(\d{1,3})\.(\d{1,2}(?:-\d{1,2}){0,3})$/.exec(text); if (!m) return null;
  const alias = +m[1], items = m[2].split('-').map((f) => ({ f: +f }));
  return alias < 256 && items.length <= PER && items.every((i) => i.f < FOODS.length) ? { alias, items } : null;
}

/* ---------- BIP-340 Schnorr，Nostr 規定的簽章。鑰匙用完就丟，不必防側通道。 ---------- */
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
const mod = (a, m = P) => ((a % m) + m) % m;
const inv = (a) => { let [r, s, t, u] = [mod(a), P, 1n, 0n]; while (r) { const q = s / r; [r, s, t, u] = [s - q * r, r, u - q * t, t]; } return mod(u); };
const add = (a, b) => { if (!a) return b; if (!b) return a; if (a[0] === b[0] && a[1] !== b[1]) return null; const l = a[0] === b[0] ? mod(3n * a[0] * a[0] * inv(2n * a[1])) : mod((b[1] - a[1]) * inv(b[0] - a[0])); const x = mod(l * l - a[0] - b[0]); return [x, mod(l * (a[0] - x) - a[1])]; };
const mul = (p, k) => { let r = null; while (k) { if (k & 1n) r = add(r, p); p = add(p, p); k >>= 1n; } return r; };
const b32 = (n) => Uint8Array.from(n.toString(16).padStart(64, '0').match(/../g), (h) => parseInt(h, 16));
const big = (b) => BigInt('0x' + hex(b));
const utf = new TextEncoder();
const sha = async (...xs) => new Uint8Array(await crypto.subtle.digest('SHA-256', await new Blob(xs).arrayBuffer()));
const tagged = async (tag, ...xs) => { const t = await sha(utf.encode(tag)); return sha(t, t, ...xs); };
export async function schnorr(secret, msg, aux) {
  const d0 = big(secret), pt = mul(G, d0), d = pt[1] & 1n ? N - d0 : d0, px = b32(pt[0]);
  const t = b32(d ^ big(await tagged('BIP0340/aux', aux)));
  const k0 = mod(big(await tagged('BIP0340/nonce', t, px, msg)), N), rp = mul(G, k0), k = rp[1] & 1n ? N - k0 : k0, rx = b32(rp[0]);
  const e = mod(big(await tagged('BIP0340/challenge', rx, px, msg)), N);
  return { pub: hex(px), sig: hex(rx) + hex(b32(mod(k + e * d, N))) };
}
async function makeEvent(day, drop) {
  let secret; do secret = crypto.getRandomValues(new Uint8Array(32)); while (big(secret) === 0n || big(secret) >= N);
  const pubkey = hex(b32(mul(G, big(secret))[0]));
  const e = { pubkey, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [['d', topic(day)]], content: encodeDrop(drop) };
  const id = await sha(utf.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])));
  return { ...e, id: hex(id), sig: (await schnorr(secret, id, crypto.getRandomValues(new Uint8Array(32)))).sig };
}

/* ---------- 連線 ---------- */
export class PublicPot {
  constructor(day, { relays = RELAYS, onChange = () => {}, onState = () => {} } = {}) {
    Object.assign(this, { day, relays, onChange, onState, drops: new Map(), socks: [], up: 0, ready: false, closed: false });
    this.open();
  }
  open() {
    let waiting = this.relays.length;
    const settle = () => { if (this.ready) return; this.ready = true; this.onState(); this.onChange(); };
    const lost = (ws) => { if (ws.gone) return; ws.gone = true; if (ws.live) this.up--; if (!ws.eose && --waiting === 0) settle(); this.onState(); };
    setTimeout(() => { if (!this.closed) settle(); }, 6000);
    for (const url of this.relays) {
      let ws; try { ws = new WebSocket(url); } catch { waiting--; continue; }
      ws.acks = new Map(); this.socks.push(ws);
      ws.onopen = () => { ws.live = true; this.up++; const s = dayStart(this.day); ws.send(JSON.stringify(['REQ', 'pot', { kinds: [KIND], '#d': [topic(this.day)], since: s, until: s + 86400, limit: 400 }])); this.onState(); };
      ws.onmessage = ({ data }) => {
        let m; try { m = JSON.parse(data); } catch { return; }
        if (m[0] === 'EVENT') this.take(m[2]);
        else if (m[0] === 'OK') ws.acks.get(m[1])?.(m[2] === true);
        else if ((m[0] === 'EOSE' || m[0] === 'CLOSED') && !ws.eose) { ws.eose = true; if (--waiting === 0 || this.drops.size) settle(); }
      };
      ws.onclose = ws.onerror = () => lost(ws);
    }
  }
  take(e) {
    if (!e || typeof e.id !== 'string' || !/^[0-9a-f]{64}$/.test(e.id) || this.drops.has(e.id) || !Number.isInteger(e.created_at)) return;
    const s = dayStart(this.day), d = typeof e.content === 'string' && parseDrop(e.content);
    if (!d || e.created_at < s || e.created_at >= s + 86400 || e.created_at > Date.now() / 1000 + 300 || !e.tags?.some?.((t) => t[0] === 'd' && t[1] === topic(this.day))) return;
    this.drops.set(e.id, { id: e.id, time: Math.floor(e.created_at / 60), at: e.created_at, name: aliasOf(d.alias), note: '', items: d.items });
    if (this.ready) this.onChange();
  }
  /* 依時間切成一桌一桌，滿 8 個人就開鍋 */
  tables() {
    const all = [...this.drops.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), out = [];
    for (let i = 0; i < all.length; i += TABLE) out.push(all.slice(i, i + TABLE));
    if (this.day === dayKey() && (!out.length || out.at(-1).length === TABLE)) out.push([]);
    return out.map((people, i) => ({ no: i + 1, people, full: people.length === TABLE, done: people.length > 0 && (people.length === TABLE || this.day !== dayKey()) }));
  }
  async drop(d) {
    const e = await makeEvent(this.day, d), live = this.socks.filter((s) => s.readyState === 1);
    if (!live.length) return null;
    const oks = live.map((ws) => new Promise((res) => { ws.acks.set(e.id, res); setTimeout(() => res(false), 6000); ws.send(JSON.stringify(['EVENT', e])); }));
    const ok = await Promise.any(oks.map((p) => p.then((x) => x || Promise.reject()))).catch(() => false);
    if (!ok) return null;
    this.take(e); return e.id;
  }
  close() { this.closed = true; this.onChange = this.onState = () => {}; this.socks.forEach((s) => s.close()); }
}
