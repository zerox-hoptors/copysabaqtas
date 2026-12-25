// The reader's voice for video lessons.
import { AIError, fail, gemini, models, unpaid } from './ai.js';

const wav = (pcm, rate) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
};
async function audio(env, list, body, deadline) {
  let last = 0;
  for (const model of list) try {
    const { r, d } = await gemini(env, model, typeof body === 'function' ? body(model) : body, deadline); last = r.status;
    const x = (d.candidates?.[0]?.content?.parts || []).map(p => p.inlineData).find(y => y?.data && /^audio\//.test(y.mimeType));
    if (r.ok && x) { const raw = /L16|pcm/i.test(x.mimeType), data = raw ? wav(Buffer.from(x.data, 'base64'), Number(/rate=(\d+)/.exec(x.mimeType)?.[1]) || 24000).toString('base64') : x.data; return { audio: `data:${raw ? 'audio/wav' : x.mimeType.split(';')[0]};base64,${data}` } }
    if (r.ok) last = 422;
    console.warn('Audio refused', model, last); if (last === 401) break;
  } catch (e) { if (e instanceof AIError) throw e; last = 504; console.warn('Audio failed', model, e?.message) }
  return { last };
}
export async function speech(env, { text, voice }) {
  const deadline = Date.now() + 54000, man = voice === 'man'; let last = 503;
  if (env.GEMINI_API_KEY) {
    const a = await audio(env, models(env.GEMINI_TTS_MODEL, ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview']), model => {
      // The 3.8 voices take the name directly; the older preview uses the nested form.
      const name = man ? 'Charon' : 'Kore', voiceConfig = /-3\.1-|-2\.5-/.test(model) ? { prebuiltVoiceConfig: { voiceName: name } } : { voice: name };
      return { contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig } } };
    }, deadline);
    if (a.audio) return a; last = a.last;
  }
  if (env.OPENAI_API_KEY) try {
    const r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENAI_API_KEY }, body: JSON.stringify({ model: env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts', voice: man ? 'onyx' : 'nova', input: text, response_format: 'mp3' }), signal: AbortSignal.timeout(Math.max(1000, deadline - Date.now())) });
    if (r.ok) return { audio: 'data:audio/mpeg;base64,' + Buffer.from(await r.arrayBuffer()).toString('base64') };
    last = unpaid(await r.json().catch(() => ({}))) ? 402 : r.status;
  } catch (e) { last = 504; console.warn('OpenAI speech failed', e?.message) }
  throw fail(last);
}
