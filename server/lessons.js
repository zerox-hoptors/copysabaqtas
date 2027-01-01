// Ready lessons for every subject of grades 1–11. A lesson is written by the AI once and kept, so the next teacher gets it at once.
import { AIError, aiReady, base, listen, structured } from './ai.js';
import { cut, fail, ok } from './live.js';
import { mayOpen, openGrades } from './pay.js';
import { assessmentError } from '../shared/docs.js';
import { normalizeCore } from '../shared/lesson.js';
import { find, hasTerm, hasTests, SUBJECTS } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';
import { SAMPLES } from '../shared/samples/index.js';

const LANG = { 'Орыс тілі': 'Сабақ орыс тілі пәнінен: points, terms, tasks, questions, hook, group, exit мазмұны орыс тілінде болсын (Т2 деңгейі), ал goals, values, home қазақша.', 'Ағылшын тілі': 'Сабақ ағылшын тілі пәнінен: мысалдар, тапсырма мен сұрақтың материалы ағылшынша, нұсқаулар мен түсіндірмелер қазақша болсын.' };
const about = l => base({ language: 'kk', subject: l.course, grade: l.grade, topic: l.topic, section: l.section, quarter: l.term, objective: l.objective }) + `
${LANG[l.subject] || ''}
`, RULE = 'Бірдеңе көрсетілген суретке, бейнеге не аудиоға сілтеме жасама. «|» таңбасын және Markdown қолданба. Нақты білмейтін деректі жазба.';
// Two halves of one lesson, written at the same time: the teacher waits for the longer half only.
const HALVES = [
  [['goals', 'hook', 'points', 'terms', 'group', 'values', 'home', 'exit'], l => about(l) + `Осы сабақтың түсіндіру бөлігін құрастыр. ТЕК JSON қайтар:
{"goals":["сабақ мақсаты: оқушы не істей алады"],"hook":{"q":"қызықтыратын сұрақ не жағдай","a":"күтілетін жауап"},"points":[{"h":"қысқа тақырыпша","t":"2–3 сөйлем түсіндірме","ex":"нақты мысал"}],"terms":[["ұғым","қысқа анықтама"]],"group":{"name":"әдіс атауы","text":"топтық тапсырманың толық мәтіні","answer":"күтілетін жауап"},"values":"құндылық және ол сабақта қалай көрінеді","home":"үй тапсырмасы","exit":"сабақ соңындағы рефлексия сұрағы"}
goals 2–3; points 3–5, слайдқа сыятындай қысқа; terms 6. ${RULE}`],
  [['tasks', 'questions'], l => about(l) + `Осы сабақтың тапсырмалары мен тестін құрастыр. ТЕК JSON қайтар:
{"tasks":[{"level":"A","text":"толық тапсырма","answer":"толық жауап не шешуі","steps":["дескриптор"]}],"questions":[{"q":"сұрақ","why":"дұрыс жауап қалай шығады, қысқа","options":["нұсқа","нұсқа","нұсқа","нұсқа"],"answer":0}]}
tasks дәл 3, деңгейі A, B, C, әрқайсында 2–3 дескриптор; questions дәл 8, 4 әртүрлі нұсқа, біреуі ғана дұрыс, дұрыс жауаптың орны әртүрлі. ${RULE}`],
];
const part = (raw, keys) => Object.fromEntries(keys.map(k => [k, raw?.[k]]));
/** Writes both halves and joins them. Each half is checked (and asked again) by itself, next to a lesson known to be whole. */
async function writeCore(env, l) {
  const deadline = Date.now() + 54_000, full = SAMPLES['8-13-30'];
  const ask = ([keys, prompt]) => structured(env, prompt(l), raw => { const own = part(raw, keys); normalizeCore({ ...full, ...own }); return own }, deadline);
  // The first half is shown to the teacher word by word; the second one is written quietly beside it.
  const [a, b] = await Promise.all([ask(HALVES[0]), listen(() => {}, () => ask(HALVES[1]))]);
  return { data: normalizeCore({ ...a.data, ...b.data }), model: a.model };
}

const examKind = l => l.grade >= 5 ? (l.kind === 'b' ? 'БЖБ' : 'ТЖБ') : 'Аралық бағалау';
/** Which tests a course has at all: practical subjects and the youngest get none. */
const noExam = l => !hasTests(SUBJECTS.indexOf(l.subject)) || (l.kind === 't' && !hasTerm(SUBJECTS.indexOf(l.subject))) || (l.grade < 5 && l.kind === 'b') ? 'Бұл пәннен мұндай жиынтық жұмыс өткізілмейді.' : assessmentError(examKind(l), l.grade);
const view = (l, row, extra = {}) => ({ lesson: { ...l, exam: l.kind ? examKind(l) : '' }, content: row && !l.kind ? JSON.parse(row.content) : null, ...extra });

/** The stored lesson, unless the plan has since put another topic under this id. */
const kept = async (db, l) => { const r = await db.first('SELECT content,topic FROM lessons WHERE id=?', l.id); return r?.topic === l.topic ? r : null };

/** Open to everyone: the lessons with all their files. Only the video belongs to the subscription. */
export async function lessonsOpen({ db, method, path, q, user }) {
  const at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'lessons')) {
    const grade = Number(q('grade'));
    return ok({ ready: (await db.all('SELECT id,topic FROM lessons WHERE grade=?', grade)).filter(r => find(BOOK, r.id)?.topic === r.topic).map(r => r.id), until: user ? (await openGrades(db, user.id))[grade] || 0 : 0 });
  }
  if (at('GET', 'lesson')) {
    const l = find(BOOK, q('id'));
    if (!l) return fail('Мұндай сабақ жоқ.', 404);
    if (SAMPLES[l.id]) return ok({ ...view(l, null), content: SAMPLES[l.id], free: true, film: true });
    // The full lesson is for signed-in teachers; a stranger sees only the title, not the text, tasks or test answers.
    return ok(view(l, user ? await kept(db, l) : null, { film: Boolean(user && await mayOpen(db, user, l.grade)) }));
  }
  return null;
}
/** Writing a lesson, telling about a mistake, and the board with the phone in the teacher's hand. */
export async function lessonsTeacher({ env, db, method, path, body, q, user, allow, ai }) {
  const at = (m, p) => method === m && path === '/api/' + p, admin = user.role === 'admin';
  if (at('POST', 'lesson')) {
    const l = find(BOOK, body.id);
    if (!l) return fail('Мұндай сабақ жоқ.', 404);
    if (SAMPLES[l.id]) return ok({ ...view(l, null), content: SAMPLES[l.id], free: true, film: true });
    const none = l.kind && noExam(l); if (none) return fail(none);
    // Tests are put together in the browser from hand-written tasks (shared/exam.js): the AI writes lessons only.
    if (l.kind) return ok(view(l, null));
    const film = await mayOpen(db, user, l.grade), old = await kept(db, l);
    if (old && !(admin && body.again)) return ok(view(l, old, { film }));
    if (!aiReady(env)) return fail('Бұл сабақ әлі дайындалмаған, ал ЖИ кілті қосылмаған. Әкімшіге хабарласыңыз.', 503);
    // A lesson that is already written costs nothing; writing a new one is a use of the AI.
    const no = admin ? (await allow('lesson:' + user.id, 600, 3_600_000) ? null : 'Сағатына 600 сабақ шегіне жеттіңіз.') : await ai.take(); if (no) return fail(no, 429);
    try {
      const a = await writeCore(env, l);
      // Two teachers may ask at the same moment; the first answer stays.
      await db.run(`INSERT INTO lessons(id,grade,topic,content,model,created) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET topic=excluded.topic,content=excluded.content,model=excluded.model,created=excluded.created${admin && body.again ? '' : ' WHERE lessons.topic<>excluded.topic'}`, l.id, l.grade, l.topic, JSON.stringify(a.data), a.model || '', Date.now());
      // The stars were given to the old text.
      if (admin && body.again) await db.run("DELETE FROM ratings WHERE kind='ailesson' AND ref=?", l.id);
      return ok(view(l, await db.first('SELECT content FROM lessons WHERE id=?', l.id), { fresh: true, film }));
    } catch (e) { await ai.back(); if (e instanceof AIError) return fail(e.message, e.status); throw e }
  }
  if (at('POST', 'lesson-note')) {
    const text = cut(body.text, 500), l = find(BOOK, body.id);
    if (!l || text.length < 3) return fail('Қатені қысқаша жазыңыз.');
    if (!await allow('note:' + user.id, 20, 3_600_000)) return fail('Тым көп хабарлама. Кейінірек қайталаңыз.', 429);
    await db.run('INSERT INTO lesson_notes(id,lesson,user_id,text,created) VALUES(?,?,?,?,?)', crypto.randomUUID(), l.id, user.id, text, Date.now());
    return ok({ ok: true });
  }
  if (at('GET', 'lesson-notes') && admin) return ok({ notes: (await db.all('SELECT n.id,n.lesson,n.text,n.created,u.name FROM lesson_notes n JOIN users u ON u.id=n.user_id WHERE n.done=0 ORDER BY n.created DESC LIMIT 100')).map(n => { const l = find(BOOK, n.lesson); return { ...n, topic: l?.topic || '', place: l ? `${l.grade}-сынып, ${l.course}` : '' } }) });
  if (at('POST', 'lesson-notes') && admin) { await db.run('UPDATE lesson_notes SET done=1 WHERE id=?', cut(body.id, 60)); return ok({ ok: true }) }

  if (at('POST', 'board')) {
    const token = crypto.randomUUID(), total = Math.min(100, Math.max(1, Number(body.total) || 1));
    await db.run("INSERT INTO boards(token,owner,step,total,created) VALUES(?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET token=excluded.token,step=excluded.step,total=excluded.total,open=0,say='{}',phone=0,created=excluded.created", token, user.id, Math.max(0, Number(body.step) || 0), total, Date.now());
    return ok({ token });
  }
  if (at('PATCH', 'board')) {
    // The board tells the phone what it shows; `moved` is set when the slide was turned at the board itself.
    const say = JSON.stringify({ title: cut(body.title, 200), next: cut(body.next, 200), note: String(body.note || '').trim().slice(0, 900), stage: cut(body.stage, 80) });
    await db.run(`UPDATE boards SET say=?${body.moved ? ',step=?,open=?' : ''} WHERE token=? AND owner=?`, say, ...(body.moved ? [Math.max(0, Number(body.step) || 0), body.open ? 1 : 0] : []), cut(body.token, 60), user.id);
    return ok({ ok: true });
  }
  if (at('GET', 'board')) {
    const b = await db.first('SELECT step,open,phone FROM boards WHERE token=? AND owner=?', q('t'), user.id);
    return b ? ok({ step: b.step, open: b.open, phone: Date.now() - b.phone < 15_000 }) : fail('Тақта басқа жерде ашылды.', 404);
  }
  return null;
}
/** The phone as a remote control. The secret link is enough; nobody types a password in class. */
export async function remote({ db, method, path, body, q }) {
  if (path !== '/api/pult' || !['GET', 'POST'].includes(method)) return null;
  const token = cut(method === 'GET' ? q('t') : body.t, 60), now = Date.now();
  if (method === 'POST') {
    if (body.open !== undefined) await db.run('UPDATE boards SET open=?,phone=? WHERE token=?', body.open ? 1 : 0, now, token);
    else await db.run('UPDATE boards SET step=MAX(0,MIN(total-1,step+?)),open=0,phone=? WHERE token=?', body.move < 0 ? -1 : 1, now, token);
  } else await db.run('UPDATE boards SET phone=? WHERE token=?', now, token);
  const b = await db.first('SELECT step,total,open,say FROM boards WHERE token=? AND created>?', token, now - 43_200_000);
  return b ? ok({ ...b, say: JSON.parse(b.say) }) : fail('Сілтеме ескірген. Тақтадағы жаңа QR кодты сканерлеңіз.', 404);
}
