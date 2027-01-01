import { useState } from 'react';
import { Star } from 'lucide-react';
import { call, date, useApp, useLoad } from '../api';
import { Note, Spin } from '../ui';

type Got = { stars: number; note: string; average?: number; count?: number };
export type RateKind = 'site' | 'chat' | 'exam' | 'check' | 'analysis' | 'practice' | 'ailesson' | 'lesson' | 'test' | 'lab';
const WORDS = ['Мүлде ұнамады', 'Нашар', 'Орташа', 'Жақсы', 'Өте жақсы'];
const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`5-тен ${n}`}>{WORDS.map((_, i) => <Star key={i} size={18} className={i < n ? 'on' : ''} />)}</span>;

/** Five stars, saved at a press, then room for a few words. A guest sees nothing. */
export const Rate = (p: { kind: RateKind; id?: string; title: string; once?: boolean }) => useApp().user ? <Box key={p.kind + p.id} {...p} /> : null;
function Box({ kind, id = '', title, once }: { kind: RateKind; id?: string; title: string; once?: boolean }) {
  const { toast } = useApp(), { data } = useLoad<Got>(`rate?kind=${kind}&ref=${encodeURIComponent(id)}`), [set, setSet] = useState<{ stars: number; note: string } | null>(null), [text, setText] = useState<string | null>(null), [busy, setBusy] = useState(false);
  if (!data || (once && data.stars)) return null;
  const now = set || data, note = text ?? now.note;
  const save = async (stars: number, words: string) => { setBusy(true); try { await call('POST', 'rate', { kind, ref: id, stars, note: words }); setSet({ stars, note: words.trim() }); toast('Рахмет, бағаңыз сақталды') } catch (e) { toast((e as Error).message, true) } setBusy(false) };
  return <section className="rate" aria-label={title}><div><b>{title}</b>{data.average && <small>{`Мұғалімдердің бағасы: ${data.average}, ${data.count} адам`}</small>}</div>
    <div className="stars" role="group" aria-label="Жұлдыз саны">{WORDS.map((w, i) => <button key={w} type="button" disabled={busy} aria-pressed={now.stars === i + 1} aria-label={`${i + 1} жұлдыз: ${w}`} title={w} className={i < now.stars ? 'on' : ''} onClick={() => void save(i + 1, note)}><Star size={30} /></button>)}<span>{now.stars ? WORDS[now.stars - 1] : ''}</span></div>
    {now.stars > 0 && <form onSubmit={e => { e.preventDefault(); void save(now.stars, note) }}><label>{now.stars < 4 ? 'Не ұнамады? Қысқаша жазыңыз' : 'Пікіріңіз (міндетті емес)'}<textarea rows={2} maxLength={500} value={note} onChange={e => setText(e.target.value)} /></label><small>Пікірді сайттың әкімшісі оқиды. Оқушының аты-жөнін жазбаңыз.</small>{note.trim() !== now.note && <button className="btn" disabled={busy}>Пікірді жіберу</button>}</form>}</section>;
}

const NAMES: Record<RateKind, string> = { site: 'Сайттың өзі', chat: 'ЖИ көмекші', exam: 'ЖИ жазған БЖБ, ТЖБ', check: 'Дәптер тексеру', analysis: 'БЖБ, ТЖБ талдауы', practice: 'Жаттығу сұрақтары', ailesson: 'ЖИ жазған сабақ', lesson: 'Дайын сабақ', test: 'Дайын БЖБ, ТЖБ', lab: '3D тәжірибе' };
const SHOW = [['', 'Бәрі'], ['note', 'Пікірі бар'], ['low', '1–3 жұлдыз']] as const;
const linkOf = (k: RateKind, ref: string) => k === 'lab' ? '#/lab/' + ref : ['ailesson', 'lesson', 'test'].includes(k) ? '#/lesson/' + ref : '';
/** The administrator's page of voices. */
export function Reviews() {
  const [show, setShow] = useState(''), { data, error } = useLoad<{ kinds: { kind: RateKind; n: number; average: number; low: number }[]; list: { kind: RateKind; ref: string; stars: number; note: string; created: number; name: string }[] }>('desk/ratings?show=' + show);
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />;
  if (!data.kinds.length) return <p className="empty">Әзірге ешкім баға қойған жоқ.</p>;
  return <><table className="ratesum"><thead><tr><th>Не бағаланды</th><th>Орташа</th><th>Баға саны</th><th>1–3 жұлдыз</th></tr></thead><tbody>{data.kinds.sort((a, b) => a.average - b.average).map(k => <tr key={k.kind}><th>{NAMES[k.kind]}</th><td><b>{k.average}</b></td><td>{k.n}</td><td>{k.low}</td></tr>)}</tbody></table>
    <div className="chips" role="group" aria-label="Сүзгі">{SHOW.map(([k, n]) => <button key={k} className="chip" aria-pressed={show === k} onClick={() => setShow(k)}>{n}</button>)}</div>
    {data.list.length ? <ul className="cards">{data.list.map(r => <li key={r.kind + r.ref + r.name + r.created}><div><Stars n={r.stars} /><b>{NAMES[r.kind]}</b>{r.note && <p data-own>{r.note}</p>}<small><span data-own>{r.name}</span>, {date(r.created)}</small></div>{linkOf(r.kind, r.ref) && <div className="row"><a className="btn plain" href={linkOf(r.kind, r.ref)}>Ашып көру</a></div>}</li>)}</ul> : <p className="empty">Мұндай пікір жоқ.</p>}</>;
}
