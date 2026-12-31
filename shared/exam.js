// Every БЖБ, ТЖБ and interim test of the programme, put together by rules from material written by hand. No AI takes part.
// A task is taken only when its answer can be marked: spoken, group and "from the text" tasks of a lesson stay in the lesson.
import { find, hasTerm, hasTests, lessonsOf, testsOf, SUBJECTS } from './plan.js';
import { bookOf } from './plan/one.js';
import { HAND } from './qmj/hand.js';
import { sums } from './qmj/sums.js';
import { does } from './qmj/does.js';
import { LIT, UNFIT } from './qmj/unfit.js';
import { FULL as WRITTEN } from './qmj/full.js';
import { defPoints, examPaper, maxPoints } from './docs.js';
import { READ } from './read/index.js';
import { ASKED, BANK } from './read/bank.js';
import { about, worksOf } from './read/works.js';

const W = {
  kk: { match: 'Сәйкестендіріңіз: әр ұғымға оның сипаттамасын табыңыз. Бір сипаттама артық.', head: ['Ұғым', 'Сипаттама'], ans: 'Жауабы', on: 'Тақырып', named: 'Сипаттамасы бойынша ұғымды жазыңыз', read: 'Мәтінді оқып, сұрақтарға толық сөйлеммен жауап беріңіз.', types: ['Сәйкестендіру', 'Қысқа жауап', 'Толық жауап', 'Есеп', 'Мәтінмен жұмыс', 'Жазылым'], levels: ['Білу және түсіну', 'Қолдану', 'Жоғары деңгей дағдылары'], pair: 'дұрыс сәйкестендіреді', right: 'дұрыс жазады', way: 'шешу жолын көрсетеді', rule: 'қажетті формуланы не ережені дұрыс қолданады', got: 'дұрыс жауабын табады', idea: 'негізгі ойды дұрыс береді', full: 'ойын толық сөйлеммен, дәлелдеп жазады', term: 'терминді орынды қолданады', tell: p => `Мына тұжырымды өз сөзіңізбен түсіндіріп, бір мысал келтіріңіз: «${p.left} – ${p.right}».`, eg: 'Мысалы', any: 'Мысал еркін: тұжырымды дұрыс ашып тұрса, қабылданады.', clean: 'жауабын толық, қатесіз рәсімдейді', mean: 'тұжырымның мағынасын өз сөзімен дұрыс түсіндіреді', sample: 'орынды мысал келтіреді', free: 'Мағынасы сәйкес келетін басқа дұрыс жауап та қабылданады.' },
  ru: { match: 'Установите соответствие: к каждому понятию подберите объяснение. Одно объяснение лишнее.', head: ['Понятие', 'Объяснение'], ans: 'Ответ', on: 'Тема', named: 'Напишите понятие по его объяснению', read: 'Прочитайте текст и ответьте на вопросы полными предложениями.', types: ['Соответствие', 'Краткий ответ', 'Развёрнутый ответ', 'Задача', 'Работа с текстом', 'Письмо'], levels: ['Знание и понимание', 'Применение', 'Навыки высокого порядка'], pair: 'верно устанавливает соответствие', right: 'верно записывает', idea: 'верно передаёт главную мысль', full: 'пишет полными предложениями и приводит доказательство', term: 'уместно использует термины', tell: p => `Объясните своими словами и приведите один пример: «${p.left} – ${p.right}».`, eg: 'Например', any: 'Пример свободный: принимается, если верно раскрывает мысль.', clean: 'записывает ответ полностью и без ошибок', mean: 'верно объясняет смысл своими словами', sample: 'приводит уместный пример', free: 'Принимается и другой верный по смыслу ответ.' },
  en: { match: 'Match each item with its explanation. One explanation is extra.', head: ['Item', 'Explanation'], ans: 'Answer', on: 'Topic', named: 'Write the item that is explained here', read: 'Read the text and answer the questions in full sentences.', types: ['Matching', 'Short answer', 'Extended answer', 'Problem', 'Reading', 'Writing'], levels: ['Knowledge and understanding', 'Application', 'Higher order skills'], pair: 'matches correctly', right: 'writes correctly', idea: 'gives the main idea correctly', full: 'writes in full sentences and gives a reason', term: 'uses the topic words correctly', tell: p => `Explain this idea in your own words and give one example: “${p.left} – ${p.right}”.`, eg: 'For example', any: 'Any example that fits the idea is accepted.', clean: 'writes the full answer without mistakes', mean: 'explains the meaning correctly in own words', sample: 'gives a suitable example', free: 'Any other answer with the same meaning is accepted.' },
};
export const LANG = s => s === 2 ? 'ru' : s === 3 ? 'en' : 'kk', COUNT = new Set([4, 5, 6, 13]);
const clean = s => String(s ?? '').replace(/\|/g, '∣').replace(/\s+/g, ' ').trim(), cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Words that show the task cannot be done on paper alone or has no answer that could be checked. */
const L = '(^|[^\\p{L}])', R = '(?=[^\\p{L}]|$)';
export const OUT = new RegExp(`${L}(айт|айтып|айтыңыз|оқы|оқып|тыңда\\p{L}*|көрсет|жұп\\p{L}*|рөл\\p{L}*|ойна\\p{L}*|ойын\\p{L}*|сахна\\p{L}*|топта|топпен|топтарға|жоба\\p{L}*|постер\\p{L}*|буклет\\p{L}*|плакат\\p{L}*|комикс\\p{L}*|жадынама\\p{L}*|экскурси\\p{L}*|сауалнама\\p{L}*|пікірталас\\p{L}*|дебат\\p{L}*|сұхбат\\p{L}*|мәнерле\\p{L}*|жатта|жаттап|мәтін\\p{L}*|үзінді\\p{L}*|абзац\\p{L}*|сурет\\p{L}*|карта|картада\\p{L}*|картаға|картасы\\p{L}*|кесте|кестені|кестеде\\p{L}*|кестеге|кестеле|кестесі\\p{L}*|диаграмма\\p{L}*|сызба\\p{L}*|моделі\\p{L}*|модельде|макет\\p{L}*|өлше|өлшеп|бақыла\\p{L}*|зертте|презентаци\\p{L}*|видео\\p{L}*|интернет\\p{L}*|сыныбың\\p{L}*|сыныпта\\p{L}*|мектебің\\p{L}*|досың\\p{L}*|отбасың\\p{L}*|өңірің\\p{L}*|өз|өзің\\p{L}*|қорға|таныстыр|жоспар\\p{L}*|эссе|шығарма жаз|әңгіме құра|әңгімеле|берілген|осы|осыдан|мынау|мына|екеуі\\p{L}*|үшеуі\\p{L}*|шығармадан|өлең\\p{L}*|жырды|жырдан|дәйексөз\\p{L}*|дереккөзден|деректерден|алдыңғы|кеше|сабақта|прочита\\p{L}*|рол\\p{L}*|послуш\\p{L}*|текст\\p{L}*|отрыв\\p{L}*|строф\\p{L}*|цитат\\p{L}*|рису\\p{L}*|схем\\p{L}*|таблиц\\p{L}*|свой|своего|своей|свою|своё|класс\\p{L}*|друга|расска\\p{L}*|интервью|спишите?|проект\\p{L}*|составьте план|этот|эта|эти|listen\\p{L}*|read|tick|act|partner|partners|recording|role|say|tell|text|discuss|present|story|your|picture|poster|debate|paragraph|message|speaker|writer|author)${R}`, 'iu');
/** Tasks that make something new: there is no single answer. */
const MAKE = /(^|[^\p{L}])(құрастыр|ойлап тап|сал|сыз|жаса|ұсын|сипатта|суретте|талда|баяндама|хат жаз|хатын|күнделік|жарнама|ұран|кеңес|нұсқаулық|кроссворд|ребус|викторина|сұрақ қой|сұрақ құра|салыстыр|топтастыр|придума\p{L}*|опиши\p{L}*|сравни\p{L}*|напишите \d|напиши \d|составь\p{L}*|создай\p{L}*|сочин\p{L}*|invent|describe|create|design|compare|make a|plan|agree|sentences? about|\d+ words)(?=[^\p{L}]|$)/iu;
/** Answers that are advice to the teacher and not an answer. */
export const VAGUE = new RegExp(`^(дұрыс|дәл|нақты|толық|орынды|мағын|қисынды|реті|рет-ретімен|ретімен|сай|тема|мәтін|үзінді|дәлел|дәйек|мысал|оқушы|өз |өзі|өзіндік|жеке|карта|кесте|сурет|сызба|пікір|жауап|жауаб|көзі|дерек|дерегі|көздері|бірнеше|кемінде|кем |еркін|әртүрлі|түрліше|жоғарыда|тізім|салыстыру|талдау|қорытынды|тезис|құрылымы|себебі(мен)?$|негізі|негізімен|ортақ|ұқсас|айырма|бәрі|барлы|үшеуі|төртеуі|екеуі|қатесіз|қатесі|анық|танылады|сақтал|байланыс|рөл|жобаның|ереже|критерий|бағалау|екі |үш |төрт |бес |алты |он |\\d+[–-]?\\d* ?(сөйлем|реплика|белгі|дерек|сөз|мысал|қадам|дәлел|абзац|балл|себеп|айырма|сұрақ|жол|тарау|бөлім|кадр|басымдық|жұп|адам)|\\d+-ден|по |свой|своё|из текста|верно|правильно|пример|цитата|цитаты|доказ|ссылка|ответ|без ошибок|нет ошибок|все |пять |четыре |три |два |две |по одному|опора|вывод|источник|уместн|искренн|логич|план|детал|критери|связн|own|any|as heard|from|four|five|six|two|three|correct|interesting|polite|clear|free|example|for example|evidence|reason|suitable|appropriate|past, |linkers|agreement|group|pairs|exact|table|both|names?$|words$|according|time, place|honest|structure|compare|report|ideas?$|full|open answer|answers? (may|will)|students?|will, might)`, 'iu');
const SOFT = /(мәтін|үзінді|тексту|тексте|as heard|recording|оқушы жауаб|дау:|есепке қарай|шамамен алғанда|т\.б\.|және т\.б|сақталған|сақталады|айтылған$|жазылған$|көрсетілген$|берілген$|сапасы|дәлдігі|реті бар|бірінші сөйлем|\.\.\.|…)/iu;
const SORT = /(сәйкестендір|жұптастыр|ажырат|бөл|жікте|ретте|топқа|деңгейге қой|түрін ата|ретімен|қос$|қатесін|түзет|түзе|исправ|распредел|раздел|match|order|sort|correct|choose|complete)/iu;
export const CTX = /^(ол|оның|олар|сол|бұл|біреу|екінші|бірінші|тағы|ал |енді|она|он|они|его|её|их|это|he |she |they |it |his |her |their )/iu;

/** A whole question, not two words and a mark. */
const ASK = /(^|[^\p{L}])(не|неге|нені|неден|немен|қалай|қандай|қанша|қай|қайсы\p{L}*|кім\p{L}*|неше|қашан|қайда|қайдан|ма|ме|ба|бе|па|пе|деген|дегеніміз|нешеу|айырма\p{L}*|\p{L}*(үш|екі|төрт|бес|басты|басқа)\p{L}*)(?=[^\p{L}]|$)|\p{L}{4,}сы\?|\p{L}{4,}сі\?/iu;
/** Is this task of a lesson fit for a written test? */
export function fair(s, t, a) {
  if (t.length < 14 || t.length > 330 || a.length > 330 || OUT.test(t) || VAGUE.test(a) || SOFT.test(a) || CTX.test(t)) return false;
  const given = /:|«|“|"|→|;/.test(t), number = /\d/.test(t), ask = /\?/.test(t);
  const words = t.split(/\s+/).length, full = given || (words > 3 && ASK.test(t));
  if (COUNT.has(s) && !number && !(full && a.length > 1)) return false;
  if (COUNT.has(s)) return (number || given || ask) && a.length > 0 && !/(^|[^\p{L}])(сал|сыз|құрастыр|жаса|ойлап тап|өмірден)(?=[^\p{L}]|$)/iu.test(t);
  if (MAKE.test(t) || a.length < 2) return false;
  if (SORT.test(t) && !given) return false;
  if (s === 0 || s === 2 || s === 3) return given && (/[:«“"]/.test(t));
  if (/бағала|пікірің|дұрыс па|не істер едің|екі жақтан|екі көзбен|қара\.$|көр[:.]/iu.test(t) || /дәлел|тұрғысынан|жағдайы$|^себеп|сүйен$|^тексер|болжам$|туралы$|^уақыт|көлемі$|^салыстыр/iu.test(a)) return false;
  if (/ретте|ретімен қой/iu.test(t) && !/\p{L}{3}/u.test(a)) return false;
  if (!full) return false;
  // A short question of history or literature is clear only when it names somebody, a date or the words it asks about.
  if ((s === 1 || s === 8 || s === 9) && words < 6 && !/[\d«]/.test(t) && !t.split(/\s+/).slice(1).some(x => /^[А-ЯӘҒҚҢӨҰҮҺІ]/.test(x))) return false;
  return given && !ask ? a.length > 5 : a.length > 9 || /\d/.test(a) || (/[:«]/.test(t) && words > 3);
}
/** Short orders of a lesson written out in full for the sheet. */
const FULL = [[/^Қой: /, 'Тыныс белгісін қойып жазыңыз: '], [/^Құр: /, 'Бір сөйлемге біріктіріңіз: '], [/^Қос: /, 'Бір сөйлемге біріктіріңіз: '], [/^Кері айналдыр: /, 'Төл сөзге айналдырыңыз: '], [/^Айналдыр: /, 'Төлеу сөзге айналдырыңыз: '], [/^Жалға: /, 'Қосымша жалғаңыз: '], [/^Знаки: /, 'Расставьте знаки препинания: '], [/^Раскрой: /, 'Раскройте скобки: '], [/^Вид: /, 'Определите вид предложения: '], [/^Тип: /, 'Определите тип предложения: '], [/^Запятые: /, 'Поставьте запятые: '], [/^Знак: /, 'Поставьте нужный знак: '], [/^Основы: /, 'Сколько грамматических основ в предложении? '], [/^Множественное: /, 'Поставьте во множественное число: '], [/^Скажи «много»: /, 'Измени по образцу «один – много»: '], [/^Скажи наоборот: /, 'Подбери противоположные слова: '], [/^Past: /, 'Write the past forms: '], [/^Negative: /, 'Make negative: '], [/^Passive: /, 'Rewrite in the passive: '], [/^Join: /, 'Join the sentences: '], [/^in, on, at: /, 'Complete with in, on or at: '], [/^in \/ on \/ at: /, 'Complete with in, on or at: '], [/^am \/ is \/ are: /, 'Complete with am, is or are: '], [/^is \/ has got: /, 'Choose is or has got: '], [/^too \/ enough: /, 'Complete with too or enough: '], [/^no \/ none: /, 'Complete with no or none: '], [/^"(?=.*(said|told|asked)|Where do you live|Don't shout|We will come)/, 'Report the words of the speaker: "'], [/^Regret: /, 'Write a sentence with “I wish” about this: ']];
const whole = t => { for (const [a, b] of FULL) if (a.test(t)) return t.replace(a, b); return t };
/** A pair whose example is good enough to be the model answer. */
const RICH = p => p.ex.length > 9 && !VAGUE.test(p.ex), TELL = p => RICH(p) && p.right.split(/\s+/).length > 3;
/** Headings of a lesson plan that are no ideas of their own. */
export const COMMON = /^(негізгі|мысал|маңыз|мәні|мән$|мағына|түр|белгі|ереже|таңдау|себеп|салдар|нәтиже|қолдан|құрылым|автор|тіл|тәсіл|әдіс|қадам|анықтама|формула|шарт|мақсат|қасиет|ерекшелік|айырма|ұқсас|салыстыр|қорыт|есте|кеңес|қате|дерек|тексер|құрал|жазу|оқу|рет|бөлік|баға|сақтық|қауіпсіз|шешу|бастау|алгоритм|жауап|сұрақ|тақырып|идея|оқиға|кейіпкер|образ|мінез|тірек|екі |үш |төрт |бес |қалай|неге|қайда|кім|не |қашан|бүгін|болашақ|барысы|жолы|жол$|әсер|ортақ|ескі|жаңа |өлшем|басқару|шара|көрсеткіш|құрам|жіктеу|пайда|зиян|бірлік|орны|уақыт|күн|жыл|тарих|атау|міндет|мәселе|шешім|күші|сын$|тұлға$|экономика$|мәдениет$|саясат$|қоғам$|қазақстан|мәтін|сапар|\d|чтение|смысл|пример|правило|тема|идея|герой|ошибк|признак|цель|план|как |что |зачем|почему|язык|значение|роль|важно|порядок|вопрос|ответ|совет|начало|конец|автор|кто|где|когда|вид|часть|тип|use|form|example|meaning|note|tip|rule|how|why|what|when|where|structure|plan|words|tone|check|remember|goal|careful|useful|speakers|topic|title|opening|ending|counter|order|key|listen|before|after|first|then)/iu;
export const FLAT = s => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/** Numbers that look random but are the same for the same test. */
export function dice(key) { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296 } }
export const mix = (a, r) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] } return x };
// Two problems that differ only in their numbers are one problem asked twice.
const shape = s => String(s ?? '').replace(/\d+(,\d+)?/g, '#');
/** Words of a task without its topic and numbers: two tasks that share most of them look alike on paper. */
const wordsOf = t => new Set(t.replace(/^\*\*.*?\*\*/, '').toLowerCase().replace(/[\d,.]+/g, '#').match(/[\p{L}#]{3,}/gu) || []);
const alike = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n) > .55 };
const goalOf = l => l.goals.split('\n')[0] || '', bare = g => g.replace(/^[\d.]+\s*/, '').trim();

/** Lessons a test covers, with their hand-written material. */
export async function sourceOf(id) {
  const BOOK = await bookOf(id), l = find(BOOK, id); if (!l || !l.kind) return null;
  const s = SUBJECTS.indexOf(l.subject), course = BOOK[l.grade].find(c => c.s === s), all = lessonsOf(l.grade, course);
  const list = l.kind === 'b' ? testsOf(l.grade, course).find(t => t.id === id).lessons : all.filter(x => x.term === l.term).flatMap(x => x.lessons);
  const names = new Map(all.flatMap(x => x.lessons.map(y => [y.id, x.name]))), hand = HAND[`${l.grade}-${s}`], m = hand ? await hand() : {};
  return { l, s, course, list, names, m, all };
}
/** Is the last sentence of an exercise a whole question or order? */
export const WHOLE = t => { const x = t.replace(/\([^)]*\)\.?$/, '').trim().split(/(?<=[.?!])\s+/).at(-1); return t.split(/\s+/).length > 3 && /( |^)(тап|жаз|есепте|шеш|анықта|түсіндір|дәлелде|жікте|келтір|ықшамда|айналдыр|салыстыр|бөл|тексер|дөңгелекте|көрсет|өрнекте|неге|неліктен|қанша\p{L}*|неше\p{L}*|қандай|қалай|қай\p{L}*|қашан)(?=[^\p{L}]|$)|(ңыз|ңіз)\.$/iu.test(x) || / =$/.test(t) };
/** The notes of a lesson are short; a pupil alone with the paper needs a whole question. */
const CLEAR = (s, grade, t) => s < 7 || s === 13 || grade < 5 || (t.length > 32 && t.split(/\s+/).length > 4 && !/^\d+ →|(^|[.?!]\s+)[Нн]еше есе\?$/u.test(t));
/** Tasks and pairs that may stand in the test. */
export function pool({ l, s, course, list, names, m, all }, variant = 1, loose = false) {
  const lang = LANG(s), w = W[lang], calc = COUNT.has(s), tasks = [], pairs = [], seen = new Map();
  for (const x of all) for (const y of x.lessons) for (const h of new Set((m[y.id]?.points || []).map(p => FLAT(p[0])))) seen.set(h, (seen.get(h) || 0) + 1);
  for (const y of list) {
    const h = m[y.id], goal = goalOf(y), own = [];
    (h?.tasks || []).forEach(([, t, a], i) => { t = clean(t); a = clean(a); const k = y.id + 'abc'[i]; if (s === 1 ? LIT.has(k) : !UNFIT.has(k) && fair(s, t, a) && (loose || CLEAR(s, l.grade, t))) own.push({ id: y.id, topic: y.topic, goal, level: i, text: whole(t), answer: a, calc: calc && (/\d/.test(a) || /\d/.test(t)) }) });
    if (calc) (sums(y.id + (variant > 1 ? 'v' + variant : ''), l.grade, s, y.topic, names.get(y.id)) || []).forEach(([t, a], i) => own.push({ id: y.id, topic: y.topic, goal, level: i < 2 ? 0 : 1, text: clean(t), answer: clean(a), calc: true, made: true }));
    tasks.push(...own, ...worksOf(s, l.grade, y.topic, themeOf).map(t => ({ id: y.id, topic: y.topic, goal, level: t.level, text: t.text, answer: t.answer, d: t.d, view: t.view, named: true })));
    for (const [a, b, ex] of h?.points || []) {
      const x = clean(a), d = clean(b).replace(/\.$/, '');
      if (x.length < 3 || x.length > 60 || d.length < 9 || d.length > 130 || COMMON.test(x) || seen.get(FLAT(a)) > 1 || d.split(/\s+/).length < 3 || CTX.test(d) || /мәтін|тексте|оқулық/i.test(d) || FLAT(d).includes(FLAT(x))) continue;
      pairs.push({ id: y.id, topic: y.topic, goal, left: x, right: cap(d), ex: clean(ex) });
    }
  }
  // Questions written for the section itself; a term test takes them from all its sections.
  for (const t of l.kind === 'b' ? [l.id] : [l.id, ...testsOf(l.grade, course).filter(t => t.term === l.term).map(t => t.id)]) { const of = t === l.id ? list : testsOf(l.grade, course).find(x => x.id === t).lessons; for (const [level, n, text, answer] of ASKED[t] || []) { const y = of[n]; if (!y) throw Error(`${t}: ${n}`); tasks.push({ id: y.id, topic: y.topic, goal: goalOf(y), level, text, answer, asked: true, calc: calc && /\d/.test(answer) && /\d/.test(text) }) } }
  for (let i = tasks.length - 1; i >= 0; i--) { const f = WRITTEN.get(tasks[i].text); if (f === '-') tasks.splice(i, 1); else if (f) tasks[i] = { ...tasks[i], text: f } }
  // General questions on theory stand only under a lesson they speak about; the youngest classes have too few written tasks for that.
  const bank = BANK.filter(b => b[0] === s && (s !== 1 || l.grade < 5 || loose) && b[1] <= l.grade && b[2] >= l.grade).flatMap(b => { const y = l.grade < 5 ? list[(b[4].length * 7) % list.length] : list.find(y => loose || about(b[4].replace(/«[^»]*»/g, '') + ' ' + b[5], y.topic)); return y ? [{ id: 'bank', topic: l.grade < 5 ? BASE[lang][s === 1 ? 0 : 1] : y.topic, goal: goalOf(y), level: b[3], text: b[4], answer: b[5], bank: true }] : [] });
  // Where the course has few questions, the second variant also asks for an idea by its explanation.
  if (variant > 1 && !calc && s !== 1) for (const p of pairs) tasks.push({ id: p.id, topic: p.topic, goal: p.goal, level: 0, text: `${w.named}: «${p.right}».`, answer: p.left, named: true });
  // In mathematics and physics the questions written for the section are enough by themselves; short lesson exercises («a₅?») stay in the lesson.
  const own = calc ? tasks.filter(t => t.asked) : [];
  // Drills made by a rule are too easy for a test and only near the topic: they stay out wherever enough written questions exist.
  // Marks go by the task, not the subject: a chemistry problem is worked out, a physics "why" is explained.
  if (l.grade > 4) for (const t of tasks) if (s === 13) t.calc = !!t.calc && /\d/.test(t.answer); else if ([7, 10, 11, 12, 14].includes(s) && !t.d && !t.named) t.calc = /\d[^;]*[=≈%]|[=≈:]\s*\d|\d\s*(г|л|кг|моль|м³|дара)(?!\p{L})/u.test(t.answer) && /табыңыз|есепте|қанша|неше|массасы|көлемі/iu.test(t.text) && !/неге|түсіндір|салыстырыңыз/iu.test(t.text);
  return { tasks: own.length < 5 ? tasks : own, pairs, bank, w, lang, calc };
}
const BASE = { kk: ['Әдебиет теориясы', 'Тіл нормасы'], ru: ['', 'Нормы языка'], en: ['', 'Grammar'] };
// "; " inside brackets belongs to a point or an interval: (4; 1), [2; 5).
const parts = a => a.split(/;\s+(?![^([]*[)\]])/).filter(Boolean);
/** Marks of a task: one for every separate answer, or for the way and the result. */
function grade(t, w, open) {
  if (t.d) return t.d.map(x => [x, 1]);
  if (t.calc) return t.level === 0 && !open ? [[w.rule, 1], [`${w.got}: ${t.answer}`, 1]] : [[w.rule, 1], [w.way, 1], [`${w.got}: ${t.answer}`, 1]];
  const p = parts(t.answer);
  if (!open && p.length > 1 && p.length < 5) return p.map(x => [`${w.right}: ${x}`, 1]);
  const why = open || t.level === 2 || /неге|қалай|түсіндір|дәлелде|салыстыр|себеб|почему|зачем|объясн|why|explain|reason/iu.test(t.text || '');
  if (!why && t.level) return [[`${w.right}: ${t.answer}`, 1], [w.clean, 1]];
  return open ? [[`${w.idea}: ${t.answer}`, 1], [w.term, 1], [w.full, 1]] : t.level === 0 ? [[`${w.right}: ${t.answer}`, 1]] : [[`${w.idea}: ${t.answer}`, 1], [w.full, 1]];
}
const WRITE = {
  kk: (g, on) => { const n = g < 4 ? '4–5' : g === 4 ? '5–6' : g < 7 ? '6–8' : g < 9 ? '8–10' : '10–12'; return { text: `«${on}» тақырыбына ${n} сөйлемнен тұратын мәтін жазыңыз. Мәтіннің басы, негізгі бөлімі және соңы болсын.`, d: ['тақырыпқа сай жазады, ойын дамытады', 'мәтіннің басы, негізгі бөлімі, қорытындысы бар', 'сөздерді орынды қолданып, сауатты жазады'], a: `Еркін жауап: тақырыпқа сай ${n} сөйлем, үш бөлігі сақталған, емле мен тыныс белгі қатесі 2-ден аспайды.` } },
  ru: (g, on) => { const n = g < 4 ? '4–5' : g === 4 ? '5–6' : g < 7 ? '6–8' : g < 9 ? '8–10' : '10–12'; return { text: `Напишите текст на тему «${on}» (${n} предложений). В тексте должны быть вступление, основная часть и вывод.`, d: ['пишет по теме, развивает мысль', 'соблюдает вступление, основную часть и вывод', 'уместно использует слова темы и пишет грамотно'], a: `Свободный ответ: ${n} предложений по теме, три части, не более двух ошибок.` } },
  en: (g, on) => { const n = g < 4 ? '4–5 sentences' : g < 5 ? '5–6 sentences' : g < 7 ? '40–60 words' : g < 9 ? '60–80 words' : '90–120 words'; return { text: `Write about the topic “${on}” (${n}). Include an opening, a main part and a closing sentence.`, d: ['writes on the topic and develops the idea', 'has an opening, a main part and a closing sentence', 'uses topic words and correct grammar'], a: `Open answer: ${n} on the topic, three clear parts, no more than two mistakes that change the meaning.` } },
};
/** The second variant writes on the same theme in another form: a letter to a friend. */
const LETTER = {
  kk: (y, on) => ({ ...y, text: `Досыңызға «${on}» тақырыбы туралы хат жазыңыз (${y.text.match(/\d+–\d+/)[0]} сөйлем). Хатта амандасу, өз ойыңыз бен мысалыңыз және қоштасу болсын.`, d: [y.d[0], 'хаттың амандасуы, негізгі бөлімі, қоштасуы бар', y.d[2]], a: y.a.replace('үш бөлігі сақталған', 'хаттың үш бөлігі сақталған') }),
  ru: (y, on) => ({ ...y, text: `Напишите другу письмо на тему «${on}» (${y.text.match(/\d+–\d+/)[0]} предложений). В письме должны быть приветствие, ваше мнение с примером и прощание.`, d: [y.d[0], 'соблюдает части письма: приветствие, основную часть, прощание', y.d[2]], a: y.a.replace('три части', 'три части письма') }),
  en: (y, on) => ({ ...y, text: `Write a letter to a friend about the topic “${on}” ${y.text.match(/\([^)]*\)/)[0]}. Include a greeting, your opinion with an example and a friendly ending.`, d: [y.d[0], 'has a greeting, a main part and a friendly ending', y.d[2]], a: y.a.replace('three clear parts', 'three parts of a letter') }),
};
/** Name of a section without its grammar: «Уақыт», not «Уақыт. Морфология». */
const themeOf = n => n.replace(/\.?\s*(Фонетика|Лексика|Лексикография|Морфология|Синтаксис|Пунктуация|Орфография|Стилистика|Сөз мәдениеті|Тілдік жүйе және норма|Шешендік сөздер)\.?$/iu, '').trim();

/** Builds a test. `points` is the highest mark, `variant` 1 or 2. Where a section has too few harder tasks for the marks, easy and general ones are let in. */
export const examOf = async (id, { points, variant } = {}) => await build(id, points, variant) || build(id, points, variant, true);
async function build(id, points, variant = 1, loose = false) {
  // The second variant keeps away from the questions of the first, as far as the course has others.
  const taken = variant > 1 ? new Set((await examOf(id, { points }))?.tasks.map(t => t.source)) : new Set();
  const first = [...taken].filter(Boolean).map(wordsOf), known = new Map();
  // 2: the same task as in the first variant, 1: one that looks like it, 0: a different one.
  const again = t => { if (taken.has(t)) return 2; if (!first.length) return 0; if (!known.has(t)) { const w = wordsOf(t); known.set(t, +first.some(x => alike(x, w))) } return known.get(t) };
  const src = await sourceOf(id); if (!src || src.l.grade < 2 || !hasTests(src.s) || (src.l.kind === 't' && !hasTerm(src.s))) return null;
  const { l, s, list, names } = src, kind = l.grade < 5 ? 'Аралық бағалау' : l.kind === 'b' ? 'БЖБ' : 'ТЖБ', max = maxPoints(kind, points ?? (l.kind === 't' ? defPoints('ТЖБ', l.grade) : defPoints(kind, l.grade))), { tasks, pairs, bank, w, lang, calc } = pool(src, variant, loose), r = dice(id + '#' + variant);
  const talk = [0, 2, 3].includes(s), used = new Map(), out = [], seen = new Set(), push = t => { out.push(t); if (t.key) seen.add(t.key) }, sum = () => out.reduce((n, t) => n + t.d.reduce((k, x) => k + x[1], 0), 0);
  const label = t => t.named ? t.text : `**${w.on}: ${t.topic}.** ${t.text}`, hit = i => used.set(i, (used.get(i) || 0) + 1);
  // 1. A short text of our own with questions, in the term tests of the three languages.
  const read = talk && l.kind === 't' ? READ[`${s}-${l.grade}-${l.term}${variant > 1 ? '-2' : ''}`] : null;
  if (read) { const y = list.find(x => /оқылым|мәтін|чтени|текст|read/i.test(x.goals + x.topic)) || list[0]; push({ type: 4, level: 0, goal: goalOf(y), topic: y.topic, text: `${w.read}\n**${read.title}**\n${read.text}\n${read.ask.map((q, i) => `${i + 1}) ${q[0]}`).join('\n')}`, d: read.ask.map((q, i) => [`${i + 1}) ${w.right}: ${q[1]}`, 1]), answer: read.ask.map((q, i) => `${i + 1}) ${q[1]}`).join('\n'), space: `[[жол:${read.ask.length * (l.grade < 5 ? 1 : 2)}]]` }) }
  // 3. The last task asks for the most: writing in a language, a full explanation or a problem elsewhere.
  let last;
  if (talk) { const on = mix([...new Set(list.map(x => themeOf(names.get(x.id))))], r)[0], plain = WRITE[lang](l.grade, on), y = variant > 1 ? LETTER[lang](plain, on) : plain, g = list.find(x => /жаз|пис|writ|эссе|сочин/i.test(x.goals)) || list.at(-1); last = { type: 5, level: 2, goal: goalOf(g), topic: g.topic, text: y.text, d: y.d.map(x => [x, 1]), answer: y.a } }
  const near = a => mix(a, r).sort((x, y) => again(x.text) - again(y.text) || !!x.view - !!y.view || (used.get(x.id) || 0) - (used.get(y.id) || 0) || !!y.asked - !!x.asked);
  if (!last) { const hard = tasks.filter(t => t.level === 2 && (t.calc || t.answer.length > 15)), own = hard.filter(t => !taken.has(t.text)), c = near(own.filter(t => t.asked && !again(t.text)))[0] || near(own)[0] || near(hard)[0]; if (c) { last = { type: c.calc ? 3 : 2, level: 2, goal: c.goal, topic: c.topic, text: label(c), d: grade(c, w, true), answer: c.answer + (c.calc ? '' : `\n${w.free}`), key: c.text }; seen.add(c.text); hit(c.id) } }
  if (!last) { const c = near(bank.filter(t => t.level === 2))[0] || near(tasks.filter(t => t.level === 1))[0]; if (c) { last = { type: c.calc ? 3 : 2, level: 2, goal: c.goal, topic: c.topic, text: label(c), d: grade(c, w, true), answer: `${c.answer}
${w.free}`, key: c.text }; seen.add(c.text); hit(c.id) } }
  const end = last ? last.d.reduce((n, x) => n + x[1], 0) : 0;
  // Seven or eight tasks are enough for one lesson; harder tasks take the marks that are left.
  const full = max > 25 ? 8 : 7, half = () => (sum() + end) * 2 >= max, enough = () => max >= 20 && out.length + !!last >= full && half();
  // 4. In between: one task from every topic in turn, easy ones first.
  for (let guard = 0; guard < 14 && sum() + end < max && out.length < 11 && !enough(); guard++) {
    // One warm-up task (two in a longer test); every other task asks to apply the topic or to reason about it.
    const room = max - end - sum(), easy = out.filter(o => !o.level).length < (kind === 'БЖБ' ? 1 : 2), want = easy && out.length % 4 === 0 ? 0 : out.length % 2 ? 2 : 1;
    const fit = near(tasks.filter(t => !seen.has(t.text) && !out.some(o => shape(o.key) === shape(t.text)) && grade(t, w).length <= room)), firm = fit.filter(t => t.level), fresh = firm.some(t => !taken.has(t.text)), spare = variant > 1 && !fresh && out.filter(o => !o.level).length < (kind === 'БЖБ' ? 2 : 4), free = !easy && !spare && firm.length ? firm : fit, other = free.filter(t => !taken.has(t.text)), fine = other.filter(t => !again(t.text)), pick = fine.length ? fine : other.length ? other : free;
    // Marks that no harder task can take go to the tasks already chosen.
    if (!loose && !easy && !firm.length && out.length > 1 && room < 3) break;
    // The second variant gives the last few marks to its own tasks rather than repeat a task of the first one.
    if (variant > 1 && !other.length && out.length > 1 && (room < 4 || (out.length > 2 && half()))) break;
    // The second variant would rather take one more simple task than repeat the first one.
    const t = pick.find(t => t.level === want && !used.get(t.id)) || pick.find(t => t.level && !used.get(t.id)) || pick.find(t => t.level === want) || pick.find(t => t.level) || pick[0];
    if (!t) break; hit(t.id); push({ type: t.calc ? 3 : t.level ? 2 : 1, level: Math.min(t.level, 2), goal: t.goal, topic: t.topic, text: label(t), d: grade(t, w), answer: t.answer, key: t.text, calc: t.calc });
  }
  for (const t of near(bank)) { if (seen.has(t.text)) continue; if (enough() || (variant > 1 && taken.has(t.text) && half())) break; const g = grade(t, w); if (out.length >= (max < 20 ? 4 : 11)) break; if (sum() + end + g.reduce((n, x) => n + x[1], 0) > max) continue; push({ type: t.level ? 2 : 1, level: t.level, goal: t.goal, topic: t.topic, text: label(t), d: g, answer: t.answer, key: t.text }) }
  if (last) out.push(last);
  // 5. Easy tasks go first, and marks that are left are added to the harder tasks.
  out.sort((a, b) => (a.type === 4 ? -2 : a.type === 0 ? -1 : a.level) - (b.type === 4 ? -2 : b.type === 0 ? -1 : b.level));
  for (let top = 2; top < 4 && sum() < max; top++) for (let i = out.length - 1; i >= 0 && sum() < max; i--) if (out[i].type !== 0 && out[i].type !== 4) for (const x of out[i].d) if (x[1] < top && sum() < max) x[1]++;
  if (sum() !== max || out.length < 2 || (!loose && out.length < 3)) return null;
  const done = { section: l.section, objectives: [], tasks: out.map(t => ({ topic: t.topic, source: t.key, text: t.text, type: w.types[t.type], typeNo: t.type, objective: t.goal, criterion: cap((lang === 'kk' && does(bare(t.goal))) || bare(t.goal)), level: w.levels[t.level], answer: t.answer, points: t.d.reduce((n, x) => n + x[1], 0), descriptors: t.d.map(([text, points]) => ({ text, points })), space: t.space, work: t.type === 3 })) };
  done.objectives = [...new Set(done.tasks.map(t => t.objective).filter(Boolean))];
  return { ...done, kind, max, lang, l };
}
/** The range of marks offered for a kind of test. */
export const MARKS = { 'БЖБ': [7, 15], 'ТЖБ': [20, 30], 'Аралық бағалау': [7, 20] };
/** The finished document. */
export async function examDoc(id, o = {}) {
  const e = await examOf(id, o); if (!e) return null;
  const md = examPaper(e, o);
  return { md, kind: e.kind, max: e.max, l: e.l };
}
