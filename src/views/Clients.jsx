import { useState } from 'react';
import { Paper, Ribbon, Tape, Polaroid, Stamp, Btn, Platforms, Meter, Star, Paperclip, Cutout, Headline, Dymo, Staple, PhotoCorners, PriceTag, Barcode, Sticky, Bang } from '../components/Scrap';
import { today, tilt, COLOURS, dueWord, PLATFORMS } from '../lib/util';

const FILTERS = [{ id: 'all', name: 'Everyone' }, { id: 'active', name: 'Active' }, { id: 'onboarding', name: 'Onboarding' }, { id: 'paused', name: 'Paused' }];
const STAMP = { onboarding: ['New', 'blue'], paused: ['Paused', 'ink'] };

export default function Clients({ state, dispatch, openClient }) {
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState({ name: '', short: '', industry: '', colour: 'butter', contact: '', email: '', retainer: '', postsTarget: 8, platforms: ['instagram'] });
  const togglePf = (k) => setDraft({ ...draft, platforms: draft.platforms.includes(k) ? draft.platforms.filter((x) => x !== k) : [...draft.platforms, k] });
  const addClient = (e) => {
    e.preventDefault(); if (!draft.name.trim()) return;
    dispatch({ type: 'client/add', client: { ...draft, name: draft.name.trim(), short: (draft.short || draft.name).trim().slice(0, 18), retainer: +draft.retainer || 0, postsTarget: +draft.postsTarget || 8, status: 'onboarding' } });
    setDraft({ ...draft, name: '', short: '', industry: '', contact: '', email: '', retainer: '' });
  };
  const t = today(); const month = t.slice(0, 7);
  const list = state.clients.filter((c) => filter === 'all' || c.status === filter);

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Ribbon size="sm" colour="cobalt" tilt={-3}>the</Ribbon><Cutout size="lg">clients</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{state.clients.length} folders on the desk · {state.clients.filter((c) => c.status === 'active').length} active</div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {FILTERS.map((f) => <Btn key={f.id} size="sm" active={filter === f.id} onClick={() => setFilter(f.id)}>{f.name}</Btn>)}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 28 }}>
        {list.map((c, i) => {
          const posts = state.posts.filter((p) => p.clientId === c.id);
          const done = posts.filter((p) => p.date.startsWith(month) && p.status === 'posted').length;
          const open = state.tasks.filter((x) => x.clientId === c.id && x.lane !== 'done');
          const nextPost = posts.filter((p) => p.date >= t && p.status !== 'posted').sort((a, b) => a.date.localeCompare(b.date))[0];
          const late = open.filter((x) => x.due < t).length;
          const st = STAMP[c.status];
          return (
            <Paper key={c.id} as="button" onClick={() => openClient(c.id)} className={`client-card rel rise d${(i % 5) + 1}`} style={{ padding: '26px 18px 18px', textAlign: 'left', border: 0, font: 'inherit', '--tilt': `${tilt(c.id, 1.6)}deg`, transform: `rotate(${tilt(c.id, 1.6)}deg)` }}>
              <Tape kind={['check', 'blue', 'dots', 'yellow', 'red', 'plain'][i % 6]} x={`${22 + (i * 17) % 50}%`} r={tilt(c.id + 'tape', 8)} w="88px" />
              {i % 3 === 1 && <Paperclip size={40} style={{ position: 'absolute', right: 22, top: -12, zIndex: 5, transform: 'rotate(8deg)' }} />}
              {i % 3 !== 1 && <Staple x={12} y={10} r={tilt(c.id + 'st', 30)} />}
              <div className="row top" style={{ gap: 16 }}>
                <Polaroid photo={`${COLOURS[c.colour].pat} halftone`} tilt={tilt(c.id + 'p', 4)} style={{ width: 92, flex: 'none' }}>
                  <PhotoCorners />
                  <span className="initial">{c.short[0]}</span>
                </Polaroid>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="display" style={{ fontSize: '1.02rem', lineHeight: 1.08, color: 'var(--cobalt)' }}>{c.name}</div>
                  <div className="type muted" style={{ marginTop: 4 }}>{c.industry}</div>
                  <div className="row" style={{ marginTop: 8, gap: 6 }}><Platforms list={c.platforms} /></div>
                  {st && <Stamp size="sm" colour={st[1]} tilt={-8} style={{ marginTop: 10 }}>{st[0]}</Stamp>}
                </div>
              </div>
              <div className="hr" />
              <div className="row between" style={{ gap: 10 }}>
                <Dymo colour="cream" tilt={tilt(c.id + 'dy', 1.5)}>posts this month</Dymo>
                <span className="type" style={{ fontWeight: 700 }}>{done} / {c.postsTarget}</span>
              </div>
              <div style={{ marginTop: 6 }}><Meter done={done} total={c.postsTarget} colour={c.colour === 'red' ? 'red' : c.colour === 'cobalt' ? 'blue' : ''} /></div>
              <div className="row between" style={{ marginTop: 12, gap: 10 }}>
                <span className="hand" style={{ fontSize: '1.15rem' }}>{open.length} open task{open.length === 1 ? '' : 's'}{late ? <span style={{ color: 'var(--red)' }}> · {late} late</span> : ''}</span>
                <span className="type muted" style={{ fontSize: '.72rem' }}>{nextPost ? `next: ${dueWord(nextPost.date)}` : 'nothing planned'}</span>
              </div>
              <div className="row between" style={{ marginTop: 10, alignItems: 'flex-end' }}>
                <div className="col" style={{ gap: 6 }}>
                  <span className="type muted" style={{ fontSize: '.72rem' }}>{c.contact}</span>
                  <Barcode code={c.since.replace(/-/g, ' ')} tilt={tilt(c.id + 'bc', 3)} />
                </div>
                <PriceTag tilt={tilt(c.id + 'pt', 4)}>₱{c.retainer.toLocaleString()} <span className="muted">/mo</span></PriceTag>
              </div>
              {c.status === 'active' && late === 0 && <Star size={24} style={{ position: 'absolute', left: -9, top: -9, transform: 'rotate(-14deg)', zIndex: 5 }} />}
            </Paper>
          );
        })}
        <Sticky colour="butter" tilt={1} className="rel" style={{ padding: '22px 18px 18px', alignSelf: 'start', gridColumn: '1 / -1', maxWidth: 600 }}>
          <Dymo colour="red" tilt={-2}>new client</Dymo>
          {state.clients.length === 0 && <div className="hand" style={{ fontSize: '1.15rem', marginTop: 10 }}>the desk is empty. start with one client: everything else hangs off them.</div>}
          <form className="col" style={{ gap: 8, marginTop: 12 }} onSubmit={addClient}>
            <input className="field" placeholder="business name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <div className="row" style={{ gap: 8 }}>
              <input className="field grow" placeholder="short name (on labels)" value={draft.short} onChange={(e) => setDraft({ ...draft, short: e.target.value })} />
              <select className="field" value={draft.colour} onChange={(e) => setDraft({ ...draft, colour: e.target.value })} style={{ minWidth: 100 }}>{Object.keys(COLOURS).map((k) => <option key={k} value={k}>{k}</option>)}</select>
            </div>
            <input className="field" placeholder="industry (bakery · café)" value={draft.industry} onChange={(e) => setDraft({ ...draft, industry: e.target.value })} />
            <div className="row" style={{ gap: 8 }}>
              <input className="field grow" placeholder="contact person" value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} />
              <input className="field grow" placeholder="email" type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
            </div>
            <div className="row wrap" style={{ gap: 6 }}>
              {Object.keys(PLATFORMS).map((k) => <button key={k} type="button" className={`chip ${draft.platforms.includes(k) ? 'on meta' : 'off'}`} onClick={() => togglePf(k)}>{PLATFORMS[k]}</button>)}
            </div>
            <div className="row" style={{ gap: 8 }}>
              <span className="type faint" style={{ fontSize: '.66rem' }}>retainer ₱</span>
              <input className="field" type="number" placeholder="0" style={{ width: 100 }} value={draft.retainer} onChange={(e) => setDraft({ ...draft, retainer: e.target.value })} />
              <span className="type faint" style={{ fontSize: '.66rem' }}>posts / mo</span>
              <input className="field" type="number" style={{ width: 70 }} value={draft.postsTarget} onChange={(e) => setDraft({ ...draft, postsTarget: e.target.value })} />
              <span className="grow" />
              <Btn colour="red" size="sm" type="submit">open a folder <Bang>!</Bang></Btn>
            </div>
          </form>
        </Sticky>
      </div>
    </div>
  );
}
