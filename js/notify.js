// Reminders (Android app only, off until the player turns them on in Settings).
// They are scheduled on the phone itself when the game goes to the background and cancelled when it comes back:
// nothing is sent to a server and no data leaves the phone. At most two are waiting at any time, and none
// arrive at night (21:00-8:00 local time moves them to 8:00).
import { isNative } from './native.js?v=78';
import { t } from './i18n.js?v=78';

const LN = () => (isNative && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
export const notifyAvailable = () => !!LN();
const IDS = [101, 102];
const quiet = (at) => {
  const d = new Date(at), h = d.getHours();
  if (h >= 8 && h < 21) return at;
  if (h >= 21) d.setDate(d.getDate() + 1);
  d.setHours(8, 0, 0, 0);
  return d.getTime();
};

// Asks Android for permission (Android 13 and later show a prompt). Resolves true if reminders can be shown.
export async function askPermission() {
  const p = LN();
  if (!p) return false;
  try {
    let r = await p.checkPermissions();
    if (r.display !== 'granted') r = await p.requestPermissions();
    return r.display === 'granted';
  } catch (e) { return false; }
}

export async function cancelReminders() {
  const p = LN();
  if (!p) return;
  try { await p.cancel({ notifications: IDS.map((id) => ({ id })) }); } catch (e) { /* nothing scheduled */ }
}

// list: [{ at: ms, title, body }] in English; translated here into the game's language.
export async function scheduleReminders(list) {
  const p = LN();
  if (!p) return;
  await cancelReminders();
  const now = Date.now();
  const items = list.filter((n) => n && n.at > now + 10 * 60e3).slice(0, IDS.length)
    .map((n, i) => ({ id: IDS[i], title: t(n.title), body: t(n.body), schedule: { at: new Date(quiet(n.at)), allowWhileIdle: true } }));
  if (!items.length) return;
  try { await p.schedule({ notifications: items }); } catch (e) { /* the player turned them off in Android settings */ }
}
