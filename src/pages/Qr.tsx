import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, Maximize } from 'lucide-react';
import { useApp } from '../api';
import { save } from '../export';
import { Field, Note } from '../ui';

const COLORS = [['#17233b', 'Қара'], ['#2a49b5', 'Көгілдір'], ['#b3261e', 'Қызыл'], ['#0f4c8a', 'Көк'], ['#1f6b32', 'Жасыл']];
/** Phones open a link only when it has https://, so a bare address like youtube.com gets one. */
export const toLink = (s: string) => { const t = s.trim(); return /^[^\s/:@]+\.[^\s/:@.]{2,}(:\d+)?([/?#]\S*)?$/u.test(t) ? 'https://' + t : t };

export function QrPage() {
  const { toast } = useApp(), [text, setText] = useState(''), [name, setName] = useState(''), [color, setColor] = useState(COLORS[0][0]), [src, setSrc] = useState(''), [bad, setBad] = useState(false), board = useRef<HTMLDialogElement>(null), value = toLink(text), link = /^https?:\/\//i.test(value);
  useEffect(() => {
    let on = true; setBad(false);
    if (!value) { setSrc(''); return }
    (async () => {
      const code = document.createElement('canvas');
      await QRCode.toCanvas(code, value, { width: 1000, margin: 3, color: { dark: color } });
      const c = document.createElement('canvas'), x = c.getContext('2d')!, title = name.trim();
      let size = 64; const font = () => `700 ${size}px "Montserrat Variable",Arial,sans-serif`;
      if (title) { x.font = font(); size = Math.max(22, Math.min(64, Math.floor(64 * 900 / x.measureText(title).width))) }
      c.width = code.width; c.height = code.height + (title ? 110 : 0);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(code, 0, 0);
      if (title) { x.fillStyle = color; x.font = font(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(title, c.width / 2, code.height + 25, c.width - 80) }
      if (on) setSrc(c.toDataURL('image/png'));
    })().catch(() => { if (on) { setSrc(''); setBad(true) } });
    return () => { on = false };
  }, [value, name, color]);
  const blob = () => fetch(src).then(r => r.blob());
  const copy = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); toast('QR суреті көшірілді. Word не WhatsApp-қа қойыңыз.') } catch { toast('Бұл браузер суретті көшіре алмайды. PNG қылып жүктеңіз.', true) } };
  return <><h1>QR код жасау</h1><p className="sub">Сілтемені қойыңыз, QR код бірден шығады. Оқушы телефон камерасын бағыттаса, сол бет ашылады.</p>
    <div className="qrpage"><div><Field label="Сілтеме не мәтін"><textarea autoFocus rows={3} maxLength={1000} value={text} placeholder="https://" onChange={e => setText(e.target.value)} /></Field>
      <Field label="Астындағы жазуы" hint="Міндетті емес. Мысалы: 5-сынып, үй жұмысы"><input maxLength={60} value={name} onChange={e => setName(e.target.value)} /></Field>
      <fieldset><legend>Түсі</legend><div className="row">{COLORS.map(([c, n]) => <button type="button" key={c} className="chip" aria-pressed={c === color} onClick={() => setColor(c)}><i style={{ background: c }} />{n}</button>)}</div></fieldset>
      {bad && <Note bad>Мәтін тым ұзын, QR кодқа сыймайды. Қысқартып көріңіз.</Note>}</div>
      <div className="qrout">{src ? <><img src={src} alt={'QR код: ' + value} /><p>{link ? <a href={value} target="_blank" rel="noreferrer">{value}</a> : value}</p><div className="row"><button className="btn" onClick={async () => save(await blob(), `QR ${name.trim().replace(/[\\/:*?"<>|]+/g, ' ')}`.trim() + '.png')}><Download size={18} />PNG жүктеу</button><button className="btn plain" onClick={() => board.current?.showModal()}><Maximize size={18} />Тақтаға үлкейту</button><button className="btn plain" onClick={copy}><Copy size={18} />Көшіру</button></div></> : <p className="empty">QR код осы жерде шығады</p>}</div></div>
    <dialog ref={board} className="qrboard" onClick={() => board.current?.close()}><img src={src || undefined} alt={'QR код: ' + value} /><button className="btn plain">Жабу</button></dialog></>;
}
