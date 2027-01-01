// ҚМЖ of every lesson in the form of the teacher's own model: details, four stages of the lesson, key, marks, the pupil's sheet.
// Everything is put together here by rules, in the browser and at once. No AI takes part. The questions, ideas and tasks are those of the
// lesson's slides (`core`), the real-life question is from the hand-written plan of the course (`hand`).
// The result is a list of blocks; plan.js turns it into a page or plain text, src/plan.ts into Word. Every run is translated by itself,
// so a fixed phrase and a text of the lesson never stand in one run.
import { HAND } from './hand.js';
import { does, low } from './does.js';
import { slidesOf } from '../lesson.js';
import { VAGUE } from '../exam.js';

/** Material written by hand for the course of a lesson, or null. */
export const handOf = async id => { const [g, s] = id.split('-'), f = HAND[`${g}-${s}`]; return f ? (await f())[id] || null : null };
export { does };

/** What stands behind the numbers of a grade. */
const FAMILY = { 0: 'lang', 1: 'lit', 2: 'lang', 3: 'lang', 4: 'math', 5: 'math', 6: 'math', 7: 'info', 8: 'hist', 9: 'hist', 10: 'sci', 11: 'sci', 12: 'sci', 13: 'sci', 14: 'sci', 15: 'craft', 16: 'sci', 17: 'music', 18: 'law', 19: 'law', 20: 'law', 21: 'law', 22: 'craft', 23: 'sport', 24: 'craft', 25: 'drill', 26: 'law' };
/** What an expert group looks for in its part. */
const LOOK = { lang: 'ережесі, қолданылуы, 2 мысал', lit: 'мәтіндегі мәні, дәлел болатын үзінді, өз пікірі', math: 'ережесі не формуласы, шешу жолы, 1 мысал', info: 'не үшін керек, қалай қолданылады, 1 мысал', hist: 'уақыты мен орны, себебі, салдары', sci: 'белгісі, себебі, өмірден 2 мысал', craft: 'материалы, жасалу реті, қауіпсіздігі', music: 'көркемдік белгісі, естілуі, 1 мысал', law: 'мағынасы, маңызы, өмірден 1 мысал', sport: 'орындалу реті, жиі кететін қате, қауіпсіздігі', drill: 'әрекет реті, қауіпсіздігі, 1 мысал' };
const MEANS = { hist: 'Карта', craft: 'Материал мен құрал', music: 'Аудиожазба', sport: 'Спорт құралы', drill: 'Көрнекі құрал' };
/** Values of the programme «Адал азамат» with proverbs everybody knows. */
const VALUE = {
  land: ['Тәуелсіздік және отаншылдық', '«Отан – елдің анасы, ел – ердің анасы»', '«Туған жердей жер болмас, туған елдей ел болмас»', '«Отансыз адам – ормансыз бұлбұл»'],
  unity: ['Бірлік және ынтымақ', '«Бірлік болмай, тірлік болмас»', '«Ырыс алды – ынтымақ»', '«Төртеу түгел болса, төбедегі келеді»'],
  law: ['Заң және тәртіп', '«Тура биде туған жоқ, туғанды биде иман жоқ»', '«Тәртіпке бас иген құл болмайды, тәртіпсіз ел болмайды» – Бауыржан Момышұлы'],
  work: ['Еңбекқорлық және кәсіби біліктілік', '«Еңбек түбі – береке»', '«Еңбек етсең ерінбей, тояды қарның тіленбей» – Абай', '«Көз қорқақ, қол батыр»'],
  make: ['Жасампаздық және жаңашылдық', '«Білекті бірді жығады, білімді мыңды жығады»', '«Оқу – инемен құдық қазғандай»', '«Өнерлі өрге жүзер»'],
};
const VALUES = { lang: ['unity', 'make'], lit: ['land', 'unity'], math: ['work', 'make'], info: ['make', 'law'], hist: ['land', 'unity'], sci: ['make', 'work'], craft: ['work', 'make'], music: ['land', 'make'], law: ['law', 'unity'], sport: ['unity', 'law'], drill: ['land', 'law'] };
/** Homework of level C. */
const MORE = {
  lang: ['осы тақырыпқа 5 сөйлемнен шағын мәтін жазу', 'тақырып бойынша 3 сұрақтан шағын тест құрастыру'], lit: ['кейіпкерге не авторға шағын хат жазу', 'тақырып туралы өз пікірін екі дәлелмен жазу'],
  math: ['осы тақырыпқа өмірден есеп құрастырып, шешуін жазу', 'C тапсырмасын басқа жолмен шешіп көру'], info: ['тақырыпқа шағын нұсқаулық не сызба жасау', 'осы білімді күнделікті өмірде қолданудың бір жолын ұсыну'],
  hist: ['тақырып бойынша уақыт сызығын не карта-сызба жасау', 'бір деректі қосымша көзден тауып, сілтемесімен жазу'], sci: ['өмірден осы тақырыпқа сай бір құбылысты бақылап, қысқа хабарлама жазу', 'тақырыпқа түсіндірме сызба жасау'],
  craft: ['бұйымның эскизін не нұсқаулық картасын жасау', 'үйдегі материалдан шағын үлгі жасау'], music: ['ұнаған шығарма туралы 5 сөйлем жазу', 'тақырыпқа сай бір ән не күй тауып, таныстыру'],
  law: ['өмірлік бір жағдай тауып, шешімін ұсыну', 'тақырыпқа шағын жадынама жасау'], sport: ['5 минуттық жаттығу кешенін құрастыру', 'өз нәтижесін бір апта бақылап, кестеге жазу'], drill: ['тақырыпқа шағын жадынама жасау', 'қауіпсіздік ережесін отбасымен талқылау'],
};
const ASK_AI = { kk: ['Қарапайым тілмен түсіндір, 3 мысал келтір:', 'Осы тақырыпқа жауабымен 3 сұрақ құрастыр:', 'Осы тақырыпта жиі жіберілетін 2 қатені айт:'], ru: ['Объясни простыми словами и приведи 3 примера:', 'Составь 3 вопроса с ответами по теме:', 'Назови 2 частые ошибки по теме:'], en: ['Explain in simple words and give 3 examples:', 'Write 3 questions with answers on the topic:', 'Name 2 common mistakes in this topic:'] };

const r = (t, o) => ({ t, ...o }), B = t => r(t, { b: 1 }), N = t => r(t, { i: 1, c: 'grey' }), G = t => r(t, { b: 1, c: 'green' }), p = (runs, o) => ({ k: 'p', runs: [runs].flat(Infinity).map(x => typeof x === 'string' ? r(x) : x).filter(x => x.t), ...o }), cell = (...blocks) => blocks.filter(Boolean).map(x => x.k ? x : p(x));
const table = (kind, widths, rows, o) => ({ k: 'table', kind, widths, rows, ...o }), head = a => a.map(t => cell(p(B(t), { center: 1 })));
const words = s => new Set(String(s || '').toLowerCase().match(/[\p{L}\d]{3,}/gu) || []);
const alike = (a, b) => { a = words(a); b = words(b); let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.max(1, Math.min(a.size, b.size)) > .6 };
/** An answer that only tells what to look at («3 мысал», «мәтінге сай») is named as such. */
const answer = a => { a = String(a).trim(); return VAGUE.test(a) ? [N('Күтілетін нәтиже: '), G(a)] : [G(a)] };
/** The level of thinking a task asks for. */
const level = (t, i) => /құрастыр|құра|ойлап|жоба|жоспар|сурет сал|шығар(ма|ып)|напиши|состав|придум|write|make|create/iu.test(t) ? '[жинақтау]' : /дәлелде|баға|пікір|келісесің|докаж|оцен|мнение|opinion|why do you/iu.test(t) ? '[бағалау]' : /неге|неліктен|салыстыр|айырма|себеб|талда|почему|сравн|why|compare/iu.test(t) ? '[талдау]' : !i && /\?$/.test(t) && !/\d/.test(t) ? '[түсіну]' : i < 2 ? '[қолдану]' : '[талдау]';
/** A goal as what the pupil does. Where it names several actions the objective stays as it is written: «оқу, жазу және салыстыру». */
const aimOf = g => { const d = does(g); return low(d && !/\p{L}(у|ю)(,| және | мен |\s?\/|;)/u.test(d) ? d : g) };

/** Marks of a lesson: ten, and one more for task C. */
export const MARKS = { say: 1, expert: 2, table: 2, a: 2, b: 1, test: 1, life: 1 };

/** The plan as blocks. `l` is what find() gives, `core` the lesson of the slides, `hand` the plan written by hand, `o` the teacher's own details. */
export function qmj(l, core, hand = null, o = {}) {
  const [, s, n] = l.id.split('-').map(Number), kind = FAMILY[s] || 'sci', g = l.grade, little = g < 5, c = core, tasks = c.tasks.slice(0, 3), heads = c.points.map(x => x.h), terms = c.terms.slice(0, 4);
  const goals = (l.objective || '').split('\n').map(x => /^(\d+(?:\.\d+)+)\s+(.*)$/.exec(x) || [x, '', x]).map(x => [x[1], x[2].trim().replace(/[.;]+$/, '')]).filter(x => x[1]);
  const slides = slidesOf(c, { ...l, subject: l.course }), at = f => slides.findIndex(f) + 1, span = a => { const x = slides.map((y, i) => a.includes(y.stage) ? i + 1 : 0).filter(Boolean); return `Слайд ${x[0]}–${x.at(-1)}` }, on = [[0], [1, 2], [3], [4, 5]].map(span);
  // The question of real life: the one the plan was opened with. Where it repeats the question of the slides, the group's task takes its place.
  const said = String(hand?.open?.[1] || '').split('– ').slice(1).join('– ').trim(), got = String(hand?.open?.[2] || '').split('Күтілетін жауап: ')[1]?.trim() || '', fits = said && got && !alike(said, c.hook.q), life = fits ? [said, got] : [c.group.text, c.group.answer];
  // Of the four test questions those that do not repeat a task go first.
  const quiz = c.questions.map((q, i) => [q, i, tasks.some(t => alike(t.text, q.q))]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).slice(0, 3).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const eg = c.points.filter(x => x.ex).length > 1, [v1, v2] = VALUES[kind], value = VALUE[n % 2 ? v2 : v1], saying = value[1 + (n >> 1) % (value.length - 1)], talk = s === 2 ? 'ru' : s === 3 ? 'en' : 'kk';
  const aims = [...goals.slice(0, 2).map(x => s === 2 ? low(x[1]) : aimOf(x[1])), `«${terms[0][0]}», «${terms[1][0]}» ұғымдарын өз сөзімен түсіндіреді`, ...(goals.length > 1 ? [] : [`«${heads.find(h => ![terms[0][0], terms[1][0]].some(t => t.toLowerCase() === h.toLowerCase())) || heads[0]}» туралы айтып, мысал келтіреді`]), 'деңгейлік тапсырманы орындап, жауабын дәлелдейді'];
  const stage = (name, time, i) => cell(B(name), p(r(time, { b: 1, big: 1 })), N(on[i])), M = MARKS, mark = (name, m) => [r(name), r(' – '), B(String(m))];
  const course = table('course', [1720, 5230, 1560, 1440, 1390], [
    head(['Кезең / уақыт', 'Педагогтің әрекеті', 'Оқушының әрекеті', 'Бағалау', 'Ресурстар']),
    [stage('Сабақ басы', '0–5 мин', 0),
      cell([B('Ұйымдастыру. '), r(`Сынып ${heads.length} «сарапшылар» тобына бөлінеді: `), heads.map((h, i) => [r('«'), r(h), r(i < heads.length - 1 ? '», ' : '». ')]), N('Жұмыс түрі: топтық (джигсо) және жеке.')],
        [B(`Проблемалық сұрақ (сл. ${at(x => x.kind === 'hook')}): `), N(c.hook.q), r(' '), G(c.hook.a)]),
      cell(little ? 'Болжамын айтады.' : 'Болжам айтады, ойын дәлелдейді.'), cell([B('ҚБ: '), r('«Бас бармақ».')]),
      cell(on[0], { k: 'qr', id: l.id }, p(N('Сабақты тақтада ашу'), { center: 1 }))],
    [stage('Жаңа тақырып', '5–14 мин', 1),
      cell([B(`Негізгі ұғымдар (сл. ${at(x => x.stage === 1)}): `)], ...terms.map(t => [B('– '), B(t[0]), r(' – '), N(t[1])]),
        { k: 'art', subject: s, texts: [l.topic, ...heads] },
        [B('Оқулықпен жұмыс. '), r('Оқушылар ұғымдарды оқулықтан тауып, дәптерге өз сөзімен жазады.')],
        fits && [B('Топпен орындау '), r('('), r(c.group.name), r('): '), r(c.group.text), r(' '), answer(c.group.answer)]),
      cell('Ұғымдарды жазады.', fits && 'Топпен тапсырманы орындайды.'), cell(mark('Ауызша', M.say)),
      cell(on[1], [r('Оқулық: '), r(l.topic)], MEANS[kind])],
    [stage('Джигсо', '14–32 мин', 2),
      cell([B('1-кезең (7 мин). '), r('Әр сарапшы тобы өз бөлігін зерттейді: '), N(LOOK[kind]), r('. '), N('[түсіну]')],
        [B('2-кезең (7 мин). '), r('Жаңа аралас топтарда әр сарапшы өз бөлігін түсіндіреді, кесте толтырылады.')],
        table('inner', eg ? [1500, 2230, 1280] : [1900, 3110], [head(['Сарапшы тобы', 'Негізгі ойы', ...(eg ? ['Мысалы'] : [])]), ...c.points.map(x => [cell(x.h), cell(x.t), ...(eg ? [cell(x.ex || '–')] : [])])]),
        ...tasks.map((t, i) => [B(i ? `${'ABC'[i]}. ` : 'Жеке A. '), r(t.text), r(' '), N(level(t.text, i)), r(' '), answer(t.answer)])),
      cell('Сарапшы топта зерттейді.', 'Аралас топта түсіндіреді.', 'Жеке тапсырманы орындайды.'),
      cell(mark('Түсіндіру', M.expert), mark('Кесте', M.table), mark('A', M.a), mark('B', M.b), mark('C', '+1')), cell(on[2], 'Қосымша 1')],
    [stage('Бекіту, рефлексия', '32–45 мин', 3),
      cell([B('Жылдам тест '), N('[білу, түсіну]')], ...quiz.flatMap((q, i) => [[r(`${i + 1}) `), r(q.q)], [q.options.map((x, j) => [N(`${'ABCD'[j]}) `), j === q.answer ? G(x) : N(x), r(j < q.options.length - 1 ? '; ' : '')])]]),
        [B('Өмірлік жағдаят. '), r(life[0]), r(' '), N('[бағалау]'), r(' '), answer(life[1])],
        [B('ЖИ-мен жұмыс (3 мин): '), r(g < 8 ? 'мұғалім тақтада ChatGPT не Gemini-ге жазады: ' : 'ChatGPT не Gemini-ге жазамыз: '), N('«'), N(ASK_AI[talk][n % 3]), N(' '), N(l.topic), N('»'), r('. '), r('Оқушылар жауапты оқулықпен салыстырып, дұрысын тексереді.')],
        [B('Үй тапсырмасы: '), r('A – '), r(c.home), r(/[.?!]$/.test(c.home) ? ' ' : '; '), r('B – '), r(`«${terms[2][0]}», «${terms[3][0]}» ұғымдарына өз мысалын жазу`), r('; '), r('C – '), r(g < 3 ? 'тақырыпқа сурет салып, бір сөйлем айту' : MORE[kind][(n >> 1) % 2]), r('.')],
        [B('Рефлексия «Бағдаршам». '), r(c.exit)]),
      cell('Тестке жауап береді.', 'Жағдаятты шешеді.', 'Өзін бағалайды.'), cell(mark('Тест', M.test), mark('Жағдаят', M.life), [r('Барлығы: '), B('10'), r(' (+1)')]), cell(on[3], 'ChatGPT, Gemini')],
  ], { head: 1 });
  const sheet = [
    [B('Сарапшы ретінде өз бөлігін түсіндіреді'), M.expert], [B('Топ кестесін толық толтырады'), M.table],
    ...[[0, M.a], [1, M.b]].map(([i, m]) => [[B(`${'AB'[i]}: `), r(tasks[i].text)], m]),
    [r('Жылдам тестке дұрыс жауап береді'), M.test], [r('Өмірлік жағдаятты шешіп, жауабын дәлелдейді'), M.life], [r('Ұғымдарды ауызша айтып, топта белсенді жұмыс істейді'), M.say], [[B('C: '), r(tasks[2].text), r(' '), N('(бонус)')], '+1'],
  ].map(([t, m], i) => [cell(p(String(i + 1), { center: 1 })), cell([t].flat().map(x => i < 2 ? { ...x, b: 0 } : x)), cell(p(String(m), { center: 1 })), cell('')]);
  const info = (a, ...b) => [cell(B(a)), { span: 2, blocks: cell(...b) }], h2 = t => p(r(t, { b: 1, c: 'blue', big: 1 }), { h: 2 });
  return [
    ...(o.school ? [p(o.school, { center: 1 })] : []), p('Бекітемін: _______________________', { right: 1 }), p('Оқу ісі жөніндегі орынбасары', { right: 1 }), p(r('ҚЫСҚА МЕРЗІМДІ ЖОСПАР', { b: 1, c: 'blue', big: 1 }), { h: 1, center: 1 }),
    table('info', [3300, 4000, 4040], [
      info('Пәні:', l.course), info('Бөлім:', l.section), info('Педагогтің тегі, аты, әкесінің аты:', o.teacher || ''), info('Күні:', o.date || ''),
      [cell([B('Сынып: '), r(String(g))]), cell(B('Қатысушылар саны:')), cell(B('Қатыспағандар саны:'))], info('Сабақтың тақырыбы:', B(l.topic)),
      info('Оқу бағдарламасына сәйкес оқу мақсаттары:', ...(goals.length ? goals.map(x => [B(x[0]), r(x[0] ? ' – ' : ''), r(x[1])]) : [`«${l.topic}» тақырыбын меңгеру`])),
      info('Сабақтың мақсаты:', ...aims.map((x, i) => [r('- '), r(x), r(i < aims.length - 1 ? ';' : '.')])),
      info('Құндылықтарға баулу:', [r('«Адал азамат» бағдарламасы: '), B(value[0]), r('. '), r(saying), r('.')]),
    ]),
    h2('Сабақтың барысы'), course,
    h2('Жауаптар кілті (мұғалімге)'), ...tasks.map((t, i) => p([B(`${'ABC'[i]}: `), G(t.answer)], { key: 1 })), p([B('Тест: '), G(quiz.map((q, i) => `${i + 1}) ${'ABCD'[q.answer]}`).join('; '))], { key: 1 }), p([B('Жағдаят: '), G(life[1])], { key: 1 }),
    h2('Бағалау парағы'), table('marks', [760, 7280, 1600, 1700], [head(['№', 'Критерий', 'Балл', 'Менің балым']), ...sheet, [cell(''), cell([B('Барлығы '), r('(шкала: 90–100% – «өте жақсы», 70–89% – «жақсы», 50–69% – «қанағаттанарлық»)')]), cell(p(B('10'), { center: 1 })), cell('')]]),
    { k: 'page' }, p(r('Қосымша 1. Оқушының жұмыс парағы', { b: 1, c: 'blue', big: 1 }), { h: 2, center: 1 }), p(l.topic, { center: 1 }),
    p([r('Аты-жөні: '), r('________________________________   '), r('Сынып: '), r('______   '), r('Күні: '), r('____________')]),
    p(B('1. Топ кестесі.')), table('sheet', [2835, 3835, 2835, 1835], [head(['Сарапшы тобы', 'Негізгі ойы', 'Мысалы', 'Сұрағым']), ...heads.map(h => [cell(h), cell(''), cell(''), cell('')])]),
    ...tasks.flatMap((t, i) => [p([B(`${i + 2}. ${'ABC'[i]}. `), r(t.text)]), { k: 'rule', n: g < 5 ? 1 : 2 }]), p([B('5. Өмірлік жағдаят. '), r(life[0])]), { k: 'rule', n: g < 5 ? 1 : 2 },
    p([B('Өзімді бағалаймын: '), r('☐ '), r('бәрін түсіндім'), r('   ☐ '), r('сұрағым бар'), r('   ☐ '), r('көмек керек')]),
  ];
}
