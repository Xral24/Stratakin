'use strict';
// HUD, panels (Kin, Fusion, Craft, Quests, Menu), start screen, toasts and tiny synth sounds.
const UI = (() => {
  let G = null; const el = {};
  let panelOpen = null, fusionState = null, soundOn = true, audioCtx = null, securePicking = false;
  const q = (id) => document.getElementById(id);
  function init(game) {
    G = game;
    ['hud', 'hearts', 'breath', 'breath-fill', 'trainer-lvl', 'trainer-xp', 'where', 'weather', 'quest-hint', 'mine-bar', 'mine-fill', 'hotbar', 'item-name', 'touch-ui', 'toasts', 'panel', 'panel-title', 'panel-body', 'panel-close', 'start', 'start-buttons', 'starter-pick', 'starters', 'how', 'loading', 'kin-count', 'quest-dot', 'btn-jump', 'btn-sneak', 'vignette', 'hurt', 'crosshair'].forEach(id => el[id] = q(id));
    document.querySelectorAll('.hbtn[data-panel]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.panel)));
    { const mb = q('hb-menu'); if (mb) mb.addEventListener('click', () => { if (panelOpen) closePanel(); else openPanel('menu'); }); }
    { const qh = q('quest-hint'); if (qh) { if (localStorage.getItem('stratakin.questMini') === '1') qh.classList.add('mini'); qh.addEventListener('click', () => { const m = !qh.classList.contains('mini'); qh.classList.toggle('mini', m); qh.classList.remove('news'); try { localStorage.setItem('stratakin.questMini', m ? '1' : '0'); } catch (e) {} sfx('click'); }); } } /* the quest line folds away to a dot with a tap, and stays folded */
    { const ld = document.getElementById('hb-ld'); if (ld) ld.addEventListener('click', () => { if (typeof Linkdown === 'undefined' || (typeof Battle !== 'undefined' && Battle.active)) return; closePanel(); Linkdown.play({ practice: true, mode: 'friendly', champ: 'Dealer', tier: 2, skill: 0.5 }); }); }
    { // the bag pill: tap opens the bag, a swipe left or right moves to the next or previous thing you carry, no panel needed
      const bb = q('btn-bag'); let sx = null, swiped = false;
      bb.addEventListener('pointerdown', (e) => { sx = e.clientX; swiped = false; });
      bb.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) < 28) return; swiped = true; const p = G.player; const hb = p.hotbar(); if (hb.length < 2) return; p.sel = (U.clamp(p.sel, 0, hb.length - 1) + (dx < 0 ? 1 : hb.length - 1)) % hb.length; renderHotbar(); sfx('click'); bb.classList.remove('slide-l', 'slide-r'); void bb.offsetWidth; bb.classList.add(dx < 0 ? 'slide-l' : 'slide-r'); });
      bb.addEventListener('pointercancel', () => { sx = null; });
      bb.addEventListener('click', () => { if (swiped) { swiped = false; return; } openPanel('bag'); });
    }
    el['panel-close'].addEventListener('click', closePanel);
    el.panel.addEventListener('click', (e) => { if (e.target === el.panel) closePanel(); });
    el.hotbar.addEventListener('click', (e) => { const s = e.target.closest('.slot'); if (s) { G.player.sel = +s.dataset.i; renderHotbar(); } });
    // touch buttons
    const jb = el['btn-jump'], sb = el['btn-sneak'];
    const press = (ev, v) => { ev.preventDefault(); Controls.input.touchJump = v; if (v) Controls.input.jumpPressed = true; };
    jb.addEventListener('touchstart', (e) => press(e, true), { passive: false }); jb.addEventListener('touchend', (e) => press(e, false), { passive: false }); jb.addEventListener('touchcancel', (e) => press(e, false), { passive: false });
    jb.addEventListener('mousedown', (e) => press(e, true)); jb.addEventListener('mouseup', (e) => press(e, false));
    // ▼: hold it to go down (ship, wings, flying mounts, ladders, water); a quick tap on foot locks a sneak, tap again to stand up
    const down = { held: false, locked: false, t0: 0, unlocking: false };
    const syncDown = () => { Controls.input.touchSneak = down.held || down.locked; sb.classList.toggle('on', down.locked); };
    const downStart = (e) => { e.preventDefault(); if (down.locked) { down.locked = false; down.unlocking = true; } else { down.held = true; down.t0 = performance.now(); down.unlocking = false; } syncDown(); };
    const downEnd = (e) => { e.preventDefault(); const p = G.player; const onFoot = p && !p.flying && !p.mount && !p.gliding;
      if (down.held && !down.unlocking && onFoot && performance.now() - down.t0 < 280) down.locked = true;
      down.held = false; syncDown(); };
    sb.addEventListener('touchstart', downStart, { passive: false }); sb.addEventListener('touchend', downEnd, { passive: false }); sb.addEventListener('touchcancel', downEnd, { passive: false });
    sb.addEventListener('mousedown', downStart); sb.addEventListener('mouseup', downEnd);
    const bs = q('btn-snare'), br = q('btn-ride');
    const tap = (el, fn) => { el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false }); el.addEventListener('click', fn); };
    tap(bs, () => G.stealthSnare()); tap(q('btn-deploy'), () => G.deployKin()); tap(br, () => G.toggleRide()); { const bb = q('btn-block'); const on = (e) => { e.preventDefault(); e.stopPropagation(); G.blockHeld = true; bb.classList.add('held'); }, off = (e) => { if (e) e.stopPropagation(); G.blockHeld = false; bb.classList.remove('held'); }; bb.addEventListener('pointerdown', on); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bb.addEventListener(ev, off); } tap(q('btn-ship'), () => G.boardShip());

  }
  // ---------- sounds ----------
  function audio() { try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); return audioCtx; } catch (e) { return null; } }
  /* v337 (Dude, 23 Dec: "at the very beginning, when Maren is speaking with us, there's no music whatsoever ... for the first 10 or 15 seconds it's completely bland, no noise").
     A phone only lets sound start inside a tap. The sound engine was made after the world had loaded, well after the tap on New game, so it was born asleep, and nothing in Maren's talk tried to wake it:
     the first thing that did was the tap that ate the bread. Now every finger lifted off the screen wakes it, starting with the tap on the title screen, so it is already running when the game opens. */
  function wakeSound() { try { if (!soundOn) return; const c = audio(); if (c && c.state !== 'running') c.resume().catch(() => {}); if (typeof Music !== 'undefined' && Music.kick) Music.kick(); } catch (e) {} }
  if (typeof window !== 'undefined') for (const ev of ['touchend', 'pointerup', 'mouseup', 'click', 'keydown']) window.addEventListener(ev, wakeSound, { capture: true, passive: true });
  /* ---- recorded sounds (made on Higgsfield, assets/*.mp3), beside the synthesised bleeps of sfx() ----
     sample(name, delay, vol) plays one if it has been fetched and decoded and says so (true); the first call for a name starts the fetch and returns false,
     so a caller can fall back to a bleep that once. preload(names) fetches ahead. Silent when sound is off. */
  const SAMPLES = new Map(); let PACK = null; /* assets/sounds.json: every sound in one fetch ({ name: base64 mp3 }), packed by tools/art/pack_sounds.py */
  function pack() { if (PACK) return PACK; const f = 'assets/sounds.json', url = (window.STRATAKIN_ASSETS && window.STRATAKIN_ASSETS[f]) || f; PACK = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); PACK.catch(err => console.warn('sounds: ' + (err && err.message))); return PACK; }
  function sampleLoad(name) { if (SAMPLES.has(name)) return SAMPLES.get(name); const rec = { buf: null, state: 'loading' }; SAMPLES.set(name, rec);
    try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      pack().then(d => { const b64 = d[name]; if (!b64) throw new Error('not in the pack'); const raw = atob(b64), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); return audioCtx.decodeAudioData(u8.buffer); }).then(buf => { rec.buf = buf; rec.state = 'ready'; }).catch(err => { rec.state = 'failed'; console.warn('sound ' + name + ': ' + (err && err.message)); });
    } catch (e) { rec.state = 'failed'; } return rec; }
  function sample(name, delay, vol, from) { /* from: start this many seconds into the recording */ const rec = sampleLoad(name); if (!soundOn) return rec.state === 'ready'; if (rec.state !== 'ready' || !audioCtx) return false;
    try { if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {}); const src = audioCtx.createBufferSource(), g = audioCtx.createGain(); src.buffer = rec.buf; g.gain.value = vol == null ? 0.5 : vol; src.connect(g); g.connect(audioCtx.destination); src.start(audioCtx.currentTime + (delay || 0), Math.max(0, from || 0)); return true; } catch (e) { return false; } }
  // a sound handed over as data (the fused Kin's signature attacks carry their own, in one small file with their pictures)
  function sampleData(name, b64) { if (SAMPLES.has(name) && SAMPLES.get(name).state !== 'failed') return; const rec = { buf: null, state: 'loading' }; SAMPLES.set(name, rec);
    try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); const raw = atob(b64), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
      audioCtx.decodeAudioData(u8.buffer).then(buf => { rec.buf = buf; rec.state = 'ready'; }).catch(() => { rec.state = 'failed'; }); } catch (e) { rec.state = 'failed'; } }
  function preload(names) { for (const n of names) sampleLoad(n); }
  /* v301: an electric guitar made in code for Power Up (Dude, 20 Dec: 'a guitar riff, something pretty cool'). Each string is a Karplus-Strong pluck
     (a burst of noise fed round a delay the length of the note, softening every pass), three strings make a power chord (root, fifth, octave), and it all
     goes through a hard clipper and a speaker-cabinet filter so it growls. 'surge' is the riff when you power up; 'hit' is one stab on every blow. */
  const ksCache = new Map();
  function ksString(ctx, f, dur) { const key = Math.round(f * 10) + ':' + dur; let b = ksCache.get(key); if (b) return b; const sr = ctx.sampleRate, n = Math.floor(sr * dur), P = Math.max(2, Math.round(sr / f)), line = new Float32Array(P); b = ctx.createBuffer(1, n, sr); const d = b.getChannelData(0);
    for (let i = 0; i < P; i++) line[i] = Math.random() * 2 - 1; let k = 0; for (let i = 0; i < n; i++) { const a = line[k], c = line[(k + 1) % P]; line[k] = (a + c) * 0.5 * 0.997; d[i] = a; k = (k + 1) % P; } if (ksCache.size > 40) ksCache.clear(); ksCache.set(key, b); return b; }
  let ampCurve = null; const amp = () => { if (ampCurve) return ampCurve; const N = 2048; ampCurve = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1; ampCurve[i] = Math.tanh(x * 9) * 0.9; } return ampCurve; };
  function chord(ctx, out, t, root, dur, palm) { const ring = palm ? 0.16 : dur; for (const [m, v] of [[1, 1], [1.4983, 0.8], [2, 0.6]]) { const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = ksString(ctx, root * m, Math.min(1.6, ring + 0.1)); g.gain.setValueAtTime(v * 0.5, t); g.gain.setValueAtTime(v * 0.5, t + ring * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + ring); src.connect(g); g.connect(out); src.start(t); src.stop(t + ring + 0.05); } }
  let riffEnd = 0; /* v362: when the riff now playing will have died away, by the clock on the wall, so that a screen can wait for exactly that (the cartridge's download) */
  function riff(kind) { if (!soundOn) return; const ctx = audio(); if (!ctx) return; try { riffEnd = performance.now() + (kind === 'surge' ? 3040 : kind === 'doom' ? 2420 : kind === 'hero' ? 2700 : 680); const t = ctx.currentTime + 0.02, pre = ctx.createGain(), sh = ctx.createWaveShaper(), cab = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), vol = ctx.createGain();
      pre.gain.value = 1.6; sh.curve = amp(); sh.oversample = '2x'; cab.type = 'lowpass'; cab.frequency.value = 3400; cab.Q.value = 0.8; mid.type = 'peaking'; mid.frequency.value = 900; mid.gain.value = 4; vol.gain.value = kind === 'hit' ? 0.075 : 0.1;
      pre.connect(sh); sh.connect(mid); mid.connect(cab); cab.connect(vol); vol.connect(ctx.destination);
      const E = 82.41, G2 = 98.0, A = 110.0, D = 73.42, Bb = 116.54;
      if (kind === 'surge') { /* chug chug chug, G, A, chug chug, then the big E left to ring */ [[0, E, 1], [0.13, E, 1], [0.26, E, 1], [0.39, G2, 0, 0.22], [0.62, A, 0, 0.22], [0.86, E, 1], [0.97, E, 1], [1.1, Bb, 0, 0.18], [1.3, A, 0, 0.2], [1.52, E, 0, 1.5]].forEach(([dt, f, palm, d]) => chord(ctx, pre, t + dt, f, d || 0.2, !!palm)); }
      else if (kind === 'doom') { /* v328 his sting: the low E left hanging, the flat fifth over it, two sullen chugs, and back down. The hero's riff climbs; this one sulks */ vol.gain.value = 0.085; [[0, E, 0, 0.5], [0.5, Bb, 0, 0.45], [0.98, D, 1], [1.12, D, 1], [1.3, E, 0, 1.1]].forEach(([dt, f, palm, d]) => chord(ctx, pre, t + dt, f, d || 0.2, !!palm)); }
      else if (kind === 'hero') { /* v337 the riff for an unlock: two chugs, then it climbs E, G, A, B and lands on the high E, which is left to ring. 'doom' sulks its way down; this one goes up */ const B2 = 123.47; vol.gain.value = 0.11; [[0, E, 1], [0.12, E, 1], [0.25, G2, 0, 0.2], [0.47, A, 0, 0.2], [0.7, B2, 0, 0.24], [0.98, E * 2, 0, 1.7], [0.98, E, 0, 1.7]].forEach(([dt, f, palm, d]) => chord(ctx, pre, t + dt, f, d || 0.2, !!palm)); }
      else { const roots = [E, G2, A, D], f = roots[Math.floor(Math.random() * roots.length)]; chord(ctx, pre, t, f, 0.12, true); chord(ctx, pre, t + 0.1, f, 0.55, false); }
    } catch (e) { /* no sound is better than a stall */ } }
  function sfx(name) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const t = audioCtx.currentTime;
      const tone = (f0, f1, dur, type = 'square', vol = 0.08, delay = 0) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type; o.frequency.setValueAtTime(f0, t + delay); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + delay + dur);
        g.gain.setValueAtTime(vol, t + delay); g.gain.exponentialRampToValueAtTime(0.001, t + delay + dur);
        o.connect(g); g.connect(audioCtx.destination); o.start(t + delay); o.stop(t + delay + dur + 0.02);
      };
      /* v337: sounds made of air (steam, a crowd, brakes): filtered noise with its own swell and fade */
      const hiss = (dur, f0, f1, vol = 0.08, delay = 0, type = 'bandpass', q = 0.8, att = 0.02) => { if (!sfx.nz) { const nb = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 3.2), audioCtx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; sfx.nz = nb; }
        const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(); src.buffer = sfx.nz; src.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t + delay); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + delay + dur);
        g.gain.setValueAtTime(0.0001, t + delay); g.gain.exponentialRampToValueAtTime(vol, t + delay + att); g.gain.exponentialRampToValueAtTime(0.0008, t + delay + dur); src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start(t + delay, Math.random() * 2); src.stop(t + delay + dur + 0.05); };
      if (name.slice(0, 4) === 'hoop') { const f = 523.25 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][Math.max(0, Math.min(7, (+name.slice(4) || 1) - 1))] / 12); tone(f, f, 0.24, 'triangle', 0.09); tone(f * 2, f * 2.01, 0.34, 'sine', 0.045, 0.02); tone(f * 3, f * 3, 0.12, 'sine', 0.02, 0.01); return; } /* v366 the Ringfall: one note up the scale for each hoop taken in a fall */
      switch (name) {
        case 'slowdown': tone(520, 62, 1.1, 'sine', 0.09); tone(260, 40, 1.2, 'triangle', 0.05, 0.03); hiss(1.0, 2400, 200, 0.05, 0, 'lowpass', 0.7, 0.05); break; /* v338 time running down */
        case 'glowrise': tone(196, 1175, 2.9, 'sine', 0.05); tone(294, 1760, 2.9, 'triangle', 0.025, 0.05); for (let i = 0; i < 9; i++) tone(1568 + i * 196, 1568 + i * 196, 0.35, 'sine', 0.018, 0.5 + i * 0.26); break; /* light gathering: a long climb, with bright notes picked out on the way up */
        case 'charge': tone(330, 2640, 0.45, 'sawtooth', 0.04); tone(660, 3520, 0.45, 'sine', 0.035); hiss(0.45, 800, 5200, 0.05, 0, 'bandpass', 2, 0.3); break; /* something swelling to bursting */
        case 'lance': hiss(0.55, 6000, 700, 0.2, 0, 'highpass', 0.6, 0.004); tone(1900, 70, 0.55, 'sawtooth', 0.12); tone(95, 38, 0.9, 'sine', 0.2, 0.02); tone(3200, 400, 0.25, 'square', 0.05); break; /* it lets go: a crack, a falling scream, a thump under them */
        case 'steam': hiss(1.8, 5200, 2600, 0.12, 0, 'highpass', 0.5, 0.06); hiss(1.2, 1800, 900, 0.05, 0.05); break; /* the cylinders blown clear as she stops */
        case 'chuff': hiss(0.17, 430, 250, 0.14, 0, 'bandpass', 1.2, 0.012); tone(92, 60, 0.12, 'sine', 0.07); break; /* one beat of the engine */
        case 'gong': tone(147, 142, 2.2, 'sine', 0.14); tone(220, 212, 1.7, 'sine', 0.07); tone(331, 322, 1.2, 'triangle', 0.045); tone(587, 560, 0.7, 'sine', 0.03); tone(880, 700, 0.18, 'square', 0.02); hiss(0.3, 2600, 500, 0.06, 0, 'bandpass', 0.9, 0.004); break; /* v360 beaten bronze: one low stroke that goes on */
        case 'bell': for (const d of [0, 0.42, 0.84]) { tone(1318, 1310, 0.75, 'sine', 0.085, d); tone(2637, 2620, 0.4, 'sine', 0.03, d); tone(1976, 1965, 0.55, 'triangle', 0.025, d); } break; /* the station bell, three strokes */
        case 'brake': tone(2900, 2300, 1.3, 'sine', 0.03); tone(3350, 2500, 1.2, 'triangle', 0.018, 0.05); hiss(1.2, 3000, 1500, 0.04, 0, 'bandpass', 3); break; /* iron on iron */
        case 'cheer': hiss(2.6, 900, 1300, 0.11, 0, 'bandpass', 0.7, 0.5); hiss(2.2, 2200, 2600, 0.05, 0.2, 'bandpass', 1.0, 0.6); for (let i = 0; i < 7; i++) tone(500 + Math.random() * 500, 800 + Math.random() * 600, 0.28, 'triangle', 0.018, 0.2 + Math.random() * 1.5); break; /* a crowd going up */
        case 'clack': tone(190, 90, 0.09, 'square', 0.1); tone(900, 400, 0.05, 'square', 0.04, 0.02); hiss(0.08, 1500, 700, 0.07); break; /* a lever thrown, a signal arm dropping */
        case 'steamwhistle': for (const f of [698.5, 880, 1046.5]) { tone(f * 0.97, f, 0.14, 'sawtooth', 0.028); tone(f, f * 0.995, 1.7, 'sawtooth', 0.034, 0.12); tone(f * 2, f * 1.99, 1.5, 'sine', 0.018, 0.12); } hiss(1.9, 3800, 3000, 0.05, 0, 'highpass', 0.5, 0.08); break; /* a long three-note chime whistle with the steam in it */
        case 'fanfare': { const seq = [[329.63, 0, 0.12], [329.63, 0.12, 0.12], [392, 0.25, 0.2], [440, 0.47, 0.2], [493.88, 0.7, 0.26], [659.25, 0.98, 1.5]]; for (const [f, d, len] of seq) { tone(f, f, len, 'sawtooth', 0.045, d); tone(f * 0.5, f * 0.5, len, 'square', 0.022, d); tone(f * 2, f * 2, len * 0.8, 'triangle', 0.02, d); } tone(493.88, 493.88, 1.5, 'sawtooth', 0.03, 0.98); for (const [f, d] of [[1318.5, 1.0], [1975.5, 1.12], [2637, 1.24]]) tone(f, f, 0.5, 'sine', 0.035, d); break; } /* brass under the hero's riff, the same six steps, and three bright notes on top where it lands */
        case 'mine': tone(180, 120, 0.06, 'square', 0.05); break;
        case 'laugh': for (let i = 0; i < 5; i++) { tone(330 - i * 26, 250 - i * 24, 0.13, 'sawtooth', 0.06, i * 0.19); tone(165 - i * 13, 125 - i * 12, 0.13, 'square', 0.035, i * 0.19); } break; /* ha, ha, ha, ha, haaa: five barks going down */
        case 'gift': tone(784, 784, 0.1, 'triangle', 0.08); tone(988, 988, 0.1, 'triangle', 0.08, 0.1); tone(1175, 1175, 0.1, 'triangle', 0.08, 0.2); tone(1568, 1568, 0.3, 'triangle', 0.09, 0.3); tone(784, 1568, 0.3, 'sine', 0.04, 0.3); break; /* something put in your hands: four notes going up */
        case 'glide': tone(180, 520, 0.9, 'sine', 0.07); tone(360, 1040, 0.9, 'sine', 0.03, 0.05); break; /* the Moon's Glide winding up: no whistle, a rising hum */
        case 'righorn': tone(98, 92, 0.5, 'sawtooth', 0.11); tone(147, 139, 0.5, 'sawtooth', 0.07); tone(98, 90, 0.8, 'sawtooth', 0.11, 0.6); tone(147, 136, 0.8, 'sawtooth', 0.07, 0.6); break; /* Halo's Rig: two blasts on a horn made from something large */
        case 'whistle': tone(880, 868, 0.32, 'sine', 0.09); tone(1108, 1094, 0.32, 'sine', 0.07); tone(880, 868, 0.55, 'sine', 0.09, 0.42); tone(1108, 1094, 0.55, 'sine', 0.07, 0.42); break;
        case 'gem': tone(1320, 1760, 0.08, 'sine', 0.06); tone(1980, 2640, 0.11, 'sine', 0.04, 0.05); break;
        case 'gemBig': tone(880, 1320, 0.12, 'triangle', 0.08); tone(1320, 1760, 0.14, 'sine', 0.07, 0.09); tone(1760, 2640, 0.22, 'sine', 0.06, 0.18); break;
        case 'break': tone(300, 80, 0.15, 'sawtooth', 0.08); break;
        case 'place': tone(220, 330, 0.08, 'triangle', 0.08); break;
        case 'hit': tone(240, 90, 0.18, 'sawtooth', 0.1); break;
        case 'zap': tone(1400, 260, 0.14, 'sawtooth', 0.06); tone(2200, 500, 0.1, 'square', 0.03); break; /* a ray gun */
        case 'hit2': tone(320, 70, 0.25, 'sawtooth', 0.12); tone(600, 200, 0.12, 'square', 0.05, 0.05); break;
        case 'twang': tone(180, 95, 0.22, 'triangle', 0.11); tone(900, 300, 0.07, 'sawtooth', 0.035); break; /* a bowstring let go */
        case 'thunk': tone(140, 60, 0.09, 'square', 0.06); break; /* an arrow going into wood or earth */
        case 'creak': tone(90, 120, 0.12, 'triangle', 0.035); break; /* a bow coming to full draw */
        case 'miss': tone(500, 700, 0.12, 'sine', 0.05); break;
        case 'util': tone(440, 660, 0.2, 'triangle', 0.07); break;
        case 'win': tone(440, 440, 0.1, 'square', 0.07); tone(554, 554, 0.1, 'square', 0.07, 0.1); tone(659, 659, 0.25, 'square', 0.08, 0.2); break;
        case 'down': tone(300, 60, 0.4, 'sawtooth', 0.09); break;
        case 'snare': tone(900, 1200, 0.1, 'sine', 0.06); break;
        case 'caught': tone(523, 523, 0.1, 'square', 0.07); tone(659, 659, 0.1, 'square', 0.07, 0.12); tone(784, 784, 0.1, 'square', 0.07, 0.24); tone(1046, 1046, 0.3, 'square', 0.08, 0.36); break;
        case 'level': tone(660, 990, 0.25, 'triangle', 0.08); break;
        case 'quest': tone(520, 780, 0.15, 'triangle', 0.08); tone(780, 1040, 0.25, 'triangle', 0.08, 0.15); break;
        case 'hurt': tone(200, 100, 0.2, 'square', 0.1); break;
        case 'alert': tone(700, 900, 0.08, 'square', 0.05); break;
        case 'fuse': tone(200, 1200, 0.6, 'sawtooth', 0.08); tone(1200, 600, 0.4, 'triangle', 0.08, 0.5); break;
        case 'rumble': tone(70, 38, 0.9, 'sawtooth', 0.12); tone(55, 30, 1.1, 'square', 0.06, 0.2); break;
        case 'mirtick': tone(1760, 1900, 0.09, 'sine', 0.09); tone(3520, 3300, 0.14, 'triangle', 0.035, 0.01); break; /* v356 a mirror goes round a notch: glass on a ratchet */
        case 'mirlock': tone(1318, 1318, 0.5, 'sine', 0.09); tone(1976, 1976, 0.6, 'sine', 0.07, 0.08); tone(2637, 2637, 0.8, 'sine', 0.06, 0.16); break; /* and comes true: three glasses struck */
        case 'beamup': tone(110, 440, 1.3, 'sine', 0.1); tone(220, 880, 1.3, 'triangle', 0.05, 0.05); tone(880, 1760, 0.7, 'sine', 0.05, 0.9); break; /* the dock's own beam takes the light */
        case 'drum': tone(92, 46, 0.55, 'sine', 0.3); tone(184, 70, 0.12, 'triangle', 0.16); tone(61, 40, 0.9, 'sine', 0.12, 0.03); break; /* v354 the worm's drum: a hide as wide as a cartwheel, hit once */
        case 'thud': tone(48, 30, 0.7, 'sine', 0.2); tone(64, 34, 0.5, 'triangle', 0.07, 0.05); break; /* and her answer, from under the sand */
        case 'shriek': tone(1250, 2350, 0.16, 'sawtooth', 0.085); tone(2350, 1500, 0.5, 'sawtooth', 0.085, 0.16); tone(1900, 3100, 0.14, 'square', 0.03, 0.02); tone(3000, 1700, 0.45, 'square', 0.028, 0.18); break; /* the Duneshrike: up like a blade on a stone, and down */
        case 'wormcall': tone(50, 86, 0.9, 'sawtooth', 0.13); tone(75, 129, 0.9, 'triangle', 0.08); tone(86, 44, 1.5, 'sawtooth', 0.12, 0.85); tone(129, 66, 1.5, 'triangle', 0.07, 0.85); tone(40, 33, 2.3, 'sine', 0.1, 0.1); break; /* v353 the worm's own voice: up from the bottom of her and down again, longer than a man can hold a breath */
        case 'whistle': tone(2200, 500, 1.6, 'sine', 0.07); tone(1800, 420, 1.4, 'triangle', 0.03, 0.1); break;
      }
    } catch (e) { /* audio refused */ }
  }
  // ---------- HUD ----------
  // hit numbers: a figure rises off whoever took the blow and fades. kind: '' plain, 'crit', 'eff' (hit hard), 'weak' (shrugged off), 'hurt' (yours taking it), 'heal'
  const floaters = [];
  function floater(x, y, z, text, kind = '') {
    const host = document.getElementById('floaters'); if (!host) return;
    const d = document.createElement('div'); d.className = 'flt ' + kind; d.textContent = text; d.style.opacity = '0'; host.appendChild(d);
    floaters.push({ x, y, z, el: d, t: 0, dur: kind === 'crit' ? 1.15 : 0.95, drift: (Math.random() - 0.5) * 0.6 });
    if (floaters.length > 24) { const f = floaters.shift(); f.el.remove(); }
  }
  function floatersTick(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i]; f.t += dt; const u = f.t / f.dur;
      if (u >= 1) { f.el.remove(); floaters.splice(i, 1); continue; }
      const pr = R.project(f.x + f.drift * u, f.y + 0.9 * u + 0.4 * Math.sin(u * 3.1), f.z); if (!pr || !pr.on) { f.el.style.opacity = '0'; continue; }
      const sc = (f.el.classList.contains('crit') ? 1.25 : 1) * (u < 0.12 ? 0.6 + u * 3.5 : 1.02 - u * 0.12);
      f.el.style.transform = `translate(${pr.x.toFixed(1)}px, ${pr.y.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`; f.el.style.opacity = u > 0.65 ? ((1 - u) / 0.35).toFixed(2) : '1';
    }
  }
  /* v152, pop-ups one at a time (Dude, 11 Dec: 'way too many all of a sudden', a third of the screen, and old ones still arriving over the top of a fight).
     One shows; the rest wait their turn. Swipe it sideways, or tap it, and it goes at once and the next comes. A small count says how many are waiting. The same message is never queued twice.
     When a fight starts, whatever was showing or waiting from before it is cleared out of the way: ordinary notes are dropped, the ones marked good or bad wait until the fight is over. Notes raised during a fight are about the fight and show as normal. */
  /* v154, what is working on you and for how long (Dude, 11 Dec: drink a broth and there should be a little gauge that runs down, empty when it is spent).
     A small bar under your hearts for each timed thing: the broth's warmth, an amulet, going unnoticed. It drains as the time goes, turns red and blinks in the last stretch, and goes when it is done. */
  let fxSig = '';
  function effects() { const now = performance.now(), L = [], add = (id, icon, name, until, total, col) => { const left = (until || 0) - now; if (left > 0) L.push({ id, icon, name, f: U.clamp(left / (total || left), 0, 1), s: Math.ceil(left / 1000), col }); };
    add('warm', '♨', 'Warm', G.warmUntil, G.warmFor || 240000, '#ffab4a'); add('shadow', '◐', 'Unnoticed', G.shadowUntil, G.shadowFor, '#b9a2ff'); { const A = G.amulet; if (A && A.until > now) add('amu', '✦', A.name || 'Amulet', A.until, A.total, '#7fe0ff'); }
    let box = document.getElementById('effects'); if (!box) { if (!L.length) return; box = document.createElement('div'); box.id = 'effects'; box.style.cssText = 'display:flex;flex-direction:column;gap:3px;margin-top:4px;pointer-events:none'; el.hearts.insertAdjacentElement('afterend', box); }
    const sig = L.map(e => e.id).join(','); if (sig !== fxSig) { fxSig = sig; box.innerHTML = L.map(e => `<div data-fx="${e.id}" style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:#fff;text-shadow:0 1px 0 #000"><span style="width:13px;text-align:center;color:${e.col}">${e.icon}</span><div style="width:84px;height:8px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);border-radius:5px;overflow:hidden"><i style="display:block;height:100%;background:${e.col}"></i></div><b style="font-size:10px;opacity:.9"></b></div>`).join(''); }
    for (const e of L) { const row = box.querySelector(`[data-fx="${e.id}"]`); if (!row) continue; const bar = row.querySelector('i'), low = e.f < 0.15; bar.style.width = (e.f * 100).toFixed(1) + '%'; bar.style.background = low ? '#ff5a5a' : e.col; row.style.opacity = low && Math.floor(now / 350) % 2 ? '0.55' : '1'; row.querySelector('b').textContent = e.name + ' ' + (e.s >= 60 ? Math.floor(e.s / 60) + ':' + String(e.s % 60).padStart(2, '0') : e.s + 's'); } }
  /* v364 NOTHING POPS UP IN A FIGHT (Dude, 26 Dec, in the Stormspire's yard with a sword out: "I still get messages that pop up like at the same time, so it blocks the whole screen. There should be a rule that
     when you're engaged in combat, no pop-up comes up at all. It's only once you're finished and there's, let's say, 5 seconds calm, that they come up, and again as soon as I touch them, they go off").
     THE RULE. While he is in a fight, and until five seconds have gone by without one:
       an explanation card does not come up (one that was up when the fight began is taken down and comes back afterwards);
       an unlock card does not come up;
       a toast longer than ninety characters waits (the short ones are the fight itself talking: "Parried!", "A storm cell bursts. 5 left.").
     A fight is what G.engagedNow says it is: a Kin battle, a warrior who has seen him or a wild Kin after him within sixteen blocks, or a blow given to or taken from somebody in the last two and a half seconds (smashing a cell or a relay is not a fight).
     And any of the three goes the moment it is touched. Asked five times a second (toastTick). */
  const CALM_MS = 5000; let fightAt = -1e9, tCalm = [];
  const engagedNow = () => { try { return typeof G !== 'undefined' && G && typeof G.engagedNow === 'function' ? !!G.engagedNow() : tFight(); } catch (e) { return false; } };
  const popHold = () => performance.now() - fightAt < CALM_MS;
  const liveFight = () => popHold() && !tFight(); /* swords out in the world, as against the battle screen, which has rules of its own for toasts (v152, below) */
  const TQ = []; let tCur = null, tTimer = 0, tWasFight = false, tHeld = [];
  const tFight = () => (typeof Battle !== 'undefined' && Battle.active) || (typeof Device !== 'undefined' && Device.open) || document.body.classList.contains('cine-on');
  function toast(msg, cls) { msg = String(msg == null ? '' : msg); if (!msg) return; toast.n = (toast.n || 0) + 1; if (cls !== 'bad') ulScan(msg); if ((tCur && tCur.msg === msg) || TQ.some(t => t.msg === msg) || tHeld.some(t => t.msg === msg) || tCalm.some(t => t.msg === msg)) return;
    if (msg.length > 90 && liveFight()) { tCalm.push({ msg, cls: cls || '', fight: false }); while (tCalm.length > 8) tCalm.shift(); return; } /* v364: a long one waits for the calm */
    TQ.push({ msg, cls: cls || '', fight: tFight() }); while (TQ.length > 6) { const k = TQ.findIndex(t => !t.cls); TQ.splice(k >= 0 ? k : 0, 1); } if (!tCur) tNext(); else tBadge(); }
  /* ---- v337 (Dude, 23 Dec: "you just activated the train ... make a big thing out of it. For all these things that you can unlock, you need to make a big thing out of them every time") ----
     One shared moment for every unlock: the screen flashes gold, rays turn behind a big title, confetti goes up, the hero's riff plays with brass under it, and round your feet in the world there is a burst of light.
     UI.unlock(title, sub, { kicker }) asks for one. It waits out a fight, a film or somebody talking, and two unlocks at once take turns.
     UNLOCKS below turns the announcements the game already makes into unlocks, so a place that only ever said "X is yours" in a line of text now gets the whole thing.
     THE RULE: anything new the player can now use, ride, enter or reach gets UI.unlock (or a line in UNLOCKS). A line of text on its own is not enough. */
  const ULQ = []; let ulBusy = false, ulStyle = false; const ulSeen = new Map();
  const UNLOCKS = [
    [/^(.+) is free\.$/, (m) => ['Freed', m[1], 'The gates are open and every door in the place is yours to walk through.']],
    [/^(.+): the flour thief is dealt with\. The bakery is open/, (m) => ['Open for business', 'The Bakery', m[1]]],
    [/^(.+) is yours\. The spell on its warriors breaks/, (m) => ['Keep taken', m[1], 'A shard of the Binding Crystal is left on the dais.']],
    [/^(.+) is settled\./, (m) => ['Settled', m[1], 'Nobody is coming back for it now.']],
    [/^(.+) is yours again\. It will not stay/, (m) => ['Retaken', m[1], '']],
    [/^The courtyard of (.+) is yours to build in/, (m) => ['Yours to build in', 'The courtyard of ' + m[1], '']],
    [/^The last relay falls\./, () => ['Dome down', 'The dome is out', 'The way in is open.']],
    [/^The last cell goes\./, () => ['Mast dead', 'The mast is finished', 'Your Link is clear here for good.']],
    [/^Every mast on Earth is dead/, () => ['Earth is clear', 'Every mast is dead', 'Your Kin are with you again.']],
    [/^Three for three\./, () => ['Open', 'The last gate', 'A counterweight drops and it grinds open.']],
    [/^Professor Finch is free/, () => ['Freed', 'Professor Finch', 'He sets off for the Mining Camp.']],
    [/^The Garrison is yours/, () => ['Taken', 'The Garrison', '600 shards and the breather collar.']],
    [/^The Lost World is on your map/, () => ['On your map', 'The Lost World', 'Follow the 🦖 on your compass.']],
    [/^The Starwell is lit/, () => ['The way to Halo', 'The Starwell is lit', 'The Starlark can reach Halo now.']],
    [/^The Loom is open a crack/, () => ['The Loom', 'Open a crack', 'Five new kinds of Kin are out on Earth.']],
    [/^It looked at you first\./, () => ['Hatched', 'The Tyrannorex', 'It chose you, and it will grow fast.']],
    [/^Your raptor has grown/, () => ['New ride', 'Your raptor', 'It will carry you now.']],
    [/^You have the Sea Key/, () => ['Found', 'The Sea Key', 'The Abyssaurus will not fight you again.']],
    [/^The Duststrider lets you up/, () => ['New ride', 'The Duststrider', 'Faster than anything on legs.']],
    [/^Thunderhoof is yours/, () => ['New ride', 'Thunderhoof', '']],
    [/^A Garrow Kin-Link, gold and oxblood/, () => ['Yours now', 'The Kin-Link', 'Hold it up to a dazed Kin to link it.']],
    [/The incubator is yours/, () => ['Yours', 'The Incubator', '']],
    [/^Void Shard: every Fusion Table now takes dark materials/, () => ['Unlocked', 'Dark fusion', 'Every Fusion Table takes dark materials while you carry the Void Shard.']],
    [/^The Deep Chart:/, () => ['On your map', 'The island on the lava sea', '']],
    [/^Sky Cartridge recipe learned/, () => ['New recipe', 'Sky Cartridges', 'They lock from the air only.']],
    [/^Captain Merrow re-rigs your glider/, () => ['Upgraded', 'Your glider', 'It flies further and faster now.']],
    [/^Atlantis\. A city under glass/, () => ['Found', 'Atlantis', 'A city under glass on the floor of the sea.']],
    [/^(.+)… it evolved into (.+)!$/, (m) => ['Evolved', m[2], 'That was ' + m[1] + ', a moment ago.']],
    [/^The Kinmaster is finished\./, () => ['Halo', 'The Kinmaster is finished', 'Umbrarch is not.']],
  ];
  function unlock(title, sub, o) { title = String(title || ''); if (!title) return; const now = performance.now(), was = ulSeen.get(title); if (was && now - was < 20000) return; ulSeen.set(title, now); ULQ.push({ title, sub: String(sub || ''), o: o || {}, w: 0 }); if (!ulBusy) { ulBusy = true; ulNext(); } }
  function ulNext() { const u = ULQ[0]; if (!u) { ulBusy = false; return; }
    let held = false; try { held = !u.o.now && ((typeof Battle !== 'undefined' && Battle.active) || (typeof Cine !== 'undefined' && Cine.active && Cine.active()) || (typeof Dialogue !== 'undefined' && Dialogue.active && Dialogue.active()) || (typeof Film !== 'undefined' && Film.playing)); } catch (e) {}
    if (!u.o.now && popHold()) { setTimeout(ulNext, 500); return; } /* v364: nor in a fight, however long it lasts */
    if (held && u.w++ < 240) { setTimeout(ulNext, 500); return; } ULQ.shift();
    if (!ulStyle) { ulStyle = true; const st = document.createElement('style'); st.textContent = '@keyframes ulIn{0%{transform:scale(.5);opacity:0}55%{transform:scale(1.09);opacity:1}100%{transform:scale(1);opacity:1}}@keyframes ulOut{to{opacity:0;transform:translateY(-14px) scale(.98)}}@keyframes ulRays{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}@keyframes ulShine{0%{background-position:130% 0}100%{background-position:-130% 0}}@keyframes ulFlash{0%{opacity:.9}100%{opacity:0}}'
      + '#unlock{position:fixed;inset:0;z-index:72;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden}#unlock .ul-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,rgba(255,244,200,.95),rgba(255,214,120,.5) 38%,rgba(255,190,80,0) 72%);animation:ulFlash .9s ease-out both}'
      + '#unlock .ul-rays{position:absolute;left:50%;top:46%;width:160vmax;height:160vmax;background:repeating-conic-gradient(from 0deg,rgba(255,226,140,.26) 0 7deg,rgba(255,226,140,0) 7deg 20deg);-webkit-mask-image:radial-gradient(circle,#000 0,rgba(0,0,0,.6) 20%,transparent 44%);mask-image:radial-gradient(circle,#000 0,rgba(0,0,0,.6) 20%,transparent 44%);animation:ulRays 16s linear infinite}#unlock canvas{position:absolute;inset:0;width:100%;height:100%}'
      + '#unlock .ul-card{position:relative;text-align:center;padding:0 6vw;max-width:92vw;animation:ulIn .55s cubic-bezier(.2,1.2,.3,1) both}#unlock .ul-card::before{content:"";position:absolute;inset:-34px -8vw;background:radial-gradient(closest-side,rgba(12,9,4,.7),rgba(12,9,4,.38) 60%,rgba(12,9,4,0));z-index:-1}'
      + '#unlock .ul-kick{font:800 12px/1 system-ui,sans-serif;letter-spacing:.34em;color:#ffe9a8;text-transform:uppercase;margin:0 0 10px .34em;text-shadow:0 1px 6px #000}#unlock .ul-title{font:900 clamp(30px,10.5vmin,58px)/1.06 Georgia,serif;color:#ffe08a;background:linear-gradient(100deg,#ffc94d 0%,#ffe9a8 38%,#ffffff 50%,#ffe9a8 62%,#ffb82e 100%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:ulShine 1.7s .3s ease-in-out both;filter:drop-shadow(0 3px 8px rgba(0,0,0,.8))}'
      + '#unlock .ul-line{height:2px;width:min(60vw,280px);margin:12px auto 10px;background:linear-gradient(90deg,transparent,#ffd76a,transparent)}#unlock .ul-sub{font:600 15px/1.35 system-ui,sans-serif;color:#fff;text-shadow:0 1px 6px #000,0 0 2px #000;max-width:30em;margin:0 auto}#unlock.out .ul-card{animation:ulOut .45s ease-in both}#unlock.out .ul-rays,#unlock.out canvas{transition:opacity .45s;opacity:0}'; document.head.appendChild(st); }
    const old = document.getElementById('unlock'); if (old) old.remove(); const root = document.createElement('div'); root.id = 'unlock'; const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    root.innerHTML = '<div class="ul-flash"></div><div class="ul-rays"></div><canvas></canvas><div class="ul-card"><div class="ul-kick">' + esc(u.o.kicker || 'Unlocked') + '</div><div class="ul-title">' + esc(u.title) + '</div>' + (u.sub ? '<div class="ul-line"></div><div class="ul-sub">' + esc(u.sub) + '</div>' : '') + '</div>'; document.body.appendChild(root);
    try { const cv = root.querySelector('canvas'), W = cv.width = window.innerWidth, H = cv.height = window.innerHeight, cx = cv.getContext('2d'), cols = ['#ffd76a', '#ff6b5e', '#6bd6ff', '#8be28b', '#ffffff', '#c59bff'], ps = [];
      for (let i = 0; i < 110; i++) { const side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (0.25 + Math.random() * 0.75), sp = (0.55 + Math.random() * 0.75) * Math.max(520, H * 1.5); ps.push({ x: W / 2 + side * W * (0.18 + Math.random() * 0.3), y: H * 1.02, vx: 0, vy: Math.sin(a) * sp, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 16, w: 6 + Math.random() * 7, h: 4 + Math.random() * 4, c: cols[i % cols.length], f: Math.random() * 6.28 }); }
      for (const q of ps) q.vx = (W / 2 - q.x) * (0.5 + Math.random() * 0.9); /* two cannons at the foot of the screen, firing up and in */
      let last = performance.now(); const step = (now) => { if (!root.isConnected) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; cx.clearRect(0, 0, W, H); for (const q of ps) { q.vy += 900 * dt; const dr = Math.exp(-1.5 * dt); q.vx *= dr; q.vy *= q.vy > 0 ? Math.exp(-2.6 * dt) : dr; q.f += dt * 7; q.x += (q.vx + Math.sin(q.f) * 40) * dt; q.y += q.vy * dt; q.r += q.vr * dt; cx.save(); cx.translate(q.x, q.y); cx.rotate(q.r); cx.fillStyle = q.c; const hh = q.h * (0.35 + 0.65 * Math.abs(Math.cos(q.f))); cx.fillRect(-q.w / 2, -hh / 2, q.w, hh); cx.restore(); } requestAnimationFrame(step); }; requestAnimationFrame(step); } catch (e) {}
    if (!u.o.quiet) { try { riff('hero'); sfx('fanfare'); } catch (e) {} } try { if (navigator.vibrate) navigator.vibrate([25, 50, 90]); } catch (e) {}
    try { if (typeof G !== 'undefined' && G.player && typeof Hazards !== 'undefined' && !u.o.noWorld) { const p = G.player; Hazards.sparks(p.x, p.y + 1.2, p.z, 46, [1.0, 0.86, 0.4], 5.5); if (Hazards.confetti) Hazards.confetti(p.x, p.y + 2.4, p.z, 60, 2.4); } } catch (e) {}
    const life = u.o.secs ? u.o.secs * 1000 : 3600; let gone = false; const t0 = performance.now(), go = () => { if (gone) return; gone = true; clearTimeout(lt); root.classList.add('out'); setTimeout(() => { root.remove(); setTimeout(ulNext, 200); }, 480); }, lt = setTimeout(go, life);
    try { const card = root.querySelector('.ul-card'); card.style.pointerEvents = 'auto'; card.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); if (performance.now() - t0 > 600) go(); }); } catch (e) {} /* v364: touch the card and it goes (not in its first half second, or a thumb already tapping there would close it unseen). The rest of the screen still plays under it */ }
  function ulScan(msg) { for (const [re, f] of UNLOCKS) { const m = re.exec(msg); if (m) { try { const r = f(m); unlock(r[1], r[2], { kicker: r[0] }); } catch (e) {} return; } } }
  function tBadge() { if (!tCur) return; let b = tCur.d.querySelector('.tq'); if (!TQ.length) { if (b) b.remove(); return; } if (!b) { b = document.createElement('span'); b.className = 'tq'; b.style.cssText = 'margin-left:8px;padding:1px 6px;border-radius:8px;background:rgba(255,255,255,.14);font-size:11px;white-space:nowrap'; tCur.d.appendChild(b); } b.textContent = '+' + TQ.length; }
  function tDrop(dir) { const c = tCur; if (!c) return; tCur = null; clearTimeout(tTimer); const d = c.d; d.style.transition = 'all .22s'; d.style.opacity = '0'; d.style.transform = dir ? `translateX(${dir * 120}%)` : 'translateY(-6px)'; setTimeout(() => d.remove(), 240); setTimeout(tNext, dir ? 60 : 180); }
  function tNext() { if (tCur) return; const t = TQ.shift(); if (!t) return; const d = document.createElement('div'); d.className = 'toast' + (t.cls ? ' ' + t.cls : ''); d.textContent = t.msg; d.style.pointerEvents = 'auto'; d.style.touchAction = 'pan-y'; d.style.userSelect = 'none';
    while (el.toasts.firstChild) el.toasts.firstChild.remove(); el.toasts.appendChild(d); tCur = { d, msg: t.msg, cls: t.cls, fight: t.fight }; tBadge(); setTimeout(() => d.classList.add('show'), 10);
    const life = TQ.length >= 3 ? 1700 : Math.min(5200, 2200 + t.msg.length * 38); tTimer = setTimeout(() => tDrop(0), life);
    let x0 = null, dx = 0; const up = () => { if (x0 == null) return; const go = Math.abs(dx) > 34 || Math.abs(dx) < 6; x0 = null; if (go) tDrop(Math.abs(dx) < 6 ? 0 : Math.sign(dx)); else { d.style.transform = ''; d.style.opacity = ''; } };
    d.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; e.stopPropagation(); try { d.setPointerCapture(e.pointerId); } catch (_) {} }); d.addEventListener('pointermove', (e) => { if (x0 == null) return; dx = e.clientX - x0; d.style.transition = 'none'; d.style.transform = `translateX(${dx}px)`; d.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 160)); }); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); }
  function toastTick() { if (engagedNow()) { fightAt = performance.now(); if (explainCur) { explainQ.unshift(explainCur); explainCur = null; const b = document.getElementById('explain'); if (b) { clearTimeout(b._t); b.classList.add('hidden'); } clearTimeout(explainWait); explainWait = setTimeout(nextExplain, 500); } } /* v364: a card that was up when the fight began comes down, and comes back after it */
    else if (tCalm.length && !popHold() && !tFight() && !ulBusy && !explainBusy) { for (const t of tCalm.splice(0)) TQ.push(t); if (!tCur) tNext(); else tBadge(); }
    const f = tFight(); if (f && !tWasFight) { /* a fight has begun: clear the decks */ for (const t of TQ.splice(0)) if (t.cls && !t.fight) tHeld.push(t); if (tCur && !tCur.fight) { if (tCur.cls) tHeld.push({ msg: tCur.msg, cls: tCur.cls, fight: false }); tDrop(0); } }
    if (!f && tWasFight && tHeld.length) { for (const t of tHeld.splice(0)) TQ.push(t); if (!tCur) tNext(); else tBadge(); } tWasFight = f; }
  setInterval(toastTick, 200);
  let lastHotbar = '', lastSelKey, handT = 0, lastQKey = '', qNewsT = 0;
  function renderHotbar() {
    const p = G.player; const hb = p.hotbar(); const sel = p.selected();
    const cw = (k) => (typeof Combat !== 'undefined' && Combat.lifeOf && Combat.lifeOf(k)) ? Combat.cond(k) : null;
    const sig = hb.map(k => k + ':' + p.countKey(k) + ':' + (cw(k) == null ? '' : Math.round(cw(k) * 20))).join('|') + '#' + p.sel;
    if (sig === lastHotbar) return; lastHotbar = sig;
    el.hotbar.innerHTML = hb.map((k, i) => { const inf = p.itemInfo(k); return `<div class="slot ${k === sel ? 'sel' : ''} ${inf.obj ? 'obj' : ''}" data-i="${i}" title="${inf.name}"><div class="ico" style="${inf.obj ? Icons.swatch(inf.col) : Icons.style(k)}"></div><span>${inf.obj ? '' : p.count(k)}</span>${(() => { const c = cw(k); if (c == null || c >= 0.999) return ''; return `<b class="wearbar"><i style="width:${Math.round(c * 100)}%;background:${c <= 0 ? '#555' : c < 0.25 ? '#e04040' : c < 0.6 ? '#e0b040' : '#60d060'}"></i></b>`; })()}</div>`; }).join('');
    const si = sel ? p.itemInfo(sel) : null;
    el['item-name'].textContent = si ? si.name + (si.block ? ' · tap to place' : si.snare ? ' · use in battle' : '') : '';
    const bi = document.getElementById('bag-ico'), bl = document.getElementById('bag-label');
    if (si) { bi.style.cssText = si.obj ? Icons.swatch(si.col) : Icons.style(sel); bl.textContent = `${si.name}${si.obj ? '' : ' ×' + p.count(sel)}`; } else { bi.style.cssText = 'background:#666'; bl.textContent = 'Bag (empty)'; }
    { const bc = document.getElementById('bag-count'); if (bc) { const n = si && !si.obj ? p.count(sel) : 0; bc.textContent = n > 1 ? (n > 999 ? '999+' : String(n)) : ''; }
      if (sel !== lastSelKey) { const first = lastSelKey === undefined; lastSelKey = sel; const hn = document.getElementById('hand-name'); if (hn && si && !first) { hn.textContent = si.name; hn.classList.remove('show'); void hn.offsetWidth; hn.classList.add('show'); clearTimeout(handT); handT = setTimeout(() => hn.classList.remove('show'), 1600); } } } /* the emblem is only a picture: when it changes, its name shows beside it for a moment */
    if (sel) { const s = el.hotbar.querySelector('.slot.sel'); if (s) s.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  }
  function renderHud(dt) {
    const p = G.player;
    effects();
    el.hearts.innerHTML = Array.from({ length: p.maxHp }, (_, i) => `<i class="${i < p.hp ? 'on' : ''}"></i>`).join(''); el.hearts.classList.toggle('low', p.hp <= 3);
    if (p.wingsOn || (p.has('wings') && p.wingE != null && p.wingE < 59)) { el.breath.classList.remove('hidden'); el['breath-fill'].style.width = ((p.wingE || 0) / 60 * 100) + '%'; el.breath.classList.toggle('low', (p.wingE || 0) < 12); } else
    if (p.underwater) { el.breath.classList.remove('hidden'); el['breath-fill'].style.width = (p.breath * 100) + '%'; el.breath.classList.toggle('low', p.breath < 0.3); } else el.breath.classList.add('hidden');
    { const ap = Combat.armourPts ? Combat.armourPts() : 0; el['trainer-lvl'].textContent = 'Lv ' + G.trainerLevel + '  ◆ ' + G.shards + (ap ? '  ⛨ ' + ap : ''); }
    el['trainer-xp'].style.width = (100 * G.trainerProgress()) + '%';
    const layer0 = G.world.layerAt(Math.floor(p.y), Math.floor(p.x), Math.floor(p.z));
    const layer = (p.inWater || p.underwater) && (layer0 === 'Surface' || layer0 === 'Water') ? 'Water' : layer0;
    const biome = BIOME_NAME[G.world.biomeAt(Math.floor(p.x), Math.floor(p.z))];
    const va = Village.active; const inV = va && Math.hypot(va.x - p.x, va.z - p.z) < Math.max(22, (va.R || 0) * 1.3); const qn = inV ? Village.quarterAt(va, p.x, p.z) : null;
    const inDome = inV && va.type === 'deep' && Math.hypot(va.x - p.x, va.z - p.z) < 11 && p.y < SEA;
    const zl = Wild.zoneLevel ? Wild.zoneLevel(p.x, p.y, p.z, { layer }, G.trainerLevel) : null;
    el.where.textContent = `${inV ? va.name + ' · ' : ''}${qn ? qn + ' · ' : ''}${inDome ? 'Dome · ' : layer === 'Surface' ? '' : layer + ' · '}${layer === 'Surface' || layer === 'Water' ? biome + ' · ' : ''}${G.worldId === 'earth' && layer === 'Surface' && typeof Fields !== 'undefined' ? Fields.SEASONS[Fields.season()] + ' · ' : ''}y ${Math.floor(p.y)}${zl != null ? ' · wild ~' + zl : ''}${R.state.fps ? ' · ' + R.state.fps + ' fps' : ''}`;
    const bt = G.buffText ? G.buffText() : ''; const wl = Weather.label();
    const sky = layer === 'Surface' || layer === 'Sky' || layer === 'Water' ? (wl === 'clear' ? ((R.state.day || 0) < 0.3 ? 'night' : 'clear') : wl + ((R.state.day || 0) < 0.3 ? ' · night' : '')) : '';
    if (sky) el.where.textContent += ' · ' + sky; // the weather rides on the end of the place line; the pill below is only for things that need your attention
    el.weather.textContent = (bt ? bt + (p.chill > 0.05 ? ' · ' : '') : '') + ((p.chill || 0) > 0.05 ? (p.coldKind === 'space' ? 'FREEZING · no air' : p.coldKind === 'heat' ? 'SCORCHING · get a Lava Suit' : 'FREEZING') : '');
    el.weather.classList.toggle('warn', (p.chill || 0) > 0.05);
    const pinTxt = (() => { if (!G.pin) return ''; const dx = U.mod(G.pin.x - p.x + WORLD_W / 2, WORLD_W) - WORLD_W / 2, dz = U.mod(G.pin.z - p.z + WORLD_W / 2, WORLD_W) - WORLD_W / 2; const d = Math.round(Math.hypot(dx, dz)); if (d < 6) { G.pin = null; toast('You are at your pin.'); return ''; } const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; const ang = Math.atan2(dx, -dz); return ` · ◎ pin ${d}m ${dirs[Math.round(((ang / (Math.PI * 2)) + 1) * 8) % 8]}`; })();
    const now = performance.now(); const fx = (G.repelUntil > now ? ` · hush ${Math.ceil((G.repelUntil - now) / 1000)}s` : G.lure && G.lure.until > now ? ` · ${G.lure.elem} lure ${Math.ceil((G.lure.until - now) / 1000)}s` : '') + Npcs.hudText();
    { const tf = Combat.focus ? Combat.focus() : null; const tb = document.getElementById('target');
      if (tf) { tb.classList.remove('hidden'); tb.querySelector('.t-name').textContent = tf.name + (tf.note ? ' · ' + tf.note : ''); const fill = tb.querySelector('.t-fill'); fill.style.width = (tf.frac * 100) + '%'; fill.style.background = tf.frac > 0.5 ? '#5fd36a' : tf.frac > 0.25 ? '#f0c030' : '#e8502a'; }
      else tb.classList.add('hidden');
      const qt = (typeof Episodes !== 'undefined' && Episodes.hint()) || Quests.hintText(); el['quest-hint'].textContent = qt + pinTxt + fx;
      { const key = (qt || '').split(' · ')[0]; if (key !== lastQKey) { const was = lastQKey; lastQKey = key; if (was && el['quest-hint'].classList.contains('mini')) { el['quest-hint'].classList.add('news'); clearTimeout(qNewsT); qNewsT = setTimeout(() => el['quest-hint'].classList.remove('news'), 6000); } } } }
    if (p.mineTarget) { el['mine-bar'].classList.remove('hidden'); el['mine-fill'].style.width = (p.mineProgress * 100) + '%'; } else el['mine-bar'].classList.add('hidden');
    el['kin-count'].textContent = `${G.kin.length + G.eggs.length}/${G.MAX_KIN}`;
    { const md = document.getElementById('menu-dot'); if (md) md.classList.toggle('hidden', el['quest-dot'].classList.contains('hidden')); }
    el.hurt.style.opacity = p.hurtFlash > 0 ? Math.min(0.6, p.hurtFlash * 1.5) : 0;
    el.vignette.style.opacity = R.state.underwater ? 0.45 : (layer === 'Mines' ? 0.3 : 0.08) + 0.35 * (p.chill || 0);
    el.vignette.style.background = (p.chill || 0) > 0.05 ? `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(${p.coldKind === 'space' ? '120,140,255' : p.coldKind === 'heat' ? '255,110,40' : '150,210,255'},${0.5 + 0.5 * p.chill}) 100%)` : '';
    renderHotbar();
    renderCompass(p);
    renderGlide(p);
  }
  function renderGlide(p) {
    const box = document.getElementById('glide-hud'); if (!box) return;
    const on = p.gliding && !p.wingsOn && !(p.mount && (p.mount.level >= 20 || p.mount.tamed));
    box.classList.toggle('hidden', !on); if (!on) return;
    const w = Weather.wind(p.x, p.y, p.z); const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
    const f = w.x * -sy + w.z * -cy, r = w.x * cy + w.z * -sy;
    document.getElementById('glide-arrow').setAttribute('transform', `rotate(${(Math.atan2(r, f) * 180 / Math.PI).toFixed(1)})`);
    const rel = w.str < 0.5 ? 'calm' : f > Math.abs(r) ? 'behind you' : -f > Math.abs(r) ? 'in your face' : 'across';
    document.getElementById('glide-wind').textContent = w.str < 0.5 ? 'calm' : (w.str > 2.6 ? 'strong · ' : w.str > 1.4 ? '' : 'light · ') + rel;
    const gy = G.world.groundY(Math.floor(p.x), Math.floor(p.z), Math.floor(p.y)); const agl = Math.max(0, p.y - gy - 1);
    const sp = p.glideS || 0;
    document.getElementById('glide-stats').textContent = `speed ${sp.toFixed(0)} · ${p.vy >= 0 ? '↑' : '↓'} ${Math.round(agl)}m`;
    box.classList.toggle('flare', agl < 4.5 && sp > 8.5 && p.vy < -1.5);
  }
  // ---------- panels ----------
  function openPanel(name, data) {
    if (name === 'craft' && !G.nearTable()) { toast('Crafting happens at a Fusion Table. There is one at the ruin by your camp, one in every village, and you can set down your own.', 'bad'); return; }
    if (Battle.active) return;
    panelOpen = name; el.panel.classList.remove('hidden'); G.setPaused(true);
    el['panel-body'].scrollTop = 0;
    if (name === 'kin') { swapIn = null; renderKin(); }
    else if (name === 'kindex') renderKindex(data);
    else if (name === 'rack') renderRack();
    else if (name === 'craft') renderCraft();
    else if (name === 'quest') renderQuests();
    else if (name === 'menu') renderHub();
    else if (name === 'settings') renderMenu();
    else if (name === 'fusion') renderFusion(data);
    else if (name === 'relics') renderRelics(data);
    else if (name === 'offer') renderOffer(data);
    else if (name === 'runeforge') renderForge(data);
    else if (name === 'train') renderTrain(data);
    else if (name === 'look') renderLook(data);
    else if (name === 'detail') renderDetail(data);
    else if (name === 'shop') renderShop(data);
    else if (name === 'bag') renderBag();
    else if (name === 'village') renderVillage(data);
    else if (name === 'reveal') renderReveal(data);
    else if (name === 'portal') renderPortal(data);
    else if (name === 'map') renderMap();
    else if (name === 'chest') renderChest(data);
    else if (name === 'destination') renderDestination();
    else if (name === 'incubator') renderIncubator();
    else if (name === 'draught') renderDraught();
    else if (name === 'skins') renderSkins();
    else if (name === 'deploy') renderDeploy(data);
    else if (name === 'table') renderTable(data);
  }
  // ---------- skins: how you look from outside ----------
  function renderSkins() {
    setTitle('Skins');
    const cur = Avatar.skin();
    el['panel-body'].innerHTML = `<p class="note">How you look in third person (V, or Camera in the menu), when you talk to someone and in a fight. Skins unlock as you go.</p><div class="skins">` + Avatar.SKINS.map(s => { const ok = Avatar.unlocked(s); return `<button class="starter skin ${s.id === cur.id ? 'sel' : ''} ${ok ? '' : 'locked'}" data-skin="${s.id}" ${ok ? '' : 'disabled'}><canvas width="96" height="96" data-skin-cv="${s.id}"></canvas><b>${s.name}</b><small>${ok ? (s.id === cur.id ? 'wearing' : 'tap to wear') : s.how}</small></button>`; }).join('') + `</div><div class="row"><button class="btn ghost" id="sk-close">Close</button></div>`;
    el['panel-body'].querySelectorAll('[data-skin-cv]').forEach(cv => Avatar.portrait(cv, Avatar.SKINS.find(s => s.id === cv.dataset.skinCv), 96));
    el['panel-body'].querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => { G.skin = b.dataset.skin; sfx('place'); renderSkins(); }));
    q('sk-close').addEventListener('click', closePanel);
  }
  // ---------- Sage's Draught: swap the lead Kin's fourth move for any technique ----------
  function renderDraught() {
    setTitle('Sage\'s Draught'); const k = G.kin[G.activeIdx]; if (!k) { closePanel(); return; }
    el['panel-body'].innerHTML = `<p class="note">${KIN.name(k)} drinks, forgets ${k.tech ? k.tech : 'nothing yet'}, and learns the one you pick. Any element. The draught is gone once it is drunk.</p>` + Object.values(KIN.TECH).map(t => `<div class="shop-row"><div class="rinfo"><b>${t.name}</b> <span class="small">${t.elem} · ${t.kind === 'util' ? t.desc : t.kind + ' · power ' + t.power + ' · ' + t.desc}</span></div><button class="btn" data-tech="${t.name}" ${k.tech === t.name ? 'disabled' : ''}>Learn</button></div>`).join('') + `<div class="row"><button class="btn ghost" id="dr-close">Not now</button></div>`;
    el['panel-body'].querySelectorAll('[data-tech]').forEach(b => b.addEventListener('click', () => { if (!G.player.has('draught')) return closePanel(); G.player.take('draught', 1); k.tech = b.dataset.tech; sfx('quest'); toast(`${KIN.name(k)} learned ${k.tech}.`, 'good'); renderHotbar(); closePanel(); }));
    q('dr-close').addEventListener('click', closePanel);
  }
  // ---------- the incubator: three eggs hatch on play time ----------
  function renderIncubator() {
    setTitle('Incubator');
    const slots = Lab.slots(); const fmt = (sec) => { const m = Math.ceil(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };
    const eggName = (e) => (e.label ? e.label.charAt(0).toUpperCase() + e.label.slice(1) : 'Egg') + (e.from ? ' from ' + e.from : '');
    el['panel-body'].innerHTML = `<p class="note">Eggs only, three at a time. Left alone they hatch on their own slow clock: about 40 minutes for a common egg, five hours for the rarest. But an egg wants company. Once a day you can warm one in your hands, and each time is worth a third of its hatching: come back three days running and it is out, however rare. Steps you already walked with an egg still count.</p>
      <h4>Warming · ${slots.length}/3</h4>${slots.length ? slots.map((s, i) => `<div class="shop-row"><canvas class="eggpic" data-seed="${s.egg.seed}" width="56" height="56"></canvas><div class="rinfo"><b>${eggName(s.egg)}</b><div class="condbar"><i style="width:${Math.round(s.pct * 100)}%;background:#ffd27a"></i></div><span class="small">${s.left <= 0 ? 'ready to hatch' : 'hatches in about ' + fmt(s.left)}${Lab.canRub(i) ? '' : ' · warmed today'}</span></div>${Lab.canRub(i) && s.left > 0 ? `<button class="btn" data-rub="${i}">Warm it</button>` : ''}<button class="btn ghost" data-out="${i}">Take out</button></div>`).join('') : '<p class="small">Empty and warm.</p>'}
      ${slots.length < 3 && G.eggs.length ? `<h4>Your eggs</h4>${G.eggs.map((e, i) => `<div class="shop-row"><canvas class="eggpic" data-seed="${e.seed}" width="56" height="56"></canvas><div class="rinfo"><b>${eggName(e)}</b> <span class="small">${e.rex ? (typeof Lost !== 'undefined' ? Lost.eggLine(e) : '') : Math.ceil(e.need - e.walked) + ' steps left on foot'}</span></div><button class="btn" data-in="${i}">Put in</button></div>`).join('')}` : (G.eggs.length ? '' : '<p class="small">You are not carrying any eggs.</p>')}
      <div class="row"><button class="btn ghost" id="inc-close">Close</button></div>`;
    drawPortraits(el['panel-body']);
    el['panel-body'].querySelectorAll('[data-in]').forEach(b => b.addEventListener('click', () => { const err = Lab.putEgg(G.eggs[+b.dataset.in]); if (err) toast(err, 'bad'); else { sfx('place'); renderIncubator(); } }));
    el['panel-body'].querySelectorAll('[data-rub]').forEach(b => b.addEventListener('click', () => { const err = Lab.rubEgg(+b.dataset.rub); if (err) toast(err, 'bad'); else { sfx('gift'); toast('You hold it until it is warm right through. Something inside turns over.', 'good'); renderIncubator(); } }));
    el['panel-body'].querySelectorAll('[data-out]').forEach(b => b.addEventListener('click', () => { const err = Lab.takeEgg(+b.dataset.out); if (err) toast(err, 'bad'); else { sfx('caught'); renderIncubator(); } }));
    q('inc-close').addEventListener('click', closePanel);
  }
  // ---------- the Starship above the clouds ----------
  function renderDestination() {
    setTitle('Starship · where to?');
    const bodies = [
      { id: 'earth', name: 'Earth', col: '#2f7fe0', desc: 'Home. Green land, the sea, your villages and your camp.' },
      { id: 'moon', name: 'the Moon', col: '#b4b4bc', desc: 'Low gravity, no air (Space Suit). Alien settlements, selenite and tycho in the rock, worms under the Mare. Wild Kin from Lv 17.' },
      { id: 'halo', name: 'Halo', col: '#d9b464', desc: (typeof Hub !== 'undefined' && !Hub.haloOpen() ? 'Too far for the Starlark alone. Light the Starwell on the Moon and she can ride its road. ' : '') + 'The ringed world. The air is dust (Breather Collar), brine that burns, stones falling from the ring. Scrap towns, amber and sulfur. Wild Kin from Lv 35.' },
    ];
    el['panel-body'].innerHTML = `<p class="note">The world lets go of the ship. Pick a body and hold on.</p>` + bodies.map(b => `<div class="shop-row"><div class="ico big" style="background:${b.col}"></div><div class="rinfo"><b>${b.name}${b.id === G.worldId ? ' · you are here' : ''}</b><div class="small">${b.desc}</div></div><button class="btn" data-dest="${b.id}" ${b.id === G.worldId || (b.id === 'halo' && typeof Hub !== 'undefined' && !Hub.haloOpen()) ? 'disabled' : ''}>${b.id === 'halo' && typeof Hub !== 'undefined' && !Hub.haloOpen() ? 'Too far' : 'Fly'}</button></div>`).join('') + `<div class="row"><button class="btn ghost" data-dest="back">Turn back</button></div>`;
    el['panel-body'].querySelectorAll('[data-dest]').forEach(b => b.addEventListener('click', () => G.chooseDestination(b.dataset.dest)));
  }
  // ---------- a chest: your bag on the left, the chest on the right (stacked on a phone) ----------
  function renderChest(pos) {
    const chest = G.chestAt(pos.x, pos.y, pos.z, true); const p = G.player;
    setTitle(chest.treasure ? 'Treasure chest' : 'Chest');
    const bag = [...p.inv.keys()].filter(k => ITEMS[k] && !ITEMS[k].gear && !ITEMS[k].keep).sort((a, b) => p.count(b) - p.count(a));
    const inside = Object.keys(chest.items).sort((a, b) => chest.items[b] - chest.items[a]);
    const row = (k, n, kind) => `<div class="shop-row"><div class="ico big" style="${Icons.style(k)}"></div><div class="rinfo"><b>${ITEMS[k].name} ×${n}</b></div><button class="btn ghost" data-${kind}1="${k}">${kind === 'store' ? 'Store 1' : 'Take 1'}</button><button class="btn" data-${kind}all="${k}">${kind === 'store' ? 'Store all' : 'Take all'}</button></div>`;
    el['panel-body'].innerHTML = `<p class="note">${chest.treasure ? 'Someone else\'s hoard. Take what you can carry.' : 'Whatever you store here stays here: the wild cannot take it from you, and the chest does not fill up. Mine the chest to pick it up with everything inside.'}</p>
      <h4>In the chest</h4>${inside.length ? inside.map(k => row(k, chest.items[k], 'take')).join('') : '<p class="small">Empty.</p>'}
      ${chest.treasure ? '' : `<h4>In your bag</h4>${bag.length ? bag.map(k => row(k, p.count(k), 'store')).join('') : '<p class="small">Nothing to store.</p>'}`}
      <div class="row"><button class="btn ghost" id="ch-close">Close</button></div>`;
    const re = () => { renderChest(pos); renderHotbar(); };
    el['panel-body'].querySelectorAll('[data-store1]').forEach(b => b.addEventListener('click', () => { if (G.chestStore(chest, b.dataset.store1, 1)) { sfx('place'); re(); } }));
    el['panel-body'].querySelectorAll('[data-storeall]').forEach(b => b.addEventListener('click', () => { if (G.chestStore(chest, b.dataset.storeall, 999)) { sfx('place'); re(); } }));
    el['panel-body'].querySelectorAll('[data-take1]').forEach(b => b.addEventListener('click', () => { if (G.chestTake(chest, b.dataset.take1, 1)) { sfx('caught'); re(); } }));
    el['panel-body'].querySelectorAll('[data-takeall]').forEach(b => b.addEventListener('click', () => { if (G.chestTake(chest, b.dataset.takeall, 999)) { sfx('caught'); re(); } }));
    q('ch-close').addEventListener('click', closePanel);
  }
  /* v355 a panel that puts something in front of you and asks which: a line or two, perhaps a Kin's picture, and a button for each way out. data = { title, text: [..], kin, options: [{ id, label, small, off }], pick(id) }. Shut without choosing, pick(null) is called, so whoever asked always hears */
  let offerData = null;
  function renderOffer(data) { offerData = data; setTitle(data.title || 'An offer');
    el['panel-body'].innerHTML = `<div class="offer" style="text-align:center">${data.kin ? '<canvas class="offer-kin" width="112" height="112" style="width:112px;height:112px"></canvas>' : ''}${(data.text || []).map(t => `<p>${t}</p>`).join('')}</div><div class="choose">${(data.options || []).map(o => `<button class="pick" data-id="${o.id}" ${o.off ? 'disabled' : ''} style="display:block;text-align:left;width:100%${o.off ? ';opacity:.45' : ''}"><b style="display:block;margin-bottom:4px">${o.label}</b><small style="display:block">${o.small || ''}</small></button>`).join('')}</div>`;
    if (data.kin) { try { KIN.portrait(el['panel-body'].querySelector('canvas.offer-kin'), data.kin.sp, data.kin.stage || 1, 112); } catch (e) {} }
    el['panel-body'].querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; const d = offerData; offerData = null; closePanel(); if (d && d.pick) d.pick(b.dataset.id); })); }
  function closePanel() { const was = panelOpen; panelOpen = null; fusionState = null; securePicking = false; el.panel.classList.add('hidden'); G.setPaused(false); if (was === 'offer' && offerData) { const d = offerData; offerData = null; setTimeout(() => { try { if (d.pick) d.pick(null); } catch (e) { console.warn(e); } }, 0); } if (was === 'destination' && G.player && !G.player.flying) { G.player.flying = true; G.player.y = WH + 10; G.player.vy = -2; } }
  function setTitle(t) { el['panel-title'].textContent = t; }
  function portraitHtml(k, size = 64) { return `<canvas class="portrait" width="${size}" height="${size}" data-kid="${k.id}" data-size="${size}"></canvas>`; }
  function drawPortraits(root) { root.querySelectorAll('canvas.eggpic').forEach(cv => { const sp = KIN.bySeed(+cv.dataset.seed); if (sp) KIN.eggPortrait(cv, sp, 64); }); root.querySelectorAll('canvas.portrait').forEach(cv => { const k = G.kin.find(x => x.id == cv.dataset.kid) || (fusionState && fusionState.preview && fusionState.preview.kin && fusionState.preview.kin.id == cv.dataset.kid ? fusionState.preview.kin : null); if (k) KIN.portrait(cv, k.sp, k.stage, +cv.dataset.size); }); }
  function kinCard(k, extra = '') {
    const st = KIN.stats(k); const frac = k.hp / st.hp;
    return `<div class="kcard" data-kid="${k.id}">${portraitHtml(k)}<div class="kinfo"><div class="krow"><b>${KIN.name(k)}</b>${(k.sp.rarity || 0) > 0 ? `<span class="rar r${k.sp.rarity}">${KIN.RARITY[k.sp.rarity].name}</span>` : ''}${k === G.activeKin() ? '<span class="tag">active</span>' : ''}${k.sp.mythic ? '<span class="tag myth">mythic</span>' : ''}${k.rewoven ? '<span class="tag myth">rewoven</span>' : ''}${k.unwoven ? '<span class="tag">never woven</span>' : ''}${k.hp <= 0 ? '<span class="tag down">fainted</span>' : ''}<span class="tag role r-${KIN.roleOf(k.sp)}" title="${KIN.ROLES[KIN.roleOf(k.sp)].txt}">${KIN.ROLES[KIN.roleOf(k.sp)].name}</span><span class="lv">Lv ${KIN.lv(k)}<span style="opacity:.55">/${KIN.lv(KIN.capFor(k))}</span></span>${(k.tamed || k.sp.tame) ? `<span class="tag" title="trust">♞ ${Math.round((k.trust || 0) * 100)}%</span>` : ""}</div><div class="hpbar"><div class="hpfill" style="width:${frac * 100}%;background:${frac > 0.5 ? '#5ad66a' : frac > 0.22 ? '#f0c040' : '#f05040'}"></div></div><div class="kbond ${k.bonded ? 'full' : ''}">♥<div class="bb"><i style="width:${k.bonded ? 100 : Math.round((k.bond || 0) * 100)}%"></i></div><span>${k.bonded ? 'Bonded' : 'Bond ' + Math.round((k.bond || 0) * 100) + '%'}</span></div><div class="krow small">${KIN.dominant(k.sp.elem, 2).map(e => `<span class="badge" style="background:${ELEM_COLOR[e]}">${e}</span>`).join('')}<span>${Math.round(k.hp)}/${st.hp}</span>${(k.sp.gen || 0) > 0 ? `<span class="gen">fusion g${k.sp.gen}</span>` : ''}<span class="temper">${['steady', 'shy', 'cross', 'bright', 'drowsy'][KIN.temperOf(k.sp)]}${(k.bond || 0) >= 0.5 ? ', close to you' : (k.bond || 0) >= 0.15 ? ', warming to you' : ''}</span></div>${extra}</div></div>`;
  }
  // Deploy: which Kin fights beside you. Tap one and it is at your side and on the foe
  function renderDeploy(foe) {
    setTitle('Deploy');
    const who = foe && foe.kin ? `${KIN.name(foe.kin)} Lv ${KIN.lv(foe.kin)}` : 'the one on you';
    const lead = G.activeKin(); const out = Buddy.current();
    el['panel-body'].innerHTML = `<p class="note">Who takes on ${who}? Your lead Kin fights beside you on its own; pick another to send it in instead.</p>` +
      G.kin.map(k => kinCard(k, k.hp > 0 ? `<div class="row"><button class="btn ${k === lead ? 'ghost' : ''}" data-send="${k.id}">${k === lead ? (out ? 'Already at your side · rally' : 'Call it to your side') : 'Send in'}</button></div>` : '')).join('') +
      `<div class="row"><button class="btn ghost" id="dp-close">Not now</button></div>`;
    drawPortraits(el['panel-body']);
    el['panel-body'].querySelectorAll('[data-send]').forEach(b => b.addEventListener('click', () => { const k = G.kin.find(x => x.id == b.dataset.send); closePanel(); if (k) G.sendIn(k, foe); }));
    q('dp-close').addEventListener('click', closePanel);
  }
  function healButton(k) {
    const p = G.player; const st = KIN.stats(k);
    const item = k.hp <= 0 ? 'tonic_revive' : k.hp < st.hp ? 'tonic_heal' : null;
    if (!item) return '';
    const have = p.count(item);
    return `<button class="kheal" data-heal="${item}" ${have ? '' : 'disabled'}>${k.hp <= 0 ? 'Revive' : 'Heal'}${have ? ' ×' + have : ' (none)'}</button>`;
  }
  let swapIn = null;
  /* the rack: every cartridge you hold, the party first and then the stored ones, drawn small. Tap one to take it out and look at it */
  function renderRack() {
    const all = G.kin.map(k => ({ k, where: 'party' })).concat(G.box.map(d => ({ k: KIN.deserialize(d), where: 'stored' })));
    setTitle(`Cartridges · ${all.length}`);
    const body = el['panel-body'];
    body.innerHTML = `<p class="note">Everything you have linked. Tap one to take it out and look at it.</p><div class="rack">${all.map((r, i) => `<button class="cartslot" data-i="${i}"><canvas width="150" height="210"></canvas><small>${KIN.name(r.k)}${r.where === 'stored' ? ' · stored' : ''}</small></button>`).join('')}</div><div class="row"><button class="btn ghost" id="r-back">Back</button></div>`;
    q('r-back').addEventListener('click', () => openPanel('kin'));
    const big = document.createElement('canvas'); let i = 0;
    const next = () => { if (panelOpen !== 'rack' || i >= all.length) return; const slot = body.querySelector(`.cartslot[data-i="${i}"] canvas`); try { Cards.cartridge(big, all[i].k, { now: 0 }); const c = slot.getContext('2d'); c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, 150, 210); c.drawImage(big, 0, 0, 150, 210); } catch (e) { console.error(e); } i++; setTimeout(next, 30); }; /* one at a time, so the panel opens at once */
    Cards.preload(Object.values(Cards.BG).concat(Object.values(Cards.OWN))).then(next);
    body.querySelectorAll('.cartslot').forEach(b => b.addEventListener('click', () => { const r = all[+b.dataset.i]; if (r && typeof Device !== 'undefined') Device.view(r.k); }));
  }
  function renderKin() {
    /* the ones that are not with you but are not gone. A Kin is never deleted: its cartridge is still on your belt, and the party screen says where the Kin is */
    const gone = () => { let h = ''; const st = G.stats || {}, card = (name, tag, text, look) => `<div class="kcard" style="position:relative;overflow:hidden;${look}"><div style="width:64px;height:64px;border-radius:10px;flex:none;${tag === 'static' ? 'background:repeating-linear-gradient(0deg,#555 0 2px,#222 2px 4px,#888 4px 5px,#111 5px 8px);animation:kstatic .25s steps(3) infinite' : 'background:#07060c;box-shadow:inset 0 0 14px #2a1a55;animation:kflick 4.5s infinite'}"></div><div class="kinfo"><div class="krow"><b style="opacity:.85">${name}</b><span class="tag down">${tag === 'static' ? 'taken' : tag}</span></div><div class="small">${text}</div></div></div>`;
      if (!document.getElementById('kgone-css')) { const c = document.createElement('style'); c.id = 'kgone-css'; c.textContent = '@keyframes kflick{0%,86%,100%{box-shadow:inset 0 0 14px #2a1a55}88%{box-shadow:inset 0 0 22px #8a7cff}90%{box-shadow:inset 0 0 10px #2a1a55}93%{box-shadow:inset 0 0 26px #6ad0ff}}@keyframes kstatic{0%{background-position:0 0}50%{background-position:0 3px}100%{background-position:0 6px}}'; document.head.appendChild(c); }
      if (st.unwoven) h += card(st.unwoven.name, 'unwoven', 'Unwoven at the Halo Pit. Its cartridge is dark, but it has not gone blank. Now and then it flickers.', 'background:#0d0b14;');
      const r = st.rust; if (r && r.taken) { const left = Math.max(0, (typeof Rust !== 'undefined' ? Rust.WINDOW : 3) - ((G.dayCount || 0) - r.taken.day)); h += card(r.taken.name, 'static', `Torn off its cartridge by the Rustcoats. Their camp is pinned on your map. ${left > 0 ? left + (left === 1 ? ' day' : ' days') + ' before they sell it on.' : 'They are about to sell it on.'}`, 'background:#15130f;'); }
      if (r && r.market) for (const e of r.market) h += card(e.name, 'static', `Sold on by the Rustcoats. It is in the back room behind a Kin Sale Yard, for ${e.price} Shards. Any Sale Yard will fetch it.`, 'background:#15130f;');
      return h; };
    setTitle(`Your party · ${G.kin.length + G.eggs.length}/${G.MAX_KIN}`);
    const body = el['panel-body'];
    const tonics = ['tonic_revive', 'tonic_heal'].map(t => `${ITEMS[t].name} ×${G.player.count(t)}`).join(' · ');
    const atTable = G.nearTable();
    const eggs = G.eggs.map(e => `<div class="kcard egg"><canvas class="eggpic" data-seed="${e.seed}" width="64" height="64"></canvas><div class="kinfo"><b>Egg${e.label ? ': ' + e.label : ''}</b><div class="small">${e.from ? 'From ' + e.from + '. ' : ''}${e.rex ? (typeof Lost !== 'undefined' ? Lost.eggLine(e) : '') : 'Keep walking with it: about ' + Math.max(0, Math.ceil(e.need - e.walked)) + ' steps to go.'}</div><div class="qbar"><div style="width:${Math.round(100 * Math.min(1, e.walked / e.need))}%"></div></div></div></div>`).join('');
    const nm = (d) => d.nick || d.sp.names[(d.stage || 1) - 1];
    if (swapIn != null && (!atTable || !G.box[swapIn])) swapIn = null;
    const full = G.partyFull();
    const box = !G.box.length ? (atTable ? '<h4>Storage</h4><p class="note">Nothing stored yet. Tap Store on any Kin above to leave it here.</p>' : '<p class="note">To store Kin, open this next to a Fusion Table (or use the table\'s Storage tab): a Store button appears on every Kin. Tap a Kin to release it back to the wild.</p>') : `<h4>Storage (${G.box.length})</h4>` + (atTable ? G.box.map((d, i) => `<div class="recipe"><div class="rinfo"><b>${nm(d)}</b> <span class="small">Lv ${KIN.lv(d.level)}</span></div><button class="btn" data-unbox="${i}">${full ? 'Swap in' : 'Take'}</button></div>`).join('') : '<p class="note">Your stored Kin wait at the Fusion Tables. Stand at any table to swap them.</p>');
    const swapNote = swapIn != null ? `<div class="swapbar"><b>Bringing ${nm(G.box[swapIn])}.</b> Who goes into storage? Tap Swap on one. <button class="btn ghost" id="k-swapx">Cancel</button></div>` : '';
    const tableNote = atTable && swapIn == null ? '<p class="note"><b>You are at a table.</b> Store sends a Kin to storage. Take or Swap in brings one back, and if you are full it asks who to trade.</p>' : '';
    const storeBtn = (k) => !atTable || G.kin.length <= 1 ? '' : swapIn != null ? `<button class="kstore swap" data-swapout="${k.id}">Swap</button>` : `<button class="kstore" data-store="${k.id}">Store</button>`;
    body.innerHTML = swapNote + tableNote + `<p class="note">You carry eight, and an egg takes a slot. Everyone awake learns a little from every win; the one that fights learns most.<br>${tonics}</p><div class="row"><button class="btn" id="k-dex">Kindex</button><button class="btn" id="k-rack">Cartridges</button></div>` + G.kin.map(k => kinCard(k, healButton(k) + storeBtn(k))).join('') + gone() + eggs + box;
    drawPortraits(body);
    q('k-dex').addEventListener('click', () => openPanel('kindex'));
    q('k-rack').addEventListener('click', () => openPanel('rack'));
    const stash = (k) => { G.returnGear([k]); G.kin = G.kin.filter(x => x !== k); G.box.push(KIN.serialize(k)); };
    body.querySelectorAll('[data-store]').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); const k = G.kin.find(x => x.id == b.dataset.store); if (!k || G.kin.length <= 1) return; stash(k); G.activeIdx = U.clamp(G.activeIdx, 0, G.kin.length - 1); sfx('place'); renderKin(); }));
    body.querySelectorAll('[data-swapout]').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); const k = G.kin.find(x => x.id == b.dataset.swapout); if (!k || swapIn == null) return; const d = G.box.splice(swapIn, 1)[0]; swapIn = null; const at = G.kin.indexOf(k); stash(k); G.kin.splice(at, 0, KIN.deserialize(d)); G.activeIdx = U.clamp(G.activeIdx, 0, G.kin.length - 1); sfx('place'); toast(`${nm(d)} joins you. ${KIN.name(k)} waits in storage.`); renderKin(); }));
    const sx = q('k-swapx'); if (sx) sx.addEventListener('click', () => { swapIn = null; renderKin(); });
    body.querySelectorAll('[data-unbox]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.unbox; if (G.partyFull()) { if (!G.kin.length) return; swapIn = i; renderKin(); body.scrollTop = 0; return; } const d = G.box.splice(i, 1)[0]; G.kin.push(KIN.deserialize(d)); sfx('place'); renderKin(); }));
    body.querySelectorAll('.kheal').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); const card = b.closest('.kcard'); const k = G.kin.find(x => x.id == card.dataset.kid); if (G.useTonic(b.dataset.heal, k)) renderKin(); }));
    body.querySelectorAll('.kcard').forEach(c => c.addEventListener('click', () => openPanel('detail', G.kin.find(k => k.id == c.dataset.kid))));
  }
  // the Kindex: every species on this planet, in order; seen ones show their name and home, caught ones their picture
  function renderKindex(data) {
    const body0 = (data && data.body) || G.worldId; const list = KIN.dex(body0); const seen = G.stats.dex || {};
    const nCaught = list.filter(sp => seen[sp.seed] === 'caught').length, nSeen = list.filter(sp => seen[sp.seed]).length;
    setTitle(`Kindex · ${G.world.preset.name ? ({ earth: 'Earth', moon: 'Moon', halo: 'Halo' })[body0] : body0}`);
    const where1 = (h) => h[0] === 'Surface' ? h[1] : h[0] === 'Water' ? 'water' : h[0] === 'Sky' ? 'sky islands' : h[0] === 'Mines' ? 'the mines' : 'the core'; const where = (sp) => sp.fusion ? 'fusion recipe' : !sp.home ? 'nowhere now' : (sp.homes || [[sp.home.layer, sp.home.biome]]).map(where1).join(', '); /* a species lives in several places now */
    const tabs = ['earth', 'moon', 'halo'].map(b => `<button class="btn ${b === body0 ? '' : 'ghost'}" data-dexb="${b}">${({ earth: 'Earth', moon: 'Moon', halo: 'Halo' })[b]}</button>`).join('');
    el['panel-body'].innerHTML = `<div class="row">${tabs}</div><p class="note">${nCaught} caught, ${nSeen} seen, of ${list.length}. Numbers 201 and up only come from fusion recipes.</p><div class="dexgrid">` + list.map(sp => { const st = seen[sp.seed];
      return `<div class="dexcell ${st || 'unknown'}"${st === 'caught' ? ` data-dexsp="${sp.seed}"` : ''}>${st === 'caught' ? `<canvas class="dexpic" width="48" height="48" data-seed="${sp.seed}"></canvas>` : '<div class="dexq">?</div>'}<div class="dexn">#${sp.dex}</div><div class="dexname">${st ? sp.names[0] : '???'}</div>${st ? `<div class="dexwhere"><span class="rar r${sp.rarity}">${KIN.RARITY[sp.rarity].name}</span> ${where(sp)}${sp.steed ? ' · ♞ steed' : ''}</div>` : ''}</div>`; }).join('') + (() => { const f = body0 === 'earth' && KIN.fray && KIN.fray(); if (!f) return ''; /* the last page of the Earth book: always there, never numbered, and until the day it is filled all it says is Yet to be */ return seen[f.seed] === 'caught' ? `<div class="dexcell caught"><canvas class="dexpic" width="48" height="48" data-seed="${f.seed}"></canvas><div class="dexn">#???</div><div class="dexname">${f.names[0]}</div><div class="dexwhere"><span class="rar r4">Yet to be</span> a loose thread</div></div>` : `<div class="dexcell unknown" style="border-style:dashed"><div class="dexq">?</div><div class="dexn">#???</div><div class="dexname">Yet to be</div><div class="dexwhere">This page was never completed.</div></div>`; })() + '</div>';
    el['panel-body'].querySelectorAll('canvas.dexpic').forEach(cv => { const sp = list.find(x => x.seed == cv.dataset.seed) || (KIN.fray && KIN.fray() && KIN.fray().seed == cv.dataset.seed ? KIN.fray() : null); if (sp) KIN.portrait(cv, sp, 1, 48); });
    el['panel-body'].querySelectorAll('[data-dexb]').forEach(b => b.addEventListener('click', () => renderKindex({ body: b.dataset.dexb })));
    el['panel-body'].querySelectorAll('[data-dexsp]').forEach(c => c.addEventListener('click', () => { const sp = list.find(x => x.seed == c.dataset.dexsp); if (sp) dexEntry(sp, body0); }));
  }
  /* v192: one Kin's page in the Kindex: the furthest form you have raised, big, and a line of its story for each form you have reached. Later forms stay a secret until you get there */
  function dexEntry(sp, body0) { const mine = [].concat(G.kin || [], G.box || []).filter(k => k && k.sp && k.sp.seed === sp.seed); const top = Math.max(1, ...mine.map(k => k.stage || 1)), n = sp.stages || (sp.names || []).length || 1;
    setTitle(`Kindex · #${sp.dex} ${sp.names[Math.min(top, n) - 1]}`);
    const lines = (sp.lore || []).slice(0, Math.min(top, n)).map((t, i) => `<p style="margin:.35em 0"><b>${sp.names[i]}.</b> ${t}</p>`).join('') || '<p class="note">Nobody has written anything about this one yet.</p>';
    const more = top < n ? `<p class="note">There is more to it. Raise one and see.</p>` : '';
    el['panel-body'].innerHTML = `<div class="row"><button class="btn ghost" data-dexback>Back</button></div><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><canvas class="dexbig" width="180" height="180"></canvas><div style="flex:1;min-width:12em"><div class="dexwhere"><span class="rar r${sp.rarity}">${KIN.RARITY[sp.rarity].name}</span></div>${lines}${more}</div></div>`;
    KIN.portrait(el['panel-body'].querySelector('canvas.dexbig'), sp, Math.min(top, n), 180);
    el['panel-body'].querySelector('[data-dexback]').addEventListener('click', () => renderKindex({ body: body0 })); }
  let explainQ = [], explainBusy = false, explainCur = null, explainWait = 0;
  function explain(title, text) { toast.n = (toast.n || 0) + 1; if ((explainCur && explainCur[0] === title && explainCur[1] === text) || explainQ.some(q => q[0] === title && q[1] === text)) return; explainQ.push([title, text]); if (!explainBusy) nextExplain(); }
  function nextExplain() {
    let b = document.getElementById('explain'); clearTimeout(explainWait); explainCur = null;
    if (explainQ.length && (popHold() || ulBusy)) { explainBusy = true; if (b) { clearTimeout(b._t); b.classList.add('hidden'); } explainWait = setTimeout(nextExplain, 400); return; } /* v364: not in a fight, nor for five seconds after one, nor while an unlock has the screen (after a fight they would all arrive together). It waits here and asks again */
    const it = explainQ.shift(); if (!it) { explainBusy = false; if (b) b.classList.add('hidden'); return; }
    explainBusy = true; explainCur = it; if (!b) { b = document.createElement('div'); b.id = 'explain'; document.getElementById('hud').appendChild(b); b.addEventListener('click', () => { clearTimeout(b._t); nextExplain(); }); }
    b.innerHTML = `<b>${it[0]}</b><div>${it[1]}</div><span class="x">tap to close</span>`; b.classList.remove('hidden');
    clearTimeout(b._t); b._t = setTimeout(nextExplain, 7000); /* (it used to flash by in a second during a battle; it no longer comes up during one at all) */
  }
  function statBars(k) {
    const st = KIN.stats(k);
    const R = KIN.ROLES[KIN.roleOf(k.sp)];
    return `<div class="stat role-line"><span>Role</span><b class="tag role r-${KIN.roleOf(k.sp)}">${R.name}</b><small>${R.txt}</small></div>` + ['hp', 'atk', 'pow', 'def', 'spd', 'agi'].map(key => { const v = st[key]; const avg = (st.atk + st.pow + st.def + st.spd + st.agi) / 5, top = key === 'hp' ? avg * 2.2 * 1.7 : avg * 1.7; return `<div class="stat"><span>${key === 'def' ? 'Guard' : KIN.STAT_NAMES[key]}</span><div class="sbar"><div style="width:${Math.min(100, 100 * v / top)}%"></div></div><b>${v}</b></div>`; }).join('');
  }
  // a move as a card: the element's colour down the side, the name, and what it does as small pills
  function moveCard(m, extra = '') {
    const col = m.kind === 'util' ? '#8899aa' : ELEM_COLOR[m.elem];
    const pills = m.kind === 'util' ? `<em>${m.desc}</em>` : `<i style="background:${col}">${m.elem}</i><i>${m.kind === 'phys' ? 'contact' : m.kind}</i><i>power ${m.power}</i><i>${Math.round(m.acc * 100)}%</i>${m.drain ? '<i>drains</i>' : ''}${m.prio ? '<i>first</i>' : ''}`;
    return `<div class="moverow${m.sig ? ' sig' : ''}" style="--c:${col}"><b>${m.name}${m.sig ? ' ★ <span class="tag">signature</span>' : ''}${extra}</b><span>${pills}</span></div>`; /* a signature attack is the one move only this Kin has */
  }
  function renderDetail(k) {
    setTitle(KIN.name(k));
    const mv = KIN.moves(k);
    const elems = k.sp.elem.map((w, i) => ({ e: KIN.E[i], w })).filter(x => x.w > 0.04).sort((a, b) => b.w - a.w);
    const next = k.stage < KIN.maxStage(k.sp) ? `Grows up at a Fusion Table: two ${k.sp.names[0]} at this stage, one of them Lv ${KIN.lv(Math.min(k.sp.evolveAt[k.stage - 1], KIN.capOf(k.sp)))} or more, and a ${KIN.dominant(k.sp.elem, 1)[0]} Stone${KIN.soloAt(k.sp, k.stage) ? '. Or by itself, the slow way, at Lv ' + KIN.lv(KIN.soloAt(k.sp, k.stage)) : ''}` : KIN.maxStage(k.sp) === 1 ? 'A single form: it grows stronger, not different' : 'Final form';
    const st0 = KIN.stats(k); const lead = k === G.activeKin();
    el['panel-body'].innerHTML = `<div class="detail">${portraitHtml(k, 132)}<div class="dhead">
      <div class="krow"><b>Lv ${KIN.lv(k)}</b> · stage ${k.stage}${lead ? ' <span class="tag">lead</span>' : ''}</div>
      <div class="small dim">${next}</div>
      <div class="dbar"><span>HP</span><div class="sbar hp"><div style="width:${Math.round(100 * k.hp / st0.hp)}%"></div></div><b>${Math.round(k.hp)}/${st0.hp}</b></div>
      <div class="dbar"><span>XP</span><div class="sbar xp"><div style="width:${Math.round(100 * KIN.xpProgress(k).t)}%"></div></div><b>${KIN.xpProgress(k).have}/${KIN.xpProgress(k).need}</b></div>
      <div class="elemmix">${elems.map(x => `<span class="badge" style="background:${ELEM_COLOR[x.e]};flex:${x.w}">${x.e} ${Math.round(x.w * 100)}%</span>`).join('')}</div>
      ${k.sp.climber ? '<div class="small">Climber: ridden, it leaps two blocks at a time and never minds a fall. Half as cold on its back.</div>' : ''}
      ${(k.sp.gen || 0) > 0 ? `<div class="small">Fusion generation ${k.sp.gen}${k.sp.fusedFrom ? ' (from ' + k.sp.fusedFrom + ' Kin)' : ''}: +${Math.round((Math.pow(1.08, k.sp.gen) - 1) * 100)}% stats</div>` : ''}
      ${(k.sp.traits || []).map(t => `<div class="trait"><b>${t}</b> ${KIN.TRAITS[t]}</div>`).join('')}
    </div></div>
    <div class="stats">${statBars(k)}</div>
    <h4>Moves</h4>${mv.map(m => moveCard(m)).join('')}
    <h4>Gear</h4><div class="small">${['weapon', 'armor', 'charm'].map(slot => { const it = k.equip && k.equip[slot]; return `<span class="chip" ${it ? `data-uneq="${slot}" style="${Icons.style(it)}"` : 'style="opacity:.6"'}>${slot}: ${it ? ITEMS[it].name + (ITEMS[it].relic ? ' ' + Math.round(Relics.cond(it) * 100) + '%' : '') + ' ✕' : 'none'}</span>`; }).join(' ')}</div>
    ${(() => { const have = [...G.player.inv.keys()].filter(x => ITEMS[x] && ITEMS[x].kinGear); return have.length ? `<div class="usebar">${have.map(x => `<button class="btn ghost" data-equip="${x}">Put on ${ITEMS[x].name} ×${G.player.count(x)}</button>`).join('')}</div>` : '<div class="small">Craft Kin gear under Craft › Kin gear, then put it on here.</div>'; })()}
    ${['tonic_revive', 'tonic_heal', 'tonic_vigor', 'tonic_might', 'tonic_swift'].some(t => G.player.has(t)) ? `<h4>Tonics</h4><div class="usebar">${['tonic_revive', 'tonic_heal', 'tonic_vigor', 'tonic_might', 'tonic_swift'].filter(t => G.player.has(t)).map(t => `<button class="btn ghost" data-tonic="${t}">${ITEMS[t].name} ×${G.player.count(t)}</button>`).join('')}</div>` : ''}
    <div class="row"><button class="btn" id="d-active" ${k === G.activeKin() || k.hp <= 0 ? 'disabled' : ''}>Make lead</button><button class="btn ghost" id="d-rename">Rename</button><button class="btn ghost" id="d-cart">Cartridge</button>${Village.active && G.villageState[Village.active.id] && G.villageState[Village.active.id].freed ? `<button class="btn ghost" id="d-guard" ${k.hp <= 0 ? 'disabled' : ''}>Station as guard</button>` : ''}<button class="btn ghost" id="d-release">Release</button><button class="btn ghost" id="d-back">Back</button></div>`;
    drawPortraits(el['panel-body']);
    q('d-active').addEventListener('click', () => { G.setActive(k); renderDetail(k); });
    el['panel-body'].querySelectorAll('[data-tonic]').forEach(b => b.addEventListener('click', () => { G.useTonic(b.dataset.tonic, k); renderDetail(k); }));
    el['panel-body'].querySelectorAll('[data-equip]').forEach(b => b.addEventListener('click', () => { if (G.equipKin(k, b.dataset.equip)) renderDetail(k); }));
    el['panel-body'].querySelectorAll('[data-uneq]').forEach(b => b.addEventListener('click', () => { if (G.unequipKin(k, b.dataset.uneq)) renderDetail(k); }));
    q('d-back').addEventListener('click', () => openPanel('kin'));
    q('d-cart').addEventListener('click', () => { if (typeof Device !== 'undefined') Device.view(k); });
    const dg = q('d-guard'); if (dg) dg.addEventListener('click', () => { if (G.stationGuard(k)) openPanel('village', Village.active); });
    { let arm = 0; const rb = q('d-release'); if (rb) rb.addEventListener('click', () => {
      const isStarter = KIN.isStarter(k) || (() => { try { return KIN.starters(G.baseSeed).some(sp => sp.seed === k.sp.seed); } catch (e) { return false; } })();
      if (G.kin.length + G.box.length <= 1) { toast('That is your only Kin. You cannot let it go.'); return; }
      if (isStarter) { toast(`${KIN.name(k)} was your first. It will not leave you.`); return; }
      if (performance.now() > arm) { arm = performance.now() + 5000; rb.textContent = k.bonded ? 'Bonded for good. Sure? Tap again' : 'Tap again to release'; rb.classList.add('danger'); return; }
      G.returnGear([k]); const i = G.kin.indexOf(k); if (i >= 0) G.kin.splice(i, 1); G.activeIdx = U.clamp(G.activeIdx, 0, Math.max(0, G.kin.length - 1)); G.stats.released = (G.stats.released || 0) + 1;
      sfx('place'); toast(`You open the cartridge. ${KIN.name(k)} looks back once, then runs off into the wild.`); openPanel('kin'); }); }
    q('d-rename').addEventListener('click', () => {
      const box = document.createElement('div'); box.className = 'row'; box.innerHTML = `<input id="d-name" maxlength="14" value="${KIN.name(k)}"><button class="btn" id="d-ok">OK</button>`;
      el['panel-body'].appendChild(box); q('d-name').focus();
      q('d-ok').addEventListener('click', () => { const v = q('d-name').value.trim(); k.nick = v || null; renderDetail(k); });
    });
  }
  function secureHtml() {
    const p = G.player; const keys = Object.keys(G.secure);
    const slots = [];
    for (let i = 0; i < 5; i++) { const k = keys[i]; slots.push(k ? `<span class="chip" data-unsec="${k}" style="${Icons.style(k)}">${ITEMS[k].name} ×${Math.min(p.count(k), G.secure[k])} ✕</span>` : `<span class="chip empty" data-sec="${i}">+ secure</span>`); }
    return `<h4>Secure slots</h4><p class="note">If the wild beats you, your bag is lost except gear, rods and these five slots (up to 10 of an item each). Kin and Shards are always safe.</p><div class="ingr">${slots.join('')}</div>`;
  }
  const SW = { hair: ['#1a1410', '#3a2a1a', '#7a4a2a', '#c9955a', '#f0d890', '#e8e8e8', '#c94c4c', '#4a7ad0', '#7a2aa8', '#39ff14'], tone: ['#f6dcc4', '#f1d3b3', '#e0b08a', '#c68642', '#8d5524', '#5a3a22'], col: ['#c94c4c', '#e08a2a', '#ffd040', '#4f7a3a', '#2fb8c8', '#4a7ad0', '#7a2aa8', '#e0509a', '#f0f0f0', '#202028'] };
  const LOOK_COST = { build: 100, hair: 150, hairCol: 60, tone: 200, height: 300, paint: 250, paintCol: 60, cape: 400, outfit: 300, trim: 150, wear: 200, wearCol: 60 };
  function renderLook(d) {
    const L = G.stats.look || (G.stats.look = {}); const k = d.kind; const opt = (key, val, label, col) => `<button class="btn ${L[key] === val ? '' : 'ghost'} lookopt" data-k="${key}" data-v="${val}" ${col ? `style="background:${col};min-width:34px"` : ''}>${label || ''}</button>`;
    const kin = G.kin[G.activeIdx]; let html = `<p class="note">You have ◆ ${G.shards.toLocaleString()}. Every change costs a little and shows at once (switch to third person in the menu to see yourself).</p><canvas id="look-cv" width="120" height="120" style="display:block;margin:0 auto 8px;background:rgba(0,0,0,.25);border-radius:10px"></canvas>`;
    if (k === 'barber') html += `<h4>Cut · ◆ ${LOOK_COST.hair}</h4>${['short', 'long', 'mohawk', 'bun', 'spiky', 'braids', 'curls', 'bald'].map(h => opt('hair', h, h)).join(' ')}${['laurel', 'plume', 'topknot', 'crownbraid'].filter(h => (G.stats.unlocks || {})['hair_' + h]).map(h => opt('hair', h, '★ ' + h)).join(' ')}<p class="small">★ styles are won at the Kin Shows, never sold.</p><h4>Colour · ◆ ${LOOK_COST.hairCol}</h4>${SW.hair.map(c => opt('hairCol', c, '', c)).join(' ')}`;
    if (k === 'mirror') html += `<h4>Build · ◆ ${LOOK_COST.build}</h4>${[['man', 'broad'], ['woman', 'slender'], ['stout', 'stout'], ['slim', 'slim']].map(([v, n]) => opt('build', v, n)).join(' ')}<h4>Skin tone · ◆ ${LOOK_COST.tone}</h4>${SW.tone.map(c => opt('tone', c, '', c)).join(' ')}<h4>Height · ◆ ${LOOK_COST.height}</h4>${[[0.86, 'short'], [0.94, 'small'], [1, 'average'], [1.08, 'tall'], [1.16, 'very tall']].map(([v, n]) => opt('height', v, n)).join(' ')}`;
    if (k === 'designer') html += `<h4>Face paint · ◆ ${LOOK_COST.paint}</h4>${['none', 'stripes', 'dots', 'mask', 'tribal', 'star'].map(h => opt('paint', h, h)).join(' ')}<h4>Paint colour · ◆ ${LOOK_COST.paintCol}</h4>${SW.col.map(c => opt('paintCol', c, '', c)).join(' ')}<h4>Cape · ◆ ${LOOK_COST.cape}</h4>${opt('cape', '', 'none')} ${SW.col.map(c => opt('cape', c, '', c)).join(' ')}<h4>Outfit colour · ◆ ${LOOK_COST.outfit}</h4>${SW.col.map(c => opt('outfit', c, '', c)).join(' ')}<h4>Trim · ◆ ${LOOK_COST.trim}</h4>${SW.col.map(c => opt('trim', c, '', c)).join(' ')}`;
    if (k === 'kinwear') { if (!kin) html += '<p>No lead Kin.</p>'; else { const W = kin.wear || {}; const o2 = (key, val, label, col) => `<button class="btn ${W[key] === val ? '' : 'ghost'} lookopt" data-kin="1" data-k="${key}" data-v="${val}" ${col ? `style="background:${col};min-width:34px"` : ''}>${label || ''}</button>`;
      html += `<h4>For ${KIN.name(kin)} · ◆ ${LOOK_COST.wear}</h4>${['none', 'scarf', 'coat', 'hat', 'bow', 'crown', 'collar'].map(h => o2('item', h, h)).join(' ')}${['rosette', 'sash', 'laurelk', 'medal'].filter(h => (G.stats.unlocks || {})['wear_' + h]).map(h => o2('item', h, '★ ' + (h === 'laurelk' ? 'laurel' : h))).join(' ')}<h4>Colour · ◆ ${LOOK_COST.wearCol}</h4>${SW.col.map(c => o2('col', c, '', c)).join(' ')}<p class="small">It wears it when it walks beside you.</p>`; } }
    el['panel-body'].innerHTML = html;
    try { Avatar.portrait(document.getElementById('look-cv'), Avatar.skin(), 120); } catch (e) {}
    el['panel-body'].querySelectorAll('.lookopt').forEach(b => b.addEventListener('click', () => {
      const key = b.dataset.k; let val = b.dataset.v; if (key === 'height') val = +val; if (val === 'none') val = '';
      const forKin = !!b.dataset.kin; const cost = forKin ? (key === 'item' ? LOOK_COST.wear : LOOK_COST.wearCol) : LOOK_COST[key];
      const tgt = forKin ? (kin.wear || (kin.wear = {})) : L; if (tgt[key] === val) return; if (G.shards < cost) { toast(`That is ${cost} shards.`, 'bad'); return; }
      G.shards -= cost; tgt[key] = val; sfx('caught'); renderLook(d);
    }));
  }
  function renderTrain() {
    const tide = !!(Village.active && Village.active.atlantis); setTitle(tide ? 'The Current' : 'Station');
    const rs = (G.stats.roosts || []).filter(r => (r.world || 'earth') === G.worldId); const here = G.roostHere();
    el['panel-body'].innerHTML = `<p class="note">${tide ? (rs.length < 2 ? 'The Current runs under the sea to every station and landing you have opened on the land. You have none yet: free a town and fix its station, and I can send you there and bring you back.' : 'The Current runs under the sea to every station and landing you have opened. Where to? The fare goes up with the distance.') : rs.length < 2 ? 'This is the only open station on the line so far. Free other towns and fix their stations, and the train will run to them. Stilt villages on the sea join the line by ferry as soon as you free them.' : 'Where to? The fare goes up with the distance.'} You have ◆ ${G.shards}.</p><div class="roosts">${rs.map(r => { const me = here && here.id === r.id; const c = G.roostCost(r); return `<button class="btn ${me ? 'ghost' : ''}" data-roost="${r.id}" ${!here || me || G.shards < c ? 'disabled' : ''}>${r.name}${me ? ' (here)' : ` · ◆ ${c}`}</button>`; }).join('')}</div>`;
    el['panel-body'].querySelectorAll('[data-roost]').forEach(b => b.addEventListener('click', () => G.flyTo(b.dataset.roost)));
  }
  function renderForge(d) {
    setTitle(d.who || 'Runeforge');
    el['panel-body'].innerHTML = `<p class="note">${d.intro || ''} Relics wear as your Kin fight in them, and their power fades with them. Mend them early: the price climbs steeply the worse they get, and a broken one needs extra materials. You have ◆ ${G.shards.toLocaleString()}.</p>` + Relics.forgeHtml();
    el['panel-body'].querySelectorAll('[data-mend]').forEach(b => b.addEventListener('click', () => { if (Relics.repair(b.dataset.mend)) renderForge(d); }));
  }
  function renderRelics(d) {
    setTitle(d.who || 'Relics');
    const intro = { turncoat: 'From the Kinmaster\'s vault. One of each, and nobody else will ever sell them.', foreman: 'Garrick unwraps an oilcloth on the table.', hermit: 'Wren takes a long box down from the rafters.', diver: 'Marisol opens a sea chest that smells of salt and something older.', merchant: 'Silas lifts a velvet cloth with a showman\'s flourish.', keeper: 'Barnaby unlocks a cabinet behind the ticket booth.' }[d.seller] || '';
    el['panel-body'].innerHTML = `<p class="note">${intro} Relics are Kin gear far beyond anything a table makes. Put one on from a Kin's page. You have ◆ ${G.shards.toLocaleString()}.</p>` + Relics.html(d.seller);
    el['panel-body'].querySelectorAll('[data-relic]').forEach(b => b.addEventListener('click', () => { Relics.buy(b.dataset.relic); }));
  }
  // a table does two jobs: crafting and fusing Kin. Both panels carry the same two tabs so you can switch without walking away
  let lastTable = null;
  function tableTabs(on) {
    return `<div class="tabs"><button class="tab ${on === 'craft' ? 'on' : ''}" data-tab="craft">Craft</button><button class="tab ${on === 'fusion' ? 'on' : ''}" data-tab="fusion">Fuse Kin</button><button class="tab" data-tab="store">Storage</button></div>`;
  }
  function wireTabs() { el['panel-body'].querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { if (b.dataset.tab === 'craft') openPanel('craft'); else if (b.dataset.tab === 'store') openPanel('kin'); else openPanel('fusion', lastTable || undefined); })); }
  // the chooser a table opens with: two big choices
  function renderTable(data) {
    setTitle('Table'); if (data && data.table) lastTable = data;
    el['panel-body'].innerHTML = `<div class="choose">
      <button class="pick" data-go="craft"><span class="ico big" style="${Icons.style('snare')}"></span><b>Craft tools and items</b><small>Cartridges, picks, weapons, shields, blocks, tonics and Kin gear</small></button>
      <button class="pick" data-go="fusion"><span class="ico big" style="${Icons.style('ess_Flame') || ''}"></span><b>Fuse Kin</b><small>Put Kin and essences together into something new${G.player.has('voidshard') ? '. Your Void Shard lets this table take dark materials' : ''}</small></button>
      <button class="pick" data-go="kin"><span class="ico big" style="${Icons.style('snare')}"></span><b>Your Kin and storage</b><small>Store a Kin here or swap one in${G.box.length ? ` (${G.box.length} waiting)` : ''}</small></button></div>`;
    el['panel-body'].querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => b.dataset.go === 'craft' ? openPanel('craft') : b.dataset.go === 'kin' ? openPanel('kin') : openPanel('fusion', lastTable || undefined)));
  }
  function renderCraft() {
    setTitle('Craft');
    const p = G.player;
    if (securePicking) {
      const opts = [...p.inv.keys()].filter(k => !ITEMS[k].gear && !ITEMS[k].keep && !G.secure[k]);
      el['panel-body'].innerHTML = `<p class="note">Choose what to keep safe.</p><div class="ingr">${opts.map(k => `<span class="chip" data-pick="${k}" style="${Icons.style(k)}">${ITEMS[k].name} ×${p.count(k)}</span>`).join('') || '<span class="small">Nothing in the bag.</span>'}</div><button class="btn ghost" id="sec-cancel">Cancel</button>`;
      el['panel-body'].querySelectorAll('[data-pick]').forEach(c => c.addEventListener('click', () => { G.secure[c.dataset.pick] = 10; securePicking = false; renderCraft(); }));
      q('sec-cancel').addEventListener('click', () => { securePicking = false; renderCraft(); });
      return;
    }
    const CATS = [['arms', 'Weapons and shields'], ['gear', 'Tools and gear'], ['tonics', 'Tonics'], ['blocks', 'Blocks'], ['builds', 'Buildings'], ['kin', 'Kin gear']];
    const catOf = (r) => r.cat || (r.out.startsWith('tonic_') ? 'tonics' : ITEMS[r.out].block ? 'blocks' : 'gear');
    el['panel-body'].innerHTML = tableTabs('craft') + `<p class="note">Ingredients come from mining, leaves, berries and essences. Kits raise a whole building where you tap; Kin gear is put on from a Kin's page.</p>` + CATS.map(([c, title]) => `<h4>${title}</h4>` + RECIPES.filter(r => catOf(r) === c && !(r.when && !r.when(G))).map(r => {
      const owned = ITEMS[r.out].gear && p.has(r.out);
      const darkOff = G.darkRecipe(r) && !G.nearDarkTable();
      const can = !owned && !darkOff && Object.keys(r.needs).every(k => p.count(k) >= r.needs[k]);
      return `<div class="recipe ${can ? 'can' : ''}"><div class="ico big" style="${Icons.style(r.out)}"></div><div class="rinfo"><b>${ITEMS[r.out].name}${r.n > 1 ? ' ×' + r.n : ''}</b>${G.darkRecipe(r) ? ' <span class="darktag">Dark Table</span>' : ''}<div class="small">${ITEMS[r.out].desc}${p.gearPower[r.out] ? ' Marked by ' + p.gearPower[r.out].mark + ': +' + Math.round((p.gearPower[r.out].power - 1) * 100) + '%.' : ''}</div><div class="needs">${Object.keys(r.needs).map(k => `<span class="${p.count(k) >= r.needs[k] ? 'ok' : 'no'}">${ITEMS[k].name} ${p.count(k)}/${r.needs[k]}</span>`).join('')}</div></div><button class="btn" data-r="${r.id}" ${can ? '' : 'disabled'}>${owned ? 'Owned' : 'Craft'}</button></div>`;
    }).join('')).join(''); // the safe slots are in the bag now
    el['panel-body'].querySelectorAll('button[data-r]').forEach(b => b.addEventListener('click', () => { if (!G.craft(b.dataset.r)) renderCraft(); }));
    wireTabs();
    el['panel-body'].querySelectorAll('[data-sec]').forEach(c => c.addEventListener('click', () => { if (Object.keys(G.secure).length >= 5) return; securePicking = true; renderCraft(); }));
    el['panel-body'].querySelectorAll('[data-unsec]').forEach(c => c.addEventListener('click', () => { delete G.secure[c.dataset.unsec]; renderCraft(); }));
  }
  function renderQuests() {
    setTitle('Quests');
    const idx = G.questState.index, b = G.questState.bounty;
    const cur = Quests.current(); const tg = Quests.target();
    const head = cur ? `<div class="quest current"><b>Now: ${cur.title}</b><div class="small">${cur.desc}</div><div class="small"><b>${Quests.hintText()}</b></div>${Campaign.needsText && Campaign.needsText(cur.id, true) ? `<div class="small" style="margin-top:6px;color:#ffe08a;line-height:1.5">${Campaign.needsText(cur.id, true)}</div>` : ''}${cur.id === 'fuse' && Quests.fuseSteps && Quests.fuseSteps() ? `<ul class="qsteps">${Quests.fuseSteps().steps.map(st => `<li class="${st.done ? 'done' : st === Quests.fuseSteps().now ? 'now' : ''}">${st.done ? '✓' : st === Quests.fuseSteps().now ? '▶' : '○'} ${st.t}</li>`).join('')}</ul>` : ''}${tg ? '<div class="row"><button class="btn" id="q-pin">Point me there</button></div>' : ''}</div>` : '';
    const JOBCOL = Object.assign({ fetch: '#9fd36a', hunt: '#ff7060', catch: '#ff7060', dig: '#c8a070', deliver: '#9fd36a', lair: '#ff8040', explore: '#ff8040' }, Builds.COL);
    const JOBTAG = { build: 'BUILD', archery: 'ARCHERY', night: 'NIGHT', lair: 'DEN', explore: 'FIND', hunt: 'HUNT', catch: 'CATCH', dig: 'DIG', fetch: 'FETCH', deliver: 'DELIVER' };
    const jobs = Npcs.takenList(); const jobsHtml = jobs.length ? `<div class="quest bounty"><b>Jobs (${jobs.length})</b>` + jobs.map(([w, q]) => `<div class="small" style="margin-top:4px"><span style="display:inline-block;padding:1px 6px;border-radius:6px;font-size:10px;font-weight:700;background:${JOBCOL[q.kind] || '#888'};color:#111">${JOBTAG[q.kind] || q.kind.toUpperCase()}</span> ${Npcs.questText(q)} <span style="opacity:.7">· for ${q.wname}</span></div>`).join('') + '</div>' : '';
    el['panel-body'].innerHTML = head + jobsHtml + `<div class="quest bounty"><b>Villages</b><div class="small">${Village.summaryHtml()}</div></div><div class="quest bounty"><b>Bounty ${b.round}</b><div class="small">Win ${b.need} battles: ${G.stats.battlesWon - (b.base || 0)}/${b.need}. Reward: a Cartridge and XP. Repeats, bigger each time.</div></div>` +
      Object.keys(Quests.ARCS).map(a => { const A = Quests.ARCS[a]; const L = Quests.arcList(a); const ai = A.loose ? L.filter(x => Quests.isDone(x.id)).length : (G.questState.arcs || {})[a] || 0; const cq = Quests.arcCurrent(a); const gate = Quests.gated(cq); const focus = (G.questState.focus || 'main') === a;
        const gateTxt = gate ? `Opens after: ${(QUESTS.find(x => x.id === gate) || {}).title || gate}` : '';
        return `<div class="arc" style="--ac:${A.col}"><div class="archead"><b>${A.name}</b> <span class="small">${Math.min(ai, L.length)}/${L.length}</span>${cq && !gate ? `<button class="btn ghost" data-focus="${a}" ${focus ? 'disabled' : ''}>${focus ? 'Following' : 'Follow'}</button>` : ''}</div>` +
          L.map((qq, i) => { if (A.loose) { const dn = Quests.isDone(qq.id), g2 = dn ? null : Quests.gated(qq), g2t = g2 ? `Opens after: ${(QUESTS.find(x => x.id === g2) || {}).title || g2}` : ''; return `<div class="quest ${dn ? 'done' : 'current'}"><b>${dn ? '✓ ' : ''}${qq.title}</b><div class="small">${g2 ? g2t : qq.desc}</div>${!dn && !g2 ? `<div class="small"><b>${qq.hint || ''}</b></div>${Campaign.needsText && Campaign.needsText(qq.id, true) ? `<div class="small" style="margin-top:6px;color:#ffe08a;line-height:1.5">${Campaign.needsText(qq.id, true)}</div>` : ''}<div class="qbar"><div style="width:${Math.round(100 * U.clamp(qq.check(G), 0, 1))}%"></div></div>` : ''}</div>`; } /* a shelf of odd jobs: all open at once */
            const state = i < ai ? 'done' : i === ai ? 'current' : 'locked'; return `<div class="quest ${state}"><b>${i < ai ? '✓ ' : ''}${qq.title}</b>${state !== 'locked' ? `<div class="small">${state === 'current' && gate ? gateTxt : qq.desc}</div>${state === 'current' && !gate && Campaign.needsText && Campaign.needsText(qq.id, true) ? `<div class="small" style="margin-top:6px;color:#ffe08a;line-height:1.5">${Campaign.needsText(qq.id, true)}</div>` : ''}` : '<div class="small">Locked</div>'}${state === 'current' && !gate ? `<div class="qbar"><div style="width:${Math.round(100 * U.clamp(qq.check(G), 0, 1))}%"></div></div>` : ''}</div>`; }).join('') + '</div>'; }).join('');
    el['panel-body'].querySelectorAll('[data-focus]').forEach(b => b.addEventListener('click', () => { G.questState.focus = b.dataset.focus; renderQuests(); }));
    el['quest-dot'].classList.add('hidden');
    const qp = document.getElementById('q-pin'); if (qp) qp.addEventListener('click', () => { const t = Quests.target(); if (t) { G.pin = { x: Math.round(t.x), z: Math.round(t.z) }; closePanel(); toast('Pinned. Follow ◎ and ★ on the compass.', 'good'); } });
  }
  /* the hub behind the one menu button: who you are and where, then everything else as big tiles */
  function renderHub() {
    setTitle(G.gameName ? `Stratakin · ${G.gameName}` : 'Stratakin');
    const ap = Combat.armourPts ? Combat.armourPts() : 0, w = el.where.textContent || '', bt = G.buffText ? G.buffText() : '', qd = !el['quest-dot'].classList.contains('hidden');
    const ico = { kin: '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="9" r="2.2"/><circle cx="17.5" cy="9" r="2.2"/><circle cx="9.5" cy="4.8" r="2.1"/><circle cx="14.5" cy="4.8" r="2.1"/><path d="M12 10.5c3.4 0 6 2.7 6 5.4 0 2.4-2 3.6-3.9 3.1-1.1-.3-1.5-.8-2.1-.8s-1 .5-2.1.8C7.9 19.5 6 18.3 6 15.9c0-2.7 2.6-5.4 6-5.4z"/></svg>',
      bag: '<svg viewBox="0 0 24 24"><path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
      quest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2.5 4L16 12H5"/></svg>',
      map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
      ld: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="11" height="15" rx="2" transform="rotate(-8 9 10)"/><rect x="9" y="6" width="11" height="15" rx="2" transform="rotate(8 14 13)" fill-opacity=".7"/></svg>',
      dex: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><circle cx="12" cy="10" r="2.5"/></svg>',
      set: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>' };
    const tile = (id, icon, name, sub, dot) => `<button class="hub-tile" id="${id}"><span class="hub-ico">${icon}</span><span class="hub-name">${name}</span>${sub ? `<span class="hub-sub">${sub}</span>` : ''}${dot ? '<i class="hub-dot"></i>' : ''}</button>`;
    el['panel-body'].innerHTML = `<div class="hub">
      <div class="hub-me"><div class="hub-lv">Lv ${G.trainerLevel}</div><div class="hub-xp"><i style="width:${Math.round(100 * G.trainerProgress())}%"></i></div><div class="hub-cash">◆ ${G.shards}${ap ? ' · ⛨ ' + ap : ''}</div></div>
      <div class="hub-where">${w}${bt ? '<br><b>' + bt + '</b>' : ''}</div>
      <div class="hub-grid">
        ${tile('hub-kin', ico.kin, 'Kin', `${G.kin.length + G.eggs.length}/${G.MAX_KIN}`)}
        ${tile('hub-bag', ico.bag, 'Bag', '')}
        ${tile('hub-quest', ico.quest, 'Quests', '', qd)}
        ${tile('hub-map', ico.map, 'Map', '')}
        ${tile('hub-ld', ico.ld, 'Strata', 'practice')}
        ${tile('hub-dex', ico.dex, 'Kindex', '')}
        ${tile('hub-set', ico.set, 'Settings', 'save, sound, camera')}
      </div></div>`;
    const on = (id, fn) => { const b = q(id); if (b) b.addEventListener('click', fn); };
    on('hub-kin', () => openPanel('kin')); on('hub-bag', () => openPanel('bag')); on('hub-quest', () => openPanel('quest')); on('hub-map', () => openPanel('map')); on('hub-dex', () => openPanel('kindex')); on('hub-set', () => openPanel('settings'));
    on('hub-ld', () => { if (typeof Linkdown === 'undefined' || (typeof Battle !== 'undefined' && Battle.active)) return; closePanel(); Linkdown.play({ practice: true, mode: 'friendly', champ: 'Dealer', tier: 2, skill: 0.5 }); });
  }
  function renderMenu() {
    setTitle(G.gameName ? `Stratakin · ${G.gameName}` : 'Stratakin');
    el['panel-body'].innerHTML = `<div class="menu">
      <div class="row"><button class="btn" id="m-save">Save game</button><button class="btn ghost" id="m-games">Games</button><button class="btn ghost" id="m-new">New world</button></div>
      <p class="small">Saving happens on its own every minute and whenever you leave. <b>Games</b> saves this one and shows every world you have, so you can play another; <b>New world</b> starts a fresh game alongside this one. Nothing is erased unless you delete a game from the list.</p>
      <h4>Settings</h4>
      <div class="settings"><button class="btn ghost tog ${soundOn ? 'on' : ''}" id="m-sound">Sound <span>${soundOn ? 'on' : 'off'}</span></button><button class="btn ghost tog ${Music.enabled ? 'on' : ''}" id="m-music">Music <span>${Music.enabled ? 'on' : 'off'}${Music.enabled && Music.current ? ' · ' + Music.current : ''}</span></button><button class="btn ghost tog ${MM.on ? 'on' : ''}" id="m-map">Minimap <span>${MM.on ? 'on' : 'off'}</span></button>
      <button class="btn ghost tog ${G.player.autoJump ? 'on' : ''}" id="m-autojump">Auto-jump <span>${G.player.autoJump ? 'on' : 'off'}</span></button>
      <button class="btn ghost tog ${G.stats.softModels ? '' : 'on'}" id="m-solid">Solid models <span>${G.stats.softModels ? 'off' : 'on'}</span></button>
      <button class="btn ghost tog on" id="m-gfx">Graphics <span>${({ full: 'full', balanced: 'balanced', light: 'light' })[R.state.quality || 'full']}</span></button><button class="btn ghost tog ${R.state.shadows === false ? '' : 'on'}" id="m-shadows">Shadows <span>${R.state.shadows === false ? 'off' : 'on'}</span></button></div>
      <p class="small">Graphics: <b>full</b> is shadows, dense grass and a sharp picture; <b>balanced</b> thins the grass and the pixels; <b>light</b> drops the shadows and most of the grass for a steadier frame rate. The number in the corner of the screen is frames per second.</p>
      <div class="settings"><button class="btn ghost tog on" id="m-camera">Camera <span>${G.thirdPerson ? 'third person' : 'first person'}</span></button><button class="btn ghost tog on" id="m-skins">Skin <span>${Avatar.skin().name}</span></button></div>
      <h4>Designer shortcuts</h4>
      <p class="small">For looking at new work without making the journey. These move you, nothing else: no quest is skipped and nothing is given. <b>Wild West</b> takes you to the nearest frontier town, a desert one if there is one, and sets you down on the sand outside it, looking at it.</p>
      <div class="settings"><button class="btn ghost" id="m-kin3d">${G.showcase && G.showcase.length ? 'Put the new Kin away' : 'See the new Kin'}</button></div>
      <p class="small"><b>The new Kin</b>, built in code from their drawings, stood in front of you at every stage so you can judge them. Built so far: ${G.NEW_KIN.join(', ')}.</p>
      <div class="settings"><button class="btn ghost" id="m-go-atl">Go to Atlantis</button><button class="btn ghost" id="m-go-west">Go to the Wild West</button><button class="btn ghost" id="m-go-home">Back to the first village</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-skyroot">Go to the Skyroot</button><button class="btn ghost" id="m-go-storm">Go to the Stormspire</button></div>
      <p class="small"><b>The Skyroot</b> works from any world: it sets you down on Earth at the foot of the great tree, in front of its ladder. Up the ladder is the deck in the crown, and from there the Tangle.</p>
      <p class="small"><b>The Stormspire</b> is the fortress on the clouds whose lightning feeds every mast on Earth. It is not on the Skyroot: in the story you fly to it from Highmere. The button works from any world and sets you down on its cloud, outside the gate.</p>
      <div class="settings"><button class="btn ghost" id="m-tg-start">The Tangle: its first landing</button><button class="btn ghost" id="m-tg-lift">The Tangle: a lift</button></div>
      <div class="settings"><button class="btn ghost" id="m-tg-glide">The Tangle: the first glide</button><button class="btn ghost" id="m-tg-launch">The Tangle: the last glide</button></div>
      <div class="settings"><button class="btn ghost" id="m-tg-ring">The Tangle: the Ringfall, from the top</button><button class="btn ghost" id="m-tg-left">The Tangle: Hester Withy's cloud</button></div>
      <div class="settings"><button class="btn ghost" id="m-tg-isle">Cloud Island</button><button class="btn ghost" id="m-tg-top">The top of the Tangle</button><button class="btn ghost" id="m-tg-storm">The top of the Tangle: the Stormspire on the horizon</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-train">${G.worldId === 'halo' ? 'A shut Rig yard: what hunts the worm, from the start' : G.worldId === 'moon' ? 'A dark Glide dock: walk its light in, from the start' : 'See a station open and ride the train'}</button></div>${G.worldId === 'moon' ? `
      <div class="settings"><button class="btn ghost" id="m-go-mirrors">Under the first mirror, gun in hand</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-last">Skip to the last bolt: see the dock light</button></div>` : ''}${G.worldId === 'halo' ? `
      <div class="settings"><button class="btn ghost" id="m-go-shrike">Meet the Duneshrike on her furrow</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-drum">Skip to the drum: call the worm up</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-scrap">Scrappers: a pack on the open sand</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-scrapcamp">The scrappers' camp, with a Kin in the crate</button></div>` : ''}
      <div class="settings"><button class="btn ghost" id="m-go-run">Halo: the race yard</button><button class="btn ghost" id="m-go-runtry">Halo: on a Runner, a lap to learn her</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-runrace">Halo: a full race, a Kin on the rail</button><button class="btn ghost" id="m-go-rare">Rare pieces: hand me the ten there are</button><button class="btn ghost" id="m-go-rareearn">Rare pieces: all ten earned, go and be handed them</button></div>
      <div class="settings"><button class="btn ghost" id="m-go-keep">Go to the next keep</button><button class="btn ghost" id="m-go-mast">Lightning on a mast</button></div>
      <p class="small"><b>Try things</b> that are built and waiting to be seen. Some of these set the story up so the thing can happen, or lend you a Kin: each says what it did.</p>
      <div class="settings"><button class="btn ghost" id="m-try-unlock">An unlock, the way it looks now</button><button class="btn ghost" id="m-try-fight">A fight with fire</button></div>
      <div class="settings"><button class="btn ghost" id="m-try-catch">The first-catch film</button><button class="btn ghost" id="m-try-glow">The wish glow</button></div>
      <div class="settings"><button class="btn ghost" id="m-try-rust">Rustcoat camp and cage</button><button class="btn ghost" id="m-try-rook">Rook: the collar, then his father</button></div>
      <div class="settings"><button class="btn ghost" id="m-try-finch">Finch owns up</button><button class="btn ghost" id="m-try-plant">The lava plant</button></div>
      <div class="settings"><button class="btn ghost" id="m-try-legends">Halo's three, walking</button><button class="btn ghost" id="m-try-sails">Moon sails, moving</button></div>
      <p class="small"><b>The train</b>: unlike the others this one hands things over. It takes you to the nearest town on the line whose station is still shut, frees the town if a tyrant holds it, puts the iron and planks for the repair in your bag and opens one more station to ride to. Then talk to the stationmaster. On Halo nothing is handed over: a yard is opened by driving the Duneshrike off the worm's furrow and beating the drum, and there is a button for each part.</p>
      <p class="small"><b>Land on the Moon</b> is different, because nobody lasts up there empty-handed: it gives you the Space Suit, the Starlark, six Kin at level 32, cartridges and tonics, and sets you down on the pad at the Starwell with Professor Finch's greeting still to come. <b>Four hearts</b> puts the Starwell's missing hearts in your bag, so you can seat them and light it without doing the four tests.</p>
      <div class="settings"><button class="btn" id="m-go-moon">Land on the Moon</button><button class="btn ghost" id="m-go-hearts">Four hearts</button></div>
      <p class="small"><b>Land on Halo</b> does the same for the last world: six Kin at level 42, the Breather Collar, the Starwell already lit behind you, and you are set down outside the Pit. <b>Banners and the Rex</b> hangs five banners so Varga will open every gate, and puts the Tyrannorex in your party for the ending.</p>
      <div class="settings"><button class="btn" id="m-go-halo">Land on Halo</button><button class="btn ghost" id="m-go-pit">Banners and the Rex</button></div>
      <p class="small"><b>The Lost World</b> is where the story sends you after Umbrarch shrugs your Kin off: the same kit and party as Halo, the survey in your hand, and you are put down on Earth at the outside mouth of the tunnel, facing in.</p>
      <div class="settings"><button class="btn" id="m-go-lost">Go to the Lost World</button></div>
      <p class="small"><b>Archery kit</b> puts a bow in your bag with 20 of every arrow: plain, Ember, Frost, Spark, Tide, Gale, Thorn, Barbed, Heavy, Sleep and Void. For trying them out.</p>
      <div class="settings"><button class="btn ghost" id="m-arrows">Archery kit</button></div>
      <h4>How to play</h4>
      <p class="small">${Controls.isTouch ? 'Left stick walks; drag anywhere on the right of the screen to turn the camera. <b>Hold</b> to mine, or to block when you hold a weapon; <b>tap</b> to place a block, swing, talk, or use a Fusion Table. ▲ jumps, ▼ crouches, hold ▲ in the air with a Glider to glide. In third person the camera orbits you: swing it round to see your face, or your Kin\'s.' : 'WASD to move, mouse to look, <b>hold left click</b> to mine or block, <b>right click</b> to place or use. Space jumps, Shift sneaks, 1-9 or the wheel pick an item. E opens Craft, Q opens Kin, J opens Quests, V switches the camera, F deploys a Kin or links one. Esc releases the mouse.'}</p>
      <p class="small">Chests (Craft › Blocks) keep what you store in them through anything. Amulets come from the people by the fires on the road; nobody sells them. Third person shows your skin: unlock more by playing.</p>
      <p class="small">Wild Kin notice you. Come at one head on and it stops, stares, then comes for you, live: it crouches, then lunges. Hold a weapon and hold the screen to block with your shield; raise it, or swing, just as the lunge lands to parry. Swords and axes chip a Kin's health (a wooden sword a twentieth a blow, Starmetal about a seventh), arrows more but never the last point. Your lead Kin fights beside you on its own, with its real moves and strength: far harder than any blade, and the big ones only fall to Kin. It takes lunges too and goes down if they are too much. <b>Deploy</b> picks which Kin is at your side, or sends one in when nobody is; with no Kin beside you it is just you. Beat a common Kin and it lies dazed for ten seconds: link it, or let it go. Wild Kin have tempers too. A shy one hears you from further off and bolts when it sees you: creep very slowly, from behind. A cross one charges the moment it sees you, follows you a long way and is hard to run from. A bright one comes over to look before it decides. A drowsy one barely notices. Every Kin has a temper, shown on its card. A drowsy one dawdles behind you but hits heavy. A shy one loses its nerve some turns. A cross one hits hard, a bright one keeps at your heel. Walk and win together and the bond grows: the dawdling and the nerves fade. Sneak up from behind for a better link. If its head turns your way it is getting suspicious: stay still until it looks off again.</p>
      <p class="small">Layers, top to bottom: Sky islands (Light, Gale), Surface, the Mines (dark, bring a torch), and the Core: lava, Flame and Void, the Mythic. The world wraps after about an hour of walking in one direction; the further you go from camp, the stranger the Kin.</p>
      <p class="small">Shards (◆) are the currency: you earn them by dismantling objects and gear that had a Kin in them. Shops to spend them in come later.</p>
      <p class="small">The Fusion Table: a fusion is a recipe, two particular Kin and an element stone (three essences and an iron), and the table lists the recipes you know. Quest people and beaten tyrants teach more; some fusions fork, and the table you use decides which way. Items alone craft gear, and the table keeps your spare Kin.</p>
      <p class="small">Every 4 trainer levels a new tier of Kin appears, a couple of levels above you. They keep to the outskirts and the deep water; the beaten paths stay gentler.</p>
      <p class="small">Seed: <code>${G.world.seed}</code></p>
    </div>`;
    q('m-save').addEventListener('click', () => { toast(G.save() ? `Saved${G.gameName ? ' · ' + G.gameName : ''}.` : 'Saving is not available here.'); });
    q('m-games').addEventListener('click', () => G.toGames(false));
    { const ab = q('m-arrows'); if (ab) ab.addEventListener('click', () => { const p = G.player; if (!p.has('bow')) p.add('bow', 1); for (const k of ['arrow', 'arrow_ember', 'arrow_frost', 'arrow_spark', 'arrow_tide', 'arrow_gale', 'arrow_bloom', 'arrow_barbed', 'arrow_heavy', 'arrow_sleep', 'arrow_void']) if (ITEMS[k]) p.add(k, 20); renderHotbar(); closePanel(); toast('A bow and 20 of every arrow. Pick the bow or an arrow in your bar, hold to draw, let go to loose. Element arrows hit harder on a Kin weak to their element.', 'good'); }); }
    q('m-go-atl').addEventListener('click', () => G.designerJump('atlantis')); for (const wh of ['start', 'lift', 'glide', 'launch', 'isle', 'top', 'ring', 'left']) { const b = q('m-tg-' + wh); if (b) b.addEventListener('click', () => G.designerTangle(wh)); } { const b = q('m-tg-storm'); if (b) b.addEventListener('click', () => { let r = false; try { r = Sky.designerStorm(); } catch (e) { r = false; } if (!r) return; G.designerTangle('top'); setTimeout(() => toast(r === 'set' ? 'Test: the nest at the top counts as won, so that what comes after it can be seen. Stand still a moment.' : 'Test: the sight from the top, again. Stand still a moment.', 'good'), 2500); }); } { const tb = q('m-go-train'); if (tb) tb.addEventListener('click', () => Village.designerStation()); } for (const wh of ['shrike', 'drum', 'mirrors', 'last']) { const b = q('m-go-' + wh); if (b) b.addEventListener('click', () => Village.designerStation(wh)); } for (const [id, mode] of [['m-go-run', ''], ['m-go-runtry', 'try'], ['m-go-runrace', 'race']]) { const b = q(id); if (b) b.addEventListener('click', () => G.designerRun(mode)); } { const b = q('m-go-rare'); if (b) b.addEventListener('click', () => { closePanel(); Rare.designer(); }); } { const b = q('m-go-rareearn'); if (b) b.addEventListener('click', () => { closePanel(); Rare.designerEarned(); }); } { const b = q('m-go-scrap'); if (b) b.addEventListener('click', () => { closePanel(); if (typeof Scrap !== 'undefined') { if (Scrap.designer('gang')) toast('A pack of scrappers, straight ahead. Stand and they have you; her furrow or a wall and they pull up.', 'good'); else toast('No clear sand ahead for a pack to come from. Turn round and try again.', 'bad'); } }); } { const b = q('m-go-scrapcamp'); if (b) b.addEventListener('click', () => { closePanel(); if (typeof Scrap !== 'undefined') { const nm = Scrap.designer('camp'); toast(nm ? `The scrappers' camp. ${nm} is in the crate (a spare: nothing of yours was taken). Talk to Vesh, the one with the green shade.` : 'No level sand ahead for a camp. Turn round and try again.', nm ? 'good' : 'bad'); } }); } for (const wh of ['keep', 'mast']) { const b = q('m-go-' + wh); if (b) b.addEventListener('click', () => G.designerJump(wh)); } for (const wh of ['unlock', 'fight', 'catch', 'glow', 'rust', 'rook', 'finch', 'plant', 'legends', 'sails']) { const b = q('m-try-' + wh); if (b) b.addEventListener('click', () => G.designerTry(wh)); } { const wb = q('m-go-west'); if (wb) wb.addEventListener('click', () => G.designerJump('west')); } { const kb = q('m-kin3d'); if (kb) kb.addEventListener('click', () => G.showNewKin()); } { const sb = q('m-go-skyroot'); if (sb) sb.addEventListener('click', () => G.designerSkyroot()); } { const sb = q('m-go-storm'); if (sb) sb.addEventListener('click', () => G.designerStorm()); } q('m-go-lost').addEventListener('click', () => G.designerLost()); q('m-go-home').addEventListener('click', () => G.designerJump('home')); q('m-go-moon').addEventListener('click', () => G.designerMoon()); q('m-go-hearts').addEventListener('click', () => { closePanel(); Hub.giveAll(); }); q('m-go-halo').addEventListener('click', () => G.designerHalo()); q('m-go-pit').addEventListener('click', () => G.designerPit());
    q('m-sound').addEventListener('click', () => { soundOn = !soundOn; if (!soundOn) Music.stop(); renderMenu(); });
    q('m-music').addEventListener('click', () => { Music.setEnabled(!Music.enabled); renderMenu(); });
    q('m-map').addEventListener('click', () => { setMinimap(!MM.on); renderMenu(); });
    q('m-autojump').addEventListener('click', () => { G.player.autoJump = !G.player.autoJump; renderMenu(); });
    { const sb = q('m-solid'); if (sb) sb.addEventListener('click', () => { G.stats.softModels = !G.stats.softModels; if (typeof Solids !== 'undefined') Solids.off = !!G.stats.softModels; renderMenu(); UI.toast(G.stats.softModels ? 'Models no longer stop you (as before 24 Dec). If one was in your way, tell me which.' : 'Models stop you where they are drawn.'); }); } /* v342: a way out, should a model ever stand in a way it should not */
    q('m-gfx').addEventListener('click', () => { const order = ['full', 'balanced', 'light']; R.setQuality(order[(order.indexOf(R.state.quality || 'full') + 1) % 3]); renderMenu(); });
    q('m-shadows').addEventListener('click', () => { R.state.shadows = R.state.shadows === false; renderMenu(); });
    q('m-camera').addEventListener('click', () => { G.toggleCamera(); renderMenu(); });
    q('m-skins').addEventListener('click', () => openPanel('skins'));
    q('m-new').addEventListener('click', () => G.newWorldFromMenu());
  }
  function renderBag() {
    setTitle('Bag');
    const p = G.player; const hb = p.hotbar(); const sel = p.selected();
    if (securePicking) { /* the secure slots live in the bag now, where you can reach them anywhere, not only at a table */
      const opts = [...p.inv.keys()].filter(k => ITEMS[k] && !ITEMS[k].gear && !ITEMS[k].keep && !G.secure[k]);
      el['panel-body'].innerHTML = `<p class="note">Choose what to keep safe.</p><div class="ingr">${opts.map(k => `<span class="chip" data-pick="${k}" style="${Icons.style(k)}">${ITEMS[k].name} ×${p.count(k)}</span>`).join('') || '<span class="small">Nothing in the bag.</span>'}</div><button class="btn ghost" id="sec-cancel">Cancel</button>`;
      el['panel-body'].querySelectorAll('[data-pick]').forEach(c => c.addEventListener('click', () => { G.secure[c.dataset.pick] = 10; securePicking = false; renderBag(); }));
      q('sec-cancel').addEventListener('click', () => { securePicking = false; renderBag(); });
      return;
    }
    const groups = [
      ['Weapons and tools', k => ITEMS[k] && (ITEMS[k].light || ITEMS[k].snare || (!ITEMS[k].block && (/^(sw_|sp_|ax_|sh_|bow|pick|axe|rod)/.test(k) || ['hatchet', 'shovel', 'arrow'].includes(k) || ITEMS[k].weapon || ITEMS[k].shield)))],
      ['Food and tonics', k => ITEMS[k] && ITEMS[k].use],
      ['Kits', k => ITEMS[k] && ITEMS[k].kit],
      ['Kin gear', k => ITEMS[k] && ITEMS[k].kinGear],
      ['Blocks', k => ITEMS[k] && ITEMS[k].block && !ITEMS[k].light && k !== 'fusion' || k === 'fusion'],
      ['Materials', k => ITEMS[k] && !ITEMS[k].block && !ITEMS[k].light && !ITEMS[k].snare && !ITEMS[k].use && !ITEMS[k].kit && !ITEMS[k].kinGear],
      ['Objects', k => k.startsWith('obj:')],
    ];
    const used = new Set();
    const all = [...new Set([...hb, ...[...p.inv.keys()].filter(k => ITEMS[k] && !ITEMS[k].gear)])];
    let html = `<p class="note">Tap a row to hold it. Swipe the bag pill on the screen to switch without opening the bag.</p>`; if (typeof Rare !== 'undefined') { html += Rare.bagHtml(); for (const k of Rare.bagKeys()) used.add(k); } /* v359 the rare pieces that are worn have a group of their own, with a button to put one on or take it off */
    for (const [title, test] of groups) {
      const keys = all.filter(k => !used.has(k) && test(k)); keys.forEach(k => used.add(k));
      if (!keys.length) continue;
      html += `<div class="bag-group"><h4>${title}</h4>` + keys.map(k => { const inf = p.itemInfo(k); return `<div class="bag-row ${k === sel ? 'sel' : ''}" data-k="${k}"><div class="ico big" style="${inf.obj ? Icons.swatch(inf.col) : Icons.style(k)}"></div><div class="rinfo"><b>${inf.name}${inf.obj ? '' : ' ×' + p.count(k)}</b><div class="small">${inf.desc || ''}</div></div><div class="btns">${inf.use ? `<button class="use" data-use="${k}">${inf.use === 'wear' ? (G.stats.wearing === k ? 'Take off' : 'Wear') : 'Use'}</button>` : inf.kinGear ? `<button class="use" data-equipgo="${k}">Put on</button>` : ''}${hb.includes(k) ? `<button class="${inf.use ? '' : 'use'}" data-sel="${k}">${k === sel ? 'In hand' : 'Hold'}</button>` : ''}${inf.obj ? '' : `<button class="more" data-more="${k}" aria-label="Drop">⋯</button>`}</div>${inf.obj ? '' : `<div class="dropbar hidden" data-for="${k}"><span>Drop</span><button data-drop1="${k}">one</button><button data-dropall="${k}">all ${p.count(k)}</button></div>`}</div>`; }).join('') + '</div>';
    }
    const amulets = Npcs.AMULET_KEYS.filter(k => p.has(k));
    if (amulets.length) { const A = G.amulet || {}; const now = performance.now(); const cd = A.cd > now ? Math.ceil((A.cd - now) / 1000) : 0; html += `<div class="bag-group"><h4>Amulets</h4><p class="small">One trick each. Any amulet used puts all of them to sleep for four minutes.${cd ? ' Asleep for ' + cd + 's.' : ''}${Npcs.hudText() ? ' Active:' + Npcs.hudText() : ''}</p>` + amulets.map(k => `<div class="bag-row"><div class="ico big" style="${Icons.style(k)}"></div><div class="rinfo"><b>${ITEMS[k].name}</b><div class="small">${ITEMS[k].desc}</div></div><div class="btns"><button class="use" data-amulet="${k}" ${cd ? 'disabled' : ''}>Activate</button></div></div>`).join('') + '</div>'; }
    const gear = Object.keys(ITEMS).filter(k => ITEMS[k].gear && !ITEMS[k].amulet && p.has(k));
    if (gear.length) html += `<div class="bag-group"><h4>Gear</h4>` + gear.map(k => `<div class="bag-row"><div class="ico big" style="${Icons.style(k)}"></div><div class="rinfo"><b>${ITEMS[k].name}${p.gearPower[k] ? ' · marked by ' + p.gearPower[k].mark : ''}</b><div class="small">${ITEMS[k].desc}</div></div></div>`).join('') + '</div>';
    html += secureHtml();
    html += `<p class="small">Shards ◆ ${G.shards}</p>`;
    el['panel-body'].innerHTML = html;
    el['panel-body'].querySelectorAll('[data-rare]').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); if (Rare.toggle(b.dataset.rare)) renderBag(); }));
    el['panel-body'].querySelectorAll('[data-sec]').forEach(c => c.addEventListener('click', () => { if (Object.keys(G.secure).length >= 5) return; securePicking = true; renderBag(); }));
    el['panel-body'].querySelectorAll('[data-unsec]').forEach(c => c.addEventListener('click', () => { delete G.secure[c.dataset.unsec]; renderBag(); }));
    el['panel-body'].querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => { p.sel = p.hotbar().indexOf(b.dataset.sel); renderHotbar(); closePanel(); toast(`${p.itemInfo(b.dataset.sel).name} in hand. Tap the world to use or place it.`); }));
    el['panel-body'].querySelectorAll('[data-equipgo]').forEach(b => b.addEventListener('click', () => { openPanel('kin'); toast('Pick the Kin, then Put on from its page.'); }));
    el['panel-body'].querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.use; if (ITEMS[k].use === 'kin') { openPanel('kin'); toast('Pick the Kin to use it on.'); return; } if (G.useItem(k)) renderBag(); }));
    el['panel-body'].querySelectorAll('[data-amulet]').forEach(b => b.addEventListener('click', () => { if (Npcs.activate(b.dataset.amulet)) { closePanel(); } }));
    el['panel-body'].querySelectorAll('[data-more]').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); const bar = el['panel-body'].querySelector(`.dropbar[data-for="${b.dataset.more}"]`); if (bar) bar.classList.toggle('hidden'); }));
    // tapping the row itself holds the item (the buttons keep their own jobs)
    el['panel-body'].querySelectorAll('.bag-row[data-k]').forEach(r => r.addEventListener('click', (ev) => { if (ev.target.closest('button') || ev.target.closest('.dropbar')) return; const k = r.dataset.k; const i = p.hotbar().indexOf(k); if (i < 0) return; p.sel = i; renderHotbar(); closePanel(); toast(`${p.itemInfo(k).name} in hand.`); }));
    el['panel-body'].querySelectorAll('[data-drop1]').forEach(b => b.addEventListener('click', () => { G.dropItem(b.dataset.drop1, 1); renderBag(); }));
    el['panel-body'].querySelectorAll('[data-dropall]').forEach(b => b.addEventListener('click', () => { G.dropItem(b.dataset.dropall, 999); renderBag(); }));
  }
  // ---- minimap: terrain from the column noise, dots for villages, hermits, Kin and markers; north up, you at the centre ----
  const MM = { cv: null, ctx: null, terrain: null, tx: null, tz: null, t: 0, on: false, bpp: 1.25, size: 192, step: 4 };
  try { MM.on = localStorage.getItem('stratakin-minimap') === '1'; } catch (e) {}
  function terrainColor(info) {
    const h = info.h;
    const pr = G.world.preset; const b = info.biome; let c;
    if (pr.brine) { if (h < pr.brineLevel) return [150, 170, 50]; if (b === BIOME.FLATS) c = [226, 220, 190]; else if (b === BIOME.MESA) c = [150, 110, 70]; else c = [214, 180, 110]; const sh2 = 0.8 + 0.4 * U.clamp((h - 40) / 30, 0, 1); return [c[0] * sh2, c[1] * sh2, c[2] * sh2]; }
    if (pr.water) { if (h < SEA - 6) return [40, 70, 160]; if (h < SEA - 1) return [55, 110, 200]; if (h <= SEA + 1) return [205, 190, 140]; }
    if (b === BIOME.LOSTWORLD) return [30, 110, 40];
    if (b === BIOME.DESERT) c = [214, 196, 130]; else if (b === BIOME.SNOW) c = [232, 238, 245]; else if (b === BIOME.SWAMP) c = [92, 120, 70]; else if (b === BIOME.FOREST) c = [60, 120, 55]; else if (b === BIOME.MOUNTAIN) c = h > 64 ? [235, 238, 245] : [130, 130, 138]; else if (b === BIOME.MARE) c = [120, 118, 125]; else if (b === BIOME.HIGHLANDS) c = [160, 160, 150]; else if (b === BIOME.CRATER) c = [190, 180, 150]; else c = [96, 160, 70];
    const sh = 0.8 + 0.4 * U.clamp((h - 44) / 30, 0, 1); return [c[0] * sh, c[1] * sh, c[2] * sh];
  }
  function renderMinimap(p) {
    if (!MM.cv) { MM.cv = document.getElementById('minimap'); if (!MM.cv) return; MM.ctx = MM.cv.getContext('2d'); }
    MM.cv.classList.toggle('hidden', !MM.on); if (!MM.on) return;
    drawMap(MM, p, false);
  }
  // draws terrain (cached per spot) and markers onto a map holder {cv, ctx, size, bpp, step, terrain...}; big maps get names and a legend
  function drawMap(MM, p, big) {
    const ox = big ? (MM.ox || 0) : 0, oz = big ? (MM.oz || 0) : 0; // the big map can be dragged away from you
    if (ox || oz) p = { x: p.x + ox, y: p.y, z: p.z + oz, yaw: p.yaw, eye: p.eye ? p.eye.bind(p) : null };
    const ctx = MM.ctx, S = MM.size, bpp = MM.bpp, w = G.world; const cx = Math.round(p.x), cz = Math.round(p.z);
    const now = performance.now();
    if (!MM.terrain || Math.abs(cx - MM.tx) >= 6 || Math.abs(cz - MM.tz) >= 6 || now - MM.t > 4000 || MM.dirty) {
      MM.tx = cx; MM.tz = cz; MM.t = now; MM.dirty = false;
      const img = ctx.createImageData(S, S); const d = img.data; const step = MM.step;
      for (let py = 0; py < S; py += step) for (let px = 0; px < S; px += step) {
        const x = cx + (px - S / 2) * bpp, z = cz + (py - S / 2) * bpp;
        const c = terrainColor(w.colInfo(Math.floor(x), Math.floor(z)));
        for (let yy = 0; yy < step; yy++) for (let xx = 0; xx < step; xx++) { const i = ((py + yy) * S + (px + xx)) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
      }
      MM.terrain = img;
    }
    ctx.putImageData(MM.terrain, 0, 0);
    const wd = (v) => U.mod(v + WORLD_W / 2, WORLD_W) - WORLD_W / 2;
    const dot = (x, z, r, col, ring) => { const sx = S / 2 + wd(x - p.x) / bpp, sy = S / 2 + wd(z - p.z) / bpp; if (sx < 2 || sy < 2 || sx > S - 2 || sy > S - 2) return; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); if (ring) { ctx.lineWidth = 2; ctx.strokeStyle = ring; ctx.stroke(); } };
    const label = (x, z, t, col, force) => { if (!big || (bpp > 8 && !force)) return; const sx = S / 2 + wd(x - p.x) / bpp, sy = S / 2 + wd(z - p.z) / bpp; if (sx < 4 || sy < 4 || sx > S - 4 || sy > S - 4) return; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(t, sx, sy + 7); ctx.fillStyle = col; ctx.fillText(t, sx, sy + 7); };
    // off the edge: pin it to the rim of the map, pointing the way, with the distance
    const edge = (x, z, t, col) => { const dx = wd(x - p.x) / bpp, dz = wd(z - p.z) / bpp; const r = S / 2 - 13; if (Math.abs(dx) < r && Math.abs(dz) < r) return; const k = r / Math.max(Math.abs(dx), Math.abs(dz)); const sx = S / 2 + dx * k, sy = S / 2 + dz * k; const a = Math.atan2(dz, dx);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(3, -6); ctx.lineTo(3, 6); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const gx = sx - Math.cos(a) * 9, gy = sy - Math.sin(a) * 9; ctx.strokeText(t, gx, gy); ctx.fillStyle = col; ctx.fillText(t, gx, gy);
      const m = Math.round(Math.hypot(wd(x - p.x), wd(z - p.z))); const ds = m >= 1000 ? (m / 1000).toFixed(1) + 'k' : m + 'm'; ctx.font = 'bold 10px sans-serif'; const tx = U.clamp(gx - Math.cos(a) * 14, 14, S - 14), ty = U.clamp(gy - Math.sin(a) * 14, 8, S - 8); ctx.lineWidth = 3; ctx.strokeText(ds, tx, ty); ctx.fillStyle = '#ffffff'; ctx.fillText(ds, tx, ty); };
    const glyph = (x, z, t, col) => { const sx = S / 2 + wd(x - p.x) / bpp, sy = S / 2 + wd(z - p.z) / bpp; if (sx < 4 || sy < 4 || sx > S - 4 || sy > S - 4) return; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(t, sx, sy); ctx.fillStyle = col; ctx.fillText(t, sx, sy); };
    if (G.world.preset.villages) {
      for (const m of Village.markers(p.x, p.z, big ? Math.min(4, Math.ceil(bpp * S / 2 / 256) + 1) : 1)) {
        if (m.kind === 'village') { dot(m.x, m.z, 5, m.freed ? '#5ad66a' : '#ff4040', '#ffffff'); label(m.x, m.z, m.name + (m.type === 'sea' ? ' (stilts)' : m.type === 'deep' ? ' (dome)' : ''), m.freed ? '#bfffc8' : '#ffc0c0'); }
        else if (m.kind === 'hermit') { dot(m.x, m.z, 3, '#d9b36a', '#3a2a10'); label(m.x, m.z, 'hermit', '#f0e0b0'); }
        else if (m.kind === 'fisher') { dot(m.x, m.z, 3, '#5b9fd0', '#ffffff'); label(m.x, m.z, 'Brannock', '#cfe9ff'); }
      }
      if (G.camp && G.worldId === 'earth') glyph(G.camp.x, G.camp.z, '✦', '#7af5ff');
    }
    if (G.world.pad) glyph(G.world.pad.x, G.world.pad.z, '▲', '#c7fbff');
    for (const m of Npcs.mapMarks(p, S / 2 * bpp)) {
      if (m.kind === 'wanderer') { dot(m.x, m.z, 3, m.has ? '#ffd040' : '#b0a060', '#3a2a10'); label(m.x, m.z, m.name, '#ffe9a0'); }
      else if (m.kind === 'camp') { glyph(m.x, m.z, '△', '#ff6a3a'); label(m.x, m.z, 'camp', '#ffb0a0'); }
      else if (m.kind === 'tent') { dot(m.x, m.z, 3, '#7ad7ff', '#ffffff'); label(m.x, m.z, m.name, '#cfe9ff'); }
      else if (m.kind === 'lab') { glyph(m.x, m.z, '⚗', '#7ad7ff'); label(m.x, m.z, m.name, '#cfe9ff'); }
    }
    for (const m of Campaign.mapMarks()) { glyph(m.x, m.z, m.t, '#ffe08a'); label(m.x, m.z, m.name, '#fff0c0'); }
    if (G.stats.mapTowns && Village.townList) for (const v of Village.townList()) { glyph(v.x, v.z, v.size === 'city' ? '♛' : '⌂', '#9fe0ff'); label(v.x, v.z, v.name, '#d8f0ff'); }
    for (const m of Farms.mapMarks()) { glyph(m.x, m.z, m.t, '#b0e070'); label(m.x, m.z, m.name, '#e0f0c0'); }
    if (typeof Races !== 'undefined') for (const m of Races.mapMarks()) { glyph(m.x, m.z, m.t, '#ffd27a'); label(m.x, m.z, m.name, '#fff0c0'); }
    if (typeof Masts !== 'undefined') for (const m of Masts.mapMarks()) { glyph(m.x, m.z, m.icon, m.off ? '#a0e0a0' : '#c070ff'); label(m.x, m.z, m.label || (m.off ? 'Dead mast' : 'Mast (dead ground)'), m.off ? '#d0f0d0' : '#e0c0ff'); }
    if (typeof Side !== 'undefined') for (const m of Side.mapMarks()) { glyph(m.x, m.z, m.t, '#ffd070'); label(m.x, m.z, m.name, '#fff0c0'); }
    for (const m of Sky.mapMarks()) { glyph(m.x, m.z, m.t, m.t === '⛈' ? '#ff6a6a' : '#cfe4ff'); label(m.x, m.z, m.name, '#e8f0ff'); }
    for (const m of Keeps.mapMarks()) { glyph(m.x, m.z, m.t, m.t === '♜' ? '#c9a0ff' : '#ff6a6a'); label(m.x, m.z, m.name, '#e8d8ff'); }
    for (const m of Npcs.marks(p)) if (m.t === '⌖') { glyph(m.x, m.z, '⌖', m.col || '#ff8040'); label(m.x, m.z, m.name, m.col || '#ffd0b0'); edge(m.x, m.z, '⌖', m.col || '#ff8040'); }
    if (G.world.lost && G.stats.lostMap) { const L = G.world.lost; glyph(L.x, L.z, '🦖', '#ffffff'); label(L.x, L.z, 'Lost World', '#c0ffc0', true); const T = G.world.lostTunnel(); if (T) { glyph(T.ax, T.az, '◠', '#ffffff'); if (bpp <= 8) label(T.ax, T.az, 'tunnel', '#e0e0e0'); } }
    if (G.world.lost && G.stats.lostMap) { const ap0 = G.stats.apex || {}, ap = {}; for (const k in ap0) ap[k] = ap0[k] === true || (ap0[k] && (G.dayCount || 0) < ap0[k].back); if (!ap.rex) { glyph(G.world.lost.x, G.world.lost.z + 22, '✶', '#ff5a2a'); label(G.world.lost.x, G.world.lost.z + 22, 'Tyrannorex', '#ffb090'); } const sea = Wild.apexSea(); if (sea && !ap.mosa) { glyph(sea.x, sea.z, '✶', '#3fd1c4'); label(sea.x, sea.z, 'Abyssaurus', '#a8f0ea'); } }
    if (G.worldId === 'earth' && Village.atlantis && ((G.stats.atl || {}).seen || Quests.isDone('diver'))) { const a = Village.atlantis(); if (a) { glyph(a.x, a.z, '🔱', '#3fd4ff'); label(a.x, a.z, 'Atlantis', '#bff4ff', true); if (!(G.stats.atl || {}).seen) edge(a.x, a.z, '🔱', '#3fd4ff'); } }
    const lb = (G.stats.legendBack || {})[G.worldId];
    if (G.world.legend && (G.stats.apex || {}).rex === true && lb !== 'caught' && !(typeof lb === 'number' && lb > (G.dayCount || 0))) { glyph(G.world.legend.x, G.world.legend.z, '✶', '#ff2bd6'); label(G.world.legend.x, G.world.legend.z, G.world.preset.legend.name, '#ffc0f0'); edge(G.world.legend.x, G.world.legend.z, '✶', '#ff2bd6'); }
    for (const e of Wild.list) { if (Math.abs(wd(e.x - p.x)) > S / 2 * bpp || Math.abs(wd(e.z - p.z)) > S / 2 * bpp) continue; dot(e.x, e.z, e.isBoss ? 4 : e.lieutenant ? 3.5 : 2, e.isBoss || e.lieutenant || e.raider ? '#ff3030' : (e.kin.sp.rarity || 0) >= 3 ? '#ffd040' : '#ffb0a0'); }
    const qt = Quests.target(); if (qt) { glyph(qt.x, qt.z, '★', '#ffd040'); if (!(G.world.legend && Math.hypot(qt.x - G.world.legend.x, qt.z - G.world.legend.z) < 4)) edge(qt.x, qt.z, '★', '#ffd040'); }
    const ft = G.world.preset.fisher ? Village.questTarget() : null; if (ft) glyph(ft.x, ft.z, '⚑', '#ff6060');
    if (G.pin) { glyph(G.pin.x, G.pin.z, '◎', '#ffffff'); edge(G.pin.x, G.pin.z, '◎', '#ffffff'); }
    // you: a white arrow pointing where you look (the map is north up)
    const ax = S / 2 - ox / MM.bpp, ay = S / 2 - oz / MM.bpp;
    if (ax > -10 && ay > -10 && ax < S + 10 && ay < S + 10) { ctx.save(); ctx.translate(ax, ay); ctx.rotate(-p.yaw); ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.stroke(); ctx.restore(); }
    if (big && bpp > 8) { const sx = ax, sy = ay; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('you', sx, sy + 11); ctx.fillStyle = '#ffffff'; ctx.fillText('you', sx, sy + 11); }
    ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('N', S / 2, 10);
  }
  // the big map: opened from the HUD, you at the centre, zoom in and out
  const BIG = { cv: null, ctx: null, terrain: null, tx: null, tz: null, t: 0, bpp: 2, size: 480, step: 4, dirty: true };
  const MAPSTEP = () => { BIG.step = BIG.bpp > 8 ? 6 : 4; };
  function renderMap() {
    setTitle('Map');
    el['panel-body'].innerHTML = `<div class="maphead"><button class="btn ghost" id="map-out">−</button><span class="small">${Math.round(BIG.bpp * BIG.size)} blocks across · north up · you are the arrow</span><button class="btn ghost" id="map-in">+</button></div><canvas id="bigmap" width="480" height="480"></canvas><p class="small">Drag the map to look around; tap it to drop a pin, and the compass and the hint line guide you to it. <button class="btn ghost" id="map-centre">Back to me</button> ${G.pin ? '<button class="btn ghost" id="pin-clear">Clear pin</button>' : ''}</p><div class="legend"><b><i style="background:#5ad66a"></i>village you hold</b><b><i style="background:#ff4040"></i>held by a tyrant</b><b><i style="background:#ff3030"></i>tyrant and guards</b><b><i style="background:#ffb0a0"></i>wild Kin</b><b><i style="background:#ffd040;color:#111">★</i>quest</b><b><i style="background:#d9b36a"></i>hermit</b><b><i style="background:#ffd040"></i>someone with a job</b><b><i style="background:#5b9fd0"></i>Brannock</b><b><i class="g" style="color:#ff6a3a">△</i>Indian camp</b><b><i class="g">⚗</i>lab</b><b><i class="g">⌖</i>den</b><b><i class="g">✶</i>legendary</b><b><i class="g">▲</i>landing pad</b><b><i class="g">✦</i>camp fire</b><b><i class="g" style="color:#ff6060">⚑</i>fisherman's target</b><b><i class="g" style="color:#9fe0ff">⌂</i>town</b><b><i class="g">◎</i>your pin</b></div>`;
    { const rs = (G.stats.roosts || []).filter(r => (r.world || 'earth') === G.worldId); if (rs.length) { const here = G.roostHere();
      el['panel-body'].insertAdjacentHTML('beforeend', `<h4>Train stations</h4><p class="small">${here ? `You are at ${here.name} station.` : 'Board at any station whose line you have fixed.'}</p><div class="roosts">${rs.map(r => { const me = here && here.id === r.id; const c = G.roostCost(r); return `<button class="btn ${me ? 'ghost' : ''}" data-roost="${r.id}" ${!here || me || G.shards < c ? 'disabled' : ''}>${r.name}${me ? ' (here)' : ` · ◆ ${c}`}</button>`; }).join('')}</div>`);
      el['panel-body'].querySelectorAll('[data-roost]').forEach(b => b.addEventListener('click', () => G.flyTo(b.dataset.roost))); } }
    BIG.cv = document.getElementById('bigmap'); BIG.ctx = BIG.cv.getContext('2d'); BIG.dirty = true; BIG.ox = 0; BIG.oz = 0;
    drawMap(BIG, G.player, true);
    // drag to scroll, tap to pin
    BIG.cv.style.touchAction = 'none';
    let drag = null;
    BIG.cv.addEventListener('pointerdown', (ev) => { BIG.cv.setPointerCapture(ev.pointerId); drag = { x: ev.clientX, y: ev.clientY, ox: BIG.ox || 0, oz: BIG.oz || 0, moved: false }; });
    BIG.cv.addEventListener('pointermove', (ev) => { if (!drag) return; const r = BIG.cv.getBoundingClientRect(); const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (Math.hypot(dx, dy) > 8) drag.moved = true; if (!drag.moved) return; const k = BIG.size / r.width * BIG.bpp; BIG.ox = drag.ox - dx * k; BIG.oz = drag.oz - dy * k; const now = performance.now(); if (!BIG.lastDraw || now - BIG.lastDraw > 60) { BIG.lastDraw = now; drawMap(BIG, G.player, true); } });
    BIG.cv.addEventListener('pointerup', (ev) => {
      const d = drag; drag = null; if (!d) return;
      if (d.moved) { drawMap(BIG, G.player, true); return; }
      const r = BIG.cv.getBoundingClientRect(); const sx = (ev.clientX - r.left) / r.width * BIG.size, sy = (ev.clientY - r.top) / r.height * BIG.size; const p = G.player;
      G.pin = { x: Math.round(p.x + (BIG.ox || 0) + (sx - BIG.size / 2) * BIG.bpp), z: Math.round(p.z + (BIG.oz || 0) + (sy - BIG.size / 2) * BIG.bpp) }; drawMap(BIG, G.player, true); toast('Pin set. The compass ◎ and the hint line point to it.', 'good');
    });
    BIG.cv.addEventListener('pointercancel', () => { drag = null; });
    const ctr = document.getElementById('map-centre'); if (ctr) ctr.addEventListener('click', () => { BIG.ox = 0; BIG.oz = 0; drawMap(BIG, G.player, true); });
    const pc = document.getElementById('pin-clear'); if (pc) pc.addEventListener('click', () => { G.pin = null; renderMap(); });
    q('map-in').addEventListener('click', () => { BIG.bpp = Math.max(0.5, BIG.bpp / 2); MAPSTEP(); BIG.dirty = true; drawMap(BIG, G.player, true); q('map-in').parentElement.querySelector('span').textContent = `${Math.round(BIG.bpp * BIG.size)} blocks across · north up · you are the arrow`; });
    q('map-out').addEventListener('click', () => { BIG.bpp = Math.min(36, BIG.bpp * 2); MAPSTEP(); BIG.dirty = true; drawMap(BIG, G.player, true); q('map-out').parentElement.querySelector('span').textContent = `${Math.round(BIG.bpp * BIG.size)} blocks across · north up · you are the arrow`; });
  }
  function setMinimap(on) { MM.on = on; try { localStorage.setItem('stratakin-minimap', on ? '1' : '0'); } catch (e) {} if (MM.cv) MM.cv.classList.toggle('hidden', !on); }
  // ---- compass: cardinal points plus markers for the village, the camp, the quest target and the pad ----
  const CARD = [['N', 0, 'n'], ['E', Math.PI / 2, ''], ['S', Math.PI, ''], ['W', Math.PI * 1.5, '']];
  function renderCompass(p) {
    const tape = document.getElementById('compass-tape'); const W = 240;
    const items = [];
    for (const [t, b, c] of CARD) items.push({ t, b, cls: 'card ' + c });
    const marks = [];
    const home = (G.lastVillage && (G.lastVillage.world || 'earth') === G.worldId) ? G.lastVillage : (G.worldId === 'earth' ? G.village : null); if (home) marks.push({ t: '⌂', x: home.x, z: home.z, title: 'village' });
    const ft = G.world.preset.fisher ? Village.questTarget() : null; if (ft) marks.push({ t: '⚑', x: ft.x, z: ft.z });
    if (G.pin) marks.push({ t: '◎', x: G.pin.x, z: G.pin.z });
    if (G.camp && G.worldId === 'earth') marks.push({ t: '✦', x: G.camp.x, z: G.camp.z });
    if (G.worldId === 'earth' && G.stats && (G.stats.woodKnown || G.stats.woodSeen) && typeof Wood !== 'undefined' && Wood.site()) { const wc = Wood.site(); marks.push({ t: '♣', x: wc.x, z: wc.z, title: 'the dark wood' }); }
    if (G.world.pad) marks.push({ t: '▲', x: G.world.pad.x, z: G.world.pad.z });
    const qt = Quests.target(); if (qt) marks.push({ t: '★', x: qt.x, z: qt.z });
    for (const m of Npcs.marks(p)) marks.push({ t: m.t, x: m.x, z: m.z, col: m.col });
    if (G.world.lost && G.stats.lostMap && !G.stats.lostFound) marks.push({ t: '🦖', x: G.world.lost.x, z: G.world.lost.z });
    const wrap = (d) => U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2;
    for (const m of marks) { const dx = wrap(m.x - p.x), dz = wrap(m.z - p.z); if (Math.hypot(dx, dz) < 6) continue; items.push({ t: m.t, b: Math.atan2(dx, -dz), cls: 'mark', col: m.col }); }
    let html = '';
    for (const it of items) {
      let rel = it.b + p.yaw; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
      if (Math.abs(rel) > Math.PI / 2) continue;
      html += `<span class="${it.cls}" style="left:${(W / 2 + rel / (Math.PI / 2) * (W / 2)).toFixed(0)}px${it.col ? ';color:' + it.col : ''}">${it.t}</span>`;
    }
    if (tape.innerHTML !== html) tape.innerHTML = html;
  }
  // ---------- the reveal: what the table just made ----------
  const KIT_HOW = 'Select it in the Bag (Hold), stand on open ground, face where you want it and tap the ground a few steps ahead. The building rises with its door toward you.';
  const GEAR_HOW = { amulet_haste: 'Bag › Amulets › Activate. Any amulet used puts all of them to sleep for four minutes.', amulet_skin: 'Bag › Amulets › Activate before you cross something dangerous.', amulet_focus: 'Bag › Amulets › Activate; the next three fights hit harder.', amulet_hunter: 'Bag › Amulets › Activate; the next three links hold better.', amulet_mender: 'Bag › Amulets › Activate when your Kin are down and the hut is far.', amulet_shadow: 'Bag › Amulets › Activate to walk past wild Kin and camp guards for a minute.', wings: 'Jump, then jump again in the air: the wings open. Hold ▲ to climb, hold ▼ to come down.', reeffins: 'Wear them (gear is always on): you swim nearly twice as fast and breathe twice as long.', pick: 'Wear it: everything mines twice as fast.', kit_dome: 'In a land village you hold: open the headman\'s ledger and Raise the Moon Dome, or tap the ground inside the walls with the kit in hand.', moonlamp: 'Place it like a torch. It lights twelve blocks, air or no air.', selglass: 'See-through blocks that glow a little. Twenty-four of them go into a Moon Dome kit.', chest: 'Place it, tap it, store what you do not want to lose. Mine it to pick it up again with everything inside.', rod: 'Hold it (Bag › Hold), stand by the water, face it and tap. When the toast says a bite, a bar appears: tap when the marker is inside the glow. Rarer fish run faster and the glow is narrower; a better rod widens it. Bait is used up on each cast.', kit_portal: 'Place it like a block inside a village you hold. Tap the arch to pick any other village of yours, or Brannock\'s shore.', door: 'Place it in a wall gap like a block. Tap it to open or shut. Shut, it counts as wall; raiders have to break it down.', kit_house: KIT_HOW, kit_bakery: KIT_HOW, kit_juice: KIT_HOW, kit_trader: KIT_HOW, kit_voodoo: KIT_HOW, kit_post: KIT_HOW, kit_wall: 'Select it, face along the line you want and tap the ground: seven blocks of wall rise across your view, two high.', kit_wall_stone: 'Same as the wood wall, in stone. Raiders need about three seconds a block instead of two.', kit_wall_iron: 'Same as the wood wall, in iron. Raiders need about ten seconds a block.', kit_bridge: 'Stand at the edge, face across the gap and tap the last block of ground: planks run out ahead until they meet ground, twelve blocks at most.', claw: 'Open the Kin, Put on. One weapon, one armour, one charm per Kin. Comes back to your bag if the Kin is fused.', bulb: 'Wear it (gear is always on). Under water your air lasts two minutes instead of twenty seconds.', glider: 'Hold Jump while falling and you glide. Jump off anything tall.', lavasuit: 'Lava no longer burns: you swim in it. The Core is open to you.', frostcloak: 'Snowfields and mountain tops no longer freeze you.', spacesuit: 'Air and warmth off-world. Now the Moon will not kill you.', torch: 'Hold it to light caves, or place it on a block. Holding it, select it in the Bag.', snare: 'Fight a Kin down, then raise the Kin-Link: lock on, then draw it in. Or sneak up behind an unaware Kin and press Link.', snare2: 'A stronger cartridge: it holds what a plain one cannot. Needed for the rarest Kin.', fusion: 'Place it anywhere and tap it to fuse Kin or craft, wherever you are.', planks: 'Building blocks. Forty of them around a table help found a village.', glass: 'Windows. See-through blocks.', ironwall: 'Wall blocks for a village you found: raiders take far longer to break through.', voidwall: 'The strongest wall blocks there are. They glow.', smoothie: 'Use it from the Bag: every Kin recovers half its health.', bread: 'Use it from the Bag: your own health back to full.' };
  function renderReveal(d) {
    const body = el['panel-body'];
    if (d.kind === 'kin') {
      const k = d.kin; const st = KIN.stats(k); const mv = KIN.moves(k);
      const best = {}; for (const key of KIN.STAT_KEYS) best[key] = Math.max(0, ...d.parents.map(p => KIN.stats(p)[key]));
      const parentMoves = new Set(); for (const p of d.parents) for (const m of KIN.moves(p)) parentMoves.add(m.name);
      const bestLv = Math.max(0, ...d.parents.map(p => p.level));
      setTitle(d.caught ? 'Caught!' : 'A new Kin is born');
      body.innerHTML = `<div class="reveal"><div class="reveal-hero">${portraitHtml(k, 170)}</div><h3>${KIN.name(k)}</h3>
        <div class="small">${d.caught ? d.caught : `Fused from ${d.n} Kin (${d.parents.map(p => KIN.name(p)).join(', ')}) · Lv ${KIN.lv(k)}${bestLv ? ' (best parent Lv ' + KIN.lv(bestLv) + ')' : ''} · generation g${k.sp.gen || 0}${(k.sp.rarity || 0) > 0 ? ' · ' + KIN.RARITY[k.sp.rarity].name : ''}`}</div>
        <div class="elemmix">${KIN.dominant(k.sp.elem, 3).map(e => `<span class="badge" style="background:${ELEM_COLOR[e]}">${e}</span>`).join('')}</div>
        ${d.caught ? '<h4>Stats</h4>' : '<h4>Against the strongest you put in</h4>'}
        ${KIN.STAT_KEYS.map(key => { const dv = d.caught ? 0 : st[key] - best[key]; return `<div class="stat"><span>${KIN.STAT_NAMES[key]}</span><div class="sbar"><div style="width:${Math.min(100, 100 * st[key] / Math.max(1, Math.max(st[key], best[key]) * 1.15))}%"></div></div><b>${st[key]} <span class="${dv >= 0 ? 'ok' : 'no'}">${dv >= 0 ? '+' : ''}${dv}</span></b></div>`; }).join('')}
        <h4>Moves</h4>${mv.map(m => moveCard(m, parentMoves.has(m.name) ? '' : ' <span class="tag">new</span>')).join('')}
        ${(k.sp.traits || []).length ? '<h4>Traits</h4>' + k.sp.traits.map(t => `<div class="trait"><b>${t}</b> ${KIN.TRAITS[t]}</div>`).join('') : ''}
        ${k.sp.climber ? '<div class="trait"><b>Climber</b> Ridden, it leaps two blocks at a time and never minds a fall.</div>' : ''}
        <div class="row"><button class="btn big" id="rv-ok">Keep going</button><button class="btn ghost" id="rv-detail">Full details</button></div></div>`;
      drawPortraits(body);
      q('rv-ok').addEventListener('click', () => d.caught ? closePanel() : openPanel('fusion', fusionState && fusionState.table ? { table: fusionState.table } : undefined));
      q('rv-detail').addEventListener('click', () => openPanel('detail', k));
      return;
    }
    if (d.kind === 'statue') {
      setTitle('The table made something');
      body.innerHTML = `<div class="reveal"><div class="reveal-hero"><div class="ico huge" style="background:${d.obj.col}"></div></div><h3>${d.obj.name}</h3><p class="note">${d.obj.desc}</p><p class="small">${d.kin ? KIN.name(d.kin) + ' went into it and is gone; the statue carries its look. ' : ''}It is in your Bag: select it and tap a block to set it down. Mine it to pick it up again, and the table can take it apart.</p><div class="row"><button class="btn big" id="rv-ok">Got it</button></div></div>`;
      q('rv-ok').addEventListener('click', () => { closePanel(); toast(`${d.obj.name} is in your bag. Tap a block to place it.`, 'good'); });
      return;
    }
    const it = ITEMS[d.item], atTbl = !!(d.fromCraft || d.distilled || (G.nearTable && G.nearTable() && !d.gift)); /* a gift from someone is not crafting: no 'back to the table' */
    setTitle(d.distilled ? 'Distilled' : it.gear ? 'New gear' : atTbl ? 'Crafted' : 'You got');
    body.innerHTML = `<div class="reveal"><div class="reveal-hero"><div class="ico huge" style="${Icons.style(d.item)}"></div></div><h3>${it.name}${d.n > 1 ? ' ×' + d.n : ''}</h3>
      ${d.mark ? `<div class="small">Marked by ${d.mark}: ${it.gear ? 'it works ' + Math.round((d.power - 1) * 100) + '% better' : 'you got ' + Math.round((d.power - 1) * 100) + '% more'}.</div>` : ''}
      <p class="note">${it.desc}</p>${(() => { const how = GEAR_HOW[d.item] || (it.kinGear ? GEAR_HOW.claw : it.rod ? GEAR_HOW.rod : d.item.startsWith('bait_') ? 'Carry it; the next cast uses one. Void bait beats glow bait beats berry bait when you hold several.' : d.item.startsWith('kit_') ? KIT_HOW : ''); return how ? `<h4>What it does</h4><p class="small">${how}</p>` : ''; })()}${it.gear ? '<p class="small">Gear stays with you even if the wild beats you.</p>' : ''}
      <div class="row">${atTbl ? `<button class="btn big" id="rv-ok">${d.fromCraft ? 'Back to crafting' : 'Back to the table'}</button><button class="btn ghost" id="rv-close">Close</button>` : '<button class="btn big" id="rv-close">Got it</button>'}</div></div>`;
    if (q('rv-ok')) q('rv-ok').addEventListener('click', () => d.fromCraft ? openPanel('craft') : openPanel('fusion', fusionState && fusionState.table ? { table: fusionState.table } : undefined));
    q('rv-close').addEventListener('click', closePanel);
  }
  // ---------- portals ----------
  function renderPortal(v) {
    setTitle(`Portal · ${v.name}`);
    const list = Village.portalList(v.id);
    const colOf = (d) => d.type === 'shore' ? '#5b7f95' : d.type === 'pad' ? '#c7fbff' : d.type === 'world' ? (d.world === 'earth' ? '#2f7fe0' : d.world === 'moon' ? '#b4b4bc' : '#d9b464') : d.type === 'sea' ? '#2f6fd6' : d.type === 'deep' ? '#1f3f8a' : d.style === 'alien' ? '#39ff14' : d.style === 'halo' ? '#e8d84a' : d.style === 'frontier' ? '#c98a4f' : '#5fae3f';
    const descOf = (d) => d.type === 'shore' ? 'Old Brannock\'s jetty' : d.type === 'pad' ? 'where the Starship set you down' : d.type === 'world' ? 'another world: you land at its pad, or at home' : d.style === 'atlantis' ? 'a city of the sea people' : d.type === 'sea' ? 'a village on stilts' : d.type === 'deep' ? 'a dome on the sea floor' : d.style === 'alien' ? 'an alien settlement' : d.style === 'frontier' ? 'a frontier town' : d.style === 'halo' ? 'a caravan town' : 'a village';
    el['panel-body'].innerHTML = `<p class="note">The arch hums. Every village under your protection has one, and they all know each other. Beat a world's legendary and the arches reach across the sky. Where to?</p>` + (list.length ? list.map((d, i) => `<div class="shop-row"><div class="ico big" style="background:${colOf(d)}"></div><div class="rinfo"><b>${d.name}</b><div class="small">${descOf(d)}</div></div><button class="btn" data-go="${i}">Go</button></div>`).join('') : '<p class="small">Nowhere yet. Free another village and its arch will answer this one.</p>') + `<div class="row"><button class="btn ghost" id="pt-close">Close</button></div>`;
    el['panel-body'].querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => G.portalTo(list[+b.dataset.go])));
    q('pt-close').addEventListener('click', closePanel);
  }
  // ---------- the village ledger ----------
  function plotHtml(v) {
    const pls = Village.plotsOf(v); if (!pls.length) return ''; const own = G.stats.plots || {}; const free = !G.stats.freeDeed; const price = Village.plotPrice(v);
    return `<h4>Building plots · ${pls.length}</h4><p class="small">Empty plots marked with lamps at the corners${v.type === 'sea' ? ': a pier on stilts at the edge of the village, for building in wood' : ''}. Own one and you can build anything on it, and dig it out again; the guards leave you alone there.${free ? ' <b>Your first deed is a gift.</b>' : ''}</p><div class="roosts">${pls.map(pl => { const mine = own[v.id + ':' + pl.i]; return `<button class="btn ${mine ? 'ghost' : ''}" data-plot="${pl.i}" ${mine ? 'disabled' : ''}>${mine ? 'Plot ' + (pl.i + 1) + ': yours' : 'Plot ' + (pl.i + 1) + ' · ' + (free ? 'free' : '◆ ' + price.toLocaleString())}</button>`; }).join('')}</div>`;
  }
  function renderVillage(v) {
    if (!v) { closePanel(); return; }
    const L = Village.ledger(v); const st = L.st;
    setTitle(`${v.name} · level ${L.lvl}`);
    const prog = L.next ? `<div class="qbar"><div style="width:${Math.round(100 * U.clamp(st.earned / L.next, 0, 1))}%"></div></div><div class="small">◆ ${st.earned} earned of ${L.next} for level ${L.lvl + 1}</div>` : '<div class="small">Top level.</div>';
    const defence = L.def >= L.raid ? `<span class="ok">Holds against raids</span>` : `<span class="no">Would fall to a raid (${Math.round(L.def)} of ${Math.round(L.raid)} needed)</span>`;
    const tyr = Village.levelOf(st) && (L.guards.reduce((a, g) => a + g.power, 0) >= L.need) ? `<span class="ok">Guards can turn the tyrant away</span>` : `<span class="no">The tyrant (Lv ${KIN.lv(L.tyrant)}) would retake it: guards worth ${Math.round(L.need)} needed, you have ${Math.round(L.guards.reduce((a, g) => a + g.power, 0))}</span>`;
    const guardRows = L.guards.map(g => `<div class="shop-row"><div class="rinfo"><b>${KIN.name(g.k)}</b> <span class="small">Lv ${KIN.lv(g.k)} · strength ${g.power.toFixed(1)}${g.k.hp <= 0 ? ' · <span class="no">fainted</span>' : ''}</span></div><button class="btn ghost" data-recall="${g.i}">Recall</button></div>`).join('');
    let wall = '';
    if (L.wall.founded) wall = `<p class="small">Wall: ${L.wall.name}, built by you (+${L.wall.bonus.toFixed(0)} defence). Stone, Iron Wall or Voidsteel Wall blocks around the edge raise it.</p>`;
    else if (v.type !== 'land') wall = `<p class="small">${L.wall.name} keeps most raiders out (+${L.wall.bonus.toFixed(0)} defence).</p>`;
    else if (L.dome) wall = `<p class="small">Wall: ${L.wall.name}, under a <b>Moon Dome</b>. Nothing gets in: no raid, no tyrant.</p>`;
    else wall = (L.st.income != null && v.R ? `<p class="small">Repair bills: ${(() => { const pr = Math.min(4, (L.st.wall || 0) + Math.min(2, (L.st.guards || []).length)); return pr >= 4 ? '<span class="ok">none, the walls and guards see to it</span>' : `about ${Math.round((1 - pr / 4) * 100)}% of the old cost. Each wall upgrade and each guard (up to two) takes a quarter off; iron walls and two guards and there are none.`; })()}</p>` : '') + `<p class="small">Wall: ${L.wall.name} (+${L.wall.bonus.toFixed(0)} defence)${L.wall.holes ? `, <span class="no">${L.wall.holes} holes</span>` : ''}.${L.canDome ? ` A Moon Dome kit (crafted from the Moon's selenite and tycho) makes it impenetrable.` : ''}</p>${L.canDome && L.hasDomeKit ? `<div class="row"><button class="btn" data-act="dome">Raise the Moon Dome</button></div>` : ''}<div class="row">${L.wall.holes ? `<button class="btn" data-act="repair">Repair · ◆ ${L.wall.repair}</button>` : ''}${L.wall.next ? `<button class="btn" data-act="wall" ${L.lvl >= L.wall.next.level && L.canPay(L.wall.next.cost) ? '' : 'disabled'}>${L.wall.next.name} wall · ${L.costText(L.wall.next.cost)}${L.lvl < L.wall.next.level ? ' · level ' + L.wall.next.level : ''}</button>` : ''}</div>`;
    let build = '';
    if (L.canExpand) build = `<h4>Grow</h4><p class="small">Push the walls out to make room for more shops. Levels the ground out to the new wall.</p><button class="btn" data-act="expand" ${L.lvl >= L.EXPAND.level && L.canPay(L.EXPAND.cost) ? '' : 'disabled'}>Expand · ${L.costText(L.EXPAND.cost)}${L.lvl < L.EXPAND.level ? ' · level ' + L.EXPAND.level : ''}</button>`;
    else if (L.canBuild) build = `<h4>Build · ${L.slotsLeft} sites left</h4><p class="small">Every shop adds ◆ 5 a day. A second bakery is still a bakery.</p>` + Object.keys(L.SHOP_BUILD).map(k => { const d = L.SHOP_BUILD[k]; const ok = L.slotsLeft > 0 && (!d.level || L.lvl >= d.level) && L.canPay(d.cost); return `<button class="btn ghost" data-build="${k}" ${ok ? '' : 'disabled'}>${d.name} · ${L.costText(d.cost)}${d.level && L.lvl < d.level ? ' · level ' + d.level : ''}</button>`; }).join(' ');
    else if (v.founded) build = `<h4>Grow</h4><p class="small">Build more and hang signs: Ember Ore (bakery), Berry bush (juice bar), Copper (trader), Void Crystal (healer), Iron Ore (trading post). Up to three of each; every sign adds ◆ 5 a day.</p>`;
    el['panel-body'].innerHTML = `<p class="note">${L.income ? `Under your protection. Pays ◆ ${L.income} at every dawn (${L.amen} shops); collect from the headman.` : 'Free, and it thanked you once. Look in at least every 12 days, or the tyrants walk back in.'} ${L.hasPost ? 'The trading post restocks every two days.' : ''}</p>${prog}
      <h4>Last night</h4><p class="small">${L.report ? L.report.text : 'Nothing to report yet.'}${L.daysLeft != null ? ` Safe for ${L.daysLeft} more day${L.daysLeft === 1 ? '' : 's'} without a visit from you.` : ''}</p>
      <h4>Defence</h4><p class="small">${defence}<br>${tyr}</p>${wall}
      <h4>Guards · ${L.guards.length}/${L.cap}</h4><p class="small">Your own Kin, left here. They fight raiders at night and the tyrant when he returns, and they level up doing it. A guard that falls needs a Revive Tonic or the hut.</p>${guardRows || '<p class="small">Nobody on the walls.</p>'}
      <div class="row">${L.guards.length < L.cap ? '<button class="btn" id="v-station">Station a Kin</button>' : ''}<button class="btn ghost" id="v-close">Close</button></div>${build}${plotHtml(v)}`;
    el['panel-body'].querySelectorAll('[data-plot]').forEach(b => b.addEventListener('click', () => { if (Village.buyPlot(v, +b.dataset.plot)) renderVillage(v); }));
    el['panel-body'].querySelectorAll('[data-recall]').forEach(b => b.addEventListener('click', () => { if (G.recallGuard(+b.dataset.recall)) renderVillage(v); }));
    el['panel-body'].querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => { if (G.villageAction(v, b.dataset.act)) renderVillage(v); }));
    el['panel-body'].querySelectorAll('[data-build]').forEach(b => b.addEventListener('click', () => { if (G.villageAction(v, 'build', b.dataset.build)) renderVillage(v); }));
    const vs = q('v-station'); if (vs) vs.addEventListener('click', () => { toast('Pick a Kin, then Station as guard.'); openPanel('kin'); });
    q('v-close').addEventListener('click', closePanel);
  }
  function renderShop(shop) {
    if (shop.stock) shop.stock = shop.stock.filter(e => !(e.item && Campaign.locked(e.item))); // quest gear never sits on a shelf before someone has given it to you
    setTitle(`${shop.title} · ${shop.keeper}`);
    const barterRow = (e, i) => { const need = Object.keys(e.barter).map(k => `<span class="${G.player.has(k, e.barter[k]) ? 'ok' : 'no'}">${e.barter[k]} ${ITEMS[k].name} (${G.player.count(k)})</span>`).join(''); return `<div class="shop-row"><div class="ico big" style="${Icons.style(e.item)}"></div><div class="rinfo"><b>${ITEMS[e.item].name}${e.n > 1 ? ' ×' + e.n : ''}</b><div class="small">${ITEMS[e.item].desc}</div><div class="needs">${need}</div></div><button class="btn" data-buy="${i}" ${Object.keys(e.barter).every(k => G.player.has(k, e.barter[k])) ? '' : 'disabled'}>Trade</button></div>`; };
    el['panel-body'].innerHTML = `<p class="note">${shop.greet}</p><p class="small">You have ◆ ${G.shards}.</p>` + (shop.stock.length ? '' : '<p class="small">Sold out until the next delivery.</p>') + shop.stock.map((e, i) => e.barter ? barterRow(e, i) : e.service ? `<div class="shop-row"><div class="ico big" style="${e.icon ? Icons.style(e.icon) : 'background:#a65cff'}"></div><div class="rinfo"><b>${e.name}</b><div class="small">${e.sub != null ? e.sub : `${G.kin.filter(k => k.hp <= 0).length} fainted, ${G.kin.filter(k => k.hp > 0 && k.hp < KIN.stats(k).hp).length} hurt.`}</div></div>${e.locked ? '' : `<span class="price">◆ ${e.price}</span>`}<button class="btn" data-buy="${i}" ${(e.locked || G.shards < e.price) ? 'disabled' : ''}>${e.btn || 'Pay'}</button></div>` : `<div class="shop-row"><div class="ico big" style="${Icons.style(e.item)}"></div><div class="rinfo"><b>${ITEMS[e.item].name}${e.n > 1 ? ' ×' + e.n : ''}</b><div class="small">${e.find ? '<i>A find, ' + e.find + '.</i> ' : ''}${ITEMS[e.item].desc}</div></div><span class="price">◆ ${e.price}</span><button class="btn" data-buy="${i}" ${G.shards < e.price ? 'disabled' : ''}>Buy</button></div>`).join('');
    if (shop.sell) {
      const p = G.player; const goods = [...p.inv.keys()].map(k => [k, Village.sellValue(k)]).filter(([k, v]) => v > 0).sort((a, b) => b[1] * p.count(b[0]) - a[1] * p.count(a[0]));
      el['panel-body'].innerHTML += `<h4>Sell</h4><p class="small">${goods.length ? 'What you carry, and what it fetches apiece.' : 'Nothing in your bag I would pay for.'}</p>` + goods.map(([k, v]) => `<div class="shop-row"><div class="ico big" style="${Icons.style(k)}"></div><div class="rinfo"><b>${ITEMS[k].name} ×${p.count(k)}</b><div class="small">◆ ${v} each</div></div><button class="btn ghost" data-sell1="${k}">Sell 1</button><button class="btn" data-sellall="${k}">All · ◆ ${v * p.count(k)}</button></div>`).join('');
      el['panel-body'].querySelectorAll('[data-sell1]').forEach(b => b.addEventListener('click', () => { const got = Village.sell(b.dataset.sell1, 1); if (got) { sfx('caught'); toast(`Sold for ◆ ${got}.`, 'good'); renderShop(shop); renderHotbar(); } }));
      el['panel-body'].querySelectorAll('[data-sellall]').forEach(b => b.addEventListener('click', () => { const got = Village.sell(b.dataset.sellall, 999); if (got) { sfx('caught'); toast(`Sold the lot for ◆ ${got}.`, 'good'); renderShop(shop); renderHotbar(); } }));
    }
    el['panel-body'].querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => { const e = shop.stock[+b.dataset.buy]; if (Village.buy(shop, e)) { const nm = e.item && ITEMS[e.item] ? ITEMS[e.item].name : (e.name || 'it'); if (!e.service) { toast(`${e.barter ? 'Traded for' : 'Bought'} ${nm}. You have ${G.player.count(e.item)}.`, 'good'); sfx('caught'); }
      if (panelOpen === 'shop') renderShop(shop); renderHotbar();
      /* right where you tapped: the row flashes and a "+1" floats up, so you can see it went through even with the toast behind the panel */
      const row = el['panel-body'].querySelector(`[data-buy="${b.dataset.buy}"]`); if (row && !e.service) { row.classList.add('bought'); const f = document.createElement('span'); f.className = 'buy-float'; f.textContent = `+${e.n || 1} ${nm}`; row.appendChild(f); setTimeout(() => { f.remove(); row.classList.remove('bought'); }, 1100); } } }));
  }
  // ---------- fusion table (4x4 grid: Kin and items in any mix) ----------
  function foundingHtml(fs) {
    const info = fs.table ? Village.foundingInfo(fs.table) : null;
    if (!info) return '';
    if (info.own) return `<p class="note">The table of ${info.own.name}, your village. Hang more signs over doorways and people will come.</p>`;
    const tick = (ok) => ok ? '✓' : '✗';
    if (info.ok) return `<div class="found"><b>This could be a village.</b><div class="small">Forty planks or logs, a bakery sign, a juice sign and a wall: all here. Name it and people will come.</div><div class="row"><input id="found-name" maxlength="18" placeholder="Village name"><button class="btn" id="found-go">Found it</button></div></div>`;
    return `<div class="found small"><b>Village site</b> · wood ${info.wood}/40 ${tick(info.wood >= 40)} · bakery sign (Ember Ore over a doorway) ${tick(info.amen.bakery)} · juice sign (Berry bush over a doorway) ${tick(info.amen.juice)} · wall ${info.wall}/36 blocks around the edge ${tick(info.wall >= 36)}. Void Crystal adds a healer, Copper a trader, Iron Ore a trading post.</div>`;
  }
  function renderFusion(data) {
    setTitle('Fusion Table');
    if (!fusionState) fusionState = { slots: new Array(16).fill(null), picking: null, preview: null };
    if (data && data.table) { fusionState.table = data.table; lastTable = data; }
    const fs = fusionState; const p = G.player;
    const body = el['panel-body'];
    const kinsIn = fs.slots.filter(s => s && s.kin).map(s => s.kin);
    const itemsIn = fs.slots.filter(s => s && s.item).map(s => s.item);
    const usedItem = (k) => itemsIn.filter(x => x === k).length;
    if (fs.picking != null) {
      const elemItems = Object.keys(ITEMS).filter(k => ITEMS[k].elem && p.count(k) - usedItem(k) > 0);
      const craftItems = Object.keys(ITEMS).filter(k => !ITEMS[k].elem && !ITEMS[k].gear && !ITEMS[k].snare && (!ITEMS[k].crafted || k.startsWith('stone_')) && p.count(k) - usedItem(k) > 0);
      body.innerHTML = `<p class="note">Fill slot ${fs.picking + 1}.</p>` +
        `<div class="ingr">${[...elemItems, ...craftItems].map(k => `<span class="chip" data-add="${k}" style="${Icons.style(k)}">${ITEMS[k].name} ×${p.count(k) - usedItem(k)}${ITEMS[k].elem ? ' → ' + ITEMS[k].elem : ''}</span>`).join('') || '<span class="small">No items in your bag.</span>'}</div>` +
        `<h4>Kin</h4>` + G.kin.filter(k => !kinsIn.includes(k)).map(k => kinCard(k)).join('') + `<button class="btn ghost" id="f-cancel">Cancel</button>`;
      drawPortraits(body);
      body.querySelectorAll('.kcard').forEach(c => c.addEventListener('click', () => { fs.slots[fs.picking] = { kin: G.kin.find(k => k.id == c.dataset.kid) }; fs.picking = null; updatePreview(); renderFusion(); }));
      body.querySelectorAll('[data-add]').forEach(c => c.addEventListener('click', () => { fs.slots[fs.picking] = { item: c.dataset.add }; fs.picking = null; updatePreview(); renderFusion(); }));
      q('f-cancel').addEventListener('click', () => { fs.picking = null; renderFusion(); });
      return;
    }
    const cell = (s, i) => {
      if (!s) return `<div class="fcell empty" data-i="${i}">+</div>`;
      if (s.kin) return `<div class="fcell" data-i="${i}">${portraitHtml(s.kin, 56)}<span class="flv">L${KIN.lv(s.kin)}</span></div>`;
      return `<div class="fcell item" data-i="${i}"><div class="ico big" style="${Icons.style(s.item)}"></div><span class="flv">${ITEMS[s.item].name}</span></div>`;
    };
    const pv = fs.preview;
    let resultHtml = '';
    if (pv) {
      if (pv.kind === 'fusion' && pv.evolve) resultHtml = `<h4>It grows up: ${KIN.name(pv.kin)}</h4>${kinCard(pv.kin)}<div class="stats">${statBars(pv.kin)}</div><p class="small">${pv.essNote}</p><p class="small">The ${pv.stone} Stone is used up.</p>`;
      else if (pv.kind === 'fusion') resultHtml = `<h4>Result: ${pv.kin.sp.names[0]}, Kindex #${pv.kin.sp.dex}</h4>${kinCard(pv.kin)}${pv.kin.fusedBond ? `<p class="small fuse-bond">♥ The bond goes in with them: average ${pv.kin.fusedBond.avg}%. It comes out at ${Math.round(pv.kin.bond * 100)}% bond${pv.kin.fusedBond.lv ? `, +${pv.kin.fusedBond.lv} level${pv.kin.fusedBond.lv > 1 ? 's' : ''}` : ''}${pv.kin.fusedBond.pct ? ` and +${pv.kin.fusedBond.pct}% on every stat` : ''}.</p>` : ''}<div class="stats">${statBars(pv.kin)}</div>${(pv.kin.sp.traits || []).map(t => `<div class="trait"><b>${t}</b> ${KIN.TRAITS[t]}</div>`).join('')}<p class="small">${pv.n < 6 ? 'Six or more Kin in one fusion grant a trait; twelve grant two. ' : ''}${pv.essNote || ''}</p>`;
      else if (pv.kind === 'statue') resultHtml = `<h4>Result: object</h4><div class="recipe can"><div class="ico big" style="background:${pv.obj.col}"></div><div class="rinfo"><b>${pv.obj.name}</b><div class="small">${pv.obj.desc} Place it anywhere. ${KIN.name(pv.kin)} is consumed.</div></div></div>`;
      else if (pv.kind === 'craft') resultHtml = `<h4>Result: craft</h4><div class="recipe can"><div class="ico big" style="${Icons.style(pv.out)}"></div><div class="rinfo"><b>${ITEMS[pv.out].name}${pv.n > 1 ? ' ×' + pv.n : ''}${pv.mark ? ' · marked by ' + pv.mark : ''}</b><div class="small">${ITEMS[pv.out].desc}${pv.mark ? ` The Kin ${pv.kins.length > 1 ? 'are' : 'is'} consumed: ${ITEMS[pv.out].gear ? 'the gear works ' + Math.round((pv.power - 1) * 100) + '% better' : 'you get ' + Math.round((pv.power - 1) * 100) + '% more'}.` : ''}</div></div></div>${pv.leftover ? `<p class="small">Unused: ${pv.leftover}</p>` : ''}<p class="small">Anything the table makes cannot go back in. Only raw materials, essences and Kin.</p>`;
      else if (pv.kind === 'distill') resultHtml = `<h4>Result: distillation</h4><div class="recipe can"><div class="ico big" style="${Icons.style(pv.out)}"></div><div class="rinfo"><b>${ITEMS[pv.out].name}</b><div class="small">No recipe matches, so the table distils the strongest element out of the mix.</div></div></div>`;
      else resultHtml = `<p class="small">${pv.msg}</p>`;
    }
    const recHtml = (() => { const body = G.worldId; const all = KIN.recipes(body); const known = ((G.stats.recipes || {})[body] || []); const have = (sp) => G.kin.some(k => k.sp.seed === sp.seed); const fk = (rc) => rc.alt && ((G.stats.forks || {})[rc.body + ':' + rc.i]); const ok = (rc) => rc.parts.every(have) && (G.player.has('stone_' + rc.stone) || (rc.alt && G.player.has('stone_' + rc.alt.stone)));
      const stoneTxt = (rc) => { const st = (e) => `${e} Stone${G.player.has('stone_' + e) ? ' ✓' : ''}${e === 'Void' ? ' <span class="darktag">Dark Table</span>' : ''}`; if (!rc.alt) return ' + ' + st(rc.stone); const c = fk(rc); if (c) return ' + ' + st(c === 'alt' ? rc.alt.stone : rc.stone) + ' <i class="small">(your path: ' + (c === 'alt' ? 'Dark' : 'Light') + ')</i>'; return `<div class="fork">⑂ ordinary table + ${st(rc.stone)} → <b>${rc.out.names[0]}</b> (Light) &nbsp;or&nbsp; Dark Table + ${st(rc.alt.stone)} → <b>${rc.alt.out.names[0]}</b> (Dark)<br><span class="small">A fork: the first table you fuse them on decides it, for good.</span></div>`; };
      const outName = (rc) => { const c = fk(rc); return c === 'alt' ? rc.alt.out.names[0] + ' <span class="small">#' + rc.alt.out.dex + '</span>' : rc.out.names[0] + ' <span class="small">#' + rc.out.dex + '</span>' + (rc.alt && !c ? ' <span class="small">or ' + rc.alt.out.names[0] + '</span>' : ''); };
      return `<h4>Fusion recipes on ${G.world.preset.name} (${known.length} of ${all.length} known)</h4>` + all.filter(rc => known.includes(rc.i)).map(rc => `<div class="recipe ${ok(rc) ? 'can' : ''}"><div class="rinfo"><b>${outName(rc)}</b><div class="needs">${rc.parts.map(sp => `${sp.names[0]}${have(sp) ? ' ✓' : ''} <span style="opacity:.6">(${sp.home ? (sp.home.layer === 'Surface' ? sp.home.biome : sp.home.layer) : 'fusion #' + sp.dex})</span>`).join(' + ')}${stoneTxt(rc)}</div></div></div>`).join('') + (known.length < all.length ? '<p class="note">Quest people teach the rest, one at a time, when you finish their jobs.</p>' : ''); })();
    body.innerHTML = tableTabs('fusion') + foundingHtml(fs) + `<p class="note">Tap a slot to fill it. A fusion is a recipe: the Kin it names (two, or three or four for the great ones) and the right element stone (stones are crafted from 3 essences and an iron). Items alone craft gear, and essences with berries make tonics.</p>
      <div class="fgrid">${fs.slots.map(cell).join('')}</div>
      ${resultHtml}
      <div class="row"><button class="btn big" id="f-go" ${pv && pv.kind !== 'none' ? '' : 'disabled'}>${pv && pv.kind === 'craft' ? 'Craft' : pv && pv.kind === 'statue' ? 'Make' : pv && pv.kind === 'distill' ? 'Distil' : 'Fuse'}</button><button class="btn ghost" id="f-clear">Clear</button></div>
      ${recHtml}${(() => { const e = typeof Quests !== 'undefined' && Quests.stoneNeeded ? Quests.stoneNeeded() : null; return e ? `<p class="small stonehint">${Quests.stoneHow(e)}</p>` : ''; })()}
      <h4>Dismantle</h4>
      <p class="note">Take apart anything the table made and get the raw materials back. A Kin that went into it comes back as Shards (◆ ${G.shards}).</p>
      ${(() => { const list = G.dismantleList(); return list.length ? list.map((d, i) => `<div class="recipe"><div class="ico big" style="${d.obj ? Icons.swatch(d.col) : Icons.style(d.key)}"></div><div class="rinfo"><b>${d.name}${d.n > 1 ? ' ×' + d.n : ''}${d.mark ? ' · marked by ' + d.mark : ''}</b><div class="needs">${Object.keys(d.gives).map(k => `<span class="ok">+${d.gives[k]} ${ITEMS[k].name}</span>`).join('')}${d.shards ? `<span class="ok">+${d.shards} ◆</span>` : ''}</div></div><button class="btn ghost" data-dis="${i}">Dismantle</button></div>`).join('') : '<p class="small">Nothing to dismantle. Placed statues must be picked up first (mine them).</p>'; })()}`;
    drawPortraits(body);
    const fg = document.getElementById('found-go'); if (fg) fg.addEventListener('click', () => { const nm = document.getElementById('found-name').value; const v = G.foundVillage(fs.table, nm); if (v) { closePanel(); } });
    wireTabs();
    body.querySelectorAll('.fcell').forEach(c => c.addEventListener('click', () => { const i = +c.dataset.i; if (fs.slots[i]) { fs.slots[i] = null; updatePreview(); renderFusion(); } else { fs.picking = i; renderFusion(); } }));
    q('f-clear').addEventListener('click', () => { fs.slots.fill(null); updatePreview(); renderFusion(); });
    body.querySelectorAll('[data-dis]').forEach(b => b.addEventListener('click', () => { const d = G.dismantleList()[+b.dataset.dis]; if (d && G.dismantle(d)) { sfx('break'); toast(`${d.name} taken apart${d.shards ? ': +' + d.shards + ' Shards' : ''}.`, 'good'); fs.slots.fill(null); updatePreview(); renderFusion(); } }));
    q('f-go').addEventListener('click', () => {
      if (!fs.preview || fs.preview.kind === 'none') return;
      const parents = fs.slots.filter(sl => sl && sl.kin).map(sl => sl.kin); const table = fs.table;
      const res = G.fuseGrid(fs.slots);
      const keep = fs.slots.map(sl => (sl && sl.item && sl.item.startsWith('ess_') && (res.kind === 'fusion' || res.kind === 'statue')) ? sl : null);
      fusionState = keep.some(x => x) ? { slots: keep, picking: null, preview: null, table } : null;
      if (!G.stats.revealed) G.stats.revealed = {};
      if (res.kind === 'fusion') { sfx('fuse'); openPanel('reveal', { kind: 'kin', kin: res.kin, parents, n: parents.length }); }
      else if (res.kind === 'statue') { sfx('fuse'); G.player.sel = G.player.hotbar().indexOf('obj:' + res.obj.id); renderHotbar(); const seen = G.stats.revealed.statue = (G.stats.revealed.statue || 0) + 1; if (seen <= 2) openPanel('reveal', { kind: 'statue', obj: res.obj, kin: parents[0] }); else { closePanel(); toast(`${res.obj.name} is in your bag. Tap a block to place it.`, 'good'); } }
      else { sfx('place'); const seen = G.stats.revealed[res.out] = (G.stats.revealed[res.out] || 0) + 1; if (seen <= 2) openPanel('reveal', { kind: 'item', item: res.out, n: res.n, mark: res.mark, power: res.power, distilled: res.kind === 'distill' }); else { toast(`Made ${ITEMS[res.out].name}${res.n > 1 ? ' ×' + res.n : ''}${res.mark ? ', marked by ' + res.mark : ''}.`, 'good'); openPanel('fusion', { table }); } }
    });
  }
  function updatePreview() {
    const fs = fusionState;
    fs.preview = G.previewGrid(fs.slots);
    if (fs.preview && fs.preview.kin) fs.preview.kin.id = fs.preview.kin.id || Math.floor(Math.random() * 1e9);
  }
  // ---------- start screen ----------
  // the start screen: every saved game in a list, the newest first; a new world gets a slot of its own
  function showStart(games, onContinue, onNew) {
    el.start.classList.remove('hidden');
    el['starter-pick'].classList.add('hidden');
    el.how.innerHTML = Controls.isTouch ? 'Phone controls: left thumb walks, right thumb looks. Hold to mine, tap to place.' : 'Keyboard: WASD, mouse, hold click to mine, right click to place. Esc frees the mouse.';
    const WORLD_NAME = { earth: '', moon: 'on the Moon', halo: 'on Halo' };
    const drawList = () => {
      games = Saves.list();
      el['start-buttons'].innerHTML = (games.length ? `<div class="games">${games.map(g => `<div class="game-row"><div class="rinfo"><b>${g.name}</b><div class="small">Lv ${g.level || 1} · ${g.kin || 0} Kin · ◆ ${g.shards || 0} · ${g.villages || 0} village${g.villages === 1 ? '' : 's'}${g.place ? ' · ' + g.place : ''}${WORLD_NAME[g.worldId] ? ' · ' + WORLD_NAME[g.worldId] : ''} · ${Saves.when(g.t)}</div></div><button class="btn" data-cont="${g.id}">Play</button><button class="btn ghost" data-del="${g.id}" title="Delete">✕</button></div>`).join('')}</div>` : '') + `<button class="btn ${games.length ? 'ghost' : 'big'}" id="s-new">New world</button>`;
      el['start-buttons'].querySelectorAll('[data-cont]').forEach(b => b.addEventListener('click', () => onContinue(b.dataset.cont)));
      el['start-buttons'].querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { if (b.dataset.sure) { Saves.remove(b.dataset.del); drawList(); } else { b.textContent = 'Delete?'; b.dataset.sure = '1'; setTimeout(() => { if (b.isConnected) { b.textContent = '✕'; delete b.dataset.sure; } }, 3000); } }));
      q('s-new').addEventListener('click', startNew);
    };
    const startNew = () => {
      el['start-buttons'].innerHTML = `<div class="row"><label class="small">Name <input id="s-name" placeholder="Game ${games.length + 1}" maxlength="24"></label><label class="small">World <input id="s-seed" placeholder="Stratakin" maxlength="24"></label><label class="small">Body <select id="s-build"><option value="man">Broad</option><option value="woman">Slender, long hair</option><option value="stout">Stout</option><option value="slim">Slim</option></select></label><button class="btn ghost" id="s-dice" title="A different world">🎲</button></div><p class="note small" id="s-seednote">Leave it as Stratakin and you get the same world as everyone else: same villages, same people, same quests in the same places. Type any word (or roll 🎲) for a world of your own.</p><button class="btn ghost" id="s-back">Back</button>`;
      el['starter-pick'].classList.remove('hidden');
      const seedOf = () => { const v = q('s-seed').value.trim(); return U.strHash(v || 'Stratakin'); }; // one shared world by default: everything sits in the same place for every player
      let seed = seedOf();
      const draw = () => {
        const sts = KIN.starters(seed);
        el.starters.innerHTML = `<button class="starter story" data-story="1" style="flex-basis:100%;padding:14px 10px"><b>Begin</b><small>You wake on the bank of a brook with no name. Somebody has a fire going.</small></button><div class="small" style="flex-basis:100%;opacity:.7;margin:6px 0 2px">Or skip the opening and take one now:</div>` + (sts[0] === sts[1]
          /* one kind of Kin, so one card. Tap it and a second part opens underneath: its temper, which is the only thing there is to choose. What it grows into is settled later, by the first stone it is given */
          ? `<button class="starter" data-one="1" style="flex-basis:100%"><canvas width="96" height="96"></canvas><b>${sts[0].names[0]}</b><small>The Kin by the brook. Tap to choose its temper.</small></button><div data-tempers="1" style="display:none;flex-basis:100%;flex-wrap:wrap;gap:8px;justify-content:center"><div class="small" style="flex-basis:100%;opacity:.8;margin:2px 0">What is it like?</div>` + [['Cross', 'Backs off if you march at it. Stand and wait and it comes to you.', '#e0876a'], ['Shy', 'Bolts if you walk up tall. Go slow and low.', '#8fb4e0'], ['Bright', 'Cannot wait. Comes bounding over before you have said a word.', '#8fd69a']].map((t, i) => `<button class="starter" data-i="${i}" style="flex:1 1 30%;padding:12px 8px"><span class="badge" style="background:${t[2]}">${t[0]}</span><small>${t[1]}</small></button>`).join('') + `<div class="small" style="flex-basis:100%;opacity:.7;margin:4px 0 0">Later, the first stone you give it decides what it grows into: Flame, Tide or Bloom.</div></div>`
          : sts.map((sp, i) => `<button class="starter" data-i="${i}"><canvas width="96" height="96"></canvas><b>${sp.names[0]}</b><span class="badge" style="background:${ELEM_COLOR[KIN.dominant(sp.elem, 1)[0]]}">${KIN.dominant(sp.elem, 1)[0]}</span><small>${sp.shape}</small></button>`).join(''));
        el.starters.querySelector('[data-story]').insertAdjacentHTML('afterend', `<div class="small" style="flex-basis:100%;opacity:.7;margin:8px 0 2px">Or jump ahead to test (you get the kit and a full party):</div><button class="starter jump" data-jump="nest" style="flex:1 1 100%;padding:12px 8px"><b>Start at Old Wren's peak</b><small>The glider quest is next. Four Kin about level 16, tools, sword and shield, Frost Cloak.</small></button><button class="starter jump" data-jump="moon" style="flex:1 1 45%;padding:12px 8px"><b>Start on the Moon</b><small>The Starwell, Professor Finch, six Kin at level 32.</small></button><button class="starter jump" data-jump="halo" style="flex:1 1 45%;padding:12px 8px"><b>Start on Halo</b><small>Outside the Pit, six Kin at level 42.</small></button><button class="starter jump" data-jump="lost" style="flex:1 1 100%;padding:12px 8px"><b>Start at the Lost World</b><small>The tunnel mouth on Earth, after Halo, six Kin at level 42.</small></button>`);
        el.starters.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => { const sb = q('s-build'); window.__pickBuild = sb ? sb.value : 'man'; window.__jump = b.dataset.jump; onNew(seed, 0, q('s-name').value || (b.dataset.jump === 'moon' ? 'Moon test' : b.dataset.jump === 'lost' ? 'Lost World test' : b.dataset.jump === 'nest' ? 'Glider test' : 'Halo test')); }));
        el.starters.querySelector('[data-story]').addEventListener('click', () => { const sb = q('s-build'); window.__pickBuild = sb ? sb.value : 'man'; onNew(seed, -1, q('s-name').value); });
        { const one = el.starters.querySelector('[data-one]'), tp = el.starters.querySelector('[data-tempers]'); if (one) { KIN.portrait(one.querySelector('canvas'), sts[0], 1, 96); one.addEventListener('click', () => { tp.style.display = 'flex'; tp.scrollIntoView({ block: 'nearest' }); }); }
          el.starters.querySelectorAll('.starter[data-i]').forEach((b) => { const i = +b.dataset.i, cv = b.querySelector('canvas'); if (cv) KIN.portrait(cv, sts[i], 1, 96); b.addEventListener('click', () => { const sb = q('s-build'); window.__pickBuild = sb ? sb.value : 'man'; onNew(seed, i, q('s-name').value); }); }); }
      };
      draw();
      q('s-seed').addEventListener('input', () => { seed = seedOf(); draw(); });
      q('s-dice').addEventListener('click', () => { const W = ['amber', 'birch', 'cinder', 'drift', 'ember', 'fjord', 'gale', 'hollow', 'iris', 'juniper', 'kestrel', 'loch', 'moss', 'north', 'onyx', 'pike', 'quartz', 'rook', 'sable', 'thistle']; q('s-seed').value = W[Math.floor(Math.random() * W.length)] + Math.floor(Math.random() * 900 + 100); seed = seedOf(); draw(); });
      q('s-back').addEventListener('click', () => { el['starter-pick'].classList.add('hidden'); drawList(); });
    };
    drawList();
    let wantNew = false; try { wantNew = sessionStorage.getItem('stratakin-start') === 'new'; sessionStorage.removeItem('stratakin-start'); } catch (e) {}
    if (wantNew) startNew();
  }
  function showTutorial() {
    const t = document.getElementById('tutorial');
    t.innerHTML = Controls.isTouch
      ? `<b>How to move</b><div class="tut-row"><span class="k">◎</span> Left stick: walk</div><div class="tut-row"><span class="k">↔</span> Drag the screen: look around</div><div class="tut-row"><span class="k">▲</span> Jump (also swims up)</div><div class="tut-row"><span class="k">●</span> Hold a finger on a block: mine it</div><div class="tut-row"><span class="k">·</span> Tap: place the selected item, or use a table</div><div class="tut-row"><span class="k">‹›</span> Swipe the bag pill to change what you hold</div><div class="tut-row"><span class="k">⌁</span> Wild Kin have a ring. Your lead Kin fights beside you; sneak behind them to ambush.</div><div class="tut-row"><span class="k">▼</span> Hold to go down (ship, wings, ladders). Tap to sneak, tap again to stand.</div><button class="btn" id="tut-ok">Got it</button>`
      : `<b>How to move</b><div class="tut-row"><span class="k">WASD</span> walk · <span class="k">mouse</span> look · <span class="k">Space</span> jump · <span class="k">Shift</span> sneak</div><div class="tut-row"><span class="k">hold click</span> mine · <span class="k">right click</span> place or use</div><div class="tut-row"><span class="k">E</span> craft · <span class="k">Q</span> Kin · <span class="k">J</span> quests · <span class="k">Esc</span> free the mouse</div><div class="tut-row">Wild Kin have a ring. Sneak behind them to ambush.</div><button class="btn" id="tut-ok">Got it</button>`;
    t.classList.remove('hidden');
    const close = () => t.classList.add('hidden');
    q('tut-ok').addEventListener('click', close);
    setTimeout(close, 25000);
  }
  let btnState = { snare: false, ride: false, riding: false, ship: false, flying: false, deploy: false };
  function setButtons(st) {
    const b1 = document.getElementById('btn-snare'), b2 = document.getElementById('btn-ride');
    if (st.deployLabel !== undefined && st.deployLabel !== btnState.deployLabel) { const bd = document.getElementById('btn-deploy'); bd.textContent = st.deployLabel; bd.classList.toggle('spent', /^No Kin/.test(st.deployLabel)); btnState.deployLabel = st.deployLabel; }
    if (st.deploy !== undefined && st.deploy !== btnState.deploy) { const bd = document.getElementById('btn-deploy'); bd.classList.toggle('hidden', !st.deploy); btnState.deploy = st.deploy; if (st.deploy) { bd.classList.add('fresh'); clearTimeout(bd._freshT); bd._freshT = setTimeout(() => bd.classList.remove('fresh'), 2600); } } // it flashes for a couple of seconds when it comes up, then settles to see-through
    if (st.snare !== undefined && st.snare !== btnState.snare) { b1.classList.toggle('hidden', !st.snare); btnState.snare = st.snare; }
    if (st.ride !== undefined && (st.ride !== btnState.ride || st.riding !== btnState.riding || st.rideLabel !== btnState.rideLabel)) { b2.classList.toggle('hidden', !st.ride); b2.textContent = st.riding ? 'Off' : (st.rideLabel || 'Ride'); b2.classList.toggle('on', !!st.riding); btnState.ride = st.ride; btnState.riding = !!st.riding; btnState.rideLabel = st.rideLabel; }
    const b3 = document.getElementById('btn-ship'); b3.classList.toggle('nomap', !MM.on);
    if (st.ship !== undefined) b3.classList.toggle('far', !!st.flying && !st.canLand);
    if (st.ship !== undefined && (st.ship !== btnState.ship || st.flying !== btnState.flying)) { b3.classList.toggle('hidden', !st.ship); b3.innerHTML = st.flying ? '🛬<small>LAND</small>' : '🚀'; b3.classList.toggle('on', !!st.flying); btnState.ship = st.ship; btnState.flying = !!st.flying; }
  }
  // stars and planets as a cheap overlay: fixed directions projected against the camera
  // each body is a stack of CSS gradients: the night side on top, then clouds, land, seas or bands
  const SHADE = 'radial-gradient(circle at 32% 30%, rgba(0,0,0,0) 52%, rgba(2,2,18,.78) 100%)';
  const EARTH_CSS = [SHADE,
    'radial-gradient(ellipse 60% 13% at 50% 5%, #ffffff 40%, transparent 72%)', 'radial-gradient(ellipse 50% 11% at 50% 96%, #f4f8ff 40%, transparent 72%)',
    'radial-gradient(ellipse 42% 9% at 28% 34%, rgba(255,255,255,.9) 20%, transparent 70%)', 'radial-gradient(ellipse 48% 8% at 62% 58%, rgba(255,255,255,.85) 20%, transparent 70%)', 'radial-gradient(ellipse 30% 7% at 44% 78%, rgba(255,255,255,.8) 20%, transparent 70%)', 'radial-gradient(ellipse 22% 6% at 70% 22%, rgba(255,255,255,.7) 20%, transparent 70%)',
    'radial-gradient(ellipse 20% 28% at 36% 44%, #4f9a3f 56%, transparent 61%)', 'radial-gradient(ellipse 12% 16% at 30% 66%, #6d9a3a 56%, transparent 61%)', 'radial-gradient(ellipse 15% 20% at 68% 38%, #8c7a3c 56%, transparent 61%)', 'radial-gradient(ellipse 13% 22% at 64% 72%, #5fae3f 56%, transparent 61%)', 'radial-gradient(ellipse 9% 9% at 52% 24%, #7a9a3f 56%, transparent 61%)',
    'radial-gradient(circle at 35% 35%, #bfe8ff, #2f7fe0 45%, #1b4d9a 70%, #0a2040)'].join(',');
  const MOON_CSS = [SHADE, 'radial-gradient(circle 8% at 60% 38%, #7a7a84 70%, transparent 76%)', 'radial-gradient(circle 6% at 36% 58%, #80808a 70%, transparent 76%)', 'radial-gradient(circle 5% at 66% 68%, #76767f 70%, transparent 76%)', 'radial-gradient(ellipse 18% 12% at 42% 30%, #8d8d96 60%, transparent 70%)', 'radial-gradient(circle at 35% 35%, #f4f4f8, #b4b4bc 55%, #6c6c76)'].join(',');
  const HALO_CSS = [SHADE, 'repeating-linear-gradient(168deg, rgba(0,0,0,0) 0 7%, rgba(150,110,40,.28) 7% 11%, rgba(0,0,0,0) 11% 16%, rgba(255,240,200,.22) 16% 19%)', 'radial-gradient(ellipse 14% 9% at 62% 58%, #e8c070 60%, transparent 70%)', 'radial-gradient(circle at 35% 35%, #fff2c8, #d9b464 55%, #7a5a22)'].join(',');
  const RUST_CSS = [SHADE, 'radial-gradient(ellipse 30% 10% at 50% 8%, #fff 40%, transparent 70%)', 'radial-gradient(circle 7% at 60% 50%, #7a3a18 60%, transparent 70%)', 'radial-gradient(circle at 35% 35%, #ffb088, #c0552a 60%, #5a2210)'].join(',');
  const PLANETS = {
    earth: [{ name: 'Moon', az: 2.0, el: 0.55, size: 64, css: MOON_CSS }, { name: 'Rust', az: 4.3, el: 0.35, size: 34, css: RUST_CSS }, { name: 'Halo', az: 0.9, el: 0.48, size: 46, css: HALO_CSS, ring: true }],
    moon: [{ name: 'Earth', az: 3.6, el: 0.5, size: 150, css: EARTH_CSS }, { name: 'Rust', az: 5.2, el: 0.3, size: 30, css: RUST_CSS }, { name: 'Halo', az: 1.4, el: 0.6, size: 40, css: HALO_CSS, ring: true }],
    halo: [{ name: 'Earth', az: 2.4, el: 0.42, size: 54, css: EARTH_CSS }, { name: 'Moon', az: 2.55, el: 0.36, size: 16, css: MOON_CSS }, { name: 'Rust', az: 5.0, el: 0.5, size: 40, css: RUST_CSS }], /* v322 the ring is drawn by the sky itself now (render.js), in perspective and behind the land */
  };
  let skyBuilt = null;
  function renderSky(cam, world, rs) {
    const root = document.getElementById('sky'); const id = world.preset.id;
    if (root) { root.style.display = 'none'; return; } /* v329 the stars and planets are drawn by the sky shader now (render.js), behind the land and everything on it; this flat layer over the picture is retired */
    if (skyBuilt !== id) { skyBuilt = id; root.innerHTML = '<div id="stars"></div>' + (PLANETS[id] || []).map((pl, i) => pl.band ? `<div class="skyband" data-i="${i}"></div>` : `<div class="planet ${pl.ring ? 'ring' : ''}" data-i="${i}" style="width:${pl.size}px;height:${pl.size}px;background:${pl.css}"></div>`).join(''); }
    const night = world.preset.flatDay ? 1 : U.clamp(1 - (rs.day || 0) * 1.4, 0, 1);
    const underground = rs.underwater || rs.inCore || (cam.y < world.topAt(Math.floor(cam.x), Math.floor(cam.z)) - 2);
    const hasBand = (PLANETS[id] || []).some(pl => pl.band);
    root.style.opacity = underground ? 0 : (hasBand ? 1 : night);
    if (underground || (night <= 0 && !hasBand)) return;
    const st0 = document.getElementById('stars'); if (st0) st0.style.opacity = (0.8 * night).toFixed(2);
    const fovy = cam.fov, aspect = window.innerWidth / window.innerHeight, fovx = 2 * Math.atan(Math.tan(fovy / 2) * aspect);
    const W = window.innerWidth, H = window.innerHeight;
    // stars only above the horizon line
    const horizon = H * (0.5 + cam.pitch / fovy);
    const st = document.getElementById('stars'); if (st) st.style.clipPath = `inset(0 0 ${Math.max(0, H - horizon)}px 0)`;
    const occluded = (az, elv) => { // terrain in the way?
      const dx = -Math.sin(az) * Math.cos(elv), dy = Math.sin(elv), dz = -Math.cos(az) * Math.cos(elv);
      for (let t = 2; t < 90; t += 2) { const bx = Math.floor(cam.x + dx * t), by = Math.floor(cam.y + dy * t), bz = Math.floor(cam.z + dz * t); if (by >= WH) return false; if (isSolid(world.getBlock(bx, by, bz))) return true; }
      return false;
    };
    // Halo's ring: a pale arc that crosses the whole sky at a fixed height
    root.querySelectorAll('.skyband').forEach(el => {
      // the ring runs right round the sky at one height, so it is a band across the view wherever you face; it rises as you turn toward its far side
      let d = cam.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      const elv = 0.5 + 0.22 * Math.cos(d); const e = elv - cam.pitch; const cy = H * (0.5 - e / fovy);
      if (Math.abs(e) > fovy * 1.3) { el.style.display = 'none'; return; }
      el.style.display = 'block'; el.style.width = W * 1.5 + 'px'; el.style.left = (-W * 0.25) + 'px'; el.style.top = (cy - 9) + 'px';
      el.style.transform = `rotate(${(Math.sin(d) * 0.12).toFixed(3)}rad)`; el.style.opacity = (0.85 + 0.15 * night).toFixed(2);
    });
    root.querySelectorAll('.planet').forEach(el => {
      const pl = PLANETS[id][+el.dataset.i];
      let d = pl.az - cam.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      const e = pl.el - cam.pitch;
      if (night <= 0.02 || Math.abs(d) > fovx * 0.65 || Math.abs(e) > fovy * 0.7 || occluded(pl.az, pl.el)) { el.style.display = 'none'; return; }
      el.style.display = 'block'; el.style.opacity = night.toFixed(2);
      el.style.left = (W * (0.5 - d / fovx)) - pl.size / 2 + 'px'; el.style.top = (H * (0.5 - e / fovy)) - pl.size / 2 + 'px';
    });
  }
  function lookLabel(t) { const e = document.getElementById('look'); if (e.textContent !== t) e.textContent = t; }
  function hideStart() { el.start.classList.add('hidden'); el.hud.classList.remove('hidden'); document.body.classList.toggle('desktop', !Controls.isTouch); }
  function loading(v) { el.loading.classList.toggle('hidden', !v); }
  return { unlock, popHold, _calmNow: () => { fightAt = -1e9; }, panelOpen: () => !!panelOpen, init, sfx, riff, riffLeft: () => Math.max(0, riffEnd - performance.now()) / 1000, sample, sampleData, preload, audio, toast, explain, renderHud, renderMinimap, renderHotbar, openPanel, closePanel, showStart, hideStart, showTutorial, lookLabel, setButtons, renderSky, loading, floater, floatersTick, get panelOpen() { return panelOpen; }, get soundOn() { return soundOn; } };
})();
