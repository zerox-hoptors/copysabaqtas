// A one-word label is not an explanation, and a way of working («топпен») is not an answer: both are replaced with a full line.
const WAY = new Set('топпен жұппен жеке кесте сызба карточка қысқаша бірге кезекпен individually белгіле сал рөл топта индивидуально table парақта дәптерде топтарға рөлдермен рөлдік командалармен тройками сынып карточкамен сызбамен сызбада қағазда қағаздан блоктар жұпта teams'.split(' '));
const CHECK = { 2: 'Проверяется вместе с учителем.', 3: 'Checked together with the teacher.' };
const label = why => !/[\s0-9=→]/.test(why);
const recall = (q, right) => `${q.replace(/[?]$/, '')}${/[:?]$/.test(q) && !q.endsWith('?') ? '' : ' —'} ${right}${/[.!?]$/.test(right) ? '' : '.'}`;

// Reads hand-written slides. «#7» opens lesson 7; «!» question|answer; «-» heading|explanation|example; «=» term|meaning; «&» name|group work|answer; «A», «B», «C» task|answer; «*» question|right|wrong|wrong|wrong|why; «>» the last question; «+» homework.
export const deck = (id, text) => {
  const out = {}; let m;
  for (const line of text.split('\n').map(x => x.trim()).filter(Boolean)) {
    const k = line[0], v = line.slice(1).trim().split('|').map(x => x.trim());
    if (k === '#') out[`${id}-${v[0]}`] = m = { goals: [], hook: { q: '', a: '' }, points: [], terms: [], group: { name: '', text: '', answer: '' }, tasks: [], questions: [], values: '', home: '', exit: '' };
    else if (k === '!') m.hook = { q: v[0], a: v[1] };
    else if (k === '-') m.points.push({ h: v[0], t: v[1], ex: v[2] || '' });
    else if (k === '=') m.terms.push(v);
    else if (k === '&') m.group = { name: v[0], text: v[1], answer: WAY.has((v[2] || '').replace(/\.$/, '').toLowerCase()) ? CHECK[id.split('-')[1]] || 'Мұғаліммен бірге тексеріледі.' : v[2] };
    else if (k === '>') m.exit = v[0];
    else if (k === '+') m.home = v[0];
    else if (k === '*') {
      // The place of the right answer is spread evenly: it follows the number of the lesson and of the question.
      const at = (Object.keys(out).length * 3 + [0, 2, 3, 1][m.questions.length % 4]) % 4, o = v.slice(1, 5), options = o.slice(1); options.splice(at, 0, o[0]);
      m.questions.push({ q: v[0], options, answer: at, why: v[5] && label(v[5]) ? recall(v[0], o[0]) : v[5] || '' });
    } else if ('ABC'.includes(k)) m.tasks.push({ level: k, text: v[0], answer: v[1], steps: ['Тапсырманың шартын түсінеді', 'Жауабын толық жазады'] });
    else throw Error(`${id}: ${line}`);
  }
  return out;
};
