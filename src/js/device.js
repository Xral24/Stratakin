'use strict';
/* The Kin-Link: the device you catch with, and look at your cartridges on. To catch, it has to find the Kin (keep the reticle on it), tune to it
   (match its signal) and draw it in (pull, and ease off when it surges). Then it ejects a cartridge with the Kin on it.
   Everything is drawn on one canvas over the game. */
const Device = (() => {
  let root, cv, c, W = 0, H = 0, dpr = 1, raf = 0, S = null;
  const ptr = { down: false, x: 0, y: 0, dx: 0 };
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const auto = () => typeof window !== 'undefined' && window.__deviceAuto;
  function mount() {
    if (root) return; root = document.createElement('div'); root.id = 'device'; cv = document.createElement('canvas'); root.appendChild(cv); document.body.appendChild(root); c = cv.getContext('2d');
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const [x, y] = pos(e); ptr.down = true; ptr.dx = 0; ptr.x = x; ptr.y = y; if (S && S.tap) S.tap(x, y); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener('pointermove', (e) => { const [x, y] = pos(e); if (ptr.down) ptr.dx += x - ptr.x; ptr.x = x; ptr.y = y; });
    /* the thumb is up the instant any of these says so: a finger lifted off the canvas, a cancelled touch, a lost capture or the page losing focus used to leave it 'down', and the game went on pulling after you had let go */
    const up = () => { ptr.down = false; }; for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) cv.addEventListener(ev, up); for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, up); document.addEventListener('visibilitychange', up);
    window.addEventListener('deviceorientation', (e) => { if (S && e.gamma != null) S.tiltIn = U.clamp(0.5 + e.gamma / 50, 0, 1); });
    window.addEventListener('resize', size);
  }
  function size() { if (!root) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = root.clientWidth || window.innerWidth; H = root.clientHeight || window.innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  function show() { mount(); root.classList.add('on'); size(); cancelAnimationFrame(raf); let last = performance.now(); const loop = (now) => { if (!S) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; c.setTransform(dpr, 0, 0, dpr, 0, 0); try { S.frame(dt, now); } catch (err) { console.error(err); const d = S.done; hide(); if (d) d({ ok: false, error: true }); return; } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
  function hide() { S = null; cancelAnimationFrame(raf); if (root) root.classList.remove('on'); }
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const text = (t, x, y, font, col, align = 'center', glow) => { c.font = font; c.textAlign = align; c.textBaseline = 'middle'; if (glow) { c.save(); c.shadowColor = glow; c.shadowBlur = 12; c.fillStyle = col; c.fillText(t, x, y); c.restore(); } else { c.fillStyle = col; c.fillText(t, x, y); } };

  /* the body of the device: a slot along the top, a big screen, a row of stage lights, and the control under the thumb. Returns where the screen and the control are */
  function body(now, lights, stage, slotGlow) {
    c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(4,7,10,0.94)'; c.fillRect(0, 0, W, H);
    const bw = Math.min(W - 16, 520), bx = (W - bw) / 2, by = Math.max(8, H * 0.02), bh = H - by * 2;
    rr(bx, by, bw, bh, 34); const g = c.createLinearGradient(bx, by, bx + bw, by + bh); g.addColorStop(0, '#39424d'); g.addColorStop(0.5, '#1d232b'); g.addColorStop(1, '#2b333d'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#5d6b7a'; c.stroke(); c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,0.6)'; rr(bx + 5, by + 5, bw - 10, bh - 10, 30); c.stroke();
    // the slot
    const sw = bw * 0.62, sx = bx + (bw - sw) / 2; rr(sx, by + 12, sw, 14, 5); c.fillStyle = '#05070a'; c.fill(); if (slotGlow) { c.save(); c.shadowColor = slotGlow; c.shadowBlur = 18; c.strokeStyle = slotGlow; c.lineWidth = 2; rr(sx, by + 12, sw, 14, 5); c.stroke(); c.restore(); }
    text('KIN-LINK', bx + 26, by + 44, `700 13px ${MONO}`, '#8fa3b5', 'left'); text('MK II', bx + bw - 26, by + 44, `700 13px ${MONO}`, '#5f7386', 'right');
    const scr = { x: bx + 18, y: by + 60, w: bw - 36, h: Math.min(bh * 0.56, (bw - 36) * 1.05) };
    rr(scr.x - 8, scr.y - 8, scr.w + 16, scr.h + 16, 16); c.fillStyle = '#05070a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#000'; c.stroke();
    const ly = scr.y + scr.h + 30, names = ['LOCK', 'TUNE', 'PULL'];
    names.forEach((n, i) => { const lx = bx + bw * (0.2 + i * 0.3), st = lights[i]; const col = st === 'done' ? '#5dff9a' : st === 'on' ? '#ffd35a' : st === 'skip' ? '#2a323b' : st === 'fail' ? '#ff5a5a' : '#3b4651'; c.beginPath(); c.arc(lx - 34, ly, 7, 0, 6.3); c.fillStyle = col; if (st === 'on' || st === 'done' || st === 'fail') { c.save(); c.shadowColor = col; c.shadowBlur = 12; c.fill(); c.restore(); } else c.fill(); text(n, lx - 20, ly, `700 14px ${MONO}`, st === 'skip' ? '#3b4651' : '#b8c6d4', 'left'); });
    const ctl = { x: bx + 18, y: ly + 26, w: bw - 36, h: by + bh - (ly + 26) - 18 };
    return { scr, ctl, bx, by, bw, bh };
  }
  function viewfinder(scr, col, now) { c.save(); rr(scr.x, scr.y, scr.w, scr.h, 10); c.clip(); const g = c.createRadialGradient(scr.x + scr.w / 2, scr.y + scr.h / 2, 20, scr.x + scr.w / 2, scr.y + scr.h / 2, scr.w); g.addColorStop(0, '#12303a'); g.addColorStop(1, '#040a0e'); c.fillStyle = g; c.fillRect(scr.x, scr.y, scr.w, scr.h);
    c.strokeStyle = 'rgba(120,220,255,0.10)'; c.lineWidth = 1; const step = scr.w / 10, off = (now / 60) % step; for (let x = scr.x - step + off; x < scr.x + scr.w; x += step) { c.beginPath(); c.moveTo(x, scr.y); c.lineTo(x, scr.y + scr.h); c.stroke(); } for (let y = scr.y; y < scr.y + scr.h; y += step) { c.beginPath(); c.moveTo(scr.x, y); c.lineTo(scr.x + scr.w, y); c.stroke(); } }
  function endScreen(scr) { c.fillStyle = 'rgba(0,0,0,0.14)'; for (let y = scr.y; y < scr.y + scr.h; y += 3) c.fillRect(scr.x, y, scr.w, 1); c.restore(); }
  function bar(x, y, w, h, v, col, label) { rr(x, y, w, h, h / 2); c.fillStyle = '#0a0e13'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1.5; c.stroke(); if (v > 0.01) { rr(x + 2, y + 2, Math.max(h - 4, (w - 4) * U.clamp(v, 0, 1)), h - 4, (h - 4) / 2); c.save(); c.shadowColor = col; c.shadowBlur = 10; c.fillStyle = col; c.fill(); c.restore(); } if (label) text(label, x + w / 2, y + h / 2 + 0.5, `700 ${Math.max(10, h * 0.55)}px ${MONO}`, '#fff'); }

  /* ---- catching. cfg: { kin, rar, hpFrac, agi, lull, chance }. Resolves { ok, quality, failed } once the three stages are over; the fight then says whether it held and calls result() ---- */
  function capture(cfg) {
    return new Promise((done) => {
      const k = cfg.kin, rar = cfg.rar || 0, d = U.clamp(([0.02, 0.1, 0.2, 0.32, 0.42][rar] || 0) + (cfg.hpFrac || 0) * 0.1 - (cfg.lull > 1 ? 0.08 : 0) + U.clamp(((cfg.agi || 60) - 60) / 800, 0, 0.05), 0.02, 0.56); /* he found a fresh common too hard: that speed is now a legendary's, and a common drifts */
      const el = k.sp.elem.map((w, i) => ({ e: KIN.E[i], w })).sort((a, b) => b.w - a.w)[0].e, col = Cards.ELEM_COL[el] || '#7fd6f0';
      const stages = rar >= 2 ? ['lock', 'tune', 'pull'] : ['lock', 'pull'];
      let pic = null; try { pic = Cards.kinCanvas(k, 150); } catch (_) {}
      const st = { i: 0, t: 0, fill: 0, scores: [], msgT: 0, tx: 0.5, ty: 0.45, rx: 0.5, ry: 0.7, ph: Math.random() * 9, ft: 0.3 + Math.random() * 0.4, fp: 0.5, jump: 2, prog: 0, tens: 0, maxTens: 0, surge: 1.4, sT: 1.8, /* a moment to get the feel of pulling before the first surge */ mode: 'calm', intro: 1.1, over: null, parts: [] };
      const lightsOf = () => ['lock', 'tune', 'pull'].map(n => { const ix = stages.indexOf(n); return ix < 0 ? 'skip' : st.over === 'fail' && ix === st.i ? 'fail' : ix < st.i || st.over === 'ok' ? 'done' : ix === st.i ? 'on' : 'off'; });
      const next = (score) => { st.scores.push(U.clamp(score, 0, 1)); st.i++; st.t = 0; st.fill = 0; st.intro = 0.9; if (typeof G !== 'undefined' && G.sfx) G.sfx('util'); if (st.i >= stages.length) { const q = st.scores.reduce((a, b) => a + b, 0) / st.scores.length; st.q = q; st.held = cfg.decide ? !!cfg.decide(q) : true; st.over = st.held ? 'ok' : 'free'; st.t = 0; if (!st.held && typeof G !== 'undefined' && G.sfx) G.sfx('miss'); } };
      const fail = () => { if (st.over) return; st.over = 'fail'; st.t = 0; if (typeof G !== 'undefined' && G.sfx) G.sfx('miss'); };
      S = { done, tiltIn: 0.5, frame(dt, now) {
        const L = body(now, lightsOf(), st.i, st.over === 'ok' ? '#5dff9a' : null), { scr, ctl } = L, stage = stages[st.i]; st.t += dt;
        viewfinder(scr, col, now);
        const kx = scr.x + scr.w * st.tx, ky = scr.y + scr.h * st.ty, ks = scr.w * 0.46;
        const drawKin = (alpha, sc = 1) => { if (!pic) { c.globalAlpha = alpha; c.fillStyle = col; c.beginPath(); c.arc(kx, ky, ks * 0.3 * sc, 0, 6.3); c.fill(); c.globalAlpha = 1; return; } c.globalAlpha = alpha; c.drawImage(pic, kx - ks * sc / 2, ky - ks * sc / 2 + Math.sin(now / 300) * 3, ks * sc, ks * sc); c.globalAlpha = 1; };
        if (st.over) { // the last moment: it goes into the device, or it breaks away
          if (st.over === 'ok') { const u = Math.min(1, st.t / 0.9); drawKin(1 - u, 1 - u * 0.6); for (let i = 0; i < 40; i++) { const a = i * 2.4 + now / 200, r = (1 - u) * scr.w * 0.4 * ((i % 7) / 7 + 0.3); c.fillStyle = i % 3 ? col : '#fff'; c.globalAlpha = 0.8; c.fillRect(kx + Math.cos(a) * r, ky + Math.sin(a) * r + u * (scr.y + scr.h - ky) * 0.8, 3, 3); } c.globalAlpha = 1; text('SIGNAL HELD', scr.x + scr.w / 2, scr.y + scr.h * 0.86, `700 20px ${MONO}`, '#5dff9a', 'center', '#5dff9a'); }
          else { drawKin(1, 1 + Math.sin(st.t * 40) * 0.04); c.fillStyle = `rgba(255,60,60,${0.35 * (1 - Math.min(1, st.t / 0.9))})`; c.fillRect(scr.x, scr.y, scr.w, scr.h); text(st.over === 'free' ? 'PULLED FREE' : 'BEAM LOST', scr.x + scr.w / 2, scr.y + scr.h * 0.86, `700 22px ${MONO}`, '#ff6a6a', 'center', '#ff5a5a'); }
          endScreen(scr); text(st.over === 'ok' ? 'Reading it in…' : st.over === 'free' ? 'Linked, but it tore loose.' : 'It broke away.', ctl.x + ctl.w / 2, ctl.y + ctl.h * 0.4, `600 17px system-ui, sans-serif`, '#d6e2ee');
          if (st.t > 1.0) { const q = st.scores.length ? st.scores.reduce((a, b) => a + b, 0) / st.scores.length : 0, ok = st.over === 'ok' || st.over === 'free'; S.frame = (dt2, now2) => { body(now2, lightsOf(), st.i, null); }; done({ ok, held: st.over === 'ok', quality: ok ? q : 0, why: st.why || null, failed: ok ? null : stage }); }
          return; }
        const A = auto(); if (st.intro > 0) st.intro -= dt;
        const live = st.intro <= 0;
        if (stage === 'lock') {
          // it will not keep still: a wandering path, and now and then it darts
          const sp = 0.3 + 1.8 * d; st.ph += dt * sp; st.tx = 0.5 + 0.3 * Math.sin(st.ph * 1.3) + 0.1 * Math.sin(st.ph * 3.1 + 1); st.ty = 0.44 + 0.2 * Math.sin(st.ph * 1.7 + 2) + 0.08 * Math.cos(st.ph * 2.9);
          if (A) { st.rx += (st.tx - st.rx) * Math.min(1, dt * 10); st.ry += (st.ty - st.ry) * Math.min(1, dt * 10); }
          else if (ptr.down) { st.rx = U.clamp((ptr.x - scr.x) / scr.w, 0, 1); st.ry = U.clamp((ptr.y - 56 - scr.y) / scr.h, 0, 1); } // the reticle rides above the thumb, so the thumb does not hide it
          const R = scr.w * (0.2 - 0.09 * d) * Math.min(1.8, cfg.ring || 1), px = scr.x + scr.w * st.rx, py = scr.y + scr.h * st.ry, on = Math.hypot(px - kx, py - ky) < R;
          if (live) st.fill = U.clamp(st.fill + (on ? dt / 1.3 : -dt * (0.15 + 0.5 * d)), 0, 1);
          drawKin(1);
          c.strokeStyle = on ? '#5dff9a' : '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, R, 0, 6.3); c.stroke(); c.beginPath(); c.arc(px, py, R + 8, -Math.PI / 2, -Math.PI / 2 + st.fill * Math.PI * 2); c.strokeStyle = '#5dff9a'; c.lineWidth = 6; c.stroke();
          c.lineWidth = 2; c.strokeStyle = on ? '#5dff9a' : 'rgba(255,255,255,0.7)'; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.beginPath(); c.moveTo(px + ax * R * 0.55, py + ay * R * 0.55); c.lineTo(px + ax * (R + 16), py + ay * (R + 16)); c.stroke(); }
          endScreen(scr);
          text('Keep the ring on it', ctl.x + ctl.w / 2, ctl.y + 16, `600 17px system-ui, sans-serif`, '#d6e2ee'); text('drag on the screen', ctl.x + ctl.w / 2, ctl.y + 40, `400 13px system-ui, sans-serif`, '#7f93a6');
          bar(ctl.x + 20, ctl.y + 62, ctl.w - 40, 22, st.fill, '#5dff9a', 'LOCK ' + Math.round(st.fill * 100) + '%'); bar(ctl.x + 20, ctl.y + 94, ctl.w - 40, 8, 1 - st.t / 16, '#5f7386');
          if (st.fill >= 1) next(1 - (st.t - 1.5) / 14); else if (st.t > 16) fail();
        } else if (stage === 'tune') {
          st.tx += (0.5 - st.tx) * dt * 3; st.ty += (0.36 - st.ty) * dt * 3; drawKin(1);
          // its signal drifts, and a restless one jumps
          st.jump -= dt; if (st.jump <= 0) { st.jump = 2.8 - 1.7 * d + Math.random(); st.ft = U.clamp(st.ft + (Math.random() - 0.5) * 0.7 * (0.3 + d), 0.08, 0.92); }
          st.ft = U.clamp(st.ft + Math.sin(now / 700 + st.ph) * dt * 0.05 * (0.3 + d), 0.08, 0.92);
          if (A) st.fp += (st.ft - st.fp) * Math.min(1, dt * 6); else if (ptr.down) { st.fp = U.clamp(st.fp + ptr.dx / (ctl.w * 0.9), 0, 1); } ptr.dx = 0;
          const tol = 0.075 - 0.03 * d, on = Math.abs(st.fp - st.ft) < tol; if (live) st.fill = U.clamp(st.fill + (on ? dt / 1.5 : -dt * 0.4), 0, 1);
          const wy = scr.y + scr.h * 0.78, amp = scr.h * 0.09, wave = (f, colr, lw, ph) => { c.beginPath(); for (let x = 0; x <= scr.w; x += 4) { const y = wy + Math.sin(x / scr.w * (4 + f * 22) + ph) * amp; x ? c.lineTo(scr.x + x, y) : c.moveTo(scr.x + x, y); } c.strokeStyle = colr; c.lineWidth = lw; c.stroke(); };
          wave(st.ft, col, 5, now / 250); wave(st.fp, on ? '#5dff9a' : '#ffffff', 2.5, now / 250);
          endScreen(scr);
          text('Match its signal', ctl.x + ctl.w / 2, ctl.y + 16, `600 17px system-ui, sans-serif`, '#d6e2ee'); text('slide left and right', ctl.x + ctl.w / 2, ctl.y + 40, `400 13px system-ui, sans-serif`, '#7f93a6');
          const dx = ctl.x + 20, dw = ctl.w - 40, dy = ctl.y + 62; rr(dx, dy, dw, 26, 13); c.fillStyle = '#0a0e13'; c.fill(); c.fillStyle = col; c.globalAlpha = 0.5; c.fillRect(dx + dw * (st.ft - tol), dy + 3, dw * tol * 2, 20); c.globalAlpha = 1; c.fillStyle = on ? '#5dff9a' : '#fff'; rr(dx + dw * st.fp - 5, dy - 4, 10, 34, 4); c.fill();
          bar(dx, dy + 40, dw, 18, st.fill, '#5dff9a', 'TUNED ' + Math.round(st.fill * 100) + '%'); bar(dx, dy + 66, dw, 8, 1 - st.t / 16, '#5f7386');
          if (st.fill >= 1) next(1 - (st.t - 1.5) / 14); else if (st.t > 16) fail();
        } else {
          /* THE PULL (v143, to Dude's description). No words on the screen telling you what to do: the beam itself is the gauge. It runs from green through yellow and orange to red by how hard the Kin is fighting.
             Green: pull. As it turns, ease off; pulling into orange gets you little, and pulling into red strains the beam and lets the Kin shove itself back out. Let go and wait for green.
             An easy Kin turns slowly and gives you a second to see it coming. A hard one can go from green to red in a blink. It comes down the beam as it is drawn in and is only yours when it reaches the mouth of the Link. */
          const fin = st.done || 0, hq = cfg.hold == null ? 1 : cfg.hold, hard = U.clamp(d * 1.3 + (1 - hq) * 0.55, 0, 1), back = U.clamp(0.75 * Math.pow(1 - hq, 1.5), 0, 0.7);
          st.tx += (0.5 - st.tx) * dt * 3; st.ty += ((fin ? 1.0 : 0.3 + 0.56 * st.prog) - st.ty) * dt * (fin ? 9 : 5);
          const buzz = (pat) => { try { if (navigator.vibrate) navigator.vibrate(pat); } catch (_) {} };
          /* how it fights depends on its temper (Dude, 11 Dec). shy: bolts at once, a frantic first few seconds with almost no warning, then it gives up and comes easily. cross: fights the whole way at one even pace, never as wild as the shy one's start.
             bright: playful, no rhythm, and it feints (turns yellow and settles again). drowsy: slow to stir, then one jolt when it wakes near the mouth of the Link. steady: the plain pattern. */
          const tp = (cfg.temper || 0) % 5, R = Math.random; if (live && !fin) { if (!st.pt && tp === 1) st.sT = Math.min(st.sT, 0.35); st.pt = (st.pt || 0) + dt; } const early = (st.pt || 0) < 4.5;
          const cM = tp === 1 ? (early ? 0.3 : 1.6) : tp === 2 ? 0.65 : tp === 3 ? 0.35 + R() * 1.1 : tp === 4 ? 1.7 : 1, wM = tp === 1 ? (early ? 0.25 : 1.5) : tp === 3 ? 0.35 + R() * 1.2 : tp === 4 ? 1.6 : 1, sM = tp === 1 ? (early ? 1.15 : 0.6) : tp === 2 ? 0.8 : tp === 4 ? 0.7 : 1;
          st.peak = tp === 2 ? 0.87 : tp === 1 && !early ? 0.9 : 1;
          if (tp === 4 && live && !fin && !st.jolt && st.prog > 0.68) { st.jolt = 1; st.mode = 'warn'; st.sT = st.sD = 0.12; }
          st.sT -= dt; if (live && !fin && st.sT <= 0) { if (st.mode === 'calm') { st.mode = 'warn'; st.sT = st.sD = Math.max(0.06, (1.15 - 1.1 * hard) * wM); buzz(20); } else if (st.mode === 'warn' && tp === 3 && R() < 0.35) { st.mode = 'calm'; st.sT = 0.7 + R() * 0.8; } else if (st.mode === 'warn') { st.mode = 'surge'; st.sT = st.sD = (0.5 + 0.7 * d) * sM; st.grace = 0.2; buzz(40); } else { st.mode = 'calm'; st.sT = (2.2 - 1.0 * d + R() * 0.8) * cM; } }
          if (st.grace > 0) st.grace -= dt;
          /* how hard it is fighting, 0 to 1: this is the colour */ { const target = st.mode === 'surge' ? (st.peak || 1) : st.mode === 'warn' ? 0.25 + 0.5 * (1 - Math.max(0, st.sT) / (st.sD || 1)) : 0, rate = st.mode === 'calm' ? 3.2 : st.mode === 'surge' ? 14 : 9; st.f = (st.f || 0) + (target - (st.f || 0)) * Math.min(1, dt * rate); }
          const f = fin ? 0 : st.f || 0, hold = A ? f < 0.4 : ptr.down;
          if (live && !fin) {
            if (hold) { st.prog += dt / (2.2 + 2.6 * d) * (0.35 + 0.65 * hq) * Math.pow(1 - f, 1.3); if (f > 0.78) { if (!(st.grace > 0)) st.tens += dt * (0.55 + 1.5 * d) * (cfg.seal ? 0.8 : 1); st.prog -= dt * 0.12; } else st.tens -= dt * 0.3; }
            else { st.tens -= dt * 1.2; if (f < 0.3) st.prog -= dt * 0.1; }
            if (f > 0.5 && back > 0.01) st.prog -= dt * (back / Math.max(0.3, 0.5 + 0.7 * d)) * (f - 0.5) * 2; /* it shoves itself back up the beam while it fights: a little if it is worn down, a long way if it is strong */ }
          st.prog = U.clamp(st.prog, 0, 1); st.tens = U.clamp(st.tens, 0, 1); st.maxTens = Math.max(st.maxTens, st.tens);
          const mix = (a, b, u) => a.map((v, i) => Math.round(v + (b[i] - v) * u)), grad = (u) => { const S4 = [[93, 255, 154], [255, 228, 90], [255, 154, 58], [255, 74, 74]], x = U.clamp(u, 0, 1) * 3, i = Math.min(2, Math.floor(x)), q = mix(S4[i], S4[i + 1], x - i); return `rgb(${q[0]},${q[1]},${q[2]})`; };
          const bc = grad(f), bxm = scr.x + scr.w / 2, bym = scr.y + scr.h, shake = f > 0.6 ? Math.sin(now / 18) * 5 * (f - 0.6) * 2.5 : 0, ksc = fin ? Math.max(0.04, 0.3 * (1 - fin / 0.45)) : 1 - st.prog * 0.7;
          c.save(); c.globalAlpha = 0.3 + (hold ? 0.4 : 0.05); c.fillStyle = bc; c.beginPath(); c.moveTo(bxm - 16, bym); c.lineTo(kx - ks * ksc * 0.36 + shake, ky); c.lineTo(kx + ks * ksc * 0.36 + shake, ky); c.lineTo(bxm + 16, bym); c.closePath(); c.fill(); c.restore();
          c.save(); c.globalAlpha = 0.85; c.strokeStyle = bc; c.lineWidth = 3; c.beginPath(); c.moveTo(bxm - 16, bym); c.lineTo(kx - ks * ksc * 0.36 + shake, ky); c.moveTo(bxm + 16, bym); c.lineTo(kx + ks * ksc * 0.36 + shake, ky); c.stroke(); c.restore();
          if (hold) for (let i = 0; i < 14; i++) { const u = ((now / 500 + i / 14) % 1); c.fillStyle = i % 2 ? '#fff' : bc; c.fillRect(kx + (bxm - kx) * u + Math.sin(i * 9 + now / 90) * 14 * (1 - u), ky + (bym - ky) * u, 3, 3); }
          c.save(); c.translate(shake, 0); drawKin(fin ? Math.max(0, 1 - fin / 0.45) : 1, ksc); c.restore();
          /* the mouth of the Link, at the foot of the beam */ { const near = Math.max(st.prog, fin ? 1 : 0), rr0 = 10 + 10 * near + (fin ? fin * 90 : 0); c.save(); c.globalAlpha = fin ? Math.max(0, 0.9 - fin * 1.6) : 0.35 + 0.45 * near; c.strokeStyle = fin ? '#ffffff' : bc; c.lineWidth = 3 + 3 * near; c.beginPath(); c.arc(bxm, bym - 4, rr0, Math.PI, 0); c.stroke(); c.restore(); }
          if (!fin && f > 0.2) text('!', kx, ky - ks * ksc * 0.55, `800 ${Math.round(28 + 14 * f)}px ${MONO}`, bc, 'center', bc);
          endScreen(scr);
          text(fin ? 'Got it.' : 'Hold to pull. Ease off as it turns.', ctl.x + ctl.w / 2, ctl.y + 16, `600 17px system-ui, sans-serif`, '#d6e2ee');
          bar(ctl.x + 20, ctl.y + 36, ctl.w - 40, 22, st.prog, '#5dff9a', 'DRAWN IN ' + Math.round(st.prog * 100) + '%'); bar(ctl.x + 20, ctl.y + 66, ctl.w - 40, 16, st.tens, '#ff5a5a', 'STRAIN');
          const by2 = ctl.y + 96, bh2 = Math.max(44, Math.min(90, ctl.h - 104)); rr(ctl.x + 20, by2, ctl.w - 40, bh2, 16); c.fillStyle = hold ? '#16222c' : '#232c35'; c.fill(); c.lineWidth = hold ? 4 : 2; c.strokeStyle = hold ? bc : '#5d6b7a'; c.stroke(); if (hold) { c.save(); c.globalAlpha = 0.28; rr(ctl.x + 20, by2, ctl.w - 40, bh2, 16); c.fillStyle = bc; c.fill(); c.restore(); } text(hold ? 'PULLING' : 'HOLD', ctl.x + ctl.w / 2, by2 + bh2 / 2, `800 20px ${MONO}`, '#fff');
          /* drawn in is not caught: it has to reach the mouth of the Link */
          if (st.tens >= 1 && !fin) fail(); else if (st.prog >= 1) { if (!fin) { buzz(80); try { UI.sfx('caught'); } catch (_) {} } st.done = fin + dt; if (st.done > 0.45) next(1 - st.maxTens * 0.8); } else if (st.t > 40) { st.why = 'drag'; fail(); }
        }
        if (st.intro > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(0.6, st.intro)})`; c.fillRect(scr.x, scr.y, scr.w, scr.h); text(stage.toUpperCase(), scr.x + scr.w / 2, scr.y + scr.h / 2, `800 40px ${MONO}`, '#ffd35a', 'center', '#ffd35a'); }
      } };
      show();
    });
  }
  /* after the fight has said whether it held. Held: the cartridge comes up out of the slot, and can be looked at. Not held: the device says so and closes */
  function result(ok, k, msg, choice, more) { /* choice: the catch may be kept or let go (v343). The promise answers 'keep' or 'discard'. more.riff (v362): the long riff is still ringing, so the download runs to the end of it */
    return new Promise((done) => {
      if (!ok) { let t = 0; S = { frame(dt, now) { t += dt; const L = body(now, ['off', 'off', 'fail'], 0, null), scr = L.scr; viewfinder(scr, '#ff5a5a', now); c.fillStyle = 'rgba(255,60,60,0.18)'; c.fillRect(scr.x, scr.y, scr.w, scr.h); text('IT SHOOK FREE', scr.x + scr.w / 2, scr.y + scr.h * 0.45, `800 24px ${MONO}`, '#ff6a6a', 'center', '#ff5a5a'); text(msg || '', scr.x + scr.w / 2, scr.y + scr.h * 0.58, `400 14px system-ui, sans-serif`, '#d6e2ee'); endScreen(scr); if (t > 1.3 || auto()) { hide(); done(); } } }; show(); return; }
      view(k, { eject: true, choice: !!choice, riff: !!(more && more.riff) }).then(done);
    });
  }
  /* v362 THE CARTRIDGE'S SCREEN WHILE THE KIN IS BEING WRITTEN ON TO IT. Dude, 26 Dec 2026: "the cartridge comes up, it's just black screen on the cartridge, it makes a sound ... the guitar kind of rip ... Then when the
     jingle thing is finished, then it comes up on the screen of the cartridge. So maybe it should say something like loading with like a loading bar on the black screen ... with like a little movement ... or you could say
     downloading kin ... And then when the guitar rip is finished, then it shows the kin." (The black was the picture not being ready yet: on a phone the card's art takes a moment the first time.)
     So the wait is the Kin coming down the beam. cc is the cartridge's own canvas; p is how far it has got; live is the finished screen if it can be drawn yet, which shows through from the top down, dim, as a thing half read.
     Its name spells itself out a letter at a time, the bar fills in twenty cells, and the rows still to come flicker under the line. It never says 100% before the picture is really there. */
  function downloading(cc, k, p, now, live) { const { x, y, w, h } = Cards.SCR, TEAL = '#5dffd0', f8 = Math.floor(now / 80), rnd = (i) => { const v = Math.sin(i * 127.1 + f8 * 311.7) * 43758.5453; return v - Math.floor(v); };
    cc.save(); cc.beginPath(); cc.rect(x, y, w, h); cc.clip(); cc.fillStyle = '#02070a'; cc.fillRect(x, y, w, h); const ly = y + h * p;
    if (live && p > 0.02) { cc.save(); cc.globalAlpha = 0.6; cc.drawImage(live, x, y, w, h * p, x, y, w, h * p); cc.globalAlpha = 1; cc.fillStyle = 'rgba(0,26,22,0.5)'; cc.fillRect(x, y, w, h * p); cc.restore(); }
    for (let i = 0; i < 46; i++) { const yy = ly + 6 + rnd(i) * Math.max(0, y + h - ly - 8), xx = x + rnd(i + 99) * w, len = 10 + rnd(i + 7) * 70; cc.fillStyle = `rgba(93,255,208,${(0.08 + rnd(i + 3) * 0.22).toFixed(2)})`; cc.fillRect(xx, yy, len, 3); }
    if (p < 1) { cc.save(); cc.shadowColor = TEAL; cc.shadowBlur = 18; cc.fillStyle = TEAL; cc.fillRect(x, ly - 2, w, 4); cc.restore(); }
    const cy = y + h * 0.5; cc.fillStyle = 'rgba(2,7,10,0.8)'; cc.fillRect(x, cy - 112, w, 190); /* a dark band, so that the words read over whatever has arrived */
    cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.save(); cc.shadowColor = TEAL; cc.shadowBlur = 16; cc.fillStyle = TEAL; cc.font = `800 46px ${MONO}`; cc.fillText('DOWNLOADING KIN', x + w / 2, cy - 66); cc.restore();
    { const N = 20, bw = w * 0.64, bx = x + (w - bw) / 2 - 40, by = cy + 2, cw = bw / N, on = Math.round(p * N); for (let i = 0; i < N; i++) { if (i < on) { cc.save(); cc.shadowColor = TEAL; cc.shadowBlur = 8; cc.fillStyle = TEAL; cc.fillRect(bx + i * cw + 2, by, cw - 4, 26); cc.restore(); } else { cc.fillStyle = 'rgba(93,255,208,0.13)'; cc.fillRect(bx + i * cw + 2, by, cw - 4, 26); } }
      cc.textAlign = 'left'; cc.font = `700 30px ${MONO}`; cc.fillStyle = '#ffffff'; cc.fillText(Math.round(p * 100) + '%', bx + bw + 16, by + 14); }
    cc.fillStyle = 'rgba(0,0,0,0.16)'; for (let yy = y; yy < y + h; yy += 4) cc.fillRect(x, yy, w, 1.4); /* it is a screen: fine lines */
    cc.restore();
    /* the cartridge's own label and readout are not written yet either. The name spells itself along the label a letter at a time (what has not come is whatever the line is carrying); the readout says what is going on */
    { const nm = String(KIN.name(k) || '').replace('✦ ', '').toUpperCase(), shown = Math.floor(p * nm.length + 0.001), GL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%'; cc.fillStyle = '#080c10'; cc.fillRect(64, 48, 550, 68); cc.textAlign = 'left'; cc.textBaseline = 'middle'; let fs = 44; cc.font = `700 ${fs}px ${MONO}`; while (cc.measureText(nm).width > 380 && fs > 24) { fs -= 2; cc.font = `700 ${fs}px ${MONO}`; }
      const adv = cc.measureText('M').width; for (let i = 0; i < nm.length; i++) { if (nm[i] === ' ') continue; const got = i < shown; cc.fillStyle = got ? '#eafff8' : 'rgba(93,255,208,0.4)'; cc.fillText(got ? nm[i] : GL[Math.floor(rnd(i + 31) * GL.length)], 78 + i * adv, 83); }
      const ty = y + h + 80; cc.fillStyle = '#080c10'; cc.fillRect(54, ty + 8, Cards.W - 108, 152); cc.fillStyle = TEAL; cc.font = `700 26px ${MONO}`; cc.fillText('> WRITING CARTRIDGE' + '.'.repeat(1 + (Math.floor(now / 320) % 3)), 68, ty + 34);
      cc.fillStyle = 'rgba(93,255,208,0.5)'; cc.font = `400 20px ${MONO}`; cc.fillText('ROW ' + String(Math.round(p * 520)).padStart(3, '0') + ' OF 520', 68, ty + 70); let hx = ''; for (let i = 0; i < 26; i++) hx += '0123456789ABCDEF'[Math.floor(rnd(i + 200) * 16)] + (i % 2 ? ' ' : ''); cc.fillStyle = 'rgba(93,255,208,0.28)'; cc.fillText(hx, 68, ty + 104); cc.fillText(hx.split('').reverse().join(''), 68, ty + 132); } }
  /* a cartridge, big, with its Kin alive on the screen. Drag (or tip the phone) to move the light across it */
  function view(k, o = {}) {
    return new Promise((done) => {
      const shellCv = document.createElement('canvas'), cart = document.createElement('canvas'); cart.width = Cards.W; cart.height = Cards.H; const cc = cart.getContext('2d');
      let bg = null, t = 0, tilt = 0.45, lastDraw = -1, lastTilt = -1, closing = false, pick = 'keep', armT = -9;
      const fin = document.createElement('canvas'), fc = fin.getContext('2d'), riffLeft = () => { try { return typeof UI !== 'undefined' && UI.riffLeft ? UI.riffLeft() : (o.riff ? 2.1 : 0); } catch (e) { return 0; } }; let DL = o.eject ? 1.5 : 0; fin.width = cart.width; fin.height = cart.height; let ready = false, finAt = -1e9, dlDone = o.eject ? -1 : 0, pShown = 0; /* v362 a cartridge fresh out of the device downloads first: for as long as the riff playing over it has left to run (UI.riffLeft, about 2.1 s as a rule; never under 1.2 s nor over 3.4), and 1.5 s where there is no riff, and for as long after that as the picture takes to be ready */ /* v343 (Dude, 24 Dec 2026: "there's a button that says keep it. There should be another one next to it ... keep it or discard it"): with o.choice there are two buttons. Discard asks once more before it lets the Kin go: a slip of the thumb must not cost a catch */
      const build = () => { Cards.casing(shellCv, k, { tilt }); bg = Cards.screenBack(k, { tilt }); lastTilt = tilt; };
      Cards.preload(Object.values(Cards.BG).concat(Object.values(Cards.OWN))).then(() => { try { build(); } catch (e) { console.error(e); } });
      try { build(); } catch (e) { console.error(e); }
      let w0 = null; S = { tiltIn: null, tap(x, y) { if (!(t > (o.eject ? Math.max(1.6, dlDone < 0 ? 1e9 : dlDone + 0.3) : 0.3) && y > H - 84)) return; if (o.choice && x < W / 2) { if (t - armT < 3.2) { pick = 'discard'; closing = true; } else armT = t; return; } closing = true; }, frame(dt, now) {
        if (w0 == null) { w0 = now; if (o.eject) { const left = riffLeft(); DL = left > 0.3 ? U.clamp(left + 0.05, 1.2, 3.4) : 1.5; } /* measured on the first frame it is drawn, not when it was asked for: making the cartridge takes a moment of its own */ } t = o.eject ? (now - w0) / 1000 : t + dt; if (typeof window !== 'undefined' && typeof window.__viewT === 'number') t = window.__viewT; /* v362: a cartridge coming out of the device keeps the clock on the wall, so that the download ends with the riff however slowly the frames come (a test can hold the clock) */
        if (ptr.down && ptr.y < H - 84) { tilt = U.clamp(tilt + ptr.dx / 300, 0, 1); } ptr.dx = 0; if (S.tiltIn != null && !ptr.down) tilt += (S.tiltIn - tilt) * Math.min(1, dt * 5);
        if (Math.abs(tilt - lastTilt) > 0.04 && (k.card && k.card.finish && k.card.finish !== 'normal')) { try { bg = Cards.screenBack(k, { tilt }); lastTilt = tilt; } catch (_) {} }
        if (now - lastDraw > (dlDone < 0 || t - dlDone < 0.45 ? 30 : 80)) { lastDraw = now; cc.clearRect(0, 0, cart.width, cart.height); cc.drawImage(shellCv, 0, 0);
          if (dlDone < 0) { if (now - finAt > 260) { finAt = now; try { fc.clearRect(0, 0, fin.width, fin.height); Cards.screen(fc, k, { tilt, now, live: true }, bg); ready = true; } catch (e) { ready = false; } }
            const u = U.clamp(t / DL, 0, 1), want = Math.min(ready ? 1 : 0.94, Math.floor((1 - Math.pow(1 - u, 1.7)) * 25 + 0.001) / 25); pShown = Math.max(pShown, want); try { downloading(cc, k, pShown, now, ready ? fin : null); } catch (e) { if (!S.err) { S.err = 1; console.error(e); } pShown = 1; }
            if (pShown >= 1) { dlDone = t; try { UI.sfx('gem'); } catch (_) {} } }
          else { try { Cards.screen(cc, k, { tilt, now, live: true }, bg); if (k.bonded) Cards.bondSheen(cc, now); } catch (e) { if (!S.err) { S.err = 1; console.error(e); } }
            if (o.eject && t - dlDone < 0.4) { const q = Cards.SCR; cc.save(); cc.globalAlpha = 1 - (t - dlDone) / 0.4; cc.fillStyle = '#eafff8'; cc.fillRect(q.x, q.y, q.w, q.h); cc.restore(); } /* the picture snaps in: one bright frame that fades */ } }
        const u = o.eject ? U.clamp((t - 0.25) / 1.1, 0, 1) : 1, e = 1 - Math.pow(1 - u, 3);
        const ch = Math.min(H - 150, (W - 36) * Cards.H / Cards.W), cw = ch * Cards.W / Cards.H, cx = (W - cw) / 2, cyEnd = (H - 84 - ch) / 2 + 6;
        if (o.eject && u < 1) { const sc = 0.6, w2 = cw * sc, h2 = ch * sc, off = e * h2 * 0.92; c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(4,7,10,0.96)'; c.fillRect(0, 0, W, H); c.save(); c.translate(0, off); /* the device sinks as the cartridge comes up out of it */ const L = body(now, ['done', 'done', 'done'], 3, '#5dff9a'); const sy = L.by + 18; c.save(); c.beginPath(); c.rect(0, -off, W, off + sy + 2); c.clip(); c.drawImage(cart, (W - w2) / 2, sy - h2 * e, w2, h2); c.restore(); text('CARTRIDGE WRITTEN', L.scr.x + L.scr.w / 2, L.scr.y + L.scr.h / 2, `800 20px ${MONO}`, '#5dff9a', 'center', '#5dff9a'); c.restore(); }
        else { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(4,7,10,0.96)'; c.fillRect(0, 0, W, H); const a = o.eject ? U.clamp((t - 1.35) / 0.4, 0, 1) : U.clamp(t / 0.25, 0, 1), rot = (tilt - 0.5) * 0.10;
          c.save(); c.globalAlpha = a; c.translate(W / 2, cyEnd + ch / 2 + (1 - a) * -40); c.rotate(rot * 0.3); c.transform(1, 0, rot * 0.5, 1, 0, 0); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.drawImage(cart, -cw / 2, -ch / 2, cw, ch); c.restore();
          if (o.eject && (dlDone < 0 || t < dlDone + 0.3)) { /* nothing to press until all of it is here */ } else if (o.choice) { const bw = Math.min(168, (W - 44) / 2), armed = t - armT < 3.2, lx = W / 2 - 7 - bw, rx = W / 2 + 7; /* left: let it go. Right, under the thumb: keep it */
            rr(lx, H - 66, bw, 46, 14); c.fillStyle = armed ? '#6a2328' : '#2c2529'; c.fill(); c.strokeStyle = armed ? '#ff7a7a' : '#8a5a5f'; c.lineWidth = 2; c.stroke(); text(armed ? 'Sure? Tap again' : 'Discard it', lx + bw / 2, H - 43, `700 ${armed ? 15 : 17}px system-ui, sans-serif`, armed ? '#ffd6d6' : '#e8c9cb');
            rr(rx, H - 66, bw, 46, 14); c.fillStyle = '#23412f'; c.fill(); c.strokeStyle = '#5dff9a'; c.lineWidth = 2; c.stroke(); text('Keep it', rx + bw / 2, H - 43, `700 17px system-ui, sans-serif`, '#fff'); }
          else { const bw = Math.min(260, W - 60); rr((W - bw) / 2, H - 66, bw, 46, 14); c.fillStyle = '#2b3743'; c.fill(); c.strokeStyle = '#6d7f91'; c.lineWidth = 2; c.stroke(); text(o.eject ? 'Keep it' : 'Close', W / 2, H - 43, `700 17px system-ui, sans-serif`, '#fff'); }
          if (t < 6 && dlDone >= 0) text('drag to catch the light', W / 2, H - 80, `400 12px system-ui, sans-serif`, '#7f93a6'); }
        if (closing || (auto() && dlDone >= 0 && t > Math.max(window.__deviceHold || 2.2, dlDone + 0.5))) { hide(); done(pick); }
      } };
      show();
    });
  }
  return { capture, result, view, get open() { return !!S; } };
})();
