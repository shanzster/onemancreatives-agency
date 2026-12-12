// The desk's starting data. Every list starts empty: the desk is Sean's own, nothing here is a demo.
export const CLIENTS = [];
export const POSTS = [];
export const TASKS = [];
export const APPROVALS = [];
export const NOTES = [];
export const INVOICES = [];
export const COMMISSIONS = [];
export const EXPENSES = [];
export const PROJECTS = [];
export const CAMPAIGNS = [];
export const AUDIENCES = {};
export const EMAILS = [];
export const READING = [];
export const LOOMS = [];
/* the wallet: accounts (cash, cards, e-wallets), the spending log, and the month's budget (0 = none set) */
export const ACCOUNTS = [];
export const SPENDS = [];
export const BUDGET = { monthly: 0, cats: {} };
/* utang: who owes Sean money (one line per amount, grouped by person on the page) */
export const IOUS = [];
/* the cart: bills and SPayLater instalments, ticked off month by month */
export const CART = [];
/** what Sean was owed when the utang page was made (2026-12-13): loaded once into a desk saved before the page
 *  existed, never into a fresh or cleared one */
export const IOU_STARTER = () => [
  { who: 'Stacy', amount: 5500, note: 'general utang' },
  { who: 'Marlon', amount: 2500, note: 'wifi' },
  { who: 'Janice', amount: 2281, note: 'Shopee' },
  { who: 'Janice', amount: 20000, note: '' },
  { who: 'Ate Lyn', amount: 189, note: '' }, { who: 'Ate Lyn', amount: 166, note: '' }, { who: 'Ate Lyn', amount: 385, note: '' }, { who: 'Ate Lyn', amount: 310, note: '' },
  { who: 'Michaela', amount: 1500, note: '' },
].map((x, i) => ({ id: `iou-2026-12-13-${i}`, date: '2026-12-13', paid: null, ...x }));

/* ---------- the sender (printed at the foot of every invoice) ---------- */
export const PROFILE = {
  name: 'Sean Austin Alarcon', business: 'One Man Creatives', email: 'onemancreatives.co@gmail.com',
  wiseEmail: 'onemancreatives.co@gmail.com', wiseNote: 'Alternatively, you can copy and paste this to Wise.',
  tz: 'PHT', qr: null, // qr: a data URL of the Wise QR image, uploaded in the generator
};
