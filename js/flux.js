/* Muons through something big. Lengths in metres, energies in GeV, "grammage" (how much stuff is in the way) in g/cm².
   Flux: Guan et al., arXiv:1509.06176, a Gaisser formula changed to work at low energy and at every angle.
   Range in rock: PDG table for standard rock. Other materials are treated as rock with a different density. */
const P = [0.102573, -0.068287, 0.958633, 0.0407253, 0.817285], NORM = 1 + P[0] ** 2 + P[1] + P[3];
export const cosStar = c => Math.sqrt((c * c + P[0] ** 2 + P[1] * c ** P[2] + P[3] * c ** P[4]) / NORM); // the Earth is round, so slanted muons start at a less slanted angle
export function intensity(E, c) { const s = cosStar(c); return 0.14 * (E * (1 + 3.64 / (E * s ** 1.29))) ** -2.7 * (1 / (1 + 1.1 * E * s / 115) + 0.054 / (1 + 1.1 * E * s / 850)); } // per cm² s sr GeV
export function above(E0, c) { const a = Math.log(Math.max(0.05, E0)), b = Math.log(1e5), n = 90, h = (b - a) / n; let t = 0; for (let i = 0; i <= n; i++) { const E = Math.exp(a + i * h); t += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * intensity(E, c) * E; } return t * h / 3; } // per cm² s sr
/* energy (GeV) against how much standard rock a muon gets through (g/cm²), on average. PDG table */
const TAB = [[0.1, 36.95], [0.14, 58.78], [0.2, 93.31], [0.3, 152.3], [0.4, 211.4], [0.6, 327.9], [0.8, 441.8], [1, 553.4], [1.4, 771.2], [2, 1088], [3, 1599], [4, 2095], [6, 3059], [8, 3998], [10, 4920], [14, 6724], [20, 9360], [30, 13620], [40, 17760], [60, 25760], [80, 33430], [100, 40840], [140, 54950], [200, 74590], [300, 104100], [400, 130200], [600, 175200], [800, 212900], [1000, 245300], [1400, 299100], [2000, 361700], [3000, 438500], [5000, 541600], [10000, 688100]].map(q => q.map(Math.log));
const look1 = (v, a, b) => { const x = Math.log(v); let lo = 0, hi = TAB.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; TAB[m][a] <= x ? lo = m : hi = m - 1; } const p = TAB[lo], q = TAB[lo + 1]; return Math.exp(p[b] + (x - p[a]) * (q[b] - p[b]) / (q[a] - p[a])); };
export const range = E => look1(Math.max(1e-4, E), 0, 1), needed = X => X <= 0 ? 0 : look1(Math.max(1e-4, X), 1, 0);

/* muons per cm² s sr that get through X g/cm² of rock and still have enough energy to be seen.
   The PDG range is an average. Some muons lose less than average and get deeper, which matters more the deeper you go. The last factor stands in for that.
   It is set on measured intensities between 1 and 2.2 km of water equivalent (Crouch 1985; WIPP 2005), and leaves the shallow part alone */
export const through = (X, c) => above(AIRE + needed(X), c) * (1 + .13 * X / 1e5);

/* the hill, a detector at its foot, and a hidden ball inside */
export const GRID = { nx: 48, ny: 26, az0: -48, el0: 2, step: 2 };      // 2° squares
export const AIRE = 0.3;                                                  // GeV a muon must have for the detector to see it
export const height = (h, r) => r >= h.base ? 0 : h.top * (1 - r / h.base) ** 1.25;
export function look(ix, iy) { const az = (GRID.az0 + (ix + .5) * GRID.step) * Math.PI / 180, el = (GRID.el0 + (iy + .5) * GRID.step) * Math.PI / 180; return { d: [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], c: Math.sin(el), sr: (GRID.step * Math.PI / 180) ** 2 * Math.cos(el) }; }
export function rock(h, d) { const s = 2; let L = 0; for (let t = s / 2; t < h.far + h.base; t += s) { const y = d[1] * t; if (y > h.top) break; if (y < height(h, Math.hypot(d[0] * t, d[2] * t - h.far))) L += s; } return L; }
export function chord(b, d) { const m = b.at[0] * d[0] + b.at[1] * d[1] + b.at[2] * d[2], q = b.at[0] ** 2 + b.at[1] ** 2 + b.at[2] ** 2 - m * m; return q >= b.r * b.r ? 0 : 2 * Math.sqrt(b.r * b.r - q); }
/* muons per day per m² in every square, for solid rock and with the ball */
export function expect(h, b, rho, fill, thick) { const solid = new Float64Array(GRID.nx * GRID.ny), real = new Float64Array(solid.length); for (let iy = 0; iy < GRID.ny; iy++) for (let ix = 0; ix < GRID.nx; ix++) { const i = iy * GRID.nx + ix, k = look(ix, iy), L = thick[i], K = k.sr * 1e4 * 86400, f = X => through(X, k.c) * K, q = Math.min(L, chord(b, k.d)); solid[i] = f(L * 100 * rho); real[i] = q ? f((L * rho + q * (fill - rho)) * 100) : solid[i]; } return { solid, real }; }
