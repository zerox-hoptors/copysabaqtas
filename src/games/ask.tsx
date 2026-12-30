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
export function useKey(f: (e: KeyboardEvent) => void) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => { const k = (e: KeyboardEvent) => ref.current(e); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, []);
}
export const TEAM = ['Қызыл', 'Көк', 'Жасыл', 'Сары'];
export const best = (pts: number[]) => { const m = Math.max(...pts), w = TEAM.filter((_, i) => pts[i] === m); return w.length > 1 ? `Тең түсті: ${w.join(', ')}` : `Жеңімпаз: ${w[0]} топ` };
