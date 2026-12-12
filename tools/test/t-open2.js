const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1);
  const adv = async (tag) => { const said = []; for (let i = 0; i < 16; i++) { const a = await ev(() => Dialogue.active() && document.getElementById('dialogue').textContent.slice(0, 60)); if (!a) break; said.push(a); await page.click('#dialogue'); await page.waitForTimeout(260); } if (tag) console.log(tag, said.length, 'lines:', said[0] || ''); return said; };
  try { await page.click('text=Skip', { timeout: 1500 }); } catch (e) {}
  await ev(() => { G.explain = (t) => { (window.__ex = window.__ex || []).push(t); }; const pa = G.player.add.bind(G.player); G.player.add = (k, n) => { if (k === 'snare') (window.__sn = window.__sn || []).push(new Error().stack.split('\n').slice(2, 4).join(' < ').slice(0, 200)); return pa(k, n); }; R.render = () => {}; G.repelUntil = performance.now() + 600000; });
  await page.waitForTimeout(3500); await adv('wake');
  console.log('v', await ev(() => JSON.stringify(G.stats.first)), 'quest:', await ev(() => Quests.current().desc.slice(0, 70) + ' | ' + Quests.hintText()));
  const M = process.env.MODE || 'tap';
  console.log('bank', await ev(() => JSON.stringify({ step: G.stats.first.step, dFire: +Math.hypot(G.player.x - G.camp.x, G.player.z - G.camp.z).toFixed(1), dMaren: +Math.hypot(G.player.x - First.maren.x, G.player.z - First.maren.z).toFixed(1), hint: Quests.hintText() })));
  await page.waitForTimeout(4500); await ev(() => { const c = G.camp, p = G.player; p.x = c.x + 2.2; p.z = c.z - 1.2; p.y = c.y + 1; }); await page.waitForTimeout(3500); await adv('fire'); console.log('watching', await ev(() => JSON.stringify({ step: G.stats.first.step, bread: G.player.count('bread'), hint: Quests.hintText() })));
  await page.waitForTimeout(8500); console.log('maren away', await ev(() => +Math.hypot(First.maren.x - G.camp.x, First.maren.z - G.camp.z).toFixed(1))); console.log('hatched', await ev(() => JSON.stringify({ f: G.stats.first, bread: G.player.count('bread'), ents: First.entities().length, hint: Quests.hintText(), title: Quests.current().title })));
  if (M === 'tap') { await ev(() => { const e = First.entities().find(e => e.kin), p = G.player; p.x = e.x + 1.5; p.z = e.z; p.yaw = Math.atan2(-(e.x - p.x), -(e.z - p.z)); First.tap(p); }); }
  else if (M === 'still') { await ev(() => { const e = First.entities().find(e => e.kin), p = G.player; p.x = e.x + 4; p.z = e.z; p.vx = p.vz = 0; }); await page.waitForTimeout(9000); }
  else { await ev(() => { const e = First.entities().find(e => e.kin), p = G.player; p.x = e.x + 12; p.z = e.z; p.y += 3; }); await page.waitForTimeout(7000); }
  console.log('took', M, await ev(() => JSON.stringify({ stage: G.stats.first.stage, t: G.stats.first.temper, kin: G.kin.map(k => KIN.name(k) + ' t' + k.temper), bread: G.player.count('bread') })));
  await page.waitForTimeout(4200); await adv('maren back'); await page.waitForTimeout(3200); await adv('rook hello'); await page.waitForTimeout(500); await adv('maren go on');
  await page.waitForTimeout(1500); await adv('challenge'); await page.waitForTimeout(1200);
  console.log('fight', await ev(() => JSON.stringify({ active: !!Battle.active, rival: !!(Battle.wildEntity && Battle.wildEntity.firstRival), lv: Battle.wildEntity && Battle.wildEntity.kin.level, t: Battle.wildEntity && Battle.wildEntity.kin.temper })));
  await ev((r) => { Battle._end(r); }, process.env.LOSE ? 'lost' : 'won'); await page.waitForTimeout(2500); await adv('rook after');
  console.log('after rival', await ev(() => JSON.stringify({ f: G.stats.first, hp: G.kin[0].hp, max: KIN.stats(G.kin[0]).hp, active: !!Battle.active })));
  await page.waitForTimeout(6500); await adv('maren sendoff');
  console.log('bag', await ev(() => JSON.stringify({ f: G.stats.first, snare: G.player.count('snare'), quest: Quests.current().id, desc: Quests.current().desc.slice(0, 60), hint: Quests.hintText(), tgt: Quests.target(), dCamp: Math.round(Math.hypot(G.stats.first.bagAt.x - G.camp.x, G.stats.first.bagAt.z - G.camp.z)) })));
  await ev(() => { const b = G.stats.first.bagAt, p = G.player; p.x = b.x + 2; p.z = b.z; p.y = G.camp.y + 3; }); await page.waitForTimeout(2500);
  console.log('guard', await ev(() => { const g = Wild.list.find(e => e.firstGuard); return g ? KIN.name(g.kin) + ' L' + g.kin.level + ' d' + Math.hypot(g.x - G.stats.first.bagAt.x, g.z - G.stats.first.bagAt.z).toFixed(1) : 'none'; }));
  await ev(() => First.tap(G.player)); await page.waitForTimeout(1800);
  console.log('guard fight', await ev(() => !!Battle.active && !!Battle.wildEntity.firstGuard));
  await ev(() => Battle._end('won')); await page.waitForTimeout(2600);
  console.log('link', await ev(() => JSON.stringify({ bag: G.stats.first.bag, snare: G.player.count('snare'), dazed: (Wild.list.find(e => e.firstDazed) || {}).dazed, stealth: !!(G.stealthTarget && G.stealthTarget()), hint: Quests.hintText(), bagEnt: First.entities().length })));
  /* Keychain's gate */ const g1 = await ev(() => { const v = G.village; return First.gate({ isBoss: true, x: v.x, z: v.z }); }); await page.waitForTimeout(400); await adv('keychain');
  const g2 = await ev(() => { G.box.push(KIN.create(G.kin[0].sp, 3)); const v = G.village; return First.gate({ isBoss: true, x: v.x, z: v.z }); }); console.log('gate one/two', g1, g2);
  /* the third comes to you */ await ev(() => { G.stats.villageFreed = true; G.villageState[G.village.id] = Object.assign(G.villageState[G.village.id] || {}, { freed: true }); const v = G.village, p = G.player; p.x = v.x + 5; p.z = v.z + 8; p.y = (v.y || p.y) + 2; }); await page.waitForTimeout(3000);
  console.log('square', await ev(() => { const es = First.entities().filter(e => e.pal); const p = G.player; if (es[0]) { p.x = es[0].x + 1.2; p.z = es[0].z; p.yaw = Math.atan2(-(es[0].x - p.x), -(es[0].z - p.z)); } const ok = First.tap(p); return JSON.stringify({ pals: es.length, ok, joined: G.stats.first.joined, kin: G.kin.length, box: G.box.length }); }));
  console.log('snare adds', await ev(() => JSON.stringify(window.__sn)), await ev(() => JSON.stringify(window.__ex)));
  console.log('ERRORS:', h.errors.slice(0, 4).join(' | ') || 'none'); await h.close(); })();
