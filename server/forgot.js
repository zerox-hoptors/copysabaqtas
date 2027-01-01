// A forgotten password: a code goes to the teacher's own mailbox, and with it they set a new password.
import { cut, fail, ok } from './live.js';
import { mailReady, send } from './mail.js';

export const LIFE = 15 * 60_000, TRIES = 5;
const HOUR = 3_600_000, NAME = 'Sabaq-time';
export const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
export const sixDigits = () => { for (;;) { const n = crypto.getRandomValues(new Uint32Array(1))[0]; if (n < 4_294_000_000) return String(n % 1_000_000).padStart(6, '0') } };

export async function forgot({ lang, env, db, method, path, body, ip, allow, adminEmail, hash, digest }) {
  if (method !== 'POST' || !['/api/forgot', '/api/forgot-code', '/api/reset'].includes(path)) return null;
  const email = cut(body.email, 150).toLowerCase(), now = Date.now();
  if (!await allow('forgot-ip:' + ip, 60, HOUR)) return fail('Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.', 429);
  if (path === '/api/forgot') {
    if (!mailReady(env)) return fail('Хат жіберу әлі қосылмаған. Әкімшіге хабарласыңыз, ол жаңа құпиясөз қойып береді.', 503);
    // The main administrator is kept in the server's own settings, so a mailbox alone never opens that account.
    if (email && email === adminEmail) return fail('Бұл аккаунттың құпиясөзі хатпен ауыспайды.', 403);
    const u = await db.first('SELECT id,name FROM users WHERE email=?', email);
    if (!u || email.endsWith('@telegram.invalid')) return fail('Бұл email тіркелмеген. Қатесіз жазғаныңызды тексеріңіз.', 404);
    if (!await allow('forgot-min:' + email, 1, 60_000)) return fail('Код жаңа ғана жіберілді. Бір минуттан кейін қайталаңыз.', 429);
    if (!await allow('forgot:' + email, 8, 24 * HOUR)) return fail('Бүгін код тым көп сұралды. Ертең қайталаңыз не әкімшіге хабарласыңыз.', 429);
    // Gmail stops a mailbox that sends more than about 500 letters a day.
    if (!await allow('forgot-all', 400, 24 * HOUR)) return fail('Бүгінгі хат саны бітті. Әкімшіге хабарласыңыз.', 429);
    const code = sixDigits(), kept = await hash(code);
    await db.run('INSERT INTO resets(user_id,code,tries,until) VALUES(?,?,0,?) ON CONFLICT(user_id) DO UPDATE SET code=excluded.code,tries=0,until=excluded.until', u.id, kept, now + LIFE);
    const wrong = await send(env, email, ...(lang === 'en' ? [`${code} is your ${NAME} code`, `Hello, ${u.name}!\n\nYour code to change the password: ${code}\n\nType the code on the site and set a new password. The code works for 15 minutes.\nDo not tell the code to anyone. If you did not ask for it, ignore this letter: your password will not change.\n\n${NAME}`] : lang === 'ru' ? [`${code} – код ${NAME}`, `Здравствуйте, ${u.name}!\n\nКод для смены пароля: ${code}\n\nВведите код на сайте и задайте новый пароль. Код действует 15 минут.\nНикому не сообщайте код. Если вы его не запрашивали, не обращайте внимания на это письмо: ваш пароль не изменится.\n\n${NAME}`] : [`${code} – ${NAME} коды`, `Сәлеметсіз бе, ${u.name}!\n\nҚұпиясөзді ауыстыру коды: ${code}\n\nКодты сайтқа жазып, жаңа құпиясөз қойыңыз. Код 15 минут жарамды.\nКодты ешкімге айтпаңыз. Оны сіз сұрамасаңыз, бұл хатты елемеңіз: құпиясөзіңіз өзгермейді.\n\n${NAME}`]));
    if (wrong) { await db.batch([['DELETE FROM resets WHERE user_id=? AND code=?', u.id, kept], ['DELETE FROM attempts WHERE key=?', await digest('forgot-min:' + email)]]); return fail(/GMAIL/.test(wrong) ? 'Хат жіберілмеді. Әкімшіге хабарласыңыз.' : wrong, 502) }
    return ok({ ok: true });
  }
  // The code is looked at on its own first; the new password comes in the next step together with the same code.
  const only = path === '/api/forgot-code', code = String(body.code || '').replace(/\D/g, ''), password = String(body.password || '');
  if (code.length !== 6) return fail('Хаттағы 6 санды толық жазыңыз.');
  if (!only && (password.length < 8 || password.length > 200)) return fail('Жаңа құпиясөз кемінде 8 таңба болуы керек.');
  // The try is counted before the code is looked at, so parallel guesses cannot get extra ones.
  const r = email === adminEmail ? null : await db.first('UPDATE resets SET tries=tries+1 WHERE user_id=(SELECT id FROM users WHERE email=?) AND until>? AND tries<? RETURNING user_id,code,tries', email, now, TRIES);
  if (!r) return fail('Кодтың мерзімі өтті не тым көп қате терілді. Жаңа код сұраңыз.', 410);
  if (!same(r.code, await hash(code, r.code.split(':')[0]))) return fail(r.tries < TRIES ? `Код қате. Тағы ${TRIES - r.tries} рет теріп көруге болады.` : 'Код қате. Жаңа код сұраңыз.', 400);
  if (only) { await db.run('UPDATE resets SET tries=0,until=? WHERE user_id=? AND code=?', now + LIFE, r.user_id, r.code); return ok({ ok: true }) }
  // Whoever was signed in with the old password is signed out everywhere.
  await db.batch([['UPDATE users SET password=? WHERE id=?', await hash(password), r.user_id], ['DELETE FROM sessions WHERE user_id=?', r.user_id], ['DELETE FROM resets WHERE user_id=?', r.user_id], ['DELETE FROM attempts WHERE key=?', await digest(`login:${ip}:${email}`)]]);
  return ok({ ok: true });
}
