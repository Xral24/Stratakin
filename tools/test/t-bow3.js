const { open } = require('./harness');
const ARROW = process.argv[2] || 'arrow_spark';
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('gal-1'); await h.calm();
  const setup = await ev((ARROW) => { const p = G.player, W = G.world; p.add('bow', 1); p.add(ARROW, 10); p.sel = p.hotbar().indexOf('bow');
    const e = Wild.list.filter(e => e.kin && !e.high)[0]; const bx = Math.floor(p.x), bz = Math.floor(p.z), by = Math.floor(p.y) + 3;
    for (let x = -3; x <= 14; x++) for (let z = -4; z <= 4; z++) { W.setBlock(bx + x, by - 1, bz + z, B.STONE); for (let y = 0; y < 8; y++) W.setBlock(bx + x, by + y, bz + z, 0); }
    p.x = bx + 0.5; p.z = bz + 0.5; p.y = by; p.vx = p.vy = p.vz = 0;
    e.x = bx + 10.5; e.z = bz + 0.5; e.y = by; e.freeze = true; e.vx = e.vz = 0; e.state = 'idle'; window.__target = e;
    p.yaw = 0; let best = null; for (let yi = 0; yi < 720; yi++) { const yaw = yi / 720 * Math.PI * 2; const f = U.forwardVec(yaw, 0); if (!best || f[0] > best.f) best = { yaw, f: f[0] }; } p.yaw = best.yaw;
    const ok = []; for (let pi = -0.4; pi <= 0.4; pi += 0.01) { p.pitch = pi; const r = Archery._sim(1); if (r.hit && r.hit.kin === e) ok.push(pi); } const pk = ok[Math.floor(ok.length / 2)]; p.pitch = pk; window.__ok = ok.length; if (G.orbit) { G.orbit.yaw = p.yaw; G.orbit.pitch = p.pitch; }
    window.__land = []; const o = G.arrowLand; G.arrowLand = function (a, hh) { window.__land.push({ a, k: Object.keys(hh), at: hh.block ? [hh.block.x, hh.block.y, hh.block.z] : null }); return o.call(this, a, hh); };
    return { kin: KIN.name(e.kin), hp: e.kin.hp, pk, ok: window.__ok }; }, ARROW);
  console.log('setup', JSON.stringify(setup));
  await ev(() => { Controls.input.mine = true; }); for (let i = 0; i < 40; i++) { await page.waitForTimeout(1500); const t = await ev(() => { const g = document.getElementById('drawgauge'); return g && g.textContent; }); if (t && t.includes('Full')) break; }
  await page.screenshot({ path: '/home/claude/scratch/bow1.png', timeout: 90000 });
  console.log('atdraw', JSON.stringify(await ev(() => ({ p: [G.player.x, G.player.y, G.player.z].map(v => +v.toFixed(2)), k: [__target.x, __target.y, __target.z], zoom: +G.aimZoom.toFixed(2) }))));
  await ev(() => { Controls.input.mine = false; }); for (let i = 0; i < 30 && !(await ev(() => window.__land.length)); i++) await page.waitForTimeout(2000);
  console.log(JSON.stringify(await ev(() => ({ land: window.__land,  pk: G.player.pitch, left: G.player.count(Object.keys(G.player.inv).find(k => k.startsWith('arrow_'))), hp: __target.kin.hp, ess: Object.keys(G.player.inv || {}).filter(k => k.startsWith('ess_')), toast: [...document.querySelectorAll('.toast')].map(t => t.textContent).slice(-3) }))));
  console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
