const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('gal-1'); await h.calm();
  const r = await ev(async () => { const k = KIN.create(KIN.dex('earth')[7], 5); G.addKin(k); const n0 = G.kin.length; UI.openPanel('detail', k); await new Promise(r => setTimeout(r, 300));
    document.getElementById('d-release').click(); const t1 = document.getElementById('d-release').textContent; document.getElementById('d-release').click(); await new Promise(r => setTimeout(r, 300));
    const n1 = G.kin.length; UI.openPanel('detail', G.kin[0]); await new Promise(r => setTimeout(r, 200)); document.getElementById('d-release').click(); document.getElementById('d-release') && document.getElementById('d-release').click();
    UI.openPanel('kin'); await new Promise(r => setTimeout(r, 200)); const note = document.querySelector('#panel-body').textContent.includes('To store Kin');
    return { n0, t1, n1, starterKept: G.kin.length, note }; });
  console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
