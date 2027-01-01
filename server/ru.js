// The Russian and English side of the lessons. Names, goals and set phrases come from the dictionaries of the site; the lessons themselves are translated beforehand (public/words, one file a course). Only what those files lack is translated by the AI, once, and kept.
// The browser sends only the number of a lesson and the kind of its file: the texts are put together here, so the AI never translates words sent by a stranger.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { AIError, aiReady, structured } from './ai.js';
import { fail, ok } from './live.js';
import { find, SUBJECTS } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';
import { SAMPLES } from '../shared/samples/index.js';
import { translator } from '../shared/translate.js';
import { BANK } from '../shared/bank.js';
import { FULL } from '../shared/lab/full.js';
import { labOf } from '../shared/lab/list.js';
import { olympSet } from '../shared/olymp.js';
import { FREE_UBT, setOf, UBT } from '../shared/ubt.js';
import { ubtOpen } from './extra.js';
import { mayOpen } from './pay.js';
import { KINDS, labText, leftOf, stringsOf, textsOf, WHOLE } from '../shared/words.js';

const read = f => JSON.parse(readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')), ready = new Map();
const base = {}, KEPT = new Map(), readOr = f => { try { return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')) } catch { return {} } };
/** The same for laboratories, the questions of the games and the free trial tests. They go out only through /api/ru, since some are paid. */
let WHOLES;
/** The same translator as in the browser (src/lang/index.ts), one for a grade. */
export function wordsOf(grade, lang = 'ru') {
  const id = lang + grade;
  if (!ready.has(id)) { const b = base[lang] ??= [read(lang + '.json'), read(lang + '/doc.json')], t = translator({ ...b[0], ...b[1] }, k => k in b[1]); t.add(read(`${lang}/g${grade}.json`)); ready.set(id, t) }
  return ready.get(id);
}
/** The ready translations of a course, Kazakh → [Russian, English]. The browser reads the same file by itself. */
export function readyWords(id) {
  const c = id.split('-').slice(0, 2).join('-');
  if (!KEPT.has(c)) { if (KEPT.size > 11) KEPT.clear(); KEPT.set(c, readOr(`../public/words/${c}.json`)) }
  return KEPT.get(c);
}
const KAZ = /[әғқңөұүһі]/i, PART = 2400, ITEMS = 45, AT_ONCE = 4, SPAN = 45_000;
const signs = s => [...s.matchAll(/\d+|[=<>≤≥≈√∑∠Δα-ωΑ-Ω₀-₉⁰¹²³⁴-⁹→]/g)].map(m => m[0]).sort().join(' ');
/** Is this a translation of the text? Numbers and formulas must be the same, and Russian (or English) must have come out. */
export function sound(kk, ru, own, strict = true, lang = 'ru') {
  const ALIEN = lang === 'en' ? /[а-яёәғқңөұүһі]/i : KAZ;
  if (typeof ru !== 'string' || !ru.trim() || /[\n|]/.test(ru.replace(/\n/g, kk.includes('\n') ? '' : '\n')) || ru.length > kk.length * 3 + 40 || signs(kk) !== signs(ru)) return false;
  // Words and sentences studied at the lessons of Kazakh may stay as they are.
  if (own || !strict) return true;
  const words = ru.replace(/«[^»]*»/g, '').split(/\s+/).filter(w => /\p{L}{2}/u.test(w)); return words.length < 3 || words.filter(w => ALIEN.test(w)).length <= words.length * .4;
}
const english = (l, list) => `You translate lesson materials of a school in Kazakhstan from Kazakh into English.
Subject: ${l.course}. Grade: ${l.grade}. Topic (in Kazakh): ${l.topic}. Section: ${l.section}.
Below is JSON: number → Kazakh text. Return ONLY JSON with the same numbers: number → English translation.
Rules:
- Translate precisely and naturally, with the terms of school textbooks of this subject. Add and explain nothing. No Cyrillic letters.
- Keep digits, dates, formulas, symbols, units and the signs →, ;, :, ·. Numbers written as digits stay digits, as words stay words.
- Begin with a capital or a small letter as in the source. Translate texts of different meaning differently.
${SUBJECTS.indexOf(l.subject) < 2 ? '- Kazakh words, sentences and quotations that the pupil studies or writes as an answer stay in Kazakh.\n' : ''}
${JSON.stringify(Object.fromEntries(list.map((s, i) => [i + 1, s])))}`;
const prompt = (l, list) => `Ты переводишь на русский язык материалы урока для русскоязычной школы Казахстана.
Предмет: ${l.course}. Класс: ${l.grade}. Тема (на казахском): ${l.topic}. Раздел: ${l.section}.
Ниже JSON: номер → текст на казахском. Верни ТОЛЬКО JSON с теми же номерами: номер → перевод на русский.
Правила:
- Переводи точно и естественно, терминами школьных учебников этого предмета. Ничего не добавляй и не объясняй.
- Числа, даты, формулы, обозначения, единицы, знаки →, ;, :, · и кавычки «» сохраняй. Числа, записанные цифрами, оставляй цифрами, записанные словами — словами.
- Начинай с большой или маленькой буквы так же, как в исходном тексте. Разные по смыслу тексты переводи по-разному.
- Имена и географические названия пиши так, как принято в русских учебниках Казахстана.
- К ученику обращайся на «ты», если так в исходном тексте. Если текст уже на русском или это формула, верни его без изменений.
${{ 0: '- Это урок казахского языка. Переводи вопросы, указания и объяснения. Казахские слова, предложения и тексты, которые ученик изучает, разбирает или пишет в ответе, оставляй на казахском.\n', 1: '- Это урок казахской литературы. Переводи вопросы, указания и объяснения. Цитаты, пословицы и слова, которые разбирают, оставляй на казахском; название произведения давай по-русски, если есть принятый перевод.\n', 2: '- Это урок русского языка: русские примеры не меняй.\n', 3: '- Это урок английского языка: английские слова и предложения не меняй, переводи только казахский текст.\n' }[SUBJECTS.indexOf(l.subject)] || ''}
${JSON.stringify(Object.fromEntries(list.map((s, i) => [i + 1, s])))}`;
const parts = list => { const out = []; let size = PART; for (const s of list) { if (size + s.length > PART || out.at(-1).length >= ITEMS) { out.push([]); size = 0 } out.at(-1).push(s); size += s.length } return out };
/** Translates a part. What is wrong is asked for once more; then only the good lines are taken. */
async function ask(env, l, list, deadline, lang) {
  const own = SUBJECTS.indexOf(l.subject) < 2, good = {}; let turn = 0;
  await structured(env, (lang === 'en' ? english : prompt)(l, list), raw => {
    turn++; const bad = []; list.forEach((s, i) => { const v = typeof raw?.[i + 1] === 'string' ? raw[i + 1].trim() : null; if (sound(s, v, own, turn === 1, lang)) good[s] = v; else if (!(s in good)) bad.push(i + 1) });
    if (bad.length && turn === 1) throw Error('не переведены или изменены числа в номерах ' + bad.join(', '));
    return good;
  }, deadline).catch(e => { if (!Object.keys(good).length) throw e });
  return good;
}
/** What is still Kazakh in one file of a lesson. */
export async function leftIn(l, kind, more, lang = 'ru') {
  return leftOf(l.id, wordsOf(l.grade, lang).missing(await textsOf(l.id, kind, more)));
}
/** A laboratory, the questions of the games or a trial test. The texts of a paid part go only to those who may open it. */
async function wholeOf(db, user, kind, id) {
  const of = (subject, grade, topic, x) => ({ l: { subject, course: subject, grade, topic, section: '' }, need: stringsOf(x).filter(s => subject !== 'Орыс тілі' || KAZ.test(s)) });
  if (kind === 'bank') return Object.hasOwn(BANK, id) ? of(id, '5–9', 'Вопросы для игр', BANK[id]) : null;
  if (kind === 'lab') { const lab = labOf(id); return lab && (lab.free || user && await mayOpen(db, user, lab.grade)) ? of(lab.subject, lab.grade, lab.name, labText(FULL[id])) : null }
  if (id.startsWith('free-')) { const s = id.slice(5); return Object.hasOwn(FREE_UBT, s) ? of(UBT[s], 11, 'ҰБТ', FREE_UBT[s]) : null }
  const o = olympSet(id), x = o || setOf(id); if (!x || !user || !(o ? await mayOpen(db, user, o.grade) : await ubtOpen(db, user))) return null;
  const r = await db.first('SELECT content FROM ubt WHERE id=?', x.id); return r && of(x.name, o ? o.grade : 11, o ? 'Олимпиада' : 'ҰБТ', JSON.parse(r.content));
}
const key = (l, s, lang) => createHash('sha256').update((lang === 'en' ? 'en|' : '') + (SUBJECTS.includes(l.subject) ? SUBJECTS.indexOf(l.subject) : l.subject) + '|' + s).digest('base64url').slice(0, 27);

/** POST /api/ru {id, kind, points}: the words of this file that the dictionaries lack, and how many are still to come. */
export async function russian({ env, db, method, path, body, user, allow, ip, lang = 'ru' }) {
  if (method !== 'POST' || path !== '/api/ru') return null;
  const id = String(body.id || '').slice(0, 60), kind = body.kind;
  if (WHOLE.includes(kind)) { const w = await wholeOf(db, user, kind, id); if (!w) return fail('Мұндай сабақ жоқ.', 404); const kept = env.WORDS === 'off' ? {} : WHOLES ??= readOr('./words.json'), i = lang === 'en' ? 1 : 0, known = w.need.filter(s => Object.hasOwn(kept, s)), r = await turn({ env, db, user, allow, ip, lang }, w.l, w.need.filter(s => !Object.hasOwn(kept, s))); for (const s of known) r.body.words[s] = kept[s][i]; return r }
  const l = find(BOOK, id); if (!l || !KINDS.includes(kind)) return fail('Мұндай сабақ жоқ.', 404);
  let core = SAMPLES[l.id] || null;
  if (!core && user && !l.kind) { const r = await db.first('SELECT content,topic FROM lessons WHERE id=?', l.id); if (r?.topic === l.topic) core = JSON.parse(r.content) }
  const own = env.WORDS === 'off' ? {} : readyWords(l.id);
  return turn({ env, db, user, allow, ip, lang }, l, (await leftIn(l, kind, { core, points: Number(body.points) || undefined }, lang)).filter(s => !Object.hasOwn(own, s)));
}
/** Known translations first, then the AI for the rest. */
async function turn({ env, db, user, allow, ip, lang }, l, need) {
  const ids = new Map(need.map(s => [key(l, s, lang), s])), all = [...ids.keys()], words = {};
  for (let i = 0; i < all.length; i += 400) { const some = all.slice(i, i + 400); for (const r of await db.all(`SELECT id,text FROM russian WHERE id IN (${some.map(() => '?').join()})`, ...some)) words[ids.get(r.id)] = r.text }
  const rest = need.filter(s => !(s in words)); let why = '';
  if (rest.length && !aiReady(env)) why = 'ai';
  else if (rest.length && !(user ? await allow('ru:' + user.id, 400, 3_600_000) : await allow('ru:' + ip, 120, 3_600_000) && await allow('ru:guests', 3000, 86_400_000))) why = 'limit';
  else if (rest.length) {
    const deadline = Date.now() + SPAN, done = await Promise.allSettled(parts(rest).slice(0, AT_ONCE).map(p => ask(env, l, p, deadline, lang))), fresh = Object.assign({}, ...done.map(d => d.value || {}));
    for (const d of done) if (d.status === 'rejected') { why = 'ai'; if (!(d.reason instanceof AIError)) console.error('Translation failed:', d.reason) }
    const rows = Object.entries(fresh); Object.assign(words, fresh);
    for (let i = 0; i < rows.length; i += 100) await db.batch(rows.slice(i, i + 100).map(([s, v]) => ['INSERT INTO russian(id,text) VALUES(?,?) ON CONFLICT(id) DO NOTHING', key(l, s, lang), v]));
  }
  return ok({ words, left: need.length - Object.keys(words).length, why });
}
