const { open } = require('./harness'); const fs = require('fs');
(async () => { const h = await open(); const { ev, page } = h; const on = process.env.TRIAL === '1', tag = on ? 'n' : 'o';
  await h.newGame('look-3'); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {} await h.calm(); await ev((v) => { window.KIN_TRIAL = v; }, on);
  const out = await ev((IDS) => { const res = []; for (const id of IDS.split(',')) { const sp = KIN.dex('earth').find(q => KIN.nativeId(q) === id); const row = [];
      for (const st of [1, 2, 3]) { const m = KIN.model(sp, st); const mesh = R.entityMesh('ln:' + (window.KIN_TRIAL ? 'n' : 'o') + id + st, (mb) => KIN.buildMesh(mb, m)); for (const yaw of [-0.45, Math.PI / 2, Math.PI - 0.45]) { const cv = document.createElement('canvas'); R.renderPortrait(cv, mesh, m, 240, { yaw, pitch: -0.05 }); row.push(cv.toDataURL('image/png')); } }
      res.push([sp.names.join('/'), row]); } return res; }, process.env.IDS);
  out.forEach((r, i) => r[1].forEach((u, j) => fs.writeFileSync(`/home/claude/scratch/sh_${tag}_${i}_${j}.png`, Buffer.from(u.split(',')[1], 'base64'))));
  console.log(tag, out.map(r => r[0]).join(' | '), 'ERRORS:', h.errors.slice(0, 2).join(' | ') || 'none'); await h.close(); })();
