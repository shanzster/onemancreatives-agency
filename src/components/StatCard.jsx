// a stat card taped and stapled to the table: a big number, a dymo label, a handwritten note
import { Paper, Tape, Staple, Circled, Dymo, Squiggle } from './Scrap';
import { tilt } from '../lib/util';

export default function StatCard({ n, label, note, tape, seed, colour, onClick, small }) {
  return (
    <Paper as={onClick ? 'button' : 'div'} onClick={onClick} className="rel rise" style={{ padding: '22px 18px 14px', textAlign: 'left', border: 0, cursor: onClick ? 'pointer' : 'default', transform: `rotate(${tilt(seed, 1.4)}deg)`, font: 'inherit' }}>
      <Tape kind={tape} x={`${30 + (seed.charCodeAt(1) % 4) * 12}%`} r={tilt(seed, 7)} w="78px" />
      <Staple x={10} y={8} r={tilt(seed + 's', 25)} />
      <div className="num" style={{ ...(colour === 'red' ? { color: 'var(--red)' } : colour === 'mint' ? { color: 'var(--mint-deep)' } : {}), ...(small ? { fontSize: '2rem' } : {}) }}>
        {colour === 'red' ? <Circled seed={seed}>{n}</Circled> : n}
      </div>
      <div style={{ marginTop: 8 }}><Dymo tilt={tilt(seed + 'd', 1.5)}>{label}</Dymo></div>
      <div className="hand muted" style={{ fontSize: '1.1rem', marginTop: 6 }}>{note}</div>
      {colour === 'red' && <Squiggle style={{ width: '60%', marginTop: 2 }} />}
    </Paper>
  );
}
