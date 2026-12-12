// Small helpers: seeded randomness for the scrapbook mess, dates, and the shared vocab.

export function hash(str) {
  let h = 2166136261;
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** a stable small rotation (deg) for a key: scrapbook pieces never sit perfectly straight */
export const tilt = (key, max = 2.5) => (((hash(key) % 1000) / 1000) * 2 - 1) * max;
export const pick = (key, list) => list[hash(key) % list.length];

/* dates (all ISO yyyy-mm-dd, local) */
export const pad = (n) => String(n).padStart(2, '0');
export function isoOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function today() { return isoOf(new Date()); }
export function parse(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
export function addDays(iso, n) { const d = parse(iso); d.setDate(d.getDate() + n); return isoOf(d); }
export function daysBetween(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function fmt(iso, style = 'short') {
  const d = parse(iso);
  if (style === 'short') return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
  if (style === 'dow') return `${DOWS[d.getDay()]} ${d.getDate()}`;
  if (style === 'long') return `${DOWS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
  if (style === 'month') return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return iso;
}
export function monthName(m) { return MONTHS[m]; }
/** relative words for a due date against today */
export function dueWord(iso) {
  const n = daysBetween(today(), iso);
  if (n < -1) return `${-n} days late`;
  if (n === -1) return 'yesterday';
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n < 7) return `in ${n} days`;
  return fmt(iso);
}
/** Monday of the week containing iso */
export function weekStart(iso) { const d = parse(iso); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return isoOf(d); }

/* vocab */
export const PLATFORMS = { instagram: 'IG', tiktok: 'TT', facebook: 'FB', youtube: 'YT', email: 'EM', linkedin: 'LI' };
export const COLOURS = {
  butter: { bg: 'var(--butter)', edge: 'var(--butter-deep)', light: false, pat: 'pat-dots' },
  red: { bg: 'var(--red)', edge: 'var(--red-deep)', light: true, pat: 'pat-lego-red' },
  cobalt: { bg: 'var(--cobalt)', edge: 'var(--cobalt-deep)', light: true, pat: 'pat-lego' },
  pink: { bg: 'var(--pink)', edge: 'var(--pink-deep)', light: false, pat: 'pat-scallop' },
  mint: { bg: 'var(--mint)', edge: 'var(--mint-deep)', light: false, pat: 'pat-mint-lines' },
  kraft: { bg: 'var(--kraft)', edge: 'var(--kraft-deep)', light: false, pat: 'pat-kraft' },
};
export const POST_STATUS = ['idea', 'drafting', 'review', 'scheduled', 'posted'];
export const POST_TYPES = ['reel', 'carousel', 'static', 'story', 'email', 'video'];
export const LANES = [
  { id: 'todo', name: 'To do' },
  { id: 'doing', name: 'Doing' },
  { id: 'review', name: 'With client' },
  { id: 'done', name: 'Done' },
];
export const uid = () => Math.random().toString(36).slice(2, 9);

/* money */
export function peso(n, compact) {
  const v = Math.round(Number(n) || 0), sign = v < 0 ? '−' : '', a = Math.abs(v);   // a minus goes before the sign: −₱1,200
  if (compact && a >= 1000) { const k = a / 1000; return `${sign}₱${k >= 100 ? Math.round(k) : k.toFixed(k % 1 ? 1 : 0)}k`; }
  return `${sign}₱${a.toLocaleString('en-US')}`;
}
export const monthKey = (iso) => iso.slice(0, 7);
export function monthLabel(key, short) { const [y, m] = key.split('-').map(Number); return short ? MONTHS[m - 1].slice(0, 3) : `${MONTHS[m - 1]} ${y}`; }
export function shiftMonth(key, n) { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; }
export const INVOICE_STATUS = ['draft', 'sent', 'paid'];
/** what an invoice is right now: a sent invoice past its due date reads as late */
export const invoiceState = (inv, t = today()) => (inv.status === 'sent' && inv.due < t ? 'late' : inv.status);
export const COMMISSION_STATUS = ['quoted', 'booked', 'in progress', 'delivered', 'paid'];
export const EXPENSE_CATS = ['software', 'ads', 'gear', 'travel', 'other'];

/** money for the printed invoice: a currency sign, thousands, decimals only when they exist */
export function money(v, cur = '₱') {
  const n = Number(v) || 0;
  const whole = Number.isInteger(n);
  return `${cur}${n.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}
export const CURRENCIES = ['₱', '$', '€', '£', 'A$'];
export function fmtIssued(iso, tz) { const d = parse(iso); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}${tz ? `(${tz})` : ''}`.toUpperCase(); }

/* the wallet: personal money (where it sits, what goes out, the month's budget); the ledger above is the business */
export const ACCOUNT_KINDS = { cash: 'cash', card: 'card', bank: 'bank', ewallet: 'e-wallet' };
export const WALLET_CATS = ['food', 'transport', 'bills', 'shopping', 'fun', 'health', 'home', 'other'];
export const CART_KINDS = { bill: 'bill', spay: 'SPayLater', income: 'comes in' };
/** the cart as an iCalendar file: a monthly all-day event per bill and income, an instalment plan for as many months
 *  as it has left, each starting in the given month (what Google Calendar on the iPad imports from a download) */
export function cartIcs(cart, month) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const ev = [];
  for (const x of cartInMonth(cart, month)) {
    // every month has a 28th: a bill due later than that repeats on the 28th, and starts there too so the series is one
    const due = cartDue({ day: Math.min(28, Number(x.day) || 1) }, month), day = due.replace(/-/g, ''), end = addDays(due, 1).replace(/-/g, '');   // an all-day event ends the next day
    const title = x.kind === 'income' ? `${x.name} comes in · ₱${x.amount.toLocaleString('en-US')}` : x.kind === 'spay' ? `SPayLater: ${x.name} · ₱${x.amount.toLocaleString('en-US')}` : `pay ${x.name} · ₱${x.amount.toLocaleString('en-US')}`;
    const rule = x.kind === 'spay' ? `RRULE:FREQ=MONTHLY;BYMONTHDAY=${Math.min(28, Number(x.day) || 1)};COUNT=${Math.max(1, x.left || 1)}` : `RRULE:FREQ=MONTHLY;BYMONTHDAY=${Math.min(28, Number(x.day) || 1)}`;
    ev.push(['BEGIN:VEVENT', `UID:cart-${x.id}@seans-desk`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${end}`, rule, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc('from the cart on Sean\'s desk')}`, 'END:VEVENT'].join('\r\n'));
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//One Man Creatives//the cart//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:the cart`, ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
/** the date a cart item falls due in a month (its day, or the month's last day when the month is shorter) */
export function cartDue(item, month) { const [y, m] = month.split('-').map(Number); const last = new Date(y, m, 0).getDate(); return `${month}-${pad(Math.min(Math.max(1, Number(item.day) || 1), last))}`; }
/** the cart items that count in a month: bills every month, an instalment while it has months left (or was paid that month) */
export const cartInMonth = (cart, month) => cart.filter((x) => x.paid?.[month] || x.kind !== 'spay' || (x.left ?? 0) > 0);
/** every account's balance today: its opening amount, plus what came in, minus what went out, moves both ways */
export function walletBalances(accounts, spends) {
  const bal = Object.fromEntries(accounts.map((a) => [a.id, Number(a.opening) || 0]));
  for (const s of spends) {
    const v = Number(s.amount) || 0;
    if (s.kind === 'in') { if (s.accountId in bal) bal[s.accountId] += v; }
    else if (s.kind === 'move') { if (s.accountId in bal) bal[s.accountId] -= v; if (s.toId in bal) bal[s.toId] += v; }
    else if (s.accountId in bal) bal[s.accountId] -= v;
  }
  return bal;
}
