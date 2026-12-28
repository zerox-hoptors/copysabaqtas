// A worksheet for every lesson: three levels, a short test, reflection and the teacher's answers. Built by rules from hand-written lessons, no AI.
import { find, lessonsOf, SUBJECTS } from './plan.js';
import { BOOK } from './plan/index.js';
import { HAND } from './qmj/hand.js';
import { sums } from './qmj/sums.js';
import { COMMON, CTX, dice, fair, FLAT, LANG, mix, VAGUE, WHOLE } from './exam.js';

export const T = {
  kk: { sheet: 'Жұмыс парағы', grade: g => `${g}-сынып`, name: 'Аты-жөні', cls: 'Сынып', day: 'Күні', level: x => `${x} деңгейі`, skill: ['Түсінемін', 'Қолданамын', 'Талдаймын', 'Білу'], more: 'Қосымша', test: 'Тест', circle: 'Дұрыс жауапты дөңгелекпен белгіле.', left: 'Сипаттамасы', right: 'Ұғымы', match: 'Сипаттамасына сай ұғымды кестеге жаз.', bank: 'Сөздер', reflect: 'Рефлексия', faces: ['Түсіндім', 'Сұрағым бар', 'Көмек керек'], key: 'Мұғалімге: жауаптар', free: 'Еркін жауап. Өлшемі', words: w => `Мына сөздердің үшеуімен сөйлем құрап жаз: ${w}.`, wordsA: 'Үш сөйлем, сөздер орынды қолданылған', ask: q => `Сұраққа толық сөйлеммен жауап бер: ${q}`, tell: (l, r) => `«${l} – ${r}» деген ойды өз сөзіңмен түсіндіріп, бір мысал келтір.`, tellA: 'ойды дұрыс түсіндіреді, мысалы сай', what: r => `${r} Бұл не?`, about: l => `«${l}» туралы қайсысы дұрыс?`, eg: l => `«${l}» ұғымына қай мысал сай?` },
  ru: { sheet: 'Рабочий лист', grade: g => `${g} класс`, name: 'Имя, фамилия', cls: 'Класс', day: 'Дата', level: x => `Уровень ${x}`, skill: ['Понимаю', 'Применяю', 'Анализирую', 'Знаю'], more: 'Дополнительно', test: 'Тест', circle: 'Обведи букву правильного ответа.', left: 'Объяснение', right: 'Понятие', match: 'Впиши в таблицу понятие, которое подходит к объяснению.', bank: 'Слова', reflect: 'Рефлексия', faces: ['Всё понятно', 'Есть вопрос', 'Нужна помощь'], key: 'Мұғалімге: жауаптар', free: 'Свободный ответ. Критерий', words: w => `Составь и запиши предложения с тремя словами: ${w}.`, wordsA: 'три предложения, слова употреблены верно', ask: q => `Ответь на вопрос полными предложениями: ${q}`, tell: (l, r) => `Объясни своими словами мысль «${l} – ${r}» и приведи пример.`, tellA: 'мысль объяснена верно, пример подходит', what: r => `${r} О чём идёт речь?`, about: l => `Что верно о понятии «${l}»?`, eg: l => `Какой пример подходит к понятию «${l}»?` },
  en: { sheet: 'Worksheet', grade: g => `Grade ${g}`, name: 'Name', cls: 'Class', day: 'Date', level: x => `Level ${x}`, skill: ['I understand', 'I can use it', 'I can analyse', 'I know'], more: 'Extra', test: 'Test', circle: 'Circle the correct answer.', left: 'Explanation', right: 'Item', match: 'Write the item that fits each explanation.', bank: 'Words', reflect: 'Reflection', faces: ['I got it', 'I have a question', 'I need help'], key: 'Мұғалімге: жауаптар', free: 'Open answer. Check', words: w => `Write three sentences. Use three of these words: ${w}.`, wordsA: 'three sentences, the words are used correctly', ask: q => `Answer the question in full sentences: ${q}`, tell: (l, r) => `Explain the idea “${l} – ${r}” in your own words and give an example.`, tellA: 'the idea is clear, the example fits', what: r => `${r} What is it?`, about: l => `Which is true about “${l}”?`, eg: l => `Which example fits “${l}”?` },
};
const CALC = new Set([4, 5, 6, 13]), LET = 'ABCD';
/** Tasks that cannot be done at a desk with a pencil: they ask for a recording, a picture, a text from the book, a partner or movement. */
const AWAY = /тыңда|суретпен|суретте(гі|н)|сурет (бойынша|арқылы)|суретін (тап|көрсет)|қол белгі|from your notes|мәтін(нен|дегі|де |ді )|үзінді(ден|дегі|ні)|жазбадан|жазбадағы|оқулықта|тақтада|картада(н|ғы)? |айтып бер|ауызша|мәнерле|жатқа|сахнала|рөл(мен|ге|дік)|ойна|жүгір|секір|допты|қимыл|әндет|ән айт|шырқа|билe|қол шапалақ|жұбың|жұппен|топпен|постер|макет|recording|listen|partner|in pairs|group|the text|the picture|role|act out|прослуш|послуш|по картин|в парах|в групп|по ролям|из текста|по тексту|наизусть|выразительно/iu;
const FROM = /(жазбаға|мәтінге|мәтін бойынша|үзіндіге|суретке|тыңдалым|текст|запис|recording|the text|жұбымен|топ)/iu;
const cap = s => /^\p{Ll}{2,}[ ,–:]/u.test(s) && !/^(sin|cos|tg|ctg|arc|log|lg|ln)/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s, bare = s => s.replace(/[.\s]+$/, ''), tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const stop = s => /[.?!…:;»)]$/.test(s) ? s : s + '.';

/** Ideas of a lesson that can be asked about: a name, what it means and an example. */
function ideas(h) {
  return (h?.points || []).map(p => ({ left: bare(tidy(p[0])), right: cap(bare(tidy(p[1]))), eg: bare(tidy(p[2])) }))
    .filter(p => p.left.length > 2 && p.left.length < 46 && p.right.length > 11 && p.right.length < 120 && p.right.split(' ').length > 2 && !COMMON.test(p.left) && !CTX.test(p.right) && !AWAY.test(p.right) && !FLAT(p.right).includes(FLAT(p.left).slice(0, 6)) && !/[…?]|\.\.\./.test(p.left + p.right));
}
/** Reads as a whole statement, not as a list of key words. */
const SAYS = { kk: /(ды|ді|ты|ті|мыз|міз|йық|йік|керек|жоқ|бар|емес|болмайды)$/iu, ru: / /, en: / / };
/** Headings that name a step of the lesson and not something to know. */
const STEP = /^(себеб|жер$|тауар|шекара|даму|табыс|ашу$|жетіспе|жағдай|шығу|құрылы|өсу|кеңею|бұзылу|ансамбль|мекен|общее|second|first|data|clarity|дәлел|мысал|айту|айтылым|тыңда|бейне|орындау|қорғау|көмек|өлке|өмір|өз|топ|жұп|стиль|сызба|кесте|карта|модель|қызмет|мағын|сапа|жұмыс|зерттеу|бақылау|талдау|тәжірибе|есеп|график|мінез|тон|негіз|ой |ойын|сөз$|мәтін|жауап|маңызы|белгісі|мазмұны|баяулары|сабақ)/iu;
/** Three wrong answers near the right one: one number in it is changed. */
function near(a, r) {
  const at = [...a.matchAll(/\d+(?:,\d+)?/g)].filter(m => !/[₀-₉⁰-⁹^]/.test(a[m.index - 1] || '')); if (!at.length || a.length > 34 || /[<>≈?]|\d \d{3}|\p{L}{4,}.*\p{L}{4,}.*\p{L}{4,}/u.test(a) || (a.match(/=/g) || []).length > 2) return null;
  const out = new Set();
  for (let i = 0; i < 40 && out.size < 3; i++) {
    const m = at[Math.floor(r() * at.length)], d = m[0].split(',')[1]?.length || 0, v = Number(m[0].replace(',', '.')), step = v > 1000 && v < 2100 && !d ? 1 : d ? Math.max(10 ** -d, Number((v / 10).toFixed(d))) : v >= 100 ? 10 : 1, n = v + step * (1 + Math.floor(r() * 3)) * (r() < .5 && v > step * 3 ? -1 : 1), t = n.toFixed(d).replace('.', ',');
    out.add(a.slice(0, m.index) + t + a.slice(m.index + m[0].length));
  }
  out.delete(a); return out.size === 3 ? [...out] : null;
}
/** Some lessons are written as a text with questions and terms; they are read here in the same way as the others. */
const whole = h => {
  if (!h || h.tasks?.length) return h; const ask = h.ask || [], own = h.write ? [[h.write.replace(/ жазу(?=[:.]|$)/, ' жаз'), 'мазмұны тақырыпқа сай, сауатты']] : [];
  const qs = [...ask.slice(0, 1), ...own, ...ask.slice(1), ...(h.debate ? [[`${h.debate[0]} Ойыңды екі дәлелмен жаз.`, 'пікірі анық, екі дәлелі бар']] : [])], t = [...(h.terms || []), ...(h.rule || []).filter(x => Array.isArray(x))];
  for (const x of t) if (qs.length < 3) qs.push([`«${x[0]}» деген сөздің мағынасын жазып, сөйлем құра.`, x[1]]);
  return qs.length ? { ...h, points: [...(h.points || []), ...t.map(x => [x[0], x[1], ''])], tasks: qs.slice(0, 3).map(([q, a], i) => ['АВС'[i], q, a]) } : null;
};
const tail = a => { a = tidy(a); const x = a.split(' = '); return x.length > 2 && !/[;,] /.test(a) ? x.at(-1) : a };
const lines = (g, i) => (g < 3 ? [2, 3, 3] : g < 5 ? [2, 4, 4] : g < 9 ? [3, 6, 5] : [3, 7, 7])[i];

/** `core` is a lesson prepared earlier: its checked questions make a better test. */
export async function sheet(id, core = null) {
  const l = find(BOOK, id); if (!l || l.kind) return null;
  const s = SUBJECTS.indexOf(l.subject), course = BOOK[l.grade].find(c => c.s === s), all = lessonsOf(l.grade, course).flatMap(x => x.lessons.map(y => ({ ...y, name: x.name }))), no = all.findIndex(x => x.id === id);
  const m = HAND[`${l.grade}-${s}`] ? await HAND[`${l.grade}-${s}`]() : {}, h = whole(m[id]); if (!h) return null;
  const lang = LANG(s), w = T[lang], g = l.grade, calc = CALC.has(s), r = dice(id + '#sheet'), mine = ideas(h), parts = [], key = [];
  const list = (h.points || []).map(p => tidy(p[1])).find(x => x.split(',').length > 3 && !/[.:;?!–]\s/.test(x)), ask = tidy(h.open?.[1]).split('– ').slice(1).join('– '), said = tidy(h.open?.[2]).split(/Күтілетін жауап: /)[1] || '';
  // What takes the place of a task that needs a recording, a picture or a partner.
  const spare = [];
  if (list) spare.push([w.words(bare(list)), w.wordsA]);
  if (ask && said && !AWAY.test(ask)) spare.push([w.ask(ask), said]);
  for (const p of mine) spare.push([w.tell(p.left, p.right.charAt(0).toLowerCase() + p.right.slice(1)), w.tellA]);
  let table = null;
  h.tasks.slice(0, 3).forEach(([, t, a], i) => {
    t = tidy(t); a = tidy(a); let own = false;
    if (AWAY.test(t) || FROM.test(a)) {
      if (!i && mine.length > 1) { table = mix(mine, r); parts.push({ i, level: LET[i], text: w.match, table: table.map(p => p.right), bank: mix(mine.map(p => p.left), r) }); key.push([LET[i], table.map(p => `${p.right}: ${p.left}`).join('; ')]); return }
      const x = spare.shift(); if (x) { [t, a] = x; own = a === w.wordsA || a === w.tellA }
    }
    // Spoken orders are written down on a sheet.
    t = t.replace(/(^|\s)айт(?=\.?$)/u, '$1жаз');
    const draw = /(^|\s)(сурет\S* сал|салып|сал\.|сыз|сызба|кластер|диаграмма|постер|нарисуй|начерт|draw|схема)/iu.test(t), n = lines(g, i);
    parts.push({ i, level: LET[i], text: stop(t), room: draw ? 'box' : calc ? 'grid' : 'lines', n: draw || calc ? n + 2 : n });
    key.push([LET[i], own || VAGUE.test(a) || a.length < 4 && !/\d/.test(a) ? `${w.free}: ${a}` : a]);
  });
  // The test: this lesson first, then what was learnt just before it.
  const test = [], used = new Set(), put = (q, right, wrong) => { const k = FLAT(q); if (used.has(k) || wrong.length < 3 || new Set([right, ...wrong].map(x => x.toLowerCase())).size < 4) return false; used.add(k); const o = mix([right, ...wrong], r); test.push({ q, options: o, answer: o.indexOf(right) }); return true };
  if (core?.questions?.length > 3) for (const q of core.questions.slice(-4)) test.push({ q: q.q, options: q.options, answer: q.answer });
  else {
    const before = all.slice(Math.max(0, no - 12), no).reverse(), from = [all[no], ...before], seen = new Map();
    for (const y of all) for (const k of new Set((m[y.id]?.points || []).map(p => FLAT(tidy(p[0]))))) seen.set(k, (seen.get(k) || 0) + 1);
    const pool = all.filter(y => y.id !== id).flatMap(y => ideas(m[y.id]).map(p => ({ ...p, id: y.id, far: Math.abs(all.indexOf(y) - no) }))).filter(p => seen.get(FLAT(p.left)) === 1);
    const others = (pool, y, f, right) => { const root = new Set((m[y.id]?.points || []).flatMap(p => [FLAT(tidy(p[0])), FLAT(tidy(p[1]))])), c = pool.filter(p => p.id !== y.id && f(p) && !root.has(FLAT(f(p)))); const best = [...c].sort((a, b) => Math.abs(f(a).length - right.length) + a.far / 4 - Math.abs(f(b).length - right.length) - b.far / 4).slice(0, 9); const out = []; for (const p of mix(best, r)) if (!out.some(x => FLAT(x).slice(0, 5) === FLAT(f(p)).slice(0, 5)) && FLAT(f(p)).slice(0, 5) !== FLAT(right).slice(0, 5)) out.push(f(p)); return out.slice(0, 3) };
    if (calc) {
      for (const [q, a] of [...sums(id + 't', g, s, l.topic, l.section) || []]) if (test.length < 2) { const e = tail(a), x = near(e, r); if (x) put(tidy(q), e, x) }
      for (const y of before) for (const [, t, a] of (m[y.id]?.tasks || []).slice(0, 2)) if (test.length < 3 && WHOLE(tidy(t)) && !AWAY.test(t) && tidy(t).length < 110) { const e = tail(a), x = near(e, r); if (x && put(tidy(t), e, x)) break }
    }
    // Real questions of the lessons just before: a number is mixed with near numbers, words with answers from the same course.
    const known = y => (m[y.id]?.tasks || []).slice(0, 2).map(([, t, a]) => [tidy(t), bare(tidy(a))]).filter(([t, a]) => /\?$/.test(t) && t.split(' ').length > 2 && a.length > 2 && a.length < 60 && !AWAY.test(t) && fair(s, t, a));
    if (!calc) for (const y of before) { if (test.length > 1) break; for (const [t, a] of known(y)) { const x = /\d/.test(a) ? near(a, r) : null; if (x && put(t, a, x)) break } }
    const good = p => (SAYS[lang].test(p.right) || p.right.split(' ').length > 5) && !STEP.test(p.left) && seen.get(FLAT(p.left)) === 1, fit = pool.filter(good);
    let turn = 0;
    for (const y of from) { let of = 0; for (const p of mix(ideas(m[y.id]).filter(good), r)) {
      if (test.length > 3 || of > (y.id === id ? 1 : 0)) break;
      // The table already asks for the names, so the test asks the other way round.
      const kind = y.id === id && table ? 1 : turn % 2;
      if (kind ? put(w.about(p.left), p.right, others(fit, y, x => x.right, p.right)) : put(w.what(stop(p.right)), p.left, others(fit, y, x => x.left, p.left))) { turn++; of++ }
    } }
    if (test.length < 2) test.length = 0;
  }
  if (!test.length) { const x = spare.shift(); if (x) { parts.push({ i: 3, level: '', text: x[0], room: 'lines', n: 2 }); for (const p of parts.slice(1, 3)) if (p.n > 3) p.n--; key.push([w.more, x[1] === w.wordsA || x[1] === w.tellA || VAGUE.test(x[1]) ? `${w.free}: ${x[1]}` : x[1]]) } }
  if (test.length) key.push([w.test, test.map((q, i) => `${i + 1} – ${LET[q.answer]}`).join('; ')]);
  return { id, no: no + 1, topic: l.topic, course: l.course, subject: l.subject, grade: g, term: l.term, goals: l.objective || '', lang, w, parts, test, key };
}
/** Every worksheet of a term. */
export async function sheets(grade, s, term) {
  const c = BOOK[grade].find(x => x.s === s), out = [];
  for (const x of lessonsOf(grade, c)) if (x.term === term) for (const y of x.lessons) { const d = await sheet(y.id); if (d) out.push(d) }
  return out;
}
