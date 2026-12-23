// 產生攻略頁、sitemap、robots 與 404。改了食材或評審之後執行：node tools/build.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { FOODS, CATS, foodSvg } from '../js/foods.js';
import { JUDGES, DIMS } from '../js/judge.js';
import { BADGES } from '../js/badges.js';
const root = new URL('../', import.meta.url), SITE = 'https://hotpot.sectools.tw/', today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
const out = (p, s) => writeFileSync(new URL(p, root), s);
const index = readFileSync(new URL('index.html', root), 'utf8');
const pick = (re) => index.match(re)[0];
const brand = pick(/<a class="brand"[\s\S]*?<\/a>/).replace('href="#" data-act="home"', 'href="/"'), foot = pick(/<footer[\s\S]*?<\/footer>/).replaceAll('href="guide/"', 'href="/guide/"');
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
<meta property="og:image" content="${SITE}assets/og.png">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#B9E3D5">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
${fonts}
<link rel="stylesheet" href="/css/style.css">
${extra}
</head>
<body>
<header class="top">${brand}<a class="btn yel" style="min-height:44px;font-size:15px;box-shadow:none;border-width:3px" href="/#new">開一鍋</a></header>
`;
const FAQ = [
  ['需要註冊或下載嗎？', '不用。打開網頁就能煮，朋友點你傳的連結就能接著丟料。'],
  ['為什麼連結這麼長？', '整鍋資料都放在連結 # 後面，網站沒有資料庫。每多一個人丟料，連結就會長一點，請用「複製連結」整條複製。如果聊天軟體把它切斷，頁面會告訴你少了一截。'],
  ['兩個人同時丟料怎麼辦？', '不會蓋掉彼此。只要有人打開過兩個版本，鍋子就會自動併起來。也可以把聊天室裡的連結全部貼進「併鍋」，一次合好。'],
  ['可以偷改別人丟的料嗎？', '沒辦法不被發現。每一份料都有數位簽章，而且連著前一份，改掉任何一樣，封條就對不起來，頁面會直接說這鍋被動過手腳。不過暱稱是自己填的，網站無法確認對方是不是本人。'],
  ['路人鍋是什麼？', '每天一鍋的公開火鍋，台北時間半夜 12 點換新鍋，坐滿 8 個人就開鍋。暱稱用抽的，料只能從菜單挑。資料會公開放在 Nostr 中繼站，送出後不能刪除。'],
  ['評審真的有在吃嗎？', '自動評審照固定規則算分，同一鍋不管誰打開，分數和評語都一樣。想要真的嘴巴，開鍋時選「真人評審」，把連結傳給他就行。'],
  ['成就存在哪裡？', '存在你的瀏覽器裡。換手機、換瀏覽器或清除瀏覽資料，就會重新開始。'],
];
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const cook = ['秒熟，晚點丟', '隨時可丟', '耐煮，早點丟'], pct = (n) => `${Math.round(n * 100)}%`;
const names = (c) => FOODS.filter((f) => f.cook === c && f.cat !== 'dark').map((f) => f.name).join('、');
out('guide/index.html', head('甩鍋大會怎麼玩？多人線上煮火鍋玩法、食材圖鑑與高分攻略', `甩鍋大會的完整玩法：怎麼揪團開鍋、什麼時候丟什麼料、評審怎麼打分數，附 ${FOODS.length} 種食材圖鑑和常見問題。`, 'guide/', ld({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '甩鍋大會', item: SITE }, { '@type': 'ListItem', position: 2, name: '玩法與食材圖鑑', item: `${SITE}guide/` }] }] })) + `<main class="doc"><article class="slip">
<h1>甩鍋大會怎麼玩</h1>
<p class="lead">甩鍋大會是多人接力的線上煮火鍋小遊戲。一個人開鍋，其他人輪流丟料，最後掀鍋蓋評分。</p>
<section><h2>三步驟煮一鍋</h2>
<ol><li><b>開鍋。</b>取個鍋名，選湯底、人數（2 到 12 人）和每人丟幾樣。</li><li><b>丟料，然後甩鍋。</b>挑好料、留下暱稱，把新的連結傳給下一位。整鍋都在連結裡，所以一定要傳最新的那一條。</li><li><b>掀鍋蓋。</b>人到齊就能開鍋，選自動評審或真人評審，結果可以存成圖片傳回群組。</li></ol>
<p>想要刺激一點，開鍋前打開「盲丟」，大家要到最後才知道別人丟了什麼。</p>
<a class="btn red" href="/#new">揪團開一鍋</a> <a class="btn yel" href="/#public">去路人鍋湊一腳</a></section>
<section><h2>想拿高分，丟料順序很重要</h2>
<p>你是第幾棒，會影響該丟什麼。耐煮的料要早點下，秒熟的料等到快開鍋再丟。</p>
<h3>前幾棒適合丟</h3><p>${names(2)}。</p><h3>最後幾棒適合丟</h3><p>${names(0)}。</p>
<p>湯底也有合拍的料，例如麻辣鍋配鴨血和豆腐、沙茶鍋配牛五花。湊到特定組合還會變成一道隱藏菜，直接加分。</p></section>
<section><h2>評審怎麼打分數</h2>
<ul><li><b>鮮味：</b>食材本身鮮不鮮、跟湯底合不合、有沒有湊出隱藏菜。</li><li><b>火候：</b>丟料的順序對不對。</li><li><b>均衡：</b>肉、海鮮、菜、火鍋料、主食有沒有都顧到。</li><li><b>膽識：</b>黑暗料理丟得夠不夠多。</li></ul>
<p>三位自動評審在意的事情不一樣：</p><div class="wide"><table><thead><tr><th>評審</th>${DIMS.map((d) => `<th>${d.name}</th>`).join('')}<th>個性</th></tr></thead><tbody>${JUDGES.map((j) => `<tr><th>${j.name}</th>${DIMS.map((d) => `<td>${pct(j.w[d.id])}</td>`).join('')}<td>${j.sea ? `${j.tag}，海鮮占 ${pct(j.sea)}` : j.tag}</td></tr>`).join('')}</tbody></table></div></section>
<section><h2>${FOODS.length} 種食材圖鑑</h2>${CATS.map((c) => `<h3>${c.id === 'dark' ? '黑暗料理' : c.name}</h3><ul class="atlas">${FOODS.filter((f) => f.cat === c.id).map((f) => `<li>${foodSvg(f, c.id === 'dark' ? 'idle' : 'bath')}${f.name}<small>${cook[f.cook]}</small></li>`).join('')}</ul>`).join('')}
<p style="margin-top:12px">菜單上沒有的，可以選「自己帶」，寫上名字就會裝進福袋下鍋。</p></section>
<section><h2>${BADGES.length} 個成就</h2><ul>${BADGES.map((b) => `<li><b>${b.name}：</b>${b.how}</li>`).join('')}</ul></section>
<section><h2>常見問題</h2>${FAQ.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')}</section>
</article></main>${foot}</body></html>\n`);
out('404.html', head('這鍋不見了｜甩鍋大會', '找不到這個頁面。', null) + `<main class="doc"><div class="slip stack err" style="text-align:center">${foodSvg(FOODS.find((f) => f.key === 'egg'), 'sad')}<h1>這裡沒有鍋</h1><p>網址可能打錯了，或是少了一截。</p><a class="btn red" href="/">回甩鍋大會</a></div></main>${foot}</body></html>\n`);
out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'guide/'].map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log('ok', FOODS.length, 'foods', BADGES.length, 'badges');
