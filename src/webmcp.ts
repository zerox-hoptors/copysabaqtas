// WebMCP: an AI agent inside the browser may use the site's own tools instead of guessing where to press.
// It is new and most browsers do not have it; where it is missing nothing is loaded. The questions go to /api/mcp, which needs no account and changes nothing.
type Tool = { name: string; title: string; description: string; inputSchema: object; annotations: { readOnlyHint: boolean }; execute: (input: Record<string, unknown>) => Promise<unknown> };
type Context = { registerTool: (tool: Tool) => unknown };

let n = 0;
async function ask(name: string, args: Record<string, unknown>) {
  const r = await fetch('/api/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++n, method: 'tools/call', params: { name, arguments: args } }) });
  const s = await r.text(), x = JSON.parse(/^data: (.*)$/m.exec(s)?.[1] ?? s); if (x.error) throw Error(x.error.message);
  const text: string = x.result.content[0].text; if (x.result.isError) throw Error(text); return text;
}
export async function startAgents() {
  const own = (document as { modelContext?: Context }).modelContext ?? (navigator as { modelContext?: Context }).modelContext; if (!own?.registerTool) return;
  const { TOOLS } = await import('../shared/agent.js');
  const open: Tool = { name: 'open_lesson', title: 'Сабақты ашу', description: 'Opens the page of a ready lesson in this tab: slides, lesson plan, worksheet and test.', annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: { id: { type: 'string', pattern: '^\\d{1,2}-\\d{1,2}-\\d{1,3}$', description: 'Lesson id from find_lessons, for example 8-13-1.' } }, required: ['id'], additionalProperties: false },
    execute: async ({ id }) => { if (!/^\d{1,2}-\d{1,2}-\d{1,3}$/.test(String(id))) throw Error('Take the id from find_lessons.'); location.hash = '#/lesson/' + id; return 'The lesson is open.' } };
  for (const t of [...TOOLS.map(t => ({ ...t, annotations: { readOnlyHint: true }, execute: (input: Record<string, unknown>) => ask(t.name, input) })), open]) try { await own.registerTool(t) } catch (e) { console.warn('WebMCP', e) }
}
