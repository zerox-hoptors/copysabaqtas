// One worksheet on the screen, on paper and in Word. The picture and the words come from shared/sheet.js.
import type { Sheet } from '../shared/sheet.js';
import { subjectArt } from './art';
import { fileName, save } from './export';
import { T } from '../shared/sheettext.js';
import { turned } from '../shared/words.js';
import { lang, say } from './lang';
import css from './sheet.css?raw';

const SITE = 'Sabaq-time', esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FACES = [['#1f9d57', 'M7 14q5 5 10 0'], ['#f0a300', 'M7 15.5h10'], ['#d8412f', 'M7 17q5-5 10 0']].map(([c, d]) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${c}"/><g fill="#fff"><circle cx="8.5" cy="9.5" r="1.5"/><circle cx="15.5" cy="9.5" r="1.5"/></g><path d="${d}" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>`);
/** The sheet in the language of the site. Sheets of Russian and English keep their own language, the teacher's part is translated. */
export const sheetIn = (d: Sheet): Sheet => lang !== 'kk' ? { ...turned(d, say), lang: d.lang === 'kk' ? lang : d.lang, w: { ...d.lang === 'kk' ? T[lang] : d.w, key: say(d.w.key) } } : d;
const headOf = (d: Sheet, p: Sheet['parts'][number]) => p.level ? d.w.level(p.level) : d.w.more, skillOf = (d: Sheet, i: number) => d.w.skill[Math.min(i, 2)];
export const nameOf = (d: Sheet) => `${d.w.sheet}. ${d.topic}`;

export function sheetHtml(d: Sheet, key = true) {
  const { w } = d, room = (p: Sheet['parts'][number]) => p.room === 'grid' ? `<div class="ws-grid" style="height:${p.n! * 5}mm"></div>` : p.room === 'box' ? `<div class="ws-box" style="height:${p.n! * 9}mm"></div>` : `<div class="ws-lines">${'<i></i>'.repeat(p.n!)}</div>`;
  const parts = d.parts.map((p, i) => { const body = `<p class="ws-ask">${esc(p.text)}</p>${p.table ? `<table><colgroup><col><col></colgroup><tr><th>${w.left}</th><th>${w.right}</th></tr>${p.table.map(t => `<tr><td>${esc(t)}</td><td></td></tr>`).join('')}</table><p class="ws-bank">${w.bank}: ${p.bank!.map(b => `<em>${esc(b)}</em>`).join('')}</p>` : room(p)}`;
    return `<section class="ws-part l${p.i}"><header><b>${i + 1}</b><h3>${headOf(d, p)}</h3><i>${skillOf(d, p.i)}</i></header><div class="ws-body">${i ? body : `<div class="ws-flex"><div>${body}</div><img src="${new URL(subjectArt(d.subject), location.href).href}" alt="" width="800" height="600"></div>`}</div></section>` }).join('');
  const test = d.test.length ? `<section class="ws-part l3"><header><b>${d.parts.length + 1}</b><h3>${w.test}</h3><i>${w.skill[3]}</i></header><div class="ws-body"><p class="ws-hint">${w.circle}</p><ol class="ws-test">${d.test.map((q, i) => `<li><p>${i + 1}. ${esc(q.q)}</p>${q.options.map((o, k) => `<span><u>${'ABCD'[k]}</u>${esc(o)}</span>`).join('')}</li>`).join('')}</ol></div></section>` : '';
  return `<article class="ws" lang="${d.lang}"><div class="ws-head"><b>${d.no}</b><div><small>${esc(`${w.sheet} · ${w.grade(d.grade)} · ${d.course}`)}</small><h2>${esc(d.topic)}</h2></div></div><p class="ws-who"><span>${w.name}:</span><span>${w.cls}:</span><span>${w.day}:</span></p>${parts}${test}<section class="ws-end"><h3>${w.reflect}</h3><div>${w.faces.map((f, i) => `<span>${FACES[i]}${f}</span>`).join('')}</div></section>${key ? `<section class="ws-key" lang="${lang}"><h2>${w.key}</h2><p class="ws-hint">${esc(`${d.course}, ${say(d.grade + '-сынып')}. ${d.topic}`)}</p>${d.key.map(([k, t], i) => `<p><b>${i + 1} (${k}):</b> ${esc(t)}</p>`).join('')}</section>` : ''}</article>`;
}
/** Opens the print window, where the sheet can also be kept as PDF. */
export function printSheet(d: Sheet, key = true) {
  const win = window.open('', '_blank'); if (!win) return false;
  win.document.write(`<!doctype html><html lang="${d.lang}"><meta charset="utf-8"><title>${esc(fileName(nameOf(d)))}</title><style>@page{size:A4;margin:12mm 12mm 14mm;@bottom-left{content:"${SITE} · ${esc(d.course)} · ${say(d.grade + '-сынып')}";font:8pt Arial;color:#666}@bottom-right{content:counter(page) " / " counter(pages);font:8pt Arial;color:#666}}body{margin:0}${css}.ws-key{border:0;margin:0;padding:0}</style><body>${sheetHtml(d, key)}</body></html>`);
  win.document.close();
  const go = () => setTimeout(() => win.print(), 150), img = win.document.images[0]; if (!img || img.complete) go(); else img.onload = img.onerror = go;
  return true;
}
const picture = async (subject: string) => { try { const m = await createImageBitmap(await (await fetch(subjectArt(subject))).blob()), c = document.createElement('canvas'); c.width = 480; c.height = 480 * m.height / m.width; c.getContext('2d')!.drawImage(m, 0, 0, c.width, c.height); return { data: await (await new Promise<Blob>((y, n) => c.toBlob(b => b ? y(b) : n(Error()), 'image/jpeg', .85))).arrayBuffer(), ratio: c.height / c.width } } catch { return null } };

/** One sheet or all the sheets of a term in one Word file. */
export async function sheetDocx(list: Sheet[], name: string, key = true) {
  const d = await import('docx'), art = await picture(list[0].subject), W = 10546, font = 'Calibri', none = { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, thin = { style: d.BorderStyle.SINGLE, size: 6, color: 'C3C8D6' }, all = (b: { style: (typeof d.BorderStyle)[keyof typeof d.BorderStyle]; size: number; color: string }) => ({ top: b, bottom: b, left: b, right: b });
  const COLOR = [['127A45', 'E4F5EA'], ['A85600', 'FFF1DC'], ['C2255C', 'FDE8EF'], ['1F56B0', 'E6EFFC']];
  const run = (text: string, o: object = {}) => new d.TextRun({ text, font, size: 23, ...o }), par = (c: InstanceType<typeof d.TextRun | typeof d.ImageRun>[], o: object = {}) => new d.Paragraph({ children: c, ...o });
  const cell = (children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[], width: number, o: object = {}) => new d.TableCell({ children, width: { size: width, type: d.WidthType.DXA }, margins: { top: 70, bottom: 70, left: 130, right: 130 }, verticalAlign: d.VerticalAlign.CENTER, borders: all(none), ...o });
  const table = (rows: InstanceType<typeof d.TableRow>[], cols: number[]) => new d.Table({ rows, columnWidths: cols, width: { size: cols.reduce((a, b) => a + b), type: d.WidthType.DXA }, layout: d.TableLayoutType.FIXED }), row = (children: InstanceType<typeof d.TableCell>[], o: object = {}) => new d.TableRow({ children, cantSplit: true, ...o }), fill = (c: string) => ({ shading: { type: d.ShadingType.CLEAR, fill: c, color: 'auto' } });
  const gap = (n = 120) => par([], { spacing: { before: 0, after: 0, line: n, lineRule: d.LineRuleType.EXACT } }), body: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [];
  const bar = (n: number, title: string, skill: string, [dark, light]: string[]) => table([row([cell([par([run(String(n), { bold: true, color: 'FFFFFF' })], { alignment: d.AlignmentType.CENTER, keepNext: true })], 620, fill(dark)), cell([par([run(title, { bold: true, color: dark, size: 24 })], { keepNext: true })], W - 3120, fill(light)), cell([par([run(skill.toUpperCase(), { bold: true, color: dark, size: 17 })], { alignment: d.AlignmentType.RIGHT, keepNext: true })], 2500, fill(light))])], [620, W - 3120, 2500]);
  list.forEach((s, at) => {
    const { w } = s;
    body.push(par([], { pageBreakBefore: at > 0, spacing: { before: 0, after: 0, line: 20, lineRule: d.LineRuleType.EXACT } }), table([row([cell([par([run(String(s.no), { bold: true, size: 38, color: '15151D' })], { alignment: d.AlignmentType.CENTER })], 1100, fill('FFD21F')), cell([par([run(`${w.sheet} · ${w.grade(s.grade)} · ${s.course}`, { size: 17, color: 'E3E5EC' })]), new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, spacing: { before: 0, after: 0 }, children: [run(s.topic, { bold: true, size: 30, color: 'FFFFFF' })] })], W - 1100, fill('15151D'))])], [1100, W - 1100]),
      par([run(`${w.name}: ${'_'.repeat(38)}   ${w.cls}: ${'_'.repeat(9)}   ${w.day}: ${'_'.repeat(11)}`, { size: 21 })], { spacing: { before: 220, after: 160 } }));
    s.parts.forEach((p, i) => {
      body.push(bar(i + 1, headOf(s, p), skillOf(s, p.i), COLOR[p.i]));
      const text = par([run(p.text, { bold: true })], { keepNext: true, spacing: { before: 80, after: 80 } });
      if (!i && art) { const pw = 2300; body.push(table([row([cell([text], W - pw), cell([par([new d.ImageRun({ type: 'jpg', data: art.data, transformation: { width: 135, height: Math.round(135 * art.ratio) } })], { alignment: d.AlignmentType.RIGHT, keepNext: true })], pw)])], [W - pw, pw])) } else body.push(text);
      if (p.table) body.push(table([row([w.left, w.right].map((x, k) => cell([par([run(x, { bold: true })], { keepNext: true })], k ? 3800 : W - 3800, { borders: all(thin), ...fill('EEF1F6') }))), ...p.table.map(t => row([cell([par([run(t)])], W - 3800, { borders: all(thin) }), cell([par([])], 3800, { borders: all(thin) })]))], [W - 3800, 3800]), par([run(`${w.bank}: `, { bold: true }), run(p.bank!.join('  ·  '))], { spacing: { before: 100 } }));
      else if (p.room === 'grid') { const n = 37, c = Math.floor(W / n); body.push(table(Array.from({ length: p.n! }, () => row(Array.from({ length: n }, () => cell([par([], { spacing: { line: 200, lineRule: d.LineRuleType.EXACT } })], c, { borders: all({ ...thin, size: 4, color: 'CDD3E0' }), margins: { top: 0, bottom: 0, left: 0, right: 0 } })), { height: { value: c, rule: d.HeightRule.EXACT } })), Array(n).fill(c))) }
      else body.push(table(p.room === 'box' ? [row([cell([par([])], W, { borders: all({ ...thin, style: d.BorderStyle.DASHED }) })], { height: { value: p.n! * 500, rule: d.HeightRule.EXACT } })] : Array.from({ length: p.n! }, () => row([cell([par([])], W, { borders: { ...all(none), bottom: thin } })], { height: { value: 500, rule: d.HeightRule.EXACT } })), [W]));
      body.push(gap(200));
    });
    if (s.test.length) {
      const half = W / 2, one = (i: number) => s.test[i] ? [par([run(`${i + 1}. ${s.test[i].q}`, { bold: true })], { keepNext: true }), ...s.test[i].options.map((o, k) => par([run('ⒶⒷⒸⒹ'[k] + '  ', { font: 'Segoe UI Symbol' }), run(o)], { spacing: { before: 40 }, keepNext: k < 3 }))] : [par([])], rows = [];
      for (let i = 0; i < s.test.length; i += 2) rows.push(row([cell(one(i), half, { verticalAlign: d.VerticalAlign.TOP }), cell(one(i + 1), half, { verticalAlign: d.VerticalAlign.TOP })]));
      // A heading must not stay alone at the foot of a page that the three levels have filled.
      if (s.parts.reduce((n, p) => n + (p.n || 5), 0) > 11) body.push(par([], { pageBreakBefore: true, spacing: { before: 0, after: 0, line: 20, lineRule: d.LineRuleType.EXACT } }));
      body.push(bar(s.parts.length + 1, w.test, w.skill[3], COLOR[3]), par([run(w.circle, { color: '5B6070', size: 20 })], { spacing: { before: 60 }, keepNext: true }), table(rows, [half, half]), gap(200));
    }
    body.push(table([row([cell([par([run(w.reflect, { bold: true })]), par([run(w.faces.map((f, i) => `${['☺', '😐', '☹'][i]} ${f}  ☐`).join('            '))], { spacing: { before: 60 } })], W, { borders: all(thin) })])], [W]));
    if (key) body.push(par([run(w.key, { bold: true, size: 30 })], { pageBreakBefore: true, spacing: { after: 60 } }), par([run(`${s.course}, ${say(s.grade + '-сынып')}. ${s.topic}`, { color: '5B6070', size: 20 })], { spacing: { after: 100 } }), ...s.key.map(([k, t], i) => par([run(`${i + 1} (${k}): `, { bold: true }), run(t)], { spacing: { after: 100 } })));
  });
  const s = list[0], foot = new d.Footer({ children: [new d.Paragraph({ tabStops: [{ type: d.TabStopType.RIGHT, position: W }], children: [run(`${SITE} · ${s.course} · ${say(s.grade + '-сынып')}`, { size: 16, color: '666666' }), new d.TextRun({ font, size: 16, color: '666666', children: ['\t', d.PageNumber.CURRENT, ' / ', d.PageNumber.TOTAL_PAGES] })] })] });
  const doc = new d.Document({ creator: SITE, title: name, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 680, bottom: 680, left: 680, right: 680, footer: 340 } } }, footers: { default: foot }, children: body }] });
  save(await d.Packer.toBlob(doc), fileName(name) + '.docx');
}
