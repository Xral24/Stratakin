const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); const seed = process.argv[2] || 'rail-1'; await h.newGame(seed); await h.calm();
  const r = await h.ev(() => { const w = G.world; w.trackAt(0, 0); const out = { cells: 0, maxStep: 0, steps: 0, air: 0, bury: 0, gapMax: 0, cutMax: 0 }; const T = []; 
    /* walk every cell: compare with each neighbour cell */ const W = 4096; let tr = null; try { tr = Village._trails ? Village._trails() : null; } catch (e) {}
    if (!tr) return { err: 'no _trails' }; out.cells = tr.track.size; let big = [];
    for (const [k, y] of tr.track) { const x = Math.floor(k / 65536), z = k % 65536; let nb = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const y2 = tr.track.get(((x + a + WORLD_W) % WORLD_W) * 65536 + ((z + b + WORLD_W) % WORLD_W)); if (y2) { nb++; const d = Math.abs(y2 - y); if (d > out.maxStep) out.maxStep = d; if (d > 1) { out.steps++; if (big.length < 6) big.push([x, z, y, y2]); } } }
      const hh = w.colInfo(x, z).h; out.gapMax = Math.max(out.gapMax, y - 1 - hh); out.cutMax = Math.max(out.cutMax, hh + 1 - y); }
    out.big = big; return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
