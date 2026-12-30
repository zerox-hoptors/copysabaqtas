import { saw } from './seen';
import { say as turn } from './lang';
/** `own` is a document that stays in the language it is written in. */
const same = (s: string) => s;
// Markdown → screen, Word (.docx) and print. One parser keeps them identical.
export type Block =
  | { t: 'h'; level: number; text: string }
  | { t: 'p'; text: string }
  /** Room for a written answer: ruled lines, an empty box, and the start of a new page. */
  | { t: 'lines'; n: number } | { t: 'box'; n: number } | { t: 'page'; n: number }
  | { t: 'table'; head: boolean; rows: string[][] };

export function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r/g, '').split('\n'), out: Block[] = [];
  const isRow = (s: string) => s.startsWith('|') && s.endsWith('|') && s.length > 1;
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i].trim();
    if (!s || /^(-{3,}|\*{3,})$/.test(s)) continue;
    if (isRow(s)) {
      let rows: string[][] = [];
      for (; i < lines.length && isRow(lines[i].trim()); i++) {
        const c = lines[i].trim().slice(1, -1).split('|').map(x => x.trim().replace(/<br\s*\/?>/gi, '\n'));
        if (!c.every(x => /^:?-{3,}:?$/.test(x))) rows.push(c);
      }
      i--;
      const n = Math.max(0, ...rows.map(r => r.length));
      rows = rows.map(r => [...r, ...Array(n - r.length).fill('')]);
      const head = Boolean(rows[0]?.some(Boolean));
      if (!head) rows = rows.slice(1);
      if (rows.length) out.push({ t: 'table', head, rows });
      continue;
    }
    const room = /^\[\[(жол|орын|бет)(?::(\d{1,2}))?\]\]$/.exec(s);
    if (room) { out.push({ t: room[1] === 'жол' ? 'lines' : room[1] === 'орын' ? 'box' : 'page', n: Math.max(1, Math.min(20, Number(room[2]) || 1)) }); continue }
    const h = /^(#{1,6})\s+(.*)$/.exec(s);
    if (h) out.push({ t: 'h', level: h[1].length, text: h[2].replace(/\*\*/g, '') });
    else out.push({ t: 'p', text: s.replace(/^[*-]\s+/, '• ') });
  }
  return out;
}
export const runs = (s: string) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(x => x.startsWith('**') && x.endsWith('**') && x.length > 4 ? { b: true, s: x.slice(2, -2) } : { b: false, s: x });
/** ҚМЖ keeps the look of the teacher's own model: upright page, its fonts and column widths. */
export const isPlan = (b: Block[]) => b[0]?.t === 'h' && b[0].text === 'Қысқа мерзімді сабақ жоспары';
/** A test has room for answers; it is printed upright, the way it is handed out. */
export const isExam = (b: Block[]) => b.some(x => x.t === 'lines' || x.t === 'box');
export const isWide = (b: Block[]) => !isPlan(b) && !isExam(b) && b.some(x => x.t === 'table' && x.rows[0].length >= 5);
export const widths = (n: number, plan = false, last = '', exam = false) => exam && n === 6 ? [15, 20, 21, 20, 15, 9] : exam && n === 5 ? [14, 35, 20, 20, 11] : exam && n === 4 ? [28, 14, 47, 11] : plan ? n === 5 ? [16, 27, 24, 19, 14] : n === 2 ? /^(Балл|Иә)/.test(last) ? [80, 20] : [45, 55] : n === 3 ? /балым/.test(last) ? [40, 30, 30] : [24, 40, 36] : Array(n).fill(100 / n) : n === 2 ? [30, 70] : n === 5 ? [14, 30, 24, 18, 14] : n === 7 ? [5, 17, 22, 23, 9, 12, 12] : Array(n).fill(100 / n);
export const fileName = (s: string) => s.replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 90) || 'Sabaq-time';

export function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click(); saw('file');
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function saveDocx(md: string, title: string, own = false) { const say = own ? same : turn; save(await docxBlob(md, say(title), own), fileName(say(title)) + '.docx') }
export async function docxBlob(md: string, title: string, own = false) {
  const say = own ? same : turn;
  const d = await import('docx'), blocks = parseBlocks(md), wide = isWide(blocks), plan = isPlan(blocks), font = plan ? 'Calibri' : 'Times New Roman', headFont = plan ? 'Georgia' : font;
  const text = (s: string, o: { size?: number; bold?: boolean } = {}) => runs(say(s)).flatMap(r => r.s.split('\n').map((x, i) => new d.TextRun({ text: x, break: i ? 1 : undefined, bold: o.bold || r.b, font, size: o.size || (plan ? 22 : 24) })));
  const line = { style: d.BorderStyle.SINGLE, size: 4, color: plan ? 'BFBFBF' : '000000' }, borders = { top: line, bottom: line, left: line, right: line }, total = wide ? 14570 : plan ? 9360 : 9638;
  const children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [];
  for (const [at, b] of blocks.entries()) {
    if (b.t === 'h' && plan) children.push(new d.Paragraph({ heading: b.level === 1 ? d.HeadingLevel.HEADING_1 : d.HeadingLevel.HEADING_2, pageBreakBefore: b.level === 1 && at > 0, keepNext: true, spacing: { before: 360, after: 120 }, children: [new d.TextRun({ text: say(b.text), font: headFont, color: '000000', bold: false, size: b.level === 1 ? 44 : 32 })] }));
    else if (b.t === 'h') children.push(new d.Paragraph({ heading: b.level === 1 ? d.HeadingLevel.HEADING_1 : b.level === 2 ? d.HeadingLevel.HEADING_2 : d.HeadingLevel.HEADING_3, alignment: b.level === 1 ? d.AlignmentType.CENTER : undefined, keepNext: true, spacing: { before: 200, after: 100 }, children: [new d.TextRun({ text: say(b.text), bold: true, font, color: '000000', size: b.level === 1 ? 28 : b.level === 2 ? 26 : 24 })] }));
    else if (b.t === 'p') children.push(new d.Paragraph({ keepNext: ['box', 'lines'].includes(blocks[at + 1]?.t), spacing: { after: 100 }, children: text(b.text) }));
    else if (b.t === 'page') children.push(new d.Paragraph({ children: [new d.PageBreak()] }));
    // One narrow table row for every ruled line keeps the lines at one distance in Word and in LibreOffice.
    else if (b.t === 'lines') children.push(new d.Table({ width: { size: total, type: d.WidthType.DXA }, columnWidths: [total], layout: d.TableLayoutType.FIXED, rows: Array.from({ length: b.n }, () => new d.TableRow({ height: { value: 480, rule: d.HeightRule.EXACT }, children: [new d.TableCell({ borders: { top: { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: d.BorderStyle.SINGLE, size: 4, color: '808080' } }, width: { size: total, type: d.WidthType.DXA }, children: [new d.Paragraph({ children: [] })] })] })) }), new d.Paragraph({ children: [] }));
    else if (b.t === 'box') children.push(new d.Table({ width: { size: total, type: d.WidthType.DXA }, columnWidths: [total], layout: d.TableLayoutType.FIXED, rows: [new d.TableRow({ cantSplit: true, height: { value: b.n * 480, rule: d.HeightRule.ATLEAST }, children: [new d.TableCell({ borders, width: { size: total, type: d.WidthType.DXA }, children: [new d.Paragraph({ children: [] })] })] })] }), new d.Paragraph({ children: [] }));
    else {
      const w = widths(b.rows[0].length, plan, b.rows[0].at(-1), isExam(blocks)).map(x => Math.round(x * total / 100));
      children.push(new d.Table({
        width: { size: total, type: d.WidthType.DXA }, columnWidths: w, layout: d.TableLayoutType.FIXED,
        rows: b.rows.map((r, i) => new d.TableRow({
          tableHeader: b.head && i === 0, cantSplit: plan ? b.rows[0].length < 5 : isExam(blocks),
          children: r.map((c, j) => new d.TableCell({
            borders, width: { size: w[j], type: d.WidthType.DXA }, margins: { top: 60, bottom: 60, left: 90, right: 90 },
            shading: b.head && i === 0 ? { fill: plan ? 'F2F2F2' : 'EFEFEF', type: d.ShadingType.CLEAR, color: 'auto' } : undefined,
            children: [new d.Paragraph({ keepNext: r.length === 3 && isExam(blocks) && i < b.rows.length - 1, children: text(c, { size: wide || plan ? 20 : 22, bold: b.head ? i === 0 && !plan : j === 0 }) })],
          })),
        })),
      // A full-height line after the last table could open an empty page.
      }), new d.Paragraph({ children: [], ...(at === blocks.length - 1 ? { spacing: { before: 0, after: 0, line: 20, lineRule: d.LineRuleType.EXACT } } : {}) }));
    }
  }
  const doc = new d.Document({ creator: 'Sabaq-time', title, sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: wide ? d.PageOrientation.LANDSCAPE : d.PageOrientation.PORTRAIT }, margin: plan ? { top: 1440, bottom: 1440, left: 1273, right: 1273 } : isExam(blocks) ? { top: 880, bottom: 680, left: 1134, right: 1134 } : { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, ...(plan ? { footers: { default: new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.RIGHT, children: [new d.TextRun({ font, size: 16, color: '808080', children: [d.PageNumber.CURRENT, ' / ', d.PageNumber.TOTAL_PAGES] })] })] }) } } : {}), children }] });
  return d.Packer.toBlob(doc);
}

export function printDoc(md: string, title: string, own = false) {
  const say = own ? same : turn;
  const win = window.open('', '_blank');
  if (!win) return false;
  saw('file');
  const blocks = parseBlocks(md), doc = win.document, style = doc.createElement('style');
  doc.title = say(title);
  style.textContent = `@page{size:A4 ${isWide(blocks) ? 'landscape' : 'portrait'};margin:15mm}h1{break-before:page}h1:first-child{break-before:auto}body{font:12pt/1.4 "Times New Roman",serif;color:#000;margin:24px}h1{font-size:15pt;text-align:center}h2{font-size:13pt;margin:16px 0 8px}h3{font-size:12pt;margin:12px 0 4px}h1,h2,h3{break-after:avoid}p{margin:5px 0;white-space:pre-wrap}figure{text-align:center;margin:12px 0}img{max-width:70%;max-height:90mm}table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:10.5pt;table-layout:fixed}td,th{border:1px solid #000;padding:5px 7px;text-align:left;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#efefef}.page{break-after:page}.box{border:1px solid #000;margin:6px 0 14px;break-inside:avoid}p:has(+.box),p:has(+.lines){break-after:avoid}.lines{margin:0 0 12px}.lines i{display:block;height:8.5mm;border-bottom:1px solid #777;break-inside:avoid}@media print{body{margin:0}}`;
  doc.head.append(style);
  const el = (tag: string, s = '') => { const x = doc.createElement(tag); for (const r of runs(say(s))) { const y = doc.createElement(r.b ? 'b' : 'span'); y.textContent = r.s; x.append(y) } return x };
  for (const b of blocks) {
    if (b.t === 'h') doc.body.append(el('h' + Math.min(3, b.level), b.text));
    else if (b.t === 'p') doc.body.append(el('p', b.text));
    else if (b.t === 'page') doc.body.append(Object.assign(el('div'), { className: 'page' }));
    else if (b.t === 'box') { const x = el('div'); x.className = 'box'; x.style.height = b.n * 8.5 + 'mm'; doc.body.append(x) }
    else if (b.t === 'lines') { const x = el('div'); x.className = 'lines'; for (let i = 0; i < b.n; i++) x.append(el('i')); doc.body.append(x) }
    else {
      const table = doc.createElement('table'), cols = doc.createElement('colgroup');
      widths(b.rows[0].length, isPlan(blocks), b.rows[0].at(-1), isExam(blocks)).forEach(w => { const c = doc.createElement('col'); c.style.width = w + '%'; cols.append(c) });
      table.append(cols);
      b.rows.forEach((r, i) => { const tr = doc.createElement('tr'); r.forEach((c, j) => tr.append(el((b.head ? i === 0 : j === 0) ? 'th' : 'td', c))); table.append(tr) });
      doc.body.append(table);
    }
  }
  doc.close();
  setTimeout(() => win.print(), 200);
  return true;
}

