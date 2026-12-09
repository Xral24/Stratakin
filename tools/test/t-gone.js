// v128: the party screen shows the Kin that are not with you but are not gone: unwoven at the Pit (dark, flickering), taken by the Rustcoats (static), sold on; and marks the rewoven one.
const { open } = require('./harness');
(async () => { const h = await open(); const { ev } = h; await h.newGame('gone-1'); await h.calm();
  const r = await ev(() => { const fails = [], chk = (c, m) => { if (!c) fails.push(m); }; const sp = KIN.dex('earth').find(s => s.names[0] === 'Pebblub' && s.baseSet), k = KIN.create(sp, 20);
    const html = () => { UI.openPanel('kin'); return document.getElementById('panel-body').innerHTML; }; let t = html(); chk(!/unwoven|taken/.test(t), 'nothing extra to begin with');
    G.stats.unwoven = { kin: KIN.serialize(k), name: 'Gravel', day: 1 }; G.stats.rust = { wins: 0, losses: 1, next: 0, taken: { kin: KIN.serialize(k), name: 'Mossy', day: G.dayCount || 0, x: 1, z: 1, w: 'earth', price: 500 }, market: [{ data: KIN.serialize(k), name: 'Old Tom', price: 900 }] }; t = html();
    chk(/Gravel/.test(t) && /Unwoven at the Halo Pit/.test(t), 'the dark cartridge'); chk(/Mossy/.test(t) && /3 days before they sell it on/.test(t), 'the stolen one, with its days'); chk(/Old Tom/.test(t) && /900 Shards/.test(t), 'the one sold on');
    const mine = KIN.create(sp, 30); mine.rewoven = true; G.kin.push(mine); t = html(); chk(/>rewoven</.test(t), 'the rewoven mark'); UI.closePanel(); return { fails }; });
  console.log(r.fails.length ? 'FAIL ' + r.fails.join('; ') : 'PASS'); console.log('errors', JSON.stringify(h.errors.slice(0, 3).map(e => e.slice(0, 240)))); await h.close(); })().catch(e => { console.log('ERR', e.message.slice(0, 500)); process.exit(1); });
