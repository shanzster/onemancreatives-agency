import { Paper, Ribbon, Tape, Sticky, Marquee, NameTag, Polaroid, Btn, Check, Pill, Star, Smiley, Scribble, Heart, Torn, Meter, Stamp, Cutout, Headline, Dymo, Staple, Pin, PhotoCorners, MTape, Bang, PriceTag } from '../components/Scrap';
import PostChip from '../components/PostChip';
import StatCard from '../components/StatCard';
import { today, fmt, dueWord, weekStart, addDays, daysBetween, tilt, COLOURS, peso, invoiceState, cartInMonth, cartDue, shiftMonth } from '../lib/util';

export default function Desk({ state, dispatch, openClient, openPost, setView }) {
  const t = today();
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const active = state.clients.filter((c) => c.status !== 'paused');
  const month = t.slice(0, 7);
  const monthPosts = state.posts.filter((p) => p.date.startsWith(month));
  const posted = monthPosts.filter((p) => p.status === 'posted').length;
  const waiting = state.approvals.filter((a) => a.status === 'waiting');
  const due = state.tasks.filter((x) => x.lane !== 'done' && x.due <= t).sort((a, b) => a.due.localeCompare(b.due));
  const overdue = due.filter((x) => x.due < t).length;
  const next = state.tasks.filter((x) => x.lane !== 'done' && x.due > t).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
  const owed = state.invoices.filter((i) => i.month <= month && ['sent', 'late'].includes(invoiceState(i, t))).reduce((a, i) => a + i.amount, 0);
  const ws = weekStart(t);
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  // the wallet's week: bills and instalments due in the next 7 days (this month's and next month's), what comes in, who owes
  const wk = addDays(t, 7), m2 = shiftMonth(month, 1);
  const coming = [month, m2].flatMap((mo) => cartInMonth(state.cart || [], mo).map((x) => ({ x, mo, due: cartDue(x, mo), done: !!x.paid?.[mo] }))).filter((r) => !r.done && r.due <= wk).sort((a, b) => a.due.localeCompare(b.due));
  const owedMe = (state.ious || []).filter((x) => !x.paid), owedMeSum = owedMe.reduce((a, x) => a + x.amount, 0);
  const wSpent = (state.spends || []).filter((s) => s.kind === 'out' && s.date.startsWith(month)).reduce((a, s) => a + s.amount, 0), wOver = state.budget?.monthly > 0 && wSpent > state.budget.monthly;
  const walletUsed = (state.accounts?.length || 0) + (state.cart?.length || 0) + owedMe.length > 0;

  return (
    <div>
      <div className="view-head rel">
        <div>
          <Headline><Ribbon size="lg" tilt={-2}>Sean's</Ribbon><Cutout size="lg">desk</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 14, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            {fmt(t, 'long')} · <span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{due.length} thing{due.length === 1 ? '' : 's'} due</span>, {waiting.length} waiting on clients
          </div>
        </div>
        <div className="row" style={{ gap: 18, paddingRight: 10 }}>
          <Scribble size={54} colour="var(--butter)" style={{ transform: 'rotate(-12deg)' }} />
          <NameTag name="Sean" tilt={4} />
          <Smiley size={46} style={{ transform: 'rotate(10deg)' }} />
        </div>
      </div>

      {/* stats: four cards taped to the table */}
      <div className="grid g4">
        <StatCard n={active.length} label="clients on the desk" note={`${state.clients.length - active.length} paused`} tape="check" seed="s1" />
        <StatCard n={`${posted}/${monthPosts.length}`} label={`posts in ${fmt(t, 'month').split(' ')[0]}`} note="posted / planned" tape="blue" seed="s2" colour="red" />
        <StatCard n={waiting.length} label="waiting on sign-off" note={waiting.length ? `oldest: ${daysBetween(waiting.reduce((m, a) => (a.sent < m ? a.sent : m), t), t)} days` : 'inbox zero!'} tape="dots" seed="s3" onClick={() => setView('approvals')} />
        <StatCard n={overdue} label="overdue tasks" note={overdue ? 'ouch. go fix.' : 'nothing late. nice.'} tape="yellow" seed="s4" colour={overdue ? 'red' : 'cobalt'} onClick={() => setView('board')} />
      </div>

      <div className="grid mt2" style={{ gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)' }}>
        {/* left: today + this week */}
        <div className="col" style={{ gap: 26 }}>
          <Paper pad className="rel rise d1" style={{ paddingTop: 26 }}>
            <Tape kind="check" x="12%" r={-5} w="96px" />
            <Star size={26} style={{ position: 'absolute', right: 16, top: -10, transform: 'rotate(18deg)', zIndex: 5 }} />
            <div className="row between mb">
              <Ribbon size="sm" tilt={-1.5}>Due today{overdue ? ' + late' : ''}</Ribbon>
              <Btn size="sm" onClick={() => setView('board')}>the board →</Btn>
            </div>
            {due.length === 0 && <div className="hand big muted" style={{ padding: '10px 4px' }}>nothing due. go touch grass. 🌱</div>}
            <div className="col" style={{ gap: 6 }}>
              {due.map((x) => (
                <div key={x.id} className="row" style={{ gap: 10, padding: '7px 8px', borderBottom: '1.5px dashed rgb(58 36 70 / .22)' }}>
                  <Check on={false} label="done" onChange={() => dispatch({ type: 'task/move', id: x.id, lane: 'done' })} />
                  <span className="grow" style={{ fontWeight: 600 }}>{x.title}</span>
                  <Pill colour={byId[x.clientId]?.colour}>{byId[x.clientId]?.short}</Pill>
                  <span className={`type ${x.due < t ? '' : 'muted'}`} style={x.due < t ? { color: 'var(--red)', fontWeight: 700 } : {}}>{dueWord(x.due)}</span>
                </div>
              ))}
            </div>
            {next.length > 0 && (
              <>
                <div style={{ margin: '18px 0 8px' }}><Dymo colour="cream" tilt={-1}>Up next</Dymo></div>
                <div className="col" style={{ gap: 4 }}>
                  {next.map((x) => (
                    <div key={x.id} className="row muted" style={{ gap: 10, padding: '3px 8px', fontSize: '.9rem' }}>
                      <span className="dot" style={{ background: COLOURS[byId[x.clientId]?.colour]?.bg }} />
                      <span className="grow">{x.title}</span>
                      <span className="type">{dueWord(x.due)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Paper>

          <div className="rel rise d2">
            <div className="row between" style={{ marginBottom: 12, padding: '0 4px' }}>
              <Ribbon size="sm" colour="cobalt" tilt={1}>This week's posts</Ribbon>
              <Btn size="sm" onClick={() => setView('calendar')}>full calendar →</Btn>
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 8 }}>
              {week.map((d, i) => {
                const posts = state.posts.filter((p) => p.date === d);
                return (
                  <Paper key={d} tight face={d === t ? 'butter-light' : undefined} style={{ padding: '8px 6px 10px', minHeight: 120, transform: `rotate(${tilt(d, 1.2)}deg)` }}>
                    {d === t && <Pin colour="blue" />}
                    <div className="type" style={{ fontWeight: 700, textAlign: 'center', marginBottom: 6, color: d === t ? 'var(--red)' : undefined }}>{fmt(d, 'dow')}</div>
                    <div className="col" style={{ gap: 4 }}>
                      {posts.map((p) => <PostChip key={p.id} post={p} client={byId[p.clientId]} onClick={() => openPost(p.id)} full wrap compact />)}
                      {posts.length === 0 && <div className="hand faint" style={{ textAlign: 'center', fontSize: '1rem' }}>—</div>}
                    </div>
                    {i === 6 && <Heart size={16} style={{ position: 'absolute', right: -6, bottom: -6 }} />}
                  </Paper>
                );
              })}
            </div>
          </div>
        </div>

        {/* right: clients, approvals, mood */}
        <div className="col" style={{ gap: 26 }}>
          <div className="rel rise d3">
            <div className="row between" style={{ marginBottom: 14, padding: '0 4px' }}>
              <Ribbon size="sm" tilt={-1}>Clients</Ribbon>
              <Btn size="sm" onClick={() => setView('clients')}>all {state.clients.length} →</Btn>
            </div>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14 }}>
              {active.map((c) => {
                const open = state.tasks.filter((x) => x.clientId === c.id && x.lane !== 'done').length;
                return (
                  <button key={c.id} type="button" className="client-card" onClick={() => openClient(c.id)} style={{ background: 'none', border: 0, padding: 0, '--tilt': `${tilt(c.id, 3)}deg` }}>
                    <Polaroid photo={`${COLOURS[c.colour].pat} halftone`} tilt={tilt(c.id, 3)} caption={<span>{c.short}<br /><span className="type muted" style={{ fontSize: '.68rem' }}>{open} open · {state.posts.filter((p) => p.clientId === c.id && p.date.startsWith(month) && p.status === 'posted').length}/{c.postsTarget}</span></span>}>
                      <PhotoCorners />
                      <span className="initial">{c.short[0]}</span>
                      {c.status === 'onboarding' && <Stamp size="sm" colour="blue" tilt={-14} style={{ position: 'absolute', left: 6, top: 8 }}>New</Stamp>}
                    </Polaroid>
                  </button>
                );
              })}
            </div>
          </div>

          <Torn seed={3} face="cream" className="rise d4" innerStyle={{ padding: '26px 20px 24px' }}>
            <Tape kind="red" x="50%" r={2} w="70px" y="-6px" style={{ zIndex: 6 }} />
            <Staple x={14} y={10} r={-18} />
            <div className="row between mb">
              <Ribbon size="sm" colour="ink" tilt={1.5}>Waiting on</Ribbon>
              <Btn size="sm" onClick={() => setView('approvals')}>chase →</Btn>
            </div>
            {waiting.length === 0 && <div className="hand big muted">everyone signed off. miracle.</div>}
            <div className="col" style={{ gap: 8 }}>
              {waiting.map((a) => (
                <div key={a.id} className="row top" style={{ gap: 10 }}>
                  <span className="dot" style={{ background: COLOURS[byId[a.clientId]?.colour]?.bg, marginTop: 5 }} />
                  <div className="grow">
                    <div style={{ fontWeight: 600, lineHeight: 1.2 }}>{a.title}</div>
                    <div className="type muted" style={{ fontSize: '.72rem' }}>{byId[a.clientId]?.contact} · sent {fmt(a.sent)} · <span style={{ color: daysBetween(a.sent, t) > 3 ? 'var(--red)' : undefined, fontWeight: 700 }}>{daysBetween(a.sent, t)}d</span></div>
                  </div>
                  {daysBetween(a.sent, t) > 3 && <Bang style={{ fontSize: '1.3rem', marginTop: 2 }}>!!</Bang>}
                </div>
              ))}
            </div>
          </Torn>

          {walletUsed && (
            <Paper pad className="rel rise d5">
              <div className="row between mb">
                <Ribbon size="sm" colour="cobalt" tilt={-1}>Money this week</Ribbon>
                <span className="row" style={{ gap: 6 }}><Btn size="sm" onClick={() => setView('cart')}>the cart →</Btn><Btn size="sm" onClick={() => setView('wallet')}>the wallet →</Btn></span>
              </div>
              {coming.length === 0 && !wOver && <div className="hand big muted">no bills in the next 7 days.</div>}
              <div className="col" style={{ gap: 7 }}>
                {coming.map((r) => {
                  const late = r.due < t, inc = r.x.kind === 'income';
                  return (
                    <div key={`${r.x.id}-${r.mo}`} className="row between" style={{ gap: 10 }}>
                      <span className="row" style={{ gap: 8, minWidth: 0 }}>
                        <span className="type" style={{ fontSize: '.66rem', fontWeight: 700, color: late ? 'var(--red)' : 'var(--ink-soft)', flex: 'none', width: 72 }}>{dueWord(r.due)}</span>
                        <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inc ? `${r.x.name} comes in` : r.x.kind === 'spay' ? `SPay: ${r.x.name}` : r.x.name}</span>
                      </span>
                      <span className="type" style={{ fontWeight: 700, fontSize: '.8rem', color: inc ? 'var(--mint-deep)' : late ? 'var(--red)' : 'inherit', flex: 'none' }}>{inc ? '+' : ''}{peso(r.x.amount)}</span>
                    </div>
                  );
                })}
              </div>
              {(owedMeSum > 0 || wOver) && <div className="hand" style={{ fontSize: '1.05rem', marginTop: 10 }}>
                {owedMeSum > 0 && <span>{peso(owedMeSum)} owed to you by {new Set(owedMe.map((x) => x.who)).size} {new Set(owedMe.map((x) => x.who)).size === 1 ? 'person' : 'people'}. </span>}
                {wOver && <span style={{ color: 'var(--red)' }}>over the month's budget by {peso(wSpent - state.budget.monthly)}.</span>}
              </div>}
            </Paper>
          )}

          <div className="row top rise d6" style={{ gap: 18, alignItems: 'flex-start' }}>
            <Sticky tilt={-2.5} style={{ flex: 1, paddingTop: 26 }}>
              <MTape colour="cream" tilt={-3} style={{ position: 'absolute', top: -12, left: 18 }}>this month</MTape>
              {state.clients.filter((c) => c.status === 'active').map((c) => {
                const n = state.posts.filter((p) => p.clientId === c.id && p.date.startsWith(month) && p.status === 'posted').length;
                return <div key={c.id} className="row between" style={{ gap: 8, fontSize: '1.1rem', lineHeight: 1.3 }}><span>{c.short}</span><Meter done={n} total={c.postsTarget} colour={c.colour === 'red' ? 'red' : c.colour === 'cobalt' ? 'blue' : ''} /></div>;
              })}
              <button type="button" onClick={() => setView('money')} className="row between" style={{ background: 'none', border: 0, padding: 0, marginTop: 10, width: '100%', cursor: 'pointer', font: 'inherit', color: 'inherit', fontSize: '1.1rem' }}>
                <span>{owed ? 'still owed:' : 'all paid up'}</span>
                <PriceTag tilt={-2} style={owed ? { color: 'var(--red)' } : undefined}>{owed ? peso(owed) : '₱0'}</PriceTag>
              </button>
            </Sticky>
            <Marquee style={{ flex: 'none', width: 150 }}>
              <Sticky colour="blue" tilt={1.5} style={{ fontSize: '1.15rem', color: 'var(--core)' }}>
                8 months into actual adult life. still freelancing. still winning. ★
              </Sticky>
            </Marquee>
          </div>
        </div>
      </div>
    </div>
  );
}

