import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDb } from '../server/db.js';
import { leftIn, readyWords, russian, sound, wordsOf } from '../server/ru.js';
import { find } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';
import { textsOf, turned } from '../shared/words.js';

const env = { GEMINI_API_KEY: 'k', WORDS: 'off' }, KAZ = /[әғқңөұүһі]/i;
/** Plays the translator: Kazakh letters become Russian ones. `spoil` may break an answer. */
function fake(t, spoil = x => x) {
  const real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real });
  globalThis.fetch = async (u, o) => {
    const text = JSON.parse(o.body).contents[0].parts[0].text, ask = JSON.parse(text.slice(text.indexOf('\n{"1":') + 1).split('\n\nАЛДЫҢҒЫ')[0]); seen.push(ask);
    const out = Object.fromEntries(Object.entries(ask).map(([k, v]) => [k, 'щ' + v.replace(/[әғқңөұүһі]/gi, c => 'агкноуухи'['әғқңөұүһі'.indexOf(c.toLowerCase())])]));
    return new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(spoil(out, seen.length)) }] }, finishReason: 'STOP' }] }) + '\n\n', { headers: { 'content-type': 'text/event-stream' } });
  };
  return seen;
}
const post = (db, body, more = {}) => russian({ env, db, method: 'POST', path: '/api/ru', body, user: null, allow: async () => true, ip: '1', ...more });

test('a translation must keep numbers and formulas and be Russian', () => {
  assert.ok(sound('Күш 5 Н', 'Сила 5 Н')); assert.ok(!sound('Күш 5 Н', 'Сила 6 Н')); assert.ok(!sound('F = m · a заңы', 'закон силы')); assert.ok(!sound('бір', ''));
  assert.ok(!sound('Қазақ хандығы қашан құрылды?', 'Қазақ хандығы қашан құрылды?')); assert.ok(sound('Қой: «Ол келді»', 'Поставь: «Ол келді»', true));
});
test('answers never become equal', () => {
  const x = turned({ q: 'с', options: ['салу', 'құрылыс', 'үй'], answer: 1, terms: [['а', '1'], ['б', '2']] }, s => ({ салу: 'стройка', құрылыс: 'Стройка' })[s] || s);
  assert.deepEqual(x.options, ['стройка (салу)', 'Стройка (құрылыс)', 'үй']); assert.equal(x.answer, 1);
});
test('slides, plan, sheet and tests come out whole in Russian and are paid for once', async t => {
  const db = await openDb('file::memory:'), seen = fake(t);
  for (const [id, kind] of [['8-13-31', 'deck'], ['8-13-31', 'plan'], ['5-8-3', 'sheet'], ['5-8-3', 'sheets'], ['2-14-5', 'deck'], ['5-0-1', 'plan'], ['8-13-b31', 'exam'], ['5-8-t1', 'exam'], ['5-0-t1', 'exam']]) {
    const l = find(BOOK, id), need = await leftIn(l, kind); let r, n = 0; do r = (await post(db, { id, kind })).body; while (r.left && ++n < 6);
    assert.equal(r.left, 0, id + kind); assert.equal(Object.keys(r.words).length, need.length);
    const before = seen.length, again = (await post(db, { id, kind })).body; assert.equal(seen.length, before); assert.deepEqual(again.words, r.words);
    const w = wordsOf(l.grade), names = need.map(s => r.words[s]); assert.ok(names.every(s => !KAZ.test(s))); assert.ok(w.missing(await textsOf(id, kind)).length >= need.length);
  }
  db.close();
});
test('laboratories, game questions and trial tests are translated too, paid ones only for those who may open them', async t => {
  const db = await openDb('file::memory:'); fake(t); const now = Date.now();
  await db.run("INSERT INTO ubt(id,content,created) VALUES('math-1-0',?,?)", JSON.stringify({ texts: [], questions: [{ q: 'Теңдеуді шеш: 2x = 6', options: ['3', '4', 'шешімі жоқ', '5'], answers: [0], left: [], why: '' }] }), now);
  for (const [id, kind] of [['Алгебра', 'bank'], ['Қазақ тілі', 'bank'], ['ohm', 'lab'], ['free-kt', 'ubt'], ['free-rl', 'ubt']]) { let r, n = 0; do r = (await post(db, { id, kind })).body; while (r.left && ++n < 6); assert.equal(r.left, 0, id); assert.ok(Object.keys(r.words).length > 10, id) }
  const teacher = { id: 'u', role: 'teacher' }, admin = { id: 'a', role: 'admin' };
  for (const [id, kind] of [['heart', 'lab'], ['math-1-0', 'ubt'], ['constructor', 'bank'], ['free-constructor', 'ubt'], ['nope', 'lab']]) { assert.equal((await post(db, { id, kind })).status, 404); assert.equal((await post(db, { id, kind }, { user: teacher })).status, 404) }
  assert.equal(Object.keys((await post(db, { id: 'math-1-0', kind: 'ubt' }, { user: admin })).body.words).length, 2); db.close();
});
test('a wrong answer is asked for again, and what stays wrong is not kept', async t => {
  const db = await openDb('file::memory:'), seen = fake(t, out => ({ ...out, 1: '' })), r = (await post(db, { id: '8-13-31', kind: 'deck' })).body;
  assert.ok(r.left >= 1); assert.ok(Object.keys(r.words).length > 5); assert.equal((await db.first('SELECT COUNT(*) n FROM russian')).n, Object.keys(r.words).length); assert.ok(seen.length >= 2); db.close();
});
test('without a key or over the limit the lesson still opens; strangers cannot send their own text', async () => {
  const db = await openDb('file::memory:');
  assert.equal((await post(db, { id: '8-13-31', kind: 'deck' }, { env: { WORDS: 'off' } })).body.why, 'ai'); assert.equal((await post(db, { id: '8-13-31', kind: 'deck' }, { allow: async () => false })).body.why, 'limit');
  assert.equal((await post(db, { id: '8-13-31', kind: 'x' })).status, 404); assert.equal((await post(db, { id: 'x', kind: 'deck', text: 'сәлем' })).status, 404); assert.equal(await russian({ method: 'GET', path: '/api/ru' }), null); db.close();
});
test('English is kept apart from Russian, and a lesson that is ready in the files never goes to the AI', async t => {
  const db = await openDb('file::memory:'), seen = fake(t), CYR = /[а-яёәғқңөұүһі]/i;
  assert.ok(sound('Күш 5 Н', 'Force 5 N', false, true, 'en')); assert.ok(!sound('Дене неге тоқтайды?', 'Почему тело останавливается?', false, true, 'en'));
  const real = globalThis.fetch; globalThis.fetch = async (u, o) => { const text = JSON.parse(o.body).contents[0].parts[0].text; assert.match(text, /into English/); const ask = JSON.parse(text.slice(text.indexOf('\n{"1":') + 1).split('\n\nАЛДЫҢҒЫ')[0]); return new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(Object.fromEntries(Object.entries(ask).map(([k, v]) => [k, 'word ' + v.replace(/[а-яёәғқңөұүһі]/gi, 'a')]))) }] }, finishReason: 'STOP' }] }) + '\n\n', { headers: { 'content-type': 'text/event-stream' } }) };
  let r, n = 0; do r = (await post(db, { id: '8-13-31', kind: 'plan' }, { lang: 'en' })).body; while (r.left && ++n < 6); assert.equal(r.left, 0); assert.ok(Object.values(r.words).every(s => !CYR.test(s)));
  globalThis.fetch = real; const ru = (await post(db, { id: '8-13-31', kind: 'plan' })).body; assert.ok(Object.values(ru.words).some(s => s.startsWith('щ'))); assert.ok(seen.length);
  const before = seen.length, whole = Object.keys(readyWords('11-5-9')).length; assert.ok(whole > 500); const ready = (await post(db, { id: '11-5-9', kind: 'plan' }, { env: { GEMINI_API_KEY: 'k' } })).body; assert.equal(ready.left, 0); assert.equal(seen.length, before); db.close();
});
test('ready translations: almost every text of every course, with its numbers, in the right letters', async () => {
  const fs = await import('node:fs'), dir = new URL('../public/words/', import.meta.url), files = fs.readdirSync(dir); assert.ok(files.length > 150 && files.length <= 164); let n = 0;
  for (const f of files) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')))) { n++; if (v.length !== 2 || !v[0].trim() || !v[1].trim()) assert.fail(f + ' ' + k); if (/<script|javascript:/i.test(v.join())) assert.fail(f + ' ' + k) }
  assert.ok(n > 190_000, String(n));
  for (const id of ['11-1-5', '11-5-9', '5-3-4', '9-2-20', '11-26-14']) for (const lang of ['ru', 'en']) { const own = readyWords(id); assert.ok((await leftIn(find(BOOK, id), 'plan', {}, lang)).filter(s => !Object.hasOwn(own, s)).length < 3, id + lang) }
});
