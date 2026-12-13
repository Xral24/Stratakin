/* HOME: Maren's village (v182). Dude, 12 Dec 2026: the first village should not be one you free straight away. It is home: free and safe, and a Garrow town.
   'you could go there and kind of explore a bit' ... 'organic freedom' ... the Rustcoats come 'when you're about to do the second deed' ... then Maren's warning and Rook gone
   alone push you out to the next town, where Keychain is.
   Built a short walk from Maren's camp, on the far side from Keychain's town: a square with a fountain, the bakehouse, the doctor's, Tobin's cottage (Maren's father,
   a Garrow pen-hand), the well, and up the slope the Garrow house with the family's pens beside it. Four people want something; help any of them, in any order.
     Ada the baker      the Garrows carted off the bakehouse wood for their pens: three wood and she can light the oven            > three loaves
     Doctor Pell        old Ivy at the end house will not open her door to him; she might to a stranger: take her the tonic     > two Heal Tonics
     Tobin              a Garrow foal got out of the pens; if the warden counts one short it is his wages                       > Shards, and Maren's story
     Pip                his mum's ring went down the well                                                                    > Shards (and you learn how short a breath is)
   The first one you take on passes quietly. Starting the second, the Rustcoats step in, right there. When two are done and they have been seen off, Maren comes up from the
   camp with two pieces of news. State: G.stats.home. Only in games begun with the v3 opening. */
const Home = (() => {
  let G = null, npcs = [], ents = [], built = false, stray = null, ring = null, maren = null, tick = 0;
  const S = () => G.stats.home || (G.stats.home = { deeds: {}, took: 0 });
  const on = () => !!(G && G.stats && G.stats.first && G.stats.first.v === 3 && G.worldId === 'earth');
  function init(g) { G = g; npcs = []; ents = []; built = false; stray = null; ring = null; maren = null; tick = 0; }
  const W = () => G.world;
  function gy(x, z, y0) { const g = W().groundY(Math.floor(x), Math.floor(z), Math.floor(y0 || 80) + 12); return g == null ? y0 : g + 1; }
  function loaded(x, z) { return !!W().chunks.get(Math.floor(x / CH) + ',' + Math.floor(z / CH)); }
  // ---------- where ----------
  function site() { const s = S(); if (s.at) return s.at; const c = G.camp, v = G.village; if (!c || !v) return null; const a0 = Math.atan2(c.x - v.x, c.z - v.z); let best = null, bs = 1e9;
    for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) for (const d of [46, 56, 66]) { const a = a0 + da, x = Math.round(c.x + Math.sin(a) * d), z = Math.round(c.z + Math.cos(a) * d); if (!loaded(x, z)) return null;
      let lo = 1e9, hi = -1e9, wet = 0, rails = 0; for (let dx = -16; dx <= 16; dx += 4) for (let dz = -16; dz <= 16; dz += 4) { const g = W().groundY(x + dx, z + dz); if (g == null) { wet += 5; continue; } if (W().getBlock(x + dx, g, z + dz) === B.WATER) wet++; if (W().trackY && W().trackY(x + dx, z + dz)) rails++; lo = Math.min(lo, g); hi = Math.max(hi, g); }
      const sc = (hi - lo) * 1.2 + wet * 6 + rails * 20 + Math.abs(da) * 3; if (sc < bs) { bs = sc; best = { x, z, a }; } }
    if (!best) return null; const hs = []; for (let dx = -12; dx <= 12; dx += 3) for (let dz = -12; dz <= 12; dz += 3) { const g = W().groundY(best.x + dx, best.z + dz); if (g != null) hs.push(g); } hs.sort((p, q) => p - q); best.y = (hs[hs.length >> 1] || G.camp.y) + 1;
    s.at = best; return best; }
  // ---------- building ----------
  const L = (P, lx, lz) => { /* local square coordinates, turned to face the camp */ const ca = Math.cos(P.a), sa = Math.sin(P.a); return [Math.round(P.x + lx * ca + lz * sa), Math.round(P.z - lx * sa + lz * ca)]; };
  function set(x, y, z, b) { W().setBlock(x, y, z, b); }
  function pad(P, x0, z0, x1, z1) { for (let lx = x0; lx <= x1; lx++) for (let lz = z0; lz <= z1; lz++) { const [x, z] = L(P, lx, lz); for (let y = P.y - 6; y < P.y - 1; y++) { const b = W().getBlock(x, y, z); if (b === B.AIR || b === B.WATER || b === B.LEAVES) set(x, y, z, B.DIRT); } set(x, P.y - 1, z, B.GRASS); for (let y = P.y; y < P.y + 9; y++) set(x, y, z, B.AIR); } }
  function house(P, cx, cz, hw, hd, wall, roof, door) { /* door: the side facing the square, as a local unit vector */ const y = P.y;
    for (let lx = -hw; lx <= hw; lx++) for (let lz = -hd; lz <= hd; lz++) { const [x, z] = L(P, cx + lx, cz + lz), edge = Math.abs(lx) === hw || Math.abs(lz) === hd, corner = Math.abs(lx) === hw && Math.abs(lz) === hd;
      set(x, y - 1, z, B.PLANKS); for (let k = 0; k < 4; k++) set(x, y + k, z, edge ? (corner ? B.BEAM : (k === 1 && (lx === 0 || lz === 0) ? B.GLASS : wall)) : B.AIR); }
    for (let k = 0; k <= Math.min(hw, hd) + 1; k++) for (let lx = -hw - 1 + k; lx <= hw + 1 - k; lx++) for (let lz = -hd - 1 + k; lz <= hd + 1 - k; lz++) { if (k && Math.abs(lx) < hw + 1 - k && Math.abs(lz) < hd + 1 - k) continue; const [x, z] = L(P, cx + lx, cz + lz); set(x, y + 4 + k, z, roof); }
    const [dx, dz] = L(P, cx + door[0] * hw, cz + door[1] * hd); set(dx, y, dz, B.DOOR); set(dx, y + 1, dz, B.AIR); const [lx2, lz2] = L(P, cx + door[0] * (hw + 1), cz + door[1] * (hd + 1)); set(lx2, y + 2, lz2, B.LAMP); }
  function build() { const s = S(), P = site(); if (!P || s.built) return !!s.built; const y = P.y;
    pad(P, -20, -18, 20, 22);
    for (let lx = -4; lx <= 4; lx++) for (let lz = -4; lz <= 4; lz++) { const [x, z] = L(P, lx, lz); set(x, y - 1, z, B.COBBLE); }
    for (let k = -18; k <= 20; k++) for (const w of [-1, 0, 1]) { let [x, z] = L(P, w, k); set(x, y - 1, z, B.COBBLE); [x, z] = L(P, k, w); set(x, y - 1, z, B.COBBLE); }
    { const [x, z] = L(P, 0, 0); set(x, y, z, B.FOUNTAIN); }
    house(P, -9, -9, 3, 3, B.PLASTER, B.THATCH, [1, 0]);   // the bakehouse
    house(P, 9, -9, 3, 3, B.PLASTER, B.TILES, [-1, 0]);    // Doctor Pell
    house(P, -9, 9, 3, 2, B.PLASTER, B.THATCH, [1, 0]);    // Tobin's cottage
    house(P, -15, -2, 2, 2, B.PLASTER, B.THATCH, [1, 0]);  // old Ivy at the end house
    house(P, 0, 16, 5, 3, B.MASONRY, B.SLATE, [0, -1]);    // the Garrow house, up the slope
    { const [bx, bz] = L(P, -3, 12); set(bx, y + 3, bz, B.BANNER); const [cx2, cz2] = L(P, 3, 12); set(cx2, y + 3, cz2, B.BANNER); }
    for (let lx = 9; lx <= 19; lx++) for (let lz = 7; lz <= 17; lz++) { const edge = lx === 9 || lx === 19 || lz === 7 || lz === 17; if (!edge) continue; if (lx === 9 && lz === 12) continue; const [x, z] = L(P, lx, lz); set(x, y, z, B.FENCE); } // the Garrow pens, gate on the square side
    /* the well: a ring of masonry round a shaft of water five deep */ for (let lx = 5; lx <= 8; lx++) for (let lz = 2; lz <= 5; lz++) { const [x, z] = L(P, lx, lz), rim = lx === 5 || lx === 8 || lz === 2 || lz === 5; if (rim) { set(x, y, z, B.MASONRY); continue; } for (let k = 1; k <= 6; k++) set(x, y - k, z, k === 6 ? B.STONE : B.WATER); set(x, y, z, B.AIR); }
    for (const [lx, lz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const [x, z] = L(P, lx, lz); set(x, y, z, B.LAMP); }
    s.built = true; try { G.meshPass(99); } catch (e) {} return true; }
  // ---------- people ----------
  const PEOPLE = [
    { id: 'baker', name: 'Ada', tag: 'the baker', role: 'villager', at: [-4, -8] },
    { id: 'doctor', name: 'Doctor Pell', tag: 'the doctor', role: 'keeper', at: [4, -8] },
    { id: 'tobin', name: 'Tobin', tag: 'Garrow pen-hand', role: 'villager', at: [-4, 8] },
    { id: 'pip', name: 'Pip', tag: 'by the well', role: 'villager', at: [4, 6], kid: true },
    { id: 'ivy', name: 'Old Ivy', tag: 'the end house', role: 'villager', at: [-11, 0] },
    { id: 'hob', name: 'Hob Garrow', tag: 'Garrow & Kin', role: 'villager', at: [0, 11] },
    { id: 'warden', name: 'Warden Crale', tag: 'Garrow pens', role: 'explorer', at: [8, 12] },
  ];
  function spawnPeople() { const P = site(); if (!P || npcs.length) return; for (const q of PEOPLE) { const [x, z] = L(P, q.at[0], q.at[1]); const n = Village.makeNpc(900 + npcs.length, q.role, x + 0.5, z + 0.5, q.name, null, P.y, 'home', 'land', !!q.kid); /* the square is levelled: stand on it, not on an eave */ n.wander = false; n.tag = q.tag; n.homeId = q.id; n.onTalk = () => talk(q.id, n); try { if (typeof Garb !== 'undefined') Garb.dress(n, q.id); } catch (e) {} Village.addLoose(n); npcs.push(n); } }
  function dropPeople() { for (const n of npcs) try { Village.dropLoose(n); } catch (e) {} npcs = []; if (maren) { try { Village.dropLoose(maren); } catch (e) {} maren = null; } }
  const D = (id) => S().deeds[id] || 0; /* 0 not asked, 1 taken on, 2 done */
  const done = () => ['baker', 'doctor', 'tobin', 'pip'].filter(k => D(k) === 2).length;
  function take(id) { const s = S(); if (D(id)) return; s.deeds[id] = 1; s.took = (s.took || 0) + 1; if (s.took === 2 && !s.rustCalled) { s.rustCalled = true; setTimeout(() => { try { if (typeof Rust !== 'undefined') Rust._ambush(true); } catch (e) { console.warn('home rust:', e.message); } }, 1600); } }
  function finish(id, lines, give) { const s = S(); s.deeds[id] = 2; try { give && give(); } catch (e) {} UI.sfx('quest'); const seen = rustSeen() && s.rustAt === id; Dialogue.show(nameOf(id), seen ? lines.concat(['And those two in the rust-red coats. I saw you send them off. Nobody does that to Garrow men round here.']) : lines); }
  const nameOf = (id) => (PEOPLE.find(q => q.id === id) || {}).name || id;
  const rustSeen = () => { const r = G.stats.rust; return !!(r && (r.wins + r.losses) > 0); };
  function talk(id, n) { G.talkNpc = n; const P = G.player, s = S(); if (s.rustCalled && !s.rustAt) s.rustAt = id;
    if (id === 'baker') { if (D('baker') === 2) return Dialogue.show('Ada', ['The oven has not gone out since. Mind your fingers.']);
      if (D('baker') === 1) { if (P.count('wood') >= 3) { P.take('wood', 3); return finish('baker', ['That is it. That is the smell. Do you know how long it has been since this village smelled of bread?', 'Three loaves. No, take them. The Garrows will charge you for the air if you let them; I will not charge you for bread.'], () => P.add('bread', 3)); } return Dialogue.show('Ada', ['Three bits of wood. Any tree that is not a Garrow tree, and they own most of them.']); }
      take('baker'); return Dialogue.show('Ada', ['You are the one Maren fished out. Everyone knows. It is a small village.', 'The Garrows carted my bakehouse wood off to build more pens. More pens! As if Kin eat fences.', 'Three bits of wood and I can light my oven again.']); }
    if (id === 'doctor') { if (D('doctor') === 2) return Dialogue.show('Doctor Pell', ['Ivy is eating again. That is your doing, not mine.']);
      if (D('doctor') === 1) { if (s.ivy) return finish('doctor', ['She took it? From me?', '...', 'Twice. She said it twice. Well.', 'Here. Two of mine. Better than anything at the pens, and nobody is counting the spoons.'], () => P.add('tonic_heal', 2)); return Dialogue.show('Doctor Pell', ['Go on. The end house, past the bakehouse. Knock twice.']); }
      take('doctor'); P.add('ivy_tonic', 1); UI.renderHotbar && UI.renderHotbar(); return Dialogue.show('Doctor Pell', ['The Garrows sell tonics at the pens for twelve Shards a bottle. I make the same thing for nothing, and they do not like it.', 'Old Ivy at the end house has not opened her door to me in a week. She thinks I am one of theirs.', 'She might open it to a stranger. Take her this. Knock twice.']); }
    if (id === 'ivy') { if (D('doctor') === 1 && P.has('ivy_tonic')) { P.take('ivy_tonic', 1); s.ivy = 1; return Dialogue.show('Old Ivy', ['From Pell? Not from the pens?', 'Then I will take it. My husband worked those pens forty years, and when his back went they sent a warden round to count the spoons.', 'Tell Pell I said thank you. Tell him I said it twice.']); }
      if (s.ivy && D('doctor') === 1) return Dialogue.show('Old Ivy', ['Go and tell Pell. Twice, I said.']); if (D('doctor') === 2) return Dialogue.show('Old Ivy', ['My husband used to talk about a Kin down on the shore. You only see it by night, he said. It lights up like the sea does.', 'In the day you only see where it has been. He went looking for forty years. Never got near it.']); return Dialogue.show('Old Ivy', ['Who is it? ... You are not a warden. You do not stand like one.']); }
    if (id === 'tobin') { if (rustSeen() && D('tobin') !== 1 && typeof Yard !== 'undefined' && !Yard.done()) { const y = G.stats.yard || (G.stats.yard = { tries: 0 }); const first = !y.told; y.told = 1; return Dialogue.show('Tobin', first ? ['Those two in the rust coats. They do not keep what they take. It goes to their yard, out past the ridge. At night you can see the fire on their tower from the top of the slope.', 'Ada\'s Kin is in there. Pip\'s. Half this village\'s.', 'Grist runs it. He sits by the keys and he does not look away, and there are more of them than you have Kin. Hob\'s cousin went in once. They threw him back out over the gate.'] : ['Grist sits by the keys and he does not look away. Not from anything he can see.']); }
      if (D('tobin') === 2) return Dialogue.show('Tobin', ['Maren says you sleep by her fire now. She does not let anyone sleep by her fire.']);
      if (D('tobin') === 1) return Dialogue.show('Tobin', ['Behind the houses, in the trees. Small, red, and frightened of everything.']);
      take('tobin'); spawnStray(); return Dialogue.show('Tobin', ['You are the one in the brook. My Maren pulled you out. She has told me about nothing else.', 'I work the Garrow pens. Twenty years. A foal got out this morning, and if Warden Crale counts one short, it comes off my wages.', 'It is in the trees behind the houses. It will not come to me. It might come to you. Things seem to.']); }
    if (id === 'pip') { if (D('pip') === 2) return Dialogue.show('Pip', ['Mum cried when she saw the ring. The good kind of crying.']);
      if (D('pip') === 1) return Dialogue.show('Pip', ['It is right at the bottom. I tried. I came up after about one breath.']);
      take('pip'); spawnRing(); return Dialogue.show('Pip', ['Mum\'s ring went down the well. She does not know yet.', 'I went in after it, but you cannot hold your breath very long. Nobody can, without one of those bulbs, and they cost a fortune at the pens.', 'Can you try? Down and up, quick as you like.']); }
    if (id === 'hob') { const fk = G.kin.find(k => k.sp && (k.sp.wish || k.sp.wishOf)); return Dialogue.show('Hob Garrow', fk ? ['So you are the one with my egg.', 'Do not trouble to deny it. Rook told the whole house, at length, at dinner.', `My grandfather caught the first Kin anyone ever kept. My father built the first pen. I made the Link. And that is a Garrow egg, whatever it has hatched into.`, 'Keep it, for now. I can afford to be patient. I can afford everything.'] : ['Garrow & Kin. Born yours. Can I sell you something you cannot afford?']); }
    if (id === 'warden') return Dialogue.show('Warden Crale', [D('tobin') === 2 ? 'Count is right. Tobin keeps his wages. This time.' : 'Garrow property. Every one of them is counted, morning and night.']);
  }
  // ---------- the stray and the ring ----------
  function mkEnt(sp, x, z, y) { const m = KIN.model(sp, 1), kin = KIN.create(sp, 2); return { kin, x, y, z, yaw: 0, model: m, scale: 0.8, hover: m.hover || 0, bob: 0, skyMul: 1, t: 0, mesh: R.entityMesh(KIN.meshKey(sp, 1), (mb) => KIN.buildMesh(mb, m)) }; }
  function spawnStray() { const P = site(); if (!P || stray) return; const sp = KIN.starters('pens')[0]; for (const [lx, lz] of [[-22, 14], [-24, -6], [22, -14], [-20, 20]]) { const [x, z] = L(P, lx, lz); const y = gy(x, z, P.y); if (y != null && Math.abs(y - P.y) < 8) { stray = mkEnt(sp, x + 0.5, z + 0.5, y); stray.state = 'lost'; return; } } }
  function spawnRing() { const P = site(); if (!P || ring) return; const [x, z] = L(P, 6, 3); ring = { x: x + 0.5, y: P.y - 5, z: z + 0.5, yaw: 0, scale: 1.2, hover: 0, skyMul: 1, mesh: R.entityMesh('home:ring', (mb) => { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283; pts.push([Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12]); } mb.tube(pts, pts.map(() => 0.025), [0.98, 0.82, 0.32], { segs: 5, emis: 0.6 }); mb.ball(0.12, 0.08, 0, 0.04, [0.7, 0.9, 1], { n: 2, emis: 0.7 }); }) }; }
  function strayTick(dt, p) { const P = site(); if (!stray || !P) return; const e = stray, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz); e.t += dt;
    if (e.state === 'lost' && d < 3.5) { e.state = 'follow'; UI.toast('The foal sniffs your hand, decides you will do, and falls in behind you.', 'good'); }
    if (e.state === 'follow' && d > 2.2) { const sp = Math.min(d - 1.8, 6 * dt); e.x += dx / d * sp; e.z += dz / d * sp; const g = gy(e.x, e.z, e.y); if (g != null) e.y += (g - e.y) * Math.min(1, dt * 8); e.yaw = Math.atan2(dx, dz); if (d > 24) { e.x = p.x - 1.5; e.z = p.z - 1.5; e.y = p.y; } }
    const [px, pz] = L(P, 14, 12); if (e.state === 'follow' && Math.hypot(e.x - px, e.z - pz) < 7) { e.state = 'home'; e.x = px; e.z = pz; e.y = gy(px, pz, P.y); const tb = npcs.find(n => n.homeId === 'tobin'); finish('tobin', ['There you are, you daft thing. In you go.', 'Crale will count, and the count will be right, and that is my wages kept. Thank you.', 'Here. It is not much, the Garrows do not pay much. Look after my Maren for me, will you. She looks after everybody else.'], () => { G.shards += 25; UI.toast('25 Shards from Tobin.', 'good'); }); if (tb) G.talkNpc = tb; } }
  function tap(p) { if (!on()) return false; if (ring && p.underwater !== false && Math.hypot(p.x - ring.x, p.z - ring.z) < 2.2 && Math.abs(p.y - ring.y) < 2.6) { ring = null; S().ringGot = 1; UI.sfx('gift'); UI.toast('You have the ring. Now up, quickly.', 'good'); return true; }
    if (S().ringGot === 1 && D('pip') === 1) { const n = npcs.find(q => q.homeId === 'pip'); if (n && Math.hypot(p.x - n.x, p.z - n.z) < 3.5) { S().ringGot = 2; G.talkNpc = n; finish('pip', ['You got it! You actually got it!', 'You were down there ages. Well, not ages. Four breaths. I counted.', 'Here, this is all my Shards. Do not tell Mum about the well.'], () => { G.shards += 15; }); return true; } } return false; }
  // ---------- Maren comes up with the news ----------
  function marenNews(p) { const s = S(), P = site(); if (s.left || !P || done() < 2 || !rustSeen() || Battle.active) return; if (!maren) { const [x, z] = L(P, 0, -6); maren = Village.makeNpc(899, 'villager', x + 0.5, z + 0.5, 'Maren', null, P.y, 'home', 'land', false); maren.wander = false; maren.tag = 'the weaver'; maren.onTalk = () => news(); try { if (typeof Garb !== 'undefined') Garb.dress(maren, 'maren'); } catch (e) {} Village.addLoose(maren); }
    if (!s.newsSaid && Math.hypot(p.x - maren.x, p.z - maren.z) < 16 && !Dialogue.active()) news(); }
  function news() { const s = S(); G.talkNpc = maren; s.newsSaid = 1; Dialogue.show('Maren', ['I heard about the two in the coats. Half the village heard.', 'Those were the cheap ones. Next time the Garrows will send wardens, and everyone here works for the Garrows. You cannot hide in a Garrow town.', 'There is one place close by they cannot reach: the next town down the valley. Keychain holds it. He hates the Garrows, and he has taken their pens there.', 'And there is something else. Rook rode out at dawn to beat Keychain on his own, to make up for losing to you. He has not come back.', 'His family will not ask for help. Least of all from you.', '...', 'He is a pig. But he is somebody\'s son.', 'Keychain will not even get up for one Kin. Find a second on the road. You have the Link.'], () => { s.left = 1; UI.sfx('quest'); }); }
  // ---------- loop ----------
  function update(dt) { if (!on()) return; const p = G.player, f = G.stats.first; if (!f) return; tick -= dt; const P = S().at;
    if (f.stage < 3) { if (!S().built && tick <= 0) { tick = 1; if (site()) build(); } if (S().built && !S().chim) chimneys(); return; } /* the village stands from the first morning, smoking, before you are ever sent up to it */
    if (!S().built) { if (tick <= 0) { tick = 1; if (site()) build(); } return; }
    if (!S().chim) chimneys();
    const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 70) spawnPeople(); else if (d > 100 && npcs.length) dropPeople();
    if (npcs.length) for (const n of npcs) { const dx = p.x - n.x, dz = p.z - n.z; if (Math.hypot(dx, dz) < 8) n.yaw = Math.atan2(dx, dz); }
    if (stray) strayTick(dt, p); if (npcs.length) marenNews(p); }
  /* v185: the smoke Maren points at (Dude, 12 Dec 2026: 'is there any smoke? ... there's never any smoke from the villages'). Chimneys on four roofs, and from each a column of
     soft grey puffs that climbs well above the trees and leans with the wind, so you can see the village from her fire */
  const CHIM = [[-7, -7], [7, -7], [-7, 8], [4, 17]];
  function chimneys() { const s = S(), P = s.at; if (!P || s.chim) return; const y = P.y; for (const [lx, lz] of CHIM) { const [x, z] = L(P, lx, lz); for (let k = 3; k <= 7; k++) set(x, y + k, z, B.MASONRY); set(x, y + 8, z, B.CHIMNEY); } s.chim = 1; try { G.meshPass(99); } catch (e) {} }
  const puffMesh = () => R.entityMesh('home:puff', (mb) => { mb.ball(0, 0, 0, 0.5, [0.84, 0.84, 0.87], { n: 2 }); mb.ball(0.22, 0.12, 0.1, 0.34, [0.9, 0.9, 0.92], { n: 2 }); mb.ball(-0.2, 0.08, -0.12, 0.3, [0.78, 0.78, 0.82], { n: 2 }); });
  function smoke(out) { const s = S(), P = s.at; if (!P || !s.built) return; const p = G.player; if (Math.hypot(p.x - P.x, p.z - P.z) > 260) return; const now = performance.now() / 1000, m = puffMesh();
    CHIM.forEach(([lx, lz], ci) => { const [x, z] = L(P, lx, lz), top = P.y + 9.2; for (let i = 0; i < 15; i++) { const a = ((now * 0.05 + i / 15 + ci * 0.37) % 1), sz = 0.55 + a * 3.8, fade = a > 0.8 ? (1 - a) / 0.2 : 1;
      out.push({ x: x + 0.5 + a * a * 9 + Math.sin(now * 0.6 + i) * 0.3 * a, y: top + a * 36, z: z + 0.5 + a * a * 2.4, yaw: i * 1.7 + now * 0.1, scale: Math.max(0.05, sz * fade), hover: 0, skyMul: 1, wide: 240, farFog: 120, isFx: true, noOutline: true, noShadow: true, mesh: m, model: { height: 1 } }); } }); } /* wide: drawn far past the usual view distance, so the smoke shows over the trees from a long way off */
  function entities() { if (!on()) return []; const out = []; if (stray) out.push(stray); if (ring) out.push(ring); try { smoke(out); } catch (e) {} return out; }
  function hint() { const s = S(); if (!s.built || done() === 0 && !s.took) return 'The village is up the path from the camp. People there want things'; if (s.rustCalled && !rustSeen()) return 'Two people in rust-red coats are in your way';
    if (done() >= 2 && rustSeen()) return s.left ? '' : 'Maren has come up from the camp'; if (D('baker') === 1) return 'Ada needs three bits of wood'; if (D('doctor') === 1) return s.ivy ? 'Doctor Pell will want to hear what Ivy said' : 'Old Ivy, at the end house'; if (D('tobin') === 1) return 'Something small and red, in the trees behind the houses'; if (D('pip') === 1) return S().ringGot === 1 ? 'Pip is waiting by the well' : 'Right at the bottom of the well'; return 'Someone else in the village might want a hand'; }
  function target() { const s = S(); if (!s.at) return null; if (stray && stray.state === 'lost') return { x: stray.x, z: stray.z, note: 'the foal' }; return { x: s.at.x, z: s.at.z, note: 'the village' }; }
  return { init, update, entities, tap, hint, target, done, left: () => !!S().left, site: () => S().at, _talk: talk, _npcs: () => npcs, _stray: () => stray, _ring: () => ring };
})();
