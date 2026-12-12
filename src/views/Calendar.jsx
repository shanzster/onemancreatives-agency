import { useState } from 'react';
import { Paper, Ribbon, Btn, Dot, Star, Sticky, Cutout, Headline, Dymo, Ticket, MTape } from '../components/Scrap';
import PostChip from '../components/PostChip';
import { today, isoOf, monthName, POST_STATUS } from '../lib/util';

const DOWS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const STATUS_HINT = { idea: '· idea', drafting: '✎ drafting', review: '? with client', scheduled: '◷ scheduled', posted: '✓ posted' };

export default function Calendar({ state, openPost }) {
  const t = today();
  const [ym, setYm] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [filter, setFilter] = useState('all');
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));

  const first = new Date(ym.y, ym.m, 1);
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(ym.y, ym.m, 1 - offset + i); return { iso: isoOf(d), out: d.getMonth() !== ym.m }; });
  const rows = cells.slice(35).some((c) => !c.out) ? 6 : 5;
  const shown = cells.slice(0, rows * 7);
  const posts = state.posts.filter((p) => filter === 'all' || p.clientId === filter);
  const monthKey = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`;
  const monthPosts = posts.filter((p) => p.date.startsWith(monthKey));
  const move = (n) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  return (
    <div>
      <div className="view-head">
        <div className="row" style={{ gap: 14 }}>
          <Btn size="sm" onClick={() => move(-1)} aria-label="Previous month">←</Btn>
          <Headline style={{ gap: 12 }}><Cutout>{monthName(ym.m)}</Cutout><Ribbon size="sm" tilt={2} colour="cobalt">{ym.y}</Ribbon></Headline>
          <Btn size="sm" onClick={() => move(1)} aria-label="Next month">→</Btn>
          <Btn size="sm" onClick={() => { const d = new Date(); setYm({ y: d.getFullYear(), m: d.getMonth() }); }}>today</Btn>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <Btn size="sm" active={filter === 'all'} onClick={() => setFilter('all')}>All</Btn>
          {state.clients.map((c) => <Btn key={c.id} size="sm" active={filter === c.id} onClick={() => setFilter(c.id)}><Dot colour={c.colour} />{c.short}</Btn>)}
          <Btn size="sm" colour="red" onClick={() => openPost('new', { date: t, clientId: filter === 'all' ? undefined : filter })}>+ post</Btn>
        </div>
      </div>

      <Paper pad className="rel spiral" style={{ padding: '26px 18px 18px', marginTop: 8 }}>
        <Star size={26} style={{ position: 'absolute', left: -10, bottom: 30, transform: 'rotate(-15deg)', zIndex: 5 }} />
        <div className="cal">
          {DOWS.map((d, i) => <div key={d} className="dow"><Dymo colour={i > 4 ? 'red' : ''} tilt={((i * 7) % 5 - 2) * .6}>{d}</Dymo></div>)}
          {shown.map(({ iso, out }) => {
            const list = posts.filter((p) => p.date === iso);
            const isToday = iso === t;
            return (
              <Paper key={iso} tight face={isToday ? 'butter-light' : out ? 'cream2' : 'core'} className={`day ${out ? 'out' : ''} ${isToday ? 'today' : ''}`}>
                <div className="row between" style={{ gap: 4 }}>
                  <span className="n" style={isToday ? { color: 'var(--red)' } : undefined}>{Number(iso.slice(8))}</span>
                  <button type="button" className="faint" aria-label={`Add post on ${iso}`} onClick={() => openPost('new', { date: iso, clientId: filter === 'all' ? undefined : filter })} style={{ background: 'none', border: 0, fontFamily: 'var(--font-type)', fontWeight: 700, cursor: 'pointer', padding: '0 4px', fontSize: '.95rem' }}>+</button>
                </div>
                {list.map((p) => <PostChip key={p.id} post={p} client={byId[p.clientId]} onClick={() => openPost(p.id)} full wrap />)}
              </Paper>
            );
          })}
        </div>
      </Paper>

      <div className="row top wrap mt" style={{ gap: 18, alignItems: 'flex-start' }}>
        <Sticky tilt={-1.5} style={{ fontSize: '1.05rem', padding: '22px 14px 12px' }}>
          <MTape colour="cream" tilt={-3} style={{ position: 'absolute', top: -10, left: 14, fontSize: '.95rem' }}>marks</MTape>
          <div className="row wrap" style={{ gap: 12 }}>{POST_STATUS.map((s) => <span key={s} className="type">{STATUS_HINT[s]}</span>)}</div>
        </Sticky>
        <Ticket stub="admit one" stubColour="red" face="core" tilt={1.2}>
          <div>
            <div className="display" style={{ fontSize: '1.5rem', lineHeight: 1, color: 'var(--cobalt)' }}>{monthPosts.length} posts this month</div>
            <div className="type muted" style={{ marginTop: 4 }}>{monthPosts.filter((p) => p.status === 'posted').length} out the door · {monthPosts.filter((p) => p.status === 'review').length} with clients</div>
          </div>
        </Ticket>
        <Sticky colour="pink" tilt={-2} style={{ fontSize: '1.05rem', padding: '22px 14px 12px' }}>
          <MTape colour="cream" tilt={2} style={{ position: 'absolute', top: -10, left: 14, fontSize: '.95rem' }}>by client</MTape>
          {state.clients.map((c) => { const n = monthPosts.filter((p) => p.clientId === c.id).length; return n ? <div key={c.id} className="row" style={{ gap: 6 }}><Dot colour={c.colour} />{c.short}: {n}</div> : null; })}
        </Sticky>
      </div>
    </div>
  );
}
