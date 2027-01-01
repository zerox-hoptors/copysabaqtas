import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Loader2, X } from 'lucide-react';
import { MAX_SUBJECTS, splitSubjects } from '../shared/subjects.js';
import { lang, setLang, type Lang } from './lang';
import { ownSubjects, SUBJECTS, useApp, useRoute, useWords } from './api';

export const Logo = () => <span className="logo"><img src="/icon.svg?v=3" alt="" width="34" height="34" />Sabaq-time</span>;
/** The language of the site. The names stand in their own languages, so they never go through the dictionary. */
const TONGUES: [Lang, string, string][] = [['kk', 'ҚАЗ', 'Қазақша'], ['ru', 'РУС', 'Русский'], ['en', 'ENG', 'English']];
export const LangSwitch = () => <label className="langs"><span data-own>{TONGUES.find(x => x[0] === lang)![1]}</span><ChevronDown size={16} aria-hidden="true" /><select aria-label="Сайт тілі" value={lang} onChange={e => setLang(e.target.value as Lang)}>{TONGUES.map(([v, , name]) => <option key={v} value={v} lang={v} data-own>{name}</option>)}</select></label>;
export const Spin = ({ text = 'Жүктелуде…' }) => <p className="spin" role="status"><Loader2 className="turn" size={20} />{text}</p>;
export const Note = ({ children, bad }: { children: ReactNode; bad?: boolean }) => <p className={'note' + (bad ? ' bad' : '')} role={bad ? 'alert' : undefined}>{children}</p>;
/** Search text without the letters that a Russian keyboard lacks: «кмж» finds «ҚМЖ». */
const KZ: Record<string, string> = { қ: 'к', ә: 'а', ө: 'о', ү: 'у', ұ: 'у', і: 'и', ң: 'н', ғ: 'г', һ: 'х' };
export const plain = (s: string) => s.toLowerCase().replace(/[қәөүұіңғһ]/g, c => KZ[c]).trim();
/** Shows the first items of a long list; the rest open on demand. */
export function More<T>({ list, n, children }: { list: T[]; n: number; children: (part: T[]) => ReactNode }) {
  const [k, setK] = useState(n);
  return <>{children(list.slice(0, k))}{list.length > k && <button className="btn plain more1" onClick={() => setK(k + 20)}>Тағы көрсету ({list.length - k})</button>}</>;
}
export const Chips = <T extends string>({ label, value, set, items }: { label: string; value: T; set: (v: T) => void; items: readonly (readonly [T, string, number?])[] }) => <div className="chips" role="group" aria-label={label}>{items.map(([v, name, n]) => <button type="button" key={v} className="chip" aria-pressed={value === v} onClick={() => set(v)}>{name}{n !== undefined && <i>{n}</i>}</button>)}</div>;
export const Avatar = ({ name, photo, size = 40 }: { name: string; photo?: string; size?: number }) => photo ? <img className="avatar" src={photo} alt="" width={size} height={size} /> : <span className="avatar" style={{ width: size, height: size, fontSize: size * .4 }} aria-hidden="true">{name.trim()[0]?.toUpperCase() || '?'}</span>;
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
/** The teacher's own subjects stand first in every list. */
export const Subjects = ({ value, set, all }: { value: string; set: (s: string) => void; all?: string }) => {
  const own = ownSubjects(useApp()?.user), rest = SUBJECTS.filter(s => !own.includes(s)), list = (a: string[]) => a.map(s => <option key={s}>{s}</option>);
  return <select value={value} onChange={e => set(e.target.value)}>{all !== undefined && <option value="">{all}</option>}{own.length ? <><optgroup label="Менің пәндерім">{list(own)}</optgroup><optgroup label="Басқа пәндер">{list(rest)}</optgroup></> : list(SUBJECTS)}</select>;
};
/** Up to four subjects at once: tap one after another. */
export function SubjectsPick({ value, set, label = 'Пәндеріңіз' }: { value: string; set: (s: string) => void; label?: string }) {
  const own = splitSubjects(value), full = own.length >= MAX_SUBJECTS, names = [...own.filter(s => !SUBJECTS.includes(s)), ...SUBJECTS];
  return <div className="field"><span>{label}</span><details className="subpick"><summary>{own.length ? own.join(', ') : 'Таңдаңыз, 4 пәнге дейін'}</summary><div role="group" aria-label={label}>{names.map(s => { const on = own.includes(s); return <button key={s} type="button" aria-pressed={on} disabled={full && !on} onClick={() => set((on ? own.filter(x => x !== s) : [...own, s]).join(', '))}>{s}</button> })}</div>
    <p aria-live="polite">{full ? `${MAX_SUBJECTS} пән таңдалды. Басқасын қосу үшін біреуін алып тастаңыз.` : `${own.length}/${MAX_SUBJECTS} пән таңдалды`}</p></details></div>;
}
export const Grades = ({ value, set, from = 1 }: { value: number; set: (n: number) => void; from?: number }) => <select value={value} onChange={e => set(+e.target.value)}>{Array.from({ length: 12 - from }, (_, i) => <option key={i} value={i + from}>{i + from}-сынып</option>)}</select>;
export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal() }, []);
  return <dialog ref={ref} onClose={close} onMouseDown={e => { if (e.target === ref.current) ref.current?.close() }}><div className="modal"><header><h2>{title}</h2><button className="icon" aria-label="Жабу" onClick={() => ref.current?.close()}><X size={20} /></button></header>{children}</div></dialog>;
}

/** Turns the raw answer (JSON or Markdown) into readable lines. */
export function glimpse(raw: string) {
  const json = /^\s*(```(json)?\s*)?[{[]/.test(raw), open = (s: string) => s.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\[nrt]/g, ' ').replace(/\\(.)/g, '$1').replace(/\\$/, '');
  if (json) return [...raw.matchAll(/"((?:[^"\\]|\\.)*)("(\s*:)?|$)/g)].filter(m => !m[3] && (m[2] || /:\s*$/.test(raw.slice(0, m.index))) && /[\p{L}\d]/u.test(m[1]) && !/^[a-z]+$/.test(m[1])).map(m => open(m[1]).trim()).filter(Boolean);
  return raw.split('\n').map(l => l.replace(/^[\s#>*-]+|\*\*|^\s*\|?[-:| ]+\|?\s*$/g, '').replace(/<br\s*\/?>/g, ' ').replace(/\s*\|\s*/g, '  ').trim()).filter(Boolean);
}
/** The document appears while the AI is still writing it. */
export function Writing({ busy }: { busy: boolean }) {
  const raw = useWords(), box = useRef<HTMLDivElement>(null), lines = useMemo(() => busy ? glimpse(raw) : [], [raw, busy]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [lines]);
  const top = useRef<HTMLDivElement>(null); useEffect(() => { if (busy) top.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [busy, lines.length > 0]);
  if (!busy) return null;
  return <div className="writing full" ref={top}><p role="status"><Loader2 className="turn" size={18} />{lines.length ? 'ЖИ жазып жатыр' : 'ЖИ жазуға кірісті'}</p><div ref={box} aria-hidden="true">{lines.slice(-60).map((l, i, a) => <span key={lines.length - a.length + i}>{l}</span>)}</div></div>;
}
/** The page around the open sections for someone without an account. */
const LINKS = [['lessons', 'Сабақтар'], ['year', 'ҚТЖ'], ['books', 'Оқулықтар'], ['awards', 'Грамота'], ['labs', 'Зертхана'], ['arena', 'Ойындар'], ['ubt', 'ҰБТ'], ['olymp', 'Олимпиада']] as const;
/** The same black bar on every page that is open to all. */
export function TopBar() {
  const { user } = useApp(), [page] = useRoute(), here = page === 'lesson' ? 'lessons' : page === 'lab' ? 'labs' : page;
  return <header className="topbar"><a href="#/" className="home"><Logo /></a><nav aria-label="Бөлімдер">{LINKS.map(([p, n]) => <a key={p} href={'#/' + p} aria-current={here === p ? 'page' : undefined}>{n}</a>)}</nav><a className="btn dark joinbtn" href="#/join">Кодпен кіру</a><LangSwitch /><a className="btn gold" href={user ? '#/app' : '#/login'}>{user ? 'Кабинет' : 'Кіру'}</a></header>;
}
export const Open = ({ children }: { children: ReactNode }) => <div className="arena"><TopBar /><main className="work"><Suspense fallback={<Spin />}>{children}</Suspense></main></div>;

/** The administrator's word to everybody; it stays until the teacher closes it. */
export function NoticeBar({ n }: { n: { id: string; title: string; text: string } }) {
  const [gone, setGone] = useState(() => { try { return localStorage.getItem('notice') } catch { return '' } });
  return gone === n.id ? null : <div className="noticebar" role="status"><p><b>{n.title}</b> {n.text}</p><button className="icon" aria-label="Хабарландыруды жабу" onClick={() => { try { localStorage.setItem('notice', n.id) } catch { /* private window */ } setGone(n.id) }}><X size={18} /></button></div>;
}
