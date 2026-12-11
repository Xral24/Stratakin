const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('cl-1'); await h.calm();
  const r = await h.ev(async () => { const p = G.player; let started = 0; const bs = Battle.start; Battle.start = () => { started++; }; const t = []; UI.toast = (m) => t.push(m); p.add('snare', 3);
    const sp = KIN.dex('earth').find(s => s.baseSet); const e = Wild.makeEntity(sp, 4, p.x + 2.5, p.y, p.z + 2.5); if (!Wild.list.includes(e)) Wild.list.push(e);
    const hold = async () => { for (let i = 0; i < 12; i++) { e.x = p.x + 2.5; e.z = p.z + 2.5; e.y = p.y; e.alert = 0; e.chase = false; await new Promise(r => setTimeout(r, 120)); } }; const bn = document.getElementById('btn-snare'), bd = document.getElementById('btn-deploy'); const out = {};
    await hold(); out.plain = { link: !bn.classList.contains('hidden'), fight: !bd.classList.contains('hidden'), why: Battle.cantLink(e) };
    for (const flag of ['aquatic', 'duel', 'rust', 'pit', 'high']) { e[flag] = true; await hold(); out[flag] = { link: !bn.classList.contains('hidden'), fight: !bd.classList.contains('hidden'), why: Battle.cantLink(e) }; if (flag === 'aquatic') { G.stealthSnare(); out.tried = { started, toast: t[t.length - 1] }; } e[flag] = false; }
    Battle.start = bs; return out; });
  console.log(JSON.stringify(r, null, 0)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
