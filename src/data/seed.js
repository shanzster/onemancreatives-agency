// The desk's starting data. Every list starts empty: the desk is Sean's own, nothing here is a demo.

export const CLIENTS = [];

const P = (id, clientId, date, platform, type, title, status, extra = {}) => ({ id, clientId, date, platform, type, title, status, caption: '', ...extra });

export const POSTS = [];

const T = (id, clientId, title, lane, due, priority = 'normal', extra = {}) => ({ id, clientId, title, lane, due, priority, ...extra });

export const TASKS = [];

export const APPROVALS = [];

export const NOTES = [];

/* ---------- money ---------- */
// Retainer invoices for every month of 2026 a client was on the desk. Issued on the 1st, due the 8th.
const MONTHS_2026 = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
const onDesk = (c, m) => c.since.slice(0, 7) <= m && !(c.id === 'loop' && m >= '2026-11');
// how December and November stand right now (everything earlier is paid)
const RECENT = {
  '2026-11': { mango: 'sent' },
  '2026-12': { bun: 'paid', kilo: 'sent', mango: 'draft', nine: 'sent', moon: 'draft' },
};
export const INVOICES = [];
for (const m of MONTHS_2026) {
  let seq = 0;
  for (const c of CLIENTS) {
    if (!onDesk(c, m)) continue;
    seq += 1;
    const status = RECENT[m]?.[c.id] || 'paid';
    const issued = `${m}-01`, due = `${m}-08`;
    const inv = { id: `i-${m}-${c.id}`, number: `INV-${m.slice(2, 4)}${m.slice(5, 7)}-${String(seq).padStart(2, '0')}`, clientId: c.id, month: m, amount: c.retainer, status, issued, due };
    if (status !== 'draft') inv.sent = issued;
    if (status === 'paid') inv.paid = `${m}-${String(3 + ((seq * 5) % 9)).padStart(2, '0')}`;
    INVOICES.push(inv);
  }
}

// One-off commissioned jobs. clientId is null for walk-ins who are not retainer clients.
export const COMMISSIONS = [];

// Expenses: the monthly subscriptions, plus ad spend and travel billed back to clients.
const E = (id, date, title, amount, cat, extra = {}) => ({ id, date, title, amount, cat, rebillTo: null, ...extra });
export const EXPENSES = [];
for (const m of MONTHS_2026) {
  EXPENSES.push(E(`e-${m}-adobe`, `${m}-01`, 'Adobe Creative Cloud', 2990, 'software'));
  EXPENSES.push(E(`e-${m}-canva`, `${m}-01`, 'Canva Pro', 549, 'software'));
  if (m >= '2026-06') EXPENSES.push(E(`e-${m}-capcut`, `${m}-08`, 'CapCut Pro', 399, 'software'));
}
EXPENSES.push(
  E('e01', '2026-12-03', 'Meta ads: Baguio promo', 5000, 'ads', { rebillTo: 'mango' }),
  E('e02', '2026-12-04', 'SD card 64GB (shoot backup)', 1250, 'gear'),
  E('e03', '2026-12-06', 'Grab to KILO 5am shoot', 420, 'travel', { rebillTo: 'kilo' }),
  E('e04', '2026-11-12', 'Meta ads: holiday glam bookings', 3000, 'ads', { rebillTo: 'nine' }),
  E('e05', '2026-11-22', 'Props for Noche Buena shoot', 860, 'other', { rebillTo: 'bun' }),
  E('e06', '2026-10-15', 'Tripod head replacement', 2200, 'gear'),
  E('e07', '2026-09-02', 'Mailchimp (Mango Tree list)', 1100, 'software', { rebillTo: 'mango' }),
);

/* ---------- the sender (printed at the foot of every invoice) ---------- */
export const PROFILE = {
  name: 'Sean Austin Alarcon', business: 'One Man Creatives', email: 'onemancreatives.co@gmail.com',
  wiseEmail: 'onemancreatives.co@gmail.com', wiseNote: 'Alternatively, you can copy and paste this to Wise.',
  tz: 'PHT', qr: null, // qr: a data URL of the Wise QR image, uploaded in the generator
};

export const PROJECTS = [];
export const CAMPAIGNS = [];
export const AUDIENCES = {};
export const EMAILS = [];
export const READING = [];
export const LOOMS = [];
