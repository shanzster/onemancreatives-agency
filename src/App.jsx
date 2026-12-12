import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from './store';
import DeskScene from './components/DeskScene';
import Notebook from './components/Notebook';
import PostSheet from './components/PostSheet';
import Login from './components/Login';
import PaperPal from './components/PaperPal';
import { Btn, Arrow } from './components/Scrap';
import Desk from './views/Desk';
import Clients from './views/Clients';
import ClientDetail from './views/ClientDetail';
import Calendar from './views/Calendar';
import Board from './views/Board';
import Approvals from './views/Approvals';
import Money from './views/Money';
import Invoice from './views/Invoice';
import Brew from './views/Brew';
import Projects from './views/Projects';
import Campaigns from './views/Campaigns';
import Library from './views/Library';
import Music from './views/Music';
import Mail from './views/Mail';
import Wallet from './views/Wallet';
import Cart from './views/Cart';
import { useSpotify } from './lib/spotify';
import { useAuth } from './lib/firebase';
import { today, fmt, weekStart, addDays, invoiceState, dueWord, peso, parse, LANES, walletBalances, WALLET_CATS, cartInMonth, cartDue } from './lib/util';

const VIEWS = ['desk', 'today', 'clients', 'client', 'calendar', 'board', 'approvals', 'money', 'invoice', 'brew', 'projects', 'campaigns', 'library', 'music', 'mail', 'wallet', 'cart'];
// which object on the desk a view lives in (the camera glides to it while the view is open)
const FOCUS = { today: 'today', clients: 'clients', client: 'clients', calendar: 'calendar', board: 'board', approvals: 'approvals', money: 'money', invoice: 'money', brew: 'brew', projects: 'projects', campaigns: 'campaigns', library: 'library', music: 'music', mail: 'mail', wallet: 'wallet', cart: 'cart' };

// the mode: the 3D desk wants width; upright tablets and phones get the notebook
const readMode = () => (window.innerWidth < 820 || (window.innerHeight > window.innerWidth && window.innerWidth < 1100) ? 'notebook' : 'desk');
function useMode() {
  const [mode, setMode] = useState(readMode);
  useEffect(() => { const on = () => setMode(readMode()); window.addEventListener('resize', on); window.addEventListener('orientationchange', on); return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); }; }, []);
  return mode;
}
const readHash = () => { const [v, id] = window.location.hash.replace('#', '').split('/'); return { view: VIEWS.includes(v) ? v : 'desk', id: id || null }; };

export default function App() {
  const account = useAuth();
  const [state, dispatch, sync] = useStore(account.user);
  const spotify = useSpotify();
  const mode = useMode();
  const initial = readHash();
  const [view, setViewRaw] = useState(initial.view);
  const [clientId, setClientId] = useState(initial.view === 'client' ? initial.id : null);
  const [invoiceId, setInvoiceId] = useState(initial.view === 'invoice' ? initial.id : null);
  const [sheet, setSheet] = useState(null);
  // the front door: 'door' = the house and its door (nothing else built), 'opening' = the door is swinging and the desk
  // is being set behind it, 'in' = at the desk. Signing out puts you back outside; a visitor stays in this browser only.
  const [gate, setGate] = useState('door');
  const visitor = useRef(false);
  useEffect(() => { if (account.ready && !account.user && !visitor.current) setGate('door'); }, [account.ready, account.user]);

  const setView = (v, id) => { setViewRaw(v); window.location.hash = v === 'desk' ? '' : id ? `${v}/${id}` : v; window.scrollTo({ top: 0 }); };
  const openClient = (id) => { setClientId(id); setView('client', id); };
  const openInvoice = (id) => { setInvoiceId(id); setView('invoice', id); };
  const openPost = (id, extra = {}) => setSheet({ type: 'post', id, ...extra });

  // the browser's back button walks the desk too
  useEffect(() => {
    const on = () => { const h = readHash(); setViewRaw(h.view); if (h.view === 'client') setClientId(h.id); if (h.view === 'invoice') setInvoiceId(h.id); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    const on = (e) => { if (e.key !== 'Escape') return; if (sheet) setSheet(null); else if (view !== 'desk') setView('desk'); };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  }, [sheet, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = today();
  const counts = useMemo(() => ({
    approvals: state.approvals.filter((a) => a.status === 'waiting').length,
    board: state.tasks.filter((x) => x.lane !== 'done' && x.due <= t).length,
    calendar: state.posts.filter((p) => p.date === t).length,
    money: state.invoices.filter((i) => invoiceState(i, t) === 'late').length,
    today: state.tasks.filter((x) => x.lane !== 'done' && x.due < t).length,
    projects: state.projects.filter((p) => p.status === 'review' || (p.status !== 'done' && p.due < t)).length,
    campaigns: state.campaigns.filter((a) => a.status === 'live').length,
    mail: state.emails.filter((e) => e.status === 'scheduled').length,
    library: state.looms.filter((l) => !l.watched).length,
    // the cart: bills past due and unpaid this month; the wallet: the month's categories over their limit, plus one when the month itself is over its limit
    cart: (() => { const m = t.slice(0, 7); return cartInMonth(state.cart || [], m).filter((x) => x.kind !== 'income' && !x.paid?.[m] && cartDue(x, m) < t).length; })(),
    wallet: (() => { const m = t.slice(0, 7), out = state.spends.filter((s) => s.kind === 'out' && s.date.startsWith(m)); const spent = (c) => out.filter((s) => !c || s.cat === c).reduce((a, s) => a + s.amount, 0); return WALLET_CATS.filter((c) => (state.budget.cats?.[c] || 0) > 0 && spent(c) > state.budget.cats[c]).length + (state.budget.monthly > 0 && spent() > state.budget.monthly ? 1 : 0); })(),
  }), [state, t]);

  // what the desk's prints show (the notebook, the calendar, the board cards, the envelopes, the receipt)
  const info = useMemo(() => {
    const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
    const colourOf = (id) => byId[id]?.colour || 'butter';
    const month = t.slice(0, 7), d = parse(t);
    const due = state.tasks.filter((x) => x.lane !== 'done' && x.due <= t).sort((a, b) => a.due.localeCompare(b.due));
    const ws = weekStart(t);
    const week = Array.from({ length: 7 }, (_, i) => { const day = addDays(ws, i); return { label: fmt(day, 'dow'), today: day === t, dots: state.posts.filter((p) => p.date === day).map((p) => colourOf(p.clientId)) }; });
    const waiting = state.approvals.filter((a) => a.status === 'waiting');
    const marks = {};
    for (const p of state.posts) if (p.date.startsWith(month)) { const day = Number(p.date.slice(8, 10)); (marks[day] ||= []).push(colourOf(p.clientId)); }
    const lanes = LANES.map((l) => ({ name: l.name, cards: state.tasks.filter((x) => x.lane === l.id).sort((a, b) => a.due.localeCompare(b.due)).map((x) => ({ title: x.title, colour: colourOf(x.clientId), due: l.id === 'done' ? '' : dueWord(x.due), late: l.id !== 'done' && x.due < t })) }));
    const openInv = state.invoices.filter((i) => i.month <= month && ['sent', 'late'].includes(invoiceState(i, t)));
    const owed = openInv.reduce((a, i) => a + i.amount, 0);
    const receipt = state.invoices.filter((i) => i.month === month).map((i) => ({ name: byId[i.clientId]?.short || i.billTo?.name || 'one-off', amount: peso(i.amount, true) }));
    const note = state.notes[0];
    const balances = walletBalances(state.accounts, state.spends), spentW = state.spends.filter((s) => s.kind === 'out' && s.date.startsWith(month)).reduce((a, s) => a + s.amount, 0);
    const cartNow = cartInMonth(state.cart || [], month).filter((x) => x.kind !== 'income' && !x.paid?.[month]).sort((a, b) => cartDue(a, month).localeCompare(cartDue(b, month)));
    const cartToPay = cartNow.reduce((a, x) => a + x.amount, 0);
    return {
      cart: { toPay: cartToPay ? peso(cartToPay, true) : null, late: cartNow.some((x) => cartDue(x, month) < t), slips: cartNow.slice(0, 3).map((x) => ({ name: x.name, amount: peso(x.amount, true), due: cartDue(x, month).slice(8), late: cartDue(x, month) < t })) },
      wallet: { total: peso(Object.values(balances).reduce((a, b) => a + b, 0), true), spent: peso(spentW, true), over: state.budget.monthly > 0 && spentW > state.budget.monthly, cards: state.accounts.filter((a) => a.kind !== 'jar').slice(0, 3).map((a) => ({ name: a.name, colour: a.colour, kind: a.kind })), owed: (() => { const o = (state.ious || []).filter((x) => !x.paid).reduce((a, x) => a + x.amount, 0); return o ? peso(o, true) : null; })(), toPay: (() => { const v = cartInMonth(state.cart || [], month).filter((x) => x.kind !== 'income' && !x.paid?.[month]).reduce((a, x) => a + x.amount, 0); return v ? peso(v, true) : null; })() },
      dateLong: fmt(t, 'long'),
      dueLines: due.map((x) => ({ title: x.title, late: x.due < t })),
      week, weekPosts: week.reduce((a, w) => a + w.dots.length, 0),
      note: `${waiting.length} waiting on clients · ${due.filter((x) => x.due < t).length} overdue`,
      clients: state.clients.filter((c) => c.status !== 'paused').map((c) => ({ short: c.short, colour: c.colour })),
      cal: { title: fmt(t, 'month'), first: new Date(d.getFullYear(), d.getMonth(), 1).getDay(), days: new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), today: d.getDate(), marks },
      lanes,
      approvals: waiting.map((a) => ({ title: a.title, client: byId[a.clientId]?.short || '' })),
      receipt, owed: peso(owed), owedN: owed, monthLabel: fmt(t, 'month'),
      drink: state.profile.drink || 'iced-latte',
      projects: state.projects.map((p) => ({ title: p.title, colour: p.colour, status: p.status })),
      liveAds: state.campaigns.filter((a) => a.status === 'live').map((a) => ({ name: a.name, platform: a.type, client: byId[a.clientId]?.short || '' })),
      liveLeads: state.campaigns.filter((a) => a.status === 'live').reduce((s, a) => s + (a.leads || 0), 0),
      mailCount: state.emails.filter((e) => e.status !== 'sent').length,
      mailNext: [...state.emails].filter((e) => e.status === 'scheduled').sort((a, b) => a.date.localeCompare(b.date))[0]?.subject || null,
      mailNextWhen: (() => { const n = [...state.emails].filter((e) => e.status === 'scheduled').sort((a, b) => a.date.localeCompare(b.date))[0]; return n ? `${byId[n.clientId]?.short || ''} · goes out ${fmt(n.date)}` : ''; })(),
      reading: state.reading.map((r) => ({ title: r.title, by: r.by, status: r.status })),
      loomsUnwatched: state.looms.filter((l) => !l.watched).length,
      sticky: (note?.text || note?.body || 'notes you stick on a client folder show up here').split(/\s+/).reduce((acc, w) => { const L = acc[acc.length - 1]; if (L && (L + ' ' + w).length <= 12) acc[acc.length - 1] = L + ' ' + w; else acc.push(w); return acc; }, []).slice(0, 4).join('\n'),
    };
  }, [state, t]);
  const infoKey = JSON.stringify({ ...info, drink: null });   // a new drink changes the mug live, it does not re-set the desk
  // the desk is re-set (its prints remade) only when you come back to it with something changed
  const [deskInfo, setDeskInfo] = useState({ info, key: infoKey });
  useEffect(() => { if (view === 'desk' && infoKey !== deskInfo.key) setDeskInfo({ info, key: infoKey }); }, [view, infoKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const ctx = { state, dispatch, openClient, openPost, openInvoice, setView };
  const focused = view === 'desk' ? null : FOCUS[view];

  return (
    <div className="app">
      {gate !== 'in' && <Login account={account} onOpening={(m) => { visitor.current = m === 'visitor'; setGate('opening'); }} onEnter={() => setGate('in')} />}
      {gate === 'door' ? null : mode === 'desk'
        ? <DeskScene info={deskInfo.info} infoKey={deskInfo.key} counts={counts} focused={focused} drink={state.profile.drink || 'iced-latte'} nowPlaying={spotify.track} account={account} sync={sync} onPick={(id) => setView(id)} onReset={() => { if (confirm('Clear everything on the desk? Clients, posts, tasks, money, all of it. This cannot be undone.')) dispatch({ type: 'reset' }); }} />
        : <Notebook state={state} counts={counts} account={account} sync={sync} onPick={(id) => setView(id)} onReset={() => { if (confirm('Clear everything on the desk? Clients, posts, tasks, money, all of it. This cannot be undone.')) dispatch({ type: 'reset' }); }} />}
      {gate === 'in' && view !== 'desk' && (
        <div className="overlay">
          <div className="overlay-back" aria-hidden="true" />
          <div className="overlay-bar">
            <Btn size="sm" onClick={() => setView('desk')} style={{ '--tilt': '-1deg' }}><Arrow dir="left" /> {mode === 'desk' ? 'back to the desk' : 'back to the notebook'}</Btn>
          </div>
          <main className="main">
            {view === 'today' && <Desk {...ctx} />}
            {view === 'clients' && <Clients {...ctx} />}
            {view === 'client' && <ClientDetail {...ctx} clientId={clientId} />}
            {view === 'calendar' && <Calendar {...ctx} />}
            {view === 'board' && <Board {...ctx} />}
            {view === 'approvals' && <Approvals {...ctx} />}
            {view === 'money' && <Money {...ctx} />}
            {view === 'invoice' && <Invoice {...ctx} invoiceId={invoiceId} />}
            {view === 'brew' && <Brew {...ctx} />}
            {view === 'projects' && <Projects {...ctx} />}
            {view === 'campaigns' && <Campaigns {...ctx} />}
            {view === 'library' && <Library {...ctx} />}
            {view === 'music' && <Music spotify={spotify} />}
            {view === 'mail' && <Mail {...ctx} />}
            {view === 'wallet' && <Wallet {...ctx} />}
            {view === 'cart' && <Cart {...ctx} />}
          </main>
        </div>
      )}
      {gate === 'in' && <PaperPal state={state} setView={(v) => setView(v)} />}
      {sheet?.type === 'post' && <PostSheet state={state} dispatch={dispatch} sheet={sheet} onClose={() => setSheet(null)} openClient={openClient} />}
    </div>
  );
}
