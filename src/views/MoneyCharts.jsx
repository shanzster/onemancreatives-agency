// Money, the analytics tab: the year as charts. Paper-cut marks on cream, the brand's cobalt and red for the two
// series that are always "in" and "out"; a client keeps its own colour wherever it appears (names written on every
// bar, so colour is never the only cue). Every chart has a hover tooltip and "the numbers" underneath as a table.
import { useEffect, useRef, useState } from 'react';
import { Paper, Ribbon, Tape, Staple, Dot, Sticky, Star } from '../components/Scrap';
import StatCard from '../components/StatCard';
import { today, peso, monthKey, monthLabel, invoiceState, daysBetween, EXPENSE_CATS, COLOURS } from '../lib/util';

const sum = (list, f = (x) => x.amount) => list.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const colourOf = (c) => COLOURS[c?.colour]?.bg || 'var(--cobalt)';
const nice = (max) => { const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, max)))); const f = max / p; const s = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10; return s * p; };
const ticks = (max) => { const top = nice(max); const step = top / (top / nice(top / 4) >= 3 ? top / nice(top / 4) : 4); const out = []; for (let v = 0; v <= top + 1e-6; v += step) out.push(v); return { top, out }; };

function useWidth(ref) {
  const [w, setW] = useState(600);
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect(); }, [ref]);
  return w;
}
function useTip() {
  const [tip, setTip] = useState(null);
  const show = (e, lines) => { const r = e.currentTarget.closest('.chart').getBoundingClientRect(); setTip({ x: e.clientX - r.left, y: e.clientY - r.top, lines }); };
  return [tip, show, () => setTip(null)];
}
const Tip = ({ tip }) => tip && (
  <div className="chart-tip" style={{ left: tip.x, top: tip.y }}>
    {tip.lines.map((l, i) => <div key={i} className={i ? 'type' : 'type head'}>{l}</div>)}
  </div>
);
const Numbers = ({ cols, rows }) => (
  <details className="chart-table"><summary className="type">the numbers</summary>
    <table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table>
  </details>
);

export default function Analytics({ state, month, byId, openClient, setMonth }) {
  const t = today(), now = monthKey(t);
  const year = month.slice(0, 4);
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  const upTo = year === now.slice(0, 4) ? now : year < now.slice(0, 4) ? `${year}-12` : null;   // a future year has nothing yet
  const elapsed = months.filter((m) => upTo && m <= upTo);
  const paidJobs = state.commissions.filter((j) => j.status === 'paid');
  const series = months.map((m) => {
    const mi = state.invoices.filter((i) => i.month === m), mj = paidJobs.filter((j) => (j.paidOn || j.due).startsWith(m));
    return { m, got: sum(mi.filter((i) => i.status === 'paid')) + sum(mj, (j) => j.fee), due: sum(mi.filter((i) => ['sent'].includes(i.status))), out: sum(state.expenses.filter((e) => e.date.startsWith(m))) };
  });
  const ytd = series.filter((s) => elapsed.includes(s.m));
  const collected = sum(ytd, (s) => s.got), spent = sum(ytd, (s) => s.out), kept = collected - spent;
  const avg = elapsed.length ? collected / elapsed.length : 0;
  const active = state.clients.filter((c) => c.status !== 'paused');
  const mrr = sum(active, (c) => c.retainer);
  const owedInv = state.invoices.filter((i) => ['sent', 'late'].includes(invoiceState(i, t)));
  const aging = { fresh: owedInv.filter((i) => i.due >= t), late: owedInv.filter((i) => i.due < t && daysBetween(i.due, t) <= 14), old: owedInv.filter((i) => daysBetween(i.due, t) > 14) };
  const owed = sum(owedInv);
  const bestMonth = ytd.reduce((b, s) => (s.got > (b?.got || 0) ? s : b), null);

  // by client: what each paid this year (invoices paid in the year + paid jobs)
  const byClient = state.clients.map((c) => ({ c, v: sum(state.invoices.filter((i) => i.clientId === c.id && i.status === 'paid' && i.month.startsWith(year))) + sum(paidJobs.filter((j) => j.clientId === c.id && (j.paidOn || j.due).startsWith(year)), (j) => j.fee) }))
    .filter((r) => r.v > 0).sort((a, b) => b.v - a.v);
  const walkIns = sum(paidJobs.filter((j) => !j.clientId && (j.paidOn || j.due).startsWith(year)), (j) => j.fee);
  const clientTotal = sum(byClient, (r) => r.v) + walkIns;
  // by category
  const yearExps = state.expenses.filter((e) => e.date.startsWith(year));
  const byCat = EXPENSE_CATS.map((cat) => ({ cat, v: sum(yearExps.filter((e) => e.cat === cat)), back: sum(yearExps.filter((e) => e.cat === cat && e.rebillTo)) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v);
  // days to get paid, per client
  const payDays = state.clients.map((c) => { const paid = state.invoices.filter((i) => i.clientId === c.id && i.status === 'paid' && i.paid && i.issued); return { c, n: paid.length, days: paid.length ? sum(paid, (i) => daysBetween(i.issued, i.paid)) / paid.length : null }; }).filter((r) => r.days != null).sort((a, b) => b.days - a.days);

  return (
    <div className="analytics">
      <div className="grid g4">
        <StatCard n={peso(collected, true)} label={`collected · ${year}`} note={bestMonth ? `best month ${monthLabel(bestMonth.m, true)}, ${peso(bestMonth.got, true)}` : 'nothing in yet'} tape="check" seed="a1" small />
        <StatCard n={peso(kept, true)} label="kept" note={collected ? `${Math.round((kept / collected) * 100)}% of what came in. ${peso(spent, true)} went out.` : 'spent ' + peso(spent, true)} tape="blue" seed="a2" colour={kept < 0 ? 'red' : 'mint'} small />
        <StatCard n={peso(mrr, true)} label="retainers / month" note={`${plural(active.length, 'client')} on the desk · avg month ${peso(avg, true)}`} tape="dots" seed="a3" small />
        <StatCard n={peso(owed, true)} label="out there" note={aging.old.length ? `${plural(aging.old.length, 'invoice')} over two weeks late` : aging.late.length ? `${plural(aging.late.length, 'invoice')} a little late` : owed ? 'all still inside terms' : 'nothing owed. frame it.'} tape="yellow" seed="a4" colour={aging.old.length ? 'red' : 'cobalt'} small />
      </div>

      <div className="grid g2 mt2" style={{ gap: 28, alignItems: 'start' }}>
        <RunningTotal series={series} elapsed={elapsed} month={month} setMonth={setMonth} year={year} />
        <InOut series={series} elapsed={elapsed} month={month} setMonth={setMonth} year={year} now={now} />
        <ByClient rows={byClient} walkIns={walkIns} total={clientTotal} year={year} openClient={openClient} />
        <ByCategory rows={byCat} total={sum(byCat, (r) => r.v)} year={year} />
        <PayDays rows={payDays} />
        <Aging aging={aging} owed={owed} byId={byId} />
      </div>
    </div>
  );
}

/* ---------- the year, running: cumulative in vs out ---------- */
function RunningTotal({ series, elapsed, month, setMonth, year }) {
  const ref = useRef(null); const W = useWidth(ref); const [tip, show, hide] = useTip();
  const H = 220, L = 46, R = 70, T = 18, B = 26;
  const pts = []; let gi = 0, go = 0;
  for (const s of series) { if (!elapsed.includes(s.m)) break; gi += s.got; go += s.out; pts.push({ m: s.m, inn: gi, out: go }); }
  const { top, out: ys } = ticks(Math.max(1, ...pts.map((p) => Math.max(p.inn, p.out))));
  const x = (i) => L + (i / 11) * (W - L - R), y = (v) => T + (1 - v / top) * (H - T - B);
  const path = (k) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1], li = pts.length - 1;
  return (
    <Paper pad className="rel rise d1 chart-card">
      <Tape kind="blue" x="18%" r={-4} w="80px" />
      <div className="row between mb" style={{ alignItems: 'flex-start' }}>
        <div><Ribbon size="sm" colour="cobalt" tilt={-1}>{year}, running</Ribbon><div className="hand muted" style={{ fontSize: '1.05rem', marginTop: 6 }}>everything collected so far against everything spent</div></div>
        <div className="legend type" style={{ fontSize: '.7rem', fontWeight: 700, paddingTop: 4 }}><span><i className="sw" style={{ background: 'var(--cobalt)' }} />in</span><span><i className="sw" style={{ background: 'var(--red)' }} />out</span></div>
      </div>
      <div className="chart" ref={ref} onMouseLeave={hide}>
        <svg width={W} height={H} role="img" aria-label={`Running totals for ${year}: ${last ? `${peso(last.inn)} in, ${peso(last.out)} out` : 'nothing yet'}`}>
          {ys.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid-line" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{peso(v, true)}</text></g>)}
          {series.map((s, i) => <text key={s.m} x={x(i)} y={H - 8} textAnchor="middle" className={s.m === month ? 'cur' : ''}>{monthLabel(s.m, true).slice(0, 1)}</text>)}
          {pts.length > 1 && <><path d={path('out')} className="line red" /><path d={path('inn')} className="line cobalt" /></>}
          {last && <>
            <circle cx={x(li)} cy={y(last.out)} r={5} className="dot red" /><text x={x(li) + 10} y={y(last.out) + 4} className="end">out {peso(last.out, true)}</text>
            <circle cx={x(li)} cy={y(last.inn)} r={5} className="dot cobalt" /><text x={x(li) + 10} y={y(last.inn) + 4} className="end" style={{ fontWeight: 700 }}>in {peso(last.inn, true)}</text>
          </>}
          {pts.map((p, i) => <rect key={p.m} x={x(i) - (W - L - R) / 22} y={T} width={(W - L - R) / 11} height={H - T - B} fill="transparent" style={{ cursor: 'pointer' }} onMouseMove={(e) => show(e, [monthLabel(p.m), `${peso(p.inn)} in so far`, `${peso(p.out)} out so far`, `${peso(p.inn - p.out)} kept`])} onClick={() => setMonth(p.m)} />)}
          {tip && <line x1={tip.x} x2={tip.x} y1={T} y2={H - B} className="crosshair" />}
        </svg>
        <Tip tip={tip} />
      </div>
      <Numbers cols={['month', 'in so far', 'out so far', 'kept']} rows={pts.map((p) => [monthLabel(p.m, true), peso(p.inn), peso(p.out), peso(p.inn - p.out)])} />
    </Paper>
  );
}

/* ---------- in vs out, month by month: paired columns ---------- */
function InOut({ series, elapsed, month, setMonth, year, now }) {
  const ref = useRef(null); const W = useWidth(ref); const [tip, show, hide] = useTip();
  const H = 220, L = 46, R = 10, T = 22, B = 26;
  const { top, out: ys } = ticks(Math.max(1, ...series.map((s) => Math.max(s.got + s.due, s.out))));
  const slot = (W - L - R) / 12, bw = Math.min(24, Math.max(6, slot * 0.34));
  const x = (i) => L + i * slot + slot / 2, y = (v) => T + (1 - v / top) * (H - T - B);
  const peak = series.reduce((b, s) => (s.got + s.due > (b?.got + b?.due || 0) ? s : b), null);
  return (
    <Paper pad className="rel rise d2 chart-card">
      <Tape kind="check" x="70%" r={3} w="80px" />
      <div className="row between mb" style={{ alignItems: 'flex-start' }}>
        <div><Ribbon size="sm" colour="red" tilt={1}>in vs out</Ribbon><div className="hand muted" style={{ fontSize: '1.05rem', marginTop: 6 }}>month by month. the pale top of a blue bar is still owed.</div></div>
        <div className="legend type" style={{ fontSize: '.7rem', fontWeight: 700, paddingTop: 4 }}><span><i className="sw" style={{ background: 'var(--cobalt)' }} />in</span><span><i className="sw" style={{ background: 'var(--cobalt-light)' }} />owed</span><span><i className="sw" style={{ background: 'var(--red)' }} />out</span></div>
      </div>
      <div className="chart" ref={ref} onMouseLeave={hide}>
        <svg width={W} height={H} role="img" aria-label={`In and out by month, ${year}`}>
          {ys.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid-line" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{peso(v, true)}</text></g>)}
          {series.map((s, i) => {
            const cx = x(i), gx = cx - bw - 1, rx = cx + 1, h = (v) => Math.max(0, y(0) - y(v));
            const label = (s.m === now || s === peak) && s.got + s.due > 0;
            return (
              <g key={s.m} style={{ cursor: 'pointer' }} onMouseMove={(e) => show(e, [monthLabel(s.m), `${peso(s.got)} in`, s.due ? `${peso(s.due)} still owed` : null, `${peso(s.out)} out`, `${peso(s.got - s.out)} kept`].filter(Boolean))} onClick={() => setMonth(s.m)}>
                <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
                {s.got > 0 && <rect x={gx} y={y(s.got)} width={bw} height={h(s.got)} rx={s.due ? 0 : 4} className="col cobalt" />}
                {s.due > 0 && <rect x={gx} y={y(s.got + s.due) } width={bw} height={Math.max(0, h(s.due) - 2)} rx={4} className="col cobalt light" />}
                {s.out > 0 && <rect x={rx} y={y(s.out)} width={bw} height={h(s.out)} rx={4} className="col red" />}
                {label && <text x={gx + bw / 2} y={y(s.got + s.due) - 5} textAnchor="middle" className="cap">{peso(s.got + s.due, true)}</text>}
                <text x={cx} y={H - 8} textAnchor="middle" className={s.m === month ? 'cur' : ''}>{monthLabel(s.m, true).slice(0, 1)}</text>
                {!elapsed.includes(s.m) && <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} className="future" />}
              </g>
            );
          })}
          <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="axis" />
        </svg>
        <Tip tip={tip} />
      </div>
      <Numbers cols={['month', 'in', 'owed', 'out', 'kept']} rows={series.map((s) => [monthLabel(s.m, true), peso(s.got), peso(s.due), peso(s.out), peso(s.got - s.out)])} />
    </Paper>
  );
}

/* ---------- who pays the bills: horizontal bars, each client in its own colour, named ---------- */
function ByClient({ rows, walkIns, total, year, openClient }) {
  const max = Math.max(1, ...rows.map((r) => r.v), walkIns);
  const [tip, show, hide] = useTip();
  return (
    <Paper pad className="rel rise d3 chart-card">
      <Tape kind="dots" x="40%" r={-2} w="86px" />
      <Star size={22} style={{ position: 'absolute', right: -6, top: -8, transform: 'rotate(14deg)', zIndex: 5 }} />
      <Ribbon size="sm" colour="ink" tilt={-1}>who pays the bills</Ribbon>
      <div className="hand muted" style={{ fontSize: '1.05rem', margin: '6px 0 12px' }}>{total ? `${peso(total)} collected in ${year}${rows[0] ? `. ${rows[0].c.short} is ${Math.round((rows[0].v / total) * 100)}% of it.` : ''}` : `nobody has paid yet in ${year}`}</div>
      <div className="chart hbars" onMouseLeave={hide}>
        {rows.map((r) => (
          <button type="button" key={r.c.id} className="hrow" onClick={() => openClient(r.c.id)} onMouseMove={(e) => show(e, [r.c.name, `${peso(r.v)} this year`, `${Math.round((r.v / total) * 100)}% of the total`, `retainer ${peso(r.c.retainer)}`])}>
            <span className="row" style={{ gap: 7, minWidth: 0 }}><Dot colour={r.c.colour} /><span className="name">{r.c.short}</span></span>
            <span className="track"><i style={{ width: `${(r.v / max) * 100}%`, background: colourOf(r.c) }} /></span>
            <span className="val type">{peso(r.v, true)}</span>
          </button>
        ))}
        {walkIns > 0 && <div className="hrow" onMouseMove={(e) => show(e, ['one-off jobs, no client folder', peso(walkIns)])}><span className="row" style={{ gap: 7 }}><Dot colour="var(--cream-2)" /><span className="name">walk-ins</span></span><span className="track"><i style={{ width: `${(walkIns / max) * 100}%`, background: 'var(--kraft)' }} /></span><span className="val type">{peso(walkIns, true)}</span></div>}
        {rows.length === 0 && walkIns === 0 && <div className="hand big muted">nothing collected yet.</div>}
        <Tip tip={tip} />
      </div>
      <Numbers cols={['client', `paid in ${year}`, 'share']} rows={[...rows.map((r) => [r.c.name, peso(r.v), `${Math.round((r.v / total) * 100)}%`]), ...(walkIns ? [['walk-ins', peso(walkIns), `${Math.round((walkIns / total) * 100)}%`]] : [])]} />
    </Paper>
  );
}

/* ---------- where it goes: expenses by category, one colour ---------- */
const CAT_WORD = { software: 'subscriptions', ads: 'ad spend', gear: 'gear', travel: 'travel', other: 'misc' };
function ByCategory({ rows, total, year }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  const back = sum(rows, (r) => r.back);
  const [tip, show, hide] = useTip();
  return (
    <Paper pad className="rel rise d3 chart-card">
      <Tape kind="yellow" x="62%" r={4} w="78px" />
      <Ribbon size="sm" colour="cobalt" tilt={1}>where it goes</Ribbon>
      <div className="hand muted" style={{ fontSize: '1.05rem', margin: '6px 0 12px' }}>{total ? `${peso(total)} out the door in ${year}${back ? `, ${peso(back)} of it billed back to clients` : ''}` : `nothing spent in ${year}`}</div>
      <div className="chart hbars" onMouseLeave={hide}>
        {rows.map((r) => (
          <div key={r.cat} className="hrow" onMouseMove={(e) => show(e, [CAT_WORD[r.cat], `${peso(r.v)} this year`, `${Math.round((r.v / total) * 100)}% of spend`, r.back ? `${peso(r.back)} billed back` : 'nothing billed back'])}>
            <span className="name">{CAT_WORD[r.cat]}</span>
            <span className="track"><i style={{ width: `${(r.v / max) * 100}%`, background: 'var(--cobalt)' }}>{r.back > 0 && <b style={{ width: `${(r.back / r.v) * 100}%` }} />}</i></span>
            <span className="val type">{peso(r.v, true)}</span>
          </div>
        ))}
        {rows.length === 0 && <div className="hand big muted">nothing spent.</div>}
        <Tip tip={tip} />
      </div>
      {back > 0 && <div className="type faint" style={{ fontSize: '.64rem', marginTop: 6 }}>the hatched end of a bar is the part a client pays back</div>}
      <Numbers cols={['category', 'spent', 'billed back', 'share']} rows={rows.map((r) => [CAT_WORD[r.cat], peso(r.v), peso(r.back), `${Math.round((r.v / total) * 100)}%`])} />
    </Paper>
  );
}

/* ---------- days to get paid: a dot per client, the 7-day term as a dashed line ---------- */
function PayDays({ rows }) {
  const ref = useRef(null); const W = useWidth(ref); const [tip, show, hide] = useTip();
  const L = 92, R = 40, rowH = 30, T = 24, H = T + Math.max(1, rows.length) * rowH + 10;
  const max = Math.max(14, ...rows.map((r) => r.days));
  const x = (d) => L + (d / max) * (W - L - R);
  const slow = rows.filter((r) => r.days > 7).length;
  return (
    <Paper pad className="rel rise d4 chart-card">
      <Tape kind="plain" x="30%" r={-3} w="70px" />
      <Ribbon size="sm" colour="ink" tilt={1}>days to get paid</Ribbon>
      <div className="hand muted" style={{ fontSize: '1.05rem', margin: '6px 0 8px' }}>{rows.length ? (slow ? `${plural(slow, 'client')} usually pay after the 7-day term` : 'everyone pays inside the week. keep them.') : 'no paid invoices yet, nothing to measure'}</div>
      <div className="chart" ref={ref} onMouseLeave={hide}>
        <svg width={W} height={H} role="img" aria-label="Average days from invoice to payment, per client">
          <line x1={x(7)} x2={x(7)} y1={T - 10} y2={H - 6} className="ref" /><text x={x(7) + 5} y={T - 10} className="ref-lbl">due · 7 days</text>
          {rows.map((r, i) => {
            const cy = T + i * rowH + rowH / 2;
            return (
              <g key={r.c.id} onMouseMove={(e) => show(e, [r.c.name, `${Math.round(r.days)} days on average`, `over ${plural(r.n, 'paid invoice')}`])}>
                <rect x={0} y={cy - rowH / 2} width={W} height={rowH} fill="transparent" />
                <text x={L - 10} y={cy + 4} textAnchor="end" className="row-lbl">{r.c.short}</text>
                <line x1={L} x2={x(r.days)} y1={cy} y2={cy} className="stem" />
                <circle cx={x(r.days)} cy={cy} r={6} className={`dot ${r.days > 7 ? 'red' : 'cobalt'}`} />
                <text x={x(r.days) + 11} y={cy + 4} className="end">{Math.round(r.days)}d</text>
              </g>
            );
          })}
        </svg>
        <Tip tip={tip} />
      </div>
      <Numbers cols={['client', 'avg days', 'paid invoices']} rows={rows.map((r) => [r.c.name, Math.round(r.days), r.n])} />
    </Paper>
  );
}

/* ---------- what is owed, by age ---------- */
function Aging({ aging, owed, byId }) {
  const buckets = [['inside terms', aging.fresh, 'var(--cobalt)'], ['1 to 14 days late', aging.late, 'var(--butter-deep)'], ['over two weeks late', aging.old, 'var(--red)']];
  const max = Math.max(1, ...buckets.map(([, l]) => sum(l)));
  const [tip, show, hide] = useTip();
  return (
    <Paper pad className="rel rise d4 chart-card">
      <Tape kind="check" x="55%" r={2} w="80px" />
      <Staple x={12} y={10} r={6} />
      <Ribbon size="sm" colour={aging.old.length ? 'red' : 'cobalt'} tilt={-1}>out there, by age</Ribbon>
      <div className="hand muted" style={{ fontSize: '1.05rem', margin: '6px 0 12px' }}>{owed ? `${peso(owed)} sent and not yet paid` : 'nothing owed right now.'}</div>
      <div className="chart hbars" onMouseLeave={hide}>
        {buckets.map(([name, list, colour]) => (
          <div key={name} className="hrow" onMouseMove={(e) => show(e, [name, peso(sum(list)), ...list.slice(0, 6).map((i) => `${byId[i.clientId]?.short || i.billTo?.name || 'one-off'} · ${i.number} · ${peso(i.amount)}`)])}>
            <span className="name">{name}</span>
            <span className="track"><i style={{ width: `${(sum(list) / max) * 100}%`, background: colour }} /></span>
            <span className="val type">{list.length ? peso(sum(list), true) : '—'}</span>
          </div>
        ))}
        <Tip tip={tip} />
      </div>
      {aging.old.length > 0 && <Sticky colour="pink" tilt={-1.5} style={{ marginTop: 14, fontSize: '1.05rem' }}>call them: {aging.old.map((i) => byId[i.clientId]?.short || i.billTo?.name).filter(Boolean).join(', ')}.</Sticky>}
      <Numbers cols={['age', 'invoices', 'amount']} rows={buckets.map(([name, list]) => [name, list.length, peso(sum(list))])} />
    </Paper>
  );
}
