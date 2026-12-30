const BACK = /[аоұыуяюё]/i, FRONT = /[әеіөүэиі]/i;
/** «заңын қолдану» → «заңын қолданады»: turns an objective into what the pupil does. Null when it is not a Kazakh verb. */
export function does(goal) {
  const s = goal.trim().replace(/[.;,]+$/, ''), m = /^(.*?)([\p{L}]+)$/u.exec(s); if (!m) return null; const [, head, w] = m;
  if (/(йды|йді|ады|еді|иды|иді)$/.test(w)) return s;
  if (w === 'талдау жасау') return null;
  if (/^(тану|оқу)$/i.test(w)) return head + w.slice(0, -1) + 'иды';
  if (/ию$/.test(w)) return head + w.slice(0, -1) + 'еді';
  if (!/у$/.test(w) || w.length < 3 || /^(су|ту|оқу|емлесу)$/i.test(w)) return null;
  const stem = w.slice(0, -1);
  if (/а$/.test(stem)) return head + stem + 'йды'; if (/е$/.test(stem)) return head + stem + 'йді';
  const v = [...stem].reverse().find(c => BACK.test(c) || FRONT.test(c)); return head + stem + (v && BACK.test(v) ? 'ады' : 'еді');
}
/** A sentence put inside another one: names and abbreviations keep their capital letter. */
export const low = s => /^[А-ЯӘҒҚҢӨҰҮҺІA-Z]{2}/.test(s) || /^[A-Z]/.test(s) || /^(Қазақ|Абай|Ұлы|Ом |Пифагор|Ньютон|Архимед|Виет|Фалес|Ресей|Алтын Орда)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
