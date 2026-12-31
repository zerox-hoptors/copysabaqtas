// Reading texts of our own for the term tests of the three languages: `${subject}-${grade}-${term}`; the second variant has its own, with `-2` at the end.
import kk from './kk.js';
import ru from './ru.js';
import en from './en.js';
import kk2 from './kk2.js';
import ru2 from './ru2.js';
import en2 from './en2.js';

export const READ = {};
for (const [s, all, v] of [[0, kk, ''], [2, ru, ''], [3, en, ''], [0, kk2, '-2'], [2, ru2, '-2'], [3, en2, '-2']]) for (const part of all.trim().split(/\n(?=\d+-\d\|)/)) {
  const [head, text, ...ask] = part.split('\n'), at = head.indexOf('|');
  READ[`${s}-${head.slice(0, at)}${v}`] = { title: head.slice(at + 1), text, ask: ask.map(q => q.slice(1).split('|')) };
}
