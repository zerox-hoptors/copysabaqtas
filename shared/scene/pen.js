// A small pen for our own drawings. Every drawing lives on a sheet of 560 × 560 and is plain SVG text, so the site, the board and PowerPoint share it.
export const B = '#2F7DF6', O = '#F4622E', G = '#1FA463', Y = '#FFC43D', V = '#7A5AF0', K = '#161B26', S = '#8791A3', L = '#D5DBE6', P = '#F2F4F9', W = '#FFFFFF', R = '#E0403A', N = '#A9713F', SKY = '#CFE8FC', SEA = '#4AA8E8';
export const safe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const line = (c, w, more = '') => `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more}`;
export const rect = (x, y, w, h, f, r = 0, st = '', sw = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${st ? ' ' + line(st, sw) : ''}/>`;
export const circ = (x, y, r, f, st = '', sw = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${st ? ' ' + line(st, sw) : ''}/>`;
export const oval = (x, y, a, b, f, st = '', sw = 5, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${st ? ' ' + line(st, sw) : ''}${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;
export const path = (d, f = 'none', st = '', sw = 6, dash = '') => `<path d="${d}" fill="${f}"${st ? ' ' + line(st, sw, dash ? ` stroke-dasharray="${dash}"` : '') : ''}/>`;
export const seg = (a, b, c, d, st = K, sw = 6, dash = '') => path(`M${a} ${b}L${c} ${d}`, 'none', st, sw, dash);
/** Turns the words of a drawing into the language of the slides. */
export const words = { say: s => s };
const ink = (x, y, s, z = 26, f = K, at = 'middle', w = 700) => `<text x="${x}" y="${y}" font-size="${z}" font-weight="${w}" fill="${f}" text-anchor="${at}">${safe(s)}</text>`;
/** Longer words get smaller letters, so that they stay inside the drawing. */
export const text = (x, y, s, z = 26, ...how) => { const t = words.say(String(s)); return ink(x, y, t, t.length > String(s).length ? Math.max(z * .6, Math.round(z * String(s).length / t.length)) : z, ...how) };
export const turn = (deg, x, y, body) => `<g transform="rotate(${deg} ${x} ${y})">${body}</g>`;
export const move = (x, y, k, body) => `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
/** An arrow from one point to another, with a name beside its end. */
export function arrow(a, b, c, d, st = O, sw = 8, name = '', nx = 0, ny = 0) {
  const len = Math.hypot(c - a, d - b) || 1, u = (c - a) / len, v = (d - b) / len, h = sw * 2.6, q = sw * 1.5, n = Math.round;
  return seg(a, b, n(c - u * h * .8), n(d - v * h * .8), st, sw) + `<path d="M${n(c)} ${n(d)}L${n(c - u * h - v * q)} ${n(d - v * h + u * q)}L${n(c - u * h + v * q)} ${n(d - v * h - u * q)}Z" fill="${st}"/>` + (name ? text(c + nx, d + ny, name, 30, st) : '');
}
export const grid = (step = 56, c = '#E3E8F1') => { let s = rect(0, 0, 560, 560, P); for (let i = step / 2; i < 560; i += step) s += `<path d="M${i} 0V560M0 ${i}H560" stroke="${c}" stroke-width="2"/>`; return s };
export const plain = (c = P) => rect(0, 0, 560, 560, c);
export const land = (y = 430, c = '#8CCB7B', sky = SKY) => plain(sky) + rect(0, y, 560, 560 - y, c);
export const night = () => { let s = plain('#0F1B3D'); for (let i = 0; i < 42; i++) s += circ(i * 137 % 555 + 3, i * 211 % 550 + 5, i % 5 ? 1.6 : 3, '#fff'); return s };
export const plate = (x, y, w, s, z = 28, f = W, ink = K) => rect(x - w / 2, y - z * .95, w, z * 1.9, f, 14) + text(x, y + z * .35, s, z, ink);
export const cloud = (x, y, k = 1, c = W) => move(x, y, k, circ(0, 0, 26, c) + circ(32, -14, 34, c) + circ(70, 0, 26, c) + rect(0, 0, 70, 26, c));
export const sun = (x, y, r = 40) => { let s = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += seg(Math.round(x + Math.cos(a) * r * 1.35), Math.round(y + Math.sin(a) * r * 1.35), Math.round(x + Math.cos(a) * r * 1.7), Math.round(y + Math.sin(a) * r * 1.7), Y, r / 6) } return s + circ(x, y, r, Y) };
export const car = (x, y, c = O, k = 1) => move(x, y, k, path('M0 42V26q0-10 12-12l14-3 18-22q4-5 12-5h38q8 0 13 6l17 20 16 4q10 2 10 12v16z', c) + path('M40 8l12-15h18V8zM78 8V-7h14l13 15z', '#D6ECFF') + circ(34, 42, 14, K) + circ(34, 42, 6, L) + circ(114, 42, 14, K) + circ(114, 42, 6, L));
export const tree = (x, y, k = 1) => move(x, y, k, rect(-8, -50, 16, 52, N) + circ(0, -84, 42, '#3FA45B') + circ(-26, -62, 28, '#4DB56A') + circ(26, -62, 28, '#358F4E'));
export const man = (x, y, c = B, k = 1) => move(x, y, k, circ(0, -96, 24, '#F2C39B') + path('M-24-98a24 24 0 0 1 48 0q-24-12-48 0z', K) + path('M-34 0v-36q0-30 34-30t34 30V0z', c));
/** Breaks a text into rows of about n letters. */
export function rows(s, n) { const out = ['']; for (const w of String(s).split(/\s+/)) { const last = out[out.length - 1]; if (last && (last + ' ' + w).length > n) out.push(w); else out[out.length - 1] = last ? last + ' ' + w : w } return out }
/** A text inside a box: the letters grow until it is full. */
export function block(s, x, y, w, h, max = 40, f = K, at = 'middle', weight = 700) {
  s = words.say(String(s));
  let z = max, r; const long = Math.max(...String(s).split(/\s+/).map(q => q.length)); z = Math.min(z, w / (long * .62));
  for (; z > 11; z -= 1) { r = rows(s, Math.floor(w / (z * .57))); if (r.length * z * 1.25 <= h) break }
  z = Math.round(z * 10) / 10; r ??= rows(s, Math.max(1, Math.floor(w / (z * .57)))); const top = y + h / 2 - r.length * z * .625 + z * .95; return r.map((q, i) => ink(at === 'middle' ? x + w / 2 : x, Math.round(top + i * z * 1.25), q, z, f, at, weight)).join('');
}
