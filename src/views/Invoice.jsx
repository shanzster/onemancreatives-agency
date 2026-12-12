// The invoice generator: a scrapbook form on the left, the one clean printed page on the right.
// The page is the client-facing brand look (white, #0037ee, Cy Grotesk + Neue Montreal), not the desk's paper.
import { useEffect, useRef, useState } from 'react';
import { Paper, Ribbon, Btn, Dymo, Tape, Staple, Sticky, Paperclip, MTape, Stamp, DoodleArrow } from '../components/Scrap';
import { today, fmt, money, fmtIssued, invoiceState, CURRENCIES, monthLabel } from '../lib/util';

const SHEET_W = 816, SHEET_H = 1056;

export default function Invoice({ state, dispatch, invoiceId, setView, openClient }) {
  const t = today();
  const inv = invoiceId === 'latest' ? state.invoices[state.invoices.length - 1] : state.invoices.find((i) => i.id === invoiceId);
  const profile = state.profile;
  if (!inv) return <div className="hand big" style={{ color: 'var(--core)' }}>that invoice blew off the desk. <Btn onClick={() => setView('money')}>back to money</Btn></div>;

  const client = inv.clientId ? state.clients.find((c) => c.id === inv.clientId) : null;
  // a document view of the record: older records have no lines or bill-to yet, so derive sensible ones
  const doc = {
    currency: inv.currency || '₱',
    billTo: inv.billTo || { name: client?.contact || '', company: client ? `${client.name} - ${client.role}` : '', email: client?.email || '' },
    lines: inv.lines || [{ description: client ? `Rendered services for ${client.name}` : '', unit: inv.amount, qty: 1, qtyUnit: '' }],
  };
  const total = doc.lines.reduce((a, l) => a + (Number(l.unit) || 0) * (Number(l.qty) || 0), 0);
  const patch = (p) => dispatch({ type: 'invoice/update', id: inv.id, patch: p });
  const setLines = (lines) => patch({ lines, amount: lines.reduce((a, l) => a + (Number(l.unit) || 0) * (Number(l.qty) || 0), 0) });
  const setLine = (i, k, v) => setLines(doc.lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const setBill = (k, v) => patch({ billTo: { ...doc.billTo, [k]: v } });
  const setProfile = (k, v) => dispatch({ type: 'profile/update', patch: { [k]: v } });
  const pickClient = (id) => {
    const c = state.clients.find((x) => x.id === id);
    patch({ clientId: c ? c.id : null, billTo: c ? { name: c.contact, company: `${c.name} - ${c.role}`, email: c.email } : doc.billTo });
  };
  const onQr = (file) => { if (!file) return; const r = new FileReader(); r.onload = () => setProfile('qr', r.result); r.readAsDataURL(file); };
  const st = invoiceState(inv, t);

  return (
    <div>
      <div className="view-head">
        <div className="row wrap" style={{ gap: 12 }}>
          <Btn size="sm" onClick={() => setView('money')}>← money</Btn>
          <Ribbon size="sm" colour="cobalt" tilt={-1.5}>Invoice #{inv.serial}</Ribbon>
          <span className="hand" style={{ color: 'var(--core)', fontSize: '1.3rem', textShadow: '1px 1px 0 rgb(58 36 70 / .5)' }}>
            {client ? client.short : doc.billTo.name || 'nobody yet'} · {money(total, doc.currency)} · <span style={{ textTransform: 'lowercase' }}>{st}</span>
          </span>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {st === 'draft' && <Btn size="sm" colour="cobalt" onClick={() => dispatch({ type: 'invoice/set', id: inv.id, status: 'sent' })}>mark sent</Btn>}
          {(st === 'sent' || st === 'late') && <Btn size="sm" colour="butter" onClick={() => dispatch({ type: 'invoice/set', id: inv.id, status: 'paid' })}>mark paid ✓</Btn>}
          <Btn size="sm" colour="red" onClick={() => window.print()}>print / save PDF</Btn>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(300px, 420px) minmax(0, 1fr)', gap: 28, alignItems: 'start' }}>
        {/* ---------- the form ---------- */}
        <div className="col inv-form" style={{ gap: 22 }}>
          <Paper pad className="rel rise d1" style={{ paddingTop: 28 }}>
            <Tape kind="check" x="18%" r={-5} w="86px" />
            <Staple x={'70%'} y={9} r={6} />
            <div className="mb"><Dymo tilt={-.6}>billed to</Dymo></div>
            <div className="f">
              <span className="caps">client</span>
              <select value={inv.clientId || ''} onChange={(e) => pickClient(e.target.value)}>
                <option value="">someone else…</option>
                {state.clients.map((c) => <option key={c.id} value={c.id}>{c.short}</option>)}
              </select>
            </div>
            <div className="f"><span className="caps">name</span><input type="text" value={doc.billTo.name} placeholder="Ramal Usubov" onChange={(e) => setBill('name', e.target.value)} /></div>
            <div className="f"><span className="caps">company · role</span><input type="text" value={doc.billTo.company} placeholder="Usubov LLC - Founder" onChange={(e) => setBill('company', e.target.value)} /></div>
            <div className="f"><span className="caps">email</span><input type="text" value={doc.billTo.email} placeholder="them@company.com" onChange={(e) => setBill('email', e.target.value)} /></div>
            {client && <div style={{ marginTop: 10 }}><button type="button" className="type faint" onClick={() => openClient(client.id)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: '.68rem' }}>open {client.short}'s folder →</button></div>}
          </Paper>

          <Paper pad className="rel rise d2" style={{ paddingTop: 28 }}>
            <Tape kind="blue" x="72%" r={4} w="80px" />
            <div className="mb"><Dymo colour="blue" tilt={.5}>invoice details</Dymo></div>
            <div className="f"><span className="caps">number</span><input type="text" inputMode="numeric" value={inv.serial} onChange={(e) => patch({ serial: Number(e.target.value.replace(/[^\d]/g, '')) || inv.serial })} /></div>
            <div className="f"><span className="caps">date issued</span><input type="date" value={inv.issued} onChange={(e) => patch({ issued: e.target.value })} /></div>
            <div className="f"><span className="caps">due</span><input type="date" value={inv.due} onChange={(e) => patch({ due: e.target.value })} /></div>
            <div className="f"><span className="caps">currency</span><select value={doc.currency} onChange={(e) => patch({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
            <div className="f"><span className="caps">for month</span><span className="type muted">{monthLabel(inv.month)} · {inv.number}</span></div>
          </Paper>

          <Paper className="index-card rel rise d3" style={{ padding: '44px 18px 16px' }}>
            <Paperclip size={40} style={{ position: 'absolute', left: 16, top: -12, zIndex: 5 }} />
            <Dymo style={{ position: 'absolute', top: 10, right: 16 }} tilt={1}>line items</Dymo>
            <div className="inv-lines">
              <div className="inv-line caps" style={{ fontSize: '.58rem' }}><span>description</span><span>unit cost</span><span>qty</span><span>unit</span><span /></div>
              {doc.lines.map((l, i) => (
                <div key={i} className="inv-line">
                  <input type="text" value={l.description} placeholder={`Rendered services for ${doc.billTo.name || 'the client'}`} onChange={(e) => setLine(i, 'description', e.target.value)} />
                  <input type="text" inputMode="decimal" value={l.unit} onChange={(e) => setLine(i, 'unit', e.target.value.replace(/[^\d.]/g, ''))} />
                  <input type="text" inputMode="decimal" value={l.qty} onChange={(e) => setLine(i, 'qty', e.target.value.replace(/[^\d.]/g, ''))} />
                  <input type="text" value={l.qtyUnit} placeholder="hours" onChange={(e) => setLine(i, 'qtyUnit', e.target.value)} />
                  <button type="button" className="rm" aria-label="Remove line" disabled={doc.lines.length === 1} onClick={() => setLines(doc.lines.filter((_, j) => j !== i))}>✕</button>
                </div>
              ))}
            </div>
            <div className="row between" style={{ marginTop: 12 }}>
              <Btn size="xs" onClick={() => setLines([...doc.lines, { description: '', unit: 0, qty: 1, qtyUnit: '' }])}>+ line</Btn>
              <span className="display" style={{ fontSize: '1.1rem', color: 'var(--cobalt)' }}>{money(total, doc.currency)}</span>
            </div>
          </Paper>

          <Sticky colour="butter" tilt={-1} style={{ fontFamily: 'var(--font-ui)', fontSize: '.88rem', padding: '26px 16px 14px' }}>
            <MTape colour="cream" tilt={-3} style={{ position: 'absolute', top: -11, left: 16 }}>from you</MTape>
            <div className="f"><span className="caps">your name</span><input type="text" value={profile.name} onChange={(e) => setProfile('name', e.target.value)} /></div>
            <div className="f"><span className="caps">business</span><input type="text" value={profile.business} onChange={(e) => setProfile('business', e.target.value)} /></div>
            <div className="f"><span className="caps">email</span><input type="text" value={profile.email} onChange={(e) => setProfile('email', e.target.value)} /></div>
            <div className="f"><span className="caps">wise email</span><input type="text" value={profile.wiseEmail} onChange={(e) => setProfile('wiseEmail', e.target.value)} /></div>
            <div className="f"><span className="caps">wise note</span><input type="text" value={profile.wiseNote} onChange={(e) => setProfile('wiseNote', e.target.value)} /></div>
            <div className="f"><span className="caps">timezone</span><input type="text" value={profile.tz || ''} placeholder="PHT" onChange={(e) => setProfile('tz', e.target.value)} /></div>
            <div className="f" style={{ marginTop: 8 }}>
              <span className="caps">wise QR</span>
              <div className="row" style={{ gap: 8 }}>
                {profile.qr ? <img className="inv-qr-prev" src={profile.qr} alt="Your Wise QR" /> : <span className="type faint" style={{ fontSize: '.68rem' }}>none yet</span>}
                <div className="col" style={{ gap: 4 }}>
                  <input type="file" accept="image/*" onChange={(e) => onQr(e.target.files?.[0])} />
                  {profile.qr && <button type="button" className="type faint" onClick={() => setProfile('qr', null)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: '.65rem', textAlign: 'left' }}>remove</button>}
                </div>
              </div>
            </div>
          </Sticky>
        </div>

        {/* ---------- the page ---------- */}
        <div className="rel rise d2" style={{ paddingTop: 10 }}>
          <Paperclip size={64} style={{ position: 'absolute', left: 34, top: -22, zIndex: 5, transform: 'rotate(-6deg)' }} />
          {st === 'paid' && <Stamp colour="blue" tilt={-14} style={{ position: 'absolute', right: 40, top: 90, zIndex: 5, fontSize: '1.6rem', padding: '8px 16px 6px', borderWidth: 4 }}>Paid {fmt(inv.paid)}</Stamp>}
          {st === 'late' && <Stamp tilt={-14} style={{ position: 'absolute', right: 40, top: 90, zIndex: 5, fontSize: '1.6rem', padding: '8px 16px 6px', borderWidth: 4 }}>Overdue</Stamp>}
          <DoodleArrow size={70} colour="var(--butter)" style={{ position: 'absolute', left: -70, top: 60, transform: 'rotate(-20deg)', filter: 'drop-shadow(1px 1px 0 rgb(58 36 70 / .5))' }} />
          <Fit>
            <InvoiceSheet inv={inv} doc={doc} total={total} profile={profile} />
          </Fit>
        </div>
      </div>
    </div>
  );
}

/** scales the letter-size sheet to the width it is given; prints at 1:1 */
function Fit({ children }) {
  const ref = useRef(null); const [s, setS] = useState(1);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const go = () => setS(Math.min(1, el.clientWidth / SHEET_W));
    go(); const ro = new ResizeObserver(go); ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="inv-fit inv-print" style={{ height: SHEET_H * s }}>
      <div className="inv-scale" style={{ transform: `scale(${s})`, transformOrigin: '0 0', position: 'absolute', left: 0, top: 0 }}>{children}</div>
    </div>
  );
}

/** the printed page: matches Sean's reference invoice */
function InvoiceSheet({ inv, doc, total, profile }) {
  const first = (profile.email || '').trim();
  return (
    <div className="inv-sheet">
      <div className="inv-head">
        <div className="inv-title"><span className="w">Invoice</span><span className="n">{inv.serial}</span></div>
        <img className="inv-logo" src="/favicon.png" alt="" />
      </div>

      <div className="inv-meta">
        <div>
          <span className="inv-chip">Billed to</span>
          <div className="block">
            <div>{doc.billTo.name || <span className="empty-line">Client name</span>}</div>
            {doc.billTo.company && <div>{doc.billTo.company}</div>}
            {doc.billTo.email && <div>{doc.billTo.email}</div>}
          </div>
        </div>
        <div className="right">
          <span className="inv-chip">Invoice details</span>
          <div className="block">Date issued: {fmtIssued(inv.issued, profile.tz)}</div>
        </div>
      </div>

      <table className="inv-table">
        <colgroup><col style={{ width: '15%' }} /><col style={{ width: '26%' }} /><col style={{ width: '13%' }} /><col style={{ width: '18%' }} /><col style={{ width: '28%' }} /></colgroup>
        <thead><tr><th>Item</th><th>Description</th><th>Unit<br />Cost</th><th>Quantity</th><th>Subtotal</th></tr></thead>
        <tbody>
          {doc.lines.map((l, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{l.description || <span className="empty-line">—</span>}</td>
              <td>{money(l.unit, doc.currency)}</td>
              <td>{l.qty}{l.qtyUnit ? ` (${l.qtyUnit})` : ''}</td>
              <td className="sub">{money((Number(l.unit) || 0) * (Number(l.qty) || 0), doc.currency)}</td>
            </tr>
          ))}
          {doc.lines.length > 1 && <tr className="total"><td colSpan={4} className="lbl">Total</td><td>{money(total, doc.currency)}</td></tr>}
        </tbody>
      </table>

      <div className="inv-foot">
        <div>
          <div className="ask">For questions regarding this invoice</div>
          <div className="who">
            <div className="cap">Feel free to contact:</div>
            <div>{profile.name}</div>
            <div><a href={`mailto:${first}`}>{first}</a></div>
            <div>{profile.business}</div>
          </div>
          <div className="pay">
            {profile.wiseNote && <span className="inv-chip sm">{profile.wiseNote}</span>}
            {profile.wiseEmail && <span className="inv-chip sm">Wise email: {profile.wiseEmail}</span>}
          </div>
        </div>
        <div className="qr">
          <span className="inv-chip">Or pay using QR</span>
          <div className="box">
            {profile.qr ? <img src={profile.qr} alt="Wise QR code" /> : <div className="empty">your Wise QR goes here<br />(upload it in the form)</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
