// More 3D quiz scenes. Each one shows four targets, reports a pick at once and then plays the outcome.
import * as THREE from 'three';
import { LETTERS, PICKS, type Arcade } from './games';
import { createPerson } from './person';
import { createStage, mat, meadow, mesh, sign, stuff, yurt, type Stage } from './stage';

type Make = (canvas: HTMLCanvasElement, onPick: (i: number) => void) => Arcade;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wide = (s: Stage, k: number) => Math.max(1, k / s.camera.aspect) * (s.camera.aspect < 1 ? 1.24 : 1);

/** Small timeline: every entry gets 0…1 while it runs. */
function timeline() {
  let list: { t: number; dur: number; wait: number; f: (u: number) => void; end?: () => void }[] = [];
  return {
    add(dur: number, f: (u: number) => void, end?: () => void, wait = 0) { list.push({ t: 0, dur, wait, f, end }) },
    clear() { list = [] },
    tick(dt: number) { for (const a of [...list]) { if (a.wait > 0) { a.wait -= dt; continue } a.t += dt; a.f(Math.min(1, a.t / a.dur)); if (a.t >= a.dur) { list = list.filter(x => x !== a); a.end?.() } } },
  };
}
/** Picks the target nearest to the finger, so small screens stay playable. */
function tap(canvas: HTMLCanvasElement, s: Stage, points: () => THREE.Vector3[], f: (i: number) => void) {
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect(); let best = -1, near = Math.max(64, r.width * .11);
    points().forEach((p, i) => { p.project(s.camera); const d = Math.hypot((p.x + 1) / 2 * r.width + r.left - e.clientX, (1 - p.y) / 2 * r.height + r.top - e.clientY); if (d < near) { near = d; best = i } });
    if (best >= 0) f(best);
  });
}
const where = (o: THREE.Object3D) => o.getWorldPosition(V());
const arc = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, h: number) => (u: number) => { o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * h };

/** A person who looks towards +z. */
function person(coat: number) { const g = new THREE.Group(), man = createPerson({ chapan: coat }); man.root.rotation.y = -Math.PI / 2; man.root.scale.setScalar(1.12); man.walk(0, 0); g.add(man.root); return { g, man } }
const camp = (s: Stage, at: [number, number][]) => at.forEach(([x, z]) => { const y = yurt(1.1); y.position.set(x, 0, z); s.scene.add(y) });

// ---------- Пенальти ----------
/** A real ball: panels, seams and grain are painted from the direction of every point. */
function painted(kind: 'foot' | 'basket', r: number) {
  const W = 512, H = 256, c = document.createElement('canvas'), x = c.getContext('2d')!, im = x.createImageData(W, H), p = new THREE.Vector3(); c.width = W; c.height = H;
  const G = (1 + Math.sqrt(5)) / 2, five: THREE.Vector3[] = [], six: THREE.Vector3[] = [];
  for (const a of [-1, 1]) for (const b of [-G, G]) five.push(new THREE.Vector3(0, a, b), new THREE.Vector3(a, b, 0), new THREE.Vector3(b, 0, a));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const d of [-1, 1]) six.push(new THREE.Vector3(a, b, d)); six.push(new THREE.Vector3(0, a / G, b * G), new THREE.Vector3(a / G, b * G, 0), new THREE.Vector3(a * G, 0, b / G)) }
  five.forEach(v => v.normalize()); six.forEach(v => v.normalize());
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W * Math.PI * 2, v = j / H * Math.PI, k = (j * W + i) * 4, n = Math.random() * 12 - 6; p.set(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v));
    let q: number[];
    if (kind === 'foot') { let a = -1, b = -1, black = false; for (const f of five) { const d = p.dot(f) * 1.0125; if (d > a) { b = a; a = d; black = true } else if (d > b) b = d } for (const f of six) { const d = p.dot(f); if (d > a) { b = a; a = d; black = false } else if (d > b) b = d } const seam = Math.min(1, (a - b) / .012); q = (black ? [30, 32, 40] : [250, 250, 246]).map(z => z * (.45 + .55 * seam)) }
    else { const seam = Math.min(Math.abs(p.x), Math.abs(p.y), Math.abs(Math.hypot(p.x, p.y * .75) - .62) * 1.1) / .022, dot = (Math.sin(u * 70) * Math.sin(v * 70)) * 9; q = (seam < 1 ? [46, 24, 14] : [226 + dot, 112 + dot, 38 + dot]) }
    q.forEach((z, w) => { im.data[k + w] = z + n }); im.data[k + 3] = 255;
  }
  const g = new THREE.Group(); x.putImageData(im, 0, 0); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  g.add(mesh(new THREE.SphereGeometry(r, 36, 24), mat(0xffffff, { map, roughness: kind === 'foot' ? .35 : .7 })));
  return g;
}
export const penaltyScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 44, lift: true }), tl = timeline(), Z = -9, white = stuff('metal', 0xffffff, 1, { roughness: .35 });
  s.clearGrass((x, z) => Math.abs(x) < 15 && z > -14);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(30, 40).rotateX(-Math.PI / 2), meadow(false, 0xa8d890)); field.position.set(0, .01, 6); field.receiveShadow = true;
  s.scene.add(field);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 4).rotateX(-Math.PI / 2), meadow(false, 0xd0f0b0)); m.position.set(0, .015, -10 + i * 8); m.receiveShadow = true; s.scene.add(m) }
  for (const x of [-5.2, 5.2]) s.scene.add(mesh(new THREE.CylinderGeometry(.1, .1, 4.4, 12), white, x, 2.2, Z));
  s.scene.add(mesh(new THREE.CylinderGeometry(.1, .1, 10.6, 12).rotateZ(Math.PI / 2), white, 0, 4.4, Z), mesh(new THREE.PlaneGeometry(10.4, .12).rotateX(-Math.PI / 2), white, 0, .03, Z, false));
  const net: number[] = [];
  for (let i = 0; i <= 26; i++) net.push(-5.2 + i * .4, 0, Z - 1.8, -5.2 + i * .4, 4.4, Z - .9);
  for (let i = 0; i <= 11; i++) net.push(-5.2, i * .4, Z - 1.8 + i * .082, 5.2, i * .4, Z - 1.8 + i * .082);
  s.scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(net, 3)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .65 })));
  camp(s, [[-17, -26], [16, -28], [3, -40]]);
  const spots = [V(-3.7, 3.3, Z), V(3.7, 3.3, Z), V(-3.7, 1.1, Z), V(3.7, 1.1, Z)], signs = spots.map((p, i) => { const l = sign(LETTERS[i], PICKS[i], 1.5); l.position.copy(p); s.scene.add(l); return l });
  const ball = painted('foot', .36), keeper = person(0xe0a01e), home = V(0, .36, -2); s.scene.add(ball, keeper.g); keeper.g.scale.setScalar(1.3);
  let active = false, pick = -1;
  const shoot = (i: number) => { if (!active) return; active = false; pick = i; onPick(i) };
  tap(canvas, s, () => signs.map(where), shoot);
  s.start((dt, t) => {
    tl.tick(dt);
    if (active) { keeper.g.position.set(Math.sin(t * 1.8) * 1.1, Math.abs(Math.sin(t * 5)) * .07, Z + .5); keeper.g.rotation.z = 0; const k = Math.sin(t * 3) * .15; keeper.man.walk(t * 5, .35); keeper.man.by.hips.position.y -= .06; keeper.man.both('thigh', [.35, -1, .32]); keeper.man.both('shin', [-.3, -1, .12]); keeper.man.both('arm', [.35, -.1 + k, 1]); keeper.man.both('fore', [.75, .55 + k, .5]) }
    signs.forEach((l, i) => { if (active) l.scale.setScalar(1.5 + Math.sin(t * 3 + i) * .06) });
    const w = wide(s, 1.35); s.camera.position.set(0, 2.6 + w * .5, 3.2 + 5.4 * w); s.camera.lookAt(0, 1.9, Z);
  });
  return {
    next() { tl.clear(); ball.position.copy(home); ball.rotation.set(0, 0, 0); signs.forEach(l => { l.visible = true; l.scale.setScalar(1.5) }); active = true },
    result(picked, right) {
      const goal = picked === right, to = spots[picked], from = keeper.g.position.clone(), side = goal ? -Math.sign(to.x) : Math.sign(to.x), dive = V(side * 2.7, goal ? .2 : Math.max(0, to.y - 1.7), Z + .5);
      tl.add(.55, u => { arc(ball, home, goal ? V(to.x, to.y, Z - 1) : V(to.x, to.y, Z + .9), .7)(u); ball.rotation.x -= .4 }, () => { const p = ball.position.clone(); tl.add(.8, u => { ball.position.set(p.x + (goal ? 0 : -p.x * .35 * u), Math.max(.36, p.y * (1 - u * u)), p.z + (goal ? 0 : u * 4)) }) });
      tl.add(.5, u => { keeper.g.position.lerpVectors(from, dive, u); keeper.g.rotation.z = -side * 1.25 * u; const e = Math.min(1, u * 2); keeper.man.both('arm', [.35 - .2 * e, -.1 + 1.1 * e, 1 - .75 * e]); keeper.man.both('fore', [.75 - .6 * e, .55 + .45 * e, .5 - .45 * e]); keeper.man.aim(side > 0 ? 'thighR' : 'thighL', [.35 + .5 * e, -1, side > 0 ? -.3 : .3]); keeper.man.aim(side > 0 ? 'shinR' : 'shinL', [-.3 - .8 * e, -1, 0]) });
      signs[picked].visible = goal; signs[right].scale.setScalar(2.1);
    },
    choose: shoot, dispose: s.dispose,
  };
};
