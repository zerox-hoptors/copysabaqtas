// 3D game scenes. React owns the questions and score; a scene only shows them and reports a pick.
import * as THREE from 'three';
import { createEagle, createHorse } from './animals';
import { flesh } from './beast';
import { createStage, mat, meadow, mesh, sign, stuff, yurt } from './stage';

export const LETTERS = ['A', 'B', 'C', 'D'], PICKS = ['#c8262f', '#1466b8', '#2c7d3f', '#a85a00'];
export type Arcade = {
  /** A new question is on screen. */
  next(): void;
  /** Show the outcome of a pick. */
  result(picked: number, right: number): void;
  /** Keyboard or answer button. */
  choose(i: number): void;
  dispose(): void;
};
type Make = (canvas: HTMLCanvasElement, onPick: (i: number) => void) => Arcade;
const lane = (i: number, gap: number) => (i - 1.5) * gap;
const ease = (a: number, b: number, dt: number, k = 6) => a + (b - a) * (1 - Math.exp(-dt * k));

// ---------- Атпен жарыс ----------
export type Runner = { coat: number; mane: number; chapan: number };
export const RUNNERS: Runner[] = [
  { coat: 0x8a4522, mane: 0x1f1210, chapan: 0xc8262f },
  { coat: 0xe9dcc6, mane: 0xb99f80, chapan: 0x1466b8 },
  { coat: 0x3a221a, mane: 0x140c0a, chapan: 0x2c7d3f },
  { coat: 0xc58a45, mane: 0xf0dcb4, chapan: 0xe08a00 }];
export const TRACK = 150;
export function raceScene(canvas: HTMLCanvasElement, count: number) {
  const s = createStage(canvas, { fov: 40, lift: true }), gap = 2.5;
  const horses = Array.from({ length: count }, (_, i) => { const h = createHorse(RUNNERS[i]); h.root.position.z = 2 - i * gap; s.scene.add(h.root); return { h, x: 0, target: 0, v: 0, phase: i * 1.7 } });
  const top = 2 + gap * .6, bottom = 2 - (count - .4) * gap;
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(TRACK + 120, top - bottom).rotateX(-Math.PI / 2), stuff('soil', 0xc98a52, 4.2, { roughness: 1, world: true, bump: 2.4 }));
  dirt.position.set(TRACK / 2, .012, (top + bottom) / 2);
  dirt.receiveShadow = true;
  s.scene.add(dirt);
  s.clearGrass((_, z) => z < top + .2 && z > bottom - .2);
  const white = stuff('wood', 0xfff4dd, .8), red = stuff('wood', 0xc22a35, .8, { turn: 1 });
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .06, .9, 8).translate(0, .45, 0), white, 140), m = new THREE.Matrix4();
  for (let i = 0; i < 140; i++) posts.setMatrixAt(i, m.setPosition(-40 + i * 2, 0, bottom - .3));
  posts.castShadow = true; posts.frustumCulled = false;
  s.scene.add(posts, mesh(new THREE.BoxGeometry(280, .1, .06), red, 100, .82, bottom - .3));
  for (let i = 0; i < 9; i++) { const y = yurt(.9 + (i % 3) * .12); y.position.set(-12 + i * 23, 0, bottom - 11 - (i % 3) * 5); y.rotation.y = .3; s.scene.add(y) }
  // Finish gate and chequered line
  for (const z of [top + .3, bottom - .1]) s.scene.add(mesh(new THREE.CylinderGeometry(.13, .16, 5, 12), red, TRACK + 1.2, 2.5, z));
  s.scene.add(mesh(new THREE.BoxGeometry(.2, .8, top - bottom + .6), white, TRACK + 1.2, 4.7, (top + bottom) / 2));
  for (let i = 0; i < 24; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(.4, (top - bottom) / 12).rotateX(-Math.PI / 2), mat((i + (i / 12 | 0)) % 2 ? 0x231015 : 0xffffff)); c.position.set(TRACK + 1 + (i / 12 | 0) * .4, .02, bottom + ((i % 12) + .5) * (top - bottom) / 12); s.scene.add(c) }
  let look = 0, watched = 0;
  s.start(dt => {
    let lead = 0;
    for (const r of horses) {
      const want = Math.min(14, Math.max(0, (r.target - r.x) * 1.5));
      r.v = ease(r.v, want, dt, 4);
      r.x += r.v * dt;
      const p = Math.min(1, r.v / 5);
      r.phase += dt * (1.2 + 9 * p);
      r.h.root.position.x = r.x;
      r.h.pose(r.phase, p);
      lead = Math.max(lead, r.x);
    }
    // The watched rider never leaves the picture, however far the leader is.
    const me = horses[watched].x, focus = me + Math.min(4 * Math.min(1, s.camera.aspect), Math.max(0, lead - me)) / 2;
    look = ease(look, focus, dt, 3);
    const far = 1 + Math.max(0, 1.5 - s.camera.aspect) * .75;
    s.camera.position.set(look + 2, 4 * far, 12.6 * far);
    s.camera.lookAt(look + .8, .9, bottom / 2 + 1);
  });
  return { move(i: number, x: number) { horses[i].target = x }, watch(i: number) { watched = i }, dispose: s.dispose };
}

// ---------- Қыран: fly through the ring with the right answer ----------
export const eagleScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 52, lift: true }), eagle = createEagle(), gap = 5.2, START = -78;
  s.scene.fog = new THREE.Fog(0xa9b8b4, 90, 330);
  s.ground.position.y = -9;
  s.clearGrass(() => true);
  s.scene.add(eagle.root);
  const rings = PICKS.map((c, i) => {
    const g = new THREE.Group();
    g.add(mesh(new THREE.TorusGeometry(2.15, .2, 12, 44), stuff('felt', c, .9, { orna: 0xfff0c8, ornaSize: .62 })), mesh(new THREE.TorusGeometry(2.42, .08, 8, 44), mat(0xffc12e, { metalness: .6, roughness: .28 })));
    const l = sign(LETTERS[i], c, 1.7);
    l.position.y = 3.5;
    g.add(l); g.position.set(lane(i, gap), 0, START); s.scene.add(g);
    return g;
  });
  const turf = meadow(true), knoll = (r: number, k: number) => { const g = new THREE.SphereGeometry(r, 48, 24).scale(1.6, .45, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = 1 + .10 * Math.sin(x * .5 + k) * Math.sin(z * .6 + k * 2) + .05 * Math.sin(x * 1.3 + z + k); p.setY(i, p.getY(i) * h) } g.computeVertexNormals(); return g };
  const hills = Array.from({ length: 16 }, (_, i) => { const y = i % 4 === 0 ? yurt(1.5) : mesh(knoll(6 + i % 5 * 2, i), turf); y.position.set((i % 2 ? 1 : -1) * (15 + i * 5 % 32), -9, -i * 13); s.scene.add(y); return y });
  let x = 0, want = 0, active = false, chosen = -1, spin = 0, dash = 0;
  const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); want = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width * 2 - 1) * 1.15)) * gap * 1.6; dash = 0 };
  canvas.addEventListener('pointermove', point); canvas.addEventListener('pointerdown', point);
  s.start((dt, t) => {
    x = ease(x, want, dt, 4.5);
    eagle.root.position.set(x, Math.sin(t * 1.3) * .22, 0);
    spin = Math.max(0, spin - dt * 1.4);
    eagle.root.rotation.set(0, 0, THREE.MathUtils.clamp((x - want) * .16, -.75, .75) + spin * Math.PI * 2);
    eagle.pose(t);
    const v = active ? 7.4 + dash : 15;
    for (const h of hills) { h.position.z += v * dt; if (h.position.z > 25) h.position.z -= 208 }
    for (const r of rings) r.position.z += v * dt;
    if (active && rings[0].position.z > -.4) { active = false; dash = 0; let best = 0; rings.forEach((r, i) => { if (Math.abs(r.position.x - x) < Math.abs(rings[best].position.x - x)) best = i }); chosen = best; onPick(best) }
    const wide = Math.max(1, 1.45 / s.camera.aspect);
    s.camera.position.set(x * .45, 3.1 * wide, 8.4 * wide);
    s.camera.lookAt(x * .55, .9, -14);
  });
  return {
    next() { rings.forEach(r => { r.position.z = START; r.scale.setScalar(1) }); chosen = -1; active = true },
    result(picked, right) { if (picked === right) spin = 1; else rings[picked].scale.setScalar(.55); rings[right].scale.setScalar(1.25) },
    choose(i) { if (active && chosen < 0) { want = lane(i, gap); dash = 26 } },
    dispose: s.dispose,
  };
};

// ---------- Асық ату: drag to aim, release to throw ----------
function asykMesh(color: number, k = 1) {
  // Dyed bone: the colour is worn off the ridges.
  const g = new THREE.Group(), dye = new THREE.Color(color), bone = new THREE.Color(0xe6d3ae);
  void flesh('asyk', g, null, stuff('bone', 0xffffff, .6, { roughness: .38, bump: 1.4, vertexColors: true }), (hollow, _b, _c, ao, c) => { const worn = Math.max(0, ao - .90) * 4; c.copy(dye).lerp(bone, Math.min(.1, worn * (1 - hollow))).multiplyScalar((.2 + .8 * ao) * (1 - .45 * hollow) * .8) });
  g.scale.setScalar(k);
  return g;
}
export const asykScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 42, lift: true }), gap = 2.5, FROM = new THREE.Vector3(0, .32, 6.2), Z = -3.4;
  s.clearGrass((x, z) => x * x / 90 + (z - 1) * (z - 1) / 70 < 1);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(8.6, 56).rotateX(-Math.PI / 2), stuff('soil', 0xc08350, 3, { roughness: 1, bump: 2 }));
  rug.position.set(0, .01, .6); rug.receiveShadow = true;
  const rim = mesh(new THREE.TorusGeometry(8.6, .09, 8, 64).rotateX(Math.PI / 2), stuff('hair', 0xfff0d0, .5), 0, .03, .6);
  s.scene.add(rug, rim);
  for (const [x, z] of [[-13, -20], [12, -24], [2, -34]]) { const y = yurt(1.1); y.position.set(x, 0, z); s.scene.add(y) }
  const bones = PICKS.map((c, i) => { const g = asykMesh(new THREE.Color(c).getHex(), 1.15), l = sign(LETTERS[i], c, 1.25); l.position.y = 1.35; g.add(l); s.scene.add(g); return { g, l, v: new THREE.Vector3(), spin: 0 } });
  const saka = asykMesh(0xe2c48e, .95);
  s.scene.add(saka);
  const aim = mesh(new THREE.PlaneGeometry(.16, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 }), 0, .05, 0, false);
  s.scene.add(aim);
  let angle = 0, flying = false, active = false, v = new THREE.Vector3(), miss = 0;
  const reset = () => { saka.position.copy(FROM); saka.rotation.set(0, 0, 0); v.set(0, 0, 0); flying = false };
  const layout = () => bones.forEach((b, i) => { b.g.position.set(lane(i, gap), .4, Z - Math.abs(i - 1.5) * -.35); b.g.rotation.set(0, i * .5 - .7, 0); b.v.set(0, 0, 0); b.spin = 0; b.l.visible = true });
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.3), hit = new THREE.Vector3();
  const point = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), s.camera);
    if (ray.ray.intersectPlane(floor, hit)) angle = THREE.MathUtils.clamp(Math.atan2(hit.x - FROM.x, FROM.z - Math.min(hit.z, FROM.z - 1)), -.7, .7);
  };
  const shoot = () => { if (!active || flying) return; flying = true; miss = 0; v.set(Math.sin(angle) * 17, 0, -Math.cos(angle) * 17) };
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', e => { point(e); canvas.setPointerCapture(e.pointerId) });
  canvas.addEventListener('pointerup', e => { point(e); shoot() });
  reset(); layout();
  s.start((dt, t) => {
    aim.visible = active && !flying;
    aim.position.set(FROM.x, .05, FROM.z); aim.rotation.y = -angle; aim.scale.z = 9.4;
    if (!flying) saka.rotation.y = -angle;
    if (flying) {
      saka.position.addScaledVector(v, dt); v.multiplyScalar(Math.exp(-dt * .5)); saka.rotation.y += dt * 16;
      if (active) for (const [i, b] of bones.entries()) if (Math.hypot(b.g.position.x - saka.position.x, b.g.position.z - saka.position.z) < .98) {
        active = false; b.v.set(v.x * .8, 5, v.z * .75); b.spin = 11; b.l.visible = false; v.multiplyScalar(.25); onPick(i); break;
      }
      miss += dt;
      if (active && miss > 1.1) reset(); // missed: throw again
    }
    for (const [i, b] of bones.entries()) {
      if (b.spin) { b.v.y -= 14 * dt; b.g.position.addScaledVector(b.v, dt); b.g.rotation.x += b.spin * dt; if (b.g.position.y < .4) { b.g.position.y = .4; b.v.multiplyScalar(.45); b.v.y = Math.abs(b.v.y) * .5; b.spin *= .5; if (b.spin < 1) { b.spin = 0; b.v.set(0, 0, 0) } } }
      b.l.position.y = 1.35 + Math.sin(t * 2 + i) * .06;
    }
    const wide = Math.max(1, 1.35 / s.camera.aspect);
    s.camera.position.set(0, 5.6 * wide, 7 + 5.6 * wide);
    s.camera.lookAt(0, .2, -.6);
  });
  return {
    next() { reset(); layout(); active = true },
    result(_, right) { bones[right].l.scale.setScalar(2); setTimeout(() => bones[right].l.scale.setScalar(1.25), 1300) },
    choose(i) { if (!active || flying) return; const b = bones[i].g.position; angle = Math.atan2(b.x - FROM.x, FROM.z - b.z); shoot() },
    dispose: s.dispose,
  };
};

// ---------- Жамбы ату: mounted archery at hanging silver ----------
export const archeryScene: Make = (canvas, onPick) => {
  const s = createStage(canvas, { fov: 46, lift: true }), gap = 4.1, Z = -17, Y = 4;
  const wood = stuff('bark', 0x9a7350, 1.2, { roughness: .95, bump: 1.6 }), beam = stuff('bark', 0x9a7350, 1.2, { turn: 1, roughness: .95, bump: 1.6 }), rope = stuff('hair', 0xfff0d0, .2);
  s.scene.add(mesh(new THREE.CylinderGeometry(.14, .14, 19, 10).rotateZ(Math.PI / 2), beam, 0, 7.3, Z));
  for (const x of [-9, 9]) s.scene.add(mesh(new THREE.CylinderGeometry(.17, .22, 7.4, 10), wood, x, 3.7, Z));
  for (const [x, z] of [[-16, -34], [15, -38], [28, -30]]) { const y = yurt(1.2); y.position.set(x, 0, z); s.scene.add(y) }
  const targets = PICKS.map((c, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(lane(i, gap), 7.2, Z);
    pivot.add(mesh(new THREE.CylinderGeometry(.03, .03, 2.1, 6), rope, 0, -1));
    const disc = new THREE.Group();
    disc.position.y = Y - 7.2;
    [[1.3, 0xdfe5ea], [1.05, new THREE.Color(c).getHex()], [.72, 0xdfe5ea]].forEach(([r, col], k) => disc.add(mesh(new THREE.CylinderGeometry(r, r, .22 + k * .07, 40).rotateX(Math.PI / 2), k === 1 ? stuff('felt', col, .9, { orna: 0xffe3a0, ornaSize: .8 }) : stuff('metal', col, 1.2, { metalness: .35, roughness: .32 }))));
    const l = sign(LETTERS[i], c, 1.35); l.position.z = .3; disc.add(l);
    pivot.add(disc); s.scene.add(pivot);
    return { pivot, disc, swing: .13, kick: 0 };
  });
  const horse = createHorse({ coat: 0x6e3519, mane: 0x1d100c, chapan: 0x7d1430 });
  horse.root.position.set(-1.7, 0, 1.4); horse.root.rotation.y = Math.PI / 2;
  s.scene.add(horse.root);
  // The bow in the left hand: two horn limbs, a grip and a string
  const bow = new THREE.Group(), limb = new THREE.CatmullRomCurve3([[-.10, .62], [-.02, .52], [.035, .3], [0, .09], [.012, 0], [0, -.09], [.035, -.3], [-.02, -.52], [-.10, -.62]].map(([x, y]) => new THREE.Vector3(x, y, 0))), man = horse.rider!;
  bow.add(mesh(new THREE.TubeGeometry(limb, 48, .013, 8), stuff('wood', 0x5a2c14, .3, { roughness: .35 })), mesh(new THREE.CylinderGeometry(.02, .02, .14, 10), stuff('leather', 0x3a1a10, .3)), mesh(new THREE.CylinderGeometry(.0022, .0022, 1.24, 5), mat(0xe9dcc0), -.10, 0, 0, false));
  man.root.add(bow);
  const draw = () => {
    man.by.chest.rotation.y += -.9; man.by.head.rotation.y = .75; man.aim('armL', [1, .02, .28]); man.aim('foreL', [1, .03, -.02]); man.aim('armR', [-.25, .02, -1]); man.aim('foreR', [.72, .05, .7]);
    man.by.handL.updateWorldMatrix(true, false); man.root.worldToLocal(bow.position.setFromMatrixPosition(man.by.handL.matrixWorld)); bow.position.x += .08;
  };
  const arrow = new THREE.Group();
  arrow.add(mesh(new THREE.CylinderGeometry(.035, .035, 1.7, 8).rotateX(Math.PI / 2), wood), mesh(new THREE.ConeGeometry(.09, .28, 8).rotateX(-Math.PI / 2), mat(0x39424a), 0, 0, -.95), mesh(new THREE.BoxGeometry(.24, .02, .34), mat(0xffc12e), 0, 0, .75), mesh(new THREE.BoxGeometry(.02, .24, .34), mat(0xffc12e), 0, 0, .75));
  s.scene.add(arrow);
  const cross = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, fog: false });
  cross.add(new THREE.Mesh(new THREE.RingGeometry(.42, .52, 32), cm), new THREE.Mesh(new THREE.CircleGeometry(.09, 16), cm));
  cross.renderOrder = 9; s.scene.add(cross);
  const from = new THREE.Vector3(-1.5, 2.3, -.4), to = new THREE.Vector3(0, Y, Z + .4), point3 = new THREE.Vector3(0, Y, Z + .4), prev = new THREE.Vector3();
  const ray = new THREE.Raycaster(), wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(Z + .4)), tmp = new THREE.Vector3();
  let u = -1, active = false, auto = -1;
  const point = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), s.camera); if (ray.ray.intersectPlane(wall, tmp)) point3.copy(tmp).clamp(new THREE.Vector3(-11, .6, -99), new THREE.Vector3(11, 9, 99)) };
  const shoot = (i = -1) => { if (!active || u >= 0) return; u = 0; auto = i; to.copy(point3) };
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerdown', point);
  canvas.addEventListener('pointerup', e => { point(e); shoot() });
  const centre = (i: number) => targets[i].disc.getWorldPosition(new THREE.Vector3());
  s.start((dt, t) => {
    targets.forEach((g, i) => { g.kick = Math.max(0, g.kick - dt * .8); g.pivot.rotation.z = Math.sin(t * 1.5 + i * 1.9) * g.swing; g.pivot.rotation.x = -Math.sin(g.kick * 14) * g.kick * .8 });
    cross.position.copy(point3); cross.visible = active && u < 0;
    horse.pose(t * 2, .06); draw();
    if (u < 0) { arrow.visible = active; arrow.position.copy(from); arrow.lookAt(from.clone().multiplyScalar(2).sub(point3)) }
    else if (u < 1) {
      if (auto >= 0) to.copy(centre(auto));
      u = Math.min(1, u + dt / .55); prev.copy(arrow.position);
      arrow.position.lerpVectors(from, to, u); arrow.position.y += Math.sin(u * Math.PI) * .9;
      if (prev.distanceTo(arrow.position) > .01) arrow.lookAt(prev);
      if (u === 1) { const i = targets.findIndex((_, k) => { const c = centre(k); return Math.hypot(c.x - to.x, c.y - to.y) < 1.4 }); if (i < 0) u = -1; else { active = false; targets[i].kick = 1; onPick(i) } }
    }
    const wide = Math.max(1, 1.5 / s.camera.aspect);
    s.camera.position.set(0, 3.6 + wide * .6, 3.4 + 5.6 * wide);
    s.camera.lookAt(0, 3.6, Z);
  });
  return {
    next() { u = -1; active = true; targets.forEach(g => g.disc.scale.setScalar(1)) },
    result(picked, right) { if (picked !== right) targets[picked].disc.scale.setScalar(.7); targets[right].disc.scale.setScalar(1.3) },
    choose(i) { shoot(i) },
    dispose: s.dispose,
  };
};
