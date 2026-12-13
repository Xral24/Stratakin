const { open } = require('./harness'); const fs = require('fs');
(async () => { const h = await open(); const { ev, page } = h; const tag = process.env.TRIAL === '1' ? 'new' : 'old';
  await ev((on) => { window.KIN_TRIAL = on; }, tag === 'new'); await h.newGame('look-3'); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {} await h.calm(); await ev((on) => { window.KIN_TRIAL = on; }, tag === 'new');
  const out = await ev(() => { const ids = ['k_cindrel', 'k_paddlet', 'k_grubble', 'k_trimble', 'k_snapkin', 'k_packrime']; const res = [];
    for (const id of ids) { const sp = KIN.dex('earth').find(q => KIN.nativeId(q) === id); if (!sp) { res.push(null); continue; } const m = KIN.model(sp, 1); const mesh = R.entityMesh('trial:' + (window.KIN_TRIAL ? 'n' : 'o') + id, (mb) => KIN.buildMesh(mb, m));
      const row = []; for (const yaw of [-0.55, Math.PI - 0.55]) { const cv = document.createElement('canvas'); R.renderPortrait(cv, mesh, m, 256, { yaw, pitch: -0.05 }); row.push(cv.toDataURL('image/png')); } res.push([sp.names[0], row]); }
    return res; });
  out.forEach((r, i) => { if (!r) return; r[1].forEach((u, j) => fs.writeFileSync(`/home/claude/scratch/tr_${tag}_${i}_${j}.png`, Buffer.from(u.split(',')[1], 'base64'))); });
  console.log(tag, out.map(r => r && r[0]).join(','), 'ERRORS:', h.errors.slice(0, 2).join(' | ') || 'none'); await h.close(); })();
