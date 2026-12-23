// 產生攻略頁、sitemap、robots 與 404，並替 js/css 蓋版本號。每次上線前執行：node tools/build.mjs
import { writeFileSync, readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { FOODS, MENU, SECRET, CATS, foodSvg } from '../js/foods.js';
import { LOOKS, DARK_LOOK, lookSvg } from '../js/looks.js';
import { JUDGES, DEMON, DIMS, DARK_DIMS, DISHES } from '../js/judge.js';
import { TRIES, ROUNDS, EACH, STARS, dailyOf } from '../js/daily.js';
import { BADGES, badgeOf, giftText } from '../js/badges.js';
const root = new URL('../', import.meta.url), SITE = 'https://hotpot.sectools.tw/', today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
const out = (p, s) => { mkdirSync(new URL('./', new URL(p, root)), { recursive: true }); writeFileSync(new URL(p, root), s); };
/* 瀏覽器會把 js 快取好幾個小時。模組彼此 import，新舊混用會整頁壞掉，
   所以用 importmap 讓每個模組都帶上同一個版本號，改版時一起換掉。 */
const files = readdirSync(new URL('js/', root)).filter((f) => f.endsWith('.js')).sort();
const V = createHash('sha256').update([...files.map((f) => 'js/' + f), 'css/style.css'].map((f) => readFileSync(new URL(f, root), 'utf8')).join('\0')).digest('hex').slice(0, 8);
const OG = `assets/og.png?v=${createHash('sha256').update(readFileSync(new URL('assets/og.png', root))).digest('hex').slice(0, 8)}`; // 換圖時社群平台才會重抓
const FAQ = [
  ['需要註冊或下載嗎？', '不用。打開網頁就能煮，朋友點你傳的連結就能接著丟料。'],
  ['為什麼連結這麼長？', '整鍋資料都放在連結 # 後面，網站沒有資料庫。每多一個人丟料，連結就會長一點，請用「複製連結」整條複製。如果聊天軟體把它切斷，頁面會告訴你少了一截。'],
  ['兩個人同時丟料怎麼辦？', '不會蓋掉彼此。只要有人打開過兩個版本，鍋子就會自動併起來。也可以把聊天室裡的連結全部貼進「併鍋」，一次合好。'],
  ['可以偷改別人丟的料嗎？', '沒辦法不被發現。每一份料都有數位簽章，而且連著前一份，改掉任何一樣，封條就對不起來，頁面會直接說這鍋被動過手腳。不過暱稱是自己填的，網站無法確認對方是不是本人。'],
  ['路人鍋是什麼？', '每天一鍋的公開火鍋，台北時間半夜 12 點換新鍋，坐滿 8 個人就開鍋。暱稱用抽的，料只能從菜單挑。資料會公開放在 Nostr 中繼站，送出後不能刪除。'],
  ['黑暗鍋跟一般的鍋差在哪裡？', '黑暗鍋每人最多放一樣正常的料，其他都要是黑暗料理，自己帶的料也算。評分改由深夜大魔王來，看的是膽識、火候、花樣和驚喜，越離譜分數越高。平常會扣分的隱藏菜，在這裡反而加分。'],
  ['評審真的有在吃嗎？', '自動評審照固定規則算分，同一鍋不管誰打開，分數和評語都一樣。想要真的嘴巴，開鍋時選「真人評審」，把連結傳給他就行。'],
  ['隱藏食材和各國桌面怎麼拿？', '達成指定的成就就會送。例如在牛奶鍋丟起司，會拿到瑞士起司鍋桌面、法棍和巧克力。自己一個人開鍋也能解鎖，不用等朋友。'],
  ['朋友沒解鎖，看得到我的桌面嗎？', '看得到。開鍋的人選的桌面會跟著連結走，大家看到的都一樣。別人丟的隱藏食材，沒解鎖的人也看得到，只是自己還不能丟。'],
  ['一個人可以玩嗎？', '可以。最適合一個人的是今日菜單，每天一題，幾分鐘就能煮完。同一台裝置也能換不同暱稱輪流丟，或是去當天的路人鍋，跟不認識的人湊一桌。'],
  ['今日菜單每個人拿到的都一樣嗎？', '一樣。湯底、評審和冰箱裡的料只看台北時間的日期，所以可以跟朋友比分數。半夜 12 點換新的一題。'],
  ['人就在旁邊，要怎麼把鍋給他？', '丟完料後按「給旁邊的人掃」，會跳出 QR Code，對方用手機相機一掃就能接著丟。人越多，QR Code 的格子越密，掃不到時把螢幕調亮，或改用複製連結。'],
  ['成就存在哪裡？', '存在你的瀏覽器裡。換手機、換瀏覽器或清除瀏覽資料，就會重新開始。'],
];
const FOOD = Object.fromEntries(FOODS.map((f) => [f.key, f])), icon = (k, mood = 'bath') => foodSvg(FOOD[k], mood);
const ABOUT = `<div class="slip">
<section><h2>甩鍋大會是什麼</h2><p>甩鍋大會是免註冊、免下載的線上火鍋小遊戲。每個人輪流往同一鍋丟料，再把連結傳給下一位。人到齊就掀鍋蓋，由巷口阿嬤、米其淋密探、隔壁的貓或你指定的朋友打分數，選出 MVP 和背鍋俠。</p></section>
<section><h2>三種玩法</h2><ul class="how">
<li>${icon('beef')}<span><b>揪團鍋：跟朋友一起煮。</b>2 到 12 個人接力，一條連結傳到底。只有拿到連結的人進得來。想玩刺激一點，可以選黑暗鍋，越離譜分數越高。<a href="#new" data-act="new">揪團開一鍋</a>、<a href="#dark" data-act="dark">開黑暗鍋</a></span></li>
<li>${icon('chicken')}<span><b>今日菜單：一個人就能煮。</b>每天一題，大家的冰箱都一樣，分 ${ROUNDS} 輪下料，看誰最接近當天最高分。<a href="#daily" data-act="daily">煮今天這題</a></span></li>
<li>${icon('duck')}<span><b>路人鍋：跟陌生人湊一桌。</b>每天一鍋公開的火鍋，坐滿 8 個人就開鍋。<a href="#public" data-act="public">去湊一腳</a></span></li></ul></section>
<section><h2>什麼時候適合玩</h2><p>跨年等倒數、尾牙等上菜、遠距團隊開會前暖場，或是群組安靜太久的時候。每個人只要花一兩分鐘丟料，不用同時在線上。<a href="party/">看各種聚會怎麼設定</a></p></section>
<section><h2>常見問題</h2>${['需要註冊或下載嗎？', '一個人可以玩嗎？', '為什麼連結這麼長？', '兩個人同時丟料怎麼辦？', '評審真的有在吃嗎？'].map((q) => `<details><summary>${q}</summary><p>${FAQ.find((f) => f[0] === q)[1]}</p></details>`).join('')}</section>
<section><h2>煮之前可以先看</h2><ul><li><a href="guide/">玩法攻略和 ${FOODS.length} 種食材圖鑑</a>：評審口味、六國桌面和隱藏食材怎麼拿</li><li><a href="order/">火鍋下料順序</a>：真的要煮火鍋時，先放什麼、怎麼看熟了沒</li><li><a href="party/">聚會玩法</a>：跨年、尾牙、遠距團隊的設定建議</li></ul></section>
</div>`;
const index = readFileSync(new URL('index.html', root), 'utf8')
  .replace(/assets\/og\.png(\?v=\w+)?/g, OG)
  .replace(/css\/style\.css(\?v=\w+)?/, `css/style.css?v=${V}`).replace(/js\/main\.js(\?v=\w+)?"><\/script>/, `js/main.js?v=${V}"></script>`)
  .replace(/<!-- about:start -->[\s\S]*?<!-- about:end -->/, () => `<!-- about:start -->\n${ABOUT}\n<!-- about:end -->`)
  .replace(/\d+ 種手繪食材，其中 \d+ 種/, `${FOODS.length} 種手繪食材，其中 ${SECRET.length} 種`).replace(/\d+ 個成就，/, `${BADGES.length} 個成就，`).replace(/\d+ 道隱藏菜/, `${DISHES.length} 道隱藏菜`)
  .replace(/<!-- v:start -->[\s\S]*?<!-- v:end -->/, `<!-- v:start -->
<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(files.filter((f) => f !== 'main.js').map((f) => [`./js/${f}`, `./js/${f}?v=${V}`])) })}</script>
${files.map((f) => `<link rel="modulepreload" href="js/${f}?v=${V}">`).join('\n')}
<!-- v:end -->`);
out('index.html', index);
const pick = (re) => index.match(re)[0];
const brand = pick(/<a class="brand"[\s\S]*?<\/a>/).replace('href="#" data-act="home"', 'href="/"'), foot = pick(/<footer[\s\S]*?<\/footer>/).replace(/href="(guide|order|party)\//g, 'href="/$1/');
const fonts = pick(/<link rel="preconnect"[\s\S]*?display=swap">/);
const head = (t, d, path, extra = '') => `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
${path === null ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="甩鍋大會">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${OG}">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#BFE3F7">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
${fonts}
<link rel="stylesheet" href="/css/style.css?v=${V}">
${extra}
</head>
<body>
<header class="top">${brand}<a class="btn yel" style="min-height:44px;font-size:15px;box-shadow:none;border-width:3px" href="/#new">開一鍋</a></header>
`;
const WORLD = [
  ['台式辦桌', '搭起棚子、鋪上紅桌巾，總鋪師在路邊就能開席。桌緣用了棚子的紅藍白條紋。'],
  ['日式壽喜燒', '牛肉在鐵鍋裡和醬油、糖一起煮，夾起來再沾生蛋液。桌布是海浪紋，鍋子換成黑鐵鍋。'],
  ['韓式部隊鍋', '韓戰後物資不足，有人把美軍基地流出來的午餐肉、香腸和泡菜煮成一鍋。鍋子是韓國人煮泡麵用的黃色鋁鍋。'],
  ['泰式冬蔭', '冬蔭是泰國的酸辣湯，香茅、南薑、檸檬和辣椒一起下，最常配蝦。紫色桌布配金色花瓣邊。'],
  ['川味麻辣', '牛油、辣椒和花椒煮出來的紅湯，毛肚下鍋涮十幾秒就要撈。漆木桌配銅鍋。'],
  ['瑞士起司鍋', '起司加白酒融化，用長叉子叉麵包去沾。麵包掉進鍋裡的人，照慣例要接受小處罰。'],
];
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const crumb = (name, path) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '甩鍋大會', item: SITE }, { '@type': 'ListItem', position: 2, name, item: `${SITE}${path}` }] });
const more = (now) => `<section><h2>接著看</h2><ul>${[['guide/', '玩法攻略和食材圖鑑'], ['order/', '火鍋下料順序：先放什麼、怎麼看熟了沒'], ['party/', '聚會玩法：跨年、尾牙、遠距團隊怎麼設定']].filter(([p]) => p !== now).map(([p, n]) => `<li><a href="/${p}">${n}</a></li>`).join('')}</ul></section>`;
const page = (path, crumbName, title, desc, body, graph = []) => out(`${path}index.html`, head(title, desc, path, ld({ '@context': 'https://schema.org', '@graph': [...graph, crumb(crumbName, path)] })) + `<main class="doc"><article class="slip">\n${body}\n${more(path)}</article></main>${foot}</body></html>\n`);
const article = (headline, path) => ({ '@type': 'Article', headline, inLanguage: 'zh-TW', image: `${SITE}${OG}`, datePublished: '2026-12-23', dateModified: today, mainEntityOfPage: `${SITE}${path}`, author: { '@type': 'Organization', name: 'SecTools.tw', url: 'https://sectools.tw/' } });
const cook = ['秒熟，晚點丟', '隨時可丟', '耐煮，早點丟'], pct = (n) => `${Math.round(n * 100)}%`;
const base = MENU.map((i) => FOODS[i]), secret = SECRET.map((i) => FOODS[i]);
const names = (c) => base.filter((f) => f.cook === c && f.cat !== 'dark').map((f) => f.name).join('、');
page('guide/', '玩法與食材圖鑑', `甩鍋大會攻略：丟料順序、各國火鍋桌面與 ${secret.length} 種隱藏食材解鎖`, `毛肚、泡菜、龍蝦要怎麼拿？整理甩鍋大會的丟料順序、評審口味、今日菜單和 ${DISHES.length} 道隱藏菜的提示，還有壽喜燒、部隊鍋、冬蔭等各國桌面的解鎖方式，附 ${FOODS.length} 種食材圖鑑。`, `<h1>甩鍋大會怎麼玩</h1>
<p class="lead">甩鍋大會是多人接力的線上煮火鍋小遊戲。一個人開鍋，其他人輪流丟料，最後掀鍋蓋評分。</p>
<section><h2>三步驟煮一鍋</h2>
<ol><li><b>開鍋。</b>取個鍋名，選湯底、人數（2 到 12 人）和每人丟幾樣。</li><li><b>丟料，然後甩鍋。</b>挑好料、留下暱稱，把新的連結傳給下一位。整鍋都在連結裡，所以一定要傳最新的那一條。</li><li><b>掀鍋蓋。</b>人到齊就能開鍋，選自動評審或真人評審，結果可以存成圖片傳回群組。</li></ol>
<p>想要刺激一點，開鍋前打開「盲丟」，大家要到最後才知道別人丟了什麼。</p>
<p>人就在旁邊的話，按「給旁邊的人掃」會跳出 QR Code，對方掃了就能接著丟。</p>
<a class="btn red" href="/#new">揪團開一鍋</a> <a class="btn yel" href="/#daily">煮今日菜單</a> <a class="btn" href="/#public">去路人鍋湊一腳</a></section>
<section id="daily"><h2>今日菜單：一個人也能煮</h2>
<p>每天一題，湯底、評審和冰箱裡的 ${dailyOf(today).fridge.length} 樣料都由日期決定，所以每個人拿到的題目一樣。分 ${ROUNDS} 輪下鍋，每輪丟 ${EACH} 樣，剩下的不用。</p>
<p>星星看的是離當天最高分有多近：到 ${pct(STARS[0])} 拿一顆，${pct(STARS[1])} 兩顆，${pct(STARS[2])} 三顆。每天可以煮 ${TRIES} 次，留最好的那次。${TRIES} 次用完後，會告訴你最高分怎麼煮。</p>
<p>訣竅是先看評審是誰。阿嬤看重均衡和火候，密探看重鮮味，貓只看有沒有魚。接著把耐煮的放第一輪、秒熟的放第三輪。</p></section>
<section><h2>想拿高分，丟料順序很重要</h2>
<p>你是第幾棒，會影響該丟什麼。耐煮的料要早點下，秒熟的料等到快開鍋再丟。</p>
<h3>前幾棒適合丟</h3><p>${names(2)}。</p><h3>最後幾棒適合丟</h3><p>${names(0)}。</p>
<p>湯底也有合拍的料，例如麻辣鍋配鴨血和豆腐、沙茶鍋配牛五花。湊到特定組合還會變成一道隱藏菜，直接加分。</p>
<p>這是遊戲裡的規則。真的要煮火鍋，請看<a href="/order/">火鍋下料順序</a>。</p></section>
<section><h2>評審怎麼打分數</h2>
<ul><li><b>鮮味：</b>食材本身鮮不鮮、跟湯底合不合、有沒有湊出隱藏菜。</li><li><b>火候：</b>丟料的順序對不對。</li><li><b>均衡：</b>肉、海鮮、菜、火鍋料、主食有沒有都顧到。</li><li><b>膽識：</b>黑暗料理丟得夠不夠多。</li></ul>
<p>三位自動評審在意的事情不一樣：</p><div class="wide"><table><thead><tr><th>評審</th>${DIMS.map((d) => `<th>${d.name}</th>`).join('')}<th>個性</th></tr></thead><tbody>${JUDGES.filter((j) => !j.dark).map((j) => `<tr><th>${j.name}</th>${DIMS.map((d) => `<td>${pct(j.w[d.id])}</td>`).join('')}<td>${j.sea ? `${j.tag}，海鮮占 ${pct(j.sea)}` : j.tag}</td></tr>`).join('')}</tbody></table></div></section>
<section id="dark"><h2>黑暗鍋：越離譜分數越高</h2>
<div class="world"><div>${lookSvg(DARK_LOOK)}<div><h3>規則只有一條</h3><p>每人最多放一樣正常的料，其他都要是黑暗料理。自己帶的料也算黑暗料理。開鍋時打開「黑暗鍋」，桌子會換成大魔王的餐桌。</p></div></div></div>
<p style="margin-top:12px">評審是只在黑暗鍋出場的${JUDGES[DEMON].name}，他看的是另外四件事：</p>
<ul><li><b>膽識（${pct(JUDGES[DEMON].w.daring)}）：</b>料有多怪。藍白拖、榴槤、霜淇淋和路邊撿的隨身碟都是滿級。</li><li><b>火候（${pct(JUDGES[DEMON].w.timing)}）：</b>就算是拖鞋也有順序，耐煮的一樣要早點丟。</li><li><b>花樣（${pct(JUDGES[DEMON].w.variety)}）：</b>大家丟的都不一樣，分數比較高。</li><li><b>驚喜（${pct(JUDGES[DEMON].w.surprise)}）：</b>湊到隱藏菜就加分，平常會扣分的在這裡也變成加分。</li></ul>
<p>全部丟最怪的那幾樣，花樣就會變少。先看看前面的人丟了什麼，再補一樣還沒出現的，通常比較划算。想找阿嬤來評也可以，只是她可能會念很久。</p>
<a class="btn red" href="/#dark">開一鍋黑暗的</a></section>
<section id="dishes"><h2>${DISHES.length} 道隱藏菜的提示</h2>
<p>特定的料湊在同一鍋，就會變成一道隱藏菜。湊到過的會收進遊戲裡的<a href="/#dishes">隱藏菜圖鑑</a>，名字留給你自己發現，這裡只放提示：</p>
<ul>${DISHES.map((d) => `<li>${d.hint}${d.pts < 0 ? '（會扣分，黑暗鍋除外）' : ''}</li>`).join('')}</ul></section>
<section id="world"><h2>六國火鍋桌面，怎麼解鎖</h2>
<p>桌面會換掉底色、桌布和鍋子。開鍋的人選哪一種，拿到連結的人就看到哪一種。還沒解鎖也能先去路人鍋看看，那裡每天換一種桌面。</p>
<div class="world">${WORLD.map(([name, text]) => { const l = LOOKS.find((x) => x.name === name), b = badgeOf(l.need); return `<div>${lookSvg(l)}<div><h3>${name}</h3><p>${text}</p><p class="how2"><b>${b.how}</b>，就會拿到這個桌面，還有${FOODS.filter((f) => f.need === l.need).map((f) => f.name).join('和')}。</p></div></div>`; }).join('')}</div></section>
<section id="secret"><h2>${secret.length} 種隱藏食材</h2><p>解鎖後會出現在丟料畫面的「隱藏」分頁。有些湊在一起會變成新的隱藏菜，例如檸檬配鮮蝦、泡菜配午餐肉和科學麵。</p>
<ul class="atlas">${secret.map((f) => `<li>${foodSvg(f, 'bath')}${f.name}<small>${badgeOf(f.need).how}</small></li>`).join('')}</ul></section>
<section><h2>${base.length} 種基本食材圖鑑</h2><p>這些一開始就能用。</p>${CATS.map((c) => `<h3>${c.id === 'dark' ? '黑暗料理' : c.name}</h3><ul class="atlas">${base.filter((f) => f.cat === c.id).map((f) => `<li>${foodSvg(f, c.id === 'dark' ? 'idle' : 'bath')}${f.name}<small>${cook[f.cook]}</small></li>`).join('')}</ul>`).join('')}
<p style="margin-top:12px">菜單上沒有的，可以選「自帶」，寫上名字就會裝進福袋下鍋。</p></section>
<section><h2>${BADGES.length} 個成就</h2><ul>${BADGES.map((b) => `<li><b>${b.name}：</b>${b.how}${giftText(b) ? `，送${giftText(b)}` : ''}</li>`).join('')}</ul></section>
<section><h2>常見問題</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}</section>`, [{ '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }]);
const SRC = {
  fda: ['食品藥物管理署〈火鍋食用安全指南〉', 'https://www.fda.gov.tw/Tc/PublishOtherEpaperContent.aspx?id=1606&tid=5526', '食藥署'],
  cfs: ['香港食物安全中心〈火鍋安全要認識〉', 'https://www.cfs.gov.hk/tc_chi/multimedia/multimedia_pub/files/food_safety_in_hotpot_cooking.pdf', '香港食安中心'],
  hev: ['香港食物安全中心〈食物安全焦點〉戊型肝炎專文', 'https://www.cfs.gov.hk/tc_chi/multimedia/multimedia_pub/multimedia_pub_fsf_54_01.html', '香港食安中心'],
  od: ['東方日報〈邊奴必學烚‧配技巧〉，受訪者是火鍋店業者', 'https://orientaldaily.on.cc/cnt/lifestyle/20181123/mobile/odn-20181123-1123_00296_001.html', '火鍋店業者'],
};
const cite = (k) => `<a href="${SRC[k][1].replace('&', '&amp;')}" target="_blank" rel="noopener">${SRC[k][2]}</a>`;
const STEPS = [
  ['根莖類和耐煮的菜', 'corn daikon taro pumpkin shiitake', '湯滾了就先下。這些要煮一陣子才會軟，湯也會跟著變甜。'],
  ['肉片和海鮮', 'beef pork shrimp salmon clam', '分批放，不要一次倒滿。放下去湯會降溫，等再滾起來才開始算時間。'],
  ['火鍋料和豆腐', 'gongwan eggdump naruto kani tofu', '大多是冷凍的，丸子可以先切開，中間比較快熱透。'],
  ['葉菜和麵', 'bokchoy enoki noodles udon', '葉菜燙一下就軟。麵會吸湯，也會讓湯變濁，留到最後剛好收尾。'],
];
const DONE = [
  ['beef', '薄切牛肉片', '約 20 秒，看不到血水', 'od'], ['shrimp', '鮮蝦', '整隻殼變紅再吃，蝦頭盡量不吃', 'cfs'], ['salmon', '薄切魚片', '約 1 分鐘，厚切要更久', 'od'],
  ['clam', '帶殼的貝類', '殼打開後，再煮 3 到 5 分鐘', 'hev'], ['crab', '去殼的蚵（生蠔）', '在滾水裡至少煮 3 分鐘', 'cfs'], ['duckblood', '鴨血、米血糕', '約 5 分鐘', 'od'], ['pork', '切片豬肝', '在滾水裡至少煮 3 到 5 分鐘，越厚越久', 'hev'], ['gongwan', '貢丸、肉丸', '先切開到中心再下鍋，中間熱透才吃', 'cfs'],
].map(([k, n, t, src]) => `<tr><th>${['crab', 'pork'].includes(k) ? '' : icon(k)}<span>${n}</span></th><td>${t}</td><td>${cite(src)}</td></tr>`).join('');
page('order/', '火鍋下料順序', '火鍋下料順序：先放什麼、後放什麼，怎麼看熟了沒｜甩鍋大會', '煮火鍋先放根莖類，再放肉片和海鮮，火鍋料和豆腐排後面，葉菜和麵收尾。整理蝦子、蛤蜊、貢丸、鴨血怎麼看熟了沒，附食藥署和香港食安中心的資料來源。', `<h1>火鍋下料順序：<span class="nb">先放什麼、後放什麼</span></h1>
<p class="lead">先放根莖類，再放肉片和海鮮，接著是火鍋料和豆腐，最後才是葉菜和麵。</p>
<section><h2>照這個順序放</h2><ol class="order">${STEPS.map(([n, keys, t]) => `<li><div><h3>${n}</h3><p>${t}</p></div><span>${keys.split(' ').map((k) => icon(k)).join('')}</span></li>`).join('')}</ol>
<p>前三步是${cite('fda')}請食品科學教授整理的順序。葉菜和麵他們沒有特別排，放最後是我們的建議。</p></section>
<section><h2>怎麼看熟了沒</h2><div class="wide"><table class="done"><thead><tr><th>食材</th><th>參考時間和樣子</th><th>誰說的</th></tr></thead><tbody>${DONE}</tbody></table></div>
<p style="margin-top:12px">時間都從湯滾著的時候算。切得厚、一次放很多、火比較小，都要再久一點，沒把握就多煮一下。豬肉和雞肉要煮到全熟，雞腿這種帶骨的肉要煮更久。</p>
<p>火鍋店業者的時間是以口感為主，家裡有長輩、小孩或孕婦時，建議煮到全熟。</p>
<p>毛肚常聽到「七上八下」，也是口感的講法。內臟還是煮熟再吃比較安心。</p></section>
<section><h2>吃得安心的幾個小習慣</h2><ul>
<li><b>準備兩套筷子。</b>一套夾生的，一套夾熟的，樣式不同比較不會拿錯。（${cite('cfs')}）</li>
<li><b>加湯加料後，等再滾起來。</b>湯一直滾著，料才熟得均勻。（${cite('fda')}、${cite('cfs')}）</li>
<li><b>冷凍肉放冷藏退冰。</b>放在室溫退冰，細菌容易變多。（${cite('cfs')}）</li>
<li><b>沾醬先不加生蛋。</b>生雞蛋可能帶有沙門氏菌，長輩、小孩和孕婦要特別留意。（${cite('cfs')}）</li>
<li><b>湯底當天喝完。</b>受訪教授不建議留到隔天。真的要留，再吃之前要整鍋煮滾，食材中心到 70°C 以上。（${cite('fda')}）</li></ul></section>
<section><h2>在遊戲裡練習排順序</h2>
<p>甩鍋大會的「火候」分數，看的就是丟料順序。遊戲的規則比較簡單，只分成三種：</p>
<h3>耐煮，早點丟</h3><p>${names(2)}。</p><h3>隨時可丟</h3><p>${names(1)}。</p><h3>秒熟，晚點丟</h3><p>${names(0)}。</p>
<p>今日菜單每天給你 ${dailyOf(today).fridge.length} 樣料，分 ${ROUNDS} 輪下鍋，剛好可以練習。</p>
<a class="btn red" href="/#daily">煮今日菜單</a> <a class="btn" href="/#new">揪朋友開一鍋</a></section>
<section><h2>資料來源</h2><ul>${Object.values(SRC).map(([n, u]) => `<li><a href="${u.replace('&', '&amp;')}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul></section>`, [article('火鍋下料順序：先放什麼、後放什麼', 'order/')]);
const PARTY = [
  ['兩個人', '2 人', '8 樣', '料多才湊得出隱藏菜。輪流丟完，各自猜分數再掀鍋蓋。'],
  ['朋友圍爐', '4 到 6 人', '5 樣', '真的在吃火鍋時，用 QR Code 傳給隔壁的人。評審請全桌最會煮的那位當。'],
  ['跨年倒數', '6 到 8 人', '3 樣', '打開盲丟，11 點開始傳，倒數完再一起掀鍋蓋。'],
  ['公司尾牙', '一桌一鍋，8 到 12 人', '3 樣', '各桌選同一種湯底、同一位自動評審，最後比哪一桌分數高。'],
  ['遠距團隊', '5 到 10 人', '3 樣', '前一天把連結丟進群組，大家有空再丟。開會前五分鐘分享畫面掀鍋蓋。'],
];
page('party/', '聚會玩法', '線上聚會小遊戲：跨年、尾牙、遠距團隊用一鍋火鍋暖場｜甩鍋大會', '找跨年、尾牙、圍爐或遠距團隊能玩的線上小遊戲？甩鍋大會免註冊、免下載，2 到 12 人用一條連結接力煮火鍋。整理各種場合的人數、每人丟幾樣和評審設定。', `<h1>聚會暖場，一起煮一鍋</h1>
<p class="lead">2 到 12 個人，一條連結，每人花一兩分鐘丟料。不用註冊，也不用大家同時上線。</p>
<section><h2>各種場合怎麼設定</h2><ul class="party">${PARTY.map(([a, b, c, d]) => `<li><h3>${a}</h3><b>${b}，每人丟 ${c}</b><p>${d}</p></li>`).join('')}</ul>
<p style="margin-top:12px">人多的時候選「3 樣」，連結比較短，也比較不會等太久。超過 12 個人就分成兩鍋，再互相比分數。</p>
<a class="btn red" href="/#new">現在開一鍋</a></section>
<section><h2>主揪可以這樣帶</h2><ol>
<li><b>先排順序。</b>在群組裡喊一聲，讓大家 +1，照留言順序傳。</li>
<li><b>自己先丟。</b>第一棒適合丟玉米、蘿蔔這種耐煮的料。</li>
<li><b>傳最新的那條連結。</b>每個人丟完都會拿到新連結，貼回群組給下一位。</li>
<li><b>有人在忙就跳過。</b>主揪可以按「不等了，直接開鍋」，不用等所有人。</li>
<li><b>一起掀鍋蓋。</b>把畫面投影或分享出來，最後存成圖片傳回群組。</li></ol>
<p>兩個人不小心同時丟也沒關係，把兩條連結都打開過，鍋子就會自動併起來。</p></section>
<section><h2>想多點變化</h2><ul>
<li><b>盲丟：</b>開鍋前看不到別人丟了什麼，很容易湊出一鍋甜點。</li>
<li><b>黑暗鍋：</b>每人最多一樣正常的料，由深夜大魔王評分。搭配盲丟，掀鍋蓋的時候最熱鬧。</li>
<li><b>真人評審：</b>把連結傳給壽星、主管或新同事，讓他來打分數、寫評語。</li>
<li><b>主題鍋：</b>先講好規則，例如只能丟白色的、只能丟海裡的，或只能丟自己討厭的料。</li>
<li><b>自帶食材：</b>菜單上沒有的可以自己打字，很適合放只有你們懂的梗。</li>
<li><b>今日菜單比賽：</b>大家煮同一題，十分鐘後在群組貼成績，看誰的星星最多。</li></ul>
<a class="btn yel" href="/#daily">看今天的題目</a></section>
<section><h2>主揪常問的問題</h2>
<h3>連結會過期嗎？</h3><p>不會。整鍋資料都在連結裡，過幾天再打開也接得下去。</p>
<h3>大家的名字會被存到哪裡嗎？</h3><p>揪團鍋的暱稱和料只放在連結 # 後面，不會送到網站伺服器。拿到連結的人都看得到，所以暱稱不用寫全名。</p>
<h3>同一鍋會不會算出不同分數？</h3><p>不會。自動評審照固定規則算分，誰打開都一樣，適合拿來比賽。</p>
<h3>聊天軟體貼不下連結怎麼辦？</h3><p>每人丟 5 樣、超過 10 個人時，Discord 免費帳號的一則訊息可能會貼不下。改成每人 3 樣，或人在旁邊時用 QR Code。</p></section>`, [article('聚會暖場，一起煮一鍋', 'party/')]);
out('404.html', head('這鍋不見了｜甩鍋大會', '找不到這個頁面。', null) + `<main class="doc"><div class="slip stack err" style="text-align:center">${foodSvg(FOODS.find((f) => f.key === 'egg'), 'sad')}<h1>這裡沒有鍋</h1><p>網址可能打錯了，或是少了一截。</p><a class="btn red" href="/">回甩鍋大會</a></div></main>${foot}</body></html>\n`);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'guide/', 'order/', 'party/'].map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log('ok', V, FOODS.length, 'foods', BADGES.length, 'badges');
