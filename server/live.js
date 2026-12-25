// Live quiz: the teacher leads on the board, pupils answer from their phones with a code.
export const LIVE_MAX = 40;
const DAY = 86_400_000, READ = 3500, GRACE = 1500, SECONDS = [10, 20, 30, 60];
export const AVATARS = ['🐎', '🦅', '🐆', '🐺', '🦊', '🐫', '🐑', '🦉', '🐢', '🐬', '🦁', '🐻'], EMOTES = ['👏', '🔥', '😂', '😮', '💪', '❤️'];
export const cut = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const isGold = (at, total) => total >= 3 && at === total - 1;
export const fail = (error, status = 400) => ({ status, body: { error } }), ok = body => ({ status: 200, body });
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

export function points({ right, ms, limit, x2, gold, streak }) {
  if (!right) return 0;
  return Math.round(1000 * (1 - Math.min(1, Math.max(0, ms / limit)) / 2)) * (x2 ? 2 : 1) * (gold ? 2 : 1) + Math.min(5, streak - 1) * 100;
}
/** Two wrong options, the same ones each time the pupil's page asks. */
function hiddenFor(player, at, question) {
  let h = at + 7;
  for (const c of player) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const wrong = question.options.map((_, i) => i).filter(i => i !== question.answer);
  wrong.splice(h % wrong.length, 1);
  return wrong;
}
/** Totals are always counted from the answers, so running it twice changes nothing. */
async function count(db, g, upTo) {
  const questions = JSON.parse(g.content), [players, given] = await db.read([['SELECT id FROM live_players WHERE game=?', g.id], ['SELECT player,at,choice,ms,x2 FROM live_answers WHERE game=? AND at<=?', g.id, upTo]]);
  const answers = new Map(given.map(a => [a.player + ':' + a.at, a]));
  const list = players.map(p => {
    let score = 0, streak = 0, right = 0, gain = 0;
    for (let at = 0; at <= upTo; at++) {
      const a = answers.get(p.id + ':' + at), good = Boolean(a && a.choice === questions[at].answer);
      streak = good ? streak + 1 : 0; right += good;
      gain = points({ right: good, ms: a?.ms, limit: g.seconds * 1000, x2: a?.x2, gold: isGold(at, questions.length), streak });
      score += gain;
    }
    return ['UPDATE live_players SET score=?,streak=?,right=?,gain=? WHERE id=?', score, streak, right, gain, p.id];
  });
  // The pause before the next question starts when the results are ready.
  await db.batch([...list, ['UPDATE live SET next=CASE WHEN auto>0 AND scored<? THEN ? + auto*1000 ELSE next END,scored=? WHERE id=?', upTo, Date.now(), upTo, g.id]]);
}
/** Only one caller closes the question; the rest see that it is closed. */
async function reveal(db, g) {
  const now = Date.now(), r = await db.run("UPDATE live SET phase='reveal',closes=?,next=0 WHERE id=? AND phase='question' AND at=?", now, g.id, g.at);
  if (r.rowsAffected || (g.phase === 'reveal' && g.scored < g.at)) await count(db, g, g.at);
}
async function next(db, g) {
  const opens = Date.now() + READ + (isGold(g.at + 1, g.total) ? 1500 : 0);
  await db.run("UPDATE live SET phase='question',at=?,opens=?,closes=?,next=0 WHERE id=? AND at=? AND phase=?", g.at + 1, opens, opens + g.seconds * 1000, g.id, g.at, g.phase);
}
async function finish(db, g) {
  // An unfinished question does not count.
  const last = phaseOf(g) === 'question' ? g.at - 1 : g.at;
  await db.batch([["UPDATE live SET phase='end',code='' WHERE id=?", g.id], ['DELETE FROM live_answers WHERE game=? AND at>?', g.id, last]]);
  await count(db, g, last);
}
/** Moves the game on when its time has come. Any phone or the board may call it, so one frozen screen never stops the class. */
async function tick(db, g) {
  const now = Date.now(), late = g.phase === 'question' ? now > g.closes + GRACE : g.phase === 'reveal' && g.scored < g.at ? now > g.closes + 3000 : g.phase === 'reveal' && g.next > 0 && now >= g.next;
  if (!late) return false;
  const full = 'content' in g ? g : { ...g, ...await db.first('SELECT content FROM live WHERE id=?', g.id) };
  if (phaseOf(g) === 'question') await reveal(db, full); else if (g.at + 1 < g.total) await next(db, g); else await finish(db, full);
  return true;
}
const phaseOf = g => g.phase === 'reveal' && g.scored < g.at ? 'question' : g.phase;
const LIGHT = 'g.id,g.code,g.title,g.subject,g.seconds,g.teams,g.total,g.phase,g.at,g.opens,g.closes,g.scored,g.auto,g.next';

/** Pupils, no account. Returns null when the path is not a live one. */
export async function livePupil({ db, method, path, body, token, ip, allow }) {
  const now = Date.now();
  if (method === 'POST' && path === '/api/live-join') {
    // A whole class shares one school address, so the limit is wide; it only stops code guessing.
    if (!await allow('live:' + ip, 200, 600_000)) return fail('Тым көп әрекет жасалды. Біраздан кейін қайталаңыз.', 429);
    const code = String(body.code ?? '').replace(/\D/g, ''), name = cut(body.name, 24);
    const g = /^\d{6}$/.test(code) ? await db.first("SELECT id,phase,teams FROM live WHERE code=? AND phase<>'end' AND created>?", code, now - DAY / 2) : null;
    if (!g) return fail('Мұндай код жоқ не жарыс аяқталған. Тақтадағы кодты қайта теріңіз.', 404);
    if (body.check) return ok({ ok: true });
    if (name.length < 2) return fail('Атыңызды жазыңыз (кемінде 2 әріп).');
    const names = await db.all('SELECT name FROM live_players WHERE game=?', g.id);
    if (names.some(x => x.name.toLowerCase() === name.toLowerCase())) return fail('Бұл атпен біреу кірді. Тегіңіздің бірінші әрпін қосыңыз.', 409);
    const id = crypto.randomUUID(), avatar = AVATARS.includes(body.avatar) ? body.avatar : AVATARS[0];
    const r = await db.run(`INSERT INTO live_players(id,game,name,avatar,team,seen,joined) SELECT ?,?,?,?,CASE WHEN ?>0 THEN (SELECT COUNT(*) FROM live_players WHERE game=?)%? ELSE -1 END,?,? WHERE (SELECT COUNT(*) FROM live_players WHERE game=?)<?`, id, g.id, name, avatar, g.teams, g.id, g.teams || 1, now, now, g.id, LIVE_MAX);
    return r.rowsAffected ? ok({ token: id }) : fail(`Орын толды: бір жарысқа ${LIVE_MAX} оқушы кіре алады.`, 409);
  }
  if (!path.startsWith('/api/live-')) return null;
  const known = { '/api/live-me': 'GET', '/api/live-answer': 'POST', '/api/live-fifty': 'POST', '/api/live-emote': 'POST' };
  if (known[path] !== method) return null;
  // Everything a phone needs comes in one query: with a class of thirty every extra trip is felt.
  const look = () => db.first(`SELECT ${LIGHT},p.id player,p.name,p.avatar,p.team,p.score,p.streak,p.right,p.gain,p.fifty,p.seen,json_extract(g.content,'$['||MAX(g.at,0)||']') question,
    (SELECT choice FROM live_answers a WHERE a.game=g.id AND a.at=g.at AND a.player=p.id) choice,
    EXISTS(SELECT 1 FROM live_answers a WHERE a.game=g.id AND a.player=p.id AND a.x2=1) used,
    CASE WHEN g.phase IN ('reveal','end') THEN (SELECT COUNT(*) FROM live_players o WHERE o.game=g.id AND o.score>p.score)+1 END place,
    (SELECT COUNT(*) FROM live_players o WHERE o.game=g.id) players
    FROM live_players p JOIN live g ON g.id=p.game WHERE p.id=?`, token);
  let p = token ? await look() : null;
  if (p && path === '/api/live-me' && await tick(db, p)) p = await look();
  if (!p) return fail('Сіз бұл жарыста жоқсыз. Кодты теріп, қайта кіріңіз.', 404);
  const q = JSON.parse(p.question), phase = phaseOf(p);

  if (path === '/api/live-me') {
    const t = Date.now(), out = { phase, at: p.at, total: p.total, title: p.title, name: p.name, avatar: p.avatar, team: p.team, score: p.score, streak: p.streak, right: p.right };
    if (p.seen < t - 8000) await db.run('UPDATE live_players SET seen=? WHERE id=?', t, p.player);
    if (phase === 'question' || phase === 'reveal') Object.assign(out, { gold: isGold(p.at, p.total), q: q.q, options: q.options, choice: p.choice ?? null, opensIn: p.opens - Date.now(), closesIn: p.closes - Date.now(), limit: p.seconds * 1000, hidden: p.fifty === p.at ? hiddenFor(p.player, p.at, q) : [] });
    if (phase === 'question') Object.assign(out, { x2: !p.used, fifty: p.fifty < 0 });
    if (phase === 'reveal') Object.assign(out, { answer: q.answer, why: q.why, gain: p.gain, nextIn: p.next ? Math.max(0, p.next - Date.now()) : null });
    if (phase === 'reveal' || phase === 'end') Object.assign(out, { place: p.place, players: p.players });
    return ok(out);
  }
  if (path === '/api/live-emote') {
    if (EMOTES.includes(body.e)) await db.run('UPDATE live_players SET emote=?,emote_at=? WHERE id=? AND emote_at<?', body.e, now, p.player, now - 900);
    return ok({ ok: true });
  }
  if (p.phase !== 'question' || Number(body.at) !== p.at) return fail('Бұл сұрақ жабылды.', 409);
  if (path === '/api/live-fifty') {
    await db.run('UPDATE live_players SET fifty=? WHERE id=? AND fifty<0', p.at, p.player);
    const used = await db.first('SELECT fifty FROM live_players WHERE id=?', p.player);
    return used?.fifty === p.at ? ok({ hidden: hiddenFor(p.player, p.at, q) }) : fail('50:50 көмегі қолданылған.', 409);
  }
  const choice = Number(body.choice);
  if (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return fail('Жауапты таңдаңыз.');
  if (now < p.opens - 300) return fail('Сұрақ әлі ашылған жоқ.', 409);
  if (now > p.closes + GRACE) return fail('Уақыт бітті.', 409);
  // One statement: a second tap, a closed question or a spent «×2» cannot slip through.
  await db.run("INSERT OR IGNORE INTO live_answers(game,at,player,choice,ms,x2) SELECT ?,?,?,?,?,CASE WHEN ? AND NOT EXISTS(SELECT 1 FROM live_answers WHERE game=? AND player=? AND x2=1) THEN 1 ELSE 0 END WHERE EXISTS(SELECT 1 FROM live WHERE id=? AND phase='question' AND at=?)", p.id, p.at, p.player, choice, Math.max(0, now - p.opens), body.x2 === true ? 1 : 0, p.id, p.player, p.id, p.at);
  const saved = await db.first('SELECT choice FROM live_answers WHERE game=? AND at=? AND player=?', p.id, p.at, p.player);
  return saved ? ok({ choice: saved.choice }) : fail('Бұл сұрақ жабылды.', 409);
}

/** The teacher who owns the game. */
export async function liveTeacher({ db, method, path, body, q, user }) {
  const now = Date.now(), at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'lives')) return ok({ lives: await db.all('SELECT g.id,g.title,g.subject,g.phase,g.total,g.created,(SELECT COUNT(*) FROM live_players p WHERE p.game=g.id) players FROM live g WHERE g.owner=? ORDER BY g.created DESC LIMIT 60', user.id) });
  if (at('POST', 'live')) {
    const list = (Array.isArray(body.questions) ? body.questions : []).slice(0, 40).map(x => ({ q: cut(x?.q, 300), options: (Array.isArray(x?.options) ? x.options : []).map(o => cut(o, 120)), answer: Number(x?.answer), why: cut(x?.why, 400) })).filter(x => x.q && x.options.length === 4 && x.options.every(Boolean) && new Set(x.options).size === 4 && [0, 1, 2, 3].includes(x.answer));
    if (list.length < 2) return fail('Тірі жарысқа кемінде 2 толық сұрақ керек.');
    const questions = (body.shuffle === false ? list : shuffle(list)).map(x => { const order = shuffle([0, 1, 2, 3]); return { ...x, options: order.map(i => x.options[i]), answer: order.indexOf(x.answer) } });
    const id = crypto.randomUUID(), seconds = SECONDS.includes(Number(body.seconds)) ? Number(body.seconds) : 20, teams = [2, 3, 4].includes(Number(body.teams)) ? Number(body.teams) : 0, auto = [0, 7, 12, 20].includes(Number(body.auto)) ? Number(body.auto) : 0;
    await db.run("UPDATE live SET phase='end',code='' WHERE code<>'' AND created<?", now - DAY / 2);
    for (let i = 0; i < 8; i++) {
      const code = String(100_000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900_000);
      const r = await db.run("INSERT OR IGNORE INTO live(id,code,owner,title,subject,content,total,seconds,teams,phase,at,opens,closes,scored,created,auto) VALUES(?,?,?,?,?,?,?,?,?,'lobby',-1,0,0,-1,?,?)", id, code, user.id, cut(body.title, 200) || 'Тірі жарыс', cut(body.subject, 100), JSON.stringify(questions), questions.length, seconds, teams, now, auto);
      if (r.rowsAffected) return ok({ id });
    }
    return fail('Код құрылмады. Қайталап көріңіз.', 503);
  }
  if (!['/api/live', '/api/live-step', '/api/live-kick'].includes(path)) return null;
  const id = cut(method === 'GET' ? q('id') : body.id, 60);
  let g = await db.first('SELECT * FROM live WHERE id=? AND owner=?', id, user.id);
  if (!g) return fail('Жарыс табылмады.', 404);
  const questions = JSON.parse(g.content);
  let stale = false;

  if (at('DELETE', 'live')) {
    await db.batch([['DELETE FROM live_answers WHERE game=?', id], ['DELETE FROM live_players WHERE game=?', id], ['DELETE FROM live WHERE id=?', id]]);
    return ok({ ok: true });
  }
  if (at('POST', 'live-kick')) {
    const player = cut(body.player, 60);
    await db.batch([['DELETE FROM live_answers WHERE game=? AND player=?', id, player], ['DELETE FROM live_players WHERE game=? AND id=?', id, player]]);
    return ok({ ok: true });
  }
  if (at('POST', 'live-step')) {
    // `at` and `phase` say what the board showed, so a double click never skips a question.
    stale = body.phase !== phaseOf(g) || Number(body.at) !== g.at;
    if (!stale) {
      if (body.action === 'reveal' && g.phase !== 'lobby' && g.phase !== 'end') await reveal(db, g);
      else if (body.action === 'next' && (g.phase === 'lobby' || phaseOf(g) === 'reveal') && g.at + 1 < questions.length) await next(db, g);
      else if (body.action === 'hold' && g.phase === 'reveal') await db.run("UPDATE live SET next=0 WHERE id=? AND phase='reveal' AND at=?", id, g.at);
      else if (body.action === 'end' && g.phase !== 'end') await finish(db, g);
    }
    // The new picture goes back with the same answer, so the board does not have to ask again.
  } else if (!at('GET', 'live')) return null;
  else if (!await tick(db, g)) return ok(await board(db, g, questions, now));
  g = await db.first('SELECT * FROM live WHERE id=?', id);
  return g ? ok({ ...await board(db, g, questions, Date.now()), ...(stale && { stale }) }) : fail('Жарыс табылмады.', 404);
}
/** What the board shows. */
async function board(db, g, questions, now) {
  const id = g.id;
  const [list, a] = await db.read([['SELECT id,name,avatar,team,score,streak,right,gain,seen,emote,emote_at FROM live_players WHERE game=? ORDER BY score DESC,joined', id], g.phase === 'end' ? ['SELECT at,choice,COUNT(*) n FROM live_answers WHERE game=? GROUP BY at,choice', id] : ['SELECT player,choice FROM live_answers WHERE game=? AND at=?', id, g.at]]);
  const phase = phaseOf(g), players = list.map(({ seen, ...p }) => ({ ...p, here: seen > now - 25_000 }));
  const out = { id, code: g.code, title: g.title, subject: g.subject, phase, at: g.at, total: questions.length, seconds: g.seconds, teams: g.teams, created: g.created, players };
  if (phase === 'question' || phase === 'reveal') {
    const x = questions[g.at];
    Object.assign(out, { gold: isGold(g.at, questions.length), q: x.q, options: x.options, answered: a.map(y => y.player), opensIn: g.opens - now, closesIn: g.closes - now, limit: g.seconds * 1000 });
    if (phase === 'reveal') Object.assign(out, { answer: x.answer, why: x.why, counts: x.options.map((_, i) => a.filter(y => y.choice === i).length), nextIn: g.next ? Math.max(0, g.next - now) : null });
  }
  if (phase === 'end') {
    out.stats = questions.map((x, i) => { const mine = a.filter(y => y.at === i), all = mine.reduce((s, y) => s + y.n, 0); return { q: x.q, answer: x.options[x.answer], why: x.why, all, right: mine.find(y => y.choice === x.answer)?.n || 0 } }).filter(x => x.all);
  }
  return out;
}
