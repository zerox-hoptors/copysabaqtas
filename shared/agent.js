// What an AI agent may ask the site for. The same list serves the MCP address (server/mcp.js) and the browser (src/webmcp.ts).
// Everything is free and only read: an agent cannot sign in, change or pay for anything.
import { SUBJECTS } from './plan.js';

const grade = { type: 'integer', minimum: 1, maximum: 11, description: 'Grade (сынып, класс), 1-11.' };
const language = { type: 'string', enum: ['kk', 'ru'], description: 'Language of names and links: kk (Kazakh, default) or ru (Russian).' };
export const TOOLS = [
  { name: 'list_subjects', title: 'Сыныптың пәндері', description: 'Lists the subjects of a grade in Kazakhstani schools with the number of ready lesson plans (ҚМЖ, КСП) and section tests (БЖБ, СОР) on Sabaq-time, and a link to each subject.',
    inputSchema: { type: 'object', properties: { grade, language }, required: ['grade'], additionalProperties: false } },
  { name: 'find_lessons', title: 'Сабақ іздеу', description: 'Finds ready lessons of the official Kazakhstani curriculum by words of the topic, section or learning objective, or by an objective code such as 8.3.1.3. Kazakh and Russian words are both understood. Returns lesson ids for get_lesson_plan and links for the teacher.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', minLength: 2, maxLength: 120, description: 'Words of the topic, or an objective code.' }, grade, subject: { type: 'string', maxLength: 60, description: 'Kazakh name of a subject: ' + SUBJECTS.join(', ') }, language }, required: ['query'], additionalProperties: false } },
  { name: 'get_lesson_plan', title: 'Дайын ҚМЖ', description: 'Returns the full ready lesson plan (ҚМЖ, КСП) of one lesson as Markdown, in Kazakh, free. It is filled in from a template, so advise the teacher to read it through before the lesson. The page behind the link gives it as a Word file, together with slides and a worksheet.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', pattern: '^\\d{1,2}-\\d{1,2}-\\d{1,3}$', description: 'Lesson id from find_lessons, for example 8-13-1.' }, language }, required: ['id'], additionalProperties: false } },
];
