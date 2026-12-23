// 本機用的假 Nostr 中繼站，資料只在記憶體。node tests/relay.mjs [port]
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
export function startRelay(port = 7447) {
  const events = [], socks = new Set();
  const frame = (s) => { const b = Buffer.from(s), n = b.length; const h = n < 126 ? Buffer.from([0x81, n]) : Buffer.from([0x81, 126, n >> 8, n & 255]); return Buffer.concat([h, b]); };
  const match = (f, e) => (!f.kinds || f.kinds.includes(e.kind)) && (!f['#d'] || e.tags.some((t) => t[0] === 'd' && f['#d'].includes(t[1]))) && (!f.since || e.created_at >= f.since) && (!f.until || e.created_at <= f.until);
  const srv = createServer();
  srv.on('upgrade', (req, so) => {
    so.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    const c = { so, subs: new Map() }; socks.add(c); let buf = Buffer.alloc(0);
    const say = (m) => so.writable && so.write(frame(JSON.stringify(m)));
    c.say = say; so.on('close', () => socks.delete(c)); so.on('error', () => {});
    so.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= 6) {
        let n = buf[1] & 127, o = 2; if (n === 126) { n = buf.readUInt16BE(2); o = 4; }
        if (buf.length < o + 4 + n) return;
        const op = buf[0] & 15, mask = buf.subarray(o, o + 4), body = Buffer.from(buf.subarray(o + 4, o + 4 + n)).map((x, i) => x ^ mask[i % 4]); buf = buf.subarray(o + 4 + n);
        if (op === 8) return so.end(); if (op !== 1) continue;
        const m = JSON.parse(body.toString());
        if (m[0] === 'REQ') { c.subs.set(m[1], m[2]); events.filter((e) => match(m[2], e)).forEach((e) => say(['EVENT', m[1], e])); say(['EOSE', m[1]]); }
        if (m[0] === 'EVENT') { events.push(m[1]); say(['OK', m[1].id, true, '']); for (const x of socks) for (const [id, f] of x.subs) if (match(f, m[1])) x.say(['EVENT', id, m[1]]); }
      }
    });
  });
  return new Promise((ok) => srv.listen(port, () => ok({ port: srv.address().port, events, close: () => { for (const c of socks) c.so.destroy(); srv.close(); } })));
}
if (import.meta.main) { const r = await startRelay(+(process.argv[2] ?? 7447)); console.log('fake relay ws://localhost:' + r.port); }
