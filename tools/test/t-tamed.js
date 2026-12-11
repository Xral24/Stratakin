const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('tame-1'); await h.calm();
  const r = await h.ev(async () => { const shown = []; const ds = Dialogue.show; Dialogue.show = (n, l, cb) => { shown.push([n, l]); cb && cb(); }; const sp = KIN.dex('earth').find(s => s.baseSet), k = KIN.create(sp, 9); k.tamed = true; G.addKin(k); Campaign.onRogueTamed(k); await new Promise(r => setTimeout(r, 2500)); Dialogue.show = ds; return { shown, told: Campaign.C().rideTold, ranch: Campaign.C().ranch }; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
