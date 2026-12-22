// Shared building blocks used by every screen.
import { html, createContext, useContext, useState, useEffect } from '../vendor/preact-htm.js';
import { getState, subscribe, priceOf, avail, bill, setQty, toggle, rupee, plural } from './store.js';
import { BY_ID, photo } from './data.js';

/* ---------- navigation: each phone frame has its own router ---------- */
export const Nav = createContext({ path: '/', go() {} });
export const useNav = () => useContext(Nav);
export function Link({ to, children, ...rest }) {
  const nav = useNav();
  const click = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); nav.go(to); };
  return html`<a href=${'#' + to} onClick=${click} ...${rest}>${children}</a>`;
}

/* ---------- state and time hooks ---------- */
export function useStore() {
  const [, bump] = useState(0);
  useEffect(() => subscribe(() => bump((n) => n + 1)), []);
  return getState();
}
export function useNow(ms = 500) {
  const [now, set] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

/* ---------- icons ---------- */
const P = {
  back: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM16 16l4.5 4.5',
  user: 'M12 4.7a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zM4.5 20c1.3-3.6 4.2-5.2 7.5-5.2s6.2 1.6 7.5 5.2',
  pin: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  ticket: 'M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6zM14 7v2M14 11v2M14 15v2',
  lock: 'M7 10h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 10V7a4 4 0 0 1 8 0v3',
  phone: 'M6 3h3.5l1.5 5-2.2 1.6a12 12 0 0 0 5.6 5.6L16 13l5 1.5V18a3 3 0 0 1-3 3C10.3 21 3 13.7 3 6a3 3 0 0 1 3-3z',
  chat: 'M4 19l1.3-4A8 8 0 1 1 9 18.3z', check: 'M5 12.5l4.5 4.5L19 7.5',
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6', sort: 'M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3',
  upi: 'M7 4l-4 4 4 4M3 8h13M17 12l4 4-4 4M21 16H8', card: 'M3 7h18v11H3zM3 11h18M7 15h4',
  bank: 'M4 10l8-5 8 5M6 10v8M10 10v8M14 10v8M18 10v8M4 19h16',
  cash: 'M3 7h18v10H3zM6 10v4M18 10v4M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  scooter: 'M6 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM18 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.5 17h7L13 7h-2.5M13 7h3M3.5 12.5H9l1.5 4.5M3.5 12.5V10h4',
  store: 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2', doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  x: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z',
  help: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01',
  refresh: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5',
  chart: 'M4 20V10M10 20V4M16 20v-8M21 20H3', tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
  scan: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6', nav: 'M12 3l7 18-7-4-7 4z',
  wallet: 'M4 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4zM4 7V5h12v2M16 13h2', send: 'M3 20l18-8L3 4l2.5 6.5L14 12l-8.5 1.5z',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8', moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0',
};
export function I({ n, s = 20, w = 2, fill }) {
  return html`<svg class="icon" aria-hidden="true" width=${s} height=${s} viewBox="0 0 24 24" fill=${fill || 'none'} stroke=${fill ? 'none' : 'currentColor'} stroke-width=${w} stroke-linecap="round" stroke-linejoin="round"><path d=${P[n]} /></svg>`;
}
export const Bolt = ({ s = 16 }) => html`<svg class="icon" aria-hidden="true" width=${Math.round(s * 0.78)} height=${s} viewBox="0 0 14 18" style="fill:var(--leaf)"><path d="M8.5 0L0 10h5.5L4.5 18 14 7H8z" /></svg>`;

/* ---------- photos, product cards, cart bar ---------- */
export const Ph = ({ id, cls = '', style = '', label }) => html`<span class="ph ${cls}" role=${label ? 'img' : null} aria-label=${label || null} style="background-image:url(${photo(id)});${style}"></span>`;

export function AddControl({ id, s, lite }) {
  const a = avail(s, id), qty = s.cart[id] || 0, p = BY_ID[id];
  if (a.out) return html`<button class="btn ink" style="padding:0 10px;font-size:13px" aria-pressed=${!!s.notify[id]} onClick=${() => toggle('notify', id)}>${s.notify[id] ? 'Alert set' : 'Notify me'}</button>`;
  if (!qty) return html`<button class="add" aria-label=${'Add ' + p.name} onClick=${() => setQty(id, 1)}>Add</button>`;
  return html`<div class="stepper ${lite ? 'lite' : ''}">
    <button aria-label="Remove one" onClick=${() => setQty(id, qty - 1)}>−</button><span>${qty}</span>
    <button aria-label="Add one more" disabled=${qty >= a.max} onClick=${() => setQty(id, qty + 1)}>+</button>
  </div>`;
}

export function packLine(s, id) {
  const p = BY_ID[id], a = avail(s, id), qty = s.cart[id] || 0;
  if (qty && qty >= a.max) return a.capped && a.max === p.max ? 'Max ' + a.max + ' per order' : 'Last ' + a.max + ' in stock';
  return p.pack;
}

export function ProductCard({ id, s }) {
  const p = BY_ID[id], a = avail(s, id), price = priceOf(s, id), mrp = Math.max(p.mrp, price);
  const off = Math.round(((mrp - price) / mrp) * 100);
  const tag = a.out ? ['Sold out', 'grey'] : a.low ? ['Only ' + a.n + ' left', 'dark'] : off >= 15 ? [off + '% off', ''] : null;
  return html`<article class="pcard">
    <div class="tile">
      <${Link} to=${'/p/' + id} aria-label=${p.name}><${Ph} id=${id} style=${a.out ? 'opacity:.45' : ''} /><//>
      ${tag && html`<span class="tag ${tag[1]}">${tag[0]}</span>`}
      <div class="ctl"><${AddControl} id=${id} s=${s} /></div>
    </div>
    <h3><${Link} to=${'/p/' + id} style="color:inherit">${p.name}<//></h3>
    <p class="t12 mute">${packLine(s, id)}</p>
    <p class="price row base g6"><span class="t16 b8">${rupee(price)}</span>${mrp > price && html`<s class="t12">${rupee(mrp)}</s>`}</p>
  </article>`;
}

export function CartDock({ s }) {
  const b = bill(s);
  if (!b.count) return null;
  return html`<div class="dock"><${Link} to="/cart" class="cartbar">
    <span class="row none">${b.lines.slice(0, 2).map((l) => html`<${Ph} key=${l.id} id=${l.id} />`)}</span>
    <span class="col grow"><span class="t15 b8">${plural(b.count, 'item')} · ${rupee(b.itemTotal)}</span><span class="t12" style="opacity:.86">${b.free ? 'Free delivery unlocked' : rupee(b.gap) + ' more for free delivery'}</span></span>
    <span class="row g4 t15 b8 none">View cart<${I} n="right" s=${16} w=${2.6} /></span>
  <//></div>`;
}

export function TabBar({ on }) {
  const tabs = [['home', '/', 'Home', 'home'], ['cats', '/c/veg', 'Categories', 'grid'], ['orders', '/orders', 'Orders', 'receipt'], ['account', '/account', 'Account', 'user']];
  return html`<nav class="tabbar" aria-label="Main">${tabs.map(([id, to, label, icon]) => html`<${Link} key=${id} to=${to} class=${on === id ? 'on' : ''} aria-current=${on === id ? 'page' : null}><${I} n=${icon} s=${22} />${label}<//>`)}</nav>`;
}

export function TopBar({ title, back = '/', sub, right }) {
  return html`<header class="bar">
    <${Link} to=${back} class="ib" aria-label="Back"><${I} n="back" w=${2.4} /><//>
    <div class="grow"><h1 class="clip">${title}</h1>${sub && html`<p class="t13 mute clip">${sub}</p>`}</div>
    ${right}
  </header>`;
}

export const Stars = ({ value, onPick }) => html`<div class="row" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => html`<button key=${n} role="radio" aria-checked=${value === n} aria-label=${plural(n, 'star')} style="width:38px;height:44px;display:flex;align-items:center;justify-content:center" onClick=${() => onPick(n)}><svg class="icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill=${n <= value ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d=${P.star} /></svg></button>`)}</div>`;

/* ---------- the neighbourhood map, shared by tracking, the rider app and the admin board ---------- */
const PTS = [[64, 124], [64, 222], [196, 222], [196, 312], [318, 312], [318, 340]];
const SEG = PTS.slice(1).map((b, i) => Math.abs(b[0] - PTS[i][0]) + Math.abs(b[1] - PTS[i][1]));
const LEN = SEG.reduce((a, b) => a + b, 0);
export function routePoint(p) {
  let rem = Math.max(0, Math.min(1, p)) * LEN;
  for (let i = 0; i < SEG.length; i++) {
    if (rem <= SEG[i]) { const f = rem / SEG[i]; return [PTS[i][0] + (PTS[i + 1][0] - PTS[i][0]) * f, PTS[i][1] + (PTS[i + 1][1] - PTS[i][1]) * f]; }
    rem -= SEG[i];
  }
  return PTS[PTS.length - 1];
}
export function MapView({ riders = [], h = 400, route = 0 }) {
  const pc = (x, y) => `left:${(x / 390) * 100}%;top:${(y / h) * 100}%`;
  return html`<div class="map" style="aspect-ratio:390/${h}">
    <svg viewBox="0 0 390 ${h}" width="100%" height="100%" aria-hidden="true">
      <g style="fill:var(--map-block)">
        <rect x="212" y="76" width="44" height="38" rx="6" /><rect x="266" y="70" width="38" height="44" rx="6" /><rect x="336" y="82" width="44" height="32" rx="6" />
        <rect x="6" y="138" width="40" height="32" rx="6" /><rect x="6" y="178" width="40" height="34" rx="6" /><rect x="6" y="236" width="40" height="64" rx="6" />
        <rect x="86" y="140" width="38" height="30" rx="6" /><rect x="132" y="140" width="42" height="30" rx="6" /><rect x="86" y="178" width="56" height="28" rx="6" /><rect x="150" y="178" width="24" height="28" rx="6" />
        <rect x="336" y="140" width="44" height="30" rx="6" /><rect x="336" y="178" width="44" height="30" rx="6" /><rect x="336" y="238" width="44" height="58" rx="6" />
        <rect x="216" y="238" width="36" height="24" rx="6" /><rect x="260" y="238" width="38" height="24" rx="6" /><rect x="216" y="270" width="82" height="24" rx="6" />
        <rect x="84" y="328" width="44" height="44" rx="6" /><rect x="138" y="328" width="40" height="44" rx="6" /><rect x="346" y="328" width="38" height="44" rx="6" />
      </g>
      <rect x="212" y="136" width="90" height="76" rx="14" style="fill:var(--map-park)" />
      <g style="fill:var(--map-tree)"><circle cx="232" cy="158" r="9" /><circle cx="262" cy="186" r="11" /><circle cx="284" cy="156" r="8" /></g>
      <ellipse cx="130" cy="267" rx="38" ry="20" style="fill:var(--map-water)" />
      <g fill="none" style="stroke:var(--map-road)" stroke-linecap="round">
        <path d="M64 -10V${h + 10}M196 -10V${h + 10}M318 -10V${h + 10}M-10 124H400M-10 222H400M-10 312H400M-10 392H400" stroke-width="18" />
        <path d="M-10 40C100 56 240 16 400 62" stroke-width="12" />
      </g>
      <path d="M64 124V222H196V312H318V340" fill="none" style="stroke:var(--map-ghost)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 9" />
      <path d="M64 124V222H196V312H318V340" fill="none" style="stroke:var(--ink)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(route * LEN).toFixed(1)} ${LEN + 20}" />
      <circle cx="64" cy="124" r="6" style="fill:var(--ink)" />
    </svg>
    <img class="mk" src="assets/logo-mark.png" alt="Store" style="${pc(64, 84)};width:44px;height:44px;margin:-22px 0 0 -22px;padding:6px;object-fit:contain;background:var(--paper);border-radius:14px;box-shadow:0 2px 8px var(--shadow-s)" />
    <span class="lbl" style="${pc(94, 84)};margin-top:-11px;background:var(--inv);color:var(--on-inv)">Main store</span>
    <span class="mk" role="img" aria-label="Customer's home" style="${pc(318, 340)};width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;background:var(--inv);box-shadow:0 0 0 3px var(--paper);color:var(--on-inv)"><${I} n="home" s=${18} fill="currentColor" /></span>
    <span class="lbl" style="${pc(244, 340)};margin-top:-11px;background:var(--paper);box-shadow:0 1px 4px var(--shadow-s)">Home</span>
    ${riders.map((r, i) => { const [x, y] = routePoint(r); return html`<div key=${i} class="mk rider" role="img" aria-label="Rider" style=${pc(x, y)}><${I} n="scooter" s=${24} /></div>`; })}
  </div>`;
}
