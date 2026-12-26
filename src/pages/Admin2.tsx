import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { GRADES } from '../../shared/price.js';
import { hasTerm, lessonsOf, testsOf, type Course } from '../../shared/plan.js';
import { call, date, useApp, useLoad } from '../api';
import { steady } from '../media/steady';
import { Field, Grades, Modal, Note, Spin } from '../ui';
import { title, usePlan } from '../plans';
import { about, Picker, tenge, type Order } from './Price';

/** Transfers that teachers have reported. The administrator looks into Kaspi and answers. */
export function Payments({ changed }: { changed: () => void }) {
  const { toast } = useApp(), { data, error, reload } = useLoad<{ orders: Order[] }>('orders'), [busy, setBusy] = useState(''), [pic, setPic] = useState('');
  const decide = async (o: Order, approve: boolean) => {
    const note = approve ? '' : prompt('Неге қабылданбады? Ұстаз осыны көреді.', 'Каспиде төлем табылмады.'); if (note === null) return;
    if (approve && !confirm(`Каспиге ${tenge(o.amount)} түскенін тексердіңіз бе? Код: ${o.code}, жіберуші: ${o.payer}.`)) return;
    setBusy(o.id); try { await call('POST', 'orders', { id: o.id, approve, note }); toast(approve ? 'Сынып ашылды' : 'Төлем қабылданбады') } catch (e) { toast((e as Error).message, true) } setBusy(''); reload(); changed();
  };
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />;
  return <>{data.orders.length ? <ul className="cards">{data.orders.map(o => <li key={o.id} className={o.status}><div><b>{tenge(o.amount)}, код {o.code}</b><span>{o.name}, {o.email}</span><span>{about(o)}{o.amount > 0 && `. Каспиде жіберуші: ${o.payer}`}</span>{o.promo && <span>Промокод {o.promo}, −{o.off} %</span>}{o.note && <p>{o.note}</p>}<small>{date(o.sent)}{o.status === 'paid' && '. Ашылды'}{o.status === 'rejected' && '. Қабылданбады'}</small></div>
    <div className="row">{o.receipt > 0 && <button className="btn plain" onClick={() => call<{ receipt: string }>('GET', 'receipt?id=' + o.id).then(r => setPic(r.receipt), e => toast(e.message, true))}>Чекті көру</button>}{o.status === 'sent' && <><button className="btn" disabled={Boolean(busy)} onClick={() => decide(o, true)}><Check size={18} />Ақша түсті, ашу</button><button className="btn plain" disabled={Boolean(busy)} onClick={() => decide(o, false)}>Қабылдамау</button></>}</div></li>)}</ul> : <p className="empty">Төлем жоқ. Ұстаз «Төледім» дегенде осында шығады.</p>}
    {pic && <Modal title="Чек" close={() => setPic('')}><img src={pic} alt="Төлем чегі" /></Modal>}</>;
}
/** Opens or closes grades by hand, for cash, gifts and mistakes. */
export function Access({ who, close }: { who: { id: string; name: string }; close: () => void }) {
  const { toast } = useApp(), [open, setOpen] = useState<Record<string, number> | null>(null), run = (p: Promise<{ access: Record<string, number> }>, ok = '') => p.then(r => { setOpen(r.access); if (ok) toast(ok) }, e => toast(e.message, true));
  useEffect(() => { run(call('GET', 'access?user=' + who.id)) }, [who.id]);
  return <Modal title={`${who.name}: жазылым`} close={close}>{!open ? <Spin /> : Object.keys(open).length ? <ul className="cards">{Object.entries(open).map(([g, t]) => <li key={g}><div><b>{g}-сынып</b><small>{date(t)} дейін</small></div><button className="icon" aria-label={`${g}-сыныпты жабу`} onClick={() => { if (confirm(`${g}-сынып жабылсын ба?`)) run(call('DELETE', 'access', { user: who.id, grade: +g }), 'Сынып жабылды') }}><Trash2 size={18} /></button></li>)}</ul> : <p>Ашық сынып жоқ.</p>}
    <p>Каспиден бөлек төлегендерге қолмен ашасыз. Бар мерзімнің үстіне қосылады.</p><Picker action={(grades, period) => <button className="btn gold" disabled={!grades.length} onClick={() => run(call('POST', 'access', { user: who.id, grades, period }), 'Сынып ашылды')}>Ашу</button>} /></Modal>;
}
export function Notes() {
  const { data, reload } = useLoad<{ notes: { id: string; lesson: string; text: string; topic: string; place: string; name: string; created: number }[] }>('lesson-notes'), { toast } = useApp();
  return <><h2>Ұстаздар тапқан қателер</h2>{!data ? <Spin /> : data.notes.length ? <ul className="cards">{data.notes.map(n => <li key={n.id}><div><b><a href={'#/lesson/' + n.lesson}>{n.topic}</a></b><span>{n.place}</span><p>{n.text}</p><small>{n.name}, {date(n.created)}</small></div><button className="btn plain" onClick={() => call('POST', 'lesson-notes', { id: n.id }).then(reload, e => toast(e.message, true))}>Қаралды</button></li>)}</ul> : <p className="empty">Хабарлама жоқ.</p>}</>;
}
/** Writes a whole subject ahead of time, so that teachers never wait. */
/** All that the site can prepare for one course: lessons, section tests (БЖБ) and term tests (ТЖБ). */
const everyId = (grade: number, c: Course) => { const all = lessonsOf(grade, c); return [...all.flatMap(x => x.lessons.map(l => l.id)), ...testsOf(grade, c).map(t => t.id), ...(hasTerm(c.s) && grade >= 2 ? [...new Set(all.map(x => x.term))].map(t => `${grade}-${c.s}-t${t}`) : [])] };
export function Prepare() {
  const { status } = useApp(), [grade, setGrade] = useState(5), [s, setS] = useState(''), plan = usePlan(grade), { data, reload } = useLoad<{ ready: string[] }>('lessons?grade=' + grade), [at, setAt] = useState<{ n: number; all: number; bad: number } | null>(null), [wait, setWait] = useState(''), [error, setError] = useState(''), alive = useRef(true), go = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; go.current = false } }, []);
  const c = plan?.find(x => String(x.s) === s) || plan?.[0], ids = c ? everyId(grade, c) : [], left = ids.filter(id => !data?.ready.includes(id)), on = Boolean(at);
  const run = async () => {
    const list = [...left]; let n = 0, bad = 0, next = 0; go.current = true; setError(''); setAt({ n, all: list.length, bad });
    const work = async () => { for (let i = next++; i < list.length && go.current; i = next++) { try { await steady(() => call('POST', 'lesson', { id: list[i] }), setWait, () => go.current) } catch (e) { bad++; setError((e as Error).message); if (bad >= 5) go.current = false } n++; if (alive.current) setAt({ n, all: list.length, bad }) } };
    await Promise.all([work(), work()]); if (alive.current) { setAt(null); setWait(''); reload() } go.current = false;
  };
  return <><h2>Сабақтарды алдын ала дайындау</h2><p className="sub">Дайын тұрған сабақ ұстазға бірден ашылады. Дайындау кезінде бұл бетті жаппаңыз.</p><div className="form"><Field label="Сынып"><Grades value={grade} set={g => { if (!on) setGrade(g) }} /></Field><Field label="Пән"><select disabled={on} value={c ? String(c.s) : ''} onChange={e => setS(e.target.value)}>{plan?.map(x => <option key={x.s} value={x.s}>{title(x)}</option>)}</select></Field></div>
    {data && c && <p className="prep"><b>{ids.length - left.length} / {ids.length}</b> дайын. Сабақтармен бірге БЖБ мен ТЖБ да саналады.</p>}{at && <><progress max={at.all} value={at.n} /><p aria-live="polite">{at.n} / {at.all}{at.bad > 0 && `, қате: ${at.bad}`}</p></>}{wait && <Note>{wait}</Note>}{error && <Note bad>{error}</Note>}
    <div className="row"><button className="btn" disabled={on || !left.length || !status.ai || !GRADES.includes(grade)} onClick={run}>{on && <Loader2 className="turn" size={18} />}{on ? 'Дайындалуда…' : 'Қалғанын дайындау'}</button>{on && <button className="btn plain" onClick={() => { go.current = false }}>Тоқтату</button>}</div></>;
}
