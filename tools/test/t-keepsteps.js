const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame(process.argv[2] || 'keep-1'); await h.calm();
  const r = await h.ev(async () => { const p = G.player, w = G.world, W8 = (ms) => new Promise(r => setTimeout(r, ms)); const out = []; const ks = Keeps.sites().filter(k => !k.core).slice(0, 5);
    for (const k of ks) { p.x = k.x + 0.5; p.z = k.z - 14.5; w.ensureAround(p.x, p.z, 4, 9999); p.y = k.y + 6; p.vy = 0; G.repelUntil = performance.now() + 60000; await W8(7000); p.y = Math.max(p.y, k.y + 2);
      await W8(3000); const top = (x, z) => { for (let y = k.y + 8; y > 1; y--) { const b = w.getBlock(x, y, z); if (b !== B.AIR && BLOCKS[b].solid) return y; } return 0; };
      const prof = []; let bad = 0, prev = k.y, water = 0; const solid = (x, y, z) => { const b = w.getBlock(x, y, z); return b !== B.AIR && BLOCKS[b].solid; };
      for (let j = 11; j <= 50; j++) { let t = 0; for (let y = prev + 1; y > 1; y--) if (solid(k.x, y, k.z - j)) { t = y; break; } /* where your feet land: the highest floor you can step to from where you are */ const blocked = solid(k.x, t + 1, k.z - j) || solid(k.x, t + 2, k.z - j); prof.push((t - k.y) + (blocked ? '!' : '')); if (blocked || prev - t > 1) bad++; if (w.getBlock(k.x, t + 1, k.z - j) === B.WATER) water++; prev = t; }
      out.push({ id: k.id, y: k.y, stepsFlag: !!(G.stats.keeps || G.stats.hold || {})['steps_' + k.id], bad, water, prof: prof.slice(0, 40).join(',') }); }
    return out; });
  for (const o of r) console.log(JSON.stringify(o)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
