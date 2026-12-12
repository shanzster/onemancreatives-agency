# Sean's Desk — One Man Creatives

A marketing-management desk for one freelancer running several clients, in a mixed-media scrapbook style:
cobalt graph-paper table, red display labels with a cream outline, butter sticky notes, washi tape, polaroids,
marquee selection boxes, rubber stamps, torn paper. Built with React + Vite and plain CSS, following the
papercraft skill's paper-UI rules (cut edges, contact + cast shadows, cream not white, ink not black, buttons that
press like card).

The home screen is a real 3D desk (three.js + the papercraft kit): the desk is the navigation. Every object on it
is printed card, lit by one warm key with soft shadows that leak the table's blue, seen through a macro lens.
Hover an object and it lifts off the table; click it and the camera glides in while that section opens as a paper
sheet over the desk. Drag to look around, scroll (or pinch) to lean in, `Esc` or "back to the desk" to put the
sheet down. The objects' prints show live data: the notebook lists today's tasks and the week's posts, the
calendar carries a sticker per post, the board holds the task cards by lane, the tray holds what is waiting for
sign-off, the ledger's receipt and tag show what is still owed.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

## What's on the desk

| View | URL hash | On the desk | What it does |
|---|---|---|---|
| Desk | (none) | the whole desk | The 3D desk: click an object to open its section |
| Today | `#today` | the open notebook | Today + overdue tasks (tick to finish), this week's posts, client polaroids, what's waiting on sign-off, monthly post meters |
| Clients | `#clients` | the red folder | Every client as a taped-down card: platforms, posts this month, open tasks, next post, retainer; filter by status |
| Client | `#client/<id>` | the red folder | Polaroid header, contact index card, folder tabs: Overview (voice, goals, hashtags, brand colours), Posts (by status), Tasks, Notes (add / tear off sticky notes); pause / resume |
| Calendar | `#calendar` | the tent calendar | Month grid of post stickers coloured by client; filter by client; `+` on any day adds a post; click a sticker to open it |
| Board | `#board` | the pin board | To do / Doing / With client / Done lanes of index cards; add cards from the sticky; move with the arrows; urgent star |
| Approvals | `#approvals` | the in-tray | Everything sent to a client for sign-off with days waiting (red marquee after 3 days); approve / send back / nudge by email |

Click any post sticker to open the sheet: edit title, client, platform, type, date, caption and status.

Money (`#money`, the ledger) tracks retainers, commissions and expenses; `#invoice/<id>` prints one invoice.

Wallet (`#wallet`, the kraft bifold on the mat) is Sean's own money, apart from the business: his cards, cash and
e-wallets with a balance each (tap one to correct it), a ruled page of what went out, came in or moved between them,
and a monthly budget with per-category limits; the tag on the wallet shows what is in it and the month's spending,
and the badge counts categories over their limit and bills past due. A second tab, utang: who owes Sean, one line per
amount, stacked under the person; "paid" drops the money into a card. Jars are savings with a target, filled by moving
money in from a card. Every line is dated and editable (tap it).

The cart (`#cart`, the red basket on the mat) is a mini spreadsheet of the bills, SPayLater instalments and regular
income: one row each, typed straight into the cells, then a column per month of the year with a tick where it was
paid (a bill comes off the chosen card under bills & subs; income lands as "came in"; an instalment counts down).
The Today sheet lists what the cart wants in the next 7 days and who owes; "put the cart on my calendar" downloads
an .ics of every bill, instalment and income for Google Calendar.

All changes are kept in `localStorage` (`seans-desk-v1`). "reset demo data" on the pink sticky in the corner of the
desk puts the mock desk back.

## Layout

```
src/
  index.css               the paper spec (top comment) + the whole visual kit: tokens, paper, patterns, ribbon,
                          tape, sticky, marquee, name tag, polaroid, stamp, torn edges, buttons, chips, calendar, board
  lib/util.js             seeded tilt / hash, dates, vocab (platforms, colours, statuses, lanes)
  data/seed.js            mock clients, posts, tasks, approvals, notes
  store.js                useReducer + localStorage
  components/Scrap.jsx    the scrapbook primitives (cut-paper SVG icons, Ribbon, Tape, Sticky, Marquee, NameTag,
                          Polaroid, Stamp, Torn, Sheet, Btn, Check, Pill, Platforms, Meter, Avatar)
  components/DeskScene.jsx the 3D desk as a React component: canvas + the HTML labels pinned on the objects
  components/PostChip.jsx, PostSheet.jsx
  views/Desk.jsx (the "Today" sheet), Clients.jsx, ClientDetail.jsx, Calendar.jsx, Board.jsx, Approvals.jsx,
                          Money.jsx, MoneyCharts.jsx, Invoice.jsx, Wallet.jsx (the cards, the spending page, the budget, utang),
                          Cart.jsx (the bills as a mini spreadsheet)
  desk3d/scene.js         renderer, paper light + PCSS shadows, the lens (PaperPost), camera glide, pointer:
                          hover / click / drag-pan / wheel + pinch zoom, label projection, GPU quality fallback
  desk3d/objects.js       the mat and every object on it, each a printed paper construction; buildDesk()
  desk3d/paint.js         print helpers (text, grid, speckle, base sheet) and constructions (flatCard, standCard,
                          slab, prism)
  desk3d/lib/             the papercraft kit (paperkit-2d, paperkit-3d, paper-motion), copied as is
```

The sections are React views rendered as a sheet over the desk (`.overlay`); the desk keeps rendering underneath,
zoomed on the object, and rests once the camera has arrived.

Fonts: Cy Grotesk (headings) and Neue Montreal (body) from `public/fonts/`; Google: Caveat (handwriting), Courier
Prime (typewriter), Playfair Display (magazine letters). The 3D prints use the same families (loaded before the
desk is built).

## Next steps when this goes real

- Swap `data/seed.js` + `store.js` for an API (the reducer actions map 1:1 to endpoints).
- Client logos / photos in the polaroids instead of the printed initial.
- Drag-and-drop on the board and calendar (the arrows and `+` already cover the actions).
