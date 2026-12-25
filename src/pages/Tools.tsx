import { useEffect, useRef, useState } from 'react';
import { shuffle } from '../bank';
import { beep } from '../games/list';
import { Field, Note } from '../ui';

export function Tools() {
  const [names, setNames] = useState(() => localStorage.getItem('names') || '');
  useEffect(() => localStorage.setItem('names', names), [names]);
  const list = [...new Set(names.split(/[\n,]+/).map(x => x.trim()).filter(Boolean))];
  return <><h1>Сынып құралдары</h1><div className="toolgrid"><Timer /><Grade /><section className="wide"><h2>Оқушылар тізімі</h2><Field label="Әр жолға бір оқушы" hint="Тізім тек осы браузерде сақталады, серверге жіберілмейді."><textarea rows={5} value={names} onChange={e => setNames(e.target.value)} /></Field><div className="pair"><Pick list={list} /><Groups list={list} /></div></section></div></>;
}
function Timer() {
  const [min, setMin] = useState(5), [left, setLeft] = useState(300), [on, setOn] = useState(false), end = useRef(0);
  useEffect(() => { if (!on) return; const t = setInterval(() => { const s = Math.max(0, Math.round((end.current - Date.now()) / 1000)); setLeft(s); if (!s) { setOn(false); beep('win') } }, 250); return () => clearInterval(t) }, [on]);
  const set = (m: number) => { setMin(m); setLeft(m * 60); setOn(false) };
  return <section className={'timer' + (left === 0 ? ' end' : '')}><h2>Таймер</h2><output>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</output><div className="row">{[1, 3, 5, 10, 20, 40].map(m => <button key={m} className="chip" aria-pressed={min === m} onClick={() => set(m)}>{m} мин</button>)}</div><div className="row"><button className="btn" onClick={() => { if (!on) end.current = Date.now() + (left || min * 60) * 1000; if (!left) setLeft(min * 60); setOn(!on) }}>{on ? 'Тоқтату' : 'Бастау'}</button><button className="btn plain" onClick={() => set(min)}>Басынан</button></div></section>;
}
function Grade() {
  const [fo, setFo] = useState(''), [sor, setSor] = useState([['', '']]), [soch, setSoch] = useState(['', '25']);
  const n = (s: string) => Number(s.replace(',', '.')), marks = fo.split(/[\s;]+|,(?=\s|\d)/).filter(Boolean).map(Number), avg = marks.reduce((a, b) => a + b, 0) / marks.length;
  const s = sor.filter(x => x[0] && x[1]), got = s.reduce((a, x) => a + n(x[0]), 0), max = s.reduce((a, x) => a + n(x[1]), 0);
  const bad = marks.some(m => !(m >= 1 && m <= 10)) || s.some(x => !(n(x[0]) >= 0 && n(x[0]) <= n(x[1]))) || (soch[0] !== '' && !(n(soch[0]) >= 0 && n(soch[0]) <= n(soch[1])));
  const full = marks.length > 0 && max > 0 && soch[0] !== '' && !bad, pct = full ? Math.round(avg / 10 * 25 + got / max * 25 + n(soch[0]) / n(soch[1]) * 50) : null;
  return <section><h2>Тоқсандық баға</h2><p className="sub">5–11-сынып: қалыптастырушы 25%, БЖБ 25%, ТЖБ 50%.</p><Field label="Күнделікті бағалар (1–10)"><input value={fo} placeholder="8 9 7 10" onChange={e => setFo(e.target.value)} /></Field>
    {sor.map((x, i) => <div className="score2" key={i}><Field label={`${i + 1}-БЖБ балы`}><input inputMode="numeric" value={x[0]} onChange={e => setSor(sor.map((y, k) => k === i ? [e.target.value, y[1]] : y))} /></Field><Field label="Ең жоғары балл"><input inputMode="numeric" value={x[1]} onChange={e => setSor(sor.map((y, k) => k === i ? [y[0], e.target.value] : y))} /></Field></div>)}{sor.length < 3 && <button className="btn plain" onClick={() => setSor([...sor, ['', '']])}>БЖБ қосу</button>}
    <div className="score2"><Field label="ТЖБ балы"><input inputMode="numeric" value={soch[0]} onChange={e => setSoch([e.target.value, soch[1]])} /></Field><Field label="Ең жоғары балл"><select value={soch[1]} onChange={e => setSoch([soch[0], e.target.value])}><option>25</option><option>30</option></select></Field></div>
    {bad ? <Note bad>Балл ең жоғары балдан аспауы, ал күнделікті баға 1–10 аралығында болуы керек.</Note> : pct === null ? <p className="sub">Барлық өрісті толтырсаңыз, баға шығады.</p> : <p className="result2" role="status"><b>{pct >= 85 ? 5 : pct >= 65 ? 4 : pct >= 40 ? 3 : 2}</b> {pct}%</p>}</section>;
}
function Pick({ list }: { list: string[] }) {
  const [who, setWho] = useState(''), [left, setLeft] = useState<string[]>([]), [spin, setSpin] = useState(false);
  const go = () => { const pool = left.filter(x => list.includes(x)), p = shuffle(pool.length ? pool : list), w = p[0]; let k = 0; setSpin(true); const t = setInterval(() => { setWho(list[Math.floor(Math.random() * list.length)]); if (++k > 14) { clearInterval(t); setWho(w); setLeft(p.slice(1)); setSpin(false); beep('good') } }, 70) };
  return <div><h3>Тақтаға кім шығады?</h3><p className={'who' + (spin ? ' spin2' : '')} aria-live="polite">{who || '—'}</p><button className="btn" disabled={list.length < 2 || spin} onClick={go}>Таңдау</button><small>Бәрі шығып болмайынша, ешкім қайталанбайды.</small></div>;
}
function Groups({ list }: { list: string[] }) {
  const [n, setN] = useState(3), [g, setG] = useState<string[][]>([]);
  return <div><h3>Топқа бөлу</h3><div className="row"><select aria-label="Топ саны" value={n} onChange={e => setN(+e.target.value)}>{[2, 3, 4, 5, 6, 7, 8].map(x => <option key={x} value={x}>{x} топ</option>)}</select><button className="btn" disabled={list.length < n} onClick={() => { const r: string[][] = Array.from({ length: n }, () => []); shuffle(list).forEach((x, i) => r[i % n].push(x)); setG(r) }}>Бөлу</button></div><ol className="groups">{g.map((x, i) => <li key={i}><b>{i + 1}-топ</b> {x.join(', ')}</li>)}</ol></div>;
}
