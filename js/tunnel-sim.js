/* Muons reaching plates in a tunnel. Metres, days, g/cm³. Rock length × density × 100 = grammage in g/cm². Flux and range come from flux.js */
import * as F from './flux.js';
import { STEP, GROUND, RAIL, LENGTH } from './profile.js';
export { LENGTH }; export const CROWN = 6.4;                 // roof of the tunnel above the rails
export function ground(x) { const i = Math.max(0, Math.min(GROUND.length - 1.001, x / STEP)), j = Math.floor(i); return GROUND[j] + (GROUND[j + 1] - GROUND[j]) * (i - j); }
export function rail(x) { let i = 0; while (i < RAIL.length - 2 && x > RAIL[i + 1][0]) i++; const [a, b] = [RAIL[i], RAIL[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
/* table of ln(intensity) against ln(grammage) and cosθ */
const NX = 90, NC = 24, X0 = Math.log(100), X1 = Math.log(2e6), TAB = new Float64Array(NX * NC); let ready = false;
function table() { for (let i = 0; i < NX; i++) for (let j = 0; j < NC; j++) TAB[i * NC + j] = Math.log(F.through(Math.exp(X0 + (X1 - X0) * i / (NX - 1)), .02 + .98 * j / (NC - 1))); ready = true; }
export function flux(X, c) { if (!ready) table(); const a = Math.max(0, Math.min(NX - 1.001, (Math.log(Math.max(X, 1)) - X0) / (X1 - X0) * (NX - 1))), b = Math.max(0, Math.min(NC - 1.001, (c - .02) / .98 * (NC - 1))), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = i * NC + j; return Math.exp((TAB[q] * (1 - u) + TAB[q + NC] * u) * (1 - v) + (TAB[q + 1] * (1 - u) + TAB[q + NC + 1] * u) * v); }
/* the directions one set can see. Two flat square plates of side a, a gap g apart. Only half of the sky is needed, because everything is the same left and right of the tunnel */
const NR = 26, NP = 10, RMAX = 3.2;
export function setAt(x, a, g) {
  const rays = [], z0 = rail(x), D = g / 100, A = a / 100;
  for (let i = 0; i < NR; i++) { const r0 = RMAX * (i / NR) ** 1.7, r1 = RMAX * ((i + 1) / NR) ** 1.7, r = (r0 + r1) / 2, c = 1 / Math.hypot(1, r); for (let k = 0; k < NP; k++) { const f = (k + .5) / NP * Math.PI, tx = r * Math.cos(f), ty = r * Math.sin(f), area = Math.max(0, A - D * Math.abs(tx)) * Math.max(0, A - D * ty) * 1e4; if (!area) continue;
    let z = CROWN, dz = 6; while (z < 900) { if (ground(x + tx * (z + dz)) - z0 <= z + dz) { let lo = z, hi = z + dz; for (let q = 0; q < 8; q++) { const m = (lo + hi) / 2; ground(x + tx * m) - z0 <= m ? hi = m : lo = m; } z = lo; break; } z += dz; }
    rays.push({ tx, ty, c, L: Math.max(0, z - CROWN) / c, w: 2 * area * c * r * (r1 - r0) * Math.PI / NP * c ** 3 * 86400 }); } }
  return { x, z0, rays };
}
/* metres of a ray inside a ball. The ball sits on the tunnel axis: centre h.x along the tunnel, h.z above the rails */
export function inside(ray, set, h) { const X = h.x - set.x, Z = h.z + rail(h.x) - set.z0, b = (ray.tx * X + Z) * ray.c, q = X * X + Z * Z - b * b, r = h.d / 2; return q >= r * r ? 0 : 2 * Math.sqrt(r * r - q); }
export function rate(set, rho, holes = []) { let s = 0; for (const y of set.rays) { let X = y.L * rho; for (const h of holes) X -= inside(y, set, h) * (rho - h.fill); s += y.w * flux(X * 100, y.c); } return s; } // muons per day
/* false hits. Gamma rays from the rock hit each plate g times a second. Two unrelated hits within the time window w (ns) look like one muon: 2·w·g² a second */
export const fakes = (g, w) => 2 * w * 1e-9 * g * g * 86400;                       // a day
/* half-width (as tanθ along the tunnel) that holds 80% of what the set counts */
export function spread(set, rho) { const v = set.rays.map(y => [Math.abs(y.tx), y.w * flux(y.L * rho * 100, y.c)]).sort((a, b) => a[0] - b[0]), T = v.reduce((s, q) => s + q[1], 0); let s = 0; for (const [t, w] of v) { s += w; if (s > .8 * T) return t; } return RMAX; }
/* rate at five densities, so any density in between (and the density behind a count) can be read off quickly */
export const RHO = [1.4, 1.9, 2.4, 2.9, 3.4];
export const ladder = set => RHO.map(r => Math.log(rate(set, r)));
const cell = (v, A) => { let i = 0; while (i < A.length - 2 && v > A[i + 1]) i++; return i; };
export function atRho(lad, rho) { const x = Math.log(rho), X = RHO.map(Math.log), i = Math.min(2, cell(rho, RHO)), [a, b, c] = [X[i], X[i + 1], X[i + 2]]; return Math.exp(lad[i] * (x - b) * (x - c) / ((a - b) * (a - c)) + lad[i + 1] * (x - a) * (x - c) / ((b - a) * (b - c)) + lad[i + 2] * (x - a) * (x - b) / ((c - a) * (c - b))); }
export function rhoFrom(lad, rate) { let lo = .7, hi = 5; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; atRho(lad, m) > rate ? lo = m : hi = m; } return (lo + hi) / 2; }
