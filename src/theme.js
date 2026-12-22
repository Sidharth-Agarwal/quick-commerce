// Light and dark theme. The choice is kept on this device and shared by every open tab;
// until someone picks one, the app follows the device setting.
import { useState, useEffect } from '../vendor/preact-htm.js';

const KEY = 'pnc-demo-theme';
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const read = () => {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system'; } catch (e) { return 'system'; }
};
let pref = read();
const subs = new Set();

export const themeNow = () => (pref === 'system' ? (mq && mq.matches ? 'dark' : 'light') : pref);

function apply() {
  const t = themeNow();
  document.documentElement.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = t === 'dark' ? '#04080B' : '#1C2A36';
  subs.forEach((fn) => fn());
}

// next is 'light', 'dark' or 'system'
export function setTheme(next) {
  pref = next === 'light' || next === 'dark' ? next : 'system';
  try { if (pref === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, pref); } catch (e) { /* private mode: the choice lasts for this visit */ }
  apply();
}

export function useTheme() {
  const [, bump] = useState(0);
  useEffect(() => { const fn = () => bump((n) => n + 1); subs.add(fn); return () => subs.delete(fn); }, []);
  return { pref, now: themeNow() };
}

if (mq) { if (mq.addEventListener) mq.addEventListener('change', apply); else mq.addListener(apply); }
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { pref = read(); apply(); } });
apply();
