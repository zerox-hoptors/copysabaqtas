// Plans are kept as plain text that a teacher can read and correct. Sections, objectives and hours come from the official
// curriculum (order №399 as amended by №332-НҚ of 24.11.2026); how the topics are cut into lessons is ours.
//   @13 2 Name        subject number in SUBJECTS, hours a week, and a name when the school calls the subject otherwise
//   1 Section         term and section
//   - topic | 7.1.1.1 7.1.1.2     a lesson and the codes of its objectives
//   = 7.1.1.1 text    an objective of this course; a key with ~ is ours, the curriculum gives that objective no code
// Ids are counted in order, so a new topic in the middle moves every saved lesson after it.
export function read(text) {
  const out = []; let goals, last;
  for (const line of text.split('\n').map(s => s.trim()).filter(Boolean)) {
    const rest = line.slice(2);
    if (line[0] === '@') { const [s, h, ...name] = line.slice(1).split(' '); goals = {}; out.push({ s: Number(s), h: Number(h), ...(name.length && { name: name.join(' ') }), goals, sections: [] }) }
    else if (line.startsWith('- ')) { const [topic, codes = ''] = rest.split(' | '); last.push([topic.trim(), codes.split(' ').filter(Boolean)]) }
    else if (line.startsWith('= ')) { const i = rest.indexOf(' '), code = rest.slice(0, i); goals[code] = code[0] === '~' ? rest.slice(i + 1) : rest }
    else if (/^[1-4] ./.test(line)) out.at(-1).sections.push([Number(line[0]), rest, last = []]);
    else throw Error('Plan: ' + line);
  }
  for (const { goals, sections } of out) for (const [, , topics] of sections) for (const t of topics) t[1] = t[1].map(c => { if (!goals[c]) throw Error('Plan: no objective ' + c); return goals[c] }).join('\n');
  return out.map(({ goals: _, ...c }) => c).sort((a, b) => a.s - b.s);
}
