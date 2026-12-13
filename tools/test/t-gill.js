const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3'); try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {} await h.calm();
  await ev(() => { Dialogue.show = () => {}; G.explain = () => {}; window.__t = []; UI.toast = (m) => window.__t.push(m); G.world.time = 0.45; G.timeFrozen = true; G.stats.camp = Object.assign(G.stats.camp || {}, { rogueTamed: true }); G.trainerLevel = 20;
    const g = KIN.create(KIN.dex('earth').find(q => q.gill), 15); g.nick = 'Gill'; G.kin.unshift(g); const o = KIN.create(KIN.dex('earth').filter(q => !q.noWild && q.shape === 'quadruped')[0], 15); G.kin.push(o); });
  const sp = await ev(() => Veil.spot());
  await ev((s) => { const p = G.player; p.x = s.x + 0.5 + s.tz * 12; p.z = s.z + 0.5 - s.tx * 12; G.world.ensureAround(Math.floor(p.x / CH), Math.floor(p.z / CH), 2, 99); p.y = SEA + 0.4; }, sp);
  await page.waitForTimeout(2500);
  console.log('inWater', await ev(() => G.player.inWater), 'rideable gill', await ev(() => JSON.stringify(G.rideable() && G.rideable().label)));
  await ev(() => { G.toggleRide(); }); await page.waitForTimeout(1500);
  console.log('mounted', await ev(() => !!G.player.mount && G.player.mountMode), await ev(() => window.__t.slice(-1)[0]));
  console.log('quadruped rideable?', await ev(() => { const k = G.kin[G.kin.length - 1]; return G.canRide(k); }), 'veil', await ev(() => G.canRide(KIN.create(KIN.dex('earth').find(q => q.veil), 10))));
  for (const [yaw, f] of [[Math.PI / 2, 'gill1'], [Math.PI * 0.85, 'gill2']]) { await ev((y) => { G.orbit.yaw = G.player.yaw + y; G.orbit.pitch = -0.15; }, yaw); await page.waitForTimeout(2000); await page.screenshot({ path: '/home/claude/scratch/' + f + '.png' }); }
  console.log('heights', await ev(() => { const p = G.player; return JSON.stringify({ py: p.y.toFixed(2), base: G.mountBase(p).toFixed(2), sea: SEA }); }));
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
