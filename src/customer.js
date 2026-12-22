// The customer app: browse, cart, checkout, live tracking, orders and account.
import { html, useState, useRef, useLayoutEffect } from '../vendor/preact-htm.js';
import { CFG, CATS, DEPTS, BY_ID, BEST, TOP, REGULARS, photo, catsOf, deptOf } from './data.js';
import {
  rupee, plural, fmtTime, fmtDay, priceOf, visible, avail, bill, payName, unitCount, findOrder, latestOrder, activeOrders, orderView,
  setQty, toggle, setCoupon, setTip, placeOrder, startNow, cancelOrder, rateOrder, reorder, answerSwap, reportIssue, resetDemo, inText,
} from './store.js';
import { Link, useNav, useNow, I, Bolt, Ph, AddControl, ProductCard, CartDock, TabBar, TopBar, Stars, MapView, packLine } from './ui.js';
import { useTheme, setTheme } from './theme.js';

const near = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, miss = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++miss > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return true;
};
const match = (p, term) => {
  const hay = (p.name + ' ' + p.kw).toLowerCase(), words = hay.split(' ');
  if (words.some((w) => w.startsWith(term))) return true;
  return term.length >= 4 && (hay.includes(term) || words.some((w) => near(w.slice(0, term.length + 1), term)));
};
const Empty = ({ title, text, to, cta }) => html`<div class="col g10" style="margin:24px 16px;padding:28px 20px;border:1px solid var(--line);border-radius:16px;align-items:center;text-align:center;background:var(--paper)">
  <p class="t16 b7">${title}</p>${text && html`<p class="t14 mute">${text}</p>`}${to && html`<${Link} to=${to} class="btn pri">${cta}<//>`}
</div>`;

/* ---------- Home ---------- */
const ALL = { id: 'all', label: 'All' };
let lastDept = 'all';   // the tab the shopper was on, so coming back from a category lands on it again
export function Home({ s }) {
  const [q, setQ] = useState(''), [dept, pick] = useState(lastDept);
  const body = useRef(null);
  const setDept = (d, tab) => {
    lastDept = d; pick(d);
    if (body.current) body.current.scrollTop = 0;
    if (tab && tab.scrollIntoView) tab.scrollIntoView({ inline: 'center', block: 'nearest' });
  };
  const now = useNow(1000);
  const term = q.trim().toLowerCase();
  const shown = visible(s);
  const results = term ? shown.filter((p) => match(p, term)) : [];
  const live = activeOrders(s)[0];
  const done = s.orders.find((o) => o.stage === 'delivered');
  const again = (done ? done.items.map((it) => it.was || it.id) : REGULARS).filter((id) => !s.hidden[id]);
  const all = dept === 'all', d = DEPTS.find((x) => x.id === dept) || DEPTS[0];
  const tiles = (list) => html`<div class="cats">${list.map((c) => html`<${Link} key=${c.id} to=${'/c/' + c.id}><${Ph} id=${'cat_' + c.id} /><span>${c.label}</span><//>`)}</div>`;
  const rail = (ids) => html`<div class="rail hs">${ids.filter((id) => !s.hidden[id]).map((id) => html`<${ProductCard} key=${id} id=${id} s=${s} />`)}</div>`;
  return html`<div class="screen">
    <header class="col g10" style="flex:none;padding:10px 16px 8px">
      <div class="row g10">
        <img src="assets/logo-mark.png" alt=${CFG.brandFull} style="flex:none;width:44px;height:36px;object-fit:contain" />
        <div class="grow col">
          <span class="row g6 b8" style="font-size:19px;line-height:24px;letter-spacing:-.01em"><${Bolt} />${CFG.eta} minutes</span>
          <span class="t13 mute clip">${CFG.customer.address} · ${CFG.customer.short}</span>
        </div>
        <${Link} to="/account" class="ib ring" aria-label="Your account"><${I} n="user" /><//>
      </div>
      <label class="field"><${I} n="search" s=${18} w=${2.2} /><input type="search" aria-label="Search products" placeholder="Search milk, atta or biscuits" value=${q} onInput=${(e) => setQ(e.target.value)} /></label>
    </header>
    <nav class="tabs hs" aria-label="Departments">${[ALL, ...DEPTS].map((x) => html`<button key=${x.id} class=${dept === x.id && !term ? 'on' : ''} aria-pressed=${dept === x.id && !term} data-dept=${x.id} onClick=${(e) => { setDept(x.id, e.currentTarget); setQ(''); }}>${x.label}</button>`)}</nav>
    <main class="scroll hs" ref=${body} style="gap:12px;padding:10px 0 16px">
      ${s.paused && html`<p class="banner warn t13 b6">${CFG.store} has paused new orders for a few minutes. You can keep browsing.</p>`}
      ${live && html`<${Link} to=${'/track/' + live.id} class="banner">
        <${I} n="scooter" s=${22} /><span class="grow col"><span class="t14 b8">${orderView(live, now).scheduled ? 'Scheduled for ' + live.slot : 'Arriving in ' + plural(orderView(live, now).eta, 'min', 'min')}</span><span class="t12" style="color:var(--on-inv2)">Order #${live.id} · ${orderView(live, now).label}</span></span>
        <span class="row g4 t13 b7">Track<${I} n="right" s=${14} w=${2.6} /></span>
      <//>`}
      ${term && html`<section class="col g8" style="padding:0 16px">
        <div><h2 class="sec">Results for "${q.trim()}"</h2><p class="t13 mute">${plural(results.length, 'product')} at ${CFG.store}</p></div>
        ${results.length ? html`<div class="pgrid" style="padding-top:4px">${results.map((p) => html`<${ProductCard} key=${p.id} id=${p.id} s=${s} />`)}</div>`
          : html`<p class="t14 mute" style="padding:16px;border:1px solid var(--line);border-radius:14px">Nothing matches that yet. We have noted the search so the store knows what you are looking for.</p>`}
      </section>`}
      ${!term && (all || dept === 'fresh') && html`<${Link} to="/c/veg" class="hero keeplight none" style="background-image:url(${photo('hero')})">
        <span class="script">${CFG.tagline}</span>
        <span class="t15 b7" style="max-width:150px">Fresh picks at your door in minutes</span>
      <//>`}
      ${!term && html`<section class="col g8 none">
        <div style="padding:0 16px">${all
          ? html`<h1 class="sec row g6"><img src="assets/logo-mark.png" alt="" style="width:22px;height:18px;object-fit:contain" />Today's best</h1><p class="t13 mute">Hand-picked this morning at ${CFG.store}</p>`
          : html`<h1 class="sec">Popular in ${d.label}</h1><p class="t13 mute">What ${CFG.store} sells most</p>`}</div>
        ${rail(all ? BEST : TOP[dept] || [])}
      </section>`}
      ${!term && all && DEPTS.map((x) => html`<section key=${x.id} class="dept">
        <div class="seehead"><h2 class="sec">${x.label}</h2><button aria-label=${'See all of ' + x.label} onClick=${(e) => setDept(x.id, e.currentTarget.closest('.screen').querySelector('[data-dept="' + x.id + '"]'))}>See all</button></div>
        ${tiles(catsOf(x.id))}
      </section>`)}
      ${!term && !all && html`<section class="dept"><h2 class="sec">Shop by category</h2>${tiles(catsOf(dept))}</section>`}
      ${!term && !all && catsOf(dept).slice(0, 5).map((c) => {
        const ids = shown.filter((p) => p.cats.includes(c.id)).slice(0, 8).map((p) => p.id);
        return ids.length ? html`<section key=${c.id} class="col none">
          <div class="seehead" style="padding:0 16px"><h2 class="sec">${c.label}</h2><${Link} to=${'/c/' + c.id} aria-label=${'See all ' + c.label}>See all<//></div>
          ${rail(ids)}
        </section>` : null;
      })}
      ${!term && all && again.length > 0 && html`<section class="col g8 none" style="margin-top:6px">
        <div style="padding:0 16px"><h2 class="sec">Buy again</h2><p class="t13 mute">From your last order, one tap away</p></div>
        ${rail(again)}
      </section>`}
    </main>
    <${CartDock} s=${s} /><${TabBar} on="home" />
  </div>`;
}

/* ---------- Category ---------- */
const SORTS = ['Popular', 'Price: low to high', 'Biggest saving'];
export function Category({ s, cat }) {
  const [sort, setSort] = useState(0), [offer, setOffer] = useState(false), [under, setUnder] = useState(false);
  const c = CATS.find((x) => x.id === cat) || CATS[0];
  const sibs = catsOf(c.dept);
  const rail = useRef(null), tabs = useRef(null);
  useLayoutEffect(() => {
    const box = rail.current, on = box && box.querySelector('.on');
    if (on) box.scrollTop = on.offsetTop - box.offsetTop - (box.clientHeight - on.offsetHeight) / 2;
    const row = tabs.current, tab = row && row.querySelector('.on');
    if (tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [c.id]);
  const inCat = visible(s).filter((p) => p.cats.includes(c.id));
  const off = (p) => { const pr = priceOf(s, p.id), m = Math.max(p.mrp, pr); return (m - pr) / m; };
  let list = inCat.filter((p) => (!offer || off(p) >= 0.15) && (!under || priceOf(s, p.id) < 50));
  if (sort === 1) list = [...list].sort((a, b) => priceOf(s, a.id) - priceOf(s, b.id));
  if (sort === 2) list = [...list].sort((a, b) => off(b) - off(a));
  return html`<div class="screen">
    <${TopBar} title=${c.label} sub=${html`<span class="row g4"><${Bolt} s=${13} />${plural(inCat.length, 'product')} · ${CFG.eta} min delivery</span>`} />
    <nav class="tabs hs" aria-label="Departments" ref=${tabs}>${DEPTS.map((x) => html`<${Link} key=${x.id} to=${'/c/' + catsOf(x.id)[0].id} class=${x.id === c.dept ? 'on' : ''} aria-current=${x.id === c.dept ? 'true' : null}>${x.label}<//>`)}</nav>
    <div class="row grow" style="align-items:stretch;min-height:0">
      <nav class="catrail hs" aria-label="Categories" ref=${rail}>${sibs.map((x) => html`<${Link} key=${x.id} to=${'/c/' + x.id} class=${x.id === c.id ? 'on' : ''} aria-current=${x.id === c.id ? 'page' : null}><${Ph} id=${'cat_' + x.id} /><span>${x.label}</span><//>`)}</nav>
      <main class="scroll hs" style="gap:12px;padding:8px 12px 20px">
        <div class="row g8 hs none" style="overflow-x:auto">
          <button class="chip" onClick=${() => setSort((sort + 1) % 3)}><${I} n="sort" s=${14} />${SORTS[sort]}</button>
          <button class="chip ${offer ? 'on' : ''}" aria-pressed=${offer} onClick=${() => setOffer(!offer)}>On offer</button>
          <button class="chip ${under ? 'on' : ''}" aria-pressed=${under} onClick=${() => setUnder(!under)}>Under ₹50</button>
        </div>
        ${list.length ? html`<div class="pgrid none">${list.map((p) => html`<${ProductCard} key=${p.id} id=${p.id} s=${s} />`)}</div>`
          : html`<div class="col g10 none" style="border:1px solid var(--line);border-radius:14px;padding:18px 16px;align-items:flex-start"><p class="t14 mute">No products match these filters.</p><button class="btn ink" onClick=${() => { setOffer(false); setUnder(false); }}>Clear filters</button></div>`}
      </main>
    </div>
    <${CartDock} s=${s} />
  </div>`;
}

/* ---------- Product ---------- */
export function Product({ s, id }) {
  const p = BY_ID[id];
  const food = p && deptOf(p) !== 'home';
  const [shot, setShot] = useState(0);
  if (!p || s.hidden[id]) return html`<div class="screen"><${TopBar} title="Product" /><${Empty} title="This product is not available right now" to="/" cta="Back to home" /></div>`;
  const shots = p.shots || [id], a = avail(s, id), price = priceOf(s, id), mrp = Math.max(p.mrp, price), qty = s.cart[id] || 0, b = bill(s);
  const off = Math.round(((mrp - price) / mrp) * 100);
  const related = visible(s).filter((x) => x.id !== id && x.cats[0] === p.cats[0]).slice(0, 6);
  const cat = CATS.find((c) => c.id === p.cats[0]);
  return html`<div class="screen">
    <main class="scroll hs">
      <div class="col none" style="position:relative;padding:58px 16px 0;align-items:center;gap:10px">
        <div class="pshot"><${Ph} id=${shots[shot]} label=${p.name} style="width:252px;height:232px;background-size:contain;${a.out ? 'opacity:.5' : ''}" /></div>
        ${shots.length > 1 && html`<div class="row g8">${shots.map((sh, i) => html`<button key=${sh} aria-pressed=${i === shot} aria-label=${'Photo ' + (i + 1) + ' of ' + shots.length} onClick=${() => setShot(i)} class="ph" style="width:48px;height:48px;border-radius:10px;border:${i === shot ? '2px solid var(--ink)' : '1px solid var(--line)'};background-image:url(${photo(sh)})"></button>`)}</div>`}
        <div class="row g8" style="position:absolute;left:6px;right:12px;top:8px">
          <${Link} to=${'/c/' + cat.id} class="ib" aria-label=${'Back to ' + cat.label}><${I} n="back" w=${2.4} /><//>
          <span class="grow"></span>
          <button class="ib ring" aria-label="Save to favourites" aria-pressed=${!!s.fav[id]} onClick=${() => toggle('fav', id)} style=${s.fav[id] ? 'color:var(--brick)' : ''}><${I} n="heart" s=${19} fill=${s.fav[id] ? 'currentColor' : null} /></button>
        </div>
      </div>
      <div class="col g12 none" style="padding:14px 16px 20px">
        <div>
          <p class="row g6" style="margin-bottom:6px">${food && html`<span class="veg ${p.veg === false ? 'non' : ''}" role="img" aria-label=${p.veg === false ? 'Contains egg' : 'Vegetarian'}></span>`}<span class="pill"><${Bolt} s=${13} />${CFG.eta} min</span>${a.out ? html`<span class="pill solid">Sold out</span>` : a.low ? html`<span class="pill dark">Only ${a.n} left</span>` : null}</p>
          <h1 class="t22 b8" style="letter-spacing:-.01em">${p.name}</h1>
          <p class="t14 mute">${p.about}</p>
        </div>
        <div class="row between g12">
          <p class="row base g8"><span class="b8" style="font-size:26px;line-height:30px;letter-spacing:-.01em">${rupee(price)}</span>${mrp > price && html`<s class="t14">${rupee(mrp)}</s>`}${off >= 5 && html`<span class="pill warn">${off}% off</span>`}</p>
          <p class="t12 mute right">${p.pack}<br />Inclusive of all taxes</p>
        </div>
        <dl class="card line" style="padding:4px 14px">
          <div class="kv"><dt>Pack size</dt><dd>${p.pack}</dd></div>
          <div class="kv"><dt>Shelf life</dt><dd>${p.life}</dd></div>
          <div class="kv"><dt>Storage</dt><dd>${p.keep}</dd></div>
          ${p.brand && html`<div class="kv"><dt>Brand</dt><dd>${p.brand}, sample brand</dd></div>`}
          <div class="kv"><dt>Country of origin</dt><dd>${p.origin || 'India'}</dd></div>
          <div class="kv"><dt>${p.brand ? 'Made by' : 'Packed by'}</dt><dd>${p.brand ? '[MAKER NAME AND ADDRESS]' : '[PACKER NAME AND ADDRESS]'}</dd></div>
          ${food && html`<div class="kv"><dt>FSSAI licence</dt><dd>[YOUR FSSAI NUMBER]</dd></div>`}
        </dl>
        ${related.length > 0 && html`<section class="col g8">
          <h2 class="sec">More from ${cat.label.toLowerCase()}</h2>
          <div class="rail hs" style="margin:0 -16px">${related.map((x) => html`<${ProductCard} key=${x.id} id=${x.id} s=${s} />`)}</div>
        </section>`}
        <p class="t13 mute">Something not right when it arrives? Report it from Orders and our team will sort it out.</p>
      </div>
    </main>
    <footer class="dock row g12" style="padding:12px 16px 16px">
      ${a.out ? html`<button class="btn big ink grow" aria-pressed=${!!s.notify[id]} onClick=${() => toggle('notify', id)}>${s.notify[id] ? 'We will alert you when it is back' : 'Notify me when it is back'}</button>`
        : !qty ? html`<button class="btn big pri grow" onClick=${() => setQty(id, 1)}>Add to cart · ${rupee(price)}</button>`
        : html`<div class="stepper lite none" style="width:124px;height:52px;border-radius:14px"><button style="width:44px;height:49px;font-size:22px" aria-label="Remove one" onClick=${() => setQty(id, qty - 1)}>−</button><span class="t16">${qty}</span><button style="width:44px;height:49px;font-size:22px" aria-label="Add one more" disabled=${qty >= a.max} onClick=${() => setQty(id, qty + 1)}>+</button></div>
          <${Link} to="/cart" class="btn big pri grow" style="justify-content:space-between;padding:0 16px"><span class="col" style="align-items:flex-start"><span class="t12 b5" style="opacity:.86">${plural(b.count, 'item')}</span><span class="t16 b8">${rupee(b.itemTotal)}</span></span><span class="row g4">View cart<${I} n="right" s=${16} w=${2.6} /></span><//>`}
    </footer>
  </div>`;
}

/* ---------- Cart ---------- */
const NOTES = ['Leave at the door', 'Do not ring the bell', 'Call on arrival'];
export function Cart({ s }) {
  const b = bill(s);
  const cand = visible(s).filter((p) => !s.cart[p.id] && avail(s, p.id).max > 0).sort((x, y) => priceOf(s, x.id) - priceOf(s, y.id));
  const pick = b.gap > 0 && b.gap <= 60 ? cand.find((p) => priceOf(s, p.id) >= b.gap) : null;
  const coupons = s.coupons.filter((c) => c.on).slice(0, 2);
  return html`<div class="screen mist">
    <${TopBar} title="My cart" right=${html`<span class="t13 mute">${plural(b.count, 'item')}</span>`} />
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      ${!b.count && html`<${Empty} title="Your cart is empty" text="Add a few things and they will be at your door in minutes." to="/" cta="Start shopping" />`}
      ${b.count > 0 && html`
        <section class="card none" style="padding:12px 12px 4px">
          <div class="row g12" style="padding:0 2px 10px;border-bottom:1px solid var(--line)">
            <span class="row center none" style="width:40px;height:40px;border-radius:12px;background:var(--mist)"><${Bolt} s=${18} /></span>
            <div class="grow"><h2 class="t16 b8">Delivery in ${CFG.eta} minutes</h2><p class="t13 mute">${plural(b.count, 'item')} from ${CFG.store}</p></div>
          </div>
          ${b.lines.map((l) => html`<div key=${l.id} class="row g10" style="min-height:66px">
            <${Link} to=${'/p/' + l.id} class="none" aria-label=${l.p.name}><${Ph} id=${l.id} style="width:52px;height:52px;border:1px solid var(--line);border-radius:12px" /><//>
            <div class="grow"><h3 class="t14 b6 clip">${l.p.name}</h3><p class="t12 mute">${packLine(s, l.id)}</p></div>
            <div class="none"><${AddControl} id=${l.id} s=${s} /></div>
            <p class="col none right" style="width:46px"><span class="t15 b8">${rupee(l.qty * l.price)}</span>${l.mrp > l.price && html`<s class="t12">${rupee(l.qty * l.mrp)}</s>`}</p>
          </div>`)}
        </section>
        <section class="card col g8 none">
          <div class="row g10" style="min-height:44px">
            <div class="grow"><p class="t14 b7">${b.free ? 'Free delivery unlocked' : rupee(b.gap) + ' more for free delivery'}</p><p class="t12 mute">${b.free ? 'You skipped the ' + rupee(CFG.fee) + ' delivery fee' : 'Skip the ' + rupee(CFG.fee) + ' delivery fee'}</p></div>
            ${!b.free && pick && html`<button class="btn out none" style="padding:0 10px 0 4px;font-size:13px;font-weight:800" onClick=${() => setQty(pick.id, 1)}><${Ph} id=${pick.id} style="width:32px;height:32px;border-radius:8px" />${pick.name} ${rupee(priceOf(s, pick.id))}</button>`}
          </div>
          <div aria-hidden="true" style="height:6px;border-radius:3px;background:var(--line)"><div style="height:6px;border-radius:3px;background:var(--leaf);width:${Math.min(100, Math.round((b.itemTotal / CFG.freeAt) * 100))}%"></div></div>
        </section>
        ${coupons.map((c) => { const on = s.coupon === c.code && b.itemTotal >= c.min, ok = b.itemTotal >= c.min; return html`<section key=${c.code} class="card row g12 none" style="padding:10px 12px 10px 14px">
          <span class="brick none"><${I} n="ticket" s=${22} /></span>
          <div class="grow"><p class="t14 b7">${c.code}</p><p class="t12 mute">${on ? 'You saved ' + rupee(c.off) + ' with this coupon' : ok ? rupee(c.off) + ' off this order' : 'Add items worth ' + rupee(c.min) + ' to use it'}</p></div>
          <button class="btn ${on ? 'pri' : 'ink'} none" disabled=${!ok} aria-pressed=${on} onClick=${() => setCoupon(on ? null : c.code)}>${on ? 'Applied' : 'Apply'}</button>
        </section>`; })}
        <section class="card col g8 none bill num" style="padding:14px">
          <h2 class="t16 b8" style="margin-bottom:2px">Bill details</h2>
          <p><span>Item total</span><span class="row g6">${b.mrpTotal > b.itemTotal && html`<s>${rupee(b.mrpTotal)}</s>`}<span class="b6">${rupee(b.itemTotal)}</span></span></p>
          <p><span>Delivery fee</span><span class="row g6">${b.free && html`<s>${rupee(CFG.fee)}</s>`}<span class="b6 ${b.free ? 'leaf' : ''}">${b.free ? 'Free' : rupee(b.delivery)}</span></span></p>
          <p><span>Handling fee</span><span class="b6">${rupee(b.handling)}</span></p>
          ${b.small > 0 && html`<p><span>Small-cart fee</span><span class="b6">${rupee(b.small)}</span></p>`}
          ${b.couponOff > 0 && html`<p><span>Coupon ${b.coupon.code}</span><span class="b6 leaf">−${rupee(b.couponOff)}</span></p>`}
          ${b.tip > 0 && html`<p><span>Rider tip</span><span class="b6">${rupee(b.tip)}</span></p>`}
          <p class="t16 b8" style="margin-top:2px;padding-top:10px;border-top:1px dashed var(--line2);line-height:22px"><span>To pay</span><span>${rupee(b.total)}</span></p>
          <p class="t12 mute" style="display:block">Prices include GST. Your invoice arrives after delivery.</p>
          ${b.saved > 0 && html`<p class="t13 b7 leaf" style="display:block;background:var(--mist);border-radius:10px;padding:8px 10px">You save ${rupee(b.saved)} on this order</p>`}
        </section>
        <section class="card row between g10 none">
          <div><h2 class="t14 b7">Tip your rider</h2><p class="t12 mute">All of it goes to the rider</p></div>
          <div class="row g6 none">${[10, 20, 30].map((v) => html`<button key=${v} class="chip ${s.tip === v ? 'on' : ''}" style="width:52px;justify-content:center;font-size:14px;font-weight:700" aria-pressed=${s.tip === v} onClick=${() => setTip(v)}>${rupee(v)}</button>`)}</div>
        </section>
        <section class="card col g8 none">
          <h2 class="t14 b7">Delivery instructions</h2>
          <div class="row g8 hs" style="overflow-x:auto">${NOTES.map((n) => html`<button key=${n} class="chip ${s.notes[n] ? 'on' : ''}" aria-pressed=${!!s.notes[n]} onClick=${() => toggle('notes', n)}>${n}</button>`)}</div>
        </section>
        <p class="t12 mute none" style="margin:0 4px">You can cancel this order until the store starts packing it.</p>
      `}
    </main>
    ${b.count > 0 && html`<footer class="dock col g10" style="padding:10px 16px 16px">
      <div class="row g8"><${I} n="pin" s=${18} /><p class="grow clip t13">Delivering to <strong>${CFG.customer.address}</strong> · ${CFG.customer.short}</p></div>
      ${s.paused ? html`<p class="pill warn" style="justify-content:center;height:52px;border-radius:14px;font-size:14px;white-space:normal;text-align:center">${CFG.store} has paused new orders. Try again in a few minutes.</p>`
        : html`<${Link} to="/checkout" class="btn big pri" style="justify-content:space-between;padding:0 18px"><span style="font-size:17px">${rupee(b.total)}</span><span class="row g4">Proceed to pay<${I} n="right" s=${16} w=${2.6} /></span><//>`}
    </footer>`}
  </div>`;
}

/* ---------- Checkout ---------- */
// One-hour slots from the next full hour until the store closes at 10 pm. Late in the evening they roll over to tomorrow.
function slotList(now = new Date()) {
  const hr = (h) => (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
  const label = (h) => ((h < 12) === (h + 1 < 12) ? (h % 12 || 12) : hr(h)) + ' to ' + hr(h + 1);
  let start = Math.max(8, now.getHours() + 1), day = 'today';
  if (start > 21) { start = 8; day = 'tomorrow'; }
  const list = [];
  for (let h = start; h <= 21 && list.length < 4; h++) list.push(label(h));
  return { day, list };
}
export function Checkout({ s }) {
  const nav = useNav();
  const [{ day, list: SLOTS }] = useState(slotList);
  const [other, setOther] = useState(false), [when, setWhen] = useState('now'), [slot, setSlot] = useState(0), [method, setMethod] = useState('upi'), [busy, setBusy] = useState(false);
  const b = bill(s);
  if (!b.count && !busy) return html`<div class="screen mist"><${TopBar} title="Checkout" back="/cart" /><${Empty} title="Your cart is empty" to="/" cta="Start shopping" /></div>`;
  const cashOk = b.total <= CFG.cashLimit, pay = method === 'cash' && !cashOk ? 'upi' : method;
  const methods = [
    ['upi', 'upi', 'UPI', 'Approve in any UPI app'], ['saved', 'card', 'Card ending 4421', 'Saved as a token with the payment gateway'],
    ['other', 'bank', 'New card, net banking or wallet', 'Opens the secure payment page'],
    ['cash', 'cash', 'Cash on delivery', cashOk ? 'Pay the rider in cash or by UPI at the door' : 'Available on orders up to ' + rupee(CFG.cashLimit)],
  ];
  const go = () => {
    if (busy || s.paused) return;
    setBusy(true);
    setTimeout(() => { const id = placeOrder(pay, when === 'now' ? 'now' : SLOTS[slot] + ' ' + day); nav.go(id ? '/track/' + id : '/cart'); }, 1100);
  };
  const Radio = ({ on, label, sub, icon, onPick, disabled, first }) => html`<button role="radio" aria-checked=${on} disabled=${disabled} onClick=${onPick} class="row g12" style="min-height:${icon ? 58 : 52}px;text-align:left;${first ? '' : 'border-top:1px solid var(--line);'}${disabled ? 'opacity:.5' : ''}">
    ${icon && html`<span class="row center none" style="width:40px;height:40px;border-radius:12px;background:var(--mist)"><${I} n=${icon} /></span>`}
    <span class="grow"><span class="t14 b7" style="display:block">${label}</span><span class="t12 mute" style="display:block">${sub}</span></span><span class="radio ${on ? 'on' : ''}" aria-hidden="true"></span>
  </button>`;
  return html`<div class="screen mist">
    <${TopBar} title="Checkout" back="/cart" right=${html`<span class="t13 mute">${plural(b.count, 'item')}</span>`} />
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      <section class="card col none" style="padding:12px 14px 4px">
        <div class="row top g12" style="padding-bottom:10px;border-bottom:1px solid var(--line)">
          <span class="row center none" style="width:40px;height:40px;border-radius:12px;background:var(--mist)"><${I} n="pin" /></span>
          <div class="grow"><h2 class="t15 b8">Deliver to ${CFG.customer.address}</h2><p class="t13 mute">${CFG.customer.line}</p></div>
        </div>
        <button role="switch" aria-checked=${other} onClick=${() => setOther(!other)} class="row between g12" style="min-height:48px;text-align:left"><span class="t14 b6">Ordering for someone else</span><span class="switch ${other ? 'on' : ''}" aria-hidden="true"></span></button>
        ${other && html`<div class="row g8" style="padding-bottom:6px">
          <label class="col g4 t12 mute grow">Their name<input class="input" type="text" autocomplete="off" placeholder="Full name" /></label>
          <label class="col g4 t12 mute grow">Their phone<input class="input" type="tel" autocomplete="off" placeholder="10-digit number" /></label>
        </div>
        <p class="t12 mute" style="padding-bottom:10px">Demo only: what you type here is not saved or sent anywhere.</p>`}
      </section>
      <section class="card col none" style="padding:12px 14px 6px">
        <h2 class="t15 b8" style="margin-bottom:2px">When</h2>
        <div class="col" role="radiogroup" aria-label="Delivery time">
          <${Radio} first on=${when === 'now'} label="Now" sub=${'At your door in about ' + CFG.eta + ' minutes'} onPick=${() => setWhen('now')} />
          <${Radio} on=${when === 'later'} label=${'Later ' + day} sub=${when === 'later' ? 'Arriving ' + SLOTS[slot] + (day === 'tomorrow' ? ' tomorrow' : '') : 'Pick a one-hour slot'} onPick=${() => setWhen('later')} />
        </div>
        ${when === 'later' && html`<div class="row g8 hs" style="overflow-x:auto;padding:4px 0 8px">${SLOTS.map((l, i) => html`<button key=${l} class="chip ${i === slot ? 'on' : ''}" aria-pressed=${i === slot} onClick=${() => setSlot(i)}>${l}</button>`)}</div>`}
      </section>
      <section class="card col none" style="padding:12px 14px 6px">
        <h2 class="t15 b8" style="margin-bottom:2px">Pay with</h2>
        <div class="col" role="radiogroup" aria-label="Payment method">${methods.map((m, i) => html`<${Radio} key=${m[0]} first=${i === 0} icon=${m[1]} on=${pay === m[0]} label=${m[2]} sub=${m[3]} disabled=${m[0] === 'cash' && !cashOk} onPick=${() => setMethod(m[0])} />`)}</div>
      </section>
      <section class="card row between g12 none">
        <div><h2 class="t15 b8">To pay ${rupee(b.total)}</h2><p class="t12 mute">Items ${rupee(b.itemTotal)}, delivery ${b.free ? 'free' : rupee(b.delivery)}, handling ${rupee(b.handling)}${b.couponOff ? ', coupon −' + rupee(b.couponOff) : ''}${b.tip ? ', tip ' + rupee(b.tip) : ''}</p></div>
        <${Link} to="/cart" class="t13 b7 row none" style="min-height:44px">View bill<//>
      </section>
      <p class="row top g8 t12 mute none" style="margin:0 4px"><${I} n="lock" s=${16} />Payments are encrypted. Card details stay with the payment gateway and never in this app.</p>
    </main>
    <footer class="dock col g8" style="padding:12px 16px 14px">
      <button class="btn big pri" disabled=${busy || s.paused} onClick=${go}>${busy ? 'Confirming your order…' : pay === 'cash' ? 'Place order, pay ' + rupee(b.total) + ' at the door' : 'Pay ' + rupee(b.total)}</button>
      <p class="t12 mute mid">Demo checkout: no money is taken and nothing is delivered.</p>
    </footer>
  </div>`;
}

/* ---------- Live tracking ---------- */
export function Steps({ step, o }) {
  const labels = ['Placed', 'Packing', 'On the way', 'Delivered'];
  const times = [o.at.placed, o.at.picking, o.at.out, o.at.delivered];
  return html`<div class="steps">
    <span class="track" aria-hidden="true"><i style="width:${Math.min(100, (step / 3) * 100)}%"></i></span>
    ${labels.map((l, i) => html`<div key=${l} class="st ${i < step || step === 3 ? 'done' : i === step ? 'now' : ''}"><span class="dot" aria-hidden="true"><${I} n="check" s=${12} w=${3.2} /></span><span>${l}</span><span class="t12 mute b5" style="min-height:16px">${times[i] && (i <= step) ? fmtTime(times[i]) : ''}</span></div>`)}
  </div>`;
}
export function Track({ s, id }) {
  const now = useNow(500), nav = useNav();
  const [called, setCalled] = useState(false);
  const o = id ? findOrder(s, id) : latestOrder(s);
  if (!o) return html`<div class="screen"><${TopBar} title="Track order" /><${Empty} title="No orders yet" text="Place an order and follow it here, live." to="/" cta="Start shopping" /></div>`;
  const v = orderView(o, now), rider = CFG.rider, st = o.stage;
  const picked = o.items.filter((it) => it.picked).length;
  const line = v.cancelled ? `Cancelled at ${fmtTime(o.at.cancelled)}. ${o.pay === 'cash' ? 'Nothing was charged.' : rupee(o.total) + ' is going back to your ' + payName(o.pay) + '.'}`
    : v.delivered ? 'Handed over at your door with your PIN.'
    : v.scheduled ? 'We will start packing just before your slot.'
    : st === 'placed' ? `${CFG.store} has your order.`
    : st === 'picking' ? `Your order is being picked: ${picked} of ${plural(o.items.length, 'item')} in the bag.`
    : st === 'packed' ? 'Packed and sealed. Finding your rider.'
    : st === 'assigned' ? `${rider.name} is collecting your sealed bag.`
    : `${rider.name} has your sealed bag and is riding to you.`;
  const swap = o.swap && o.swap.state === 'asked' ? o.swap : null;
  return html`<div class="screen">
    <main class="scroll hs">
      <div class="none" style="position:relative">
        <${MapView} h=${400} route=${v.p} riders=${st === 'assigned' || st === 'out' ? [v.p] : []} />
        <div class="row g8" style="position:absolute;left:12px;right:12px;top:10px">
          <${Link} to="/" class="ib none" style="background:var(--paper);box-shadow:0 2px 8px var(--shadow-s)" aria-label="Back to home"><${I} n="back" w=${2.4} /><//>
          <p class="grow row center t14 b7 nowrap" style="height:44px;border-radius:22px;background:var(--paper);box-shadow:0 2px 8px var(--shadow-s)">Order #${o.id}</p>
          <${Link} to="/whatsapp" class="row center t14 b7 none" style="height:44px;padding:0 14px;border-radius:22px;background:var(--paper);color:var(--ink);box-shadow:0 2px 8px var(--shadow-s)">Help<//>
        </div>
      </div>
      <section class="col g10 grow" style="margin-top:-28px;position:relative;background:var(--paper);border-radius:24px 24px 0 0;padding:8px 16px 16px;box-shadow:0 -6px 20px var(--shadow-s)">
        <span aria-hidden="true" style="align-self:center;width:36px;height:4px;border-radius:2px;background:var(--line2)"></span>
        <div class="row end between g12">
          <div class="grow">
            <p class="t13 mute">${v.cancelled ? 'This order was' : v.delivered ? 'Order complete' : v.scheduled ? 'Scheduled for' : v.step < 2 ? 'Packing now, arriving in' : 'Arriving in'}</p>
            <h1 class="b8" style="font-size:${v.scheduled ? 26 : 38}px;line-height:42px;letter-spacing:-.02em">${v.cancelled ? 'Cancelled' : v.delivered ? 'Delivered' : v.scheduled ? o.slot : v.eta + ' min'}</h1>
          </div>
          ${v.active && !v.scheduled && html`<span class="pill ok none" style="margin-bottom:8px">On time</span>`}
        </div>
        <p class="t14" aria-live="polite">${line}</p>
        ${!v.cancelled && html`<${Steps} step=${v.step} o=${o} />`}
        ${v.scheduled && html`<button class="btn pri" onClick=${() => startNow(o.id)}>Start this delivery now</button>`}
        ${swap && html`<div class="card line col g8" style="border-color:var(--brick)">
          <p class="t15 b8">A quick question from your picker</p>
          <p class="t14">${BY_ID[swap.item].name} just sold out. Swap for ${inText(swap.sub)}, ${BY_ID[swap.sub].pack} at ${rupee(Math.min(priceOf(s, swap.sub), BY_ID[swap.item].price))}?</p>
          <div class="row g10"><span class="thumbs none"><${Ph} id=${swap.item} style="opacity:.45" /><${Ph} id=${swap.sub} /></span><span class="t12 mute grow">No reply in a few seconds and we refund the item and keep packing.</span></div>
          <div class="row g8"><button class="btn pri grow" onClick=${() => answerSwap(o.id, 'accepted')}>Accept swap</button><button class="btn grow" onClick=${() => answerSwap(o.id, 'refunded')}>Refund instead</button></div>
        </div>`}
        ${v.active && !v.scheduled && html`<div class="card line row g12" style="padding:10px 10px 10px 12px">
          <span class="row center none t14 b8" style="width:42px;height:42px;border-radius:50%;background:var(--mist)">${v.step >= 1 && st !== 'picking' && st !== 'packed' ? rider.initials : html`<${I} n="scooter" />`}</span>
          <div class="grow"><p class="t15 b7">${st === 'assigned' || st === 'out' ? rider.name : 'Rider on standby'}</p><p class="t12 mute">${st === 'assigned' || st === 'out' ? 'Your rider. Calls are number-masked.' : 'Assigned as soon as your bag is packed'}</p></div>
          ${(st === 'assigned' || st === 'out') && html`<button class="ib ring none" aria-label=${'Call ' + rider.name + ' through a masked number'} onClick=${() => setCalled(true)}><${I} n="phone" s=${19} /></button>`}
        </div>
        ${called && html`<p class="t12 mute" role="status">In the live app this places a call through a masked number, so neither side sees the other's phone number.</p>`}
        <div class="card line row between g12" style="padding:8px 10px 8px 14px">
          <div><p class="t15 b7">Delivery PIN</p><p class="t12 mute">Share it only at your door</p></div>
          <p class="pin none" aria-label=${o.pin.split('').join(' ')}>${o.pin.split('').map((c, i) => html`<span key=${i}>${c}</span>`)}</p>
        </div>`}
        ${v.delivered && html`<div class="card line row between g8" style="padding:8px 6px 8px 14px"><p class="t15 b7">${o.rating ? 'Thanks for rating' : 'Rate this delivery'}</p><${Stars} value=${o.rating} onPick=${(n) => rateOrder(o.id, n)} /></div>`}
        <div class="row g10">
          <span class="thumbs none">${o.items.filter((it) => !it.missing).slice(0, 2).map((it) => html`<${Ph} key=${it.id} id=${it.id} />`)}</span>
          <p class="grow t13 clip"><strong>${plural(unitCount(o), 'item')}, ${rupee(o.total)}</strong><span class="mute" style="display:block">${o.pay === 'cash' ? 'Cash on delivery' : 'Paid by ' + payName(o.pay)}</span></p>
          <${Link} to=${'/order/' + o.id} class="btn none" style="font-size:13px">Details<//>
        </div>
        <${Link} to="/whatsapp" class="btn ink"><${I} n="chat" s=${17} w=${2.2} />See these updates on WhatsApp<//>
        ${v.canCancel && html`<button class="btn" style="color:var(--brick-d)" onClick=${() => cancelOrder(o.id)}>Cancel order</button>`}
        ${(v.delivered || v.cancelled) && html`<button class="btn pri" onClick=${() => { reorder(o.id); nav.go('/cart'); }}>Order these again</button>`}
      </section>
    </main>
  </div>`;
}

/* ---------- Orders, order details, invoice ---------- */
const statusPill = (v) => html`<span class="pill ${v.cancelled ? 'warn' : v.delivered ? '' : 'ok'}">${v.label}</span>`;
export function Orders({ s }) {
  const now = useNow(1000), nav = useNav();
  return html`<div class="screen mist">
    <header class="bar" style="padding-left:16px"><h1>Your orders</h1></header>
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      ${!s.orders.length && html`<${Empty} title="No orders yet" text="Your orders and invoices will show here." to="/" cta="Start shopping" />`}
      ${s.orders.map((o) => { const v = orderView(o, now); return html`<section key=${o.id} class="card col g10 none">
        <${Link} to=${'/order/' + o.id} class="row g10" style="color:var(--ink)">
          <span class="thumbs none">${o.items.filter((it) => !it.missing).slice(0, 3).map((it) => html`<${Ph} key=${it.id} id=${it.id} />`)}</span>
          <span class="grow col g4"><span class="row between g8"><span class="t14 b7">Order #${o.id}</span>${statusPill(v)}</span><span class="t12 mute">${fmtDay(o.placedAt)}, ${fmtTime(o.placedAt)} · ${plural(unitCount(o), 'item')} · ${rupee(o.total)}</span></span>
        <//>
        <div class="row g8">
          ${v.active ? html`<${Link} to=${'/track/' + o.id} class="btn pri grow">Track order<//>` : html`<button class="btn out grow" onClick=${() => { reorder(o.id); nav.go('/cart'); }}>Reorder</button>`}
          <${Link} to=${'/order/' + o.id} class="btn grow">Details<//>
        </div>
      </section>`; })}
    </main>
    <${CartDock} s=${s} /><${TabBar} on="orders" />
  </div>`;
}
const ISSUES = ['An item is missing', 'Wrong item delivered', 'An item is damaged'];
export function Order({ s, id }) {
  const now = useNow(1000), nav = useNav();
  const [sheet, setSheet] = useState(false), [sent, setSent] = useState('');
  const o = findOrder(s, id);
  if (!o) return html`<div class="screen mist"><${TopBar} title="Order" back="/orders" /><${Empty} title="We could not find that order" to="/orders" cta="Your orders" /></div>`;
  const v = orderView(o, now);
  return html`<div class="screen mist">
    <${TopBar} title=${'Order #' + o.id} back="/orders" sub=${fmtDay(o.placedAt) + ', ' + fmtTime(o.placedAt)} right=${statusPill(v)} />
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      <section class="card none" style="padding:6px 12px">
        ${o.items.map((it) => html`<div key=${it.id} class="row g10" style="min-height:60px;${it.missing ? 'opacity:.55' : ''}">
          <${Ph} id=${it.id} style="width:46px;height:46px;border:1px solid var(--line);border-radius:10px" cls="none" />
          <div class="grow"><p class="t14 b6 clip">${BY_ID[it.id].name}</p><p class="t12 mute">${it.missing ? 'Sold out, refunded' : it.was ? BY_ID[it.id].pack + ' × ' + it.qty + ', in place of ' + inText(it.was) : BY_ID[it.id].pack + ' × ' + it.qty}</p></div>
          <p class="t14 b7 none num">${it.missing ? html`<s>${rupee(it.qty * it.price)}</s>` : rupee(it.qty * it.price)}</p>
        </div>`)}
      </section>
      <section class="card col g8 none bill num" style="padding:14px">
        <h2 class="t16 b8">Bill</h2>
        <p><span>Item total</span><span class="b6">${rupee(o.itemTotal)}</span></p>
        <p><span>Delivery fee</span><span class="b6">${o.delivery ? rupee(o.delivery) : 'Free'}</span></p>
        <p><span>Handling fee</span><span class="b6">${rupee(o.handling)}</span></p>
        ${o.small > 0 && html`<p><span>Small-cart fee</span><span class="b6">${rupee(o.small)}</span></p>`}
        ${o.couponOff > 0 && html`<p><span>Coupon ${o.couponCode}</span><span class="b6 leaf">−${rupee(o.couponOff)}</span></p>`}
        ${o.tip > 0 && html`<p><span>Rider tip</span><span class="b6">${rupee(o.tip)}</span></p>`}
        ${o.refund > 0 && html`<p><span>Refunded</span><span class="b6 leaf">−${rupee(o.refund)}</span></p>`}
        <p class="t16 b8" style="padding-top:10px;border-top:1px dashed var(--line2)"><span>${v.cancelled ? 'Refunded in full' : o.pay === 'cash' && !v.delivered ? 'To pay in cash' : 'Paid'}</span><span>${rupee(o.total)}</span></p>
        <p class="t12 mute" style="display:block">${o.pay === 'cash' ? 'Cash on delivery' : 'Paid by ' + payName(o.pay)} · delivered to ${CFG.customer.address}, ${CFG.customer.short}</p>
      </section>
      <section class="col g8 none">
        ${v.active && html`<${Link} to=${'/track/' + o.id} class="btn big pri">Track order<//>`}
        ${!v.active && html`<button class="btn big pri" onClick=${() => { reorder(o.id); nav.go('/cart'); }}>Order these again</button>`}
        <div class="row g8">
          ${v.delivered && html`<${Link} to=${'/invoice/' + o.id} class="btn grow"><${I} n="doc" s=${18} />GST invoice<//>`}
          ${!v.cancelled && html`<button class="btn grow" onClick=${() => setSheet(true)}>Report a problem</button>`}
        </div>
        ${sent && html`<p class="pill ok" style="white-space:normal;padding:8px 10px">Reported: ${sent.toLowerCase()}. Our team will reply on WhatsApp.</p>`}
      </section>
    </main>
    ${sheet && html`<div class="sheetbg" onClick=${(e) => { if (e.target === e.currentTarget) setSheet(false); }}><div class="sheet" role="dialog" aria-label="Report a problem">
      <h2 class="sec">What went wrong?</h2>
      ${ISSUES.map((r) => html`<button key=${r} class="btn" style="justify-content:flex-start" onClick=${() => { reportIssue(o.id, r); setSent(r); setSheet(false); }}>${r}</button>`)}
      <button class="btn dark" onClick=${() => setSheet(false)}>Close</button>
    </div></div>`}
  </div>`;
}
export function Invoice({ s, id }) {
  const o = findOrder(s, id);
  if (!o) return html`<div class="screen"><${TopBar} title="Invoice" back="/orders" /><${Empty} title="We could not find that invoice" to="/orders" cta="Your orders" /></div>`;
  const items = o.items.filter((it) => !it.missing);
  return html`<div class="screen keeplight">
    <div class="noprint"><${TopBar} title="GST invoice, sample" back=${'/order/' + o.id} right=${html`<button class="btn sm" onClick=${() => window.print()}>Print</button>`} /></div>
    <main class="scroll hs" style="padding:16px;gap:12px">
      <div class="row between top g12 none">
        <div><img src="assets/logo.png" alt=${CFG.brandFull} style="width:96px;height:96px;object-fit:contain" /></div>
        <div class="right t12 mute"><p class="t16 b8" style="color:var(--ink)">Sample tax invoice</p><p>No. ${o.id.replace('PNC', 'INV')}, not a valid tax document</p><p>${fmtDay(o.at.delivered || o.placedAt)}, ${fmtTime(o.at.delivered || o.placedAt)}</p></div>
      </div>
      <div class="t12 mute none"><p class="b7" style="color:var(--ink)">${CFG.brandFull}, ${CFG.store}</p><p>[STORE ADDRESS]</p><p>GSTIN [YOUR GSTIN] · FSSAI [YOUR FSSAI NUMBER]</p></div>
      <div class="t12 mute none"><p class="b7" style="color:var(--ink)">Billed to ${CFG.customer.name}</p><p>${CFG.customer.line}</p></div>
      <table class="tbl num none" style="font-size:13px">
        <thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead>
        <tbody>${items.map((it) => html`<tr key=${it.id}><td style="padding:8px 12px">${BY_ID[it.id].name}<br /><span class="mute t12">${BY_ID[it.id].pack} · HSN [CODE]</span></td><td class="r">${it.qty}</td><td class="r">${rupee(it.price)}</td><td class="r b6">${rupee(it.qty * it.price)}</td></tr>`)}</tbody>
      </table>
      <div class="col g6 bill num none" style="align-self:flex-end;width:220px">
        <p><span>Delivery and handling</span><span>${rupee(o.delivery + o.handling + o.small)}</span></p>
        ${o.couponOff > 0 && html`<p><span>Coupon</span><span>−${rupee(o.couponOff)}</span></p>`}
        ${o.tip > 0 && html`<p><span>Rider tip</span><span>${rupee(o.tip)}</span></p>`}
        <p class="t15 b8" style="padding-top:8px;border-top:1px solid var(--line2)"><span>Total</span><span>${rupee(o.total)}</span></p>
      </div>
      <p class="t12 mute none">Sample invoice from a prototype. Tax lines appear here once each product carries its HSN code and GST rate.</p>
    </main>
  </div>`;
}

/* ---------- Account and favourites ---------- */
const THEMES = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Match device']];
export function Account({ s }) {
  const [ask, setAsk] = useState(false), nav = useNav(), th = useTheme();
  const favs = Object.keys(s.fav).filter((id) => BY_ID[id] && !s.hidden[id]);
  const Row = ({ to, icon, label, sub }) => html`<${Link} to=${to} class="row g12" style="min-height:56px;color:var(--ink)"><span class="row center none" style="width:40px;height:40px;border-radius:12px;background:var(--mist)"><${I} n=${icon} /></span><span class="grow col"><span class="t14 b7">${label}</span>${sub && html`<span class="t12 mute">${sub}</span>`}</span><span class="mute"><${I} n="right" s=${16} /></span><//>`;
  return html`<div class="screen mist">
    <header class="bar" style="padding-left:16px"><h1>Account</h1></header>
    <main class="scroll hs" style="gap:10px;padding:10px 12px 20px">
      <section class="card row g12 none"><span class="row center none t16 b8" style="width:48px;height:48px;border-radius:50%;background:var(--mist)">${CFG.customer.name[0]}</span><div class="grow"><p class="t16 b8">${CFG.customer.name}</p><p class="t13 mute">${CFG.customer.address} · ${CFG.customer.line}</p></div></section>
      <section class="card none" style="padding:4px 14px">
        <${Row} to="/orders" icon="receipt" label="Your orders" sub=${plural(s.orders.length, 'order')} />
        <div class="rule"></div><${Row} to="/favourites" icon="heart" label="Favourites" sub=${favs.length ? plural(favs.length, 'product') : 'Tap the heart on any product'} />
        <div class="rule"></div><${Row} to="/whatsapp" icon="chat" label="Help on WhatsApp" sub="Track, reorder or reach a person" />
      </section>
      <section class="card col g10 none">
        <div><h2 class="t15 b8">Appearance</h2><p class="t13 mute">${th.pref === 'system' ? 'Following this device: ' + th.now + ' right now' : th.now === 'dark' ? 'Dark theme is on' : 'Light theme is on'}</p></div>
        <div class="seg tall" role="group" aria-label="Theme">${THEMES.map(([v, label]) => html`<button key=${v} class=${th.pref === v ? 'on' : ''} aria-pressed=${th.pref === v} onClick=${() => setTheme(v)}>${label}</button>`)}</div>
      </section>
      <section class="card col g10 none">
        <h2 class="t15 b8">About this prototype</h2>
        <p class="t13 mute">This is a demo of the ${CFG.brand} quick commerce app. Nothing is live: orders, payments, riders and messages are all simulated, and the catalogue and prices are sample data.</p>
        <p class="t12 mute">Fresh produce photos are composed from the Fruits-360 dataset by Mihai Oltean, CC BY-SA 4.0. Packaged goods are illustrations with made-up brand names.${CFG.preparedBy ? ' Prepared by ' + CFG.preparedBy + '.' : ''}</p>
        <button class="btn" onClick=${() => setAsk(true)}>Reset the demo</button>
      </section>
    </main>
    <${TabBar} on="account" />
    ${ask && html`<div class="sheetbg" onClick=${(e) => { if (e.target === e.currentTarget) setAsk(false); }}><div class="sheet" role="dialog" aria-label="Reset the demo">
      <h2 class="sec">Reset the demo?</h2><p class="t14 mute">This clears the cart, orders, chat and stock changes on this device.</p>
      <button class="btn dark" onClick=${() => { resetDemo(); setAsk(false); nav.go('/'); }}>Reset everything</button><button class="btn" onClick=${() => setAsk(false)}>Keep going</button>
    </div></div>`}
  </div>`;
}
export function Favourites({ s }) {
  const favs = Object.keys(s.fav).filter((id) => BY_ID[id] && !s.hidden[id]);
  return html`<div class="screen">
    <${TopBar} title="Favourites" back="/account" sub=${plural(favs.length, 'product')} />
    <main class="scroll hs" style="padding:12px 16px 20px">
      ${favs.length ? html`<div class="pgrid none">${favs.map((id) => html`<${ProductCard} key=${id} id=${id} s=${s} />`)}</div>` : html`<${Empty} title="No favourites yet" text="Tap the heart on a product to keep it here." to="/" cta="Browse products" />`}
    </main>
    <${CartDock} s=${s} />
  </div>`;
}
