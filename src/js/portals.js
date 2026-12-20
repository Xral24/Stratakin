'use strict';
// The portals (v314, Dude 20 Dec 2026: "the train wouldn't go to those new ones ... there could be a portal ... from each one. So you can go from one place to another, but for the dark
// ones, so the portal replaces the train for the dark ones ... make sure that the portals look reasonably cool"). This is how his warlords moved men and cells between keeps: an iron arch
// in each warlord's study. While he holds a keep its arch is dead. Settle the keep (the deal with a village elder) and the families keep it lit: it turns from his violet to a clear
// teal, and you can step through to any other lit arch. Stormspire and the lava plant have one each, lit once you have cut that feed. The train still serves the villages; these only join his places.
const Portals = (() => {
  let G = null, armed = true, open = false, hintT = 0, fxEl = null;
  const P = () => (G.stats.portals = G.stats.portals || {});
  const onEarth = () => G && G.world && G.world.preset && G.world.preset.id === 'earth';
  function nodes() { const out = []; if (!onEarth()) return out; const ks = (G.stats.keeps || {});
    for (const k of Keeps.sites()) { if (k.core) { if (ks['v3_' + k.id]) out.push({ id: 'plant', name: 'The lava plant', x: k.x + 8.5, y: k.y + 1, z: k.z + 1.5, lit: !!P().plant, why: 'It wakes when the heat cores are dead.' }); continue; }
      if (!ks['v3_' + k.id]) continue; const mx = Keeps.variant(k).mx; out.push({ id: k.id, name: k.name || 'A keep', x: k.x - 5 * mx + 0.5, y: k.y + 7, z: k.z + 2.6, lit: Keeps.isSettled(k.id), held: Keeps.isTaken(k.id), why: Keeps.isTaken(k.id) ? 'A dead arch. With nobody living here there is nobody to keep it lit.' : null }); }
    try { if (Citadel.open() && Citadel.C().stamped) { const s = Citadel.site(), all = Keeps.sites().filter(k => !k.core); out.push({ id: 'citadel', name: 'The Black Citadel', x: s.x + 15.5, y: s.y + 1, z: s.z + 0.5, lit: all.length > 0 && all.every(k => Keeps.isSettled(k.id)), why: 'His own arch, dead. It wakes when every keep of his has people living in it.' }); } } catch (e) {}
    try { const f = Sky.sites().find(q => q.kind === 'fort'); if (f) out.push({ id: 'storm', name: 'Stormspire', x: f.x - 9.5, y: f.y + 1, z: f.z + 9.5, lit: !!P().storm, why: 'It wakes when the storm cells are dead.' }); } catch (e) {}
    return out; }
  // ---- how it looks: an arch of black iron with claws at the crown and rune studs up the legs; inside it a slow spiral of light with a white heart, motes circling it
  const IRON = [0.13, 0.12, 0.16], IRON2 = [0.24, 0.22, 0.3];
  function archMesh(lit) { return R.entityMesh('portalarch1:' + (lit ? 1 : 0), (mb) => { const K = Sky.kit(mb), glow = lit ? [0.45, 1.0, 0.95] : [0.3, 0.12, 0.42];
    K.drum(0, 0, -0.25, 0.14, 2.3, 2.15, IRON2, { N: 14, course: 0.7, flat: true }); K.drum(0, 0, 0.14, 0.2, 1.9, 1.9, glow, { N: 14, course: 9, flat: true, em: lit });
    for (const sd of [-1, 1]) { mb.box(sd * 1.45 - 0.3, 0.14, -0.3, sd * 1.45 + 0.3, 2.6, 0.3, IRON); mb.box(sd * 1.45 - 0.38, 0.14, -0.38, sd * 1.45 + 0.38, 0.6, 0.38, IRON2); for (let i = 0; i < 5; i++) mb.blob(sd * 1.45 - 0.09, 0.85 + i * 0.38, 0.27, sd * 1.45 + 0.09, 1.03 + i * 0.38, 0.36, 1, glow, { emis: true, n: 2 }); }
    const N = 12; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI, a1 = (i + 1) / N * Math.PI, x0 = Math.cos(a0) * 1.45, y0 = 2.6 + Math.sin(a0) * 1.45, x1 = Math.cos(a1) * 1.45, y1 = 2.6 + Math.sin(a1) * 1.45; mb.box(Math.min(x0, x1) - 0.24, Math.min(y0, y1) - 0.24, -0.3, Math.max(x0, x1) + 0.24, Math.max(y0, y1) + 0.24, 0.3, i % 2 ? IRON : IRON2); if (i % 3 === 1) { const am = (a0 + a1) / 2; mb.blob(Math.cos(am) * 1.45 - 0.09, 2.6 + Math.sin(am) * 1.45 - 0.09, 0.27, Math.cos(am) * 1.45 + 0.09, 2.6 + Math.sin(am) * 1.45 + 0.09, 0.36, 1, glow, { emis: true, n: 2 }); } }
    for (const [ang, len] of [[0.55, 1.0], [1.05, 1.3], [1.571, 1.7], [2.09, 1.3], [2.59, 1.0]]) { const bx = Math.cos(ang) * 1.7, by = 2.6 + Math.sin(ang) * 1.7; for (let j = 0; j < 4; j++) { const t = j / 4, w = 0.2 * (1 - t) + 0.03, x = bx + Math.cos(ang) * len * t, y = by + Math.sin(ang) * len * t; mb.box(x - w, y - w, -w, x + w, y + w + len / 4, w, IRON); } } /* five claws standing off the crown */
    if (!lit) { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 1.15; mb.box(Math.cos(a) * r - 0.2, 1.75 + Math.sin(a) * r * 1.3 - 0.2, -0.04, Math.cos(a) * r + 0.2, 1.75 + Math.sin(a) * r * 1.3 + 0.2, 0.0, [0.07, 0.05, 0.1]); } for (let i = 0; i < 4; i++) mb.blob(-0.6 + i * 0.4 - 0.05, 1.2 + (i % 2) * 1.1, 0.0, -0.6 + i * 0.4 + 0.05, 1.3 + (i % 2) * 1.1, 0.06, 1, [0.5, 0.2, 0.7], { emis: true, n: 1 }); } }); }
  const FR = 16;
  function swirlMesh(f) { return R.entityMesh('portalswirl1:' + f, (mb) => { const rot = f / FR * (Math.PI * 2 / 3), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i / 30) * 1.2; mb.box(Math.cos(a) * r - 0.22, 1.75 + Math.sin(a) * r * 1.3 - 0.22, -0.06, Math.cos(a) * r + 0.22, 1.75 + Math.sin(a) * r * 1.3 + 0.22, -0.02, [0.03, 0.1, 0.2], 1, true); } /* the deep behind it */
    for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 13; i++) { const t = i / 12, r = 0.12 + t * 1.08, a = rot + arm * 2.0944 + t * 4.4, x = Math.cos(a) * r, y = 1.75 + Math.sin(a) * r * 1.28, w = 0.11 + t * 0.07, c = t < 0.35 ? mix([1, 1, 1], [0.5, 1.0, 0.95], t / 0.35) : mix([0.5, 1.0, 0.95], [0.1, 0.4, 0.9], (t - 0.35) / 0.65); mb.blob(x - w, y - w, -0.01, x + w, y + w, 0.07, 1, c, { emis: true, n: 2 }); }
    const pu = 0.26 + 0.05 * Math.sin(f / FR * Math.PI * 2); mb.blob(-pu, 1.75 - pu, 0, pu, 1.75 + pu, 0.14, 1, [1, 1, 1], { emis: true, n: 3 }); }); }
  function moteMesh() { return R.entityMesh('portalmote1', (mb) => { mb.blob(-0.06, -0.06, -0.06, 0.06, 0.06, 0.06, 1, [1.0, 0.9, 0.5], { emis: true, n: 2 }); }); }
  function entities() { if (!G || !onEarth()) return []; const p = G.player, out = [], t = performance.now() / 1000;
    for (const n of nodes()) { if (Math.hypot(p.x - n.x, p.z - n.z) > 70 || Math.abs(p.y - n.y) > 30) continue;
      out.push({ x: n.x, y: n.y, z: n.z, yaw: 0, scale: 1, hover: 0, skyMul: 1.15, isStatue: true, noOutline: true, mesh: archMesh(n.lit) });
      if (n.lit) { out.push({ x: n.x, y: n.y, z: n.z, yaw: 0, scale: 1, hover: 0, skyMul: 1, isFx: true, noOutline: true, mesh: swirlMesh(Math.floor(t * 14) % FR) });
        for (let i = 0; i < 7; i++) { const a = t * (0.7 + i * 0.07) + i * 0.9; out.push({ x: n.x + Math.cos(a) * 1.75, y: n.y + 1.75 + Math.sin(a * 1.3 + i) * 1.5, z: n.z + 0.3 + Math.sin(a * 2 + i) * 0.3, yaw: 0, scale: 0.7 + 0.5 * Math.abs(Math.sin(t * 3 + i)), hover: 0, skyMul: 1, isFx: true, noOutline: true, mesh: moteMesh() }); } } }
    return out; }
  // ---- stepping through
  function flash(mid, done) { if (typeof document === 'undefined') { mid(); done && done(); return; } if (!fxEl) { fxEl = document.createElement('div'); fxEl.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;opacity:0;background:radial-gradient(circle at center,#fff 0%,#9ff 18%,#2a8ad0 45%,#0a1030 100%);transition:opacity .45s ease-in'; document.body.appendChild(fxEl); }
    fxEl.style.opacity = '1'; setTimeout(() => { mid(); setTimeout(() => { fxEl.style.opacity = '0'; done && done(); }, 350); }, 520); }
  function travel(to) { const p = G.player; UI.sfx('zap'); flash(() => { G.world.ensureAround(Math.floor(to.x / CH), Math.floor(to.z / CH), 1, 99); p.x = to.x; p.y = to.y + 0.1; p.z = to.z + 1.8; p.yaw = Math.PI; p.vx = p.vy = p.vz = 0; p.fallStart = null; p.mount = null; armed = false; try { G.meshPass(99); } catch (e) {} }, () => { UI.sfx('quest'); UI.toast(`${to.name}. The arch closes to a slow turn behind you.`, 'good'); }); }
  function choose(here) { const dests = nodes().filter(n => n.lit && n.id !== here.id); if (!dests.length) { if (performance.now() > hintT) { hintT = performance.now() + 8000; UI.toast('The arch turns, but there is nowhere for it to open on yet. Light another: settle another keep.'); } return; }
    if (typeof document === 'undefined') return; open = true; try { G.setPaused(true); } catch (e) {}
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:55;display:flex;align-items:center;justify-content:center;background:rgba(6,10,24,.72)';
    const box = document.createElement('div'); box.style.cssText = 'min-width:240px;max-width:86vw;max-height:80vh;overflow:auto;background:#0e1626;border:2px solid #5fe8e0;border-radius:14px;padding:14px 14px 10px;box-shadow:0 0 28px rgba(95,232,224,.45);font-family:inherit;color:#dff';
    box.innerHTML = '<div style="font-weight:700;font-size:17px;margin-bottom:4px">The arch at ' + here.name + '</div><div style="opacity:.75;font-size:13px;margin-bottom:10px">Where does it open?</div>';
    const close = () => { el.remove(); open = false; armed = false; try { G.setPaused(false); } catch (e) {} };
    const p = G.player; dests.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    for (const d of dests) { const b = document.createElement('button'); b.textContent = d.name + '  ·  ' + Math.round(Math.hypot(d.x - p.x, d.z - p.z)) + ' paces'; b.style.cssText = 'display:block;width:100%;margin:6px 0;padding:11px 10px;border-radius:10px;border:1px solid #2a6a78;background:#12304a;color:#dff;font-size:15px;text-align:left'; b.onclick = () => { close(); travel(d); }; box.appendChild(b); }
    const c = document.createElement('button'); c.textContent = 'Step back'; c.style.cssText = 'display:block;width:100%;margin:10px 0 2px;padding:9px;border-radius:10px;border:1px solid #444;background:#1a1a22;color:#aab;font-size:14px'; c.onclick = close; box.appendChild(c); el.appendChild(box); document.body.appendChild(el); }
  function update(dt, p) { if (!G || !onEarth() || open) return; try { const w = Masts.power(); if (!w.storm) P().storm = true; if (!w.lava) P().plant = true; } catch (e) {}
    let near = null, nd = 1e9; for (const n of nodes()) { const d = Math.hypot(p.x - n.x, p.z - (n.z + 0.4)); if (Math.abs(p.y - n.y) < 3 && d < nd) { nd = d; near = n; } }
    if (!near || nd > 3.2) { armed = true; return; }
    if (nd < 1.3 && armed && !(typeof Battle !== 'undefined' && Battle.active) && !Dialogue.active()) { armed = false;
      if (near.lit) { if (!P().told) { P().told = true; G.explain && G.explain('His portals', 'This is how his warlords moved between their keeps. A lit arch opens on any other lit arch. A keep\'s arch stays lit only while people live there.'); } choose(near); }
      else if (near.why && performance.now() > hintT) { hintT = performance.now() + 8000; UI.toast(near.why + (near.held ? ' A village elder might send families.' : '')); } } }
  function init(g) { G = g; armed = true; open = false; }
  return { init, update, entities, nodes, travel };
})();
