import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { seasonNow, seasonOf } from '../shared/season.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' };
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sn-')), 'd.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...await r.json() } };
  return { db, call, admin: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
}
test('the calendar changes the season at midnight in Kazakhstan', () => {
  const at = s => seasonOf(Date.parse(s + '+05:00'));
  for (const [day, name] of [['2026-12-01', 'winter'], ['2027-01-15', 'winter'], ['2027-02-28', 'winter'], ['2027-03-01', 'spring'], ['2027-05-31', 'spring'], ['2027-06-01', 'summer'], ['2027-09-01', 'autumn'], ['2027-11-30', 'autumn']]) { assert.equal(at(day + 'T00:00:01'), name, day); assert.equal(at(day + 'T23:59:59'), name, day) }
  assert.equal(seasonNow({ mode: 'off', move: true }), ''); assert.equal(seasonNow({ mode: 'summer', move: true }), 'summer'); assert.equal(seasonNow({ mode: 'toString', move: true }), ''); assert.equal(seasonNow(undefined, Date.parse('2027-04-01')), 'spring');
});
test('only the administrator changes the season, and every page hears of it', async () => {
  const { call, admin, db } = await setup(), now = async () => (await call('GET', 'status')).season, a = (await call('POST', 'register', { name: 'Айгүл', email: 'a@x.kz', password: 'good-pass-1' })).cookie;
  assert.deepEqual(await now(), { mode: 'auto', move: true });
  for (const who of [undefined, a]) assert.ok([401, 403].includes((await call('POST', 'desk/season', { mode: 'summer', move: true }, who)).status));
  for (const bad of [{}, { mode: 'snow', move: true }, { mode: 'constructor', move: true }, { mode: 'winter' }, { mode: 'winter', move: 'yes' }, { mode: ['winter'], move: true }]) assert.equal((await call('POST', 'desk/season', bad, admin)).status, 400, JSON.stringify(bad));
  assert.deepEqual(await now(), { mode: 'auto', move: true });
  assert.deepEqual((await call('POST', 'desk/season', { mode: 'summer', move: false, x: 1 }, admin)).season, { mode: 'summer', move: false }); assert.deepEqual(await now(), { mode: 'summer', move: false });
  await call('POST', 'desk/season', { mode: 'off', move: true }, admin); assert.equal((await now()).mode, 'off');
  await db.run("UPDATE settings SET value='{\"mode\":\"x\"}' WHERE key='season'"); assert.deepEqual(await now(), { mode: 'auto', move: true });
});
