'use strict';
// ---- the bow, drawn and loosed. Hold to draw: the gauge fills, the view narrows, and a dotted arc shows where the arrow will come down.
// Let go and a real arrow flies: it drops as it goes, so a far shot wants aiming high. It hits whatever it meets first: a warrior, a wild Kin,
// a balloon, a target, or the ground, where it sticks for a while. A full draw flies fastest and hits hardest; a quick flick barely carries ----
const Archery = (() => {
  const GRAV = 9, DRAW_T = 0.9, MIN = 0.15, LIFE = 5, STUCK = 15;
  const flying = [], stuck = [];
  let draw = null, preview = null, gauge = null, hinted = 0, noAmmoT = 0, loose = 0; /* loose: the snap of the string, 1 just after letting go, for the arms */

  function bowReady() {
    const p = G.player, sel = p.selected && p.selected(), it = sel && ITEMS[sel];
    if (!it) return false; const bw = Combat.bow(); if (!bw || bw === 'raygun') return false;
    return (it.bow && sel !== 'raygun') || (!!it.arrow && Combat.anyBow());
  }
  const charge = () => draw ? Math.min(1, draw.t / DRAW_T) : 0;
  const speedOf = (c) => 10 + 28 * c; /* slow enough to watch it go */
  function launch(c) {
    const p = G.player, eye = p.eye(), f = U.forwardVec(p.yaw, p.pitch), v = speedOf(c);
    return { x: eye.x + f[0] * 0.6, y: eye.y - 0.12 + f[1] * 0.6, z: eye.z + f[2] * 0.6, vx: f[0] * v, vy: f[1] * v, vz: f[2] * v };
  }
  // what is at this point: a warrior, a wild Kin, or a block that stops arrows (torches, plants and ladders let them through)
  function hitAt(x, y, z) {
    for (const f of (Combat.foeList ? Combat.foeList() : [])) { if (f.state === 'down') continue; if (Math.hypot(x - f.x, z - f.z) < 0.55 && y > f.y && y < f.y + 2) return { foe: f }; }
    const kinNear = (pad) => { for (const e of Wild.list) { if (!e || !e.model || !e.kin) continue; const r = Math.max(0.7, e.model.radius * e.model.scale), h = e.model.height * e.model.scale, cy = e.y + h / 2 + (e.hover || 0);
      if (Math.hypot(x - e.x, z - e.z) < r + 0.25 + pad && Math.abs(y - cy) < Math.max(h / 2, 0.6) + 0.3 + pad) return e; } return null; }; /* a little generous: small Kin are hard enough to hit on a phone */
    { const e = kinNear(0); if (e) return { kin: e }; }
    const id = G.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
    if (id === B.BALLOON || id === B.TARGET) return { block: { id, x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) } };
    if (id && BLOCKS[id] && BLOCKS[id].solid && !BLOCKS[id].partial) { const e = kinNear(0.6); if (e) return { kin: e }; } /* skimmed in at its feet: that counts */
    if (id && BLOCKS[id] && BLOCKS[id].solid && !BLOCKS[id].partial) return { block: { id, x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }, ground: true };
    return null;
  }
  function simulate(a, cb) { // steps a flight until it hits something or runs out: cb(point, t) on the way
    const s = Object.assign({}, a); let t = 0;
    while (t < LIFE) { const dt = 1 / 120; s.vy -= GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; t += dt;
      if (cb) cb(s, t); const h = hitAt(s.x, s.y, s.z); if (h) return { hit: h, at: { x: s.x, y: s.y, z: s.z }, t };
      if (s.y < 0) break; }
    return { hit: null, at: { x: s.x, y: s.y, z: s.z }, t };
  }

  function showGauge(c) {
    if (!gauge) { gauge = document.createElement('div'); gauge.id = 'drawgauge'; gauge.innerHTML = '<i></i><span></span>'; document.body.appendChild(gauge); }
    gauge.classList.remove('hidden'); gauge.querySelector('i').style.width = Math.round(c * 100) + '%'; gauge.classList.toggle('full', c >= 1);
    gauge.querySelector('span').textContent = c < MIN ? 'Drawing…' : c >= 1 ? 'Full draw · let go' : 'Let go to loose';
  }
  const hideGauge = () => { if (gauge) gauge.classList.add('hidden'); };

  function fire(c) {
    const p = G.player, bw = Combat.bow(), ammo = draw.ammo; if (!ammo || !p.has(ammo)) return;
    p.take(ammo, 1); Combat.use(bw, 1); UI.sfx('twang'); loose = 1; UI.renderHotbar && UI.renderHotbar();
    const shot = Object.assign(launch(c), { ammo, power: 0.55 + 0.45 * c, t: 0, trail: [] }); flying.push(shot);
    G.stats.arrowsLoosed = (G.stats.arrowsLoosed || 0) + 1;
  }

  // called every frame by the game. Returns true when it has taken the hold away from mining
  function update(dt, input) {
    // arrows in the air
    for (let i = flying.length - 1; i >= 0; i--) { const a = flying[i]; let done = null; dt = Math.min(dt, 0.1); const n = Math.max(2, Math.ceil(Math.hypot(a.vx, a.vy, a.vz) * dt / 0.2));
      for (let k = 0; k < n && !done; k++) { const d = dt / n; a.vy -= GRAV * d; a.x += a.vx * d; a.y += a.vy * d; a.z += a.vz * d; a.t += d; done = hitAt(a.x, a.y, a.z); }
      a.trail.push([a.x, a.y, a.z]); if (a.trail.length > 7) a.trail.shift();
      if (done) { flying.splice(i, 1); if (done.ground || done.block) UI.sfx('thunk'); if (done.ground) { { const sp = Math.hypot(a.vx, a.vy, a.vz) || 1; stuck.push({ x: a.x - a.vx / sp * 0.35, y: a.y - a.vy / sp * 0.35 + 0.05, z: a.z - a.vz / sp * 0.35, yaw: Math.atan2(a.vx, a.vz), t: 0 }); } if (stuck.length > 30) stuck.shift(); }
        try { G.arrowLand(a.ammo, Object.assign({ power: a.power }, done)); } catch (e) { console.warn(e); } continue; }
      if (a.t > LIFE || a.y < 0) flying.splice(i, 1); }
    loose = Math.max(0, loose - dt * 2.8);
    for (let i = stuck.length - 1; i >= 0; i--) { stuck[i].t += dt; if (stuck[i].t > STUCK) stuck.splice(i, 1); }

    if (!bowReady() || (typeof Battle !== 'undefined' && Battle.active) || G.paused) { if (draw) { draw = null; hideGauge(); preview = null; G.aimZoom = 0; } return false; }
    if (input.mine) {
      if (!draw) { const p = G.player, sel = p.selected(), ammo = G.pickAmmo(ITEMS[sel] && ITEMS[sel].arrow ? sel : null);
        if (!ammo) { if (performance.now() > noAmmoT) { noAmmoT = performance.now() + 3000; UI.toast('No arrows. Craft them at a table: 1 wood, 1 stone, 1 frond makes 6.', 'bad'); } return true; }
        draw = { t: 0, ammo }; UI.sfx('click'); }
      const was = charge(); draw.t += dt; const c = charge(); if (was < 1 && c >= 1) UI.sfx('creak'); showGauge(c); G.aimZoom = c;
      // the arc: dots every so often, and where it comes down
      if (c >= MIN) { const pts = []; let last = 0; const r = simulate(launch(c), (s, t) => { if (t - last > 0.07) { last = t; pts.push({ x: s.x, y: s.y, z: s.z }); } }); preview = { pts: pts.slice(1), end: r.at, on: r.hit && (r.hit.kin || r.hit.foe) ? 'target' : r.hit ? 'ground' : null }; }
      else preview = null;
      return true;
    }
    if (draw) { const c = charge(); if (c >= MIN) fire(c); else UI.toast('Hold longer to draw the bow.'); draw = null; preview = null; hideGauge(); G.aimZoom = 0; return true; }
    return false;
  }
  function hint() { if (performance.now() < hinted) return; hinted = performance.now() + 4000; UI.toast('Hold to draw the bow, let go to loose. The longer you hold, the further and harder it flies. It drops as it goes: aim above anything far away. The dotted arc shows where it lands.'); }

  const arrowMesh = () => R.entityMesh('fx:playerarrow', (mb) => { mb.tube([[0, 0, -0.42], [0, 0, 0.36]], [0.03, 0.03], [0.6, 0.45, 0.25], { segs: 4 }); mb.blob(-0.035, -0.035, 0.34, 0.035, 0.035, 0.46, 1, [0.75, 0.75, 0.8], { n: 2 }); mb.blob(-0.07, -0.01, -0.46, 0.07, 0.01, -0.3, 1, [0.95, 0.95, 0.95], { n: 2 }); });
  function entities() {
    const out = [];
    const puff = R.entityMesh('fx:arrowtrail', (mb) => mb.blob(-0.04, -0.04, -0.04, 0.04, 0.04, 0.04, 1, [1, 1, 0.92], { emis: true, n: 2 }));
    for (const a of flying) { for (const q of a.trail) out.push({ x: q[0], y: q[1], z: q[2], yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, noShadow: true, mesh: puff }); }
    for (const a of flying) out.push({ x: a.x, y: a.y, z: a.z, yaw: Math.atan2(a.vx, a.vz), scale: 1.5, hover: 0, skyMul: 1, isFx: true, noOutline: true, mesh: arrowMesh() });
    for (const s of stuck) out.push({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, scale: 1.5, hover: 0, skyMul: 1, isFx: true, noOutline: true, mesh: arrowMesh() });
    if (preview) {
      const dot = R.entityMesh('fx:aimdot', (mb) => mb.blob(-0.07, -0.07, -0.07, 0.07, 0.07, 0.07, 1, [1, 1, 1], { emis: true, n: 2 }));
      for (const q of preview.pts) out.push({ x: q.x, y: q.y, z: q.z, yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, noShadow: true, mesh: dot });
      const col = preview.on === 'target' ? [1, 0.35, 0.3] : [1, 0.9, 0.4];
      out.push({ x: preview.end.x, y: preview.end.y, z: preview.end.z, yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, noShadow: true, mesh: R.entityMesh('fx:aimend:' + preview.on, (mb) => { mb.blob(-0.24, -0.24, -0.24, 0.24, 0.24, 0.24, 1, col, { emis: true, n: 3 }); }) });
    }
    return out;
  }
  return { update, entities, hint, bowReady, _sim: (c) => simulate(launch(c)), get drawing() { return !!draw; }, get charge() { return charge(); }, get loose() { return loose; }, get flying() { return flying.length; } };
})();
