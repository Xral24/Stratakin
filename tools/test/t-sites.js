const { open } = require('/home/claude/strata-test/harness');
(async () => { for (const seed of ['reach-1', 'rail-1', 'gill-1']) { const h = await open(); await h.newGame(seed); await h.calm();
  const r = await h.ev(() => { const S = Campaign.sites(), sp = G.world.spawn, d = (a, b) => a && b ? Math.round(Math.hypot(a.x - b.x, a.z - b.z)) : null; return { snowFromStart: d(S.snow, sp), peakFromStart: d(S.peak, sp), snowToPeak: d(S.snow, S.peak), crag: !!(S.peak && S.peak.crag) }; });
  console.log(seed, JSON.stringify(r), JSON.stringify(h.errors.slice(0, 2))); await h.close(); } })();
