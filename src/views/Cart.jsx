// The cart: the bills, the SPayLater instalments and what comes in every month, as a sheet of ruled cells, a mini
// spreadsheet: one row per item, its name, kind, amount, due day and months left typed straight into the cells, then
// a column per month of the year with a tick where it was paid (or landed). Ticking the month moves the money on the
// chosen card: a bill files under bills & subs in the wallet, income lands as "came in". Sean's own money, apart from
// the ledger (Money) and the wallet's pocket spending.
import { useState } from 'react';
import { Paper, Ribbon, Btn, Sticky, Cutout, Headline, Dymo, Stamp } from '../components/Scrap';
import StatCard from '../components/StatCard';
import { today, peso, fmt, monthKey, monthLabel, shiftMonth, CART_KINDS, cartDue, cartInMonth, cartIcs } from '../lib/util';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const sum = (list, f = (x) => x.amount) => list.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const digits = (v) => v.replace(/[^\d]/g, '');
const monthsAhead = (from, to) => { const [y1, m1] = from.split('-').map(Number), [y2, m2] = to.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
/** does an item count in a month: not before it went into the cart (its `since` month; an older row counts from this
 *  month), then a bill and income every month, an instalment plan only while it has months left */
const active = (x, ym, now) => !!x.paid?.[ym] || (monthsAhead(x.since || now, ym) >= 0 && (x.kind !== 'spay' || (monthsAhead(now, ym) >= 0 && monthsAhead(now, ym) < (x.left ?? 0))));

export default function Cart({ state, dispatch }) {
  const t = today(), now = monthKey(t);
  const [month, setMonth] = useState(now);
  const isNow = month === now;
  const year = month.slice(0, 4);
  const cards = (state.accounts || []).filter((a) => a.kind !== 'jar');
  const cart = state.cart || [];
  const [payFrom, setPayFrom] = useState(cards[0]?.id || '');
  const from = cards.some((a) => a.id === payFrom) ? payFrom : cards[0]?.id || '';
  // rows keep their order while you type (newest at the bottom), income first
  const rows = [...cart].reverse().sort((a, b) => (a.kind === 'income' ? 0 : 1) - (b.kind === 'income' ? 0 : 1));
  const inMonth = cartInMonth(cart, month), bills = inMonth.filter((x) => x.kind !== 'income'), income = inMonth.filter((x) => x.kind === 'income');
  const total = sum(bills), paid = sum(bills.filter((x) => x.paid?.[month])), toGo = total - paid;
  const expected = sum(income), got = sum(income.filter((x) => x.paid?.[month]));
  const late = bills.filter((x) => !x.paid?.[month] && cartDue(x, month) < t);
  const spay = cart.filter((x) => x.kind === 'spay' && (x.left ?? 0) > 0), spayOwed = sum(spay, (x) => x.amount * x.left);
  const months = MONTHS.map((w, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const set = (id, patch) => dispatch({ type: 'list/set', list: 'cart', id, patch });
  const toggle = (x, ym) => dispatch(x.paid?.[ym] ? { type: 'cart/unpay', id: x.id, month: ym } : { type: 'cart/pay', id: x.id, month: ym, accountId: from || null });
  const ics = () => {
    const blob = new Blob([cartIcs(cart, month)], { type: 'text/calendar' }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `the-cart-${month}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      <div className="view-head">
        <div>
          <Headline><Cutout size="lg">the cart</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 14, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            {cart.length === 0
              ? <>an empty cart. type the first bill into the sheet below.</>
              : <><span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{peso(total)}</span> of bills in {monthLabel(month, true)} · {peso(paid)} paid, {peso(toGo)} to go{late.length ? <>, <span style={{ color: 'var(--butter)' }}>{plural(late.length, 'bill')} late</span></> : ''}{expected ? ` · ${peso(expected)} coming in` : ''}.</>}
          </div>
        </div>
        <div className="row wrap" style={{ gap: 12 }}>
          {cards.length > 0 && <label className="row type" style={{ gap: 6, fontSize: '.66rem', fontWeight: 700, color: 'var(--core)' }}>pay from <select value={from} onChange={(e) => setPayFrom(e.target.value)} style={{ width: 'auto', fontSize: '.74rem', padding: '.3em .5em' }}>{cards.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
          <div className="seg monthnav">
            <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">←</button>
            <button type="button" className="lbl" onClick={() => setMonth(now)} title={isNow ? monthLabel(month) : 'back to this month'}>{monthLabel(month)}{!isNow && <span className="faint"> · today</span>}</button>
            <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">→</button>
          </div>
        </div>
      </div>

      <div className="grid g4">
        <StatCard n={peso(total, true)} label="in the cart" note={bills.length ? `${plural(bills.length, 'bill')} in ${monthLabel(month, true)}` : 'no bills in it'} tape="check" seed="c1" small />
        <StatCard n={peso(toGo, true)} label="still to pay" note={late.length ? `${plural(late.length, 'bill')} past due` : toGo ? 'none late' : bills.length ? 'all paid. tidy.' : '—'} tape="blue" seed="c2" colour={late.length ? 'red' : toGo ? undefined : bills.length ? 'mint' : undefined} small />
        <StatCard n={peso(expected, true)} label="coming in" note={income.length ? `${peso(got)} of it landed` : 'nothing regular yet'} tape="dots" seed="c3" colour={got && got >= expected ? 'mint' : undefined} small />
        <StatCard n={peso(spayOwed, true)} label="SPayLater" note={spay.length ? `${plural(spay.length, 'plan')} still running` : 'no instalments'} tape="yellow" seed="c4" small />
      </div>

      <Paper className="ledger rel rise d1 mt2" style={{ padding: '18px 0 0' }}>
        <div className="row between sheet-head wrap" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 10 }}><Ribbon size="sm" colour="cobalt" tilt={-1.5}>The sheet</Ribbon><span className="type muted">type into the cells · tick a month when it is paid{cards.length ? ` (it comes off ${cards.find((a) => a.id === from)?.name || 'the card'})` : ''}</span></div>
          <span className="type faint" style={{ fontSize: '.64rem' }}>{year} · ✓ paid · ✓ landed</span>
        </div>
        <div className="xl-wrap">
          <table className="xl">
            <thead>
              <tr>
                <th className="n">#</th><th className="item">item</th><th>kind</th><th className="r">₱</th><th className="r" title="day of the month it is due">due</th><th className="r" title="instalments left (SPayLater)">left</th>
                {months.map((ym, i) => <th key={ym} className={`m ${ym === month ? 'cur' : ''} ${ym === now ? 'now' : ''}`}><button type="button" onClick={() => setMonth(ym)}>{MONTHS[i]}</button></th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((x, i) => {
                const inc = x.kind === 'income';
                return (
                  <tr key={x.id} className={`${inc ? 'inc' : ''} ${x.kind === 'spay' && !(x.left > 0) && !x.paid?.[month] ? 'done' : ''}`}>
                    <td className="n type">{i + 1}</td>
                    <td className="item"><input type="text" value={x.name} onChange={(e) => set(x.id, { name: e.target.value })} placeholder="name it" /></td>
                    <td><select value={x.kind} onChange={(e) => set(x.id, { kind: e.target.value, left: e.target.value === 'spay' ? (x.left ?? 1) : null })}>{Object.entries(CART_KINDS).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</select></td>
                    <td className="r"><input type="text" inputMode="numeric" className="num" value={x.amount ? x.amount.toLocaleString('en-US') : ''} onChange={(e) => set(x.id, { amount: Number(digits(e.target.value)) || 0 })} placeholder="0" /></td>
                    <td className="r"><input type="text" inputMode="numeric" className="num short" value={x.day || ''} onChange={(e) => set(x.id, { day: Math.min(31, Number(digits(e.target.value)) || 0) })} placeholder="1" /></td>
                    <td className="r">{x.kind === 'spay' ? <input type="text" inputMode="numeric" className="num short" value={x.left ?? ''} onChange={(e) => set(x.id, { left: Number(digits(e.target.value)) || 0 })} placeholder="0" /> : <span className="faint">—</span>}</td>
                    {months.map((ym) => {
                      const on = !!x.paid?.[ym], can = active(x, ym, now), due = cartDue(x, ym), isLate = !inc && !on && can && due < t;
                      return (
                        <td key={ym} className={`m ${ym === month ? 'cur' : ''}`}>
                          {can
                            ? <button type="button" className={`tick ${on ? (inc ? 'got' : 'paid') : ''} ${isLate ? 'late' : ''}`} onClick={() => toggle(x, ym)} title={on ? `${inc ? 'landed' : 'paid'} ${fmt(x.paid[ym])} · tap to undo` : `${inc ? 'got it' : 'pay it'} for ${MONTHS[Number(ym.slice(5)) - 1]} (due ${due.slice(8)})`} aria-pressed={on}>{on ? '✓' : isLate ? '!' : ''}</button>
                            : <span className="tick off" aria-hidden="true" />}
                        </td>
                      );
                    })}
                    <td><button type="button" className="x type faint" aria-label="Remove" onClick={() => { if (confirm(`Take ${x.name || 'this'} out of the cart for good?`)) dispatch({ type: 'list/remove', list: 'cart', id: x.id }); }}>✕</button></td>
                  </tr>
                );
              })}
              <NewRow n={rows.length + 1} onAdd={(item) => dispatch({ type: 'list/add', list: 'cart', item: { ...item, since: month, paid: {} } })} />
            </tbody>
            <tfoot>
              <tr>
                <td className="n" /><td className="item display" style={{ fontSize: '.95rem' }}>bills paid</td><td /><td className="r type"><b>{peso(sum(cart.filter((x) => x.kind !== 'income')))}</b><span className="faint"> / mo</span></td><td /><td />
                {months.map((ym) => { const v = sum(cart.filter((x) => x.kind !== 'income' && x.paid?.[ym])); return <td key={ym} className={`m type ${ym === month ? 'cur' : ''}`}>{v ? peso(v, true) : ''}</td>; })}
                <td />
              </tr>
              {cart.some((x) => x.kind === 'income') && <tr>
                <td className="n" /><td className="item display" style={{ fontSize: '.95rem' }}>came in</td><td /><td className="r type"><b style={{ color: 'var(--mint-deep)' }}>{peso(sum(cart.filter((x) => x.kind === 'income')))}</b><span className="faint"> / mo</span></td><td /><td />
                {months.map((ym) => { const v = sum(cart.filter((x) => x.kind === 'income' && x.paid?.[ym])); return <td key={ym} className={`m type ${ym === month ? 'cur' : ''}`} style={{ color: 'var(--mint-deep)' }}>{v ? peso(v, true) : ''}</td>; })}
                <td />
              </tr>}
            </tfoot>
          </table>
        </div>
        <div className="wlog-total">
          <span className="display" style={{ fontSize: '1rem' }}>{monthLabel(month, true)}</span>
          <span className="type total-split"><b style={{ color: toGo ? 'var(--red)' : 'var(--ink-faint)' }}>{peso(toGo)} to go</b><span className="faint"> · </span><b style={{ color: paid ? 'var(--mint-deep)' : 'var(--ink-faint)' }}>{peso(paid)} paid</b>{expected > 0 && <><span className="faint"> · </span><b style={{ color: 'var(--cobalt)' }}>{peso(expected)} coming in</b></>}</span>
        </div>
      </Paper>

      <div className="grid g3 mt2" style={{ alignItems: 'start' }}>
        <Paper pad className="rel rise d2">
          <div className="row between" style={{ marginBottom: 6 }}><Dymo tilt={-1}>this month</Dymo>{late.length > 0 && <Stamp size="sm" tilt={-6}>{plural(late.length, 'bill')} late</Stamp>}</div>
          {inMonth.length === 0 && <div className="hand muted" style={{ fontSize: '1rem' }}>nothing in {monthLabel(month, true)}.</div>}
          {[...inMonth].sort((a, b) => cartDue(a, month).localeCompare(cartDue(b, month))).map((x) => {
            const on = x.paid?.[month], due = cartDue(x, month), isLate = x.kind !== 'income' && !on && due < t, inc = x.kind === 'income';
            return <div key={x.id} className="row between type" style={{ fontSize: '.76rem', padding: '5px 0', borderTop: '1px solid rgb(var(--sh) / .12)', color: on ? 'var(--ink-faint)' : isLate ? 'var(--red)' : 'inherit' }}><span><span className="faint" style={{ marginRight: 8 }}>{due.slice(8)}</span><b style={{ textDecoration: on ? 'line-through' : 'none' }}>{x.name}</b></span><span style={{ color: inc && !on ? 'var(--mint-deep)' : 'inherit' }}>{inc ? '+' : ''}{peso(x.amount)}</span></div>;
          })}
        </Paper>
        <Paper pad className="rel rise d3">
          <div className="row between" style={{ marginBottom: 6 }}><Dymo tilt={1}>SPayLater</Dymo><span className="type faint" style={{ fontSize: '.66rem' }}>{spay.length ? `${peso(spayOwed)} still to pay` : 'no plans running'}</span></div>
          {spay.length === 0 && <div className="hand muted" style={{ fontSize: '1rem' }}>buy now, pay later shows up here with what is left on it.</div>}
          {spay.map((x) => <div key={x.id} className="row between type" style={{ fontSize: '.76rem', padding: '5px 0', borderTop: '1px solid rgb(var(--sh) / .12)' }}><span style={{ fontWeight: 700 }}>{x.name}</span><span><span className="muted">{peso(x.amount)} × {x.left}</span> <b>{peso(x.amount * x.left)}</b></span></div>)}
        </Paper>
        <div className="col" style={{ gap: 18 }}>
          <Paper pad className="rel rise d4">
            <Dymo tilt={-1}>reminders</Dymo>
            <div className="hand muted" style={{ fontSize: '1rem', margin: '6px 0 10px' }}>every bill, instalment and income as a calendar file: open it on the iPad and Google Calendar takes it.</div>
            <Btn size="sm" onClick={ics} disabled={!cart.length}>put the cart on my calendar</Btn>
          </Paper>
          <Sticky colour="butter" tilt={-1} className="rise d5" style={{ fontSize: '1.05rem', padding: '18px 16px 14px' }}>bills on the 1st, SPay on the 15th. pay the cart before the fun money.</Sticky>
        </div>
      </div>
    </div>
  );
}

/* the empty row at the foot of the sheet: type a name, an amount and a day, press enter */
function NewRow({ n, onAdd }) {
  const [d, setD] = useState({ name: '', kind: 'bill', amount: '', day: '', left: '' });
  const ok = d.name.trim() && Number(d.amount) > 0;
  const add = () => {
    if (!ok) return;
    onAdd({ name: d.name.trim(), kind: d.kind, amount: Number(d.amount), day: Math.min(31, Math.max(1, Number(d.day) || 1)), left: d.kind === 'spay' ? Math.max(1, Number(d.left) || 1) : null });
    setD({ name: '', kind: d.kind, amount: '', day: '', left: '' });
  };
  const enter = (e) => { if (e.key === 'Enter') add(); };
  return (
    <tr className="new">
      <td className="n type">{n}</td>
      <td className="item"><input type="text" value={d.name} placeholder="+ a bill, a plan, or what comes in" onChange={(e) => setD({ ...d, name: e.target.value })} onKeyDown={enter} /></td>
      <td><select value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })}>{Object.entries(CART_KINDS).map(([k, w]) => <option key={k} value={k}>{w}</option>)}</select></td>
      <td className="r"><input type="text" inputMode="numeric" className="num" value={d.amount} placeholder="₱" onChange={(e) => setD({ ...d, amount: digits(e.target.value) })} onKeyDown={enter} /></td>
      <td className="r"><input type="text" inputMode="numeric" className="num short" value={d.day} placeholder="day" maxLength={2} onChange={(e) => setD({ ...d, day: digits(e.target.value) })} onKeyDown={enter} /></td>
      <td className="r">{d.kind === 'spay' ? <input type="text" inputMode="numeric" className="num short" value={d.left} placeholder="mo" maxLength={2} onChange={(e) => setD({ ...d, left: digits(e.target.value) })} onKeyDown={enter} /> : <span className="faint">—</span>}</td>
      <td colSpan={12} className="m"><Btn size="xs" colour="cobalt" onClick={add} disabled={!ok}>add the row</Btn></td>
      <td />
    </tr>
  );
}
