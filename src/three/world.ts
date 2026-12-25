// The globe: 195 countries with real borders, relief from space and an eagle that flies between them.
import * as THREE from 'three';
import earth from '../assets/world/earth.webp';
import bumps from '../assets/world/height.webp';
import { COUNTRIES, country, FLAGS } from '../world/info';
import { LAKES, LAND } from '../world/map';
import { createEagle } from './animals';
import { hasPlace, place } from './places';
import type { MapOn, MapScene, Paint } from './mapscene';
import { createStage, mat, mesh } from './stage';

type P = [number, number]; // longitude, latitude
const R = 10, HIGH = .42, TEAM = ['#e0403a', '#3f5be0', '#2f9447', '#e59a00'], RAD = Math.PI / 180, FOV = 38, TAN = Math.tan(FOV / 2 * RAD);
const AB = Array.from({ length: 92 }, (_, i) => String.fromCharCode(i + 35)).filter(c => !'\\`$<'.includes(c)).join('');
function rings(text: string) {
  return !text ? [] : text.split(' ').map(s => {
    const out: P[] = []; let v = 0, k = 1, a = 0, b = 0, half: number | null = null;
    for (const c of s) { const d = AB.indexOf(c); if (d >= 44) { v += (d - 44) * k; k *= 44; continue } v += d * k; const n = v % 2 ? -(v + 1) / 2 : v / 2; v = 0; k = 1; if (half === null) half = n; else { a += half; b += n; half = null; out.push([a / 50, b / 50]) } }
    return out;
  });
}
const SHAPE = Object.fromEntries(Object.entries(LAND).map(([k, v]) => [k, rings(v[0])])), IDS = COUNTRIES.map(c => c.id);
const box = (r: P[]) => { let a = 999, b = -999, c = 999, d = -999; for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y) } return [a, b, c, d] };
const BOX = Object.fromEntries(IDS.map(k => [k, SHAPE[k].map(box)]));
const spot = (k: string): P => [LAND[k][1], LAND[k][2]], extent = (k: string) => Math.sqrt(LAND[k][3]);
/** Height and width in degrees of the main part of a country, so that the camera sees all of it. */
const SPAN = Object.fromEntries(IDS.map(k => { const [x, y] = spot(k), b = BOX[k].find(q => x >= q[0] && x <= q[1] && y >= q[2] && y <= q[3]) || BOX[k][0] || [x, x, y, y]; return [k, [(b[1] - b[0]) * Math.cos(y * RAD), b[3] - b[2]]] }));
const TINY = IDS.filter(k => LAND[k][3] < .9 && k !== 'CY');
const inside = (ring: P[], x: number, y: number) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c } return c };
export function countryAt(x: number, y: number) {
  for (const k of IDS) { let c = false; SHAPE[k].forEach((r, i) => { const b = BOX[k][i]; if (x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3] && inside(r, x, y)) c = !c }); if (c) return k }
  return '';
}
const at = (lon: number, lat: number, r = R, v = new THREE.Vector3()) => { const c = Math.cos(lat * RAD); return v.set(r * c * Math.cos(lon * RAD), r * Math.sin(lat * RAD), -r * c * Math.sin(lon * RAD)) };
const back = (v: THREE.Vector3): P => [Math.atan2(-v.z, v.x) / RAD, Math.asin(Math.max(-1, Math.min(1, v.y / v.length()))) / RAD];
const wrap = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;
const canvasOf = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
/** Turns a thing so that it stands on the globe. */
const stand = (o: THREE.Object3D, lon: number, lat: number, r: number) => { at(lon, lat, r, o.position); const up = o.position.clone().normalize(), east = new THREE.Vector3(-Math.sin(lon * RAD), 0, -Math.cos(lon * RAD)); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, up, east.clone().cross(up))) };
const VIEW: Record<string, [number, number, number]> = { all: [62, 24, 1], eu: [16, 53, .36], as: [86, 32, .72], af: [18, 2, .68], na: [-92, 42, .7], sa: [-61, -20, .62], oc: [152, -20, .7] };

export function worldScene(canvas: HTMLCanvasElement, on: MapOn, play: Set<string>, start: string): MapScene {
  const s = createStage(canvas, { fov: FOV, bare: true }), phone = Math.min(screen.width, screen.height) < 700;
  s.back.children.forEach(o => { o.visible = false }); s.clearGrass(() => true); s.scene.fog = null;
  const globe = new THREE.Group(), day = new THREE.DirectionalLight(0xffffff, 1.1); day.position.set(-6, 4, 40); s.scene.add(globe, day, new THREE.AmbientLight(0xffffff, .42));

  // ---- night sky
  { const c = canvasOf(4, 256), x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#02060d'); g.addColorStop(.55, '#05101f'); g.addColorStop(1, '#0a1c30'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; s.scene.background = t }
  const star: number[] = []; for (let i = 0; i < 900; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(300); star.push(v.x, v.y, -Math.abs(v.z)) }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(star, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .75 })); s.scene.add(stars);

  // ---- picture of the world, repainted where a country opens
  const W = phone ? 2048 : 4096, H = W / 2, sheet = canvasOf(W, H), x = sheet.getContext('2d')!, K = W / 360, X = (v: number) => (v + 180) * K, Y = (v: number) => (90 - v) * K;
  const path = (all: P[][]) => { const p = new Path2D(); for (const r of all) { r.forEach(([a, b], i) => i ? p.lineTo(X(a), Y(b)) : p.moveTo(X(a), Y(b))); p.closePath() } return p };
  const form = Object.fromEntries(Object.entries(SHAPE).map(([k, r]) => [k, path(r)])), lakes = path(rings(LAKES));
  let live: HTMLImageElement | null = null, pale: HTMLCanvasElement | null = null, shown: Record<string, number> = {}, names = true;
  const map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const country1 = (k: string) => {
    x.save(); x.clip(form[k], 'evenodd'); if (live) x.drawImage(live, 0, 0, W, H); else { x.fillStyle = '#8fb457'; x.fillRect(0, 0, W, H) }
    x.globalCompositeOperation = 'screen'; x.fillStyle = '#2e2c1c'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    if (shown[k] > 0) { const c = TEAM[shown[k] - 1]; x.globalAlpha = .6; x.fillStyle = c; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.strokeStyle = c; x.lineWidth = K * .9; x.stroke(form[k]) }
    x.restore();
  };
  const wet = () => { x.fillStyle = '#3f97c4'; x.fill(lakes) };
  function whole() {
    x.imageSmoothingQuality = 'high'; x.fillStyle = '#12507a'; x.fillRect(0, 0, W, H);
    const sea = x.createLinearGradient(0, 0, 0, H); for (const [q, c] of [[0, '#3f7f9d'], [.25, '#155d8c'], [.5, '#0f5f8f'], [.75, '#155d8c'], [1, '#3f7f9d']] as const) sea.addColorStop(q, c); x.fillStyle = sea; x.fillRect(0, 0, W, H);
    // A light shelf of water along every shore
    x.lineJoin = 'round'; for (const [w, c] of [[2.6, '#5cb4d32e'], [1.5, '#7fcbe03d'], [.7, '#a9e0ea66']] as const) { x.lineWidth = K * w; x.strokeStyle = c; for (const k in form) x.stroke(form[k]) }
    for (const k in form) { const mine = play.has(k); x.save(); x.clip(form[k], 'evenodd'); x.fillStyle = k === '-' ? '#e9eef0' : mine ? '#f3e4bf' : '#c9cfcb'; x.fillRect(0, 0, W, H); if (pale) { x.globalCompositeOperation = 'multiply'; x.drawImage(pale, 0, 0, W, H) } x.restore() }
    for (const k in shown) if (form[k]) country1(k);
    wet(); map.needsUpdate = true;
  }

  // ---- relief
  const NU = phone ? 240 : 360, NV = NU / 2, high = new Float32Array((NU + 1) * (NV + 1)), g = new THREE.SphereGeometry(R, NU, NV), flat = (g.attributes.position.array as Float32Array).slice();
  const rise = (lon: number, lat: number) => { const u = (wrap(lon) + 180) / 360 * NU, v = Math.min(NV - .001, Math.max(0, (90 - lat) / 180 * NV)), i = Math.min(NU - 1, u | 0), j = v | 0, a = u - i, b = v - j, q = j * (NU + 1) + i; return high[q] * (1 - a) * (1 - b) + high[q + 1] * a * (1 - b) + high[q + NU + 1] * (1 - a) * b + high[q + NU + 2] * a * b };
  const ball = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .86 })); ball.receiveShadow = true; globe.add(ball);
  // Borders are lines, so they stay sharp however near the camera comes.
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x6b4a22, transparent: true, opacity: .85 })); globe.add(lines);
  const seaway = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .1 })); globe.add(seaway);
  const v3 = new THREE.Vector3();
  function borders() {
    const out: number[] = [], seen = new Set<string>();
    for (const k in SHAPE) for (const r of SHAPE[k]) r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], id = a[0] < b[0] || a[0] === b[0] && a[1] < b[1] ? `${a}|${b}` : `${b}|${a}`; if (seen.has(id) || Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9 || a[1] < -89 || b[1] < -89) return; seen.add(id);
      const n = Math.ceil(Math.hypot((b[0] - a[0]) * Math.cos(a[1] * RAD), b[1] - a[1]) / 1); for (let q = 0; q < n; q++) for (const t of [q / n, (q + 1) / n]) { const lo = a[0] + (b[0] - a[0]) * t, la = a[1] + (b[1] - a[1]) * t; at(lo, la, R + rise(lo, la) + .012, v3); out.push(v3.x, v3.y, v3.z) }
    });
    lines.geometry.dispose(); lines.geometry = new THREE.BufferGeometry(); lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  }
  { const o: number[] = [], put = (a: number, b: number) => { at(a, b, R + .006, v3); o.push(v3.x, v3.y, v3.z) }; for (let a = -180; a < 180; a += 30) for (let b = -80; b < 80; b += 4) { put(a, b); put(a, b + 4) } for (const b of [-60, -30, 0, 30, 60]) for (let a = -180; a < 180; a += 4) { put(a, b); put(a + 4, b) } seaway.geometry.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)) }
  // Air around the globe
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.075, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(position, 1.); p = normalize(q.xyz); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 n; varying vec3 p; void main(){ float k = pow(clamp(dot(n, p) * 2.6, 0., 1.), 2.2); gl_FragColor = vec4(.55, .86, 1., k * .75); }' })); s.scene.add(air);

  // ---- light curtain around the country in question
  const gc = canvasOf(4, 64), gx = gc.getContext('2d')!, gr = gx.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff0'); gr.addColorStop(1, '#fffd'); gx.fillStyle = gr; gx.fillRect(0, 0, 4, 64);
  const glow = new THREE.CanvasTexture(gc), veil = (color: number, tall: number) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: glow, color, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.visible = false; m.frustumCulled = false; globe.add(m); let now = '';
    return { m, set(k: string) {
      m.visible = !!k; if (!k || k === now) return; now = k; const v: number[] = [], uv: number[] = [], h = tall * Math.min(.55, Math.max(.05, extent(k) * .035)), low: number[][] = [], top: number[][] = [];
      for (const r of SHAPE[k]) { low.length = top.length = 0; for (const [a, b] of r) { const y = R + rise(a, b); low.push(at(a, b, y, v3).toArray()); top.push(at(a, b, y + h, v3).toArray()) } r.forEach((_, i) => { const j = (i + 1) % r.length; v.push(...low[i], ...low[j], ...top[j], ...low[i], ...top[j], ...top[i]); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1) }) }
      m.geometry.dispose(); const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.geometry = n } } };
  const chosen = veil(0xffa200, 1), under = veil(0x7ff0ff, .5);

  // ---- pins of the smallest countries, flags, famous places, storms, eagle
  const pins = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat(0xffffff, { roughness: .35 }), TINY.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), one = new THREE.Vector3(); pins.frustumCulled = false; globe.add(pins);
  const pinColor = () => TINY.forEach((k, i) => pins.setColorAt(i, new THREE.Color(!play.has(k) ? 0x9aa5a8 : k in shown ? shown[k] ? TEAM[shown[k] - 1] : 0xffb14a : 0xe8453c)));
  const flagTex = new THREE.Texture(); flagTex.colorSpace = THREE.SRGBColorSpace; const rows = Math.ceil(IDS.length / FLAGS.cols), wave = { value: 0 };
  const fg = new THREE.PlaneGeometry(1, .75, 8, 1).translate(.5, 1.6, 0), cell = new THREE.InstancedBufferAttribute(new Float32Array(IDS.length * 2), 2); fg.setAttribute('cell', cell);
  const fm = new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }); fm.onBeforeCompile = p => { p.uniforms.wave = wave; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell; uniform float wave;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (vec2(cell.x + .02 + uv.x * .96, ${rows}. - 1. - cell.y + .02 + uv.y * .96)) / vec2(${FLAGS.cols}., ${rows}.);`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x * 6. - wave * 5.) * .07 * position.x; transformed.y += sin(position.x * 5. - wave * 4.) * .03 * position.x;') };
  const cloths = new THREE.InstancedMesh(fg, fm, IDS.length), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .035, 2.05, 8).translate(0, 1, 0), mat(0xf4ead6, { roughness: .4 }), IDS.length), planted: string[] = []; for (const o of [cloths, poles]) { o.count = 0; o.frustumCulled = false; globe.add(o) }
  const tall = new Map<string, number>(), sights = new Map<string, { g: THREE.Group; k: number }>(), storms = new Map<string, THREE.Group>();
  const stands = (k: string, now = false) => { if (!hasPlace(k) || sights.has(k)) return; const q = place(k, s.scene, false), [a, b] = spot(k); stand(q, a, b, R + rise(a, b) - .01); q.scale.setScalar(.001); globe.add(q); sights.set(k, { g: q, k: now ? 1 : 0 }) };
  const plant = (k: string, now: boolean) => {
    if (tall.has(k)) return; tall.set(k, now ? 1 : 0); cell.setXY(planted.length, country(k).flag % FLAGS.cols, Math.floor(country(k).flag / FLAGS.cols)); cell.needsUpdate = true; planted.push(k); cloths.count = poles.count = planted.length;
    stands(k, now);
  };
  const drop = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse(q => { const m = q as THREE.Mesh; m.geometry?.dispose(); for (const w of m.material ? [m.material].flat() : []) w.dispose() }) };
  const cloud = (k: string, yes: boolean) => {
    const old = storms.get(k); if (!yes) { if (old) { drop(old); storms.delete(k) } return } if (old) return;
    const c = new THREE.Group(), m = mat(0x7f8ea3, { roughness: 1 }), size = Math.min(.9, Math.max(.13, extent(k) * .038)); for (const [a, h, b, r] of [[0, 0, 0, .55], [.55, -.08, .1, .4], [-.55, -.06, 0, .42], [.2, .2, -.2, .4], [-.2, .12, .25, .38]]) c.add(mesh(new THREE.SphereGeometry(r, 14, 10), m, a, h, b));
    const [a, b] = spot(k); stand(c, a, b, R + rise(a, b) + size * .9 + .1); c.scale.set(size, size * .7, size); globe.add(c); storms.set(k, c);
  };
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .13, .03), mat(0xffffff, { roughness: .5 }), 70), fly = Array.from({ length: 70 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() })); let burst = 9;
  fly.forEach((_, i) => bits.setColorAt(i, new THREE.Color(['#ffb14a', '#d8463c', '#00a0b0', '#ffffff', '#a9c6ff'][i % 5]))); bits.visible = false; bits.frustumCulled = false; s.scene.add(bits);
  const eagle = createEagle(), body = new THREE.Group(); body.add(eagle.root); globe.add(body);

  // ---- names and small flags are written over the picture, always sharp and never one over another
  const over = document.createElement('canvas'), o2 = over.getContext('2d')!; over.style.cssText = 'pointer-events:none;cursor:default'; canvas.after(over);
  const order = [...IDS].sort((a, b) => LAND[b][3] - LAND[a][3]); let flagsImg: HTMLImageElement | null = null, focus = '';
  const write = (w: number, h: number, unit: number, only = '') => {
    const dpr = Math.min(devicePixelRatio, 2); if (over.width !== Math.round(w * dpr) || over.height !== Math.round(h * dpr)) { over.width = Math.round(w * dpr); over.height = Math.round(h * dpr) }
    o2.setTransform(dpr, 0, 0, dpr, 0, 0); o2.clearRect(0, 0, w, h); o2.textAlign = 'center'; o2.textBaseline = 'middle'; o2.lineJoin = 'round';
    const taken: number[][] = [], cam = s.camera.position, near = cam.length(), edge = R / near + .06;
    for (const k of focus ? [focus, ...order] : order) {
      const open = k in shown; if (!open && !names && k !== focus || !play.has(k) && !open) continue; if (only && k !== only) continue;
      const wide = extent(k) * RAD * R / unit, small = LAND[k][3] < .9; if (k !== focus && wide < (small ? .9 : open ? 15 : 24) && !(small && unit < .006)) continue;
      const [a, b] = spot(k); at(a, b, R + rise(a, b), v3).applyMatrix4(globe.matrixWorld); if (v3.dot(cam) / (v3.length() * near) < edge) continue;
      v3.project(s.camera); const px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h; if (px < -40 || px > w + 40 || py < -20 || py > h + 20) continue;
      const size = k === focus ? 20 : Math.min(19, Math.max(phone ? 11.5 : 12.5, wide * .13)), words = country(k).name.split(' '), text: string[] = []; for (const q of words) if (text.length && (text[text.length - 1] + ' ' + q).length < 13) text[text.length - 1] += ' ' + q; else text.push(q);
      o2.font = `700 ${size}px "Montserrat Variable",Arial,sans-serif`; const lw = Math.max(...text.map(q => o2.measureText(q).width)), flag = open && flagsImg && !tall.has(k), full = text.length * size * 1.08 + (flag ? size * 1.5 : 0), model = sights.get(k), top = py + (model ? Math.max(9, model.g.scale.x / unit * .62) : small || tall.has(k) ? 9 : -full / 2), r = [px - lw / 2 - 2, top, px + lw / 2 + 2, top + full];
      if (k !== focus && taken.some(t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) continue; if (k === focus && taken.length) continue; taken.push(r);
      let y = top; if (flag) { const n = country(k).flag, fw = size * 1.8, fh = size * 1.35; o2.fillStyle = '#fff'; o2.fillRect(px - fw / 2 - 1, y - 1, fw + 2, fh + 2); o2.drawImage(flagsImg!, n % FLAGS.cols * FLAGS.w, Math.floor(n / FLAGS.cols) * FLAGS.h, FLAGS.w, FLAGS.h, px - fw / 2, y, fw, fh); y += size * 1.5 }
      o2.lineWidth = size * .28; o2.strokeStyle = '#fffdf2ee'; o2.fillStyle = k === focus ? '#a3201b' : '#13243a'; text.forEach((q, i) => { const yy = y + size * (.54 + i * 1.08); o2.strokeText(q, px, yy); o2.fillText(q, px, yy) });
    }
  };

  // ---- movement: the globe turns under a camera that only comes nearer or goes away
  const calm = s.still, eye = { lon: VIEW[start][0], lat: VIEW[start][1], d: 60 }, want = { ...eye }; let browse = false, seek = 0, free = true, follow = false, zoom = VIEW[start][2], raise = 0, lift = 0, scale = .5, home = play.has('KZ') ? 'KZ' : [...play][0], angle = 0;
  let trip: { a: THREE.Vector3; b: THREE.Vector3; w: number; t: number; time: number; done: () => void } | null = null;
  const far = () => Math.min(R / Math.sin(Math.atan(TAN * Math.min(1, s.camera.aspect))) * 1.06, 50), away = () => R + (far() - R) * zoom;
  const close = (k: string) => { const narrow = Math.min(1, s.camera.aspect), need = Math.max(SPAN[k][0] / Math.min(1.5, s.camera.aspect), SPAN[k][1]) * RAD * R / (2 * TAN * .52); return R + Math.min(far() - R, Math.max(narrow < 1 ? 3.4 : 2.6, need)) };
  const tip = at(...spot(home), 1).clone(), way = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), turn = new THREE.Quaternion();
  const face = (dir: THREE.Vector3, k: number) => { up.copy(body.position).normalize(); way.copy(dir).addScaledVector(up, -dir.dot(up)).normalize().negate(); side.copy(up).cross(way); body.quaternion.slerp(turn.setFromRotationMatrix(m4.makeBasis(side, up, way)), k) };
  body.position.copy(at(...spot(home), R + 1));
  s.start((dt, t) => {
    const unitNow = 2 * (eye.d - R) * TAN / (canvas.clientHeight || 1), w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; wave.value = t;
    scale += (Math.min(.62, Math.max(.04, (eye.d - R) * .0155)) - scale) * Math.min(1, dt * 3); eagle.root.scale.setScalar(scale);
    const hover = R + .12 + scale * 1.6;
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.time); const u = trip.t * trip.t * (3 - 2 * trip.t), sin = Math.sin(trip.w) || 1, go = (q: number, o: THREE.Vector3) => trip!.w < .001 ? o.copy(trip!.b) : o.copy(trip!.a).multiplyScalar(Math.sin((1 - q) * trip!.w) / sin).addScaledVector(trip!.b, Math.sin(q * trip!.w) / sin);
      go(u, body.position).normalize(); tip.copy(body.position); body.position.multiplyScalar(hover + Math.sin(u * Math.PI) * Math.min(1.6, trip.w * 1.5)); const ahead = go(Math.min(1, u + .02), new THREE.Vector3()).sub(go(Math.max(0, u - .02), new THREE.Vector3())); if (ahead.lengthSq() > 1e-9) face(ahead, Math.min(1, dt * 9)); eagle.root.rotation.set(0, 0, Math.sin(t * 2) * .1);
      if (trip.t === 1) { const f = trip.done; trip = null; f() }
    } else {
      // Circles over the country it has reached.
      angle += dt * .8; const [a, b] = spot(home), r = scale * 13, p = at(a, b, 1).clone(), e = new THREE.Vector3(-Math.sin(a * RAD), 0, -Math.cos(a * RAD)), n = e.clone().cross(p).negate(), to = p.clone().multiplyScalar(hover).addScaledVector(e, Math.cos(angle) * r * .55).addScaledVector(n, r * .28 + Math.sin(angle) * r * .3), was = body.position.clone(); body.position.lerp(to, Math.min(1, dt * 2.5)); was.subVectors(body.position, was); if (was.lengthSq() > 1e-10) face(was, Math.min(1, dt * 5)); eagle.root.rotation.set(0, 0, .28);
    }
    eagle.pose(t);
    if (follow) [want.lon, want.lat] = back(tip);
    const k = 1 - Math.exp(-dt * (calm ? 30 : 3.4)); eye.lon = wrap(eye.lon + wrap(want.lon - eye.lon) * k); eye.lat += (want.lat - eye.lat) * k; eye.d += ((free ? away() : want.d) - eye.d) * k; lift += (raise - lift) * k;
    globe.rotation.set(eye.lat * RAD, (-90 - eye.lon) * RAD, 0); globe.updateMatrixWorld(); stars.rotation.y = -eye.lon * RAD * .12;
    s.camera.setViewOffset(w, h, 0, h * lift, w, h); 
    // Near the ground the camera leans, so that flags and towers are seen from the side.
    const g1 = eye.d - R, q1 = Math.min(1, Math.max(0, 1 - (g1 - 2) / 16)), lean = 50 * RAD * q1 * q1 * (3 - 2 * q1); s.camera.position.set(0, -Math.sin(lean) * g1, R + Math.cos(lean) * g1); s.camera.near = Math.max(.1, g1 * .1); s.camera.lookAt(0, 0, R); s.camera.updateMatrixWorld();
    TINY.forEach((id, i) => { const [a, b] = spot(id), r = Math.min(.12, unitNow * (id in shown ? 3.4 : 4.4)); m4.compose(at(a, b, R + rise(a, b) + r * .4, v3), q4.identity(), one.setScalar(r)); pins.setMatrixAt(i, m4) }); pins.instanceMatrix.needsUpdate = true;
    const pole = Math.min(.9, unitNow * (phone ? 19 : 25)); planted.forEach((id, i) => { let q = tall.get(id)!; if (q < 1) tall.set(id, q = Math.min(1, q + dt * 1.6)); const e = 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2, [a, b] = spot(id), off = hasPlace(id) ? unitNow * (phone ? 34 : 46) / R / RAD / Math.cos(b * RAD) : 0; stand(dummy, a - off, b, R + rise(a, b)); dummy.rotateX(lean - 62 * RAD); dummy.scale.setScalar(Math.max(.0001, pole * e)); dummy.updateMatrix(); cloths.setMatrixAt(i, dummy.matrix); poles.setMatrixAt(i, dummy.matrix) }); if (planted.length) cloths.instanceMatrix.needsUpdate = poles.instanceMatrix.needsUpdate = true;
    // While the map is explored, famous places appear near the point one looks at.
    if (browse && (seek -= dt) < 0) { seek = .35; if (eye.d - R < 13) for (const id of play) if (hasPlace(id) && !sights.has(id)) { const [a, b] = spot(id); if (Math.hypot(wrap(a - eye.lon) * Math.cos(b * RAD), b - eye.lat) < 9 + (eye.d - R) * 3) { stands(id); break } } }
    for (const [id, o] of sights) { stand(o.g, ...spot(id), R + rise(...spot(id)) - .01); o.g.rotateX((lean - 50 * RAD) * .8); if (o.g.children.length) o.k = Math.min(1, o.k + dt * 1.6); const e = 1 + 2.7 * (o.k - 1) ** 3 + 1.7 * (o.k - 1) ** 2; o.g.scale.setScalar(Math.max(.0001, e * Math.min(.62, Math.max(.1, Math.min(extent(id) * .06, unitNow * 60))))) }
    for (const c of storms.values()) c.children.forEach((o, i) => { o.position.y += Math.sin(t * 2 + i) * .0015 });
    (chosen.m.material as THREE.MeshBasicMaterial).opacity = .75 + Math.sin(t * 4) * .25;
    if (burst < 2.2) { burst += dt; bits.visible = burst < 2.2; const z = Math.min(1, (eye.d - R) * .08); fly.forEach((f, i) => { f.v.y -= dt * 5 * z; f.p.addScaledVector(f.v, dt); m4.compose(f.p, q4.setFromEuler(new THREE.Euler(t * 5 + i, t * 3 + i, 0)), one.setScalar(z * 1.5)); bits.setMatrixAt(i, m4) }); bits.instanceMatrix.needsUpdate = true }
    s.camera.updateProjectionMatrix(); write(w, h, unitNow);
  });
  // ---- drag to turn, wheel or two fingers to zoom, tap to choose
  const ray = new THREE.Raycaster(), sphere = new THREE.Sphere(new THREE.Vector3(), R + .03), hit = new THREE.Vector3(), touch = new Map<number, P>(); let moved = 0, pinch = 0, last = '';
  const find = (e: { clientX: number; clientY: number }, finger: boolean) => {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), s.camera); if (!ray.ray.intersectSphere(sphere, hit)) return '';
    const [lon, lat] = back(globe.worldToLocal(hit)), unit = 2 * (eye.d - R) * TAN / r.height, reach = (finger ? 20 : 12) * unit / R / RAD, dist = (k: string) => { const [a, b] = spot(k); return Math.hypot(wrap(a - lon) * Math.cos(lat * RAD), b - lat) };
    // Dots of tiny countries first, then the land itself, then islands close to the finger.
    const dot = TINY.filter(k => play.has(k)).map(k => [dist(k), k] as const).sort((a, b) => a[0] - b[0])[0]; if (dot && dot[0] < reach * .8) return dot[1];
    const land = countryAt(lon, lat); if (land) return play.has(land) ? land : '';
    let best = '', d = reach; for (const k of play) { const [a, b] = spot(k); if (Math.abs(b - lat) > 40 && Math.abs(a - lon) > 60) continue; for (let i = 0; i < SHAPE[k].length; i++) { const q = BOX[k][i]; if (lon < q[0] - d * 2 || lon > q[1] + d * 2 || lat < q[2] - d || lat > q[3] + d) continue; for (const [u, v] of SHAPE[k][i]) { const z = Math.hypot((u - lon) * Math.cos(lat * RAD), v - lat); if (z < d) { d = z; best = k } } } } return best;
  };
  const clamp = () => { want.lon = wrap(want.lon); want.lat = Math.min(78, Math.max(-70, want.lat)); zoom = Math.min(1.1, Math.max(.07, zoom)) };
  const down = (e: PointerEvent) => { touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; canvas.setPointerCapture?.(e.pointerId) };
  const move = (e: PointerEvent) => {
    const p = touch.get(e.pointerId);
    if (!p) { if (free && e.pointerType === 'mouse') { const k = find(e, false); if (k !== last) { last = k; under.set(k); on.hover(k) } } return }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY; if (!free) return;
    if (touch.size === 2) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { zoom *= pinch / d; clamp() } pinch = d; return }
    const k = 2 * (eye.d - R) * TAN / canvas.clientHeight / R / RAD; want.lon -= dx * k / Math.max(.35, Math.cos(eye.lat * RAD)); want.lat += dy * k; clamp();
  };
  const up1 = (e: PointerEvent) => { const had = touch.delete(e.pointerId); pinch = 0; if (had && !touch.size && moved < 9 && free && e.type === 'pointerup') { const k = find(e, e.pointerType !== 'mouse'); if (k) on.pick(k) } };
  const wheel = (e: WheelEvent) => { e.preventDefault(); if (free) { zoom *= Math.exp(e.deltaY * .0012); clamp() } };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up1); canvas.addEventListener('pointercancel', up1); canvas.addEventListener('wheel', wheel, { passive: false });

  let alive = true; pinColor();
  void load(FLAGS.src).then(i => { if (!alive) return; flagsImg = i; flagTex.image = i; flagTex.needsUpdate = true }, () => {});
  void load(earth).then(i => { if (alive) { live = i; whole() } }, () => {});
  void load(bumps).then(i => {
    if (!alive) return;
    const w = 720, h = 360, c = canvasOf(w, h), y = c.getContext('2d', { willReadFrequently: true })!; y.drawImage(i, 0, 0, w, h); const d = y.getImageData(0, 0, w, h), q = d.data, m = Float32Array.from({ length: w * h }, (_, n) => q[n * 4] / 255), at2 = (a: number, b: number) => m[Math.min(h - 1, Math.max(0, b)) * w + (a % w + w) % w];
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const v = Math.min(255, Math.max(150, 236 - (at2(a + 1, b) - at2(a - 1, b) + at2(a, b + 1) - at2(a, b - 1)) * 620)), n = (b * w + a) * 4; q[n] = q[n + 1] = q[n + 2] = v; q[n + 3] = 255 }
    y.putImageData(d, 0, 0); pale = c;
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let b = 0; b <= NV; b++) for (let a = 0; a <= NU; a++) { const n = b * (NU + 1) + a, v = at2(Math.round(a / NU * w), Math.round(b / NV * h)); high[n] = Math.max(0, v - .02) ** .9 * HIGH; const f = 1 + high[n] / R; pos.setXYZ(n, flat[n * 3] * f, flat[n * 3 + 1] * f, flat[n * 3 + 2] * f) }
    pos.needsUpdate = true; g.computeVertexNormals();
    // The seam at 180° and the poles keep the normals of a ball.
    const nor = g.attributes.normal as THREE.BufferAttribute; for (let b = 0; b <= NV; b++) for (const a of b < 3 || b > NV - 3 ? Array.from({ length: NU + 1 }, (_, z) => z) : [0, NU]) { const n = b * (NU + 1) + a; v3.fromArray(flat, n * 3).normalize(); nor.setXYZ(n, v3.x, v3.y, v3.z) } nor.needsUpdate = true;
    borders(); whole();
  }, () => {});
  whole(); borders();
  return {
    paint(p: Paint) {
      const fresh = Object.keys(p.open).filter(k => shown[k] !== p.open[k]), all = Object.keys(p.open).length > 60; shown = { ...p.open }; names = p.names;
      if (fresh.length > 8) whole(); else if (fresh.length) { fresh.forEach(country1); wet(); map.needsUpdate = true }
      browse = all && fresh.length > 1 || browse; if (!all || fresh.length === 1) for (const k of fresh) plant(k, fresh.length > 1); pinColor(); if (pins.instanceColor) pins.instanceColor.needsUpdate = true;
    },
    overview() { const back2 = free ? zoom : Math.max(zoom, .3); free = true; follow = false; raise = .02; focus = ''; chosen.set(''); zoom = back2; clamp() },
    go(part: string) { free = true; follow = false; [want.lon, want.lat, zoom] = VIEW[part] },
    fly(k: string, done: () => void) {
      free = false; follow = true; under.set(''); last = ''; on.hover(''); chosen.set(k); focus = '';
      const a = body.position.clone().normalize(), b = at(...spot(k), 1).clone(), w = a.angleTo(b); home = k; want.d = Math.min(far(), Math.max(close(k), R + 5 + w * 9)); trip = { a, b, w, t: 0, time: calm ? .3 : Math.min(3, 1.1 + w * 1.1), done };
    },
    look(k: string, cover = .03) { free = false; follow = false; [want.lon, want.lat] = spot(k); want.d = close(k); raise = cover; chosen.set(k); focus = names || k in shown ? k : '' },
    party(k: string) { const [a, b] = spot(k); globe.updateMatrixWorld(); const p = at(a, b, R + .2, new THREE.Vector3()).applyMatrix4(globe.matrixWorld), z = Math.min(1, (eye.d - R) * .08); burst = 0; for (const f of fly) { f.p.copy(p); const w = Math.random() * 6.3, r = (1 + Math.random() * 2) * z; f.v.set(Math.cos(w) * r, (2 + Math.random() * 3) * z, Math.sin(w) * r) } },
    cloud,
    zoom(k: number) { zoom *= k; clamp() },
    pause(on: boolean) { if (on) s.pause(); else s.resume() },
    dispose() { alive = false; over.remove(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up1); canvas.removeEventListener('pointercancel', up1); canvas.removeEventListener('wheel', wheel); glow.dispose(); flagTex.dispose(); (s.scene.background as THREE.Texture).dispose(); s.dispose() },
  };
}
const dummy = new THREE.Object3D();
