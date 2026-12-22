// App shell: the demo bar, the phone frames, routing and the live order engine.
import { html, render, useState, useEffect, useRef } from '../vendor/preact-htm.js';
import { CFG, BY_ID } from './data.js';
import { tick, resetDemo, plural, unitCount } from './store.js';
import { Nav, useNav, useStore, I } from './ui.js';
import { useTheme, setTheme } from './theme.js';
import { Home, Category, Product, Cart, Checkout, Track, Orders, Order, Invoice, Account, Favourites } from './customer.js';
import { WhatsApp } from './whatsapp.js';
import { StoreQueue, PickList, RiderHome, RiderEarnings } from './staff.js';
import { Admin } from './admin.js';

// Every open tab runs the engine. Its writes are deterministic, so tabs never disagree.
setInterval(() => tick(), 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

const readHash = () => { const h = location.hash.replace(/^#/, ''); return h.startsWith('/') ? h : '/'; };
function useHash() {
  const [path, set] = useState(readHash());
  useEffect(() => { const f = () => set(readHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return path;
}
function useMedia(query) {
  const [on, set] = useState(() => matchMedia(query).matches);
  useEffect(() => { const m = matchMedia(query), f = () => set(m.matches); m.addEventListener('change', f); f(); return () => m.removeEventListener('change', f); }, [query]);
  return on;
}
// Shrink the phone frames so they always fit the window.
function useScale(count, guide) {
  const calc = () => {
    const h = innerHeight - 44 - 32 - 30 - 20;
    const w = innerWidth - 32 - 20 - (count - 1) * 36 - (guide && innerWidth > 900 ? 336 : 0);
    return Math.max(0.42, Math.min(1, h / 844, w / (count * 390)));
  };
  const [k, set] = useState(calc);
  useEffect(() => { const f = () => set(calc()); addEventListener('resize', f); f(); return () => removeEventListener('resize', f); }, [count, guide]);
  return k;
}
const safe = (v) => { try { return decodeURIComponent(v); } catch (e) { return v; } };

function screenFor(path, s) {
  const [a, b, c] = path.split('/').filter(Boolean).map(safe);
  if (a === 'staff') {
    if (b === 'o') return html`<${PickList} s=${s} id=${c} />`;
    if (b === 'rider') return c === 'earnings' ? html`<${RiderEarnings} s=${s} />` : html`<${RiderHome} s=${s} />`;
    return html`<${StoreQueue} s=${s} />`;
  }
  if (a === 'c') return html`<${Category} s=${s} cat=${b} />`;
  if (a === 'p') return html`<${Product} s=${s} id=${b} />`;
  if (a === 'cart') return html`<${Cart} s=${s} />`;
  if (a === 'checkout') return html`<${Checkout} s=${s} />`;
  if (a === 'track') return html`<${Track} s=${s} id=${b} />`;
  if (a === 'orders') return html`<${Orders} s=${s} />`;
  if (a === 'order') return html`<${Order} s=${s} id=${b} />`;
  if (a === 'invoice') return html`<${Invoice} s=${s} id=${b} />`;
  if (a === 'account') return html`<${Account} s=${s} />`;
  if (a === 'favourites') return html`<${Favourites} s=${s} />`;
  if (a === 'whatsapp') return html`<${WhatsApp} s=${s} />`;
  return html`<${Home} s=${s} />`;
}

/* A short notice at the top of a phone when something changes elsewhere. */
function Toasts({ s, app }) {
  const nav = useNav();
  const prev = useRef(null), timer = useRef(0);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    const snap = { o: {}, back: {} };
    s.orders.forEach((o) => { snap.o[o.id] = o.stage + (o.swap && o.swap.state === 'asked' ? '?' : ''); });
    Object.keys(s.notify).forEach((id) => { snap.back[id] = s.stock[id][0] > 0; });
    const p = prev.current;
    prev.current = snap;
    if (!p) return;
    const roles = app === 'staff' ? ['store', 'rider'] : [app];
    const quiet = /^\/(track|whatsapp|checkout)/.test(nav.path);
    let t = null;
    s.orders.forEach((o) => {
      const was = p.o[o.id], is = snap.o[o.id];
      if (was === is) return;
      if (roles.includes('customer') && was && !quiet) {
        const to = '/track/' + o.id;
        if (is === 'picking?') t = { text: 'Your picker has a question about order #' + o.id, to, icon: 'chat' };
        else if (is === 'picking' && was === 'placed') t = { text: 'Order #' + o.id + ' is being packed', to, icon: 'box' };
        else if (is === 'out') t = { text: CFG.rider.name + ' is on the way with order #' + o.id, to, icon: 'scooter' };
        else if (is === 'delivered') t = { text: 'Order #' + o.id + ' is delivered. Enjoy!', to, icon: 'check' };
        else if (is === 'cancelled') t = { text: 'Order #' + o.id + ' was cancelled', to, icon: 'x' };
      }
      if (roles.includes('store')) {
        if (!was && is === 'placed') t = { text: 'New order #' + o.id + ', ' + plural(unitCount(o), 'item'), to: '/staff/o/' + o.id, icon: 'bell' };
        else if (was && is === 'cancelled') t = { text: 'Order #' + o.id + ' was cancelled. Return its items to the shelves.', to: '/staff/o/' + o.id, icon: 'x' };
      }
      if (roles.includes('rider') && is === 'packed' && s.riderOnline) t = { text: 'New delivery request from ' + CFG.store, to: '/staff/rider', icon: 'scooter' };
    });
    if (roles.includes('customer')) {
      Object.keys(snap.back).forEach((id) => {
        if (p.back[id] === false && snap.back[id]) t = { text: BY_ID[id].name + ' is back in stock', to: '/p/' + id, icon: 'bell' };
      });
    }
    if (!t) return;
    setToast(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4500);
  }, [s]);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!toast) return null;
  return html`<button class="toast" role="status" onClick=${() => { setToast(null); nav.go(toast.to); }}>
    <${I} n=${toast.icon} s=${18} /><span class="grow" style="text-align:left">${toast.text}</span><span class="b8 none">View</span>
  </button>`;
}

const SEEN = 'pnc-demo-welcome';
const wasSeen = () => { try { return !!localStorage.getItem(SEEN); } catch (e) { return true; } };
function Welcome({ onClose }) {
  const steps = ['Add a few things and open the cart.', 'Pay. No money is taken.', 'Watch your order get packed and arrive.'];
  return html`<div class="sheetbg" style="z-index:40" onClick=${(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div class="sheet" role="dialog" aria-label="About this demo">
      <div class="row g12">
        <img src="assets/logo-mark.png" alt="" style="flex:none;width:54px;height:46px;object-fit:contain" />
        <div><h2 class="sec">${CFG.brand} prototype</h2><p class="script" style="font-size:18px;line-height:22px">${CFG.tagline}</p></div>
      </div>
      <p class="t14">A working demo of the quick commerce app. Everything in it is sample data: nothing is charged and nothing is delivered.</p>
      <ol class="col g8" style="margin:0;padding:0;list-style:none">${steps.map((t, i) => html`<li key=${i} class="row g10 t14"><span class="row center none t12 b8" style="width:24px;height:24px;border-radius:50%;background:var(--mist)">${i + 1}</span>${t}</li>`)}</ol>
      <p class="t13 mute">The menu at the top opens the WhatsApp bot, the store and rider app and the admin panel.</p>
      <button class="btn big pri" onClick=${onClose}>Start the demo</button>
    </div>
  </div>`;
}

function Phone({ label, start, hash, k, app, overlay }) {
  const s = useStore();
  const [inner, setInner] = useState(start);
  const bound = hash != null;
  const path = bound ? hash : inner;
  const nav = { path, solo: bound, go: bound ? (to) => { location.hash = to; } : setInner };
  return html`<div class="devwrap">
    <span class="devlabel">${label}</span>
    <div class="devbox" style="width:${Math.round(390 * k)}px;height:${Math.round(844 * k)}px">
      <div class="device" style="transform:scale(${k})">
        <${Nav.Provider} value=${nav}>
          <${Toasts} s=${s} app=${app} />
          <div key=${path} style="height:100%">${screenFor(path, s)}</div>
          ${overlay}
        <//>
      </div>
    </div>
  </div>`;
}

const VIEWS = [['customer', '/', 'Customer app'], ['whatsapp', '/whatsapp', 'WhatsApp bot'], ['staff', '/staff', 'Store and rider'], ['admin', '/admin', 'Admin panel'], ['all', '/all', 'Side by side']];

function DemoBar({ view, wide }) {
  const [armed, setArmed] = useState(false);
  const th = useTheme(), other = th.now === 'dark' ? 'light' : 'dark';
  const timer = useRef(0);
  const list = VIEWS.filter((v) => wide || v[0] !== 'all');
  const reset = () => {
    clearTimeout(timer.current);
    if (!armed) { setArmed(true); timer.current = setTimeout(() => setArmed(false), 3500); return; }
    setArmed(false);
    resetDemo();
    location.hash = (VIEWS.find((v) => v[0] === view) || VIEWS[0])[1];
  };
  return html`<header class="demobar">
    <span class="badge"><span class="wideonly">Prototype</span><span class="narrowonly">Demo</span></span>
    <span class="note"><span class="wideonly">${CFG.brand} quick commerce · sample data, no real orders or payments</span><span class="narrowonly">No real orders or payments</span></span>
    <nav aria-label="Demo views">${list.map(([id, to, label]) => html`<a key=${id} href=${'#' + to} class=${view === id ? 'on' : ''} aria-current=${view === id ? 'page' : null}>${label}</a>`)}</nav>
    <select aria-label="Demo view" value=${view} onChange=${(e) => { location.hash = VIEWS.find((v) => v[0] === e.target.value)[1]; }}>
      ${list.map(([id, , label]) => html`<option key=${id} value=${id}>${label}</option>`)}
    </select>
    <button class="themebtn" aria-label=${'Switch to ' + other + ' theme'} title=${'Switch to ' + other + ' theme'} onClick=${() => setTheme(other)}><${I} n=${other === 'dark' ? 'moon' : 'sun'} s=${18} /></button>
    <button class="reset" onClick=${reset}>${armed ? 'Tap again to reset' : html`Reset<span class="wideonly"> demo</span>`}</button>
  </header>`;
}

const CUSTOMER_STEPS = [
  'Add Royal Gala apples, milk and a few other things from Home.',
  'Open the cart, apply the FIRSTBEST coupon and pay. No money is taken.',
  'Watch the order live. The picker will ask to swap the apples.',
  'Open WhatsApp bot to see the same updates arrive as messages.',
  'Open Admin panel to see stock, orders and sales change.',
];
const STAFF_STEPS = [
  'Switch off Autopilot in the store app.',
  'Place an order in the Customer app. Side by side shows all three phones at once.',
  'Store: start picking, scan each item, then mark the bag packed.',
  'Rider: accept the request and collect the bag with the handover code.',
  'Rider: reach the customer and finish with their delivery PIN.',
];
function Guide({ title, steps, foot }) {
  return html`<aside class="guide" aria-label="How to try this demo">
    <img class="logochip" src="assets/logo.png" alt=${CFG.brandFull} style="width:104px;height:104px;object-fit:contain;padding:2px" />
    <p class="script">${CFG.tagline}</p>
    <h2 class="t16 b8">${title}</h2>
    <ol>${steps.map((t, i) => html`<li key=${i}><span>${t}</span></li>`)}</ol>
    <p class="t12 mute">${foot}</p>
    <p class="t12 mute">Sample catalogue and prices. Fresh produce photos: Fruits-360 dataset, CC BY-SA 4.0. Packaged goods are illustrations with made-up brands.</p>
  </aside>`;
}

function App() {
  const path = useHash();
  const wide = useMedia('(min-width: 901px)');
  const seg = path.split('/')[1] || '';
  const view = seg === 'admin' ? 'admin' : seg === 'staff' ? 'staff' : seg === 'all' && wide ? 'all' : seg === 'whatsapp' ? 'whatsapp' : 'customer';
  const multi = wide && (view === 'all' || view === 'staff');
  const phones = view === 'all' ? [['Customer app', 'customer', '/'], ['Store app', 'store', '/staff'], ['Rider app', 'rider', '/staff/rider']] : [['Store app', 'store', '/staff'], ['Rider app', 'rider', '/staff/rider']];
  const guide = view !== 'all' && view !== 'admin';
  const k = useScale(multi ? phones.length : 1, guide);
  const [seen, setSeen] = useState(wasSeen);
  const closeWelcome = () => { setSeen(true); try { localStorage.setItem(SEEN, '1'); } catch (e) { /* private mode */ } };
  const welcome = !wide && view === 'customer' && !seen ? html`<${Welcome} onClose=${closeWelcome} />` : null;
  useEffect(() => { if (seg === 'all' && !wide) location.hash = '/'; }, [seg, wide]);
  return html`<${DemoBar} view=${view} wide=${wide} />
    ${view === 'admin' ? html`<${Admin} path=${path} />` : html`<div class="stage ${multi ? 'multi' : ''}">
      ${multi ? phones.map(([label, app, start]) => html`<${Phone} key=${view + app} label=${label} app=${app} start=${start} k=${k} />`)
        : html`<${Phone} key="solo" label=${view === 'staff' ? 'Store and rider app' : 'Customer app'} app=${view === 'staff' ? 'staff' : 'customer'} hash=${seg === 'all' ? '/' : path} k=${k} overlay=${welcome} />`}
      ${guide && (view === 'staff'
        ? html`<${Guide} title="Run an order by hand" steps=${STAFF_STEPS} foot="With Autopilot on, every order picks, packs and delivers itself in about a minute." />`
        : html`<${Guide} title="Try it in two minutes" steps=${CUSTOMER_STEPS} foot="The order runs on autopilot and finishes in about a minute. Open Store and rider to pick, pack and deliver it by hand." />`)}
    </div>`}`;
}

render(html`<${App} />`, document.getElementById('app'));
