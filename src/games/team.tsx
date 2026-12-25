// Games for two to four teams at one screen.
import { useEffect, useRef, useState } from 'react';
import type { GameProps } from './flat';
import { Ask, best, Score, TEAM, TeamCount, useDeck, useEvery } from './ask';
import { beep } from './list';
import { PIC, Skin, Viper } from './Skin';

export function Tug({ set, done }: GameProps) {
  const [pos, setPos] = useState(0), NEED = 5, over = Math.abs(pos) >= NEED;
  useEffect(() => { if (!over) return; const t = setTimeout(() => done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[pos < 0 ? 0 : 1]} топ` }), 1600); return () => clearTimeout(t) }, [over]);
  // The hands are drawn once more over the rope, so that they hold it.
  const men = (hands: boolean) => [80, 142, 204, 720, 658, 596].map((x, i) => <image key={x} href={PIC.man[i < 3 ? 0 : 1]} width="150" height="150" transform={`translate(${x} 0) scale(${i < 3 ? 1 : -1} 1) translate(-75 -2)`} clipPath={hands ? 'url(#hands)' : undefined} />);
  return <div className="tug"><svg viewBox="0 0 800 150" role="img" aria-label={`Арқан ${pos < 0 ? 'қызыл' : pos > 0 ? 'көк' : 'ортада'} жақта`}><defs><Skin id="braid" kind="hair" color="#c99a5e" size={16} turn={62} /><Skin id="yard" kind="grass" color="#7fae4c" size={90} /><clipPath id="hands"><rect x="87" y="42" width="34" height="22" /></clipPath><linearGradient id="round" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopOpacity="0" /><stop offset="1" stopOpacity=".5" /></linearGradient></defs><rect y="124" width="800" height="26" rx="8" fill="url(#yard)" /><path d="M400 26v112" stroke="#fff" strokeWidth="3" strokeDasharray="7 7" /><path d={`M${400 - NEED * 34} 122v24M${400 + NEED * 34} 122v24`} stroke="#fff" strokeWidth="5" /><g className="rope" style={{ transform: `translateX(${pos * 34}px)` }}>{men(false)}<rect x="40" y="49.500" width="720" height="8" rx="4" fill="url(#braid)" /><rect x="40" y="49.500" width="720" height="8" rx="4" fill="url(#round)" /><path d="M393 47h14v13h-14zM394 60l-5 26 7-5 4 6 4-6 7 5-5-26z" fill="#b8202a" stroke="#0004" />{men(true)}</g></svg>
    <div className="sides"><Side set={set} name={TEAM[0]} stop={over} pull={() => setPos(p => p - 1)} /><Side set={set} name={TEAM[1]} stop={over} pull={() => setPos(p => p + 1)} /></div></div>;
}
function Side({ set, name, pull, stop }: { set: GameProps['set']; name: string; pull: () => void; stop: boolean }) {
  const { q, next } = useDeck(set.questions), [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { if (picked === null) return; const t = setTimeout(() => { setPicked(null); next() }, picked === q.answer ? 500 : 2200); return () => clearTimeout(t) }, [picked]);
  return <section className={name === TEAM[0] ? 's0' : 's1'}><h3>{name} топ</h3><p>{q.q}</p>{q.options.map((o, i) => <button key={o} disabled={stop || picked !== null} className={picked === null ? '' : i === q.answer ? 'right' : i === picked ? 'wrong' : ''} onClick={() => { setPicked(i); if (i === q.answer) { beep('good'); pull() } else beep('bad') }}>{o}</button>)}</section>;
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export function Xo({ set, done }: GameProps) {
  const [cells, setCells] = useState<(number | null)[]>(Array(9).fill(null)), [turn, setTurn] = useState(0), [cur, setCur] = useState<number | null>(null), { q, next } = useDeck(set.questions);
  const win = (c: typeof cells) => LINES.find(l => c[l[0]] !== null && l.every(i => c[i] === c[l[0]])), line = win(cells);
  const then = (ok: boolean) => {
    const c = ok ? cells.map((x, i) => i === cur ? turn : x) : cells;
    setCells(c); setCur(null); next(); setTurn(1 - turn);
    if (win(c)) setTimeout(() => done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[turn]} топ` }), 1300); else if (c.every(x => x !== null)) setTimeout(() => done({ score: 1, max: 0, text: 'Тең түсті' }), 900);
  };
  return <div className="teams"><Score pts={[0, 1].map(t => cells.filter(c => c === t).length)} turn={turn} />{cur !== null ? <Ask q={q} head={`${TEAM[turn]} топ жауап береді`} then={then} next="Тақтаға қайту" /> : <><p className="ask">{line ? 'Үш қатар жиналды!' : <>Кезек: <b>{TEAM[turn]} топ</b>. Ұяшық таңдаңыз. Қате жауапта ұяшық бос қалады.</>}</p><div className="xo">{cells.map((c, i) => <button key={i} aria-label={`${i + 1}-ұяшық` + (c === null ? '' : `, ${TEAM[c]} топ`)} disabled={c !== null || Boolean(line)} className={(c === null ? '' : 't' + c) + (line?.includes(i) ? ' win' : '')} onClick={() => setCur(i)}>{c !== null && <svg viewBox="0 0 40 40"><path d={c ? 'M20 8a12 12 0 1 0 .1 0' : 'M9 9l22 22M31 9L9 31'} /></svg>}</button>)}</div></>}</div>;
}

const W = 6, CELLS = 30, JUMP: Record<number, number> = { 3: 14, 8: 19, 16: 27, 13: 4, 21: 9, 28: 17 };
const at = (n: number) => { const r = Math.floor((n - 1) / W), k = (n - 1) % W; return [(r % 2 ? W - 1 - k : k) * 100 + 50, (CELLS / W - 1 - r) * 100 + 50] };
export function Ladders({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0), [pos, setPos] = useState<number[]>([]), [turn, setTurn] = useState(0), [stage, setStage] = useState<'ask' | 'roll' | 'move'>('ask'), [die, setDie] = useState(0), { q, n, next } = useDeck(set.questions), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, []);
  if (!teams) return <TeamCount text="Дұрыс жауап берген топ сүйек тастайды. Баспалдақ жоғары шығарады, жылан төмен түсіреді." set={n => { setTeams(n); setPos(Array(n).fill(1)) }} />;
  const pass = () => { next(); setTurn((turn + 1) % teams); setStage('ask') };
  const roll = () => {
    const d = 1 + Math.floor(Math.random() * 6), to = Math.min(CELLS, pos[turn] + d), put = (v: number) => setPos(p => p.map((x, i) => i === turn ? v : x));
    setDie(d); setStage('move'); put(to); beep('good');
    const later = (f: () => void, ms: number) => setTimeout(() => alive.current && f(), ms), end = JUMP[to];
    if (end) later(() => { put(end); beep(end > to ? 'good' : 'bad') }, 900);
    later(() => to === CELLS ? done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[turn]} топ` }) : pass(), end ? 1900 : 1200);
  };
  return <div className="ladders"><div className="lboard"><svg viewBox={`0 0 ${W * 100} ${CELLS / W * 100}`} role="img" aria-label="Ойын тақтасы"><defs><Skin id="plank" kind="wood" color="#d79a58" size={220} /><Skin id="lightf" kind="felt" color="#fdf0d2" size={120} /><Skin id="darkf" kind="felt" color="#a9dcd8" size={120} /><Skin id="goal" kind="metal" color="#ffb14a" size={90} /><Skin id="rung" kind="wood" color="#c47a35" size={50} /></defs><rect width={W * 100} height={CELLS / W * 100} fill="url(#plank)" />{Array.from({ length: CELLS }, (_, i) => { const [x, y] = at(i + 1); return <g key={i}><rect x={x - 47} y={y - 47} width="94" height="94" rx="10" fill={i === CELLS - 1 ? 'url(#goal)' : i % 2 ? 'url(#darkf)' : 'url(#lightf)'} stroke="#6b3d1855" strokeWidth="2"  /><text x={x - 38} y={y - 20}>{i + 1}</text></g> })}
    {Object.entries(JUMP).map(([a, b]) => { const [x, y] = at(+a), [X, Y] = at(b), up = b > +a, L = Math.hypot(X - x, Y - y), nx = (Y - y) / L * 11, ny = -(X - x) / L * 11; return up ? <g key={a} stroke="url(#rung)" strokeWidth="9" strokeLinecap="round" style={{ filter: 'drop-shadow(3px 5px 2px #0005)' }}><path d={`M${x + nx} ${y + ny}L${X + nx} ${Y + ny}M${x - nx} ${y - ny}L${X - nx} ${Y - ny}`} />{Array.from({ length: Math.floor(L / 26) }, (_, i) => { const u = (i + .7) / Math.floor(L / 26 + .4), cx = x + (X - x) * u, cy = y + (Y - y) * u; return <path key={i} strokeWidth="5" d={`M${cx + nx} ${cy + ny}L${cx - nx} ${cy - ny}`} /> })}</g> : <g key={a}><Viper d={`M${x} ${y}C${x + nx * 6} ${y + ny * 6 + 40} ${X - nx * 6} ${Y - ny * 6 - 40} ${X} ${Y}`} w={15} head={[x, y, Math.atan2(-ny * 6 - 40, -nx * 6) * 180 / Math.PI + 90]} /></g> })}
    {pos.map((p, i) => { const [x, y] = at(p); return <g key={i} className="pawn" style={{ transform: `translate(${x - 20 + i % 2 * 40}px,${y - 6 + (i >> 1) * 28}px)` }}><image href={PIC.pawn[i]} x="-21" y="-38" width="42" height="64" /></g> })}</svg></div>
    <div><Score pts={pos} turn={turn} />{stage === 'ask' ? <Ask key={n + '-' + turn} q={q} then={ok => ok ? setStage('roll') : pass()} /> : <div className="setup">{stage === 'roll' ? <><h2>{TEAM[turn]} топ, сүйек тастаңыз!</h2><button className="btn" autoFocus onClick={roll}>Тастау</button></> : <><Die n={die} /><p>{die} қадам</p></>}</div>}</div></div>;
}
const Die = ({ n }: { n: number }) => <svg className="die" viewBox="0 0 60 60" aria-hidden="true"><defs><Skin id="ivory" kind="bone" color="#fff3d8" size={60} /></defs><rect x="3" y="3" width="54" height="54" rx="12" fill="url(#ivory)" />{[[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n].map(i => <g key={i} transform={`translate(${16 + i % 3 * 14} ${16 + Math.floor(i / 3) * 14})`}><circle r="5" /><path d="M-4.300 2a4.700 4.700 0 0 0 8.600 0" fill="none" stroke="#fff" strokeOpacity=".5" /></g>)}</svg>;

const SECT = [100, 300, 200, 500, 100, 400, 200, 1000], SC = ['#2a49b5', '#1466b8', '#2c7d3f', '#c8262f', '#a85a00', '#0f4f8f', '#1f5e2e', '#17233b'];
export function Wheel({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0), [pts, setPts] = useState<number[]>([]), [turn, setTurn] = useState(0), [round, setRound] = useState(0), [angle, setAngle] = useState(0), [stage, setStage] = useState<'spin' | 'turning' | 'ask'>('spin'), [bet, setBet] = useState(0), { q, next } = useDeck(set.questions), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!teams) return <TeamCount text="Әр топ үш реттен айналдырады. Дұрыс жауап дөңгелек көрсеткен ұпайды береді." set={n => { setTeams(n); setPts(Array(n).fill(0)) }} />;
  const spin = () => { const k = Math.floor(Math.random() * 8), full = Math.ceil(angle / 360) * 360; setBet(SECT[k]); setStage('turning'); setAngle(full + 1440 - k * 45 - 22.5 + (Math.random() - .5) * 30); timer.current = window.setTimeout(() => setStage('ask'), 3300) };
  const then = (ok: boolean) => { const p = pts.map((x, i) => i === turn && ok ? x + bet : x); setPts(p); next(); if (round + 1 === teams * 3) done({ score: 1, max: 0, text: `${best(p)} (${Math.max(...p)} ұпай)` }); else { setRound(round + 1); setTurn((turn + 1) % teams); setStage('spin') } };
  return <div className="teams"><Score pts={pts} turn={turn} />{stage === 'ask' ? <Ask q={q} head={`${TEAM[turn]} топ: ${bet} ұпай`} then={then} /> : <div className="wheel"><svg viewBox="-104 -112 208 216" role="img" aria-label="Бақыт дөңгелегі"><defs><Skin id="rim" kind="wood" color="#a9652f" size={70} /><Skin id="hub" kind="metal" color="#ffcf3a" size={40} />{SC.map((c, i) => <Skin key={i} id={'sec' + i} kind="felt" color={c} size={60} />)}</defs><circle r="109" fill="url(#rim)" stroke="#5e3214" strokeWidth="2" /><g className="disc" style={{ transform: `rotate(${angle}deg)` }}>{SECT.map((v, i) => { const a = (i * 45 - 90) * Math.PI / 180, b = a + Math.PI / 4; return <g key={i}><path d={`M0 0L${100 * Math.cos(a)} ${100 * Math.sin(a)}A100 100 0 0 1 ${100 * Math.cos(b)} ${100 * Math.sin(b)}z`} fill={`url(#sec${i})`} stroke="#ffe08a" strokeWidth="2" /><circle cx={104.5 * Math.cos(a)} cy={104.5 * Math.sin(a)} r="2.8" fill="url(#hub)" stroke="#7a5208" strokeWidth=".7" /><text transform={`rotate(${i * 45 + 22.5}) translate(0 -66)`}>{v}</text></g> })}</g><circle r="16" fill="url(#hub)" stroke="#7a5208" strokeWidth="2" /><circle r="6" fill="#a9652f" /><path d="M-12-116h24L0-88z" fill="url(#hub)" stroke="#5e3214" strokeWidth="2" strokeLinejoin="round" /></svg><button className="btn" disabled={stage === 'turning'} onClick={spin}>{stage === 'turning' ? 'Айналуда…' : `${TEAM[turn]} топ айналдырады`}</button></div>}</div>;
}

export function Bomb({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0), [lives, setLives] = useState<number[]>([]), [turn, setTurn] = useState(0), [stage, setStage] = useState<'on' | 'boom'>('on'), [beat, setBeat] = useState(0), { q, n, next } = useDeck(set.questions), [wrong, setWrong] = useState<number[]>([]), left = useRef(0);
  const arm = () => { left.current = 25 + Math.random() * 25 };
  useEvery(500, () => {
    left.current -= .5; setBeat(b => b + 1);
    if (left.current <= 0) { beep('bad'); setLives(l => l.map((x, i) => i === turn ? x - 1 : x)); setStage('boom') }
  }, teams > 0 && stage === 'on');
  useEffect(() => { setWrong([]) }, [q]);
  if (!teams) return <TeamCount text="Бомба қашан жарыларын ешкім білмейді. Дұрыс жауап берсеңіз, ол келесі топқа өтеді. Әр топта 2 жан бар." set={k => { arm(); setTeams(k); setLives(Array(k).fill(2)) }} />;
  const alive = lives.filter(l => l > 0).length, after = (t: number) => { for (let i = 1; i <= teams; i++) { const k = (t + i) % teams; if (lives[k] > 0) return k } return t };
  const go = () => { if (alive === 1) done({ score: 1, max: 0, text: `Жеңімпаз: ${TEAM[lives.findIndex(l => l > 0)]} топ` }); else { arm(); setTurn(after(turn)); next(); setStage('on') } };
  return <div className="teams"><Score pts={lives.map(l => l > 0 ? '●'.repeat(l) : 'шықты')} turn={turn} />{stage === 'boom' ? <div className="setup"><svg className="boom" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4l10 22 22-14-6 25 22 7-20 13 12 22-24-3-4 21-15-18-18 17 1-25-25 2 16-19L4 40l25-4-6-25 21 14z" /></svg><h2>Бомба {TEAM[turn].toLowerCase()} топта жарылды!</h2><button className="btn" autoFocus onClick={go}>{alive === 1 ? 'Нәтиже' : 'Жалғастыру'}</button></div>
    : <div className="quiz"><svg className={'fuse' + (beat % 2 ? ' tick' : '')} viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="flash"><stop stopColor="#fff" /><stop offset=".25" stopColor="#ffe27a" /><stop offset=".55" stopColor="#ff8a1f" stopOpacity=".7" /><stop offset="1" stopColor="#ff4d00" stopOpacity="0" /></radialGradient></defs><image href={PIC.bomb} width="100" height="100" /><g className="spark" transform="translate(81 27)"><circle r="13" /><path d="M0-15v30M-15 0h30M-9-9l18 18M9-9l-18 18" /></g></svg><p>Бомба: <b>{TEAM[turn]} топта</b>. Қателессеңіз, қайта таңдайсыз.</p><h2>{q.q}</h2><div className="answers">{q.options.map((o, i) => <button key={n + o} disabled={wrong.includes(i)} className={'a' + i + (wrong.includes(i) ? ' wrong' : '')} onClick={() => { if (i === q.answer) { beep('good'); setTurn(after(turn)); next() } else { beep('bad'); left.current -= 3; setWrong([...wrong, i]) } }}><b>{'ABCD'[i]}</b>{o}</button>)}</div></div>}</div>;
}
