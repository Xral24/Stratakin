const { open } = require('/home/claude/strata-test/harness');
(async () => { const seed = process.argv[2] || 'reach-1'; const h = await open(); await h.newGame(seed); await h.calm();
  const r = await h.ev(() => { const W = WORLD_W, wd = (a) => ((a % W) + W + W / 2) % W - W / 2, sp = G.world.spawn; const main = Quests.arcList('main'); const out = []; let prev = { x: sp.x, z: sp.z };
    for (const q of main) { let t = null; try { Quests.skipTo({ main: q.id }); t = Quests.target ? Quests.target() : null; } catch (e) { t = { err: e.message }; } if (t && t.x != null) { const leg = Math.round(Math.hypot(wd(t.x - prev.x), wd(t.z - prev.z))), fromStart = Math.round(Math.hypot(wd(t.x - sp.x), wd(t.z - sp.z))); out.push(q.id + ':' + leg + ' (' + fromStart + ')' + (t.note ? ' ' + String(t.note).slice(0, 18) : '')); prev = t; } else out.push(q.id + ':-'); }
    return out; });
  console.log(seed); console.log(r.join('\n')); console.log(JSON.stringify(h.errors.slice(0, 2))); await h.close(); })();
