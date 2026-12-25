// Buildings and wonders of nature on the maps: models with painted light, made by scripts/places.
import * as THREE from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { nature, onRedraw } from './stage';

const FILES = import.meta.glob<string>('../assets/places/*.{bin,webp}', { eager: true, import: 'default', query: '?url' });
const file = (name: string) => FILES['../assets/places/' + name];
export const hasPlace = (id: string) => !!file(id + '.bin');

export type Raw = { at: Float32Array; uv: Uint16Array; n: Int8Array; index: Uint16Array; parts: number[] };
const made = new Map<string, Promise<Raw>>(), shots = new Map<string, HTMLImageElement>();
/** Undoes `build` in kit.py: neighbours differ little, so the files keep only the differences. */
export function read(buf: ArrayBuffer): Raw {
  const [n, ...parts] = new Uint32Array(buf, 0, 4), box = new Float32Array(buf, 16, 6), z = unzlibSync(new Uint8Array(buf, 40)); let o = 0;
  const wide = (rows: number, k: number) => { const m = rows * k, a = new Uint16Array(m); for (let c = 0; c < k; c++) for (let i = 0, v = 0; i < rows; i++) { const j = o + c * rows + i; v = v + z[j] + (z[j + m] << 8) & 65535; a[i * k + c] = v } o += m * 2; return a };
  const p = wide(n, 3), uv = wide(n, 2), at = new Float32Array(n * 3), nr = new Int8Array(n * 3);
  for (let i = 0; i < p.length; i++) at[i] = box[i % 3] + p[i] / 65535 * (box[3 + i % 3] - box[i % 3]);
  for (let c = 0; c < 3; c++) for (let i = 0, v = 0; i < n; i++) nr[i * 3 + c] = v = v + z[o++] << 24 >> 24;
  const m = (parts[0] + parts[1] + parts[2]) * 3, index = new Uint16Array(m); for (let i = 0, v = 0; i < m; i++) index[i] = v = v + z[o + i] + (z[o + m + i] << 8) & 65535;
  return { at, uv, n: nr, index, parts };
}
/** The model of a place, about two units wide and looking to +z. It is empty until its files have come. */
export function place(id: string, scene: THREE.Scene, shadows = true) {
  const g = new THREE.Group(), done = onRedraw(); let img = shots.get(id), gone = false;
  if (!img) { img = new Image(); img.src = file(id + '.webp'); shots.set(id, img) }
  if (!made.has(id)) { const p = fetch(file(id + '.bin')).then(r => r.arrayBuffer()).then(read); p.catch(() => made.delete(id)); made.set(id, p) }
  g.userData.drop = () => { gone = true };
  const pic = img, seen = pic.complete && pic.naturalWidth ? Promise.resolve() : new Promise<void>((yes, no) => { pic.addEventListener('load', () => yes(), { once: true }); pic.addEventListener('error', () => { shots.delete(id); no() }, { once: true }) });
  void Promise.all([made.get(id)!, seen]).then(([r]) => {
    if (gone) return;
    const b = new THREE.BufferGeometry(), map = new THREE.Texture(pic); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
    b.setAttribute('position', new THREE.BufferAttribute(r.at, 3)); b.setAttribute('uv', new THREE.BufferAttribute(r.uv, 2, true)); b.setAttribute('normal', new THREE.BufferAttribute(r.n, 3, true)); b.setIndex(new THREE.BufferAttribute(r.index, 1));
    const looks = [{ roughness: .9 }, { roughness: .22, envMapIntensity: .55 }, { roughness: .3, metalness: .85, envMapIntensity: 1.5 }].map(q => new THREE.MeshStandardMaterial({ map, color: 0xeeebe6, ...q }));
    r.parts.reduce((from, k, i) => { if (k) b.addGroup(from, k * 3, i); return from + k * 3 }, 0);
    looks[0].addEventListener('dispose', () => map.dispose());
    const m = new THREE.Mesh(b, looks); m.castShadow = m.receiveShadow = shadows; g.add(m); done();
    // Glazed tiles, water and gold reflect the sky.
    nature('sky', () => { const e = scene.userData.env as THREE.Texture | undefined; if (e && !gone) for (const w of looks.slice(1)) { w.envMap = e; w.needsUpdate = true } });
  }, () => {});
  return g;
}
