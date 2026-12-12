// The wallet: Sean's own money, not the business's. The cards in it are the accounts (cash, a card, the bank, an
// e-wallet) with a balance each; the spending log is a ruled notebook page of what went out, came in or moved between
// cards; the budget page beside it shows the month against a limit, by category. Two more tabs: utang (who owes Sean,
// one line per amount, grouped by person) and the cart (bills and SPayLater instalments ticked off month by month, the
// money leaving a card as they are paid). The ledger (Money) stays the business.
import { useState } from 'react';
import { Paper, Ribbon, Btn, Dot, Pill, Sticky, Cutout, Headline, Dymo, Circled, Stamp } from '../components/Scrap';
import StatCard from '../components/StatCard';
import { today, tilt, peso, fmt, monthKey, monthLabel, shiftMonth, walletBalances, WALLET_CATS, ACCOUNT_KINDS, CART_KINDS, cartDue, cartInMonth } from '../lib/util';

const CARD_COLOURS = ['cobalt', 'red', 'butter', 'mint', 'pink', 'kraft'];
const CAT_WORD = { food: 'food & coffee', transport: 'getting around', bills: 'bills & subs', shopping: 'shopping', fun: 'fun', health: 'health', home: 'home', other: 'other' };
const sum = (list, f = (x) => x.amount) => list.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const digits = (v) => v.replace(/[^\d]/g, '');

export default function Wallet({ state, dispatch }) {
  const t = today();
  const [month, setMonth] = useState(monthKey(t));
  const [tab, setTab] = useState('wallet');
  const isNow = month === monthKey(t);
  const { accounts, spends, budget, ious = [], cart = [] } = state;
  const owed = sum(ious.filter((x) => !x.paid));
  const cartNow = cartInMonth(cart, month), cartDueSum = sum(cartNow), cartPaid = sum(cartNow.filter((x) => x.paid?.[month]));
  const byId = Object.fromEntries(accounts.map((a) => [a.id, a]));
  const balances = walletBalances(accounts, spends);
  const total = sum(accounts, (a) => balances[a.id]);

  /* the month */
  const inMonth = spends.filter((s) => s.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const out = inMonth.filter((s) => s.kind === 'out'), came = inMonth.filter((s) => s.kind === 'in');
  const spent = sum(out), earned = sum(came);
  const limit = Number(budget.monthly) || 0;
  const left = limit - spent;
  const byCat = WALLET_CATS.map((c) => ({ cat: c, spent: sum(out.filter((s) => s.cat === c)), limit: Number(budget.cats?.[c]) || 0 })).filter((x) => x.spent > 0 || x.limit > 0).sort((a, b) => b.spent - a.spent);
  const topCat = byCat[0];
  const overCats = byCat.filter((x) => x.limit > 0 && x.spent > x.limit);
  // the last six months of spending, for the small bars
  const trail = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5)).map((m) => ({ m, out: sum(spends.filter((s) => s.kind === 'out' && s.date.startsWith(m))) }));
  const trailPeak = Math.max(1, ...trail.map((x) => x.out));

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Cutout size="lg">wallet</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 14, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            {tab === 'utang'
              ? (owed ? <><span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{peso(owed)}</span> owed to you by {plural(new Set(ious.filter((x) => !x.paid).map((x) => x.who)).size, 'person').replace('persons', 'people')}.</> : <>nobody owes you anything. nice.</>)
              : tab === 'cart'
                ? (cartNow.length ? <><span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{peso(cartDueSum)}</span> in the cart for {monthLabel(month, true)} · {peso(cartPaid)} paid, {peso(cartDueSum - cartPaid)} to go.</> : <>the cart is empty. put the bills and the SPayLater stuff in it.</>)
                : accounts.length === 0
                  ? <>an empty wallet. add a card or some cash to start.</>
                  : <><span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{peso(total)}</span> across {plural(accounts.length, 'card')} · {peso(spent)} spent in {monthLabel(month, true)}{limit ? <>, {left >= 0 ? `${peso(left)} left of the budget` : `${peso(-left)} over the budget`}</> : ''}</>}
          </div>
        </div>
        <div className="row wrap" style={{ gap: 12 }}>
          <div className="seg" role="tablist" aria-label="Wallet pages">
            {[['wallet', 'wallet'], ['utang', 'utang'], ['cart', 'the cart']].map(([k, w]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{w}{k === 'utang' && owed > 0 && tab !== k ? <span className="faint"> · {peso(owed, true)}</span> : null}</button>)}
          </div>
          {tab !== 'utang' && <div className="seg monthnav">
            <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">←</button>
            <button type="button" className="lbl" onClick={() => setMonth(monthKey(t))} title={isNow ? monthLabel(month) : 'back to this month'}>{monthLabel(month)}{!isNow && <span className="faint"> · today</span>}</button>
            <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">→</button>
          </div>}
        </div>
      </div>

      {tab === 'utang' && <Utang ious={ious} accounts={accounts} dispatch={dispatch} />}
      {tab === 'cart' && <Cart cart={cart} inMonth={cartNow} month={month} accounts={accounts} dispatch={dispatch} t={t} />}
      {tab === 'wallet' && <>

      <div className="grid g4">
        <StatCard n={peso(total, true)} label="in the wallet" note={accounts.length ? `${plural(accounts.length, 'card')}` : 'nothing in it yet'} tape="check" seed="w1" small />
        <StatCard n={peso(spent, true)} label="spent" note={plural(out.length, 'thing')} tape="blue" seed="w2" colour={limit && spent > limit ? 'red' : undefined} small />
        <StatCard n={limit ? peso(Math.max(0, left), true) : '—'} label={limit ? 'left to spend' : 'budget'} note={limit ? (left >= 0 ? `of ${peso(limit)} this month` : `${peso(-left)} over. easy.`) : 'set one on the budget page'} tape="dots" seed="w3" colour={limit ? (left < 0 ? 'red' : 'mint') : undefined} small />
        <StatCard n={topCat && topCat.spent ? peso(topCat.spent, true) : peso(earned, true)} label={topCat && topCat.spent ? `on ${CAT_WORD[topCat.cat].split(' ')[0]}` : 'came in'} note={topCat && topCat.spent ? 'the biggest category' : plural(came.length, 'top-up')} tape="yellow" seed="w4" small />
      </div>

      <div className="grid wsplit mt2">
        <div className="col" style={{ gap: 28 }}>
          <Cards accounts={accounts} balances={balances} dispatch={dispatch} spends={spends} />
          <Log accounts={accounts} byId={byId} inMonth={inMonth} month={month} dispatch={dispatch} spent={spent} earned={earned} />
        </div>
        <div className="col" style={{ gap: 28 }}>
          <Budget limit={limit} spent={spent} left={left} byCat={byCat} overCats={overCats} dispatch={dispatch} month={month} trail={trail} trailPeak={trailPeak} setMonth={setMonth} />
          <Sticky colour="butter" tilt={-1} className="rise d4" style={{ fontSize: '1.05rem', padding: '18px 16px 14px' }}>rule: pay yourself first on the 1st. the client money lives in the ledger; this is the pocket money.</Sticky>
        </div>
      </div>
      </>}
    </div>
  );
}

/* ---------- utang: who owes Sean, one line per amount, grouped by person ---------- */
function Utang({ ious, accounts, dispatch }) {
  const t = today();
  const [d, setD] = useState({ who: '', amount: '', note: '' });
  const [showPaid, setShowPaid] = useState(false);
  const open = ious.filter((x) => !x.paid), paid = ious.filter((x) => x.paid).sort((a, b) => b.paid.localeCompare(a.paid));
  const people = [];   // in the order they first appear, oldest line first
  for (const x of [...open].sort((a, b) => a.date.localeCompare(b.date))) { let p = people.find((y) => y.who.toLowerCase() === x.who.toLowerCase()); if (!p) { p = { who: x.who, lines: [] }; people.push(p); } p.lines.push(x); }
  people.sort((a, b) => sum(b.lines) - sum(a.lines));
  const names = [...new Set(ious.map((x) => x.who))];
  const owed = sum(open), paidMonth = sum(paid.filter((x) => x.paid.startsWith(t.slice(0, 7))));
  const biggest = people[0];
  const add = () => {
    if (!d.who.trim() || !Number(d.amount)) return;
    dispatch({ type: 'list/add', list: 'ious', item: { who: d.who.trim(), amount: Number(d.amount), note: d.note.trim(), date: t, paid: null } });
    setD({ who: d.who, amount: '', note: '' });
  };
  return (
    <>
      <div className="grid g4">
        <StatCard n={peso(owed, true)} label="owed to you" note={open.length ? `${plural(open.length, 'line')} · ${plural(people.length, 'person').replace('persons', 'people')}` : 'all square'} tape="check" seed="u1" colour={owed ? 'red' : undefined} small />
        <StatCard n={biggest ? peso(sum(biggest.lines), true) : '—'} label={biggest ? biggest.who : 'the biggest'} note={biggest ? 'owes the most' : 'nobody yet'} tape="blue" seed="u2" small />
        <StatCard n={peso(paidMonth, true)} label="paid back" note={`in ${monthLabel(t.slice(0, 7), true)}`} tape="dots" seed="u3" colour={paidMonth ? 'mint' : undefined} small />
        <StatCard n={String(paid.length)} label="settled" note={paid.length ? `${plural(paid.length, 'line')}, ever` : 'nothing settled yet'} tape="yellow" seed="u4" small />
      </div>
      <div className="grid wsplit mt2">
        <Paper className="ledger rel rise d1" style={{ padding: '18px 0 0' }}>
          <div className="row between sheet-head">
            <div className="row" style={{ gap: 10 }}><Ribbon size="sm" colour="red" tilt={-1.5}>Utang</Ribbon><span className="type muted">{open.length ? 'tap paid when the money comes back' : 'who owes you what'}</span></div>
            {paid.length > 0 && <button type="button" className="type wbudget-set" style={{ paddingTop: 0 }} onClick={() => setShowPaid(!showPaid)}>{showPaid ? 'hide the settled' : `settled (${paid.length})`}</button>}
          </div>
          {people.length === 0 && <div className="hand big muted" style={{ padding: '18px 18px 22px' }}>nobody owes you. frame it.</div>}
          {people.map((p) => (
            <div key={p.who} className="wiou">
              <div className="row between wiou-head">
                <span className="row" style={{ gap: 10 }}><span className="wiou-who">{p.who}</span><span className="type faint" style={{ fontSize: '.66rem' }}>{plural(p.lines.length, 'line')} · since {fmt(p.lines[0].date)}</span></span>
                <span className="amt type" style={{ color: 'var(--red)' }}>{peso(sum(p.lines))}</span>
              </div>
              {p.lines.map((x) => <IouLine key={x.id} x={x} accounts={accounts} dispatch={dispatch} />)}
            </div>
          ))}
          {showPaid && paid.length > 0 && (
            <div className="wiou settled">
              <div className="row between wiou-head"><span className="row" style={{ gap: 10 }}><Dymo tilt={-1}>settled</Dymo></span><span className="amt type" style={{ color: 'var(--mint-deep)' }}>{peso(sum(paid))}</span></div>
              {paid.map((x) => (
                <div key={x.id} className="wiou-line paid">
                  <span className="type faint wlog-day">{x.paid.slice(5).replace('-', '/')}</span>
                  <span className="wlog-note">{x.who}{x.note ? <span className="muted"> · {x.note}</span> : null}</span>
                  <span className="type faint" style={{ fontSize: '.66rem' }}>paid back</span>
                  <span className="amt" style={{ color: 'var(--mint-deep)' }}>{peso(x.amount)}</span>
                  <button type="button" className="x type faint" title="Not paid after all" aria-label="Mark unpaid" onClick={() => dispatch({ type: 'iou/unpaid', id: x.id })}>↶</button>
                </div>
              ))}
            </div>
          )}
          <div className="wlog-total">
            <span className="display" style={{ fontSize: '1rem' }}>Owed to you</span>
            <span className="type total-split"><b style={{ color: owed ? 'var(--red)' : 'var(--ink-faint)' }}>{peso(owed)}</b></span>
          </div>
        </Paper>
        <div className="col" style={{ gap: 28 }}>
          <Paper pad className="rel rise d2">
            <div className="row" style={{ gap: 10, marginBottom: 10 }}><Ribbon size="sm" tilt={1}>Add a line</Ribbon><span className="type muted">who, how much, what for</span></div>
            <div className="wform">
              <input type="text" list="iou-names" value={d.who} placeholder="who?" onChange={(e) => setD({ ...d, who: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flexBasis: 150 }} />
              <datalist id="iou-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
              <input type="text" inputMode="numeric" value={d.amount} placeholder="₱" onChange={(e) => setD({ ...d, amount: digits(e.target.value) })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flexBasis: 90, fontFamily: 'var(--font-type)', fontWeight: 700 }} />
              <input type="text" value={d.note} placeholder="what for? (wifi, Shopee…)" onChange={(e) => setD({ ...d, note: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} />
              <Btn size="sm" colour="red" onClick={add} disabled={!d.who.trim() || !Number(d.amount)}>they owe me</Btn>
            </div>
            <div className="hand muted" style={{ fontSize: '1rem', marginTop: 10 }}>same name, same person: the lines stack under them.</div>
          </Paper>
          <Sticky colour="pink" tilt={1} className="rise d3" style={{ fontSize: '1.05rem', padding: '18px 16px 14px' }}>utang is money, not a grudge. a kind reminder on payday works better than a cold one.</Sticky>
        </div>
      </div>
    </>
  );
}

function IouLine({ x, accounts, dispatch }) {
  const [paying, setPaying] = useState(false);
  const settle = (accountId) => { dispatch({ type: 'iou/paid', id: x.id, accountId }); setPaying(false); };
  return (
    <div className="wiou-line">
      <span className="type faint wlog-day">{x.date.slice(5).replace('-', '/')}</span>
      <span className="wlog-note">{x.note || <span className="muted">no note</span>}</span>
      <span className="row" style={{ gap: 4, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {!paying
          ? <Btn size="xs" onClick={() => (accounts.length ? setPaying(true) : settle(null))}>paid</Btn>
          : <>
            <span className="type faint" style={{ fontSize: '.64rem' }}>into</span>
            {accounts.map((a) => <Btn key={a.id} size="xs" colour={a.colour === 'cobalt' || a.colour === 'red' ? a.colour : 'butter'} onClick={() => settle(a.id)}>{a.name}</Btn>)}
            <Btn size="xs" onClick={() => settle(null)}>just mark it</Btn>
            <button type="button" className="x type faint" aria-label="Never mind" onClick={() => setPaying(false)}>✕</button>
          </>}
      </span>
      <span className="amt" style={{ color: 'var(--red)' }}>{peso(x.amount)}</span>
      <button type="button" className="x type faint" aria-label="Remove" onClick={() => dispatch({ type: 'list/remove', list: 'ious', id: x.id })}>✕</button>
    </div>
  );
}

/* ---------- the cart: bills and SPayLater instalments, ticked off month by month ---------- */
function Cart({ cart, inMonth, month, accounts, dispatch, t }) {
  const [d, setD] = useState({ name: '', amount: '', kind: 'bill', day: '', left: '' });
  const [payFrom, setPayFrom] = useState(accounts[0]?.id || '');
  const from = accounts.some((a) => a.id === payFrom) ? payFrom : accounts[0]?.id || '';
  const rows = [...inMonth].sort((a, b) => (!!a.paid?.[month] - !!b.paid?.[month]) || cartDue(a, month).localeCompare(cartDue(b, month)));
  const total = sum(inMonth), paid = sum(inMonth.filter((x) => x.paid?.[month])), toGo = total - paid;
  const late = inMonth.filter((x) => !x.paid?.[month] && cartDue(x, month) < t);
  const spay = cart.filter((x) => x.kind === 'spay' && (x.left ?? 0) > 0), spayOwed = sum(spay, (x) => x.amount * x.left);
  const done = cart.filter((x) => x.kind === 'spay' && !(x.left > 0) && !x.paid?.[month]);
  const add = () => {
    if (!d.name.trim() || !Number(d.amount)) return;
    dispatch({ type: 'list/add', list: 'cart', item: { name: d.name.trim(), amount: Number(d.amount), kind: d.kind, day: Math.min(31, Math.max(1, Number(d.day) || 1)), left: d.kind === 'spay' ? Math.max(1, Number(d.left) || 1) : null, paid: {} } });
    setD({ name: '', amount: '', kind: d.kind, day: '', left: '' });
  };
  return (
    <>
      <div className="grid g4">
        <StatCard n={peso(total, true)} label="in the cart" note={inMonth.length ? `${plural(inMonth.length, 'thing')} in ${monthLabel(month, true)}` : 'nothing in it'} tape="check" seed="c1" small />
        <StatCard n={peso(toGo, true)} label="still to pay" note={late.length ? `${plural(late.length, 'bill')} past due` : toGo ? 'none late' : inMonth.length ? 'all paid. tidy.' : '—'} tape="blue" seed="c2" colour={late.length ? 'red' : toGo ? undefined : inMonth.length ? 'mint' : undefined} small />
        <StatCard n={peso(paid, true)} label="paid" note={`so far in ${monthLabel(month, true)}`} tape="dots" seed="c3" colour={paid ? 'mint' : undefined} small />
        <StatCard n={peso(spayOwed, true)} label="SPayLater" note={spay.length ? `${plural(spay.length, 'plan')} still running` : 'no instalments'} tape="yellow" seed="c4" small />
      </div>
      <div className="grid wsplit mt2">
        <Paper className="ledger rel rise d1" style={{ padding: '18px 0 0' }}>
          <div className="row between sheet-head">
            <div className="row" style={{ gap: 10 }}><Ribbon size="sm" colour="cobalt" tilt={-1.5}>The cart</Ribbon><span className="type muted">{monthLabel(month)}</span></div>
            {accounts.length > 0 && <label className="row type" style={{ gap: 6, fontSize: '.66rem', fontWeight: 700 }}>pay from <select value={from} onChange={(e) => setPayFrom(e.target.value)} style={{ width: 'auto', fontSize: '.74rem', padding: '.3em .5em' }}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
          </div>
          {rows.length === 0 && <div className="hand big muted" style={{ padding: '18px 18px 22px' }}>nothing due in {monthLabel(month)}. put a bill in on the right.</div>}
          {rows.map((x) => {
            const when = x.paid?.[month], due = cartDue(x, month), isLate = !when && due < t;
            return (
              <div key={x.id} className={`wcart-row ${when ? 'paid' : ''} ${isLate ? 'late' : ''}`}>
                <span className="type wlog-day" style={{ color: isLate ? 'var(--red)' : undefined }}>{due.slice(8)}</span>
                <span className="wlog-note">{x.name}{x.kind === 'spay' && <span className="type faint" style={{ fontSize: '.64rem', marginLeft: 8 }}>{when ? (x.left ? `${plural(x.left, 'month')} left` : 'last one') : `${plural(x.left || 0, 'month')} left`}</span>}</span>
                <Pill colour={x.kind === 'spay' ? 'butter' : undefined}>{CART_KINDS[x.kind]}</Pill>
                <span className="amt" style={{ color: when ? 'var(--ink-faint)' : isLate ? 'var(--red)' : 'inherit' }}>{peso(x.amount)}</span>
                <span className="row" style={{ justifyContent: 'flex-end' }}>
                  {when
                    ? <button type="button" className="wcart-paid" title={`paid ${fmt(when)} · tap to undo`} onClick={() => dispatch({ type: 'cart/unpay', id: x.id, month })}><Stamp size="sm" colour="blue" tilt={-4}>Paid</Stamp></button>
                    : <Btn size="xs" colour={isLate ? 'red' : 'cobalt'} onClick={() => dispatch({ type: 'cart/pay', id: x.id, month, accountId: from || null })}>{from ? 'paid' : 'mark paid'}</Btn>}
                </span>
                <button type="button" className="x type faint" aria-label="Remove" onClick={() => { if (confirm(`Take ${x.name} out of the cart for good?`)) dispatch({ type: 'list/remove', list: 'cart', id: x.id }); }}>✕</button>
              </div>
            );
          })}
          <div className="wlog-total">
            <span className="display" style={{ fontSize: '1rem' }}>{monthLabel(month, true)}</span>
            <span className="type total-split"><b style={{ color: toGo ? 'var(--red)' : 'var(--ink-faint)' }}>{peso(toGo)} to go</b><span className="faint"> · </span><b style={{ color: paid ? 'var(--mint-deep)' : 'var(--ink-faint)' }}>{peso(paid)} paid</b></span>
          </div>
        </Paper>
        <div className="col" style={{ gap: 28 }}>
          <Paper pad className="rel rise d2">
            <div className="row" style={{ gap: 10, marginBottom: 10 }}><Ribbon size="sm" tilt={1}>Put it in</Ribbon><span className="type muted">a bill every month, or an SPayLater plan</span></div>
            <div className="seg dark" role="tablist" aria-label="What kind" style={{ marginBottom: 8 }}>
              {Object.entries(CART_KINDS).map(([k, w]) => <button key={k} type="button" role="tab" aria-selected={d.kind === k} className={d.kind === k ? 'on' : ''} onClick={() => setD({ ...d, kind: k })}>{w}</button>)}
            </div>
            <div className="wform">
              <input type="text" value={d.name} placeholder={d.kind === 'spay' ? 'what did you buy?' : 'wifi, meralco, spotify…'} onChange={(e) => setD({ ...d, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} />
              <input type="text" inputMode="numeric" value={d.amount} placeholder={d.kind === 'spay' ? '₱ a month' : '₱'} onChange={(e) => setD({ ...d, amount: digits(e.target.value) })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flexBasis: 100, fontFamily: 'var(--font-type)', fontWeight: 700 }} />
              <input type="text" inputMode="numeric" value={d.day} placeholder="due day" maxLength={2} onChange={(e) => setD({ ...d, day: digits(e.target.value) })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flexBasis: 84 }} />
              {d.kind === 'spay' && <input type="text" inputMode="numeric" value={d.left} placeholder="months left" maxLength={2} onChange={(e) => setD({ ...d, left: digits(e.target.value) })} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ flexBasis: 110 }} />}
              <Btn size="sm" colour="cobalt" onClick={add} disabled={!d.name.trim() || !Number(d.amount)}>into the cart</Btn>
            </div>
            <div className="hand muted" style={{ fontSize: '1rem', marginTop: 10 }}>{accounts.length ? 'tap paid and the money leaves the card picked above, filed under bills.' : 'add a card on the wallet tab and paying a bill will take it off that card.'}</div>
          </Paper>
          {spay.length > 0 && (
            <Paper pad className="rel rise d3">
              <div className="row between" style={{ marginBottom: 6 }}><Dymo tilt={-1}>SPayLater</Dymo><span className="type faint" style={{ fontSize: '.66rem' }}>{peso(spayOwed)} still to pay</span></div>
              {spay.map((x) => <div key={x.id} className="row between type" style={{ fontSize: '.76rem', padding: '5px 0', borderTop: '1px solid rgb(var(--sh) / .12)' }}><span style={{ fontWeight: 700 }}>{x.name}</span><span><span className="muted">{peso(x.amount)} × {x.left}</span> <b>{peso(x.amount * x.left)}</b></span></div>)}
            </Paper>
          )}
          {done.length > 0 && <div className="hand muted" style={{ fontSize: '1rem' }}>fully paid: {done.map((x) => x.name).join(', ')}. they stay in the cart's history; ✕ takes them out.</div>}
          <Sticky colour="butter" tilt={-1} className="rise d4" style={{ fontSize: '1.05rem', padding: '18px 16px 14px' }}>bills on the 1st, SPay on the 15th. pay the cart before the fun money.</Sticky>
        </div>
      </div>
    </>
  );
}

/* ---------- the cards: one per account, fanned on the table ---------- */
function Cards({ accounts, balances, dispatch, spends }) {
  const [adding, setAdding] = useState(false);
  const [d, setD] = useState({ name: '', kind: 'cash', opening: '', last4: '', colour: 'cobalt' });
  const add = () => {
    if (!d.name.trim()) return;
    dispatch({ type: 'list/add', list: 'accounts', item: { name: d.name.trim(), kind: d.kind, opening: Number(d.opening) || 0, last4: digits(d.last4).slice(-4), colour: d.colour } });
    setD({ name: '', kind: 'cash', opening: '', last4: '', colour: CARD_COLOURS[(CARD_COLOURS.indexOf(d.colour) + 1) % CARD_COLOURS.length] }); setAdding(false);
  };
  const used = (id) => spends.filter((s) => s.accountId === id || s.toId === id).length;
  return (
    <Paper pad className="rel rise d1">
      <div className="row between mb" style={{ alignItems: 'flex-start' }}>
        <div className="row" style={{ gap: 10 }}><Ribbon size="sm" tilt={-1.5}>The cards</Ribbon><span className="type muted">{accounts.length ? 'tap a balance to fix it' : 'where the money sits'}</span></div>
        <Btn size="sm" colour={accounts.length ? '' : 'cobalt'} onClick={() => setAdding(!adding)}>{adding ? 'never mind' : '+ card'}</Btn>
      </div>
      {adding && (
        <div className="wform mb">
          <input type="text" value={d.name} placeholder="name it (cash, BPI, GCash…)" onChange={(e) => setD({ ...d, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} autoFocus />
          <select value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })}>{Object.entries(ACCOUNT_KINDS).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</select>
          <input type="text" inputMode="numeric" value={d.opening} placeholder="₱ in it now" onChange={(e) => setD({ ...d, opening: digits(e.target.value) })} />
          <input type="text" inputMode="numeric" value={d.last4} placeholder="last 4" maxLength={4} onChange={(e) => setD({ ...d, last4: digits(e.target.value) })} style={{ width: 84 }} />
          <div className="row" style={{ gap: 6 }}>
            {CARD_COLOURS.map((c) => <button key={c} type="button" className={`swatch ${c} ${d.colour === c ? 'on' : ''}`} onClick={() => setD({ ...d, colour: c })} aria-label={c} aria-pressed={d.colour === c} />)}
          </div>
          <Btn size="sm" colour="cobalt" onClick={add} disabled={!d.name.trim()}>put it in</Btn>
        </div>
      )}
      {accounts.length === 0 && !adding && <div className="hand big muted" style={{ padding: '14px 4px 6px' }}>no cards yet. cash counts as one.</div>}
      <div className="wcards">
        {accounts.map((a, i) => <BankCard key={a.id} a={a} i={i} balance={balances[a.id] || 0} dispatch={dispatch} used={used(a.id)} />)}
      </div>
    </Paper>
  );
}

function BankCard({ a, i, balance, dispatch, used }) {
  const [edit, setEdit] = useState(null);   // the balance being typed, or null
  const fix = () => {
    // typing a new balance moves the opening amount so the history still adds up
    const want = Number(edit); if (!Number.isNaN(want)) dispatch({ type: 'list/set', list: 'accounts', id: a.id, patch: { opening: (Number(a.opening) || 0) + (want - balance) } });
    setEdit(null);
  };
  return (
    <div className={`wcard ${a.colour || 'cobalt'}`} style={{ '--tilt': `${tilt(a.id, 1.6)}deg`, '--i': i }}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <span className="wcard-kind type">{ACCOUNT_KINDS[a.kind] || a.kind}</span>
        <button type="button" className="wcard-x type" onClick={() => { if (!used || confirm(`Bin ${a.name} and the ${used} entries on it?`)) dispatch({ type: 'account/remove', id: a.id }); }} aria-label={`Remove ${a.name}`}>✕</button>
      </div>
      <span className="wcard-chip" aria-hidden="true" />
      <div className="wcard-name">{a.name}</div>
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <span className="type wcard-num">{a.kind === 'cash' ? 'notes & coins' : `•••• ${a.last4 || '····'}`}</span>
        {edit === null
          ? <button type="button" className="wcard-bal" onClick={() => setEdit(String(Math.round(balance)))} title="Fix the balance">{peso(balance)}</button>
          : <input type="text" inputMode="numeric" className="wcard-bal-in" value={edit} autoFocus onChange={(e) => setEdit(e.target.value.replace(/[^\d-]/g, ''))} onBlur={fix} onKeyDown={(e) => { if (e.key === 'Enter') fix(); if (e.key === 'Escape') setEdit(null); }} />}
      </div>
    </div>
  );
}

/* ---------- the spending log: a ruled page, newest at the top ---------- */
function Log({ accounts, byId, inMonth, month, dispatch, spent, earned }) {
  const t = today();
  const first = accounts[0]?.id || '';
  const [d, setD] = useState({ kind: 'out', amount: '', note: '', cat: 'food', accountId: first, toId: accounts[1]?.id || '' });
  const accountId = byId[d.accountId] ? d.accountId : first;
  const toId = byId[d.toId] && d.toId !== accountId ? d.toId : accounts.find((a) => a.id !== accountId)?.id || '';
  const ok = Number(d.amount) > 0 && accountId && (d.kind !== 'move' || toId);
  const add = () => {
    if (!ok) return;
    const date = t.slice(0, 7) === month ? t : `${month}-01`;
    dispatch({ type: 'list/add', list: 'spends', item: { kind: d.kind, amount: Number(d.amount), note: d.note.trim(), cat: d.kind === 'out' ? d.cat : null, accountId, toId: d.kind === 'move' ? toId : null, date } });
    setD({ ...d, amount: '', note: '' });
  };
  const word = (s) => s.kind === 'in' ? 'came in' : s.kind === 'move' ? `→ ${byId[s.toId]?.name || '?'}` : CAT_WORD[s.cat]?.split(' ')[0] || s.cat;
  return (
    <Paper className="ledger rel rise d2" style={{ padding: '18px 0 0' }}>
      <div className="row between sheet-head">
        <div className="row" style={{ gap: 10 }}><Ribbon size="sm" colour="red" tilt={1}>Spent</Ribbon><span className="type muted">{inMonth.length ? `${plural(inMonth.length, 'line')} in ${monthLabel(month, true)}` : monthLabel(month)}</span></div>
        <div className="seg dark" role="tablist" aria-label="What kind of entry">
          {[['out', 'spent'], ['in', 'came in'], ['move', 'moved']].map(([k, w]) => <button key={k} type="button" role="tab" aria-selected={d.kind === k} className={d.kind === k ? 'on' : ''} onClick={() => setD({ ...d, kind: k })}>{w}</button>)}
        </div>
      </div>
      <div className="wlog-form">
        <input type="text" inputMode="numeric" value={d.amount} placeholder="₱" onChange={(e) => setD({ ...d, amount: digits(e.target.value) })} onKeyDown={(e) => e.key === 'Enter' && add()} disabled={!accounts.length} />
        <input type="text" value={d.note} placeholder={d.kind === 'out' ? 'on what?' : d.kind === 'in' ? 'from where?' : 'why?'} onChange={(e) => setD({ ...d, note: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} disabled={!accounts.length} />
        {d.kind === 'out' && <select value={d.cat} onChange={(e) => setD({ ...d, cat: e.target.value })}>{WALLET_CATS.map((c) => <option key={c} value={c}>{CAT_WORD[c]}</option>)}</select>}
        {accounts.length > 0 && <select value={accountId} onChange={(e) => setD({ ...d, accountId: e.target.value })}>{accounts.map((a) => <option key={a.id} value={a.id}>{d.kind === 'in' ? 'into' : 'from'} {a.name}</option>)}</select>}
        {d.kind === 'move' && <select value={toId} onChange={(e) => setD({ ...d, toId: e.target.value })}>{accounts.filter((a) => a.id !== accountId).map((a) => <option key={a.id} value={a.id}>to {a.name}</option>)}</select>}
        <Btn size="sm" colour={d.kind === 'in' ? 'butter' : 'cobalt'} onClick={add} disabled={!ok}>{d.kind === 'out' ? 'spent it' : d.kind === 'in' ? 'got it' : 'moved it'}</Btn>
      </div>
      {!accounts.length && <div className="hand muted" style={{ fontSize: '1.05rem', padding: '0 18px 12px' }}>add a card above before you log anything on it.</div>}
      {inMonth.length === 0 && accounts.length > 0 && <div className="hand big muted" style={{ padding: '18px 18px 22px' }}>nothing spent in {monthLabel(month)}. suspicious.</div>}
      {inMonth.map((s) => {
        const a = byId[s.accountId];
        return (
          <div key={s.id} className={`wlog-row ${s.kind}`}>
            <span className="type faint wlog-day">{s.date.slice(8)}</span>
            <span className="wlog-note">{s.note || (s.kind === 'out' ? CAT_WORD[s.cat] : s.kind === 'in' ? 'top-up' : 'a move')}</span>
            <span className="row" style={{ gap: 6, minWidth: 0 }}>
              {s.kind === 'out' && <Pill colour={undefined}>{word(s)}</Pill>}
              {s.kind !== 'out' && <span className="type" style={{ fontSize: '.66rem', fontWeight: 700, color: s.kind === 'in' ? 'var(--mint-deep)' : 'var(--cobalt)' }}>{word(s)}</span>}
            </span>
            <span className="row type wlog-acct" style={{ gap: 5 }}><Dot colour={a?.colour} /> {a?.name || '—'}</span>
            <span className={`amt ${s.kind}`}>{s.kind === 'out' ? '−' : s.kind === 'in' ? '+' : ''}{peso(s.amount)}</span>
            <button type="button" className="x type faint" aria-label="Remove" onClick={() => dispatch({ type: 'list/remove', list: 'spends', id: s.id })}>✕</button>
          </div>
        );
      })}
      <div className="wlog-total">
        <span className="display" style={{ fontSize: '1rem' }}>{monthLabel(month, true)}</span>
        <span className="type total-split">
          <b style={{ color: 'var(--red)' }}>{peso(spent)} out</b>
          <span className="faint"> · </span>
          <b style={{ color: earned ? 'var(--mint-deep)' : 'var(--ink-faint)' }}>{peso(earned)} in</b>
        </span>
      </div>
    </Paper>
  );
}

/* ---------- the budget page: the month against its limit, then by category ---------- */
function Budget({ limit, spent, left, byCat, overCats, dispatch, month, trail, trailPeak, setMonth }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState('');
  const save = () => { dispatch({ type: 'budget/set', patch: { monthly: Number(val) || 0 } }); setEditing(false); };
  const pct = limit ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
  const peakCat = Math.max(1, ...byCat.map((x) => Math.max(x.spent, x.limit)));
  return (
    <Paper pad className="rel rise d3">
      <div className="row between mb" style={{ alignItems: 'flex-start' }}>
        <Ribbon size="sm" colour="cobalt" tilt={-1}>The budget</Ribbon>
        {!editing
          ? <button type="button" className="type wbudget-set" onClick={() => { setVal(limit ? String(limit) : ''); setEditing(true); }}>{limit ? `${peso(limit)} a month · change` : 'set a monthly limit'}</button>
          : <span className="row" style={{ gap: 6 }}>
            <input type="text" inputMode="numeric" value={val} placeholder="₱ a month" autoFocus onChange={(e) => setVal(digits(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }} style={{ width: 120, fontSize: '.8rem', padding: '.35em .55em' }} />
            <Btn size="xs" colour="cobalt" onClick={save}>set</Btn>
          </span>}
      </div>
      {limit > 0 && (
        <div className="wmeter rel" role="img" aria-label={`${peso(spent)} of ${peso(limit)} spent, ${pct}%`}>
          <i className={`fill ${left < 0 ? 'over' : ''}`} style={{ width: `${pct}%` }} />
          <span className="wmeter-lbl type">{pct}%</span>
          {left < 0 && <Stamp size="sm" tilt={-8} style={{ position: 'absolute', right: -6, top: -22 }}>Over</Stamp>}
        </div>
      )}
      {limit > 0 && <div className="row between type mb" style={{ fontSize: '.72rem', marginTop: 6 }}><span><b>{peso(spent)}</b> <span className="muted">spent</span></span><span style={{ color: left < 0 ? 'var(--red)' : 'var(--mint-deep)' }}><b>{peso(Math.abs(left))}</b> <span className="muted">{left < 0 ? 'over' : 'left'}</span></span></div>}
      {!limit && <div className="hand muted" style={{ fontSize: '1.05rem', marginBottom: 10 }}>no limit set: the month just gets counted.</div>}

      <Dymo tilt={-1}>by category</Dymo>
      <div className="wcats mt">
        {byCat.length === 0 && <div className="hand muted" style={{ fontSize: '1rem' }}>nothing to sort yet.</div>}
        {byCat.map((x) => <CatRow key={x.cat} x={x} peak={peakCat} dispatch={dispatch} />)}
        {byCat.length < WALLET_CATS.length && <AddCatLimit used={byCat.map((x) => x.cat)} dispatch={dispatch} />}
      </div>
      {overCats.length > 0 && <div className="hand" style={{ fontSize: '1.05rem', marginTop: 10, color: 'var(--red)' }}><Circled seed="over">{plural(overCats.length, 'category')}</Circled> over its limit: {overCats.map((x) => CAT_WORD[x.cat].split(' ')[0]).join(', ')}.</div>}

      <div className="hr" />
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <Dymo tilt={1}>six months</Dymo>
        <span className="type faint" style={{ fontSize: '.66rem' }}>spent, tap a month</span>
      </div>
      <div className="wtrail" role="img" aria-label={`Spending by month: ${trail.map((x) => `${monthLabel(x.m, true)} ${peso(x.out)}`).join('; ')}`}>
        {trail.map((x) => (
          <button key={x.m} type="button" className={`wtrail-bar ${x.m === month ? 'cur' : ''}`} onClick={() => setMonth(x.m)} title={`${monthLabel(x.m)}: ${peso(x.out)}`}>
            <span className="lbl type">{x.out ? peso(x.out, true) : ''}</span>
            <i style={{ height: `${Math.max(x.out ? 4 : 0, (x.out / trailPeak) * 100)}%` }} />
            <span className="m type">{monthLabel(x.m, true)}</span>
          </button>
        ))}
      </div>
    </Paper>
  );
}

function CatRow({ x, peak, dispatch }) {
  const [edit, setEdit] = useState(null);
  const save = () => { dispatch({ type: 'budget/cat', cat: x.cat, amount: Number(edit) || 0 }); setEdit(null); };
  const over = x.limit > 0 && x.spent > x.limit;
  return (
    <div className="wcat">
      <div className="row between" style={{ fontSize: '.8rem' }}>
        <span style={{ fontWeight: 700 }}>{CAT_WORD[x.cat]}</span>
        <span className="type" style={{ fontSize: '.74rem', fontWeight: 700, color: over ? 'var(--red)' : 'inherit' }}>
          {peso(x.spent)}
          {edit === null
            ? <button type="button" className="wcat-lim" onClick={() => setEdit(x.limit ? String(x.limit) : '')} title="Set this category's limit">{x.limit ? ` / ${peso(x.limit)}` : ' / set a limit'}</button>
            : <input type="text" inputMode="numeric" value={edit} autoFocus onChange={(e) => setEdit(digits(e.target.value))} onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEdit(null); }} style={{ width: 86, fontSize: '.72rem', padding: '.2em .45em', marginLeft: 6 }} />}
        </span>
      </div>
      <div className="wcat-bar">
        <i className={`spent ${over ? 'over' : ''}`} style={{ width: `${(x.spent / peak) * 100}%` }} />
        {x.limit > 0 && <i className="lim" style={{ left: `${Math.min(100, (x.limit / peak) * 100)}%` }} />}
      </div>
    </div>
  );
}

function AddCatLimit({ used, dispatch }) {
  const [cat, setCat] = useState('');
  const [val, setVal] = useState('');
  const free = WALLET_CATS.filter((c) => !used.includes(c));
  const add = () => { if (cat && Number(val)) { dispatch({ type: 'budget/cat', cat, amount: Number(val) }); setCat(''); setVal(''); } };
  return (
    <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
      <select value={cat} onChange={(e) => setCat(e.target.value)} style={{ fontSize: '.74rem', padding: '.3em .5em', width: 'auto' }}><option value="">a limit for…</option>{free.map((c) => <option key={c} value={c}>{CAT_WORD[c]}</option>)}</select>
      {cat && <input type="text" inputMode="numeric" value={val} placeholder="₱" onChange={(e) => setVal(digits(e.target.value))} onKeyDown={(e) => e.key === 'Enter' && add()} style={{ width: 90, fontSize: '.74rem', padding: '.3em .5em' }} />}
      {cat && <Btn size="xs" onClick={add} disabled={!Number(val)}>set</Btn>}
    </div>
  );
}
