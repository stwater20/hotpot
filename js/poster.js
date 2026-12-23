// 把開鍋結果畫成一張 1080×1440 的圖，方便丟回群組。
import { dimsOf, tierOf } from './judge.js';
const INK = '#3A1F2B', FONT = '"Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif';
const load = (svg) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
// 標點不放在行首，寧可稍微凸出去
function wrapText(c, text, max, lines) {
  const out = []; let cur = '';
  for (const ch of text) { if (c.measureText(cur + ch).width > max && !'。，、！？」）…'.includes(ch)) { out.push(cur); cur = ''; } cur += ch; }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].slice(0, -1) + '…'; }
  return out;
}
export async function drawPoster(scene, { title, people, verdict, footer }) {
  const W = 1080, H = 1440, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d');
  const words = title + people.join('') + verdict.say.join('') + verdict.judge + '甩鍋大會分鮮味火候均衡膽識花樣驚喜掌廚評審神好吃還行勉強報警傳說離譜夠怪太乖正常、0123456789';
  await Promise.all([500, 900].map((w) => document.fonts.load(`${w} 40px ${FONT}`, words))).catch(() => {});
  const text = (s, x, y, size, { w = 900, fill = INK, align = 'left' } = {}) => { c.font = `${w} ${size}px ${FONT}`; c.fillStyle = fill; c.textAlign = align; c.fillText(s, x, y); };
  const box = (x, y, w, h, r, fill, line = 6) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } };
  c.fillStyle = scene.look.floor; c.fillRect(0, 0, W, H);
  c.font = `900 60px ${FONT}`; const tw = Math.min(W - 120, c.measureText(title).width + 100);
  const { svg, tags } = scene.snapshot(860), pot = await load(svg), px = 110, py = 128, k = .86;
  c.drawImage(pot, px, py, 860, 860);
  tags.forEach((t) => text(t.text, px + t.x * k, py + t.y * k, t.size * k, { align: 'center', fill: t.fill }));
  box((W - tw) / 2, 34, tw, 98, 28, '#fff'); text(title, W / 2, 104, 60, { align: 'center' });
  box(50, 1000, W - 100, 372, 30, '#fff');
  text(String(verdict.score), 90, 1148, 150); c.font = `900 150px ${FONT}`; text('分', 100 + c.measureText(String(verdict.score)).width, 1146, 44);
  dimsOf(verdict.dark).forEach((d, i) => { const x = 92 + (i % 2) * 190, y = 1200 + Math.floor(i / 2) * 48; text(d.name, x, y, 28, { fill: '#75566A' }); text(String(verdict.dims[d.id]), x + 74, y, 32); });
  const face = await load(verdict.art.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '));
  c.drawImage(face, 470, 1020, 130, 130); text(verdict.judge, 612, 1072, 36);
  c.font = `500 32px ${FONT}`; let y = 1186;
  for (const ln of wrapText(c, verdict.say.slice(0, 3).join(''), 500, 3)) { text(ln, 480, y, 32, { w: 500 }); y += 43; }
  c.strokeStyle = '#F3B4AB'; c.lineWidth = 4; c.beginPath(); c.moveTo(84, 1296); c.lineTo(W - 84, 1296); c.stroke();
  let names = '掌廚：' + people.join('、'), size = 32; c.font = `900 ${size}px ${FONT}`; while (c.measureText(names).width > W - 180 && size > 20) c.font = `900 ${--size}px ${FONT}`;
  text(wrapText(c, names, W - 180, 1)[0], 90, 1346, size);
  const tier = tierOf(verdict.score, verdict.dark); c.save(); c.translate(920, 1076); c.rotate(-.23); c.strokeStyle = tier.color; for (const [r, w] of [[82, 7], [70, 3]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } text(tier.name, 0, 18, 52, { align: 'center', fill: tier.color }); c.restore();
  text(footer, W / 2, 1418, 28, { align: 'center' });
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/png'));
}
