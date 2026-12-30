import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../server/app.js';
import { TOOLS } from '../shared/agent.js';

let n = 0;
const post = (body, headers = {}) => api(new Request('https://example.test/api/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), {}, null);
const read = async r => { const s = await r.text(); return JSON.parse(/^data: (.*)$/m.exec(s)?.[1] ?? s) };
const ask = async (method, params) => (await read(await post({ jsonrpc: '2.0', id: ++n, method, params }))).result;
const call = async (name, args) => { const r = await ask('tools/call', { name, arguments: args }), text = r.content[0].text; return r.isError ? { bad: text } : /^[{[]/.test(text) ? JSON.parse(text) : text };

test('an agent sees three tools and needs neither an account nor the database', async () => {
  const hi = await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  assert.equal(hi.serverInfo.name, 'sabaq-time');
  const { tools } = await ask('tools/list', {});
  assert.deepEqual(tools.map(t => t.name), TOOLS.map(t => t.name)); assert.ok(tools.every(t => t.annotations.readOnlyHint));
});

test('lessons are found in both languages and by the code of an objective', async () => {
  const kk = await call('find_lessons', { query: 'температура шкалалары', grade: 8 }), ru = await call('find_lessons', { query: 'температурные шкалы', grade: 8, language: 'ru' }), code = await call('find_lessons', { query: '8.3.1.3' });
  assert.ok(kk.lessons.some(l => l.id === '8-13-1')); assert.ok(ru.lessons.some(l => l.id === '8-13-1'), JSON.stringify(ru).slice(0, 400));
  assert.ok(ru.lessons[0].url.startsWith('https://example.test/?lang=ru#/lesson/8-')); assert.ok(code.lessons.some(l => l.id === '8-13-1'));
  const many = await call('find_lessons', { query: 'есеп' }); assert.equal(many.lessons.length, 20); assert.ok(many.total > 20);
  assert.equal((await call('find_lessons', { query: 'температура', subject: 'Биология', grade: 8 })).lessons.filter(l => l.subject !== 'Биология').length, 0);
});

test('a plan comes whole, and wrong questions get an answer instead of a crash', async () => {
  const plan = await call('get_lesson_plan', { id: '8-13-1' }); assert.match(plan, /Сабақтың барысы/); assert.match(plan, /https:\/\/example\.test\/#\/lesson\/8-13-1/); assert.doesNotMatch(plan, /undefined/);
  assert.ok((await call('get_lesson_plan', { id: '8-99-1' })).bad); assert.equal((await call('list_subjects', { grade: 8 })).grade, 8);
  assert.ok((await call('find_lessons', { query: '!!' })).bad);
  const wrong = await read(await post({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_subjects', arguments: { grade: 99 } } })); assert.ok(wrong.error || wrong.result.isError);
});

test('the address never keeps a connection open and refuses strange messages', async () => {
  assert.equal((await post('not json')).status, 400); assert.equal((await post('[]')).status, 400); assert.equal((await post('"' + 'a'.repeat(100_001) + '"')).status, 413);
  assert.equal((await post({ jsonrpc: '2.0', id: 1, method: 'subscriptions/listen', params: {} })).status, 404);
  assert.equal((await api(new Request('https://example.test/api/mcp'), {}, null)).status, 405);
  // The rest of the server still refuses other sites and still needs its database.
  assert.equal((await api(new Request('https://example.test/api/login', { method: 'POST', headers: { Origin: 'https://other.test' }, body: '{}' }), {}, null)).status, 403);
  assert.equal((await post({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, { Origin: 'https://other.test' })).headers.get('access-control-allow-origin'), '*');
});
