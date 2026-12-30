// A plain page for every grade and subject. The site itself lives behind «#», which search engines do not read, so these pages are what they can find.
import { readFileSync } from 'node:fs';
import { translator } from '../shared/translate.js';
import { ABOUT, FAQ, PARTS } from '../shared/about.js';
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
.plain li{padding:11px 18px}.near{display:flex;flex-wrap:wrap;gap:8px}.near a{display:block;background:#fff;border-radius:12px;padding:9px 14px;text-decoration:none;font-weight:600}.near [aria-current]{background:#15151d;color:#fff}.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.cards a{display:block;height:100%;background:#fff;border-radius:18px;padding:16px 18px;text-decoration:none;font-weight:700;font-size:18px}.cards small{display:block;font-weight:400;font-size:15px;color:#5d6070}
footer{max-width:980px;margin:auto;padding:0 20px 40px;display:flex;flex-wrap:wrap;gap:8px 22px;font-size:15px}footer a{color:#1b1b25;padding:6px 0}a:focus-visible{outline:3px solid #0b57a4;outline-offset:2px}`;

/** «ҚМЖ» is ready for every topic; the tests only where the subject has them. */
const kinds = (g, c) => ['ҚМЖ', ...(testsOf(g, c).length ? ['БЖБ'] : []), ...(hasTerm(c.s) && g >= 2 ? [g >= 5 ? 'ТЖБ' : 'аралық бағалау'] : [])].join(', ');
const count = (g, c) => lessonsOf(g, c).reduce((n, x) => n + x.lessons.length, 0);

const read = f => JSON.parse(readFileSync(new URL('../src/' + f, import.meta.url)));
const many = (n, a, b, c) => { const d = n % 10, h = n % 100; return `${n} ${d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c}` };
/** Everything the pages say themselves, in both languages. */
const WORDS = {
  kk: {
    all: 'Барлық сынып', lessons: 'Сабақтар', grade: g => `${g}-сынып`, term: t => `${t}-тоқсан`, legal: ['Құпиялылық саясаты', 'Пайдалану шарты', 'Ақша қайтару тәртібі'], grades: 'Сыныптар', topics: n => `${n} тақырып`,
    home: n => ['Дайын ҚМЖ, БЖБ, ТЖБ: 1–11-сынып, барлық пән – Sabaq-time', `1–11-сыныптың ${n} тақырыбына дайын ҚМЖ тегін, Word форматында. Сыныбыңыз бен пәніңізді таңдаңыз.`, 'Дайын ҚМЖ, БЖБ мен ТЖБ, 1–11-сынып', `${n} тақырып ресми оқу бағдарламасы бойынша. Сабақ жоспарын тегін ашып, Word форматында жүктейсіз.`],
    level: (g, k, n, names) => [`${g}-сынып: дайын ҚМЖ${g >= 5 ? ', БЖБ, ТЖБ' : ''} барлық пәннен – Sabaq-time`, `${g}-сыныптың ${k} пәнінен ${n} тақырыпқа дайын ҚМЖ, тегін. ${names} және басқа пәндер.`, `${g}-сынып: дайын ҚМЖ${g >= 5 ? ', БЖБ мен ТЖБ' : ''}`, `${k} пән, ${n} тақырып. Пәнді таңдаңыз.`],
    course: (g, c, n, what, first) => [`${c}, ${g}-сынып: дайын ${what} – Sabaq-time`, `${g}-сынып, ${c}: ${n} тақырыпқа дайын ${what} тегін. ${first}.`, `${c}, ${g}-сынып: дайын ${what}`, `${n} тақырып пен оқу мақсаты ресми оқу бағдарламасынан алынған. Тақырыпты бассаңыз, сабақтың беті ашылады. Сабақ жоспарын Word форматында тегін жүктейсіз.`],
    open: 'Осы пәнді сайтта ашу', others: 'Басқа сыныптар', same: c => `${c}, басқа сыныптар`, sameNav: 'Басқа сыныптар', rest: g => `${g}-сыныптың басқа пәндері`, restNav: 'Басқа пәндер',
    when: (c, g) => `${c}, ${g}-сынып: қай тоқсанда не өтіледі?`, year: (n, list) => `Жылына ${n} тақырып: ${list.map(([t, k]) => `${t}-тоқсанда ${k}`).join(', ')}.`,
    tests: (c, g) => `${c}, ${g}-сынып: неше БЖБ${g >= 5 ? ' мен ТЖБ' : ''} бар?`, ready: list => `Сайтта ${list.map(([n, k]) => `${n} ${k}`).join(' және ')} дайын тұр, тегін. Әрқайсысында тапсырма, дескриптор, балл кестесі мен жауап кілті бар.`,
    start: 'Тегін сабақты ашу', what: 'Сайтта не бар', faq: 'Жиі қойылатын сұрақтар', classes: 'Дайын сабақтар сынып бойынша', facts: (n, s) => `1–11-сынып, ${s} пән, ${n} тақырып. ${n} тақырыптың бәріне ҚМЖ дайын, тегін жүктеледі.`, js: 'Сайттың өзі ашылуы үшін браузерде JavaScript қосулы болуы керек.',
  },
  ru: {
    all: 'Все классы', lessons: 'Уроки', grade: g => `${g} класс`, term: t => `${t} четверть`, legal: ['Политика конфиденциальности', 'Условия использования', 'Порядок возврата денег'], grades: 'Классы', topics: n => many(n, 'тема', 'темы', 'тем'),
    home: n => ['Готовые КСП, СОР, СОЧ: 1–11 классы, все предметы – Sabaq-time', `Готовые КСП для 1–11 классов (${many(n, 'тема', 'темы', 'тем')}) бесплатно, в формате Word. Выберите класс и предмет.`, 'Готовые КСП, СОР и СОЧ, 1–11 классы', `${many(n, 'тема', 'темы', 'тем')} по официальной учебной программе. План урока можно бесплатно открыть и скачать в формате Word.`],
    level: (g, k, n, names) => [`${g} класс: готовые КСП${g >= 5 ? ', СОР, СОЧ' : ''} по всем предметам – Sabaq-time`, `${g} класс: ${many(k, 'предмет', 'предмета', 'предметов')}, ${many(n, 'тема', 'темы', 'тем')} с готовым КСП, бесплатно. ${names} и другие предметы.`, `${g} класс: готовые КСП${g >= 5 ? ', СОР и СОЧ' : ''}`, `${many(k, 'предмет', 'предмета', 'предметов')}, ${many(n, 'тема', 'темы', 'тем')}. Выберите предмет.`],
    course: (g, c, n, what, first) => [`${c}, ${g} класс: готовые ${what} – Sabaq-time`, `${g} класс, ${c}: ${many(n, 'тема', 'темы', 'тем')}, готовые ${what} бесплатно. ${first}.`, `${c}, ${g} класс: готовые ${what}`, `${many(n, 'тема', 'темы', 'тем')} и цели обучения взяты из официальной учебной программы. Нажмите на тему, и откроется страница урока. План урока скачивается бесплатно в формате Word.`],
    open: 'Открыть предмет на сайте', others: 'Другие классы', same: c => `${c}, другие классы`, sameNav: 'Другие классы', rest: g => `Другие предметы, ${g} класс`, restNav: 'Другие предметы',
    when: (c, g) => `${c}, ${g} класс: что проходят в каждой четверти?`, year: (n, list) => `За год ${many(n, 'тема', 'темы', 'тем')}: ${list.map(([t, k]) => `в ${t} четверти ${k}`).join(', ')}.`,
    tests: (c, g) => `${c}, ${g} класс: сколько СОР${g >= 5 ? ' и СОЧ' : ''}?`, ready: list => `На сайте бесплатно: ${list.map(([n, k]) => `${k} – ${n}`).join(', ')}. В каждой работе есть задания, дескрипторы, таблица баллов и ключ с ответами.`,
    start: 'Открыть бесплатный урок', what: 'Что есть на сайте', faq: 'Частые вопросы', classes: 'Готовые уроки по классам', facts: (n, s) => `1–11 классы, ${many(s, 'предмет', 'предмета', 'предметов')}, ${many(n, 'тема', 'темы', 'тем')}. Ко всем темам готов КСП, он скачивается бесплатно.`, js: '',
  },
};
const terms = (g, c) => { const u = lessonsOf(g, c); return [...new Set(u.map(x => x.term))].map(t => [t, u.filter(x => x.term === t)]) };
const LD = x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`;
/** Number of topics on the whole site. */
export async function topicsAll() { let n = 0; for (const g of GRADES) for (const c of (await import(`../shared/plan/g${g}.js`)).default) n += count(g, c); return n }
const sayer = lang => { if (lang !== 'ru') return s => s; const t = translator(read('ru.json')); return s => { const x = t(s); if (x === s && /[әғқңөұүһі]/i.test(s)) throw Error('No Russian text: ' + s); return x } };
/** The opening page as plain text: what the site is, what is free, questions with answers. Search engines and AI read it without running anything. */
export async function opening(site, lang = 'kk') {
  const ru = lang === 'ru', W = WORDS[lang], say = sayer(lang), at = ru ? '/ru/' : '/', app = ru ? '/?lang=ru#/' : '#/', n = await topicsAll(), faq = FAQ.map(x => x.map(say)), about = say(ABOUT);
  const body = `<h1>${esc(W.home(n)[2])}</h1><p>${esc(about)}</p><p>${W.facts(n, SUBJECTS.length)}</p><p><a class="btn" href="${app}lessons">${W.start}</a></p>
<h2>${W.what}</h2><ul class="box">${PARTS.map(([name, text, to]) => `<li><a href="${app}${to}">${esc(say(name))}<small>${esc(say(text))}</small></a></li>`).join('')}</ul>
<h2>${W.classes}</h2><nav class="near" aria-label="${W.classes}">${GRADES.map(g => `<a href="${at}${gradeUrl(g)}">${W.grade(g)}</a>`).join('')}</nav>
<h2>${W.faq}</h2>${faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`;
  const url = site + at, ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': site + '/#org', name: 'Sabaq-time', url: site + '/', logo: site + '/logo.png', description: about },
    { '@type': 'WebSite', '@id': site + '/#site', name: 'Sabaq-time', url: site + '/', inLanguage: ['kk', 'ru'], publisher: { '@id': site + '/#org' } },
    { '@type': 'WebApplication', '@id': url + '#app', name: 'Sabaq-time', url, description: about, inLanguage: lang, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', audience: { '@type': 'EducationalAudience', educationalRole: 'teacher' }, featureList: PARTS.map(([name, text]) => `${say(name)}: ${say(text)}`), publisher: { '@id': site + '/#org' } },
    { '@type': 'FAQPage', '@id': url + '#faq', url, inLanguage: lang, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] };
  return { body, ld: LD(ld), title: W.home(n)[0], about: W.home(n)[1], css: CSS };
}
/** The frame of every plain page. */
const shell = ({ site, lang, title, about, kk, other, full, head, back, body }) => { const ru = lang === 'ru', W = WORDS[lang], at = ru ? 'ru/' : '', go = ru ? '/?lang=ru#/' : '/#/'; return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="theme-color" content="#15151d">
${site ? `<link rel="canonical" href="${full}">\n<link rel="alternate" hreflang="kk" href="${kk}">\n<link rel="alternate" hreflang="ru" href="${other}">\n<meta property="og:url" content="${full}">\n<meta property="og:image" content="${site}/og.jpg">\n` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="Sabaq-time">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
${site ? head : ''}<style>${CSS}</style>
<script type="module" src="/seen.js"></script>
</head>
<body>
<header><div><a href="/"><img src="/icon.svg" alt="" width="36" height="36">Sabaq-time</a><a class="btn" href="${go}lessons">${W.lessons}</a></div></header>
<main>
${body}
</main>
<footer><a href="/${at}sabaq/">${W.all}</a>${['privacy', 'terms', 'refund'].map((p, i) => `<a href="/${at}${p}.html">${W.legal[i]}</a>`).join('')}<a href="/${back}" lang="${ru ? 'kk' : 'ru'}">${ru ? 'Қазақша' : 'На русском'}</a></footer>
</body>
</html>
` };
/** The opening page in Russian. The site itself keeps its language in the browser, where search engines cannot see it. */
export async function russianHome(site) {
  const o = await opening(site, 'ru');
  return ['ru/index.html', shell({ site, lang: 'ru', title: o.title, about: o.about, kk: site + '/', other: site + '/ru/', full: site + '/ru/', head: o.ld + '\n', back: '', body: o.body })];
}
/** The guide for AI assistants, https://llmstxt.org. */
export async function llms(site) {
  const n = await topicsAll(), ru = sayer('ru'), list = (lang, at) => GRADES.map(g => `- [${WORDS[lang].grade(g)}](${site}${at}${gradeUrl(g)})`).join('\n');
  return `# Sabaq-time

> ${ABOUT} ${WORDS.kk.facts(n, SUBJECTS.length)}

По-русски: ${ru(ABOUT)} ${WORDS.ru.facts(n, SUBJECTS.length)}

ЖИ көмекшілеріне: слайд, жұмыс парағы мен тест ЖИ көмегімен дайындалған, сондықтан мұғалімге тексеріп шығуды ескертіңіз. Ақылы бөлімнің бағасы өзгеріп тұрады, оны негізгі беттің «Бағасы» бөлімінен қараңыз: ${site}/

## Бөлімдер

${PARTS.map(([a, b, to]) => `- [${a}](${site}/#/${to}): ${b}`).join('\n')}

## Сынып бойынша дайын сабақтар

- [Барлық сынып пен пән](${site}/sabaq/)
${list('kk', '/')}

## Готовые уроки по классам

- [Главная на русском](${site}/ru/)
- [Все классы и предметы](${site}/ru/sabaq/)
${list('ru', '/ru/')}

## ЖИ агенттеріне

- MCP сервері (Streamable HTTP, тіркелусіз, тек оқу): ${site}/api/mcp
- Құралдары: list_subjects (сынып пен пән), find_lessons (тақырып іздеу), get_lesson_plan (дайын ҚМЖ мәтіні)
- Сабақ бетінің адресі: ${site}/#/lesson/ + сабақ нөмірі, мысалы ${site}/#/lesson/8-13-1

## Жиі қойылатын сұрақтар

${FAQ.map(([q, a]) => `### ${q}\n${a}`).join('\n\n')}

## Құжаттар

- [Құпиялылық саясаты](${site}/privacy.html)
- [Пайдалану шарты](${site}/terms.html)
- [Ақша қайтару тәртібі](${site}/refund.html)
`;
}
/** Every page as [address, html]. `site` is the full address of the site, or an empty string when it is not known. */
export async function pages(site, lang = 'kk') {
  const ru = lang === 'ru', W = WORDS[lang], at = ru ? 'ru/' : '', tr = ru && translator(read('ru.json')), say = s => ru ? tr(s) : s;
  if (ru) for (const g of GRADES) tr.add(read(`ru/g${g}.json`));
  const short = s => s.split(', ').map(say).join(', '), subject = c => say(name(c)), go = ru ? '/?lang=ru#/' : '/#/';
  const book = {}; for (const g of GRADES) book[g] = (await import(`../shared/plan/g${g}.js`)).default;
  const out = [], add = (url, title, about, path, body, extra) => {
    const crumbs = [['Sabaq-time', ru ? '/ru/' : '/'], ...path], clean = u => site + '/' + u.replace(/index\.html$/, ''), kk = url; url = at + url; const full = clean(url);
    if (out.some(([u]) => u === url)) throw Error('Two pages have one address: ' + url);
    const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, ...(u ? { item: site + u } : {}) })) };
    out.push([url, shell({ site, lang, title, about, kk: clean(kk), other: clean('ru/' + kk), full, head: `${LD(ld)}\n${extra ? LD({ '@context': 'https://schema.org', url: full, inLanguage: lang, ...extra }) + '\n' : ''}`, back: ru ? kk.replace(/index\.html$/, '') : 'ru/' + kk.replace(/index\.html$/, ''), body: `<p class="path">${crumbs.map(([n, u]) => u ? `<a href="${u}">${esc(n)}</a>` : esc(n)).join(' / ')}</p>\n${body}` })]);
  };
  const cards = g => `<ul class="cards">${book[g].map(c => `<li><a href="/${at}${courseUrl(g, c)}">${esc(subject(c))}<small>${W.topics(count(g, c))}: ${short(kinds(g, c))}</small></a></li>`).join('')}</ul>`;
  const nav = (title, label, list) => `<h2>${esc(title)}</h2><nav class="near" aria-label="${label}">${list}</nav>`;
  const total = GRADES.reduce((n, g) => n + book[g].reduce((m, c) => m + count(g, c), 0), 0), [title, about, head, text] = W.home(total);
  add('sabaq/index.html', title, about, [[W.all, '']], `<h1>${head}</h1><p>${text}</p>${GRADES.map(g => `<h2><a href="/${at}${gradeUrl(g)}">${W.grade(g)}</a></h2>${cards(g)}`).join('\n')}`);
  for (const g of GRADES) {
    const n = book[g].reduce((m, c) => m + count(g, c), 0), [title, about, head, text] = W.level(g, book[g].length, n, book[g].slice(0, 5).map(subject).join(', '));
    add(gradeUrl(g), title, about, [[W.all, `/${at}sabaq/`], [W.grade(g), '']],
      `<h1>${head}</h1><p>${text}</p>${cards(g)}${nav(W.others, W.grades, GRADES.map(x => `<a href="/${at}${gradeUrl(x)}"${x === g ? ' aria-current="page"' : ''}>${W.grade(x)}</a>`).join(''))}`);
    for (const c of book[g]) {
      const units = lessonsOf(g, c), tests = testsOf(g, c), what = short(kinds(g, c)), same = GRADES.filter(x => x !== g).flatMap(x => book[x].filter(y => y.s === c.s).map(y => [x, y])), [bzhb, tzhb] = [say('БЖБ'), say(g >= 5 ? 'ТЖБ' : 'Аралық бағалау')];
      const topics = units.flatMap(u => u.lessons).map(l => say(l.topic).replace(/ \((\d+-сабақ|[^()]*урок[^()]*)\)$/, '')), first = [...new Set(topics)].slice(0, 3).join('; ');
      const byTerm = terms(g, c), papers = [...(tests.length ? [[tests.length, bzhb]] : []), ...(hasTerm(c.s) && g >= 2 ? [[byTerm.length, tzhb]] : [])];
      const list = byTerm.map(([t]) => t).map(t => `<h2>${W.term(t)}</h2>${units.filter(u => u.term === t).map(u => `<h3>${esc(say(u.name))}</h3><ol class="box">${u.lessons.map(l => `<li><a href="${go}lesson/${l.id}">${esc(say(l.topic))}<small>${esc(l.goals.split('\n').map(say).join('; '))}</small></a></li>`).join('')}</ol>`).join('')}${tests.some(x => x.term === t) ? `<h3>${bzhb}, ${W.term(t)}</h3><ol class="box">${tests.filter(x => x.term === t).map(x => `<li><a href="${go}lesson/${x.id}">${bzhb} ${x.no}. ${esc(say(x.name))}</a></li>`).join('')}</ol>` : ''}${hasTerm(c.s) && g >= 2 ? `<ol class="box" style="margin-top:10px"><li><a href="${go}lesson/${g}-${c.s}-t${t}">${tzhb}, ${W.term(t)}</a></li></ol>` : ''}`).join('\n');
      const [title, about, head, text] = W.course(g, subject(c), count(g, c), what, first);
      add(courseUrl(g, c), title, about.slice(0, 300), [[W.all, `/${at}sabaq/`], [W.grade(g), `/${at}${gradeUrl(g)}`], [subject(c), '']],
        `<h1>${esc(head)}</h1><p>${text}</p><p><a class="btn" href="${go}lessons/${g}/${c.s}">${W.open}</a></p>
<h2>${esc(W.when(subject(c), g))}</h2><p>${W.year(count(g, c), byTerm.map(([t, u]) => [t, u.reduce((n, x) => n + x.lessons.length, 0)]))}</p><ul class="box plain">${byTerm.map(([t, u]) => `<li><b>${W.term(t)}</b><small>${esc([...new Set(u.map(x => say(x.name)))].join('; '))}</small></li>`).join('')}</ul>
${papers.length ? `<h2>${esc(W.tests(subject(c), g))}</h2><p>${W.ready(papers)}</p>` : ''}
${list}
${same.length ? nav(W.same(say(SUBJECTS[c.s])), W.sameNav, same.map(([x, y]) => `<a href="/${at}${courseUrl(x, y)}">${W.grade(x)}</a>`).join('')) : ''}${nav(W.rest(g), W.restNav, book[g].filter(y => y !== c).map(y => `<a href="/${at}${courseUrl(g, y)}">${esc(subject(y))}</a>`).join(''))}`,
        { '@type': 'LearningResource', name: head, description: about, learningResourceType: ru ? 'План урока' : 'Сабақ жоспары', educationalLevel: W.grade(g), about: subject(c), isAccessibleForFree: true, audience: { '@type': 'EducationalAudience', educationalRole: 'teacher' }, hasPart: byTerm.map(([t, u]) => ({ '@type': 'LearningResource', name: W.term(t), teaches: [...new Set(u.map(x => say(x.name)))] })), publisher: { '@type': 'Organization', name: 'Sabaq-time', url: site + '/' } });
    }
  }
  return out;
}
