import { placeOf } from '../shared/seen.js';

// Counts visitors without knowing them: the browser itself remembers what it has already reported, the server keeps sums only.
let on: boolean | null = null, waiting: string[] = [];
const day = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
const from = new URLSearchParams(location.search).get('from') || '', came = document.referrer;
// The word is read once, so a copied address does not carry it further.
if (from && location.protocol.startsWith('http')) { const u = new URL(location.href); u.searchParams.delete('from'); history.replaceState(history.state, '', u) }

function send(what: string[]) {
  const fresh = what.filter(w => localStorage.getItem('seen:' + w) !== (w === 'day' ? day() : '1')); if (!fresh.length) return;
  const keep = (w: string) => localStorage.setItem('seen:' + w, w === 'day' ? day() : '1'); fresh.forEach(keep);
  fetch('/api/seen', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ what: fresh.includes('new') ? [...fresh, 'from:' + placeOf(from, came, location.host)] : fresh }) })
    .then(r => { if (!r.ok) throw 0 }).catch(() => fresh.forEach(w => localStorage.removeItem('seen:' + w)));
}
/** Called when it is known who looks: the administrator and pupils in a game are not visitors. */
export function counting(yes: boolean) { on = yes; if (on) { send(['new', 'day', ...waiting]); } waiting = [] }
export function saw(step: 'lesson' | 'file' | 'form') { if (on) send([step]); else if (on === null) waiting.push(step) }
