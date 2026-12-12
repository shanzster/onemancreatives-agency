import { useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Dot, Pill, Star, Arrow, Torn, Scribble, Cutout, Headline, Pin, Staple, MTape, Dymo } from '../components/Scrap';
import { today, dueWord, fmt, tilt, LANES } from '../lib/util';

const LANE_FACE = { todo: 'cream', doing: 'butter-light', review: 'pink', done: 'mint' };
const LANE_PIN = { todo: '', doing: 'blue', review: 'ink', done: 'butter' };

export default function Board({ state, dispatch, openClient }) {
  const t = today();
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState({ title: '', clientId: state.clients[0]?.id, due: t, priority: 'normal' });
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const tasks = state.tasks.filter((x) => filter === 'all' || x.clientId === filter);
  const add = () => { if (!draft.title.trim()) return; dispatch({ type: 'task/add', task: { ...draft, title: draft.title.trim() } }); setDraft((d) => ({ ...d, title: '' })); };

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Ribbon size="sm" tilt={-3}>the</Ribbon><Cutout size="lg">board</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{tasks.filter((x) => x.lane !== 'done').length} cards in play · {tasks.filter((x) => x.lane !== 'done' && x.due < t).length} late</div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <Btn size="sm" active={filter === 'all'} onClick={() => setFilter('all')}>All</Btn>
          {state.clients.map((c) => <Btn key={c.id} size="sm" active={filter === c.id} onClick={() => setFilter(c.id)}><Dot colour={c.colour} />{c.short}</Btn>)}
        </div>
      </div>

      <Sticky colour="butter" tilt={-0.6} style={{ marginBottom: 26, fontFamily: 'var(--font-ui)', fontSize: '.9rem', padding: '20px 16px 14px' }}>
        <Staple x={'50%'} y={5} r={2} />
        <div className="row wrap" style={{ gap: 8 }}>
          <MTape colour="cream" tilt={-2} style={{ fontSize: '1.25rem', marginRight: 4 }}>new card:</MTape>
          <input type="text" value={draft.title} placeholder="what needs doing?" onChange={(e) => setDraft({ ...draft, title: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flex: 1, minWidth: 220 }} />
          <select value={draft.clientId} onChange={(e) => setDraft({ ...draft, clientId: e.target.value })} style={{ width: 'auto' }}>{state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
          <input type="date" value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} style={{ width: 'auto' }} />
          <Btn size="sm" active={draft.priority === 'high'} onClick={() => setDraft({ ...draft, priority: draft.priority === 'high' ? 'normal' : 'high' })}><Star size={14} /> urgent</Btn>
          <Btn colour="red" onClick={add} disabled={state.clients.length === 0}>Pin it</Btn>
          {state.clients.length === 0 && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)' }}>add a client first (Clients, on the desk)</div>}
        </div>
      </Sticky>

      <div className="board">
        {LANES.map((lane, li) => {
          const list = tasks.filter((x) => x.lane === lane.id).sort((a, b) => a.due.localeCompare(b.due));
          return (
            <Torn key={lane.id} seed={li + 11} amp={0.02} face={LANE_FACE[lane.id]} innerStyle={{ padding: '22px 10px 18px' }}>
              <Pin colour={LANE_PIN[lane.id]} x={`${44 + (li * 13) % 20}%`} y={4} />
              <div className="lane-head">
                <Dymo colour={lane.id === 'done' ? 'blue' : lane.id === 'todo' ? 'red' : ''} tilt={0}>{lane.name}</Dymo>
                <span className="type" style={{ fontWeight: 700 }}>{list.length}</span>
              </div>
              <div className="lane" style={{ padding: '6px 0 0' }}>
                {list.length === 0 && <div className="hand muted" style={{ textAlign: 'center', fontSize: '1.2rem', padding: '30px 0' }}>{lane.id === 'done' ? 'nothing yet. soon.' : 'empty. nice.'}</div>}
                {list.map((x) => {
                  const c = byId[x.clientId];
                  const late = x.due < t && x.lane !== 'done';
                  return (
                    <Paper key={x.id} className="task index-card rel" style={{ '--tilt': `${tilt(x.id, 2)}deg` }}>
                      <Staple x={'46%'} y={5} r={tilt(x.id + 'st', 12)} />
                      <div className="moves">
                        <Btn size="xs" disabled={li === 0} onClick={() => dispatch({ type: 'task/move', id: x.id, lane: LANES[li - 1].id })} aria-label="Move back"><Arrow dir="left" size={12} /></Btn>
                        <Btn size="xs" disabled={li === LANES.length - 1} colour={li < LANES.length - 1 ? 'butter' : ''} onClick={() => dispatch({ type: 'task/move', id: x.id, lane: LANES[li + 1].id })} aria-label="Move forward"><Arrow size={12} /></Btn>
                      </div>
                      {x.priority === 'high' && <Star size={20} style={{ position: 'absolute', left: 8, top: 7 }} />}
                      <div className={`title ${x.lane === 'done' ? 'strike' : ''}`}>{x.title}</div>
                      <div className="meta">
                        <button type="button" onClick={() => openClient(x.clientId)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><Pill colour={c?.colour}>{c?.short}</Pill></button>
                        <span className="type" style={{ fontSize: '.7rem', color: late ? 'var(--red)' : 'var(--ink-soft)', fontWeight: late ? 700 : 400 }}>{late ? '!! ' : ''}{x.lane === 'done' ? `done · was due ${fmt(x.due)}` : dueWord(x.due)}</span>
                        <button type="button" onClick={() => dispatch({ type: 'task/remove', id: x.id })} className="type faint" style={{ marginLeft: 'auto', background: 'none', border: 0, fontSize: '.65rem', cursor: 'pointer' }}>bin</button>
                      </div>
                    </Paper>
                  );
                })}
              </div>
            </Torn>
          );
        })}
      </div>
      <Scribble size={70} colour="var(--butter)" style={{ position: 'fixed', right: 30, bottom: 24, transform: 'rotate(12deg)', pointerEvents: 'none' }} />
    </div>
  );
}
