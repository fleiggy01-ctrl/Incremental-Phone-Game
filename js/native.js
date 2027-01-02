// Android and iOS app integration (Capacitor). Everything here is a no-op in a normal browser.
// Plugins are reached through window.Capacitor.Plugins, which the native app injects,
// so the web build needs no extra JavaScript.
import { G } from './state.js?v=87';

const C = typeof window !== 'undefined' ? window.Capacitor : null;
export const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
const P = isNative ? C.Plugins : {};

// 'ios' | 'android' | 'web', read when called so it follows whatever Capacitor reports.
export function platform() {
  try {
    const p = C && C.getPlatform && C.getPlatform();
    return p === 'ios' || p === 'android' ? p : 'web';
  } catch (e) { return 'web'; }
}
export const isIOS = () => platform() === 'ios';

const quiet = (p) => { if (p && p.catch) p.catch(() => {}); };

// ---------- vibration ----------
// kind: 'tick' (tabs and switches), 'light' (dig), 'medium' (coin, purchase),
// 'heavy' (big moments), 'milestone' (new farm, new tool: a firm pattern), 'denied' (a soft double buzz)
const PATTERNS = { tick: 5, light: 8, medium: 20, heavy: 40, milestone: [30, 50, 30, 50, 60], denied: [10, 70, 10] };
let lastTick = 0;
export function buzz(kind = 'light') {
  if (!G.s.settings.haptics) return;
  if (kind === 'tick') { const now = Date.now(); if (now - lastTick < 60) return; lastTick = now; }
  if (isNative && P.Haptics) {
    const H = P.Haptics;
    if (kind === 'milestone') quiet(H.notification({ type: 'SUCCESS' }));
    else if (kind === 'denied') { quiet(H.impact({ style: 'LIGHT' })); setTimeout(() => quiet(H.impact({ style: 'LIGHT' })), 80); }
    else quiet(H.impact({ style: kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT' }));
  } else if (navigator.vibrate) {
    try { navigator.vibrate(PATTERNS[kind] || 8); } catch (e) { /* not allowed */ }
  }
}

// ---------- system bars (immersive mode) ----------
export function applySystemBars() {
  if (!isNative || !P.SystemBars) return;
  quiet(G.s.settings.immersive ? P.SystemBars.hide() : P.SystemBars.show());
}

// ---------- lifecycle and back button ----------
// handlers: { onPause(), onResume(), onBack() -> true if it handled the press }
export function initNative(handlers) {
  if (!isNative) return;
  document.documentElement.classList.add('native');
  applySystemBars();
  if (P.App) {
    // Android only: iPhones have no back button (and iOS apps must not close themselves)
    if (platform() === 'android') quiet(P.App.addListener('backButton', () => {
      if (handlers.onBack && handlers.onBack()) return;
      // nothing left to close: go to the home screen but keep the game in memory
      quiet(P.App.minimizeApp());
    }));
    quiet(P.App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) { applySystemBars(); handlers.onResume && handlers.onResume(); }
      else if (handlers.onPause) handlers.onPause();
    }));
  }
}

// ---------- in-app review ----------
// Asked after a happy moment, at most once every 120 days. Google decides whether it shows.
// Android only: InAppReview is our own Play Core plugin (android/.../InAppReviewPlugin.java). On iOS it
// does not exist, so this does nothing; a StoreKit (SKStoreReviewController) plugin can be added later.
export function askForReview() {
  if (!isNative || platform() !== 'android' || !P.InAppReview) return;
  const now = Date.now();
  if (now - (G.s.reviewAsked || 0) < 120 * 864e5) return;
  G.s.reviewAsked = now;
  quiet(P.InAppReview.request());
}
