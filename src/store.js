// One shared demo state for the customer app, the store and rider app and the admin panel.
// It lives in localStorage, so two tabs or windows on the same device stay in step.
import { PRODUCTS, BY_ID, CFG, D, SUBS, REGULARS } from './data.js';

const KEY = 'pnc-demo-v1';
const HOUR = 3600e3;
const subs = new Set();

export const rupee = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const fmtTime = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
export function fmtDay(t) {
  const d = new Date(t), n = new Date();
  const days = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
export const startOfDay = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
// A product name for the middle of a sentence: "tomatoes", but "Royal Gala apples".
export const inText = (id) => { const n = BY_ID[id].name; return /^[A-Z][a-z]+ [A-Z]/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); };

function fresh() {
  const now = Date.now(), day = new Date(now);
  const t0 = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 18, 40).getTime();
  const stock = {};
  PRODUCTS.forEach((p) => { stock[p.id] = p.stock.slice(); });
  const past = {
    id: 'PNC-2047', placedAt: t0, stage: 'delivered', at: { placed: t0, picking: t0 + 60e3, packed: t0 + 240e3, assigned: t0 + 270e3, out: t0 + 330e3, delivered: t0 + 690e3 },
    items: [['onion', 1], ['potato', 1], ['lemon', 2], ['carrot', 1], ['orange', 1]].map(([id, qty]) => ({ id, qty, price: BY_ID[id].price, mrp: BY_ID[id].mrp, picked: true })),
    itemTotal: 221, mrpTotal: 272, delivery: 25, handling: 5, small: 0, couponOff: 0, couponCode: '', tip: 0, total: 251, refund: 0,
    pay: 'upi', slot: 'now', pin: '7319', code: '2047', notes: [], rating: 5,
  };
  return {
    v: 1, cart: {}, coupon: null, tip: 0, notes: {}, fav: {}, notify: {}, soon: {},
    seq: 2048, orders: [past], stock, hidden: {}, price: {},
    coupons: [{ code: 'FIRSTBEST', off: 30, min: 199, on: true }, { code: 'FRESH50', off: 50, min: 499, on: true }],
    log: [
      { t: now - 0.9 * HOUR, what: '−6 Tomatoes', why: 'Adjustment for damage, North store' },
      { t: now - 1.4 * HOUR, what: '+48 Bananas', why: 'Stock inward, Main store' },
      { t: now - 3 * HOUR, what: '20 Onions moved', why: 'Transfer, North store to East store' },
    ],
    chat: [{ id: 'hello', t: t0 - 60e3, from: 'bot', k: 'text', text: `Hi ${CFG.customer.name}, this is ${CFG.brandFull}. Your order updates will arrive here. Reply STOP any time to switch them off.` }],
    auto: true, autoSince: 0, paused: false, riderOnline: true, riderSince: 0, riderCash: 0, trips: [], issues: [],
  };
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw && JSON.parse(raw);
    if (!s || s.v !== 1) return null;
    // State saved before a product was added to the catalog has no stock for it: start it at the catalog's numbers.
    s.stock = s.stock || {};
    PRODUCTS.forEach((p) => { if (!Array.isArray(s.stock[p.id])) s.stock[p.id] = p.stock.slice(); });
    return s;
  } catch (e) { return null; }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ } }

let state = read();
if (!state) { state = fresh(); save(); }

export const getState = () => state;
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
const emit = () => subs.forEach((fn) => fn());

// Read the latest saved state first, so a change made in another tab is never overwritten.
export function update(fn) {
  const draft = read() || JSON.parse(JSON.stringify(state));
  fn(draft);
  state = draft; save(); emit();
}
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  state = read() || fresh();
  emit();
});
export function resetDemo() { state = fresh(); save(); emit(); }

/* ---------- reading the state ---------- */

export const priceOf = (s, id) => s.price[id] ?? BY_ID[id].price;
export const visible = (s) => PRODUCTS.filter((p) => !s.hidden[p.id]);
export function avail(s, id) {
  const p = BY_ID[id], n = s.stock[id][0];
  return { n, out: n <= 0, low: n > 0 && n <= CFG.lowAt, max: Math.max(0, Math.min(p.max || 9, n)), capped: !!p.max };
}
export function bill(s) {
  let count = 0, itemTotal = 0, mrpTotal = 0;
  const lines = [];
  Object.keys(s.cart).forEach((id) => {
    const p = BY_ID[id];
    if (!p || s.hidden[id]) return;
    const qty = s.cart[id], price = priceOf(s, id), mrp = Math.max(p.mrp, price);
    count += qty; itemTotal += qty * price; mrpTotal += qty * mrp;
    lines.push({ p, id, qty, price, mrp });
  });
  const free = itemTotal >= CFG.freeAt;
  const delivery = count && !free ? CFG.fee : 0;
  const handling = count ? CFG.handling : 0;
  const small = count && itemTotal < CFG.smallAt ? CFG.smallFee : 0;
  const coupon = s.coupons.find((c) => c.code === s.coupon && c.on && itemTotal >= c.min) || null;
  const couponOff = coupon ? coupon.off : 0;
  const tip = count ? s.tip : 0;
  return {
    lines, count, itemTotal, mrpTotal, free, gap: Math.max(0, CFG.freeAt - itemTotal), delivery, handling, small, coupon, couponOff, tip,
    total: itemTotal + delivery + handling + small - couponOff + tip,
    saved: mrpTotal - itemTotal + couponOff + (count && free ? CFG.fee : 0),
  };
}
export const payName = (pay) => ({ upi: 'UPI', saved: 'card', other: 'payment method', cash: 'cash' }[pay] || 'UPI');
export const unitCount = (o) => o.items.reduce((n, it) => n + (it.missing ? 0 : it.qty), 0);
export const findOrder = (s, id) => s.orders.find((o) => o.id === id);
export const latestOrder = (s) => s.orders[0] || null;
export const activeOrders = (s) => s.orders.filter((o) => o.stage !== 'delivered' && o.stage !== 'cancelled');

// What the customer sees for an order at a given moment.
export function orderView(o, now) {
  const st = o.stage;
  const cancelled = st === 'cancelled', delivered = st === 'delivered', scheduled = st === 'scheduled';
  const step = delivered ? 3 : st === 'out' ? 2 : st === 'placed' || scheduled ? 0 : 1;
  let p = 0;
  if (st === 'out') p = o.reached ? 1 : Math.min(0.97, Math.max(0, (now - o.at.out) / D.out));
  if (delivered) p = 1;
  const pre = D.placed + D.picking + D.packed + D.assigned, total = pre + D.out;
  const frac = delivered ? 1 : st === 'out' ? (pre + p * D.out) / total : scheduled ? 0 : Math.min((now - o.placedAt) / total, (pre / total) * 0.95);
  return {
    step, p, cancelled, delivered, scheduled, active: !cancelled && !delivered,
    eta: Math.max(1, Math.ceil(CFG.eta * (1 - frac))),
    label: cancelled ? 'Cancelled' : delivered ? 'Delivered' : scheduled ? 'Scheduled' : st === 'out' ? 'On the way' : st === 'placed' ? 'Order placed' : 'Packing',
    canCancel: st === 'placed' || scheduled,
  };
}

/* ---------- small helpers that change a draft ---------- */

function log(d, t, what, why) { d.log.unshift({ t, what, why }); d.log.length = Math.min(d.log.length, 40); }
function say(d, m) { if (!d.chat.some((x) => x.id === m.id)) d.chat.push(m); }
function setStage(d, o, stage, t) {
  o.stage = stage; o.at[stage] = t;
  if (stage === 'out') say(d, { id: o.id + ':out', t, from: 'bot', k: 'out', orderId: o.id });
}
function deliver(d, o, t) {
  setStage(d, o, 'delivered', t);
  o.reached = true;
  const cash = o.pay === 'cash' ? o.total : 0;
  d.trips.unshift({ id: o.id, t, pay: CFG.rider.payPerTrip, tip: o.tip, cash });
  d.riderCash += cash;
  say(d, { id: o.id + ':done', t, from: 'bot', k: 'delivered', orderId: o.id });
}
function askSwap(d, o, it, t) {
  const name = BY_ID[it.id].name, sub = SUBS[it.id];
  d.stock[it.id][0] = 0;
  log(d, t, name + ' marked unavailable', 'Picker could not find it, order ' + o.id + ', Main store');
  if (sub && !d.hidden[sub] && d.stock[sub][0] >= it.qty && !o.swap) {
    o.swap = { item: it.id, sub, state: 'asked', askedAt: t, qty: it.qty };
    say(d, { id: o.id + ':swap', t, from: 'bot', k: 'swap', orderId: o.id });
    return;
  }
  const amt = it.qty * it.price;
  it.missing = true; o.refund += amt; o.total -= amt;
  say(d, { id: o.id + ':miss:' + it.id, t, from: 'bot', k: 'text', text: `${name} sold out while we packed order #${o.id}. ${refundLine(o, amt)} The rest of your order is on schedule.` });
}
const refundLine = (o, amt) => (o.pay === 'cash' ? `Your cash to pay is now ${rupee(o.total)}.` : `${rupee(amt)} is on its way back to your ${payName(o.pay)}.`);
function resolveSwap(d, o, how, t) {
  const sw = o.swap;
  if (!sw || sw.state !== 'asked') return;
  const it = o.items.find((x) => x.id === sw.item), sub = BY_ID[sw.sub];
  let amt, text;
  if (how === 'accepted') {
    const np = Math.min(priceOf(d, sw.sub), it.price);
    amt = (it.price - np) * it.qty;
    it.was = it.id; it.id = sw.sub; it.price = np; it.mrp = Math.max(sub.mrp, np); it.picked = true;
    d.stock[sw.sub][0] = Math.max(0, d.stock[sw.sub][0] - it.qty);
    log(d, t, '−' + it.qty + ' ' + sub.name, 'Swap accepted in order ' + o.id + ', Main store');
    o.refund += amt; o.total -= amt;
    text = `Done. ${sub.name} are in your bag${amt ? ' and ' + refundLine(o, amt).replace(/^./, (c) => c.toLowerCase()) : '.'}`;
  } else {
    amt = it.price * it.qty; it.missing = true;
    o.refund += amt; o.total -= amt;
    text = (how === 'timeout' ? `No reply, so we left out the ${inText(sw.item)} and kept packing. ` : 'Done. ') + refundLine(o, amt) + ' The rest of your order is on schedule.';
  }
  sw.state = how; sw.at = t; sw.refund = amt;
  say(d, { id: o.id + ':swapdone', t, from: 'bot', k: 'text', text });
}
const pending = (o) => o.items.some((it) => !it.picked && !it.missing);

/* ---------- the autopilot: moves every open order along by itself ---------- */

function advance(d, o, now) {
  if (o.stage === 'delivered' || o.stage === 'cancelled' || o.stage === 'scheduled') return false;
  const before = JSON.stringify(o);
  // A stage's clock starts when the stage began, or later if autopilot or the rider came back after that.
  const base = Math.max(o.at[o.stage], d.autoSince || 0, o.stage === 'packed' ? d.riderSince || 0 : 0), el = now - base;
  if (o.stage === 'placed' && el >= D.placed) setStage(d, o, 'picking', base + D.placed);
  else if (o.stage === 'picking') {
    const slot = (D.picking - 1500) / o.items.length;
    o.items.forEach((it, i) => {
      if (it.picked || it.missing || el < (i + 1) * slot) return;
      if (o.swap && o.swap.item === it.id) return;
      if (SUBS[it.id] && !o.swap) askSwap(d, o, it, base + (i + 1) * slot); else it.picked = true;
    });
    if (o.swap && o.swap.state === 'asked' && now - Math.max(o.swap.askedAt, d.autoSince || 0) >= D.swapWait) resolveSwap(d, o, 'timeout', now);
    if (!pending(o) && el >= D.picking) setStage(d, o, 'packed', Math.max(base + D.picking, (o.swap && o.swap.at) || 0));
  } else if (o.stage === 'packed' && d.riderOnline && el >= D.packed) setStage(d, o, 'assigned', base + D.packed);
  else if (o.stage === 'assigned' && el >= D.assigned) setStage(d, o, 'out', base + D.assigned);
  else if (o.stage === 'out' && el >= D.out) deliver(d, o, base + D.out);
  return JSON.stringify(o) !== before;
}
export function tick(now = Date.now()) {
  const s = state;
  if (!s.auto || !activeOrders(s).length) return;
  const probe = JSON.parse(JSON.stringify(s));
  if (!probe.orders.some((o) => advance(probe, o, now))) return;
  update((d) => { d.orders.forEach((o) => advance(d, o, now)); });
}

/* ---------- customer actions ---------- */

export function setQty(id, n) {
  update((d) => {
    const max = avail(d, id).max;
    n = Math.max(0, Math.min(max, n));
    if (n) d.cart[id] = n; else delete d.cart[id];
  });
}
export const toggle = (key, id) => update((d) => { if (d[key][id]) delete d[key][id]; else d[key][id] = true; });
export const setCoupon = (code) => update((d) => { d.coupon = code; });
export const setTip = (v) => update((d) => { d.tip = d.tip === v ? 0 : v; });

export function placeOrder(pay, slot) {
  let id = null;
  update((d) => {
    const b = bill(d);
    if (!b.count || d.paused) return;
    const now = Date.now();
    id = 'PNC-' + d.seq++;
    const later = slot && slot !== 'now';
    d.orders.unshift({
      id, placedAt: now, stage: later ? 'scheduled' : 'placed', at: { placed: now, scheduled: now },
      items: b.lines.map((l) => ({ id: l.id, qty: l.qty, price: l.price, mrp: l.mrp })),
      itemTotal: b.itemTotal, mrpTotal: b.mrpTotal, delivery: b.delivery, handling: b.handling, small: b.small,
      couponOff: b.couponOff, couponCode: b.coupon ? b.coupon.code : '', tip: b.tip, total: b.total, refund: 0,
      pay, slot: slot || 'now', pin: String(1000 + Math.floor(Math.random() * 9000)), code: id.slice(-4),
      notes: Object.keys(d.notes).filter((k) => d.notes[k]), rating: 0,
    });
    b.lines.forEach((l) => { d.stock[l.id][0] = Math.max(0, d.stock[l.id][0] - l.qty); });
    log(d, now, 'Sale, order ' + id, plural(b.count, 'unit') + ' across ' + plural(b.lines.length, 'product') + ', Main store');
    say(d, { id: id + ':ok', t: now, from: 'bot', k: 'order', orderId: id, count: b.count, total: b.total, ids: b.lines.slice(0, 3).map((l) => l.id) });
    d.cart = {}; d.coupon = null; d.tip = 0; d.notes = {};
  });
  return id;
}
export function startNow(id) {
  update((d) => {
    const o = findOrder(d, id);
    if (!o || o.stage !== 'scheduled') return;
    const now = Date.now();
    o.slot = 'now'; o.placedAt = now; o.stage = 'placed'; o.at.placed = now;
  });
}
export function cancelOrder(id, by) {
  update((d) => {
    const o = findOrder(d, id);
    if (!o || o.stage === 'delivered' || o.stage === 'cancelled' || o.stage === 'out') return;
    const now = Date.now();
    o.items.forEach((it) => { if (!it.missing) d.stock[it.id][0] += it.qty; });
    log(d, now, 'Order ' + id + ' cancelled', 'Stock returned to shelves, Main store');
    setStage(d, o, 'cancelled', now);
    const back = o.pay === 'cash' ? 'Nothing was charged.' : `${rupee(o.total)} is on its way back to your ${payName(o.pay)}.`;
    say(d, { id: id + ':x', t: now, from: 'bot', k: 'text', text: `Order #${id} is cancelled${by === 'admin' ? ' by the store' : ''}. ${back}` });
  });
}
export const rateOrder = (id, n) => update((d) => { const o = findOrder(d, id); if (o) o.rating = n; });
export function reorder(id) {
  update((d) => {
    const o = findOrder(d, id);
    if (!o) return;
    o.items.forEach((it) => {
      const pid = it.was || it.id;
      if (d.hidden[pid]) return;
      const max = avail(d, pid).max;
      if (max > 0) d.cart[pid] = Math.min(max, (d.cart[pid] || 0) + it.qty);
    });
  });
}
export function answerSwap(id, how) {
  update((d) => {
    const o = findOrder(d, id);
    if (!o || !o.swap || o.swap.state !== 'asked') return;
    const now = Date.now();
    d.chat.push({ id: 'me' + now, t: now, from: 'me', k: 'text', text: how === 'accepted' ? 'Accept swap' : 'Refund instead' });
    resolveSwap(d, o, how, now + 600);
  });
}
export function reportIssue(id, reason) {
  update((d) => {
    const now = Date.now();
    d.issues.unshift({ id, reason, t: now });
    say(d, { id: id + ':issue' + now, t: now, from: 'bot', k: 'text', text: `We have your report on order #${id}: ${reason.toLowerCase()}. A person from our support team will reply here shortly.` });
  });
}

/* ---------- WhatsApp bot ---------- */

export function chatSend(text) {
  update((d) => {
    const now = Date.now(), o = latestOrder(d), name = CFG.customer.name;
    const me = (t) => d.chat.push({ id: 'me' + now, t: now, from: 'me', k: 'text', text: t });
    const bot = (t, extra) => d.chat.push({ id: 'bot' + now, t: now + 900, from: 'bot', k: 'text', text: t, ...extra });
    me(text);
    const q = text.trim().toLowerCase();
    if (o && o.swap && o.swap.state === 'asked' && /accept|swap|yes/.test(q)) { resolveSwap(d, o, 'accepted', now + 900); return; }
    if (o && o.swap && o.swap.state === 'asked' && /refund|no/.test(q)) { resolveSwap(d, o, 'refunded', now + 900); return; }
    if (/where|track|status/.test(q)) {
      if (!o) bot('You have no open order right now. Open the app to start one.');
      else {
        const v = orderView(o, now);
        bot(v.delivered ? `Order #${o.id} was delivered at ${fmtTime(o.at.delivered)}.` : v.cancelled ? `Order #${o.id} was cancelled.` : v.step === 2 ? `${CFG.rider.name} is about ${plural(v.eta, 'minute')} away with order #${o.id}.` : `Order #${o.id} is being packed at ${CFG.store}. It should reach you in about ${plural(v.eta, 'minute')}.`, { link: 'track' });
      }
    } else if (/great|okay|good|bad/.test(q) && o && o.stage === 'delivered') {
      o.rating = /great|good/.test(q) ? 5 : 3;
      bot(`Thank you, ${name}. ${CFG.tagline.replace('!', '.')} What would you like to do next?`);
    } else if (/problem|wrong|missing|damaged/.test(q)) {
      bot(`Sorry about that, ${name}. Tell us what went wrong and add a photo. A person from our support team will reply right here.`);
    } else if (/^not now/.test(q)) {
      bot('No problem. Your regulars are saved whenever you need them.');
    } else if (/regular|reorder|usual/.test(q)) {
      REGULARS.forEach((id) => { if (!d.hidden[id] && avail(d, id).max > 0 && !d.cart[id]) d.cart[id] = 1; });
      d.chat.push({ id: 'bot' + now, t: now + 900, from: 'bot', k: 'basket' });
    } else if (/fresh|today|best/.test(q)) {
      const picks = ['tomato', 'banana', 'strawberry'].filter((id) => !d.hidden[id] && d.stock[id][0] > 0);
      bot(picks.length ? 'Fresh on the shelf today: ' + picks.map((id) => `${inText(id)} ${rupee(priceOf(d, id))}`).join(', ') + '. Open the app to add them to your cart.' : 'The shelves are being restocked. Check the app in a little while.', { link: 'home' });
    } else if (/person|agent|human|support|help/.test(q)) {
      bot('Connecting you to our support team. A person will reply here in a moment.');
    } else if (/invoice|bill|gst/.test(q)) {
      bot(o && o.stage === 'delivered' ? 'Your GST invoice is attached to the Delivered message, and it stays in your order history.' : o && o.stage === 'cancelled' ? `Order #${o.id} was cancelled, so it has no invoice. Invoices for delivered orders stay in your order history.` : 'Your GST invoice is created at handover. It will arrive here as soon as your order is delivered.');
    } else if (/stop/.test(q)) {
      bot('You will not get order updates here any more. Reply START to switch them back on.');
    } else bot('I can track your order, reorder your regulars, share what is fresh today or bring in a person. Pick one below.');
  });
}

/* ---------- store and rider actions (used when autopilot is off) ---------- */

export const setAuto = (on) => update((d) => { d.auto = on; d.autoSince = Date.now(); });
export const setPaused = (on) => update((d) => { d.paused = on; });
export const setRiderOnline = (on) => update((d) => { d.riderOnline = on; if (on) d.riderSince = Date.now(); });
const withOrder = (id, fn) => update((d) => { const o = findOrder(d, id); if (o) fn(d, o, Date.now()); });
export const startPicking = (id) => withOrder(id, (d, o, t) => { if (o.stage === 'placed') setStage(d, o, 'picking', t); });
export const pickItem = (id, itemId) => withOrder(id, (d, o) => { const it = o.items.find((x) => x.id === itemId); if (it && !it.missing) it.picked = !it.picked; });
export const missItem = (id, itemId) => withOrder(id, (d, o, t) => { const it = o.items.find((x) => x.id === itemId); if (it && !it.picked && !it.missing) askSwap(d, o, it, t); });
export const swapTimeout = (id) => withOrder(id, (d, o, t) => resolveSwap(d, o, 'timeout', t));
export const markPacked = (id) => withOrder(id, (d, o, t) => { if (o.stage === 'picking' && !pending(o)) setStage(d, o, 'packed', t); });
export const riderAccept = (id) => withOrder(id, (d, o, t) => { if (o.stage === 'packed') setStage(d, o, 'assigned', t); });
export const riderDecline = (id) => withOrder(id, (d, o, t) => { o.declinedAt = t; });
export const riderAtStore = (id) => withOrder(id, (d, o) => { o.atStore = true; });
export function riderPickup(id, code) {
  let ok = false;
  withOrder(id, (d, o, t) => { if (o.stage === 'assigned' && String(code) === o.code) { setStage(d, o, 'out', t); ok = true; } });
  return ok;
}
export const riderReached = (id) => withOrder(id, (d, o) => { if (o.stage === 'out') o.reached = true; });
export function riderDeliver(id, pin) {
  let ok = false;
  withOrder(id, (d, o, t) => { if (o.stage === 'out' && String(pin) === o.pin) { deliver(d, o, t); ok = true; } });
  return ok;
}

/* ---------- admin actions ---------- */

export function toggleHidden(id) {
  update((d) => {
    const now = Date.now();
    if (d.hidden[id]) delete d.hidden[id]; else { d.hidden[id] = true; delete d.cart[id]; }
    log(d, now, BY_ID[id].name + (d.hidden[id] ? ' hidden from the app' : ' back on sale'), 'Availability, all stores, by you');
  });
}
export function inward(id, store, n) {
  update((d) => {
    d.stock[id][store] += n;
    log(d, Date.now(), '+' + n + ' ' + BY_ID[id].name, 'Stock inward, ' + CFG.stores[store] + ' store, by you');
  });
}
export function writeOff(id, store, n) {
  update((d) => {
    n = Math.min(n, d.stock[id][store]);
    d.stock[id][store] -= n;
    log(d, Date.now(), '−' + n + ' ' + BY_ID[id].name, 'Adjustment for expiry, ' + CFG.stores[store] + ' store, by you');
  });
}
export function setPrice(id, value) {
  update((d) => {
    const p = BY_ID[id], v = Math.round(Number(value));
    if (!v || v < 1) return;
    if (v === p.price) delete d.price[id]; else d.price[id] = v;
    log(d, Date.now(), p.name + ' now ' + rupee(v), 'Price change, all stores, by you');
  });
}
export function saveCoupon(c) {
  update((d) => {
    const code = String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    const off = Math.round(Number(c.off)), min = Math.round(Number(c.min)) || 0;
    if (!code || !off || off < 1) return;
    d.coupons = d.coupons.filter((x) => x.code !== code);
    d.coupons.unshift({ code, off, min, on: true });
  });
}
export const toggleCoupon = (code) => update((d) => { const c = d.coupons.find((x) => x.code === code); if (c) c.on = !c.on; });
export const removeCoupon = (code) => update((d) => { d.coupons = d.coupons.filter((x) => x.code !== code); if (d.coupon === code) d.coupon = null; });
