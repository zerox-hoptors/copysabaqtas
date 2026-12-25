import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { badge, buildTasks, digit, gift, rank } from '../server/quest.js';
import { normalizeQuest } from '../server/ai.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' };
const questions = Array.from({ length: 8 }, (_, i) => ({ q: 'Сұрақ ' + i, options: ['дұрыс', 'б' + i, 'в' + i, 'г' + i], answer: 0, why: 'себебі', hint: 'көмек' }));
async function setup(o = {}) {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'quest-')), 't.sqlite'));
  const call = async (method, route, body, who = {}) => {
    const r = await api(new Request('http://localhost/api/' + route, { method, headers: { ...(who.cookie && { cookie: who.cookie }), ...(who.token && { 'x-player': who.token }) }, body: body && JSON.stringify(body) }), env, db);
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json()) };
  };
  const teacher = { cookie: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
  const { id } = await call('POST', 'quest', { title: 'Сынақ', questions, teams: 2, rooms: 2, ...o }, teacher), look = () => call('GET', 'quest?id=' + id, null, teacher), { code } = await look();
  const join = (name, team = 0) => call('POST', 'quest-join', { code, name, team, avatar: '🦊' });
  const step = (action, x) => call('POST', 'quest-step', { id, action, ...x }, teacher), me = k => call('GET', 'quest-me', null, k);
  const right = (t, k) => call('POST', 'quest-answer', { task: t.n, choice: t.options.indexOf('дұрыс') }, k);
  return { db, call, teacher, id, code, look, join, step, me, right, g: await db.first('SELECT * FROM quest WHERE id=?', id) };
}
const secret = (g, team, room) => [0, 1, 2, 3].map(i => digit(g, team, room * 4 + i)).join('');

test('a team escapes and the game closes itself', async () => {
  const { call, code, join, step, me, right, g } = await setup();
  assert.equal((await call('POST', 'quest-join', { code: '000000', check: true })).status, 404);
  assert.deepEqual((await call('POST', 'quest-join', { code, check: true })).teams, [[], []]);
  const a = await join('Али'), b = await join('Дана'); await join('Ерасыл', 1);
  assert.equal((await join('али')).status, 409); assert.equal((await join('Жаңа', 7)).status, 400);
  assert.equal((await me(a)).phase, 'lobby'); assert.equal((await right({ n: 0, options: [] }, a)).note, 'Квест әлі басталған жоқ.');
  assert.equal((await step('start')).phase, 'play');
  let s = await me(a);
  assert.equal(s.tasks.length, 4); assert.equal(s.theme, 'palace');
  assert.ok(!JSON.stringify(s).includes('answer') && !JSON.stringify(s).includes('себебі'), 'answers stay on the server');
  // A wrong answer locks the thing for the team, and the option is crossed out.
  const t = s.tasks[0], bad = t.options.indexOf(t.options.find(x => x !== 'дұрыс'));
  s = await call('POST', 'quest-answer', { task: t.n, choice: bad }, a); assert.equal(s.note, 'Қате жауап'); assert.deepEqual(s.tasks[0].wrong, [bad]); assert.ok(s.tasks[0].waitIn > 7000);
  assert.match((await right(t, b)).note, /бұғатталды/); assert.equal((await me(b)).tasks[0].done, false);
  assert.equal((await call('POST', 'quest-answer', { task: 4, choice: 0 }, a)).tasks.some(x => x.done), false, 'the next room is closed');
  for (const x of s.tasks.slice(1)) await right(x, a);
  s = await me(b);
  assert.ok(s.tasks.slice(1).every(x => x.done && x.digit === null && x.who === 'Али'), 'only the solver knows the digit');
  assert.equal((await me(a)).tasks[1].digit, digit(g, 0, 1));
  assert.match((await call('POST', 'quest-open', { room: 0, code: secret(g, 0, 0) }, a)).note, /төрт/);
});
test('locks, gifts, freezing, help and the end', async () => {
  const { db, call, look, join, step, me, right, g, id, teacher } = await setup();
  const a = await join('Али'), b = await join('Дана'), c = await join('Ерасыл', 1); await step('start');
  const solveRoom = async k => { for (const x of (await me(k)).tasks) if (!x.done) await right(x, k) };
  // Two pupils answering together do not get the gift twice.
  const first = (await me(a)).tasks; for (const x of first) await Promise.all([right(x, a), right(x, b), right(x, a)]);
  const kind = [0, 1, 2, 3].map(i => gift(g, i)).filter(Boolean); assert.equal(kind.length, 1);
  let row = await db.first('SELECT * FROM quest_teams WHERE game=? AND team=0', id); assert.equal(row.keys + row.freezes + row.extra / 30_000, 1);
  assert.equal((await db.first('SELECT SUM(correct) n FROM quest_players WHERE game=?', id)).n, 4);
  let s = await call('POST', 'quest-open', { room: 0, code: secret(g, 0, 0) === '1111' ? '2222' : '1111' }, a); assert.match(s.note, /Код қате/); assert.ok(s.lockIn > 4000);
  assert.match((await call('POST', 'quest-open', { room: 0, code: secret(g, 0, 0) }, a)).note, /бұғатталды/);
  await db.run('UPDATE quest_teams SET lock=0');
  await Promise.all([a, b].map(k => call('POST', 'quest-open', { room: 0, code: secret(g, 0, 0) }, k)));
  s = await me(b); assert.equal(s.room, 1); assert.equal(s.theme, 'ship');
  // A pupil who left does not take the digit away.
  await right(s.tasks[0], a); assert.equal((await me(b)).tasks[0].digit, null);
  await db.run('UPDATE quest_players SET seen=1 WHERE name=?', 'Али'); assert.equal((await me(b)).tasks[0].digit, digit(g, 0, 4));
  // Help costs time and leaves the right option; the second tap is free.
  const before = (await me(b)).leftIn; await call('POST', 'quest-help', { task: 5 }, b); s = await call('POST', 'quest-help', { task: 5 }, b);
  assert.ok(before - s.leftIn >= 30_000 && before - s.leftIn < 32_000); assert.equal(s.tasks[1].wrong.length, 2); assert.equal(s.tasks[1].hint, 'көмек'); assert.ok(!s.tasks[1].wrong.includes(s.tasks[1].options.indexOf('дұрыс')));
  await db.run('UPDATE quest_teams SET freezes=2,keys=1 WHERE team=0');
  s = await call('POST', 'quest-freeze', { team: 1 }, b); assert.equal(s.freezes, 1); assert.match((await right((await me(c)).tasks[0], c)).note, /мұздап/);
  assert.match((await call('POST', 'quest-freeze', { team: 1 }, b)).note, /жаңа ғана/); assert.equal((await me(b)).freezes, 1);
  const keys = 1 + Number(gift(g, 6) === 'key') - 1; s = await call('POST', 'quest-key', { task: 6 }, b); assert.equal(s.tasks[2].how, 'key'); assert.equal(s.keys, keys);
  assert.equal((await call('POST', 'quest-step', { id, action: 'key', team: 1 }, teacher)).teams.find(t => t.team === 1).keys, 1);
  await solveRoom(b); s = await call('POST', 'quest-open', { room: 1, code: secret(g, 0, 1) }, b); assert.equal(s.done, true); assert.equal(s.phase, 'play');
  // The other team runs out of time: the game ends with nobody pressing anything.
  await db.run('UPDATE quest SET ends=1 WHERE id=?', id); s = await me(c); assert.equal(s.phase, 'end'); assert.equal(s.place, 2); assert.equal((await me(b)).place, 1);
  const end = await look(); assert.equal(end.phase, 'end'); assert.equal(end.code, ''); assert.ok(end.players.every(p => p.badge.length === 3)); assert.equal(end.teams[0].done, true); assert.ok(end.stats.length >= 8);
  assert.equal((await call('GET', 'quest?id=' + id)).status, 401);
  assert.equal((await call('DELETE', 'quest', { id }, teacher)).ok, true); assert.equal((await me(a)).status, 404); assert.equal((await db.first('SELECT COUNT(*) n FROM quest_tasks')).n, 0);
});
test('the last team out ends the game', async () => {
  const { call, join, step, me, right, g } = await setup({ teams: 1, rooms: 1 }), a = await join('Али'); await step('start');
  for (const x of (await me(a)).tasks) await right(x, a);
  assert.equal((await call('POST', 'quest-open', { room: 0, code: secret(g, 0, 0) }, a)).phase, 'end');
});
test('tasks from pairs, ranking, badges and AI stories', () => {
  const [own, extra] = buildTasks([{ q: 'x', options: ['1', '1', '2', '3'], answer: 0 }, questions[0]], [['a', '1'], ['b', '2'], ['c', '3'], ['d', '4'], ['a', '5']]);
  assert.equal(own.length, 1); assert.equal(extra.length, 5); assert.ok(!extra[0].options.slice(1).includes('5'));
  const t = (team, o) => ({ team, done: 0, extra: 0, room: 0, solved: 0, last: 0, ...o });
  assert.deepEqual(rank([t(0, { room: 1, solved: 5 }), t(1, { done: 900, extra: 0 }), t(2, { done: 950, extra: 100 }), t(3, { room: 1, solved: 6 })]).map(x => x.team), [2, 1, 3, 0]);
  const p = o => ({ team: 0, correct: 0, wrong: 0, opened: 0, froze: 0, ...o }), all = [p({ correct: 5 }), p({ correct: 1, opened: 1 }), p({}), p({ correct: 1, wrong: 1, team: 1 })];
  assert.deepEqual(all.map(x => badge(x, all, 0)[1]), ['Данышпан', 'Құлып шебері', 'Жеңімпаз', 'Ізкесуші']);
  assert.deepEqual(normalizeQuest({ stories: ['а', 'б', 'в', 'г'], hints: ['1'] }, 2).hints, []); assert.throws(() => normalizeQuest({ stories: ['а'] }, 0));
});
