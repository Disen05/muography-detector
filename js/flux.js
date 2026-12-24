/* Muons through something big. Lengths in metres, energies in GeV, "grammage" (how much stuff is in the way) in g/cm².
   Flux: Guan et al., arXiv:1509.06176, a Gaisser formula changed to work at low energy and at every angle.
   Range in rock: PDG table for standard rock. Other materials are treated as rock with a different density. */
const P = [0.102573, -0.068287, 0.958633, 0.0407253, 0.817285], NORM = 1 + P[0] ** 2 + P[1] + P[3];
export const cosStar = c => Math.sqrt((c * c + P[0] ** 2 + P[1] * c ** P[2] + P[3] * c ** P[4]) / NORM); // the Earth is round, so slanted muons start at a less slanted angle
export function intensity(E, c) { const s = cosStar(c); return 0.14 * (E * (1 + 3.64 / (E * s ** 1.29))) ** -2.7 * (1 / (1 + 1.1 * E * s / 115) + 0.054 / (1 + 1.1 * E * s / 850)); } // per cm² s sr GeV
export function above(E0, c) { const a = Math.log(Math.max(0.05, E0)), b = Math.log(1e5), n = 90, h = (b - a) / n; let t = 0; for (let i = 0; i <= n; i++) { const E = Math.exp(a + i * h); t += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * intensity(E, c) * E; } return t * h / 3; } // per cm² s sr
const TAB = [[1, 553.4], [10, 4920], [100, 40840], [1000, 245300]].map(q => q.map(Math.log));
export function range(E) { if (E <= 1) return 553.4 * E; const x = Math.log(E); let i = 0; while (i < 2 && x > TAB[i + 1][0]) i++; const [a, b] = [TAB[i], TAB[i + 1]]; return Math.exp(a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])); }
export function needed(X) { if (X <= 553.4) return X / 553.4; const x = Math.log(X); let i = 0; while (i < 2 && x > TAB[i + 1][1]) i++; const [a, b] = [TAB[i], TAB[i + 1]]; return Math.exp(a[0] + (x - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }

/* the hill, a detector at its foot, and a hidden ball inside */
export const GRID = { nx: 48, ny: 26, az0: -48, el0: 2, step: 2 };      // 2° squares
export const AIRE = 0.3;                                                  // GeV a muon must have for the detector to see it
export const height = (h, r) => r >= h.base ? 0 : h.top * (1 - r / h.base) ** 1.25;
export function look(ix, iy) { const az = (GRID.az0 + (ix + .5) * GRID.step) * Math.PI / 180, el = (GRID.el0 + (iy + .5) * GRID.step) * Math.PI / 180; return { d: [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], c: Math.sin(el), sr: (GRID.step * Math.PI / 180) ** 2 * Math.cos(el) }; }
export function rock(h, d) { const s = 2; let L = 0; for (let t = s / 2; t < h.far + h.base; t += s) { const y = d[1] * t; if (y > h.top) break; if (y < height(h, Math.hypot(d[0] * t, d[2] * t - h.far))) L += s; } return L; }
export function chord(b, d) { const m = b.at[0] * d[0] + b.at[1] * d[1] + b.at[2] * d[2], q = b.at[0] ** 2 + b.at[1] ** 2 + b.at[2] ** 2 - m * m; return q >= b.r * b.r ? 0 : 2 * Math.sqrt(b.r * b.r - q); }
/* muons per day per m² in every square, for solid rock and with the ball */
export function expect(h, b, rho, fill, thick) { const solid = new Float64Array(GRID.nx * GRID.ny), real = new Float64Array(solid.length); for (let iy = 0; iy < GRID.ny; iy++) for (let ix = 0; ix < GRID.nx; ix++) { const i = iy * GRID.nx + ix, k = look(ix, iy), L = thick[i], K = k.sr * 1e4 * 86400, f = X => above(AIRE + needed(X), k.c) * K, q = Math.min(L, chord(b, k.d)); solid[i] = f(L * 100 * rho); real[i] = q ? f((L * rho + q * (fill - rho)) * 100) : solid[i]; } return { solid, real }; }
