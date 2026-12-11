const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('fight-1'); await h.calm();
  const r = await h.ev(async () => { const p = G.player; let started = null; const bs = Battle.start; Battle.start = (e, amb, o) => { started = { amb, stealth: !!(o && o.stealth), name: KIN.name(e.kin) }; };
    const sp = KIN.dex('earth').find(s => s.baseSet); const e = Wild.makeEntity ? Wild.makeEntity(sp, 3, p.x + 2.5, p.y, p.z + 2.5) : null; if (!e) return { err: 'no makeEntity' }; if (!Wild.list.includes(e)) Wild.list.push(e); e.alert = 0; e.chase = false; e.cool = 0;
    const tick = async () => { for (let i = 0; i < 12; i++) { e.x = p.x + 2.5; e.z = p.z + 2.5; e.y = p.y; e.alert = 0; e.chase = false; await new Promise(r => setTimeout(r, 120)); } };
    await tick(); const st = G.stealthTarget(); const bd = document.getElementById('btn-deploy'), bn = document.getElementById('btn-snare'); const out = { st: !!st && st === e, deployShown: !bd.classList.contains('hidden'), label: bd.textContent, snareShown: !bn.classList.contains('hidden'), kin: G.kin.length };
    G.deployKin(); await new Promise(r => setTimeout(r, 300)); out.started = started; Battle.start = bs; return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
