import { useEffect, useReducer, useRef } from 'react';
import { loadDesk, pushDesk } from './lib/firebase';
import { CLIENTS, POSTS, TASKS, APPROVALS, NOTES, INVOICES, COMMISSIONS, EXPENSES, PROFILE, PROJECTS, CAMPAIGNS, AUDIENCES, EMAILS, READING, LOOMS, ACCOUNTS, SPENDS, BUDGET, IOUS, CART, IOU_STARTER } from './data/seed';
import { uid, today, addDays } from './lib/util';

const KEY = 'seans-desk-v1';

function fresh() { return withSerials({ version: 1, clients: CLIENTS, posts: POSTS, tasks: TASKS, approvals: APPROVALS, notes: NOTES, invoices: INVOICES, commissions: COMMISSIONS, expenses: EXPENSES, profile: PROFILE, projects: PROJECTS, campaigns: CAMPAIGNS, audiences: AUDIENCES, emails: EMAILS, reading: READING, looms: LOOMS, accounts: ACCOUNTS, spends: SPENDS, budget: BUDGET, ious: IOUS, cart: CART }); }
/** every invoice carries a running serial (the big number next to INVOICE); older saves get theirs in order */
function withSerials(s) {
  let next = 1; const taken = new Set(s.invoices.map((i) => i.serial).filter(Boolean));
  const give = () => { while (taken.has(next)) next += 1; taken.add(next); return next; };
  return { ...s, invoices: s.invoices.map((i) => (i.serial ? i : { ...i, serial: give() })) };
}
/** Desks saved while the app still shipped sample records carry them in the browser and in the cloud: those records
 *  had fixed ids (the seeded subscriptions and seven sample expenses; the sample retainer clients), so they can be
 *  told from anything typed in (which gets a random id) and dropped on load. The next sync then clears the cloud copy. */
const SEED_IDS = [/^e-2026-\d\d-(adobe|canva|capcut)$/, /^e0[1-7]$/, /^i-2026-\d\d-(bun|kilo|mango|nine|moon|loop)$/];
const SEED_CLIENTS = new Set(['bun', 'kilo', 'mango', 'nine', 'moon', 'loop']);
const seeded = (x) => SEED_IDS.some((re) => re.test(x.id || '')) || (x.since && SEED_CLIENTS.has(x.id));
function scrub(s) {
  const out = { ...s };
  for (const k of ['expenses', 'invoices', 'clients', 'posts', 'tasks', 'approvals', 'notes', 'commissions']) {
    const list = s[k]; if (!Array.isArray(list)) continue;
    const kept = list.filter((x) => !seeded(x) && !(x.clientId && SEED_CLIENTS.has(x.clientId)));
    if (kept.length !== list.length) out[k] = kept;
  }
  return out;
}
/** a desk saved before the wallet existed has no budget: it gets an empty one, and a budget missing its categories gets them */
const mergeBudget = (b) => ({ ...BUDGET, ...(b || {}), cats: { ...(b?.cats || {}) } });
/** a desk saved before the utang page existed gets the people who owed Sean then; a desk that has the list keeps it */
const mergeIous = (list) => (Array.isArray(list) ? list : IOU_STARTER());
function init() {
  try {
    const s = scrub(JSON.parse(localStorage.getItem(KEY)) || {});
    // a desk saved before the money ledger existed keeps its own data and gains the ledger
    if (s && s.version === 1) return withSerials({ ...fresh(), ...s, invoices: s.invoices || INVOICES, commissions: s.commissions || COMMISSIONS, expenses: s.expenses || EXPENSES, profile: { ...PROFILE, ...(s.profile || {}) }, campaigns: s.campaigns || CAMPAIGNS, audiences: { ...AUDIENCES, ...(s.audiences || {}) }, budget: mergeBudget(s.budget), ious: mergeIous(s.ious) });
  } catch { /* ignore */ }
  return fresh();
}

function invoiceNumber(invoices, month) {
  const n = invoices.filter((i) => i.month === month).length + 1;
  return `INV-${month.slice(2, 4)}${month.slice(5, 7)}-${String(n).padStart(2, '0')}`;
}
function draftInvoice(invoices, client, month) {
  const t = today();
  const issued = t.slice(0, 7) === month ? t : `${month}-01`; // past and future months are dated the 1st
  return { id: uid(), serial: nextSerial(invoices), number: invoiceNumber(invoices, month), clientId: client.id, month, amount: client.retainer, status: 'draft', issued, due: addDays(issued, 7) };
}
const nextSerial = (invoices) => invoices.reduce((m, i) => Math.max(m, i.serial || 0), 0) + 1;
function blankInvoice(invoices) {
  const t = today(); const month = t.slice(0, 7);
  return { id: uid(), serial: nextSerial(invoices), number: invoiceNumber(invoices, month), clientId: null, month, amount: 0, status: 'draft', issued: t, due: addDays(t, 7), currency: '₱', billTo: { name: '', company: '', email: '' }, lines: [{ description: '', unit: 0, qty: 1, qtyUnit: '' }] };
}

function reducer(s, a) {
  switch (a.type) {
    case 'task/move': return { ...s, tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, lane: a.lane } : t)) };
    case 'task/add': return { ...s, tasks: [{ id: uid(), lane: 'todo', priority: 'normal', due: today(), ...a.task }, ...s.tasks] };
    case 'task/remove': return { ...s, tasks: s.tasks.filter((t) => t.id !== a.id) };
    case 'post/status': return { ...s, posts: s.posts.map((p) => (p.id === a.id ? { ...p, status: a.status } : p)) };
    case 'post/update': return { ...s, posts: s.posts.map((p) => (p.id === a.id ? { ...p, ...a.patch } : p)) };
    case 'post/add': return { ...s, posts: [...s.posts, { id: uid(), status: 'idea', caption: '', ...a.post }] };
    case 'post/remove': return { ...s, posts: s.posts.filter((p) => p.id !== a.id) };
    case 'approval/set': return { ...s, approvals: s.approvals.map((x) => (x.id === a.id ? { ...x, status: a.status } : x)) };
    case 'note/add': return { ...s, notes: [{ id: uid(), date: today(), colour: 'butter', ...a.note }, ...s.notes] };
    case 'note/remove': return { ...s, notes: s.notes.filter((n) => n.id !== a.id) };
    case 'client/status': return { ...s, clients: s.clients.map((c) => (c.id === a.id ? { ...c, status: a.status } : c)) };
    case 'client/add': return { ...s, clients: [...s.clients, { id: uid(), status: 'active', since: today(), platforms: [], retainer: 0, postsTarget: 8, brand: [], hashtags: [], goals: '', voice: '', contact: '', role: '', email: '', phone: '', industry: '', ...a.client }] };
    case 'client/update': return { ...s, clients: s.clients.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) };
    case 'client/remove': return { ...s, clients: s.clients.filter((c) => c.id !== a.id), tasks: s.tasks.filter((x) => x.clientId !== a.id), posts: s.posts.filter((x) => x.clientId !== a.id), approvals: s.approvals.filter((x) => x.clientId !== a.id), notes: s.notes.filter((x) => x.clientId !== a.id) };

    /* money */
    case 'invoice/draft': {
      const c = s.clients.find((x) => x.id === a.clientId); if (!c) return s;
      if (s.invoices.some((i) => i.clientId === a.clientId && i.month === a.month)) return s;
      return { ...s, invoices: [...s.invoices, draftInvoice(s.invoices, c, a.month)] };
    }
    case 'invoice/month': {
      const list = [...s.invoices];
      for (const c of s.clients) {
        if (c.status === 'paused') continue;
        if (list.some((i) => i.clientId === c.id && i.month === a.month)) continue;
        list.push(draftInvoice(list, c, a.month));
      }
      return { ...s, invoices: list };
    }
    case 'invoice/set': {
      const t = today();
      return { ...s, invoices: s.invoices.map((i) => {
        if (i.id !== a.id) return i;
        const n = { ...i, status: a.status };
        if (a.status === 'draft') { delete n.sent; delete n.paid; }
        if (a.status === 'sent') { n.sent = n.sent || t; delete n.paid; if (!i.sent) n.due = addDays(t, 7); }
        if (a.status === 'paid') { n.sent = n.sent || t; n.paid = t; }
        return n;
      }) };
    }
    case 'invoice/new': return { ...s, invoices: [...s.invoices, blankInvoice(s.invoices)] };
    case 'invoice/update': return { ...s, invoices: s.invoices.map((i) => (i.id === a.id ? { ...i, ...a.patch } : i)) };
    case 'profile/update': return { ...s, profile: { ...s.profile, ...a.patch } };
    case 'invoice/amount': return { ...s, invoices: s.invoices.map((i) => (i.id === a.id ? { ...i, amount: a.amount } : i)) };
    case 'invoice/remove': return { ...s, invoices: s.invoices.filter((i) => i.id !== a.id) };
    case 'commission/add': return { ...s, commissions: [{ id: uid(), status: 'quoted', deposit: 0, booked: today(), notes: '', clientId: null, ...a.commission }, ...s.commissions] };
    case 'commission/set': return { ...s, commissions: s.commissions.map((c) => (c.id === a.id ? { ...c, ...a.patch, ...(a.patch.status === 'paid' && !c.paidOn ? { paidOn: today() } : {}) } : c)) };
    case 'commission/remove': return { ...s, commissions: s.commissions.filter((c) => c.id !== a.id) };
    case 'expense/add': return { ...s, expenses: [{ id: uid(), date: today(), cat: 'other', rebillTo: null, ...a.expense }, ...s.expenses] };
    case 'expense/remove': return { ...s, expenses: s.expenses.filter((e) => e.id !== a.id) };

    // the generic lists (projects, ads, emails, reading, looms)
    case 'audience/set': return { ...s, audiences: { ...s.audiences, [a.clientId]: a.size } };
    case 'list/add': return { ...s, [a.list]: [{ id: uid(), ...a.item }, ...(s[a.list] || [])] };
    case 'list/set': return { ...s, [a.list]: (s[a.list] || []).map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
    case 'list/remove': return { ...s, [a.list]: (s[a.list] || []).filter((x) => x.id !== a.id) };

    /* the wallet */
    case 'account/remove': return { ...s, accounts: s.accounts.filter((x) => x.id !== a.id), spends: s.spends.filter((x) => x.accountId !== a.id && x.toId !== a.id) };
    case 'budget/set': return { ...s, budget: { ...s.budget, ...a.patch } };
    case 'budget/cat': return { ...s, budget: { ...s.budget, cats: { ...s.budget.cats, [a.cat]: a.amount } } };
    // utang paid back: the line is marked, and when an account is named the money lands in it (a spend that remembers the line)
    case 'iou/paid': {
      const x = s.ious.find((i) => i.id === a.id); if (!x) return s;
      const t = today();
      const spends = a.accountId ? [{ id: uid(), kind: 'in', amount: x.amount, note: `${x.who} paid back${x.note ? ` (${x.note})` : ''}`, cat: null, accountId: a.accountId, toId: null, date: t, ref: { iou: x.id } }, ...s.spends] : s.spends;
      return { ...s, spends, ious: s.ious.map((i) => (i.id === a.id ? { ...i, paid: t } : i)) };
    }
    case 'iou/unpaid': return { ...s, ious: s.ious.map((i) => (i.id === a.id ? { ...i, paid: null } : i)), spends: s.spends.filter((x) => x.ref?.iou !== a.id) };
    // a cart item paid for a month: ticked, an instalment counted down, and the money leaves the named account
    case 'cart/pay': {
      const x = s.cart.find((i) => i.id === a.id); if (!x) return s;
      const t = today(), date = t.slice(0, 7) === a.month ? t : `${a.month}-01`;
      const spends = a.accountId ? [x.kind === 'income' ? { id: uid(), kind: 'in', amount: x.amount, note: x.name, cat: null, accountId: a.accountId, toId: null, date, ref: { cart: x.id, month: a.month } } : { id: uid(), kind: 'out', amount: x.amount, note: x.name, cat: 'bills', accountId: a.accountId, toId: null, date, ref: { cart: x.id, month: a.month } }, ...s.spends] : s.spends;
      return { ...s, spends, cart: s.cart.map((i) => (i.id === a.id ? { ...i, paid: { ...(i.paid || {}), [a.month]: t }, left: i.kind === 'spay' && i.left > 0 ? i.left - 1 : i.left } : i)) };
    }
    case 'cart/unpay': {
      return { ...s, spends: s.spends.filter((x) => !(x.ref?.cart === a.id && x.ref?.month === a.month)), cart: s.cart.map((i) => { if (i.id !== a.id) return i; const paid = { ...(i.paid || {}) }; delete paid[a.month]; return { ...i, paid, left: i.kind === 'spay' && i.left != null ? i.left + 1 : i.left }; }) };
    }
    case 'hydrate': return withSerials({ ...fresh(), ...scrub(a.state), profile: { ...PROFILE, ...(a.state.profile || {}) }, budget: mergeBudget(a.state.budget), ious: mergeIous(a.state.ious) });
    case 'reset': return fresh();
    default: return s;
  }
}

export function useStore(user) {
  const [state, dispatch] = useReducer(reducer, null, init);
  const synced = useRef(null), hydratedFor = useRef(null);
  const [sync, setSync] = useReducer((a, b) => ({ ...a, ...b }), { status: 'local', error: null });
  // the browser copy: the whole desk when signed out, the offline cache when signed in
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('desk: could not save (storage full?). Remove some email screenshots.', e); } }, [state]);
  // signing in: pull the cloud desk; an empty cloud gets this browser's desk pushed up on the first change
  useEffect(() => {
    if (!user) { hydratedFor.current = null; synced.current = null; setSync({ status: 'local', error: null }); return; }
    let alive = true; setSync({ status: 'loading', error: null });
    loadDesk(user.uid).then((cloud) => {
      if (!alive) return;
      if (cloud) { dispatch({ type: 'hydrate', state: cloud }); synced.current = { ...cloud }; }
      else synced.current = {};   // nothing up there yet: everything local counts as a change
      hydratedFor.current = user.uid; setSync({ status: 'synced', error: null });
    }).catch((e) => { if (alive) setSync({ status: 'error', error: e.message }); });
    return () => { alive = false; };
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  // every change, a little after it settles, goes up
  useEffect(() => {
    if (!user || hydratedFor.current !== user.uid || synced.current === null) return;
    if (synced.current !== null && Object.keys(synced.current).length && [...Object.keys(state)].every((k) => synced.current[k] === state[k])) return;
    const t = setTimeout(() => {
      const prev = synced.current;
      pushDesk(user.uid, prev, state).then(() => { synced.current = state; setSync({ status: 'synced', error: null }); }).catch((e) => setSync({ status: 'error', error: e.message }));
    }, 700);
    setSync({ status: 'saving' });
    return () => clearTimeout(t);
  }, [state, user]); // eslint-disable-line react-hooks/exhaustive-deps
  return [state, dispatch, sync];
}
