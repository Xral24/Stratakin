const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1);
  try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {}
  await ev(() => { G.explain = () => {}; window.__said = []; Dialogue.show = (a, l, cb) => { window.__said.push(a + ': ' + l[0].slice(0, 70) + ' (' + l.length + ')'); setTimeout(() => cb && cb(), 10); }; window.__t = []; UI.toast = (m) => window.__t.push(m.slice(0, 90)); });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); try { await page.click('text=Skip', { timeout: 300 }); } catch (e) {} if (await ev(() => !!(G.stats && G.stats.first))) break; }
  await ev(() => { const s = G.stats.first; Object.assign(s, { stage: 3, step: 2, hatched: true, form: 'w', temper: 3, rook: 4, rookIdx: 1, held: [0, 2], back: 2, bag: 2, link: 2 }); if (!G.kin.length) G.kin.push(KIN.create(KIN.dex('earth').find(q => KIN.nativeId(q) === 'k_wishlop'), 12)); const c = G.camp, p = G.player; p.x = c.x + 3; p.z = c.z; p.y = c.y + 2; });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.home && G.stats.home.built))) break; }
  await ev(() => { G.stats.rust = { wins: 1, losses: 0, next: 1e9, taken: null, market: [] }; Yard.site(); const a = G.stats.yard.at, p = G.player; p.x = a.x - Math.sin(a.a) * 40; p.z = a.z - Math.cos(a.a) * 40; G.world.ensureAround(Math.floor(p.x / CH), Math.floor(p.z / CH), 2, 99); p.y = G.world.groundY(Math.floor(p.x), Math.floor(p.z)) + 1.5; });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.yard && G.stats.yard.built === 2 && Yard.men.length))) break; }
  const go = (lx, lz) => ev(([lx, lz]) => { const a = G.stats.yard.at, ca = Math.cos(a.a), sa = Math.sin(a.a), p = G.player; p.x = a.x + lx * ca + lz * sa; p.z = a.z - lx * sa + lz * ca; p.y = a.y + 0.2; p.vx = p.vz = 0; }, [lx, lz]);
  console.log('built', await ev(() => JSON.stringify({ built: G.stats.yard.built, men: Yard.men.length, grist: !!Yard.grist })));
  /* overview from high above the front */ await go(0, -34); await ev(() => { const a = G.stats.yard.at, p = G.player; p.yaw = a.a + Math.PI; G.orbit.yaw = p.yaw; G.orbit.pitch = -0.95; G.orbit.dist = 30; G.world.time = 0.45; G.timeFrozen = true; G.repelUntil = performance.now() + 60000; }); await page.waitForTimeout(3500); await page.screenshot({ path: '/home/claude/scratch/yardA.png' });
  await ev(() => { G.repelUntil = 0; G.orbit.dist = 6; G.orbit.pitch = -0.3; });
  /* in plainly */ await go(0, -12); await page.waitForTimeout(2500); console.log('plain', await ev(() => G.stats.yard.tries), await ev(() => window.__said.slice(-1)[0]));
  /* sneak behind Grist into the pen without Veilwisp */ await page.waitForTimeout(3500); await go(-11, 18.5); await page.waitForTimeout(2000); console.log('behind grist', await ev(() => G.stats.yard.tries));
  /* hidden all the way to the strongroom, then the twenty seconds run out in there */ await page.waitForTimeout(3500); await go(-16, 9); await ev(() => { G.veilHide = 0; }); await page.waitForTimeout(3000);
  console.log('in strongroom unhidden: tries', await ev(() => G.stats.yard.tries), 'alarm', await ev(() => G.stats.yard.alarm));
  await ev(() => Yard.tap(G.player)); console.log('keys', await ev(() => G.stats.yard.keys), await ev(() => window.__t.slice(-1)[0]));
  /* out of the pen into the back court: seen, alarm, fights */ await go(-4, 12); await page.waitForTimeout(2500); console.log('alarm', await ev(() => G.stats.yard.alarm), await ev(() => window.__said.slice(-2).join(' / ')));
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(2500); const st = await ev(() => ({ b: Battle.active, a: G.stats.yard.alarm, down: (G.stats.yard.down || []).join(',') })); console.log('fight', JSON.stringify(st)); if (st.b) await ev(() => Battle._end('won')); if (st.a === 2) break; }
  await go(-13, -11); await page.waitForTimeout(500); await ev(() => Yard.tap(G.player)); await page.waitForTimeout(2000);
  console.log('done', await ev(() => JSON.stringify({ done: G.stats.yard.done, said: window.__said.slice(-1)[0], toast: window.__t.slice(-1)[0] })));
  console.log('ERRORS:', h.errors.slice(0, 3).join(' | ') || 'none'); await h.close(); })();
