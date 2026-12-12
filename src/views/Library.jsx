// The library: a shelf of what Sean is reading (books and articles) and the Loom videos he records for clients.
import { useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Stamp, Pill, Cutout, Headline, Dymo, Ticket, Tape, Check, Bang } from '../components/Scrap';
import { today, fmt, tilt, hash } from '../lib/util';

const SPINE_COLOURS = ['red', 'cobalt', 'butter', 'mint', 'pink', 'kraft'];
const spineColour = (id) => SPINE_COLOURS[hash(id) % SPINE_COLOURS.length];
const READ_STATUS = ['to-read', 'reading', 'done'];

export default function Library({ state, dispatch }) {
  const t = today();
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const reading = state.reading;
  const looms = [...state.looms].sort((a, b) => b.date.localeCompare(a.date));
  const setR = (id, patch) => dispatch({ type: 'list/set', list: 'reading', id, patch });
  const setL = (id, patch) => dispatch({ type: 'list/set', list: 'looms', id, patch });
  const [rDraft, setRDraft] = useState({ title: '', by: '', kind: 'book' });
  const [lDraft, setLDraft] = useState({ title: '', clientId: state.clients[0]?.id || '', url: '', minutes: 5 });

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Ribbon size="lg" tilt={-2}>the</Ribbon><Cutout size="lg">library</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{reading.filter((r) => r.status === 'reading').length} on the go · {reading.filter((r) => r.status === 'to-read').length} in the pile · {looms.filter((l) => !l.watched).length} looms waiting to be watched</div>
        </div>
        <Sticky colour="mint" tilt={-2} style={{ fontSize: '1.05rem', maxWidth: 240 }}>one chapter with the morning coffee. loom &gt; long email, always.</Sticky>
      </div>

      <div className="grid g2" style={{ gap: 28, alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <Ribbon size="sm" colour="red" tilt={-1}>Reading</Ribbon>
          <div className="shelf" aria-hidden="true">
            {reading.map((r) => <span key={r.id} className={`spine ${spineColour(r.id)} ${r.status} ${r.kind}`} style={{ '--h': `${110 + (hash(r.id + 'h') % 40)}px`, '--w': r.kind === 'article' ? '18px' : `${26 + (hash(r.id + 'w') % 14)}px`, '--lean': `${((hash(r.id + 'l') % 7) - 3) * 0.6}deg` }}><i>{r.title}</i></span>)}
            <span className="shelf-board" />
          </div>
          {reading.map((r) => (
            <Paper key={r.id} pad tight className="rel index-card" style={{ transform: `rotate(${tilt(r.id, 0.8)}deg)` }}>
              <div className="row top" style={{ gap: 12 }}>
                <span className={`book-dot ${spineColour(r.id)}`} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.2 }}>{r.title}</div>
                  <div className="type muted" style={{ fontSize: '.68rem', marginTop: 3 }}>{r.by} · {r.kind}</div>
                  {r.note && <div className="hand" style={{ fontSize: '1.05rem', marginTop: 4, color: 'var(--cobalt)' }}>“{r.note}”</div>}
                </div>
                <Stamp size="sm" colour={r.status === 'reading' ? 'red' : r.status === 'done' ? 'blue' : ''} tilt={tilt(r.id + 's', 10)}>{r.status}</Stamp>
              </div>
              <div className="row" style={{ gap: 6, marginTop: 8, justifyContent: 'flex-end' }}>
                {READ_STATUS.filter((s) => s !== r.status).map((s) => <Btn key={s} size="xs" colour={s === 'reading' ? 'red' : ''} onClick={() => setR(r.id, { status: s })}>{s === 'done' ? 'finished' : s === 'reading' ? 'start' : 'back to pile'}</Btn>)}
                <Btn size="xs" onClick={() => { const v = prompt('A note', r.note); if (v != null) setR(r.id, { note: v }); }}>note</Btn>
                <button type="button" className="type faint" onClick={() => { if (confirm(`Take "${r.title}" off the shelf?`)) dispatch({ type: 'list/remove', list: 'reading', id: r.id }); }} style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>bin</button>
              </div>
            </Paper>
          ))}
          <Paper pad tight className="rel">
            <Dymo tilt={-1}>add to the shelf</Dymo>
            <form className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }} onSubmit={(e) => { e.preventDefault(); if (!rDraft.title.trim()) return; dispatch({ type: 'list/add', list: 'reading', item: { ...rDraft, title: rDraft.title.trim(), status: 'to-read', note: '' } }); setRDraft({ ...rDraft, title: '', by: '' }); }}>
              <input className="field grow" placeholder="title" value={rDraft.title} onChange={(e) => setRDraft({ ...rDraft, title: e.target.value })} />
              <input className="field" placeholder="by" style={{ width: 130 }} value={rDraft.by} onChange={(e) => setRDraft({ ...rDraft, by: e.target.value })} />
              <select className="field" value={rDraft.kind} onChange={(e) => setRDraft({ ...rDraft, kind: e.target.value })}><option value="book">book</option><option value="article">article</option></select>
              <Btn size="sm" colour="red" type="submit">shelve</Btn>
            </form>
          </Paper>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <Ribbon size="sm" colour="cobalt" tilt={1}>Looms</Ribbon>
          {looms.map((l) => {
            const c = byId[l.clientId];
            return (
              <Ticket key={l.id} stub={`${l.minutes}m`} stubColour={l.watched ? '' : 'red'} face={l.watched ? 'cream2' : 'core'} tilt={tilt(l.id, 1.4)}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row" style={{ gap: 10 }}>
                    {c && <Pill colour={c.colour}>{c.short}</Pill>}
                    <span className="grow" style={{ fontWeight: 700, fontSize: '.98rem', minWidth: 0 }}>{l.title}</span>
                    <span className="type faint" style={{ fontSize: '.64rem' }}>{l.kind} · {fmt(l.date)}</span>
                  </div>
                  <div className="row" style={{ gap: 10, marginTop: 8 }}>
                    <label className="row" style={{ gap: 8, cursor: 'pointer' }}><Check on={l.watched} label={l.watched ? 'watched' : 'not yet watched'} onChange={() => setL(l.id, { watched: !l.watched })} /><span className="type" style={{ fontSize: '.68rem' }}>{l.watched ? 'watched' : 'not yet watched'}</span></label>
                    <span className="grow" />
                    {l.url ? <Btn size="xs" colour="cobalt" onClick={() => window.open(l.url, '_blank', 'noopener')}>play ▶</Btn> : <Btn size="xs" onClick={() => { const v = prompt('Loom link', ''); if (v) setL(l.id, { url: v }); }}>add link</Btn>}
                    <button type="button" className="type faint" onClick={() => { if (confirm('Bin this loom?')) dispatch({ type: 'list/remove', list: 'looms', id: l.id }); }} style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>bin</button>
                  </div>
                </div>
              </Ticket>
            );
          })}
          <Paper pad tight className="rel">
            <Dymo tilt={1}>new loom</Dymo>
            <form className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }} onSubmit={(e) => { e.preventDefault(); if (!lDraft.title.trim()) return; dispatch({ type: 'list/add', list: 'looms', item: { ...lDraft, title: lDraft.title.trim(), minutes: +lDraft.minutes || 0, kind: 'walkthrough', date: t, watched: false } }); setLDraft({ ...lDraft, title: '', url: '' }); }}>
              <input className="field grow" placeholder="what did you record?" value={lDraft.title} onChange={(e) => setLDraft({ ...lDraft, title: e.target.value })} />
              <select className="field" value={lDraft.clientId} onChange={(e) => setLDraft({ ...lDraft, clientId: e.target.value })}>{state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
              <input className="field" placeholder="loom.com/share/…" style={{ width: 160 }} value={lDraft.url} onChange={(e) => setLDraft({ ...lDraft, url: e.target.value })} />
              <input className="field" type="number" style={{ width: 70 }} value={lDraft.minutes} onChange={(e) => setLDraft({ ...lDraft, minutes: e.target.value })} />
              <Btn size="sm" colour="cobalt" type="submit" disabled={state.clients.length === 0}>file it <Bang>!</Bang></Btn>
              {state.clients.length === 0 && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)' }}>add a client first (Clients, on the desk)</div>}
            </form>
          </Paper>
          <Tape kind="dots" x="70%" y={-4} r={-6} w="90px" />
        </div>
      </div>
    </div>
  );
}
