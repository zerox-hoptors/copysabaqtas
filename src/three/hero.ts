import { createHorse } from './animals';
import { createStage, yurt } from './stage';

export function heroScene(canvas: HTMLCanvasElement) {
  const s = createStage(canvas, { fov: 34 });
  const looks = [[0x8a4522, 0x1f1210, 0x1d6fa5, 0, 1.2], [0xe9dcc6, 0xb99f80, 0xb3202c, -4.6, -2.6], [0x3a221a, 0x140c0a, 0x1f7a5a, 3.9, -4.4], [0xb5743a, 0xf0dcb4, 0x5b3a8c, -9.4, -.2]];
  const horses = looks.map(([coat, mane, chapan, x, z], i) => { const h = createHorse({ coat, mane, chapan }); h.root.position.set(x, 0, z); s.scene.add(h.root); return { h, x, i } });
  const camp = [[-14, -26, .95], [-6, -34, 1.05], [19, -30, 1]].map(([x, z, k]) => { const y = yurt(k); y.position.set(x, 0, z); y.rotation.y = .4; s.scene.add(y); return { y, x } });
  let travel = 0;
  const tick = (dt: number, t: number) => {
    travel += dt * 9;
    const wide = Math.min(1, s.camera.aspect / 1.7), k = 1 - wide;
    // On wide screens the riders keep to the right, under the title on phones.
    s.camera.position.set(travel - 2.4 * wide + 1 * k, 2.1, 15.5 + 8 * k);
    s.camera.lookAt(travel - 2.4 * wide + 1 * k, 3.5 + 1.6 * k, 0);
    for (const { h, x, i } of horses) { h.root.position.x = travel + x + 1.4 + Math.sin(t * .35 + i * 2) * .8; h.pose(t * 9.5 + i * 1.3 + 1, 1) }
    for (const c of camp) c.y.position.x = travel + ((c.x - travel * .35 + 45) % 90 + 90) % 90 - 45;
  };
  if (s.still) s.once(tick); else s.start(tick);
  const io = new IntersectionObserver(([e]) => { if (!s.still) e.isIntersecting ? s.resume() : s.pause() });
  io.observe(canvas);
  return () => { io.disconnect(); s.dispose() };
}
