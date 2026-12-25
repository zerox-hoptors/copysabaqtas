import { art, subjectArt } from '../art';
import { ART3D, MODES } from '../games/list';
import { useMemo, useState } from 'react';
import { Play, Trash2 } from 'lucide-react';
import { call, date, GAME, useApp, useLoad, type Material } from '../api';
import { link, toolOf } from '../media/kinds';
import lensPic from '../assets/lab/ohm.webp';
import { GRADES } from '../../shared/price.js';
import questArt from '../assets/quest.webp';
import { Chips, More, Note, plain, Spin, Subjects } from '../ui';
import { Finder } from './Tools2';

export function Rows({ list, remove, author, play }: { list: Material[]; play?: (m: Material) => void; remove?: (m: Material) => void; author?: boolean }) {
  return <ul className="rows">{list.map(m => <li key={m.id}><img className="thumb" src={subjectArt(m.subject)} alt="" loading="lazy" width="64" height="48" /><a href={link(m)}><b className={'tag ' + (m.kind === GAME ? 'g' : ['БЖБ', 'ТЖБ', 'Аралық бағалау'].includes(m.kind) ? 'a' : toolOf(m.kind) ? 'v' : '')}>{m.kind === GAME ? 'Ойын' : m.kind}</b><span className="t">{m.title}</span><small>{m.subject}, {m.grade}-сынып. {author && m.author ? m.author + ', ' : ''}{date(m.created)}{!author && m.published === 1 && '. Кітапханада'}{!author && m.published === 2 && '. Әкімшінің тексеруінде'}</small></a>{play && <button className="btn plain sm" onClick={() => play(m)}><Play size={16} />Ойнау</button>}{remove && <button className="icon" aria-label={`Өшіру: ${m.title}`} onClick={() => remove(m)}><Trash2 size={18} /></button>}</li>)}</ul>;
}
const START: [string, string, string, string, string?][] = [['Дайын сабақтар', 'Презентация, ҚМЖ, тест, бейне', 'lessons', 'pic', art('books')], ['3D зертхана', 'Тәжірибе, өлшеу, есеп', 'labs', 'pic', lensPic], ['ҰБТ сынағы', '120 тапсырма, 140 балл', 'ubt', 'pic', art('exam')], ['Олимпиада', '1–11-сынып жинақтары', 'olymp', 'pic', subjectArt('Математика')],
  ['ҚМЖ', '№130 бұйрық нысаны', 'studio/ҚМЖ', 'pic', art('plan')], ['БЖБ', 'Бөлім бойынша, 7–20 балл', 'studio/БЖБ', 'pic', art('test')], ['Презентация', 'Слайдтар, PowerPoint', 'studio/Презентация', 'pic', art('pres')],
  ['Ойындар', `${MODES.length} ойын, тақтада ойналады`, 'games', 'pic', ART3D.race], ['Тірі жарыс', 'Оқушылар телефоннан кіреді', 'games/live', 'pic', ART3D.space], ['3D квест', 'Топтар бөлмеден қашып шығады', 'games/quest', 'pic', questArt], ['Барлық құрал', 'Комикс, бейнедәріс, КТЖ, 3D модель', 'ai', 'pic', art('robot')],
  ['ЖИ көмекші', 'Сұрағыңызға бірден жауап', 'chat', 'pic', subjectArt('Информатика')]];
const drop = async (m: Material, done: () => void, toast: (s: string, bad?: boolean) => void) => { if (!confirm(`«${m.title}» өшірілсін бе? Қайтару мүмкін емес.`)) return; try { await call('DELETE', 'materials', { id: m.id }); toast('Материал өшірілді'); done() } catch (e) { toast((e as Error).message, true) } };
export function Dashboard() {
  const { user, status, toast } = useApp(), { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), list = data?.materials || [];
  return <><h1>Қайырлы күн, {user!.name}!</h1>
    <div className="gradebar" role="group" aria-label="Сынып сабақтары"><span>Сабақтар:</span>{GRADES.map(g => <a key={g} href={'#/lessons/' + g} aria-label={`${g}-сынып сабақтары`}>{g}</a>)}</div>
    <Finder materials={list}>
      <div className="quick">{START.map(([n, about, to, c, pic]) => <a key={n} href={'#/' + to} className={c}><img src={pic} alt="" width="800" height="600" /><b>{n}</b><span>{about}</span></a>)}</div>
      {!status.ai && <Note>ЖИ әлі қосылмаған. Бос үлгіні өзіңіз толтыра аласыз, ал ЖИ үшін {user!.role === 'admin' ? 'серверге GEMINI_API_KEY не OPENAI_API_KEY енгізіңіз.' : 'әкімшіге хабарласыңыз.'}</Note>}
      <div className="head"><h2>Соңғы материалдар</h2>{list.length > 5 && <a className="btn plain" href="#/mine">Бәрін көру ({list.length})</a>}</div>
      {error ? <Note bad>{error}</Note> : !data ? <Spin /> : <div className="latest">{list.length ? <Rows list={list.slice(0, 5)} remove={m => drop(m, reload, toast)} /> : <p className="empty">Мұнда өзіңіз жасаған жоспарлар мен ойындар тұрады. Алғашқысын жоғарыдан бастаңыз.</p>}</div>}
    </Finder></>;
}
/** Everything the teacher has made, by kind. */
export function MinePage() {
  const { toast } = useApp(), { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), [q, setQ] = useState(''), [k, setK] = useState(''), all = data?.materials || [];
  const kinds = useMemo(() => { const n = new Map<string, number>(); for (const m of all) n.set(m.kind, (n.get(m.kind) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1]) }, [data]), now = kinds.some(x => x[0] === k) ? k : '';
  const list = all.filter(m => (!now || m.kind === now) && plain(m.title + ' ' + m.subject + ' ' + m.kind).includes(plain(q)));
  return <><div className="head"><h1>Материалдарым</h1>{all.length > 0 && <input type="search" placeholder="Іздеу" aria-label="Материал іздеу" value={q} onChange={e => setQ(e.target.value)} />}</div>
    {kinds.length > 1 && <Chips label="Материал түрі" value={now} set={setK} items={[['', 'Бәрі', all.length], ...kinds.map(([n, c]) => [n, n === GAME ? 'Ойын' : n, c] as const)]} />}
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <More key={now + q} list={list} n={20}>{part => <Rows list={part} remove={m => drop(m, reload, toast)} />}</More> : <p className="empty">{all.length ? 'Ештеңе табылмады. Басқа сөзбен іздеп көріңіз.' : 'Әзірге бос. Басты беттен алғашқы материалыңызды жасаңыз.'}</p>}</>;
}
export function LibraryPage() {
  const { data, error } = useLoad<{ materials: Material[] }>('materials?scope=library'), [q, setQ] = useState(''), [s, setS] = useState(''), [k, setK] = useState('');
  const kinds = useMemo(() => [...new Set(data?.materials.map(m => m.kind))], [data]);
  const list = (data?.materials || []).filter(m => (!s || m.subject === s) && (!k || m.kind === k) && plain(m.title).includes(plain(q)));
  return <><div className="cover"><div><h1>Кітапхана</h1><p>Әріптестер бөліскен, әкімші тексерген материалдар. Ашып, көшірмесін өзіңізге сақтай аласыз.</p></div><img src={art('books')} alt="" width="800" height="600" /></div>
    <div className="filters"><input type="search" placeholder="Тақырып бойынша іздеу" aria-label="Іздеу" value={q} onChange={e => setQ(e.target.value)} /><Subjects value={s} set={setS} all="Барлық пән" /><select aria-label="Түрі" value={k} onChange={e => setK(e.target.value)}><option value="">Барлық түрі</option>{kinds.map(x => <option key={x}>{x}</option>)}</select></div>
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <More key={q + s + k} list={list} n={20}>{part => <Rows list={part} author />}</More> : <p className="empty">{data.materials.length ? 'Сүзгіге сай материал жоқ.' : 'Кітапхана әзірге бос. Өз материалыңызды ашып, «Кітапханаға ұсыну» түймесін басыңыз.'}</p>}</>;
}
