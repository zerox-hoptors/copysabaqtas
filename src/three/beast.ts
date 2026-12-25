// Sculpted animals and people: meshes made by scripts/beasts, moved by bones.
import * as THREE from 'three';
import { onRedraw } from './stage';

const FILES = import.meta.glob<string>('../assets/beasts/*.{bin,webp}', { eager: true, import: 'default', query: '?url' });
export const beastFile = (name: string) => FILES['../assets/beasts/' + name];
export type Raw = { geo: THREE.BufferGeometry; paint: Uint8Array; skinned: boolean };
const made = new Map<string, Promise<Raw>>();

/** Reads the format written by `pack` in clay.py. */
export function beast(name: string): Promise<Raw> {
  if (!made.has(name)) made.set(name, fetch(beastFile(name + '.bin')).then(r => r.arrayBuffer()).then(buf => {
    const [, n, faces, bits] = new Uint32Array(buf, 0, 4), skinned = bits & 1, box = new Float32Array(buf, 16, 6); let at = 40;
    const take = <T extends { BYTES_PER_ELEMENT: number; new(b: ArrayBuffer, o: number, l: number): ArrayLike<number> }>(T: T, k: number, count = n) => { const a = new T(buf, at, count * k); at += count * k * T.BYTES_PER_ELEMENT; const o = new Array<number>(count * k); for (let i = 0; i < count; i++) for (let c = 0; c < k; c++) o[i * k + c] = a[c * count + i]; return o };
    const g = new THREE.BufferGeometry(), p = take(Uint16Array, 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.map((v, i) => box[i % 3] + v / 65535 * (box[3 + i % 3] - box[i % 3])), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(take(Int8Array, 3)), 3, true));
    const paint = new Uint8Array(take(Uint8Array, 4));
    if (skinned) { g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(take(Uint8Array, 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(take(Uint8Array, 4)), 4, true)) }
    if (bits & 2) { at += at % 2; g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(take(Uint16Array, 2)), 2, true)) }
    at += at % 2; g.setIndex(new THREE.Uint16BufferAttribute(take(Uint16Array, 3, faces), 1));
    return { geo: g, paint, skinned: !!skinned };
  }));
  return made.get(name)!;
}
export type Joint = readonly [name: string, parent: number, x: number, y: number, z: number];
/** Bones from joints given in model space. */
export function rig(joints: readonly Joint[]) {
  const bones = joints.map(([name, p, x, y, z]) => { const b = new THREE.Bone(); b.name = name; const q = p < 0 ? [0, 0, 0] : joints[p].slice(2) as number[]; b.position.set(x - q[0], y - q[1], z - q[2]); return b });
  joints.forEach(([, p], i) => { if (p >= 0) bones[p].add(bones[i]) });
  return { bones, by: Object.fromEntries(bones.map(b => [b.name, b])) as Record<string, THREE.Bone>, skeleton: () => new THREE.Skeleton(bones, joints.map(([, , x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z))) };
}
/** Adds a skinned body to `parent` when its file has come. `color` turns the painted shares of a corner into its colour. */
export function flesh(name: string, parent: THREE.Object3D, skeleton: THREE.Skeleton | null, material: THREE.Material, color: (a: number, b: number, c: number, ao: number, out: THREE.Color, i: number, g: THREE.BufferGeometry) => void) {
  const done = onRedraw();
  return beast(name).then(({ geo, paint }) => {
    const g = new THREE.BufferGeometry(), c = new THREE.Color(), n = geo.attributes.position.count, col = new Uint16Array(n * 3);
    for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(geo.index);
    for (let i = 0; i < n; i++) { color(paint[i * 4] / 255, paint[i * 4 + 1] / 255, paint[i * 4 + 2] / 255, paint[i * 4 + 3] / 255, c, i, geo); col[i * 3] = Math.min(65535, c.r * 65535); col[i * 3 + 1] = Math.min(65535, c.g * 65535); col[i * 3 + 2] = Math.min(65535, c.b * 65535) }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
    let m: THREE.Mesh;
    if (skeleton) { const s = new THREE.SkinnedMesh(g, material); s.bind(skeleton, new THREE.Matrix4()); s.frustumCulled = false; m = s } else m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true; parent.add(m); done(); return m;
  });
}
const shots = new Map<string, HTMLImageElement>();
/** A picture from the beasts folder as a texture of this stage. */
export function picture(name: string, use: (t: THREE.Texture) => void) {
  const done = onRedraw(); let i = shots.get(name);
  if (!i) { i = new Image(); i.src = beastFile(name); shots.set(name, i) }
  const go = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; use(t); done() };
  i.complete && i.naturalWidth ? go() : i.addEventListener('load', go, { once: true });
}

/** Bends an arm of two bones so that its end reaches (tx, ty); angles are turns from the rest pose in the xy plane. */
export function reach(ax: number, ay: number, a: readonly [number, number], b: readonly [number, number], tx: number, ty: number, side: number) {
  const la = Math.hypot(...a), lb = Math.hypot(...b), dx = tx - ax, dy = ty - ay, d = Math.min(la + lb - .0015, Math.max(Math.abs(la - lb) + .01, Math.hypot(dx, dy))), base = Math.atan2(dy, dx);
  const u = base + side * Math.acos(Math.min(1, Math.max(-1, (la * la + d * d - lb * lb) / (2 * la * d)))), kx = ax + Math.cos(u) * la, ky = ay + Math.sin(u) * la, ex = ax + Math.cos(base) * d, ey = ay + Math.sin(base) * d;
  const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
  return [wrap(u - Math.atan2(a[1], a[0])), wrap(Math.atan2(ey - ky, ex - kx) - Math.atan2(b[1], b[0]))] as const;
}

/** Locks of hair as curved ribbons. Each lock: root, direction it falls to, length, width; skinned to one or two bones. */
export type Lock = { at: THREE.Vector3Like; out: THREE.Vector3Like; fall: THREE.Vector3Like; len: number; wide: number; across: THREE.Vector3Like; bones: (t: number) => [number, number, number]; tone: number };
export function hair(locks: Lock[], steps = 6, keepOut?: (x: number, y: number, z: number) => number) {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], col: number[] = [], bi: number[] = [], bw: number[] = [], idx: number[] = [], way: number[] = [];
  const p = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), n = new THREE.Vector3();
  for (const l of locks) {
    p.copy(l.at); d.copy(l.out).normalize();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; a.copy(l.across).normalize(); n.crossVectors(a, d).normalize(); const w = l.wide / 2 * (1 - t * .35), [b0, b1, k] = l.bones(t), base = pos.length / 3;
      for (const s of [-1, 1]) { pos.push(p.x + a.x * w * s, p.y + a.y * w * s, p.z + a.z * w * s); uv.push((s + 1) / 2, 1 - t); nor.push(n.x + a.x * s * .5, n.y + a.y * s * .5, n.z + a.z * s * .5); col.push(l.tone, l.tone, l.tone); bi.push(b0, b1, 0, 0); bw.push(1 - k, k, 0, 0); way.push(t * t) }
      if (keepOut && i) for (let q = base; q < base + 2; q++) pos[q * 3 + 2] = keepOut(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]);
      if (i < steps) idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      p.addScaledVector(d, l.len / steps); d.lerp(a.copy(l.fall).normalize(), .42).normalize();
    }
  }
  const g = new THREE.BufferGeometry(), f = (k: string, v: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
  f('position', pos, 3); f('normal', nor, 3); f('uv', uv, 2); f('color', col, 3); f('sway', way, 1); f('skinWeight', bw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bi, 4)); g.setIndex(idx);
  return g;
}
/** Hair that waves: `wind.value` is (time, force). */
export function hairSkin(color: THREE.ColorRepresentation) {
  const wind = { value: new THREE.Vector2() }, m = new THREE.MeshStandardMaterial({ color, roughness: .62, envMapIntensity: .55, side: THREE.DoubleSide, vertexColors: true, alphaTest: .42, visible: false });
  m.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform vec2 wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
    transformed += sway * wind.y * vec3(-.10 + .035 * sin(wind.x * 1.7 + position.x * 9.), .06 + .05 * sin(wind.x * 2. + position.x * 7. + position.y * 5.), .03 * sin(wind.x * 1.3 + position.y * 11.));`) };
  m.customProgramCacheKey = () => 'hair';
  picture('strands.webp', t => { m.map = t; m.visible = true; m.needsUpdate = true });
  return { m, wind };
}
