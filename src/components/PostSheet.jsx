import { useState } from 'react';
import { Sheet, Ribbon, Btn, Dot, Pill, Stamp, Avatar, Dymo, Staple } from './Scrap';
import { POST_STATUS, POST_TYPES, PLATFORMS, fmt, today } from '../lib/util';

const STATUS_COLOUR = { idea: 'cream2', drafting: 'butter', review: 'pink', scheduled: 'cobalt', posted: 'mint' };

export default function PostSheet({ state, dispatch, sheet, onClose, openClient }) {
  const isNew = sheet.id === 'new';
  const post = isNew ? null : state.posts.find((p) => p.id === sheet.id);
  const [draft, setDraft] = useState(() => post ? { ...post } : { clientId: sheet.clientId || state.clients[0]?.id || '', date: sheet.date || today(), platform: 'instagram', type: 'reel', title: '', caption: '', status: 'idea' });
  if (!isNew && !post) return null;
  const client = state.clients.find((c) => c.id === draft.clientId);
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const save = () => {
    if (!draft.title.trim()) return;
    if (isNew) dispatch({ type: 'post/add', post: draft });
    else dispatch({ type: 'post/update', id: post.id, patch: draft });
    onClose();
  };

  return (
    <Sheet onClose={onClose} title={<Ribbon size="sm" tilt={-1.5}>{isNew ? 'New post' : 'Post'}</Ribbon>}>
      <div className="row top" style={{ gap: 14 }}>
        {client && <button type="button" onClick={() => { onClose(); openClient(client.id); }} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><Avatar client={client} size={58} tilt={-3} /></button>}
        <div className="grow col" style={{ gap: 8 }}>
          <input type="text" value={draft.title} placeholder="what's the post?" onChange={(e) => set('title', e.target.value)} style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '1.05rem' }} />
          <div className="row wrap" style={{ gap: 6 }}>
            <select value={draft.clientId} onChange={(e) => set('clientId', e.target.value)} style={{ width: 'auto' }}>{state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
            <select value={draft.platform} onChange={(e) => set('platform', e.target.value)} style={{ width: 'auto' }}>{Object.keys(PLATFORMS).map((p) => <option key={p} value={p}>{p}</option>)}</select>
            <select value={draft.type} onChange={(e) => set('type', e.target.value)} style={{ width: 'auto' }}>{POST_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            <input type="date" value={draft.date} onChange={(e) => set('date', e.target.value)} style={{ width: 'auto' }} />
          </div>
        </div>
      </div>

      <Staple x={'50%'} y={6} r={-3} />
      <div className="mt" style={{ marginBottom: 8 }}><Dymo tilt={-.8}>Status</Dymo></div>
      <div className="row wrap" style={{ gap: 6 }}>
        {POST_STATUS.map((s) => <Btn key={s} size="sm" active={draft.status === s} onClick={() => set('status', s)}><Dot colour={STATUS_COLOUR[s] === 'cream2' ? 'var(--cream-2)' : STATUS_COLOUR[s]} />{s}</Btn>)}
      </div>

      <div className="mt" style={{ marginBottom: 8 }}><Dymo colour="blue" tilt={.7}>Caption draft</Dymo></div>
      <textarea value={draft.caption} placeholder="write it like you'd say it…" onChange={(e) => set('caption', e.target.value)} />

      <div className="row between mt">
        <div className="row" style={{ gap: 8 }}>
          {!isNew && <Btn size="sm" onClick={() => { dispatch({ type: 'post/remove', id: post.id }); onClose(); }}>Tear it up</Btn>}
          {draft.status === 'posted' && <Stamp colour="blue" size="sm" tilt={-6}>Posted</Stamp>}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="type muted">{fmt(draft.date, 'long')}</span>
          <Btn colour="red" onClick={save}>{isNew ? 'Stick it on' : 'Save'}</Btn>
        </div>
      </div>
      <div style={{ marginTop: 8 }}><Pill colour={client?.colour}>{client?.short}</Pill></div>
    </Sheet>
  );
}
