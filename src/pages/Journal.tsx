import { useMemo, useState, type FormEvent } from 'react';
import { Award, BookmarkPlus, Download, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { call, go, ownSubjects, useApp, useLoad } from '../api';
import { toAwards } from '../handed';
import { Field, Modal, Note, Spin, Subjects } from '../ui';
import { saveTables } from './Live';

type Pupil = { id: string; name: string };
type Mark = { id: string; title: string; subject: string; max: number; day: string; points: Record<string, number> };
type Class = { id: string; name: string; pupils: Pupil[]; works?: number };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const short = (d: string) => `${d.slice(8)}.${d.slice(5, 7)}`;
const pct = (n: number, max: number) => Math.round(100 * n / max);
/** The colours follow the school scale: 85, 65 and 40 per cent. */
export const tone = (p: number) => p >= 85 ? 'g5' : p >= 65 ? 'g4' : p >= 40 ? 'g3' : 'g2';
const mean = (list: number[]) => list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null;
const lines = (s: string) => s.split('\n').map(x => x.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);

function ClassForm({ c, done, close }: { c?: Class; done: (id: string) => void; close: () => void }) {
  const [name, setName] = useState(c?.name || ''), [text, setText] = useState(c?.pupils.map(p => p.name).join('\n') || ''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const save = async (e: FormEvent) => {
    e.preventDefault(); const names = lines(text), left = [...(c?.pupils || [])], got = names.map(n => { const i = left.findIndex(p => p.name === n); return i < 0 ? null : left.splice(i, 1)[0] });
    // A corrected name on the same line is the same pupil, when the list has not changed its length.
    const pupils = names.map((n, i) => got[i] || (c && names.length === c.pupils.length && left.includes(c.pupils[i]) ? { id: c.pupils[i].id, name: n } : { name: n }));
    const lost = c ? c.pupils.filter(p => !pupils.some(x => 'id' in x && x.id === p.id)) : [];
    if (lost.length && !confirm(`${lost.map(p => p.name).join(', ')}: тізімнен шығады. Жалғастырасыз ба?`)) return;
    setBusy(true); setError(''); try { done((await call<{ id: string }>('POST', 'class', { id: c?.id, name, pupils })).id) } catch (x) { setError((x as Error).message); setBusy(false) }
  };
  return <Modal title={c ? 'Сынып тізімі' : 'Жаңа сынып'} close={close}><form className="form one" onSubmit={save}><Field label="Сынып"><input required maxLength={40} autoFocus={!c} value={name} placeholder="Мысалы: 7 «Ә»" onChange={e => setName(e.target.value)} /></Field>
    <Field label={`Оқушылар, әр жолға біреуден (${lines(text).length})`} hint="Тізімді Excel-ден көшіріп қоюға болады. Аттар тек өз аккаунтыңызда сақталады, ЖИ-ге жіберілмейді."><textarea rows={10} spellCheck={false} value={text} onChange={e => setText(e.target.value)} /></Field>{error && <Note bad>{error}</Note>}<div className="row"><button className="btn" disabled={busy}>Сақтау</button></div></form></Modal>;
}
function MarkForm({ c, m, done, close }: { c: Class; m?: Mark; done: () => void; close: () => void }) {
  const { user } = useApp(), [f, setF] = useState({ title: m?.title || '', subject: m?.subject || ownSubjects(user)[0] || '', max: m?.max || 10, day: m?.day || today() }), [pts, setPts] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(m?.points || {}).map(([k, v]) => [k, String(v)]))), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async (go2: () => Promise<unknown>) => { setBusy(true); setError(''); try { await go2(); done() } catch (x) { setError((x as Error).message); setBusy(false) } };
  return <Modal title={m ? 'Жұмысты өзгерту' : 'Жаңа жұмыс'} close={close}><form className="form one" onSubmit={e => { e.preventDefault(); void run(() => call('POST', 'mark', { ...f, id: m?.id, class: c.id, points: pts })) }}>
    <Field label="Атауы не тақырыбы"><input required maxLength={200} value={f.title} placeholder="Мысалы: БЖБ №2. Ом заңы" onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label="Пән"><Subjects value={f.subject} set={subject => setF({ ...f, subject })} all="Таңдаңыз" /></Field>
    <div className="jtwo"><Field label="Күні"><input required type="date" value={f.day} onChange={e => setF({ ...f, day: e.target.value })} /></Field><Field label="Ең жоғары балл"><input required type="number" min={1} max={1000} value={f.max} onChange={e => setF({ ...f, max: +e.target.value })} /></Field></div>
    <fieldset className="jpoints"><legend>Балдары (болмаған оқушыны бос қалдырыңыз)</legend>{c.pupils.map(p => <label key={p.id}><span>{p.name}</span><input type="number" inputMode="decimal" step="any" min={0} max={f.max} value={pts[p.id] ?? ''} onChange={e => setPts({ ...pts, [p.id]: e.target.value })} /></label>)}</fieldset>
    {error && <Note bad>{error}</Note>}<div className="row"><button className="btn" disabled={busy}>Сақтау</button>{m && <button type="button" className="btn plain" disabled={busy} onClick={() => { if (confirm(`«${m.title}» журналдан өшірілсін бе?`)) void run(() => call('DELETE', 'mark', { id: m.id })) }}><Trash2 size={18} />Өшіру</button>}</div></form></Modal>;
}
export function JournalPage({ id }: { id?: string }) { return id ? <Register key={id} id={id} /> : <Classes /> }
function Classes() {
  const { data, error } = useLoad<{ classes: Class[] }>('classes'), [form, setForm] = useState(false);
  return <><div className="head"><h1>Сынып журналы</h1><button className="btn" onClick={() => setForm(true)}><Plus size={18} />Сынып қосу</button></div><p className="sub">Оқушылар тізімін бір рет енгізесіз. Тірі жарыстың нәтижесі мен қолмен қойған балдар осында жиналады.</p>
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : data.classes.length ? <ul className="jclasses">{data.classes.map(c => <li key={c.id}><a href={'#/journal/' + c.id}><b>{c.name}</b><span>{c.pupils.length} оқушы, {c.works} жұмыс</span></a></li>)}</ul> : <p className="empty">Сынып әлі жоқ. «Сынып қосу» батырмасын басып, тізімді енгізіңіз.</p>}
    {form && <ClassForm close={() => setForm(false)} done={id => go('journal/' + id)} />}</>;
}
function Register({ id }: { id: string }) {
  const { toast } = useApp(), { data, error, reload } = useLoad<{ class: Class; marks: Mark[] }>('class?id=' + id), [list, setList] = useState(false), [edit, setEdit] = useState<Mark | 'new' | null>(null), [subject, setSubject] = useState('');
  const c = data?.class, all = data?.marks || [], subjects = [...new Set(all.map(m => m.subject).filter(Boolean))], marks = subject ? all.filter(m => m.subject === subject) : all;
  const rows = useMemo(() => (c?.pupils || []).map(p => ({ ...p, avg: mean(marks.filter(m => p.id in m.points).map(m => pct(m.points[p.id], m.max))) })), [data, subject]);
  const works = marks.map(m => ({ ...m, avg: mean((c?.pupils || []).filter(p => p.id in m.points).map(p => pct(m.points[p.id], m.max))) }));
  if (error) return <Note bad>{error}</Note>; if (!data || !c) return <Spin />;
  const weak = rows.filter(p => p.avg !== null && p.avg < 65).sort((a, b) => a.avg! - b.avg!), hard = works.filter(m => m.avg !== null && m.avg < 65).sort((a, b) => a.avg! - b.avg!).slice(0, 8);
  const excel = () => saveTables(`Журнал. ${c.name}`, [['Журнал', [6, 30, ...marks.map(() => 16), 12], [['№', 'Оқушы', ...marks.map(m => `${short(m.day)} ${m.title} (${m.max})`), 'Орташа, %'], ...rows.map((p, i) => [i + 1, p.name, ...marks.map(m => m.points[p.id] ?? ''), p.avg ?? ''])]]]).catch((e: Error) => toast(e.message, true));
  const drop = async () => { if (!confirm(`${c.name} сыныбы бүкіл балымен өшірілсін бе? Қайтару мүмкін емес.`)) return; try { await call('DELETE', 'class', { id }); go('journal') } catch (e) { toast((e as Error).message, true) } };
  return <><a className="back" href="#/journal">Барлық сынып</a><div className="head"><h1>{c.name}</h1><div className="row"><button className="btn" disabled={!c.pupils.length} onClick={() => setEdit('new')}><Plus size={18} />Жұмыс қосу</button><button className="btn plain" onClick={() => setList(true)}><Users size={18} />Тізім</button><button className="btn plain" disabled={!marks.length} onClick={excel}><Download size={18} />Excel</button><button className="btn plain" disabled={!c.pupils.length} onClick={() => toAwards({ names: c.pupils.map(p => p.name), cls: c.name })}><Award size={18} />Грамота</button><button className="icon" aria-label="Сыныпты өшіру" onClick={drop}><Trash2 size={18} /></button></div></div>
    {subjects.length > 1 && <Field label="Пән"><select className="jsub" value={subject} onChange={e => setSubject(e.target.value)}><option value="">Барлығы</option>{subjects.map(s => <option key={s}>{s}</option>)}</select></Field>}
    {!c.pupils.length ? <p className="empty">Оқушылар тізімі бос. «Тізім» батырмасын басып енгізіңіз.</p> : <div className="jbox" tabIndex={0} role="region" aria-label="Журнал"><table className="jtable"><thead><tr><th scope="col">Оқушы</th>{works.map(m => <th key={m.id} scope="col"><button title={`${m.title}: өзгерту`} onClick={() => setEdit(m)}><small>{short(m.day)} <Pencil size={12} /></small><span>{m.title}</span><small>{m.max} балл</small></button></th>)}<th scope="col">Орташа</th></tr></thead>
      <tbody>{rows.map((p, i) => <tr key={p.id}><th scope="row"><i>{i + 1}</i>{p.name}</th>{marks.map(m => { const v = m.points[p.id]; return <td key={m.id}>{v === undefined ? <span className="gone" aria-label="Балл жоқ">–</span> : <b className={tone(pct(v, m.max))}>{v}</b>}</td> })}<td>{p.avg === null ? '–' : <b className={tone(p.avg)}>{p.avg}%</b>}</td></tr>)}</tbody>
      {works.length > 0 && <tfoot><tr><th scope="row">Сынып орташасы</th>{works.map(m => <td key={m.id}>{m.avg === null ? '–' : m.avg + '%'}</td>)}<td>{mean(rows.flatMap(p => p.avg === null ? [] : [p.avg])) ?? '–'}{rows.some(p => p.avg !== null) && '%'}</td></tr></tfoot>}</table></div>}
    {!all.length && c.pupils.length > 0 && <p className="sub">Балл әлі жоқ. «Жұмыс қосу» арқылы қолмен қоясыз не тірі жарыс біткенде «Журналға жазу» батырмасын басасыз.</p>}
    {(weak.length > 0 || hard.length > 0) && <div className="jcare"><section><h2>Көмек керек оқушылар</h2>{weak.length ? <ul>{weak.map(p => <li key={p.id}><b>{p.name}</b><span className={tone(p.avg!)}>{p.avg}%</span><small>{works.filter(m => p.id in m.points && pct(m.points[p.id], m.max) < 65).slice(0, 4).map(m => m.title).join('; ')}</small></li>)}</ul> : <p>Бәрінің орташасы 65%-дан жоғары.</p>}</section><section><h2>Қиын болған тақырыптар</h2>{hard.length ? <ul>{hard.map(m => <li key={m.id}><b>{m.title}</b><span className={tone(m.avg!)}>{m.avg}%</span><small>{m.subject}</small></li>)}</ul> : <p>Орташасы 65%-дан төмен жұмыс жоқ.</p>}</section></div>}
    {list && <ClassForm c={c} close={() => setList(false)} done={() => { setList(false); reload() }} />}{edit && <MarkForm c={c} m={edit === 'new' ? undefined : edit} close={() => setEdit(null)} done={() => { setEdit(null); reload() }} />}</>;
}

/** Results from another page go into the register: the teacher says who is who, because pupils type any name they like. */
type Result = { name: string; points: number };
export function ToJournal({ title, subject, max, source, rows }: { title: string; subject: string; max: number; source?: string; rows: Result[] }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" className="btn plain" disabled={!rows.length || max < 1} onClick={() => setOpen(true)}><BookmarkPlus size={18} />Журналға жазу</button>{open && <Match {...{ title, subject, max, source, rows }} close={() => setOpen(false)} />}</>;
}
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean);
/** The same name, or the only pupil in the class with this first name or surname. */
export function guess(name: string, pupils: Pupil[]) {
  const w = words(name), same = pupils.filter(p => words(p.name).join(' ') === w.join(' ')); if (same.length) return same.length === 1 ? same[0].id : '';
  const near = pupils.filter(p => words(p.name).some(x => x.length > 2 && w.includes(x))); return near.length === 1 ? near[0].id : '';
}
function Match({ title, subject, max, source, rows, close }: { title: string; subject: string; max: number; source?: string; rows: Result[]; close: () => void }) {
  const { toast } = useApp(), { data, error } = useLoad<{ classes: Class[] }>('classes'), [cid, setCid] = useState(''), [own, setOwn] = useState<Record<string, string>>({}), [name, setName] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const c = data?.classes.find(x => x.id === cid) || (cid === 'new' ? undefined : data?.classes[0]), auto = useMemo(() => { const used = new Set<string>(); return rows.map(r => { const g = c ? guess(r.name, c.pupils) : 'new'; if (!g || g === 'new') return g; if (used.has(g)) return ''; used.add(g); return g }) }, [c, rows]);
  const who = (i: number) => own[(c?.id || 'new') + i] ?? auto[i], chosen = rows.map((_, i) => who(i)), twice = chosen.filter((x, i) => x && x !== 'new' && chosen.indexOf(x) !== i);
  const save = async () => {
    if (!c && !name.trim()) return setBad('Жаңа сыныптың атын жазыңыз.'); if (twice.length) return setBad('Бір оқушы екі жерде таңдалған.'); if (!chosen.some(Boolean)) return setBad('Ең кемі бір оқушыны таңдаңыз.');
    setBusy(true); setBad('');
    try {
      const fresh = rows.filter((_, i) => chosen[i] === 'new').map(r => ({ name: r.name })), base = c?.pupils || [];
      const k = fresh.length || !c ? await call<{ id: string; pupils: Pupil[] }>('POST', 'class', { id: c?.id, name: c?.name || name, pupils: [...base, ...fresh] }) : c;
      let n = base.length; const points: Record<string, number> = {}; rows.forEach((r, i) => { const id = chosen[i] === 'new' ? k.pupils[n++]?.id : chosen[i]; if (id) points[id] = r.points });
      await call('POST', 'mark', { class: k.id, title, subject, max, day: today(), points, source }); toast('Журналға жазылды'); close(); go('journal/' + k.id);
    } catch (e) { setBad((e as Error).message); setBusy(false) }
  };
  return <Modal title="Журналға жазу" close={close}>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : <div className="form one"><Field label="Сынып"><select value={c?.id || 'new'} onChange={e => setCid(e.target.value)}>{data.classes.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="new">+ Жаңа сынып</option></select></Field>{!c && <Field label="Жаңа сыныптың аты"><input maxLength={40} value={name} placeholder="Мысалы: 7 «Ә»" onChange={e => setName(e.target.value)} /></Field>}
    <fieldset className="jpoints wide"><legend>Кім кім екенін тексеріңіз</legend>{rows.map((r, i) => <label key={i}><span>{r.name}<small>{r.points} / {max}</small></span><select value={who(i)} onChange={e => setOwn({ ...own, [(c?.id || 'new') + i]: e.target.value })}><option value="">Жазбау</option><option value="new">+ Жаңа оқушы</option>{c?.pupils.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>)}</fieldset>
    {bad && <Note bad>{bad}</Note>}<div className="row"><button className="btn" disabled={busy} onClick={save}>Жазу</button></div></div>}</Modal>;
}
