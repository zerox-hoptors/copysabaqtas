import { useEffect, useState } from 'react';
import { native } from './Social';

const file = (v: number) => `https://github.com/zerox-hoptors/copysabaqtas/releases/download/app-v${v}/sabaq-time.apk`;
/** The newest app that can be downloaded now. The build server writes the number after the file is in its place. */
function useVersion() {
  const [v, setV] = useState(0);
  useEffect(() => { let on = true; fetch('/app.json', { cache: 'no-cache' }).then(r => r.json()).then(x => { if (on && Number.isInteger(x?.version)) setV(x.version) }).catch(() => {}); return () => { on = false } }, []);
  return v;
}
/** Apps from the third one on say their number; the older ones say nothing. */
const mine = Number(/SabaqTimeApp\/(\d+)/.exec(navigator.userAgent)?.[1]) || 0, apple = /iPhone|iPad|iPod/.test(navigator.userAgent);
/** Where to take the app, for a visitor of the site. */
export function GetApp({ plain }: { plain?: boolean }) {
  const v = useVersion(); if (native || apple || !v) return null;
  const words = <><h2>Android қосымшасы</h2><p>Sabaq-time телефоныңызда бір басумен ашылады. Аккаунтыңыз сайтпен ортақ.</p><p><a className="btn" href={file(v)}>Қосымшаны жүктеу</a></p><p className="sub">Жүктелген файлды ашып, орнатыңыз. Телефон сұраса, браузерге қолданба орнатуға рұқсат беріңіз.</p></>;
  return plain ? <section className="getapp">{words}</section> : <section className="band getapp">{words}</section>;
}
/** Tells the owner of an old app that a new one is out. */
export function NewApp() {
  const v = useVersion(), [off, setOff] = useState(() => localStorage.getItem('app-later') || '');
  if (!native || v < 3 || mine >= v || off === String(v)) return null;
  return <div className="toapp" role="region" aria-label="Қосымша"><img src="/icon.svg?v=3" alt="" width="36" height="36" /><span>Қосымшаның жаңа нұсқасы шықты.{!mine && ' Орнамай қойса, ескісін өшіріп, қайта орнатыңыз.'}</span><a className="btn" href={file(v)} target="_blank" rel="noopener noreferrer">Жаңарту</a><button type="button" className="btn plain" onClick={() => { localStorage.setItem('app-later', String(v)); setOff(String(v)) }}>Кейін</button></div>;
}
