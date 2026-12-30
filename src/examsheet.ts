// A БЖБ or ТЖБ as it is handed out: two variants, a score table, ticked descriptors, room to solve, and the teacher's help sheet.
import type { Exam } from '../shared/exam.js';
import { fileName, runs, save } from './export';
import { turned } from '../shared/words.js';
import { lang, say } from './lang';
import css from './examsheet.css?raw';

type Task = Exam['tasks'][number];
const SITE = 'Sabaq-time';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rich = (s: string) => runs(s).map(r => r.b ? `<b>${esc(r.s)}</b>` : esc(r.s)).join('');
const W = {
  kk: { grade: (g: number) => `${g}-сынып`, min: 'минут', mark: 'балл', b: (n: string) => `«${n}» бөлімі бойынша жиынтық бағалау`, t: (q: number) => `${q}-тоқсан бойынша жиынтық бағалау`, a: 'аралық бағалау', v: 'нұсқа', name: 'Аты-жөні', cls: 'Сыныбы', day: 'Күні', fill: 'Мұғалім толтырады', all: 'Барлығы', given: 'Берілгені', way: 'Шешуі', ans: 'Жауабы', head: ['Тапсырманы орындаңыз', 'Сұраққа жауап беріңіз', 'Толық жауап беріңіз', 'Есепті шығарыңыз', 'Мәтінмен жұмыс', 'Жазылым'], nth: 'жауап' },
  ru: { grade: (g: number) => `${g} класс`, min: 'минут', mark: 'б.', b: (n: string) => `Суммативное оценивание за раздел «${n}»`, t: (q: number) => `Суммативное оценивание за ${q} четверть`, a: 'промежуточное оценивание', v: 'вариант', name: 'Имя, фамилия', cls: 'Класс', day: 'Дата', fill: 'Заполняет учитель', all: 'Всего', given: 'Дано', way: 'Решение', ans: 'Ответ', head: ['Выполните задание', 'Ответьте на вопрос', 'Дайте развёрнутый ответ', 'Решите задачу', 'Работа с текстом', 'Письмо'], nth: 'ответ' },
  en: { grade: (g: number) => `Grade ${g}`, min: 'minutes', mark: 'marks', b: (n: string) => `Summative assessment for the unit “${n}”`, t: (q: number) => `Summative assessment for term ${q}`, a: 'interim assessment', v: 'variant', name: 'Name', cls: 'Class', day: 'Date', fill: 'Teacher only', all: 'Total', given: 'Given', way: 'Solution', ans: 'Answer', head: ['Do the task', 'Answer the question', 'Give a full answer', 'Solve the problem', 'Reading', 'Writing'], nth: 'answer' },
};
const words = (e: Exam) => W[e.lang as keyof typeof W] ?? W.kk;
export const minutes = (e: Exam) => e.kind === 'ТЖБ' ? 40 : 20;
/** The test in the language of the site. Papers of Russian and English keep their own language. */
export const examIn = (e: Exam): Exam => lang === 'ru' ? { ...turned(e, say), lang: e.lang === 'kk' ? 'ru' : e.lang } : e;
const no = (e: Exam) => e.l.no ? ` (${say(e.kind)} №${e.l.no})` : ` (${say(e.kind)})`;
const title = (e: Exam) => e.kind === 'ТЖБ' ? words(e).t(e.l.term) + no({ ...e, l: { ...e.l, no: undefined } }) : words(e).b(e.l.section ?? '') + no(e);
export const nameOf = (e: Exam) => `${say(e.kind)}${e.l.no ? ' №' + e.l.no : ''}. ${e.l.course}, ${say(e.l.grade + '-сынып')}, ${e.l.kind === 't' ? say(e.l.term + '-тоқсан') : e.l.section}`;

/** «**Тақырып: X.** question» is shown as a heading and the question under it. */
function split(e: Exam, t: Task) {
  const m = /^\*\*[^*:]+: ([^*]+?)\.\*\*\s*([\s\S]*)$/.exec(t.text), w = words(e);
  return { head: m ? m[1] : w.head[t.typeNo] ?? w.head[1], body: m ? m[2] : t.text };
}
/** What the pupil may read under a task: what earns the mark, never the answer itself. */
export function hints(e: Exam, t: Task) {
  const cut = t.descriptors.map(d => d.text.replace(/:(\s[\s\S]*)?$/, '').replace(/^\d\)\s*/, '').trim()), count = new Map<string, number>(), seen = new Map<string, number>();
  for (const c of cut) count.set(c, (count.get(c) ?? 0) + 1);
  return cut.map((c, i) => { const n = (seen.get(c) ?? 0) + 1; seen.set(c, n); return { text: count.get(c)! > 1 ? `${n}-${words(e).nth}: ${c}` : c, points: t.descriptors[i].points }; });
}
/** How many ruled lines a written answer gets. */
const lines = (t: Task) => t.space ? Number(/:(\d+)/.exec(t.space)?.[1] ?? 6) : t.typeNo === 5 ? 10 : Math.min(9, Math.max(2, t.points + (t.typeNo === 2 ? 2 : 0)));
const levels = (max: number) => { const low = Math.floor(max * .4), high = Math.ceil(max * .85); return `0–${low} – ${say('төмен')}, ${low + 1}–${high - 1} – ${say('орта')}, ${high}–${max} – ${say('жоғары')}`; };
function paper(e: Exam, variant: number) {
  const w = words(e), head = `<div class="xm-top"><div><small>${esc(`${w.grade(e.l.grade)} · ${e.l.course} · ${minutes(e)} ${w.min} · ${e.max} ${w.mark}`)}</small><h2>${esc(title(e))}</h2></div><b><big>${variant}</big>${w.v}</b></div><p class="xm-who"><span>${w.name}:</span><span>${w.cls}:</span><span>${w.day}:</span></p>
  <table class="xm-score"><tr><th rowspan="2">${w.fill}</th>${e.tasks.map((_, i) => `<th>№${i + 1}</th>`).join('')}<th>${w.all}</th></tr><tr>${e.tasks.map(t => `<td>/ ${t.points}</td>`).join('')}<td>/ ${e.max}</td></tr></table>`;
  const task = (i: number) => {
    const t = e.tasks[i], s = split(e, t), room = t.work
      ? `<div class="xm-solve"><div><b>${w.given}:</b><i></i><i></i><i></i><i></i></div><div><b>${w.way}:</b><u></u><p><b>${w.ans}:</b></p></div></div>`
      : `<div class="xm-lines">${'<i></i>'.repeat(lines(t))}</div>`;
    return `<section class="xm-task"><header><b>${i + 1}</b><h3>${esc(s.head)}</h3><span><i></i>/ ${t.points} ${w.mark}</span></header><p class="xm-ask">${rich(s.body)}</p>${room}<ul class="xm-desc">${hints(e, t).map(d => `<li>${esc(d.text)} <b>– ${d.points} ${w.mark}</b></li>`).join('')}</ul></section>`;
  };
  return `<div class="xm-page v${variant}">${head}${e.tasks.map((_, i) => task(i)).join('')}</div>`;
}

const MARK = lang === 'ru' ? 'б.' : 'балл', RULE = 'Балл оқушы парағындағы дескрипторлар бойынша қойылады. Мағынасы дұрыс басқа жауап та қабылданады.';
const helpLine = (e: Exam) => `${say('Мұғалімге арналған')} · ${say(e.l.grade + '-сынып')} · ${e.l.course} · ${say(e.l.term + '-тоқсан')} · ${minutes(e)} минут`, helpName = (e: Exam) => `${nameOf(e)} – ${say('көмек парағы')}`;
/** The help sheet: what is checked, the answers of both variants side by side and how marks are read. */
function help(list: Exam[]) {
  const e = list[0], goals = [...new Set(list.flatMap(x => x.tasks.map(t => t.objective)).filter(Boolean))], rows = Math.max(...list.map(x => x.tasks.length));
  const cell = (x: Exam, i: number) => { const t = x.tasks[i]; return t ? `<td><small>${rich(split(x, t).body.slice(0, 140))}${split(x, t).body.length > 140 ? '…' : ''}</small><br>${rich(t.answer)}<br><em>${hints(x, t).map(d => esc(`${d.text} – ${d.points}`)).join('<br>')}</em></td>` : '<td></td>'; };
  const calc = e.tasks.some(t => t.work);
  return `<div class="xm-page xm-help" lang="${lang}"><small>${esc(helpLine(e))}</small><h2>${esc(helpName(e))}</h2><h3>${say('Тексерілетін оқу мақсаттары')}</h3><ul>${goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
  <table><tr><th>${say('Тапсырма')}</th>${list.map((_, i) => `<th class="v${i + 1}">${say(`${i + 1}-нұсқа`)}</th>`).join('')}</tr>${Array.from({ length: rows }, (_, i) => `<tr><th>№${i + 1}<br>${list[0].tasks[i]?.points ?? list[1]?.tasks[i]?.points} ${MARK}</th>${list.map(x => cell(x, i)).join('')}</tr>`).join('')}</table>
  <h3>${say('Балл қою')}</h3><ul><li>${say(RULE)}</li><li>${say('Барлығы')}: ${e.tasks.map(t => t.points).join(' + ')} = <b>${e.max} ${MARK}</b>. ${say('Деңгейлер')}: ${levels(e.max)}.</li></ul>
  <h3>${say('Тексергенде назар аударыңыз')}</h3><ul>${(calc ? ['Өлшем бірліктерін ХБЖ-ға айналдыруды және жауаптағы бірлікті тексеріңіз.', 'Жауап дұрыс, бірақ шешу жолы көрсетілмесе, тек жауаптың балы беріледі.'] : ['Жауап толық сөйлеммен жазылғанын тексеріңіз.', 'Бір дескриптор үшін балл бір рет қана беріледі.']).map(x => `<li>${say(x)}</li>`).join('')}</ul></div>`;
}

export const examHtml = (list: Exam[], key = true) => `<article class="xm" lang="${list[0].lang}">${list.map((e, i) => paper(e, i + 1)).join('')}${key ? help(list) : ''}</article>`;

/** Opens the print window, where the test can also be kept as PDF. */
export function printExam(list: Exam[], key = true) {
  const win = window.open('', '_blank'); if (!win) return false;
  win.document.write(`<!doctype html><html lang="${list[0].lang}"><meta charset="utf-8"><title>${esc(fileName(nameOf(list[0])))}</title><style>@page{size:A4;margin:12mm}body{margin:0}${css}</style><body>${examHtml(list, key)}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 200);
  return true;
}

export async function examDocx(list: Exam[], key = true) {
  const d = await import('docx'), font = 'Calibri', Wd = 10546, none = { style: d.BorderStyle.NONE, size: 0, color: 'auto' }, line = (color: string) => ({ style: d.BorderStyle.SINGLE, size: 6, color }), all = (b: { style: (typeof d.BorderStyle)[keyof typeof d.BorderStyle]; size: number; color: string }) => ({ top: b, bottom: b, left: b, right: b });
  type Block = InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>;
  const run = (text: string, o: object = {}) => new d.TextRun({ text, font, size: 22, ...o });
  const rich2 = (s: string, o: object = {}) => runs(s).flatMap(r => r.s.split('\n').map((x, i) => new d.TextRun({ text: x, font, size: 22, ...o, ...(r.b ? { bold: true } : {}), ...(i ? { break: 1 } : {}) })));
  const par = (c: InstanceType<typeof d.TextRun>[], o: object = {}) => new d.Paragraph({ children: c, ...o });
  const fill = (c: string) => ({ shading: { type: d.ShadingType.CLEAR, fill: c, color: 'auto' } });
  const cell = (children: Block[], width: number, o: object = {}) => new d.TableCell({ children, width: { size: width, type: d.WidthType.DXA }, margins: { top: 60, bottom: 60, left: 110, right: 110 }, verticalAlign: d.VerticalAlign.CENTER, borders: all(none), ...o });
  const table = (rows: InstanceType<typeof d.TableRow>[], cols: number[]) => new d.Table({ rows, columnWidths: cols, width: { size: cols.reduce((a, b) => a + b), type: d.WidthType.DXA }, layout: d.TableLayoutType.FIXED });
  const row = (children: InstanceType<typeof d.TableCell>[], o: object = {}) => new d.TableRow({ children, cantSplit: true, ...o });
  const gap = () => par([], { spacing: { before: 0, after: 0, line: 160, lineRule: d.LineRuleType.EXACT } });
  const tight = { spacing: { before: 0, after: 0 } };
  const body: Block[] = [];
  list.forEach((e, v) => {
    const w = words(e), [dark, light] = v ? ['0F6E62', 'E3F3F0'] : ['1F5FA8', 'E6F0FA'], n = e.tasks.length, first = 2100, each = Math.floor((Wd - first) / (n + 1)), cols = [first, ...Array(n).fill(each), Wd - first - each * n];
    body.push(par([], { pageBreakBefore: v > 0, spacing: { before: 0, after: 0, line: 20, lineRule: d.LineRuleType.EXACT } }),
      table([row([cell([par([run(`${w.grade(e.l.grade)} · ${e.l.course} · ${minutes(e)} ${w.min} · ${e.max} ${w.mark}`, { bold: true, color: dark, size: 18 })]), new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, ...tight, children: [run(title(e), { bold: true, size: 30, color: '15151D' })] })], Wd - 1300), cell([par([run(String(v + 1), { bold: true, size: 44, color: 'FFFFFF' })], { alignment: d.AlignmentType.CENTER }), par([run(w.v, { bold: true, size: 18, color: 'FFFFFF' })], { alignment: d.AlignmentType.CENTER })], 1300, fill(dark))])], [Wd - 1300, 1300]),
      par([run(`${w.name}: ${'_'.repeat(38)}   ${w.cls}: ${'_'.repeat(8)}   ${w.day}: ${'_'.repeat(10)}`, { size: 21 })], { spacing: { before: 200, after: 140 } }));
    const mid = (s: string, o: object = {}) => [par([run(s, { size: 19, ...o })], { alignment: d.AlignmentType.CENTER })], edge = all(line('9FB8D4'));
    body.push(table([row([cell([par([run(w.fill, { size: 19 })])], first, { rowSpan: 2, borders: edge }), ...e.tasks.map((_, i) => cell(mid(`№${i + 1}`, { bold: true }), cols[i + 1], { borders: edge, ...fill(light) })), cell(mid(w.all, { bold: true }), cols[n + 1], { borders: edge, ...fill(light) })]), row([...e.tasks.map((t, i) => cell(mid(`/ ${t.points}`), cols[i + 1], { borders: edge })), cell(mid(`/ ${e.max}`), cols[n + 1], { borders: edge })])], cols), gap());
    e.tasks.forEach((t, i) => {
      const s = split(e, t);
      body.push(table([row([cell([par([run(String(i + 1), { bold: true, color: 'FFFFFF' })], { alignment: d.AlignmentType.CENTER, keepNext: true })], 560, fill(dark)), cell([par([run(s.head, { bold: true, color: dark, size: 24 })], { keepNext: true })], Wd - 2560), cell([par([run(`____ / ${t.points} ${w.mark}`, { bold: true })], { alignment: d.AlignmentType.RIGHT, keepNext: true })], 2000)])], [560, Wd - 2560, 2000]),
        par(rich2(s.body), { keepNext: true, spacing: { before: 80, after: 80 } }));
      if (t.work) {
        const L = 2400, R = Wd - L, grid = 24, c = Math.floor((R - 220) / grid);
        const small = () => table(Array.from({ length: 8 }, () => row(Array.from({ length: grid }, () => cell([par([], { spacing: { line: 200, lineRule: d.LineRuleType.EXACT } })], c, { borders: all({ style: d.BorderStyle.SINGLE, size: 4, color: 'D5DCE8' }), margins: { top: 0, bottom: 0, left: 0, right: 0 } })), { height: { value: c, rule: d.HeightRule.EXACT } })), Array(grid).fill(c));
        body.push(table([row([cell([par([run(`${w.given}:`, { bold: true, color: dark })]), ...Array.from({ length: 4 }, () => par([run('_'.repeat(18), { color: '808897' })], { spacing: { before: 260 } }))], L, { borders: edge, verticalAlign: d.VerticalAlign.TOP }), cell([par([run(`${w.way}:`, { bold: true, color: dark })]), small(), par([run(`${w.ans}: ${'_'.repeat(34)}`, { bold: true, color: dark })], { spacing: { before: 100 } })], R, { borders: edge, verticalAlign: d.VerticalAlign.TOP })])], [L, R]));
      } else body.push(table(Array.from({ length: lines(t) }, () => row([cell([par([])], Wd, { borders: { ...all(none), bottom: line('8A93A6') } })], { height: { value: 420, rule: d.HeightRule.EXACT } })), [Wd]));
      body.push(par(hints(e, t).flatMap((h, k) => [run(`${k ? '     ' : ''}☐ ${h.text} `, { size: 18 }), run(`– ${h.points} ${w.mark}`, { size: 18, bold: true })]), { ...fill(light), spacing: { before: 100, after: 120 } }), gap());
    });
  });
  if (key) {
    const e = list[0], edge = all(line('9FB0C8')), goals = [...new Set(list.flatMap(x => x.tasks.map(t => t.objective)).filter(Boolean))], first = 1500, each = Math.floor((Wd - first) / list.length), cols = [first, ...list.map(() => each)];
    body.push(par([run(helpLine(e), { bold: true, size: 18, color: '1F5FA8' })], { pageBreakBefore: true }), par([run(helpName(e), { bold: true, size: 30 })], { spacing: { after: 100 } }), par([run(say('Тексерілетін оқу мақсаттары'), { bold: true, size: 24 })]), ...goals.map(g => par([run(g, { size: 20 })], { bullet: { level: 0 } })), gap(),
      table([row([cell([par([run(say('Тапсырма'), { bold: true })])], first, { borders: edge }), ...list.map((_, i) => cell([par([run(say(`${i + 1}-нұсқа`), { bold: true, color: 'FFFFFF' })])], each, { borders: edge, ...fill(i ? '0F6E62' : '1F5FA8') }))], { tableHeader: true }),
        ...Array.from({ length: Math.max(...list.map(x => x.tasks.length)) }, (_, i) => new d.TableRow({ children: [cell([par([run(`№${i + 1}`, { bold: true })]), par([run(`${list[0].tasks[i]?.points ?? list[1]?.tasks[i]?.points} ${MARK}`, { bold: true, size: 20 })])], first, { borders: edge, verticalAlign: d.VerticalAlign.TOP, ...fill('F1F4F8') }), ...list.map(x => { const t = x.tasks[i]; return cell(t ? [par(rich2(split(x, t).body.slice(0, 140) + (split(x, t).body.length > 140 ? '…' : ''), { size: 17, color: '5B6070' })), par(rich2(t.answer, { size: 20 })), ...hints(x, t).map(q => par([run(`${q.text} – ${q.points}`, { size: 17, italics: true })]))] : [par([])], each, { borders: edge, verticalAlign: d.VerticalAlign.TOP }); })] }))], cols),
      gap(), par([run(say('Балл қою'), { bold: true, size: 24 })]), par([run(`${say('Барлығы')}: ${e.tasks.map(t => t.points).join(' + ')} = ${e.max} ${MARK}. ${say('Деңгейлер')}: ${levels(e.max)}.`, { size: 20 })]), par([run(say(RULE), { size: 20 })]));
  }
  const foot = new d.Footer({ children: [new d.Paragraph({ tabStops: [{ type: d.TabStopType.RIGHT, position: Wd }], children: [run(SITE, { size: 16, color: '666666' }), new d.TextRun({ font, size: 16, color: '666666', children: ['\t', d.PageNumber.CURRENT, ' / ', d.PageNumber.TOTAL_PAGES] })] })] });
  const doc = new d.Document({ creator: SITE, title: nameOf(list[0]), sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 680, bottom: 680, left: 680, right: 680, footer: 340 } } }, footers: { default: foot }, children: body }] });
  save(await d.Packer.toBlob(doc), fileName(nameOf(list[0])) + '.docx');
}
