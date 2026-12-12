const { open } = require('./harness');
(async () => { for (const seed of ['look-3', 'legs-2', 'gill-1', 'rail-7']) { const h = await open(); await h.newGame(seed, -1);
  const r = await h.ev(() => { const bk = G.stats.first.brook, w = G.world; if (!bk) return 'no brook'; let n = 0, wet = 0; const px = Math.cos(bk.a), pz = -Math.sin(bk.a); for (let t = -13; t <= 13; t++) for (let o = -3; o <= 3; o++) { const x = Math.floor(bk.x + px * t + Math.sin(bk.a) * o), z = Math.floor(bk.z + pz * t + Math.cos(bk.a) * o); if (w.trackY(x, z) || w.trackSide(x, z)) n++; } return 'rail cols on brook: ' + n; });
  console.log(seed, r, h.errors.slice(0, 2).join('|') || ''); await h.close(); } })();
