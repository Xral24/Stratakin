const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3'); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {} await h.calm();
  const shot = async (file) => { await page.waitForTimeout(2500); await page.screenshot({ path: '/home/claude/scratch/' + file + '.png', timeout: 150000 }); };
  await ev(() => { Dialogue.show = () => {}; G.explain = () => {}; window.__t = []; const t0 = UI.toast; UI.toast = (m) => window.__t.push(m); G.world.time = 0.5; G.timeFrozen = true; if (!G.kin.length) G.kin.push(KIN.create(KIN.dex('earth').filter(q => !q.noWild)[0], 10)); });
  const sp = await ev(() => Veil.spot()); console.log('spot', JSON.stringify(sp));
  await ev((s) => { const p = G.player; p.x = s.x + 0.5 - s.tx * 9; p.z = s.z + 0.5 - s.tz * 9; G.world.ensureAround(Math.floor(p.x / CH), Math.floor(p.z / CH), 2, 99); p.y = Math.max(G.world.groundY(Math.floor(p.x), Math.floor(p.z)), SEA) + 1.5; p.yaw = Math.atan2(s.x - p.x, s.z - p.z) + Math.PI; G.orbit.yaw = p.yaw; G.orbit.pitch = -0.25; }, sp);
  await page.waitForTimeout(3000);
  console.log('day', await ev(() => { const e = Veil.entity; return e ? `ent alpha=${(e.alpha == null ? 1 : e.alpha).toFixed(2)} lv=${KIN.lv(e.kin)} block=${G.world.getBlock(Math.floor(e.x), Math.floor(e.y - 0.4), Math.floor(e.z))} sand=${B.SAND} water=${B.WATER}` : 'none'; }));
  await shot('veil-day');
  /* walk right up to it: nothing should come up */
  await ev(() => { const e = Veil.entity, p = G.player; p.x = e.x + 1.2; p.z = e.z; p.y = e.y + 0.5; p.yaw = -Math.PI / 2; }); await page.waitForTimeout(4000);
  console.log('close: battle', await ev(() => Battle.active), 'stealthTarget', await ev(() => !!G.stealthTarget()), 'toasts', JSON.stringify(await ev(() => window.__t.slice(-3))));
  await ev(() => { G.world.time = 0.0; }); await page.waitForTimeout(1500);
  await ev((s) => { const p = G.player, e = Veil.entity; p.x = e.x - s.tx * 6; p.z = e.z - s.tz * 6; p.y = Math.max(G.world.groundY(Math.floor(p.x), Math.floor(p.z)), SEA) + 1.5; p.yaw = Math.atan2(e.x - p.x, e.z - p.z) + Math.PI; G.orbit.yaw = p.yaw; G.orbit.pitch = -0.2; }, sp);
  console.log('night alpha', await ev(() => { const e = Veil.entity; return e.alpha == null ? 1 : e.alpha; }));
  await shot('veil-night');
  /* tap: the choice */
  await ev(() => Veil.ask(Veil.entity)); for (let i = 0; i < 12; i++) { await page.waitForTimeout(2500); await page.screenshot({ path: '/home/claude/scratch/vm' + i + '.png' }); if (await ev(() => !!document.getElementById('veilask'))) break; } console.log('ask shown', await ev(() => !!document.getElementById('veilask')));
  await page.click('#veilask >> text=Fight it'); await page.waitForTimeout(1500); console.log('battle after Fight', await ev(() => Battle.active));
  await ev(() => Battle._end('caught')); for (let i = 0; i < 12; i++) { await page.waitForTimeout(2500); await page.screenshot({ path: '/home/claude/scratch/vc' + i + '.png' }); if (i > 1 && await ev(() => { const o = document.getElementById('hatchfilm'); return !o || o.style.display === 'none'; })) break; } console.log('done', await ev(() => !!G.stats.veil.done), 'entity', await ev(() => !!Veil.entity));
  console.log('stats', await ev(() => { const sp = KIN.dex('earth').find(q => q.veil), k = KIN.create(sp, 20), o = KIN.create(KIN.dex('earth').filter(q => !q.noWild)[3], 20); return JSON.stringify([KIN.stats(k), KIN.stats(o)]); }));
  /* the buddy power */
  console.log('vanish', await ev(() => { const k = KIN.create(KIN.dex('earth').find(q => q.veil), 20); Veil.vanish(k); const a = Veil.hidden(); Combat.swing(); const b = Veil.hidden(); Veil.vanish(k); return `${a} after swing ${b} again: ${window.__t.slice(-1)[0]}`; }));
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
