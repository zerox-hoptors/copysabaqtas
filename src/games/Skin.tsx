import { useEffect, useState } from 'react';
import { tint } from '../tex';
import marmot from '../assets/pics/marmot.webp?url';
import burrow from '../assets/pics/burrow.webp?url';
import rim from '../assets/pics/rim.webp?url';
import bomb from '../assets/pics/bomb.webp?url';
import lock from '../assets/pics/lock.webp?url';
import open from '../assets/pics/open.webp?url';
import snake from '../assets/pics/snake.webp?url';
import red from '../assets/pics/pawn-c8262f.webp?url';
import blue from '../assets/pics/pawn-1456b8.webp?url';
import green from '../assets/pics/pawn-2c7d3f.webp?url';
import gold from '../assets/pics/pawn-e0a000.webp?url';
import manRed from '../assets/pics/man-b8202a.webp?url';
import manBlue from '../assets/pics/man-1650a8.webp?url';

/** Pictures rendered by scripts/pictures. */
export const PIC = { marmot, burrow, rim, bomb, lock, open, snake, pawn: [red, blue, green, gold], man: [manRed, manBlue] };

/** SVG pattern: a coloured tile. Plain colour is shown until the picture is ready. Use as fill="url(#id)". */
export function Skin({ id, kind, color, size = 40, turn = 0 }: { id: string; kind: string; color: string; size?: number; turn?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let on = true; tint(kind, color).then(s => { if (on) setSrc(s) }); return () => { on = false } }, [kind, color]);
  return <pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size} patternTransform={turn ? `rotate(${turn})` : undefined}><rect width={size} height={size} fill={color} />{src && <image href={src} width={size + .2} height={size + .2} preserveAspectRatio="none" />}</pattern>;
}

/** A snake along a path: scales, dark bands, light from above, and the rendered head. `head` is x, y and the turn in degrees (0 looks up). */
export function Viper({ d, w, head: [x, y, turn] }: { d: string; w: number; head: [number, number, number] }) {
  const line = { d, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const, size = w * 4.1;
  return <g style={{ filter: `drop-shadow(${w * .12}px ${w * .26}px ${w * .12}px #0006)` }}><defs><Skin id="viper" kind="scales" color="#6f9440" size={w * 1.5} /></defs>
    <path {...line} stroke="#26380f" strokeWidth={w} /><path {...line} stroke="url(#viper)" strokeWidth={w * .92} /><path {...line} stroke="#16220a" strokeOpacity=".72" strokeWidth={w * .92} strokeLinecap="butt" strokeDasharray={`${w * .55} ${w * 1.05}`} /><path {...line} stroke="#fff" strokeOpacity=".22" strokeWidth={w * .22} />
    <image href={snake} width={size} height={size} transform={`translate(${x} ${y}) rotate(${turn}) translate(${-size / 2} ${-size * .52})`} /></g>;
}
