// The admin panel: live orders, inventory, catalogue and pricing, coupons and sales.
import { html, useState } from '../vendor/preact-htm.js';
import { CFG, CATS, DEPTS, PRODUCTS, BY_ID, HISTORY, AISLES } from './data.js';
import {
  rupee, plural, fmtTime, fmtDay, priceOf, activeOrders, orderView, unitCount, payName, findOrder, inText, startOfDay,
  cancelOrder, toggleHidden, inward, writeOff, setPrice, saveCoupon, toggleCoupon, removeCoupon,
} from './store.js';
import { useStore, useNow, I, Ph, MapView } from './ui.js';

const PAGES = [['orders', 'Live orders', 'receipt'], ['inventory', 'Inventory', 'box'], ['catalogue', 'Catalogue and pricing', 'tag'], ['coupons', 'Coupons', 'ticket'], ['sales', 'Sales', 'chart']];
const clock = (ms) => { const sec = Math.max(0, Math.floor(ms / 1000)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
const Toggle = ({ on, onFlip, label }) => html`<button role="switch" aria-checked=${on} aria-label=${label} class="row center" style="width:56px;height:44px" onClick=${(e) => { e.stopPropagation(); onFlip(); }}><span class="switch ${on ? 'on' : ''}" aria-hidden="true"></span></button>`;
const Head = ({ title, sub, children }) => html`<div class="row between wrap g12"><div><h1>${title}</h1><p class="t14 mute">${sub}</p></div>${children}</div>`;

export function Admin({ path }) {
  const s = useStore();
  const seg = path.split('/')[2];
  const tab = PAGES.some((p) => p[0] === seg) ? seg : 'orders';
  const open = activeOrders(s).length;
  return html`<div class="admin">
    <aside class="side">
      <div class="brandline row g10"><img src="assets/logo-mark.png" alt="" style="width:44px;height:38px;object-fit:contain" /><div><p class="t15 b8">${CFG.brand}</p><p class="t12 mute">Admin panel</p></div></div>
      <nav aria-label="Admin sections">${PAGES.map(([id, label, icon]) => html`<a key=${id} href=${'#/admin/' + id} class=${tab === id ? 'on' : ''} aria-current=${tab === id ? 'page' : null}>
        <${I} n=${icon} s=${19} /><span class="grow">${label}</span>${id === 'orders' && open > 0 && html`<span class="pill dark">${open}</span>`}
      </a>`)}</nav>
      <div class="foot col g4" style="margin-top:auto"><p class="t13 b7">Store manager</p><p class="t12 mute">Demo sign-in. The live panel gives each person their own role and permissions.</p><p class="t12 mute">Fresh produce photos: Fruits-360 dataset, CC BY-SA 4.0. Packaged goods are illustrations with made-up brands.</p></div>
    </aside>
    <main class="amain" key=${tab}>
      ${tab === 'inventory' ? html`<${Inventory} s=${s} />` : tab === 'catalogue' ? html`<${Catalogue} s=${s} />` : tab === 'coupons' ? html`<${Coupons} s=${s} />` : tab === 'sales' ? html`<${Sales} s=${s} />` : html`<${OrdersPage} s=${s} />`}
    </main>
  </div>`;
}

/* ---------- Live orders ---------- */
const LANES = [
  ['New', (o) => o.stage === 'placed' || o.stage === 'scheduled'],
  ['Picking', (o) => o.stage === 'picking'],
  ['Packed', (o) => o.stage === 'packed' || o.stage === 'assigned'],
  ['On the way', (o) => o.stage === 'out'],
  ['Closed', (o) => o.stage === 'delivered' || o.stage === 'cancelled'],
];
function stageLine(o, now) {
  const st = o.stage;
  if (st === 'scheduled') return 'Scheduled, ' + o.slot;
  if (st === 'placed') return 'Waiting for the store';
  if (st === 'picking') return o.swap && o.swap.state === 'asked' ? 'Asking the customer about a swap' : o.items.filter((it) => it.picked).length + ' of ' + o.items.length + ' picked';
  if (st === 'packed') return 'Waiting for a rider';
  if (st === 'assigned') return CFG.rider.name + ' is collecting';
  if (st === 'out') return CFG.rider.name + ', ' + orderView(o, now).eta + ' min away';
  const t = st === 'delivered' ? o.at.delivered : o.at.cancelled, day = fmtDay(t);
  return (st === 'delivered' ? 'Delivered ' : 'Cancelled ') + (day === 'Today' ? '' : day.toLowerCase() + ', ') + fmtTime(t);
}

function OrdersPage({ s }) {
  const now = useNow(1000);
  const [sel, setSel] = useState(null), [armed, setArmed] = useState(null);
  const today = startOfDay(now), active = activeOrders(s);
  const o = findOrder(s, sel) || active[active.length - 1] || s.orders[0] || null;
  const placedToday = s.orders.filter((x) => x.placedAt >= today);
  const refunded = placedToday.reduce((n, x) => n + x.refund + (x.stage === 'cancelled' && x.pay !== 'cash' ? x.total : 0), 0);
  const v = o ? orderView(o, now) : null;
  const canCancel = o && !['out', 'delivered', 'cancelled'].includes(o.stage);
  const steps = o ? [['Placed', o.at.placed], ['Picking started', o.at.picking], ['Packed', o.at.packed], ['Rider assigned', o.at.assigned], ['Picked up', o.at.out], ['Delivered', o.at.delivered], ['Cancelled', o.at.cancelled]].filter((x) => x[1]) : [];
  const issues = o ? s.issues.filter((x) => x.id === o.id) : [];
  return html`
    <${Head} title="Live orders" sub=${CFG.store + ' · every order as it moves from shelf to door'}><span class="row g8 t13 b7"><span class="live" aria-hidden="true"></span>Live</span><//>
    <div class="kpis">
      <div class="kpi"><span class="t13 mute">Open orders</span><b>${active.length}</b><span class="t12 mute">${active.length ? 'In the store or on the road' : 'All caught up'}</span></div>
      <div class="kpi"><span class="t13 mute">Delivered today</span><b>${s.orders.filter((x) => x.stage === 'delivered' && x.at.delivered >= today).length}</b><span class="t12 mute">From this demo</span></div>
      <div class="kpi"><span class="t13 mute">Refunds and adjustments</span><b>${rupee(refunded)}</b><span class="t12 mute">Sold-out items, cancellations</span></div>
      <div class="kpi"><span class="t13 mute">Issues reported</span><b>${s.issues.length}</b><span class="t12 mute">${s.issues.length ? 'Waiting for a reply' : 'Nothing waiting'}</span></div>
    </div>
    <div class="split">
      <div class="main col g16">
      <div class="board" role="list" aria-label="Orders by stage">
        ${LANES.map(([label, test]) => { const list = s.orders.filter(test).slice(0, 6); return html`<section key=${label} class="lane" role="listitem">
          <h2 class="t13 b7 mute">${label} (${list.length})</h2>
          ${list.map((x) => html`<button key=${x.id} class="ocard ${o && o.id === x.id ? 'sel' : ''}" aria-pressed=${!!o && o.id === x.id} onClick=${() => { setSel(x.id); setArmed(null); }}>
            <span class="t14 b8 nowrap">#${x.id}</span>
            <span class="row between wrap g4 t12 mute"><span class="nowrap">${plural(unitCount(x), 'item')} · ${rupee(x.total)}</span>${orderView(x, now).active && x.stage !== 'scheduled' && html`<span class="num">${clock(now - x.placedAt)}</span>`}</span>
            <span class="t12 b6">${stageLine(x, now)}</span>
          </button>`)}
          ${!list.length && html`<p class="t12 mute">Nothing here</p>`}
        </section>`; })}
      </div>
      <section class="panel col g8" aria-label="Store activity">
        <div><h2 class="t16 b8">Store activity</h2><p class="t13 mute">Sales, stock and price changes as they happen</p></div>
        <ol class="col" style="margin:0;padding:0;list-style:none">${s.log.slice(0, 6).map((l, i) => html`<li key=${l.t + ':' + i} class="row top between g12" style="padding:8px 0;border-top:1px solid var(--line)">
          <span><span class="t14 b7" style="display:block">${l.what}</span><span class="t12 mute" style="display:block">${l.why}</span></span><span class="t12 mute nowrap num">${fmtDay(l.t) === 'Today' ? '' : fmtDay(l.t) + ', '}${fmtTime(l.t)}</span>
        </li>`)}</ol>
      </section>
      </div>
      ${o && html`<section class="aside panel col g12" aria-label="Order details">
        <div class="row between g8"><h2 class="t18 b8">Order #${o.id}</h2><span class="pill ${v.cancelled ? 'warn' : v.delivered ? '' : 'ok'}">${v.label}</span></div>
        <p class="t13 mute">${CFG.customer.name} · ${CFG.customer.line} · placed ${fmtDay(o.placedAt)}, ${fmtTime(o.placedAt)}</p>
        ${v.active && !v.scheduled && html`<div style="border-radius:12px;overflow:hidden"><${MapView} h=${400} route=${v.p} riders=${o.stage === 'assigned' || o.stage === 'out' ? [v.p] : []} /></div>`}
        <table class="tbl num">
          <thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead>
          <tbody>${o.items.map((it) => html`<tr key=${it.was || it.id} style=${it.missing ? 'opacity:.55' : ''}>
            <td style="padding:7px 12px">${BY_ID[it.id].name}${it.missing ? html`<br /><span class="t12 brick b6">Sold out, refunded</span>` : it.was ? html`<br /><span class="t12 mute">In place of ${inText(it.was)}</span>` : it.picked ? html`<br /><span class="t12 mute">Picked</span>` : null}</td>
            <td class="r">${it.qty}</td><td class="r b6">${rupee(it.qty * it.price)}</td>
          </tr>`)}</tbody>
        </table>
        <div class="col g4 bill num">
          <p><span class="mute">${o.tip ? 'Delivery, handling and tip' : 'Delivery and handling'}</span><span>${rupee(o.delivery + o.handling + o.small + o.tip)}</span></p>
          ${o.couponOff > 0 && html`<p><span class="mute">Coupon ${o.couponCode}</span><span>−${rupee(o.couponOff)}</span></p>`}
          ${o.refund > 0 && html`<p><span class="mute">Refunded</span><span>−${rupee(o.refund)}</span></p>`}
          <p class="b8"><span>${o.pay === 'cash' ? 'Cash on delivery' : 'Paid by ' + payName(o.pay)}</span><span>${rupee(o.total)}</span></p>
        </div>
        <ol class="col g6" style="margin:0;padding:0;list-style:none">${steps.map(([label, t]) => html`<li key=${label} class="row between g12 t13"><span class="row g8"><span aria-hidden="true" style="width:8px;height:8px;border-radius:50%;background:var(--ink)"></span>${label}</span><span class="mute num">${fmtTime(t)}</span></li>`)}</ol>
        ${o.notes.length > 0 && html`<div class="row g6 wrap">${o.notes.map((n) => html`<span key=${n} class="pill">${n}</span>`)}</div>`}
        ${issues.map((x) => html`<p key=${x.t} class="pill warn" style="white-space:normal">Customer reported: ${x.reason.toLowerCase()}, ${fmtTime(x.t)}</p>`)}
        ${canCancel ? html`<button class="btn ${armed === o.id ? 'dark' : ''}" style=${armed === o.id ? '' : 'color:var(--brick-d)'} onClick=${() => { if (armed === o.id) { cancelOrder(o.id, 'admin'); setArmed(null); } else setArmed(o.id); }}>${armed === o.id ? 'Confirm: cancel and refund ' + rupee(o.pay === 'cash' ? 0 : o.total) : 'Cancel and refund'}</button>`
          : html`<p class="t12 mute">${v.cancelled ? 'This order is cancelled and its stock is back on the shelves.' : v.delivered ? (o.rating ? 'Rated ' + o.rating + ' out of 5 by the customer.' : 'Delivered. Not rated yet.') : 'An order can be cancelled until the rider leaves the store.'}</p>`}
      </section>`}
    </div>`;
}

/* ---------- Inventory ---------- */

function Inventory({ s }) {
  const [st, setSt] = useState(0), [filter, setFilter] = useState('all'), [q, setQ] = useState(''), [sel, setSel] = useState('apple'), [view, setView] = useState('table');
  const state = (p) => { const n = s.stock[p.id][st]; return n <= 0 ? 'out' : n <= p.re ? 'low' : 'ok'; };
  const soon = (p) => p.exp != null && p.exp <= 2;
  const count = (f) => PRODUCTS.filter((p) => (f === 'soon' ? soon(p) : state(p) === f)).length;
  const term = q.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => (filter === 'all' || (filter === 'soon' ? soon(p) : state(p) === filter)) && (!term || (p.name + ' ' + p.kw + ' ' + p.shelf).toLowerCase().includes(term)));
  const p = BY_ID[sel], pn = s.stock[sel][st], ps = state(p);
  const tiles = [['all', 'All products', PRODUCTS.length, 'Across ' + DEPTS.length + ' departments'], ['low', 'Below reorder level', count('low'), 'Order these today'], ['out', 'Out of stock', count('out'), 'Hidden from buying'], ['soon', 'Expiring in 2 days', count('soon'), 'Sell first or mark down']];
  const badge = (x) => { const k = state(x); return k === 'out' ? html`<span class="pill solid">Out of stock</span>` : k === 'low' ? html`<span class="pill warn">Reorder</span>` : html`<span class="pill">Healthy</span>`; };
  return html`
    <${Head} title="Inventory" sub="Live stock in three stores. The customer app in this demo shops from Main store.">
      <div class="seg" role="radiogroup" aria-label="Store">${CFG.stores.map((name, i) => html`<button key=${name} role="radio" aria-checked=${st === i} class=${st === i ? 'on' : ''} onClick=${() => setSt(i)}>${name}</button>`)}</div>
    <//>
    <div class="kpis">${tiles.map(([id, label, n, sub]) => html`<button key=${id} class="kpi ${filter === id ? 'on' : ''}" aria-pressed=${filter === id} onClick=${() => setFilter(id)}><span class="t13 mute">${label}</span><b>${n}</b><span class="t12 mute">${sub}</span></button>`)}</div>
    <div class="split">
      <div class="main col g12">
        <div class="row g10 wrap">
          <label class="field grow" style="background:var(--paper);border:1px solid var(--line);min-width:200px"><${I} n="search" s=${18} /><input type="search" aria-label="Search products" placeholder="Search by name, Hindi name or shelf" value=${q} onInput=${(e) => setQ(e.target.value)} /></label>
          <div class="seg" role="radiogroup" aria-label="View">${[['table', 'Table'], ['map', 'Shelf map']].map(([id, label]) => html`<button key=${id} role="radio" aria-checked=${view === id} class=${view === id ? 'on' : ''} onClick=${() => setView(id)}>${label}</button>`)}</div>
        </div>
        ${view === 'table' && html`<div class="panel" style="padding:4px 4px 6px;overflow-x:auto">
          <table class="tbl num">
            <thead><tr><th>Product</th>${CFG.stores.map((name, i) => html`<th key=${name} class="r" style=${i === st ? 'color:var(--ink);font-weight:800' : ''}>${name}</th>`)}<th>Status</th><th>Expiry</th><th>On sale</th></tr></thead>
            <tbody>${list.map((x) => { const k = state(x), hidden = !!s.hidden[x.id]; return html`<tr key=${x.id} class=${sel === x.id ? 'hl' : ''} onClick=${() => setSel(x.id)} style="cursor:pointer">
              <td><button class="row g10" style="text-align:left;min-height:52px" aria-pressed=${sel === x.id} onClick=${() => setSel(x.id)}>
                <${Ph} id=${x.id} cls="none" style="width:40px;height:40px;border:1px solid var(--line);border-radius:10px;${hidden ? 'opacity:.4' : ''}" />
                <span><span class="t14 b7 nowrap" style="display:block">${x.name}</span><span class="t12 mute nowrap" style="display:block">${x.pack} · shelf ${x.shelf}</span></span>
              </button></td>
              ${CFG.stores.map((name, i) => { const n = s.stock[x.id][i]; return html`<td key=${name} class="r ${i === st ? 'b8' : 'mute'}">${n}${i === st && html`<div class="gauge ${k !== 'ok' ? 'low' : ''}" style="margin-top:4px"><i style="width:${Math.min(100, Math.round((n / (x.re * 3)) * 100))}%"></i></div>`}</td>`; })}
              <td>${badge(x)}</td>
              <td class="nowrap ${soon(x) ? 'brick b7' : 'mute'}">${x.exp == null ? 'Long life' : plural(x.exp, 'day')}</td>
              <td><${Toggle} on=${!hidden} onFlip=${() => toggleHidden(x.id)} label=${x.name + ' on sale'} /></td>
            </tr>`; })}</tbody>
          </table>
          ${!list.length && html`<p class="t14 mute" style="padding:18px 12px">No products match. Clear the search or pick another filter.</p>`}
        </div>`}
        ${view === 'map' && html`<div class="panel col g16">
          <p class="t13 mute">Each tile is a shelf bay in ${CFG.stores[st]} store. A solid red edge means below reorder level, a dashed edge means empty.</p>
          ${Object.keys(AISLES).map((a) => html`<div key=${a} class="col g8">
            <h2 class="t14 b8">Aisle ${a} · ${AISLES[a]}</h2>
            <div class="bays">${PRODUCTS.filter((x) => x.shelf[0] === a).map((x) => { const k = state(x); return html`<button key=${x.id} class="col g4" style="align-items:center" aria-pressed=${sel === x.id} aria-label=${x.name + ', shelf ' + x.shelf + ', ' + s.stock[x.id][st] + ' in stock'} onClick=${() => setSel(x.id)}>
              <span class="bay ${k === 'ok' ? '' : k} ${sel === x.id ? 'sel' : ''}" style="background-image:url(assets/photos/${x.id}.jpg)"></span>
              <span class="t12 b7 num">${x.shelf} · ${s.stock[x.id][st]}</span>
            </button>`; })}</div>
          </div>`)}
        </div>`}
      </div>
      <div class="aside col g16">
        <section class="panel col g12" aria-label="Selected product">
          <div class="row g12">
            <${Ph} id=${p.id} cls="none" style="width:64px;height:64px;border:1px solid var(--line);border-radius:14px" />
            <div class="grow"><h2 class="t18 b8">${p.name}</h2><p class="t13 mute">${p.pack} · shelf ${p.shelf} · ${rupee(priceOf(s, p.id))}</p></div>
          </div>
          <div class="row g8">${CFG.stores.map((name, i) => html`<div key=${name} class="grow" style="border:${i === st ? '2px solid var(--ink)' : '1px solid var(--line)'};border-radius:12px;padding:${i === st ? '7px 9px' : '8px 10px'}"><p class="t12 mute">${name}</p><p class="t18 b8">${s.stock[p.id][i]}</p></div>`)}</div>
          <p class="t13">${ps === 'out' ? html`<strong class="brick">Out of stock in ${CFG.stores[st]} store.</strong> Customers see Sold out with a Notify me button.` : ps === 'low' ? html`<strong class="brick">Below the reorder level of ${p.re}.</strong> Suggested order: one case of ${p.cs}.` : 'Above the reorder level of ' + p.re + '. A case holds ' + p.cs + '.'}</p>
          <div class="row g8">
            <button class="btn pri grow" onClick=${() => inward(p.id, st, p.cs)}>Receive a case, +${p.cs}</button>
            <button class="btn none" disabled=${pn <= 0} onClick=${() => writeOff(p.id, st, 1)}>Write off 1</button>
          </div>
          <button class="btn" onClick=${() => toggleHidden(p.id)}>${s.hidden[p.id] ? 'Put back on sale in the app' : 'Hide from the app'}</button>
          <p class="t12 mute">Stock changes apply to ${CFG.stores[st]} store and are written to the log below.</p>
        </section>
        <section class="panel col g8" aria-label="Stock movements">
          <h2 class="t16 b8">Stock movements</h2>
          <ol class="col" style="margin:0;padding:0;list-style:none">${s.log.slice(0, 8).map((l, i) => html`<li key=${l.t + ':' + i} class="row top between g12" style="padding:8px 0;${i ? 'border-top:1px solid var(--line)' : ''}">
            <span><span class="t14 b7" style="display:block">${l.what}</span><span class="t12 mute" style="display:block">${l.why}</span></span><span class="t12 mute nowrap num">${fmtTime(l.t)}</span>
          </li>`)}</ol>
        </section>
      </div>
    </div>`;
}

/* ---------- Catalogue and pricing ---------- */
function PriceCell({ s, p }) {
  const cur = priceOf(s, p.id);
  const [val, setVal] = useState(String(cur)), [err, setErr] = useState('');
  const commit = () => {
    const v = Math.round(Number(val));
    if (!v || v < 1) { setErr('Enter a price in rupees'); return; }
    if (v > p.mrp) { setErr('Cannot be above the MRP of ' + rupee(p.mrp)); return; }
    setErr('');
    if (v !== cur) setPrice(p.id, v);
  };
  return html`<div class="col g4" style="align-items:flex-end">
    <div class="row g6"><span class="mute">₹</span>
      <input class="input right b7" style="width:78px" inputmode="numeric" autocomplete="off" aria-label=${'Selling price of ' + p.name} aria-invalid=${!!err} value=${val}
        onInput=${(e) => { setVal(e.target.value.replace(/[^\d]/g, '').slice(0, 5)); setErr(''); }} onBlur=${commit} onKeyDown=${(e) => { if (e.key === 'Enter') e.target.blur(); }} />
    </div>
    ${err ? html`<span class="t12 brick b6" role="alert">${err}</span>` : cur !== p.price ? html`<button class="t12 b7" style="color:var(--leaf);min-height:24px" onClick=${() => setPrice(p.id, p.price)}>Was ${rupee(p.price)}. Undo</button>` : null}
  </div>`;
}

function Catalogue({ s }) {
  const [cat, setCat] = useState('all'), [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => (cat === 'all' || p.cats.includes(cat)) && (!term || (p.name + ' ' + p.kw).toLowerCase().includes(term)));
  const live = PRODUCTS.filter((p) => !s.hidden[p.id]).length;
  return html`
    <${Head} title="Catalogue and pricing" sub=${live + ' of ' + PRODUCTS.length + ' products are on sale. A price change shows in the customer app at once.'}>
      <label class="field" style="background:var(--paper);border:1px solid var(--line);width:280px;max-width:100%"><${I} n="search" s=${18} /><input type="search" aria-label="Search the catalogue" placeholder="Search the catalogue" value=${q} onInput=${(e) => setQ(e.target.value)} /></label>
    <//>
    <div class="row g8 hs" style="overflow-x:auto;flex:none" role="radiogroup" aria-label="Category">
      ${[{ id: 'all', label: 'All categories' }, ...CATS].map((c) => html`<button key=${c.id} role="radio" aria-checked=${cat === c.id} class="chip ${cat === c.id ? 'on' : ''}" onClick=${() => setCat(c.id)}>${c.label}</button>`)}
    </div>
    <div class="panel" style="padding:4px 4px 6px;overflow-x:auto">
      <table class="tbl num">
        <thead><tr><th>Product</th><th>Category</th><th class="r">MRP</th><th class="r">Selling price</th><th class="r">Discount</th><th class="r">Main stock</th><th>Visible in app</th></tr></thead>
        <tbody>${list.map((p) => { const price = priceOf(s, p.id), hidden = !!s.hidden[p.id]; return html`<tr key=${p.id}>
          <td><div class="row g10" style="min-height:56px">
            <${Ph} id=${p.id} cls="none" style="width:44px;height:44px;border:1px solid var(--line);border-radius:10px;${hidden ? 'opacity:.4' : ''}" />
            <span><span class="t14 b7 nowrap" style="display:block">${p.name}</span><span class="t12 mute nowrap" style="display:block">${p.pack}${hidden ? ' · hidden' : ''}</span></span>
          </div></td>
          <td class="mute nowrap">${(CATS.find((c) => c.id === p.cats[0]) || {}).label}</td>
          <td class="r mute">${rupee(p.mrp)}</td>
          <td class="r"><${PriceCell} key=${p.id + ':' + price} s=${s} p=${p} /></td>
          <td class="r b7">${Math.round(((p.mrp - price) / p.mrp) * 100)}%</td>
          <td class="r">${s.stock[p.id][0]}</td>
          <td><${Toggle} on=${!hidden} onFlip=${() => toggleHidden(p.id)} label=${p.name + ' visible in the app'} /></td>
        </tr>`; })}</tbody>
      </table>
      ${!list.length && html`<p class="t14 mute" style="padding:18px 12px">No products match. Clear the search or pick another category.</p>`}
    </div>
    <p class="t12 mute">Prices are checked against the MRP, so nothing can be sold above it. HSN codes and GST rates are added per product before launch.</p>`;
}

/* ---------- Coupons ---------- */
function Coupons({ s }) {
  const [code, setCode] = useState(''), [off, setOff] = useState(''), [min, setMin] = useState('');
  const ok = code.length >= 3 && Number(off) >= 1;
  const num = (set) => (e) => set(e.target.value.replace(/[^\d]/g, '').slice(0, 4));
  const add = (e) => { e.preventDefault(); if (!ok) return; saveCoupon({ code, off, min }); setCode(''); setOff(''); setMin(''); };
  return html`
    <${Head} title="Coupons" sub="Create an offer here and it appears in the customer's cart. The cart shows the first two live coupons." />
    <div class="split">
      <div class="main panel" style="padding:4px 4px 6px;overflow-x:auto">
        <table class="tbl num">
          <thead><tr><th>Code</th><th class="r">Discount</th><th class="r">Minimum order</th><th>Live</th><th></th></tr></thead>
          <tbody>${s.coupons.map((c) => html`<tr key=${c.code}>
            <td><div class="row g10" style="min-height:52px"><span class="brick none"><${I} n="ticket" s=${20} /></span><span class="t14 b8">${c.code}</span></div></td>
            <td class="r b7">${rupee(c.off)} off</td>
            <td class="r">${c.min ? rupee(c.min) : 'None'}</td>
            <td><${Toggle} on=${c.on} onFlip=${() => toggleCoupon(c.code)} label=${c.code + ' live'} /></td>
            <td class="r"><button class="btn sm" onClick=${() => removeCoupon(c.code)}>Remove</button></td>
          </tr>`)}</tbody>
        </table>
        ${!s.coupons.length && html`<p class="t14 mute" style="padding:18px 12px">No coupons yet. Create the first one with the form.</p>`}
      </div>
      <form class="aside panel col g12" onSubmit=${add} aria-label="Create a coupon">
        <h2 class="t16 b8">Create a coupon</h2>
        <label class="col g4 t13 b6">Code<input class="input" autocomplete="off" placeholder="WINTER40" value=${code} onInput=${(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))} /></label>
        <div class="row g10 top">
          <label class="col g4 t13 b6 grow">Amount off, ₹<input class="input" inputmode="numeric" autocomplete="off" placeholder="40" value=${off} onInput=${num(setOff)} /></label>
          <label class="col g4 t13 b6 grow">Minimum order, ₹<input class="input" inputmode="numeric" autocomplete="off" placeholder="299" value=${min} onInput=${num(setMin)} /></label>
        </div>
        <p class="t13 mute">${ok ? 'Customers will see: ' + code + ', ' + rupee(Number(off)) + ' off' + (Number(min) ? ' on orders of ' + rupee(Number(min)) + ' or more.' : ' on any order.') : 'Use 3 to 12 letters or numbers for the code, then set the amount.'}</p>
        <button type="submit" class="btn pri" disabled=${!ok}>Create coupon</button>
      </form>
    </div>`;
}

/* ---------- Sales ---------- */
// One series per chart, so every mark wears the same validated colour and no legend is needed.
function scale(max) {
  if (max <= 0) return { step: 1, top: 4 };
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  for (const p of [pow / 10, pow, pow * 10]) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = m * p;
      if (Number.isInteger(step) && Math.ceil(max / step) <= 5) return { step, top: Math.ceil(max / step) * step };
    }
  }
  return { step: max, top: max };
}

function ChartCard({ title, sub, head, rows, wide, children }) {
  const [table, setTable] = useState(false);
  return html`<figure class="panel col g8" style="margin:0;min-width:0;${wide ? 'grid-column:1/-1' : ''}">
    <figcaption class="row between top g12">
      <div><h2 class="t16 b8">${title}</h2><p class="t13 mute">${sub}</p></div>
      <button class="btn sm none" aria-pressed=${table} onClick=${() => setTable(!table)}>${table ? 'Show chart' : 'Show table'}</button>
    </figcaption>
    ${table ? html`<div style="max-height:264px;overflow:auto"><table class="tbl num">
      <thead><tr>${head.map((h, i) => html`<th key=${h} class=${i ? 'r' : ''} style="position:sticky;top:0">${h}</th>`)}</tr></thead>
      <tbody>${rows.map((r) => html`<tr key=${r[0]}>${r.map((c, i) => html`<td key=${i} class=${i ? 'r' : ''} style="padding:7px 12px">${c}</td>`)}</tr>`)}</tbody>
    </table></div>` : children}
  </figure>`;
}

function Columns({ data, fmt, axis, lab = fmt, every = 1, marks = [] }) {
  const [hot, setHot] = useState(-1);
  const { step, top } = scale(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  const pct = (v) => (v / top) * 100;
  return html`<div class="cols">
    <div class="plot" onPointerLeave=${() => setHot(-1)}>
      ${ticks.map((v) => html`<div key=${v} class="grid ${v ? '' : 'base'}" style="bottom:${pct(v)}%"><span>${axis(v)}</span></div>`)}
      <div class="slots">${data.map((d, i) => html`<button key=${d.label} class="slot ${hot === i ? 'hot' : ''}" aria-label=${d.label + ': ' + fmt(d.value)} onPointerEnter=${() => setHot(i)} onFocus=${() => setHot(i)} onBlur=${() => setHot(-1)}>
        ${d.value > 0 && html`<span class="colbar" style="height:${pct(d.value)}%"></span>`}
        ${marks.includes(i) && hot !== i && d.value > 0 && html`<span class="vlab" style="bottom:calc(${pct(d.value)}% + 4px)">${lab(d.value)}</span>`}
      </button>`)}</div>
      ${hot >= 0 && html`<div class="tip" style="left:${((hot + 0.5) / data.length) * 100}%;bottom:min(calc(${pct(data[hot].value)}% + 10px), calc(100% - 30px))"><strong>${fmt(data[hot].value)}</strong><span>${data[hot].label}</span></div>`}
    </div>
    <div class="xaxis" aria-hidden="true">${data.map((d, i) => html`<span key=${d.label}>${i % every === 0 ? d.short : ''}</span>`)}</div>
  </div>`;
}

function Ranked({ data, fmt }) {
  const [hot, setHot] = useState(-1);
  const max = Math.max(1, ...data.map((d) => d.value));
  return html`<div class="hbars" onPointerLeave=${() => setHot(-1)}>
    ${data.map((d, i) => html`<button key=${d.label} class="hrow ${hot === i ? 'hot' : ''}" aria-label=${d.label + ': ' + fmt(d.value) + ', ' + d.note} onPointerEnter=${() => setHot(i)} onFocus=${() => setHot(i)} onBlur=${() => setHot(-1)}>
      <span class="hname clip">${d.label}</span>
      <span class="htrack">
        <span class="hbar" style="width:calc((100% - 64px) * ${(d.value / max).toFixed(4)})"></span><span class="hval">${fmt(d.value)}</span>
        ${hot === i && html`<span class="tip" style="left:calc((100% - 64px) * ${(d.value / max / 2).toFixed(4)});bottom:calc(50% + 12px)"><strong>${d.note}</strong><span>${d.label}</span></span>`}
      </span>
    </button>`)}
    ${!data.length && html`<p class="t14 mute" style="padding:12px 0">No sales yet today. Place an order in the customer app.</p>`}
  </div>`;
}

const hourLabel = (h) => (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
const compact = (v) => (v >= 1000 ? '₹' + v / 1000 + 'K' : '₹' + v);

function Sales({ s }) {
  const now = useNow(5000);
  const d = new Date(now), hourNow = d.getHours(), start = startOfDay(now);
  const live = s.orders.filter((o) => o.placedAt >= start && o.stage !== 'cancelled');
  const hours = Array.from({ length: 24 }, (_, h) => {
    const i = h - HISTORY.firstHour, full = i >= 0 && i < HISTORY.byHour.length ? HISTORY.byHour[i] : 0;
    const sample = h < hourNow ? full : h === hourNow ? Math.floor((full * d.getMinutes()) / 60) : 0;
    return { label: hourLabel(h), short: hourLabel(h), value: sample + live.filter((o) => new Date(o.placedAt).getHours() === h).length, sample };
  });
  const sampleOrders = hours.reduce((n, x) => n + x.sample, 0), orders = sampleOrders + live.length;
  const liveRevenue = live.reduce((n, o) => n + o.total, 0), revenue = sampleOrders * HISTORY.orderValue + liveRevenue;
  const share = sampleOrders / HISTORY.byHour.reduce((a, b) => a + b, 0);
  const units = {};
  Object.keys(HISTORY.units).forEach((id) => { units[id] = Math.round(HISTORY.units[id] * share); });
  live.forEach((o) => o.items.forEach((it) => { if (!it.missing) units[it.id] = (units[it.id] || 0) + it.qty; }));
  const top = Object.keys(units).filter((id) => units[id] > 0).sort((a, b) => units[b] - units[a]).slice(0, 7)
    .map((id) => ({ label: BY_ID[id].name, value: units[id], note: rupee(units[id] * priceOf(s, id)) + ' in sales' }));
  const days = HISTORY.days.map(([n, rev], i) => {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (HISTORY.days.length - i));
    return { label: day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }), short: day.toLocaleDateString('en-IN', { weekday: 'short' }), value: rev, orders: n };
  }).concat([{ label: 'Today so far', short: 'Today', value: revenue, orders }]);
  const peak = hours.reduce((best, x, i) => (x.value > hours[best].value ? i : best), 0);
  const bestDay = days.reduce((best, x, i) => (x.value > days[best].value ? i : best), 0);
  return html`
    <${Head} title="Sales" sub=${CFG.store + ' · today, ' + d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}><span class="pill" style="background:var(--paper);border:1px solid var(--line)">Sample history plus the orders placed in this demo</span><//>
    <div class="kpis">
      <div class="kpi"><span class="t13 mute">Orders today</span><b>${orders.toLocaleString('en-IN')}</b><span class="t12 mute">${plural(live.length, 'order')} from this demo</span></div>
      <div class="kpi"><span class="t13 mute">Revenue today</span><b>${rupee(revenue)}</b><span class="t12 mute">${rupee(liveRevenue)} from this demo</span></div>
      <div class="kpi"><span class="t13 mute">Average order value</span><b>${orders ? rupee(revenue / orders) : rupee(0)}</b><span class="t12 mute">Revenue divided by orders</span></div>
      <div class="kpi"><span class="t13 mute">Busiest hour so far</span><b>${hours[peak].value ? hourLabel(peak) : 'None yet'}</b><span class="t12 mute">${hours[peak].value ? plural(hours[peak].value, 'order') : 'Orders will show here'}</span></div>
    </div>
    <div class="charts">
      <${ChartCard} wide title="Orders by hour" sub="Today, midnight to now. Each new order in the demo lands in the current hour." head=${['Hour', 'Orders']} rows=${hours.filter((x, h) => h <= hourNow).map((x) => [x.label, x.value])}>
        <${Columns} data=${hours} every=${3} marks=${peak === hourNow ? [peak] : [peak, hourNow]} fmt=${(v) => plural(v, 'order')} lab=${(v) => v} axis=${(v) => v} />
      <//>
      <${ChartCard} title="Revenue by day" sub="The last six days and today so far" head=${['Day', 'Revenue', 'Orders']} rows=${days.map((x) => [x.label, rupee(x.value), x.orders])}>
        <${Columns} data=${days} marks=${bestDay === days.length - 1 ? [bestDay] : [bestDay, days.length - 1]} fmt=${rupee} axis=${compact} />
      <//>
      <${ChartCard} title="Top products today" sub="Units sold, largest first" head=${['Product', 'Units', 'Sales']} rows=${top.map((x) => [x.label, x.value, x.note.replace(' in sales', '')])}>
        <${Ranked} data=${top} fmt=${(v) => v} />
      <//>
    </div>`;
}
