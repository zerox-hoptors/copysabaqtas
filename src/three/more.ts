// More 3D quiz scenes. Each one shows four targets, reports a pick at once and then plays the outcome.
import * as THREE from 'three';
import { LETTERS, PICKS, type Arcade } from './games';
import { flesh } from './beast';
import { createPerson } from './person';
import { createStage, mat, meadow, mesh, sea, shadeBy, sign, stuff, yurt, type Stage } from './stage';

type Make = (canvas: HTMLCanvasElement, onPick: (i: number) => void) => Arcade;
const lane = (i: number, gap: number) => (i - 1.5) * gap, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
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
/** Bits that fly out of a point: gold, stone or balloon scraps. */
function burst(s: Stage, geo: THREE.BufferGeometry, m: THREE.Material, n: number) {
  const bits = Array.from({ length: n }, () => { const b = mesh(geo, m); b.visible = false; s.scene.add(b); return { b, v: V(), life: 0 } });
  return {
    fire(p: THREE.Vector3, power = 5) { for (const x of bits) { x.life = 1.6; x.b.visible = true; x.b.position.copy(p); x.v.set((Math.random() - .5) * power, Math.random() * power + 1, (Math.random() - .5) * power) } },
    tick(dt: number, g = 9) { for (const x of bits) if (x.life > 0) { x.life -= dt; x.v.y -= g * dt; x.b.position.addScaledVector(x.v, dt); x.b.rotation.x += dt * 7; x.b.rotation.y += dt * 5; x.b.visible = x.life > 0 } },
  };
}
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

// ---------- Баскетбол ----------
export const basketScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 44, lift: true }), tl = timeline(), gap = 4, Z = -8;
  s.clearGrass((x, z) => Math.abs(x) < 13 && z > -13);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 34).rotateX(-Math.PI / 2), stuff('planks', 0xd9a066, 3.4, { roughness: .3, bump: .7 })); floor.position.set(0, .01, 4); floor.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.75, 48).rotateX(-Math.PI / 2), mat(0xffffff)); ring.position.set(0, .03, -1.5); s.scene.add(floor, ring);
  camp(s, [[-18, -24], [17, -26], [0, -36]]);
  const hoops = PICKS.map((c, i) => {
    const g = new THREE.Group(), red = mat(0xe0531f);
    g.add(mesh(new THREE.CylinderGeometry(.11, .15, 4.2, 12), stuff('metal', 0x5a6670, .8, { metalness: .5, roughness: .4 }), 0, 2.1, -1), mesh(new THREE.BoxGeometry(2.4, 1.7, .12), stuff('paper', 0xffffff, 1), 0, 4.5, -.75), ...[[0, 5.32, 2.44, .07], [0, 3.68, 2.44, .07], [-1.2, 4.5, .07, 1.7], [1.2, 4.5, .07, 1.7]].map(([x, y, w, h]) => mesh(new THREE.BoxGeometry(w, h, .16), red, x, y, -.75)), mesh(new THREE.TorusGeometry(.62, .06, 8, 28).rotateX(Math.PI / 2), red, 0, 3.85, 0));
    const pts: number[] = []; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = (k + 1) / 12 * Math.PI * 2; pts.push(Math.cos(a) * .6, 3.85, Math.sin(a) * .6, Math.cos(b) * .36, 3, Math.sin(b) * .36, Math.cos(b) * .6, 3.85, Math.sin(b) * .6, Math.cos(a) * .36, 3, Math.sin(a) * .36) }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: 0xffffff })));
    const l = sign(LETTERS[i], c, 1.35); l.position.set(0, 4.75, -.5); g.add(l); g.position.set(lane(i, gap), 0, Z); s.scene.add(g); return { g, l };
  });
  const ball = painted('basket', .42), home = V(0, 1.1, -1.5); s.scene.add(ball);
  let active = false;
  const shoot = (i: number) => { if (!active) return; active = false; onPick(i) };
  tap(canvas, s, () => hoops.map(h => where(h.l)), shoot);
  s.start((dt, t) => {
    tl.tick(dt);
    if (active) { ball.position.set(0, .42 + Math.abs(Math.sin(t * 3.4)) * 1.2, home.z); ball.rotation.x = t * 2 }
    const w = wide(s, 1.5); s.camera.position.set(0, 3 + w * .7, 3.6 + 5.6 * w); s.camera.lookAt(0, 3, Z);
  });
  return {
    next() { tl.clear(); hoops.forEach(h => h.l.scale.setScalar(1.35)); active = true },
    result(picked, right) {
      const h = hoops[picked].g.position, from = ball.position.clone(), ok = picked === right, over = V(h.x + (ok ? 0 : .62), 4.15, Z);
      tl.add(.85, u => { arc(ball, from, over, 2.6)(u); ball.rotation.x -= .25 }, () => tl.add(ok ? .6 : .9, u => ok ? ball.position.set(h.x, 4.15 - 3.7 * u * u, Z) : ball.position.set(over.x + u * 2.4, 4.15 + Math.sin(u * Math.PI) * 1.1 - 3.7 * u * u, Z + u * 3)));
      hoops[right].l.scale.setScalar(1.9);
    },
    choose: shoot, dispose: s.dispose,
  };
};

/** Smooth noise that repeats every `w` steps to the side, several octaves deep. */
const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) };
function haze(x: number, y: number, w: number, deep = 4) { let r = 0, a = .5; for (let o = 0; o < deep; o++) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (q: number) => ((q % w) + w) % w + o * 57; r += a * ((hash(m(i), j) * (1 - u) + hash(m(i + 1), j) * u) * (1 - v) + (hash(m(i), j + 1) * (1 - u) + hash(m(i + 1), j + 1) * u) * v); x *= 2; y *= 2; w *= 2; a *= .5 } return r }
const painting = (W: number, H: number, f: (u: number, v: number, out: number[]) => void) => { const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = W; c.height = H; const im = x.createImageData(W, H), o = [0, 0, 0, 255]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { o[3] = 255; f(i / W, j / H, o); im.data.set(o, (j * W + i) * 4) } x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t };
/** Bands of a gas giant, torn by storms, and a ring with gaps. */
function gas() {
  const tones = [[232, 205, 170], [201, 146, 98], [243, 226, 200], [168, 104, 66], [222, 184, 140], [240, 218, 186], [150, 98, 70], [214, 170, 124]];
  const map = painting(640, 320, (u, v, o) => {
    const eddy = haze(u * 10, v * 26, 10) - .47, fine = haze(u * 26, v * 70 + eddy * 3, 26, 3) - .43, du = (u - .62) * 2, dv = v - .63, spot = Math.exp(-(du * du / .006 + dv * dv / .0011)), y = (v + eddy * .055 + fine * .012) * 17 + 40, k = Math.floor(y), f = y - k, e = f * f * (3 - 2 * f), a = tones[k * 5 % 8], b = tones[(k + 1) * 5 % 8];
    for (let c = 0; c < 3; c++) o[c] = ((a[c] * (1 - e) + b[c] * e) * (1 - spot) + [186, 82, 48][c] * spot) * (.92 + fine * .5);
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 1 });
}
/** The Milky Way around everything. */
const galaxy = () => new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, map: painting(1024, 512, (u, v, o) => {
  const mid = .42 + .16 * Math.sin(u * Math.PI * 2 + .6), d = (v - mid) / .13, cloud = haze(u * 12, v * 12, 12, 5), dust = haze(u * 18, v * 26 + 5, 18, 4), band = Math.exp(-d * d) * Math.max(0, cloud * 1.9 - .45) * (1 - .75 * Math.exp(-d * d * 7) * Math.min(1, Math.max(0, dust * 3 - 1.1))), s = hash(Math.floor(u * 1024) + 3, Math.floor(v * 512) + 9), star = s > .9975 - band * .006 ? 60 + 190 * hash(s * 999, 3) ** 3 : 0;
  o[0] = 5 + band * 118 + star; o[1] = 6 + band * 100 + star; o[2] = 13 + band * 112 + star;
}) });
function ringMat() {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = 512;
  for (let r = 256; r > 180; r -= 1) { x.strokeStyle = `hsla(38,80%,${62 + 18 * Math.sin(r * .7)}%,${r > 222 && r < 228 ? 0 : .35 + .5 * Math.abs(Math.sin(r * .31))})`; x.lineWidth = 1.4; x.beginPath(); x.arc(256, 256, r - 1, 0, 7); x.stroke() }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false });
}
// ---------- Ғарыш ----------
export const spaceScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 50, lift: true }), tl = timeline(), gap = 4.3, Z = -16;
  s.back.visible = false; s.clearGrass(() => true); s.scene.background = new THREE.Color(0x05060d); s.scene.fog = null; s.scene.environmentIntensity = .3;
  const stars = new Float32Array(1500); for (let i = 0; i < 500; i++) { stars[i * 3] = (Math.random() - .5) * 180; stars[i * 3 + 1] = (Math.random() - .5) * 110; stars[i * 3 + 2] = -Math.random() * 160 }
  const dot = painting(32, 32, (u, v, o) => { const d = Math.hypot(u - .5, v - .5) * 2; o[0] = o[1] = o[2] = 255; o[3] = 255 * Math.max(0, 1 - d) ** 2 });
  const field = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(stars, 3)), new THREE.PointsMaterial({ color: 0xdfe8ff, size: .5, map: dot, transparent: true, depthWrite: false }));
  const heaven = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), galaxy()); heaven.rotation.y = 2.2; s.scene.add(heaven);
  const planet = mesh(new THREE.SphereGeometry(13, 72, 48), gas(), 30, 15, -80, false), halo = mesh(new THREE.RingGeometry(16.5, 23, 90, 1).rotateX(1.25), ringMat(), 30, 15, -80, false);
  s.scene.add(field, planet, halo);
  const rocks = PICKS.map((c, i) => { const g = new THREE.Group(), r = new THREE.Group(), l = sign(LETTERS[i], c, 1.7); void flesh('rock', r, null, stuff('moon', [0xa89c94, 0xa8876c, 0x8f97a3, 0xa0907e][i], 1.5, { bump: 1.6, roughness: 1, vertexColors: true }), (_a, _b, _c, ao, k) => k.setScalar(.25 + .85 * ao)); l.position.z = 1.9; g.add(r, l); s.scene.add(g); return { g, r, l } });
  const ship = new THREE.Group(), hull = stuff('metal', 0xd9dce0, .9, { roughness: .38, metalness: .55, bump: .5 }), dark = stuff('metal', 0x23262b, .5, { roughness: .5, metalness: .6 }), red = stuff('metal', 0xa3222a, .6, { roughness: .4, metalness: .3 }), glow = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, toneMapped: false });
  // Body along -z: nose, cabin, engine block
  const body = mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[.001, 1.75], [.10, 1.6], [.24, 1.15], [.36, .5], [.42, -.2], [.42, -.9], [.35, -1.25]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30).reverse(), 40).rotateX(-Math.PI / 2), hull); body.scale.y = .8;
  const plate = (pts: [number, number][], thick: number, m: THREE.Material) => mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), { depth: thick, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }).translate(0, 0, -thick / 2), m);
  for (const k of [1, -1]) { const w = plate([[.3, .35], [1.5, -.75], [1.5, -1.1], [.3, -1.05]], .05, hull), tip = plate([[1.5, -.62], [1.62, -.72], [1.62, -1.3], [1.5, -1.3]], .16, red); for (const q of [w, tip]) { q.rotation.x = -Math.PI / 2; q.scale.x = k; q.position.y = -.08; ship.add(q) } const pod = mesh(new THREE.CylinderGeometry(.13, .17, 1.1, 20).rotateX(Math.PI / 2), dark, .52 * k, -.08, .85), jet = mesh(new THREE.CircleGeometry(.12, 20), glow, .52 * k, -.08, 1.405, false); ship.add(pod, jet) }
  const fin = plate([[-.2, .25], [-1.05, .95], [-1.3, .95], [-1.15, .25]], .05, red); fin.rotation.y = Math.PI / 2; ship.add(fin);
  const cabin = mesh(new THREE.SphereGeometry(.24, 24, 16).scale(.8, .7, 1.9), new THREE.MeshStandardMaterial({ color: 0x0a1420, roughness: .05, metalness: .6 }), 0, .2, -.62); ship.add(body, cabin, mesh(new THREE.CylinderGeometry(.34, .30, .24, 28, 1, true).rotateX(Math.PI / 2), dark, 0, 0, 1.32), mesh(new THREE.CircleGeometry(.29, 28), glow, 0, 0, 1.36, false));
  const flame = mesh(new THREE.ConeGeometry(.24, 1.5, 24, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5fb4ff, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0, 0, 2.1, false); ship.add(flame); s.scene.add(ship);
  const beam = mesh(new THREE.CylinderGeometry(.07, .07, 1, 8).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: 0x7dfcff }), 0, 0, 0, false); beam.visible = false; s.scene.add(beam);
  const bits = burst(s, new THREE.DodecahedronGeometry(.22), stuff('moon', 0xb09a90, .4), 26), base = PICKS.map((_, i) => V(lane(i, gap), i % 2 ? 1.1 : 2.9, Z));
  let active = false, want = 0;
  const shoot = (i: number) => { if (!active) return; active = false; want = base[i].x * .55; onPick(i) };
  tap(canvas, s, () => rocks.map(r => where(r.g)), shoot);
  s.start((dt, t) => {
    tl.tick(dt); bits.tick(dt, 0);
    rocks.forEach((r, i) => { r.g.position.set(base[i].x + Math.sin(t * .7 + i * 2) * .3, base[i].y + Math.sin(t + i) * .35, Z); r.r.rotation.set(t * .3 + i, t * .4, 0) });
    if (active) want = Math.sin(t * .8) * .9;
    ship.position.set(ship.position.x + (want - ship.position.x) * Math.min(1, dt * 7), -.7 + Math.sin(t * 2) * .1, -3); ship.rotation.z = (ship.position.x - want) * .3; flame.scale.z = .8 + Math.random() * .5;
    field.position.z = (t * 5) % 40; planet.rotation.y = t * .05;
    const w = wide(s, 1.5); s.camera.position.set(0, .8, 1.5 + 6.5 * w); s.camera.lookAt(0, .9, Z);
  });
  return {
    next() { tl.clear(); beam.visible = false; rocks.forEach(r => { r.g.visible = true; r.g.scale.setScalar(1); r.l.scale.setScalar(1.7) }); active = true },
    result(picked, right) {
      const r = rocks[picked];
      tl.add(.22, u => { const a = ship.position, b = r.g.position; beam.visible = true; beam.position.copy(a); beam.lookAt(b); beam.scale.z = a.distanceTo(b) * u }, () => { beam.visible = false; if (picked === right) { bits.fire(r.g.position, 9); r.g.visible = false } else { tl.add(.7, u => r.g.scale.setScalar(1 - .45 * u)); rocks[right].l.scale.setScalar(2.5) } }, .15);
    },
    choose: shoot, dispose: s.dispose,
  };
};

/** Sewn panels of a balloon: every third one is pale. */
function gores(shape: THREE.BufferGeometry, color: string) {
  const c = new THREE.Color(color), pale = c.clone().lerp(new THREE.Color(0xfff4d8), .82), deep = c.clone().multiplyScalar(.8);
  return shadeBy(shape.clone(), (x, _, z) => { const k = Math.floor((Math.atan2(z, x) / Math.PI / 2 + 1) * 16 + .001) % 4; return k === 1 ? pale : k === 3 ? deep : c });
}
// ---------- Әуе шары ----------
export const balloonScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 46, lift: true }), tl = timeline(), gap = 4.2, Z = -11;
  camp(s, [[-13, -26], [9, -30], [22, -24]]);
  const shape = new THREE.LatheGeometry(new THREE.SplineCurve([[.30, -1.72], [.60, -1.28], [1.24, -.4], [1.55, .45], [1.40, 1.2], [.86, 1.72], [.3, 1.9], [.001, 1.92]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40).map(v => new THREE.Vector2(Math.max(.001, v.x), v.y)), 128);
  // Every gore swells between its seams.
  { const p = shape.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .028 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 8)) * Math.sin((p.getY(i) + 1.72) / 3.64 * Math.PI); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } shape.computeVertexNormals() }
  const set = PICKS.map((c, i) => {
    const g = new THREE.Group(), l = sign(LETTERS[i], c, 1.5), wood = stuff('wood', 0xb06a34, .34), wicker = stuff('cloth', 0xc98a48, .5, { bump: 3 }); l.position.set(0, .45, 1.75);
    g.add(mesh(gores(shape, c), stuff('cloth', 0xffffff, .3, { side: THREE.DoubleSide, roughness: .5, vertexColors: true, bump: .3 })), mesh(new THREE.CylinderGeometry(1.60, 1.575, .5, 64, 1, true), stuff('felt', 0xfff1cf, .6, { orna: c, ornaSize: .56 }), 0, .32), mesh(new THREE.TorusGeometry(1.60, .05, 8, 64).rotateX(Math.PI / 2), stuff('hair', 0xffc94a, .3), 0, .6), mesh(new THREE.BoxGeometry(.75, .5, .75), wicker, 0, -2.75), l);
    for (const x of [-.3, .3]) for (const z of [-.3, .3]) g.add(mesh(new THREE.CylinderGeometry(.02, .02, 1.05, 5), wood, x, -2.1, z));
    s.scene.add(g); return { g, l, up: 0 };
  });
  const bits = burst(s, new THREE.PlaneGeometry(.4, .3), mat(0xffc12e, { side: THREE.DoubleSide }), 30);
  let active = false;
  const shoot = (i: number) => { if (!active) return; active = false; onPick(i) };
  tap(canvas, s, () => set.map(b => where(b.l)), shoot);
  s.start((dt, t) => {
    tl.tick(dt); bits.tick(dt, 5);
    set.forEach((b, i) => { b.g.position.set(lane(i, gap) + Math.sin(t * .6 + i) * .25, 3.9 + (i % 2) * .7 + Math.sin(t + i * 1.7) * .22 + b.up, Z); b.g.rotation.y = Math.sin(t * .4 + i) * .15 });
    const w = wide(s, 1.5); s.camera.position.set(0, 2.2 + w * .4, 1.5 + 5.6 * w); s.camera.lookAt(0, 3.4, Z);
  });
  return {
    next() { tl.clear(); set.forEach(b => { b.g.visible = true; b.l.scale.setScalar(1.5); b.up = -7; tl.add(1, u => { b.up = -7 * (1 - u) ** 2 }) }); active = true },
    result(picked, right) { set.forEach(b => { b.up = Math.max(b.up, -1) }); if (picked !== right) { bits.fire(set[picked].g.position, 7); set[picked].g.visible = false } set[right].l.scale.setScalar(2.1); tl.add(2.4, u => { set[right].up = u * u * (picked === right ? 5 : 1.2) }) },
    choose: shoot, dispose: s.dispose,
  };
};

// ---------- Тас өткел ----------
export const bridgeScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 46, lift: true }), tl = timeline(), gap = 2.7, STEP = 9;
  s.clearGrass((x, z) => Math.abs(x) < 60 && z > -400);
  const lake = sea(), water = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), lake.m); water.position.y = .02; water.receiveShadow = true; s.scene.add(water);
  const world = new THREE.Group(); s.scene.add(world);
  const boulder = (to: THREE.Object3D, x: number, y: number, z: number, k: number, flat: number, turn: number, tone = 0x7d776e) => { const o = new THREE.Group(); void flesh('rock', o, null, stuff('stone', tone, 1.1, { bump: 1.8, roughness: .95, vertexColors: true }), (_a, _b, _c, ao, c) => c.setScalar(.35 + .7 * ao)); o.position.set(x, y, z); o.scale.set(k, k * flat, k); o.rotation.y = turn; to.add(o); return o };
  // Islands with a ragged shore and boulders in the shallows
  const banks = [0, 1, 2].map(i => {
    const g = new THREE.Group(), l = new THREE.LatheGeometry(new THREE.SplineCurve([[.001, .56], [4.6, .56], [6, .5], [6.7, .25], [7.1, -.1], [7.6, -.7]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(24).reverse(), 90), p = l.attributes.position;
    for (let q = 0; q < p.count; q++) { const a = Math.atan2(p.getZ(q), p.getX(q)), k = 1 + .05 * Math.sin(a * 3 + i * 2) + .035 * Math.sin(a * 7 + i) + .02 * Math.sin(a * 17); p.setX(q, p.getX(q) * k); p.setZ(q, p.getZ(q) * k * .34) }
    l.computeVertexNormals(); g.add(mesh(l, meadow()));
    for (let q = 0; q < 9; q++) { const a = q * 2.4 + i, c = Math.cos(a), d = Math.sin(a); if (d < .35 || Math.abs(c) > .55) boulder(g, c * 6.6, .05, d * 2.25, .16 + (q * 7 % 5) * .07, .7, q * 1.3) }
    const y = yurt(.55); y.position.set(i % 2 ? 5 : -5, .5, -.4); g.add(y); world.add(g); return g;
  });
  const pads = PICKS.map((c, i) => { const g = new THREE.Group(), l = sign(LETTERS[i], c, 1.15); l.position.y = 1.15; boulder(g, 0, -.16, 0, .92, .42, i * 1.7, 0x7d776e); g.add(mesh(new THREE.TorusGeometry(.84, .035, 8, 40).rotateX(Math.PI / 2), stuff('hair', c, .3), 0, .2), l); world.add(g); return { g, l } });
  const me = person(0x1466b8); world.add(me.g);
  const splash = burst(s, new THREE.SphereGeometry(.1, 8, 6), mat(0xd8f3ff), 26);
  let active = false, base = 0, ahead = false, look = 0;
  const shoot = (i: number) => { if (!active) return; active = false; onPick(i) };
  tap(canvas, s, () => pads.map(b => where(b.l)), shoot);
  const jump = (to: THREE.Vector3, then?: () => void, wait = 0) => { let from: THREE.Vector3 | null = null; tl.add(.5, u => { from ??= me.g.position.clone(); arc(me.g, from, to, 1.3)(u); const e = Math.sin(u * Math.PI), m = me.man; m.walk(0, 0); m.both('arm', [.25, -1 + 1.5 * e, .22 + .7 * e]); m.both('fore', [.3, -1 + 1.7 * e, .1 + .5 * e]); m.aim('thighL', [.95 * e, -1, .08]); m.aim('shinL', [-.35 * e, -1, .05]); m.aim('thighR', [-.45 * e, -1, -.08]); m.aim('shinR', [-1.1 * e, -1, -.05]); m.by.spine.rotation.z = -.16 * e }, then, wait) };
  s.start((dt, t) => {
    tl.tick(dt); splash.tick(dt);
    pads.forEach((b, i) => { if (active) b.g.position.y = .15 + Math.sin(t * 1.6 + i) * .05 });
    look += (-base * STEP - look) * Math.min(1, dt * 2.5);
    const w = wide(s, 1.3); s.camera.position.set(0, 4.4 * w, look + 3 + 5.4 * w); s.camera.lookAt(0, .4, look - 4.4);
    s.back.position.z = look; water.position.z = look; lake.time.value = t;
  });
  return {
    next() {
      tl.clear(); if (ahead) base++; ahead = false;
      banks.forEach((b, i) => b.position.z = -(base + i) * STEP);
      pads.forEach((b, i) => { b.g.position.set(lane(i, gap), .15, -base * STEP - 4.5); b.l.visible = true; b.l.scale.setScalar(1.15) });
      me.g.position.set(0, .55, -base * STEP); me.g.rotation.set(0, Math.PI, 0); me.g.visible = true; active = true;
    },
    result(picked, right) {
      const pad = pads[picked].g.position, ok = picked === right; ahead = ok; pads[picked].l.visible = false;
      jump(V(pad.x, .38, pad.z), () => {
        if (ok) jump(V(0, .55, -(base + 1) * STEP), undefined, .15);
        else { splash.fire(V(pad.x, .3, pad.z), 5); tl.add(.7, u => { pads[picked].g.position.y = .15 - 2.6 * u; me.g.position.y = .38 - 2.6 * u }, () => { me.g.visible = false }) }
      });
      if (!ok) pads[right].l.scale.setScalar(1.8);
    },
    choose: shoot, dispose: s.dispose,
  };
};

// ---------- Қазына сандығы ----------
export const chestScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 42, lift: true }), tl = timeline(), gap = 2.9;
  s.clearGrass((x, z) => x * x / 80 + z * z / 40 < 1); camp(s, [[-12, -17], [11, -19], [0, -27]]);
  const fringe = new THREE.CylinderGeometry(.018, .008, .34, 5).rotateZ(Math.PI / 2), thread = mat(0xeadfc4, { roughness: 1 });
  const rug = mesh(new THREE.BoxGeometry(13.4, .08, 6), stuff('felt', 0x7d1430, 1.2), 0, .04, 0), trim = mesh(new THREE.BoxGeometry(12.6, .09, 5.2), stuff('felt', 0xc8262f, 1.2, { orna: 0xffd98a, ornaSize: 1.3 }), 0, .05, 0); rug.receiveShadow = trim.receiveShadow = true; s.scene.add(rug, trim);
  for (const x of [-6.75, 6.75]) for (let i = 0; i < 60; i++) s.scene.add(mesh(fringe, thread, x, .05, -2.95 + i * .1, false));
  const wood = stuff('planks', 0x8f5a30, 1.5, { turn: 1, bump: 2 }), iron = stuff('metal', 0x6b6660, .7, { metalness: .85, roughness: .42 }), gold = stuff('metal', 0xffc531, .7, { metalness: .5, roughness: .28 });
  const chests = PICKS.map((c, i) => {
    const g = new THREE.Group(), lid = new THREE.Group(), l = sign(LETTERS[i], c, 1.15); lid.position.set(0, .95, -.6);
    g.add(mesh(new THREE.BoxGeometry(1.9, .9, 1.2), wood, 0, .5), mesh(new THREE.BoxGeometry(1.7, .04, 1), mat(0x2b120a), 0, .94, 0, false));
    lid.add(mesh(new THREE.CylinderGeometry(.6, .6, 1.9, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, .6), wood));
    for (const x of [-.65, .65]) { g.add(mesh(new THREE.BoxGeometry(.16, .92, 1.24), iron, x, .5)); lid.add(mesh(new THREE.CylinderGeometry(.62, .62, .16, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, 0, .6), iron)); for (let k = 0; k < 4; k++) for (const e of [.045, -.045]) g.add(mesh(new THREE.SphereGeometry(.024, 8, 6), iron, x + e, .16 + k * .22, .622, false)) }
    g.add(mesh(new THREE.BoxGeometry(.26, .3, .05), gold, 0, .82, .62), mesh(new THREE.BoxGeometry(1.94, .07, 1.25), iron, 0, .09));
    // A real heap: coins that lie on each other
    const heap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.115, .115, .022, 18), gold, 150), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1); heap.castShadow = heap.receiveShadow = true; heap.position.y = .9;
    for (let k = 0; k < 150; k++) { const x = (Math.random() * 2 - 1) * .78, z = (Math.random() * 2 - 1) * .43, y = .30 * (1 - (x / .85) ** 2) * (1 - (z / .5) ** 2) - Math.random() * .03; heap.setMatrixAt(k, M.compose(V(x, y, z), Q.setFromEuler(E.set((Math.random() - .5) * 1.1, Math.random() * 6, (Math.random() - .5) * 1.1)), one)) }
    heap.visible = false; l.position.set(0, .62, .95); g.add(lid, heap, l); g.position.x = lane(i, gap); s.scene.add(g); return { g, lid, l, heap };
  });
  const coins = burst(s, new THREE.CylinderGeometry(.14, .14, .04, 14), gold, 40), dust = burst(s, new THREE.SphereGeometry(.1, 6, 5), mat(0x9a8a80), 14);
  let active = false;
  const shoot = (i: number) => { if (!active) return; active = false; onPick(i) };
  tap(canvas, s, () => chests.map(b => where(b.l)), shoot);
  const open = (i: number, then: () => void, wait = 0) => tl.add(.5, u => { chests[i].lid.rotation.x = -1.9 * (1 - (1 - u) ** 2) }, then, wait);
  s.start((dt, t) => {
    tl.tick(dt); coins.tick(dt); dust.tick(dt, 3);
    chests.forEach((c, i) => { if (active) c.g.rotation.z = Math.max(0, Math.sin(t * 2 + i * 1.6) - .93) * Math.sin(t * 40) * .5 });
    const w = wide(s, 1.35); s.camera.position.set(0, 3.9 * w, 1 + 7.6 * w); s.camera.lookAt(0, .7, 0);
  });
  return {
    next() { tl.clear(); chests.forEach(c => { c.lid.rotation.x = 0; c.heap.visible = false; c.l.scale.setScalar(1.15); c.g.rotation.z = 0 }); active = true },
    result(picked, right) {
      const gild = () => { chests[right].heap.visible = true; if (picked === right) coins.fire(V(chests[right].g.position.x, 1.1, 0), 6) };
      if (picked === right) open(right, gild); else { open(picked, () => dust.fire(V(chests[picked].g.position.x, 1, 0), 2)); open(right, gild, .7) }
      chests[right].l.scale.setScalar(1.4);
    },
    choose: shoot, dispose: s.dispose,
  };
};

// ---------- Мұнара ----------
export const towerScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 44, lift: true }), tl = timeline(), gap = 2.3, H = 1.05, Z = -4;
  s.clearGrass((x, z) => x * x / 60 + (z + 1) ** 2 / 50 < 1); camp(s, [[-14, -20], [13, -22], [24, -30]]);
  s.scene.add(mesh(new THREE.CylinderGeometry(2.4, 2.8, .5, 32), stuff('stone', 0xc79a70, 1.6, { roughness: 1, bump: 2.4 }), 0, .25, Z));
  const box = new THREE.BoxGeometry(1.9, H, 1.9), trim = new THREE.BoxGeometry(1.98, .14, 1.98), gold = stuff('felt', 0xffd257, .6, { orna: 0x8f1f2b, ornaSize: .2 });
  const brick = (c: string) => { const g = new THREE.Group(); g.add(mesh(box, stuff('brick', c, 1.5, { bump: 2.4 })), mesh(trim, gold, 0, .3)); s.scene.add(g); return g };
  const stock = PICKS.map((c, i) => { const g = brick(c), l = sign(LETTERS[i], c, 1.1); l.position.z = 1.3; g.add(l); return { g, l } }), built: THREE.Group[] = [];
  let active = false, view = 1, wait: (() => void) | null = null;
  const top = () => .5 + built.length * H + H / 2;
  const shoot = (i: number) => { if (!active) return; active = false; onPick(i) };
  tap(canvas, s, () => stock.map(b => where(b.l)), shoot);
  s.start((dt, t) => {
    tl.tick(dt);
    stock.forEach((b, i) => { if (active) { b.g.position.y = H / 2 + Math.abs(Math.sin(t * 2 + i)) * .08 } });
    view += (built.length * H - view) * Math.min(1, dt * 2);
    const w = wide(s, 1.25); s.camera.position.set(0, 3 + view * .55 + w, 3 + (6 + view * .75) * w); s.camera.lookAt(0, -.2 + view * .5, Z / 2);
  });
  return {
    next() { tl.clear(); wait?.(); wait = null; stock.forEach((b, i) => { b.g.visible = true; b.g.scale.setScalar(.85); b.g.rotation.set(0, 0, 0); b.g.position.set(lane(i, gap), H / 2, .2); b.l.visible = true; b.l.scale.setScalar(1.1) }); active = true },
    result(picked, right) {
      const b = stock[picked], from = b.g.position.clone(), to = V(0, top(), Z), ok = picked === right; b.l.visible = false;
      // The block joins the tower even when the next question comes before it lands.
      if (ok) wait = () => { const n = brick(PICKS[picked]); n.position.copy(to); built.push(n); b.g.visible = false };
      tl.add(.9, u => { arc(b.g, from, to, 1.6)(u); b.g.scale.setScalar(.85 + .15 * u); b.g.rotation.y = u * Math.PI }, () => {
        if (ok) { wait?.(); wait = null } else tl.add(1.1, u => { b.g.position.set(2.6 * u, Math.max(H / 2, to.y - to.y * u * u), Z + u * 1.5); b.g.rotation.z = -u * 4 });
      });
      if (!ok) stock[right].l.scale.setScalar(1.7);
    },
    choose: shoot, dispose: s.dispose,
  };
};
