// The four rooms of the 3D quest as a pupil sees them on a phone: look around, tap things, open the door.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flesh } from './beast';
import { nature, openPool, stuff, tile, type Tile } from './stage';

export type Theme = 'palace' | 'ship' | 'lab' | 'pyramid';
type G = THREE.BufferGeometry;
type Paint = (x: CanvasRenderingContext2D, w: number, h: number) => void;
const TAU = Math.PI * 2, R = 4.7, H = 3.7;
/** Where the things stand: turn of the head from the door, in radians. */
export const TURN = [-.95, .95, 1.95, -1.95];
const STYLE: Record<Theme, { sky: number; ground: number; lamp: number; power: number; body: number; trim: number; dark: number; page: number; glow: number }> = {
  palace: { sky: 0xffe3c2, ground: 0x7a3a2a, lamp: 0xffc78a, power: 34, body: 0x8a4a28, trim: 0xe0a63c, dark: 0x4a2716, page: 0xfff3d6, glow: 0xffc12e },
  ship: { sky: 0xcfe6ff, ground: 0x2b3a55, lamp: 0xd8ecff, power: 34, body: 0x8b939c, trim: 0x55b9d0, dark: 0x3a4048, page: 0xbdf3ff, glow: 0x4fe3ff },
  lab: { sky: 0xf2fff0, ground: 0x50604f, lamp: 0xfff0d2, power: 34, body: 0x6b7f78, trim: 0xe0a94a, dark: 0x4a3323, page: 0xfffbe8, glow: 0x9df25a },
  pyramid: { sky: 0xffe0ac, ground: 0x8a5a2c, lamp: 0xffcb90, power: 34, body: 0xb8894e, trim: 0x2f6f94, dark: 0x5a3a1e, page: 0xf3dcae, glow: 0xffa53a },
};
function paint(w: number, h: number, f: Paint, repeat = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = repeat; t.anisotropy = 4;
  return t;
}
/** Ram's horn, the main motif of Kazakh ornament. */
function horn(x: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  for (const k of [-1, 1]) { x.beginPath(); x.moveTo(cx, cy + s); x.bezierCurveTo(cx, cy - s * .2, cx + k * s * .15, cy - s, cx + k * s * .6, cy - s * .8); x.bezierCurveTo(cx + k * s, cy - s * .6, cx + k * s * .9, cy, cx + k * s * .5, cy - s * .15); x.stroke() }
}
const WALL: Record<Theme, Paint> = {
  palace(x, w, h) {
    x.fillStyle = '#6b1f22'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#a06a38'; x.lineWidth = 9; // the wooden lattice of a yurt
    for (let i = -h; i < w + h; i += 64) for (const k of [1, -1]) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + k * (h * .62), h * .38); x.stroke() }
    x.fillStyle = '#43141a'; x.fillRect(0, h * .2, w, h * .17); x.fillStyle = '#d3a046'; x.fillRect(0, h * .19, w, 7); x.fillRect(0, h * .365, w, 7);
    x.strokeStyle = '#d3a046'; x.lineWidth = 8; x.lineCap = 'round';
    for (let i = 0; i < 8; i++) horn(x, w * (i + .5) / 8, h * .285, 30);
  },
  ship(x, w, h) {
    x.fillStyle = '#2b3036'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const a = w * i / 8; x.fillStyle = i % 2 ? '#59616b' : '#666f7a'; x.fillRect(a + 5, h * .12, w / 8 - 10, h * .5); x.fillStyle = '#343a42'; x.fillRect(a + 5, h * .66, w / 8 - 10, h * .3); x.fillStyle = '#9aa3ad'; for (const [u, v] of [[14, .15], [w / 8 - 20, .15], [14, .58], [w / 8 - 20, .58]]) { x.beginPath(); x.arc(a + u, h * v, 4, 0, 7); x.fill() } if (i % 2) { x.fillStyle = '#ff9e3d'; x.fillRect(a + 20, h * .72, 26, 9); x.fillStyle = '#5df0a0'; x.fillRect(a + 54, h * .72, 16, 9) } }
    x.fillStyle = '#46dcf7'; x.fillRect(0, h * .63, w, 8); x.fillRect(0, h * .07, w, 10);
  },
  lab(x, w, h) {
    x.fillStyle = '#b9c9a8'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#a3b492'; x.lineWidth = 3; for (let i = 0; i <= w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke() } for (let j = 0; j <= h; j += 48) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke() }
    x.fillStyle = '#5b3d28'; x.fillRect(0, h * .66, w, h * .34); x.fillStyle = '#74503a'; for (let i = 0; i < 8; i++) x.fillRect(w * i / 8 + 12, h * .71, w / 8 - 24, h * .23); x.fillStyle = '#8f6748'; x.fillRect(0, h * .645, w, 13);
  },
  pyramid(x, w, h) {
    x.fillStyle = '#6f5a3e'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) for (let i = -1; i < 8; i++) { const v = (i * 7 + j * 13) % 5; x.fillStyle = ['#bda27a', '#ad906a', '#c4aa84', '#a58862', '#b69a72'][(v + 5) % 5]; x.fillRect(w * (i + (j % 2) / 2) / 8 + 3, h * j / 6 + 3, w / 8 - 6, h / 6 - 6) }
    x.fillStyle = '#c9b088'; x.fillRect(0, h * .33, w, h * .17); x.fillStyle = '#1f6fa8'; x.fillRect(0, h * .32, w, 6); x.fillRect(0, h * .5, w, 6);
    x.strokeStyle = '#7a3f1c'; x.fillStyle = '#7a3f1c'; x.lineWidth = 6;
    for (let i = 0; i < 16; i++) { const a = w * (i + .5) / 16, b = h * .415; x.beginPath(); switch (i % 5) { case 0: x.ellipse(a, b, 20, 10, 0, 0, 7); x.stroke(); x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); break; case 1: x.moveTo(a - 20, b); for (let k = 0; k < 5; k++) x.lineTo(a - 16 + k * 9, b + (k % 2 ? 9 : -9)); x.stroke(); break; case 2: x.moveTo(a, b - 24); x.lineTo(a + 20, b + 20); x.lineTo(a - 20, b + 20); x.closePath(); x.stroke(); break; case 3: x.arc(a, b, 16, 0, 7); x.stroke(); x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); break; default: x.moveTo(a, b + 24); x.lineTo(a, b - 6); x.moveTo(a - 14, b); x.lineTo(a + 14, b); x.stroke(); x.beginPath(); x.ellipse(a, b - 14, 8, 11, 0, 0, 7); x.stroke() } }
  },
};
const FLOOR: Record<Theme, Paint> = {
  palace(x, w) { const c = w / 2; x.fillStyle = '#571a1c'; x.fillRect(0, 0, w, w); for (const [r, col] of [[.48, '#d3a046'], [.465, '#57182a'], [.38, '#d3a046'], [.37, '#7c2422'], [.2, '#d3a046'], [.19, '#43141a']] as const) { x.fillStyle = col; x.beginPath(); x.arc(c, c, w * r, 0, 7); x.fill() } x.strokeStyle = '#d3a046'; x.lineWidth = 7; x.lineCap = 'round'; for (const [n, r, s] of [[16, .42, 22], [8, .285, 34], [4, .09, 26]]) for (let i = 0; i < n; i++) { x.save(); x.translate(c, c); x.rotate(i / n * TAU); horn(x, 0, -w * r, s); x.restore() } },
  ship(x, w) { x.fillStyle = '#3a4048'; x.fillRect(0, 0, w, w); x.strokeStyle = '#1f2328'; x.lineWidth = 5; for (let i = 0; i <= w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, w); x.moveTo(0, i); x.lineTo(w, i); x.stroke() } x.strokeStyle = '#46dcf7'; x.lineWidth = 9; x.beginPath(); x.arc(w / 2, w / 2, w * .3, 0, 7); x.stroke(); x.strokeStyle = '#ffb03d'; x.lineWidth = 14; x.setLineDash([34, 26]); x.beginPath(); x.arc(w / 2, w / 2, w * .43, 0, 7); x.stroke() },
  lab(x, w) { for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { x.fillStyle = (i + j) % 2 ? '#e6dfc9' : '#4f6a62'; x.fillRect(i * w / 12, j * w / 12, w / 12 + 1, w / 12 + 1) } },
  pyramid(x, w) { x.fillStyle = '#a58a66'; x.fillRect(0, 0, w, w); x.strokeStyle = '#6f5a3e'; x.lineWidth = 6; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) x.strokeRect((i + (j % 2) / 2 - .5) * w / 8, j * w / 8, w / 8, w / 8); x.strokeStyle = '#1f6fa8'; x.lineWidth = 16; x.beginPath(); x.arc(w / 2, w / 2, w * .2, 0, 7); x.stroke(); x.fillStyle = '#b98d44'; for (let i = 0; i < 12; i++) { x.save(); x.translate(w / 2, w / 2); x.rotate(i / 12 * TAU); x.beginPath(); x.moveTo(-14, -w * .1); x.lineTo(14, -w * .1); x.lineTo(0, -w * .18); x.fill(); x.restore() } x.beginPath(); x.arc(w / 2, w / 2, w * .085, 0, 7); x.fill() },
};
const PICTURE: Record<Theme, Paint> = {
  palace(x, w, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b62a8'); g.addColorStop(.6, '#ffc978'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff0b8'; x.beginPath(); x.arc(w * .7, h * .36, 34, 0, 7); x.fill(); for (const [y, c, k] of [[.5, '#6d5c94', 90], [.62, '#46708a', 60], [.74, '#3f7d46', 24]] as const) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 8; i++) x.lineTo(w * i / 8, h * y - (i % 2 ? k : k * .2)); x.lineTo(w, h); x.fill() } x.fillStyle = '#fff'; x.beginPath(); x.arc(w * .3, h * .82, 32, Math.PI, 0); x.fill(); x.fillStyle = '#b3202c'; x.fillRect(w * .3 - 32, h * .8, 64, 8) },
  ship(x, w, h) { x.fillStyle = '#071226'; x.fillRect(0, 0, w, h); const p = [[.14, .3], [.3, .2], [.42, .36], [.56, .3], [.6, .6], [.82, .68], [.86, .42]]; x.strokeStyle = '#46dcf7'; x.lineWidth = 4; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a * w, b * h) : x.moveTo(a * w, b * h)); x.stroke(); x.fillStyle = '#fff'; for (const [a, b] of p) { x.beginPath(); x.arc(a * w, b * h, 9, 0, 7); x.fill() } for (let i = 0; i < 70; i++) x.fillRect((i * 137) % w, (i * 91) % h, 3, 3); x.strokeStyle = '#ff9e3d'; x.beginPath(); x.arc(w * .3, h * .7, 40, 0, 7); x.stroke(); x.beginPath(); x.ellipse(w * .3, h * .7, 66, 14, -.4, 0, 7); x.stroke() },
  lab(x, w, h) { x.fillStyle = '#1f4a3a'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#f4f7e8'; x.lineWidth = 4; x.font = '600 40px "Golos Text Variable",Arial,sans-serif'; x.fillText('E = mc²', 28, 62); x.fillText('a² + b² = c²', 28, 124); x.fillText('H₂O', 28, h - 34); x.beginPath(); x.moveTo(w - 190, h - 44); x.lineTo(w - 40, h - 44); x.lineTo(w - 40, h - 160); x.closePath(); x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = w * .42, d = h * .72; x.beginPath(); x.moveTo(c + Math.cos(a) * 40, d + Math.sin(a) * 40); x.lineTo(c + Math.cos(a + TAU / 6) * 40, d + Math.sin(a + TAU / 6) * 40); x.stroke() } },
  pyramid(x, w, h) { x.fillStyle = '#ecc983'; x.fillRect(0, 0, w, h); x.fillStyle = '#d8553a'; x.beginPath(); x.arc(w / 2, h * .28, 40, 0, 7); x.fill(); x.fillStyle = '#c08a3c'; x.beginPath(); x.moveTo(w * .5, h * .3); x.lineTo(w * .86, h * .86); x.lineTo(w * .14, h * .86); x.fill(); x.strokeStyle = '#1f6fa8'; x.lineWidth = 10; x.beginPath(); x.ellipse(w / 2, h * .62, 66, 30, 0, 0, 7); x.stroke(); x.fillStyle = '#1f6fa8'; x.beginPath(); x.arc(w / 2, h * .62, 18, 0, 7); x.fill(); x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14) },
};
/** What walls and floor are made of. */
const WEAR: Record<Theme, [Tile, number, THREE.MeshStandardMaterialParameters][]> = {
  palace: [['felt', 1.1, { roughness: .95 }], ['cloth', .8, { roughness: .96, bumpScale: 2 }]], ship: [['metal', 1.8, { metalness: .5, roughness: .45 }], ['metal', 1.5, { metalness: .5, roughness: .4 }]],
  lab: [['stone', 2.2, { roughness: .42, bumpScale: 2 }], ['stone', 2.4, { roughness: .24, bumpScale: 1 }]], pyramid: [['stone', 1.7, { roughness: .95, bumpScale: 9 }], ['stone', 2, { roughness: .9, bumpScale: 9 }]],
};
const face: Paint = (x, w) => { const c = w / 2; x.fillStyle = '#fff8e6'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill(); x.fillStyle = '#2a1712'; for (let i = 0; i < 12; i++) { x.save(); x.translate(c, c); x.rotate(i / 12 * TAU); x.fillRect(-4, -c + 12, 8, i % 3 ? 16 : 30); x.restore() } };
const icon = (bg: string, text: string) => paint(128, 128, (x) => { x.fillStyle = bg; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = '800 78px "Montserrat Variable",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 70) });

/** Joins still parts with the same material, so a cheap phone draws a room in a few steps. */
function bake(root: THREE.Object3D, parts: THREE.Mesh[]) {
  const by = new Map<THREE.Material, G[]>();
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  for (const m of parts) {
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g = g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    const k = m.material as THREE.Material; by.set(k, [...by.get(k) || [], g]); m.geometry.dispose(); m.removeFromParent();
  }
  for (const [m, list] of by) { root.add(new THREE.Mesh(mergeGeometries(list), m)); list.forEach(g => g.dispose()) }
}

function build(theme: Theme) {
  const c = STYLE[theme], root = new THREE.Group(), still: THREE.Mesh[] = [], moves: ((t: number, dt: number) => void)[] = [], mats = new Map<number, THREE.MeshStandardMaterial>();
  // What a thing is made of follows from the room and the colour.
  const made = (color: number): [Tile, number, THREE.MeshStandardMaterialParameters] => {
    const metal: [Tile, number, THREE.MeshStandardMaterialParameters] = ['metal', 1.1, { metalness: .85, roughness: .34 }], wood: typeof metal = ['wood', .9, { roughness: .58 }];
    if ([0xe0a63c, 0xe0a94a, 0xf0b93a, 0xf0c24d, 0xffdf7a, 0xf6d27a, 0xd8dde2].includes(color)) return metal;
    if ([0xb3202c, 0x7d1430, 0x1466b8, 0x2c7d3f, 0xe08a00].includes(color)) return ['cloth', .5, { roughness: .92 }];
    if ([0xfffdf2, 0xfff3d6, 0xfffbe8, 0xf3dcae, 0x6b4a34, 0x2a1712, 0x20140f].includes(color)) return ['paper', .6, { roughness: .95 }];
    if (color === 0x333333) return ['metal', 1, { metalness: .7, roughness: .5 }];
    if (theme === 'ship') return ['metal', 1.4, { metalness: .6, roughness: .42 }];
    if (theme === 'pyramid') return color === c.dark || color === c.body ? wood : ['stone', 1.6, { roughness: .9 }];
    if (theme === 'lab' && color === c.body) return ['metal', 1.2, { metalness: .25, roughness: .5 }];
    return color === 0xe9ecd8 ? ['stone', 2, { roughness: .95 }] : wood;
  };
  const mat = (color: number) => { let m = mats.get(color); if (!m) { const [k, size, look] = made(color); mats.set(color, m = stuff(k, color, size, look)) } return m };
  const lit = new Map<number, THREE.MeshBasicMaterial>(), light = (color: number) => { let m = lit.get(color); if (!m) lit.set(color, m = new THREE.MeshBasicMaterial({ color })); return m };
  const add = (to: THREE.Object3D, g: G, m: THREE.Material, x = 0, y = 0, z = 0, fixed = true) => { const r = new THREE.Mesh(g, m); r.position.set(x, y, z); r.receiveShadow = !!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial; to.add(r); if (fixed) still.push(r); return r };
  const box = (w: number, h: number, d: number): G => { const s = Math.min(w, h, d); return s < .05 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(.03, s * .22)) };
  const cyl = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n > 8 ? n * 2 : n), ball = (r: number) => new THREE.SphereGeometry(r, 28, 18);
  /** A place by the wall, facing the middle of the room. */
  const place = (turn: number, r: number) => { const g = new THREE.Group(); g.position.set(Math.sin(turn) * r, 0, -Math.cos(turn) * r); g.rotation.y = -turn; root.add(g); return g };
  const shade = new THREE.MeshBasicMaterial({ map: paint(64, 64, x => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64) }), transparent: true, depthWrite: false });
  const shadow = (g: THREE.Group, w: number, d = w) => add(g, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), shade, 0, .015, 0, false);

  // The shell: the drawing gives colour and relief, a photo of the material gives the grain
  const shell = (map: THREE.Texture, [k, size, look]: [Tile, number, THREE.MeshStandardMaterialParameters], side: THREE.Side) => stuff(k, 0xffffff, size, { map, bumpMap: map, bumpScale: 5, side, ...look });
  const sides = theme === 'ship' ? 8 : theme === 'pyramid' ? 4 : 32, r = theme === 'pyramid' ? R * 1.36 : theme === 'ship' ? R * 1.06 : R, turn = theme === 'pyramid' ? Math.PI / 4 : theme === 'ship' ? Math.PI / 8 : 0;
  const top = theme === 'pyramid' ? .93 : 1;
  add(root, new THREE.CylinderGeometry(r * top, r, H, sides, 1, true).rotateY(turn), shell(paint(1024, 512, WALL[theme], theme === 'pyramid' ? 4 : theme === 'ship' ? 4 : 3), WEAR[theme][0], THREE.BackSide), 0, H / 2, 0, false);
  add(root, new THREE.CircleGeometry(r, sides).rotateX(-Math.PI / 2).rotateY(turn), shell(paint(1024, 1024, FLOOR[theme]), WEAR[theme][1], THREE.FrontSide), 0, 0, 0, false);
  const inside = stuff(theme === 'palace' ? 'felt' : theme === 'ship' ? 'metal' : 'stone', theme === 'palace' ? 0xb9a48a : theme === 'ship' ? 0x4a525c : theme === 'lab' ? 0xe9ecd8 : 0x8d7452, 1.5, { side: THREE.BackSide, roughness: .95 });
  add(root, new THREE.CylinderGeometry(theme === 'palace' ? .8 : theme === 'pyramid' ? .5 : r * .55, r * top, theme === 'palace' ? 1.7 : theme === 'pyramid' ? 2.6 : .5, sides, 1, true).rotateY(turn), inside, 0, H + (theme === 'palace' ? .85 : theme === 'pyramid' ? 1.3 : .25), 0, false);
  if (theme === 'palace') {
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, p = new THREE.Group(); p.rotation.y = a; root.add(p); const s = add(p, cyl(.035, .05, 4.15, 6), mat(0xa3532a), 0, H + .83, 2.68); s.rotation.x = -1.16 }
    add(root, new THREE.TorusGeometry(.82, .1, 8, 28).rotateX(Math.PI / 2), mat(0x7a3318), 0, H + 1.66); for (const a of [0, Math.PI / 2]) for (const k of [-.24, 0, .24]) { const b = add(root, box(1.6, .06, .06), mat(0x7a3318), a ? k : 0, H + 1.7, a ? 0 : k); b.rotation.y = a }
    add(root, new THREE.CircleGeometry(.9, 24).rotateX(Math.PI / 2), light(0xbfe4ff), 0, H + 1.78);
  } else if (theme === 'ship') { add(root, new THREE.CircleGeometry(r * .56, 8).rotateX(Math.PI / 2).rotateY(turn), mat(0x46587a), 0, H + .5); add(root, new THREE.TorusGeometry(1.9, .09, 6, 40).rotateX(Math.PI / 2), light(0xdff8ff), 0, H + .3) }
  else if (theme === 'lab') { add(root, new THREE.CircleGeometry(r * .56, 32).rotateX(Math.PI / 2), mat(0xe9ecd8), 0, H + .5); add(root, cyl(.02, .02, .7, 6), mat(0x333333), 0, H + .15); add(root, new THREE.ConeGeometry(.55, .4, 20, 1, true), stuff('metal', 0x2f6b4f, 1, { side: THREE.DoubleSide, metalness: .3, roughness: .4 }), 0, H - .25); add(root, ball(.17), light(0xfffbd0), 0, H - .4) }
  else add(root, new THREE.CircleGeometry(.55, 4).rotateX(Math.PI / 2).rotateY(turn), light(0xfff0b0), 0, H + 2.58);

  // The door with its lock, straight ahead
  const door = place(0, theme === 'pyramid' ? 3.95 : theme === 'ship' ? 4.45 : 4.4), leaf: THREE.Group[] = [];
  const light1 = add(door, new THREE.PlaneGeometry(2.1, 2.75), light(0xfff6d8), 0, 1.38, -.12, false);
  for (const k of [-1, 1]) {
    add(door, box(.3, 3.05, .5), mat(c.dark), k * 1.2, 1.52, 0); add(door, box(.08, 2.8, .54), mat(c.trim), k * 1.05, 1.4, .02); add(door, box(.42, .22, .62), mat(c.trim), k * 1.2, .11, 0);
    const l = new THREE.Group(); l.position.set(k * .53, 1.38, 0); door.add(l); leaf.push(l); const parts: THREE.Mesh[] = [];
    const put = (g: G, m: THREE.Material, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); l.add(q); parts.push(q); return q };
    put(box(1.04, 2.74, .14), mat(c.body)); for (const y of [-.72, .62]) { put(box(.76, 1.02, .05), mat(c.dark), 0, y, .08); put(box(.6, .86, .05), mat(c.body), 0, y, .11); put(theme === 'ship' ? box(.42, .06, .04) : new THREE.TorusGeometry(.17, .035, 6, 18), theme === 'ship' ? light(c.trim) : mat(c.trim), 0, y, .15) }
    put(ball(.075), mat(c.trim), -k * .4, 0, .14); root.updateMatrixWorld(true); bake(l, parts);
  }
  add(door, box(2.75, .34, .56), mat(c.dark), 0, 3.08, 0); add(door, box(2.85, .09, .64), mat(c.trim), 0, 3.28, 0);
  const lamps = [0, 1, 2, 3].map(i => add(door, ball(.105), new THREE.MeshBasicMaterial({ color: 0x3a2a26 }), -.54 + i * .36, 3.08, .3, false));
  const lock = new THREE.Group(); lock.position.set(0, 1.3, .2); door.add(lock);
  { const s = [new THREE.Mesh(box(.44, .4, .16), mat(c.trim)), new THREE.Mesh(new THREE.TorusGeometry(.15, .045, 8, 18, Math.PI), mat(0xd8dde2)), new THREE.Mesh(cyl(.05, .05, .02, 12).rotateX(Math.PI / 2), mat(0x20140f)), new THREE.Mesh(box(.035, .12, .02), mat(0x20140f))]; s[1].position.y = .2; s[2].position.set(0, .03, .085); s[3].position.set(0, -.05, .085); lock.add(...s); root.updateMatrixWorld(true); bake(lock, s) }
  add(door, new THREE.CylinderGeometry(1.3, 1.4, .1, 24), mat(c.dark), 0, .05, .5);

  // Things with tasks
  const lids: { k: number; go: (k: number) => void }[] = [], spots: THREE.Group[] = [];
  const chest = place(TURN[0], 3.3); shadow(chest, 2.6, 1.9); spots[0] = chest;
  {
    const long = theme === 'pyramid', w = long ? 2 : 1.5, metal = theme === 'ship' || theme === 'lab', lid = new THREE.Group(), parts: THREE.Mesh[] = [];
    if (theme !== 'ship') for (const k of [-1, 1]) add(chest, box(.16, .16, .9), mat(c.dark), k * (w / 2 - .14), .08, 0);
    add(chest, box(w, .66, .9), mat(c.body), 0, .45, 0); add(chest, box(w - .14, .02, .76), light(c.glow), 0, .785, 0);
    for (const k of [-1, 0, 1]) add(chest, box(.11, .7, .94), mat(c.trim), k * (w / 2 - .09), .45, 0); add(chest, box(w + .04, .08, .94), mat(metal ? c.dark : c.trim), 0, .16, 0);
    if (theme === 'palace') for (const k of [-.36, .36]) for (const y of [.36, .58]) add(chest, new THREE.TorusGeometry(.085, .024, 6, 16), mat(c.trim), k, y, .46);
    lid.position.set(0, .8, -.45); chest.add(lid);
    const put = (g: G, m: THREE.Material, x: number, y: number, z: number) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); lid.add(q); parts.push(q) };
    if (metal || long) { put(box(w + .06, .22, .96), mat(c.body), 0, .11, .45); put(box(w * .7, .07, .6), mat(c.trim), 0, .25, .45); if (long) { put(ball(.24), mat(0xf0c24d), -.62, .3, .45); put(box(.5, .14, .5), mat(c.trim), -.66, .25, .45); for (const x of [-.1, .2, .5]) put(box(.09, .06, .74), mat(0xc8452f), x, .28, .45) } }
    else { put(new THREE.CylinderGeometry(.45, .45, w, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).rotateX(Math.PI / 2), mat(c.body), 0, 0, .45); for (const k of [-1, 0, 1]) put(new THREE.CylinderGeometry(.475, .475, .11, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), mat(c.trim), k * (w / 2 - .09), 0, .45) }
    put(box(.24, .26, .08), mat(theme === 'ship' ? c.dark : 0xf6d27a), 0, -.02, .95);
    root.updateMatrixWorld(true); bake(lid, parts);
    lids[0] = { k: 0, go: k => { lid.rotation.x = -1.15 * k } };
  }
  const book = place(TURN[1], 3.2); shadow(book, 1.8); spots[1] = book;
  {
    if (theme === 'pyramid') { add(book, box(.95, .2, .75), mat(c.body), 0, .1); add(book, box(.62, .75, .5), mat(0xad906a), 0, .55); add(book, box(1, .12, .8), mat(c.trim), 0, .96) } else { add(book, cyl(.42, .5, .12, 20), mat(c.dark), 0, .06); add(book, cyl(.13, .2, .85, 14), mat(c.body), 0, .5); add(book, box(1.15, .09, .85), mat(theme === 'ship' ? c.body : c.dark), 0, .95, 0) }
    const b = new THREE.Group(), page = new THREE.Mesh(box(.44, .015, .6), mat(0xfffdf2)), hinge = new THREE.Group(); b.position.set(0, 1.12, .02); b.rotation.x = .42; book.add(b);
    const parts: THREE.Mesh[] = [], put = (g: G, m: THREE.Material, x: number, y: number, rz: number) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, 0); q.rotation.z = rz; b.add(q); parts.push(q) };
    for (const k of [-1, 1]) { put(box(.52, .035, .7), mat(theme === 'ship' ? c.dark : 0x7d1430), k * .26, .02, k * .12); put(box(.46, .07, .62), theme === 'ship' ? light(0x9fefff) : mat(c.page), k * .24, .065, k * .12); for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(box(.32, .006, .025), mat(theme === 'ship' ? 0x1b5f7c : 0x6b4a34)); q.position.set(k * .24, .106 + .0, -.2 + i * .12); q.rotation.z = k * .12; b.add(q); parts.push(q) } }
    root.updateMatrixWorld(true); bake(b, parts);
    page.position.x = .22; hinge.position.y = .09; hinge.add(page); hinge.rotation.z = .12; b.add(hinge);
    lids[1] = { k: 0, go: k => { hinge.rotation.z = .12 + (Math.PI - .24) * k } };
  }
  const pic = place(TURN[2], theme === 'pyramid' ? 4.1 : 4.25); spots[2] = pic;
  {
    add(pic, box(1.5, 1.1, .05), light(c.glow), 0, 1.75, -.06); add(pic, box(1.3, .9, .06), mat(c.dark), 0, 1.75, -.04);
    const g = new THREE.Group(), parts: THREE.Mesh[] = []; g.position.set(-.95, 1.75, .02); pic.add(g);
    const put = (geo: G, m: THREE.Material, x: number, y: number, z: number) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); g.add(q); parts.push(q) };
    for (const k of [-1, 1]) { put(box(1.96, .13, .14), mat(c.trim), .95, k * .67, .03); put(box(.13, 1.46, .14), mat(c.trim), .95 + k * .92, 0, .03); } put(box(1.84, 1.34, .04), mat(c.dark), .95, 0, 0);
    root.updateMatrixWorld(true); bake(g, parts);
    const view = paint(512, 358, PICTURE[theme]), p = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.22), new THREE.MeshStandardMaterial({ map: view, roughness: theme === 'ship' ? .3 : .8, ...(theme === 'ship' && { emissive: 0xffffff, emissiveMap: view, emissiveIntensity: .7 }) }));
    if (theme === 'palace') { const x = (view.image as HTMLCanvasElement).getContext('2d')!; nature('sky', (_, i) => { x.globalCompositeOperation = 'destination-over'; x.clearRect(0, 0, 512, 358); x.drawImage(i, i.width * .1, i.height * .35, i.width * .3, i.height * .6, 0, 0, 512, 250); view.needsUpdate = true; nature('range', (_, r) => { x.globalCompositeOperation = 'source-over'; x.drawImage(r, r.width * .2, 0, r.width * .18, r.height, 0, 90, 512, 160); nature('grass', (_, g) => { x.drawImage(g, 0, 0, g.width, g.height, 0, 236, 512, 122); view.needsUpdate = true }) }) }) } p.position.set(.95, 0, .03); g.add(p);
    lids[2] = { k: 0, go: k => { g.rotation.y = -1.35 * k } };
  }
  const clock = place(TURN[3], 3.5); shadow(clock, 1.7); spots[3] = clock;
  {
    const dial = new THREE.Group(), hand = (l: number, w: number) => { const h = new THREE.Group(), m = new THREE.Mesh(box(w, l, .03), mat(0x2a1712)); m.position.y = l / 2 - .03; h.add(m); dial.add(h); return h }; clock.add(dial);
    const fm = new THREE.MeshBasicMaterial({ map: paint(256, 256, face) }), f = new THREE.Mesh(new THREE.CircleGeometry(.36, 32), fm); dial.add(f, new THREE.Mesh(new THREE.TorusGeometry(.38, .05, 8, 32), mat(c.trim)));
    const a = hand(.21, .045), b = hand(.31, .03); a.position.z = .02; b.position.z = .035;
    if (theme === 'pyramid' || theme === 'ship') { add(clock, cyl(.5, .62, .16, theme === 'ship' ? 8 : 4), mat(c.dark), 0, .08); add(clock, cyl(.2, .34, .95, theme === 'ship' ? 8 : 4), mat(c.body), 0, .62); add(clock, cyl(.46, .3, .12, theme === 'ship' ? 8 : 4), mat(c.trim), 0, 1.13); dial.position.set(0, 1.62, .05) }
    else { add(clock, box(.92, .3, .56), mat(c.dark), 0, .15); add(clock, box(.7, 1.25, .42), mat(theme === 'lab' ? 0x74503a : c.body), 0, .9); add(clock, box(.46, .95, .02), mat(0x1c0f0b), 0, .88, .215); add(clock, box(.98, .98, .5), mat(theme === 'lab' ? 0x74503a : c.body), 0, 1.95); add(clock, box(1.1, .12, .6), mat(c.trim), 0, 2.48); dial.position.set(0, 1.95, .27); const p = new THREE.Group(), s = new THREE.Mesh(box(.03, .62, .02), mat(c.trim)), w = new THREE.Mesh(cyl(.11, .11, .03, 18).rotateX(Math.PI / 2), mat(c.trim)); s.position.y = -.31; w.position.y = -.64; p.position.set(0, 1.32, .24); p.add(s, w); clock.add(p); moves.push(t => { p.rotation.z = Math.sin(t * 3) * .16 }) }
    let fast = 0; moves.push((t, dt) => { fast += dt * (.2 + lids[3].k * 9 * Math.max(0, 1 - lids[3].k)); a.rotation.z = -(t * .02 + fast * .3); b.rotation.z = -(t * .24 + fast * 3) });
    lids[3] = { k: 0, go: k => { dial.scale.setScalar(1 + .12 * Math.sin(k * Math.PI)); fm.color.set(k > .5 ? 0xffe49a : 0xffffff) } };
  }

  // Furniture that only makes the place alive
  const flame = (x: number, y: number, z: number, to: THREE.Object3D) => { const f = new THREE.Sprite(fire()), g = new THREE.Sprite(halo()); f.center.set(.5, .06); f.position.set(x, y - .06, z); g.position.set(x, y + .16, z); g.scale.setScalar(1.5); to.add(f, g); const s = x * 7 + z * 3; f.scale.set(.34, .6, 1); moves.push(t => { f.scale.set(.34 + Math.sin(t * 11 + s) * .03, .6 + Math.sin(t * 17 + s) * .07 + Math.sin(t * 7 + s) * .05, 1); f.material.rotation = Math.sin(t * 5 + s) * .06; g.material.opacity = .5 + Math.sin(t * 13 + s) * .06 }) };
  let burning: THREE.SpriteMaterial | undefined, shine: THREE.SpriteMaterial | undefined;
  const fire = () => burning ??= new THREE.SpriteMaterial({ map: paint(128, 256, (x, w, h) => { x.filter = 'blur(5px)'; for (const [k, a] of [[1, '#ff5a0a88'], [.8, '#ff8a1fcc'], [.58, '#ffc14aee'], [.34, '#fff3c4']] as const) { const b = h * .93, r = w * .36 * k, t = b - h * .84 * k; x.fillStyle = a; x.beginPath(); x.moveTo(w / 2, t); x.bezierCurveTo(w / 2 + r * .5, t + (b - t) * .45, w / 2 + r * 1.25, b - r * 1.2, w / 2, b); x.bezierCurveTo(w / 2 - r * 1.25, b - r * 1.2, w / 2 - r * .35, t + (b - t) * .5, w / 2, t); x.fill() } }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = () => shine ??= new THREE.SpriteMaterial({ map: paint(128, 128, x => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, '#ff9a3c88'); g.addColorStop(.3, '#ff7a1f33'); g.addColorStop(1, '#ff600000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128) }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const back = place(Math.PI, 3.6), sideA = place(-.45, 3.95), sideB = place(.45, 3.95), sideC = place(2.55, 3.8), sideD = place(-2.55, 3.8);
  if (theme === 'palace') {
    shadow(back, 3.4, 2.4); add(back, box(2.5, .24, 1.7), mat(0x7a3318), 0, .12); add(back, box(1.2, .5, .9), mat(0xb3202c), 0, .5, -.1); add(back, box(1.3, 1.7, .16), mat(c.trim), 0, 1.2, -.55); add(back, box(1.06, 1.4, .06), mat(0x7d1430), 0, 1.2, -.45); for (const k of [-1, 1]) { add(back, box(.16, .74, .9), mat(c.trim), k * .66, .62, -.1); add(back, ball(.13), mat(c.trim), k * .62, 2.14, -.55); add(back, cyl(.2, .2, .7, 14).rotateZ(Math.PI / 2), mat(k > 0 ? 0x1466b8 : 0x2c7d3f), k * .95, .4, .62) } add(back, new THREE.ConeGeometry(.24, .4, 4), mat(c.trim), 0, 2.24, -.55);
    for (const s of [sideA, sideB]) { add(s, cyl(.12, .3, .1, 14), mat(c.dark), 0, .05); add(s, cyl(.05, .05, 1.5, 8), mat(c.trim), 0, .8); add(s, cyl(.24, .1, .16, 14), mat(c.trim), 0, 1.6); flame(0, 1.66, 0, s) }
    // Dombra and shield on the walls
    const d = new THREE.Group(); d.position.set(0, 1.5, .15); d.rotation.z = .2; sideC.add(d); const body = add(d, ball(.27), mat(0xc27a35), 0, 0, 0); body.scale.set(1, 1.35, .4); add(d, box(.06, 1.1, .05), mat(0x7a3318), 0, .85, .03); add(d, box(.12, .2, .06), mat(0x7a3318), 0, 1.42, .03); add(d, cyl(.055, .055, .02, 12).rotateX(Math.PI / 2), mat(0x20140f), 0, .06, .11);
    add(sideD, cyl(.55, .55, .08, 28).rotateX(Math.PI / 2), mat(0x7d1430), 0, 1.7, .1); add(sideD, new THREE.TorusGeometry(.55, .06, 8, 28), mat(c.trim), 0, 1.7, .12); add(sideD, ball(.17), mat(c.trim), 0, 1.7, .14); for (let i = 0; i < 6; i++) add(sideD, ball(.05), mat(c.trim), Math.cos(i / 6 * TAU) * .36, 1.7 + Math.sin(i / 6 * TAU) * .36, .15);
  } else if (theme === 'ship') {
    const space = paint(1024, 600, (x, w, h) => { x.fillStyle = '#040a1c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.globalAlpha = .3 + (i % 7) / 10; x.fillStyle = i % 9 ? '#fff' : '#ffd9a0'; x.beginPath(); x.arc((i * 397) % w, (i * 211) % h, 1 + i % 3, 0, 7); x.fill() } x.globalAlpha = 1; const g = x.createRadialGradient(w * .62, h * .5, 20, w * .7, h * .62, 210); g.addColorStop(0, '#8fd6ff'); g.addColorStop(.6, '#2f79c9'); g.addColorStop(1, '#0b2350'); x.fillStyle = g; x.beginPath(); x.arc(w * .7, h * .62, 190, 0, 7); x.fill(); x.fillStyle = '#e8eef4'; x.beginPath(); x.arc(w * .24, h * .3, 44, 0, 7); x.fill() }); add(back, box(3, 1.75, .06), new THREE.MeshBasicMaterial({ map: space, toneMapped: false }), 0, 1.95, -.5, false);
    { const x = (space.image as HTMLCanvasElement).getContext('2d')!; for (const [k, a, b, r] of [['moon', 246, 180, 44], ['cloud', 717, 372, 190]] as const) tile(k).ready.push(t => { x.save(); x.beginPath(); x.arc(a, b, r, 0, 7); x.clip(); x.globalCompositeOperation = k === 'moon' ? 'multiply' : 'soft-light'; x.drawImage(t.image as HTMLImageElement, a - r, b - r, r * 2, r * 2); x.globalCompositeOperation = 'multiply'; const g = x.createRadialGradient(a - r * .45, b - r * .45, r * .2, a - r * .2, b - r * .2, r * 1.35); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#9aa'); g.addColorStop(1, '#010308'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); space.needsUpdate = true }) }
    for (const k of [-1, 1]) { add(back, box(3.3, .16, .2), mat(0x98a1ab), 0, 1.95 + k * .95, -.46); add(back, box(.16, 2.05, .2), mat(0x98a1ab), k * 1.58, 1.95, -.46) }
    shadow(back, 3.4, 1.8); add(back, box(2.6, .8, .7), mat(0x454c55), 0, .4, .1); const desk = add(back, box(2.6, .08, .85), mat(0x7d858f), 0, .86, .18); desk.rotation.x = .28; [0xff5d4a, 0xffc12e, 0x5df0a0, 0x46dcf7, 0xffffff].forEach((x, i) => { const b = add(back, box(.22, .05, .16), light(x), -.9 + i * .45, .9, .3); b.rotation.x = .28 });
    for (const s of [sideA, sideB]) for (const k of [-.18, .18]) { add(s, cyl(.1, .1, H, 10), mat(0x98a1ab), k, H / 2, .2); for (const y of [.7, 1.9, 3]) add(s, cyl(.14, .14, .1, 10), mat(k > 0 ? 0xff9e3d : 0x46dcf7), k, y, .2) }
    for (const s of [sideC, sideD]) { shadow(s, 1.8); add(s, cyl(.45, .45, .1, 16), mat(0x33383f), 0, .05); add(s, new THREE.CylinderGeometry(.36, .36, 1.7, 16), new THREE.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: .28, depthWrite: false }), 0, .95, 0, false); add(s, cyl(.45, .45, .14, 16), mat(0x7d858f), 0, 1.85); const q = new THREE.Mesh(new THREE.IcosahedronGeometry(.2), light(s === sideC ? 0xff9e3d : 0x5df0a0)); s.add(q); moves.push(t => { q.position.y = .95 + Math.sin(t * 1.4) * .3; q.rotation.set(t, t * .7, 0) }) }
  } else if (theme === 'lab') {
    shadow(back, 3.6, 1.8); add(back, box(2.8, .1, 1), mat(0x5b3d28), 0, .95); for (const x of [-1.25, 1.25]) for (const z of [-.38, .38]) add(back, box(.1, .92, .1), mat(0x4a3323), x, .46, z);
    const pane = new THREE.MeshStandardMaterial({ color: 0xeaf6f6, roughness: .04, metalness: .1, transparent: true, opacity: .17, depthWrite: false, envMapIntensity: 3 });
    const glass = (to: THREE.Object3D, x: number, y: number, z: number, col: number, s = 1) => { const turn = (p: number[][]) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a * s, b * s)), 32); const b = add(to, turn([[0, .012], [.185, .012], [.19, .04], [.115, .2], [0, .2]]), new THREE.MeshStandardMaterial({ color: col, roughness: .12, emissive: col, emissiveIntensity: .25 }), x, y, z, false); add(to, turn([[0, 0], [.195, 0], [.21, .02], [.2, .05], [.06, .38], [.052, .41], [.052, .55], [.066, .565], [.062, .575]]), pane, x, y, z, false).renderOrder = 2; return b };
    glass(back, -.95, 1, 0, 0x5df25a, 1.2); glass(back, -.35, 1, .1, 0xff5d8a); glass(back, .25, 1, -.05, 0x4aa8ff, 1.35); glass(back, .85, 1, .1, 0xffc12e);
    for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(ball(.045), light(0xb6ff9a)); back.add(q); moves.push(t => { const k = (t * .4 + i / 5) % 1; q.position.set(-.95 + Math.sin(k * 9 + i) * .08, 1.6 + k * .9, 0); q.scale.setScalar(1 - k * .7) }) }
    for (const s of [sideC, sideD]) { add(s, box(1.5, 2.5, .08), mat(0x4a3323), 0, 1.3, -.1); for (const y of [.12, .85, 1.6, 2.4]) add(s, box(1.5, .07, .42), mat(0x74503a), 0, y, .08); for (const k of [-1, 1]) add(s, box(.07, 2.5, .42), mat(0x74503a), k * .75, 1.3, .08); for (let i = 0; i < 9; i++) add(s, box(.11, .42 + (i % 3) * .06, .3), mat([0x7d1430, 0x1466b8, 0x2c7d3f, 0xe08a00][i % 4]), -.6 + i * .135, 1.88, .08); glass(s, -.4, .9, .1, 0xc77dff, .9); glass(s, .05, .9, .1, 0x5df0e0, .9); glass(s, .48, .9, .1, 0xff8a3d, .9) }
    for (const s of [sideA, sideB]) { shadow(s, 1); add(s, cyl(.03, .03, 1.5, 8), mat(0x333333), 0, .8); add(s, cyl(.25, .3, .06, 16), mat(0x333333), 0, .03); const at = new THREE.Group(); at.position.y = 1.85; s.add(at); at.add(new THREE.Mesh(ball(.12), light(0xff5d4a))); for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(.32, .014, 5, 32), light(0x2f6b4f)); o.rotation.set(1.2, i * TAU / 6, 0); at.add(o) } moves.push(t => { at.rotation.y = t * .8 }) }
  } else {
    for (const s of [sideA, sideB]) { add(s, cyl(.3, .36, 2.7, 14), mat(0xbfa578), 0, 1.35, -.05); for (const y of [.5, 1.1, 1.7]) add(s, cyl(.37, .37, .09, 14), mat(y === 1.1 ? 0xc8452f : c.trim), 0, y, -.05); add(s, cyl(.52, .3, .4, 14), mat(0xf0c24d), 0, 2.8, -.05); add(s, box(.12, .12, .4), mat(c.dark), 0, 1.45, .4); add(s, cyl(.15, .06, .24, 10), mat(c.dark), 0, 1.55, .6); flame(0, 1.66, .6, s) }
    shadow(back, 3, 2); add(back, box(2, .5, 1), mat(0xa68a64), 0, .25, -.1); // a sitting cat of the desert
    const cat = new THREE.Group(); cat.position.set(0, .5, -.1); back.add(cat); void flesh('cat', cat, null, stuff('stone', 0xffffff, .9, { roughness: .28, vertexColors: true }), (gold, _b, _c, ao, k) => { k.setHex(gold > .5 ? 0xe0a63c : 0x2a2e36).multiplyScalar(.35 + .65 * ao) }); add(cat, new THREE.TorusGeometry(.205, .04, 10, 40).rotateX(1.32), mat(0xf0c24d), 0, .98, .035);
    for (const s of [sideC, sideD]) { shadow(s, 1.8); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .52 * Math.sqrt(i / 26); add(s, cyl(.09, .09, .035, 10), mat(i % 5 ? 0xf0c24d : 0xffdf7a), Math.cos(a) * q, .05 + (.52 - q) * .75, Math.sin(a) * q).rotation.set(i % 3 * .4, 0, i % 4 * .3) } add(s, cyl(.17, .1, .6, 12), mat(c.trim), .5, .32, -.1); add(s, cyl(.1, .16, .14, 12), mat(0xf0c24d), .5, .68, -.1) }
  }
  bake(root, still);
  // Above every thing: «?» until it is solved, then a tick
  const ask = new THREE.SpriteMaterial({ map: icon('#d23b1f', '?'), depthTest: false }), good = new THREE.SpriteMaterial({ map: icon('#2c7d3f', '✓'), depthTest: false });
  const signs = spots.map((s, i) => { const p = new THREE.Sprite(ask); p.position.set(0, [1.75, 1.85, 2.75, 2.75][i], i === 2 ? .2 : 0); if (i === 3 && (theme === 'ship' || theme === 'pyramid')) p.position.y = 2.35; p.scale.setScalar(.42); p.renderOrder = 4; s.add(p); return p });
  const hits = [...spots, door].map((s, i) => { const h = new THREE.Mesh(box(...([[2.1, 2, 1.5], [1.6, 2.1, 1.3], [2.2, 2.6, .8], [1.5, 2.9, 1.2], [2.7, 3.2, .9]][i] as [number, number, number]))); h.position.y = [1, 1.05, 1.8, 1.4, 1.6][i]; h.visible = false; h.userData.i = i; s.add(h); return h });
  const lamp = new THREE.PointLight(c.lamp, c.power, 14, 1.6); lamp.position.set(.5, 3, .35);
  root.add(new THREE.HemisphereLight(c.sky, c.ground, .75), lamp);
  // Shadows are drawn once: the big things do not move.
  lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -.002; lamp.shadow.normalBias = .03; lamp.shadow.radius = 5; lamp.shadow.camera.near = .3; lamp.shadow.camera.far = 9;
  root.traverse(o => { const m = o as THREE.Mesh, k = m.material as THREE.MeshStandardMaterial; if (m.isMesh && k.isMeshStandardMaterial) { m.receiveShadow = true; m.castShadow = !k.transparent && !k.map && k !== inside } });
  if (theme === 'palace' || theme === 'pyramid') moves.push(t => { lamp.intensity = c.power * (1 + Math.sin(t * 9) * .05 + Math.sin(t * 23) * .03) });
  let open = 0;
  return {
    root, hits,
    set(solved: boolean[], first: boolean) { solved.forEach((s, i) => { signs[i].material = s ? good : ask; (lamps[i].material as THREE.MeshBasicMaterial).color.set(s ? 0xffd35c : 0x3a2a26); if (first && s) { lids[i].k = 1; lids[i].go(1) } }) },
    step(t: number, dt: number, solved: boolean[], out: boolean, calm: boolean) {
      lids.forEach((l, i) => { const to = solved[i] ? 1 : 0; if (l.k !== to) { l.k = Math.min(1, l.k + dt * 1.1); l.go(l.k * l.k * (3 - 2 * l.k)) } });
      if (out && open < 1) { open = Math.min(1, open + dt / .9); const k = open * open * (3 - 2 * open); leaf.forEach((l, i) => { l.position.x = (i ? 1 : -1) * (.53 + k * .98); l.position.z = -.06 * k }); lock.position.y = 1.3 - k * 3; lock.visible = open < .5 }
      if (calm) return;
      moves.forEach(f => f(t, dt)); signs.forEach((s, i) => { const k = solved[i] ? .3 : .42 + Math.sin(t * 3 + i) * .03; s.scale.setScalar(k) });
    },
    glow: light1,
    dispose() { root.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of m.material ? [m.material].flat() : []) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose() } }); ask.map?.dispose(); good.map?.dispose(); ask.dispose(); good.dispose() },
  };
}

export type Rooms = ReturnType<typeof createRooms>;
/** `pick` gets 0–3 for the things and 4 for the door. */
export function createRooms(canvas: HTMLCanvasElement, pick: (i: number) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .05, 40), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.background = new THREE.Color(0x1a0a10);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
  const free = openPool(() => { renderer.shadowMap.needsUpdate = true; if (!raf) draw(0) });
  // A bright lamp above, warm walls and a dark floor, so that metal and glass have something to mirror
  const around = paint(256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(.16, '#f3e6d2'); g.addColorStop(.3, '#8a7a68'); g.addColorStop(.55, '#6a5a4c'); g.addColorStop(1, '#1e1814'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (const a of [.12, .45, .78]) x.fillRect(w * a, h * .2, w * .07, h * .2) });
  around.mapping = THREE.EquirectangularReflectionMapping; scene.environment = around; scene.environmentIntensity = .55;
  let room: ReturnType<typeof build> | null = null, now: Theme | null = null, solved = [false, false, false, false], raf = 0, last = 0, time = 0, paused = false;
  let yaw = 0, pitch = 0, spin = 0, goal: number | null = null, out = false, walk = 0, detail = Math.min(devicePixelRatio, 1.75), slow = 0, seen = 0, lost = false;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setPixelRatio(detail); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w > h ? 56 : 68; camera.updateProjectionMatrix() };
  const draw = (dt: number) => {
    if (!room || lost) return;
    time += dt;
    if (goal !== null) { const d = Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)); yaw += d * (calm ? 1 : 1 - Math.exp(-dt * 7)); pitch *= Math.exp(-dt * 5); if (Math.abs(d) < .004) goal = null } else if (Math.abs(spin) > .001) { yaw += spin * dt; spin *= Math.exp(-dt * 4) }
    if (out) walk = Math.min(1, walk + dt / 1.7);
    const go = Math.max(0, walk - .4) / .6, x = Math.sin(yaw), z = -Math.cos(yaw), k = -1.25 * (1 - go) + 3.4 * go * go;
    camera.position.set(x * k, 1.62 + (calm ? 0 : Math.sin(time * 1.1) * .012), z * k); camera.lookAt(x * 9, 1.5 + pitch * 9, z * 9);
    room.step(time, dt, solved, out, calm);
    renderer.render(scene, camera);
  };
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop);
    const gap = t - last; last = t;
    // A weak phone gets fewer pixels instead of a stuttering picture.
    if (gap < 1500 && !document.hidden) { seen++; if (gap > 30) slow++; if (gap > 100) slow += 2; if (seen >= 24 || slow >= 18) { if (slow > 12) { if (detail > .6) { detail = Math.max(.6, detail * .72); size() } else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true }) } } seen = slow = 0 } }
    draw(Math.min(.05, gap / 1000 || 0));
  };
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (!paused && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop) } };
  const ro = new ResizeObserver(() => { size(); if (!raf) draw(0) }); ro.observe(canvas); size();
  let down: { id: number; x: number; y: number; t: number; moved: number; at: number } | null = null;
  const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  const start = (e: PointerEvent) => { if (down || out) return; canvas.setPointerCapture(e.pointerId); down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0, at: e.timeStamp }; goal = null; spin = 0 };
  const move = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y, k = 2.4 / Math.max(320, Math.min(700, canvas.clientWidth)), dt = Math.max(8, e.timeStamp - down.at);
    down.moved += Math.abs(dx) + Math.abs(dy); yaw -= dx * k; pitch = Math.max(-.45, Math.min(.5, pitch + dy * .0022)); spin = -dx * k / dt * 1000; Object.assign(down, { x: e.clientX, y: e.clientY, at: e.timeStamp });
  };
  const end = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const tap = down.moved < 12 && e.timeStamp - down.t < 700; if (tap || e.timeStamp - down.at > 90) spin = 0; down = null;
    if (!tap || !room || e.type !== 'pointerup') return;
    const b = canvas.getBoundingClientRect(); ray.setFromCamera(v.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    const h = ray.intersectObjects(room.hits, false)[0]; if (h) pick(h.object.userData.i);
  };
  const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { spin = 0; goal = (goal ?? yaw) + (e.key === 'ArrowLeft' ? -.6 : .6) } };
  const gone = (e: Event) => { e.preventDefault(); lost = true }, back = () => { lost = false; size() };
  canvas.addEventListener('pointerdown', start); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('keydown', key);
  canvas.addEventListener('webglcontextlost', gone); canvas.addEventListener('webglcontextrestored', back); document.addEventListener('visibilitychange', run);
  run();
  return {
    enter(theme: Theme, s: boolean[]) {
      if (room) { scene.remove(room.root); room.dispose() }
      room = build(theme); now = theme; solved = s; out = false; walk = 0; room.set(s, true); scene.add(room.root); renderer.shadowMap.needsUpdate = true; yaw = calm ? 0 : -1.5; pitch = 0; spin = 0; goal = 0; seen = slow = 0;
    },
    get theme() { return now },
    set(s: boolean[]) { solved = s; room?.set(s, false) },
    look(i: number) { spin = 0; goal = i < 4 ? TURN[i] : 0 },
    turn(k: number) { spin = 0; goal = (goal ?? yaw) + k * .8 },
    /** The door slides open and the team walks through. */
    leave() { goal = 0; spin = 0; out = true; return new Promise<void>(ok => setTimeout(ok, calm ? 300 : 1900)) },
    /** Nothing is drawn behind a question, so typing and tapping stay quick. */
    pause(on: boolean) { if (paused === on) return; paused = on; run() },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', run); room?.dispose(); free(); around.dispose(); renderer.dispose() },
  };
}
