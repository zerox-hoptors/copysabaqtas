// The board during a 3D quest: every team rides through gates, one gate for each room.
import * as THREE from 'three';
import { createHorse } from './animals';
import { plate } from './live';
import { t } from '../lang';
import { createStage, mat, mesh, stuff, yurt } from './stage';

const say = (s: string) => t ? t(s) : s;
export function questRace(canvas: HTMLCanvasElement, teams: { name: string; color: string }[], rooms: number) {
  const s = createStage(canvas, { fov: 26 }), GAP = 6.4, L = rooms * GAP, many = teams.length > 3, row = many ? 1.9 : 2.1, deep = (teams.length - 1) * row, coats = [0x8a4522, 0xe9dcc6, 0x3a221a, 0xc58a45, 0x6e6a70], manes = [0x1f1210, 0xb99f80, 0x140c0a, 0xf0dcb4, 0x2a2830];
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(L + 9, deep + 3.4).rotateX(-Math.PI / 2), stuff('soil', 0xc98a52, 4.2, { roughness: 1, world: true, bump: 2.4 })); dirt.position.set(L / 2, .012, -deep / 2); dirt.receiveShadow = true; s.scene.add(dirt);
  for (let i = 1; i <= rooms; i++) {
    const g = new THREE.Group(), last = i === rooms, wood = stuff('wood', last ? 0xffb14a : 0x008a9c, .9), h = 3.5; g.position.set(i * GAP, 0, 0);
    for (const z of [1.5, -deep - 1.5]) g.add(mesh(new THREE.CylinderGeometry(.16, .2, h, 12), wood, 0, h / 2, z), mesh(new THREE.SphereGeometry(.28, 14, 10), mat(0xffb14a), 0, h + .1, z));
    const top = mesh(new THREE.BoxGeometry(.28, .5, deep + 3.4), wood, 0, h - .3, -deep / 2); g.add(top);
    const n = plate(say(last ? 'Шығу' : `${i}-есік`), .9); n.position.set(0, h + 1, 0); g.add(n); s.scene.add(g);
  }
  for (const [x, z, k] of [[-2, -12, 1.2], [L * .3, -15, 1.3], [L * .68, -13, 1.1], [L + 3, -16, 1.4]]) { const y = yurt(k); y.position.set(x, 0, -deep + z + 2); s.scene.add(y) }
  s.clearGrass((x, z) => x > -5 && x < L + 5 && z < 1.8 && z > -deep - 1.8);
  const run = teams.map((t, i) => {
    const h = createHorse({ coat: coats[i % 5], mane: manes[i % 5], chapan: new THREE.Color(t.color).getHex(), far: teams.length > 4 }), n = plate(t.name, .78);
    s.scene.add(h.root, n); return { h, n, x: -1.6, to: -1.6, z: -i * row, phase: i * 1.7, pace: 0 };
  });
  const draw = (dt: number, t: number) => {
    for (const r of run) {
      const d = r.to - r.x, v = Math.min(4.2, Math.abs(d) * 1.6 + .15);
      if (s.still) r.x = r.to; else if (Math.abs(d) > .02) r.x += Math.sign(d) * Math.min(Math.abs(d), v * dt);
      r.pace += ((Math.abs(d) > .1 ? .35 + v / 6.5 : .06) - r.pace) * Math.min(1, dt * 4); r.phase += dt * (1.2 + r.pace * 9);
      r.h.root.position.set(r.x, 0, r.z); r.h.pose(r.phase, r.pace); if (many) r.n.position.set(r.x - 1.35 - r.n.scale.x / 2, 1.15, r.z); else r.n.position.set(r.x - .1, 2.85, r.z);
    }
    // The whole road is always in view, on a wide board and on a narrow one.
    const wide = 2 * Math.tan(13 * Math.PI / 180) * s.camera.aspect, far = Math.max(15 + deep * .8, (L + (many ? 11 : 9)) / wide + (many ? deep * .6 : 0));
    // Many teams are seen from higher up, so that every name keeps its own lane.
    const x = L / 2 - (many ? 1.6 : 0);
    s.camera.position.set(x + (s.still ? 0 : Math.sin(t * .15) * .8), far * (many ? .72 : .3), far * (many ? .7 : .95) - deep / 2); s.camera.lookAt(x - .4, many ? .9 : 1.5, -deep / 2);
  };
  // `once` would freeze the riders, so people who prefer less motion see them jump to the new place.
  s.start(draw);
  return { set(progress: number[]) { progress.forEach((p, i) => { if (run[i]) run[i].to = p >= rooms ? L + 1.5 : -1.6 + (p * GAP) + (p > 0 ? .5 : 0) }) }, dispose: s.dispose };
}
