// Games built from term–definition pairs.
import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle } from '../bank';
import type { GameProps } from './flat';
import { wordsOf } from './list';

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
