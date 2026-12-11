const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('fh-1'); await h.calm();
  const r = await h.ev(() => { const c = Campaign.C(), out = {}; out.h0 = Campaign.frostHint(); c.frost = 1; out.h1 = Campaign.frostHint(); c.cellOpen = true; out.h1open = Campaign.frostHint(); c.frost = 2; out.h2 = Campaign.frostHint(); c.frost = 3; out.h3 = Campaign.frostHint(); return out; });
  console.log(JSON.stringify(r, null, 1)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
