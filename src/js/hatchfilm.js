/* HatchFilm: the two big moments of the opening (v180), drawn in code like the fusion film, no generated art.
   Dude, 12 Dec 2026: 'the visuals need to be fantastic for that. Same as when the egg hatches ... It needs to be really a special moment.'
   HatchFilm.hatch({ sp, done })   the egg by the fire rocks, cracks with light coming through, the world goes quiet, the shell bursts in a ring of light,
                                   and the hatchling is there, wet and shaking, looking at you.
   HatchFilm.glow({ mine, foe, done })   the fight freezes; your Kin lifts with light pulling into it, a shockwave, its light in a colour nothing else uses
                                   (it runs through every colour), the other Kin's eyes go wide and it bolts. Then quiet.
   Tap skips to the end of either. */
const HatchFilm = (() => {
  let ov = null, cv = null, cx = null, st = null, raf = 0;
  const TAU = Math.PI * 2, ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u), cl = (u) => u < 0 ? 0 : u > 1 ? 1 : u;
  function pic(sp, stage, size) { const c = document.createElement('canvas'); try { KIN.portrait(c, sp, stage || 1, size); } catch (e) { c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = (sp.colors && sp.colors.body) || '#ccc'; g.beginPath(); g.arc(size / 2, size / 2, size * 0.3, 0, TAU); g.fill(); } return c; }
  function build() { ov = document.createElement('div'); ov.id = 'hatchfilm'; ov.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#000;display:none;touch-action:none'; cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;display:block'; ov.appendChild(cv); document.body.appendChild(ov); cx = cv.getContext('2d');
    ov.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!st) return; if (st.t < st.end - 0.6) st.t = st.end - 0.6; else close(); }); }
  function close() { cancelAnimationFrame(raf); if (ov) ov.style.display = 'none'; const done = st && st.done; st = null; try { G.player.frozen = false; } catch (e) {} if (done) try { done(); } catch (e) { console.warn('hatchfilm done:', e.message); } }
  function start(o) { if (!ov) build(); const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); ov.style.display = 'block'; st = Object.assign({ t: 0, W, H, last: performance.now(), seed: Math.random() * 1000 }, o); try { G.player.frozen = true; } catch (e) {}
    const step = (now) => { if (!st) return; const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now; st.t += dt; st.frame(st.t, dt); if (st.t >= st.end + 1.2) return close(); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + (st ? st.seed : 0)) * 43758.5453; return x - Math.floor(x); };
  function ring(x, y, r, w, col, a) { if (a <= 0.004 || r <= 0) return; cx.save(); cx.globalAlpha = a; cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.stroke(); cx.restore(); }
  function glowAt(x, y, r, col, a) { if (a <= 0.004) return; const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.save(); cx.globalAlpha = a; cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.restore(); }
  function caption(text, a) { if (a <= 0.01) return; cx.save(); cx.globalAlpha = a; cx.fillStyle = '#f6ecdc'; cx.font = '600 20px Georgia,serif'; cx.textAlign = 'center'; cx.fillText(text, st.W / 2, st.H * 0.84); cx.restore(); }

  // ---------- the hatch ----------
  function hatch(o) { const sp = o.sp, size = Math.min(innerWidth, innerHeight) * 0.85; const img = pic(sp, 1, 256);
    start({ done: o.done, end: 7.2, frame: (t) => { const W = st.W, H = st.H, X = W / 2, Y = H * 0.5, R = size * 0.38; try { G.filmMood = t < 3.9 ? 'egg' : 'free'; } catch (e) {}
      /* the fire's light from below, breathing */ const fl = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1); cx.fillStyle = '#07040a'; cx.fillRect(0, 0, W, H); const quiet = t > 3.1 && t < 3.9 ? 0.35 : 1; glowAt(X, H * 1.05, H * 0.75, 'rgba(255,140,50,0.55)', fl * quiet);
      for (let i = 0; i < 14; i++) { const u = ((t * 0.18 + rnd(i, 1)) % 1); glowAt(W * (0.2 + 0.6 * rnd(i, 2)) + Math.sin(t + i) * 12, H * (1 - u * 0.9), 4, 'rgba(255,190,90,0.9)', (1 - u) * 0.8 * quiet); }
      if (t < 3.9) { /* the egg: rocking harder, then cracks with light behind them */ const rock = t < 1.5 ? Math.sin(t * 9) * 0.05 * t : t < 3.1 ? Math.sin(t * 16) * 0.16 * (1 - (t - 1.5) / 2.2) : 0, lift = t > 3.1 ? (t - 3.1) * 6 : 0;
        cx.save(); cx.translate(X, Y + R * 0.6 - lift); cx.rotate(rock); cx.translate(0, -R * 0.6);
        const crack = cl((t - 1.4) / 1.6); glowAt(0, 0, R * (1.6 + crack), 'rgba(255,245,210,0.9)', crack * 0.7);
        const eg = cx.createRadialGradient(-R * 0.3, -R * 0.45, R * 0.1, 0, 0, R * 1.3); eg.addColorStop(0, '#fbf5e4'); eg.addColorStop(1, '#bfb8a0'); cx.fillStyle = eg; cx.beginPath(); cx.ellipse(0, 0, R * 0.78, R, 0, 0, TAU); cx.fill();
        cx.fillStyle = 'rgba(110,130,100,0.55)'; for (let i = 0; i < 9; i++) { const a = rnd(i, 3) * TAU, d = rnd(i, 4) * 0.7; cx.beginPath(); cx.ellipse(Math.cos(a) * d * R * 0.7, Math.sin(a) * d * R * 0.9, R * (0.05 + rnd(i, 5) * 0.07), R * (0.04 + rnd(i, 6) * 0.06), a, 0, TAU); cx.fill(); }
        if (crack > 0) { cx.strokeStyle = '#fff8d8'; cx.shadowColor = '#fff2b0'; cx.shadowBlur = 14; cx.lineWidth = 2.6; for (let c = 0; c < 4; c++) { let x = (rnd(c, 7) - 0.5) * R * 0.6, y = -R * 0.85; const n = Math.ceil(crack * 7); cx.beginPath(); cx.moveTo(x, y); for (let i = 0; i < n; i++) { x += (rnd(c * 9 + i, 8) - 0.5) * R * 0.35; y += R * 0.26; cx.lineTo(x, y); } cx.stroke(); } cx.shadowBlur = 0; }
        cx.restore(); }
      if (t >= 3.9) { /* it bursts: a flash, a ring of light, shell flying */ const b = t - 3.9; cx.save(); cx.globalAlpha = cl(1 - b / 0.5); cx.fillStyle = '#fffaf0'; cx.fillRect(0, 0, W, H); cx.restore(); ring(X, Y, b * size * 1.6, 10 * (1 - cl(b / 1.2)) + 1, '#fff3c8', cl(1 - b / 1.3)); ring(X, Y, b * size * 1.1, 4, '#ffd27a', cl(1 - b / 1));
        for (let i = 0; i < 16; i++) { const a = rnd(i, 9) * TAU, v = 0.6 + rnd(i, 10), x = X + Math.cos(a) * b * size * 0.9 * v, y = Y + Math.sin(a) * b * size * 0.9 * v + b * b * 260; cx.save(); cx.globalAlpha = cl(1 - b / 1.6); cx.translate(x, y); cx.rotate(b * (3 + i)); cx.fillStyle = '#efe8d4'; cx.beginPath(); cx.moveTo(-8, -5); cx.lineTo(9, -3); cx.lineTo(2, 8); cx.closePath(); cx.fill(); cx.restore(); }
        /* and there it is: small, wet, shaking, looking straight out at you */ const a = ease((b - 0.2) / 0.9), sh = b < 2.2 ? Math.sin(b * 40) * 2.4 * (1 - b / 2.2) : 0, sc = 0.8 + 0.2 * ease(b / 1.2) + Math.sin(b * 2.2) * 0.012;
        glowAt(X, Y, size * 0.55, 'rgba(255,240,200,0.55)', a * 0.8); cx.save(); cx.globalAlpha = a; cx.drawImage(img, X - size * sc / 2 + sh, Y - size * sc / 2, size * sc, size * sc); cx.restore();
        for (let i = 0; i < 6; i++) { const u = (b * 0.5 + rnd(i, 11)) % 1; glowAt(X + (rnd(i, 12) - 0.5) * size * 0.5, Y + size * 0.1 + u * size * 0.25, 3, 'rgba(200,230,255,0.9)', a * (1 - u) * 0.8); } /* drips */
        caption(KIN.name ? (sp.names && sp.names[0]) || '' : '', ease((b - 1.6) / 0.8)); } } }); }

  // ---------- the glow ----------
  function glow(o) { const size = Math.min(innerWidth, innerHeight) * 0.5, mi = pic(o.mine.sp, o.mine.stage, 256), fo = o.foe ? pic(o.foe.sp, o.foe.stage, 256) : null;
    start({ done: o.done, end: 5.2, frame: (t) => { const W = st.W, H = st.H, mx = W * 0.32, my = H * 0.62, fx = W * 0.72, fy = H * 0.42; const hue = (t * 140) % 360, col = `hsl(${hue},95%,70%)`, col2 = `hsl(${(hue + 120) % 360},95%,65%)`;
      cx.fillStyle = '#0a0a14'; cx.fillRect(0, 0, W, H); /* frozen: a cold grey wash */ cx.fillStyle = `rgba(150,160,190,${0.12 * cl(1 - (t - 1.9) / 0.4)})`; cx.fillRect(0, 0, W, H);
      const rise = ease((t - 0.6) / 1.3) * H * 0.08, blaze = cl((t - 1.9) / 0.3);
      /* the light pulling in */ if (t > 0.5 && t < 2.2) for (let i = 0; i < 40; i++) { const u = ((t - 0.5) * 0.9 + rnd(i, 1)) % 1, a = rnd(i, 2) * TAU, d = (1 - u) * size * 1.1; glowAt(mx + Math.cos(a) * d, my - rise + Math.sin(a) * d, 4 + u * 3, i % 2 ? col : col2, u * 0.9); }
      if (t > 1.9) { const b = t - 1.9; ring(mx, my - rise, b * size * 2.6, 14 * cl(1 - b / 1) + 1, col, cl(1 - b / 1.4)); ring(mx, my - rise, b * size * 1.7, 6, col2, cl(1 - b / 1.1)); cx.save(); cx.globalAlpha = cl(0.8 - b / 0.4); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, H); cx.restore(); }
      /* the other one: still, then its eyes go wide, it shakes, and it is gone */ if (fo) { const fear = cl((t - 2.3) / 0.4), go = ease((t - 3.0) / 0.7), x = fx + go * W * 0.7 + (t > 2.3 && t < 3 ? Math.sin(t * 60) * 5 * fear : 0); cx.save(); cx.globalAlpha = 1 - go * 0.9; cx.drawImage(fo, x - size * 0.4, fy - size * 0.4, size * 0.8, size * 0.8); cx.restore();
        if (fear > 0 && go < 0.3) { cx.save(); cx.globalAlpha = fear * (1 - go * 3); cx.fillStyle = '#fff'; cx.font = '700 46px Georgia,serif'; cx.textAlign = 'center'; cx.fillText('!', x, fy - size * 0.42); cx.restore(); } }
      glowAt(mx, my - rise, size * (0.7 + blaze * 0.5), col, 0.25 + blaze * 0.55 * (0.8 + 0.2 * Math.sin(t * 9)));
      cx.save(); cx.drawImage(mi, mx - size / 2, my - rise - size / 2, size, size); if (blaze > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = blaze * (0.35 + 0.15 * Math.sin(t * 11)); cx.drawImage(mi, mx - size / 2, my - rise - size / 2, size, size); } cx.restore();
      /* and then quiet */ cx.fillStyle = `rgba(0,0,0,${cl((t - 4.2) / 1)})`; cx.fillRect(0, 0, W, H); } }); }
  // ---------- Veilwisp (v187): the first time you tap it, it lets you see it; and when it is linked, the whole shore lights ----------
  const CYAN = '#9ff0ff';
  function shore(W, H, t, k) { /* the beach at the foot of the screen: dark sand, a line of sea, and rings of light running out along it */ cx.fillStyle = '#0b1420'; cx.fillRect(0, H * 0.74, W, H * 0.26); cx.fillStyle = '#081a2a'; cx.fillRect(0, H * 0.74, W, H * 0.05);
    for (let i = 0; i < 9; i++) { const u = ((t * 0.45 + rnd(i, 7)) % 1), x = W * rnd(i, 8), y = H * (0.79 + 0.16 * rnd(i, 9)); cx.save(); cx.globalAlpha = k * (1 - u) * 0.8; cx.strokeStyle = CYAN; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(x, y, u * 70, u * 16, 0, 0, TAU); cx.stroke(); cx.restore(); } }
  function veilMeet(o) { const size = Math.min(innerWidth, innerHeight) * 0.62, img = pic(o.sp, 1, 256), day = !o.night;
    start({ done: o.done, end: 4.6, frame: (t) => { const W = st.W, H = st.H, mx = W / 2, my = H * 0.5;
      cx.fillStyle = day ? '#18242e' : '#05080f'; cx.fillRect(0, 0, W, H); shore(W, H, t, cl((t - 1.6) / 0.8));
      /* first only the air bends: strips of the picture, a breath out of place */ const haze = cl(1 - (t - 1.4) / 0.5);
      if (haze > 0) for (let r = 0; r < 24; r++) { const y0 = r / 24 * size, off = Math.sin(t * 6 + r * 0.9) * 6; cx.save(); cx.globalAlpha = 0.07 * haze; cx.drawImage(img, 0, r / 24 * 256, 256, 256 / 24, mx - size / 2 + off, my - size / 2 + y0, size, size / 24 + 1); cx.restore(); }
      /* then two eyes open, where there was nothing */ const eyes = cl((t - 0.8) / 0.3) * (1 - cl((t - 2.2) / 0.6) * 0.6); glowAt(mx + size * 0.13, my - size * 0.13, 22, CYAN, eyes); glowAt(mx + size * 0.2, my - size * 0.13, 22, CYAN, eyes);
      /* and the light runs down from them until all of it is there */ const rv = ease((t - 1.4) / 1.3); if (rv > 0) { glowAt(mx, my, size * 0.75, CYAN, 0.35 * rv); cx.save(); cx.beginPath(); cx.rect(mx - size / 2, my - size / 2, size, size * rv); cx.clip(); cx.drawImage(img, mx - size / 2, my - size / 2, size, size); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 5); cx.drawImage(img, mx - size / 2, my - size / 2, size, size); cx.restore();
        if (rv < 1) { cx.save(); cx.globalAlpha = 0.9; cx.fillStyle = CYAN; cx.fillRect(mx - size * 0.45, my - size / 2 + size * rv - 1, size * 0.9, 2); cx.restore(); } }
      /* motes lifting off it */ if (t > 1.6) for (let i = 0; i < 26; i++) { const u = ((t - 1.6) * 0.35 + rnd(i, 3)) % 1; glowAt(mx + (rnd(i, 4) - 0.5) * size * 0.8 + Math.sin(t * 2 + i) * 8, my + size * 0.3 - u * size * 0.9, 5, CYAN, (1 - u) * 0.8 * cl((t - 1.6) / 0.5)); }
      caption(day ? 'It was here all along.' : 'It looks straight at you.', cl((t - 2.6) / 0.5)); cx.fillStyle = `rgba(0,0,0,${cl((t - 4.0) / 0.6)})`; cx.fillRect(0, 0, W, H); } }); }
  function veilCaught(o) { const size = Math.min(innerWidth, innerHeight) * 0.5, img = pic(o.sp, 1, 256);
    start({ done: o.done, end: 7.2, frame: (t) => { const W = st.W, H = st.H, mx = W / 2, my = H * 0.42, cy = H * 0.66;
      cx.fillStyle = '#05080f'; cx.fillRect(0, 0, W, H);
      /* it comes apart into light, mote by mote, and the light pours down into the cartridge */ const go = ease((t - 0.8) / 2.0);
      cx.save(); cx.globalAlpha = 1 - go; glowAt(mx, my, size * 0.7, CYAN, 0.4); cx.drawImage(img, mx - size / 2, my - size / 2, size, size); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (1 - go) * 0.3; cx.drawImage(img, mx - size / 2, my - size / 2, size, size); cx.restore();
      if (t > 0.6 && t < 3.4) for (let i = 0; i < 70; i++) { const u = cl((t - 0.6 - rnd(i, 1) * 1.6) / 1.1); if (u <= 0 || u >= 1) continue; const sx = mx + (rnd(i, 2) - 0.5) * size * 0.8, sy = my + (rnd(i, 3) - 0.5) * size * 0.8, a = u * TAU * 1.2 * (i % 2 ? 1 : -1), r = (1 - u) * 30;
        const x = sx + (mx - sx) * ease(u) + Math.cos(a) * r, y = sy + (cy - sy) * ease(u) + Math.sin(a) * r; glowAt(x, y, 6, i % 3 ? CYAN : '#ffffff', 0.9 * (1 - u * 0.3)); }
      /* the cartridge */ const cart = cl((t - 0.4) / 0.4), flare = cl((t - 3.1) / 0.25) * cl(1 - (t - 3.6) / 0.8); cx.save(); cx.globalAlpha = cart; cx.fillStyle = '#26303c'; cx.fillRect(mx - 18, cy - 12, 36, 24); cx.fillStyle = CYAN; cx.globalAlpha = cart * (0.3 + 0.7 * cl((t - 1.0) / 2.2)); cx.fillRect(mx - 12, cy - 5, 24, 10); cx.restore();
      if (flare > 0) { glowAt(mx, cy, W * 0.6, CYAN, flare * 0.9); ring(mx, cy, (t - 3.1) * W * 0.9, 8, CYAN, flare); }
      /* and the whole shore answers: every ring on the beach at once */ const sh = cl((t - 3.4) / 0.7); if (sh > 0) { shore(W, H, t, sh * 1.6); for (let i = 0; i < 14; i++) { const x = W * (i + 0.5) / 14, u = ((t - 3.4) * 0.6 + rnd(i, 5) * 0.3) % 1; glowAt(x, H * 0.77, 40, CYAN, sh * (1 - u) * 0.9); } }
      caption('Veilwisp. Nobody is going to believe you.', cl((t - 4.4) / 0.6)); cx.fillStyle = `rgba(0,0,0,${cl((t - 6.6) / 0.6)})`; cx.fillRect(0, 0, W, H); } }); }
  return { hatch, glow, veilMeet, veilCaught };
})();
