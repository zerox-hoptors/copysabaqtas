import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { Box, Camera, Copy, Download, FileDown, Images, Loader2, Maximize, Mic, Pause, Pencil, Play, Presentation, Printer, RefreshCw, Share2, Sparkles, Video, X } from 'lucide-react';
import { call, go, shrink, SUBJECTS, useApp, useLoad, type Material } from '../api';
import { photoUrl, save as download } from '../export';
import { sheetHtml, savePptxShow } from '../media/files';
import { decode, draw, play, timing, toWav, tune, videoType, type Reel, type Scene } from '../media/film';
import { TOOLS, type Tool } from '../media/kinds';
import { atom, ELEMENTS, LIBRARY, type Model, type Part } from '../media/models';
import { steady } from '../media/steady';
import type { Viewer } from '../media/viewer';
import { Field, Grades, Modal, Note, Spin, Subjects, Writing } from '../ui';

type Panel = { image: string; caption: string; lines: { who: string; text: string }[]; photo?: string };
type Story = { title: string; style: 'comic' | 'book'; hero: string; panels: Panel[]; moral: string; questions: string[] };
export type Slide = { type: string; title: string; text: string; points: string[]; note: string; image: string; photo?: string; big?: string; left?: { title: string; points: string[] }; right?: { title: string; points: string[] }; options?: string[]; answer?: number };
export type Show = { title: string; theme: string; slides: Slide[] };
type Visual = { title: string; lead: string; blocks: { icon: string; title: string; text: string }[]; rule: string; example: string; fact: string; image: string; theme: string; photo?: string };
type Film = { title: string; scenes: (Scene & { image: string })[] };
type Song = { title: string; style: string; parts: { name: string; lines: string[] }[]; melody: number[]; tempo: number; prompt: string; icons: string[]; photo?: string };
type Page = { title: string; html: string };
type Data = Story | Show | Visual | Film | Song | Model | Page;
const THEMES = [['anar', 'Анар'], ['kok', 'Көк аспан'], ['orman', 'Орман'], ['kesh', 'Түнгі']];
const INFO: Record<Tool, { h: string; p: string; count?: [string, number[], number]; style?: [string, string[][]]; paint?: string }> = {
  story: { h: 'Комикс пен сторибук', p: 'ЖИ оқиғаны жазады, әр кадрдың суретін салады. Дайын кітапты басып шығарасыз не HTML қылып жүктейсіз.', count: ['Кадр саны', [4, 6, 8], 6], style: ['Түрі', [['comic', 'Комикс'], ['book', 'Сторибук (ертегі кітап)']]], paint: 'cartoon' },
  show: { h: 'Шығармашылық презентация', p: 'Әр слайды әртүрлі: салыстыру, қадамдар, таңғалдыратын дерек, викторина. PowerPoint қылып жүктейсіз не осы жерден көрсетесіз.', count: ['Слайд саны', [6, 8, 10, 12], 8], style: ['Безендіруі', THEMES], paint: 'illustration' },
  visual: { h: 'Көрнекілік', p: 'Сынып қабырғасына ілетін плакат: басты ұғымдар, ереже, мысал. A3 не A4 қағазға басылады.', count: ['Блок саны', [4, 6, 8], 6], style: ['Безендіруі', THEMES], paint: 'illustration' },
  video: { h: '2D бейнедәріс', p: 'ЖИ сценарий жазады, сайт оны анимация қылып ойнатады. Дауысын қосып, видео файл қылып жүктейсіз.', count: ['Көрініс саны', [4, 6, 8], 6], paint: 'illustration' },
  music: { h: 'Ән мен бейнеклип', p: 'ЖИ тақырып бойынша ән мәтіні мен әуенін шығарады. Ән мен клипті файл қылып жүктейсіз.', style: ['Стилі', [['көңілді балалар әні', 'Балалар әні'], ['ырғақты рэп', 'Рэп'], ['домбыраға арналған халық әні үлгісі', 'Халық әні үлгісі'], ['марш, салтанатты', 'Марш'], ['баяу лирикалық ән', 'Лирикалық']]], paint: 'cartoon' },
  model: { h: '3D модель және AR', p: 'Модельді айналдырып, бөліктерін басып көресіз. Телефонда сынып үстеліне «қойып» көруге болады.' },
  lab: { h: 'Виртуалды зертхана', p: 'ЖИ шамаларын өзгертуге болатын тәжірибе жасайды. Оқушыға QR арқылы жібересіз.' },
  site: { h: 'Сабақ сайты', p: 'Түсіндірмесі, интерактив тапсырмасы мен тесті бар бір беттік сайт. Сілтемемен не HTML файлмен бересіз.' },
};
/** Material that has just been written and still waits for its pictures. */
const fresh = new Set<string>();
const useWait = (on: boolean) => { const [s, set] = useState(0); useEffect(() => { if (!on) return; set(0); const t = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(t) }, [on]); return s };

export function Make({ tool, id }: { tool: Tool; id?: string }) {
  if (!INFO[tool]) return <Note bad>Мұндай құрал жоқ.</Note>;
  return id ? <Result key={id} tool={tool} id={id} /> : <Create key={tool} tool={tool} />;
}
function Create({ tool }: { tool: Tool }) {
  const { user, status, toast } = useApp(), info = INFO[tool], [f, setF] = useState(() => { const o = { subject: SUBJECTS.includes(user!.subject) ? user!.subject : SUBJECTS[0], grade: 5, language: 'kk', topic: '', objective: '', goal: '', notes: '', source: '' }; try { Object.assign(o, JSON.parse(sessionStorage.getItem('make') || '{}')) } catch { /* start fresh */ } return { ...o, count: info.count?.[2] || 0, style: info.style?.[1][0][0] || '' } });
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), sec = useWait(busy), put = (x: Partial<typeof f>) => setF(o => ({ ...o, ...x }));
  useEffect(() => { const { subject, grade, language, topic, objective, goal } = f; sessionStorage.setItem('make', JSON.stringify({ subject, grade, language, topic, objective, goal })) }, [f]);
  const store = async (data: Data, title: string) => { const r = await call<{ id: string }>('POST', 'materials', { title: title.slice(0, 200), subject: f.subject, grade: f.grade, kind: TOOLS[tool], content: JSON.stringify(data) }); return r.id };
  const run = async (e: FormEvent) => {
    e.preventDefault(); if (!f.topic.trim()) return setError('Тақырыпты жазыңыз.');
    setBusy(true); setError('');
    try { const r = await call<{ data: Data }>('POST', 'make', { ...f, tool }), id = await store(r.data, r.data.title || f.topic); fresh.add(id); go(`make/${tool}/${id}`) } catch (x) { setError((x as Error).message); setBusy(false) }
  };
  return <><a className="back" href="#/ai">ЖИ құралдар</a><h1>{info.h}</h1><p className="sub">{info.p}</p>
    <form className="form" onSubmit={run}><div className="full"><Field label="Тақырып"><input maxLength={500} autoFocus value={f.topic} placeholder="Мысалы: Су айналымы" onChange={e => put({ topic: e.target.value })} /></Field></div>
      <Field label="Пән"><Subjects value={f.subject} set={subject => put({ subject })} /></Field><Field label="Сынып"><Grades value={f.grade} set={grade => put({ grade })} /></Field><Field label="Тілі"><select value={f.language} onChange={e => put({ language: e.target.value })}><option value="kk">Қазақша</option><option value="ru">Орысша</option><option value="en">Ағылшынша</option></select></Field>
      {info.style && <Field label={info.style[0]}><select value={f.style} onChange={e => put({ style: e.target.value })}>{info.style[1].map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Field>}{info.count && <Field label={info.count[0]}><select value={f.count} onChange={e => put({ count: +e.target.value })}>{info.count[1].map(x => <option key={x}>{x}</option>)}</select></Field>}
      <div className="full"><Field label="Оқу мақсаты мен сабақ мақсаты"><textarea rows={2} maxLength={1500} value={f.objective} onChange={e => put({ objective: e.target.value })} /></Field></div>
      <details className="full"><summary>Қосымша: сабақ мәтіні мен тілек</summary><Field label="Сабақ мәтіні" hint="Қойсаңыз, ЖИ соған сүйенеді."><textarea rows={4} maxLength={15000} value={f.source} onChange={e => put({ source: e.target.value })} /></Field><Field label="Қосымша тілек"><textarea rows={2} maxLength={1000} value={f.notes} onChange={e => put({ notes: e.target.value })} /></Field></details>
      {error && <Note bad>{error}</Note>}<div className="row full"><button className="btn" disabled={busy || !status.ai}>{busy ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy ? `Дайындалуда… ${sec} с` : 'ЖИ-мен жасау'}</button>{!status.ai && <span>ЖИ кілті қосылмаған.</span>}</div><Writing busy={busy} /></form>
    {tool === 'model' && <><h2 className="libh">Дайын модельдер</h2><p className="sub">ЖИ-сіз бірден ашылады.</p><ul className="lib">{LIBRARY.map(m => <li key={m.id}><button onClick={async () => { try { const x = m.make(); go('make/model/' + await store(x, x.title)) } catch (e) { toast((e as Error).message, true) } }}><Box size={22} />{m.name}</button></li>)}</ul></>}</>;
}

// ---------- One result: loading, saving, pictures, editing ----------
const LABEL: Record<string, string> = { title: 'Атауы', caption: 'Автор сөзі', who: 'Кейіпкер', text: 'Мәтіні', moral: 'Қорытынды ой', questions: 'Сұрақтар', lead: 'Мәні', rule: 'Ереже', example: 'Мысал', fact: 'Дерек', facts: 'Деректер', say: 'Диктор мәтіні', show: 'Экрандағы тезис', points: 'Тармақтар', note: 'Ескертпе', options: 'Нұсқалар', big: 'Басты сан не сөз', lines: 'Жолдар', name: 'Атауы', about: 'Сипаттамасы', left: 'Сол жағы', right: 'Оң жағы' }, HIDE = ['image', 'photo', 'hero', 'style', 'theme', 'type', 'icon', 'icons', 'prompt', 'shape', 'color', 'melody'];
function Fields({ v, set, k }: { v: unknown; set: (x: unknown) => void; k: string }): ReactNode {
  if (typeof v === 'string') return !v && !LABEL[k] ? null : <Field label={LABEL[k] || k}><textarea rows={v.length > 90 ? 3 : 1} value={v} onChange={e => set(e.target.value)} /></Field>;
  if (Array.isArray(v)) return typeof v[0] === 'number' ? null : v.map((x, i) => typeof x === 'object' && x && 'shape' in x && !(x as Part).name ? null : typeof x === 'object' ? <fieldset key={i}><legend>{i + 1}</legend><Fields v={x} k={k} set={y => set(v.map((z, j) => j === i ? y : z))} /></fieldset> : <Fields key={i} v={x} k={k} set={y => set(v.map((z, j) => j === i ? y : z))} />);
  if (v && typeof v === 'object') return Object.entries(v).filter(([n]) => !HIDE.includes(n)).map(([n, x]) => <Fields key={n} v={x} k={n} set={y => set({ ...v, [n]: y })} />);
  return null;
}
type Kit = { m: Material; mine: boolean; tools: (extra?: ReactNode) => ReactNode; fail: (f: () => Promise<unknown>) => Promise<void> };
/** Every place in the data that asks for a picture, with the way to put the picture there. */
function slots(tool: Tool, d: Data): { prompt: string; photo?: string; put: (d: Data, id: string) => Data }[] {
  if (tool === 'story') { const s = d as Story; return s.panels.map((p, i) => ({ prompt: `${p.image}. Main characters: ${s.hero}`, photo: p.photo, put: (x, id) => ({ ...x as Story, panels: (x as Story).panels.map((q, j) => j === i ? { ...q, photo: id } : q) }) })) }
  if (tool === 'show') return (d as Show).slides.map((p, i) => ({ p, i })).filter(({ p }) => p.image && ['title', 'points', 'big', 'end'].includes(p.type)).map(({ p, i }) => ({ prompt: p.image, photo: p.photo, put: (x, id) => ({ ...x as Show, slides: (x as Show).slides.map((q, j) => j === i ? { ...q, photo: id } : q) }) }));
  if (tool === 'video') return (d as Film).scenes.map((p, i) => ({ prompt: p.image, photo: p.photo, put: (x, id) => ({ ...x as Film, scenes: (x as Film).scenes.map((q, j) => j === i ? { ...q, photo: id } : q) }) }));
  if (tool === 'visual' || tool === 'music') return [{ prompt: (d as Visual).image || `${d.title}, ${(d as Song).prompt || 'children singing in a classroom'}`, photo: (d as Visual).photo, put: (x, id) => ({ ...x, photo: id }) as Data }];
  return [];
}
function Result({ tool, id }: { tool: Tool; id: string }) {
  const { status, toast } = useApp(), { data, error } = useLoad<{ material: Material; mine: boolean }>('material?id=' + id), [d, setD] = useState<Data | null>(null), [left, setLeft] = useState(0), [wait, setWait] = useState(''), [edit, setEdit] = useState<Data | null>(null), now = useRef<Data | null>(null), queue = useRef<Promise<unknown>>(Promise.resolve()), alive = useRef(true);
  const m = data?.material, mine = Boolean(data?.mine), info = INFO[tool];
  const show = (x: Data) => { now.current = x; if (alive.current) setD(x) };
  /** Writes one after another, so an older copy never lands on top of a newer one. */
  const keep = () => { queue.current = queue.current.then(() => { const x = now.current!; return call('POST', 'materials', { id, title: (x.title || m!.title).slice(0, 200), subject: m!.subject, grade: m!.grade, kind: m!.kind, content: JSON.stringify(x), published: m!.published > 0 }) }).catch(e => toast('Сақталмады: ' + (e as Error).message, true)); return queue.current };
  const paint = async (only?: number) => {
    const jobs = slots(tool, now.current!).map((s, i) => ({ ...s, i })).filter(s => only === undefined ? !s.photo : s.i === only); if (!jobs.length) return;
    let stop = ''; setLeft(jobs.length);
    const work = async () => { for (let j = jobs.shift(); j && !stop && alive.current; j = jobs.shift()) try {
      const r = await steady(() => call<{ image: string }>('POST', 'image', { topic: j.prompt.slice(0, 780), style: info.paint }), setWait, () => alive.current && !stop), jpg = await shrink(await (await fetch(r.image)).blob(), 1100, .84), p = await call<{ id: string }>('POST', 'photos', { data: jpg, name: `${now.current!.title} ${j.i + 1}` });
      show(j.put(now.current!, 'photo:' + p.id)); await keep(); setLeft(n => n - 1);
    } catch (e) { stop = (e as Error).message } };
    await Promise.all([work(), work(), work()]); if (alive.current) setLeft(0); if (stop) toast('Сурет салынбады: ' + stop, true);
  };
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, []);
  useEffect(() => { if (!data) return; try { show(JSON.parse(data.material.content)) } catch { toast('Файл бүлінген.', true); return } if (fresh.delete(id) && status.ai && slots(tool, now.current!).length) void paint() }, [data]);
  if (error) return <Note bad>{error}</Note>;
  if (!d || !m) return <Spin />;
  const need = slots(tool, d).filter(s => !s.photo).length, fail = async (f: () => Promise<unknown>) => { try { await f() } catch (e) { console.error(e); toast((e as Error).message || 'Орындалмады. Қайталап көріңіз.', true) } };
  const kit: Kit = { m, mine, fail, tools: extra => <div className="row tools">{extra}{mine && tool !== 'lab' && tool !== 'site' && <button className="btn plain" onClick={() => setEdit(structuredClone(d))}><Pencil size={18} />Мәтінін түзету</button>}{mine && (left > 0 ? <span className="state"><Loader2 className="turn" size={18} /> {wait || `Сурет салынуда, қалғаны ${left}`}</span> : need > 0 && status.ai && <button className="btn plain" onClick={() => paint()}><Images size={18} />Суретін салу ({need})</button>)}{!mine && <button className="btn plain" onClick={() => fail(async () => { const r = await call<{ id: string }>('POST', 'materials', { title: m.title, subject: m.subject, grade: m.grade, kind: m.kind, content: m.content }); toast('Көшірме өзіңізге сақталды'); go(`make/${tool}/${r.id}`) })}><Copy size={18} />Көшірмесін алу</button>}</div> };
  const again = mine && status.ai && !left ? (i: number) => paint(i) : undefined;
  return <div className="made2"><a className="back" href={'#/make/' + tool}>{info.h}: жаңасын жасау</a><h1>{d.title || m.title}</h1><p className="sub">{m.subject}, {m.grade}-сынып. ЖИ қателесуі мүмкін, сабаққа дейін тексеріп шығыңыз.</p>
    {tool === 'story' ? <StoryView d={d as Story} kit={kit} again={again} /> : tool === 'show' ? <ShowView d={d as Show} kit={kit} /> : tool === 'visual' ? <VisualView d={d as Visual} kit={kit} /> : tool === 'video' ? <VideoView d={d as Film} kit={kit} /> : tool === 'music' ? <SongView d={d as Song} kit={kit} /> : tool === 'model' ? <ModelView d={d as Model} kit={kit} url={`${location.origin}/#/play/${id}`} /> : <PageView d={d as Page} kit={kit} tool={tool} url={`${location.origin}/#/play/${id}`} change={async x => { show(x); await keep() }} />}
    {edit && <Modal title="Мәтінін түзету" close={() => setEdit(null)}><div className="fields"><Fields v={edit} k="" set={x => setEdit(x as Data)} /></div><button className="btn" onClick={() => { show(edit); void keep(); setEdit(null) }}>Сақтау</button></Modal>}</div>;
}
const src = (p?: string) => p && /^(\/|data:|https?:)/.test(p) ? p : p ? photoUrl(p.replace('photo:', '')) : '';
const Pic = ({ photo, i, again }: { photo?: string; i: number; again?: (i: number) => void }) => <div className="shot">{photo ? <img src={src(photo)} alt="" /> : <span aria-hidden="true">{i + 1}</span>}{again && photo && <button className="icon" data-no title="Суретті қайта салу" aria-label="Суретті қайта салу" onClick={() => again(i)}><RefreshCw size={16} /></button>}</div>;
/** Saves or prints exactly what is on the page as one self-contained HTML file. */
const Sheet = ({ of, title, kit, wide }: { of: React.RefObject<HTMLElement | null>; title: string; kit: Kit; wide?: boolean }) => <><button className="btn" onClick={() => { const w = window.open('', '_blank'); void kit.fail(async () => { if (!w) throw Error('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.'); const html = await sheetHtml(of.current!, title, wide); w.document.write(html); w.document.close(); await Promise.all([...w.document.images].map(i => i.decode().catch(() => {}))); setTimeout(() => w.print(), 300) }) }}><Printer size={18} />Басып шығару, PDF</button><button className="btn plain" onClick={() => kit.fail(async () => download(new Blob([await sheetHtml(of.current!, title, wide)], { type: 'text/html' }), title.replace(/[\\/:*?"<>|\n]+/g, ' ').slice(0, 80) + '.html'))}><Download size={18} />HTML</button></>;

function StoryView({ d, kit, again }: { d: Story; kit: Kit; again?: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  return <>{kit.tools(<Sheet of={ref} title={d.title} kit={kit} />)}<div className={'sheet2 story ' + d.style} ref={ref}><h2>{d.title}</h2><div className="panels">{d.panels.map((p, i) => <section key={i}><Pic photo={p.photo} i={i} again={again} />{p.lines.length > 0 && <div className="says">{p.lines.map((l, k) => <p key={k}><b>{l.who}</b>{l.text}</p>)}</div>}{p.caption && <p className="cap">{p.caption}</p>}</section>)}</div>{d.moral && <p className="moral">{d.moral}</p>}{d.questions.length > 0 && <div className="asks2"><h3>Ойланайық</h3><ol>{d.questions.map((q, i) => <li key={i}>{q}</li>)}</ol></div>}</div></>;
}
function SlideBox({ s, open, theme }: { s: Slide; open?: boolean; theme: string }) {
  const list = (p: string[], T: 'ul' | 'ol' = 'ul') => <T>{p.map((x, i) => <li key={i}>{x}</li>)}</T>, img = s.photo && <img className="simg" src={src(s.photo)} alt="" />;
  return <div className={`sl s-${s.type} th-${THEMES.some(t => t[0] === theme) ? theme : 'anar'}${s.photo ? ' withimg' : ''}`}>{img}<div className="sin">{s.type === 'big' && <strong>{s.big}</strong>}<h2>{s.title}</h2>{s.text && <p>{s.text}</p>}{s.type === 'compare' ? <div className="vs">{[s.left!, s.right!].map((x, i) => <div key={i}><h3>{x.title}</h3>{list(x.points)}</div>)}</div> : s.type === 'quiz' ? <ol className="qz">{s.options!.map((o, i) => <li key={i} className={open && i === s.answer ? 'yes' : ''}><b>{'ABCD'[i]}</b>{o}</li>)}</ol> : s.points.length > 0 && list(s.points, s.type === 'steps' ? 'ol' : 'ul')}</div></div>;
}
function ShowView({ d, kit }: { d: Show; kit: Kit }) {
  const ref = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), [at, setAt] = useState(-1), [open, setOpen] = useState(false), n = d.slides.length;
  const move = (k: number) => { const s = d.slides[at]; if (k > 0 && s?.type === 'quiz' && !open) return setOpen(true); setOpen(false); setAt(Math.max(0, Math.min(n - 1, at + k))) };
  const on = at >= 0, fn = useRef(move); fn.current = move;
  useEffect(() => { if (!on) return; stage.current?.requestFullscreen?.().catch(() => {}); const f = (e: KeyboardEvent) => { if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); fn.current(1) } else if (['ArrowLeft', 'PageUp'].includes(e.key)) fn.current(-1); else if (e.key === 'Escape') setAt(-1) }, x = () => { if (!document.fullscreenElement) setAt(-1) }; addEventListener('keydown', f); document.addEventListener('fullscreenchange', x); return () => { removeEventListener('keydown', f); document.removeEventListener('fullscreenchange', x) } }, [on]);
  return <>{kit.tools(<><button className="btn" onClick={() => setAt(0)}><Play size={18} />Көрсету</button><button className="btn plain" onClick={() => kit.fail(() => savePptxShow(d))}><Presentation size={18} />PowerPoint</button><Sheet of={ref} title={d.title} kit={kit} wide /></>)}
    <div className="sheet2 deck" ref={ref}>{d.slides.map((s, i) => <figure key={i}><SlideBox s={s} theme={d.theme} open />{s.note && <figcaption data-no>{s.note}</figcaption>}</figure>)}</div>
    {on && <div className="stage2" ref={stage}><button className="stap" aria-label="Келесі слайд" onClick={() => move(1)}><SlideBox key={at} s={d.slides[at]} theme={d.theme} open={open} /></button><nav><button aria-label="Алдыңғы" disabled={!at} onClick={() => move(-1)}>‹</button><span>{at + 1} / {n}</span><button aria-label="Келесі" disabled={at === n - 1 && (d.slides[at].type !== 'quiz' || open)} onClick={() => move(1)}>›</button><button aria-label="Жабу" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); setAt(-1) }}><X size={18} /></button></nav></div>}</>;
}
function VisualView({ d, kit }: { d: Visual; kit: Kit }) {
  const ref = useRef<HTMLDivElement>(null);
  return <>{kit.tools(<Sheet of={ref} title={d.title} kit={kit} />)}<div className={'sheet2 wallp th-' + (THEMES.some(t => t[0] === d.theme) ? d.theme : 'anar')} ref={ref}><header><h2>{d.title}</h2>{d.lead && <p>{d.lead}</p>}</header>{d.photo && <img className="wimg" src={src(d.photo)} alt="" />}<div className="wb">{d.blocks.map((b, i) => <section key={i}><i>{b.icon}</i><h3>{b.title}</h3><p>{b.text}</p></section>)}</div>{d.rule && <p className="wrule">{d.rule}</p>}<footer>{d.example && <p><b>Мысал</b>{d.example}</p>}{d.fact && <p><b>Білесіз бе?</b>{d.fact}</p>}</footer></div></>;
}

// ---------- Video and song ----------
const loadPics = (list: (string | undefined)[]) => Promise.all(list.map(p => p ? new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src(p) }) : null));
function Screen({ reel, music, name, busy, extra }: { reel: Reel; music?: boolean; name: string; busy?: boolean; extra?: ReactNode }) {
  const { toast } = useApp(), ref = useRef<HTMLCanvasElement>(null), stop = useRef<((c?: boolean) => void) | null>(null), [mode, setMode] = useState<'' | 'play' | 'rec'>(''), [t, setT] = useState(0), times = useMemo(() => timing(reel), [reel]), all = times[times.length - 1].t + times[times.length - 1].d, pos = Math.min(t, all);
  useEffect(() => { if (!mode && ref.current) { const x = ref.current.getContext('2d')!; draw(x, reel, times, Math.max(pos, .9)); void document.fonts?.ready.then(() => { if (!stop.current) draw(x, reel, times, Math.max(pos, .9)) }) } }, [reel, mode]);
  useEffect(() => () => stop.current?.(), []);
  const start = async (record: boolean) => {
    if (record && !videoType()) return toast('Бұл браузер видео жаза алмайды. Компьютердегі Chrome не Edge қолданыңыз.', true);
    setMode(record ? 'rec' : 'play');
    try { stop.current = await play(ref.current!, reel, { from: record || pos > all - .5 ? 0 : pos, record, music, tick: x => setT(x), end: file => { stop.current = null; setMode(''); if (file?.size) { download(file, `${name}.${file.type.includes('mp4') ? 'mp4' : 'webm'}`); toast('Видео жүктелді') } } }) } catch (e) { setMode(''); toast('Видео ашылмады: ' + (e as Error).message, true) }
  };
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return <div className="screen"><canvas ref={ref} width={1280} height={720} /><div className="sbar"><button className="btn" disabled={mode === 'rec' || busy} onClick={() => mode === 'play' ? stop.current?.() : start(false)}>{mode === 'play' ? <Pause size={18} /> : <Play size={18} />}{mode === 'play' ? 'Тоқтату' : 'Ойнату'}</button><input type="range" aria-label="Уақыты" min={0} max={all} step={.1} value={pos} disabled={Boolean(mode)} onChange={e => { const x = +e.target.value; setT(x); draw(ref.current!.getContext('2d')!, reel, times, x) }} /><span>{clock(pos)} / {clock(all)}</span></div>
    <div className="row">{mode === 'rec' ? <button className="btn plain" onClick={() => stop.current?.()}><X size={18} />Жазуды тоқтату ({Math.round(pos / all * 100)}%)</button> : <button className="btn plain" disabled={Boolean(mode) || busy} onClick={() => start(true)}><Video size={18} />Видео жүктеу</button>}{!mode && extra}</div>{mode === 'rec' && <p className="sub">Видео ойналып тұрып жазылады, {clock(all)} күтіңіз. Бұл бетті жаппаңыз.</p>}</div>;
}
function VideoView({ d, kit, mute }: { d: Film; kit: Kit; mute?: boolean }) {
  const { status, toast } = useApp(), [pics, setPics] = useState<Reel['pictures']>([]), [voices, setVoices] = useState<(AudioBuffer | null)[]>([]), [who, setWho] = useState('woman'), [music, setMusic] = useState(true), [left, setLeft] = useState(0), [wait, setWait] = useState(''), alive = useRef(true), photos = d.scenes.map(s => s.photo).join(), says = d.scenes.map(s => s.say).join('\n');
  useEffect(() => { let on = true; void loadPics(d.scenes.map(s => s.photo)).then(x => { if (on) setPics(x) }); return () => { on = false } }, [photos]);
  useEffect(() => setVoices([]), [says]);
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, []);
  const reel = useMemo<Reel>(() => ({ title: d.title, scenes: d.scenes, pictures: pics, voices }), [d, pics, voices]), have = voices.filter(Boolean).length;
  const speak = async () => {
    const out: (AudioBuffer | null)[] = have === d.scenes.length ? [] : [...voices];
    const jobs = d.scenes.map((_, i) => i).filter(i => !out[i]); setLeft(jobs.length);
    const work = async () => { for (let i = jobs.shift(); i !== undefined; i = jobs.shift()) { const r = await steady(() => call<{ audio: string }>('POST', 'speech', { text: d.scenes[i].say, voice: who }), setWait, () => alive.current); if (!alive.current) return; out[i] = await decode(r.audio); setVoices(Array.from({ length: d.scenes.length }, (_, k) => out[k] || null)); setLeft(n => n - 1) } };
    try { await Promise.all([work(), work(), work()]); if (alive.current) toast('Дауыс дайын') } catch (e) { toast('Дауыс шықпады: ' + (e as Error).message + ' Видео субтитрмен де істейді.', true) }
    setLeft(0);
  };
  return <>{kit.tools()}<Screen reel={reel} music={music} name={d.title} busy={left > 0} extra={<><select aria-label="Диктор" value={who} onChange={e => setWho(e.target.value)}><option value="woman">Әйел дауысы</option><option value="man">Ер дауысы</option></select><button className="btn plain" disabled={left > 0 || !status.ai || mute} title={mute ? 'Аккаунтпен кірсеңіз ашылады' : undefined} onClick={speak}>{left ? <Loader2 className="turn" size={18} /> : <Mic size={18} />}{left ? `Дауыс жазылуда, қалғаны ${left}` : have ? 'Дауысын жаңарту' : 'Дауыс қосу'}</button><label className="tick"><input type="checkbox" checked={music} onChange={e => setMusic(e.target.checked)} />Фондық әуен</label></>} />
    {wait && <Note>{wait}</Note>}<p className="sub">Дауыс осы бет ашық тұрғанда сақталады, сондықтан қосқан соң видеоны бірден жүктеп алыңыз.</p><h2 className="libh">Сценарийі</h2><ol className="script">{d.scenes.map((s, i) => <li key={i}><b>{s.title}</b><p>{s.say}</p></li>)}</ol></>;
}
/** The same player for lessons that are already written. */
export const FilmBox = ({ d, voice }: { d: { title: string; scenes: Scene[] }; voice: boolean }) => <VideoView d={d as Film} kit={{ tools: () => null } as unknown as Kit} mute={!voice} />;
function SongView({ d, kit }: { d: Song; kit: Kit }) {
  const { status, toast } = useApp(), [pic, setPic] = useState<HTMLImageElement | null>(null), [song, setSong] = useState<AudioBuffer | null>(null), [file, setFile] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { let on = true; void loadPics([d.photo]).then(x => { if (on) setPic(x[0]) }); return () => { on = false } }, [d.photo]);
  const reel = useMemo<Reel>(() => ({ title: d.title, scenes: d.parts.map(p => ({ title: p.name, say: '', show: [], icons: d.icons.length ? d.icons : ['🎵', '🎶'], lines: p.lines })), pictures: d.parts.map(() => pic), voices: [], song, melody: d.melody, tempo: d.tempo }), [d, pic, song]);
  const sing = async () => { setBusy(true); try { const r = await call<{ audio: string }>('POST', 'song', { text: d.parts.map(p => `[${p.name}]\n${p.lines.join('\n')}`).join('\n\n'), prompt: d.prompt }); setSong(await decode(r.audio)); setFile(r.audio); toast('Ән дайын') } catch (e) { toast((e as Error).message, true) } setBusy(false) };
  const saveSong = () => kit.fail(async () => { if (file) { const b = await (await fetch(file)).blob(); download(b, `${d.title}.${b.type.includes('wav') ? 'wav' : 'mp3'}`) } else { const t = timing(reel), e = t[t.length - 1]; download(toWav(await tune(d.melody, d.tempo, e.t + e.d)), d.title + '.wav') } });
  return <>{kit.tools()}<Screen reel={reel} name={d.title} busy={busy} extra={<><button className="btn plain" onClick={saveSong}><Download size={18} />{file ? 'Әнді жүктеу' : 'Әуенін жүктеу (WAV)'}</button><button className="btn plain" disabled={busy || !status.ai} onClick={sing}>{busy ? <Loader2 className="turn" size={18} /> : <Mic size={18} />}{busy ? 'Ән шығарылуда…' : 'ЖИ-ге айтқызу'}</button></>} />
    <p className="sub">Клип караоке сияқты: әуен ойнайды, мәтіні жүріп отырады, сынып қосылып айтады. «ЖИ-ге айтқызу» 30 секундтық дауысты ән шығарады, ол үшін Google-дің ақылы кілті керек. Караоке мен әуен кілтсіз де істейді.</p><div className="lyrics">{d.parts.map((p, i) => <section key={i}><h3>{p.name}</h3>{p.lines.map((l, k) => <p key={k}>{l}</p>)}</section>)}</div></>;
}

// ---------- 3D, AR ----------
export function ModelBox({ d, url, onAtom }: { d: Model; url?: string; onAtom?: (z: number) => void }) {
  const { toast } = useApp(), canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), cam = useRef<HTMLVideoElement>(null), view = useRef<Viewer | null>(null), quit = useRef<(() => void) | null>(null), [part, setPart] = useState<Part | null>(null), [labels, setLabels] = useState(true), [spin, setSpin] = useState(true), [bad, setBad] = useState(false), [xr, setXr] = useState(false), [live, setLive] = useState<'' | 'xr' | 'cam'>(''), [qr, setQr] = useState(false), [busy, setBusy] = useState(false);
  const apple = useMemo(() => document.createElement('a').relList.supports?.('ar') || false, []), phone = matchMedia('(pointer:coarse)').matches;
  useEffect(() => { let on = true; setPart(null); import('../media/viewer').then(v => { if (on && canvas.current) { view.current = v.createViewer(canvas.current, d, setPart); view.current.labels(labels); view.current.spin(spin) } }).catch(e => { console.error(e); if (on) setBad(true) }); return () => { on = false; view.current?.dispose(); view.current = null } }, [d]);
  useEffect(() => { navigator.xr?.isSessionSupported('immersive-ar').then(setXr, () => {}); return () => (cam.current?.srcObject as MediaStream | null)?.getTracks().forEach(t => t.stop()) }, []);
  const camera = async () => { try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); cam.current!.srcObject = s; await cam.current!.play(); setLive('cam'); view.current?.spin(false); setSpin(false) } catch { toast('Камера ашылмады. Браузерге камера рұқсатын беріңіз.', true) } };
  const close = () => { if (live === 'xr') quit.current?.(); else { (cam.current?.srcObject as MediaStream | null)?.getTracks().forEach(t => t.stop()); if (cam.current) cam.current.srcObject = null; setLive('') } };
  const room = async () => { setBusy(true); try { if (apple) { const a = document.createElement('a'); a.rel = 'ar'; a.append(document.createElement('img')); a.href = URL.createObjectURL(await view.current!.usdz()); a.download = 'model.usdz'; a.click() } else { quit.current = await view.current!.room(box.current!, () => setLive('')); setLive('xr') } } catch (e) { console.error(e); toast('AR ашылмады. «Камерамен көру» түймесін қолданыңыз.', true) } setBusy(false) };
  return <div className={'model' + (live ? ' live2 ' + live : '')} ref={box}><div className="mview"><video ref={cam} playsInline muted hidden={live !== 'cam'} />{bad ? <Note bad>Бұл құрылғы 3D графиканы аша алмады.</Note> : <canvas ref={canvas} aria-label={'3D модель: ' + d.title} />}{live && <button className="btn mclose" onClick={close}><X size={18} />Жабу</button>}{part && <p className="mnote" role="status"><b>{part.name || 'Бөлік'}</b>{part.note}</p>}{!part && !live && <p className="mhint">Айналдыру үшін сүйреңіз, бөлігін білу үшін басыңыз</p>}{live === 'xr' && <p className="mhint">Модельді алдыңызға қою үшін экранды түртіңіз</p>}</div>
    <div className="row mbar">{(xr || apple) && <button className="btn" disabled={busy} onClick={room}>{busy ? <Loader2 className="turn" size={18} /> : <Box size={18} />}AR: бөлмеге қою</button>}{phone && <button className="btn plain" onClick={camera}><Camera size={18} />Камерамен көру</button>}{url && <button className={'btn' + (phone ? ' plain' : '')} onClick={() => setQr(true)}><Share2 size={18} />{phone ? 'Оқушыға жіберу' : 'Телефоннан AR-мен ашу'}</button>}<button className="btn plain" aria-pressed={labels} onClick={() => { view.current?.labels(!labels); setLabels(!labels) }}>{labels ? 'Жазуын жасыру' : 'Жазуын көрсету'}</button><button className="btn plain" aria-pressed={spin} onClick={() => { view.current?.spin(!spin); setSpin(!spin) }}>{spin ? 'Айналуын тоқтату' : 'Айналдыру'}</button><button className="btn plain" onClick={async () => { try { download(await view.current!.glb(), d.title.slice(0, 60) + '.glb') } catch { toast('Файл дайындалмады.', true) } }}><FileDown size={18} />GLB файл</button>{onAtom && <select aria-label="Элемент" value={d.about.match(/нөмірі (\d+)/)?.[1]} onChange={e => onAtom(+e.target.value)}>{ELEMENTS.map((e, i) => <option key={e} value={i + 1}>{i + 1}. {e}</option>)}</select>}</div>
    <p>{d.about}</p>{d.facts.length > 0 && <ul className="mfacts">{d.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>}<dl className="mparts">{d.parts.filter(p => p.name && p.note).map((p, i) => <div key={i}><dt><i style={{ background: p.color }} />{p.name}</dt><dd>{p.note}</dd></div>)}</dl>{qr && url && <Send url={url} close={() => setQr(false)} text="Телефон камерасын QR-ға бағыттаңыз. Модель аккаунтсыз ашылады, сол жерде AR батырмасын басыңыз." />}</div>;
}
function ModelView({ d, kit, url }: { d: Model; kit: Kit; url: string }) {
  const [z, setZ] = useState(0), shown = useMemo(() => z ? atom(z) : d, [z, d]), isAtom = d.title.startsWith('Атом: ') && d.about.includes('Бор моделі');
  return <>{kit.tools()}<ModelBox d={shown} url={url} onAtom={isAtom ? setZ : undefined} /></>;
}
function Send({ url, close, text }: { url: string; close: () => void; text: string }) {
  const [img, setImg] = useState(''), { toast } = useApp();
  useEffect(() => { QRCode.toDataURL(url, { width: 480, margin: 2, color: { dark: '#17233b' } }).then(setImg) }, [url]);
  return <Modal title="Оқушыға жіберу" close={close}><p>{text}</p>{img && <img className="qr" src={img} alt="Сілтеменің QR коды" />}<div className="copy"><input readOnly value={url} aria-label="Сілтеме" onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Сілтеме көшірілді'), () => toast('Сілтемені қолмен белгілеп көшіріңіз.', true))}><Copy size={18} />Көшіру</button></div></Modal>;
}
/** Pages written by the AI run in a sandbox: no access to this site, its cookies or the network. */
export const Frame = ({ html, title }: { html: string; title: string }) => <iframe className="page2" title={title} sandbox="allow-scripts" srcDoc={html} />;
function PageView({ d, kit, tool, url, change }: { d: Page; kit: Kit; tool: Tool; url: string; change: (x: Page) => Promise<void> }) {
  const { status, toast } = useApp(), box = useRef<HTMLDivElement>(null), [ask, setAsk] = useState(''), [busy, setBusy] = useState(false), [old, setOld] = useState<Page | null>(null), [qr, setQr] = useState(false), sec = useWait(busy);
  const fix = async (e: FormEvent) => { e.preventDefault(); if (!ask.trim()) return; setBusy(true); try { const r = await call<{ data: Page }>('POST', 'make', { tool, topic: kit.m.title, subject: kit.m.subject, grade: kit.m.grade, html: d.html, edit: ask }); setOld(d); await change({ ...r.data, title: d.title }); setAsk(''); toast('Бет жаңартылды') } catch (x) { toast((x as Error).message, true) } setBusy(false) };
  return <>{kit.tools(<><button className="btn" onClick={() => setQr(true)}><Share2 size={18} />Оқушыға жіберу</button><button className="btn plain" onClick={() => download(new Blob([d.html], { type: 'text/html' }), d.title.replace(/[\\/:*?"<>|\n]+/g, ' ').slice(0, 80) + '.html')}><Download size={18} />HTML</button><button className="btn plain" onClick={() => box.current?.requestFullscreen?.().catch(() => {})}><Maximize size={18} />Толық экран</button>{old && kit.mine && <button className="btn plain" onClick={() => { void change(old); setOld(null) }}>Алдыңғысын қайтару</button>}</>)}
    <div className="pbox" ref={box}><Frame html={d.html} title={d.title} /></div>{kit.mine && <form className="fix" onSubmit={fix}><Field label="Нені өзгерту керек?"><input maxLength={900} value={ask} placeholder="Мысалы: температура жүгірткісін қос, қаріпті үлкейт" onChange={e => setAsk(e.target.value)} /></Field><button className="btn" disabled={busy || !status.ai || !ask.trim()}>{busy ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy ? `Түзетілуде… ${sec} с` : 'ЖИ-ге түзеттіру'}</button></form>}{qr && <Send url={url} close={() => setQr(false)} text="Оқушы аккаунтсыз ашады." />}</>;
}
