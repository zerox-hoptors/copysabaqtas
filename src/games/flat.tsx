import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle, type GameSet } from '../bank';
import { beep } from './list';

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
