// Markdown → on-screen editor, Word (.docx), print and PowerPoint. One parser keeps them identical.
export type Block =
  | { t: 'h'; level: number; text: string }
  | { t: 'p'; text: string }
  | { t: 'img'; id: string; text: string }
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
    const img = /^!\[(.*?)\]\(photo:([\w-]+)\)$/.exec(s), h = /^(#{1,6})\s+(.*)$/.exec(s);
    if (img) out.push({ t: 'img', text: img[1], id: img[2] });
    else if (h) out.push({ t: 'h', level: h[1].length, text: h[2].replace(/\*\*/g, '') });
    else out.push({ t: 'p', text: s.replace(/^[*-]\s+/, '• ') });
  }
  return out;
}
const cell = (s: string) => s.trim().replace(/\|/g, '／').replace(/\n/g, '<br>');
export function toMarkdown(blocks: Block[]) {
  return blocks.map(b => {
    if (b.t === 'h') return '#'.repeat(b.level) + ' ' + b.text.replace(/\n/g, ' ');
    if (b.t === 'img') return `![${b.text.replace(/[\][\n]/g, ' ')}](photo:${b.id})`;
    if (b.t === 'p') return b.text;
    const n = b.rows[0].length, row = (r: string[]) => '| ' + r.map(cell).join(' | ') + ' |', rule = row(Array(n).fill('---'));
    return (b.head ? [row(b.rows[0]), rule, ...b.rows.slice(1).map(row)] : [row(Array(n).fill('')), rule, ...b.rows.map(row)]).join('\n');
  }).join('\n\n');
}
export const runs = (s: string) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(x => x.startsWith('**') && x.endsWith('**') && x.length > 4 ? { b: true, s: x.slice(2, -2) } : { b: false, s: x });
export const isWide = (b: Block[]) => b.some(x => x.t === 'table' && x.rows[0].length >= 5);
export const widths = (n: number) => n === 2 ? [30, 70] : n === 5 ? [14, 30, 24, 18, 14] : n === 7 ? [5, 17, 22, 23, 9, 12, 12] : Array(n).fill(100 / n);
export const fileName = (s: string) => s.replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 90) || 'Sabaq-time';
export const photoUrl = (id: string) => '/api/photo?id=' + encodeURIComponent(id);

export function save(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function loadPhoto(id: string) {
  const r = await fetch(photoUrl(id));
  if (!r.ok) return null;
  const img = await createImageBitmap(await r.blob()), c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  c.getContext('2d')!.drawImage(img, 0, 0);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('photo')), 'image/jpeg', .9));
  return { data: await blob.arrayBuffer(), w: img.width, h: img.height };
}

export async function saveDocx(md: string, title: string) { save(await docxBlob(md, title), fileName(title) + '.docx') }
export async function docxBlob(md: string, title: string) {
  const d = await import('docx'), blocks = parseBlocks(md), wide = isWide(blocks), font = 'Times New Roman';
  const text = (s: string, o: { size?: number; bold?: boolean } = {}) => runs(s).flatMap(r => r.s.split('\n').map((x, i) => new d.TextRun({ text: x, break: i ? 1 : undefined, bold: o.bold || r.b, font, size: o.size || 24 })));
  const line = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' }, borders = { top: line, bottom: line, left: line, right: line }, total = wide ? 14570 : 9638;
  const children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [];
  for (const b of blocks) {
    if (b.t === 'h') children.push(new d.Paragraph({ heading: b.level === 1 ? d.HeadingLevel.HEADING_1 : b.level === 2 ? d.HeadingLevel.HEADING_2 : d.HeadingLevel.HEADING_3, alignment: b.level === 1 ? d.AlignmentType.CENTER : undefined, keepNext: true, spacing: { before: 200, after: 100 }, children: [new d.TextRun({ text: b.text, bold: true, font, color: '000000', size: b.level === 1 ? 28 : b.level === 2 ? 26 : 24 })] }));
    else if (b.t === 'p') children.push(new d.Paragraph({ spacing: { after: 100 }, children: text(b.text) }));
    else if (b.t === 'img') {
      const p = await loadPhoto(b.id);
      if (!p) continue;
      const k = Math.min(420 / p.w, 320 / p.h, 1);
      children.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.ImageRun({ type: 'jpg', data: p.data, transformation: { width: Math.round(p.w * k), height: Math.round(p.h * k) } })] }));
      if (b.text) children.push(new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 160 }, children: text(b.text, { size: 20 }) }));
    } else {
      const w = widths(b.rows[0].length).map(x => Math.round(x * total / 100));
      children.push(new d.Table({
        width: { size: total, type: d.WidthType.DXA }, columnWidths: w, layout: d.TableLayoutType.FIXED,
        rows: b.rows.map((r, i) => new d.TableRow({
          tableHeader: b.head && i === 0,
          children: r.map((c, j) => new d.TableCell({
            borders, width: { size: w[j], type: d.WidthType.DXA }, margins: { top: 60, bottom: 60, left: 90, right: 90 },
            shading: b.head && i === 0 ? { fill: 'EFEFEF', type: d.ShadingType.CLEAR, color: 'auto' } : undefined,
            children: [new d.Paragraph({ children: text(c, { size: wide ? 20 : 22, bold: b.head ? i === 0 : j === 0 }) })],
          })),
        })),
      }), new d.Paragraph({ children: [] }));
    }
  }
  const doc = new d.Document({ creator: 'Sabaq-time', title, sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: wide ? d.PageOrientation.LANDSCAPE : d.PageOrientation.PORTRAIT }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }] });
  return d.Packer.toBlob(doc);
}

export function printDoc(md: string, title: string) {
  const win = window.open('', '_blank');
  if (!win) return false;
  const blocks = parseBlocks(md), doc = win.document, style = doc.createElement('style');
  doc.title = title;
  style.textContent = `@page{size:A4 ${isWide(blocks) ? 'landscape' : 'portrait'};margin:15mm}body{font:12pt/1.4 "Times New Roman",serif;color:#000;margin:24px}h1{font-size:15pt;text-align:center}h2{font-size:13pt;margin:16px 0 8px}h3{font-size:12pt;margin:12px 0 4px}h1,h2,h3{break-after:avoid}p{margin:5px 0;white-space:pre-wrap}figure{text-align:center;margin:12px 0}img{max-width:70%;max-height:90mm}table{width:100%;border-collapse:collapse;margin:8px 0 14px;font-size:10.5pt;table-layout:fixed}td,th{border:1px solid #000;padding:5px 7px;text-align:left;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}th{background:#efefef}@media print{body{margin:0}}`;
  doc.head.append(style);
  const el = (tag: string, s = '') => { const x = doc.createElement(tag); for (const r of runs(s)) { const y = doc.createElement(r.b ? 'b' : 'span'); y.textContent = r.s; x.append(y) } return x };
  for (const b of blocks) {
    if (b.t === 'h') doc.body.append(el('h' + Math.min(3, b.level), b.text));
    else if (b.t === 'p') doc.body.append(el('p', b.text));
    else if (b.t === 'img') { const f = el('figure'), i = doc.createElement('img'); i.src = location.origin + photoUrl(b.id); f.append(i, el('figcaption', b.text)); doc.body.append(f) }
    else {
      const table = doc.createElement('table'), cols = doc.createElement('colgroup');
      widths(b.rows[0].length).forEach(w => { const c = doc.createElement('col'); c.style.width = w + '%'; cols.append(c) });
      table.append(cols);
      b.rows.forEach((r, i) => { const tr = doc.createElement('tr'); r.forEach((c, j) => tr.append(el((b.head ? i === 0 : j === 0) ? 'th' : 'td', c))); table.append(tr) });
      doc.body.append(table);
    }
  }
  doc.close();
  const pending = [...doc.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r }));
  Promise.all(pending).then(() => setTimeout(() => win.print(), 200));
  return true;
}

export type Slide = { title: string; lines: string[]; photo?: string };
/** Slides start at "1-слайд. …" lines or at headings. */
export function toSlides(md: string): Slide[] {
  const out: Slide[] = [];
  for (const b of parseBlocks(md)) {
    const text = b.t === 'table' ? '' : b.text.replace(/\*\*/g, ''), m = /^(?:\d+\s*-\s*слайд|слайд\s*\d+|slide\s*\d+)\s*[.:—–-]*\s*(.*)$/i.exec(text);
    if (b.t === 'h' || m) out.push({ title: m ? m[1] || text : text, lines: [] });
    else {
      if (!out.length) out.push({ title: text || 'Слайд', lines: [] });
      else if (b.t === 'img') out[out.length - 1].photo = b.id;
      else if (b.t === 'table') out[out.length - 1].lines.push(...b.rows.map(r => r.join(' — ').replace(/\n/g, ' ')));
      else out[out.length - 1].lines.push(text.replace(/^•\s*/, ''));
    }
  }
  return out;
}
export async function savePptx(md: string, title: string) {
  const P = (await import('pptxgenjs')).default, deck = new P();
  deck.layout = 'LAYOUT_WIDE';
  for (const [i, s] of toSlides(md).entries()) {
    const p = deck.addSlide(), first = i === 0;
    p.background = { color: first ? '7D1430' : 'FFFFFF' };
    if (!first) p.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.25, fill: { color: '7D1430' } });
    p.addText(s.title, { x: .6, y: first ? 2.2 : .15, w: 12.1, h: first ? 1.8 : .95, fontFace: 'Arial', fontSize: first ? 40 : 28, bold: true, color: 'FFFFFF', valign: 'middle', fit: 'shrink' });
    const photo = s.photo ? await loadPhoto(s.photo) : null;
    if (s.lines.length) p.addText(s.lines.map(x => ({ text: x, options: first ? { breakLine: true } : { bullet: true, breakLine: true } })), { x: .6, y: first ? 4.1 : 1.6, w: photo ? 6.6 : 12.1, h: first ? 2.4 : 5.3, fontFace: 'Arial', fontSize: 20, color: first ? 'FFD98A' : '231015', valign: 'top', paraSpaceAfter: 10, fit: 'shrink' });
    if (photo) {
      const k = Math.min(5.2 / photo.w, 4.8 / photo.h), bytes = new Uint8Array(photo.data);
      let bin = '';
      for (const x of bytes) bin += String.fromCharCode(x);
      p.addImage({ data: 'image/jpeg;base64,' + btoa(bin), x: 7.6, y: 1.8, w: photo.w * k, h: photo.h * k });
    }
  }
  save(await deck.write({ outputType: 'blob' }) as Blob, fileName(title) + '.pptx');
}
