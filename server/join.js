// A new account opens only after the code from the teacher's own mailbox, so that a mistyped address is noticed at once.
import { LIFE, TRIES, same, sixDigits } from './forgot.js';
import { BAD_ADDRESS, mailReady, send } from './mail.js';

const HOUR = 3_600_000, NAME = 'Sabaq-time';
/** Returns null when the account may be opened, { wait: true } when a letter has gone, or { error, status }. */
export async function checkMail({ lang, env, db, name, email, given, ip, allow, hash, digest }) {
  if (!mailReady(env)) return null;
  const now = Date.now(), code = String(given || '').replace(/\D/g, '');
  if (given !== undefined) {
    if (code.length !== 6) return { error: 'Хаттағы 6 санды толық жазыңыз.', status: 400 };
    if (!await allow('join-try:' + ip, 200, HOUR)) return { error: 'Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.', status: 429 };
    const r = await db.first('UPDATE joins SET tries=tries+1 WHERE email=? AND until>? AND tries<? RETURNING code,tries', email, now, TRIES);
    if (!r) return { error: 'Кодтың мерзімі өтті не тым көп қате терілді. Жаңа код сұраңыз.', status: 410 };
    if (!same(r.code, await hash(code, r.code.split(':')[0]))) return { error: r.tries < TRIES ? `Код қате. Тағы ${TRIES - r.tries} рет теріп көруге болады.` : 'Код қате. Жаңа код сұраңыз.', status: 400 };
    return null;
  }
  if (!await allow('join-ip:' + ip, 80, HOUR)) return { error: 'Бұл желіден код тым көп сұралды. Бір сағаттан кейін қайталаңыз.', status: 429 };
  if (!await allow('join-min:' + email, 1, 60_000)) return { error: 'Код жаңа ғана жіберілді. Бір минуттан кейін қайталаңыз.', status: 429 };
  if (!await allow('join:' + email, 8, 24 * HOUR)) return { error: 'Бұл поштаға бүгін код тым көп сұралды. Ертең қайталаңыз.', status: 429 };
  // When the site's own mailbox is full or broken, a teacher is let in without a code rather than turned away.
  if (!await allow('join-all', 350, 24 * HOUR)) return null;
  const fresh = sixDigits(), kept = await hash(fresh);
  await db.batch([['DELETE FROM joins WHERE until<?', now], ['INSERT INTO joins(email,code,tries,until) VALUES(?,?,0,?) ON CONFLICT(email) DO UPDATE SET code=excluded.code,tries=0,until=excluded.until', email, kept, now + LIFE]]);
  const wrong = await send(env, email, ...(lang === 'en' ? [`${fresh} is your ${NAME} code`, `Hello, ${name}!\n\nYour sign-up code: ${fresh}\n\nType the code on the site and your account opens at once. The code works for 15 minutes.\nIf you did not sign up, ignore this letter.\n\n${NAME}`] : lang === 'ru' ? [`${fresh} – код ${NAME}`, `Здравствуйте, ${name}!\n\nКод для регистрации: ${fresh}\n\nВведите код на сайте, и аккаунт сразу откроется. Код действует 15 минут.\nЕсли вы не регистрировались, не обращайте внимания на это письмо.\n\n${NAME}`] : [`${fresh} – ${NAME} коды`, `Сәлеметсіз бе, ${name}!\n\nТіркелу коды: ${fresh}\n\nКодты сайтқа жазыңыз, аккаунтыңыз бірден ашылады. Код 15 минут жарамды.\nСіз тіркелмесеңіз, бұл хатты елемеңіз.\n\n${NAME}`]));
  if (!wrong) return { wait: true };
  await db.batch([['DELETE FROM joins WHERE email=? AND code=?', email, kept], ['DELETE FROM attempts WHERE key=?', await digest('join-min:' + email)]]);
  return wrong === BAD_ADDRESS ? { error: wrong, status: 400 } : null;
}
