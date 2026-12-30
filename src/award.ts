// Certificates and letters of merit: one sheet is drawn on a canvas, so that the picture on the screen, the PNG and the PDF are the same.
// Everything happens in the browser; the names of the pupils are not sent anywhere.
export type Look = 'simple' | 'gold' | 'sky' | 'kids';
export type Sheet = { look: Look; tall: boolean; title: string; degree: string; name: string; sub: string; text: string; school: string; who: string; date: string };
const SERIF = '"Lora Variable",Georgia,serif', SHOW = '"Geologica Variable",sans-serif', PLAIN = '"Golos Text Variable",sans-serif';
type C = CanvasRenderingContext2D;
/** Tenths of a millimetre of an A4 sheet. */
export const sizeOf = (tall: boolean): [number, number] => tall ? [2100, 2970] : [2970, 2100];
export const LOOKS: Record<Look, { ink: string; main: string; soft: string; title: string; head: string; name: string; italic?: boolean }> = {
  simple: { ink: '#15151d', main: '#15151d', soft: '#ffd21f', title: '850', head: SHOW, name: SERIF, italic: true },
  gold: { ink: '#3a2c14', main: '#a9771c', soft: '#d9b45b', title: '700', head: SERIF, name: SERIF, italic: true },
  sky: { ink: '#12284f', main: '#1d4fa3', soft: '#f0b429', title: '800', head: SHOW, name: SERIF, italic: true },
  kids: { ink: '#33305c', main: '#e5493a', soft: '#ffb703', title: '900', head: SHOW, name: SHOW },
};
/** One name a line; the numbers of a copied list are dropped. */
export const namesOf = (s: string) => s.split('\n').map(x => x.replace(/^\s*\d+\s*[.)]?\s+|^\s*\d+[.)]/, '').replace(/\s+/g, ' ').trim().slice(0, 80)).filter(Boolean);
/** Puts the place into the text; a text that the teacher has changed by hand keeps its own words. */
export const placed = (s: string, p: string) => s.replace('{p}', p).replace(/(^|\s)I{1,3}(?=\s+(?:орын|место))/, `$1${p}`);
/** The canvas draws only with letters that have already arrived. */
export const fontsReady = (text: string) => Promise.all(['700 40px "Lora Variable"', 'italic 600 40px "Lora Variable"', '800 40px "Geologica Variable"', '500 40px "Golos Text Variable"'].map(f => document.fonts.load(f, text + ' Аәғқңөұүһі Zz 0123'))).then(() => {}, () => {});

/** The ram's horn, the oldest of the Kazakh patterns: two curls on one stem. */
function horn(c: C, x: number, y: number, s: number, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const k of [-1, 1]) { c.save(); c.scale(k, 1); c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(0, -34, 8, -58, 32, -58); c.bezierCurveTo(56, -58, 60, -32, 46, -23); c.bezierCurveTo(35, -16, 22, -25, 28, -36); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(0, -4); c.bezierCurveTo(14, -4, 24, 0, 30, 8); c.stroke(); c.restore() }
  c.beginPath(); c.moveTo(0, -84); c.lineTo(9, -70); c.lineTo(0, -56); c.lineTo(-9, -70); c.fill(); c.restore();
}
/** Repeats a pattern along the four sides so that it meets the corners evenly. */
function around(W: number, H: number, m: number, corner: number, step: number, f: (x: number, y: number, turn: number, i: number) => void) {
  for (const [len, at] of [[W - 2 * corner, (t: number) => [[corner + t, m, Math.PI], [corner + t, H - m, 0]]], [H - 2 * corner, (t: number) => [[m, corner + t, Math.PI / 2], [W - m, corner + t, -Math.PI / 2]]]] as [number, (t: number) => number[][]][]) { const n = Math.max(1, Math.round(len / step)); for (let i = 0; i < n; i++) for (const [x, y, r] of at((i + .5) * len / n)) f(x, y, r, i) }
}
const frame = (c: C, W: number, H: number, m: number, w: number, r = 0) => { c.lineWidth = w; c.beginPath(); c.roundRect(m, m, W - 2 * m, H - 2 * m, r); c.stroke() };
const star = (c: C, x: number, y: number, r: number, n = 5, k = .46, turn = 0) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = turn - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) } c.closePath(); c.fill() };
/** The same scatter every time: a sheet must not change between the screen and the file. */
const dice = (n: number) => () => { n = n * 16807 % 2147483647; return n / 2147483647 };
/** A medal on a ribbon. */
function medal(c: C, x: number, y: number, r: number, a: string, b: string, mark: string) {
  for (const k of [-1, 1]) { c.fillStyle = k < 0 ? '#c42a21' : '#e5352b'; c.beginPath(); c.moveTo(x + k * r * .02, y + r * .5); c.lineTo(x + k * r * .72, y + r * .5); c.lineTo(x + k * r * 1.02, y + r * 1.75); c.lineTo(x + k * r * .62, y + r * 1.55); c.lineTo(x + k * r * .38, y + r * 1.88); c.fill() }
  c.fillStyle = a; star(c, x, y, r * 1.06, 24, .93); c.fillStyle = b; c.beginPath(); c.arc(x, y, r * .78, 0, 7); c.fill();
  c.fillStyle = a; if (mark) { c.font = `800 ${r * .8}px ${SHOW}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mark, x, y + r * .05) } else star(c, x, y + r * .03, r * .5);
}
/** The clock of the site. */
function clock(c: C, x: number, y: number, r: number) {
  c.fillStyle = '#15151d'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .86, 0, 7); c.fill(); c.strokeStyle = '#15151d'; c.lineCap = 'butt';
  for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; c.lineWidth = r * .08; c.beginPath(); c.moveTo(x + r * .78 * Math.sin(t), y - r * .78 * Math.cos(t)); c.lineTo(x + r * .6 * Math.sin(t), y - r * .6 * Math.cos(t)); c.stroke() }
  c.lineWidth = r * .12; for (const [t, l] of [[-.94, .42], [.94, .6]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * l * Math.sin(t), y - r * l * Math.cos(t)); c.stroke() }
  c.strokeStyle = c.fillStyle = '#e5352b'; c.lineWidth = r * .06; c.beginPath(); c.moveTo(x, y - r * .2); c.lineTo(x, y + r * .66); c.stroke(); c.beginPath(); c.arc(x, y, r * .1, 0, 7); c.fill();
}
const back: Record<Look, (c: C, W: number, H: number) => void> = {
  simple(c, W, H) {
    c.fillStyle = '#ffd21f'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(84, 84, W - 168, H - 168, 46); c.fill();
    c.strokeStyle = '#15151d'; frame(c, W, H, 122, 5, 28); const d = 236;
    c.fillStyle = '#fff'; for (const [x, y] of [[122, 122], [W - 122, 122], [122, H - 122], [W - 122, H - 122]]) c.fillRect(x - 105, y - 105, 210, 210);
    c.fillStyle = '#ffd21f'; c.beginPath(); c.rect(0, 0, W, H); c.roundRect(84, 84, W - 168, H - 168, 46); c.fill('evenodd');
    c.strokeStyle = c.fillStyle = '#15151d'; for (const [x, y, r] of [[d, d, 7], [W - d, d, 1], [d, H - d, 5], [W - d, H - d, 3]]) horn(c, x, y, 1.45, r * Math.PI / 4);
  },
  gold(c, W, H) {
    const g = c.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, '#fffefa'); g.addColorStop(1, '#f7ead0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const l = c.createLinearGradient(0, 0, W, H); ['#b98526', '#f2d88b', '#a9771c', '#ecca74', '#96650f'].forEach((x, i) => l.addColorStop(i / 4, x)); c.strokeStyle = l; frame(c, W, H, 80, 26); frame(c, W, H, 116, 5);
    // Fine engraved waves, as on securities.
    c.save(); c.globalAlpha = .3; c.lineWidth = 2; for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { c.beginPath(); for (let x = 150; x <= W - 150; x += 8) { const t = (x - 150) / (W - 300), y = (s < 0 ? 190 : H - 190) + Math.sin(t * Math.PI * 14 + k * .36) * 34 * Math.sin(t * Math.PI); c.lineTo(x, y) } c.stroke() } c.restore();
    c.strokeStyle = c.fillStyle = l; for (const [x, y, r] of [[128, 128, 3], [W - 128, 128, 5], [128, H - 128, 1], [W - 128, H - 128, 7]]) horn(c, x, y, 2.15, r * Math.PI / 4);
  },
  sky(c, W, H) {
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    const wave = (y: number, a: number, col: string, up: boolean, p: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, up ? 0 : H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + Math.sin(x / W * Math.PI * 1.7 + p) * a); c.lineTo(W, up ? 0 : H); c.fill() };
    wave(268, 128, '#dbe8fb', true, .62); wave(235, 120, '#f0b429', true, .75); wave(205, 118, '#1d4fa3', true, .8); wave(H - 240, 108, '#dbe8fb', false, 2.4); wave(H - 205, 100, '#f0b429', false, 2.55); wave(H - 178, 98, '#1d4fa3', false, 2.6);
    const d = dice(11); c.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { c.globalAlpha = .35 + d() * .5; star(c, 80 + d() * (W - 160), 30 + d() * 90, 9 + d() * 15, 4, .3) } c.globalAlpha = 1;
  },
  kids(c, W, H) {
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, H); const col = ['#ff6b5e', '#ffb703', '#3bb273', '#3a86ff', '#9b5de5'], d = dice(7);
    around(W, H, 118, 130, 236, (x, y, r, i) => { c.fillStyle = col[i % 5]; if (i % 3 === 0) star(c, x, y, 58, 5, .5, d()); else if (i % 3 === 1) { c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill() } else { c.save(); c.translate(x, y); c.rotate(r + d()); c.beginPath(); c.roundRect(-46, -14, 92, 28, 14); c.fill(); c.restore() } });
    c.strokeStyle = '#ffb703'; c.setLineDash([34, 26]); c.lineCap = 'round'; frame(c, W, H, 222, 9, 90); c.setLineDash([]);
    for (let i = 0; i < 70; i++) { const x = d() * W, y = d() * H; if (x > 60 && x < W - 60 && y > 60 && y < H - 60 && x > 200 && x < W - 200 && y > 200 && y < H - 200) continue; c.fillStyle = col[i % 5]; c.globalAlpha = .7; c.beginPath(); c.arc(x, y, 6 + d() * 9, 0, 7); c.fill() } c.globalAlpha = 1;
    const cx = W / 2; [col[0], col[1], col[2], col[3]].forEach((x, i) => { c.strokeStyle = x; c.lineWidth = 26; c.beginPath(); c.arc(cx, 480, 214 - i * 26, Math.PI, 0); c.stroke() });
    c.fillStyle = '#fff'; c.strokeStyle = '#cfe0f5'; for (const k of [-1, 1]) { for (const [a, b, r] of [[-40, 6, 40], [0, -14, 52], [44, 6, 38]]) { c.beginPath(); c.arc(cx + k * 178 + a, 478 + b, r, 0, 7); c.lineWidth = 8; c.stroke() } for (const [a, b, r] of [[-40, 6, 40], [0, -14, 52], [44, 6, 38]]) { c.beginPath(); c.arc(cx + k * 178 + a, 478 + b, r, 0, 7); c.fill() } }
  },
};
/** Breaks a text into lines of a given width. */
function wrap(c: C, text: string, w: number) {
  const out: string[] = [];
  for (const p of text.split('\n')) { let l = ''; for (const x of p.split(/\s+/).filter(Boolean)) { if (l && c.measureText(l + ' ' + x).width > w) { out.push(l); l = x } else l = l ? l + ' ' + x : x } out.push(l) }
  while (out.length > 1 && !out[out.length - 1]) out.pop(); return out;
}
/** Draws one line, smaller if it does not fit. */
function line(c: C, s: string, x: number, y: number, w: number, size: number, font: (n: number) => string) { let n = size; c.font = font(n); const m = c.measureText(s).width; if (m > w) { n = n * w / m; c.font = font(n) } c.fillText(s, x, y); return n }
/** Lines of nearly equal length, so that no single word is left at the end. */
function even(c: C, s: string, w: number) { const n = wrap(c, s, w).length; let a = w * .45, b = w; if (n < 2 || s.includes('\n')) return wrap(c, s, w); for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (wrap(c, s, m).length > n) a = m; else b = m } return wrap(c, s, b) }
/** The largest size at which the text keeps to its box. */
function fit(c: C, s: string, w: number, h: number, size: number, font: (n: number) => string, gap = 1.36, least = 30) { let n = size, l: string[] = []; for (;; n -= 2) { c.font = font(n); l = wrap(c, s, w); if (l.length * n * gap <= h && l.every(x => c.measureText(x).width <= w) || n <= least) return { n, l: even(c, s, w) } } }

export function draw(canvas: HTMLCanvasElement, s: Sheet, px: number) {
  const [W, H] = sizeOf(s.tall), k = px / W, c = canvas.getContext('2d')!, L = LOOKS[s.look]; canvas.width = Math.round(px); canvas.height = Math.round(px * H / W);
  c.setTransform(k, 0, 0, k, 0, 0); c.save(); back[s.look](c, W, H); c.restore();
  // The free field inside the ornament.
  const wide = !s.tall, [side, top, low] = { simple: [330, 170, 230], gold: [290, 210, 260], sky: [290, 310, 385], kids: [330, 545, 290] }[s.look], x0 = side, x1 = W - side, y1 = H - low, cx = W / 2, w = x1 - x0, big = wide ? 1 : 1.06, mark = /^I+ /.exec(s.degree)?.[0].trim() || '';
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let y = top;
  if (s.look === 'simple' || s.look === 'gold') { const r = wide ? 118 : 138; medal(c, cx, y + r, r, s.look === 'gold' ? '#c08a24' : '#ffd21f', s.look === 'gold' ? '#fff6dc' : '#15151d', mark); c.textBaseline = 'alphabetic'; y += r * 2.95 }
  if (s.school) { c.fillStyle = L.ink; const f = fit(c, s.school, w * .8, 110, 46 * big, n => `600 ${n}px ${PLAIN}`, 1.24); for (const l of f.l) { y += f.n * 1.24; c.fillText(l, cx, y - f.n * .3) } }
  // The foot: the name of the site in the middle, the date and the teacher beside it.
  c.font = `800 ${54 * big}px ${SHOW}`; const m = c.measureText('Sabaq-Time').width, r = 40 * big, from = cx - (m + r * 2 + 20) / 2, base = y1; clock(c, from + r, base - 19 * big, r); c.fillStyle = L.ink; c.textAlign = 'left'; c.fillText('Sabaq-Time', from + r * 2 + 20, base);
  const beside = wide ? w * .33 : w * .47, up = wide ? base : base - 130; if (s.date) line(c, s.date, x0, up, beside, 44 * big, n => `500 ${n}px ${PLAIN}`); c.textAlign = 'right'; if (s.who) line(c, s.who, x1, up, beside, 44 * big, n => `600 ${n}px ${PLAIN}`);
  const end = (s.date || s.who ? up : base) - 130; c.textAlign = 'center';
  // The middle: its parts are measured first and then spread evenly over the height that is left.
  const parts: { h: number; put: (y: number) => void }[] = [], T = wide ? 232 : 236;
  parts.push({ h: T * .92, put: y => { c.fillStyle = L.main; if ('letterSpacing' in c) c.letterSpacing = L.head === SERIF ? '14px' : '2px'; line(c, s.title.toUpperCase(), cx, y + T * .8, w * .98, T, n => `${L.title} ${n}px ${L.head}`); if ('letterSpacing' in c) c.letterSpacing = '0px' } });
  if (s.degree) parts.push({ h: 100, put: y => { c.font = `700 ${66 * big}px ${L.head}`; const q = c.measureText(s.degree).width / 2 + 56; c.fillStyle = L.soft; c.beginPath(); c.roundRect(cx - q, y - 4, 2 * q, 108, 54); c.fill(); c.fillStyle = '#15151d'; c.fillText(s.degree, cx, y + 74) } });
  const N = 184 * big; parts.push({ h: N * 1.26, put: y => { c.fillStyle = L.ink; line(c, s.name || ' ', cx, y + N * .82, w * .97, N, n => `${L.italic ? 'italic 600' : '750'} ${n}px ${L.name}`); c.strokeStyle = L.soft; c.lineCap = 'round'; c.lineWidth = 9; const u = w * .3; c.beginPath(); c.moveTo(cx - u, y + N * 1.24); c.lineTo(cx + u, y + N * 1.24); c.stroke() } });
  if (s.sub) parts.push({ h: 58, put: y => { c.fillStyle = L.ink; line(c, s.sub, cx, y + 48, w * .9, 52 * big, n => `600 ${n}px ${PLAIN}`) } });
  const taken = parts.reduce((a, p) => a + p.h, 0), t = fit(c, s.text, w * (wide ? .84 : .98), Math.max(120, end - y - taken - parts.length * 34), 88 * big, n => `500 ${n}px ${PLAIN}`, 1.32);
  parts.push({ h: t.l.length * t.n * 1.32, put: y => { c.fillStyle = L.ink; c.font = `500 ${t.n}px ${PLAIN}`; t.l.forEach((l, i) => c.fillText(l, cx, y + t.n * (.95 + i * 1.32))) } });
  const all = parts.reduce((a, p) => a + p.h, 0), gap = Math.max(10, Math.min(wide ? 74 : 110, (end - y - all) / (parts.length + 1))); y += Math.max(0, (end - y - all - gap * (parts.length - 1)) / 2);
  for (const p of parts) { p.put(y); y += p.h + gap }
}

const blob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('Файл жасалмады. Қайталап көріңіз.')), type, q));
export async function png(s: Sheet) { const c = document.createElement('canvas'); draw(c, s, s.tall ? 1754 : 2480); return blob(c, 'image/png') }
/** A PDF of whole-page pictures, one sheet a page. */
export async function pdf(list: Sheet[], tell: (n: number) => void) {
  const c = document.createElement('canvas'), out: BlobPart[] = [], at: number[] = [], text = new TextEncoder(); let n = 0;
  const put = (x: string | Uint8Array<ArrayBuffer>) => { const b = typeof x === 'string' ? text.encode(x) : x; out.push(b as BlobPart); n += b.length }, obj = (i: number, s: string) => { at[i] = n; put(`${i} 0 obj\n${s}\nendobj\n`) };
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${list.length}/Kids[${list.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (const [i, s] of list.entries()) {
    draw(c, s, s.tall ? 1754 : 2480); const jpg = new Uint8Array(await (await blob(c, 'image/jpeg', .92)).arrayBuffer()), [w, h] = s.tall ? [595.28, 841.89] : [841.89, 595.28], id = 3 + i * 3, body = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`;
    obj(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</P ${id + 1} 0 R>>>>/Contents ${id + 2} 0 R>>`);
    at[id + 1] = n; put(`${id + 1} 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`); put(jpg); put('\nendstream\nendobj\n'); obj(id + 2, `<</Length ${body.length}>>stream\n${body}\nendstream`);
    tell(i + 1); await new Promise(r => setTimeout(r));
  }
  const start = n, size = 3 + list.length * 3; put(`xref\n0 ${size}\n0000000000 65535 f \n${at.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${size}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(out, { type: 'application/pdf' });
}
