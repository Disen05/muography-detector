/* The physics. No drawing in here, so it can be tested on its own (see tools/check.mjs).
   Lengths in cm, times in seconds unless a name says ns, energies in MeV. z points up. The detector frame is the lab frame turned by the tilt. */
export const PHYS = {
  FLUX: 1 / 60,          // muons per cm² per second through a flat, level surface (PDG: about 1 per cm² per minute)
  E0: 4280,              // MeV, shape of the muon energy spectrum, ∝ (E0+E)^-3 (Shukla and Sankrith 2018). Its mean is E0, close to the PDG 4 GeV
  EL: [[10, 30], [100, 6], [1000, 0.2]], // electrons + positrons: vertical intensity per m² s sr above 10, 100, 1000 MeV (PDG)
  DEDX: 2,               // MeV lost per cm of plastic
  X0: 42.5,              // cm, radiation length of plastic scintillator
  PE: 8,                 // light seen by each end per MeV, so a muon through 1 cm gives 16 photo-electrons (the MuTe value)
  VMU: 29.98, NWATER: 1.33, VLIGHT: 15.5, // cm per ns: the muon, and light bouncing along a bar (measured 15.5)
  THICK: 1, LEN: 20,     // cm, strip thickness, and length of a tube or plate
  WIN: { gm: 150e-6, plate: 40e-9, xy: 40e-9 }, // coincidence window in s
  SHOWER: 0.01,          // INVENTED: showers per muon
  DARK: 1e5, XTALK: 0.1, // TOY: sensor noise, 100 kHz above half a photo-electron, 10 times less for each extra one
  GAMMA: 0.5, GSLOPE: 0.4 // TOY: natural radioactivity, hits per cm² per s with no threshold, falling as exp(-E/0.4 MeV)
};
/* Lead and water: energy loss per cm for a fast muon, and radiation length in cm (PDG). Ec is where an electron starts losing more by ionising than by radiating */
export const MAT = { lead: { dedx: 12.74, X0: 0.5612 }, water: { dedx: 1.981, X0: 36.08 } };
/* MuTe calls 180 to 400 MeV in 120 cm of water one muon. The same window per cm, so it works for any depth */
export const TANK = [180 / 120, 400 / 120], TANKRES = 0.08;  // 8% energy resolution is a TOY value
export const IV = PHYS.FLUX / (Math.PI / 2);                 // straight-down intensity per cm² s sr that gives that flux if I = IV cos²θ
const RE = PHYS.EL[0][1] / 1e4 / IV;                         // electrons per muon

export function rng(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  r.pois = m => { if (m <= 0) return 0; if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * r.gauss())); const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
  return r; }

/* ---------- the detector ---------- */
export function build(cfg) {
  const { type, layers: L, gap: D, n, w } = cfg, span = n * w, T = type === 'gm' ? w : PHYS.THICK, planes = [];
  for (let l = 0; l < L; l++) {                               // layer 0 is the top one
    const z = ((L - 1) / 2 - l) * D;
    if (type === 'xy') { planes.push({ l, ax: 0, z: z + T / 2, len: span }, { l, ax: 1, z: z - T / 2, len: span }); }
    else planes.push({ l, ax: 0, z, len: cfg.len || PHYS.LEN });
  }
  const long = type === 'xy' ? span : cfg.len || PHYS.LEN, H = (L - 1) * D / 2 + T;
  /* a lead wall just above the last layer, and a water tank under everything. Both optional */
  const stack = planes.map((pl, j) => ({ pl, j, z: pl.z })), zLast = -(L - 1) * D / 2, lead = Math.min(cfg.lead || 0, leadMax(cfg)), tank = cfg.tank || 0; let low = -H, foot = span;
  if (lead > 0) { const e = { slab: 'lead', z: zLast + T + 0.7 + lead / 2, hz: lead / 2, hx: span / 2 + 3, hy: long / 2 + 3 }; stack.push(e); foot = Math.max(foot, 2 * e.hx); }
  if (tank > 0) { const e = { slab: 'water', z: -H - 2 - tank / 2, hz: tank / 2, hx: (span + tank) / 2, hy: (long + tank) / 2 }; stack.push(e); low = -H - 2 - tank; foot = Math.max(foot, 2 * e.hx); }
  stack.sort((a, b) => b.z - a.z);
  return { ...cfg, planes, span, T, long, H, R: Math.hypot(span / 2, long / 2, H), stack, lead, tank, low, foot, mid: (H + low) / 2, VR: Math.hypot(foot / 2, Math.max(long, foot) / 2, (H - low) / 2) };
}
export const leadMax = c => Math.max(0, Math.floor(c.gap - 2 * (c.type === 'gm' ? c.w : PHYS.THICK) - 1.4));
/* where a straight line enters and leaves a block, or null */
export function through(e, p, d) { let a = -1e9, b = 1e9; const h = [e.hx, e.hy, e.hz], c = [0, 0, e.z]; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(p[i] - c[i]) > h[i]) return null; continue; } let q = (c[i] - h[i] - p[i]) / d[i], r = (c[i] + h[i] - p[i]) / d[i]; if (q > r) [q, r] = [r, q]; a = Math.max(a, q); b = Math.min(b, r); } return b - a > 1e-6 ? [a, b] : null; }
/* energy left after x cm. A muon only ionises. An electron also radiates: dE/dx = -(Ec + E)/X0, and what it radiates is taken to stay in the block */
export const after = (E, kind, m, x) => { const Ec = m.dedx * m.X0; return kind === 'mu' ? E - m.dedx * x : (E + Ec) * Math.exp(-x / m.X0) - Ec; };
export const stopDepth = (E, kind, m) => kind === 'mu' ? E / m.dedx : m.X0 * Math.log(1 + E / (m.dedx * m.X0));
/* path length in every strip or tube of one plane: [[index, cm], ...] */
export function cross(det, pl, p, d) {
  const a = pl.ax, b = 1 - a, hu = det.span / 2, hv = pl.len / 2, hz = det.T / 2, out = []; let t0 = -1e9, t1 = 1e9;
  const clip = (x, v, c, h) => { if (Math.abs(v) < 1e-9) { if (Math.abs(x - c) > h) t0 = 1e9; return; } let q = (c - h - x) / v, r = (c + h - x) / v; if (q > r) [q, r] = [r, q]; if (q > t0) t0 = q; if (r < t1) t1 = r; };
  clip(p[2], d[2], pl.z, hz); if (t0 >= t1) return out; clip(p[b], d[b], 0, hv); if (t0 >= t1) return out; clip(p[a], d[a], 0, hu); if (t0 >= t1) return out;
  const u0 = (p[a] + d[a] * t0 + hu) / det.w, u1 = (p[a] + d[a] * t1 + hu) / det.w, i0 = Math.max(0, Math.floor(Math.min(u0, u1) + 1e-9)), i1 = Math.min(det.n - 1, Math.floor(Math.max(u0, u1) - 1e-9));
  for (let i = i0; i <= i1; i++) {
    const c = (i + 0.5) * det.w - hu; let q = t0, r = t1;
    if (det.type === 'gm') {                                 // a round tube lying along b
      const x = p[a] - c, z = p[2] - pl.z, A = d[a] ** 2 + d[2] ** 2, B = x * d[a] + z * d[2], C = x * x + z * z - (det.w / 2) ** 2, S = B * B - A * C; if (S <= 0 || A < 1e-12) continue;
      const s = Math.sqrt(S); q = Math.max(-1e9, (-B - s) / A); r = (-B + s) / A; if (Math.abs(d[b]) > 1e-9) { let e = (-hv - p[b]) / d[b], f = (hv - p[b]) / d[b]; if (e > f) [e, f] = [f, e]; q = Math.max(q, e); r = Math.min(r, f); }
    } else if (Math.abs(d[a]) > 1e-9) { let e = (c - det.w / 2 - p[a]) / d[a], f = (c + det.w / 2 - p[a]) / d[a]; if (e > f) [e, f] = [f, e]; q = Math.max(q, e); r = Math.min(r, f); }
    if (r - q > 1e-6) out.push([i, r - q, (q + r) / 2]);
  }
  return out;
}

/* ---------- particles ---------- */
export function skyDir(r, power = 2) { // intensity ∝ cosⁿθ per solid angle, so cosθ = u^(1/(n+1))
  const c = Math.pow(1 - r(), 1 / (power + 1)), s = Math.sqrt(1 - c * c), f = 2 * Math.PI * r(); return [s * Math.cos(f), s * Math.sin(f), -c]; }
export const muonE = r => PHYS.E0 * (1 / Math.sqrt(1 - r()) - 1);
export function electronE(r) { const E = PHYS.EL, u = (1 - r()) * E[0][1]; for (let i = 0; i < 2; i++) { const [a, ia] = E[i], [b, ib] = E[i + 1]; if (u > ib || i === 1) { const k = Math.log(ia / ib) / Math.log(b / a); return a * Math.pow(ia / u, 1 / k); } } }
export const theta0 = (p, x) => x <= 0 ? 0 : 13.6 / p * Math.sqrt(x) * Math.max(0.2, 1 + 0.038 * Math.log(x)); // Highland, x in radiation lengths
const toDet = (v, c, s) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];

/* follow one particle through every plane, with energy loss and scattering */
function track(det, p, d, kind, E, r, ev) {
  const down = d[2] <= 0, P = det.stack, ext = 2 * det.R + 1.3 * det.tank, m = kind === 'mu' ? 105.66 : 0.511, path = [p.map((x, i) => x - d[i] * 2 * det.R)]; let hit = false, wet = null; // wet: where it entered and left the water
  const kick = (th, q) => { const a = r.gauss() * th, b = r.gauss() * th, u = Math.abs(d[2]) < 0.9 ? [-d[1], d[0], 0] : [0, -d[2], d[1]], un = Math.hypot(...u), U = u.map(x => x / un), V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]]; d = d.map((x, i) => x + a * U[i] + b * V[i]); const dn = Math.hypot(...d); d = d.map(x => x / dn); p = q; };
  for (let k = 0; k < P.length; k++) {
    const e = P[down ? k : P.length - 1 - k];
    if (e.slab) { const q = through(e, p, d); if (!q) continue; const M = MAT[e.slab], x = q[1] - q[0], left = after(E, kind, M, x), at = t => p.map((v, i) => v + d[i] * t); if (e.slab === 'water') { ev.tank += E - Math.max(0, left); wet = { a: at(q[0]), b: at(q[0] + Math.min(x, stopDepth(E, kind, M))) }; }
      if (left <= 0) { path.push(at(q[0] + Math.min(x, stopDepth(E, kind, M)))); if (e.slab === 'lead') ev.stop = true; return { path, stop: e.slab, hit, wet }; } E = left; const c = at((q[0] + q[1]) / 2); path.push(c); kick(theta0(Math.sqrt(E * (E + 2 * m)), x / M.X0), c); continue; }
    const j = e.j, pl = e.pl, c = cross(det, pl, p, d); if (!c.length) continue; let len = 0, mid = 0;
    for (const [i, l, t] of c) { len += l; mid += t * l; const at = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
      if (det.type === 'gm') ev.hits.push({ j, i, a: 99, b: 99, at, e: 0 });
      else { const e = PHYS.DEDX * l * Math.min(4, Math.max(0.6, 1 - 0.08 * Math.log(r.gauss() ** 2 + 1e-9))), q = PHYS.PE * e; ev.hits.push({ j, i, a: r.pois(q), b: r.pois(q), at, e }); } }
    hit = true; mid /= len; const x = det.type === 'gm' ? 0.011 : len / PHYS.X0; E -= det.type === 'gm' ? 0.3 : PHYS.DEDX * len; const q = p.map((v, i) => v + d[i] * mid); path.push(q); if (E <= 0) return { path, stop: 'layer', hit, wet };
    kick(theta0(Math.sqrt(E * (E + 2 * m)), x), q);
  }
  path.push(p.map((x, i) => x + d[i] * ext)); return { path, stop: false, hit, wet };
}

/* ---------- the cuts, in order. A cut only exists where the detector can apply it ---------- */
export const CUTS = [
  { k: 'ends', bit: 1, on: c => c.type !== 'gm' }, { k: 'pair', bit: 2, on: c => c.type === 'xy' }, { k: 'coin', bit: 4, on: c => !c.lead || c.layers > 2 }, { k: 'lead', bit: 36, on: c => c.lead > 0 },
  { k: 'one', bit: 8, on: c => c.n > 1 }, { k: 'line', bit: 16, on: c => c.layers > 2 && c.n > 1 }, { k: 'tank', bit: 64, on: c => c.tank > 0 }];
export const cutsFor = c => CUTS.filter(q => q.on(c));
export function judge(det, ev) {
  const N = det.planes.length, thr = det.thr, full = Array.from({ length: N }, () => new Map()), half = Array.from({ length: N }, () => new Map()); let any = false;
  for (const h of ev.hits) { h.on = h.a >= thr && h.b >= thr; h.half = !h.on && (h.a >= thr || h.b >= thr); if (h.on || h.half) { any = true; const m = (h.on ? full : half)[h.j]; m.set(h.i, (m.get(h.i) || 0) + h.a + h.b); } }
  if (!any) return null; let bad = 0; const step = det.type === 'xy' ? 2 : 1, best = full.map(m => { let b = -1, v = -1; for (const [i, q] of m) if (q > v) { v = q; b = i; } return b; }); let some = false, all = true, above = true;
  if (!full.some(m => m.size)) bad |= 1;
  for (let l = 0; l < det.layers; l++) { let ok = true; for (let s = 0; s < step; s++) if (best[l * step + s] < 0) ok = false; some ||= ok; all &&= ok; if (l < det.layers - 1 || !det.lead) above &&= ok; }
  if (!some) bad |= 2; if (!above) bad |= 4; if (det.lead && !all && above) bad |= 32; if (det.tank && (ev.tank < TANK[0] * det.tank || ev.tank > TANK[1] * det.tank)) bad |= 64;
  for (const m of full) if (m.size > 1) { const k = [...m.keys()].sort((a, b) => a - b); if (m.size > 2 || k[k.length - 1] - k[0] !== m.size - 1) bad |= 8; }
  if (all && det.layers > 2 && det.n > 1) { let c2 = 0; const S2 = det.w * det.w / 12; for (let s = 0; s < step; s++) c2 += lineChi2(det, best, s, step) / S2; ev.chi2 = c2 / (step * (det.layers - 2)); if (ev.chi2 > det.chi) bad |= 16; }
  const last = (det.layers - 1) * step, first = i => { const m = full[i].size ? best[i] : (() => { let b = -1, v = -1; for (const [k, q] of half[i]) if (q > v) { v = q; b = k; } return b; })(); return m; };
  ev.x = first(0); ev.y = step === 2 ? first(1) : -1; ev.dx = all ? best[0] - best[last] : 99; ev.dy = all && step === 2 ? best[1] - best[last + 1] : 99; ev.bad = bad; return ev;
}
function lineChi2(det, best, s, step) { let n = det.layers, Z = 0, U = 0, ZZ = 0, ZU = 0; const u = []; for (let l = 0; l < n; l++) { const z = -l * det.gap, x = best[l * step + s] * det.w; u.push([z, x]); Z += z; U += x; ZZ += z * z; ZU += z * x; } const b = (n * ZU - Z * U) / (n * ZZ - Z * Z), a = (U - b * Z) / n; return u.reduce((c, [z, x]) => c + (x - a - b * z) ** 2, 0); }

/* ---------- a run: hand it time, it hands back events ---------- */
export const sensorNoise = thr => PHYS.DARK * Math.pow(PHYS.XTALK, thr - 0.5);
export function rates(det) {
  const A = Math.PI * det.R ** 2, mu = IV * 2 * Math.PI / 3 * A, scint = det.type !== 'gm', planeA = det.span * det.long, bars = det.planes.length * det.n;
  const gPlane = (scint ? PHYS.GAMMA * Math.exp(-det.thr / PHYS.PE / PHYS.GSLOPE) : PHYS.FLUX) * planeA, dark = scint ? sensorNoise(det.thr) : 0;
  return { mu, el: mu * RE, sh: mu * PHYS.SHOWER, gam: gPlane * det.planes.length, gPlane, dark: dark * 2 * bars, darkEnd: dark, window: PHYS.WIN[det.type] };
}
export function throwOne(det, kind, r, power = 2) {
  const t = det.tilt * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), ev = { kind, hits: [], tracks: [], tank: 0, stop: false }, dir = skyDir(r, power), d = toDet(dir, c, s);
  const u0 = Math.abs(d[2]) < 0.9 ? [-d[1], d[0], 0] : [0, -d[2], d[1]], un = Math.hypot(...u0), U = u0.map(x => x / un), V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]];
  const f = 2 * Math.PI * r(), q = det.R * Math.sqrt(r()), p = [0, 1, 2].map(i => q * (Math.cos(f) * U[i] + Math.sin(f) * V[i])), go = (p, k) => { const E = k === 'el' ? electronE(r) : muonE(r), tr = track(det, p, d, k, E, r, ev); tr.E = E; tr.k = k; ev.tracks.push(tr); };
  if (kind === 'sh') { const n = 2 + r.pois(1); for (let i = 0; i < n; i++) { const a = i ? 12 * r.gauss() : 0, b = i ? 12 * r.gauss() : 0; go(p.map((x, j) => x + a * U[j] + b * V[j]), r() < 0.5 ? 'mu' : 'el'); } } else go(p, kind);
  ev.zen = Math.acos(-dir[2]) * 180 / Math.PI; if (!ev.hits.length) return null; ev.tank *= Math.max(0, 1 + TANKRES * r.gauss()); return judge(det, ev);
}
/* chance overlaps: unrelated singles that land in one window. n-fold rate = n · r^n · τ^(n-1) */
export function accidental(det, singles, r) { const step = det.type === 'xy' ? 2 : 1, ev = { kind: 'acc', hits: [], tracks: [], tank: 0, stop: false }; det.planes.forEach((pl, j) => { const i = Math.floor(r() * det.n), u = (i + 0.5) * det.w - det.span / 2, v = (r() - 0.5) * pl.len; ev.hits.push({ j, i, a: 99, b: 99, e: 0, at: pl.ax ? [v, u, pl.z] : [u, v, pl.z] }); }); ev.zen = null; return judge(det, ev); }
/* position along a bar from the difference in arrival time at its two ends: v·Δt/2. If each end is good to σ ns, the position is good to v·σ/√2 cm */
export const alongSigma = ns => PHYS.VLIGHT * ns / Math.SQRT2;
export const accRate = (det, layerRate) => det.layers * Math.pow(layerRate, det.layers) * Math.pow(PHYS.WIN[det.type], det.layers - 1);
