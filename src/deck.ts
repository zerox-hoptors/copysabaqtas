import type { Slide } from '../shared/lesson.js';
import { STAGES } from '../shared/lesson.js';
import { subjectArt } from './art';
import { fileName, save } from './export';

const INK2 = '1B1B25', SUN = 'FFD21F', INK = '17233B', SOFT = '50617A';
/** Size of the letters by the length of the text and the share of the slide it has. */
const size = (s: string, wide = 1) => { const n = (s.length + (s.split('\n').length - 1) * 34) / wide; return n < 60 ? 44 : n < 100 ? 38 : n < 170 ? 32 : n < 280 ? 26 : n < 430 ? 22 : n < 620 ? 19 : 16 };
/** The site keeps its pictures in WebP, which older PowerPoint cannot open, so the file gets a JPEG. */
async function jpeg(url: string) {
  try { const m = await createImageBitmap(await (await fetch(url)).blob()), c = document.createElement('canvas'), h = m.height, w = Math.min(m.width, h * 6.1 / 7.5); c.width = w; c.height = h; c.getContext('2d')!.drawImage(m, (w - m.width) / 2, 0); return c.toDataURL('image/jpeg', .85) } catch { return '' }
}
const TONE: Record<string, [string, string]> = { hook: ['1F4FB0', 'E6EDFB'], point: ['C4411C', 'FDEEE8'], terms: ['4B2A7B', 'F0EAF8'], group: ['17693F', 'E4F4EA'], quiz: ['3B2A7D', 'ECE9F9'], exit: ['1B1B25', 'FFF3CF'], task1: ['17693F', 'E4F4EA'], task2: ['A85A00', 'FFF1D9'], task3: ['B0243A', 'FDE8EC'] };
const FOUR = ['B0243A', '1F4FB0', '8A5200', '17693F'], SIX = ['4B2A7B', 'C4411C', '17693F', '1F4FB0', 'A85A00', 'B0243A'], MARK: Record<string, string> = { hook: '?', terms: 'Aa', group: '👥', task: '✎', exit: '🎯' };
/** PowerPoint turns every slide with its own movement; the library cannot write that, so it is added to the finished file. */
async function moving(file: Blob) {
  const Z = (await import('jszip')).default, zip = await Z.loadAsync(file), how = ['<p:push dir="l"/>', '<p:wipe dir="r"/>', '<p:circle/>', '<p:split orient="vert" dir="out"/>', '<p:cover dir="l"/>', '<p:fade/>'];
  for (const name of Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))) { const n = Number(/(\d+)\.xml$/.exec(name)![1]), xml = await zip.file(name)!.async('string'); if (!xml.includes('<p:transition') && xml.includes('</p:clrMapOvr>')) zip.file(name, xml.replace('</p:clrMapOvr>', `</p:clrMapOvr><p:transition spd="med">${how[n % how.length]}</p:transition>`)) }
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
}
/** The slides of a ready lesson as an editable PowerPoint file; answers go to the speaker's notes and to the last slide. */
export async function saveDeck(slides: Slide[], title: string, subject: string) { save(await deckBlob(slides, title, subject), fileName(title) + '.pptx') }
export async function deckBlob(slides: Slide[], title: string, subject: string) {
  const P = (await import('pptxgenjs')).default, deck = new P(); deck.layout = 'LAYOUT_WIDE'; deck.title = title; const art = await jpeg(subjectArt(subject)), F = 'Arial';
  const band = (p: ReturnType<typeof deck.addSlide>, w: number, a: string, b: string) => { const n = Math.round(w / .55); for (let i = 0; i < n; i++) p.addShape('parallelogram', { x: i * .55 - .05, y: 7.32, w: .62, h: .18, fill: { color: i % 2 ? b : a }, line: { color: i % 2 ? b : a, width: 0 } }) };
  for (const s of slides) {
    const p = deck.addSlide(), first = s.kind === 'title', [tone, pale] = TONE[s.kind + (s.kind === 'task' ? s.n || 1 : '')] || [INK2, 'FFFFFF'];
    if (first) {
      p.background = { color: INK2 };
      if (art) p.addImage({ data: art, x: 7.23, y: 0, w: 6.1, h: 7.5 });
      p.addText(s.title, { x: .7, y: 1.2, w: art ? 6.1 : 11.7, h: 3.2, fontFace: F, fontSize: s.title.length > 45 ? 34 : 44, bold: true, color: 'FFFFFF', valign: 'bottom', fit: 'shrink', margin: 0 });
      p.addText(s.text || '', { x: .7, y: 4.65, w: 5.2, h: .7, shape: 'roundRect', rectRadius: .35, fill: { color: SUN }, fontFace: F, fontSize: 20, bold: true, color: INK2, align: 'center', valign: 'middle', fit: 'shrink', margin: 4 });
      if (s.sub) p.addText(s.sub, { x: .7, y: 5.5, w: art ? 6.1 : 11.7, h: .9, fontFace: F, fontSize: 18, color: 'E8EAEF', valign: 'top', fit: 'shrink', margin: 0 });
      band(p, art ? 7.1 : 13.4, SUN, 'E4572E'); continue;
    }
    p.background = { color: pale };
    p.addShape('ellipse', { x: 10.6, y: -1.75, w: 4, h: 4, fill: { color: tone }, line: { color: tone, width: 0 } });
    p.addText(s.kind === 'point' || s.kind === 'quiz' ? String(s.n) : MARK[s.kind] || '', { x: 11.45, y: .2, w: 1.7, h: 1.3, fontFace: F, fontSize: 48, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 });
    p.addText(STAGES[s.stage][0] + (s.level ? `, ${s.level}` : ''), { x: .7, y: .3, w: 9.7, h: .35, fontFace: F, fontSize: 14, bold: true, color: SOFT, margin: 0 });
    p.addText(s.title, { x: .7, y: .66, w: 9.7, h: 1.05, fontFace: F, fontSize: s.title.length > 60 ? 26 : s.title.length > 34 ? 30 : 38, bold: true, color: tone, valign: 'middle', fit: 'shrink', margin: 0 });
    band(p, 13.4, tone, SUN);
    const card = (t: string, x: number, y: number, w: number, h: number, size: number, more: object = {}) => p.addText(t, { x, y, w, h, shape: 'roundRect', rectRadius: .16, fill: { color: 'FFFFFF' }, fontFace: F, fontSize: size, color: INK, valign: 'middle', fit: 'shrink', margin: 16, paraSpaceAfter: 6, ...more });
    if (s.terms) s.terms.slice(0, 6).forEach((t, i) => { const c = SIX[i], x = .7 + i % 3 * 4.05, y = 2.1 + Math.floor(i / 3) * 2.55, long = s.terms!.some(z => z[1].length > 90); p.addShape('rect', { x, y, w: 3.85, h: .12, fill: { color: c }, line: { color: c, width: 0 } }); p.addText([{ text: t[0], options: { bold: true, color: c, fontSize: 19, breakLine: true } }, { text: t[1], options: { fontSize: long ? 14 : 17 } }], { x, y: y + .12, w: 3.85, h: 2.2, fill: { color: 'FFFFFF' }, fontFace: F, color: INK, valign: 'top', fit: 'shrink', margin: 10 }) });
    else if (s.q) {
      const q = s.q; card(q.q, .7, 1.95, 11.9, 1.6, Math.min(32, size(q.q)), { bold: true });
      q.options.forEach((o, i) => p.addText([{ text: 'ABCD'[i] + '   ', options: { bold: true, color: SUN } }, { text: o }], { x: .7 + i % 2 * 6.05, y: 3.85 + Math.floor(i / 2) * 1.6, w: 5.85, h: 1.4, shape: 'roundRect', rectRadius: .16, fontFace: F, fontSize: o.length > 70 ? 18 : o.length > 34 ? 22 : 26, bold: true, color: 'FFFFFF', fill: { color: FOUR[i] }, valign: 'middle', fit: 'shrink', margin: 14 }));
      p.addNotes(`Дұрыс жауап: ${'ABCD'[q.answer]}) ${q.options[q.answer]}. ${q.why}`);
    } else if (s.kind === 'hook') {
      p.addText(s.text || '', { x: 1.2, y: 2.2, w: 10.9, h: 3.9, shape: 'wedgeRoundRectCallout', fill: { color: 'FFFFFF' }, line: { color: tone, width: 3 }, fontFace: F, fontSize: Math.min(36, size(s.text || '')), bold: true, color: tone, align: 'center', valign: 'middle', fit: 'shrink', margin: 20 });
      if (s.answer) p.addNotes('Жауабы: ' + s.answer);
    } else {
      const side = Boolean(s.ex), text = s.text || '', home = s.home, h = home ? 2.7 : 4.9;
      p.addShape('rect', { x: .7, y: 2.1, w: .14, h, fill: { color: tone }, line: { color: tone, width: 0 } });
      card(text, .9, 2.1, side ? 7.1 : 11.7, h, Math.min(home ? 28 : 34, size(text, side ? .6 : home ? .55 : 1)), { shape: 'rect' });
      if (side) { p.addText([{ text: 'Мысал', options: { bold: true, breakLine: true } }, { text: s.ex! }], { x: 8.4, y: 2.5, w: 4.2, h: 3.9, rotate: 2, fontFace: F, fontSize: Math.min(24, size(s.ex!, .36)), color: INK, fill: { color: 'FFE27A' }, shadow: { type: 'outer', blur: 8, offset: 4, angle: 60, color: '000000', opacity: .25 }, valign: 'middle', fit: 'shrink', margin: 16 }); p.addShape('rect', { x: 9.9, y: 2.3, w: 1.2, h: .32, rotate: -3, fill: { color: 'FFFFFF', transparency: 35 }, line: { color: 'FFFFFF', width: 0 } }) }
      if (home) p.addText([{ text: 'Үй тапсырмасы. ', options: { bold: true } }, { text: home }], { x: .7, y: 5.05, w: 11.9, h: 1.95, shape: 'roundRect', rectRadius: .16, fill: { color: SUN }, fontFace: F, fontSize: Math.min(22, size(home, .4)), color: INK2, valign: 'middle', fit: 'shrink', margin: 16 });
      if (s.answer) p.addNotes('Жауабы: ' + s.answer);
    }
  }
  const quiz = slides.filter(s => s.q), key = deck.addSlide();
  key.addText('Жауап кілті (мұғалімге)', { x: .7, y: .5, w: 11.9, h: .8, fontFace: F, fontSize: 28, bold: true, color: INK2, margin: 0 });
  key.addText([...slides.filter(s => s.kind === 'task').map(s => `${s.title}: ${s.answer}`), 'Тест: ' + quiz.map((s, i) => `${i + 1}–${'ABCD'[s.q!.answer]}`).join(', ')].join('\n\n'), { x: .7, y: 1.5, w: 11.9, h: 5.4, fontFace: F, fontSize: 16, color: INK, valign: 'top', fit: 'shrink', margin: 0 });
  return moving(await deck.write({ outputType: 'blob' }) as Blob);
}
