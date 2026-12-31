/* What the mountain is made of, in 2D along the tunnel. Rounded to about 50 m along and 10 m down. x is metres from the north portal, e is height above sea level */
import { ground } from './ground.js';
/* Densities are for damp rock, since water in the pores stops muons too.
   Soil: nine samples from a cutting near Batu Caves average 1.87 damp (Raj 2023). Weathered rock: about half boulders and half crumbly stuff at 1.84 damp from the same cutting.
   Granite: four fresh samples beside the Karak Highway are 2.615 to 2.646 dry with 1 to 2% pores (Raj 2022). Schist: average of a table of measured rocks. Slate, chlorite schist: rounded textbook values. Fault: like grade III granite from Lanchang to Karak, 2.44 dry */
export const TYPES = [['Silty clay and complete weathering', 1.87], ['Intense weathering', 2.15], ['Granite', 2.64], ['Slate', 2.8], ['Chlorite schist', 2.85], ['Schist', 2.73], ['Fault', 2.45]];
export const NT = TYPES.length, SURVEY = TYPES.map(t => t[1]), FAULT = 6;
/* borders between the main rocks, as [height, x]. Left of the first one is granite, then slate, chlorite schist, schist, granite again */
const EDGES = [[[100, 10350], [190, 10300], [320, 10300], [430, 10250], [520, 10200], [630, 10200], [680, 10200], [800, 10250]], [[100, 11200], [600, 11250]], [[100, 12450], [500, 12500]], [[100, 13400], [180, 13450], [300, 13350], [500, 13400]]], MAIN = [2, 3, 4, 5, 2];
const at = (E, e) => { let i = 0; while (i < E.length - 2 && e > E[i + 1][0]) i++; const [a, b] = [E[i], E[i + 1]], t = Math.max(0, Math.min(1, (e - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
/* faults: x at rail height and higher up. They are drawn as single lines, so the 20 m width is a guess */
export const FAULTS = [[5000, 5050], [9500, 9500], [10800, 10800], [12450, 12500]], BAND = 20;
/* how deep the soil and the weathered rock go, from a few places along the tunnel, joined up */
const DEEP = [[0, 10, 30], [600, 20, 50], [2000, 10, 30], [5200, 10, 20], [6100, 10, 10], [8200, 10, 20], [9800, 10, 40], [11700, 10, 50], [12900, 40, 50], [13500, 10, 30], [15400, 20, 40], [16400, 10, 30]];
export function cover(x) { let i = 0; while (i < DEEP.length - 2 && x > DEEP[i + 1][0]) i++; const [a, b] = [DEEP[i], DEEP[i + 1]], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
export function rockAt(x, e, g = ground(x)) { const d = g - e, [s, w] = cover(x); if (d < s) return 0; if (d < w) return 1; for (const [a, b] of FAULTS) if (Math.abs(x - a - (b - a) * Math.max(0, Math.min(1, (e - 190) / 300))) < BAND / 2) return FAULT; let k = 0; while (k < 4 && x > at(EDGES[k], e)) k++; return MAIN[k]; }
/* spans of each main rock along the rails, for labels */
export const SPANS = [[0, 10300, 2], [10300, 11200, 3], [11200, 12450, 4], [12450, 13450, 5], [13450, 16389, 2]];
