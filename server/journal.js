// The class register: lists of pupils and the points of their works. Names stay in the teacher's own account and never go to the AI.
import { cut, fail, ok } from './live.js';

const CLASSES = 40, PUPILS = 60, WORKS = 400;
const int = (v, a, b) => Math.min(b, Math.max(a, Math.round(Number(v)) || a));
const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const read = m => ({ ...m, points: JSON.parse(m.points) });

export async function journal({ db, method, path, body, q, user }) {
  const at = (m, p) => method === m && path === '/api/' + p, own = id => db.first('SELECT id,name,pupils FROM classes WHERE id=? AND owner=?', cut(id, 60), user.id);
  if (at('GET', 'classes')) {
    const list = await db.all('SELECT id,name,pupils,(SELECT COUNT(*) FROM marks m WHERE m.class=c.id) works FROM classes c WHERE owner=? ORDER BY name', user.id);
    return ok({ classes: list.map(c => ({ ...c, pupils: JSON.parse(c.pupils) })) });
  }
  if (at('GET', 'class')) {
    const c = await own(q('id')); if (!c) return fail('Сынып табылмады.', 404);
    return ok({ class: { ...c, pupils: JSON.parse(c.pupils) }, marks: (await db.all('SELECT id,title,subject,max,day,points FROM marks WHERE class=? ORDER BY day,created', c.id)).map(read) });
  }
  if (at('POST', 'class')) {
    const name = cut(body.name, 40), old = body.id ? await own(body.id) : null, seen = new Set();
    if (body.id && !old) return fail('Сынып табылмады.', 404);
    if (!name) return fail('Сыныптың атын жазыңыз, мысалы 7 «Ә».');
    // A pupil keeps the number, so points stay with them after a new list or a corrected name.
    const known = new Set(old ? JSON.parse(old.pupils).map(p => p.id) : []);
    const pupils = (Array.isArray(body.pupils) ? body.pupils : []).slice(0, 500).map(p => { const id = known.has(p?.id) && !seen.has(p.id) ? p.id : crypto.randomUUID().slice(0, 8); seen.add(id); return { id, name: cut(p?.name, 80).replace(/\s+/g, ' ') } }).filter(p => p.name);
    if (pupils.length > PUPILS) return fail(`Бір сыныпта ${PUPILS} оқушыдан аспауы керек.`);
    if (old) { await db.run('UPDATE classes SET name=?,pupils=? WHERE id=? AND owner=?', name, JSON.stringify(pupils), old.id, user.id); return ok({ id: old.id, pupils }) }
    const id = crypto.randomUUID(), r = await db.run('INSERT INTO classes(id,owner,name,pupils,created) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM classes WHERE owner=?)<?', id, user.id, name, JSON.stringify(pupils), Date.now(), user.id, CLASSES);
    return r.rowsAffected ? ok({ id, pupils }) : fail(`${CLASSES} сыныпқа дейін ашуға болады.`);
  }
  if (at('DELETE', 'class')) {
    const c = await own(body.id); if (!c) return fail('Сынып табылмады.', 404);
    await db.batch([['DELETE FROM marks WHERE class=?', c.id], ['DELETE FROM classes WHERE id=?', c.id]]);
    return ok({ ok: true });
  }
  if (at('POST', 'mark')) {
    const c = await own(body.class); if (!c) return fail('Сынып табылмады.', 404);
    const title = cut(body.title, 200), max = int(body.max, 1, 1000), day = cut(body.day, 10), ids = JSON.parse(c.pupils).map(p => p.id), given = body.points && typeof body.points === 'object' ? body.points : {};
    if (!title || !isDay(day)) return fail('Жұмыстың атауы мен күнін жазыңыз.');
    // An empty place means that the pupil was absent, zero is a mark.
    const points = Object.fromEntries(ids.filter(i => given[i] !== '' && given[i] != null && Number.isFinite(Number(given[i]))).map(i => [i, Math.min(max, Math.max(0, Math.round(Number(given[i]) * 10) / 10))]));
    const values = [title, cut(body.subject, 100), max, day, JSON.stringify(points)], source = cut(body.source, 60);
    // The same game written twice corrects its column instead of making another.
    const old = body.id ? await db.first('SELECT id FROM marks WHERE id=? AND class=?', cut(body.id, 60), c.id) : source ? await db.first('SELECT id FROM marks WHERE source=? AND class=?', source, c.id) : null;
    if (body.id && !old) return fail('Жұмыс табылмады.', 404);
    if (old) { await db.run('UPDATE marks SET title=?,subject=?,max=?,day=?,points=? WHERE id=?', ...values, old.id); return ok({ id: old.id }) }
    const id = crypto.randomUUID(), r = await db.run('INSERT INTO marks(title,subject,max,day,points,source,id,class,created) SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM marks WHERE class=?)<?', ...values, source, id, c.id, Date.now(), c.id, WORKS);
    return r.rowsAffected ? ok({ id }) : fail(`Бір сыныпқа ${WORKS} жұмысқа дейін жазылады.`);
  }
  if (at('DELETE', 'mark')) {
    const r = await db.run('DELETE FROM marks WHERE id=? AND class IN (SELECT id FROM classes WHERE owner=?)', cut(body.id, 60), user.id);
    return r.rowsAffected ? ok({ ok: true }) : fail('Жұмыс табылмады.', 404);
  }
  return null;
}
