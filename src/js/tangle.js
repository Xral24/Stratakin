'use strict';
/* THE TANGLE, AS A CLIMB (v357). Dude, 25 Dec 2026, from the Skyroot: "a bit like Harry Potter, where they've got the moving stairs ... the bridges should like move, so you could like timey jump and everything to get
   there." "Make it like maybe 4 times bigger" (an example of scale). "You go a bit higher ... it goes up. But then you gotta maybe glide from one to the next one sometimes." "You got some moving platforms." "It should be all
   moving bridges, and then like the last one, little island thing, like Cloud Island, where the things stop moving ... You just have to glide, but that's where you need to be at a higher position, because you glide down
   a bit." "Then you can walk up, and then it's the last bit to above the cloud." "Make sure that it's possible."

   What it is. From the deck in the Skyroot's crown one fixed gangway runs out to the first landing. From there the way goes once round the tree, twenty-six blocks out, climbing twenty-four: eleven landings (a round
   plank deck on a bed of cloud, which holds still) and between each pair something that moves:
     a SWING bridge, hinged on a landing, that swings between the next landing and a dead-end one with something on it;
     a FERRY, a raft of planks on a puff of cloud that crosses a gap and climbs as it goes;
     a LIFT, the same raft under a cloud balloon, straight up;
     two BOBBING rafts you jump between, each rising and falling out of step with the other;
     and twice no bridge at all: a GLIDE, down and across.
   The last glide is the long one, from the highest landing down to Cloud Island, a real cloud that hangs over the Skyroot's own crown and does not move. From the island a stair of cloud climbs to the top, above the
   wild cloud, where whatever nests at the end of the Tangle has always nested.

   How it stands up. Nothing that moves is made of blocks. A landing, a raft or a bridge is a "pad" in the book of solid things (player.js, Solids): a flat top you stand on, a disc or a straight deck, at any angle and
   any height. Each mover's place is a function of one clock (clock, in seconds, which only runs while you are near and not in a fight), so the whole thing is the same every time and a test can ask where a bridge will
   be. Whoever stands on a mover is carried with it (update -> carry): turned with a swinging bridge, lifted with a lift. A still landing wins over a mover that overlaps it. Movers dock flush: their tops meet a
   landing's top exactly, and anything that changes height does it clear of the landings and slides in level, so nobody is ever lifted into the underside of the thing he is going to.
   The plan is the same course in every world, turned to face away from where the game began (as the old Tangle's first scrap was), and it is laid out by rule (plan): every leg's length is what its mover needs.

   THE RINGFALL (v366), what is to the LEFT of the highest landing. Dude, 26 Dec 2026: "the cloud on the right, it's got that very cool kin ... But then the cloud on the left, there's like nothing to do ...
   it seems an awful lot just to get to that one place ... on the left there should be something else ... a little quest or something to do ... the cloud on the right is fantastic, don't change it."
   What he had found on the left was wild cloud and whoever happened to be on it. Now there is a place there that belongs to the Tangle: from the highest landing, out to the left (away from the trunk; Cloud
   Island is on the right), seven hoops hang in the air in a line that jinks and then sweeps round and down to a cloud eighteen blocks lower, where Hester Withy, who weaves them, keeps count. The plan holds
   where they are (ring: hoops, the cloud, its lip, the pad a raft leaves from); ringfall.js holds the game of it. A raft under a balloon goes from her cloud back up to the highest landing, so a second try
   is a quarter of a minute away and not the whole climb. Everything is laid out from the launch (out, and on round the way the course runs), so it is the same in every world and clear of Cloud Island
   and of the top, which are both on the other hand. */
const Tangle = (() => {
  let G = null, clock = 0; const PLANS = new Map(), TAU = Math.PI * 2;
  /* v361. Dude, 26 Dec 2026, from the top of it: "make everything 2 times faster ... it's kind of easy. Just make sure that the movement of everything is 2 times faster. That's going to make it quite hard." The whole machine runs on one clock, so the
     clock runs at twice the pace: every swing, crossing, lift and bob takes half as long, and so does every wait at a dock. Every number below (dwell, sweep, speed, period) is still written in the clock's own seconds. */
  const RATE = 2;
  const sm = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function init(g) { G = g; clock = 0; PLANS.clear(); }
  const R_RAFT = 1.5, R_LIFT = 1.4, R_BOB = 1.15, GAP = 1.1 /* between bobbing rafts: a jump */, SLIDE = 0.85 /* how far a raft slides level out of and into a dock */, LAP = 0.15 /* how far a docked raft's rim overlaps a landing's */;
  /* the legs after the first landing: how you get to the next one, how far it is (centre to centre; null = worked out from what the mover needs), how far out from the trunk, how much it climbs, how big it is */
  /* the Ringfall, in blocks from the middle of the highest landing: [out from the trunk, on round the way the course runs]. A jink to the right and back, then one long sweep to the left and down */
  const RING = [[11, 0], [20, -4], [29, -1], [37.5, 4.5], [43, 13.5], [43, 24], [37, 32.5]], RLAND = [22, 30] /* the middle of her cloud */, RDROP = 18 /* how far below the landing its top is */, RHOOP = 2.4 /* a hoop, across the half of it */, GLIDE = 7.5 / 1.55 /* blocks forward for one down, on Earth, hands off (player.js) */;
  const LEGS = [
    { kind: 'swing', len: 12.2, rho: 21.5, rise: 0, r: 2.4, spur: -75, dwell: 6, sweep: 4 },
    { kind: 'ferry', len: 13, rho: 26, rise: 3, r: 2.4 },
    { kind: 'rafts', len: null, rho: 26, rise: 3, r: 2.4 },
    { kind: 'lift', len: null, rho: 26, rise: 7, r: 2.6 },
    { kind: 'glide', len: 17.1, rho: 26, rise: -7, r: 4.5 },
    { kind: 'swing', len: 12.6, rho: 26, rise: 0, r: 2.4, spur: 78, dwell: 5, sweep: 3.5, jump: 1.3 },
    { kind: 'ferry', len: 13, rho: 26, rise: 4, r: 2.4 },
    { kind: 'lift', len: null, rho: 26, rise: 8, r: 2.6 },
    { kind: 'rafts', len: null, rho: 26, rise: 3, r: 2.4 },
    { kind: 'ferry', len: 13, rho: 26, rise: 3, r: 3.0 }];
  function plan(k) { const w = G.world, key = k.id + '@' + k.x + ',' + k.z + '@' + (w.seed || 0); if (PLANS.has(key)) return PLANS.get(key);
    const sp = w.spawn0 || w.spawn || { x: 0, z: 0 }, a0 = Math.atan2(k.z - sp.z, k.x - sp.x) + (U.hash3(0, 0, 411, w.seed || 1) - 0.5) * 1.2; /* out, away from the start: where the old Tangle's first scrap hung */
    const cx = k.x + 0.5, cz = k.z + 0.5, Y0 = k.y + 2 /* where your feet are on the deck in the crown */, st = [], movers = [], legs = [];
    const add = (x, z, top, r, o) => { const s = Object.assign({ i: st.length, x, z, top, r }, o || {}); st.push(s); return s; };
    const S1 = add(Math.round(k.x + Math.cos(a0) * 13) + 0.5, Math.round(k.z + Math.sin(a0) * 13) + 0.5, Y0, 2.4, { name: 'the first landing' }); legs.push({ kind: 'gang', from: -1, to: 0 });
    let prev = S1;
    for (const L of LEGS) { const lenNeed = L.kind === 'rafts' ? prev.r + L.r + 4 * R_BOB + 3 * GAP : L.kind === 'lift' ? prev.r + L.r + 2 * R_LIFT - 2 * LAP + 2 * SLIDE : L.len;
      /* the next landing: on the ring L.rho out from the trunk, lenNeed from the last one, going round the tree the way the sun goes */
      const rp = Math.hypot(prev.x - cx, prev.z - cz), fp = Math.atan2(prev.z - cz, prev.x - cx), dphi = Math.acos(U.clamp((rp * rp + L.rho * L.rho - lenNeed * lenNeed) / (2 * rp * L.rho), -1, 1)), f = fp + dphi;
      const nx = cx + Math.cos(f) * L.rho, nz = cz + Math.sin(f) * L.rho, cur = add(nx, nz, prev.top + L.rise, L.r), D = Math.hypot(nx - prev.x, nz - prev.z), ux = (nx - prev.x) / D, uz = (nz - prev.z) / D, leg = { kind: L.kind, from: prev.i, to: cur.i, movers: [] };
      if (L.kind === 'swing') { const th0 = Math.atan2(uz, ux), th1 = th0 + L.spur * Math.PI / 180, sb = add(prev.x + Math.cos(th1) * D, prev.z + Math.sin(th1) * D, prev.top, 2.0, { spur: true });
        const m = { id: movers.length, kind: 'swing', cx: prev.x, cz: prev.z, y: prev.top, r0: prev.r - 0.5, r1: D - L.r + 0.4 - (L.jump ? 0.4 + L.jump : 0), hw: 0.75, th: 0.3, stops: [th0, th1], dwell: L.dwell, sweep: L.sweep, from: prev.i, to: [cur.i, sb.i], jump: L.jump || 0 }; movers.push(m); leg.movers.push(m.id); leg.spur = sb.i; }
      else if (L.kind === 'ferry' || L.kind === 'lift') { const r = L.kind === 'lift' ? R_LIFT : R_RAFT, a = prev.r + r - LAP, b = D - (L.r + r - LAP), P = (t, y) => [prev.x + ux * t, y, prev.z + uz * t];
        const m = { id: movers.length, kind: 'raft', lift: L.kind === 'lift', r, th: 0.3, pts: [P(a, prev.top), P(a + SLIDE, prev.top), P(b - SLIDE, cur.top), P(b, cur.top)], dwell: 3.5, speed: L.kind === 'lift' ? 2.0 : 2.4, from: prev.i, to: [cur.i] }; movers.push(m); leg.movers.push(m.id); }
      else if (L.kind === 'rafts') { for (let j = 0; j < 2; j++) { const t = prev.r + GAP + R_BOB + j * (2 * R_BOB + GAP), m = { id: movers.length, kind: 'bob', r: R_BOB, th: 0.3, x: prev.x + ux * t, z: prev.z + uz * t, ym: prev.top + L.rise * (j + 1) / 3, amp: 0.9, period: 5, ph: j * Math.PI, from: prev.i, to: [cur.i] }; movers.push(m); leg.movers.push(m.id); } }
      legs.push(leg); prev = cur; }
    /* Cloud Island, over the crown, and the top. On a Skyroot that stands on high ground both hang lower than the plan asks, so that the top is still made of cloud you can dig: the last glide is then the steeper */
    const launch = prev, sink = Math.max(0, k.y - 79), isle = { x: cx, z: cz, top: Y0 + 15 - sink, R: 9 }, fl = Math.atan2(launch.z - cz, launch.x - cx), fs = fl + 57 * Math.PI / 180 /* far enough round from the launch that nobody glides straight to the top */, RISE = 7, rho0 = isle.R - 1;
    const summit = { x: cx + Math.cos(fs) * (rho0 + 2 * RISE + 5), z: cz + Math.sin(fs) * (rho0 + 2 * RISE + 5), top: isle.top + RISE, R: 6 }, ramp = { fx: Math.cos(fs), fz: Math.sin(fs), rho0, rho1: rho0 + 2 * RISE, rise: RISE };
    legs.push({ kind: 'glide', from: launch.i, to: 'isle', last: true }); legs.push({ kind: 'ramp', from: 'isle', to: 'summit' });
    const pc = (s) => ({ x: Math.floor(s.x), y: s.top - 1, z: Math.floor(s.z), r: s.r || s.R, spur: !!s.spur }), pieces = st.map(pc).concat([pc(isle), pc(summit)]);
    const P = { key, a0, cx, cz, Y0, st, movers, legs, isle, summit, ramp, launch: launch.i, pieces, end: pieces.length - 1, links: [] };
    /* the Ringfall. Its pad and its raft go on the END of the lists, so every landing and mover that was there keeps its number (a cache taken on a dead end is remembered by its landing's number) */
    { const rl = Math.hypot(launch.x - cx, launch.z - cz) || 1, ou = [(launch.x - cx) / rl, (launch.z - cz) / rl], ot = [-ou[1], ou[0]], at = (a, b) => [launch.x + ou[0] * a + ot[0] * b, launch.z + ou[1] * a + ot[1] * b];
      const line = [[launch.r + 0.2, 0]].concat(RING), hoops = []; let s = 0;
      for (let i = 1; i < line.length; i++) { s += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); const nxt = i + 1 < line.length ? line[i + 1] : RLAND, da = nxt[0] - line[i - 1][0], db = nxt[1] - line[i - 1][1], dl = Math.hypot(da, db) || 1, w = at(line[i][0], line[i][1]);
        hoops.push({ i: i - 1, x: w[0], z: w[1], y: launch.top + 0.4 - s / GLIDE /* where the middle of him is if he has let her fly herself from the edge */, nx: (ou[0] * da + ot[0] * db) / dl, nz: (ou[1] * da + ot[1] * db) / dl /* it faces along the line from the hoop before it to the one after */, s }); }
      const lc = at(RLAND[0], RLAND[1]), left = { x: lc[0], z: lc[1], top: launch.top - RDROP, R: 9 }, h7 = hoops[hoops.length - 1], al = Math.hypot(h7.x - left.x, h7.z - left.z) || 1;
      const lip = { x: left.x + (h7.x - left.x) / al * (left.R + 2), z: left.z + (h7.z - left.z) / al * (left.R + 2), top: left.top - 2, R: 6 }; /* a lower shelf on the side he comes in from: whoever arrives a little short still arrives */
      const dl2 = Math.hypot(launch.x - left.x, launch.z - left.z) || 1, vx = (launch.x - left.x) / dl2, vz = (launch.z - left.z) / dl2, dk = add(left.x + vx * (left.R - 1.2), left.z + vz * (left.R - 1.2), left.top, 2.4, { dock: true, name: 'the raft back up' });
      const D = Math.hypot(launch.x - dk.x, launch.z - dk.z), r = R_RAFT, a = dk.r + r - LAP, b = D - (launch.r + r - LAP), Pq = (t, y) => [dk.x + vx * t, y, dk.z + vz * t];
      const m = { id: movers.length, kind: 'raft', lift: true, r, th: 0.3, pts: [Pq(a, dk.top), Pq(a + SLIDE, dk.top), Pq(b - SLIDE, launch.top), Pq(b, launch.top)], dwell: 4, speed: 4.2, from: dk.i, to: [launch.i], back: true }; movers.push(m);
      legs.push({ kind: 'ferry', from: dk.i, to: launch.i, movers: [m.id], back: true });
      /* where her things stand on the cloud: e1 is toward the lip (the way flyers come in), e2 is across it, on the side away from the raft. The landing line down the middle is kept clear */
      const e1 = [(lip.x - left.x) / (left.R + 2), (lip.z - left.z) / (left.R + 2)], sg = (-e1[1] * vx + e1[0] * vz) < 0 ? 1 : -1, e2 = [-e1[1] * sg, e1[0] * sg], spot = (f, c) => [left.x + e1[0] * f + e2[0] * c, left.z + e1[1] * f + e2[1] * c];
      /* the still air: a round of sky that takes in the edge he leaves from, every hoop and her cloud. The wind is kept out of it (ringfall.js, lee), or the hoops could not hang on the line a wing flies */
      const mpts = [[launch.x, launch.z]].concat(hoops.map(q => [q.x, q.z])).concat([[left.x, left.z]]), mid = [mpts.reduce((t, q) => t + q[0], 0) / mpts.length, mpts.reduce((t, q) => t + q[1], 0) / mpts.length], midR = Math.max(...mpts.map(q => Math.hypot(q[0] - mid[0], q[1] - mid[1]))) + 5;
      /* the shelf: a broad low cloud under the last hoops, eight below hers, and a stair of cloud from it up to the lip. Whoever dives and comes in under the hoops, which is what a thumb does first, lands on it
         and walks up; he is not dropped to the ground with the whole Tangle to climb again */
      const shelf = { x: lip.x + e1[0] * 10, z: lip.z + e1[1] * 10, top: left.top - 8, R: 12 } /* it runs four blocks out beyond the foot of the stair, and in under the lip */, stair = { x: lip.x, z: lip.z, ex: e1[0], ez: e1[1], d0: lip.R, d1: lip.R + 2 * (lip.top - shelf.top), rise: lip.top - shelf.top };
      P.ring = { hoops, left, lip, shelf, stair, dock: dk.i, raft: m.id, R: RHOOP, out: ou, on: ot, e1, e2, hester: spot(-0.5, 4.3), camp: spot(-3.6, 5.4), lamp: spot(3.2, 3.8), mid, midR, top: launch.top }; P.pieces = pieces.concat([{ x: Math.floor(left.x), y: left.top - 1, z: Math.floor(left.z), r: left.R }]); /* (a piece: somewhere a player found in mid-air as a game opens can be set down. The top stays where end says it is) */ }
    PLANS.set(key, P); return P; }

  /* ---- where a mover is at time t, and what it is doing ---- */
  function poseOf(m, t) {
    if (m.kind === 'swing') { const n = m.stops.length, order = []; for (let i = 0; i < n; i++) order.push(i); for (let i = n - 2; i >= 1; i--) order.push(i); const seg = m.dwell + m.sweep, per = order.length * seg, u = ((t % per) + per) % per, i = Math.floor(u / seg), v = u - i * seg, a = m.stops[order[i]], b = m.stops[order[(i + 1) % order.length]];
      const th = v < m.dwell ? a : a + wrap(b - a) * sm((v - m.dwell) / m.sweep); return { x: m.cx, y: m.y, z: m.cz, th, stop: v < m.dwell ? order[i] : -1, next: order[(i + 1) % order.length], left: v < m.dwell ? m.dwell - v : seg - v }; }
    if (m.kind === 'raft') { if (!m._len) { m._seg = []; m._len = 0; for (let i = 0; i + 1 < m.pts.length; i++) { const a = m.pts[i], b = m.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m._seg.push(l); m._len += l; } m._T = Math.max(2.5, m._len / m.speed * 1.5 /* eased at both ends: half as long again as at full speed */); }
      const per = 2 * (m.dwell + m._T), u = ((t % per) + per) % per; let f, stop = -1, left;
      if (u < m.dwell) { f = 0; stop = 0; left = m.dwell - u; } else if (u < m.dwell + m._T) { f = sm((u - m.dwell) / m._T); left = m.dwell + m._T - u; } else if (u < 2 * m.dwell + m._T) { f = 1; stop = 1; left = 2 * m.dwell + m._T - u; } else { f = 1 - sm((u - 2 * m.dwell - m._T) / m._T); left = per - u; }
      let d = f * m._len, i = 0; while (i < m._seg.length - 1 && d > m._seg[i]) { d -= m._seg[i]; i++; } const a = m.pts[i], b = m.pts[i + 1], q = m._seg[i] > 1e-6 ? Math.min(1, d / m._seg[i]) : 0;
      return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, z: a[2] + (b[2] - a[2]) * q, th: 0, stop, next: u < m.dwell + m._T ? 1 : 0, left }; }
    const ph = TAU * t / m.period + m.ph; return { x: m.x, y: m.ym + m.amp * Math.sin(ph), z: m.z, th: 0, stop: -1, vy: m.amp * TAU / m.period * Math.cos(ph), left: 0 }; }
  function inside(m, o, x, z, pad) { if (m.kind === 'swing') { const px = x - m.cx, pz = z - m.cz, ux = Math.cos(o.th), uz = Math.sin(o.th), t = px * ux + pz * uz, s = Math.abs(pz * ux - px * uz); return t >= m.r0 - pad && t <= m.r1 + pad && s <= m.hw + pad; } return Math.hypot(x - o.x, z - o.z) <= m.r + pad; }

  /* ---- the book of solid things: a landing or a mover is a pad ---- */
  function solids(P) { const w = G.world; if (!P._sol) { P._sol = { st: P.st.map(s => ({ t: 'pad', id: 'tg:' + P.key + ':s' + s.i, x: s.x, z: s.z, r: s.r + 0.5, px: s.x, pz: s.z, pr: s.r, top: s.top, th: 0.3, still: true })), mv: P.movers.map(m => { const s = { t: 'pad', id: 'tg:' + P.key + ':m' + m.id, th: m.th, top: 0, mover: m.id };
        if (m.kind === 'swing') { s.x = m.cx; s.z = m.cz; s.r = m.r1 + 1.5; s.len = m.r1 - m.r0; s.hw = m.hw; } else if (m.kind === 'raft') { const xs = m.pts.map(q => q[0]), zs = m.pts.map(q => q[2]); s.x = (Math.min(...xs) + Math.max(...xs)) / 2; s.z = (Math.min(...zs) + Math.max(...zs)) / 2; s.r = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + m.r + 1; s.pr = m.r; } else { s.x = m.x; s.z = m.z; s.r = m.r + 1; s.pr = m.r; } return s; }) };
      for (const m of P.movers) { m.pose = poseOf(m, clock); setSolid(m, P._sol.mv[m.id], m.pose); } }
    for (const s of P._sol.st) Solids.add(w, s, true); for (const s of P._sol.mv) Solids.add(w, s, true); return P._sol; }
  function setSolid(m, s, o) { s.top = o.y; if (m.kind === 'swing') { s.ux = Math.cos(o.th); s.uz = Math.sin(o.th); s.px = m.cx + s.ux * m.r0; s.pz = m.cz + s.uz * m.r0; } else { s.px = o.x; s.pz = o.z; } }

  /* ---- every tick: the clock, the movers, and whoever is standing on one ---- */
  function onStill(P, p) { for (const s of P.st) if (Math.abs(p.y - s.top) < 0.16 && Math.hypot(p.x - s.x, p.z - s.z) < s.r - 0.05) return s; return null; }
  function stationAt(P, p) { for (const s of P.st) if (Math.abs(p.y - s.top) < 0.3 && Math.hypot(p.x - s.x, p.z - s.z) < s.r + 0.35) return s; return null; }
  /* the clock is kept with the game: a raft is where it was when you saved. resume() is asked as a game opens (Sky.footCheck, from G.start), once its own numbers are in */
  function resume() { try { clock = +(sk().tgT) || 0; } catch (e) { clock = 0; } for (const P of PLANS.values()) for (const m of P.movers) m.pose = null; }
  function standing(p, k) { const P = plan(k); if (P.st.some(q => Math.abs(p.y - q.top) < 0.5 && Math.hypot(p.x - q.x, p.z - q.z) < q.r + 0.2)) return true; return P.movers.some(m => { const o = poseOf(m, clock); return Math.abs(p.y - o.y) < 0.6 && inside(m, o, p.x, p.z, 0.2); }); }
  function update(dt, p, k) { if (!G || !k) return; const P = plan(k); if (Math.hypot(p.x - P.cx, p.z - P.cz) > 190) { P._near = false; return; }
    const S = solids(P), fight = typeof Battle !== 'undefined' && Battle.active; if (!fight && dt > 0) clock += Math.min(dt, 0.25) * RATE; /* (never backwards, and never a lurch: a frame that took a second does not throw a raft a second on) */ P._near = true;
    const still = onStill(P, p), free = !fight && !p.flying && !p.mount && !p.gliding && !still && p.vy <= 0.5; let rode = null;
    /* IN THE AIR OFF A THING THAT MOVES he keeps its way. A hop on a ferry in mid-crossing used to leave the ferry to go on without him: it does two and a half blocks a second, a jump lasts seven tenths, and a raft is
       three across, so a hop for no reason dropped him off the back. Now whoever leaves a mover through the air is carried sideways with it (not up or down: a jump is the same jump everywhere) until he comes down,
       opens his glider, or a second and a half has gone by */
    let air = P._air; if (air) { air.t += dt; if (fight || p.onGround || p.gliding || p.flying || p.mount || air.t > 1.5) air = P._air = null; } else if (P._rode >= 0 && !p.onGround && !fight && !p.gliding && !p.flying && !p.mount) air = P._air = { id: P._rode, t: 0 };
    for (const m of P.movers) { const o = m.pose || poseOf(m, clock - dt * RATE), n = poseOf(m, clock);
      if (free && !rode && (p.onGround || P._rode === m.id) && Math.abs(p.y - o.y) < 0.25 && inside(m, o, p.x, p.z, 0.3)) { rode = m; /* carried: turned with a swinging bridge, moved and lifted with a raft. (Whoever rode it last tick still rides it though his feet have left it for a frame: a raft going down falls away from under him faster than he lands, and he must not be shaken loose) */
        if (m.kind === 'swing') { const d = wrap(n.th - o.th); if (d) { const c = Math.cos(d), s = Math.sin(d), px = p.x - m.cx, pz = p.z - m.cz; p.x = m.cx + px * c - pz * s; p.z = m.cz + px * s + pz * c; const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), gx = fx * c - fz * s, gz = fx * s + fz * c; p.yaw = Math.atan2(-gx, -gz); } }
        else { p.x += n.x - o.x; p.z += n.z - o.z; p.y = n.y + 0.002; p.vy = 0; p.onGround = true; p.fallStart = null; } }
      else if (air && air.id === m.id && !p.onGround) { if (m.kind === 'swing') { const d = wrap(n.th - o.th); if (d) { const c = Math.cos(d), s = Math.sin(d), px = p.x - m.cx, pz = p.z - m.cz; p.x = m.cx + px * c - pz * s; p.z = m.cz + px * s + pz * c; } } else { p.x += n.x - o.x; p.z += n.z - o.z; } }
      m.pose = n; setSolid(m, S.mv[m.id], n); }
    if (rode) P._air = null;
    P._rode = rode ? rode.id : -1; try { sk().tgT = Math.round(clock * 10) / 10; } catch (e) {} tell(P, p, k, still); }
  /* what he is told, once each, and the two things left on the dead-end landings */
  const sk = () => { const s = G.stats.sky || (G.stats.sky = {}); return s; };
  function tell(P, p, k, still) { if (!still) still = stationAt(P, p); if (!still) return; const s = sk(), i = still.i, T = s.tg || (s.tg = {});
    if (i === 0 && !T.a) { T.a = 1; UI.toast('The Tangle. From here on every bridge moves. Watch it, wait for it, then go.' + (p.has('glider') ? '' : ' Further up there are gaps with no bridge at all: you will need a glider.'), 'good'); } /* said at the bottom, not found out at the fifth landing */
    const leg = P.legs.find(l => l.from === i);
    if (leg && leg.kind === 'rafts' && !T.b) { T.b = 1; UI.toast('Two rafts, rising and falling out of step. Jump when the next one comes level.'); }
    if (leg && leg.kind === 'glide' && !leg.last && !T.c) { T.c = 1; UI.toast(p.has('glider') ? 'No bridge from here. The big landing below is a glide away: run off the edge and hold ▲.' : 'No bridge from here: the next landing is a glide away, and you have no glider. Old Wren, under the tallest peak, has one.', p.has('glider') ? '' : 'bad'); }
    if (leg && leg.last && !T.d) { T.d = 1; UI.toast('The highest landing. Cloud Island hangs over the crown, below you: one long glide down to it, and from there a stair goes up through the cloud.', 'good'); }
    else if (leg && leg.last && !T.r && P.ring) { T.r = 1; UI.toast('Out to your left a string of hoops falls away to a small cloud with a pennant on it. Somebody is down there.', 'good'); } /* v366: said on a later tick than the line above, so the two are not on the screen together */
    if (still.dock && !T.k) { T.k = 1; UI.toast('This raft goes back up to the highest landing. Step on when it is in.'); }
    if (still.spur && !(T.got || (T.got = {}))[i]) { T.got[i] = 1; const first = Object.keys(T.got).length === 1; if (first) { p.add('feather', 4); UI.toast('A dead end, and somebody\'s cache on it: four Sky feathers.', 'good'); } else { p.add('snare_sky', 3); UI.toast('A dead end. Tied to the rail, three Sky Cartridges.', 'good'); } UI.sfx('caught'); } }

  /* ---- the blocks: Cloud Island, the stair, the top, and the cloud cut clear of everything ---- */
  function blocks(k, api) { const P = plan(k), { put, hard, KP, kept } = api, w = G.world, done = new Set();
    const shaft = (x, z) => { const key = x + ',' + z; if (done.has(key)) return; done.add(key); let wild = false; try { wild = w.colInfo(x, z).sky > 0.615; } catch (e) {} if (!wild) return; for (let y = 76; y <= 91; y++) if (!kept.has(KP(x, y, z))) put(x, y, z, B.AIR); }; /* a wild sky island in the way is cut through, top to underside */
    const clear = (x, z, y0, y1) => { for (let y = Math.max(1, Math.floor(y0)); y <= y1; y++) if (!hard(KP(x, y, z)) && kept.has(KP(x, y, z))) put(x, y, z, B.AIR); }; /* and the Skyroot's own leaves, where a landing or a bridge passes through them */
    const disc = (x, z, r, f) => { for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) for (let dz = -Math.ceil(r); dz <= Math.ceil(r); dz++) if (Math.hypot(dx, dz) <= r) f(Math.floor(x) + dx, Math.floor(z) + dz); };
    for (const s of P.st) disc(s.x, s.z, s.r + 3.5, (x, z) => { shaft(x, z); clear(x, z, s.top - 3, s.top + 4); });
    for (const m of P.movers) { if (m.kind === 'swing') { const a = m.stops[0], d = wrap(m.stops[1] - a); for (let q = 0; q <= 1.001; q += 0.04) { const th = a + d * q; for (let t = m.r0; t <= m.r1 + 0.5; t += 0.7) disc(m.cx + Math.cos(th) * t, m.cz + Math.sin(th) * t, 3, (x, z) => { shaft(x, z); clear(x, z, m.y - 1, m.y + 4); }); } }
      else if (m.kind === 'raft') { for (let i = 0; i + 1 < m.pts.length; i++) for (let q = 0; q <= 1; q += 0.1) { const a = m.pts[i], b = m.pts[i + 1], y = a[1] + (b[1] - a[1]) * q; disc(a[0] + (b[0] - a[0]) * q, a[2] + (b[2] - a[2]) * q, m.r + 2.5, (x, z) => { shaft(x, z); clear(x, z, y - 3, y + 5); }); } }
      else disc(m.x, m.z, m.r + 2.5, (x, z) => { shaft(x, z); clear(x, z, m.ym - m.amp - 3, m.ym + m.amp + 4); }); }
    /* the glides: a clear way through any wild cloud between */
    for (const L of P.legs) if (L.kind === 'glide') { const A = P.st[L.from], Bq = L.to === 'isle' ? P.isle : P.st[L.to], D = Math.hypot(Bq.x - A.x, Bq.z - A.z); for (let t = 0; t <= D; t += 1.5) disc(A.x + (Bq.x - A.x) * t / D, A.z + (Bq.z - A.z) * t / D, 6, shaft); }
    const I = P.isle, T = P.summit, Rm = P.ramp, IL = I.top - 1, TL = T.top - 1; disc(I.x, I.z, I.R + 5, shaft); disc(T.x, T.z, T.R + 5, shaft); for (let d = Rm.rho0 - 2; d <= Rm.rho1 + 2; d += 1) disc(I.x + Rm.fx * d, I.z + Rm.fz * d, 6, shaft);
    /* Cloud Island: a slab of cloud, thick in the middle, with nothing standing over it */
    const ix = Math.floor(I.x), iz = Math.floor(I.z); for (let dx = -I.R - 2; dx <= I.R + 2; dx++) for (let dz = -I.R - 2; dz <= I.R + 2; dz++) { const d = Math.hypot(dx, dz) + (U.hash3(ix + dx, 421, iz + dz, 3) - 0.5) * 1.4; if (d > I.R) continue; const th = Math.max(2, Math.round((1 - d / I.R) * 5) + 1); for (let y = IL - th + 1; y <= IL; y++) put(ix + dx, y, iz + dz, B.CLOUD); for (let y = IL + 1; y <= IL + 5; y++) put(ix + dx, y, iz + dz, B.AIR); }
    /* the top: a smaller cloud, seven higher and round the far side from the launch */
    const tx = Math.floor(T.x), tz = Math.floor(T.z); for (let dx = -T.R - 2; dx <= T.R + 2; dx++) for (let dz = -T.R - 2; dz <= T.R + 2; dz++) { const d = Math.hypot(dx, dz) + (U.hash3(tx + dx, 422, tz + dz, 3) - 0.5) * 1.2; if (d > T.R) continue; const th = Math.max(2, Math.round((1 - d / T.R) * 3) + 1); for (let y = TL - th + 1; y <= TL; y++) put(tx + dx, y, tz + dz, B.CLOUD); for (let y = TL + 1; y <= TL + 6; y++) put(tx + dx, y, tz + dz, B.AIR); }
    /* the stair of cloud between them: three wide, a block up for every two along, open to the sky */
    const seen = new Set(); for (let d = Rm.rho0; d <= Rm.rho1 + 1.01; d += 0.25) for (let o = -1.4; o <= 1.41; o += 0.35) { const x = Math.floor(I.x + Rm.fx * d - Rm.fz * o), z = Math.floor(I.z + Rm.fz * d + Rm.fx * o), key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); const dc = (x + 0.5 - I.x) * Rm.fx + (z + 0.5 - I.z) * Rm.fz, L = IL + U.clamp(Math.floor((dc - Rm.rho0) / 2) + 1, 0, Rm.rise); for (let y = L - 2; y <= L; y++) put(x, y, z, B.CLOUD); for (let y = L + 1; y <= L + 5; y++) put(x, y, z, B.AIR); }
    /* what has always been at the end of the Tangle: the chest, a lamp, flowers */
    put(tx + 3, T.top, tz + 3, B.CHEST); put(tx - 3, T.top, tz - 3, B.LAMP); for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) if (Math.hypot(dx, dz) < 5 && U.hash3(tx + dx, 410, tz + dz, 5) < 0.12 && !(dx === 3 && dz === 3) && !(dx === -3 && dz === -3)) put(tx + dx, T.top, tz + dz, B.FLOWERS);
    put(ix + 4, I.top, iz - 4, B.LAMP);
    /* THE RINGFALL (v366): a clear way down the hoops through any wild cloud, and Hester Withy's cloud with its lower lip */
    if (P.ring) { const Rg = P.ring, Lc = Rg.left, Lp = Rg.lip, La = P.st[P.launch], line = [[La.x, La.z]].concat(Rg.hoops.map(h => [h.x, h.z])).concat([[Lp.x, Lp.z], [Lc.x, Lc.z]]);
      for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], D = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let t = 0; t <= D; t += 1.5) disc(a[0] + (b[0] - a[0]) * t / D, a[1] + (b[1] - a[1]) * t / D, 6.5, shaft); }
      disc(Lc.x, Lc.z, Lc.R + 6, shaft); disc(Lp.x, Lp.z, Lp.R + 6, shaft); disc(Rg.shelf.x, Rg.shelf.z, Rg.shelf.R + 5, shaft);
      const slab = (C, seedN, thick, head) => { const x0 = Math.floor(C.x), z0 = Math.floor(C.z), TLv = C.top - 1; const RR = Math.ceil(C.R) + 2; for (let dx = -RR; dx <= RR; dx++) for (let dz = -RR; dz <= RR; dz++) { const d = Math.hypot(dx, dz) + (U.hash3(x0 + dx, seedN, z0 + dz, 3) - 0.5) * 1.3; if (d > C.R) continue; const th = Math.max(2, Math.round((1 - d / C.R) * thick) + 1); for (let y = TLv - th + 1; y <= TLv; y++) put(x0 + dx, y, z0 + dz, B.CLOUD); for (let y = TLv + 1; y <= TLv + head; y++) put(x0 + dx, y, z0 + dz, B.AIR); } };
      slab(Rg.shelf, 426, 2, 4); /* the shelf first, then its stair, then the lip, then the cloud: where two meet, the higher is what stands */
      { const St = Rg.stair, SL = Rg.shelf.top - 1, seen = new Set(); for (let d = St.d0 - 0.5; d <= St.d1 + 0.01; d += 0.25) for (let o = -1.4; o <= 1.41; o += 0.35) { const x = Math.floor(St.x + St.ex * d - St.ez * o), z = Math.floor(St.z + St.ez * d + St.ex * o), key = x + ',' + z; if (seen.has(key)) continue; seen.add(key);
          const dc = (x + 0.5 - St.x) * St.ex + (z + 0.5 - St.z) * St.ez, Lv = SL + U.clamp(Math.floor((St.d1 - dc) / 2) + 1, 0, St.rise); for (let y = Lv - 2; y <= Lv; y++) put(x, y, z, B.CLOUD); for (let y = Lv + 1; y <= Lv + 5; y++) put(x, y, z, B.AIR); } } /* three wide, a block up for every two along, as the stair to the top is */
      slab(Lp, 424, 2, 9); slab(Lc, 423, 5, 7);
      /* a step cut into the rim where the lip meets the cloud, three wide: lip, step, cloud, a block up each time, so nobody who lands short has to dig his way up */
      { const ux = (Lp.x - Lc.x), uz = (Lp.z - Lc.z), ul = Math.hypot(ux, uz) || 1, seen = new Set(); for (const rr of [8.1, 8.9, 9.7, 10.4]) for (let o = -1.2; o <= 1.21; o += 0.6) { const x = Math.floor(Lc.x + ux / ul * rr - uz / ul * o), z = Math.floor(Lc.z + uz / ul * rr + ux / ul * o), key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); put(x, Lc.top - 3, z, B.CLOUD); put(x, Lc.top - 2, z, B.CLOUD); for (let y = Lc.top - 1; y <= Lc.top + 6; y++) put(x, y, z, B.AIR); } }
      const lx = Math.floor(Lc.x), lz = Math.floor(Lc.z), far = (x, z, q, r) => Math.hypot(x + 0.5 - q[0], z + 0.5 - q[1]) > r, dkS = P.st[Rg.dock]; put(Math.floor(Rg.lamp[0]), Lc.top, Math.floor(Rg.lamp[1]), B.LAMP);
      for (let dx = -7; dx <= 7; dx++) for (let dz = -7; dz <= 7; dz++) { const x = lx + dx, z = lz + dz; if (Math.hypot(dx, dz) < 7 && U.hash3(x, 425, z, 5) < 0.08 && far(x, z, Rg.lamp, 1.2) && far(x, z, Rg.hester, 1.8) && far(x, z, Rg.camp, 2.8) && far(x, z, [dkS.x, dkS.z], 3.6) && Math.abs((x + 0.5 - Lc.x) * Rg.e2[0] + (z + 0.5 - Lc.z) * Rg.e2[1]) > 2.4 /* nothing on the line he lands along */) put(x, Lc.top, z, B.FLOWERS); } } }

  /* ---- drawn ---- */
  const WOOD = [0.62, 0.45, 0.25], WOOD2 = [0.5, 0.36, 0.2], DARK = [0.36, 0.26, 0.16], ROPE = [0.78, 0.68, 0.46], WHITE = [0.96, 0.97, 1.0], SHADE = [0.84, 0.88, 0.97];
  function planks(mb, r, y) { for (let z = -r; z < r - 0.05; z += 0.44) { const zc = z + 0.2, hw = Math.sqrt(Math.max(0, r * r - zc * zc)); if (hw < 0.3) continue; const h = U.hash3(Math.round(z * 10), 7, Math.round(r * 10), 3); mb.box(-hw, y - 0.09, z, hw, y, Math.min(r, z + 0.4), h > 0.5 ? WOOD : WOOD2); }
    const N = 22, ring = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU; ring.push([Math.cos(a) * (r - 0.03), y - 0.05, Math.sin(a) * (r - 0.03)]); } mb.tube(ring, ring.map(() => 0.075), ROPE, { segs: 5, cap0: 'none', cap1: 'none' }); for (const x of [-r * 0.45, r * 0.45]) mb.box(x - 0.08, y - 0.27, -r * 0.84, x + 0.08, y - 0.09, r * 0.84, DARK); }
  function puff(mb, x, y, z, r, h) { mb.blob(x - r, y - h, z - r, x + r, y, z + r, 1, WHITE, { n: 3, soft: 0.7, under: SHADE }); }
  function padMesh(r) { return R.entityMesh('tg:pad3:' + r, (mb) => { planks(mb, r, -0.02); puff(mb, 0, -0.24, 0, r * 0.92, 2.0); const n = Math.max(5, Math.round(r * 2.4)); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3, q = r * 0.62, pr = r * (0.5 + U.hash3(i, 9, Math.round(r * 10), 4) * 0.16); puff(mb, Math.cos(a) * q, -0.3 - U.hash3(i, 10, 3, 4) * 0.35, Math.sin(a) * q, pr, 1.3 + U.hash3(i, 11, 3, 4) * 0.6); } }); }
  function raftMesh(r, lift) { return R.entityMesh('tg:raft3:' + r + (lift ? 'L' : ''), (mb) => { planks(mb, r, 0); puff(mb, 0, -0.22, 0, r * 0.9, 1.3); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; puff(mb, Math.cos(a) * r * 0.5, -0.3, Math.sin(a) * r * 0.5, r * 0.55, 0.9); }
      if (lift) { /* the lift hangs under a balloon of cloud, on four ropes */ const by = 3.5; puff(mb, 0, by + 1.7, 0, 1.25, 1.7); puff(mb, 0.5, by + 1.4, 0.3, 0.8, 1.1); puff(mb, -0.5, by + 1.45, -0.35, 0.8, 1.1); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mb.tube([[sx * r * 0.66, -0.02, sz * r * 0.66], [sx * 0.45, by + 0.25, sz * 0.45]], [0.025, 0.025], ROPE, { segs: 4, cap0: 'none', cap1: 'none' }); } }); }
  function deckMesh(m) { return R.entityMesh('tg:deck3:' + Math.round(m.r0 * 10) + ':' + Math.round(m.r1 * 10), (mb) => { const a = m.r0, b = m.r1, hw = m.hw; /* built along +z from the hinge: two stringers, slats, a low rope either side, and a kingpost on the hinge with stays to the far end: you can see what it turns on */
      for (const x of [-hw + 0.2, hw - 0.2]) mb.box(x - 0.08, -0.3, a, x + 0.08, -0.07, b, DARK);
      for (let z = a; z < b - 0.05; z += 0.4) { const h = U.hash3(Math.round(z * 10), 5, Math.round(b * 10), 6); mb.box(-hw, -0.07, z, hw, 0, Math.min(b, z + 0.33), h > 0.5 ? WOOD : WOOD2); }
      const posts = []; for (let z = a + 1.2; z <= b - 0.6; z += 2.4) posts.push(z); for (const sx of [-1, 1]) { let last = null; for (const z of posts) { const top = [sx * (hw - 0.04), 0.72, z]; mb.tube([[sx * (hw - 0.04), 0, z], top], [0.05, 0.045], DARK, { segs: 5, cap1: 'round' }); if (last) { const mid = [(last[0] + top[0]) / 2, 0.52, (last[2] + top[2]) / 2]; mb.tube([last, mid, top], [0.022, 0.022, 0.022], ROPE, { segs: 4, cap0: 'none', cap1: 'none' }); } last = top; } }
      mb.tube([[0, -0.2, 0], [0, 1.6, 0], [0, 3.1, 0]], [0.13, 0.11, 0.07], DARK, { segs: 7, cap1: 'round' }); for (const sx of [-1, 1]) mb.tube([[0, 3.0, 0], [sx * (hw - 0.1), 0.05, b - 0.4]], [0.02, 0.02], ROPE, { segs: 4, cap0: 'none', cap1: 'none' }); mb.ball(0, 3.16, 0, 0.11, ROPE, { n: 2 }); }); }
  function entities(k) { if (!G || !k) return []; const P = plan(k); if (!P._near) return []; const out = [], E = (x, y, z, yaw, mesh, wide) => out.push({ x, y, z, yaw, scale: 1, hover: 0, skyMul: 1, isStatue: true, soft: true, wide: wide || 4, mesh });
    for (const s of P.st) E(s.x, s.top, s.z, (s.i * 1.7) % TAU, padMesh(s.r), s.r + 2);
    for (const m of P.movers) { const o = m.pose || poseOf(m, clock); if (m.kind === 'swing') E(m.cx, o.y, m.cz, Math.PI / 2 - o.th, deckMesh(m), m.r1 + 2); else E(o.x, o.y, o.z, m.id * 0.9, raftMesh(m.r, !!m.lift), m.r + 3); } return out; }
  return { init, plan, poseOf, inside, update, blocks, entities, resume, standing, get clock() { return clock; }, set clock(v) { clock = v; }, RATE, R_RAFT, R_LIFT, R_BOB };
})();
