import test from 'node:test';
import assert from 'node:assert/strict';
import { chat, listen, structured } from '../server/ai.js';

const env = { GEMINI_API_KEY: 'test' }, ask = (hear = () => {}) => listen(hear, () => chat(env, [{ role: 'user', text: 'x' }], ''));
const wait = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(new Error('aborted')) }) });
/** A streamed answer: [milliseconds to wait, words] pairs. */
const sse = (signal, parts, end = 'STOP') => new Response(new ReadableStream({ async start(c) {
  try { for (const [i, [ms, text]] of parts.entries()) { await wait(ms, signal); c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, ...(end && i === parts.length - 1 ? { finishReason: end } : {}) }] })}\r\n\r\n`)) } c.close() } catch (e) { c.error(e) }
} }), { headers: { 'Content-Type': 'text/event-stream' } });
const model = url => /models\/([^:]+):/.exec(url)[1];

test('words arrive while they are written, and thinking is kept short', async () => {
  const heard = [], bodies = [];
  globalThis.fetch = async (url, o) => { bodies.push([String(url), JSON.parse(o.body)]); return sse(o.signal, [[5, 'Сәлем, '], [5, 'ұстаз!']]) };
  assert.equal((await ask(x => heard.push(x))).text, 'Сәлем, ұстаз!');
  assert.deepEqual(heard, [{ t: 'Сәлем, ' }, { t: 'ұстаз!' }]);
  assert.match(bodies[0][0], /:streamGenerateContent\?alt=sse$/);
  assert.equal(bodies[0][1].generationConfig.thinkingConfig.thinkingLevel, 'MINIMAL');
  for (const [how, level] of [[undefined, 'MINIMAL'], [{ deep: true }, 'LOW']]) {
    await structured(env, 'x', r => r, Date.now() + 5000, how).catch(() => {});
    assert.equal(bodies.at(-1)[1].generationConfig.thinkingConfig.thinkingLevel, level);
  }
});
test('a silent model does not hold the teacher up: the next one answers', async () => {
  const seen = [], t = Date.now(); let stopped = false;
  globalThis.fetch = async (url, o) => { seen.push(model(url)); if (seen.length === 1) { o.signal.addEventListener('abort', () => { stopped = true }); await wait(60_000, o.signal) } return sse(o.signal, [[5, 'дайын']]) };
  assert.equal((await ask()).text, 'дайын');
  assert.ok(Date.now() - t < 4500); assert.equal(seen.length, 2); assert.ok(stopped);
});
test('a refusing model is skipped at once and rests; a cut-off answer starts over', async () => {
  const seen = [], heard = [];
  globalThis.fetch = async (url, o) => { seen.push(model(url)); return seen.length === 1 ? Response.json({}, { status: 429 }) : seen.length === 2 ? sse(o.signal, [[1, 'жарт']], '') : sse(o.signal, [[1, 'толық']]) };
  const t = Date.now(); assert.equal((await ask(x => heard.push(x))).text, 'толық'); assert.ok(Date.now() - t < 1000);
  assert.deepEqual(heard, [{ t: 'жарт' }, { r: 1 }, { t: 'толық' }]);
  const first = seen[0]; seen.length = 5; await ask(); assert.notEqual(seen[5], first);
});
