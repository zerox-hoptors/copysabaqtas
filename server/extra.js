// The paid sections besides lessons: the 3D laboratory, the ҰБТ trial and olympiad training.
import { AIError, aiReady, base, structured } from './ai.js';
import { cut, fail, ok } from './live.js';
import { mayOpen, openGrades } from './pay.js';
import { settings } from './desk.js';
import { GRADES } from '../shared/price.js';
import { normalizeTest } from '../shared/docs.js';
import { FULL } from '../shared/lab/full.js';
import { labOf } from '../shared/lab/list.js';
import { olympSet } from '../shared/olymp.js';
import { checkPart, GRADES_UBT, setOf } from '../shared/ubt.js';

const KIND = {
  one: '12 тапсырма, бәрі "one": 4 нұсқа, 1 дұрыс жауап, text = 0. texts бос тізім.',
  text: '2 мәтін (әрқайсысы 150–220 сөз, біреуі ғылыми-көпшілік, біреуі көркем не публицистикалық; мәтіндерді өзің жаз) және әр мәтінге 6 тапсырмадан, барлығы 12. Бәрі "one": 4 нұсқа, 1 дұрыс жауап, жауабы тек мәтіннен табылады.',
  half: 'Алдымен мәтінсіз 6 тапсырма (text = 0), сосын бір ортақ мәнмәтінге (жағдаят, дерек не кесте мәтін түрінде) негізделген 6 тапсырма (text = 1). Бәрі "one": 4 нұсқа, 1 дұрыс жауап.',
  mix: '6 тапсырма "match" (left — дәл 2 ұғым, options — дәл 4 нұсқа, answers — 2 индекс) және 6 тапсырма "many" (дәл 6 нұсқа, 2 не 3 дұрыс жауап). text = 0, texts бос тізім.',
};
const prompt = x => base({ language: 'kk', subject: x.name, grade: 11, topic: `ҰБТ-ға дайындық, ${x.v}-нұсқа` }) + `
ҰБТ сынақ нұсқасының бір бөлігін құрастыр. ${KIND[x.part]}
Тапсырмалар ${x.s === 'ml' ? 'логика, пайыз, пропорция, диаграмма деректері (сөзбен берілген), ықтималдық пен комбинаторикадан' : 'мектеп бағдарламасының әр бөлімінен (5–11-сынып)'} болсын; бұл ${x.v}-нұсқаның ${x.p + 1}-бөлігі, сондықтан ең көп тараған сұрақтарды қайталамай, басқа тақырыптарды да қамты. Қиындығы: үштен бірі жеңіл, жартысы орташа, қалғаны күрделі.${x.s === 'eng' ? ' Сұрақ пен нұсқалар ағылшын тілінде болсын.' : ''}
Нұсқаларға A), B) деген әріп жазба. Әр есепті шығарып, дұрыс жауабын екі рет тексер; даулы не күмәнді сұрақ берме. ТЕК JSON қайтар:
{"texts":[{"title":"атауы","text":"толық мәтіні"}],"questions":[{"text":0,"type":"one","q":"сұрақ","options":["нұсқа"],"answers":[0],"left":[],"why":"қысқа түсіндірме"}]}
answers — дұрыс нұсқалардың индексі (0-ден бастап); match-та left ретімен. Дұрыс жауаптың орны әртүрлі болсын. «|» таңбасын және Markdown қолданба.`;
const olympiad = x => base({ language: 'kk', subject: x.name, grade: x.grade, topic: `Пән олимпиадасына дайындық, ${x.v}-жинақ` }) + `
${x.grade}-сынып оқушысына мектепішілік және аудандық олимпиада деңгейінде 12 тапсырма құрастыр: алғашқы 4-еуі жеңіл, 4-еуі орташа, соңғы 4-еуі қиын. Жаттанды сұрақ емес, ой қозғайтын стандарт емес тапсырма болсын. Бұл ${x.v}-жинақ, басқа жинақтарды қайталамайтын тақырыптар мен сандар ал.
Бәрі "one": 4 нұсқа, 1 дұрыс жауап. why ішінде шешу жолын 1–3 сөйлеммен көрсет. Әр есепті екі рет шығарып тексер; даулы сұрақ берме. Нұсқаларға A), B) деген әріп жазба. ТЕК JSON қайтар:
{"texts":[],"questions":[{"text":0,"type":"one","q":"сұрақ","options":["нұсқа"],"answers":[0],"left":[],"why":"шешу жолы"}]}
answers — дұрыс нұсқаның индексі (0-ден бастап), орны әртүрлі болсын. «|» таңбасын және Markdown қолданба.`;
const normal = part => raw => checkPart(normalizeTest(raw, 12), part);
export const ubtOpen = async (db, user) => user.role === 'admin' || (await Promise.all(GRADES_UBT.map(g => mayOpen(db, user, g)))).some(Boolean);

/** Visitors may do the free experiments; the rest needs the grade. */
export async function extraOpen({ db, method, path, q, user }) {
  if (method !== 'GET') return null;
  if (path === '/api/lab') {
    if (!user) return fail('Алдымен аккаунтқа кіріңіз.', 401);
    const lab = labOf(q('id')); if (!lab) return fail('Мұндай тәжірибе жоқ.', 404);
    return ok(lab.free || await mayOpen(db, user, lab.grade) ? { lab, full: FULL[lab.id] } : { lab, locked: true });
  }
  if (path === '/api/mine') return ok({ grades: user && (await settings(db)).free ? GRADES : user ? Object.keys(await openGrades(db, user.id)).map(Number) : [], admin: user?.role === 'admin' });
  return null;
}
export async function extraUser({ env, db, method, path, body, q, user, allow }) {
  const at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'ubt')) return ok({ open: await ubtOpen(db, user), ready: (await db.all('SELECT id FROM ubt')).map(r => r.id), results: await db.all('SELECT id,name,pair,variant,score,total,detail,created FROM ubt_results WHERE user_id=? ORDER BY created DESC LIMIT 60', user.id) });
  if (at('POST', 'ubt')) {
    const o = olympSet(body.id), x = o || setOf(body.id); if (!x) return fail('Мұндай нұсқа жоқ.', 404);
    if (o ? !await mayOpen(db, user, o.grade) : !await ubtOpen(db, user)) return fail(o ? `Бұл жинақ ${o.grade}-сынып жазылымымен ашылады.` : 'ҰБТ бөлімі 10 не 11-сынып жазылымымен ашылады.', 402);
    const old = await db.first('SELECT content FROM ubt WHERE id=?', x.id), again = user.role === 'admin' && body.again;
    if (old && !again) return ok({ paper: JSON.parse(old.content) });
    if (!aiReady(env)) return fail('Бұл бөлік әлі дайындалмаған, ал ЖИ кілті қосылмаған. Әкімшіге хабарласыңыз.', 503);
    if (!await allow('ubt:' + user.id, user.role === 'admin' ? 600 : 80, 3_600_000)) return fail('Сағаттық шекке жеттіңіз. Кейінірек қайталаңыз.', 429);
    try {
      const a = await structured(env, (o ? olympiad : prompt)(x), normal(x.part), Date.now() + 54_000, { deep: true });
      await db.run(`INSERT INTO ubt(id,content,created) VALUES(?,?,?) ON CONFLICT(id) DO ${again ? 'UPDATE SET content=excluded.content,created=excluded.created' : 'NOTHING'}`, x.id, JSON.stringify(a.data), Date.now());
      return ok({ paper: JSON.parse((await db.first('SELECT content FROM ubt WHERE id=?', x.id)).content) });
    } catch (e) { if (e instanceof AIError) return fail(e.message, e.status); throw e }
  }
  if (at('POST', 'ubt-result')) {
    const n = (v, k) => Math.min(k, Math.max(0, Math.round(Number(v)) || 0)), detail = (Array.isArray(body.detail) ? body.detail : []).slice(0, 5).map(d => [cut(d?.[0], 60), n(d?.[1], 50), n(d?.[2], 50)]);
    if (!detail.length) return fail('Нәтиже бос.');
    if (!await allow('ubtr:' + user.id, 60, 3_600_000)) return fail('Тым көп нәтиже. Кейінірек қайталаңыз.', 429);
    await db.run('INSERT INTO ubt_results(id,user_id,name,pair,variant,score,total,detail,created) VALUES(?,?,?,?,?,?,?,?,?)', crypto.randomUUID(), user.id, cut(body.name, 100) || user.name, cut(body.pair, 80), n(body.variant, 9), detail.reduce((a, d) => a + d[1], 0), detail.reduce((a, d) => a + d[2], 0), JSON.stringify(detail), Date.now());
    return ok({ ok: true });
  }
  if (at('DELETE', 'ubt-result')) { await db.run('DELETE FROM ubt_results WHERE id=? AND user_id=?', cut(body.id, 60), user.id); return ok({ ok: true }) }
  return null;
}
