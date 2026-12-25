// Shared 3D world: renderer, morning sky, steppe, mountains and yurts.
import * as THREE from 'three';
import { TEX } from '../tex';

export const COLORS = { madder: 0x2a49b5, saffron: 0xffb14a, grass: 0x8dbb4e, far: 0x5fa6b8 };
export const mat = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const r = new THREE.Mesh(g, m);
  r.position.set(x, y, z);
  r.castShadow = shadow;
  return r;
}
// ---------- Textures ----------
export type Tile = 'bark' | 'bone' | 'brick' | 'cloth' | 'cloud' | 'felt' | 'grass' | 'hair' | 'hide' | 'leaf' | 'leather' | 'metal' | 'moon' | 'orna' | 'paper' | 'planks' | 'plume' | 'quill' | 'scales' | 'soil' | 'stone' | 'water' | 'wood';
const photos = new Map<string, HTMLImageElement>();
type Held = { tex: { value: THREE.Texture }; on: { value: number }; ready: ((t: THREE.Texture) => void)[] };
/** Every stage has its own copies, so that closing a game frees them. */
type Pool = { held: Map<string, Held>; redraw: () => void; plain: boolean };
let pool: Pool = { held: new Map(), redraw: () => {}, plain: false };
/** Own pictures for a scene that is not a stage; the result frees them. */
export function openPool(redraw: () => void) { const mine: Pool = pool = { held: new Map(), redraw, plain: false }; return () => mine.held.forEach(h => h.tex.value.dispose()) }
export function tile(kind: Tile, color = false) {
  const key = kind + color, mine = pool, had = mine.held.get(key);
  if (had) return had;
  const t = new THREE.Texture(), h: Held = { tex: { value: t }, on: { value: 0 }, ready: [] };
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = kind === 'grass' || kind === 'soil' ? 4 : 1; if (color) t.colorSpace = THREE.SRGBColorSpace;
  mine.held.set(key, h);
  let img = photos.get(kind);
  if (!img) { img = new Image(); img.src = TEX[kind]; photos.set(kind, img) }
  const go = () => { t.image = img; t.needsUpdate = true; h.on.value = mine.plain ? 0 : 1; h.ready.forEach(f => f(t)); mine.redraw() };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  return h;
}
/** Something is still loading for this stage: call the result when it has come, and a still picture is drawn again. */
export function onRedraw() { const mine = pool; return () => mine.redraw() }
type Look = THREE.MeshStandardMaterialParameters & {
  /** Depth of the relief, 1 by default. */ bump?: number;
  /** Turns the pattern by a quarter: 1. */ turn?: 0 | 1;
  /** The pattern stays in place while the mesh follows the camera. */ world?: boolean;
  /** Colour of a Kazakh ornament laid over the surface, and its size. */ orna?: THREE.ColorRepresentation; ornaSize?: number;
  /** GLSL that colours the surface by `vRest`, the place on the resting body; it may set diffuseColor, skinH, skinR (roughness) and skinM (metal). */ paint?: { key: string; code: string; uniforms?: Record<string, { value: unknown }>; head?: string };
};
/** A textured material. The pattern is projected from three sides, so any shape can wear it; `size` is the width of one tile. */
export function stuff(kind: Tile, color: THREE.ColorRepresentation, size = 1, look: Look = {}) {
  const { bump = 1, turn = 0, world, orna, ornaSize = 1, paint, ...o } = look, m = mat(color, o), a = tile(kind), b = orna === undefined ? null : tile('orna');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { skin: a.tex, skinOn: a.on, skinK: { value: 1 / size }, skinB: { value: bump }, skinT: { value: turn } }, b && { orna: b.tex, ornaOn: b.on, ornaC: { value: new THREE.Color(orna) }, ornaK: { value: 1 / ornaSize } }, paint?.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vSkinP, vSkinN; ${paint ? 'varying vec3 vRest;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      ${world ? 'vSkinP = (modelMatrix * vec4(position, 1.)).xyz;' : 'vSkinP = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));'} vSkinN = normal; ${paint ? 'vRest = position;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vSkinP, vSkinN; uniform sampler2D skin; uniform float skinOn, skinK, skinB, skinT; ${b ? 'uniform sampler2D orna; uniform float ornaOn, ornaK; uniform vec3 ornaC;' : ''} float skinH, skinR, skinM, skinF = 0.; ${paint ? 'varying vec3 vRest;' + (paint.head ?? '') : ''}
      // Reads only the sides that are really seen, so most points cost one look at the picture.
      vec4 wrap3(sampler2D t, vec3 p, vec3 w, float turn) {
        vec2 a = p.zy, b = p.xz, c = p.xy; if (turn > .5) { a = a.yx; b = b.yx; c = c.yx; }
        vec3 dx = dFdx(p), dy = dFdy(p); vec4 o = vec4(0.);
        vec2 ax = dx.zy, ay = dy.zy, bx = dx.xz, by = dy.xz, cx = dx.xy, cy = dy.xy; if (turn > .5) { ax = ax.yx; ay = ay.yx; bx = bx.yx; by = by.yx; cx = cx.yx; cy = cy.yx; }
        if (w.x > 0.) o += textureGrad(t, a, ax, ay) * w.x; if (w.y > 0.) o += textureGrad(t, b, bx, by) * w.y; if (w.z > 0.) o += textureGrad(t, c, cx, cy) * w.z; return o; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      skinH = 0.; if (skinOn > .5) {
      ${world ? 'skinH = mix(texture2D(skin, vSkinP.xz * skinK).g, texture2D(skin, vSkinP.zx * skinK * .17).g, .45);' : `vec3 skinW = pow(abs(normalize(vSkinN)), vec3(6.)); skinW = max(skinW / max(skinW.x, max(skinW.y, skinW.z)) - .12, 0.); skinW /= skinW.x + skinW.y + skinW.z;
      skinH = wrap3(skin, vSkinP * skinK, skinW, skinT).g;`}
      diffuseColor.rgb *= skinH * 1.32;
      ${b ? 'float ornaA = wrap3(orna, vSkinP * ornaK, skinW, 0.).a * ornaOn; diffuseColor.rgb = mix(diffuseColor.rgb, ornaC * skinH * 1.25, ornaA); skinH += ornaA * .35;' : ''} }`)
      .replace('#include <color_fragment>', '#include <color_fragment>' + (paint ? '\nskinR = roughness; skinM = metalness; {' + paint.code + '}' : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (paint ? '\nroughnessFactor = skinR;' : '')).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + (paint ? '\nmetalnessFactor = skinM;' : ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (skinOn > .5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
        float fine = 1. - smoothstep(.7, 2.2, length(fwidth(vSkinP)) * skinK * 300.); normal = normalize(abs(det) * normal - .05 * skinB * fine * sign(det) * (dFdx(skinH) * r1 + dFdy(skinH) * r2)${paint ? ' - .05 * sign(det) * (dFdx(skinF) * r1 + dFdy(skinF) * r2)' : ''}); }`);
  };
  m.customProgramCacheKey = () => 'stuff' + !!world + !!b + (paint?.key ?? '');
  return m;
}
/** Colours the corners of a shape by their place: darker back, paler belly, black muzzle… */
export function shadeBy(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.ColorRepresentation | THREE.Color) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) k.set(f(p.getX(i), p.getY(i), p.getZ(i))).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Smooth body part: ellipses [x, y, radius in plane, radius along z] joined along a path. */
export function loft(points: [number, number, number, number][], radial = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], 0)));
  const steps = points.length * 4, pos: number[] = [], idx: number[] = [], n = points.length - 1;
  const at = (k: number, t: number) => { const f = t * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, s = u * u * (3 - 2 * u); return points[i][k] * (1 - s) + points[i + 1][k] * s };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPoint(t), d = curve.getTangent(t), a = at(2, t), b = at(3, t);
    for (let j = 0; j < radial; j++) {
      const w = j / radial * Math.PI * 2, c = Math.cos(w) * a;
      pos.push(p.x - d.y * c, p.y + d.x * c, Math.sin(w) * b);
      if (i < steps) { const A = i * radial + j, B = i * radial + (j + 1) % radial; idx.push(A, B, A + radial, B, B + radial, A + radial) }
    }
  }
  for (const [ring, flip] of [[0, true], [steps, false]] as const) {
    const p = curve.getPoint(ring / steps), c = pos.length / 3;
    pos.push(p.x, p.y, 0);
    for (let j = 0; j < radial; j++) { const A = ring * radial + j, B = ring * radial + (j + 1) % radial; idx.push(c, ...(flip ? [B, A] : [A, B])) }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A bunch of bent blades, dark at the root. */
function tuft() {
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [], way: number[] = [];
  for (let b = 0; b < 11; b++) {
    const r = (k: number) => { const v = Math.sin(b * 91.7 + k * 37.3) * 4375.85; return v - Math.floor(v) }, a = b * 2.4 + r(1), h = .22 + r(2) * .4, lean = .12 + r(3) * .5, w = .009 + r(4) * .008, x0 = Math.cos(a) * r(5) * .12, z0 = Math.sin(a) * r(5) * .12, at = pos.length / 3, dry = r(6);
    for (let i = 0; i < 4; i++) for (const s of i < 3 ? [-1, 1] : [0]) { const t = i / 3, d = lean * h * t * t * 1.6; pos.push(x0 + Math.cos(a) * d - Math.sin(a) * w * s * (1 - t * .5), h * t * (1 - lean * t * .35), z0 + Math.sin(a) * d + Math.cos(a) * w * s * (1 - t * .5)); nor.push(Math.cos(a) * .35, .9, Math.sin(a) * .35); way.push(t * t); const k = .28 + .72 * t; col.push(k * (.62 + dry * .5), k * (.78 + dry * .16), k * (.36 + dry * .2)) }
    idx.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4, at + 3, at + 5, at + 4, at + 4, at + 5, at + 6);
  }
  const g = new THREE.BufferGeometry(), f = (k: string, v: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); f('position', pos, 3); f('normal', nor, 3); f('color', col, 3); f('sway', way, 1); g.setIndex(idx); return g;
}
const NATURE = import.meta.glob<string>('../assets/nature/*.webp', { eager: true, import: 'default', query: '?url' });
/** A photo or render of nature, given to `use` when it has come. */
export function nature(name: string, use: (t: THREE.Texture, i: HTMLImageElement) => void) {
  const key = 'n-' + name, done = onRedraw(); let i = photos.get(key);
  if (!i) { i = new Image(); i.src = NATURE[`../assets/nature/${name}.webp`]; photos.set(key, i) }
  const img = i, go = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; use(t, img); done() };
  img.complete && img.naturalWidth ? go() : img.addEventListener('load', go, { once: true });
}
/** The sun of the photo stands behind the camera, where the light of the scene comes from. */
const SUN = 2.29;
function sky(scene: THREE.Scene) {
  const m = new THREE.MeshBasicMaterial({ color: 0xa9cbe8, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }), o = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 20, 0, Math.PI * 2, 0, Math.PI * .5), m);
  o.rotation.y = SUN; o.renderOrder = -3;
  nature('sky', (t, img) => {
    t.wrapS = THREE.RepeatWrapping; m.map = t; m.color.set(0xffffff); m.needsUpdate = true;
    // The same sky over a green steppe lights every surface.
    const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 512; c.height = 256; x.drawImage(img, 0, 0, 512, 128); x.drawImage(img, 0, 0, 1, 1, 0, 128, 512, 128); const g = x.createLinearGradient(0, 124, 0, 256); g.addColorStop(0, '#b4c19c'); g.addColorStop(.25, '#a2ac72'); g.addColorStop(1, '#8b9456'); x.fillStyle = g; x.fillRect(0, 126, 512, 130);
    const e = new THREE.CanvasTexture(c); e.colorSpace = THREE.SRGBColorSpace; e.mapping = THREE.EquirectangularReflectionMapping; if (!scene.userData.plain) scene.environment = e; scene.userData.env = e;
  });
  return o;
}
/** Mountains all around, rendered by scripts/nature/range.py from the same sun. */
function range() {
  const R = 360, low = Math.tan(-1 * Math.PI / 180) * R, high = Math.tan(17 * Math.PI / 180) * R, m = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false, visible: false });
  nature('range', t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.repeat.x = -1; m.map = t; m.visible = true; m.needsUpdate = true });
  const o = new THREE.Mesh(new THREE.CylinderGeometry(R, R, high - low, 96, 1, true).translate(0, (high + low) / 2, 0), m); o.rotation.y = Math.PI; o.renderOrder = -2;
  return o;
}
/** Water that mirrors the sky: small waves bend the light, `time.value` moves them. */
export function sea(color: THREE.ColorRepresentation = 0x0f4a55) {
  const time = { value: 0 }, m = new THREE.MeshStandardMaterial({ color, roughness: .07, metalness: .0, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => {
    s.uniforms.seaT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSea;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vSea; uniform float seaT; float sh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      vec3 sn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.), d = 30. * f * f * (f - 1.) * (f - 1.); float a = sh(i), b = sh(i + vec2(1, 0)), c = sh(i + vec2(0, 1)), e = sh(i + 1.), k = a - b - c + e; return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, d * (vec2(b - a, c - a) + k * u.yx)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 g = vec2(0.), p = vSea * .55; float a = 1., d = length(vViewPosition); for (int i = 0; i < 5; i++) { float k = exp2(float(i)) * .55; g += a * sn(p + seaT * vec2(.35 + .13 * float(i), .22 - .19 * float(i))).yz * (1. - smoothstep(.25, .9, k * d * .0045)); p = mat2(.8, .6, -.6, .8) * p * 1.93; a *= .62; }
        normal = normalize(normal + (viewMatrix * vec4(-g.x, 0., -g.y, 0.)).xyz * .13); }`);
  };
  m.customProgramCacheKey = () => 'sea';
  return { m, time };
}
/** Real blades from above, mixed at two sizes so that no pattern shows. */
export function meadow(still = false, tint: THREE.ColorRepresentation = 0xffffff) {
  const m = new THREE.MeshStandardMaterial({ color: COLORS.grass, roughness: 1, envMapIntensity: .7 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = ' + (still ? 'position.xz * length(modelMatrix[0].xyz);' : '(modelMatrix * vec4(position, 1.)).xz;'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vLand; float lh(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float ln(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + 1.), f.x), f.y); }`).replace('#include <map_fragment>', `
      #ifdef USE_MAP
        float far = smoothstep(14., 70., length(vViewPosition)), wide = ln(vLand * .05) * .6 + ln(vLand * .17) * .4; vec3 near = texture2D(map, vLand * .42).rgb, big = texture2D(map, mat2(.8, .6, -.6, .8) * vLand * .115).rgb;
        vec3 land = mix(near, big, .35 + far * .5); land = mix(land, texture2D(map, vLand * .115, 6.).rgb, far * .75); land = mix(land, vec3(dot(land, vec3(.33))) * vec3(1.32, 1.12, .55), smoothstep(.42, .75, wide) * .7); diffuseColor.rgb = land * (.86 + .4 * wide);
      #endif`);
  };
  m.customProgramCacheKey = () => 'meadow' + still;
  nature('grass', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; m.map = t; m.color.set(tint); m.needsUpdate = true });
  return m;
}
export function yurt(scale = 1) {
  const g = new THREE.Group(), felt = stuff('felt', 0xfff6e2, .9, { bump: 1.6 }), band = stuff('felt', 0xb3202c, .8, { orna: 0xffd98a, ornaSize: .74 }), wood = stuff('wood', 0xa8481f, .7), rope = stuff('hair', 0xd9b98a, .5, { turn: 1 });
  // Felt hangs in soft folds between the poles.
  const skin = (pts: [number, number][], fold: number, y: number) => { const l = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(14), 96), p = l.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), h = p.getY(i), k = 1 + fold * (Math.abs(Math.sin(a * 12)) - .6) + fold * .5 * Math.sin(a * 31 + h * 4) * Math.sin(h * 5 + a * 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } l.computeVertexNormals(); return mesh(l, felt, 0, y) };
  g.add(skin([[2.66, 0], [2.64, .5], [2.61, 1.2], [2.58, 1.95]], .006, 0), mesh(new THREE.CylinderGeometry(2.635, 2.665, .62, 72, 1, true), band, 0, 1.55), skin([[2.74, -.06], [2.62, .1], [2.2, .42], [1.62, .82], [1.02, 1.14], [.5, 1.36]], .010, 1.88));
  g.add(mesh(new THREE.TorusGeometry(2.66, .05, 6, 40).rotateX(Math.PI / 2), rope, 0, 1.2), mesh(new THREE.TorusGeometry(2.66, .05, 6, 40).rotateX(Math.PI / 2), rope, 0, 1.92), mesh(new THREE.TorusGeometry(2.6, .05, 6, 40).rotateX(Math.PI / 2), rope, 0, .35));
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, r = mesh(new THREE.BoxGeometry(.09, .03, 2.2), i % 3 ? rope : band, Math.sin(a) * 1.62, 2.58, Math.cos(a) * 1.62); r.rotation.set(.58, a, 0, 'YXZ'); g.add(r) }
  g.add(mesh(new THREE.TorusGeometry(.52, .09, 8, 24).rotateX(Math.PI / 2), wood, 0, 3.24));
  for (const a of [0, 1, 2]) { const b = mesh(new THREE.TorusGeometry(.5, .035, 6, 16, Math.PI), wood, 0, 3.22); b.rotation.y = a * Math.PI / 3; b.scale.y = .5; g.add(b) }
  g.add(mesh(new THREE.BoxGeometry(1.1, 1.62, .16), wood, 0, .82, 2.56), mesh(new THREE.BoxGeometry(.8, 1.36, .2), stuff('wood', 0xd98a3d, .8, { orna: 0x8f1f2b, ornaSize: .72 }), 0, .78, 2.57));
  g.scale.setScalar(scale);
  return g;
}

export type Stage = ReturnType<typeof createStage>;
export function createStage(canvas: HTMLCanvasElement, o: { fov?: number; lift?: boolean; bare?: boolean } = {}) {
  const mine: Pool = pool = { held: new Map(), redraw: () => {}, plain: false };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(o.fov ?? 45, 1, .1, 900);
  scene.fog = new THREE.Fog(0x93a08c, 60, 330);
  const back = new THREE.Group(); // follows the camera, so it never runs out
  back.add(sky(scene), range());
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), meadow());
  ground.receiveShadow = true;
  back.add(ground);
  const dome = new THREE.HemisphereLight(0xdcecff, 0x6f7a3c, 1.7); dome.visible = !!o.bare; scene.environmentIntensity = 1.15; scene.userData.plain = !!o.bare; // `bare`: maps need no light from the sky photo
  scene.add(back, dome);
  const key = new THREE.DirectionalLight(0xfff0d8, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 2.2;
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 22, bottom: -16, near: 1, far: 90 });
  scene.add(key, key.target);

  // Grass tufts wrap around the camera along x.
  const wind = { value: 0 }, blade = mat(0xffffff, { roughness: .7, vertexColors: true, side: THREE.DoubleSide });
  blade.onBeforeCompile = p => { p.uniforms.wind = wind; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway; uniform float wind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 rootAt = instanceMatrix[3].xyz; transformed.xz += sway * vec2(.05 + .06 * sin(wind * 1.7 + rootAt.x * .35 + rootAt.z * .2), .04 * sin(wind * 2.3 + rootAt.z * .6));') }; blade.customProgramCacheKey = () => 'blade';
  const tufts = new THREE.InstancedMesh(tuft(), blade, 3600); tufts.receiveShadow = true;
  const seeds = Array.from({ length: tufts.count }, () => [Math.random() * 150, -55 + Math.random() ** .7 * 72, .45 + Math.random() * .75, Math.random() * .5 - .25]);
  const tint = [0x7d8f3a, 0x9a9d4a, 0xb7a95e, 0x6f8a36].map(c => new THREE.Color(c));
  seeds.forEach((_, i) => tufts.setColorAt(i, tint[i % 4]));
  tufts.frustumCulled = false;
  scene.add(tufts);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let clear: (x: number, z: number) => boolean = () => false;
  const placeGrass = (cx: number) => {
    seeds.forEach(([x, z, s, r], i) => {
      const X = cx - 75 + ((x - cx) % 150 + 150) % 150;
      const k = clear(X, z) ? 0 : s;
      m4.compose(new THREE.Vector3(X, 0, z), q.setFromEuler(e.set(r, 0, r)), new THREE.Vector3(k, k, k));
      tufts.setMatrixAt(i, m4);
    });
    tufts.instanceMatrix.needsUpdate = true;
  };

  // Weak computers get a simpler picture instead of a stuttering one.
  let detail = Math.min(devicePixelRatio, 2), slow = 0, seen = 0, level = 0;
  const lighten = (gap: number) => {
    if (gap > 1500 || document.hidden || level > 3) return; // the tab was hidden
    seen++; if (gap > 34) slow++; if (gap > 100) slow += 2;
    if (seen < 24 && slow < 18) return; // a very slow computer does not wait long
    if (slow > 12) {
      level++;
      if (level === 1) detail = Math.min(detail, 1);
      if (level === 2) { key.castShadow = false; tufts.count = 900 }
      if (level === 3) { detail = .7; mine.plain = scene.userData.plain = true; scene.environment = null; dome.visible = true; for (const [k, h] of mine.held) if (!k.endsWith('true')) h.on.value = 0 }
      if (level > 3) { tufts.visible = false; detail = .5 }
      size();
    }
    seen = slow = 0;
  };
  let raf = 0, last = 0, time = 0, grassAt = NaN;
  let tick: (dt: number, t: number) => void = () => {};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(detail);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Games keep their action above the answer buttons.
    if (o.lift) camera.setViewOffset(w, h, 0, h * (w < 700 ? .12 : .1), w, h);
    camera.updateProjectionMatrix();
  };
  const frame = (now: number) => {
    if (raf && last) lighten(now - last);
    const dt = Math.min(o.bare ? .3 : .05, (now - last) / 1000 || 0);
    last = now; time += dt; wind.value = time;
    tick(dt, time);
    const cx = camera.position.x;
    back.position.x = cx;
    key.target.position.set(cx, 0, 0);
    key.position.set(cx + 16, 26, 14);
    if (Math.abs(cx - grassAt) > 4 || Number.isNaN(grassAt)) placeGrass(grassAt = cx);
    renderer.render(scene, camera);
  };
  const loop = (now: number) => { raf = requestAnimationFrame(loop); frame(now) };
  const ro = new ResizeObserver(() => { size(); if (!raf) frame(last) });
  ro.observe(canvas);
  size();
  return {
    renderer, scene, camera, back, ground, still,
    clearGrass(f: typeof clear) { clear = f; grassAt = NaN },
    start(f: typeof tick) { tick = f; if (!raf) raf = requestAnimationFrame(loop) },
    /** One picture instead of a running loop, for people who prefer reduced motion. */
    once(f: typeof tick) { tick = f; frame(last + 16); mine.redraw = () => { if (!raf) frame(last + 1) } },
    pause() { cancelAnimationFrame(raf); raf = 0 },
    resume() { if (!raf) raf = requestAnimationFrame(loop) },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of m.material ? [m.material].flat() : []) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose() }
      });
      for (const h of mine.held.values()) h.tex.value.dispose();
      (scene.userData.env as THREE.Texture | undefined)?.dispose();
      mine.redraw = () => {};
      renderer.dispose();
    },
  };
}
/** Letter sign used on targets. */
export function sign(text: string, color: string, size = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = color; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill();
  x.lineWidth = 12; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#fff'; x.font = '800 150px "Montserrat Variable",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 138);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}
