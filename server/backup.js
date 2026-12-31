// A copy of the database for the main administrator, read in parts because one answer of the server has a size limit.
import { fail, ok } from './live.js';

// Passwords, sign-ins and codes never leave the server; games that are over are not worth keeping.
const SKIP = /^(sqlite_|libsql_|_|sessions$|attempts$|resets$|joins$|telegram$|tg_codes$|boards$|live|quest)/, PART = 3_400_000;
const BIG = { attachments: 6, orders: 20, profiles: 30, materials: 60 };
export const tablesOf = async db => (await db.all("SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid")).map(t => t.name).filter(n => !SKIP.test(n));

export async function backup(db, q) {
  const tables = await tablesOf(db), table = q('table'), after = Number(q('after')) || 0;
  if (!table) return ok({ tables });
  if (!tables.includes(table)) return fail('Ондай кесте жоқ.', 404);
  const list = await db.all(`SELECT rowid AS _row,* FROM "${table}" WHERE rowid>? ORDER BY rowid LIMIT ?`, after, BIG[table] || 200), rows = [];
  let size = 0, last = after;
  for (const { _row, ...r } of list) { if (table === 'users') delete r.password; size += Buffer.byteLength(JSON.stringify(r)); if (rows.length && size > PART) break; rows.push(r); last = _row }
  return ok({ rows, next: rows.length < list.length || list.length === (BIG[table] || 200) ? last : 0 });
}
/** Puts a copy into an empty database. Nobody can sign in with an old password afterwards: they ask for a code by mail. */
export async function restore(db, copy) {
  if (copy?.site !== 'Sabaq-time' || !copy.tables) throw Error('Бұл файл осы сайттың көшірмесі емес.');
  if (await db.first('SELECT 1 y FROM users LIMIT 1')) throw Error('Дерекқор бос емес: ішінде аккаунт бар. Көшірме тек бос дерекқорға салынады.');
  const count = {};
  for (const table of await tablesOf(db)) {
    const cols = new Set((await db.all(`SELECT name FROM pragma_table_info('${table}')`)).map(c => c.name)), rows = copy.tables[table] || [];
    for (let i = 0; i < rows.length; i += 50) await db.batch(rows.slice(i, i + 50).map(r => {
      const x = Object.entries(table === 'users' ? { ...r, password: crypto.randomUUID() + ':-' } : r).filter(([k]) => cols.has(k));
      return [`INSERT OR REPLACE INTO "${table}"(${x.map(([k]) => `"${k}"`).join()}) VALUES(${x.map(() => '?').join()})`, ...x.map(([, v]) => v)];
    }));
    count[table] = rows.length;
  }
  return count;
}
