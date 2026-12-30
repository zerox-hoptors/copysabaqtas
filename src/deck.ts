import type { Slide } from '../shared/lesson.js';
import { STAGES } from '../shared/lesson.js';
import { fileName, save } from './export';
import { say } from './lang';
import { FACES, FOUR, LEVELS, size, themeOf } from './slides';

const INK = '14171F', SOFT = '454C5C', WHITE = 'FFFFFF', GREEN = '177245', IN = .13333, PT = 9.6;
/** PowerPoint gets each drawing as a picture with round corners on the white sheet. */
async function photo(svg: string) {
  try { const i = new Image(), c = document.createElement('canvas'), w = 980, h = 1025, x = c.getContext('2d')!; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 560 560" preserveAspectRatio="xMidYMid slice" font-family="Arial, sans-serif">${svg}</svg>`); await i.decode(); c.width = w; c.height = h; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.beginPath(); x.roundRect(0, 0, w, h, 48); x.clip(); x.drawImage(i, 0, 0); return c.toDataURL('image/jpeg', .9) } catch { return '' }
}
/** PowerPoint turns every slide with its own movement; the library cannot write that, so it is added to the finished file. */
async function moving(file: Blob) {
  const Z = (await import('jszip')).default, zip = await Z.loadAsync(file), how = ['<p:push dir="l"/>', '<p:wipe dir="r"/>', '<p:circle/>', '<p:split orient="vert" dir="out"/>', '<p:cover dir="l"/>', '<p:fade/>'];
  for (const name of Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) { const n = Number(/(\d+)\.xml$/.exec(name)![1]), xml = await zip.file(name)!.async('string'); if (!xml.includes('<p:transition') && xml.includes('</p:clrMapOvr>')) zip.file(name, xml.replace('</p:clrMapOvr>', `</p:clrMapOvr><p:transition spd="med">${how[n % how.length]}</p:transition>`)) }
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
}
/** The slides of a ready lesson as an editable PowerPoint file; answers go to the speaker's notes and to the last slide. */
export async function saveDeck(slides: Slide[], title: string, subject: string) { save(await deckBlob(slides, title, subject), fileName(say(title)) + '.pptx') }
export async function deckBlob(slides: Slide[], title: string, subject: string) {
  const P = (await import('pptxgenjs')).default, deck = new P(), t = themeOf(subject), drawn = new Map<string, string>(); deck.layout = 'LAYOUT_WIDE'; deck.title = say(title);
  for (const s of slides) if (s.art && !drawn.has(s.art)) drawn.set(s.art, await photo(s.art));
  type Page = ReturnType<typeof deck.addSlide>;
  // Places and letters are given in hundredths of the width, the same numbers as on the board.
  const put = (p: Page, s: string, x: number, y: number, w: number, h: number, f: number, more: object = {}) => p.addText(s, { x: x * IN, y: y * IN, w: w * IN, h: h * IN, fontFace: 'Arial', fontSize: Math.round(f * PT * .94), color: INK, valign: 'middle', fit: 'shrink', margin: 0, ...more });
  const card = (p: Page, s: string, x: number, y: number, w: number, h: number, f: number, fill: string, more: object = {}) => put(p, s, x, y, w, h, f, { shape: 'roundRect', rectRadius: .16, fill: { color: fill }, margin: 12, ...more });
  const rect = (p: Page, x: number, y: number, w: number, h: number, c: string) => p.addShape('rect', { x: x * IN, y: y * IN, w: w * IN, h: h * IN, fill: { color: c }, line: { color: c, width: 0 } });
  const dot = (p: Page, s: string, x: number, y: number, d: number, c: string, ink = WHITE) => p.addText(s, { shape: 'ellipse', x: x * IN, y: y * IN, w: d * IN, h: d * IN, fill: { color: c }, fontFace: 'Arial', fontSize: Math.round(d * 4.6), bold: true, color: ink, align: 'center', valign: 'middle', margin: 0 });
  const box = (p: Page, name: string, body: string, x: number, y: number, w: number, h: number, fill: string, ink: string, max = 2.3) => p.addText([{ text: name, options: { bold: true, fontSize: 13, breakLine: true } }, { text: body, options: { fontSize: Math.round(size(body, w - 5, h - 5.4, max) * PT * .94) } }], { x: x * IN, y: y * IN, w: w * IN, h: h * IN, shape: 'roundRect', rectRadius: .14, fill: { color: fill }, fontFace: 'Arial', color: ink, valign: 'middle', fit: 'shrink', margin: 10 });
  for (const s of slides) {
    const p = deck.addSlide(), level = s.level?.[0] || '', text = s.text || '', stage = say(STAGES[s.stage][0]).toUpperCase(); p.background = { color: WHITE };
    if (s.answer) p.addNotes(say('Жауабы') + ': ' + s.answer);
    const head = () => { put(p, stage, 4.5, 3.2, 80, 2.6, 1.65, { bold: true, color: t.main }); put(p, s.title, 4.5, 6, 91, 6, 4, { bold: true }) };
    if (s.art) {
      // Heights of the parts are counted first, then the whole column is put in the middle of the sheet.
      const left = s.kind === 'goals' || (s.kind === 'point' && s.n! % 2), x = left ? 54.5 : 4.5, w = left ? 41.5 : 42, art = drawn.get(s.art); if (art) p.addImage({ data: art, x: (left ? 2.5 : 48.5) * IN, y: 2.5 * IN, w: 49 * IN, h: 51.25 * IN });
      const tall = (v: string, f: number) => v.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / Math.floor(w / (f * .58)))), 0) * f * 1.3 + .8, parts: [number, (y: number, h: number) => void][] = [], add = (h: number, draw: (y: number, h: number) => void) => parts.push([h, draw]);
      const words = (v: string, f: number, more: object = {}) => add(tall(v, f), (y, h) => put(p, v, x, y, w, h, f, more)), big = { bold: true };
      const tag = s.kind === 'title' ? `${text}${s.sub ? ' · ' + s.sub : ''}`.toUpperCase() : s.kind === 'hook' ? s.title.toUpperCase() : stage; if (level) add(4.2, (y, h) => card(p, `${s.level} · ${s.title}`, x, y, 30, h, 1.8, LEVELS[level], { bold: true, color: WHITE, align: 'center', rectRadius: .28, margin: 2 })); else words(tag, 1.6, { bold: true, color: t.main });
      if (s.kind === 'title') words(s.title, size(s.title, 40, 32, 5.8), big);
      else if (s.kind === 'hook' || level) words(text, size(text, 40, 38, level ? 3.8 : 4.6, 1.5), big);
      else if (s.kind === 'exit') { words(text, size(text, 40, 17, 3.4), big); add(4, y => FACES.forEach((f, i) => { const at = x + [0, 12.6, 27][i]; dot(p, [':)', ':|', ':('][i], at, y, 3.4, [GREEN, 'C47D00', 'C8372D'][i]); put(p, say(f), at + 4, y, 11, 3.4, 1.5, big) })); if (s.home) add(15, (y, h) => box(p, say('Үй тапсырмасы'), s.home!, x, y, w, h, t.pale, t.deep)) }
      else {
        if (s.title.toUpperCase() !== stage) words(s.title, s.kind === 'goals' ? 4.2 : size(s.title, 39, 13, s.kind === 'group' ? 3.8 : 4.5), big);
        if (s.items) s.items.forEach(g => { const f = size(g, 36, 32 / s.items!.length, 2.6); add(tall(g, f) + 1, (y, h) => { p.addShape('ellipse', { x: x * IN, y: (y + f * .55) * IN, w: 1.3 * IN, h: 1.3 * IN, fill: { color: t.main }, line: { color: t.main, width: 0 } }); put(p, g, x + 3, y, w - 3, h, f, { valign: 'top' }) }) });
        else words(text, size(text, 40, s.kind === 'group' ? 32 : 29 - (s.ex ? 13 : 0) - (s.pill ? 7 : 0), 2.6, 1.4), { color: SOFT });
        if (s.pill) add(4.6, (y, h) => card(p, s.pill!, x, y, Math.min(w, s.pill!.length * 1.35 + 5), h, 2.1, t.main, { bold: true, color: WHITE, align: 'center', rectRadius: .3, margin: 2 }));
        if (s.ex) add(11, (y, h) => box(p, say('Мысал'), s.ex!, x, y, w, h, t.pale, t.deep, 2.2));
      }
      const all = parts.reduce((n, q) => n + q[0], 0) + 1.4 * (parts.length - 1); let y = Math.max(2.5, (56.25 - all) / 2); for (const [h, draw] of parts) { draw(y, h); y += h + 1.4 }
    } else if (s.kind === 'map') {
      head(); const n = s.items!.length, w = (91 - 2 * (n - 1)) / n; s.items!.forEach((x, i) => { const at = 4.5 + i * (w + 2); if (i) rect(p, at - 2, 23, 2, .5, t.main); card(p, '', at, 17, w, 33, 2, t.pale); dot(p, String(i + 1), at + 2, 20, 6, t.main); put(p, x, at + 1.6, 28, w - 3.2, 20, size(x, w - 4, 15, 2.9), { bold: true, color: t.deep, valign: 'top' }) });
    } else if (s.kind === 'terms') {
      head(); const n = s.terms!.length, c = n > 4 ? 3 : 2, r = Math.ceil(n / c), w = (91 - 1.6 * (c - 1)) / c, h = (38.8 - 1.6 * (r - 1)) / r; s.terms!.forEach((x, i) => p.addText([{ text: x[0], options: { bold: true, color: t.main, fontSize: Math.round(size(x[0], w - 5, 5, 3) * PT * .94), breakLine: true } }, { text: x[1], options: { fontSize: Math.round(size(x[1], w - 5, h - 9, 2.7) * PT * .94) } }], { x: (4.5 + i % c * (w + 1.6)) * IN, y: (13.4 + Math.floor(i / c) * (h + 1.6)) * IN, w: w * IN, h: h * IN, shape: 'roundRect', rectRadius: .16, fill: { color: t.pale }, fontFace: 'Arial', color: INK, valign: 'middle', fit: 'shrink', margin: 12 }));
    } else if (s.q) {
      const q = s.q; card(p, s.title, 4.5, 3.4, 13, 4, 1.8, t.spark, { bold: true, align: 'center', rectRadius: .25, margin: 2 }); put(p, q.q, 4.5, 8.6, 91, 13, size(q.q, 86, 11, 3.8), { bold: true });
      q.options.forEach((o, i) => { const x = 4.5 + i % 2 * 46.3, y = 24 + Math.floor(i / 2) * 14.6; card(p, '', x, y, 44.7, 13, 3, 'F3F5F9'); put(p, o, x + 8.8, y + 1, 34, 11, size(o, 33, 8, 2.8), { bold: true }); dot(p, 'ABCD'[i], x + 2, y + 4.2, 4.6, FOUR[i]) }); p.addNotes(`${say('Дұрыс жауап')}: ${'ABCD'[q.answer]}) ${q.options[q.answer]}. ${q.why}`);
    } else {
      card(p, `${s.level} · ${s.title}`, 4.5, 3.4, 30, 4.2, 1.8, LEVELS[level], { bold: true, color: WHITE, align: 'center', rectRadius: .28, margin: 2 }); put(p, text, 4.5, 10.4, 91, 42, size(text, 86, 38, 4.2, 1.5), { bold: true, valign: 'top' });
    }
  }
  const quiz = slides.filter(s => s.q), key = deck.addSlide(), answers = [...slides.filter(s => s.kind === 'task' && s.answer).map(s => `${s.title}: ${s.answer}`), ...quiz.length ? ['Тест: ' + quiz.map((s, i) => `${i + 1}–${'ABCD'[s.q!.answer]}`).join(', ')] : []].join('\n');
  put(key, say('Жауап кілті (мұғалімге)'), 5, 4, 90, 6, 3, { bold: true, color: INK }); put(key, answers, 5, 12, 90, 40, size(answers, 86, 38, 2.2), { valign: 'top', paraSpaceAfter: 6 });
  return moving(await deck.write({ outputType: 'blob' }) as Blob);
}
