import * as C from './chain.js';
import { FOODS, MENU, SECRET, CATS, BAG, foodOf, nameOf, foodSvg } from './foods.js';
import { LOOKS, DARK, lookOf, lookSvg } from './looks.js';
import { Scene, BASES } from './scene.js';
import { JUDGES, DEMON, HUMAN_ART, dimsOf, DISHES, autoJudge, verdictOf, tierOf, span } from './judge.js';
import { dailyOf, judgeDaily, dailyPot, bestOf, starsOf, streakOf, ROUNDS, EACH, TRIES, ROUND_NAMES } from './daily.js';
import { qrSvg } from './qr.js';
import { drawPoster } from './poster.js';
import { PublicPot, dayKey, baseOfDay, lookOfDay, aliasOf, randomAlias, TABLE, PER } from './public.js';
import { sound, setSound, sfx } from './audio.js';
import { BADGES, unlock, onToss, onVerdict, badgesHtml, badgeSvg, badgeOf, giftText, open, count, learn, dishes, setUnlockHandler } from './badges.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app'), panel = $('#panel'), over = $('#over');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)');
const scene = new Scene($('#scene'), { onSeat: (i) => { S.focus = S.focus === i ? null : i; S.redraw?.(); }, onDizzy: (n) => n >= 8 && unlock('stir'), onLook: (l) => { document.documentElement.style.setProperty('--floor', l.floor); $('meta[name=theme-color]').content = l.floor; } });
const S = { pot: null, v: null, picks: [], name: '', note: '', cat: 'meat', focus: null, redraw: null, pub: null, table: null, uid: 0, alias: null };

/* ---------- 這台裝置記得的鍋 ---------- */
const store = {
  read(k, d) { try { return JSON.parse(localStorage.getItem('hotpot:' + k)) ?? d; } catch { return d; } },
  write(k, v) { try { localStorage.setItem('hotpot:' + k, JSON.stringify(v)); } catch { /* 無痕模式或空間滿了，少了記憶但還是能玩 */ } },
};
const memo = (id) => store.read('pots', {})[id] ?? { mine: [] };
async function remember(pot, patch = {}) {
  const all = store.read('pots', {}), v = C.view(pot);
  all[pot.id] = { ...memo(pot.id), code: await C.encode(pot), name: v.name, n: v.people.length, seats: v.seats, sealed: v.sealed, at: Date.now(), ...patch };
  const keep = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, 24);
  store.write('pots', Object.fromEntries(keep));
}

/* ---------- 小工具 ---------- */
let toastTimer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200); }
const shake = (el) => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
// openExternalBrowser=1 會讓 LINE 用手機原本的瀏覽器開，才記得住你丟過什麼、也存得了圖
const urlOf = (code) => `${location.origin}${location.pathname}?openExternalBrowser=1#${code}`;
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 改用舊方法 */ }
  const t = Object.assign(document.createElement('textarea'), { value: text }); t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
  const ok = document.execCommand('copy'); t.remove(); return ok;
}
async function send(text, done) {
  if (touch && navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  toast(await copy(text) ? done : '這個瀏覽器不讓我複製，請長按下面的連結');
}
const food = (f, mood) => foodSvg(f, mood, 'class="food"');
const itemsHtml = (p) => `<div class="d">${p.items.map((it) => `<span title="${esc(nameOf(it))}">${food(foodOf(it))}</span>`).join('')}</div>`;
const listNames = (p) => p.items.map(nameOf).join('、');
function show(view, html) { app.className = `is-${view}`; panel.innerHTML = html; over.innerHTML = ''; zoom(); if (small.matches) scrollTo(0, 0); }
const small = matchMedia('(max-width: 860px)'), zoom = () => scene.zoom(small.matches && app.classList.contains('is-toss'));
small.addEventListener('change', zoom);
const isDark = (v) => v?.look === DARK;
const metaHtml = (v) => `<div class="meta"><span>桌號 ${v.code}</span><span>${BASES[v.base].name}</span><span>${v.people.length}/${Math.max(v.seats, v.people.length)} 人</span><span>每人 ${v.per} 樣</span>${isDark(v) ? '<span>黑暗鍋</span>' : ''}${v.blind ? '<span>盲丟</span>' : ''}</div>`;
const NEIGHBORS = [['麵', '半夜四點牛肉麵', 'beef-noodle-4am'], ['蛋', '資安威脅扭蛋機', 'gacha-sho'], ['火', '火車駕駛模擬', 'train'], ['跳', '計程車跳表估算', 'taxi']];
const adsHtml = (title, place) => `<aside class="ads"><h3>${title}</h3><ul>${NEIGHBORS.map(([s, n, h]) => `<li><a href="https://${h}.sectools.tw/?utm_source=hotpot&utm_medium=referral&utm_campaign=${place}" target="_blank" rel="noopener"><i aria-hidden="true">${s}</i><span>${n}</span></a></li>`).join('')}</ul><a class="all" href="https://sectools.tw/tools/?utm_source=hotpot&utm_medium=referral&utm_campaign=${place}" target="_blank" rel="noopener">看 SecTools.tw 全部作品</a></aside>`;

/* ---------- 社群分享 ----------
   LINE 傳給朋友，帶整鍋的連結。公開平台只帶分數和網站首頁，不會把大家的暱稱貼出去。 */
const lineUrl = (text) => (touch ? `https://line.me/R/share?text=${encodeURIComponent(text)}` : `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(text.split('\n').at(-1))}&text=${encodeURIComponent(text.split('\n')[0])}`);
const linkBtn = (href, label) => `<a class="btn" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
function socialHtml(v, r, pub) {
  const home = `${location.origin}/${S.card.text ? '#daily' : ''}`, enc = encodeURIComponent, text = S.card.text ?? `我們煮了一鍋${isDark(v) ? '黑暗鍋' : ''}「${v.name}」，${r.score} 分，${tierOf(r.score, r.dark).name}。\n${r.judge}：「${r.say[0]}」\n\n換你來甩鍋 👉`;
  return `<div><h3>分享到</h3><div class="social">${linkBtn(lineUrl(pub ? `${S.card.text ? text.split('\n').slice(0, 2).join(' ') : text.split('\n')[0]}\n${home}` : finalText()), 'LINE')}${linkBtn(`https://www.facebook.com/sharer/sharer.php?u=${enc(home)}`, 'Facebook')}${linkBtn(`https://www.threads.net/intent/post?text=${enc(`${text} ${home}`)}`, 'Threads')}${linkBtn(`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(home)}`, 'X')}</div><p class="hint">${pub ? '分享只帶分數和網站網址' : 'LINE 會帶上整鍋的連結，其他平台只帶分數和網站網址，不會公開暱稱'}。貼文記得附上存好的圖片。</p></div>`;
}
const finalText = () => { const { v, r } = S.card; return `🍲「${v.name}」開鍋！${r.score} 分，${tierOf(r.score, r.dark).name}。${r.judge}：「${r.say[0]}」\n${urlOf(memo(v.id).code)}`; };

/* ---------- 桌面風格：達成成就才換得到，選了哪個記在這台裝置 ---------- */
const myLook = () => { const i = store.read('look', 0); return LOOKS[i] && open(LOOKS[i]) ? i : 0; };
const howTo = (x) => { const b = badgeOf(x.need); return `達成「${b.name}」就能拿到：${b.how}`; };
const looksHtml = (now) => `<div class="looks">${LOOKS.map((l, i) => `<button type="button" data-act="look" data-v="${i}" aria-pressed="${i === now}" class="${open(l) ? '' : 'locked'}" aria-label="${l.name}${open(l) ? '' : '，還沒解鎖'}" title="${l.name}">${lookSvg(l)}<span>${l.name}</span></button>`).join('')}</div><p class="hint" id="lookhint">${lookOf(now).name}</p>`;
function pickLook(b) {
  const i = +b.dataset.v, l = LOOKS[i], ok = open(l); $('#lookhint').textContent = ok ? l.name : `${l.name}還鎖著。${howTo(l)}`;
  if (!ok) return shake(b);
  store.write('look', i); panel.querySelectorAll('[data-act=look]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  if (S.draft) { S.draft.look = i; S.draft.draw(); } else S.redraw?.();
}

/* ---------- 成就 ---------- */
const queue = []; let popping = false;
setUnlockHandler((b) => { queue.push(b); syncBadges(); if (!popping) popNext(); });
function popNext() {
  const b = queue.shift(), el = $('#unlock'); if (!b) { popping = false; return; } popping = true;
  el.innerHTML = `<span class="sticker">${badgeSvg(b)}</span><span><small>解鎖成就</small><b>${b.name}</b>${giftText(b) ? `<span class="gift">拿到 ${giftText(b)}</span>` : ''}</span>`; el.classList.add('on');
  setTimeout(() => { el.classList.remove('on'); setTimeout(popNext, 350); }, giftText(b) ? 4200 : 2600);
}
function syncBadges() { $('#nb').textContent = count(); }
function trophies() {
  S.pot = S.v = null;
  show('badges', `<div class="slip stack">${shelfTabs('badges')}<h1>成就 ${count()}/${BADGES.length}</h1><p>達成成就會送桌面風格和隱藏食材。紀錄存在這個瀏覽器裡，換裝置或清除瀏覽資料就會重來。</p><div class="f">桌面風格 ${LOOKS.filter(open).length}/${LOOKS.length}${looksHtml(myLook())}</div>${badgesHtml()}<button class="btn red wide" data-act="new">去開一鍋</button><button class="link" data-act="home">回首頁</button></div>`);
  S.redraw = () => scene.set({ base: 2, look: myLook(), seats: 6, people: DEMO, next: 5, lid: false, focus: S.focus }); S.redraw();
}

const shelfTabs = (now) => `<div class="tabs shelf">${[['badges', '成就'], ['dishes', '隱藏菜圖鑑']].map(([id, n]) => `<button type="button" data-act="${id}" aria-pressed="${id === now}">${n}</button>`).join('')}</div>`;
function cookbook() {
  S.pot = S.v = null; const mine = new Set(dishes()), got = DISHES.filter((d) => mine.has(d.name)).length;
  show('dishes', `<div class="slip stack">${shelfTabs('dishes')}<h1>隱藏菜 ${got}/${DISHES.length}</h1><p>特定的料湊在同一鍋，開鍋時就會變成一道隱藏菜。有的加分，有的扣分。只要你也丟了料，湊到的就會記在這裡。</p>
    <ul class="dishes">${DISHES.map((d) => { const ok = mine.has(d.name); return `<li class="${ok ? 'got' : ''}"><span class="art">${d.art.map((f) => food(f, ok ? 'love' : 'idle')).join('')}</span><span><b>${ok ? d.name : '？？？'}</b><small>${ok ? d.text : d.hint}</small></span>${ok ? `<i class="${d.pts < 0 ? 'neg' : ''}">${d.pts > 0 ? '+' : '−'}${Math.abs(d.pts)}</i>` : ''}</li>`; }).join('')}</ul>
    <button class="btn red wide" data-act="new">去開一鍋試試</button><button class="btn yel wide" data-act="daily">煮今日菜單</button><button class="link" data-act="home">回首頁</button></div>`);
  S.redraw = () => scene.set({ base: 5, look: myLook(), seats: 6, people: DEMO, next: 5, lid: false, focus: S.focus }); S.redraw();
}

/* ---------- 今日菜單：一個人分三輪煮，大家每天拿到同一題 ---------- */
const dayText = (day) => `${+day.slice(5, 7)} 月 ${+day.slice(8)} 日`;
const starsHtml = (n) => `<span class="stars" role="img" aria-label="${n} 顆星">${[0, 1, 2].map((i) => `<svg viewBox="0 0 40 40" class="${i < n ? 'on' : ''}" aria-hidden="true"><path d="M20 3L25 14.5L37.5 15.8L28 24L31 36.5L20 30L9 36.5L12 24L2.5 15.8L15 14.5Z"/></svg>`).join('')}</span>`;
const dailyLog = () => store.read('daily', {});
const dailyMeta = (d, t) => `<div class="meta"><span>${dayText(d.day)}</span><span>${BASES[d.base].name}</span><span>評審：${JUDGES[d.who].name}</span><span>第 ${t}/${TRIES} 次</span></div>`;
function daily(again = false) {
  const day = dayKey(), d = dailyOf(day), log = dailyLog()[day];
  S.pot = S.v = null; S.isPub = false;
  if (log && !(again && log.n < TRIES)) return dailyDone(d, log);
  S.daily = { ...d, round: 0, rounds: [], n: (log?.n ?? 0) + 1 }; S.per = EACH; dailyRound();
}
const ROUND_TIPS = ['這一輪煮最久，留給耐煮的料。', '煮到一半，不趕時間的料放這裡。', '快開鍋了，秒熟的現在丟剛剛好。'];
function dailyRound() {
  const d = S.daily; S.picks = [];
  show('toss', `<form class="slip" data-form="daily">${dailyMeta(d, d.n)}<h2>${d.round ? `${ROUND_NAMES[d.round]}下鍋` : '今日菜單'}</h2>
    <p class="lead" style="margin-bottom:10px">${d.round ? ROUND_TIPS[d.round] : `冰箱有 ${d.fridge.length} 樣料，分三輪各丟 ${EACH} 樣，剩下的不用。今天大家拿到的題目都一樣。${JUDGES[d.who].name}${JUDGES[d.who].tag}。`}</p>
    <div id="menu" class="fridge"></div><div class="bar"><div class="with"><div id="plates" style="flex:1"></div><button class="btn red">${d.round < ROUNDS - 1 ? `${ROUND_NAMES[d.round]}下鍋` : '開鍋'}</button></div></div></form>`);
  S.redraw = drawToss; drawToss(); const t = $('.panel .slip'); if (d.round && !small.matches) t.scrollIntoView({ block: 'nearest' });
}
const fridgeHtml = () => { const used = S.daily.rounds.flat(); return `<div class="menu">${S.daily.fridge.map((i) => (used.includes(i) ? `<button type="button" disabled>${food(FOODS[i])}<span>${FOODS[i].short ?? FOODS[i].name}</span><span class="ck">${ROUND_NAMES[used.indexOf(i) / EACH | 0]}</span></button>` : foodBtn(i))).join('')}</div>`; };
const dailyPeople = () => dailyPot(S.daily, S.daily.rounds).people;
async function submitDaily() {
  const d = S.daily; if (S.picks.length < EACH) { shake($('.plates')); return toast(`這一輪要丟滿 ${EACH} 樣，還差 ${EACH - S.picks.length} 樣`); }
  d.rounds.push(S.picks.map((p) => p.f)); d.round++; if (d.round < ROUNDS) { sfx('pass'); return dailyRound(); }
  const r = judgeDaily(d, d.rounds), top = Math.max(r.score, bestOf(d).score), stars = starsOf(r.score, top), all = dailyLog(), old = all[d.day];
  const log = { n: d.n, top, score: Math.max(r.score, old?.score ?? 0), stars: Math.max(stars, old?.stars ?? 0), rounds: old && old.score >= r.score ? old.rounds : d.rounds };
  store.write('daily', Object.fromEntries(Object.entries({ ...all, [d.day]: log }).sort().slice(-400)));
  onToss(d.rounds.flat().map((f) => ({ f })), { base: d.base }); unlock('daily', ...(stars === 3 ? ['star3'] : []), ...(streakOf(dailyLog(), d.day) >= 3 ? ['streak'] : []));
  dailyReveal(d, d.rounds, r, { ...log, now: stars }, false);
}
const dailyDone = (d, log) => dailyReveal(d, log.rounds, judgeDaily(d, log.rounds), { ...log, now: log.stars }, true);
function dailyReveal(d, rounds, r, log, seen) {
  const v = { ...dailyPot(d, rounds), look: myLook(), name: `${+d.day.slice(5, 7)}/${+d.day.slice(8)} 今日菜單`, code: '', late: [] };
  S.daily = null;
  reveal({ v, r, seen, pub: true, daily: true, html: (fresh) => dailyHtml(d, v, r, log, fresh), done: () => { if (r.score >= 88) unlock('god'); if (r.score < 40) unlock('crash'); if (r.combos.some((c) => c.pts > 0)) unlock('combo'); } });
}
function dailyHtml(d, v, r, log, fresh) {
  const left = TRIES - log.n, run = streakOf(dailyLog(), d.day), best = left ? null : bestOf(d), main = left && log.score < log.top;
  S.card.text = `🍲 甩鍋大會 ${v.name}\n${'⭐'.repeat(log.stars) || '🥢'} ${log.score} 分（今天最高 ${log.top} 分），試了 ${log.n} 次`; S.card.cooks = [store.read('name', '') || '我'];
  return `<div class="slip stack">${dailyMeta(d, log.n)}<h2>${log.now === 3 ? (r.score >= log.top ? '今天的最高分，沒有人能比你高' : '三顆星，主廚站起來鼓掌') : log.now === 2 ? '兩顆星，離最高分只差一點' : log.now === 1 ? '一顆星，有煮出味道了' : left ? '沒有星星，換個順序試試' : '這鍋沒有星星，明天換新菜單'}</h2>
    <div class="score"><div class="num">${r.score}<small>分</small></div>${starsHtml(log.now)}</div>
    <p>今天的最高分是 ${log.top} 分${log.score > r.score ? `，你目前最好 ${log.score} 分` : ''}。${run > 1 ? `已經連續 ${run} 天開伙。` : ''}</p>
    ${dimsHtml(r)}${sayHtml(r)}${comboHtml(r, fresh)}
    ${main ? `<button class="btn red big wide" data-act="dailyagain">再煮一次（還有 ${left} 次）</button>` : ''}<button class="btn ${main ? '' : 'red big'} wide" data-act="sharedaily">${touch && navigator.share ? '傳成績給朋友' : '複製成績'}</button>
    ${left && !main ? `<button class="btn wide" data-act="dailyagain">再煮一次（還有 ${left} 次）</button>` : ''}${log.score > r.score ? '<button class="link" data-act="dailybest">看我今天最好的那一鍋</button>' : ''}
    ${left ? '' : `<p class="hint">今天的 ${TRIES} 次用完了，半夜 12 點換新菜單。</p><details><summary>看 ${best.score} 分怎麼煮</summary><div class="stack">${whoHtml(dailyPot(d, best.rounds).people)}</div></details>`}
    <button class="btn wide" data-act="poster">${touch && navigator.share ? '傳成圖片' : '存成圖片'}</button>
    <div><h3>你怎麼煮的</h3>${whoHtml(v.people)}</div>
    ${socialHtml(v, r, true)}<button class="btn yel wide" data-act="new">找朋友一起煮一鍋</button></div>${adsHtml('等明天的菜單，先去隔壁攤', 'daily')}`;
}

/* ---------- 路由 ---------- */
async function route() {
  S.pub?.close(); S.pub = null; S.focus = null; S.redraw = null; S.draft = null; S.daily = null; S.picks = []; if ($('#qr').open) $('#qr').close();
  const h = location.hash.slice(1);
  if (!h) return home();
  if (h === 'new') return create();
  if (h === 'dark') return create(true);
  if (h === 'badges') return trophies();
  if (h === 'dishes') return cookbook();
  if (h === 'daily') return daily();
  if (/^public(\/|$)/.test(h)) return lobby(h.split('/')[1]);
  try { await enter(await C.decode(h)); } catch (e) { if (!(e instanceof C.PotError)) console.error(e); broken(e.code, h); }
}
const go = (hash) => { if (location.hash === hash || (!hash && !location.hash)) route(); else location.hash = hash; };
async function setPot(pot, patch) { S.pot = pot; S.v = C.view(pot); await remember(pot, patch); history.replaceState(null, '', '#' + await C.encode(pot)); }

async function enter(pot) {
  // 這台裝置看過同一鍋的另一個版本時自動併起來，所以分岔的鍋傳一傳就會自己合好
  const old = memo(pot.id), before = C.view(pot);
  let mine;
  if (old.code) { try { mine = await C.decode(old.code); } catch { /* 舊資料壞了就算了 */ } }
  if (mine && before.sealed) { const v = C.view(C.merge(pot, mine)); S.lateFrom = v.late.length ? C.merge(pot, mine) : null; } else S.lateFrom = null;
  if (mine && !before.sealed) {
    if (C.view(mine).sealed) { await setPot(mine); toast('這鍋已經開了，直接帶你看結果'); return stage(); }
    const had = before.people.length; pot = C.merge(pot, mine);
    const extra = C.view(pot).people.filter((p) => !before.people.some((q) => q.id === p.id));
    if (had && extra.length && extra.length < C.view(pot).people.length && before.people.some((p) => !C.view(mine).people.some((q) => q.id === p.id))) unlock('merge');
    if (had && extra.length) toast(`自動併鍋：${extra.map((p) => p.name).join('、')}的料也在裡面了`);
  }
  await setPot(pot); stage();
}
function stage() {
  const v = S.v, m = memo(v.id);
  if (v.sealed) return v.open.judge === C.HUMAN && !v.verdict ? judging() : final();
  if (m.mine.some((id) => v.people.some((p) => p.id === id)) || v.people.length >= v.seats) return passing();
  tossing();
}

/* ---------- 首頁 ---------- */
const DEMO = [['阿明', [0, 11]], ['小華', [20, 5]], ['雪莉', [23, 14]], ['老王', [40]], ['Kevin', [4, 45]]].map(([name, f], i) => ({ id: 'demo' + i, name, items: f.map((x) => ({ f: x })) }));
const todayText = () => { const d = dailyOf(dayKey()), log = dailyLog()[d.day], run = streakOf(dailyLog(), d.day); return log ? `今天 ${log.score} 分${run > 1 ? `，連續 ${run} 天` : ''}` : `一個人就能煮，今天是${BASES[d.base].name}${run ? `，已連續 ${run} 天` : ''}`; };
function home() {
  S.pot = S.v = null;
  const recent = Object.values(store.read('pots', {})).sort((a, b) => b.at - a.at).slice(0, 5);
  show('home', `<div class="slip home stack">
    <h1>甩鍋大會</h1>
    <p>你先開鍋，丟幾樣想吃的（或不想吃的），再把鍋甩給下一位。大家的料都在同一鍋裡，最後掀鍋蓋，看好不好吃、誰要背鍋。</p>
    <button class="btn red big wide" data-act="new">揪團開一鍋</button>
    <button class="btn yel wide today" data-act="daily"><span>今日菜單<small>${todayText()}</small></span>${starsHtml(dailyLog()[dayKey()]?.stars ?? 0)}</button>
    <button class="btn wide" data-act="public">去路人鍋湊一腳</button>
    <p class="hint">揪團鍋只有拿到連結的人進得來。路人鍋每天換一鍋，誰都能丟。<a href="guide/">怎麼玩、怎麼拿高分</a></p>
    <ol class="how">
      <li>${food(FOODS[0], 'idle')}<span><b>選料下鍋。</b>耐煮的早點丟，秒熟的晚點丟，火候會算分。</span></li>
      <li>${food(FOODS[40], 'idle')}<span><b>把鍋甩出去。</b>一條連結傳給下一位。兩個人同時丟也沒關係，鍋子會自己併起來。</span></li>
      <li>${food(FOODS[34], 'love')}<span><b>掀鍋蓋。</b>找真人來評，或請阿嬤、密探、隔壁的貓試吃，選出 MVP 和背鍋俠。</span></li>
      <li>${food(FOODS.find((f) => f.key === 'pandabun'), 'bath')}<span><b>解鎖各國桌面。</b>達成成就就能換上壽喜燒、部隊鍋、冬蔭等 ${LOOKS.length} 種風格，還送 ${SECRET.length} 樣隱藏食材。<a href="#badges" data-act="badges">看成就</a></span></li>
      <li>${food(FOODS.find((f) => f.key === 'duckblood'), 'love')}<span><b>湊隱藏菜。</b>${DISHES.length} 道菜等你湊出來，已經找到 ${dishes().length} 道。<a href="#dishes" data-act="dishes">翻圖鑑</a></span></li>
      <li>${food(FOODS.find((f) => f.key === 'durian'), 'love')}<span><b>挑戰黑暗鍋。</b>藍白拖、榴槤、霜淇淋盡量丟，由深夜大魔王評分，越離譜分數越高。<a href="#dark" data-act="dark">開一鍋黑暗的</a></span></li>
    </ol>
    ${recent.length ? `<div><h3>你參加過的鍋</h3><ul class="recent">${recent.map((r) => `<li><a href="#${esc(r.code)}"><b>${esc(r.name)}</b><span>${r.sealed ? '已開鍋' : `${r.n}/${r.seats} 人`}</span></a></li>`).join('')}</ul></div>` : ''}
    ${mergeHtml('有人傳連結給你？')}
  </div>`);
  scene.set({ base: 0, look: myLook(), seats: 6, people: DEMO, next: 5, lid: false });
  S.redraw = () => scene.set({ base: 0, look: myLook(), seats: 6, people: DEMO, next: 5, lid: false, focus: S.focus });
}
const mergeHtml = (title) => `<details><summary>${title}</summary><div class="stack"><p class="hint">把連結貼進來，一次貼好幾條也行，整段聊天紀錄直接貼上都可以。同一鍋的會自動併在一起。</p><textarea id="paste" aria-label="火鍋連結" placeholder="貼上連結或聊天紀錄"></textarea><button class="btn wide" data-act="merge">併鍋</button></div></details>`;
async function mergePasted() {
  const codes = C.findCodes($('#paste').value), good = [];
  for (const c of codes) { try { good.push(await C.decode(c)); } catch { /* 下面統一回報 */ } }
  if (!good.length) { shake($('#paste')); return toast(codes.length ? '這些連結都壞了，請對方重新複製一次' : '裡面沒有找到火鍋連結'); }
  const target = S.pot && !S.v.sealed ? S.pot : good[0], same = good.filter((p) => C.samePot(p, target)), had = S.pot ? S.v.people.length : 0;
  if (!same.length) return toast('這是另一鍋的連結，不能併進來');
  const pot = same.reduce((a, b) => C.merge(a, b), target), other = good.length - same.length;
  if (S.pot) { await setPot(pot); stage(); const n = S.v.people.length - had; if (n > 0) unlock('merge'); toast(n > 0 ? `併好了，多了 ${n} 個人的料` : '這些料本來就在鍋裡了'); } else { await enter(pot); if (other) toast('貼了不同的鍋，先開第一鍋'); }
}

/* ---------- 開新鍋 ---------- */
const POT_NAMES = ['週五加班鍋', '發薪日痛快鍋', '颱風天宅家鍋', '不想煮飯鍋', '專案上線鍋', '減肥前最後一鍋', '房東漲價鍋', '前任結婚鍋', '月底吃土鍋', '跨年暖胃鍋'];
const DARK_NAMES = ['後果自負鍋', '友情考驗鍋', '冰箱清倉鍋', '先不要問鍋', '明天請假鍋', '胃藥贊助鍋', '深夜失控鍋', '誰帶拖鞋鍋'];
const potName = (dark, not) => { const a = (dark ? DARK_NAMES : POT_NAMES).filter((n) => n !== not); return a[Math.floor(Math.random() * a.length)]; };
function create(dark = false) {
  const st = { base: 0, seats: 6, look: myLook(), dark };
  show('create', `<form class="slip stack" data-form="create">
    <h1>開一鍋新的</h1>
    <div class="f"><label for="pn">這鍋叫什麼</label><div class="with"><input id="pn" type="text" name="pot" maxlength="${C.LIMIT.pot}" value="${potName(dark)}" autocomplete="off"><button type="button" class="btn" data-act="potname">換一個</button></div></div>
    <label class="sw"><span><b>黑暗鍋</b><small>每人最多放一樣正常的料，其他都要是黑暗料理。深夜大魔王來評分，越離譜分數越高。</small></span><input type="checkbox" name="dark" ${dark ? 'checked' : ''}><i aria-hidden="true"></i></label>
    <div class="f" id="lb">湯底<fieldset class="pots" aria-labelledby="lb">${BASES.map((b, i) => `<label><input type="radio" name="base" value="${i}" ${i ? '' : 'checked'}>${miniPot(b)}${b.name}<small>${b.desc}</small></label>`).join('')}</fieldset></div>
    <div class="f" id="fl" ${dark ? 'hidden' : ''}>桌面風格${looksHtml(st.look)}</div>
    <div class="f">預計幾個人<div class="step"><button type="button" data-act="less" aria-label="少一個人">−</button><output id="seats">6 人</output><button type="button" data-act="more" aria-label="多一個人">+</button></div></div>
    <div class="f" id="lp">每人丟幾樣<fieldset class="seg" aria-labelledby="lp">${[3, 5, 8].map((n) => `<label><input type="radio" name="per" value="${n}" ${n === 5 ? 'checked' : ''}>${n} 樣</label>`).join('')}</fieldset></div>
    <label class="sw"><span><b>盲丟</b><small>開鍋前看不到別人丟了什麼，驚喜和驚嚇都留到最後。</small></span><input type="checkbox" name="blind"><i aria-hidden="true"></i></label>
    <button class="btn red big wide">點火，我先丟</button>
  </form>`);
  const draw = () => scene.set({ base: st.base, look: st.dark ? DARK : st.look, seats: st.seats, people: [], next: 0, lid: false });
  S.redraw = null; S.draft = st; st.draw = draw; draw();
}
const miniPot = (b) => `<svg viewBox="0 0 80 56" width="70" aria-hidden="true"><g stroke="#3A1F2B" stroke-width="4"><path d="M6 26H1M74 26H79" stroke-linecap="round"/><ellipse cx="40" cy="28" rx="34" ry="23" fill="#C9D4DC"/><ellipse cx="40" cy="26" rx="26" ry="16" fill="${b.soup}" stroke-width="3"/>${b.soup2 ? `<path d="M40 10A26 16 0 0 1 40 42C32 36 48 18 40 10Z" fill="${b.soup2}" stroke-width="3"/>` : ''}</g></svg>`;
async function submitCreate(form) {
  const d = new FormData(form), name = C.clean(d.get('pot'), C.LIMIT.pot) || '無名火鍋';
  await setPot(await C.createPot({ name, base: +d.get('base'), seats: S.draft.seats, per: +d.get('per'), blind: d.has('blind'), look: d.has('dark') ? DARK : S.draft.look }));
  S.name = store.read('name', ''); tossing();
}

/* ---------- 丟料 ---------- */
const COOK = ['秒熟', '', '耐煮'];
const tally = (n) => (n ? `<svg class="tally" viewBox="0 0 30 30" aria-hidden="true"><g stroke="#D9341F" stroke-width="3.4" stroke-linecap="round" fill="none">${['M5 6H25', 'M15 6V25', 'M15 15H23', 'M8 14V25', 'M3 25H27'].slice(0, n).map((d) => `<path d="${d}"/>`).join('')}</g></svg>` : '');
const foodBtn = (i) => {
  const f = FOODS[i], label = f.short ?? f.name;
  if (!open(f)) return `<button type="button" class="locked" data-act="locked" data-v="${i}" aria-label="還沒解鎖的隱藏食材，${esc(howTo(f))}">${food(f)}<span>？？？</span><span class="ck">${badgeOf(f.need).name}</span></button>`;
  return `<button type="button" data-act="pick" data-v="${i}">${food(f)}<span>${label}</span><span class="ck">${COOK[f.cook]}</span>${tally(S.picks.filter((p) => p.f === i).length)}</button>`;
};
function menuHtml(pub) {
  const cats = !pub && isDark(S.v) ? [...CATS].sort((a, b) => (b.id === 'dark') - (a.id === 'dark')) : CATS; // 黑暗鍋把黑暗料理放最前面
  const tabs = [...cats, { id: 'secret', name: '隱藏' }, ...(pub ? [] : [{ id: 'own', name: '自帶' }])];
  const body = S.cat === 'own'
    ? `<div class="stack"><p>菜單上沒有的，自己帶。會裝在福袋裡插一支小旗子。</p><div class="with"><input id="own" type="text" maxlength="${C.LIMIT.custom}" placeholder="例如：阿嬤滷蛋" aria-label="自己帶的料，最多 ${C.LIMIT.custom} 個字" autocomplete="off"><button type="button" class="btn yel" data-act="own">丟</button></div></div>`
    : `<div class="menu">${(S.cat === 'secret' ? [...SECRET].sort((a, b) => open(FOODS[b]) - open(FOODS[a])) : MENU.filter((i) => FOODS[i].cat === S.cat)).map(foodBtn).join('')}</div>`;
  return `<div class="tabs" role="tablist">${tabs.map((c) => `<button type="button" role="tab" aria-selected="${c.id === S.cat}" data-act="cat" data-v="${c.id}">${c.name}</button>`).join('')}</div>${body}`;
}
const platesHtml = (per) => `<div class="plates" aria-label="你夾了 ${S.picks.length} 樣，最多 ${per} 樣">${Array.from({ length: per }, (_, i) => (S.picks[i] ? `<button type="button" data-act="unpick" data-v="${i}" aria-label="把${esc(nameOf(S.picks[i]))}撈起來" title="撈起來">${foodSvg(foodOf(S.picks[i]))}</button>` : '<span></span>')).join('')}</div>`;
function tossing(extra = false) {
  const v = S.v, last = v.people.at(-1), k = v.people.length;
  S.per = v.per; S.isPub = false; S.picks = []; const dark = isDark(v); if (dark) S.cat = 'dark'; else if (S.cat === 'own') S.cat = 'meat';
  S.name = extra ? '' : S.name || store.read('name', ''); S.note = '';
  const tip = dark ? `正常的料最多一樣，自帶的不算。${k === 0 ? '第一棒適合丟藍白拖、小鴨這種耐煮的。' : k >= v.seats - 1 ? '快開鍋了，霜淇淋、布丁這種秒熟的剛剛好。' : ''}`
    : k === 0 ? '你是第一棒，玉米、蘿蔔這種耐煮的現在丟最好。' : k >= v.seats - 1 ? '快開鍋了，現在丟肉片、青菜這種秒熟的剛剛好。' : '';
  show('toss', `<form class="slip" data-form="toss">${metaHtml(v)}
    ${last ? `<div class="quote"><b>${esc(last.name)}把鍋甩給你了</b><span>${last.note ? `「${esc(last.note)}」` : v.blind ? '丟了什麼？開鍋才知道。' : esc(listNames(last))}</span></div>` : `<h2 class="lit">「${esc(v.name)}」點火了</h2>`}
    ${tip ? `<p class="hint tip">${tip}</p>` : ''}
    <div id="menu"></div>
    <label class="f" style="margin-top:14px">留一句話給下一位<input type="text" name="note" maxlength="${C.LIMIT.note}" placeholder="可以不寫" autocomplete="off"></label>
    <div class="bar"><div id="plates"></div><div class="with"><input type="text" name="name" maxlength="${C.LIMIT.name + 2}" value="${esc(S.name)}" placeholder="你的暱稱" aria-label="你的暱稱" autocomplete="nickname"><button class="btn red">丟好了</button></div></div>
  </form>`);
  S.redraw = drawToss; drawToss();
}
function peopleFor(v) { const mine = new Set(memo(v.id).mine); return v.people.map((p) => ({ ...p, hidden: v.blind && !v.sealed && !mine.has(p.id) })); }
function paintMenu(reset) { // 重畫菜單但留在原本滑到的位置
  const m = $('#menu'); if (!m) return; if (S.daily) { m.innerHTML = fridgeHtml(); return; } const at = ['.tabs', '.menu'].map((q) => $(q, m)?.scrollLeft ?? 0); m.innerHTML = menuHtml(S.isPub);
  ['.tabs', '.menu'].forEach((q, i) => { const el = $(q, m); if (el && !(reset && i)) el.scrollLeft = at[i]; });
}
function drawToss() {
  paintMenu(); const p = $('#plates'); if (p) p.innerHTML = platesHtml(S.per);
  const base = S.daily ? { base: S.daily.base, look: myLook(), seats: ROUNDS, people: dailyPeople() } : S.isPub ? S.pubModel() : { base: S.v.base, look: S.v.look, seats: S.v.seats, people: peopleFor(S.v) };
  const people = [...base.people]; if (S.picks.length) people.push({ id: 'me', name: S.daily ? ROUND_NAMES[S.daily.round] : S.isPub ? aliasOf(S.alias) : C.clean(S.name, C.LIMIT.name) || '你', items: S.picks, mood: 'love' });
  scene.set({ ...base, people, next: base.people.length, lid: false, focus: S.focus });
}
const isPlain = (it) => foodOf(it).cat !== 'dark';
const WORDS = ['噗通', '咚', '啪唰', '撲通', '咕嚕'];
async function pick(it, from) {
  if (S.picks.length >= S.per) { shake($('.plates')); return toast(`${S.daily ? '一輪' : '一個人'}最多 ${S.per} 樣，點盤子可以撈起來換`); }
  if (S.v && isDark(S.v) && isPlain(it) && S.picks.some(isPlain)) { shake($('.plates')); return toast('黑暗鍋每人最多一樣正常的料，其他從「黑暗」挑'); }
  it.u = 'u' + ++S.uid; S.picks.push(it); S.focus = null;
  paintMenu(); $('#plates').innerHTML = platesHtml(S.per); const m = $('#menu');
  if (it.f !== 255) m.querySelector(`[data-act=pick][data-v="${it.f}"]`)?.focus({ preventScroll: true });
  await fly(foodOf(it), from);
  if (!S.picks.includes(it) || !$('#plates')) return;
  drawToss(); const b = scene.bodies.find((x) => x.key.endsWith('/' + it.u)); if (b) { scene.splash(b.x, b.y, WORDS[+it.u.slice(1) % WORDS.length]); scene.react(b.key, 'shock'); }
  sfx('plop');
}
async function fly(f, r) {
  if (calm.matches || !r) return;
  const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = foodSvg(f, 'shock'); document.body.append(el);
  const [cx, cy] = scene.center(), x0 = r.left + r.width / 2 - 38, y0 = r.top + r.height / 2 - 38, x1 = cx - 38, y1 = cy - 38, up = Math.min(y0, y1) - 120;
  const frames = Array.from({ length: 13 }, (_, i) => { const t = i / 12, y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * up + t * t * y1; return { transform: `translate(${x0 + (x1 - x0) * t}px,${y}px) rotate(${t * 380}deg) scale(${1 + Math.sin(t * Math.PI) * .5})` }; });
  await el.animate(frames, { duration: 520, easing: 'linear' }).finished.catch(() => {}); el.remove();
}
async function submitToss(form) {
  const name = C.clean(S.name, C.LIMIT.name), input = form.elements.name;
  if (!S.picks.length) { shake($('.plates')); return toast('鍋子在等你，先丟一樣再走'); }
  if (!name) { shake(input); input.focus(); return toast('留個暱稱，大家才知道是誰丟的'); }
  if (S.v.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) { shake(input); input.focus(); return toast(`這鍋已經有一位${name}了，換個暱稱`); }
  const btn = form.querySelector('.btn.red'); btn.disabled = true;
  try {
    const r = await C.addFood(S.pot, { name, note: C.clean(S.note, C.LIMIT.note), items: S.picks });
    const host = !S.v.people.length; onToss(S.picks, { host, blind: S.v.blind, base: S.v.base });
    store.write('name', name); await setPot(r.pot, { mine: [...memo(S.pot.id).mine, r.id] });
    S.picks = []; sfx('pass'); passing(true);
  } catch (e) { btn.disabled = false; toast(e.code === 'full' ? '這鍋真的塞不下了，直接開鍋吧' : '這條連結不能再加料，請對方重新傳一次'); }
}

/* ---------- 傳給下一位 ---------- */
function shareText() { const v = S.v; return `🍲「${v.name}」${isDark(v) ? '黑暗' : ''}鍋甩給你了！${v.people.map((p) => p.name).join('、')}已經下鍋（${v.people.length}/${Math.max(v.seats, v.people.length)}）\n${urlOf(memo(v.id).code)}`; }
function showQr() { // 只放網址本體，省掉 LINE 用的參數，格子會大一點
  const svg = qrSvg(`${location.origin}${location.pathname}#${memo(S.v.id).code}`), el = $('#qr');
  if (!svg) return toast('料太多，QR Code 裝不下了，請改傳連結');
  el.innerHTML = `<h2>掃一下，換你丟料</h2>${svg}<p>對方用手機相機對準就會跳出連結。${S.v.people.length > 5 ? '人多格子比較密，螢幕調亮、拿近一點。' : '對方丟完會拿到新的連結，再往下甩。'}</p><form method="dialog"><button class="btn red wide">掃好了</button></form>`;
  el.onclose = () => unlock('scan'); el.showModal(); // 解鎖通知會被對話框蓋住，關掉再跳
}
function passing(fresh = false) {
  const v = S.v, left = v.seats - v.people.length, full = left <= 0, i = memo(v.id).mine.some((id) => v.people.some((p) => p.id === id));
  const seal = `<button class="btn ${full ? 'red big' : ''} wide" data-act="opening">${full ? '人到齊了，開鍋' : '不等了，直接開鍋'}</button>`;
  const pass = `<button class="btn ${full ? '' : 'red big'} wide" data-act="share">${touch && navigator.share ? '甩給下一位' : '複製連結，甩給下一位'}</button>`;
  show('pass', `<div class="slip stack">${metaHtml(v)}
    <h1>${full ? `「${esc(v.name)}」滿桌了` : fresh ? '下鍋了，甩給下一位' : i ? '你丟過了，等下一位' : `「${esc(v.name)}」`}</h1>
    <p>${full ? '每個位子都有人丟料。可以開鍋，也可以再加椅子。' : `還有 ${left} 個位子。記得把這條新連結甩出去，你的料就在連結裡。`}</p>
    ${full ? seal + pass : pass + seal}
    <input class="url" readonly value="${esc(urlOf(memo(v.id).code))}" aria-label="這鍋的連結" data-act="selecturl">
    <div class="row"><a class="btn" href="${esc(lineUrl(shareText()))}" target="_blank" rel="noopener noreferrer">用 LINE 甩</a><button class="btn" data-act="qr">給旁邊的人掃</button></div>
    <button class="btn wide" data-act="again">${i ? '換人用這台丟' : '加椅子，我也要丟'}</button>
    ${mergeHtml('有人同時丟？併鍋')}
    ${v.people.length ? `<div><h3>鍋裡有誰</h3>${whoHtml(peopleFor(v))}</div>` : ''}
  </div>${adsHtml('等鍋滾的時候，去隔壁攤晃晃', 'waiting')}`);
  S.redraw = () => scene.set({ base: v.base, look: v.look, seats: v.seats, people: peopleFor(v), next: null, lid: false, focus: S.focus }); S.redraw();
}
const whoHtml = (people, tag = () => '') => `<ul class="who">${people.map((p, i) => `<li><span class="n">${esc(p.name)}</span>${tag(i) || '<span></span>'}${p.hidden ? `<span class="note">丟了 ${p.items.length} 樣，開鍋才知道</span>` : itemsHtml(p)}${p.note ? `<span class="note" style="grid-column:1/-1">「${esc(p.note)}」</span>` : ''}</li>`).join('')}</ul>`;

/* ---------- 開鍋 ---------- */
function opening() {
  const dark = isDark(S.v), js = JUDGES.map((j, i) => [j, i]).filter(([j]) => dark || !j.dark).sort((a, b) => !!b[0].dark - !!a[0].dark); S.who = js[0][1];
  show('open', `<div class="slip stack"><h1>誰來試吃？</h1><p>選好就蓋上鍋蓋，之後不能再加料。</p>
    <div class="judges">${js.map(([j, i]) => `<button type="button" data-act="who" data-v="${i}" class="${j.dark ? 'boss' : ''}" aria-pressed="${i === S.who}">${j.art}${j.name}<small>${j.tag}</small></button>`).join('')}<button type="button" data-act="who" data-v="255" aria-pressed="false">${HUMAN_ART}真人評審<small>傳連結給他打分數</small></button></div>
    <button class="btn red big wide" data-act="seal">開鍋</button><button class="link" data-act="back">再等一下</button></div>`);
}
async function seal() {
  const me = store.read('name', '') || S.v.people[0]?.name || '主揪';
  await setPot((await C.sealPot(S.pot, { name: me, judge: S.who })).pot); stage();
}

/* ---------- 真人評審 ---------- */
function judging() {
  const v = S.v, i = memo(v.id).mine.length > 0;
  const text = `🍲「${v.name}」煮好了，${v.people.map((p) => p.name).join('、')}請你當評審！\n${urlOf(memo(v.id).code)}`;
  S.invite = text;
  const opts = (none) => `<option value="255">${none}</option>${v.people.map((p, k) => `<option value="${k}">${esc(p.name)}</option>`).join('')}`;
  show('judge', `${i ? `<div class="slip stack"><h1>等評審來試吃</h1><p>把連結傳給你信得過的嘴巴。</p><button class="btn red big wide" data-act="invite">${touch && navigator.share ? '傳給評審' : '複製連結，傳給評審'}</button><button class="btn wide" data-act="sub">評審跑了，請${JUDGES[isDark(v) ? DEMON : 0].name}代打</button></div>` : ''}
  <form class="slip stack" data-form="judge">${metaHtml(v)}<h2>${i ? '或是你自己來評' : `${esc(v.open.name || '主揪')}請你當評審`}</h2>${i ? '' : '<p>拿筷子攪一攪，點碗可以看每個人丟了什麼，然後老實說。</p>'}
    <div class="rate">${dimsOf(isDark(v)).map((d) => `<label>${d.name}<input type="range" name="${d.id}" min="0" max="10" value="5"><output>5</output></label>`).join('')}</div>
    <div class="row"><label class="f">最佳貢獻<select name="mvp">${opts('大家都不錯')}</select></label><label class="f">背鍋俠<select name="culprit">${opts('放大家一馬')}</select></label></div>
    <label class="f">評語<textarea name="comment" maxlength="${C.LIMIT.comment}" placeholder="湯頭可以，人不行。"></textarea></label>
    <label class="f">評審大名<input type="text" name="name" maxlength="${C.LIMIT.name + 2}" value="${esc(i ? store.read('name', '') : '')}" autocomplete="nickname"></label>
    <button class="btn ${i ? '' : 'red big'} wide">蓋章定讞</button></form>
    <div class="slip"><h3>鍋裡有誰</h3>${whoHtml(v.people)}</div>`);
  S.redraw = () => scene.set({ base: v.base, look: v.look, seats: v.seats, people: v.people, lid: false, focus: S.focus }); S.redraw();
}
async function submitJudge(form) {
  const f = form.elements, name = C.clean(f.name.value, C.LIMIT.name);
  if (!name) { shake(f.name); f.name.focus(); return toast('評審要具名，敢評敢當'); }
  await setPot((await C.judgePot(S.pot, { name, judge: C.HUMAN, scores: dimsOf(isDark(S.v)).map((d) => +f[d.id].value), mvp: +f.mvp.value, culprit: +f.culprit.value, comment: f.comment.value })).pot);
  unlock('judge'); final(true);
}

/* ---------- 結果 ---------- */
function final(seen = false) {
  const v = S.v, r = verdictOf(v); S.verdict = r;
  reveal({ v, r, seen: seen || memo(v.id).seen, onSeen: () => remember(S.pot, { seen: true }) });
}
const potModel = (v, r) => { const moods = {}; const mark = (x, mood) => x && v.people[x.k]?.items.forEach((it, i) => { moods[`${v.people[x.k].id}/${it.u ?? i}`] = mood; }); mark(r.mvp, 'love'); mark(r.culprit, 'sad'); return { base: v.base, look: v.look, seats: v.people.length, people: v.people.map((p, k) => ({ ...p, mood: r.mvp?.k === k ? 'love' : r.culprit?.k === k ? 'sad' : 'idle' })), moods }; };
function reveal({ v, r, seen, onSeen, pub, html, done }) {
  const m = potModel(v, r); S.card = { v, r, pub }; S.redraw = () => scene.set({ ...m, lid: false, focus: S.focus });
  const mine = pub ? [S.pubMine] : memo(v.id).mine;
  const card = () => { const fresh = html || v.people.some((p) => mine.includes(p.id)) ? learn(r.combos) : []; show('final', html ? html(fresh) : verdictHtml(v, r, pub, fresh)); S.redraw(); if (!seen) sfx('stamp'); onSeen?.(); if (done) return done(); onVerdict(r, v.people, mine, v.people.length ? (v.seal?.time ?? v.end) - v.people[0].time : 0, isDark(v)); };
  if (seen) return card();
  show('lid', `<div class="slip stack">${pub ? '' : metaHtml(v)}<h1>「${esc(v.name)}」煮好了</h1><p>${html ? '' : `${v.people.map((p) => esc(p.name)).join('、')}一起煮的。`}${esc(r.judge)}已經拿好筷子。</p><button class="btn red big wide" data-act="lift">掀鍋蓋</button></div>`);
  over.innerHTML = '<button class="lift" data-act="lift" aria-label="掀鍋蓋"></button>';
  scene.set({ ...m, lid: true });
  S.lift = async () => { S.lift = null; over.innerHTML = ''; sfx('lid'); await scene.liftLid(); card(); };
}
const COLORS = ['#D9341F', '#F39A2D', '#5FA843', '#8E63C7'];
const dimsHtml = (r) => `<dl class="dims">${dimsOf(r.dark).map((d, i) => `<div><dt>${d.name}</dt><i style="--v:${r.dims[d.id]}%;--c:${COLORS[i]}"></i><dd>${r.dims[d.id]}</dd></div>`).join('')}</dl>`;
const sayHtml = (r) => `<div class="say">${r.art}<div><h3>${esc(r.judge)}說</h3>${r.say.map((s) => `<p>${esc(s)}</p>`).join('')}</div></div>`;
const comboHtml = (r, fresh) => (r.combos.length ? `<div class="stack" style="gap:8px"><h3>湊出來的菜</h3><ul class="combo">${r.combos.map((c) => `<li class="${c.pts < 0 ? 'neg' : ''}"><b>${c.name}</b><span>${c.text}${fresh.includes(c.name) ? '<em>新發現</em>' : ''}</span></li>`).join('')}</ul><a href="#dishes" data-act="dishes">隱藏菜圖鑑 ${dishes().length}/${DISHES.length}</a></div>` : '');
function verdictHtml(v, r, pub, fresh) {
  const t = tierOf(r.score, r.dark), tag = (i) => (r.mvp?.k === i ? '<span class="chip mvp">MVP</span>' : r.culprit?.k === i ? '<span class="chip bad">背鍋俠</span>' : '');
  const early = v.people.length ? (v.seal?.time ?? v.end) - v.people[0].time : 0;
  return `<div class="slip stack"><div class="meta"><span>桌號 ${v.code}</span><span>${BASES[v.base].name}</span><span>${v.people.length} 人合煮</span>${isDark(v) ? '<span>黑暗鍋</span>' : ''}${early > 0 ? `<span>燉了 ${span(early)}</span>` : ''}</div>
    <h2>「${esc(v.name)}」</h2>
    <div class="score"><div class="num">${r.score}<small>分</small></div><div class="stamp" style="color:${t.color}">${t.name}</div></div>
    ${dimsHtml(r)}${sayHtml(r)}${comboHtml(r, fresh)}
    ${r.mvp || r.culprit ? `<div>${[[r.mvp, '最佳貢獻'], [r.culprit, '背鍋俠']].map(([x, n]) => (x ? `<p><b>${n}：${esc(v.people[x.k].name)}</b>，${esc(x.why)}。</p>` : '')).join('')}</div>` : ''}
    <button class="btn red big wide" data-act="poster">${touch && navigator.share ? '把這鍋傳回群組' : '存成圖片'}</button>
    ${pub ? (S.pub.day === dayKey() ? '' : '<button class="btn wide" data-act="publicnow">去今天的路人鍋</button>') : `<div class="row"><button class="btn" data-act="sharefinal">${touch && navigator.share ? '傳結果連結' : '複製結果連結'}</button>${v.open.judge !== C.HUMAN && !v.verdict ? '<button class="btn" data-act="appeal">不服，找真人評</button>' : ''}</div>`}
    ${socialHtml(v, r, pub)}
    <div><h3>誰丟了什麼</h3>${whoHtml(v.people, tag)}</div>
    ${v.late?.length || S.lateFrom && !pub ? '<div class="quote"><b>有人的料沒趕上這次開鍋</b><button class="link" data-act="rescue">撿回來，重開一鍋</button></div>' : ''}
    <button class="btn yel wide" data-act="new">再開一鍋</button></div>${adsHtml('吃飽了？隔壁攤也很好逛', 'final')}`;
}
async function savePoster(btn) {
  const { v, r } = S.card, label = btn.textContent; btn.disabled = true; btn.textContent = '擺盤中…'; S.focus = null; S.redraw();
  try {
    const blob = await drawPoster(scene, { title: v.name, people: S.card.cooks ?? v.people.map((p) => p.name), verdict: r, footer: `${location.host} ・ 甩鍋大會` });
    const file = new File([blob], `甩鍋大會-${v.name.replace(/[\\/:*?"<>|]/g, '-')}.png`, { type: 'image/png' });
    if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
    else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); toast('圖片存好了，丟回群組吧'); }
  } catch (e) { console.error(e); toast('圖片做不出來，先用截圖頂著'); }
  btn.disabled = false; btn.textContent = label;
}

/* ---------- 路人鍋 ---------- */
function lobby(day) {
  const today = dayKey(); day = /^\d{4}-\d\d-\d\d$/.test(day ?? '') && day <= today ? day : today;
  S.pot = S.v = null; S.isPub = true; S.per = PER; S.picks = []; S.table = null; S.cat = 'meat'; S.pubSeen = new Set(store.read('pubseen', []));
  S.alias ??= randomAlias(); S.pubMine = store.read('pub', {})[day] ?? null; S.pubView = '';
  show('public', '<div class="slip stack"><h1>路人鍋</h1><p>正在找今天的桌子…</p></div>');
  scene.set({ base: baseOfDay(day), look: lookOfDay(day), seats: TABLE, people: [], next: null, lid: false });
  // 本機開發可用 ?relay=ws://localhost:7447 換成假的中繼站，不會寫到公開網路
  const dev = location.hostname === 'localhost' && new URLSearchParams(location.search).get('relay');
  S.pub = new PublicPot(day, { ...(dev && { relays: [dev] }), onChange: () => drawLobby(), onState: () => { const el = $('#live'); if (el) { el.className = `live ${S.pub.up ? '' : 'off'}`; el.textContent = S.pub.up ? '連線中' : '斷線了'; } } });
  S.redraw = () => drawLobby();
}
const pubName = (day, no) => `${+day.slice(5, 7)}/${+day.slice(8)} 路人鍋 第${no}桌`;
function drawLobby(force) {
  const P = S.pub; if (!P?.ready) return;
  const day = P.day, today = day === dayKey(), tables = P.tables(), mineAt = tables.findIndex((t) => t.people.some((p) => p.id === S.pubMine));
  const no = Math.max(1, Math.min(S.table ?? (mineAt >= 0 ? mineAt + 1 : tables.length), tables.length || 1)), t = tables[no - 1] ?? { no: 1, people: [], done: false };
  S.pubModel = () => ({ base: baseOfDay(day), look: lookOfDay(day), seats: TABLE, people: t.people });
  const y = new Date(Date.parse(day + 'T12:00:00+08:00') - 864e5).toISOString().slice(0, 10);
  const nav = `${tables.length > 1 ? `<div class="tabs">${tables.map((x) => `<button type="button" aria-selected="${x.no === no}" data-act="table" data-v="${x.no}">第 ${x.no} 桌${x.done ? '・開鍋' : ''}</button>`).join('')}</div>` : ''}`;
  const head = `<div class="meta"><span id="live" class="live ${P.up ? '' : 'off'}">${P.up ? '連線中' : '斷線了'}</span><span>${+day.slice(5, 7)} 月 ${+day.slice(8)} 日</span><span>${BASES[baseOfDay(day)].name}</span><span>${lookOf(lookOfDay(day)).name}</span><span>${t.people.length}/${TABLE} 人</span></div>`;
  const past = `<button class="link" data-act="yesterday" data-v="${y}">看前一天的路人鍋</button>`;
  if (t.done) {
    const key = `${day}/${no}/${t.people.length}`, seedId = t.people.map((p) => p.id.slice(0, 8)).join(''), end = t.full ? t.people.at(-1).time : Math.floor(Date.parse(day + 'T23:59:00+08:00') / 60000);
    if (S.pubView === key && !force) return S.redraw === drawLobby ? null : scene.set({ ...potModel(S.card.v, S.card.r), lid: !!S.lift, focus: S.focus });
    S.pubView = key; const v = { name: pubName(day, no), code: `R${no}`, base: baseOfDay(day), look: lookOfDay(day), people: t.people, end, late: [] }, r = autoJudge({ base: v.base, people: v.people, seed: seedId, end }, parseInt(seedId[0], 16) % 3);
    reveal({ v, r, pub: true, seen: S.pubSeen.has(key), onSeen: () => { S.pubSeen.add(key); store.write('pubseen', [...S.pubSeen].slice(-60)); if (nav) panel.insertAdjacentHTML('afterbegin', `<div class="slip" style="padding-bottom:6px">${nav}</div>`); } });
    return;
  }
  const mode = !today ? 'empty' : !S.pubMine ? 'toss' : mineAt === no - 1 || mineAt < 0 ? 'done' : 'watch', key = `${mode}/${no}`;
  if (S.pubView !== key || force || mode !== 'toss') {
    S.pubView = key;
    if (mode === 'toss') show('toss', `<form class="slip" data-form="pubtoss">${nav}${head}<h2>今天的路人鍋</h2><p class="lead" style="margin-bottom:12px">坐滿 ${TABLE} 個人就開鍋。這裡是公開的，所以暱稱用抽的，料也只能從菜單挑。</p>${P.up ? '' : '<div class="quote"><b>連不上路人鍋</b><span>網路可能擋住了，等一下再試，或先自己揪一鍋。</span></div>'}<div id="menu"></div><div class="bar"><div id="plates"></div><div class="alias"><span id="alias">${aliasOf(S.alias)}</span><button type="button" class="btn" data-act="reroll">重抽</button></div><button class="btn red wide">丟進路人鍋</button></div></form><p class="hint" style="margin:12px 4px">丟進去的代號和料會公開，送出後不能刪除。${past}</p>`);
    else show('public', `<div class="slip stack">${nav}${head}<h1>${{ done: '丟進去了', watch: `第 ${no} 桌正在等人`, empty: '這天沒有人來' }[mode]}</h1><p>${mode === 'done' ? `你是「${esc(tables[mineAt]?.people.find((p) => p.id === S.pubMine)?.name ?? '路人')}」。還差 ${TABLE - t.people.length} 個路人就開鍋，有人丟料你會看到它掉下來。` : mode === 'watch' ? `你今天已經丟過第 ${mineAt + 1} 桌了，明天換新鍋再來。` : '鍋子空空的，去今天那鍋看看。'}</p>${mode !== 'empty' ? `<button class="btn red big wide" data-act="sharepublic">${touch && navigator.share ? '叫更多路人來' : '複製連結，叫更多路人來'}</button>` : '<button class="btn red wide" data-act="publicnow">去今天的路人鍋</button>'}<button class="btn wide" data-act="new">自己揪一鍋</button>${t.people.length ? `<div><h3>這桌有誰</h3>${whoHtml(t.people)}</div>` : ''}${past}</div>${adsHtml('等路人的時候，去隔壁攤晃晃', 'public')}`);
  }
  if (mode === 'toss') drawToss(); else scene.set({ base: baseOfDay(day), look: lookOfDay(day), seats: TABLE, people: t.people, next: null, lid: false, focus: S.focus });
}
async function submitPublic(form) {
  if (!S.picks.length) { shake($('.plates')); return toast('先丟一樣再走'); }
  const btn = form.querySelector('.btn.red'); btn.disabled = true; btn.textContent = '下鍋中…';
  const id = await S.pub.drop({ alias: S.alias, items: S.picks });
  if (!id) { btn.disabled = false; btn.textContent = '丟進路人鍋'; return toast('沒丟成功，請再按一次'); }
  store.write('pub', { [S.pub.day]: id }); S.pubMine = id; onToss(S.picks, { pub: true, base: baseOfDay(S.pub.day) }); S.picks = []; S.table = null; sfx('pass'); drawLobby(true);
}

/* ---------- 壞掉的連結 ---------- */
function broken(code, hash) {
  S.pot = S.v = null;
  const msg = { truncated: ['連結好像少了一截', '聊天軟體有時候會把長連結切斷。請對方按「複製連結」重傳一次，或把整段訊息貼到下面。'], forged: ['這鍋的料被動過手腳', '有人改了前面的人丟的東西，封條對不起來。請用上一位傳的連結。'], version: ['這鍋太新了', '重新整理頁面，更新後再打開一次。'], nocrypto: ['這個瀏覽器開不了鍋', '請改用 Safari 或 Chrome 打開。'] }[code] ?? ['這條連結打不開', '請對方重新傳一次。'];
  show('err', `<div class="slip stack err">${food(BAG, 'sad')}<h1>${msg[0]}</h1><p>${msg[1]}</p>${mergeHtml('貼上連結')}<button class="btn red wide" data-act="new">自己開一鍋</button><button class="link" data-act="home">回首頁</button></div>`);
  panel.querySelector('details').open = true; if (hash.length > 40) $('#paste').value = '';
  scene.set({ base: 0, look: myLook(), seats: 6, people: [], lid: true });
}

/* ---------- 事件 ---------- */
const ACT = {
  daily: () => go('#daily'), dailybest: () => { scrollTo(0, 0); daily(); }, dailyagain: () => { scrollTo(0, 0); daily(true); }, sharedaily: () => send(`${S.card.text}\n${urlOf('daily')}`, '複製好了，貼給朋友比比看'), dishes: () => go('#dishes'), qr: showQr,
  home: () => go(''), new: () => go('#new'), dark: () => go('#dark'), public: () => go('#public'), publicnow: () => go('#public'), yesterday: (b) => go('#public/' + b.dataset.v),
  sound: async () => { await setSound(!sound.on); syncSound(); }, merge: mergePasted,
  potname: () => { const i = $('#pn'); i.value = potName(S.draft.dark, i.value); },
  less: () => seats(-1), more: () => seats(1),
  cat: (b) => { S.cat = b.dataset.v; paintMenu(true); const t = $(`#menu [data-act=cat][data-v="${S.cat}"]`); t.focus({ preventScroll: true }); t.scrollIntoView({ inline: 'nearest', block: 'nearest' }); },
  pick: (b) => { const f = +b.dataset.v, at = S.daily ? S.picks.findIndex((p) => p.f === f) : -1; if (at < 0) return pick({ f }, b.querySelector('svg').getBoundingClientRect()); S.picks.splice(at, 1); sfx('scoop'); drawToss(); }, // 冰箱裡每樣只有一份，再點一次就是撈起來
  own: (b) => { const i = $('#own'), label = C.clean(i.value, C.LIMIT.custom); if (!label) { shake(i); return i.focus(); } pick({ f: C.CUSTOM, label }, b.getBoundingClientRect()); },
  locked: (b) => { shake(b); toast(howTo(FOODS[+b.dataset.v])); }, look: pickLook,
  unpick: (b) => { S.picks.splice(+b.dataset.v, 1); sfx('scoop'); drawToss(); },
  share: () => send(shareText(), '複製好了，甩給下一位吧'), invite: () => send(S.invite, '複製好了，貼給評審吧'), selecturl: (b) => b.select(),
  sharefinal: () => send(finalText(), '複製好了，貼回群組吧'), badges: () => go('#badges'),
  sharepublic: () => send(`🍲 今天的路人鍋是${BASES[baseOfDay(S.pub.day)].name}，還差幾個路人就開鍋，來丟一樣？\n${urlOf('public')}`, '複製好了，貼出去吧'),
  again: () => tossing(true), opening, back: () => passing(), seal,
  who: (b) => { S.who = +b.dataset.v; panel.querySelectorAll('[data-act=who]').forEach((x) => x.setAttribute('aria-pressed', x === b)); },
  sub: async () => { await setPot((await C.judgePot(S.pot, { name: '', judge: isDark(S.v) ? DEMON : 0 })).pot); final(); },
  lift: () => S.lift?.(), poster: savePoster,
  appeal: () => { judging(); toast('把連結傳給評審，或你自己評'); },
  rescue: async () => { const p = C.unseal(S.lateFrom ?? S.pot); S.lateFrom = null; await setPot(p); passing(); toast('都撿回來了，可以重新開鍋'); },
  table: (b) => { S.table = +b.dataset.v; S.lift = null; S.focus = null; drawLobby(true); },
  reroll: () => { S.alias = randomAlias(); $('#alias').textContent = aliasOf(S.alias); if (S.picks.length) drawToss(); },
};
function seats(d) { S.draft.seats = Math.max(2, Math.min(C.LIMIT.seats, S.draft.seats + d)); $('#seats').textContent = `${S.draft.seats} 人`; S.draft.draw(); }
function syncSound() { $('[data-act=sound]').setAttribute('aria-pressed', sound.on); }
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); Promise.resolve(ACT[b.dataset.act]?.(b)).catch((err) => { console.error(err); toast('出了點狀況，再試一次'); }); });
document.addEventListener('input', (e) => {
  const t = e.target; if (t.name === 'name') S.name = t.value; if (t.name === 'note') S.note = t.value;
  if (t.type === 'range') t.nextElementSibling.value = t.value;
  if (t.name === 'base') { S.draft.base = +t.value; S.draft.draw(); }
  if (t.name === 'dark') { // 名字沒改過才跟著換
    S.draft.dark = t.checked; $('#fl').hidden = t.checked; const n = $('#pn'); if ([...POT_NAMES, ...DARK_NAMES].includes(n.value)) n.value = potName(t.checked); S.draft.draw();
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'own') { e.preventDefault(); ACT.own(e.target); } });
const FORMS = { daily: submitDaily, create: submitCreate, toss: submitToss, judge: submitJudge, pubtoss: submitPublic };
document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); FORMS[f.dataset.form](f).catch?.((err) => { console.error(err); toast('出了點狀況，再試一次'); }); });
addEventListener('hashchange', route);
syncBadges();
if (sound.wanted) addEventListener('pointerdown', (e) => { if (!sound.on && !e.target.closest?.('.sound')) setSound(true).then(syncSound); }, { once: true });
route();
