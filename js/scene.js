// 圓桌與鍋子：畫在一張 1000×1000 的 SVG 裡，食材會漂、會撞、會被攪拌。
import { INK, FACES, MYSTERY, foodOf, bodySvg, faceSvg } from './foods.js';

export const BASES = [
  { name: '麻辣鍋', soup: '#D8412F', deep: '#B32A20', oil: '#FF8A4A', desc: '辣到忘記煩惱' },
  { name: '昆布鍋', soup: '#EBCB7A', deep: '#D3AC52', oil: '#FFF0BF', desc: '清清白白做人' },
  { name: '番茄鍋', soup: '#F0704A', deep: '#D45230', oil: '#FFB38A', desc: '酸酸甜甜最安全' },
  { name: '牛奶鍋', soup: '#FFF0DA', deep: '#EBD2AE', oil: '#FFFFFF', desc: '濃到湯匙會站' },
  { name: '沙茶鍋', soup: '#C98A45', deep: '#A66A2B', oil: '#F0BE74', desc: '台灣人的靈魂' },
  { name: '鴛鴦鍋', soup: '#D8412F', deep: '#B32A20', oil: '#FF8A4A', soup2: '#FFF0DA', deep2: '#EBD2AE', oil2: '#FFFFFF', desc: '誰也不得罪' },
];
export const COLORS = ['#EE5A4F', '#2F7DD1', '#5FA843', '#F39A2D', '#8E63C7', '#E8609A', '#1E9C94', '#B8860B', '#5C6B7A', '#C2477F', '#3F9A5B', '#D9731A'];
const C = 500, POT = 326, R = 280, RING = 428, NS = 'http://www.w3.org/2000/svg';
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: true }; // 測試環境沒有 matchMedia
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rand = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const S_CURVE = `M${C} ${C - R}A${R / 2} ${R / 2} 0 0 1 ${C} ${C}A${R / 2} ${R / 2} 0 0 0 ${C} ${C + R}`;
const wall = Array.from({ length: 31 }, (_, i) => { // S 形隔板上的點，當成不會動的小石頭
  const t = i / 30, top = t < .5, a = top ? -Math.PI / 2 + t * 2 * Math.PI : -Math.PI / 2 - (t - .5) * 2 * Math.PI;
  return [C + Math.cos(a) * R / 2, (top ? C - R / 2 : C + R / 2) + Math.sin(a) * R / 2];
});
const CLOUD = 'M-60 30C-96 30-100-8-70-18C-76-54-34-66-16-46C-4-78 48-74 50-38C86-40 98 8 74 22C70 32 60 32 50 30Z';

export class Scene {
  constructor(svg, { onSeat, onDizzy } = {}) {
    this.svg = svg; this.onDizzy = onDizzy; this.bodies = []; this.onSeat = onSeat; this.t = 0;
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.innerHTML = ['table', 'fire', 'pot', 'soup', 'items', 'fx', 'steam', 'lid', 'seats'].map((l) => `<g data-l="${l}"></g>`).join('');
    this.l = Object.fromEntries([...svg.children].map((g) => [g.dataset.l, g]));
    this.#furniture(); this.#stir();
    svg.addEventListener('click', (e) => { const s = e.target.closest('[data-seat]'); if (s) this.onSeat?.(+s.dataset.seat); });
    svg.addEventListener('keydown', (e) => { const s = e.target.closest('[data-seat]'); if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.onSeat?.(+s.dataset.seat); } });
    const loop = (t) => { if (!svg.isConnected) return; if (!document.hidden) this.#step(Math.min(40, t - (this.t || t))); this.t = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  #furniture() {
    const petals = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2; return `<circle cx="${(C + Math.cos(a) * 472).toFixed(1)}" cy="${(C + Math.sin(a) * 472).toFixed(1)}" r="26"/>`; }).join('');
    this.l.table.innerHTML = `<circle cx="506" cy="514" r="486" fill="#2C6E5C" opacity=".28"/><g fill="#FFF6E0" stroke="${INK}" stroke-width="5">${petals}</g><circle cx="${C}" cy="${C}" r="474" fill="#FFF6E0"/><circle cx="${C}" cy="${C}" r="458" fill="#FFC94D"/><circle cx="${C}" cy="${C}" r="458" fill="none" stroke="#F2A93B" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/><circle cx="${C}" cy="${C}" r="372" fill="#F5B03A" opacity=".55"/>`;
    this.l.fire.innerHTML = Array.from({ length: 24 }, (_, i) => `<g transform="rotate(${i * 15} ${C} ${C})"><path class="flame" style="animation-delay:${-(i * 137 % 700)}ms" d="M${C - 22} 184C${C - 20} 160 ${C - 8} 158 ${C} ${i % 2 ? 136 : 144}C${C + 8} 158 ${C + 20} 160 ${C + 22} 184Z" fill="${i % 2 ? '#4FA3F0' : '#FF8A2B'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`).join('');
    this.l.pot.innerHTML = `<g fill="#AEBBC6" stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M186 440C140 436 128 462 128 500S140 564 186 560L186 530C164 532 160 522 160 500S164 468 186 470Z"/><path d="M814 440C860 436 872 462 872 500S860 564 814 560L814 530C836 532 840 522 840 500S836 468 814 470Z"/></g><circle cx="${C}" cy="${C}" r="${POT}" fill="#C9D4DC" stroke="${INK}" stroke-width="7"/><path d="M236 330A314 314 0 0 1 420 200" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/><path d="M770 660A314 314 0 0 1 640 776" fill="none" stroke="#97A6B2" stroke-width="12" stroke-linecap="round"/><circle cx="${C}" cy="${C}" r="${R + 14}" fill="#8B99A6" stroke="${INK}" stroke-width="5"/>`;
    this.l.steam.innerHTML = [[380, 300, .9], [610, 250, .7], [500, 420, 1.1]].map(([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="steam s${i}" d="${CLOUD}" fill="#fff"/></g>`).join('');
  }

  #soup(m) {
    const b = BASES[m.base], tints = this.bodies.map((x) => x.hidden ? null : foodOf(x.it).tint).filter(Boolean);
    const tint = (c) => tints.reduce((acc, t) => mix(acc, t, .09), c);
    const [soup, deep] = [tint(b.soup), tint(b.deep)], r = rand(m.base * 97 + 5);
    this.color = soup; this.color2 = b.soup2 ? tint(b.soup2) : null;
    const blobs = Array.from({ length: 16 }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * (R - 40), x = C + Math.cos(a) * d, y = C + Math.sin(a) * d; return `<ellipse cx="${x.toFixed()}" cy="${y.toFixed()}" rx="${(10 + r() * 22).toFixed()}" ry="${(7 + r() * 12).toFixed()}" fill="${b.soup2 && this.side(x, y) > 0 ? b.oil2 : b.oil}" opacity=".5"/>`; }).join('');
    const bits = Array.from({ length: 12 }, () => { const a = r() * 6.28, d = 60 + r() * (R - 90); return `<circle cx="${(C + Math.cos(a) * d).toFixed()}" cy="${(C + Math.sin(a) * d).toFixed()}" r="8" fill="none" stroke="#5FA843" stroke-width="5"/>`; }).join('');
    const bubbles = Array.from({ length: 14 }, (_, i) => { const a = r() * 6.28, d = Math.sqrt(r()) * (R - 24); return `<circle class="bubble" style="animation-delay:${-(i * 311 % 2600)}ms" cx="${(C + Math.cos(a) * d).toFixed()}" cy="${(C + Math.sin(a) * d).toFixed()}" r="${(9 + r() * 13).toFixed()}" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="3"/>`; }).join('');
    const half = b.soup2 ? `<path d="${S_CURVE}A${R} ${R} 0 0 0 ${C} ${C - R}Z" fill="${this.color2}"/>` : '';
    this.l.soup.innerHTML = `<circle cx="${C}" cy="${C}" r="${R}" fill="${soup}"/>${half}<circle cx="${C}" cy="${C}" r="${R - 9}" fill="none" stroke="${b.soup2 ? INK : deep}" stroke-width="18" opacity="${b.soup2 ? .13 : .45}"/>${blobs}${bits}${bubbles}${b.soup2 ? `<path d="${S_CURVE}" fill="none" stroke="${INK}" stroke-width="22"/><path d="${S_CURVE}" fill="none" stroke="#C9D4DC" stroke-width="13"/>` : ''}<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="${INK}" stroke-width="5"/>`;
  }
  side(x, y) { // >0 在右側淺色湯（鴛鴦鍋）
    const top = y < C, cy = top ? C - R / 2 : C + R / 2, inside = Math.hypot(x - C, y - cy) < R / 2;
    return (top ? (inside ? -1 : x - C) : (inside ? 1 : x - C));
  }

  /* model: { base, seats, people:[{name, items, id, hidden}], next, lid, focus } */
  set(m) {
    const first = !this.m; this.m = m;
    const want = m.people.flatMap((p, k) => p.items.map((it, i) => ({ key: `${p.id}/${it.u ?? i}`, it, who: k, hidden: !!p.hidden })));
    const old = new Map(this.bodies.map((b) => [b.key, b])), n = Math.max(1, want.length);
    this.size = Math.max(92, Math.min(165, Math.sqrt(Math.PI * R * R / n) * .98));
    this.bodies.filter((b) => !want.some((w) => w.key === b.key && w.it.f === b.it.f)).forEach((b) => b.el.remove());
    this.bodies = want.map((w, i) => {
      const had = old.get(w.key);
      if (had && had.it.f === w.it.f && had.hidden === w.hidden) { had.who = w.who; return had; }
      had?.el.remove();
      const a = i * 2.39996 + 1, d = (R - this.size * .5) * Math.sqrt((i + .5) / Math.max(n, 6));
      const b = { ...w, x: C + Math.cos(a) * d, y: C + Math.sin(a) * d, vx: 0, vy: 0, ph: i * 1.7, mood: '', dizzy: 0 };
      b.el = document.createElementNS(NS, 'g');
      const food = w.hidden ? MYSTERY : foodOf(w.it);
      b.el.innerHTML = `<g>${bodySvg(food)}<g data-face></g>${w.it.f === 255 && !w.hidden ? flag(w.it.label) : ''}</g><ellipse data-water cx="50" cy="93" rx="46" ry="13" opacity=".72"/><path d="M14 89C28 81 72 81 86 89" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
      b.food = food; this.l.items.append(b.el);
      if (!first && w.fresh !== false) this.splash(b.x, b.y);
      return b;
    });
    this.#soup(m); this.#seats(m); this.#lid(m.lid);
    this.svg.classList.toggle('focusing', m.focus != null);
    this.bodies.forEach((b) => b.el.setAttribute('opacity', m.focus == null || m.focus === b.who ? 1 : .22));
    if (first || calm.matches) for (let i = 0; i < 160; i++) this.#physics(16, true);
    this.#paint();
  }

  #seats(m) {
    const n = Math.max(m.seats, m.people.length), big = n > 9 ? .86 : 1;
    this.seatAt = [];
    this.l.seats.innerHTML = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + i / n * Math.PI * 2, x = C + Math.cos(a) * RING, y = C + Math.sin(a) * (RING - 4), p = m.people[i], me = i === m.next;
      this.seatAt.push([x, y]);
      const at = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${big})"`;
      if (!p) return `<g ${at} class="${me ? 'seat-next' : ''}"><circle r="42" fill="${me ? '#fff' : '#FFDD8A'}" stroke="${INK}" stroke-width="5" stroke-dasharray="${me ? '0' : '9 10'}"/>${me ? `<text y="13" text-anchor="middle" font-size="36" font-weight="900" fill="#D9341F" class="lbl">你</text>` : `<path d="M-13 0H13M0-13V13" stroke="${INK}" stroke-width="6" stroke-linecap="round" opacity=".45"/>`}</g>`;
      const c = COLORS[i % COLORS.length], food = p.hidden ? MYSTERY : foodOf(p.items[0] ?? { f: 255 }), w = labelWidth(p.name, 29) + 26, dx = (Math.max(w / 2 * big - 8, Math.min(1008 - w / 2 * big, x)) - x) / big; // 長名牌往桌子內側挪，手機才不會被切掉
      return `<g ${at} data-seat="${i}" role="button" tabindex="0" aria-label="${esc(p.name)}丟了什麼" class="seat${m.focus === i ? ' on' : ''}"><circle cx="3" cy="7" r="46" fill="${INK}" opacity=".18"/><circle r="46" fill="#fff" stroke="${INK}" stroke-width="5"/><circle r="36" fill="${c}" stroke="${INK}" stroke-width="3"/><g transform="translate(-32 -40) scale(.64)">${p.items.length ? bodySvg(food) + faceSvg(food, p.mood ?? 'idle') : ''}</g><g class="tag" data-tag="${esc(p.name)}"><rect x="${dx - w / 2}" y="22" width="${w}" height="42" rx="12" fill="#fff" stroke="${INK}" stroke-width="4"/><text class="lbl" x="${dx}" y="53" text-anchor="middle" font-size="29" font-weight="700" fill="${INK}">${esc(p.name)}</text></g></g>`;
    }).join('');
  }

  #lid(on) {
    if (!!on === this.lidOn) return; this.lidOn = !!on;
    this.l.lid.innerHTML = on ? `<g class="lid"><circle cx="${C}" cy="${C + 8}" r="${POT + 8}" fill="${INK}" opacity=".2"/><circle cx="${C}" cy="${C}" r="${POT + 6}" fill="#DCE5EB" stroke="${INK}" stroke-width="8"/><circle cx="${C}" cy="${C}" r="268" fill="none" stroke="#AEBBC6" stroke-width="8"/><circle cx="${C}" cy="${C}" r="196" fill="none" stroke="#C3CED6" stroke-width="6"/><path d="M262 400A262 262 0 0 1 400 262" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round"/><g transform="translate(${C} ${C + 98}) scale(3)">${FACES.bath(INK)}</g><circle cx="${C}" cy="${C - 10}" r="62" fill="#E23D2E" stroke="${INK}" stroke-width="8"/><path d="M470 462A44 44 0 0 1 500 448" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g>` : '';
  }
  async liftLid() {
    const lid = this.l.lid.firstElementChild; if (!lid) return;
    if (!calm.matches) {
      for (let i = 0; i < 12; i++) this.puff(C + Math.cos(i / 12 * 6.28) * 210, C + Math.sin(i / 12 * 6.28) * 210, i * 25);
      await lid.animate([{ transform: 'none' }, { transform: 'translate(0,-30px) scale(1.06)', offset: .25 }, { transform: 'translate(620px,-900px) rotate(140deg) scale(1.2)' }], { duration: 950, easing: 'cubic-bezier(.5,0,.7,.4)' }).finished.catch(() => {});
    }
    this.m.lid = false; this.#lid(false);
    this.bodies.forEach((b) => { b.dizzy = 500; b.mood = ''; const a = Math.atan2(b.y - C, b.x - C); b.vx += Math.cos(a) * .25; b.vy += Math.sin(a) * .25; });
  }
  puff(x, y, delay = 0) {
    const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${x} ${y})`);
    g.innerHTML = `<path d="${CLOUD}" fill="#fff" stroke="${INK}" stroke-width="4"/>`; this.l.fx.append(g);
    g.firstChild.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1, offset: .3 }, { transform: 'translateY(-160px) scale(2.2)', opacity: 0 }], { duration: 1500, delay, easing: 'ease-out', fill: 'both' }).finished.then(() => g.remove(), () => {});
  }
  splash(x, y, word) {
    if (calm.matches) return;
    const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', `translate(${x} ${y})`);
    const drops = Array.from({ length: 9 }, (_, i) => `<path d="M0-10C7 0 7 8 0 8S-7 0 0-10Z" fill="${this.color2 && this.side(x, y) > 0 ? this.color2 : this.color ?? '#fff'}" stroke="${INK}" stroke-width="3" data-a="${i / 9 * 6.28}"/>`).join('');
    g.innerHTML = `<ellipse rx="60" ry="42" fill="none" stroke="#fff" stroke-width="8"/>${drops}${word ? `<text text-anchor="middle" font-size="68" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="14" stroke-linejoin="round" paint-order="stroke">${word}</text>` : ''}`;
    this.l.fx.append(g);
    g.querySelector('ellipse').animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 700, easing: 'ease-out', fill: 'both' });
    g.querySelectorAll('[data-a]').forEach((d) => { const a = +d.dataset.a, k = 85 + (a * 53 % 45); d.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 0 }, { transform: `translate(${Math.cos(a) * k * .7}px,${Math.sin(a) * k * .5 - 70}px) scale(1.2)`, opacity: 1, offset: .45 }, { transform: `translate(${Math.cos(a) * k}px,${Math.sin(a) * k * .7 + 10}px) scale(.2)` }], { duration: 620, easing: 'ease-out', fill: 'both' }); });
    g.querySelector('text')?.animate([{ transform: 'translateY(0) scale(.2) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(-80px) scale(1.15) rotate(-8deg)', opacity: 1, offset: .3 }, { transform: 'translateY(-96px) scale(1) rotate(-8deg)', opacity: 1, offset: .75 }, { transform: 'translateY(-130px) scale(.9) rotate(-8deg)', opacity: 0 }], { duration: 950, fill: 'both' });
    setTimeout(() => g.remove(), 1000);
    for (const b of this.bodies) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d > 1 && d < 190) { b.vx += dx / d * .22; b.vy += dy / d * .22; } }
  }
  react(key, mood, ms = 900) { const b = this.bodies.find((x) => x.key === key); if (b) { b.react = mood; b.until = performance.now() + ms; } }

  #stir() {
    let last = null; const svg = this.svg;
    const at = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.l.table.getScreenCTM().inverse()); return [p.x, p.y]; };
    svg.addEventListener('pointerdown', (e) => { const p = at(e); if (Math.hypot(p[0] - C, p[1] - C) < R && !this.lidOn) { last = p; } });
    svg.addEventListener('pointermove', (e) => {
      const p = at(e); if (e.pointerType === 'mouse' && !last) last = p; if (!last || this.lidOn) return;
      const dx = p[0] - last[0], dy = p[1] - last[1], hard = e.buttons || e.pointerType !== 'mouse' ? 1 : .3; last = p; this.stirred = true;
      for (const b of this.bodies) { const d = Math.hypot(b.x - p[0], b.y - p[1]); if (d < 170) { const f = (1 - d / 170) * .022 * hard; b.vx += dx * f; b.vy += dy * f; } }
    });
    for (const k of ['pointerup', 'pointerleave', 'pointercancel']) svg.addEventListener(k, () => { last = null; });
  }
  #physics(dt, settling) {
    const rad = this.size * .43, max = R - this.size * .36, duo = !!BASES[this.m.base].soup2, B = this.bodies;
    for (const b of B) {
      const dx = b.x - C, dy = b.y - C, d = Math.hypot(dx, dy) || 1;
      if (!settling) { b.vx += (-dy / d) * .00006 * dt + Math.sin(this.t / 1900 + b.ph) * .00004 * dt; b.vy += (dx / d) * .00006 * dt + Math.cos(this.t / 2300 + b.ph) * .00004 * dt; }
      const drag = Math.pow(.997, dt); b.vx *= drag; b.vy *= drag;
      const sp = Math.hypot(b.vx, b.vy); if (sp > 1.1) { b.vx *= 1.1 / sp; b.vy *= 1.1 / sp; }
      if (sp > .42 && !settling) b.dizzy = 1500;
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    if (!settling && this.stirred) { const n = B.filter((b) => b.dizzy > 1200).length; if (n > 5) this.onDizzy?.(n); }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, o = rad * 2 - d;
      if (o > 0) { const k = o * .09 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
    }
    for (const b of B) {
      if (duo) for (const [wx, wy] of wall) { const dx = b.x - wx, dy = b.y - wy, d = Math.hypot(dx, dy) || .01, o = rad * .92 + 10 - d; if (o > 0) { b.x += dx / d * o * .3; b.y += dy / d * o * .3; } }
      const dx = b.x - C, dy = b.y - C, d = Math.hypot(dx, dy);
      if (d > max) { b.x = C + dx / d * max; b.y = C + dy / d * max; const vn = (b.vx * dx + b.vy * dy) / d; if (vn > 0) { b.vx -= 1.5 * vn * dx / d; b.vy -= 1.5 * vn * dy / d; } }
    }
  }
  #step(dt) { if (!this.m || calm.matches || !dt) return; this.#physics(dt); this.#paint(dt); }
  #paint(dt = 0) {
    const now = performance.now(), s = this.size / 100;
    for (const b of this.bodies) {
      b.dizzy = Math.max(0, b.dizzy - dt);
      const mood = b.until > now ? b.react : b.dizzy > 0 ? 'dizzy' : this.m.moods?.[b.key] ?? 'bath';
      if (mood !== b.mood) { b.mood = mood; b.el.querySelector('[data-face]').innerHTML = faceSvg(b.food, mood); }
      const c = this.color2 && this.side(b.x, b.y) > 0 ? this.color2 : this.color;
      if (c !== b.c) { b.c = c; b.el.querySelector('[data-water]').setAttribute('fill', c); }
      const bob = calm.matches ? 0 : Math.sin(this.t / 620 + b.ph) * 4, rot = Math.sin(this.t / 900 + b.ph) * 5 + b.vx * 16;
      b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${(b.y + bob).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)}) translate(-50 -50)`);
    }
  }
  zoom(on) { this.svg.setAttribute('viewBox', on ? '130 130 740 740' : '0 0 1000 1000'); } // 手機丟料時拉近
  center() { const r = this.svg.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  /* 給海報用：不含文字的靜態 SVG，加上名牌座標 */
  snapshot(px) {
    const c = this.svg.cloneNode(true);
    c.querySelectorAll('[data-l="lid"],[data-l="fx"],[data-l="steam"]').forEach((g) => g.replaceChildren());
    c.querySelectorAll('.bubble').forEach((b, i) => { if (i % 2) b.remove(); });
    const z = this.l.table.getScreenCTM().inverse(), tags = [...this.svg.querySelectorAll('.lbl')].map((t) => {
      const m = z.multiply(t.getScreenCTM()), p = new DOMPoint(+(t.getAttribute('x') ?? 0), +(t.getAttribute('y') ?? 0)).matrixTransform(m);
      return { text: t.textContent, x: p.x, y: p.y, size: t.getAttribute('font-size') * Math.hypot(m.a, m.b), fill: t.getAttribute('fill') };
    });
    c.setAttribute('viewBox', '0 0 1000 1000');
    c.querySelectorAll('.lbl').forEach((t) => t.remove());
    c.setAttribute('xmlns', NS); c.setAttribute('width', px); c.setAttribute('height', px); c.removeAttribute('class');
    return { svg: new XMLSerializer().serializeToString(c), tags };
  }
}
export const labelWidth = (s, size) => Array.from(s).reduce((w, c) => w + (/[\u0000-\u024f]/.test(c) ? .58 : 1), 0) * size;
/* 自己帶的料插一支小旗子寫名字 */
function flag(text) {
  const w = Math.max(30, labelWidth(text, 15) + 12);
  return `<path d="M50 24V-10" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><rect x="${50 - w / 2}" y="-20" width="${w}" height="24" rx="4" fill="#fff" stroke="${INK}" stroke-width="3"/><text class="lbl" x="50" y="-3" text-anchor="middle" font-size="15" font-weight="900" fill="#D9341F">${esc(text)}</text>`;
}
