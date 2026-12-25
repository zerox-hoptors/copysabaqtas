import * as THREE from 'three';
import { flesh, hair, hairSkin, reach, rig, type Joint, type Lock } from './beast';
import { createPerson } from './person';
import { loft, mat, mesh, shadeBy, stuff, tile } from './stage';

// Same order as BONES in scripts/beasts/horse.py; metres, facing +x.
const J = ([['body', -1, 0, 1.2, 0], ['neck', 0, .42, 1.3, 0], ['neck2', 1, .7, 1.52, 0], ['head', 2, .985, 1.8, 0]] as Joint[]).concat(
  ([['scap', 0, .3, 1.42, .11], ['arm', 4, .57, 1.07, .13], ['fore', 6, .395, .955, .145], ['fcan', 8, .462, .505, .137], ['fpas', 10, .46, .185, .137], ['thigh', 0, -.5, 1.16, .13], ['gask', 14, -.36, .945, .155], ['hcan', 16, -.68, .565, .14], ['hpas', 18, -.648, .185, .14]] as Joint[]).flatMap(([n, p, x, y, z]) => [[n + 'L', p, x, y, z], [n + 'R', p ? p + 1 : 0, x, y, -z]] as Joint[]),
  [['tail1', 0, -.79, 1.29, 0], ['tail2', 22, -.86, 1.1, 0], ['tail3', 23, -.89, .86, 0], ['tail4', 24, -.9, .62, 0], ['grip', 0, .33, 1.72, 0]]);
const at = (n: string) => J.find(j => j[0] === n)!, vec = (a: string, b: string) => [at(b)[2] - at(a)[2], at(b)[3] - at(a)[3]] as const;
const FORE = [vec('foreL', 'fcanL'), vec('fcanL', 'fpasL')] as const, HIND = [vec('gaskL', 'hcanL'), vec('hcanL', 'hpasL')] as const;
const turnAbout = (px: number, py: number, x: number, y: number, a: number) => [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)] as const;
const soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }, lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// Straps of the bridle, the girth and the collar, drawn on the skin of the horse.
const STRAPS = `
  vec3 q = vRest; float az = abs(q.z), leather = 0., studs = 0.;
  #define STRAP(d, w, on) { float e = fwidth(d) + .0006, m = (1. - smoothstep(w - e, w + e, abs(d))) * (on); if (m > leather) { leather = m; studs = abs(d) / w; } }
  if (q.x > .8) {
    float u = (q.x - 1.) * .61 - (q.y - 1.84) * .79, w = (q.x - 1.) * .79 + (q.y - 1.84) * .61;
    STRAP(u - .335, .0125, 1.) STRAP(u - .075 - w * .1, .011, step(1.72, q.y) * step(.95, q.x))
    STRAP((q.y - 1.84 + (q.x - 1.02) * 1.42) * .57, .0105, step(.045, az) * step(u, .47)) STRAP((q.x - .995) * .95 + (q.y - 1.86) * .3, .012, step(1.6, q.y))
  } else {
    STRAP(q.y - 1.13 - (q.x - .42) * .06, .019, step(.2, q.x)) STRAP(q.x - .17 + (q.y - 1.1) * .02, .04, step(q.y, 1.2) * step(.6, q.y) * step(az, .4)) STRAP(q.y - 1.22 + (q.x + .5) * .45, .014, step(q.x, -.3) * step(.9, q.y))
  }
  if (sock > 0.) { float w = q.x < 0. ? 1. - smoothstep(.29, .345, q.y + .012 * sin(q.z * 90. + q.x * 60.)) : 1. - smoothstep(.17, .215, q.y + .01 * sin(q.z * 80.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .75, .68) * (.55 + .5 * skinH), w * step(.074, q.y)); }
  if (leather > .01) { float s = step(.86, fract((q.x + q.z) * 14.)) * step(studs, .45); vec3 c = mix(vec3(.085, .035, .018), vec3(.75, .55, .22), s); diffuseColor.rgb = mix(diffuseColor.rgb, c * (.8 + skinH * .4), leather); skinH += leather * (1.1 - studs * studs * .5 + s * .6); skinR = mix(skinR, mix(.42, .28, s), leather); skinM = s * leather; }`;

/** A horse with a rider. Faces +x, stands on y = 0. `chapan` is the rider's robe. */
export function createHorse(o: { coat: number; mane: number; chapan: number; rider?: boolean; far?: boolean }) {
  const file = (n: string) => o.far ? n + '-far' : n; // a light copy for crowds
  const root = new THREE.Group(), inner = new THREE.Group(), { bones, by, skeleton } = rig(J), bone = skeleton(), lin = (c: number) => new THREE.Color(c);
  root.add(inner); inner.scale.setScalar(1.2); inner.add(bones[0]);
  const base = lin(o.coat), night = lin(o.mane).lerp(lin(0x0d0806), .35), bright = base.getHSL({ h: 0, s: 0, l: 0 }).l > .45, points = bright ? base.clone().multiplyScalar(.55) : lin(0x120b08), pale = base.clone().lerp(lin(0xf2d9b4), .35), white = lin(0xf3ebe0), horn = lin(0x2a211b);
  const socks = o.coat === 0x8a4522 || o.coat === 0x6e6a70 || o.coat === 0xc58a45;
  const coat = stuff('hide', 0xffffff, .42, { roughness: .5, vertexColors: true, turn: 1, bump: .5, paint: { key: 'horse', code: STRAPS, head: 'uniform float sock;', uniforms: { sock: { value: socks ? 1 : 0 } } } });
  const locks = hairSkin(lin(o.mane).multiplyScalar(1.3)), eye = mat(0x0b0503, { roughness: .04 });
  flesh(file('horse'), inner, bone, coat, (dark, light, hoof, ao, c, i, g) => {
    const p = g.attributes.position, x = p.getX(i), y = p.getY(i), z = Math.abs(p.getZ(i));
    c.copy(base).lerp(pale, light * .55).lerp(points, dark * (bright ? .75 : .95));
    if (socks) { const u = (x - 1) * .61 - (y - 1.84) * .79; if (x > 1.02 && u > .02 && u < .5) c.lerp(white, soft(.03, .016, z) * soft(.02, .1, u) * soft(.5, .42, u) * soft(-.06, .0, (x - 1) * .79 + (y - 1.84) * .61)) }
    c.lerp(horn, hoof).multiplyScalar((.32 + .68 * ao) * .92);
  }).then(m => {
    // The mane grows along the crest, wherever the sculpture has it.
    const p = m.geometry.attributes.position, top = new Map<number, number>(), crest = (x: number) => { const k = x / .035 - .5, i = Math.floor(k), a = top.get(i) ?? top.get(i + 1) ?? 1.6, b = top.get(i + 1) ?? a; return a + (b - a) * (k - i) }, list: Lock[] = [], rnd = (i: number) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v) };
    const wide = new Map<number, number>(), cell = (x: number, y: number) => Math.floor(x / .035) * 1000 + Math.floor(y / .035);
    // Points all over the triangles, so that no cell of the neck stays empty.
    const f = m.geometry.index!; for (let t = 0; t < f.count; t += 3) { const a = f.getX(t), b = f.getX(t + 1), c = f.getX(t + 2); if (p.getX(a) < .1) continue; for (let u = 0; u <= 5; u++) for (let v = 0; v <= 5 - u; v++) { const g = u / 5, h = v / 5, e = 1 - g - h, X = p.getX(a) * e + p.getX(b) * g + p.getX(c) * h, Y = p.getY(a) * e + p.getY(b) * g + p.getY(c) * h, Z = Math.abs(p.getZ(a) * e + p.getZ(b) * g + p.getZ(c) * h), k = cell(X, Y), i = Math.floor(X / .035); wide.set(k, Math.max(wide.get(k) ?? 0, Z)); if (Z < .03 && Y < 1.935) top.set(i, Math.max(top.get(i) ?? 0, Y)) } }
    const N = 84;
    for (let i = 0; i < N; i++) { const t = i / (N - 1), x = lerp(.36, .99, t), y = crest(x), s = i % 6 ? 1 : -1; list.push({ at: { x, y: y - .015, z: s * .008 }, out: { x: -.05, y: .5, z: s * .8 }, fall: { x: -.05 + rnd(i + 9) * .1, y: -1, z: s * .1 }, len: (.15 + .14 * Math.sin(.35 + t * 2.6)) * (.85 + rnd(i + 5) * .35), wide: .11, across: { x: .8, y: .6, z: 0 }, tone: .8 + rnd(i + 2) * .25, bones: () => x < .62 ? [0, 1, soft(.2, .5, x)] : x < .9 ? [1, 2, soft(.6, .78, x)] : [2, 3, soft(.88, .98, x)] }) }
    for (let i = 0; i < 9; i++) list.push({ at: { x: 1.0 + rnd(i) * .02, y: 1.905, z: (i - 4) * .011 }, out: { x: 1, y: .25, z: (i - 4) * .06 }, fall: { x: .62, y: -.8, z: (i - 4) * .04 }, len: .2 + rnd(i + 3) * .08, wide: .05, across: { x: 0, y: 0, z: 1 }, tone: .7 + rnd(i) * .4, bones: () => [3, 3, 0] });
    for (let i = 0; i < 44; i++) { const a = rnd(i) * 6.28, r = rnd(i + 40), k = i / 43; list.push({ at: { x: -.745 - k * .07, y: 1.35 - k * .09, z: Math.sin(a) * .022 }, out: { x: -.8, y: .15, z: Math.sin(a) * .5 }, fall: { x: -.1 - r * .1, y: -1, z: Math.sin(a) * .09 }, len: .72 + r * .26, wide: .1, across: { x: Math.cos(a), y: 0, z: Math.sin(a) + .3 }, tone: .8 + rnd(i + 80) * .3, bones: t => t < .3 ? [22, 23, t / .3] : t < .65 ? [23, 24, (t - .3) / .35] : [24, 25, (t - .65) / .35] }) }
    const h = new THREE.SkinnedMesh(hair(list, 7, (x, y, z) => { const w = wide.get(cell(x, y)); return x > .1 && w ? Math.sign(z || 1) * Math.max(Math.abs(z), w + .012 + Math.abs(z) * .05) : z }), locks.m); h.bind(bone, new THREE.Matrix4()); h.frustumCulled = false; h.castShadow = true; inner.add(h);
  });
  for (const s of [1, -1]) by.head.add(mesh(new THREE.SphereGeometry(.0275, 18, 14), eye, 1.113 - .985, 1.738 - 1.8, .0735 * s, false));
  const robe = lin(o.chapan).multiplyScalar(.7);
  if (o.rider !== false) {
    const wood = lin(0x7a3a16), dark = lin(0x2a120a), blanket = robe.clone().lerp(lin(0x5c0f16), .35);
    flesh(file('tack'), inner, bone, stuff('felt', 0xffffff, .34, { roughness: .85, vertexColors: true, bump: 1.2, paint: { key: 'tack', code: `
      vec3 q = vRest; float az = abs(q.z), rug = step(vColor.r + vColor.g + vColor.b, -1.); if (q.y < 1.40 && az > .1) { float cx = max(max(q.x - .25, -.35 - q.x), 0.), cy = max(1.01 - q.y, 0.), d = cy > 0. || cx > 0. ? .05 - length(vec2(cx, cy)) : .05 + min(min(.25 - q.x, q.x + .35), q.y - 1.01);
      float e = fwidth(d), band = smoothstep(.014 - e, .014 + e, d) * (1. - smoothstep(.05 - e, .05 + e, d)), wave = smoothstep(-.15, .15, sin((abs(q.x + .05) > .24 ? q.y : q.x) * 62.)); vec3 gold = vec3(.78, .55, .2); diffuseColor.rgb = mix(diffuseColor.rgb, gold * (.45 + .6 * skinH), band * mix(.35, 1., wave)); skinH += band * wave * .5; }` } }), (rug, _b, k, ao, c) => { c.copy(rug > .5 ? blanket : k > .8 ? robe : k > .3 ? wood : dark).multiplyScalar(.4 + .6 * ao) });
    const steel = mat(0xb9b4a8, { metalness: .9, roughness: .3 }), belt = mat(0x2b120a, { roughness: .5 });
    for (const s of [1, -1]) { const iron = mesh(new THREE.TorusGeometry(.062, .008, 8, 24, 5.0).rotateZ(-.93), steel, .135, .915 - 1.2, .335 * s), step = mesh(new THREE.BoxGeometry(.11, .012, .05), steel, .135, .863 - 1.2, .335 * s); iron.rotation.y = .3 * s; by.body.add(iron, step, mesh(new THREE.BoxGeometry(.026, .22, .008), belt, .11, 1.08 - 1.2, .318 * s)) }
    // Reins: one end follows the hands, the other the bit.
    const rein = new THREE.MeshStandardMaterial({ color: 0x2b120a, roughness: .5 });
    for (const s of [1, -1]) {
      const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(.33, 1.72, .05 * s), new THREE.Vector3(.8, 1.42, .16 * s), new THREE.Vector3(1.262, 1.402, .062 * s)), 16, .0065, 6), n = g.attributes.position.count, bi = new Uint16Array(n * 4), bw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const k = Math.floor(i / 7) / 16; bi[i * 4] = 26; bi[i * 4 + 1] = 3; bw[i * 4] = 1 - k; bw[i * 4 + 1] = k }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(bi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(bw, 4)); const r = new THREE.SkinnedMesh(g, rein); r.bind(bone, new THREE.Matrix4()); r.frustumCulled = false; r.castShadow = true; inner.add(r);
      by.head.add(mesh(new THREE.TorusGeometry(.026, .005, 8, 20), steel, 1.262 - .985, 1.402 - 1.8, .064 * s));
    }
  }
  const man = o.rider === false ? null : createPerson({ chapan: o.chapan, far: o.far });
  if (man) { by.body.add(man.root); man.root.position.set(-.02, 1.585 - 1.2 - .881, 0) }
  const legs = [['L', 1, .52, .75], ['R', 1, .38, .25], ['L', 0, .1, .5], ['R', 0, 0, 0]] as const;
  return {
    root, rider: man, head: by.head,
    /** phase in radians, one turn is one stride; power 0 = standing, 1 = full gallop */
    pose(phase: number, power: number) {
      const cyc = phase / 6.2832, run = soft(.3, .62, power), w = Math.PI * 2, move = Math.min(1, power * 1.15), pitch = (.055 * Math.cos((cyc - .06) * w) - .01) * run * power, lift = (-.045 + .05 * Math.cos((cyc - .86) * w)) * run * power - .012 * power;
      const live = .02 * (1 - power), breath = Math.sin(phase * .35);
      by.body.position.y = 1.2 + lift; by.body.rotation.z = pitch;
      for (const [side, front, gallop, walk] of legs) {
        const u0 = cyc - lerp(walk, gallop, run), u = u0 - Math.floor(u0), duty = lerp(.62, .27, run), A = (front ? .5 : .54) * move * lerp(.75, 1, run), H = (front ? .34 : .24) * move;
        let x: number, y = 0, fold = 0, heel = 0;
        if (u < duty) { const s = u / duty; x = A * (1 - 2 * s); heel = soft(.72, 1, s) } else { const s = (u - duty) / (1 - duty); x = -A + 2 * A * (s - Math.sin(w * s) / w * .75); y = H * Math.sin(Math.PI * s) ** 1.15; fold = Math.sin(Math.PI * Math.pow(s, .72)); heel = 1 - soft(0, .25, s) }
        const k = A ? x / .54 : 0, n = (q: string) => by[q + side];
        // Where the fetlock has to be, seen from the leaning trunk.
        const rest = front ? at('fpasL') : at('hpasL'), gx = rest[2] + x + (front ? .06 : .05) * run * power, gy = rest[3] + y + heel * .05 * move, [tx, ty] = turnAbout(0, 1.2, gx, gy - lift, -pitch), pastern = (-1.25 * fold * (front ? 1 : .8) - heel * .55) * move;
        if (front) {
          const a = .2 * k, b = .22 * k + .34 * fold * move, [sx, sy] = turnAbout(.3, 1.42, .57, 1.07, a), [ex, ey] = turnAbout(.3, 1.42, .395, .955, a), [fx, fy] = turnAbout(sx, sy, ex, ey, b), [p, q] = reach(fx, fy, FORE[0], FORE[1], tx, ty, 1);
          n('scap').rotation.z = a; n('arm').rotation.z = b; n('fore').rotation.z = p - a - b; n('fcan').rotation.z = q - p; n('fpas').rotation.z = pastern - q;
        } else {
          const a = .42 * k + .26 * fold * move, [fx, fy] = turnAbout(-.5, 1.16, -.36, .945, a), [p, q] = reach(fx, fy, HIND[0], HIND[1], tx, ty, -1);
          n('thigh').rotation.z = a; n('gask').rotation.z = p - a; n('hcan').rotation.z = q - p; n('hpas').rotation.z = pastern - q;
        }
      }
      const nod = Math.sin((cyc - .3) * w) * .07 * power;
      by.neck.rotation.z = -.3 * power * run - pitch * .6 + nod + live * breath; by.neck2.rotation.z = -.12 * power * run + nod * .5; by.head.rotation.z = .34 * power * run - nod * .8 + live * 1.5 * breath; by.head.rotation.y = live * 5 * Math.sin(phase * .13);
      const wag = Math.sin(phase * .5) * (.06 + .16 * (1 - power)), wave = Math.sin(phase) * .1 * power;
      by.tail1.rotation.set(wag, 0, -.5 * power + wave); by.tail2.rotation.set(wag, 0, .02 * power + wave); by.tail3.rotation.set(wag * 1.3, 0, .2 * power - wave); by.tail4.rotation.set(wag * 1.3, 0, .18 * power - wave);
      locks.wind.value.set(phase, .12 + power * 1.25);
      if (man) { man.ride(phase, power * run); const h = man.by.handL; h.updateWorldMatrix(true, false); by.body.worldToLocal(by.grip.position.setFromMatrixPosition(h.matrixWorld)); by.grip.position.z = 0 }
    },
  };
}
export type Horse = ReturnType<typeof createHorse>;

type Quill = { x: number; z: number; y?: number; len: number; wide: number; turn: number; lift?: number; color: THREE.ColorRepresentation };
/** Feathers joined into one shape. Each lies flat, its tip points to `turn` (0 is backwards, +z) and bends a little. */
function quills(list: Quill[]) {
  const pos: number[] = [], uv: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], c = new THREE.Color(), N = 5;
  for (const f of list) {
    const s = Math.sin(f.turn), k = Math.cos(f.turn), at = pos.length / 3; c.set(f.color);
    for (let i = 0; i <= N; i++) for (const e of [-1, 0, 1]) {
      const t = i / N, l = t * f.len, w = e * f.wide / 2;
      pos.push(f.x + s * l + k * w, (f.y ?? 0) + (e ? 0 : .012) + (f.lift ?? .06) * t * t * f.len, f.z + k * l - s * w); uv.push((e + 1) / 2, 1 - t); c.toArray(col, col.length); nor.push(e * .35 * k, .94, -e * .35 * s);
      if (i < N && e < 1) { const a = at + i * 3 + e + 1; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
// Small feathers of the body: rows of rounded tips that overlap like tiles, long and golden on the neck.
const plumage = (row: string, a: string, neck: string, under: string, bare = true) => `
  vec3 q = vRest; float beak = ${bare ? 'vColor.r' : '0.'}, skinY = ${bare ? 'vColor.g' : '0.'}, claw = ${bare ? 'vColor.b' : '0.'}, neck = ${neck}, under = ${under}, row = ${row}, a = ${a}, tall = 0., tone = 0.;
  for (int i = 1; i >= 0; i--) { float r = floor(row) - float(i), u = a + mod(r, 2.) * .5, c = floor(u), f = abs(u - c - .5) * 2., id = fract(sin(c * 12.9 + r * 78.2) * 43758.5), t = row - r - .12 * id, tip = 1.75 - f * f * mix(.75, 1.25, neck);
    if (t < tip) { float barb = .5 + .5 * sin((t * 9. + f * 7.) * 3. + id * 6.); tall = 1. - t * .42 + .14 * barb * (1. - smoothstep(.2, .7, fwidth(t * 27.)));  tone = smoothstep(.25, 0., tip - t) * .75 + id * .5; break; } }
  vec3 dark = mix(vec3(.075, .036, .018), vec3(.055, .027, .014), under), warm = mix(vec3(.20, .098, .042), vec3(.13, .062, .028), under), gold = vec3(.52, .27, .085), c = mix(mix(dark, warm, clamp(tone, 0., 1.)), mix(vec3(.24, .105, .036), gold, clamp(tone * 1.1, 0., 1.)), neck * (1. - under * .55));
  c *= .5 + .62 * tall; float bare = max(beak, max(skinY, claw)); c = mix(c, vec3(.78, .47, .05), skinY); c = mix(c, mix(vec3(.24, .25, .28), vec3(.018, .018, .022), smoothstep(.93, 1.02, q.x)), beak); c = mix(c, vec3(.02, .017, .017), claw);
  diffuseColor.rgb = c; skinH = mix(tall * 2.4, bare * .2 + skinY * .5 * sin(q.x * 900.) * step(q.x, .2) * .2, step(.4, bare)); skinR = mix(.72, .3, bare);`;
/** Golden eagle flying towards -z. The body is sculpted, every feather of the wings and the tail is a separate one. */
export function createEagle() {
  const ring = 'atan(q.z, q.y - .01 * q.x) * mix(3.4, 5.6, neck)', root = new THREE.Group(), torso = new THREE.Group(), eye = mat(0xc06a08, { roughness: .08 }), black = mat(0x050302, { roughness: .04 });
  const arms = stuff('plume', 0xffffff, .5, { bump: 1.1, paint: { key: 'plumage2', code: plumage('q.z / .055 + 40.', 'q.x * 15.', '.22', 'smoothstep(.0, -.03, q.y) * .7', false) } }), body = stuff('plume', 0xffffff, .5, { vertexColors: true, bump: 1.1, paint: { key: 'plumage', code: plumage('-q.x / .085 + 40.', ring, 'smoothstep(.34, .66, q.x + q.y * .4)', 'smoothstep(.04, -.12, q.y)') } });
  const feather = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .45, vertexColors: true, roughness: .62, visible: false }), pic = tile('quill', true), use = (t: THREE.Texture) => { feather.map = t; feather.visible = true; feather.needsUpdate = true };
  pic.on.value ? use(pic.tex.value) : pic.ready.push(use);
  torso.rotation.y = Math.PI / 2; root.add(torso); // the sculpture faces +x; turn it to -z
  void flesh('eagle', torso, null, body, (a, b, c, _ao, out) => { out.r = a; out.g = b; out.b = c });
  for (const s of [1, -1]) { const e = mesh(new THREE.SphereGeometry(.024, 16, 12), eye, .858, .147, .062 * s, false), p = mesh(new THREE.SphereGeometry(.0135, 12, 10), black, .864, .147, .0755 * s, false); torso.add(e, p) }
  const lay = (list: Quill[]) => { const m = new THREE.Mesh(quills(list), feather); m.castShadow = m.receiveShadow = true; return m }, rnd = (i: number) => { const v = Math.sin(i * 91.3 + 4.1) * 43758.5; return v - Math.floor(v) };
  const DARK = new THREE.Color(0x4b2f1d), MID = new THREE.Color(0x7d5333), TAN = new THREE.Color(0xb98a56), tint = (k: number) => k < .5 ? DARK.clone().lerp(MID, k * 2) : MID.clone().lerp(TAN, k * 2 - 1);
  // Tail: twelve broad feathers in a fan, small ones over their roots
  root.add(lay([...Array.from({ length: 12 }, (_, i) => { const a = (i - 5.5) / 5.5; return { x: a * .09, z: .52, y: .0 - Math.abs(a) * .05 + (i % 2) * .010, len: 1.0 - a * a * .13, wide: .235, turn: a * .40, lift: -.03, color: tint(.28 + rnd(i) * .16) } }), ...Array.from({ length: 20 }, (_, i) => { const k = Math.floor(i / 7), a = (i % 7 - 3) / 3; return { x: a * (.11 - k * .01), z: .52 - k * .16, y: .045 + k * .012 - Math.abs(a) * .04, len: .40, wide: .15, turn: a * .3, lift: -.06, color: tint(.45 + rnd(i + 40) * .3) } })]));
  const wings = [1, -1].map(s => {
    const inner = new THREE.Group(), outer = new THREE.Group();
    inner.position.set(.13 * s, .06, -.1); outer.position.x = 1.15 * s;
    const row = (n: number, from: number, to: number, f: (u: number, i: number) => Partial<Quill>): Quill[] => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return { x: from + (to - from) * u, z: -.3, len: .8, wide: .26, turn: 0, color: DARK, ...f(u, i) } });
    // Covers: many rows, the nearer to the front edge the smaller; colour runs from dark through tan to brown again.
    const covers = (k: number, n: number, to: number, z: (u: number) => number, turn: (u: number) => number, len: number, light: number) => row(n, 0, to, (u, i) => ({ z: z(u) - k * .068, y: .022 + k * .013 + (i % 2) * .005, len: len * (.92 + rnd(i + k * 31) * .16), wide: .30 * len + .02, turn: turn(u) + (rnd(i * 3 + k) - .5) * .07, lift: .01, color: tint(light + (rnd(i * 7 + k * 13) - .5) * .28) }));
    const armZ = (u: number) => -.15 - u * .09, handT = (u: number) => .10 + u * 1.12;
    const arm = lay([
      ...row(16, .0, 1.2, (u, i) => ({ z: -.10 - u * .07, y: (i % 2) * .008, len: .70 + u * .12, wide: .215, turn: .02 + u * .10, lift: .02, color: tint(.22 + rnd(i) * .14) })),
      ...covers(0, 18, 1.2, armZ, u => .03 + u * .08, .47, .42), ...covers(1, 20, 1.2, armZ, u => .03 + u * .08, .36, .78), ...covers(2, 24, 1.2, armZ, u => .03 + u * .08, .26, .85), ...covers(3, 28, 1.2, armZ, () => .05, .20, .62), ...covers(4, 32, 1.2, armZ, () => .05, .17, .48),
    ]), hand = lay([
      ...row(10, 0, .60, (u, i) => ({ z: -.24 - u * .07, y: (i % 2) * .008 + u * .02, len: .86 + Math.sin(u * 2.6) * .52, wide: .20, turn: .12 + u * 1.30, lift: .10, color: tint(.14 + rnd(i + 5) * .1) })),
      ...covers(0, 12, .60, u => -.27 - u * .05, handT, .50, .30), ...covers(1, 13, .60, u => -.27 - u * .03, handT, .36, .42), ...covers(2, 14, .58, u => -.27 + u * .02, handT, .25, .55), ...covers(3, 15, .54, u => -.27 + u * .06, handT, .18, .45),
    ]);
    // The bone in front, thick near the body.
    const bone = (pts: [number, number, number, number][]) => mesh(loft(pts, 16).rotateX(-Math.PI / 2), arms);
    arm.add(bone([[-.08, .22, .13, .085], [.35, .35, .09, .05], [.8, .45, .07, .036], [1.2, .44, .056, .03]])); hand.add(bone([[-.02, .44, .056, .03], [.3, .42, .044, .024], [.66, .3, .016, .012]]));
    const below = (list: Quill[]) => list.map(q => ({ ...q, y: -.012 - (q.y ?? 0) * .5, lift: -.01, color: tint(.30 + rnd(q.x * 99) * .3) }));
    arm.add(lay(below([...covers(1, 16, 1.2, armZ, u => .03 + u * .08, .42, 0), ...covers(2, 20, 1.2, armZ, u => .03 + u * .08, .3, 0), ...covers(3, 22, 1.2, armZ, () => .05, .22, 0)]))); hand.add(lay(below([...covers(1, 11, .60, u => -.27 - u * .03, handT, .40, 0), ...covers(2, 12, .58, u => -.27 + u * .02, handT, .26, 0)])));
    for (const m of [arm, hand]) m.scale.x = s;
    inner.add(arm, outer); outer.add(hand); root.add(inner);
    return { inner, outer, s };
  });
  return {
    root,
    pose(t: number) {
      const f = Math.sin(t * 4.2) * (.35 + .3 * Math.max(0, Math.sin(t * .7)));
      for (const w of wings) { w.inner.rotation.z = w.s * (f * .75 + .12); w.outer.rotation.z = w.s * (Math.sin(t * 4.2 - .7) * .34 + .03) }
    },
  };
}
