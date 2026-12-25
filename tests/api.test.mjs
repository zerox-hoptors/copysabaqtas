import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { blankAssessment, blankLesson, gradeScale, normalizeAssessment, normalizeGame, normalizeLesson, renderAssessment, renderLesson } from '../shared/docs.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' };
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sabaq-')), 'test.sqlite'));
  const call = async (method, route, body, cookie, headers = {}) => {
    const r = await api(new Request('http://localhost/api/' + route, { method, headers: { ...(cookie && { cookie }), ...headers }, body: body && JSON.stringify(body) }), env, db);
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) };
  };
  const login = async (email, password) => (await call('POST', 'login', { email, password })).cookie;
  return { db, call, login };
}

test('full account flow: request → administrator creates → teacher signs in', async () => {
  const { call, login } = await setup();
  assert.equal((await call('POST', 'users', { name: 'X', email: 'x@x.kz', password: '12345678' })).status, 401);
  assert.equal((await call('POST', 'requests', { name: 'Айгүл', email: 'a@x.kz', phone: '1' })).status, 400);
  assert.equal((await call('POST', 'requests', { name: 'Айгүл', email: 'a@x.kz', phone: '+7 700 000 00 00' })).status, 200);
  assert.equal((await call('POST', 'login', { email: env.ADMIN_EMAIL, password: 'wrong' })).status, 401);
  const admin = await login('BOSS@school.test', env.ADMIN_PASSWORD);
  assert.ok(admin);
  const { requests } = await call('GET', 'requests', null, admin);
  assert.equal(requests.length, 1);
  assert.equal((await call('POST', 'users', { name: 'Айгүл', email: 'a@x.kz', password: 'short' }, admin)).status, 400);
  assert.equal((await call('POST', 'users', { name: 'Айгүл', email: 'a@x.kz', password: 'good-pass-1', requestId: requests[0].id, role: 'admin' }, admin)).status, 200);
  assert.equal((await call('GET', 'requests', null, admin)).requests[0].status, 'approved');
  const teacher = await login('a@x.kz', 'good-pass-1');
  assert.equal((await call('GET', 'me', null, teacher)).user.role, 'teacher');
  for (const [m, p] of [['GET', 'users'], ['POST', 'users'], ['DELETE', 'users'], ['GET', 'requests'], ['GET', 'stats'], ['POST', 'moderate']])
    assert.equal((await call(m, p, m === 'GET' ? null : {}, teacher)).status, 403, m + p);
  const { users } = await call('GET', 'users', null, admin);
  assert.ok(!('password' in users[0]));
  await call('PATCH', 'users', { id: users.find(u => u.role === 'teacher').id, name: 'Айгүл', email: 'a@x.kz', password: 'other-pass-1' }, admin);
  assert.equal((await call('GET', 'me', null, teacher)).user, null);
});

test('materials stay private until approved and cannot be edited by others', async () => {
  const { call, login } = await setup();
  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
  for (const x of ['a', 'b']) await call('POST', 'users', { name: x, email: x + '@x.kz', password: 'good-pass-1' }, admin);
  const a = await login('a@x.kz', 'good-pass-1'), b = await login('b@x.kz', 'good-pass-1');
  const { id, published } = await call('POST', 'materials', { title: 'T', content: 'C', grade: 5, subject: 'Физика', kind: 'ҚМЖ', published: true }, a);
  assert.equal(published, 2);
  assert.equal((await call('GET', 'material?id=' + id, null, b)).status, 404);
  assert.equal((await call('POST', 'materials', { id, title: 'hack', content: 'x' }, b)).status, 403);
  assert.equal((await call('DELETE', 'materials', { id }, b)).status, 404);
  assert.equal((await call('GET', 'play?id=' + id)).status, 404);
  await call('POST', 'moderate', { id, approve: true }, admin);
  assert.equal((await call('GET', 'material?id=' + id, null, b)).material.title, 'T');
  assert.equal((await call('GET', 'materials?scope=library', null, b)).materials.length, 1);
  const g = await call('POST', 'materials', { title: 'G', content: '{}', kind: 'Ойын жинағы' }, a);
  assert.equal((await call('GET', 'play?id=' + g.id)).game.title, 'G');
});

test('login limit, foreign origin and photo type checks', async () => {
  const { call, login } = await setup();
  assert.equal((await call('POST', 'login', {}, null, { origin: 'https://evil.test' })).status, 403);
  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
  assert.equal((await call('POST', 'photos', { data: 'data:image/svg+xml;base64,AAAA' }, admin)).status, 400);
  const { id } = await call('POST', 'photos', { data: 'data:image/png;base64,AAAA', name: 'a' }, admin);
  assert.ok(id);
  assert.equal((await call('GET', 'photo?id=' + id)).status, 401);
  let last;
  for (let i = 0; i < 11; i++) last = await call('POST', 'login', { email: 'q@q.kz', password: 'x' });
  assert.equal(last.status, 429);
});

test('ҚМЖ follows the №130 form and the minutes always add up', () => {
  for (const total of [35, 40, 45]) {
    const p = normalizeLesson({ stages: [3, 50, 4, 9].map(minutes => ({ name: 'к', minutes, teacher: 'a|b\nc', student: 's' })) }, total);
    assert.equal(p.stages.reduce((a, s) => a + s.minutes, 0), total);
  }
  const md = renderLesson(blankLesson(40), { subject: 'Физика', grade: 7, topic: 'Күш', lang: 'kk' });
  for (const x of ['Қысқа мерзімді (сабақ) жоспар', 'Бөлім', 'Педагогтің Т.А.Ә.', 'Күні', 'Сынып', 'Қатысушылар саны', 'Қатыспағандар саны', 'Сабақтың тақырыбы', 'оқыту мақсаттары', 'Сабақтың мақсаты', '| Сабақтың кезеңі / уақыт | Педагогтің әрекеті | Оқушының әрекеті | Бағалау | Ресурстар |']) assert.ok(md.includes(x), x);
});

test('БЖБ/ТЖБ points match the maximum and the grade scale', () => {
  const raw = { tasks: [1, 2, 3].map(() => ({ text: 't', answer: 'a', descriptors: [{ text: 'd', points: 9 }, { text: 'e', points: 1 }] })) };
  for (const max of [7, 20, 25, 30]) assert.equal(normalizeAssessment(raw, max).tasks.reduce((a, t) => a + t.points, 0), max);
  assert.deepEqual(gradeScale(20).map(g => [g.from, g.to]), [[0, 7], [8, 12], [13, 16], [17, 20]]);
  const md = renderAssessment(blankAssessment(25), { kind: 'ТЖБ', subject: 'Химия', grade: 8, topic: 'Су', points: 25, lang: 'kk' });
  for (const x of ['Дескриптор', 'Жауап кілті', 'Балл қою кестесі', 'Бағалау критерийі']) assert.ok(md.includes(x), x);
});

test('broken AI game data is rejected', () => {
  assert.throws(() => normalizeGame({ questions: [{ q: 'a', options: ['1', '1', '2', '3'], answer: 0 }], pairs: [] }));
});
