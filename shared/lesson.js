// One ready lesson is one small set of facts, tasks and questions. The plan, the slides, the worksheet and the games all grow from it,
// so they always agree with each other.
import { normalizeGame, normalizeLesson, renderLesson } from './docs.js';

const str = (v, n = 600) => String(v ?? '').replace(/\*\*|\|/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const rows = v => (Array.isArray(v) ? v : []);
/** Checks what the AI wrote. Throws when a part is missing, so that a half-empty lesson is never stored. */
export function normalizeCore(raw) {
  const { questions, pairs } = normalizeGame({ questions: raw?.questions, pairs: raw?.terms });
  const points = rows(raw.points).map(p => ({ h: str(p?.h, 90), t: str(p?.t, 700), ex: str(p?.ex, 400) })).filter(p => p.h && p.t).slice(0, 6);
  const tasks = rows(raw.tasks).map(t => ({ level: ['A', 'B', 'C'].includes(t?.level) ? t.level : 'A', text: str(t?.text, 900), answer: str(t?.answer, 900), steps: rows(t?.steps).map(s => str(s, 200)).filter(Boolean).slice(0, 4) })).filter(t => t.text && t.answer && t.steps.length).slice(0, 6);
  const core = { goals: rows(raw.goals).map(g => str(g, 300)).filter(Boolean).slice(0, 4), hook: { q: str(raw.hook?.q), a: str(raw.hook?.a) }, points, terms: pairs, group: { name: str(raw.group?.name, 80), text: str(raw.group?.text, 900), answer: str(raw.group?.answer, 900) }, tasks, questions: questions.slice(0, 12), values: str(raw.values, 400), home: str(raw.home, 500), exit: str(raw.exit, 300) };
  const empty = [[!core.goals.length, 'goals'], [!core.hook.q || !core.hook.a, 'hook'], [points.length < 3, 'points (кемінде 3)'], [!core.group.text || !core.group.answer, 'group'], [tasks.length < 3, 'tasks (кемінде 3)'], [questions.length < 5, 'questions (кемінде 5)'], [!core.home, 'home'], [!core.exit, 'exit']].filter(x => x[0]).map(x => x[1]);
  if (empty.length) throw Error('Толық емес: ' + empty.join(', '));
  return core;
}
const ABC = 'ABCD', lines = a => a.filter(Boolean).join('\n');
const LEVEL = { A: 'А деңгейі', B: 'В деңгейі', C: 'С деңгейі' };
/** The parts of a lesson with their share of the time; the plan and the board use the same ones. */
export const STAGES = [['Сабақтың басы', 5], ['Жаңа білім', 13], ['Топтық жұмыс', 8], ['Жеке жұмыс', 9], ['Білімді тексеру', 5], ['Сабақтың соңы', 5]];

/** Minutes at the end of the lesson kept for the homework, a row of its own in the plan. */
const HOME = 2;
/** ҚМЖ in the form of order №130. */
export function planOf(c, o) {
  const min = Object.fromEntries(STAGES), quiz = c.questions.slice(0, 5);
  const stages = [
    { name: 'Сабақтың басы. Қызығушылықты ояту', minutes: min['Сабақтың басы'], teacher: lines(['Амандасады, оқушыларды түгендейді, сабақ мақсатымен таныстырады.', '«Миға шабуыл» әдісі. Сұрақ қояды:', c.hook.q]), student: lines(['Өз болжамын айтады, бір-бірін толықтырады.', 'Күтілетін жауап: ' + c.hook.a]), assessment: 'Ауызша кері байланыс, мадақтау', resources: 'Тақта, презентация' },
    { name: 'Сабақтың ортасы. Жаңа білім', minutes: min['Жаңа білім'], teacher: lines(['Жаңа тақырыпты слайдпен түсіндіреді:', ...c.points.map((p, i) => `${i + 1}) ${p.h}. ${p.t}${p.ex ? ' Мысал: ' + p.ex : ''}`)]), student: lines(['Тыңдайды, сұрақ қояды, негізгі ұғымдарды дәптерге жазады:', ...c.terms.slice(0, 6).map(t => `${t[0]} – ${t[1]}`)]), assessment: lines(['«Бас бармақ» әдісі: түсінгенін белгімен көрсетеді', 'Дескриптор: негізгі ұғымды өз сөзімен түсіндіреді – 1 балл']), resources: 'Презентация, оқулық, дәптер' },
    { name: `Сабақтың ортасы. Топтық жұмыс${c.group.name ? ` «${c.group.name.replace(/[«»"]/g, '')}»` : ''}`, minutes: min['Топтық жұмыс'], teacher: lines(['Сыныпты топқа бөледі, тапсырма береді:', c.group.text]), student: lines(['Топта талқылайды, жауабын қорғайды.', 'Күтілетін жауап: ' + c.group.answer]), assessment: lines(['Топтар бірін-бірі бағалайды («Екі жұлдыз, бір тілек»)', 'Дескриптор: тапсырманы толық орындайды – 1 балл', 'жауабын дәлелдейді – 1 балл']), resources: 'Топтық тапсырма парағы, қағаз, маркер' },
    { name: 'Сабақтың ортасы. Жеке жұмыс', minutes: min['Жеке жұмыс'], teacher: lines(['Саралау: деңгейлік тапсырмалар береді, қиналған оқушыға бағыттаушы сұрақ қояды.', ...c.tasks.map((t, i) => `${i + 1}-тапсырма (${LEVEL[t.level]}). ${t.text}`)]), student: lines(['Тапсырманы жеке орындайды.', ...c.tasks.map((t, i) => `${i + 1}) ${t.answer}`)]), assessment: lines(['Дескриптор:', ...c.tasks.flatMap((t, i) => t.steps.map(s => `${i + 1}-тапсырма: ${s} – 1 балл`))]), resources: 'Жұмыс парағы' },
    { name: 'Сабақтың ортасы. Білімді тексеру', minutes: min['Білімді тексеру'], teacher: lines(['Тақтада тест сұрақтарын көрсетеді:', ...quiz.map((q, i) => `${i + 1}. ${q.q} ${q.options.map((x, k) => `${ABC[k]}) ${x}`).join('; ')}`)]), student: lines(['Телефоннан не қағаздан жауап береді.', 'Дұрыс жауаптар: ' + quiz.map((q, i) => `${i + 1}–${ABC[q.answer]}`).join(', ')]), assessment: 'Әр дұрыс жауап – 1 балл. Өзін-өзі тексеру', resources: 'Тақта, тест' },
    { name: 'Сабақтың соңы. Рефлексия', minutes: min['Сабақтың соңы'] - HOME, teacher: lines(['Сабақты қорытындылайды, сұрақ қояды:', c.exit]), student: 'Шығу парағына жауабын жазады.', assessment: 'Кері байланыс: «Түсіндім / сұрағым бар / көмек керек»', resources: 'Стикер' },
    { name: 'Үй тапсырмасы', minutes: HOME, teacher: lines([c.home, 'Қалай орындау керегін түсіндіреді.']), student: 'Күнделікке жазады, түсінбегенін сұрайды.', assessment: 'Келесі сабақтың басында тексеріледі', resources: 'Оқулық, күнделік' },
  ];
  return renderLesson(normalizeLesson({ goals: c.goals, values: c.values || 'Білімге құштарлық, жауапкершілік, өзара құрмет', stages }, o.minutes || 45), { lang: 'kk', ...o });
}
/** ҚМЖ form of any lesson without AI: topic, section and goals from the programme, usual methods; the teacher writes the tasks in. */
export function blankPlan(o) {
  const min = Object.fromEntries(STAGES), gap = '____________________________', goals = String(o.objective || '').split('\n').map(x => x.replace(/^[\d.]+\s+/, '').trim()).filter(Boolean).slice(0, 5);
  const stages = [
    { name: 'Сабақтың басы. Қызығушылықты ояту', minutes: min['Сабақтың басы'], teacher: lines(['Амандасады, түгендейді, сабақ мақсатымен таныстырады.', '«Миға шабуыл» сұрағы:', gap]), student: 'Болжамын айтады, бір-бірін толықтырады.', assessment: 'Ауызша кері байланыс', resources: 'Тақта' },
    { name: 'Сабақтың ортасы. Жаңа білім', minutes: min['Жаңа білім'], teacher: lines([`«${o.topic}» тақырыбын түсіндіреді. Негізгі ұғымдар:`, gap, gap]), student: 'Тыңдайды, сұрақ қояды, ұғымдарды дәптерге жазады.', assessment: lines(['«Бас бармақ» әдісі', 'Дескриптор: негізгі ұғымды өз сөзімен түсіндіреді – 1 балл']), resources: lines(['Оқулық, ____-бет', 'дәптер']) },
    { name: 'Сабақтың ортасы. Топтық жұмыс', minutes: min['Топтық жұмыс'], teacher: lines(['Топқа бөледі, тапсырма береді:', gap, gap]), student: 'Топта талқылап, жауабын қорғайды.', assessment: lines(['«Екі жұлдыз, бір тілек»', 'Дескриптор: ' + gap + ' – 1 балл']), resources: 'Қағаз, маркер' },
    { name: 'Сабақтың ортасы. Жеке жұмыс', minutes: min['Жеке жұмыс'], teacher: lines(['Саралау: деңгейлік тапсырмалар.', '1-тапсырма (жеңіл): ' + gap, '2-тапсырма (орта): ' + gap, '3-тапсырма (күрделі): ' + gap]), student: 'Тапсырманы жеке орындайды.', assessment: lines(['Дескриптор: ' + gap + ' – 1 балл', gap + ' – 1 балл']), resources: 'Оқулық, дәптер' },
    { name: 'Сабақтың ортасы. Білімді тексеру', minutes: min['Білімді тексеру'], teacher: lines(['Қысқа сұрақтар қояды:', gap]), student: 'Жауап береді, өзін-өзі тексереді.', assessment: 'Әр дұрыс жауап – 1 балл', resources: 'Тақта' },
    { name: 'Сабақтың соңы. Рефлексия', minutes: min['Сабақтың соңы'] - HOME, teacher: 'Қорытындылайды, кері байланыс алады.', student: 'Не түсінгенін, не қиын болғанын айтады.', assessment: '«Түсіндім / сұрағым бар / көмек керек»', resources: 'Стикер' },
    { name: 'Үй тапсырмасы', minutes: HOME, teacher: lines(['Оқулық, ____-бет, №____ тапсырма', gap]), student: 'Күнделікке жазады, түсінбегенін сұрайды.', assessment: 'Келесі сабақтың басында тексеріледі', resources: 'Оқулық, күнделік' },
  ];
  return renderLesson(normalizeLesson({ goals: goals.length ? goals : [gap], values: 'Білімге құштарлық, жауапкершілік, өзара құрмет', stages }, 45), { lang: 'kk', ...o });
}
/** The same order every time, but not the order of the answers. */
const mixed = (n, seed) => { const a = Array.from({ length: n }, (_, i) => i); let h = seed + 3; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) & 0x7fffffff; const j = h % (i + 1);[a[i], a[j]] = [a[j], a[i]] } return a.every((x, i) => x === i) ? a.reverse() : a };
export function sheetOf(c, o) {
  const terms = c.terms.slice(0, 6), at = mixed(terms.length, o.topic.length), quiz = c.questions.slice(-5), max = terms.length + c.tasks.reduce((s, t) => s + t.steps.length, 0) + quiz.length, line = '_'.repeat(64);
  return ['# Жұмыс парағы', '', `**${o.topic}**`, '', `${o.subject}, ${o.grade}-сынып`, '', 'Аты-жөні: ______________________  Күні: __________', '',
    `## 1. Сәйкестендіріңіз [${terms.length}]`, '', '| Ұғым | Жауабы | Анықтамасы |', '| --- | --- | --- |', ...terms.map((t, i) => `| ${i + 1}. ${t[0]} | ____ | ${ABC[i] || 'EFGH'[i - 4]}) ${terms[at[i]][1]} |`), '',
    '## 2. Тапсырмаларды орындаңыз', '', ...c.tasks.flatMap((t, i) => [`**${i + 1}-тапсырма** (${LEVEL[t.level]}) [${t.steps.length}]`, '', ...t.text.split('\n').filter(Boolean).flatMap(x => [x, '']), line, '', line, '', line, '']),
    `## 3. Дұрыс жауапты таңдаңыз [${quiz.length}]`, '', ...quiz.flatMap((q, i) => [`**${i + 1}.** ${q.q}`, '', q.options.map((x, k) => `${ABC[k]}) ${x}`).join('    '), '']),
    `Барлығы: ____ / ${max}`, '', '## Жауап кілті (мұғалімге)', '', '| Тапсырма | Дұрыс жауап |', '| --- | --- |', `| Сәйкестендіру | ${terms.map((_, i) => `${i + 1}–${'ABCDEFGH'[at.indexOf(i)]}`).join(', ')} |`,
    ...c.tasks.map((t, i) => `| ${i + 1}-тапсырма | ${t.answer.replace(/\n+/g, '<br>')}<br>Дескриптор: ${t.steps.join('; ')} |`), `| Тест | ${quiz.map((q, i) => `${i + 1}–${ABC[q.answer]}`).join(', ')} |`].join('\n');
}
/** Slides for the board, for the preview and for PowerPoint. `answer` stays hidden until the teacher opens it. */
export function slidesOf(c, o) {
  const s = (stage, kind, title, x = {}) => ({ stage, kind, title, ...x });
  return [
    s(0, 'title', o.topic, { text: `${o.subject}, ${o.grade}-сынып`, sub: o.section || '' }),
    s(0, 'hook', 'Ойланып көрейік', { text: c.hook.q, answer: c.hook.a }),
    ...c.points.map(p => s(1, 'point', p.h, { text: p.t, ex: p.ex })),
    s(1, 'terms', 'Негізгі ұғымдар', { terms: c.terms.slice(0, 6) }),
    s(2, 'group', c.group.name || 'Топтық жұмыс', { text: c.group.text, answer: c.group.answer }),
    ...c.tasks.map((t, i) => s(3, 'task', `${i + 1}-тапсырма`, { text: t.text, answer: t.answer, level: LEVEL[t.level] })),
    ...c.questions.slice(0, 5).map((q, i) => s(4, 'quiz', `${i + 1}-сұрақ`, { q })),
    s(5, 'exit', 'Қорытынды', { text: c.exit, home: c.home }),
  ];
}
export const gameOf = (c, o) => ({ title: o.topic.slice(0, 200), subject: o.subject, questions: c.questions, pairs: c.terms });
