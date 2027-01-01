// The address for AI agents, /api/mcp (Model Context Protocol over HTTP). No account, no database, nothing is written: agents find lessons and read ready plans.
import { createMcpHandler, fromJsonSchema, McpServer } from '@modelcontextprotocol/server';
import { TOOLS } from '../shared/agent.js';
import { ABOUT } from '../shared/about.js';
import { find, lessonsOf, SUBJECTS, testsOf } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';
import { written } from '../shared/deck/index.js';
import { handOf, qmj } from '../shared/qmj/index.js';
import { planText } from '../shared/qmj/plan.js';
import { wordsOf } from './ru.js';

const low = s => s.toLowerCase().replace(/ё/g, 'е'), MOST = 20;
const words = s => low(s).split(/[^\p{L}\p{N}.]+/u).map(w => w.replace(/^\.+|\.+$/g, '')).filter(w => w.length > 1);
/** Endings change in both languages, so a long word is looked for by its beginning. */
const stem = w => /\d/.test(w) || w.length < 6 ? w : w.slice(0, Math.max(5, Math.ceil(w.length * .7)));
const rows = {};
/** All lessons of a grade with the text they are looked for in. */
function lessons(grade) {
  return rows[grade] ??= BOOK[grade].flatMap(c => lessonsOf(grade, c).flatMap(u => u.lessons.map(l => {
    const t = wordsOf(grade), ru = { topic: t(l.topic), section: t(u.name), course: t(c.name || SUBJECTS[c.s]), goals: l.goals.split('\n').map(x => t(x)).join('\n') };
    return { id: l.id, grade, s: c.s, term: u.term, kk: { topic: l.topic, section: u.name, course: c.name || SUBJECTS[c.s], goals: l.goals }, ru, name: low(l.topic + ' ' + ru.topic), rest: low([u.name, ru.section, l.goals, ru.goals].join(' ')) };
  })));
}
const link = (site, lang, path) => `${site}/${lang === 'ru' ? '?lang=ru' : ''}#/${path}`;
const RUN = {
  list_subjects({ grade, language: lang = 'kk' }, site) {
    const t = lang === 'ru' ? wordsOf(grade) : s => s;
    return { grade, subjects: BOOK[grade].map(c => ({ subject: t(c.name || SUBJECTS[c.s]), lessonPlans: lessonsOf(grade, c).reduce((n, u) => n + u.lessons.length, 0), sectionTests: testsOf(grade, c).length, url: link(site, lang, `lessons/${grade}/${c.s}`) })) };
  },
  find_lessons({ query, grade, subject, language: lang = 'kk' }, site) {
    const need = [...new Set(words(query).map(stem))].slice(0, 12); if (!need.length) throw Error('The query has no words to look for.');
    const s = subject ? low(subject.trim()) : '', found = [];
    for (const g of grade ? [grade] : Object.keys(BOOK).map(Number)) for (const l of lessons(g)) {
      if (s && ![SUBJECTS[l.s], l.kk.course, l.ru.course].some(x => low(x) === s)) continue;
      // Every word must be there; a word in the topic itself weighs more.
      let score = 0; for (const w of need) { const n = l.name.includes(w) ? 3 : l.rest.includes(w) ? 1 : 0; if (!n) { score = 0; break } score += n }
      if (score) found.push([score, l]);
    }
    found.sort((a, b) => b[0] - a[0]);
    return { total: found.length, lessons: found.slice(0, MOST).map(([, l]) => ({ id: l.id, grade: l.grade, term: l.term, subject: l[lang].course, section: l[lang].section, topic: l[lang].topic, objectives: l[lang].goals, url: link(site, lang, 'lesson/' + l.id) })) };
  },
  async get_lesson_plan({ id, language: lang = 'kk' }, site) {
    const l = find(BOOK, id); if (!l || l.kind) throw Error('There is no such lesson. Take the id from find_lessons.');
    return `${planText(qmj(l, await written(id), await handOf(id)))}\n\n---\nWord, презентация, жұмыс парағы: ${link(site, lang, 'lesson/' + id)}`;
  },
};
const handler = createMcpHandler(({ requestInfo }) => {
  const site = new URL(requestInfo.url).origin, server = new McpServer({ name: 'sabaq-time', title: 'Sabaq-time', version: '1.0.0' }, { instructions: `${ABOUT} Use find_lessons first, then get_lesson_plan, and always give the teacher the link.` });
  for (const { name, inputSchema, ...about } of TOOLS) server.registerTool(name, { ...about, inputSchema: fromJsonSchema(inputSchema), annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }, async args => {
    try { const x = await RUN[name](args, site); return { content: [{ type: 'text', text: typeof x === 'string' ? x : JSON.stringify(x) }] } }
    catch (e) { return { isError: true, content: [{ type: 'text', text: e.message }] } }
  });
  return server;
}, { responseMode: 'json', onerror: e => console.warn('MCP:', e.message) });

const OPEN = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name' };
/** Answers one request of an agent. Nothing here belongs to a user, so any site may ask. */
export async function mcp(req) {
  const say = (status, code, message, id = null) => Response.json({ jsonrpc: '2.0', id, error: { code, message } }, { status, headers: { ...OPEN, Allow: 'POST, OPTIONS' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: OPEN });
  if (req.method !== 'POST') return say(405, -32000, 'Send MCP messages with POST.');
  const raw = await req.text(); if (raw.length > 100_000) return say(413, -32600, 'The message is too long.');
  // Nothing on the site changes between two requests, so there is nothing to listen to; an open stream would only hold the server.
  let one; try { one = JSON.parse(raw) } catch { return say(400, -32700, 'This is not JSON.') }
  if (Array.isArray(one)) return say(400, -32600, 'Send one message at a time.');
  if (/^(subscriptions\/listen|events\/)/.test(one?.method)) return say(404, -32601, 'Method not found', one.id ?? null);
  const res = await handler.fetch(new Request(req.url, { method: 'POST', headers: req.headers, body: raw })), headers = new Headers(res.headers);
  for (const [k, v] of Object.entries({ ...OPEN, 'Cache-Control': 'no-store' })) headers.set(k, v);
  return new Response(res.body, { status: res.status, headers });
}
