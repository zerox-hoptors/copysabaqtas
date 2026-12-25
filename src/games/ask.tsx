import { useEffect, useRef, useState, type ReactNode } from 'react';
import { shuffle, type Question } from '../bank';
import { beep } from './list';

/** Four answers; `off` hides some of them (50:50). */
export const Answers = ({ q, picked, choose, off = [], show }: { q: Question; picked: number | null; choose: (i: number) => void; off?: number[]; show?: (o: string) => ReactNode }) => <div className="answers">{q.options.map((o, i) => <button key={o} disabled={off.includes(i)} className={'a' + i + (off.includes(i) ? ' gone' : picked === null ? '' : i === q.answer ? ' right' : i === picked ? ' wrong' : ' dim')} onClick={() => picked === null && choose(i)}><b>{'ABCD'[i]}</b>{show ? show(o) : o}</button>)}</div>;
/** One question with its explanation. `then` runs after the pupils have read it. */
export function Ask({ q, head, then, off, extra, next = 'Келесі' }: { q: Question; head?: ReactNode; then: (ok: boolean) => void; off?: number[]; extra?: ReactNode; next?: string }) {
  const [picked, setPicked] = useState<number | null>(null), ok = picked === q.answer;
  return <div className="quiz">{head && <p>{head}</p>}<h2>{q.q}</h2><Answers q={q} picked={picked} off={off} choose={i => { setPicked(i); beep(i === q.answer ? 'good' : 'bad') }} />{picked === null ? extra : <div className="why" role="status"><p><b>{ok ? 'Дұрыс!' : 'Қате.'}</b> {q.why}</p><button className="btn" autoFocus onClick={() => then(ok)}>{next}</button></div>}</div>;
}
/** Questions that never run out: the deck is reshuffled when it ends. */
export function useDeck(list: Question[]) {
  const [d, set] = useState(() => ({ cards: shuffle(list), i: 0 }));
  return { q: d.cards[d.i], n: d.i, next: () => set(x => x.i + 1 < x.cards.length ? { ...x, i: x.i + 1 } : { cards: shuffle(x.cards), i: 0 }) };
}
export function useEvery(ms: number, f: () => void, on = true) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => { if (!on) return; const t = setInterval(() => ref.current(), ms); return () => clearInterval(t) }, [ms, on]);
}
export function useKey(f: (e: KeyboardEvent) => void) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => { const k = (e: KeyboardEvent) => ref.current(e); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, []);
}
export const TEAM = ['Қызыл', 'Көк', 'Жасыл', 'Сары'];
export function TeamCount({ text, set, max = 4 }: { text: string; set: (n: number) => void; max?: number }) {
  return <div className="setup"><h2>Неше топ ойнайды?</h2><p>{text}</p><div className="row">{[2, 3, 4].filter(n => n <= max).map(n => <button key={n} className="btn" onClick={() => set(n)}>{n} топ</button>)}</div></div>;
}
export const Score = ({ pts, turn }: { pts: (number | string)[]; turn: number }) => <div className="score">{pts.map((p, i) => <div key={i} className={'t' + i + (i === turn ? ' on' : '')}><span>{TEAM[i]} топ</span><b>{p}</b></div>)}</div>;
export const best = (pts: number[]) => { const m = Math.max(...pts), w = TEAM.filter((_, i) => pts[i] === m); return w.length > 1 ? `Тең түсті: ${w.join(', ')}` : `Жеңімпаз: ${w[0]} топ` };
/** Arrow buttons and swipes for snake and maze. */
export function Pad({ go }: { go: (d: number) => void }) {
  return <div className="pad">{['M12 19V5M6 11l6-6 6 6', 'M5 12h14M13 6l6 6-6 6', 'M12 5v14M6 13l6 6 6-6', 'M19 12H5M11 6l-6 6 6 6'].map((d, i) => <button key={i} className={'d' + i} aria-label={['Жоғары', 'Оңға', 'Төмен', 'Солға'][i]} onPointerDown={e => { e.preventDefault(); go(i) }}><svg viewBox="0 0 24 24"><path d={d} /></svg></button>)}</div>;
}
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function useArrows(go: (d: number) => void) {
  useKey(e => { const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key), w = ['KeyW', 'KeyD', 'KeyS', 'KeyA'].indexOf(e.code), k = d < 0 ? w : d; if (k >= 0) { e.preventDefault(); go(k) } });
  const from = useRef([0, 0]);
  return { onPointerDown: (e: React.PointerEvent) => { from.current = [e.clientX, e.clientY] }, onPointerUp: (e: React.PointerEvent) => { const x = e.clientX - from.current[0], y = e.clientY - from.current[1]; if (Math.max(Math.abs(x), Math.abs(y)) > 24) go(Math.abs(x) > Math.abs(y) ? x > 0 ? 1 : 3 : y > 0 ? 2 : 0) } };
}
export const Lives = ({ n, of }: { n: number; of: number }) => <span className="lives" role="img" aria-label={`Қалған мүмкіндік: ${n}`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? '' : 'out'} />)}</span>;
