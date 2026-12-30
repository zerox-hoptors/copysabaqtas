// Rooms inside the buildings of the maps. Their light is painted into one picture, made by scripts/places/rooms.py.
import * as THREE from 'three';
import { read, type Raw } from './places';

export type Thing = { n: string; t: string; lo: number[]; hi: number[] };
export type Room = { title: string; /** Where one can walk: x0, z0, x1, z1. */ area: number[]; start: number[]; eye: number; items: Thing[] };
const ROOMS = import.meta.glob<Room>('../assets/inside/*.json', { eager: true, import: 'default' });
const FILES = import.meta.glob<string>('../assets/inside/*.{bin,webp}', { eager: true, import: 'default', query: '?url' });
/** Puts the texts of the rooms into Russian: the title, then a name and a story for every thing. */
export function rename(w: Record<string, string[]>) { for (const id in w) { const r = roomOf(id); if (!r) continue; r.title = w[id][0]; r.items.forEach((x, i) => { x.n = w[id][1 + i * 2]; x.t = w[id][2 + i * 2] }) } }
export const roomOf = (id: string): Room | undefined => ROOMS[`../assets/inside/${id}.json`];

const canvasOf = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return new THREE.CanvasTexture(c) };
/** Fine grain that hides the blur of the picture when one stands close. */
const grain = () => { const t = canvasOf(128, 128, x => { const d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 128 + (Math.random() + Math.random() - 1) * 120; d.data[i + 3] = 255 } x.putImageData(d, 0, 0) }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t };
const dot = (color: string, tick: boolean) => { const t = canvasOf(96, 96, x => { x.fillStyle = '#0006'; x.beginPath(); x.arc(48, 51, 40, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(48, 47, 39, 0, 7); x.fill(); x.fillStyle = color; x.beginPath(); x.arc(48, 47, 31, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); if (tick) { x.moveTo(34, 48); x.lineTo(44, 58); x.lineTo(62, 37) } else { x.fillStyle = '#17233b'; x.arc(48, 47, 10, 0, 7); x.fill(); return } x.stroke() }); t.colorSpace = THREE.SRGBColorSpace; return t };

export type Inside = ReturnType<typeof createInside>;
export function createInside(canvas: HTMLCanvasElement, id: string, on: { pick(i: number): void; ready(): void; bad(): void }) {
  const room = roomOf(id)!, { items, eye } = room, [x0, z0, x1, z1] = room.area, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, .05, 60);
  scene.background = new THREE.Color(0x1b1712);
  let alive = true, lost = false, raf = 0, last = 0, detail = Math.min(devicePixelRatio, 2), slow = 0, seen = 0, body: THREE.Mesh | undefined;
  const trash: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x };

  const build = (r: Raw, pic: HTMLImageElement) => {
    const b = keep(new THREE.BufferGeometry()), map = keep(new THREE.Texture(pic)), noise = keep(grain());
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); map.needsUpdate = true;
    b.setAttribute('position', new THREE.BufferAttribute(r.at, 3)); b.setAttribute('uv', new THREE.BufferAttribute(r.uv, 2, true)); b.setAttribute('normal', new THREE.BufferAttribute(r.n, 3, true)); b.setIndex(new THREE.BufferAttribute(r.index, 1));
    r.parts.reduce((from, k, i) => { if (k) b.addGroup(from, k * 3, i); return from + k * 3 }, 0);
    const around = keep(canvasOf(256, 128, x => { const g = x.createLinearGradient(0, 0, 0, 128); [[0, '#fff'], [.2, '#d8cdbd'], [.4, '#5e544a'], [.6, '#3a332c'], [1, '#15110e']].forEach(([a, c]) => g.addColorStop(a as number, c as string)); x.fillStyle = g; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; for (const a of [.1, .42, .76]) x.fillRect(256 * a, 24, 20, 26) })); around.mapping = THREE.EquirectangularReflectionMapping; around.colorSpace = THREE.SRGBColorSpace;
    const looks = [0, .16, .3].map((k, i) => {
      const m = keep(new THREE.MeshBasicMaterial(k ? { map, envMap: around, reflectivity: k, combine: i === 1 ? THREE.AddOperation : THREE.MixOperation } : { map }));
      if (!k) m.onBeforeCompile = s => {
        s.uniforms.grain = { value: noise };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUp = normal;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUp; uniform sampler2D grain;').replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 a = abs(vUp); vec2 p = a.y > max(a.x, a.z) ? vAt.xz : a.x > a.z ? vAt.zy : vAt.xy; diffuseColor.rgb *= 1. + (texture2D(grain, p * 1.7).r - .5) * .34 + (texture2D(grain, p * .43).r - .5) * .16; }`);
      };
      return m;
    });
    body = new THREE.Mesh(b, looks); scene.add(body);
  };
  void (async () => {
    try {
      const pic = new Image(); pic.src = FILES[`../assets/inside/${id}.webp`];
      const [r] = await Promise.all([fetch(FILES[`../assets/inside/${id}.bin`]).then(r => { if (!r.ok) throw Error(String(r.status)); return r.arrayBuffer() }).then(read), pic.decode()]);
      if (alive) { build(r, pic); on.ready() }
    } catch (e) { console.error(e); if (alive) on.bad() }
  })();

  // A dot over every thing
  const fresh = keep(new THREE.SpriteMaterial({ map: keep(dot('#ffb14a', false)), depthTest: false, sizeAttenuation: false, transparent: true })), known = keep(new THREE.SpriteMaterial({ map: keep(dot('#1f7a4c', true)), depthTest: false, sizeAttenuation: false, transparent: true })), chosen = { i: -1 };
  const mid = (t: Thing, k: number) => (t.lo[k] + t.hi[k]) / 2, tall = (t: Thing) => t.hi[1] - t.lo[1];
  const dots = items.map(t => { const s = new THREE.Sprite(fresh), high = t.lo[1] > 1.9; s.position.set(mid(t, 0), high ? t.lo[1] : tall(t) > 2.4 ? 1.75 : t.hi[1] + .16, mid(t, 2)); s.renderOrder = 5; scene.add(s); return s });

  // Walking: things on the floor are gone around
  const solid = items.filter(t => t.hi[1] > .4 && t.lo[1] < 1.3).map(t => [t.lo[0] - .28, t.lo[2] - .28, t.hi[0] + .28, t.hi[2] + .28]).filter(b => (b[2] - b[0]) * (b[3] - b[1]) < (x1 - x0) * (z1 - z0) * .3 && !(room.start[0] > b[0] && room.start[0] < b[2] && room.start[1] > b[1] && room.start[1] < b[3]));
  const shut = (x: number, z: number) => solid.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]), clampX = (x: number) => Math.min(x1, Math.max(x0, x)), clampZ = (z: number) => Math.min(z1, Math.max(z0, z));
  const me = { x: clampX(room.start[0]), z: clampZ(room.start[1]) }, held = { on: 0, turn: 0, side: 0 };
  let yaw = 0, pitch = -.04, spin = 0, bob = 0, to: { x: number; z: number; t: number } | null = null, aim: { yaw: number; pitch: number } | null = null;
  /** One step; along the edge of a thing when the way is blocked. */
  const step = (dx: number, dz: number) => {
    const a = clampX(me.x + dx), b = clampZ(me.z + dz), was = me.x + me.z, free = shut(me.x, me.z);
    if (free || !shut(a, b)) { me.x = a; me.z = b } else if (!shut(a, me.z)) me.x = a; else if (!shut(me.x, b)) me.z = b;
    return Math.abs(me.x + me.z - was) > 1e-5;
  };
  const near = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setPixelRatio(detail); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w > h ? 58 : 74; camera.updateProjectionMatrix(); const k = (w < 700 ? 34 : 38) / h * 2 * Math.tan(camera.fov * Math.PI / 360); dots.forEach(s => s.scale.setScalar(k)) };
  const draw = (dt: number) => {
    if (lost) return;
    if (held.turn) { yaw -= held.turn * dt * 1.7; aim = null }
    if (aim) { const k = calm ? 1 : 1 - Math.exp(-dt * 5), d = near(aim.yaw - yaw); yaw += d * k; pitch += (aim.pitch - pitch) * k; if (!to && Math.abs(d) < .003 && Math.abs(aim.pitch - pitch) < .003) aim = null } else if (Math.abs(spin) > .001) { yaw += spin * dt; spin *= Math.exp(-dt * 5) }
    let walks = false; const s = Math.sin(yaw), c = Math.cos(yaw), v = 2.1 * dt;
    if (held.on || held.side) { to = null; walks = step((-s * held.on + c * held.side) * v, (-c * held.on - s * held.side) * v) }
    else if (to) { const dx = to.x - me.x, dz = to.z - me.z, d = Math.hypot(dx, dz), m = Math.min(d, Math.min(3.2, 1 + d) * dt); to.t -= dt; if (calm) { me.x = to.x; me.z = to.z; to = null } else if (d < .03 || to.t < 0) to = null; else { walks = step(dx / d * m, dz / d * m); if (!walks) to = null } }
    if (walks && !calm) bob += dt * 8;
    const p = Math.cos(pitch); camera.position.set(me.x, eye + (calm ? 0 : Math.sin(bob) * .018), me.z); camera.lookAt(me.x - Math.sin(yaw) * p, camera.position.y + Math.sin(pitch), me.z - Math.cos(yaw) * p);
    renderer.render(scene, camera);
  };
  const loop = (t: number) => {
    raf = requestAnimationFrame(loop); const gap = t - last; last = t;
    // A weak phone gets fewer pixels instead of a stuttering picture.
    if (gap < 1500 && body) { seen++; if (gap > 30) slow++; if (gap > 100) slow += 2; if (seen >= 24 || slow >= 18) { if (slow > 12 && detail > .6) { detail = Math.max(.6, detail * .72); size() } seen = slow = 0 } }
    draw(Math.min(.05, gap / 1000 || 0));
  };
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop) } };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
  const tap = (px: number, py: number) => {
    const b = canvas.getBoundingClientRect(), x = px - b.left, y = py - b.top; let best = -1, far = 30;
    dots.forEach((s, i) => { v3.copy(s.position).project(camera); if (v3.z > 1) return; const d = Math.hypot((v3.x + 1) / 2 * b.width - x, (1 - v3.y) / 2 * b.height - y); if (d < far) { far = d; best = i } });
    if (best >= 0) { on.pick(best); return }
    if (!body) return;
    ray.setFromCamera(v2.set(x / b.width * 2 - 1, 1 - y / b.height * 2), camera); const h = ray.intersectObject(body, false)[0]; if (!h) return;
    const q = h.point, e = .04; let least = Infinity;
    items.forEach((t, i) => { if (q.x < t.lo[0] - e || q.x > t.hi[0] + e || q.y < t.lo[1] - e || q.y > t.hi[1] + e || q.z < t.lo[2] - e || q.z > t.hi[2] + e) return; const w = (t.hi[0] - t.lo[0] + .1) * (tall(t) + .1) * (t.hi[2] - t.lo[2] + .1); if (w < least) { least = w; best = i } });
    if (best >= 0 && !(q.y < .02 && items[best].hi[1] > .1)) on.pick(best); else if (q.y < .3) { to = { x: clampX(q.x), z: clampZ(q.z), t: 6 }; aim = null; spin = 0 }
  };
  let down: { id: number; x: number; y: number; t: number; moved: number; at: number } | null = null;
  const start = (e: PointerEvent) => { if (down) return; canvas.setPointerCapture(e.pointerId); down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0, at: e.timeStamp }; spin = 0 };
  const move = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y, k = 2.2 / Math.max(320, Math.min(800, canvas.clientWidth)), dt = Math.max(8, e.timeStamp - down.at); down.moved += Math.abs(dx) + Math.abs(dy);
    if (down.moved > 6) { aim = null; yaw += dx * k; pitch = Math.max(-1.1, Math.min(1.35, pitch + dy * k)); spin = calm ? 0 : dx * k / dt * 1000 } Object.assign(down, { x: e.clientX, y: e.clientY, at: e.timeStamp });
  };
  const end = (e: PointerEvent) => { if (!down || e.pointerId !== down.id) return; const t = down.moved < 12 && e.timeStamp - down.t < 700; if (t || e.timeStamp - down.at > 90) spin = 0; down = null; if (t && e.type === 'pointerup') tap(e.clientX, e.clientY) };
  const gone = (e: Event) => { e.preventDefault(); lost = true }, back = () => { lost = false; size() };
  canvas.addEventListener('pointerdown', start); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('webglcontextlost', gone); canvas.addEventListener('webglcontextrestored', back); document.addEventListener('visibilitychange', run);
  run();
  return {
    /** Things that were already looked at get a green tick. */
    found(s: ReadonlySet<number>) { dots.forEach((d, i) => { d.material = s.has(i) ? known : fresh; d.visible = i !== chosen.i }) },
    /** Come up to a thing and look at it. */
    look(i: number) {
      chosen.i = i; dots.forEach((d, k) => { d.visible = k !== i }); if (i < 0) return;
      const t = items[i], x = mid(t, 0), z = mid(t, 2), half = Math.max(t.hi[0] - t.lo[0], t.hi[2] - t.lo[2]) / 2, wide = camera.aspect < 1 ? 1.2 : 1, want = Math.min(4.2, Math.max(1.2, half * 1.5 + .75, tall(t) * .95) * wide), dx = me.x - x, dz = me.z - z, d = Math.hypot(dx, dz) || 1;
      // Things by a wall are looked at from the middle of the room
      let best = { x: me.x, z: me.z }, cost = Infinity;
      for (let k = 0; k < 24; k++) { const a = Math.atan2(dx / d, dz / d) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12, px = x + Math.sin(a) * want, pz = z + Math.cos(a) * want, qx = clampX(px), qz = clampZ(pz), c = Math.hypot(px - qx, pz - qz) * 3 + (shut(qx, qz) ? 4 : 0) + k * .05; if (c < cost) { cost = c; best = { x: qx, z: qz } } }
      if (t.lo[1] > 2.2 || half > 2.4) best = { x: me.x, z: me.z };
      const r = Math.hypot(best.x - x, best.z - z), y = t.lo[1] > 2.2 ? mid(t, 1) : Math.min(1.7, mid(t, 1)); to = { ...best, t: 5 }; spin = 0;
      aim = { yaw: r < .05 ? yaw : Math.atan2(best.x - x, best.z - z), pitch: Math.max(-1, Math.min(1.35, Math.atan2(y - eye, Math.max(.3, r)) - (camera.aspect < 1 ? .2 : 0))) };
    },
    /** Buttons and keys that are held: forward, turn right, step right. */
    hold(k: 'on' | 'turn' | 'side', v: number) { held[k] = v; if (v) { spin = 0; if (k !== 'turn') to = null } },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', run); trash.forEach(x => x.dispose()) },
  };
}
