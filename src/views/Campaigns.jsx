// Campaigns: the marketing pushes (prospecting, retargeting, launches, promos, awareness), each on its channels,
// as ticket stubs with the spend meter and the numbers that matter.
import { useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Stamp, Pill, Meter, Cutout, Headline, Dymo, Ticket, Bang } from '../components/Scrap';
import { today, fmt, peso, tilt } from '../lib/util';

export const CAMPAIGN_TYPES = ['prospecting', 'retargeting', 'launch', 'promo', 'awareness'];
export const CHANNELS = { meta: 'Meta', google: 'Google', tiktok: 'TikTok', email: 'Email', organic: 'Organic' };
const ORDER = { live: 0, paused: 1, draft: 2, ended: 3 };

export default function Campaigns({ state, dispatch }) {
  const t = today();
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const [type, setType] = useState('all');
  const [showEnded, setShowEnded] = useState(false);
  const all = [...state.campaigns].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.start.localeCompare(a.start));
  const list = all.filter((c) => (type === 'all' || c.type === type) && (showEnded || c.status !== 'ended'));
  const live = all.filter((c) => c.status === 'live');
  const spend = live.reduce((s, c) => s + c.spent, 0), budget = live.reduce((s, c) => s + c.budget, 0);
  const set = (id, patch) => dispatch({ type: 'list/set', list: 'campaigns', id, patch });
  const [draft, setDraft] = useState({ name: '', clientId: state.clients[0]?.id || '', type: 'promo', channels: ['meta'], budget: 5000, goal: '' });
  const toggleCh = (k) => setDraft({ ...draft, channels: draft.channels.includes(k) ? draft.channels.filter((x) => x !== k) : [...draft.channels, k] });

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Cutout size="lg">campaigns</Cutout><Ribbon size="sm" colour="cobalt" tilt={3}>on air</Ribbon></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{live.length} live · {peso(spend)} of {peso(budget)} spent · {live.reduce((s, c) => s + c.leads, 0)} leads this round</div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <Btn size="sm" active={type === 'all'} onClick={() => setType('all')}>all</Btn>
          {CAMPAIGN_TYPES.map((k) => <Btn key={k} size="sm" active={type === k} onClick={() => setType(k)}>{k}</Btn>)}
          <Btn size="sm" active={showEnded} onClick={() => setShowEnded(!showEnded)}>ended</Btn>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) minmax(280px, 1fr)', gap: 28, alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          {list.length === 0 && <Paper pad><div className="hand big muted">nothing running here. start one on the right.</div></Paper>}
          {list.map((c) => {
            const cl = byId[c.clientId], over = c.spent / Math.max(1, c.budget);
            return (
              <Ticket key={c.id} stub={c.type} stubColour={c.status === 'live' ? 'blue' : c.status === 'paused' ? '' : 'red'} face={c.status === 'ended' ? 'cream2' : 'core'} tilt={tilt(c.id, 1.2)}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                    {cl && <Pill colour={cl.colour}>{cl.short}</Pill>}
                    <span className="grow" style={{ fontWeight: 700, fontSize: '1rem', minWidth: 0 }}>{c.name}</span>
                    <span className="row" style={{ gap: 4 }}>{(c.channels || []).map((k) => <span key={k} className={`chip ${k}`}>{CHANNELS[k] || k}</span>)}</span>
                    <Stamp size="sm" colour={c.status === 'live' ? 'blue' : c.status === 'ended' ? 'ink' : ''} tilt={tilt(c.id + 's', 8)}>{c.status === 'live' ? 'ON AIR' : c.status}</Stamp>
                  </div>
                  {c.goal && <div className="type muted" style={{ fontSize: '.68rem', marginTop: 6 }}>goal: {c.goal}</div>}
                  <div className="row" style={{ gap: 14, marginTop: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div className="grow" style={{ minWidth: 180 }}><Meter done={Math.min(12, Math.round(over * 12))} total={12} colour={over > 0.9 ? 'red' : 'blue'} /><div className="type faint" style={{ fontSize: '.62rem', marginTop: 3 }}>{peso(c.spent)} of {peso(c.budget)} · {fmt(c.start)} → {fmt(c.end)}</div></div>
                    <div className="row ad-nums">
                      <span><b>{c.reach.toLocaleString()}</b><i>reach</i></span>
                      <span><b>{c.clicks.toLocaleString()}</b><i>clicks</i></span>
                      <span><b style={{ color: 'var(--red)' }}>{c.leads}</b><i>leads</i></span>
                      <span><b>{c.leads ? peso(Math.round(c.spent / c.leads)) : '—'}</b><i>per lead</i></span>
                    </div>
                  </div>
                  {c.note && <div className="hand" style={{ fontSize: '1.05rem', marginTop: 8, color: 'var(--cobalt)' }}>“{c.note}”</div>}
                  <div className="row" style={{ gap: 6, marginTop: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    {c.status === 'live' && <Btn size="xs" onClick={() => set(c.id, { status: 'paused' })}>pause</Btn>}
                    {(c.status === 'paused' || c.status === 'draft') && <Btn size="xs" colour="cobalt" onClick={() => set(c.id, { status: 'live' })}>go live</Btn>}
                    {c.status !== 'ended' && <Btn size="xs" onClick={() => set(c.id, { status: 'ended', end: t })}>end</Btn>}
                    {c.status !== 'ended' && <Btn size="xs" onClick={() => { const s1 = prompt('Spend so far (₱)', c.spent); if (s1 == null) return; const r = prompt('Reach', c.reach), k = prompt('Clicks', c.clicks), l = prompt('Leads', c.leads); set(c.id, { spent: +s1 || 0, reach: +r || c.reach, clicks: +k || c.clicks, leads: +l || c.leads }); }}>log numbers</Btn>}
                    <Btn size="xs" onClick={() => { const v = prompt('A note (what is working, what changed)', c.note || ''); if (v != null) set(c.id, { note: v }); }}>note</Btn>
                    <button type="button" className="type faint" onClick={() => { if (confirm(`Bin "${c.name}"?`)) dispatch({ type: 'list/remove', list: 'campaigns', id: c.id }); }} style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>bin</button>
                  </div>
                </div>
              </Ticket>
            );
          })}
        </div>

        <div className="col" style={{ gap: 16 }}>
          <Sticky colour="butter" tilt={1} className="rel" style={{ padding: '22px 18px 18px' }}>
            <Dymo colour="red" tilt={-2}>new campaign</Dymo>
            <form className="col" style={{ gap: 8, marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (!draft.name.trim()) return; dispatch({ type: 'list/add', list: 'campaigns', item: { ...draft, name: draft.name.trim(), budget: +draft.budget || 0, spent: 0, status: 'draft', start: t, end: t, reach: 0, clicks: 0, leads: 0, note: '' } }); setDraft({ ...draft, name: '', goal: '' }); }}>
              <input className="field" placeholder="campaign name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <input className="field" placeholder="the goal (e.g. 40 bookings)" value={draft.goal} onChange={(e) => setDraft({ ...draft, goal: e.target.value })} />
              <div className="row" style={{ gap: 8 }}>
                <select className="field grow" value={draft.clientId} onChange={(e) => setDraft({ ...draft, clientId: e.target.value })}>{state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
                <select className="field" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>{CAMPAIGN_TYPES.map((k) => <option key={k} value={k}>{k}</option>)}</select>
              </div>
              <div className="row wrap" style={{ gap: 6 }}>
                {Object.keys(CHANNELS).map((k) => <button key={k} type="button" className={`chip ${k} ${draft.channels.includes(k) ? 'on' : 'off'}`} onClick={() => toggleCh(k)}>{CHANNELS[k]}</button>)}
              </div>
              <div className="row" style={{ gap: 8 }}>
                <span className="type faint" style={{ fontSize: '.66rem' }}>budget ₱</span>
                <input className="field" type="number" style={{ width: 110 }} value={draft.budget} onChange={(e) => setDraft({ ...draft, budget: e.target.value })} />
                <span className="grow" />
                <Btn colour="red" size="sm" type="submit" disabled={state.clients.length === 0}>start it <Bang>!</Bang></Btn>
              {state.clients.length === 0 && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)' }}>add a client first (Clients, on the desk)</div>}
              </div>
            </form>
          </Sticky>
          <Sticky colour="pink" tilt={-1} style={{ fontSize: '1rem' }}>check the numbers every monday. log them here, screenshot the winners for the client. email sends live in the mail stack, not here.</Sticky>
        </div>
      </div>
    </div>
  );
}
