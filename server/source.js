// How a new teacher heard of the site: one question, one answer, asked once.
import { fail, ok } from './live.js';

/** 'skip' is the closed question: kept so that it is not asked again. */
export const SOURCES = ['tiktok', 'whatsapp', 'instagram', 'google', 'friend', 'other', 'skip'];
/** Whoever joined long ago no longer remembers, and whoever came by a colleague's link has answered already. */
const FRESH = 14 * 86_400_000;
export const unasked = async (db, user) => Boolean(user.role === 'teacher' && await db.first('SELECT id FROM users WHERE id=? AND created>? AND NOT EXISTS(SELECT 1 FROM sources WHERE user_id=users.id) AND NOT EXISTS(SELECT 1 FROM invites WHERE user_id=users.id)', user.id, Date.now() - FRESH));

export async function source({ db, method, path, body, user }) {
  if (path !== '/api/source' || method !== 'POST') return null;
  if (!SOURCES.includes(body.from)) return fail('Тізімнен біреуін таңдаңыз.');
  await db.run('INSERT INTO sources(user_id,src,created) VALUES(?,?,?) ON CONFLICT DO NOTHING', user.id, body.from, Date.now());
  return ok({ ok: true });
}
