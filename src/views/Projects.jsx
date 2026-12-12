// Projects: the bigger pieces of work as kraft folders with a tab, each with its deliverables ticked off as they ship.
import { useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Stamp, Check, Meter, Cutout, Headline, Dymo, Tape, Staple, Avatar } from '../components/Scrap';
import { today, fmt, dueWord, tilt, uid } from '../lib/util';

export const PROJECT_STATUS = ['planning', 'in progress', 'review', 'done'];
const STAMP = { planning: '', 'in progress': 'blue', review: 'red', done: 'blue' };

export default function Projects({ state, dispatch, openClient }) {
  const t = today();
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const [filter, setFilter] = useState('open');
  const [draft, setDraft] = useState({ title: '', clientId: state.clients[0]?.id || '', due: t });
  const list = state.projects.filter((p) => (filter === 'open' ? p.status !== 'done' : filter === 'done' ? p.status === 'done' : true)).sort((a, b) => a.due.localeCompare(b.due));
  const open = state.projects.filter((p) => p.status !== 'done');
  const late = open.filter((p) => p.due < t).length;
  const setP = (id, patch) => dispatch({ type: 'list/set', list: 'projects', id, patch });

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Ribbon size="lg" tilt={-2}>projects</Ribbon><Cutout size="lg">on the go</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{open.length} open · {state.projects.filter((p) => p.status === 'review').length} in review · {late ? <span className="hl red">{late} past due</span> : 'nothing past due'}</div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {['open', 'done', 'all'].map((f) => <Btn key={f} size="sm" active={filter === f} onClick={() => setFilter(f)}>{f}</Btn>)}
        </div>
      </div>

      <div className="grid g2" style={{ gap: 24, alignItems: 'start' }}>
        {list.map((p, i) => {
          const c = byId[p.clientId]; const done = p.deliverables.filter((d) => d.done).length;
          const lateP = p.status !== 'done' && p.due < t;
          return (
            <div key={p.id} className={`folder rel rise d${(i % 5) + 1}`} style={{ '--tab': `var(--${p.colour || 'butter'})`, transform: `rotate(${tilt(p.id, 1)}deg)` }}>
              <span className="folder-tab type">{c?.short || 'one-off'}</span>
              <Paper pad className="rel" style={{ borderTopLeftRadius: 0 }}>
                <Tape kind={['check', 'blue', 'dots'][i % 3]} x={`${55 + (i * 17) % 30}%`} y={-10} r={tilt(p.id + 't', 6)} w="80px" />
                <div className="row top" style={{ gap: 14 }}>
                  {c && <button type="button" onClick={() => openClient(c.id)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><Avatar client={c} size={48} tilt={tilt(p.id + 'a', 6)} /></button>}
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '1.15rem', lineHeight: 1.2 }}>{p.title}</div>
                    <div className="type muted" style={{ marginTop: 4, fontSize: '.7rem' }}>due {fmt(p.due)}{dueWord(p.due) !== fmt(p.due) && <> · <span style={{ color: lateP ? 'var(--red)' : 'inherit', fontWeight: lateP ? 700 : 400 }}>{dueWord(p.due)}</span></>}</div>
                  </div>
                  <Stamp colour={STAMP[p.status]} size="sm" tilt={tilt(p.id + 's', 10)}>{p.status}</Stamp>
                </div>
                <div style={{ margin: '14px 0 8px' }}><Meter done={done} total={p.deliverables.length} colour={p.colour} /><div className="type faint" style={{ fontSize: '.64rem', marginTop: 4 }}>{done}/{p.deliverables.length} delivered</div></div>
                <div className="col" style={{ gap: 4 }}>
                  {p.deliverables.map((d) => <label key={d.id} className="row" style={{ gap: 8, cursor: 'pointer' }}><Check on={d.done} label={d.text} onChange={() => setP(p.id, { deliverables: p.deliverables.map((x) => (x.id === d.id ? { ...x, done: !x.done } : x)) })} /><span style={{ fontSize: '.92rem', textDecoration: d.done ? 'line-through' : 'none', opacity: d.done ? .6 : 1 }}>{d.text}</span></label>)}
                  <AddLine onAdd={(text) => setP(p.id, { deliverables: [...p.deliverables, { id: uid(), text, done: false }] })} />
                </div>
                {p.notes && <div className="hand" style={{ fontSize: '1.1rem', marginTop: 10, color: 'var(--cobalt)' }}>“{p.notes}”</div>}
                <div className="row" style={{ gap: 6, marginTop: 14, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  {PROJECT_STATUS.filter((s) => s !== p.status).map((s) => <Btn key={s} size="xs" colour={s === 'done' ? 'cobalt' : ''} onClick={() => setP(p.id, { status: s })}>{s === 'done' ? 'ship it ✓' : `→ ${s}`}</Btn>)}
                  <button type="button" className="type faint" onClick={() => { if (confirm(`Bin "${p.title}"?`)) dispatch({ type: 'list/remove', list: 'projects', id: p.id }); }} style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>bin</button>
                </div>
                <Staple x="92%" y={8} r={tilt(p.id + 'st', 20)} />
              </Paper>
            </div>
          );
        })}
        {list.length === 0 && <Paper pad><div className="hand big muted">nothing here. {filter === 'done' ? 'ship something first.' : 'start one below.'}</div></Paper>}

        <Sticky colour="butter" tilt={2} className="rel" style={{ padding: '22px 18px 18px', alignSelf: 'start' }}>
          <Dymo colour="red" tilt={-2}>new project</Dymo>
          <form className="col" style={{ gap: 8, marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (!draft.title.trim()) return; dispatch({ type: 'list/add', list: 'projects', item: { ...draft, title: draft.title.trim(), status: 'planning', colour: byId[draft.clientId]?.colour || 'butter', notes: '', deliverables: [] } }); setDraft({ ...draft, title: '' }); }}>
            <input className="field" placeholder="what are we making?" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <div className="row" style={{ gap: 8 }}>
              <select className="field grow" style={{ minWidth: 150 }} value={draft.clientId} onChange={(e) => setDraft({ ...draft, clientId: e.target.value })}>{state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
              <input className="field" type="date" value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} />
            </div>
            <Btn colour="red" size="sm" type="submit" disabled={state.clients.length === 0} style={{ alignSelf: 'flex-end' }}>open a folder</Btn>
              {state.clients.length === 0 && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)' }}>add a client first (Clients, on the desk)</div>}
          </form>
        </Sticky>
      </div>
    </div>
  );
}

function AddLine({ onAdd }) {
  const [v, setV] = useState('');
  return (
    <form className="row" style={{ gap: 6, marginTop: 4 }} onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV(''); } }}>
      <input className="field xs grow" placeholder="+ deliverable" value={v} onChange={(e) => setV(e.target.value)} />
      {v && <Btn size="xs" type="submit">add</Btn>}
    </form>
  );
}
