import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { GRADES } from '../../shared/price.js';
import type { Slot } from '../../shared/table.js';
import { SUBJECTS, ownSubjects, useApp } from '../api';
import { CourseSelect, DAYS, SHORT } from '../board';
import { title, usePlan, useTable } from '../plans';
import { Field, Note, Spin } from '../ui';

/** The teacher enters the week once; everything else takes its dates from here. */
export function TablePage() {
  const { toast, user } = useApp(), { table, error, save } = useTable(), [g, setG] = useState(5), [l, setL] = useState(''), [s, setS] = useState(''), [t, setT] = useState('08:00'), [days, setDays] = useState<number[]>([]), [busy, setBusy] = useState(false), plan = usePlan(g), course = plan?.find(c => String(c.s) === s) || plan?.find(c => ownSubjects(user).includes(SUBJECTS[c.s])) || plan?.[0];
  if (error) return <Note bad>{error}</Note>; if (!table) return <Spin />;
  const put = async (slots: Slot[]) => { setBusy(true); try { await save({ ...table, slots }); return true } catch (e) { toast((e as Error).message, true); return false } finally { setBusy(false) } };
  return <><h1>Сабақ кестем</h1><p className="sub">Сынып, пән мен уақытты таңдап, өтетін күндерін белгілеңіз. Басты бет пен ҚТЖ күндерді осы кестеден алады.</p>
    <form className="form tform" onSubmit={async e => { e.preventDefault(); if (!course) return; if (!days.length) return toast('Кемінде бір күнді белгілеңіз.', true); if (await put([...table.slots, ...days.map(d => ({ d, t, g, l, s: course.s }))])) { setDays([]); toast('Кестеге қосылды') } }}>
      <Field label="Сынып"><select value={g} onChange={e => setG(+e.target.value)}>{GRADES.map(x => <option key={x} value={x}>{x}-сынып</option>)}</select></Field><Field label="Әрпі (болса)"><input value={l} maxLength={3} placeholder="А" onChange={e => setL(e.target.value)} /></Field>
      <Field label="Пән"><CourseSelect grade={g} plan={plan} value={course?.s} pick={(x, y) => { setG(x); setS(y) }} /></Field><Field label="Басталу уақыты"><input type="time" required value={t} onChange={e => setT(e.target.value)} /></Field>
      <div className="full field"><span>Күндері</span><div className="daypick" role="group" aria-label="Күндері">{SHORT.slice(0, 6).map((n, d) => <button type="button" key={d} aria-label={DAYS[d]} aria-pressed={days.includes(d)} onClick={() => setDays(x => x.includes(d) ? x.filter(y => y !== d) : [...x, d])}>{n}</button>)}</div></div>
      <div className="full"><button className="btn gold" disabled={busy || !course}><Plus size={18} />Кестеге қосу</button></div></form>
    {table.slots.length > 0 ? <div className="grid6">{DAYS.slice(0, 6).map((n, d) => { const list = table.slots.filter(x => x.d === d); return <section key={d} className={list.length ? '' : 'off'}><h2>{n}</h2><ul>{list.map((x, i) => <li key={i}><time>{x.t}</time><div><b>{x.g}{x.l && ` ${x.l}`}</b><span>{SUBJECTS[x.s]}</span></div><button className="icon" disabled={busy} aria-label={`${n}, ${x.t}, ${x.g}-сынып, ${SUBJECTS[x.s]}: өшіру`} onClick={() => put(table.slots.filter(y => y !== x))}><X size={17} /></button></li>)}{!list.length && <li className="nil">Сабақ жоқ</li>}</ul></section> })}</div> : <p className="empty">Кесте әзірге бос.</p>}
    {table.slots.length > 0 && <div className="row foot"><a className="btn" href="#/app">Бүгінгі сабақтарым</a><a className="btn plain" href="#/year">ҚТЖ жасау</a></div>}</>;
}
