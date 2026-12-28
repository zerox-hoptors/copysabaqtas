// A plain page for every grade and subject. The site itself lives behind «#», which search engines do not read, so these pages are what they can find.
import { SUBJECTS, hasTerm, lessonsOf, testsOf } from '../shared/plan.js';

const GRADES = Array.from({ length: 11 }, (_, i) => i + 1);
const LATIN = { а: 'a', ә: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ұ: 'u', ү: 'u', ф: 'f', х: 'h', һ: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sh', ы: 'y', і: 'i', э: 'e', ю: 'yu', я: 'ya', ъ: '', ь: '' };
const slug = s => [...s.toLowerCase()].map(c => LATIN[c] ?? (/[a-z0-9]/.test(c) ? c : '-')).join('').replace(/-+/g, '-').replace(/^-|-$/g, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const name = c => c.name || SUBJECTS[c.s], gradeUrl = g => `sabaq/${g}-synyp.html`, courseUrl = (g, c) => `sabaq/${g}-synyp-${slug(name(c))}.html`;
const CSS = `*{box-sizing:border-box}body{margin:0;font:17px/1.55 "Golos Text",system-ui,"Segoe UI",Roboto,Arial,sans-serif;color:#1b1b25;background:#f3f4f6}a{color:#0b4f96}
header{background:#15151d}header div{display:flex;justify-content:space-between;align-items:center;gap:16px;max-width:980px;margin:auto;padding:12px 20px}header a{display:flex;align-items:center;gap:10px;color:#fff;font-weight:700;font-size:19px;text-decoration:none}
.btn{display:inline-block;background:#ffd21f;color:#15151d!important;font-weight:700;font-size:17px;padding:11px 20px;border-radius:14px;text-decoration:none}main{max-width:980px;margin:0 auto;padding:26px 20px 50px}h1{font-size:clamp(28px,5vw,42px);line-height:1.12;margin:10px 0 12px;text-wrap:balance}h2{font-size:23px;line-height:1.25;margin:38px 0 10px}h3{font-size:18px;margin:22px 0 6px}
.path{font-size:15px;color:#5d6070}.path a{color:inherit}ol,ul{margin:0;padding:0;list-style:none}.box{background:#fff;border-radius:18px;overflow:hidden}.box li+li{border-top:1px solid #e6e7ec}.box a{display:block;padding:11px 18px;text-decoration:none;font-weight:600}.box a:hover{background:#fff8d6}.box small{display:block;font-weight:400;font-size:14.5px;line-height:1.45;color:#5d6070}
.near{display:flex;flex-wrap:wrap;gap:8px}.near a{display:block;background:#fff;border-radius:12px;padding:9px 14px;text-decoration:none;font-weight:600}.near [aria-current]{background:#15151d;color:#fff}.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.cards a{display:block;height:100%;background:#fff;border-radius:18px;padding:16px 18px;text-decoration:none;font-weight:700;font-size:18px}.cards small{display:block;font-weight:400;font-size:15px;color:#5d6070}
footer{max-width:980px;margin:auto;padding:0 20px 40px;display:flex;flex-wrap:wrap;gap:8px 22px;font-size:15px}footer a{color:#1b1b25;padding:6px 0}a:focus-visible{outline:3px solid #0b57a4;outline-offset:2px}`;

/** «ҚМЖ» is ready for every topic; the tests only where the subject has them. */
const kinds = (g, c) => ['ҚМЖ', ...(testsOf(g, c).length ? ['БЖБ'] : []), ...(hasTerm(c.s) && g >= 2 ? [g >= 5 ? 'ТЖБ' : 'аралық бағалау'] : [])].join(', ');
const count = (g, c) => lessonsOf(g, c).reduce((n, x) => n + x.lessons.length, 0);

/** Every page as [address, html]. `site` is the full address of the site, or an empty string when it is not known. */
export async function pages(site) {
  const book = {}; for (const g of GRADES) book[g] = (await import(`../shared/plan/g${g}.js`)).default;
  const out = [], add = (url, title, about, path, body) => {
    const crumbs = [['Sabaq-time', '/'], ...path], full = site + '/' + url.replace(/index\.html$/, '');
    if (out.some(([u]) => u === url)) throw Error('Two pages have one address: ' + url);
    const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, ...(u ? { item: site + u } : {}) })) };
    out.push([url, `<!doctype html>
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="theme-color" content="#15151d">
${site ? `<link rel="canonical" href="${full}">\n<meta property="og:url" content="${full}">\n<meta property="og:image" content="${site}/og.jpg">\n` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="Sabaq-time">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
${site ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}<style>${CSS}</style>
</head>
<body>
<header><div><a href="/"><img src="/icon.svg" alt="" width="36" height="36">Sabaq-time</a><a class="btn" href="/#/lessons">Сабақтар</a></div></header>
<main>
<p class="path">${crumbs.map(([n, u]) => u ? `<a href="${u}">${esc(n)}</a>` : esc(n)).join(' / ')}</p>
${body}
</main>
<footer><a href="/sabaq/">Барлық сынып</a><a href="/privacy.html">Құпиялылық саясаты</a><a href="/terms.html">Пайдалану шарты</a><a href="/refund.html">Ақша қайтару тәртібі</a></footer>
</body>
</html>
`]);
  };
  const cards = g => `<ul class="cards">${book[g].map(c => `<li><a href="/${courseUrl(g, c)}">${esc(name(c))}<small>${count(g, c)} тақырып: ${kinds(g, c)}</small></a></li>`).join('')}</ul>`;
  const total = GRADES.reduce((n, g) => n + book[g].reduce((m, c) => m + count(g, c), 0), 0);
  add('sabaq/index.html', 'Дайын ҚМЖ, БЖБ, ТЖБ: 1–11-сынып, барлық пән – Sabaq-time', `1–11-сыныптың ${total} тақырыбына дайын ҚМЖ тегін, Word форматында. Сыныбыңыз бен пәніңізді таңдаңыз.`, [['Барлық сынып', '']],
    `<h1>Дайын ҚМЖ, БЖБ мен ТЖБ, 1–11-сынып</h1><p>${total} тақырып ресми оқу бағдарламасы бойынша. Сабақ жоспарын тегін ашып, Word форматында жүктейсіз.</p>${GRADES.map(g => `<h2><a href="/${gradeUrl(g)}">${g}-сынып</a></h2>${cards(g)}`).join('\n')}`);
  for (const g of GRADES) {
    const n = book[g].reduce((m, c) => m + count(g, c), 0);
    add(gradeUrl(g), `${g}-сынып: дайын ҚМЖ${g >= 5 ? ', БЖБ, ТЖБ' : ''} барлық пәннен – Sabaq-time`, `${g}-сыныптың ${book[g].length} пәнінен ${n} тақырыпқа дайын ҚМЖ, тегін. ${book[g].slice(0, 5).map(name).join(', ')} және басқа пәндер.`, [['Барлық сынып', '/sabaq/'], [`${g}-сынып`, '']],
      `<h1>${g}-сынып: дайын ҚМЖ${g >= 5 ? ', БЖБ мен ТЖБ' : ''}</h1><p>${book[g].length} пән, ${n} тақырып. Пәнді таңдаңыз.</p>${cards(g)}<h2>Басқа сыныптар</h2><nav class="near" aria-label="Сыныптар">${GRADES.map(x => `<a href="/${gradeUrl(x)}"${x === g ? ' aria-current="page"' : ''}>${x}-сынып</a>`).join('')}</nav>`);
    for (const c of book[g]) {
      const units = lessonsOf(g, c), tests = testsOf(g, c), what = kinds(g, c), same = GRADES.filter(x => x !== g).flatMap(x => book[x].filter(y => y.s === c.s).map(y => [x, y]));
      const topics = units.flatMap(u => u.lessons).map(l => l.topic.replace(/ \(\d+-сабақ\)$/, '')), first = [...new Set(topics)].slice(0, 3).join('; ');
      const terms = [...new Set(units.map(u => u.term))];
      const list = terms.map(t => `<h2>${t}-тоқсан</h2>${units.filter(u => u.term === t).map(u => `<h3>${esc(u.name)}</h3><ol class="box">${u.lessons.map(l => `<li><a href="/#/lesson/${l.id}">${esc(l.topic)}<small>${esc(l.goals.split('\n').join('; '))}</small></a></li>`).join('')}</ol>`).join('')}${tests.some(x => x.term === t) ? `<h3>БЖБ, ${t}-тоқсан</h3><ol class="box">${tests.filter(x => x.term === t).map(x => `<li><a href="/#/lesson/${x.id}">БЖБ ${x.no}. ${esc(x.name)}</a></li>`).join('')}</ol>` : ''}${hasTerm(c.s) && g >= 2 ? `<ol class="box" style="margin-top:10px"><li><a href="/#/lesson/${g}-${c.s}-t${t}">${g >= 5 ? 'ТЖБ' : 'Аралық бағалау'}, ${t}-тоқсан</a></li></ol>` : ''}`).join('\n');
      add(courseUrl(g, c), `${name(c)}, ${g}-сынып: дайын ${what} – Sabaq-time`, `${g}-сынып, ${name(c)}: ${count(g, c)} тақырыпқа дайын ${what} тегін. ${first}.`.slice(0, 300), [['Барлық сынып', '/sabaq/'], [`${g}-сынып`, '/' + gradeUrl(g)], [name(c), '']],
        `<h1>${esc(name(c))}, ${g}-сынып: дайын ${what}</h1><p>${count(g, c)} тақырып пен оқу мақсаты ресми оқу бағдарламасынан алынған. Тақырыпты бассаңыз, сабақтың беті ашылады. Сабақ жоспарын Word форматында тегін жүктейсіз.</p><p><a class="btn" href="/#/lessons/${g}/${c.s}">Осы пәнді сайтта ашу</a></p>
${list}
${same.length ? `<h2>${esc(SUBJECTS[c.s])}, басқа сыныптар</h2><nav class="near" aria-label="Басқа сыныптар">${same.map(([x, y]) => `<a href="/${courseUrl(x, y)}">${x}-сынып</a>`).join('')}</nav>` : ''}<h2>${g}-сыныптың басқа пәндері</h2><nav class="near" aria-label="Басқа пәндер">${book[g].filter(y => y !== c).map(y => `<a href="/${courseUrl(g, y)}">${esc(name(y))}</a>`).join('')}</nav>`);
    }
  }
  return out;
}
