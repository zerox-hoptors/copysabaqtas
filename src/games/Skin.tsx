import { useEffect, useState } from 'react';
import { tint } from '../tex';
import manRed from '../assets/pics/man-b8202a.webp?url';
import manBlue from '../assets/pics/man-1650a8.webp?url';

/** Pictures rendered by scripts/pictures. */
export const PIC = { man: [manRed, manBlue] };

/** SVG pattern: a coloured tile. Plain colour is shown until the picture is ready. Use as fill="url(#id)". */
export function Skin({ id, kind, color, size = 40, turn = 0 }: { id: string; kind: string; color: string; size?: number; turn?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let on = true; tint(kind, color).then(s => { if (on) setSrc(s) }); return () => { on = false } }, [kind, color]);
  return <pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size} patternTransform={turn ? `rotate(${turn})` : undefined}><rect width={size} height={size} fill={color} />{src && <image href={src} width={size + .2} height={size + .2} preserveAspectRatio="none" />}</pattern>;
}
