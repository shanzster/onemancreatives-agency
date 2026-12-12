import { Paper, Ribbon, Tape, Sticky, Btn, Stamp, Avatar, Pill, Marquee, Heart, Cutout, Headline, Postage, Circled, Ticket, Staple, Dymo, CoffeeRing } from '../components/Scrap';
import { today, fmt, daysBetween, tilt } from '../lib/util';

export default function Approvals({ state, dispatch, openClient }) {
  const t = today();
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const waiting = state.approvals.filter((a) => a.status === 'waiting').sort((a, b) => a.sent.localeCompare(b.sent));
  const signed = state.approvals.filter((a) => a.status !== 'waiting').sort((a, b) => b.sent.localeCompare(a.sent));

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Cutout size="lg">approvals</Cutout><Ribbon size="sm" tilt={3}>sign here ✎</Ribbon></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{waiting.length} waiting on a yes · {signed.filter((a) => a.status === 'approved').length} approved · {signed.filter((a) => a.status === 'changes').length} sent back</div>
        </div>
        <Sticky colour="pink" tilt={2} style={{ fontSize: '1.1rem', maxWidth: 260 }}>rule: no reply in 3 days = one friendly nudge, then a call.</Sticky>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: 28, alignItems: 'start' }}>
        <div className="col" style={{ gap: 20 }}>
          {waiting.length === 0 && <Paper pad className="rel" style={{ minHeight: 160 }}><CoffeeRing size={150} style={{ position: 'absolute', right: 20, top: 10 }} /><div className="hand big muted">inbox zero. frame this moment.</div></Paper>}
          {waiting.map((a, i) => {
            const c = byId[a.clientId]; const days = daysBetween(a.sent, t);
            const card = (
              <Paper pad className={`rel rise d${(i % 5) + 1}`} style={{ paddingTop: 28, transform: `rotate(${tilt(a.id, 1.2)}deg)` }}>
                <Tape kind={['check', 'blue', 'dots'][i % 3]} x={`${20 + (i * 23) % 55}%`} r={tilt(a.id + 't', 7)} w="86px" />
                <Staple x={12} y={10} r={tilt(a.id + 'st', 25)} />
                <div className="row top" style={{ gap: 16 }}>
                  <button type="button" onClick={() => openClient(c.id)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><Postage tilt={tilt(a.id + 'a', 5)}><Avatar client={c} size={58} square /></Postage></button>
                  <div className="grow">
                    <div style={{ fontWeight: 700, fontSize: '1.1rem', lineHeight: 1.2 }}>{a.title}</div>
                    <div className="type muted" style={{ marginTop: 4 }}>{c.short} · {c.contact} · sent {fmt(a.sent)}</div>
                    {a.note && <div className="hand" style={{ fontSize: '1.15rem', marginTop: 6 }}>“{a.note}”</div>}
                  </div>
                  <div style={{ textAlign: 'center', flex: 'none' }}>
                    <div className="num" style={{ color: days > 3 ? 'var(--red)' : 'var(--cobalt)' }}>{days > 3 ? <Circled seed={a.id}>{days}</Circled> : days}</div>
                    <div style={{ marginTop: 6 }}><Dymo colour={days > 3 ? 'red' : ''} tilt={tilt(a.id + 'd', 2)}>days</Dymo></div>
                  </div>
                </div>
                <div className="row" style={{ gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
                  <Btn size="sm" onClick={() => (window.location.href = `mailto:${c.email}?subject=${encodeURIComponent('Quick nudge: ' + a.title)}`)}>nudge {c.contact.split(' ')[0]}</Btn>
                  <Btn size="sm" onClick={() => dispatch({ type: 'approval/set', id: a.id, status: 'changes' })}>sent back</Btn>
                  <Btn size="sm" colour="cobalt" onClick={() => dispatch({ type: 'approval/set', id: a.id, status: 'approved' })}>approved ✓</Btn>
                </div>
              </Paper>
            );
            return days > 3 ? <Marquee red key={a.id} cursor={false}>{card}</Marquee> : <div key={a.id}>{card}</div>;
          })}
        </div>

        <div className="col" style={{ gap: 16 }}>
          <Ribbon size="sm" colour="cobalt" tilt={1}>Signed off</Ribbon>
          {signed.map((a) => {
            const c = byId[a.clientId];
            return (
              <Ticket key={a.id} stub={a.status === 'approved' ? 'ok' : 'redo'} stubColour={a.status === 'approved' ? 'blue' : 'red'} face={a.status === 'approved' ? 'core' : 'cream2'} tilt={tilt(a.id, 1.5)}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row" style={{ gap: 10 }}>
                    <Pill colour={c.colour}>{c.short}</Pill>
                    <span className="grow" style={{ fontWeight: 600, fontSize: '.92rem' }}>{a.title}</span>
                    <Stamp size="sm" colour={a.status === 'approved' ? 'blue' : ''} tilt={tilt(a.id + 's', 10)}>{a.status === 'approved' ? 'Approved' : 'Revise'}</Stamp>
                  </div>
                  <div className="row between" style={{ marginTop: 6 }}>
                    <span className="type faint" style={{ fontSize: '.68rem' }}>sent {fmt(a.sent)}</span>
                    <button type="button" className="type faint" onClick={() => dispatch({ type: 'approval/set', id: a.id, status: 'waiting' })} style={{ background: 'none', border: 0, fontSize: '.65rem', cursor: 'pointer' }}>undo</button>
                  </div>
                </div>
              </Ticket>
            );
          })}
          <Heart size={30} style={{ alignSelf: 'flex-end', transform: 'rotate(-12deg)', marginRight: 10 }} />
        </div>
      </div>
    </div>
  );
}
