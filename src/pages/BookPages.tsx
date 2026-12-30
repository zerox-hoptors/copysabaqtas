import { useState } from 'react';
import { Camera, X } from 'lucide-react';
import { shrink, useApp } from '../api';

/** Photos of a textbook, made smaller on the phone before they are sent. */
export function BookPages({ photos, set, max, side = 1500 }: { photos: string[]; set: (p: string[]) => void; max: number; side?: number }) {
  const { toast } = useApp(), [busy, setBusy] = useState(false);
  const add = async (list: FileList | null) => { if (!list) return; const all = [...list]; setBusy(true); const out = [...photos]; for (const x of all.slice(0, max - photos.length)) try { out.push(await shrink(x, side, .74)) } catch (e) { toast((e as Error).message, true) } set(out); setBusy(false) };
  return <div className="shotsin">{photos.map((p, i) => <figure key={p.slice(-40)}><img src={p} alt={`${i + 1}-бет`} /><button type="button" className="icon" aria-label={`${i + 1}-суретті алып тастау`} onClick={() => set(photos.filter((_, k) => k !== i))}><X size={18} /></button></figure>)}{photos.length < max && <label className="btn upload"><Camera size={20} />{photos.length ? 'Тағы бет қосу' : 'Кітап бетін түсіру'}<input type="file" accept="image/*" multiple disabled={busy} onChange={e => { void add(e.target.files); e.target.value = '' }} /></label>}<p>{`${max} бетке дейін.`} Сурет ЖИ қызметіне (Google) жіберіледі, біздің сайтта сақталмайды.</p></div>;
}
