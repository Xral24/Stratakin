const { open } = require('./harness');
(async () => { const h = await open(); const { page, ev } = h; await h.newGame(process.env.SEED || 'look-3', -1);
  try { await page.click('text=Skip', { timeout: 2500 }); } catch (e) {}
  await ev(() => { G.explain = () => {}; G.repelUntil = performance.now() + 900000; window.__said = []; Dialogue.show = (a, l, cb) => { window.__said.push(a + ': ' + l[0].slice(0, 60) + ' (' + l.length + ')'); setTimeout(() => cb && cb(), 10); }; window.__t = []; UI.toast = (m) => window.__t.push(m.slice(0, 80)); });
  await page.waitForTimeout(2500);
  await ev(() => { const s = G.stats.first; Object.assign(s, { stage: 3, step: 2, hatched: true, form: 'w', temper: 3, rook: 4, rookIdx: 1, held: [0, 2], back: 2, bag: 2, link: 2 }); if (!G.kin.length) G.kin.push(KIN.create(KIN.dex('earth').find(q => KIN.nativeId(q) === 'k_wishlop'), 5)); G.player.add('snare', 3); const c = G.camp, p = G.player; p.x = c.x + 3; p.z = c.z; p.y = c.y + 2; });
  for (let i = 0; i < 20; i++) { await page.waitForTimeout(700); if (await ev(() => !!(G.stats.home && G.stats.home.built))) break; }
  console.log('home', await ev(() => JSON.stringify({ at: G.stats.home && G.stats.home.at, built: G.stats.home && G.stats.home.built, quest: Quests.current().id + ' ' + Quests.current().title, hint: Quests.hintText(), dCamp: G.stats.home && G.stats.home.at && Math.round(Math.hypot(G.stats.home.at.x - G.camp.x, G.stats.home.at.z - G.camp.z)), dKey: G.stats.home && G.stats.home.at && Math.round(Math.hypot(G.stats.home.at.x - G.village.x, G.stats.home.at.z - G.village.z)) })));
  await ev(() => { const a = G.stats.home.at, p = G.player; p.x = a.x + 1; p.z = a.z - 2; p.y = a.y + 1; }); await page.waitForTimeout(2500);
  console.log('npcs', await ev(() => Home._npcs().map(n => n.name).join(', ')));
  const T = (id) => ev((id) => { const n = Home._npcs().find(q => q.homeId === id); Home._talk(id, n); return window.__said.slice(-1)[0]; }, id);
  console.log('baker 1', await T('baker'));
  console.log('pip 1 (second deed)', await T('pip')); await page.waitForTimeout(2500);
  console.log('rust', await ev(() => JSON.stringify({ sq: !!Rust.squad, toast: window.__t.slice(-1)[0] })));
  await ev(() => { const sq = Rust.squad; if (sq && sq.men) for (const m of sq.men) if (m.onTalk) { m.onTalk(); break; } }); await page.waitForTimeout(1500);
  console.log('fight', await ev(() => !!Battle.active), await ev(() => window.__said.slice(-2).join(' || ')));
  for (let i = 0; i < 5; i++) { if (await ev(() => !!Battle.active)) { await ev(() => Battle._end('won')); } await page.waitForTimeout(2200); if (await ev(() => !!(G.stats.rust && G.stats.rust.wins + G.stats.rust.losses > 0))) break; await ev(() => { const sq = Rust.squad; if (sq && sq.men) for (const m of sq.men) if (m.onTalk) { m.onTalk(); break; } }); await page.waitForTimeout(1200); }
  console.log('rust after', await ev(() => JSON.stringify(G.stats.rust && { w: G.stats.rust.wins, l: G.stats.rust.losses })));
  await ev(() => G.player.add('wood', 3)); console.log('baker 2', await T('baker'));
  /* the well: dive to the ring */ const ring = await ev(() => { const r = Home._ring(); return r ? { x: r.x, y: r.y, z: r.z } : null; }); console.log('ring', JSON.stringify(ring));
  await ev((r) => { const p = G.player; p.x = r.x; p.z = r.z; p.y = r.y + 0.5; }, ring); await page.waitForTimeout(300); console.log('well', await ev((r) => [0,1,2,3,4,5,6].map(k => G.world.getBlock(Math.floor(r.x), Math.floor(r.y) + k, Math.floor(r.z))).join(',') + ' p.y=' + G.player.y.toFixed(1), ring)); console.log('grab', await ev(() => { const ok = Home.tap(G.player); return ok + ' ' + window.__t.slice(-1)[0] + ' under=' + G.player.underwater + ' breath=' + G.player.breath.toFixed(2); }));
  await ev(() => { const n = Home._npcs().find(q => q.homeId === 'pip'), p = G.player; p.x = n.x + 1; p.z = n.z; p.y = n.y + 1; Home.tap(p); }); await page.waitForTimeout(500); console.log('pip done', await ev(() => window.__said.slice(-1)[0]));
  console.log('state', await ev(() => JSON.stringify(G.stats.home.deeds) + ' done=' + Home.done()));
  await page.waitForTimeout(3000); console.log('maren', await ev(() => JSON.stringify({ said: window.__said.filter(x => x.startsWith('Maren')).slice(-1), left: Home.left(), quest: Quests.current().id + ' ' + Quests.current().title, hint: Quests.hintText() })));
  /* a second Kin, then Keychain */ await ev(() => G.box.push(KIN.create(KIN.starters('pens')[0], 4))); await page.waitForTimeout(1500); console.log('quest now', await ev(() => Quests.current().id + ' ' + Quests.current().title));
  await ev(() => { G.stats.villageFreed = true; const v = G.village, p = G.player; p.x = v.x + 6; p.z = v.z - 6; p.y = (v.y || p.y) + 2; }); await page.waitForTimeout(3500);
  console.log('cage', await ev(() => JSON.stringify(window.__said.slice(-2)) + ' ask=' + !!document.getElementById('cageask')));
  if (await ev(() => !!document.getElementById('cageask'))) { await page.click('#cageask button >> nth=2'); await page.waitForTimeout(800); console.log('chose', await ev(() => G.stats.rookCage + ' ' + JSON.stringify(window.__said.slice(-1)))); }
  console.log('ERRORS:', h.errors.slice(0, 4).join(' | ') || 'none'); await h.close(); })();
