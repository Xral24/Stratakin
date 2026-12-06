// node t-kinview.js <FirstName> [yawOffset] [stage|0] : stands the stages of a line side by side on flat ground and photographs them.
// Writes /home/claude/scratch/kv_<Name>.png (all stages) or kv_<Name>_<stage>.png (one). yawOffset turns the Kin away from facing the camera (0.5 is a three-quarter view).
// Rewritten 6 Dec after the workspace was replaced; kept in the repo under tools/test so it is never lost again. TOP=1 looks down on the stage from above.
const { open } = require('./harness');
(async () => { const NAME = process.argv[2], YAW = +(process.argv[3] || 0.5), ONLY = +(process.argv[4] || 0); const h = await open(); const { page, ev } = h;
  await page.setViewportSize({ width: 900, height: 620 }); await h.newGame('view-1'); await h.calm();
  const r = await ev(([NAME, YAW, ONLY, TOP]) => { const sp = ['earth', 'moon', 'halo'].flatMap(b => KIN.dex(b)).find(s => s.names[0] === NAME); if (!sp) return 'no species ' + NAME; const p = G.player, w = G.world, T = 0.42;
    G.repelUntil = performance.now() + 9e7; G.stats.buddyOff = true; G.explain = () => {}; p.frozen = true; G.thirdPerson = true; G.hideMe = true; G.stats.lightReturned = true; w.time = T; window.__noon = setInterval(() => { w.time = T; }, 200); /* late morning, held there */
    for (const id of ['hud', 'controls', 'hotbar', 'toasts', 'quest']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const n = KIN.maxStage(sp), ms = []; for (let st = 1; st <= n; st++) if (!ONLY || ONLY === st) ms.push([st, KIN.model(sp, st)]);
    const H = ms.map(([, m]) => +(((m.height || m.radius * 2) + (m.hover || 0))).toFixed(2)), gaps = ms.map(([, m]) => Math.max(0.9, m.radius * 2 + 0.5)), total = gaps.reduce((a, b) => a + b, 0), mh = Math.max(...H);
    /* the camera stands a little to one side of the sun, so the Kin are lit from the front with some shading to model them; photographed against the light every pale Kin goes purple */
    const ang = T * Math.PI * 2, sx = Math.sin(ang) * 0.75, sy = -Math.cos(ang), sz = 0.42, az = Math.atan2(sx, sz) + 0.5, vx = -Math.sin(az), vz = -Math.cos(az), rx = vz, rz = -vx;
    const dist = Math.max(mh * 1.9 + 0.6, total * 1.3, 2.0), half = Math.ceil(total / 2) + 2, gY = (x, z) => w.groundY(Math.floor(x), Math.floor(z)) + 1;
    const lit = (x, y, z) => { for (let hh = 2; y + hh < WH; hh += 1) { const qx = Math.floor(x + sx / sy * hh), qz = Math.floor(z + sz / sy * hh), qy = Math.floor(y + hh); if (gY(qx, qz) > y + hh) return false; if (qy >= SKY_SPLIT - 2) { const b = w.getBlock(qx, qy, qz); if (b && isSolid(b)) return false; } } return true; }; /* walk up the sun's ray: anything solid on it means shadow. The islands of the sky layer (above SKY_SPLIT) do not show in groundY but do cast a shadow: one hangs over the start village in this seed and darkened every photograph until this looked for it */
    let best = null; for (let r = 6; r < 150 && !best; r += 4) for (let a = 0; a < 16 && !best; a++) { const cx = Math.floor(p.x + Math.cos(a * 0.393) * r), cz = Math.floor(p.z + Math.sin(a * 0.393) * r), y0 = gY(cx, cz); let ok = y0 > (w.seaLevel || 0) + 1;
      if (ok && w.getBlock(cx, y0 - 1, cz) === B.SNOW) ok = false; /* pale Kin vanish against snow */ for (let a2 = -half; a2 <= half && ok; a2++) for (let b2 = -3; b2 <= 3 && ok; b2++) if (gY(cx + 0.5 + rx * a2 + vx * b2, cz + 0.5 + rz * a2 + vz * b2) !== y0) ok = false; /* a flat strip to stand them on, lying across the camera's view */
      for (let u = 0.15; u <= 1.0 && ok; u += 0.1) if (gY(cx + 0.5 - vx * dist * u, cz + 0.5 - vz * dist * u) > y0 + 1) ok = false; /* nothing between them and the camera */
      for (let u = 1; u <= 14 && ok; u += 1.5) if (gY(cx + 0.5 + vx * u, cz + 0.5 + vz * u) > y0 + 3) ok = false; /* nothing tall close behind them */
      if (ok) for (const a2 of [-half, -half / 2, 0, half / 2, half]) if (!lit(cx + 0.5 + rx * a2, y0, cz + 0.5 + rz * a2)) { ok = false; break; }
      if (ok) best = { cx, cz, y: y0 }; }
    if (!best) best = { cx: Math.floor(p.x) + 6, cz: Math.floor(p.z), y: gY(p.x + 6, p.z), fallback: true };
    const ox = best.cx + 0.5, oz = best.cz + 0.5, ex = ox - vx * dist, ez = oz - vz * dist, ey = best.y + mh * 0.62 + 0.25, camYaw = Math.atan2(-(ox - ex), -(oz - ez)), camPitch = Math.atan2(best.y + mh * 0.48 - ey, dist); /* fov 0.6 rad is the height of the frame: far enough back that the tallest fits with room over its head */
    const face = Math.atan2(ex - ox, ez - oz) + YAW; let off = -total / 2; const out = [];
    ms.forEach(([st, m], k) => { off += gaps[k] / 2; const x = ox + rx * off, z = oz + rz * off; out.push({ x, z, y: best.y, yaw: face, yaw0: face, model: m, mesh: R.entityMesh(KIN.meshKey(sp, st), (mb) => KIN.buildMesh(mb, m)), scale: 1, hover: m.hover || 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: x, lz: z, ly: 0, lt: performance.now(), vy: 0, seed: k + 1, air: 0 } }); off += gaps[k] / 2; });
    G.showcase = out; G.showcaseWorld = G.worldId; G.showcaseT0 = performance.now() + 1e9; /* in the game a showcase starts turning after four seconds; held still here so the yaw asked for is the yaw photographed */
    G.cutCam = TOP ? { x: ex, y: best.y + 34, z: ez, yaw: camYaw, pitch: -1.2, fov: 1.0 } : { x: ex, y: ey, z: ez, yaw: camYaw, pitch: camPitch, fov: 0.6 }; p.x = ex; p.z = ez; p.y = ey; p.vy = 0; /* at once: a showcase is put away the moment the player is more than 60 from it */ w.ensureAround(Math.floor(ex / CH), Math.floor(ez / CH), 4, 9999); if (G.meshPass) G.meshPass(999); window.__hold = setInterval(() => { p.x = ex; p.z = ez; p.y = ey; p.vy = 0; p.hp = 9999; }, 50);
    return { names: sp.names.slice(0, n), H, total: +total.toFixed(2), at: [best.cx, best.y, best.cz], fallback: !!best.fallback }; }, [NAME, YAW, ONLY, !!process.env.TOP]);
  console.log(JSON.stringify(r)); if (typeof r === 'string') { await h.close(); return; }
  await page.waitForTimeout(+(process.env.WAIT || 26000)); await ev(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; });
  const out = `/home/claude/scratch/kv_${NAME}${ONLY ? '_' + ONLY : ''}.png`; await page.screenshot({ path: out, timeout: 150000 });
  console.log('errors', JSON.stringify(h.errors.slice(0, 3).map(e => e.slice(0, 300)))); await h.close(); })().catch(e => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
