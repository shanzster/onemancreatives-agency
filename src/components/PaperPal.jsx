// The one man: a floating cut-paper head at the bottom-left of the desk. Click him and a paper sheet unfolds with the
// chat; he blinks, looks at the sheet, raises a brow while he thinks and moves his mouth while the answer streams in.
// He answers from a digest of the desk (lib/digest.js) through Gemini (lib/gemini.js).
import { useEffect, useRef, useState } from 'react';
import { Btn, Dymo, Tape, Star } from './Scrap';
import { deskDigest } from '../lib/digest';
import { ask, systemPrompt, hasKey } from '../lib/gemini';

const STARTERS = ['who still owes me?', "how's this month going?", "what's due today?", 'which client pays the most?', 'where did the money go this year?'];
const NUDGE_KEY = 'seans-desk-pal-nudged';

export default function PaperPal({ state, setView }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);           // { role: 'user' | 'bot', text, error? }
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);        // waiting for the first words
  const [talking, setTalking] = useState(false);  // words arriving
  const [mouth, setMouth] = useState(false);
  const [blink, setBlink] = useState(false);
  const [nudge, setNudge] = useState(() => !localStorage.getItem(NUDGE_KEY));
  const listRef = useRef(null), inputRef = useRef(null), abortRef = useRef(null);

  // life: a blink every few seconds, the mouth while talking
  useEffect(() => { let id; const loop = () => { id = setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 140); loop(); }, 2600 + Math.random() * 2600); }; loop(); return () => clearTimeout(id); }, []);
  useEffect(() => { if (!talking) { setMouth(false); return; } const id = setInterval(() => setMouth((m) => !m), 150); return () => clearInterval(id); }, [talking]);
  useEffect(() => { if (open) { setNudge(false); localStorage.setItem(NUDGE_KEY, '1'); setTimeout(() => inputRef.current?.focus(), 350); } }, [open]);
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [msgs, busy]);
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => { if (!nudge) return; const id = setTimeout(() => { setNudge(false); localStorage.setItem(NUDGE_KEY, '1'); }, 9000); return () => clearTimeout(id); }, [nudge]);   // the note falls off by itself

  const send = async (q) => {
    const text = (q ?? draft).trim(); if (!text || busy || talking) return;
    setDraft('');
    const history = [...msgs.filter((m) => !m.error), { role: 'user', text }];
    setMsgs([...history, { role: 'bot', text: '' }]);
    setBusy(true);
    const ctrl = new AbortController(); abortRef.current = ctrl;
    try {
      const system = systemPrompt(deskDigest(state));
      let first = true;
      for await (const sofar of ask(history, system, { signal: ctrl.signal })) {
        if (first) { first = false; setBusy(false); setTalking(true); }
        setMsgs([...history, { role: 'bot', text: sofar }]);
      }
    } catch (e) {
      if (e.name !== 'AbortError') setMsgs([...history, { role: 'bot', text: e.message, error: true }]);
    } finally { setBusy(false); setTalking(false); abortRef.current = null; }
  };

  const mood = busy ? 'thinking' : talking ? 'talking' : open ? 'listening' : 'idle';
  return (
    <div className={`pal ${open ? 'open' : ''} ${mood}`}>
      {open && (
        <div className="pal-panel paper rise">
          <Tape kind="check" x="50%" r={-3} w="84px" y="-12px" />
          <div className="row between pal-head-row">
            <div className="row" style={{ gap: 8 }}><Dymo colour="red" tilt={-1}>the one man</Dymo><span className="type faint" style={{ fontSize: '.62rem' }}>knows the desk · gemini</span></div>
            <button type="button" className="pal-fold type" onClick={() => setOpen(false)}>fold away</button>
          </div>
          <div className="pal-list" ref={listRef}>
            {msgs.length === 0 && (
              <div className="pal-empty">
                <div className="hand" style={{ fontSize: '1.2rem', lineHeight: 1.15 }}>hi. i'm the one man. i can read everything on the desk: the money, the clients, what's due. ask away.</div>
                <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>{STARTERS.map((s) => <Btn key={s} size="xs" onClick={() => send(s)}>{s}</Btn>)}</div>
                {!hasKey() && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)', marginTop: 10 }}>no gemini key on the desk yet: add VITE_GEMINI_API_KEY to .env.local and restart.</div>}
              </div>
            )}
            {msgs.map((m, i) => <Bubble key={i} m={m} last={i === msgs.length - 1} streaming={talking && i === msgs.length - 1} setView={(v) => { setView(v); }} />)}
            {busy && <div className="pal-msg bot thinking"><span className="hand" style={{ fontSize: '1.1rem' }}>hmm…</span><span className="dots"><i /><i /><i /></span></div>}
          </div>
          <form className="pal-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input ref={inputRef} className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="ask the one man…" disabled={busy} />
            {talking || busy ? <Btn size="sm" type="button" onClick={() => abortRef.current?.abort()}>shh</Btn> : <Btn size="sm" colour="red" type="submit" disabled={!draft.trim()}>ask</Btn>}
          </form>
        </div>
      )}
      {nudge && !open && (
        <div className="pal-nudge sticky butter" style={{ '--tilt': '-3deg' }}>
          <span className="hand">psst. ask me anything about the desk.</span>
          <button type="button" aria-label="dismiss" onClick={() => { setNudge(false); localStorage.setItem(NUDGE_KEY, '1'); }}>✕</button>
        </div>
      )}
      <button type="button" className="pal-head" onClick={() => setOpen((o) => !o)} aria-label={open ? 'fold the chat away' : 'ask the one man'} aria-expanded={open}>
        <Head blink={blink} mouth={mouth} mood={mood} />
        <span className="pal-shadow" aria-hidden="true" />
      </button>
    </div>
  );
}

/** a message: the user's on a butter sticky, his on an index card; [[open:view]] tags become little buttons */
function Bubble({ m, streaming, setView }) {
  if (m.role === 'user') return <div className="pal-msg user"><span className="sticky butter">{m.text}</span></div>;
  const parts = m.text.split(/\[\[open:([a-z]+)\]\]/g);
  return (
    <div className={`pal-msg bot ${m.error ? 'err' : ''}`}>
      <div className="index-card pal-card">
        {m.error && <Dymo colour="red" tilt={-1} style={{ marginBottom: 6 }}>oops</Dymo>}
        <div className="pal-text">
          {parts.map((p, i) => (i % 2 ? <Btn key={i} size="xs" colour="cobalt" onClick={() => setView(p)} style={{ margin: '2px 4px' }}>open {p} →</Btn> : <span key={i}>{p}</span>))}
          {streaming && <span className="caret">▍</span>}
        </div>
      </div>
    </div>
  );
}

/** the head: cut paper layers in SVG. mood: idle | listening | thinking | talking */
function Head({ blink, mouth, mood }) {
  const look = mood === 'thinking' ? 'translate(2 -3)' : mood === 'idle' ? '' : 'translate(3 1)';
  return (
    <svg className="pal-svg" viewBox="0 0 120 136" width="120" height="136" aria-hidden="true">
      <defs><filter id="pal-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" stitchTiles="stitch" result="n" /><feColorMatrix in="n" values="0 0 0 0 .3 0 0 0 0 .22 0 0 0 0 .14 0 0 0 .08 0" /><feComposite in2="SourceGraphic" operator="in" result="g" /><feBlend in="SourceGraphic" in2="g" mode="multiply" /></filter></defs>
      {/* turtleneck: the head is cut off at the neck */}
      <path d="M30 136 L34 104 Q60 96 86 104 L90 136 Z" fill="var(--red)" stroke="rgb(58 36 70 / .8)" strokeWidth="1.2" filter="url(#pal-grain)" />
      <path d="M36 112 Q60 104 84 112" fill="none" stroke="rgb(252 247 234 / .55)" strokeWidth="2" strokeLinecap="round" />
      <path d="M38 120 Q60 113 82 120 M40 127 Q60 120 80 127" fill="none" stroke="var(--red-deep)" strokeWidth="1.3" strokeLinecap="round" />
      <g transform="translate(78 118) rotate(12) scale(.11)"><Star size={100} /></g>
      {/* ears */}
      <circle cx="24" cy="66" r="7" fill="var(--cream)" stroke="rgb(58 36 70 / .8)" strokeWidth="1.2" />
      <circle cx="96" cy="66" r="7" fill="var(--cream)" stroke="rgb(58 36 70 / .8)" strokeWidth="1.2" />
      {/* the face */}
      <path d="M30 40 Q30 18 60 16 Q90 18 90 40 L92 78 Q92 104 60 106 Q28 104 28 78 Z" fill="var(--cream)" stroke="rgb(58 36 70 / .85)" strokeWidth="1.3" filter="url(#pal-grain)" />
      <path d="M33 44 Q34 24 58 20" fill="none" stroke="rgb(252 247 234 / .9)" strokeWidth="2" strokeLinecap="round" />
      {/* hair: an ink swoosh with a cream highlight, a tuft at the crown */}
      <path d="M26 46 Q24 14 58 12 Q72 4 82 16 Q96 20 94 48 Q86 30 70 32 Q58 24 48 34 Q36 30 26 46 Z" fill="var(--ink)" stroke="rgb(58 36 70 / .9)" strokeWidth="1.2" />
      <path d="M34 36 Q42 24 56 22" fill="none" stroke="rgb(252 247 234 / .35)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M70 10 Q78 2 84 8 Q80 10 76 16 Z" fill="var(--ink)" />
      {/* brows */}
      <g className="brows" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" fill="none">
        <path className="brow l" d="M36 46 Q44 42 52 45" />
        <path className="brow r" d="M68 45 Q76 42 84 46" />
      </g>
      {/* glasses: cobalt frames, vellum lenses */}
      <g fill="rgb(251 234 154 / .35)" stroke="var(--cobalt)" strokeWidth="3.6">
        <circle cx="45" cy="60" r="13" /><circle cx="75" cy="60" r="13" />
      </g>
      <path d="M58 60 L62 60" stroke="var(--cobalt)" strokeWidth="3" strokeLinecap="round" />
      <path d="M32 58 L27 56 M88 58 L93 56" stroke="var(--cobalt)" strokeWidth="2.6" strokeLinecap="round" />
      {/* eyes */}
      <g className={`eyes ${blink ? 'blink' : ''}`} transform={look} fill="var(--ink)">
        <circle cx="46" cy="61" r="3.6" /><circle cx="76" cy="61" r="3.6" />
        <circle cx="47.3" cy="59.6" r="1.1" fill="var(--core)" /><circle cx="77.3" cy="59.6" r="1.1" fill="var(--core)" />
      </g>
      {/* cheeks, nose */}
      <circle cx="38" cy="78" r="4.5" fill="var(--pink)" opacity=".55" /><circle cx="82" cy="78" r="4.5" fill="var(--pink)" opacity=".55" />
      <path d="M60 68 Q57 76 62 78" fill="none" stroke="var(--kraft-deep)" strokeWidth="2" strokeLinecap="round" />
      {/* mouth: a smile, or open while talking */}
      {mouth
        ? <ellipse cx="60" cy="89" rx="7" ry="5.5" fill="var(--red-deep)" stroke="rgb(58 36 70 / .7)" strokeWidth="1" />
        : <path d={mood === 'thinking' ? 'M52 90 Q60 88 68 91' : 'M50 86 Q60 96 70 86'} fill="none" stroke="var(--red)" strokeWidth="3" strokeLinecap="round" />}
    </svg>
  );
}
