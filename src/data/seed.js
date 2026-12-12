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

/* ---------- the sender (printed at the foot of every invoice) ---------- */
export const PROFILE = {
  name: 'Sean Austin Alarcon', business: 'One Man Creatives', email: 'onemancreatives.co@gmail.com',
  wiseEmail: 'onemancreatives.co@gmail.com', wiseNote: 'Alternatively, you can copy and paste this to Wise.',
  tz: 'PHT', qr: null, // qr: a data URL of the Wise QR image, uploaded in the generator
};
