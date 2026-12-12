// The ledger: retainer invoices by month, one-off commissions, an expenses receipt, and the year in paper bars.
import { useState } from 'react';
import { Paper, Ribbon, Btn, Dot, Pill, Stamp, Sticky, Star, Cutout, Headline, Dymo, Staple, Tape, Ticket, MTape, Postage, Bang, Heart } from '../components/Scrap';
import StatCard from '../components/StatCard';
import Analytics from './MoneyCharts';
import { today, fmt, dueWord, tilt, peso, monthKey, monthLabel, shiftMonth, invoiceState, COMMISSION_STATUS, EXPENSE_CATS, daysBetween } from '../lib/util';

const INV_STAMP = { draft: ['Draft', 'ink'], sent: ['Sent', 'blue'], late: ['Late', ''], paid: ['Paid', 'blue'] };
const JOB_FACE = { quoted: 'cream2', booked: 'butter-light', 'in progress': 'pink', delivered: 'cobalt-light', paid: 'mint' };
const JOB_STUB = { quoted: '', booked: 'blue', 'in progress': 'red', delivered: 'blue', paid: 'blue' };
const CAT_WORD = { software: 'subs', ads: 'ads', gear: 'gear', travel: 'travel', other: 'misc' };
const sum = (list, f = (x) => x.amount) => list.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export default function Money({ state, dispatch, openClient, openInvoice }) {
  const t = today();
  const [month, setMonth] = useState(monthKey(t));
  const [tab, setTab] = useState('ledger');   // the ledger (invoices, jobs, the receipt) or the charts
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const isNow = month === monthKey(t);

  /* this month's numbers: retainers invoiced, plus commissions paid or due in the month */
  const invs = state.invoices.filter((i) => i.month === month).sort((a, b) => a.number.localeCompare(b.number));
  const jobs = state.commissions;
  const jobsPaid = jobs.filter((j) => j.status === 'paid' && (j.paidOn || j.due).startsWith(month));
  const jobsOpen = jobs.filter((j) => j.status !== 'paid');
  const jobsDue = jobsOpen.filter((j) => j.due.startsWith(month));
  const billed = sum(invs) + sum(jobsPaid, (j) => j.fee) + sum(jobsDue, (j) => j.fee);
  const collected = sum(invs.filter((i) => i.status === 'paid')) + sum(jobsPaid, (j) => j.fee) + sum(jobsOpen.filter((j) => j.booked?.startsWith(month)), (j) => j.deposit);
  const owedInv = state.invoices.filter((i) => i.month <= month && ['sent', 'late'].includes(invoiceState(i, t)));
  const owed = sum(owedInv) + sum(jobsOpen.filter((j) => j.status === 'delivered'), (j) => j.fee - j.deposit);
  const late = state.invoices.filter((i) => invoiceState(i, t) === 'late');
  const exps = state.expenses.filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const spent = sum(exps);
  const rebill = sum(exps.filter((e) => e.rebillTo));
  const missing = state.clients.filter((c) => c.status !== 'paused' && !invs.some((i) => i.clientId === c.id));
  const invPaid = invs.filter((i) => i.status === 'paid');
  const invOut = invs.filter((i) => i.status === 'sent');

  /* the year */
  const year = month.slice(0, 4);
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const series = months.map((m) => {
    const mi = state.invoices.filter((i) => i.month === m);
    const mj = jobs.filter((j) => j.status === 'paid' && (j.paidOn || j.due).startsWith(m));
    const got = sum(mi.filter((i) => i.status === 'paid')) + sum(mj, (j) => j.fee);
    const due = sum(mi.filter((i) => i.status === 'sent'));
    return { m, got, due, out: sum(state.expenses.filter((e) => e.date.startsWith(m))) };
  });
  const peak = Math.max(1, ...series.map((s) => s.got + s.due));
  const ytd = series.filter((s) => s.m <= monthKey(t));

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Cutout size="lg">money</Cutout><Ribbon size="sm" colour="cobalt" tilt={2}>the ledger</Ribbon></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 14, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            {monthLabel(month)}: <span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{peso(collected)} in</span>, {peso(owed)} still owed, {peso(spent)} out
          </div>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <Btn size="sm" active={tab === 'ledger'} onClick={() => setTab('ledger')}>the ledger</Btn>
          <Btn size="sm" active={tab === 'charts'} onClick={() => setTab('charts')}>the charts</Btn>
          <span style={{ width: 8 }} />
          <Btn size="sm" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">←</Btn>
          <Ribbon size="sm" colour="ink" tilt={-1}>{monthLabel(month)}</Ribbon>
          <Btn size="sm" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">→</Btn>
          {!isNow && <Btn size="sm" onClick={() => setMonth(monthKey(t))}>this month</Btn>}
        </div>
      </div>

      {tab === 'charts' && <Analytics state={state} month={month} byId={byId} openClient={openClient} setMonth={(m) => { setMonth(m); setTab('ledger'); }} />}
      {tab === 'ledger' && <>
      <div className="grid g4">
        <StatCard n={peso(billed, true)} label="billed" note={`${plural(invs.length, 'invoice')} · ${plural(jobsPaid.length + jobsDue.length, 'job')}`} tape="check" seed="m1" small />
        <StatCard n={peso(collected, true)} label="collected" note={`${Math.round(billed ? (collected / billed) * 100 : 0)}% of what's billed`} tape="blue" seed="m2" colour="mint" small />
        <StatCard n={peso(owed, true)} label="still owed" note={late.length ? `${plural(late.length, 'invoice')} late. chase.` : owed ? 'sent, not late yet' : 'everyone paid. frame it.'} tape="dots" seed="m3" colour={late.length ? 'red' : 'cobalt'} small />
        <StatCard n={peso(spent, true)} label="out the door" note={rebill ? `${peso(rebill)} to bill back` : `net ${peso(collected - spent)}`} tape="yellow" seed="m4" small />
      </div>

      <div className="grid mt2" style={{ gridTemplateColumns: 'minmax(0, 1.45fr) minmax(0, 1fr)', gap: 28, alignItems: 'start' }}>
        {/* ---------- left: the ledger + commissions ---------- */}
        <div className="col" style={{ gap: 28 }}>
          <Paper className="ledger rel rise d1" style={{ padding: '30px 0 0' }}>
            <Tape kind="check" x="14%" r={-5} w="96px" />
            <Staple x={'60%'} y={10} r={4} />
            <div className="row between" style={{ padding: '0 16px 10px 72px' }}>
              <Ribbon size="sm" tilt={-1.5}>Retainers</Ribbon>
              <div className="row" style={{ gap: 6 }}>
                {missing.length > 0 && <Btn size="sm" colour="red" onClick={() => dispatch({ type: 'invoice/month', month })}>invoice everyone ({missing.length})</Btn>}
                <Btn size="sm" onClick={() => { dispatch({ type: 'invoice/new' }); setTimeout(() => openInvoice('latest'), 0); }}>+ blank invoice</Btn>
              </div>
            </div>
            <div className="ledger-row head">
              <Dymo colour="cream" tilt={-.5}>client</Dymo><Dymo colour="cream" tilt={.6}>invoice</Dymo><Dymo colour="cream" tilt={-.4} style={{ justifySelf: 'end' }}>amount</Dymo><Dymo colour="cream" tilt={.5}>status</Dymo><span />
            </div>
            {invs.map((inv) => {
              const c = byId[inv.clientId]; const st = invoiceState(inv, t); const [word, col] = INV_STAMP[st];
              return (
                <div key={inv.id} className="ledger-row">
                  <button type="button" onClick={() => c && openClient(c.id)} className="row" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', gap: 8, textAlign: 'left', minWidth: 0, font: 'inherit', color: 'inherit' }}>
                    <Dot colour={c?.colour} />
                    <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c?.name || '—'}</span>
                  </button>
                  <div>
                    <button type="button" className="type" onClick={() => openInvoice(inv.id)} title="Open the invoice" style={{ fontWeight: 700, background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'var(--cobalt)', textDecoration: 'underline', textDecorationStyle: 'dotted', font: 'inherit', fontFamily: 'var(--font-type)' }}>#{inv.serial} · {inv.number}</button>
                    <div className="type faint" style={{ fontSize: '.66rem' }}>{st === 'paid' ? `paid ${fmt(inv.paid)}` : st === 'draft' ? 'not sent' : `due ${fmt(inv.due)}`}</div>
                  </div>
                  <div className="amt">{peso(inv.amount)}</div>
                  <div className="row" style={{ gap: 4 }}>
                    <Stamp size="sm" colour={col} tilt={tilt(inv.id, 9)} style={st === 'draft' ? { opacity: .45 } : undefined}>{word}</Stamp>
                    {st === 'late' && <Bang style={{ fontSize: '1.2rem' }}>{daysBetween(inv.due, t)}d</Bang>}
                  </div>
                  <div className="acts">
                    {st === 'draft' && <Btn size="xs" colour="cobalt" onClick={() => dispatch({ type: 'invoice/set', id: inv.id, status: 'sent' })}>send{c ? ` to ${c.contact.split(' ')[0]}` : ''}</Btn>}
                    {(st === 'sent' || st === 'late') && <Btn size="xs" onClick={() => (window.location.href = `mailto:${c?.email}?subject=${encodeURIComponent(`${inv.number}: friendly nudge`)}`)}>nudge</Btn>}
                    {(st === 'sent' || st === 'late') && <Btn size="xs" colour="butter" onClick={() => dispatch({ type: 'invoice/set', id: inv.id, status: 'paid' })}>paid ✓</Btn>}
                    {st === 'paid' && <Btn size="xs" onClick={() => dispatch({ type: 'invoice/set', id: inv.id, status: 'sent' })}>undo</Btn>}
                    {st === 'draft' && <button type="button" className="type faint" onClick={() => dispatch({ type: 'invoice/remove', id: inv.id })} style={{ background: 'none', border: 0, fontSize: '.65rem', cursor: 'pointer' }}>bin</button>}
                  </div>
                </div>
              );
            })}
            {missing.map((c) => (
              <div key={c.id} className="ledger-row" style={{ minHeight: 44 }}>
                <span className="row muted" style={{ gap: 8 }}><Dot colour={c.colour} /><span style={{ fontWeight: 600 }}>{c.name}</span></span>
                <span className="hand faint" style={{ fontSize: '1rem' }}>no invoice yet</span>
                <div className="amt muted" style={{ fontWeight: 400 }}>{peso(c.retainer)}</div>
                <span />
                <div className="acts"><Btn size="xs" onClick={() => dispatch({ type: 'invoice/draft', clientId: c.id, month })}>draft it</Btn></div>
              </div>
            ))}
            {invs.length === 0 && missing.length === 0 && <div className="hand big muted" style={{ padding: '18px 16px 18px 72px' }}>nothing on the books for {monthLabel(month)}.</div>}
            <div className="ledger-row total" style={{ minHeight: 63, marginTop: 6 }}>
              <span className="display" style={{ fontSize: '1.1rem' }}>Total</span>
              <span className="type muted" style={{ fontSize: '.7rem' }}>{invPaid.length}/{invs.length} paid</span>
              <div className="amt big">{peso(sum(invs))}</div>
              <span className="type" style={{ fontWeight: 700, color: 'var(--mint-deep)' }}>{peso(sum(invPaid))} in</span>
              <span className="type" style={{ fontWeight: 700, color: invOut.length ? 'var(--red)' : 'var(--ink-faint)', textAlign: 'right' }}>{peso(sum(invOut))} out there</span>
            </div>
          </Paper>

          <Commissions state={state} dispatch={dispatch} byId={byId} openClient={openClient} month={month} />
        </div>

        {/* ---------- right: receipt + the year ---------- */}
        <div className="col" style={{ gap: 28 }}>
          <Receipt exps={exps} spent={spent} rebill={rebill} month={month} byId={byId} dispatch={dispatch} clients={state.clients} />

          <Paper pad className="rel rise d3" style={{ paddingTop: 28 }}>
            <Tape kind="blue" x="80%" r={5} w="80px" />
            <Star size={24} style={{ position: 'absolute', left: -8, top: -8, transform: 'rotate(-12deg)', zIndex: 5 }} />
            <div className="row between mb" style={{ alignItems: 'flex-start' }}>
              <Ribbon size="sm" colour="cobalt" tilt={-1}>{year} so far</Ribbon>
              <div className="legend type" style={{ fontSize: '.7rem', fontWeight: 700, paddingTop: 6 }}>
                <span><i className="sw" style={{ background: 'var(--cobalt)' }} />collected</span>
                <span><i className="sw" style={{ background: 'var(--red)' }} />still owed</span>
              </div>
            </div>
            <div className="bars" role="img" aria-label={`Income by month, ${year}: ${series.map((s) => `${monthLabel(s.m, true)} ${peso(s.got)} collected, ${peso(s.due)} owed`).join('; ')}`}>
              {series.map((s) => {
                const label = s.m === monthKey(t) || (s.got + s.due === peak && peak > 1);
                const owedTop = s.due > 0;
                return (
                  <div key={s.m} className={`bar ${s.m === month ? 'cur' : ''}`} title={`${monthLabel(s.m)}: ${peso(s.got)} collected${s.due ? `, ${peso(s.due)} still owed` : ''}, ${peso(s.out)} spent`} onClick={() => setMonth(s.m)} style={{ cursor: 'pointer' }}>
                    {label && (s.got + s.due) > 0 && <span className="lbl">{peso(s.got + s.due, true)}</span>}
                    {owedTop && <i className="owed top" style={{ height: `${(s.due / peak) * 100}%` }} />}
                    <i className={`got ${owedTop ? '' : 'top'}`} style={{ height: `${(s.got / peak) * 100}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="bars-x">{series.map((s) => <span key={s.m} className={s.m === month ? 'cur' : ''}>{monthLabel(s.m, true).slice(0, 1)}</span>)}</div>
            <div className="hr" />
            <div className="row wrap between type" style={{ fontSize: '.74rem', gap: 10 }}>
              <span><b>{peso(sum(ytd, (s) => s.got))}</b> <span className="muted">collected ytd</span></span>
              <span><b>{peso(sum(ytd, (s) => s.out))}</b> <span className="muted">spent ytd</span></span>
              <span style={{ color: 'var(--cobalt)' }}><b>{peso(sum(ytd, (s) => s.got - s.out))}</b> <span className="muted">kept</span></span>
            </div>
          </Paper>

          <div className="row top rise d4" style={{ gap: 18, alignItems: 'flex-start' }}>
            <Sticky colour="pink" tilt={-2} style={{ flex: 1, fontSize: '1.1rem' }}>rule: invoice on the 1st, nudge on the 9th, call on the 15th. deposits before any pixel moves.</Sticky>
            <div className="rel" style={{ flex: 'none' }}>
              <Postage tilt={4}><div className="pat-dots" style={{ width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span className="initial" style={{ fontSize: '2rem' }}>₱</span></div></Postage>
              <Heart size={20} style={{ position: 'absolute', right: -10, bottom: -8, transform: 'rotate(-10deg)' }} />
            </div>
          </div>
        </div>
      </div>
      </>}
    </div>
  );
}

/* ---------- one-off jobs: tickets that move along a pipeline ---------- */
function Commissions({ state, dispatch, byId, openClient, month }) {
  const t = today();
  const [draft, setDraft] = useState({ title: '', who: '', clientId: '', fee: '', deposit: '', due: t });
  const [showPaid, setShowPaid] = useState(false);
  const list = state.commissions
    .filter((j) => j.status !== 'paid' || showPaid || (j.paidOn || j.due).startsWith(month))
    .sort((a, b) => (a.status === 'paid') - (b.status === 'paid') || a.due.localeCompare(b.due));
  const open = state.commissions.filter((j) => j.status !== 'paid');
  const pipeline = sum(open, (j) => j.fee - j.deposit);
  const add = () => {
    if (!draft.title.trim() || !Number(draft.fee)) return;
    const c = byId[draft.clientId];
    dispatch({ type: 'commission/add', commission: { title: draft.title.trim(), who: c ? c.short : (draft.who.trim() || 'walk-in'), clientId: c ? c.id : null, fee: Number(draft.fee), deposit: Number(draft.deposit) || 0, due: draft.due, status: 'quoted' } });
    setDraft({ title: '', who: '', clientId: '', fee: '', deposit: '', due: t });
  };
  const next = (j) => COMMISSION_STATUS[Math.min(COMMISSION_STATUS.indexOf(j.status) + 1, COMMISSION_STATUS.length - 1)];
  const back = (j) => COMMISSION_STATUS[Math.max(COMMISSION_STATUS.indexOf(j.status) - 1, 0)];

  return (
    <div className="rel rise d2">
      <div className="row between wrap" style={{ marginBottom: 14, padding: '0 4px', gap: 10 }}>
        <div className="row wrap" style={{ gap: 12 }}>
          <Ribbon size="sm" colour="ink" tilt={1}>Commissions</Ribbon>
          <span className="hand" style={{ color: 'var(--core)', fontSize: '1.2rem', textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{open.length} on the go · {peso(pipeline)} still to collect</span>
        </div>
        <Btn size="sm" active={showPaid} onClick={() => setShowPaid((v) => !v)}>{showPaid ? 'hide old paid' : 'show all paid'}</Btn>
      </div>

      <Sticky colour="butter" tilt={-0.5} style={{ marginBottom: 22, fontFamily: 'var(--font-ui)', fontSize: '.9rem', padding: '22px 16px 14px' }}>
        <Staple x={'50%'} y={5} r={-2} />
        <div className="row wrap" style={{ gap: 8 }}>
          <MTape colour="cream" tilt={-2} style={{ fontSize: '1.2rem', marginRight: 2 }}>new job:</MTape>
          <input type="text" value={draft.title} placeholder="what's the job?" onChange={(e) => setDraft({ ...draft, title: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flex: 1, minWidth: 180 }} />
          <select value={draft.clientId} onChange={(e) => setDraft({ ...draft, clientId: e.target.value })} style={{ width: 'auto' }}>
            <option value="">not a client…</option>
            {state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
          </select>
          {!draft.clientId && <input type="text" value={draft.who} placeholder="for whom?" onChange={(e) => setDraft({ ...draft, who: e.target.value })} style={{ width: 140 }} />}
          <input type="text" inputMode="numeric" value={draft.fee} placeholder="fee ₱" onChange={(e) => setDraft({ ...draft, fee: e.target.value.replace(/[^\d]/g, '') })} style={{ width: 96 }} />
          <input type="text" inputMode="numeric" value={draft.deposit} placeholder="deposit ₱" onChange={(e) => setDraft({ ...draft, deposit: e.target.value.replace(/[^\d]/g, '') })} style={{ width: 104 }} />
          <input type="date" value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} style={{ width: 'auto' }} />
          <Btn colour="red" onClick={add}>Book it</Btn>
        </div>
      </Sticky>

      {list.length === 0 && <Paper pad><div className="hand big muted">no side jobs. the retainers are enough. (for now.)</div></Paper>}
      <div className="jobs">
        {list.map((j) => {
          const c = j.clientId ? byId[j.clientId] : null;
          const late = j.status !== 'paid' && j.due < t;
          const left = j.fee - j.deposit;
          const nx = next(j);
          return (
            <Ticket key={j.id} stub={j.status} stubColour={JOB_STUB[j.status]} face={JOB_FACE[j.status]} tilt={tilt(j.id, 1.6)} className="job">
              <div className="grow" style={{ minWidth: 0, padding: '2px 0' }}>
                <div className="row between top" style={{ gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, lineHeight: 1.2 }}>{j.title}</div>
                    <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
                      {c ? <button type="button" onClick={() => openClient(c.id)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><Pill colour={c.colour}>{c.short}</Pill></button> : <Pill colour="var(--cream-2)">{j.who}</Pill>}
                      <span className="type" style={{ fontSize: '.68rem', color: late ? 'var(--red)' : 'var(--ink-soft)', fontWeight: late ? 700 : 400 }}>{j.status === 'paid' ? `paid ${fmt(j.paidOn || j.due)}` : `${late ? '!! ' : ''}due ${dueWord(j.due)}`}</span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flex: 'none' }}>
                    <div className={`fee ${j.status === 'paid' ? 'paid' : ''}`}>{peso(j.fee)}</div>
                    <div className="type" style={{ fontSize: '.64rem', marginTop: 2, color: 'var(--ink-soft)' }}>{j.status === 'paid' ? 'all in' : j.deposit ? `${peso(j.deposit)} down · ${peso(left)} left` : 'no deposit yet'}</div>
                  </div>
                </div>
                {j.notes && <div className="hand" style={{ fontSize: '1.05rem', marginTop: 6, lineHeight: 1.1 }}>{j.notes}</div>}
                <div className="row wrap" style={{ gap: 5, marginTop: 10, justifyContent: 'flex-end' }}>
                  {j.status !== 'paid' && j.status !== 'quoted' && j.deposit < j.fee && <Btn size="xs" onClick={() => dispatch({ type: 'commission/set', id: j.id, patch: { deposit: j.fee } })}>paid in full</Btn>}
                  {j.status !== 'quoted' && <Btn size="xs" onClick={() => dispatch({ type: 'commission/set', id: j.id, patch: { status: back(j) } })} aria-label="Move back">←</Btn>}
                  {j.status !== 'paid' && <Btn size="xs" colour={j.status === 'delivered' ? 'butter' : 'cobalt'} onClick={() => dispatch({ type: 'commission/set', id: j.id, patch: { status: nx, ...(nx === 'paid' ? { deposit: j.fee } : {}) } })}>{nx === 'paid' ? 'mark paid ✓' : `→ ${nx}`}</Btn>}
                  <button type="button" className="type faint" onClick={() => dispatch({ type: 'commission/remove', id: j.id })} style={{ background: 'none', border: 0, fontSize: '.65rem', cursor: 'pointer' }}>bin</button>
                </div>
              </div>
            </Ticket>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- expenses: a thermal receipt ---------- */
function Receipt({ exps, spent, rebill, month, byId, dispatch, clients }) {
  const [d, setD] = useState({ title: '', amount: '', cat: 'software', rebillTo: '' });
  const add = () => {
    if (!d.title.trim() || !Number(d.amount)) return;
    const t = today(); const date = t.slice(0, 7) === month ? t : `${month}-01`;
    dispatch({ type: 'expense/add', expense: { title: d.title.trim(), amount: Number(d.amount), cat: d.cat, rebillTo: d.rebillTo || null, date } });
    setD({ title: '', amount: '', cat: d.cat, rebillTo: '' });
  };
  const byCat = EXPENSE_CATS.map((c) => [c, sum(exps.filter((e) => e.cat === c))]).filter(([, v]) => v > 0);
  return (
    <div className="receipt-wrap rise d2">
      <div className="receipt">
        <Tape kind="plain" x="50%" r={-3} w="70px" y="-12px" />
        <div className="rc-head">One Man Creatives<small>expenses · {monthLabel(month)}</small><small>mnl · cash + card</small></div>
        <div className="rc-rule" />
        {exps.length === 0 && <div className="rc-faded" style={{ textAlign: 'center', padding: '8px 0' }}>* * * nothing spent * * *</div>}
        {exps.map((e) => (
          <div key={e.id} className="rc-line">
            <span className="rc-faded" style={{ flex: 'none', fontSize: '.66rem' }}>{e.date.slice(8)}</span>
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.title}</span>
            {e.rebillTo && <span className="type" style={{ flex: 'none', fontSize: '.6rem', color: 'var(--cobalt)', fontWeight: 700 }}>→{byId[e.rebillTo]?.short.split(' ')[0]}</span>}
            <span className="lead" />
            <span className="amt">{peso(e.amount)}</span>
            <button type="button" className="x" aria-label="Remove" onClick={() => dispatch({ type: 'expense/remove', id: e.id })}>✕</button>
          </div>
        ))}
        <div className="rc-rule" />
        {byCat.map(([c, v]) => <div key={c} className="rc-line rc-faded" style={{ padding: '1px 0', fontSize: '.7rem' }}><span>{CAT_WORD[c]}</span><span className="lead" /><span>{peso(v)}</span></div>)}
        {rebill > 0 && <div className="rc-line" style={{ fontSize: '.72rem', color: 'var(--cobalt)', fontWeight: 700 }}><span>to bill back to clients</span><span className="lead" /><span>{peso(rebill)}</span></div>}
        <div className="rc-total" style={{ marginTop: 8 }}><span>Total</span><span>{peso(spent)}</span></div>
        <div className="rc-total rc-faded" style={{ fontSize: '.78rem', letterSpacing: '.06em' }}><span>net of rebills</span><span>{peso(spent - rebill)}</span></div>
        <div className="rc-rule" />
        <div className="rc-form">
          <input type="text" value={d.title} placeholder="what did you buy?" onChange={(e) => setD({ ...d, title: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <input type="text" inputMode="numeric" value={d.amount} placeholder="₱" onChange={(e) => setD({ ...d, amount: e.target.value.replace(/[^\d]/g, '') })} />
          <div className="full">
            <select value={d.cat} onChange={(e) => setD({ ...d, cat: e.target.value })}>{EXPENSE_CATS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
            <select value={d.rebillTo} onChange={(e) => setD({ ...d, rebillTo: e.target.value })}><option value="">mine</option>{clients.map((c) => <option key={c.id} value={c.id}>bill to {c.short}</option>)}</select>
            <Btn size="sm" colour="cobalt" onClick={add}>log it</Btn>
          </div>
        </div>
        <div className="rc-faded" style={{ textAlign: 'center', marginTop: 14, fontSize: '.66rem', letterSpacing: '.12em' }}>*** thank you, come again ***</div>
        <Stamp size="sm" colour="blue" tilt={-12} style={{ position: 'absolute', right: 14, top: 18 }}>{month.slice(5)}/{month.slice(2, 4)}</Stamp>
      </div>
    </div>
  );
}
