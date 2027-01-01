// A plan made by index.js as a page, as plain text and as a list of its words.
/** Calls `f` for every piece of text in the order of reading. */
export function runsOf(blocks, f) { for (const b of blocks) if (b.k === 'p') b.runs.forEach(f); else if (b.k === 'table') for (const row of b.rows) for (const c of row) runsOf(c.blocks || c, f) }
/** Every text of the plan, the way `say` will be asked for it. */
export const textsOfPlan = blocks => { const out = new Set(); runsOf(blocks, r => out.add(r.t)); return [...out] };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tag = (t, x) => `<${t}>${x}</${t}>`;
/** The plan as HTML. `qr` is the picture of the link that opens the lesson on the board, `draw` gives the inside of the drawing. */
export function planHtml(blocks, say = s => s, qr = '', draw = null) {
  const run = r => { let x = esc(say(r.t)); if (r.i) x = tag('i', x); if (r.b) x = tag('b', x); return r.c || r.big ? `<span class="${[r.c, r.big && 'lg'].filter(Boolean).join(' ')}">${x}</span>` : x };
  const one = b => {
    if (b.k === 'p') { const t = b.h ? 'h' + (b.h + 1) : 'p', cls = [b.center && 'mid', b.right && 'end', b.key && 'key'].filter(Boolean).join(' '); return `<${t}${cls ? ` class="${cls}"` : ''}>${b.runs.map(run).join('')}</${t}>` }
    if (b.k === 'page') return '<hr class="pagecut">'; if (b.k === 'rule') return '<div class="t-rule"></div>'.repeat(b.n); if (b.k === 'qr') return qr ? `<img class="t-qr" src="${qr}" alt="QR" width="96" height="96">` : '';
    if (b.k === 'art') { const x = draw?.(b); return x ? `<svg class="t-art" viewBox="0 0 560 560" width="150" height="150" font-family="Arial, sans-serif" aria-hidden="true">${x}</svg>` : '' }
    const sum = b.widths.reduce((a, c) => a + c); return `<table class="t-${b.kind}"><colgroup>${b.widths.map(w => `<col width="${(w * 100 / sum).toFixed(1)}%">`).join('')}</colgroup>${b.rows.map(row => tag('tr', row.map(c => `<td${c.span ? ` colspan="${c.span}"` : ''}>${(c.blocks || c).map(one).join('')}</td>`).join(''))).join('')}</table>`;
  };
  return blocks.map(one).join('');
}
/** The plan as Markdown, for agents that read the site. */
export function planText(blocks, say = s => s) {
  const line = p => p.runs.map(r => say(r.t)).join('').trim(), flat = c => (c.blocks || c).map(b => b.k === 'p' ? line(b) : b.k === 'table' ? b.rows.slice(1).map(row => row.map(flat).join(': ')).join('<br>') : '').filter(Boolean).join('<br>').replace(/\n/g, '<br>').replace(/\|/g, '∣');
  return blocks.map(b => b.k === 'p' ? '#'.repeat(b.h || 0) + (b.h ? ' ' : '') + line(b) : b.k === 'table' && b.kind === 'info' ? b.rows.map(row => row.length > 2 ? row.map(flat).join(' ') : `**${flat(row[0])}** ${flat(row[1])}`).join('\n\n') + '\n' : b.k === 'table' ? '\n' + b.rows.map((row, i) => `| ${row.map(flat).join(' | ')} |` + (i ? '' : `\n|${' --- |'.repeat(b.widths.length)}`)).join('\n') + '\n' : b.k === 'rule' ? '______________' : '').join('\n').trim();
}
