'use strict';
// ---- the bow, drawn and loosed. Hold to draw: the gauge fills, the view narrows, and a dotted arc shows where the arrow will come down.
// Let go and a real arrow flies: it drops as it goes, so a far shot wants aiming high. It hits whatever it meets first: a warrior, a wild Kin,
// a balloon, a target, or the ground, where it sticks for a while. A full draw flies fastest and hits hardest; a quick flick barely carries ----
const Archery = (() => {
  const GRAV = 9, DRAW_T = 0.9, MIN = 0.15, LIFE = 5, STUCK = 15;
  const flying = [], stuck = [], sparks = [];
  let hitK = 0, draw = null, preview = null, gauge = null, hinted = 0, noAmmoT = 0, loose = 0; /* loose: the snap of the string, 1 just after letting go, for the arms */

  function bowReady() {
    const p = G.player, sel = p.selected && p.selected(), it = sel && ITEMS[sel];
    if (!it) return false; const bw = Combat.bow(); if (!bw || bw === 'raygun') return false;
    return (it.bow && sel !== 'raygun') || (!!it.arrow && Combat.anyBow());
  }
  const charge = () => draw ? Math.min(1, draw.t / DRAW_T) : 0;
  const speedOf = (c) => 10 + 28 * c; /* slow enough to watch it go */
  /* where the middle of the screen points: down the camera's line to the first thing it meets, or far off. The arrow is aimed at that, so the
     reticle tells the truth even with the camera over your shoulder; the drop on a long shot is still yours to allow for */
  function aimDir(eye) {
    const cam = G.camNow, p = G.player; if (!cam) return U.forwardVec(p.yaw, p.pitch);
    const f = U.forwardVec(cam.yaw, cam.pitch); const near = Math.hypot(eye.x - cam.x, eye.y - cam.y, eye.z - cam.z) + 0.4; let T = null;
    for (let t = near; t < 70; t += 0.25) { const x = cam.x + f[0] * t, y = cam.y + f[1] * t, z = cam.z + f[2] * t; if (hitAt(x, y, z)) { T = [x, y, z]; break; } }
    if (!T) T = [cam.x + f[0] * 70, cam.y + f[1] * 70, cam.z + f[2] * 70];
    const d = [T[0] - eye.x, T[1] - eye.y, T[2] - eye.z], L = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / L, d[1] / L, d[2] / L];
  }
  function launch(c) {
    const p = G.player, eye = p.eye(), f = aimDir({ x: eye.x, y: eye.y - 0.12, z: eye.z }), v = speedOf(c);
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

  const colOf = (ammo) => { const h = (Combat.ARROWS && Combat.ARROWS[ammo] && Combat.ARROWS[ammo].col) || '#fff6d8'; return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; };
  /* where it lands: a spray in the arrow's colour, bigger on a Kin or a warrior, and the arrow stays in the Kin a while */
  function burst(a, done) {
    const big = !!(done.kin || done.foe), n = big ? 22 : 8, col = colOf(a.ammo);
    for (let i = 0; i < n; i++) { const th = Math.random() * 6.283, up = Math.random(); const sp = (big ? 3.5 : 2) * (0.5 + Math.random());
      sparks.push({ x: a.x, y: a.y, z: a.z, vx: Math.cos(th) * sp * 0.8 - a.vx * 0.05, vy: (0.5 + up * 2) * (big ? 1.5 : 1), vz: Math.sin(th) * sp * 0.8 - a.vz * 0.05, t: 0, life: 0.35 + Math.random() * 0.35, col }); }
    const tgt = done.kin || done.foe; if (tgt) { hitK = 1; flashRing(); const sp = Math.hypot(a.vx, a.vy, a.vz) || 1; stuck.push({ on: tgt, ox: a.x - tgt.x - a.vx / sp * 0.25, oy: a.y - tgt.y, oz: a.z - tgt.z - a.vz / sp * 0.25, x: a.x, y: a.y, z: a.z, yaw: Math.atan2(a.vx, a.vz), t: STUCK - 5 }); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} }
  }
  /* the scope: a ring in the middle, the edges of the screen blurred and dimmed, closing in as you draw */
  let scope = null;
  function showScope(c, on) {
    if (!scope) { scope = document.createElement('div'); scope.id = 'scope'; scope.innerHTML = '<div class="sc-blur"></div><div class="sc-ring"><i></i><b></b></div>'; document.body.appendChild(scope); }
    scope.classList.toggle('on', !!on); document.body.classList.toggle('scoped', !!on);
    if (on) { scope.style.setProperty('--k', c.toFixed(3)); }
  }
  let mark = null;
  function flashRing() { if (!mark) { mark = document.createElement('div'); mark.id = 'hitmark'; document.body.appendChild(mark); } mark.classList.remove('go'); void mark.offsetWidth; mark.classList.add('go'); } /* a red X where the crosshair is: you hit it */
  function showGauge(c) {
    if (!gauge) { gauge = document.createElement('div'); gauge.id = 'drawgauge'; gauge.innerHTML = '<i></i><span></span>'; document.body.appendChild(gauge); }
    gauge.classList.remove('hidden'); gauge.querySelector('i').style.width = Math.round(c * 100) + '%'; gauge.classList.toggle('full', c >= 1);
    gauge.querySelector('span').textContent = c < MIN ? 'Drawing…' : c >= 1 ? 'Full draw · let go' : 'Let go to loose';
  }
  const hideGauge = () => { if (gauge) gauge.classList.add('hidden'); showScope(0, false); };

  function fire(c) {
    const p = G.player, bw = Combat.bow(), ammo = draw.ammo; if (!ammo || !p.has(ammo)) return;
    p.take(ammo, 1); Combat.use(bw, 1); UI.sfx('twang'); loose = 1; UI.renderHotbar && UI.renderHotbar();
    const shot = Object.assign(launch(c), { ammo, bow: bw, power: 0.55 + 0.45 * c, t: 0, trail: [] }); flying.push(shot);
    G.stats.arrowsLoosed = (G.stats.arrowsLoosed || 0) + 1;
  }

  // called every frame by the game. Returns true when it has taken the hold away from mining
  function update(dt, input) {
    // arrows in the air
    for (let i = flying.length - 1; i >= 0; i--) { const a = flying[i]; let done = null; dt = Math.min(dt, 0.1); const n = Math.max(2, Math.ceil(Math.hypot(a.vx, a.vy, a.vz) * dt / 0.2));
      for (let k = 0; k < n && !done; k++) { const d = dt / n; a.vy -= GRAV * d; a.x += a.vx * d; a.y += a.vy * d; a.z += a.vz * d; a.t += d; done = hitAt(a.x, a.y, a.z); }
      a.trail.push([a.x, a.y, a.z]); if (a.trail.length > 12) a.trail.shift();
      if (done) { flying.splice(i, 1); if (done.ground || done.block) UI.sfx('thunk'); burst(a, done); if (done.ground) { { const sp = Math.hypot(a.vx, a.vy, a.vz) || 1; stuck.push({ x: a.x - a.vx / sp * 0.35, y: a.y - a.vy / sp * 0.35 + 0.05, z: a.z - a.vz / sp * 0.35, yaw: Math.atan2(a.vx, a.vz), t: 0 }); } if (stuck.length > 30) stuck.shift(); }
        try { G.arrowLand(a.ammo, Object.assign({ power: a.power, bow: a.bow }, done)); } catch (e) { console.warn(e); } continue; }
      if (a.t > LIFE || a.y < 0) flying.splice(i, 1); }
    loose = Math.max(0, loose - dt * 2.8); hitK = Math.max(0, hitK - dt * 2.5);
    for (let i = sparks.length - 1; i >= 0; i--) { const q = sparks[i]; q.t += dt; q.vy -= 6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.t > q.life) sparks.splice(i, 1); }
    for (const e of Wild.list) if (e.burnT > 0) { e.burnT -= dt; e.burnTick -= dt; if (Math.random() < dt * 14) sparks.push({ x: e.x + (Math.random() - 0.5) * 0.6, y: e.y + 0.3 + Math.random() * 0.5, z: e.z + (Math.random() - 0.5) * 0.6, vx: 0, vy: 2.5, vz: 0, t: 0, life: 0.4, col: [1, 0.48, 0.15] });
      if (e.burnTick <= 0 && e.kin && e.kin.hp > 1 && !(e.dazed > 0)) { e.burnTick = 1; Wild.strike(e, 0.04, { arrow: true, keepOne: true }); } } /* an Ember Arrow: it burns a little each second */
    for (const e of Wild.list) if (e.frostT > 0) { e.frostT -= dt; if (Math.random() < dt * 8) sparks.push({ x: e.x + (Math.random() - 0.5) * 0.7, y: e.y + Math.random() * 0.8, z: e.z + (Math.random() - 0.5) * 0.7, vx: 0, vy: 0.3, vz: 0, t: 0, life: 0.6, col: [0.7, 0.92, 1] }); } /* frozen: frost glitters off it */
    for (const s of stuck) if (s.on) { s.x = s.on.x + s.ox; s.y = s.on.y + s.oy; s.z = s.on.z + s.oz; if (!Wild.list.includes(s.on)) s.t = STUCK; } /* stuck in a Kin: it goes where the Kin goes */
    for (let i = stuck.length - 1; i >= 0; i--) { stuck[i].t += dt; if (stuck[i].t > STUCK) stuck.splice(i, 1); }

    if (!bowReady() || (typeof Battle !== 'undefined' && Battle.active) || G.paused) { if (draw) { draw = null; hideGauge(); preview = null; G.aimZoom = 0; } return false; }
    if (input.mine) {
      if (!draw) { const p = G.player, sel = p.selected(), ammo = G.pickAmmo(ITEMS[sel] && ITEMS[sel].arrow ? sel : null);
        if (!ammo) { if (performance.now() > noAmmoT) { noAmmoT = performance.now() + 3000; UI.toast('No arrows. Craft them at a table: 1 wood, 1 stone, 1 frond makes 6.', 'bad'); } return true; }
        draw = { t: 0, ammo }; UI.sfx('click'); }
      const was = charge(); draw.t += dt; const c = charge(); if (was < 1 && c >= 1) UI.sfx('creak'); showGauge(c); showScope(c, true); G.aimZoom = c;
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
    const dotOf = (col, r, tag) => R.entityMesh('fx:' + tag + ':' + col.map(v => v.toFixed(2)).join(','), (mb) => mb.blob(-r, -r, -r, r, r, r, 1, col, { emis: true, n: 2 }));
    for (const q of sparks) out.push({ x: q.x, y: q.y, z: q.z, yaw: 0, scale: 1 - q.t / q.life * 0.7, hover: 0, skyMul: 1, isFx: true, noOutline: true, noShadow: true, mesh: dotOf(q.col, 0.07, 'spark') });
    for (const a of flying) { const puff = dotOf(colOf(a.ammo), 0.055, 'trail'); for (const q of a.trail) out.push({ x: q[0], y: q[1], z: q[2], yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, noShadow: true, mesh: puff }); }
    for (const a of flying) out.push({ x: a.x, y: a.y, z: a.z, yaw: Math.atan2(a.vx, a.vz), scale: 2, hover: 0, skyMul: 1, isFx: true, noOutline: true, mesh: arrowMesh() });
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
