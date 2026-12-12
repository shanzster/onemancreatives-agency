// What the paper head knows about the desk: a compact digest of today's data (names, amounts, dates), never the
// email bodies or screenshots. Rebuilt for every question so it is always current. Kept under ~12k characters.
import { today, invoiceState, daysBetween, monthKey, shiftMonth, addDays, weekStart, walletBalances, cartInMonth, cartDue } from './util';

const sum = (list, f = (x) => x.amount) => list.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const take = (list, n) => list.slice(0, n);

export function deskDigest(state) {
  const t = today(), m = monthKey(t);
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const who = (id) => byId[id]?.short || null;
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(m, i - 11));
  const series = months.map((mm) => {
    const mi = state.invoices.filter((i) => i.month === mm);
    const mj = state.commissions.filter((j) => j.status === 'paid' && (j.paidOn || j.due).startsWith(mm));
    return { month: mm, collected: sum(mi.filter((i) => i.status === 'paid')) + sum(mj, (j) => j.fee), owed: sum(mi.filter((i) => i.status === 'sent')), spent: sum(state.expenses.filter((e) => e.date.startsWith(mm))) };
  });
  const open = state.tasks.filter((x) => x.lane !== 'done').sort((a, b) => a.due.localeCompare(b.due));
  const ws = weekStart(t), we = addDays(ws, 6);
  const recentInv = state.invoices.filter((i) => i.month >= shiftMonth(m, -2)).map((i) => { const st = invoiceState(i, t); return { number: i.number, client: who(i.clientId) || i.billTo?.name || 'one-off', month: i.month, amount: i.amount, status: st, ...(st === 'late' ? { daysLate: daysBetween(i.due, t) } : {}), due: i.due }; });
  const exps = state.expenses.filter((e) => e.date.startsWith(m));
  const byCat = {}; for (const e of exps) byCat[e.cat] = (byCat[e.cat] || 0) + e.amount;
  // the wallet is Sean's own money (cards, cash, e-wallets), apart from the business ledger above
  const bal = walletBalances(state.accounts || [], state.spends || []);
  const wOut = (state.spends || []).filter((x) => x.kind === 'out' && x.date.startsWith(m));
  const wCat = {}; for (const x of wOut) wCat[x.cat] = (wCat[x.cat] || 0) + x.amount;
  const wallet = {
    note: 'personal money, not the business',
    accounts: (state.accounts || []).filter((a) => a.kind !== 'jar').map((a) => ({ name: a.name, kind: a.kind, balance: Math.round(bal[a.id] || 0) })),
    jars: (state.accounts || []).filter((a) => a.kind === 'jar').map((a) => ({ name: a.name, saved: Math.round(bal[a.id] || 0), target: a.target || null })),
    total: Math.round(Object.values(bal).reduce((a, b) => a + b, 0)),
    spentThisMonth: sum(wOut), byCategory: wCat, cameInThisMonth: sum((state.spends || []).filter((x) => x.kind === 'in' && x.date.startsWith(m))),
    budget: { monthly: state.budget?.monthly || 0, left: (state.budget?.monthly || 0) ? (state.budget.monthly - sum(wOut)) : null, categoryLimits: state.budget?.cats || {} },
    owedToMe: (state.ious || []).filter((x) => !x.paid).map((x) => ({ who: x.who, amount: x.amount, note: x.note || null, since: x.date })),
    owedToMeTotal: sum((state.ious || []).filter((x) => !x.paid)),
    cartThisMonth: cartInMonth(state.cart || [], m).map((x) => ({ name: x.name, kind: x.kind === 'income' ? 'income (comes in)' : x.kind, amount: x.amount, due: cartDue(x, m), done: !!x.paid?.[m], ...(x.kind === 'spay' ? { instalmentsLeft: x.left } : {}) })),
    recent: take([...(state.spends || [])].sort((a, b) => b.date.localeCompare(a.date)), 12).map((x) => ({ date: x.date, kind: x.kind, amount: x.amount, note: x.note, cat: x.cat, account: (state.accounts || []).find((a) => a.id === x.accountId)?.name || null })),
  };
  return {
    today: t, currency: 'PHP (₱)', owner: state.profile.name, business: state.profile.business,
    clients: state.clients.map((c) => ({ name: c.name, short: c.short, contact: c.contact, retainer: c.retainer, status: c.status, platforms: c.platforms })),
    tasks: { open: open.length, overdue: open.filter((x) => x.due < t).length, next: take(open, 20).map((x) => ({ title: x.title, due: x.due, lane: x.lane, client: who(x.clientId), priority: x.priority })) },
    approvalsWaiting: state.approvals.filter((a) => a.status === 'waiting').map((a) => ({ title: a.title, client: who(a.clientId), since: a.sent || a.date || null })),
    postsThisWeek: state.posts.filter((p) => p.date >= ws && p.date <= we).map((p) => ({ date: p.date, title: p.title, client: who(p.clientId), platform: p.platform, status: p.status })),
    invoices: { recent: recentInv, stillOwed: sum(state.invoices.filter((i) => ['sent', 'late'].includes(invoiceState(i, t)))), lateCount: recentInv.filter((i) => i.status === 'late').length },
    commissions: state.commissions.filter((j) => j.status !== 'paid').map((j) => ({ title: j.title, who: who(j.clientId) || j.who, fee: j.fee, deposit: j.deposit, due: j.due, status: j.status })),
    expensesThisMonth: { total: sum(exps), byCategory: byCat, toBillBack: sum(exps.filter((e) => e.rebillTo)) },
    last12Months: series,
    projects: state.projects.map((p) => ({ title: p.title, status: p.status, due: p.due, client: who(p.clientId) })),
    campaignsLive: state.campaigns.filter((a) => a.status === 'live').map((a) => ({ name: a.name, client: who(a.clientId), platform: a.type, leads: a.leads || 0 })),
    emails: { scheduled: state.emails.filter((e) => e.status === 'scheduled').map((e) => ({ subject: e.subject, client: who(e.clientId), date: e.date })) },
    reading: state.reading.map((r) => ({ title: r.title, by: r.by, status: r.status })),
    loomsUnwatched: state.looms.filter((l) => !l.watched).length,
    drink: state.profile.drink || null,
    wallet,
  };
}
