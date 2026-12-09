// v126: the card game is called Strata; a card's numbers follow its role (walls, hitters, and some in the middle); the sum is unchanged.
const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('strata-1'); await h.calm();
  const r = await ev(() => { const out = {}, fails = [], chk = (c, m) => { if (!c) fails.push(m); }; const dex = KIN.dex('earth').filter(s => s.baseSet && !s.noWild), by = {};
    for (const sp of dex) { const k = KIN.create(sp, 40), role = KIN.roleOf(sp), c = Linkdown.cardOf ? Linkdown.cardOf(k) : null; const v = Linkdown.value(k); (by[role] = by[role] || []).push(sp.names[0]); }
    out.roles = Object.fromEntries(Object.entries(by).map(([r, a]) => [r, a.length])); chk(Object.keys(by).length >= 4, 'several roles in the set');
    chk(typeof Linkdown.atkdef === 'function', 'atkdef exported'); if (Linkdown.atkdef) { const pick = (role) => { const sp = dex.find(s => KIN.roleOf(s) === role); return sp ? Linkdown.atkdef(KIN.create(sp, 40)) : null; }; const g = pick('guardian'), st = pick('striker'), al = pick('allrounder'); out.g = g; out.st = st; out.al = al;
      if (g) chk(g[1] >= g[0] * 2, 'a Guardian is a wall'); if (st) chk(st[0] >= st[1] * 2, 'a Striker is a hitter'); if (al) chk(Math.abs(al[0] - al[1]) <= Math.max(al[0], al[1]) * 0.45, 'an All-rounder is in the middle'); }
    chk(!/Linkdown/.test(document.body.innerHTML), 'the old name is not on the page'); out.fails = fails; return out; });
  console.log(JSON.stringify(r).slice(0, 500)); console.log(r.fails && r.fails.length ? 'FAIL ' + r.fails.join('; ') : 'PASS'); console.log('errors', JSON.stringify(h.errors.slice(0, 3).map(e => e.slice(0, 240)))); await h.close(); })().catch(e => { console.log('ERR', e.message.slice(0, 500)); process.exit(1); });
