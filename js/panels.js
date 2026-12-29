/* Switches between the three panels. The scattering and tunnel panels only start when first opened */
import { startTunnel } from './tunnel.js';
import { startScatter } from './scatter.js';
const $ = id => document.getElementById(id), names = ['absorption', 'scattering', 'tunnel'], made = {}, make = { scattering: startScatter, tunnel: startTunnel };
function go(first) {
  const want = names.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'absorption'; for (const n of names) $('p-' + n).hidden = n !== want; for (const a of $('nav').children) a.hash.slice(1) === want ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (make[want] && !made[want]) try { made[want] = make[want]($); } catch (e) { console.error(e); const p = document.createElement('p'); p.textContent = 'This panel needs 3D graphics, and the browser could not start them.'; $('p-' + want).prepend(p); }
  for (const n in made) made[n].on(n === want); if (first !== true) scrollTo(0, 0); dispatchEvent(new Event('resize'));
}
addEventListener('hashchange', go); go(true);
