// Plans are kept as plain text that a teacher can read and correct:
//   @13                      subject number in SUBJECTS (a name after it when the school calls the subject otherwise)
//   1 Section: topic; topic  term, section and its lessons
// New topics go to the end of a section list only together with a new check of saved lessons: ids are counted in order.
export function read(text) {
  const out = [];
  for (const line of text.split('\n').map(s => s.trim()).filter(Boolean)) {
    if (line[0] === '@') { const [s, ...name] = line.slice(1).split(' '); out.push({ s: Number(s), ...(name.length && { name: name.join(' ') }), sections: [] }); continue }
    const m = /^([1-4]) ([^:]+): (.+)$/.exec(line); if (!m) throw Error('Plan: ' + line);
    out.at(-1).sections.push([Number(m[1]), m[2], m[3].split(';').map(x => [x.trim()])]);
  }
  return out.sort((a, b) => a.s - b.s);
}
