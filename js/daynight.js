// Day and night by the phone's clock: a warm tint at dawn and dusk, a soft blue night with lit
// farmhouse windows, glowing lanterns and fireflies. Purely decorative (Settings can switch it off).
// The night tint is kept light so the field stays easy to read.

// For testing: window.__spud.hour = 22 forces a time of day.
export const clockHour = (now = new Date()) => (typeof window !== 'undefined' && window.__spud && typeof window.__spud.hour === 'number' ? window.__spud.hour : now.getHours() + now.getMinutes() / 60);
const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
// night: 0 by day, 1 at night (dusk 19:00-20:30, dawn 5:00-6:30). warm: dawn and dusk glow.
export function dayPhase(h = clockHour()) {
  const night = h >= 12 ? ramp(h, 19, 20.5) : 1 - ramp(h, 5, 6.5);
  const warm = Math.max(0, 1 - Math.abs(h - 18.6) / 1.4) + Math.max(0, 1 - Math.abs(h - 6.2) / 1.2);
  return { night, warm: Math.min(1, warm) };
}

// lit windows and lanterns, with a soft glow around them
function drawLights(c, t, night, lights) {
  for (const [x, y, lw, lh, kind] of lights) {
    const flick = kind === 'lamp' ? 0.85 + 0.15 * Math.sin(t * 9 + x) : 1;
    c.fillStyle = `rgba(255,210,110,${(0.16 * night * flick).toFixed(3)})`;
    c.fillRect(x - 2, y - 2, lw + 4, lh + 4);
    c.fillStyle = `rgba(255,220,120,${(0.10 * night * flick).toFixed(3)})`;
    c.fillRect(x - 4, y - 1, lw + 8, lh + 2);
    if (kind === 'win') {
      c.fillStyle = `rgba(255,214,110,${(0.9 * night).toFixed(3)})`;
      c.fillRect(x, y, 3, 3); c.fillRect(x + 4, y, 3, 3); c.fillRect(x, y + 4, 3, 3); c.fillRect(x + 4, y + 4, 3, 3);
    } else {
      c.fillStyle = `rgba(255,236,150,${(0.95 * night * flick).toFixed(3)})`;
      c.fillRect(x, y, lw, lh);
    }
  }
}
let layer = null;
function lightLayer(cv) {
  if (!layer) layer = document.createElement('canvas');
  if (layer.width !== cv.width || layer.height !== cv.height) { layer.width = cv.width; layer.height = cv.height; }
  return layer;
}

const flies = Array.from({ length: 12 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6, s: 0.5 + Math.random() }));

// Draws over the farm (game units; ctx already translated). lights: [[x, y, w, h, kind]] from houseLights().
// bounds: the visible area { x0, x1, y0, y1 }.
// occlude(c): optional; draws whatever stands in front of the farmhouse (the farmer). Its shape is cut out
// of the window glow, so the lit windows stay behind the farmer instead of shining over them.
export function drawDayNight(c, t, phase, lights, bounds, occlude = null) {
  const { night, warm } = phase;
  const w = bounds.x1 - bounds.x0, h = bounds.y1 - bounds.y0;
  if (warm > 0.01) { c.fillStyle = `rgba(255,150,70,${(0.10 * warm).toFixed(3)})`; c.fillRect(bounds.x0, bounds.y0, w, h); }
  if (night < 0.01) return;
  c.fillStyle = `rgba(18,28,78,${(0.3 * night).toFixed(3)})`;
  c.fillRect(bounds.x0, bounds.y0, w, h);
  if (lights.length) {
    if (occlude) {
      const L = lightLayer(c.canvas), lc = L.getContext('2d');
      lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, L.width, L.height);
      lc.setTransform(c.getTransform()); lc.imageSmoothingEnabled = false;
      drawLights(lc, t, night, lights);
      lc.globalCompositeOperation = 'destination-out'; occlude(lc); lc.globalCompositeOperation = 'source-over';
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L, 0, 0); c.restore();
    } else drawLights(c, t, night, lights);
  }
  // fireflies drifting over the grass, blinking slowly
  if (night > 0.5) {
    for (const f of flies) {
      const x = bounds.x0 + ((f.x * w + Math.sin(t * 0.3 * f.s + f.p) * 18) % w + w) % w;
      const y = bounds.y0 + ((f.y * h + Math.cos(t * 0.25 * f.s + f.p) * 12) % h + h) % h;
      const a = Math.max(0, Math.sin(t * 1.3 * f.s + f.p)) * (night - 0.5) * 2;
      if (a < 0.05) continue;
      c.fillStyle = `rgba(220,255,120,${a.toFixed(3)})`;
      c.fillRect(Math.round(x), Math.round(y), 1, 1);
      c.fillStyle = `rgba(220,255,120,${(a * 0.3).toFixed(3)})`;
      c.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); c.fillRect(Math.round(x), Math.round(y) - 1, 1, 3);
    }
  }
}
