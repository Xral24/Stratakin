const { open } = require('./harness');
(async () => { const h = await open(); const { ev, page } = h; await h.newGame('gal-1'); await h.calm();
  const out = await ev(async () => { const res = {}; const p = G.player, W = G.world;
    const e = Wild.list.filter(e => e.kin && !e.high)[0]; const top = (x, z) => { let y = 110; while (y > 0 && !isSolid(W.getBlock(Math.floor(x), y, Math.floor(z)))) y--; return y; };
    const trial = async (name, setup) => { setup(); try { Battle.start(e, false); } catch (er) { res[name] = 'start err ' + er.message; return; } await new Promise(r => setTimeout(r, 300)); setup(); /* end the fight standing wherever setup put you */
      try { Battle._end('fled'); } catch (er) { res[name] = 'end err ' + er.message; return; }
      const X = Math.floor(p.x), Y = Math.floor(p.y), Z = Math.floor(p.z); res[name] = { at: [X, Y, Z], under: W.getBlock(X, Y - 1, Z), feet: W.getBlock(X, Y, Z), ground: top(p.x, p.z) }; };
    // 1: on a leaf block in the air
    await trial('onLeaves', () => { const x = Math.floor(p.x) + 3, z = Math.floor(p.z); const g = top(x, z); W.setBlock(x, g + 5, z, B.LEAVES); p.x = x + 0.5; p.z = z + 0.5; p.y = g + 6; p.vy = 0; });
    // 2: floating in air
    await trial('midAir', () => { const g = top(p.x, p.z); p.y = g + 9; p.vy = 0; });
    // 3: on lava edge
    await trial('nextToLava', () => { const x = Math.floor(p.x), z = Math.floor(p.z), g = top(x, z); W.setBlock(x + 1, g, z, B.LAVA); p.x = x + 0.5; p.z = z + 0.5; p.y = g + 1; });
    return res; });
  console.log(JSON.stringify(out)); console.log('errors', JSON.stringify(h.errors)); await h.close(); })().catch(e => { console.log('ERR', e.message); process.exit(1); });
