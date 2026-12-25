// Turns results into files: one self-contained HTML page and an editable PowerPoint.
import { loadPhoto, save } from '../export';
import type { Show } from '../pages/Make';
import css from './sheet.css?inline';

const data = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b) });
export async function sheetHtml(node: HTMLElement, title: string, wide = false) {
  const copy = node.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[data-no]').forEach(x => x.remove());
  await Promise.all([...copy.querySelectorAll('img')].map(async i => { const r = await fetch(i.src); if (r.ok) i.src = await data(await r.blob()); else i.remove() }));
  const esc = title.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  return `<!DOCTYPE html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc}</title><style>@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:${wide ? 0 : '10mm'}}*{box-sizing:border-box}body{margin:0;font:16px/1.5 "Golos Text Variable",Arial,sans-serif;color:#231015;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1,h2,h3,p,ul,ol,figure{margin:0}ul,ol{padding:0}${css}</style></head><body>${copy.outerHTML}</body></html>`;
}
const LOOK: Record<string, [string, string, string, string]> = { anar: ['2a49b5', 'ffb14a', 'FFFFFF', '17233B'], kok: ['0F4C8A', 'FFD25F', 'F2F8FF', '10243A'], orman: ['1F6B32', 'FFD25F', 'F3FAF2', '12301A'], kesh: ['1B1436', 'FFC12E', '1B1436', 'FFFFFF'] };
export async function savePptxShow(d: Show) {
  const P = (await import('pptxgenjs')).default, deck = new P(), [main, gold, paper, ink] = LOOK[d.theme] || LOOK.anar, F = 'Arial'; deck.layout = 'LAYOUT_WIDE'; deck.title = d.title;
  for (const s of d.slides) {
    const p = deck.addSlide(), cover = ['title', 'end', 'big'].includes(s.type), pic = s.photo ? await loadPhoto(s.photo.replace('photo:', '')) : null, w = pic ? 7 : 12.1, light = cover ? 'FFFFFF' : ink;
    p.background = { color: cover ? main : paper };
    if (pic) { let bin = ''; for (const x of new Uint8Array(pic.data)) bin += String.fromCharCode(x); const k = Math.max(5 / pic.w, 7.5 / pic.h), cw = 5 / k, ch = 7.5 / k; p.addImage({ data: 'image/jpeg;base64,' + btoa(bin), x: 8.33, y: 0, w: pic.w * k, h: pic.h * k, sizing: { type: 'crop', x: (pic.w - cw) / 2 * k, y: (pic.h - ch) / 2 * k, w: 5, h: 7.5 } }) }
    const list = (a: string[], num = false) => a.map(x => ({ text: x, options: { bullet: num ? { type: 'number' as const } : true, breakLine: true } }));
    if (cover) {
      if (s.big) p.addText(s.big, { x: .6, y: .9, w, h: 2.2, fontFace: F, fontSize: 80, bold: true, color: gold, fit: 'shrink' });
      p.addText(s.title, { x: .6, y: s.big ? 3.2 : 1.8, w, h: 1.9, fontFace: F, fontSize: s.big ? 30 : 42, bold: true, color: 'FFFFFF', valign: 'middle', fit: 'shrink' });
      const rest = [s.text, ...s.points].filter(Boolean); if (rest.length) p.addText(rest.map(x => ({ text: x, options: { breakLine: true } })), { x: .6, y: s.big ? 5.1 : 3.9, w, h: 2, fontFace: F, fontSize: 22, color: 'FFFFFF', valign: 'top', fit: 'shrink' });
    } else {
      p.addShape('rect', { x: .6, y: 1.42, w: 1.6, h: .07, fill: { color: gold } });
      p.addText(s.title, { x: .6, y: .35, w, h: 1, fontFace: F, fontSize: 32, bold: true, color: s.type && paper === main ? 'FFFFFF' : main, valign: 'middle', fit: 'shrink' });
      let y = 1.75; if (s.text) { p.addText(s.text, { x: .6, y, w, h: .9, fontFace: F, fontSize: 20, color: light, valign: 'top', fit: 'shrink' }); y += 1 }
      if (s.type === 'compare') [s.left!, s.right!].forEach((c, i) => { const x = .6 + i * 6.15; p.addShape('roundRect', { x, y, w: 5.95, h: 7 - y, fill: { color: i ? gold : main }, rectRadius: .12 }); p.addText(c.title, { x: x + .2, y: y + .1, w: 5.5, h: .7, fontFace: F, fontSize: 24, bold: true, color: i ? '231015' : 'FFFFFF' }); p.addText(list(c.points), { x: x + .2, y: y + .85, w: 5.5, h: 7 - y - 1, fontFace: F, fontSize: 19, color: i ? '231015' : 'FFFFFF', valign: 'top', paraSpaceAfter: 8, fit: 'shrink' }) });
      else if (s.type === 'quiz') { s.options!.forEach((o, i) => p.addText(`${'ABCD'[i]}.  ${o}`, { shape: 'roundRect', rectRadius: .1, x: .6 + i % 2 * 6.15, y: y + (i >> 1) * 1.7, w: 5.95, h: 1.45, fontFace: F, fontSize: 22, bold: true, color: 'FFFFFF', fill: { color: ['C8262F', '1466B8', '2C7D3F', 'A85A00'][i] }, valign: 'middle', margin: 12, fit: 'shrink' })) }
      else if (s.points.length) p.addText(list(s.points, s.type === 'steps'), { x: .6, y, w, h: 7 - y, fontFace: F, fontSize: 24, color: light, valign: 'top', paraSpaceAfter: 12, fit: 'shrink' });
    }
    const note = [s.note, s.type === 'quiz' ? `Дұрыс жауабы: ${'ABCD'[s.answer!]}. ${s.options![s.answer!]}` : ''].filter(Boolean).join('\n'); if (note) p.addNotes(note);
  }
  save(await deck.write({ outputType: 'blob' }) as Blob, d.title.replace(/[\\/:*?"<>|\n]+/g, ' ').slice(0, 80) + '.pptx');
}
