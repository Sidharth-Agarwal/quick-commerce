// The store and rider app: the order queue and pick list for store staff,
// and deliveries and earnings for the rider. One sign-in, two roles.
import { html, useState } from '../vendor/preact-htm.js';
import { CFG, BY_ID, D } from './data.js';
import {
  rupee, plural, fmtTime, unitCount, findOrder, activeOrders, orderView, update, inText, startOfDay,
  setAuto, setPaused, setRiderOnline, startPicking, pickItem, missItem, swapTimeout, markPacked, startNow,
  riderAccept, riderDecline, riderAtStore, riderPickup, riderReached, riderDeliver,
} from './store.js';
import { Link, useNav, useNow, I, Ph, MapView, TopBar } from './ui.js';

const clock = (ms) => { const sec = Math.max(0, Math.floor(ms / 1000)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
const shelfKey = (id) => { const sh = BY_ID[id].shelf; return sh.charCodeAt(0) * 100 + Number(sh.slice(1)); };

const Switch = ({ on, onFlip, label, sub }) => html`<button role="switch" aria-checked=${on} onClick=${onFlip} class="row between g12" style="width:100%;min-height:56px;text-align:left">
  <span class="grow"><span class="t14 b7" style="display:block">${label}</span><span class="t12 mute" style="display:block">${sub}</span></span>
  <span class="switch ${on ? 'on' : ''}" aria-hidden="true"></span>
</button>`;

const Code = ({ value, label }) => html`<p class="pin none" aria-label=${label + ' ' + value.split('').join(' ')}>${value.split('').map((c, i) => html`<span key=${i}>${c}</span>`)}</p>`;

function StaffTabs({ on }) {
  const nav = useNav();
  const tabs = nav.solo
    ? [['store', '/staff', 'Store', 'store'], ['rider', '/staff/rider', 'Rider', 'scooter'], ['earn', '/staff/rider/earnings', 'Earnings', 'wallet']]
    : on === 'store' ? [] : [['rider', '/staff/rider', 'Deliveries', 'scooter'], ['earn', '/staff/rider/earnings', 'Earnings', 'wallet']];
  if (!tabs.length) return null;
  return html`<nav class="tabbar" aria-label="Sections">${tabs.map(([id, to, label, icon]) => html`<${Link} key=${id} to=${to} class=${on === id ? 'on' : ''} aria-current=${on === id ? 'page' : null}><${I} n=${icon} s=${22} />${label}<//>`)}</nav>`;
}

/* ---------- Store: the order queue ---------- */
const GROUPS = [['placed', 'New'], ['picking', 'Picking'], ['packed', 'Packed, waiting for a rider'], ['assigned', 'Rider collecting'], ['out', 'Out for delivery'], ['scheduled', 'Scheduled for later']];

export function StoreQueue({ s }) {
  const now = useNow(1000), nav = useNav();
  const open = [...activeOrders(s)].reverse();
  const today = startOfDay();
  const done = s.orders.filter((o) => o.stage === 'delivered' && o.at.delivered >= today).length;
  const card = (o) => {
    const st = o.stage, picked = o.items.filter((it) => it.picked).length, asked = o.swap && o.swap.state === 'asked';
    return html`<section key=${o.id} class="card col g10 none">
      <div class="row g10">
        <span class="thumbs none">${o.items.filter((it) => !it.missing).slice(0, 3).map((it) => html`<${Ph} key=${it.id} id=${it.id} />`)}</span>
        <div class="grow"><p class="t15 b8">#${o.id}</p><p class="t12 mute">${plural(unitCount(o), 'item')} · ${rupee(o.total)} · ${o.pay === 'cash' ? 'cash on delivery' : 'paid online'}</p></div>
        <span class="pill num none" aria-label="Time since the order was placed">${st === 'scheduled' ? fmtTime(o.placedAt) : clock(now - o.placedAt)}</span>
      </div>
      ${st === 'placed' && html`<button class="btn pri" onClick=${() => { startPicking(o.id); nav.go('/staff/o/' + o.id); }}>Start picking</button>`}
      ${st === 'picking' && html`<div class="row g10">
        <p class="grow t13">${asked ? html`<span class="pill warn">Waiting for the customer's reply</span>` : html`<strong>${picked} of ${o.items.length}</strong> picked`}</p>
        <${Link} to=${'/staff/o/' + o.id} class="btn out none">Open pick list<//>
      </div>`}
      ${(st === 'packed' || st === 'assigned') && html`<div class="row between g10">
        <div><p class="t13 b7">Handover code</p><p class="t12 mute">${st === 'assigned' ? CFG.rider.name + ' is coming to collect' : s.riderOnline ? 'Finding a rider' : 'No rider is online'}</p></div>
        <${Code} value=${o.code} label="Handover code" />
      </div>`}
      ${st === 'out' && html`<p class="t13">With ${CFG.rider.name}, about ${plural(orderView(o, now).eta, 'minute')} from the customer.</p>`}
      ${st === 'scheduled' && html`<div class="row g10"><p class="grow t13">Deliver ${o.slot}</p><button class="btn none" onClick=${() => startNow(o.id)}>Start now</button></div>`}
    </section>`;
  };
  return html`<div class="screen mist">
    <header class="bar" style="padding-left:16px">
      <div class="grow"><h1 class="clip">${CFG.store}</h1><p class="t13 mute">Store app · ${plural(open.length, 'open order')} · ${done} delivered today</p></div>
      <span class="pill ${s.paused ? 'warn' : 'ok'} none">${s.paused ? 'Paused' : 'Open'}</span>
    </header>
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      <section class="card none" style="padding:2px 14px">
        <${Switch} on=${!s.paused} onFlip=${() => setPaused(!s.paused)} label="Accepting orders" sub=${s.paused ? 'Customers see a short pause notice' : 'Pause when the store gets too busy'} />
        <div class="rule"></div>
        <${Switch} on=${s.auto} onFlip=${() => setAuto(!s.auto)} label="Autopilot" sub=${s.auto ? 'Orders pick, pack and deliver themselves' : 'You pick, pack and deliver by hand'} />
      </section>
      ${!open.length && html`<section class="card col g6 none" style="align-items:center;text-align:center;padding:28px 20px">
        <${I} n="box" s=${28} /><p class="t16 b7">No open orders</p><p class="t14 mute">New orders show up here the moment a customer pays.</p>
      </section>`}
      ${GROUPS.map(([stage, label]) => { const list = open.filter((o) => o.stage === stage); return list.length ? html`<h2 key=${stage} class="t13 b7 mute none" style="margin:6px 4px 0">${label} (${list.length})</h2>${list.map(card)}` : null; })}
    </main>
    <${StaffTabs} on="store" />
  </div>`;
}

/* ---------- Store: the pick list for one order ---------- */
export function PickList({ s, id }) {
  const now = useNow(500);
  const o = findOrder(s, id);
  if (!o) return html`<div class="screen mist"><${TopBar} title="Order" back="/staff" /><p class="t14 mute" style="margin:24px 16px">This order is not in the queue any more.</p></div>`;
  const st = o.stage, sw = o.swap && o.swap.state === 'asked' ? o.swap : null;
  const items = [...o.items].sort((a, b) => shelfKey(a.id) - shelfKey(b.id));
  const left = o.items.filter((it) => !it.picked && !it.missing).length;
  const wait = sw ? Math.max(0, Math.ceil((D.swapWait - (now - Math.max(sw.askedAt, s.autoSince || 0))) / 1000)) : 0;
  const row = (it) => {
    const p = BY_ID[it.id], asking = sw && sw.item === it.id;
    return html`<div key=${it.was || it.id} class="row g10" style="padding:10px 0;border-top:1px solid var(--line);${it.missing ? 'opacity:.55' : ''}">
      <${Ph} id=${it.id} cls="none" style="width:56px;height:56px;border:1px solid var(--line);border-radius:12px" />
      <div class="grow col g4" style="align-items:flex-start">
        <p class="t15 b7">${p.name}</p>
        <p class="t12 mute">${p.pack} × ${it.qty}${it.was ? ', in place of ' + inText(it.was) : ''}</p>
        <span class="pill">Shelf ${p.shelf}</span>
      </div>
      <div class="col g6 none" style="width:112px;align-items:stretch">
        ${it.missing ? html`<span class="pill warn" style="justify-content:center">Left out</span>`
          : asking ? html`<span class="pill warn" style="justify-content:center;white-space:normal;text-align:center">Asked the customer</span>`
          : it.picked ? html`<button class="btn sm" aria-pressed="true" disabled=${st !== 'picking'} onClick=${() => pickItem(o.id, it.id)}><${I} n="check" s=${16} w=${3} />Picked</button>`
          : st === 'picking' ? html`<button class="btn sm dark" onClick=${() => pickItem(o.id, it.id)}><${I} n="scan" s=${16} />Scan</button>
              <button class="btn sm" onClick=${() => missItem(o.id, it.id)}>Can't find</button>`
          : html`<span class="pill" style="justify-content:center">To pick</span>`}
      </div>
    </div>`;
  };
  return html`<div class="screen mist">
    <${TopBar} title=${'Pick order #' + o.id} back="/staff" sub=${plural(unitCount(o), 'item') + ' · ' + (o.pay === 'cash' ? 'cash on delivery' : 'paid online')} right=${html`<span class="pill num none">${st === 'delivered' || st === 'cancelled' ? fmtTime(o.placedAt) : clock(now - o.placedAt)}</span>`} />
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      ${s.auto && st === 'picking' && html`<p class="banner none" style="margin:0"><${I} n="refresh" s=${18} /><span class="t13">Autopilot is picking this order. Switch it off on the store screen to pick by hand.</span></p>`}
      <section class="card none" style="padding:2px 14px 4px">
        <p class="t13 mute" style="padding:10px 0">Sorted by shelf, so you walk the store once.</p>
        ${items.map(row)}
      </section>
      ${o.notes.length > 0 && html`<section class="card col g6 none"><h2 class="t14 b7">Customer's delivery notes</h2><div class="row g6 wrap">${o.notes.map((n) => html`<span key=${n} class="pill">${n}</span>`)}</div></section>`}
    </main>
    <footer class="dock col g8" style="padding:12px 16px 16px">
      ${st === 'scheduled' && html`<p class="t14 mid">Scheduled for ${o.slot}. Picking starts just before the slot.</p>`}
      ${st === 'placed' && html`<button class="btn big pri" onClick=${() => startPicking(o.id)}>Start picking</button>`}
      ${st === 'picking' && sw && html`<div class="row g10">
        <p class="grow t13">Waiting for the customer to answer about the ${inText(sw.item)}${s.auto ? '. Refunds by itself in ' + wait + ' s.' : '.'}</p>
        <button class="btn sm none" onClick=${() => swapTimeout(o.id)}>No reply, refund</button>
      </div>`}
      ${st === 'picking' && html`<button class="btn big pri" disabled=${left > 0 || !!sw} onClick=${() => markPacked(o.id)}>${left > 0 ? plural(left, 'item') + ' left to pick' : 'Seal the bag and mark packed'}</button>`}
      ${(st === 'packed' || st === 'assigned') && html`<div class="row between g12">
        <div><p class="t16 b8">Bag sealed</p><p class="t13 mute">${st === 'assigned' ? CFG.rider.name + ' will show this handover code' : 'Hand over only to the rider with this code'}</p></div>
        <${Code} value=${o.code} label="Handover code" />
      </div>`}
      ${st === 'out' && html`<p class="t14 mid">Handed to ${CFG.rider.name} at ${fmtTime(o.at.out)}.</p>`}
      ${st === 'delivered' && html`<p class="t14 mid">Delivered at ${fmtTime(o.at.delivered)}.</p>`}
      ${st === 'cancelled' && html`<p class="t14 mid brick b7">Cancelled. Return these items to their shelves.</p>`}
    </footer>
  </div>`;
}

/* ---------- Rider: deliveries ---------- */
export function RiderHome({ s }) {
  const now = useNow(500);
  const [code, setCode] = useState(''), [pin, setPin] = useState(''), [err, setErr] = useState(''), [note, setNote] = useState('');
  const r = CFG.rider;
  const queue = [...s.orders].reverse();
  const mine = queue.find((o) => o.stage === 'assigned' || o.stage === 'out');
  const packed = queue.filter((o) => o.stage === 'packed');
  const offer = !mine && s.riderOnline ? packed.find((o) => !(o.declinedAt && now - o.declinedAt < 8000)) : null;
  const passed = !mine && !offer && s.riderOnline && packed.length > 0;
  const v = mine ? orderView(mine, now) : null;
  const trips = r.seedTrips + s.trips.length, earned = r.seedEarned + s.trips.reduce((n, t) => n + t.pay + t.tip, 0);
  const digits = (set) => (e) => { set(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr(''); };
  const pickup = (e) => { e.preventDefault(); if (riderPickup(mine.id, code)) { setCode(''); setErr(''); } else setErr('That code does not match this order. Check the bag label.'); };
  const handover = (e) => { e.preventDefault(); if (riderDeliver(mine.id, pin)) { setPin(''); setErr(''); setNote(''); } else setErr('That PIN does not match. Ask the customer to read it again.'); };
  const summary = html`<div class="row g10">
    <div class="card line grow"><p class="t12 mute">Trips today</p><p class="t22 b8">${trips}</p></div>
    <div class="card line grow"><p class="t12 mute">Earned today</p><p class="t22 b8">${rupee(earned)}</p></div>
  </div>`;
  return html`<div class="screen">
    <header class="bar" style="padding-left:14px;gap:10px">
      <span class="row center none t14 b8" style="width:40px;height:40px;border-radius:50%;background:var(--mist)">${r.initials}</span>
      <div class="grow"><h1 class="clip">${r.name}</h1><p class="t13 mute">Rider app · ${s.riderOnline ? 'online' : 'offline'}</p></div>
      <button role="switch" aria-checked=${s.riderOnline} aria-label="Online" class="row center none" style="width:56px;height:44px" onClick=${() => setRiderOnline(!s.riderOnline)}><span class="switch ${s.riderOnline ? 'on' : ''}" aria-hidden="true"></span></button>
    </header>
    <main class="scroll hs">
      <div class="none" style="overflow:hidden"><div style="margin-top:-12%"><${MapView} h=${400} route=${v ? v.p : 0} riders=${mine ? [v.p] : []} /></div></div>
      <section class="col g12 grow" style="margin-top:-28px;position:relative;background:var(--paper);border-radius:24px 24px 0 0;padding:18px 16px 18px;box-shadow:0 -6px 20px var(--shadow-s)">
        ${!s.riderOnline && !mine && html`
          <div><h2 class="sec">You are offline</h2><p class="t14 mute">Go online to get delivery requests from ${CFG.store}.</p></div>
          <button class="btn big pri" onClick=${() => setRiderOnline(true)}>Go online</button>
          ${summary}`}
        ${s.riderOnline && !mine && !offer && html`
          <div><h2 class="sec">${passed ? 'Request passed on' : 'Waiting for orders'}</h2><p class="t14 mute">${passed ? 'We are offering it to the next rider. It comes back to you if nobody takes it.' : 'Stay close to ' + CFG.store + '. New requests appear here.'}</p></div>
          ${summary}`}
        ${offer && html`
          <div><span class="pill dark">New delivery request</span>
            <h2 class="t22 b8" style="margin-top:8px">${rupee(r.payPerTrip + offer.tip)} for this trip</h2>
            <p class="t13 mute">${rupee(r.payPerTrip)} trip pay${offer.tip ? ' and ' + rupee(offer.tip) + ' tip from the customer' : ''}</p></div>
          <div class="row g8"><button class="btn big pri grow" onClick=${() => riderAccept(offer.id)}>Accept</button><button class="btn big none" onClick=${() => riderDecline(offer.id)}>Decline</button></div>
          ${s.auto && html`<p class="t12 mute mid">Autopilot accepts for you in a moment.</p>`}
          <dl class="card line" style="padding:2px 14px">
            <div class="kv"><dt>Pick up</dt><dd>${CFG.store}, 300 m away</dd></div>
            <div class="kv"><dt>Drop</dt><dd>${CFG.customer.short}, 1.4 km</dd></div>
            <div class="kv"><dt>Order</dt><dd>#${offer.id}, ${plural(unitCount(offer), 'item')}</dd></div>
            <div class="kv"><dt>Payment</dt><dd>${offer.pay === 'cash' ? 'Collect ' + rupee(offer.total) + ' in cash' : 'Paid online'}</dd></div>
          </dl>`}
        ${mine && mine.stage === 'assigned' && html`
          <div><p class="t13 mute">Step 1 of 2: collect the order</p><h2 class="sec">Go to ${CFG.store}</h2><p class="t14">Order #${mine.id}, ${plural(unitCount(mine), 'item')} in one sealed bag.</p></div>
          ${!mine.atStore ? html`<button class="btn big pri" onClick=${() => riderAtStore(mine.id)}>I am at the store</button>` : html`<form class="col g10" onSubmit=${pickup}>
            <label class="col g6 t13 b7">Handover code from the store<input class="input" style="height:52px;font-size:22px;font-weight:800;letter-spacing:.3em" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="0000" value=${code} onInput=${digits(setCode)} /></label>
            ${err && html`<p class="pill warn" role="alert" style="white-space:normal">${err}</p>`}
            <button type="submit" class="btn big pri" disabled=${code.length < 4}>Confirm pickup</button>
            <p class="t12 mute">Demo hint: the store app shows code ${mine.code} on this packed order.</p>
          </form>`}`}
        ${mine && mine.stage === 'out' && html`
          <div><p class="t13 mute">Step 2 of 2: deliver</p><h2 class="sec">${mine.reached ? 'Hand over the bag' : 'Deliver to ' + CFG.customer.name}</h2><p class="t14">${CFG.customer.line}</p></div>
          <div class="row g6 wrap">
            <span class="pill ${mine.pay === 'cash' ? 'warn' : 'ok'}">${mine.pay === 'cash' ? 'Collect ' + rupee(mine.total) + ' in cash' : 'Paid online, nothing to collect'}</span>
            ${mine.notes.map((n) => html`<span key=${n} class="pill">${n}</span>`)}
          </div>
          ${!mine.reached ? html`<button class="btn big pri" onClick=${() => riderReached(mine.id)}>I have reached the customer</button>` : html`<form class="col g10" onSubmit=${handover}>
            <label class="col g6 t13 b7">Customer's delivery PIN<input class="input" style="height:52px;font-size:22px;font-weight:800;letter-spacing:.3em" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="0000" value=${pin} onInput=${digits(setPin)} /></label>
            ${err && html`<p class="pill warn" role="alert" style="white-space:normal">${err}</p>`}
            <button type="submit" class="btn big pri" disabled=${pin.length < 4}>Complete delivery</button>
            <p class="t12 mute">Demo hint: the customer's tracking screen shows PIN ${mine.pin}.</p>
          </form>`}
          <div class="row g8">
            <button class="btn grow" onClick=${() => setNote('In the live app this calls the customer through a masked number.')}><${I} n="phone" s=${17} />Call customer</button>
            <button class="btn grow" onClick=${() => setNote('In the live app this opens turn-by-turn directions in your maps app.')}><${I} n="nav" s=${17} />Navigate</button>
          </div>
          ${note && html`<p class="t12 mute" role="status">${note}</p>`}`}
      </section>
    </main>
    <${StaffTabs} on="rider" />
  </div>`;
}

/* ---------- Rider: earnings ---------- */
export function RiderEarnings({ s }) {
  const r = CFG.rider;
  const trips = r.seedTrips + s.trips.length, earned = r.seedEarned + s.trips.reduce((n, t) => n + t.pay + t.tip, 0);
  const left = Math.max(0, r.bonusAt - trips);
  return html`<div class="screen mist">
    <header class="bar" style="padding-left:16px"><div class="grow"><h1>Earnings</h1><p class="t13 mute">${r.name} · today</p></div></header>
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      <section class="card row g16 none">
        <div class="grow"><p class="t13 mute">Earned today</p><p class="b8" style="font-size:34px;line-height:40px;letter-spacing:-.02em">${rupee(earned + (left ? 0 : r.bonus))}</p></div>
        <div class="right"><p class="t13 mute">Trips</p><p class="t22 b8">${trips}</p></div>
      </section>
      <section class="card col g8 none">
        <div class="row between g12"><h2 class="t15 b8">Daily bonus</h2><span class="pill ${left ? '' : 'ok'}">${left ? rupee(r.bonus) + ' at ' + r.bonusAt + ' trips' : rupee(r.bonus) + ' unlocked'}</span></div>
        <div role="img" aria-label=${trips + ' of ' + r.bonusAt + ' trips'} style="height:8px;border-radius:4px;background:var(--leaf-t)"><div style="height:8px;border-radius:4px;background:var(--leaf);width:${Math.min(100, Math.round((trips / r.bonusAt) * 100))}%"></div></div>
        <p class="t13 mute">${left ? plural(left, 'more trip') + ' today to earn the bonus.' : 'Added to today\'s earnings.'}</p>
      </section>
      <section class="card row between g12 none">
        <div><h2 class="t15 b8">Cash in hand</h2><p class="t13 mute">${s.riderCash ? 'Deposit it at the store counter before you log off' : 'Nothing to deposit'}</p></div>
        <div class="col g6 none" style="align-items:flex-end"><p class="t18 b8">${rupee(s.riderCash)}</p>${s.riderCash > 0 && html`<button class="btn sm" onClick=${() => update((d) => { d.riderCash = 0; })}>Mark deposited</button>`}</div>
      </section>
      <section class="card none" style="padding:6px 14px">
        ${s.trips.map((t) => html`<div key=${t.id + t.t} class="row between g12" style="min-height:52px;border-bottom:1px solid var(--line)">
          <div><p class="t14 b7">Order #${t.id}</p><p class="t12 mute">${fmtTime(t.t)}${t.cash ? ' · collected ' + rupee(t.cash) + ' cash' : ''}</p></div>
          <p class="t14 b7 none">${rupee(t.pay)}${t.tip ? ' + ' + rupee(t.tip) + ' tip' : ''}</p>
        </div>`)}
        <div class="row between g12" style="min-height:52px"><div><p class="t14 b7">Earlier today</p><p class="t12 mute">${plural(r.seedTrips, 'trip')}, sample data</p></div><p class="t14 b7 none">${rupee(r.seedEarned)}</p></div>
      </section>
    </main>
    <${StaffTabs} on="earn" />
  </div>`;
}
