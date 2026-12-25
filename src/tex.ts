/** Light grey seamless tiles drawn by scripts/art/textures.py. 3D scenes and 2D games share them. */
const FILES = import.meta.glob<string>('./assets/tex/*.webp', { eager: true, import: 'default', query: '?url' });
export const TEX: Record<string, string> = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k.slice(13, -5), v]));
// tex.css uses them as var(--t-wood) and so on; a picture is fetched only when something on the page shows it.
for (const [k, v] of Object.entries(TEX)) document.documentElement.style.setProperty('--t-' + k, `url("${v}")`);

const done = new Map<string, Promise<string>>();
/** A tile multiplied by a colour, for SVG shapes. */
export function tint(kind: string, color: string) {
  const key = kind + color;
  if (!done.has(key)) done.set(key, new Promise(ok => {
    const i = new Image();
    i.onload = () => { const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = 160; x.fillStyle = color; x.fillRect(0, 0, 160, 160); x.globalCompositeOperation = 'multiply'; x.drawImage(i, 0, 0, 160, 160); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .16; x.fillStyle = color; x.fillRect(0, 0, 160, 160); ok(c.toDataURL('image/webp', .85)) };
    i.onerror = () => ok('');
    i.src = TEX[kind];
  }));
  return done.get(key)!;
}
