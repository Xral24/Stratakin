const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('rogue-1'); await h.calm();
  const r = await h.ev(async () => { const p = G.player; let tamed = 0; const ts = Taming.start; Taming.start = () => { tamed++; }; let linked = 0; const bs = Battle.start; Battle.start = () => { linked++; }; const t = []; UI.toast = (m) => t.push(m);
    const sp = KIN.dex('earth').find(s => s.baseSet); const e = Wild.makeEntity(sp, 8, p.x + 2.5, p.y, p.z + 2.5); if (!Wild.list.includes(e)) Wild.list.push(e); e.rogue = true; p.add('snare', 3);
    const hold = async () => { for (let i = 0; i < 12; i++) { e.x = p.x + 2.5; e.z = p.z + 2.5; e.y = p.y; e.alert = 0; e.chase = false; await new Promise(r => setTimeout(r, 120)); } };
    await hold(); const bd = document.getElementById('btn-deploy'), bn = document.getElementById('btn-snare'); const out = { st: !!G.stealthTarget(), near: !!G.rogueNear(), deploy: !bd.classList.contains('hidden'), label: bd.textContent, snare: !bn.classList.contains('hidden') };
    G.deployKin(); out.t1 = t.slice(); Campaign.C().ranch = 2; G.deployKin(); out.tamedByButton = tamed; G.stealthSnare(); out.linked = linked; Taming.start = ts; Battle.start = bs; return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
