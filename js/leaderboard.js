// Top-100 "total potatoes picked" scoreboard.
//
// Without a server there is no shared board, so by default the other 99 pickers
// are simulated rivals: names and scores are generated from a fixed seed and
// grow with real time. They are the same for every player on a given day.
//
// To use a real shared board, set LEADERBOARD.apiUrl to an endpoint that supports:
//   GET  {apiUrl}?limit=100            -> [{ name, total }, ...] sorted descending
//   POST {apiUrl}  { id, name, total } -> 204
// When the request fails the game falls back to the simulated board.
import { rng } from './util.js?v=76';

export const LEADERBOARD = { apiUrl: null };

const FIRST = ['Spud', 'Tater', 'Farmer', 'Dirty', 'Lucky', 'Old', 'Big', 'Tiny', 'Mash', 'Crispy', 'Muddy', 'Hasty', 'Captain', 'Granny', 'Sir'];
const SECOND = ['Mcgee', 'Digger', 'Barnes', 'Tuber', 'Jones', 'Hoe', 'Fries', 'Boots', 'Russet', 'Yam', 'Gold', 'Overall', 'Patch', 'Harvest', 'Bucket'];
const SUFFIX = ['Jr', 'Sr', 'of the Hills', 'the Bold', 'of Spud Creek', 'the Quick', 'from the Valley', 'the Green'];
const EPOCH = Date.UTC(2025, 0, 1);

export function simulatedRivals(now = Date.now()) {
  const days = Math.max(0, (now - EPOCH) / 864e5);
  const r = rng('spudillion-rivals-v1');
  const out = [];
  for (let i = 0; i < 99; i++) {
    // (same random calls as before so every rival keeps their score)
    let name = `${FIRST[Math.floor(r() * FIRST.length)]} ${SECOND[Math.floor(r() * SECOND.length)]}${r() < 0.4 ? ' ' + SUFFIX[Math.floor(r() * 99) % SUFFIX.length] : ''}`;
    for (let k = 2; out.some((o) => o.name === name); k++) name = name.replace(/ (II|III|IV|V|VI)$/, '') + ' ' + ['', '', 'II', 'III', 'IV', 'V', 'VI'][Math.min(k, 6)];
    const base = Math.pow(10, 3 + 7 * Math.pow(r(), 0.8));
    const slope = 0.02 + r() * 0.06;
    out.push({ name, total: Math.floor(base * (1 + days * slope)), rival: true });
  }
  return out;
}

export async function loadBoard(player, now = Date.now()) {
  let rows = null, real = false;
  if (LEADERBOARD.apiUrl) {
    try {
      const res = await fetch(`${LEADERBOARD.apiUrl}?limit=100`);
      if (res.ok) { rows = (await res.json()).map((r) => ({ name: String(r.name).slice(0, 20), total: Number(r.total) || 0 })); real = true; }
    } catch (e) { rows = null; }
  }
  if (!rows) rows = simulatedRivals(now);
  const all = [...rows, { name: player.name, total: Math.floor(player.total), me: true }].sort((a, b) => b.total - a.total);
  const rank = all.findIndex((r) => r.me) + 1;
  return { top: all.slice(0, 100).map((r, i) => ({ ...r, rank: i + 1 })), rank, me: all[rank - 1], simulated: !real };
}

export async function submitScore(id, name, total) {
  if (!LEADERBOARD.apiUrl) return;
  try {
    await fetch(LEADERBOARD.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, name, total: Math.floor(total) }) });
  } catch (e) { /* offline, try again later */ }
}
