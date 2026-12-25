// Games built from term–definition pairs.
import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle } from '../bank';
import type { GameProps } from './flat';
import { Lives, useEvery, useKey } from './ask';
import { beep, wordsOf } from './list';

export function Cards({ set, done }: GameProps) {
  const [deck, setDeck] = useState(() => shuffle(set.pairs)), [open, setOpen] = useState(false), first = useRef(new Set<string>()), missed = useRef(new Set<string>()), total = set.pairs.length, p = deck[0];
  const rate = (know: boolean) => {
    if (know) { if (!missed.current.has(p[0])) first.current.add(p[0]); beep('good') } else missed.current.add(p[0]);
    const d = know ? deck.slice(1) : [...deck.slice(1, 4), p, ...deck.slice(4)]; setOpen(false);
    if (d.length) setDeck(d); else done({ score: first.current.size, max: total, text: 'Бәрін жаттап шықтыңыз' });
  };
  return <div className="flips"><p className="ask">Қалғаны: {deck.length} / {total}</p><button className={'flip' + (open ? ' open' : '')} onClick={() => setOpen(!open)} aria-label={open ? p[1] : p[0]}><span>{p[0]}</span><span>{p[1]}</span></button>{open ? <div className="row"><button className="btn no" onClick={() => rate(false)}>Қайталаймын</button><button className="btn yes" onClick={() => rate(true)}>Білемін</button></div> : <p className="ask">Жауабын іштей айтып, картаны басыңыз.</p>}</div>;
}

export function Domino({ set, done }: GameProps) {
  const chain = useMemo(() => shuffle(set.pairs).slice(0, 8), [set]), n = chain.length, hand = useMemo(() => shuffle(chain.map((_, i) => i)), [chain]), [at, setAt] = useState(0), [bad, setBad] = useState(-1), slips = useRef(0);
  const put = (i: number) => {
    if (bad >= 0) return;
    if (i !== at) { beep('bad'); slips.current++; setBad(i); setTimeout(() => setBad(-1), 600); return }
    beep('good'); setAt(at + 1); if (at + 1 === n) setTimeout(() => done({ score: Math.max(0, n - slips.current), max: n, text: `Қате жүріс: ${slips.current}` }), 1000);
  };
  // Tile i carries the definition of term i and the next term, so the chain closes on «Мәре».
  const tile = (i: number) => <><span>{chain[i][1]}</span><b>{i + 1 < n ? chain[i + 1][0] : 'Мәре'}</b></>;
  return <div className="domino"><div className="chain" ref={e => { if (e) e.scrollLeft = e.scrollWidth }}><div className="tile"><span>Бастау</span><b>{chain[0][0]}</b></div>{chain.slice(0, at).map((_, i) => <div key={i} className="tile">{tile(i)}</div>)}</div>
    <p className="ask">{at < n ? <><b>{chain[at][0]}</b> ұғымының анықтамасы бар тасты таңдаңыз.</> : 'Тізбек аяқталды!'}</p><div className="hand">{hand.filter(i => i >= at).map(i => <button key={i} className={'tile' + (bad === i ? ' wrong' : '')} onClick={() => put(i)}>{tile(i)}</button>)}</div></div>;
}

export function Bingo({ set, done }: GameProps) {
  const pairs = useMemo(() => shuffle(set.pairs).slice(0, 8), [set]), board = useMemo(() => { const c: (number | null)[] = shuffle([...pairs.map((_, i) => i), ...Array(8 - pairs.length).fill(null)]); c.splice(4, 0, null); return c }, [pairs]), calls = useMemo(() => shuffle(pairs.map((_, i) => i)), [pairs]);
  const [k, setK] = useState(0), [got, setGot] = useState<number[]>([]), [bad, setBad] = useState(-1), end = useRef(false), on = (c: number) => board[c] === null || got.includes(board[c]!);
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], won = lines.find(l => l.every(on));
  const step = (g: number[], wins: boolean) => { if (wins || k + 1 === calls.length) { end.current = true; setTimeout(() => done({ score: g.length, max: k + 1, text: wins ? `Бинго! ${k + 1} шақыруда` : 'Бұл жолы қатар жиналмады' }), 1400) } else setK(k + 1) };
  const tap = (c: number) => { const i = board[c]; if (end.current || bad >= 0 || i === null || got.includes(i)) return; if (i === calls[k]) { beep('good'); const g = [...got, i]; setGot(g); step(g, lines.some(l => l.every(x => board[x] === null || g.includes(board[x]!)))) } else { beep('bad'); setBad(c); setTimeout(() => { setBad(-1); step(got, false) }, 1100) } };
  return <div className="bingo"><p className="ask">{k + 1}-шақыру</p><h2>{won ? 'Бинго!' : pairs[calls[k]][1]}</h2><div className="xo big">{board.map((i, c) => <button key={c} disabled={on(c)} className={(on(c) ? 'got' : '') + (won?.includes(c) ? ' win' : '') + (bad === c ? ' wrong' : bad >= 0 && i === calls[k] ? ' hint2' : '')} onClick={() => tap(c)}>{i === null ? '★' : pairs[i][0]}</button>)}</div></div>;
}

export function Rain({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(set.pairs).slice(0, 10), [set]), [n, setN] = useState(0), [y, setY] = useState(0), [state, setState] = useState<'' | 'ok' | 'miss'>(''), [bad, setBad] = useState<string[]>([]), hits = useRef(0), p = list[n];
  const drops = useMemo(() => shuffle([p[0], ...shuffle(set.pairs.filter(x => x[0] !== p[0])).slice(0, 3).map(x => x[0])]).map((t, i) => ({ t, x: i, late: Math.random() * .22 })), [n]);
  const end = (ok: boolean) => { beep(ok ? 'good' : 'bad'); if (ok) hits.current++; setState(ok ? 'ok' : 'miss'); setTimeout(() => { if (n + 1 === list.length) done({ score: hits.current, max: list.length }); else { setN(n + 1); setY(0); setBad([]); setState('') } }, ok ? 700 : 1900) };
  useEvery(50, () => { const v = y + .0052 + n * .00025; setY(v); if (v >= 1.22) end(false) }, state === '');
  return <div className="rain"><p className="ask">{n + 1} / {list.length}. Ұсталғаны: {hits.current}</p><h2>{p[1]}</h2><div className="skyfall">{drops.map(d => <button key={d.t} disabled={state !== '' || bad.includes(d.t)} className={state && d.t === p[0] ? 'right' : bad.includes(d.t) ? 'wrong' : ''} style={{ left: d.x * (100 / drops.length) + '%', width: 100 / drops.length + '%', top: Math.max(0, Math.min(1, y - d.late)) * 100 + '%', opacity: y < d.late ? 0 : undefined }} onClick={() => { if (d.t === p[0]) end(true); else { beep('bad'); setBad([...bad, d.t]); setY(y + .15) } }}><span>{d.t}</span></button>)}</div>{state === 'miss' && <p className="ask" role="status">Дұрысы: <b>{p[0]}</b></p>}</div>;
}

const plain = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
export function Type({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(set.pairs).slice(0, 12), [set]), [n, setN] = useState(0), [text, setText] = useState(''), [res, setRes] = useState<boolean | null>(null), [hint, setHint] = useState(0), hits = useRef(0), p = list[n];
  const next = () => { if (n + 1 === list.length) done({ score: hits.current, max: list.length }); else { setN(n + 1); setText(''); setRes(null); setHint(0) } };
  return <form className="word" onSubmit={e => { e.preventDefault(); if (res !== null) { next(); return } if (!text.trim()) return; const ok = plain(text) === plain(p[0]); if (ok) hits.current++; beep(ok ? 'good' : 'bad'); setRes(ok) }}><p>{n + 1} / {list.length}. Дұрыс: {hits.current}</p><h2>{p[1]}</h2><input className="typein" autoFocus key={n} readOnly={res !== null} value={text} maxLength={100} autoComplete="off" spellCheck={false} aria-label="Жауабыңыз" placeholder={hint ? [...p[0]].slice(0, hint).join('') + '…' : 'Жауабыңызды теріңіз'} onChange={e => setText(e.target.value)} />
    {res === null ? <div className="row mid"><button className="btn">Тексеру</button><button type="button" className="btn plain" disabled={hint >= [...p[0]].length - 1} onClick={() => setHint(hint + 1)}>Бір әріп көрсету</button></div> : <div className="why" role="status"><p><b>{res ? 'Дұрыс!' : 'Дәл емес.'}</b> Жауабы: {p[0]}</p><button className="btn">{n + 1 === list.length ? 'Нәтиже' : 'Келесі'}</button></div>}</form>;
}

const KK = 'АӘБВГҒДЕЁЖЗИЙКҚЛМНҢОӨПРСТУҰҮФХҺЦЧШЩЪЫІЬЭЮЯ', EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function Guess({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(wordsOf(set)).slice(0, 8), [set]), [n, setN] = useState(0), [tried, setTried] = useState<string[]>([]), hits = useRef(0), w = list[n], abc = /[A-Z]/.test(w.word) ? EN : KK, miss = tried.filter(l => !w.word.includes(l)).length, won = [...w.word].every(l => tried.includes(l)), lost = miss >= 6;
  const hit = (l: string) => { if (won || lost || tried.includes(l)) return; const t = [...tried, l]; setTried(t); const ok = w.word.includes(l); beep(ok ? 'good' : 'bad'); if ([...w.word].every(x => t.includes(x))) hits.current++ };
  useKey(e => { const l = e.key.toUpperCase(); if (l.length === 1 && abc.includes(l)) hit(l) });
  return <div className="word"><p>{n + 1} / {list.length} сөз. Табылғаны: {hits.current} <Lives n={6 - miss} of={6} /></p><h2>{w.clue}</h2><div className={'slots' + (won ? ' ok' : lost ? ' bad' : '')}>{[...w.word].map((l, i) => <button key={i} disabled aria-label={tried.includes(l) || lost ? l : 'Жасырын әріп'}>{tried.includes(l) || lost ? l : ''}</button>)}</div>{won || lost ? <div className="why" role="status"><p><b>{won ? 'Таптыңыз!' : `Жауабы: ${w.word}`}</b></p><button className="btn" autoFocus onClick={() => { if (n + 1 === list.length) done({ score: hits.current, max: list.length }); else { setN(n + 1); setTried([]) } }}>{n + 1 === list.length ? 'Нәтиже' : 'Келесі сөз'}</button></div> : <div className="abc">{[...abc].map(l => <button key={l} disabled={tried.includes(l)} className={tried.includes(l) ? w.word.includes(l) ? 'in' : 'out' : ''} onClick={() => hit(l)}>{l}</button>)}</div>}</div>;
}

type Placed = { word: string; clue: string; x: number; y: number; down: boolean; no: number };
function layout(words: { word: string; clue: string }[]) {
  let top: Placed[] = [];
  for (let t = 0; t < 30; t++) {
    const grid = new Map<string, string>(), out: Placed[] = [], key = (x: number, y: number) => x + ',' + y, order = shuffle(words).sort((a, b) => t % 2 ? 0 : b.word.length - a.word.length);
    const fits = (w: string, x: number, y: number, down: boolean) => {
      const dx = down ? 0 : 1, dy = down ? 1 : 0; let cross = 0;
      if (grid.has(key(x - dx, y - dy)) || grid.has(key(x + dx * w.length, y + dy * w.length))) return 0;
      for (let i = 0; i < w.length; i++) { const X = x + dx * i, Y = y + dy * i, g = grid.get(key(X, Y)); if (g) { if (g !== w[i]) return 0; cross++ } else if (grid.has(key(X + dy, Y + dx)) || grid.has(key(X - dy, Y - dx))) return 0 }
      return cross;
    };
    for (const w of order) {
      let spot: [number, number, boolean] | null = out.length ? null : [0, 0, false], score = 0;
      if (out.length) for (const [k, l] of grid) for (let i = 0; i < w.word.length; i++) if (w.word[i] === l) { const [x, y] = k.split(',').map(Number); for (const down of [true, false]) { const X = down ? x : x - i, Y = down ? y - i : y, c = fits(w.word, X, Y, down); if (c > score) { const xs = [...out.map(o => o.x), X], ys = [...out.map(o => o.y), Y], xe = [...out.map(o => o.x + (o.down ? 1 : o.word.length)), X + (down ? 1 : w.word.length)], ye = [...out.map(o => o.y + (o.down ? o.word.length : 1)), Y + (down ? w.word.length : 1)]; if (Math.max(...xe) - Math.min(...xs) <= 13 && Math.max(...ye) - Math.min(...ys) <= 13) { score = c; spot = [X, Y, down] } } } }
      if (spot) { const [x, y, down] = spot; [...w.word].forEach((l, i) => grid.set(key(x + (down ? 0 : i), y + (down ? i : 0)), l)); out.push({ ...w, x, y, down, no: 0 }) }
    }
    if (out.length > top.length) top = out;
    if (top.length === words.length) break;
  }
  const mx = Math.min(...top.map(p => p.x)), my = Math.min(...top.map(p => p.y)), starts = new Map<string, number>();
  top = top.map(p => ({ ...p, x: p.x - mx, y: p.y - my })).sort((a, b) => a.y - b.y || a.x - b.x);
  return top.map(p => { const k = p.x + ',' + p.y; if (!starts.has(k)) starts.set(k, starts.size + 1); return { ...p, no: starts.get(k)! } });
}
export function Cross({ set, done }: GameProps) {
  const words = useMemo(() => layout(shuffle(wordsOf(set)).slice(0, 10)), [set]), W = Math.max(...words.map(w => w.down ? w.x + 1 : w.x + w.word.length)), H = Math.max(...words.map(w => w.down ? w.y + w.word.length : w.y + 1));
  const sol = useMemo(() => { const m: Record<number, string> = {}; for (const w of words) [...w.word].forEach((l, i) => { m[(w.y + (w.down ? i : 0)) * W + w.x + (w.down ? 0 : i)] = l }); return m }, [words]);
  const [val, setVal] = useState<Record<number, string>>({}), [cur, setCur] = useState(0), [check, setCheck] = useState(false), helped = useRef(new Set<number>()), box = useRef<HTMLDivElement>(null), end = useRef(false);
  const cells = (w: Placed) => [...w.word].map((_, i) => (w.y + (w.down ? i : 0)) * W + w.x + (w.down ? 0 : i)), now = cells(words[cur]), ready = (w: Placed, v = val) => cells(w).every((c, i) => v[c] === w.word[i]);
  const focus = (c?: number) => c !== undefined && box.current?.querySelector<HTMLInputElement>(`[data-c="${c}"]`)?.focus();
  const save = (v: Record<number, string>) => { setVal(v); setCheck(false); if (!end.current && words.every(w => ready(w, v))) { end.current = true; setTimeout(() => done({ score: words.length - helped.current.size, max: words.length, text: helped.current.size ? `Көмекпен ашылғаны: ${helped.current.size}` : 'Көмексіз шештіңіз' }), 900) } };
  const type = (c: number, s: string) => { const l = [...s.toUpperCase()].filter(x => /\p{L}/u.test(x)).pop() || ''; save({ ...val, [c]: l }); if (l) focus(now[now.indexOf(c) + 1]) };
  const enter = (c: number) => { if (now.includes(c)) return; const k = words.findIndex(w => cells(w).includes(c)); if (k >= 0) setCur(k) };
  useEffect(() => { focus(now.find(c => !val[c]) ?? now[0]) }, [cur]);
  return <div className="cross"><div className="cgrid" ref={box} style={{ gridTemplateColumns: `repeat(${W},1fr)`, maxWidth: W * 46 }}>{Array.from({ length: W * H }, (_, c) => sol[c] ? <label key={c} className={(now.includes(c) ? 'now' : '') + (check && val[c] ? val[c] === sol[c] ? ' ok' : ' bad' : '')}>{words.some(w => w.y * W + w.x === c) && <small>{words.find(w => w.y * W + w.x === c)!.no}</small>}<input data-c={c} value={val[c] || ''} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-label={`${Math.floor(c / W) + 1}-қатар, ${c % W + 1}-баған`} onFocus={() => enter(c)} onChange={e => type(c, e.target.value)} onKeyDown={e => { if (e.key === 'Backspace' && !val[c]) { e.preventDefault(); focus(now[now.indexOf(c) - 1]) } }} /></label> : <i key={c} />)}</div>
    <div><p className="cur"><b>{words[cur].no}. {words[cur].down ? 'Тігінен' : 'Көлденең'}:</b> {words[cur].clue}</p><div className="row"><button className="btn" onClick={() => setCheck(true)}>Тексеру</button><button className="btn plain" onClick={() => { if (!ready(words[cur])) { helped.current.add(cur); const v = { ...val }; now.forEach((c, i) => { v[c] = words[cur].word[i] }); save(v) } }}>Сөзді ашу</button></div>
      {[false, true].map(d => words.some(w => w.down === d) && <div key={String(d)}><h3>{d ? 'Тігінен' : 'Көлденең'}</h3><ul>{words.map((w, i) => w.down === d && <li key={i}><button className={(i === cur ? 'on' : '') + (ready(w) ? ' got' : '')} onClick={() => setCur(i)}>{w.no}. {w.clue}</button></li>)}</ul></div>)}</div></div>;
}
