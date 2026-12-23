// 自動評審：同一鍋永遠得到同一個結果(亂數種子來自鍋子本身)，所以大家打開看到的評語都一樣。
import { foodOf, nameOf, FOODS, INK } from './foods.js';
import { BASES } from './scene.js';
import { DARK } from './looks.js';

export const DIMS = [{ id: 'taste', name: '鮮味' }, { id: 'timing', name: '火候' }, { id: 'balance', name: '均衡' }, { id: 'daring', name: '膽識' }];
export const DARK_DIMS = [{ id: 'daring', name: '膽識' }, { id: 'timing', name: '火候' }, { id: 'variety', name: '花樣' }, { id: 'surprise', name: '驚喜' }]; // 黑暗鍋看的是另外四項
export const dimsOf = (dark) => (dark ? DARK_DIMS : DIMS);
const P = (body) => `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const blush = '<g fill="#FF7F8E" stroke="none" opacity=".6"><ellipse cx="38" cy="72" rx="7" ry="5"/><ellipse cx="82" cy="72" rx="7" ry="5"/></g>';
export const JUDGES = [
  { name: '巷口阿嬤', tag: '重火候，討厭浪費食物', w: { taste: .35, timing: .3, balance: .35, daring: 0 },
    art: P(`<path fill="#F27BA5" d="M16 118C16 98 36 92 60 92S104 98 104 118Z"/><g fill="#FFD42E" stroke-width="2.5"><circle cx="34" cy="106" r="5"/><circle cx="84" cy="104" r="6"/><circle cx="60" cy="110" r="5"/></g><g fill="#C9CED6"><circle cx="26" cy="44" r="14"/><circle cx="94" cy="44" r="14"/><circle cx="36" cy="26" r="15"/><circle cx="84" cy="26" r="15"/><circle cx="60" cy="18" r="16"/></g><path fill="#FFDCC0" d="M28 58C28 36 42 30 60 30S92 36 92 58S78 94 60 94S28 80 28 58Z"/>${blush}<g fill="#fff"><circle cx="46" cy="60" r="11"/><circle cx="74" cy="60" r="11"/></g><path d="M57 60H63M42 61C44 57 48 57 50 61M70 61C72 57 76 57 78 61M52 80C56 86 64 86 68 80"/>`) },
  { name: '米其淋密探', tag: '重鮮味，只給一顆星', w: { taste: .5, timing: .3, balance: .15, daring: .05 },
    art: P(`<path fill="#4C5B78" d="M12 118C14 98 34 92 60 92S106 98 108 118Z"/><path fill="#fff" d="M46 93L60 112L74 93Z"/><path fill="#FFE3CC" d="M28 58C28 36 42 32 60 32S92 36 92 58S78 94 60 94S28 80 28 58Z"/>${blush}<path fill="#7A5236" d="M12 42C30 34 90 34 108 42C100 50 20 50 12 42ZM32 38C30 18 40 10 60 12S90 18 88 38C70 34 50 34 32 38Z"/><path d="M33 32C48 28 72 28 87 32" stroke="#E23D2E" stroke-width="6"/><path fill="${INK}" d="M32 54H56C56 68 34 70 32 54ZM64 54H88C86 70 64 68 64 54Z"/><path d="M56 56H64"/><path fill="${INK}" d="M60 76C54 70 44 74 40 80C48 84 56 82 60 78C64 82 72 84 80 80C76 74 66 70 60 76Z"/>`) },
  { name: '隔壁的貓', tag: '只在乎有沒有魚', w: { taste: .25, timing: .05, balance: 0, daring: .2 }, sea: .5,
    art: P(`<path fill="#fff" d="M22 118C20 96 40 90 60 90S100 96 98 118Z"/><path fill="#fff" d="M20 62C16 40 16 20 22 12C32 14 40 22 44 28C54 25 66 25 76 28C80 22 88 14 98 12C104 20 104 40 100 62C98 84 80 94 60 94S22 84 20 62Z"/><path fill="#F39A2D" d="M20 50C17 34 17 20 22 12C32 14 40 22 44 28C48 40 34 52 20 50Z"/><path fill="#5B4650" d="M100 50C103 34 103 20 98 12C88 14 80 22 76 28C72 40 86 52 100 50Z"/>${blush}<circle cx="44" cy="58" r="5" fill="${INK}"/><circle cx="76" cy="58" r="5" fill="${INK}"/><path fill="#FF7F8E" d="M55 67H65L60 73Z"/><path d="M60 73C58 80 50 80 48 76M60 73C62 80 70 80 72 76M8 60L24 64M8 74L24 72M112 60L96 64M112 74L96 72" stroke-width="3"/>`) },
  // 只有黑暗鍋才會出場
  { name: '深夜大魔王', tag: '越離譜越開心', dark: true, w: { daring: .4, timing: .2, variety: .2, surprise: .2 },
    art: P(`<path fill="#6A4FA3" d="M12 118C14 98 34 92 60 92S106 98 108 118Z"/><path fill="#D9341F" d="M34 96L12 78C10 96 14 106 20 112ZM86 96L108 78C110 96 106 106 100 112Z"/><path fill="#FFF1D0" d="M38 36C24 36 14 26 18 8C26 20 38 20 50 28ZM82 36C96 36 106 26 102 8C94 20 82 20 70 28Z"/><path fill="#C3AAF0" d="M28 58C28 36 42 28 60 28S92 36 92 58S78 94 60 94S28 80 28 58Z"/>${blush}<path d="M36 47L52 53M84 47L68 53" stroke-width="5"/><circle cx="46" cy="61" r="5" fill="${INK}"/><circle cx="74" cy="61" r="5" fill="${INK}"/><path fill="#fff" stroke-width="3" d="M49 79L52 88L57 81ZM71 79L68 88L63 81Z"/><path d="M43 76C51 83 69 83 77 76"/><path fill="#A5E65A" stroke-width="3" d="M60 104L66 111L60 118L54 111Z"/>`) },
];
export const HUMAN_ART = P(`<path fill="#fff" d="M14 118C16 98 36 92 60 92S104 98 106 118Z"/><path d="M60 96V118" stroke-width="3"/><path fill="#FFDCC0" d="M30 60C30 44 42 40 60 40S90 44 90 60S78 94 60 94S30 78 30 60Z"/>${blush}<path fill="#fff" d="M32 48C14 44 16 20 34 22C38 6 60 4 66 14C80 4 100 14 94 28C104 36 98 48 88 48V54C70 50 50 50 32 54Z"/><circle cx="46" cy="64" r="4" fill="${INK}"/><circle cx="74" cy="64" r="4" fill="${INK}"/><path d="M52 78C56 84 64 84 68 78"/>`);

const TIERS = [[88, '神鍋', '#D9341F'], [74, '好吃', '#D9341F'], [58, '還行', '#B5651D'], [40, '勉強', '#6B6F8A'], [0, '報警', '#3A1F2B']];
const DARK_TIERS = [[88, '傳說', '#6A4FA3'], [74, '離譜', '#6A4FA3'], [58, '夠怪', '#3F7D20'], [40, '太乖', '#6B6F8A'], [0, '正常', '#6B6F8A']];
export const tierOf = (s, dark) => { const [, name, color] = (dark ? DARK_TIERS : TIERS).find(([min]) => s >= min); return { name, color }; };

const has = (k, ...ids) => ids.every((id) => k.has(id)), some = (k, n, ...ids) => ids.filter((id) => k.has(id)).length >= n;
const spicy = (b) => b === 0 || b === 5;
// [菜名, 加減分, 條件, 上桌時的說明, 圖鑑謎語, 圖鑑上畫的食材]
const COMBOS = [
  ['麻辣雙寶', 10, (k, b) => spicy(b) && has(k, 'duckblood', 'tofu'), '鴨血配豆腐，麻辣鍋的正宮', '紅湯裡的老搭檔，一個暗紅一個雪白', 'duckblood tofu'],
  ['部隊鍋', 10, (k) => has(k, 'noodles', 'cheese', 'octodog'), '泡麵、起司、香腸集合完畢', '泡麵、起司，再來一隻章魚造型的', 'noodles cheese octodog'],
  ['沙茶牛的靈魂', 9, (k, b) => b === 4 && has(k, 'beef'), '沙茶遇到牛，不用多說', '台灣人的靈魂湯底，配最經典的那盤肉', 'beef'],
  ['香菇雞湯', 9, (k) => has(k, 'shiitake', 'chicken'), '喝完會想打電話回家', '感冒的時候，媽媽會煮的那一碗', 'shiitake chicken'],
  ['龍王家宴', 9, (k) => some(k, 3, 'shrimp', 'clam', 'squid', 'crab', 'salmon'), '海裡能來的都來了', '海鮮丟三種以上', 'shrimp crab clam'],
  ['金沙蟹', 8, (k) => has(k, 'crab', 'pumpkin'), '南瓜和螃蟹談成了', '橘色的瓜，配橫著走的', 'crab pumpkin'],
  ['鳳梨蝦球', 8, (k) => has(k, 'pineapple', 'shrimp'), '辦桌必點，美乃滋自備', '辦桌的炸物，酸酸甜甜還有美乃滋', 'pineapple shrimp'],
  ['義式偷渡', 7, (k) => has(k, 'tomato', 'cheese'), '番茄加起司，差一張餅皮', '披薩少了餅皮，剩下這兩樣', 'tomato cheese'],
  ['火鍋料大滿貫', 7, (k) => some(k, 4, 'gongwan', 'eggdump', 'kani', 'naruto', 'octodog'), '冷凍櫃整排被掃光', '冷凍櫃的丸子餃子，湊四種', 'gongwan eggdump kani naruto'],
  ['巷口關東煮', 7, (k, b) => b === 1 && has(k, 'daikon') && some(k, 1, 'naruto', 'ricecake', 'udon'), '便利商店聞了都想哭', '清清的湯底，便利商店冬天的味道', 'daikon naruto'],
  ['濃到化不開', 6, (k, b) => (b === 3 || b === 5) && has(k, 'cheese'), '牛奶鍋加起司，湯匙會站', '白色的湯，再加一片會牽絲的', 'cheese'],
  ['騰雲駕霧', 6, (k) => has(k, 'cloud'), '有人真的丟了一朵雲', '抬頭看看天上有什麼能丟', 'cloud'],
  ['手搖飲分店', -5, (k) => has(k, 'boba', 'pudding'), '這鍋可以調甜度冰塊', '兩樣甜點，都要用吸管或湯匙', 'boba pudding'],
  ['生化武器', -8, (k) => some(k, 2, 'stinky', 'durian', 'century'), '鄰居已經在群組裡問了', '三種很有味道的，湊兩種就夠了', 'stinky durian'],
  ['資安事件', -7, (k) => has(k, 'usb'), '撿到的隨身碟不要亂插，也不要亂煮', '路邊撿到，千萬不要插電腦的那個', 'usb'],
  ['光腳回家', -6, (k) => has(k, 'slipper'), '有人今天只穿一隻拖鞋', '台灣人的國民拖鞋', 'slipper'],
  ['冰火九重天', -4, (k, b) => spicy(b) && has(k, 'icecream'), '霜淇淋在麻辣鍋裡活了 0.3 秒', '辣湯配最怕熱的甜點', 'icecream'],
  ['香菜派對', 4, (k, _b, c) => c.cilantro >= 3, '討厭香菜的人已離席', '同一樣綠色的，丟三份', 'cilantro cilantro cilantro'],
  // 以下都要有隱藏食材才會出現，所以不會動到以前煮好的鍋
  ['酸辣冬蔭功', 10, (k) => has(k, 'lime', 'shrimp'), '酸的辣的鮮的一次到齊', '泰國的酸，配海裡的鮮', 'lime shrimp'],
  ['正港部隊鍋', 10, (k) => has(k, 'kimchi', 'spam', 'noodles'), '泡菜、午餐肉、泡麵，全員歸隊', '韓國醃菜、罐頭肉和一包泡麵', 'kimchi spam noodles'],
  ['起司拉絲大賽', 9, (k) => has(k, 'cheese', 'baguette'), '麵包掉進鍋裡的人負責洗碗', '瑞士人的吃法，用長棍去沾', 'cheese baguette'],
  ['七上八下', 9, (k, b) => spicy(b) && has(k, 'tripe'), '毛肚在麻辣鍋裡涮得剛剛好', '辣湯裡只涮幾秒的內臟', 'tripe'],
  ['總鋪師出手', 8, (k) => has(k, 'lobster') && some(k, 1, 'beef', 'pork', 'chicken'), '有龍蝦有肉，紅包要包大一點', '喜宴的大菜，再配一種肉', 'lobster beef'],
  ['居酒屋第二攤', 7, (k) => has(k, 'takoyaki', 'sushi'), '說好只坐一下的', '大阪的丸子，配一貫握的', 'takoyaki sushi'],
  ['夜市收攤', 6, (k) => has(k, 'popchick', 'guabao'), '老闆把剩的全倒進來了', '台式漢堡，加一包炸的', 'popchick guabao'],
  ['賞月火鍋', 6, (k) => has(k, 'moon') && some(k, 1, 'egg', 'cloud'), '月亮掉進鍋裡，大家都在等它熟', '天上圓圓的，配一顆蛋或一朵雲', 'moon egg'],
  ['縱深防禦', 6, (k) => has(k, 'firewall', 'usb'), '先撿隨身碟，再補防火牆', '撿到危險的東西，記得蓋一道牆', 'firewall usb'],
  ['甜到牙醫報警', -5, (k) => has(k, 'choco') && some(k, 1, 'pudding', 'boba', 'gummy', 'icecream'), '這鍋可以直接刷牙', '苦甜苦甜的磚塊，再配一樣甜點', 'choco pudding'],
  ['消防演練', -6, (k) => has(k, 'extinguisher'), '火滅了，湯也沒了', '公共場所牆角的紅色罐子', 'extinguisher'],
];
export const DISHES = COMBOS.map(([name, pts, , text, hint, art]) => ({ name, pts, text, hint, art: art.split(' ').map((k) => FOODS.find((f) => f.key === k)) }));
const LOVES = [ // 湯底合拍的食材 / 不合的食材
  ['duckblood tofu beef stinky chili udon enoki tripe pandabun kimchi', 'pudding icecream pineapple salmon choco sushi'],
  ['salmon clam shrimp daikon udon shiitake naruto crab lobster takoyaki', 'boba durian chili choco kimchi'],
  ['tomato cheese beef cabbage egg corn lime baguette', 'century durian boba choco'],
  ['cheese corn pumpkin salmon chicken taro bokchoy baguette coconut', 'duckblood stinky century chili tripe kimchi'],
  ['beef pork gongwan squid eggdump noodles cabbage ricecake guabao spam', 'pudding icecream boba choco'],
  ['beef tofu enoki shrimp eggdump gongwan tripe', 'durian pudding choco'],
].map((r) => r.map((s) => new Set(s.split(' '))));
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
export const rng = (hexSeed) => { let s = 2166136261; for (const c of hexSeed) s = Math.imul(s ^ c.charCodeAt(0), 16777619); return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* pot: { base, people:[{name, items, time}], seed, end } → 分數、組合、評語 */
export function autoJudge(pot, who = 0) {
  if (!JUDGES[who]) who = 0; // 連結裡寫了不存在的評審，就請阿嬤來
  const r = rng(`${pot.seed}/${who}`), pick = (a) => a[Math.floor(r() * a.length)], J = JUDGES[who] ?? JUDGES[0];
  const n = pot.people.length, [love, hate] = LOVES[pot.base];
  const all = pot.people.flatMap((p, k) => p.items.map((it) => {
    const f = foodOf(it), at = n > 1 ? k / (n - 1) : .5;
    // 耐煮的要早丟、秒熟的要晚丟，所以第幾棒該丟什麼是有講究的
    const err = f.cook === 1 ? Math.max(0, Math.abs(at - .5) - .3) : Math.abs(at - (f.cook === 2 ? 0 : 1));
    const fit = 1 - err, aff = love.has(f.key) ? 1 : hate.has(f.key) ? -1 : 0;
    return { it, f, k, p, fit, aff, late: f.cook === 2 && at > .6, over: f.cook === 0 && at < .4 && n > 2, val: f.um * 14 + aff * 14 + fit * 22 - f.odd * 9 + (who === 2 && f.cat === 'sea' ? 40 : 0) };
  }));
  const count = {}; all.forEach((x) => { count[x.f.key] = (count[x.f.key] ?? 0) + 1; });
  const keys = new Set(Object.keys(count)), avg = (g) => all.reduce((s, x) => s + g(x), 0) / all.length;
  const combos = COMBOS.filter(([, , t]) => t(keys, pot.base, count)).map(([name, pts, , text]) => ({ name, pts, text }));
  if (J.dark) return darkJudge({ all, combos, avg, pick, J, n });
  const cats = {}; all.forEach((x) => { cats[x.f.cat] = (cats[x.f.cat] ?? 0) + 1; });
  const good = ['meat', 'sea', 'veg', 'side', 'carb'].filter((c) => cats[c]).length, top = Math.max(...Object.values(cats)) / all.length;
  const dims = {
    taste: clamp(12 + avg((x) => x.f.um) * 15 + avg((x) => x.aff) * 16 + combos.reduce((s, c) => s + c.pts, 0)),
    timing: clamp(28 + avg((x) => x.fit) * 78),
    balance: clamp(good * 15 + (keys.size / all.length) * 28 - (top > .6 && all.length > 4 ? 18 : 0)),
    daring: clamp(12 + avg((x) => x.f.odd) * 17 + [...keys].filter((k) => (FOODS.find((f) => f.key === k)?.odd ?? 0) >= 4).length * 9),
  };
  const sea = clamp((cats.sea ?? 0) / all.length * 230);
  const score = clamp(Object.entries(J.w).reduce((s, [k, w]) => s + dims[k] * w, 0) + sea * (J.sea ?? 0) - (who === 0 ? Math.max(0, dims.daring - 45) * .3 : 0));

  const by = pot.people.map((p, k) => { const xs = all.filter((x) => x.k === k); return { k, v: xs.reduce((s, x) => s + x.val, 0) / xs.length, xs }; }).sort((a, b) => b.v - a.v || a.k - b.k);
  const best = by[0], worst = n > 1 ? by.at(-1) : null;
  const star = [...best.xs].sort((a, b) => b.val - a.val)[0], crime = worst && [...worst.xs].sort((a, b) => a.val - b.val)[0];
  const who1 = (x) => `${x.p.name}的${nameOf(x.it)}`;
  const say = [], t = score >= 74 ? 2 : score >= 50 ? 1 : 0;
  say.push(pick([
    [['夭壽喔，這是煮給人吃的嗎？', '阿嬤活到這把年紀，第一次想報警。', '來，誰先開始的，站出來。'], ['啊就普普啦，肚子餓的時候可以。', '有熟就好，阿嬤不計較。', '比我孫子煮的好一點點。'], ['有料！阿嬤願意再添一碗飯。', '這鍋有放感情，阿嬤吃得出來。', '乖，下次來阿嬤家煮。']],
    [['本密探已取消今晚後續所有行程。', '我把名片收回來了。', '這鍋我會寫進報告，在「事故」那一欄。'], ['中規中矩，像一封沒有主旨的信。', '有潛力，但潛力不能當飯吃。', '我猶豫了三秒，還是放下筷子拍了照。'], ['湯一入口，我差點露出真實身分。', '一顆星。別問，我只帶了一顆。', '層次分明，值得繞路，值得遲到。']],
    [['（把碗推下桌）', '喵。（轉身離開）', '（埋沙的動作）'], ['喵？（聞了一下，坐著不走）', '（舔了一口，假裝沒有）', '喵。（意思是還可以，但不會說謝謝）'], ['喵喵喵！（整隻踩進鍋邊）', '（呼嚕聲大到隔壁聽得見）', '（把自己最愛的老鼠放在你腳邊）']],
  ][who][t]));
  const over = all.filter((x) => x.over).sort((a, b) => a.fit - b.fit)[0], raw = all.filter((x) => x.late).sort((a, b) => a.fit - b.fit)[0];
  if (who === 2) say.push(cats.sea ? pick([`${who1(all.find((x) => x.f.cat === 'sea'))}，已經不在了。`, `牠只挑走${who1(all.find((x) => x.f.cat === 'sea'))}。`]) : '整鍋沒有一條魚，牠記住你們每一個人了。');
  else if (over && (!raw || r() < .6)) say.push(pick([`${who1(over)}太早下，已經可以拿來補鞋底。`, `${who1(over)}從頭煮到尾，牙口不好的不要試。`]));
  else if (raw) say.push(pick([`${who1(raw)}太晚丟，咬下去還會脆。`, `${who1(raw)}根本沒熟，牠還在暖身。`.replace('牠', '它')]));
  else if (dims.timing >= 70) say.push(pick(['下鍋順序有想過，火候抓得剛好。', '耐煮的先下、秒熟的後下，內行。']));
  const oldest = Math.max(...pot.people.map((p) => pot.end - p.time));
  if (who !== 2 && oldest >= 60) say.push(`第一樣料下鍋到開鍋一共 ${span(oldest)}，湯頭想不濃都難。`);
  if (star && t > 0) say.push(pick([`${who1(star)}救了全場。`, `最好吃的是${who1(star)}，沒有爭議。`]));
  if (crime && crime.f.odd >= 3) say.push(pick([`至於${who1(crime)}，我們晚點私下聊。`, `${who1(crime)}是誰准的？`]));
  if (who === 1 && cats.dark && dims.daring > 60) say.push('膽識可敬，胃藥自費。');
  return { score, dims, combos, say, mvp: { k: best.k, why: `${nameOf(star.it)}表現穩定` }, culprit: worst && worst.v < best.v - 4 ? { k: worst.k, why: `主因是${nameOf(crime.it)}` } : null, judge: J.name, art: J.art };
}
/* 黑暗鍋：平常扣分的隱藏菜在這裡加分，正常的料反而會被點名 */
function darkJudge({ all, combos, avg, pick, J, n }) {
  const seen = new Set(); all.forEach((x) => { const id = nameOf(x.it); x.dup = seen.has(id); seen.add(id); x.normal = x.f.cat !== 'dark'; x.val = x.f.odd * 16 + x.fit * 20 + (x.dup ? -8 : 12) - (x.normal ? 10 : 0); });
  combos = combos.map((c) => ({ ...c, pts: Math.abs(c.pts) }));
  const dims = {
    daring: clamp(avg((x) => x.f.odd) * 21), timing: clamp(28 + avg((x) => x.fit) * 78),
    variety: clamp(seen.size / Math.min(all.length, 12) * 100), surprise: clamp(10 + combos.reduce((s, c) => s + c.pts, 0) * 2.5),
  };
  const score = clamp(Object.entries(J.w).reduce((s, [k, w]) => s + dims[k] * w, 0)), t = score >= 74 ? 2 : score >= 58 ? 1 : 0;
  const by = [...new Set(all.map((x) => x.k))].map((k) => { const xs = all.filter((x) => x.k === k); return { k, xs, v: xs.reduce((s, x) => s + x.val, 0) / xs.length }; }).sort((a, b) => b.v - a.v || a.k - b.k);
  const best = by[0], worst = n > 1 ? by.at(-1) : null, star = [...best.xs].sort((a, b) => b.val - a.val)[0], crime = worst && [...worst.xs].sort((a, b) => a.val - b.val)[0];
  const of = (x) => `${x.p.name}的${nameOf(x.it)}`, plain = all.filter((x) => x.normal).sort((a, b) => a.f.odd - b.f.odd)[0];
  const say = [pick([['這是鍋嗎？這是營養午餐吧。', '太正常了，本魔王差點睡著。', '下次請再不正常一點。'], ['有點意思，還可以再大膽一點。', '本魔王皺了一下眉頭，這是好事。', '湯的顏色不錯，看不出是什麼。'], ['本魔王宣布，今晚不回地下室了。', '太離譜了，幫我打包一份。', '這鍋可以直接拿來守門。']][t])];
  if (combos.length) say.push(`${pick(combos).name}！${pick(['這道菜等很久了。', '這道要寫進菜單。'])}`);
  else if (dims.variety < 60) say.push('大家想到的都差不多，花樣可以再多一點。');
  if (star && t) say.push(pick([`${of(star)}最得我心。`, `先給${of(star)}一個掌聲。`]));
  if (plain && plain.f.odd < 2) say.push(pick([`${of(plain)}是不是走錯鍋了？`, `${of(plain)}太健康了，先記著。`]));
  const why = crime && `${nameOf(crime.it)}${crime.normal ? '太正常了' : crime.dup ? '已經有人丟過了' : '還不夠怪'}`;
  return { score, dims, combos, say, dark: true, mvp: { k: best.k, why: `${nameOf(star.it)}很有想法` }, culprit: worst && worst.v < best.v - 4 ? { k: worst.k, why } : null, judge: J.name, art: J.art };
}
export const span = (min) => (min < 60 ? `${min} 分鐘` : min < 1440 ? `${Math.floor(min / 60)} 小時${min % 60 ? ` ${min % 60} 分` : ''}` : `${Math.floor(min / 1440)} 天${Math.floor(min % 1440 / 60) ? ` ${Math.floor(min % 1440 / 60)} 小時` : ''}`);

export const DEMON = JUDGES.findIndex((j) => j.dark);
/* 把鍋子的狀態整理成最後的評分卡，真人與自動同一種格式 */
export function verdictOf(v) {
  if (!v.sealed) return null;
  const pot = { base: v.base, people: v.people, seed: v.seal.id, end: v.seal.time };
  const j = v.verdict?.data;
  if (j && j.judge === 255) {
    const dark = v.look === DARK, auto = autoJudge(pot, dark ? DEMON : 0), dims = Object.fromEntries(dimsOf(dark).map((d, i) => [d.id, j.scores[i] * 10]));
    const at = (k, why) => (k < v.people.length ? { k, why } : null);
    return { score: Math.round(j.scores.reduce((a, b) => a + b, 0) * 2.5), dims, combos: auto.combos, say: j.comment ? [j.comment] : ['（評審吃得太認真，沒有留話）'], mvp: at(j.mvp, '評審欽點'), culprit: at(j.culprit, '評審指認'), judge: j.name, art: HUMAN_ART, human: true, dark };
  }
  if (j) return autoJudge(pot, j.judge);
  return v.open.judge === 255 ? null : autoJudge(pot, v.open.judge);
}
export const baseName = (b) => BASES[b].name;
