// The scrapbook kit. Every piece is paper: a fill, a lit sliver on its upper-left edges, a thin dark line inside the
// cut, a contact shadow and a cast shadow down-right. Text stays real DOM text.
import { useEffect, useId, useRef } from 'react';
import { rng, hash, tilt, COLOURS, PLATFORMS } from '../lib/util';

/* ---------- cut-paper SVG icons ---------- */
const PATHS = {
  star: 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.2 1.3-6.6L2.5 9.4l6.6-.8z',
  heart: 'M12 21s-7.5-4.6-9.3-9.6C1.4 7.6 4 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.2 0 5.8 3.1 4.5 6.9C19.5 16.4 12 21 12 21z',
  desk: 'M2 7h20v4H2zM4 11h3v9H4zM17 11h3v9h-3zM7 3h10v4H7z',
  folder: 'M2 5h7l2 2h11v13H2z',
  calendar: 'M3 5h18v16H3zM7 2h2v5H7zM15 2h2v5h-2z',
  board: 'M2 4h6v16H2zM9 4h6v10H9zM16 4h6v13h-6z',
  inbox: 'M3 4h18v10l-3 6H6l-3-6z',
  circle: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z',
  flag: 'M4 2h2v20H4zM6 3h14l-3 4 3 4H6z',
  cursor: 'M2 2l6 18 3-7 7-3z',
  burst: 'M12 1l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z',
  tag: 'M2 4h10l10 10-8 8L4 12z',
  clip: 'M7 3h10v18H7z',
  bell: 'M12 2a6 6 0 0 1 6 6v5l2 3H4l2-3V8a6 6 0 0 1 6-6zM10 19h4a2 2 0 0 1-4 0z',
  wallet: 'M2 6h17v3h3v7h-3v3H2zM16 11h3v3h-3z',
};
export function Cut({ icon, d = PATHS[icon], fill = 'var(--butter)', size = 22, lit = 1.4, line = 1.3, className = '', style, children }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <path d={d} fill={fill} />
      <path d={`M-60 -60H200V200H-60Z ${d}`} fill="var(--core)" fillRule="evenodd" opacity=".8" transform={`translate(${lit} ${lit})`} clipPath={`url(#${id})`} />
      <path d={d} fill="none" stroke="rgb(58 36 70 / .85)" strokeWidth={line * 2} strokeLinejoin="round" clipPath={`url(#${id})`} />
      {children}
    </svg>
  );
}
export const Star = ({ size = 22, fill = 'var(--butter)', className, style }) => <Cut icon="star" fill={fill} size={size} className={className} style={style} />;
export const Heart = ({ size = 22, fill = 'var(--red)', className, style }) => <Cut icon="heart" fill={fill} size={size} className={className} style={style} />;
export function Smiley({ size = 40, fill = 'var(--butter)', className, style }) {
  return (
    <Cut icon="circle" fill={fill} size={size} lit={1.8} className={className} style={style}>
      <circle cx="8.6" cy="9.5" r="1.5" fill="var(--ink)" />
      <circle cx="15.4" cy="9.5" r="1.5" fill="var(--ink)" />
      <path d="M7.5 14c1.2 2.4 2.6 3.4 4.5 3.4s3.3-1 4.5-3.4" fill="none" stroke="var(--ink)" strokeWidth="1.7" strokeLinecap="round" />
    </Cut>
  );
}
export function Paperclip({ size = 34, className, style }) {
  return (
    <svg viewBox="0 0 24 44" width={size * 24 / 44} height={size} className={className} style={style} aria-hidden="true">
      <path d="M7 12v22a5 5 0 0 0 10 0V8a3.5 3.5 0 0 0-7 0v24a1.5 1.5 0 0 0 3 0V12" fill="none" stroke="rgb(58 36 70 / .9)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 12v22a5 5 0 0 0 10 0V8a3.5 3.5 0 0 0-7 0v24a1.5 1.5 0 0 0 3 0V12" fill="none" stroke="#c7ccd4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 12v22a5 5 0 0 0 10 0V8a3.5 3.5 0 0 0-7 0v24a1.5 1.5 0 0 0 3 0V12" fill="none" stroke="var(--core)" strokeWidth=".8" strokeLinecap="round" strokeLinejoin="round" transform="translate(-.5 -.5)" opacity=".8" />
    </svg>
  );
}
export const CheckMark = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="var(--red)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const Arrow = ({ dir = 'right', size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{ transform: dir === 'left' ? 'scaleX(-1)' : undefined }}>
    <path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
/** a hand-drawn star scribble (ink line) */
export function Scribble({ size = 60, className, style, colour = 'var(--red)' }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} className={className} style={style} aria-hidden="true">
      <path d="M30 5l7 17 18 1-14 11 5 18-16-10-16 10 5-18L5 23l18-1z M31 6l6 16" fill="none" stroke={colour} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
    </svg>
  );
}

/* ---------- paper pieces ---------- */
export function Paper({ as: Tag = 'div', face, tight, pad, className = '', style, children, ...rest }) {
  return <Tag className={`paper ${face ? `face-${face}` : ''} ${tight ? 'tight' : ''} ${pad ? 'pad' : ''} ${className}`} style={style} {...rest}>{children}</Tag>;
}
export function Ribbon({ children, size, colour, flat, tilt: t, className = '', style, as: Tag = 'div' }) {
  return (
    <Tag className={`ribbon ${size || ''} ${colour || ''} ${flat ? 'flat' : ''} ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>
      <span className="rb stroke" aria-hidden="true">{children}</span>
      <span className="rb fill">{children}</span>
    </Tag>
  );
}
export function Tape({ kind = '', x, y, r, w, h, style }) {
  const s = { ...style };
  if (x != null) s['--x'] = x; if (y != null) s['--y'] = y; if (r != null) s['--r'] = `${r}deg`; if (w != null) s['--w'] = w; if (h != null) s['--h'] = h;
  return <span className={`tape ${kind}`} style={s} aria-hidden="true" />;
}
export function Sticky({ colour = '', tilt: t, className = '', style, children }) {
  return <div className={`sticky ${colour} ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>{children}</div>;
}
export function Marquee({ red, cursor = true, className = '', style, children }) {
  return (
    <div className={`marquee ${red ? 'red' : ''} ${className}`} style={style}>
      {children}
      <i className="hdl tl" /><i className="hdl tr" /><i className="hdl bl" /><i className="hdl br" />
      {cursor && <svg className="cur" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS.cursor} fill="var(--core)" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" /></svg>}
    </div>
  );
}
export function NameTag({ name, hello = 'Hello, I\'m', tilt: t = 3, style }) {
  return (
    <div className="nametag" style={{ '--tilt': `${t}deg`, ...style }}>
      <div className="top">{hello}</div>
      <div className="name">{name}</div>
      <div className="foot" />
    </div>
  );
}
export function Stamp({ children, colour = '', size = '', tilt: t, style }) {
  return <span className={`stamp ${colour} ${size}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>{children}</span>;
}
export function Polaroid({ photo, caption, tilt: t, ar, className = '', style, children }) {
  return (
    <div className={`polaroid ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...(ar ? { '--ar': ar } : {}), ...style }}>
      <div className={`photo ${photo || ''}`}>{children}</div>
      {caption != null && <div className="caption">{caption}</div>}
    </div>
  );
}

/** torn top and bottom edges: a seeded clip-path polygon; shadows live on the wrapper */
export function Torn({ seed = 1, amp = 0.028, edges = 'tb', face, className = '', style, innerStyle, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const apply = () => { el.style.clipPath = tornPath(el.offsetWidth, el.offsetHeight, seed, amp, edges); };
    apply();
    const ro = new ResizeObserver(apply); ro.observe(el);
    return () => ro.disconnect();
  }, [seed, amp, edges]);
  return (
    <div className={`torn-wrap ${className}`} style={style}>
      <div ref={ref} className={`torn-inner ${face ? `face-${face}` : ''}`} style={innerStyle}>{children}</div>
    </div>
  );
}
function tornPath(w, h, seed, amp, edges) {
  const r = rng(seed * 7919 + 13); const pts = []; const step = 11; const a = amp * Math.min(h, 400);
  const jag = (on) => (on ? (r() - 0.35) * a : 0);
  const top = edges.includes('t'), bot = edges.includes('b'), left = edges.includes('l'), right = edges.includes('r');
  for (let x = 0; x <= w; x += step) pts.push([Math.min(x, w), Math.max(0, jag(top))]);
  for (let y = step; y <= h; y += step) pts.push([w - Math.max(0, jag(right)), Math.min(y, h)]);
  for (let x = w - step; x >= 0; x -= step) pts.push([Math.max(x, 0), h - Math.max(0, jag(bot))]);
  for (let y = h - step; y >= 0; y -= step) pts.push([Math.max(0, jag(left)), Math.max(y, 0)]);
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
}

/* ---------- small UI ---------- */
export function Btn({ children, colour = '', size = '', active, className = '', style, ...rest }) {
  return <button type="button" className={`btn ${colour} ${size} ${active ? 'active' : ''} ${className}`} style={style} {...rest}>{children}</button>;
}
export function Check({ on, onChange, label }) {
  return <button type="button" className="check" role="checkbox" aria-checked={!!on} aria-label={label} onClick={onChange}>{on && <CheckMark />}</button>;
}
export function Dot({ colour, size }) { return <span className="dot" style={{ background: COLOURS[colour]?.bg || colour, ...(size ? { width: size, height: size } : {}) }} />; }
export function Pill({ children, colour, light, style }) { return <span className={`pill ${light || COLOURS[colour]?.light ? 'light' : ''}`} style={{ '--p': COLOURS[colour]?.bg || colour, ...style }}>{children}</span>; }
export function Platforms({ list, size }) {
  return <span className="row" style={{ gap: 4 }}>{list.map((p) => <span key={p} className={`platform ${PLATFORMS[p]?.toLowerCase()}`} title={p} style={size ? { width: size, height: size, fontSize: size * 0.28 } : undefined}>{PLATFORMS[p]}</span>)}</span>;
}
export function Meter({ done, total, colour = '' }) {
  return <span className="meter" aria-label={`${done} of ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? `on ${colour}` : ''} />)}</span>;
}
export function Avatar({ client, size = 64, tilt: t, square }) {
  const c = COLOURS[client.colour] || COLOURS.cobalt;
  return (
    <div className={`${c.pat} rel`} style={{ width: size, height: size, borderRadius: square ? 0 : 8, boxShadow: square ? 'none' : 'inset 0 0 0 1.5px rgb(58 36 70 / .6), var(--contact)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: t != null ? `rotate(${t}deg)` : undefined, flex: 'none' }}>
      <span className="initial" style={{ fontSize: size * 0.5 }}>{client.short[0]}</span>
    </div>
  );
}

/** a sheet of paper sliding over the desk */
export function Sheet({ onClose, title, children, width }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="sheet-back" onClick={onClose} />
      <div className="sheet-modal" style={width ? { width } : undefined} role="dialog" aria-modal="true">
        <div className="sheet-body paper pad rel" style={{ paddingTop: 28 }}>
          <Tape kind="check" x="18%" r={-6} w="90px" />
          <Tape kind="blue" x="84%" r={5} w="70px" />
          <div className="row between top mb">
            <div className="grow">{title}</div>
            <Btn size="sm" onClick={onClose} aria-label="Close">✕</Btn>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}

export { tilt };

/* ============================================================================
   MIXED MEDIA — not cardstock: magazine letters, label tape, staples, pins, perforations, pen marks.
   ========================================================================================================= */

const CUT_FACES = [
  { bg: 'var(--red)', fg: 'var(--butter)' }, { bg: 'var(--butter)', fg: 'var(--red)' }, { bg: 'var(--cobalt)', fg: 'var(--core)' },
  { bg: 'var(--core)', fg: 'var(--ink)' }, { bg: 'var(--ink)', fg: 'var(--butter)' }, { bg: 'var(--cream)', fg: 'var(--cobalt)' },
  { bg: 'var(--pink)', fg: 'var(--ink)' }, { bg: 'var(--core)', fg: 'var(--red)' }, { cls: 'pat-gingham', fg: 'var(--ink)' }, { bg: 'var(--mint)', fg: 'var(--ink)' },
];
const CUT_FONTS = ['display', 'display', 'serif', 'serif i', 'serif', 'type', 'ui', 'display'];
/** ransom-note headline: every letter clipped from a different magazine. Seeded by the word, so it never reshuffles. */
export function Cutout({ children, size = '', max = 1.5, className = '', style, as: Tag = 'span' }) {
  const text = String(children);
  const r = rng(hash(text) + 101);
  let prev = -1;
  return (
    <Tag className={`cutout ${size} ${className}`} style={style} role="img" aria-label={text}>
      {[...text].map((ch, i) => {
        if (ch === ' ') return <span key={i} className="sp" aria-hidden="true" />;
        let f = Math.floor(r() * CUT_FACES.length); if (f === prev) f = (f + 1) % CUT_FACES.length; prev = f;
        const face = CUT_FACES[f]; r(); const font = 'display';   // one face, one size: a headline you can read at a glance
        const s = { '--r': `${((r() * 2 - 1) * max).toFixed(2)}deg`, '--dy': '0em', '--s': '1', '--lf': face.fg };
        if (face.bg) s['--lb'] = face.bg;
        return <span key={i} className={`l ${font} ${face.cls ? `pat ${face.cls}` : ''}`} style={s} aria-hidden="true">{ch}</span>;
      })}
    </Tag>
  );
}
export function Headline({ children, className = '', style }) { return <div className={`headline ${className}`} style={style}>{children}</div>; }
/** label-maker tape: embossed, uppercase, slightly crooked */
export function Dymo({ children, colour = '', tilt: t, className = '', style }) {
  return <span className={`dymo ${colour} ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>{children}</span>;
}
export function Staple({ x, y, r, style }) { return <span className="staple" aria-hidden="true" style={{ left: x, top: y, ...(r != null ? { '--r': `${r}deg` } : {}), ...style }} />; }
export function Pin({ colour = '', x = '50%', y = -8, style }) { return <span className={`pin ${colour}`} aria-hidden="true" style={{ left: x, top: y, marginLeft: -8, ...style }} />; }
export function PhotoCorners({ cream }) {
  const c = cream ? 'pc cream' : 'pc';
  return <><i className={`${c} tl`} /><i className={`${c} tr`} /><i className={`${c} bl`} /><i className={`${c} br`} /></>;
}
/** a perforated postage-stamp frame around anything (an avatar, a number) */
export function Postage({ children, tilt: t, className = '', style }) {
  return <span className={`postage-wrap ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}><span className="postage">{children}</span></span>;
}
/** ticket stub: notched sides, a perforated stub on the left */
export function Ticket({ stub, stubColour = '', face, tilt: t, className = '', style, children }) {
  return (
    <div className={`ticket-wrap ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>
      <div className={`ticket ${face ? `face-${face}` : ''}`}>
        {stub != null && <span className={`stub ${stubColour}`}>{stub}</span>}
        {children}
      </div>
    </div>
  );
}
/** masking tape with handwriting on it */
export function MTape({ children, colour = '', tilt: t, className = '', style }) {
  return <span className={`mtape ${colour} ${className}`} style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>{children}</span>;
}
/** a hand-drawn pen circle around something */
export function Circled({ children, colour = 'var(--red)', seed = 1, className = '', style }) {
  const r = rng(hash(String(seed)) + 7); const j = () => (r() - 0.5) * 6;
  const d = `M ${8 + j()} ${50 + j()} C ${6 + j()} ${8 + j()}, ${94 + j()} ${4 + j()}, ${96 + j()} ${46 + j()} C ${98 + j()} ${92 + j()}, ${10 + j()} ${98 + j()}, ${4 + j()} ${54 + j()} C ${2 + j()} ${30 + j()}, ${40 + j()} ${6 + j()}, ${70 + j()} ${12 + j()}`;
  return (
    <span className={`circled ${className}`} style={style}>
      {children}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={d} fill="none" stroke={colour} strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".9" /></svg>
    </span>
  );
}
/** a squiggly marker underline */
export function Squiggle({ colour = 'var(--red)', style, className = '' }) {
  return <svg className={`squig ${className}`} viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true" style={style}><path d="M2 6c10-5 18 4 28 0s16-4 26 0 18 4 28 0 16-4 26 0 18 4 28 0 16-4 26 0 18 4 28 0" fill="none" stroke={colour} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".9" /></svg>;
}
/** a curvy hand-drawn arrow */
export function DoodleArrow({ size = 60, colour = 'var(--red)', flip, className = '', style }) {
  return (
    <svg viewBox="0 0 80 50" width={size} height={size * 50 / 80} className={className} style={{ transform: flip ? 'scaleX(-1)' : undefined, ...style }} aria-hidden="true">
      <path d="M4 40c14-20 36-28 66-26M58 6c5 4 9 6 13 8-5 2-9 5-13 10" fill="none" stroke={colour} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export const Bang = ({ children = '!!', style }) => <span className="bang" style={style}>{children}</span>;
/** a coffee ring left on the paper */
export function CoffeeRing({ size = 150, className = '', style }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={{ mixBlendMode: 'multiply', opacity: .5, pointerEvents: 'none', ...style }} aria-hidden="true">
      <ellipse cx="50" cy="50" rx="42" ry="40" fill="none" stroke="var(--kraft-deep)" strokeWidth="3.4" strokeDasharray="60 6 120 10 80" opacity=".7" />
      <ellipse cx="51" cy="49" rx="38" ry="37" fill="none" stroke="var(--kraft)" strokeWidth="1.6" strokeDasharray="90 14 40 8" opacity=".8" />
      <ellipse cx="50" cy="50" rx="44" ry="42" fill="none" stroke="var(--kraft)" strokeWidth="1" opacity=".5" />
    </svg>
  );
}
export function Barcode({ code = '3 1 4 1 5 9 2 6', tilt: t, style }) {
  return <span className="barcode" aria-hidden="true" style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}><i /><small>{code}</small></span>;
}
export function PriceTag({ children, tilt: t, style }) { return <span className="pricetag" style={{ ...(t != null ? { '--tilt': `${t}deg` } : {}), ...style }}>{children}</span>; }
/** a pencil, lying on the desk */
export function Pencil({ width = 300, className = '', style }) {
  return (
    <svg viewBox="0 0 300 26" width={width} height={width * 26 / 300} className={className} style={{ filter: 'drop-shadow(2px 4px 2px rgb(58 36 70 / .4)) drop-shadow(8px 12px 10px rgb(58 36 70 / .25))', ...style }} aria-hidden="true">
      <polygon points="0,13 10,9 10,17" fill="var(--ink)" />
      <polygon points="9,8 44,2 44,24 9,18" fill="var(--kraft)" />
      <polygon points="9,8 44,2 44,13 9,13" fill="var(--kraft)" opacity=".7" />
      <rect x="44" y="2" width="216" height="22" fill="var(--butter)" />
      <rect x="44" y="2" width="216" height="7" fill="var(--butter-light)" />
      <rect x="44" y="17" width="216" height="7" fill="var(--butter-deep)" />
      <rect x="260" y="2" width="16" height="22" fill="var(--metal)" />
      <rect x="262" y="2" width="2" height="22" fill="var(--metal-dark)" /><rect x="268" y="2" width="2" height="22" fill="var(--metal-dark)" /><rect x="273" y="2" width="2" height="22" fill="var(--metal-dark)" />
      <rect x="276" y="2" width="22" height="22" rx="5" fill="var(--pink)" />
      <rect x="276" y="2" width="22" height="7" rx="3" fill="rgb(252 247 234 / .45)" />
      <text x="150" y="16" textAnchor="middle" fontFamily="var(--font-type)" fontWeight="700" fontSize="7" fill="var(--ink)" letterSpacing="2" opacity=".8">ONE MAN CREATIVES No.2</text>
      <path d="M0 13L300 13" fill="none" stroke="rgb(58 36 70 / .85)" strokeWidth="0" />
      <path d="M9 8L44 2h216v22H44L9 18z M260 2h38v22h-38z" fill="none" stroke="rgb(58 36 70 / .8)" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** signed in as … · synced, or a sign-in button; the one line that says where the desk's data lives */
export function SyncLine({ account, sync, light }) {
  if (!account) return null;
  const word = sync?.status === 'saving' ? 'saving…' : sync?.status === 'loading' ? 'loading your desk…' : sync?.status === 'error' ? 'sync failed' : 'synced';
  return (
    <div className={`sync-line type ${light ? 'light' : ''}`}>
      {account.user ? (
        <><span className={`sync-dot ${sync?.status || ''}`} aria-hidden="true" />{account.user.displayName?.split(' ')[0] || 'you'} · {word} <button type="button" onClick={account.signOut}>sign out</button></>
      ) : (
        <><span className="sync-dot local" aria-hidden="true" />this browser only · <button type="button" onClick={account.signIn}>sign in with Google</button> or <button type="button" onClick={() => window.location.reload()}>use the key</button> to sync</>
      )}
      {(account.error || sync?.error) && <div className="sync-err">{account.error || sync.error}</div>}
    </div>
  );
}
