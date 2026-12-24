/* The 3D view. It draws what sim.js worked out and decides nothing itself. Units are cm. Sim z is up, so sim (x, y, z) becomes three (x, z, -y). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PHYS } from './sim.js';

export const COL = { mu: '#ffe45c', bad: '#ff6f61', el: '#ff9a4d', glow: '#4f7dff', ok: '#7be0b4' };
const V = p => new THREE.Vector3(p[0], p[2], -p[1]), UP = new THREE.Vector3(0, 1, 0);

/* A flash in a strip: a white-hot spot where the particle crossed (uC), a light front running out from it (uF at distance uR), and the lit part behind the front (uA).
   vS is the place along the strip. The rest of the strip stays dark until the light gets there */
const flashy = (m, u) => { m.customProgramCacheKey = () => 'flash'; m.onBeforeCompile = q => { Object.assign(q.uniforms, u); q.vertexShader = 'varying float vS;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position.z;');
  q.fragmentShader = 'varying float vS;uniform float uH,uR,uA,uF,uC;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float d=abs(vS-uH),lit=1.-smoothstep(uR-1.2,uR,d),front=exp(-pow((d-uR)/1.,2.)),core=exp(-pow(d/1.1,2.));vec3 E=vec3(.04,.17,1.)*(lit*uA*1.25+front*uF*2.6)+vec3(.75,.9,1.)*core*uC*3.2;totalEmissiveRadiance+=E;diffuseColor.a=min(1.,diffuseColor.a+lit*uA*.42+front*uF*.6+core*uC*.8);}`); }; return m; };

export function createScene(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); host.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.5, 4000), ctl = new OrbitControls(camera, renderer.domElement); scene.background = new THREE.Color('#08080b'); scene.fog = new THREE.Fog('#08080b', 200, 900);
  ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.53; ctl.enablePan = false;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  const sun = new THREE.DirectionalLight('#fff', 1.6); sun.position.set(40, 90, 60); scene.add(sun, new THREE.HemisphereLight('#cfdcff', '#1c1820', 0.5));
  { const n = 700, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.39996, h = 0.04 + 0.96 * ((i * 0.61803) % 1), s = Math.sqrt(1 - h * h); p.set([Math.cos(a) * s * 1500, h * 1500, Math.sin(a) * s * 1500], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#aeb8d8', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.6 }))); }
  const floor = new THREE.Group(); { const m = new THREE.Mesh(new THREE.CircleGeometry(900, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#15131a', roughness: 0.9, metalness: 0 })), g = new THREE.GridHelper(600, 60, '#4b4654', '#292630'); g.position.y = 0.05; g.material.transparent = true; g.material.opacity = 0.55; floor.add(m, g); scene.add(floor); }
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, camera)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.72)); comp.addPass(new OutputPass());

  const rig = new THREE.Group(), body = new THREE.Group(), guide = new THREE.Group(); rig.add(body); scene.add(rig, guide); let det = null, bars = [], tiltNow = 0, pad = null, goal = [0, 0, 0], want = null;
  /* tracks: each straight piece is one instance of a thin rod, and black means gone because the rods add light */
  const pool = (max, rad) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(rad, rad, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#fff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), max); m.frustumCulled = false; m.count = 0; rig.add(m); return m; };
  let fat = 1;                                              // thicker rods when the view has to show more
  const live = pool(600, 0.13), held = pool(600, 0.09), one = pool(60, 0.2), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
  const rod = (m, i, a, b, col, k) => { const d = b.clone().sub(a), L = d.length(); if (L < 1e-6) { M.makeScale(0, 0, 0); } else { Q.setFromUnitVectors(UP, d.divideScalar(L)); M.compose(a.clone().add(b).multiplyScalar(0.5), Q, new THREE.Vector3(fat, L, fat)); } m.setMatrixAt(i, M); m.setColorAt(i, c.set(col).multiplyScalar(k)); };
  const flush = m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  const cones = Array.from({ length: 10 }, () => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(98 * 3), 3)); for (let i = 0; i < 48; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Vector3() }, uH: { value: new THREE.Vector3() }, uK: { value: 0 } }, vertexShader: 'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 P;uniform vec3 uC,uH;uniform float uK;void main(){vec3 d=abs(P-uC)-uH;if(max(d.x,max(d.y,d.z))>0.)discard;float edge=exp(max(d.x,max(d.y,d.z))*.35);gl_FragColor=vec4(vec3(.10,.42,1.)*(uK*(.55+1.5*edge)),1.);}' })); m.frustumCulled = false; m.visible = false; rig.add(m); return m; });
  const flying = []; let block = {};

  function rebuild(d) {
    if (det) { const k = d.VR / det.VR, t = ctl.target.clone(); ctl.target.set(0, d.mid, 0); camera.position.sub(t).multiplyScalar(k).add(ctl.target); } det = d; fat = Math.max(1, d.VR / 24); block = {}; body.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); body.clear(); bars = []; flying.length = 0; held.count = 0; clearOne(); const gm = d.type === 'gm';
    d.planes.forEach((pl, j) => { bars[j] = []; for (let i = 0; i < d.n; i++) {
      const u = (i + 0.5) * d.w - d.span / 2, L = pl.len, g = gm ? new THREE.CylinderGeometry(d.w / 2 * 0.96, d.w / 2 * 0.96, L, 28, 1, false) : new THREE.BoxGeometry(d.w * 0.94, d.T * 0.9, L);
      const m = new THREE.MeshStandardMaterial({ envMapIntensity: gm ? 1 : 0.35, color: gm ? '#c9a27a' : pl.ax ? '#53658f' : '#67779f', metalness: gm ? 0.75 : 0, roughness: gm ? 0.35 : 0.15, transparent: true, opacity: gm ? 0.42 : 0.2, emissive: gm ? COL.mu : COL.glow, emissiveIntensity: 0, depthWrite: false, side: gm ? THREE.DoubleSide : THREE.FrontSide }), u4 = { uH: { value: 0 }, uR: { value: -9 }, uA: { value: 0 }, uF: { value: 0 }, uC: { value: 0 } }, b = new THREE.Mesh(g, gm ? m : flashy(m, u4)); if (gm) g.rotateX(Math.PI / 2);
      const holder = new THREE.Group(); holder.add(b); holder.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: gm ? '#e6c9a8' : '#dfe7ff', transparent: true, opacity: 0.5 }))); const ends = [];
      if (gm) { holder.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, L, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffd98a', metalness: 1, roughness: 0.3 }))); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(d.w / 2, d.w / 2, 0.8, 28).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3b3740', metalness: 0.6, roughness: 0.4 })); e.position.z = s * (L / 2 + 0.4); holder.add(e); } }
      else for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(d.w * 0.7, 0.9, 0.7), new THREE.MeshStandardMaterial({ color: '#2f2c36', roughness: 0.5, emissive: '#000', emissiveIntensity: 2 })); e.position.z = s * (L / 2 + 0.4); holder.add(e); ends.push(e); }
      /* a bar runs along three's z by default. For ax 1 it is turned to run along x */
      if (pl.ax) { holder.rotation.y = -Math.PI / 2; holder.position.set(0, pl.z, -u); } else holder.position.set(u, pl.z, 0);
      b.userData = { what: 'bar', j, i }; body.add(holder); bars[j][i] = { mesh: b, ends, glow: 0, pick: 0, u: u4, age: 99, on: [0, 0], pos: u, L, ax: pl.ax };
    } });
    const x = d.span / 2 + 2.2, z = d.long / 2 + 2.2, pm = new THREE.MeshStandardMaterial({ color: '#6d6776', metalness: 0.7, roughness: 0.4 }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2 * d.H + 2, 10), pm); p.position.set(a * x, 0, b * z); body.add(p); }
    for (let l = 0; l < d.layers; l++) { const y = ((d.layers - 1) / 2 - l) * d.gap - d.T - 0.6; for (const b of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(2 * x, 0.3, 0.5), pm); p.position.set(0, y, b * z); body.add(p); } }
    for (const e of d.stack) if (e.slab) { const water = e.slab === 'water', g = new THREE.BoxGeometry(2 * e.hx, 2 * e.hz, 2 * e.hy), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial(water ? { color: '#1d7fa3', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.2, envMapIntensity: 0.5, emissive: '#39c6ff', emissiveIntensity: 0, depthWrite: false } : { color: '#7f858f', roughness: 0.55, metalness: 0.55, transparent: true, opacity: 0.62, depthWrite: false })); m.position.y = e.z; m.userData.what = e.slab; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: water ? '#8fe0ff' : '#d7dbe2', transparent: true, opacity: water ? 0.55 : 0.7 }))); m.renderOrder = water ? -1 : 0; body.add(m); block[e.slab] = m; if (water) { const r = Math.min(10, e.hz * 0.5), eye = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, 7, Math.PI * 0.42, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: '#d9a13b', roughness: 0.15, metalness: 0.5, emissive: COL.ok, emissiveIntensity: 0 })), cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.95, r * 0.5, 24), new THREE.MeshStandardMaterial({ color: '#2f2c36', roughness: 0.5 })); eye.position.y = e.z + e.hz - r * 0.55; cap.position.y = e.z + e.hz - r * 0.25; eye.userData.what = cap.userData.what = 'eye'; body.add(eye, cap); block.eye = eye; for (const q of cones) { q.material.uniforms.uC.value.set(0, e.z, 0); q.material.uniforms.uH.value.set(e.hx, e.hz, e.hy); } } }
    ctl.minDistance = d.R * 1.2; ctl.maxDistance = d.VR * 14; camera.far = 4000;
  }
  /* Cherenkov light. In water light goes at c/n, so a particle at nearly c outruns it and the light piles up in a cone, like a sonic boom.
     Light made at distance x along the track has, once the particle has gone s, moved (s-x)/n at an angle with cos = 1/n. So each front is a cone cut off at both ends. The shader keeps it inside the water */
  const AX = 1 / PHYS.NWATER ** 2, RA = Math.sqrt(1 - AX) / PHYS.NWATER;
  function cone(q, w, s, k) { const a = V(w.a), d = V(w.b).sub(a), L = d.length(); if (s <= 0 || k <= 0.01 || L < 0.01) { q.visible = false; return; } d.divideScalar(L); const x = Math.min(s, L), u = new THREE.Vector3(Math.abs(d.y) < 0.9 ? 0 : 1, Math.abs(d.y) < 0.9 ? 1 : 0, 0).cross(d).normalize(), v = d.clone().cross(u), A = a.clone().addScaledVector(d, s * AX), B = a.clone().addScaledVector(d, x + (s - x) * AX), p = q.geometry.attributes.position; for (let i = 0; i <= 48; i++) { const f = i / 48 * Math.PI * 2, c = Math.cos(f), z = Math.sin(f); [[A, s * RA], [B, (s - x) * RA]].forEach(([o, r], j) => p.setXYZ(i * 2 + j, o.x + (u.x * c + v.x * z) * r, o.y + (u.y * c + v.y * z) * r, o.z + (u.z * c + v.z * z) * r)); } p.needsUpdate = true; q.material.uniforms.uK.value = k; q.visible = true; }
  /* share of the light the sensor has collected by t ns after the particle entered. TOY: the light bounces off the walls a few times */
  const gather = dt => { const T = det.tank * PHYS.NWATER / PHYS.VMU; return dt < 0.3 * T ? 0 : 1 - Math.exp(-(dt - 0.3 * T) / (0.8 * T)); };
  function placeGuide() { guide.clear(); const a = tiltNow; if (a < 0.01) return; const R = det.H + 9, mk = (pts, col) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.8 })), arc = []; for (let i = 0; i <= 24; i++) { const t = a * i / 24; arc.push(new THREE.Vector3(Math.sin(t) * R, Math.cos(t) * R, 0)); } guide.add(mk([new THREE.Vector3(), new THREE.Vector3(0, R + 4, 0)], '#8b8496'), mk([new THREE.Vector3(), new THREE.Vector3(Math.sin(a), Math.cos(a), 0).multiplyScalar(R + 4)], COL.mu), mk(arc, COL.mu)); }
  function tilt(deg, now) { want = deg * Math.PI / 180; if (now) tiltNow = want + 1e-9; }
  function view(k = 0) { const R = det.VR * (camera.aspect < 0.9 ? 6.6 : 5.1), p = [[0.62, 0.3, 0.74], [0.001, 1, 0.02], [0, 0.03, 1]][k]; ctl.target.set(0, det.mid, 0); camera.position.set(...p.map(x => x * R)).add(ctl.target); ctl.update(); }

  /* ---- a run: tracks flash and fade ---- */
  const path = (t, m, i, col, k) => { for (let q = 1; q < t.path.length && i < 600; q++) rod(m, i++, V(t.path[q - 1]), V(t.path[q]), col, k); return i; };
  function flash(ev, ok) { if (flying.length > 45) flying.shift(); flying.push({ ev, ok, life: 1, tail: 3.2 }); if (ev.tank > 0 && block.water) wet = 1; for (const h of ev.hits) { const b = bars[h.j]?.[h.i]; if (!b) continue; if (det.type === 'gm') b.glow = 1; else { b.age = 0; b.u.uH.value = -(b.ax ? h.at[0] : h.at[1]); b.on = [h.a >= det.thr, h.b >= det.thr]; } } }
  let wet = 0, heldList = [], hot = null;
  function hold(list, pick) { heldList = list; let i = 0; for (const e of list) for (const t of e.tracks) i = path(t, held, i, COL.mu, 0.42); held.count = i; flush(held); for (const p of bars) for (const b of p) b.pick = 0; for (const [j, i] of pick) if (bars[j]?.[i]) bars[j][i].pick = 1; }

  /* where an x strip and a y strip that both fired cross: the one square the detector can name */
  const squares = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, toneMapped: false }), 200); squares.frustumCulled = false; squares.count = 0; squares.renderOrder = 5; rig.add(squares);
  function square(i, ev) { if (det.type !== 'xy') return i; for (let l = 0; l < det.layers && i < 200; l++) { const x = ev.hits.find(h => h.on && h.j === 2 * l), y = ev.hits.find(h => h.on && h.j === 2 * l + 1); if (!x || !y) continue; M.compose(V([bars[x.j][x.i].pos, bars[y.j][y.i].pos, (det.planes[x.j].z + det.planes[y.j].z) / 2]), Q.identity(), new THREE.Vector3(det.w * 0.94, 1, det.w * 0.94)); squares.setMatrixAt(i, M); squares.setColorAt(i++, c.set(COL.mu).multiplyScalar(0.75)); } return i; }

  /* ---- one particle, followed in nanoseconds ---- */
  let solo = null; const head = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff6cf', toneMapped: false })); head.visible = false; rig.add(head);
  const dark = b => { b.u.uA.value = b.u.uF.value = b.u.uC.value = 0; b.u.uR.value = -9; for (const e of b.ends) e.material.emissive.set('#000'); };
  /* mesh end 0 is at the bar's own z = -L/2, which is +y or +x in sim. h.a belongs to the - side and h.b to the + side */
  const sensors = (b, R, okA, okB, k) => { const at = b.u.uH.value; b.ends.forEach((e, n) => { const far = n ? b.L / 2 - at : b.L / 2 + at, ok = n ? okA : okB; e.material.emissive.set(R >= far && k > 0.02 ? (ok ? COL.ok : COL.bad) : '#000'); e.material.emissiveIntensity = (solo ? 2.2 : 1.3) * k; }); };
  function clearOne() { solo = null; for (const q of cones) q.visible = false; if (one) one.count = 0; if (head) head.visible = false; for (const p of bars) for (const b of p) { b.age = 99; dark(b); } }
  function setOne(ev) { clearOne(); hot = null; solo = ev; flying.length = 0; held.count = 0; for (const p of bars) for (const b of p) b.glow = b.pick = 0; }
  function drawOne(t) {
    let i = 0; const mainTrack = solo.tracks[0]; for (const tr of solo.tracks) { const col = tr.k === 'mu' ? COL.mu : COL.el; let s = (t - solo.t0) * PHYS.VMU + tr.s0, tip = null; for (let q = 1; q < tr.path.length; q++) { const a = V(tr.path[q - 1]), b = V(tr.path[q]), L = a.distanceTo(b); if (s <= 0) break; const f = Math.min(1, s / L), e = a.clone().lerp(b, f); rod(one, i++, a, e, col, 0.9); tip = e; s -= L; } if (tr === mainTrack) { head.visible = !!tip; if (tip) head.position.copy(tip); head.scale.setScalar(fat); head.material.color.set(col).lerp(new THREE.Color('#fff'), 0.5); } }
    one.count = i; flush(one);
    for (const p of bars) for (const b of p) { b.glow = 0; dark(b); } let all = true;
    for (const h of solo.hits) { const b = bars[h.j][h.i], dt = t - h.t; if (dt < 0) { all = false; continue; } if (det.type === 'gm') { b.glow = Math.max(b.glow, 0.95 * Math.exp(-dt / 1.6)); continue; }
      const R = dt * PHYS.VLIGHT, v = b.ax ? h.at[0] : h.at[1]; b.u.uH.value = -v; b.u.uR.value = R + 0.6; b.u.uF.value = 1; b.u.uA.value = 0.75; b.u.uC.value = 0.35 + 0.65 * Math.exp(-dt / 0.35); sensors(b, R, h.a >= det.thr, h.b >= det.thr, 1); if (R < b.L / 2 + Math.abs(v)) all = false; }
    squares.count = all ? square(0, solo) : 0; flush(squares);
  }

  function size() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(w, h); camera.aspect = w / h; aim(w, h); }
  /* keep the detector in the middle of whatever the side panels leave free */
  function aim(w = host.clientWidth, h = host.clientHeight) { camera.setViewOffset(w, h, (pad[1] - pad[0]) / 2, pad[2] || 0, w, h); camera.updateProjectionMatrix(); }
  function frame(dt, t) {
    if (pad.some((x, i) => Math.abs(x - goal[i]) > 0.3)) { pad = pad.map((x, i) => x + (goal[i] - x) * Math.min(1, dt * 9)); aim(); }
    if (want !== null && Math.abs(want - tiltNow) > 1e-4) { tiltNow += (want - tiltNow) * Math.min(1, dt * 7); if (Math.abs(want - tiltNow) < 0.002) tiltNow = want; rig.rotation.z = -tiltNow; placeGuide(); }
    rig.rotation.z = -tiltNow; floor.position.y = det.low * Math.cos(tiltNow) - (det.foot / 2 + 2.5) * Math.sin(tiltNow) - 1;
    if (block.water) { wet = solo ? 0 : Math.max(0, wet - dt * 2.2); block.water.material.emissiveIntensity = solo ? 0.45 * gather(t - solo.tWater) : wet * 0.22; block.eye.material.emissiveIntensity = solo ? 2.4 * gather(t - solo.tWater) : wet * 1.5;
      let n = 0; if (solo) for (const tr of solo.tracks) { if (tr.wet && n < cones.length) { const s = (t - tr.tIn) * PHYS.VMU; cone(cones[n++], tr.wet, s, 0.75 * Math.exp(-Math.max(0, s - 1.3 * det.tank) / (0.8 * det.tank))); } }
      else for (const f of flying) for (const tr of f.ev.tracks) if (tr.wet && n < cones.length) { const age = 3.2 - f.tail; if (age < 1.4) cone(cones[n++], tr.wet, age * det.tank * 2.2, 0.55 * (1 - age / 1.4)); }
      for (; n < cones.length; n++) cones[n].visible = false; } else for (const q of cones) q.visible = false;
    if (solo) drawOne(t); else { let i = 0; if (hot && !flying.some(f => f.ev === hot) && !heldList.includes(hot)) hot = null; for (const f of flying) { const h = f.ev === hot; if (!h) { f.life = Math.max(0, f.life - dt * 1.5); f.tail -= dt; } /* after the flash a faint line stays a few seconds, long enough to click */ const k = h ? 1 : Math.max(f.life * (f.ok ? 0.85 : 0.3), (f.ok ? 0.2 : 0.11) * Math.min(1, f.tail)); if (k > 0.004) for (const tr of f.ev.tracks) i = path(tr, live, i, h ? '#ffffff' : f.ok ? COL.mu : COL.bad, k); } if (hot && heldList.includes(hot)) for (const tr of hot.tracks) i = path(tr, live, i, '#ffffff', 1); for (let q = flying.length - 1; q >= 0; q--) if (flying[q].tail <= 0 && flying[q].ev !== hot) flying.splice(q, 1); live.count = i; flush(live); i = 0; for (const f of flying) if (f.ok && f.life < 0.8 && f.life > 0.25) i = square(i, f.ev); squares.count = i; flush(squares); }
    live.visible = !solo;
    for (const p of bars) for (const b of p) { if (!solo) { b.glow = Math.max(0, b.glow - dt * 3); if (b.age < 2) { b.age += dt; const R = b.age * 90, k = Math.max(0, 1 - b.age / 0.65) ** 1.3; b.u.uR.value = R + 0.6; b.u.uF.value = k; b.u.uA.value = k * 0.8; b.u.uC.value = k; if (k > 0) sensors(b, R, ...b.on, k); else dark(b); } } b.mesh.material.emissiveIntensity = b.glow * 0.8 + b.pick * 0.55; b.mesh.material.opacity = (det.type === 'gm' ? 0.42 : 0.2) + 0.3 * Math.max(b.glow, b.pick); }
    ctl.update(); comp.render();
  }
  /* what is under the pointer: a track first, then a part of the detector */
  const ray = new THREE.Raycaster(), P2 = new THREE.Vector2();
  function pick(px, py, reach = 11) { const w = host.clientWidth, h = host.clientHeight; let best = null, bd = reach; if (!solo) { rig.updateMatrixWorld(); const scr = p => { const v = rig.localToWorld(V(p)).project(camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h, v.z]; }; for (const ev of new Set([...flying.map(f => f.ev), ...heldList])) for (const tr of ev.tracks) for (let q = 1; q < tr.path.length; q++) { const a = scr(tr.path[q - 1]), b = scr(tr.path[q]); if (a[2] > 1 || b[2] > 1) continue; const X = b[0] - a[0], Y = b[1] - a[1], s = Math.max(0, Math.min(1, ((px - a[0]) * X + (py - a[1]) * Y) / (X * X + Y * Y || 1))), D = Math.hypot(a[0] + s * X - px, a[1] + s * Y - py); if (D < bd) { bd = D; best = ev; } } } if (best) return { ev: best }; P2.set(px / w * 2 - 1, 1 - py / h * 2); ray.setFromCamera(P2, camera); const hit = ray.intersectObject(body, true).find(x => x.object.userData.what); return hit ? hit.object.userData : null; }
  return { gather, pick, set hot(e) { hot = e; }, canvas: renderer.domElement, rebuild, tilt, view, flash, hold, setOne, clearOne, size, frame, setPad: p => { goal = p; if (!pad) pad = [...p]; size(); }, camera, get tiltNow() { return tiltNow; } };
}
