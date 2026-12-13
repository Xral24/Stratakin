/* VEILWISP, the shore's legend (v187, Dude 13 Dec 2026: "one of the kin ... is like invisible in day ... you can only really see it at night, because it's glowing ... when you catch it ... 1 in 3 attacks hit it ... when it's your buddy ... it makes you invisible at some points as well ... but it can't be like all the time").
   There is one in the world. It walks one stretch of shore. By day it is a shimmer you would miss, and all that gives it away is a print lighting in the sand or a ring on still water where nothing is.
   By night it is the brightest thing on the beach. It never notices you, never comes at you and never puts a prompt on the screen: you have to tap it yourself, and then you choose to fight it or to link it.
   Lose to it or let it go and it is gone until the next night. Link it and it is yours for good, and it never comes back.
   As your buddy, tap it and you vanish for twenty seconds: wild Kin, camps and the Garrows' men do not see you. Then it needs three minutes. Attack anything or talk to anyone and it ends at once. */
const Veil = (() => {
  const HIDE_MS = 20000, REST_MS = 180000;
  let ent = null, clueT = 0, restUntil = 0;
  const S = () => { const st = G.stats; if (!st.veil) st.veil = {}; return st.veil; };
  const night = () => (typeof R !== 'undefined' && R.nightOf) ? R.nightOf() : 0;

  /* its stretch of shore: the first beach, out from the start, that runs down into real water. Worked out once from the land's own shape, so it needs no chunks loaded */
  function spot() {
    const s = S(); if (s.x != null) return s; const w = G.world; if (!w || !w.colInfo) return null;
    const o = (typeof Home !== 'undefined' && Home.site && Home.site()) || G.stats.spawnAt || { x: G.player.x, z: G.player.z };
    const a0 = U.hash3(7, 3, 1, (w.seed | 0) + 515) * Math.PI * 2;
    const h = (x, z) => w.colInfo(Math.floor(x), Math.floor(z)).h;
    for (let r = 70; r < 520; r += 6) for (let i = 0; i < 40; i++) { const a = a0 + i / 40 * Math.PI * 2, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; const hh = h(x, z); if (hh < SEA || hh > SEA + 2) continue;
      for (let j = 0; j < 8; j++) { const b = j / 8 * Math.PI * 2, wx = x + Math.cos(b) * 4, wz = z + Math.sin(b) * 4; if (h(wx, wz) < SEA - 1 && h(x + Math.cos(b) * 8, z + Math.sin(b) * 8) < SEA - 1) { s.x = Math.floor(x); s.z = Math.floor(z); s.tx = -Math.sin(b); s.tz = Math.cos(b); return s; } } }
    s.x = Math.floor(o.x + 200); s.z = Math.floor(o.z); s.tx = 1; s.tz = 0; return s; }

  function level() { const ks = (G.kin || []).concat(G.box || []); let m = 8; for (const k of ks) if (k && k.level > m) m = k.level; return Math.round(m + 2); }

  function update(dt) {
    if (G.worldId !== 'earth' || !G.player || !G.world) return; const s = S(); if (s.done) { ent = null; return; }
    if (ent && !Wild.list.includes(ent)) ent = null;
    const sp0 = spot(); if (!sp0) return; const p = G.player; const d = Math.hypot(p.x - sp0.x, p.z - sp0.z);
    if (ent && d > 90) { Wild.remove(ent); ent = null; return; }
    if (!ent) { if (d > 70 || (s.back != null && (G.dayCount || 0) < s.back) || (typeof Battle !== 'undefined' && Battle.active)) return;
      G.world.ensureAround(Math.floor(sp0.x / CH), Math.floor(sp0.z / CH), 1, 99); const gy = G.world.groundY(sp0.x, sp0.z);
      const sp = KIN.dex('earth').find(q => q.veil); if (!sp) return;
      ent = Wild.makeEntity(sp, level(), sp0.x + 0.5, Math.max(gy, SEA) + 1, sp0.z + 0.5, { plain: true, senseR: 0.01 });
      ent.veil = true; ent.calm = true; ent.speed = 0.7; ent.senseR = 0.01;
      ent.patrol = { ax: sp0.x + 0.5 - sp0.tx * 5, az: sp0.z + 0.5 - sp0.tz * 5, bx: sp0.x + 0.5 + sp0.tx * 5, bz: sp0.z + 0.5 + sp0.tz * 5, period: 30, phase: 0 };
      Wild.list.push(ent); ent._lx = ent.x; ent._lz = ent.z; }
    /* by day a shimmer you would miss; it comes up with the dark, like the rest of the glow */
    const n = night(), t = performance.now() / 1000; ent.flareT = Math.max(0, (ent.flareT || 0) - dt); ent.alpha = Math.min(1, 0.05 + 0.04 * Math.sin(t * 2.3) + 0.95 * n * n + ent.flareT); if (ent.alpha > 0.97) ent.alpha = undefined; ent.noShadow = n < 0.5; /* no outline and no shadow while it is see-through: either would give it away */
    /* the one thing that gives it away: where it steps, the sand lights or the water rings */
    clueT -= dt; const moved = Math.hypot(ent.x - (ent._lx || ent.x), ent.z - (ent._lz || ent.z)); ent._lx = ent.x; ent._lz = ent.z;
    if (clueT <= 0 && moved > 0.002 && d < 60) { clueT = 0.55; const b = G.world.getBlock(Math.floor(ent.x), Math.floor(ent.y - 0.4), Math.floor(ent.z)), wet = b === B.WATER || G.world.getBlock(Math.floor(ent.x), Math.floor(ent.y + 0.2), Math.floor(ent.z)) === B.WATER; R.glowPoint(ent.x, ent.z, wet ? 2 : 3); }
  }

  /* you tapped it: nothing came up on its own, so now the choice is yours */
  function ask(e) {
    if (document.getElementById('veilask') || (typeof Battle !== 'undefined' && Battle.active)) return; const s = S();
    /* the first time: it lets you see it, properly, in a film of its own. After that it flares for a moment, right there on the sand, and waits */
    if (!s.met && typeof HatchFilm !== 'undefined' && HatchFilm.veilMeet) { s.met = true; HatchFilm.veilMeet({ sp: e.kin.sp, night: night() > 0.5, done: () => choose(e) }); return; }
    e.flareT = 1.6; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; R.glowPoint(e.x + Math.cos(a) * 1.4, e.z + Math.sin(a) * 1.4, 3); } R.glowPoint(e.x, e.z, 2); UI.sfx && UI.sfx('gift'); setTimeout(() => choose(e), 700); }
  function choose(e) {
    if (document.getElementById('veilask') || (typeof Battle !== 'undefined' && Battle.active) || !Wild.list.includes(e)) return;
    const el = document.createElement('div'); el.id = 'veilask'; el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:80;display:flex;flex-direction:column;align-items:center;gap:12px;background:linear-gradient(transparent,rgba(4,8,16,.86) 22%);color:#e8f8ff;font:600 17px/1.35 Georgia,serif;text-align:center;padding:60px 20px 34px';
    el.innerHTML = `<div style="max-width:24em;margin-bottom:4px">${night() > 0.5 ? 'It is lit from the inside, and it has not run.' : 'Your hand goes through the air where it should be. It is there.'}</div>`;
    const close = () => { el.remove(); G.player.frozen = false; };
    for (const [label, f] of [['Fight it', 'fight'], ['Link it', 'link'], ['Leave it', 'leave']]) { const bt = document.createElement('button'); bt.textContent = label; bt.style.cssText = 'font:700 17px Georgia,serif;padding:14px 22px;min-width:15em;border-radius:12px;border:1px solid #8fe6ff;background:#0e1c2c;color:#e8f8ff';
      bt.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); close(); if (!Wild.list.includes(e)) return;
        if (f === 'fight') { if (!G.kin.some(k => k.hp > 0)) { UI.toast('Your Kin are all down.', 'bad'); return; } Battle.start(e, true); }
        else if (f === 'link') { const no = Battle.cantLink(e); if (no) { UI.toast(no + '.'); return; } if (!G.player.has('snare') && !G.player.has('snare2')) { UI.toast('No cartridges.'); return; } Battle.start(e, true, { stealth: true }); } });
      el.appendChild(bt); }
    document.body.appendChild(el); G.player.frozen = true; }

  function fightEnd(result, e) { const s = S(); if (e !== ent && !e.veil) return;
    if (result === 'caught') { s.done = true; ent = null; const sp = e.kin.sp, x = e.x, z = e.z;
      setTimeout(() => { const lightShore = () => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 2 + (i % 4) * 2.5; R.glowPoint(x + Math.cos(a) * r, z + Math.sin(a) * r, i % 2 ? 2 : 3); } };
        if (typeof HatchFilm !== 'undefined' && HatchFilm.veilCaught) HatchFilm.veilCaught({ sp, done: lightShore }); else lightShore(); }, 600); return; }
    s.back = (G.dayCount || 0) + 1; Wild.remove(e); ent = null; setTimeout(() => UI.toast('It is gone. Not run off: just gone.'), 1800); }

  /* as your buddy: tap it and you are not there */
  function hidden() { return !!(G.veilHide && G.veilHide > performance.now()); }
  function vanish(k) { const now = performance.now();
    if (hidden()) { UI.toast(`${KIN.name(k)} is already keeping you hidden.`); return; }
    if (now < restUntil) { UI.toast(`${KIN.name(k)} is dim. It needs ${Math.ceil((restUntil - now) / 60000)} more minute${restUntil - now > 60000 ? 's' : ''}.`); return; }
    G.veilHide = now + HIDE_MS; restUntil = now + REST_MS; G.repelUntil = Math.max(G.repelUntil || 0, G.veilHide); G.shadowUntil = G.veilHide; G.shadowFor = HIDE_MS; UI.sfx && UI.sfx('gift'); UI.toast(`${KIN.name(k)} folds the light round you. Nothing can see you. Attack or talk and it ends.`, 'good'); }
  function breakOff() { if (!hidden()) return; restUntil = performance.now() + REST_MS - HIDE_MS; G.veilHide = 0; G.repelUntil = Math.min(G.repelUntil || 0, performance.now()); G.shadowUntil = 0; UI.toast('You are seen again.'); }

  return { update, ask, fightEnd, vanish, hidden, breakOff, spot, get entity() { return ent; } };
})();
