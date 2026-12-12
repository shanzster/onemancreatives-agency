// Music: the record player's sleeve. What Spotify is playing right now (album art, title, artist), and the one-time
// connect flow (paste your app's client id, add the redirect URL on Spotify's dashboard, press connect).
import { useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Stamp, Cutout, Headline, Dymo, Tape, MTape, Star } from '../components/Scrap';

export default function Music({ spotify }) {
  const { clientId, setClientId, connected, track, error, busy, login, logout, redirectUri } = spotify;
  const [idDraft, setIdDraft] = useState(clientId);
  const [copied, setCopied] = useState(false);
  const demo = !track;
  const title = track?.title || 'Still Winning', artist = track?.artist || 'One Man Creatives', album = track?.album || 'the demo record';

  return (
    <div className="music">
      <div className="view-head">
        <div>
          <Headline><Ribbon size="lg" tilt={-2}>now</Ribbon><Cutout size="lg">playing</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            {connected ? (track ? (track.isPlaying ? 'spinning on the desk right now' : 'paused. the record is still on the player.') : 'connected. play something on spotify and it lands on the desk.') : 'not connected to spotify yet. the demo record is on.'}
          </div>
        </div>
        {connected && <Stamp colour="blue" tilt={-6}>connected</Stamp>}
      </div>

      <div className="grid g2" style={{ gap: 28, alignItems: 'start' }}>
        <Paper pad className="rel sleeve-card">
          <Tape kind="washi" x="12%" y={-12} r={-4} w="90px" />
          <div className={`sleeve ${track?.isPlaying ? 'spin' : ''}`}>
            <div className="cover">
              {track?.art ? <img src={track.art} alt="" crossOrigin="anonymous" /> : (
                <div className="demo-cover"><span className="ribbon lg">STILL WINNING</span><span className="type">one man creatives · 33⅓</span><Star size={40} style={{ position: 'absolute', right: 18, bottom: 16 }} /></div>
              )}
            </div>
            <div className="disc"><div className="label" style={track?.art ? { backgroundImage: `url(${track.artSmall || track.art})` } : undefined} /></div>
          </div>
          <div style={{ marginTop: 18 }}>
            <div style={{ fontWeight: 700, fontSize: '1.3rem', lineHeight: 1.15 }}>{title}</div>
            <div className="hand" style={{ fontSize: '1.2rem', marginTop: 2 }}>{artist}</div>
            <div className="type muted" style={{ fontSize: '.68rem', marginTop: 4 }}>{album}{demo ? ' · side A' : ''}</div>
            {track?.duration > 0 && <div className="bar" style={{ marginTop: 10 }}><span style={{ width: `${Math.min(100, (track.progress / track.duration) * 100)}%` }} /></div>}
            {track?.url && <Btn size="xs" colour="cobalt" style={{ marginTop: 10 }} onClick={() => window.open(track.url, '_blank', 'noopener')}>open in spotify</Btn>}
          </div>
        </Paper>

        <div className="col" style={{ gap: 16 }}>
          <Sticky colour="butter" tilt={2} className="rel" style={{ padding: '22px 18px 18px' }}>
            <Dymo colour="red" tilt={-2}>{connected ? 'spotify' : 'connect spotify'}</Dymo>
            {!connected ? (
              <ol className="hand" style={{ fontSize: '1.15rem', margin: '12px 0 0', paddingLeft: 22, lineHeight: 1.35 }}>
                <li>on <b>developer.spotify.com</b>, create an app (any name).</li>
                <li>add this redirect URI to it, exactly:<br />
                  <code className="type" style={{ fontSize: '.7rem', wordBreak: 'break-all', background: 'var(--core)', padding: '2px 6px', borderRadius: 4 }}>{redirectUri}</code>
                  <button type="button" className="type faint" onClick={() => { navigator.clipboard?.writeText(redirectUri); setCopied(true); setTimeout(() => setCopied(false), 1500); }} style={{ background: 'none', border: 0, fontSize: '.64rem', cursor: 'pointer', marginLeft: 6 }}>{copied ? 'copied ✓' : 'copy'}</button>
                </li>
                <li>paste the app's <b>Client ID</b> here and press connect.</li>
                {window.location.hostname === 'localhost' && <li className="type" style={{ fontSize: '.68rem', listStyle: 'none', marginLeft: -22, marginTop: 6, color: 'var(--red)' }}>spotify won't take "localhost", so the desk uses 127.0.0.1 here. connect will hop over to that address.</li>}
              </ol>
            ) : <div className="hand" style={{ fontSize: '1.15rem', marginTop: 10 }}>linked to your spotify. the desk checks what's playing every few seconds.</div>}
            <form className="row" style={{ gap: 8, marginTop: 14, flexWrap: 'wrap' }} onSubmit={(e) => { e.preventDefault(); setClientId(idDraft); if (idDraft.trim()) login().catch((err) => alert(err.message)); }}>
              {!connected && <input className="field grow type" placeholder="client id" value={idDraft} onChange={(e) => setIdDraft(e.target.value)} style={{ minWidth: 200 }} />}
              {!connected ? <Btn colour="red" size="sm" type="submit" disabled={!idDraft.trim() || busy}>{busy ? 'connecting…' : 'connect'}</Btn> : <Btn size="sm" onClick={logout}>disconnect</Btn>}
            </form>
            {error && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)', marginTop: 8 }}>{error}</div>}
          </Sticky>
          <Paper pad tight className="rel">
            <MTape tilt={-2} style={{ position: 'absolute', left: 14, top: -12 }}>small print</MTape>
            <div className="type" style={{ fontSize: '.7rem', lineHeight: 1.5, marginTop: 8 }}>
              spotify's development mode only lets the people you add on the dashboard log in (that's you), and since feb 2026 the app owner needs premium. nothing is stored anywhere but this browser.
            </div>
          </Paper>
        </div>
      </div>
    </div>
  );
}
