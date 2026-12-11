/* Fusing: the moment two Kin become one (v159).
   Dude, 11 Dec 2026: 'it was like there was nothing special ... It needs to be a special moment. You know how in Pokemon when something evolves ... you've got things spinning
   around it ... you press fuse, then it should go to that ... I'm not saying to do one with the AI stuff ... you should code that. For each and every one.'
   So this is drawn, not generated: the game's own coded Kin, rendered through the same portrait path the Kindex uses, played on a canvas over the table.
   It takes whatever went in (one Kin grown up, two, or more), whatever stone was spent, and whatever came out, so every fusion in the game gets it.
     0.0  the parents stand either side, the stone hangs over the table
     1.2  they are drawn into a ring and turn about the middle, faster and closer, bleaching to white light; motes spiral in
     3.6  they meet: a ball of light, and the screen goes white
     4.0  a white shape in the middle, beating between small and large, rings going out from it
     5.6  its colours come up through the white, and it throws sparks
     6.6  its name. Tap to go on.
   A tap before the name jumps to the name. */
const Fusing = (() => {
  let ov = null, cv = null, cx = null, st = null, raf = 0;
  const TAU = Math.PI * 2, ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
  const colOf = (k) => { try { return ELEM_COLOR[KIN.dominant(k.sp.elem, 1)[0]] || '#ffffff'; } catch (e) { return '#ffffff'; } };
  const rgb = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  function pic(k, size) { /* the Kin as the game draws it, and the same shape in white */
    const c = document.createElement('canvas'); try { KIN.portrait(c, k.sp, k.stage || 1, size); } catch (e) { c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = (k.sp.colors && k.sp.colors.body) || '#888'; g.beginPath(); g.arc(size / 2, size / 2, size * 0.3, 0, TAU); g.fill(); }
    const w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w.width, w.height);
    return { c, w }; }
  function build() { ov = document.createElement('div'); ov.id = 'fusing'; ov.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#000;display:none;touch-action:none'; cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;display:block'; ov.appendChild(cv); document.body.appendChild(ov); cx = cv.getContext('2d');
    const tap = (e) => { e.preventDefault(); e.stopPropagation(); if (!st) return; if (st.t < 6.6) st.t = 6.6; else if (st.t > 7.1) close(); }; ov.addEventListener('pointerdown', tap); }
  function close() { cancelAnimationFrame(raf); if (ov) ov.style.display = 'none'; const done = st && st.done; st = null; if (done) try { done(); } catch (e) { console.warn('fusing done:', e.message); } }
  function draw(img, x, y, size, alpha, white, rot) { if (alpha <= 0.003) return; cx.save(); cx.translate(x, y); if (rot) cx.rotate(rot); if (white < 1) { cx.globalAlpha = alpha * (1 - white); cx.drawImage(img.c, -size / 2, -size / 2, size, size); } if (white > 0) { cx.globalAlpha = alpha * white; cx.drawImage(img.w, -size / 2, -size / 2, size, size); } cx.restore(); }
  function rays(x, y, r, n, rot, col, a) { if (a <= 0.003) return; cx.save(); cx.translate(x, y); cx.rotate(rot); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const g = cx.createLinearGradient(0, 0, r, 0); g.addColorStop(0, rgb(col, a)); g.addColorStop(1, rgb(col, 0)); cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, 0); const w = TAU / n * 0.28; cx.lineTo(Math.cos(-w) * r, Math.sin(-w) * r); cx.lineTo(Math.cos(w) * r, Math.sin(w) * r); cx.closePath(); cx.fill(); cx.rotate(TAU / n); } cx.restore(); }
  function glow(x, y, r, col, a) { if (a <= 0.003 || r <= 0) return; const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(col, a)); g.addColorStop(1, rgb(col, 0)); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); cx.restore(); }
  function frame(now) { if (!st) return; const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now; st.t += dt; const t = st.t;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = ov.clientWidth, H = ov.clientHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mx = W / 2, my = H * 0.44, S = Math.min(W, H), big = S * 0.9, par = S * 0.56, col = st.col;
    /* the dark, warmed by what is being made */ cx.fillStyle = '#05060b'; cx.fillRect(0, 0, W, H); glow(mx, my, S * 0.95, col, 0.16 + 0.1 * Math.sin(t * 2));
    for (const s of st.stars) { const a = 0.25 + 0.6 * Math.abs(Math.sin(t * s.f + s.p)); cx.fillStyle = `rgba(255,255,255,${a * 0.6})`; cx.fillRect(s.x * W, s.y * H, s.r, s.r); }
    const spin = ease((t - 1.2) / 2.4), meet = ease((t - 3.2) / 0.5), born = t >= 4.0, colour = ease((t - 5.6) / 1.0);
    rays(mx, my, S * 0.9, 14, t * 0.5, col, born ? 0.1 + 0.3 * colour : 0.22 * spin); rays(mx, my, S * 0.7, 9, -t * 0.8, '#ffffff', born ? 0.08 + 0.18 * colour : 0.14 * spin);
    if (!born) {
      /* the stone, hanging and then falling into the middle */ if (st.stone) { const sy = lerp(my - S * 0.48, my, ease((t - 2.2) / 1.2)), sa = 1 - meet, ss = S * 0.07 * (1 + 0.15 * Math.sin(t * 5)); glow(mx, sy, ss * 3.2, st.stoneCol, 0.55 * sa); cx.save(); cx.translate(mx, sy); cx.rotate(t * 1.4); cx.globalAlpha = sa; cx.fillStyle = st.stoneCol; cx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = i % 2 ? ss * 0.72 : ss; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.closePath(); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.55)'; cx.beginPath(); cx.moveTo(-ss * 0.3, -ss * 0.5); cx.lineTo(ss * 0.1, -ss * 0.2); cx.lineTo(-ss * 0.2, ss * 0.1); cx.closePath(); cx.fill(); cx.restore(); }
      /* the parents: standing, then turning about the middle, closer and faster, bleaching to light */ const n = st.pics.length, R = lerp(S * (n === 1 ? 0 : 0.3), 0, ease((t - 1.6) / 2.0)); st.ang += dt * lerp(0, 9, spin * spin);
      st.pics.forEach((p, i) => { const a0 = n === 1 ? 0 : Math.PI + i / n * TAU, a = a0 + st.ang, x = mx + Math.cos(a) * R, y = my + Math.sin(a) * R * 0.42 + Math.sin(t * 2 + i) * 4 * (1 - spin), back = Math.sin(a) < 0 ? 0.86 : 1; p.z = Math.sin(a); p.x = x; p.y = y; p.s = par * back * lerp(1, 0.55, meet) * (n > 2 ? 0.8 : 1); });
      [...st.pics].sort((a, b) => a.z - b.z).forEach(p => { glow(p.x, p.y, p.s * 0.55, p.col, 0.25 + 0.3 * spin); draw(p, p.x, p.y, p.s, ease(t / 0.7) * (1 - meet * 0.9), ease((t - 1.8) / 1.6), 0); });
      /* motes, wound in */ for (const m of st.motes) { m.a += dt * (1.5 + 6 * spin) * m.d; m.r = lerp(m.r0, 0.02, ease((t - 1.0) / 2.6)); const x = mx + Math.cos(m.a) * m.r * S, y = my + Math.sin(m.a) * m.r * S * 0.5; cx.fillStyle = rgb(m.c, 0.85 * ease(t / 1.0) * (1 - meet)); cx.beginPath(); cx.arc(x, y, m.s, 0, TAU); cx.fill(); }
      glow(mx, my, S * (0.08 + 0.5 * meet), '#ffffff', 0.9 * ease((t - 2.6) / 1.0));
    } else {
      const u = t - 4.0; if (!st.cry1) { st.cry1 = true; try { UI.sfx('util'); } catch (e) {} }
      /* rings going out */ for (let i = 0; i < 3; i++) { const q = ((u * 0.55 + i / 3) % 1), a = (1 - q) * (0.5 - 0.3 * colour); if (a > 0.01) { cx.strokeStyle = rgb(i % 2 ? '#ffffff' : col, a); cx.lineWidth = 3 * (1 - q) + 1; cx.beginPath(); cx.ellipse(mx, my, q * S * 0.75, q * S * 0.75 * 0.9, 0, 0, TAU); cx.stroke(); } }
      /* the new shape: beating between small and large while it is still only light, then settling as its colours come */ const beat = u < 1.6 ? 0.72 + 0.28 * Math.abs(Math.sin(u * (4 + u * 5))) : 1, pop = 1 + 0.12 * Math.sin(Math.min(1, colour) * Math.PI), sz = big * beat * pop * ease(u / 0.35);
      glow(mx, my, sz * 0.75, '#ffffff', 0.7 * (1 - colour) + 0.15); glow(mx, my, sz * 0.9, col, 0.5 * colour); draw(st.res, mx, my, sz, 1, 1 - colour, 0);
      if (colour > 0 && !st.cry2) { st.cry2 = true; try { UI.sfx('caught'); } catch (e) {} for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, v = 0.25 + Math.random() * 0.7; st.sparks.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9, life: 0.9 + Math.random() * 0.9, t: 0, c: Math.random() < 0.5 ? col : '#ffffff', s: 1.5 + Math.random() * 3 }); } }
      for (const s of st.sparks) { s.t += dt; if (s.t > s.life) continue; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 0.18 * dt; cx.fillStyle = rgb(s.c, 1 - s.t / s.life); cx.beginPath(); cx.arc(mx + s.x * S, my + s.y * S, s.s, 0, TAU); cx.fill(); }
    }
    /* the white-out where they meet */ { const f = t < 3.6 ? 0 : t < 4.0 ? (t - 3.6) / 0.4 : Math.max(0, 1 - (t - 4.0) / 0.5); if (f > 0) { cx.fillStyle = `rgba(255,255,255,${f})`; cx.fillRect(0, 0, W, H); } }
    /* words */ cx.textAlign = 'center'; cx.textBaseline = 'middle'; const font = (px, wgt) => `${wgt || 800} ${px}px system-ui, -apple-system, sans-serif`;
    if (t < 3.4) { cx.globalAlpha = ease(t / 0.6) * (1 - ease((t - 2.6) / 0.7)); cx.fillStyle = '#dfe7f2'; cx.font = font(Math.max(15, S * 0.042), 700); cx.fillText(st.line1, mx, H * 0.83); cx.globalAlpha = 1; }
    if (t >= 6.6) { const a = ease((t - 6.6) / 0.5); cx.globalAlpha = a; cx.fillStyle = '#ffffff'; cx.font = font(Math.max(22, S * 0.075)); cx.shadowColor = col; cx.shadowBlur = 18; cx.fillText(st.name, mx, H * 0.8); cx.shadowBlur = 0; cx.fillStyle = '#c9d3e0'; cx.font = font(Math.max(13, S * 0.036), 600); wrap(st.line2, mx, H * 0.8 + Math.max(30, S * 0.07), W * 0.86, Math.max(18, S * 0.046)); cx.globalAlpha = a * (0.5 + 0.4 * Math.sin(t * 3)); cx.fillStyle = '#8fa0b5'; cx.font = font(Math.max(12, S * 0.03), 600); cx.fillText('tap to go on', mx, H * 0.95); cx.globalAlpha = 1; }
    if (t > 20) { close(); return; } raf = requestAnimationFrame(frame); }
  function wrap(text, x, y, maxW, lh) { const words = text.split(' '); let line = ''; for (const w of words) { const tl = line ? line + ' ' + w : w; if (cx.measureText(tl).width > maxW && line) { cx.fillText(line, x, y); y += lh; line = w; } else line = tl; } if (line) cx.fillText(line, x, y); }
  /* parents: the Kin that went in. result: the Kin that came out. stone: the element of the stone spent, if one was. evolve: one kind grown up, not two kinds joined */
  function play(o) { try { if (!o || !o.result || !o.result.sp) return false; if (st) close(); if (!ov) build();
      const parents = (o.parents || []).filter(k => k && k.sp).slice(0, 4), names = parents.map(k => KIN.name(k)), rn = KIN.name(o.result), col = colOf(o.result), stoneCol = o.stone && ELEM_COLOR[o.stone] ? ELEM_COLOR[o.stone] : col;
      const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || 'Your Kin';
      st = { t: 0, last: performance.now(), ang: 0, col, stone: !!o.stone, stoneCol, done: o.done || null, sparks: [], cry1: false, cry2: false,
        pics: parents.map(k => Object.assign(pic(k, 256), { col: colOf(k), x: 0, y: 0, s: 0, z: 0 })), res: pic(o.result, 384), name: rn,
        line1: o.evolve || names.length < 2 ? `${list} is changing.` : `The table takes ${list}.`, line2: o.evolve || names.length < 2 ? `${list} grew into ${rn}.` : `${list} became ${rn}.`,
        stars: Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 1.6, f: 0.5 + Math.random() * 2, p: Math.random() * 6 })),
        motes: Array.from({ length: 44 }, (_, i) => ({ a: Math.random() * TAU, r0: 0.28 + Math.random() * 0.3, r: 0.4, d: i % 2 ? 1 : -1, s: 1.5 + Math.random() * 2.5, c: [col, stoneCol, '#ffffff'][i % 3] })) };
      ov.style.display = 'block'; try { UI.sfx('glide'); } catch (e) {} raf = requestAnimationFrame(frame); return true; } catch (e) { console.warn('fusing off:', e.message); st = null; if (ov) ov.style.display = 'none'; return false; } }
  return { play, close, get active() { return !!st; }, get state() { return st; } };
})();
