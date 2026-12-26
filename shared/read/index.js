// Reading texts of our own for the term tests of the three languages: `${subject}-${grade}-${term}`.
import kk from './kk.js';
import ru from './ru.js';
import en from './en.js';

export const READ = {};
for (const [s, all] of [[0, kk], [2, ru], [3, en]]) for (const part of all.trim().split(/\n(?=\d+-\d\|)/)) {
  const [head, text, ...ask] = part.split('\n'), at = head.indexOf('|');
  READ[`${s}-${head.slice(0, at)}`] = { title: head.slice(at + 1), text, ask: ask.map(q => q.slice(1).split('|')) };
}
