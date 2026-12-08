// The night at the Pit when you lose one (v116, job 4 in SUNDAY.md; his idea, 29 Nov). The first time you stand in front of Umbrarch it does not fight your Kin: it reaches past you for
// someone you know, and starts to unweave him. Your two closest Kin, by bond and not by level, are between it and him before you have said a word. One can hold it long enough.
// You choose which. It comes apart into thread while you get out. Nobody says it can come back. Its record is kept in G.stats.unwoven (the cartridge goes dark, not blank),
// and it leaves what it knew to the one that went with you. If you have fewer than two woven Kin with you there is nobody to step forward and the scene does not happen.
const Unweave = (() => {
  let G = null;
  function init(g) { G = g; }
  const woven = (k) => !!k && !!k.sp && !k.unwoven && !k.sp.dino && !k.sp.apex && k.hp > 0;
  const bondOf = (k) => (k.bonded ? 2 : 0) + (k.bond || 0) + (k.trust || 0) * 0.01 + (k.level || 0) * 1e-5;
  function pair() { return G.kin.filter(woven).sort((a, b) => bondOf(b) - bondOf(a)).slice(0, 2); }
  const due = () => !!G && !(G.stats.unwoven) && !G.stats.unweaveSeen && pair().length === 2;
  /* two names, one tap. No way out of it but choosing */
  function ask(a, b, pick) { const el = document.createElement('div'); el.id = 'unweave'; el.style.cssText = 'position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(6,4,12,.82);color:#f4ecff;font:600 17px/1.35 Georgia,serif;text-align:center;padding:24px';
    el.innerHTML = '<div style="max-width:30em">They are both looking back at you.<br>One of them stays.</div>'; for (const k of [a, b]) { const bt = document.createElement('button'); bt.textContent = KIN.name(k) + ' stays'; bt.dataset.k = k.id; bt.style.cssText = 'font:700 18px Georgia,serif;padding:16px 26px;min-width:15em;border-radius:12px;border:1px solid #b89cff;background:#1c1230;color:#f4ecff'; bt.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); el.remove(); pick(k); }); el.appendChild(bt); } document.body.appendChild(el); G.player.frozen = true; }
  function lose(x, y, done) { const i = G.kin.indexOf(x); if (i >= 0) G.kin.splice(i, 1); if (G.activeIdx >= G.kin.length) G.activeIdx = Math.max(0, G.kin.length - 1); const ai = G.kin.indexOf(y); if (ai >= 0) G.activeIdx = ai;
    G.stats.unwoven = { kin: KIN.serialize(x), day: G.dayCount || 0, name: KIN.name(x), with: y.id }; G.stats.unweaveSeen = true; try { const id = x.sigId || x.sp.sigId || KIN.nativeId(x.sp); if (id && KIN.SIGS && KIN.SIGS[id] && !y.sigId) y.sigId = id; } catch (err) { /* it had nothing of its own to leave */ } y.keeps = KIN.name(x); y.bond = Math.max(y.bond || 0, 1); y.bonded = true;
    const X = KIN.name(x), Y = KIN.name(y); UI.sfx('hurt'); G.player.frozen = false;
    Dialogue.show('The Pit', [X + ' does not look back again. It walks into the light coming off Umbrarch, and the light takes it a strand at a time, slowly, the way frost goes off a window.', Y + ' has the boy by the collar and is hauling him up the steps. You run.', 'At the top you look down once. There is nothing on the sand where it stood. Not a mark.', 'Its cartridge is still in your binder. The picture has gone dark. Not blank. Dark.'], () => { UI.toast(X + ' is gone. ' + Y + ' carries what it knew.', 'bad'); if (done) done(); }); }
  /* the whole scene. done() is called when it is over, or straight away if it does not apply */
  function scene(done) { if (!due()) { if (done) done(); return false; } const [a, b] = pair(), A = KIN.name(a), Bn = KIN.name(b), kid = (typeof Episodes !== 'undefined' && Episodes.KID) || 'the boy';
    Dialogue.show('The Pit', ['Umbrarch does not look at your Kin. It looks past you, up into the rows, at ' + kid + ', who got here first, as he always does.', 'He has gone white. There is a thread coming off his sleeve, bright, going up into the air toward it. Then another.', 'It is unweaving him. Not hurting him. Undoing him, the way you would pull a row out of knitting.', A + ' and ' + Bn + ' are already past you. Neither waited to be asked. They stop side by side between it and the boy, and both look back at you.', 'One of them can hold it long enough for the rest of you to get out. Only one. They know it. They are asking you which.'], () => ask(a, b, (x) => lose(x, x === a ? b : a, done))); return true; }
  return { init, scene, due, pair, _lose: lose };
})();
