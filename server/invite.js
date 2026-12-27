// A teacher invites a colleague. When the colleague's first payment is confirmed, the inviter gets a free month for one grade.
import { cut, fail, ok } from './live.js';
import { costOf, GRADES, pickGrades } from '../shared/price.js';
import { extend, openGrades } from './pay.js';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Remembers who invited the new teacher; a wrong code is simply forgotten. */
export const cameFrom = (code, id, now) => ['INSERT INTO invites(user_id,by_user,state,created) SELECT ?,user_id,\'new\',? FROM invite_codes WHERE code=?', id, now, cut(code, 12).toUpperCase()];
/** Goes into the same step as the confirmation of a payment. A transfer of a few tenge by a promo code earns nothing. */
export const reward = (o, tariff) => o.amount * 2 >= Math.min(...GRADES.map(g => costOf(tariff.month[g]).sum)) ? [["UPDATE invites SET state='won' WHERE user_id=? AND state='new' AND EXISTS(SELECT 1 FROM orders WHERE id=? AND status='sent')", o.user_id, o.id]] : [];

export async function invites({ db, method, path, body, user }) {
  if (path !== '/api/invite') return null;
  if (method === 'GET') {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(7)), x => LETTERS[x % LETTERS.length]).join('');
    await db.run('INSERT INTO invite_codes(user_id,code) VALUES(?,?) ON CONFLICT DO NOTHING', user.id, code);
    const n = await db.first("SELECT COUNT(*) came,COALESCE(SUM(state<>'new'),0) paid,COALESCE(SUM(state='won'),0) gifts FROM invites WHERE by_user=?", user.id);
    return ok({ code: (await db.first('SELECT code FROM invite_codes WHERE user_id=?', user.id))?.code || '', ...n });
  }
  if (method === 'POST') {
    const [grade] = pickGrades([body.grade]); if (!grade) return fail('Сыныпты таңдаңыз.');
    const one = await db.first("SELECT user_id FROM invites WHERE by_user=? AND state='won' LIMIT 1", user.id), none = () => fail('Пайдаланатын сыйлық қалмады.', 409);
    if (!one) return none();
    const r = await db.batch([extend('by_user', { table: 'invites', where: "user_id=? AND by_user=? AND state='won'", values: [one.user_id, user.id] }, grade, 'month'), ["UPDATE invites SET state='used' WHERE user_id=? AND by_user=? AND state='won'", one.user_id, user.id]]);
    return r[1].rowsAffected ? ok({ access: await openGrades(db, user.id) }) : none();
  }
  return null;
}
