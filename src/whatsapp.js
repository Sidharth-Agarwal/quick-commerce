// A simulated chat that mirrors the order updates a customer would get on WhatsApp.
// It is drawn in the brand's own look. In production the same messages are sent
// through the WhatsApp Business API as approved templates.
import { html, useState, useEffect, useRef } from '../vendor/preact-htm.js';
import { CFG, BY_ID } from './data.js';
import { rupee, plural, fmtTime, priceOf, bill, payName, unitCount, findOrder, latestOrder, chatSend, answerSwap, inText } from './store.js';
import { Link, useNow, I, Ph } from './ui.js';

const QUICK = ['Where is my order?', 'Reorder my regulars', "What's fresh today?", 'Talk to a person'];

function Bubble({ m, s }) {
  const time = html`<time>${fmtTime(m.t)}</time>`;
  if (m.from === 'me') return html`<div class="bub me"><span>${m.text}</span>${time}</div>`;
  const o = m.orderId ? findOrder(s, m.orderId) : null;

  if (m.k === 'order' && o) {
    return html`<div class="bub wide">
      <p class="t15 b8">Order #${o.id} confirmed</p>
      <p class="t14">Thank you, ${CFG.customer.name}. ${o.slot === 'now' ? 'It will reach you in about ' + CFG.eta + ' minutes.' : 'It will reach you ' + o.slot + '.'}</p>
      <div class="row g10">
        <span class="thumbs none">${(m.ids || []).map((id) => html`<${Ph} key=${id} id=${id} />`)}</span>
        <span class="t13 grow"><strong>${plural(m.count || unitCount(o), 'item')}, ${rupee(m.total || o.total)}</strong><span class="mute" style="display:block">${o.pay === 'cash' ? 'Cash on delivery' : 'Paid by ' + payName(o.pay)}</span></span>
      </div>
      <${Link} to=${'/track/' + o.id} class="btn sm">Track live<//>
      ${time}
    </div>`;
  }
  if (m.k === 'swap' && o && o.swap) {
    const sw = o.swap, was = BY_ID[sw.item], sub = BY_ID[sw.sub];
    const done = { accepted: 'You accepted the swap.', refunded: 'You chose a refund.', timeout: 'No reply in time, so we refunded the item.' }[sw.state];
    return html`<div class="bub wide">
      <p class="t15 b8">A quick question on order #${o.id}</p>
      <p class="t14">${was.name} just sold out. Shall we swap for ${inText(sw.sub)}, ${sub.pack} at ${rupee(Math.min(priceOf(s, sw.sub), was.price))}?</p>
      <div class="row g10">
        <span class="thumbs none"><${Ph} id=${sw.item} style="opacity:.45" /><${Ph} id=${sw.sub} /></span>
        <span class="t12 mute grow">${done || 'No reply in a few seconds and we refund the item and keep packing.'}</span>
      </div>
      ${!done && html`<div class="row g8">
        <button class="btn sm pri grow" onClick=${() => answerSwap(o.id, 'accepted')}>Accept swap</button>
        <button class="btn sm grow" onClick=${() => answerSwap(o.id, 'refunded')}>Refund instead</button>
      </div>`}
      ${time}
    </div>`;
  }
  if (m.k === 'out' && o) {
    return html`<div class="bub wide">
      <p class="t15 b8">Your order is on the way</p>
      <p class="t14">${CFG.rider.name} has picked up order #${o.id}. Share PIN <strong>${o.pin}</strong> only at your door.</p>
      <${Link} to=${'/track/' + o.id} class="btn sm">Track live<//>
      ${time}
    </div>`;
  }
  if (m.k === 'delivered' && o) {
    return html`<div class="bub wide">
      <p class="t15 b8">Delivered</p>
      <p class="t14">Order #${o.id} was handed over at ${fmtTime(o.at.delivered)}. Your GST invoice is ready.</p>
      <${Link} to=${'/invoice/' + o.id} class="btn sm"><${I} n="doc" s=${16} />View invoice<//>
      ${o.rating ? html`<p class="t12 mute">Thanks for rating this delivery.</p>` : html`<p class="t13 b6">How was it?</p>
        <div class="row g6">${['Great', 'Okay', 'Had a problem'].map((r) => html`<button key=${r} class="btn sm grow" style="padding:0 6px" onClick=${() => chatSend(r)}>${r}</button>`)}</div>`}
      ${time}
    </div>`;
  }
  if (m.k === 'basket') {
    const b = bill(s);
    return html`<div class="bub wide">
      <p class="t15 b8">Your regulars are in your cart</p>
      <div class="row g10">
        <span class="thumbs none">${b.lines.slice(0, 4).map((l) => html`<${Ph} key=${l.id} id=${l.id} />`)}</span>
        <span class="t13 grow"><strong>${b.count ? plural(b.count, 'item') + ', ' + rupee(b.itemTotal) : 'Your cart is empty now'}</strong><span class="mute" style="display:block">Change anything before you pay</span></span>
      </div>
      <${Link} to="/cart" class="btn sm">Review cart<//>
      ${time}
    </div>`;
  }
  const latest = latestOrder(s);
  return html`<div class="bub">
    <span class="t14">${m.text}</span>
    ${m.link === 'track' && latest && html`<${Link} to=${'/track/' + latest.id} class="btn sm">Track live<//>`}
    ${m.link === 'home' && html`<${Link} to="/" class="btn sm">Open the app<//>`}
    ${time}
  </div>`;
}

export function WhatsApp({ s }) {
  const now = useNow(300);
  const [text, setText] = useState('');
  const box = useRef(null);
  const all = [...s.chat].sort((a, b) => a.t - b.t);
  const shown = all.filter((m) => m.t <= now);
  const typing = shown.length < all.length;
  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight; }, [shown.length, typing]);
  const send = (value) => { const v = (value ?? text).trim(); if (!v) return; chatSend(v); setText(''); };
  return html`<div class="screen mist">
    <header class="bar">
      <${Link} to="/" class="ib" aria-label="Back to the app"><${I} n="back" w=${2.4} /><//>
      <img src="assets/logo-mark.png" alt="" style="flex:none;width:40px;height:40px;object-fit:contain;border:1px solid var(--line);border-radius:50%;padding:6px;background:var(--paper)" />
      <div class="grow" style="margin-left:6px"><h1 class="clip" style="font-size:16px;line-height:20px">${CFG.brand}</h1><p class="t12 mute clip">Order updates on WhatsApp</p></div>
      <span class="pill dark none">Simulated</span>
    </header>
    <div class="chat hs" ref=${box} role="log" aria-label="Messages">
      <p class="t12 mute mid none" style="align-self:center;max-width:290px;background:var(--paper);border-radius:10px;padding:6px 10px">A simulated chat for this demo. In the live product these messages go out through the WhatsApp Business API.</p>
      ${shown.map((m) => html`<${Bubble} key=${m.id} m=${m} s=${s} />`)}
      ${typing && html`<div class="bub" role="status" aria-label="Typing"><span class="typing"><i></i><i></i><i></i></span></div>`}
    </div>
    <div class="row g8 hs none" style="overflow-x:auto;padding:6px 12px">
      ${QUICK.map((q) => html`<button key=${q} class="chip" onClick=${() => send(q)}>${q}</button>`)}
    </div>
    <form class="row g8 none" style="padding:4px 12px 12px" onSubmit=${(e) => { e.preventDefault(); send(); }}>
      <label class="field grow" style="background:var(--paper);border:1px solid var(--line2)"><input type="text" aria-label="Message" placeholder="Type a message" autocomplete="off" value=${text} onInput=${(e) => setText(e.target.value)} /></label>
      <button type="submit" class="ib none" style="background:var(--inv);color:var(--on-inv)" aria-label="Send"><${I} n="send" s=${18} fill="currentColor" /></button>
    </form>
  </div>`;
}
