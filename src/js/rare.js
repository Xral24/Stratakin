'use strict';
/* RARE PIECES (v359). Dude, 25 Dec 2026: "a bit like RuneScape ... cool weapons or armor ... just super rare, like you can only get them once by doing these things. You can't buy them ... you can sell them, but
   you can't buy them back ... if you win 5 of these races, without anybody saying that to you ... then you get this cool ostrich armor ... And it's just like a normal one, it just looks cool. I think we need a lot
   more of these types of things in the game ... Across the moon, Halo, and Earth." And at 22:04: "they should each have like a unique feature when they're on a different planet ... if you win one on Earth, then
   some could have some cool effects on Halo and some on the moon ... the ones that you win on the moon, they do something maybe cool on Halo and Earth, and vice versa. I'm not necessarily saying all of them ...
   you discover it without noticing ... it could be for if you hit a kin with it."

   THE RULES. There is one of each in a game. No shop ever stocks one and nothing drops one. A piece has the numbers of the ordinary piece of its kind (`as`): what is different is how it looks, and it is the only
   armour in the game that shows on you. Nothing in the game says how one is won: no quest, no hint, no line from anybody. You do the thing and it is given, with the unlock card. It can be sold, once, for good.
   And each does one thing of its own on the worlds it was NOT won on, which nothing in the game tells you either: not its description, not the card, not a toast when it happens.

   THE FIRST FIVE (how, and what it does away from home; this comment is the only place either is written down):
     Runner's Silks      Halo   five wins at the Run (not in a row)                     a breastplate   Earth, Moon: a Kin you ride on land runs a fifth faster
     Shrike Helm         Halo   the Duneshrike driven off five yards                    a helm          Earth, Moon: a common or uncommon wild Kin that turns on you is cowed for a moment first
     Dealer's Eyeshade   Halo   Vesh beaten at his table three times running            a hat           Earth, Moon: traders pay a tenth more for what you sell
     The Notched Blade   Earth  Oren the Bow's five duels, to the end of his story      a longsword     Moon, Halo: a wild Kin struck with it bows, and stands where it is for three seconds
     Dock Glass          Moon   the light walked in at three docks                      a sabre         Earth, Halo: in the hand it lights the dark like a torch
   State: G.stats.rare = { got: { key: day }, sold: { key: 1 }, off: { key: 1 } (taken off, for the three that are worn) }. */
const Rare = (() => {
  let G = null, tick = 0, armed = null;
  const P = {
    silks: { id: 'ar_rare_silks', name: 'Runner\'s Silks', home: 'halo', as: 'ar_iron_chest', wear: 'body', col: '#f2efe6', sell: 900, won: 'Five wins at the Run. There is one of these.', desc: 'A yard rider\'s quilted vest in number eleven\'s white, piped in red, with a ruff of Runner feathers at the shoulders. Ketta does not sell them and has never said what one is for.', when: (S) => ((S.races || {}).wins || 0) >= 5 },
    beak: { id: 'ar_rare_beak', name: 'Shrike Helm', home: 'halo', as: 'ar_iron_helm', wear: 'head', col: '#b6ae9c', sell: 900, won: 'Somebody on the worm\'s road left this where you would find it.', desc: 'A cap of old bone with a hooked beak down over the brow and seven quills off the back of it. Whoever made it had seen her close.', when: (S) => (S.shrikeOff || 0) >= 5 },
    shade: { id: 'rare_shade', name: 'Dealer\'s Eyeshade', home: 'halo', wear: 'head', col: '#2f9e55', sell: 400, won: 'Vesh took it off and put it on the table. Then he left.', desc: 'A green shade on a band, worn low. It smells of cards.', when: (S) => ((S.scrap || {}).run || 0) >= 3 },
    notch: { id: 'sw_rare_notch', name: 'The Notched Blade', home: 'earth', as: 'sw_iron_long', col: '#c9d2d8', sell: 1200, won: 'It was standing in the path where Oren bowed.', desc: 'An old longsword with a notch in its left edge, a hand above the guard. Nobody has sharpened the notch out and nobody is going to.', when: (S) => ((S.road || {}).oren || 0) >= 5 },
    glass: { id: 'sw_rare_glass', name: 'Dock Glass', home: 'moon', as: 'sw_iron_sabre', col: '#3a5a8a', sell: 1200, won: 'A length of the old beam, ground to an edge. A Dockmind does not say thank you twice.', desc: 'A sabre of the dark glass a Glide dock is laid with, on a basalt grip. There is a line of light down its edge that was not put there.', when: (S) => (S.beamsLit || 0) >= 3 },
  };
  const BY_ID = {}; for (const k in P) { P[k].key = k; BY_ID[P[k].id] = P[k]; }
  const S = () => { const s = (G.stats.rare = G.stats.rare || {}); s.got = s.got || {}; s.sold = s.sold || {}; s.off = s.off || {}; return s; };
  const away = (q) => !!(G && G.worldId && G.worldId !== q.home);
  const has = (q) => !!(G && G.player && G.player.has(q.id));
  const on = (key) => { const q = P[key]; return !!q && has(q) && !S().off[key]; };
  const hidden = (obj, id, value) => Object.defineProperty(obj, id, { value, enumerable: false, configurable: true, writable: true }); /* found by its name, never listed: so no shop, no drop and no other list in the game can turn one up */
  function init(g) { G = g; tick = 0; armed = null;
    for (const k in P) { const q = P[k];
      if (q.id.startsWith('ar_')) { const a = Combat.ARMOUR[q.as]; hidden(Combat.ARMOUR, q.id, Object.assign({}, a, { id: q.id, name: q.name, rare: k })); hidden(ITEMS, q.id, { name: q.name, col: q.col, keep: true, armour: a.slot, tier: a.tier, rare: k, desc: `${q.desc} Worn, it is ${a.name.toLowerCase().replace(/^iron /, 'an iron ')}: ${a.pts} armour points.` }); }
      else if (q.id.startsWith('sw_')) { const w = Combat.GEAR[q.as]; hidden(Combat.GEAR, q.id, Object.assign({}, w, { id: q.id, name: q.name, col: q.col, rare: k })); hidden(ITEMS, q.id, { name: q.name, col: q.col, melee: true, keep: true, tier: w.tier, rare: k, desc: `${q.desc} In the hand it is ${/^[aeiou]/i.test(w.name) ? 'an' : 'a'} ${w.name.toLowerCase()}: ${w.dmg} damage, reach ${w.reach}. Hold it and tap to swing.` }); if (typeof HOTBAR_ORDER !== 'undefined' && !HOTBAR_ORDER.includes(q.id)) HOTBAR_ORDER.splice(Math.max(1, HOTBAR_ORDER.indexOf('torch') + 1), 0, q.id); }
      else hidden(ITEMS, q.id, { name: q.name, col: q.col, keep: true, rare: k, desc: q.desc }); } }
  /* ---- given ---- */
  function give(key, quiet) { const q = P[key], s = S(); if (!q || s.got[key] || s.sold[key]) return false; s.got[key] = (G.dayCount || 0) + 1; delete s.off[key]; G.player.add(q.id, 1); if (q.wear === 'head') for (const k in P) if (k !== key && P[k].wear === 'head' && has(P[k])) s.off[k] = 1;
    if (!quiet) { UI.sfx('quest'); try { UI.unlock(q.name, q.won, {}); } catch (e) {} try { UI.renderHotbar(); } catch (e) {} } return true; }
  function check() { if (!G || !G.stats) return; const st = G.stats; for (const k in P) { try { if (P[k].when(st)) give(k); } catch (e) {} } }
  function update(dt) { if (!G) return; tick -= dt; if (tick > 0) return; tick = 1.5; if (Battle.active || Dialogue.active() || UI.panelOpen || (typeof Taming !== 'undefined' && Taming.active) || (typeof Cine !== 'undefined' && Cine.active && Cine.active()) || G.paused) return; check(); }
  /* ---- worn, held, sold ---- */
  const worn = () => Object.keys(P).filter(k => P[k].wear && on(k)).map(k => P[k].id);
  function toggle(id) { const q = BY_ID[id], s = S(); if (!q || !q.wear || !has(q)) return false; if (s.off[q.key]) { delete s.off[q.key]; if (q.wear === 'head') for (const k in P) if (k !== q.key && P[k].wear === 'head') s.off[k] = 1; } else s.off[q.key] = 1; UI.sfx('util'); return true; }
  function bagHtml() { const mine = Object.values(P).filter(has); if (!mine.length) return ''; return '<div class="bag-group"><h4>One of a kind</h4>' + mine.map(q => `<div class="bag-row"><div class="ico big" style="${typeof Icons !== 'undefined' ? Icons.style(q.id) : ''}"></div><div class="rinfo"><b>${q.name}</b><div class="small">${ITEMS[q.id].desc}</div></div>${q.wear ? `<button class="btn ghost" data-rare="${q.id}" style="flex:none;margin-left:8px">${on(q.key) ? 'Take off' : 'Put on'}</button>` : ''}</div>`).join('') + '</div>'; }
  const bagKeys = () => Object.values(P).filter(q => q.wear).map(q => q.id);
  const sellValue = (id) => { const q = BY_ID[id]; return q ? q.sell : 0; };
  /* selling one is for good, so the first tap only says so */
  function sell(id) { const q = BY_ID[id]; if (!q || !has(q)) return 0; const now = performance.now(); if (!armed || armed.id !== id || now - armed.t > 8000) { armed = { id, t: now }; UI.toast(`There is one ${q.name} and there will not be another. Tap again to sell it for ◆ ${q.sell}.`, 'bad'); return 0; }
    armed = null; G.player.take(q.id, 1); const s = S(); s.sold[q.key] = 1; G.shards += q.sell; return q.sell; }
  /* ---- what each does away from home (asked by player.js, village.js, wild.js, combat.js, main.js) ---- */
  const rideMul = () => (on('silks') && away(P.silks) ? 1.2 : 1);
  const sellMul = () => (on('shade') && away(P.shade) ? 1.1 : 1);
  function onEngage(e) { if (!e || e._cowed || !on('beak') || !away(P.beak)) return; if (((e.kin && e.kin.sp && e.kin.sp.rarity) || 0) > 1 || e.raider || e.hunter || e.isBoss) return; e._cowed = 1; e.stunT = 2.6; try { Hazards.sparks(e.x, e.y + (e.hover || 0) + e.model.height * e.scale * 0.7, e.z, 7, [0.9, 0.88, 0.8]); } catch (er) {} }
  function onHit(w, e) { if (!w || w.rare !== 'notch' || !e || e._bowed || !away(P.notch) || !e.chase) return; e._bowed = 1; e.stunT = 3.2; try { Hazards.sparks(e.x, e.y + (e.hover || 0) + e.model.height * e.scale * 0.9, e.z, 10, [0.78, 0.9, 1.0]); UI.sfx('gem'); } catch (er) {} }
  const light = () => { const p = G && G.player; return p && p.selected() === P.glass.id && away(P.glass) ? 11 : 0; };
  /* ---- drawn in the hand (held.js) ---- */
  function held(mb, key) { const c = (h) => U.hexToRgb(h);
    if (key === P.notch.id) { const steel = c('#c9d2d8'), edge = c('#eef4f8'), wrap = c('#4a5a6e'), brass = [0.6, 0.55, 0.42];
      mb.tube([[0, -0.32, 0], [0, -0.02, 0]], [0.032, 0.03], wrap, { segs: 6, cap0: 'round', cap1: 'none' }); for (const y of [-0.26, -0.18, -0.1]) mb.tube([[0, y, 0], [0, y + 0.025, 0]], [0.036, 0.036], [wrap[0] * 0.7, wrap[1] * 0.7, wrap[2] * 0.7], { segs: 6, cap0: 'flat', cap1: 'flat' });
      mb.box(-0.14, -0.02, -0.028, 0.14, 0.025, 0.028, brass, 1, false); mb.ball(-0.14, 0.002, 0, 0.03, brass, { n: 1 }); mb.ball(0.14, 0.002, 0, 0.03, brass, { n: 1 });
      /* the blade, with the notch cut out of its left edge a hand above the guard */ mb.plate([[-0.042, 0.025, 0], [0.042, 0.025, 0], [0.034, 0.7, 0], [0, 0.82, 0], [-0.034, 0.7, 0], [-0.04, 0.24, 0], [-0.012, 0.205, 0], [-0.041, 0.17, 0]], 0.013, steel, { edge });
      mb.ball(0, -0.345, 0, 0.04, brass, { n: 1 }); mb.tube([[0, -0.37, 0], [0.03, -0.46, 0.01], [0.02, -0.56, 0]], [0.012, 0.016, 0.004], [0.95, 0.96, 0.98], { segs: 4, cap0: 'none', cap1: 'round' }); return true; }
    if (key === P.glass.id) { const glass = c('#22344e'), lit = [0.62, 0.92, 1.0], basalt = [0.2, 0.2, 0.24];
      mb.tube([[0, -0.3, 0], [0, -0.02, 0]], [0.034, 0.03], basalt, { segs: 6, cap0: 'round', cap1: 'none' }); mb.tube([[-0.09, 0, 0], [0, -0.015, 0], [0.11, 0.03, 0], [0.13, -0.12, 0]], [0.02, 0.026, 0.02, 0.012], basalt, { segs: 5, cap0: 'round', cap1: 'round' }); /* a knuckle bow */
      const B = [], E = []; for (let i = 0; i <= 8; i++) { const t = i / 8, y = 0.02 + t * 0.74, bend = t * t * 0.1, w = 0.038 * (1 - t * 0.75); B.push([-w + bend, y, 0]); E.push([w + bend, y, 0]); }
      mb.plate(B.concat(E.slice().reverse()), 0.014, glass, { edge: glass }); mb.tube(E, E.map((q, i) => 0.008 - i * 0.0006), lit, { segs: 4, cap0: 'none', cap1: 'round', emis: true }); return true; }
    return false; }
  /* ---- drawn on him (avatar.js): H is the figure's own toolbox, head pieces on the head bone, the vest on the body ---- */
  function dress(H, ids) { const hasId = (k) => ids.includes(P[k].id);
    /* the figure: a head 0.29 round about (0, 1.66, 0) with its brows at 1.77 and its face to +z; a body 0.34 round from the hips to the scarf at 1.3 */
    if (hasId('beak')) { H.bone = 1; const bone = '#d5d9d6' /* a cold grey-white: old bone, and not the colour of his own skin in a warm light */, seam = '#8f968f', horn = '#2c2624', blk = '#2a2628', teal = '#2a7a78', red = '#8a2e1e', cere = '#c8962e', eye = '#e6d27a';
      H.blob(-0.33, 1.8, -0.34, 0.33, 2.08, 0.31, 0.95, bone, { n: 3, tap: [1, 0.8] }); H.ring(0, 1.835, -0.01, 0.325, 0.325, 0.022, seam); /* the cap: the top of her skull, sat down to just over his brows, with a rim */
      H.blob(-0.31, 1.4, -0.345, 0.31, 1.9, -0.06, 0.85, bone, { n: 3 }); /* and the back of it, down over the back of his head to the nape: nothing bare shows from behind */
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; H.cone([Math.sin(a) * 0.26, 1.46, -0.2 - Math.cos(a) * 0.12], [Math.sin(a) * 0.5, -0.8, -Math.cos(a) * 0.5], 0.2, 0.06, i % 2 ? '#2a2628' : '#f2ecda', { segs: 5 }); } /* a short ruff of her feathers along its lower edge */
      H.blob(-0.11, 1.86, 0.2, 0.11, 2.02, 0.42, 0.9, cere, { n: 2 }); /* the cere, where the beak grows out of the face */
      H.tube([[0, 1.95, 0.3], [0, 1.96, 0.46], [0, 1.915, 0.59], [0, 1.83, 0.65], [0, 1.76, 0.625]], [0.12, 0.105, 0.08, 0.045, 0.008], horn, { segs: 8, cap0: 'round', cap1: 'round' }); /* the hook: out over his forehead and down, clear of his eyes */
      for (const sd of [-1, 1]) { H.blob(sd * 0.17, 1.86, 0.1, sd * 0.33, 2.0, 0.27, 0.9, red, { n: 2 }); /* bare red skin round her eye */ H.ball(sd * 0.3, 1.935, 0.19, 0.05, eye, { n: 2 }); H.ball(sd * 0.335, 1.935, 0.205, 0.024, '#120a08', { n: 1 });
        H.tube([[sd * 0.33, 2.02, 0.06], [sd * 0.27, 2.03, 0.2], [sd * 0.14, 1.99, 0.31]], [0.035, 0.042, 0.03], blk, { segs: 5, cap0: 'round', cap1: 'round' }); /* the black brow over it, slanting down to the beak */ }
      const AZ = [-0.62, 0.42, -0.22, 0, 0.22, -0.42, 0.62]; for (let i = 0; i < 7; i++) { const az = AZ[i], el = 0.95 - Math.abs(az) * 0.5, L = 0.56 - Math.abs(az) * 0.22, d = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], r0 = [az * 0.2, 2.03, -0.14], Q = (l, w) => [r0[0] + d[0] * l + w * Math.cos(az), r0[1] + d[1] * l, r0[2] + d[2] * l + w * Math.sin(az)];
        H.tube([Q(0, 0), Q(L, 0)], [0.013, 0.007], '#8a8272', { segs: 4, cap0: 'round', cap1: 'round' }); H.plate([Q(L * 0.12, -0.016), Q(L * 0.5, -0.045), Q(L * 0.5, 0.045), Q(L * 0.12, 0.016)], 0.014, '#f2ecda'); H.plate([Q(L * 0.5, -0.045), Q(L * 0.76, -0.058), Q(L * 0.76, 0.058), Q(L * 0.5, 0.045)], 0.014, teal); H.plate([Q(L * 0.76, -0.058), Q(L, 0), Q(L * 0.76, 0.058)], 0.014, blk); } /* the crest: seven quills off the back of the crown, white, a band of teal, a black point */ }
    if (hasId('shade')) { H.bone = 1; const green = '#2f9e55', dark = '#1e6a3a', band = '#3a2a1c'; H.ring(0, 1.845, -0.01, 0.31, 0.31, 0.024, band);
      const N = 10, a0 = -1.2, a1 = 1.2, rI = 0.3, rO = 0.56; for (let i = 0; i < N; i++) { const ta = a0 + (a1 - a0) * i / N, tb = a0 + (a1 - a0) * (i + 1) / N, k = (t) => 1 - Math.pow(Math.abs(t) / 1.2, 2) * 0.42, pa = [Math.sin(ta), Math.cos(ta)], pb = [Math.sin(tb), Math.cos(tb)]; /* the shade: a wide peak out over the eyes, deepest in the middle */
        H.plate([[pa[0] * rI, 1.85, pa[1] * rI], [pb[0] * rI, 1.85, pb[1] * rI], [pb[0] * rO * k(tb), 1.79, pb[1] * rO * k(tb)], [pa[0] * rO * k(ta), 1.79, pa[1] * rO * k(ta)]], 0.014, i % 2 ? green : dark); } }
    if (hasId('silks')) { H.bone = 0; const white = '#f2efe6', quilt = '#cfc9b8', red = '#c0392b', dun = '#c9a672', rust = '#5a3424', ink = '#2a2628';
      H.blob(-0.375, 0.62, -0.365, 0.375, 1.3, 0.365, 0.7, white, { n: 3 }); /* the vest, over his jacket from the hips to the scarf, quilted: three seams round it */ for (const y of [0.8, 0.96, 1.12]) H.ring(0, y, 0, 0.378, 0.368, 0.013, quilt);
      for (const sd of [-1, 1]) H.tube([[sd * 0.085, 1.29, 0.3], [sd * 0.08, 1.05, 0.372], [sd * 0.075, 0.8, 0.372], [sd * 0.07, 0.64, 0.33]], [0.02, 0.02, 0.02, 0.02], red, { segs: 5, cap0: 'round', cap1: 'round' }); /* red piping down the front */
      for (const x of [-0.1, 0.1]) H.plate([[x - 0.03, 1.2, -0.35], [x + 0.03, 1.2, -0.35], [x + 0.03, 0.98, -0.374], [x + 0.03, 0.8, -0.372], [x - 0.03, 0.8, -0.372], [x - 0.03, 0.98, -0.374]], 0.016, ink); /* eleven, on the back */
      for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48, d = [sd * (0.8 + 0.15 * Math.cos(a)), -0.35 + 0.25 * Math.cos(a), Math.sin(a) * 0.75]; H.cone([sd * 0.3, 1.3, Math.sin(a) * 0.2], d, 0.3, 0.075, i % 2 ? rust : dun, { segs: 5 }); } /* the ruff: a fan of Runner feathers off each shoulder */ }
    H.bone = 0; }
  /* ---- the menu's button: all five handed over, to look at. It says that is what it did ---- */
  function designer() { let n = 0; const s = S(); for (const k in P) { delete s.sold[k]; if (!has(P[k])) { delete s.got[k]; if (give(k, true)) n++; } } try { UI.renderHotbar(); } catch (e) {} UI.toast(n ? `Test: the ${n === 5 ? 'five' : n} rare ${n === 1 ? 'piece' : 'pieces'} you did not have are in your bag. The helm, the shade and the silks are under "One of a kind"; the two blades are with your weapons.` : 'Test: you already have all five.', 'good'); }
  return { init, update, check, give, worn, toggle, bagHtml, bagKeys, sellValue, sell, rideMul, sellMul, onEngage, onHit, light, held, dress, designer, P, on, isRare: (id) => !!BY_ID[id] };
})();
