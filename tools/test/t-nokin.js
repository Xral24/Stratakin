// Linking with no Kin of your own (v123): at the very start, with an empty party and a net, a dazed or unwary wild Kin can still be linked. The stand-in on your side is never kept.
const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('nokin-1'); await h.calm();
  const r = await ev(async () => { const out = {}, fails = [], chk = (c, m) => { if (!c) fails.push(m); }, p = G.player, wait = (ms) => new Promise(r => setTimeout(r, ms)); const toasts = []; const t0 = UI.toast; UI.toast = (m) => { toasts.push(String(m).slice(0, 70)); };
    G.kin = []; G.box = []; G.activeIdx = 0; p.add('snare', 3); const sp = KIN.dex('earth').find(s => s.names[0] === 'Pebblub' && s.baseSet); p.frozen = true;
    const e = Wild.makeEntity(sp, 4, p.x + 3, p.y, p.z + 3, { plain: true }); Wild.list.push(e); e.dazed = 5;
    Battle.start(e, true, { stealth: true }); await wait(600); chk(Battle.active, 'the link screen opens with no Kin: ' + toasts.join('|')); out.vis = document.querySelector('#battle .card.mine, #b-mine') ? 'card' : 'none';
    if (Battle.active) { G.onBattleEnd('caught', e, e.kin, null, true); } out.kin = G.kin.map(k => KIN.name(k)); out.box = G.box.length; chk(G.kin.length === 1 && KIN.name(G.kin[0]) === 'Pebblub' && !G.kin[0].ghost, 'the wild one is yours and nothing else came with it');
    out.fails = fails; out.toasts = toasts.slice(-3); return out; });
  console.log(JSON.stringify(r).slice(0, 500)); console.log(r.fails && r.fails.length ? 'FAIL ' + r.fails.join('; ') : 'PASS'); console.log('errors', JSON.stringify(h.errors.slice(0, 3).map(e => e.slice(0, 240)))); await h.close(); })().catch(e => { console.log('ERR', e.message.slice(0, 500)); process.exit(1); });
