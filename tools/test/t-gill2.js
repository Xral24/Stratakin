const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.page.setViewportSize({ width: 412, height: 800 }); await h.newGame('gill-1'); await h.calm(); try { await h.page.click('text=Skip', { timeout: 1500 }); } catch (e) {} await new Promise(r => setTimeout(r, 3000));
  const r = await h.ev(async () => { const p = G.player, w = G.world, c = Campaign.C(), W = (ms) => new Promise(r => setTimeout(r, ms)); const out = {};
    let spot = null; for (let r = 8; r < 400 && !spot; r += 6) for (let a = 0; a < 6.28; a += 0.3) { const x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r); const ci = w.colInfo(x, z); if (ci.h < 42) { spot = [x, z, ci.h]; break; } } out.spot = spot; if (!spot) return out;
    p.x = spot[0] + 0.5; p.z = spot[1] + 0.5; w.ensureAround(p.x, p.z, 5, 9999); await W(7000); p.y = 46; p.vy = 0; await W(2500); out.inWater = p.inWater; out.py = p.y;
    c.fishRide = 1; c.fishAt = { x: Math.round(p.x), z: Math.round(p.z) }; G.stats.tames = 5; await W(3500); out.taming = Taming.active; out.mount = p.mount ? { nick: p.mount.nick, shape: p.mount.sp.shape, mode: p.mountMode } : null;
    try { const m = KIN.model(p.mount.sp, p.mount.stage); out.model = { h: m.height, sc: m.scale, r: m.radius }; } catch (e) { out.modelErr = e.message; } return out; });
  console.log(JSON.stringify(r)); await h.page.screenshot({ path: '/home/claude/scratch/gill.png' }); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
