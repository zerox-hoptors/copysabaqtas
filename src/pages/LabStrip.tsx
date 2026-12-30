// Four laboratories for the opening page.
import dna from '../assets/lab/dna.webp';
import heart from '../assets/lab/heart.webp';
import ohm from '../assets/lab/ohm.webp';
import seasons from '../assets/lab/seasons.webp';
import { LABS } from '../../shared/lab/list.js';

const PICS: Record<string, string> = { dna, heart, ohm, seasons }, SHOW = LABS.filter(l => l.id in PICS);
export const LabStrip = () => <ul className="labs strip">{SHOW.map(l => <li key={l.id}><a href={'#/lab/' + l.id}><img src={PICS[l.id]} alt="" width="640" height="400" loading="lazy" /><b>{l.name}</b><span>{l.ask}</span><small>{l.grade}-сынып, {l.subject}{l.free && <em>Тегін</em>}</small></a></li>)}</ul>;
