// Email marketing: a stack of mail. Every send is an envelope in the pile, newest on top; tap one to pull it out of
// the stack and read it (numbers, note, link). The mailroom beside it: this month's results and the audiences.
import { useEffect, useRef, useState } from 'react';
import { Paper, Ribbon, Sticky, Btn, Stamp, Pill, Cutout, Headline, Dymo, Bang, Circled, Sheet } from '../components/Scrap';
import { today, fmt, tilt } from '../lib/util';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
/** a screenshot of the email, shrunk to fit the browser's storage (max 760px wide, jpeg): the preview lives with the send */
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 760 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('not an image')); };
    img.src = url;
  });
}

/** the email's HTML, rendered in a sandbox (no scripts, no forms): scaled down on the letter, full size in the zoom */
function HtmlPreview({ html, width = 640, fit = false, maxHeight = null }) {
  const box = useRef(null), frame = useRef(null);
  const [k, setK] = useState(1);
  const [h, setH] = useState(760);
  useEffect(() => {
    if (!fit || !box.current) return;
    const ro = new ResizeObserver(() => setK(Math.min(1, box.current.clientWidth / width)));
    ro.observe(box.current); return () => ro.disconnect();
  }, [fit, width]);
  const onLoad = () => { try { const d = frame.current.contentDocument; setH(Math.max(200, Math.min(d.documentElement.scrollHeight, d.body.scrollHeight) + 8)); } catch { /* keep the default */ } };
  const doc = /<html[\s>]/i.test(html) ? html : `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><base target="_blank"></head><body style="margin:0">${html}</body></html>`;
  const height = fit ? h : maxHeight ? Math.min(h, maxHeight) : h;
  return (
    <div ref={box} className={`html-preview ${fit ? 'fit' : ''}`} style={fit ? { height: Math.round(height * k) } : { width, maxWidth: '100%' }}>
      <iframe ref={frame} title="Email preview" sandbox="allow-same-origin" srcDoc={doc} onLoad={onLoad} scrolling={fit ? 'no' : 'auto'} style={{ width, height, transform: `scale(${k})`, transformOrigin: '0 0', border: 0, display: 'block', background: '#fff' }} />
    </div>
  );
}

export default function Mail({ state, dispatch, openClient }) {
  const t = today(), month = t.slice(0, 7);
  const byId = Object.fromEntries(state.clients.map((c) => [c.id, c]));
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [zoom, setZoom] = useState(null);
  const [copyFor, setCopyFor] = useState(null);
  const [htmlFor, setHtmlFor] = useState(null);
  const [zoomW, setZoomW] = useState(640);
  const fileRef = useRef(null);
  const pickPreview = (id) => { fileRef.current.dataset.id = id; fileRef.current.click(); };
  const onFile = async (ev) => { const f = ev.target.files?.[0], id = ev.target.dataset.id; ev.target.value = ''; if (!f || !id) return; try { set(id, { preview: await shrink(f) }); } catch { alert('That file is not an image.'); } };
  const emails = [...state.emails].sort((a, b) => b.date.localeCompare(a.date));
  const pile = emails.filter((e) => filter === 'all' || e.status === filter);
  const sentMonth = emails.filter((e) => e.status === 'sent' && e.date.startsWith(month));
  const sumList = sentMonth.reduce((s, e) => s + e.list, 0);
  const avgOpen = pct(sentMonth.reduce((s, e) => s + e.opens, 0), sumList), avgClick = pct(sentMonth.reduce((s, e) => s + e.clicks, 0), sumList);
  const audience = Object.values(state.audiences || {}).reduce((s, n) => s + (n || 0), 0);
  const set = (id, patch) => dispatch({ type: 'list/set', list: 'emails', id, patch });
  const [draft, setDraft] = useState({ subject: '', clientId: state.clients[0]?.id || '', date: t });

  return (
    <div className="mailroom">
      <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} aria-hidden="true" />
      {zoom && (
        <Sheet onClose={() => setZoom(null)} title={<div className="row" style={{ gap: 14, flexWrap: 'wrap' }}><div><div style={{ fontWeight: 700 }}>{zoom.subject}</div><div className="type faint" style={{ fontSize: '.66rem' }}>{byId[zoom.clientId]?.short} · {fmt(zoom.date)}{zoom.html ? ' · preview only, links are off' : ''}</div></div>{zoom.html && <div className="row" style={{ gap: 6 }}><Btn size="xs" active={zoomW === 640} onClick={() => setZoomW(640)}>desktop</Btn><Btn size="xs" active={zoomW === 375} onClick={() => setZoomW(375)}>phone</Btn></div>}</div>} width="min(820px, 94vw)">
          {zoom.html ? <div className="zoom-frame"><HtmlPreview html={zoom.html} width={zoomW} maxHeight={Math.round(window.innerHeight * 0.68)} /></div> : <img src={zoom.preview} alt="" style={{ display: 'block', width: '100%', borderRadius: 4, boxShadow: 'var(--cut)' }} />}
        </Sheet>
      )}
      <div className="view-head">
        <div>
          <Headline><Ribbon size="sm" tilt={-3}>the</Ribbon><Cutout size="lg">mail stack</Cutout></Headline>
          <div className="hand big" style={{ color: 'var(--core)', marginTop: 12, marginLeft: 6, textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>{emails.filter((e) => e.status === 'scheduled').length} scheduled · {emails.filter((e) => e.status === 'draft').length} in draft · {sentMonth.length} sent this month to {sumList.toLocaleString()} inboxes</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {['all', 'draft', 'scheduled', 'sent'].map((f) => <Btn key={f} size="sm" active={filter === f} onClick={() => setFilter(f)}>{f}</Btn>)}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) minmax(280px, 1fr)', gap: 28, alignItems: 'start' }}>
        <div className="mailpile">
          {pile.length === 0 && <Paper pad><div className="hand big muted">no mail here. write one on the right.</div></Paper>}
          {pile.map((e, i) => {
            const c = byId[e.clientId], isOpen = open === e.id;
            return (
              <div key={e.id} className={`envelope ${e.status} ${isOpen ? 'open' : ''}`} style={{ zIndex: isOpen ? 50 : i + 1 }}>
                <button type="button" className="env-head" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen}>
                  <span className="env-to">{c && <Pill colour={c.colour}>{c.short}</Pill>}<span className="type faint" style={{ fontSize: '.66rem' }}>{e.status === 'sent' ? 'sent' : e.status === 'scheduled' ? 'goes out' : 'draft for'} {fmt(e.date)}</span></span>
                  <span className="env-subject">{e.subject}</span>
                  {e.preview && !isOpen && <span className="env-thumb" style={{ backgroundImage: `url(${e.preview})` }} aria-hidden="true" />}
                  {!e.preview && e.html && !isOpen && <span className="env-thumb code type" aria-hidden="true">&lt;/&gt;</span>}
                  <Stamp size="sm" colour={e.status === 'sent' ? 'blue' : e.status === 'scheduled' ? '' : 'ink'} tilt={tilt(e.id + 's', 6)}>{e.status}</Stamp>
                </button>
                {isOpen && (
                  <div className="env-body">
                    <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
                      <div className="type muted" style={{ fontSize: '.7rem' }}>to {e.list.toLocaleString()} people{c ? ` on ${c.short}'s list` : ''}</div>
                      {e.status === 'sent' && (
                        <div className="row ad-nums">
                          <span><b>{pct(e.opens, e.list)}%</b><i>opened</i></span>
                          <span><b>{pct(e.clicks, e.list)}%</b><i>clicked</i></span>
                          <span><b>{e.clicks}</b><i>clicks</i></span>
                          {pct(e.opens, e.list) >= 40 && <Circled seed={e.id} colour="var(--red)"><span className="hand" style={{ fontSize: '1rem' }}>banger</span></Circled>}
                        </div>
                      )}
                    </div>
                    {e.note ? <div className="hand" style={{ fontSize: '1.15rem', marginTop: 10, color: 'var(--cobalt)' }}>“{e.note}”</div> : <div className="hand muted" style={{ fontSize: '1.05rem', marginTop: 10 }}>no note yet. what went out, what did you learn?</div>}
                    <div className="letter-row">
                      {e.html ? (
                        <button type="button" className="letter" onClick={() => setZoom(e)} title="See it big"><HtmlPreview html={e.html} fit /><span className="type letter-cap">the email (html) · tap to see it big</span></button>
                      ) : e.preview ? (
                        <button type="button" className="letter" onClick={() => setZoom(e)} title="See it big"><img src={e.preview} alt={`Preview of ${e.subject}`} /><span className="type letter-cap">the email · tap to see it big</span></button>
                      ) : (
                        <button type="button" className="letter empty" onClick={() => pickPreview(e.id)}><span className="hand" style={{ fontSize: '1.1rem' }}>+ add a screenshot of the email</span><span className="type faint" style={{ fontSize: '.62rem' }}>png or jpg · it stays in this browser</span></button>
                      )}
                      {htmlFor === e.id ? (
                        <div className="letter-copy" style={{ gridColumn: '1 / -1' }}>
                          <textarea className="field code" rows={14} defaultValue={e.html || ''} placeholder="paste the email's HTML here (the whole thing, <html> and all, or just the body)…" onBlur={(ev) => { set(e.id, { html: ev.target.value }); }} spellCheck={false} />
                          <div className="row" style={{ gap: 8 }}><Btn size="xs" colour="cobalt" onClick={() => setHtmlFor(null)}>done, preview it</Btn><span className="type faint" style={{ fontSize: '.62rem' }}>scripts are stripped in the preview. it stays in this browser.</span></div>
                        </div>
                      ) : copyFor === e.id ? (
                        <div className="letter-copy">
                          <textarea className="field" rows={8} defaultValue={e.body || ''} placeholder="paste the email copy here…" onBlur={(ev) => { set(e.id, { body: ev.target.value }); }} />
                          <Btn size="xs" onClick={() => setCopyFor(null)}>done</Btn>
                        </div>
                      ) : e.body ? (
                        <div className="letter-copy"><pre className="letter-text">{e.body}</pre><Btn size="xs" onClick={() => setCopyFor(e.id)}>edit copy</Btn></div>
                      ) : null}
                    </div>
                    <div className="row" style={{ gap: 6, marginTop: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      {e.status === 'draft' && <Btn size="xs" colour="cobalt" onClick={() => set(e.id, { status: 'scheduled' })}>schedule</Btn>}
                      {e.status !== 'sent' && <Btn size="xs" onClick={() => { const n = prompt('How many got it?', e.list || state.audiences?.[e.clientId] || 0), o = prompt('Opens', 0), k = prompt('Clicks', 0); set(e.id, { status: 'sent', date: t, list: +n || e.list, opens: +o || 0, clicks: +k || 0 }); }}>mark sent</Btn>}
                      {e.status === 'sent' && <Btn size="xs" onClick={() => { const o = prompt('Opens', e.opens), k = prompt('Clicks', e.clicks); set(e.id, { opens: +o || e.opens, clicks: +k || e.clicks }); }}>update numbers</Btn>}
                      {e.status !== 'draft' && <Btn size="xs" onClick={() => set(e.id, { status: 'draft' })}>back to draft</Btn>}
                      <Btn size="xs" onClick={() => { const v = prompt('Note', e.note || ''); if (v != null) set(e.id, { note: v }); }}>note</Btn>
                      {htmlFor !== e.id && <Btn size="xs" colour={e.html ? '' : 'cobalt'} onClick={() => setHtmlFor(e.id)}>{e.html ? 'edit html' : 'paste html'}</Btn>}
                      {e.html && <Btn size="xs" onClick={() => { if (confirm('Remove the HTML?')) set(e.id, { html: '' }); }}>remove html</Btn>}
                      <Btn size="xs" onClick={() => pickPreview(e.id)}>{e.preview ? 'replace screenshot' : 'screenshot'}</Btn>
                      {!e.body && copyFor !== e.id && <Btn size="xs" onClick={() => setCopyFor(e.id)}>paste the copy</Btn>}
                      {e.preview && <Btn size="xs" onClick={() => { if (confirm('Remove the screenshot?')) set(e.id, { preview: null }); }}>remove screenshot</Btn>}
                      {e.url ? <Btn size="xs" colour="cobalt" onClick={() => window.open(e.url, '_blank', 'noopener')}>open ↗</Btn> : <Btn size="xs" onClick={() => { const v = prompt('Link (Mailchimp campaign, web version…)', ''); if (v) set(e.id, { url: v }); }}>add link</Btn>}
                      <Btn size="xs" onClick={() => { const v = prompt('Date (YYYY-MM-DD)', e.date); if (v && /^\d{4}-\d{2}-\d{2}$/.test(v)) set(e.id, { date: v }); }}>date</Btn>
                      <button type="button" className="type faint" onClick={() => { if (confirm('Bin this email?')) dispatch({ type: 'list/remove', list: 'emails', id: e.id }); }} style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>bin</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="col" style={{ gap: 16 }}>
          <Paper pad className="rel">
            <Dymo tilt={-1}>this month</Dymo>
            <div className="row" style={{ gap: 22, marginTop: 12, flexWrap: 'wrap' }}>
              <div><div className="num">{sentMonth.length}</div><div className="type faint" style={{ fontSize: '.62rem' }}>sends</div></div>
              <div><div className="num">{avgOpen}%</div><div className="type faint" style={{ fontSize: '.62rem' }}>avg opened</div></div>
              <div><div className="num" style={{ color: 'var(--red)' }}>{avgClick}%</div><div className="type faint" style={{ fontSize: '.62rem' }}>avg clicked</div></div>
              <div><div className="num">{audience.toLocaleString()}</div><div className="type faint" style={{ fontSize: '.62rem' }}>subscribers, all lists</div></div>
            </div>
          </Paper>
          <Sticky colour="butter" tilt={1} className="rel" style={{ padding: '22px 18px 18px' }}>
            <Dymo colour="red" tilt={-2}>write one</Dymo>
            <form className="col" style={{ gap: 8, marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (!draft.subject.trim()) return; dispatch({ type: 'list/add', list: 'emails', item: { ...draft, subject: draft.subject.trim(), status: 'draft', list: state.audiences?.[draft.clientId] || 0, opens: 0, clicks: 0, note: '', url: '' } }); setDraft({ ...draft, subject: '' }); setFilter('all'); }}>
              <input className="field" placeholder="subject line" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
              <div className="row" style={{ gap: 8 }}>
                <select className="field grow" value={draft.clientId} onChange={(e) => setDraft({ ...draft, clientId: e.target.value })}>{state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}</select>
                <input className="field" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
              </div>
              <Btn colour="cobalt" size="sm" type="submit" disabled={state.clients.length === 0} style={{ alignSelf: 'flex-end' }}>add to the stack <Bang>!</Bang></Btn>
              {state.clients.length === 0 && <div className="type" style={{ fontSize: '.68rem', color: 'var(--red)' }}>add a client first (Clients, on the desk)</div>}
            </form>
          </Sticky>
          <Paper pad tight className="rel">
            <Dymo colour="blue" tilt={1}>audiences</Dymo>
            <div className="col" style={{ gap: 6, marginTop: 10 }}>
              {state.clients.filter((c) => c.status !== 'paused').map((c) => (
                <div key={c.id} className="row" style={{ gap: 10 }}>
                  <button type="button" onClick={() => openClient(c.id)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }}><Pill colour={c.colour}>{c.short}</Pill></button>
                  <span className="grow" style={{ borderBottom: '1px dotted rgb(43 33 64 / .35)', height: 1, marginTop: 6 }} />
                  <span className="type" style={{ fontWeight: 700, fontSize: '.78rem' }}>{(state.audiences?.[c.id] || 0).toLocaleString()}</span>
                  <button type="button" className="type faint" onClick={() => { const v = prompt(`${c.short}: subscribers now`, state.audiences?.[c.id] || 0); if (v != null && !isNaN(+v)) dispatch({ type: 'audience/set', clientId: c.id, size: +v }); }} style={{ background: 'none', border: 0, fontSize: '.62rem', cursor: 'pointer' }}>edit</button>
                </div>
              ))}
            </div>
            <div className="type faint" style={{ fontSize: '.62rem', marginTop: 10 }}>update these when you check the list. a new email starts with the client's count.</div>
          </Paper>
        </div>
      </div>
    </div>
  );
}
