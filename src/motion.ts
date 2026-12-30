// Movement of the whole site: the opening clock, the way a page slides in, and how things come into view.
// Everything runs on the browser's own animations: nothing is hidden if this file fails, and nothing moves for those who asked for calm.

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const OUT = 'cubic-bezier(.16,1,.3,1)';

// ---- From page to page
const HOME: Record<string, string> = { lesson: 'lessons', lab: 'labs', arena: 'games', quest: 'games', live: 'games', letters: 'journal' };
const parts = () => location.hash.replace(/^#\/?/, '').split('/');
/** Pages that take the whole screen, without the menu of the cabinet. */
const WHOLE = ['', 'login', 'register', 'forgot', 'join', 'q', 'arena', 'board', 'pult', 'quest', 'live'];
const views = new Set<(r: string[]) => void>(); let here = parts(), trail = [location.hash], from: DOMRect | null = null, running: Animation | null = null, opened: Promise<unknown> = Promise.resolve();
/** Heavy work (a 3D scene) waits for this, so that it never freezes a movement. */
export const settled = async () => { await opened; while (running) await running.finished.catch(() => {}); await new Promise(r => setTimeout(r, 350)) };
/** Until the element is about to be seen. */
export const nearby = (e: Element) => new Promise<void>(done => { const o = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { o.disconnect(); done() } }, { rootMargin: '300px' }); o.observe(e) });
export const watchRoute = (f: (r: string[]) => void) => { views.add(f); return () => { views.delete(f) } };
addEventListener('click', e => { const a = (e.target as Element).closest?.('a[href^="#/"]'); from = a ? (a.querySelector('img') || a).getBoundingClientRect() : null }, true);
addEventListener('hashchange', () => {
  const was = here, back = trail.length > 1 && trail[trail.length - 2] === location.hash; here = parts();
  if (back) trail.pop(); else trail.push(location.hash);
  const r = from; from = null; views.forEach(f => f(here)); scrollTo(0, 0);
  if (calm() || document.hidden) return;
  // The page changes at once and only slides into place. No pictures of the old page are taken: that is what made phones stutter.
  const deep = HOME[here[0]] === was[0], up = back || HOME[was[0]] === here[0], whole = WHOLE.includes(was[0]) !== WHOLE.includes(here[0]);
  requestAnimationFrame(() => {
    const e = document.querySelector<HTMLElement>(whole ? '#root>*' : 'main.work') || document.querySelector<HTMLElement>('#root>*'); if (!e) return;
    running?.cancel();
    const start = whole ? 'none' : deep ? 'scale(.94)' : up ? 'translateX(-28px)' : was[0] === here[0] ? 'none' : 'translateY(22px)', box = e.getBoundingClientRect();
    if (deep && r) e.style.transformOrigin = `${r.left + r.width / 2 - box.left}px ${r.top + r.height / 2 - box.top}px`;
    const go = running = e.animate([{ opacity: 0, transform: start }, { opacity: 1, transform: 'none' }], { duration: whole ? 320 : 260, easing: OUT });
    go.finished.catch(() => {}).finally(() => { e.style.transformOrigin = ''; if (running === go) running = null });
  });
});

// ---- Coming into view
type Kind = 'flip' | 'pop' | 'rise' | 'turn' | 'grow';
const KINDS: [string, Kind][] = [
  ['.flap ol>li,.grid6 li', 'flip'], ['.dstage>*', 'turn'],
  ['.landing h2,.lead h1,.hello h1,.work h1', 'rise'],
  ['.tools8>li,.courses>li,.subjects li,.shots>a,.modes button,.papers li,.labs li,.labs>a,.grid6>section', 'grow'],
  ['.books>li,.olymp li,.how li,.duo>div,.cards>li,.rows>li,.lessons li,.faq details,.lead p,.lead .row,.hello p,.apply .band>*,.picker,.work>.form,.work .source,.gradebar>*,.tabs>*,.stats>div,.unit,.note,.week>button,.chips>*,.show', 'pop'],
];
const ALL = KINDS.map(k => k[0]).join(), seen = new WeakSet<Element>();
const FRAMES: Record<Kind, [Keyframe[], number, string, number]> = {
  flip: [[{ transform: 'translateY(-14px) scaleY(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340, OUT, 40],
  turn: [[{ transform: 'translateX(12%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340, OUT, 0],
  rise: [[{ transform: 'translateY(.5em)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, OUT, 0],
  grow: [[{ transform: 'translateY(26px) scale(.93)', opacity: 0 }, { transform: 'none', opacity: 1 }], 400, OUT, 30],
  pop: [[{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 320, OUT, 22],
};
let hold = 0, busy = false; const late = new Set<Element>();
const io = new IntersectionObserver(list => {
  const n: Record<string, number> = {}; let all = 0;
  for (const e of list) if (e.isIntersecting) {
    io.unobserve(e.target);
    // A phone moves a dozen things smoothly; the rest are simply there.
    if (++all > 14) continue;
    const kind = KINDS.find(k => e.target.matches(k[0]))?.[1] ?? 'pop', [frames, duration, easing, gap] = FRAMES[kind], i = n[kind] = (n[kind] ?? -1) + 1;
    e.target.animate(frames, { duration, easing, delay: Math.max(0, hold - performance.now()) + Math.min(i, 14) * gap, fill: 'backwards' });
  }
}, { rootMargin: '0px 0px -4% 0px' });
const meet = (e: Element) => { if (!seen.has(e) && !e.closest('.paper,.player,.live,.teach')) { seen.add(e); if (busy) late.add(e); else io.observe(e) } };

// ---- The opening: index.html draws its clock as before, then the clock flies to its place on the page instead of only fading
function opening() {
  const box = document.getElementById('intro'); if (!box) return;
  let born = performance.now() - Number(box.getAnimations()[0]?.currentTime ?? 0); const age = () => performance.now() - born; if (age() > 8300) return;
  root.classList.add('opens'); busy = true; hold = performance.now() + 8000; box.style.animation = 'none';
  let done = () => {}; opened = new Promise<void>(r => { done = r });
  const face = box.querySelector('.face')!, svg = box.querySelector('svg')!, words = box.querySelectorAll('.word,.tagline'); let over = false;
  const goal = () => ['#root .clock', '#root .logo img', '#root .home img'].flatMap(c => [...document.querySelectorAll(c)]).map(c => c.getBoundingClientRect()).find(r => r.width > 0 && r.top < innerHeight);
  /** Some pages, such as the one where pupils enter a code, have no clock to land on. */
  const ready = () => Boolean(goal() || document.querySelector('#root>:not(.spin,[data-static])'));
  const land = () => {
    if (over) return; over = true; hold = performance.now() + 380; busy = false; late.forEach(e => io.observe(e)); late.clear();
    const to = goal(), a = face.getBoundingClientRect(), k = to ? to.width / a.width : .2, x = to ? to.left + to.width / 2 : innerWidth / 2, y = to ? to.top + to.height / 2 : -80, end = { fill: 'both' as const };
    words.forEach(w => w.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 220, ...end }));
    box.animate([{ backgroundColor: '#ffd21f' }, { backgroundColor: '#ffd21f00' }], { duration: 480, delay: 120, easing: 'ease-in', ...end });
    svg.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translate(${x - a.left - a.width / 2}px,${y - a.top - a.height / 2}px) scale(${k})`, opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.6,0,.15,1)', ...end });
    setTimeout(() => root.classList.remove('opens'), 620); setTimeout(() => { box.remove(); done() }, 780);
  };
  // It waits for the page to be drawn, but never longer than eight seconds.
  const wait = () => { if (age() > 8000 || age() > 1950 && ready()) land(); else setTimeout(wait, 60) };
  box.addEventListener('click', land);
  // The drawing stands still while the browser is busy building the page, and goes on smoothly after that.
  const held = box.getAnimations({ subtree: true }), was = age(), begun = performance.now(); held.forEach(a => a.pause()); box.classList.remove('held');
  const begin = () => { if (!ready() && performance.now() - begun < 6000) return void setTimeout(begin, 50); requestAnimationFrame(() => requestAnimationFrame(() => { if (over) return; born = performance.now() - was; hold = performance.now() + Math.max(150, 2100 - was); busy = false; late.forEach(e => io.observe(e)); late.clear(); held.forEach(a => a.play()); wait() })) };
  begin();
}

/** Starts it all; called once before the first render. */
export function startMotion() {
  if (calm()) return;
  root.classList.add('moves'); opening();
  const look = (n: Node) => { if (n instanceof Element) { if (n.matches(ALL)) meet(n); n.querySelectorAll(ALL).forEach(meet) } };
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(look))).observe(document.getElementById('root')!, { childList: true, subtree: true });
  // Pictures lean towards the pointer; a press spreads from the finger.
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => {
    const a = (e.target as Element).closest?.<HTMLElement>('.tools8 a,.courses a,.subjects a,.shots a,.papers a,.modes button,.labs a'); if (!a) return;
    const r = a.getBoundingClientRect(); a.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg'); a.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -14 + 'deg');
  }, { passive: true });
  addEventListener('pointerdown', e => {
    const b = (e.target as Element).closest?.<HTMLElement>('.btn'); if (!b) return;
    const r = b.getBoundingClientRect(); b.style.setProperty('--px', e.clientX - r.left + 'px'); b.style.setProperty('--py', e.clientY - r.top + 'px'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  }, { passive: true });
}
