// The 3D desk as a React component: a full-window canvas, a label pinned over each object (name + count, in the
// scrapbook kit's Dymo tape), the brand corner and a hint. Rebuilt when the data its prints show changes.
import { useEffect, useRef, useState } from 'react';
import { createDeskScene } from '../desk3d/scene';
import { Dymo, Ribbon, Sticky, Smiley, SyncLine } from './Scrap';

const LABELS = { today: 'Today', clients: 'Clients', calendar: 'Calendar', board: 'The board', approvals: 'Sign-offs', money: 'Money', brew: 'Brew', projects: 'Projects', campaigns: 'Campaigns', library: 'Library', music: 'Now playing', mail: 'Email', wallet: 'Wallet', cart: 'The cart' };

export default function DeskScene({ info, infoKey, counts, focused, drink, nowPlaying, account, sync, onPick, onReset }) {
  const canvasRef = useRef(null), sceneRef = useRef(null), labelRefs = useRef({});
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState(null);
  const [light, setLight] = useState(true);
  const pickRef = useRef(onPick), laptopRef = useRef(false);   // the laptop stays open when the desk is re-set
  useEffect(() => { pickRef.current = onPick; }, [onPick]);

  useEffect(() => {
    let cancelled = false, scene = null;
    setReady(false);
    createDeskScene(canvasRef.current, { info, onPick: (id) => pickRef.current(id), onHover: setHover, laptopOpen: laptopRef.current }).then((s) => {
      if (cancelled) { s.dispose(); return; }
      scene = s; sceneRef.current = s;
      for (const id in labelRefs.current) s.bindLabel(id, labelRefs.current[id]);
      s.setRoomLight(light);
      setReady(true);
    });
    return () => { cancelled = true; if (scene) { laptopRef.current = scene.laptopOpen(); scene.dispose(); } if (sceneRef.current === scene) sceneRef.current = null; };
  }, [infoKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = sceneRef.current; if (!s) return;
    if (focused) { s.focus(focused); s.setPaused(true); } else { s.unfocus(); s.setPaused(false); }
  }, [focused, ready]);
  useEffect(() => { if (ready) sceneRef.current?.setDrink(drink); }, [drink, ready]);
  useEffect(() => { if (ready) sceneRef.current?.setNowPlaying(nowPlaying); }, [nowPlaying, ready]);

  return (
    <div className={`desk3d ${ready ? 'ready' : ''} ${focused ? 'focused' : ''}`} aria-label="Sean's desk">
      <canvas ref={canvasRef} />
      <div className="desk-ui" aria-hidden={focused ? 'true' : 'false'}>
        {Object.keys(LABELS).map((id) => (
          <button key={id} type="button" className={`desk-label ${hover === id ? 'hot' : ''}`} ref={(el) => { labelRefs.current[id] = el; sceneRef.current?.bindLabel(id, el); }} onClick={() => pickRef.current(id)} tabIndex={focused ? -1 : 0}>
            <Dymo colour={id === 'today' ? 'red' : id === 'brew' ? 'butter' : ''} tilt={0}>{LABELS[id]}</Dymo>
            {counts[id] > 0 && <span className="count">{counts[id]}</span>}
          </button>
        ))}
      </div>
      <div className="desk-corner">
        <div className="paper pad brand" style={{ padding: '18px 16px 14px' }}>
          <Ribbon size="sm" tilt={-2}>One Man<br />Creatives</Ribbon>
          <div className="hand" style={{ fontSize: '1.1rem', marginTop: 8, lineHeight: 1.1 }}>the marketing desk of <span className="hl">sean</span></div>
          <SyncLine account={account} sync={sync} />
        </div>
      </div>
      <button type="button" className={`desk-light ${light ? 'on' : 'off'}`} onClick={() => { setLight(!light); sceneRef.current?.setRoomLight(!light); }} aria-pressed={light} title="room light">
        <span className="switch"><span className="knob" /></span>
        <span className="type">room light</span>
      </button>
      <div className="desk-hint">
        <Sticky colour="pink" tilt={2} style={{ fontSize: '1.05rem', padding: '18px 14px 12px', width: 230 }}>
          <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
            <Smiley size={30} />
            <span>click anything on the desk. open the laptop, brew a coffee. drag to look around, scroll to lean in.</span>
          </div>
          <div className="row" style={{ gap: 14 }}>
            <button type="button" onClick={() => sceneRef.current?.tidy()} className="type faint" style={{ background: 'none', border: 0, fontSize: '.66rem', padding: '8px 0 0', cursor: 'pointer', color: 'var(--core)', opacity: .85 }}>tidy up the desk</button>
            <button type="button" onClick={onReset} className="type faint" style={{ background: 'none', border: 0, fontSize: '.66rem', padding: '8px 0 0', cursor: 'pointer', color: 'var(--core)', opacity: .75 }}>clear the desk</button>
          </div>
        </Sticky>
      </div>
      {!ready && <div className="desk-loading"><div className="hand big">setting the desk…</div></div>}
    </div>
  );
}
