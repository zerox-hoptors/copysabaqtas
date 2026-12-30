import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBookExam, readBookExam, writeBookExam } from '../server/bookexam.js';
import { renderAssessment } from '../shared/docs.js';

const photo = 'data:image/jpeg;base64,AAAA', task = (topic, x) => ({ topic, basis: '2-мысал', text: 'Есептеңіз', type: 'Қысқа жауап', objective: '8.4.3.1 Ом заңын қолдану', criterion: 'c', level: 'Қолдану', answer: '5 А', descriptors: [{ text: 'формуланы жазады', points: 1 }, { text: 'есептейді', points: 2 }], ...x });
const typed = { kind: 'БЖБ', grade: 8, subject: 'Физика', points: 12, section: 'Тұрақты ток', topics: 'Ом заңы\nКедергі\n\nом заңы' };

test('the unit and the topics of the book stay word for word, and every topic has a task', () => {
  const x = readBookExam(typed); assert.deepEqual(x.topics, ['Ом заңы', 'Кедергі']);
  const r = normalizeBookExam({ section: 'Басқа бөлім', topics: ['Басқа'], tasks: [task(2), task(1), task(1)] }, x);
  assert.equal(r.section, 'Тұрақты ток'); assert.deepEqual(r.topics, ['Ом заңы', 'Кедергі']); assert.deepEqual(r.tasks.map(t => t.topic), ['Ом заңы', 'Ом заңы', 'Кедергі']);
  assert.equal(r.tasks.reduce((a, t) => a + t.points, 0), 12);
  assert.throws(() => normalizeBookExam({ tasks: [task(1), task(1), task(1)] }, x), /тапсырма жоқ: Кедергі/);
  for (const n of [0, 3, 1.5, 'x', undefined]) assert.throws(() => normalizeBookExam({ tasks: [task(1), task(2), task(n)] }, x), /topic/);
  assert.equal(normalizeBookExam({ tasks: [task(1), task(2), task(2)] }, x).photos, false);
  assert.throws(() => normalizeBookExam({ tasks: [task(1), task(2)] }, x), /кемінде 3/);
});
test('names come from the page when the teacher wrote none; what is not on the page is left empty', () => {
  const x = readBookExam({ ...typed, section: '', topics: '', photos: [photo] }), raw = { section: 'Электр', topics: ['Ток күші', 'Кернеу'], tasks: [task(1), task(2), task(2)] };
  assert.deepEqual([normalizeBookExam(raw, x).section, normalizeBookExam(raw, x).topics], ['Электр', ['Ток күші', 'Кернеу']]);
  assert.equal(normalizeBookExam({ ...raw, section: undefined }, x).section, ''); assert.throws(() => normalizeBookExam({ ...raw, topics: [] }, x), /topics/);
});
test('a code of an objective is shown only when the teacher gave it', () => {
  const raw = { tasks: [task(1), task(2), task(2, { objective: '8.4.9.9: ойдан' })] };
  assert.deepEqual(normalizeBookExam(raw, readBookExam(typed)).tasks.map(t => t.objective), ['Ом заңын қолдану', 'Ом заңын қолдану', 'ойдан']);
  assert.deepEqual(normalizeBookExam(raw, readBookExam({ ...typed, goals: '8.4.3.1 тізбек бөлігі үшін Ом заңын қолдану' })).tasks.map(t => t.objective), ['8.4.3.1 тізбек бөлігі үшін Ом заңын қолдану', '8.4.3.1 тізбек бөлігі үшін Ом заңын қолдану', 'ойдан']);
});
test('what is asked is looked through first', () => {
  for (const b of [{ ...typed, topics: '' }, { ...typed, section: '' }, { ...typed, subject: 'Дене шынықтыру' }, { ...typed, points: 7, topics: 'а\nб\nв\nг\nд\nе\nж\nз' }, { ...typed, grade: 3 }, { ...typed, photos: ['https://x.kz/a.png'] }, { ...typed, topics: Array.from({ length: 9 }, (_, i) => 'т' + i).join('\n') }]) assert.ok(readBookExam(b).error);
  assert.ok(!readBookExam({ kind: 'Аралық бағалау', grade: 3, photos: [photo] }).error); assert.equal(readBookExam({ ...typed, points: 99 }).points, 10);
});
test('a forgotten topic sends the AI back; the paper names the topic of every task', async t => {
  const real = globalThis.fetch, seen = [], replies = [{ tasks: [task(1), task(1), task(1)] }, { tasks: [task(1), task(2), task(2)] }]; t.after(() => { globalThis.fetch = real });
  globalThis.fetch = async (u, o) => { seen.push(o.body); return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(replies.shift() || { readable: false }) }] } }] }) };
  const x = readBookExam({ ...typed, photos: [photo, photo] }), r = await writeBookExam({ GEMINI_API_KEY: 'k' }, x);
  assert.equal(seen.length, 2); assert.equal(JSON.parse(seen[0]).contents[0].parts.filter(p => p.inlineData).length, 2); assert.match(seen[1], /тапсырма жоқ: Кедергі/); assert.match(seen[0], /ТЕК осы беттердегі/);
  const md = renderAssessment({ ...r, objectives: [] }, { kind: 'БЖБ', subject: 'Физика', grade: 8, quarter: '3', section: r.section, topic: r.topics, points: 12, lang: 'kk' });
  assert.match(md, /\| Бөлім \| Тұрақты ток \|/); assert.match(md, /\| Тапсырма № \| Тақырып \|/); assert.match(md, /\n\| 3 \| Кедергі \|/); assert.ok(!md.includes('2-мысал'), 'the note for the teacher is not printed');
  await assert.rejects(writeBookExam({ GEMINI_API_KEY: 'k' }, x), e => e.status === 422);
});

test('a paper of plain definitions is sent back to the AI', () => {
  const x = readBookExam({ kind: 'БЖБ', grade: 8, subject: 'Физика', points: 10, section: 'Ток', topics: 'Ом заңы\nКедергі', photos: [] }), of = level => ({ readable: true, tasks: [1, 2, 1].map((n, i) => ({ ...task(n), level: i ? level : 'Білу және түсіну', descriptors: [{ text: 'd', points: i ? 3 : 4 }] })) });
  assert.throws(() => normalizeBookExam(of('Білу және түсіну'), x), /тым оңай/);
  assert.equal(normalizeBookExam(of('Қолдану'), x).tasks.length, 3);
});
