// Challengers on the road (v121, the rest of job 5 in SUNDAY.md). Out in open country somebody is standing on your way. Come into their sight and they bow, the way Rimelets do, and a bow has to be answered.
// Near the camp where you woke they are easy; the further out you go the tougher they get, never more than a level over your best. They bet shards. Nobody here can win a Kin off you: only the Rustcoats take Kin.
// Two people you keep meeting stand on the road as well. Rook, the rival kid (a working name), a step ahead of you early on, then struggling, then level with you. And Oren the Bow, once you have met him
// at the pass: every time he is a little nearer the one Kin he is looking for. State: G.stats.road = { n, wins, losses, next, oren, rook }.
const Challenge = (() => {
  let G = null, cur = null, tick = 0;
  function init(g) { G = g; cur = null; tick = 0; }
  const S = () => G.stats.road || (G.stats.road = { n: 0, wins: 0, losses: 0, next: 0, oren: 0, rook: 0 });
  const day = () => (G.dayCount || 0) + (G.world.time || 0);
  const wd = (d) => (typeof WORLD_W === 'number' && WORLD_W > 0) ? U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2 : d;
  const dist = (x, z) => Math.hypot(wd(x - G.player.x), wd(z - G.player.z));
  const best = () => Math.max(1, ...G.kin.map(k => k.level || 1));
  function ground(x, z, y0) { const w = G.world, fx = Math.floor(x), fz = Math.floor(z); w.ensureAround(Math.floor(fx / CH), Math.floor(fz / CH), 1, 9999); const y = w.groundY(fx, fz, Math.floor(y0) + 8); if (y == null || Math.abs(y - y0) > 7) return null;
    if (w.getBlock(fx, y + 1, fz) !== B.AIR || w.getBlock(fx, y + 2, fz) !== B.AIR) return null; const b = w.getBlock(fx, y, fz); if (b === B.WATER || b === B.LAVA || b === B.LEAVES) return null; return y; }
  function inTown() { try { return Village.townList().some(v => dist(v.x, v.z) < Village.wallRadiusOf(v) + 24); } catch (e) { return true; } }
  /* how tough the road is here: by how far you are from where you started, held to one over your best so it is a fight and not a wall */
  function roadLevel() { const c = G.worldId === 'earth' && G.camp, far = c ? dist(c.x, c.z) : 400; return Math.max(3, Math.min(best() + 1, Math.round(4 + far / 22))); }
  const FOLK = [['Hattie Rowe', 'drover'], ['Old Pell', 'ferryman, off duty'], ['Wren Castellan', 'surveyor'], ['Dob', 'charcoal burner'], ['Ines Marrow', 'post rider'], ['Tam Ockley', 'hedge layer'], ['Sister Vane', 'on a long walk'], ['Corin Ash', 'out of work'], ['Mab Thistle', 'herb picker'], ['Jory Fenn', 'between villages']];
  const OPEN = ['{n} stops, sets down a pack and bows from the waist. You know what that means by now.', '{n} bows. Not deep, but it is a bow.', '{n} has seen you. The bow comes before you can pretend you have not seen them.'];
  const SAY = ['I have walked since dawn and not met a soul worth the bow. {s} Shards says you are.', 'They say you bow back or you walk round. Nobody walks round. {s} Shards on it.', 'Mine has been spoiling for it all week. {s} Shards, and no hard feelings after.', 'You have the look of somebody who has been further than me. Show me. {s} Shards.'];
  const WON = ['Well. That is me told. Here.', 'Fair. More than fair. Take it and do not gloat.', 'I shall be thinking about that one all the way home.'], LOST = ['No shame in it. Mind the road, it gets harder past here.', 'That is {s} to me. Bow next time before you are asked, it is good manners.'];
  const OREN = [['Oren the Bow: You. Good. I bow first.', 'Oren: I am looking for a Rimeguard with a notch in its left blade. It beat my father at the pass, the year I was born. Nobody has seen it since.', 'Oren: I have nothing to go on but the notch. So I fight everybody. Somebody has to have met it.'],
    ['Oren the Bow: Again. I bow.', 'Oren: A shepherd above the snowline saw a Rimeguard bow to a wolf, and the wolf left. Left blade notched. That was nine winters back.', 'Oren: Nine winters is nearer than never.'],
    ['Oren the Bow: I bow. You have grown.', 'Oren: It has been at the pass every first snow, they say, waiting for somebody who does not come. I think it is waiting for my father. He does not walk now.', 'Oren: So I will have to do.'],
    ['Oren the Bow: I bow. One more, and then I go up.', 'Oren: I know where it stands. I have known a month. I have been finding reasons to fight other people first.', 'Oren: You are the last reason.'],
    ['Oren the Bow: I bow.', 'Oren: I went up. It was there. It looked at me a long time and then it bowed, and I bowed, and neither of us drew.', 'Oren: It walks behind me now, a good way back. It has not said why. Shall we?']];
  function rookLines(s) { const k = (typeof Episodes !== 'undefined' && Episodes.KID) || 'Rook', ph = (G.trainerLevel || 1) < 14 ? 0 : (G.trainerLevel || 1) < 30 ? 1 : 2;
    return [[k + ': There you are, half-drowned! I got here an hour ago. I have been to the next village and back already.', k + ': Bow, then. Garrow-bred against fished-out-of-a-net. I am not waiting all day.'], [k + ': Oh. It is you.', k + ': I lost three on the road this week. Do not say anything. Just bow.', k + ': I need to know if it is me or them.'], [k + ': I was hoping it would be you.', k + ': I stopped counting who is ahead. Bow. Let us see where we both are.']][ph]; }
  function make(kind) { const p = G.player, s = S(), lv = roadLevel();
    for (let i = 0; i < 20; i++) { const a = p.yaw + Math.PI + (i ? (Math.random() - 0.5) * (i < 8 ? 2.0 : 6.28) : 0), d = 15 + Math.random() * (i < 8 ? 6 : 12), x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d, y = ground(x, z, p.y); if (y == null) continue;
      const who = kind === 'oren' ? ['Oren the Bow', 'bowing to nobody'] : kind === 'rook' ? [(typeof Episodes !== 'undefined' && Episodes.KID) || 'Rook', 'Rook Garrow'] : FOLK[(s.n + Math.floor(Math.random() * 3)) % FOLK.length];
      const n = Village.makeNpc(981, kind === 'oren' ? 'guard' : 'traveller', x, z, who[0], null, y + 1, null, 'land', kind === 'rook'); n.wander = false; n.tag = who[1]; n.yaw = Math.atan2(p.x - x, p.z - z); n.onTalk = () => meet(); Village.addLoose(n);
      const count = kind ? 2 : (lv > 18 && Math.random() < 0.5 ? 2 : 1), L = kind === 'oren' ? best() : kind === 'rook' ? Math.max(3, best() + ((G.trainerLevel || 1) < 14 ? 1 : (G.trainerLevel || 1) < 30 ? -2 : 0)) : lv;
      cur = { kind: kind || 'folk', x, z, y, n, who: who[0], lv: L, left: count, e: null, said: false, over: false, stake: Math.min(G.shards, 12 + L * 2) }; cur.e = theirKin(cur); s.n++; return true; }
    return false; }
  function theirKin(o) { const body = G.worldId === 'moon' || G.worldId === 'halo' ? G.worldId : 'earth', dex = KIN.dex(body); let sp = null;
    if (o.kind === 'oren') sp = dex.find(q => q.natPick === 'k_rimelet'); if (!sp) { const pool = dex.filter(q => !q.legend && !q.mythic && !q.dino && !q.fusion && !q.noWild && (q.rarity || 0) <= (o.kind === 'rook' ? 2 : 1)); sp = pool[Math.floor(Math.random() * pool.length)]; }
    const gy = ground(o.x + 1.6, o.z + 1.6, o.y), e = Wild.makeEntity(sp, Math.max(2, Math.min(KIN.capOf(sp), o.lv)), o.x + 2.1, (gy == null ? o.y : gy) + 1, o.z + 2.1, { plain: true }); e.duel = true; e.fought = true; e.owner = o.who; Wild.list.push(e); return e; }
  function clear() { if (!cur) return; Village.dropLoose(cur.n); if (cur.e) { try { Wild.remove(cur.e); } catch (err) {} } cur = null; }
  function spawn(force) { if (cur) return false; const p = G.player, s = S(); if (!force && (day() < (s.next || 0) || (G.trainerLevel || 1) < 3 || !G.kin.some(k => k.hp > 0) || p.mount || p.flying || Battle.active || inTown() || performance.now() < (G.fightGrace || 0) || (typeof Rust !== 'undefined' && (Rust.squad || Rust.camp)))) return false;
    const r = Math.random(), metOren = typeof Episodes !== 'undefined' && Episodes.done('duel'), kind = force && force !== true ? force : metOren && s.oren < OREN.length && r < 0.22 ? 'oren' : (G.trainerLevel || 1) >= 5 && r > 0.8 ? 'rook' : null;
    if (!make(kind === 'folk' ? null : kind)) return false; s.next = day() + 0.35; return true; }
  /* v164: a challenger who has had their say still answers when tapped (Dude, 11 Dec: 'I can't click on him to speak again'). After the bout they pass the time of day; if you walked off mid-challenge they hold you to it */
  function again(o) { if (o.over) { Dialogue.show(o.who, [o.kind === 'oren' ? 'Oren bows, and says nothing else.' : 'That was a fair bout. Mind how you go.']); return; } if (o.e && G.kin.some(k => k.hp > 0)) Dialogue.show(o.who, ['You bowed. We are not done.'], () => { if (cur === o && o.e && !Battle.active) Battle.start(o.e, false); }); else Dialogue.show(o.who, ['Another day, then.']); }
  function meet() { const o = cur; if (!o || Battle.active) return; if (o.said || o.over) return again(o); if (!G.kin.some(k => k.hp > 0)) { UI.toast(`${o.who} looks at your Kin and does not bow. Not today.`); return; } o.said = true; const s = S(), f = (t) => t.replace('{n}', o.who).replace('{s}', o.stake); UI.sfx('util');
    const lines = o.kind === 'oren' ? OREN[Math.min(s.oren, OREN.length - 1)] : o.kind === 'rook' ? rookLines(s) : [f(OPEN[s.n % OPEN.length]), o.who + ': ' + f(SAY[(s.n + s.wins) % SAY.length])];
    Dialogue.show(o.who, lines, () => { if (cur === o && o.e) Battle.start(o.e, false); }); }
  /* main.js calls this when a fight with a challenger's Kin ends */
  function fightEnd(result, e) { const o = cur; if (!o || o.e !== e) return; const s = S(), f = (t) => t.replace('{s}', o.stake);
    if (result === 'won' && --o.left > 0) { try { Wild.remove(o.e); } catch (err) {} o.e = theirKin(o); const e2 = o.e; setTimeout(() => { if (cur !== o || o.e !== e2) return; if (G.kin.some(k => k.hp > 0)) { UI.toast(`${o.who} sends out another.`); Battle.start(e2, false); } else end(o, false); }, 1400); return; }
    if (result === 'won') return end(o, true); if (result === 'lost') return end(o, false);
    UI.toast(`${o.who} watches you go. "You bowed. You cannot un-bow."`); o.over = true; }
  function end(o, won) { const s = S(), f = (t) => t.replace('{s}', o.stake); o.over = true; if (o.e) { try { Wild.remove(o.e); } catch (err) {} o.e = null; }
    if (won) { s.wins++; const purse = o.stake + (o.kind === 'folk' ? 0 : 40 + o.lv * 2); G.shards += purse; if (G.addTrainerXp) G.addTrainerXp(40 + o.lv * 6); UI.sfx('quest');
      if (o.kind === 'oren') { s.oren++; Dialogue.show(o.who, [s.oren >= OREN.length ? 'Oren bows again, lower. Behind him, a long way back on the path, something tall with a notched blade bows too.' : 'Oren bows again, lower than before. "Thank you. That helped. I do not know why it helps."'], () => UI.toast(`Oren the Bow leaves ${purse} Shards on a stone and walks on.`, 'good')); }
      else if (o.kind === 'rook') { s.rook++; Dialogue.show(o.who, [(G.trainerLevel || 1) < 14 ? 'He stares at his Kin, then at yours. "That was luck. I am still ahead." He pays up anyway.' : (G.trainerLevel || 1) < 30 ? '"It is me, then." He sits down on the verge. After a bit: "Thanks for not saying anything."' : '"Good. That is where I thought we were." He is grinning.'], () => UI.toast(`${purse} Shards from ${o.who}.`, 'good')); }
      else UI.toast(`${o.who}: "${WON[s.wins % WON.length]}" ${purse} Shards.`, 'good'); }
    else { s.losses++; G.shards = Math.max(0, G.shards - o.stake); UI.toast(o.kind === 'oren' ? `Oren bows. "Again, another day." You owe him ${o.stake} Shards and he will not take less.` : o.kind === 'rook' ? `"Still ahead!" He takes ${o.stake} Shards and is off down the road before you are up.` : `${o.who}: "${f(LOST[s.losses % LOST.length])}" You pay ${o.stake} Shards.`, 'bad'); }
    if (G.save) G.save(); }
  function update(dt) { if (!G || !G.player) return; if (typeof Taming !== 'undefined' && Taming.active) return; /* v358: nobody bows to a rider in mid-ride (a race, or a Kin being broken in) */ tick -= dt; if (tick > 0) return; tick = 1.2;
    if (cur) { const d = dist(cur.x, cur.z), d3 = Math.hypot(d, (cur.n && cur.n.y != null ? cur.n.y : cur.y + 1) - G.player.y); /* v355b: THE BOW WENT BY THE MAP, NOT BY WHERE HE STOOD. A challenger on the beach bowed to him at the top of the Skyroot, twenty blocks straight up ("I was in the perimeter within maybe like 1 block distance when it was horizontal, but I was like 20 blocks above them"), and the fight began. It is a ball round the challenger now: eight blocks any way, up and down included */
      if (!cur.said && !cur.over && d3 < 8 && !Battle.active) meet(); else if (d > (cur.over ? 40 : 75) && !Battle.active) clear(); return; }
    if (Math.random() < 0.035) spawn(false); }
  return { init, update, fightEnd, roadLevel, OREN, _spawn: spawn, _meet: meet, get cur() { return cur; } };
})();
