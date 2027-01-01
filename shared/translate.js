// Turns the Kazakh text of the interface into another language with a dictionary.
// «{0}» in a key stands for a value; «{урок|урока|уроков}» in a translation takes its form from the nearest number, in English «{lesson|lessons}».
import { does, low } from './qmj/does.js';
const CYR = /[Ѐ-ӿ]/, LETTERS = /[Ѐ-ӿ]/g;
const form = (n, [one, few, many]) => { if (n === undefined) return one; if (many === undefined) return Math.abs(n) === 1 ? one : few; const a = Math.abs(n), d = a % 10, h = a % 100; return !Number.isInteger(a) ? few : d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many };
/** «{th}» after a number in English: 1st, 2nd, 3rd, 4th. */
const nth = n => n === undefined ? '' : n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
const num = s => /^\d+([.,]\d+)?$/.test(String(s).trim()) ? Number(String(s).trim().replace(',', '.')) : undefined;

/** `loose` tells which patterns may hold a value the dictionary does not know; by default all of them. */
export function translator(dict, loose = () => true) {
  let lost = null;
  const words = new Map(Object.entries(dict)), seen = new Map(), names = new Map();
  const ruled = list => list.filter(([k]) => /\{\d+\}/.test(k)).map(([key, v]) => {
    const sure = key[0] === '!', k = sure ? key.slice(1) : key, parts = k.split(/\{\d+\}/), order = [...k.matchAll(/\{(\d+)\}/g)].map(m => m[1]), weight = parts.join('').match(LETTERS)?.length || 0;
    return { v, order, weight, first: parts.reduce((a, b) => b.length > a.length ? b : a), re: new RegExp('^' + parts.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)') + '$'),
      // A short tail such as «… дейін» also ends ordinary sentences of a lesson, so there the value itself must be understood. «!» before a key asks for the same.
      strict: sure || !loose(key) || weight < 10 && k.startsWith('{') };
  }).sort((a, b) => b.weight - a.weight || b.order.length - a.order.length);
  const rules = ruled([...words]);
  const fill = (v, caps, n) => { let last = n ?? caps.map(c => num(c)).find(x => x !== undefined); return v.replace(/\{([^{}]*)\}/g, (_, x) => { if (x === 'th') return nth(last); if (x.includes('|')) return form(last, x.split('|')); const c = caps[x] ?? '', k = num(c); if (k !== undefined) last = k; const out = core(c); if (lost && out === c && CYR.test(c) && find(c.trim()) === undefined) lost.add(c.trim()); return out }) };
  function core(s, n) {
    const lead = /^\s*/.exec(s)[0], text = s.trim(), tail = s.slice(lead.length + text.length);
    if (!text || !CYR.test(text)) return s;
    const out = find(text, n);
    return out === undefined ? s : (/^[.,:;)]/.test(out) ? '' : lead) + out + tail;
  }
  /** Several known names in one line, «Күш; Масса». A name may itself hold a semicolon, so the longest match goes first. */
  function joined(text) {
    const a = text.split('; '), out = [];
    for (let i = 0; i < a.length;) { let j = a.length, v; for (; j > i; j--) { const x = a.slice(i, j).join('; '); v = !CYR.test(x) ? x : i === 0 && j === a.length ? undefined : names.get(x) ?? words.get(x); if (v !== undefined) break } if (v === undefined) return undefined; out.push(v); i = j }
    return out.join('; ');
  }
  function find(text, n) {
    const name = names.get(text); if (name !== undefined) return name;
    const known = words.get(text); if (known !== undefined) return known.includes('{') ? fill(known, [], n) : known;
    const held = /^«([^«»]+)»$/.exec(text); if (held) { const x = find(held[1]); return x === undefined ? undefined : `«${x}»` }
    if (text.includes('; ')) { const x = joined(text); if (x !== undefined) return x }
    if (text.length > 1500) return undefined;
    if (!lost && seen.has(text)) return seen.get(text);
    let out;
    for (const r of rules) {
      if (!text.includes(r.first)) continue; const m = r.re.exec(text); if (!m) continue;
      const caps = []; r.order.forEach((k, i) => { caps[k] = m[i + 1] });
      if (r.strict && caps.some(c => CYR.test(c) && find(c.trim()) === undefined)) continue;
      out = fill(r.v, caps); break;
    }
    // Lists such as «Алгебра, Физика» and dates such as «30 желтоқсан».
    const day = /^(\d{1,2}) (\S+)$/.exec(text); if (out === undefined && day && words.has(day[2])) out = `${day[1]} ${fill(words.get(day[2]), [], Number(day[1]))}`;
    if (out === undefined && text.includes(', ')) { const a = text.split(', '), b = a.map(x => CYR.test(x) ? find(x) : x); if (b.every(x => x !== undefined)) out = b.join(', ') }
    if (seen.size > 5000) seen.clear(); if (!lost) seen.set(text, out);
    return out;
  }
  /** Whole sentences learnt later: topics of a grade, texts of a lesson. They are never patterns. */
  core.add = (more, plain) => {
    // A goal is printed as «**7.1.1.1** text», so it is known without its code too.
    // Inside a sentence it begins with a small letter, and «заңын қолдану» also stands as «заңын қолданады».
    const put = (k, v) => { if (k && !names.has(k)) names.set(k, v) }, small = s => /^[А-ЯЁӘҒҚҢӨҰҮҺІA-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
    for (const k in more) {
      names.set(k.trim(), more[k]); const code = /^\d[\d.]* /.exec(k)?.[0]; if (plain || !code || !more[k].startsWith(code)) continue;
      const bare = k.slice(code.length).trim().replace(/[.;]+$/, ''), v = more[k].slice(code.length).trim(), done = does(bare); put(k.slice(code.length).trim(), v); put(bare, v); put(low(bare), small(v)); if (done) put(low(done), small(v));
    }
    seen.clear();
  };
  /** Text of a document: line by line, with **bold** parts. */
  core.rich = s => {
    if (!CYR.test(s)) return s;
    if (s.includes('\n')) return s.split('\n').map(core.rich).join('\n');
    const all = core(s); if (all !== s || lost && find(s.trim()) !== undefined) return all;
    const mark = /^(• |– |\d{1,2}[.)] )(?=\S)/.exec(s)?.[0]; if (mark) return mark + core.rich(s.slice(mark.length));
    const a = s.split(/(\*\*[^*]+\*\*)/);
    return a.length > 1 ? a.map(x => /^\*\*[^*]+\*\*$/.test(x) ? `**${core.rich(x.slice(2, -2))}**` : core.rich(x)).join('') : (lost?.add(s.trim()), s);
  };
  /** The smallest pieces of these texts that have no translation yet. Added as they are, they make the texts whole. */
  core.missing = list => { lost = new Set(); try { for (const s of list) core.rich(s); return [...lost] } finally { lost = null } };
  return core;
}
export { num };
