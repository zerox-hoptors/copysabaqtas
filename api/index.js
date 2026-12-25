import { openDb } from '../server/db.js';
import { handle } from '../server/node.js';

let ready; // reused by warm instances
export default async function handler(req, res) {
  const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: token } = process.env;
  let db = null;
  if (url) {
    ready ??= openDb(url, token);
    try { db = await ready; } catch (e) { ready = undefined; console.error('Database unavailable:', e?.message); }
  }
  return handle(req, res, process.env, db);
}
