/* Muons reaching plates in a tunnel. Metres, days, g/cm³. Rock length × density × 100 = grammage in g/cm². Flux and range come from flux.js */
import * as F from './flux.js';
import { LENGTH } from './profile.js';
import { ground, rail, around, PEAK } from './ground.js';
import { rockAt, NT } from './rock.js';
export { LENGTH, ground, rail, around }; export const CROWN = 6.4;                 // roof of the tunnel above the rails
/* table of ln(intensity) against ln(grammage) and cosθ */
const NX = 90, NC = 24, X0 = Math.log(100), X1 = Math.log(2e6), TAB = new Float64Array(NX * NC); let ready = false;
function table() { for (let i = 0; i < NX; i++) for (let j = 0; j < NC; j++) TAB[i * NC + j] = Math.log(1e-40 + (F.through(Math.exp(X0 + (X1 - X0) * i / (NX - 1)), .02 + .98 * j / (NC - 1)) || 0)); ready = true; }
export function flux(X, c) { if (!ready) table(); const a = Math.max(0, Math.min(NX - 1.001, (Math.log(Math.max(X, 1)) - X0) / (X1 - X0) * (NX - 1))), b = Math.max(0, Math.min(NC - 1.001, (c - .02) / .98 * (NC - 1))), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = i * NC + j; return Math.exp((TAB[q] * (1 - u) + TAB[q + NC] * u) * (1 - v) + (TAB[q + 1] * (1 - u) + TAB[q + NC + 1] * u) * v); }
/* follow a straight line up from the tunnel through the real ground, on both sides. P gets the metres in each kind of rock, L is all of it, top is how far up the line first comes out. A line can come out in a valley and go into the next hill, so it is followed until nothing is above it */
export function trace(x, z0, tx, ty, c, P, o = 0) {
  let z = CROWN, L = 0, top = 0, out = 0; const flat = Math.hypot(tx, ty) < .7;
  while (z0 + z < PEAK) { const h = z < 60 ? 4 : z < 200 ? 6 : 10, m = z + h / 2, X = x + tx * m, g = around(X, ty * m), f = Math.max(0, Math.min(1, (g - z0 - m) / h + .5)); if (f) { const l = f * h / c; L += l; P[o + rockAt(X, z0 + m, g)] += l; out = 0; } else out += h; if (f < 1 && !top) top = z + f * h; if (flat && out > 40) break; z += h; }
  return { L, top: top || z };
}
/* the directions one set can see, all the way round. Two flat square plates of side a, a gap g apart */
const NR = 26, NP = 20, RMAX = 3.2;
export function setAt(x, a, g) {
  const rays = [], z0 = rail(x), D = g / 100, A = a / 100;
  for (let i = 0; i < NR; i++) { const r0 = RMAX * (i / NR) ** 1.7, r1 = RMAX * ((i + 1) / NR) ** 1.7, r = (r0 + r1) / 2, c = 1 / Math.hypot(1, r); for (let k = 0; k < NP; k++) { const f = (k + .5) / NP * 2 * Math.PI, tx = r * Math.cos(f), ty = r * Math.sin(f), area = Math.max(0, A - D * Math.abs(tx)) * Math.max(0, A - D * Math.abs(ty)) * 1e4; if (!area) continue;
    const P = new Float32Array(NT), { L, top } = trace(x, z0, tx, ty, c, P); rays.push({ tx, ty, c, P, L, top, w: area * c * r * (r1 - r0) * 2 * Math.PI / NP * c ** 3 * 86400 }); } }
  return { x, z0, rays };
}
/* rock is either one density (a number) or a list with a density for each kind of rock. Metres × density along a ray */
export const gram = (y, D) => { if (typeof D === 'number') return y.L * D; let s = 0; for (let k = 0; k < NT; k++) s += y.P[k] * D[k]; return s; };
/* ---------- holes of any shape ----------
   x along the tunnel, z above the rails, y to the side. w long, t tall, q across, all in metres. a is a tilt in degrees. 'round' is an egg shape. 'box' and 'draw' are an outline in the cut face, stretched q metres across */
export const FILLS = [0, 1, 2];                            // g/cm³ of air, water, loose rock
export function outline(h) { const a = h.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), p = h.shape === 'draw' ? h.pts.map(([x, z]) => [x * h.w, z * h.t]) : h.shape === 'box' ? [[-h.w / 2, -h.t / 2], [h.w / 2, -h.t / 2], [h.w / 2, h.t / 2], [-h.w / 2, h.t / 2]] : Array.from({ length: 48 }, (_, i) => [Math.cos(i / 24 * Math.PI) * h.w / 2, Math.sin(i / 24 * Math.PI) * h.t / 2]); return p.map(([x, z]) => [x * c - z * s, x * s + z * c]); }
export function reach(h) { const p = outline(h), X = p.map(q => q[0]), Z = p.map(q => q[1]); return { l: Math.min(...X), r: Math.max(...X), b: Math.min(...Z), t: Math.max(...Z) }; }
/* [height range, ...] where a ray is inside the hole. side is +1 or -1, to look at the mirror image */
export function inside(ray, set, h, side = 1) {
  const X = h.x - set.x, Z = h.z + rail(h.x) - set.z0, ty = ray.ty * side, lo = CROWN, hi = ray.top ?? CROWN + ray.L * ray.c, out = [], put = (a, b) => { a = Math.max(a, lo); b = Math.min(b, hi); if (b > a) out.push([a, b]); };
  if (h.shape === 'round') { const g = h.a * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), A = 2 / h.w, B = 2 / h.q, C = 2 / h.t, d = [(ray.tx * c + s) * A, ty * B, (-ray.tx * s + c) * C], p = [(-X * c - Z * s) * A, -h.y * B, (X * s - Z * c) * C], a = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, b = d[0] * p[0] + d[1] * p[1] + d[2] * p[2], e = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - 1, q = b * b - a * e; if (q > 0) put((-b - Math.sqrt(q)) / a, (-b + Math.sqrt(q)) / a); return out; }
  let y0 = -1e9, y1 = 1e9; if (Math.abs(ty) < 1e-9) { if (Math.abs(h.y) > h.q / 2) return out; } else { y0 = (h.y - h.q / 2) / ty; y1 = (h.y + h.q / 2) / ty; if (y0 > y1) [y0, y1] = [y1, y0]; } if (y1 < lo || y0 > hi) return out;
  const p = h.edge ||= outline(h), cut = []; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], a = u[0] + X - ray.tx * (u[1] + Z), b = v[0] + X - ray.tx * (v[1] + Z); if (a > 0 !== b > 0) cut.push(u[1] + Z + (v[1] - u[1]) * a / (a - b)); } cut.sort((a, b) => a - b); for (let i = 0; i + 1 < cut.length; i += 2) put(Math.max(cut[i], y0), Math.min(cut[i + 1], y1)); return out;
}
/* muons a day. A hole takes away rock and puts its filling there instead */
export function rate(set, D, holes = []) { let s = 0; const near = holes.filter(h => { const e = h.ext ||= reach(h); return Math.abs(h.x - set.x) < Math.max(-e.l, e.r) + (RMAX + .1) * (h.z + e.t); }); for (const y of set.rays) { const G = gram(y, D); if (!near.length) { s += y.w * flux(G * 100, y.c); continue; } { let X = G; for (const h of near) for (const [a, b] of inside(y, set, h)) { const m = (a + b) / 2; X -= (b - a) / y.c * ((typeof D === 'number' ? D : D[rockAt(set.x + y.tx * m, set.z0 + m, around(set.x + y.tx * m, y.ty * m))]) - FILLS[h.fill]); } s += y.w * flux(Math.max(0, X) * 100, y.c); } } return s; }
/* false hits. Gamma rays from the rock hit each plate g times a second. Two unrelated hits within the time window w (ns) look like one muon: 2·w·g² a second */
export const fakes = (g, w) => 2 * w * 1e-9 * g * g * 86400;                       // a day
/* half-width (as tanθ along the tunnel) that holds 80% of what the set counts */
export function spread(set, rho) { const v = set.rays.map(y => [Math.abs(y.tx), y.w * flux(gram(y, rho) * 100, y.c)]).sort((a, b) => a[0] - b[0]), T = v.reduce((s, q) => s + q[1], 0); let s = 0; for (const [t, w] of v) { s += w; if (s > .8 * T) return t; } return RMAX; }
/* rate at five densities, so any density in between (and the density behind a count) can be read off quickly */
export const RHO = [1.4, 1.9, 2.4, 2.9, 3.4];
export const ladder = set => RHO.map(r => Math.log(rate(set, r)));
const cell = (v, A) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return i; };
export function atRho(lad, rho) { const x = Math.log(rho), X = RHO.map(Math.log), i = Math.min(2, cell(rho, RHO)), [a, b, c] = [X[i], X[i + 1], X[i + 2]]; return Math.exp(lad[i] * (x - b) * (x - c) / ((a - b) * (a - c)) + lad[i + 1] * (x - a) * (x - c) / ((b - a) * (b - c)) + lad[i + 2] * (x - a) * (x - b) / ((c - a) * (c - b))); }
export function rhoFrom(lad, rate) { let lo = .7, hi = 5; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; atRho(lad, m) > rate ? lo = m : hi = m; } return (lo + hi) / 2; }
