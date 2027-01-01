// Stars and a few words from teachers: about the site, the work of the AI, a lesson, a ready test or an experiment.
import { cut, fail, ok } from './live.js';

/** What can be rated, and whether many teachers see the same thing: only then is there an average to show. */
export const KINDS = { site: false, chat: false, exam: false, check: false, analysis: false, practice: false, ailesson: true, lesson: true, test: true, lab: true };
/** Fewer voices than this say nothing about the work and may point at a person. */
const ENOUGH = 3;

export async function rate({ db, method, path, body, q, user, allow }) {
  if (path !== '/api/rate') return null;
  const get = method === 'GET', kind = String((get ? q('kind') : body.kind) || ''), ref = kind === 'site' ? '' : String((get ? q('ref') : body.ref) || '');
  if (!Object.hasOwn(KINDS, kind) || (kind !== 'site' && !/^[\w.:-]{1,60}$/.test(ref))) return fail('Бұл жұмысты бағалау мүмкін емес.');
  if (get) {
    const mine = await db.first('SELECT stars,note FROM ratings WHERE user_id=? AND kind=? AND ref=?', user.id, kind, ref), all = KINDS[kind] ? await db.first('SELECT COUNT(*) n,AVG(stars) a FROM ratings WHERE kind=? AND ref=?', kind, ref) : null;
    return ok({ stars: mine?.stars || 0, note: mine?.note || '', ...all?.n >= ENOUGH ? { average: Math.round(all.a * 10) / 10, count: all.n } : {} });
  }
  if (method !== 'POST') return null;
  if (!Number.isInteger(body.stars) || body.stars < 1 || body.stars > 5) return fail('1-ден 5-ке дейін жұлдыз таңдаңыз.');
  if (!await allow('rate:' + user.id, 120, 3_600_000)) return fail('Тым көп баға қойылды. Бір сағаттан кейін қайталаңыз.', 429);
  await db.run('INSERT INTO ratings(user_id,kind,ref,stars,note,created) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,kind,ref) DO UPDATE SET stars=excluded.stars,note=excluded.note,created=excluded.created', user.id, kind, ref, body.stars, cut(body.note, 500), Date.now());
  return ok({ ok: true });
}
/** For the administrator: the sums of every kind, and the latest voices. */
export async function ratings(db, show) {
  const where = show === 'note' ? "WHERE r.note<>''" : show === 'low' ? 'WHERE r.stars<4' : '';
  const [kinds, list] = await db.read([
    ['SELECT kind,COUNT(*) n,AVG(stars) average,SUM(stars<4) low FROM ratings GROUP BY kind'],
    [`SELECT r.kind,r.ref,r.stars,r.note,r.created,u.name FROM ratings r JOIN users u ON u.id=r.user_id ${where} ORDER BY r.created DESC LIMIT 200`],
  ]);
  return ok({ kinds: kinds.map(k => ({ ...k, average: Math.round(k.average * 10) / 10 })), list });
}
