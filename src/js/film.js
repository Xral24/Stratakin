'use strict';
// Story films. There were three short painted videos here, made outside the game on Higgsfield: the opening, the first place you freed, and who the Kinmaster was.
// Dude, 20 Dec 2026 ("story films must match the game, not AI video") and again 24 Dec, having freed a town on the Moon and been shown a painted Earth village with a maypole:
// "we shouldn't do the AI thing for those videos ... each specific village that you free, there should be a little video on that specific village and how it looks."
// So none of them is a video any more, and the three .mp4 files are gone from the game:
//   free       the game's own film of the place you have just freed (village.js filmTick): nothing is played from here;
//   kinmaster  a memory over the room you are standing in (Cine's flash): the picture goes brown and still and his three lines come up;
//   intro      three lines over the waiting screen while the world is made, each in its turn, and a Skip.
// Film keeps its name and its ids so that whatever calls it need not know.
const Film = (() => {
  const LINES = {
    intro: ['Once, a crystal called the Concord let people and Kin understand each other.', 'Then its keeper bent it, so that it no longer asked. It only told.', 'Now every village has its tyrant. Yours is where it starts.'],
    kinmaster: ['He was a keeper once. It was a job, like baker or teacher.', 'Then the sea took his daughter, and her Kin came home alone.', 'So he made the crystal stop asking.'],
  };
  // once(id): something that belongs to one moment of the story is shown the first time that moment comes, and remembered in the save
  function once(id, done) { try { const st = G.stats || (G.stats = {}); st.films = st.films || {}; if (st.films[id]) { if (done) done(false); return false; } st.films[id] = 1; } catch (e) { /* no save yet */ } play(id, done); return true; }
  let box = null, cur = null;
  function close(ok) { const c = cur; cur = null; if (!c) return; for (const t of c.timers) clearTimeout(t); if (box) { box.classList.remove('now'); box.classList.remove('on'); setTimeout(() => { if (!cur && box) box.style.display = 'none'; }, 700); } document.body.classList.remove('film-on'); if (c.done) c.done(ok); }
  /* the opening: words on the dark, one line at a time, over the wait. No picture: the first picture of the game is the game.
     The lines are timed by CSS, not by timers here: the wait IS the page being busy (making the world), and a busy page runs no timers, so timed from here the first line came up only when the wait was over
     and the rest arrived in a heap. An opacity animation is carried by the compositor, which is not busy. For that it has to have been handed over first: G.newWorld starts its work only after two drawn frames */
  const EACH = 3.4;
  function cards(lines, done) { if (typeof document === 'undefined') { if (done) done(false); return; }
    if (!box) { box = document.createElement('div'); box.id = 'film'; document.body.appendChild(box); }
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    box.innerHTML = lines.map((t, i) => `<div class="film-card" style="animation-delay:${(0.35 + i * EACH).toFixed(2)}s">${esc(t)}</div>`).join('') + '<button class="film-skip">Skip</button>'; box.querySelector('.film-skip').addEventListener('click', () => close(false));
    const c = cur = { done, timers: [], started: true }; box.style.display = 'block'; box.classList.add('on', 'now'); /* 'now': there at once, no fade up, for the same reason */ document.body.classList.add('film-on'); try { if (typeof Music !== 'undefined' && UI.soundOn !== false) Music.update(null, 'night'); } catch (e) { /* no sound yet */ } /* music from the first second of a new game, as before */
    c.timers.push(setTimeout(() => { if (cur === c) close(true); }, (0.35 + lines.length * EACH + 0.3) * 1000)); }
  function play(id, done) { if (cur) { if (done) done(false); return; }
    if (id === 'intro') { cards(LINES.intro, done); return; }
    if (id === 'kinmaster' && typeof Cine !== 'undefined') { let ok = false; try { ok = Cine.play([{ flash: LINES.kinmaster }], () => { if (done) done(true); }); } catch (e) { ok = false; } if (!ok && done) done(false); return; }
    if (done) done(false); }
  return { play, once, skip: () => close(false), get playing() { return !!cur; } /* the opening cards have the night track on, and nothing pops up over them */, LINES };
})();
