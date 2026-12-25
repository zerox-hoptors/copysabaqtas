// 3D parts of the live quiz: the leaders' race between questions and the podium.
import * as THREE from 'three';
import { createHorse } from './animals';
import { createStage, mesh, stuff, yurt } from './stage';

const LOOKS = [[0x8a4522, 0x1f1210, 0xc8262f], [0xe9dcc6, 0xb99f80, 0x1466b8], [0x3a221a, 0x140c0a, 0x2c7d3f], [0xc58a45, 0xf0dcb4, 0xe08a00], [0x6e6a70, 0x2a2830, 0x6a3fa0]];
export function plate(text: string, height: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, font = '700 60px "Golos Text Variable",Arial,sans-serif';
  x.font = font;
  const s = text.length > 14 ? text.slice(0, 13) + '…' : text, w = Math.ceil(x.measureText(s).width) + 56;
  c.width = w; c.height = 96;
  x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#141d4a'; x.beginPath(); x.roundRect(0, 0, w, 96, 28); x.fill();
  x.fillStyle = '#fff'; x.fillText(s, 28, 51);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const p = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, depthTest: false }));
  p.scale.set(height * w / 96, height, 1); p.renderOrder = 5;
  return p;
}
const ease = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));

export type Rider = { name: string; from: number; to: number };
/** Riders gallop from their earlier place to the new one; 0 is the leader, larger is further behind. */
export function baigeScene(canvas: HTMLCanvasElement, riders: Rider[]) {
  const s = createStage(canvas, { fov: 34 }), gap = 1.9, back = -(riders.length - 1) * gap;
  const run = riders.map((r, i) => {
    const [coat, mane, chapan] = LOOKS[i % LOOKS.length], h = createHorse({ coat, mane, chapan, far: riders.length > 6 }), n = plate(r.name, .62);
    s.scene.add(h.root, n);
    return { ...r, h, n, z: back + i * gap, x: -r.from, phase: i * 1.7 };
  });
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(900, -back + 3.4).rotateX(-Math.PI / 2), stuff('soil', 0xc98a52, 4.2, { roughness: 1, world: true, bump: 2.4 }));
  dirt.position.set(300, .012, back / 2); dirt.receiveShadow = true; s.scene.add(dirt);
  s.clearGrass((_, z) => z < 1.8 && z > back - 1.8);
  const camp = Array.from({ length: 7 }, (_, i) => { const y = yurt(1 + (i % 3) * .15); y.position.set(i * 22, 0, back - 11 - (i % 3) * 5); s.scene.add(y); return y });
  let road = 0;
  s.start((dt, t) => {
    const pace = 1 - .82 * Math.min(1, Math.max(0, (t - 4) / 1.6));
    road += dt * 11 * pace;
    for (const r of run) {
      if (t > .7) r.x = ease(r.x, -r.to, dt, 1.3);
      r.phase += dt * (2 + 9 * pace);
      r.h.root.position.set(road + r.x, 0, r.z); r.h.pose(r.phase, .25 + .75 * pace);
      r.n.position.set(road + r.x - .1, 2.95, r.z);
    }
    for (const y of camp) if (y.position.x < road - 60) y.position.x += 154;
    const far = Math.max(1, 1.9 / s.camera.aspect);
    s.camera.position.set(road - 3.4, 5 * far, 12.4 * far); s.camera.lookAt(road - 4.2, 1.25, back / 2);
  });
  return s.dispose;
}
export function podiumScene(canvas: HTMLCanvasElement, names: string[]) {
  const s = createStage(canvas, { fov: 36 }), places = [[0, 1.9, 0xffb14a], [-3.7, 1.15, 0xd9dde2], [3.7, .7, 0xc9824a]];
  const top = names.slice(0, 3).map((name, i) => {
    const [x, h, color] = places[i], [coat, mane, chapan] = LOOKS[[1, 0, 2][i]], horse = createHorse({ coat, mane, chapan }), n = plate(name, .74);
    s.scene.add(mesh(new THREE.CylinderGeometry(1.6, 1.75, h, 40), stuff('felt', 0x00808f, 1, { orna: 0xffd98a, ornaSize: .95 }), x, h / 2), mesh(new THREE.CylinderGeometry(1.66, 1.66, .16, 40), stuff('metal', color, .9, { metalness: .45, roughness: .3 }), x, h));
    horse.root.rotation.y = -.75; n.position.set(x, h + 3.2, 0); s.scene.add(horse.root, n);
    return { horse, n, x, h: h + .08, at: [2.6, 1.4, .3][i] };
  });
  for (const [x, z] of [[-13, -14], [13, -13], [-22, -20], [22, -22]]) { const y = yurt(1.25); y.position.set(x, 0, z); s.scene.add(y) }
  s.clearGrass((x, z) => Math.abs(x) < 7 && Math.abs(z) < 3);
  const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), 260), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const seed = Array.from({ length: bits.count }, () => [Math.random() * 18 - 9, Math.random() * 10, Math.random() * 6 - 2, .8 + Math.random() * 1.2, Math.random() * 6]);
  [0xffb14a, 0xc8262f, 0x1466b8, 0x2c7d3f, 0xffffff].map(c => new THREE.Color(c)).forEach((c, k, a) => { for (let i = k; i < bits.count; i += a.length) bits.setColorAt(i, c) });
  bits.frustumCulled = false; s.scene.add(bits);
  const draw = (_: number, time: number) => {
    const t = s.still ? 9 : time;
    for (const p of top) {
      const k = Math.min(1, Math.max(0, (t - p.at) / .5)), y = p.h + (1 - k) ** 2 * 7;
      p.horse.root.visible = p.n.visible = k > 0;
      p.horse.root.position.set(p.x, y, 0); p.horse.pose(t * 1.5 + p.x, .04); p.n.position.y = y + 3.05;
    }
    seed.forEach(([x, y, z, f, r], i) => { const on = t > 3.1; m.compose(v.set(x + Math.sin(t + r) * .5, on ? 9 - (y + (t - 3) * f) % 10 : -5, z), q.setFromEuler(e.set(t * f + r, t + r, r)), one); bits.setMatrixAt(i, m) });
    bits.instanceMatrix.needsUpdate = true;
    const far = Math.max(1, 1.5 / s.camera.aspect);
    s.camera.position.set(s.still ? 0 : Math.sin(t * .25) * 1.4, 3.6, 15.5 * far); s.camera.lookAt(0, 2.9, 0);
  };
  if (s.still) s.once(draw); else s.start(draw);
  return s.dispose;
}
