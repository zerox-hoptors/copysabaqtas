import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSvg, generateImage, generateMaterial } from '../server/ai.js';
import { make, normalizeHtml, normalizeQuarter, song, speech } from '../server/media.js';
import { normalizeTest } from '../shared/docs.js';

const env = { GEMINI_API_KEY: 'test' }, b = { topic: 'Күш', subject: 'Физика', grade: 7, language: 'kk' };
const gemini = parts => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts } }] });
function stub(...list) { const seen = []; globalThis.fetch = async (url, o) => { seen.push({ url: String(url), body: JSON.parse(o.body) }); const x = list[Math.min(seen.length, list.length) - 1]; return typeof x === 'function' ? x() : gemini([{ text: typeof x === 'string' ? x : JSON.stringify(x) }]) }; return seen }

test('every picture tool returns clean data and asks again when it is broken', async () => {
  const cases = {
    story: { title: 'T', hero: 'girl', panels: Array(6).fill({ image: 'a', caption: 'b', lines: [{ who: 'А', text: 'б' }] }), questions: ['?'] },
    show: { title: 'T', slides: [{ type: 'title', title: 'a' }, { type: 'compare', title: 'b', left: { points: ['x'] }, right: { points: ['y'] } }, { type: 'quiz', title: 'q', options: ['1', '2'], answer: 1 }, { type: 'nonsense', title: 'c', points: ['z'] }, { type: 'quiz', title: 'bad', options: ['1', '2'], answer: 7 }] },
    visual: { title: 'T', blocks: Array(6).fill({ icon: '⚡', title: 'a', text: 'b' }) },
    video: { title: 'T', scenes: Array(5).fill({ title: 'a', say: 'b c', show: ['d'], icons: ['⚡'] }) },
    music: { title: 'T', parts: [{ name: '1', lines: ['а'] }, { name: '2', lines: ['б'] }], melody: [1] },
    model: { title: 'T', parts: [{ shape: 'sphere', at: [0, 0, 0], size: 2, color: 'red' }, { shape: 'stick', at: [0, 0, 0], to: [1, 1, 999] }, { shape: 'box' }, { shape: 'evil' }] },
    topics: { topics: ['а', 'б', 'а'] },
  };
  const got = {};
  for (const [tool, good] of Object.entries(cases)) { const seen = stub('{}', good); got[tool] = (await make(env, { ...b, tool })).data; assert.equal(seen.length, 2, tool) }
  assert.deepEqual(got.show.slides.map(x => x.type), ['title', 'compare', 'quiz', 'points']);
  assert.equal(got.model.parts.length, 3); assert.equal(got.model.parts[0].color, '#c0a080'); assert.equal(got.model.parts[1].to[2], 20);
  assert.ok(got.music.melody.length >= 8); assert.deepEqual(got.topics.topics, ['а', 'б']);
});
test('a generated page is cut out of the answer and cannot reach the network', async () => {
  const page = `<!DOCTYPE html><html><head><title>Зертхана</title></head><body>${'<p>x</p>'.repeat(120)}<script>1</script></body></html>`;
  stub('Міне:\n```html\n' + page + '\n```');
  const { data } = await make(env, { ...b, tool: 'lab' });
  assert.equal(data.title, 'Зертхана'); assert.match(data.html, /^<!DOCTYPE/); assert.match(data.html, /default-src 'none'/);
  assert.equal(normalizeHtml('<p>сәлем</p>'), null);
});
test('a year plan quarter has exactly the calendar hours', () => {
  const r = n => ({ sections: [{ name: 'Б', lessons: [...Array(n).fill({ topic: 'т', objective: 'м', hours: 1 }), { topic: 'ТЖБ', objective: 'м', hours: 1 }] }] });
  for (const h of [10, 13]) assert.equal(normalizeQuarter(r(8), h).rows.reduce((a, x) => a + x.hours, 0), h);
  assert.equal(normalizeQuarter(r(8), 13).rows.at(-1).hours, 1);
  assert.throws(() => normalizeQuarter(r(20), 10)); assert.throws(() => normalizeQuarter(r(3), 30));
});
test('video summary: YouTube goes to Gemini as a file, bad links and short texts are refused', async () => {
  const seen = stub('# Конспект');
  assert.equal((await make(env, { ...b, tool: 'summary', url: 'https://youtu.be/9hE5-98ZeCg?t=3' })).data.content, '# Конспект');
  assert.deepEqual(seen[0].body.contents[0].parts[0], { fileData: { fileUri: 'https://www.youtube.com/watch?v=9hE5-98ZeCg' } });
  await assert.rejects(make(env, { ...b, tool: 'summary', url: 'https://evil.test/watch?v=9hE5-98ZeCg' }), e => e.status === 400);
  await assert.rejects(make(env, { ...b, tool: 'summary', source: 'қысқа' }), e => e.status === 400);
  await assert.rejects(make({ OPENAI_API_KEY: 'x' }, { ...b, tool: 'summary', url: 'https://youtu.be/9hE5-98ZeCg' }), e => e.status === 503);
});
test('voice: raw sound becomes WAV; a paid song model is explained', async () => {
  stub(() => gemini([{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: Buffer.alloc(100).toString('base64') } }]));
  const wav = Buffer.from((await speech(env, { text: 'сәлем' })).audio.split(',')[1], 'base64');
  assert.equal(wav.toString('latin1', 0, 4), 'RIFF'); assert.equal(wav.length, 144); assert.equal(wav.readUInt32LE(24), 24000);
  stub(() => Response.json({}, { status: 429 }));
  await assert.rejects(song(env, { text: 'ән' }), e => /ақылы/.test(e.message));
});
test('ҰБТ test: broken keys are dropped, the answer key matches', async () => {
  const one = { text: 1, type: 'one', q: 'С', options: ['а', 'б', 'в', 'г'], answers: [2] }, many = { type: 'many', q: 'К', options: ['1', '2', '3', '4', '5', '6'], answers: [4, 0] }, match = { type: 'match', q: 'М', left: ['x', 'y'], options: ['1', '2', '3', '4'], answers: [3, 1] };
  stub({ texts: [{ title: 'Мәтін', text: 'ұзақ' }], questions: [many, one, one, one, match, { ...one, answers: [9] }] });
  const { content } = await generateMaterial(env, { ...b, kind: 'ҰБТ тесті', count: 5 });
  assert.match(content, /\| 1 \| C \|/); assert.match(content, /\| 4 \| A, E \|/); assert.match(content, /1 – D, 2 – B/);
  assert.throws(() => normalizeTest({ questions: [{ ...many, answers: [1] }] }, 5));
});
test('without a paid key the text model draws the picture, and the drawing is harmless', async () => {
  const svg = '<svg viewBox="0 0 10 10" onload="x()"><script>1</script><rect/><circle/><path/><image href="https://evil.test/a.png"/><use href="#a"/></svg>';
  globalThis.fetch = async url => /image/.test(String(url)) ? Response.json({}, { status: 429 }) : gemini([{ text: '```svg\n' + svg + '\n```' }]);
  const r = await generateImage(env, { prompt: 'su' }), s = Buffer.from(r.image.split(',')[1], 'base64').toString();
  assert.ok(r.drawn); assert.doesNotMatch(s, /script|evil|onload/); assert.match(s, /href="#a"/); assert.equal(cleanSvg('жоқ'), null);
});
