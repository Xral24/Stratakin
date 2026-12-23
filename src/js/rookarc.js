// ROOK, THROUGH THE WHOLE STORY (v176). Dude, 12 Dec 2026: "this annoying guy, he should be in the rest of the story for different things as well ... that's like the competition. He's a bit of a bully."
// Rook Garrow, nephew of Hob Garrow, the first man to breed Kin in a pen. He takes the Garrow Pens at midsummer, no Garrow has lost in the square in three generations, and he did everything by his uncle's book. Then he loses to a Kin out of a net. He turns up where you have just done something he could not:
//   bank   after Gill carries you: he has been after that fish for a week. He has sold news of your Kin to two men at the inn for nine Shards (this is how the Rustcoats come to want it).
//   mine   on Garrick's crew before you. A fight.
//   ranch  after Thunderhoof: thrown four times. He lied to the Rustcoats for you and does not know why.
//   rust   after the Rustcoats first step out on you: he owns up, tells you Keychain bought his pack from them, and gives the nine back.
//   snow   at Ysolde's camp. He could not get up the mountain. One last fight, then he keeps her fire in while you go.
// Each beat happens once, when its condition is true and you come within reach of the place. State: G.stats.rookArc = { done: {id: 1}, wins, losses }.
const RookArc = (() => {
  let G = null, cur = null, tick = 0, leave = 0;
  function init(g) { G = g; cur = null; tick = 0; leave = 0; }
  const S = () => G.stats.rookArc || (G.stats.rookArc = { done: {}, wins: 0, losses: 0 });
  const C = () => (G.stats.camp || {});
  const site = (k) => { try { const s = Campaign.C().sites; return s && s[k] ? s[k] : null; } catch (e) { return null; } };
  const reached = (id) => { try { return Quests.isDone(id) || Quests.current().id === id; } catch (e) { return false; } };
  const best = () => Math.max(1, ...G.kin.map(k => k.level || 1));
  function sp() { const pens = KIN.starters('pens'), f = G.stats.first; return pens[(f && f.rookIdx != null ? f.rookIdx : 1) % 3] || pens[0]; }
  const rn = () => (G.stats.first && G.stats.first.rookName) || sp().names[0];
  function ground(x, z, y0) { const w = G.world, fx = Math.floor(x), fz = Math.floor(z); const y = w.groundY(fx, fz, Math.floor(y0) + 8); if (y == null || Math.abs(y - y0) > 8) return null; if (w.getBlock(fx, y + 1, fz) !== B.AIR || w.getBlock(fx, y + 2, fz) !== B.AIR) return null; const b = w.getBlock(fx, y, fz); if (b === B.WATER || b === B.LAVA || b === B.LEAVES) return null; return y; }
  const BEATS = [
    { id: 'bank', when: () => C().edda === 3, at: () => G.fisherSpot,
      hello: () => ['A week.', 'A WEEK I have been after that fish. With a net. With my uncle\'s good net.', 'And you wade in with your boots on and she lets you stand on her.', 'It is the wrong-coloured one, is it not. It says something to them. Do not tell me. I do not want to know.', 'Uncle asked me what I had been doing all week. I said fishing. He said a Garrow does not fish.', 'Two men at the inn pay for news of odd Kin. Nine Shards I got for yours. So we are square, you and me.'],
      end: () => { G.stats.rookSold = 1; } },
    { id: 'mine', when: () => reached('foreman') && !!site('mine'), at: () => site('mine'), fight: 0,
      hello: () => ['You took your time. I have been on Garrick\'s crew since yesterday.', 'He pays by the cart. I have filled nine. How many have you filled? None. I counted.', `${rn()} has got bigger. That is pen feed, that is. You would not know.`, 'Go on, then. Loser fills the other one\'s cart.'],
      won: () => ['...', 'That is twice.', 'I fed it right. I did everything right. The Garrow book, what to feed and when, forty-one years of it, and I did all of it.', 'Yours just does it. Nobody wrote yours down.', 'Uncle has started asking about your Kin at supper. Not about mine. About yours.', 'I will fill your cart. I said I would. Here, it is what a cart pays.'],
      lost: () => ['Ha! One each. ONE EACH.', 'Fill my cart, then. ... No. Leave it. Garrick would dock me for the mess you would make.', 'One each, though. Say it.'],
      end: (r) => { if (r === 'won') { G.shards += 20; UI.toast('Rook paid you a cart\'s worth: 20 Shards.', 'good'); } } },
    { id: 'ranch', when: () => !!C().rogueTamed && !!site('ranch'), at: () => site('ranch'),
      hello: () => ['Do not look at my leg.', 'Four times he threw me. Dusty Hale stopped counting out loud after two, which was kind of him.', 'And you just sat on him. Like a chair.', 'How do you ... no. Do not tell me. I will work it out.', 'A Garrow should be able to ride anything. That is what they say in the towns. They say it to me, every time.', 'Those two from the inn were asking after you again. The ones in the rusty coats. I said I had not seen you. I do not know why I said that.'] },
    { id: 'rust', when: () => { const r = G.stats.rust; return !!(r && (r.wins + r.losses) > 0); }, at: () => G.camp,
      hello: () => { const r = G.stats.rust || {}; return ['I heard.', 'I only told them it glowed. That is all I said. Nine Shards. I did not know what they do with the wire.', r.taken ? 'They took one of yours. That is on me. Their camp is never more than a day off the road, and they sit in it three days. I have watched them do it.' : 'They did not get one. Good. Good.', 'Keychain bought his whole pack off those two. I saw their cart in our square the week before he came. I thought they were traders.', 'Here. Nine. It is what they gave me. I do not want it.']; },
      end: () => { G.shards += 9; UI.toast('Rook gave you the nine Shards back.', 'good'); } },
    /* v320 (Dude: yes to Rook turning on his father). Two beats tied to the keeps: he sees the Garrow brand on a collar, then he goes home, has it out with Hob and comes back with the pen whistle. */
    { id: 'collar', when: () => { const k = G.stats.keeps || {}; return Object.keys(k).some(q => k[q] === 'taken'); }, at: () => G.camp,
      hello: () => ['I went and looked. At the keep you emptied. After you had gone.', 'There was a collar in the yard. Cracked. I turned it over.', 'It has our brand on the buckle. The ring and the G. I have stamped that brand on feed sacks since I could lift the iron.', 'My father said the big orders were for the cities. For show rings. He said it to my face.', 'I am going home. I am going to ask him again, and this time I am going to watch him answer.'] },
    { id: 'turn', when: () => { const w = G.stats.power; return !!(w && w.storm === 0) && !!S().done.collar; }, at: () => G.camp,
      hello: () => ['I asked him.', 'He did not even lie. He showed me the ledger. Four hundred and twelve head, collared and shipped, and a line under it for the next lot. He was proud of the handwriting.', 'He said a Garrow feeds what he is paid to feed. I said then I am not one. He laughed. Then he saw I meant it and he stopped.', 'I took this off the hook by the door on my way out. The pen whistle. Every Kin bred in our pens was called to its feed with it from the day it hatched. They still know it, under the collar.', 'Blow it when his collared ones come at you. They will not turn on him, he has seen to that. But they will remember being small, and it takes the fight out of them.', `${rn()} and I are going to walk the pens tonight and open every gate. Do not thank me. I sold you for nine Shards once.`],
      end: () => { G.stats.rookTurned = 1; UI.sfx('gift'); UI.toast('Rook gave you the Garrow pen whistle. His collared Kin fight a quarter weaker for it.', 'good'); } },
    { id: 'snow', when: () => reached('frost') && !!site('snow'), at: () => site('snow'), fight: 0,
      hello: () => ['You are late. I have been here since the snow started.', 'I could not get up it. All right? Before you ask. The cold gets in and I come back down.', 'Tam is my age. We used to race round the Garrow pens, him and me, until Uncle said a Garrow does not race, a Garrow breeds.', 'Fight me first. I need to know something.'],
      won: () => ['Yes. That is what I needed to know.', 'You go up. You are better at this than I am. I have known it since the brook, and I have been horrible about it.', 'I do not want the pens. There. I have never said that out loud. I wanted to go up mountains with Tam.', 'I will keep Ysolde\'s fire in. Somebody should. Bring him down. And then I am going to tell Uncle.'],
      lost: () => ['Huh. I won.', 'It does not feel the way I thought it would.', `You still go up. ${rn()} will not face that cold, and yours will. I will keep Ysolde\'s fire in. Bring him down.`] },
  ];
  function place(b) { const a = b.at(); if (!a) return false; const p = G.player; for (let i = 0; i < 14; i++) { const ang = i * 2.4, d = 4 + (i % 4) * 1.5, x = a.x + Math.sin(ang) * d, z = a.z + Math.cos(ang) * d, y = ground(x, z, p.y); if (y == null) continue;
      const n = Village.makeNpc(983, 'traveller', x, z, 'Rook', null, y + 1, 'shore'); n.wander = false; n.tag = 'Rook Garrow'; n.yaw = Math.atan2(p.x - x, p.z - z); n.onTalk = () => meet(); Village.addLoose(n); cur = { b, n, x, z, y, said: false, e: null }; return true; } return false; }
  function drop() { if (cur) { try { Village.dropLoose(cur.n); } catch (e) {} if (cur.e) { try { Wild.remove(cur.e); } catch (e) {} } } cur = null; }
  function finish(r) { const b = cur.b, s = S(); s.done[b.id] = 1; if (r === 'won') s.wins++; else if (r === 'lost') s.losses++; try { b.end && b.end(r); } catch (e) { console.warn('rook beat end:', e.message); } leave = 5; }
  function meet() { if (!cur || Battle.active || Dialogue.active()) return; const b = cur.b; G.talkNpc = cur.n; if (cur.said) { Dialogue.show('Rook', ['What. I have said what I had to say.']); return; }
    if (b.fight != null && !G.kin.some(k => k.hp > 0)) { Dialogue.show('Rook', ['Not like that. Get them on their feet first. I am not having you say it did not count.']); return; }
    cur.said = true; Dialogue.show('Rook', b.hello(), () => { if (!cur) return; if (b.fight == null) return finish(null);
      try { const L = Math.max(3, best() + b.fight), e = Wild.makeEntity(sp(), L, cur.x + 1.2, cur.y + 1, cur.z + 0.8, { plain: true }); e.duel = true; e.rookArc = b.id; e.fought = true; Wild.list.push(e); cur.e = e; Battle.start(e, false); } catch (err) { console.warn('rook fight off:', err.message); finish(null); } }); }
  function fightEnd(result, e) { if (!cur || !e || !e.rookArc) return; try { Wild.remove(e); } catch (err) {} cur.e = null; const b = cur.b, r = result === 'won' ? 'won' : 'lost'; G.talkNpc = cur.n; setTimeout(() => { if (!cur) return; Dialogue.show('Rook', (r === 'won' ? b.won : b.lost)(), () => { if (cur) finish(r); }); }, 600); }
  /* v337 a designer's shortcut: one of his talks, here and now, whatever the story has reached. He is put down a little way off and walks up to you before he opens his mouth
     (Dude, 20 Dec: nobody is dropped into a conversation from nowhere) */
  function play(id) { if (!G || Battle.active || Dialogue.active()) return false; const b = BEATS.find(q => q.id === id); if (!b) return false; drop(); leave = 0; const p = G.player, f = U.forwardVec(p.yaw, 0);
    for (let i = 0; i < 16; i++) { const ang = Math.atan2(f[0], f[2]) + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35 : 0), d = 13 + (i % 3) * 2, x = p.x + Math.sin(ang) * d, z = p.z + Math.cos(ang) * d, y = ground(x, z, p.y); if (y == null) continue;
      const n = Village.makeNpc(983, 'traveller', x, z, 'Rook', null, y + 1, 'shore'); n.wander = false; n.tag = 'Rook Garrow'; n.yaw = Math.atan2(p.x - x, p.z - z); n.onTalk = () => meet(); Village.addLoose(n); cur = { b, n, x, z, y, said: false, e: null, walk: 9 }; delete S().done[id]; return true; } return false; }
  function update(dt) { if (!G || !G.player || G.worldId !== 'earth') return; const p = G.player;
    if (cur && cur.walk > 0) { const n = cur.n, dx = p.x - n.x, dz = p.z - n.z, d2 = Math.hypot(dx, dz); cur.walk -= dt; if (d2 > 3.6 && cur.walk > 0 && !Dialogue.active() && !Battle.active) { const st = Math.min(d2 - 3.4, 2.7 * dt), nx = n.x + dx / d2 * st, nz = n.z + dz / d2 * st, gy = ground(nx, nz, n.y); if (gy != null) { n.x = nx; n.z = nz; n.y = gy + 1; } else cur.walk = 0; n.yaw = Math.atan2(dx, dz); n.moving = true; cur.x = n.x; cur.z = n.z; return; } n.moving = false; cur.walk = 0; cur.x = n.x; cur.z = n.z; }
    if (cur) { const d = Math.hypot(cur.x - p.x, cur.z - p.z); if (!cur.said && d < 9 && !Dialogue.active() && !Battle.active && !G.paused) meet(); /* he does not wait to be spoken to */ if (leave > 0 && !Dialogue.active()) { leave -= dt; if (leave <= 0) drop(); } else if (d > 90 && !Battle.active) drop(); return; }
    tick -= dt; if (tick > 0) return; tick = 1.5; if (Battle.active || Dialogue.active()) return; const s = S();
    for (const b of BEATS) { if (s.done[b.id]) continue; let ok = false; try { ok = b.when(); } catch (e) {} if (!ok) continue; const a = b.at(); if (!a || Math.hypot(a.x - p.x, a.z - p.z) > 26) continue; place(b); return; } }
  return { _play: play, init, update, fightEnd, BEATS, _cur: () => cur };
})();
