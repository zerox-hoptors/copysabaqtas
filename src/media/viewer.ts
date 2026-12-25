// Shows a model, turns it, and puts it into the room: WebXR on Android, Quick Look on iPhone, a live camera picture elsewhere.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Model, Part } from './models';

const unit: Record<string, () => [THREE.BufferGeometry, number, number, number]> = {
  sphere: () => [new THREE.SphereGeometry(.5, 40, 24), 1, 1, 1], box: () => [new THREE.BoxGeometry(1, 1, 1), 1, 1, 1], cylinder: () => [new THREE.CylinderGeometry(.5, .5, 1, 40), 1, 1, 1], disc: () => [new THREE.CylinderGeometry(.5, .5, 1, 48), 1, 1, 1],
  cone: () => [new THREE.ConeGeometry(.5, 1, 40), 1, 1, 1], pyramid: () => [new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(), 1, 1, 1], torus: () => [new THREE.TorusGeometry(.5, .5, 14, 72), 1, 1, 1], capsule: () => [new THREE.CapsuleGeometry(.25, .5, 10, 24), .5, 1, .5] };
function build(p: Part) {
  const m = new THREE.MeshStandardMaterial({ color: p.color, roughness: .5, metalness: .02, transparent: (p.opacity ?? 1) < 1, opacity: p.opacity ?? 1, depthWrite: (p.opacity ?? 1) > .55 });
  let g: THREE.BufferGeometry, mesh: THREE.Mesh;
  if (p.shape === 'stick') {
    const a = new THREE.Vector3(...p.at), b = new THREE.Vector3(...p.to!), d = b.clone().sub(a);
    mesh = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, Math.max(.001, d.length()), 14), m);
    mesh.position.copy(a.add(b).multiplyScalar(.5)); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return mesh;
  }
  const s = p.size || [1, 1, 1], r = (p.rot || [0, 0, 0]).map(x => x * Math.PI / 180);
  if (p.shape === 'torus') { const t = Math.min(s[2], Math.min(s[0], s[1]) * .9) / 2; g = new THREE.TorusGeometry(Math.max(.01, s[0] / 2 - t), t, 14, 72); mesh = new THREE.Mesh(g, m); mesh.scale.y = s[1] / s[0] }
  else { const [geo, x, y, z] = unit[p.shape](); geo.computeVertexNormals(); mesh = new THREE.Mesh(geo, m); mesh.scale.set(s[0] / x, s[1] / y, s[2] / z) }
  mesh.position.set(...p.at); mesh.rotation.set(r[0], r[1], r[2]);
  return mesh;
}
function tag(text: string) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, font = '600 44px "Golos Text Variable",Arial,sans-serif'; x.font = font;
  const w = Math.ceil(x.measureText(text).width) + 40; c.width = w; c.height = 72;
  x.font = font; x.fillStyle = '#141d4a'; x.beginPath(); x.roundRect(0, 0, w, 72, 16); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 20, 38);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false })); s.renderOrder = 9; s.userData.k = w / 72; return s;
}
export type Viewer = ReturnType<typeof createViewer>;
export function createViewer(canvas: HTMLCanvasElement, model: Model, onPick: (p: Part | null) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .01, 200), holder = new THREE.Group(), body = new THREE.Group(), tags = new THREE.Group();
  const lamp = new THREE.DirectionalLight(0xffffff, 2.4); lamp.position.set(4, 8, 7);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a0a6, 2), lamp, holder); holder.add(body, tags);
  const items = model.parts.map(p => { const mesh = build(p), pivot = new THREE.Group(); pivot.add(mesh); body.add(pivot); const t = p.name ? tag(p.name) : null; if (t) tags.add(t); mesh.userData.part = p; return { p, mesh, pivot, t } });
  const box = new THREE.Box3().setFromObject(body), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), big = Math.max(size.x, size.y, size.z) || 1, k = 6 / big;
  body.position.copy(mid).negate(); tags.position.copy(body.position); holder.scale.setScalar(k);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; controls.autoRotateSpeed = 1.2; controls.minDistance = 3; controls.maxDistance = 40; controls.enablePan = false;
  const fit = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() };
  const flat = size.y < big * .4;
  camera.position.set(0, flat ? 6 : 3.6, (flat ? 7.4 : 12) * Math.max(1, 1.15 / ((canvas.clientWidth || 1) / (canvas.clientHeight || 1))));
  const ro = new ResizeObserver(() => { if (!renderer.xr.isPresenting) fit() }); ro.observe(canvas); fit();
  const v = new THREE.Vector3(), clock = new THREE.Timer();
  renderer.setAnimationLoop(time => {
    clock.update(time); const dt = Math.min(.05, clock.getDelta());
    for (const x of items) {
      if (x.p.orbit) x.pivot.rotation.y -= x.p.orbit * dt;
      if (x.t) { x.mesh.updateWorldMatrix(true, false); x.mesh.getWorldPosition(v); tags.worldToLocal(v); const up = x.p.shape === 'torus' ? 0 : (x.p.size?.[1] || 0) / 2; x.t.position.set(v.x, v.y + up + big * .035, v.z); const h = big * .042; x.t.scale.set(h * x.t.userData.k, h, 1) }
    }
    if (!renderer.xr.isPresenting) controls.update();
    renderer.render(scene, camera);
  });
  const ray = new THREE.Raycaster(); let down = [0, 0];
  const press = (e: PointerEvent) => { down = [e.clientX, e.clientY] }, lift = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
    // A see-through shell should not hide what is inside it.
    const hits = ray.intersectObjects(items.map(x => x.mesh)).map(h => h.object.userData.part as Part), hit = hits.find(p => p.name && (p.opacity ?? 1) > .55) || hits.find(p => p.name) || hits.find(p => p.note);
    onPick(hit || null);
  };
  canvas.addEventListener('pointerdown', press); canvas.addEventListener('pointerup', lift);
  const clean = () => { const g = body.clone(true); g.position.copy(body.position).multiplyScalar(k); g.scale.setScalar(k); const r = new THREE.Group(); r.add(g); r.scale.setScalar(.07); r.updateMatrixWorld(true); return r };
  return {
    labels(on: boolean) { tags.visible = on }, spin(on: boolean) { controls.autoRotate = on },
    async glb() { const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'); return new Blob([await new GLTFExporter().parseAsync(clean(), { binary: true }) as ArrayBuffer], { type: 'model/gltf-binary' }) },
    async usdz() { const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js'); return new Blob([await new USDZExporter().parseAsync(clean()) as unknown as BlobPart], { type: 'model/vnd.usdz+zip' }) },
    async room(overlay: HTMLElement, end: () => void) {
      const xr = navigator.xr!, s = await xr.requestSession('immersive-ar', { optionalFeatures: ['dom-overlay', 'local-floor'], domOverlay: { root: overlay } } as XRSessionInit);
      renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local');
      const old = holder.scale.x, place = () => { const c = renderer.xr.getCamera(), d = new THREE.Vector3(); c.getWorldPosition(v); c.getWorldDirection(d); d.y = 0; d.normalize(); holder.position.copy(v).addScaledVector(d, 1.1); holder.position.y -= .25 };
      s.addEventListener('end', () => { renderer.xr.enabled = false; holder.scale.setScalar(old); holder.position.set(0, 0, 0); fit(); end() });
      s.addEventListener('select', place);
      await renderer.xr.setSession(s); holder.scale.setScalar(k * .09); setTimeout(place, 600);
      return () => s.end();
    },
    dispose() { renderer.setAnimationLoop(null); ro.disconnect(); controls.dispose(); canvas.removeEventListener('pointerdown', press); canvas.removeEventListener('pointerup', lift); scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of m.material ? [m.material].flat() : []) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose() } }); renderer.dispose() },
  };
}
