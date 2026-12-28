import type { Slide } from '../shared/lesson.js';
import { STAGES } from '../shared/lesson.js';
import { subjectArt } from './art';
import { fileName, save } from './export';
import { FACES, FOUR, LEVELS, size, themeOf } from './slides';

const INK = '1A2030', WHITE = 'FFFFFF', GREEN = '177245', IN = .13333, PT = 9.6;
/** The site keeps its pictures in WebP, which older PowerPoint cannot open, so the file gets a JPEG. */
async function jpeg(url: string, ratio: number) {
  try { const m = await createImageBitmap(await (await fetch(url)).blob()), c = document.createElement('canvas'), w = Math.min(m.width, m.height * ratio), h = w / ratio; c.width = w; c.height = h; c.getContext('2d')!.drawImage(m, (w - m.width) / 2, (h - m.height) / 2); return c.toDataURL('image/jpeg', .85) } catch { return '' }
}
/** PowerPoint turns every slide with its own movement; the library cannot write that, so it is added to the finished file. */
async function moving(file: Blob) {
  const Z = (await import('jszip')).default, zip = await Z.loadAsync(file), how = ['<p:push dir="l"/>', '<p:wipe dir="r"/>', '<p:circle/>', '<p:split orient="vert" dir="out"/>', '<p:cover dir="l"/>', '<p:fade/>'];
  for (const name of Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) { const n = Number(/(\d+)\.xml$/.exec(name)![1]), xml = await zip.file(name)!.async('string'); if (!xml.includes('<p:transition') && xml.includes('</p:clrMapOvr>')) zip.file(name, xml.replace('</p:clrMapOvr>', `</p:clrMapOvr><p:transition spd="med">${how[n % how.length]}</p:transition>`)) }
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
}
/** The slides of a ready lesson as an editable PowerPoint file; answers go to the speaker's notes and to the last slide. */
export async function saveDeck(slides: Slide[], title: string, subject: string) { save(await deckBlob(slides, title, subject), fileName(title) + '.pptx') }
export async function deckBlob(slides: Slide[], title: string, subject: string) {
  const P = (await import('pptxgenjs')).default, deck = new P(); deck.layout = 'LAYOUT_WIDE'; deck.title = title; const [art, small] = await Promise.all([jpeg(subjectArt(subject), 47 / 56.25), jpeg(subjectArt(subject), 31 / 18.25)]), t = themeOf(subject);
  type Page = ReturnType<typeof deck.addSlide>;
  // Places and letters are given in hundredths of the width, the same numbers as on the board.
  const put = (p: Page, s: string, x: number, y: number, w: number, h: number, f: number, more: object = {}) => p.addText(s, { x: x * IN, y: y * IN, w: w * IN, h: h * IN, fontFace: 'Arial', fontSize: Math.round(f * PT * .94), color: INK, valign: 'middle', fit: 'shrink', margin: 0, ...more });
  const card = (p: Page, s: string, x: number, y: number, w: number, h: number, f: number, fill: string, more: object = {}) => put(p, s, x, y, w, h, f, { shape: 'roundRect', rectRadius: .16, fill: { color: fill }, margin: 12, ...more });
  const rect = (p: Page, x: number, y: number, w: number, h: number, c: string) => p.addShape('rect', { x: x * IN, y: y * IN, w: w * IN, h: h * IN, fill: { color: c }, line: { color: c, width: 0 } });
  const dot = (p: Page, s: string, x: number, y: number, d: number, c: string, ink = WHITE) => p.addText(s, { shape: 'ellipse', x: x * IN, y: y * IN, w: d * IN, h: d * IN, fill: { color: c }, fontFace: 'Arial', fontSize: Math.round(d * 4.6), bold: true, color: ink, align: 'center', valign: 'middle', margin: 0 });
  for (const s of slides) {
    const p = deck.addSlide(), level = s.level?.[0] || '', text = s.text || '', stage = STAGES[s.stage][0];
    if (s.answer) p.addNotes('Жауабы: ' + s.answer);
    if (s.kind === 'title') {
      p.background = { color: t.deep }; if (art) p.addImage({ data: art, x: 53 * IN, y: 0, w: 47 * IN, h: 7.5 }); rect(p, 52.4, 0, 1, 56.25, t.spark);
      card(p, text, 5, 9, 40, 5, 2.1, t.spark, { bold: true, align: 'center', rectRadius: .33, margin: 2 }); put(p, s.title, 5, 16, 44, 24, size(s.title, 44, 24, 5.6), { bold: true, color: WHITE }); if (s.sub) put(p, s.sub, 5, 42, 44, 8, 1.9, { color: 'E6EAF2', valign: 'top' });
    } else if (s.kind === 'hook') {
      p.background = { color: t.main }; put(p, '?', 72, 6, 28, 46, 44, { bold: true, color: WHITE, transparency: 80, align: 'center' }); card(p, s.title, 5, 3.6, 30, 4.4, 2, t.spark, { bold: true, align: 'center', margin: 2 }); put(p, text, 5, 12, 76, 36, size(text, 74, 32, 5.2), { bold: true, color: WHITE });
    } else if (s.kind === 'map') {
      p.background = { color: t.pale }; put(p, stage, 5, 3.4, 60, 3, 1.9, { bold: true, color: t.main }); put(p, s.title, 5, 6.4, 90, 7, 4.2, { bold: true, color: t.deep });
      const n = s.items!.length, w = (90 - 2 * (n - 1)) / n; s.items!.forEach((x, i) => { const at = 5 + i * (w + 2); if (i) rect(p, at - 2, 24.6, 2, .5, t.main); card(p, '', at, 18, w, 31, 2, WHITE); dot(p, String(i + 1), at + 2, 21, 6.4, t.main); put(p, x, at + 1.6, 29, w - 3.2, 18, size(x, w - 4, 15, 3), { bold: true, color: t.deep, valign: 'top' }) });
    } else if (s.kind === 'cards') {
      p.background = { color: t.pale }; put(p, s.title, 5, 3.4, 90, 7, 4.2, { bold: true, color: t.deep });
      const n = s.cards!.length, w = (90 - 2 * (n - 1)) / n, iw = w - 4.4; s.cards!.forEach((c, i) => { const at = 5 + i * (w + 2), x = at + 2.2; card(p, '', at, 12, w, 40.2, 2, WHITE); dot(p, String(i + 1), x, 14, 4.8, t.spark, INK); put(p, c.h, x, 20, iw, 7.6, size(c.h, iw, 7.6, 2.8), { bold: true, color: t.main, valign: 'top' }); put(p, c.t, x, 28, iw, c.ex ? 14 : 22, size(c.t, iw, c.ex ? 13 : 21, 2.6), { bold: true, valign: 'top' }); if (c.ex) card(p, c.ex, x, 43, iw, 7.6, size(c.ex, iw - 2.4, 6.6, 2.2), t.pale, { bold: true, color: t.deep, margin: 6 }) });
    } else if (s.kind === 'terms') {
      p.background = { color: t.pale }; put(p, s.title, 5, 3.4, 90, 7, 4.2, { bold: true, color: t.deep });
      const n = s.terms!.length, c = n > 4 ? 3 : 2, r = Math.ceil(n / c), w = (90 - 1.8 * (c - 1)) / c, h = (40 - 1.8 * (r - 1)) / r; s.terms!.forEach((x, i) => { const at = 5 + i % c * (w + 1.8), y = 12 + Math.floor(i / c) * (h + 1.8); p.addText([{ text: x[0], options: { bold: true, color: t.main, fontSize: Math.round(size(x[0], w - 5, 6, 2.6) * PT * .94), breakLine: true } }, { text: x[1], options: { fontSize: Math.round(size(x[1], w - 5, h - 9, 2.2) * PT * .94) } }], { x: at * IN, y: y * IN, w: w * IN, h: h * IN, shape: 'roundRect', rectRadius: .16, fill: { color: WHITE }, fontFace: 'Arial', color: INK, valign: 'top', fit: 'shrink', margin: 12 }) });
    } else if (s.q) {
      const q = s.q; p.background = { color: t.deep }; put(p, stage, 5, 3.4, 60, 4, 2, { bold: true, color: WHITE }); card(p, s.title, 82, 3.2, 13, 4.2, 1.9, t.spark, { bold: true, align: 'center', margin: 2 }); put(p, q.q, 5, 8.6, 90, 15, size(q.q, 82, 12, 4), { bold: true, color: WHITE, align: 'center' });
      q.options.forEach((o, i) => { const x = 5 + i % 2 * 45.8, y = 25 + Math.floor(i / 2) * 14.4; card(p, '', x, y, 44.2, 12.8, 3, FOUR[i]); put(p, o, x + 8.6, y + 1, 34, 10.8, size(o, 33, 8, 3), { bold: true, color: WHITE }); dot(p, 'ABCD'[i], x + 2, y + 4, 4.8, WHITE, FOUR[i]) }); p.addNotes(`Дұрыс жауап: ${'ABCD'[q.answer]}) ${q.options[q.answer]}. ${q.why}`);
    } else {
      const c = level ? LEVELS[level] : t.deep; p.background = { color: WHITE }; rect(p, 0, 0, 31, 56.25, c); if (!level && small) { p.addImage({ data: small, x: 0, y: 38 * IN, w: 31 * IN, h: 18.25 * IN }); rect(p, 0, 37.6, 31, .5, t.spark) }
      if (level) put(p, level, 3, 5, 24, 18, 15, { bold: true, color: WHITE }); else if (s.n) card(p, String(s.n), 3, 4, 7.6, 7.6, 4.2, t.spark, { bold: true, align: 'center', margin: 0 });
      const ty = level ? 24 : s.n ? 13 : 5; put(p, s.title, 3, ty, 26, level ? 8 : 18, size(s.title, 23, level ? 8 : 16, 3.7), { bold: true, color: WHITE, valign: 'top' }); put(p, s.level || stage, 3, level ? 32 : 33, 26, 3.6, 1.7, { color: 'E6EAF2' });
      const x = 35.6, w = 59.4, bottom = s.ex ? 16 : s.home ? 15 : 0, h = 48 - bottom;
      if (s.items) { const k = 46 / s.items.length; s.items.forEach((g, i) => { dot(p, String(i + 1), x, 5 + i * k + k / 2 - 2.6, 5.2, t.main); put(p, g, x + 7.4, 5 + i * k, w - 7.4, k, size(g, 48, k - 3, 2.9), { bold: true }) }) }
      else if (s.tiles) { const col = s.tiles.length > 4 ? 3 : 2, r = Math.ceil(s.tiles.length / col), cw = (w - 1.6 * (col - 1)) / col, ch = Math.min(12, (h - 1.6 * (r - 1)) / r), top = 4 + (h - r * ch - 1.6 * (r - 1)) / 2; s.tiles.forEach((g, i) => card(p, g, x + i % col * (cw + 1.6), top + Math.floor(i / col) * (ch + 1.6), cw, ch, size(g, cw - 4, 6, 2.9), i % 2 ? t.deep : t.main, { bold: true, color: WHITE, align: 'center', margin: 6 })) }
      else if (s.flow) { const n = s.flow.length, ch = Math.min(7.4, (h - 2.6 * (n - 1)) / n), top = 4 + (h - n * ch - 2.6 * (n - 1)) / 2; s.flow.forEach((g, i) => { const y = top + i * (ch + 2.6); if (i) p.addShape('triangle', { x: (x + 4) * IN, y: (y - 2.3) * IN, w: 2.6 * IN, h: 1.9 * IN, flipV: true, fill: { color: t.spark }, line: { color: t.spark, width: 0 } }); card(p, g, x, y, w, ch, size(g, 54, 5, 2.8), t.main, { bold: true, color: WHITE }) }) }
      else put(p, text, x, 4, w, s.kind === 'exit' ? h - 10 : h, size(text, 57, (s.kind === 'exit' ? h - 10 : h) - 2, s.kind === 'exit' ? 3.4 : 3.9), { bold: true, paraSpaceAfter: 6 });
      const note = (name: string, body: string, y: number, hh: number, fill: string, ink: string) => p.addText([{ text: name, options: { bold: true, fontSize: 14, breakLine: true } }, { text: body, options: { fontSize: Math.round(size(body, 52, hh - 5.4, 2.7) * PT * .94) } }], { x: x * IN, y: y * IN, w: w * IN, h: hh * IN, shape: 'roundRect', rectRadius: .16, fill: { color: fill }, fontFace: 'Arial', color: ink, valign: 'middle', fit: 'shrink', margin: 12 });
      if (s.ex) note('Мысал', s.ex, 38.5, 13.5, t.pale, t.deep);
      if (s.kind === 'exit') FACES.forEach((f, i) => { const y = (s.home ? 27 : 42), at = x + i * 20; dot(p, [':)', ':|', ':('][i], at, y, 4.6, [GREEN, 'C47D00', 'C8372D'][i]); put(p, f, at + 5.6, y, 14, 4.6, 1.8, { bold: true }) });
      if (s.home) note('Үй тапсырмасы', s.home, 36.5, 15.5, t.spark, INK);
    }
  }
  const quiz = slides.filter(s => s.q), key = deck.addSlide(), answers = [...slides.filter(s => s.kind === 'task' && s.answer).map(s => `${s.title}: ${s.answer}`), ...quiz.length ? ['Тест: ' + quiz.map((s, i) => `${i + 1}–${'ABCD'[s.q!.answer]}`).join(', ')] : []].join('\n');
  put(key, 'Жауап кілті (мұғалімге)', 5, 4, 90, 6, 3, { bold: true, color: t.deep }); put(key, answers, 5, 12, 90, 40, size(answers, 86, 38, 2.2), { valign: 'top', paraSpaceAfter: 6 });
  return moving(await deck.write({ outputType: 'blob' }) as Blob);
}
