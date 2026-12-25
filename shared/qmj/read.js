// Reads a hand-written course. «#7» opens lesson 7; «?» question|answer; «-» heading|explanation|example; «A», «B», «C» task|answer; «=» term|meaning.
export const course = (id, text) => {
  const out = {}; let m;
  for (const line of text.split('\n').map(x => x.trim()).filter(Boolean)) {
    const k = line[0], v = line.slice(1).trim().split('|').map(x => x.trim());
    if (k === '#') out[`${id}-${v[0]}`] = m = { points: [], tasks: [] };
    else if (k === '?') m.open = ['Миға шабуыл', `Сұрақ қояды:\n– ${v[0]}`, `Болжам айтады, бірін-бірі толықтырады.\nКүтілетін жауап: ${v[1]}`];
    else if (k === '-') m.points.push([v[0], v[1], v[2] || '']);
    else if (k === '=') (m.terms ??= []).push(v);
    else if ('ABC'.includes(k)) m.tasks.push([{ A: 'А', B: 'В', C: 'С' }[k], v[0], v[1]]);
    else throw Error(`${id}: ${line}`);
  }
  return out;
};
