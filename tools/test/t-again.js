const { open } = require('/home/claude/strata-test/harness');
(async () => { const h = await open(); await h.newGame('again-1'); await h.calm();
  const r = await h.ev(async () => { const out = {}; const said = []; const ds = Dialogue.show; Dialogue.show = (a, l, cb) => { said.push(a + ': ' + l[0]); }; const p = G.player;
    const n = Village.makeNpc(981, 'traveller', p.x + 2, p.z, 'Test Person', null, p.y, null, 'land'); n.onTalk = () => {}; let threw = null; try { Village.talk ? Village.talk(n) : null; } catch (e) { threw = e.message; } out.hasTalk = !!Village.talk; out.threw = threw; out.said = said.slice(); Dialogue.show = ds; return out; });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(h.errors.slice(0, 3))); await h.close(); })();
