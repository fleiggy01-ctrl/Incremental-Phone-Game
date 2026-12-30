// Android app integration (Capacitor). Everything here is a no-op in a normal browser.
// Plugins are reached through window.Capacitor.Plugins, which the native app injects,
// so the web build needs no extra JavaScript.
import { G } from './state.js?v=43';

const C = typeof window !== 'undefined' ? window.Capacitor : null;
export const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
const P = isNative ? C.Plugins : {};

const quiet = (p) => { if (p && p.catch) p.catch(() => {}); };

// ---------- vibration ----------
// kind: 'light' (dig), 'medium' (coin, purchase), 'heavy' (big moments)
export function buzz(kind = 'light') {
  if (!G.s.settings.haptics) return;
  if (isNative && P.Haptics) {
    quiet(P.Haptics.impact({ style: kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT' }));
  } else if (navigator.vibrate) {
    try { navigator.vibrate(kind === 'heavy' ? 40 : kind === 'medium' ? 20 : 8); } catch (e) { /* not allowed */ }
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
    quiet(P.App.addListener('backButton', () => {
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

// ---------- Google Play in-app review ----------
// Asked after a happy moment, at most once every 120 days. Google decides whether it shows.
export function askForReview() {
  if (!isNative || !P.InAppReview) return;
  const now = Date.now();
  if (now - (G.s.reviewAsked || 0) < 120 * 864e5) return;
  G.s.reviewAsked = now;
  quiet(P.InAppReview.request());
}
