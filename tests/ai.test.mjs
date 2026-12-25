import test from 'node:test';
import assert from 'node:assert/strict';
import { chat, writeQuest, writeTest } from '../server/ai.js';
import { speech } from '../server/speech.js';
import { normalizeTest } from '../shared/docs.js';

const env = { GEMINI_API_KEY: 'test' };
const gemini = parts => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts } }] });
function stub(...replies) { const seen = []; globalThis.fetch = async (url, o) => { seen.push({ url, body: JSON.parse(o.body) }); return replies[Math.min(seen.length, replies.length) - 1]() }; return seen }
const base = { topic: 'Күш', subject: 'Физика', grade: 7, language: 'kk' };

test('БЖБ: a malformed answer is retried, primary grades are refused', async () => {
  const good = { tasks: [1, 2, 3].map(() => ({ text: 't', answer: 'a', criterion: 'c', descriptors: [{ text: 'd', points: 1 }, { text: 'e', points: 1 }] })) };
  const seen = stub(() => gemini([{ text: '{"tasks":[]}' }]), () => gemini([{ text: JSON.stringify(good) }]));
  const { content } = await writeTest(env, { ...base, kind: 'БЖБ', points: 15 });
  assert.equal(seen.length, 2);
  assert.ok(content.includes('| Ең жоғары балл | 15 |'));
  await assert.rejects(writeTest(env, { ...base, kind: 'ТЖБ', grade: 3 }), e => e.status === 400);
});
test('quest story, chat and provider errors', async () => {
  stub(() => gemini([{ text: JSON.stringify({ stories: ['а', 'б', 'в', 'г'], hints: ['1', '2'] }) }]));
  assert.deepEqual((await writeQuest(env, { ...base, count: 2, source: '1. q' })).quest.hints, ['1', '2']);
  stub(() => gemini([{ text: 'сәлем' }]));
  assert.equal((await chat(env, [{ role: 'user', text: 'x' }], '')).text, 'сәлем');
  stub(() => Response.json({}, { status: 429 }));
  await assert.rejects(chat(env, [{ role: 'user', text: 'x' }], ''), e => e.status === 429);
  await assert.rejects(chat({}, [], ''), e => e.status === 503);
});
test('an empty OpenAI balance is not reported as a temporary limit', async () => {
  const gpt = { OPENAI_API_KEY: 'test' }, ask = () => chat(gpt, [{ role: 'user', text: 'x' }], '');
  stub(() => Response.json({ error: { code: 'insufficient_quota', type: 'insufficient_quota' } }, { status: 429 }));
  await assert.rejects(ask(), e => e.status === 402 && /балансы бос/.test(e.message));
  stub(() => Response.json({ error: { code: 'rate_limit_exceeded' } }, { status: 429 }));
  await assert.rejects(ask(), e => e.status === 429);
});
test('voice: raw sound becomes WAV', async () => {
  stub(() => gemini([{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(100).toString('base64') } }]));
  const wav = Buffer.from((await speech(env, { text: 'сәлем' })).audio.split(',')[1], 'base64');
  assert.equal(wav.toString('latin1', 0, 4), 'RIFF'); assert.equal(wav.length, 144); assert.equal(wav.readUInt32LE(24), 24000);
});
test('ҰБТ test: broken keys are dropped, the answers stay with their questions', async () => {
  const one = { text: 1, type: 'one', q: 'С', options: ['а', 'б', 'в', 'г'], answers: [2] }, many = { type: 'many', q: 'К', options: ['1', '2', '3', '4', '5', '6'], answers: [4, 0] }, match = { type: 'match', q: 'М', left: ['x', 'y'], options: ['1', '2', '3', '4'], answers: [3, 1] };
  const { questions } = normalizeTest({ texts: [{ title: 'Мәтін', text: 'ұзақ' }], questions: [many, one, one, one, match, { ...one, answers: [9] }] }, 5);
  // Questions about the text come first.
  assert.deepEqual(questions.map(q => q.answers), [[2], [2], [2], [4, 0], [3, 1]]);
  assert.throws(() => normalizeTest({ questions: [{ ...many, answers: [1] }] }, 5));
});
