// Animated lessons and song clips drawn on a canvas, played with sound and recorded to a video file in the browser.
export type Who = 'woman' | 'man';
export type Scene = { title: string; say: string; show: string[]; icons: string[]; photo?: string; lines?: string[]; who?: Who; kind?: 'quiz' | 'right' | 'end'; ask?: string };
export type Reel = { title: string; scenes: Scene[]; pictures: (HTMLImageElement | null)[]; voices: (AudioBuffer | null)[]; song?: AudioBuffer | null; melody?: number[]; tempo?: number };
const W = 1280, H = 720, PAL = [['#1b1b25', '#ffd21f'], ['#0f4c8a', '#ffe07a'], ['#1f6b32', '#ffe08a'], ['#8a3d10', '#ffd98a'], ['#4b2a7b', '#ffd21f']], SHOW = '"Geologica Variable","Arial Black",sans-serif', TEXT = '"Golos Text Variable",Arial,sans-serif';

/** A plucked melody over a bass and a soft beat. */
export async function tune(notes: number[], tempo: number, seconds: number, loud = 1) {
  const rate = 32000, ctx = new OfflineAudioContext(1, Math.ceil(rate * seconds), rate), beat = 60 / tempo / 2, out = ctx.createGain(); out.gain.value = loud; out.gain.setValueAtTime(loud, Math.max(0, seconds - 1.5)); out.gain.linearRampToValueAtTime(0.0001, seconds); out.connect(ctx.destination);
  const pluck = (f: number, t: number, v: number, long: number, type: OscillatorType) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + long * .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + long); o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + long + .02) };
  const noise = ctx.createBuffer(1, rate / 10, rate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  for (let i = 0; i * beat < seconds - .1; i++) {
    const t = i * beat, n = notes[i % notes.length], f = 261.6 * 2 ** (n / 12);
    pluck(f, t, .24, .7, 'sawtooth'); if (i % 2 === 0) pluck(f * 2, t + .01, .06, .4, 'triangle');
    if (i % 4 === 0) { pluck(130.8 * 2 ** ([0, 7, 5, 7][(i >> 3) % 4] / 12) / (i % 8 ? 1 : 2), t, .3, 1.1, 'triangle') }
    if (i % 2) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = noise; g.gain.value = .05; s.connect(g).connect(out); s.start(t) }
  }
  return ctx.startRendering();
}
export async function decode(dataUrl: string) { const ctx = new OfflineAudioContext(1, 1, 44100); return ctx.decodeAudioData(await (await fetch(dataUrl)).arrayBuffer()) }

/** Who speaks: the two presenters take turns unless the scene says otherwise. */
export const whoOf = (scenes: Scene[], i: number): Who => scenes[i].who || (i % 2 ? 'man' : 'woman');
/** Seconds of silence after a question, while the class thinks. */
const THINK = 4, tail = (x: Scene) => x.kind === 'quiz' ? THINK : 0;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length, ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
/** Start and length of every scene in seconds. */
export function timing(r: Reel) {
  if (r.song) { const all = r.scenes.reduce((s, x) => s + (x.lines?.length || 1), 0); let t = 0; return r.scenes.map(x => { const d = r.song!.duration * (x.lines?.length || 1) / all, o = { t, d }; t += d; return o }) }
  let t = 0; return r.scenes.map((x, i) => { const d = r.voices[i] ? r.voices[i]!.duration + 1 + tail(x) : x.lines ? x.lines.length * 2.6 : Math.max(5, words(x.say) * .46 + 1.5) + tail(x), o = { t, d }; t += d; return o });
}
/** Breaks speech into lines that fit under the picture. */
function chunks(s: string) { const out: string[] = []; let c = ''; for (const w of s.split(/\s+/)) { if ((c + ' ' + w).length > 62 || (c.length > 30 && /[.!?]$/.test(c))) { out.push(c); c = w } else c = c ? c + ' ' + w : w } if (c) out.push(c); return out }
function wrap(x: CanvasRenderingContext2D, s: string, w: number, max = 3) { const out: string[] = []; let c = ''; for (const y of s.split(' ')) { if (c && x.measureText(c + ' ' + y).width > w) { out.push(c); c = y } else c = c ? c + ' ' + y : y } out.push(c); return out.slice(0, max) }

/** One of the two presenters: blinks, waves and moves the lips while talking, nods while listening. */
function presenter(x: CanvasRenderingContext2D, t: number, talk: boolean, who: Who, px: number, size: number, face: 1 | -1) {
  const man = who === 'man', coat = man ? '#2f6fd0' : '#e4572e', skin = man ? '#e3ad84' : '#f2c29c', hair = man ? '#1d1512' : '#2f1c14', dark = '#17233b', ell = (cx: number, cy: number, rx: number, ry: number, a = 0, b = 7) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, a, b); x.fill() };
  x.save(); x.translate(px, 566 + Math.sin(t * 2 + (man ? 1.6 : 0)) * 3); x.scale(size * face, size); x.lineCap = 'round';
  x.fillStyle = '#0003'; ell(0, 172, 112, 12);
  x.fillStyle = coat; x.beginPath(); x.moveTo(-98, 172); x.quadraticCurveTo(-95, 24, -32, 12); x.lineTo(32, 12); x.quadraticCurveTo(95, 24, 98, 172); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-24, 11); x.lineTo(0, 62); x.lineTo(24, 11); x.fill();
  if (man) { x.fillStyle = '#ffd21f'; x.beginPath(); x.moveTo(-7, 22); x.lineTo(7, 22); x.lineTo(10, 70); x.lineTo(0, 84); x.lineTo(-10, 70); x.fill() }
  else { x.strokeStyle = '#ffd98a'; x.lineWidth = 5; x.beginPath(); x.moveTo(-50, 40); x.quadraticCurveTo(-30, 90, 0, 92); x.quadraticCurveTo(30, 90, 50, 40); x.stroke() }
  const arm = talk ? 1.15 + Math.sin(t * 3.1) * .25 : .22;
  for (const [side, turn] of [[-1, .16], [1, arm]] as const) { x.save(); x.translate(side * 76, 62); x.rotate(-side * turn); x.strokeStyle = coat; x.lineWidth = 32; x.beginPath(); x.moveTo(0, 0); x.lineTo(side * 8, 74); x.stroke(); x.fillStyle = skin; ell(side * 10, 98, 16, 17); x.restore() }
  x.translate(0, talk ? Math.sin(t * 4) * 2 : Math.max(0, Math.sin(t * 1.7)) * 4); x.rotate(talk ? Math.sin(t * 2.3) * .03 : .05);
  x.fillStyle = skin; x.fillRect(-15, -14, 30, 32); x.fillStyle = hair;
  if (man) ell(0, -74, 52, 52); else { ell(0, -66, 60, 66); x.fillRect(-60, -66, 26, 86); x.fillRect(34, -66, 26, 86); ell(-47, 20, 13, 9); ell(47, 20, 13, 9) }
  x.fillStyle = skin; ell(0, -56, 47, 54); if (man) { ell(-47, -54, 9, 13); ell(47, -54, 9, 13) }
  x.fillStyle = hair; ell(0, man ? -96 : -100, 48, man ? 18 : 21, Math.PI, 0);
  if (man) { x.fillStyle = '#7a1f2b'; x.beginPath(); x.moveTo(-50, -94); x.quadraticCurveTo(-46, -142, 0, -142); x.quadraticCurveTo(46, -142, 50, -94); x.fill(); x.strokeStyle = '#ffd98a'; x.lineWidth = 4; x.beginPath(); for (let k = -40; k <= 40; k += 2) x.lineTo(k, -106 + Math.sin(k / 5) * 5); x.stroke() }
  else { x.fillStyle = '#ffd21f'; ell(-49, -30, 5, 8); ell(49, -30, 5, 8) }
  const blink = (t + (man ? 1.4 : 0)) % 3.7 < .13, look = talk ? 0 : 3; x.fillStyle = dark; for (const e of [-18, 18]) ell(e + look, -58, 5, blink ? 1 : 6.5);
  x.strokeStyle = dark; x.lineWidth = man ? 5 : 3; for (const e of [-18, 18]) { x.beginPath(); x.arc(e, -66 + (talk ? Math.sin(t * 2.7) * 1.5 : 0), 12, Math.PI * 1.2, Math.PI * 1.8); x.stroke() }
  if (talk) { x.fillStyle = '#a32a35'; ell(0, -28, 13, 3 + Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) * 11) } else { x.strokeStyle = '#a32a35'; x.lineWidth = 4; x.beginPath(); x.arc(0, -36, 13, .5, Math.PI - .5); x.stroke() }
  x.restore();
}
/** A strip of ram's horns, the ornament of felt carpets. */
function ornament(x: CanvasRenderingContext2D, y: number, color: string, move: number) {
  x.strokeStyle = color; x.lineWidth = 4; x.lineCap = 'round';
  for (let k = -1; k < 17; k++) { const c = k * 84 + (move % 84); x.beginPath(); x.arc(c - 13, y, 10, .3, Math.PI * 1.75); x.moveTo(c - 6, y - 7); x.quadraticCurveTo(c, y + 2, c, y + 16); x.quadraticCurveTo(c, y + 2, c + 6, y - 7); x.stroke(); x.beginPath(); x.arc(c + 13, y, 10, Math.PI * 1.25, Math.PI * .85); x.stroke() }
}
/** Paper confetti after a right answer. */
function confetti(x: CanvasRenderingContext2D, t: number) {
  const C = ['#ffd21f', '#ff6b5a', '#5ad1a5', '#7db4ff', '#fff'];
  for (let k = 0; k < 70; k++) { const a = (k * 73) % 100 / 100, y = -40 + (t - a * .8) * (190 + (k * 37) % 160); if (y < -30 || y > H) continue; x.save(); x.translate((k * 191) % W + Math.sin(t * 2 + k) * 26, y); x.rotate(t * 3 + k); x.fillStyle = C[k % 5]; x.fillRect(-8, -5, 16, 10); x.restore() }
}
export function draw(x: CanvasRenderingContext2D, r: Reel, times: { t: number; d: number }[], time: number) {
  let i = times.findIndex(o => time < o.t + o.d); if (i < 0) i = times.length - 1;
  const s = r.scenes[i], t = time - times[i].t, d = times[i].d, [bg, gold] = PAL[i % PAL.length], img = s.ask ? null : r.pictures[i], q = t / d;
  x.globalAlpha = 1; x.fillStyle = bg; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.fillStyle = '#ffffff12'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc((k * 330 + time * 14) % 1600 - 160, 110 + k * 130, 110 + k * 24, 0, 7); x.fill() }
  if (s.lines) {
    if (img) { x.globalAlpha = .4; const k = Math.max(W / img.width, H / img.height) * (1 + q * .08); x.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k); x.globalAlpha = 1 }
    s.icons.forEach((e, k) => { x.font = '84px sans-serif'; x.textAlign = 'center'; x.fillText(e, 160 + k * (960 / Math.max(1, s.icons.length - 1)), 170 + Math.sin(time * 3 + k) * 22) });
    const on = Math.min(s.lines.length - 1, Math.floor(q * s.lines.length)); x.textAlign = 'center'; x.fillStyle = gold; x.font = `700 32px ${SHOW}`; x.fillText(s.title, W / 2, 262);
    s.lines.slice(0, 6).forEach((l, k) => { x.font = `${k === on ? 800 : 600} ${k === on ? 46 : 36}px ${SHOW}`; x.fillStyle = k === on ? '#fff' : '#ffffff90'; x.fillText(l, W / 2, 340 + k * 68, W - 100) });
  } else {
    const a = ease(t / .7), who = whoOf(r.scenes, i), wait = tail(s), talk = t > .3 && t < d - .9 - wait, left = (1 - a) * -700;
    // The studio: a floor with an ornament, a big screen on the left and the two presenters in front of it.
    x.fillStyle = '#00000038'; x.fillRect(0, 610, W, 110); ornament(x, 584, gold + '55', time * 6);
    if (s.kind === 'right' || s.kind === 'end') confetti(x, t);
    x.save(); x.beginPath(); x.roundRect(56 + left, 140, 560, 304, 26); x.clip(); x.fillStyle = '#ffffff1f'; x.fillRect(0, 140, 700, 304);
    if (img) { const k = Math.max(560 / img.width, 304 / img.height) * (1.02 + q * .12); x.drawImage(img, 56 + left + (560 - img.width * k) / 2 - q * 14, 140 + (304 - img.height * k) / 2, img.width * k, img.height * k) }
    else if (s.ask) { const size = s.ask.length > 130 ? 26 : s.ask.length > 70 ? 32 : 40; x.font = `750 ${size}px ${TEXT}`; const rows = wrap(x, s.ask, 500, 7); x.fillStyle = '#fff'; x.textAlign = 'center'; rows.forEach((w, k) => x.fillText(w, 336 + left, 292 + size / 3 + (k - (rows.length - 1) / 2) * size * 1.25)) }
    else s.icons.slice(0, 3).forEach((e, k) => { const n = Math.min(3, s.icons.length), z = ease((t - .3 - k * .35) / .5); x.font = `${(n === 1 ? 170 : 126) * z + 1}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(e, 336 + (k - (n - 1) / 2) * 170 + left, 276 + Math.sin(time * 2.4 + k) * 14) });
    x.restore(); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff'; x.font = `800 46px ${SHOW}`; x.globalAlpha = a; x.fillText(s.title, 56, 96, W - 112); x.globalAlpha = 1; x.fillStyle = gold; x.fillRect(56, 114, 180 * a, 7);
    const quiz = s.kind === 'quiz', size = s.show.some(l => l.length > 150) ? 27 : 32, gap = size + 10; let y = 184;
    s.show.forEach((l, k) => {
      const z = ease((t - (d - wait) * (.1 + k * (quiz ? .16 : .24))) / .5), move = (1 - z) * 60; x.globalAlpha = z; x.font = `650 ${size}px ${TEXT}`;
      const rows = wrap(x, l, quiz ? 500 : 520, s.show.length < 2 ? 9 : quiz ? 2 : 3);
      if (quiz || s.show.length > 1) { x.fillStyle = '#ffffff1c'; x.beginPath(); x.roundRect(652 + move, y - size - 4, 572, rows.length * gap + 18, 16); x.fill(); x.fillStyle = quiz ? ['#ff6b5a', '#7db4ff', '#ffd21f', '#5ad1a5'][k % 4] : gold; x.beginPath(); x.roundRect(652 + move, y - size - 4, 8, rows.length * gap + 18, 4); x.fill() }
      x.fillStyle = '#fff'; for (const w of rows) { x.fillText(w, 680 + move, y); y += gap } y += 26; x.globalAlpha = 1;
    });
    // The listener stands a little behind; whoever speaks steps forward.
    const step = ease(t / .5), was = i ? whoOf(r.scenes, i - 1) : who, up = (w: Who) => w === who ? was === who ? 1 : step : was === w ? 1 - step : 0;
    for (const w of (who === 'man' ? ['woman', 'man'] : ['man', 'woman']) as Who[]) presenter(x, time, talk && w === who, w, w === 'woman' ? 196 : 470, .7 + up(w) * .12, w === 'woman' ? 1 : -1);
    const rest = d - t; if (quiz && rest < wait) { const n = Math.max(0, rest) / wait; x.lineWidth = 14; x.strokeStyle = '#ffffff30'; x.beginPath(); x.arc(1150, 560, 46, 0, 7); x.stroke(); x.strokeStyle = gold; x.beginPath(); x.arc(1150, 560, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * n); x.stroke(); x.fillStyle = '#fff'; x.font = `800 44px ${SHOW}`; x.textAlign = 'center'; x.fillText(String(Math.max(1, Math.ceil(rest))), 1150, 576); x.textAlign = 'left' }
    const c = chunks(s.say), sum = c.reduce((n, z) => n + z.length, 0); let p = 0, now = c[c.length - 1] || ''; for (const z of c) { p += z.length; if (t < (d - .9 - wait) * p / sum) { now = z; break } }
    if (t < d - wait) { x.font = `600 31px ${TEXT}`; const w = Math.min(1168, x.measureText(now).width + 48); x.fillStyle = '#10172ae0'; x.beginPath(); x.roundRect((W - w) / 2, 638, w, 60, 14); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(now, W / 2, 679, 1120); x.textAlign = 'left' }
  }
  x.fillStyle = '#ffffff33'; x.fillRect(0, H - 8, W, 8); x.fillStyle = gold; const last = times[times.length - 1]; x.fillRect(0, H - 8, W * Math.min(1, time / (last.t + last.d)), 8);
  // The colour of the next scene comes in as a slanted curtain.
  if (t < .55 && i) { const z = ease(t / .55) * (W + 300); x.fillStyle = PAL[(i - 1) % PAL.length][0]; x.beginPath(); x.moveTo(z, 0); x.lineTo(W, 0); x.lineTo(W, H); x.lineTo(z - 260, H); x.fill(); x.fillStyle = gold; x.beginPath(); x.moveTo(z - 26, 0); x.lineTo(z, 0); x.lineTo(z - 260, H); x.lineTo(z - 286, H); x.fill() }
}
/** What this browser can record, the best for a phone's gallery first. */
export const videoTypes = () => typeof MediaRecorder === 'undefined' ? [] : ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].filter(t => MediaRecorder.isTypeSupported(t));
export const videoType = () => videoTypes()[0] || '';
const within = (p: Promise<unknown> | undefined, ms: number) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(ok => setTimeout(ok, ms))]);
type Play = { from?: number; record?: boolean; music?: boolean; type?: string; live?: () => (AudioBuffer | null)[]; tick: (t: number, all: number) => void; end: (file?: Blob, broken?: boolean) => void };
/** Plays from `from`; with `record` the same picture and sound go into a file. `live` gives voices that become ready while the video is already running. */
export async function play(canvas: HTMLCanvasElement, reel: Reel, o: Play) {
  const r = { ...reel, voices: [...reel.voices] }, x = canvas.getContext('2d')!, ctx = new AudioContext(), bus = ctx.createGain(), stream = o.record ? ctx.createMediaStreamDestination() : null, song = r.scenes.some(s => s.lines), live = !o.record && !r.song;
  let times = timing(r), all = times[times.length - 1].t + times[times.length - 1].d; const from = Math.min(o.from || 0, Math.max(0, all - .1));
  // A phone may keep the sound asleep or be slow with fonts; the picture does not wait for them.
  await within(ctx.resume(), 1500); bus.connect(ctx.destination); if (stream) bus.connect(stream);
  const notes = r.melody || [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2, 0, 0], tempo = r.tempo || 84, back = !r.song && (o.music || song) ? await tune(notes, tempo, song ? all : Math.min(all, 64 * 30 / tempo), song ? 1 : .16).catch(() => null) : null;
  await within(document.fonts?.ready, 1500);
  const heard = ctx.state === 'running', clock = () => heard ? ctx.currentTime : performance.now() / 1000;
  const start = clock() + .15 - from, sound = (b: AudioBuffer | null | undefined, at: number, loop = false) => { if (!b || !heard || (!loop && at + b.duration <= from)) return; const now = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(bus); const late = Math.max(0, now - start - at); s.start(Math.max(now, start + at), loop ? late % b.duration : Math.min(late, b.duration)) };
  sound(back, 0, !song); sound(r.song, 0); if (!live && !r.song) r.voices.forEach((b, i) => sound(b, times[i].t + .4));
  let rec: MediaRecorder | null = null, broken = false, at = -1; const parts: Blob[] = []; let done = false, raf = 0, keep = true;
  const awake = (navigator as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').catch(() => null);
  const finish = () => { if (done) return; done = true; clearInterval(timer); cancelAnimationFrame(raf); void awake?.then(l => l?.release()).catch(() => {}); let shut = false; const close = () => { if (shut) return; shut = true; void ctx.close().catch(() => {}); const file = keep && rec && !broken && parts.length ? new Blob(parts, { type: rec.mimeType.split(';')[0] }) : undefined; o.end(file, keep && Boolean(rec) && !file?.size) }; if (rec && rec.state !== 'inactive') { rec.onstop = close; rec.stop(); setTimeout(close, 5000) } else close() };
  const step = () => {
    if (done) return; const t = Math.max(from, clock() - start);
    if (live) { let k = times.findIndex(z => t < z.t + z.d); if (k < 0) k = times.length; if (k !== at && k < times.length) { at = k; const v = r.voices[k] || o.live?.()[k]; if (v) { r.voices[k] = v; times = timing(r); all = times[times.length - 1].t + times[times.length - 1].d; sound(v, times[k].t + .4) } } }
    if (t >= all) { draw(x, r, times, all - .01); o.tick(all, all); finish(); return } draw(x, r, times, t); o.tick(t, all);
  };
  const loop = () => { step(); if (!done) raf = requestAnimationFrame(loop) }, began = Date.now();
  // Animation frames stop in a hidden tab, so a slow timer keeps the recording going. A recorder that gives nothing is stopped early.
  const timer = setInterval(() => { if (document.hidden) step(); if (rec && !parts.length && Date.now() - began > 8000) { broken = true; finish() } }, 200);
  draw(x, r, times, from);
  if (stream) try { const v = canvas.captureStream(30); rec = new MediaRecorder(new MediaStream([...v.getVideoTracks(), ...stream.stream.getAudioTracks()]), { mimeType: o.type || videoType(), videoBitsPerSecond: 3_500_000 }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data) }; rec.onerror = () => { broken = true; finish() }; rec.start(1000) } catch (e) { done = true; clearInterval(timer); void awake?.then(l => l?.release()).catch(() => {}); void ctx.close().catch(() => {}); throw e }
  loop();
  return (cancel = true) => { keep = !cancel; finish() };
}
