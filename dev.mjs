// Local server: Vite for the frontend and the same API with a SQLite file.
import http from 'node:http';
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { openDb } from './server/db.js';
import { handle } from './server/node.js';

if (fs.existsSync('.env')) process.loadEnvFile('.env');
fs.mkdirSync('work', { recursive: true });
const db = await openDb(process.env.TURSO_DATABASE_URL || 'file:work/dev.sqlite', process.env.TURSO_AUTH_TOKEN || undefined);
const server = http.createServer();
const vite = await createServer({ server: { middlewareMode: true, hmr: { server }, watch: { ignored: ['**/work/**'] } } });
// The downloadable HTML game is built once, on the first request.
let offline;
const page = async res => { offline ??= promisify(execFile)(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--config', 'vite.offline.mjs', '--outDir', 'work/offline'], { env: { ...process.env, NODE_ENV: 'production' } }); await offline; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(fs.readFileSync('work/offline/offline.html')) };
server.on('request', (req, res) => req.url === '/offline.html' ? page(res) : req.url.startsWith('/api/') ? handle(req, res, process.env, db) : vite.middlewares(req, res));
const port = Number(process.env.PORT) || 5173;
server.listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
