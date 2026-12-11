const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('cool-1'); await h.calm();
  const r = await h.ev(() => { const sp = KIN.dex('earth').find(s => s.baseSet), k = KIN.create(sp, 12), hp = KIN.stats(k).hp, C = Battle._cd, M = { name: 'Mend' }, Gd = { name: 'Guard' }; const out = { hp, waits: [], heals: [], guard: [] };
    out.before = C.wait(k, M, false); C.use(k, 'Mend'); for (let i = 0; i < 5; i++) { out.waits.push(C.wait(k, M, false)); C.tick(); }
    C.use(k, 'Guard'); for (let i = 0; i < 3; i++) { out.guard.push(C.wait(k, Gd, false)); C.tick(); }
    for (let i = 0; i < 5; i++) out.heals.push(C.heal(k, 0.3)); return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
