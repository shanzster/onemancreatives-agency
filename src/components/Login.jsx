// The front door: a mini paper house builds itself while Firebase works out who you are; knock on its door and the
// camera comes up to it; a paper key hangs there for you to engrave with your name and the secret word; turn it and the
// door swings open and you walk in. Someone already signed in sees the house go up and the door open by itself.
import { useEffect, useRef, useState } from 'react';
import { createHouseScene } from '../login3d/house';
import { Dymo, Ribbon, Sticky, Smiley } from './Scrap';

export default function Login({ account, onOpening, onEnter }) {
  const canvasRef = useRef(null), sceneRef = useRef(null), labelRef = useRef(null), keyRef = useRef(null), entering = useRef(false);
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState('building');   // building | house | door | turning | opening | leaving
  const [hot, setHot] = useState(false);
  const [who, setWho] = useState(''), [word, setWord] = useState('');
  const [err, setErr] = useState(null), [wrong, setWrong] = useState(0);
  const stageRef = useRef(stage);
  useEffect(() => { stageRef.current = stage; }, [stage]);

  function knock() {
    if (stageRef.current !== 'house') return;
    setStage('door'); sceneRef.current?.goDoor();
  }
  useEffect(() => {
    let cancelled = false, scene = null;
    createHouseScene(canvasRef.current, { onHover: setHot, onDoor: () => knock() }).then((s) => {
      if (cancelled) { s.dispose(); return; }
      scene = s; sceneRef.current = s; s.bindLabel(labelRef.current); setReady(true);
      s.whenBuilt().then(() => { if (!cancelled && stageRef.current === 'building') setStage('house'); });
    });
    return () => { cancelled = true; scene?.dispose(); sceneRef.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the walk in: the door opens, the camera goes through, the page lifts off like a sheet
  const enter = async (mode = 'account') => {
    if (entering.current || !sceneRef.current) return;
    entering.current = true; setStage('opening'); onOpening?.(mode);
    await sceneRef.current.openDoor();
    await new Promise((r) => setTimeout(r, 380));   // a beat inside before the page lifts away
    setStage('leaving');
    setTimeout(() => onEnter?.(mode), 650);
  };
  // signed in (already, or just now with the key or the bell): in you go, once the house stands
  useEffect(() => { if (account.user && stage !== 'building' && stage !== 'opening' && stage !== 'leaving') enter(); }, [account.user, stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const stepBack = () => { if (stage !== 'door') return; setStage('house'); setErr(null); sceneRef.current?.goOverview(); };
  useEffect(() => { const on = (e) => { if (e.key === 'Escape') stepBack(); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  const turn = async (e) => {
    e.preventDefault();
    if (stage !== 'door' || !who.trim() || !word) { setErr(!who.trim() ? 'engrave a name on the key first' : !word ? 'and the secret word' : null); return; }
    setErr(null);
    const k = keyRef.current;   // the key slides into the keyhole: its bow's centre goes to the keyhole's screen position
    if (k) { const bow = k.querySelector('.key-bow').getBoundingClientRect(), cs = getComputedStyle(k); k.style.setProperty('--dx', `${parseFloat(cs.getPropertyValue('--kx')) - (bow.left + bow.width / 2)}px`); k.style.setProperty('--dy', `${parseFloat(cs.getPropertyValue('--ky')) - (bow.top + bow.height / 2)}px`); }
    setStage('turning');
    const r = await account.signInWithEmail(who, word);
    if (r.ok) return;   // account.user arrives and the effect above walks in
    setErr(r.error); setWrong((n) => n + 1); setStage('door');
  };

  const hint = stage === 'door' || stage === 'turning'
    ? 'engrave the key with your name and the secret word, then turn it.'
    : stage === 'house' ? 'knock on the door to come in.' : 'building the house…';

  return (
    <div className={`login ${ready ? 'ready' : ''} stage-${stage}`} aria-label="the front door">
      <canvas ref={canvasRef} />
      <button type="button" ref={labelRef} className={`desk-label door-label ${hot ? 'hot' : ''}`} onClick={knock} onMouseEnter={() => sceneRef.current?.hoverDoor(true)} onMouseLeave={() => sceneRef.current?.hoverDoor(false)} tabIndex={stage === 'house' ? 0 : -1} aria-hidden={stage !== 'house'}>
        <Dymo colour="red" tilt={0}>{hot ? 'knock knock' : 'the front door'}</Dymo>
      </button>

      {(stage === 'door' || stage === 'turning') && (
        <form className="key-wrap" onSubmit={turn} autoComplete="on">
          <div ref={(el) => { keyRef.current = el; sceneRef.current?.bindKey(el); }} className={`key ${stage === 'turning' ? 'turning' : ''} ${wrong ? 'wrong' : ''}`} key={wrong} style={{ '--tilt': '-4deg' }}>
            <div className="key-bow"><span className="key-hole" /><Smiley size={34} className="key-face" /></div>
            <div className="key-shaft">
              <label className="engrave">
                <span className="type faint">engrave your name</span>
                <input name="username" autoComplete="username" value={who} onChange={(e) => setWho(e.target.value)} placeholder="who's there?" spellCheck={false} autoFocus disabled={stage === 'turning'} />
              </label>
              <label className="engrave">
                <span className="type faint">and the secret word</span>
                <input name="password" type="password" autoComplete="current-password" value={word} onChange={(e) => setWord(e.target.value)} placeholder="••••••••" disabled={stage === 'turning'} />
              </label>
              <span className="key-teeth" aria-hidden="true"><i /><i /><i /></span>
            </div>
            <button type="submit" className="key-tag" disabled={stage === 'turning'}><Ribbon size="sm" colour="red" tilt={3}>{stage === 'turning' ? 'turning…' : 'turn the key'}</Ribbon></button>
          </div>
          {err && <div className="key-err hand">{err}</div>}
          {stage === 'door' && <div className="key-more type">
            <button type="button" onClick={account.signIn}>ring the bell instead (Google)</button>
            <span>·</span>
            <button type="button" onClick={() => enter('visitor')}>just peek in (this browser only)</button>
            <span>·</span>
            <button type="button" onClick={stepBack}>step back</button>
          </div>}
        </form>
      )}

      <div className="desk-corner">
        <div className="paper pad brand" style={{ padding: '18px 16px 14px' }}>
          <Ribbon size="sm" tilt={-2}>One Man<br />Creatives</Ribbon>
          <div className="hand" style={{ fontSize: '1.1rem', marginTop: 8, lineHeight: 1.1 }}>the marketing desk of <span className="hl">sean</span></div>
        </div>
      </div>
      <div className="desk-hint login-hint">
        <Sticky colour="pink" tilt={2} style={{ fontSize: '1.05rem', padding: '18px 14px 12px', width: 230 }}>
          <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}><Smiley size={30} /><span>{hint}</span></div>
        </Sticky>
      </div>
      {!ready && <div className="desk-loading"><div className="hand big">cutting out the house…</div></div>}
    </div>
  );
}
