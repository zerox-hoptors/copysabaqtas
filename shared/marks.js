// Results of a БЖБ or ТЖБ: everything that can be counted is counted here, not by the AI.
const n = v => { const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null };
/** Reads what a teacher pastes from Excel: one pupil a line, a name (optional) and the points of each task. */
export function readRows(text, tasks) {
  const rows = [], bad = [];
  String(text || '').split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    const cells = (/[\t;]/.test(line) ? line.split(/[\t;]/) : line.trim().split(/\s+/)).map(x => x.trim()), at = cells.findIndex(x => x !== '' && n(x) !== null);
    // «1. Асан 3 5»: the number of the line is not a mark.
    let from = at; if (at === 0 && cells.length > tasks.length && n(cells[1]) === null) from = cells.findIndex((x, k) => k > 0 && x !== '' && n(x) !== null);
    const name = from > 0 ? cells.slice(0, from).join(' ').replace(/^\d+[.)]?\s*/, '').trim() : '', points = from < 0 ? [] : cells.slice(from, from + tasks.length).map(x => x === '' ? 0 : n(x));
    if (points.length < tasks.length || points.some((p, k) => p === null || p < 0 || p > tasks[k].max)) bad.push(i + 1); else rows.push({ name, points });
  });
  return { rows, bad };
}
const share = (a, b) => b ? Math.round(a / b * 100) : 0;
export const levelOf = p => p >= 85 ? 'high' : p >= 40 ? 'mid' : 'low';
/** Tasks: {goal, max}; rows: points of each pupil. */
export function countMarks(tasks, rows) {
  const max = tasks.reduce((a, t) => a + t.max, 0), pupils = rows.map((r, i) => { const sum = r.points.reduce((a, b) => a + b, 0), pct = sum / max * 100; return { name: r.name || `${i + 1}-оқушы`, points: r.points, sum, pct: Math.round(pct), level: levelOf(pct), mark: pct >= 85 ? 5 : pct >= 65 ? 4 : pct >= 40 ? 3 : 2 } });
  const goals = tasks.map((t, k) => ({ goal: t.goal, max: t.max, pct: share(rows.reduce((a, r) => a + r.points[k], 0), t.max * rows.length), full: rows.filter(r => r.points[k] === t.max).length, weak: pupils.filter(p => p.points[k] < t.max * .4).map(p => p.name) }));
  const of = l => pupils.filter(p => p.level === l);
  return { max, pupils, goals, count: rows.length, average: rows.length ? Math.round(pupils.reduce((a, p) => a + p.sum, 0) / rows.length * 10) / 10 : 0, quality: share(pupils.filter(p => p.mark >= 4).length, rows.length), passed: share(pupils.filter(p => p.mark >= 3).length, rows.length), low: of('low'), mid: of('mid'), high: of('high') };
}
const cell = s => String(s ?? '').replace(/\|/g, '／').replace(/\n+/g, '<br>'), table = (head, rows) => ['| ' + head.map(cell).join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...rows.map(r => '| ' + r.map(cell).join(' | ') + ' |')].join('\n');
/** The report as a document. `words` is what the AI has written: reasons and the plan of work. */
export function reportOf(b, c, words) {
  const names = l => l.map(p => p.name).join(', ') || '–', list = a => a.map((x, i) => `${i + 1}. ${x}`).join('\n\n');
  return [`# ${b.kind} нәтижесін талдау`, '', table(['Пән', 'Сынып', 'Тақырып', 'Ең жоғары балл', 'Жазған оқушы'], [[b.subject, b.grade, b.topic, c.max, c.count]]), '',
    '## Жалпы көрсеткіш', '', table(['Орташа балл', 'Үлгерім', 'Сапа', 'Төмен (0–39%)', 'Орта (40–84%)', 'Жоғары (85–100%)'], [[c.average, c.passed + '%', c.quality + '%', c.low.length, c.mid.length, c.high.length]]), '',
    '## Оқушылар', '', table(['№', 'Оқушы', ...c.goals.map((_, i) => `${i + 1}-тапс.`), 'Балл', '%'], c.pupils.map((p, i) => [i + 1, p.name, ...p.points, p.sum, p.pct])), '',
    '## Мақсаттардың орындалуы', '', table(['№', 'Оқу мақсаты', 'Орындалуы', 'Қиналған оқушылар'], c.goals.map((g, i) => [i + 1, g.goal, g.pct + '%', g.weak.join(', ') || '–'])), '',
    '## Деңгейлер бойынша оқушылар', '', table(['Төмен', 'Орта', 'Жоғары'], [[names(c.low), names(c.mid), names(c.high)]]), '',
    ...(words ? ['## Қиындықтар мен олардың себебі', '', list(words.reasons), '', '## Жоспарланған жұмыс', '', list(words.plan), '', '## Қайталау тапсырмалары', '', list(words.tasks), ''] : []), 'Мұғалім: ____________________ Күні: ____________'].join('\n');
}
