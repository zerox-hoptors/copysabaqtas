import test from 'node:test';
import assert from 'node:assert/strict';
import { hasTests, testsOf } from '../shared/plan.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { official } from '../server/ai.js';
import { openDb } from '../server/db.js';
import { BOOK } from '../shared/plan/index.js';
import { find, lessonsOf, SPAN, SUBJECTS } from '../shared/plan.js';
import { normalizeCore, sheetOf, slidesOf } from '../shared/lesson.js';
import { fromSample, handOf, qmj } from '../shared/qmj/index.js';
import { SAMPLES } from '../shared/samples/index.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', GEMINI_API_KEY: 'test' }, CORE = JSON.stringify(SAMPLES['8-13-30']);
const setup = async () => {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sabaq-')), 'test.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const login = async (email, password) => (await call('POST', 'login', { email, password })).cookie, admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
  const id = (await call('POST', 'users', { name: 'a', email: 'a@x.kz', password: 'good-pass-1' }, admin)).id;
  return { db, call, admin, id, a: await login('a@x.kz', 'good-pass-1') };
};
/** Counts requests to the AI and answers with a whole lesson. */
const fakeAI = t => { const real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real }); globalThis.fetch = async (u, o) => { if (!String(u).includes('generativelanguage')) return real(u, o); seen.push(o.body); const body = { candidates: [{ content: { parts: [{ text: CORE }] }, finishReason: 'STOP' }] }; return String(u).includes('stream') ? new Response('data: ' + JSON.stringify(body) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } }) : Response.json(body) }; return seen };

test('the catalogue covers grades 1–11, every course has four terms and every id leads back to its topic', () => {
  assert.deepEqual(Object.keys(BOOK).map(Number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const used = new Set();
  for (const [g, list] of Object.entries(BOOK)) {
    assert.equal(new Set(list.map(c => c.s)).size, list.length);
    for (const c of list) {
      used.add(c.s); assert.ok(c.h > 0); const s = lessonsOf(g, c), terms = s.map(x => x.term);
      assert.deepEqual([...new Set(terms)], c.s === 20 ? [1] : c.s === 7 && +g === 1 ? [3, 4] : [1, 2, 3, 4], `${g} ${SUBJECTS[c.s]}`); assert.deepEqual(terms, [...terms].sort());
      for (const x of s) { for (const l of x.lessons) assert.equal(find(BOOK, l.id)?.topic, l.topic) }
    }
  }
  assert.equal(used.size, SUBJECTS.length);
  SUBJECTS.forEach((name, s) => { const grades = Object.keys(BOOK).filter(g => BOOK[g].some(c => c.s === s)).map(Number), [from, to] = SPAN[s]; assert.deepEqual(grades, Array.from({ length: to - from + 1 }, (_, i) => from + i), name) });
  for (const bad of ['', '12-0-0', '1-99-0', '8-13-999', '8-13-b99', '8-13-t5', '__proto__', '8-13--1']) assert.equal(find(BOOK, bad), null, bad);
});
test('one to three БЖБ a term by the number of sections, each topic tested once', () => {
  for (const [g, list] of Object.entries(BOOK)) for (const c of list) {
    const tests = testsOf(+g, c), name = `${g} ${SUBJECTS[c.s]}`; if (+g < 5 || !hasTests(c.s)) { assert.equal(tests.length, 0, name); continue }
    assert.deepEqual(tests.flatMap(t => t.lessons.map(l => l.id)), lessonsOf(+g, c).flatMap(s => s.lessons.map(l => l.id)), name);
    for (const term of [1, 2, 3, 4]) { const n = tests.filter(t => t.term === term).length, sections = lessonsOf(+g, c).filter(s => s.term === term).length; assert.ok(c.s === 7 ? n >= 2 && n <= 3 : n >= 1 && n <= Math.min(3, sections), `${name} ${term}: ${n}`) }
    for (const t of tests) assert.equal(find(BOOK, t.id).section, t.name);
  }
  assert.equal(testsOf(8, BOOK[8].find(c => c.s === 15)).length, 0); assert.equal(find(BOOK, '8-13-b31').section, 'Тұрақты электр тогы');
});
test('lessons carry the official objectives of their own grade', () => {
  let all = 0, coded = 0;
  for (const [g, list] of Object.entries(BOOK)) for (const c of list) for (const x of c.sections) for (const [topic, goals] of x[2]) for (const line of goals.split('\n').filter(Boolean)) {
    all++; assert.ok(!line.startsWith('~') && line.length > 8, topic); const code = /^(\d+)\.[\d.]+ /.exec(line); if (code) { coded++; assert.ok(+code[1] === +g, `${g} ${c.s} ${line}`) }
  }
  assert.ok(coded / all > .95, `${coded} of ${all}`);
  const law = find(BOOK, '8-13-30'); assert.match(law.objective, /^8\.4\.2\.6 .*Ом заңын/);
});
test('a test quotes objectives from the curriculum and never an invented code', () => {
  const list = '8.4.2.6 Ом заңын қолдану\n8.4.2.12 Қуатты есептеу', r = official({ tasks: [{ objective: '8.4.2.6 Ом туралы' }, { objective: '8.9.9.9 Ойдан шыққан мақсат' }], objectives: ['x'] }, list);
  assert.deepEqual(r.tasks.map(t => t.objective), ['8.4.2.6 Ом заңын қолдану', 'Ойдан шыққан мақсат']); assert.deepEqual(r.objectives, ['8.4.2.6 Ом заңын қолдану']);
});
test('every subject and grade has a free lesson from which the plan, slides and worksheet are made', () => {
  assert.deepEqual([...new Set(Object.keys(SAMPLES).map(id => +id.split('-')[0]))].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(new Set(Object.keys(SAMPLES).map(id => +id.split('-')[1])).size, SUBJECTS.length);
  for (const [id, core] of Object.entries(SAMPLES)) {
    if (core.md) { assert.match(core.md, /Дескриптор/); assert.match(core.md, /Жауап кілті/); continue }
    const l = find(BOOK, id); assert.ok(l, id); assert.ok(normalizeCore(core)); assert.equal(core.questions.length, 8);
    assert.ok(new Set(core.questions.map(q => q.answer)).size === 4, id + ': answers stand in different places');
    const md = qmj(l, {}, fromSample(core)); assert.ok(md.includes(l.topic) && md.includes(core.hook.q.split('\n')[0].replace(/\|/g, '∣')) && !/undefined|\[object/.test(md), id); assert.ok(sheetOf(core, l).includes('Жауап кілті')); assert.ok(slidesOf(core, l).length >= 14);
  }
});
test('lessons are free for everybody, written once and then shared; only the video is paid', async t => {
  const { db, call, admin, id, a } = await setup(), seen = fakeAI(t), free = '8-13-30', left = async () => (await call('GET', 'ai-left', null, a)).left;
  assert.equal((await call('GET', 'lesson?id=' + free)).free, true); assert.equal((await call('GET', 'lesson?id=' + free)).film, true);
  for (const who of [undefined, a]) { const r = await call('GET', 'lesson?id=8-13-0', null, who); assert.equal(r.film, false); assert.equal(r.content, null) }
  assert.equal((await call('POST', 'lesson', { id: '8-13-0' })).status, 401); assert.equal(seen.length, 0);
  const made = await call('POST', 'lesson', { id: '8-13-0' }, a); assert.equal(made.status, 200); assert.ok(made.content.points.length >= 3); assert.equal(made.film, false); assert.equal(await left(), 9);
  await call('POST', 'lesson', { id: '8-13-0' }, a); assert.equal(seen.length, 2, 'two halves at once'); assert.equal(await left(), 9, 'a ready lesson costs nothing');
  assert.ok((await call('GET', 'lesson?id=8-13-0')).content, 'a visitor sees it too');
  await call('POST', 'access', { user: id, grades: [8], period: 'month' }, admin); assert.equal((await call('GET', 'lesson?id=8-13-0', null, a)).film, true);
  assert.deepEqual((await call('GET', 'lessons?grade=8', null, a)).ready, ['8-13-0']);
  await call('POST', 'lesson', { id: '8-13-0', again: true }, a); assert.equal(seen.length, 2, 'only the administrator rewrites');
  await call('POST', 'lesson', { id: '8-13-0', again: true }, admin); assert.equal(seen.length, 4);
  await db.run("UPDATE lessons SET topic='another topic'");
  assert.deepEqual((await call('GET', 'lessons?grade=8', null, a)).ready, []); assert.equal((await call('GET', 'lesson?id=8-13-0', null, a)).content, null);
  await call('POST', 'lesson', { id: '8-13-0' }, a); assert.equal(seen.length, 6); assert.ok((await call('GET', 'lesson?id=8-13-0', null, a)).content);
  await db.run('UPDATE access SET until=1'); const last = await call('GET', 'lesson?id=8-13-0', null, a); assert.equal(last.film, false, 'a finished subscription closes the video'); assert.ok(last.content);
});
test('the two halves of a lesson are written side by side, and only the bad one is asked again', async t => {
  const { call, admin } = await setup(), real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real }); let now = 0, most = 0, bad = 1;
  globalThis.fetch = async (u, o) => {
    const second = o.body.includes('тестін құрастыр'); seen.push(second); most = Math.max(most, ++now); await new Promise(r => setTimeout(r, 40)); now--;
    const { tasks, questions, ...rest } = JSON.parse(CORE), text = JSON.stringify(second ? { tasks, questions: bad-- > 0 ? [] : questions } : rest);
    return new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } });
  };
  const r = await call('POST', 'lesson', { id: '8-13-0' }, admin); assert.equal(r.status, 200, r.error);
  assert.equal(most, 2); assert.deepEqual([seen.filter(x => !x).length, seen.filter(x => x).length], [1, 2]); assert.equal(r.content.questions.length, 8); assert.ok(r.content.points.length >= 3);
});
test('section and term tests come in the official form, the youngest and crafts have none', async t => {
  const { call, admin } = await setup(), real = globalThis.fetch; t.after(() => { globalThis.fetch = real });
  const text = JSON.stringify({ objectives: ['Жылу берілу'], tasks: [1, 2, 3, 4].map(i => ({ text: 'Тапсырма ' + i, type: 'Қысқа жауап', objective: 'мақсат', criterion: 'критерий ' + i, level: 'Қолдану', answer: 'Жауабы ' + i, descriptors: [{ text: 'формуланы жазады', points: 1 }, { text: 'есептейді', points: 2 }] })) });
  globalThis.fetch = async () => new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } });
  for (const [id, name] of [['8-13-b11', 'БЖБ'], ['8-13-t2', 'ТЖБ'], ['3-4-t1', 'Аралық бағалау']]) { const r = await call('POST', 'lesson', { id }, admin); assert.equal(r.status, 200, r.error); assert.equal(r.lesson.exam, name); assert.match(r.content.md, /Жауабы 1/) }
  for (const id of ['1-4-t1', '8-15-t1', '8-7-t1']) assert.equal((await call('POST', 'lesson', { id }, admin)).status, 400, id);
  for (const id of ['3-4-b11', '8-15-b11']) assert.equal((await call('POST', 'lesson', { id }, admin)).status, 404, id);
});
test('the phone turns the slides of the board, and mistakes reach the administrator', async () => {
  const { call, admin, a } = await setup(), { token } = await call('POST', 'board', { total: 3 }, a);
  for (let i = 0; i < 5; i++) await call('POST', 'pult', { t: token, move: 1 });
  assert.equal((await call('GET', 'pult?t=' + token)).step, 2); await call('POST', 'pult', { t: token, move: -1 }); assert.equal((await call('GET', 'pult?t=' + token)).step, 1);
  assert.equal((await call('GET', 'pult?t=nothing')).status, 404);
  assert.equal((await call('POST', 'lesson-note', { id: '8-13-0', text: 'Жауабы қате' }, a)).status, 200);
  assert.notEqual((await call('GET', 'lesson-notes', null, a)).status, 200);
  const { notes } = await call('GET', 'lesson-notes', null, admin); assert.equal(notes[0].text, 'Жауабы қате'); await call('POST', 'lesson-notes', { id: notes[0].id }, admin); assert.equal((await call('GET', 'lesson-notes', null, admin)).notes.length, 0);
});

test('every lesson has a filled-in ҚМЖ in the form of the model, made without any AI', async () => {
  const { lessonsOf } = await import('../shared/plan.js'); let n = 0, hand = 0;
  for (let g = 1; g <= 11; g++) for (const c of (await import(`../shared/plan/g${g}.js`)).default) for (const s of lessonsOf(g, c)) for (const l of s.lessons) {
    const m = await handOf(l.id), md = qmj({ id: l.id, grade: g, course: 'Пән', topic: l.topic, section: s.name, objective: l.goals }, {}, m); n++; if (m) hand++;
    for (const part of ['Сабақ туралы мәлімет', '## Сабақтың барысы', '## Саралау', '## Үй тапсырмасы', '1-қосымша', 'Өзін-өзі бағалау парағы']) assert.ok(md.includes(part), l.id + ' ' + part);
    assert.ok(!/undefined|null|NaN(?!O)|\[object/.test(md), l.id);
    const course = md.split('## Сабақтың барысы')[1].split('## Саралау')[0], sum = (re, x = course) => [...x.matchAll(re)].reduce((a, q) => a + Number(q[1]), 0);
    assert.equal(sum(/(\d+) минут \|/g), 45, l.id + ' minutes'); assert.equal(sum(/Дескриптор \((\d+) балл\)/g), 10, l.id + ' marks'); assert.equal(course.trim().split('\n').length, 9, l.id);
    const papers = [...md.matchAll(/^## (\d+)-қосымша/gm)].map(q => +q[1]); assert.deepEqual(papers, papers.map((_, i) => i + 1)); for (const q of md.matchAll(/(\d+)-қосымша/g)) assert.ok(+q[1] <= papers.length, l.id);
  }
  assert.ok(n > 6000, String(n)); assert.equal(hand, 616 + 40 + 24 + 23 + 16 + 23 + 29 + 30 + 77 + 55 + 58 + 691 + 218 + 732 + 728 + 486 + 486 + 368 + 481 + 557 + 557);
});
test('a work of literature gets the literature form, not the grammar one', () => {
  for (const id of ['6-2-50', '6-2-36', '5-2-36', '9-2-19']) { const l = find(BOOK, id), md = qmj({ ...l }, {}); assert.ok(!md.includes('жаңа ереже') && md.includes('Мәтінге'), id) }
});
test('hand-written texts stand at their own lessons', async () => {
  const at = async id => [find(BOOK, id).topic, await handOf(id)];
  for (const [id, word, text] of [['8-0-12', 'Ғарыш', 'Байқоңыр'], ['8-0-18', 'Биоалуантүрлілік', 'Киік'], ['8-0-32', 'Театр', 'Шымылдық']]) { const [topic, m] = await at(id); assert.ok(topic.startsWith(word) && topic.includes('тыңдалым') && m.text.join().includes(text), id) }
  for (const [id, word] of [['8-0-3', 'Жалқы'], ['8-0-16', 'Сөз тіркесінің байланысу түрлері'], ['8-0-22', 'Сөйлемнің тұрлаусыз'], ['8-0-39', 'Сөйлем соңында']]) { const [topic, m] = await at(id); assert.ok(topic.startsWith(word) && m.rule, id) }
});
