const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1);
  try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {}
  await ev(() => { G.explain = () => {}; window.__said = []; Dialogue.show = (a, l, cb) => { window.__said.push(a + ': ' + l[0].slice(0, 70) + ' (' + l.length + ')'); setTimeout(() => cb && cb(), 10); }; window.__t = []; UI.toast = (m) => window.__t.push(m.slice(0, 80)); });
  await page.waitForTimeout(2500);
  await ev(() => { const s = G.stats.first; Object.assign(s, { stage: 3, step: 2, hatched: true, form: 'w', temper: 3, rook: 4, rookIdx: 1, held: [0, 2], back: 2, bag: 2, link: 2 }); if (!G.kin.length) G.kin.push(KIN.create(KIN.dex('earth').find(q => KIN.nativeId(q) === 'k_wishlop'), 5)); const c = G.camp, p = G.player; p.x = c.x + 3; p.z = c.z; p.y = c.y + 2; });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.home && G.stats.home.built))) break; }
  await ev(() => { G.stats.rust = { wins: 1, losses: 0, next: 1e9, taken: null, market: [] }; });
  /* Tobin tells you */ await ev(() => Home._talk('tobin', Home._npcs().find(n => n.homeId === 'tobin'))); console.log('tobin', await ev(() => window.__said.slice(-1)[0]));
  const at = await ev(() => Yard.site()); console.log('yard at', JSON.stringify(at), 'from home', await ev((a) => Math.round(Math.hypot(a.x - G.stats.home.at.x, a.z - G.stats.home.at.z)), at));
  await ev((a) => { const p = G.player; p.x = a.x - Math.sin(a.a) * 40; p.z = a.z - Math.cos(a.a) * 40; p.y = 120; G.world.ensureAround(Math.floor(p.x / CH), Math.floor(p.z / CH), 2, 99); p.y = G.world.groundY(Math.floor(p.x), Math.floor(p.z)) + 1.5; }, at);
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.yard && G.stats.yard.built && Yard.men.length))) break; }
  console.log('built', await ev(() => JSON.stringify({ built: G.stats.yard.built, y: G.stats.yard.at.y, men: Yard.men.length, grist: !!Yard.grist })));
  /* a picture from outside the gate, looking in */
  await ev(() => { const a = G.stats.yard.at, p = G.player, fx = Math.sin(a.a), fz = Math.cos(a.a); p.x = a.x - fx * 30; p.z = a.z - fz * 30; p.y = G.world.groundY(Math.floor(p.x), Math.floor(p.z)) + 1.2; p.yaw = Math.atan2(fx, fz) + Math.PI; G.orbit.yaw = p.yaw; G.orbit.pitch = -0.5; G.orbit.dist = 14; G.world.time = 0.5; G.timeFrozen = true; });
  await page.waitForTimeout(3500); await page.screenshot({ path: '/home/claude/scratch/yard1.png' });
  await ev(() => { G.world.time = 0.0; }); await page.waitForTimeout(2500); await page.screenshot({ path: '/home/claude/scratch/yard2.png' });
  /* walk in the front gate plainly: caught */
  await ev(() => { const a = G.stats.yard.at, p = G.player, fx = Math.sin(a.a), fz = Math.cos(a.a); p.x = a.x - fx * 6; p.z = a.z - fz * 6; p.y = a.y + 1.2; }); await page.waitForTimeout(2000);
  console.log('try1', await ev(() => G.stats.yard.tries), await ev(() => window.__said.slice(-1)[0]), 'thrown to', await ev(() => { const a = G.stats.yard.at; return Math.round(Math.hypot(G.player.x - a.x, G.player.z - a.z)); }));
  /* tap the keys without being hidden: caught */
  await page.waitForTimeout(3500); console.log('tap ret', await ev(() => { const a = G.stats.yard.at, p = G.player, fx = Math.sin(a.a), fz = Math.cos(a.a); p.x = a.x + fx * 1.2; p.z = a.z + fz * 1.2; p.y = a.y + 1.2; return Yard.tap(p); })); await page.waitForTimeout(1500);
  console.log('try2', await ev(() => JSON.stringify({ t: G.stats.yard.tries, keys: G.stats.yard.keys, d: (() => { const a = G.stats.yard.at, fx = Math.sin(a.a), fz = Math.cos(a.a); return Math.hypot(G.player.x - a.x - fx * 2, G.player.z - a.z - fz * 2).toFixed(2); })() })), await ev(() => window.__said.slice(-1)[0]));
  /* now with Veilwisp: hidden, walk past everyone, take the keys, open the lock */
  await page.waitForTimeout(3500);
  await ev(() => { const k = KIN.create(KIN.dex('earth').find(q => q.veil), 20); Veil.vanish(k); const a = G.stats.yard.at, p = G.player, fx = Math.sin(a.a), fz = Math.cos(a.a); p.x = a.x + fx * 1.2; p.z = a.z + fz * 1.2; p.y = a.y + 1.2; }); await page.waitForTimeout(1500);
  console.log('hidden near grist: tries', await ev(() => G.stats.yard.tries));
  await ev(() => Yard.tap(G.player)); console.log('keys', await ev(() => G.stats.yard.keys), await ev(() => window.__t.slice(-1)[0]));
  await ev(() => { const a = G.stats.yard.at, p = G.player, fx = Math.sin(a.a), fz = Math.cos(a.a); p.x = a.x + fx * 13.6; p.z = a.z + fz * 13.6; p.y = a.y + 1.2; }); await page.waitForTimeout(800);
  await ev(() => Yard.tap(G.player)); await page.waitForTimeout(2500);
  console.log('done', await ev(() => JSON.stringify({ done: G.stats.yard.done, men: Yard.men.length, shards: G.shards, said: window.__said.slice(-1)[0], toast: window.__t.slice(-1)[0], gate: (() => { const a = G.stats.yard.at, fx = Math.sin(a.a), fz = Math.cos(a.a); return G.world.getBlock(Math.round(a.x + fx * 16), a.y + 1, Math.round(a.z + fz * 16)); })() })));
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
