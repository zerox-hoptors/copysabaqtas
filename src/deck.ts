import type { Slide } from '../shared/lesson.js';
import { STAGES } from '../shared/lesson.js';
import { subjectArt } from './art';
import { fileName, save } from './export';

const TEAL = '1b1b25', SUN = 'ffd21f', INK = '17233B', WASH = 'EEF7F7', SOFT = '50617A';
/** Size of the letters by the length of the text and the share of the slide it has. */
const size = (s: string, wide = 1) => { const n = (s.length + (s.split('\n').length - 1) * 34) / wide; return n < 60 ? 44 : n < 100 ? 38 : n < 170 ? 32 : n < 280 ? 26 : n < 430 ? 22 : n < 620 ? 19 : 16 };
/** The site keeps its pictures in WebP, which older PowerPoint cannot open, so the file gets a JPEG. */
async function jpeg(url: string) {
  try { const m = await createImageBitmap(await (await fetch(url)).blob()), c = document.createElement('canvas'), h = m.height, w = Math.min(m.width, h * 6.1 / 7.5); c.width = w; c.height = h; c.getContext('2d')!.drawImage(m, (w - m.width) / 2, 0); return c.toDataURL('image/jpeg', .85) } catch { return '' }
}
/** The slides of a ready lesson as an editable PowerPoint file; answers go to the speaker's notes and to the last slide. */
export async function saveDeck(slides: Slide[], title: string, subject: string) {
  const P = (await import('pptxgenjs')).default, deck = new P(); deck.layout = 'LAYOUT_WIDE'; deck.title = title; const art = await jpeg(subjectArt(subject));
  for (const s of slides) {
    const p = deck.addSlide(), first = s.kind === 'title', body = { x: .7, y: 1.75, w: 11.9, h: 4.9, fontFace: 'Arial', color: INK, valign: 'top' as const, fit: 'shrink' as const, margin: 0 };
    p.background = { color: first ? TEAL : 'FFFFFF' };
    if (first) {
      if (art) p.addImage({ data: art, x: 7.23, y: 0, w: 6.1, h: 7.5 }); else p.addShape('rect', { x: 0, y: 6.9, w: 13.33, h: .6, fill: { color: SUN } });
      p.addText(s.title, { x: .7, y: 1.2, w: art ? 6.1 : 11.7, h: 3.2, fontFace: 'Arial', fontSize: s.title.length > 45 ? 34 : 44, bold: true, color: 'FFFFFF', valign: 'bottom', fit: 'shrink', margin: 0 });
      p.addText([s.text, s.sub].filter(Boolean).join('\n'), { x: .7, y: 4.65, w: art ? 6.1 : 11.7, h: 1.4, fontFace: 'Arial', fontSize: 22, color: 'FFFFFF', valign: 'top', margin: 0 });
      continue;
    }
    p.addShape('rect', { x: 0, y: 0, w: .28, h: 7.5, fill: { color: TEAL } });
    p.addText(STAGES[s.stage][0] + (s.level ? `, ${s.level}` : ''), { x: .7, y: .3, w: 11, h: .35, fontFace: 'Arial', fontSize: 14, color: SOFT, margin: 0 });
    p.addText(s.title, { x: .7, y: .62, w: 11.9, h: .95, fontFace: 'Arial', fontSize: 38, bold: true, color: TEAL, valign: 'middle', fit: 'shrink', margin: 0 });
    if (s.terms) p.addTable(s.terms.map(t => [{ text: t[0], options: { bold: true, color: TEAL } }, { text: t[1] }]), { x: .7, y: 1.8, w: 11.9, colW: [3.6, 8.3], fontFace: 'Arial', fontSize: 22, rowH: .72, color: INK, border: { type: 'solid', pt: 1, color: 'D3E2E6' }, valign: 'middle', margin: .1 });
    else if (s.q) {
      const q = s.q; p.addText(q.q, { ...body, h: 1.7, fontSize: Math.min(34, size(q.q)), bold: true });
      q.options.forEach((o, i) => p.addText(`${'ABCD'[i]})  ${o}`, { x: .7 + i % 2 * 6.05, y: 3.7 + Math.floor(i / 2) * 1.5, w: 5.85, h: 1.3, fontFace: 'Arial', fontSize: o.length > 70 ? 18 : o.length > 34 ? 22 : 26, color: INK, fill: { color: WASH }, valign: 'middle', fit: 'shrink', margin: 14 }));
      p.addNotes(`Дұрыс жауап: ${'ABCD'[q.answer]}) ${q.options[q.answer]}. ${q.why}`);
    } else {
      const side = Boolean(s.ex), text = [s.text, s.home && `Үй тапсырмасы: ${s.home}`].filter(Boolean).join('\n\n');
      p.addText(text, { ...body, w: side ? 7.1 : 11.9, valign: 'middle', fontSize: Math.min(38, size(text, side ? .62 : 1)), paraSpaceAfter: 8 });
      if (side) p.addText([{ text: 'Мысал', options: { bold: true, breakLine: true } }, { text: s.ex! }], { x: 8.2, y: 2.4, w: 4.4, h: 3.6, fontFace: 'Arial', fontSize: Math.min(26, size(s.ex!, .4)), color: INK, fill: { color: 'FFF3CF' }, valign: 'middle', fit: 'shrink', margin: 16 });
      if (s.answer) p.addNotes('Жауабы: ' + s.answer);
    }
  }
  const quiz = slides.filter(s => s.q), key = deck.addSlide();
  key.addText('Жауап кілті (мұғалімге)', { x: .7, y: .5, w: 11.9, h: .8, fontFace: 'Arial', fontSize: 28, bold: true, color: TEAL, margin: 0 });
  key.addText([...slides.filter(s => s.kind === 'task').map(s => `${s.title}: ${s.answer}`), 'Тест: ' + quiz.map((s, i) => `${i + 1}–${'ABCD'[s.q!.answer]}`).join(', ')].join('\n\n'), { x: .7, y: 1.5, w: 11.9, h: 5.4, fontFace: 'Arial', fontSize: 16, color: INK, valign: 'top', fit: 'shrink', margin: 0 });
  save(await deck.write({ outputType: 'blob' }) as Blob, fileName(title) + '.pptx');
}
