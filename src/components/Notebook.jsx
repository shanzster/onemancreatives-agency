// Notebook mode: what the desk becomes on a phone or an upright iPad. A paper notebook: a kraft cover strip with the
// day, then a ruled page of tabs, one per section, with the counts that matter. Each tab opens the same sheet the
// desk objects open. No 3D here, so it is quick and easy on the battery.
import { Ribbon, Dymo, Sticky, Smiley, Star, SyncLine } from './Scrap';
import { today, fmt } from '../lib/util';

const TABS = [
  { id: 'today', name: 'Today', colour: 'red', blurb: 'what is due, this week' },
  { id: 'board', name: 'The board', colour: 'butter', blurb: 'to do · doing · with client · done' },
  { id: 'clients', name: 'Clients', colour: 'cobalt', blurb: 'the folders' },
  { id: 'calendar', name: 'Calendar', colour: 'pink', blurb: 'the posts, by day' },
  { id: 'approvals', name: 'Sign-offs', colour: 'mint', blurb: 'waiting on a yes' },
  { id: 'projects', name: 'Projects', colour: 'kraft', blurb: 'the bigger pieces of work' },
  { id: 'campaigns', name: 'Campaigns', colour: 'red', blurb: 'what is on air' },
  { id: 'mail', name: 'Email', colour: 'cobalt', blurb: 'the mail stack' },
  { id: 'money', name: 'Money', colour: 'butter', blurb: 'the ledger, invoices' },
  { id: 'wallet', name: 'Wallet', colour: 'cobalt', blurb: 'your own cards, spending, utang' },
  { id: 'cart', name: 'The cart', colour: 'red', blurb: 'bills, SPayLater, what comes in' },
  { id: 'library', name: 'Library', colour: 'mint', blurb: 'reading, looms' },
  { id: 'music', name: 'Now playing', colour: 'pink', blurb: 'the record on the desk' },
  { id: 'brew', name: 'Brew', colour: 'kraft', blurb: 'the mug' },
];

export default function Notebook({ state, counts, account, sync, onPick, onReset }) {
  const t = today();
  const due = state.tasks.filter((x) => x.lane !== 'done' && x.due <= t).length;
  const waiting = state.approvals.filter((a) => a.status === 'waiting').length;
  const postsToday = state.posts.filter((p) => p.date === t).length;
  return (
    <div className="notebook" aria-label="Sean's notebook">
      <div className="nb-cover">
        <div className="nb-rings" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</div>
        <Ribbon size="sm" tilt={-2}>Sean's desk</Ribbon>
        <div className="hand" style={{ fontSize: '1.2rem', marginTop: 8 }}>{fmt(t, 'long')}</div>
        <div className="nb-line type">
          {state.clients.length === 0 ? 'an empty desk. add a client to start.' : <>{due} due · {waiting} waiting on clients · {postsToday} post{postsToday === 1 ? '' : 's'} today</>}
        </div>
        <Star size={26} className="nb-star" />
        <SyncLine account={account} sync={sync} />
      </div>
      <div className="nb-page">
        {TABS.map((tab, i) => (
          <button key={tab.id} type="button" className={`nb-tab ${tab.colour}`} onClick={() => onPick(tab.id)} style={{ '--i': i }}>
            <span className="nb-tab-mark" aria-hidden="true" />
            <span className="nb-tab-name">{tab.name}</span>
            <span className="nb-tab-blurb type">{tab.blurb}</span>
            {counts[tab.id] > 0 && <span className="count">{counts[tab.id]}</span>}
          </button>
        ))}
        <div className="nb-foot">
          <Sticky colour="pink" tilt={1} style={{ fontSize: '.95rem', padding: '14px 14px 10px' }}>
            <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}><Smiley size={24} /><span>turn the iPad sideways (or open this on a laptop) and this becomes the 3D desk.</span></div>
          </Sticky>
          <button type="button" onClick={onReset} className="type faint" style={{ background: 'none', border: 0, fontSize: '.64rem', padding: '10px 0 0', cursor: 'pointer', color: 'var(--ink-soft)' }}>clear the desk</button>
        </div>
      </div>
      <Dymo className="nb-corner" colour="red" tilt={-3}>notebook mode</Dymo>
    </div>
  );
}
