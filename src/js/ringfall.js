'use strict';
/* THE RINGFALL (v366). Dude, 26 Dec 2026, from the top of the Tangle: "the cloud on the right, it's got that very cool kin ... But then the cloud on the left, there's like nothing to do. There's like one
   person kind of gives me a task or whatever, and there is some kin ... it seems an awful lot just to get to that one place ... on the left there should be something else ... a little quest or something
   to do ... the cloud on the right is fantastic, don't change it."

   What it is. To the left of the Tangle's highest landing seven hoops of withy hang in the air, each under its own puff of cloud, in a line that jinks once and then sweeps round and down to a small cloud
   eighteen blocks below. Hester Withy weaves them and lives on that cloud. (Under the last hoops, eight lower again, a broad shelf of cloud with a stair up catches whoever came in under them.) You run off the landing on her side, open the wing and come down through as many as you can in one fall. The hoops are hung on
   the line the wing flies by itself, so the flying is in the steering: dive and you are under the next one. She counts. Three hoops in one fall pays for her rope, five is worth Sky Cartridges, and all
   seven is the Kite Tail: it streams out behind your wing ever after and she turns a third quicker for it. A raft under a balloon goes from her cloud back up to the landing, so another go is a quarter
   of a minute away.

   Three things make it fair. THE AIR IS STILL: the wind is kept out of the round of sky the hoops hang in (lee), or no line could be hung. NOBODY IS DROPPED: under the last hoops, eight below her
   cloud, a broad shelf of cloud with a stair up catches whoever came in under them, and a lower lip on her cloud catches whoever was only a little short. AND IT CAN BE SEEN: the hoops and her pennant
   push a phone's haze back for themselves, so the whole string shows from the landing.

   Where things are is the Tangle's plan (tangle.js: plan().ring). This file is the game of it: the run, the count, Hester, what she gives, the hoops and her things as they are drawn, and the tail.
   A run begins when he goes through the plane of the first hoop in the air (through it or wide of it) and ends when his feet are on anything. A hoop is taken if the middle of him crosses its plane
   inside it. Nothing is handed over by a pop-up: she hands it over when he speaks to her (as with the rare pieces). State: G.stats.sky.ring = { met, runs, best, bestT, last, paid: {3,5,7} };
   G.stats.sky.tail = 1 once he has the Kite Tail (read by player.js for the turn and by the main loop for the drawing). */
const Ringfall = (() => {
  let G = null, run = null, prev = null, hud = null, hudTO = 0, shown = null, tailH = [];
  const N = 7, TIERS = [3, 5, 7], WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'], TAU = Math.PI * 2;
  const S = () => { const sk = G.stats.sky || (G.stats.sky = {}); const s = sk.ring || (sk.ring = {}); if (!s.paid) s.paid = {}; s.best = s.best || 0; s.runs = s.runs || 0; return s; };
  const site = () => { try { return typeof Sky !== 'undefined' && Sky.sites ? (Sky.sites().find(s => s.kind === 'tree') || null) : null; } catch (e) { return null; } };
  const ring = () => { const k = site(); if (!k) return null; try { return Tangle.plan(k).ring || null; } catch (e) { return null; } };
  function init(g) { G = g; run = null; prev = null; shown = null; tailH = []; clearTimeout(hudTO); hudShow(null); }
  function hudShow(txt) { try { if (txt == null) { if (hud) hud.classList.remove('on'); return; } if (!hud) { hud = document.createElement('div'); hud.id = 'ringcount'; document.body.appendChild(hud); } hud.textContent = txt; hud.classList.add('on'); } catch (e) { /* no page to write on (a test) */ } }
  const owed = (s) => TIERS.filter(t => (s.best || 0) >= t && !s.paid[t]);

  /* ---- every frame: has he gone through a hoop, and has he landed ---- */
  function update(dt, p) { if (!G || !p) return; if (shown && performance.now() > shown.until) shown = null;
    if (G.worldId !== 'earth') { run = null; prev = null; return; } const Rg = ring(); if (!Rg) return; const L = Rg.left;
    if (Math.hypot(p.x - L.x, p.z - L.z) > 150) { if (run) { run = null; hudShow(null); } prev = null; return; }
    const cy = p.y + 0.9, air = !p.onGround && !p.mount && !p.flying && !p.inWater && !(typeof Battle !== 'undefined' && Battle.active);
    if (air && prev) for (const h of Rg.hoops) { if (run ? run.j[h.i] != null : h.i !== 0) continue; /* a run begins at the first hoop and at no other; each hoop is judged once in a run */
      const d0 = (prev.x - h.x) * h.nx + (prev.z - h.z) * h.nz, d1 = (p.x - h.x) * h.nx + (p.z - h.z) * h.nz; if (!(d0 < 0 && d1 >= 0)) continue;
      const q = d0 / (d0 - d1), x = prev.x + (p.x - prev.x) * q, y = prev.y + (cy - prev.y) * q, z = prev.z + (p.z - prev.z) * q, off = Math.hypot(x - h.x, y - h.y, z - h.z); if (off > 9) continue; /* nowhere near it: not this hoop's business */
      if (!run) { run = { j: [], n: 0, t: 0, low: 0 }; shown = null; }
      const ok = off <= Rg.R; /* the middle of him inside the hoop */ run.j[h.i] = ok ? 1 : 0; if (!ok && y < h.y - Rg.R * 0.7) run.low++; /* he went under it */ if (ok) { run.n++; try { UI.sfx('hoop' + run.n); } catch (e) {} } hudShow(run.n + ' of ' + N); clearTimeout(hudTO); }
    prev = air ? { x: p.x, y: cy, z: p.z } : null;
    if (run) { run.t += dt; G.repelUntil = Math.max(G.repelUntil || 0, performance.now() + 4000); /* nothing wild comes for a man in the middle of his fall, or as he lands */ if (!air) finish(p, Rg); } }
  function onCloud(p, Rg) { const L = Rg.left, lp = Rg.lip, sh = Rg.shelf; return (Math.hypot(p.x - L.x, p.z - L.z) < L.R + 2.5 && Math.abs(p.y - L.top) < 3.5) || (Math.hypot(p.x - lp.x, p.z - lp.z) < lp.R + 2 && Math.abs(p.y - lp.top) < 3.5) || (!!sh && Math.hypot(p.x - sh.x, p.z - sh.z) < sh.R + 3 && p.y > sh.top - 2 && p.y < L.top + 2); } /* on her cloud, its lip, the shelf or the stair between */
  function finish(p, Rg) { const r = run; run = null; const s = S(), on = onCloud(p, Rg), secs = r.t, was = s.best || 0;
    shown = { j: r.j, until: performance.now() + 6000 }; clearTimeout(hudTO); hudTO = setTimeout(() => { if (!run) hudShow(null); }, 3500); /* by the clock on the wall: it comes down even if he has left this world by then */ s.runs++; s.last = r.n; if (r.n > was) s.best = r.n; if (r.n === N && (!s.bestT || secs < s.bestT)) s.bestT = +secs.toFixed(1);
    const due = owed(s).length > 0;
    if (r.n === N) { try { UI.sfx(was < N ? 'fanfare' : 'gift'); } catch (e) {} UI.toast(was < N ? (on ? 'All seven hoops, in one fall. Hester Withy is on her feet.' : 'All seven hoops, in one fall. Hester Withy saw it from her cloud.') : `All seven again, in ${secs.toFixed(1)} seconds.`, 'good'); }
    else UI.toast(`${WORD[r.n]} of the seven hoops.` + (r.low >= 2 && !s.paid[5] ? ' You came in under them: take your thumb off forward and only steer.' : '') + (due ? (on ? ' Hester Withy has something for you.' : ' Hester Withy, on the cloud under the last hoop, has something for you.') : r.n > was && was > 0 ? ' Your best yet.' : ''), r.n >= 3 ? 'good' : undefined); }

  /* THE STILL AIR. Up here the wind is a block or two a second on a clear day and as fast as the wing itself in a gale, and it would carry him off any line a hoop could be hung on. So she has hung them
     in the lee of the Skyroot: inside the round of sky that holds the hoops (plan().ring.mid, midR) the wind does not reach a glider at all, and it comes back over the last five blocks outside it.
     Asked by player.js for every frame of a glide: 1 is all of the wind, 0 none */
  function lee(p) { if (!G || G.worldId !== 'earth') return 1; if (run) return 0; const Rg = ring(); if (!Rg) return 1; if (p.y < Rg.left.top - 8 || p.y > Rg.top + 10) return 1; const d = Math.hypot(p.x - Rg.mid[0], p.z - Rg.mid[1]); return d <= Rg.midR ? 0 : d >= Rg.midR + 5 ? 1 : (d - Rg.midR) / 5; }

  /* ---- Hester Withy ---- */
  function person(k) { try { if (typeof Campaign === 'undefined' || Campaign.hasPerson('sky_hester')) return; const P = Tangle.plan(k), Rg = P.ring; if (!Rg) return; const L = Rg.left, x = Math.floor(Rg.hester[0]), z = Math.floor(Rg.hester[1]);
      const n = Campaign.spawnPerson('sky_hester', 'Hester Withy', 'ringer', x, z, { body: '#a8502c', belly: '#ecd2ae', accent: '#f2c14e' }, []); n.x = x + 0.5; n.y = L.top; n.z = z + 0.5; n.yaw = Math.atan2(-(Rg.lip.x - n.x), -(Rg.lip.z - n.z)); /* she watches the way they come in */ } catch (e) { if (!person._w) { person._w = 1; console.warn('ringfall person:', e.message); } } }
  const PAY = { 3: { shards: 150, lines: ['Three. I counted.', 'That pays for the rope you frayed.'] },
    5: { shards: 350, carts: 3, lines: ['Five. Now you are flying it and not falling down it.', 'Sky Cartridges. The young ones off the top cloud will sit still for these, sometimes.'] },
    7: { tail: 1, xp: 400, lines: ['Seven. All seven in one fall. Nobody has done that since the man I made this for.', 'A kite tail. Tie it to the back of your wing. It steadies her, and she comes round quicker in a turn.', 'That is his wing you are flying. I know the stitching. Wren went down to live under his mountain and never came back up for the tail. It is yours.'] } };
  function talk(n, say) { const s = S(), p = G.player, lines = [], first = !s.met; s.met = 1;
    if (first) lines.push('Hester Withy. I weave the hoops. Seven of them, from the high landing down to this cloud.', 'The young ones off the top cloud learn their turns in them. Nobody else comes this side.');
    const due = owed(s);
    if (due.length) { const top = due[due.length - 1]; if (first) lines.push('I watched you come down.'); lines.push(...PAY[top].lines); if (due.length > 1) lines.push(due.length === 2 ? `And what ${WORD[due[0]].toLowerCase()} was worth is in with it.` : 'And what three and five were worth is in with it.');
      return say(lines, () => { let sh = 0, carts = 0, tail = false, xp = 0; for (const t of due) { s.paid[t] = 1; sh += PAY[t].shards || 0; carts += PAY[t].carts || 0; xp += PAY[t].xp || 0; if (PAY[t].tail) tail = true; }
        if (sh) { G.shards += sh; UI.toast(`+${sh} Shards.`, 'good'); } if (carts) { p.add('snare_sky', carts); UI.toast(`${carts} Sky Cartridges, tied in a twist of withy.`, 'good'); } if (xp && typeof G.addTrainerXp === 'function') try { G.addTrainerXp(xp); } catch (e) {}
        if (tail) { (G.stats.sky || (G.stats.sky = {})).tail = 1; try { UI.sfx('quest'); } catch (e) {} try { UI.unlock('The Kite Tail', 'Hester Withy\'s, for all seven hoops of the Ringfall in one fall. It streams out behind your wing from now on, and she turns a third quicker for it.', { kicker: 'The Ringfall' }); } catch (e) {} }
        else try { UI.sfx('gift'); } catch (e) {} try { if (UI.renderHud) UI.renderHud(); } catch (e) {} }); }
    if (first) { lines.push('You have a wing. Go back up and come down through them. Let her fly herself and only steer: dive and you will be under the next one.', 'All seven in one fall and I have something that was made for a flyer. The raft behind me goes up to the landing.'); return say(lines); }
    if (s.paid[7]) return say(['They are your hoops whenever you want them.' + (s.bestT ? ` Your quickest clean fall is ${s.bestT} seconds.` : '')]);
    const b = s.best || 0; if (!b) return say(['You have not been through one yet. Take the raft up. From the landing, run off the edge on this side and open your wing.', 'Let her fly herself and only steer.']);
    return say([`${WORD[b]} is your best. ${b < 3 ? 'Three, and I pay for the rope.' : b < 5 ? 'Five, and there are cartridges in it.' : 'All seven, and there is the thing I made.'}`, b < 5 ? 'Do not dive. Steer early, before you are on top of it.' : 'It is the last two you lose. Keep turning after the sixth.']); }

  /* ---- drawn: the hoops, and her things on the cloud ---- */
  const WITHY = [0.66, 0.5, 0.26], GOLD = [1.0, 0.84, 0.3], GREY = [0.5, 0.5, 0.52], RED = [0.84, 0.27, 0.2], CREAM = [0.96, 0.9, 0.74], ROPE = [0.78, 0.68, 0.46], WHITE = [0.96, 0.97, 1.0], SHADE = [0.84, 0.88, 0.97], DARK = [0.36, 0.26, 0.16];
  function withyRing(mb, cx, cy, cz, r, th, col, tiltX) { const n = 26, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, y = Math.sin(a) * r, x = Math.cos(a) * r; pts.push([cx + x, cy + y * Math.cos(tiltX || 0), cz + y * Math.sin(tiltX || 0)]); } mb.tube(pts, pts.map(() => th), col, { segs: 6, cap0: 'none', cap1: 'none' }); }
  /* a hoop stands in its own x-y plane and you go through it along z. 0 as she hung it, 1 taken in this fall (gold), 2 missed in this fall (grey) */
  function hoopMesh(v) { return R.entityMesh('ringhoop3:' + v, (mb) => { const RH = 2.4, col = v === 1 ? GOLD : v === 2 ? GREY : WITHY;
      withyRing(mb, 0, 0, 0, RH, 0.14, col); withyRing(mb, 0, 0, 0.09, RH - 0.05, 0.07, v === 1 ? WHITE : v === 2 ? GREY : [0.5, 0.36, 0.2]);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.31; mb.ball(Math.cos(a) * RH, Math.sin(a) * RH, 0, 0.21, v === 1 ? WHITE : v === 2 ? GREY : (i % 2 ? RED : CREAM), { n: 2 }); } /* bound with rag every span or so: it is what you see from the landing */
      for (const [dx, len, c] of [[-0.55, 1.5, RED], [0, 2.2, CREAM], [0.55, 1.3, RED]]) mb.plate([[dx - 0.13, -RH + 0.05, 0], [dx + 0.13, -RH + 0.05, 0], [dx + 0.17, -RH - len, 0.3], [dx - 0.09, -RH - len, 0.3]], 0.02, v === 1 ? GOLD : v === 2 ? GREY : c);
      mb.blob(-1.25, RH + 1.35, -0.9, 1.25, RH + 2.9, 0.9, 1, WHITE, { n: 3, soft: 0.7, under: SHADE }); mb.blob(-0.2, RH + 1.9, -0.7, 1.5, RH + 3.2, 0.7, 1, WHITE, { n: 3, soft: 0.7, under: SHADE });
      for (const sx of [-1, 1]) mb.tube([[sx * 1.0, RH * 0.92, 0], [sx * 0.6, RH + 1.7, 0]], [0.03, 0.03], ROPE, { segs: 4, cap0: 'none', cap1: 'none' }); }); }
  /* her things: a post with spare hoops leaning on it, a coil of rope, a bundle of withies, and a tall pole with a kite tail flying from it (what you see from the landing) */
  function campMesh() { return R.entityMesh('ringcamp2', (mb) => { mb.tube([[0, 0, 0], [0, 1.2, 0], [0, 2.3, 0]], [0.1, 0.09, 0.07], DARK, { segs: 6, cap1: 'round' });
      for (let i = 0; i < 3; i++) withyRing(mb, 0.3 + i * 0.2, 1.05, 0.1 + i * 0.13, 1.05, 0.06, i === 1 ? [0.58, 0.44, 0.24] : WITHY, 0.32 + i * 0.05);
      { const n = 14, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU * 2.2; pts.push([-1.2 + Math.cos(a) * (0.34 - i * 0.008), 0.06 + i * 0.012, 0.6 + Math.sin(a) * (0.34 - i * 0.008)]); } mb.tube(pts, pts.map(() => 0.05), ROPE, { segs: 5 }); }
      for (let i = 0; i < 5; i++) mb.tube([[-0.5 + i * 0.07, 0.08 + (i % 2) * 0.07, -1.5], [-0.3 + i * 0.07, 0.1 + (i % 2) * 0.07, 0.4]], [0.035, 0.03], i % 2 ? WITHY : [0.58, 0.44, 0.24], { segs: 5 });
      const px = 1.7, pz = -1.3, ph = 7.2; mb.tube([[px, 0, pz], [px, ph * 0.5, pz], [px, ph, pz]], [0.09, 0.07, 0.05], DARK, { segs: 6, cap1: 'round' }); mb.ball(px, ph + 0.08, pz, 0.1, GOLD, { n: 2 });
      /* the tail on the pole: a line going out on the wind, a bow of cloth every span, dropping as it goes */
      let last = [px, ph - 0.2, pz]; for (let i = 1; i <= 7; i++) { const q = [px + i * 0.62, ph - 0.2 - i * i * 0.028 + Math.sin(i * 1.3) * 0.08, pz + Math.sin(i * 0.9) * 0.16]; mb.tube([last, q], [0.02, 0.02], ROPE, { segs: 4, cap0: 'none', cap1: 'none' }); const c = i % 2 ? RED : CREAM;
        mb.plate([[q[0], q[1], q[2]], [q[0] - 0.06, q[1] + 0.24, q[2] + 0.2], [q[0] + 0.02, q[1] + 0.02, q[2]], [q[0] - 0.06, q[1] + 0.2, q[2] - 0.2]], 0.02, c); mb.plate([[q[0], q[1], q[2]], [q[0] - 0.06, q[1] - 0.24, q[2] + 0.2], [q[0] + 0.02, q[1] - 0.02, q[2]], [q[0] - 0.06, q[1] - 0.2, q[2] - 0.2]], 0.02, c); last = q; } }); }
  function entities(k) { const out = []; if (!G || !k) return out; let P = null; try { P = Tangle.plan(k); } catch (e) { return out; } const Rg = P.ring; if (!Rg || !P._near) return out; const j = run ? run.j : shown ? shown.j : null;
    for (const h of Rg.hoops) out.push({ x: h.x, y: h.y, z: h.z, yaw: Math.atan2(h.nx, h.nz), scale: 1, hover: 0, skyMul: 1, isStatue: true, soft: true, wide: 46, farFog: 44 /* the whole string is meant to be seen from the landing, and a phone's haze begins at thirty-two blocks: these push it back for themselves, as a mast does */, mesh: hoopMesh(j && j[h.i] === 1 ? 1 : j && j[h.i] === 0 ? 2 : 0) });
    out.push({ x: Rg.camp[0], y: Rg.left.top, z: Rg.camp[1], yaw: Math.atan2(Rg.e1[0], Rg.e1[1]) + Math.PI / 2, scale: 1, hover: 0, skyMul: 1, isStatue: true, soft: true, wide: 46, farFog: 44, mesh: campMesh() }); return out; }

  /* ---- the Kite Tail, behind his wing: seven bows on a line, each where the back of the wing was a moment ago ---- */
  function bowMesh(c) { return R.entityMesh('kitebow2:' + c, (mb) => { const col = c ? RED : CREAM; mb.plate([[0, 0, 0], [0.2, 0.17, 0.05], [0.02, 0, 0.02], [0.2, -0.17, 0.05]], 0.02, col); mb.plate([[0, 0, 0], [-0.2, 0.17, 0.05], [-0.02, 0, 0.02], [-0.2, -0.17, 0.05]], 0.02, col); mb.ball(0, 0, 0, 0.055, ROPE, { n: 1 }); }); }
  function tail(p, f, now, open) { const ax = p.x - f[0] * 1.15, ay = p.y + 2.16, az = p.z - f[2] * 1.15; if (tailH.length && (now - tailH[tailH.length - 1].t > 400 || Math.hypot(ax - tailH[tailH.length - 1].x, az - tailH[tailH.length - 1].z) > 6)) tailH = []; /* a new glide, or he has been moved: the line starts again */
    tailH.push({ x: ax, y: ay, z: az, t: now }); while (tailH.length > 2 && now - tailH[0].t > 1400) tailH.shift(); const out = [];
    for (let i = 1; i <= 7; i++) { const lag = i * 62, tt = now - lag; let q = null; for (let h = tailH.length - 1; h > 0; h--) { const a = tailH[h - 1], b = tailH[h]; if (a.t <= tt && tt <= b.t) { const u = (tt - a.t) / Math.max(1, b.t - a.t); q = [a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u]; break; } }
      if (!q) q = [ax - f[0] * i * 0.42, ay, az - f[2] * i * 0.42]; /* not flying long enough yet for the line to have a past: it hangs straight back */
      out.push({ x: q[0], y: q[1] - i * 0.035 + Math.sin(now / 95 + i * 1.7) * 0.05, z: q[2], yaw: p.yaw + Math.sin(now / 130 + i) * 0.5, scale: 0.4 + 0.6 * (open == null ? 1 : open), hover: 0, skyMul: 1, isStatue: true, soft: true, noOutline: true, mesh: bowMesh(i % 2) }); } return out; }

  /* a test, or the Designer's page: as if he had made this many in one fall */
  function designerBest(n) { const s = S(); s.best = Math.max(s.best || 0, n | 0); s.last = n | 0; }
  return { init, update, person, talk, entities, tail, lee, designerBest, N, get run() { return run; }, _S: S, _ring: ring, _owed: () => owed(S()) };
})();
