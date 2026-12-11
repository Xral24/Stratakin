const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('toast-1'); await h.calm(); await new Promise(r => setTimeout(r, 6000));
  const r = await h.ev(async () => { const T = document.getElementById('toasts'), w = (ms) => new Promise(r => setTimeout(r, ms)), txt = () => [...T.children].map(d => d.textContent); const out = {};
    while (T.firstChild && T.children.length) { await w(600); if (!T.children.length) break; const d = T.firstChild; d.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, bubbles: true })); d.dispatchEvent(new PointerEvent('pointerup', { clientX: 100, bubbles: true })); await w(400); if (out.g = (out.g || 0) + 1, out.g > 12) break; }
    for (let i = 1; i <= 5; i++) UI.toast('note ' + i); UI.toast('note 2'); await w(300); out.first = txt();
    const d = T.firstChild; d.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, bubbles: true })); d.dispatchEvent(new PointerEvent('pointermove', { clientX: 190, bubbles: true })); d.dispatchEvent(new PointerEvent('pointerup', { clientX: 190, bubbles: true })); await w(500); out.afterSwipe = txt();
    UI.toast('keep me', 'good'); document.body.classList.add('cine-on'); await w(700); out.inFight = txt(); UI.toast('fight note'); await w(400); out.fightNote = txt(); await w(5500); document.body.classList.remove('cine-on'); await w(800); out.afterFight = txt(); return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
