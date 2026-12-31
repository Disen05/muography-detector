/* Height of the ground and of the rails along the tunnel */
import { STEP, GROUND, RAIL, LENGTH } from './profile.js';
import { SN, SY, SIDE } from './side.js';
export function ground(x) { const i = Math.max(0, Math.min(GROUND.length - 1.001, x / STEP)), j = Math.floor(i); return GROUND[j] + (GROUND[j + 1] - GROUND[j]) * (i - j); }
export function rail(x) { let i = 0; while (i < RAIL.length - 2 && x > RAIL[i + 1][0]) i++; const [a, b] = [RAIL[i], RAIL[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
/* the real ground y metres to the side. Plus y is north-west, towards the viewer in the picture. Minus y is south-east, behind the cut */
export function around(x, y) { if (!y) return ground(x); const v = Math.max(SY[0], Math.min(SY[SY.length - 1], -y)), u = Math.max(0, Math.min(SN - 1.001, x / LENGTH * (SN - 1))), i = Math.floor(u), f = u - i; let j = 0; while (j < SY.length - 2 && v > SY[j + 1]) j++; const g = (v - SY[j]) / (SY[j + 1] - SY[j]), q = j * SN + i; return ground(x) + (SIDE[q] * (1 - f) + SIDE[q + 1] * f) * (1 - g) + (SIDE[q + SN] * (1 - f) + SIDE[q + SN + 1] * f) * g; }
export const PEAK = Math.max(...GROUND) + Math.max(...SIDE);
