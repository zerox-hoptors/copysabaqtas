// Bridges Node/Vercel requests to the fetch-style API in app.js.
import { api } from './app.js';

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body);
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 4_000_000) throw Object.assign(new Error('Файл тым үлкен'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export async function handle(req, res, env, db) {
  let response;
  try {
    const proto = String(req.headers['x-forwarded-proto'] || (env.VERCEL ? 'https' : 'http')).split(',')[0];
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v) headers.set(k, Array.isArray(v) ? v.join(',') : v);
    const method = req.method || 'GET';
    const body = method === 'GET' || method === 'HEAD' ? undefined : await readBody(req);
    response = await api(new Request(`${proto}://${req.headers.host}${req.url}`, { method, headers, body }), env, db);
  } catch (e) {
    console.error('API error:', e?.stack || e);
    const taken = /UNIQUE/.test(e?.message || '');
    response = Response.json({ error: taken ? 'Бұл email бұрыннан тіркелген.' : e?.status === 413 ? 'Файл тым үлкен.' : 'Сервер қатесі. Қайталап көріңіз.' }, { status: taken ? 409 : e?.status || 500 });
  }
  res.statusCode = response.status;
  for (const [k, v] of response.headers) if (k !== 'set-cookie') res.setHeader(k, v);
  // An answer may carry two cookies, and setHeader would keep only the last one.
  const cookies = response.headers.getSetCookie(); if (cookies.length) res.setHeader('Set-Cookie', cookies);
  if (!/ndjson/.test(response.headers.get('content-type') || '')) return void res.end(Buffer.from(await response.arrayBuffer()));
  // Words from the AI go out as they come. When the page is closed, the reading stops too.
  try { for await (const b of response.body) { if (res.destroyed) break; res.write(b) } } catch (e) { console.warn('Stream stopped', e?.message) }
  res.end();
}
