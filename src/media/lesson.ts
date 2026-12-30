// Turns a ready lesson or an experiment into an animated video: no extra question to the AI is needed.
import type { Core } from '../../shared/lesson.js';
import { subjectArt } from '../art';
import { t } from '../lang';
import type { Scene } from './film';

const ICON: Record<string, string[]> = { 'Қазақ тілі': ['📖', '✍️'], 'Қазақ әдебиеті': ['📚', '🪶'], 'Орыс тілі': ['📖', '💬'], 'Ағылшын тілі': ['🔤', '💬'], 'Математика': ['🔢', '✏️'], 'Алгебра': ['📈', '✖️'], 'Геометрия': ['📐', '🔺'], 'Информатика': ['💻', '⚙️'], 'Қазақстан тарихы': ['🏹', '📜'], 'Дүниежүзі тарихы': ['🏛️', '📜'], 'География': ['🌍', '🗺️'], 'Биология': ['🌿', '🔬'], 'Химия': ['🧪', '⚗️'], 'Физика': ['⚡', '🧲'], 'Жаратылыстану': ['🌱', '💧'], 'Көркем еңбек': ['🎨', '✂️'] };
export type Film = { title: string; scenes: Scene[] };
/** Ready words end with one full stop, so the voice makes a pause. */
const end = (s: string) => s.trim().replace(/[.;:,]$/, '') + (/[.!?…]$/.test(s.trim().replace(/[;:,]$/, '')) && /[!?…]$/.test(s.trim()) ? '' : '.');
const w = (s: string) => t ? t(s) : s;
/** `c` comes in the language of the site; the words of the presenters are translated here. */
export function filmOf(c: Core, l: { topic: string; subject: string; grade: number }): Film {
  const icons = ICON[l.subject] || ['📘', '✨'], q = c.questions[0], s = (title: string, say: string, show: string[], k: string[] = icons, x: Partial<Scene> = {}): Scene => ({ title: w(title), say, show: show.filter(Boolean), icons: k, ...x });
  return { title: w(l.topic), scenes: [
    s(l.topic, w(`Сәлеметсіздер ме! Мен Айлинмін, қасымда Арман. ${l.grade}-сынып, бүгінгі тақырыбымыз: ${end(w(l.topic))}`), [w(`${l.subject}, ${l.grade}-сынып`), w('Айлин мен Арман бірге түсіндіреді')], icons, { photo: subjectArt(l.subject), who: 'woman' }),
    s('Ойланып көр', c.hook.q, [c.hook.q], ['🤔'], { who: 'man' }),
    s('Жауабы', end(c.hook.a), [c.hook.a], ['💡']),
    ...c.points.map((p, i) => s(p.h, end(p.t) + (p.ex ? ' ' + w(`Мысалы: ${end(p.ex)}`) : ''), [p.ex || p.t], [['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'][i], icons[i % icons.length]])),
    s('Есте сақта', c.terms.slice(0, 3).map(t => `${t[0]} — ${end(t[1])}`).join(' '), c.terms.slice(0, 3).map(t => `${t[0]} — ${t[1]}`), ['📌']),
    ...(q ? [s('Өзіңді тексер', w(`${q.q} Ойланып көр.`), q.options.map((o, i) => `${'ABCD'[i]}) ${o}`), ['🤔'], { kind: 'quiz', ask: q.q }), s('Дұрыс жауабы', `${q.options[q.answer]}. ${q.why ? end(q.why) : ''}`.trim(), [q.options[q.answer], q.why].filter(Boolean), ['✅'], { kind: 'right' })] : []),
    s('Қорытынды', w(`${end(c.exit)} Сау болыңыз!`), [c.exit], ['🎯', '👋'], { kind: 'end' }),
  ] };
}
export const filmOfLab = (name: string, ask: string, tell: [string, string, string][]): Film => ({ title: w(name), scenes: [{ title: w(name), say: w(ask), show: [w(ask)], icons: ['🔬', '❓'] }, ...tell.map(([title, say, icon]) => ({ title, say, show: [say], icons: [icon] })), { title: w('Енді өзің байқап көр'), say: w('Сырғытпаларды жылжытып, тәжірибені өз қолыңмен жаса.'), show: [w('Сырғытпаны жылжыт'), w('Өлшемді жаз'), w('Қорытынды жаса')], icons: ['🧪', '✨'] }] });
