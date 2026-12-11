const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('br-1'); await h.calm();
  const r = await h.ev(async () => { const v = Village.townList()[0], st = G.villageState[v.id], p = G.player; const t = []; UI.toast = (m) => t.push(m); G.world.ensureAround(v.x, v.z, 5, 9999); await new Promise(r => setTimeout(r, 5000));
    let c = null; for (let d = 20; d < 60 && !c; d++) for (const [x, z] of [[v.x + d, v.z + 9], [v.x - d, v.z + 9], [v.x + 9, v.z + d]]) { const b = G.world.getBlock(x, v.y + 1, z); if (b !== 0 && [B.PALISADE, B.LOG, B.COBBLE, B.MASONRY].includes(b) && !c) c = [x, z]; }
    if (!c) return { err: 'no wall col' }; st.holeCols.push(c); p.x = c[0] + 1.5; p.z = c[1] + 0.5; p.y = v.y; p.add('shard', 0); const sh0 = p.shards != null ? p.shards : null; const l1 = Village.breachLabel(p); const ok = Village.breachTap(p); const l2 = Village.breachLabel(p); return { c, l1, ok, l2, left: st.holeCols.length, t, wall: G.world.getBlock(c[0], v.y + 1, c[1]) !== 0 }; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
