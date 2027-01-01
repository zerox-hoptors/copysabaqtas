// One ҚМЖ or the plans of a whole term on the screen, on paper and in Word. The words come from shared/qmj/index.js, every run is put into the language of the site by itself.
import QRCode from 'qrcode';
import type { Block, Run } from '../shared/qmj/index.js';
import { planHtml } from '../shared/qmj/plan.js';
import { drawing } from '../shared/scene/index.js';
import { fileName, save } from './export';
import { saw } from './seen';
import { lang, say } from './lang';
import css from './plan.css?raw';
import './plan.css';

/** The lesson on the board of the class. */
const link = (id: string) => `https://sabaq-time.vercel.app/${lang === 'kk' ? '' : '?lang=' + lang}#/board/${id}`;
type Art = Extract<Block, { k: 'art' }>;
const draw = (b: Art) => drawing(b.subject, b.texts, lang === 'kk' ? null : say);
/** A drawing as a picture for Word. */
async function photo(svg: string) { const i = new Image(), c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = 560; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560" font-family="Arial, sans-serif">${svg}</svg>`); await i.decode(); x.fillStyle = '#fff'; x.fillRect(0, 0, 560, 560); x.drawImage(i, 0, 0); return await (await new Promise<Blob>((y, n) => c.toBlob(b => b ? y(b) : n(Error()), 'image/jpeg', .88))).arrayBuffer() }
const qrOf = (id: string) => QRCode.toDataURL(link(id), { margin: 1, width: 240, errorCorrectionLevel: 'M' });
export const planPage = async (plan: Block[], id: string) => `<div class="plan" lang="${lang}">${planHtml(plan, say, await qrOf(id), draw)}</div>`;

/** Opens the print window. The window is opened at once, so the browser does not take it for an advertisement. */
export async function printPlan(plan: Block[], id: string, title: string) {
  const win = window.open('', '_blank'); if (!win) return false; saw('file');
  const page = await planPage(plan, id), esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  win.document.write(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${esc(say(title))}</title><style>@page{size:A4;margin:14mm 8mm}body{margin:0}${css}.plan{padding:0 1px;line-height:1.18}.plan hr{border:0;margin:0;break-after:page}</style><body>${page}</body></html>`);
  win.document.close(); setTimeout(() => win.print(), 250); return true;
}

const COLOR = { blue: '1E3A8A', green: '15803D', grey: '374151' };
/** One Word file; every plan begins on a new page. */
export async function savePlans(list: { id: string; plan: Block[] }[], title: string) { save(await planDocx(list, say(title)), fileName(say(title)) + '.docx') }
export async function planDocx(list: { id: string; plan: Block[] }[], title: string) {
  const d = await import('docx'), font = 'Times New Roman', line = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' }, borders = { top: line, bottom: line, left: line, right: line }, A = d.AlignmentType;
  type Child = InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>;
  const run = (r: Run, size: number) => say(r.t).split('\n').map((text, i) => new d.TextRun({ text, break: i ? 1 : undefined, font, bold: Boolean(r.b), italics: Boolean(r.i), color: r.c ? COLOR[r.c] : undefined, size: r.big ? Math.max(size, 24) + (size < 24 ? 0 : 3) : size }));
  const turn = (blocks: Block[], size: number, pic: ArrayBuffer, art: ArrayBuffer | null, inside = false, keep = false): Child[] => blocks.flatMap((b, at): Child[] => {
    if (b.k === 'page') return [];
    if (b.k === 'p') return [new d.Paragraph({ heading: b.h === 1 ? d.HeadingLevel.HEADING_1 : b.h ? d.HeadingLevel.HEADING_2 : undefined, pageBreakBefore: blocks[at - 1]?.k === 'page', keepNext: Boolean(b.h) || keep, alignment: b.center ? A.CENTER : b.right ? A.RIGHT : undefined, indent: b.key ? { left: 100 } : undefined, spacing: { before: b.h ? 140 : !inside && blocks[at - 1]?.k === 'table' ? 120 : 0, after: b.h ? 100 : inside ? 50 : 60 }, children: b.runs.flatMap(r => run(r, size)) })];
    if (b.k === 'qr') return [new d.Paragraph({ alignment: A.CENTER, spacing: { before: 60, after: 20 }, children: [new d.ImageRun({ type: 'png', data: pic, transformation: { width: 68, height: 68 } })] })];
    if (b.k === 'art') return art ? [new d.Paragraph({ alignment: A.CENTER, spacing: { before: 60, after: 80 }, children: [new d.ImageRun({ type: 'jpg', data: art, transformation: { width: 130, height: 130 } })] })] : [];
    if (b.k === 'rule') return Array.from({ length: b.n }, () => new d.Paragraph({ border: { bottom: { style: d.BorderStyle.SINGLE, size: 4, color: '555555', space: 1 }, between: { style: d.BorderStyle.SINGLE, size: 4, color: '555555', space: 1 } }, spacing: { before: 0, after: 0, line: 440, lineRule: d.LineRuleType.EXACT }, children: [new d.TextRun({ text: ' ', font, size: 20 })] }));
    const sum = b.widths.reduce((a, c) => a + c);
    return [new d.Table({
      width: { size: sum, type: d.WidthType.DXA }, columnWidths: b.widths, layout: d.TableLayoutType.FIXED, rows: b.rows.map((row, y) => {
        let x = 0;
        return new d.TableRow({
          tableHeader: b.kind === 'course' && !y, cantSplit: b.kind !== 'course' || !y, height: b.kind === 'sheet' && y ? { value: 560, rule: d.HeightRule.ATLEAST } : undefined, children: row.map((c, i) => {
            const span = 'span' in c ? c.span : 1, w = b.widths.slice(x, x + span).reduce((a, q) => a + q); x += span;
            const inner = turn('blocks' in c ? c.blocks : c, b.kind === 'inner' ? 20 : b.kind === 'course' ? i === 1 && y ? 24 : 21 : 24, pic, art, true, b.kind === 'marks' && y < b.rows.length - 1);
            // The marks stay on one page, together with their heading.
            // Word wants a paragraph at the end of every cell.
            if (!inner.length || inner.at(-1) instanceof d.Table) inner.push(new d.Paragraph({ children: [] }));
            return new d.TableCell({ borders, columnSpan: span > 1 ? span : undefined, width: { size: w, type: d.WidthType.DXA }, margins: { top: 50, bottom: 50, left: b.kind === 'inner' ? 70 : 90, right: b.kind === 'inner' ? 70 : 90 }, children: inner });
          }),
        });
      }),
    }), new d.Paragraph({ spacing: { before: 0, after: 0, line: inside ? 120 : 80, lineRule: d.LineRuleType.EXACT }, children: [] })];
  });
  const pics = await Promise.all(list.map(async x => (await fetch(await qrOf(x.id))).arrayBuffer()));
  // Lessons of one term often share a drawing, and every drawing is made once.
  const made = new Map<string, Promise<ArrayBuffer | null>>(), arts = await Promise.all(list.map(x => { let b: Art | undefined; for (const t of x.plan) if (t.k === 'table') for (const row of t.rows) for (const c of row) b ??= ('blocks' in c ? c.blocks : c).find((q): q is Art => q.k === 'art'); const svg = b ? draw(b) : ''; if (!svg) return null; if (!made.has(svg)) made.set(svg, photo(svg).catch(() => null)); return made.get(svg)! }));
  const children = list.flatMap(({ plan }, n) => [...(n ? [new d.Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0, line: 20, lineRule: d.LineRuleType.EXACT }, children: [] })] : []), ...turn(plan, 24, pics[n], arts[n])]);
  return d.Packer.toBlob(new d.Document({ creator: 'Sabaq-time', title, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 283, right: 283 } } }, children }] }));
}
