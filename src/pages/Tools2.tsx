import { useState } from 'react';
import { BarChart3, BookOpen, BookText, Box, CalendarDays, ClipboardCheck, FileText, FlaskConical, Globe, Image, Languages, Map, Lightbulb, Mic, Microscope, Music, Newspaper, NotebookPen, PanelsTopLeft, Presentation, School, Scroll, Sparkles, Star, Stamp, Users, Video, Youtube, Bot, DoorOpen, Gamepad2, ImagePlus, Library, QrCode, Radio, Search, TimerReset } from 'lucide-react';
import { useApp, type Material } from '../api';
import { MODES } from '../games/list';
import { link } from '../media/kinds';
import { Chips, Note, plain } from '../ui';

const doc = (k: string) => 'studio/' + encodeURIComponent(k);
/** Everything a teacher can open: name, what it gives, address, icon and other words people search by. */
export const GROUPS: [string, [string, string, string, typeof Box, string?][]][] = [
  ['Сыныппен ойнау', [['Ойындар', `${MODES.length} ойын, тақтада не үйде`, 'games', Gamepad2], ['Тірі жарыс', 'Оқушы телефонынан QR-мен кіреді', 'games/live', Radio, 'kahoot кахут викторина тест'], ['3D квест', 'Топтар 4 бөлмеден қашып шығады', 'games/quest', DoorOpen, 'қамау escape'], ['Қазақстан картасы', '3D карта: 20 өңірге саяхат', 'games/play/map', Map, 'география облыс тарих'], ['ЖИ-мен ойын құрау', 'Тақырыптан сұрақ шығарады', 'games/ai', Sparkles, 'сұрақ тест'], ['Сынып құралдары', 'Таймер, жеребе, топқа бөлу', 'tools', TimerReset, 'сағат ұпай'], ['QR код жасау', 'Сілтемені QR-ға айналдырады', 'qr', QrCode, 'кьюар ссылка']]],
  ['Сабақ жоспары', [['ҚМЖ', '№130 бұйрық нысаны', doc('ҚМЖ'), FileText], ['Бөлім бойынша ҚМЖ топтамасы', 'Бүкіл бөлім бір батырмамен', 'pack', BookText], ['КТЖ, жылдық жоспар', 'Күндері мен сағаты есептелген', 'year', CalendarDays], ['Дайын ашық сабақ', 'Жоспар, слайд, ойын, плакат бірге', 'open', Star], ['Зертханалық жұмыс', 'Барысы, кестесі, қорытындысы', doc('Зертханалық жұмыс'), Microscope], ['Жұмыс парақтары', 'Тапсырма мен жауап кілті', doc('Жұмыс парағы'), NotebookPen]]],
  ['Бағалау', [['БЖБ', 'Бөлім бойынша, 7–20 балл', doc('БЖБ'), ClipboardCheck], ['ТЖБ', 'Тоқсандық, 25 не 30 балл', doc('ТЖБ'), ClipboardCheck], ['Аралық бағалау', '2–4-сынып', doc('Аралық бағалау'), ClipboardCheck], ['ҰБТ тесті', 'Бір, бірнеше жауап, сәйкестендіру', doc('ҰБТ тесті'), School], ['Оқу сауаттылығы', 'Мәтін және сұрақтар', doc('Оқу сауаттылығы'), Languages]]],
  ['Көрнекі және медиа', [['Презентация', 'Мәтіндік слайдтар, PowerPoint', doc('Презентация'), Presentation], ['Шығармашылық презентация', 'Суретті, викториналы', 'make/show', PanelsTopLeft], ['Комикс, сторибук', 'Оқиғасы мен суреттері', 'make/story', BookOpen], ['Көрнекілік', 'Қабырғаға ілетін плакат', 'make/visual', Image], ['2D бейнедәріс', 'Анимация, дауыс, видео файл', 'make/video', Video], ['Ән мен бейне', 'Әуені бар караоке клип', 'make/music', Music], ['Видео бойынша конспект', 'YouTube сілтемесінен', 'summary', Youtube], ['3D модель, AR', '10 дайын модель және ЖИ', 'make/model', Box], ['Виртуалды зертхана', 'Интерактив тәжірибе', 'make/lab', FlaskConical], ['Сабақ сайты', 'Түсіндірме, тапсырма, тест', 'make/site', Globe]]],
  ['Тәрбие және ата-ана', [['Сынып сағаты', 'Толық сценарий', doc('Сынып сағаты'), Users], ['Ата-аналар мен сынып жиналысы', 'Күн тәртібі, сөз, хаттама', doc('Ата-аналар жиналысы'), Users]]],
  ['Педагогтің өз жұмысы', [['Іс қағаздары', 'Мінездеме, хаттама, өтініш', doc('Іс қағазы'), Stamp], ['Семинар, тренинг', 'Бағдарлама мен жаттығулар', doc('Семинар, тренинг'), Mic], ['Педагогикалық идея', 'Мәні, қадамдары, нәтижесі', doc('Педагогикалық идея'), Lightbulb], ['Ғылыми жоба', 'Өзектілігінен қорытындысына дейін', doc('Ғылыми жоба'), BarChart3], ['Мақала', 'Журналға, сайтқа', doc('Мақала'), Newspaper], ['Баяндама', 'Педкеңес пен конференцияға', doc('Баяндама'), Scroll]]],
  ['Басқа', [['ЖИ көмекші', 'Кез келген сұраққа жауап', 'chat', Bot, 'чат gpt'], ['Фото', 'Сабаққа керек суреттер', 'photos', ImagePlus, 'сурет'], ['Кітапхана', 'Әріптестердің материалдары', 'library', Library]]],
];
type Item = (typeof GROUPS)[number][1][number];
const hit = (x: Item, q: string) => plain(x.slice(0, 2).join(' ') + ' ' + (x[4] || '')).includes(q);
const Cards = ({ list }: { list: Item[] }) => <ul>{list.map(([n, about, to, I]) => <li key={to}><a href={'#/' + to}><I size={24} /><b>{n}</b><span>{about}</span></a></li>)}</ul>;
export function AiTools() {
  const { status } = useApp(), [q, setQ] = useState(''), [g, setG] = useState(''), key = plain(q), list = GROUPS.filter(x => !g || key || x[0] === g).map(([n, t]) => [n, t.filter(x => hit(x, key))] as const).filter(x => x[1].length);
  return <><div className="head"><h1>Барлық құрал</h1><input type="search" placeholder="Құрал іздеу" aria-label="Құрал іздеу" value={q} onChange={e => setQ(e.target.value)} /></div>
    <Chips label="Құрал бөлімі" value={key ? '' : g} set={v => { setG(v); setQ('') }} items={[['', 'Бәрі'], ...GROUPS.map(([n, t]) => [n, n, t.length] as const)]} />
    {!status.ai && <Note>ЖИ кілті қосылмаған. Ойындар, дайын 3D модельдер мен бос үлгілер кілтсіз де ашылады.</Note>}
    {list.map(([n, t]) => <section key={n} className="cat"><h2>{n}</h2><Cards list={t} /></section>)}{!list.length && <p className="empty">Мұндай құрал табылмады. Басқа сөзбен іздеп көріңіз.</p>}</>;
}
/** One search over tools, games and the teacher's own materials. */
export function Finder({ materials, children }: { materials: Material[]; children: React.ReactNode }) {
  const [q, setQ] = useState(''), key = plain(q);
  const tools = GROUPS.flatMap(x => x[1]).filter(x => hit(x, key)), games = MODES.filter(m => plain(m.name + ' ' + m.text).includes(key)), mine = materials.filter(m => plain(m.title + ' ' + m.kind + ' ' + m.subject).includes(key)).slice(0, 8);
  return <><label className="finder"><Search size={22} aria-hidden="true" /><input type="search" value={q} placeholder="Не керек? Мысалы: БЖБ, квест, комикс" aria-label="Сайттан іздеу" onChange={e => setQ(e.target.value)} /></label>
    {!key ? children : <div className="found">{tools.length > 0 && <section className="cat"><h2>Құралдар</h2><Cards list={tools} /></section>}{games.length > 0 && <section className="cat"><h2>Ойындар</h2><Cards list={games.slice(0, 12).map(m => [m.name, m.text, 'games/play/' + m.id, Gamepad2] as Item)} /></section>}{mine.length > 0 && <section className="cat"><h2>Менің материалдарым</h2><Cards list={mine.map(m => [m.title, m.kind + ', ' + m.grade + '-сынып', link(m).slice(2), FileText] as Item)} /></section>}{!tools.length && !games.length && !mine.length && <p className="empty">Ештеңе табылмады. Басқа сөзбен іздеп көріңіз.</p>}</div>}</>;
}
