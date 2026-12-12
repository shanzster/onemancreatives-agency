import { useState } from 'react';
import { Paper, Ribbon, Tape, Sticky, Marquee, Polaroid, Stamp, Btn, Check, Pill, Platforms, Star, Heart, Paperclip, Scribble, Avatar, Dymo, Postage, PhotoCorners, MTape, CoffeeRing, Staple, DoodleArrow } from '../components/Scrap';
import PostChip from '../components/PostChip';
import { today, fmt, dueWord, tilt, COLOURS, POST_STATUS, LANES } from '../lib/util';

const TABS = ['overview', 'posts', 'tasks', 'notes'];
const NOTE_COLOURS = ['butter', 'pink', 'blue', 'mint', 'cream'];

export default function ClientDetail({ state, dispatch, clientId, openPost, setView }) {
  const [tab, setTab] = useState('overview');
  const [noteText, setNoteText] = useState('');
  const [noteColour, setNoteColour] = useState('butter');
  const c = state.clients.find((x) => x.id === clientId);
  if (!c) return <div className="hand big" style={{ color: 'var(--core)' }}>that folder went missing. <Btn onClick={() => setView('clients')}>back</Btn></div>;
  const t = today(); const month = t.slice(0, 7);
  const posts = state.posts.filter((p) => p.clientId === c.id).sort((a, b) => a.date.localeCompare(b.date));
  const tasks = state.tasks.filter((x) => x.clientId === c.id).sort((a, b) => a.due.localeCompare(b.due));
  const notes = state.notes.filter((n) => n.clientId === c.id);
  const done = posts.filter((p) => p.date.startsWith(month) && p.status === 'posted').length;
  const col = COLOURS[c.colour];

  return (
    <div>
      <div className="row" style={{ marginBottom: 18 }}>
        <Btn size="sm" onClick={() => setView('clients')}>← all clients</Btn>
      </div>

      {/* header: polaroid + name + contact card */}
      <div className="grid" style={{ gridTemplateColumns: '200px minmax(0, 1fr) 280px', gap: 26, alignItems: 'start' }}>
        <div className="rel">
          <Polaroid photo={`${col.pat} halftone`} tilt={-3} caption={<span>{c.short} ♡</span>} style={{ width: 200 }}>
            <PhotoCorners />
            <span className="initial" style={{ fontSize: '5.5rem' }}>{c.short[0]}</span>
            <Tape kind="check" x="50%" r={-4} w="90px" y="-8px" />
          </Polaroid>
          <Scribble size={46} colour="var(--butter)" style={{ position: 'absolute', right: -22, bottom: -14, transform: 'rotate(15deg)' }} />
        </div>
        <div style={{ paddingTop: 8 }}>
          <Ribbon size="lg" tilt={-1.5} colour={c.colour === 'red' ? 'cobalt' : ''}>{c.name}</Ribbon>
          <div className="row wrap" style={{ marginTop: 16, gap: 10, marginLeft: 6 }}>
            <span className="type" style={{ color: 'var(--core)', fontWeight: 700 }}>{c.industry}</span>
            <Platforms list={c.platforms} />
            {c.status === 'onboarding' && <Stamp size="sm" colour="blue" tilt={-6}>New client</Stamp>}
            {c.status === 'paused' && <Stamp size="sm" colour="ink" tilt={-6}>Paused</Stamp>}
            {c.status === 'active' && <Stamp size="sm" colour="blue" tilt={-6}>Active</Stamp>}
          </div>
          <div className="row wrap" style={{ marginTop: 14, gap: 10, marginLeft: 6 }}>
            <Sticky tilt={-1.5} style={{ fontSize: '1.15rem', padding: '18px 14px 10px', minWidth: 120 }}>
              <div className="caps" style={{ fontSize: '.58rem' }}>retainer</div>
              <div className="display" style={{ fontSize: '1.5rem', color: 'var(--red)' }}>₱{c.retainer.toLocaleString()}</div>
            </Sticky>
            <Sticky colour="pink" tilt={2} style={{ fontSize: '1.15rem', padding: '18px 14px 10px', minWidth: 120 }}>
              <div className="caps" style={{ fontSize: '.58rem' }}>this month</div>
              <div className="display" style={{ fontSize: '1.5rem', color: 'var(--cobalt)' }}>{done} / {c.postsTarget}</div>
            </Sticky>
            <Sticky colour="mint" tilt={-1} style={{ fontSize: '1.15rem', padding: '18px 14px 10px', minWidth: 120 }}>
              <div className="caps" style={{ fontSize: '.58rem' }}>with us since</div>
              <div className="display" style={{ fontSize: '1.5rem' }}>{fmt(c.since, 'month')}</div>
            </Sticky>
          </div>
        </div>
        <Paper className="index-card rel" style={{ padding: '44px 18px 16px', transform: 'rotate(1.5deg)' }}>
          <Paperclip size={44} style={{ position: 'absolute', left: 18, top: -14, zIndex: 5 }} />
          <Dymo style={{ position: 'absolute', top: 10, right: 16 }} tilt={1.5}>contact</Dymo>
          <Postage tilt={5} style={{ position: 'absolute', right: 14, top: 44 }}><Avatar client={c} size={52} square /></Postage>
          <div style={{ fontWeight: 700, fontSize: '1.05rem', lineHeight: '24px' }}>{c.contact}</div>
          <div className="type" style={{ lineHeight: '24px' }}>{c.role}</div>
          <div className="type" style={{ lineHeight: '24px' }}>{c.email}</div>
          <div className="type" style={{ lineHeight: '24px' }}>{c.phone}</div>
          <div className="row" style={{ marginTop: 10, gap: 6 }}>
            <Btn size="xs" colour="cobalt" onClick={() => (window.location.href = `mailto:${c.email}`)}>email</Btn>
            {c.status !== 'paused' ? <Btn size="xs" onClick={() => dispatch({ type: 'client/status', id: c.id, status: 'paused' })}>pause</Btn> : <Btn size="xs" colour="butter" onClick={() => dispatch({ type: 'client/status', id: c.id, status: 'active' })}>resume</Btn>}
          </div>
        </Paper>
      </div>

      {/* folder tabs */}
      <div className="tabs mt2">
        {TABS.map((x) => <Btn key={x} active={tab === x} onClick={() => setTab(x)} style={{ textTransform: 'capitalize' }}>{x}{x === 'tasks' && ` (${tasks.filter((k) => k.lane !== 'done').length})`}{x === 'posts' && ` (${posts.length})`}{x === 'notes' && ` (${notes.length})`}</Btn>)}
      </div>
      <Paper pad className="rel" style={{ padding: '26px 24px 28px', borderTopLeftRadius: 0 }}>
        <Staple x={'48%'} y={8} r={3} />
        <CoffeeRing size={190} style={{ position: 'absolute', right: 26, bottom: 8, zIndex: 0 }} />
        {tab === 'overview' && (
          <div className="grid rel" style={{ gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: 30 }}>
            <div className="col" style={{ gap: 22 }}>
              <Marquee style={{ marginTop: 8 }}>
                <div style={{ padding: '6px 4px' }}>
                  <Dymo tilt={-1}>brand voice</Dymo>
                  <div className="hand big" style={{ marginTop: 8 }}>{c.voice}</div>
                </div>
              </Marquee>
              <div className="rel">
                <div className="mb"><Dymo tilt={.8}>goals right now</Dymo></div>
                <Sticky colour="butter" tilt={-1}>{c.goals}</Sticky>
                <DoodleArrow size={54} colour="var(--core)" style={{ position: 'absolute', right: -16, top: -6, transform: 'rotate(100deg)', filter: 'drop-shadow(1px 1px 0 rgb(58 36 70 / .4))' }} />
              </div>
              <div>
                <div className="mb"><Dymo tilt={-.5}>hashtags</Dymo></div>
                <div className="row wrap" style={{ gap: 6 }}>{c.hashtags.map((h) => <Pill key={h} colour={c.colour}>{h}</Pill>)}</div>
              </div>
              <div>
                <div className="mb"><Dymo tilt={1}>brand colours</Dymo></div>
                <div className="row" style={{ gap: 10 }}>{c.brand.map((hex) => <span key={hex} className="row" style={{ gap: 6 }}><span style={{ width: 30, height: 30, background: hex, borderRadius: '8px 9px 8px 10px', boxShadow: 'var(--cut), var(--contact)' }} /><span className="type" style={{ fontSize: '.7rem' }}>{hex}</span></span>)}</div>
              </div>
            </div>
            <div className="col" style={{ gap: 14 }}>
              <div className="row between"><Dymo colour="blue" tilt={-1}>next up</Dymo><Btn size="xs" onClick={() => openPost('new', { clientId: c.id })}>+ post</Btn></div>
              {posts.filter((p) => p.date >= t && p.status !== 'posted').slice(0, 6).map((p) => (
                <div key={p.id} className="row" style={{ gap: 10 }}>
                  <span className="type muted" style={{ width: 52, flex: 'none' }}>{fmt(p.date)}</span>
                  <PostChip post={p} client={c} onClick={() => openPost(p.id)} full />
                </div>
              ))}
              <div style={{ marginTop: 10 }}><Dymo colour="red" tilt={.6}>open tasks</Dymo></div>
              {tasks.filter((x) => x.lane !== 'done').slice(0, 5).map((x) => (
                <div key={x.id} className="row" style={{ gap: 10 }}>
                  <Check on={false} label="done" onChange={() => dispatch({ type: 'task/move', id: x.id, lane: 'done' })} />
                  <span className="grow" style={{ fontWeight: 600 }}>{x.title}</span>
                  <span className="type muted" style={x.due < t ? { color: 'var(--red)', fontWeight: 700 } : {}}>{dueWord(x.due)}</span>
                </div>
              ))}
              {notes[0] && <Sticky colour={notes[0].colour} tilt={2} style={{ marginTop: 10, alignSelf: 'flex-end', maxWidth: 260 }}>{notes[0].text}</Sticky>}
            </div>
          </div>
        )}

        {tab === 'posts' && (
          <div>
            <div className="row between mb"><div className="hand big">{posts.length} posts on the roll</div><Btn colour="red" size="sm" onClick={() => openPost('new', { clientId: c.id })}>+ new post</Btn></div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 14 }}>
              {POST_STATUS.map((s) => (
                <Paper key={s} tight face="cream2" style={{ padding: '10px 8px 12px', minHeight: 140 }}>
                  <div className="caps" style={{ textAlign: 'center', marginBottom: 8 }}>{s} · {posts.filter((p) => p.status === s).length}</div>
                  <div className="col" style={{ gap: 5 }}>
                    {posts.filter((p) => p.status === s).map((p) => (
                      <div key={p.id}>
                        <div className="type faint" style={{ fontSize: '.62rem', marginLeft: 2 }}>{fmt(p.date)}</div>
                        <PostChip post={p} client={c} onClick={() => openPost(p.id)} full />
                      </div>
                    ))}
                  </div>
                </Paper>
              ))}
            </div>
          </div>
        )}

        {tab === 'tasks' && (
          <div className="col" style={{ gap: 6 }}>
            {tasks.length === 0 && <div className="hand big muted">no tasks. suspicious.</div>}
            {tasks.map((x) => (
              <div key={x.id} className="row" style={{ gap: 10, padding: '7px 8px', borderBottom: '1.5px dashed rgb(58 36 70 / .22)' }}>
                <Check on={x.lane === 'done'} label="done" onChange={() => dispatch({ type: 'task/move', id: x.id, lane: x.lane === 'done' ? 'todo' : 'done' })} />
                <span className={`grow ${x.lane === 'done' ? 'strike' : ''}`} style={{ fontWeight: 600 }}>{x.title}</span>
                {x.priority === 'high' && <Star size={16} />}
                <Pill colour={x.lane === 'review' ? 'pink' : x.lane === 'doing' ? 'butter' : x.lane === 'done' ? 'mint' : 'var(--cream-2)'}>{LANES.find((l) => l.id === x.lane)?.name}</Pill>
                <span className="type muted" style={x.due < t && x.lane !== 'done' ? { color: 'var(--red)', fontWeight: 700 } : {}}>{dueWord(x.due)}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'notes' && (
          <div>
            <div className="row top" style={{ gap: 14, marginBottom: 22 }}>
              <textarea value={noteText} placeholder="something to remember about them…" onChange={(e) => setNoteText(e.target.value)} style={{ flex: 1 }} />
              <div className="col" style={{ gap: 8 }}>
                <div className="row" style={{ gap: 5 }}>{NOTE_COLOURS.map((k) => <button key={k} type="button" aria-label={k} onClick={() => setNoteColour(k)} className="dot" style={{ width: 20, height: 20, background: k === 'blue' ? 'var(--cobalt-light)' : k === 'cream' ? 'var(--core)' : `var(--${k})`, border: 0, outline: noteColour === k ? '2.5px solid var(--ink)' : 'none', outlineOffset: 2, cursor: 'pointer' }} />)}</div>
                <Btn colour="red" onClick={() => { if (noteText.trim()) { dispatch({ type: 'note/add', note: { clientId: c.id, text: noteText.trim(), colour: noteColour } }); setNoteText(''); } }}>Stick it</Btn>
              </div>
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 22 }}>
              {notes.map((n) => (
                <Sticky key={n.id} colour={n.colour} tilt={tilt(n.id, 3.5)} className="pop" style={{ minHeight: 150, paddingTop: 28 }}>
                  <MTape colour={n.colour === 'cream' ? '' : 'cream'} tilt={tilt(n.id + 'mt', 5)} style={{ position: 'absolute', top: -11, left: 16, fontSize: '.95rem' }}>{fmt(n.date)}</MTape>
                  {n.text}
                  <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                    <button type="button" onClick={() => dispatch({ type: 'note/remove', id: n.id })} className="type faint" style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>tear off</button>
                  </div>
                </Sticky>
              ))}
            </div>
          </div>
        )}
        <Heart size={22} style={{ position: 'absolute', right: 14, bottom: 10, transform: 'rotate(-10deg)' }} />
      </Paper>
    </div>
  );
}
