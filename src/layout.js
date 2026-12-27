// Shape of the whole mountain: winding trail, climbing route, flat terraces. No dependencies.
export const bearing = (deg) => ((deg - 90) * Math.PI) / 180;
export const trailR = (a) => 420 + 45 * Math.sin(3 * a + 1) + 25 * Math.sin(5 * a) + 12 * Math.sin(9 * a + 2);
export const trailPoint = (a, off = 0) => { const r = trailR(a) + off; return { x: Math.cos(a) * r, z: Math.sin(a) * r }; };
export const trailGap = (x, z) => Math.abs(Math.hypot(x, z) - trailR(Math.atan2(z, x)));
export const TRAIL_LENGTH = (() => {
  let len = 0, p = trailPoint(0);
  for (let i = 1; i <= 720; i++) { const q = trailPoint((i / 720) * Math.PI * 2); len += Math.hypot(q.x - p.x, q.z - p.z); p = q; }
  return len;
})();

export const CLIMB = bearing(115);
const at = (r, side, h) => ({ x: Math.cos(CLIMB) * r - Math.sin(CLIMB) * side, z: Math.sin(CLIMB) * r + Math.cos(CLIMB) * side, h });

export const SUMMIT = { ...at(0, 0, 104), r: 36 };
export const TERRACE = { ...at(58, 0, 92), r: 24 };
export const UPPER = { ...at(98, 14, 78), r: 20 };
export const MACHI = { ...at(268, 6, 36), r: 42 };
export const PADS = [MACHI, UPPER, TERRACE, SUMMIT];
export const STATION_LOW = at(252, 24, MACHI.h);
export const STATION_UP = at(100, 22, UPPER.h);

// stairs and road from the trail up to the temple
export const CLIMB_PATH = [
  at(trailR(CLIMB), 0, 0.15), at(380, -14, 8), at(335, 8, 24), at(305, 4, MACHI.h), at(234, 0, MACHI.h),
  at(200, -20, 46), at(165, 6, 58), at(135, -8, 68), at(110, 8, UPPER.h), at(88, 8, UPPER.h),
  at(76, -4, TERRACE.h), at(48, 0, TERRACE.h), at(33, 0, SUMMIT.h), at(14, 0, SUMMIT.h)
];

/** Closest point on a polyline: distance and interpolated height. */
export function nearPath(pts, x, z) {
  let best = 1e9, h = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d < best) { best = d; h = a.h + (b.h - a.h) * t; }
  }
  return { d: best, h };
}
