// Animated lessons and song clips drawn on a canvas, played with sound and recorded to a video file in the browser.
export type Scene = { title: string; say: string; show: string[]; icons: string[]; photo?: string; lines?: string[] };
export type Reel = { title: string; scenes: Scene[]; pictures: (HTMLImageElement | null)[]; voices: (AudioBuffer | null)[]; song?: AudioBuffer | null; melody?: number[]; tempo?: number };
const W = 1280, H = 720, PAL = [['#2a49b5', '#ffb14a'], ['#0f4c8a', '#ffe07a'], ['#1f6b32', '#ffe08a'], ['#8a3d10', '#ffd98a'], ['#4b2a7b', '#ffb14a']], SHOW = '"Montserrat Variable","Arial Black",sans-serif', TEXT = '"Golos Text Variable",Arial,sans-serif';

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
export function toWav(b: AudioBuffer) {
  const n = b.length, c = b.numberOfChannels, v = new DataView(new ArrayBuffer(44 + n * c * 2)), str = (o: number, s: string) => [...s].forEach((x, i) => v.setUint8(o + i, x.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * c * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, c, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * c * 2, true); v.setUint16(32, c * 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * c * 2, true);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) v.setInt16(44 + (i * c + k) * 2, Math.max(-1, Math.min(1, b.getChannelData(k)[i])) * 32767, true);
  return new Blob([v.buffer], { type: 'audio/wav' });
}
export async function decode(dataUrl: string) { const ctx = new OfflineAudioContext(1, 1, 44100); return ctx.decodeAudioData(await (await fetch(dataUrl)).arrayBuffer()) }

const words = (s: string) => s.split(/\s+/).filter(Boolean).length, ease = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
/** Start and length of every scene in seconds. */
export function timing(r: Reel) {
  if (r.song) { const all = r.scenes.reduce((s, x) => s + (x.lines?.length || 1), 0); let t = 0; return r.scenes.map(x => { const d = r.song!.duration * (x.lines?.length || 1) / all, o = { t, d }; t += d; return o }) }
  let t = 0; return r.scenes.map((x, i) => { const d = r.voices[i] ? r.voices[i]!.duration + 1 : x.lines ? x.lines.length * 2.6 : Math.max(5, words(x.say) * .46 + 1.5), o = { t, d }; t += d; return o });
}
/** Breaks speech into lines that fit under the picture. */
function chunks(s: string) { const out: string[] = []; let c = ''; for (const w of s.split(/\s+/)) { if ((c + ' ' + w).length > 62 || (c.length > 30 && /[.!?]$/.test(c))) { out.push(c); c = w } else c = c ? c + ' ' + w : w } if (c) out.push(c); return out }
function wrap(x: CanvasRenderingContext2D, s: string, w: number, max = 3) { const out: string[] = []; let c = ''; for (const y of s.split(' ')) { if (c && x.measureText(c + ' ' + y).width > w) { out.push(c); c = y } else c = c ? c + ' ' + y : y } out.push(c); return out.slice(0, max) }

/** The presenter: a simple drawn teacher who blinks, waves and moves the lips while talking. */
function teacher(x: CanvasRenderingContext2D, t: number, talk: boolean, accent: string) {
  x.save(); x.translate(1120, 560 + Math.sin(t * 2) * 3);
  x.fillStyle = accent; x.beginPath(); x.moveTo(-95, 170); x.quadraticCurveTo(-92, 22, -30, 12); x.lineTo(30, 12); x.quadraticCurveTo(92, 22, 95, 170); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-20, 12); x.lineTo(0, 48); x.lineTo(20, 12); x.fill();
  const arm = talk ? -1.15 + Math.sin(t * 3.1) * .22 : -.25; x.save(); x.translate(-72, 62); x.rotate(-arm); x.strokeStyle = accent; x.lineWidth = 32; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-14, 74); x.stroke(); x.fillStyle = '#e9b48c'; x.beginPath(); x.arc(-17, 98, 17, 0, 7); x.fill(); x.restore();
  x.fillStyle = '#e9b48c'; x.fillRect(-15, -14, 30, 32); x.fillStyle = '#2a1a14'; x.beginPath(); x.ellipse(0, -66, 60, 66, 0, 0, 7); x.fill(); x.fillRect(-60, -66, 26, 74); x.fillRect(34, -66, 26, 74);
  x.fillStyle = '#f2c29c'; x.beginPath(); x.ellipse(0, -56, 47, 54, 0, 0, 7); x.fill(); x.fillStyle = '#2a1a14'; x.beginPath(); x.ellipse(0, -100, 48, 21, 0, Math.PI, 0); x.fill();
  const blink = t % 3.7 < .13; x.fillStyle = '#17233b'; for (const e of [-18, 18]) { x.beginPath(); x.ellipse(e, -58, 5, blink ? 1 : 6.5, 0, 0, 7); x.fill() }
  x.strokeStyle = '#17233b'; x.lineWidth = 3; for (const e of [-18, 18]) { x.beginPath(); x.arc(e, -66, 11, Math.PI * 1.2, Math.PI * 1.8); x.stroke() }
  x.fillStyle = '#a32a35'; x.beginPath(); const open = talk ? 3 + Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) * 11 : 2; x.ellipse(0, -28, 13, open, 0, 0, 7); x.fill(); x.restore();
}
export function draw(x: CanvasRenderingContext2D, r: Reel, times: { t: number; d: number }[], time: number) {
  let i = times.findIndex(o => time < o.t + o.d); if (i < 0) i = times.length - 1;
  const s = r.scenes[i], t = time - times[i].t, d = times[i].d, [bg, gold] = PAL[i % PAL.length], img = r.pictures[i], q = t / d;
  x.globalAlpha = 1; x.fillStyle = bg; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.fillStyle = '#ffffff12'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc((k * 330 + time * 14) % 1600 - 160, 110 + k * 130, 110 + k * 24, 0, 7); x.fill() }
  if (s.lines) {
    if (img) { x.globalAlpha = .4; const k = Math.max(W / img.width, H / img.height) * (1 + q * .08); x.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k); x.globalAlpha = 1 }
    s.icons.forEach((e, k) => { x.font = '84px sans-serif'; x.textAlign = 'center'; x.fillText(e, 160 + k * (960 / Math.max(1, s.icons.length - 1)), 170 + Math.sin(time * 3 + k) * 22) });
    const on = Math.min(s.lines.length - 1, Math.floor(q * s.lines.length)); x.textAlign = 'center'; x.fillStyle = gold; x.font = `700 32px ${SHOW}`; x.fillText(s.title, W / 2, 262);
    s.lines.slice(0, 6).forEach((l, k) => { x.font = `${k === on ? 800 : 600} ${k === on ? 46 : 36}px ${SHOW}`; x.fillStyle = k === on ? '#fff' : '#ffffff90'; x.fillText(l, W / 2, 340 + k * 68, W - 100) });
  } else {
    const a = ease(t / .7); x.save(); x.beginPath(); x.roundRect(56 - (1 - a) * 700, 150, 600, 400, 26); x.clip(); x.fillStyle = '#ffffff1f'; x.fillRect(0, 150, 700, 400);
    if (img) { const k = Math.max(600 / img.width, 400 / img.height) * (1.02 + q * .12); x.drawImage(img, 56 - (1 - a) * 700 + (600 - img.width * k) / 2 - q * 14, 150 + (400 - img.height * k) / 2, img.width * k, img.height * k) }
    else s.icons.slice(0, 3).forEach((e, k) => { const n = Math.min(3, s.icons.length), z = ease((t - .3 - k * .35) / .5); x.font = `${(n === 1 ? 210 : 140) * z + 1}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(e, 356 + (k - (n - 1) / 2) * 180 - (1 - a) * 700, 350 + Math.sin(time * 2.4 + k) * 20) });
    x.restore(); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff'; x.font = `800 48px ${SHOW}`; x.globalAlpha = a; x.fillText(s.title, 56, 100, W - 112); x.globalAlpha = 1; x.fillStyle = gold; x.fillRect(56, 118, 180 * a, 7);
    let y = 196; s.show.forEach((l, k) => { const z = ease((t - d * (.12 + k * .24)) / .5); x.globalAlpha = z; x.fillStyle = gold; x.beginPath(); x.arc(710 + (1 - z) * 60, y - 10, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `650 32px ${TEXT}`; for (const w of wrap(x, l, 480, s.show.length < 2 ? 8 : 3)) { x.fillText(w, 736 + (1 - z) * 60, y); y += 42 } y += 16; x.globalAlpha = 1 });
    teacher(x, time, t > .3 && t < d - .9, gold);
    const c = chunks(s.say), sum = c.reduce((n, z) => n + z.length, 0); let p = 0, now = c[c.length - 1] || ''; for (const z of c) { p += z.length; if (t < (d - .9) * p / sum) { now = z; break } }
    x.font = `600 31px ${TEXT}`; const w = Math.min(960, x.measureText(now).width + 48); x.fillStyle = '#17233bd0'; x.beginPath(); x.roundRect(56, 594, w, 66, 14); x.fill(); x.fillStyle = '#fff'; x.fillText(now, 80, 638, 912);
  }
  x.fillStyle = '#ffffff33'; x.fillRect(0, H - 8, W, 8); x.fillStyle = gold; const last = times[times.length - 1]; x.fillRect(0, H - 8, W * Math.min(1, time / (last.t + last.d)), 8);
  if (t < .35 && i) { x.fillStyle = PAL[(i - 1) % PAL.length][0]; x.globalAlpha = 1 - t / .35; x.fillRect(0, 0, W, H); x.globalAlpha = 1 }
}
export const videoType = () => typeof MediaRecorder === 'undefined' ? '' : ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
/** Plays from `from`; with `record` the same picture and sound go into a file. */
export async function play(canvas: HTMLCanvasElement, r: Reel, o: { from?: number; record?: boolean; music?: boolean; tick: (t: number, all: number) => void; end: (file?: Blob) => void }) {
  const x = canvas.getContext('2d')!, times = timing(r), last = times[times.length - 1], all = last.t + last.d, from = Math.min(o.from || 0, Math.max(0, all - .1)), ctx = new AudioContext(), bus = ctx.createGain(), stream = o.record ? ctx.createMediaStreamDestination() : null;
  await ctx.resume(); bus.connect(ctx.destination); if (stream) bus.connect(stream);
  const back = !r.song && (o.music || r.scenes.some(s => s.lines)) ? await tune(r.melody || [0, 4, 7, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2, 0, 0], r.tempo || 84, all, r.scenes.some(s => s.lines) ? 1 : .16) : null;
  await document.fonts?.ready;
  const start = ctx.currentTime + .15 - from, sound = (b: AudioBuffer | null | undefined, at: number) => { if (!b || at + b.duration <= from) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(bus); s.start(Math.max(ctx.currentTime, start + at), Math.max(0, from - at)) };
  sound(back, 0); sound(r.song, 0); if (!r.song) r.voices.forEach((b, i) => sound(b, times[i].t + .4));
  let rec: MediaRecorder | null = null; const parts: Blob[] = []; let done = false, raf = 0, keep = true;
  const finish = () => { if (done) return; done = true; clearInterval(timer); cancelAnimationFrame(raf); const close = () => { void ctx.close().catch(() => {}); o.end(keep && rec ? new Blob(parts, { type: rec.mimeType.split(';')[0] }) : undefined) }; if (rec && rec.state !== 'inactive') { rec.onstop = close; rec.stop() } else close() };
  const step = () => { if (done) return; const t = Math.max(from, ctx.currentTime - start); if (t >= all) { draw(x, r, times, all - .01); o.tick(all, all); finish(); return } draw(x, r, times, t); o.tick(t, all) };
  const loop = () => { step(); if (!done) raf = requestAnimationFrame(loop) };
  // Animation frames stop in a hidden tab, so a slow timer keeps the recording going.
  const timer = setInterval(() => { if (document.hidden) step() }, 200);
  draw(x, r, times, from);
  if (stream) { const v = canvas.captureStream(30); rec = new MediaRecorder(new MediaStream([...v.getVideoTracks(), ...stream.stream.getAudioTracks()]), { mimeType: videoType(), videoBitsPerSecond: 3_500_000 }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data) }; rec.start(1000) }
  loop();
  return (cancel = true) => { keep = !cancel; finish() };
}
