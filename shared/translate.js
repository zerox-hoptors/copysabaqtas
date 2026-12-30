// Turns the Kazakh text of the interface into another language with a dictionary.
// «{0}» in a key stands for a value; «{урок|урока|уроков}» in a translation takes its form from the nearest number.
const CYR = /[Ѐ-ӿ]/, LETTERS = /[Ѐ-ӿ]/g;
const form = (n, [one, few, many]) => { if (n === undefined) return one; const a = Math.abs(n), d = a % 10, h = a % 100; return !Number.isInteger(a) ? few : d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many };
const num = s => /^\d+([.,]\d+)?$/.test(String(s).trim()) ? Number(String(s).trim().replace(',', '.')) : undefined;

export function translator(dict) {
  const words = new Map(Object.entries(dict)), seen = new Map();
  const rules = [...words].filter(([k]) => /\{\d+\}/.test(k)).map(([k, v]) => {
    const parts = k.split(/\{\d+\}/), order = [...k.matchAll(/\{(\d+)\}/g)].map(m => m[1]), weight = parts.join('').match(LETTERS)?.length || 0;
    return { v, order, weight, first: parts.reduce((a, b) => b.length > a.length ? b : a), re: new RegExp('^' + parts.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'),
      // A short tail such as «… дейін» also ends ordinary sentences of a lesson, so there the value itself must be understood.
      strict: weight < 10 && k.startsWith('{') };
  }).sort((a, b) => b.weight - a.weight);
  const fill = (v, caps, n) => { let last = n ?? caps.map(c => num(c)).find(x => x !== undefined); return v.replace(/\{([^{}]*)\}/g, (_, x) => { if (x.includes('|')) return form(last, x.split('|')); const c = caps[x] ?? '', k = num(c); if (k !== undefined) last = k; return core(c) }) };
  function core(s, n) {
    const lead = /^\s*/.exec(s)[0], text = s.trim(), tail = s.slice(lead.length + text.length);
    if (!text || !CYR.test(text)) return s;
    const out = find(text, n);
    return out === undefined ? s : (/^[.,:;)]/.test(out) ? '' : lead) + out + tail;
  }
  function find(text, n) {
    const known = words.get(text); if (known !== undefined) return known.includes('{') ? fill(known, [], n) : known;
    if (text.length > 500) return undefined;
    if (seen.has(text)) return seen.get(text);
    let out;
    for (const r of rules) {
      if (!text.includes(r.first)) continue; const m = r.re.exec(text); if (!m) continue;
      const caps = []; r.order.forEach((k, i) => { caps[k] = m[i + 1] });
      if (r.strict && caps.some(c => CYR.test(c) && find(c.trim()) === undefined)) continue;
      out = fill(r.v, caps); break;
    }
    // Lists such as «Алгебра, Физика» and dates such as «30 желтоқсан».
    const day = /^(\d{1,2}) (\S+)$/.exec(text); if (out === undefined && day && words.has(day[2])) out = `${day[1]} ${words.get(day[2])}`;
    if (out === undefined && text.includes(', ')) { const a = text.split(', '), b = a.map(x => CYR.test(x) ? find(x) : x); if (b.every(x => x !== undefined)) out = b.join(', ') }
    if (seen.size > 5000) seen.clear(); seen.set(text, out);
    return out;
  }
  return core;
}
export { num };
