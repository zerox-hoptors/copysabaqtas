// Puts a copy made in «Әкімші → Басты» into a new, empty database:
//   TURSO_DATABASE_URL=… TURSO_AUTH_TOKEN=… node scripts/restore.mjs copy.json
import { readFileSync } from 'node:fs';
import { openDb } from '../server/db.js';
import { restore } from '../server/backup.js';

const file = process.argv[2], url = process.env.TURSO_DATABASE_URL;
if (!file || !url) { console.error('Файл мен TURSO_DATABASE_URL керек.'); process.exit(1) }
const db = await openDb(url, process.env.TURSO_AUTH_TOKEN);
try { console.table(await restore(db, JSON.parse(readFileSync(file, 'utf8')))) } catch (e) { console.error(e.message); process.exitCode = 1 }
db.close();
