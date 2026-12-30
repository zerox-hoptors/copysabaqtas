// Games for two to four teams at one screen.
import { useEffect, useState } from 'react';
import type { GameProps } from './flat';
import { TEAM, useDeck } from './ask';
import { beep } from './list';
import { PIC, Skin } from './Skin';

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
