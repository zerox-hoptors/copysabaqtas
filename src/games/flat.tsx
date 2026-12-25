import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle, type GameSet } from '../bank';
import { beep, wordsOf } from './list';

export type GameProps = { set: GameSet; done: (r: { score: number; max: number; text?: string }) => void };

export function Match({ set, done }: GameProps) {
  const [round, setRound] = useState(0), pairs = useMemo(() => shuffle(set.pairs), [set]);
  const part = useMemo(() => pairs.slice(round * 6, round * 6 + 6), [pairs, round]);
  const right = useMemo(() => shuffle(part), [part]);
  const [pick, setPick] = useState<string | null>(null), [ok, setOk] = useState<string[]>([]), [bad, setBad] = useState(''), [miss, setMiss] = useState(0);
  const choose = (p: [string, string]) => {
    if (pick === null) return;
    if (part.find(x => x[0] === pick)?.[1] === p[1]) {
      beep('good');
      const next = [...ok, pick]; setOk(next); setPick(null);
      if (next.length === part.length) setTimeout(() => {
        if ((round + 1) * 6 < pairs.length) { setRound(round + 1); setOk([]) }
        else done({ score: Math.max(0, pairs.length - miss), max: pairs.length, text: miss ? `Қате жұп: ${miss}` : 'Бірде-бір қате жоқ!' });
      }, 700);
    } else { beep('bad'); setMiss(miss + 1); setBad(p[1]); setTimeout(() => setBad(''), 450); setPick(null) }
  };
  return <div className="match"><p className="ask">Сол жақтан ұғымды, оң жақтан оның жұбын таңдаңыз</p><div className="cols">
    <div>{part.map(p => <button key={p[0]} disabled={ok.includes(p[0])} aria-pressed={pick === p[0]} onClick={() => setPick(p[0])}>{p[0]}</button>)}</div>
    <div>{right.map(p => <button key={p[1]} disabled={ok.includes(p[0])} className={bad === p[1] ? 'wrong' : ''} onClick={() => choose(p)}>{p[1]}</button>)}</div>
  </div></div>;
}

export function Memory({ set, done }: GameProps) {
  const cards = useMemo(() => { const p = shuffle(set.pairs).slice(0, 8); return shuffle(p.flatMap((x, i) => [{ i, text: x[0], term: true }, { i, text: x[1], term: false }])) }, [set]);
  const [open, setOpen] = useState<number[]>([]), [found, setFound] = useState<number[]>([]), [moves, setMoves] = useState(0), n = cards.length / 2;
  const flip = (k: number) => {
    if (open.length === 2 || open.includes(k)) return;
    const o = [...open, k]; setOpen(o);
    if (o.length < 2) return;
    setMoves(moves + 1);
    if (cards[o[0]].i === cards[o[1]].i) {
      beep('good'); const f = [...found, cards[k].i];
      setTimeout(() => { setFound(f); setOpen([]); if (f.length === n) done({ score: Math.max(1, n - Math.max(0, Math.floor((moves + 1 - n * 1.5) / 2))), max: n, text: `${moves + 1} жүріс` }) }, 550);
    } else setTimeout(() => setOpen([]), 1300);
  };
  return <><p className="ask">Жүріс: {moves}. Табылғаны: {found.length} / {n}</p><div className="memory">{cards.map((c, k) => { const up = open.includes(k) || found.includes(c.i); return <button key={k} className={(up ? 'up' : '') + (c.term ? ' term' : '') + (found.includes(c.i) ? ' found' : '')} disabled={found.includes(c.i)} aria-label={up ? c.text : `Жабық карта ${k + 1}`} onClick={() => flip(k)}>{up ? c.text : <svg viewBox="8 6 48 50" aria-hidden="true"><path d="M32 54V26M32 30C32 14 12 10 11 23c-.6 8 10 9 10 2M32 30c0-16 20-20 21-7 .6 8-10 9-10 2" /></svg>}</button> })}</div></>;
}

export function Quiz({ set, done }: GameProps) {
  const LIMIT = 20, list = useMemo(() => shuffle(set.questions), [set]);
  const [n, setN] = useState(0), [picked, setPicked] = useState<number | null>(null), [left, setLeft] = useState(LIMIT), score = useRef(0), hits = useRef(0), q = list[n];
  useEffect(() => {
    if (picked !== null) return;
    const t = setInterval(() => setLeft(x => { if (x <= 1) { clearInterval(t); setPicked(-1); beep('bad'); return 0 } return x - 1 }), 1000);
    return () => clearInterval(t);
  }, [n, picked]);
  const choose = (i: number) => { if (picked !== null) return; setPicked(i); if (i === q.answer) { score.current += 50 + left * 2; hits.current++; beep('good') } else beep('bad') };
  const next = () => { if (n + 1 === list.length) done({ score: hits.current, max: list.length, text: `${score.current} ұпай` }); else { setN(n + 1); setPicked(null); setLeft(LIMIT) } };
  return <div className="quiz"><div className="bar"><i style={{ width: left / LIMIT * 100 + '%' }} /></div><p>{n + 1} / {list.length} сұрақ. Ұпай: {score.current}</p><h2>{q.q}</h2>
    <div className="answers">{q.options.map((o, i) => <button key={o} className={'a' + i + (picked === null ? '' : i === q.answer ? ' right' : i === picked ? ' wrong' : ' dim')} onClick={() => choose(i)}><b>{'ABCD'[i]}</b>{o}</button>)}</div>
    {picked !== null && <div className="why" role="status"><p><b>{picked === q.answer ? 'Дұрыс!' : picked < 0 ? 'Уақыт бітті.' : 'Қате.'}</b> {q.why}</p><button className="btn" autoFocus onClick={next}>{n + 1 === list.length ? 'Нәтиже' : 'Келесі'}</button></div>}</div>;
}

export function Truth({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(set.questions).map(q => { const real = Math.random() < .5, shown = real ? q.answer : shuffle([0, 1, 2, 3].filter(i => i !== q.answer))[0]; return { ...q, real, shown } }), [set]);
  const [n, setN] = useState(0), [hits, setHits] = useState(0), [ans, setAns] = useState<boolean | null>(null), q = list[n];
  const choose = (v: boolean) => { if (ans !== null) return; setAns(v); const ok = v === q.real; beep(ok ? 'good' : 'bad'); if (ok) setHits(hits + 1) };
  return <div className="truth"><p>{n + 1} / {list.length}. Дұрыс: {hits}</p><h2>{q.q}</h2><p className="claim">{q.options[q.shown]}</p>
    {ans === null ? <div className="two"><button className="btn yes" onClick={() => choose(true)}>Рас</button><button className="btn no" onClick={() => choose(false)}>Жалған</button></div>
      : <div className="why" role="status"><p><b>{ans === q.real ? 'Дұрыс таптыңыз!' : 'Жоқ.'}</b> Дұрыс жауабы: {q.options[q.answer]}. {q.why}</p><button className="btn" autoFocus onClick={() => { if (n + 1 === list.length) done({ score: hits, max: list.length }); else { setN(n + 1); setAns(null) } }}>{n + 1 === list.length ? 'Нәтиже' : 'Келесі'}</button></div>}</div>;
}

export function Word({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(wordsOf(set)), [set]), [n, setN] = useState(0), [hits, setHits] = useState(0), [help, setHelp] = useState(false), [state, setState] = useState(''), w = list[n];
  const tiles = useMemo(() => { let t = shuffle([...w.word]); for (let i = 0; i < 9 && t.join('') === w.word; i++) t = shuffle(t); return t }, [w]);
  const [used, setUsed] = useState<number[]>([]);
  const next = (h: number) => setTimeout(() => { if (n + 1 === list.length) done({ score: h, max: list.length }); else { setN(n + 1); setUsed([]); setHelp(false); setState('') } }, 900);
  const add = (i: number) => {
    if (state === 'ok') return;
    const u = [...used, i]; setUsed(u); setState('');
    if (u.length < tiles.length) return;
    if (u.map(x => tiles[x]).join('') === w.word) { beep('good'); setState('ok'); const h = hits + (help ? 0 : 1); setHits(h); next(h) } else { beep('bad'); setState('bad'); setTimeout(() => { setUsed([]); setState('') }, 700) }
  };
  return <div className="word"><p>{n + 1} / {list.length} сөз. Өз бетімен: {hits}</p><h2>{w.clue}</h2>
    <div className={'slots ' + state}>{tiles.map((_, i) => <button key={i} aria-label={used[i] === undefined ? 'Бос орын' : 'Әріпті қайтару: ' + tiles[used[i]]} disabled={used[i] === undefined || state !== ''} onClick={() => setUsed(used.filter((_, k) => k !== i))}>{used[i] === undefined ? '' : tiles[used[i]]}</button>)}</div>
    <div className="tiles">{tiles.map((t, i) => <button key={i} disabled={used.includes(i)} onClick={() => add(i)}>{t}</button>)}</div>
    <button className="btn plain" onClick={() => { setHelp(true); setUsed([]) }}>{help ? `Жауабы: ${w.word}` : 'Жауабын көрсету'}</button></div>;
}

export function Search({ set, done }: GameProps) {
  const N = 11;
  const { grid, words } = useMemo(() => {
    const words: { word: string; clue: string; cells: number[] }[] = [], grid: string[] = Array(N * N).fill('');
    for (const w of shuffle(wordsOf(set, N)).slice(0, 7)) for (let t = 0; t < 300; t++) {
      const [dx, dy] = [[1, 0], [0, 1], [1, 1]][t % 3], L = w.word.length, x = Math.floor(Math.random() * (N - dx * (L - 1))), y = Math.floor(Math.random() * (N - dy * (L - 1)));
      const cells = [...w.word].map((_, i) => (y + dy * i) * N + x + dx * i);
      if (cells.every((c, i) => !grid[c] || grid[c] === w.word[i])) { cells.forEach((c, i) => { grid[c] = w.word[i] }); words.push({ ...w, cells }); break }
    }
    const abc = [...(words.map(w => w.word).join('') || 'АБВ')];
    return { grid: grid.map(c => c || abc[Math.floor(Math.random() * abc.length)]), words };
  }, [set]);
  const [from, setFrom] = useState<number | null>(null), [to, setTo] = useState<number | null>(null), [found, setFound] = useState<string[]>([]), start = useRef(Date.now());
  const line = (a: number, b: number) => { const x = a % N, y = Math.floor(a / N), dx = b % N - x, dy = Math.floor(b / N) - y, L = Math.max(Math.abs(dx), Math.abs(dy)); return dx && dy && Math.abs(dx) !== Math.abs(dy) ? [a] : Array.from({ length: L + 1 }, (_, i) => (y + Math.sign(dy) * i) * N + x + Math.sign(dx) * i) };
  const sel = from === null ? [] : line(from, to ?? from), hit = words.filter(w => found.includes(w.word)).flatMap(w => w.cells);
  const end = (b: number) => {
    if (from === null) return;
    if (from === b) { setTo(null); return } // first tap: wait for the last letter
    const s = line(from, b), t = s.map(c => grid[c]).join(''), r = [...t].reverse().join(''), w = words.find(w => (w.word === t || w.word === r) && !found.includes(w.word));
    setFrom(null); setTo(null);
    if (w) { beep('good'); const f = [...found, w.word]; setFound(f); if (f.length === words.length) setTimeout(() => done({ score: f.length, max: f.length, text: `${Math.round((Date.now() - start.current) / 1000)} секунд` }), 800) }
  };
  const cellAt = (e: React.PointerEvent) => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-c]')?.dataset.c; return c === undefined ? null : +c };
  return <div className="search"><div className="grid" style={{ gridTemplateColumns: `repeat(${N},1fr)` }}
    onPointerDown={e => { const c = cellAt(e); if (c === null) return; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); if (from !== null && from !== c) end(c); else { setFrom(c); setTo(c) } }}
    onPointerMove={e => { if (from !== null && e.buttons) { const c = cellAt(e); if (c !== null) setTo(c) } }}
    onPointerUp={e => { const c = cellAt(e); if (c !== null && from !== null && c !== from) end(c) }}>
    {grid.map((g, c) => <span key={c} data-c={c} className={(hit.includes(c) ? 'hit ' : '') + (sel.includes(c) ? 'sel' : '')}>{g}</span>)}</div>
    <div><p>Бірінші әріптен соңғысына дейін сызыңыз немесе екеуін түртіңіз.</p><ol>{words.map(w => <li key={w.word} className={found.includes(w.word) ? 'got' : ''}>{w.clue}<b>{found.includes(w.word) ? w.word : '•'.repeat(w.word.length)}</b></li>)}</ol></div></div>;
}

export function Teams({ set, done }: GameProps) {
  const list = useMemo(() => shuffle(set.questions).slice(0, 20), [set]);
  const [names, setNames] = useState(['1-топ', '2-топ']), [on, setOn] = useState(false), [pts, setPts] = useState([0, 0, 0, 0]), [turn, setTurn] = useState(0), [used, setUsed] = useState<number[]>([]), [cur, setCur] = useState<number | null>(null), [pick, setPick] = useState<number | null>(null);
  const cost = (i: number) => (i % 5 + 1) * 100;
  if (!on) return <form className="setup" onSubmit={e => { e.preventDefault(); setOn(true) }}><h2>Топтар</h2>{names.map((n, i) => <input key={i} aria-label={`${i + 1}-топтың атауы`} value={n} maxLength={24} required onChange={e => setNames(names.map((x, k) => k === i ? e.target.value : x))} />)}<div className="row"><button type="button" className="btn plain" disabled={names.length === 4} onClick={() => setNames([...names, `${names.length + 1}-топ`])}>Топ қосу</button><button type="button" className="btn plain" disabled={names.length === 2} onClick={() => setNames(names.slice(0, -1))}>Азайту</button><button className="btn">Бастау</button></div></form>;
  const q = cur === null ? null : list[cur];
  const answer = (i: number) => { if (pick !== null) return; setPick(i); const ok = i === q!.answer; beep(ok ? 'good' : 'bad'); if (ok) setPts(pts.map((p, k) => k === turn ? p + cost(cur!) : p)) };
  const next = () => { const u = [...used, cur!]; setUsed(u); setCur(null); setPick(null); if (u.length === list.length) { const best = Math.max(...pts), w = names.filter((_, i) => pts[i] === best); done({ score: best, max: 0, text: w.length > 1 ? `Тең түсті: ${w.join(', ')}` : `Жеңімпаз: ${w[0]}` }) } else setTurn((turn + 1) % names.length) };
  return <div className="teams"><div className="score">{names.map((n, i) => <div key={i} className={i === turn ? 'on' : ''}><span>{n}</span><b>{pts[i]}</b></div>)}</div>
    {q ? <div className="quiz"><p>{names[turn]}: {cost(cur!)} ұпайлық сұрақ</p><h2>{q.q}</h2><div className="answers">{q.options.map((o, i) => <button key={o} className={'a' + i + (pick === null ? '' : i === q.answer ? ' right' : i === pick ? ' wrong' : ' dim')} onClick={() => answer(i)}><b>{'ABCD'[i]}</b>{o}</button>)}</div>{pick !== null && <div className="why" role="status"><p>{q.why}</p><button className="btn" autoFocus onClick={next}>Келесі топ</button></div>}</div>
      : <><p className="ask">Кезек: <b>{names[turn]}</b>. Сұрақ таңдаңыз.</p><div className="board">{list.map((_, i) => <button key={i} disabled={used.includes(i)} onClick={() => setCur(i)}>{cost(i)}</button>)}</div></>}</div>;
}
