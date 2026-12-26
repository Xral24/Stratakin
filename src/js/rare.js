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
   THE SECOND FIVE (v360; the same rules. Three of them are weapons that are not swords. The looks were drawn on Higgsfield first and then built here by hand):
     Hartshorn Bow       Earth  ten clean shots from twenty blocks or more              a bow           Moon, Halo: a Kin that has not seen you, hit with an arrow from it, does not come for you
     Heartwood Axe       Earth  forty trees felled                                      a bearded axe   Moon, Halo: a wild Kin struck with it is thrown back two blocks and reels
     The Gong            Earth  fifteen blows parried with a shield                     a round shield  Moon, Halo: a parry with it rings, and everything coming for you within nine blocks reels
     Wellhand's Boots    Moon   the Heart Run in gold                                   boots           Earth, Halo: a fall has to be seven blocks longer before it hurts
     Crag Sheet          Moon   forty seconds under the wing in one fall                a cape          Earth, Halo: the glider sinks a good quarter slower
   State: G.stats.rare = { got: { key: day }, sold: { key: 1 }, off: { key: 1 } (taken off, for the ones that are worn or carried) }.
   Counts kept for these alone: G.stats.rareN = { clean, felled, parry }, each counted on Earth only. */
const Rare = (() => {
  let G = null, tick = 0, armed = null;
  const P = {
    silks: { id: 'ar_rare_silks', name: 'Runner\'s Silks', home: 'halo', as: 'ar_iron_chest', wear: 'body', col: '#f2efe6', sell: 900, won: 'Five wins at the Run. There is one of these.', desc: 'A yard rider\'s quilted vest in number eleven\'s white, piped in red, with a ruff of Runner feathers at the shoulders. Ketta does not sell them and has never said what one is for.', when: (S) => ((S.races || {}).wins || 0) >= 5 },
    beak: { id: 'ar_rare_beak', name: 'Shrike Helm', home: 'halo', as: 'ar_iron_helm', wear: 'head', col: '#b6ae9c', sell: 900, won: 'Somebody on the worm\'s road left this where you would find it.', desc: 'A cap of old bone with a hooked beak down over the brow and seven quills off the back of it. Whoever made it had seen her close.', when: (S) => (S.shrikeOff || 0) >= 5 },
    shade: { id: 'rare_shade', name: 'Dealer\'s Eyeshade', home: 'halo', wear: 'head', col: '#2f9e55', sell: 400, won: 'Vesh took it off and put it on the table. Then he left.', desc: 'A green shade on a band, worn low. It smells of cards.', when: (S) => ((S.scrap || {}).run || 0) >= 3 },
    notch: { id: 'sw_rare_notch', name: 'The Notched Blade', home: 'earth', as: 'sw_iron_long', col: '#c9d2d8', sell: 1200, won: 'It was standing in the path where Oren bowed.', desc: 'An old longsword with a notch in its left edge, a hand above the guard. Nobody has sharpened the notch out and nobody is going to.', when: (S) => ((S.road || {}).oren || 0) >= 5 },
    glass: { id: 'sw_rare_glass', name: 'Dock Glass', home: 'moon', as: 'sw_iron_sabre', col: '#3a5a8a', sell: 1200, won: 'A length of the old beam, ground to an edge. A Dockmind does not say thank you twice.', desc: 'A sabre of the dark glass a Glide dock is laid with, on a basalt grip. There is a line of light down its edge that was not put there.', when: (S) => (S.beamsLit || 0) >= 3 },
    bow: { id: 'bow_rare_hart', name: 'Hartshorn Bow', home: 'earth', as: 'bow', col: '#e2c98a', sell: 1000, won: 'A bow with antler at its tips, left strung where you could not miss it. Somebody has been watching you shoot.', desc: 'A longbow of pale yew with a hart\'s antler at each tip, the grip bound in green cord and a feather tied under it.', when: (S) => ((S.rareN || {}).clean || 0) >= 10 },
    axe: { id: 'ax_rare_heart', name: 'Heartwood Axe', home: 'earth', as: 'ax_iron_bearded', col: '#8a4630', sell: 1200, won: 'It was standing in the stump when the tree went over. You did not put it there.', desc: 'A bearded axe on a haft of red heartwood. A twig with two leaves has grown out of the haft under the head, and cutting it off does no good.', when: (S) => ((S.rareN || {}).felled || 0) >= 40 },
    gong: { id: 'sh_rare_gong', name: 'The Gong', home: 'earth', as: 'sh_iron_round', wear: 'sling', col: '#b0703c', sell: 1000, won: 'The blow rang, and went on ringing. When it stopped this was lying at your feet.', desc: 'A round shield of beaten bronze with a boss like a temple gong\'s, two rings round it and one bright scar across. It has been hit a great many times and it is still round.', when: (S) => ((S.rareN || {}).parry || 0) >= 15 },
    boots: { id: 'ar_rare_boots', name: 'Wellhand\'s Boots', home: 'moon', as: 'ar_iron_boots', wear: 'feet', col: '#c2c5cb', sell: 900, won: 'Teth ran the relay in these, once. She says nobody has brought a heart in that hot since.', desc: 'Relay boots from the Starwell: a pale shell over dark cloth, a seam of well-light round the sole and a fin at each heel.', when: (S) => ((S.side || {}).run || {}).tier === 0 },
    sheet: { id: 'rare_sheet', name: 'Crag Sheet', home: 'moon', wear: 'back', col: '#a9bfd6', sell: 500, won: 'The children on the crags stopped counting at forty. One of them left you her sheet.', desc: 'A child\'s glider sheet from the needle crags, quilted, with a loop at each corner and a hem that still holds a little light. It ties at the throat.', when: (S) => ((S.side || {}).hang || 0) >= 40 },
  };
  const BY_ID = {}; for (const k in P) { P[k].key = k; BY_ID[P[k].id] = P[k]; }
  const S = () => { const s = (G.stats.rare = G.stats.rare || {}); s.got = s.got || {}; s.sold = s.sold || {}; s.off = s.off || {}; return s; };
  const away = (q) => !!(G && G.worldId && G.worldId !== q.home);
  const has = (q) => !!(G && G.player && G.player.has(q.id));
  const on = (key) => { const q = P[key]; return !!q && has(q) && !S().off[key]; };
  const hidden = (obj, id, value) => Object.defineProperty(obj, id, { value, enumerable: false, configurable: true, writable: true }); /* found by its name, never listed: so no shop, no drop and no other list in the game can turn one up */
  function init(g) { G = g; tick = 0; armed = null; const an = (n) => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n.toLowerCase(), bar = (id, after) => { if (typeof HOTBAR_ORDER !== 'undefined' && !HOTBAR_ORDER.includes(id)) HOTBAR_ORDER.splice(Math.max(1, HOTBAR_ORDER.indexOf(after) + 1), 0, id); };
    for (const k in P) { const q = P[k];
      if (q.id.startsWith('ar_')) { const a = Combat.ARMOUR[q.as]; hidden(Combat.ARMOUR, q.id, Object.assign({}, a, { id: q.id, name: q.name, rare: k })); hidden(ITEMS, q.id, { name: q.name, col: q.col, keep: true, armour: a.slot, tier: a.tier, rare: k, desc: `${q.desc} Worn, ${a.slot === 'boots' || a.slot === 'legs' ? 'they are ' + a.name.toLowerCase() : 'it is ' + an(a.name)}: ${a.pts} armour points.` }); }
      else if (q.id.startsWith('sw_') || q.id.startsWith('ax_')) { const w = Combat.GEAR[q.as]; hidden(Combat.GEAR, q.id, Object.assign({}, w, { id: q.id, name: q.name, col: q.col, rare: k })); hidden(ITEMS, q.id, { name: q.name, col: q.col, melee: true, keep: true, tier: w.tier, rare: k, desc: `${q.desc} In the hand it is ${an(w.name)}: ${w.dmg} damage, reach ${w.reach}${w.kind === 'axe' ? ', a wide arc, and it chops wood' : ''}. Hold it and tap to swing.` }); bar(q.id, 'torch'); }
      else if (q.id.startsWith('sh_')) { const w = Combat.GEAR[q.as]; hidden(Combat.GEAR, q.id, Object.assign({}, w, { id: q.id, name: q.name, col: q.col, rare: k })); hidden(ITEMS, q.id, { name: q.name, col: q.col, shield: true, keep: true, tier: w.tier, rare: k, desc: `${q.desc} Carried, it is the shield you raise, and it is ${an(w.name)}: it takes ${Math.round(w.block * 100)}% of a blow.` }); }
      else if (q.id.startsWith('bow_')) { Combat.BOWS[q.id] = Object.assign({}, Combat.BOWS[q.as], { rare: k }); hidden(ITEMS, q.id, { name: q.name, col: q.col, keep: true, bow: true, rare: k, desc: `${q.desc} It draws as the Bow does and takes the same arrows.` }); bar(q.id, 'bow'); }
      else hidden(ITEMS, q.id, { name: q.name, col: q.col, keep: true, rare: k, desc: q.desc }); } }
  /* ---- given ---- */
  function give(key, quiet) { const q = P[key], s = S(); if (!q || s.got[key] || s.sold[key]) return false; s.got[key] = (G.dayCount || 0) + 1; delete s.off[key]; G.player.add(q.id, 1); if (q.wear === 'head') for (const k in P) if (k !== key && P[k].wear === 'head' && has(P[k])) s.off[k] = 1;
    if (q.wear === 'sling') { const mine = Combat.GEAR[q.id]; for (const k of G.player.inv.keys()) { const o = Combat.GEAR[k]; if (o && o.kind === 'shield' && !o.rare && o.block > mine.block) { s.off[key] = 1; break; } } } /* he already carries a better shield: this one waits in the bag until he chooses it, so that what he blocks with never gets worse behind his back */
    if (!quiet) { UI.sfx('quest'); try { UI.unlock(q.name, q.won, {}); } catch (e) {} try { UI.renderHotbar(); } catch (e) {} } return true; }
  function check() { if (!G || !G.stats) return; const st = G.stats; for (const k in P) { try { if (P[k].when(st)) give(k); } catch (e) {} } }
  function update(dt) { if (!G) return; tick -= dt; if (tick > 0) return; tick = 1.5; if (Battle.active || Dialogue.active() || UI.panelOpen || (typeof Taming !== 'undefined' && Taming.active) || (typeof Cine !== 'undefined' && Cine.active && Cine.active()) || G.paused) return; check(); }
  /* ---- worn, held, sold ---- */
  const worn = () => Object.keys(P).filter(k => P[k].wear && on(k)).map(k => P[k].id);
  function toggle(id) { const q = BY_ID[id], s = S(); if (!q || !q.wear || !has(q)) return false; if (s.off[q.key]) { delete s.off[q.key]; if (q.wear === 'head') for (const k in P) if (k !== q.key && P[k].wear === 'head') s.off[k] = 1; } else s.off[q.key] = 1; UI.sfx('util'); return true; }
  function bagHtml() { const mine = Object.values(P).filter(has); if (!mine.length) return ''; return '<div class="bag-group"><h4>One of a kind</h4>' + mine.map(q => `<div class="bag-row"><div class="ico big" style="${typeof Icons !== 'undefined' ? Icons.style(q.id) : ''}"></div><div class="rinfo"><b>${q.name}</b><div class="small">${ITEMS[q.id].desc}</div></div>${q.wear ? `<button class="btn ghost" data-rare="${q.id}" style="flex:none;margin-left:8px">${q.wear === 'sling' ? (on(q.key) ? 'Leave it' : 'Carry it') : on(q.key) ? 'Take off' : 'Put on'}</button>` : ''}</div>`).join('') + '</div>'; }
  const bagKeys = () => Object.values(P).filter(q => q.wear).map(q => q.id);
  const sellValue = (id) => { const q = BY_ID[id]; return q ? q.sell : 0; };
  /* selling one is for good, so the first tap only says so */
  function sell(id) { const q = BY_ID[id]; if (!q || !has(q)) return 0; const now = performance.now(); if (!armed || armed.id !== id || now - armed.t > 8000) { armed = { id, t: now }; UI.toast(`There is one ${q.name} and there will not be another. Tap again to sell it for ◆ ${q.sell}.`, 'bad'); return 0; }
    armed = null; G.player.take(q.id, 1); const s = S(); s.sold[q.key] = 1; G.shards += q.sell; return q.sell; }
  /* ---- what each does away from home (asked by player.js, village.js, wild.js, combat.js, main.js) ---- */
  const rideMul = () => (on('silks') && away(P.silks) ? 1.2 : 1);
  const sellMul = () => (on('shade') && away(P.shade) ? 1.1 : 1);
  function onEngage(e) { if (!e || e._cowed || !on('beak') || !away(P.beak)) return; if (((e.kin && e.kin.sp && e.kin.sp.rarity) || 0) > 1 || e.raider || e.hunter || e.isBoss) return; e._cowed = 1; e.stunT = 2.6; try { Hazards.sparks(e.x, e.y + (e.hover || 0) + e.model.height * e.scale * 0.7, e.z, 7, [0.9, 0.88, 0.8]); } catch (er) {} }
  function onHit(w, e) { if (!w || !e) return;
    if (w.rare === 'axe') { if (!away(P.axe) || e.isBoss || e.dazed > 0 || (e.model.radius || 0.6) * e.scale >= 1.3) return; const p = G.player, dx = e.x - p.x, dz = e.z - p.z, L = Math.hypot(dx, dz) || 1, wd = G.world, solid = (x, y, z) => { const b = wd.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)); return !!(b && BLOCKS[b] && BLOCKS[b].solid); }; const rr = Math.min(0.7, (e.model.radius || 0.6) * e.scale); let n = 0;
      for (; n < 6; n++) { const nx = e.x + dx / L * 0.35, nz = e.z + dz / L * 0.35, ex = nx + dx / L * rr, ez = nz + dz / L * rr; if (solid(ex, e.y + 0.4, ez) || solid(ex, e.y + 1.3, ez) || !solid(nx, e.y - 0.6, nz)) break; e.x = nx; e.z = nz; } /* walked back a step at a time on its own level: its far side never into a wall, and its feet never off a ledge */
      if (n) { e.stunT = Math.max(e.stunT || 0, 0.8); try { Hazards.sparks(e.x, e.y + 0.4, e.z, 6, [0.5, 0.72, 0.32]); } catch (er) {} } return; }
    if (w.rare !== 'notch' || e._bowed || !away(P.notch) || !e.chase) return; e._bowed = 1; e.stunT = 3.2; try { Hazards.sparks(e.x, e.y + (e.hover || 0) + e.model.height * e.scale * 0.9, e.z, 10, [0.78, 0.9, 1.0]); UI.sfx('gem'); } catch (er) {} }
  const light = () => { const p = G && G.player; return p && p.selected() === P.glass.id && away(P.glass) ? 11 : 0; };
  /* ---- the second five (asked by main.js, felling.js, combat.js, player.js, avatar.js) ---- */
  const count = (what) => { const n = (G.stats.rareN = G.stats.rareN || {}); n[what] = (n[what] || 0) + 1; };
  /* an arrow has landed on a Kin that had not seen you. A long one on Earth is counted. The answer says whether this bow leaves the Kin none the wiser */
  function cleanShot(bowId, dist, e) { if (G.worldId === 'earth' && dist >= 20) count('clean'); return bowId === P.bow.id && has(P.bow) && away(P.bow) && !(e && (e.raider || e.hunter || e.isBoss)); }
  function felled(height, blocks) { if (G.worldId === 'earth' && height >= 3 && blocks >= 6) count('felled'); } /* a tree, not a log somebody stood on end */
  const shield = () => (on('gong') ? P.gong.id : null); /* carried, it is the one he raises */
  function onParry(sh) { if (G.worldId === 'earth') count('parry'); if (!sh || sh.rare !== 'gong' || !away(P.gong)) return; const p = G.player;
    setTimeout(() => { try { UI.sfx('gong'); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; Hazards.sparks(p.x + Math.sin(a) * 1.4, p.y + 1.0, p.z + Math.cos(a) * 1.4, 3, [0.96, 0.74, 0.42], 3); }
      for (const e of Wild.list) if (e.chase && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) < 9) { e.stunT = Math.max(e.stunT || 0, 2.6); e.hitT = 0.3; }
      for (const f of Combat.foeList()) if (f.state !== 'down' && !f.fixed && Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z) < 9) { f.state = 'stun'; f.t = 2.4; } } catch (er) {} }, 40); } /* a moment after the blow, so that it is the last word on how long each of them reels */
  const fallEase = () => (on('boots') && away(P.boots) ? 7 : 0);
  const sinkMul = () => (on('sheet') && away(P.sheet) ? 0.72 : 1);
  const shown = () => { const p = G && G.player; if (!p) return []; const sel = p.selected ? p.selected() : null, up = !!(p.blocking || (sel && String(sel).startsWith('sh_'))); return worn().filter(id => !(up && id === P.gong.id)); }; /* what shows on him: all that is worn, though not the shield on his back while it is on his arm */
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
    if (key === P.bow.id) { const yew = '#e2c98a', horn = '#f1ecde', sinew = '#d8d0bc', cordA = '#6f8a45', cordB = '#586f36', fea = '#8a5236', feaD = '#6e3f28', white = '#f3ecdc';
      /* the stave is in his fist at the grip, its belly away from him and the string a hand behind it: two limbs with a knuckle either side of the grip */
      mb.tube([[-0.105, -0.56, 0], [-0.05, -0.44, 0], [0.0, -0.3, 0], [0.022, -0.16, 0], [0.0, 0, 0], [0.022, 0.16, 0], [0.0, 0.3, 0], [-0.05, 0.44, 0], [-0.105, 0.56, 0]], [0.016, 0.021, 0.026, 0.034, 0.027, 0.034, 0.026, 0.021, 0.016], yew, { segs: 7, cap0: 'round', cap1: 'round' });
      for (const s of [-1, 1]) { mb.tube([[-0.105, s * 0.555, 0], [-0.117, s * 0.61, 0], [-0.1, s * 0.665, 0], [-0.062, s * 0.705, 0]], [0.019, 0.018, 0.013, 0.004], horn, { segs: 6, cap0: 'round', cap1: 'round' }); /* a tine of antler at each tip, hooked away from him */
        mb.tube([[-0.098, s * 0.53, 0], [-0.108, s * 0.565, 0]], [0.024, 0.024], sinew, { segs: 6, cap0: 'flat', cap1: 'flat' }); }
      mb.tube([[-0.12, -0.572, 0], [-0.12, 0.572, 0]], [0.0045, 0.0045], white, { segs: 3, cap0: 'none', cap1: 'none' }); /* the string */
      for (let i = 0; i < 6; i++) { const y = -0.075 + i * 0.03; mb.tube([[0, y - 0.013, 0], [0, y + 0.013, 0]], [0.033, 0.033], i % 2 ? cordB : cordA, { segs: 7, cap0: 'round', cap1: 'round' }); } /* green cord round the grip */
      mb.tube([[0.0, -0.095, 0.03], [-0.012, -0.135, 0.036], [-0.02, -0.175, 0.036]], [0.005, 0.004, 0.004], '#4a3018', { segs: 3, cap0: 'none', cap1: 'none' }); /* a thong, and the feather on it */
      mb.plate([[-0.02, -0.17, 0.036], [0.014, -0.22, 0.036], [0.006, -0.31, 0.036], [-0.03, -0.365, 0.036], [-0.064, -0.3, 0.036], [-0.054, -0.21, 0.036]], 0.009, fea, { edge: feaD });
      for (const [y, k] of [[-0.25, 1], [-0.3, 0.8]]) for (const s of [-1, 1]) mb.plate([[-0.024 + s * 0.03 * k, y + 0.02, 0.036], [-0.024, y, 0.036], [-0.024, y - 0.018, 0.036], [-0.024 + s * 0.03 * k, y + 0.002, 0.036]], 0.0125, white); /* two white bars across it */
      return true; }
    if (key === P.axe.id) { const wood = '#8a4630', woodD = '#6e3524', sap = '#d9b38a', iron = '#54575c', ironD = '#3f4246', edge = '#cfd6da', cordA = '#6f9a3c', cordB = '#587d2e', leafA = '#5fae3a', leafB = '#7cc24a';
      mb.tube([[0.03, -0.5, 0], [0.004, -0.2, 0], [-0.012, 0.1, 0], [0.0, 0.415, 0]], [0.047, 0.037, 0.034, 0.036], wood, { segs: 8, cap0: 'round', cap1: 'round' }); /* the haft: red heartwood with a slow curve in it, thick at the butt */
      mb.tube([[0.031, -0.505, 0], [0.034, -0.535, 0]], [0.05, 0.044], woodD, { segs: 8, cap0: 'flat', cap1: 'flat' }); mb.blob(0.008, -0.552, -0.026, 0.06, -0.532, 0.026, 1, sap, { n: 1 }); /* the butt, and the pale end grain */
      mb.plate([[-0.062, 0.412, 0], [0.078, 0.402, 0], [0.078, 0.25, 0], [-0.062, 0.244, 0]], 0.088, ironD); /* the eye and the poll */
      mb.plate([[-0.06, 0.415, 0], [-0.06, 0.25, 0], [-0.14, 0.205, 0], [-0.2, 0.12, 0], [-0.265, 0.045, 0], [-0.32, 0.16, 0], [-0.338, 0.3, 0], [-0.31, 0.445, 0], [-0.2, 0.42, 0]], 0.04, iron, { edge: ironD }); /* the bit, with its beard hooked down */
      for (const q of [[[-0.265, 0.045], [-0.32, 0.16], [-0.293, 0.17], [-0.252, 0.078]], [[-0.32, 0.16], [-0.338, 0.3], [-0.309, 0.3], [-0.293, 0.17]], [[-0.338, 0.3], [-0.31, 0.445], [-0.284, 0.428], [-0.309, 0.3]]]) mb.plate(q.map(v => [v[0], v[1], 0]), 0.043, edge); /* the ground edge */
      for (let i = 0; i < 3; i++) mb.tube([[-0.006, 0.158 + i * 0.027, 0], [-0.006, 0.18 + i * 0.027, 0]], [0.047, 0.047], i % 2 ? cordB : cordA, { segs: 8, cap0: 'round', cap1: 'round' }); /* green cord under the head */
      mb.tube([[0.02, 0.08, 0.006], [0.065, 0.125, 0.012], [0.098, 0.185, 0.012]], [0.013, 0.01, 0.006], woodD, { segs: 5, cap0: 'round', cap1: 'round' }); /* the twig, and its two leaves */
      mb.plate([[0.096, 0.18, 0.012], [0.142, 0.21, 0.012], [0.16, 0.3, 0.012], [0.112, 0.262, 0.012]], 0.012, leafB, { edge: leafA }); mb.plate([[0.07, 0.128, 0.012], [0.13, 0.152, 0.012], [0.2, 0.128, 0.012], [0.136, 0.104, 0.012]], 0.012, leafA, { edge: leafB });
      return true; }
    if (key === P.gong.id) { gongShape(mb, 0, -0.02, 0, 1, 1); return true; }
    return false; }
  /* the Gong is built once for the two places it is seen: on his arm (f = 1, its face to +z) and slung on his back (f = -1, turned right round). b is whichever toolbox is building, the hand's or the figure's: they take the same shapes */
  function gongShape(b, cx, cy, cz, s, f) { const T = (x, y, z) => [cx + f * x * s, cy + y * s, cz + f * z * s], br = '#b0703c', dk = '#8a5229', hi = '#d39a5e', R = 0.33, lo = (a, c) => Math.min(a, c), up = (a, c) => Math.max(a, c);
    const circle = (r, z, n) => { const pts = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; pts.push(T(Math.cos(a) * r, Math.sin(a) * r, z)); } return pts; };
    { const za = cz - f * 0.03 * s, zb = cz + f * 0.038 * s; b.blob(cx - R * s, cy - R * s, lo(za, zb), cx + R * s, cy + R * s, up(za, zb), 1, br, { n: 3 }); } /* the plate: a shallow lens of bronze */
    { const pts = circle(R, 0.004, 18); b.tube(pts, pts.map(() => 0.036 * s), dk, { segs: 6, cap0: 'none', cap1: 'none' }); } /* a rolled rim */
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832, q = T(Math.cos(a) * R, Math.sin(a) * R, 0.036); b.ball(q[0], q[1], q[2], 0.027 * s, hi, { n: 2 }); } /* eight studs in it */
    for (const [r, z] of [[0.245, 0.03], [0.17, 0.037]]) { const pts = circle(r, z, 16); b.tube(pts, pts.map(() => 0.014 * s), hi, { segs: 4, cap0: 'none', cap1: 'none' }); } /* two rings beaten round the boss */
    { const q = T(0, 0, 0.03), za = q[2] - f * 0.05 * s, zb = q[2] + f * 0.078 * s; b.blob(q[0] - 0.105 * s, q[1] - 0.105 * s, lo(za, zb), q[0] + 0.105 * s, q[1] + 0.105 * s, up(za, zb), 1, hi, { n: 3 }); } /* the boss */
    b.tube([T(-0.05, -0.13, 0.055), T(0.0, -0.06, 0.096), T(0.06, 0.02, 0.104), T(0.13, 0.1, 0.055), T(0.17, 0.15, 0.04)], [0.004, 0.009, 0.01, 0.007, 0.003].map(r => r * s), '#f6dcae', { segs: 4, cap0: 'round', cap1: 'round' }); /* the scar across it, still bright */
    for (const x of [-0.1, 0.1]) b.tube([T(x, 0.13, -0.025), T(x, 0.05, -0.085), T(x, -0.06, -0.085), T(x, -0.14, -0.025)], [0.022, 0.024, 0.024, 0.022].map(r => r * s), '#5a3a22', { segs: 5, cap0: 'round', cap1: 'round' }); /* two straps behind, for the arm */ }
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
    if (hasId('boots')) { const shell = '#8f9bb0', shell2 = '#b6c1d2', cloth = '#2f3f6e', cloth2 = '#26335a', glow = '#6fe6ff';
      /* his own feet: a shin 0.13 round about x = 0.17 from the ground to the knee, a cuff at 0.35, a foot out to z = 0.3. These go over all of it, each on its own shin so that it walks with him */
      for (const sd of [-1, 1]) { H.bone = sd < 0 ? 6 : 9; const X = sd * 0.17;
        H.tube([[X, 0.16, 0], [X, 0.33, 0], [X, 0.5, 0]], [0.166, 0.168, 0.172], cloth, { segs: 9, cap0: 'none', cap1: 'none' }); H.ring(X, 0.5, 0, 0.17, 0.17, 0.022, cloth2); /* the dark cloth leg, rolled at the top */
        H.ring(X, 0.435, 0, 0.177, 0.177, 0.013, glow, { emis: true }); /* a ring of well-light under the roll */
        H.blob(X - 0.158, 0.03, -0.15, X + 0.158, 0.21, 0.31, 0.8, cloth, { n: 2 }); /* the foot */
        H.blob(X - 0.172, -0.012, -0.185, X + 0.172, 0.075, 0.345, 0.55, shell2, { n: 2 }); /* a thick pale sole */
        { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.2832; pts.push([X + Math.cos(a) * 0.175, 0.083, 0.08 + Math.sin(a) * 0.268]); } H.tube(pts, pts.map(() => 0.012), glow, { segs: 4, cap0: 'none', cap1: 'none', emis: true }); } /* the seam of light round it */
        H.blob(X - 0.166, 0.04, 0.215, X + 0.166, 0.19, 0.342, 0.9, shell, { n: 2 }); /* the toe cap */
        H.blob(X - 0.169, 0.04, -0.182, X + 0.169, 0.28, -0.03, 0.8, shell, { n: 2 }); /* the heel cup */
        H.blob(X - 0.17, 0.09, 0.085, X + 0.17, 0.238, 0.222, 0.85, shell2, { n: 2 }); /* a plate of shell over the instep, lying on the foot */
        H.tube([[X + sd * 0.07, 0.27, -0.11], [X + sd * 0.115, 0.36, -0.2], [X + sd * 0.135, 0.43, -0.31]], [0.052, 0.036, 0.004], shell2, { segs: 6, cap0: 'round', cap1: 'round' }); /* the fin at the heel: it grows out of the heel cup and sweeps back */ } H.bone = 0; }
    /* his body is not round: from the front it is 0.25 to 0.34 wide each side of the middle, but only 0.17 to 0.24 deep. These are its half-widths and half-depths by height, for anything that has to lie on it */
    const BODY = [[0.525, 0.326, 0.236], [0.63, 0.299, 0.215], [0.777, 0.268, 0.189], [0.945, 0.252, 0.173], [1.134, 0.331, 0.205], [1.281, 0.341, 0.205], [1.344, 0.273, 0.168]];
    const girth = (y) => { let i = 0; while (i < BODY.length - 2 && y > BODY[i + 1][0]) i++; const p = BODY[i], q = BODY[i + 1], t = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0]))); return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
    const onBody = (x, y, side, off) => { const g = girth(y), k = Math.min(0.97, Math.abs(x) / g[0]); return [x, y, side * (g[1] * Math.sqrt(1 - k * k) + (off || 0.026))]; }; /* a point on his front (side 1) or his back (side -1) */
    if (hasId('sheet')) { H.bone = 0; const cloth = '#9db6d2', rim = '#839cbb', seam = '#6c86a8', glow = '#7fe9ff', cord = '#39414f', sm = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
      /* the sheet's surface, u across (-1 to 1) and v down. At v = 0 it lies round the back of his neck on the scarf; by v = 0.18 it has spread over both shoulders; from there it hangs free to his hips (v = 1), standing off the small of his back and
         clear of the scarf's tail, wider and further out as it goes, with three slow folds in it */
      const Sf = (u, v, out) => { const top = v < 0.18, k = sm(v / 0.18), W = 0.31 + 0.16 * k + 0.05 * Math.max(0, v - 0.18) / 0.82, y = top ? 1.385 - 1.03 * v : 1.2 - (v - 0.18) * 0.793, zc = top ? -0.335 - 0.2 * v : -0.371 - (v - 0.18) * 0.096, wrap = (top ? 0.2 + 0.01 * k : 0.21 - 0.09 * (v - 0.18) / 0.82) * u * u, fold = 0.022 * sm(v / 0.5) * Math.cos(u * 9.42), o = out || 0;
        return [u * (W + o * 0.4), y, zc + wrap + fold - o]; };
      const US = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], VS = [0, 0.09, 0.18, 0.34, 0.5, 0.67, 0.84, 1];
      for (let i = 0; i < US.length - 1; i++) for (let j = 0; j < VS.length - 1; j++) H.plate([Sf(US[i], VS[j]), Sf(US[i + 1], VS[j]), Sf(US[i + 1], VS[j + 1]), Sf(US[i], VS[j + 1])], 0.022, cloth);
      for (let c = -2.2; c <= 2.21; c += 0.55) for (const sg of [-1, 1]) { const pts = []; for (let i = 0; i <= 12; i++) { const v = 0.06 + 0.94 * i / 12, u = c + sg * 1.3 * v; if (Math.abs(u) <= 0.96) pts.push(Sf(u, v, 0.013)); } if (pts.length > 1) H.tube(pts, pts.map(() => 0.008), seam, { segs: 3, cap0: 'none', cap1: 'none' }); } /* quilted in big diamonds */
      { const e = []; for (let i = 0; i <= 8; i++) e.push(Sf(-1, i / 8, 0.004)); for (let i = 1; i <= 10; i++) e.push(Sf(-1 + i / 5, 1, 0.004)); for (let i = 1; i <= 8; i++) e.push(Sf(1, 1 - i / 8, 0.004)); H.tube(e, e.map(() => 0.019), rim, { segs: 5, cap0: 'round', cap1: 'round' }); } /* a rolled edge down both sides and along the hem */
      { const e = []; for (let i = 0; i <= 5; i++) e.push(Sf(-0.86, 0.5 + 0.39 * i / 5, 0.014)); for (let i = 1; i <= 10; i++) e.push(Sf(-0.86 + 1.72 * i / 10, 0.89, 0.014)); for (let i = 1; i <= 5; i++) e.push(Sf(0.86, 0.89 - 0.39 * i / 5, 0.014)); H.tube(e, e.map(() => 0.011), glow, { segs: 4, cap0: 'round', cap1: 'round', emis: true }); } /* the line of light that is still in the hem */
      for (const sd of [-1, 1]) { const q = Sf(sd, 1); H.ring(q[0] + sd * 0.02, q[1] - 0.052, q[2], 0.043, 0.043, 0.013, rim, null, 'z'); } /* a hand loop at each corner */
      H.ring(0, 1.352, 0, 0.332, 0.304, 0.018, cord); H.ball(0, 1.345, 0.318, 0.03, cord, { n: 1 }); for (const sd of [-1, 1]) H.tube([[0, 1.345, 0.32], [sd * 0.03, 1.28, 0.318], [sd * 0.045, 1.2, 0.25], [sd * 0.052, 1.12, 0.236]], [0.014, 0.013, 0.011, 0.009], cord, { segs: 4, cap0: 'round', cap1: 'round' }); /* tied at the throat over his scarf, the ends hanging */ }
    if (hasId('gong')) { H.bone = 0; gongShape(H, 0, 0.99, hasId('sheet') ? -0.49 : -0.44, 0.9, -1); /* slung on his back, boss outward, clear of the scarf's tail and of the sheet if he wears that as well */
      const zb = hasId('sheet') ? -0.47 : -0.4, q = [[-0.16, 1.17, zb], onBody(-0.2, 1.24, -1, 0.05), [-0.265, 1.315, -0.1], [-0.265, 1.31, 0.1], onBody(-0.19, 1.2, 1), onBody(-0.03, 1.05, 1), onBody(0.13, 0.9, 1), onBody(0.23, 0.79, 1), [girth(0.73)[0] + 0.03, 0.73, 0.0], onBody(0.22, 0.76, -1), [0.12, 0.8, zb]];
      H.tube(q, q.map(() => 0.021), '#5a3a22', { segs: 5, cap0: 'round', cap1: 'round' }); /* the strap it hangs by: up over his right shoulder under the scarf, down across his chest, and round under his left arm */ }
    H.bone = 0; }
  /* ---- the menu's button: all ten handed over, to look at. It says that is what it did ---- */
  function designer() { let n = 0; const s = S(); for (const k in P) { delete s.sold[k]; if (!has(P[k])) { delete s.got[k]; if (give(k, true)) n++; } } try { UI.renderHotbar(); } catch (e) {} const all = Object.keys(P).length; UI.toast(n ? `Test: the ${n === all ? 'ten' : n} rare ${n === 1 ? 'piece' : 'pieces'} you did not have are in your bag, under "One of a kind". The blades, the axe and the bow are with your weapons as well.` : 'Test: you already have all ten.', 'good'); }
  return { init, update, check, give, worn, shown, toggle, bagHtml, bagKeys, sellValue, sell, rideMul, sellMul, onEngage, onHit, light, cleanShot, felled, shield, onParry, fallEase, sinkMul, held, dress, designer, P, on, isRare: (id) => !!BY_ID[id] };
})();
