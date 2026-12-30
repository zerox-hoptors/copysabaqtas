import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { normalizeBook, normalizeCheck, readAnalysis } from '../server/check.js';
import { countMarks, readRows, reportOf } from '../shared/marks.js';

async function setup() {
  const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', GEMINI_API_KEY: 'k' }, db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sabaq-')), 'test.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  return { env, db, call, join: async e => (await call('POST', 'register', { name: 'Айгүл', email: e, password: 'good-pass-1', role: 'admin' })).cookie };
}
function fake(t, reply) { const real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real }); globalThis.fetch = async (u, o) => { seen.push(o.body); return reply(seen.length) }; return seen }
const says = x => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: typeof x === 'string' ? x : JSON.stringify(x) }] } }] });

test('anybody opens an account, always a plain teacher, never on a taken address', async () => {
  const { call, join } = await setup(), a = await join('A@x.kz');
  const { user } = await call('GET', 'me', null, a); assert.deepEqual([user.email, user.role], ['a@x.kz', 'teacher']);
  assert.equal((await call('GET', 'users', null, a)).status, 403);
  const reg = async b => (await call('POST', 'register', { name: 'x', password: 'good-pass-1', ...b })).status;
  assert.equal(await reg({ email: 'a@x.kz' }), 409); assert.equal(await reg({ email: 'BOSS@school.test' }), 409, 'the administrator has not signed in yet');
  assert.equal(await reg({ email: 'nope' }), 400); assert.equal(await reg({ email: 'c@x.kz', password: 'short' }), 400); assert.equal(await reg({ email: 'c@x.kz', name: ' ' }), 400);
  assert.equal((await call('POST', 'login', { email: 'boss@school.test', password: 'test-pw' })).status, 200);
  assert.deepEqual((await Promise.all([1, 2].map(() => reg({ email: 'twin@x.kz' })))).sort(), [200, 409]);
  let last; for (let i = 0; i < 40; i++) last = await reg({ email: 'nope' + i + '@x.kz', name: 'n' }); assert.equal(last, 429);
});
test('the AI answers a teacher 10 times, then rests an hour; a failure is not counted; the administrator has no limit', async t => {
  const { db, call, join } = await setup(), a = await join('a@x.kz'), b = await join('b@x.kz'), boss = (await call('POST', 'login', { email: 'boss@school.test', password: 'test-pw' })).cookie;
  let broken = true; fake(t, () => broken ? Response.json({}, { status: 500 }) : says('сәлем'));
  const ask = async who => (await call('POST', 'chat', { messages: [{ role: 'user', text: 'x' }] }, who)), left = async who => call('GET', 'ai-left', null, who);
  assert.equal((await ask(a)).status, 503); assert.equal((await left(a)).left, 10); broken = false;
  await call('POST', 'chat', {}, a); assert.equal((await left(a)).left, 10, 'an empty question costs nothing');
  const all = await Promise.all(Array.from({ length: 14 }, () => ask(a))); assert.equal(all.filter(x => x.status === 200).length, 10); assert.equal(all.filter(x => x.status === 429).length, 4);
  const now = await left(a); assert.equal(now.left, 0); assert.ok(now.minutes >= 59 && now.minutes <= 60, String(now.minutes)); assert.match((await ask(a)).error, /минуттан кейін/);
  assert.equal((await ask(b)).status, 200); assert.equal((await left(b)).left, 9);
  for (let i = 0; i < 12; i++) assert.equal((await ask(boss)).status, 200);
  await db.run("UPDATE attempts SET until=? WHERE key LIKE 'ai10:%'", Date.now() - 1); assert.equal((await left(a)).left, 10); assert.equal((await ask(a)).status, 200); assert.equal((await left(a)).left, 9);
});
test('a photo of a work: the picture goes to the AI, points add up to the maximum', async t => {
  const { call, join } = await setup(), a = await join('a@x.kz'), good = { readable: true, items: [{ q: '1', max: 3, points: 9 }, { q: '2', wrote: '5', right: '6', max: 3, points: 1 }], good: 'g', next: 'n' }, seen = fake(t, () => says(good));
  for (const photos of [undefined, [], ['data:image/svg+xml;base64,AAAA'], ['https://x.kz/a.png']]) assert.equal((await call('POST', 'check', { photos }, a)).status, 400);
  assert.equal(seen.length, 0); assert.equal((await call('POST', 'check', { photos: ['data:image/png;base64,AAAA'] })).status, 401);
  const r = await call('POST', 'check', { photos: ['data:image/png;base64,AAAA'], max: 10, subject: 'Алгебра', grade: 7 }, a);
  assert.equal(r.items.reduce((s, x) => s + x.max, 0), 10); assert.equal(r.items[0].points, r.items[0].max); assert.ok(r.items[1].points < r.items[1].max); assert.equal(r.total, r.items.reduce((s, x) => s + x.points, 0));
  assert.deepEqual(JSON.parse(seen[0]).contents[0].parts[0], { inlineData: { mimeType: 'image/png', data: 'AAAA' } });
  assert.equal(normalizeCheck({ readable: false }, 5).readable, false); assert.throws(() => normalizeCheck({}, 5));
  for (const [n, max] of [[1, 100], [7, 7], [9, 5], [3, 20]]) for (const m of [0, 1, 40]) { const x = normalizeCheck({ items: Array.from({ length: n }, (_, i) => ({ max: i ? m : 5, points: 1 })) }, max); assert.equal(x.items.reduce((s, y) => s + y.max, 0), max); assert.ok(x.items.every(y => y.max >= 1 && y.points <= y.max)) }
});
test('БЖБ results are counted by the site and names never reach the AI', async t => {
  const tasks = [{ goal: 'Ом заңы', max: 4 }, { goal: 'Қуат', max: 6 }], { rows, bad } = readRows('1. Асан Б.\t4\t6\nДана 2 0\n3 5\nЕрлан 5 1\nСая 1\n\n4;3', tasks);
  assert.deepEqual(rows, [{ name: 'Асан Б.', points: [4, 6] }, { name: 'Дана', points: [2, 0] }, { name: '', points: [3, 5] }, { name: '', points: [4, 3] }]); assert.deepEqual(bad, [4, 5]);
  assert.deepEqual(readRows('2 Дана 2 0', tasks).rows, [{ name: 'Дана', points: [2, 0] }]);
  const c = countMarks(tasks, rows); assert.deepEqual([c.average, c.quality, c.passed, c.low.length, c.mid.length, c.high.length], [6.8, 75, 75, 1, 2, 1]); assert.deepEqual(c.goals.map(g => g.pct), [81, 58]); assert.deepEqual(c.goals[1].weak, ['Дана']);
  assert.ok(reportOf({ kind: 'БЖБ', subject: 'Физика', grade: 8, topic: 'Ток' }, c, null).includes('| 2 | Дана | 2 | 0 | 2 | 20 |'));
  const { call, join } = await setup(), a = await join('a@x.kz'), words = { reasons: ['r'], plan: ['p', 'q'], tasks: ['t', 'u'] }, seen = fake(t, () => says(words));
  const r = await call('POST', 'analysis', { kind: 'БЖБ', subject: 'Физика', grade: 8, topic: 'Ток', tasks, rows: rows.map(x => x.points), names: ['Асан'] }, a); assert.deepEqual(r.plan, ['p', 'q']); assert.ok(!/Асан|Дана/.test(seen[0])); assert.ok(seen[0].includes('58%'));
  assert.ok(readAnalysis({ tasks: [], rows: [] }).error); assert.ok(readAnalysis({ tasks, rows: [] }).error);
});
test('homework from the textbook: the page goes to the AI, a doubtful key is refused, an unreadable page costs nothing', async t => {
  const { call, join } = await setup(), a = await join('a@x.kz'), photo = 'data:image/jpeg;base64,AAAA', q = (i, x) => ({ q: `Сұрақ ${i}`, options: ['дұрыс', 'б', 'в', 'г'], answer: 0, why: 'себебі', ...x }), five = [1, 2, 3, 4, 5].map(i => q(i));
  let reply = [{ questions: five.map(x => ({ ...x, answer: 7 })) }, { topic: 'Күш', questions: five }]; const seen = fake(t, () => says(reply.length > 1 ? reply.shift() : reply[0]));
  const ask = b => call('POST', 'book-quiz', { subject: 'Физика', grade: 7, count: 5, ...b }, a), left = async () => (await call('GET', 'ai-left', null, a)).left;
  for (const b of [{}, { topic: ' ' }, { photos: ['https://x.kz/a.png'], topic: 'Күш' }]) assert.equal((await ask(b)).status, 400);
  assert.equal((await call('POST', 'book-quiz', { topic: 'Күш' })).status, 401); assert.equal(seen.length, 0);
  const r = await ask({ photos: [photo] }); assert.equal(r.status, 200); assert.equal(seen.length, 2); assert.match(seen[0], /"data":"AAAA"/); assert.match(seen[0], /ТЕК осы беттегі/);
  assert.equal(r.topic, 'Күш'); assert.equal(r.questions.length, 5); for (const x of r.questions) assert.equal(x.options[x.answer], 'дұрыс');
  assert.equal((await call('POST', 'homework', { title: r.topic, subject: 'Физика', questions: r.questions, ends: Date.now() + 86_400_000, tries: 1, reveal: false }, a)).status, 200);
  assert.equal(await left(), 9); reply = [{ readable: false }]; assert.equal((await ask({ photos: [photo] })).status, 422); assert.equal(await left(), 9);
  reply = [{ topic: 'басқа', questions: five }]; seen.length = 0; const w = await ask({ topic: 'Ньютонның екінші заңы' }); assert.equal(w.topic, 'Ньютонның екінші заңы'); assert.match(seen[0], /Ньютонның екінші заңы/);
  assert.throws(() => normalizeBook({ questions: [q(1), q(1), q(2, { options: ['а', 'А', 'б', 'в'] })] }, 5));
});
