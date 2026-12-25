// A small plucked melody in dombra style, played by the browser: two strings and a galloping rhythm.
import { sound } from './list';

const BASE = 146.8, TUNE = [0, 0, 5, 7, 5, 0, 3, 5, 7, 7, 10, 12, 10, 7, 5, 3, 0, 0, 5, 7, 10, 7, 5, 7, 3, 5, 3, 0, -2, 0, 0, 0];
export function kui(fast = false) {
  if (typeof AudioContext === 'undefined') return () => {};
  const ctx = new AudioContext(), master = ctx.createGain(), step = fast ? .15 : .21;
  master.gain.value = .5; master.connect(ctx.destination);
  const pluck = (f: number, t: number, v: number) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + .22);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + .42);
    o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + .45);
  };
  let i = 0, next = ctx.currentTime + .1;
  const timer = setInterval(() => {
    master.gain.value = sound.on ? .5 : 0;
    if (ctx.state !== 'running') { next = ctx.currentTime + .1; return }
    while (next < ctx.currentTime + .3) {
      const k = i % 4; // long, short, short: the rhythm of hooves
      if (k !== 1) { pluck(BASE * 2 * 2 ** (TUNE[(i >> 1) % TUNE.length] / 12), next, k ? .09 : .14); pluck(BASE, next + .012, k ? .05 : .09) }
      i++; next += step;
    }
  }, 60);
  return () => { clearInterval(timer); void ctx.close().catch(() => {}) };
}
