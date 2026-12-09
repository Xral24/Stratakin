// The Rustcoats (v118, job 5 in SUNDAY.md). Two crooks, Sump and Brindle (working names), with knock-off Black Links that tear a Kin on to a cartridge with no bond at all.
// They step out on you in open country: "Nice Kin. I want it." You fight their two Kin one after the other. Win and they run, leaving a purse (and the first time a Black Link Thread).
// Lose, with your whole party down, and they rip your weakest Kin off its cartridge and go. Never your starter, never a bonded one, never anything unwoven: if that is all you carry they take shards.
// The taken Kin is not gone. Their camp is pinned on the map for three days: beat them there and it comes home. Miss that and it turns up in the back room behind a Kin Sale Yard, at a stiff price.
// A Kin is never deleted. State: G.stats.rust = { wins, losses, next (day they may come again), taken: { kin, name, day, x, z, w, price }, market: [{ data, name, price }] }.
const Rust = (() => {
  let G = null, sq = null, camp = null, tick = 0, cageE = null;
  const WHO = ['Sump', 'Brindle'], WINDOW = 3;
  function init(g) { G = g; sq = null; camp = null; tick = 0; cageE = null; }
  const S = () => G.stats.rust || (G.stats.rust = { wins: 0, losses: 0, next: 0, taken: null, market: [] });
  const day = () => G.dayCount || 0;
  const wd = (d) => (typeof WORLD_W === 'number' && WORLD_W > 0) ? U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2 : d;
  const dist = (x, z) => Math.hypot(wd(x - G.player.x), wd(z - G.player.z));
  const nameOf = (k) => k.nick || KIN.name(k);
  /* a place to stand: solid ground, open above, within a few blocks of the player's height */
  function ground(x, z, y0) { const w = G.world, fx = Math.floor(x), fz = Math.floor(z); w.ensureAround(Math.floor(fx / CH), Math.floor(fz / CH), 1, 9999); const y = w.groundY(fx, fz, Math.floor(y0) + 8); if (y == null || Math.abs(y - y0) > 7) return null;
    if (w.getBlock(fx, y + 1, fz) !== B.AIR || w.getBlock(fx, y + 2, fz) !== B.AIR) return null; const b = w.getBlock(fx, y, fz); if (b === B.WATER || b === B.LAVA || b === B.LEAVES) return null; return y; }
  function inTown() { try { return Village.townList().some(v => dist(v.x, v.z) < Village.wallRadiusOf(v) + 30); } catch (e) { return true; } }
  /* which of yours they can take: the weakest that is not your starter, not bonded, not unwoven, and not the last one you have */
  function victim() { if (G.kin.length < 2) return null; const c = G.kin.filter(k => !k.bonded && !KIN.isStarter(k) && !k.unwoven && !k.rewoven && !k.keeps && !(k.sp && (k.sp.dino || k.sp.legend || k.sp.mythic))); if (!c.length) return null; return c.sort((a, b) => (a.level || 1) - (b.level || 1))[0]; }
  function men(x, z, y) { const out = []; for (let i = 0; i < 2; i++) { const nx = x + (i ? 1.7 : -1.7), nz = z + 1.2, n = Village.makeNpc(971 + i, 'explorer', nx, nz, WHO[i] + ' of the Rustcoats', null, (ground(nx, nz, y) || y) + 1, 'bandit', 'land', false); n.wander = false; n.tag = 'Rustcoat'; n.onTalk = () => meet(); Village.addLoose(n); out.push(n); } return out; }
  function theirKin(x, z, y, bump) { const dex = KIN.dex(G.worldId === 'moon' || G.worldId === 'halo' ? G.worldId : 'earth').filter(s => !s.legend && !s.mythic && !s.dino && !s.fusion && (s.rarity || 0) <= 2), sp = dex[Math.floor(Math.random() * dex.length)], best = Math.max(1, ...G.kin.map(k => k.level || 1));
    const e = Wild.makeEntity(sp, Math.max(3, Math.min(KIN.capOf(sp), best - 1 + bump)), x + 0.5, y + 1, z + 0.5, { plain: true }); e.rust = true; e.fought = true; e.elite = true; Wild.list.push(e); return e; }
  function clear(o) { if (!o) return; for (const n of o.men || []) Village.dropLoose(n); if (o.e) { try { Wild.remove(o.e); } catch (err) { /* gone already */ } } }
  /* ---- the ambush ---- */
  function ambush(force) { if (sq || camp) return false; if (!force && typeof Challenge !== 'undefined' && Challenge.cur) return false; const p = G.player, s = S(); if (!force && (s.taken || day() < (s.next || 0) || (G.trainerLevel || 1) < 8 || G.kin.length < 2 || !G.kin.some(k => k.hp > 0) || p.mount || p.flying || Battle.active || inTown() || performance.now() < (G.fightGrace || 0))) return false;
    for (let i = 0; i < 20; i++) { const a = p.yaw + Math.PI + (i ? (Math.random() - 0.5) * (i < 8 ? 2.2 : 6.28) : 0), d = 11 + Math.random() * (i < 8 ? 5 : 12), x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d, y = ground(x, z, p.y); if (y == null) continue;
      sq = { x, z, y, men: men(x, z, y), e: theirKin(x, z + 2.4, ground(x, z + 2.4, p.y) || y, 0), n: 0, at: 'road', t0: performance.now(), said: false }; s.next = day() + 2; UI.sfx('alert'); UI.toast('Two people in rust-red coats step out ahead of you. One of them is already looking at your belt.', 'bad'); return true; }
    return false; }
  const HELLO = [['Sump: Afternoon. Nice Kin.', 'Brindle: Very nice Kin.', 'Sump: I want it. That is not a figure of speech. Brindle, the Link.', 'Brindle is holding a Link with the casing off and wire wound round it. It is black where yours is silver, and it is humming in a way a Link should not.', 'Brindle: Black Link. No Truce, no table, no bond, no waiting. It just takes. Ours first, then.'],
    ['Sump: You again! Brindle, it is the one from before.', 'Brindle: I remember the Kin, not the face.', 'Sump: Same terms. We win, we pick one. You win, we were never here.']];
  const AT_CAMP = (n) => ['Sump: Told you they would come, Brindle. They always come.', 'Brindle: ' + n + ' has not stopped looking at the path since we got here. It is putting me off my food.', 'Sump: You want it back, you know how this goes. Ours first.'];
  function meet() { const o = sq || camp; if (!o || o.said || Battle.active) return; if (!G.kin.some(k => k.hp > 0)) { UI.toast('Sump looks at your belt and laughs. "Come back when one of them can stand."', 'bad'); return; } o.said = true; const s = S();
    Dialogue.show('The Rustcoats', o.at === 'camp' ? AT_CAMP(s.taken ? s.taken.name : 'It') : HELLO[s.wins + s.losses > 0 ? 1 : 0], () => { if ((sq || camp) === o && o.e) Battle.start(o.e, false); }); }
  /* main.js calls this when a fight with one of their Kin ends */
  function fightEnd(result, e) { const o = sq && sq.e === e ? sq : camp && camp.e === e ? camp : null; if (!o) return; const s = S(), won = result === 'won';
    if (won && o.n === 0) { o.n = 1; try { Wild.remove(o.e); } catch (err) {} o.e = theirKin(o.x, o.z + 2.4, ground(o.x, o.z + 2.4, o.y) || o.y, o.at === 'camp' ? 3 : 1); const e2 = o.e; setTimeout(() => { if ((sq || camp) !== o || o.e !== e2) return; Dialogue.show('Brindle', ['That was Sump\'s. Sump\'s are rubbish. Mine has had the wiring done twice.'], () => { if (o.e === e2 && G.kin.some(k => k.hp > 0)) Battle.start(e2, false); else lose(o); }); }, 1500); return; }
    if (won) return win(o); if (result === 'lost') return lose(o);
    /* you ran: they cannot take what they cannot catch */ UI.toast(o.at === 'camp' ? 'You back off down the path. They do not follow. They have what they want.' : 'You run. Brindle shouts after you that it was only business.', 'bad'); if (o.at === 'road') { clear(o); sq = null; } else { o.said = false; o.n = 0; } }
  function win(o) { const s = S(), best = Math.max(1, ...G.kin.map(k => k.level || 1)); s.wins++; UI.sfx('quest');
    if (o.at === 'camp' && s.taken) { const t = s.taken, k = KIN.deserialize(t.kin); k.hp = KIN.stats(k).hp; s.taken = null; if (G.pin && Math.abs(G.pin.x - t.x) < 3) G.pin = null; const where = G.addKin(k); G.shards += 120; if (G.addTrainerXp) G.addTrainerXp(600);
      Dialogue.show('The Rustcoats', ['Sump: Right. Fine. Take it. It bit Brindle twice anyway.', 'Brindle: Three times.', 'The cage is only a crate with a Black Link wired to the lid. You pull the wire and ' + t.name + ' is out of it and on you before the lid hits the ground.'], () => UI.toast(`${t.name} is back${where === 'party' ? ' with you' : ', and gone to your box'}. They left 120 Shards behind in the hurry.`, 'good')); }
    else { const purse = 60 + best * 2; G.shards += purse; let extra = ''; if (!s.thread && typeof Linkdown !== 'undefined') { s.thread = true; Linkdown.giveThread('blacklink'); extra = ' And a Black Link Thread, still warm.'; } UI.toast(`They run for it. Sump drops a purse: ${purse} Shards.${extra}`, 'good'); }
    clear(o); if (o === sq) sq = null; else { camp = null; cageE = null; } if (G.save) G.save(); }
  function lose(o) { const s = S(); s.losses++;
    if (o.at === 'camp') { UI.toast('They do not even take another. Sump says to come back when you have had a lie down.', 'bad'); o.said = false; o.n = 0; try { Wild.remove(o.e); } catch (err) {} o.e = theirKin(o.x, o.z + 2.4, o.y, 2); return; }
    const k = victim(), p = G.player; clear(o); sq = null;
    if (!k) { const take = Math.min(300, Math.floor(G.shards * 0.3)); G.shards -= take; UI.toast(take ? `The Black Link whines at every cartridge you have and gets nothing. They are all bonded too deep. Sump takes ${take} Shards for the trouble.` : 'The Black Link gets nothing off you, and neither do they.', 'bad'); if (G.save) G.save(); return; }
    const i = G.kin.indexOf(k), nm = nameOf(k); let price = 400; try { price = Math.max(300, Linkdown.value(k) * 3); } catch (err) {} G.kin.splice(i, 1); if (G.activeIdx >= G.kin.length) G.activeIdx = 0; else if (G.activeIdx > i) G.activeIdx--;
    let cx = 0, cz = 0; for (let j = 0; j < 14; j++) { const a = Math.random() * 6.2832, d = 110 + Math.random() * 50; cx = Math.floor(p.x + Math.cos(a) * d); cz = Math.floor(p.z + Math.sin(a) * d); let ok = false; try { G.world.ensureAround(Math.floor(cx / CH), Math.floor(cz / CH), 1, 9999); const y0 = G.world.groundY(cx, cz, 200); ok = y0 != null && ground(cx, cz, y0) != null; } catch (err) {} if (ok) break; } /* dry land, not the sea bed */ s.taken = { kin: KIN.serialize(k), name: nm, day: day(), x: cx, z: cz, w: G.worldId, price }; G.pin = { x: s.taken.x, z: s.taken.z }; UI.sfx('hurt');
    Dialogue.show('The Rustcoats', ['Brindle holds the Black Link against your belt. It does not ask. There is a noise like cloth tearing.', nm + ' is gone off its cartridge. The screen where it was shows static.', 'Sump: Only business. No hard feelings.', 'They are not careful people. They leave a trail a child could follow.'], () => UI.toast(`The Rustcoats took ${nm}. Their camp is pinned on your map. You have ${WINDOW} days before they sell it on.`, 'bad')); if (G.save) G.save(); }
  /* ---- the camp, and the back room ---- */
  function tendCamp() { const s = S(), t = s.taken; if (!t) { if (camp) { clear(camp); camp = null; cageE = null; } return; }
    if (day() - t.day >= WINDOW) { if (camp && Battle.active) return; s.market.push({ data: t.kin, name: t.name, price: t.price }); s.taken = null; if (G.pin && Math.abs(G.pin.x - t.x) < 3) G.pin = null; if (camp) { clear(camp); camp = null; cageE = null; } UI.toast(`The Rustcoats have broken camp. Word is ${t.name} went to the back room behind a Kin Sale Yard. Any Sale Yard will know.`, 'bad'); return; }
    if (t.w !== G.worldId) return; const d = dist(t.x, t.z); if (!camp && d < 70) { const p = G.player; let y = null, x = t.x, z = t.z; for (let i = 0; i < 14 && y == null; i++) { x = t.x + (i ? Math.round((Math.random() - 0.5) * 16) : 0); z = t.z + (i ? Math.round((Math.random() - 0.5) * 16) : 0); y = ground(x, z, G.world.groundY(x, z, 200) || p.y); } if (y == null) return;
      camp = { x, z, y, men: men(x, z, y), e: theirKin(x, z + 2.4, ground(x, z + 2.4, y) || y, 2), n: 0, at: 'camp', said: false }; }
    else if (camp && d > 110 && !Battle.active) { clear(camp); camp = null; cageE = null; } }
  function update(dt) { if (!G || !G.player) return; tick -= dt; if (tick > 0) return; tick = 1.5; const p = G.player;
    try { tendCamp(); } catch (err) { console.warn('rust: ' + err.message); }
    if (sq) { const d = dist(sq.x, sq.z); if (!sq.said && d < 6.5 && !Battle.active) meet(); else if (d > 70 && !Battle.active) { clear(sq); sq = null; UI.toast('The two in the rust-red coats do not follow. They will try somebody easier.'); } }
    else if (camp) { if (!camp.said && dist(camp.x, camp.z) < 6.5 && !Battle.active) meet(); }
    else if (Math.random() < 0.03) ambush(false); }
  /* the stolen Kin, in its crate at the camp, looking at the path */
  function entities() { const s = G && G.stats.rust, t = s && s.taken; if (!camp || !t) return [];
    if (!cageE) { try { const k = t.kin, m = KIN.model(k.sp, k.stage || 1); cageE = { model: m, mesh: R.entityMesh('kin:' + KIN.meshKey(k.sp, k.stage || 1), (mb) => KIN.buildMesh(mb, m)), scale: 1, hover: m.hover || 0, skyMul: 1, _an: { ph: 0, mv: 0, lx: 0, lz: 0, ly: 0, lt: performance.now(), vy: 0, seed: 5, air: 0 } }; } catch (err) { return []; } }
    const p = G.player; cageE.x = camp.x - 2.5; cageE.z = camp.z - 1.5; cageE.y = camp.y + 1; cageE.yaw = Math.atan2(p.x - cageE.x, p.z - cageE.z); return [cageE]; }
  /* rows for the Kin Sale Yard: anything of yours they sold on */
  function rows() { const s = G && G.stats.rust; if (!s || !s.market || !s.market.length) return []; return s.market.map((e, i) => ({ service: 'rustbuy', idx: i, name: `The back room: ${e.name}`, sub: 'Briggs does not ask where it came from and would rather you did not either. It knows you through the bars.', price: e.price, btn: 'Buy back' })); }
  function buyBack(i) { const s = S(), e = s.market[i]; if (!e) return false; if (G.shards < e.price) { UI.toast('Not enough Shards.', 'bad'); return false; } G.shards -= e.price; s.market.splice(i, 1); const k = KIN.deserialize(e.data); k.hp = KIN.stats(k).hp; const where = G.addKin(k); UI.toast(`${e.name} is yours again${where === 'party' ? '' : ', and gone to your box'}. It does not let go of your sleeve for a while.`, 'good'); return true; }
  return { init, update, entities, fightEnd, rows, buyBack, victim, _ambush: ambush, _meet: meet, get squad() { return sq; }, get camp() { return camp; }, WINDOW };
})();
