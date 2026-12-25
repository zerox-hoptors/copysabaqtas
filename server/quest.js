// 3D quest: teams escape from rooms. The teacher watches the board, pupils play from their phones.
import { AVATARS, cut, fail, ok, shuffle } from './live.js';

export const QUEST_MAX = 40, TEAM_MAX = 8, SPOTS = 4;
const DAY = 86_400_000, WAIT = 8000, LOCK = 5000, HELP = 30_000, GIFT_TIME = 30_000, FREEZE = 10_000, AWAY = 20_000, MINUTES = [10, 15, 20, 25, 30];
export const THEMES = ['palace', 'ship', 'lab', 'pyramid'];
const left = 'Сіз бұл квестте жоқсыз. Кодты теріп, қайта кіріңіз.';

function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 13) >>> 0 }
/** Every team has its own digits, so looking at the neighbours' screen does not help. */
export const digit = (g, team, task) => hash(`${g.id}:${g.created}:${team}:${task}`) % 10;
/** One surprise per room, in the same place for all teams. */
export function gift(g, task) {
  const room = Math.floor(task / SPOTS), base = hash(`${g.id}:gift`);
  if (task % SPOTS !== hash(`${g.id}:gift:${room}`) % SPOTS) return '';
  const kind = ['key', 'freeze', 'time'][(base + room) % 3];
  return kind === 'freeze' && g.teams < 2 ? 'time' : kind;
}
/** Questions come first; pairs become «find the match» tasks. */
export function buildTasks(questions, pairs) {
  const list = (Array.isArray(questions) ? questions : []).slice(0, 40).map(x => ({ q: cut(x?.q, 300), options: (Array.isArray(x?.options) ? x.options : []).map(o => cut(o, 160)), answer: Number(x?.answer), why: cut(x?.why, 400), hint: cut(x?.hint, 300) }))
    .filter(x => x.q && x.options.length === 4 && x.options.every(Boolean) && new Set(x.options).size === 4 && [0, 1, 2, 3].includes(x.answer));
  const two = (Array.isArray(pairs) ? pairs : []).slice(0, 40).map(p => [cut(p?.[0], 100), cut(p?.[1], 160)]).filter(p => p[0] && p[1]);
  const extra = two.flatMap(([a, b]) => {
    // The same left side may match several right sides; those must not be offered as wrong.
    const other = shuffle([...new Set(two.filter(p => p[0] !== a && p[1] !== b).map(p => p[1]))].filter(x => !two.some(p => p[0] === a && p[1] === x))).slice(0, 3);
    return other.length === 3 ? [{ q: `Сәйкесін табыңыз: ${a}`, options: [b, ...other], answer: 0, why: `${a}: ${b}`, hint: '' }] : [];
  });
  return [list, extra];
}
/** Escaped teams first, by the time they needed; then those who got further. */
export const rank = teams => [...teams].sort((a, b) => (b.done > 0) - (a.done > 0) || (a.done ? (a.done - a.extra) - (b.done - b.extra) : b.room - a.room || b.solved - a.solved || a.last - b.last) || a.team - b.team);
/** Every pupil gets one badge for what they did best. */
export function badge(p, all, winner) {
  const best = k => p[k] > 0 && p[k] === Math.max(...all.map(x => x[k]));
  if (best('correct')) return ['🧠', 'Данышпан', 'Ең көп тапсырма шешті'];
  if (best('opened')) return ['🔑', 'Құлып шебері', 'Ең көп есік ашты'];
  if (p.correct > 0 && !p.wrong) return ['🎯', 'Мерген', 'Бірде-бір қате жібермеді'];
  if (p.froze > 0) return ['❄️', 'Аяз батыр', 'Қарсыластарды мұздатты'];
  if (p.team === winner) return ['🏆', 'Жеңімпаз', 'Тобымен бірінші келді'];
  return p.correct > 0 ? ['🔎', 'Ізкесуші', 'Айғақ тауып, тобына көмектесті'] : ['🤝', 'Сенімді серік', 'Тобымен бірге болды'];
}

// The tasks never change during a game, so each server keeps them instead of asking every time.
const memory = new Map();
async function contentOf(db, id) {
  let c = memory.get(id);
  if (!c) {
    const r = await db.first('SELECT content FROM quest WHERE id=?', id);
    c = JSON.parse(r.content); memory.set(id, c);
    if (memory.size > 60) memory.delete(memory.keys().next().value);
  }
  return c;
}
const TEAMS = `(SELECT json_group_array(json_object('team',t.team,'room',t.room,'extra',t.extra,'keys',t.keys,'freezes',t.freezes,'frozen',t.frozen,'lock',t.lock,'done',t.done,
  'n',(SELECT COUNT(*) FROM quest_players o WHERE o.game=t.game AND o.team=t.team),
  'solved',(SELECT COUNT(*) FROM quest_tasks k WHERE k.game=t.game AND k.team=t.team AND k.done>0),
  'last',(SELECT COALESCE(MAX(k.done),0) FROM quest_tasks k WHERE k.game=t.game AND k.team=t.team))) FROM quest_teams t WHERE t.game=g.id) teams`;
const over = (g, teams, now) => { const some = teams.filter(t => t.n), list = some.length ? some : teams; return list.every(t => t.done || now >= g.ends + t.extra) };
/** The game ends by itself: whoever asks first after the time is up closes it. */
const close = (db, id) => db.run("UPDATE quest SET phase='end',code='' WHERE id=? AND phase='play'", id);

/** Pupils, no account. Returns null when the path is not a quest one. */
export async function questPupil({ db, method, path, body, token, ip, allow }) {
  const now = Date.now();
  if (method === 'POST' && path === '/api/quest-join') {
    if (!await allow('live:' + ip, 300, 600_000)) return fail('Тым көп әрекет жасалды. Біраздан кейін қайталаңыз.', 429);
    const code = String(body.code ?? '').replace(/\D/g, ''), name = cut(body.name, 24), team = Number(body.team);
    const g = /^\d{6}$/.test(code) ? await db.first("SELECT id,title,teams FROM quest WHERE code=? AND phase<>'end' AND created>?", code, now - DAY / 2) : null;
    if (!g) return fail('Мұндай код жоқ не ойын аяқталған. Тақтадағы кодты қайта теріңіз.', 404);
    const list = await db.all('SELECT name,team FROM quest_players WHERE game=?', g.id);
    if (body.check) return ok({ title: g.title, teams: Array.from({ length: g.teams }, (_, i) => list.filter(p => p.team === i).map(p => p.name)), max: TEAM_MAX });
    if (name.length < 2) return fail('Атыңызды жазыңыз (кемінде 2 әріп).');
    if (!Number.isInteger(team) || team < 0 || team >= g.teams) return fail('Тобыңызды таңдаңыз.');
    if (list.some(x => x.name.toLowerCase() === name.toLowerCase())) return fail('Бұл атпен біреу кірді. Тегіңіздің бірінші әрпін қосыңыз.', 409);
    const id = crypto.randomUUID();
    const r = await db.run('INSERT INTO quest_players(id,game,name,avatar,team,seen,joined) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM quest_players WHERE game=?)<? AND (SELECT COUNT(*) FROM quest_players WHERE game=? AND team=?)<?', id, g.id, name, AVATARS.includes(body.avatar) ? body.avatar : AVATARS[0], team, now, now, g.id, QUEST_MAX, g.id, team, TEAM_MAX);
    return r.rowsAffected ? ok({ token: id }) : fail('Бұл топта орын жоқ. Басқа топты таңдаңыз.', 409);
  }
  const known = { '/api/quest-me': 'GET', '/api/quest-answer': 'POST', '/api/quest-help': 'POST', '/api/quest-key': 'POST', '/api/quest-freeze': 'POST', '/api/quest-open': 'POST' };
  if (known[path] !== method) return null;
  // Everything a phone needs comes in one query.
  const LOOK = [`SELECT g.id,g.title,g.rooms,g.teams count,g.phase,g.ends,g.created,p.id player,p.name,p.avatar,p.team,p.seen,${TEAMS},
    (SELECT json_group_array(json_object('id',o.id,'name',o.name,'team',o.team,'seen',o.seen,'correct',o.correct,'wrong',o.wrong,'opened',o.opened,'froze',o.froze)) FROM quest_players o WHERE o.game=g.id AND (o.team=p.team OR g.phase='end')) mates,
    (SELECT json_group_array(json_object('task',k.task,'wrong',k.wrong,'wait',k.wait,'help',k.help,'done',k.done,'who',k.who,'how',k.how)) FROM quest_tasks k WHERE k.game=g.id AND k.team=p.team) tasks
    FROM quest_players p JOIN quest g ON g.id=p.game WHERE p.id=?`, token];
  const read = r => r && { ...r, teams: r.count, list: JSON.parse(r.teams).sort((a, b) => a.team - b.team), mates: JSON.parse(r.mates), tasks: JSON.parse(r.tasks) };
  let p = token ? read(await db.first(...LOOK)) : null;
  if (!p) return fail(left, 404);
  if (p.phase === 'play' && over(p, p.list, now)) { await close(db, p.id); p = read(await db.first(...LOOK)); if (!p) return fail(left, 404) }
  const content = await contentOf(db, p.id);

  let note = '', writes = [];
  const mine = p.list[p.team], first = mine.room * SPOTS, game = [p.id, p.team];
  if (path === '/api/quest-me') { if (p.seen < now - 8000) await db.run('UPDATE quest_players SET seen=? WHERE id=?', now, p.player) }
  else if (p.phase !== 'play') note = p.phase === 'end' ? 'Квест аяқталды.' : 'Квест әлі басталған жоқ.';
  else if (mine.done) note = 'Тобыңыз шығып кетті!';
  else if (now >= p.ends + mine.extra) note = 'Уақыт бітті.';
  else if (mine.frozen > now) note = 'Тобыңыз мұздап тұр, сәл күтіңіз.';
  else if (path === '/api/quest-freeze') {
    const to = p.list[Number(body.team)];
    if (!mine.freezes) note = 'Мұздату сыйы қолданылған.';
    else if (!to || to.team === p.team || !to.n || to.done) note = 'Бұл топты мұздатуға болмайды.';
    // Ten more seconds of rest, so nobody is frozen twice in a row.
    else if (to.frozen > now - FREEZE) note = 'Бұл топ жаңа ғана мұздаған. Сәл күтіңіз.';
    else writes = [
      ['UPDATE quest_teams SET frozen=? WHERE game=? AND team=? AND frozen<=? AND EXISTS(SELECT 1 FROM quest_teams WHERE game=? AND team=? AND freezes>0)', now + FREEZE, p.id, to.team, now - FREEZE, ...game],
      // The gift is spent only if it worked.
      ['UPDATE quest_players SET froze=froze+1 WHERE id=? AND changes()=1', p.player],
      ['UPDATE quest_teams SET freezes=freezes-1 WHERE game=? AND team=? AND freezes>0 AND changes()=1', ...game],
    ];
  } else if (path === '/api/quest-open') {
    const code = String(body.code ?? ''), all = [0, 1, 2, 3];
    if (Number(body.room) !== mine.room) note = '';
    else if (!all.every(i => p.tasks.some(k => k.task === first + i && k.done))) note = 'Алдымен төрт затты да ашыңыз.';
    else if (mine.lock > now) note = 'Құлып сәл бұғатталды. Күте тұрыңыз.';
    else if (code !== all.map(i => digit(p, p.team, first + i)).join('')) { note = 'Код қате. Сандардың ретін тобыңызбен тексеріңіз.'; writes = [['UPDATE quest_teams SET lock=? WHERE game=? AND team=? AND room=?', now + LOCK, ...game, mine.room]] }
    else writes = [['UPDATE quest_teams SET room=room+1,lock=0,done=CASE WHEN room+1>=? THEN ? ELSE 0 END WHERE game=? AND team=? AND room=?', p.rooms, now, ...game, mine.room], ['UPDATE quest_players SET opened=opened+1 WHERE id=? AND changes()=1', p.player]];
  } else {
    const task = Number(body.task), x = content.tasks[task], k = p.tasks.find(y => y.task === task);
    if (!x || Math.floor(task / SPOTS) !== mine.room) note = '';
    else if (k?.done) note = '';
    else {
      // One row per task and team: two pupils who answer together cannot win the same thing twice.
      const solve = how => {
        // Each next step runs only if the one before it changed a row.
        const win = gift(p, task), list = [["INSERT INTO quest_tasks(game,team,task,who,how,done) VALUES(?,?,?,?,?,?) ON CONFLICT(game,team,task) DO UPDATE SET who=excluded.who,how=excluded.how,done=excluded.done WHERE done=0", ...game, task, p.player, how, now]];
        if (how === 'answer') list.push(['UPDATE quest_players SET correct=correct+1 WHERE id=? AND changes()=1', p.player]);
        if (win) list.push([`UPDATE quest_teams SET ${win === 'key' ? 'keys=keys+1' : win === 'freeze' ? 'freezes=freezes+1' : `extra=extra+${GIFT_TIME}`} WHERE game=? AND team=? AND changes()=1`, ...game]);
        return list;
      };
      if (path === '/api/quest-key') {
        if (!mine.keys) note = 'Алтын кілт жоқ.';
        else writes = [...solve('key'), ['UPDATE quest_teams SET keys=keys-1 WHERE game=? AND team=? AND keys>0 AND changes()=1', ...game]];
      } else if (path === '/api/quest-help') {
        if (k?.help) note = '';
        else if (p.ends + mine.extra - now < HELP + 10_000) note = 'Уақыт аз қалды, көмек алуға болмайды.';
        else {
          // Wrong options go away until one is left, or that one too if the team has already tried two.
          const rest = shuffle([0, 1, 2, 3].filter(j => j !== x.answer && !(k?.wrong & 1 << j))), mask = (rest.length > 1 ? rest.slice(1) : rest).reduce((m, j) => m | 1 << j, 0);
          writes = [['INSERT INTO quest_tasks(game,team,task,help,wrong) VALUES(?,?,?,?,?) ON CONFLICT(game,team,task) DO UPDATE SET help=excluded.help,wrong=wrong|excluded.wrong WHERE help=0 AND done=0', ...game, task, now, mask], [`UPDATE quest_teams SET extra=extra-${HELP} WHERE game=? AND team=? AND changes()=1`, ...game]];
        }
      } else {
        const choice = Number(body.choice);
        if (![0, 1, 2, 3].includes(choice)) note = 'Жауапты таңдаңыз.';
        else if (k?.wait > now) note = 'Бұл зат сәл бұғатталды. Басқасын ашып көріңіз.';
        else if (choice === x.answer) writes = solve('answer');
        else if (!(k?.wrong & 1 << choice)) { note = 'Қате жауап'; writes = [['INSERT INTO quest_tasks(game,team,task,wrong,tries,wait) VALUES(?,?,?,?,1,?) ON CONFLICT(game,team,task) DO UPDATE SET wrong=wrong|excluded.wrong,tries=tries+1,wait=excluded.wait WHERE done=0', ...game, task, 1 << choice, now + WAIT], ['UPDATE quest_players SET wrong=wrong+1 WHERE id=? AND changes()=1', p.player]] }
      }
    }
  }
  if (writes.length) {
    const r = await db.batch([...writes, LOOK]), row = r.at(-1).rows[0];
    if (!row) return fail(left, 404);
    p = read({ ...row });
    // The last door may have been the end of the whole game.
    if (p.phase === 'play' && over(p, p.list, Date.now())) { await close(db, p.id); p = read(await db.first(...LOOK)) }
  }
  return ok({ ...view(p, content), ...(note && { note }) });
}
/** What one phone may know. Answers and other pupils' digits stay on the server. */
function view(p, content) {
  const now = Date.now(), me = p.list[p.team], out = { phase: p.phase, id: p.id, title: p.title, name: p.name, avatar: p.avatar, team: p.team, rooms: p.rooms, room: me.room, done: me.done > 0, leftIn: p.ends + me.extra - now, frozenIn: me.frozen - now, lockIn: me.lock - now, keys: me.keys, freezes: me.freezes, mates: p.mates.filter(m => m.team === p.team).map(m => m.name),
    teams: p.list.filter(t => t.n).map(t => ({ team: t.team, room: t.room, solved: Math.max(0, Math.min(SPOTS, t.solved - t.room * SPOTS)), done: t.done > 0, frozen: t.frozen > now - FREEZE })) };
  if (p.phase === 'play' && !me.done) {
    out.theme = content.rooms[me.room].theme; out.story = content.rooms[me.room].story;
    out.tasks = content.tasks.slice(me.room * SPOTS, me.room * SPOTS + SPOTS).map((x, i) => {
      const n = me.room * SPOTS + i, k = p.tasks.find(y => y.task === n), t = { n, q: x.q, options: x.options, wrong: [0, 1, 2, 3].filter(j => k?.wrong & 1 << j), waitIn: (k?.wait || 0) - now, help: Boolean(k?.help), done: Boolean(k?.done) };
      if (t.help) t.hint = x.hint;
      if (t.done) {
        const holder = p.mates.find(m => m.id === k.who), open = k.who === p.player || !holder || holder.seen < now - AWAY;
        Object.assign(t, { answer: x.answer, why: x.why, how: k.how, who: holder?.name || '', mine: k.who === p.player, digit: open ? digit(p, p.team, n) : null, gift: gift(p, n) });
      }
      return t;
    });
  }
  if (p.phase === 'end') {
    const order = rank(p.list.filter(t => t.n)), self = p.mates.find(m => m.id === p.player);
    Object.assign(out, { place: order.findIndex(t => t.team === p.team) + 1, badge: badge(self, p.mates, order[0]?.team), correct: self.correct });
  }
  return out;
}

/** The teacher who owns the game. */
export async function questTeacher({ db, method, path, body, q, user }) {
  const now = Date.now(), at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'quests')) return ok({ quests: await db.all('SELECT g.id,g.title,g.phase,g.rooms,g.created,(SELECT COUNT(*) FROM quest_players p WHERE p.game=g.id) players FROM quest g WHERE g.owner=? ORDER BY g.created DESC LIMIT 60', user.id) });
  if (at('POST', 'quest')) {
    const [own, extra] = buildTasks(body.questions, body.pairs), have = own.length + extra.length;
    if (have < SPOTS) return fail('Квестке кемінде 4 толық сұрақ керек.');
    const rooms = Math.min(4, Math.floor(have / SPOTS), Math.max(1, Math.round(Number(body.rooms)) || 4)), teams = Math.min(8, Math.max(1, Math.round(Number(body.teams)) || 4)), minutes = MINUTES.includes(Number(body.minutes)) ? Number(body.minutes) : 15;
    const tasks = shuffle([...shuffle(own), ...shuffle(extra)].slice(0, rooms * SPOTS)).map(x => { const order = shuffle([0, 1, 2, 3]); return { ...x, options: order.map(i => x.options[i]), answer: order.indexOf(x.answer) } });
    const stories = Array.isArray(body.stories) ? body.stories : [], content = JSON.stringify({ rooms: THEMES.slice(0, rooms).map((theme, i) => ({ theme, story: cut(stories[i], 500) })), tasks });
    const id = crypto.randomUUID();
    await db.run("UPDATE quest SET phase='end',code='' WHERE code<>'' AND created<?", now - DAY / 2);
    for (let i = 0; i < 8; i++) {
      const code = String(100_000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900_000);
      // Pupils type both kinds of code in one place, so they must not repeat.
      const r = await db.run("INSERT OR IGNORE INTO quest(id,code,owner,title,subject,content,rooms,teams,minutes,phase,ends,created) SELECT ?,?,?,?,?,?,?,?,?,'lobby',0,? WHERE NOT EXISTS(SELECT 1 FROM live WHERE code=?)", id, code, user.id, cut(body.title, 200) || '3D квест', cut(body.subject, 100), content, rooms, teams, minutes, now, code);
      if (!r.rowsAffected) continue;
      await db.batch(Array.from({ length: teams }, (_, t) => ['INSERT INTO quest_teams(game,team) VALUES(?,?)', id, t]));
      return ok({ id });
    }
    return fail('Код құрылмады. Қайталап көріңіз.', 503);
  }
  if (!['/api/quest', '/api/quest-step', '/api/quest-kick'].includes(path)) return null;
  const id = cut(method === 'GET' ? q('id') : body.id, 60);
  const LOOK = [`SELECT g.id,g.code,g.title,g.subject,g.rooms,g.teams count,g.minutes,g.phase,g.began,g.ends,g.created,${TEAMS},
    (SELECT json_group_array(json_object('id',o.id,'name',o.name,'avatar',o.avatar,'team',o.team,'seen',o.seen,'correct',o.correct,'wrong',o.wrong,'opened',o.opened,'froze',o.froze)) FROM quest_players o WHERE o.game=g.id) players FROM quest g WHERE g.id=? AND g.owner=?`, id, user.id];
  let g = await db.first(...LOOK);
  if (!g) return fail('Квест табылмады.', 404);
  let teams = JSON.parse(g.teams), changed = true;
  if (at('DELETE', 'quest')) {
    await db.batch([...['quest_tasks', 'quest_players', 'quest_teams'].map(t => [`DELETE FROM ${t} WHERE game=?`, id]), ['DELETE FROM quest WHERE id=?', id]]);
    memory.delete(id);
    return ok({ ok: true });
  }
  if (at('POST', 'quest-kick')) await db.run('DELETE FROM quest_players WHERE game=? AND id=?', id, cut(body.player, 60));
  else if (at('POST', 'quest-step')) {
    if (body.action === 'start') await db.run("UPDATE quest SET phase='play',began=?,ends=? WHERE id=? AND phase='lobby' AND EXISTS(SELECT 1 FROM quest_players WHERE game=?)", now, now + g.minutes * 60_000, id, id);
    else if (body.action === 'time') await db.run("UPDATE quest SET ends=ends+120000 WHERE id=? AND phase='play'", id);
    else if (body.action === 'key') await db.run('UPDATE quest_teams SET keys=keys+1 WHERE game=? AND team=? AND done=0 AND keys<4', id, Number(body.team));
    else if (body.action === 'end') await close(db, id);
  } else if (!at('GET', 'quest')) return null;
  else if (g.phase === 'play' && over(g, teams, now)) await close(db, id);
  else changed = false;
  if (changed) { g = await db.first(...LOOK); if (!g) return fail('Квест табылмады.', 404); teams = JSON.parse(g.teams) }

  const t0 = Date.now(), all = JSON.parse(g.players), order = rank(teams.filter(t => t.n));
  const out = { id, code: g.code, title: g.title, subject: g.subject, phase: g.phase, rooms: g.rooms, count: g.count, minutes: g.minutes, leftIn: g.ends - t0,
    players: all.map(({ seen, ...p }) => ({ ...p, here: seen > t0 - 25_000, ...(g.phase === 'end' && { badge: badge(p, all, order[0]?.team) }) })),
    teams: order.map(t => ({ team: t.team, room: t.room, solved: Math.max(0, Math.min(SPOTS, t.solved - t.room * SPOTS)), done: t.done > 0, used: t.done ? t.done - t.extra - g.began : 0, leftIn: g.ends + t.extra - t0, frozenIn: t.frozen - t0, keys: t.keys, n: t.n })) };
  if (g.phase === 'end') {
    const [rows, content] = await Promise.all([db.all('SELECT task,SUM(tries) tries,SUM(help>0) help,SUM(done>0) done FROM quest_tasks WHERE game=? GROUP BY task', id), contentOf(db, id)]);
    out.stats = rows.map(r => ({ q: content.tasks[r.task].q, answer: content.tasks[r.task].options[content.tasks[r.task].answer], tries: r.tries, help: r.help, done: r.done })).sort((a, b) => b.tries + b.help - a.tries - a.help);
  }
  return ok(out);
}
