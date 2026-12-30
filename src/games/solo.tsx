// Question games for one player or the whole class together.
import { useMemo, useRef, useState } from 'react';
import { shuffle } from '../bank';
import type { GameProps } from './flat';
import { Ask } from './ask';

export function Million({ set, done }: GameProps) {
  const all = useMemo(() => shuffle(set.questions), [set]), max = Math.min(10, all.length), [n, setN] = useState(0), [list, setList] = useState(() => all.slice(0, max)), spare = useRef(all.slice(max)), [used, setUsed] = useState<string[]>([]), [off, setOff] = useState<number[]>([]), [hall, setHall] = useState<number[] | null>(null), q = list[n];
  const prize = (i: number) => [100, 200, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000][10 - max + i].toLocaleString('ru-RU'), clear = () => { setOff([]); setHall(null) };
  const half = () => { setUsed([...used, '50']); setOff(shuffle([0, 1, 2, 3].filter(i => i !== q.answer)).slice(0, 2)) };
  const ask = () => { setUsed([...used, 'hall']); const live = [0, 1, 2, 3].filter(i => !off.includes(i)), raw = live.map(i => (i === q.answer ? 2.2 : .5) + Math.random()), sum = raw.reduce((a, b) => a + b), r = [0, 0, 0, 0]; live.forEach((i, k) => { r[i] = Math.round(raw[k] / sum * 100) }); setHall(r) };
  const swap = () => { setUsed([...used, 'swap']); clear(); const s = spare.current.shift(); if (s) setList(list.map((x, i) => i === n ? s : x)) };
  return <div className="million"><div><Ask key={n + q.q} q={q} off={off} head={`${n + 1}-сұрақ. Құны: ${prize(n)}`} next={n + 1 === max ? 'Нәтиже' : 'Келесі'} then={ok => { if (!ok || n + 1 === max) done({ score: ok ? n + 1 : n, max, text: ok ? 'Миллионер атандыңыз!' : n ? `Жинағаныңыз: ${prize(n - 1)} ұпай` : 'Бірінші сұрақтан сүріндіңіз.' }); else { setN(n + 1); clear() } }}
    extra={<><div className="row helps"><button className="btn plain" disabled={used.includes('50')} onClick={half}>50 : 50</button><button className="btn plain" disabled={used.includes('hall')} onClick={ask}>Зал көмегі</button><button className="btn plain" disabled={used.includes('swap') || !spare.current.length} onClick={swap}>Сұрақ ауыстыру</button></div>{hall && <div className="hall" role="img" aria-label={hall.map((h, i) => `${'ABCD'[i]} ${h}%`).join(', ')}>{hall.map((h, i) => <div key={i}><i style={{ height: h * 1.1 + 'px' }} className={'a' + i} /><span>{'ABCD'[i]} {h}%</span></div>)}</div>}</>} /></div>
    <ol reversed className="stairs">{Array.from({ length: max }, (_, k) => max - 1 - k).map(i => <li key={i} className={i === n ? 'on' : i < n ? 'was' : ''}>{prize(i)}</li>)}</ol></div>;
}
