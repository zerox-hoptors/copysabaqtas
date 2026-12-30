// The 3D map of Kazakhstan: real relief, 20 places to open and an eagle that flies between them.
import * as THREE from 'three';
import { GRID, LAKES, REGIONS, RELIEF, RIVERS } from '../kz/map';
import { PLACES } from '../kz/info';
import { t as ru } from '../lang';
import { createEagle } from './animals';
import { place } from './places';
import type { MapOn, MapScene, Paint } from './mapscene';
import soil from '../assets/tex/soil.webp?url';
import { createStage, mat, mesh, stuff } from './stage';

type P = [number, number];
const points = (a: number[]) => { const o: P[] = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / 100, z / 100]) } return o };
const SHAPE: Record<string, P[][]> = Object.fromEntries(Object.entries(REGIONS).map(([k, v]) => [k, v.r.map(points)]));
const CITY = ['71', '75', '79'], TEAM = ['#e0403a', '#2277cc', '#2f9447', '#e59a00'], SEA = '#9fb9b4', BASE = -.9;
/** Where the sight stands and where the name is written; the rest use the middle of the region. */
const SPOT: Record<string, P> = { '11': [1.5, -6.6], '19': [15.2, 6.7], '61': [1.6, 10.6], '35': [9.4, -1.4], '63': [19.3, -3.4], '59': [2.7, -11], '23': [-14.6, -1.3], '71': [5.07, -5.56], '75': [12.77, 7.56], '79': [3.57, 9.88] };
const NAME: Record<string, P> = { '11': [1.5, -5.75], '19': [10.6, 3.6], '61': [1.4, 11.2], '63': [19.5, -2.5], '59': [2.7, -10.3], '23': [-14.6, -.6], '71': [6.4, -5.4], '75': [12.9, 8.1], '79': [5, 9.9], '33': [14.2, 3.7] };
const spot = (id: string): P => SPOT[id] || [REGIONS[id].c[0], REGIONS[id].c[1] - .35];
const inside = (ring: P[], x: number, z: number) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c } return c };
const BOX = Object.fromEntries(Object.entries(SHAPE).map(([k, r]) => { const p = r.flat(); return [k, [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]] }));
/** Which region a point of the map belongs to. */
export function regionAt(x: number, z: number) {
  for (const k of CITY) if (Math.hypot(x - spot(k)[0], z - spot(k)[1]) < .75) return k;
  for (const k in SHAPE) { const b = BOX[k]; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && SHAPE[k].reduce((c, r) => inside(r, x, z) ? !c : c, false)) return k }
  return '';
}
const CODES = Array.from({ length: 92 }, (_, i) => String.fromCharCode(i + 35)).filter(c => !'\\`$<'.includes(c)).join('');
const metres = Float32Array.from(RELIEF, c => (CODES.indexOf(c) / 86) ** 2 * 5200);
const rise = (m: number) => (m / 5200) ** .8 * 2.7;
function heightAt(x: number, z: number) {
  const u = Math.min(GRID.w - 1.001, Math.max(0, (x + GRID.x) / GRID.x / 2 * (GRID.w - 1))), v = Math.min(GRID.h - 1.001, Math.max(0, (z + GRID.z) / GRID.z / 2 * (GRID.h - 1))), i = u | 0, j = v | 0, a = u - i, b = v - j, m = (p: number, q: number) => rise(metres[q * GRID.w + p]);
  return m(i, j) * (1 - a) * (1 - b) + m(i + 1, j) * a * (1 - b) + m(i, j + 1) * (1 - a) * b + m(i + 1, j + 1) * a * b;
}
const canvasOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
/** The land as seen from above, once in full colour and once as pale paper. */
function paintLand() {
  const { w, h } = GRID, live = canvasOf(w, h), pale = canvasOf(w, h), A = live.getContext('2d')!, B = pale.getContext('2d')!, a = A.createImageData(w, h), b = B.createImageData(w, h);
  const stops: [number, number[]][] = [[0, [96, 122, 58]], [.3, [131, 142, 74]], [.5, [170, 156, 92]], [.72, [192, 160, 106]], [1, [186, 142, 92]]];
  const mix = (p: number[], q: number[], t: number) => p.map((x, i) => x + (q[i] - x) * Math.min(1, Math.max(0, t)));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, m = metres[k], t = j / h, s = Math.max(1, stops.findIndex(x => x[0] >= t)), [t0, c0] = stops[s - 1], [t1, c1] = stops[s];
    let c = mix(c0, c1, (t - t0) / (t1 - t0));
    c = mix(c, [72, 100, 48], (m - 600) / 900); c = mix(c, [118, 103, 88], (m - 1900) / 900); c = mix(c, [252, 253, 255], (m - 2900) / 500);
    const e = metres[Math.min(w * h - 1, k + 1)] - metres[Math.max(0, k - 1)], shade = Math.min(1.14, Math.max(.76, 1 - e / 2600)), g = mix([240, 229, 203], [255, 255, 255], (m - 2600) / 900);
    for (let q = 0; q < 3; q++) { a.data[k * 4 + q] = c[q] * shade; b.data[k * 4 + q] = g[q] * (.35 + .65 * shade) }
    a.data[k * 4 + 3] = b.data[k * 4 + 3] = 255;
  }
  A.putImageData(a, 0, 0); B.putImageData(b, 0, 0);
  return { live, pale };
}


export function kzScene(canvas: HTMLCanvasElement, on: MapOn): MapScene {
  const s = createStage(canvas, { fov: 38, bare: true }), phone = Math.min(screen.width, screen.height) < 700;
  s.back.children.forEach((o, i) => { o.visible = !i || o === s.ground });
  s.clearGrass(() => true);
  s.scene.fog = new THREE.Fog(0xcfeaf0, 85, 210);
  s.ground.position.y = BASE - .06;
  s.ground.material = mat(SEA, { roughness: 1 });

  // ---- picture of the land, repainted when a region opens
  const W = phone ? 2048 : 2816, H = Math.round(W * GRID.z / GRID.x), sheet = canvasOf(W, H), x = sheet.getContext('2d')!, K = W / GRID.x / 2, land = paintLand();
  const X = (v: number) => (v + GRID.x) * K, Z = (v: number) => (v + GRID.z) * K;
  const path = (rings: P[][], shut = true) => { const p = new Path2D(); for (const r of rings) { r.forEach(([a, b], i) => i ? p.lineTo(X(a), Z(b)) : p.moveTo(X(a), Z(b))); if (shut) p.closePath() } return p };
  const area = Object.fromEntries(Object.entries(SHAPE).map(([k, r]) => [k, path(r)])), whole = path(Object.values(SHAPE).flat());
  const lakes = Object.entries(LAKES).map(([n, r]) => [n, r.map(points)] as const), water = path(lakes.slice(1).flatMap(l => l[1])), rivers = path(Object.values(RIVERS).flat().map(points), false);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  // Real ground, multiplied over the open regions
  let earth: CanvasPattern | null = null, last: Paint | null = null;
  const ground = new Image(); ground.onload = () => { const c = canvasOf(512, 512), q = c.getContext('2d')!; q.fillStyle = '#fff'; q.fillRect(0, 0, 512, 512); q.globalAlpha = .75; q.filter = 'brightness(1.32)'; q.drawImage(ground, 0, 0, 512, 512); earth = x.createPattern(c, 'repeat'); if (last) paint(last) }; ground.src = soil;
  function paint(p: Paint) {
    last = p;
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.imageSmoothingQuality = 'high';
    x.drawImage(land.pale, 0, 0, W, H);
    for (const k in p.open) {
      x.save(); x.clip(area[k], 'evenodd'); x.drawImage(land.live, 0, 0, W, H); if (earth) { x.globalCompositeOperation = 'multiply'; x.fillStyle = earth; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over' }
      if (p.open[k] > 0) { x.globalAlpha = .62; x.fillStyle = TEAM[p.open[k] - 1]; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.lineWidth = K * .5; x.strokeStyle = TEAM[p.open[k] - 1]; x.stroke(area[k]) }
      x.restore();
    }
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#2f86b0'; x.lineWidth = K * .09; x.stroke(rivers); x.fillStyle = '#2f86ab'; x.fill(water, 'evenodd');
    x.strokeStyle = '#fffdf5'; x.lineWidth = K * .12; for (const k in area) x.stroke(area[k]);
    x.strokeStyle = '#6d5a3c'; x.lineWidth = K * .035; for (const k in area) x.stroke(area[k]);
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.fill(whole, 'nonzero');
    map.needsUpdate = true;
  }

  // ---- relief
  const g = new THREE.PlaneGeometry(GRID.x * 2, GRID.z * 2, GRID.w - 1, GRID.h - 1).rotateX(-Math.PI / 2), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, rise(metres[i]));
  const all = g.index!, used = new Uint8Array(pos.count), keep: number[] = [];
  for (let i = 0; i < pos.count; i++) if (regionAt(pos.getX(i), pos.getZ(i))) { const a = i % GRID.w, b = i / GRID.w | 0; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) if (a + q >= 0 && a + q < GRID.w && b + w >= 0 && b + w < GRID.h) used[(b + w) * GRID.w + a + q] = 1 }
  g.computeVertexNormals();
  for (let i = 0; i < all.count; i += 3) if (used[all.getX(i)] && used[all.getX(i + 1)] && used[all.getX(i + 2)]) keep.push(all.getX(i), all.getX(i + 1), all.getX(i + 2));
  g.setIndex(keep);
  const relief = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .95 }));
  relief.receiveShadow = true;
  s.scene.add(relief);
  // Cliffs along the state border: an edge that belongs to one region only is the outer one.
  const seen = new Map<string, [P, P] | null>(), id = (p: P) => p[0] + ',' + p[1];
  for (const k in SHAPE) for (const r of SHAPE[k]) r.forEach((a, i) => { const b = r[(i + 1) % r.length], key = [id(a), id(b)].sort().join('|'); seen.set(key, seen.has(key) ? null : [a, b]) });
  const wall: number[] = [];
  for (const e of seen.values()) if (e) for (let i = 0, n = Math.ceil(Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]) / .2); i < n; i++) {
    const at = (t: number): P => [e[0][0] + (e[1][0] - e[0][0]) * t, e[0][1] + (e[1][1] - e[0][1]) * t], a = at(i / n), b = at((i + 1) / n), ya = heightAt(...a) + .01, yb = heightAt(...b) + .01;
    wall.push(a[0], ya, a[1], a[0], BASE, a[1], b[0], yb, b[1], b[0], yb, b[1], a[0], BASE, a[1], b[0], BASE, b[1]);
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wall, 3)); wg.computeVertexNormals();
  const cliffs = new THREE.Mesh(wg, stuff('stone', 0xa88560, 3.2, { side: THREE.DoubleSide, roughness: 1, bump: 2 })); cliffs.castShadow = true; s.scene.add(cliffs);

  // ---- the plain around: the Caspian Sea and the neighbours
  { const c = canvasOf(2048, 1280), y = c.getContext('2d')!, k = 2048 / 72, U = (v: number) => (v + 36) * k, V = (v: number) => (v + 22.5) * k;
    y.fillStyle = SEA; y.fillRect(0, 0, 2048, 1280);
    y.fillStyle = '#2f7f9f'; y.strokeStyle = '#fff'; y.lineWidth = 5; y.lineJoin = 'round';
    for (const [n, r] of lakes) if (n === 'Каспий теңізі' || n === 'Ыстықкөл' || n.includes('Арал')) { y.beginPath(); for (const q of r) { q.forEach(([a, b], i) => i ? y.lineTo(U(a), V(b)) : y.moveTo(U(a), V(b))); y.closePath() } y.stroke(); y.fill() }
    y.textAlign = 'center'; const t = (n: string, a: number, b: number, size: number, color: string) => { y.font = `700 ${size}px "Geologica Variable",Arial,sans-serif`; y.fillStyle = color; (ru ? ru(n) : n).split(' ').forEach((w, i) => y.fillText(w, U(a), V(b) + i * size)) };
    t('Ресей', -9, -10.5, 50, '#5f979f'); t('Ресей', 15, -13.4, 50, '#5f979f'); t('Қытай', 22, 5.8, 50, '#5f979f'); t('Қырғызстан', 10, 11.2, 36, '#5f979f'); t('Өзбекстан', -5.5, 11.6, 42, '#5f979f'); t('Түрікменстан', -12.5, 13.6, 40, '#5f979f'); t('Каспий теңізі', -23.1, 5.2, 30, '#fff');
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8;
    const plain = new THREE.Mesh(new THREE.PlaneGeometry(72, 45).rotateX(-Math.PI / 2), mat(0xffffff, { map: m, roughness: 1 })); plain.position.y = BASE; plain.receiveShadow = true; s.scene.add(plain) }

  // ---- light curtain around the region in question
  const gc = canvasOf(4, 64), gx = gc.getContext('2d')!, gr = gx.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff0'); gr.addColorStop(1, '#fffd'); gx.fillStyle = gr; gx.fillRect(0, 0, 4, 64);
  const glow = new THREE.CanvasTexture(gc), veil = (color: number, high: number) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: glow, color, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.visible = false; m.frustumCulled = false; s.scene.add(m); let now = '';
    return { m, set(k: string) { m.visible = !!k; if (!k || k === now) return; now = k; const v: number[] = [], uv: number[] = [], h = CITY.includes(k) ? high * .6 : high;
      for (const r of SHAPE[k]) r.forEach((a, i) => { const b = r[(i + 1) % r.length], ya = heightAt(...a), yb = heightAt(...b); v.push(a[0], ya, a[1], b[0], yb, b[1], b[0], yb + h, b[1], a[0], ya, a[1], b[0], yb + h, b[1], a[0], ya + h, a[1]); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1) });
      m.geometry.dispose(); const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.geometry = n } } };
  const chosen = veil(0xff9d00, 1.5), under = veil(0x2a49b5, .55);

  // ---- names: always readable, never hidden behind a mountain
  const tags = new Map<string, THREE.Sprite>();
  const tag = (id: string) => {
    const city = CITY.includes(id), lines = PLACES.find(l => l.id === id)!.short.split(' '), c = canvasOf(512, 64 * lines.length + 16), y = c.getContext('2d')!;
    y.font = '750 54px "Geologica Variable",Arial,sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.lineJoin = 'round'; y.lineWidth = 13; y.strokeStyle = '#fffdf4'; y.fillStyle = city ? '#a3201b' : '#17233b';
    lines.forEach((l, i) => { y.strokeText(l, 256, 40 + i * 62); y.fillText(l, 256, 40 + i * 62) });
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, depthTest: false, depthWrite: false, fog: false, transparent: true })), [a, b] = NAME[id] || [REGIONS[id].c[0], REGIONS[id].c[1] + .85]; o.renderOrder = 5; o.center.set(.5, 1); o.userData = { w: 512 / 54, h: c.height / 54, k: city ? .82 : 1 }; o.position.set(a, heightAt(a, b) + .05, b); s.scene.add(o); tags.set(id, o);
  };
  const names = (yes: boolean) => { for (const o of tags.values()) { s.scene.remove(o); o.material.map?.dispose(); o.material.dispose() } tags.clear(); if (yes) for (const l of PLACES) tag(l.id) };

  // ---- pins of the three cities, sights, clouds, eagle
  const pins = new Map(CITY.map(k => { const p = new THREE.Group(), [a, b] = spot(k), red = mat(0xd5301f, { roughness: .4 }); p.add(mesh(new THREE.ConeGeometry(.13, .6, 16).rotateX(Math.PI), red, 0, .3), mesh(new THREE.SphereGeometry(.24, 20, 16), red, 0, .7), mesh(new THREE.SphereGeometry(.1, 12, 10), mat(0xffffff), 0, .72, .18)); p.position.set(a, heightAt(a, b), b); s.scene.add(p); return [k, p] as const }));
  const sights = new Map<string, { g: THREE.Group; k: number }>(), clouds = new Map<string, THREE.Group>();
  const drop = (o: THREE.Object3D) => { s.scene.remove(o); o.traverse(q => { const m = q as THREE.Mesh; m.geometry?.dispose(); for (const w of m.material ? [m.material].flat() : []) w.dispose() }) };
  const showSight = (k: string, now = false) => {
    if (sights.has(k)) return;
    const q = place(k, s.scene), [a, b] = spot(k), size = CITY.includes(k) ? .62 : .95, low = heightAt(a, b); let top = low; for (let i = 0; i < 24; i++) top = Math.max(top, heightAt(a + Math.sin(i) * size * (i % 2 ? 1 : .6), b + Math.cos(i) * size * (i % 2 ? .8 : .5)));
    q.position.set(a, Math.min(top, low + .22), b); // the foundation covers the ground it stands on
    q.userData.size = size; q.scale.setScalar(now ? size : .001); s.scene.add(q); sights.set(k, { g: q, k: now ? 1 : 0 });
    const pin = pins.get(k); if (pin) pin.visible = false;
  };
  const cloud = (k: string, yes: boolean) => {
    const old = clouds.get(k); if (!yes) { if (old) { drop(old); clouds.delete(k) } return } if (old) return;
    const c = new THREE.Group(), m = mat(0x7f8ea3, { roughness: 1 }); for (const [a, h, b, r] of [[0, 0, 0, .55], [.55, -.08, .1, .4], [-.55, -.06, 0, .42], [.2, .2, -.2, .4], [-.2, .12, .25, .38]]) c.add(mesh(new THREE.SphereGeometry(r, 14, 10), m, a, h, b));
    const [a, b] = spot(k); c.position.set(a, heightAt(a, b) + 1.7, b); c.scale.set(.95, .7, .95); s.scene.add(c); clouds.set(k, c);
  };
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .13, .03), mat(0xffffff, { roughness: .5 }), 70), fly = Array.from({ length: 70 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })); let burst = 9;
  fly.forEach((_, i) => bits.setColorAt(i, new THREE.Color(['#ffb14a', '#d8463c', '#2a49b5', '#ffffff', '#a9c6ff'][i % 5]))); bits.visible = false; bits.frustumCulled = false; s.scene.add(bits);
  const eagle = createEagle(), body = new THREE.Group(); body.add(eagle.root); eagle.root.scale.setScalar(.52); s.scene.add(body);

  let home = '71', trip: { a: THREE.Vector3; b: THREE.Vector3; mid: THREE.Vector3; t: number; time: number; done: () => void } | null = null, turn = 0;
  body.position.set(spot(home)[0], 3.4, spot(home)[1]);
  // The camera eases towards what it is asked to look at.
  const eye = { x: 0, z: .6, d: 60 }, want = { x: 0, z: .6, d: 60 }; let free = true, follow = false, zoom = 1, raise = 0, lift = 0;
  const wide = () => { const half = s.camera.aspect > 1.15 ? 24.5 : 10 + 12 * Math.max(0, s.camera.aspect - .5); return Math.max(half / Math.tan(Math.atan(Math.tan(19 * Math.PI / 180) * s.camera.aspect)), 42) };
  const calm = s.still, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  s.start((dt, t) => {
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.time);
      const u = trip.t * trip.t * (3 - 2 * trip.t), p = new THREE.QuadraticBezierCurve3(trip.a, trip.mid, trip.b), at = p.getPoint(u), to = p.getTangent(Math.min(.98, u));
      body.position.copy(at); const yaw = Math.atan2(-to.x, -to.z); turn += Math.atan2(Math.sin(yaw - turn), Math.cos(yaw - turn)) * Math.min(1, dt * 7); body.rotation.set(0, turn, 0); eagle.root.rotation.set(to.y * .05, 0, Math.sin(t * 2) * .1);
      if (trip.t === 1) { const f = trip.done; trip = null; f() }
    } else {
      const [a, b] = spot(home), w = t * .7, r = CITY.includes(home) ? 1.3 : 1.9, y = heightAt(a, b) + 2.9 + Math.sin(t) * .1, k = Math.min(1, dt * 2.5);
      body.position.lerp(new THREE.Vector3(a + Math.cos(w) * r, y, b - 2 + Math.sin(w) * r * .6), k); const yaw = Math.atan2(Math.sin(w), -Math.cos(w)); turn += Math.atan2(Math.sin(yaw - turn), Math.cos(yaw - turn)) * k; body.rotation.set(0, turn, 0); eagle.root.rotation.set(0, 0, -.3);
    }
    eagle.pose(t);
    if (follow) { want.x = body.position.x; want.z = body.position.z }
    const k = 1 - Math.exp(-dt * (calm ? 30 : 3.2)); eye.x += (want.x - eye.x) * k; eye.z += (want.z - eye.z) * k; eye.d += ((free ? wide() * zoom : want.d) - eye.d) * k; lift += (raise - lift) * k;
    // The view is moved up while the answers cover the lower part.
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; s.camera.setViewOffset(w, h, 0, h * lift, w, h);
    // Close to the ground the camera leans, so that buildings are seen from the front.
    const q = Math.min(1, Math.max(0, (27 - eye.d) / 16)), tilt = 1.036 - .3 * q * q * (3 - 2 * q); s.camera.position.set(eye.x, eye.d * Math.sin(tilt), eye.z + eye.d * Math.cos(tilt)); s.camera.lookAt(eye.x, 0, eye.z);
    const unit = 2 * eye.d * Math.tan(19 * Math.PI / 180) / h, letter = Math.min(Math.max(.6, 13.5 * unit), 27 * unit); for (const o of tags.values()) o.scale.set(o.userData.w * letter * o.userData.k, o.userData.h * letter * o.userData.k, 1);
    for (const o of sights.values()) if (o.k < 1 && o.g.children.length) { o.k = Math.min(1, o.k + dt * 1.6); const e = 1 + 2.7 * (o.k - 1) ** 3 + 1.7 * (o.k - 1) ** 2; o.g.scale.setScalar(Math.max(.001, e * o.g.userData.size)) }
    for (const [n, p] of pins) p.position.y = heightAt(...spot(n)) + Math.abs(Math.sin(t * 2)) * .12;
    for (const c of clouds.values()) c.rotation.y = Math.sin(t * .6) * .3;
    (chosen.m.material as THREE.MeshBasicMaterial).opacity = .75 + Math.sin(t * 4) * .25;
    if (burst < 2.2) { burst += dt; bits.visible = burst < 2.2; fly.forEach((f, i) => { f.v.y -= dt * 5; f.p.addScaledVector(f.v, dt); m4.compose(f.p, q4.setFromEuler(eu.set(t * 5 + i, t * 3 + i, 0)), one); bits.setMatrixAt(i, m4) }); bits.instanceMatrix.needsUpdate = true }
  });

  // ---- drag to move, wheel or two fingers to zoom, tap to choose
  const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.15), hit = new THREE.Vector3(), touch = new Map<number, P>(); let moved = 0, pinch = 0, lastHover = '';
  const under2 = (e: { clientX: number; clientY: number }) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), s.camera); return ray.ray.intersectPlane(flat, hit) ? regionAt(hit.x, hit.z) : '' };
  const clamp = () => { want.x = Math.min(22, Math.max(-22, want.x)); want.z = Math.min(12, Math.max(-11, want.z)); zoom = Math.min(1.15, Math.max(.16, zoom)) };
  const down = (e: PointerEvent) => { touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; canvas.setPointerCapture?.(e.pointerId) };
  const move = (e: PointerEvent) => {
    const p = touch.get(e.pointerId);
    if (!p) { if (free && e.pointerType === 'mouse') { const k = under2(e); if (k !== lastHover) { lastHover = k; under.set(k); on.hover(k) } } return }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY;
    if (!free) return;
    if (touch.size === 2) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { zoom *= pinch / d; clamp() } pinch = d; return }
    const k = eye.d * 2 * Math.tan(19 * Math.PI / 180) / canvas.clientHeight; want.x -= dx * k; want.z -= dy * k * 1.25; clamp();
  };
  const up = (e: PointerEvent) => { const had = touch.delete(e.pointerId); pinch = 0; if (had && !touch.size && moved < 9 && free && e.type === 'pointerup') { const k = under2(e); if (k) on.pick(k) } };
  const wheel = (e: WheelEvent) => { e.preventDefault(); if (free) { zoom *= Math.exp(e.deltaY * .001); clamp() } };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false });
    let drawn: boolean | null = null, alive = true;
  void document.fonts?.load('750 40px "Geologica Variable"', 'Қазақстан').then(() => { if (alive && drawn) names(true) }, () => {});
  const near = () => s.camera.aspect > 1.15 ? 19 : 25;
  return {
    paint(p: Paint) { paint(p); if (drawn !== p.names) names(drawn = p.names); for (const k in p.open) showSight(k, Object.keys(p.open).length === PLACES.length) },
    /** The whole country; the player may choose. */
    overview() { free = true; follow = false; raise = .025; chosen.set(''); if (s.camera.aspect > 1.15) { want.x = 0; want.z = .6 } else [want.x, want.z] = spot(home) },
    fly(k: string, done: () => void) {
      free = false; follow = true; want.d = near() + 7; under.set(''); lastHover = ''; on.hover(''); chosen.set(k);
      const [a, b] = spot(k), to = new THREE.Vector3(a, heightAt(a, b) + 2.8, b), from = body.position.clone(), far = from.distanceTo(to); home = k;
      trip = { a: from, b: to, mid: from.clone().lerp(to, .5).setY(4 + far * .16), t: 0, time: calm ? .3 : Math.min(2.6, 1.1 + far * .06), done };
    },
    /** Look closely at one region. `cover` is the share of the screen that panels hide from below. */
    look(k: string, cover = .03) { free = false; follow = false; [want.x, want.z] = spot(k); want.d = CITY.includes(k) ? near() * .8 : near(); raise = cover; chosen.set(k) },
    party(k: string) { const [a, b] = spot(k); burst = 0; for (const f of fly) { f.p.set(a, heightAt(a, b) + 1.2, b); const w = Math.random() * 6.3, r = 1 + Math.random() * 2; f.v.set(Math.cos(w) * r, 3 + Math.random() * 3, Math.sin(w) * r) } },
    cloud,
    zoom(k: number) { zoom *= k; clamp() },
    pause(on: boolean) { if (on) s.pause(); else s.resume() },
    dispose() { alive = false; canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel); glow.dispose(); s.dispose() },
  };
}
