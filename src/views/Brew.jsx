// The brew station: pick a drink, brew it (a paper kettle pours, the cup fills), and it lands in the mug on the desk.
// The choice is kept in the profile, so the 3D mug shows it until the next brew.
import { useEffect, useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Stamp, Cutout, Headline, Dymo, Tape, Star, Bang, MTape } from '../components/Scrap';
import { DRINKS, drinkById } from '../lib/drinks';

const Cup = ({ d, size = 1, filled = 1, pouring }) => (
  <span className={`cup ${d.hot ? 'hot' : 'cold'} ${pouring ? 'pouring' : ''}`} style={{ '--drink': d.colour, '--size': size, '--fill': filled }} aria-hidden="true">
    {d.hot && <span className="steam"><i /><i /></span>}
    <span className="cup-body"><span className="liquid">{(d.ice || d.marsh) && filled > 0.4 && <span className={`cubes ${d.marsh ? 'marsh' : ''}`}><i /><i /><i /></span>}</span></span>
    {!d.hot && <span className="straw" />}
    <span className="cup-handle" />
  </span>
);

export default function Brew({ state, dispatch, setView }) {
  const current = drinkById(state.profile.drink);
  const [pick, setPick] = useState(current.id);
  const [stage, setStage] = useState('pick');   // pick | brewing | done
  const chosen = drinkById(pick);

  useEffect(() => {
    if (stage !== 'brewing') return;
    const t = setTimeout(() => { dispatch({ type: 'profile/update', patch: { drink: pick } }); setStage('done'); }, 3200);
    return () => clearTimeout(t);
  }, [stage, pick, dispatch]);

  return (
    <div className="brew">
      <div className="view-head rel">
        <div>
          <Headline><Ribbon size="lg" tilt={-2}>the brew</Ribbon><Cutout size="lg">station</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 14, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            in the mug right now: <span className="hl" style={{ color: 'var(--ink)', textShadow: 'none' }}>{current.name}</span>
          </div>
        </div>
        <Sticky colour="butter" tilt={3} style={{ width: 210, fontSize: '1rem' }}>no caffeine was harmed. pick one, press brew, it lands in the mug on the desk.</Sticky>
      </div>

      {stage === 'pick' && (
        <Paper pad className="brew-menu rel">
          <Dymo>the menu</Dymo>
          <Tape kind="washi" x="40%" y={-12} r={-3} w={110} />
          <div className="brew-grid">
            {DRINKS.map((d, i) => (
              <button key={d.id} type="button" className={`brew-card ${pick === d.id ? 'picked' : ''}`} onClick={() => setPick(d.id)} style={{ '--tilt': `${((i * 37) % 7) - 3}deg` }}>
                <Cup d={d} size={0.8} />
                <span className="brew-name hand">{d.name}</span>
                <span className="type faint brew-blurb">{d.blurb}</span>
                {pick === d.id && <Stamp colour="red" size="sm" tilt={-8} style={{ position: 'absolute', right: 8, top: 8 }}>this one</Stamp>}
                {d.id === current.id && <span className="brew-now type">in the mug</span>}
              </button>
            ))}
          </div>
          <div className="row" style={{ justifyContent: 'flex-end', gap: 14, marginTop: 22 }}>
            <Btn size="sm" onClick={() => setView('desk')}>back to the desk</Btn>
            <Btn colour="red" onClick={() => setStage('brewing')}>brew the {chosen.name} <Bang /></Btn>
          </div>
        </Paper>
      )}

      {stage !== 'pick' && (
        <Paper pad className="brew-machine rel">
          <MTape colour="" tilt={-2} style={{ position: 'absolute', left: 24, top: -14 }}>{stage === 'brewing' ? 'brewing…' : 'done!'}</MTape>
          <div className="brew-stage">
            <div className={`kettle ${stage === 'brewing' ? 'pour' : ''}`} aria-hidden="true">
              <span className="kettle-body" /><span className="kettle-spout" /><span className="kettle-lid" /><span className="kettle-handle" />
            </div>
            <span className={`stream ${stage === 'brewing' ? 'pour' : ''}`} style={{ '--drink': chosen.colour }} aria-hidden="true" />
            <Cup d={chosen} size={1.6} filled={stage === 'done' ? 1 : 0} pouring={stage === 'brewing'} />
            {stage === 'done' && <Star size={44} className="brew-star" />}
          </div>
          <div className="brew-caption hand big">
            {stage === 'brewing' ? <>one {chosen.name}, coming up…</> : <>your <span className="hl">{chosen.name}</span> is on the desk. go look.</>}
          </div>
          {stage === 'done' && (
            <div className="row" style={{ justifyContent: 'flex-end', gap: 14, marginTop: 18 }}>
              <Btn size="sm" onClick={() => setStage('pick')}>brew another</Btn>
              <Btn colour="cobalt" onClick={() => setView('desk')}>back to the desk</Btn>
            </div>
          )}
        </Paper>
      )}
    </div>
  );
}
