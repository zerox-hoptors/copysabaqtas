import { createClient } from '@libsql/client';

// Every statement is idempotent, so an existing database keeps its users and lessons.
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS joins (email TEXT PRIMARY KEY, code TEXT NOT NULL, tries INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS resets (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL, tries INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS logins (provider TEXT NOT NULL, uid TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(provider, uid))',
  'CREATE UNIQUE INDEX IF NOT EXISTS logins_user_idx ON logins(user_id, provider)',
  'CREATE TABLE IF NOT EXISTS tg_codes (id TEXT PRIMARY KEY, start TEXT UNIQUE NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL, tries INTEGER NOT NULL, ru INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, school TEXT NOT NULL, subject TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, school TEXT NOT NULL, subject TEXT NOT NULL, photo TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS timetables (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, content TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS live (id TEXT PRIMARY KEY, code TEXT NOT NULL, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, subject TEXT NOT NULL, content TEXT NOT NULL, total INTEGER NOT NULL, seconds INTEGER NOT NULL, teams INTEGER NOT NULL, phase TEXT NOT NULL, at INTEGER NOT NULL, opens INTEGER NOT NULL, closes INTEGER NOT NULL, scored INTEGER NOT NULL, created INTEGER NOT NULL, auto INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL DEFAULT 0)',
  "CREATE UNIQUE INDEX IF NOT EXISTS live_code_idx ON live(code) WHERE code<>''",
  'CREATE INDEX IF NOT EXISTS live_owner_idx ON live(owner)',
  "CREATE TABLE IF NOT EXISTS live_players (id TEXT PRIMARY KEY, game TEXT NOT NULL REFERENCES live(id) ON DELETE CASCADE, name TEXT NOT NULL, avatar TEXT NOT NULL, team INTEGER NOT NULL, score INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0, right INTEGER NOT NULL DEFAULT 0, gain INTEGER NOT NULL DEFAULT 0, fifty INTEGER NOT NULL DEFAULT -1, emote TEXT NOT NULL DEFAULT '', emote_at INTEGER NOT NULL DEFAULT 0, seen INTEGER NOT NULL, joined INTEGER NOT NULL)",
  'CREATE INDEX IF NOT EXISTS live_players_idx ON live_players(game)',
  'CREATE TABLE IF NOT EXISTS live_answers (game TEXT NOT NULL REFERENCES live(id) ON DELETE CASCADE, at INTEGER NOT NULL, player TEXT NOT NULL, choice INTEGER NOT NULL, ms INTEGER NOT NULL, x2 INTEGER NOT NULL, PRIMARY KEY(game, at, player))',
  'CREATE TABLE IF NOT EXISTS quest (id TEXT PRIMARY KEY, code TEXT NOT NULL, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, subject TEXT NOT NULL, content TEXT NOT NULL, rooms INTEGER NOT NULL, teams INTEGER NOT NULL, minutes INTEGER NOT NULL, phase TEXT NOT NULL, began INTEGER NOT NULL DEFAULT 0, ends INTEGER NOT NULL, created INTEGER NOT NULL)',
  "CREATE UNIQUE INDEX IF NOT EXISTS quest_code_idx ON quest(code) WHERE code<>''",
  'CREATE INDEX IF NOT EXISTS quest_owner_idx ON quest(owner)',
  'CREATE TABLE IF NOT EXISTS quest_teams (game TEXT NOT NULL REFERENCES quest(id) ON DELETE CASCADE, team INTEGER NOT NULL, room INTEGER NOT NULL DEFAULT 0, extra INTEGER NOT NULL DEFAULT 0, keys INTEGER NOT NULL DEFAULT 0, freezes INTEGER NOT NULL DEFAULT 0, frozen INTEGER NOT NULL DEFAULT 0, lock INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(game, team))',
  'CREATE TABLE IF NOT EXISTS quest_players (id TEXT PRIMARY KEY, game TEXT NOT NULL REFERENCES quest(id) ON DELETE CASCADE, name TEXT NOT NULL, avatar TEXT NOT NULL, team INTEGER NOT NULL, seen INTEGER NOT NULL, joined INTEGER NOT NULL, correct INTEGER NOT NULL DEFAULT 0, wrong INTEGER NOT NULL DEFAULT 0, opened INTEGER NOT NULL DEFAULT 0, froze INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS quest_players_idx ON quest_players(game, team)',
  "CREATE TABLE IF NOT EXISTS quest_tasks (game TEXT NOT NULL REFERENCES quest(id) ON DELETE CASCADE, team INTEGER NOT NULL, task INTEGER NOT NULL, wrong INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0, wait INTEGER NOT NULL DEFAULT 0, help INTEGER NOT NULL DEFAULT 0, who TEXT NOT NULL DEFAULT '', how TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(game, team, task))",
  "CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL, grades TEXT NOT NULL, period TEXT NOT NULL, amount INTEGER NOT NULL, payer TEXT NOT NULL, receipt TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL, created INTEGER NOT NULL, sent INTEGER NOT NULL, decided INTEGER NOT NULL, promo TEXT NOT NULL DEFAULT '', off INTEGER NOT NULL DEFAULT 0)",
  'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS visits (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, ai INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(user_id, day))',
  'CREATE INDEX IF NOT EXISTS visits_day_idx ON visits(day)',
  'CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day, what))',
  'CREATE TABLE IF NOT EXISTS letters (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, mine INTEGER NOT NULL, text TEXT NOT NULL, seen INTEGER NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS letters_user_idx ON letters(user_id, created)',
  'CREATE TABLE IF NOT EXISTS ratings (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, ref TEXT NOT NULL, stars INTEGER NOT NULL, note TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(user_id, kind, ref))',
  'CREATE INDEX IF NOT EXISTS ratings_ref_idx ON ratings(kind, ref)',
  'CREATE TABLE IF NOT EXISTS sources (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, src TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS blocks (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, why TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, pupils TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS classes_owner_idx ON classes(owner)',
  'CREATE TABLE IF NOT EXISTS marks (id TEXT PRIMARY KEY, class TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE, title TEXT NOT NULL, subject TEXT NOT NULL, max INTEGER NOT NULL, day TEXT NOT NULL, points TEXT NOT NULL, source TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS marks_class_idx ON marks(class)',
  'CREATE TABLE IF NOT EXISTS homework (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, subject TEXT NOT NULL, content TEXT NOT NULL, total INTEGER NOT NULL, ends INTEGER NOT NULL, tries INTEGER NOT NULL, reveal INTEGER NOT NULL, created INTEGER NOT NULL, extra TEXT NOT NULL DEFAULT \'\')',
  'CREATE INDEX IF NOT EXISTS homework_owner_idx ON homework(owner)',
  'CREATE TABLE IF NOT EXISTS homework_done (id TEXT PRIMARY KEY, work TEXT NOT NULL REFERENCES homework(id) ON DELETE CASCADE, name TEXT NOT NULL, key TEXT NOT NULL, answers TEXT NOT NULL, best INTEGER NOT NULL, used INTEGER NOT NULL, started INTEGER NOT NULL, sent INTEGER NOT NULL, extra TEXT NOT NULL DEFAULT \'\', UNIQUE(work, key))',
  'CREATE TABLE IF NOT EXISTS invite_codes (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, code TEXT NOT NULL UNIQUE)',
  'CREATE TABLE IF NOT EXISTS invites (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, by_user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, state TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS invites_by_idx ON invites(by_user, state)',
  'CREATE TABLE IF NOT EXISTS telegram (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, chat TEXT NOT NULL, code TEXT NOT NULL)',
  "CREATE TABLE IF NOT EXISTS promos (code TEXT PRIMARY KEY, percent INTEGER NOT NULL, period TEXT NOT NULL, grades INTEGER NOT NULL, uses INTEGER NOT NULL, until INTEGER NOT NULL, created INTEGER NOT NULL)",
  'CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, created)',
  'CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status, sent)',
  'CREATE TABLE IF NOT EXISTS access (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, grade INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY(user_id, grade))',
  'CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, grade INTEGER NOT NULL,topic TEXT NOT NULL, content TEXT NOT NULL, model TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS lessons_grade_idx ON lessons(grade)',
  "CREATE TABLE IF NOT EXISTS lesson_notes (id TEXT PRIMARY KEY, lesson TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, text TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS boards (token TEXT PRIMARY KEY, owner TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, step INTEGER NOT NULL, total INTEGER NOT NULL, open INTEGER NOT NULL DEFAULT 0, say TEXT NOT NULL DEFAULT '{}', phone INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)",
  'CREATE TABLE IF NOT EXISTS ubt (id TEXT PRIMARY KEY, content TEXT NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS ubt_results (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, pair TEXT NOT NULL, variant INTEGER NOT NULL, score INTEGER NOT NULL, total INTEGER NOT NULL, detail TEXT NOT NULL, created INTEGER NOT NULL)',
  // Russian texts of the lessons; the id is a print of the subject and the Kazakh text.
  'CREATE TABLE IF NOT EXISTS russian (id TEXT PRIMARY KEY, text TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS ubt_results_idx ON ubt_results(user_id, created)',
  'CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)',
  'CREATE INDEX IF NOT EXISTS requests_status_idx ON requests(status, created)',
];

export async function openDb(url, authToken) {
  // A whole class asks at once; the default of 20 parallel queries made pupils queue.
  const client = createClient({ url, authToken, concurrency: 100 });
  // Every new server instance starts here, so a ready database costs one short question.
  try { await client.execute('SELECT auto,next,(SELECT tries FROM resets LIMIT 1),(SELECT tries FROM joins LIMIT 1),(SELECT done FROM quest_tasks LIMIT 1),(SELECT until FROM access LIMIT 1),(SELECT step FROM boards LIMIT 1),(SELECT id FROM ubt LIMIT 1),(SELECT score FROM ubt_results LIMIT 1),(SELECT user_id FROM timetables LIMIT 1),(SELECT off FROM orders LIMIT 1),(SELECT code FROM promos LIMIT 1),(SELECT source FROM marks LIMIT 1),(SELECT state FROM invites LIMIT 1),(SELECT chat FROM telegram LIMIT 1),(SELECT value FROM settings LIMIT 1),(SELECT ai FROM visits LIMIT 1),(SELECT n FROM counts LIMIT 1),(SELECT seen FROM letters LIMIT 1),(SELECT why FROM blocks LIMIT 1),(SELECT id FROM russian LIMIT 1),(SELECT extra FROM homework LIMIT 1),(SELECT extra FROM homework_done LIMIT 1),(SELECT uid FROM logins LIMIT 1),(SELECT start FROM tg_codes LIMIT 1),(SELECT stars FROM ratings LIMIT 1),(SELECT src FROM sources LIMIT 1) FROM live LIMIT 0') } catch {
    await client.batch(SCHEMA, 'write');
    // Databases made before these columns existed.
    for (const c of ['live ADD COLUMN auto INTEGER NOT NULL DEFAULT 0', 'live ADD COLUMN next INTEGER NOT NULL DEFAULT 0', "orders ADD COLUMN promo TEXT NOT NULL DEFAULT ''", 'orders ADD COLUMN off INTEGER NOT NULL DEFAULT 0', "homework ADD COLUMN extra TEXT NOT NULL DEFAULT ''", "homework_done ADD COLUMN extra TEXT NOT NULL DEFAULT ''"]) try { await client.execute('ALTER TABLE ' + c) } catch (e) { if (!/duplicate column/i.test(e?.message || '')) throw e }
  }
  const plain = r => r.rows.map(row => ({ ...row }));
  return {
    all: async (sql, ...args) => plain(await client.execute({ sql, args })),
    first: async (sql, ...args) => plain(await client.execute({ sql, args }))[0] || null,
    run: (sql, ...args) => client.execute({ sql, args }),
    batch: list => client.batch(list.map(([sql, ...args]) => ({ sql, args })), 'write'),
    /** Several questions in one trip to the database. */
    read: async list => (await client.batch(list.map(([sql, ...args]) => ({ sql, args })), 'read')).map(plain),
    close: () => client.close(),
  };
}
