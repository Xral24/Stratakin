const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('reach-1'); await h.calm();
  const r = await h.ev(() => { const S = Campaign.sites(), L = Campaign._lostOf(S.snow); return { L: L ? { hold: L.hold || null, d: Math.round(Math.hypot(L.x - S.snow.x, L.z - S.snow.z)) } : null, hint: (() => { Campaign.C().frost = 1; const t = Campaign.frostHint(); Campaign.C().frost = 0; return t; })() }; });
  console.log(JSON.stringify(r), JSON.stringify(h.errors.slice(0, 2))); await h.close(); })();
