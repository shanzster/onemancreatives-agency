import { COLOURS, PLATFORMS, tilt } from '../lib/util';

const MARK = { idea: '·', drafting: '✎', review: '?', scheduled: '◷', posted: '✓' };

export default function PostChip({ post, client, onClick, showClient, full, wrap, compact }) {
  const c = COLOURS[client?.colour] || COLOURS.cobalt;
  return (
    <button type="button" className={`chip ${c.light ? 'light' : ''} ${post.status === 'posted' ? 'posted' : ''} ${wrap ? 'wrap' : ''}`} style={{ '--c': c.bg, '--tilt': `${tilt(post.id, 1.6)}deg`, ...(full ? { width: '100%' } : {}) }} onClick={onClick} title={`${client?.short} · ${PLATFORMS[post.platform]} ${post.type} · ${post.title} · ${post.status}`}>
      {!compact && <span style={{ opacity: .85 }}>{PLATFORMS[post.platform]}</span>}
      <span className="t">{showClient ? `${client?.short}: ` : ''}{post.title}</span>
      {!compact && <span style={{ marginLeft: 'auto', opacity: .8 }}>{MARK[post.status]}</span>}
    </button>
  );
}
