'use strict';
// Kin: procedurally generated creatures. Element weights instead of fixed types, exponential stat growth, evolution and fusion.
const KIN = (() => {
  const E = ELEMENTS; // ['Flame','Tide','Bloom','Stone','Gale','Frost','Spark','Void','Light']
  const EI = {}; E.forEach((e, i) => EI[e] = i);
  // effectiveness chart[attacker][defender]
  const CHART = E.map(() => E.map(() => 1));
  const set = (a, d, v) => { CHART[EI[a]][EI[d]] = v; };
  const strong = { Flame: ['Bloom', 'Frost'], Tide: ['Flame', 'Stone'], Bloom: ['Tide', 'Stone'], Stone: ['Spark', 'Flame'], Gale: ['Bloom', 'Light'], Frost: ['Gale', 'Void'], Spark: ['Tide', 'Gale'], Void: ['Spark', 'Light'], Light: ['Void', 'Frost'] };
  /* every element beats two and is beaten by two. (Gale and Bloom used to have three weaknesses each, Flame and Light one: Stone now smothers Flame instead of grounding Gale, Gale scatters Light instead of Void, and Frost stills Void instead of killing Bloom.) */
  for (const a in strong) for (const d of strong[a]) { set(a, d, 1.8); if (CHART[EI[d]][EI[a]] === 1) set(d, a, 0.6); }
  set('Light', 'Void', 1.8); set('Void', 'Light', 1.8);

  const PALETTE = {
    Flame: ['#ff6a1f', '#ffb020', '#c8321a', '#ffe08a'], Tide: ['#2e7fe0', '#55c7e8', '#1b4d9a', '#b8f0ff'], Bloom: ['#4faa3c', '#9ad94c', '#2e6b2a', '#f4a3d2'],
    Stone: ['#9a8468', '#6b5a48', '#c9b79a', '#4a4036'], Gale: ['#dff4ff', '#9fc9e8', '#ffffff', '#6aa6d8'], Frost: ['#bdf0ff', '#6fd1f2', '#eefaff', '#3c8fb8'],
    Spark: ['#ffe24a', '#8a52ff', '#fff6b0', '#4a3a8a'], Void: ['#5a2a9a', '#1d1030', '#c45cff', '#2f2440'], Light: ['#fff1a8', '#ffd25a', '#fffbe6', '#e0a830']
  };
  const SYL = {
    Flame: ['Em', 'Pyr', 'Ash', 'Cin', 'Scor', 'Bla', 'Kil', 'Fla', 'Ign', 'Char', 'Sear', 'Vul'], Tide: ['Aqu', 'Mar', 'Tid', 'Nal', 'Bru', 'Wav', 'Sel', 'Riv', 'Del', 'Mer', 'Oce', 'Surf'],
    Bloom: ['Fer', 'Mos', 'Ver', 'Thal', 'Bry', 'Lea', 'Syl', 'Pet', 'Ros', 'Iv', 'Sap', 'Flor'], Stone: ['Gra', 'Ter', 'Ork', 'Bol', 'Dun', 'Rok', 'Mag', 'Crag', 'Shal', 'Bas', 'Ore', 'Pebb'],
    Gale: ['Zeph', 'Ael', 'Sky', 'Vel', 'Wis', 'Hur', 'Nim', 'Bree', 'Gus', 'Sol', 'Cirr', 'Aer'], Frost: ['Fri', 'Gla', 'Ic', 'Kry', 'Shi', 'Nev', 'Bri', 'Sno', 'Hail', 'Rime', 'Chil', 'Floe'],
    Spark: ['Vol', 'Zap', 'Jol', 'Ele', 'Stat', 'Tes', 'Ark', 'Amp', 'Flash', 'Ohm', 'Zin', 'Boll'], Void: ['Nyx', 'Umb', 'Vox', 'Nul', 'Gloom', 'Rift', 'Sha', 'Dusk', 'Obs', 'Hol', 'Vey', 'Murk'],
    Light: ['Lum', 'Sol', 'Aur', 'Rad', 'Hal', 'Ser', 'Gli', 'Bea', 'Daw', 'Shi', 'Cand', 'Lus']
  };
  const MID = ['a', 'o', 'i', 'e', 'u', 'ra', 'lo', 'ni', 'vu', 'ke', 'mo', 'ty', 'ri', 'da', 'zu', 'pe'];
  const SHAPES = ['quadruped', 'biped', 'serpent', 'blob', 'bird', 'floater'];
  const DINO_SHAPES = ['raptor', 'longneck', 'horned', 'raptor', 'horned', 'serpent'];
  // off-world Kin glow: fluorescent bodies with an even brighter accent, drawn emissive so they shine in the dark
  const NEON = ['#39ff14', '#ff2bd6', '#00f5ff', '#ffe600', '#b026ff', '#ff6ec7', '#7cff00', '#ff9a00', '#00ffb3'];
  const WATER_SHAPES = ['fish', 'fish', 'serpent', 'blob', 'floater'];
  const ENDS = { quadruped: ['ox', 'fang', 'paw', 'hoof', 'mane', 'tusk'], biped: ['kin', 'ling', 'gar', 'mon', 'dor', 'bo'], serpent: ['coil', 'wyrm', 'tail', 'nag', 'ssa', 'vex'], blob: ['blob', 'bulb', 'glop', 'puff', 'mote', 'gum'], bird: ['wing', 'beak', 'ryl', 'swift', 'talon', 'quill'], floater: ['orb', 'wisp', 'gaze', 'halo', 'drift', 'eye'], fish: ['fin', 'gill', 'scale', 'ray', 'jaw', 'maw'], raptor: ['raptor', 'rex', 'claw', 'don', 'saur', 'tooth'], longneck: ['saurus', 'neck', 'docus', 'titan', 'pod', 'lodon'], horned: ['ceros', 'tops', 'horn', 'frill', 'ankyl', 'shield'] };
  const SUFFIX = ['ior', 'ax', 'on', 'eth', 'ius', 'ara'];
  const UTIL = { quadruped: 'Guard', biped: 'Focus', serpent: 'Coil', blob: 'Mend', bird: 'Dash', floater: 'Mend', fish: 'Dash', raptor: 'Dash', longneck: 'Mend', horned: 'Guard' };
  const UTIL_DESC = { Guard: 'Halves the next hit taken.', Focus: 'Raises Attack and Power for the fight.', Coil: 'Raises Agility for the fight.', Mend: 'Heals 30% of max health.', Dash: 'Raises Speed; strikes first next turn.' };
  const STAT_KEYS = ['hp', 'atk', 'pow', 'spd', 'agi'];
  const STAT_NAMES = { hp: 'Health', atk: 'Attack', pow: 'Power', spd: 'Speed', agi: 'Agility' };
  const ELEM_W = { // stat weight tweaks by element
    Flame: { atk: 0.4, pow: 0.3, spd: 0.2, hp: -0.3 }, Tide: { pow: 0.4, hp: 0.3, agi: 0.15 }, Bloom: { hp: 0.35, pow: 0.2, spd: -0.2 }, Stone: { hp: 0.45, atk: 0.3, spd: -0.6, agi: -0.3 },
    Gale: { spd: 0.3, agi: 0.2, pow: 0.4, atk: 0.2, hp: 0.1 }, Frost: { pow: 0.4, hp: 0.1, spd: -0.2 }, Spark: { spd: 0.5, pow: 0.4, hp: -0.2 }, Void: { pow: 0.5, agi: 0.3, hp: -0.1 }, Light: { hp: 0.3, pow: 0.3, agi: 0.2 }
  };
  const SHAPE_W = { quadruped: { atk: 0.25 }, biped: {}, serpent: { spd: 0.2, agi: 0.2, hp: -0.1 }, blob: { hp: 0.6, spd: -0.4 }, bird: { spd: 0.5, agi: 0.3, hp: -0.3 }, floater: { pow: 0.4, agi: 0.3, atk: -0.3 }, fish: { spd: 0.45, agi: 0.35, atk: 0.1, hp: -0.2 }, raptor: { atk: 0.45, spd: 0.4, hp: -0.2 }, longneck: { hp: 0.8, atk: 0.1, spd: -0.5 }, horned: { hp: 0.5, atk: 0.35, agi: -0.3, spd: -0.3 } };
  // layer / biome element biases for wild rosters
  const BIAS = {
    Surface: { Plains: ['Bloom', 'Stone', 'Spark', 'Gale'], Forest: ['Bloom', 'Gale', 'Bloom', 'Spark'], Desert: ['Flame', 'Stone', 'Flame', 'Gale'], Snowfield: ['Frost', 'Gale', 'Frost', 'Stone'], Swamp: ['Tide', 'Bloom', 'Void', 'Tide'], Mountains: ['Stone', 'Gale', 'Frost', 'Spark'], Ocean: ['Tide', 'Tide', 'Frost', 'Gale'], Mare: ['Stone', 'Void', 'Light', 'Frost'], Highlands: ['Stone', 'Light', 'Gale', 'Frost'], Crater: ['Void', 'Spark', 'Stone', 'Light'], Dunes: ['Flame', 'Spark', 'Light', 'Stone'], Saltflats: ['Spark', 'Light', 'Flame', 'Void'], Mesa: ['Stone', 'Flame', 'Gale', 'Spark'], 'Lost World': ['Bloom', 'Stone', 'Flame', 'Bloom', 'Gale'] },
    Water: ['Tide', 'Tide', 'Frost', 'Void'], Mines: ['Stone', 'Spark', 'Void', 'Stone', 'Flame'], Core: ['Flame', 'Void', 'Flame', 'Stone'], Sky: ['Light', 'Gale', 'Spark', 'Light']
  };

  const RARITY = [
    { name: 'common', w: 60, lvl: 0, stat: 0, catch: 1.0, xp: 1.0 },
    { name: 'uncommon', w: 25, lvl: 1, stat: 15, catch: 0.9, xp: 1.15 },
    { name: 'rare', w: 1.5, lvl: 2, stat: 35, catch: 0.75, xp: 1.4 },
    { name: 'epic', w: 0.25, lvl: 4, stat: 60, catch: 0.6, xp: 1.8 },
    { name: 'legendary', w: 0.03, lvl: 10, stat: 130, catch: 0.3, xp: 3.5 },
  ];
  const MAX_LEVEL = 200; // the ceiling: the Halo legendary sits right at it
  /* THE LEVEL YOU SEE TOPS OUT AT 50 (Alexander, Nov 2026: no ridiculous levels). Inside, a Kin still carries its strength as k.level on the old
     1 to 200 scale, which every fight, wild zone, tyrant and cap in the game is tuned on. What is shown anywhere is KIN.lv(k): the same up to 10,
     then squeezed, so Earth runs to about 22, the Moon to the low thirties and Halo to 50. KIN.fromLv goes back the other way. Never print k.level */
  const LV_MAP = [[1, 1], [10, 10], [30, 17], [50, 22], [95, 32], [150, 42], [200, 50]];
  function lv(x) { const L = Math.max(1, typeof x === 'number' ? x : (x && x.level) || 1); for (let i = 1; i < LV_MAP.length; i++) { const [a0, b0] = LV_MAP[i - 1], [a1, b1] = LV_MAP[i]; if (L <= a1) return Math.round(b0 + (b1 - b0) * (L - a0) / (a1 - a0)); } return 50; }
  function fromLv(shown) { let L = 1; while (L < MAX_LEVEL && lv(L) < shown) L++; return L; } /* the first inside level that shows as this */
  /* how far a Kin is toward the next level you can see, 0 to 1, and the xp in hand and needed for it */
  function xpProgress(k) { const cur = lv(k.level); let lo = k.level; while (lo > 1 && lv(lo - 1) === cur) lo--; let hi = k.level; while (hi < MAX_LEVEL && lv(hi + 1) === cur) hi++; let have = k.xp || 0, need = 0; for (let L = lo; L <= hi; L++) { need += xpToNext(L); if (L < k.level) have += xpToNext(L); } return { have: Math.round(have), need, t: need ? Math.min(1, have / need) : 0 }; }
  function growth(level) { return 1 + 0.06 * level + 0.0015 * level * level; }
  function xpToNext(level) { return Math.floor(20 + 12 * Math.pow(level, 1.4) * (1 + level / 150)); } // steeper the higher you go
  function dominant(elem, n = 2) { return elem.map((w, i) => [w, i]).sort((a, b) => b[0] - a[0]).slice(0, n).filter(x => x[0] > 0.12).map(x => E[x[1]]); }
  function normalize(v) { const s = v.reduce((a, b) => a + b, 0) || 1; return v.map(x => x / s); }
  function hexMix(a, b, t) { return U.rgbToHex(U.mixColor(U.hexToRgb(a), U.hexToRgb(b), t)); }

  function makeName(r, primary, shape, stage) {
    const s1 = r.pick(SYL[primary]);
    const end = r.pick(ENDS[shape]);
    const mid = r.pick(MID);
    const suf = r.pick(SUFFIX);
    const mid2 = r.pick(MID.filter(m => m !== mid));
    return [cap(s1 + mid + end), cap(s1 + mid + mid2 + end), cap(s1 + mid + mid2 + end + suf)];
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

  // Build a species deterministically from a seed and a bias list of elements.
  function species(seed, biasList, tier = 0, opts = {}) {
    const r = U.rng(seed);
    const primary = opts.primary || r.pick(biasList);
    let secondary = null;
    if (r.chance(0.45)) { secondary = r.pick(E); if (secondary === primary) secondary = null; }
    const elem = new Array(9).fill(0);
    elem[EI[primary]] = secondary ? 0.65 : 0.85;
    if (secondary) elem[EI[secondary]] = 0.35;
    // small noise so every species is unique
    for (let i = 0; i < 9; i++) elem[i] += r() * 0.05;
    const shape = opts.shape || r.pick(opts.shapes || SHAPES);
    const rarity = opts.rarity || 0;
    const total = (opts.total || (300 + tier * 26 + RARITY[rarity].stat + r() * 40));
    const w = { hp: 1, atk: 1, pow: 1, spd: 1, agi: 1 };
    for (const k in ELEM_W[primary]) w[k] += ELEM_W[primary][k];
    if (secondary) for (const k in ELEM_W[secondary]) w[k] += ELEM_W[secondary][k] * 0.5;
    for (const k in SHAPE_W[shape]) w[k] += SHAPE_W[shape][k];
    if (opts.hpBonus) w.hp += opts.hpBonus;
    for (const k of STAT_KEYS) w[k] = Math.max(0.25, w[k] + (r() - 0.5) * 0.3);
    const ws = STAT_KEYS.reduce((a, k) => a + w[k], 0);
    const base = {}; for (const k of STAT_KEYS) base[k] = Math.round(total * w[k] / ws);
    const names = makeName(r, primary, shape, 1);
    const feat = { horns: r.chance(0.4), wings: shape !== 'bird' && r.chance(0.25), spikes: r.chance(0.35), tail: shape !== 'blob' && r.chance(0.7), ears: r.chance(0.5), crest: r.chance(0.3), bigEyes: r.chance(0.5) };
    if (rarity >= 3) { feat.crest = true; feat.spikes = true; } if (rarity >= 4) { feat.horns = true; feat.wings = shape !== 'bird'; }
    feat.stripes = r.chance(0.22); feat.spots = !feat.stripes && r.chance(0.22); feat.armor = r.chance(0.18); feat.bigTail = feat.tail && r.chance(0.3);
    const dims = { w: 0.82 + r() * 0.42, l: 0.82 + r() * 0.48, h: 0.86 + r() * 0.34 };
    const pal = PALETTE[primary].slice();
    const pal2 = secondary ? PALETTE[secondary] : pal;
    let colors = { body: hexMix(pal[0], pal2[0], secondary ? 0.25 : 0), belly: pal[3], accent: pal2[1], dark: pal[2], eye: secondary ? pal2[2] : '#111111' };
    if (opts.neon) { const n1 = r.pick(NEON); let n2 = r.pick(NEON); if (n2 === n1) n2 = NEON[(NEON.indexOf(n1) + 3) % NEON.length]; colors = { body: hexMix(n1, '#101020', 0.35), belly: n2, accent: n1, dark: hexMix(n1, '#000010', 0.75), eye: '#ffffff' }; }
    return { seed, names, elem: normalize(elem), base, shape, feat, colors, dims, tier, gen: 0, evolveAt: opts.evolveAt || [14, 30], mythic: !!opts.mythic, size: (opts.size || 1) * (rarity >= 4 ? 2.1 : 1 + 0.07 * rarity), rarity, neon: !!opts.neon };
  }

  const SPECIES_SEED = { earth: 0x5A7A0001, moon: 0x5A7A1001, halo: 0x5A7A2001 };
  // ---- the Kindex: a fixed set of species per planet, about 200 each ----
  // Every habitat (a surface biome, or the water, the mines, the core, the sky) has its own species and keeps them.
  // Each area of about a kilometre favours a handful of the habitat's commons, so a forest here has its regulars and a forest
  // over there has slightly different ones. The rare ones are rare.
  const HABITATS = {
    earth: [['Surface', 'Plains'], ['Surface', 'Forest'], ['Surface', 'Desert'], ['Surface', 'Snowfield'], ['Surface', 'Swamp'], ['Surface', 'Mountains'], ['Surface', 'Ocean'], ['Surface', 'Lost World'], ['Water', 'Plains'], ['Mines', 'Plains'], ['Core', 'Plains'], ['Sky', 'Plains']],
    moon: [['Surface', 'Mare'], ['Surface', 'Highlands'], ['Surface', 'Crater'], ['Mines', 'Plains'], ['Core', 'Plains'], ['Sky', 'Plains']],
    halo: [['Surface', 'Dunes'], ['Surface', 'Saltflats'], ['Surface', 'Mesa'], ['Water', 'Plains'], ['Mines', 'Plains'], ['Core', 'Plains'], ['Sky', 'Plains']],
  };
  const PLANET_SIZE = 200;
  const LAYER_HARD = { Surface: 0, Water: 30, Mines: 50, Core: 120, Sky: 140 };
  const BODY_HARD = { earth: 0, moon: 90, halo: 160 };
  const habitatCache = new Map();
  function habitatKey(bodyId, layer, biomeName) {
    if (layer !== 'Surface') biomeName = 'Plains';
    const hs = HABITATS[bodyId] || HABITATS.earth;
    if (!hs.some(h => h[0] === layer && h[1] === biomeName)) { // anything unlisted borrows the nearest habitat
      const alt = hs.find(h => h[0] === layer) || hs[0]; layer = alt[0]; biomeName = alt[1];
    }
    return [bodyId, layer, biomeName];
  }
  /* ---- the Kin of each world, chosen by hand (DEX-CUT.md, approved by Alexander 22 Nov 2026) ----
     About a hundred and fifty forms in all, counted the way the first games counted theirs. Each line is ONE species, met in every place it belongs
     to, instead of two hundred rolled species a world. An entry: [what it is built on, element, how it moves (shape), rarity, homes].
     Earth names a line as 'class|element|index' into LINES (or 'steed', or a starter 'start1..3'); the Moon, the Halo and the Lost World name a native body.
     Rarity is the species' own (0 common, 1 uncommon, 2 rare, 3 epic). The first home is the one the Kindex shows and its strength is set by.
     LINES itself is not cut: the other bodies stay in the code for old saves and for anything that wants them back. */
  const SP = 'Surface', PL = 'Plains';
  const KEPT = {
    earth: [
      ['k_pebblub', 'Stone', 'quadruped', 0, [[SP, 'Mountains'], [SP, 'Plains'], [SP, 'Desert']], { names: ['Pebblub', 'Cobblot', 'Bouldozan'], episode: 'shove', grow: [16, 33], colors: { body: '#9a8468', belly: '#e8d6a8', accent: '#b86a44', dark: '#4a3a2c', eye: '#b8862c' } }],
      ['k_dewlet', 'Light', 'quadruped', 0, [[SP, 'Swamp'], [SP, 'Forest'], [SP, 'Plains']], { names: ['Dewlet', 'Dewlamp', 'Lanternwyse'], episode: 'lanterns', grow: [14, 32], colors: { body: '#f1d9c0', belly: '#fbf1e4', accent: '#ffd68a', dark: '#6a3a5a', eye: '#6a3a5a' } }],
      ['k_wishlop', 'Light', 'quadruped', 3, [[SP, 'Plains']], { names: ['Wishlop', 'Wishlop', 'Wishlop'], stages: 1, size: 0.62, noWild: true, noFuse: true, wish: true, evolveAt: [9999, 9999], colors: { body: '#d9bd92', belly: '#f3e6cc', accent: '#cfe6ff', dark: '#6a5036', eye: '#8a5a1e' } }],
      ['k_emberlop', 'Flame', 'quadruped', 3, [[SP, 'Plains']], { names: ['Emberlop', 'Pyrelope', 'Pyrelope'], stages: 2, noWild: true, noFuse: true, wishOf: 'Flame', grow: [26], colors: { body: '#c9773a', belly: '#f1d2a4', accent: '#ffc04a', dark: '#3a2018', eye: '#c9781e' } }],
      ['k_tidelop', 'Tide', 'quadruped', 3, [[SP, 'Plains']], { names: ['Tidelop', 'Rillope', 'Rillope'], stages: 2, noWild: true, noFuse: true, wishOf: 'Tide', grow: [26], colors: { body: '#9dbfe0', belly: '#eef4f8', accent: '#cfe6ff', dark: '#2f4f78', eye: '#3f8f86' } }],
      ['k_bloomlop', 'Bloom', 'quadruped', 3, [[SP, 'Plains']], { names: ['Bloomlop', 'Grovelope', 'Grovelope'], stages: 2, noWild: true, noFuse: true, wishOf: 'Bloom', grow: [26], colors: { body: '#9aa860', belly: '#efe6cc', accent: '#f6d85a', dark: '#4a5a2a', eye: '#7a6a2e' } }],
      ['k_drizzlet', 'Tide', 'floater', 0, [[SP, 'Plains'], [SP, 'Swamp'], [SP, 'Ocean']], { names: ['Drizzlet', 'Mistrel', 'Nimbulon'], episode: 'dry', grow: [15, 31], colors: { body: '#8f9fd6', belly: '#f4eee6', accent: '#bfe0ff', dark: '#6a78b8', eye: '#5a5a8a' } }],
      ['k_grubble', 'Stone', 'quadruped', 0, [[SP, 'Mountains'], [SP, 'Desert'], ['Mines', PL]], { names: ['Grubble', 'Tunnelor', 'Quarrywyrm'], grow: [17, 34], colors: { body: '#d9944e', belly: '#f0cf98', accent: '#e8b4d8', dark: '#6a4028', eye: '#5a2e1a' } }],
      ['k_fluffseed', 'Bloom', 'floater', 0, [[SP, 'Plains'], [SP, 'Forest'], [SP, 'Mountains']], { names: ['Fluffseed', 'Thistledrift', 'Burrlord'], grow: [13, 30], colors: { body: '#ecd9b0', belly: '#fbf1dc', accent: '#c88ab8', dark: '#6a4a5a', eye: '#6a3a5a' } }],
      ['k_ribbonfry', 'Gale', 'floater', 0, [[SP, 'Plains'], [SP, 'Mountains'], ['Sky', PL]], { names: ['Ribbonfry', 'Streamerel', 'Streamerel'], stages: 2, grow: [20], colors: { body: '#ef7f8e', belly: '#fbe9cf', accent: '#f3c66a', dark: '#a8485a', eye: '#7a3a6a' } }],
      ['k_flicket', 'Flame', 'biped', 0, [[SP, 'Desert'], [SP, 'Plains'], [SP, 'Mountains']], { names: ['Flicket', 'Twirlit', 'Pyrouette'], grow: [16, 33], colors: { body: '#f08a3a', belly: '#f7dcb0', accent: '#ffd66e', dark: '#5c423a', eye: '#b5501e' } }],
      ['k_burrball', 'Bloom', 'blob', 0, [[SP, 'Forest'], [SP, 'Plains'], [SP, 'Swamp']], { names: ['Burrball', 'Seedkick', 'Pitchgrove'], grow: [14, 31], colors: { body: '#8b9b3f', belly: '#ecd9a8', accent: '#f7e8cc', dark: '#5f6f2b', eye: '#6a3c1c' } }],
      ['k_kilnip', 'Flame', 'quadruped', 0, [[SP, 'Plains'], [SP, 'Desert'], [SP, 'Forest']], { names: ['Kilnip', 'Kilnback', 'Furnacorn'], grow: [15, 32], colors: { body: '#d8ad76', belly: '#f1dfba', accent: '#ffb238', dark: '#5a4034', eye: '#5a3418' } }],
      ['land|Bloom|0', 'Bloom', 'blob', 0, [[SP, 'Plains'], [SP, 'Forest'], [SP, 'Swamp'], [SP, 'Ocean']]],            // seed pod > sprout > walking oak
      ['land|Spark|2', 'Spark', 'blob', 0, [[SP, 'Plains'], ['Mines', PL]]],                                          // battery beetle > stag beetle > hercules titan
      ['floater|Tide|0', 'Tide', 'floater', 0, [[SP, 'Plains'], [SP, 'Swamp'], [SP, 'Ocean'], ['Sky', PL]]],           // raindrop > fountain sprite > tide moon
      ['land|Stone|0', 'Stone', 'blob', 0, [[SP, 'Mountains'], [SP, 'Desert'], [SP, 'Ocean'], ['Mines', PL], ['Core', PL]]], // pebble > boulder > mountain giant
      ['bird|Flame|0', 'Flame', 'bird', 0, [[SP, 'Desert'], [SP, 'Mountains'], ['Core', PL], ['Sky', PL]]],            // ember chick > flame kestrel > phoenix
      ['water|Gale|0', 'Gale', 'fish', 0, [['Water', PL]]],                                                            // bubble-fin fry > kite-fin flyer > waterspout rider
      ['land|Frost|0', 'Frost', 'blob', 0, [[SP, 'Snowfield'], [SP, 'Mountains']]],                                    // snowball imp > snow golem > yeti
      ['land|Light|0', 'Light', 'quadruped', 1, [[SP, 'Plains'], [SP, 'Forest']]],                                     // glow fawn > white hart
      ['steed', 'Gale', 'quadruped', 1, [[SP, 'Plains']], { names: ['Trotlet', 'Canterling', 'Destrider'] }],                                                             // foal > colt > warhorse (the one you ride)
      ['biped|Bloom|0', 'Bloom', 'biped', 1, [[SP, 'Forest'], [SP, 'Swamp'], ['Mines', PL]]],                          // sporeling > mushroom knight > fungus elder
      ['bird|Void|0', 'Void', 'bird', 1, [[SP, 'Forest'], [SP, 'Mountains'], [SP, 'Snowfield'], ['Sky', PL]]],         // ravenlet > raven > three-eyed raven king
      ['biped|Flame|0', 'Flame', 'biped', 1, [[SP, 'Desert'], ['Core', PL]]],                                          // ember monkey > torch mandrill > magma gorilla
      ['water|Gale|1', 'Gale', 'fish', 1, [['Water', PL]]],                                                            // sail fry > galleon sailfish
      ['land|Frost|1', 'Frost', 'quadruped', 1, [[SP, 'Snowfield'], [SP, 'Mountains']]],                               // arctic fox kit > ice wolf
      ['biped|Void|0', 'Void', 'biped', 2, [[SP, 'Forest'], [SP, 'Swamp'], ['Mines', PL]]],                            // puppet > marionette > puppeteer
      ['biped|Light|0', 'Light', 'biped', 2, [[SP, 'Mountains'], [SP, 'Plains'], [SP, 'Snowfield'], ['Sky', PL]]],     // prism sprite > crystal knight > radiant paladin
      ['biped|Spark|0', 'Spark', 'biped', 2, [['Mines', PL], [SP, 'Desert'], ['Core', PL]]],                           // wind-up bot > coil soldier > thunder mech
      ['water|Stone|1', 'Stone', 'fish', 2, [['Water', PL]]],                                                          // fossil fry > living fossil
      ['floater|Tide|1', 'Tide', 'floater', 2, [[SP, 'Ocean'], ['Water', PL]]],                                        // sea angel > abyssal seraph
      ['start1', 'Flame', 'quadruped', 3, [[SP, 'Desert'], ['Core', PL]]],                                             // cinder kitten > magma jaguar (a starter)
      ['start2', 'Tide', 'biped', 3, [[SP, 'Swamp'], [SP, 'Ocean']]],                                                  // froglet > river frog > sumo bullfrog (a starter)
      ['start3', 'Bloom', 'blob', 3, [[SP, 'Forest']]],                                                                // thornback hedgehog (a starter)
      ['d_trike', 'Stone', 'horned', 0, [[SP, 'Lost World']], { names: ['Trikid', 'Tricrest', 'Tricerathorn'] }], ['d_raptor', 'Flame', 'raptor', 0, [[SP, 'Lost World']], { names: ['Clawlet', 'Raptalon', 'Razoraptor'] }], ['d_brachio', 'Bloom', 'longneck', 1, [[SP, 'Lost World']], { names: ['Brachlet', 'Brachineck', 'Brachiotower'] }],
    ],
    moon: [
      ['m_tardi', 'Stone', 'quadruped', 0, [[SP, 'Mare'], [SP, 'Highlands'], ['Mines', PL]]],
      ['m_firefly', 'Spark', 'bird', 0, [[SP, 'Mare'], [SP, 'Crater'], ['Sky', PL]]],
      ['m_snail', 'Bloom', 'serpent', 0, [[SP, 'Mare'], ['Mines', PL]]],
      ['m_jerboa', 'Gale', 'quadruped', 0, [[SP, 'Highlands'], [SP, 'Mare']]],
      ['m_crab', 'Flame', 'blob', 0, [[SP, 'Crater'], ['Core', PL]]],
      ['m_mochi', 'Bloom', 'blob', 1, [[SP, 'Mare'], [SP, 'Highlands']]],
      ['m_naut', 'Tide', 'biped', 1, [[SP, 'Mare'], ['Mines', PL]]],
      ['m_ibex', 'Frost', 'quadruped', 1, [[SP, 'Highlands'], [SP, 'Crater']], { steed: true }],
      ['m_sickle', 'Gale', 'bird', 1, [[SP, 'Highlands'], ['Sky', PL]]],
      ['m_geode', 'Stone', 'blob', 1, [['Mines', PL], [SP, 'Crater'], ['Core', PL]]],
      ['m_rille', 'Flame', 'serpent', 2, [[SP, 'Mare'], ['Mines', PL], ['Core', PL]]],
      ['m_tarsier', 'Void', 'biped', 2, [[SP, 'Highlands'], [SP, 'Crater'], ['Mines', PL]]],
      ['m_comet', 'Frost', 'serpent', 2, [['Sky', PL], [SP, 'Crater']]],
      ['m_moonlet', 'Light', 'floater', 2, [['Sky', PL], [SP, 'Highlands']]],
    ],
    halo: [
      ['h_scarab', 'Stone', 'quadruped', 0, [[SP, 'Dunes'], [SP, 'Mesa'], ['Mines', PL], ['Core', PL]]],
      ['h_cactus', 'Bloom', 'biped', 0, [[SP, 'Dunes'], [SP, 'Mesa']]],
      ['h_dune', 'Gale', 'blob', 0, [[SP, 'Dunes'], [SP, 'Saltflats']]],
      ['h_flamingo', 'Tide', 'bird', 0, [[SP, 'Saltflats'], ['Sky', PL]]],
      ['h_brine', 'Tide', 'fish', 0, [['Water', PL]]],
      ['h_camel', 'Flame', 'quadruped', 1, [[SP, 'Dunes'], [SP, 'Saltflats']], { steed: true }],
      ['h_tortoise', 'Stone', 'quadruped', 1, [[SP, 'Mesa'], [SP, 'Saltflats']]],
      ['h_roadrunner', 'Gale', 'bird', 1, [[SP, 'Mesa'], [SP, 'Dunes'], ['Sky', PL]]],
      ['h_halite', 'Frost', 'floater', 1, [[SP, 'Saltflats'], ['Water', PL], ['Mines', PL]]],
      ['h_dragonfly', 'Spark', 'bird', 1, [[SP, 'Saltflats'], ['Sky', PL]]],
      ['h_frill', 'Spark', 'biped', 2, [[SP, 'Mesa'], [SP, 'Dunes']]],
      ['h_mirage', 'Void', 'floater', 2, [[SP, 'Dunes'], [SP, 'Saltflats'], ['Sky', PL]]],
      ['h_lamp', 'Flame', 'biped', 2, [['Mines', PL], ['Core', PL]]],
      ['h_sundog', 'Light', 'floater', 2, [['Sky', PL], [SP, 'Saltflats'], ['Core', PL]]],
    ],
  };
  const START_DEF = [null, ['Flame', 'quadruped', 0.25], ['Tide', 'biped', 0.15], ['Bloom', 'blob', 0.1]];
  const keptCache = {};
  function keptSpecies(b) {
    if (keptCache[b]) return keptCache[b]; const list = keptCache[b] = [];
    (KEPT[b] || []).forEach((row, i) => { const [key, el, shape, rar, homes, extra] = row, home = homes[0];
      let sp;
      if (key.startsWith('start')) { const n = +key.slice(5), d = START_DEF[n]; sp = species(U.combine(SPECIES_SEED.earth, n), [d[0]], 0, { primary: d[0], shape: d[1], total: 350, hpBonus: d[2] }); sp.rarity = rar; sp.starter = n; } /* the same species the game hands you by the brook, so the one you meet in the wild is the one you chose (or did not) */
      else { const dino = key.startsWith('d_');
        sp = species(U.combine(SPECIES_SEED[b], 0xD3C5, U.strHash(key), 1), [el], 0, { primary: el, shape, rarity: rar, total: 300 + LAYER_HARD[home[0]] + BODY_HARD[b] + RARITY[rar].stat + (dino ? 120 : 0) + (i % 5) * 8, neon: b !== 'earth' });
        if (dino) { sp.dino = true; sp.size *= 1.25; sp.natPick = key; }
        else if (key === 'steed') sp.steed = true;
        else if (key.startsWith('k_')) { sp.natPick = key; sp.baseSet = true; } /* the base set: a body of its own, in its own colours, under its own names */
        else if (b === 'earth') sp.lineRef = key.split('|').map((x, k) => k === 2 ? +x : x);
        else sp.natPick = key; }
      if (extra) Object.assign(sp, extra);
      if (homes.some(h => h[0] === SP && (h[1] === 'Mountains' || h[1] === 'Snowfield' || h[1] === 'Highlands' || h[1] === 'Mesa')) && (sp.shape === 'quadruped' || sp.shape === 'biped')) sp.climber = true;
      sp.home = { body: b, layer: home[0], biome: home[1] }; sp.homes = sp.noWild ? [] : homes.map(h => [h[0], h[1]]); sp.dex = 0;
      nativize(sp); list.push(sp); });
    /* the great one of each special place is who it always was: the same seed, the same Kin (see LEGEND) */
    for (const [L, bn] of HABITATS[b]) for (const sp of legacyHabitat(b, L, bn)) if ((sp.rarity || 0) >= 4) { sp.homes = [[L, bn]]; list.push(sp); }
    return list;
  }
  function habitat(bodyId, layer, biomeName) {
    const [b, L, bn] = habitatKey(bodyId, layer, biomeName); const key = b + '|' + L + '|' + bn;
    let list = habitatCache.get(key); if (list) return list;
    list = keptSpecies(b).filter(sp => sp.homes.some(h => h[0] === L && h[1] === bn));
    habitatCache.set(key, list);
    return list;
  }
  const legacyCache = new Map(); /* the two hundred rolled species a world that the game had before the cut: only built to read an old save, and for the legendaries above */
  function legacyHabitat(bodyId, layer, biomeName) {
    const [b, L, bn] = habitatKey(bodyId, layer, biomeName); const key = b + '|' + L + '|' + bn;
    let list = legacyCache.get(key); if (list) return list;
    const hs = HABITATS[b] || HABITATS.earth; const hi = hs.findIndex(h => h[0] === L && h[1] === bn); const n = Math.floor(PLANET_SIZE / hs.length) + (hi < PLANET_SIZE % hs.length ? 1 : 0);
    // about half common, then fewer at each step; legendaries live only in the special places
    const special = L === 'Core' || L === 'Sky' || bn === 'Lost World' || bn === 'Crater';
    const counts = [0, 0, 0, 1, special ? 1 : 0]; counts[2] = Math.max(2, Math.round(n * 0.14)); counts[1] = Math.round(n * 0.3); counts[0] = n - counts[1] - counts[2] - counts[3] - counts[4];
    const bias = L === 'Surface' ? (BIAS.Surface[bn] || BIAS.Surface.Plains) : (BIAS[L] || BIAS.Mines);
    const Li = { Surface: 1, Mines: 2, Core: 3, Sky: 4, Water: 5 }[L] || 1;
    list = []; const dealt = {}, deal0 = U.strHash(L + bn) % 97;
    for (let rar = 0; rar < 5; rar++) for (let i = 0; i < counts[rar]; i++) {
      const seed = U.combine(SPECIES_SEED[b] || SPECIES_SEED.earth, Li, 77, rar * 100 + i, U.strHash(bn));
      const sp = species(seed, bias, 0, { rarity: rar, total: 300 + LAYER_HARD[L] + BODY_HARD[b] + RARITY[rar].stat + (bn === 'Lost World' ? 120 : 0) + (i % 5) * 8, shapes: L === 'Water' ? WATER_SHAPES : bn === 'Lost World' ? DINO_SHAPES : SHAPES, neon: b !== 'earth' });
      if (L === 'Surface' && (bn === 'Mountains' || bn === 'Snowfield' || bn === 'Highlands' || bn === 'Mesa') && (sp.shape === 'quadruped' || sp.shape === 'biped')) sp.climber = true;
      if (bn === 'Lost World') { sp.dino = true; sp.size *= 1.25; }
      sp.home = { body: b, layer: L, biome: bn }; sp.dex = 0; sp.natIdx = deal0 + (dealt[sp.shape] = (dealt[sp.shape] || 0) + 1);
      nativize(sp);
      list.push(sp);
    }
    legacyCache.set(key, list);
    return list;
  }
  // what lives in one place: the area's own commons and uncommons, and the habitat's rare ones
  function roster(bodyId, regionX, regionZ, layer, biomeName) {
    const all = habitat(bodyId, layer, biomeName);
    const by = [0, 1, 2, 3, 4].map(r => all.filter(sp => sp.rarity === r));
    const pickLocal = (arr, k, salt) => { if (arr.length <= k) return arr; const r = U.rng(U.combine(regionX, regionZ, salt, arr[0].seed)); const idx = arr.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = r.int(i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx.slice(0, k).sort((a, b) => a - b).map(i => arr[i]); };
    return pickLocal(by[0], 4, 11).concat(pickLocal(by[1], 3, 12), by[2], by[3], by[4]);
  }
  function speciesForContext(bodyId, regionX, regionZ, layer, biomeName, tier, index) { const ro = roster(bodyId, regionX, regionZ, layer, biomeName); return ro[index % Math.min(3, ro.length || 1)]; }
  // Build every habitat once, in a fixed order: give every species a unique name and a Kindex number.
  const MAX_TIER = 9;
  let universeBuilt = false; const DEX = { earth: [], moon: [], halo: [] };
  function buildUniverse() {
    if (universeBuilt) return; universeBuilt = true;
    const taken = new Map();
    for (const body of ['earth', 'moon', 'halo']) { /* every kept species once, in the order of KEPT, then the great ones */
      for (const sp of keptSpecies(body)) {
        { let cn = craftedNames(sp); if (cn && sp.neon && !nativeId(sp)) { const pre = body === 'halo' ? 'Astral ' : 'Lunar '; cn = cn.map(n => pre + n); } if (cn && !taken.has(cn[0])) sp.names = cn; } /* a second species on the same line keeps its own made-up name */
        let nm = sp.names[0];
        if (taken.has(nm)) {
          const r = U.rng(sp.seed ^ 0x77);
          let tries = 0;
          do { const extra = r.pick(MID); nm = cap(sp.names[0] + extra); tries++; } while (taken.has(nm) && tries < 20);
          const stem = nm; sp.names = [stem, cap(stem + sp.names[1].slice(sp.names[0].length)), cap(stem + sp.names[2].slice(sp.names[0].length))];
        }
        taken.set(nm, sp.seed);
        DEX[body].push(sp); sp.dex = DEX[body].length;
      }
    }
    for (const body of ['earth', 'moon', 'halo']) {
      const land = DEX[body].filter(sp => sp.home && sp.home.layer === 'Surface' && (sp.shape === 'quadruped' || sp.shape === 'horned' || sp.shape === 'raptor' || sp.shape === 'longneck'));
      /* which Kin can be ridden is in KEPT now (the horse, the Moon's ibex, the Halo's camel), not drawn by lot */
      for (const sp of land) if (sp.rarity === 4 || (sp.dino && sp.shape === 'raptor' && sp.rarity <= 1)) sp.steed = true;
    }
  }
  // ---- recipe fusions: 30 per planet, each a fixed pair plus an element stone, each with its own species ----
  const RECIPES = {};
  function recipes(body) {
    buildUniverse();
    if (RECIPES[body]) return RECIPES[body];
    const list = []; RECIPES[body] = list;
    const nat = DEX[body].filter(sp => !sp.fusion);
    const pool = (rar) => nat.filter(sp => sp.rarity === rar && sp.home && sp.home.layer !== 'Core' && sp.home.biome !== 'Lost World');
    const commons = pool(0), uncs = pool(1), rares = pool(2);
    const homeCommons = commons.filter(sp => sp.home.layer === 'Surface' && ['Plains', 'Forest', 'Mare', 'Dunes'].includes(sp.home.biome)); // the first two are easy to find
    const r = U.rng(U.combine(SPECIES_SEED[body] || 1, 0xF05E));
    const usedPair = new Set();
    /* the pools are small now (fourteen Kin on the Moon), so pairs are dealt, not rolled: every pair the step allows, shuffled, the first not yet used */
    const pairsOf = (A, B, ok) => { const out = []; for (const x of A) for (const y of B) if (x !== y && (!ok || ok(x, y))) out.push([x, y]); return out; };
    const deal = (cands) => { for (let k = cands.length - 1; k > 0; k--) { const j = r.int(k + 1); const t = cands[k]; cands[k] = cands[j]; cands[j] = t; } for (const [x, y] of cands) { const key = [x.seed, y.seed].sort().join(':'); if (!usedPair.has(key)) { usedPair.add(key); return [x, y]; } } return null; };
    const apart = (x, y) => !x.home || !y.home || x.home.biome !== y.home.biome || x.home.layer !== y.home.layer, everyone = commons.concat(uncs, rares);
    for (let i = 0; i < 30; i++) {
      let pr;
      if (i < 2) pr = deal(pairsOf(homeCommons, homeCommons)) || deal(pairsOf(commons, commons));
      else if (i < 10) pr = deal(pairsOf(commons, commons, apart)) || deal(pairsOf(commons, commons)) || deal(pairsOf(commons, uncs));
      else if (i < 20) { const A = i % 2 ? uncs : commons, B = i % 3 ? uncs : rares; pr = deal(pairsOf(A, B, apart)) || deal(pairsOf(A, B)); }
      else { const B = i % 2 ? rares : uncs; pr = deal(pairsOf([list[i - 20].out], B)); }
      if (!pr) pr = deal(pairsOf(i >= 20 ? [list[i - 20].out] : everyone, everyone)) || [everyone[i % everyone.length], everyone[(i + 1) % everyone.length]];
      const a = pr[0], b = pr[1];
      const parts = [a, b];
      if (i >= 20) { const cs = uncs.filter(x => !parts.includes(x)); if (cs.length) parts.push(cs[r.int(cs.length)]); }
      if (i >= 27) { const ds = rares.filter(x => !parts.includes(x)); if (ds.length) parts.push(ds[r.int(ds.length)]); }
      const elA = dominant(a.elem, 1)[0], elB = dominant(b.elem, 1)[0]; const stone = r.chance(0.5) ? elA : elB;
      const elem = normalize(a.elem.map((v, k) => v * 0.45 + b.elem[k] * 0.35 + (EI[stone] === k ? 0.2 : 0)));
      const tot = Math.max(...STAT_KEYS.map(() => 0), STAT_KEYS.reduce((s, k) => s + a.base[k], 0), STAT_KEYS.reduce((s, k) => s + b.base[k], 0)) + 70 + (i >= 27 ? 130 : i >= 20 ? 70 : i >= 10 ? 30 : 0);
      const takeA = r.chance(0.6), out = species(U.combine(a.seed, b.seed, 0xF0), [stone], 0, { primary: dominant(elem, 1)[0], shape: takeA ? a.shape : b.shape, rarity: 3, total: tot, neon: body !== 'earth' });
      out.elem = elem; inheritBody(out, takeA ? a : b, takeA ? b : a);
      const stem = a.names[0].slice(0, Math.min(3, a.names[0].length)); const tail = b.names[0].slice(-Math.min(4, b.names[0].length)).toLowerCase();
      let nm = cap(stem + tail); if (DEX[body].some(x => x.names[0] === nm)) nm = cap(stem + r.pick(MID) + tail);
      out.names = [nm, cap(nm + r.pick(['ra', 'on', 'ix', 'or'])), cap(nm + r.pick(SUFFIX))];
      out.colors = { body: hexMix(a.colors.body, b.colors.body, 0.5), belly: b.colors.belly, accent: PALETTE[stone][1], dark: a.colors.dark, eye: PALETTE[stone][3] };
      out.feat.crest = true; out.fusion = true; out.recipe = { body, i }; nativize(out); out.size = Math.max(a.size || 1, b.size || 1) * 1.1;
      out.home = null; DEX[body].push(out); out.dex = DEX[body].length;
      if (i >= 27) out.size *= 1.15;
      list.push({ i, body, a, b, parts, stone, out });
    }
    // forks: five recipes per planet go two ways, and the table decides. On an ordinary Fusion Table with a Light Stone the pair
    // comes out Light; on the Kinmaster's Dark Fusion Table with a Void Stone it comes out Dark. Built after the rest so nothing else moves.
    const r2 = U.rng(U.combine(SPECIES_SEED[body] || 1, 0xF07C));
    for (const fi of FORK_AT) {
      const rc = list[fi]; const { a, b } = rc;
      // the light path: the recipe's own output, turned toward Light
      const base = rc.out; rc.stone = 'Light';
      base.elem = normalize(a.elem.map((v, k) => v * 0.3 + b.elem[k] * 0.3 + (EI.Light === k ? 0.4 : 0)));
      base.colors = { body: hexMix(hexMix(a.colors.body, b.colors.body, 0.5), PALETTE.Light[0], 0.4), belly: PALETTE.Light[3], accent: PALETTE.Light[1], dark: hexMix(b.colors.dark, '#ffffff', 0.25), eye: PALETTE.Light[2] };
      base.feat = Object.assign({}, base.feat, { crest: true, wings: true, spikes: false }); base.light = true;
      // the dark path: a second species, turned toward Void
      const elem = normalize(a.elem.map((v, k) => v * 0.3 + b.elem[k] * 0.3 + (EI.Void === k ? 0.4 : 0)));
      const out = species(U.combine(a.seed, b.seed, 0xF1), ['Void'], 0, { primary: 'Void', shape: base.shape === a.shape ? b.shape : a.shape, rarity: 3, total: STAT_KEYS.reduce((t, k) => t + base.base[k], 0), neon: body !== 'earth' });
      out.elem = elem; { const other = base.shape === a.shape ? b : a; inheritBody(out, other, other === a ? b : a); if (out.lineRef && base.lineRef && out.lineRef.join() === base.lineRef.join() || out.natPick && out.natPick === base.natPick) inheritBody(out, other === a ? b : a, other); } /* the dark path is built on the other parent where there is one */
      const stem = b.names[0].slice(0, Math.min(3, b.names[0].length)); const tail = a.names[0].slice(-Math.min(4, a.names[0].length)).toLowerCase();
      let nm = cap(stem + tail); if (DEX[body].some(x => x.names[0] === nm)) nm = cap(stem + r2.pick(MID) + tail);
      out.names = [nm, cap(nm + r2.pick(['ra', 'on', 'ix', 'or'])), cap(nm + r2.pick(SUFFIX))];
      out.colors = { body: hexMix(hexMix(a.colors.body, b.colors.body, 0.5), '#1a0a2a', 0.55), belly: hexMix(a.colors.belly, '#2a1040', 0.5), accent: PALETTE.Void[1], dark: '#0a0412', eye: PALETTE.Void[3] };
      out.feat = Object.assign({}, base.feat, { crest: true, horns: true, spikes: true, wings: base.feat.wings }); out.darkPath = true;
      out.fusion = true; out.recipe = { body, i: fi, fork: true }; nativize(out); out.size = base.size; out.home = null;
      DEX[body].push(out); out.dex = DEX[body].length;
      rc.alt = { stone: 'Void', out };
    }
    return list;
  }
  /* a fused Kin is built on the body of one of its parents (the one it takes its shape from, else the other), in its own colours and under its own name:
     so a fusion needs no art of its own, and nothing that was cut from the Kindex comes back through the Fusion Table */
  function inheritBody(out, from, alt) { for (const p of [from, alt]) { if (!p) continue; if (p.lineRef) { out.lineRef = p.lineRef.slice(); out.shape = p.shape; return out; } if (p.natPick) { out.natPick = p.natPick; out.shape = p.shape; return out; } } return out; }
  const FORK_AT = [3, 9, 15, 22, 28];
  function findRecipe(sps) {
    const key = sps.map(sp => sp.seed).sort().join(':');
    for (const body of ['earth', 'moon', 'halo']) for (const rc of recipes(body)) if (rc.parts.map(sp => sp.seed).sort().join(':') === key) return rc;
    return null;
  }
  function fuseRecipe(rc, kins, branch) {
    const level = Math.min(MAX_LEVEL, Math.round(kins.reduce((a, k) => a + k.level, 0) / kins.length) + 2 + (kins.length - 2) * 2);
    const k = create(branch === 'alt' && rc.alt ? rc.alt.out : rc.out, level);
    k.iv = {}; for (const key of STAT_KEYS) k.iv[key] = Math.max(...kins.map(x => x.iv[key]));
    fusionBond(k, kins); k.hp = stats(k).hp;
    return k;
  }
  /* ---- old saves: a Kin of a species that was cut becomes the nearest kept one of its world: the same element, the same kind of body if there is one ----
     Fused Kin, the great ones and the one-offs are left as they are. Returns null when there is nothing to change. */
  const kindOf = (sp) => LAND_LINE.has(sp.shape) ? 'land' : sp.shape;
  function keptFor(sp) {
    buildUniverse(); if (!sp || sp.fusion || sp.fusedFrom || sp.gen || sp.mythic || sp.legend || sp.natId !== undefined || sp.wood || sp.lineRef || sp.natPick || sp.starter) return null;
    for (const b in DEX) if (DEX[b].some(x => x.seed === sp.seed)) return null;
    for (let n = 1; n <= 3; n++) if (sp.seed === U.combine(SPECIES_SEED.earth, n)) return DEX.earth.find(x => x.starter === n);
    if (!sp.home) return null;
    const body = DEX[sp.home.body] ? sp.home.body : 'earth', el = dominant(sp.elem || [], 1)[0], dom = (x) => dominant(x.elem, 1)[0];
    const pool = DEX[body].filter(x => !x.fusion && x.home && (x.rarity || 0) < 4);
    if (sp.dino) { const d = pool.filter(x => x.dino); return d.find(x => x.shape === sp.shape) || d.find(x => x.shape === 'raptor') || d[0] || pool[0]; }
    const wild = pool.filter(x => !x.dino);
    if (sp.steed) { const st = wild.find(x => x.steed); if (st) return st; }
    return wild.find(x => dom(x) === el && kindOf(x) === kindOf(sp)) || wild.find(x => dom(x) === el) || wild.find(x => kindOf(x) === kindOf(sp)) || wild[0] || null;
  }
  function legacyBySeed(seed) { for (const b of ['earth', 'moon', 'halo']) for (const [L, bn] of HABITATS[b]) { const sp = legacyHabitat(b, L, bn).find(x => x.seed === seed); if (sp) return sp; } return null; }
  /* an old save's Kin, eggs and anything else kept by species: brought over in place. Returns how many changed */
  function migrateKin(k) { if (!k || !k.sp) return 0; const n = keptFor(k.sp); if (!n) return 0; k.sp = n; k.stage = Math.max(1, Math.min(k.stage || 1, maxStage(n))); try { const mx = stats(k).hp; if (!(k.hp <= mx)) k.hp = mx; } catch (e) {} return 1; }
  function migrateSeed(seed) { if (bySeed(seed)) return seed; const old = legacyBySeed(seed), n = old && keptFor(old); return n ? n.seed : seed; }
  /* does this species live in a place: any of its homes, not only the first (old one-home species answer from their home) */
  function lives(sp, layer, biome) { const hs = sp && (sp.homes || (sp.home ? [[sp.home.layer, sp.home.biome]] : [])); return !!hs && hs.some(h => h[0] === layer && (biome == null || h[1] === biome)); }
  function dex(body) { buildUniverse(); for (const b of ['earth', 'moon', 'halo']) recipes(b); return DEX[body] || []; }
  function bySeed(seed) { buildUniverse(); for (const b in DEX) { const sp = DEX[b].find(x => x.seed === seed); if (sp) return sp; } return null; }
  function mythicSpecies(worldSeed) {
    const sp = species(U.combine(SPECIES_SEED.earth, 777), ['Void'], 10, { primary: 'Void', shape: 'serpent', total: 760, evolveAt: [999, 999], mythic: true, size: 2.6 });
    sp.elem = normalize([0.35, 0, 0, 0.1, 0, 0, 0, 0.55, 0]);
    sp.names = ['Mantlewyrm', 'Mantlewyrm', 'Mantlewyrm'];
    sp.colors = { body: '#3a1458', belly: '#ff6a1f', accent: '#ff9f2a', dark: '#1a0a2a', eye: '#ffe08a' };
    sp.feat = { horns: true, wings: false, spikes: true, tail: true, ears: false, crest: true, bigEyes: false };
    sp.natId = 'x_mantle'; sp.size = 1.5; nativize(sp);
    return sp;
  }
  // one legendary per body: the Selenaut drifting over the Moon's far side, the Ringwarden roosting on Halo's highest mesa
  function legendSpecies(preset) {
    const L = preset.legend;
    const sp = species(U.combine(SPECIES_SEED[preset.id] || 1, 999), [L.elem], 9, { primary: L.elem, shape: L.shape, total: preset.id === 'halo' ? 1150 : 900, evolveAt: [9999, 9999], size: 3.0, neon: true });
    sp.names = [L.name, L.name, L.name]; sp.legend = true; sp.rarity = 4;
    sp.feat = { horns: true, wings: L.shape !== 'bird', spikes: true, tail: true, ears: false, crest: true, bigEyes: false, stripes: false, spots: false, armor: true, bigTail: true };
    if (preset.id === 'moon') { sp.colors = { body: '#dff4ff', belly: '#7ad7ff', accent: '#ffffff', dark: '#405060', eye: '#b026ff' }; sp.elem = normalize([0, 0, 0, 0.1, 0.1, 0.1, 0, 0.25, 0.45]); }
    else { sp.colors = { body: '#ffd25a', belly: '#fff6b0', accent: '#ffe600', dark: '#7a5a22', eye: '#ff2bd6' }; sp.elem = normalize([0.15, 0, 0, 0, 0.2, 0, 0.4, 0, 0.25]); }
    sp.natId = preset.id === 'moon' ? 'lw_selenaut' : 'lw_ring'; nativize(sp);
    return sp;
  }
  // the Lost World's two giants: the tyrant in the middle of the jungle and the sea-lizard in the water around it
  /* the creatures of the dark wood. They are not like the rest: each is one odd idea on legs, there are few of them, they live nowhere else, they cannot be fused, and each is worth having for one thing it does */
  const WOODKIN = { toad: { nat: 'w_toad', name: 'Lampwart', el: 'Light', col: { body: '#4f6a3a', belly: '#c9c08a', accent: '#ffe9a0', dark: '#26301c', eye: '#f6f0d8' }, size: 0.55 },
    hare: { nat: 'w_hare', name: 'Snipscut', el: 'Gale', col: { body: '#8a6f55', belly: '#eadfc8', accent: '#c8ccd4', dark: '#3a2a20', eye: '#f6f0d8' }, size: 0.5 },
    moth: { nat: 'w_moth', name: 'Latchwing', el: 'Void', col: { body: '#6a5a4a', belly: '#efe6d0', accent: '#c9a03a', dark: '#2a2018', eye: '#1a1410' }, size: 0.6 },
    cock: { nat: 'w_cock', name: 'Weathercock', el: 'Gale', col: { body: '#b86a36', belly: '#d89a5a', accent: '#5aa88a', dark: '#3a2a20', eye: '#f6f0d8' }, size: 0.6 },
    spider: { nat: 'w_spider', name: 'Bobbinlegs', el: 'Bloom', col: { body: '#5a4a6a', belly: '#8a7a9a', accent: '#f2ead2', dark: '#241c2c', eye: '#f6f0d8' }, size: 0.7 },
    fox: { nat: 'w_fox', name: 'Padfoot', el: 'Flame', col: { body: '#c8703a', belly: '#f4e6d0', accent: '#b03a4a', dark: '#3a2418', eye: '#f6f0d8' }, size: 0.6 },
    tort: { nat: 'w_tort', name: 'Brewback', el: 'Tide', col: { body: '#6a7a4a', belly: '#c9c08a', accent: '#c8743a', dark: '#2a3020', eye: '#f6f0d8' }, size: 0.6 },
    queen: { nat: 'w_spider', name: 'The Spinner', el: 'Void', col: { body: '#1c1622', belly: '#3a2a3a', accent: '#b01c2c', dark: '#0c0a10', eye: '#ff3a3a' }, size: 2.6 },
    stork: { nat: 'w_stork', name: 'Stoolbill', el: 'Tide', col: { body: '#f4f2ea', belly: '#ffffff', accent: '#d8452a', dark: '#22242a', eye: '#1a1410' }, size: 0.6 } };
  const woodCache = {};
  function woodSpecies(id) { if (woodCache[id]) return woodCache[id]; const W = WOODKIN[id]; if (!W) return null; const sp = species(U.combine(0xDA2C, U.strHash(id)), [W.el], 2, { primary: W.el, shape: 'quadruped', total: 430, evolveAt: [9999, 9999], size: W.size });
    sp.names = [W.name, W.name, W.name]; sp.colors = Object.assign({}, W.col); sp.natId = W.nat; sp.wood = id; sp.noFuse = true; sp.rarity = 4; nativize(sp); return (woodCache[id] = sp); }
  function apexSpecies(kind) {
    const rex = kind === 'rex';
    const sp = species(U.combine(SPECIES_SEED.earth, rex ? 1001 : 1002), [rex ? 'Flame' : 'Tide'], 9, { primary: rex ? 'Flame' : 'Tide', shape: rex ? 'raptor' : 'serpent', total: rex ? 1500 : 1350, evolveAt: [9999, 9999], size: rex ? 5.2 : 5.8 });
    sp.names = rex ? ['Tyrannorex', 'Tyrannorex', 'Tyrannorex'] : ['Abyssaurus', 'Abyssaurus', 'Abyssaurus'];
    sp.legend = true; sp.apex = kind; sp.rarity = 4; sp.dino = true;
    sp.feat = { horns: !rex, wings: false, spikes: true, tail: true, ears: false, crest: rex, bigEyes: false, stripes: rex, spots: !rex, armor: true, bigTail: true };
    if (rex) { sp.colors = { body: '#4a3a2a', belly: '#c9a46a', accent: '#d8341e', dark: '#1e1610', eye: '#ffcc00' }; sp.elem = normalize([0.5, 0, 0, 0.35, 0, 0, 0, 0.15, 0]); }
    else { sp.colors = { body: '#1f4a5e', belly: '#cfe6dc', accent: '#3fd1c4', dark: '#0a1e28', eye: '#ff4a3a' }; sp.elem = normalize([0, 0.65, 0, 0, 0, 0, 0, 0.35, 0]); }
    sp.natId = rex ? 'x_rex' : 'x_mosa'; sp.size = rex ? 3.5 : 2.4; nativize(sp);
    return sp;
  }
  function wardenSpecies(worldSeed, i) {
    const sp = species(U.combine(SPECIES_SEED.earth, 778, i), ['Stone'], 7, { primary: 'Stone', shape: 'biped', total: 520 });
    sp.names = ['Core Warden', 'Core Warden', 'Core Warden'];
    sp.feat.horns = true; sp.feat.spikes = true;
    sp.natId = 'x_warden'; sp.natCol = true; sp.size = 1.0; nativize(sp);
    return sp;
  }
  /* the three by the brook are somebody before you meet them: the coal pup is cross, the tadpole shy, the rose drowsy. Everything else gets the temper its seed gives it */
  const FIXT = {}; function temperOf(sp) { if (!FIXT.done) { FIXT.done = 1; FIXT[U.combine(SPECIES_SEED.earth, 1)] = 2; FIXT[U.combine(SPECIES_SEED.earth, 2)] = 1; FIXT[U.combine(SPECIES_SEED.earth, 3)] = 4; } const f = FIXT[sp.seed]; return f != null ? f : (sp.seed >>> 0) % 5; }
  function starters(worldSeed) { buildUniverse(); const w = DEX.earth.find(sp => sp.wish); return w ? [w, w, w] : [1, 2, 3].map(n => DEX.earth.find(sp => sp.starter === n)); } /* one kind, three tempers (30 Nov 2026): the stone it is first given decides the rest */
  function isStarter(k) { return !!(k && k.sp && (k.sp.wish || k.sp.wishOf || k.wasWish || k.sp.starter)); } /* the three by the brook are species of the Kindex like any other (rare ones) */

  // ---- evolution lines: what a Kin IS, and what it grows into ----
  // A line is one to three forms. Each form names a body ([shape, plan]) and the real creature it is built on, so Fable (or
  // anyone) knows what each stage should read as. A line may change body plan as it grows (a little fish into a sea dragon,
  // an ember sprite into a forge brute). Behaviour (how it moves, whether it swims, flies or can be ridden) still follows the
  // species' own sp.shape, so lines only mix bodies that move the same way: land with land, water with water.
  // Mounts, fusions, dinosaurs, legendaries and the scripted one-offs keep their single fixed body.
  const LINES = {
    land: { // every evolved form has a body of its own, and each line grows into something that follows from what it was
      Flame: [[['blob', 'ember', 'ember sprite'], ['quadruped', 'salamander', 'salamander'], ['quadruped', 'pyredrake', 'pyre drake']], [['quadruped', 'masker', 'cinder kitten'], ['quadruped', 'jaguar', 'magma jaguar']], [['blob', 'coal', 'coal'], ['blob', 'smog', 'smog'], ['quadruped', 'volcano', 'walking volcano']], [['quadruped', 'lavatoad', 'lava toad']]],
      Tide: [[['blob', 'jelly', 'tidepool jelly'], ['blob', 'manowar', 'man-o\'-war'], ['blob', 'kraken', 'kraken']], [['blob', 'hermit', 'hermit in a shell'], ['quadruped', 'kingcrab', 'king crab']], [['blob', 'bubble', 'bubble with a fish in it'], ['blob', 'puffer', 'pufferfish'], ['blob', 'angler', 'anglerfish']], [['quadruped', 'seaturtle', 'sea turtle']]],
      Bloom: [[['blob', 'seed', 'seed pod'], ['blob', 'sprout', 'sprout'], ['quadruped', 'oak', 'walking oak']], [['blob', 'bulb', 'bulb'], ['blob', 'flytrap', 'flytrap']], [['quadruped', 'glyphtail', 'leaf fox kit'], ['quadruped', 'bramblefox', 'bramble fox']], [['quadruped', 'hedgehog', 'thornback hedgehog']]],
      Stone: [[['blob', 'pebble', 'pebble'], ['blob', 'boulder', 'boulder'], ['quadruped', 'mountain', 'mountain giant']], [['blob', 'geode', 'geode'], ['quadruped', 'scorpion', 'crystal scorpion']], [['quadruped', 'gargoyle', 'gargoyle']], [['quadruped', 'orerhino', 'ore rhino']]],
      Gale: [[['quadruped', 'glyphtail', 'wind fox kit'], ['quadruped', 'windfox', 'wind fox'], ['quadruped', 'skyfox', 'many-tailed sky fox']], [['blob', 'puff', 'puff of cloud'], ['blob', 'stormcloud', 'storm cloud'], ['blob', 'hurricane', 'hurricane']], [['quadruped', 'cloudram', 'cloud ram']], [['quadruped', 'glider', 'glider']]],
      Frost: [[['blob', 'snowball', 'snowball imp'], ['blob', 'snowgolem', 'snow golem'], ['quadruped', 'yeti', 'yeti']], [['quadruped', 'glyphtail', 'arctic fox kit'], ['quadruped', 'icewolf', 'ice wolf']], [['blob', 'icicle', 'icicle'], ['quadruped', 'glacier', 'walking glacier']], [['quadruped', 'walrus', 'walrus']]],
      Spark: [[['blob', 'spark', 'static spark'], ['blob', 'balllightning', 'ball lightning'], ['quadruped', 'tesla', 'tesla walker']], [['quadruped', 'masker', 'static cat'], ['quadruped', 'lynx', 'thunder lynx']], [['blob', 'bug', 'battery beetle'], ['quadruped', 'stagbeetle', 'stag beetle'], ['quadruped', 'hercules', 'hercules titan']], [['quadruped', 'hare', 'lightning hare']]],
      Void: [[['blob', 'wisp', 'shadow wisp'], ['blob', 'shade', 'shade'], ['blob', 'wraith', 'reaper wraith']], [['quadruped', 'masker', 'shadow kitten'], ['quadruped', 'eclipsecat', 'eclipse cat']], [['blob', 'ink', 'ink drop'], ['quadruped', 'tarhound', 'tar hound'], ['quadruped', 'abyssmaw', 'abyss maw']], [['quadruped', 'glyphtail', 'shade fox'], ['quadruped', 'jackal', 'shadow jackal']]],
      Light: [[['quadruped', 'lanternstag', 'glow fawn'], ['quadruped', 'hart', 'white hart']], [['blob', 'mote', 'firefly mote'], ['blob', 'moth', 'lantern moth']], [['blob', 'sunbeam', 'sunbeam'], ['blob', 'corona', 'corona'], ['quadruped', 'sunlion', 'sun lion']], [['quadruped', 'unicorn', 'unicorn']]]
    },
    biped: { // two-legged Kin: each line anchored to a real animal or thing, every form its own body
      Flame: [[['biped', 'embermonkey', 'ember monkey'], ['biped', 'torchmandrill', 'torch mandrill'], ['biped', 'magmagorilla', 'magma gorilla']], [['biped', 'wick', 'candle wick'], ['biped', 'waxgiant', 'wax giant']], [['biped', 'redpanda', 'blaze red panda']]],
      Tide: [[['biped', 'froglet', 'froglet'], ['biped', 'riverfrog', 'river frog'], ['biped', 'sumofrog', 'sumo bullfrog']], [['biped', 'otterpup', 'otter pup'], ['biped', 'shellotter', 'shell-shield otter']], [['biped', 'axolotl', 'axolotl']]],
      Bloom: [[['biped', 'sporeling', 'sporeling'], ['biped', 'mushknight', 'mushroom knight'], ['biped', 'fungelder', 'fungus elder']], [['biped', 'mantisnymph', 'mantis nymph'], ['biped', 'orchidmantis', 'orchid mantis']], [['biped', 'mosssloth', 'moss sloth']]],
      Stone: [[['biped', 'molekit', 'star-nosed mole'], ['biped', 'minermole', 'miner mole'], ['biped', 'drillmole', 'drill mole']], [['biped', 'pangolinpup', 'pangolin pup'], ['biped', 'pangolinknight', 'pangolin knight']], [['biped', 'menhir', 'rune menhir']]],
      Gale: [[['biped', 'batpup', 'bat pup'], ['biped', 'galebat', 'gale bat'], ['biped', 'tempestbat', 'tempest bat lord']], [['biped', 'lemurkid', 'lemur kid'], ['biped', 'skylemur', 'sky lemur']], [['biped', 'gibbon', 'gibbon']]],
      Frost: [[['biped', 'penguinchick', 'floe chick'], ['biped', 'emperor', 'glacier skater'], ['biped', 'icegeneral', 'ice general']], [['biped', 'polarcub', 'polar cub'], ['biped', 'polarbear', 'polar bear']], [['biped', 'stoat', 'stoat']]],
      Spark: [[['biped', 'windupbot', 'wind-up bot'], ['biped', 'coilsoldier', 'coil soldier'], ['biped', 'thundermech', 'thunder mech']], [['biped', 'voltjoey', 'volt joey'], ['biped', 'thunderboxer', 'thunder boxer']], [['biped', 'conductor', 'lightning conductor']]],
      Void: [[['biped', 'puppet', 'puppet'], ['biped', 'marionette', 'marionette'], ['biped', 'puppeteer', 'puppeteer']], [['biped', 'ayeaye', 'aye-aye'], ['biped', 'nightshaman', 'night shaman']], [['biped', 'mimic', 'mimic chest']]],
      Light: [[['biped', 'prismsprite', 'prism sprite'], ['biped', 'crystalknight', 'crystal knight'], ['biped', 'paladin', 'radiant paladin']], [['biped', 'meerkatpup', 'meerkat pup'], ['biped', 'sunsentinel', 'sun sentinel']], [['biped', 'sunbear', 'sun bear']]]
    },
    bird: { // birds: each a real bird, or a legend grown from one
      Flame: [[['bird', 'emberchick', 'ember chick'], ['bird', 'flamekestrel', 'flame kestrel'], ['bird', 'phoenix', 'phoenix']], [['bird', 'emberrobin', 'ember robin'], ['bird', 'firerobin', 'firebreast robin']], [['bird', 'magmavulture', 'magma vulture']]],
      Tide: [[['bird', 'gullchick', 'gull chick'], ['bird', 'seagull', 'sea gull'], ['bird', 'albatross', 'albatross']], [['bird', 'puffling', 'puffling'], ['bird', 'puffin', 'puffin']], [['bird', 'heron', 'heron']]],
      Bloom: [[['bird', 'peachick', 'peachick'], ['bird', 'peafowl', 'peafowl'], ['bird', 'bloompeacock', 'bloom peacock']], [['bird', 'cygnet', 'cygnet'], ['bird', 'lotusswan', 'lotus swan']], [['bird', 'hummingbird', 'hummingbird']]],
      Stone: [[['bird', 'emuchick', 'emu chick'], ['bird', 'rockemu', 'rock emu'], ['bird', 'terrorbird', 'terror bird']], [['bird', 'hornbillchick', 'hornbill chick'], ['bird', 'hornbill', 'great hornbill']], [['bird', 'shoebill', 'shoebill']]],
      Gale: [[['bird', 'eaglet', 'eaglet'], ['bird', 'hawk', 'hawk'], ['bird', 'stormeagle', 'storm eagle']], [['bird', 'swallow', 'swallow'], ['bird', 'swift', 'swift']], [['bird', 'frigatebird', 'frigatebird']]],
      Frost: [[['bird', 'snowowlet', 'snowy owlet'], ['bird', 'snowyowl', 'snowy owl'], ['bird', 'auroraowl', 'aurora owl']], [['bird', 'cranechick', 'crane chick'], ['bird', 'crane', 'red-crowned crane']], [['bird', 'snowgoose', 'snow goose']]],
      Spark: [[['bird', 'zapchick', 'zap chick'], ['bird', 'cockatoo', 'cockatoo'], ['bird', 'thundercockatoo', 'thunder cockatoo']], [['bird', 'kingfisherchick', 'kingfisher chick'], ['bird', 'kingfisher', 'kingfisher']], [['bird', 'lyrebird', 'lyrebird']]],
      Void: [[['bird', 'ravenlet', 'ravenlet'], ['bird', 'raven', 'raven'], ['bird', 'ravenking', 'three-eyed raven king']], [['bird', 'nightjar', 'nightjar'], ['bird', 'potoo', 'potoo']], [['bird', 'cassowary', 'cassowary']]],
      Light: [[['bird', 'squab', 'squab'], ['bird', 'dove', 'white dove'], ['bird', 'sundove', 'sun-crowned dove']], [['bird', 'goldchick', 'gold chick'], ['bird', 'pheasant', 'golden pheasant']], [['bird', 'ibis', 'sacred ibis']]]
    },
    serpent: { // snakes, eels, worms and the dragons that grow from them
      Flame: [[['serpent', 'emberworm', 'ember worm'], ['serpent', 'fireviper', 'horned fire viper'], ['serpent', 'magmawyrm', 'magma wyrm']], [['serpent', 'cindercentipede', 'cinder centipede'], ['serpent', 'magmacentipede', 'magma centipede']], [['serpent', 'flamecobra', 'flame-hood cobra']]],
      Tide: [[['serpent', 'elver', 'elver'], ['serpent', 'moray', 'moray eel'], ['serpent', 'leviathan', 'leviathan']], [['serpent', 'seaslug', 'sea slug'], ['serpent', 'blueslug', 'blue dragon slug']], [['serpent', 'seakrait', 'banded sea krait']]],
      Bloom: [[['serpent', 'inchworm', 'inchworm'], ['serpent', 'vinesnake', 'vine snake'], ['serpent', 'blossomserpent', 'blossom serpent']], [['serpent', 'gardensnail', 'garden snail'], ['serpent', 'mushsnail', 'mushroom-house snail']], [['serpent', 'treepython', 'coiled tree python']]],
      Stone: [[['serpent', 'earthworm', 'earthworm'], ['serpent', 'sandworm', 'sandworm'], ['serpent', 'titanworm', 'titan worm']], [['serpent', 'pebblemillipede', 'pebble millipede'], ['serpent', 'armormillipede', 'armoured millipede']], [['serpent', 'basilisk', 'stone basilisk']]],
      Gale: [[['serpent', 'windribbon', 'wind ribbon'], ['serpent', 'cloudserpent', 'cloud serpent'], ['serpent', 'skydragon', 'sky dragon']], [['serpent', 'flyingsnakelet', 'flying snakelet'], ['serpent', 'paradisesnake', 'paradise flying snake']], [['serpent', 'plumedserpent', 'plumed serpent']]],
      Frost: [[['serpent', 'frostgrub', 'frost grub'], ['serpent', 'icesnake', 'ice snake'], ['serpent', 'glacierwyrm', 'glacier wyrm']], [['serpent', 'icicleel', 'icicle eel'], ['serpent', 'auroraeel', 'aurora eel']], [['serpent', 'whiterattler', 'white rattler']]],
      Spark: [[['serpent', 'wireworm', 'wire worm'], ['serpent', 'electriceel', 'electric eel'], ['serpent', 'thundereel', 'thunder eel-dragon']], [['serpent', 'coilsnake', 'coil snake'], ['serpent', 'teslaserpent', 'tesla serpent']], [['serpent', 'batteryrattler', 'battery rattlesnake']]],
      Void: [[['serpent', 'shadowgrub', 'shadow grub'], ['serpent', 'nightadder', 'night adder'], ['serpent', 'voidwyrm', 'void wyrm']], [['serpent', 'lamprey', 'lamprey'], ['serpent', 'abysslamprey', 'abyssal lamprey']], [['serpent', 'twohead', 'two-headed snake']]],
      Light: [[['serpent', 'glowworm', 'glow-worm'], ['serpent', 'goldencobra', 'golden cobra'], ['serpent', 'suncobra', 'sun cobra']], [['serpent', 'lanterneel', 'lantern eel'], ['serpent', 'beaconeel', 'beacon eel']], [['serpent', 'rainbowboa', 'rainbow boa']]]
    },
    floater: { // things that drift: sparks, lanterns, seeds, kites, snowflakes, eyes, moons
      Flame: [[['floater', 'emberspark', "ember spark"], ['floater', 'firewisp', "fire wisp"], ['floater', 'wisplord', "will-o'-wisp lord"]], [['floater', 'skylantern', "sky lantern"], ['floater', 'dragonlantern', "dragon festival lantern"]], [['floater', 'comet', "comet"]]],
      Tide: [[['floater', 'droplet', "raindrop"], ['floater', 'waterorb', "fountain sprite"], ['floater', 'tidemoon', "tide moon"]], [['floater', 'seaangel', "sea angel"], ['floater', 'greatseaangel', "abyssal seraph"]], [['floater', 'nautilus', "nautilus"]]],
      Bloom: [[['floater', 'seedfluff', "seed fluff"], ['floater', 'dandelion', "dandelion"], ['floater', 'dandelionking', "dandelion king"]], [['floater', 'spore', "spore"], ['floater', 'fungusballoon', "fungus balloon"]], [['floater', 'maplespinner', "maple spinner"]]],
      Stone: [[['floater', 'floatpebble', "floating pebble"], ['floater', 'orbitring', "orbit ring"], ['floater', 'floatisland', "floating island"]], [['floater', 'lodestone', "lodestone"], ['floater', 'lodeorbit', "lodestone orbit"]], [['floater', 'meteorite', "meteorite"]]],
      Gale: [[['floater', 'kite', "kite"], ['floater', 'boxkite', "box kite"], ['floater', 'dragonkite', "dragon kite"]], [['floater', 'balloonlet', "little balloon"], ['floater', 'hotairballoon', "hot-air balloon"]], [['floater', 'windchime', "wind chime"]]],
      Frost: [[['floater', 'snowflake', "snowflake"], ['floater', 'crystalflake', "crystal flake"], ['floater', 'blizzardstar', "blizzard star"]], [['floater', 'frostbreath', "frost breath"], ['floater', 'frostghost', "frost ghost"]], [['floater', 'auroraribbon', "aurora ribbon"]]],
      Spark: [[['floater', 'plasmabead', "plasma bead"], ['floater', 'teslaorb', "tesla orb"], ['floater', 'stormeye', "storm eye"]], [['floater', 'bulbimp', "bulb imp"], ['floater', 'bulbchandelier', "bulb chandelier"]], [['floater', 'magnet', "horseshoe magnet"]]],
      Void: [[['floater', 'floateye', "floating eye"], ['floater', 'eyecluster', "eye cluster"], ['floater', 'watcher', "the watcher"]], [['floater', 'hollowmask', "hollow mask"], ['floater', 'cloakedmask', "cloaked mask"]], [['floater', 'blackhole', "black hole"]]],
      Light: [[['floater', 'halosprite', "halo sprite"], ['floater', 'wingedorb', "winged orb"], ['floater', 'seraph', "seraph of rings"]], [['floater', 'twinkle', "twinkle"], ['floater', 'star', "star"]], [['floater', 'crescentmoon', "crescent moon"]]]
    },
    steed: { _: [[['quadruped', 'steed', 'foal'], ['quadruped', 'steed', 'colt'], ['quadruped', 'steed', 'warhorse']]] },
    steedFull: { _: [[['quadruped', 'steed', 'warhorse']]] },
    legend: { // the legendaries: one grand beast per element, like nothing else in the game
      Flame: [[['quadruped', 'ignivar', 'Ignivar, the fire dragon']]], Tide: [[['quadruped', 'tidekirin', 'the Tide Kirin']]], Bloom: [[['quadruped', 'worldstag', 'the World Stag']]],
      Stone: [[['quadruped', 'runemammoth', 'the Rune Mammoth']]], Gale: [[['quadruped', 'stormgriffin', 'the Storm Griffin']]], Frost: [[['quadruped', 'aurorasabre', 'the Aurora Sabretooth']]],
      Spark: [[['quadruped', 'raiju', 'the Raiju']]], Void: [[['quadruped', 'chimera', 'the Eclipse Chimera']]], Light: [[['quadruped', 'pegasus', 'the Star Pegasus']]], _: [[['quadruped', 'worldstag', 'the World Stag']]] },
    water: { // fish: each a real fish, or the legend it grows into
      Flame: [[['fish', 'emberfry', 'ember fry'], ['fish', 'lionfish', 'lionfish'], ['fish', 'infernolion', 'inferno lionfish']], [['fish', 'betta', 'betta'], ['fish', 'firebetta', 'fire betta']], [['fish', 'fireclown', 'fire clownfish']]],
      Tide: [[['fish', 'minnow', 'minnow'], ['fish', 'reefshark', 'reef shark'], ['fish', 'megalodon', 'megalodon']], [['fish', 'seahorse', 'seahorse'], ['fish', 'greatseahorse', 'great seahorse']], [['fish', 'mantaray', 'manta ray']]],
      Bloom: [[['fish', 'algaefry', 'algae fry'], ['fish', 'koi', 'koi'], ['fish', 'lotuskoi', 'lotus koi dragon']], [['fish', 'seadragonfry', 'seadragon fry'], ['fish', 'leafyseadragon', 'leafy seadragon']], [['fish', 'flowerhorn', 'flowerhorn']]],
      Stone: [[['fish', 'stonefry', 'stonefish fry'], ['fish', 'stonefish', 'stonefish'], ['fish', 'reeftitan', 'reef-rock titan']], [['fish', 'armorfry', 'fossil fry'], ['fish', 'coelacanth', 'living fossil']], [['fish', 'armorcatfish', 'armoured catfish']]],
      Gale: [[['fish', 'flyfry', 'bubble-fin fry'], ['fish', 'flyingfish', 'kite-fin flyer'], ['fish', 'cloudmanta', 'waterspout rider']], [['fish', 'sailfry', 'sail fry'], ['fish', 'sailfish', 'galleon sailfish']], [['fish', 'hatchetfish', 'hatchetfish']]],
      Frost: [[['fish', 'charfry', 'char fry'], ['fish', 'arcticchar', 'arctic char'], ['fish', 'frostpike', 'frost pike']], [['fish', 'icefishfry', 'icefish fry'], ['fish', 'crystalicefish', 'crystal icefish']], [['fish', 'narwhal', 'narwhal']]],
      Spark: [[['fish', 'sparkfry', 'spark fry'], ['fish', 'neontetra', 'neon tetra'], ['fish', 'stormsword', 'storm swordfish']], [['fish', 'torpedofry', 'torpedo fry'], ['fish', 'torpedoray', 'torpedo ray']], [['fish', 'eleccatfish', 'electric catfish']]],
      Void: [[['fish', 'darkfry', 'dark fry'], ['fish', 'viperfish', 'viperfish'], ['fish', 'abyssgulper', 'abyss gulper']], [['fish', 'barreleyefry', 'barreleye fry'], ['fish', 'barreleye', 'barreleye']], [['fish', 'ghostshark', 'ghost shark']]],
      Light: [[['fish', 'glimmerfry', 'glimmer fry'], ['fish', 'butterflyfish', 'butterflyfish'], ['fish', 'sunfish', 'sunfish']], [['fish', 'goldfish', 'goldfish'], ['fish', 'celestialfish', 'celestial goldfish']], [['fish', 'moonfish', 'moonfish']]]
    }
  };
  /* ---- Kin that live on one world only. The Moon and the Halo each have their own lines, built round what that world is:
     no Earth Kin shares a body with them. Each line takes the element of the species (its colours and what it grows), so one
     body appears in several elements. The rare Kin of each habitat is the exception: an Earth line changed by the place. */
  const NATIVE = {
    moon: { quadruped: ['m_tardi', 'm_ibex', 'm_jerboa', 'm_calf', 'm_isopod'], blob: ['m_crab', 'm_mochi', 'm_geode', 'm_isopod'], biped: ['m_tarsier', 'm_naut', 'm_dozer', 'm_fiddler', 'm_mochi'], serpent: ['m_rille', 'm_comet', 'm_snail', 'm_bow'], bird: ['m_moth', 'm_sickle', 'm_nightjar', 'm_firefly'], floater: ['m_moonlet', 'm_jelly', 'm_tide', 'm_urchin'] },
    halo: { quadruped: ['h_scarab', 'h_girdle', 'h_camel', 'h_oryx', 'h_tortoise'], blob: ['h_hoop', 'h_dune', 'h_glass', 'h_tortoise'], biped: ['h_meerkat', 'h_frill', 'h_glass', 'h_lamp', 'h_cactus'], serpent: ['h_winder', 'h_chain', 'h_rope', 'h_ammonite'], bird: ['h_flamingo', 'h_sunbird', 'h_roadrunner', 'h_dragonfly'], floater: ['h_annulet', 'h_sundog', 'h_halite', 'h_mirage'], fish: ['h_brine', 'h_lens', 'h_pearl', 'h_triops'] }
  };
  const NAT_STEM = { m_tardi: ['pig', 'grade', 'titan'], m_ibex: ['kid', 'horn', 'bex'], m_jerboa: ['hop', 'jerb', 'vault'], m_crab: ['pit', 'crab', 'caldera'], m_mochi: ['mochi', 'bun', 'pestle'], m_tarsier: ['peep', 'tarse', 'clipse'], m_naut: ['bub', 'bell', 'naut'],
    m_rille: ['bead', 'rille', 'wyrm'], m_comet: ['tad', 'trail', 'eclipse'], m_moth: ['grub', 'moth', 'empress'], m_sickle: ['slice', 'sickle', 'scythe'], m_moonlet: ['wane', 'gibb', 'plena'], m_jelly: ['polyp', 'jelly', 'medusa'],
    m_calf: ['calf', 'heifer', 'taur'], m_isopod: ['pill', 'pod', 'plate'], m_geode: ['nodule', 'geode', 'druse'], m_dozer: ['doze', 'drowse', 'shepherd'], m_fiddler: ['nip', 'fiddle', 'claw'], m_snail: ['whorl', 'snail', 'spire'], m_bow: ['arc', 'bow', 'iris'], m_nightjar: ['churr', 'jar', 'pennant'], m_firefly: ['glow', 'fly', 'lamp'], m_tide: ['drip', 'swell', 'surge'], m_urchin: ['spine', 'urchin', 'sputnik'],
    h_scarab: ['grub', 'roller', 'bearer'], h_girdle: ['skink', 'girdle', 'ouro'], h_camel: ['calf', 'hump', 'dromed'], h_hoop: ['spoke', 'wheel', 'gyre'], h_meerkat: ['pup', 'watch', 'dial'], h_frill: ['frill', 'ruff', 'corona'], h_glass: ['grain', 'glaze', 'vitrum'],
    h_winder: ['coil', 'hoop', 'boros'], h_chain: ['link', 'chain', 'toll'], h_flamingo: ['chick', 'mingo', 'nimbus'], h_sunbird: ['tweet', 'dart', 'solaris'], h_annulet: ['ring', 'twine', 'armil'], h_sundog: ['whelp', 'hound', 'parhel'], h_halite: ['cube', 'cluster', 'crown'], h_brine: ['nip', 'shrimp', 'regent'], h_lens: ['fry', 'lens', 'spectra'],
    h_oryx: ['fawn', 'oryx', 'lyre'], h_tortoise: ['hatch', 'dome', 'vault'], h_dune: ['ripple', 'barchan', 'erg'], h_lamp: ['wick', 'lamp', 'brazier'], h_cactus: ['bud', 'saguaro', 'bloom'], h_rope: ['knot', 'rope', 'charm'], h_ammonite: ['curl', 'ammon', 'pyrite'], h_roadrunner: ['dash', 'runner', 'blaze'], h_dragonfly: ['nymph', 'darner', 'glint'], h_mirage: ['shimmer', 'mirage', 'oasis'], h_pearl: ['spat', 'clam', 'nacre'], h_triops: ['tad', 'shield', 'triops'] };
  const NAT_TOK = { moon: { Stone: 'Rego', Void: 'Umbra', Light: 'Luma', Frost: 'Cryo', Gale: 'Aero', Spark: 'Ion', Flame: 'Sol', Tide: 'Tidal', Bloom: 'Lichen' },
    halo: { Stone: 'Mesa', Void: 'Dusk', Light: 'Aure', Frost: 'Sal', Gale: 'Sirra', Spark: 'Volt', Flame: 'Helio', Tide: 'Brine', Bloom: 'Cacti' } };
  const NAT_COL = { moon: { Stone: ['#8790b4', '#ffdf8a'], Void: ['#4a4378', '#c58bff'], Light: ['#d8c88e', '#fff6c0'], Frost: ['#78c2e6', '#b8fbff'], Gale: ['#86cfc4', '#d8fff4'], Spark: ['#6f7ad6', '#fff06a'], Flame: ['#c66f86', '#ffa070'], Tide: ['#5f8fdc', '#7adcff'], Bloom: ['#7fc09a', '#c0ff9a'] },
    halo: { Stone: ['#c89868', '#ffb86a'], Void: ['#7a4468', '#ff7ad0'], Light: ['#e6c462', '#fffbe0'], Frost: ['#dfa79c', '#e4fbff'], Gale: ['#e2bc80', '#fff2cc'], Spark: ['#e8d070', '#fff7a0'], Flame: ['#e89a4a', '#ffd23a'], Tide: ['#e0a890', '#7af0e0'], Bloom: ['#a4b85c', '#e4ff8a'] } };
  NATIVE.lost = { horned: ['d_trike', 'd_anky', 'd_stego'], longneck: ['d_bronto', 'd_brachio', 'd_para'], raptor: ['d_raptor', 'd_pachy'], serpent: ['d_titano'] }; /* the Lost World's dinosaurs: lines of their own, like the other worlds' natives */
  NAT_COL.lost = { Bloom: ['#5f9a4a', '#d4ff7a'], Stone: ['#a08a66', '#ffd88a'], Flame: ['#b8553a', '#ffb04a'], Gale: ['#5fa8a0', '#d8fff0'], Tide: ['#3f7fb0', '#8fe0ff'], Frost: ['#7ab0c8', '#d8fbff'], Spark: ['#b89a3a', '#fff06a'], Void: ['#5a4070', '#d08aff'], Light: ['#d8c070', '#fff6c0'] };
  const LEGEND = { 'earth|Core': 'l_core', 'earth|Sky': 'l_sky', 'earth|Lost World': 'l_amber', 'moon|Crater': 'lm_crater', 'moon|Core': 'lm_core', 'moon|Sky': 'lm_sky', 'halo|Core': 'lh_core', 'halo|Sky': 'lh_sky' }; /* habitat legendaries by where they live: 'body|layer or biome' -> a body of their own */
  const NATP = new Set(Object.keys(NAT_STEM).concat(['d_trike', 'd_anky', 'd_stego', 'd_bronto', 'd_brachio', 'd_para', 'd_raptor', 'd_pachy', 'd_titano', 'x_rex', 'x_mosa', 'x_tyrant', 'x_tyr_liz', 'x_tyr_toad', 'w_toad', 'w_hare', 'w_stork', 'w_moth', 'w_cock', 'w_spider', 'w_fox', 'w_tort', 'x_tyr_moon', 'x_tyr_halo', 'x_tyr_sea', 'x_mantle', 'x_warden', 'l_core', 'l_sky', 'l_amber', 'lm_crater', 'lm_core', 'lm_sky', 'lh_core', 'lh_sky', 'lw_selenaut', 'lw_ring', 'k_kilnip', 'k_burrball', 'k_flicket', 'k_ribbonfry', 'k_grubble', 'k_fluffseed', 'k_drizzlet', 'k_wishlop', 'k_emberlop', 'k_tidelop', 'k_bloomlop', 'k_pebblub', 'k_dewlet'])); const NATL = {};
  function nativeLine(id, shape) { const k = id + '|' + shape; return NATL[k] || (NATL[k] = [[shape, id, ''], [shape, id, ''], [shape, id, '']]); }
  function nativeBody(sp) { return (sp.home && sp.home.body) || (sp.recipe && sp.recipe.body) || null; }
  function nativeId(sp) { if (!sp) return null; if (sp.natId !== undefined) return sp.natId;
    if (sp.home && (sp.rarity || 0) >= 4) { const lg = LEGEND[sp.home.body + '|' + (sp.home.layer === 'Surface' ? sp.home.biome : sp.home.layer)]; if (lg) return lg; }
    if (sp.natPick) return sp.natPick; /* a kept species (or a fusion built on one) says which body it is */
    if (sp.dino && sp.home && !sp.apex) { const o2 = NATIVE.lost[sp.shape]; return o2 ? o2[(sp.natIdx != null ? sp.natIdx : (sp.seed >>> 0) % 1013) % o2.length] : null; }
    if (!sp.neon || sp.mythic || (sp.home && (sp.rarity || 0) === 3)) return null; const T = NATIVE[nativeBody(sp)], opts = T && T[sp.shape]; return opts && opts.length ? opts[(sp.natIdx != null ? sp.natIdx : (sp.seed >>> 0) % 1013) % opts.length] : null; }
  function nativeColors(body, el, seed) { const c = (NAT_COL[body] || NAT_COL.moon)[el] || NAT_COL.moon.Stone; const v = (seed >>> 3) % 3, moon = body !== 'halo';
    const b = v === 1 ? hexMix(c[0], moon ? '#6a78c8' : '#b8602a', 0.22) : v === 2 ? hexMix(c[0], moon ? '#f2ecff' : '#fff6e0', 0.3) : c[0];
    const v2 = (seed >>> 9) % 3, a = v2 === 1 ? hexMix(c[1], '#ffffff', 0.45) : v2 === 2 ? hexMix(c[1], moon ? '#c58bff' : '#ff9a5a', 0.4) : c[1];
    return { body: b, belly: hexMix(b, '#ffffff', 0.5), accent: a, dark: hexMix(b, moon ? '#141230' : '#3a1c10', 0.62), eye: '#ffffff' }; }
  function nativize(sp) { if (!nativeId(sp)) return sp; if (sp.baseSet) { sp.dims = { w: 1, l: 1, h: 1 }; return sp; } if (sp.natId !== undefined && !sp.natCol) { sp.dims = { w: 1, l: 1, h: 1 }; return sp; } /* the great ones keep the colours they were given */ if (sp.dino && !sp._big && (sp.rarity || 0) < 4) { sp._big = true; sp.size *= 1.6; } sp.colors = nativeColors(sp.dino || !nativeBody(sp) || nativeBody(sp) === 'earth' ? 'lost' : nativeBody(sp), dominant(sp.elem || [], 1)[0], sp.seed); const j = ((sp.seed >>> 7) % 5 - 2) * 0.02; sp.dims = { w: 1 + j, l: 1 + j, h: 1 + j }; return sp; } /* a native wears its world's colours and keeps its proportions (the shapes are built to fit together) */
  function nativeNames(sp) { const id = nativeId(sp); if (!id || !NAT_STEM[id]) return null; const tok = (NAT_TOK[nativeBody(sp)] || {})[dominant(sp.elem || [], 1)[0]] || 'Astro', st = NAT_STEM[id]; return (sp.rarity || 0) >= 4 ? [tok + st[2], tok + st[2], tok + st[2]] : st.map(x => tok + x); }
  const LAND_LINE = new Set(['quadruped', 'blob']); // two-legged Kin get lines of their own next, built on two-legged bodies
  const FAM_OF = { biped: 'biped', bird: 'bird', serpent: 'serpent', floater: 'floater', fish: 'water' };
  function lineClass(sp) {
    if (!sp || sp.dino || sp.mythic || (sp.neon && (sp.rarity || 0) >= 5)) return null; /* the Moon's and the Halo's Kin grow on the same lines as Earth's, changed by where they live (alienize); only the titans keep their old shapes */
    if (sp.steed || sp.fast || sp.tame) return (sp.evolveAt && sp.evolveAt[0] >= 999) || sp.fast || sp.tame || (sp.rarity || 0) >= 4 ? 'steedFull' : 'steed'; // horses you ride: camp horses, Thunderhoof and the legendary steeds are full-grown
    if ((sp.rarity || 0) >= 4) return LAND_LINE.has(sp.shape) ? 'legend' : FAM_OF[sp.shape] ? 'legend:' + FAM_OF[sp.shape] : null;
    if (LAND_LINE.has(sp.shape)) return 'land'; if (sp.shape === 'biped') return 'biped'; if (sp.shape === 'bird') return 'bird'; if (sp.shape === 'serpent') return 'serpent'; if (sp.shape === 'floater') return 'floater'; if (sp.shape === 'fish') return 'water'; return null; }
  const STARTLINE = {}; STARTLINE[U.combine(SPECIES_SEED.earth, 1)] = 1; /* Flame: the cinder kitten, not the lump of coal */
  function lineOf(sp) {
    if (sp._line !== undefined) return sp._line; { const nid = nativeId(sp); if (nid) { const full = nativeLine(nid, sp.shape), pick = sp.stages === 2 ? (NATL[nid + '|' + sp.shape + '|2'] || (NATL[nid + '|' + sp.shape + '|2'] = [full[0], full[1]])) : sp.stages === 1 ? (NATL[nid + '|' + sp.shape + '|1'] || (NATL[nid + '|' + sp.shape + '|1'] = [full[2]])) : (sp.rarity || 0) >= 4 || sp.natId !== undefined ? (NATL[nid + '|' + sp.shape + '|1'] || (NATL[nid + '|' + sp.shape + '|1'] = [full[2]])) : full; Object.defineProperty(sp, '_line', { value: pick, enumerable: false, writable: true }); return pick; } }
    if (sp.lineRef) { const LR = sp.lineRef, pickR = LINES[LR[0]] && LINES[LR[0]][LR[1]] && LINES[LR[0]][LR[1]][LR[2]]; if (pickR) { Object.defineProperty(sp, '_line', { value: pickR, enumerable: false, writable: true }); return pickR; } } /* a kept species (or a fusion built on one) names its line outright */
    const cls = lineClass(sp); if (!cls) return (sp._line = null);
    const el = dominant(sp.elem || [], 1)[0];
    if (cls.startsWith('legend:')) { const T2 = LINES[cls.slice(7)], o2 = T2 && (T2[el] || T2._); const first = o2 && o2[0]; const one = first ? [first[first.length - 1]] : null; Object.defineProperty(sp, '_line', { value: one, enumerable: false, writable: true }); return one; } // a legendary bird, fish or serpent is the grandest form of its element's first line
    const T = LINES[cls]; const opts = T[el] || T._ || null; if (!opts) return (sp._line = null);
    const fl = STARTLINE[sp.seed]; const pick = opts[fl != null && fl < opts.length ? fl : ((sp.seed >>> 0) % 1009) % opts.length]; /* the first three you meet are chosen by hand, not by the dice */
    Object.defineProperty(sp, '_line', { value: pick, enumerable: false, writable: true }); return pick; // not saved: worked out again from the species every time
  }
  /* Every form's own name, in the order of LINES. A name is made from what the Kin is, and it grows with the Kin the way the body does. */
  const KNAMES = {"land":{"Flame":[["Kindlet","Scaldra","Pyrodrax"],["Sootkit","Emberjag"],["Coalby","Smoggle","Volcrag"],["Scortoad"]],"Tide":[["Jellip","Stingsail","Krakenaut"],["Shellit","Shellarch"],["Bubblit","Puffspine","Glowjaw"],["Turtide"]],"Bloom":[["Podlet","Sprigling","Oakenstride"],["Bulbop","Snaptrap"],["Leafkit","Bramblix"],["Rosequill"]],"Stone":[["Pebblet","Bouldur","Montitan"],["Druzlet","Crystinger"],["Gargrim"],["Rhinore"]],"Gale":[["Zephkit","Zephox","Zephyrtail"],["Nimblet","Nimbrawl","Cyclonimb"],["Cumuram"],["Glidrel"]],"Frost":[["Snobble","Snowgrum","Yetundra"],["Frostkit","Rimefang"],["Drippick","Glacadon"],["Tuskfloe"]],"Spark":[["Zapplet","Zaporb","Teslark"],["Statikit","Thundrynx"],["Ampbug","Ampstag","Ampercules"],["Jolthare"]],"Void":[["Murklet","Murkshade","Murkreaper"],["Duskit","Eclipurr"],["Inklot","Tarhowl","Abysmaw"],["Shadekit","Umbrackal"]],"Light":[["Lumifawn","Lumihart"],["Flickmote","Lanternoth"],["Beamlet","Coronet","Solmane"],["Lumicorn"]]},"biped":{"Flame":[["Embimp","Torchdrill","Magmarilla"],["Wickit","Waxolos"],["Blazanda"]],"Tide":[["Tadplop","Ribbrook","Sumocroak"],["Otterip","Clamotter"],["Gillaxo"]],"Bloom":[["Sporelet","Shroomlance","Mycelder"],["Mantlet","Orchiscythe"],["Mossloth"]],"Stone":[["Starsnout","Pickmole","Drillmaul"],["Pangolet","Pangoplate"],["Menhirune"]],"Gale":[["Flitpup","Galewing","Tempestrix"],["Lemurlet","Aerolemur"],["Swingale"]],"Frost":[["Floelet","Glaciskate","Frostmarshal"],["Snowcub","Bergbear"],["Rimestoat"]],"Spark":[["Tickbot","Coiltroop","Thundermek"],["Joltjoey","Voltaroo"],["Conductrix"]],"Void":[["Puppit","Stringette","Stringmaster"],["Ayelurk","Hexaye"],["Lockjaw"]],"Light":[["Prismlet","Prismguard","Prismadin"],["Meerpip","Solsentry"],["Solbruin"]]},"bird":{"Flame":[["Emberpip","Flarestrel","Pyrenix"],["Cindrobin","Blazebreast"],["Magmature"]],"Tide":[["Gullip","Gullwave","Albatide"],["Pufflit","Puffintide"],["Marshlance"]],"Bloom":[["Peapip","Peafrond","Bloomplume"],["Cygbud","Lotuswan"],["Humbloom"]],"Stone":[["Pebblemu","Cragemu","Terrorcrag"],["Hornpip","Cragbill"],["Stonebill"]],"Gale":[["Gustlet","Gusthawk","Tempeagle"],["Skimlet","Slipstream"],["Frigale"]],"Frost":[["Owlflake","Snowhoot","Aurorowl"],["Cranelet","Rimecrane"],["Snowgander"]],"Spark":[["Zapip","Cockavolt","Thundercrest"],["Zipfisher","Kingflash"],["Lyrezap"]],"Void":[["Ravlet","Ravenoir","Ravenarch"],["Nightchurr","Potoom"],["Cassowraith"]],"Light":[["Squablet","Dovelume","Halodove"],["Gildpip","Gildplume"],["Sunibis"]]},"serpent":{"Flame":[["Wrigglember","Hornscorch","Magmyrm"],["Cinderpede","Magmapede"],["Cobraze"]],"Tide":[["Elverip","Morayne","Leviatide"],["Seasloop","Azurslug"],["Kraitide"]],"Bloom":[["Inchlet","Vinecoil","Florapent"],["Dewsnail","Shroomshell"],["Canopython"]],"Stone":[["Loamlet","Dunemaw","Titanmaw"],["Pebblepede","Platepede"],["Basilith"]],"Gale":[["Ribbreeze","Cirrocoil","Stratodrake"],["Glidelet","Paraglide"],["Plumecoatl"]],"Frost":[["Rimegrub","Sleetcoil","Glaciwyrm"],["Iceel","Auroreel"],["Hailrattle"]],"Spark":[["Wirelet","Eelvolt","Thundracoil"],["Coilet","Teslaconda"],["Rattlewatt"]],"Void":[["Duskgrub","Noctadder","Nullwyrm"],["Latchling","Abysslatch"],["Twinfang"]],"Light":[["Glowlet","Gildcobra","Solcobra"],["Lampeel","Beaconeel"],["Prismboa"]]},"floater":{"Flame":[["Cinderfleck","Flarewisp","Wispyrant"],["Paperglow","Dragonglow"],["Cometail"]],"Tide":[["Dripple","Spoutsprite","Tidalune"],["Clionel","Abysseraph"],["Spiralus"]],"Bloom":[["Fluffseed","Dandepuff","Dandeking"],["Sporbit","Fungloon"],["Whirlseed"]],"Stone":[["Hoverpeb","Orbistone","Aerisle"],["Lodelet","Lodorbit"],["Meteorb"]],"Gale":[["Kitelet","Kiteframe","Kitedrake"],["Balloonip","Aeroloon"],["Tinklegale"]],"Frost":[["Flakelet","Crystaflake","Blizzastar"],["Huffrost","Frostgeist"],["Auroribbon"]],"Spark":[["Plasmote","Teslorb","Stormocle"],["Bulblink","Chandelamp"],["Magnip"]],"Void":[["Eyelet","Oculump","Panoptis"],["Maskling","Shroudmask"],["Singulon"]],"Light":[["Halolet","Halowing","Haloseraph"],["Twinklet","Stellume"],["Crescelune"]]},"water":{"Flame":[["Emberfin","Lionflare","Infernomane"],["Veilbet","Blazeveil"],["Jestflame"]],"Tide":[["Minnip","Reefang","Megafang"],["Curlhorse","Curlstallion"],["Mantide"]],"Bloom":[["Algalet","Koipetal","Lotudrake"],["Frondlet","Fronddrake"],["Bloomhorn"]],"Stone":[["Grumplet","Stonegrump","Reeftitan"],["Fossilet","Fossilcanth"],["Mailcat"]],"Gale":[["Finflit","Kitefin","Spoutrider"],["Sailet","Galleonfin"],["Gusthatchet"]],"Frost":[["Charlet","Arctichar","Rimepike"],["Clearlet","Crystalfin"],["Narwhail"]],"Spark":[["Fizzfry","Neontra","Sabrestorm"],["Torplet","Voltaray"],["Whiskwatt"]],"Void":[["Dimlet","Fangdeep","Abyssgulp"],["Peeplet","Domegaze"],["Spectrafin"]],"Light":[["Glimlet","Flutterfin","Solmola"],["Gildfin","Celestifin"],["Lunafin"]]}};
  function craftedNames(sp) { const nn = nativeNames(sp); if (nn) return nn; const cls = lineClass(sp); if (!cls || !KNAMES[cls]) return null; const el = dominant(sp.elem || [], 1)[0]; const T = LINES[cls], opts = T && T[el], L = lineOf(sp); if (!opts || !L) return null; const i = opts.indexOf(L), nm = KNAMES[cls][el] && KNAMES[cls][el][i]; if (!nm || nm.length !== L.length) return null; return nm.length === 1 ? [nm[0], nm[0], nm[0]] : nm.length === 2 ? [nm[0], nm[1], nm[1]] : nm.slice(); }
  function formName(line, i) { for (const cls in KNAMES) for (const el in KNAMES[cls]) { const k = (LINES[cls][el] || []).indexOf(line); if (k >= 0) return (KNAMES[cls][el][k] || [])[i] || null; } return null; } // the crafted name of one form on a line (for the picture sheets)
  function maxStage(sp) { const L = lineOf(sp); return L ? L.length : 3; }
  // how grown-up a stage looks (1 young, 2 middle, 3 full): a two-stage line goes young to full, a single form is full-grown
  function lookOf(sp, stage) { const n = maxStage(sp); const st = Math.min(stage || 1, n); return n === 1 ? 3 : n === 2 ? (st === 1 ? 1 : 3) : st; }
  function formOf(sp, stage) { const L = lineOf(sp); if (!L) return { shape: sp.shape, plan: null, anchor: null, look: Math.min(3, stage || 1) }; const f = L[Math.min(stage || 1, L.length) - 1]; return { shape: f[0], plan: f[1], anchor: f[2], look: lookOf(sp, stage) }; }
  // the power that comes with growing up, on the same curve whatever the line's length (a single-form Kin grows into it by level)
  function maturity(k) { const n = maxStage(k.sp); if (n === 1) return k.level >= k.sp.evolveAt[1] ? 2 : k.level >= k.sp.evolveAt[0] ? 1 : 0; return (Math.min(k.stage, n) - 1) * 2 / (n - 1); }
  // ---- individuals ----
  function create(sp, level, rng) {
    const r = rng || U.rng(Math.floor(Math.random() * 1e9));
    const iv = {}; for (const k of STAT_KEYS) iv[k] = 0.92 + r() * 0.16;
    let stage = 1; while (stage < maxStage(sp) && level >= sp.evolveAt[stage - 1]) stage++;
    const k = { id: Math.floor(r() * 1e9), sp, level, xp: 0, iv, stage, hp: 0, status: null, nick: null };
    k.hp = stats(k).hp;
    return k;
  }
  // ---- roles: every species leans one way, like base stats do. A Guardian soaks hits, a Bruiser hits hard up close, a Mystic throws
  // its element, a Striker hits hard both ways but breaks easily, a Racer goes first and is hard to touch, an Allrounder does a bit of
  // everything. Picked from the species' seed, nudged by its body, so it never changes and older saves get one too. def is the guard
  // stat: blows land against it ----
  const ROLES = {
    guardian:   { name: 'Guardian',   hp: 1.45, atk: 0.8,  pow: 0.8,  spd: 0.75, agi: 0.9,  def: 1.55, txt: 'Built to take hits. Slow, very hard to wear down.' },
    bruiser:    { name: 'Bruiser',    hp: 1.15, atk: 1.4,  pow: 0.7,  spd: 0.9,  agi: 0.85, def: 1.1,  txt: 'Hits hard with its body, and can take a few back.' },
    mystic:     { name: 'Mystic',     hp: 0.95,  atk: 0.7,  pow: 1.45, spd: 1.0,  agi: 1.05, def: 0.9,  txt: 'Throws its element hard. Fragile up close.' },
    striker:    { name: 'Striker',    hp: 0.85, atk: 1.3,  pow: 1.25, spd: 1.1,  agi: 0.9,  def: 0.8,  txt: 'Hits hard every way, and breaks easily.' },
    racer:      { name: 'Racer',      hp: 0.85, atk: 1.0,  pow: 0.9,  spd: 1.55, agi: 1.3,  def: 0.8,  txt: 'Moves first and is hard to land a blow on.' },
    allrounder: { name: 'Allrounder', hp: 1,    atk: 1,    pow: 1,    spd: 1,    agi: 1,    def: 1,    txt: 'A bit of everything, no weak spot.' },
  };
  const ROLE_LEAN = { quadruped: { bruiser: 3, racer: 1 }, biped: { bruiser: 1, striker: 2, mystic: 1 }, serpent: { racer: 2, striker: 1 }, blob: { guardian: 4 }, bird: { racer: 3, striker: 1 }, floater: { mystic: 4 }, fish: { racer: 3 }, raptor: { striker: 2, racer: 2 }, longneck: { guardian: 4 }, horned: { guardian: 2, bruiser: 2 } };
  const ROLE_MEMO = {};
  function roleOf(sp) { if (!sp) return 'allrounder'; const key = sp.seed; if (ROLE_MEMO[key]) return ROLE_MEMO[key];
    const w = { guardian: 2, bruiser: 2, mystic: 2, striker: 2, racer: 2, allrounder: 2 }; for (const r in (ROLE_LEAN[sp.shape] || {})) w[r] += ROLE_LEAN[sp.shape][r];
    if (sp.legend || sp.mythic) { w.allrounder += 6; } const tot = Object.values(w).reduce((a, b) => a + b, 0); let x = ((U.strHash('role:' + sp.seed) >>> 0) % 1000) / 1000 * tot, out = 'allrounder';
    for (const r in w) { x -= w[r]; if (x < 0) { out = r; break; } } return (ROLE_MEMO[key] = out); }
  // ---- three worlds, three airs. Earth is the middle. The Moon is near-weightless: Kin from heavier worlds can't get their footing
  // and hit like they're swinging underwater. Halo is heavy, thick air and a pull that drags: Moon Kin have no muscle for it and are
  // close to worthless there, and Halo Kin taken to the Moon have nothing to push against and slow to a crawl. Two Kin from the same
  // world fighting away from home are cut alike ----
  const AIR = {
    earth: { moon: { hit: 0.5, spd: 0.7 }, halo: { hit: 0.5, spd: 0.5 } },
    moon:  { earth: { hit: 0.5, spd: 0.7 }, halo: { hit: 0.2, spd: 0.4 } },
    halo:  { earth: { hit: 0.5, spd: 0.6 }, moon: { hit: 0.55, spd: 0.1 } },
  };
  const HOME = { hit: 1, spd: 1 };
  function homeBody(sp) { return sp && !sp.dino ? ((sp.home && sp.home.body) || (sp.recipe && sp.recipe.body) || null) : null; }
  function awayOf(k, here) { here = here || (typeof G !== 'undefined' && G.worldId) || 'earth'; const b = homeBody(k && k.sp); return (b && b !== here && AIR[b] && AIR[b][here]) || HOME; }
  function stats(k) {
    const g = growth(k.level) * (1 + 0.22 * maturity(k)) * Math.pow(1.08, k.sp.gen || 0);
    const s = {};
    const R = ROLES[roleOf(k.sp)];
    for (const key of STAT_KEYS) s[key] = Math.max(1, Math.round(k.sp.base[key] * g * k.iv[key] * R[key]));
    s.def = Math.max(1, Math.round((k.sp.base.atk * k.iv.atk + k.sp.base.pow * k.iv.pow) / 2 * g * R.def));
    s.hp = Math.round(s.hp * 2.2);
    if (k.shiny) for (const key of STAT_KEYS) s[key] = Math.round(s[key] * 1.18); /* a shining one: the same creature, a sixth better at everything */
    if (k.equip) for (const slot in k.equip) { const id = k.equip[slot], it = ITEMS[id]; if (it && it.boost) { const m = it.relic && typeof Relics !== 'undefined' ? Relics.mul(id) : 1; for (const key in it.boost) s[key] = Math.round(s[key] * (1 + it.boost[key] * m)); } }
    return s;
  }
  function name(k) { return k.nick || (k.shiny ? '✦ ' : '') + (k.sp.names[lookOf(k.sp, k.stage) - 1] || k.sp.names[0]); }
  // ---- moves. A Kin's moves come from what it is: its body decides how it strikes (a bird pecks and dives, a serpent bites and lashes),
  // its elements decide what it throws, and each species draws its own from those pools, so two Flame Kin rarely fight alike.
  // fx names the picture the battle plays (battle.js). Order is fixed: [strike, element move, helping move, grown move (stage 2+), technique].
  const EWORD = { Flame: 'Ember', Tide: 'Tide', Bloom: 'Thorn', Stone: 'Boulder', Gale: 'Gale', Frost: 'Frost', Spark: 'Shock', Void: 'Shadow', Light: 'Radiant' };
  const ACT = { Bite: { fx: 'bite', pw: 1, acc: 0.95 }, Claw: { fx: 'claw', pw: 0.9, acc: 0.95, crit: true, desc: 'Crits often.' }, Rush: { fx: 'rush', pw: 1.06, acc: 0.9 }, Slam: { fx: 'slam', pw: 1.16, acc: 0.84, desc: 'Heavy, less sure.' },
    Flurry: { fx: 'flurry', pw: 0.86, acc: 1, desc: 'Never misses its mark.' }, Peck: { fx: 'flurry', pw: 0.9, acc: 0.98 }, Dive: { fx: 'dive', pw: 1.12, acc: 0.88 }, Cut: { fx: 'slash', pw: 1, acc: 0.95 }, Lash: { fx: 'tail', pw: 0.97, acc: 0.95 }, Drill: { fx: 'drill', pw: 0.88, acc: 0.95, pierce: true, desc: 'Goes through Guard.' } };
  const STRIKES = { quadruped: ['Bite', 'Claw', 'Rush'], biped: ['Slam', 'Flurry', 'Cut'], bird: ['Peck', 'Dive', 'Cut'], serpent: ['Bite', 'Lash', 'Drill'], fish: ['Rush', 'Lash', 'Bite'], floater: ['Slam', 'Drill', 'Rush'], blob: ['Slam', 'Rush', 'Flurry'], raptor: ['Claw', 'Bite', 'Dive'], longneck: ['Lash', 'Slam', 'Rush'], horned: ['Rush', 'Slam', 'Drill'] };
  const CAST = { // four thrown moves an element: [name, fx, power x, accuracy, flag]
    Flame: [['Flare Burst', 'own', 1, 0.9], ['Fire Wheel', 'ringin', 1.0, 0.88, 'burn'], ['Meteor Shower', 'rain', 1.1, 0.82, 'burn'], ['Heat Ray', 'beam', 0.95, 0.96]],
    Tide: [['Rip Current', 'own', 1, 0.9], ['Hydro Jet', 'beam', 0.96, 0.96], ['Bubble Barrage', 'volley', 0.9, 1], ['Monsoon', 'rain', 1.1, 0.84]],
    Bloom: [['Leaf Storm', 'own', 1, 0.9], ['Spore Cloud', 'cloud', 0.88, 0.98, 'poison'], ['Seed Volley', 'volley', 0.94, 0.97], ['Root Snare', 'ground', 1.02, 0.88, 'poison']],
    Stone: [['Rock Throw', 'own', 1.02, 0.9], ['Quake', 'ground', 1.1, 0.85], ['Sandblast', 'beam', 0.94, 0.96], ['Rockfall', 'rain', 1.12, 0.82]],
    Gale: [['Gust', 'own', 1, 0.92], ['Air Slicer', 'volley', 0.94, 0.98, 'crit'], ['Downburst', 'rain', 1.08, 0.85], ['Vacuum', 'ringin', 1, 0.9, 'pierce']],
    Frost: [['Icicle Spear', 'own', 1, 0.9], ['Blizzard', 'cloud', 1.0, 0.88, 'frost'], ['Frost Ray', 'beam', 0.96, 0.96], ['Hailstorm', 'rain', 1.08, 0.83, 'frost']],
    Spark: [['Thunderbolt', 'own', 1.04, 0.88], ['Arc Lash', 'beam', 0.95, 0.96], ['Ball Lightning', 'orb', 1.1, 0.82, 'shock'], ['Static Field', 'ringin', 0.9, 0.95, 'shock']],
    Void: [['Null Wave', 'own', 1, 0.92], ['Dark Ray', 'beam', 0.96, 0.96, 'pierce'], ['Grave Hands', 'ground', 1.02, 0.88, 'curse'], ['Night Rain', 'rain', 1.06, 0.85, 'curse']],
    Light: [['Sun Pillar', 'own', 1.02, 0.9], ['Dawn Beam', 'beam', 0.96, 0.96], ['Starfall', 'rain', 1.1, 0.84], ['Halo Burst', 'ringin', 1, 0.92, 'drain']],
  };
  const FLAGDESC = { crit: 'Crits often.', drain: 'Heals a third of the damage dealt.', pierce: 'Goes through Guard.', burn: 'May burn: hurts every turn.', poison: 'May poison: hurts more every turn.', frost: 'May frostbite: hurts every turn.', shock: 'May shock: it can lose its turn.', curse: 'May curse: hurts every turn.' };
  const AILS = { burn: 1, poison: 1, frost: 1, shock: 1, curse: 1 };
  // techniques: a last move learned in an incubator or from a teacher, three an element, stronger than anything the wild teaches. Which one a Kin learns depends on the Kin.
  const TECHLIST = [
    { name: 'Inferno', elem: 'Flame', kind: 'spec', power: 96, acc: 0.85, crit: true, fx: 'own', ail: 'burn', ailP: 0.45, desc: 'Crits often; may burn.' },
    { name: 'Eruption', elem: 'Flame', kind: 'spec', power: 104, acc: 0.78, fx: 'erupt', ail: 'burn', ailP: 0.45, desc: 'Heavy; may burn.' },
    { name: 'Phoenix Dive', elem: 'Flame', kind: 'phys', power: 92, acc: 0.9, drain: true, fx: 'dive', desc: 'Heals a third of the damage dealt.' },
    { name: 'Riptide', elem: 'Tide', kind: 'phys', power: 84, acc: 0.95, drain: true, fx: 'rush', desc: 'Heals a third of the damage dealt.' },
    { name: 'Tsunami', elem: 'Tide', kind: 'spec', power: 100, acc: 0.82, fx: 'own', desc: 'A wall of water. Heavy, less sure.' },
    { name: 'Maelstrom', elem: 'Tide', kind: 'spec', power: 88, acc: 0.92, pierce: true, fx: 'ringin', desc: 'Goes through Guard.' },
    { name: 'Regrowth', elem: 'Bloom', kind: 'util', desc: 'Heals half of max health.' },
    { name: 'Thorn Cage', elem: 'Bloom', kind: 'spec', power: 90, acc: 0.9, pierce: true, fx: 'ground', ail: 'poison', ailP: 0.45, desc: 'Goes through Guard; may poison.' },
    { name: 'Bloom Burst', elem: 'Bloom', kind: 'spec', power: 86, acc: 0.94, drain: true, fx: 'cloud', desc: 'Heals a third of the damage dealt.' },
    { name: 'Bulwark', elem: 'Stone', kind: 'util', desc: 'Halves the next two hits taken.' },
    { name: 'Landslide', elem: 'Stone', kind: 'spec', power: 102, acc: 0.8, fx: 'rain', desc: 'Heavy, less sure.' },
    { name: 'Fissure', elem: 'Stone', kind: 'phys', power: 94, acc: 0.86, crit: true, fx: 'slam', desc: 'Crits often.' },
    { name: 'Tailwind', elem: 'Gale', kind: 'util', desc: 'Strikes first next turn and dodges better all fight.' },
    { name: 'Cyclone', elem: 'Gale', kind: 'spec', power: 94, acc: 0.88, fx: 'own', desc: 'A twister that fills the field.' },
    { name: 'Sky Hammer', elem: 'Gale', kind: 'phys', power: 96, acc: 0.85, crit: true, fx: 'dive', desc: 'Crits often.' },
    { name: 'Deep Freeze', elem: 'Frost', kind: 'spec', power: 92, acc: 0.9, pierce: true, fx: 'own', ail: 'frost', ailP: 0.45, desc: 'Goes through Guard; may frostbite.' },
    { name: 'Avalanche', elem: 'Frost', kind: 'spec', power: 102, acc: 0.8, fx: 'rain', ail: 'frost', ailP: 0.45, desc: 'Heavy; may frostbite.' },
    { name: 'Glacier Fang', elem: 'Frost', kind: 'phys', power: 90, acc: 0.92, crit: true, fx: 'bite', desc: 'Crits often.' },
    { name: 'Overload', elem: 'Spark', kind: 'phys', power: 98, acc: 0.8, crit: true, fx: 'rush', ail: 'shock', ailP: 0.45, desc: 'Crits often; may shock.' },
    { name: 'Thunderstorm', elem: 'Spark', kind: 'spec', power: 100, acc: 0.82, fx: 'own', desc: 'Bolt after bolt.' },
    { name: 'Rail Bolt', elem: 'Spark', kind: 'spec', power: 88, acc: 0.95, pierce: true, fx: 'beam', desc: 'Goes through Guard.' },
    { name: 'Null Field', elem: 'Void', kind: 'spec', power: 86, acc: 0.95, pierce: true, fx: 'own', desc: 'Goes through Guard.' },
    { name: 'Eclipse', elem: 'Void', kind: 'spec', power: 90, acc: 0.9, drain: true, fx: 'ringin', desc: 'Heals a third of the damage dealt.' },
    { name: 'Soul Rend', elem: 'Void', kind: 'phys', power: 94, acc: 0.88, crit: true, fx: 'claw', ail: 'curse', ailP: 0.45, desc: 'Crits often; may curse.' },
    { name: 'Radiance', elem: 'Light', kind: 'spec', power: 90, acc: 0.9, drain: true, fx: 'own', desc: 'Heals a third of the damage dealt.' },
    { name: 'Supernova', elem: 'Light', kind: 'spec', power: 104, acc: 0.78, fx: 'nova', desc: 'Heavy, less sure.' },
    { name: 'Judgement', elem: 'Light', kind: 'spec', power: 92, acc: 0.9, pierce: true, fx: 'rain', desc: 'Goes through Guard.' },
  ];
  const TECH = {}; for (const t of TECHLIST) TECH[t.name] = t;
  // signature attacks: one move that only this Kin has, with its own painted effect and sound (battle.js SIGFX). The legendaries first; keyed by the body they wear.
  const SIGS = {
    l_core: { name: 'Anvil Fall', elem: 'Stone', power: 114, acc: 0.9, crit: true, desc: 'Its hammer comes down. Crits often.' },
    l_sky: { name: 'Sky Spout', elem: 'Gale', power: 110, acc: 0.94, pierce: true, desc: 'A spout from under you. Goes through Guard.' },
    l_amber: { name: 'Amber Tomb', elem: 'Stone', power: 112, acc: 0.92, pierce: true, desc: 'Sealed in amber, then broken. Goes through Guard.' },
    lm_crater: { name: 'Fallen Star', elem: 'Spark', power: 118, acc: 0.86, ail: 'shock', ailP: 0.5, desc: 'It lets the star drop. May shock.' },
    lm_core: { name: 'Orbit Crush', elem: 'Stone', power: 114, acc: 0.9, crit: true, desc: 'Its three rings close. Crits often.' },
    lm_sky: { name: 'Crescent Decree', elem: 'Light', power: 108, acc: 0.95, drain: true, desc: 'Two crescents cross. Heals a third of the damage dealt.' },
    lh_core: { name: 'Ring of Cinders', elem: 'Flame', power: 114, acc: 0.9, ail: 'burn', ailP: 0.6, desc: 'Fire up through a brass ring. May burn.' },
    lh_sky: { name: 'Loosed Storm', elem: 'Spark', power: 116, acc: 0.88, ail: 'shock', ailP: 0.5, desc: 'It lets the storm out. May shock.' },
    lw_selenaut: { name: 'Moons in Tow', elem: 'Light', power: 112, acc: 0.92, crit: true, desc: 'Its little moons, one after another. Crits often.' },
    lw_ring: { name: 'Closing Ring', elem: 'Spark', power: 112, acc: 0.92, pierce: true, desc: 'The two halves of the ring meet. Goes through Guard.' },
    x_mantle: { name: 'Mantle Breach', elem: 'Void', power: 116, acc: 0.88, ail: 'curse', ailP: 0.5, desc: 'The ground opens. May curse.' },
    x_rex: { name: 'Ember Maw', elem: 'Flame', power: 120, acc: 0.86, ail: 'burn', ailP: 0.5, desc: 'Jaws of fire. May burn.' },
    // the tyrants: not yours to have, but each kind fights like itself. No element of their own here: a tyrant's is whatever his village made him.
    x_tyr_liz: { name: 'Lock and Key', power: 80, acc: 0.9, pierce: true, desc: 'Keychain locks you in. Goes through Guard.' },
    x_tyr_toad: { name: 'Belly Laugh', power: 78, acc: 0.92, drain: true, desc: 'Bigmouth laughs at you, and feels better for it. Heals a third of the damage dealt.' },
    x_tyrant: { name: 'Boulder Clap', power: 84, acc: 0.86, crit: true, desc: 'Two fists of rock, with you between. Crits often.' },
    x_tyr_moon: { name: 'Glass Sting', power: 80, acc: 0.9, ail: 'shock', ailP: 0.5, desc: 'Its long arms come down. May shock.' },
    x_tyr_halo: { name: 'Cinder Stampede', power: 84, acc: 0.86, ail: 'burn', ailP: 0.5, desc: 'It lowers its head and comes. May burn.' },
    x_tyr_sea: { name: 'Reef Coil', power: 80, acc: 0.9, pierce: true, desc: 'It winds round you and tightens. Goes through Guard.' },
    // the other bosses (these Kin grow through three stages, so 8 a stage is added three times: the numbers here are low on purpose). x_vexmaw and x_gravemaw are the Kinmaster's two (sp.sigId), x_splice the thing in the lab (sp.sigId), x_warlord a hold's warlord (kin.sigId), x_warden by its body.
    x_vexmaw: { name: 'Twelve Chains', power: 100, acc: 0.9, ail: 'curse', ailP: 0.6, desc: 'One for every hold he took. May curse.' },
    x_gravemaw: { name: 'Grave Fire', power: 92, acc: 0.9, ail: 'burn', ailP: 0.5, desc: 'Hands of fire out of the ground. May burn.' },
    x_warden: { name: 'Basalt Cage', power: 88, acc: 0.88, crit: true, desc: 'The columns stand up round you. Crits often.' },
    x_warlord: { name: "Warlord's Standard", power: 84, acc: 0.92, pierce: true, desc: 'He plants his banner in you. Goes through Guard.' },
    x_splice: { name: 'Unstable Splice', power: 90, acc: 0.9, ail: 'poison', ailP: 0.5, desc: 'It should not hold together, and does not. May poison.' },
    x_mosa: { name: 'Drowning Deep', elem: 'Tide', power: 112, acc: 0.92, drain: true, desc: 'A whirlpool, then the sea itself. Heals a third of the damage dealt.' },
  };
  // ...and the fused Kin: every recipe's Kin has one too, made from its two parents. id 'f_<planet's first letter><recipe number>', with a 'd' for the dark path of a fork.
  // name and what it does besides damage; the element is the Kin's own, the power rises with how deep in the recipes it sits.
  /*FSIG-START (written by tools/art/sig_data.py from tools/art/sigs/*.json: do not edit by hand)*/
  const FSIG = {
    f_e0: ["Moonroot Tide", 'drain'], f_e1: ["Horn Tide", 'shock'], f_e2: ["Blizzard Spout", 'frost'], f_e3: ["Summit Beam", 'crit'],
    f_e3d: ["Hollow Mountain", 'curse'], f_e4: ["Glacier Fist", 'crit'], f_e5: ["Frozen Tide", 'frost'], f_e6: ["Boulder Surf", 'pierce'],
    f_e7: ["Fire Whirl", 'burn'], f_e8: ["Acorn Squall", 'crit'], f_e9: ["Dawn Pyre", 'drain'], f_e9d: ["Ash Mountain", 'curse'],
    f_e10: ["Spore Gale", 'poison'], f_e11: ["Antler Blaze", 'burn'], f_e12: ["Frozen Strings", 'frost'], f_e13: ["Spore Stampede", 'poison'],
    f_e14: ["Old Growth", 'drain'], f_e15: ["Three-Eyed Volt", 'shock'], f_e15d: ["Murder of Sparks", 'curse'], f_e16: ["Stone Broadside", 'pierce'],
    f_e17: ["Frostcap Bite", 'frost'], f_e18: ["Marionette Mountain", 'crit'], f_e19: ["Cinder Crown", 'burn'], f_e20: ["Tidepool Bloom", 'drain'],
    f_e21: ["Seraph Current", 'shock'], f_e22: ["Aurora Howl", 'crit'], f_e22d: ["Black Ice", 'curse'], f_e23: ["Lightning Rod", 'pierce'],
    f_e24: ["Avalanche Sail", 'crit'], f_e25: ["Ice Age", 'frost'], f_e26: ["Iceberg Crash", 'pierce'], f_e27: ["Sandstone Cyclone", 'crit'],
    f_e28: ["Heartwood Light", 'drain'], f_e28d: ["Eclipse Oak", 'curse'], f_e29: ["Thunder Forge", 'crit'], f_m0: ["Lantern Quake", 'shock'],
    f_m1: ["Glowtrail", 'poison'], f_m2: ["Low-Gravity Stomp", 'crit'], f_m3: ["Shell Flare", 'burn'], f_m3d: ["Crater Claw", 'curse'],
    f_m4: ["Moss Leap", 'drain'], f_m5: ["Caldera", 'burn'], f_m6: ["Spark Hop", 'shock'], f_m7: ["Ray Crater", 'burn'],
    f_m8: ["Afterburner", 'burn'], f_m9: ["Lichen Halo", 'drain'], f_m9d: ["Hollow Shell", 'curse'], f_m10: ["Geode Gust", 'pierce'],
    f_m11: ["Phase Horns", 'frost'], f_m12: ["String of Fire", 'burn'], f_m13: ["New Moon Cut", 'crit'], f_m14: ["Druse Spark", 'shock'],
    f_m15: ["Full Geode", 'crit'], f_m15d: ["Dark Side", 'curse'], f_m16: ["Mochi Pound", 'burn'], f_m17: ["Diving Bell", 'pierce'],
    f_m18: ["False Dawn", 'burn'], f_m19: ["Ice Knight", 'frost'], f_m20: ["Garden Crater", 'poison'], f_m21: ["Wyrm Circuit", 'shock'],
    f_m22: ["Moonflower", 'drain'], f_m22d: ["Night Mallet", 'curse'], f_m23: ["Ember Spiral", 'burn'], f_m24: ["Bubble Stream", 'drain'],
    f_m25: ["Wide-Eyed Dark", 'curse'], f_m26: ["Lamp Tide", 'drain'], f_m27: ["Eclipse Crab", 'curse'], f_m28: ["Sickle Dawn", 'crit'],
    f_m28d: ["Sickle Dusk", 'curse'], f_m29: ["Moons of Its Own", 'crit'], f_h0: ["Barchan Bloom", 'poison'], f_h1: ["Spine Roller", 'crit'],
    f_h2: ["Brine Blossom", 'drain'], f_h3: ["Mirror Salt", 'drain'], f_h3d: ["Dead Sea", 'curse'], f_h4: ["Nimbus Wade", 'drain'],
    f_h5: ["Salt Sun", 'pierce'], f_h6: ["Shell and Stilt", 'crit'], f_h7: ["Salt Wind", 'pierce'], f_h8: ["Regent's Rings", 'pierce'],
    f_h9: ["Glass Dune", 'crit'], f_h9d: ["Buried Sun", 'curse'], f_h10: ["Year Rings", 'crit'], f_h11: ["Ringtail Bolt", 'shock'],
    f_h12: ["False Sun Flower", 'drain'], f_h13: ["Crystal Hump", 'burn'], f_h14: ["Pool Current", 'shock'], f_h15: ["Parhelion", 'shock'],
    f_h15d: ["Black Sun Dog", 'curse'], f_h16: ["Brass Saguaro", 'crit'], f_h17: ["Heat Shimmer", 'burn'], f_h18: ["Corona Frill", 'shock'],
    f_h19: ["Ring Runner", 'shock'], f_h20: ["Fulgurite Garden", 'poison'], f_h21: ["Gilded Barrel", 'crit'], f_h22: ["Dawn Darner", 'shock'],
    f_h22d: ["Dusk Darner", 'curse'], f_h23: ["Storm Feelers", 'shock'], f_h24: ["Stilt Spark", 'shock'], f_h25: ["Oasis That Isn't", 'curse'],
    f_h26: ["Lake Lightning", 'shock'], f_h27: ["Hot Air", 'curse'], f_h28: ["Sprint Tide", 'drain'], f_h28d: ["Undertow", 'curse'],
    f_h29: ["False Oasis", 'curse'] };
  /*FSIG-END*/
  const FSIG_DESC = { crit: 'Crits often.', pierce: 'Goes through Guard.', drain: 'Heals a third of the damage dealt.', burn: 'May burn.', poison: 'May poison.', frost: 'May frostbite.', shock: 'May shock.', curse: 'May curse.' };
  function fusedSig(sp) { const rc = sp && sp.fusion && sp.recipe; if (!rc || rc.body == null) return null; const id = 'f_' + rc.body[0] + rc.i + (rc.fork ? 'd' : ''), g = FSIG[id]; if (!g) return null;
    const fl = g[1], m = { name: g[0], elem: dominant(sp.elem, 1)[0], kind: 'spec', fx: 'own', sig: id, power: rc.i < 10 ? 88 : rc.i < 20 ? 92 : rc.i < 27 ? 96 : 100, acc: fl === 'crit' ? 0.88 : fl === 'pierce' || fl === 'drain' ? 0.92 : 0.9, desc: 'Its own. ' + FSIG_DESC[fl] };
    if (fl === 'crit' || fl === 'pierce' || fl === 'drain') m[fl] = true; else { m.ail = fl; m.ailP = 0.45; } return m; }
  function sigFor(sp, k) { const id = sp ? (k && k.sigId) || sp.sigId || nativeId(sp) : null, g = id && SIGS[id]; return g ? Object.assign({ kind: 'spec', fx: 'own', sig: id, elem: dominant(sp.elem, 1)[0] }, g) : fusedSig(sp); }
  function techFor(k) { const el = dominant(k.sp.elem, 1)[0]; const mine = TECHLIST.filter(t => t.elem === el); return mine[((k.sp.seed >>> 7) % 997) % mine.length].name; }
  function techByName(nm) { return TECH[nm] || null; }
  function castMove(el, idx, st, bonus) { const c = CAST[el][idx % 4]; const m = { name: c[0], elem: el, kind: 'spec', power: Math.round((58 + 10 * st + (bonus || 0)) * c[2]), acc: c[3], fx: c[1] }; if (c[4]) { if (AILS[c[4]]) { m.ail = c[4]; m.ailP = 0.5; } else m[c[4]] = true; m.desc = FLAGDESC[c[4]]; }
    else { const ea = ({ Flame: 'burn', Bloom: 'poison', Frost: 'frost', Spark: 'shock', Void: 'curse' })[el]; if (ea) { m.ail = ea; m.ailP = 0.18; m.desc = 'A small chance to ' + ({ burn: 'burn', poison: 'poison', frost: 'frostbite', shock: 'shock', curse: 'curse' })[ea] + '.'; } } /* every thrown move of a burning, poisoning, freezing, shocking or cursing element can leave its mark: the named ones often, the plain ones now and then */
    return m; }
  function moves(k) {
    const dom = dominant(k.sp.elem, 2);
    const e1 = dom[0], e2 = dom[1] || dom[0];
    const st = k.stage, seed = k.sp.seed >>> 0;
    /* Common Kin share the basics: every common of a body strikes the same way and throws its element's plain move. Rarer kinds draw from
       deeper in the pools, and growing up is what gives a Kin its edge: stage 2 teaches a second thrown move of its own, stage 3 sharpens it.
       Epics and legendaries know theirs from the start. */
    const rar = k.sp.rarity || 0, acts = STRIKES[k.sp.shape] || STRIKES.quadruped;
    const an = acts[rar === 0 ? 0 : rar === 1 ? (seed % 911) % 2 : (seed % 911) % acts.length], a = ACT[an];
    const strike = { name: EWORD[e1] + ' ' + an, elem: e1, kind: 'phys', power: Math.round((52 + 10 * st) * a.pw), acc: a.acc, fx: a.fx }; if (a.crit) strike.crit = true; if (a.pierce) strike.pierce = true; if (a.desc) strike.desc = a.desc;
    const ci = rar === 0 ? 0 : rar === 1 ? (seed >>> 3) % 2 : (seed >>> 3) % 4;
    const out = [strike, castMove(e2, ci, st), { name: UTIL[k.sp.shape], kind: 'util', desc: UTIL_DESC[UTIL[k.sp.shape]] }];
    if (st >= 2 || rar >= 3) { let gi = 1 + (seed >>> 9) % 3; if (e1 === e2 && gi === ci) gi = 1 + gi % 3; const g = Object.assign(castMove(e1, gi, st, st >= 3 ? 14 : 6), { grown: true }); if (st >= 3 && !g.crit && !g.drain && !g.pierce && !g.ail) { g.crit = true; g.desc = FLAGDESC.crit; } out.push(g); }
    if (k.tech) { const t = techByName(k.tech); if (t) out.push(Object.assign({}, t, { power: t.power ? t.power + 8 * st : undefined, tech: true })); }
    const sg = sigFor(k.sp, k); if (sg) { sg.power += 8 * st; out.push(sg); } /* the one that is only its own */
    return out;
  }
  function effectiveness(moveElem, defender) {
    const row = CHART[EI[moveElem]];
    let eff = 0; for (let i = 0; i < 9; i++) eff += defender.sp.elem[i] * row[i];
    return eff;
  }
  // how far each kind can grow: commons stay small, legendaries go big, and fusions sit above everything
  const CAP_RANGE = [[10, 35], [30, 50], [40, 65], [50, 85], [110, 170]];
  const CAP_BODY = { earth: 0, moon: 8, halo: 16 }, CAP_HAB = { Core: 5, Sky: 5 };
  function capOf(sp) {
    if (sp.cap) return sp.cap;
    if (sp.recipe) { const i = sp.recipe.i; const base = i >= 27 ? 180 : i >= 20 ? 160 : i >= 10 ? 140 : 120; return Math.min(MAX_LEVEL, base + (i % 10) * 2 + (CAP_BODY[sp.recipe.body] || 0)); }
    if (sp.legend || sp.apex || sp.mythic) return MAX_LEVEL;
    if (!sp.home) return sp.noFuse ? 60 : 70; // starters and the odd ones
    const [lo, hi] = CAP_RANGE[sp.rarity || 0]; const h = sp.home;
    const t = ((sp.seed >>> 5) % 1000) / 1000; const skew = (sp.rarity || 0) === 0 ? t * t : t; // most commons sit low in their range
    return Math.min(MAX_LEVEL, Math.round(lo + (hi - lo) * skew) + (CAP_BODY[h.body] || 0) + (CAP_HAB[h.layer] || 0) + (h.biome === 'Lost World' ? 15 : 0));
  }
  /* a grown Kin has further to go than a young one of its kind: each stage past the first lifts its ceiling, so growing up at the table is also what lets it keep levelling */
  /* and a Kin grows up by itself as well, the slow way (Alexander, 29 Nov 2026): at Lv 18 and Lv 45 as shown for a line of three, at Lv 30 for a line of two.
     The Fusion Table is the quick way, far earlier. Its ceiling always leaves room to get there */
  /* each kind in its own time: a common grows up sooner than a rare one, and no two lines at quite the same levels. A base-set row can name its own (grow: [18, 40]) */
  function growLv(sp) { if (sp.grow) return sp.grow; const n = maxStage(sp), r = Math.min(3, sp.rarity || 0), j = (k) => ((sp.seed >>> (3 + k * 5)) % 5); /* 0..4 */
    return n === 2 ? [[22, 26, 28, 33][r] + j(0)] : [[13, 16, 19, 22][r] + j(0), [30, 35, 39, 42][r] + j(1)]; }
  function soloAt(sp, stage) { const n = maxStage(sp); if (n < 2 || stage >= n || (sp.evolveAt && sp.evolveAt[0] >= 999)) return null; const g = growLv(sp); return fromLv(g[Math.min(stage, g.length) - 1]); }
  function capFor(k) { const st = Math.max(1, k.stage || 1), n = maxStage(k.sp); if (k.sp.legend || k.sp.mythic || k.sp.apex || n < 2) return Math.min(MAX_LEVEL, capOf(k.sp)); const next = soloAt(k.sp, st), prev = st > 1 ? soloAt(k.sp, st - 1) : 0; return Math.min(MAX_LEVEL, Math.max(capOf(k.sp) + 12 * (st - 1), next || 0, (prev || 0) + 12)); }
  function gainXp(k, amount) {
    const events = [];
    k.xp += amount;
    let cap = capFor(k);
    if (k.level >= cap) { if (!k.peaked) { k.peaked = true; events.push({ type: 'peak', level: lv(k.level) }); } k.xp = 0; return events; }
    while (k.xp >= xpToNext(k.level) && k.level < (cap = capFor(k))) {
      k.xp -= xpToNext(k.level); k.level++;
      const before = stats(k).hp;
      if (lv(k.level) !== lv(k.level - 1)) events.push({ type: 'level', level: lv(k.level) });
      { const at = soloAt(k.sp, k.stage); if (at && k.level >= at) { const was = name(k); k.stage++; k.peaked = false; events.push({ type: 'evolve', name: name(k), from: was }); try { if (typeof G !== 'undefined' && G.kin && G.kin.includes(k) && typeof UI !== 'undefined') { UI.sfx('caught'); UI.toast(`${was} is growing up… it is ${name(k)} now!`, 'good'); if (G.seenDex) G.seenDex(k.sp, 'caught'); } } catch (e) { /* told or not, it has grown */ } } } /* the slow way; the Fusion Table (evolveBy) is the quick one */
      const after = stats(k).hp; k.hp = Math.min(after, k.hp + (after - before));
    }
    if (k.level >= cap) { k.xp = 0; if (!k.peaked) { k.peaked = true; events.push({ type: 'peak', level: lv(k.level) }); } }
    return events;
  }
  // ---- fusion ----
  // Traits: perks outside battle, granted when 6+ Kin go into one fusion (two traits from 12+).
  const TRAITS = {
    Lantern: 'Glows like a torch while it leads: caves light up around you.',
    Miner: 'You mine 60% faster while it leads.',
    Climber: 'You climb one-block steps automatically and jump higher.',
    Diver: 'Your breath lasts four times longer underwater.',
    Swift: 'You walk 25% faster.',
    Mender: 'Your whole party heals twice as fast.',
    Stalker: 'Wild Kin notice you from 30% closer.',
    Warm: 'Lava burns you half as much.',
  };
  const ELEM_TRAITS = { Flame: ['Lantern', 'Warm'], Tide: ['Diver', 'Mender'], Bloom: ['Mender', 'Climber'], Stone: ['Miner', 'Warm'], Gale: ['Climber', 'Swift'], Frost: ['Stalker', 'Diver'], Spark: ['Swift', 'Miner'], Void: ['Stalker', 'Lantern'], Light: ['Lantern', 'Swift'] };
  // Predicts the level a fusion of these Kin would produce (median plus a bonus that grows with the square root of the count).
  function fusionLevel(levels) {
    const n = levels.length; const s = levels.slice().sort((a, b) => a - b);
    const median = s[Math.floor((n - 1) / 2)];
    const bonus = (1 + 1.6 * Math.sqrt(n - 1)) * (1 + median / 300); // fusing no longer snowballs at high level
    return Math.min(MAX_LEVEL, Math.round(median + bonus));
  }
  // Fusion of 2..16 Kin plus any number of element items -> a brand new species. Deterministic: same inputs, same result.
  // bond goes into a fusion. The new Kin starts at 70% of the average bond of the Kin that went in (two bonded for good make a Kin at
  // 70%), and the trust shows in it: up to four extra levels and up to 8% more on every stat when everything that went in was bonded
  function fusionBond(k, kins) { const avg = kins.reduce((a, x) => a + (x.bonded ? 1 : U.clamp(x.bond || 0, 0, 1)), 0) / kins.length;
    k.bond = Math.round(0.7 * avg * 100) / 100; k.bonded = false; k.bondT = 0;
    const lv = Math.round(avg * 4), cap = Math.min(MAX_LEVEL, capOf(k.sp)), before = k.level; k.level = Math.min(cap, k.level + lv); k.xp = 0;
    const pct = 0.08 * avg; for (const key of STAT_KEYS) k.iv[key] = Math.min(1.3, k.iv[key] * (1 + pct));
    k.fusedBond = { avg: Math.round(avg * 100), lv: k.level - before, pct: Math.round(pct * 100) }; return k; }
  /* ---- growing up is done at the Fusion Table (Alexander, 25 and 28 Nov 2026): two of the same kind at the same stage, the stronger one old enough,
     and a stone of their element. The stronger one is the one that grows: it keeps its name, its bond, its cartridge and everything it has learned,
     takes the better of the two in every stat, and the other goes into it ---- */
  function evolveCheck(kins) { if (!kins || kins.length !== 2) return null; const [a, b] = kins; if (a.sp.seed !== b.sp.seed) return null; const n = maxStage(a.sp);
    if (n < 2) return { no: `${a.sp.names[0]} has one form. It grows stronger, not different.` };
    if (a.stage !== b.stage) return { no: 'Two of the same kind only fuse when both are at the same stage.' };
    if (a.stage >= n) return { no: `${name(a)} is in its final form. Two of them make nothing more.` };
    const lead = b.level > a.level ? b : a, at = Math.min(a.sp.evolveAt[a.stage - 1], capOf(a.sp)), stone = dominant(a.sp.elem, 1)[0] || 'Stone';
    return { lead, other: lead === a ? b : a, at, stone, ready: lead.level >= at, next: a.sp.names[lookOf(a.sp, a.stage + 1) - 1] || a.sp.names[0] }; }
  function evolveBy(kins) { const c = evolveCheck(kins); if (!c || c.no || !c.ready) return null; const { lead, other } = c;
    const k = Object.assign({}, lead, { stage: lead.stage + 1, status: null, equip: null, peaked: false }); k.iv = {}; for (const key of STAT_KEYS) k.iv[key] = Math.max(lead.iv[key], other.iv[key]);
    k.level = Math.min(MAX_LEVEL, lead.level + 1); k.xp = 0; k.grewFrom = name(lead); k.hp = stats(k).hp; return k; }
  /* the starter and its stone: a Wishlop given an Ember, Tide or Seed stone at the table becomes the first of that line, the same Kin in every way that matters */
  function wishInto(k, el) { if (!k || !k.sp.wish) return null; buildUniverse(); const to = DEX.earth.find(sp => sp.wishOf === el); if (!to) return null; const n = Object.assign({}, k, { sp: to, stage: 1, status: null, peaked: false, xp: 0 }); n.wasWish = true; n.hp = stats(n).hp; return n; }
  function fuse(kins, elemItems) {
    const n = kins.length;
    const sorted = kins.slice().sort((a, b) => (a.sp.seed - b.sp.seed) || (a.level - b.level));
    const parts = []; for (const k of sorted) parts.push(k.sp.seed | 0, k.level, k.stage, k.sp.gen || 0);
    for (const e of elemItems.map(e => EI[e]).sort((a, b) => a - b)) parts.push(1000 + e);
    const r = U.rng(U.combine(...parts));
    const levels = kins.map(k => k.level);
    const level = fusionLevel(levels);
    const maxL = Math.max(...levels);
    // elements: stronger Kin weigh more; items scale with the batch so they still matter at 16
    const elem = new Array(9).fill(0);
    for (const k of kins) { const w = 0.5 + k.level / (2 * maxL); for (let i = 0; i < 9; i++) elem[i] += k.sp.elem[i] * w; }
    for (const e of elemItems) elem[EI[e]] += 0.22 * Math.max(1, n / 2);
    const nelem = normalize(elem);
    // stats: top-heavy blend of max and median, grown by the size of the batch
    const base = {};
    const countBonus = 1 + 0.025 * (n - 2), itemBonus = 1 + 0.02 * Math.min(8, elemItems.length);
    for (const key of STAT_KEYS) {
      const vals = kins.map(k => k.sp.base[key]).sort((a, b) => a - b);
      base[key] = Math.round((0.55 * vals[n - 1] + 0.45 * vals[Math.floor((n - 1) / 2)]) * countBonus * itemBonus);
    }
    const gen = Math.max(...kins.map(k => k.sp.gen || 0)) + 1;
    const lead = kins.reduce((a, b) => (b.level > a.level ? b : a));
    const others = kins.filter(k => k !== lead);
    const other = others.length ? r.pick(others) : lead;
    const shape = r.chance(0.6) ? lead.sp.shape : other.sp.shape;
    const primary = dominant(nelem, 1)[0];
    const stem = lead.sp.names[0].slice(0, Math.min(3, lead.sp.names[0].length));
    const tail = other.sp.names[0].slice(-Math.min(4, other.sp.names[0].length)).toLowerCase();
    const names = [cap(stem + tail), cap(stem + r.pick(MID) + tail), cap(stem + r.pick(MID) + tail + r.pick(SUFFIX))];
    const feat = {};
    for (const f in lead.sp.feat) { const votes = kins.filter(k => k.sp.feat[f]).length; feat[f] = votes * 2 > n || (votes * 2 === n && r.chance(0.5)); }
    const dims = { w: 0, l: 0, h: 0 }; for (const k of kins) { const d = k.sp.dims || { w: 1, l: 1, h: 1 }; dims.w += d.w / n; dims.l += d.l / n; dims.h += d.h / n; }
    if (n >= 12) { feat.horns = true; feat.crest = true; }
    const pal = PALETTE[primary];
    const colors = { body: hexMix(lead.sp.colors.body, other.sp.colors.body, 0.5), belly: other.sp.colors.belly, accent: hexMix(pal[1], lead.sp.colors.accent, 0.5), dark: lead.sp.colors.dark, eye: n >= 8 ? pal[3] : other.sp.colors.eye };
    const traits = [];
    if (n >= 6) { const dom = dominant(nelem, 2); const pool = []; for (const e of dom) pool.push(...ELEM_TRAITS[e]); traits.push(r.pick(pool)); if (n >= 12) { const rest = pool.filter(t => t !== traits[0]); traits.push(rest.length ? r.pick(rest) : r.pick(Object.keys(TRAITS).filter(t => t !== traits[0]))); } }
    const size = Math.max(...kins.map(k => k.sp.size || 1)) * (n >= 12 ? 1.18 : n >= 6 ? 1.08 : 1);
    const sp = { seed: U.combine(...parts, 99), names, elem: nelem, base, shape, feat, colors, dims, tier: Math.max(...kins.map(k => k.sp.tier)), gen, evolveAt: [Math.max(14, level + 7), Math.max(30, level + 19)], mythic: kins.some(k => k.sp.mythic), size, traits, fusedFrom: n };
    { const from = shape === lead.sp.shape ? lead.sp : other.sp; inheritBody(sp, from, from === lead.sp ? other.sp : lead.sp); }
    const k = create(sp, level, r);
    k.iv = {}; for (const key of STAT_KEYS) k.iv[key] = Math.max(...kins.map(x => x.iv[key]));
    fusionBond(k, kins); k.hp = stats(k).hp;
    return k;
  }

  // ---- 3D model: a list of parts in local units, facing +Z, feet at y 0 ----
  // Parts are boxes {x,y,z,w,h,d} (kept for hats, tools and the like), blobs (box rounded toward its ellipsoid), tubes (rings along
  // a path) and plates (flat polygons). Each carries a colour, an emissive flag and a bone index; buildMesh turns them into geometry.
  /* the twelve with a trick of their own (see Anim.pose). Keyed by body: every stage of a line that shares the trick is listed. t is in body heights; s grows a part about its joint; rz lifts a wing; osc drums or scans; all: the whole creature, from the feet */
  const TRICKS = (() => { const T = {}, put = (names, ops, extra) => { for (const n of names) T[n] = Object.assign({ ops }, extra || {}); };
    put(['masker'], [{ kind: 'tail', s: [3.2, 1.5, 3.2], rx: -0.5 }, { all: true, s: [0.9, 1.22, 0.84] }]); /* a cat: back up, tail a bottle brush */
    put(['froglet', 'riverfrog', 'sumofrog'], [{ all: true, s: [1.55, 0.86, 1.55], pulse: 7 }]); /* a frog: blown up wide and squat, throbbing */
    put(['hedgehog'], [{ kind: 'head', s: [0.3, 0.3, 0.3], t: [0, -0.1, -0.12] }, { kind: 'leg', s: [0.25, 0.25, 0.25] }, { kind: 'shin', s: [0.25, 0.25, 0.25] }, { all: true, s: [1.1, 1.2, 0.92] }]); /* shut into a ball of thorns */
    put(['snowowlet', 'snowyowl', 'auroraowl'], [{ all: true, s: [0.66, 1.45, 0.66] }, { kind: 'head', osc: { ry: 0.5, f: 1.6 } }]); /* an owl: tall and thin as a post, head turning */
    put(['heron'], [{ kind: 'wing', rx: 2.1, rz: -0.45, s: [1.35, 1.35, 1.35] }], { idle: 0.05 }); /* wings up and over into a parasol: it does this to shade the water it fishes, alarmed or not */
    put(['hornbillchick', 'hornbill'], [{ kind: 'head', osc: { rx: 0.42, f: 24 } }], { idle: 0.07 }); /* drums with the casque on its beak */
    put(['molekit', 'minermole', 'drillmole'], [{ all: true, t: [0, -0.78, 0] }]); /* goes into the ground */
    put(['peachick', 'peafowl', 'bloompeacock'], [{ kind: 'tail', s: [2.4, 2.2, 1], rx: -0.95 }], { idle: 0.04 }); /* the fan goes up */
    put(['puffer'], [{ all: true, s: [1.6, 1.6, 1.6], pulse: 5 }]);
    /* the second dozen: moves taken from what the real animal does */
    put(['hare'], [{ all: true, rx: -0.6, t: [0, 0.08, 0] }, { i: 2, osc: { rx: 0.8, f: 13 } }, { i: 3, osc: { rx: -0.8, f: 13 } }]); /* up on its hind legs, boxing */
    put(['redpanda'], [{ all: true, s: [0.86, 1.3, 0.86] }, { kind: 'arm', rz: 2.5 }, { kind: 'tail', s: [1.5, 1.5, 1.5] }]); /* stands and throws both arms up to look big, which is exactly what they do */
    put(['gullchick', 'seagull', 'albatross'], [{ kind: 'wing', s: [2.0, 1.15, 1.3], rz: -0.3 }], { idle: 0.05 }); /* the full span */
    put(['nightjar', 'potoo'], [{ all: true, s: [0.62, 1.5, 0.62] }, { kind: 'head', rx: -0.8 }, { kind: 'wing', s: [0.5, 1, 0.5] }], { idle: 0.18 }); /* bill to the sky, thin as a broken branch, and still */
    put(['squab', 'dove', 'sundove'], [{ all: true, s: [1.25, 1.05, 1.25], pulse: 4 }, { kind: 'head', osc: { rx: 0.5, f: 5 } }], { idle: 0.06 }); /* chest out, bowing and bowing */
    put(['voltjoey', 'thunderboxer'], [{ kind: 'arm', osc: { rx: 1.0, f: 15 } }, { all: true, rx: -0.25 }, { kind: 'tail', rx: 0.5 }]); /* back on its tail, fists going */
    put(['embermonkey', 'torchmandrill', 'magmagorilla'], [{ all: true, s: [1.1, 1.12, 1.1] }, { i: 2, rx: -1.0, osc: { rx: 0.6, f: 16 } }, { i: 3, rx: -1.0, osc: { rx: -0.6, f: 16 } }]); /* drums on its chest */
    put(['windfox', 'skyfox'], [{ kind: 'head', osc: { rz: 0.45, f: 2.2 } }, { kind: 'tail', s: [1.6, 1.6, 1.6], rx: -0.5 }], { idle: 0.06 }); /* head tipped one way then the other, listening for something under the grass */
    put(['walrus'], [{ all: true, rx: -0.35, t: [0, 0.05, 0] }, { kind: 'head', osc: { rx: 0.25, f: 3 } }]); /* rears and bellows */
    /* the third batch: the rest of the animals */
    put(['eaglet', 'hawk', 'stormeagle'], [{ kind: 'wing', rz: -0.5, s: [1.35, 1, 1.35] }, { all: true, s: [1.1, 0.92, 1.1] }]); /* mantling: hunched, wings half out over what it has caught */
    put(['geode', 'scorpion'], [{ kind: 'tail', rx: -1.5, s: [1.75, 1.75, 1.75] }, { kind: 'arm', rz: 1.3, s: [1.45, 1.45, 1.45] }, { all: true, rx: -0.2, t: [0, 0.06, 0] }]); /* sting up over its back, claws wide */
    put(['kingfisherchick', 'kingfisher'], [{ all: true, rx: 0.8, t: [0, 0.45, 0] }, { kind: 'wing', osc: { rz: 0.7, f: 30 } }], { idle: 0.05 }); /* hangs in the air, bill straight down, about to dive */
    put(['lyrebird'], [{ kind: 'tail', s: [2.3, 2.1, 1], rx: -1.1 }, { kind: 'head', osc: { ry: 0.4, f: 3 } }], { idle: 0.06 }); /* the lyre goes up and over */
    put(['gibbon'], [{ kind: 'arm', rz: 2.5 }, { all: true, osc: { rz: 0.18, f: 4 } }]); /* arms straight up, swaying as if the branch were still there */
    put(['lemurkid', 'skylemur'], [{ kind: 'arm', rz: 1.4 }, { all: true, rx: -0.22 }, { kind: 'tail', s: [1.3, 1.3, 1.3], rx: -0.8 }], { idle: 0.1 }); /* sits back with its arms out to the sun */
    put(['cygnet', 'lotusswan'], [{ kind: 'wing', rx: 1.5, rz: -0.35, s: [1.5, 1.5, 1.5] }, { kind: 'head', rx: 0.35 }, { all: true, s: [1.08, 1.0, 1.08] }]); /* busking: wings arched up over its back, neck drawn in */
    put(['gardensnail', 'mushsnail'], [{ kind: 'head', s: [0.15, 0.15, 0.15], t: [0, 0, -0.12] }, { all: true, s: [1, 0.92, 1] }]); /* in */
    put(['mantisnymph', 'orchidmantis'], [{ kind: 'arm', rz: 1.8, rx: -0.6 }, { all: true, s: [1, 1.15, 1], osc: { rz: 0.1, f: 3 } }]); /* arms thrown wide, swaying like a leaf */
    put(['bug', 'stagbeetle', 'hercules'], [{ all: true, rx: -1.0, t: [0, 0.16, 0] }, { kind: 'head', s: [1.6, 1.6, 1.6], rx: -0.3 }]); /* rears with its jaws up */
    put(['flyingsnakelet', 'paradisesnake'], [{ all: true, s: [1.7, 0.55, 1] }]); /* flattens itself to a ribbon: that is how they glide */
    put(['lavatoad'], [{ all: true, s: [1.85, 1.2, 1.85], pulse: 7 }, { kind: 'head', rx: -0.35 }]); /* blown up to nearly twice its width, chin up */
    put(['orerhino'], [{ kind: 'head', rx: 0.95, s: [1.2, 1.2, 1.2] }, { all: true, rx: 0.32, t: [0, 0.02, 0] }, { i: 2, osc: { rx: 0.7, f: 6 } }, { kind: 'tail', rx: -1.0 }]); /* head down, pawing */
    put(['shoebill'], [{ kind: 'head', rx: 0.95, osc: { rx: 0.25, f: 22 } }, { all: true, s: [0.95, 1.2, 0.95] }, { kind: 'wing', rz: 0.9, s: [1.3, 1.3, 1.3] }], { idle: 0.08 }); /* bows and clatters its bill like a gun */
    put(['magmavulture'], [{ kind: 'wing', s: [1.8, 1.1, 1.2], rz: -0.15 }], { idle: 0.1 }); /* wings held open to the sun */
    put(['emuchick', 'rockemu', 'terrorbird'], [{ all: true, s: [0.8, 1.55, 0.8] }, { kind: 'head', rx: -0.45, osc: { rx: 0.2, f: 8 } }, { kind: 'wing', rz: 1.0, s: [1.6, 1.6, 1.6] }]); /* neck up, drumming */
    put(['glyphtail', 'icewolf', 'jackal'], [{ kind: 'head', rx: -1.25, s: [1.1, 1.1, 1.1] }, { all: true, rx: -0.28, t: [0, 0.03, 0] }, { kind: 'tail', rx: 0.5 }], { idle: 0.04 }); /* howls */
    put(['cranechick', 'crane'], [{ kind: 'wing', rx: 1.9, rz: -0.5, s: [1.6, 1.6, 1.6] }, { kind: 'head', rx: -0.7 }, { all: true, s: [1, 1.12, 1], pulse: 5 }], { idle: 0.07 }); /* the dance */
    put(['stoat'], [{ all: true, osc: { ry: 0.9, rz: 0.25, f: 7 } }]); /* the weasel's war dance */
    put(['penguinchick', 'emperor', 'icegeneral'], [{ kind: 'head', rx: -0.9 }, { kind: 'wing', rz: -0.9 }, { kind: 'arm', rz: 0.9 }], { idle: 0.06 }); /* bill to the sky, flippers out, calling */
    put(['ayeaye', 'nightshaman'], [{ all: true, rx: 0.6, t: [0, -0.04, 0] }, { kind: 'head', rz: 0.65, rx: -0.5, osc: { rz: 0.2, f: 2.5 } }, { kind: 'arm', rx: 1.1 }, { i: 2, osc: { rx: 0.5, f: 12 } }], { idle: 0.08 }); /* bent right over, ear to the ground, one finger going */ /* taps the ground with one finger and listens */
    put(['seaturtle'], [{ kind: 'head', s: [0.3, 0.3, 0.3] }, { kind: 'leg', s: [0.5, 0.5, 0.5] }, { kind: 'arm', s: [0.5, 0.5, 0.5] }]);
    put(['tarhound'], [{ all: true, s: [1.12, 1.32, 1.12], rx: -0.22 }, { kind: 'head', rx: -0.5, s: [1.25, 1.25, 1.25] }, { kind: 'tail', rx: -1.25, s: [1.7, 1.7, 1.7] }]); /* hackles up, half as big again, tail a flag */
    put(['emberchick', 'flamekestrel', 'phoenix'], [{ kind: 'wing', osc: { rz: 0.7, f: 28 } }, { kind: 'tail', s: [1.6, 1, 1.6] }], { idle: 0.05 }); /* hovers on the spot, tail fanned */
    put(['sunlion'], [{ kind: 'head', rx: -0.5, s: [1.15, 1.15, 1.15] }, { all: true, s: [1.08, 1.08, 1.08] }]); /* roars */
    put(['unicorn'], [{ all: true, rx: -0.55, t: [0, 0.06, 0] }, { i: 2, osc: { rx: 0.7, f: 9 } }, { i: 3, osc: { rx: -0.7, f: 9 } }]); /* rears */
    put(['cloudram', 'd_pachy'], [{ kind: 'head', rx: 0.65 }, { all: true, rx: 0.1 }]); /* head down to butt */
    put(['d_trike'], [{ kind: 'head', rx: 0.45, s: [1.12, 1.12, 1.12] }, { all: true, rx: 0.08 }]);
    put(['d_bronto', 'd_brachio'], [{ all: true, rx: -0.3 }], { idle: 0.03 }); /* up on its hind legs to reach */
    put(['d_anky', 'd_stego'], [{ kind: 'tail', osc: { ry: 0.9, f: 5 } }]); /* the tail swings */
    put(['d_para'], [{ kind: 'head', rx: -0.6 }], { idle: 0.05 }); /* trumpets */
    put(['d_raptor'], [{ kind: 'arm', rz: 0.8 }, { kind: 'head', osc: { rz: 0.4, f: 3 } }, { kind: 'tail', rx: -0.3 }]);
    put(['jelly', 'manowar'], [{ all: true, s: [1.25, 0.8, 1.25], pulse: 6 }]);
    put(['moth'], [{ kind: 'wing', s: [1.4, 1.4, 1.4] }]);
    put(['w_toad'], [{ i: 13, s0: [0.8, 0.8, 0.8], s: [1.12, 1.12, 1.12], pulse: 6 }], { idle: 0.1 }); /* the flame swells in the glass */
    put(['w_moth'], [{ kind: 'wing', s: [1.3, 1.3, 1.3] }], { idle: 0.08 }); /* wings wide, keyholes to the light */
    put(['w_cock'], [{ all: true, not: [4], osc: { ry: 1.5, f: 3.2 } }], { idle: 0.1 }); /* swings round like a vane in a gust */
    put(['w_spider'], [{ i: 13, osc: { rz: 1.5, f: 10 } }], { idle: 0.12 }); /* the spool runs */
    put(['w_fox'], [{ all: true, s: [0.94, 1.1, 0.94] }, { kind: 'tail', rx: -0.7, s: [1.3, 1.3, 1.3] }], { idle: 0.05 }); /* up on tiptoe in its slippers */
    put(['w_tort'], [{ i: 13, ta: [0, 0.07, 0], osc: { rx: 0.2, f: 22 } }, { i: 9, s0: [0.05, 0.05, 0.05], s: [1.2, 1.2, 1.2], pulse: 7 }], { idle: 0.12 }); /* the lid rattles and it steams */
    put(['w_hare'], [{ i: 13, osc: { rz: 0.34, f: 15 } }, { i: 9, osc: { rz: -0.34, f: 15 } }], { idle: 0.09 }); /* snip, snip */
    put(['w_stork'], [{ kind: 'leg', rz: -0.9 }, { all: true, t: [0, -0.2, 0] }, { i: 13, s0: [0.05, 1, 0.05], s: [1, 1, 1] }], { idle: 0.14 }); /* legs across, seat out, and down it goes */ /* twice the size, all spines */
    put(['flamecobra', 'goldencobra', 'suncobra'], [{ kind: 'head', s: [2.1, 1.3, 1] }, { all: true, s: [1, 1.18, 1] }]); /* the hood spreads and it rears */
    put(['hermit'], [{ all: true, s: [1.2, 0.62, 1.2], t: [0, -0.12, 0] }]); /* clamps down flat: nothing showing but shell */
    put(['pangolinpup', 'pangolinknight'], [{ kind: 'head', s: [0.15, 0.15, 0.15], t: [0, -0.22, -0.12] }, { kind: 'leg', s: [0.1, 0.1, 0.1] }, { kind: 'arm', s: [0.1, 0.1, 0.1] }, { kind: 'tail', rx: 2.4, s: [1.2, 1.2, 1.2] }, { all: true, s: [1.25, 0.72, 1.0], t: [0, -0.05, 0] }]); /* rolled up tight, tail over its face */
    put(['meerkatpup', 'sunsentinel'], [{ all: true, s: [0.72, 1.6, 0.72] }, { kind: 'arm', rx: -1.2 }, { kind: 'head', osc: { ry: 0.8, f: 2.4 } }], { idle: 0.06 }); /* up on its hind legs, scanning */
    return T; })();
  /* bodies rebuilt round one idea. Each adds what the trick needs and says how it moves. s0 is how a part lies at rest, s how it stands when the trick is on */
  const REBUILD = (() => { const R = {}, put = (names, fn) => { for (const n of names) R[n] = fn; };
    put(['snowowlet', 'snowyowl', 'auroraowl'], (c) => { const L = 0.5, y0 = c.hp[1] - 0.1, z = c.hp[2]; c.B(13, 'part', [0, y0, z]); /* a neck in five sleeves, one inside the next like a spyglass: shut, the head sits on the shoulders; alarmed, it runs up out of them */
      for (let i = 0; i < 5; i++) { const a = y0 + L * i / 5, b = y0 + L * (i + 1) / 5, r = 0.17 - i * 0.012; c.tube([[0, a, z], [0, b, z]], [r, r - 0.008], i % 2 ? '#f6f8fa' : '#dfe6ee', { cap0: 'none', cap1: 'none' }); c.tube([[0, b - 0.014, z], [0, b, z]], [r + 0.006, r + 0.006], '#3a3e48', { cap0: 'flat', cap1: 'flat' }); }
      return { ops: [{ i: 13, s0: [1, 0.02, 1], s: [1, 1, 1] }, { kind: 'head', ta: [0, L * c.SY, 0], osc: { ry: 0.65, f: 1.5 } }] }; });
    put(['heron'], (c) => { const cy = c.hp[1] + 0.22, cz = c.hp[2] - 0.14, grey = hexMix(c.C.body, '#8a94a4', 0.6); c.B(13, 'part', [0, cy, cz]); /* the wings are the parasol: twelve long feathers on a hub over its head, shut to nothing until it fishes or is frightened */
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, R0 = 0.9; c.tube([[0, cy, cz], [Math.cos(a) * R0 * 0.55, cy + 0.03, cz + Math.sin(a) * R0 * 0.55], [Math.cos(a) * R0, cy - 0.32, cz + Math.sin(a) * R0]], [0.05, [0.17, 0.03], [0.1, 0.02]], i % 2 ? grey : '#3a3e48', { cap0: 'round', cap1: 'round' }); }
      return { ops: [{ i: 13, s0: [0.03, 0.03, 0.03], s: [1, 1, 1] }, { kind: 'wing', s: [0.3, 0.3, 0.3] }], idle: 0.05 }; });
    put(['hornbillchick', 'hornbill'], (c) => { c.at(1); const y = c.hp[1] - 0.02, z = c.hp[2] + 0.52; /* the casque is a mallet: a stone head set across the end of the beak, steel at both faces */
      c.tube([[-0.15, y, z], [0.15, y, z]], [0.07, 0.07], '#6a6e78', { cap0: 'flat', cap1: 'flat' }); for (const sd of [-1, 1]) c.tube([[sd * 0.15, y, z], [sd * 0.175, y, z]], [0.082, 0.082], '#c9ccd4', { cap0: 'flat', cap1: 'flat' });
      return { ops: [{ kind: 'head', osc: { rx: 0.55, f: 15 } }], idle: 0.07 }; });
    put(['molekit', 'minermole', 'drillmole'], (c) => { c.B(13, 'part', [0, 0, 0]); const br = '#6b4a2e', dk = '#4a3220'; /* the mound it throws up as it goes under, and the clods still in the air */
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; c.ball(Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42, 0.2, i % 2 ? br : dk, { n: 2 }); } for (let i = 0; i < 5; i++) { const a = i * 1.3; c.ball(Math.cos(a) * 0.62, 0.32 + 0.1 * (i % 2), Math.sin(a) * 0.62, 0.07, br, { n: 1 }); }
      return { ops: [{ all: true, not: [13], t: [0, -0.8, 0] }, { i: 13, s0: [0.02, 0.02, 0.02], s: [1, 1, 1], pulse: 9 }] }; });
    put(['peachick', 'peafowl', 'bloompeacock'], () => ({ ops: [{ kind: 'tail', s0: [0.2, 0.5, 1], s: [1.1, 1.1, 1], rx0: -1.2, rx: 0 }], idle: 0.05 })); /* the train trails shut behind it and only stands up into the fan for the trick */
    put(['puffer'], (c) => { const b = c.bb, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2, r = Math.min(b.x1 - b.x0, b.y1 - b.y0) / 2 * 0.9; c.B(13, 'part', [0, cy, cz]); /* sixteen spines lying flat inside until it blows up */
      for (let i = 0; i < 16; i++) { const u = 1 - 2 * (i + 0.5) / 16, ph = i * 2.399, rr = Math.sqrt(1 - u * u), d = [Math.cos(ph) * rr, u, Math.sin(ph) * rr]; c.cone([d[0] * r * 0.7, cy + d[1] * r * 0.7, cz + d[2] * r * 0.7], d, r * 0.75, 0.06, c.C.accent || '#ffffff'); }
      return { ops: [{ all: true, s: [1.5, 1.5, 1.5], pulse: 5 }, { i: 13, s0: [0.5, 0.5, 0.5], s: [1, 1, 1] }] }; });
    put(['flamecobra', 'goldencobra', 'suncobra'], () => ({ ops: [{ i: 13, s0: [0.1, 0.92, 1], s: [1.2, 1.12, 1] }, { all: true, not: [13], s: [1, 1.12, 1] }] })); /* the hood it always had now lies shut along the neck, a strip no wider than the snake, and swings open wide when it rears */
    put(['hermit'], (c) => { const b = c.bb, y = b.y0 + (b.y1 - b.y0) * 0.42, z = b.z1 - 0.02, pts = []; c.B(13, 'part', [0, y, z]); /* a door for the shell: it pulls it shut behind it */
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; pts.push([Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, z + 0.04]); } c.plate(pts, 0.05, '#c9b48a'); c.ball(0, y, z + 0.09, 0.07, '#8a6a42', { n: 1 });
      return { ops: [{ i: 13, s0: [0.02, 0.02, 1], s: [1.15, 1.15, 1] }, { all: true, not: [13], s: [1.12, 0.8, 1.12] }] }; });
    put(['meerkatpup', 'sunsentinel'], (c) => { const h = c.hp, dk = c.C.dark || '#2a2018'; c.B(13, 'part', [0, h[1] + 0.2, h[2] + 0.06]); /* a sentry's eyeshade: a dark brim that lies flat on its brow and swings out over the eyes when it stands to look. The real ones have dark patches for the same job */
      c.plate([[-0.2, h[1] + 0.2, h[2] + 0.06], [-0.24, h[1] + 0.17, h[2] + 0.3], [0, h[1] + 0.15, h[2] + 0.4], [0.24, h[1] + 0.17, h[2] + 0.3], [0.2, h[1] + 0.2, h[2] + 0.06]], 0.03, dk, { edge: c.C.accent || '#e0b040' });
      return { ops: [{ all: true, s: [0.72, 1.6, 0.72] }, { kind: 'arm', rx: -1.2 }, { kind: 'head', osc: { ry: 0.8, f: 2.4 } }, { i: 13, s0: [0.6, 1, 0.04], s: [1.5, 0.7, 1.5] }], idle: 0.06 }; });
    put(['pangolinpup', 'pangolinknight'], (c) => { const b = c.bb, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2, r = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.5, sc = c.C.body, ed = c.C.dark || '#3a2a20'; c.B(13, 'part', [0, cy, cz]); /* the ball it becomes: a whole sphere of overlapping scales that closes round it while everything else goes inside */
      c.ball(0, cy, cz, r * 0.92, sc, { n: 4 }); for (let i = 0; i < 26; i++) { const u = 1 - 2 * (i + 0.5) / 26, ph = i * 2.399, rr = Math.sqrt(1 - u * u), d = [Math.cos(ph) * rr, u, Math.sin(ph) * rr]; c.cone([d[0] * r * 0.74, cy + d[1] * r * 0.74, cz + d[2] * r * 0.74], [d[0] + 0.0, d[1] - 0.55, d[2] - 0.35], r * 0.5, r * 0.2, i % 2 ? sc : ed, { segs: 4 }); }
      return { ops: [{ all: true, not: [13], s: [0.35, 0.35, 0.35], t: [0, 0.0, 0] }, { i: 13, s0: [0.02, 0.02, 0.02], s: [1.45, 1.45, 1.45], osc: { rx: 0.12, f: 5 } }] }; });
    put(['narwhal'], (c) => { const h = c.hp, iv = '#f4efe2'; c.B(13, 'part', [0, h[1], h[2] + 0.15]); /* the lance: a second length of spiral tusk that runs out of the first like a drawn sword */
      c.tube([[0, h[1], h[2] + 0.15], [0, h[1] + 0.06, h[2] + 1.5]], [0.045, 0.008], iv, { cap0: 'round', cap1: 'round', segs: 8 }); for (let i = 0; i < 9; i++) { const z = h[2] + 0.25 + i * 0.13, r = 0.047 - i * 0.0042; c.tube([[0, h[1] + (z - h[2]) * 0.044, z], [0.012, h[1] + (z - h[2]) * 0.044, z + 0.03]], [r, r], '#cfc6b0', { cap0: 'flat', cap1: 'flat', segs: 3 }); }
      return { ops: [{ i: 13, s0: [0.6, 0.6, 0.04], s: [1, 1, 1] }] }; });
    put(['coilsnake', 'teslaserpent', 'whiterattler', 'batteryrattler'], (c) => { const b = c.bb, y = b.y0 + (b.y1 - b.y0) * 0.5, z = b.z0 - 0.02; c.B(13, 'part', [0, y, z]); /* a rattle on the end of it: five dry beads standing up, and they blur */
      for (let i = 0; i < 5; i++) c.ball(0, y + 0.06 + i * 0.085, z - i * 0.012, 0.07 - i * 0.008, i % 2 ? '#d8c48a' : '#a8905a', { n: 2 });
      return { ops: [{ i: 13, s0: [0.25, 0.25, 0.25], s: [1.9, 1.9, 1.9], osc: { rz: 0.6, f: 30 } }, { all: true, not: [13], s: [1, 1.15, 1] }] }; });
    put(['ravenlet', 'raven', 'ravenking'], (c) => { const h = c.hp, y = h[1] - 0.06, z = h[2] + 0.1, col = c.C.accent || '#3a3e58'; c.B(13, 'part', [0, y, z]); /* throat hackles: a beard of long feathers that stands out when it has something to say */
      for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; c.cone([Math.sin(a) * 0.1, y, z + Math.cos(a) * 0.06], [Math.sin(a) * 0.7, -0.75, Math.cos(a) * 0.55], 0.26, 0.035, i % 2 ? col : (c.C.dark || '#1a1a22'), { segs: 4 }); }
      return { ops: [{ i: 13, s0: [0.12, 0.12, 0.12], s: [1, 1, 1], pulse: 6 }, { kind: 'head', osc: { rx: 0.22, f: 3 } }], idle: 0.06 }; });
    put(['hummingbird'], (c) => { const h = c.hp; c.B(13, 'part', [0, h[1] - 0.02, h[2] + 0.2]); /* a tongue twice the length of the bird, forked at the tip, out of the end of the bill */
      c.tube([[0, h[1] - 0.02, h[2] + 0.2], [0, h[1] - 0.05, h[2] + 0.95]], [0.012, 0.008], '#f08aa8', { cap0: 'round', cap1: 'round', segs: 5 }); for (const sd of [-1, 1]) c.tube([[0, h[1] - 0.05, h[2] + 0.95], [sd * 0.035, h[1] - 0.05, h[2] + 1.05]], [0.008, 0.004], '#f08aa8', { cap0: 'round', cap1: 'round', segs: 4 });
      return { ops: [{ i: 13, s0: [1, 1, 0.03], s: [1, 1, 1], pulse: 9 }, { kind: 'wing', osc: { rz: 0.8, f: 42 } }], idle: 0.1 }; });
    put(['lanternstag', 'hart'], (c) => { const h = c.hp, y = h[1] + 0.2, z = h[2] - 0.02, bone0 = '#e8dcc0'; c.B(13, 'part', [0, y, z]); /* the full rack: it carries a modest set, and a great branching one comes up through it for the rut */
      for (const sd of [-1, 1]) { c.tube([[sd * 0.08, y, z], [sd * 0.3, y + 0.4, z - 0.1], [sd * 0.5, y + 0.82, z - 0.04]], [0.04, 0.032, 0.012], bone0, { cap0: 'round', cap1: 'round', segs: 6 }); for (const [u, dx, dy, dz, l] of [[0.3, 0.18, 0.2, 0.2, 0.26], [0.55, 0.2, 0.22, 0.12, 0.28], [0.8, -0.12, 0.26, 0.1, 0.22]]) { const px = sd * (0.08 + 0.42 * u), py = y + 0.82 * u, pz = z - 0.07; c.cone([px, py, pz], [sd * dx, dy, dz], l, 0.028, bone0, { segs: 5 }); } }
      return { ops: [{ i: 13, s0: [0.08, 0.08, 0.08], s: [1, 1, 1] }, { all: true, not: [13], s: [1.04, 1.06, 1.04] }] }; });
    put(['frigatebird'], (c) => { const h = c.hp; c.B(13, 'part', [0, h[1] - 0.14, h[2] + 0.08]); c.ball(0, h[1] - 0.2, h[2] + 0.14, 0.12, '#e0242a', { n: 3 }); /* the red throat pouch, blown up like a balloon */
      return { ops: [{ i: 13, s0: [0.12, 0.12, 0.12], s: [2.6, 2.6, 2.6], pulse: 5 }, { kind: 'wing', rz: -0.5 }, { kind: 'head', rx: -0.35 }], idle: 0.08 }; });
    put(['zapchick', 'cockatoo', 'thundercockatoo'], (c) => { const h = c.hp, y = h[1] + 0.2, z = h[2] - 0.02, col = c.C.accent || '#ffe14a'; c.B(13, 'part', [0, y, z]); /* the crest: seven long feathers that lie back flat and stand up into a fan */
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; c.cone([Math.sin(a) * 0.08, y, z], [Math.sin(a) * 0.8, 1, -0.25], 0.42 - Math.abs(a) * 0.1, 0.04, i % 2 ? col : '#ffffff', { segs: 4 }); }
      return { ops: [{ i: 13, s0: [1, 0.06, 1], s: [1.15, 1.15, 1.15] }, { kind: 'head', osc: { rx: 0.3, f: 6 } }], idle: 0.07 }; });
    put(['axolotl'], (c) => { const h = c.hp, col = '#ff7a9a'; c.B(13, 'part', [0, h[1] + 0.04, h[2] - 0.04]); /* the gills: three feathery plumes each side that flare out wide */
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.3 + i * 0.5; c.tube([[sd * 0.2, h[1] + 0.04, h[2] - 0.04], [sd * (0.2 + Math.cos(a) * 0.6), h[1] + 0.04 + Math.sin(a) * 0.6, h[2] - 0.1]], [0.05, 0.016], col, { cap0: 'round', cap1: 'round', segs: 5 }); for (let j = 1; j <= 3; j++) c.ball(sd * (0.2 + Math.cos(a) * 0.6 * j / 3.4), h[1] + 0.04 + Math.sin(a) * 0.6 * j / 3.4 + 0.05, h[2] - 0.06, 0.05, '#ffb0c4', { n: 1 }); }
      return { ops: [{ i: 13, s0: [0.05, 0.05, 0.05], s: [1.2, 1.2, 1.2], pulse: 6 }], idle: 0.08 }; });
    put(['masker', 'eclipsecat'], (c) => { const b = c.bb, top = b.y1 - 0.03; c.B(13, 'part', [0, top, (b.z0 + b.z1) / 2]); /* a ridge of fur down the spine that lies flat until its back goes up */
      for (let i = 0; i < 9; i++) { const z = b.z0 + 0.04 + (b.z1 - b.z0 - 0.08) * i / 8; c.cone([0, top - 0.04, z], [0, 1, -0.2], 0.42 + 0.1 * Math.sin(i * 1.3), 0.075, i % 2 ? (c.C.accent || c.C.dark) : c.C.dark); }
      return { ops: [{ i: 13, s0: [1, 0.04, 1], s: [1.3, 1, 1] }, { kind: 'tail', s: [3.6, 1.6, 3.6], rx: -0.7 }, { all: true, s: [0.88, 1.3, 0.8] }] }; });
    put(['froglet', 'riverfrog', 'sumofrog'], (c) => { const h = c.hp; c.B(13, 'part', [0, h[1] - 0.04, h[2] + 0.2]); c.ball(0, h[1] - 0.04, h[2] + 0.3, 0.17, '#fff4d8', { n: 3 }); c.ball(0, h[1] - 0.04, h[2] + 0.44, 0.05, c.C.accent || '#ffd24a', { n: 1 }); /* a throat sac under the chin: flat at rest, a drum as big as its head when it sings */
      return { ops: [{ i: 13, s0: [0.12, 0.12, 0.12], s: [2.2, 2.0, 2.2], pulse: 8 }, { all: true, not: [13], s: [1.08, 0.94, 1.08] }], idle: 0.05 }; });
    return R; })();
  function model(sp, stage) {
    const form = formOf(sp, stage); const shape = form.shape; stage = form.look; // the body this stage has, drawn as grown-up as it looks
    const s = (sp.size || 1) * (stage === 1 ? 0.78 : stage === 2 ? 1.05 : 1.4) * (1 + 0.04 * Math.min(6, sp.gen || 0));
    const C = sp.colors; const f = sp.feat || {}; const dm = sp.dims || { w: 1, l: 1, h: 1 };
    const SX = s * dm.w, SY = s * dm.h, SZ = s * dm.l, SR = s * Math.sqrt(dm.w * dm.h); // SR: a scale for radii
    const parts = []; let bone = 0; const bones = [];
    const P3 = (p) => [p[0] * SX, p[1] * SY, p[2] * SZ];
    const box = (x, y, z, w, h, d, c, emis) => parts.push({ x: x * SX, y: y * SY, z: z * SZ, w: w * SX, h: h * SY, d: d * SZ, c, emis, bone });
    const blob = (x0, y0, z0, x1, y1, z1, round, c, o) => { const a = Math.min(x0, x1) * SX, b = Math.min(y0, y1) * SY, d = Math.min(z0, z1) * SZ; parts.push({ k: 'blob', x: a, y: b, z: d, w: Math.abs(x1 - x0) * SX, h: Math.abs(y1 - y0) * SY, d: Math.abs(z1 - z0) * SZ, round, c, emis: !!(o && o.emis), o: o || null, bone }); };
    const ball = (x, y, z, r, c, o) => blob(x - r, y - r, z - r, x + r, y + r, z + r, 1, c, o);
    const tube = (path, radii, c, o) => { const pp = path.map(P3); const rr = radii.map(r => Array.isArray(r) ? [r[0] * SR, r[1] * SR] : [r * SR, r * SR]); const mr = Math.max(...rr.map(r => Math.max(r[0], r[1]))); const xs = pp.map(p => p[0]), ys = pp.map(p => p[1]), zs = pp.map(p => p[2]); const x = Math.min(...xs) - mr, y = Math.min(...ys) - mr, z = Math.min(...zs) - mr; parts.push({ k: 'tube', path: pp, radii: rr, c, emis: !!(o && o.emis), o: o || null, bone, x, y, z, w: Math.max(...xs) + mr - x, h: Math.max(...ys) + mr - y, d: Math.max(...zs) + mr - z }); };
    const plate = (pts, t, c, o) => { const pp = pts.map(P3); const xs = pp.map(p => p[0]), ys = pp.map(p => p[1]), zs = pp.map(p => p[2]); const x = Math.min(...xs) - t, y = Math.min(...ys) - t, z = Math.min(...zs) - t; parts.push({ k: 'plate', pts: pp, t: t * s, c, emis: !!(o && o.emis), o: o || null, bone, x, y, z, w: Math.max(...xs) + t - x, h: Math.max(...ys) + t - y, d: Math.max(...zs) + t - z }); };
    const cone = (b, dir, len, r, c, o) => { const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; const u = [dir[0] / l, dir[1] / l, dir[2] / l]; tube([b, [b[0] + u[0] * len * 0.5, b[1] + u[1] * len * 0.5, b[2] + u[2] * len * 0.5], [b[0] + u[0] * len, b[1] + u[1] * len, b[2] + u[2] * len]], [r, r * 0.55, 0.0005], c, Object.assign({ cap0: 'flat', cap1: 'none', segs: 6 }, o || {})); };
    const curl = (b, dir, len, r, c, bend, o) => { // a horn or a tail: a tapering tube that curves as it goes (bend: [bx, by, bz] added to the direction along the length)
      const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; const u = [dir[0] / l, dir[1] / l, dir[2] / l]; const pts = [], rr = []; const n = 4;
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push([b[0] + (u[0] + bend[0] * t) * len * t, b[1] + (u[1] + bend[1] * t) * len * t, b[2] + (u[2] + bend[2] * t) * len * t]); rr.push(i === n ? 0.0005 : r * (1 - t * 0.85)); }
      tube(pts, rr, c, Object.assign({ cap0: 'flat', cap1: 'none', segs: 6 }, o || {}));
    };
    const B = (i, kind, piv, extra) => { bones[i] = Object.assign({ kind, piv: P3(piv) }, extra || {}); bone = i; };
    // eyes: a bright eye with a white glint, looking +z; r is the eye radius
    const eyes = (x, y, z, r, o) => LOOK(x, y, z, r, { col: (o && o.col) || C.eye, brow: o && o.brow });
    /* the one eye every Kin shares: a shallow lens, not a ball. White of the eye, an iris dark at the top and bright below, a tall pupil,
       a big glint and a small one (both on the light's side, never mirrored), a dark upper lid. o.brow slants the lid for a fierce look;
       o.glow makes a dark eye with a lit iris; side = the eye faces out sideways (fish). */
    const LOOK = (ex, ey, ez, er, o = {}, side) => {
      const faceOn = !o.noFace && !bones[10] && !bones[11] && !bones[12]; // the first pair of eyes on a creature gets the moving lids and brows
      let col = o.col || C.eye; { const q = U.hexToRgb(col); if (q[0] + q[1] + q[2] < (q[0] > 1 ? 150 : 0.6)) col = hexMix(C.accent, '#3a2416', 0.4); } /* a plain black eye takes its colour from the Kin's accent */ const glow = !!o.glow; er *= er < 0.06 ? 1.3 : 1.12;
      const pt = (sd, u, v, w) => (w += 0.22, 0) || side ? [sd * (ex + w * er), ey + v * er, ez + u * er] : [sd * ex + u * er, ey + v * er, ez + w * er];
      const el = (sd, u, v, w, hu, hv, hw, c, oo) => { const p = pt(sd, u, v, w); const hx = (side ? hw : hu) * er, hy = hv * er, hz = (side ? hu : hw) * er; blob(p[0] - hx, p[1] - hy, p[2] - hz, p[0] + hx, p[1] + hy, p[2] + hz, 1, c, oo); };
      const deep = hexMix(col, '#0b0a16', 0.55), lite = hexMix(col, '#ffffff', 0.38), gx = side ? 0.3 : -0.3;
      for (const sd of [-1, 1]) {
        const inn = side ? 0 : -sd; /* toward the nose */
        el(sd, 0, 0.04, 0.26, 0.96, 1.16, 0.5, '#f8f6f0', { n: 5 });
        el(sd, inn * 0.1, -0.06, 0.6, 0.68, 0.88, 0.26, glow ? col : deep, { n: 5, emis: glow });
        el(sd, inn * 0.1, -0.42, 0.66, 0.5, 0.42, 0.2, glow ? hexMix(col, '#ffffff', 0.5) : lite, { n: 4, emis: glow });
        if (o.pupil === 'diamond') { const q = (u, v) => pt(sd, inn * 0.1 + u, v, 0.875); plate([q(0, 0.56), q(0.3, 0), q(0, -0.56), q(-0.3, 0)], er * 0.03, '#08060e'); } /* the folk's eyes: a cut-gem pupil */
        else el(sd, inn * 0.1, 0.0, 0.8, 0.24, 0.44, 0.1, '#08060e', { n: 4 });
        el(sd, inn * 0.1 + gx, 0.42, 0.84, 0.25, 0.27, 0.08, '#ffffff', { n: 3, emis: true });
        el(sd, inn * 0.1 - gx * 0.9, -0.46, 0.86, 0.11, 0.11, 0.05, '#ffffff', { n: 3, emis: true });
        const arc = [], rr = []; const a0 = o.brow ? 0.8 : 0.3, a1 = o.brow ? 1.2 : 0.3;
        for (let i = 0; i <= 6; i++) { const k = i / 6, a = Math.PI * (0.94 - 0.88 * k); const base = 0.04 + 1.17 * Math.sin(a); const cut = a0 + (a1 - a0) * (inn < 0 ? 1 - k : k); /* k runs -u to +u */
          arc.push(pt(sd, 0.99 * Math.cos(a), o.brow ? Math.min(base, side ? 0.95 : cut) : base, 0.5 + 0.18 * Math.sin(a))); rr.push((i === 0 || i === 6 ? 0.05 : 0.12) * er * (o.brow ? 1.15 : 1)); }
        tube(arc, rr, '#17111f', { segs: 6, cap0: 'round', cap1: 'round' });
        if (faceOn) { const home = bone, lidc = hexMix(C.body, C.dark, 0.22), bi = sd < 0 ? 11 : 12;
          if (!bones[10]) bones[10] = { kind: 'lid', piv: P3(pt(1, 0, 1.2, 0.5)), squash: true, on: home }; bone = 10; el(sd, 0, 0.02, 0.5, 1.06, 1.2, 0.72, lidc, { n: 3 });
          const bp = pt(sd, 0, 1.55, 0.5); bones[bi] = { kind: 'brow', piv: P3(bp), side: sd, amp: er * 0.42 * s, on: home }; bone = bi;
          const b0 = pt(sd, inn * 0.95, 1.42, 0.62), b1 = pt(sd, -inn * 1.05, 1.5, 0.4); tube([b0, [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + er * 0.1, (b0[2] + b1[2]) / 2 + (side ? 0 : er * 0.1)], b1], o.brow ? [er * 0.16, er * 0.22, er * 0.14] : [er * 0.09, er * 0.14, er * 0.08], o.brow || hexMix(C.body, C.dark, 0.6), { segs: 6, cap0: 'round', cap1: 'round' }); bone = home; }
        else if (o.brow) { const b0 = pt(sd, inn * 1.0, 1.0, 0.52), b1 = pt(sd, -inn * 1.1 + (side ? 1.0 : 0), 1.5, 0.42); if (side) { b0[2] = ez + er * 1.05; b0[1] = ey + er * 1.05; b1[2] = ez - er * 1.05; b1[1] = ey + er * 1.4; }
          tube([b0, [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + er * 0.08, (b0[2] + b1[2]) / 2 + (side ? 0 : er * 0.12)], b1], [er * 0.16, er * 0.22, er * 0.14], o.brow, { segs: 8, cap0: 'round', cap1: 'round' }); }
      }
    };
    // a ring of colour round an ellipsoid section (stripes, collars): centre (cx,cy,z), half-sizes hx,hy
    const ring = (cx, cy, z, hx, hy, th, c, o) => { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; pts.push([cx + Math.cos(a) * hx, cy + Math.sin(a) * hy, z]); } const rr = pts.map(() => th); tube(pts, rr, c, Object.assign({ cap0: 'none', cap1: 'none', segs: 6 }, o || {})); };
    const BPD = new Set(['embermonkey', 'torchmandrill', 'magmagorilla', 'wick', 'waxgiant', 'redpanda', 'froglet', 'riverfrog', 'sumofrog', 'otterpup', 'shellotter', 'axolotl', 'sporeling', 'mushknight', 'fungelder', 'mantisnymph', 'orchidmantis', 'mosssloth', 'molekit', 'minermole', 'drillmole', 'pangolinpup', 'pangolinknight', 'menhir', 'batpup', 'galebat', 'tempestbat', 'lemurkid', 'skylemur', 'gibbon', 'penguinchick', 'emperor', 'icegeneral', 'polarcub', 'polarbear', 'stoat', 'windupbot', 'coilsoldier', 'thundermech', 'voltjoey', 'thunderboxer', 'conductor', 'puppet', 'marionette', 'puppeteer', 'ayeaye', 'nightshaman', 'mimic', 'prismsprite', 'crystalknight', 'paladin', 'meerkatpup', 'sunsentinel', 'sunbear']);
    const BRD = new Set(['emberchick', 'flamekestrel', 'phoenix', 'emberrobin', 'firerobin', 'magmavulture', 'gullchick', 'seagull', 'albatross', 'puffling', 'puffin', 'heron', 'peachick', 'peafowl', 'bloompeacock', 'cygnet', 'lotusswan', 'hummingbird', 'emuchick', 'rockemu', 'terrorbird', 'hornbillchick', 'hornbill', 'shoebill', 'eaglet', 'hawk', 'stormeagle', 'swallow', 'swift', 'frigatebird', 'snowowlet', 'snowyowl', 'auroraowl', 'cranechick', 'crane', 'snowgoose', 'zapchick', 'cockatoo', 'thundercockatoo', 'kingfisherchick', 'kingfisher', 'lyrebird', 'ravenlet', 'raven', 'ravenking', 'nightjar', 'potoo', 'cassowary', 'squab', 'dove', 'sundove', 'goldchick', 'pheasant', 'ibis']);
    const SRP = new Set(['emberworm', 'fireviper', 'magmawyrm', 'cindercentipede', 'magmacentipede', 'flamecobra', 'elver', 'moray', 'leviathan', 'seaslug', 'blueslug', 'seakrait', 'inchworm', 'vinesnake', 'blossomserpent', 'gardensnail', 'mushsnail', 'treepython', 'earthworm', 'sandworm', 'titanworm', 'pebblemillipede', 'armormillipede', 'basilisk', 'windribbon', 'cloudserpent', 'skydragon', 'flyingsnakelet', 'paradisesnake', 'plumedserpent', 'frostgrub', 'icesnake', 'glacierwyrm', 'icicleel', 'auroraeel', 'whiterattler', 'wireworm', 'electriceel', 'thundereel', 'coilsnake', 'teslaserpent', 'batteryrattler', 'shadowgrub', 'nightadder', 'voidwyrm', 'lamprey', 'abysslamprey', 'twohead', 'glowworm', 'goldencobra', 'suncobra', 'lanterneel', 'beaconeel', 'rainbowboa']);
    const FLT = new Set(['emberspark', 'firewisp', 'wisplord', 'skylantern', 'dragonlantern', 'comet', 'droplet', 'waterorb', 'tidemoon', 'seaangel', 'greatseaangel', 'nautilus', 'seedfluff', 'dandelion', 'dandelionking', 'spore', 'fungusballoon', 'maplespinner', 'floatpebble', 'orbitring', 'floatisland', 'lodestone', 'lodeorbit', 'meteorite', 'kite', 'boxkite', 'dragonkite', 'balloonlet', 'hotairballoon', 'windchime', 'snowflake', 'crystalflake', 'blizzardstar', 'frostbreath', 'frostghost', 'auroraribbon', 'plasmabead', 'teslaorb', 'stormeye', 'bulbimp', 'bulbchandelier', 'magnet', 'floateye', 'eyecluster', 'watcher', 'hollowmask', 'cloakedmask', 'blackhole', 'halosprite', 'wingedorb', 'seraph', 'twinkle', 'star', 'crescentmoon']);
    const FSH = new Set(['emberfry', 'lionfish', 'infernolion', 'betta', 'firebetta', 'fireclown', 'minnow', 'reefshark', 'megalodon', 'seahorse', 'greatseahorse', 'mantaray', 'algaefry', 'koi', 'lotuskoi', 'seadragonfry', 'leafyseadragon', 'flowerhorn', 'stonefry', 'stonefish', 'reeftitan', 'armorfry', 'coelacanth', 'armorcatfish', 'flyfry', 'flyingfish', 'cloudmanta', 'sailfry', 'sailfish', 'hatchetfish', 'charfry', 'arcticchar', 'frostpike', 'icefishfry', 'crystalicefish', 'narwhal', 'sparkfry', 'neontetra', 'stormsword', 'torpedofry', 'torpedoray', 'eleccatfish', 'darkfry', 'viperfish', 'abyssgulper', 'barreleyefry', 'barreleye', 'ghostshark', 'glimmerfry', 'butterflyfish', 'sunfish', 'goldfish', 'celestialfish', 'moonfish']);
    // a level ring round a vertical axis (collars, coils, the bands of a funnel)
    const hring = (cx, cy, cz, r, th, c, o) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * 2; pts.push([cx + Math.cos(t) * r, cy, cz + Math.sin(t) * r]); } tube(pts, pts.map(() => th), c, Object.assign({ cap0: 'none', cap1: 'none', segs: 6 }, o || {})); };
    // markings over a body ellipsoid given as its box
    const markings = (x0, y0, z0, x1, y1, z1) => {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2, cz = (z0 + z1) / 2;
      if (f.stripes) for (let i = 0; i < 3; i++) { const u = -0.45 + i * 0.4; const k = Math.sqrt(Math.max(0.05, 1 - u * u)); ring(cx, cy, cz + u * hz, hx * k + 0.012, hy * k + 0.012, 0.028 + hx * 0.06, C.dark); }
      if (f.spots) for (let i = 0; i < 5; i++) { const u = -0.55 + ((i * 37) % 10) / 10 * 1.1, a = 0.35 + ((i * 53) % 10) / 10 * 2.4 * (i % 2 ? 1 : -1); const k = Math.sqrt(Math.max(0.05, 1 - u * u)); const px = cx + Math.cos(a) * hx * k, py = cy + Math.sin(a) * hy * k, pz = cz + u * hz; const r = 0.06 + hx * 0.12; ball(px, py, pz, r, C.accent, { n: 2 }); }
      if (f.armor) for (let i = 0; i < 3; i++) { const u = -0.5 + i * 0.42; const k = Math.sqrt(Math.max(0.1, 1 - u * u)); blob(cx - hx * 0.75 * k, y1 - 0.06, cz + u * hz - hz * 0.16, cx + hx * 0.75 * k, y1 + 0.05, cz + u * hz + hz * 0.16, 0.45, C.dark, { n: 2 }); }
    };
    const spine = (y, z0, z1, n, r) => { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + 0.5) / n; cone([0, y, z], [0, 1, -0.25], r * 2.6, r, C.accent); } };
    const wings = (sx, sy, sz, len, o) => { // a pair of wings from the shoulders at (±sx, sy, sz), spread sideways; bones 7/8 fold them
      for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * sx, sy, sz], { side: sd, fold: (o && o.fold) != null ? o.fold : -1.25 });
        const L = len; const pts = [[sd * sx, sy, sz + 0.1], [sd * (sx + L * 0.4), sy + L * 0.2, sz + 0.08], [sd * (sx + L * 0.78), sy + L * 0.26, sz], [sd * (sx + L), sy + L * 0.22, sz - 0.1], [sd * (sx + L * 0.92), sy + L * 0.04, sz - 0.28 * L], [sd * (sx + L * 0.7), sy - L * 0.04, sz - 0.3 * L], [sd * (sx + L * 0.45), sy - L * 0.08, sz - 0.25 * L], [sd * (sx + L * 0.2), sy - L * 0.1, sz - 0.18 * L]];
        plate(pts, 0.035, (o && o.col) || C.accent, { edge: C.dark });
        tube([[sd * sx, sy, sz + 0.08], [sd * (sx + L * 0.4), sy + L * 0.2, sz + 0.06], [sd * (sx + L * 0.78), sy + L * 0.26, sz]], [0.05, 0.04, 0.025], C.dark, { segs: 5, cap0: 'round', cap1: 'round' });
      } bone = 0;
    };
    let hover = 0, legLen = 0.5, kind = shape, flyer = false, sway = null;
    /* ---- the Moon's and the Halo's own Kin: bodies found on no other world ---- */
    let natDone = false, fitBody = null; const core = (x0, y0, z0, x1, y1, z1) => { const a = P3([x0, y0, z0]), b = P3([x1, y1, z1]); fitBody = [a[0], a[1], a[2], b[0], b[1], b[2]]; }; /* a body made of tubes says where its torso is, for whatever it is given to wear */
    if (form.plan && NATP.has(form.plan)) {
      natDone = true;
      const P = form.plan, t = Math.max(0, Math.min(2, (stage || 1) - 1)), el = dominant(sp.elem || [], 1)[0] || 'Stone';
      const bd = C.body, bl = C.belly, dk = C.dark, ac = C.accent, G = { emis: true }, pale = hexMix(bd, '#ffffff', 0.55), rock = hexMix(bd, dk, 0.45), rgb = (h) => U.hexToRgb(h);
      const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, Object.assign({ col: ac }, o), false);
      // eyes with somebody behind them, for the ones who rule: narrow, lidded, looking where they choose, and a brow each that can go its own way. er is the half width of one eye. o.mood: 'sly' (one brow up, a sideways look), 'grim' (both brows hard down), 'glee' (eyes squeezed nearly shut, brows high)
      const glare = (ex, ey, ez, er, o = {}) => { const mood = o.mood || 'grim', bc = o.brow || dk; for (const sd of [-1, 1]) { const up = mood === 'sly' && sd > 0, open = mood === 'glee' ? 0.28 : mood === 'sly' ? (up ? 0.95 : 0.6) : 0.72, px = mood === 'sly' ? -er * 0.3 : -sd * er * 0.12, x = sd * ex;
          blob(x - er, ey, ez - er * 0.3, x + er, ey + er * 1.5 * open, ez + er * 0.42, 1, '#f6f0e2', { n: 3 }); if (mood !== 'glee') { ball(x + px, ey + er * 0.7 * open, ez + er * 0.36, er * 0.5, o.col || C.eye, { emis: true, n: 2 }); ball(x + px * 1.2, ey + er * 0.7 * open, ez + er * 0.62, er * 0.24, '#0a0810', { n: 1 }); ball(x + px * 1.2 + er * 0.2, ey + er * 0.95 * open, ez + er * 0.72, er * 0.1, '#ffffff', { n: 1, emis: true }); }
          blob(x - er * 1.1, ey + er * 1.5 * open - er * 0.2, ez - er * 0.3, x + er * 1.1, ey + er * 1.5 * open + er * 0.45, ez + er * 0.55, 1, o.lid || bc, { n: 2 }); // the lid
          const yi = mood === 'grim' ? 0.9 : mood === 'glee' ? 2.3 : up ? 2.6 : 1.15, yo = mood === 'grim' ? 2.2 : mood === 'glee' ? 2.0 : up ? 2.5 : 1.9, ym = mood === 'grim' ? 1.75 : mood === 'glee' ? 2.6 : up ? 3.1 : 1.7;
          tube([[x - sd * er * 1.25, ey + er * yi, ez + er * 0.7], [x, ey + er * ym, ez + er * 0.75], [x + sd * er * 1.5, ey + er * yo, ez + er * 0.35]], [er * 0.3, er * 0.42, er * 0.26], bc, { segs: 6, cap0: 'round', cap1: 'round' }); } };
      // and a mouth to go with them, across the front of a muzzle: w half its width. 'sly' a grin up one side with one fang showing, 'grim' turned down over bared teeth, 'glee' wide open and laughing
      const maw = (y, z, w, mood, tooth) => { const tc = tooth || '#f4efdf';
        if (mood === 'glee') { blob(-w * 0.85, y - w * 0.75, z - w * 0.3, w * 0.85, y + w * 0.12, z + w * 0.12, 0.9, '#3a1018', { n: 3 }); blob(-w * 0.5, y - w * 0.75, z - w * 0.2, w * 0.5, y - w * 0.4, z + w * 0.16, 1, '#c8485a', { n: 2 }); for (let i = 0; i < 5; i++) blob((i - 2.5) * w * 0.3, y - w * 0.14, z + w * 0.04, (i - 1.5) * w * 0.3 - w * 0.03, y + w * 0.1, z + w * 0.16, 0.6, tc, { n: 1 }); tube([[-w, y + w * 0.2, z], [0, y + w * 0.08, z + w * 0.1], [w, y + w * 0.2, z]], [0.012, 0.016, 0.012], dk, { segs: 5, cap0: 'round', cap1: 'round' }); return; }
        const l = mood === 'sly' ? -0.12 : -0.3, r = mood === 'sly' ? 0.55 : -0.3, m = mood === 'sly' ? -0.1 : 0.12; tube([[-w, y + w * l, z - w * 0.12], [-w * 0.3, y + w * m, z + w * 0.06], [w * 0.45, y + w * (m + (mood === 'sly' ? 0.12 : 0)), z + w * 0.04], [w, y + w * r, z - w * 0.14]], [0.012, 0.02, 0.02, 0.012], dk, { segs: 5, cap0: 'round', cap1: 'round' });
        if (mood === 'sly') { cone([w * 0.62, y + w * 0.2, z + w * 0.02], [0.1, -1, 0.1], w * 0.42, w * 0.11, tc, { segs: 5 }); ball(w * 1.04, y + w * 0.6, z - w * 0.16, w * 0.12, dk, { n: 1 }); } else for (let i = 0; i < 6; i++) blob((i - 3) * w * 0.26, y + w * 0.02 - Math.abs(i - 2.5) * w * 0.07 - w * 0.2, z + w * 0.0, (i - 2) * w * 0.26 - w * 0.04, y + w * 0.1 - Math.abs(i - 2.5) * w * 0.07, z + w * 0.1, 0.5, tc, { n: 1 }); };
      const crownlet = (cx, cy, cz, r, lean) => { hring(cx, cy, cz, r, r * 0.22, '#3a3440'); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; cone([cx + Math.cos(a) * r, cy + r * 0.1, cz + Math.sin(a) * r], [Math.cos(a) * 0.3 + lean, 1, Math.sin(a) * 0.3], r * (i % 2 ? 1.5 : 0.95), r * 0.24, '#4a4258', { segs: 4 }); } ball(cx, cy + r * 0.2, cz + r, r * 0.3, '#c58bff', { emis: true, n: 2 }); };
      const smile = (y, z, w) => tube([[-w, y + w * 0.4, z - 0.01], [0, y, z], [w, y + w * 0.4, z - 0.01]], [0.012, 0.013, 0.012], dk, { cap0: 'round', cap1: 'round', segs: 5 });
      const arc = (fn, n, r0, c, o) => { const p = []; for (let i = 0; i <= n; i++) p.push(fn(i / n)); tube(p, p.map((_, i) => r0 * (0.25 + 0.75 * Math.sin(i / n * Math.PI))), c, Object.assign({ cap0: 'round', cap1: 'round', segs: 6 }, o || {})); };
      /* the element a Kin carries, grown at one spot */
      const grow = (x, y, z, r) => {
        if (el === 'Stone') { ball(x, y, z, r * 0.8, rock, { n: 2 }); ball(x + r * 0.7, y - r * 0.3, z - r * 0.2, r * 0.5, pale, { n: 2 }); hring(x, y + r * 0.62, z, r * 0.42, r * 0.12, ac, G); }
        else if (el === 'Void') { ball(x, y, z, r * 0.8, '#120a22', { n: 3 }); hring(x, y, z, r * 1.15, r * 0.1, ac, G); }
        else if (el === 'Light') { for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) cone([x, y, z], d, r * 1.5, r * 0.3, ac, G); ball(x, y, z, r * 0.42, '#ffffff', G); }
        else if (el === 'Frost') { for (const [dx, dz, k] of [[0, 0, 1.7], [0.6, 0.2, 1.1], [-0.5, -0.3, 1.2]]) cone([x + dx * r, y - r * 0.3, z + dz * r], [dx * 0.4, 1, dz * 0.4], r * k, r * 0.4, ac, G); }
        else if (el === 'Gale') { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 4.6, rr = r * (1 - i / 11); p.push([x + Math.cos(a) * rr, y + i / 8 * r * 1.3, z + Math.sin(a) * rr]); } tube(p, p.map((_, i) => r * 0.2 * (1 - i / 10)), ac, { emis: true, cap0: 'round', cap1: 'round', segs: 5 }); }
        else if (el === 'Spark') tube([[x - r * 0.2, y - r * 0.4, z], [x + r * 0.4, y + r * 0.2, z], [x - r * 0.25, y + r * 0.5, z], [x + r * 0.3, y + r * 1.4, z]], [r * 0.14, r * 0.17, r * 0.13, r * 0.02], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'none' });
        else if (el === 'Flame') { ball(x, y, z, r * 0.6, ac, G); cone([x, y + r * 0.2, z], [0.15, 1, 0], r * 1.6, r * 0.5, ac, G); ball(x, y, z, r * 0.3, '#fff6c8', G); }
        else if (el === 'Tide') { ball(x, y, z, r * 0.7, ac, { n: 3 }); cone([x, y + r * 0.4, z], [0, 1, 0], r * 0.9, r * 0.5, ac); ball(x - r * 0.2, y + r * 0.2, z + r * 0.5, r * 0.18, '#ffffff', G); }
        else { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(x + Math.cos(a) * r * 0.6, y, z + Math.sin(a) * r * 0.6, r * 0.42, pale, { n: 2 }); } ball(x, y + r * 0.15, z, r * 0.4, ac, G); }
      };
      const leg4 = (y, xw, zf, zb, th, c, fc, o = {}) => { const sp2 = o.splay || 0; for (const [sd, lz, bi, ph] of [[-1, zf, 2, 0], [1, zf, 3, Math.PI], [-1, zb, 4, Math.PI], [1, zb, 5, 0]]) { B(bi, 'leg', [sd * xw, y, lz], { phase: ph, len: y });
        const fx = sd * xw * (1 + sp2 * 1.6); tube([[sd * xw, y, lz], [sd * xw * (1 + sp2), y * 0.5, lz + (o.knee == null ? 0.03 : o.knee)], [fx, 0.07, lz]], [th, th * 0.85, th * 0.75], c, { cap0: 'round', cap1: 'none' });
        blob(fx - th * 1.25, 0, lz - th * 1.1, fx + th * 1.25, th * 1.3, lz + th * (o.toe || 1.9), 0.75, fc, { n: 2 }); } bone = 0; legLen = y; };
      const leg2 = (hip, xw, th, c, fc, o = {}) => { for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * xw, hip, 0], { phase: sd < 0 ? 0 : Math.PI, len: hip });
        tube([[sd * xw, hip, 0], [sd * xw * 1.05, hip * 0.5, o.digi ? -0.06 : 0.03], [sd * xw, 0.08, 0]], [th, th * 0.85, th * 0.75], c, { cap0: 'round', cap1: 'none' });
        blob(sd * xw - th * 1.25, 0, -th * 1.0, sd * xw + th * 1.25, th * 1.4, th * (o.toe || 2.4), 0.7, fc, { n: 2 }); } bone = 0; legLen = hip; };
      const arm2 = (sh, xw, len, th, c, hc, o = {}) => { for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * xw, sh, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd });
        const hx = sd * (xw + len * (o.out == null ? 0.35 : o.out)), hy = sh - len * 0.9, hz = len * (o.fwd == null ? 0.15 : o.fwd);
        tube([[sd * xw, sh, 0], [sd * (xw + len * 0.3), sh - len * 0.45, 0.02], [hx, hy, hz]], [th, th * 0.85, th * 0.8], c, { cap0: 'round', cap1: 'round' }); ball(hx, hy, hz, th * 1.35, hc, { n: 2 }); if (o.hand) o.hand(sd, hx, hy, hz); } bone = 0; };
      /* a ball with a lit side and a dark side (a phase of the moon): lit where the surface faces +x beyond thr */
      const phaseOrb = (cx, cy, cz, r, lit, dark, thr) => { const p = [], rr = [], L = rgb(lit), D = rgb(dark); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; p.push([cx, cy + Math.sin(a) * r, cz]); rr.push(Math.max(0.002, Math.cos(a) * r)); } tube(p, rr, lit, { segs: 16, cap0: 'none', cap1: 'none', shade: (q, nx, ny) => ny * 0.85 - nx * 0.5 > thr ? L : D }); };

      /* a part with a life of its own (Anim 'life'): smoke, embers, a pulsing glow, a nodding sprig. Distances are in the creature's own units */
      const LIFE = (i, piv, o = {}) => { bones[i] = Object.assign({ kind: 'life', piv: P3(piv) }, o, { rise: (o.rise || 0) * SY, dx: (o.dx || 0) * SX, dz: (o.dz || 0) * SZ, wob: (o.wob || 0) * SX }); bone = i; };
      /* ================= THE BASE SET (Stratakin Base Set doc; drawn from art/turnarounds) =================
         Each is built by hand from its turnaround sheet, every stage its own creature, with the parts that should move given a life of their own. */
      if (P === 'k_pebblub') { /* Pebblub > Cobblot > Bouldozan. Short-legged and barrel-bodied, a soft pale belly and a back thick with the stones it glues on; rivals stamp a ring and shove.
           Young: a grumpy squat thing under a heap of pebbles with moss between. Grown: bigger stones, a wider stance. Full: up on its hind legs, arms and legs cased in boulders bound with flowering vine */
        const hide = '#9a8468', hide2 = '#847058', bel = '#e8d6a8', st1 = '#9a9488', st2 = '#b86a44', st3 = '#7f7a70', moss = '#7d8f3a', leaf = '#6f9a3c', horn = '#e6d8b8', vine = '#5f7a34';
        const rock = (x, y, z, r, i, fl) => blob(x - r, y - r * (fl || 0.7), z - r * 0.9, x + r, y + r * (fl || 0.7), z + r * 0.9, 0.85, [st1, st2, st3, hexMix(st1, st2, 0.4)][i % 4], { n: 3 });
        const face = (hy, hz, hk, jaw) => { B(1, 'head', [0, hy, hz - 0.1 * hk]); blob(-0.2 * hk, hy - 0.15 * hk, hz - 0.14 * hk, 0.2 * hk, hy + 0.14 * hk, hz + 0.16 * hk, 1, hide, { under: bel, n: 5 }); blob(-0.19 * hk, hy - 0.17 * hk, hz + 0.0, 0.19 * hk, hy - 0.03 * hk, hz + 0.19 * hk, 1, bel, { n: 4 }); // a wide flat jaw
          tube([[-0.16 * hk, hy - 0.05 * hk, hz + 0.15 * hk], [0, hy - 0.015 * hk, hz + 0.195 * hk], [0.16 * hk, hy - 0.05 * hk, hz + 0.15 * hk]], [0.008, 0.012, 0.008], '#4a3a2c', { segs: 4, cap0: 'round', cap1: 'round' }); // a mouth set in a frown
          for (const sd of [-1, 1]) { cone([sd * 0.1 * hk, hy + 0.12 * hk, hz + 0.02 * hk], [sd * 0.25, 1, 0.1], 0.1 * hk, 0.035 * hk, horn, { segs: 6 }); ball(sd * 0.03 * hk, hy + 0.01 * hk, hz + 0.185 * hk, 0.008 * hk, '#4a3a2c', { n: 2 }); }
          look(0.1 * hk, hy + 0.045 * hk, hz + 0.12 * hk, 0.027 * hk, { col: '#b8862c', brow: hide2 }); bone = 0; };
        const sprig = (x, y, z, k2) => { tube([[x, y, z], [x, y + 0.09 * k2, z]], [0.008 * k2, 0.006 * k2], leaf, { segs: 4 }); for (const [dx, dy] of [[-0.04, 0.09], [0.04, 0.1], [0, 0.13]]) blob(x + dx * k2 - 0.025 * k2, y + dy * k2 - 0.012 * k2, z - 0.03 * k2, x + dx * k2 + 0.025 * k2, y + dy * k2 + 0.012 * k2, z + 0.03 * k2, 1, leaf, { n: 3 }); };
        if (t < 2) { kind = 'quadruped'; const k = t ? 1.3 : 1, w = 0.27 * k, L = 0.62 * k, legY = 0.14 * k, top = 0.42 * k;
          for (const [sd, lz, bi, ph] of [[-1, L * 0.3, 2, 0], [1, L * 0.3, 3, Math.PI], [-1, -L * 0.3, 4, Math.PI], [1, -L * 0.3, 5, 0]]) { const x = sd * w * 0.92; B(bi, 'leg', [x, legY + 0.04, lz], { phase: ph, len: legY, amp: 0.4 }); blob(x - 0.1 * k, 0.03, lz - 0.1 * k, x + 0.1 * k, legY + 0.14 * k, lz + 0.11 * k, 1, hide, { n: 4 }); blob(x - 0.09 * k, 0, lz - 0.05 * k, x + 0.09 * k, 0.07 * k, lz + 0.15 * k, 1, hide2, { n: 3 }); for (const a of [-0.05, 0, 0.05]) cone([x + a * k, 0.03 * k, lz + 0.14 * k], [a * 3, -0.3, 1], 0.05 * k, 0.018 * k, horn, { segs: 4 }); } bone = 0; legLen = legY;
          blob(-w, legY - 0.05 * k, -L / 2, w, top, L / 2, 1, hide, { under: bel, n: 5 }); blob(-w * 0.8, legY - 0.07 * k, -L * 0.2, w * 0.8, legY + 0.18 * k, L / 2 + 0.03 * k, 1, bel, { n: 4 });
          /* the stones: laid like a cairn, the biggest low on the flanks, one on top, moss in the gaps */
          blob(-w * 0.95, top - 0.14 * k, -L * 0.48, w * 0.95, top + 0.06 * k, L * 0.3, 1, moss, { n: 4 });
          let n = 0; for (const [e, cnt, r] of [[0.15, 9, 0.105], [0.6, 7, 0.1], [1.05, 4, 0.09]]) for (let i = 0; i < cnt; i++) { const a = (i + (n % 2) * 0.5) / cnt * 6.283, x = Math.cos(a) * Math.cos(e) * w * 0.98, z = -L * 0.1 + Math.sin(a) * Math.cos(e) * L * 0.42, y = top - 0.1 * k + Math.sin(e) * 0.22 * k; if (z > L * 0.22 && e < 0.5) continue; rock(x, y, z, r * k * (t ? 1.15 : 1), n++, 0.62); }
          rock(0, top + 0.17 * k, -L * 0.1, 0.11 * k, 1, 0.6); sprig(-w * 0.6, top + 0.05 * k, -L * 0.2, k); sprig(w * 0.5, top + 0.08 * k, 0, k * 0.8); if (t) { sprig(0.05, top + 0.2 * k, -L * 0.3, k); for (let i = 0; i < 5; i++) { const a = i * 1.3; ball(Math.cos(a) * w * 0.8, top + 0.02 * k, -L * 0.1 + Math.sin(a) * L * 0.35, 0.03 * k, '#f4e8c8', { n: 3 }); } }
          face(legY + 0.2 * k, L / 2 + 0.03 * k, k, 0);
        } else { kind = 'biped'; const k = 1.5, hip = 0.5;
          /* upright: legs and arms are stacks of boulders, each bound with a hoop of vine and flowers */
          const limb = (pts, r0, r1, bi, kindB, ph) => { B(bi, kindB, pts[0], { phase: ph, len: pts[0][1], side: Math.sign(pts[0][0]), amp: 0.3 }); for (let i = 0; i < pts.length; i++) { const q = pts[i], r = r0 + (r1 - r0) * i / (pts.length - 1); rock(q[0], q[1], q[2], r, i + bi, 0.85); hring(q[0], q[1] - r * 0.75, q[2], r * 0.8, 0.018, vine); if (i % 2 === 0) ball(q[0] + Math.sign(q[0]) * r * 0.85, q[1] - r * 0.6, q[2] + r * 0.3, 0.03, i ? '#f4b8cc' : '#f4e8c8', { n: 3 }); } bone = 0; };
          for (const sd of [-1, 1]) { limb([[sd * 0.3, hip, 0], [sd * 0.33, hip * 0.55, 0.02]], 0.2, 0.19, sd < 0 ? 4 : 5, 'leg', sd < 0 ? 0 : Math.PI); bone = sd < 0 ? 4 : 5; blob(sd * 0.33 - 0.17, 0, -0.12, sd * 0.33 + 0.17, 0.16, 0.26, 1, hide2, { n: 4 }); for (const a of [-0.09, 0, 0.09]) ball(sd * 0.33 + a, 0.05, 0.25, 0.04, hide, { n: 3 }); bone = 0;
            limb([[sd * 0.52, 1.12, 0.02], [sd * 0.62, 0.84, 0.08], [sd * 0.64, 0.56, 0.14]], 0.22, 0.2, sd < 0 ? 2 : 3, 'arm', sd < 0 ? 0 : Math.PI); bone = sd < 0 ? 2 : 3; blob(sd * 0.64 - 0.13, 0.3, 0.05, sd * 0.64 + 0.13, 0.48, 0.3, 1, hide2, { n: 4 }); bone = 0; } legLen = hip;
          blob(-0.4, hip - 0.12, -0.3, 0.4, 1.3, 0.3, 1, hide, { n: 5 }); blob(-0.33, hip - 0.1, 0.0, 0.33, 1.2, 0.36, 1, bel, { n: 5 }); for (let i = 0; i < 4; i++) tube([[-0.27, hip + 0.12 + i * 0.16, 0.3], [0, hip + 0.1 + i * 0.16, 0.365], [0.27, hip + 0.12 + i * 0.16, 0.3]], [0.006, 0.008, 0.006], '#c9b684', { segs: 3 }); // belly folds
          blob(-0.42, 1.0, -0.36, 0.42, 1.42, 0.1, 1, moss, { n: 4 }); let n = 0; for (const [yy, cnt, rr] of [[1.05, 7, 0.36], [1.28, 6, 0.3]]) for (let i = 0; i < cnt; i++) { const a = Math.PI * (0.05 + 0.9 * i / (cnt - 1)); rock(Math.cos(a) * rr * 1.15, yy, -0.12 - Math.sin(a) * rr * 0.75, 0.15, n++, 0.8); }
          for (let i = 0; i < 7; i++) { const a = (i - 3) / 3; cone([a * 0.33, 1.38 - Math.abs(a) * 0.1, -0.2], [a * 0.3, 1, -0.25], 0.3 - Math.abs(a) * 0.08, 0.1, i % 2 ? st1 : st3, { segs: 5 }); } // a crest of standing stones
          LIFE(13, [0, 1.4, -0.1], { f: 0.3, amp: 0.03 }); for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8); sprig(Math.cos(a) * 0.42, 1.3 + Math.sin(a) * 0.08, -0.1 - Math.sin(a) * 0.15, 1.1); ball(Math.cos(a + 0.2) * 0.4, 1.2, 0.05 - Math.sin(a) * 0.1, 0.03, i % 2 ? '#f4b8cc' : '#f4e8c8', { n: 3 }); } bone = 0;
          face(1.33, 0.2, 1.15, 0);
        }
      } else if (P === 'k_dewlet') { /* Dewlet > Dewlamp > Lanternwyse. It carries a drop of light like a lantern. Young: a soft low creature with a leaf ruff, its tail arched right over its back with one glowing drop hung from the tip.
           Grown: taller, three lamps. Full: long-legged and stately, a whole procession of paper lanterns swinging along its back */
        kind = 'quadruped'; const bd = '#f1d9c0', pur = '#a8809a', pur2 = '#c09aae', lf1 = '#d9a05a', lf2 = '#c8788a', glow = '#ffd68a', hot = '#fff3c8', k = [1, 1.3, 1.8][t];
        const legY = [0.13, 0.26, 0.5][t] * (t === 2 ? 1 : k), L = [0.52, 0.56, 0.62][t] * k, w = [0.13, 0.12, 0.11][t] * k, top = legY + [0.22, 0.22, 0.24][t] * k;
        leg4(legY, w * 0.75, L * 0.34, -L * 0.34, [0.045, 0.04, 0.034][t] * k, bd, hexMix(bd, '#e8a890', 0.3), { toe: 1.5 });
        blob(-w, legY - 0.04 * k, -L / 2, w, top, L / 2, 1, bd, { n: 5 }); blob(-w * 0.94, legY + 0.1 * k, -L * 0.5, w * 0.94, top + 0.012 * k, L * 0.42, 1, pur, { n: 5 }); // a purple saddle of colour down the back
        for (let i = 0; i < 10; i++) { const q = U.hash3(i, 1, 3, 51), sd = i % 2 ? 1 : -1, rr = 0.016 * k; blob(sd * w * 0.97 - 0.006, legY + 0.04 * k + (i % 3) * 0.03 * k - rr, -L * 0.4 + q * L * 0.8 - rr, sd * w * 0.97 + 0.006, legY + 0.04 * k + (i % 3) * 0.03 * k + rr, -L * 0.4 + q * L * 0.8 + rr, 1, pur2, { n: 3 }); }
        const flower = (x, y, z, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; blob(x - 0.008, y + Math.sin(a) * r - r * 0.55, z + Math.cos(a) * r - r * 0.55, x + 0.008, y + Math.sin(a) * r + r * 0.55, z + Math.cos(a) * r + r * 0.55, 1, '#fbe6d2', { n: 3 }); } ball(x, y, z, r * 0.4, lf1, { n: 3 }); }; for (const sd of [-1, 1]) flower(sd * w * 1.0, (legY + top) / 2 + 0.03 * k, 0, 0.05 * k);
        const nh = [0.05, 0.18, 0.3][t] * k, hy = top + nh + 0.04 * k, hz = L / 2 + 0.06 * k; if (t) { tube([[0, top - 0.06 * k, L / 2 - 0.06 * k], [0, top + nh * 0.5, L / 2 + 0.02 * k], [0, hy - 0.03 * k, hz - 0.03 * k]], [0.085 * k, 0.06 * k, 0.05 * k], bd, { segs: 9, cap0: 'none', cap1: 'round' }); tube([[0, top - 0.02 * k, L / 2 - 0.1 * k], [0, top + nh * 0.55, L / 2 - 0.02 * k], [0, hy, hz - 0.07 * k]], [0.06 * k, 0.045 * k, 0.04 * k], pur, { segs: 8, cap0: 'round', cap1: 'round' }); }
        const hk = [1.2, 1.15, 1.1][t] * (t ? 1.1 : 1); B(1, 'head', [0, hy - 0.03, hz - 0.06 * hk]); blob(-0.1 * hk, hy - 0.085 * hk, hz - 0.1 * hk, 0.1 * hk, hy + 0.09 * hk, hz + 0.13 * hk, 1, bd, { n: 5 }); blob(-0.085 * hk, hy + 0.01 * hk, hz - 0.1 * hk, 0.085 * hk, hy + 0.095 * hk, hz + 0.05 * hk, 1, pur, { n: 4 }); smile(hy - 0.045 * hk, hz + 0.125 * hk, 0.022 * hk);
        look(0.065 * hk, hy + 0.01 * hk, hz + 0.075 * hk, 0.032 * hk, { col: '#6a3a5a' });
        for (const sd of [-1, 1]) for (let i = 0; i < 4 + t; i++) curl([sd * 0.08 * hk, hy + 0.02 * hk - i * 0.02 * hk, hz - 0.06 * hk], [sd * 1, 0.5 - i * 0.4, -0.6], (0.14 + (i % 2) * 0.03) * hk, 0.04 * hk, i % 2 ? lf1 : lf2, [0, -0.4, -0.3], { segs: 5 }); // a ruff of leaves behind the cheeks
        if (t === 2) for (const sd of [-1, 1]) { const f = [[sd * 0.03, hy + 0.09 * hk, hz - 0.02], [sd * 0.08, hy + 0.3 * hk, hz], [sd * 0.16, hy + 0.34 * hk, hz + 0.08]]; tube(f, [0.012, 0.01, 0.008], lf1, { segs: 4 }); ball(f[2][0], f[2][1] - 0.02, f[2][2], 0.035, glow, { emis: true, n: 3 }); }
        bone = 0;
        /* a lantern: a drop of light in a paper skin, hung on a stalk, swinging */
        const lamp = (bi, hang, r, ph, par) => { LIFE(bi, hang, { f: 0.45, amp: 0.16, ph, on: par }); tube([hang, [hang[0], hang[1] - r * 0.5, hang[2]]], [0.008, 0.008], lf1, { segs: 3 }); const cy2 = hang[1] - r * 1.5; blob(hang[0] - r, cy2 - r * 1.1, hang[2] - r, hang[0] + r, cy2 + r, hang[2] + r, 1, glow, { emis: true, n: 4 }); ball(hang[0], cy2 - r * 0.1, hang[2], r * 0.62, hot, { emis: true, n: 3 }); cone([hang[0], cy2 + r * 0.8, hang[2]], [0, 1, 0], r * 0.7, r * 0.5, pur2, { segs: 6 }); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; curl([hang[0] + Math.cos(a) * r * 0.3, cy2 + r * 0.95, hang[2] + Math.sin(a) * r * 0.3], [Math.cos(a), -0.6, Math.sin(a)], r * 1.1, r * 0.2, i % 2 ? lf1 : lf2, [0, -0.8, 0], { segs: 4 }); } bone = 0; };
        if (t < 2) { /* the tail, arched forward over its back like a crook */
          B(6, 'tail', [0, top - 0.03 * k, -L / 2], { amp: 0.4 }); const R2 = [0.3, 0.36][t] * k, pts = []; for (let i = 0; i <= 9; i++) { const a = -0.5 + i / 9 * 3.3; pts.push([0, top + R2 * 0.95 - Math.cos(a) * R2 * 1.05 + 0.02, -L / 2 - Math.sin(a) * R2 * 0.75 + i * 0.045 * k]); } tube(pts, pts.map((_, i) => (0.04 - i * 0.003) * k), pur, { segs: 7, cap0: 'round', cap1: 'round' }); for (let i = 2; i < 9; i++) for (const sd of [-1, 1]) curl(pts[i], [sd, 0.4, -0.3], 0.09 * k, 0.028 * k, i % 2 ? lf1 : lf2, [0, 0.3, 0], { segs: 4 });
          lamp(9, pts[9], 0.07 * k, 0, 6); if (t) { lamp(13, pts[7], 0.055 * k, 0.3, 6); lamp(8, pts[5], 0.05 * k, 0.6, 6); } }
        else { B(6, 'tail', [0, top - 0.03 * k, -L / 2], { amp: 0.5 }); tube([[0, top - 0.03 * k, -L / 2], [0, top - 0.2 * k, -L / 2 - 0.3 * k], [0, top - 0.5 * k, -L / 2 - 0.42 * k]], [0.06 * k, 0.035 * k, 0.015 * k], pur, { segs: 7, cap1: 'round' }); for (let i = 0; i < 4; i++) ball(0, top - 0.3 * k - i * 0.07 * k, -L / 2 - 0.36 * k - i * 0.02 * k, 0.03 * k, glow, { emis: true, n: 3 }); bone = 0;
          for (const [bi, z, hh, r, ph] of [[9, L * 0.12, 0.62, 0.13, 0], [13, -L * 0.1, 0.52, 0.11, 0.25], [8, -L * 0.3, 0.44, 0.095, 0.5], [7, -L * 0.46, 0.36, 0.08, 0.75]]) { const hang = [0, top + hh * k * 0.62, z]; tube([[0, top - 0.02, z + 0.06 * k], [0, top + hh * k * 0.5, z + 0.05 * k], hang], [0.018 * k, 0.014 * k, 0.01 * k], lf1, { segs: 5 }); lamp(bi, hang, r * k * 0.85, ph, 0); } }
      } else if (P === 'k_wishlop' || P === 'k_emberlop' || P === 'k_tidelop' || P === 'k_bloomlop') { /* THE STARTER. Wishlop: long soft ears, a long thin tail with a dandelion clock on the end of it. One species;
           the first stone it is given decides what it becomes (drawings: art/turnarounds/starter_*.jpg). Flame: Emberlop > Pyrelope, ears edged then made of fire, the clock a ball of sparks then a blaze.
           Tide: Tidelop > Rillope, ears to fins then veils, the clock a globe of dew then a fountain. Bloom: Bloomlop > Grovelope, ears to leaves, the clock a bud, then antlers in blossom and the clock full again */
        kind = 'quadruped'; const V = P === 'k_emberlop' ? 'f' : P === 'k_tidelop' ? 't' : P === 'k_bloomlop' ? 'b' : 'w', g = V === 'w' ? 0 : t === 0 ? 1 : 2;
        const coat = { w: '#d9bd92', f: g === 2 ? '#a8591f' : '#c9773a', t: g === 2 ? '#5f86ad' : '#9dbfe0', b: g === 2 ? '#8a6a48' : '#9aa860' }[V], bel = { w: '#f3e6cc', f: '#f1d2a4', t: '#eef4f8', b: '#efe6cc' }[V], sock = { w: hexMix(coat, '#ffffff', 0.25), f: g === 2 ? '#3a2018' : coat, t: hexMix(coat, '#2f4f78', 0.35), b: g === 2 ? '#5a4028' : coat }[V];
        const fleck = { w: '#bfe0ff', f: '#ffc04a', t: '#4f78b0', b: '#f6f2dc' }[V], eyeC = { w: '#8a5a1e', f: '#c9781e', t: '#3f8f86', b: '#7a6a2e' }[V], fy = '#ffd66e', fo = '#ff8a2a';
        const k = [1, 1.25, 1.75][g], legY = [0.27, 0.34, 0.37][g] * k, L = [0.58, 0.54, 0.52][g] * k, w = 0.115 * k, top = legY + 0.2 * k, th = 0.036 * k;
        leg4(legY, w * 0.72, L * 0.36, -L * 0.36, th, coat, sock, { toe: 1.6 }); if (g === 2 && V !== 'b') for (const [sx, lz] of [[-1, L * 0.36], [1, L * 0.36], [-1, -L * 0.36], [1, -L * 0.36]]) tube([[sx * w * 0.72, legY * 0.55, lz], [sx * w * 0.72, 0.08, lz]], [th * 0.95, th * 0.82], sock, { segs: 8, cap0: 'round', cap1: 'none' });
        if (V === 't') for (const [sx, lz] of [[-1, L * 0.36], [1, L * 0.36], [-1, -L * 0.36], [1, -L * 0.36]]) { blob(sx * w * 0.72 - th * 2, 0, lz - th, sx * w * 0.72 + th * 2, th * 0.7, lz + th * 3, 1, sock, { n: 3 }); if (g === 2) curl([sx * w * 0.72, legY * 0.3, lz - th], [0, 0.2, -1], 0.14 * k, th * 0.9, '#cfe6f6', [0, -0.6, 0], { emis: true, segs: 5 }); }
        blob(-w, legY - 0.05 * k, -L / 2, w, top, L / 2, 1, coat, { under: bel, n: 5 }); blob(-w * 0.85, legY - 0.02 * k, L * 0.18, w * 0.85, top + 0.03 * k, L / 2 + 0.05 * k, 1, coat, { under: bel, n: 4 }); // a deep chest
        for (let i = 0; i < 12 + g * 5; i++) { const q = U.hash3(i, 1, g, 81), q2 = U.hash3(i, 2, g, 82), z = -L * 0.42 + q * L * 0.7, sd = i % 2 ? 1 : -1, a = 0.35 + q2 * 0.9, rr = (0.012 + 0.008 * U.hash3(i, 3, g, 83)) * k; blob(sd * Math.sin(a) * w * 0.99 - rr * 0.4, (legY + top) / 2 + Math.cos(a) * (top - legY) * 0.5 - rr, z - rr, sd * Math.sin(a) * w * 0.99 + rr, (legY + top) / 2 + Math.cos(a) * (top - legY) * 0.5 + rr, z + rr, 1, fleck, { emis: V === 'f' || V === 'w', n: 3 }); }
        if (V === 'b') { for (let i = 0; i < 10 + g * 16; i++) { const q = U.hash3(i, 4, g, 84), a = (U.hash3(i, 5, g, 85) - 0.5) * (g === 2 ? 2.6 : 1.6), z = -L * 0.42 + q * L * 0.8, x = Math.sin(a) * w * 1.03, y = (legY + top) / 2 + Math.cos(a) * (top - legY) * 0.56, r = (0.03 + 0.012 * (i % 3)) * k; ball(x, y, z, r, i % 3 ? '#6f9a3c' : '#8fb24a', { n: 3 }); if (i % 3 === 0) ball(x * 1.06, y + r * 0.7, z, r * 0.42, ['#f6f2dc', '#f4b8cc', '#f6d85a'][i % 9 / 3 | 0], { n: 3 }); } }
        const nh = [0.6, 0.85, 1][g], nk = [[0, top - 0.05 * k, L / 2 - 0.04 * k], [0, top + 0.13 * k * nh, L / 2 + 0.04 * k], [0, top + 0.27 * k * nh, L / 2 + 0.06 * k]]; tube(nk, [0.09 * k, 0.065 * k, 0.058 * k], coat, { segs: 10, cap0: 'none', cap1: 'round' }); tube(nk.map(q => [q[0], q[1] - 0.01 * k, q[2] + 0.035 * k]), [0.06 * k, 0.045 * k, 0.04 * k], bel, { segs: 8, cap0: 'round', cap1: 'round' });
        const hk = [1.25, 1.15, 1.3][g], hy = top + 0.27 * k * nh + 0.07 * k, hz = L / 2 + 0.09 * k; B(1, 'head', [0, hy - 0.04 * hk, hz - 0.05 * hk]);
        blob(-0.085 * hk, hy - 0.075 * hk, hz - 0.09 * hk, 0.085 * hk, hy + 0.085 * hk, hz + 0.1 * hk, 1, coat, { under: bel, n: 5 }); blob(-0.05 * hk, hy - 0.07 * hk, hz + 0.04 * hk, 0.05 * hk, hy + 0.0, hz + 0.16 * hk, 1, bel, { n: 4 }); ball(0, hy - 0.012 * hk, hz + 0.158 * hk, 0.014 * hk, '#c98a7a', { n: 3 }); smile(hy - 0.05 * hk, hz + 0.15 * hk, 0.024 * hk);
        look(0.05 * hk, hy + 0.015 * hk, hz + 0.062 * hk, 0.03 * hk, { col: eyeC });
        /* the ears: what they are made of is the whole story of which way it went */
        for (const sd of [-1, 1]) { const ex = sd * 0.07 * hk, ey = hy + 0.06 * hk, ez = hz - 0.03 * hk, EL = [0.32, 0.4, 0.62][g] * (V === 'b' && g === 2 ? 0.55 : 1);
          bones[sd < 0 ? 7 : 8] = { kind: 'ear', piv: P3([ex, ey, ez]), side: sd, phase: sd < 0 ? 0 : 1.6 }; bone = sd < 0 ? 7 : 8;
          if (V === 'w' || (V === 'f' && g === 1)) { blob(ex + sd * 0.01, ey - EL, ez - 0.05 * hk, ex + sd * 0.13 * hk, ey + 0.02, ez + 0.05 * hk, 1, coat, { n: 4 }); blob(ex + sd * 0.03, ey - EL * 0.95, ez - 0.02 * hk, ex + sd * 0.12 * hk, ey - 0.03, ez + 0.055 * hk, 1, V === 'w' ? '#f0c0b0' : '#f1b890', { n: 3 }); if (V === 'w') ball(ex + sd * 0.07 * hk, ey - EL, ez, 0.035 * hk, '#cfe6ff', { emis: true, n: 3 }); else for (let i = 0; i < 3; i++) curl([ex + sd * (0.04 + i * 0.03) * hk, ey - EL + 0.02, ez], [sd * 0.4, 1, -0.3], 0.1 * hk, 0.03 * hk, i % 2 ? fy : fo, [0, 0.3, -0.4], { emis: true, segs: 5 }); }
          else if (V === 'f') for (let i = 0; i < 4; i++) { curl([ex, ey, ez], [sd * (0.5 + i * 0.15), -0.5 - i * 0.2, -1], EL * (1 - i * 0.12), 0.05 * hk, i % 2 ? fy : fo, [sd * 0.3, 0.5, 0.2], { emis: true, segs: 7 }); }
          else if (V === 't') { for (let i = 0; i < (g === 2 ? 5 : 4); i++) curl([ex, ey, ez], g === 2 ? [sd * (0.3 + i * 0.1), -1, -0.5 - i * 0.2] : [sd * 1, 0.3 - i * 0.4, -0.25], EL * (1 - i * 0.08), 0.045 * hk, i % 2 ? '#e6f2fa' : '#bcd8ee', g === 2 ? [0, 0.2, -0.5] : [0, -0.5, -0.2], { emis: true, segs: 6 }); }
          else { const lf = '#6f9a3c'; curl([ex, ey, ez], [sd * 1, -0.5, -0.1], EL, 0.075 * hk, lf, [0, -0.7, 0], { segs: 7 }); tube([[ex, ey, ez + 0.012], [ex + sd * EL * 0.7, ey - EL * 0.55, ez + 0.012]], [0.008, 0.004], '#b6d05a', { segs: 3 }); } }
        bone = 1;
        if (V === 'b' && g === 2) for (const sd of [-1, 1]) { const br = '#7a5a3a', a0 = [sd * 0.05 * hk, hy + 0.07 * hk, hz - 0.03 * hk], a1 = [sd * 0.14 * hk, hy + 0.3 * hk, hz - 0.08 * hk], a2 = [sd * 0.3 * hk, hy + 0.5 * hk, hz - 0.06 * hk]; tube([a0, a1, a2], [0.024 * hk, 0.02 * hk, 0.012 * hk], br, { segs: 6, cap1: 'round' }); for (const [f0, d] of [[0.35, [sd * 0.2, 1, 0.5]], [0.6, [-sd * 0.3, 1, 0]], [0.85, [sd * 0.5, 0.8, -0.3]]]) { const b0 = [a0[0] + (a2[0] - a0[0]) * f0, a0[1] + (a2[1] - a0[1]) * f0, a0[2] + (a2[2] - a0[2]) * f0]; curl(b0, d, 0.16 * hk, 0.014 * hk, br, [0, 0.3, 0], { segs: 5 }); const l = Math.hypot(d[0], d[1], d[2]); ball(b0[0] + d[0] / l * 0.16 * hk, b0[1] + d[1] / l * 0.2 * hk, b0[2] + d[2] / l * 0.16 * hk, 0.022 * hk, f0 > 0.5 ? '#f4b8cc' : '#f6f2dc', { n: 3 }); } }
        if (V === 't' && g === 2) for (let i = 0; i < 7; i++) curl([0, top + 0.26 * k - i * 0.035 * k, L / 2 + 0.02 * k - i * 0.02 * k], [(i % 2 ? 1 : -1) * 0.5, -1, -0.5], 0.3 * k, 0.03 * k, i % 2 ? '#e6f2fa' : '#bcd8ee', [0, -0.3, -0.3], { emis: true, segs: 5 }); // a mane that falls like water
        bone = 0;
        /* the tail, and the clock on the end of it */
        B(6, 'tail', [0, top - 0.04 * k, -L / 2], { amp: 0.6 }); const tp = [[0, top - 0.04 * k, -L / 2], [0, top - 0.1 * k, -L / 2 - 0.16 * k], [0, top + 0.08 * k, -L / 2 - 0.28 * k], [0, top + 0.36 * k, -L / 2 - 0.24 * k], [0, top + 0.56 * k, -L / 2 - 0.14 * k]]; tube(tp, [0.03 * k, 0.022 * k, 0.016 * k, 0.012 * k, 0.01 * k], V === 'b' ? '#7fa04a' : coat, { segs: 7, cap0: 'round', cap1: 'round' });
        const C = tp[4], R = [0.11, 0.12, 0.17][g] * (g ? k * 0.8 : 1);
        if (V === 'w' || (V === 'b' && g === 2)) { LIFE(9, C, { f: 0.4, amp: 0.06, on: 6 }); ball(C[0], C[1], C[2], R * 0.22, '#d9b25e', { n: 3 }); for (let i = 0; i < 46; i++) { const y = 1 - (i + 0.5) / 46 * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * rr, y, Math.sin(a) * rr]; tube([C, [C[0] + d[0] * R, C[1] + d[1] * R, C[2] + d[2] * R]], [0.004, 0.003], '#fffaf0', { emis: true, segs: 3 }); ball(C[0] + d[0] * R, C[1] + d[1] * R, C[2] + d[2] * R, R * 0.13, '#fffaf0', { emis: true, n: 2 }); }
          bone = 0; for (const [bi, ph, a] of [[13, 0, 1], [2 + 100, 0, 0]].filter(q => q[0] < 14)) { LIFE(bi, C, { mode: 'puff', f: 0.14, ph, rise: 0.4, dz: -0.5, wob: 0.08, s0: 1, s1: 0.8, on: 0 }); ball(C[0], C[1] + R, C[2], R * 0.14, '#fffaf0', { emis: true, n: 2 }); } }
        else if (V === 'f') { LIFE(9, C, { mode: 'flame', f: 1.4, amp: 0.2, on: 6 }); ball(C[0], C[1], C[2], R * (g === 2 ? 0.7 : 0.35), fy, { emis: true, n: 3 }); for (let i = 0; i < (g === 2 ? 16 : 12); i++) { const y = 1 - (i + 0.5) / 16 * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = [Math.cos(a) * rr, y * 0.8 + 0.4, Math.sin(a) * rr]; if (g === 2) curl(C, d, R * 1.5, R * 0.3, i % 2 ? fo : '#f0552a', [0, 0.6, -0.3], { emis: true, segs: 6 }); else ball(C[0] + d[0] * R, C[1] + d[1] * R, C[2] + d[2] * R, R * 0.16, i % 2 ? fy : fo, { emis: true, n: 2 }); } bone = 0; }
        else if (V === 't') { if (g === 1) { LIFE(9, C, { mode: 'pulse', f: 0.6, amp: 0.06, on: 6 }); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 26 * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996; ball(C[0] + Math.cos(a) * rr * R, C[1] + y * R, C[2] + Math.sin(a) * rr * R, R * 0.2, i % 2 ? '#cfe6ff' : '#9fc8f0', { emis: true, n: 3 }); } }
          else { LIFE(9, C, { f: 0.5, amp: 0.08, on: 6 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, o = 0.4 + (i % 3) * 0.25; curl(C, [Math.cos(a) * o, 1, Math.sin(a) * o], R * (1.9 - (i % 3) * 0.3), R * 0.2, i % 2 ? '#e6f2fa' : '#9fc8f0', [Math.cos(a) * 0.9, -1.1, Math.sin(a) * 0.9], { emis: true, segs: 7 }); } }
          bone = 0; for (const [bi, ph] of [[13, 0], [g === 2 ? 2 + 100 : 99, 0.5]].filter(q => q[0] < 14)) { LIFE(bi, C, { mode: 'puff', f: 0.6, ph, rise: -0.5 * k, s0: 1, s1: 1, on: 0 }); for (const dx of [-0.05, 0.04]) blob(C[0] + dx - 0.01, C[1] - 0.04, C[2] - 0.01, C[0] + dx + 0.01, C[1] + 0.02, C[2] + 0.01, 1, '#bfe0ff', { emis: true, n: 3 }); } }
        else { LIFE(9, C, { f: 0.4, amp: 0.08, on: 6 }); blob(C[0] - R * 0.5, C[1] - R * 0.3, C[2] - R * 0.5, C[0] + R * 0.5, C[1] + R * 1.1, C[2] + R * 0.5, 1, '#f2c832', { n: 4 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; curl([C[0] + Math.cos(a) * R * 0.3, C[1] - R * 0.3, C[2] + Math.sin(a) * R * 0.3], [Math.cos(a), 0.9, Math.sin(a)], R * 0.9, R * 0.22, '#6f9a3c', [0, 0.6, 0], { segs: 5 }); } bone = 0; }
        bone = 0;
      } else if (P === 'k_drizzlet') { /* Drizzlet > Mistrel > Nimbulon. A puffball with frilled gills that drinks fog; whole flocks dance to call a shower.
           Young: a round soft thing, gills curling out each side. Grown: a long-necked glider with wings of mist that drip. Full: a walking thunderhead, rain falling from it, lightning in its heart */
        kind = 'floater'; flyer = true; const bl = '#8f9fd6', bl2 = '#a9b6e4', wh = '#f4eee6', mist = '#dfe4f6', gl = '#fff8e8', drop = '#bfe0ff', dk2 = '#6a78b8', bolt = '#ffd27a';
        const frond = (b, d, len, r, c, bend) => { curl(b, d, len, r, c || mist, bend || [0, 0.6, -0.3], { emis: true, segs: 6 }); };
        const rain = (bi, x, y, z, n, spread, fall, f) => { for (let k = 0; k < 3; k++) { LIFE(bi[k], [x, y, z], { mode: 'puff', f: f || 0.7, ph: k / 3, rise: -fall, s0: 1, s1: 1 }); for (let i = 0; i < n; i++) { const a = (i + k * 0.37) * 2.39996, rr = spread * Math.sqrt((i + 0.5) / n), dx = Math.cos(a) * rr, dz = Math.sin(a) * rr * 0.7; blob(x + dx - 0.012, y - 0.05, z + dz - 0.012, x + dx + 0.012, y + 0.03, z + dz + 0.012, 1, drop, { emis: true, n: 3 }); } } bone = 0; };
        if (t === 0) { hover = 0.45; const R = 0.24, cy = 0.26;
          blob(-R, cy - R * 0.9, -R, R, cy + R * 0.9, R, 1, bl, { under: wh, n: 5 }); for (const [x, y, z, r] of [[0, 0.2, 0.05, 0.07], [-0.1, 0.16, -0.05, 0.05], [0.1, 0.17, 0, 0.05], [0, 0.14, -0.12, 0.06]]) blob(x - r, cy + y - 0.02, z - r, x + r, cy + y + 0.035, z + r, 1, wh, { n: 3 }); // cloud dapples on its back
          for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; blob(Math.sin(a) * R * 0.6 - 0.05, cy - R * 0.75 - Math.cos(a) * 0.05, R * 0.5 * Math.cos(a) - 0.05, Math.sin(a) * R * 0.6 + 0.05, cy - R * 0.5, R * 0.5 * Math.cos(a) + 0.06, 1, wh, { n: 3 }); } // a soft feathered belly
          B(1, 'head', [0, cy, R * 0.4]); look(R * 0.38, cy + 0.02, R * 0.9, 0.04, { col: '#5a5a8a' }); ball(0, cy - 0.03, R * 1.0, 0.008, dk2, { n: 2 }); bone = 0;
          for (const sd of [-1, 1]) { LIFE(sd < 0 ? 6 : 7, [sd * R * 0.8, cy, 0], { f: 0.6, amp: 0.12, ph: sd < 0 ? 0 : 0.5 }); for (let i = 0; i < 5; i++) { const up = (i - 2) * 0.45; frond([sd * R * 0.8, cy + up * 0.12, -0.02], [sd, up, -0.25], 0.26 - Math.abs(i - 2) * 0.03, 0.05, i % 2 ? mist : bl2, [0, 0.9, -0.2]); } } bone = 0;
          rain([8, 9, 13], 0, cy - R * 0.9, 0, 3, 0.1, 0.3, 0.8);
        } else if (t === 1) { hover = 0.7; const cy = 0.6;
          const sp = [[0, cy - 0.5, -0.5], [0.1, cy - 0.3, -0.3], [0, cy - 0.1, -0.1], [0, cy, 0.05], [0, cy + 0.2, 0.12], [0, cy + 0.38, 0.1], [0, cy + 0.5, 0.16]]; tube(sp, [0.03, 0.06, 0.1, 0.13, 0.09, 0.065, 0.06], bl, { segs: 10, cap0: 'round', cap1: 'round' }); tube(sp.slice(2).map(p => [p[0], p[1] - 0.01, p[2] + 0.05]), [0.07, 0.09, 0.06, 0.045, 0.04], wh, { segs: 8, cap0: 'round', cap1: 'round' });
          B(6, 'tail', sp[2], { amp: 0.7 }); for (let i = 0; i < 6; i++) frond([0, cy - 0.12 - i * 0.07, -0.12 - i * 0.07], [(i % 2 ? 1 : -1) * 0.6, -0.5, -1], 0.3, 0.06, i % 2 ? mist : bl2, [(i % 2 ? -1 : 1) * 0.8, 0.2, 0]); bone = 0;
          const hy = cy + 0.56, hz = 0.2; B(1, 'head', [0, hy - 0.04, hz - 0.06]); blob(-0.1, hy - 0.08, hz - 0.1, 0.1, hy + 0.1, hz + 0.13, 1, bl2, { under: wh, n: 5 }); blob(-0.065, hy - 0.08, hz + 0.05, 0.065, hy + 0.0, hz + 0.17, 1, wh, { n: 4 }); smile(hy - 0.05, hz + 0.165, 0.03); look(0.06, hy + 0.02, hz + 0.085, 0.03, { col: '#5a5a8a' });
          for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) frond([sd * 0.07, hy + 0.06, hz - 0.05], [sd * (0.5 + i * 0.3), 1 - i * 0.25, -0.6], 0.24, 0.035, i % 2 ? mist : bl2, [sd * 0.6, -0.5, 0]); bone = 0;
          for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'wing', [sd * 0.1, cy + 0.08, 0], { side: sd, fold: 0.15 }); for (let i = 0; i < 6; i++) { const a = i / 5; frond([sd * 0.1, cy + 0.1 - a * 0.1, -a * 0.12], [sd, 0.55 - a * 0.9, -0.2 - a * 0.5], 0.55 - a * 0.12, 0.085, i % 2 ? mist : wh, [0, -0.9, -0.2]); } } bone = 0;
          rain([7, 8, 9], 0, cy - 0.1, -0.02, 6, 0.3, 0.6, 0.7);
        } else { hover = 0.55; const H = 1.7;
          /* a tower of cloud: lobes heaped up, a dark heart, the face small at the top under a crown of curling vapour */
          for (let i = 0; i < 26; i++) { const u = i / 25, a = i * 2.39996, y = 0.45 + u * (H - 0.75), rr = 0.42 * (1 - Math.abs(u - 0.35) * 0.9), r = 0.2 + 0.1 * U.hash3(i, 1, 2, 61); ball(Math.cos(a) * rr, y, Math.sin(a) * rr, r, i % 5 === 0 ? bl : i % 2 ? '#c9d2ee' : '#e3e7f6', { n: 4 }); }
          for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; ball(Math.cos(a) * 0.5, 0.4 + (i % 2) * 0.08, Math.sin(a) * 0.5, 0.17, wh, { n: 3 }); }
          LIFE(6, [0, 0.95, 0.3], { mode: 'pulse', f: 2.3, amp: 0.3 }); for (const sx of [-0.14, 0.12]) tube([[sx, 1.2, 0.56], [sx + 0.1, 1.02, 0.62], [sx - 0.04, 0.96, 0.63], [sx + 0.08, 0.74, 0.6]], [0.03, 0.036, 0.03, 0.01], bolt, { emis: true, segs: 4 }); bone = 0; // lightning in its heart
          { const pts = (r) => { const o = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.6 + 0.2; o.push([0.38 + Math.cos(a) * r * 0.5, 0.75 + Math.sin(a) * r, 0.3 - Math.cos(a) * 0.1]); } return o; }; [['#ff7a7a', 0.36], ['#ffd27a', 0.32], ['#9be07a', 0.28], ['#7ab8ff', 0.24]].forEach(([c, r]) => tube(pts(r), pts(r).map(() => 0.02), c, { emis: true, segs: 4 })); } // a scrap of rainbow at its side
          const hy = H - 0.12, hz = 0.22; B(1, 'head', [0, hy - 0.05, hz - 0.1]); blob(-0.11, hy - 0.1, hz - 0.1, 0.11, hy + 0.1, hz + 0.12, 1, wh, { n: 5 }); look(0.06, hy + 0.01, hz + 0.085, 0.028, { col: '#5a5a8a' }); ball(0, hy - 0.045, hz + 0.12, 0.007, dk2, { n: 2 });
          for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; frond([Math.cos(a) * 0.1, hy + 0.06, hz - 0.08 + Math.sin(a) * 0.1], [Math.cos(a), 0.9, Math.sin(a) - 0.2], 0.36, 0.05, i % 2 ? mist : bl2, [Math.cos(a) * 0.6, -0.9, 0]); } bone = 0;
          for (const sd of [-1, 1]) { LIFE(sd < 0 ? 2 : 3, [sd * 0.3, H - 0.4, 0], { f: 0.35, amp: 0.06, ph: sd < 0 ? 0 : 0.4 }); for (let i = 0; i < 9; i++) { const a = i / 8; frond([sd * 0.25, H - 0.35 - a * 0.5, -a * 0.1], [sd, 0.5 - a * 0.7, -0.3], 0.65 - a * 0.15, 0.1, i % 2 ? mist : wh, [0, -1.0, 0]); } } bone = 0; // great sleeves of vapour
          rain([7, 8, 9], 0, 0.4, 0, 16, 0.55, 0.8, 1.1); bone = 0; // and the bright puddle it stands over
        }
      } else if (P === 'k_grubble') { /* Grubble > Tunnelor > Quarrywyrm. A long digger whose tunnels other Kin move into. Young: a round armoured grub with two scoops for hands.
           Grown: banded plates down a long back, and a snout that is a drill and turns. Full: the whole front of it a spiral bore, crystals it has dug into grown through its plates */
        kind = 'quadruped'; const sh = '#d9944e', sh2 = '#c9763a', blot = '#b85c2c', pl = '#b9a184', plD = '#8f7a62', claw = '#e2b47a', clawD = '#b98a52', mossC = '#a89a3a', cry = '#e8b4d8', cryL = '#fbe4f4';
        const scoop = (sd, x, y, z, k, bi, ph) => { B(bi, 'leg', [x, y + 0.08 * k, z - 0.1 * k], { phase: ph, len: 0.2 * k, amp: 0.5 }); tube([[x * 0.8, y + 0.1 * k, z - 0.14 * k], [x, y + 0.04 * k, z]], [0.09 * k, 0.1 * k], sh, { segs: 8, cap0: 'round', cap1: 'round' }); blob(x - 0.13 * k, y - 0.07 * k, z - 0.02 * k, x + 0.13 * k, y + 0.1 * k, z + 0.22 * k, 1, claw, { n: 4 }); for (let i = 0; i < 4; i++) cone([x + (i - 1.5) * 0.065 * k, y - 0.02 * k, z + 0.18 * k], [(i - 1.5) * 0.12, -0.35, 1], 0.14 * k, 0.04 * k, clawD, { segs: 5 }); bone = 0; };
        const stub = (x, y, z, k, bi, ph) => { B(bi, 'leg', [x, y, z], { phase: ph, len: y, amp: 0.45 }); tube([[x * 0.8, y, z], [x, 0.05, z]], [0.075 * k, 0.055 * k], sh2, { segs: 7, cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0.5]) cone([x + a * 0.04 * k, 0.04, z + 0.03], [a * 0.3, -0.5, 1], 0.07 * k, 0.022 * k, clawD, { segs: 4 }); bone = 0; };
        const blots = (n, fn, r) => { for (let i = 0; i < n; i++) { const q = U.hash3(i, 1, t, 31), q2 = U.hash3(i, 2, t, 32), p = fn(q, q2); if (!p) continue; const rr = r * (0.6 + U.hash3(i, 3, t, 33) * 0.8); blob(p[0] - rr, p[1] - rr * 0.5, p[2] - rr, p[0] + rr, p[1] + rr * 0.5, p[2] + rr, 1, blot, { n: 3 }); } };
        if (t === 0) { const R = 0.3, cy = 0.27; blob(-R, 0.07, -R * 1.05, R, cy + R * 0.95, R * 0.95, 1, sh, { under: '#f0cf98', n: 5 }); blots(16, (q, q2) => { const a = q * 6.283, e = 0.25 + q2 * 1.1; if (Math.sin(a) > 0.3 && e < 0.8) return null; return [Math.cos(a) * Math.cos(e) * R * 0.97, cy + Math.sin(e) * R * 0.93, Math.sin(a) * Math.cos(e) * R * 0.97 - 0.02]; }, 0.055);
          tube([[-R * 0.98, cy + 0.05, 0.1], [0, cy + R * 0.96, 0.1], [R * 0.98, cy + 0.05, 0.1]].map((p, i, A) => p), [0.016, 0.02, 0.016], sh2, { segs: 5 }); // the seam where the head plate meets the back
          scoop(-1, -0.2, 0.09, 0.26, 0.9, 2, 0); scoop(1, 0.2, 0.09, 0.26, 0.9, 3, Math.PI); stub(-0.22, 0.12, -0.14, 0.9, 4, Math.PI); stub(0.22, 0.12, -0.14, 0.9, 5, 0);
          B(1, 'head', [0, cy, 0.2]); blob(-0.2, cy - 0.16, 0.12, 0.2, cy + 0.17, 0.36, 1, sh, { under: '#f0cf98', n: 5 }); for (const [fx, fy] of [[-0.1, 0.12], [0.08, 0.14], [0, 0.09], [-0.15, 0.02], [0.15, 0.03]]) blob(fx - 0.03, cy + fy - 0.02, 0.33 - Math.abs(fx) * 0.25, fx + 0.03, cy + fy + 0.02, 0.36 - Math.abs(fx) * 0.25, 1, blot, { n: 3 });
          blob(-0.05, cy - 0.12, 0.33, 0.05, cy - 0.05, 0.39, 1, sh2, { n: 3 }); look(0.105, cy - 0.01, 0.31, 0.036, { col: '#5a2e1a' }); bone = 0;
        } else if (t === 1) { const L = 0.95, w = 0.24, y0 = 0.1, h = 0.4;
          for (let i = 0; i < 5; i++) { const z = -L / 2 + (i + 0.5) * L / 5, k = 0.8 + 0.2 * Math.sin((i + 0.6) / 5 * Math.PI); blob(-w * k, y0, z - L / 5 * 0.62, w * k, y0 + h * k, z + L / 5 * 0.62, 1, i % 2 ? sh : sh2, { under: '#f0cf98', n: 4 }); // a segment, and the stone band it wears
            const pts = []; for (let j = 0; j <= 8; j++) { const a = j / 8 * Math.PI; pts.push([Math.cos(a) * w * k * 1.03, y0 + h * k * 0.42 + Math.sin(a) * h * k * 0.63, z + L / 5 * 0.2]); } tube(pts, pts.map(() => 0.045), i % 2 ? pl : hexMix(pl, plD, 0.5), { segs: 6, cap0: 'round', cap1: 'round' }); if (i % 2 === 0) for (const dx of [-0.05, 0.04, 0]) ball(dx, y0 + h * k * 1.06, z + L / 5 * 0.2 + dx, 0.03, mossC, { n: 3 }); }
          blots(14, (q, q2) => [(q2 < 0.5 ? -1 : 1) * w * 0.9, y0 + 0.08 + ((q2 * 2) % 1) * 0.16, -L * 0.42 + q * L * 0.8], 0.035);
          scoop(-1, -0.24, 0.09, L / 2 + 0.04, 1.05, 2, 0); scoop(1, 0.24, 0.09, L / 2 + 0.04, 1.05, 3, Math.PI); stub(-0.25, 0.14, 0.02, 1, 7, Math.PI); stub(0.25, 0.14, 0.02, 1, 8, 0); stub(-0.23, 0.14, -L * 0.34, 1, 4, 0); stub(0.23, 0.14, -L * 0.34, 1, 5, Math.PI);
          const hy = y0 + 0.2, hz = L / 2 + 0.02; B(1, 'head', [0, hy, hz - 0.06]); blob(-0.19, hy - 0.16, hz - 0.1, 0.19, hy + 0.17, hz + 0.16, 1, sh, { under: '#f0cf98', n: 5 }); look(0.125, hy + 0.03, hz + 0.09, 0.034, { col: '#5a2e1a' });
          LIFE(9, [0, hy - 0.03, hz + 0.14], { mode: 'drill', f: 0.9, on: 1 }); for (let i = 0; i < 6; i++) { const z = hz + 0.12 + i * 0.065, r = 0.105 - i * 0.016; tube([[0, hy - 0.03, z], [0, hy - 0.03, z + 0.075]], [r, r * 0.8], i % 2 ? claw : clawD, { segs: 7, cap0: 'flat', cap1: 'flat' }); cone([r * 0.9, hy - 0.03, z + 0.02], [1, 0.3, 0.4], 0.035, 0.014, clawD, { segs: 4 }); cone([-r * 0.9, hy - 0.03, z + 0.05], [-1, -0.3, 0.4], 0.035, 0.014, clawD, { segs: 4 }); } cone([0, hy - 0.03, hz + 0.5], [0, 0, 1], 0.09, 0.02, claw, { segs: 6 }); bone = 0;
        } else { const L = 1.25, w = 0.42, y0 = 0.12, h = 0.78;
          for (let i = 0; i < 7; i++) { const z = -L / 2 + (i + 0.5) * L / 7, k = 0.62 + 0.38 * Math.sin((i + 1.6) / 8.2 * Math.PI); blob(-w * k, y0, z - L / 7 * 0.7, w * k, y0 + h * k, z + L / 7 * 0.7, 1, i % 2 ? sh2 : blot, { n: 4 });
            const n = 9; for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5) / (n - 1) * Math.PI * 1.1 - 0.16, x = Math.cos(a) * w * k * 1.02, y = y0 + h * k * 0.45 + Math.sin(a) * h * k * 0.6; blob(x - 0.1, y - 0.075, z - 0.09, x + 0.1, y + 0.075, z + 0.13, 1, (i + j) % 2 ? pl : plD, { n: 3 }); cone([x * 1.03, y, z + 0.1], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1], 0.1, 0.035, pl, { segs: 4 }); }
            if (i % 2 === 1 && i < 6) { LIFE(13, [0, y0 + h, 0], { mode: 'pulse', f: 0.35, amp: 0.05 }); for (const [dx, hh] of [[-0.12, 0.13], [0.0, 0.2], [0.11, 0.12], [0.2, 0.08]]) { cone([dx, y0 + h * k * 0.98, z], [dx * 0.6, 1, 0.1], hh, 0.04, cry, { emis: true, segs: 5 }); cone([dx, y0 + h * k * 0.98, z], [dx * 0.6, 1, 0.1], hh * 0.6, 0.025, cryL, { emis: true, segs: 5 }); } bone = 0; ball(-0.2, y0 + h * k * 0.95, z + 0.05, 0.035, mossC, { n: 3 }); } }
          scoop(-1, -0.42, 0.12, L / 2 - 0.02, 1.55, 2, 0); scoop(1, 0.42, 0.12, L / 2 - 0.02, 1.55, 3, Math.PI); stub(-0.4, 0.2, -L * 0.2, 1.7, 4, Math.PI); stub(0.4, 0.2, -L * 0.2, 1.7, 5, 0);
          /* the bore: rings of plate teeth winding in to the middle, and it turns */
          const by = y0 + h * 0.44, bz = L / 2 + 0.02; B(1, 'head', [0, by, bz - 0.2]); blob(-0.3, by + 0.2, bz - 0.22, 0.3, by + 0.5, bz + 0.06, 1, sh, { n: 4 }); look(0.16, by + 0.4, bz + 0.03, 0.04, { col: '#5a2e1a' }); bone = 0;
          LIFE(9, [0, by, bz], { mode: 'drill', f: 0.22 }); blob(-0.36, by - 0.36, bz - 0.1, 0.36, by + 0.36, bz + 0.08, 1, blot, { n: 4 }); for (let r = 0; r < 4; r++) { const rr = 0.34 - r * 0.085, n = 11 - r * 2; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + r * 0.5; cone([Math.cos(a) * rr, by + Math.sin(a) * rr, bz + 0.03 + r * 0.035], [Math.cos(a + 1.1) * 0.7, Math.sin(a + 1.1) * 0.7, 0.75], 0.17 - r * 0.02, 0.06 - r * 0.008, (j + r) % 2 ? pl : claw, { segs: 5 }); } } ball(0, by, bz + 0.12, 0.05, '#4a2c1c', { n: 3 }); bone = 0;
        }
      } else if (P === 'k_fluffseed') { /* Fluffseed > Thistledrift > Burrlord. It drifts on the wind like thistledown until the day it puts down roots and bristles.
           Young and grown: a small spotted body hung under a crown of leaves and a cloud of seed-fluff, seeds lifting off it. Full: rooted, a fortress of burrs under one great thistle */
        const bd = '#ecd9b0', spt = '#b98aa0', lg = '#8a9a58', lm = '#a8687a', lgo = '#d9b25e', fluff = '#fff7ea', seedC = '#b8884a', burr = '#8a4a7a', burrL = '#c88ab8';
        const cy = [0.2, 0.22, 0.3][t], R = [0.19, 0.21, 0.27][t]; if (t < 2) { kind = 'floater'; flyer = true; hover = t ? 0.55 : 0.45; } else kind = 'quadruped';
        if (t < 2) { for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) blob(sx * R * 0.5 - 0.055, cy - R * 1.15, sz * R * 0.45 - 0.055, sx * R * 0.5 + 0.055, cy - R * 0.4, sz * R * 0.45 + 0.065, 1, bd, { n: 4 }); } // little legs, tucked up
        else { leg4(0.2, 0.17, 0.16, -0.16, 0.075, bd, hexMix(bd, '#ffffff', 0.3), { toe: 1.5 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tube([[Math.cos(a) * 0.2, 0.02, Math.sin(a) * 0.2], [Math.cos(a) * 0.42, 0.012, Math.sin(a) * 0.42], [Math.cos(a + 0.3) * 0.6, 0.008, Math.sin(a + 0.3) * 0.6]], [0.014, 0.009, 0.004], '#a8824a', { segs: 4 }); } } // and the roots it has put down
        blob(-R, cy - R * 0.85, -R * 1.05, R, cy + R * 0.8, R * 1.1, 1, bd, { under: hexMix(bd, '#ffffff', 0.4), n: 5 });
        for (let i = 0; i < 14; i++) { const a = U.hash3(i, 1, 9, 41) * 6.283, e = (U.hash3(i, 2, 9, 42) - 0.6) * 1.2; if (Math.sin(a) > 0.5 && e > -0.3) continue; const x = Math.cos(a) * Math.cos(e) * R * 0.98, y = cy + Math.sin(e) * R * 0.8, z = Math.sin(a) * Math.cos(e) * R * 1.04, rr = 0.022 + U.hash3(i, 3, 9, 43) * 0.02; blob(x - rr, y - rr, z - rr, x + rr, y + rr, z + rr, 1, spt, { n: 3 }); }
        B(1, 'head', [0, cy, R * 0.5]); look(R * 0.42, cy + R * 0.12, R * 0.98, R * 0.17, { col: '#6a3a5a' }); tube([[-0.02, cy - R * 0.18, R * 1.08], [0, cy - R * 0.14, R * 1.1], [0.02, cy - R * 0.18, R * 1.08]], [0.006, 0.007, 0.006], '#8a5a4a', { segs: 3 }); bone = 0; // a small grave mouth
        const top = cy + R * 0.72;
        if (t < 2) { /* the crown, and the fluff over it: fine filaments that sway, and seeds that let go, lift and are gone */
          LIFE(6, [0, top, 0], { f: 0.3, amp: 0.05 }); const nL = 12 + t * 4; for (let i = 0; i < nL; i++) { const a = i / nL * 6.283, up = i % 2 ? 0.9 : 0.3, len = R * (i % 2 ? 1.5 : 2.0), c = i % 3 === 0 ? lm : i % 3 === 1 ? lg : hexMix(lg, lgo, 0.4), d = [Math.cos(a), up, Math.sin(a)]; curl([Math.cos(a) * R * 0.3, top - 0.04, Math.sin(a) * R * 0.3], d, len, R * 0.32, c, [0, i % 2 ? -0.2 : -0.5, 0], { segs: 6 }); }
          const nF = 26 + t * 22, FH = R * (2.0 + t * 0.9); for (let i = 0; i < nF; i++) { const a = i * 2.39996, sp2 = 0.25 + (i / nF) * 0.95, pts = []; for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push([Math.cos(a) * sp2 * R * 1.6 * u * (0.6 + u * 0.6), top + u * FH * (1.05 - sp2 * 0.45), Math.sin(a) * sp2 * R * 1.6 * u * (0.6 + u * 0.6)]); } tube(pts, [0.014, 0.012, 0.011, 0.01, 0.008], fluff, { emis: true, segs: 4 }); const e = pts[4]; ball(e[0], e[1], e[2], 0.045, i % 2 ? fluff : '#fde9cc', { emis: true, n: 3 }); const m2 = pts[2]; if (i % 2) ball(m2[0], m2[1], m2[2], 0.035, '#fde9cc', { emis: true, n: 3 }); }
          bone = 0; for (const [bi, ph, a] of [[7, 0, 0.6], [8, 0.3, 2.6], [9, 0.62, 4.4], [13, 0.85, 5.6]]) { const x = Math.cos(a) * R * 1.1, z = Math.sin(a) * R * 1.1, y = top + FH * 0.85; LIFE(bi, [x, y, z], { mode: 'puff', f: 0.16, ph, rise: 0.55, dx: Math.cos(a) * 0.5, dz: Math.sin(a) * 0.5, wob: 0.08, s0: 1, s1: 0.9 }); blob(x - 0.012, y - 0.03, z - 0.012, x + 0.012, y + 0.02, z + 0.012, 1, seedC, { n: 3 }); for (let j = 0; j < 6; j++) { const b2 = j / 6 * 6.283; tube([[x, y + 0.02, z], [x + Math.cos(b2) * 0.07, y + 0.1, z + Math.sin(b2) * 0.07]], [0.008, 0.006], fluff, { emis: true, segs: 3 }); } } bone = 0; }
        else { /* a coat of burrs and barbed leaves, and the thistle it has been growing toward all its life */
          const H = 0.5; LIFE(6, [0, top, 0], { f: 0.25, amp: 0.025 }); blob(-R * 1.05, top - 0.22, -R * 1.2, R * 1.05, top + H * 0.8, R * 0.85, 1, lg, { n: 4 }); for (let i = 0; i < 34; i++) { const u = (i + 0.5) / 34, a = i * 2.39996, y = top - 0.2 + u * H * 1.25, rr = (R * 1.4) * (1 - u * 0.6), x = Math.cos(a) * rr, z = Math.sin(a) * rr - 0.03; if (Math.sin(a) > 0.4 && u < 0.3) continue; const br = 0.085 - u * 0.02;
            if (i % 3 !== 0) { ball(x, y, z, br, i % 2 ? burr : hexMix(burr, burrL, 0.4), { n: 3 }); for (let j = 0; j < 7; j++) { const b2 = j / 7 * 6.283; cone([x, y, z], [Math.cos(a) + Math.cos(b2) * 0.8, Math.sin(b2) * 0.8 + 0.2, Math.sin(a) + Math.sin(b2 + 1) * 0.8], br * 1.5, br * 0.16, burrL, { segs: 3 }); } }
            else for (let j = 0; j < 5; j++) { const b2 = (j - 2) * 0.5; cone([x * 0.8, y, z * 0.8], [Math.cos(a + b2), 0.25 - Math.abs(j - 2) * 0.2, Math.sin(a + b2)], 0.24, 0.05, j % 2 ? lg : hexMix(lg, lgo, 0.35), { segs: 4 }); } }
          const ty = top + H - 0.02; tube([[0, ty - 0.08, -0.03], [0, ty + 0.06, -0.03]], [0.05, 0.045], lg, { segs: 6 }); blob(-0.11, ty + 0.02, -0.14, 0.11, ty + 0.2, 0.08, 1, lg, { n: 4 }); for (let j = 0; j < 9; j++) { const b2 = j / 9 * 6.283; cone([Math.cos(b2) * 0.09, ty + 0.1, -0.03 + Math.sin(b2) * 0.09], [Math.cos(b2), 0.5, Math.sin(b2)], 0.1, 0.03, lgo, { segs: 4 }); }
          LIFE(7, [0, ty + 0.18, -0.03], { f: 0.5, amp: 0.05, on: 6 }); for (let j = 0; j < 30; j++) { const b2 = j * 2.39996, sp2 = 0.15 + (j / 30) * 0.85; cone([Math.cos(b2) * 0.04, ty + 0.18, -0.03 + Math.sin(b2) * 0.04], [Math.cos(b2) * sp2, 1.1 - sp2 * 0.5, Math.sin(b2) * sp2], 0.22 + (j % 3) * 0.03, 0.02, j % 3 ? burrL : '#b05a9a', { emis: j % 3 === 0, segs: 3 }); }
          bone = 0; for (const [bx, bz] of [[-0.2, 0.05], [0.18, -0.1]]) { tube([[bx * 0.6, ty - 0.1, bz], [bx, ty + 0.05, bz]], [0.02, 0.018], lg, { segs: 4 }); ball(bx, ty + 0.09, bz, 0.055, hexMix(burr, burrL, 0.5), { n: 3 }); for (let j = 0; j < 8; j++) { const b2 = j / 8 * 6.283; cone([bx, ty + 0.11, bz], [Math.cos(b2) * 0.5, 1, Math.sin(b2) * 0.5], 0.08, 0.012, burrL, { segs: 3 }); } } }
      } else if (P === 'k_ribbonfry') { /* Ribbonfry > Streamerel. A long thin air-swimmer of painted membrane that rides the wind like a festival streamer and droops when it stops.
           Young: a ribbon with a tiny face and fan fins. Grown: a kite of a head trailing a whole skirt of streamers, one great band coiling under it */
        kind = 'floater'; flyer = true; const pk = '#ef7f8e', pk2 = '#f6a5ad', red = '#e2574f', gold = '#f3c66a', cream = '#fbe9cf', teal = '#7fc4b4', lil = '#c9a6e0', dot = '#fff3d6';
        /* a ribbon: flat quads along a path, wd the direction its width lies in, colours banded along it, a dot of pattern on every other band */
        const rib = (pts, wv, w0, w1, cols, th) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], k0 = w0 + (w1 - w0) * i / (pts.length - 1), k1 = w0 + (w1 - w0) * (i + 1) / (pts.length - 1), c = cols[i % cols.length];
            plate([[a[0] - wv[0] * k0, a[1] - wv[1] * k0, a[2] - wv[2] * k0], [a[0] + wv[0] * k0, a[1] + wv[1] * k0, a[2] + wv[2] * k0], [b[0] + wv[0] * k1, b[1] + wv[1] * k1, b[2] + wv[2] * k1], [b[0] - wv[0] * k1, b[1] - wv[1] * k1, b[2] - wv[2] * k1]], th || 0.012, hexMix(c, '#ffffff', 0.12), { edge: gold, emis: true });
            if (i % 2 === 0 && k0 > 0.035) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r = k0 * 0.42; blob(m[0] - (wv[0] ? r : 0.016), m[1] - (wv[1] ? r : 0.016), m[2] - r, m[0] + (wv[0] ? r : 0.016), m[1] + (wv[1] ? r : 0.016), m[2] + r, 1, i % 4 ? dot : gold, { n: 3 }); } } };
        const wave = (z0, z1, n, y, amp, ph, x) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n; o.push([x || 0, y + Math.sin(u * 5.2 + ph) * amp * (0.4 + u), z0 + (z1 - z0) * u]); } return o; };
        if (t === 0) { hover = 0.45; const y = 0.3;
          B(1, 'head', [0, y, 0.2]); blob(-0.11, y - 0.09, 0.12, 0.11, y + 0.11, 0.36, 1, pk2, { under: cream, n: 5 }); blob(-0.07, y - 0.09, 0.26, 0.07, y - 0.0, 0.38, 1, cream, { n: 4 }); smile(y - 0.06, 0.375, 0.028);
          for (const [fx, fy] of [[-0.03, 0.08], [0.04, 0.09], [0, 0.06]]) ball(fx, y + fy, 0.3, 0.012, lil, { n: 2 });
          look(0.07, y + 0.01, 0.285, 0.036, { col: '#7a3a6a' });
          for (const sd of [-1, 1]) for (const [ux, uy] of [[1, 0.9], [1.2, 0.45], [1.1, 0.05]]) curl([sd * 0.08, y + 0.05, 0.19], [sd * ux, uy, -0.3], 0.2, 0.035, uy > 0.4 ? '#ffe2a0' : pk2, [0, 0.3, -0.3], { emis: true, segs: 5 }); // fan ears
          bone = 0; blob(-0.075, y - 0.07, -0.02, 0.075, y + 0.07, 0.2, 1, pk, { under: cream, n: 4 });
          for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'wing', [sd * 0.06, y - 0.03, 0.12], { side: sd, fold: 0.3 }); for (const [fz, fl2] of [[0.14, 0.3], [0.08, 0.36], [0.02, 0.28]]) curl([sd * 0.06, y - 0.04, fz], [sd * 0.5, -1, -0.35], fl2, 0.04, fz > 0.1 ? '#ffe2a0' : cream, [sd * 0.3, 0.3, -0.6], { emis: true, segs: 5 }); } bone = 0; // long trailing fins
          /* the ribbon itself, in three lengths that follow one another, so a wave runs down it */
          const all = wave(0.0, -1.3, 12, y, 0.09, 0), cols = [pk, red, pk2, teal, pk, gold];
          LIFE(6, all[0], { f: 0.7, amp: 0.16 }); rib(all.slice(0, 5), [1, 0, 0], 0.1, 0.13, cols); LIFE(7, all[4], { f: 0.7, amp: 0.2, ph: 0.25, on: 6 }); rib(all.slice(4, 9), [1, 0, 0], 0.13, 0.11, cols.slice(2).concat(cols)); LIFE(8, all[8], { f: 0.7, amp: 0.24, ph: 0.5, on: 7 }); rib(all.slice(8), [1, 0, 0], 0.11, 0.03, cols.slice(4).concat(cols)); bone = 0;
        } else { hover = 0.75; const y = 1.05;
          /* the kite: a diamond of painted membrane with the face at its heart, two long feelers streaming off the top */
          B(1, 'head', [0, y, 0.05]);
          plate([[0, y + 0.42, 0], [0.34, y + 0.06, 0.0], [0, y - 0.1, 0.03], [-0.34, y + 0.06, 0.0]], 0.014, '#ef6a5e', { edge: gold, emis: true }); plate([[0, y + 0.3, 0.012], [0.2, y + 0.07, 0.012], [0, y - 0.03, 0.035], [-0.2, y + 0.07, 0.012]], 0.01, pk2, { edge: gold, emis: true });
          for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(Math.cos(a) * 0.05, y + 0.22 + Math.sin(a) * 0.05, 0.03, 0.035, cream, { n: 3 }); } ball(0, y + 0.22, 0.04, 0.025, gold, { n: 3 });
          blob(-0.075, y - 0.02, 0.0, 0.075, y + 0.11, 0.16, 1, cream, { n: 5 }); blob(-0.04, y - 0.02, 0.1, 0.04, y + 0.04, 0.2, 1, cream, { n: 4 }); smile(y + 0.0, 0.195, 0.02); look(0.05, y + 0.06, 0.12, 0.026, { col: '#7a3a6a' });
          for (const sd of [-1, 1]) { const f = []; for (let i = 0; i <= 8; i++) { const u = i / 8; f.push([sd * (0.05 + u * 0.5), y + 0.36 + Math.sin(u * 3.1) * 0.22, -0.02 - u * 0.25]); } tube(f, f.map((_, i) => 0.012 - i * 0.001), pk, { segs: 5, cap1: 'round' }); rib(f.slice(5), [0, 0, 1], 0.03, 0.05, [pk2, lil, gold]); }
          bone = 0; blob(-0.08, y - 0.5, -0.07, 0.08, y + 0.02, 0.07, 1, pk2, { n: 4 }); // the slip of a body the streamers hang from
          /* the skirt: three tiers of streamers, each tier swaying a beat behind the one above */
          for (const [bi, ty, n, len, rad, ph, par] of [[6, y - 0.02, 8, 0.5, 0.2, 0, 0], [7, y - 0.22, 9, 0.62, 0.26, 0.2, 6], [8, y - 0.42, 8, 0.7, 0.2, 0.4, 7]]) { LIFE(bi, [0, ty, 0], { f: 0.5, amp: 0.1, ph, on: par });
            for (let i = 0; i < n; i++) { const a = i / n * 6.283 + bi, c = [pk, gold, lil, red, teal, pk2][(i + bi) % 6], pts = []; for (let k = 0; k <= 9; k++) { const u = k / 9, r = rad * (0.3 + Math.sin(u * 2.4) * 1.25 + Math.sin(u * 7 + i * 1.7) * 0.22), aa = a + Math.sin(u * 5 + i) * 0.35; pts.push([Math.cos(aa) * r, ty - u * len * (0.85 + (i % 3) * 0.12), Math.sin(aa) * r]); } rib(pts, [-Math.sin(a), 0, Math.cos(a)], 0.055, 0.012, [c, hexMix(c, cream, 0.45)], 0.008); } }
          bone = 0;
          /* and one great band coiled under it, turning slowly */
          LIFE(9, [0, y - 0.75, 0], { mode: 'orbit', f: 0.08, amp: 0.03 }); { const pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * 6.283 * 1.8; pts.push([Math.cos(a) * (0.4 - u * 0.1), y - 0.55 - u * 0.5 + Math.sin(a * 2) * 0.03, Math.sin(a) * (0.4 - u * 0.1)]); } rib(pts, [0, 1, 0], 0.07, 0.09, [red, pk, teal, pk2, gold, lil], 0.012); } bone = 0;
        }
      } else if (P === 'k_flicket') { /* Flicket > Twirlit > Pyrouette. It spins to keep its flame lit. Young: a little upright dancer caught mid-twirl, a mane and a tail-tip of fire.
           Grown: down on four legs in charcoal scale with the fire showing through the cracks, and a great fan of flame for a tail. Full: tall and slender, a mane burning blue, rings of fire turning about it */
        const og = '#f08a3a', deep = '#d7602a', cream = '#f7dcb0', fy = '#ffd66e', fo = '#ff8a2a', fr = '#f0552a', char = '#5c423a', char2 = '#73524a', crack = '#ffa030', blue = '#7f9cf5', blueL = '#cdd8ff';
        let tk = 0; const tongue = (b, dir, len, r, c1, c2) => { const sg = (tk++ % 2 ? 1 : -1), bend = [sg * 0.45 * (Math.abs(dir[0]) < 0.5 ? 1 : 0.2), 0.25, sg * 0.3 * (Math.abs(dir[2]) < 0.5 ? 1 : 0.2)]; curl(b, dir, len, r, c2 || fo, bend, { emis: true, segs: 7 }); curl(b, dir, len * 0.62, r * 0.6, c1 || fy, bend, { emis: true, segs: 6 }); }; /* a lick of flame: it bends as it rises, a paler heart inside */
        const embers = (bi, cy2, rad, n, f, rr, c) => { LIFE(bi, [0, cy2, 0], { mode: 'orbit', f, amp: 0.04 }); for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.cos(a) * rad, z = Math.sin(a) * rad, y = cy2 + Math.sin(a * 3) * rad * 0.06; tongue([x, y, z], [-Math.sin(a) * 0.9, 0.5, Math.cos(a) * 0.9], rr * 3.2, rr, i % 2 ? fy : '#fff0b0', c || (i % 3 ? fo : fr)); } bone = 0; };
        if (t === 0) { kind = 'biped'; hover = 0.1; const hip = 0.3;
          leg2(hip, 0.055, 0.034, og, deep, { toe: 1.6 });
          tube([[0, hip - 0.02, 0], [0, 0.42, 0.02], [0, 0.56, 0.03]], [0.085, 0.095, 0.07], og, { segs: 10, cap0: 'round', cap1: 'round' }); blob(-0.06, hip - 0.02, 0.02, 0.06, 0.58, 0.11, 1, cream, { n: 4 }); // a pale front from chin to belly
          for (let i = 0; i < 6; i++) { const y = hip + i * 0.045; for (const sd of [-1, 1]) blob(sd * 0.05, y, -0.1, sd * 0.1, y + 0.05, -0.04, 1, i % 2 ? deep : fr, { n: 3 }); } // scales down its back
          arm2(0.53, 0.07, 0.2, 0.024, og, deep, { out: 0.8, fwd: 0.05 });
          B(6, 'tail', [0, hip, -0.06], { amp: 1 }); const tp = [[0, hip, -0.06], [-0.1, 0.22, -0.2], [-0.3, 0.2, -0.26], [-0.46, 0.32, -0.2], [-0.5, 0.48, -0.12]]; tube(tp, [0.055, 0.045, 0.036, 0.028, 0.022], og, { segs: 8, cap0: 'round', cap1: 'round' });
          LIFE(8, tp[4], { mode: 'flame', f: 1.6, amp: 0.28, on: 6 }); for (const [dx, dz2, l] of [[0, 0, 0.26], [-0.07, 0.03, 0.18], [0.06, -0.03, 0.17], [0.0, 0.07, 0.15]]) tongue([tp[4][0] + dx, tp[4][1] - 0.02, tp[4][2] + dz2], [dx * 2, 1, dz2 * 2], l, 0.06); ball(tp[4][0], tp[4][1], tp[4][2], 0.06, fy, { emis: true, n: 3 }); bone = 0;
          const hy = 0.7, hz = 0.05; B(1, 'head', [0, 0.6, 0.03]); blob(-0.13, hy - 0.11, hz - 0.12, 0.13, hy + 0.12, hz + 0.15, 1, og, { under: cream, n: 5 }); blob(-0.085, hy - 0.11, hz + 0.06, 0.085, hy - 0.0, hz + 0.2, 1, cream, { n: 4 }); // a soft blunt muzzle
          smile(hy - 0.075, hz + 0.195, 0.04); for (const sd of [-1, 1]) ball(sd * 0.025, hy - 0.02, hz + 0.19, 0.008, deep, { n: 2 });
          look(0.075, hy + 0.01, hz + 0.105, 0.036, { col: '#b5501e' });
          LIFE(7, [0, hy + 0.06, hz - 0.04], { mode: 'flame', f: 1.4, amp: 0.2, on: 1 }); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 3.6, bx = Math.sin(a) * 0.1, by = hy + 0.06 + Math.cos(a) * 0.06; tongue([bx, by, hz - 0.05 - (i % 2) * 0.04], [Math.sin(a) * 1.2, Math.cos(a) * 0.8 + 0.5, -0.5 - (i % 3) * 0.2], 0.17 + (i % 3) * 0.04, 0.05, fy, i % 2 ? fo : fr); } bone = 0;
          embers(9, 0.42, 0.34, 5, 0.5, 0.022);
        } else if (t === 1) { kind = 'quadruped'; const legY = 0.27, L = 0.62, w = 0.19, top = 0.62;
          leg4(legY, w * 0.7, L * 0.32, -L * 0.3, 0.058, char, char2, { toe: 1.5 }); for (const [sx, lz] of [[-1, L * 0.32], [1, L * 0.32], [-1, -L * 0.3], [1, -L * 0.3]]) for (const a of [-0.5, 0, 0.5]) cone([sx * w * 0.7 + a * 0.05, 0.03, lz + 0.09], [a * 0.3, -0.2, 1], 0.05, 0.016, fo, { emis: true, segs: 4 });
          blob(-w, legY - 0.06, -L / 2, w, top, L / 2, 1, char, { n: 5 }); blob(-w * 0.6, legY - 0.075, -L * 0.3, w * 0.6, legY + 0.1, L * 0.42, 1, crack, { emis: true, n: 4 }); blob(-w * 0.45, legY + 0.02, L * 0.3, w * 0.45, top - 0.1, L / 2 + 0.03, 1, fy, { emis: true, n: 4 }); // the fire showing under it and up its chest
          for (let i = 0; i < 26; i++) { const q = U.hash3(i, 1, 4, 71), q2 = U.hash3(i, 2, 4, 72), z = -L * 0.45 + q * L * 0.9, a = (q2 - 0.5) * 2.6, x = Math.sin(a) * w * 1.0, y = (legY + top) / 2 + Math.cos(a) * (top - legY) * 0.52; blob(x - 0.065, y - 0.05, z - 0.07, x + 0.065, y + 0.05, z + 0.07, 1, i % 3 ? char2 : char, { n: 3 }); if (i % 2) ball(x * 1.02, y - 0.045, z + 0.05, 0.016, crack, { emis: true, n: 2 }); } // scales, the glow in the seams
          for (let i = 0; i < 5; i++) cone([0, top - 0.02, -L * 0.3 + i * L * 0.15], [0, 1, -0.6], 0.12, 0.035, char, { segs: 5 }); // a ridge of quills
          const hy = top + 0.12, hz = L / 2 + 0.1; tube([[0, top - 0.12, L / 2 - 0.1], [0, hy - 0.05, hz - 0.06]], [0.15, 0.12], char, { cap0: 'none', cap1: 'none' }); B(1, 'head', [0, hy - 0.06, hz - 0.1]);
          blob(-0.14, hy - 0.13, hz - 0.12, 0.14, hy + 0.12, hz + 0.17, 1, char2, { under: og, n: 5 }); blob(-0.09, hy - 0.12, hz + 0.08, 0.09, hy - 0.0, hz + 0.23, 1, og, { n: 4 }); smile(hy - 0.08, hz + 0.225, 0.045);
          for (const sd of [-1, 1]) { curl([sd * 0.07, hy + 0.09, hz - 0.02], [sd * 0.5, 1, -0.2], 0.3, 0.04, fo, [-sd * 0.9, 0.2, 0.5], { emis: true }); cone([sd * 0.13, hy + 0.02, hz - 0.06], [sd * 1, 0.4, -0.6], 0.14, 0.04, char, { segs: 5 }); }
          look(0.08, hy + 0.01, hz + 0.115, 0.034, { col: '#d9622a' }); bone = 0;
          /* the fan: nine great feathers of flame from the rump, breathing as one */
          B(6, 'tail', [0, top - 0.08, -L / 2 + 0.04], { amp: 0.35 }); LIFE(7, [0, top - 0.1, -L / 2], { mode: 'flame', f: 0.8, amp: 0.07, on: 6 });
          for (let i = 0; i < 9; i++) { const a = (i - 4) / 4 * 1.25, len = 0.78 - Math.abs(a) * 0.14, d = [Math.sin(a), Math.cos(a) * 0.95 + 0.1, -0.45 - Math.abs(a) * 0.1], b0 = [Math.sin(a) * 0.05, top - 0.08, -L / 2 + 0.02]; const bd = [Math.sin(a) * 0.5, -0.1, -0.35]; curl(b0, d, len, 0.16, i % 2 ? fo : fr, bd, { emis: true, segs: 8 }); curl(b0, d, len * 0.72, 0.11, fy, bd, { emis: true, segs: 7 }); curl(b0, d, len * 0.42, 0.065, '#fff2b8', bd, { emis: true, segs: 6 }); }
          for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 2.5 * 1.0; cone([Math.sin(a) * 0.04, top - 0.1, -L / 2 - 0.02], [Math.sin(a), Math.cos(a) * 0.8, -0.9], 0.5, 0.11, i % 2 ? fr : fo, { emis: true, segs: 6 }); } bone = 0;
          embers(9, 0.5, 0.62, 9, 0.32, 0.024);
        } else { kind = 'quadruped'; const legY = 0.66, L = 0.72, w = 0.14, top = legY + 0.26;
          for (const [sd, lz, bi, ph] of [[-1, L * 0.36, 2, 0], [1, L * 0.36, 3, Math.PI], [-1, -L * 0.36, 4, Math.PI], [1, -L * 0.36, 5, 0]]) { const x = sd * w * 0.7; B(bi, 'leg', [x, legY, lz], { phase: ph, len: legY, amp: 0.5 }); tube([[x, legY + 0.06, lz], [x, legY * 0.52, lz + (lz > 0 ? 0.03 : -0.06)], [x, 0.06, lz]], [0.06, 0.036, 0.03], char, { segs: 8, cap0: 'round', cap1: 'none' }); blob(x - 0.045, 0, lz - 0.04, x + 0.045, 0.07, lz + 0.08, 1, og, { n: 3 }); tube([[x * 1.04, legY * 0.9, lz], [x * 1.06, 0.12, lz + 0.01]], [0.012, 0.01], crack, { emis: true, segs: 4 }); cone([x, legY * 0.55, lz - 0.03], [0, 0.4, -1], 0.13, 0.03, char2, { segs: 5 }); } bone = 0; legLen = legY;
          blob(-w, legY - 0.04, -L / 2, w, top, L / 2, 1, char, { n: 5 }); blob(-w * 0.55, legY - 0.055, -L * 0.3, w * 0.55, legY + 0.08, L * 0.4, 1, crack, { emis: true, n: 4 });
          for (let i = 0; i < 20; i++) { const q = U.hash3(i, 1, 5, 73), q2 = U.hash3(i, 2, 5, 74), z = -L * 0.45 + q * L * 0.9, sd = i % 2 ? 1 : -1; cone([sd * w * 0.9, legY + 0.04 + q2 * 0.2, z], [sd * 0.5, 0.25, -1], 0.17, 0.045, i % 3 ? char2 : char, { segs: 5 }); if (i % 3 === 0) ball(sd * w * 1.0, legY + 0.06 + q2 * 0.16, z + 0.03, 0.015, crack, { emis: true, n: 2 }); } // long scales swept back like leaves
          for (let i = 0; i < 6; i++) cone([0, top - 0.02, -L * 0.36 + i * L * 0.14], [0, 1, -0.9], 0.17, 0.035, char2, { segs: 5 });
          blob(-w * 1.15, legY - 0.02, L * 0.1, w * 1.15, top + 0.1, L / 2 + 0.08, 1, char, { n: 5 }); const nk = [[0, top - 0.02, L / 2 - 0.1], [0, top + 0.22, L / 2 + 0.1], [0, top + 0.42, L / 2 + 0.07], [0, top + 0.56, L / 2 + 0.16]]; tube(nk, [0.15, 0.11, 0.085, 0.075], char, { segs: 10, cap0: 'none', cap1: 'round' }); tube(nk.map(p => [p[0], p[1], p[2] + 0.06]), [0.09, 0.065, 0.05, 0.045], og, { segs: 8, cap0: 'round', cap1: 'round' }); // a long neck, pale down the throat
          for (let i = 0; i < 6; i++) for (const sx of [-1, 0, 1]) curl([sx * 0.06, top + 0.02 + i * 0.09, L / 2 - 0.02 + i * 0.02], [sx * 0.5, 0.35, -1], 0.34 - i * 0.02, 0.06, sx ? char2 : (i % 2 ? og : char), [0, 0.5, 0.2], { segs: 5 }); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) curl([sx * w * 0.9, top - 0.02 - i * 0.03, L * 0.3 - i * 0.12], [sx * 0.8, 0.3, -1], 0.3, 0.055, i % 2 ? char2 : char, [0, 0.5, 0], { segs: 5 });
          const hy = top + 0.64, hz = L / 2 + 0.22; B(1, 'head', [0, hy - 0.05, hz - 0.08]); blob(-0.1, hy - 0.09, hz - 0.11, 0.1, hy + 0.1, hz + 0.13, 1, char2, { under: og, n: 5 }); blob(-0.065, hy - 0.085, hz + 0.06, 0.065, hy + 0.0, hz + 0.22, 1, og, { n: 4 }); smile(hy - 0.055, hz + 0.215, 0.034);
          look(0.065, hy + 0.015, hz + 0.085, 0.03, { col: '#d9622a' });
          LIFE(7, [0, hy + 0.05, hz - 0.06], { mode: 'flame', f: 1.1, amp: 0.2, on: 1 }); for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 3.2; tongue([Math.sin(a) * 0.06, hy + 0.05 + Math.cos(a) * 0.03, hz - 0.07 - (i % 2) * 0.03], [Math.sin(a) * 1.3, Math.cos(a) * 0.9 + 0.3, -0.7 - (i % 3) * 0.25], 0.24 + (i % 3) * 0.06, 0.05, blueL, i % 2 ? blue : '#9a8af0'); } bone = 0;
          B(6, 'tail', [0, top - 0.06, -L / 2], { amp: 0.8 }); tube([[0, top - 0.06, -L / 2], [0, top - 0.02, -L / 2 - 0.3], [0, top - 0.16, -L / 2 - 0.62], [0, top - 0.4, -L / 2 - 0.82]], [0.05, 0.035, 0.024, 0.014], char, { segs: 7, cap1: 'round' }); for (let i = 0; i < 5; i++) tongue([0, top - 0.05 - i * 0.07, -L / 2 - 0.25 - i * 0.13], [0, 0.8, -0.8], 0.16, 0.04); bone = 0;
          /* the rings: one of fire about its head, a wider one low about its legs, turning against each other */
          embers(8, hy - 0.02, 0.4, 14, 0.3, 0.05); embers(9, 0.3, 0.74, 18, -0.22, 0.046); embers(13, 0.52, 0.6, 9, 0.16, 0.026);
        }
      } else if (P === 'k_burrball') { /* Burrball > Seedkick > Pitchgrove. A roller in a seed-pod shell that kicks itself along with a curled tail and sows as it goes.
           Young: a tight ball of leaves with a face peeping out and a tail curled over it. Grown: up on four thin legs, pods ripening on it. Full: a rolling hedge */
        kind = t === 1 ? 'quadruped' : 'blob'; const lf = '#8b9b3f', lf2 = '#a6b052', lfD = '#5f6f2b', edge = '#c8a560', face = '#ecd9a8', frk = '#a8763e', fl = '#f7e8cc', flC = '#e0a848', pod = '#9aa94a', podD = '#7d5a34';
        const R = [0.3, 0.3, 0.52][t], cy = [0.3, 0.56, 0.66][t]; if (t === 2) hover = 0.1;
        const flower = (x, y, z, r, d) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, u = [Math.cos(a) * r, Math.sin(a) * r]; ball(x + (Math.abs(d[0]) > 0.6 ? 0 : u[0]), y + (Math.abs(d[1]) > 0.6 ? 0 : (Math.abs(d[0]) > 0.6 ? u[0] : u[1])), z + (Math.abs(d[2]) > 0.6 ? 0 : (Math.abs(d[1]) > 0.6 ? u[1] : u[1] * (Math.abs(d[0]) > 0.6 ? 1 : 0))), r * 0.62, fl, { n: 4, emis: true }); } ball(x + d[0] * r * 0.3, y + d[1] * r * 0.3, z + d[2] * r * 0.3, r * 0.45, flC, { n: 4 }); };
        const dirs = (n) => { const o = []; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996; o.push([Math.cos(a) * rr, y, Math.sin(a) * rr]); } return o; };
        const inFace = (d) => t === 2 ? (d[2] > 0.8 && d[1] > -0.3 && d[1] < 0.3) : (d[2] > 0.62 && d[1] > -0.42 && d[1] < 0.34);
        const leafAt = (d, sz, c) => { const x = d[0] * R * 0.97, y = cy + d[1] * R * 0.97, z = d[2] * R * 0.97, hx = sz * (1 - 0.68 * Math.abs(d[0])), hy = sz * (1 - 0.68 * Math.abs(d[1])), hz = sz * (1 - 0.68 * Math.abs(d[2])); blob(x - hx, y - hy, z - hz, x + hx, y + hy, z + hz, 1, c, { n: 3 }); };
        if (t === 1) { for (const [sd, lz, bi, ph] of [[-1, 0.13, 2, 0], [1, 0.13, 3, Math.PI], [-1, -0.13, 4, Math.PI], [1, -0.13, 5, 0]]) { const hip = cy - R * 0.72, x = sd * 0.13; B(bi, 'leg', [x, hip, lz], { phase: ph, len: hip, amp: 0.7 });
            tube([[x, hip + 0.05, lz], [x + sd * 0.05, hip * 0.55, lz + 0.03], [x + sd * 0.03, 0.05, lz]], [0.04, 0.03, 0.026], lfD, { segs: 8, cap0: 'round', cap1: 'round' }); for (const a of [-0.7, 0, 0.7]) tube([[x + sd * 0.03, 0.04, lz], [x + sd * 0.03 + Math.sin(a) * 0.07, 0.02, lz + 0.06 + Math.cos(a) * 0.03]], [0.02, 0.008], lf, { segs: 5, cap0: 'round', cap1: 'round' }); } bone = 0; legLen = cy - R * 0.72; }
        ball(0, cy, 0, R * 0.93, lfD, { n: 4 }); // the dark of the ball, between the leaves
        ball(0, cy - R * 0.04, R * 0.1, R * 0.9, face, { n: 5 }); // the face inside
        dirs([26, 30, 96][t]).forEach((d, i) => { if (inFace(d)) return; leafAt(d, R * [0.5, 0.46, 0.27][t], i % 3 === 0 ? lf2 : i % 3 === 1 ? lf : hexMix(lf, lfD, 0.35)); });
        { const fw = t === 2 ? 0.55 : 1; for (const sd of [-1, 1]) { blob(sd * R * 0.2 * fw, cy + R * 0.3 * fw, R * (t === 2 ? 0.86 : 0.7), sd * R * 0.85 * fw, cy + R * 0.62 * fw, R * (t === 2 ? 1.04 : 0.98), 1, lf, { n: 3 }); blob(sd * R * 0.12 * fw, cy - R * 0.62 * fw, R * (t === 2 ? 0.84 : 0.62), sd * R * 0.8 * fw, cy - R * 0.36 * fw, R * (t === 2 ? 1.02 : 0.96), 1, lf2, { n: 3 }); } } // the hood over the eyes and the collar under the chin
        for (const [fx0, fy0] of [[-0.42, -0.16], [-0.32, -0.26], [-0.5, -0.27], [0.42, -0.16], [0.32, -0.26], [0.5, -0.27]]) { const fx = fx0 * (t === 2 ? 0.55 : 1), fy = fy0 * (t === 2 ? 0.6 : 1); blob(fx * R - R * 0.04, cy + fy * R - R * 0.04, R * 0.9 * Math.sqrt(Math.max(0.1, 1 - fx * fx - fy * fy)) + R * 0.1 - 0.03, fx * R + R * 0.04, cy + fy * R + R * 0.04, R * 0.9 * Math.sqrt(Math.max(0.1, 1 - fx * fx - fy * fy)) + R * 0.1 - 0.004, 1, frk, { n: 3 }); }
        look(R * [0.33, 0.33, 0.19][t], cy + R * 0.0, R * [0.93, 0.93, 0.97][t], R * [0.15, 0.14, 0.085][t], { col: '#6a3c1c' });
        /* flowers where the leaves meet */
        const FL = [[[0, 0.72, 0.62], [-0.9, -0.15, 0.4], [0.9, -0.15, 0.4], [0, -0.8, 0.58]], [[0.45, 0.6, 0.62], [-0.5, 0.55, 0.62], [0.85, -0.1, 0.5], [-0.3, -0.75, 0.55], [0.2, 0.2, -0.95]], dirs(15).filter(d => !inFace(d) && d[1] > -0.75)][t];
        for (const d of FL) { const l = Math.hypot(d[0], d[1], d[2]), u = [d[0] / l, d[1] / l, d[2] / l]; flower(u[0] * R * 1.06, cy + u[1] * R * 1.06, u[2] * R * 1.06, R * [0.2, 0.18, 0.12][t], u); }
        /* the pods, ripening: green cases with a seam, and on the grown ones some split open on the seeds */
        if (t > 0) dirs(t === 1 ? 7 : 13).forEach((d0, i) => { const d = [d0[2], d0[1] * 0.7 - 0.05, -d0[0]]; if (inFace(d) || d[1] > 0.6) return; const r = R * [0, 0.2, 0.15][t], x = d[0] * R * 1.0, y = cy + d[1] * R * 1.0, z = d[2] * R * 1.0; blob(x - r * 0.85, y - r, z - r * 0.85, x + r * 0.85, y + r, z + r * 0.85, 1, i % 4 === 3 ? podD : pod, { n: 4 }); tube([[x + d[0] * r * 0.82, y - r * 0.9, z + d[2] * r * 0.82], [x + d[0] * r * 0.9, y, z + d[2] * r * 0.9], [x + d[0] * r * 0.82, y + r * 0.9, z + d[2] * r * 0.82]], [0.008, 0.012, 0.008], edge, { segs: 4, cap0: 'round', cap1: 'round' }); cone([x, y + r * 0.9, z], [0, 1, 0], r * 0.5, r * 0.22, lfD, { segs: 5 }); });
        /* the tail: a rope of twisted leaf, curled over its head when young, kicked out behind when it runs, grown into tendrils all over the hedge */
        const rope = (pts, r0, r1) => { tube(pts, pts.map((_, i) => r0 + (r1 - r0) * i / (pts.length - 1)), lf, { segs: 8, cap0: 'round', cap1: 'round' }); for (let i = 1; i < pts.length - 1; i += 1) { const p = pts[i], q = pts[i + 1], rr = (r0 + (r1 - r0) * i / (pts.length - 1)) * 1.08; tube([[p[0], p[1], p[2]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]], [rr, rr * 0.9], i % 2 ? edge : lf2, { segs: 8, cap0: 'round', cap1: 'round' }); } };
        const spiral = (cx, cy2, cz, r, turns, n, ax) => { const o = []; for (let i = 0; i <= n; i++) { const a = i / n * turns * 6.283, rr = r * (1 - 0.8 * i / n); o.push(ax === 'x' ? [cx, cy2 + Math.sin(a) * rr, cz + Math.cos(a) * rr] : [cx + Math.cos(a) * rr, cy2 + Math.sin(a) * rr, cz]); } return o; };
        if (t === 0) { B(6, 'tail', [-R * 0.6, cy - R * 0.2, -R * 0.5], { amp: 0.5 }); rope([[-R * 0.55, cy - R * 0.3, -R * 0.55], [-R * 1.05, cy + R * 0.2, -R * 0.5], [-R * 1.12, cy + R * 0.95, -R * 0.4], [-R * 0.75, cy + R * 1.7, -R * 0.3]].concat(spiral(-R * 0.25, cy + R * 1.55, -R * 0.25, R * 0.52, 1.25, 9).map(p => [p[0], p[1], p[2]])), R * 0.22, R * 0.06); bone = 0; }
        else if (t === 1) { B(6, 'tail', [-R * 0.7, cy - R * 0.3, -R * 0.4], { amp: 0.9 }); rope([[-R * 0.6, cy - R * 0.4, -R * 0.5], [-R * 1.2, cy - R * 0.75, -R * 0.55], [-R * 1.85, cy - R * 0.6, -R * 0.5]].concat(spiral(-R * 1.75, cy - R * 0.12, -R * 0.5, R * 0.48, 1.3, 9).map(p => [p[0], p[1], p[2]])), R * 0.18, R * 0.05); bone = 0;
          LIFE(13, [0, cy + R * 0.85, 0], { f: 0.4, amp: 0.07 }); for (const [dx, dz2, lx, ly] of [[-0.5, 0.1, -0.5, 0.42], [0.45, 0.0, 0.5, 0.36], [0.05, -0.3, 0.1, 0.5], [-0.15, 0.25, -0.25, 0.3]]) { tube([[dx * R * 0.4, cy + R * 0.85, dz2 * R], [(dx * 0.4 + lx * 0.5) * R, cy + R * (0.95 + ly * 0.6), dz2 * R]], [0.012, 0.008], lfD, { segs: 4 }); blob((dx * 0.4 + lx) * R - R * 0.34, cy + R * (1.0 + ly) - R * 0.05, dz2 * R - R * 0.17, (dx * 0.4 + lx) * R + R * 0.34, cy + R * (1.0 + ly) + R * 0.05, dz2 * R + R * 0.17, 1, lx > 0 ? lf : lf2, { n: 3 }); }
          tube([[0.02, cy + R * 0.9, -0.02]].concat(spiral(0.1, cy + R * 1.75, -0.02, R * 0.2, 1.1, 7)), [0.012, 0.012, 0.011, 0.011, 0.01, 0.009, 0.008, 0.007, 0.006], lf2, { segs: 5, cap1: 'round' }); bone = 0; }
        else { /* the hedge turns as it goes: an outer coat of big leaves, tendrils and open seed heads carried round on a slow wheel, the face holding still inside */
          LIFE(7, [0, cy, 0], { mode: 'orbit', f: 0.045 }); dirs(22).forEach((d0, i) => { const d = [d0[0], d0[1] * 0.8, d0[2]]; if (Math.abs(d[1]) > 0.7) return; const k = 1.08, x = d[0] * R * k, y = cy + d[1] * R * k, z = d[2] * R * k;
            if (i % 3 === 0) { blob(x - R * 0.2 * (1 - 0.6 * Math.abs(d[0])), y - R * 0.07, z - R * 0.2 * (1 - 0.6 * Math.abs(d[2])), x + R * 0.2 * (1 - 0.6 * Math.abs(d[0])), y + R * 0.07, z + R * 0.2 * (1 - 0.6 * Math.abs(d[2])), 1, i % 2 ? lf : lf2, { n: 3 }); }
            else if (i % 3 === 1) tube([[d[0] * R * 0.95, cy + d[1] * R * 0.95, d[2] * R * 0.95]].concat(spiral(x * 1.08, y + R * 0.1, z * 1.08, R * 0.11, 1.2, 6, Math.abs(d[0]) > Math.abs(d[2]) ? 'x' : 'z')), [0.014, 0.013, 0.012, 0.011, 0.01, 0.009, 0.008, 0.007], lf2, { segs: 5, cap1: 'round' });
            else { for (let j = 0; j < 4; j++) { const a = j / 4 * 6.283; cone([x, y, z], [d[0] + Math.cos(a) * 0.5, d[1] + Math.sin(a) * 0.5 - 0.3, d[2] + Math.sin(a + 1) * 0.5], R * 0.24, R * 0.07, j % 2 ? '#e2c79a' : '#c9a070', { segs: 5 }); } ball(x, y, z, R * 0.05, podD, { n: 3 }); } });
          bone = 0; LIFE(13, [0, cy + R * 0.9, 0], { f: 0.35, amp: 0.05 }); for (const [dx, dz2] of [[-0.25, 0.1], [0.3, -0.1], [0, 0.3]]) { blob(dx * R - R * 0.22, cy + R * 1.08, dz2 * R - R * 0.1, dx * R + R * 0.22, cy + R * 1.16, dz2 * R + R * 0.1, 1, lf2, { n: 3 }); tube([[dx * R * 0.6, cy + R * 0.9, dz2 * R]].concat(spiral(dx * R * 1.3, cy + R * 1.28, dz2 * R, R * 0.1, 1.1, 6)), [0.014, 0.013, 0.012, 0.011, 0.01, 0.009, 0.008, 0.007], lf, { segs: 5, cap1: 'round' }); } bone = 0; }
      } else if (P === 'k_kilnip') { /* Kilnip > Kilnback > Furnacorn. A stout grazer in a crust of fired clay that bakes the seeds it eats in a hollow on its back.
           Young: a tiled dome with a glowing bowl of seeds. Grown: a brick kiln with an oven door and a smoking chimney. Full: six legs under a whole pottery town */
        kind = 'quadruped'; const fur = '#d8ad76', cream = '#f1dfba', spot = '#c57a41', clay = '#b4683f', clay2 = '#c98458', clayD = '#8a4a2c', glowC = '#ffb238', hot = '#ffe08a', nose = '#6b5b57', moss = '#7d9b3c', leaf = '#5d8a36', glaze = '#4f6fc4', gold = '#e2b23c', smoke = '#b9b2ac';
        const legY = [0.19, 0.3, 0.34][t], L = [0.8, 0.98, 1.3][t], w = [0.33, 0.37, 0.43][t], top = legY + [0.44, 0.46, 0.5][t], zc = -0.04;
        const th = [0.078, 0.092, 0.1][t];
        { for (const [sd, lz, bi, ph] of (t < 2 ? [[-1, L * 0.3, 2, 0], [1, L * 0.3, 3, Math.PI], [-1, -L * 0.3, 4, Math.PI], [1, -L * 0.3, 5, 0]] : [[-1, L * 0.36, 2, 0], [1, L * 0.36, 3, Math.PI], [-1, 0, 7, Math.PI], [1, 0, 8, 0], [-1, -L * 0.36, 4, 0], [1, -L * 0.36, 5, Math.PI]])) { B(bi, 'leg', [sd * w * 0.66, legY, lz], { phase: ph, len: legY, amp: 0.42 });
            tube([[sd * w * 0.66, legY + 0.04, lz], [sd * w * 0.7, legY * 0.5, lz + 0.02], [sd * w * 0.7, 0.07, lz]], [th * 1.15, th, th * 0.9], fur, { cap0: 'round', cap1: 'none', segs: 10 }); blob(sd * w * 0.7 - th * 1.3, 0, lz - th * 1.15, sd * w * 0.7 + th * 1.3, th * 1.5, lz + th * 1.75, 1, hexMix(fur, nose, 0.5), { n: 3 }); for (const a of [-0.6, 0, 0.6]) ball(sd * w * 0.7 + a * th, 0.03, lz + th * 1.6, th * 0.3, nose, { n: 3 }); } bone = 0; legLen = legY; }
        /* the body: a barrel of pale fur, lighter underneath, freckled along the flanks like glaze spatter */
        blob(-w, legY - 0.07, -L / 2, w, top, L / 2 - 0.04, 1, fur, { under: cream, n: 4 });
        blob(-w * 0.72, legY - 0.09, -L / 2 - 0.03, w * 0.72, legY + 0.26, -L / 2 + 0.22, 1, cream, { n: 3 }); // the pale rump
        for (let i = 0; i < 9 + t * 4; i++) { const q = U.hash3(i, 7, t, 91), q2 = U.hash3(i, 8, t, 92), z = -L * 0.42 + q * L * 0.72, y = legY + 0.02 + q2 * 0.2; const fr = 0.026 + 0.02 * U.hash3(i, 9, t, 93), k = Math.sqrt(Math.max(0.05, 1 - Math.pow((y - (legY - 0.07 + top) / 2) / ((top - legY + 0.07) / 2), 2))) * Math.sqrt(Math.max(0.05, 1 - Math.pow(z / (L / 2), 2))); for (const sd of [-1, 1]) blob(sd * (w * k * 0.975 - 0.02), y - fr, z + sd * 0.03 - fr, sd * (w * k * 0.975 + 0.012), y + fr, z + sd * 0.03 + fr, 1, spot, { n: 4 }); }
        if (t === 2) for (let i = 0; i < 7; i++) { const a = (i - 3) / 3; for (let j = 0; j < 3; j++) ball(a * w * 0.62, legY + 0.24 - j * 0.11 - Math.abs(a) * 0.04, L / 2 - 0.02 - Math.abs(a) * 0.07 - j * 0.02, 0.085 - j * 0.012, (i + j) % 2 ? cream : hexMix(cream, fur, 0.35), { n: 3 }); } // the mane down its chest
        /* the crust: a glow underneath that shows between the tiles, and the tiles laid over it in rows */
        const dy0 = top - 0.2, RX = w * 1.08, RY = [0.36, 0.4, 0.42][t], RZ = L * 0.5;
        blob(-RX * 0.93, dy0 - 0.02, zc - RZ * 0.93, RX * 0.93, dy0 + RY * 0.93, zc + RZ * 0.93, 1, t ? hexMix(glowC, clayD, 0.45) : glowC, { emis: true, n: 4 });
        const rows = t === 0 ? [[0.1, 11], [0.42, 9], [0.72, 7]] : [[0.1, 11 + t * 2], [0.42, 9 + t * 2], [0.74, 7 + t], [1.05, 5]];
        rows.forEach(([e, n], r) => { for (let i = 0; i < n; i++) { const a = (i + (r % 2) * 0.5) / n * 6.2832, ce = Math.cos(e), x = Math.cos(a) * ce * RX, y = dy0 + Math.sin(e) * RY, z = zc + Math.sin(a) * ce * RZ, hs = Math.min(0.125, 2.6 * ce * RX / n + 0.03), blue = t > 0 && r === 1 && (i % 3 === 0); if (t === 1 && r < 2 && Math.abs(Math.sin(a)) < 0.34) continue; /* the oven doors go here */
            blob(x - hs * 1.08, y - 0.06, z - hs * 1.2, x + hs * 1.08, y + 0.06, z + hs * 1.2, 0.9, blue ? glaze : (i + r) % 3 === 0 ? clay2 : (i + r) % 3 === 1 ? clay : hexMix(clay, clayD, 0.35), { n: 3 });
            if (blue) ball(x * 1.04, y + 0.01, z * 1.02 + (z > zc ? 0.01 : -0.01), hs * 0.4, '#e8eefc', { n: 3 }); } });
        /* moss and sprigs along the edge of the crust, nodding as it walks */
        const sprig = (x, y, z, k, lean) => { tube([[x, y, z], [x + lean * 0.05 * k, y + 0.1 * k, z]], [0.012 * k, 0.008 * k], leaf, { segs: 4, cap1: 'round' }); for (const [dx, dy, dzz] of [[0, 0.13, 0], [0.05, 0.08, 0.02], [-0.05, 0.09, -0.02], [0.03, 0.05, -0.04], [-0.03, 0.04, 0.04]]) blob(x + (dx + lean * 0.04) * k - 0.03 * k, y + dy * k - 0.014 * k, z + dzz * k - 0.045 * k, x + (dx + lean * 0.04) * k + 0.03 * k, y + dy * k + 0.014 * k, z + dzz * k + 0.045 * k, 1, (dx > 0) ? leaf : hexMix(leaf, '#b6d05a', 0.4), { n: 3 }); };
        const flower = (x, y, z, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(x + Math.cos(a) * r, y, z + Math.sin(a) * r, r * 0.62, '#fbf7ea', { n: 3 }); } ball(x, y + r * 0.2, z, r * 0.5, gold, { n: 3 }); };
        for (let i = 0; i < 8 + t * 4; i++) { const a = U.hash3(i, 3, t, 55) * 6.283; ball(Math.cos(a) * RX * 0.98, dy0 + 0.02 + U.hash3(i, 4, t, 56) * 0.07, zc + Math.sin(a) * RZ * 0.98, 0.04 + 0.02 * U.hash3(i, 5, t, 57), i % 2 ? moss : hexMix(moss, '#a8bf52', 0.5), { n: 3 }); }
        if (t === 1) LIFE(13, [0, dy0 + 0.05, zc], { f: 0.33, amp: 0.035 });
        if (t === 0) { sprig(RX * 0.82, dy0 + 0.12, zc + 0.02, 1, 1); sprig(-RX * 0.82, dy0 + 0.12, zc + 0.02, 1, -1); flower(RX * 0.74, dy0 + 0.2, zc + RZ * 0.42, 0.03); flower(-RX * 0.78, dy0 + 0.17, zc + RZ * 0.3, 0.026); }
        else for (const [sx, sz, k] of (t === 1 ? [[0.9, 0.1, 1.5], [-0.9, 0.1, 1.5], [0.6, -0.6, 1.3], [-0.6, -0.6, 1.3], [0.55, 0.55, 1.1], [-0.55, 0.55, 1.1]] : [[0.95, 0.3, 1.3], [-0.95, 0.3, 1.3], [0.9, -0.5, 1.4], [-0.9, -0.5, 1.4]])) { sprig(sx * RX * 0.86, dy0 + 0.16, zc + sz * RZ, k, Math.sign(sx)); if (t === 2) flower(sx * RX * 0.98, dy0 + 0.06, zc + sz * RZ * 0.6, 0.028); }
        bone = 0;
        const domeTop = dy0 + RY;
        const mouth = (x, y, z, r, sd, bi) => { /* an oven mouth in the side of a kiln: a brick arch, the fire behind it, loaves on the floor */ const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([x + sd * 0.012, y + Math.sin(a) * r * 1.05, z + Math.cos(a) * r]); } tube([[x + sd * 0.012, y - r * 0.5, z + r]].concat(pts, [[x + sd * 0.012, y - r * 0.5, z - r]]), pts.map(() => r * 0.2).concat([r * 0.2, r * 0.2]), clay2, { segs: 5, cap0: 'round', cap1: 'round' });
          const hold = bone; bone = bi; blob(x - sd * 0.03 - 0.035, y - r * 0.5, z - r * 0.85, x - sd * 0.03 + 0.035, y + r * 0.9, z + r * 0.85, 1, glowC, { emis: true, n: 3 }); blob(x - 0.03, y - r * 0.35, z - r * 0.5, x + 0.03, y + r * 0.4, z + r * 0.5, 1, hot, { emis: true, n: 3 }); bone = hold;
          for (const dz2 of [-0.4, 0, 0.4]) ball(x + sd * 0.01, y - r * 0.36, z + dz2 * r, r * 0.17, '#7a3c20', { n: 3 }); };
        const chimney = (x, y, z, h, r) => { tube([[x, y, z], [x, y + h * 0.75, z], [x, y + h, z]], [r * 1.25, r, r * 0.95], clay, { segs: 8, cap0: 'none', cap1: 'flat' }); hring(x, y + h, z, r * 0.98, r * 0.24, clayD); hring(x, y + h * 0.42, z, r * 1.14, r * 0.18, clay2); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.4; blob(x + Math.cos(a) * r * 1.05 - r * 0.2, y + h * 0.5, z + Math.sin(a) * r * 1.05 - r * 0.2, x + Math.cos(a) * r * 1.05 + r * 0.2, y + h * 0.86, z + Math.sin(a) * r * 1.05 + r * 0.2, 1, glowC, { emis: true, n: 1 }); } ball(x, y + h - r * 0.2, z, r * 0.8, '#3a2a24', { n: 3 }); };
        const flames = (x, y, z, k) => { /* tongues of fire, drawn on whatever flame bone is current */ for (const [dx, dz2, hh, rr, c] of [[0, 0, 1, 0.42, glowC], [0.3, 0.12, 0.7, 0.3, '#ff8a2a'], [-0.3, -0.1, 0.62, 0.3, '#ff8a2a'], [0.05, -0.05, 0.6, 0.2, hot]]) cone([x + dx * k, y, z + dz2 * k], [dx * 0.25, 1, 0], hh * k * 1.5, rr * k, c, { emis: true, segs: 6 }); };
        const puffs = (x, y, z, r, list) => { for (const [bi, ph] of list) { LIFE(bi, [x, y, z], { mode: 'puff', f: 0.26, ph, rise: 0.8 + r * 2.4, dz: -0.38, wob: 0.09, s0: 0.5, s1: 2.6 }); ball(x, y, z, r, smoke, { n: 3 }); ball(x + r * 0.7, y + r * 0.3, z - r * 0.3, r * 0.75, hexMix(smoke, '#ffffff', 0.3), { n: 3 }); ball(x - r * 0.6, y + r * 0.45, z + r * 0.2, r * 0.65, hexMix(smoke, '#ffffff', 0.12), { n: 3 }); } bone = 0; };
        if (t === 0) { /* the hollow: a ring of fired bricks round a bowl of embers, and the seeds baking in it */
          for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; blob(Math.cos(a) * 0.165 - 0.06, domeTop - 0.1, zc + Math.sin(a) * 0.165 - 0.06, Math.cos(a) * 0.165 + 0.06, domeTop + 0.085, zc + Math.sin(a) * 0.165 + 0.06, 0.9, i % 2 ? clay2 : clay, { n: 3 }); }
          LIFE(7, [0, domeTop + 0.01, zc], { mode: 'pulse', f: 0.45, amp: 0.1 }); blob(-0.14, domeTop - 0.03, zc - 0.14, 0.14, domeTop + 0.06, zc + 0.14, 1, glowC, { emis: true, n: 3 }); blob(-0.08, domeTop + 0.02, zc - 0.08, 0.08, domeTop + 0.075, zc + 0.08, 1, hot, { emis: true, n: 3 }); bone = 0;
          for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5; ball(Math.cos(a) * 0.075 * (i % 2 ? 1 : 0.4), domeTop + 0.075, zc + Math.sin(a) * 0.075 * (i % 2 ? 1 : 0.4), 0.03, gold, { n: 3 }); }
          LIFE(13, [0, domeTop + 0.05, zc], { mode: 'flame', f: 1.5, amp: 0.3 }); flames(0, domeTop + 0.05, zc, 0.13); bone = 0;
          for (const [bi, ph, ox] of [[8, 0, 0.04], [9, 0.37, -0.05], [6, 0.71, 0.0]]) { LIFE(bi, [ox, domeTop + 0.06, zc + ox * 0.5], { mode: 'puff', f: 0.42, ph, rise: 0.34, wob: 0.06, s0: 1, s1: 0.35 }); ball(ox, domeTop + 0.06, zc + ox * 0.5, 0.017, hot, { emis: true, n: 1 }); } bone = 0; }
        else if (t === 1) { /* a kiln: brick courses rising to a chimney, an oven door each side with the fire going, smoke */
          const ky = domeTop - 0.1; tube([[0, ky, zc], [0, ky + 0.2, zc], [0, ky + 0.36, zc]], [0.25, 0.17, 0.12], clay, { segs: 10, cap0: 'none', cap1: 'none' }); for (const [yy, rr] of [[ky + 0.06, 0.235], [ky + 0.17, 0.19], [ky + 0.28, 0.145]]) hring(0, yy, zc, rr, 0.022, clay2);
          chimney(0, ky + 0.34, zc, 0.24, 0.085);
          LIFE(7, [0, dy0 + 0.08, zc], { mode: 'flame', f: 1.3, amp: 0.22 }); bone = 0; for (const sd of [-1, 1]) { blob(sd * RX * 0.8 - 0.08, dy0 - 0.02, zc - 0.2, sd * RX * 0.8 + 0.08, dy0 + 0.36, zc + 0.16, 1, clay, { n: 4 }); mouth(sd * (RX * 0.8 + 0.085), dy0 + 0.14, zc - 0.02, 0.115, sd, 7); bone = 7; flames(sd * (RX * 0.8 + 0.06), dy0 + 0.09, zc - 0.02, 0.07); bone = 0; }
          puffs(0, ky + 0.62, zc, 0.085, [[8, 0], [9, 0.34], [6, 0.67]]); bone = 7; flames(0, ky + 0.57, zc, 0.06); bone = 0; }
        else { /* a pottery town: the great kiln and two lesser ones, their chimneys, shelves of pots down both flanks, glazed plates hung along the eaves, bushes between */
          const ky = domeTop - 0.12;
          blob(-0.2, ky, zc - 0.05, 0.2, ky + 0.34, zc + 0.3, 1, clay, { n: 4 }); hring(0, ky + 0.1, zc + 0.125, 0.19, 0.02, clay2); // the great kiln
          for (const [sx, sz, r] of [[0.22, -0.3, 0.13], [-0.22, -0.28, 0.12], [0.24, 0.3, 0.1], [-0.25, 0.26, 0.1]]) blob(sx - r, ky - 0.03, zc + sz - r, sx + r, ky + r * 1.5, zc + sz + r, 1, sx > 0 ? clay2 : clay, { n: 3 });
          LIFE(6, [0, ky + 0.04, zc], { mode: 'flame', f: 1.2, amp: 0.2 }); flames(0, ky + 0.05, zc + 0.335, 0.1); flames(0.14, ky + 0.6, zc - 0.02, 0.05); flames(-0.13, ky + 0.56, zc - 0.06, 0.045); bone = 0;
          { const hold = bone; bone = 6; blob(-0.1, ky + 0.03, zc + 0.26, 0.1, ky + 0.22, zc + 0.33, 1, glowC, { emis: true, n: 3 }); blob(-0.06, ky + 0.04, zc + 0.3, 0.06, ky + 0.15, zc + 0.34, 1, hot, { emis: true, n: 3 }); for (const [sx, sz, r] of [[0.22, -0.3, 0.13], [-0.22, -0.28, 0.12], [0.24, 0.3, 0.1], [-0.25, 0.26, 0.1]]) blob(sx + Math.sign(sx) * r * 0.75 - 0.03, ky + 0.0, zc + sz - r * 0.5, sx + Math.sign(sx) * r * 0.75 + 0.03, ky + r * 0.85, zc + sz + r * 0.5, 1, glowC, { emis: true, n: 3 }); bone = hold; }
          { const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([Math.cos(a) * 0.115, ky + 0.04 + Math.sin(a) * 0.2, zc + 0.315]); } tube(pts, pts.map(() => 0.026), clay2, { segs: 5, cap0: 'round', cap1: 'round' }); }
          chimney(0.14, ky + 0.3, zc - 0.02, 0.3, 0.06); chimney(-0.13, ky + 0.3, zc - 0.06, 0.26, 0.055); chimney(0.22, ky + 0.13, zc - 0.3, 0.2, 0.04); /* out of the top of the little kiln behind, not hanging in the air beside it */
          puffs(0.14, ky + 0.64, zc - 0.02, 0.075, [[9, 0], [13, 0.5]]); { const b9 = bones[9], b13 = bones[13]; bone = 9; ball(-0.13, ky + 0.6, zc - 0.06, 0.065, smoke, { n: 3 }); ball(-0.09, ky + 0.63, zc - 0.1, 0.05, hexMix(smoke, '#ffffff', 0.25), { n: 3 }); bone = 13; ball(-0.13, ky + 0.6, zc - 0.06, 0.06, smoke, { n: 3 }); ball(0.22, ky + 0.37, zc - 0.3, 0.05, smoke, { n: 3 }); bone = 0; }
          for (const sd of [-1, 1]) { /* shelves of pots, and the plates hung over them */
            for (const [yy, n] of [[dy0 + 0.02, 6], [dy0 + 0.13, 5]]) { blob(sd * RX * 0.92 - 0.035, yy - 0.012, zc - RZ * 0.62, sd * RX * 0.92 + 0.035, yy + 0.012, zc + RZ * 0.3, 0.4, clayD, { n: 3 }); for (let i = 0; i < n; i++) { const z = zc - RZ * 0.56 + i * RZ * 0.84 / (n - 1 || 1); blob(sd * RX * 0.93 - 0.032, yy + 0.01, z - 0.032, sd * RX * 0.93 + 0.032, yy + 0.085, z + 0.032, 1, i % 2 ? '#d9a878' : '#e6c39a', { n: 3 }); ball(sd * RX * 0.93, yy + 0.085, z, 0.016, clayD, { n: 3 }); } }
            for (let i = 0; i < 6; i++) { const a = i / 5, z = zc - RZ * 0.7 + a * RZ * 1.25, y = dy0 + 0.25 - Math.abs(a - 0.45) * 0.1, r = 0.085 - Math.abs(a - 0.5) * 0.03, c = i % 2 ? glaze : gold; blob(sd * (RX * 1.0) - 0.02, y - r, z - r * 1.05, sd * (RX * 1.0) + 0.02, y + r, z + r * 1.05, 1, c, { n: 3 }); blob(sd * (RX * 1.02) - 0.014, y - r * 0.5, z - r * 0.25, sd * (RX * 1.02) + 0.014, y + r * 0.55, z + r * 0.25, 1, i % 2 ? '#e8eefc' : '#f6e2a0', { n: 3 }); } }
          for (const [bx, bz, r] of [[0.3, 0.05, 0.085], [-0.31, 0.02, 0.09], [0.1, -0.42, 0.08], [-0.12, 0.44, 0.07], [0.32, -0.2, 0.06]]) { tube([[bx, ky - 0.04, zc + bz], [bx, ky + 0.1, zc + bz]], [0.014, 0.01], '#6a4a2c', { segs: 4 }); ball(bx, ky + 0.14, zc + bz, r, leaf, { n: 3 }); ball(bx + r * 0.5, ky + 0.17, zc + bz - r * 0.3, r * 0.7, hexMix(leaf, '#b6d05a', 0.4), { n: 3 }); } }
        /* the head: wide and low, a pale muzzle with soot on it, small round ears, whiskers */
        const hk = [1, 1.06, 1.12][t], hy = legY + [0.17, 0.2, 0.24][t], hz = L / 2 + [0.0, 0.06, 0.1][t];
        if (t > 0) tube([[0, legY + 0.2, L / 2 - 0.16], [0, hy, hz - 0.08]], [0.24 * hk, 0.2 * hk], fur, { cap0: 'none', cap1: 'none' });
        B(1, 'head', [0, hy, hz - 0.12]);
        blob(-0.25 * hk, hy - 0.2 * hk, hz - 0.14 * hk, 0.25 * hk, hy + 0.23 * hk, hz + 0.26 * hk, 1, fur, { under: cream, n: 4 });
        for (const sd of [-1, 1]) { ball(sd * 0.19 * hk, hy - 0.08 * hk, hz + 0.1 * hk, 0.1 * hk, cream, { n: 3 }); // cheek fluff
          ball(sd * 0.19 * hk, hy + 0.2 * hk, hz + 0.02 * hk, 0.065 * hk, fur, { n: 3 }); ball(sd * 0.19 * hk, hy + 0.2 * hk, hz + 0.055 * hk, 0.04 * hk, hexMix(cream, '#e8a890', 0.4), { n: 3 }); // ears
          ball(sd * 0.125 * hk, hy + 0.125 * hk, hz + 0.21 * hk, 0.045 * hk, cream, { n: 3 }); // a pale brow
          for (const [dy, dz2] of [[0.02, 0.0], [-0.03, -0.02], [-0.07, -0.01]]) tube([[sd * 0.12 * hk, hy - 0.08 * hk + dy, hz + 0.3 * hk], [sd * 0.3 * hk, hy - 0.07 * hk + dy * 2.4, hz + 0.26 * hk + dz2]], [0.004, 0.002], '#fff8e8', { segs: 3 }); }
        blob(-0.15 * hk, hy - 0.17 * hk, hz + 0.16 * hk, 0.15 * hk, hy + 0.04 * hk, hz + 0.37 * hk, 1, cream, { n: 3 }); // the muzzle
        blob(-0.085 * hk, hy - 0.03 * hk, hz + 0.24 * hk, 0.085 * hk, hy + 0.07 * hk, hz + 0.375 * hk, 1, hexMix(cream, nose, 0.4), { n: 3 }); // soot up the snout
        blob(-0.06 * hk, hy - 0.04 * hk, hz + 0.33 * hk, 0.06 * hk, hy + 0.04 * hk, hz + 0.4 * hk, 1, nose, { n: 3 }); ball(-0.02 * hk, hy + 0.015 * hk, hz + 0.39 * hk, 0.012 * hk, '#a39590', { n: 3 });
        tube([[0, hy - 0.04 * hk, hz + 0.385 * hk], [0, hy - 0.085 * hk, hz + 0.37 * hk]], [0.006, 0.006], dk, { segs: 3 }); smile(hy - 0.13 * hk, hz + 0.362 * hk, 0.045 * hk);
        if (t === 1) { bone = 1; for (const [dx, dy, r] of [[0, -0.2, 0.035], [0.04, -0.25, 0.03], [-0.04, -0.26, 0.032], [0.01, -0.31, 0.028], [-0.02, -0.16, 0.025]]) blob((dx - r) * hk, hy + (dy - r * 0.5) * hk, hz + 0.34 * hk - r * 0.4, (dx + r) * hk, hy + (dy + r * 0.5) * hk, hz + 0.34 * hk + r * 0.4, 1, dx > 0 ? leaf : hexMix(leaf, '#b6d05a', 0.4), { n: 3 }); } // something green it is still chewing
        look(0.115 * hk, hy + 0.045 * hk, hz + 0.235 * hk, [0.034, 0.03, 0.028][t] * hk, { col: '#5a3418' });
        bone = 0;
      } else if (P === 'm_tardi') { // a water bear, the one animal that shrugs off the vacuum: eight stub legs, a snout, and in the end a crater of its own on its back
        kind = 'quadruped'; const n = 3 + t, L = 0.62 + t * 0.2, w = 0.22 + t * 0.04, h = 0.4 + t * 0.07, y0 = 0.1 + t * 0.02;
        for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * L / n, k = 0.82 + 0.18 * Math.sin((i + 0.5) / n * Math.PI); blob(-w * k, y0, z - L / n * 0.62, w * k, y0 + h * k, z + L / n * 0.62, 1, bd, { under: bl }); if (i > 0) ring(0, y0 + h * k * 0.5, z - L / n * 0.5, w * k * 0.97, h * k * 0.49, 0.012, dk);
          if (t > 0) blob(-w * k * 0.8, y0 + h * k * 0.62, z - L / n * 0.4, w * k * 0.8, y0 + h * k * 1.04, z + L / n * 0.4, 0.8, rock, { n: 3 }); }
        const th = 0.036 + t * 0.008;
        for (const [sd, bi, ph, zs] of [[-1, 2, 0, [L * 0.36, L * 0.12]], [1, 3, Math.PI, [L * 0.36, L * 0.12]], [-1, 4, Math.PI, [-L * 0.12, -L * 0.36]], [1, 5, 0, [-L * 0.12, -L * 0.36]]]) { B(bi, 'leg', [sd * w * 0.8, y0 + 0.08, (zs[0] + zs[1]) / 2], { phase: ph, len: y0 + 0.08, amp: 0.3 });
          for (const z of zs) { tube([[sd * w * 0.86, y0 + 0.07, z], [sd * (w + 0.1), 0.05, z + 0.02]], [th * 1.25, th], rock, { cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0, 0.5]) cone([sd * (w + 0.1), 0.04, z + 0.02], [sd * 0.5, -0.1, a + 0.3], th * 1.6, th * 0.3, ac, G); } }
        bone = 0; legLen = y0 + 0.08;
        const hz = L / 2, hy = y0 + h * 0.5; B(1, 'head', [0, hy, hz - 0.05]);
        ball(0, hy, hz + 0.0, w * 0.8, bd, { under: bl }); tube([[0, hy - 0.04, hz + w * 0.5], [0, hy - 0.05, hz + w * 0.5 + 0.11 + t * 0.03]], [0.1, 0.085], bl, { cap0: 'none', cap1: 'flat' }); ring(0, hy - 0.05, hz + w * 0.5 + 0.115 + t * 0.03, 0.07, 0.07, 0.02, rock); blob(-0.05, hy - 0.1, hz + w * 0.5 + 0.08 + t * 0.03, 0.05, hy, hz + w * 0.5 + 0.125 + t * 0.03, 1, dk, { n: 3 });
        look(w * 0.5, hy + 0.1, hz + w * 0.52, 0.03 + (t === 0 ? 0.006 : 0), { brow: t === 2 ? dk : null });
        if (t >= 1) for (const sd of [-1, 1]) { tube([[sd * 0.07, hy + w * 0.7, hz], [sd * 0.14, hy + w * 0.7 + 0.16, hz + 0.06]], [0.018, 0.012], dk, { cap1: 'round' }); ball(sd * 0.14, hy + w * 0.7 + 0.17, hz + 0.06, 0.035, ac, G); }
        bone = 0;
        if (t === 2) { bone = 1; for (const sd of [-1, 1]) cone([sd * 0.07, hy - 0.1, hz + w * 0.7], [sd * 0.3, -0.4, 1], 0.16, 0.03, '#f4f0e4'); bone = 0;
          const cy = y0 + h * 1.05; hring(0, cy + 0.03, -0.05, 0.17, 0.045, rock); blob(-0.14, cy - 0.02, -0.19, 0.14, cy + 0.03, 0.09, 1, ac, { emis: true, n: 4 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.3; grow(Math.cos(a) * 0.25, cy - 0.02, -0.05 + Math.sin(a) * 0.25, 0.05); } }
        else grow(0, y0 + h * (t ? 1.06 : 1.0), -0.02, 0.06 + t * 0.02);
        B(6, 'tail', [0, y0 + h * 0.4, -L / 2]); bone = 0;
      } else if (P === 'm_ibex') { // a mountain goat of the highlands whose horns go through the phases: nubs, a crescent, the full ring
        kind = 'quadruped'; const leg = 0.34 + t * 0.14, L = 0.6 + t * 0.12, w = 0.14 + t * 0.02;
        leg4(leg, w * 0.75, L * 0.36, -L * 0.36, 0.04 + t * 0.006, hexMix(bd, dk, 0.35), dk, { toe: 1.5 });
        blob(-w, leg - 0.04, -L / 2, w, leg + 0.28 + t * 0.04, L / 2, 1, bd, { under: bl });
        for (let i = 0; i < 3 + t; i++) { const z = -L * 0.35 + i * L * 0.7 / (2 + t); for (const sd of [-1, 1]) ball(sd * w * 0.93, leg + 0.16, z, 0.035, i / (2 + t) < 0.5 ? dk : pale, { n: 2 }); }
        const ny = leg + 0.26 + t * 0.04, hy = ny + 0.14 + t * 0.1, hz = L / 2 + 0.1 + t * 0.03;
        tube([[0, ny - 0.05, L / 2 - 0.08], [0, (ny + hy) / 2, L / 2 + 0.04], [0, hy - 0.04, hz - 0.04]], [0.1, 0.085, 0.08], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.05, hz - 0.08]);
        blob(-0.11, hy - 0.1, hz - 0.12, 0.11, hy + 0.11, hz + 0.1, 1, bd, { under: bl }); blob(-0.062, hy - 0.12, hz + 0.02, 0.062, hy - 0.01, hz + 0.25 + t * 0.02, 0.9, pale, { n: 3 }); ball(0, hy - 0.045, hz + 0.25 + t * 0.02, 0.026, dk, { n: 2 });
        for (const sd of [-1, 1]) plate([[sd * 0.1, hy + 0.05, hz - 0.06], [sd * 0.27, hy + 0.02, hz - 0.1], [sd * 0.11, hy - 0.01, hz - 0.08]], 0.02, bd, { edge: pale });
        if (t === 1) tube([[0, hy - 0.11, hz + 0.08], [0, hy - 0.2, hz + 0.06]], [0.028, 0.006], pale, { cap0: 'none', cap1: 'round' });
        look(0.078, hy + 0.03, hz + 0.06, 0.032 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null });
        if (t === 0) for (const sd of [-1, 1]) ball(sd * 0.05, hy + 0.115, hz - 0.04, 0.03, ac, G);
        else if (t === 1) for (const sd of [-1, 1]) { const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * 2.2; p.push([sd * (0.05 + 0.06 * i / 6), hy + 0.09 + Math.sin(a) * 0.26, hz - 0.05 - (1 - Math.cos(a)) * 0.24]); } tube(p, p.map((_, i) => 0.032 * (1 - i / 7.5)), ac, { emis: true, cap0: 'flat', cap1: 'round', segs: 6 }); }
        else { ring(0, hy + 0.42, hz - 0.1, 0.3, 0.3, 0.035, ac, G); for (const sd of [-1, 1]) tube([[sd * 0.05, hy + 0.09, hz - 0.05], [sd * 0.16, hy + 0.16, hz - 0.09], [sd * 0.27, hy + 0.3, hz - 0.1]], [0.035, 0.032, 0.03], ac, { emis: true, cap0: 'flat', cap1: 'round' }); grow(0, hy + 0.42, hz - 0.1, 0.09); tube([[0, hy - 0.1, hz + 0.06], [0, hy - 0.26, hz + 0.04]], [0.035, 0.008], pale, { cap0: 'none', cap1: 'round' }); }
        bone = 0;
        if (t < 2) grow(0, leg + 0.3 + t * 0.04, -L * 0.1, 0.055 + t * 0.015); else for (let i = 0; i < 3; i++) grow(0, leg + 0.34, -L * 0.3 + i * L * 0.22, 0.05);
        B(6, 'tail', [0, leg + 0.22, -L / 2]); tube([[0, leg + 0.22, -L / 2 + 0.02], [0, leg + 0.3, -L / 2 - 0.08]], [0.04, 0.02], bd, { cap0: 'none', cap1: 'round' }); ball(0, leg + 0.31, -L / 2 - 0.09, 0.04, ac, G); bone = 0;
      } else if (P === 'm_jerboa') { // a jerboa: a desert hopper made for a sixth of the weight, all hind leg, ear and tail
        kind = 'biped'; const hip = 0.3 + t * 0.2, by = hip + 0.02;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.12, hip, -0.08], { phase: sd < 0 ? 0 : Math.PI, len: hip });
          blob(sd * 0.12 - 0.07, hip - 0.1, -0.2, sd * 0.12 + 0.07, hip + 0.1, 0.02, 1, bd, { under: bl });
          tube([[sd * 0.13, hip - 0.04, -0.1], [sd * 0.14, hip * 0.45, -0.2 - t * 0.03], [sd * 0.13, 0.06, -0.06]], [0.05, 0.035, 0.03], bd, { cap0: 'none', cap1: 'round' });
          blob(sd * 0.13 - 0.045, 0, -0.1, sd * 0.13 + 0.045, 0.06, 0.2 + t * 0.05, 0.8, pale, { n: 2 }); }
        bone = 0; legLen = hip;
        blob(-0.15, by - 0.1, -0.22, 0.15, by + 0.26 + t * 0.05, 0.16, 1, bd, { under: bl, tap: [1, 0.8] });
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.1, by + 0.12, 0.12], { phase: sd < 0 ? 0 : Math.PI, side: sd }); tube([[sd * 0.1, by + 0.12, 0.12], [sd * 0.11, by + 0.03, 0.22]], [0.03, 0.022], bd, { cap0: 'round', cap1: 'round' }); ball(sd * 0.11, by + 0.02, 0.23, 0.03, pale, { n: 2 }); }
        const hy = by + 0.36 + t * 0.07, hz = 0.14; B(1, 'head', [0, hy - 0.08, hz - 0.04]);
        blob(-0.14, hy - 0.12, hz - 0.12, 0.14, hy + 0.12, hz + 0.14, 1, bd, { under: bl }); blob(-0.05, hy - 0.09, hz + 0.08, 0.05, hy - 0.0, hz + 0.2, 0.9, pale, { n: 3 }); ball(0, hy - 0.03, hz + 0.2, 0.022, '#e48aa0', { n: 2 });
        look(0.085, hy + 0.02, hz + 0.1, 0.05 + (t === 0 ? 0.012 : 0), { brow: t === 2 ? dk : null });
        for (const sd of [-1, 1]) { const e = 0.26 + t * 0.12;
          if (t < 2) plate([[sd * 0.06, hy + 0.08, hz - 0.04], [sd * 0.17, hy + 0.1 + e * 0.5, hz - 0.08], [sd * 0.12, hy + 0.1 + e, hz - 0.1], [sd * 0.03, hy + 0.1 + e * 0.5, hz - 0.06]], 0.025, bd, { edge: ac });
          else arc((u) => { const a = -0.5 + u * 2.6; return [sd * (0.1 + 0.18 * Math.sin(a)), hy + 0.36 - Math.cos(a) * 0.26, hz - 0.08]; }, 8, 0.05, ac, G); }
        const tb = [0, by, -0.2]; B(6, 'tail', tb); const tp = [tb, [0, by - 0.1, -0.42 - t * 0.06], [0, by + 0.12, -0.64 - t * 0.1], [0, by + 0.42 + t * 0.1, -0.6 - t * 0.1]]; tube(tp, [0.035, 0.028, 0.022, 0.018], bd, { cap0: 'none', cap1: 'round' }); const tt = tp[3];
        if (t === 0) ball(tt[0], tt[1], tt[2], 0.06, ac, G); else if (t === 1) { ball(tt[0], tt[1], tt[2], 0.07, pale, { n: 3 }); grow(tt[0], tt[1] + 0.08, tt[2], 0.06); } else { ball(tt[0], tt[1], tt[2], 0.1, pale, { n: 3 }); hring(tt[0], tt[1], tt[2], 0.17, 0.018, ac, G); grow(tt[0], tt[1] + 0.12, tt[2], 0.07); }
        bone = 0; if (t > 0) grow(0, by + 0.24 + t * 0.05, -0.12, 0.045 + t * 0.01);
      } else if (P === 'm_crab') { // a stone that got up: a pebble with a crater, then a crab under a crater shell, then a ray crater walking
        kind = 'quadruped'; const R = 0.22 + t * 0.07, hh = 0.22 + t * 0.1, y0 = 0.07 + t * 0.06, top = y0 + hh + 0.12, th = 0.04 + t * 0.012;
        for (const [sd, lz, bi, ph] of [[-1, R * 0.45, 2, 0], [1, R * 0.45, 3, Math.PI], [-1, -R * 0.45, 4, Math.PI], [1, -R * 0.45, 5, 0]]) { B(bi, 'leg', [sd * R * 0.7, y0 + 0.08, lz], { phase: ph, len: y0 + 0.08, amp: 0.35 });
          if (t === 0) tube([[sd * R * 0.6, y0 + 0.06, lz], [sd * R * 0.75, 0.03, lz]], [th, th * 0.8], dk, { cap0: 'round', cap1: 'round' });
          else { tube([[sd * R * 0.7, y0 + 0.1, lz], [sd * (R + 0.12), y0 + 0.16 + t * 0.04, lz], [sd * (R + 0.2), 0.03, lz + 0.03]], [th, th * 0.9, th * 0.6], hexMix(bd, dk, 0.4), { cap0: 'round', cap1: 'none' }); cone([sd * (R + 0.2), 0.07, lz + 0.03], [sd * 0.2, -1, 0.1], 0.08, th * 0.55, ac, G); } }
        bone = 0; legLen = y0 + 0.08;
        blob(-R, y0, -R, R, top, R, 1, rock, { under: bd, split: -0.35, tap: [1, 0.8] });
        hring(0, top - 0.015, 0, R * 0.42, R * 0.13, hexMix(rock, '#ffffff', 0.3)); blob(-R * 0.34, top - 0.07, -R * 0.34, R * 0.34, top - 0.005, R * 0.34, 1, t ? ac : dk, { emis: t > 0, n: 4 });
        for (let i = 0; i < 4 + t; i++) { const a = i * 2.4 + 0.6, yy = y0 + hh * (0.55 + 0.3 * ((i * 7) % 3) / 2); ball(Math.cos(a) * R * 0.86, yy, Math.sin(a) * R * 0.86 - 0.02, 0.03 + (i % 2) * 0.012, dk, { n: 2 }); }
        if (t === 0) { look(R * 0.4, y0 + hh * 0.5, R * 0.9, 0.033); grow(0, top + 0.01, 0, 0.05); }
        else { for (const sd of [-1, 1]) { tube([[sd * R * 0.4, y0 + hh * 0.6, R * 0.7], [sd * R * 0.5, top + 0.02, R * 0.92]], [0.03, 0.026], bd, { cap0: 'none', cap1: 'round' }); ball(sd * R * 0.5, top + 0.07, R * 0.9, 0.065, bd, { n: 3 }); }
          look(R * 0.5, top + 0.075, R * 0.92, 0.055, { brow: t === 2 ? dk : null });
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'arm', [sd * R * 0.75, y0 + 0.14, R * 0.5], { phase: sd < 0 ? 0 : Math.PI, side: sd }); const cx = sd * (R + 0.1), cz = R * 0.9 + t * 0.05, cy = y0 + 0.14, cr = 0.07 + t * 0.03;
            tube([[sd * R * 0.75, cy, R * 0.5], [sd * (R + 0.08), cy + 0.06, R * 0.7], [cx, cy, cz]], [th, th * 0.9, th], bd, { cap0: 'round', cap1: 'round' }); blob(cx - cr, cy - cr * 0.7, cz - cr * 0.5, cx + cr, cy + cr * 0.7, cz + cr * 1.5, 1, rock, { under: bd });
            cone([cx - sd * cr * 0.4, cy + cr * 0.2, cz + cr * 1.2], [-sd * 0.2, 0.1, 1], cr * 1.3, cr * 0.4, ac, G); cone([cx + sd * cr * 0.4, cy - cr * 0.1, cz + cr * 1.2], [sd * 0.1, 0, 1], cr * 1.1, cr * 0.35, pale); }
          bone = 0; grow(0, top + 0.01 + t * 0.02, 0, 0.055 + t * 0.03);
          if (t === 2) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; tube([[Math.cos(a) * R * 0.5, top - 0.02, Math.sin(a) * R * 0.5], [Math.cos(a) * R * 0.86, y0 + hh * 0.75, Math.sin(a) * R * 0.86], [Math.cos(a) * R * 1.0, y0 + hh * (0.3 + (i % 2) * 0.2), Math.sin(a) * R * 1.0]], [0.018, 0.014, 0.004], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'none' }); } }
      } else if (P === 'm_mochi') { // the rabbit in the moon: a soft rice cake with ears, that stands up, and at last takes the mallet
        if (t === 0) { kind = 'blob'; legLen = 0.1;
          blob(-0.26, 0, -0.24, 0.26, 0.36, 0.24, 1, bd, { under: bl, tap: [1.15, 0.8] });
          for (const sd of [-1, 1]) { tube([[sd * 0.09, 0.32, -0.02], [sd * 0.12, 0.5, -0.06]], [[0.05, 0.03], [0.035, 0.02]], bd, { cap0: 'none', cap1: 'round' }); ball(sd * 0.16, 0.16, 0.19, 0.035, hexMix(ac, bd, 0.5), { n: 2 }); }
          look(0.095, 0.21, 0.2, 0.055); smile(0.13, 0.235, 0.03); ball(0, 0.14, -0.24, 0.06, pale, { n: 2 }); grow(0, 0.4, 0.04, 0.045);
        } else { kind = 'biped'; const hip = t === 1 ? 0.16 : 0.3, top = hip + (t === 1 ? 0.36 : 0.46), hy = top + 0.13;
          leg2(hip, 0.1, 0.05, bd, pale, { toe: 2.8 });
          blob(-0.2, hip - 0.04, -0.17, 0.2, top + 0.03, 0.17, 1, bd, { under: bl, tap: [1.1, 0.82] });
          B(1, 'head', [0, top - 0.03, 0]); blob(-0.19, hy - 0.16, -0.16, 0.19, hy + 0.16, 0.17, 1, bd, { under: bl });
          look(0.09, hy + 0.01, 0.135, 0.05, { brow: t === 2 ? dk : null }); smile(hy - 0.08, 0.17, 0.028); for (const sd of [-1, 1]) ball(sd * 0.14, hy - 0.05, 0.12, 0.03, hexMix(ac, bd, 0.5), { n: 2 });
          for (const sd of [-1, 1]) { const e = t === 1 ? 0.3 : 0.46, lean = t === 2 && sd > 0 ? 0.16 : 0.04; tube([[sd * 0.09, hy + 0.12, -0.03], [sd * (0.1 + lean * 0.4), hy + 0.12 + e * 0.55, -0.06], [sd * (0.1 + lean), hy + 0.12 + e, -0.08 - (t === 2 && sd > 0 ? 0.1 : 0)]], [[0.045, 0.025], [0.055, 0.025], [0.03, 0.018]], bd, { cap0: 'none', cap1: 'round' });
            if (t === 2) ball(sd * (0.1 + lean), hy + 0.13 + e, -0.08 - (sd > 0 ? 0.1 : 0), 0.035, ac, G); }
          bone = 0; hring(0, top - 0.01, 0, 0.17, 0.04, pale); for (let i = 0; i < 5; i++) { const a = -1.0 + i * 0.5; ball(Math.sin(a) * 0.17, top - 0.05 - (i % 2) * 0.03, Math.cos(a) * 0.17, 0.035, pale, { n: 2 }); }
          arm2(top - 0.07, 0.19, 0.2 + t * 0.04, 0.042, bd, pale, { hand: t === 2 ? (sd, hx, hy2, hz) => { if (sd > 0) { tube([[hx, hy2 - 0.04, hz + 0.02], [hx + 0.03, hy2 + 0.46, hz + 0.1]], [0.022, 0.022], dk, { cap0: 'round', cap1: 'round' }); blob(hx - 0.1, hy2 + 0.4, hz - 0.08, hx + 0.16, hy2 + 0.6, hz + 0.28, 0.4, rock, { n: 3 }); ring(hx + 0.03, hy2 + 0.5, hz + 0.27, 0.07, 0.07, 0.016, ac, G); grow(hx + 0.03, hy2 + 0.62, hz + 0.1, 0.05); } } : null });
          B(6, 'tail', [0, hip + 0.1, -0.16]); if (t === 1) { tube([[0, hip + 0.1, -0.15], [0, hip + 0.2, -0.3]], [0.03, 0.03], dk, { cap0: 'none', cap1: 'round' }); blob(-0.06, hip + 0.16, -0.42, 0.06, hip + 0.3, -0.26, 0.5, rock, { n: 3 }); grow(0, hip + 0.33, -0.34, 0.04); } else ball(0, hip + 0.12, -0.19, 0.08, pale, { n: 3 }); bone = 0; }
      } else if (P === 'm_tarsier') { // a tarsier, the night's widest eyes: long glowing fingers, and at the end an eclipse worn behind the head
        kind = 'biped'; const hip = 0.16 + t * 0.14; leg2(hip, 0.08, 0.03 + t * 0.004, bd, pale, { toe: 3, digi: true });
        const top = hip + 0.26 + t * 0.1; blob(-0.12 - t * 0.01, hip - 0.03, -0.1, 0.12 + t * 0.01, top, 0.1, 1, bd, { under: bl, tap: [0.9, 1] });
        if (t === 2) tube([[0, top + 0.02, 0], [0, top - 0.14, 0]], [0.15, 0.21], dk, { cap0: 'none', cap1: 'none' });
        arm2(top - 0.05, 0.11, 0.2 + t * 0.07, 0.025, bd, pale, { out: 0.5, fwd: 0.3, hand: (sd, hx, hy2, hz) => { for (const a of [-0.5, 0, 0.5]) { tube([[hx, hy2, hz], [hx + sd * 0.02 + a * 0.05, hy2 - 0.03, hz + 0.09 + t * 0.02]], [0.012, 0.01], pale, { cap1: 'round' }); ball(hx + sd * 0.02 + a * 0.05, hy2 - 0.03, hz + 0.1 + t * 0.02, 0.022 + t * 0.004, ac, t > 0 ? G : { n: 2 }); } } });
        const hs = 1.15 - t * 0.12, hy = top + 0.15 * hs; B(1, 'head', [0, top, 0]);
        blob(-0.19 * hs, hy - 0.15 * hs, -0.14 * hs, 0.19 * hs, hy + 0.15 * hs, 0.15 * hs, 1, bd, { under: bl });
        look(0.095 * hs, hy + 0.01, 0.115 * hs, 0.085 * hs - t * 0.008, { glow: t === 2, brow: t === 2 ? dk : null }); ball(0, hy - 0.085 * hs, 0.145 * hs, 0.02, dk, { n: 2 });
        for (const sd of [-1, 1]) plate([[sd * 0.14 * hs, hy + 0.08 * hs, -0.02], [sd * (0.3 + t * 0.04) * hs, hy + (0.2 + t * 0.05) * hs, -0.05], [sd * 0.2 * hs, hy + 0.0 * hs, -0.04]], 0.02, bd, { edge: ac });
        if (t === 2) { blob(-0.3, hy - 0.24, -0.2, 0.3, hy + 0.36, -0.17, 1, '#0e0a1c', { n: 5 }); ring(0, hy + 0.06, -0.185, 0.31, 0.31, 0.022, ac, G); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([Math.cos(a) * 0.32, hy + 0.06 + Math.sin(a) * 0.32, -0.185], [Math.cos(a), Math.sin(a), 0], 0.1 + (i % 2) * 0.06, 0.03, ac, G); } }
        grow(0, t === 2 ? hy + 0.5 : hy + 0.16 * hs + 0.03, t === 2 ? -0.185 : 0, 0.05 + t * 0.012);
        B(6, 'tail', [0, hip, -0.09]); const tp = t === 0 ? [[0, hip, -0.09], [0, hip - 0.06, -0.26], [0, hip + 0.06, -0.36], [0, hip + 0.16, -0.28]] : [[0, hip, -0.09], [0, hip - 0.12, -0.34], [0, hip + 0.1, -0.56], [0, hip + 0.4 + t * 0.1, -0.5]];
        tube(tp, [0.022, 0.018, 0.016, 0.014], bd, { cap0: 'none', cap1: 'round' }); ball(tp[3][0], tp[3][1], tp[3][2], 0.035 + t * 0.012, ac, G); if (t === 2) hring(tp[3][0], tp[3][1], tp[3][2], 0.1, 0.012, ac, G); bone = 0;
      } else if (P === 'm_naut') { // after the diving bell spider, which carries its air with it: a soft thing in a bubble, then a walker, then a knight of the airless plain
        kind = 'biped'; const hip = 0.1 + t * 0.14; leg2(hip, 0.08 + t * 0.01, 0.035 + t * 0.006, dk, rock);
        const bub = (cx, cy, cz, r) => { ring(cx, cy, cz, r, r, 0.014, pale, G); const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283; p.push([cx, cy + Math.sin(a) * r, cz + Math.cos(a) * r]); } tube(p, p.map(() => 0.014), pale, { emis: true, cap0: 'none', cap1: 'none', segs: 5 }); hring(cx, cy - r * 0.86, cz, r * 0.5, 0.02, ac, G); arc((u) => { const a = 0.5 + u * 0.9; return [cx - Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78, cz + r * 0.5]; }, 5, 0.022, '#ffffff', G); };
        if (t === 0) { blob(-0.15, hip, -0.13, 0.15, hip + 0.32, 0.13, 1, bd, { under: bl, tap: [1.1, 0.8] }); look(0.07, hip + 0.19, 0.105, 0.05); smile(hip + 0.1, 0.13, 0.025); cone([0, hip + 0.3, 0], [0, 1, 0], 0.1, 0.03, ac, G); bub(0, hip + 0.18, 0, 0.27); grow(0, hip + 0.5, 0, 0.045); }
        else { const top = hip + 0.3 + t * 0.12; blob(-0.14 - t * 0.02, hip - 0.03, -0.11, 0.14 + t * 0.02, top, 0.11, 1, rock, { under: dk });
          hring(0, top - 0.02, 0, 0.13 + t * 0.02, 0.03, ac, G); blob(-0.1, hip + 0.08, -0.2, 0.1, top - 0.04, -0.09, 0.6, dk, { n: 3 }); grow(0, top, -0.17, 0.05);
          if (t === 2) { for (const sd of [-1, 1]) blob(sd * 0.2 - 0.08, top - 0.1, -0.08, sd * 0.2 + 0.08, top + 0.02, 0.08, 0.8, dk, { n: 3 }); plate([[-0.14, top - 0.08, -0.12], [0.14, top - 0.08, -0.12], [0.2, hip - 0.02, -0.22], [-0.2, hip - 0.02, -0.22]], 0.02, ac, { edge: pale }); }
          arm2(top - 0.06, 0.15 + t * 0.02, 0.2 + t * 0.07, 0.035, rock, dk, { hand: t === 2 ? (sd, hx, hy2, hz) => { if (sd > 0) { tube([[hx, hy2 - 0.3, hz + 0.03], [hx, hy2 + 0.5, hz + 0.03]], [0.016, 0.016], dk, { cap0: 'round', cap1: 'round' }); arc((u) => { const a = -1.2 + u * 3.6; return [hx + Math.cos(a) * 0.12, hy2 + 0.62 + Math.sin(a) * 0.12, hz + 0.03]; }, 8, 0.035, ac, G); } } : null });
          const hy = top + 0.15; B(1, 'head', [0, top, 0]); blob(-0.12, hy - 0.11, -0.1, 0.12, hy + 0.11, 0.1, 1, bd, { under: bl }); look(0.06, hy + 0.01, 0.085, 0.045, { brow: t === 2 ? dk : null }); cone([0, hy + 0.1, 0], [0, 1, 0], 0.08, 0.025, ac, G); bub(0, hy, 0, 0.2 + t * 0.01); bone = 0; }
      } else if (P === 'm_rille') { // a worm of the rilles, a string of moonstone beads: more beads each time, then it rears and wears rings
        kind = 'serpent'; const n = 5 + t * 3, r0 = 0.11 + t * 0.015, rise = t === 2 ? 0.5 : t === 1 ? 0.14 : 0; sway = { amp: 0.1 * s, freq: 2.6 / s, speed: 4, from: 0.15 * s }; legLen = 0.3;
        let z = 0.3; const hy = r0 * 1.25 + rise;
        for (let i = 1; i < n; i++) { const u = i / (n - 1), r = r0 * (1 - u * 0.55), y = r + rise * Math.pow(Math.max(0, 1 - u * 2.4), 1.5), x = Math.sin(u * 5.5) * 0.09 * u; z -= r * 1.55 * (rise && u < 0.42 ? 0.7 : 1);
          ball(x, y, z, r, i % 2 ? rock : bd, { under: bl });
          if (t > 0 && i % 3 === 0) { if (t === 2) hring(x, y, z, r * 1.55, 0.014, ac, G); else hring(x, y, z, r * 1.03, 0.02, dk); }
          if (i % 2 === 0 && i < n - 1) grow(x, y + r * 0.9, z, r * 0.45); }
        B(1, 'head', [0, hy, 0.24]); ball(0, hy, 0.3, r0 * 1.25, bd, { under: bl }); look(r0 * 0.6, hy + r0 * 0.25, 0.3 + r0 * 1.0, r0 * 0.4 + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null });
        if (t > 0) for (const sd of [-1, 1]) arc((u) => { const a = u * 2.0; return [sd * (r0 * 0.7 + Math.sin(a) * 0.1), hy - r0 * 0.5, 0.3 + r0 * 0.9 + (1 - Math.cos(a)) * 0.1 - u * 0.02]; }, 6, 0.03, ac, G);
        if (t === 2) arc((u) => { const a = -0.3 + u * 3.74; return [Math.cos(a) * 0.17, hy + r0 * 1.3 + Math.sin(a) * 0.17, 0.28]; }, 9, 0.04, ac, G); else cone([0, hy + r0 * 1.1, 0.3], [0, 1, -0.2], 0.07 + t * 0.03, 0.025, ac, G);
        bone = 0;
      } else if (P === 'm_comet') { // a comet: a tadpole of ice, then a head of rock trailing two tails, then the serpent that swallows the sun
        kind = 'serpent'; hover = 0.18 + t * 0.1; legLen = 0.3; sway = { amp: 0.09 * s, freq: 3 / s, speed: 5, from: 0.05 * s };
        const ice = hexMix(ac, '#ffffff', 0.55), hr = 0.15 + t * 0.02, hy = t === 2 ? 0.95 : 0.3, hz = t === 2 ? 0.2 : 0.16;
        if (t === 0) { tube([[0, 0.3, 0.06], [0.04, 0.31, -0.22], [-0.03, 0.28, -0.5]], [0.12, 0.07, 0.006], ac, { emis: true, cap0: 'none', cap1: 'none' }); for (const sd of [-1, 1]) plate([[sd * 0.1, 0.3, 0.02], [sd * 0.22, 0.34, -0.1], [sd * 0.1, 0.28, -0.12]], 0.015, ice); }
        else if (t === 1) { tube([[0, 0.3, 0.06], [0.06, 0.32, -0.3], [-0.06, 0.3, -0.62], [0, 0.3, -0.9]], [0.13, 0.11, 0.08, 0.04], bd, { cap0: 'none', cap1: 'round', segs: 10 });
          tube([[0, 0.3, -0.85], [0.12, 0.42, -1.15], [0.34, 0.6, -1.4]], [[0.06, 0.03], [0.09, 0.03], [0.004, 0.004]], pale, { cap0: 'none', cap1: 'none' }); tube([[0, 0.3, -0.85], [-0.02, 0.28, -1.2], [-0.04, 0.26, -1.6]], [0.03, 0.02, 0.003], ac, { emis: true, cap0: 'none', cap1: 'none' });
          for (let i = 0; i < 3; i++) grow(0, 0.42, -0.2 - i * 0.24, 0.045); }
        else { tube([[0, 0.9, 0.1], [0, 0.72, -0.12], [0.08, 0.36, -0.3], [-0.08, 0.3, -0.7], [0, 0.32, -1.05]], [0.15, 0.15, 0.13, 0.09, 0.04], bd, { cap0: 'none', cap1: 'round', segs: 10 });
          tube([[0, 0.32, -1.0], [0.16, 0.5, -1.35], [0.44, 0.8, -1.6]], [[0.07, 0.03], [0.11, 0.03], [0.004, 0.004]], pale, { cap0: 'none', cap1: 'none' }); tube([[0, 0.32, -1.0], [-0.04, 0.3, -1.4], [-0.08, 0.26, -1.9]], [0.035, 0.022, 0.003], ac, { emis: true, cap0: 'none', cap1: 'none' });
          for (let i = 0; i < 4; i++) grow(0, i < 1 ? 0.8 : 0.46, -0.1 - i * 0.26, 0.05); }
        B(1, 'head', [0, hy, hz - 0.1]); ball(0, hy, hz, hr, t === 0 ? ice : bd, { under: bl });
        if (t > 0) { blob(-hr * 0.95, hy + hr * 0.1, hz - hr * 1.05, hr * 0.95, hy + hr * 1.05, hz + hr * 0.5, 1, rock, { n: 4 }); for (const sd of [-1, 1]) cone([sd * hr * 0.6, hy + hr * 0.7, hz - hr * 0.3], [sd * 0.5, 1, -0.6], 0.14 + t * 0.05, 0.04, rock); }
        look(hr * 0.5, hy + hr * 0.12, hz + hr * 0.8, hr * 0.3 + (t === 0 ? 0.012 : 0), { glow: t > 0, brow: t === 2 ? dk : null });
        if (t === 2) { blob(-hr * 0.7, hy - hr * 0.95, hz + hr * 0.3, hr * 0.7, hy - hr * 0.6, hz + hr * 1.7, 0.8, bd, { under: bl }); blob(-hr * 0.7, hy - hr * 0.2, hz + hr * 0.6, hr * 0.7, hy + hr * 0.15, hz + hr * 1.7, 0.8, rock, { n: 3 });
          ball(0, hy - hr * 0.42, hz + hr * 1.75, hr * 0.5, '#ffd86a', G); ball(hr * 0.16, hy - hr * 0.36, hz + hr * 1.95, hr * 0.42, '#120a22', { n: 4 });
          for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.6; cone([Math.sin(a) * hr * 0.8, hy + Math.cos(a) * hr * 0.8, hz - hr * 0.5], [Math.sin(a), Math.cos(a), -0.8], 0.2, 0.04, ac, G); } }
        bone = 0;
      } else if (P === 'm_moth') { // the luna moth: a fat grub, then the pale moth with tailed wings, then an empress carrying moons on them
        if (t === 0) { kind = 'quadruped';
          for (const [sd, lz, bi, ph] of [[-1, 0.02, 2, 0], [1, 0.02, 3, Math.PI], [-1, -0.26, 4, Math.PI], [1, -0.26, 5, 0]]) { B(bi, 'leg', [sd * 0.1, 0.1, lz], { phase: ph, len: 0.1, amp: 0.3 }); for (const dz of [-0.06, 0.06]) tube([[sd * 0.1, 0.1, lz + dz], [sd * 0.13, 0.02, lz + dz]], [0.03, 0.022], dk, { cap0: 'round', cap1: 'round' }); }
          bone = 0; legLen = 0.1;
          for (let i = 0; i < 5; i++) { const z = -0.36 + i * 0.11, y = 0.2 + (i > 3 ? 0.06 : 0); ball(0, y, z, 0.13 - Math.abs(i - 2) * 0.012, i % 2 ? bd : hexMix(bd, pale, 0.5), { under: bl }); for (const sd of [-1, 1]) ball(sd * 0.125, y + 0.03, z, 0.025, ac, G); }
          B(1, 'head', [0, 0.3, 0.12]); ball(0, 0.3, 0.18, 0.135, bd, { under: bl }); look(0.065, 0.32, 0.285, 0.036); smile(0.25, 0.315, 0.022); for (const sd of [-1, 1]) { tube([[sd * 0.05, 0.42, 0.18], [sd * 0.09, 0.5, 0.2]], [0.014, 0.01], dk, { cap1: 'round' }); ball(sd * 0.09, 0.51, 0.2, 0.025, ac, G); }
          bone = 0; cone([0, 0.3, -0.4], [0, 1, -0.5], 0.14, 0.035, ac, G); grow(0, 0.36, -0.18, 0.045);
        } else { kind = 'bird'; flyer = true; hover = 0.3 + (t - 1) * 0.15; legLen = 0.3; const k = t === 1 ? 1 : 1.3, by = 0.5;
          ball(0, by, 0.04, 0.13 * k, pale, { under: bl }); tube([[0, by - 0.02, -0.02], [0, by - 0.12, -0.2 * k], [0, by - 0.26 * k, -0.3 * k]], [0.1 * k, 0.085 * k, 0.03], bd, { cap0: 'none', cap1: 'round' });
          for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; ball(Math.cos(a) * 0.13 * k, by + 0.06 + Math.sin(a) * 0.02, 0.1 + Math.sin(a) * 0.08 * k, 0.05 * k, pale, { n: 2 }); }
          B(1, 'head', [0, by + 0.06, 0.12]); ball(0, by + 0.1 * k, 0.2 * k, 0.1 * k, bd, { under: bl }); look(0.055 * k, by + 0.11 * k, 0.275 * k, 0.045 * k, { brow: t === 2 ? dk : null });
          for (const sd of [-1, 1]) { const a0 = [sd * 0.04 * k, by + 0.18 * k, 0.2 * k], a1 = [sd * 0.2 * k, by + 0.42 * k, 0.26 * k]; tube([a0, a1], [0.012, 0.008], dk, { cap1: 'round' }); for (let i = 1; i <= 4; i++) { const u = i / 5, p = [a0[0] + (a1[0] - a0[0]) * u, a0[1] + (a1[1] - a0[1]) * u, a0[2] + (a1[2] - a0[2]) * u]; for (const q of [-1, 1]) cone(p, [q * 0.8 + sd * 0.2, 0.3, 0], 0.07 * k * (1 - u * 0.4), 0.012, ac, G); } }
          bone = 0;
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.08, by + 0.02, 0.04], { side: sd, fold: -0.5 });
            plate([[sd * 0.08, by + 0.06, 0.08], [sd * 0.4 * k, by + 0.6 * k, 0.1], [sd * 0.74 * k, by + 0.68 * k, 0.02], [sd * 0.72 * k, by + 0.3 * k, -0.04], [sd * 0.24 * k, by + 0.02, 0.0]], 0.022, hexMix(bd, ac, 0.3), { edge: dk });
            plate([[sd * 0.08, by, -0.02], [sd * 0.52 * k, by + 0.2 * k, -0.06], [sd * 0.52 * k, by - 0.14 * k, -0.14], [sd * 0.22 * k, by - 0.2 * k, -0.1]], 0.022, hexMix(bd, pale, 0.5), { edge: dk });
            tube([[sd * 0.08, by + 0.07, 0.09], [sd * 0.4 * k, by + 0.61 * k, 0.11], [sd * 0.74 * k, by + 0.69 * k, 0.03]], [0.024, 0.02, 0.01], dk, { cap0: 'round', cap1: 'round', segs: 5 });
            if (t === 1) tube([[sd * 0.46, by - 0.12, -0.13], [sd * 0.42, by - 0.34, -0.16], [sd * 0.5, by - 0.5, -0.18]], [[0.035, 0.012], [0.025, 0.01], [0.004, 0.004]], pale, { cap0: 'none', cap1: 'none' });
            else arc((u) => { const a = 0.4 + u * 2.6; return [sd * (0.5 * k + Math.sin(a) * 0.16), by - 0.16 * k - u * 0.5, -0.15]; }, 8, 0.04, ac, G);
            const ex = sd * 0.52 * k, ey = by + 0.44 * k, ez = 0.085; ball(ex, ey, ez, 0.06 * k, t === 2 ? pale : ac, t === 2 ? { n: 3 } : G); ball(ex + sd * 0.012 * k, ey, ez + 0.03, 0.04 * k, dk, { n: 3 }); if (t === 2) ball(ex + sd * 0.04 * k, ey + 0.01, ez + 0.04, 0.034 * k, pale, G);
            ball(sd * 0.38 * k, by + 0.02 * k, -0.07, 0.035 * k, ac, G); }
          bone = 0; grow(0, by + 0.16 * k, -0.02, 0.045 * k);
          if (t === 2) arc((u) => { const a = -0.3 + u * 3.74; return [Math.cos(a) * 0.13, by + 0.4 + Math.sin(a) * 0.13, 0.22]; }, 8, 0.03, ac, G); }
      } else if (P === 'm_sickle') { // a swift cut to the shape of the new moon: a chick with a curl of a crest, a boomerang of a bird, then two crescents flying as one
        kind = 'bird';
        if (t === 0) { flyer = false; hover = 0; for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.07, 0.14, 0], { phase: sd < 0 ? 0 : Math.PI, len: 0.14 }); tube([[sd * 0.07, 0.16, 0], [sd * 0.07, 0.03, 0.01]], [0.022, 0.018], dk, { cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0, 0.5]) tube([[sd * 0.07, 0.03, 0.01], [sd * 0.07 + a * 0.06, 0.015, 0.09]], [0.014, 0.008], dk, { cap1: 'round' }); }
          bone = 0; legLen = 0.14; ball(0, 0.3, 0, 0.17, bd, { under: bl });
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.14, 0.34, 0], { side: sd, fold: -0.2 }); plate([[sd * 0.13, 0.38, 0.06], [sd * 0.24, 0.3, 0.0], [sd * 0.2, 0.2, -0.1], [sd * 0.13, 0.26, -0.04]], 0.025, hexMix(bd, dk, 0.3), { edge: ac }); }
          B(1, 'head', [0, 0.42, 0.06]); ball(0, 0.5, 0.1, 0.14, bd, { under: bl }); look(0.07, 0.52, 0.205, 0.05); cone([0, 0.47, 0.22], [0, -0.2, 1], 0.08, 0.035, '#f0c070');
          arc((u) => { const a = 0.2 + u * 2.4; return [0, 0.66 + Math.sin(a) * 0.1, 0.02 - Math.cos(a) * 0.1 - 0.06]; }, 7, 0.032, ac, G); bone = 0;
          arc((u) => { const a = u * 2.2; return [0, 0.26 + Math.sin(a) * 0.14, -0.16 - (1 - Math.cos(a)) * 0.1]; }, 6, 0.03, ac, G); grow(0, 0.44, -0.1, 0.04);
        } else { flyer = true; hover = 0.3 + (t - 1) * 0.12; legLen = 0.3; const k = t === 1 ? 1 : 1.25, by = 0.52;
          blob(-0.11 * k, by - 0.1 * k, -0.24 * k, 0.11 * k, by + 0.1 * k, 0.2 * k, 1, bd, { under: bl });
          B(1, 'head', [0, by + 0.04, 0.16 * k]); ball(0, by + 0.08 * k, 0.26 * k, 0.1 * k, bd, { under: bl }); look(0.052 * k, by + 0.1 * k, 0.335 * k, 0.04 * k, { brow: dk }); cone([0, by + 0.05 * k, 0.34 * k], [0, -0.1, 1], 0.13 * k, 0.03 * k, '#f0c070');
          if (t === 2) arc((u) => { const a = 0.1 + u * 2.6; return [0, by + 0.3 * k + Math.sin(a) * 0.16, 0.2 * k - Math.cos(a) * 0.16 - 0.1]; }, 8, 0.04, ac, G);
          bone = 0;
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.09 * k, by + 0.04, 0.02], { side: sd, fold: -0.25 }); const S = 1.0 * k;
            plate([[sd * 0.09 * k, by + 0.05, 0.12 * k], [sd * 0.5 * S, by + 0.24, 0.2 * k], [sd * 0.86 * S, by + 0.38, 0.0], [sd * 1.02 * S, by + 0.44, -0.36 * k], [sd * 0.8 * S, by + 0.32, -0.16 * k], [sd * 0.45 * S, by + 0.16, -0.12 * k], [sd * 0.09 * k, by + 0.0, -0.12 * k]], 0.025, hexMix(bd, dk, 0.35), { edge: pale });
            tube([[sd * 0.09 * k, by + 0.06, 0.12 * k], [sd * 0.5 * S, by + 0.25, 0.2 * k], [sd * 0.86 * S, by + 0.39, 0.0], [sd * 1.02 * S, by + 0.45, -0.36 * k]], [0.03, 0.028, 0.022, 0.006], ac, { emis: true, cap0: 'round', cap1: 'none', segs: 5 });
            if (t === 2) { plate([[sd * 0.09 * k, by - 0.02, -0.06], [sd * 0.4 * S, by - 0.1, -0.1], [sd * 0.62 * S, by - 0.22, -0.42 * k], [sd * 0.36 * S, by - 0.14, -0.26 * k], [sd * 0.09 * k, by - 0.06, -0.2 * k]], 0.022, hexMix(bd, dk, 0.5), { edge: ac }); tube([[sd * 0.09 * k, by - 0.01, -0.06], [sd * 0.4 * S, by - 0.09, -0.1], [sd * 0.62 * S, by - 0.21, -0.42 * k]], [0.02, 0.018, 0.005], ac, { emis: true, cap0: 'round', cap1: 'none', segs: 5 }); } }
          bone = 0; B(6, 'tail', [0, by, -0.22 * k]);
          for (const sd of [-1, 1]) { if (t === 1) cone([sd * 0.04, by, -0.22], [sd * 0.3, 0, -1], 0.3, 0.04, hexMix(bd, dk, 0.4)); else arc((u) => { const a = u * 2.3; return [sd * (0.05 + Math.sin(a) * 0.2), by + 0.02, -0.26 * k - u * 0.6]; }, 8, 0.04, ac, G); }
          bone = 0; grow(0, by + 0.12 * k, -0.06, 0.045 * k); }
      } else if (P === 'm_moonlet') { // a little moon with a face, going through its phases: new, half, full, and by then it has moons of its own
        kind = 'floater'; flyer = true; hover = 0.3 + t * 0.05; legLen = 0.4; const r = 0.24 + t * 0.05, cy = 0.5 + t * 0.06, lit = hexMix(pale, ac, 0.15), drk = hexMix(dk, '#0a0818', 0.15);
        phaseOrb(0, cy, 0, r, lit, drk, t === 0 ? 0.62 : t === 1 ? 0.05 : -2); core(-r, cy - r, -r, r, cy + r, r);
        for (const [a, b2, k] of [[0.9, 0.5, 0.15], [-0.7, -0.3, 0.12], [0.3, -0.7, 0.1], [2.4, 0.2, 0.13], [-2.2, 0.5, 0.1]]) { const x = Math.cos(b2) * Math.sin(a), y = Math.sin(b2), z2 = Math.cos(b2) * Math.cos(a); if (z2 > 0.75 && Math.abs(y) < 0.4) continue; blob(x * r * 0.94 - r * k, cy + y * r * 0.94 - r * k, z2 * r * 0.94 - r * k, x * r * 0.94 + r * k, cy + y * r * 0.94 + r * k, z2 * r * 0.94 + r * k, 1, (t === 2 || (t === 1 && y * 0.85 - x * 0.5 > 0.05)) ? hexMix(lit, dk, 0.3) : hexMix(drk, '#000000', 0.3), { n: 3 }); }
        look(r * 0.36, cy + r * 0.1, r * 0.96, r * 0.22, { glow: t < 2, brow: t === 2 ? dk : null }); smile(cy - r * 0.3, r * 0.99, r * 0.12);
        if (t === 0) grow(0, cy + r + 0.05, 0, 0.045);
        else { B(6, 'spin', [0, cy, 0], { speed: 1.1 }); const m = t === 1 ? 1 : 3; for (let i = 0; i < m; i++) { const a = i / m * 6.283; grow(Math.cos(a) * r * 1.75, cy + (i - 1) * 0.06, Math.sin(a) * r * 1.75, 0.06 + t * 0.01); } bone = 0;
          if (t === 1) cone([0, cy + r, 0], [0, 1, 0], 0.1, 0.03, ac, G);
          else { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; cone([Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, -r * 0.3], [Math.cos(a), Math.sin(a), -0.15], r * (0.55 + (i % 2) * 0.3), 0.04, ac, G); } arc((u) => { const a = -0.2 + u * 3.54; return [Math.cos(a) * r * 0.5, cy + r + 0.1 + Math.sin(a) * r * 0.5, 0]; }, 9, 0.04, ac, G); } }
      } else if (P === 'm_jelly') { // the moon jelly, which wears four rings on its bell: here it swims in the low sky
        kind = 'floater'; flyer = true; hover = 0.3 + t * 0.08; legLen = 0.4; const R = 0.2 + t * 0.08, y0 = t === 0 ? 0.36 : 0.46 + t * 0.06, top = y0 + (t === 0 ? 0.22 : 0.3 + t * 0.06);
        blob(-R, y0, -R, R, top, R, 1, bd, { under: bl, tap: t === 0 ? [1.1, 0.7] : [1.12, 0.62] });
        if (t > 0) { blob(-R * 0.8, y0 - 0.04, -R * 0.8, R * 0.8, y0 + 0.1, R * 0.8, 1, pale, { n: 4 }); ball(0, y0 + 0.02, 0, R * 0.34, ac, G); }
        for (const [qx, qz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) hring(qx * R * 0.3, top - R * 0.16, qz * R * 0.3, R * 0.2, 0.012 + t * 0.003, ac, G);
        const nl = t === 0 ? 8 : 12; for (let i = 0; i < nl; i++) { const a = i / nl * 6.283 + 0.26; if (t === 0) ball(Math.cos(a) * R * 1.02, y0 + 0.03, Math.sin(a) * R * 1.02, 0.03, pale, { n: 2 }); else tube([[Math.cos(a) * R * 1.05, y0 + 0.03, Math.sin(a) * R * 1.05], [Math.cos(a) * R * 1.1, y0 - 0.1 - (i % 2) * 0.05, Math.sin(a) * R * 1.1]], [0.016, 0.004], pale, { cap0: 'round', cap1: 'none', segs: 4 }); }
        look(R * 0.36, y0 + (top - y0) * 0.42, R * 1.0, 0.036 + t * 0.01, { brow: t === 2 ? dk : null }); smile(y0 + (top - y0) * 0.2, R * 1.1, 0.022);
        const na = 4, len = t === 0 ? 0.16 : 0.42 + (t - 1) * 0.3;
        for (let i = 0; i < na; i++) { const a = i / na * 6.283 + 0.78, ax = Math.cos(a) * R * 0.4, az = Math.sin(a) * R * 0.4, p = []; for (let j = 0; j <= 5; j++) { const u = j / 5; p.push([ax + Math.sin(u * 5 + i) * 0.04, y0 - u * len, az + Math.cos(u * 4 + i) * 0.04]); }
          tube(p, p.map((_, j) => [0.03 * (1 - j / 7), 0.012]), t === 0 ? pale : hexMix(pale, ac, 0.3), { cap0: 'none', cap1: 'round', segs: 6 }); const e = p[5];
          if (t === 2) arc((u) => { const b2 = u * 3.0 - 1.5; return [e[0] + Math.cos(b2) * 0.07, e[1] - 0.04 + Math.sin(b2) * 0.07, e[2]]; }, 6, 0.028, ac, G); else if (t === 1) ball(e[0], e[1], e[2], 0.03, ac, G); }
        if (t === 2) { for (const sd of [-1, 1]) arc((u) => { const a = u * 2.2; return [sd * (R * 0.9 + Math.sin(a) * 0.22), y0 + 0.1 + (1 - Math.cos(a)) * 0.34, 0]; }, 8, 0.045, ac, G);
          B(6, 'spin', [0, y0, 0], { speed: 0.9 }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; grow(Math.cos(a) * R * 1.7, top + 0.02, Math.sin(a) * R * 1.7, 0.055); } bone = 0; }
        else grow(0, top + 0.03, 0, 0.045 + t * 0.012);
      }
      /* ---- more of the Moon's own ---- */
      const loopM = (c0, u, v, ru, rv, th, col, o) => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, ca = Math.cos(a) * ru, sa = Math.sin(a) * rv; p.push([c0[0] + u[0] * ca + v[0] * sa, c0[1] + u[1] * ca + v[1] * sa, c0[2] + u[2] * ca + v[2] * sa]); } tube(p, p.map(() => th), col, Object.assign({ cap0: 'none', cap1: 'none', segs: 6 }, o || {})); };
      if (P === 'm_calf') { // the mooncalf, and the cow that jumped over the moon: a calf with a moon on its brow, crescent horns, then a bull that carries the moon in them
        kind = 'quadruped'; const leg = 0.26 + t * 0.1, L = 0.6 + t * 0.14, w = 0.19 + t * 0.03;
        leg4(leg, w * 0.7, L * 0.34, -L * 0.34, 0.055 + t * 0.008, bd, dk, { toe: 1.5 });
        blob(-w, leg - 0.05, -L / 2, w, leg + 0.34 + t * 0.05, L / 2, 1, bd, { under: bl });
        for (let i = 0; i < 4 + t * 2; i++) { const sd = i % 2 ? 1 : -1; ball(sd * w * 0.93, leg + 0.1 + ((i * 5) % 3) * 0.08, -L * 0.32 + i * L * 0.64 / (3 + t * 2), 0.028 + (i % 3) * 0.008, ac, G); }
        const hy = leg + 0.36 + t * 0.08, hz = L / 2 + 0.1; B(1, 'head', [0, hy - 0.04, L / 2 - 0.02]);
        blob(-0.15, hy - 0.13, hz - 0.14, 0.15, hy + 0.13, hz + 0.12, 1, bd, { under: bl }); blob(-0.1, hy - 0.16, hz + 0.03, 0.1, hy - 0.02, hz + 0.2, 0.9, pale, { n: 3 }); for (const sd of [-1, 1]) { ball(sd * 0.04, hy - 0.07, hz + 0.2, 0.016, dk, { n: 1 }); plate([[sd * 0.13, hy + 0.05, hz - 0.06], [sd * 0.3, hy + 0.02, hz - 0.1], [sd * 0.14, hy - 0.03, hz - 0.08]], 0.025, bd, { edge: pale }); }
        look(0.095, hy + 0.035, hz + 0.075, 0.034 + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null });
        if (t === 0) ball(0, hy + 0.1, hz + 0.08, 0.035, ac, G);
        else if (t === 1) { for (const sd of [-1, 1]) arc((u) => { const a = u * 1.7; return [sd * (0.1 + Math.sin(a) * 0.16), hy + 0.1 + (1 - Math.cos(a)) * 0.2, hz - 0.04]; }, 7, 0.04, ac, G); ball(0, hy - 0.2, hz + 0.02, 0.045, ac, G); }
        else { arc((u) => { const a = Math.PI + 0.3 + u * (Math.PI - 0.6); return [Math.cos(a) * 0.36, hy + 0.42 + Math.sin(a) * 0.32, hz - 0.05]; }, 12, 0.07, ac, G); ball(0, hy + 0.36, hz - 0.05, 0.11, pale, { n: 4 }); grow(0, hy + 0.52, hz - 0.05, 0.05); ball(0, hy - 0.2, hz + 0.02, 0.05, ac, G); }
        bone = 0; if (t < 2) grow(0, leg + 0.36 + t * 0.05, -L * 0.1, 0.05 + t * 0.012);
        B(6, 'tail', [0, leg + 0.26, -L / 2]); tube([[0, leg + 0.26, -L / 2 + 0.02], [0, leg + 0.1, -L / 2 - 0.08], [0, leg - 0.08, -L / 2 - 0.06]], [0.025, 0.02, 0.015], bd, { cap0: 'none', cap1: 'round' }); ball(0, leg - 0.1, -L / 2 - 0.06, 0.04, ac, G); bone = 0;
      } else if (P === 'm_isopod') { // a giant isopod of the cold dark: a rolled pill, then a plated crawler, then a tank whose plates are cratered
        if (t === 0) { kind = 'blob'; legLen = 0.1; ball(0, 0.24, 0, 0.24, bd, { under: bl }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.11, r = Math.sqrt(Math.max(0.001, 0.0576 - x * x)) + 0.006; loopM([x, 0.24, 0], [0, 1, 0], [0, 0, 1], r, r, 0.012, dk); }
          look(0.075, 0.27, 0.215, 0.04); for (const sd of [-1, 1]) { tube([[sd * 0.05, 0.4, 0.14], [sd * 0.1, 0.52, 0.2]], [0.012, 0.008], dk, { cap1: 'round' }); ball(sd * 0.1, 0.53, 0.2, 0.022, ac, G); } grow(0, 0.5, -0.04, 0.045); }
        else { kind = 'quadruped'; const L = 0.62 + (t - 1) * 0.2, w = 0.2 + (t - 1) * 0.05, y0 = 0.08, h = 0.24 + (t - 1) * 0.08, n = 5 + t;
          leg4(0.1, w * 0.8, L * 0.3, -L * 0.3, 0.03, dk, dk, { splay: 0.4, toe: 1.6, knee: 0 }); core(-w * 0.9, y0, -L / 2, w * 0.9, y0 + h * 0.95, L / 2);
          for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * L / n, k = 0.7 + 0.3 * Math.sin((i + 0.5) / n * Math.PI); blob(-w * k, y0, z - L / n * 0.66, w * k, y0 + h * k, z + L / n * 0.66, 0.9, i % 2 ? bd : rock, { under: bl, n: 4 });
            if (t === 2) { hring(0, y0 + h * k + 0.002, z, 0.05, 0.014, pale); for (const sd of [-1, 1]) cone([sd * w * k * 0.95, y0 + h * k * 0.4, z], [sd, 0.2, 0], 0.09, 0.03, ac, G); } }
          const hz = L / 2; B(1, 'head', [0, y0 + 0.1, hz - 0.06]); blob(-w * 0.7, y0, hz - 0.08, w * 0.7, y0 + h * 0.62, hz + 0.12, 0.9, rock, { under: bl, n: 3 }); look(w * 0.36, y0 + h * 0.36, hz + 0.1, 0.034, { brow: t === 2 ? dk : null });
          for (const sd of [-1, 1]) { arc((u) => { const a = u * 1.5; return [sd * (0.06 + Math.sin(a) * 0.22), y0 + h * 0.5 + (1 - Math.cos(a)) * 0.1, hz + 0.1 + Math.sin(a) * 0.14]; }, 6, 0.016, dk); ball(sd * 0.28, y0 + h * 0.5 + 0.09, hz + 0.24, 0.028, ac, G); }
          bone = 0; B(6, 'tail', [0, y0 + 0.08, -L / 2]); for (const sd of [-1, 1]) plate([[sd * 0.02, y0 + 0.08, -L / 2 + 0.02], [sd * 0.16, y0 + 0.1, -L / 2 - 0.16], [sd * 0.03, y0 + 0.06, -L / 2 - 0.2]], 0.02, bd, { edge: ac }); bone = 0;
          grow(0, y0 + h + 0.03, 0, 0.05); if (t === 2) { grow(0, y0 + h * 0.9, L * 0.26, 0.04); grow(0, y0 + h * 0.9, -L * 0.26, 0.04); } }
      } else if (P === 'm_geode') { // a plain moon rock with something bright inside: a crack, then the stone opens, then it wears its crystals as a crown
        kind = 'blob'; legLen = 0.1; const k = 1 + t * 0.14, cr = hexMix(ac, bd, 0.45);
        if (t === 0) { blob(-0.22, 0, -0.2, 0.22, 0.4, 0.2, 1, rock, { under: dk }); tube([[-0.13, 0.31, 0.15], [-0.04, 0.24, 0.195], [0.03, 0.3, 0.19], [0.13, 0.21, 0.15]], [0.012, 0.016, 0.016, 0.01], ac, { emis: true, segs: 4 }); look(0.085, 0.14, 0.185, 0.04); grow(0, 0.42, 0, 0.04); }
        else { blob(-0.26 * k, 0, -0.26 * k, 0.26 * k, 0.5 * k, 0.08 * k, 1, rock, { under: dk }); blob(-0.2 * k, 0.05, -0.06 * k, 0.2 * k, 0.44 * k, 0.15 * k, 0.5, cr, { n: 2 });
          for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2, c = Math.cos(a), sn = Math.sin(a); cone([c * 0.2 * k, 0.25 * k + sn * 0.19 * k, 0.06 * k], [c * 0.7, sn * 0.7, 0.7], (0.1 + (i % 2) * 0.05) * k, 0.035, ac, { emis: true, segs: 4 }); }
          look(0.08 * k, 0.27 * k, 0.155 * k, 0.042); smile(0.17 * k, 0.165 * k, 0.025);
          if (t === 2) { for (const sd of [-1, 1]) blob(sd * 0.3 * k - 0.07, 0, -0.12, sd * 0.3 * k + 0.07, 0.36 * k, 0.12, 1, rock, { under: dk }); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.075 * k; cone([x, 0.48 * k, -0.06], [x * 0.8, 1, -0.1], (0.3 - Math.abs(i - 3) * 0.05) * k, 0.045, i % 2 ? pale : ac, { emis: true, segs: 4 }); }
            B(6, 'spin', [0, 0.3 * k, 0], { speed: 1.2 }); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; cone([Math.cos(a) * 0.5, 0.3 * k + (i % 2) * 0.1, Math.sin(a) * 0.5], [0, 1, 0], 0.12, 0.035, ac, { emis: true, segs: 4 }); } bone = 0; }
          else grow(0, 0.53 * k, -0.1, 0.045); }
      } else if (P === 'm_dozer') { // the sheep you count at night: a drowsy lamb, a sleepwalker in a nightcap, then the shepherd of dreams
        kind = 'biped'; const hip = 0.14 + t * 0.1, top = hip + 0.34 + t * 0.06, hy = top + 0.08, cap = hexMix(dk, ac, 0.35); leg2(hip, 0.08, 0.035, dk, dk);
        blob(-0.18, hip - 0.02, -0.16, 0.18, top, 0.16, 1, pale, { n: 5 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, y = hip + 0.06 + (i % 3) * 0.1; ball(Math.cos(a) * 0.17, y, Math.sin(a) * 0.15, 0.085, pale, { n: 3 }); if (t === 2 && i % 2 === 0) ball(Math.cos(a) * 0.25, y + 0.02, Math.sin(a) * 0.22, 0.022, ac, G); }
        arm2(top - 0.1, 0.17, 0.16 + t * 0.04, 0.03, dk, dk, { out: t === 1 ? 0.05 : 0.3, fwd: t === 1 ? 0.95 : 0.2, hand: t === 2 ? (sd, hx, hy2, hz) => { if (sd > 0) { tube([[hx, hy2 - 0.26, hz + 0.02], [hx, hy2 + 0.5, hz + 0.02]], [0.016, 0.016], rock, { cap0: 'round', cap1: 'round' }); arc((u) => { const a = u * 3.6; return [hx - 0.09 + Math.cos(a) * 0.09, hy2 + 0.5 + Math.sin(a) * 0.09, hz + 0.02]; }, 8, 0.028, ac, G); } } : null });
        B(1, 'head', [0, top - 0.02, 0]); blob(-0.11, hy - 0.1, -0.06, 0.11, hy + 0.1, 0.14, 1, bd, { under: bl }); for (const sd of [-1, 1]) { ball(sd * 0.07, hy + 0.1, 0.0, 0.07, pale, { n: 3 }); plate([[sd * 0.1, hy + 0.03, 0.0], [sd * 0.24, hy - 0.03, -0.02], [sd * 0.11, hy - 0.04, 0.0]], 0.02, bd, { edge: pale }); }
        ball(0, hy + 0.12, 0.03, 0.075, pale, { n: 3 }); look(0.06, hy + 0.0, 0.115, 0.03, { brow: dk }); ball(0, hy - 0.05, 0.14, 0.018, dk, { n: 2 });
        if (t === 0) grow(0, hy + 0.22, 0, 0.04); else { tube([[0, hy + 0.12, 0.0], [0.07, hy + 0.3, -0.05], [0.2, hy + 0.24 - (t - 1) * 0.04, -0.12]], [0.11, 0.065, 0.02], cap, { cap0: 'none', cap1: 'round' }); hring(0, hy + 0.13, 0.0, 0.115, 0.022, pale); grow(0.22, hy + 0.22 - (t - 1) * 0.04, -0.13, 0.045 + t * 0.008); }
        bone = 0; ball(0, hip + 0.08, -0.2, 0.06, pale, { n: 3 });
      } else if (P === 'm_fiddler') { // the fiddler crab, which lives by the tide the Moon pulls: one claw grows and grows, into a crescent
        kind = 'biped'; const hip = 0.12 + t * 0.06, W = 0.2 + t * 0.03, sy = hip + 0.22 + t * 0.03; leg2(hip, 0.12 + t * 0.02, 0.03, rock, dk, { toe: 1.6 });
        for (const sd of [-1, 1]) tube([[sd * 0.14, hip + 0.04, -0.08], [sd * (W + 0.07), hip + 0.1, -0.12], [sd * (W + 0.11), 0.03, -0.14]], [0.026, 0.02, 0.01], rock, { cap0: 'round', cap1: 'round' });
        blob(-W, hip, -0.14, W, sy, 0.14, 1, bd, { under: bl, tap: [0.85, 1] }); if (t > 0) { hring(0, sy - 0.02, 0, 0.12, 0.012, ac, G); if (t === 2) hring(0, sy - 0.008, 0, 0.065, 0.012, ac, G); }
        for (const sd of [-1, 1]) { tube([[sd * 0.07, sy - 0.04, 0.09], [sd * 0.075, sy + 0.12 + t * 0.03, 0.1]], [0.018, 0.016], rock, { cap1: 'round' }); ball(sd * 0.075, sy + 0.14 + t * 0.03, 0.095, 0.045, bd, { n: 3 }); }
        look(0.075, sy + 0.145 + t * 0.03, 0.122, 0.034, { brow: t === 2 ? dk : null }); smile(hip + 0.09, 0.142, 0.03);
        B(2, 'arm', [-W * 0.8, hip + 0.1, 0.08], { phase: 0, side: -1 }); tube([[-W * 0.8, hip + 0.1, 0.08], [-W - 0.06, hip + 0.1, 0.2]], [0.028, 0.024], rock, { cap0: 'round', cap1: 'round' }); for (const q of [-1, 1]) cone([-W - 0.06, hip + 0.1 + q * 0.015, 0.2], [-0.2, q * 0.3, 1], 0.08, 0.022, pale);
        B(3, 'arm', [W * 0.8, hip + 0.12, 0.08], { phase: Math.PI, side: 1 }); const cr = t === 0 ? 0.07 : t === 1 ? 0.17 : 0.27, cx = W + 0.08 + cr * 0.3, cyc = hip + 0.16 + cr * 0.7, cz = 0.2;
        tube([[W * 0.8, hip + 0.12, 0.08], [W + 0.05, hip + 0.12, 0.17], [cx - cr * 0.6, cyc - cr * 0.75, cz]], [0.03, 0.03, 0.035 + cr * 0.1], rock, { cap0: 'round', cap1: 'round' });
        arc((u) => { const a = 3.6 + u * 4.3; return [cx + Math.cos(a) * cr, cyc + Math.sin(a) * cr, cz]; }, 10, 0.03 + cr * 0.22, t > 0 ? ac : rock, t > 0 ? G : null); if (t > 0) grow(cx + cr * 0.2, cyc, cz, 0.035 + t * 0.01);
        bone = 0; if (t === 0) grow(0, sy + 0.03, -0.04, 0.04);
      } else if (P === 'm_snail') { // the moon snail, round as its name: the shell is a small moon, and the spiral on it lights up
        kind = 'serpent'; sway = null; legLen = 0.2; const r = 0.2 + t * 0.06, cy = 0.3 + t * 0.06, cz = -0.08, sh = hexMix(pale, ac, 0.2), ez = 0.33 + t * 0.04, ey = 0.35 + t * 0.07;
        blob(-0.11 - t * 0.02, 0, -0.3 - t * 0.06, 0.11 + t * 0.02, 0.12, 0.3 + t * 0.04, 1, bd, { under: bl });
        ball(0, cy, cz, r, sh, { under: bd });
        for (const sd of [-1, 1]) { const p = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 11, rr = r * 0.78 * (1 - i / 26); p.push([sd * Math.sqrt(Math.max(0.0004, r * r - rr * rr)) * 1.0, cy + Math.sin(a) * rr, cz + Math.cos(a) * rr]); } tube(p, p.map(() => 0.013), t > 0 ? ac : rock, { emis: t > 0, segs: 4, cap0: 'round', cap1: 'round' }); }
        if (t > 0) cone([0, cy + r * 0.75, cz - r * 0.45], [0, 1, -0.6], r * (t === 2 ? 1.3 : 0.6), r * 0.4, sh, { segs: 8 });
        if (t === 2) arc((u) => { const a = -0.3 + u * 3.74; return [Math.cos(a) * 0.1, cy + r * 1.9 + Math.sin(a) * 0.1, cz - r * 1.1]; }, 8, 0.03, ac, G); else grow(0, cy + r + 0.02, cz + 0.04, 0.045);
        B(1, 'head', [0, 0.1, 0.22]); ball(0, 0.14 + t * 0.02, 0.28 + t * 0.04, 0.1 + t * 0.01, bd, { under: bl }); smile(0.1 + t * 0.02, 0.385 + t * 0.05, 0.025);
        for (const sd of [-1, 1]) { tube([[sd * 0.05, 0.2 + t * 0.02, 0.3 + t * 0.04], [sd * 0.07, ey - 0.02, ez - 0.01]], [0.02, 0.016], bd, { cap1: 'round' }); ball(sd * 0.07, ey, ez - 0.005, 0.048, bd, { n: 3 }); }
        look(0.07, ey + 0.005, ez + 0.025, 0.036, { glow: t === 2, brow: t === 2 ? dk : null }); bone = 0;
      } else if (P === 'm_bow') { // the moonbow, the pale rainbow the Moon makes: a striped wriggler, a half arch, then the whole bow standing on two clouds
        kind = 'serpent'; sway = null; hover = 0.06 + t * 0.06; legLen = 0.3; const c1 = rgb(ac), c2 = rgb(pale), c3 = rgb(bd), p = [], rr = [];
        if (t === 0) { p.push([0, 0.14, 0.2], [0.06, 0.24, 0.02], [-0.06, 0.14, -0.2], [0, 0.1, -0.42]); rr.push(0.09, 0.09, 0.07, 0.02); }
        else { const A = t === 1 ? 2.3 : Math.PI, R = t === 1 ? 0.5 : 0.75, N = 12; for (let i = 0; i <= N; i++) { const a = i / N * A; p.push([0, 0.2 + Math.sin(a) * R, 0.5 * Math.cos(a) * (t === 1 ? 0.8 : 1.1)]); rr.push(0.1 - (t === 1 ? 0.07 : 0.02) * i / N); } }
        tube(p, rr, bd, { cap0: 'round', cap1: 'round', segs: 12, shade: (q, nx, ny) => ny > 0.45 ? c1 : ny > -0.25 ? c2 : c3 });
        const h0 = p[0]; B(1, 'head', [0, h0[1], h0[2] - 0.04]); ball(0, h0[1] + 0.03, h0[2] + 0.05, 0.125 + t * 0.012, pale, { under: bl }); look(0.065, h0[1] + 0.06, h0[2] + 0.15 + t * 0.01, 0.038 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(h0[1] - 0.02, h0[2] + 0.172 + t * 0.012, 0.025); bone = 0;
        if (t === 2) for (const e of [p[0], p[p.length - 1]]) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(Math.cos(a) * 0.13, e[1] - 0.1 + (i % 2) * 0.05, e[2] + Math.sin(a) * 0.12 - (e === p[0] ? 0.08 : 0), 0.09, pale, { n: 3 }); }
        const m = p[Math.floor(p.length / 2)]; grow(0, m[1] + 0.1, m[2], 0.045 + t * 0.01);
      } else if (P === 'm_nightjar') { // the nightjar, a bird of dusk with a mouth like a purse: wide-eyed chick, long-winged hunter, then one that trails two moons on wires
        kind = 'bird';
        if (t === 0) { flyer = false; hover = 0; for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.07, 0.07, 0], { phase: sd < 0 ? 0 : Math.PI, len: 0.07 }); tube([[sd * 0.07, 0.08, 0], [sd * 0.08, 0.02, 0.05]], [0.02, 0.014], dk, { cap0: 'round', cap1: 'round' }); } bone = 0; legLen = 0.07;
          blob(-0.2, 0.04, -0.2, 0.2, 0.34, 0.2, 1, bd, { under: bl }); for (let i = 0; i < 6; i++) ball(Math.cos(i * 2.1) * 0.15, 0.3, Math.sin(i * 2.1) * 0.12 - 0.03, 0.035, rock, { n: 2 });
          look(0.085, 0.24, 0.165, 0.055, { brow: dk }); tube([[-0.1, 0.15, 0.18], [0, 0.12, 0.2], [0.1, 0.15, 0.18]], [0.01, 0.014, 0.01], dk, { segs: 4, cap0: 'round', cap1: 'round' }); cone([0, 0.17, 0.2], [0, -0.3, 1], 0.04, 0.02, dk);
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.18, 0.2, 0], { side: sd, fold: -0.2 }); plate([[sd * 0.18, 0.26, 0.06], [sd * 0.28, 0.2, -0.02], [sd * 0.2, 0.12, -0.12]], 0.025, rock, { edge: pale }); } bone = 0; grow(0, 0.38, -0.02, 0.04); }
        else { flyer = true; hover = 0.3 + (t - 1) * 0.1; legLen = 0.3; const k = t === 1 ? 1 : 1.22, by = 0.5, wc = hexMix(bd, dk, 0.35);
          blob(-0.12 * k, by - 0.1 * k, -0.26 * k, 0.12 * k, by + 0.1 * k, 0.2 * k, 1, bd, { under: bl });
          B(1, 'head', [0, by + 0.04, 0.14 * k]); blob(-0.135 * k, by - 0.03, 0.1 * k, 0.135 * k, by + 0.17 * k, 0.34 * k, 1, bd, { under: bl }); look(0.075 * k, by + 0.09 * k, 0.3 * k, 0.046 * k, { brow: dk }); cone([0, by + 0.03 * k, 0.335 * k], [0, -0.3, 1], 0.05, 0.022, dk);
          for (const sd of [-1, 1]) for (const q of [0, 1]) tube([[sd * 0.05 * k, by + 0.03 * k, 0.33 * k], [sd * (0.14 + q * 0.04) * k, by + (0.0 - q * 0.03) * k, 0.4 * k]], [0.006, 0.004], dk, { segs: 3 });
          bone = 0;
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.1 * k, by + 0.04, 0.02], { side: sd, fold: -0.25 }); plate([[sd * 0.1 * k, by + 0.05, 0.12 * k], [sd * 0.5 * k, by + 0.3, 0.16 * k], [sd * 0.95 * k, by + 0.5, -0.1 * k], [sd * 0.6 * k, by + 0.26, -0.2 * k], [sd * 0.1 * k, by, -0.14 * k]], 0.025, wc, { edge: pale }); ball(sd * 0.7 * k, by + 0.39, -0.02, 0.05 * k, ac, G); ball(sd * 0.42 * k, by + 0.25, 0.02, 0.03 * k, pale, { n: 2 }); }
          bone = 0; B(6, 'tail', [0, by, -0.24 * k]); plate([[0, by + 0.02, -0.22 * k], [0.12 * k, by + 0.02, -0.5 * k], [-0.12 * k, by + 0.02, -0.5 * k]], 0.02, wc, { edge: pale });
          if (t === 2) for (const sd of [-1, 1]) { const e = [sd * 0.2, by - 0.1, -1.0]; tube([[sd * 0.04, by, -0.3], [sd * 0.14, by - 0.04, -0.66], e], [0.008, 0.006, 0.006], dk, { segs: 4 }); ball(e[0], e[1], e[2], 0.075, pale, { n: 4 }); ball(e[0] + sd * 0.03, e[1] + 0.01, e[2] + 0.02, 0.066, dk, { n: 4 }); }
          bone = 0; grow(0, by + 0.13 * k, -0.06, 0.045 * k); }
      } else if (P === 'm_firefly') { // the firefly: a glow-worm on the ground, a small flier with a lamp, then a lantern bearer whose light is a moon of its own
        if (t === 0) { kind = 'quadruped'; leg4(0.07, 0.1, 0.14, -0.14, 0.02, dk, dk, { splay: 0.5, toe: 1.4, knee: 0 });
          for (let i = 0; i < 6; i++) { const z = 0.2 - i * 0.1, w = 0.13 - Math.abs(i - 2) * 0.012; blob(-w, 0.05, z - 0.07, w, 0.2, z + 0.07, 0.8, i >= 4 ? ac : i % 2 ? rock : bd, { n: 3, emis: i >= 4 }); }
          B(1, 'head', [0, 0.12, 0.22]); ball(0, 0.14, 0.3, 0.085, dk, { n: 3 }); look(0.05, 0.16, 0.365, 0.036); for (const sd of [-1, 1]) tube([[sd * 0.03, 0.2, 0.33], [sd * 0.09, 0.28, 0.42]], [0.008, 0.006], dk, { segs: 3 }); bone = 0; grow(0, 0.24, 0.02, 0.04); }
        else { kind = 'bird'; flyer = true; hover = 0.3 + (t - 1) * 0.1; legLen = 0.3; const k = t === 1 ? 1 : 1.25, by = 0.5, lr = (0.12 + (t - 1) * 0.06);
          ball(0, by, 0.02, 0.11 * k, dk, { n: 4 }); tube([[0, by - 0.02, -0.04], [0, by - 0.12 * k, -0.2 * k], [0, by - 0.3 * k, -0.3 * k]], [0.09 * k, lr, lr * 0.75], ac, { emis: true, cap0: 'none', cap1: 'round', segs: 10 });
          for (let i = 0; i < 2 + (t - 1); i++) hring(0, by - 0.1 * k - i * 0.08 * k, -0.17 * k - i * 0.055 * k, lr * 0.98, 0.012, dk);
          if (t === 2) { hring(0, by - 0.24 * k, -0.27 * k, lr * 1.5, 0.014, pale, G); }
          for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1, z = i < 2 ? 0.04 : -0.04; tube([[sd * 0.06 * k, by - 0.08 * k, z], [sd * 0.14 * k, by - 0.18 * k, z + 0.03], [sd * 0.12 * k, by - 0.3 * k, z + 0.06]], [0.012, 0.01, 0.006], dk, { segs: 4 }); }
          B(1, 'head', [0, by + 0.04, 0.08 * k]); ball(0, by + 0.05 * k, 0.15 * k, 0.085 * k, bd, { under: bl }); look(0.048 * k, by + 0.065 * k, 0.215 * k, 0.036 * k, { brow: t === 2 ? dk : null });
          for (const sd of [-1, 1]) { if (t === 1) { tube([[sd * 0.03, by + 0.12, 0.16], [sd * 0.1, by + 0.26, 0.24]], [0.008, 0.006], dk, { segs: 3 }); ball(sd * 0.1, by + 0.27, 0.24, 0.02, ac, G); } else arc((u) => { const a = u * 2.2; return [sd * (0.04 + Math.sin(a) * 0.14), by + 0.14 + (1 - Math.cos(a)) * 0.16, 0.2]; }, 7, 0.022, ac, G); }
          bone = 0;
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.07 * k, by + 0.06, 0], { side: sd, fold: -0.3 }); plate([[sd * 0.06 * k, by + 0.08, 0.06], [sd * 0.36 * k, by + 0.4 * k, 0.0], [sd * 0.46 * k, by + 0.36 * k, -0.24 * k], [sd * 0.12 * k, by + 0.06, -0.2 * k]], 0.03, bd, { edge: rock }); plate([[sd * 0.07 * k, by + 0.05, 0.02], [sd * 0.56 * k, by + 0.24 * k, -0.06], [sd * 0.62 * k, by + 0.14 * k, -0.4 * k], [sd * 0.14 * k, by + 0.02, -0.3 * k]], 0.012, pale, G); }
          bone = 0; grow(0, by + 0.14 * k, 0.0, 0.04 * k); }
      } else if (P === 'm_tide') { // a drop of the sea the Moon lifted: a droplet, a swell with its ring, then a standing crown of water reaching for a small moon
        kind = 'floater'; flyer = true; hover = 0.25; legLen = 0.4; const r = 0.17 + t * 0.03, cy = 0.4 + t * 0.05, h = t === 2 ? 0.34 : 0;
        if (h) tube([[0, cy - 0.06, 0], [0, cy + h * 0.5, 0], [0, cy + h, 0]], [r * 1.05, r * 0.8, r * 0.55], bd, { cap0: 'round', cap1: 'round', segs: 12 });
        ball(0, cy, 0, r, bd, { under: bl }); cone([0, cy + h + r * 0.6, 0], [0.1, 1, 0], r * 1.3, r * 0.62, bd, { segs: 8 }); ball(-r * 0.4, cy + r * 0.4, r * 0.75, r * 0.14, '#ffffff', G);
        look(r * 0.4, cy + 0.02, r * 0.9, 0.04 + t * 0.004, { brow: t === 2 ? dk : null }); smile(cy - r * 0.42, r * 0.93, 0.025);
        if (t >= 1) { hring(0, cy - r * 0.7, 0, r * 1.5, 0.022, pale); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; ball(Math.cos(a) * r * 1.9, cy - r * 0.5 + (i % 2) * 0.08, Math.sin(a) * r * 1.9, 0.035, ac, { n: 3 }); } }
        if (t === 2) { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; cone([Math.cos(a) * r * 1.3, cy - r * 0.7, Math.sin(a) * r * 1.3], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5], 0.22, 0.05, bd); ball(Math.cos(a) * r * 1.3 + Math.cos(a) * 0.1, cy - r * 0.7 + 0.22, Math.sin(a) * r * 1.3 + Math.sin(a) * 0.1, 0.03, pale, { n: 2 }); }
          const my = cy + h + r * 2.4; tube([[0, cy + h + r * 1.8, 0], [0, my - 0.1, 0]], [0.006, 0.006], ac, { emis: true, segs: 3 }); phaseOrb(0, my, 0, 0.1, pale, hexMix(dk, '#0a0818', 0.2), 0.05); grow(0, my + 0.13, 0, 0.04); }
        else grow(0, cy + r * 1.95, 0, 0.04 + t * 0.008);
      } else if (P === 'm_urchin') { // a sea urchin that took to orbit: a few spines, then feelers and dishes, then a spined satellite with wings to catch the sun
        kind = 'floater'; flyer = true; hover = 0.3; legLen = 0.4; const r = 0.16 + t * 0.04, cy = 0.5 + t * 0.04, n = 8 + t * 8;
        ball(0, cy, 0, r, bd, { under: bl });
        for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), a = i * 2.4, x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > 0.55 && Math.abs(y) < 0.55) continue; cone([x * r * 0.9, cy + y * r * 0.9, z * r * 0.9], [x, y, z], r * (0.8 + (i % 3) * 0.2), r * 0.16, i % 2 ? rock : dk); if (t > 0 && i % 3 === 0) ball(x * r * (1.85 + (i % 3) * 0.2), cy + y * r * (1.85 + (i % 3) * 0.2), z * r * 1.85, 0.022, ac, G); }
        look(r * 0.4, cy + r * 0.1, r * 0.92, r * 0.24, { brow: t === 2 ? dk : null }); smile(cy - r * 0.35, r * 0.96, 0.02);
        if (t >= 1) for (const sd of [-1, 1]) { tube([[sd * r * 0.5, cy + r * 0.7, 0], [sd * r * 1.1, cy + r * 1.5, 0.02]], [0.012, 0.01], dk, { segs: 4 }); blob(sd * r * 1.1 - 0.07, cy + r * 1.5 - 0.02, -0.05, sd * r * 1.1 + 0.07, cy + r * 1.5 + 0.04, 0.09, 1, pale, { n: 3 }); ball(sd * r * 1.1, cy + r * 1.5 + 0.05, 0.03, 0.02, ac, G); }
        if (t === 2) { for (const sd of [-1, 1]) { tube([[sd * r, cy, 0], [sd * (r + 0.14), cy, 0]], [0.014, 0.014], dk, { segs: 4 }); plate([[sd * (r + 0.14), cy + 0.12, -0.1], [sd * (r + 0.5), cy + 0.16, -0.1], [sd * (r + 0.5), cy - 0.12, -0.1], [sd * (r + 0.14), cy - 0.1, -0.1]], 0.015, hexMix(dk, ac, 0.3), { edge: pale }); for (let j = 1; j < 4; j++) tube([[sd * (r + 0.14 + j * 0.09), cy + 0.13, -0.085], [sd * (r + 0.14 + j * 0.09), cy - 0.11, -0.085]], [0.005, 0.005], ac, { emis: true, segs: 3 }); }
          B(6, 'spin', [0, cy, 0], { speed: 1.2 }); hring(0, cy - 0.02, 0, r * 2.6, 0.012, pale, G); grow(r * 2.6, cy, 0, 0.05); bone = 0; }
        else grow(0, cy + r * (t ? 2.0 : 1.9), -0.02, 0.04);
      }
      /* ---- the Lost World: the old beasts, each grown with its element ---- */
      if (P === 'd_trike') { // the three-horned face: a hatchling with a frill bud, one nose horn, then the full shield and three horns
        const leg = 0.2 + t * 0.08, L = 0.7 + t * 0.16, w = 0.24 + t * 0.04, k = 1 + t * 0.15;
        leg4(leg, w * 0.72, L * 0.3, -L * 0.32, 0.07 + t * 0.01, hexMix(bd, dk, 0.25), dk, { toe: 1.6 });
        blob(-w, leg - 0.06, -L / 2, w, leg + 0.42 + t * 0.06, L / 2, 1, bd, { under: bl });
        for (let i = 0; i < 1 + t; i++) grow(0, leg + 0.44 + t * 0.06, -L * 0.25 + i * L * 0.25, 0.05 + t * 0.008);
        B(6, 'tail', [0, leg + 0.2, -L / 2]); tube([[0, leg + 0.2, -L / 2 + 0.04], [0, leg + 0.14, -L / 2 - 0.22], [0, leg + 0.04, -L / 2 - 0.42 - t * 0.06]], [0.13, 0.08, 0.01], bd, { cap0: 'none', cap1: 'round' }); bone = 0;
        const hy = leg + 0.26 + t * 0.03, hz = L / 2 + 0.14, fr = 0.2 + t * 0.14, fc = hexMix(bd, ac, 0.35), pts = []; B(1, 'head', [0, hy, L / 2 - 0.02]);
        for (let i = 0; i <= 10; i++) { const a = (-0.15 + i / 10 * 1.3) * Math.PI; pts.push([Math.cos(a) * fr * 1.1, hy + 0.04 + Math.sin(a) * fr, hz - 0.17]); } plate(pts, 0.035, fc, { edge: dk });
        if (t > 0) for (const sd of [-1, 1]) { ball(sd * fr * 0.5, hy + 0.04 + fr * 0.5, hz - 0.14, fr * 0.2, ac, G); ball(sd * fr * 0.5, hy + 0.04 + fr * 0.5, hz - 0.125, fr * 0.1, dk, { n: 2 }); }
        if (t === 2) { for (let i = 1; i < 10; i++) { const a = (-0.15 + i / 10 * 1.3) * Math.PI; cone([Math.cos(a) * fr * 1.1, hy + 0.04 + Math.sin(a) * fr, hz - 0.17], [Math.cos(a), Math.sin(a), -0.2], 0.09, 0.03, pale); } grow(0, hy + 0.1 + fr, hz - 0.17, 0.05); }
        blob(-0.17 * k, hy - 0.15 * k, hz - 0.14, 0.17 * k, hy + 0.15 * k, hz + 0.2 * k, 1, bd, { under: bl }); blob(-0.085 * k, hy - 0.17 * k, hz + 0.13 * k, 0.085 * k, hy - 0.01, hz + 0.34 * k, 0.8, rock, { n: 3 }); cone([0, hy - 0.1 * k, hz + 0.33 * k], [0, -1, 0.5], 0.07, 0.035, rock);
        look(0.135 * k, hy + 0.05 * k, hz + 0.1 * k, 0.034 + (t === 0 ? 0.012 : 0), { brow: t === 2 ? dk : null });
        cone([0, hy + 0.0, hz + 0.26 * k], [0, 1, 0.5], t === 0 ? 0.06 : 0.16 + t * 0.03, 0.04, pale);
        if (t === 2) for (const sd of [-1, 1]) curl([sd * 0.1 * k, hy + 0.13 * k, hz + 0.04], [sd * 0.25, 0.6, 1], 0.46, 0.045, pale, [0, 0.5, 0]);
        bone = 0;
      } else if (P === 'd_anky') { // the armoured one: a knobbly youngster, then spikes and a club, then a fortress with a hammer for a tail
        const leg = 0.14 + t * 0.04, L = 0.7 + t * 0.16, w = 0.3 + t * 0.05, top = leg + 0.3 + t * 0.04;
        leg4(leg, w * 0.75, L * 0.3, -L * 0.3, 0.07, rock, dk, { toe: 1.5 });
        blob(-w, leg - 0.05, -L / 2, w, top, L / 2, 1, bd, { under: bl, tap: [1.1, 0.85] });
        const nr = 4 + t; for (let i = 0; i < nr; i++) for (let j = -2; j <= 2; j++) { const z = -L * 0.4 + i * L * 0.8 / (nr - 1), x = j * w * 0.36, q = Math.sqrt(Math.max(0.05, 1 - Math.pow(x / w, 2) * 0.9 - Math.pow(z / (L / 2), 2) * 0.5)), y = leg + 0.12 + (top - leg - 0.12) * q;
          if (t === 0) ball(x, y, z, 0.04, rock, { n: 2 }); else cone([x, y - 0.02, z], [j * 0.25, 1, -0.1], 0.07 + t * 0.03 + (j === 0 ? 0.03 : 0), 0.04, j === 0 ? ac : rock, j === 0 ? G : null);
          if (t === 2 && Math.abs(j) === 2) cone([x * 1.25, leg + 0.1, z], [j, 0.2, 0], 0.16, 0.045, pale); }
        const hy = leg + 0.1, hz = L / 2 + 0.1; B(1, 'head', [0, hy, L / 2 - 0.04]); blob(-0.17, hy - 0.1, hz - 0.12, 0.17, hy + 0.1, hz + 0.16, 0.9, bd, { under: bl, tap: [1, 0.85] }); blob(-0.09, hy - 0.11, hz + 0.1, 0.09, hy, hz + 0.22, 0.8, rock, { n: 3 });
        for (const sd of [-1, 1]) { cone([sd * 0.14, hy + 0.07, hz - 0.08], [sd, 0.6, -0.4], 0.08 + t * 0.03, 0.035, pale); cone([sd * 0.15, hy - 0.05, hz - 0.04], [sd, -0.2, -0.3], 0.07 + t * 0.02, 0.03, pale); }
        look(0.11, hy + 0.035, hz + 0.09, 0.03 + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null }); bone = 0;
        const tb = [0, leg + 0.14, -L / 2 + 0.03], te = [0, leg + 0.1, -L / 2 - 0.46 - t * 0.1]; B(6, 'tail', tb); tube([tb, [0, leg + 0.12, -L / 2 - 0.24], te], [0.11, 0.07, t === 0 ? 0.01 : 0.05], bd, { cap0: 'none', cap1: 'round' });
        if (t > 0) { for (const sd of [-1, 1]) blob(sd * 0.07 - 0.08 - t * 0.02, te[1] - 0.07, te[2] - 0.12, sd * 0.07 + 0.08 + t * 0.02, te[1] + 0.07 + t * 0.02, te[2] + 0.06, 1, rock, { n: 3 }); if (t === 2) { loopM(te, [1, 0, 0], [0, 1, 0], 0.17, 0.1, 0.014, ac, G); grow(0, te[1] + 0.12, te[2] - 0.03, 0.05); } }
        bone = 0; if (t < 2) grow(0, top + 0.03, 0, 0.045 + t * 0.01);
      } else if (P === 'd_stego') { // the roofed one: bumps along the spine, then plates, then a full sail of them and four spikes on the tail
        const leg = 0.24 + t * 0.1, L = 0.7 + t * 0.16, w = 0.2 + t * 0.03, top = leg + 0.4 + t * 0.08, pc = hexMix(bd, ac, 0.55);
        leg4(leg, w * 0.72, L * 0.28, -L * 0.3, 0.065 + t * 0.008, hexMix(bd, dk, 0.25), dk, { toe: 1.5 });
        blob(-w, leg - 0.04, -L / 2, w, top, L / 2, 1, bd, { under: bl });
        const np = t === 0 ? 4 : t === 1 ? 7 : 9; for (let i = 0; i < np; i++) { const u = i / (np - 1), z = L * 0.42 - u * (L * 0.84 + 0.3), hgt = (t === 0 ? 0.06 : 0.14 + t * 0.07) * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) + 0.03, y = (u < 0.74 ? top - 0.02 - Math.pow(u - 0.4, 2) * 0.5 : top - 0.1 - (u - 0.74) * 0.6), x = t === 0 ? 0 : (i % 2 ? 0.05 : -0.05);
          if (t === 0) ball(0, y, z, 0.05, pc, { n: 2 }); else { plate([[x, y - 0.03, z + 0.07 + t * 0.01], [x * 1.6, y + hgt * 0.6, z + 0.09 + t * 0.015], [x * 2, y + hgt, z], [x * 1.6, y + hgt * 0.6, z - 0.09 - t * 0.015], [x, y - 0.03, z - 0.07 - t * 0.01]], 0.022, pc, { edge: ac }); if (t === 2) ball(x * 1.7, y + hgt * 0.55, z, 0.03, ac, G); } }
        const tb = [0, leg + 0.24, -L / 2 + 0.04], te = [0, leg + 0.1, -L / 2 - 0.5 - t * 0.1]; B(6, 'tail', tb); tube([tb, [0, leg + 0.18, -L / 2 - 0.24], te], [0.12, 0.07, 0.02], bd, { cap0: 'none', cap1: 'round' });
        if (t > 0) for (const sd of [-1, 1]) for (let j = 0; j < t; j++) cone([0, te[1] + 0.02, te[2] + 0.06 + j * 0.1], [sd, 0.8, -0.5], 0.17 + t * 0.03, 0.03, pale); if (t === 2) grow(0, te[1] + 0.05, te[2] - 0.04, 0.045); bone = 0;
        const hy = leg + 0.02 + t * 0.02, hz = L / 2 + 0.2; tube([[0, leg + 0.2, L / 2 - 0.08], [0, hy + 0.04, hz - 0.1]], [0.11, 0.075], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy, hz - 0.1]); blob(-0.085, hy - 0.07, hz - 0.1, 0.085, hy + 0.08, hz + 0.08, 1, bd, { under: bl }); blob(-0.05, hy - 0.08, hz + 0.02, 0.05, hy + 0.0, hz + 0.18, 0.85, rock, { n: 3 }); look(0.065, hy + 0.03, hz + 0.04, 0.028 + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null }); bone = 0;
        if (t === 0) grow(0, top + 0.03, -L * 0.3, 0.04);
      } else if (P === 'd_bronto') { // the thunder lizard: a short-necked hatchling, then the long neck, then a tower of a beast with its element along its back
        const leg = 0.3 + t * 0.14, L = 0.7 + t * 0.14, w = 0.22 + t * 0.04, top = leg + 0.42 + t * 0.06, nl = t === 0 ? 0.32 : t === 1 ? 0.75 : 1.15, by = top - 0.16;
        leg4(leg, w * 0.7, L * 0.3, -L * 0.3, 0.08 + t * 0.012, bd, dk, { toe: 1.4 });
        blob(-w, leg - 0.06, -L / 2, w, top, L / 2, 1, bd, { under: bl }); for (let i = 0; i < 4 + t; i++) for (const sd of [-1, 1]) ball(sd * w * 0.93, leg + 0.14 + ((i * 3) % 2) * 0.1, -L * 0.34 + i * L * 0.68 / (3 + t), 0.03 + (i % 2) * 0.012, pale, { n: 2 });
        for (let i = 0; i < t + 1; i++) grow(0, top + 0.02, -L * 0.28 + i * L * 0.22, 0.05 + t * 0.006);
        const np = [[0, by, L / 2 - 0.12], [0, by + nl * 0.5, L / 2 + nl * 0.22], [0, by + nl * 0.92, L / 2 + nl * 0.42], [0, by + nl, L / 2 + nl * 0.56]]; tube(np, [0.15, 0.1, 0.075, 0.07], bd, { cap0: 'none', cap1: 'round', segs: 10 });
        const hy = by + nl + 0.01, hz = L / 2 + nl * 0.56 + 0.05; B(1, 'head', [0, by + nl * 0.5, L / 2 + nl * 0.22]); blob(-0.09, hy - 0.07, hz - 0.1, 0.09, hy + 0.09, hz + 0.1, 1, bd, { under: bl }); blob(-0.065, hy - 0.08, hz + 0.02, 0.065, hy + 0.02, hz + 0.2, 0.9, hexMix(bd, pale, 0.4), { n: 3 }); ball(0, hy + 0.09, hz - 0.01, 0.035, bd, { n: 2 });
        look(0.07, hy + 0.035, hz + 0.045, 0.03 + (t === 0 ? 0.012 : 0), { brow: t === 2 ? dk : null }); smile(hy - 0.05, hz + 0.2, 0.03); if (t === 2) grow(0, hy + 0.15, hz - 0.02, 0.04); bone = 0;
        B(6, 'tail', [0, by, -L / 2]); tube([[0, by, -L / 2 + 0.05], [0, by - 0.04, -L / 2 - 0.3], [0, by - 0.16, -L / 2 - 0.7 - t * 0.2], [0, by - 0.2, -L / 2 - 0.95 - t * 0.35]], [0.14, 0.09, 0.04, 0.008], bd, { cap0: 'none', cap1: 'round' }); bone = 0;
      } else if (P === 'd_brachio') { // the arm lizard, tall at the shoulder: a calf, a browser with a domed crown, then one that carries a grove on its back
        const lf = 0.4 + t * 0.2, lb = 0.28 + t * 0.12, L = 0.6 + t * 0.12, w = 0.2 + t * 0.035, th = 0.075 + t * 0.012;
        for (const [sd, lz, bi, ph, ly] of [[-1, L * 0.3, 2, 0, lf], [1, L * 0.3, 3, Math.PI, lf], [-1, -L * 0.3, 4, Math.PI, lb], [1, -L * 0.3, 5, 0, lb]]) { B(bi, 'leg', [sd * w * 0.7, ly, lz], { phase: ph, len: ly }); tube([[sd * w * 0.7, ly, lz], [sd * w * 0.7, ly * 0.5, lz + 0.02], [sd * w * 0.7, 0.07, lz]], [th, th * 0.9, th * 0.85], bd, { cap0: 'round', cap1: 'none' }); blob(sd * w * 0.7 - th * 1.2, 0, lz - th * 1.1, sd * w * 0.7 + th * 1.2, th * 1.2, lz + th * 1.5, 0.75, dk, { n: 2 }); }
        bone = 0; legLen = lb;
        blob(-w, lb - 0.06, -L / 2, w, lb + 0.36 + t * 0.04, 0.05, 1, bd, { under: bl }); blob(-w * 0.95, lf - 0.14, -0.12, w * 0.95, lf + 0.3 + t * 0.04, L / 2 + 0.04, 1, bd, { under: bl });
        const by = lf + 0.2, nl = 0.5 + t * 0.4; tube([[0, by, L / 2 - 0.08], [0, by + nl * 0.55, L / 2 + 0.1], [0, by + nl, L / 2 + 0.16]], [0.14, 0.09, 0.075], bd, { cap0: 'none', cap1: 'round', segs: 10 });
        const hy = by + nl + 0.02, hz = L / 2 + 0.22; B(1, 'head', [0, by + nl * 0.5, L / 2 + 0.08]); blob(-0.09, hy - 0.07, hz - 0.1, 0.09, hy + 0.08, hz + 0.1, 1, bd, { under: bl }); blob(-0.065, hy - 0.08, hz + 0.02, 0.065, hy + 0.01, hz + 0.19, 0.9, hexMix(bd, pale, 0.4), { n: 3 });
        ball(0, hy + 0.1, hz - 0.02, 0.06 + t * 0.015, t === 2 ? ac : hexMix(bd, ac, 0.4), t === 2 ? G : { n: 3 }); look(0.07, hy + 0.03, hz + 0.045, 0.03 + (t === 0 ? 0.012 : 0), { brow: t === 2 ? dk : null }); smile(hy - 0.05, hz + 0.19, 0.028); bone = 0;
        const gy = lb + 0.36 + t * 0.04; if (t === 0) grow(0, gy + 0.02, -L * 0.2, 0.045); else if (t === 1) for (let i = 0; i < 3; i++) grow(0, gy + 0.02 + i * 0.03, -L * 0.36 + i * L * 0.16, 0.045);
        else { tube([[0, gy - 0.02, -L * 0.2], [0.03, gy + 0.2, -L * 0.22], [0, gy + 0.36, -L * 0.2]], [0.05, 0.035, 0.03], rock, { cap0: 'none', cap1: 'round' }); for (const [dx, dy, dz] of [[0, 0.42, 0], [0.13, 0.33, 0.04], [-0.13, 0.34, -0.04], [0, 0.34, -0.14]]) { ball(dx, gy + dy, -L * 0.2 + dz, 0.09, hexMix(bd, ac, 0.5), { n: 3 }); grow(dx, gy + dy + 0.09, -L * 0.2 + dz, 0.04); } }
        B(6, 'tail', [0, lb + 0.14, -L / 2]); tube([[0, lb + 0.16, -L / 2 + 0.05], [0, lb + 0.08, -L / 2 - 0.3], [0, lb - 0.06, -L / 2 - 0.6 - t * 0.1]], [0.12, 0.07, 0.01], bd, { cap0: 'none', cap1: 'round' }); bone = 0;
      } else if (P === 'd_para') { // the crested one, whose hollow crest is a horn it calls through: a bump, a pipe, then a great curved trumpet
        const leg = 0.3 + t * 0.12, L = 0.66 + t * 0.14, w = 0.19 + t * 0.03, top = leg + 0.38 + t * 0.05;
        leg4(leg, w * 0.7, L * 0.3, -L * 0.3, 0.06 + t * 0.008, bd, dk, { toe: 1.6 });
        blob(-w, leg - 0.05, -L / 2, w, top, L / 2, 1, bd, { under: bl }); tube([[0, top + 0.0, L * 0.4], [0, top + 0.02, 0], [0, top - 0.04, -L * 0.45]], [0.02, 0.03, 0.02], hexMix(bd, ac, 0.5), { segs: 5, cap0: 'round', cap1: 'round' });
        const by = top - 0.14, hy = by + 0.34 + t * 0.14, hz = L / 2 + 0.2; tube([[0, by, L / 2 - 0.1], [0, by + 0.1, L / 2 + 0.12], [0, hy - 0.06, hz - 0.08]], [0.13, 0.09, 0.08], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.06, hz - 0.1]); blob(-0.09, hy - 0.08, hz - 0.1, 0.09, hy + 0.09, hz + 0.08, 1, bd, { under: bl }); blob(-0.075, hy - 0.09, hz + 0.02, 0.075, hy + 0.0, hz + 0.24, 0.8, hexMix(bd, pale, 0.5), { n: 3 });
        look(0.075, hy + 0.035, hz + 0.03, 0.03 + (t === 0 ? 0.012 : 0), { brow: t === 2 ? dk : null });
        if (t === 0) ball(0, hy + 0.09, hz - 0.06, 0.05, ac, { n: 3 }); else { const cl = t === 1 ? 0.3 : 0.56, cp = []; for (let i = 0; i <= 6; i++) { const u = i / 6; cp.push([0, hy + 0.07 + Math.sin(u * 1.9) * cl * 0.5, hz - 0.04 - u * cl]); } tube(cp, cp.map((_, i) => 0.05 - 0.02 * i / 6), hexMix(bd, ac, 0.55), { cap0: 'none', cap1: 'round', segs: 8 });
          for (let i = 2; i < 6; i += (t === 2 ? 1 : 2)) loopM(cp[i], [1, 0, 0], [0, 1, 0.5], 0.055, 0.055, 0.01, ac, G); if (t === 2) { ball(0, hy - 0.12, hz + 0.06, 0.07, ac, G); grow(0, cp[6][1] + 0.06, cp[6][2], 0.045); } }
        bone = 0; if (t < 2) grow(0, top + 0.03, -L * 0.15, 0.045 + t * 0.008);
        B(6, 'tail', [0, by, -L / 2]); tube([[0, by, -L / 2 + 0.05], [0, by - 0.02, -L / 2 - 0.34], [0, by - 0.1, -L / 2 - 0.7 - t * 0.1]], [0.14, 0.09, 0.012], bd, { cap0: 'none', cap1: 'round' }); bone = 0;
      } else if (P === 'd_raptor' || P === 'd_pachy') { // two runners. The raptor: a downy chick, a feathered hunter with the sickle claw, then a crested one with a fan for a tail.
        // The bone-head: a small dome, a ringed dome, then a crowned battering ram
        const R = P === 'd_raptor', hip = 0.3 + t * 0.12, fc = hexMix(bd, ac, 0.5), bw = R ? 0.14 : 0.18;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.12, hip, -0.05], { phase: sd < 0 ? 0 : Math.PI, len: hip }); blob(sd * 0.12 - 0.08, hip - 0.12, -0.2, sd * 0.12 + 0.08, hip + 0.1, 0.06, 1, bd, { under: bl });
          tube([[sd * 0.13, hip - 0.06, -0.06], [sd * 0.14, hip * 0.45, -0.16], [sd * 0.13, 0.07, -0.02]], [0.06, 0.04, 0.035], hexMix(bd, dk, 0.3), { cap0: 'none', cap1: 'round' }); blob(sd * 0.13 - 0.055, 0, -0.08, sd * 0.13 + 0.055, 0.07, 0.2, 0.7, dk, { n: 2 }); if (R && t > 0) cone([sd * 0.1, 0.07, 0.12], [0, 1, 0.4], 0.1 + t * 0.02, 0.022, pale); }
        bone = 0; legLen = hip;
        blob(-bw, hip - 0.04, -0.32, bw, hip + 0.26, 0.26, 1, bd, { under: bl }); if (R && t === 0) for (let i = 0; i < 7; i++) ball(Math.cos(i * 2.2) * 0.1, hip + 0.22, Math.sin(i * 2.2) * 0.2 - 0.03, 0.06, pale, { n: 2 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * bw * 0.9, hip + 0.12, 0.16], { phase: sd < 0 ? 0 : Math.PI, side: sd, amp: 0.2 }); tube([[sd * bw * 0.9, hip + 0.12, 0.16], [sd * (bw + 0.04), hip + 0.02, 0.26], [sd * (bw + 0.03), hip - 0.04, 0.34]], [0.035, 0.028, 0.022], bd, { cap0: 'round', cap1: 'round' });
          if (R && t > 0) plate([[sd * (bw + 0.02), hip + 0.12, 0.18], [sd * (bw + 0.1 + t * 0.04), hip + 0.06, -0.08 - t * 0.05], [sd * (bw + 0.03), hip - 0.04, 0.3]], 0.018, fc, { edge: ac }); }
        const ny = hip + 0.2, hy = hip + 0.44 + t * 0.08, hz = 0.4; tube([[0, ny, 0.18], [0, (ny + hy) / 2, 0.32], [0, hy - 0.05, hz - 0.06]], [0.1, 0.075, 0.07], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.05, hz - 0.08]); blob(-0.1, hy - 0.08, hz - 0.1, 0.1, hy + 0.09, hz + 0.1, 1, bd, { under: bl }); blob(-0.07, hy - 0.08, hz + 0.02, 0.07, hy + 0.03, hz + (R ? 0.3 : 0.2), 0.85, bd, { under: bl, n: 3 });
        look(0.08, hy + 0.04, hz + 0.04, 0.032 + (t === 0 ? 0.014 : 0), { brow: t > 0 ? dk : null });
        if (R) { if (t > 0) for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) cone([sd * 0.05, hy - 0.06, hz + 0.1 + i * 0.06], [0, -1, 0], 0.035, 0.012, '#f4f0e0', { segs: 4 }); for (let i = 0; i < (t === 0 ? 1 : 2 + t); i++) plate([[0, hy + 0.08, hz + 0.02 - i * 0.05], [0, hy + 0.2 + t * 0.05, hz - 0.08 - i * 0.07], [0, hy + 0.07, hz - 0.06 - i * 0.05]], 0.018, t === 2 ? ac : fc, t === 2 ? G : { edge: ac }); }
        else { ball(0, hy + 0.08, hz - 0.01, 0.1 + t * 0.03, t === 2 ? hexMix(pale, ac, 0.4) : pale, { n: 4 }); if (t > 0) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([Math.cos(a) * (0.1 + t * 0.03), hy + 0.05, hz - 0.01 + Math.sin(a) * (0.1 + t * 0.03)], [Math.cos(a), t === 2 ? 0.6 : 0.1, Math.sin(a)], 0.05 + (t - 1) * 0.06, 0.022, t === 2 ? ac : rock, t === 2 ? G : null); } if (t === 2) for (let i = 0; i < 3; i++) tube([[(i - 1) * 0.05, hy + 0.2, hz + 0.02], [(i - 1) * 0.07, hy + 0.14, hz + 0.08]], [0.008, 0.008], ac, { emis: true, segs: 3 }); }
        bone = 0; grow(0, hip + 0.3, -0.12, 0.045 + t * 0.008);
        B(6, 'tail', [0, hip + 0.1, -0.3]); const te = [0, hip + 0.16 + t * 0.03, -0.9 - t * 0.14]; tube([[0, hip + 0.1, -0.28], [0, hip + 0.12, -0.6], te], [R ? 0.1 : 0.13, R ? 0.06 : 0.09, 0.02], bd, { cap0: 'none', cap1: 'round' });
        if (R && t > 0) for (let i = 0; i < 3 + (t - 1) * 2; i++) { const a = (i / (2 + (t - 1) * 2) - 0.5) * 1.4; plate([[0, te[1], te[2] + 0.08], [Math.sin(a) * 0.2, te[1] + 0.03, te[2] - 0.14 - Math.cos(a) * 0.1], [Math.sin(a) * 0.1, te[1], te[2] - 0.02]], 0.015, t === 2 ? ac : fc, t === 2 ? G : { edge: ac }); }
        bone = 0;
      } else if (P === 'd_titano') { // the great boa of the first jungles: a hatchling, a heavy constrictor, then a coil as thick as a tree with old bone along its back
        kind = 'serpent'; legLen = 0.3; const r0 = 0.09 + t * 0.035, RK = rgb(rock), BDc = rgb(bd), BLc = rgb(bl), p = [], rr = [], N = 18;
        if (t < 2) { sway = { amp: 0.1 * s, freq: 2.4 / s, speed: 3.5, from: 0.1 * s }; const Ln = 1.0 + t * 0.5; for (let i = 0; i <= N; i++) { const u = i / N; p.push([Math.sin(u * 7) * 0.13 * Math.min(1, u * 3), r0 * (1 - u * 0.6) + 0.14 * Math.max(0, 1 - u * 5), 0.26 - u * Ln]); rr.push(r0 * (1 - u * 0.8) + 0.006); } }
        else { sway = null; for (let i = 0; i <= N; i++) { const u = i / N; if (u < 0.3) p.push([0, 0.75 - u * 1.4, 0.3 - u * 0.6]); else { const a = (u - 0.3) * 13, R2 = 0.2 + (u - 0.3) * 0.34; p.push([Math.cos(a) * R2, 0.33 - (u - 0.3) * 0.34, -0.1 + Math.sin(a) * R2]); } rr.push(r0 * (1 - u * 0.55)); } }
        tube(p, rr, bd, { cap0: 'round', cap1: 'round', segs: 10, shade: (q, nx, ny, nz, u) => ny < -0.4 ? BLc : (t > 0 && ny > 0.2 && Math.floor(u * (10 + t * 6)) % 2) ? RK : BDc });
        for (let i = 2; i < N - 2; i += (t === 2 ? 2 : 4)) { if (t === 2) cone([p[i][0], p[i][1] + rr[i] * 0.85, p[i][2]], [0, 1, -0.2], 0.1, 0.03, pale, { segs: 4 }); else if (i % 8 === 2 + (t ? 4 : 0) || t === 1) grow(p[i][0], p[i][1] + rr[i] * 0.9, p[i][2], 0.035 + t * 0.008); }
        const hy = p[0][1] + 0.02, hz = p[0][2] + 0.06, k = 1 + t * 0.3; B(1, 'head', [0, hy, hz - 0.1]); blob(-0.11 * k, hy - 0.07 * k, hz - 0.1 * k, 0.11 * k, hy + 0.08 * k, hz + 0.18 * k, 1, bd, { under: bl, tap: [1, 0.85] });
        look(0.075 * k, hy + 0.04 * k, hz + 0.08 * k, 0.03 * k + (t === 0 ? 0.01 : 0), { brow: t > 0 ? dk : null }); for (const sd of [-1, 1]) ball(sd * 0.03 * k, hy + 0.0, hz + 0.175 * k, 0.012 * k, dk, { n: 1 });
        if (t > 0) tube([[0, hy - 0.04 * k, hz + 0.17 * k], [0, hy - 0.05 * k, hz + 0.27 * k]], [0.008, 0.006], '#e04a5a', { segs: 3 }); if (t === 2) { for (const sd of [-1, 1]) cone([sd * 0.07 * k, hy + 0.07 * k, hz - 0.04], [sd * 0.4, 1, -0.5], 0.14, 0.035, pale); grow(0, hy + 0.14 * k, hz - 0.02, 0.05); } bone = 0;
      }
      /* ---- the Halo: a ring of gold dusk, salt and brine. Its Kin are made of rings, glass, brass and sun. ---- */
      const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], brass = hexMix(ac, '#7a4a14', 0.5), glass = hexMix(ac, '#ffffff', 0.6);
      const loop = (c0, u, v, ru, rv, th, col, o) => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, ca = Math.cos(a) * ru, sa = Math.sin(a) * rv; p.push([c0[0] + u[0] * ca + v[0] * sa, c0[1] + u[1] * ca + v[1] * sa, c0[2] + u[2] * ca + v[2] * sa]); } tube(p, p.map(() => th), col, Object.assign({ cap0: 'none', cap1: 'none', segs: 6 }, o || {})); };
      if (P === 'h_scarab') { // the scarab that rolls the sun: a grub, then a beetle with its ball of light, then one that carries the sun between its horns
        kind = 'quadruped';
        if (t === 0) {
          for (const [sd, lz, bi, ph] of [[-1, 0.16, 2, 0], [1, 0.16, 3, Math.PI], [-1, -0.05, 4, Math.PI], [1, -0.05, 5, 0]]) { B(bi, 'leg', [sd * 0.1, 0.08, lz], { phase: ph, len: 0.08, amp: 0.3 }); tube([[sd * 0.1, 0.1, lz], [sd * 0.17, 0.02, lz + 0.03]], [0.025, 0.015], brass, { cap0: 'round', cap1: 'round' }); }
          bone = 0; legLen = 0.08;
          for (let i = 0; i < 5; i++) { const a = i / 4 * 1.9; ball(0, 0.2 + Math.sin(a) * 0.16, 0.12 - (1 - Math.cos(a)) * 0.26 - i * 0.02, 0.15 - i * 0.012, i % 2 ? pale : bd, { under: bl }); }
          B(1, 'head', [0, 0.2, 0.16]); ball(0, 0.2, 0.26, 0.12, brass, { n: 4 }); look(0.06, 0.23, 0.355, 0.036); for (const sd of [-1, 1]) cone([sd * 0.04, 0.14, 0.36], [-sd * 0.3, -0.2, 1], 0.07, 0.022, dk);
          bone = 0; grow(0, 0.5, -0.2, 0.045);
        } else { const y0 = 0.14 + (t - 1) * 0.12, R = t === 1 ? 1 : 1.2;
          for (const [sd, lz, bi, ph] of [[-1, 0.18, 2, 0], [1, 0.18, 3, Math.PI], [-1, -0.12, 4, Math.PI], [1, -0.12, 5, 0]]) { B(bi, 'leg', [sd * 0.16 * R, y0 + 0.04, lz * R], { phase: ph, len: y0 + 0.04, amp: 0.35 });
            for (const dz of (bi < 4 ? [0] : [0.1, -0.1])) { const z = (lz + dz) * R; tube([[sd * 0.16 * R, y0 + 0.05, z], [sd * 0.3 * R, y0 + 0.14, z + 0.02], [sd * 0.36 * R, 0.03, z + 0.04]], [0.035, 0.03, 0.016], dk, { cap0: 'round', cap1: 'round' }); for (let j = 0; j < 2; j++) cone([sd * 0.33 * R, y0 * 0.6 - j * 0.04 + 0.04, z + 0.03], [sd, 0.2, 0], 0.05, 0.012, brass); } }
          bone = 0; legLen = y0 + 0.04;
          blob(-0.2 * R, y0 - 0.02, -0.3 * R, 0.2 * R, y0 + 0.26 * R, 0.14 * R, 1, bd, { under: dk }); blob(-0.17 * R, y0, 0.06 * R, 0.17 * R, y0 + 0.22 * R, 0.3 * R, 1, rock, { under: dk });
          tube([[0, y0 + 0.262 * R, -0.28 * R], [0, y0 + 0.27 * R, 0.1 * R]], [0.012, 0.012], dk, { segs: 4 });
          for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) tube([[sd * (0.06 + i * 0.045) * R, y0 + 0.25 * R - i * 0.016, -0.24 * R], [sd * (0.06 + i * 0.045) * R, y0 + 0.262 * R - i * 0.016, 0.06 * R]], [0.008, 0.008], ac, { emis: true, segs: 4 });
          const hy = y0 + 0.1 * R, hz = 0.34 * R; B(1, 'head', [0, hy, hz - 0.06]); blob(-0.11 * R, hy - 0.06, hz - 0.08, 0.11 * R, hy + 0.08, hz + 0.1, 0.9, dk, { n: 3 });
          for (const sd of [-1, 1]) plate([[sd * 0.02 * R, hy - 0.02, hz + 0.06], [sd * 0.12 * R, hy - 0.02, hz + 0.06], [sd * 0.08 * R, hy - 0.03, hz + 0.18]], 0.02, brass);
          look(0.07 * R, hy + 0.05, hz + 0.085, 0.032, { brow: t === 2 ? dk : null });
          for (const sd of [-1, 1]) { tube([[sd * 0.08 * R, hy + 0.06, hz + 0.02], [sd * 0.2 * R, hy + 0.12, hz + 0.1]], [0.012, 0.01], dk, { cap1: 'round' }); for (let j = 0; j < 3; j++) plate([[sd * 0.2 * R, hy + 0.12, hz + 0.1], [sd * (0.26 + j * 0.01) * R, hy + 0.1 + j * 0.035, hz + 0.12], [sd * (0.26 + j * 0.01) * R, hy + 0.12 + j * 0.035, hz + 0.12]], 0.012, ac, G); }
          bone = 0;
          if (t === 1) { B(6, 'spin', [0, 0.2, -0.52], { speed: 2.2 }); ball(0, 0.2, -0.52, 0.2, ac, G); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cone([Math.cos(a) * 0.18, 0.2, -0.52 + Math.sin(a) * 0.18], [Math.cos(a), 0, Math.sin(a)], 0.09, 0.04, '#fff6c8', G); } bone = 0; grow(0, y0 + 0.3, -0.06, 0.05); }
          else { for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.1, y0 + 0.3, -0.05], { side: sd, fold: -0.3 }); plate([[sd * 0.08, y0 + 0.3, 0.1], [sd * 0.5, y0 + 0.62, 0.02], [sd * 0.62, y0 + 0.5, -0.3], [sd * 0.2, y0 + 0.28, -0.34]], 0.03, bd, { edge: brass }); plate([[sd * 0.1, y0 + 0.28, 0.04], [sd * 0.62, y0 + 0.42, -0.1], [sd * 0.76, y0 + 0.3, -0.5], [sd * 0.2, y0 + 0.24, -0.4]], 0.015, glass, G); }
            bone = 1; for (const sd of [-1, 1]) arc((u) => { const a = u * 1.9; return [sd * (0.05 + Math.sin(a) * 0.2), hy + 0.08 + (1 - Math.cos(a)) * 0.34 + u * 0.1, hz + 0.02 - u * 0.08]; }, 7, 0.045, brass);
            const sy = hy + 0.5, sz = hz - 0.06; ball(0, sy, sz, 0.15, ac, G); ring(0, sy, sz, 0.21, 0.21, 0.02, '#fff6c8', G); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([Math.cos(a) * 0.22, sy + Math.sin(a) * 0.22, sz], [Math.cos(a), Math.sin(a), 0], 0.1, 0.03, ac, G); } bone = 0; grow(0, y0 + 0.34, -0.2, 0.05); } }
      } else if (P === 'h_girdle') { // the girdled lizard, which bites its own tail to make a ring: here the tail grows until it closes overhead
        kind = 'quadruped'; const leg = 0.12 + t * 0.06, L = 0.6 + t * 0.14, w = 0.15 + t * 0.02, y0 = leg - 0.02;
        leg4(leg, w * 0.9, L * 0.3, -L * 0.3, 0.04, rock, dk, { splay: 0.55, toe: 2.4, knee: 0 });
        blob(-w, y0, -L / 2, w, y0 + 0.2 + t * 0.02, L / 2, 1, bd, { under: bl });
        const nr = 4 + t * 2; for (let i = 0; i < nr; i++) { const z = -L * 0.42 + i * L * 0.84 / (nr - 1); for (const sx of (t === 0 ? [0] : [-1, 0, 1])) cone([sx * w * 0.62, y0 + 0.19 + t * 0.02 - Math.abs(sx) * 0.05, z], [sx * 0.6, 1, -0.4], 0.07 + t * 0.035, 0.035, sx === 0 ? ac : rock, sx === 0 ? G : null); }
        const hy = y0 + 0.14, hz = L / 2 + 0.08; B(1, 'head', [0, hy, L / 2 - 0.04]);
        blob(-0.13, hy - 0.09, hz - 0.14, 0.13, hy + 0.1, hz + 0.16, 1, bd, { under: bl, tap: [1, 0.85] });
        for (const sd of [-1, 1]) for (let j = 0; j < 2 + t; j++) cone([sd * 0.1, hy + 0.04 - j * 0.02, hz - 0.1 + j * 0.05], [sd, 0.5, -0.5], 0.07, 0.025, rock);
        look(0.085, hy + 0.05, hz + 0.08, 0.034 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(hy - 0.04, hz + 0.165, 0.03); bone = 0;
        const tb = [0, y0 + 0.1, -L / 2 + 0.02]; B(6, 'tail', tb);
        if (t === 0) tube([tb, [0, y0 + 0.08, -L / 2 - 0.2], [0, y0 + 0.12, -L / 2 - 0.36]], [0.07, 0.05, 0.01], bd, { cap0: 'none', cap1: 'round' });
        else { const ry = t === 1 ? 0.26 : 0.5, rz = t === 1 ? 0.26 : L / 2 + 0.2, cz = t === 1 ? -L / 2 - 0.02 : 0.05, a0 = t === 1 ? 0 : 0.5, a1 = t === 1 ? 3.6 : 5.6, cy = y0 + 0.1 + ry * Math.cos(a0), N = 12, p = [];
          for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; p.push([0, cy - Math.cos(a) * ry, cz - Math.sin(a) * rz]); }
          tube(p, p.map((_, i) => 0.07 - 0.05 * i / N), bd, { cap0: 'none', cap1: 'round', segs: 8 });
          for (let i = 2; i < N; i += 2) { const a = a0 + (a1 - a0) * i / N; cone(p[i], [0, -Math.cos(a), -Math.sin(a)], 0.08, 0.03, i % 4 === 0 ? ac : rock, i % 4 === 0 ? G : null); }
          const e = p[N]; grow(e[0], e[1] + 0.03, e[2], 0.05 + t * 0.01); }
        bone = 0;
      } else if (P === 'h_camel') { // a camel of the salt flats: what it stores in its humps is crystal
        kind = 'quadruped'; const leg = 0.36 + t * 0.16, L = 0.62 + t * 0.12, w = 0.15 + t * 0.02;
        leg4(leg, w * 0.7, L * 0.34, -L * 0.34, 0.042 + t * 0.006, bd, rock, { toe: 1.7 });
        blob(-w, leg - 0.05, -L / 2, w, leg + 0.26 + t * 0.03, L / 2, 1, bd, { under: bl });
        const ny = leg + 0.2, hy = leg + 0.52 + t * 0.14, hz = L / 2 + 0.18;
        tube([[0, ny, L / 2 - 0.08], [0, ny - 0.02, L / 2 + 0.1], [0, (ny + hy) / 2 + 0.06, L / 2 + 0.16], [0, hy - 0.05, hz - 0.06]], [0.1, 0.085, 0.07, 0.07], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.05, hz - 0.1]); blob(-0.09, hy - 0.08, hz - 0.12, 0.09, hy + 0.09, hz + 0.06, 1, bd, { under: bl }); blob(-0.065, hy - 0.1, hz, 0.065, hy + 0.02, hz + 0.22, 0.9, pale, { n: 3 }); ball(0, hy - 0.085, hz + 0.2, 0.04, pale, { n: 2 }); for (const sd of [-1, 1]) { ball(sd * 0.03, hy - 0.01, hz + 0.21, 0.012, dk, { n: 1 }); ball(sd * 0.09, hy + 0.09, hz - 0.08, 0.035, bd, { n: 2 }); }
        look(0.07, hy + 0.03, hz + 0.02, 0.03 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); grow(0, hy + 0.12, hz - 0.06, 0.035); bone = 0;
        const hump = (z, k) => { for (const [dx, dz, q] of [[0, 0, 1], [0.07, 0.05, 0.7], [-0.07, -0.04, 0.75], [0.03, -0.08, 0.55], [-0.04, 0.08, 0.5]]) cone([dx * k, leg + 0.2 + t * 0.03, z + dz * k], [dx * 2, 1, dz * 2], 0.3 * k * q, 0.075 * k, q === 1 ? ac : glass, { emis: true, segs: t === 2 ? 4 : 6 }); };
        if (t === 0) hump(0, 0.8); else if (t === 1) { hump(L * 0.2, 0.9); hump(-L * 0.2, 0.9); } else { hump(L * 0.2, 1.25); hump(-L * 0.22, 1.25); blob(-w - 0.012, leg + 0.08, -0.07, w + 0.012, leg + 0.3, 0.07, 0.5, brass, { n: 3 }); for (const sd of [-1, 1]) ball(sd * (w + 0.012), leg + 0.06, 0, 0.03, ac, G); }
        B(6, 'tail', [0, leg + 0.18, -L / 2]); tube([[0, leg + 0.18, -L / 2 + 0.02], [0, leg + 0.05, -L / 2 - 0.08], [0, leg - 0.08, -L / 2 - 0.07]], [0.025, 0.02, 0.015], bd, { cap0: 'none', cap1: 'round' }); ball(0, leg - 0.1, -L / 2 - 0.07, 0.035, rock, { n: 2 }); bone = 0;
      } else if (P === 'h_hoop') { // a wheel that is alive: a hoop with a face at the hub, then a spoked and studded wheel on two feet, then a gyroscope
        const R = 0.2 + t * 0.08, cy = R + 0.06 + (t > 0 ? 0.05 : 0), tyre = hexMix(bd, dk, 0.3);
        if (t === 0) { kind = 'blob'; legLen = 0.1; }
        else { kind = 'biped'; for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.08, 0.1, 0], { phase: sd < 0 ? 0 : Math.PI, len: 0.1 }); blob(sd * 0.08 - 0.05, 0, -0.05, sd * 0.08 + 0.05, 0.08, 0.11, 0.8, dk, { n: 2 }); } bone = 0; legLen = 0.1; }
        ring(0, cy, 0, R, R, 0.045 + t * 0.01, tyre);
        const ns = t === 0 ? 4 : 8; for (let i = 0; i < ns; i++) { const a = i / ns * 6.283 + 0.39, c = Math.cos(a), sn = Math.sin(a); tube([[c * 0.08, cy + sn * 0.08, 0], [c * R, cy + sn * R, 0]], [0.014, 0.014], brass, { segs: 4 }); if (t > 0) ball(c * (R + 0.035), cy + sn * (R + 0.035), 0, 0.035, ac, G); }
        B(1, 'head', [0, cy, 0]); ball(0, cy, 0, 0.1 + t * 0.015, bd, { under: bl }); look(0.045, cy + 0.015, 0.085 + t * 0.012, 0.032 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(cy - 0.045, 0.1 + t * 0.013, 0.02); bone = 0;
        if (t === 2) { B(6, 'spin', [0, cy, 0], { speed: 1.6 }); ring(0, cy, 0, R + 0.13, R + 0.13, 0.028, brass); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.78; ball(Math.cos(a) * (R + 0.13), cy + Math.sin(a) * (R + 0.13), 0, 0.04, ac, G); } bone = 0; }
        grow(0, cy + R + 0.08 + (t === 2 ? 0.13 : 0), 0, 0.05 + t * 0.01);
      } else if (P === 'h_meerkat') { // the sentinel of the dunes: a pup, a lookout in a collar of sunlight, then a living sundial
        kind = 'biped'; const hip = 0.12 + t * 0.1, top = hip + 0.3 + t * 0.14; leg2(hip, 0.07, 0.035, bd, rock, { toe: 2.6 });
        blob(-0.11 - t * 0.01, hip - 0.04, -0.1, 0.11 + t * 0.01, top, 0.1, 1, bd, { under: bl, tap: [1.1, 0.8] });
        for (let i = 0; i < 2 + t; i++) { const y = hip + 0.06 + i * 0.09; tube([[-0.08, y, -0.075], [0, y, -0.105], [0.08, y, -0.075]], [0.012, 0.016, 0.012], rock, { segs: 4, cap0: 'round', cap1: 'round' }); }
        arm2(top - 0.08, 0.1, 0.16 + t * 0.03, 0.026, bd, rock, { out: 0.1, fwd: 0.5 });
        const hy = top + 0.1, hz = 0.02; B(1, 'head', [0, top - 0.02, 0]); blob(-0.11, hy - 0.1, hz - 0.1, 0.11, hy + 0.1, hz + 0.1, 1, bd, { under: bl }); blob(-0.05, hy - 0.07, hz + 0.05, 0.05, hy + 0.01, hz + 0.2, 0.9, pale, { n: 3 }); ball(0, hy - 0.02, hz + 0.2, 0.022, dk, { n: 2 });
        for (const sd of [-1, 1]) { ball(sd * 0.065, hy + 0.02, hz + 0.065, 0.045, dk, { n: 3 }); ball(sd * 0.1, hy + 0.08, hz - 0.03, 0.03, rock, { n: 2 }); }
        look(0.065, hy + 0.02, hz + 0.1, 0.03 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null });
        if (t === 2) plate([[0, hy + 0.09, hz + 0.06], [0, hy + 0.34, hz - 0.08], [0, hy + 0.09, hz - 0.1]], 0.02, brass, { edge: ac });
        grow(0, t === 2 ? hy + 0.38 : hy + 0.14, t === 2 ? hz - 0.08 : hz, 0.04 + t * 0.008); bone = 0;
        B(6, 'tail', [0, hip, -0.09]); tube([[0, hip, -0.09], [0, hip * 0.5, -0.24], [0, 0.03, -0.36 - t * 0.06]], [0.03, 0.025, 0.012], bd, { cap0: 'none', cap1: 'round' }); ball(0, 0.03, -0.37 - t * 0.06, 0.025, dk, { n: 2 }); bone = 0;
        if (t >= 1) { hring(0, top - 0.03, 0, 0.13, 0.025, ac, G); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([Math.cos(a) * 0.14, top - 0.03, Math.sin(a) * 0.14], [Math.cos(a), -0.3, Math.sin(a)], 0.07 + t * 0.02, 0.022, ac, G); } }
        if (t === 2) { ring(0, top + 0.02, -0.14, 0.34, 0.34, 0.025, brass); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ball(Math.cos(a) * 0.34, top + 0.02 + Math.sin(a) * 0.34, -0.14, i % 3 === 0 ? 0.035 : 0.02, ac, G); } }
      } else if (P === 'h_frill') { // the frilled lizard, up on two legs: its frill opens into a halo, and then into the sun's own disc
        kind = 'biped'; const hip = 0.16 + t * 0.1; leg2(hip, 0.09, 0.035, bd, rock, { toe: 2.8, digi: true });
        tube([[0, hip + 0.02, -0.12], [0, hip + 0.08, 0.02], [0, hip + 0.2 + t * 0.05, 0.14]], [0.1, 0.12 + t * 0.01, 0.09], bd, { cap0: 'round', cap1: 'round' }); blob(-0.08, hip - 0.03, -0.04, 0.08, hip + 0.14, 0.15, 1, bl, { n: 3 });
        const ny = hip + 0.2 + t * 0.05, hy = ny + 0.12, hz = 0.24, fr = t === 0 ? 0.15 : t === 1 ? 0.3 : 0.38, fz = hz - 0.07, fc = hexMix(bd, ac, 0.45), n = t === 0 ? 6 : 14, pts = [];
        arm2(ny - 0.03, 0.09, 0.13, 0.022, bd, rock, { out: 0.2, fwd: 0.6 });
        B(1, 'head', [0, ny, 0.12]);
        for (let i = 0; i < n; i++) { const a = t === 0 ? (0.1 + i / (n - 1) * 0.8) * Math.PI : i / n * 6.283; pts.push([Math.cos(a) * fr, hy - 0.02 + Math.sin(a) * fr, fz - (t === 0 ? 0.03 : 0)]); } if (t === 0) pts.push([0, hy - 0.06, fz]);
        plate(pts, 0.02, fc, { edge: ac });
        if (t > 0) for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), sn = Math.sin(a); tube([[c * 0.08, hy - 0.02 + sn * 0.08, fz + 0.016], [c * fr * 0.95, hy - 0.02 + sn * fr * 0.95, fz + 0.016]], [0.008, 0.008], rock, { segs: 4 }); if (i % 2 === 0) ball(c * fr * 0.7, hy - 0.02 + sn * fr * 0.7, fz + 0.02, 0.022, ac, G); if (t === 2) cone([c * fr, hy - 0.02 + sn * fr, fz], [c, sn, 0], 0.1 + (i % 2) * 0.07, 0.03, ac, G); }
        blob(-0.09, hy - 0.07, hz - 0.1, 0.09, hy + 0.08, hz + 0.08, 1, bd, { under: bl }); blob(-0.06, hy - 0.07, hz, 0.06, hy + 0.02, hz + 0.2, 0.9, bd, { under: bl, n: 3 }); look(0.065, hy + 0.035, hz + 0.03, 0.03 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(hy - 0.045, hz + 0.2, 0.022);
        grow(0, hy + (t > 0 ? fr + 0.02 : 0.16), t > 0 ? fz : hz - 0.06, 0.04 + t * 0.008); bone = 0;
        B(6, 'tail', [0, hip + 0.02, -0.14]); tube([[0, hip + 0.02, -0.12], [0, hip - 0.02, -0.4], [0, hip + 0.04, -0.66 - t * 0.1], [0, hip + 0.16, -0.8 - t * 0.12]], [0.07, 0.05, 0.03, 0.008], bd, { cap0: 'none', cap1: 'round' }); bone = 0;
      } else if (P === 'h_glass') { // sand that the sun is turning to glass: a heap with eyes, then half glass, then a giant of cut crystal with the sun in its chest
        if (t === 0) { kind = 'blob'; legLen = 0.1; blob(-0.24, 0, -0.22, 0.24, 0.42, 0.22, 1, bd, { under: rock, tap: [1.25, 0.45] }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4; ball(Math.cos(a) * 0.22, 0.04, Math.sin(a) * 0.22, 0.05, hexMix(bd, pale, 0.4), { n: 2 }); }
          look(0.075, 0.25, 0.135, 0.04); smile(0.17, 0.185, 0.025); cone([0, 0.4, 0], [0, 1, 0], 0.14, 0.05, glass, { emis: true, segs: 4 }); for (const sd of [-1, 1]) ball(sd * 0.2, 0.16, 0.1, 0.05, rock, { n: 2 }); grow(0.1, 0.4, -0.06, 0.04); }
        else { kind = 'biped'; const hip = 0.16 + t * 0.1, top = hip + 0.34 + t * 0.1, limb = t === 1 ? bd : hexMix(glass, ac, 0.25);
          leg2(hip, 0.11, 0.05, limb, rock, { toe: 2.2 });
          blob(-0.19 - t * 0.02, hip - 0.04, -0.14, 0.19 + t * 0.02, top, 0.14, t === 1 ? 1 : 0.45, glass, { n: t === 1 ? 0 : 2, tap: [0.85, 1.1] });
          if (t === 1) blob(-0.2, hip - 0.05, -0.15, 0.2, hip + 0.14, 0.15, 1, bd, { under: rock });
          ball(0, hip + 0.24 + t * 0.05, 0.13 + t * 0.01, 0.06 + t * 0.02, ac, G); ring(0, hip + 0.24 + t * 0.05, 0.15 + t * 0.01, 0.09 + t * 0.025, 0.09 + t * 0.025, 0.012, brass);
          arm2(top - 0.06, 0.22 + t * 0.02, 0.24 + t * 0.05, 0.05, limb, t === 1 ? rock : glass, { out: 0.3 });
          const hy = top + 0.1; B(1, 'head', [0, top - 0.02, 0]); blob(-0.13, hy - 0.1, -0.11, 0.13, hy + 0.1, 0.11, t === 1 ? 1 : 0.5, t === 1 ? bd : glass, { under: t === 1 ? bl : null, n: t === 1 ? 0 : 2 }); look(0.065, hy + 0.01, t === 1 ? 0.095 : 0.112, 0.034, { brow: t === 2 ? dk : null });
          for (const [dx, k] of (t === 1 ? [[0, 1]] : [[0, 1.3], [-0.09, 0.8], [0.09, 0.8]])) cone([dx, hy + 0.08, 0], [dx * 2, 1, 0], 0.16 * k, 0.045, glass, { emis: true, segs: 4 });
          bone = 0; if (t === 2) for (const sd of [-1, 1]) cone([sd * 0.2, top - 0.02, -0.02], [sd * 0.6, 1, -0.2], 0.2, 0.06, glass, { emis: true, segs: 4 });
          grow(0, top + 0.02, -0.16, 0.05); }
      } else if (P === 'h_winder') { // the sidewinder, and the old tale of the hoop snake: it arches, and at last holds its tail and rolls on the air as a ring
        kind = 'serpent'; legLen = 0.3; const r0 = 0.07 + t * 0.015;
        const head = (hy, hz, k) => { B(1, 'head', [0, hy, hz - 0.08 * k]); blob(-0.1 * k, hy - 0.07 * k, hz - 0.1 * k, 0.1 * k, hy + 0.08 * k, hz + 0.14 * k, 1, bd, { under: bl, tap: [1, 0.85] }); look(0.065 * k, hy + 0.035 * k, hz + 0.06 * k, 0.03 * k + (t === 0 ? 0.008 : 0), { brow: dk }); for (const sd of [-1, 1]) cone([sd * 0.06 * k, hy + 0.07 * k, hz + 0.03 * k], [sd * 0.4, 1, -0.3], 0.09 * k + t * 0.02, 0.025 * k, ac, G); bone = 0; };
        const RK = rgb(rock), BD = rgb(bd), BL = rgb(bl);
        if (t < 2) { sway = { amp: 0.1 * s, freq: 2.6 / s, speed: 4, from: 0.1 * s }; const p = [], rr = [], N = 14, Ln = 0.9 + t * 0.4;
          for (let i = 0; i <= N; i++) { const u = i / N, y = r0 + (t === 1 ? 0.34 * Math.exp(-Math.pow((u - 0.45) / 0.16, 2)) : 0) + 0.12 * Math.max(0, 1 - u * 5); p.push([Math.sin(u * 7) * 0.1 * Math.min(1, u * 3), y, 0.26 - u * Ln]); rr.push(r0 * (1 - u * 0.75) + 0.004); }
          tube(p, rr, bd, { cap0: 'round', cap1: 'round', segs: 8, shade: (q, nx, ny, nz, u) => ny < -0.35 ? BL : (Math.floor(u * (8 + t * 4)) % 2 ? RK : BD) });
          for (let i = 3; i < N; i += 3) grow(p[i][0], p[i][1] + rr[i] * 0.9, p[i][2], 0.035 + t * 0.008);
          const e = p[N]; for (let j = 0; j < 2 + t; j++) ball(e[0], e[1] + 0.01, e[2] - j * 0.035, 0.03 - j * 0.004, brass, { n: 2 });
          head(p[0][1] + 0.03, 0.3, 1 + t * 0.15);
        } else { sway = null; hover = 0.18; const Rr = 0.42, cy = 0.56, N = 20, p = [], rr = [];
          for (let i = 0; i <= N; i++) { const a = Math.PI / 2 + i / N * 6.1; p.push([Math.cos(a) * Rr, cy + Math.sin(a) * Rr, 0]); rr.push(0.1 - 0.07 * i / N); }
          tube(p, rr, bd, { cap0: 'round', cap1: 'round', segs: 8, shade: (q, nx, ny, nz, u) => Math.floor(u * 16) % 2 ? RK : BD });
          for (let i = 2; i < N; i += 2) { const a = Math.PI / 2 + i / N * 6.1; cone(p[i], [Math.cos(a), Math.sin(a), 0], 0.08, 0.03, ac, G); }
          ball(0, cy, 0, 0.1, ac, G); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([Math.cos(a) * 0.11, cy + Math.sin(a) * 0.11, 0], [Math.cos(a), Math.sin(a), 0], 0.1, 0.03, '#fff6c8', G); }
          head(cy + Rr + 0.03, 0.05, 1.4); grow(0, cy + Rr + 0.27, 0, 0.05); }
      } else if (P === 'h_chain') { // a chain that crawls: a few links and a lock for a head, then a longer chain with a bell on the end, then one that rears and tolls
        kind = 'serpent'; legLen = 0.3; sway = { amp: 0.08 * s, freq: 2.6 / s, speed: 4, from: 0.1 * s }; const n = 4 + t * 3, rise = t === 2 ? 0.5 : t === 1 ? 0.1 : 0, hy = 0.13 + rise; let z = 0.16;
        for (let i = 0; i < n; i++) { const u = i / (n - 1), y = 0.09 + rise * Math.pow(Math.max(0, 1 - u * 2.2), 1.5), x = Math.sin(u * 5) * 0.07 * u; z -= 0.125 * (rise && u < 0.4 ? 0.7 : 1);
          if (i % 2) loop([x, y, z], X, Z, 0.075, 0.1, 0.022, brass); else loop([x, y, z], Y, Z, 0.075, 0.1, 0.022, hexMix(brass, '#ffffff', 0.3)); if (i % 3 === 1) grow(x, y + 0.09, z, 0.035); }
        if (t > 0) { const bz = z - 0.16, by = 0.14; blob(-0.09 - t * 0.02, by - 0.1, bz - 0.1, 0.09 + t * 0.02, by + 0.12 + t * 0.03, bz + 0.1, 1, bd, { tap: [1.3, 0.6] }); ball(0, by - 0.1, bz, 0.035, ac, G); hring(0, by - 0.07, bz, 0.1 + t * 0.025, 0.014, brass); }
        B(1, 'head', [0, hy, 0.1]); blob(-0.11, hy - 0.09, 0.1, 0.11, hy + 0.1, 0.32, 0.6, bd, { under: bl, n: 3 }); loop([0, hy + 0.1, 0.2], X, Y, 0.06, 0.07, 0.018, brass);
        look(0.06, hy + 0.02, 0.3, 0.032 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); ball(0, hy - 0.045, 0.325, 0.018, dk, { n: 2 });
        if (t === 2) loop([0, hy + 0.26, 0.2], X, Z, 0.12, 0.12, 0.018, ac, G); bone = 0;
      } else if (P === 'h_flamingo') { // the flamingo of the brine lakes: a grey chick, a wader feathered in salt, then one that stands in its own nimbus on wings of glass
        kind = 'bird'; flyer = false; hover = 0; const leg = t === 0 ? 0.16 : 0.46 + (t - 1) * 0.14;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.06, leg, 0], { phase: sd < 0 ? 0 : Math.PI, len: leg }); tube([[sd * 0.06, leg + 0.02, 0], [sd * 0.06, leg * 0.5, -0.02], [sd * 0.06, 0.03, 0.01]], [0.018, 0.014, 0.014], rock, { cap0: 'round', cap1: 'round' }); if (t > 0) ball(sd * 0.06, leg * 0.5, -0.02, 0.024, rock, { n: 2 }); plate([[sd * 0.06, 0.015, -0.02], [sd * 0.06 - 0.05, 0.015, 0.09], [sd * 0.06 + 0.05, 0.015, 0.09]], 0.012, rock); }
        bone = 0; legLen = leg;
        const by = leg + 0.12; blob(-0.13, by - 0.12, -0.2, 0.13, by + 0.12, 0.16, 1, bd, { under: bl });
        for (let i = 0; i < 3 + t; i++) cone([(i - 1 - t / 2) * 0.04, by + 0.02, -0.18], [(i - 1 - t / 2) * 0.25, 0.5, -1], 0.14 + t * 0.04, 0.035, glass, { emis: t > 0, segs: 4 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.12, by + 0.06, 0], { side: sd, fold: -0.1 }); if (t < 2) plate([[sd * 0.135, by + 0.1, 0.1], [sd * 0.16, by + 0.06, -0.2], [sd * 0.135, by - 0.06, -0.08]], 0.025, hexMix(bd, ac, 0.3), { edge: dk }); else plate([[sd * 0.12, by + 0.08, 0.08], [sd * 0.42, by + 0.36, 0.0], [sd * 0.66, by + 0.34, -0.14], [sd * 0.5, by + 0.08, -0.2], [sd * 0.14, by - 0.02, -0.12]], 0.02, glass, { emis: true, edge: ac }); }
        bone = 0;
        const hy = t === 0 ? by + 0.2 : by + 0.5 + (t - 1) * 0.1, hz = t === 0 ? 0.16 : 0.2;
        if (t === 0) tube([[0, by + 0.06, 0.1], [0, hy - 0.04, hz - 0.02]], [0.06, 0.05], bd, { cap0: 'none', cap1: 'round' }); else tube([[0, by + 0.04, 0.12], [0, by + 0.16, 0.26], [0, by + 0.32, 0.16], [0, hy - 0.06, hz - 0.04]], [0.055, 0.04, 0.035, 0.04], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.04, hz - 0.04]); ball(0, hy, hz, 0.075 + (t === 0 ? 0.015 : 0), bd, { under: bl }); look(0.045, hy + 0.015, hz + 0.05, 0.028 + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null });
        if (t === 0) cone([0, hy - 0.02, hz + 0.07], [0, -0.2, 1], 0.08, 0.03, rock); else { tube([[0, hy - 0.02, hz + 0.06], [0, hy - 0.03, hz + 0.14], [0, hy - 0.1, hz + 0.18]], [0.032, 0.03, 0.012], pale, { cap0: 'none', cap1: 'round' }); ball(0, hy - 0.1, hz + 0.18, 0.016, dk, { n: 2 }); }
        if (t === 2) { ring(0, hy + 0.02, hz - 0.1, 0.2, 0.2, 0.02, ac, G); for (let i = 0; i < 3; i++) cone([(i - 1) * 0.04, hy + 0.07, hz - 0.02], [(i - 1) * 0.4, 1, -0.3], 0.1, 0.02, ac, G); }
        bone = 0; grow(0, by + 0.15, -0.04, 0.04 + t * 0.008);
      } else if (P === 'h_sunbird') { // a sunbird, a sip of light with a curved bill: its tail wires end in rings, and in the end it trails three of them
        kind = 'bird'; const k = t === 0 ? 0.9 : t === 1 ? 1 : 1.25, by = t === 0 ? 0.26 : 0.5;
        if (t === 0) { flyer = false; hover = 0; for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.05, 0.14, 0], { phase: sd < 0 ? 0 : Math.PI, len: 0.14 }); tube([[sd * 0.05, 0.16, 0], [sd * 0.05, 0.03, 0.01]], [0.018, 0.014], dk, { cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0, 0.5]) tube([[sd * 0.05, 0.03, 0.01], [sd * 0.05 + a * 0.05, 0.015, 0.08]], [0.012, 0.007], dk, { cap1: 'round' }); } bone = 0; legLen = 0.14; }
        else { flyer = true; hover = 0.3; legLen = 0.3; }
        blob(-0.1 * k, by - 0.1 * k, -0.16 * k, 0.1 * k, by + 0.1 * k, 0.14 * k, 1, bd, { under: bl });
        B(1, 'head', [0, by + 0.06 * k, 0.1 * k]); ball(0, by + 0.12 * k, 0.18 * k, 0.09 * k, t > 0 ? hexMix(bd, ac, 0.3) : bd, { under: bl }); look(0.048 * k, by + 0.135 * k, 0.245 * k, 0.034 * k + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null });
        tube([[0, by + 0.1 * k, 0.26 * k], [0, by + 0.1 * k, 0.38 * k], [0, by + 0.05 * k, 0.48 * k]], [0.02, 0.014, 0.004], dk, { cap0: 'none', cap1: 'none' });
        if (t > 0) blob(-0.06 * k, by, 0.1 * k, 0.06 * k, by + 0.08 * k, 0.21 * k, 1, ac, { emis: true, n: 3 });
        if (t === 2) for (let i = 0; i < 3; i++) cone([(i - 1) * 0.04, by + 0.2 * k, 0.16 * k], [(i - 1) * 0.5, 1, -0.4], 0.14, 0.025, ac, G);
        bone = 0; const ws = t === 0 ? 0.5 : 1;
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.09 * k, by + 0.04, 0.02], { side: sd, fold: -0.25 }); plate([[sd * 0.09 * k, by + 0.06 * k, 0.08 * k], [sd * (0.09 + 0.25 * ws) * k, by + (0.06 + 0.32 * ws) * k, 0.06 * k], [sd * (0.09 + 0.47 * ws) * k, by + (0.06 + 0.5 * ws) * k, -0.1 * k], [sd * (0.09 + 0.24 * ws) * k, by + (0.06 + 0.16 * ws) * k, -0.14 * k], [sd * 0.1 * k, by, -0.06 * k]], 0.02, hexMix(bd, dk, 0.3), { edge: ac }); }
        bone = 0; B(6, 'tail', [0, by, -0.16 * k]);
        if (t === 0) cone([0, by, -0.14], [0, 0.2, -1], 0.12, 0.04, hexMix(bd, dk, 0.3));
        else for (const sx of (t === 1 ? [-1, 1] : [-1, 0, 1])) { const e = [sx * 0.12, by - 0.02 + (sx === 0 ? 0.06 : 0), -0.7 * k - (sx === 0 ? 0.16 : 0)]; tube([[sx * 0.02, by, -0.15 * k], [sx * 0.07, by - 0.06, -0.45 * k], e], [0.012, 0.008, 0.006], dk, { cap0: 'none', cap1: 'round' }); loop([e[0], e[1], e[2] - 0.06], X, Y, 0.055 * k, 0.055 * k, 0.012, ac, G); }
        bone = 0; grow(0, by + 0.13 * k, -0.04, 0.04 * k);
      } else if (P === 'h_annulet') { // a ring that woke: one ring round a small bright self, then two rings linked, then an armillary of them turning
        kind = 'floater'; flyer = true; hover = 0.3; legLen = 0.4; const R = 0.2 + t * 0.05, cy = 0.5 + t * 0.05;
        loop([0, cy, 0], X, Y, R, R, 0.03 + t * 0.005, brass); for (let i = 0; i < 4 + t * 2; i++) { const a = i / (4 + t * 2) * 6.283 + 0.4; ball(Math.cos(a) * R, cy + Math.sin(a) * R, 0.02, 0.034, ac, G); }
        if (t >= 1) loop([0, cy, 0], Z, Y, R * 0.86, R * 0.86, 0.028, hexMix(brass, '#ffffff', 0.35));
        if (t === 2) { B(6, 'spin', [0, cy, 0], { speed: 1.3 }); loop([0, cy, 0], X, Z, R * 1.32, R * 1.32, 0.025, ac, G); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; grow(Math.cos(a) * R * 1.32, cy, Math.sin(a) * R * 1.32, 0.05); } bone = 0; }
        B(1, 'head', [0, cy, 0]); ball(0, cy, 0, 0.1 + t * 0.02, bd, { under: bl }); look(0.045, cy + 0.015, 0.088 + t * 0.018, 0.034, { brow: t === 2 ? dk : null }); smile(cy - 0.05, 0.1 + t * 0.02, 0.02); bone = 0;
        if (t < 2) grow(0, cy + R + 0.07, 0, 0.045 + t * 0.01); else arc((u) => { const a = -0.2 + u * 3.54; return [Math.cos(a) * 0.14, cy + R + 0.12 + Math.sin(a) * 0.14, 0]; }, 8, 0.035, ac, G);
      } else if (P === 'h_sundog') { // a sun dog, the bright false sun that sits beside the real one: here it is a pup's head of light with its two mock suns
        kind = 'floater'; flyer = true; hover = 0.3; legLen = 0.4; const k = 1 + t * 0.12, cy = 0.5 + t * 0.04, fur = hexMix(bd, ac, 0.25), mx = 0.36 * k + t * 0.05;
        if (t === 2) { ring(0, cy, -0.06, mx, mx, 0.018, ac, G); for (let i = 0; i < 9; i++) { const a = 0.3 + i / 8 * 2.54; cone([Math.cos(a) * 0.17 * k, cy + Math.sin(a) * 0.15 * k, -0.08], [Math.cos(a), Math.sin(a), -0.4], 0.17, 0.04, ac, G); } for (const sd of [-1, 1]) { ball(sd * 0.1, cy - 0.27 * k, 0.1, 0.055, fur, { under: bl }); ball(sd * 0.1, cy - 0.29 * k, 0.14, 0.03, pale, { n: 2 }); } }
        tube([[0, cy - 0.02, -0.14 * k], [0.04, cy + 0.04, -0.34 * k], [0, cy + 0.16, -0.46 * k]], [0.09 * k, 0.06 * k, 0.004], ac, { emis: true, cap0: 'none', cap1: 'none' });
        for (const sd of [-1, 1]) { ball(sd * mx, cy, 0, 0.04 + t * 0.015, ac, G); if (t > 0) tube([[sd * (mx - 0.12), cy, 0], [sd * mx, cy, 0], [sd * (mx + 0.16 + t * 0.05), cy, 0]], [0.003, 0.02, 0.003], '#fff6c8', { emis: true, segs: 4, cap0: 'none', cap1: 'none' }); }
        if (t === 1) arc((u) => { const a = 0.6 + u * 1.94; return [Math.cos(a) * mx, cy + Math.sin(a) * mx, -0.04]; }, 9, 0.02, ac, G);
        B(1, 'head', [0, cy, -0.05]); blob(-0.18 * k, cy - 0.15 * k, -0.16 * k, 0.18 * k, cy + 0.15 * k, 0.14 * k, 1, fur, { under: bl }); blob(-0.08 * k, cy - 0.12 * k, 0.06 * k, 0.08 * k, cy, 0.26 * k + t * 0.03, 0.9, pale, { n: 3 }); ball(0, cy - 0.03 * k, 0.26 * k + t * 0.03, 0.03 * k, dk, { n: 2 });
        look(0.08 * k, cy + 0.03 * k, 0.115 * k, 0.04 * k + (t === 0 ? 0.01 : 0), { brow: t === 2 ? dk : null });
        for (const sd of [-1, 1]) { if (t < 2) tube([[sd * 0.14 * k, cy + 0.1 * k, -0.02], [sd * 0.24 * k, cy + 0.04 * k, 0], [sd * 0.26 * k, cy - 0.1 * k, 0.02]], [[0.05, 0.02], [0.05, 0.02], [0.03, 0.015]], hexMix(fur, dk, 0.3), { cap0: 'none', cap1: 'round' }); else plate([[sd * 0.08 * k, cy + 0.12 * k, -0.02], [sd * 0.2 * k, cy + 0.1 * k, -0.04], [sd * 0.17 * k, cy + 0.34 * k, -0.08]], 0.025, fur, { edge: ac }); }
        grow(0, cy + 0.15 * k + 0.04 + (t === 2 ? 0.06 : 0), 0, 0.04 + t * 0.008); bone = 0;
      } else if (P === 'h_halite') { // rock salt grows in cubes: one cube with a face, a cluster of them, then a great one with a crown and cubes in orbit
        kind = 'floater'; flyer = true; hover = 0.3; legLen = 0.4; const a = 0.17 + t * 0.04, cy = 0.5 + t * 0.05, salt = hexMix(bd, '#ffffff', 0.22);
        const cube = (x, y, z, h, c) => blob(x - h, y - h, z - h, x + h, y + h, z + h, 0.12, c, { n: 2 });
        cube(0, cy, 0, a, salt);
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tube([[sx * a, cy + sy * a, -a], [sx * a, cy + sy * a, a]], [0.012, 0.012], ac, { emis: true, segs: 4 });
        for (const q of [-1, 1]) { tube([[q * a, cy - a, a], [q * a, cy + a, a]], [0.012, 0.012], ac, { emis: true, segs: 4 }); tube([[-a, cy + q * a, a], [a, cy + q * a, a]], [0.012, 0.012], ac, { emis: true, segs: 4 }); }
        look(a * 0.45, cy + a * 0.1, a, 0.04 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(cy - a * 0.4, a + 0.012, 0.025);
        if (t === 1) { cube(a * 0.9, cy + a * 0.9, -a * 0.5, a * 0.5, hexMix(salt, ac, 0.3)); cube(-a * 1.0, cy - a * 0.6, -a * 0.3, a * 0.42, salt); cube(a * 0.3, cy - a * 1.05, a * 0.2, a * 0.36, hexMix(salt, ac, 0.3)); }
        if (t === 2) { B(6, 'spin', [0, cy, 0], { speed: 1.1 }); for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283; cube(Math.cos(an) * a * 2.1, cy + (i % 2 ? 0.08 : -0.08), Math.sin(an) * a * 2.1, a * 0.3, i % 2 ? salt : hexMix(salt, ac, 0.4)); } bone = 0;
          for (const [dx, dz, k2] of [[0, 0, 1], [0.1, 0.06, 0.7], [-0.1, -0.05, 0.7], [0.02, -0.12, 0.55], [-0.04, 0.12, 0.5]]) cone([dx, cy + a, dz], [dx, 1, dz], 0.3 * k2, 0.06, ac, { emis: true, segs: 4 }); }
        else grow(t === 1 ? -0.06 : 0, cy + a + 0.04, 0, 0.045);
      } else if (P === 'h_brine') { // the brine shrimp, the one thing that thrives in a salt sea: a paddling speck, a feather-legged swimmer, then a regent with ringed feelers
        kind = 'fish'; hover = 0.2; legLen = 0.4; sway = { amp: 0.05 * s, freq: 4 / s, speed: 7, from: 0.1 * s }; const cy = 0.42;
        if (t === 0) { blob(-0.12, cy - 0.12, -0.2, 0.12, cy + 0.12, 0.16, 1, bd, { under: bl }); cone([0, cy, -0.18], [0, 0, -1], 0.16, 0.05, bd);
          for (const sd of [-1, 1]) { tube([[sd * 0.08, cy + 0.04, 0.1], [sd * 0.26, cy + 0.12, 0.12], [sd * 0.36, cy + 0.02, 0.0]], [0.02, 0.015, 0.01], rock, { cap0: 'round', cap1: 'round' }); for (const q of [-1, 0, 1]) cone([sd * 0.36, cy + 0.02, 0], [sd * 0.6, q * 0.5 - 0.2, -0.5], 0.09, 0.012, glass, G); }
          look(0.06, cy + 0.03, 0.135, 0.04); grow(0, cy + 0.15, -0.04, 0.04); }
        else { const n = 6 + (t - 1) * 3, r0 = 0.085 + (t - 1) * 0.012; let z = 0.14, ly = cy;
          for (let i = 0; i < n; i++) { const u = i / (n - 1), r = r0 * (1 - u * 0.6), y = cy + Math.sin(u * 2.4) * 0.06; if (i) z -= r * 1.5; ly = y; ball(0, y, z, r, i % 2 ? bd : hexMix(bd, pale, 0.5), { under: bl });
            if (i < n - 2) for (const sd of [-1, 1]) plate([[sd * r * 0.7, y - r * 0.6, z], [sd * (r + 0.12), y - r - 0.1, z - 0.03], [sd * r * 0.4, y - r - 0.02, z - 0.05]], 0.012, glass, G);
            if (i === Math.floor(n * 0.6)) ball(0, y - r * 0.9, z, r * 0.9, ac, G); }
          for (const sd of [-1, 1]) tube([[0, ly, z], [sd * 0.08, ly + 0.02, z - 0.2 - (t - 1) * 0.15]], [0.02, 0.004], ac, { emis: true, cap0: 'round', cap1: 'none' });
          B(1, 'head', [0, cy, 0.1]); ball(0, cy, 0.18, r0 * 1.15, bd, { under: bl }); for (const sd of [-1, 1]) { tube([[sd * 0.05, cy + 0.04, 0.2], [sd * 0.14, cy + 0.1, 0.24]], [0.016, 0.014], bd, { cap1: 'round' }); ball(sd * 0.14, cy + 0.1, 0.235, 0.042, bd, { n: 3 }); }
          look(0.14, cy + 0.1, 0.262, 0.036, { brow: t === 2 ? dk : null });
          for (const sd of [-1, 1]) { tube([[sd * 0.04, cy + 0.06, 0.22], [sd * 0.1, cy + 0.26, 0.3], [sd * 0.06, cy + 0.4 + (t - 1) * 0.1, 0.16]], [0.012, 0.01, 0.006], rock, { cap1: 'round' }); if (t === 2) loop([sd * 0.1, cy + 0.26, 0.3], X, Z, 0.04, 0.04, 0.01, ac, G); }
          if (t === 2) loop([0, cy + 0.2, 0.14], X, Z, 0.09, 0.09, 0.014, ac, G);
          bone = 0; grow(0, cy + r0 + 0.03, 0.0, 0.04); }
      } else if (P === 'h_lens') { // the pupfish of desert pools, in a sea like a lens: its sides turn to glass, and at last it throws a spectrum for a tail
        kind = 'fish'; hover = 0.2; legLen = 0.4; sway = { amp: 0.04 * s, freq: 4 / s, speed: 7, from: 0.0 }; const cy = 0.45, fin = hexMix(bd, ac, 0.4);
        if (t === 0) { blob(-0.1, cy - 0.12, -0.2, 0.1, cy + 0.12, 0.2, 1, bd, { under: bl }); look(0.06, cy + 0.03, 0.15, 0.04); smile(cy - 0.04, 0.2, 0.02);
          B(6, 'tail', [0, cy, -0.18]); plate([[0, cy, -0.18], [0, cy + 0.12, -0.36], [0, cy - 0.12, -0.36]], 0.02, fin, { edge: ac }); bone = 0; plate([[0, cy + 0.1, 0.04], [0, cy + 0.2, -0.06], [0, cy + 0.1, -0.12]], 0.02, fin, { edge: ac });
          for (const sd of [-1, 1]) ball(sd * 0.085, cy, 0.0, 0.05, glass, G); grow(0, cy + 0.15, 0.1, 0.035); }
        else { const R = 0.22 + (t - 1) * 0.06; blob(-0.07, cy - R, -R, 0.07, cy + R, R, 1, bd, { under: bl });
          for (const sd of [-1, 1]) { blob(sd * 0.05 - 0.03, cy - R * 0.62, -R * 0.62, sd * 0.05 + 0.03, cy + R * 0.62, R * 0.62, 1, glass, { emis: true, n: 5 }); loop([sd * 0.075, cy, 0], Y, Z, R * 0.64, R * 0.64, 0.014, brass); if (t === 2) loop([sd * 0.085, cy, 0], Y, Z, R * 0.36, R * 0.36, 0.01, ac, G); }
          B(1, 'head', [0, cy, R * 0.7]); ball(0, cy, R * 0.92, 0.085, bd, { under: bl }); look(0.05, cy + 0.03, R * 0.92 + 0.055, 0.032, { brow: t === 2 ? dk : null }); smile(cy - 0.03, R * 0.92 + 0.083, 0.018); bone = 0;
          plate([[0, cy + R * 0.9, 0.06], [0, cy + R + 0.14, -0.1], [0, cy + R * 0.9, -0.16]], 0.02, fin, { edge: ac }); plate([[0, cy - R * 0.9, 0.06], [0, cy - R - 0.12, -0.1], [0, cy - R * 0.9, -0.16]], 0.02, fin, { edge: ac });
          B(6, 'tail', [0, cy, -R]);
          if (t === 1) plate([[0, cy, -R + 0.02], [0, cy + 0.16, -R - 0.2], [0, cy - 0.16, -R - 0.2]], 0.02, fin, { edge: ac });
          else { const cols = ['#ff6a6a', '#ffb04a', '#ffe66a', '#7ae87a', '#6ad0ff', '#b08aff']; for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 1.6; plate([[0, cy, -R + 0.02], [0, cy + Math.sin(a - 0.16) * 0.36, -R - Math.cos(a - 0.16) * 0.36], [0, cy + Math.sin(a + 0.16) * 0.36, -R - Math.cos(a + 0.16) * 0.36]], 0.015, cols[i], G); } }
          bone = 0; grow(0, cy + R + 0.05, 0.12, 0.04); }
      }
      /* ---- more of the Halo's own ---- */
      if (P === 'h_oryx') { // the oryx, masked and sabre-horned: the horns lengthen, then bend to meet and hold the sun between them
        kind = 'quadruped'; const leg = 0.34 + t * 0.14, L = 0.6 + t * 0.12, w = 0.14 + t * 0.02;
        leg4(leg, w * 0.7, L * 0.34, -L * 0.34, 0.04 + t * 0.005, hexMix(bd, dk, 0.3), dk, { toe: 1.5 });
        blob(-w, leg - 0.05, -L / 2, w, leg + 0.27 + t * 0.03, L / 2, 1, bd, { under: bl }); for (const sd of [-1, 1]) tube([[sd * w * 0.97, leg + 0.06, -L * 0.36], [sd * w * 1.0, leg + 0.07, 0], [sd * w * 0.95, leg + 0.08, L * 0.36]], [0.014, 0.02, 0.014], dk, { segs: 4, cap0: 'round', cap1: 'round' });
        const ny = leg + 0.22, hy = leg + 0.46 + t * 0.12, hz = L / 2 + 0.14;
        tube([[0, ny, L / 2 - 0.08], [0, (ny + hy) / 2, L / 2 + 0.06], [0, hy - 0.05, hz - 0.05]], [0.1, 0.08, 0.075], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.05, hz - 0.1]); blob(-0.1, hy - 0.09, hz - 0.12, 0.1, hy + 0.1, hz + 0.08, 1, pale, { under: bl }); blob(-0.06, hy - 0.11, hz, 0.06, hy + 0.0, hz + 0.24, 0.9, pale, { n: 3 }); ball(0, hy - 0.05, hz + 0.24, 0.026, dk, { n: 2 });
        tube([[0, hy + 0.06, hz + 0.07], [0, hy - 0.0, hz + 0.16], [0, hy - 0.03, hz + 0.23]], [0.03, 0.028, 0.02], dk, { segs: 5, cap0: 'round', cap1: 'round' }); for (const sd of [-1, 1]) { ball(sd * 0.085, hy - 0.02, hz + 0.02, 0.04, dk, { n: 3 }); plate([[sd * 0.09, hy + 0.06, hz - 0.07], [sd * 0.24, hy + 0.1, hz - 0.12], [sd * 0.1, hy + 0.0, hz - 0.09]], 0.02, bd, { edge: pale }); }
        look(0.075, hy + 0.03, hz + 0.045, 0.03 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null });
        if (t === 0) for (const sd of [-1, 1]) cone([sd * 0.045, hy + 0.09, hz - 0.03], [sd * 0.1, 1, -0.4], 0.1, 0.022, brass);
        else if (t === 1) for (const sd of [-1, 1]) { tube([[sd * 0.045, hy + 0.09, hz - 0.03], [sd * 0.07, hy + 0.36, hz - 0.2], [sd * 0.1, hy + 0.62, hz - 0.4]], [0.028, 0.022, 0.006], brass, { cap0: 'flat', cap1: 'round', segs: 6 }); for (let j = 1; j < 4; j++) loop([sd * (0.045 + j * 0.012), hy + 0.09 + j * 0.11, hz - 0.03 - j * 0.075], X, Z, 0.03 - j * 0.004, 0.03 - j * 0.004, 0.008, ac, G); }
        else { for (const sd of [-1, 1]) arc((u) => { const a = u * 2.7; return [sd * (0.04 + Math.sin(a) * 0.24), hy + 0.1 + (1 - Math.cos(a)) * 0.3, hz - 0.05 - u * 0.06]; }, 10, 0.036, brass); ball(0, hy + 0.42, hz - 0.09, 0.12, ac, G); ring(0, hy + 0.42, hz - 0.09, 0.17, 0.17, 0.016, '#fff6c8', G); grow(0, hy + 0.72, hz - 0.1, 0.05); }
        bone = 0; if (t < 2) grow(0, leg + 0.3 + t * 0.03, -L * 0.1, 0.05 + t * 0.01);
        B(6, 'tail', [0, leg + 0.2, -L / 2]); tube([[0, leg + 0.2, -L / 2 + 0.02], [0, leg + 0.06, -L / 2 - 0.07], [0, leg - 0.1, -L / 2 - 0.06]], [0.022, 0.018, 0.014], bd, { cap0: 'none', cap1: 'round' }); ball(0, leg - 0.12, -L / 2 - 0.06, 0.035, dk, { n: 2 }); bone = 0;
      } else if (P === 'h_tortoise') { // the desert tortoise, whose shell keeps a ring for every year: the rings turn to brass, and the dome opens a slit to watch the sun
        kind = 'quadruped'; const w = 0.22 + t * 0.05, L = 0.5 + t * 0.12, hh = 0.26 + t * 0.1, y0 = 0.08 + t * 0.03;
        leg4(y0 + 0.04, w * 0.85, L * 0.3, -L * 0.3, 0.05, rock, dk, { splay: 0.3, toe: 1.5, knee: 0 });
        blob(-w, y0, -L / 2, w, y0 + hh, L / 2, 1, bd, { under: rock, split: -0.4 });
        if (t > 0) for (let j = 0; j < 2 + t; j++) { const c = -0.1 + j * 0.3, f = Math.sqrt(Math.max(0.02, 1 - c * c)) * 1.01; loop([0, y0 + hh / 2 + c * hh / 2, 0], X, Z, w * f, L / 2 * f, 0.012, t === 2 ? brass : rock); }
        if (t === 2) { const p = []; for (let i = 0; i <= 8; i++) { const a = 0.5 + i / 8 * 1.3; p.push([0, y0 + hh / 2 + Math.sin(a) * hh / 2 * 1.01, Math.cos(a) * L / 2 * 1.01]); } tube(p, p.map(() => 0.022), ac, { emis: true, segs: 5, cap0: 'round', cap1: 'round' }); plate([[0, y0 + hh, 0.04], [0, y0 + hh + 0.26, -0.12], [0, y0 + hh - 0.02, -0.14]], 0.02, brass, { edge: ac }); grow(0, y0 + hh + 0.3, -0.12, 0.045); }
        else grow(0, y0 + hh + 0.02, 0, 0.045 + t * 0.01);
        const hy = y0 + 0.14 + t * 0.03, hz = L / 2 + 0.12; tube([[0, y0 + 0.1, L / 2 - 0.06], [0, hy - 0.02, hz - 0.06]], [0.07, 0.06], rock, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy, L / 2]); blob(-0.09, hy - 0.07, hz - 0.08, 0.09, hy + 0.08, hz + 0.1, 1, hexMix(bd, rock, 0.5), { under: bl }); look(0.06, hy + 0.03, hz + 0.055, 0.03 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(hy - 0.035, hz + 0.1, 0.025); bone = 0;
        B(6, 'tail', [0, y0 + 0.08, -L / 2]); cone([0, y0 + 0.08, -L / 2 + 0.02], [0, -0.2, -1], 0.1, 0.03, rock); bone = 0;
      } else if (P === 'h_dune') { // a dune that walks with the wind: a ripple of sand, a crescent barchan, then a great one crested with lightning glass
        kind = 'blob'; legLen = 0.1; const k = 1 + (t - 1) * 0.2;
        if (t === 0) { blob(-0.24, 0, -0.2, 0.24, 0.26, 0.2, 1, bd, { under: rock, tap: [1.2, 0.5] }); for (let j = 0; j < 3; j++) tube([[-0.16 + j * 0.02, 0.05 + j * 0.035, 0.17 - j * 0.02], [0, 0.04 + j * 0.035, 0.2 - j * 0.02], [0.16 - j * 0.02, 0.05 + j * 0.035, 0.17 - j * 0.02]], [0.006, 0.01, 0.006], rock, { segs: 4 });
          arc((u) => { const a = u * 2.6; return [0, 0.26 + Math.sin(a) * 0.06, -0.04 + (1 - Math.cos(a)) * 0.07]; }, 6, 0.03, pale); look(0.08, 0.17, 0.125, 0.038); grow(0.1, 0.25, -0.06, 0.04); }
        else { blob(-0.34 * k, 0, -0.28 * k, 0.34 * k, 0.36 * k, 0.12 * k, 1, bd, { under: rock, tap: [1.15, 0.4] });
          for (const sd of [-1, 1]) tube([[sd * 0.25 * k, 0.1, -0.02], [sd * 0.37 * k, 0.07, 0.2 * k], [sd * 0.3 * k, 0.03, 0.42 * k]], [0.12 * k, 0.085 * k, 0.02], bd, { cap0: 'round', cap1: 'round' });
          arc((u) => { const a = (u - 0.5) * 2.4; return [Math.sin(a) * 0.24 * k, 0.36 * k - Math.abs(Math.sin(a)) * 0.07, -0.08 * k - (1 - Math.cos(a)) * 0.04]; }, 9, 0.022, pale);
          look(0.09 * k, 0.2 * k, 0.085 * k, 0.04, { brow: t === 2 ? dk : null }); smile(0.11 * k, 0.118 * k, 0.03);
          if (t === 2) for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; cone([Math.sin(a) * 0.24 * k, 0.34 * k - Math.abs(Math.sin(a)) * 0.07, -0.08 * k], [Math.sin(a) * 0.4, 1, -0.2], 0.16 + (i % 2) * 0.1, 0.035, glass, { emis: true, segs: 4 }); }
          grow(0, 0.4 * k + (t === 2 ? 0.2 : 0), -0.08 * k, 0.045 + t * 0.008); }
      } else if (P === 'h_lamp') { // an oil lamp that lit itself: a small lamp on two feet, one with hands, then a brazier that walks crowned in flame
        kind = 'biped'; const hip = 0.1 + t * 0.1, top = hip + 0.26 + t * 0.04; leg2(hip, 0.08, 0.035, brass, dk);
        blob(-0.2, hip - 0.02, -0.16, 0.2, top, 0.16, 1, bd, { under: brass, tap: [0.8, 1.1] }); hring(0, top - 0.03, 0, 0.17, 0.02, brass);
        tube([[0, hip + 0.12, 0.12], [0, hip + 0.18, 0.3], [0, hip + 0.27, 0.4]], [0.07, 0.045, 0.03], bd, { cap0: 'none', cap1: 'flat' }); ball(0, hip + 0.3, 0.41, 0.04, ac, G); cone([0, hip + 0.31, 0.41], [0, 1, 0.1], 0.12 + t * 0.03, 0.035, ac, G);
        loop([0, hip + 0.14, -0.2], Y, Z, 0.09, 0.08, 0.02, brass); look(0.095, hip + 0.19 + t * 0.02, 0.14, 0.036, { brow: t === 2 ? dk : null });
        blob(-0.1, top - 0.02, -0.09, 0.1, top + 0.07, 0.09, 1, brass, { n: 3 });
        if (t > 0) arm2(top - 0.1, 0.2, 0.16 + t * 0.05, 0.03, brass, dk, { out: 0.3 });
        if (t === 2) { for (const [dx, dz, q] of [[0, 0, 1], [0.07, 0.03, 0.7], [-0.07, -0.02, 0.7], [0.02, -0.07, 0.55], [-0.03, 0.07, 0.5]]) cone([dx, top + 0.05, dz], [dx, 1, dz], 0.34 * q, 0.07, q === 1 ? ac : '#fff6c8', G); for (const sd of [-1, 1]) loop([sd * 0.22, hip + 0.16, 0], X, Y, 0.06, 0.06, 0.016, brass); grow(0, top + 0.44, 0, 0.045); }
        else { ball(0, top + 0.09, 0, 0.035, brass, { n: 2 }); grow(0, top + 0.16, 0, 0.04 + t * 0.008); }
      } else if (P === 'h_cactus') { // a cactus that pulled up its roots: a barrel in flower, a saguaro with two arms, then a tall one haloed in blossom
        kind = 'biped'; const hip = 0.08 + t * 0.05; leg2(hip, 0.08, 0.035, rock, dk);
        const flower = (x, y, z, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; ball(x + Math.cos(a) * r, y, z + Math.sin(a) * r, r * 0.7, pale, { n: 2 }); } ball(x, y + r * 0.3, z, r * 0.6, ac, G); };
        if (t === 0) { blob(-0.2, hip - 0.02, -0.2, 0.2, hip + 0.36, 0.2, 1, bd, { under: bl }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39, c = Math.cos(a), sn = Math.sin(a); if (sn > 0.6) continue; tube([[c * 0.17, hip + 0.03, sn * 0.17], [c * 0.205, hip + 0.17, sn * 0.205], [c * 0.15, hip + 0.33, sn * 0.15]], [0.008, 0.012, 0.008], rock, { segs: 4 }); cone([c * 0.2, hip + 0.2, sn * 0.2], [c, 0.2, sn], 0.05, 0.008, pale); }
          look(0.075, hip + 0.19, 0.185, 0.038); smile(hip + 0.1, 0.2, 0.025); flower(0, hip + 0.38, 0, 0.05); }
        else { const top = hip + 0.6 + (t - 1) * 0.25, sh = hip + 0.28 + (t - 1) * 0.1; tube([[0, hip, 0], [0, (hip + top) / 2, 0], [0, top, 0]], [0.15, 0.15, 0.13], bd, { cap0: 'round', cap1: 'round', segs: 12 }); core(-0.15, hip, -0.15, 0.15, top - 0.36, 0.15);
          for (const x of [-0.07, 0, 0.07]) tube([[x, hip + 0.04, Math.sqrt(0.0225 - x * x) + 0.002], [x * 0.9, top - 0.3, Math.sqrt(0.0225 - x * x) + 0.002]], [0.007, 0.007], rock, { segs: 3 });
          for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.12, sh, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd }); const ay = sh + 0.24 + (t - 1) * 0.1 + (sd > 0 ? 0.06 : 0); tube([[sd * 0.1, sh, 0], [sd * 0.3, sh - 0.01, 0], [sd * 0.33, ay, 0]], [0.07, 0.075, 0.065], bd, { cap0: 'none', cap1: 'round', segs: 8 }); flower(sd * 0.33, ay + 0.07, 0, 0.04); }
          B(1, 'head', [0, top - 0.3, 0]); look(0.06, top - 0.18, 0.125, 0.034, { brow: t === 2 ? dk : null }); smile(top - 0.27, 0.15, 0.025); bone = 0;
          flower(0, top + 0.03, 0, 0.055); if (t === 2) { loop([0, top + 0.12, 0], X, Z, 0.26, 0.26, 0.014, brass); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; flower(Math.cos(a) * 0.26, top + 0.13, Math.sin(a) * 0.26, 0.03); } } }
      } else if (P === 'h_rope') { // the charmer's rope: a coil hiding in its basket, a rope that stands, then one that rears with a hood and looks back at you
        kind = 'serpent'; sway = null; legLen = 0.2; const bh = 0.26 + t * 0.03, RK = rgb(rock), BDc = rgb(bd), H = t === 0 ? 0.12 : t === 1 ? 0.5 : 0.9, hy = bh + H;
        blob(-0.2, 0, -0.2, 0.2, bh, 0.2, 0.75, rock, { tap: [0.8, 1.1], n: 4 }); hring(0, bh - 0.01, 0, 0.215, 0.022, brass); for (let j = 1; j < 3; j++) hring(0, bh * j / 3, 0, 0.19 + j * 0.008, 0.01, dk);
        if (t === 2) for (const sd of [-1, 1]) loop([sd * 0.24, bh * 0.6, 0], X, Y, 0.05, 0.05, 0.014, ac, G);
        if (t === 0) { hring(0, bh + 0.02, 0, 0.13, 0.045, bd); hring(0, bh + 0.07, 0, 0.08, 0.04, hexMix(bd, rock, 0.4)); }
        else { const p = []; for (let i = 0; i <= 10; i++) { const u = i / 10; p.push([Math.sin(u * 5) * 0.05 * (1 - u), bh - 0.04 + u * H, Math.cos(u * 4) * 0.04 * (1 - u) + (t === 2 ? u * u * 0.1 : 0)]); } tube(p, p.map(() => 0.05), bd, { segs: 8, cap0: 'none', cap1: 'round', shade: (q, nx, ny, nz, u) => Math.floor(u * 16 + Math.atan2(nz, nx) / 6.283 * 2 + 4) % 2 ? RK : BDc }); hring(0, bh + 0.01, 0, 0.1, 0.04, bd); }
        const hz = t === 2 ? 0.14 : 0.02;
        if (t === 2) { const pts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pts.push([Math.cos(a) * 0.2, hy - 0.1 + Math.sin(a) * 0.24, hz - 0.07]); } plate(pts, 0.02, hexMix(bd, ac, 0.4), { edge: ac }); for (let i = 0; i < 5; i++) ball((i - 2) * 0.07, hy - 0.1 + (i % 2) * 0.1, hz - 0.045, 0.022, ac, G); }
        B(1, 'head', [0, hy - 0.06, hz - 0.04]); ball(0, hy, hz + 0.02, 0.1 + t * 0.008, bd, { under: bl }); look(0.055, hy + 0.025, hz + 0.1 + t * 0.006, 0.034 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(hy - 0.04, hz + 0.118 + t * 0.008, 0.022);
        if (t > 0) { tube([[0, hy - 0.06, hz + 0.11], [0, hy - 0.08, hz + 0.19]], [0.008, 0.006], '#e04a5a', { segs: 3 }); }
        grow(0, hy + 0.13 + (t === 2 ? 0.06 : 0), hz, 0.04 + t * 0.008); bone = 0;
      } else if (P === 'h_ammonite') { // the ammonite, a ring wound on itself: ribbed, then ringed in brass, then turned to fool's gold with a sun at its heart
        kind = 'serpent'; sway = null; legLen = 0.2; const Rm = 0.24 + t * 0.06, cy = Rm * 1.3, cz = -0.06, A = 13 + t * 3, N = 44, p = [], rr = [], RK = rgb(rock), BDc = rgb(t === 2 ? hexMix(bd, ac, 0.45) : bd), a0 = -0.9;
        for (let i = 0; i <= N; i++) { const a = i / N * A, R = Rm * Math.exp(-0.1 * a); p.push([0, cy + Math.sin(a0 + a) * R, cz + Math.cos(a0 + a) * R]); rr.push(R * 0.3); }
        tube(p, rr, bd, { segs: 10, cap0: 'round', cap1: 'round', shade: (q, nx, ny, nz, u) => Math.floor(u * 70) % 2 ? RK : BDc });
        if (t > 0) for (let i = 2; i < 12; i += 3) loop(p[i], X, [0, Math.cos(a0 + i / N * A), -Math.sin(a0 + i / N * A)], rr[i] * 1.05, rr[i] * 1.05, 0.012, t === 2 ? ac : brass, t === 2 ? G : null);
        if (t === 2) for (const sd of [-1, 1]) { ball(sd * 0.05, cy, cz, 0.07, ac, G); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cone([sd * 0.07, cy + Math.sin(a) * 0.07, cz + Math.cos(a) * 0.07], [sd * 0.4, Math.sin(a), Math.cos(a)], 0.07, 0.02, '#fff6c8', G); } }
        const hy = p[0][1] + 0.03, hz = p[0][2] + 0.1; B(1, 'head', [0, hy, hz - 0.08]); ball(0, hy, hz, 0.1 + t * 0.01, hexMix(bd, pale, 0.4), { under: bl }); look(0.055, hy + 0.03, hz + 0.08 + t * 0.008, 0.034 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null });
        for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.035; tube([[x, hy - 0.05, hz + 0.07], [x * 1.6, hy - 0.1, hz + 0.16], [x * 2, hy - 0.08, hz + 0.24]], [0.016, 0.012, 0.005], pale, { segs: 4, cap0: 'round', cap1: 'none' }); }
        bone = 0; grow(0, cy + Rm * 1.32 + 0.02, cz, 0.045 + t * 0.008);
      } else if (P === 'h_roadrunner') { // the roadrunner: a chick, a streak with a long tail, then one that runs on rings of light
        kind = 'bird'; flyer = false; hover = 0; const leg = t === 0 ? 0.18 : 0.34 + (t - 1) * 0.1, by = leg + 0.08, wc = hexMix(bd, dk, 0.35);
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.07, leg, 0], { phase: sd < 0 ? 0 : Math.PI, len: leg }); tube([[sd * 0.07, leg + 0.02, 0], [sd * 0.07, leg * 0.5, -0.05], [sd * 0.07, 0.03, 0.0]], [0.024, 0.016, 0.014], rock, { cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0.5]) tube([[sd * 0.07, 0.03, 0], [sd * 0.07 + a * 0.06, 0.015, 0.1]], [0.012, 0.006], rock, { segs: 4 }); tube([[sd * 0.07, 0.03, 0], [sd * 0.07, 0.015, -0.07]], [0.012, 0.006], rock, { segs: 4 });
          if (t === 2) loop([sd * 0.07, 0.13, 0], Y, Z, 0.12, 0.12, 0.014, ac, G); }
        bone = 0; legLen = leg;
        blob(-0.11, by - 0.1, -0.2, 0.11, by + 0.11, 0.2, 1, bd, { under: bl }); for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) tube([[sd * 0.1, by + 0.04 - i * 0.03, -0.12 + i * 0.07], [sd * 0.105, by + 0.03 - i * 0.03, -0.02 + i * 0.07]], [0.008, 0.008], wc, { segs: 3 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.1, by + 0.04, 0], { side: sd, fold: -0.1 }); plate([[sd * 0.115, by + 0.08, 0.1], [sd * 0.14, by + 0.04, -0.22], [sd * 0.115, by - 0.06, -0.08]], 0.025, wc, { edge: pale }); } bone = 0;
        const hy = by + 0.22 + (t > 0 ? 0.1 : 0), hz = 0.26; tube([[0, by + 0.04, 0.14], [0, hy - 0.06, hz - 0.04]], [0.07, 0.055], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hy - 0.05, hz - 0.05]); ball(0, hy, hz, 0.09, bd, { under: bl }); look(0.052, hy + 0.02, hz + 0.062, 0.032 + (t === 0 ? 0.01 : 0), { brow: t > 0 ? dk : null }); cone([0, hy - 0.02, hz + 0.08], [0, -0.1, 1], 0.1 + t * 0.04, 0.03, rock);
        for (let i = 0; i < 2 + t; i++) cone([0, hy + 0.07, hz - 0.02 - i * 0.04], [0, 1, -0.7 - i * 0.2], 0.1 + t * 0.03, 0.022, t === 2 ? ac : wc, t === 2 ? G : null); bone = 0;
        B(6, 'tail', [0, by + 0.02, -0.2]); const tl = t === 0 ? 0.14 : 0.42 + (t - 1) * 0.14; tube([[0, by + 0.02, -0.18], [0, by + 0.06 + tl * 0.4, -0.2 - tl * 0.7], [0, by + 0.1 + tl * 0.9, -0.2 - tl]], [[0.05, 0.02], [0.05, 0.015], [0.03, 0.01]], wc, { cap0: 'none', cap1: 'round' });
        if (t > 0) for (let j = 1; j <= 1 + t; j++) { const u = j / (2 + t); loop([0, by + 0.04 + tl * 0.8 * u, -0.19 - tl * u], X, [0, 0.6, 0.8], 0.06, 0.03, 0.01, ac, G); } bone = 0;
        if (t > 0) for (let j = 0; j < 2; j++) hring(0, 0.03, -0.3 - j * 0.22, 0.09 - j * 0.03, 0.02, pale);
        grow(0, by + 0.14, -0.04, 0.04 + t * 0.008);
      } else if (P === 'h_dragonfly') { // the dragonfly of the last pools: a nymph, a darner on wings of glass, then one whose long tail is strung with rings
        if (t === 0) { kind = 'quadruped'; leg4(0.08, 0.1, 0.12, -0.1, 0.02, rock, dk, { splay: 0.6, knee: 0, toe: 1.4 });
          blob(-0.11, 0.05, -0.3, 0.11, 0.22, 0.16, 1, bd, { under: bl, tap: [1, 0.9] }); for (let i = 0; i < 4; i++) hring(0, 0.135, -0.24 + i * 0.07, 0.085 + i * 0.006, 0.008, rock); for (const x of [-0.05, 0, 0.05]) cone([x, 0.12, -0.29], [x * 4, 0.1, -1], 0.12, 0.02, glass, G);
          for (const sd of [-1, 1]) plate([[sd * 0.06, 0.21, 0.04], [sd * 0.12, 0.23, -0.1], [sd * 0.04, 0.21, -0.1]], 0.015, glass, G);
          B(1, 'head', [0, 0.14, 0.14]); blob(-0.12, 0.07, 0.1, 0.12, 0.24, 0.26, 1, bd, { under: bl }); look(0.075, 0.17, 0.225, 0.045); bone = 0; grow(0, 0.26, -0.04, 0.04); }
        else { kind = 'bird'; flyer = true; hover = 0.35; legLen = 0.3; const k = t === 1 ? 1 : 1.2, by = 0.5, n = 6 + (t - 1) * 2;
          ball(0, by, 0.04, 0.1 * k, bd, { under: bl }); for (let i = 0; i < n; i++) { const z = -0.08 - i * 0.09 * k, r = 0.048 * k * (1 - i / (n * 1.6)); ball(0, by - 0.01, z, r, i % 2 ? brass : bd, { n: 3 }); if (t === 2 && i % 2 === 1) loop([0, by - 0.01, z], X, Y, 0.075, 0.075, 0.01, ac, G); }
          for (const sd of [-1, 1]) cone([sd * 0.015, by - 0.01, -0.08 - n * 0.09 * k], [sd * 0.3, 0, -1], 0.08, 0.012, dk);
          B(1, 'head', [0, by + 0.02, 0.1 * k]); ball(0, by + 0.03, 0.17 * k, 0.085 * k, bd, { under: bl }); look(0.06 * k, by + 0.05, 0.225 * k, 0.046 * k, { brow: t === 2 ? dk : null }); if (t === 2) loop([0, by + 0.24, 0.14], X, Z, 0.1, 0.1, 0.014, ac, G); bone = 0;
          for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.06, by + 0.06, 0.02], { side: sd, fold: -0.15 });
            plate([[sd * 0.06, by + 0.07, 0.09], [sd * 0.66 * k, by + 0.5, 0.13], [sd * 0.72 * k, by + 0.46, 0.0], [sd * 0.1, by + 0.06, 0.0]], 0.012, glass, { emis: true, edge: brass }); plate([[sd * 0.06, by + 0.06, -0.02], [sd * 0.66 * k, by + 0.3, -0.06], [sd * 0.7 * k, by + 0.24, -0.2], [sd * 0.1, by + 0.05, -0.1]], 0.012, glass, { emis: true, edge: brass });
            ball(sd * 0.63 * k, by + 0.47, 0.07, 0.022, dk, { n: 2 }); ball(sd * 0.63 * k, by + 0.27, -0.12, 0.022, dk, { n: 2 }); }
          bone = 0; grow(0, by + 0.13 * k, 0.03, 0.04 * k); }
      } else if (P === 'h_mirage') { // a mirage: a shimmer of hot air, then a taller one under a false sun, then a whole oasis that is not there, with its reflection
        kind = 'floater'; flyer = true; hover = 0.2; legLen = 0.4; const n = 3 + t, base = t === 2 ? 0.7 : 0.3, yt = base + (n - 1) * 0.13;
        for (let i = 0; i < n; i++) { const y = base + i * 0.13, x = (i % 2 ? 1 : -1) * 0.035, R = 0.2 - Math.abs(i - (n - 1) / 2) * 0.03 + t * 0.02; blob(x - R, y - 0.065, -R, x + R, y + 0.065, R, 1, i % 2 ? hexMix(bd, pale, 0.5) : bd, { n: 4, under: bl }); }
        look(0.07, yt + 0.005, 0.16 + t * 0.012, 0.036, { brow: t === 2 ? dk : null }); smile(yt - 0.11, 0.2 + t * 0.02, 0.022);
        if (t === 2) { for (let i = 0; i < 3; i++) { const y = base - 0.17 - i * 0.12, x = (i % 2 ? -1 : 1) * 0.035, R = 0.2 - i * 0.045; blob(x - R, y - 0.05, -R, x + R, y + 0.05, R, 1, glass, { n: 4, emis: true }); }
          for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; arc((u) => [Math.cos(a) * u * 0.34, yt + 0.1 + Math.sin(u * 2.6) * 0.16, Math.sin(a) * u * 0.34], 6, 0.03, hexMix(bd, '#6ab04a', 0.5)); } ball(0, yt + 0.12, 0, 0.05, brass, { n: 3 }); }
        if (t > 0) { const sy = yt + (t === 2 ? 0.52 : 0.3); ball(0.2, sy, -0.05, 0.07, ac, G); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([0.2 + Math.cos(a) * 0.08, sy + Math.sin(a) * 0.08, -0.05], [Math.cos(a), Math.sin(a), 0], 0.07, 0.022, ac, G); } }
        grow(t > 0 ? -0.12 : 0, yt + (t === 2 ? 0.36 : 0.13), 0, 0.04 + t * 0.006);
      } else if (P === 'h_pearl') { // a clam of the brine sea, standing open: the pearl it keeps grows into a small sun
        kind = 'fish'; hover = 0.15; legLen = 0.4; sway = null; const k = 1 + t * 0.2, cy = 0.34, sc = hexMix(bd, pale, 0.3), uh = 0.34 * k + t * 0.03;
        blob(-0.22 * k, cy - 0.15 * k, -0.2 * k, 0.22 * k, cy + 0.02, 0.2 * k, 1, bd, { under: rock }); blob(-0.17 * k, cy - 0.04, -0.12 * k, 0.17 * k, cy + 0.08, 0.16 * k, 1, pale, { n: 4 });
        blob(-0.23 * k, cy - 0.03, -0.25 * k, 0.23 * k, cy + uh, -0.11 * k, 1, sc, { under: bd });
        for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.0; tube([[0, cy + 0.02, -0.105 * k], [Math.sin(a) * 0.2 * k, cy + 0.02 + Math.cos(a) * uh * 0.92, -0.118 * k]], [0.008, 0.012], rock, { segs: 4 }); for (const q of [-1, 1]) if (t === 2 || i % 2 === 0) ball(Math.sin(a) * 0.215 * k * (q > 0 ? 1 : 0.6), cy + 0.03 + Math.cos(a) * uh * (q > 0 ? 0.97 : 0.55), -0.115 * k, 0.022, t === 2 ? pale : rock, t === 2 ? G : { n: 2 }); }
        look(0.09 * k, cy + 0.045, 0.145 * k, 0.034 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null }); smile(cy - 0.01, 0.168 * k, 0.022);
        if (t > 0) ball(0, cy + 0.12 + (t - 1) * 0.04, -0.03, 0.06 + (t - 1) * 0.045, t === 2 ? ac : pale, { emis: true, n: 4 });
        if (t === 2) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; cone([Math.cos(a) * 0.1, cy + 0.16 + Math.sin(a) * 0.1, -0.03], [Math.cos(a), Math.sin(a), 0.2], 0.08, 0.022, '#fff6c8', G); }
        grow(0, cy + uh + 0.04, -0.18 * k, 0.04 + t * 0.008);
      } else if (P === 'h_triops') { // the tadpole shrimp, which waits in dry dust for one rain: a shield and two threads, then ring-marked, then crowned
        kind = 'fish'; hover = 0.18; legLen = 0.4; sway = { amp: 0.05 * s, freq: 4 / s, speed: 7, from: -0.05 * s }; const k = 1 + t * 0.18, cy = 0.4, RK = rgb(rock), BDc = rgb(bd);
        blob(-0.19 * k, cy - 0.05, -0.14 * k, 0.19 * k, cy + 0.11 * k, 0.26 * k, 1, bd, { under: bl, tap: [1.1, 0.8] });
        tube([[0, cy + 0.11 * k, 0.22 * k], [0, cy + 0.125 * k, 0.05 * k], [0, cy + 0.1 * k, -0.12 * k]], [0.01, 0.014, 0.01], rock, { segs: 4 });
        if (t > 0) for (const q of [1, 0.55]) loop([0, cy + 0.1 * k, 0.05 * k], X, Z, 0.13 * k * q, 0.15 * k * q, 0.01, brass);
        look(0.05 * k, cy + 0.06 * k, 0.225 * k, 0.03 + (t === 0 ? 0.008 : 0), { brow: t === 2 ? dk : null });
        for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) plate([[sd * 0.1 * k, cy - 0.04, 0.14 * k - i * 0.07 * k], [sd * 0.2 * k, cy - 0.13, 0.12 * k - i * 0.07 * k], [sd * 0.08 * k, cy - 0.06, 0.09 * k - i * 0.07 * k]], 0.01, glass, G);
        tube([[0, cy + 0.01, -0.1 * k], [0, cy, -0.3 * k], [0, cy, -0.46 * k]], [0.075 * k, 0.05 * k, 0.025 * k], bd, { cap0: 'none', cap1: 'round', segs: 8, shade: (q, nx, ny, nz, u) => Math.floor(u * 10) % 2 ? RK : BDc });
        for (const sd of [-1, 1]) { const e = [sd * (0.12 + t * 0.03), cy + 0.02, -0.46 * k - 0.3 - t * 0.12]; tube([[0, cy, -0.45 * k], [sd * 0.06, cy + 0.01, -0.46 * k - 0.14], e], [0.016, 0.01, 0.003], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'none' }); if (t === 2) loop([sd * 0.07, cy + 0.01, -0.46 * k - 0.16], X, Y, 0.035, 0.035, 0.008, brass); }
        if (t === 2) for (let i = 0; i < 3; i++) cone([(i - 1) * 0.06, cy + 0.1 * k, 0.16 * k], [(i - 1) * 0.4, 1, 0.2], 0.12, 0.028, ac, G);
        grow(0, cy + 0.13 * k, -0.02, 0.04 + t * 0.006);
      }
      /* ---- the great ones: one of each, a body nothing else has ---- */
      if (P === 'x_rex') { // Tyrannorex, the tyrant of the Lost World: all head and jaw, a ridge of live embers down its back
        const hip = 0.62, hy = hip + 0.62, hz = 0.72, RK = rgb(dk), BDc = rgb(bd), BLc = rgb(bl);
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.2, hip, -0.05], { phase: sd < 0 ? 0 : Math.PI, len: hip }); blob(sd * 0.2 - 0.15, hip - 0.28, -0.3, sd * 0.2 + 0.15, hip + 0.16, 0.14, 1, bd, { under: bl });
          tube([[sd * 0.21, hip - 0.2, -0.08], [sd * 0.23, hip * 0.42, -0.22], [sd * 0.21, 0.1, 0.0]], [0.11, 0.075, 0.07], hexMix(bd, dk, 0.4), { cap0: 'none', cap1: 'round' }); blob(sd * 0.21 - 0.11, 0, -0.12, sd * 0.21 + 0.11, 0.12, 0.3, 0.6, dk, { n: 2 }); for (const a of [-0.07, 0, 0.07]) cone([sd * 0.21 + a, 0.05, 0.28], [a * 2, -0.1, 1], 0.1, 0.028, '#f1e8d4'); }
        bone = 0; legLen = hip;
        blob(-0.25, hip - 0.06, -0.52, 0.25, hip + 0.46, 0.38, 1, bd, { under: bl }); blob(-0.21, hip + 0.04, 0.1, 0.21, hip + 0.5, 0.5, 1, bd, { under: bl });
        for (let i = 0; i < 6; i++) { const z = -0.44 + i * 0.15; tube([[-0.2, hip + 0.3, z], [0, hip + 0.47, z], [0.2, hip + 0.3, z]], [0.012, 0.03, 0.012], dk, { segs: 5, cap0: 'round', cap1: 'round' }); cone([0, hip + 0.45, z + 0.07], [0, 1, -0.3], 0.16 + (i % 2) * 0.06, 0.05, ac, { emis: true, segs: 4 }); }
        for (let i = 0; i < 3; i++) grow(0, hip + 0.62, -0.3 + i * 0.26, 0.06);
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.2, hip + 0.16, 0.4], { phase: sd < 0 ? 0 : Math.PI, side: sd, amp: 0.2 }); tube([[sd * 0.2, hip + 0.16, 0.4], [sd * 0.25, hip + 0.04, 0.5], [sd * 0.24, hip - 0.02, 0.58]], [0.04, 0.032, 0.026], bd, { cap0: 'round', cap1: 'round' }); for (const a of [-1, 1]) cone([sd * 0.24, hip - 0.03, 0.58], [a * 0.3, -0.6, 1], 0.05, 0.012, '#f1e8d4'); }
        bone = 0; tube([[0, hip + 0.32, 0.3], [0, hip + 0.5, 0.48], [0, hy - 0.04, hz - 0.12]], [0.2, 0.18, 0.17], bd, { cap0: 'none', cap1: 'round' });
        B(1, 'head', [0, hip + 0.52, 0.5]); blob(-0.2, hy - 0.1, hz - 0.2, 0.2, hy + 0.2, hz + 0.22, 1, bd, { under: bl }); blob(-0.155, hy - 0.05, hz + 0.1, 0.155, hy + 0.15, hz + 0.58, 0.6, bd, { n: 3 });
        for (const sd of [-1, 1]) { blob(sd * 0.15 - 0.07, hy + 0.14, hz + 0.0, sd * 0.15 + 0.07, hy + 0.24, hz + 0.24, 0.7, dk, { n: 3 }); cone([sd * 0.15, hy + 0.22, hz + 0.02], [sd * 0.3, 1, -0.5], 0.16, 0.04, ac, G); ball(sd * 0.07, hy + 0.1, hz + 0.57, 0.02, dk, { n: 1 }); for (let i = 0; i < 6; i++) cone([sd * 0.13, hy - 0.04, hz + 0.14 + i * 0.075], [sd * 0.05, -1, 0.05], 0.075, 0.02, '#f4f0e0', { segs: 4 }); }
        look(0.165, hy + 0.1, hz + 0.16, 0.045, { brow: dk, glow: true, col: C.eye }); tube([[-0.1, hy + 0.14, hz + 0.34], [0.02, hy + 0.165, hz + 0.42], [0.1, hy + 0.13, hz + 0.5]], [0.008, 0.012, 0.008], '#e8d8c0', { segs: 4 });
        B(9, 'jaw', [0, hy - 0.06, hz - 0.02]); blob(-0.135, hy - 0.21, hz - 0.02, 0.135, hy - 0.07, hz + 0.53, 0.5, bl, { n: 3 }); for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) cone([sd * 0.11, hy - 0.08, hz + 0.16 + i * 0.075], [sd * 0.05, 1, 0.05], 0.06, 0.018, '#f4f0e0', { segs: 4 });
        bone = 0; B(6, 'tail', [0, hip + 0.2, -0.5]); tube([[0, hip + 0.2, -0.12], [0, hip + 0.2, -0.5], [0, hip + 0.23, -0.9], [0, hip + 0.2, -1.36], [0, hip + 0.12, -1.75]], [0.2, 0.2, 0.15, 0.085, 0.02], bd, /* the root starts well inside the body, no thicker than the body is there: it used to begin at the very end of the rump, twice as thick as the rump was at that point, so its open end stood out all round like the rim of a bucket */ { cap0: 'none', cap1: 'round', segs: 10, shade: (q, nx, ny, nz, u) => ny < -0.4 ? BLc : (ny > 0.1 && Math.floor(u * 9) % 2) ? RK : BDc }); bone = 0;
      } else if (P === 'x_tyrant') { // the tyrant who holds a village: a great ape of living rock, as wide as it is tall. Arms down to its knees and fists like boulders, a small head sunk between the shoulders under a heavy brow, tusks up out of the lower jaw. Slabs of stone on its back with moss on them, and the purple of the Binding showing through every crack
        const mood = ['sly', 'grim', 'glee'][(sp.tyrMood || 0) % 3], hip = 0.42, sh = hip + 0.6, moss = hexMix('#5d7a3a', bd, 0.25), tusk = '#efe6cf', RKc = rgb(rock), BDc = rgb(bd), PLc = rgb(pale), DKc = rgb(dk);
        const stone = (sd0) => (q, nx, ny, nz) => { const k = U.hash3(Math.floor(q[0] * 9 + 40), Math.floor(q[1] * 9 + 40), Math.floor(q[2] * 9 + 40), 71 + sd0); return k > 0.8 ? PLc : k < 0.28 ? RKc : BDc; }; // the skin is not one colour: lighter and darker faces, the way broken rock is
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.2, hip, 0], { phase: sd < 0 ? 0 : Math.PI, len: hip });
          tube([[sd * 0.2, hip + 0.04, -0.02], [sd * 0.24, hip * 0.5, 0.05], [sd * 0.22, 0.09, 0]], [0.15, 0.12, 0.115], bd, { cap0: 'round', cap1: 'round', segs: 8, shade: stone(sd) }); blob(sd * 0.22 - 0.14, 0, -0.14, sd * 0.22 + 0.14, 0.15, 0.24, 0.7, rock, { n: 2 });
          for (const a of [-0.08, 0, 0.08]) blob(sd * 0.22 + a - 0.04, 0, 0.17, sd * 0.22 + a + 0.04, 0.085, 0.3, 0.8, dk, { n: 1 }); ball(sd * 0.25, hip * 0.52, 0.13, 0.07, pale, { n: 2 }); }
        bone = 0; legLen = hip; core(-0.34, hip, -0.26, 0.34, sh + 0.1, 0.26);
        blob(-0.3, hip - 0.1, -0.25, 0.3, hip + 0.36, 0.25, 1, bd, { under: bl }); blob(-0.43, hip + 0.2, -0.3, 0.43, sh + 0.16, 0.27, 1, bd, { n: 4, shade: stone(3) }); blob(-0.22, hip - 0.02, 0.1, 0.22, hip + 0.34, 0.3, 1, bl, { n: 3 });
        // the cracks, lit from inside
        for (const [x0, y0, x1, y1, x2, y2] of [[-0.24, sh + 0.02, -0.12, sh - 0.14, -0.17, sh - 0.3], [0.26, sh - 0.02, 0.15, sh - 0.12, 0.2, sh - 0.27], [-0.06, hip + 0.28, 0.03, hip + 0.16, -0.02, hip + 0.04]]) tube([[x0, y0, 0.255], [x1, y1, 0.275], [x2, y2, 0.265]], [0.008, 0.016, 0.006], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'round' });
        // slabs on the back and shoulders, moss on the tops of them
        for (const [x, y, z, w, h2] of [[0, sh + 0.14, -0.12, 0.2, 0.13], [-0.24, sh + 0.06, -0.16, 0.16, 0.11], [0.24, sh + 0.06, -0.16, 0.16, 0.11], [0, sh - 0.14, -0.3, 0.2, 0.14], [0, hip + 0.2, -0.27, 0.16, 0.1]]) { blob(x - w, y - h2, z - 0.12, x + w, y + h2, z + 0.12, 0.9, rock, { n: 2 }); blob(x - w * 0.7, y + h2 * 0.6, z - 0.09, x + w * 0.7, y + h2 * 1.12, z + 0.08, 1, moss, { n: 2 }); }
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.44, sh, 0], { phase: sd < 0 ? Math.PI : 0, side: sd, amp: 0.22 });
          blob(sd * 0.46 - 0.18, sh - 0.14, -0.18, sd * 0.46 + 0.18, sh + 0.2, 0.18, 1, rock, { n: 3, shade: stone(sd + 12) }); blob(sd * 0.47 - 0.11, sh + 0.13, -0.1, sd * 0.47 + 0.11, sh + 0.23, 0.1, 1, moss, { n: 2 }); cone([sd * 0.5, sh + 0.15, -0.02], [sd * 0.5, 1, -0.2], 0.2, 0.06, dk, { segs: 5 }); cone([sd * 0.42, sh + 0.17, 0.06], [sd * 0.2, 1, 0.2], 0.13, 0.045, dk, { segs: 5 });
          tube([[sd * 0.46, sh - 0.02, 0], [sd * 0.58, hip + 0.3, 0.05], [sd * 0.54, hip - 0.08, 0.16]], [0.12, 0.1, 0.13], bd, { cap0: 'round', cap1: 'round', segs: 8, shade: stone(sd + 5) }); tube([[sd * 0.585, hip + 0.42, 0.05], [sd * 0.6, hip + 0.3, 0.07], [sd * 0.585, hip + 0.18, 0.09]], [0.004, 0.014, 0.004], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'round' });
          blob(sd * 0.54 - 0.16, hip - 0.3, 0.03, sd * 0.54 + 0.16, hip + 0.0, 0.33, 1, dk, { n: 3 }); for (const a of [-0.09, -0.03, 0.03, 0.09]) ball(sd * 0.54 + a, hip - 0.2, 0.33, 0.04, pale, { n: 1 }); hring(sd * 0.55, hip + 0.04, 0.14, 0.13, 0.03, '#5a5f66'); }
        // the head. Nothing on it is a slab: a round skull, cheeks, a muzzle, a nose, a chin that sticks out. The brows, the lids and the jaw are each a part of their own and move, so the face can change while you look at it
        bone = 0; B(1, 'head', [0, sh - 0.02, 0.12], { still: true }); const hy = sh + 0.02, hz = 0.1, skin = hexMix(bd, bl, 0.3), lipc = hexMix(dk, '#5a2a2a', 0.4), sock = hexMix(bd, dk, 0.55);
        blob(-0.2, hy - 0.04, hz - 0.1, 0.2, hy + 0.35, hz + 0.3, 1, bd, { n: 4, shade: stone(9) }); blob(-0.135, hy - 0.01, hz + 0.18, 0.135, hy + 0.15, hz + 0.43, 1, skin, { n: 3 });
        blob(-0.075, hy + 0.085, hz + 0.36, 0.075, hy + 0.175, hz + 0.475, 1, dk, { n: 3 }); blob(-0.11, hy - 0.03, hz + 0.2, 0.11, hy + 0.05, hz + 0.39, 1, '#3a1018', { n: 2 }); // the nose, and the dark of the mouth behind the lips
        for (const sd of [-1, 1]) { ball(sd * 0.035, hy + 0.115, hz + 0.468, 0.017, '#120c0c', { n: 1 }); ball(sd * 0.15, hy + 0.07 + (mood === 'glee' ? 0.025 : mood === 'sly' && sd > 0 ? 0.02 : 0), hz + 0.25, 0.085, skin, { n: 3 }); ball(sd * 0.1, hy + 0.21, hz + 0.25, 0.082, sock, { n: 2 });
          const x = sd * 0.1, px = mood === 'sly' ? -0.016 : -sd * 0.006; blob(x - 0.058, hy + 0.155, hz + 0.265, x + 0.058, hy + 0.262, hz + 0.34, 1, '#f6f0e2', { n: 3 }); ball(x + px, hy + 0.205, hz + 0.322, 0.032, C.eye, { emis: true, n: 2 }); ball(x + px * 1.3, hy + 0.205, hz + 0.343, 0.015, '#0a0810', { n: 1 }); ball(x + px * 1.3 + 0.012, hy + 0.222, hz + 0.352, 0.007, '#ffffff', { n: 1, emis: true });
          curl([sd * 0.17, hy + 0.27, hz + 0.06], [sd * 0.9, 0.35, 0.1], 0.2, 0.05, hexMix(dk, bd, 0.35), [0, 0.3, 0.7], { tip: tusk }); ball(sd * 0.205, hy + 0.12, hz + 0.05, 0.06, rock, { n: 2 }); ball(sd * 0.215, hy + 0.12, hz + 0.075, 0.03, lipc, { n: 1 }); }
        // the top lip, set the way he holds his mouth: one corner hooked up, both dragged down, or pulled wide
        { const w = 0.125, y = hy + 0.035, z = hz + 0.425, L = mood === 'sly' ? -0.1 : mood === 'grim' ? -0.32 : 0.3, Rr = mood === 'sly' ? 0.62 : mood === 'grim' ? -0.32 : 0.3, M = mood === 'grim' ? 0.16 : mood === 'glee' ? 0.02 : -0.02;
          tube([[-w, y + w * L, z - 0.035], [-w * 0.4, y + w * M, z + 0.006], [w * 0.4, y + w * (M + (mood === 'sly' ? 0.14 : 0)), z + 0.006], [w, y + w * Rr, z - 0.04]], [0.014, 0.024, 0.024, 0.014], lipc, { segs: 6, cap0: 'round', cap1: 'round' });
          for (let i = 0; i < 6; i++) { if (mood === 'sly' && i < 3) continue; blob((i - 3) * w * 0.3 + 0.004, y - 0.045 + (mood === 'sly' ? (i - 3) * 0.008 : 0), z - 0.03, (i - 2) * w * 0.3 - 0.004, y + 0.002 + (mood === 'sly' ? (i - 3) * 0.012 : 0), z + 0.004, 0.7, tusk, { n: 1 }); } if (mood === 'sly') ball(w * 1.1, y + w * 0.7, z - 0.05, 0.022, sock, { n: 1 }); } // a crease at the hooked corner
        B(6, 'lid', [0, hy + 0.3, hz + 0.3], { amp: 0.1 * s }); for (const sd of [-1, 1]) blob(sd * 0.1 - 0.066, hy + 0.252, hz + 0.25, sd * 0.1 + 0.066, hy + 0.352, hz + 0.348, 1, hexMix(bd, dk, 0.3), { n: 3 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'brow', [sd * 0.1, hy + 0.3, hz + 0.34], { side: sd, amp: 0.034 * s }); tube([[sd * 0.026, hy + 0.28, hz + 0.365], [sd * 0.1, hy + 0.302, hz + 0.375], [sd * 0.185, hy + 0.28, hz + 0.31]], [0.018, 0.028, 0.016], dk, { segs: 7, cap0: 'round', cap1: 'round' }); }
        B(9, 'jaw', [0, hy + 0.03, hz + 0.06]); blob(-0.15, hy - 0.13, hz + 0.08, 0.15, hy + 0.025, hz + 0.4, 1, skin, { n: 3 }); ball(0, hy - 0.1, hz + 0.39, 0.078, skin, { n: 3 }); for (const sd of [-1, 1]) ball(sd * 0.032, hy - 0.115, hz + 0.425, 0.05, hexMix(skin, bl, 0.3), { n: 2 }); // the chin, with a cleft in it
        { const w = 0.115, y = hy - 0.012, z = hz + 0.415; tube([[-w, y + (mood === 'grim' ? -0.02 : 0.012), z - 0.035], [0, y - (mood === 'glee' ? 0.02 : 0.004), z + 0.012], [w, y + (mood === 'grim' ? -0.02 : mood === 'sly' ? 0.05 : 0.012), z - 0.04]], [0.014, 0.026, 0.014], lipc, { segs: 6, cap0: 'round', cap1: 'round' }); for (let i = 0; i < 4; i++) blob((i - 2) * 0.045 + 0.004, y + 0.0, z - 0.035, (i - 1) * 0.045 - 0.004, y + 0.04, z - 0.002, 0.7, tusk, { n: 1 }); blob(-0.07, y - 0.03, z - 0.2, 0.07, y + 0.012, z - 0.03, 1, '#c8485a', { n: 2 }); }
        for (const sd of [-1, 1]) if (mood !== 'sly' || sd < 0) cone([sd * 0.135, hy - 0.0, hz + 0.34], [sd * 0.25, 1, 0.12], mood === 'grim' ? 0.2 : 0.13, 0.04, tusk, { segs: 6 });
        // what each of them carries. The sly one has the keys to every door in the village on a ring, and a red sash he took off the mayor. The grim one a maul of rock on a pole. The merry one somebody's dinner
        bone = 3; const fx = 0.54, fy2 = hip - 0.15, fz = 0.2;
        if (mood === 'sly') { const fz0 = fz; { const fz = fz0 + 0.14, fy2b = fy2 + 0.14; ring(fx, fy2b - 0.25, fz + 0.05, 0.1, 0.1, 0.016, '#8a8f98'); for (const [a, L2] of [[-0.5, 0.15], [0, 0.2], [0.45, 0.14]]) { const kx = fx + Math.sin(a) * 0.1, ky = fy2b - 0.25 - Math.cos(a) * 0.1; tube([[kx, ky, fz + 0.05], [kx + Math.sin(a) * L2, ky - Math.cos(a) * L2, fz + 0.06]], [0.012, 0.012], '#e0b040', { segs: 4, cap0: 'round', cap1: 'round' }); ring(kx, ky + 0.0, fz + 0.06, 0.028, 0.028, 0.01, '#e0b040'); blob(kx + Math.sin(a) * L2 - 0.012, ky - Math.cos(a) * L2 - 0.01, fz + 0.045, kx + Math.sin(a) * L2 + 0.05, ky - Math.cos(a) * L2 + 0.035, fz + 0.075, 0.3, '#e0b040', { n: 1 }); } }
          bone = 0; tube([[-0.36, sh + 0.12, 0.05], [-0.2, sh - 0.08, 0.275], [0.1, hip + 0.3, 0.3], [0.3, hip + 0.08, 0.2]], [[0.05, 0.022], [0.06, 0.022], [0.06, 0.022], [0.05, 0.022]], '#a82a24', { segs: 6, cap0: 'round', cap1: 'round' }); ball(0.3, hip + 0.06, 0.18, 0.06, '#e0b040', { n: 2 }); }
        else if (mood === 'grim') { tube([[fx, fy2 - 0.1, fz], [fx - 0.02, sh + 0.2, -0.02], [fx - 0.1, sh + 0.55, -0.3]], [0.03, 0.03, 0.03], '#6a4a2c', { segs: 5, cap0: 'round', cap1: 'round' }); blob(fx - 0.3, sh + 0.4, -0.5, fx + 0.1, sh + 0.72, -0.12, 0.7, rock, { n: 2, shade: stone(31) }); for (const zz of [-0.42, -0.2]) ring(fx - 0.1, sh + 0.56, zz, 0.2, 0.165, 0.016, '#5a5f66'); }
        else { tube([[fx, fy2 - 0.05, fz + 0.05], [fx, fy2 + 0.12, fz + 0.2], [fx, fy2 + 0.26, fz + 0.3]], [0.022, 0.022, 0.026], '#f1e8d4', { segs: 5, cap0: 'round', cap1: 'round' }); blob(fx - 0.1, fy2 + 0.2, fz + 0.2, fx + 0.1, fy2 + 0.44, fz + 0.42, 1, '#a8562a', { n: 3 }); blob(fx - 0.06, fy2 + 0.36, fz + 0.32, fx + 0.07, fy2 + 0.46, fz + 0.43, 1, '#d98a4a', { n: 2 }); bone = 0; blob(-0.26, hip - 0.02, 0.1, 0.26, hip + 0.4, 0.38, 1, bl, { n: 3 }); for (let i = 0; i < 5; i++) ball(-0.2 + i * 0.1, sh - 0.2 - Math.sin(i / 4 * Math.PI) * 0.1, 0.3, 0.03, '#e0b040', { n: 1 }); }
        bone = 0;
      } else if (P === 'x_tyr_liz') { // Keychain's kind: a long slippery lizard that has got up on its hind legs and decided it is somebody. All neck and tail, a narrow smiling head, heavy lids, a tongue that will not stay in. One hand on his hip, the other holding the keys up where you can see them
        const hip = 0.42, top = hip + 0.8, BDc = rgb(bd), BLc = rgb(bl), DKc = rgb(dk), lipc = hexMix(dk, '#20301c', 0.4), tusk = '#f4efdf', skinS = (q, nx, ny, nz, u) => nz > 0.35 ? BLc : (nz < -0.1 && Math.floor(u * 11) % 2 === 0) ? DKc : BDc;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.12, hip, -0.02], { phase: sd < 0 ? 0 : Math.PI, len: hip }); tube([[sd * 0.12, hip, -0.02], [sd * 0.17, hip * 0.56, 0.12], [sd * 0.15, 0.13, -0.05], [sd * 0.15, 0.045, 0.06]], [0.08, 0.062, 0.045, 0.04], bd, { cap0: 'round', cap1: 'round', segs: 7 }); for (const a of [-0.05, 0, 0.05]) cone([sd * 0.15 + a, 0.03, 0.07], [a * 3, -0.05, 1], 0.13, 0.022, hexMix(bd, dk, 0.4), { segs: 4 }); }
        bone = 0; legLen = hip; core(-0.16, hip, -0.14, 0.16, top, 0.14);
        tube([[0, hip - 0.04, -0.07], [0, hip + 0.26, 0.03], [0, hip + 0.56, -0.02], [0, top, 0.04], [0, top + 0.17, 0.09], [0, top + 0.27, 0.1]], [0.15, 0.17, 0.14, 0.1, 0.082, 0.085], bd, { cap0: 'round', cap1: 'round', segs: 10, shade: skinS });
        tube([[0, hip, -0.08], [0, hip - 0.2, -0.4], [0.14, 0.09, -0.74], [0.34, 0.06, -0.98], [0.5, 0.08, -0.86], [0.5, 0.14, -0.7]], [0.13, 0.105, 0.075, 0.05, 0.03, 0.012], bd, { cap0: 'none', cap1: 'round', segs: 8, shade: (q, nx, ny, nz, u) => ny < -0.3 ? BLc : Math.floor(u * 16) % 2 === 0 ? DKc : BDc });
        for (let i = 0; i < 5; i++) cone([0, hip + 0.3 + i * 0.13, -0.13 + (i > 2 ? 0.03 : 0)], [0, 0.5, -1], 0.07, 0.03, ac, { segs: 4 }); // a row of soft spines down the back
        tube([[-0.14, top - 0.08, 0.06], [-0.05, hip + 0.48, 0.16], [0.1, hip + 0.26, 0.16], [0.16, hip + 0.12, 0.08]], [[0.045, 0.02], [0.055, 0.02], [0.055, 0.02], [0.045, 0.02]], '#a82a24', { segs: 6, cap0: 'round', cap1: 'round' }); ball(0.16, hip + 0.11, 0.1, 0.045, '#e0b040', { n: 2 }); // the mayor's sash
        B(2, 'arm', [-0.14, top - 0.1, 0], { side: -1, amp: 0.08 }); tube([[-0.14, top - 0.1, 0], [-0.32, hip + 0.44, -0.04], [-0.17, hip + 0.28, 0.07]], [0.045, 0.04, 0.034], bd, { cap0: 'round', cap1: 'round', segs: 6 }); ball(-0.17, hip + 0.28, 0.08, 0.045, bd, { n: 2 });
        B(3, 'arm', [0.14, top - 0.1, 0], { side: 1, amp: 0.1 }); tube([[0.14, top - 0.1, 0], [0.3, hip + 0.6, 0.1], [0.32, hip + 0.84, 0.2]], [0.045, 0.04, 0.034], bd, { cap0: 'round', cap1: 'round', segs: 6 }); ball(0.32, hip + 0.86, 0.21, 0.046, bd, { n: 2 }); for (const a of [-1, 0, 1]) cone([0.32 + a * 0.02, hip + 0.88, 0.22], [a * 0.4, 1, 0.3], 0.06, 0.012, bd, { segs: 4 });
        { const kx0 = 0.32, ky0 = hip + 0.72, kz = 0.25; ring(kx0, ky0, kz, 0.1, 0.1, 0.015, '#8a8f98'); for (const [a, L2] of [[-0.55, 0.15], [0, 0.2], [0.5, 0.14]]) { const kx = kx0 + Math.sin(a) * 0.1, ky = ky0 - Math.cos(a) * 0.1; tube([[kx, ky, kz], [kx + Math.sin(a) * L2, ky - Math.cos(a) * L2, kz + 0.01]], [0.012, 0.012], '#e0b040', { segs: 4, cap0: 'round', cap1: 'round' }); ring(kx, ky, kz + 0.01, 0.028, 0.028, 0.01, '#e0b040'); blob(kx + Math.sin(a) * L2 - 0.012, ky - Math.cos(a) * L2 - 0.01, kz - 0.005, kx + Math.sin(a) * L2 + 0.05, ky - Math.cos(a) * L2 + 0.035, kz + 0.025, 0.3, '#e0b040', { n: 1 }); } }
        bone = 0; B(1, 'head', [0, top + 0.2, 0.09], { still: true }); const hy = top + 0.3, hz = 0.1;
        blob(-0.125, hy - 0.05, hz - 0.12, 0.125, hy + 0.15, hz + 0.16, 1, bd, { n: 4 }); blob(-0.09, hy - 0.035, hz + 0.06, 0.09, hy + 0.085, hz + 0.44, 1, bd, { n: 4, under: bl }); blob(-0.07, hy - 0.02, hz + 0.1, 0.07, hy + 0.03, hz + 0.4, 1, '#3a1018', { n: 2 });
        for (const sd of [-1, 1]) { ball(sd * 0.03, hy + 0.06, hz + 0.425, 0.012, '#0c1410', { n: 1 }); ball(sd * 0.085, hy + 0.1, hz + 0.1, 0.07, hexMix(bd, dk, 0.45), { n: 3 }); const x = sd * 0.092; blob(x - 0.05, hy + 0.07, hz + 0.1, x + 0.05, hy + 0.165, hz + 0.185, 1, '#f3efc8', { n: 3 }); ball(x - 0.014, hy + 0.115, hz + 0.172, 0.03, C.eye, { emis: true, n: 2 }); blob(x - 0.02, hy + 0.085, hz + 0.19, x - 0.008, hy + 0.145, hz + 0.202, 1, '#0a0810', { n: 1 }); ball(x - 0.004, hy + 0.135, hz + 0.2, 0.006, '#ffffff', { n: 1, emis: true });
          cone([sd * 0.08, hy + 0.12, hz - 0.1], [sd * 0.5, 0.6, -1], 0.13, 0.03, ac, { segs: 4 }); }
        // the smile: it goes a long way back on one side, and there are a great many small teeth in it
        tube([[-0.085, hy + 0.0, hz + 0.12], [-0.07, hy - 0.005, hz + 0.3], [0, hy - 0.002, hz + 0.44], [0.075, hy + 0.0, hz + 0.3], [0.1, hy + 0.03, hz + 0.14], [0.115, hy + 0.075, hz + 0.05]], [0.008, 0.012, 0.013, 0.013, 0.012, 0.007], lipc, { segs: 5, cap0: 'round', cap1: 'round' }); for (let i = 0; i < 6; i++) cone([0.088 - i * 0.004, hy + 0.0, hz + 0.16 + i * 0.045], [0.4, -1, 0], 0.03, 0.008, tusk, { segs: 3 }); ball(0.125, hy + 0.085, hz + 0.04, 0.017, hexMix(bd, dk, 0.5), { n: 1 });
        crownlet(-0.03, hy + 0.165, hz - 0.03, 0.062, -0.25); // his crown: a size too small, and never straight
        B(6, 'lid', [0, hy + 0.15, hz + 0.14], { amp: 0.092 * s }); for (const sd of [-1, 1]) blob(sd * 0.092 - 0.058, hy + 0.158, hz + 0.085, sd * 0.092 + 0.058, hy + 0.25, hz + 0.195, 1, hexMix(bd, dk, 0.2), { n: 3 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'brow', [sd * 0.09, hy + 0.19, hz + 0.16], { side: sd, amp: 0.03 * s }); tube([[sd * 0.03, hy + 0.178, hz + 0.2], [sd * 0.09, hy + 0.2, hz + 0.2], [sd * 0.15, hy + 0.178, hz + 0.12]], [0.012, 0.02, 0.011], dk, { segs: 6, cap0: 'round', cap1: 'round' }); }
        B(9, 'jaw', [0, hy - 0.0, hz + 0.0]); blob(-0.078, hy - 0.085, hz + 0.02, 0.078, hy - 0.012, hz + 0.41, 1, bl, { n: 4 }); ball(0, hy - 0.085, hz + 0.34, 0.04, bl, { n: 2 }); ball(0, hy - 0.11, hz + 0.1, 0.06, hexMix(bl, ac, 0.25), { n: 3 }); // a point of a chin, and the loose skin of the throat behind it
        tube([[0, hy - 0.03, hz + 0.3], [0, hy - 0.035, hz + 0.47], [0.012, hy - 0.05, hz + 0.54]], [0.016, 0.012, 0.004], '#d0506a', { segs: 4, cap0: 'round', cap1: 'round' }); tube([[0, hy - 0.035, hz + 0.47], [-0.014, hy - 0.05, hz + 0.535]], [0.01, 0.004], '#d0506a', { segs: 4, cap0: 'round', cap1: 'round' });
        bone = 0;
      } else if (P === 'w_moth') { // the latch moth: a fat furry moth with a keyhole cut clean through each wing. Hold it to a lock and the light through the keyhole does the rest
        const fur = bd, pale = bl, kh = '#14100c'; flyer = true; hover = 0.55; legLen = 0.2; kind = 'bird';
        bone = 0; core(-0.14, 0.2, -0.16, 0.14, 0.7, 0.14); tube([[0, 0.22, -0.06], [0, 0.45, 0], [0, 0.66, 0.04]], [0.09, 0.15, 0.12], fur, { cap0: 'round', cap1: 'round', segs: 7 });
        for (let i = 0; i < 4; i++) tube([[0, 0.27 + i * 0.07, -0.05 + i * 0.012], [0, 0.29 + i * 0.07, -0.05 + i * 0.012]], [0.1 + i * 0.012, 0.1 + i * 0.012], hexMix(fur, dk, 0.45), { cap0: 'flat', cap1: 'flat', segs: 4 }); /* bands down the tail */
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.1, 0.56, -0.02], { side: sd, fold: -0.25 });
          plate([[sd * 0.08, 0.66, -0.02], [sd * 0.5, 0.98, -0.06], [sd * 0.82, 0.8, -0.06], [sd * 0.74, 0.42, -0.06], [sd * 0.4, 0.3, -0.04], [sd * 0.08, 0.44, -0.02]], 0.02, pale, { edge: hexMix(pale, dk, 0.5) });
          ball(sd * 0.5, 0.7, -0.035, 0.085, kh, { n: 2 }); plate([[sd * 0.46, 0.68, -0.03], [sd * 0.54, 0.68, -0.03], [sd * 0.58, 0.48, -0.03], [sd * 0.42, 0.48, -0.03]], 0.03, kh); /* the keyhole: a round hole and the slot under it */
          ball(sd * 0.7, 0.88, -0.05, 0.035, ac, { n: 1 }); ball(sd * 0.68, 0.5, -0.05, 0.03, ac, { n: 1 }); }
        bone = 0; B(1, 'head', [0, 0.68, 0.06], { still: true }); const hy = 0.76, hz = 0.08; ball(0, hy, hz, 0.13, fur, { n: 3 });
        for (const sd of [-1, 1]) { ball(sd * 0.075, hy + 0.02, hz + 0.09, 0.05, '#1a1410', { n: 2 }); ball(sd * 0.085, hy + 0.035, hz + 0.125, 0.015, '#ffffff', { n: 1 }); tube([[sd * 0.05, hy + 0.1, hz + 0.02], [sd * 0.16, hy + 0.3, hz + 0.06], [sd * 0.24, hy + 0.34, hz + 0.02]], [0.014, [0.045, 0.012], [0.02, 0.008]], hexMix(fur, pale, 0.5), { segs: 6, cap0: 'round', cap1: 'round' }); } /* big dark eyes, feathered antennae */
        B(6, 'lid', [0, hy + 0.06, hz + 0.09], { amp: 0.05 * s }); for (const sd of [-1, 1]) blob(sd * 0.075 - 0.055, hy + 0.05, hz + 0.05, sd * 0.075 + 0.055, hy + 0.11, hz + 0.14, 1, hexMix(fur, dk, 0.25), { n: 1 });
      } else if (P === 'w_cock') { // the weathercock: not a bird with an arrow on it but the vane itself got down off the roof. A cockerel cut from sheet copper, flat as a plate, riding an arrow on a spindle with the four winds on arms under it, hopping along on the one iron foot
        const cu = bd, verd = ac, iron = '#2a2a30', red = '#c8342a', y0 = 0.62;
        B(4, 'leg', [0, 0.3, 0], { phase: 0, len: 0.3, amp: 0.25 }); blob(-0.13, 0, -0.13, 0.13, 0.09, 0.13, 1, iron, { n: 3 }); tube([[0, 0.06, 0], [0, 0.3, 0]], [0.035, 0.03], iron, { cap0: 'round', cap1: 'round' }); /* the foot it hops on */
        bone = 0; legLen = 0.3; core(-0.1, 0.3, -0.3, 0.1, 1.2, 0.3); tube([[0, 0.28, 0], [0, y0 + 0.02, 0]], [0.03, 0.024], iron, { cap0: 'round', cap1: 'round' }); ball(0, 0.44, 0, 0.06, iron, { n: 2 });
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { tube([[0, 0.44, 0], [dx * 0.3, 0.44, dz * 0.3]], [0.016, 0.016], iron, { cap0: 'round', cap1: 'round', segs: 4 }); ball(dx * 0.32, 0.44, dz * 0.32, 0.045, dz > 0 ? '#e0b040' : verd, { n: 2 }); } /* the four winds; north is the gold one */
        tube([[0, y0, -0.56], [0, y0, 0.5]], [0.022, 0.022], iron, { cap0: 'round', cap1: 'round', segs: 4 }); plate([[0, y0, 0.72], [0, y0 + 0.12, 0.46], [0, y0 - 0.12, 0.46]], 0.03, verd, { edge: cu }); for (const dz of [-0.5, -0.4]) plate([[0, y0 + 0.11, dz - 0.1], [0, y0, dz + 0.04], [0, y0 - 0.11, dz - 0.1]], 0.022, cu, { edge: verd }); /* the arrow it rides: head forward, fletching behind */
        plate([[0, y0 + 0.02, -0.26], [0, y0 + 0.3, -0.5], [0, y0 + 0.56, -0.46], [0, y0 + 0.5, -0.3], [0, y0 + 0.62, -0.34], [0, y0 + 0.44, -0.16], [0, y0 + 0.4, 0.04], [0, y0 + 0.5, 0.18], [0, y0 + 0.3, 0.3], [0, y0 + 0.04, 0.22]], 0.035, cu, { edge: verd }); /* body and the cut-out sweep of the tail, all one sheet */
        for (const sd of [-1, 1]) { plate([[sd * 0.022, y0 + 0.32, 0.12], [sd * 0.022, y0 + 0.16, -0.14], [sd * 0.022, y0 + 0.1, 0.06]], 0.012, verd); for (const [yy, zz] of [[0.36, -0.36], [0.22, -0.3], [0.12, 0.14]]) ball(sd * 0.02, y0 + yy, zz, 0.018, '#e8c890', { n: 1 }); } /* a wing chased on each face, and the rivets */
        B(1, 'head', [0, y0 + 0.44, 0.2], { still: true }); const hy = y0 + 0.6, hz = 0.26;
        plate([[0, y0 + 0.4, 0.12], [0, hy + 0.1, hz - 0.1], [0, hy + 0.12, hz + 0.06], [0, hy, hz + 0.12], [0, y0 + 0.42, 0.3]], 0.035, cu, { edge: verd }); plate([[0, hy + 0.02, hz + 0.1], [0, hy - 0.02, hz + 0.26], [0, hy - 0.06, hz + 0.1]], 0.03, '#e0b040');
        plate([[0, hy + 0.1, hz - 0.1], [0, hy + 0.24, hz - 0.08], [0, hy + 0.16, hz - 0.02], [0, hy + 0.26, hz + 0.02], [0, hy + 0.15, hz + 0.06], [0, hy + 0.1, hz + 0.06]], 0.03, red); plate([[0, hy - 0.05, hz + 0.08], [0, hy - 0.17, hz + 0.1], [0, hy - 0.08, hz + 0.02]], 0.03, red); /* comb and wattle, cut from the same sheet and painted */
        for (const sd of [-1, 1]) { ball(sd * 0.022, hy + 0.04, hz + 0.02, 0.03, '#f6f0d8', { n: 1 }); ball(sd * 0.034, hy + 0.04, hz + 0.03, 0.016, '#1a1410', { n: 1 }); }
        B(10, 'lid', [0, hy + 0.07, hz + 0.02], { amp: 0.04 * s }); for (const sd of [-1, 1]) blob(sd * 0.03 - 0.02, hy + 0.055, hz - 0.015, sd * 0.03 + 0.02, hy + 0.095, hz + 0.055, 1, hexMix(cu, dk, 0.3), { n: 1 });
      } else if (P === 'w_spider') { // the bobbin spider: its back end is a wooden spool wound full of thread, and it pays out line as it walks
        const wood = '#9a6a3a', thread = '#f2ead2', hip = 0.2;
        for (const sd of [-1, 1]) for (const fz of [0, 1]) { B((sd < 0 ? 2 : 3) + fz * 2, 'leg', [sd * 0.1, hip + 0.06, fz ? -0.02 : 0.12], { phase: (sd < 0 ? 0 : Math.PI) + fz * Math.PI, len: hip, amp: 0.45 }); for (const dz of [0, 0.09]) tube([[sd * 0.1, hip + 0.06, (fz ? -0.06 : 0.1) + dz], [sd * 0.3, hip + 0.3, (fz ? -0.12 : 0.16) + dz * 1.6], [sd * 0.42, 0.02, (fz ? -0.18 : 0.24) + dz * 2]], [0.022, 0.018, 0.012], dk, { segs: 6, cap0: 'round', cap1: 'round' }); } /* eight legs, two to a joint, knees up high */
        bone = 0; legLen = hip; core(-0.14, hip, -0.1, 0.14, hip + 0.26, 0.26); ball(0, hip + 0.13, 0.12, 0.14, bd, { n: 3 });
        B(13, 'part', [0, hip + 0.2, -0.26]); tube([[0, hip + 0.2, -0.08], [0, hip + 0.2, -0.44]], [0.15, 0.15], thread, { cap0: 'flat', cap1: 'flat', segs: 4 }); for (const z of [-0.08, -0.44]) tube([[0, hip + 0.2, z - 0.015], [0, hip + 0.2, z + 0.015]], [0.21, 0.21], wood, { cap0: 'flat', cap1: 'flat', segs: 3 });
        for (let i = 0; i < 5; i++) tube([[0, hip + 0.2, -0.12 - i * 0.07], [0, hip + 0.2, -0.13 - i * 0.07]], [0.156, 0.156], hexMix(thread, '#b8a888', 0.6), { cap0: 'flat', cap1: 'flat', segs: 3 }); /* the turns of thread */
        bone = 0; tube([[0.13, hip + 0.28, -0.3], [0.2, hip + 0.1, -0.46], [0.12, 0.02, -0.62]], [0.012, 0.012, 0.01], thread, { segs: 5, cap0: 'round', cap1: 'round' }); /* the loose end trailing */
        B(1, 'head', [0, hip + 0.14, 0.2], { still: true }); const hy = hip + 0.16, hz = 0.24; ball(0, hy, hz, 0.1, hexMix(bd, dk, 0.2), { n: 3 });
        for (const [x, yy, r] of [[-0.05, 0.03, 0.03], [0.05, 0.03, 0.03], [-0.085, 0.0, 0.018], [0.085, 0.0, 0.018]]) { ball(x, hy + yy, hz + 0.085, r, '#f6f0d8', { n: 1 }); ball(x, hy + yy, hz + 0.085 + r * 0.6, r * 0.55, '#1a1410', { n: 1 }); }
        B(6, 'lid', [0, hy + 0.06, hz + 0.08], { amp: 0.035 * s }); blob(-0.085, hy + 0.045, hz + 0.05, 0.085, hy + 0.085, hz + 0.12, 1, hexMix(bd, dk, 0.3), { n: 1 });
      } else if (P === 'w_fox') { // the slipper fox: a small fox in four enormous quilted slippers, a bobble on each. Nothing in the wood hears it coming, itself included
        const hip = 0.3, slip = ac, bob = '#f4efe2';
        for (const sd of [-1, 1]) for (const fz of [0, 1]) { const z = fz ? -0.2 : 0.2; B((sd < 0 ? 2 : 3) + fz * 2, 'leg', [sd * 0.12, hip, z], { phase: (sd < 0 ? 0 : Math.PI) + fz * Math.PI, len: hip, amp: 0.55 }); tube([[sd * 0.12, hip, z], [sd * 0.12, 0.1, z]], [0.05, 0.04], bd, { cap0: 'round', cap1: 'round' }); blob(sd * 0.12 - 0.1, 0, z - 0.1, sd * 0.12 + 0.1, 0.13, z + 0.2, 1, slip, { n: 3 }); ball(sd * 0.12, 0.15, z + 0.14, 0.045, bob, { n: 2 }); tube([[sd * 0.12 - 0.08, 0.1, z - 0.02], [sd * 0.12, 0.135, z - 0.02], [sd * 0.12 + 0.08, 0.1, z - 0.02]], [0.012, 0.012, 0.012], hexMix(slip, '#ffffff', 0.5), { segs: 4, cap0: 'round', cap1: 'round' }); }
        bone = 0; legLen = hip; core(-0.16, hip, -0.3, 0.16, hip + 0.28, 0.3); blob(-0.17, hip - 0.04, -0.32, 0.17, hip + 0.28, 0.3, 1, bd, { n: 4 }); blob(-0.11, hip - 0.04, 0.06, 0.11, hip + 0.14, 0.32, 1, bl, { n: 3 });
        B(6, 'tail', [0, hip + 0.18, -0.3]); tube([[0, hip + 0.18, -0.3], [0, hip + 0.36, -0.56], [0, hip + 0.32, -0.8]], [0.07, 0.14, 0.05], bd, { cap0: 'round', cap1: 'round', segs: 7 }); ball(0, hip + 0.32, -0.8, 0.07, bob, { n: 2 });
        bone = 0; B(1, 'head', [0, hip + 0.26, 0.28], { still: true }); const hy = hip + 0.34, hz = 0.34;
        blob(-0.15, hy - 0.1, hz - 0.12, 0.15, hy + 0.13, hz + 0.12, 1, bd, { n: 4 }); cone([0, hy - 0.03, hz + 0.08], [0, -0.1, 1], 0.2, 0.08, bl); ball(0, hy - 0.05, hz + 0.28, 0.028, '#1a1410', { n: 1 });
        for (const sd of [-1, 1]) { plate([[sd * 0.05, hy + 0.1, hz - 0.04], [sd * 0.17, hy + 0.1, hz - 0.08], [sd * 0.16, hy + 0.4, hz - 0.1]], 0.03, bd, { edge: dk }); ball(sd * 0.08, hy + 0.03, hz + 0.1, 0.035, '#f6f0d8', { n: 1 }); ball(sd * 0.085, hy + 0.03, hz + 0.125, 0.02, '#1a1410', { n: 1 }); }
        B(10, 'lid', [0, hy + 0.07, hz + 0.1], { amp: 0.05 * s }); for (const sd of [-1, 1]) blob(sd * 0.08 - 0.04, hy + 0.055, hz + 0.07, sd * 0.08 + 0.04, hy + 0.1, hz + 0.14, 1, hexMix(bd, dk, 0.25), { n: 1 });
      } else if (P === 'w_tort') { // the kettle tortoise: its shell is a copper kettle, spout, handle, lid and all, and it is always nearly on the boil
        const hip = 0.12, cu = '#c8743a', cuD = '#8a4a22', brass = '#d8b04a';
        for (const sd of [-1, 1]) for (const fz of [0, 1]) { const z = fz ? -0.2 : 0.2; B((sd < 0 ? 2 : 3) + fz * 2, 'leg', [sd * 0.24, hip, z], { phase: (sd < 0 ? 0 : Math.PI) + fz * Math.PI, len: hip, amp: 0.35 }); blob(sd * 0.24 - 0.08, 0, z - 0.08, sd * 0.24 + 0.08, hip + 0.06, z + 0.1, 1, bd, { n: 2 }); }
        bone = 0; legLen = hip; core(-0.3, hip, -0.3, 0.3, hip + 0.5, 0.3);
        blob(-0.3, hip - 0.02, -0.3, 0.3, hip + 0.12, 0.3, 1, bl, { n: 3 }); blob(-0.34, hip + 0.04, -0.34, 0.34, hip + 0.56, 0.34, 1, cu, { n: 5 }); /* the belly plate and the kettle on top of it */
        for (const yy of [0.14, 0.3]) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, a2 = (i + 1) / 10 * 6.283, r = yy < 0.2 ? 0.345 : 0.33; tube([[Math.cos(a) * r, hip + yy, Math.sin(a) * r], [Math.cos(a2) * r, hip + yy, Math.sin(a2) * r]], [0.014, 0.014], cuD, { segs: 3, cap0: 'round', cap1: 'round' }); } /* two beaten seams round it */
        tube([[0.26, hip + 0.3, 0.16], [0.44, hip + 0.42, 0.28], [0.5, hip + 0.62, 0.32]], [0.07, 0.05, 0.035], cu, { segs: 7, cap0: 'round', cap1: 'flat' }); /* the spout */
        tube([[0, hip + 0.52, -0.24], [0, hip + 0.86, -0.12], [0, hip + 0.9, 0.1], [0, hip + 0.56, 0.22]], [0.025, 0.03, 0.03, 0.025], '#3a2a20', { segs: 8, cap0: 'round', cap1: 'round' }); /* the handle over the top */
        B(13, 'part', [0, hip + 0.56, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, a2 = (i + 1) / 8 * 6.283; tube([[Math.cos(a) * 0.14, hip + 0.57, Math.sin(a) * 0.14], [Math.cos(a2) * 0.14, hip + 0.57, Math.sin(a2) * 0.14]], [0.03, 0.03], cuD, { segs: 3, cap0: 'round', cap1: 'round' }); } blob(-0.13, hip + 0.55, -0.13, 0.13, hip + 0.63, 0.13, 1, cu, { n: 2 }); ball(0, hip + 0.66, 0, 0.04, brass, { n: 2 }); /* the lid and its knob */
        B(9, 'part', [0.5, hip + 0.64, 0.32]); for (const [x, yy, z, r] of [[0.52, 0.74, 0.34, 0.06], [0.56, 0.86, 0.36, 0.08], [0.5, 0.99, 0.38, 0.065]]) ball(x, hip + yy, z, r, '#ffffff', { n: 2 }); /* steam at the spout */
        bone = 0; B(1, 'head', [0, hip + 0.16, 0.3], { still: true }); const hy = hip + 0.2, hz = 0.42; tube([[0, hip + 0.14, 0.28], [0, hy, hz]], [0.08, 0.075], bd, { cap0: 'round', cap1: 'round' }); ball(0, hy + 0.02, hz + 0.04, 0.1, bd, { n: 3 });
        for (const sd of [-1, 1]) { ball(sd * 0.06, hy + 0.06, hz + 0.1, 0.03, '#f6f0d8', { n: 1 }); ball(sd * 0.065, hy + 0.06, hz + 0.12, 0.016, '#1a1410', { n: 1 }); } tube([[-0.06, hy - 0.03, hz + 0.11], [0, hy - 0.045, hz + 0.135], [0.06, hy - 0.03, hz + 0.11]], [0.008, 0.012, 0.008], dk, { segs: 4, cap0: 'round', cap1: 'round' });
        B(6, 'lid', [0, hy + 0.09, hz + 0.1], { amp: 0.04 * s }); for (const sd of [-1, 1]) blob(sd * 0.06 - 0.035, hy + 0.075, hz + 0.07, sd * 0.06 + 0.035, hy + 0.115, hz + 0.135, 1, hexMix(bd, dk, 0.25), { n: 1 });
      } else if (P === 'w_toad') { // the lantern toad of the dark wood: a squat mossy toad that carries an iron lantern on its back, glass and all. It does not know it is useful
        const hip = 0.1, iron = '#2a2a30', glass = '#ffe9a0', y = hip + 0.38, zc = -0.04;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.24, hip, -0.05], { phase: sd < 0 ? 0 : Math.PI, len: hip, amp: 0.5 }); blob(sd * 0.24 - 0.13, 0, -0.12, sd * 0.24 + 0.13, 0.1, 0.22, 1, hexMix(bd, dk, 0.3), { n: 3 }); }
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.3, hip + 0.12, 0.2], { side: sd, amp: 0.3 }); tube([[sd * 0.3, hip + 0.14, 0.2], [sd * 0.38, 0.05, 0.3]], [0.07, 0.06], bd, { cap0: 'round', cap1: 'round' }); }
        bone = 0; legLen = hip; core(-0.36, hip, -0.3, 0.36, hip + 0.4, 0.34);
        blob(-0.4, hip - 0.04, -0.34, 0.4, hip + 0.4, 0.36, 1, bd, { n: 5 }); blob(-0.3, hip - 0.02, 0.1, 0.3, hip + 0.26, 0.4, 1, bl, { n: 3 });
        for (const [x, yy, z, r] of [[-0.3, 0.3, -0.2, 0.05], [0.31, 0.28, -0.16, 0.06], [-0.34, 0.2, 0.05, 0.045], [0.33, 0.18, 0.1, 0.05]]) ball(x, hip + yy, z, r, hexMix(bd, bl, 0.3), { n: 2 }); /* warts */
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, a2 = (i + 1) / 8 * 6.283; tube([[Math.cos(a) * 0.27, y, zc + Math.sin(a) * 0.27], [Math.cos(a2) * 0.27, y, zc + Math.sin(a2) * 0.27]], [0.026, 0.026], iron, { cap0: 'round', cap1: 'round', segs: 4 }); } /* the foot of the cage */
        for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; tube([[Math.cos(a) * 0.27, y, zc + Math.sin(a) * 0.27], [Math.cos(a) * 0.3, y + 0.3, zc + Math.sin(a) * 0.3], [0, y + 0.56, zc]], [0.022, 0.022, 0.022], iron, { segs: 6, cap0: 'round', cap1: 'round' }); } /* four bars up to the cap */
        cone([0, y + 0.52, zc], [0, 1, 0], 0.13, 0.11, iron); tube([[-0.06, y + 0.64, zc], [0, y + 0.75, zc], [0.06, y + 0.64, zc]], [0.016, 0.016, 0.016], iron, { segs: 5, cap0: 'round', cap1: 'round' }); /* the cap and the ring you would carry it by */
        B(13, 'part', [0, y + 0.26, zc]); ball(0, y + 0.26, zc, 0.24, glass, { emis: true, n: 4 }); ball(0, y + 0.2, zc, 0.1, '#fffbe0', { emis: true, n: 2 }); bone = 0; /* the glass and the flame in it */
        B(1, 'head', [0, hip + 0.26, 0.26], { still: true }); const hy = hip + 0.26, hz = 0.3;
        blob(-0.3, hy - 0.1, hz - 0.12, 0.3, hy + 0.16, hz + 0.2, 1, bd, { n: 4 });
        for (const sd of [-1, 1]) { ball(sd * 0.17, hy + 0.15, hz + 0.08, 0.085, bd, { n: 2 }); ball(sd * 0.17, hy + 0.16, hz + 0.14, 0.05, '#f6f0d8', { n: 2 }); ball(sd * 0.17, hy + 0.16, hz + 0.178, 0.026, '#1a1410', { n: 1 }); }
        tube([[-0.26, hy, hz + 0.12], [0, hy - 0.04, hz + 0.2], [0.26, hy, hz + 0.12]], [0.012, 0.02, 0.012], dk, { segs: 5, cap0: 'round', cap1: 'round' });
        B(6, 'lid', [0, hy + 0.2, hz + 0.1], { amp: 0.09 * s }); for (const sd of [-1, 1]) blob(sd * 0.17 - 0.07, hy + 0.2, hz + 0.04, sd * 0.17 + 0.07, hy + 0.29, hz + 0.17, 1, hexMix(bd, dk, 0.2), { n: 2 });
      } else if (P === 'w_hare') { // the shear hare: a lean hare sat bolt upright whose ears are the two blades of a pair of shears, riveted over its head. You hear the snip before you see it
        const hip = 0.3, steel = '#c8ccd4', brass = '#c9a03a';
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.16, hip, -0.06], { phase: sd < 0 ? 0 : Math.PI, len: hip, amp: 0.6 }); blob(sd * 0.16 - 0.1, 0.03, -0.2, sd * 0.16 + 0.1, hip + 0.16, 0.08, 1, bd, { n: 3 }); blob(sd * 0.17 - 0.06, 0, -0.1, sd * 0.17 + 0.06, 0.07, 0.32, 1, hexMix(bd, bl, 0.3), { n: 2 }); }
        bone = 0; legLen = hip; core(-0.2, hip, -0.2, 0.2, hip + 0.5, 0.16);
        blob(-0.22, hip - 0.04, -0.24, 0.22, hip + 0.5, 0.16, 1, bd, { n: 4 }); blob(-0.14, hip + 0.02, 0.02, 0.14, hip + 0.42, 0.2, 1, bl, { n: 3 }); ball(0, hip + 0.06, -0.26, 0.09, '#f4efe2', { n: 2 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.18, hip + 0.38, 0.1], { side: sd, amp: 0.3 }); tube([[sd * 0.18, hip + 0.38, 0.1], [sd * 0.16, hip + 0.26, 0.24]], [0.05, 0.04], bd, { cap0: 'round', cap1: 'round' }); }
        bone = 0; B(1, 'head', [0, hip + 0.52, 0.04], { still: true }); const hy = hip + 0.62, hz = 0.08;
        blob(-0.17, hy - 0.12, hz - 0.16, 0.17, hy + 0.16, hz + 0.14, 1, bd, { n: 4 }); blob(-0.1, hy - 0.12, hz + 0.06, 0.1, hy + 0.02, hz + 0.26, 1, bl, { n: 3 }); ball(0, hy - 0.02, hz + 0.27, 0.03, '#3a2420', { n: 1 });
        for (const sd of [-1, 1]) { blob(sd * 0.025 - 0.02, hy - 0.17, hz + 0.2, sd * 0.025 + 0.02, hy - 0.1, hz + 0.24, 0.6, '#f8f4e8', { n: 1 }); ball(sd * 0.13, hy + 0.04, hz + 0.08, 0.045, '#f6f0d8', { n: 2 }); ball(sd * 0.145, hy + 0.04, hz + 0.1, 0.025, '#1a1410', { n: 1 }); }
        const ry = hy + 0.2, rz0 = hz - 0.04; ball(0, ry, rz0 + 0.035, 0.04, brass, { n: 2 }); /* the rivet */
        B(6, 'lid', [0, hy + 0.08, hz + 0.08], { amp: 0.06 * s }); for (const sd of [-1, 1]) blob(sd * 0.13 - 0.05, hy + 0.07, hz + 0.03, sd * 0.13 + 0.05, hy + 0.13, hz + 0.13, 1, hexMix(bd, dk, 0.25), { n: 2 });
        B(13, 'part', [0, ry, rz0]); plate([[-0.04, ry - 0.05, rz0], [0.05, ry - 0.03, rz0], [0.2, ry + 0.66, rz0], [0.13, ry + 0.7, rz0]], 0.022, steel, { edge: '#8a8e98' }); /* one blade */
        B(9, 'part', [0, ry, rz0 + 0.024]); plate([[0.04, ry - 0.05, rz0 + 0.024], [-0.05, ry - 0.03, rz0 + 0.024], [-0.2, ry + 0.66, rz0 + 0.024], [-0.13, ry + 0.7, rz0 + 0.024]], 0.022, steel, { edge: '#8a8e98' }); bone = 0; /* and the other, crossing it */
      } else if (P === 'w_stork') { // the stool stork: a tall white stork whose long red legs fold across each other like a camp stool, with the canvas seat slung under it. It sits down wherever it stops
        const hip = 0.9, red = '#d8452a', wh = '#f4f2ea';
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.1, hip, 0], { phase: sd < 0 ? 0 : Math.PI, len: hip, amp: 0.35, side: sd }); tube([[sd * 0.1, hip, 0], [sd * 0.1, 0.04, 0]], [0.03, 0.025], red, { cap0: 'round', cap1: 'round' }); blob(sd * 0.1 - 0.06, 0, -0.04, sd * 0.1 + 0.06, 0.04, 0.14, 1, red, { n: 1 }); }
        bone = 0; legLen = hip; core(-0.2, hip, -0.3, 0.2, hip + 0.4, 0.24);
        blob(-0.22, hip - 0.04, -0.34, 0.22, hip + 0.4, 0.24, 1, wh, { n: 4 }); blob(-0.2, hip + 0.02, -0.42, 0.2, hip + 0.3, -0.12, 1, '#22242a', { n: 3 });
        tube([[0, hip + 0.3, 0.16], [0, hip + 0.6, 0.26], [0, hip + 0.86, 0.18]], [0.07, 0.05, 0.05], wh, { cap0: 'round', cap1: 'round', segs: 6 });
        B(13, 'part', [0, hip - 0.03, -0.04]); plate([[-0.26, hip - 0.03, -0.22], [0.26, hip - 0.03, -0.22], [0.26, hip - 0.03, 0.14], [-0.26, hip - 0.03, 0.14]], 0.03, '#b8894a', { edge: '#7a5a2e' }); bone = 0; /* the seat */
        B(1, 'head', [0, hip + 0.86, 0.18], { still: true }); const hy = hip + 0.9, hz = 0.2;
        ball(0, hy, hz, 0.1, wh, { n: 3 }); tube([[0, hy - 0.02, hz + 0.06], [0, hy - 0.12, hz + 0.5]], [0.045, 0.012], red, { cap0: 'round', cap1: 'round' });
        for (const sd of [-1, 1]) ball(sd * 0.07, hy + 0.03, hz + 0.06, 0.028, '#1a1410', { n: 1 });
        B(6, 'lid', [0, hy + 0.06, hz + 0.06], { amp: 0.04 * s }); for (const sd of [-1, 1]) blob(sd * 0.07 - 0.035, hy + 0.05, hz + 0.03, sd * 0.07 + 0.035, hy + 0.09, hz + 0.1, 1, '#d8d4c8', { n: 1 });
      } else if (P === 'x_tyr_toad') { // Bigmouth's kind: a toad the size of a hay cart, nearly all mouth, laughing. Eyes up on top like two more heads, a throat that swells when he sings, a belly with medals pinned straight into it
        const hip = 0.22, gold = '#e0b040', lipc = hexMix(dk, '#4a2a1a', 0.4), tusk = '#f4efdf', BDc = rgb(bd), DKc = rgb(hexMix(bd, dk, 0.5)), PLc = rgb(hexMix(bd, bl, 0.4));
        const warty = (q, nx, ny, nz) => { if (nz > 0.5 && ny < 0.5) return rgb(bl); const k = U.hash3(Math.floor(q[0] * 13 + 60), Math.floor(q[1] * 13 + 60), Math.floor(q[2] * 13 + 60), 97); return k > 0.84 ? PLc : k < 0.2 ? DKc : BDc; };
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.28, hip, 0], { phase: sd < 0 ? 0 : Math.PI, len: hip, amp: 0.4 }); tube([[sd * 0.28, hip + 0.06, -0.02], [sd * 0.42, hip * 0.7, 0.12], [sd * 0.34, 0.07, 0.04]], [0.12, 0.1, 0.085], bd, { cap0: 'round', cap1: 'round', segs: 8 }); blob(sd * 0.34 - 0.13, 0, -0.06, sd * 0.34 + 0.13, 0.09, 0.3, 1, hexMix(bd, dk, 0.3), { n: 3 }); for (const a of [-0.09, 0, 0.09]) ball(sd * 0.34 + a, 0.04, 0.3, 0.04, hexMix(bd, bl, 0.4), { n: 2 }); }
        bone = 0; legLen = hip; core(-0.4, hip, -0.32, 0.4, hip + 0.55, 0.34);
        blob(-0.46, hip - 0.1, -0.4, 0.46, hip + 0.62, 0.38, 1, bd, { n: 5, shade: warty }); blob(-0.36, hip - 0.06, 0.06, 0.36, hip + 0.4, 0.44, 1, bl, { n: 4 });
        for (const [x, y, z, r] of [[-0.3, 0.6, -0.2, 0.06], [0.28, 0.62, -0.22, 0.07], [0, 0.66, -0.3, 0.06], [-0.4, 0.4, -0.1, 0.05], [0.41, 0.42, -0.08, 0.055], [-0.16, 0.56, -0.34, 0.05], [0.18, 0.5, -0.36, 0.06]]) ball(x, hip + y - 0.1, z, r, hexMix(bd, bl, 0.35), { n: 2 });
        tube([[-0.26, hip + 0.36, 0.33], [0, hip + 0.26, 0.45], [0.26, hip + 0.36, 0.33]], [0.014, 0.014, 0.014], '#a82a24', { segs: 4, cap0: 'round', cap1: 'round' }); for (let i = 0; i < 5; i++) { const u = i / 4, x = -0.22 + u * 0.44, y = hip + 0.31 - Math.sin(u * Math.PI) * 0.09; ball(x, y - 0.05, 0.4 + Math.sin(u * Math.PI) * 0.045, 0.036, gold, { n: 2 }); } cone([0, hip + 0.3, 0.44], [0, 1, 0.25], 0.14, 0.04, ac, { emis: true, segs: 5 }); cone([-0.035, hip + 0.31, 0.435], [-0.4, 1, 0.2], 0.08, 0.025, ac, { emis: true, segs: 4 });
        B(2, 'arm', [-0.44, hip + 0.4, 0.05], { side: -1, amp: 0.25 }); tube([[-0.44, hip + 0.4, 0.05], [-0.58, hip + 0.2, 0.16], [-0.52, hip + 0.06, 0.3]], [0.085, 0.075, 0.07], bd, { cap0: 'round', cap1: 'round', segs: 7 }); for (const a of [-0.05, 0, 0.05]) ball(-0.52 + a, hip + 0.02, 0.35, 0.035, hexMix(bd, bl, 0.4), { n: 2 });
        B(3, 'arm', [0.44, hip + 0.4, 0.05], { side: 1, amp: 0.25 }); tube([[0.44, hip + 0.4, 0.05], [0.6, hip + 0.3, 0.2], [0.56, hip + 0.44, 0.36]], [0.085, 0.075, 0.07], bd, { cap0: 'round', cap1: 'round', segs: 7 }); ball(0.56, hip + 0.45, 0.37, 0.075, bd, { n: 2 });
        tube([[0.56, hip + 0.44, 0.38], [0.56, hip + 0.62, 0.42], [0.56, hip + 0.74, 0.44]], [0.022, 0.022, 0.026], '#f1e8d4', { segs: 5, cap0: 'round', cap1: 'round' }); blob(0.46, hip + 0.7, 0.34, 0.66, hip + 0.94, 0.56, 1, '#a8562a', { n: 3 }); blob(0.5, hip + 0.86, 0.42, 0.63, hip + 0.96, 0.54, 1, '#d98a4a', { n: 2 });
        bone = 0; B(1, 'head', [0, hip + 0.5, 0.05], { still: true }); const hy = hip + 0.52, hz = 0.06;
        blob(-0.38, hy - 0.04, hz - 0.26, 0.38, hy + 0.3, hz + 0.36, 1, bd, { n: 5, shade: warty }); blob(-0.3, hy - 0.05, hz + 0.0, 0.3, hy + 0.06, hz + 0.33, 1, '#3a1018', { n: 2 });
        for (const sd of [-1, 1]) { ball(sd * 0.05, hy + 0.14, hz + 0.352, 0.014, '#120c0c', { n: 1 }); ball(sd * 0.2, hy + 0.3, hz + 0.1, 0.12, bd, { n: 3 }); const x = sd * 0.2; blob(x - 0.085, hy + 0.26, hz + 0.12, x + 0.085, hy + 0.41, hz + 0.235, 1, '#f6f0d8', { n: 3 }); ball(x - sd * 0.01, hy + 0.33, hz + 0.215, 0.05, C.eye, { emis: true, n: 2 }); blob(x - sd * 0.01 - 0.034, hy + 0.318, hz + 0.25, x - sd * 0.01 + 0.034, hy + 0.342, hz + 0.268, 1, '#0a0810', { n: 1 }); ball(x + 0.02, hy + 0.36, hz + 0.262, 0.01, '#ffffff', { n: 1, emis: true }); ball(sd * 0.29, hy + 0.1, hz + 0.22, 0.09, hexMix(bd, bl, 0.3), { n: 3 }); }
        tube([[-0.36, hy + 0.1, hz + 0.1], [-0.24, hy + 0.035, hz + 0.3], [0, hy + 0.02, hz + 0.375], [0.24, hy + 0.035, hz + 0.3], [0.36, hy + 0.1, hz + 0.1]], [0.016, 0.028, 0.03, 0.028, 0.016], lipc, { segs: 6, cap0: 'round', cap1: 'round' });
        crownlet(0, hy + 0.3, hz - 0.02, 0.085, 0.1);
        B(6, 'lid', [0, hy + 0.4, hz + 0.18], { amp: 0.14 * s }); for (const sd of [-1, 1]) blob(sd * 0.2 - 0.095, hy + 0.395, hz + 0.1, sd * 0.2 + 0.095, hy + 0.535, hz + 0.245, 1, hexMix(bd, dk, 0.2), { n: 3 });
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'brow', [sd * 0.2, hy + 0.44, hz + 0.2], { side: sd, amp: 0.04 * s }); tube([[sd * 0.1, hy + 0.425, hz + 0.24], [sd * 0.2, hy + 0.455, hz + 0.25], [sd * 0.3, hy + 0.42, hz + 0.16]], [0.016, 0.028, 0.015], dk, { segs: 6, cap0: 'round', cap1: 'round' }); }
        B(9, 'jaw', [0, hy + 0.02, hz - 0.1]); blob(-0.34, hy - 0.2, hz - 0.1, 0.34, hy + 0.01, hz + 0.36, 1, bl, { n: 4 }); ball(0, hy - 0.2, hz + 0.22, 0.17, hexMix(bl, '#ffffff', 0.15), { n: 3 }); ball(0, hy - 0.08, hz + 0.345, 0.07, bl, { n: 2 }); // the throat he sings with, and a button of a chin on top of it
        tube([[-0.32, hy + 0.045, hz + 0.1], [0, hy - 0.03, hz + 0.37], [0.32, hy + 0.045, hz + 0.1]], [0.014, 0.028, 0.014], lipc, { segs: 6, cap0: 'round', cap1: 'round' }); blob(-0.16, hy - 0.06, hz + 0.02, 0.16, hy + 0.0, hz + 0.3, 1, '#d0506a', { n: 3 }); for (const sd of [-1, 1]) blob(sd * 0.1 - 0.025, hy - 0.01, hz + 0.3, sd * 0.1 + 0.025, hy + 0.05, hz + 0.34, 0.8, tusk, { n: 1 });
        bone = 0;
      } else if (P === 'x_tyr_moon') { // the Moon's tyrants: a great jellyfish of pale glass riding the thin air. A lit heart seen through the bell, a frill round its rim, long arms trailing, and under the brow of the bell two eyes that have never blinked
        kind = 'floater'; flyer = true; hover = 0.34; legLen = 0.4; const cy = 0.78, R = 0.4, glass = hexMix(bd, '#ffffff', 0.35), BDc = rgb(bd), GLc = rgb(glass), ACc = rgb(hexMix(ac, bd, 0.45));
        blob(-R, cy - 0.12, -R, R, cy + 0.42, R, 1, bd, { n: 5, under: bl, shade: (q, nx, ny, nz) => ny > 0.75 ? GLc : (Math.floor((Math.atan2(nx, nz) + 3.2) * 2.55) % 2 && ny < 0.6) ? ACc : BDc }); core(-R * 0.8, cy - 0.1, -R * 0.8, R * 0.8, cy + 0.4, R * 0.8);
        ball(0, cy + 0.12, 0, 0.13, ac, G); hring(0, cy - 0.1, 0, R * 0.96, 0.05, hexMix(bd, dk, 0.4)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ball(Math.cos(a) * R * 0.97, cy - 0.13, Math.sin(a) * R * 0.97, 0.045, i % 2 ? ac : pale, i % 2 ? G : { n: 1 }); }
        for (const sd of [-1, 1]) { blob(sd * 0.15 - 0.1, cy + 0.12, R * 0.74, sd * 0.15 + 0.1, cy + 0.2, R * 0.98, 0.8, dk, { n: 2 }); cone([sd * 0.3, cy + 0.36, 0.1], [sd * 0.6, 1, 0.1], 0.2, 0.045, dk, { segs: 5 }); }
        glare(0.15, cy + 0.02, R * 0.88, 0.06, { mood: ['grim', 'sly', 'glee'][(sp.tyrMood || 0) % 3], col: C.eye }); maw(cy - 0.06, R * 0.97, 0.1, ['grim', 'sly', 'glee'][(sp.tyrMood || 0) % 3]);
        B(6, 'tail', [0, cy - 0.1, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.4, r0 = R * (i % 2 ? 0.62 : 0.34), L = i % 2 ? 0.5 : 0.72, x = Math.cos(a) * r0, z = Math.sin(a) * r0; tube([[x, cy - 0.1, z], [x * 1.15, cy - 0.1 - L * 0.4, z * 1.15 - 0.05], [x * 0.9, cy - 0.1 - L * 0.75, z * 0.9 - 0.12], [x * 1.05, cy - 0.1 - L, z * 1.05 - 0.2]], [0.04, 0.032, 0.022, 0.008], i % 2 ? hexMix(bd, dk, 0.3) : bl, { cap0: 'none', cap1: 'round', segs: 5 }); if (i % 2 === 0) ball(x * 1.05, cy - 0.1 - L, z * 1.05 - 0.2, 0.03, ac, G); }
        bone = 0;
      } else if (P === 'x_tyr_halo') { // the Halo's tyrants: a bison of cooled lava. A hump of black crust over the shoulders split with fire, a low heavy head, horns out sideways and up, a beard of cinders
        kind = 'quadruped'; const leg = 0.4, L = 0.95, w = 0.26, crust = hexMix(dk, '#17110e', 0.5), CRc = rgb(crust), BDc = rgb(bd), HOT = rgb(ac);
        leg4(leg, w * 0.72, L * 0.34, -L * 0.36, 0.075, hexMix(bd, dk, 0.5), dk, { toe: 1.3 });
        blob(-w, leg - 0.06, -L / 2, w, leg + 0.38, L * 0.3, 1, bd, { under: bl }); core(-w, leg - 0.04, -L / 2, w, leg + 0.4, L / 2);
        blob(-w * 1.12, leg + 0.1, -0.05, w * 1.12, leg + 0.72, L * 0.52, 1, crust, { n: 5, shade: (q, nx, ny, nz) => { const k = U.hash3(Math.floor(q[0] * 11 + 50), Math.floor(q[1] * 11 + 50), Math.floor(q[2] * 11 + 50), 91); return k > 0.86 ? HOT : k < 0.5 ? CRc : BDc; } });
        for (const [x0, z0, x1, z1] of [[-0.12, 0.05, 0.02, 0.2], [0.02, 0.2, -0.05, 0.38], [0.12, 0.0, 0.2, 0.22]]) tube([[x0, leg + 0.7, z0], [(x0 + x1) / 2 + 0.03, leg + 0.735, (z0 + z1) / 2], [x1, leg + 0.7, z1]], [0.008, 0.02, 0.008], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'round' });
        for (let i = 0; i < 4; i++) cone([0, leg + 0.68 - i * 0.07, 0.12 - i * 0.16], [0, 1, -0.5], 0.14 - i * 0.02, 0.04, ac, { emis: true, segs: 4 });
        B(6, 'tail', [0, leg + 0.26, -L / 2]); tube([[0, leg + 0.28, -L / 2 + 0.02], [0, leg + 0.1, -L / 2 - 0.14], [0, leg - 0.14, -L / 2 - 0.16]], [0.035, 0.025, 0.02], dk, { cap0: 'none', cap1: 'round', segs: 5 }); cone([0, leg - 0.12, -L / 2 - 0.16], [0, -1, -0.2], 0.14, 0.05, ac, { emis: true, segs: 5 });
        bone = 0; B(1, 'head', [0, leg + 0.36, L * 0.44]); const hy = leg + 0.22, hz = L * 0.5;
        blob(-0.17, hy - 0.08, hz - 0.08, 0.17, hy + 0.26, hz + 0.26, 1, crust, { n: 3 }); blob(-0.12, hy - 0.16, hz + 0.14, 0.12, hy + 0.06, hz + 0.4, 0.8, bd, { n: 3 }); blob(-0.19, hy + 0.14, hz + 0.08, 0.19, hy + 0.25, hz + 0.27, 0.7, dk, { n: 2 });
        for (const sd of [-1, 1]) { curl([sd * 0.15, hy + 0.2, hz + 0.04], [sd * 1, 0.15, 0.1], 0.34, 0.055, '#e8dcc0', [0, 0.9, 0.3], { tip: ac }); ball(sd * 0.05, hy - 0.08, hz + 0.4, 0.02, ac, G); }
        glare(0.1, hy + 0.07, hz + 0.24, 0.042, { mood: ['grim', 'glee', 'sly'][(sp.tyrMood || 0) % 3], col: C.eye }); maw(hy - 0.08, hz + 0.4, 0.09, ['grim', 'glee', 'sly'][(sp.tyrMood || 0) % 3]);
        for (let i = 0; i < 5; i++) cone([(i - 2) * 0.045, hy - 0.15, hz + 0.2 + (i % 2) * 0.05], [0, -1, 0.1], 0.16 + (i % 2) * 0.05, 0.03, i % 2 ? ac : crust, i % 2 ? { emis: true, segs: 4 } : { segs: 4 });
        bone = 0;
      } else if (P === 'x_tyr_sea') { // the tyrant of Atlantis: a moray as long as a street, spotted like one, reared up off its coil with its mouth open. Fans of spines stand out behind the head and a lit fin runs down its back
        kind = 'serpent'; sway = null; legLen = 0.3; const N = 20, p = [], rr = [], BDc = rgb(bd), BLc = rgb(bl), SPc = rgb(hexMix(ac, '#ffffff', 0.25)), DKc = rgb(dk);
        for (let i = 0; i <= N; i++) { const u = i / N; if (u < 0.36) p.push([0, 1.02 - u * 1.7, 0.3 - u * 0.75 + Math.sin(u * 8) * 0.03]); else { const a = (u - 0.36) * 11, R2 = 0.25 + (u - 0.36) * 0.45; p.push([Math.cos(a) * R2, 0.4 - (u - 0.36) * 0.5, -0.02 + Math.sin(a) * R2]); } rr.push(0.14 * (1 - u * 0.62)); }
        tube(p, rr, bd, { cap0: 'round', cap1: 'round', segs: 10, shade: (q, nx, ny, nz, u) => { if (nz > 0.55 && u < 0.4) return BLc; const k = U.hash3(Math.floor(u * 46), Math.floor((Math.atan2(nx, nz) + 3.2) * 2.2), 3, 93); return k > 0.72 ? SPc : k < 0.16 ? DKc : BDc; } }); core(-0.2, 0.3, -0.25, 0.2, 0.95, 0.25);
        for (let i = 1; i < 7; i++) { const a = p[i], b = p[i + 1]; plate([[0, a[1] + 0.02, a[2] - 0.12], [0, (a[1] + b[1]) / 2 + 0.05, (a[2] + b[2]) / 2 - 0.3], [0, b[1], b[2] - 0.1]], 0.016, ac, G); }
        B(1, 'head', [0, 1.0, 0.28]); const hy = 1.04, hz = 0.34;
        blob(-0.15, hy - 0.08, hz - 0.14, 0.15, hy + 0.15, hz + 0.16, 1, bd, { n: 3, under: bl }); blob(-0.11, hy - 0.01, hz + 0.08, 0.11, hy + 0.12, hz + 0.44, 0.7, bd, { n: 3 });
        for (const sd of [-1, 1]) { for (let i = 0; i < 4; i++) { const a = -0.5 + i * 0.42; plate([[sd * 0.13, hy + 0.02, hz - 0.08], [sd * (0.2 + Math.cos(a) * 0.26), hy + 0.04 + Math.sin(a) * 0.28, hz - 0.22], [sd * 0.13, hy - 0.04, hz - 0.14]], 0.012, i % 2 ? ac : hexMix(bd, ac, 0.5), i % 2 ? G : {}); } for (let i = 0; i < 5; i++) cone([sd * 0.085, hy, hz + 0.16 + i * 0.06], [sd * 0.1, -1, 0], 0.06, 0.014, '#f4f0e0', { segs: 4 }); ball(sd * 0.04, hy + 0.1, hz + 0.43, 0.014, dk, { n: 1 }); }
        glare(0.1, hy + 0.08, hz + 0.14, 0.04, { mood: 'sly', col: C.eye });
        B(9, 'jaw', [0, hy - 0.04, hz]); blob(-0.1, hy - 0.2, hz + 0.02, 0.1, hy - 0.08, hz + 0.4, 0.6, bl, { n: 3 }); for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) cone([sd * 0.075, hy - 0.09, hz + 0.16 + i * 0.065], [sd * 0.1, 1, 0], 0.05, 0.013, '#f4f0e0', { segs: 4 }); ball(0, hy - 0.11, hz + 0.1, 0.05, '#b03a4a', { n: 2 });
        bone = 0;
      } else if (P === 'x_mosa') { // Abyssaurus, the sea-lizard round the Lost World: a jaw as long as a boat, four paddles, a lit frill down its back
        kind = 'serpent'; legLen = 0.3; sway = { amp: 0.08 * s, freq: 1.6 / s, speed: 3, from: -0.2 * s }; const BDc = rgb(bd), BLc = rgb(bl), AC = rgb(ac), cy = 0.42;
        tube([[0, cy, 0.5], [0, cy + 0.03, 0], [0, cy, -0.7], [0, cy - 0.02, -1.3], [0, cy + 0.04, -1.75]], [0.2, 0.3, 0.24, 0.12, 0.05], bd, { cap0: 'round', cap1: 'round', segs: 12, shade: (q, nx, ny, nz, u) => ny < -0.25 ? BLc : (ny > 0.3 && Math.abs(nx) > 0.35 && Math.floor(u * 16) % 2) ? AC : BDc });
        for (let i = 0; i < 9; i++) { const z = 0.3 - i * 0.2, h = 0.14 + Math.sin(i / 8 * Math.PI) * 0.14, y = cy + 0.27 - Math.pow((z + 0.3) / 1.2, 2) * 0.12; plate([[0, y - 0.04, z + 0.09], [0, y + h, z - 0.04], [0, y - 0.04, z - 0.1]], 0.02, ac, G); }
        for (let i = 0; i < 3; i++) grow(0.0, cy + 0.36, -0.1 - i * 0.4, 0.055);
        for (const [sd, z, bi, len] of [[-1, 0.2, 2, 0.5], [1, 0.2, 3, 0.5], [-1, -0.7, 4, 0.36], [1, -0.7, 5, 0.36]]) { B(bi, 'arm', [sd * 0.24, cy - 0.1, z], { phase: (bi % 2) ? Math.PI : 0, side: sd, amp: 0.3 }); plate([[sd * 0.22, cy - 0.08, z + 0.1], [sd * (0.3 + len * 0.6), cy - 0.2, z + 0.02], [sd * (0.3 + len), cy - 0.3, z - len * 0.6], [sd * (0.26 + len * 0.4), cy - 0.2, z - len * 0.5], [sd * 0.22, cy - 0.1, z - 0.1]], 0.035, hexMix(bd, dk, 0.3), { edge: ac }); }
        bone = 0; plate([[0, cy + 0.04, -1.7], [0, cy + 0.42, -2.1], [0, cy + 0.1, -1.95]], 0.03, hexMix(bd, ac, 0.4), { edge: ac }); plate([[0, cy + 0.04, -1.7], [0, cy + 0.08, -1.95], [0, cy - 0.3, -2.12]], 0.03, hexMix(bd, ac, 0.4), { edge: ac });
        B(1, 'head', [0, cy, 0.5]); blob(-0.2, cy - 0.13, 0.38, 0.2, cy + 0.15, 0.82, 1, bd, { under: bl }); blob(-0.13, cy - 0.08, 0.7, 0.13, cy + 0.08, 1.32, 0.7, bd, { n: 3 });
        for (const sd of [-1, 1]) { for (let i = 0; i < 7; i++) cone([sd * 0.105, cy - 0.06, 0.78 + i * 0.075], [sd * 0.1, -1, 0], 0.07, 0.018, '#f4f0e0', { segs: 4 }); curl([sd * 0.14, cy + 0.13, 0.5], [sd * 0.3, 0.6, -1], 0.26, 0.04, ac, [0, 0.3, 0], G); ball(sd * 0.05, cy + 0.06, 1.3, 0.016, dk, { n: 1 }); }
        look(0.17, cy + 0.08, 0.68, 0.045, { brow: dk, glow: true, col: C.eye });
        B(9, 'jaw', [0, cy - 0.08, 0.6]); blob(-0.115, cy - 0.2, 0.6, 0.115, cy - 0.09, 1.28, 0.55, bl, { n: 3 }); for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) cone([sd * 0.09, cy - 0.1, 0.8 + i * 0.08], [sd * 0.1, 1, 0], 0.06, 0.016, '#f4f0e0', { segs: 4 }); bone = 0;
      } else if (P === 'x_mantle' || P === 'l_amber') { // two great serpents reared on their coils. Mantlewyrm of the Core: black glass over fire, a crown of horns.
        // And the Lost World's old one: a serpent half fossil, ribs showing, amber grown along its neck
        kind = 'serpent'; sway = null; legLen = 0.3; const M = P === 'x_mantle', r0 = 0.15, N = 22, p = [], rr = [], BDc = rgb(M ? bd : hexMix(bd, dk, 0.7)), HOT = rgb(M ? ac : pale), BLc = rgb(bl), amber = '#ffb030';
        for (let i = 0; i <= N; i++) { const u = i / N; if (u < 0.32) p.push([0, 1.0 - u * 2.0, 0.34 - u * 0.8]); else { const a = (u - 0.32) * 12, R2 = 0.24 + (u - 0.32) * 0.5; p.push([Math.cos(a) * R2, 0.36 - (u - 0.32) * 0.38, -0.08 + Math.sin(a) * R2]); } rr.push(r0 * (1 - u * 0.6)); }
        tube(p, rr, bd, { cap0: 'round', cap1: 'round', segs: 12, shade: (q, nx, ny, nz, u) => (M ? Math.floor(u * 40) % 4 === 0 : (Math.floor(u * 44) % 2 === 0 && ny > -0.2)) ? HOT : (ny < -0.5 && !M) ? BLc : BDc });
        for (let i = 1; i < N - 1; i++) { const q = p[i], r = rr[i]; if (M) { if (i % 3 === 0) loopM(q, [1, 0, 0], i < 7 ? [0, 0.4, 0.9] : [0, 1, 0], r * 1.04, r * 1.04, 0.014, ac, G); cone([q[0], q[1] + r * 0.8, q[2] - (i < 7 ? r * 0.5 : 0)], [0, 1, -0.6], 0.14 - i * 0.003, 0.045, dk, { segs: 4 }); }
          else if (i < 8) plate([[0, q[1] + r * 0.3, q[2] - r * 0.7], [0, q[1] + r * 1.2 + 0.2 * Math.sin(i / 8 * Math.PI), q[2] - r * 1.6 - 0.1], [0, q[1] - r * 0.5, q[2] - r * 0.9]], 0.02, amber, G); else if (i % 2 === 0) cone([q[0], q[1] + r * 0.8, q[2]], [0, 1, 0], 0.1, 0.03, pale, { segs: 4 }); }
        const hy = 1.04, hz = 0.42; B(1, 'head', [0, hy - 0.04, hz - 0.14]); blob(-0.17, hy - 0.11, hz - 0.16, 0.17, hy + 0.13, hz + 0.3, 1, M ? bd : pale, { under: M ? bl : hexMix(pale, dk, 0.3), tap: [1, 0.85] });
        if (!M) for (const sd of [-1, 1]) ball(sd * 0.115, hy + 0.05, hz + 0.13, 0.06, dk, { n: 3 });
        look(0.115, hy + 0.05, hz + 0.15, 0.042, { glow: true, brow: dk, col: C.eye && M ? C.eye : ac });
        for (const sd of [-1, 1]) { arc((u) => { const a = u * 2.0; return [sd * (0.1 + Math.sin(a) * 0.12), hy - 0.07, hz + 0.26 + (1 - Math.cos(a)) * 0.12 - u * 0.03]; }, 6, 0.035, M ? ac : pale, M ? G : null); cone([sd * 0.05, hy - 0.09, hz + 0.24], [0, -1, 0.2], 0.1, 0.022, '#f4f0e0', { segs: 4 });
          curl([sd * 0.1, hy + 0.1, hz - 0.04], [sd * 0.5, 1, -0.5], 0.4, 0.05, M ? dk : pale, [sd * 0.2, 0.4, 0.3]); if (M) curl([sd * 0.15, hy + 0.04, hz - 0.1], [sd * 1, 0.4, -0.6], 0.3, 0.04, ac, [0, 0.5, 0], G); }
        if (M) { cone([0, hy + 0.12, hz], [0, 1, -0.3], 0.34, 0.05, ac, G); ball(0, 0.66, 0.16, 0.07, ac, G); for (let i = 0; i < 3; i++) ball((i - 1) * 0.06, hy - 0.2 - i * 0.07, hz + 0.2, 0.025, ac, G); }
        bone = 0; const e = p[N]; if (M) grow(e[0], e[1] + 0.1, e[2], 0.07); else { for (let j = 0; j < 3; j++) ball(e[0], e[1] + 0.02 + j * 0.05, e[2], 0.05 - j * 0.008, pale, { n: 2 }); grow(0, hy + 0.3, hz - 0.06, 0.06); }
      } else if (P === 'x_warden') { // the Core's wardens: basalt columns that stood up, a furnace glow where a heart would be
        kind = 'biped'; leg2(0.3, 0.14, 0.07, rock, dk, { toe: 2 });
        for (const [x, h, w2] of [[0, 0.98, 0.15], [-0.22, 0.86, 0.12], [0.22, 0.9, 0.12], [-0.1, 0.8, 0.11], [0.12, 0.82, 0.1]]) blob(x - w2, 0.26, (x === 0 ? -0.15 : -0.1) - (Math.abs(x) < 0.15 && x !== 0 ? -0.14 : 0), x + w2, h, (x === 0 ? 0.15 : 0.1) + (Math.abs(x) < 0.15 && x !== 0 ? 0.14 : 0), 0.25, x === 0 ? bd : rock, { n: 2 });
        ball(0, 0.62, 0.16, 0.09, ac, G); ring(0, 0.62, 0.2, 0.12, 0.12, 0.02, dk); for (let i = 0; i < 4; i++) tube([[0, 0.62, 0.21], [Math.cos(i * 1.57 + 0.6) * 0.2, 0.62 + Math.sin(i * 1.57 + 0.6) * 0.2, 0.19]], [0.012, 0.004], ac, { emis: true, segs: 3 });
        arm2(0.86, 0.36, 0.46, 0.085, rock, dk, { out: 0.15, hand: (sd, hx, hy2, hz) => blob(hx - 0.11, hy2 - 0.14, hz - 0.1, hx + 0.11, hy2 + 0.06, hz + 0.12, 0.3, bd, { n: 2 }) });
        B(1, 'head', [0, 0.98, 0]); blob(-0.13, 0.98, -0.12, 0.13, 1.22, 0.13, 0.3, bd, { n: 2 }); tube([[-0.1, 1.1, 0.135], [0.1, 1.1, 0.135]], [0.022, 0.022], ac, { emis: true, segs: 5, cap0: 'round', cap1: 'round' });
        for (const sd of [-1, 1]) cone([sd * 0.1, 1.2, -0.02], [sd * 0.4, 1, -0.2], 0.2, 0.05, rock, { segs: 4 }); grow(0, 1.3, 0, 0.055); bone = 0;
      } else if (P === 'l_core') { // the Core's legend: a furnace that walks, an anvil for a brow, a hammer for one hand
        kind = 'biped'; leg2(0.28, 0.15, 0.075, dk, rock, { toe: 2 });
        blob(-0.31, 0.22, -0.25, 0.31, 0.8, 0.25, 1, rock, { under: dk }); blob(-0.17, 0.33, 0.17, 0.17, 0.62, 0.262, 0.5, '#ff8a2a', { emis: true, n: 2 }); for (let i = 0; i < 4; i++) tube([[-0.12 + i * 0.08, 0.33, 0.265], [-0.12 + i * 0.08, 0.62, 0.265]], [0.014, 0.014], dk, { segs: 4 }); ring(0, 0.475, 0.262, 0.19, 0.17, 0.022, bd);
        for (const sd of [-1, 1]) { tube([[sd * 0.2, 0.74, -0.14], [sd * 0.26, 1.0, -0.22], [sd * 0.26, 1.18, -0.22]], [0.07, 0.06, 0.065], dk, { cap0: 'none', cap1: 'flat' }); ball(sd * 0.26, 1.19, -0.22, 0.045, '#ff8a2a', G); grow(sd * 0.26, 1.3, -0.22, 0.06); }
        arm2(0.72, 0.33, 0.38, 0.075, rock, dk, { out: 0.25, hand: (sd, hx, hy2, hz) => { if (sd > 0) { tube([[hx, hy2 - 0.06, hz], [hx + 0.04, hy2 + 0.42, hz + 0.12]], [0.025, 0.025], bd, { cap0: 'round', cap1: 'round' }); blob(hx - 0.1, hy2 + 0.36, hz - 0.04, hx + 0.18, hy2 + 0.56, hz + 0.3, 0.3, dk, { n: 2 }); ring(hx + 0.04, hy2 + 0.46, hz + 0.3, 0.08, 0.08, 0.014, ac, G); }
          else for (const q of [-1, 1]) tube([[hx, hy2, hz], [hx + q * 0.05, hy2 - 0.02, hz + 0.16], [hx + q * 0.015, hy2 - 0.03, hz + 0.3]], [0.02, 0.018, 0.012], dk, { segs: 5, cap1: 'round' }); } });
        B(1, 'head', [0, 0.8, 0]); blob(-0.17, 0.8, -0.11, 0.17, 1.0, 0.15, 0.5, rock, { n: 3 }); blob(-0.25, 0.98, -0.13, 0.25, 1.07, 0.17, 0.3, dk, { n: 2 }); cone([0.25, 1.025, 0.02], [1, 0, 0], 0.2, 0.045, dk, { segs: 6 });
        look(0.085, 0.9, 0.14, 0.042, { glow: true, brow: dk }); tube([[-0.07, 0.83, 0.155], [0.07, 0.83, 0.155]], [0.012, 0.012], '#ff8a2a', { emis: true, segs: 4 });
        for (let i = 0; i < 3; i++) blob(-0.14 + i * 0.1, 1.07, -0.04, -0.06 + i * 0.1, 1.12 + (i === 1 ? 0.03 : 0), 0.08, 0.3, ac, { emis: true, n: 2 }); bone = 0;
      } else if (P === 'l_sky') { // the Sky's legend: a whale of cloud that swims the high air and spouts the wind
        kind = 'floater'; flyer = true; hover = 0.5; legLen = 0.4;
        blob(-0.3, 0.4, -0.62, 0.3, 0.86, 0.5, 1, bd, { under: bl }); blob(-0.28, 0.42, 0.18, 0.28, 0.84, 0.76, 1, bd, { under: bl });
        for (let i = 0; i < 5; i++) tube([[(i - 2) * 0.09, 0.44 + Math.abs(i - 2) * 0.035, 0.7 - Math.abs(i - 2) * 0.03], [(i - 2) * 0.1, 0.41 + Math.abs(i - 2) * 0.04, 0.2]], [0.008, 0.008], hexMix(bl, dk, 0.3), { segs: 3 });
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ball(Math.cos(a) * 0.3, 0.44 + (i % 3) * 0.05, -0.1 + Math.sin(a) * 0.5, 0.1 + (i % 2) * 0.03, pale, { n: 3 }); } for (let i = 0; i < 5; i++) ball(Math.sin(i * 2) * 0.12, 0.86, -0.4 + i * 0.16, 0.09, pale, { n: 3 });
        for (let i = 0; i < 7; i++) ball(Math.cos(i * 2.4) * 0.26, 0.6 + Math.sin(i * 1.7) * 0.14, 0.3 + Math.sin(i * 2.4) * 0.3, 0.02, ac, G);
        look(0.17, 0.64, 0.7, 0.05, { brow: dk }); tube([[-0.2, 0.52, 0.66], [0, 0.47, 0.76], [0.2, 0.52, 0.66]], [0.01, 0.014, 0.01], dk, { segs: 4, cap0: 'round', cap1: 'round' });
        for (let i = 0; i < 3; i++) { arc((u) => [(i - 1) * (0.05 + u * 0.3), 0.86 + Math.sin(u * 2.2) * 0.5, 0.3 - u * 0.1], 7, 0.035, pale, G); grow((i - 1) * 0.38, 1.28, 0.2, 0.07); }
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.28, 0.52, 0.16], { side: sd, fold: -0.2 }); plate([[sd * 0.27, 0.56, 0.3], [sd * 0.6, 0.44, 0.16], [sd * 0.86, 0.34, -0.2], [sd * 0.56, 0.4, -0.12], [sd * 0.28, 0.5, 0.04]], 0.04, hexMix(bd, dk, 0.25), { edge: pale }); }
        bone = 0; B(6, 'tail', [0, 0.62, -0.6]); tube([[0, 0.62, -0.56], [0, 0.6, -0.9], [0, 0.64, -1.15]], [0.2, 0.11, 0.06], bd, { cap0: 'none', cap1: 'round' }); for (const sd of [-1, 1]) plate([[0, 0.64, -1.1], [sd * 0.36, 0.68, -1.36], [sd * 0.3, 0.66, -1.16], [0, 0.64, -1.2]], 0.035, hexMix(bd, dk, 0.25), { edge: pale }); bone = 0;
      } else if (P === 'lm_crater' || P === 'lh_sky') { // two bearers. The Crater's legend holds a falling star over its head and has not dropped it yet.
        // The Halo's sky legend holds up a ring with the storm caught inside it
        kind = 'biped'; const Mn = P === 'lm_crater', trim = Mn ? rock : brass; leg2(0.32, 0.13, 0.06, trim, dk, { toe: 2 });
        blob(-0.24, 0.28, -0.18, 0.24, 0.82, 0.18, 1, bd, { under: trim, tap: [0.8, 1.1] }); hring(0, 0.34, 0, 0.2, 0.03, trim);
        for (const sd of [-1, 1]) { ball(sd * 0.3, 0.78, 0, 0.13, trim, { n: 4 }); if (Mn) { hring(sd * 0.3, 0.9, 0, 0.07, 0.02, pale); ball(sd * 0.3, 0.885, 0, 0.05, ac, G); } else cone([sd * 0.34, 0.86, 0], [sd, 0.8, 0], 0.16, 0.05, ac, G);
          B(sd < 0 ? 2 : 3, 'arm', [sd * 0.29, 0.78, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd, amp: 0.08 }); tube([[sd * 0.3, 0.78, 0], [sd * 0.4, 1.04, 0.02], [sd * 0.26, 1.3, 0.04]], [0.06, 0.05, 0.05], bd, { cap0: 'round', cap1: 'round' }); ball(sd * 0.26, 1.32, 0.04, 0.065, trim, { n: 3 }); }
        bone = 0;
        if (Mn) { ball(0, 1.56, 0.04, 0.25, rock, { n: 5 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; tube([[Math.cos(a) * 0.1, 1.56 + Math.sin(a) * 0.1, 0.27], [Math.cos(a + 0.5) * 0.17, 1.56 + Math.sin(a + 0.5) * 0.17, 0.22], [Math.cos(a + 0.2) * 0.24, 1.56 + Math.sin(a + 0.2) * 0.24, 0.1]], [0.016, 0.014, 0.006], ac, { emis: true, segs: 4 }); }
          for (let i = 0; i < 4; i++) cone([(i - 1.5) * 0.1, 1.72, -0.1], [(i - 1.5) * 0.3, 1, -0.9], 0.34 + (i % 2) * 0.16, 0.06, ac, G); grow(-0.32, 1.7, 0, 0.06); grow(0.32, 1.66, 0, 0.06); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.09, 0.8, -0.17], [(i - 2) * 0.3, -1, -0.5], 0.4 + (i % 2) * 0.1, 0.04, pale, G); }
        else { loop([0, 1.62, 0.04], X, Y, 0.44, 0.44, 0.05, brass); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ball(Math.cos(a) * 0.44, 1.62 + Math.sin(a) * 0.44, 0.08, 0.04, ac, G); }
          for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; tube([[Math.cos(a) * 0.38, 1.62 + Math.sin(a) * 0.38, 0.04], [Math.cos(a + 1) * 0.12, 1.62 + Math.sin(a + 1) * 0.12, 0.04], [Math.cos(a + 2.2) * 0.2, 1.62 + Math.sin(a + 2.2) * 0.2, 0.04], [Math.cos(a + 3.3) * 0.38, 1.62 + Math.sin(a + 3.3) * 0.38, 0.04]], [0.012, 0.02, 0.016, 0.008], ac, { emis: true, segs: 4 }); }
          grow(0, 2.12, 0.04, 0.07); plate([[-0.2, 0.8, -0.17], [0.2, 0.8, -0.17], [0.3, 0.2, -0.3], [-0.3, 0.2, -0.3]], 0.025, hexMix(bd, ac, 0.3), { edge: brass }); }
        B(1, 'head', [0, 0.82, 0]); blob(-0.13, 0.82, -0.11, 0.13, 1.06, 0.13, 1, Mn ? bd : brass, { under: bl }); look(0.065, 0.95, 0.115, 0.04, { glow: true, brow: dk });
        if (Mn) cone([0, 1.04, 0], [0, 1, -0.3], 0.14, 0.04, ac, G); else for (let i = 0; i < 5; i++) plate([[0, 1.04, 0.06 - i * 0.04], [(i - 2) * 0.03, 1.2 + Math.sin(i / 4 * Math.PI) * 0.1, -0.02 - i * 0.05], [0, 1.03, -0.02 - i * 0.04]], 0.015, ac, G); bone = 0;
      } else if (P === 'lm_sky') { // the Moon's sky legend: a herald in a long robe, a halo behind its head and two crescents for wings
        kind = 'biped'; leg2(0.14, 0.1, 0.04, dk, dk); tube([[0, 0.92, 0], [0, 0.5, 0], [0, 0.07, 0]], [0.16, 0.22, 0.34], bd, { cap0: 'none', cap1: 'flat', segs: 12 }); hring(0, 0.08, 0, 0.34, 0.025, ac, G); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; ball(Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3, 0.022, ac, G); }
        blob(-0.17, 0.84, -0.13, 0.17, 1.22, 0.13, 1, bd, { under: bl }); hring(0, 0.9, 0, 0.165, 0.025, pale);
        arm2(1.14, 0.18, 0.36, 0.036, bd, pale, { out: 0.35, hand: (sd, hx, hy2, hz) => { if (sd > 0) { tube([[hx, hy2 - 0.5, hz + 0.02], [hx, hy2 + 0.74, hz + 0.02]], [0.016, 0.016], dk, { cap0: 'round', cap1: 'round' }); arc((u) => { const a = -1.2 + u * 3.6; return [hx + Math.cos(a) * 0.13, hy2 + 0.86 + Math.sin(a) * 0.13, hz + 0.02]; }, 8, 0.036, ac, G); tube([[hx, hy2 + 0.86, hz + 0.02], [hx, hy2 + 0.76, hz + 0.02]], [0.005, 0.005], pale, { segs: 3 }); ball(hx, hy2 + 0.84, hz + 0.02, 0.045, '#ffffff', G); } } });
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.14, 1.08, -0.13], { side: sd, fold: -0.15 }); arc((u) => { const a = u * 2.7; return [sd * (0.18 + Math.sin(a) * 0.52), 0.86 + (1 - Math.cos(a)) * 0.42, -0.18]; }, 12, 0.085, ac, G); arc((u) => { const a = u * 2.5; return [sd * (0.18 + Math.sin(a) * 0.3), 0.92 + (1 - Math.cos(a)) * 0.26, -0.16]; }, 9, 0.045, pale); }
        B(1, 'head', [0, 1.22, 0]); ring(0, 1.36, -0.15, 0.27, 0.27, 0.022, ac, G); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; cone([Math.cos(a) * 0.28, 1.36 + Math.sin(a) * 0.28, -0.15], [Math.cos(a), Math.sin(a), 0], 0.07 + (i % 2) * 0.06, 0.02, ac, G); }
        blob(-0.13, 1.22, -0.11, 0.13, 1.47, 0.13, 1, pale, { under: bl }); look(0.065, 1.34, 0.115, 0.04, { glow: true }); arc((u) => { const a = 0.3 + u * 2.54; return [Math.cos(a) * 0.09, 1.47 + Math.sin(a) * 0.06, 0.1]; }, 6, 0.022, ac, G); bone = 0;
        B(6, 'spin', [0, 1.0, 0], { speed: 0.8 }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; grow(Math.cos(a) * 0.85, 1.0 + i * 0.12, Math.sin(a) * 0.85, 0.06); } bone = 0;
      } else if (P === 'lm_core') { // the Moon's heart: one great crystal, with what is left of its shell and three rings turning about it
        kind = 'floater'; flyer = true; hover = 0.4; legLen = 0.4; const cy = 0.66, cr = hexMix(ac, '#ffffff', 0.35);
        blob(-0.23, cy - 0.23, -0.23, 0.23, cy + 0.23, 0.23, 0.35, cr, { emis: true, n: 2 }); cone([0, cy + 0.2, 0], [0, 1, 0], 0.26, 0.17, cr, { emis: true, segs: 4 }); cone([0, cy - 0.2, 0], [0, -1, 0], 0.26, 0.17, cr, { emis: true, segs: 4 });
        look(0.09, cy + 0.02, 0.235, 0.046, { brow: dk, col: dk }); smile(cy - 0.1, 0.24, 0.03);
        for (const [x, y, z] of [[-1, -1, -0.6], [1, -1, -0.6], [-1, 1, -0.8], [1, 0.9, -0.9], [0, -1.3, 0.2]]) { blob(x * 0.27 - 0.13, cy + y * 0.2 - 0.12, z * 0.27 - 0.13, x * 0.27 + 0.13, cy + y * 0.2 + 0.12, z * 0.27 + 0.13, 0.8, rock, { n: 3 }); ball(x * 0.33, cy + y * 0.22, z * 0.3 + 0.08, 0.035, dk, { n: 2 }); }
        loopM([0, cy, 0], [1, 0, 0], [0, 0.3, 1], 0.46, 0.46, 0.03, rock); loopM([0, cy, 0], [0.5, 0.86, 0], [0, 0, 1], 0.52, 0.52, 0.026, bd); loopM([0, cy, 0], [1, 0, 0], [0, 1, 0.2], 0.58, 0.58, 0.022, ac, G);
        B(6, 'spin', [0, cy, 0], { speed: 1.0 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; cone([Math.cos(a) * 0.72, cy + (i % 2 ? 0.14 : -0.1), Math.sin(a) * 0.72], [0, 1, 0], 0.16, 0.045, ac, { emis: true, segs: 4 }); } grow(0.72, cy + 0.3, 0, 0.06); bone = 0;
        for (let i = 0; i < 5; i++) cone([(i - 2) * 0.07, cy + 0.42, -0.02], [(i - 2) * 0.35, 1, 0], 0.2 - Math.abs(i - 2) * 0.05, 0.035, ac, { emis: true, segs: 4 });
      } else if (P === 'lh_core') { // the Halo's core legend: a spirit of fire that rises out of a brass ring and has never stepped down from it
        kind = 'biped'; hover = 0.2; legLen = 0.3; const fl = hexMix(bd, ac, 0.55);
        loop([0, 0.12, 0], X, Z, 0.27, 0.27, 0.055, brass); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; ball(Math.cos(a) * 0.27, 0.16, Math.sin(a) * 0.27, 0.04, ac, G); }
        tube([[0, 0.1, 0], [0.09, 0.32, 0.02], [-0.05, 0.54, 0], [0, 0.76, 0]], [0.05, 0.15, 0.2, 0.25], fl, { emis: true, cap0: 'round', cap1: 'none', segs: 10 }); for (let i = 0; i < 4; i++) cone([Math.cos(i * 1.6) * 0.14, 0.36 + i * 0.06, Math.sin(i * 1.6) * 0.14], [Math.cos(i * 1.6), 0.8, Math.sin(i * 1.6)], 0.16, 0.05, ac, G);
        blob(-0.3, 0.7, -0.2, 0.3, 1.18, 0.2, 1, bd, { under: bl, tap: [0.7, 1.15] }); ball(0, 0.98, 0.19, 0.07, ac, G); ring(0, 0.98, 0.21, 0.1, 0.1, 0.014, brass); hring(0, 0.74, 0, 0.21, 0.035, brass);
        arm2(1.08, 0.35, 0.42, 0.09, bd, bd, { out: 0.3, hand: (sd, hx, hy2, hz) => { loop([hx - sd * 0.03, hy2 + 0.1, hz - 0.02], X, Z, 0.085, 0.085, 0.022, brass); } }); for (const sd of [-1, 1]) grow(sd * 0.36, 1.2, 0, 0.065);
        B(1, 'head', [0, 1.18, 0]); blob(-0.15, 1.18, -0.13, 0.15, 1.44, 0.14, 1, bd, { under: bl }); look(0.075, 1.32, 0.125, 0.042, { glow: true, brow: dk }); plate([[-0.07, 1.25, 0.138], [0.07, 1.25, 0.138], [0.05, 1.215, 0.14], [-0.05, 1.215, 0.14]], 0.008, '#fff6e0');
        for (const sd of [-1, 1]) { curl([sd * 0.1, 1.42, 0], [sd * 0.5, 1, 0], 0.26, 0.05, ac, [-sd * 0.3, 0.5, 0], G); loop([sd * 0.165, 1.26, 0], Y, Z, 0.045, 0.045, 0.012, brass); }
        cone([0, 1.42, -0.02], [0, 1, -0.15], 0.34, 0.08, ac, G); ball(0, 1.46, -0.02, 0.07, '#fff6c8', G); bone = 0;
      } else if (P === 'lw_selenaut') { // the Selenaut, adrift over the Moon's far side: a dark visor full of stars, a crescent at its back, small moons in tow
        kind = 'floater'; flyer = true; hover = 0.6; legLen = 0.4; const vis = '#1a1430';
        arc((u) => { const a = -0.5 + u * 4.14; return [Math.cos(a) * 0.56, 1.02 + Math.sin(a) * 0.56, -0.3]; }, 14, 0.09, ac, G);
        tube([[0, 0.72, 0], [0, 0.42, 0.0], [0, 0.12, 0.02]], [0.23, 0.17, 0.05], bd, { cap0: 'none', cap1: 'round', segs: 10 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, pp = []; for (let j = 0; j <= 5; j++) { const u = j / 5; pp.push([Math.cos(a) * (0.14 + u * 0.1) + Math.sin(u * 5 + i) * 0.04, 0.4 - u * 0.6, Math.sin(a) * (0.14 + u * 0.1) - u * 0.14]); } tube(pp, pp.map((_, j) => [0.035 * (1 - j / 7), 0.01]), bl, { emis: true, cap0: 'none', cap1: 'round', segs: 5 }); }
        blob(-0.14, 0.4, -0.3, 0.14, 0.74, -0.14, 0.6, dk, { n: 3 }); for (const sd of [-1, 1]) { tube([[sd * 0.08, 0.72, -0.24], [sd * 0.16, 0.96, -0.3]], [0.012, 0.01], dk, { segs: 4 }); ball(sd * 0.16, 0.98, -0.3, 0.03, C.eye, G); }
        loopM([0, 0.72, 0], [1, 0, 0], [0, 0, 1], 0.3, 0.3, 0.05, bl);
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.22, 0.64, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd, amp: 0.15 }); const hx = sd * 0.46, hy2 = 0.36, hz2 = 0.16; tube([[sd * 0.22, 0.64, 0], [sd * 0.38, 0.52, 0.06], [hx, hy2, hz2]], [0.07, 0.065, 0.07], bd, { cap0: 'round', cap1: 'round' }); hring(hx, hy2 + 0.05, hz2, 0.075, 0.02, bl); ball(hx, hy2 - 0.02, hz2 + 0.02, 0.075, pale, { n: 3 });
          if (sd > 0) arc((u) => { const a = -1.0 + u * 3.4; return [hx + 0.02 + Math.cos(a) * 0.15, hy2 + 0.16 + Math.sin(a) * 0.15, hz2 + 0.06]; }, 9, 0.045, ac, G); }
        B(1, 'head', [0, 0.74, 0]); blob(-0.35, 0.72, -0.35, 0.35, 1.34, 0.35, 1, bd, { under: bl }); blob(-0.25, 0.82, 0.13, 0.25, 1.2, 0.37, 1, vis, { n: 5 }); ring(0, 1.01, 0.33, 0.26, 0.2, 0.02, bl);
        look(0.1, 1.0, 0.36, 0.06, { col: C.eye, glow: true }); for (let i = 0; i < 6; i++) ball(Math.cos(i * 2.3) * 0.17, 1.0 + Math.sin(i * 1.9) * 0.12, 0.365, 0.012, '#ffffff', G);
        grow(0, 1.42, 0, 0.07); bone = 0; B(6, 'spin', [0, 0.9, 0], { speed: 0.7 }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; phaseOrb(Math.cos(a) * 0.8, 0.8 + i * 0.16, Math.sin(a) * 0.8, 0.08, '#f4f6ff', '#2a2f52', i === 0 ? 0.6 : i === 1 ? 0.05 : -2); } bone = 0;
      } else if (P === 'lw_ring') { // the Ringwarden of the Halo's highest mesa: its two wings are the two halves of a ring, feathered in glass, and its tail is lightning
        kind = 'bird'; flyer = true; hover = 0.5; legLen = 0.3; const cy = 0.86, R = 1.0;
        blob(-0.2, 0.6, -0.4, 0.2, 0.98, 0.3, 1, bd, { under: bl }); blob(-0.15, 0.62, 0.12, 0.15, 0.9, 0.34, 0.8, brass, { n: 3 }); for (let i = 0; i < 6; i++) cone([(i - 2.5) * 0.06, 0.98, 0.22], [(i - 2.5) * 0.3, 0.5, 1], 0.12, 0.03, pale);
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.1, 0.62, -0.05], { phase: sd < 0 ? 0 : Math.PI, len: 0.2 }); tube([[sd * 0.1, 0.62, -0.05], [sd * 0.11, 0.48, 0.0]], [0.035, 0.025], brass, { cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0, 0.5]) cone([sd * 0.11, 0.47, 0.0], [a * 0.5, -0.8, 0.6], 0.09, 0.016, dk); }
        bone = 0;
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.2, 0.86, -0.05], { side: sd, fold: -0.1 }); const pp = []; for (let i = 0; i <= 10; i++) { const a = 0.12 + i / 10 * 1.3; pp.push([sd * Math.cos(a) * R, cy + Math.sin(a) * R - 0.12, -0.08]); } tube(pp, pp.map(() => 0.055), brass, { cap0: 'round', cap1: 'round', segs: 8 });
          tube([[sd * 0.18, 0.86, -0.05], pp[0]], [0.06, 0.055], brass, { segs: 8 });
          for (let i = 0; i <= 10; i++) { const q = pp[i], k2 = 0.55 + 0.25 * Math.sin(i / 10 * Math.PI); plate([[q[0], q[1], q[2]], [q[0] * (1 - k2 * 0.36) + sd * 0.05, q[1] - k2 * 0.5, q[2] - 0.05], [q[0] * (1 - k2 * 0.3) - sd * 0.05, q[1] - k2 * 0.44, q[2] - 0.03]], 0.015, i % 2 ? glass : hexMix(glass, ac, 0.5), { emis: true, edge: ac }); if (i % 3 === 0) ball(q[0], q[1], q[2] + 0.05, 0.045, ac, G); } }
        bone = 0; B(6, 'tail', [0, 0.74, -0.4]); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.12; tube([[x * 0.3, 0.74, -0.38], [x + 0.06, 0.6, -0.62], [x - 0.05, 0.5, -0.8], [x + 0.05, 0.34, -1.02], [x, 0.16, -1.2]], [0.035, 0.04, 0.034, 0.026, 0.004], ac, { emis: true, segs: 4, cap0: 'round', cap1: 'none' }); } loop([0, 0.52, -0.74], X, [0, 0.7, 0.7], 0.2, 0.2, 0.018, brass); bone = 0;
        B(1, 'head', [0, 0.96, 0.26]); ball(0, 1.08, 0.4, 0.165, bd, { under: bl }); cone([0, 1.06, 0.53], [0, -0.15, 1], 0.2, 0.06, brass, { segs: 6 }); cone([0, 1.03, 0.71], [0, -1, 0.2], 0.08, 0.025, dk);
        look(0.09, 1.12, 0.525, 0.05, { col: C.eye, glow: true, brow: dk }); loop([0, 1.34, 0.36], X, Z, 0.13, 0.13, 0.022, ac, G); for (let i = 0; i < 5; i++) plate([[0, 1.22, 0.4 - i * 0.05], [(i - 2) * 0.03, 1.4 + Math.sin(i / 4 * Math.PI) * 0.08, 0.3 - i * 0.07], [0, 1.2, 0.3 - i * 0.05]], 0.015, ac, G);
        grow(0, 1.56, 0.3, 0.06); bone = 0;
      }
    }
    if (!natDone) switch (shape) {
      case 'quadruped': {
        // Redrawn in the spirit of the great creature designs: a clear silhouette, one strong elemental signature, eyes with
        // character, and evolutions you can see. Stage 1 is a cub (big head, big eyes, short legs), stage 2 a lean youngster,
        // stage 3 a proud adult (deep chest held high, long legs, a longer muzzle, a fierce brow, its element in full flower).
        const t = Math.max(0, Math.min(2, (stage || 1) - 1)), el = dominant(sp.elem || [], 1)[0] || 'Stone';
        // ---- the body plans. Mounts (steeds, horses) keep the horse-like body below; every other four-legged Kin is one of
        // six invented creatures, picked by its seed, each with a gimmick of its own and an arc across its three stages.
        const QD = new Set(['salamander', 'pyredrake', 'jaguar', 'volcano', 'lavatoad', 'kingcrab', 'seaturtle', 'oak', 'bramblefox', 'hedgehog', 'mountain', 'scorpion', 'gargoyle', 'orerhino', 'windfox', 'skyfox', 'cloudram', 'glider', 'yeti', 'icewolf', 'glacier', 'walrus', 'tesla', 'lynx', 'stagbeetle', 'hercules', 'hare', 'eclipsecat', 'tarhound', 'abyssmaw', 'jackal', 'hart', 'unicorn', 'sunlion', 'ignivar', 'tidekirin', 'worldstag', 'runemammoth', 'stormgriffin', 'aurorasabre', 'raiju', 'chimera', 'pegasus']);
        const ARCH = ['bulwark', 'lanternstag', 'masker', 'mantlewalker', 'anvilmaw', 'glyphtail'];
        const arch = (sp.steed || sp.fast || sp.tame || sp.dino) ? 'steed' : form.plan && ARCH.includes(form.plan) ? form.plan : ARCH[((sp.seed >>> 0) % 997) % ARCH.length];
        {
          const glw = hexMix(C.accent, '#ffffff', 0.3), pawC = hexMix(C.dark, C.belly, 0.2);
          const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, o, false); const lookOld = (ex, ey, ez, er, o = {}) => { // layered eyes: dark base, coloured iris, pupil, two glints; an adult's brow
            for (const sd of [-1, 1]) { ball(sd * ex, ey, ez, er, '#16121e', { n: 3 }); ball(sd * (ex + er * 0.04), ey - er * 0.12, ez + er * 0.5, er * 0.62, o.col || C.eye, { emis: !!o.glow, n: 3 });
              ball(sd * (ex + er * 0.05), ey - er * 0.1, ez + er * 0.78, er * 0.3, '#0a0810', { n: 2 }); ball(sd * (ex - er * 0.22), ey + er * 0.34, ez + er * 0.82, er * 0.3, '#ffffff', { emis: true, n: 2 }); ball(sd * (ex + er * 0.3), ey - er * 0.36, ez + er * 0.84, er * 0.13, '#ffffff', { emis: true, n: 2 });
              if (o.brow) blob(sd * ex - er * 1.1, ey + er * 0.88, ez - er * 0.3, sd * ex + er * 1.1, ey + er * 1.18, ez + er * 0.9, 0.5, o.brow, { n: 2 }); } };
          /* Legs are not one leg in four sizes. Each kind is built its own way, the way a horse's leg is not a lion's:
             cat (sharp hock, neat clawed paw), dog (toed paw, a feather of fur behind the foreleg), stout (short, broad flat feet), hare (long hind feet),
             pillar (a column with toenails), hoof and cloven (slim cannon bone, knee, fetlock tuft), spindle (jointed, pointed), drake (scaled shin, claws),
             griffin (talons in front, cat behind). A design can pass o.kind; otherwise its plan decides. */
          const LEGK = { jaguar: 'cat', lynx: 'cat', eclipsecat: 'cat', aurorasabre: 'cat', sunlion: 'cat', chimera: 'cat', bramblefox: 'dog', skyfox: 'dog', icewolf: 'dog', tarhound: 'dog', jackal: 'dog', raiju: 'dog',
            hedgehog: 'stout', glider: 'stout', hare: 'hare', volcano: 'pillar', mountain: 'pillar', glacier: 'pillar', runemammoth: 'pillar', orerhino: 'pillar', abyssmaw: 'pillar', unicorn: 'hoof', tidekirin: 'hoof', pegasus: 'hoof',
            cloudram: 'cloven', worldstag: 'cloven', tesla: 'spindle', ignivar: 'drake', gargoyle: 'drake', stormgriffin: 'griffin' };
          const legsOf = (leg, L, xw, thick, front, back, o = {}) => { // four legs on bones 2..5; front/back z
            const kind0 = o.kind || LEGK[form.plan] || ({ lanternstag: 'cloven', masker: 'cat', bulwark: 'stout', anvilmaw: 'stout' })[arch] || (o.hoof ? 'hoof' : 'dog');
            thick *= ({ cat: 1.15, dog: 1.3, stout: 1.5, hare: 1.2, pillar: 1.15, hoof: 1.12, cloven: 1.12, spindle: 1, drake: 1.4, griffin: 1.25 })[kind0] || 1.3;
            const ivory = '#f1e8d4', LG = [[-xw, front, 2, 0], [xw, front, 3, Math.PI], [-xw, back, 4, Math.PI], [xw, back, 5, 0]];
            for (const [lx, lz, bi, ph] of LG) { const hind = lz < 0; B(bi, 'leg', [lx, leg + 0.06, lz], { phase: ph, len: leg + 0.05 });
              const kd = kind0 === 'griffin' ? (hind ? 'cat' : 'talon') : kind0; const soft = kd === 'cat' || kd === 'dog' || kd === 'stout' || kd === 'hare' || kd === 'drake' || kd === 'talon';
              if (kd === 'pillar') { tube([[lx, leg + 0.1, lz], [lx, leg * 0.5, lz], [lx, 0.05, lz]], [thick, thick * 1.04, thick * 1.28], C.body, { cap0: 'none', cap1: 'flat' }); tube([[lx, 0.16, lz], [lx, 0.05, lz]], [thick * 1.3, thick * 1.34], hexMix(C.body, C.dark, 0.3), { cap0: 'none', cap1: 'none' });
                for (const a of [-1, 0, 1]) ball(lx + a * thick * 0.72, 0.075, lz + thick * (1.16 - Math.abs(a) * 0.22), thick * 0.3, ivory); continue; }
              if (kd === 'spindle') { const kn = [lx * 1.3, leg * 0.62, lz * 1.15]; tube([[lx, leg + 0.1, lz], kn, [lx * 1.12, 0.0, lz * 1.1]], [thick, thick * 0.75, thick * 0.2], C.body, { cap0: 'none', cap1: 'none' }); ball(kn[0], kn[1], kn[2], thick * 1.25, C.accent, { emis: true }); continue; }
              if (kd === 'hoof' || kd === 'cloven') {
                if (hind && o.haunch !== false) blob(lx - thick * 1.1, leg * 0.52, lz - thick * 1.4, lx + thick * 1.1, leg + 0.2, lz + thick * 1.2, 1, C.body, { under: C.belly });
                if (hind) tube([[lx, leg + 0.1, lz], [lx * 1.02, leg * 0.6, lz + 0.07], [lx, leg * 0.34, lz - 0.08], [lx, 0.12, lz - 0.01]], [thick * 1.15, thick * 0.85, thick * 0.55, thick * 0.5], C.body, { cap0: 'none', cap1: 'none' });
                else { tube([[lx, leg + 0.1, lz], [lx, leg * 0.5, lz + 0.035], [lx, 0.12, lz + 0.02]], [thick * 1.08, thick * 0.62, thick * 0.5], C.body, { cap0: 'none', cap1: 'none' }); ball(lx, leg * 0.5, lz + 0.045, thick * 0.74, C.body); }
                cone([lx, 0.2, lz - thick * 0.35], [0, -0.7, -1], thick * 1.9, thick * 0.6, C.belly); /* the fetlock's tuft */
                if (kd === 'hoof') blob(lx - thick * 0.82, 0, lz - thick * 0.7, lx + thick * 0.82, 0.16, lz + thick * 1.0, 0.45, C.dark, { n: 2 });
                else for (const a of [-1, 1]) blob(lx + a * thick * 0.42 - thick * 0.4, 0, lz - thick * 0.6, lx + a * thick * 0.42 + thick * 0.4, 0.15, lz + thick * 1.1, 0.5, C.dark, { n: 2, tap: [1, 0.7] });
                continue; }
              /* the soft-footed kinds share a thigh, a knee and a shin, and differ in how they are hung and what they stand on */
              if (hind && o.haunch !== false) { const hm = kd === 'cat' || kd === 'drake' ? 1.25 : kd === 'hare' ? 1.5 : 1; blob(lx - thick * 1.0 * hm, leg * 0.5, lz - thick * 1.2 * hm, lx + thick * 1.0 * hm, leg + 0.2, lz + thick * 1.1 * hm, 1, C.body, { under: C.belly }); }
              if (!hind && kd !== 'talon') blob(lx - thick * 0.95, leg * 0.6, lz - thick * 0.95, lx + thick * 0.95, leg + 0.18, lz + thick * 0.95, 1, C.body);
              const sock = kd === 'talon' ? '#e8c23a' : kd === 'drake' ? hexMix(C.body, C.dark, 0.55) : kd === 'cat' ? C.body : t >= 1 ? hexMix(C.body, C.dark, 0.38) : C.body;
              const hock = kd === 'cat' ? 0.12 : kd === 'hare' ? 0.14 : kd === 'stout' ? 0.03 : 0.08, sh = kd === 'stout' ? 0.9 : kd === 'cat' ? 0.56 : 0.66;
              if (hind) { tube([[lx, leg + 0.1, lz], [lx * 1.04, leg * 0.58, lz + hock], [lx, leg * 0.26, lz - hock * 0.9]], [thick, thick * 0.8, thick * sh], C.body, { cap0: 'none', cap1: 'round' }); tube([[lx, leg * 0.3, lz - hock * 0.8], [lx, 0.1, lz]], [thick * sh, thick * (sh + 0.04)], sock, { cap0: 'round', cap1: 'none' }); }
              else { tube([[lx, leg + 0.1, lz], [lx * 1.03, leg * 0.48, lz + 0.02], [lx, leg * 0.3, lz + 0.035]], [thick, thick * 0.76, thick * sh], C.body, { cap0: 'none', cap1: 'round' }); tube([[lx, leg * 0.34, lz + 0.035], [lx, 0.1, lz + 0.03]], [thick * sh, thick * (sh + 0.04)], sock, { cap0: 'round', cap1: 'none' }); }
              if (kd === 'dog' && !hind) cone([lx, leg * 0.5, lz - thick * 0.6], [0, -0.5, -1], thick * 1.5, thick * 0.5, C.body); /* a feather of fur behind the foreleg */
              if (kd === 'cat') { blob(lx - thick * 0.9, 0, lz - thick * 0.6, lx + thick * 0.9, Math.max(0.12, thick), lz + thick * 1.2, 0.9, pawC, { n: 2 }); for (const a of [-1, 0, 1]) cone([lx + a * thick * 0.5, thick * 0.3, lz + thick * 1.1], [a * 0.2, -0.5, 1], thick * 0.6, thick * 0.16, ivory); }
              else if (kd === 'stout') { blob(lx - thick * 1.1, 0, lz - thick * 0.8, lx + thick * 1.1, Math.max(0.1, thick * 0.8), lz + thick * 1.4, 0.7, pawC, { n: 2 }); for (const a of [-1.5, -0.5, 0.5, 1.5]) ball(lx + a * thick * 0.45, thick * 0.3, lz + thick * 1.35, thick * 0.3, pawC); }
              else if (kd === 'hare') { const fl = hind ? 3.6 : 1.3; blob(lx - thick * 0.8, 0, lz - thick * 0.7, lx + thick * 0.8, Math.max(0.1, thick * 0.9), lz + thick * fl, 0.8, pawC, { n: 2 }); }
              else if (kd === 'drake') { blob(lx - thick * 0.9, 0, lz - thick * 0.7, lx + thick * 0.9, Math.max(0.12, thick * 0.9), lz + thick * 1.0, 0.7, sock, { n: 2 }); for (const a of [-1, 0, 1]) cone([lx + a * thick * 0.55, thick * 0.4, lz + thick * 0.8], [a * 0.35, -0.45, 1], thick * 1.5, thick * 0.3, ivory); cone([lx, thick * 0.4, lz - thick * 0.5], [0, -0.3, -1], thick * 0.9, thick * 0.25, ivory); }
              else if (kd === 'talon') { for (const a of [-0.55, 0, 0.55]) { const e = [lx + a * thick * 2.2, 0.04, lz + thick * 2.6 * (1 - Math.abs(a) * 0.25)]; tube([[lx, 0.1, lz], e], [thick * 0.5, thick * 0.34], sock, { cap0: 'round', cap1: 'round' }); cone(e, [a * 0.3, -0.5, 1], thick * 0.9, thick * 0.26, '#2a2420'); } cone([lx, 0.08, lz - thick * 0.6], [0, -0.3, -1], thick * 1.0, thick * 0.26, '#2a2420'); }
              else { blob(lx - thick * 0.95, 0, lz - thick * 0.7, lx + thick * 0.95, Math.max(0.13, thick * 1.1), lz + thick * 1.25, 0.85, pawC, { n: 2 }); for (const a of [-1, 0, 1]) ball(lx + a * thick * 0.55, thick * 0.38, lz + thick * 1.2, thick * 0.4, pawC); } }
            bone = 0; legLen = leg + 0.05; };
          // element anatomy: the element does not just colour a Kin, it changes what grows on it. Anchors come from each body plan:
          // A.head (x,y,z of the head's crown), A.hs (head size), A.neck, A.back (y, z0, z1), A.tail (tip), A.jaw, A.feet [[x,z,bone]].
          const bulk = { Stone: 1.12, Flame: 1, Tide: 0.94, Bloom: 1, Gale: 0.9, Frost: 1, Spark: 0.92, Void: 0.96, Light: 0.95 }[el] || 1;
          const kk = [0.75, 1, 1.3][t];
          const infuse = (A) => {
            const [hx, hy, hz] = A.head, hs = A.hs || 1, [by, bz0, bz1] = A.back, nk = A.neck, tl = A.tail, jw = A.jaw;
            const alongBack = (n, fn) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0.5 : i / (n - 1); fn(bz1 + (bz0 - bz1) * u, u, i); } };
            const onHead = (fn) => { bone = 1; fn(); bone = 0; }, onTail = (fn) => { bone = 6; fn(); bone = 0; };
            if (t <= 1 && arch !== 'mantlewalker' && arch !== 'bulwark') for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.6; cone([Math.sin(a) * 0.08, nk[1] - 0.14, nk[2] + 0.1], [Math.sin(a) * 0.4, -0.7, 0.7], 0.14 + 0.04 * (i === 2), 0.045, C.belly); } // a fluffy chest tuft on the young
            if (el === 'Flame') {
              alongBack(2 + 2 * t, (z, u, i) => cone([0, by - 0.02, z], [0, 1, -0.5], (0.2 + 0.08 * t) * (1 - u * 0.3) * kk, 0.08 * kk, i % 2 ? C.accent : glw, { emis: true })); // a crest of flame down the back
              onTail(() => { for (let i = 0; i < 3; i++) cone(tl, [(i - 1) * 0.4, 1, -0.3], (0.22 + 0.08 * t) * kk, 0.08 * kk, i === 1 ? glw : C.accent, { emis: true }); });
              if (t >= 1) for (const [fx, fz, fb] of A.feet) { bone = fb; ball(fx, 0.1, fz + 0.06, 0.05 * kk, glw, { emis: true, n: 1 }); bone = 0; } // embers at the feet
              if (t === 2) onHead(() => { for (const sd of [-1, 1]) cone([hx + sd * 0.1 * hs, hy, hz - 0.04], [sd * 0.3, 1, -0.6], 0.3 * hs, 0.06 * hs, glw, { emis: true }); }); // horns of fire
            } else if (el === 'Tide') {
              plate([[0, by - 0.04, bz1], [0, by + (0.16 + 0.12 * t) * kk, (bz0 + bz1) / 2 + 0.06], [0, by + 0.02, bz0], [0, by - 0.06, (bz0 + bz1) / 2]], 0.03, C.accent, { edge: glw }); // a dorsal fin
              onTail(() => { for (const sd of [-1, 1]) plate([[tl[0], tl[1], tl[2]], [tl[0] + sd * 0.3 * kk, tl[1] + 0.14 * kk, tl[2] - 0.24 * kk], [tl[0] + sd * 0.08, tl[1], tl[2] - 0.2 * kk]], 0.03, C.accent, { edge: glw }); }); // a forked fin tail
              if (t >= 1) for (const sd of [-1, 1]) plate([[sd * 0.1, nk[1] + 0.12, nk[2]], [sd * (0.3 + 0.1 * t), nk[1] + 0.06, nk[2] - 0.08], [sd * (0.26 + 0.08 * t), nk[1] - 0.12, nk[2] - 0.02], [sd * 0.1, nk[1] - 0.06, nk[2] + 0.04]], 0.025, C.accent, { edge: glw }); // neck frills
              if (t === 2) for (const [fx, fz, fb] of A.feet) { bone = fb; plate([[fx - 0.12, 0.02, fz - 0.06], [fx + 0.12, 0.02, fz - 0.06], [fx, 0.02, fz + 0.24]], 0.02, C.accent); bone = 0; } // webbed feet
            } else if (el === 'Bloom') {
              onHead(() => plate([[hx, hy - 0.02, hz], [hx - 0.12 * kk, hy + 0.22 * kk, hz - 0.06], [hx, hy + 0.34 * kk, hz - 0.1], [hx + 0.1 * kk, hy + 0.2 * kk, hz - 0.04]], 0.03, C.accent)); // a leaf
              if (t >= 1) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; plate([[Math.cos(a) * 0.12, nk[1] + Math.sin(a) * 0.12, nk[2]], [Math.cos(a) * (0.32 + 0.08 * t), nk[1] + Math.sin(a) * (0.3 + 0.08 * t), nk[2] - 0.12], [Math.cos(a + 0.4) * 0.2, nk[1] + Math.sin(a + 0.4) * 0.2, nk[2] - 0.04]], 0.025, i % 2 ? C.accent : hexMix(C.accent, '#2e6b2a', 0.4)); } // a collar of leaves
              if (t === 2) alongBack(4, (z, u, i) => { tube([[0, by - 0.04, z], [0.06 * (i % 2 ? 1 : -1), by + 0.08, z - 0.06]], [0.03, 0.02], '#2e6b2a', { cap0: 'none', cap1: 'round' }); for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; ball(0.06 * (i % 2 ? 1 : -1) + Math.cos(a) * 0.06, by + 0.12 + Math.sin(a) * 0.06, z - 0.06, 0.045, '#f4a3d2', { n: 2 }); } ball(0.06 * (i % 2 ? 1 : -1), by + 0.12, z - 0.04, 0.035, '#ffe08a', { n: 2 }); }); // flowers along the back
              onTail(() => cone(tl, [0, 0.6, -1], 0.24 * kk, 0.09 * kk, C.accent));
            } else if (el === 'Stone') {
              alongBack(1 + t, (z) => blob(-0.24 * kk, by - 0.08, z - 0.13, 0.24 * kk, by + 0.1 + 0.04 * t, z + 0.13, 0.35, hexMix(C.body, C.dark, 0.45), { n: 2 })); // rock plates
              if (t >= 1) for (const sd of [-1, 1]) blob(sd * 0.26 - 0.13, by - 0.2, bz1 - 0.12, sd * 0.26 + 0.13, by - 0.02, bz1 + 0.14, 0.4, hexMix(C.body, C.dark, 0.45), { n: 2 }); // boulder shoulders
              if (t === 2 && jw) onHead(() => cone([jw[0], jw[1] + 0.12, jw[2]], [0, 1, 0.4], 0.24 * hs, 0.07 * hs, '#f4ecdc')); // a nose horn
              onTail(() => ball(tl[0], tl[1], tl[2], (0.08 + 0.03 * t) * kk, hexMix(C.body, C.dark, 0.45), { n: 2 }));
            } else if (el === 'Gale') {
              onHead(() => { for (let i = 0; i < 3; i++) cone([hx, hy - 0.02, hz - 0.02 * i], [(i - 1) * 0.5, 1, -0.6], (0.2 + 0.06 * t) * hs * (1 - Math.abs(i - 1) * 0.25), 0.05 * hs, i === 1 ? C.belly : C.body); }); // a feather tuft
              if (t >= 1) for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6; cone([Math.sin(a) * 0.14, nk[1] + Math.cos(a) * 0.08, nk[2]], [Math.sin(a), Math.cos(a) * 0.5, -0.6], (0.18 + 0.06 * t), 0.05, i % 2 ? C.belly : C.body); } // a feather ruff
              if (t === 2) wings(0.24, by - 0.06, (bz0 + bz1) / 2 + 0.1, 0.8);
              onTail(() => { for (let i = 0; i < 5; i++) cone(tl, [(i - 2) * 0.3, 0.3, -1], (0.32 + 0.1 * t) * (1 - Math.abs(i - 2) * 0.15), 0.06, i % 2 ? C.belly : C.body); }); // a plume
            } else if (el === 'Frost') {
              alongBack(2 + 2 * t, (z, u) => cone([0, by - 0.04, z], [0, 1, -0.25], (0.16 + 0.07 * t) * (1 - u * 0.3) * kk, 0.06 * kk, glw, { emis: true })); // ice crystals
              if (t >= 1 && jw) onHead(() => { for (let i = 0; i < 3; i++) cone([jw[0] + (i - 1) * 0.05, jw[1] - 0.04, jw[2] - 0.04], [0, -1, 0.15], (0.12 + 0.05 * t) * (i === 1 ? 1.2 : 1), 0.03, glw, { emis: true }); }); // an icicle beard
              if (t === 2) onHead(() => { for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2; cone([hx + Math.sin(a) * 0.12 * hs, hy - 0.02, hz - 0.04], [Math.sin(a) * 0.5, 1, -0.2], (0.18 + 0.1 * (i === 2)) * hs, 0.04 * hs, glw, { emis: true }); } }); // a crown of ice
              onTail(() => cone(tl, [0, 0.4, -1], (0.24 + 0.08 * t) * kk, 0.07 * kk, glw, { emis: true }));
            } else if (el === 'Spark') {
              alongBack(1 + t, (z) => plate([[0, by - 0.02, z + 0.1], [0.02, by + 0.2 * kk, z], [0, by + 0.12 * kk, z - 0.02], [0.02, by + 0.32 * kk, z - 0.12]], 0.03, C.accent, { emis: true })); // bolts on the back
              /* (no round red cheeks: on a yellow coat they made it somebody else's creature) */
              onTail(() => tube([tl, [tl[0], tl[1] + 0.16 * kk, tl[2] - 0.12 * kk], [tl[0], tl[1] + 0.1 * kk, tl[2] - 0.2 * kk], [tl[0], tl[1] + 0.34 * kk, tl[2] - 0.34 * kk]], [0.05, 0.05, 0.05, 0.015], C.accent, { cap0: 'none', cap1: 'round', segs: 5, emis: t === 2 }));
            } else if (el === 'Void') {
              onHead(() => { if (t === 2) for (const sd of [-1, 1]) curl([hx + sd * 0.1 * hs, hy - 0.02, hz - 0.02], [sd * 0.4, 1, -0.4], 0.32 * hs, 0.05 * hs, C.accent, [sd * 0.3, -0.2, -0.6]); else ball(hx, hy + 0.04, hz - 0.04, 0.05 * hs, C.accent, { emis: true, n: 2 }); });
              if (t >= 1) for (let i = 0; i < 3 + t; i++) plate([[0, nk[1] + 0.06 + i * 0.05, nk[2] - i * 0.06], [-0.07, nk[1] + 0.3 + i * 0.05, nk[2] - 0.16 - i * 0.06], [0.07, nk[1] + 0.26 + i * 0.05, nk[2] - 0.12 - i * 0.06]], 0.03, C.dark, { edge: C.accent }); // a smoke mane
              onTail(() => tube([tl, [tl[0], tl[1] + 0.12 * kk, tl[2] - 0.2 * kk], [tl[0], tl[1] + 0.3 * kk, tl[2] - 0.3 * kk]], [0.05, 0.035, 0.0005], C.accent, { cap0: 'none', cap1: 'none', emis: true }));
            } else if (el === 'Light') {
              if (t >= 1) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.8; cone([Math.sin(a) * 0.14, nk[1] + Math.cos(a) * 0.1, nk[2] + 0.04], [Math.sin(a), Math.cos(a) * 0.6, -0.3], 0.16 + 0.06 * t, 0.045, '#fff6d0'); } // a radiant ruff
              if (t === 2) onHead(() => ring(hx, hy + 0.2 * hs, hz - 0.02, 0.18 * hs, 0.06 * hs, 0.03, '#fff3b0', { emis: true })); // a halo
              onTail(() => ball(tl[0], tl[1], tl[2], (0.08 + 0.02 * t) * kk, '#fff3b0', { emis: true, n: 2 }));
            }
          };
          if (QD.has(form.plan)) {
            // Evolved forms with a body of their own: each is drawn from scratch, with its own head, its own legs and its own
            // gimmick, so no two share a face or a frame. The element shows in what each creature is, not in trim added on top.
            const P = form.plan, dk = C.dark, bl = C.belly, bd = C.body, ac = C.accent;
            const H = (y, z) => B(1, 'head', [0, y, z]);
            const nose = (x, y, z, r, c) => ball(x, y, z, r, c || dk, { n: 2 });
            const torso = (w, y0, y1, z0, z1, c, u) => blob(-w, y0, z0, w, y1, z1, 1, c || bd, { under: u || bl });
            const earTri = (sd, x, y, z, w, h, c, lean, inner) => plate([[sd * (x - w * 0.5), y, z], [sd * (x + w * 0.5), y, z - 0.02], [sd * (x + lean), y + h, z - 0.06]], 0.025, c, { edge: inner });
            const tail = (pts, rr, c, o = {}) => { B(6, 'tail', pts[0]); tube(pts, rr, c || bd, Object.assign({ cap0: 'none', cap1: 'round' }, o)); if (o.tip) { bone = 6; o.tip(pts[pts.length - 1]); } bone = 0; return pts[pts.length - 1]; };
            const neck = (a, b, r0, r1, c) => tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.02, (a[2] + b[2]) / 2], b], [r0, (r0 + r1) / 2, r1], c || bd, { cap0: 'none', cap1: 'round' });
            const sprawl = (y, xw, zf, zb, th, reach, c) => { // reptile and crab legs: out to the side, then down to a splayed foot
              for (const [sd, lz, bi, ph] of [[-1, zf, 2, 0], [1, zf, 3, Math.PI], [-1, zb, 4, Math.PI], [1, zb, 5, 0]]) { B(bi, 'leg', [sd * xw, y, lz], { phase: ph, len: y });
                tube([[sd * xw, y, lz], [sd * (xw + reach), y * 0.92, lz + 0.02], [sd * (xw + reach * 1.15), 0.07, lz + 0.05]], [th, th * 0.85, th * 0.7], c || bd, { cap0: 'round', cap1: 'none' });
                for (let i = 0; i < 3; i++) cone([sd * (xw + reach * 1.15), 0.04, lz + 0.05], [(i - 1) * 0.6 + sd * 0.2, 0, 1], th * 2.2, th * 0.4, dk); }
              bone = 0; legLen = y; };
            // ---- heads: each family has its own skull, so faces stop repeating ----
            const catHead = (y, z, hs, o = {}) => { H(y - 0.05 * hs, z - 0.12 * hs); // round skull, a short flat muzzle, whisker pads
              blob(-0.21 * hs, y - 0.17 * hs, z - 0.16 * hs, 0.21 * hs, y + 0.16 * hs, z + 0.15 * hs, 1, o.c || bd, { under: bl });
              for (const sd of [-1, 1]) ball(sd * 0.055 * hs, y - 0.08 * hs, z + 0.14 * hs, 0.065 * hs, o.pad || bl, { n: 2 });
              ball(0, y - 0.12 * hs, z + 0.12 * hs, 0.04 * hs, o.pad || bl, { n: 2 });
              plate([[-0.035 * hs, y - 0.02 * hs, z + 0.2 * hs], [0.035 * hs, y - 0.02 * hs, z + 0.2 * hs], [0, y - 0.065 * hs, z + 0.21 * hs]], 0.015, o.nose || '#e48aa0');
              for (const sd of [-1, 1]) earTri(sd, 0.13 * hs, y + 0.1 * hs, z - 0.02 * hs, (o.earW || 0.13) * hs, (o.ear || 0.18) * hs, o.c || bd, 0.04 * hs, o.earIn || bl);
              look(0.085 * hs, y + 0.03 * hs, z + 0.11 * hs, (o.eyeR || 0.055) * hs, { brow: o.brow, col: o.eye, glow: o.glow });
              if (o.tufts) for (const sd of [-1, 1]) cone([sd * 0.17 * hs, y + (0.1 + (o.ear || 0.18)) * hs, z - 0.08 * hs], [sd * 0.2, 1, -0.2], 0.14 * hs, 0.022 * hs, dk);
              if (o.ruff) for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.2; for (const sd of [-1, 1]) cone([sd * 0.17 * hs, y - 0.05 * hs + Math.sin(a) * 0.07 * hs, z - 0.02 * hs], [sd, -0.3 + Math.sin(a) * 0.6, -0.4], 0.16 * hs, 0.04 * hs, bl); }
              if (o.extra) o.extra(); bone = 0; };
            const canHead = (y, z, hs, o = {}) => { const ml = (o.muz || 0.18) * hs * 0.75, ew = o.w || 1; H(y - 0.05 * hs, z - 0.12 * hs); // a wedge skull and a long muzzle
              blob(-0.17 * hs * ew, y - 0.14 * hs, z - 0.15 * hs, 0.17 * hs * ew, y + 0.15 * hs, z + 0.12 * hs, 1, o.c || bd, { under: bl });
              blob(-0.08 * hs, y - 0.13 * hs, z + 0.02 * hs, 0.08 * hs, y + 0.02 * hs, z + 0.08 * hs + ml, 0.85, o.muzC || hexMix(o.c || bd, bl, 0.45), { tap: [0.6, 0.7] });
              nose(0, y - 0.01 * hs, z + 0.08 * hs + ml, 0.036 * hs);
              plate([[-0.05 * hs, y - 0.11 * hs, z + 0.06 * hs + ml * 0.8], [0.05 * hs, y - 0.11 * hs, z + 0.06 * hs + ml * 0.8], [0, y - 0.12 * hs, z + 0.04 * hs]], 0.01, dk);
              for (const sd of [-1, 1]) earTri(sd, 0.1 * hs * ew, y + 0.1 * hs, z - 0.04 * hs, (o.earW || 0.11) * hs, (o.ear || 0.22) * hs, o.c || bd, 0.03 * hs, o.earIn || bl);
              look(0.08 * hs * ew, y + 0.045 * hs, z + 0.08 * hs, (o.eyeR || 0.045) * hs, { brow: o.brow === undefined ? dk : o.brow, col: o.eye, glow: o.glow });
              if (o.extra) o.extra(); bone = 0; };
            const lizHead = (y, z, hs, o = {}) => { H(y, z - 0.15 * hs); // flat and wide, eyes up on bumps, a long grin
              blob(-0.17 * hs, y - 0.08 * hs, z - 0.18 * hs, 0.17 * hs, y + 0.1 * hs, z + 0.26 * hs, 1, bd, { under: bl, tap: [0.7, 0.8] });
              plate([[-0.15 * hs, y - 0.035 * hs, z + 0.02 * hs], [0.15 * hs, y - 0.035 * hs, z + 0.02 * hs], [0, y - 0.03 * hs, z + 0.27 * hs]], 0.012, dk);
              for (const sd of [-1, 1]) { ball(sd * 0.1 * hs, y + 0.09 * hs, z + 0.02 * hs, 0.07 * hs, bd, { n: 2 }); ball(sd * 0.04 * hs, y + 0.06 * hs, z + 0.25 * hs, 0.015 * hs, dk, { n: 1 }); }
              look(0.11 * hs, y + 0.11 * hs, z + 0.05 * hs, 0.05 * hs, { brow: o.brow, glow: o.glow, col: o.eye });
              if (o.horns) for (const sd of [-1, 1]) curl([sd * 0.12 * hs, y + 0.06 * hs, z - 0.12 * hs], [sd * 0.3, 0.5, -1], 0.4 * hs, 0.05 * hs, o.hornC || '#f2e6cc', [0, 0.5, 0]);
              if (o.frill) for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.6; cone([Math.sin(a) * 0.12 * hs, y + Math.cos(a) * 0.06 * hs, z - 0.14 * hs], [Math.sin(a), Math.cos(a) * 0.8, -0.5], o.frill * hs, 0.05 * hs, i % 2 ? ac : glw, { emis: true }); }
              if (o.extra) o.extra(); bone = 0; };
            const bullHead = (y, z, hs, o = {}) => { H(y, z - 0.14 * hs); // broad and heavy, small eyes set wide, ears out sideways
              blob(-0.19 * hs, y - 0.16 * hs, z - 0.18 * hs, 0.19 * hs, y + 0.14 * hs, z + 0.14 * hs, 1, o.c || bd, { under: bl });
              blob(-0.14 * hs, y - 0.2 * hs, z + 0.02 * hs, 0.14 * hs, y + 0.02 * hs, z + (o.muz || 0.3) * hs, 0.85, o.muzC || hexMix(bd, bl, 0.4), { tap: [0.85, 0.85] });
              for (const sd of [-1, 1]) nose(sd * 0.05 * hs, y - 0.08 * hs, z + (o.muz || 0.3) * hs, 0.025 * hs);
              look(0.15 * hs, y + 0.04 * hs, z + 0.06 * hs, 0.04 * hs, { brow: dk, col: o.eye, glow: o.glow });
              if (!o.noEars) for (const sd of [-1, 1]) plate([[sd * 0.16 * hs, y + 0.1 * hs, z - 0.06 * hs], [sd * 0.3 * hs, y + 0.14 * hs, z - 0.1 * hs], [sd * 0.2 * hs, y + 0.04 * hs, z - 0.04 * hs]], 0.02, o.c || bd, { edge: bl });
              if (o.extra) o.extra(); bone = 0; };
            const deerHead = (y, z, hs, o = {}) => { H(y - 0.04 * hs, z - 0.1 * hs); // narrow, a long tapering face, leaf ears held out
              blob(-0.13 * hs, y - 0.1 * hs, z - 0.12 * hs, 0.13 * hs, y + 0.13 * hs, z + 0.1 * hs, 1, o.c || bd, { under: bl });
              blob(-0.08 * hs, y - 0.13 * hs, z, 0.08 * hs, y + 0.03 * hs, z + (o.muz || 0.3) * hs, 0.9, hexMix(o.c || bd, bl, 0.35), { tap: [0.8, 0.75] });
              nose(0, y - 0.04 * hs, z + (o.muz || 0.3) * hs, 0.03 * hs);
              for (const sd of [-1, 1]) plate([[sd * 0.1 * hs, y + 0.08 * hs, z - 0.04 * hs], [sd * 0.3 * hs, y + 0.17 * hs, z - 0.09 * hs], [sd * 0.24 * hs, y + 0.04 * hs, z - 0.04 * hs]], 0.025, o.c || bd, { edge: bl });
              look(0.1 * hs, y + 0.04 * hs, z + 0.06 * hs, 0.045 * hs, { col: o.eye, glow: o.glow, brow: o.brow });
              if (o.extra) o.extra(); bone = 0; };
            const apeHead = (y, z, hs, o = {}) => { H(y - 0.1 * hs, z - 0.1 * hs); // a furred dome round a flat bare face, a heavy brow
              blob(-0.22 * hs, y - 0.2 * hs, z - 0.18 * hs, 0.22 * hs, y + 0.2 * hs, z + 0.14 * hs, 1, o.fur);
              blob(-0.15 * hs, y - 0.17 * hs, z + 0.02 * hs, 0.15 * hs, y + 0.1 * hs, z + 0.2 * hs, 1, o.face);
              blob(-0.17 * hs, y + 0.06 * hs, z + 0.1 * hs, 0.17 * hs, y + 0.13 * hs, z + 0.21 * hs, 0.6, o.fur, { n: 2 });
              look(0.07 * hs, y + 0.02 * hs, z + 0.17 * hs, 0.04 * hs, { col: o.eye, glow: o.glow });
              tube([[-0.08 * hs, y - 0.1 * hs, z + 0.19 * hs], [0, y - 0.12 * hs, z + 0.21 * hs], [0.08 * hs, y - 0.1 * hs, z + 0.19 * hs]], [0.012, 0.012, 0.012], dk, { cap0: 'round', cap1: 'round' });
              for (const sd of [-1, 1]) cone([sd * 0.06 * hs, y - 0.12 * hs, z + 0.2 * hs], [0, 1, 0.2], 0.07 * hs, 0.02 * hs, '#f4f0e6');
              if (o.extra) o.extra(); bone = 0; };
            const hairs = (cx, cy, cz, rx, ry, rz, n, len, r, c, below) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, u = ((i * 0.618) % 1) * (below ? 2 : 1.2) - (below ? 1 : 0.2); const k = Math.sqrt(Math.max(0, 1 - u * u)); const d = [Math.cos(a) * k, u, Math.sin(a) * k]; cone([cx + d[0] * rx, cy + d[1] * ry, cz + d[2] * rz], [d[0], d[1] - 0.5, d[2] - 0.3], len, r, Array.isArray(c) ? c[i % c.length] : c); } };
            const beetle = (k, sh) => { // six jointed legs, a split shell over the back, a small dark head
              for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (0.22 - i * 0.24) * k; const bi = i === 0 ? (sd < 0 ? 2 : 3) : i === 2 ? (sd < 0 ? 4 : 5) : 0;
                if (bi) B(bi, 'leg', [sd * 0.24 * k, 0.3 * k, z], { phase: (i === 0) === (sd < 0) ? 0 : Math.PI, len: 0.3 * k });
                tube([[sd * 0.24 * k, 0.3 * k, z], [sd * 0.5 * k, 0.42 * k, z + 0.04], [sd * 0.62 * k, 0.04, z + 0.12 * (1 - i)]], [0.045 * k, 0.035 * k, 0.02 * k], dk, { cap0: 'round', cap1: 'round' }); bone = 0; }
              const sh2 = hexMix(sh, dk, 0.4);
              for (const sd of [-1, 1]) blob(sd > 0 ? 0.005 : -0.36 * k, 0.26 * k, -0.6 * k, sd > 0 ? 0.36 * k : -0.005, 0.7 * k, 0.12 * k, 1, sh, { under: sh2 });
              tube([[0, 0.69 * k, 0.08 * k], [0, 0.7 * k, -0.24 * k], [0, 0.56 * k, -0.56 * k]], [0.018, 0.018, 0.018], glw, { emis: true, cap0: 'round', cap1: 'round' }); // the seam glows
              blob(-0.27 * k, 0.3 * k, 0.04 * k, 0.27 * k, 0.64 * k, 0.36 * k, 0.9, sh2);
              H(0.42 * k, 0.36 * k); blob(-0.16 * k, 0.3 * k, 0.3 * k, 0.16 * k, 0.52 * k, 0.52 * k, 1, dk);
              look(0.11 * k, 0.45 * k, 0.45 * k, 0.04 * k, { glow: true, col: glw });
              for (const sd of [-1, 1]) tube([[sd * 0.06 * k, 0.5 * k, 0.48 * k], [sd * 0.16 * k, 0.66 * k, 0.6 * k], [sd * 0.24 * k, 0.7 * k, 0.72 * k]], [0.014, 0.012, 0.01], glw, { emis: true, cap0: 'round', cap1: 'round' });
              bone = 0; legLen = 0.3 * k; };
            const spots = (pts, r, c, o) => { for (const [x, y, z] of pts) for (const sd of [-1, 1]) ball(sd * x, y, z, r, c, Object.assign({ n: 2 }, o || {})); };

            if (P === 'salamander') { // FLAME 2: the spark has grown a body: a low, wet-skinned salamander, its back still burning
              torso(0.22, 0.14, 0.46, -0.5, 0.42);
              tube([[0, 0.17, -0.4], [0, 0.15, 0], [0, 0.17, 0.34]], [0.07, 0.08, 0.06], glw, { emis: true, cap0: 'round', cap1: 'round' });
              for (let i = 0; i < 5; i++) cone([0, 0.43, 0.3 - i * 0.18], [0, 1, -0.4], 0.22 - i * 0.025, 0.07, i % 2 ? ac : glw, { emis: true });
              spots([[0.2, 0.33, 0.22], [0.21, 0.3, -0.05], [0.19, 0.31, -0.3]], 0.04, glw, { emis: true, n: 1 });
              lizHead(0.34, 0.6, 1.05, {});
              sprawl(0.24, 0.17, 0.26, -0.3, 0.065, 0.15);
              tail([[0, 0.3, -0.46], [0.12, 0.24, -0.78], [-0.04, 0.18, -1.08], [0.06, 0.2, -1.3]], [0.14, 0.1, 0.06, 0.02], bd, { tip: (p) => { for (let i = 0; i < 3; i++) cone(p, [(i - 1) * 0.5, 1, -0.3], 0.22, 0.06, i === 1 ? glw : ac, { emis: true }); } });
            } else if (P === 'pyredrake') { // FLAME 3: a crawling dragon, horned and frilled with fire, short wings, a molten throat
              torso(0.3, 0.38, 0.88, -0.58, 0.46);
              for (let i = 0; i < 4; i++) blob(-0.2, 0.36, 0.3 - i * 0.22 - 0.08, 0.2, 0.46, 0.3 - i * 0.22 + 0.08, 0.6, bl, { n: 2 });
              tube([[0, 0.5, 0.34], [0, 0.66, 0.6], [0, 0.82, 0.74]], [0.12, 0.1, 0.08], glw, { emis: true, cap0: 'round', cap1: 'round' }); // the furnace in its throat
              neck([0, 0.74, 0.36], [0, 1.02, 0.72], 0.22, 0.14);
              lizHead(1.06, 0.88, 1.25, { horns: true, frill: 0.22, brow: dk, glow: true, eye: glw, extra: () => { for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) cone([sd * 0.16, 0.96 - i * 0.02, 0.88 - i * 0.08], [sd, -0.3, -0.3], 0.12, 0.03, ac); } });
              for (let i = 0; i < 6; i++) cone([0, 0.86 - i * 0.02, 0.3 - i * 0.17], [0, 1, -0.5], 0.3 - i * 0.03, 0.08, i % 2 ? ac : glw, { emis: true });
              wings(0.22, 0.84, 0.1, 0.75, { col: ac });
              sprawl(0.46, 0.24, 0.3, -0.36, 0.1, 0.1);
              tail([[0, 0.62, -0.56], [0.16, 0.48, -0.96], [-0.06, 0.3, -1.3], [0.08, 0.24, -1.6]], [0.22, 0.15, 0.09, 0.03], bd, { tip: (p) => { for (let i = 0; i < 4; i++) cone(p, [(i - 1.5) * 0.4, 1, -0.4], 0.3, 0.07, i % 2 ? glw : ac, { emis: true }); } });
            } else if (P === 'jaguar') { // FLAME 2: the kitten grown long and low, black with spots that glow like coals
              legsOf(0.5, 1, 0.13, 0.065, 0.36, -0.38, {});
              torso(0.19, 0.46, 0.8, -0.56, 0.48);
              for (const [x, y, z] of [[0.17, 0.66, 0.3], [0.19, 0.6, 0.08], [0.18, 0.7, -0.12], [0.17, 0.58, -0.32], [0.12, 0.76, 0.16], [0.13, 0.74, -0.38]]) for (const sd of [-1, 1]) { ball(sd * x, y, z, 0.055, dk, { n: 2 }); ball(sd * (x + 0.015), y, z, 0.032, glw, { emis: true, n: 1 }); }
              neck([0, 0.72, 0.4], [0, 0.86, 0.58], 0.14, 0.12);
              catHead(0.92, 0.68, 1.05, { brow: dk, eye: glw, glow: true, ear: 0.14 });
              tail([[0, 0.72, -0.54], [0, 0.6, -0.86], [0.08, 0.66, -1.14], [0.02, 0.86, -1.3]], [0.06, 0.05, 0.04, 0.025], bd, { tip: (p) => cone(p, [0, 1, -0.2], 0.2, 0.06, glw, { emis: true }) });
            } else if (P === 'volcano') { // FLAME 3: the smog has settled into a little walking volcano: lava runs down its sides
              const R = hexMix(bd, '#3e3432', 0.7), Rd = '#2a2220';
              legsOf(0.24, 1, 0.3, 0.12, 0.3, -0.3, { haunch: false });
              blob(-0.56, 0.18, -0.5, 0.56, 0.76, 0.5, 0.9, R, { under: Rd });
              tube([[0, 0.6, 0], [0, 1.0, 0], [0, 1.34, 0]], [0.46, 0.32, 0.24], R, { cap0: 'none', cap1: 'none' });
              blob(-0.26, 1.28, -0.26, 0.26, 1.4, 0.26, 1, Rd); blob(-0.19, 1.33, -0.19, 0.19, 1.43, 0.19, 1, glw, { emis: true });
              for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.5; tube([[Math.cos(a) * 0.22, 1.34, Math.sin(a) * 0.22], [Math.cos(a + 0.2) * 0.36, 1.04, Math.sin(a + 0.2) * 0.36], [Math.cos(a + 0.1) * 0.5, 0.7, Math.sin(a + 0.1) * 0.5], [Math.cos(a + 0.25) * 0.58, 0.46, Math.sin(a + 0.25) * 0.58]], [0.05, 0.045, 0.04, 0.03], k % 2 ? ac : glw, { emis: true, cap0: 'round', cap1: 'round' }); }
              ball(0.04, 1.6, 0, 0.15, '#8a8484', { n: 2 }); ball(-0.08, 1.84, -0.06, 0.13, '#9a9494', { n: 2 }); ball(0.08, 2.04, -0.12, 0.1, '#aaa4a4', { n: 2 });
              H(0.56, 0.3); look(0.2, 0.58, 0.44, 0.07, { glow: true, col: glw, brow: Rd });
              tube([[-0.16, 0.38, 0.47], [0, 0.34, 0.5], [0.16, 0.38, 0.47]], [0.03, 0.035, 0.03], glw, { emis: true, cap0: 'round', cap1: 'round' }); bone = 0;
            } else if (P === 'lavatoad') { // FLAME single: a fat toad whose warty back is a crust over lava
              const R = hexMix(bd, dk, 0.3);
              blob(-0.42, 0.12, -0.42, 0.42, 0.62, 0.38, 1, R, { under: bl });
              for (const pth of [[[-0.2, 0.6, 0.1], [-0.06, 0.63, -0.04], [-0.14, 0.6, -0.24]], [[0.18, 0.61, 0.04], [0.06, 0.62, -0.14], [0.2, 0.58, -0.3]], [[-0.3, 0.52, -0.1], [-0.36, 0.42, -0.26]], [[0.32, 0.5, 0.0], [0.38, 0.4, -0.18]]]) tube(pth, pth.map(() => 0.028), glw, { emis: true, cap0: 'round', cap1: 'round' });
              for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 0.2 + (i % 3) * 0.08; ball(Math.cos(a) * rr, 0.6 - rr * 0.3, Math.sin(a) * rr - 0.08, 0.04, R, { n: 2 }); }
              B(1, 'head', [0, 0.5, 0.2]);
              for (const sd of [-1, 1]) ball(sd * 0.2, 0.6, 0.2, 0.1, R, { n: 2 });
              look(0.2, 0.67, 0.25, 0.065, { brow: dk, col: glw, glow: true });
              tube([[-0.32, 0.34, 0.26], [0, 0.29, 0.39], [0.32, 0.34, 0.26]], [0.02, 0.02, 0.02], dk, { cap0: 'round', cap1: 'round' });
              ball(0, 0.22, 0.3, 0.13, glw, { emis: true, n: 2 }); bone = 0; // the glowing throat sac
              for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'leg', [sd * 0.26, 0.3, 0.24], { phase: sd < 0 ? 0 : Math.PI, len: 0.3 }); tube([[sd * 0.26, 0.3, 0.24], [sd * 0.34, 0.14, 0.32], [sd * 0.36, 0.04, 0.36]], [0.07, 0.06, 0.05], R, { cap0: 'round', cap1: 'none' }); for (let i = 0; i < 3; i++) ball(sd * 0.36 + (i - 1) * 0.06, 0.03, 0.44, 0.035, R, { n: 1 });
                B(sd < 0 ? 4 : 5, 'leg', [sd * 0.34, 0.3, -0.18], { phase: sd < 0 ? Math.PI : 0, len: 0.3 }); blob(sd * 0.36 - 0.14, 0.06, -0.38, sd * 0.36 + 0.14, 0.4, 0.0, 1, R); plate([[sd * 0.4, 0.02, -0.04], [sd * 0.56, 0.02, 0.2], [sd * 0.34, 0.02, 0.18]], 0.025, R); }
              bone = 0; legLen = 0.3;
            } else if (P === 'kingcrab') { // TIDE 2: the hermit leaves its borrowed shell: a spiked king crab with one huge claw
              const sh = hexMix(bd, ac, 0.25), sh2 = hexMix(sh, dk, 0.35);
              blob(-0.52, 0.3, -0.4, 0.52, 0.78, 0.4, 0.9, sh, { under: sh2 });
              for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; cone([Math.sin(a) * 0.34, 0.62, Math.cos(a) * 0.16 - 0.04], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.3], 0.14, 0.04, sh2); }
              for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 0.18 - i * 0.16; const bi = i === 0 ? (sd < 0 ? 2 : 3) : i === 3 ? (sd < 0 ? 4 : 5) : 0; if (bi) B(bi, 'leg', [sd * 0.42, 0.42, z], { phase: (i === 0) === (sd < 0) ? 0 : Math.PI, len: 0.42 });
                tube([[sd * 0.42, 0.42, z], [sd * 0.62, 0.62, z * 1.4 + 0.02], [sd * 0.7, 0.04, z * 2 + 0.04]], [0.08, 0.065, 0.03], sh, { cap0: 'round', cap1: 'round' }); bone = 0; }
              H(0.5, 0.3);
              for (const sd of [-1, 1]) { const k = sd > 0 ? 1.45 : 1; tube([[sd * 0.32, 0.44, 0.3], [sd * 0.5, 0.52, 0.52], [sd * 0.42 * k, 0.46, 0.68]], [0.07, 0.065 * k, 0.06 * k], sh, { cap0: 'round', cap1: 'round' });
                blob(sd * 0.42 * k - 0.11 * k, 0.36, 0.64, sd * 0.42 * k + 0.11 * k, 0.56 * k, 0.86 + 0.08 * k, 0.9, sh, { under: sh2 });
                cone([sd * 0.42 * k, 0.52 * k, 0.86 + 0.06 * k], [-sd * 0.2, 0.3, 1], 0.24 * k, 0.06 * k, sh); cone([sd * 0.42 * k, 0.4, 0.86 + 0.06 * k], [-sd * 0.2, -0.2, 1], 0.2 * k, 0.05 * k, sh2); }
              for (const sd of [-1, 1]) { tube([[sd * 0.1, 0.6, 0.32], [sd * 0.13, 0.84, 0.36]], [0.025, 0.02], sh, { cap0: 'none', cap1: 'none' }); ball(sd * 0.13, 0.88, 0.36, 0.06, '#16121e', { n: 2 }); ball(sd * 0.12, 0.9, 0.41, 0.022, '#ffffff', { emis: true, n: 1 }); }
              bone = 0; legLen = 0.42;
            } else if (P === 'seaturtle') { // TIDE single: an old sea turtle, plated shell, long flippers, a hooked beak
              const shell = hexMix(bd, dk, 0.35), pl = '#e8d9a8';
              blob(-0.46, 0.3, -0.5, 0.46, 0.84, 0.5, 1, shell, { under: pl }); blob(-0.42, 0.22, -0.46, 0.42, 0.42, 0.46, 0.9, pl);
              for (const [x, z] of [[0, 0.22], [0, -0.04], [0, -0.3], [-0.22, 0.08], [0.22, 0.08], [-0.22, -0.2], [0.22, -0.2]]) { const top = 0.84 - (x * x + z * z) * 0.9; blob(x - 0.11, top - 0.05, z - 0.11, x + 0.11, top + 0.035, z + 0.11, 0.45, ac, { n: 2 }); }
              for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'leg', [sd * 0.36, 0.36, 0.3], { phase: sd < 0 ? 0 : Math.PI, len: 0.36 }); plate([[sd * 0.36, 0.36, 0.34], [sd * 0.82, 0.16, 0.24], [sd * 0.92, 0.04, 0.02], [sd * 0.44, 0.24, 0.16]], 0.04, bd, { edge: dk });
                B(sd < 0 ? 4 : 5, 'leg', [sd * 0.3, 0.3, -0.4], { phase: sd < 0 ? Math.PI : 0, len: 0.3 }); plate([[sd * 0.3, 0.3, -0.38], [sd * 0.52, 0.04, -0.5], [sd * 0.36, 0.04, -0.68], [sd * 0.26, 0.24, -0.5]], 0.035, bd, { edge: dk }); }
              bone = 0; neck([0, 0.48, 0.42], [0, 0.58, 0.66], 0.13, 0.11);
              H(0.6, 0.66); blob(-0.13, 0.5, 0.6, 0.13, 0.74, 0.9, 1, bd, { under: bl }); plate([[-0.07, 0.6, 0.9], [0.07, 0.6, 0.9], [0, 0.52, 0.96]], 0.02, dk);
              look(0.1, 0.66, 0.78, 0.045, { brow: dk }); bone = 0; legLen = 0.3;
            } else if (P === 'oak') { // BLOOM 3: the sprout has become a walking oak: bark body, a canopy for a back, roots for feet
              const bark = '#6b4a2e', bark2 = '#4f3520', leaf = hexMix('#3f8a3a', ac, 0.3);
              for (const [lx, lz, bi, ph] of [[-0.28, 0.3, 2, 0], [0.28, 0.3, 3, Math.PI], [-0.28, -0.3, 4, Math.PI], [0.28, -0.3, 5, 0]]) { B(bi, 'leg', [lx, 0.46, lz], { phase: ph, len: 0.46 });
                tube([[lx, 0.5, lz], [lx * 1.1, 0.26, lz + 0.04], [lx * 1.05, 0.06, lz]], [0.12, 0.1, 0.1], bark, { cap0: 'none', cap1: 'none' });
                for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; tube([[lx, 0.1, lz], [lx + Math.cos(a) * 0.16, 0.03, lz + Math.sin(a) * 0.16]], [0.05, 0.02], bark2, { cap0: 'none', cap1: 'round' }); } }
              bone = 0; legLen = 0.46;
              blob(-0.36, 0.38, -0.46, 0.36, 1.0, 0.46, 0.8, bark, { under: bark2 });
              for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; tube([[Math.cos(a) * 0.35, 0.44, Math.sin(a) * 0.42], [Math.cos(a) * 0.37, 0.96, Math.sin(a) * 0.44]], [0.03, 0.03], bark2, { cap0: 'round', cap1: 'round' }); }
              for (const [x, y, z, r] of [[0, 1.3, -0.04, 0.36], [-0.32, 1.16, 0.06, 0.26], [0.32, 1.18, -0.06, 0.26], [0, 1.2, -0.38, 0.28], [-0.2, 1.48, -0.2, 0.22], [0.2, 1.46, 0.12, 0.22], [0.02, 1.16, 0.3, 0.22]]) ball(x, y, z, r, leaf, { n: 3 });
              for (let i = 0; i < 6; i++) { const a = i * 2.1; ball(Math.cos(a) * 0.34, 1.26 + Math.sin(i * 1.3) * 0.16, Math.sin(a) * 0.3, 0.05, i % 2 ? '#f4a3d2' : '#e8c25a', { n: 2 }); }
              for (const sd of [-1, 1]) { tube([[sd * 0.3, 0.86, 0.1], [sd * 0.56, 1.0, 0.18], [sd * 0.66, 1.16, 0.12]], [0.06, 0.045, 0.03], bark, { cap0: 'none', cap1: 'round' }); ball(sd * 0.68, 1.2, 0.12, 0.13, leaf, { n: 2 }); }
              H(0.78, 0.3); look(0.14, 0.8, 0.44, 0.06, { glow: true, col: '#d6ff8a', brow: bark2 });
              tube([[-0.12, 0.58, 0.45], [0, 0.55, 0.47], [0.12, 0.58, 0.45]], [0.025, 0.03, 0.025], bark2, { cap0: 'round', cap1: 'round' }); bone = 0;
            } else if (P === 'bramblefox') { // BLOOM 2: the kit grown into a fox wrapped in bramble, a tail like a bush in leaf
              legsOf(0.46, 1, 0.12, 0.06, 0.32, -0.32, {});
              torso(0.18, 0.44, 0.76, -0.48, 0.44);
              const vine = '#3f6b2a'; tube([[0.14, 0.62, 0.36], [-0.16, 0.74, 0.14], [0.17, 0.72, -0.1], [-0.15, 0.68, -0.34]], [0.03, 0.03, 0.03, 0.025], vine, { cap0: 'round', cap1: 'round' });
              for (const [x, y, z] of [[0, 0.76, 0.24], [0.06, 0.77, 0.02], [-0.04, 0.74, -0.22], [0.16, 0.72, 0.3], [-0.17, 0.72, -0.02]]) { cone([x, y, z], [x * 2, 1, 0.2], 0.1, 0.025, '#d8c89a'); ball(x + 0.04, y + 0.02, z + 0.04, 0.035, '#c2304a', { n: 1 }); }
              neck([0, 0.66, 0.36], [0, 0.84, 0.54], 0.13, 0.11);
              canHead(0.9, 0.62, 1.0, { muz: 0.24, ear: 0.26, earIn: ac, brow: dk });
              const tp = tail([[0, 0.66, -0.46], [0, 0.66, -0.72], [0, 0.82, -0.98]], [0.12, 0.17, 0.12], bd);
              bone = 6; for (let i = 0; i < 10; i++) { const a = i * 2.4; plate([[0, 0.72 + Math.sin(a) * 0.1, -0.7 - (i % 3) * 0.1], [Math.cos(a) * 0.3, 0.76 + Math.sin(a) * 0.22, -0.84 - (i % 3) * 0.1], [Math.cos(a + 0.4) * 0.14, 0.74 + Math.sin(a + 0.4) * 0.12, -0.76 - (i % 3) * 0.1]], 0.025, i % 2 ? ac : hexMix(ac, '#2e6b2a', 0.4)); } bone = 0;
            } else if (P === 'hedgehog') { // BLOOM single: a hedgehog whose spines are thorns, with roses caught among them
              legsOf(0.14, 1, 0.16, 0.05, 0.2, -0.22, { haunch: false });
              blob(-0.32, 0.12, -0.38, 0.32, 0.6, 0.36, 1, bl);
              blob(-0.37, 0.2, -0.44, 0.37, 0.72, 0.24, 1, hexMix(bd, dk, 0.3));
              for (let i = 0; i < 34; i++) { const a = i * 2.39996, u = ((i * 0.618) % 1) * 1.6 - 0.5; const k = Math.sqrt(Math.max(0, 1 - u * u)); const d = [Math.cos(a) * k, Math.abs(u) * 0.9 + 0.2, Math.sin(a) * k - 0.4]; if (d[2] > 0.5) continue; cone([d[0] * 0.3, 0.46 + d[1] * 0.22, -0.1 + d[2] * 0.28], d, 0.22, 0.035, i % 3 ? '#c8b07a' : ac); }
              for (const [x, y, z] of [[0.18, 0.74, -0.1], [-0.2, 0.7, -0.26], [0.02, 0.8, -0.36]]) { for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; ball(x + Math.cos(a) * 0.04, y + Math.sin(a) * 0.04, z, 0.035, '#f4a3d2', { n: 1 }); } ball(x, y, z + 0.02, 0.025, '#ffe08a', { n: 1 }); }
              H(0.38, 0.3); cone([0, 0.36, 0.3], [0, -0.15, 1], 0.24, 0.12, bl); nose(0, 0.33, 0.54, 0.035); look(0.12, 0.46, 0.34, 0.045);
              for (const sd of [-1, 1]) ball(sd * 0.16, 0.56, 0.24, 0.05, bl, { n: 2 }); bone = 0;
            } else if (P === 'mountain') { // STONE 3: the boulder has become a mountain on legs: peaks, snow, little pines, a cave for a mouth
              const R = hexMix(bd, '#7a7470', 0.3), Rd = hexMix(R, '#2a2624', 0.4), snow = '#f4f6fa';
              legsOf(0.46, 1, 0.34, 0.15, 0.42, -0.42, { haunch: false, hoof: true });
              blob(-0.56, 0.42, -0.7, 0.56, 1.12, 0.66, 0.7, R, { under: Rd });
              for (const [x, z, h, r] of [[0, -0.1, 0.9, 0.34], [-0.24, -0.44, 0.6, 0.26], [0.26, 0.2, 0.66, 0.26]]) { cone([x, 1.0, z], [0, 1, 0], h, r, R); cone([x, 1.0 + h * 0.62, z], [0, 1, 0], h * 0.38, r * 0.4, snow); }
              for (let i = 0; i < 6; i++) { const a = i * 2.2; cone([Math.cos(a) * 0.46, 0.96 + (i % 2) * 0.06, Math.sin(a) * 0.5 - 0.1], [0, 1, 0], 0.2, 0.06, '#2f5a2e'); }
              H(0.82, 0.72); blob(-0.3, 0.56, 0.54, 0.3, 0.98, 0.94, 0.6, R, { under: Rd });
              blob(-0.17, 0.6, 0.86, 0.17, 0.76, 0.97, 0.8, '#120e0c'); look(0.16, 0.88, 0.9, 0.055, { glow: true, col: '#ffcf5a', brow: Rd }); bone = 0;
            } else if (P === 'scorpion') { // STONE 2: the geode cracked open and walked: a scorpion grown from crystal, its sting a shard
              const sh = bd, sh2 = hexMix(bd, dk, 0.4);
              for (let i = 0; i < 3; i++) blob(-0.26 + i * 0.03, 0.22, 0.24 - i * 0.24 - 0.13, 0.26 - i * 0.03, 0.5 - i * 0.03, 0.24 - i * 0.24 + 0.13, 0.85, i % 2 ? sh2 : sh, { n: 2 });
              for (let i = 0; i < 5; i++) cone([(i % 2 ? 0.08 : -0.08), 0.44, 0.2 - i * 0.14], [(i % 2 ? 0.3 : -0.3), 1, -0.2], 0.2, 0.05, glw, { emis: true });
              for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 0.2 - i * 0.16; const bi = i === 0 ? (sd < 0 ? 2 : 3) : i === 3 ? (sd < 0 ? 4 : 5) : 0; if (bi) B(bi, 'leg', [sd * 0.22, 0.3, z], { phase: (i === 0) === (sd < 0) ? 0 : Math.PI, len: 0.3 });
                tube([[sd * 0.22, 0.3, z], [sd * 0.44, 0.48, z * 1.6], [sd * 0.54, 0.04, z * 2.4 + 0.04]], [0.05, 0.04, 0.022], sh2, { cap0: 'round', cap1: 'round' }); bone = 0; }
              H(0.36, 0.36);
              for (const sd of [-1, 1]) { tube([[sd * 0.18, 0.36, 0.34], [sd * 0.38, 0.42, 0.56], [sd * 0.26, 0.4, 0.78]], [0.06, 0.055, 0.05], sh, { cap0: 'round', cap1: 'round' }); blob(sd * 0.26 - 0.1, 0.32, 0.74, sd * 0.26 + 0.1, 0.5, 0.94, 0.8, sh, { under: sh2 }); cone([sd * 0.26, 0.46, 0.92], [-sd * 0.3, 0.2, 1], 0.2, 0.05, glw, { emis: true }); cone([sd * 0.26, 0.36, 0.92], [-sd * 0.3, -0.2, 1], 0.16, 0.04, glw, { emis: true }); }
              for (let i = 0; i < 4; i++) ball((i - 1.5) * 0.05, 0.48, 0.42, 0.025, glw, { emis: true, n: 1 }); bone = 0;
              tail([[0, 0.4, -0.38], [0, 0.72, -0.62], [0, 1.04, -0.56], [0, 1.2, -0.28], [0, 1.12, -0.04]], [0.12, 0.1, 0.09, 0.07, 0.05], sh, { tip: (p) => { ball(p[0], p[1], p[2], 0.08, sh2, { n: 2 }); cone(p, [0, -0.6, 1], 0.24, 0.06, glw, { emis: true }); } });
              legLen = 0.3;
            } else if (P === 'gargoyle') { // STONE single: a crouching gargoyle, folded wings, horns and fangs, a spade at its tail
              legsOf(0.42, 1, 0.16, 0.08, 0.34, -0.3, {});
              blob(-0.26, 0.44, -0.4, 0.26, 0.92, 0.36, 1, bd, { under: hexMix(bd, dk, 0.3) });
              wings(0.2, 0.9, -0.04, 0.8, { col: hexMix(bd, dk, 0.25), fold: -0.35 });
              neck([0, 0.8, 0.28], [0, 0.96, 0.44], 0.15, 0.13);
              canHead(1.02, 0.52, 1.15, { muz: 0.18, ear: 0.16, brow: dk, eye: '#ff7a3a', glow: true, extra: () => { for (const sd of [-1, 1]) { curl([sd * 0.12, 1.12, 0.46], [sd * 0.3, 1, -0.5], 0.36, 0.05, '#e8e0cc', [0, -0.3, -0.6]); cone([sd * 0.05, 0.92, 0.82], [0, -1, 0.2], 0.1, 0.02, '#f4f0e6'); } } });
              tail([[0, 0.6, -0.38], [0, 0.4, -0.66], [0.08, 0.2, -0.86]], [0.06, 0.05, 0.04], bd, { tip: (p) => plate([[p[0], p[1], p[2]], [p[0] - 0.1, p[1] + 0.06, p[2] - 0.08], [p[0], p[1] + 0.02, p[2] - 0.2], [p[0] + 0.1, p[1] + 0.06, p[2] - 0.08]], 0.03, hexMix(bd, dk, 0.3)) });
            } else if (P === 'orerhino') { // STONE single: a rhino with horns of raw ore and gold running through its hide
              const ore = '#d9a441';
              legsOf(0.46, 1, 0.24, 0.11, 0.4, -0.4, { hoof: true });
              torso(0.34, 0.44, 1.04, -0.62, 0.56);
              for (const sd of [-1, 1]) { blob(sd * 0.3 - 0.12, 0.66, 0.08, sd * 0.3 + 0.12, 1.0, 0.5, 0.5, hexMix(bd, dk, 0.3), { n: 2 }); tube([[sd * 0.33, 0.64, -0.4], [sd * 0.35, 0.78, -0.12], [sd * 0.33, 0.66, 0.1], [sd * 0.3, 0.86, 0.3]], [0.03, 0.03, 0.03, 0.025], ore, { cap0: 'round', cap1: 'round' }); }
              bullHead(0.84, 0.8, 1.15, { muz: 0.36, extra: () => { cone([0, 0.84, 1.18], [0, 1, 0.45], 0.46, 0.09, ore); cone([0, 0.92, 1.0], [0, 1, 0.2], 0.24, 0.06, ore); } });
              tail([[0, 0.9, -0.62], [0, 0.7, -0.74]], [0.04, 0.03], bd, { tip: (p) => cone(p, [0, -1, -0.2], 0.1, 0.04, dk) });
            } else if (P === 'windfox' || P === 'skyfox') { // GALE 2 and 3: the kit grows tails the way the wind grows gusts: two, then five
              const big = P === 'skyfox', n = big ? 5 : 2;
              legsOf(big ? 0.52 : 0.44, 1, 0.11, big ? 0.065 : 0.055, 0.3, -0.32, {});
              torso(big ? 0.19 : 0.16, big ? 0.5 : 0.42, big ? 0.84 : 0.7, -0.46, 0.42);
              neck([0, big ? 0.76 : 0.64, 0.34], [0, big ? 0.96 : 0.82, 0.52], 0.13, 0.11);
              canHead(big ? 1.02 : 0.88, 0.58, big ? 1.1 : 1.0, { muz: 0.22, ear: 0.3, earW: 0.13, brow: big ? dk : null, eye: big ? glw : null, glow: big });
              for (let i = 0; i < 2; i++) for (const sd of [-1, 1]) plate([[sd * 0.12, (big ? 1.02 : 0.88) - 0.04, 0.6], [sd * 0.34, (big ? 1.02 : 0.88) + 0.06 - i * 0.1, 0.34 - i * 0.1], [sd * 0.16, (big ? 1.02 : 0.88) - 0.08, 0.5]], 0.02, bl); // wind streamers off the cheeks
              B(6, 'tail', [0, big ? 0.72 : 0.6, -0.44]);
              for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * (big ? 2.2 : 0.9); const by = big ? 0.72 : 0.6; const tp = [Math.sin(a) * 0.5, by + 0.3 + Math.cos(a) * 0.16, -0.86];
                tube([[0, by, -0.44], [Math.sin(a) * 0.24, by + 0.08, -0.66], tp], [0.07, 0.11, 0.05], bd, { cap0: 'none', cap1: 'round' }); ball(tp[0], tp[1], tp[2], 0.07, bl, { n: 2 }); }
              bone = 0;
              if (big) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(Math.cos(a) * 0.17, 0.82 + Math.sin(a) * 0.1, 0.4, 0.08, '#f4f8ff', { n: 2 }); } for (const [fx, fz, fb] of [[-0.11, 0.3, 2], [0.11, 0.3, 3], [-0.11, -0.32, 4], [0.11, -0.32, 5]]) { bone = fb; ball(fx, 0.08, fz, 0.1, '#f4f8ff', { n: 2 }); } bone = 0; hover = 0.08; }
            } else if (P === 'cloudram') { // GALE single: a ram whose fleece is cloud, horns curled like a gust
              legsOf(0.46, 1, 0.16, 0.05, 0.34, -0.34, { hoof: true, haunch: false });
              torso(0.24, 0.46, 0.86, -0.46, 0.42, hexMix(bd, dk, 0.3));
              for (let i = 0; i < 16; i++) { const a = i * 2.39996, u = ((i * 0.618) % 1) * 1.4 - 0.4; const k = Math.sqrt(Math.max(0, 1 - u * u)); ball(Math.cos(a) * k * 0.26, 0.68 + u * 0.24, Math.sin(a) * k * 0.4 - 0.02, 0.15, '#f4f8ff', { n: 2 }); }
              H(0.86, 0.46); blob(-0.12, 0.7, 0.42, 0.12, 0.96, 0.72, 1, hexMix(bd, dk, 0.4)); look(0.1, 0.9, 0.62, 0.04, { brow: dk });
              for (const sd of [-1, 1]) { const pts = [], rr = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * 5.2, r = 0.17 * (1 - k / 16); pts.push([sd * (0.14 + 0.025 * k), 0.9 + Math.sin(a) * r, 0.5 - Math.cos(a) * r - 0.0]); rr.push(0.06 * (1 - k / 13)); } tube(pts, rr, ac, { cap0: 'round', cap1: 'round' }); }
              ball(0, 1.0, 0.56, 0.1, '#f4f8ff', { n: 2 }); bone = 0;
              tail([[0, 0.76, -0.46], [0, 0.7, -0.56]], [0.08, 0.06], '#f4f8ff');
            } else if (P === 'glider') { // GALE single: a flying squirrel with skin sails between its legs and a flat feather tail
              legsOf(0.28, 1, 0.15, 0.05, 0.24, -0.26, {});
              torso(0.2, 0.28, 0.6, -0.36, 0.34);
              for (const sd of [-1, 1]) plate([[sd * 0.16, 0.48, 0.26], [sd * 0.58, 0.4, 0.3], [sd * 0.64, 0.34, -0.3], [sd * 0.16, 0.44, -0.28]], 0.025, bl, { edge: hexMix(bd, dk, 0.3) });
              catHead(0.68, 0.42, 1.0, { ear: 0.12, eyeR: 0.075, nose: dk });
              tail([[0, 0.42, -0.34], [0, 0.56, -0.6]], [0.08, 0.06], bd, { tip: (p) => plate([[0, 0.44, -0.36], [-0.18, 0.58, -0.62], [0, 0.72, -0.86], [0.18, 0.58, -0.62]], 0.03, bd, { edge: bl }) });
            } else if (P === 'yeti') { // FROST 3: the snow golem woke up with fur: a yeti, knuckles on the ground, ice for horns
              const fur = '#f2f6fa', fur2 = '#d8e2ec';
              for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'leg', [sd * 0.38, 1.12, 0.22], { phase: sd < 0 ? 0 : Math.PI, len: 1.0 }); tube([[sd * 0.38, 1.12, 0.22], [sd * 0.46, 0.6, 0.32], [sd * 0.42, 0.14, 0.38]], [0.13, 0.11, 0.1], fur, { cap0: 'round', cap1: 'none' }); blob(sd * 0.42 - 0.11, 0, 0.3, sd * 0.42 + 0.11, 0.18, 0.5, 0.8, bd, { n: 2 });
                B(sd < 0 ? 4 : 5, 'leg', [sd * 0.22, 0.56, -0.24], { phase: sd < 0 ? Math.PI : 0, len: 0.5 }); tube([[sd * 0.22, 0.56, -0.24], [sd * 0.24, 0.28, -0.16], [sd * 0.22, 0.08, -0.2]], [0.14, 0.12, 0.11], fur, { cap0: 'round', cap1: 'none' }); blob(sd * 0.22 - 0.12, 0, -0.26, sd * 0.22 + 0.12, 0.12, 0.0, 0.7, bd, { n: 2 }); }
              bone = 0; legLen = 0.56;
              blob(-0.34, 0.46, -0.44, 0.34, 0.92, 0.04, 1, fur, { under: fur2 }); blob(-0.42, 0.7, -0.14, 0.42, 1.34, 0.42, 1, fur, { under: fur2 });
              hairs(0, 1.0, 0.1, 0.44, 0.34, 0.36, 22, 0.18, 0.05, [fur, fur2], true);
              apeHead(1.4, 0.38, 1.2, { fur, face: hexMix(bd, '#7a8aa0', 0.4), eye: glw, glow: true, extra: () => { for (const sd of [-1, 1]) curl([sd * 0.18, 1.56, 0.34], [sd * 0.6, 0.6, -0.2], 0.4, 0.07, '#5fd0ff', [sd * 0.2, 0.4, -0.7], { emis: true }); cone([0, 1.66, 0.3], [0, 1, -0.25], 0.26, 0.06, '#5fd0ff', { emis: true }); } });
              ball(0, 0.98, 0.4, 0.13, '#5fd0ff', { emis: true, n: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; cone([Math.cos(a) * 0.11, 0.98 + Math.sin(a) * 0.11, 0.46], [Math.cos(a), Math.sin(a), 0.4], 0.16, 0.035, '#5fd0ff', { emis: true }); } /* the frost heart it has carried since it was a flurry, and the same three horns */
              tube([[0.2, 1.3, 0.0], [0.5, 1.36, -0.3], [0.7, 1.2, -0.6], [0.95, 1.3, -0.85]], [0.06, 0.055, 0.04, 0.006], '#5fd0ff', { cap0: 'round', cap1: 'none' });
            } else if (P === 'icewolf') { // FROST 2: the arctic kit grown into a wolf with a frozen ruff and ice down its spine
              legsOf(0.54, 1, 0.13, 0.07, 0.38, -0.38, {});
              torso(0.21, 0.52, 0.9, -0.56, 0.48);
              hairs(0, 0.86, 0.42, 0.22, 0.18, 0.12, 18, 0.18, 0.045, ['#f4f8ff', bl], true);
              for (let i = 0; i < 6; i++) cone([0, 0.88, 0.3 - i * 0.16], [0, 1, -0.3], 0.2 - i * 0.02, 0.05, glw, { emis: true });
              neck([0, 0.8, 0.42], [0, 0.98, 0.62], 0.15, 0.13);
              canHead(1.02, 0.72, 1.12, { muz: 0.3, ear: 0.2, brow: dk, eye: glw, glow: true });
              tail([[0, 0.8, -0.56], [0, 0.66, -0.84], [0, 0.6, -1.1]], [0.1, 0.13, 0.06], bd, { tip: (p) => cone(p, [0, -0.2, -1], 0.24, 0.07, glw, { emis: true }) });
            } else if (P === 'glacier') { // FROST 2: the icicle has grown into a walking glacier: a faceted berg on four pillars of ice
              const ice = hexMix(bd, '#ffffff', 0.35), ice2 = hexMix(bd, '#3a6a9a', 0.3);
              legsOf(0.36, 1, 0.32, 0.14, 0.36, -0.36, { hoof: true, haunch: false });
              blob(-0.56, 0.34, -0.64, 0.56, 1.06, 0.6, 0.75, ice, { under: ice2 });
              for (const [x, z, h, r] of [[0, -0.1, 0.7, 0.26], [-0.28, -0.36, 0.5, 0.2], [0.3, -0.3, 0.46, 0.18], [-0.2, 0.18, 0.4, 0.16], [0.24, 0.2, 0.36, 0.15], [0.04, -0.5, 0.36, 0.16]]) { cone([x, 0.9, z], [x * 0.3, 1, z * 0.2], h, r, ice); cone([x, 0.9 + h * 0.55, z], [x * 0.3, 1, z * 0.2], h * 0.45, r * 0.4, '#ffffff'); }
                            for (const pth of [[[-0.5, 0.8, 0.3], [-0.52, 0.6, 0.1], [-0.5, 0.5, -0.2]], [[0.52, 0.86, 0.2], [0.54, 0.66, -0.06], [0.52, 0.56, -0.36]]]) tube(pth, pth.map(() => 0.025), glw, { emis: true, cap0: 'round', cap1: 'round' });
              H(0.78, 0.5); blob(-0.3, 0.66, 0.54, 0.3, 0.86, 0.64, 0.5, ice2); look(0.16, 0.76, 0.6, 0.06, { glow: true, col: glw });
              for (let i = 0; i < 5; i++) cone([(i - 2) * 0.1, 0.56, 0.6], [0, -1, 0.1], 0.14 + (i % 2) * 0.06, 0.035, glw, { emis: true }); bone = 0;
            } else if (P === 'walrus') { // FROST single: a walrus: a great sack of a body, flippers, whiskers, two long tusks
              blob(-0.46, 0.08, -0.62, 0.46, 0.86, 0.48, 1, bd, { under: bl });
              for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'leg', [sd * 0.38, 0.3, 0.28], { phase: sd < 0 ? 0 : Math.PI, len: 0.3 }); plate([[sd * 0.38, 0.3, 0.3], [sd * 0.62, 0.04, 0.4], [sd * 0.66, 0.02, 0.18], [sd * 0.4, 0.2, 0.18]], 0.035, hexMix(bd, dk, 0.3)); }
              B(6, 'tail', [0, 0.2, -0.6]); for (const sd of [-1, 1]) plate([[0, 0.2, -0.6], [sd * 0.34, 0.04, -0.86], [sd * 0.1, 0.06, -0.8]], 0.035, hexMix(bd, dk, 0.3)); bone = 0;
              H(0.84, 0.4); blob(-0.3, 0.62, 0.2, 0.3, 1.06, 0.58, 1, bd, { under: bl });
              for (const sd of [-1, 1]) { ball(sd * 0.1, 0.72, 0.56, 0.11, bl, { n: 2 }); cone([sd * 0.1, 0.66, 0.58], [sd * 0.05, -1, 0.2], 0.5, 0.045, '#f4ecdc'); for (let i = 0; i < 3; i++) ball(sd * (0.06 + i * 0.04), 0.74 - i * 0.02, 0.66, 0.012, dk, { n: 1 }); }
              look(0.17, 0.92, 0.46, 0.035, { brow: dk }); bone = 0; legLen = 0.3;
            } else if (P === 'tesla') { // SPARK 3: ball lightning learned to hold still: a coil tower on spindle legs, a crackling sphere for a crown
              const metal = '#3a3d48', cu = '#c87a3a';
              legsOf(0.5, 1, 0.28, 0.045, 0.28, -0.28, { haunch: false, hoof: true });
              blob(-0.36, 0.48, -0.36, 0.36, 0.72, 0.36, 0.7, metal, { under: dk });
              tube([[0, 0.7, 0], [0, 1.5, 0]], [0.13, 0.11], metal, { cap0: 'none', cap1: 'none' });
              for (let i = 0; i < 7; i++) hring(0, 0.78 + i * 0.1, 0, 0.16 - i * 0.004, 0.025, cu);
              ball(0, 1.64, 0, 0.2, glw, { emis: true, n: 3 }); hring(0, 1.64, 0, 0.28, 0.02, ac, { emis: true });
              for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; tube([[Math.cos(a) * 0.18, 1.64, Math.sin(a) * 0.18], [Math.cos(a + 0.3) * 0.34, 1.74, Math.sin(a + 0.3) * 0.34], [Math.cos(a) * 0.44, 1.6, Math.sin(a) * 0.44], [Math.cos(a + 0.3) * 0.56, 1.7, Math.sin(a + 0.3) * 0.56]], [0.02, 0.018, 0.015, 0.01], glw, { emis: true, cap0: 'round', cap1: 'round' }); }
              H(0.6, 0.3); blob(-0.24, 0.52, 0.3, 0.24, 0.68, 0.4, 0.6, '#16121e'); look(0.1, 0.6, 0.38, 0.045, { glow: true, col: glw }); bone = 0;
            } else if (P === 'lynx') { // SPARK 2: the static cat as a stocky lynx: tufted ears, a cheek ruff, a stub tail that sparks
              legsOf(0.48, 1, 0.15, 0.08, 0.34, -0.34, {});
              torso(0.23, 0.46, 0.86, -0.48, 0.46);
              for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) plate([[sd * 0.22, 0.8, 0.2 - i * 0.24], [sd * 0.24, 0.66, 0.14 - i * 0.24], [sd * 0.235, 0.68, 0.06 - i * 0.24], [sd * 0.22, 0.54, 0.0 - i * 0.24]], 0.02, ac, { emis: true });
              neck([0, 0.76, 0.4], [0, 0.9, 0.56], 0.16, 0.14);
              catHead(0.96, 0.68, 1.15, { tufts: true, ruff: true, brow: dk, ear: 0.2 });
              tail([[0, 0.78, -0.48], [0, 0.82, -0.6]], [0.08, 0.06], bd, { tip: (p) => plate([[p[0], p[1], p[2]], [p[0] + 0.02, p[1] + 0.14, p[2] - 0.04], [p[0], p[1] + 0.1, p[2] - 0.06], [p[0] + 0.02, p[1] + 0.24, p[2] - 0.12]], 0.03, ac, { emis: true }) });
            } else if (P === 'stagbeetle') { // SPARK 2: the battery beetle grown jaws: a stag beetle with crackling mandibles
              beetle(1, bd);
              bone = 1; for (const sd of [-1, 1]) { curl([sd * 0.1, 0.42, 0.5], [sd * 0.6, 0.5, 1], 0.78, 0.07, ac, [-sd * 1.1, -0.2, 0]); for (let i = 0; i < 2; i++) cone([sd * (0.3 - i * 0.08), 0.5, 0.78 + i * 0.1], [-sd, 0.3, 0.2], 0.1, 0.025, ac); cone([sd * 0.22, 0.52, 0.76], [-sd * 0.4, 0.6, 0.3], 0.12, 0.025, glw, { emis: true }); } bone = 0;
            } else if (P === 'hercules') { // SPARK 3: a hercules beetle the size of a cart: a great horn arching over a smaller one
              const hc = '#e2b84a'; beetle(1.35, hexMix('#2a2430', bd, 0.2));
              curl([0, 0.86, 0.3], [0, 0.4, 1], 1.4, 0.13, hc, [0, -0.7, 0]); for (let i = 0; i < 5; i++) cone([0, 1.02 - i * 0.04, 0.62 + i * 0.18], [0, -1, 0.1], 0.1, 0.03, hc);
              bone = 1; curl([0, 0.66, 0.74], [0, 1, 0.5], 0.56, 0.08, hc, [0, 0, 0.6]); bone = 0;
              for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) ball(sd * 0.3, 0.7, -0.1 - i * 0.22, 0.05, glw, { emis: true, n: 1 });
            } else if (P === 'hare') { // SPARK single: a jackrabbit with lightning in its ears and a cotton tail
              legsOf(0.3, 1, 0.12, 0.05, 0.26, -0.24, {});
              for (const sd of [-1, 1]) blob(sd * 0.14 - 0.12, 0.14, -0.46, sd * 0.14 + 0.12, 0.6, -0.08, 1, bd, { under: bl });
              torso(0.18, 0.3, 0.68, -0.38, 0.32);
              catHead(0.78, 0.46, 1.0, { ear: 0.44, earW: 0.08, eyeR: 0.06, extra: () => { for (const sd of [-1, 1]) plate([[sd * 0.17, 1.2, 0.4], [sd * 0.24, 1.32, 0.38], [sd * 0.18, 1.28, 0.38], [sd * 0.26, 1.42, 0.36]], 0.025, ac, { emis: true }); } });
              tail([[0, 0.46, -0.44], [0, 0.5, -0.5]], [0.04, 0.03], bd, { tip: (p) => ball(p[0], p[1], p[2], 0.11, '#f4f8ff', { n: 2 }) });
            } else if (P === 'eclipsecat') { // VOID 2: the shadow kitten as a long night cat, a crescent moon riding its back
              legsOf(0.52, 1, 0.12, 0.06, 0.36, -0.36, {});
              torso(0.17, 0.5, 0.8, -0.54, 0.46);
              const moon = []; for (let i = 0; i <= 8; i++) { const a = -0.4 + i / 8 * 2.6; moon.push([0, 0.86 + Math.sin(a) * 0.3, -0.06 + Math.cos(a) * 0.3]); } tube(moon, moon.map((_, i) => 0.012 + 0.05 * Math.sin(i / 8 * Math.PI)), '#f2ecff', { emis: true, cap0: 'round', cap1: 'round' });
              for (let i = 0; i < 9; i++) { const a = i * 2.3; ball(Math.cos(a) * 0.17, 0.64 + Math.sin(i) * 0.1, -0.4 + i * 0.09, 0.016, '#ffffff', { emis: true, n: 1 }); }
              neck([0, 0.72, 0.38], [0, 0.88, 0.56], 0.12, 0.11);
              catHead(0.94, 0.64, 1.0, { ear: 0.24, earW: 0.11, eye: glw, glow: true, brow: dk });
              tail([[0, 0.72, -0.52], [0, 0.6, -0.86], [0, 0.9, -1.16], [0.1, 1.16, -1.1]], [0.05, 0.045, 0.035, 0.02], bd);
            } else if (P === 'tarhound') { // VOID 2: the ink drop grown legs: a hound of tar, dripping, glossy, eyes like lamps
              legsOf(0.46, 1, 0.14, 0.07, 0.34, -0.34, {});
              torso(0.2, 0.44, 0.82, -0.5, 0.44, dk, hexMix(dk, bd, 0.3));
              for (let i = 0; i < 8; i++) { const x = ((i * 37) % 10) / 10 * 0.32 - 0.16, z = 0.36 - i * 0.1; tube([[x, 0.48, z], [x, 0.36, z], [x, 0.3 + (i % 3) * 0.04, z]], [0.03, 0.025, 0.012], dk, { cap0: 'none', cap1: 'none' }); ball(x, 0.28 + (i % 3) * 0.04, z, 0.03, dk, { n: 1 }); }
              for (const [x, y, z] of [[0.08, 0.8, 0.2], [-0.1, 0.78, -0.12]]) ball(x, y, z, 0.04, '#ffffff', { emis: true, n: 1 });
              neck([0, 0.72, 0.38], [0, 0.88, 0.56], 0.15, 0.13, dk);
              canHead(0.94, 0.66, 1.1, { c: dk, muzC: hexMix(dk, bd, 0.3), muz: 0.26, ear: 0.18, eye: ac, glow: true, brow: null });
              tail([[0, 0.7, -0.5], [0, 0.56, -0.74], [0, 0.4, -0.86]], [0.08, 0.06, 0.03], dk);
            } else if (P === 'abyssmaw') { // VOID 3: the hound is gone into its own hunger: a walking mouth with a crown of eyes
              legsOf(0.3, 1, 0.34, 0.13, 0.3, -0.3, { haunch: false });
              blob(-0.62, 0.28, -0.6, 0.62, 1.4, 0.58, 1, dk, { under: hexMix(dk, bd, 0.4) });
              H(0.8, 0.3); blob(-0.4, 0.5, 0.42, 0.4, 1.06, 0.62, 1, '#0a0810');
              for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cone([Math.cos(a) * 0.38, 0.78 + Math.sin(a) * 0.26, 0.56], [-Math.cos(a), -Math.sin(a), 0.4], 0.14, 0.04, '#f4f0e6'); }
              for (const [x, y, z, r] of [[0, 1.36, 0.2, 0.08], [-0.24, 1.3, 0.18, 0.06], [0.24, 1.3, 0.18, 0.06], [-0.4, 1.18, 0.2, 0.05], [0.4, 1.18, 0.2, 0.05], [-0.12, 1.42, 0.0, 0.045], [0.12, 1.42, 0.0, 0.045]]) { ball(x, y, z, r, '#16121e', { n: 2 }); ball(x, y, z + r * 0.6, r * 0.6, ac, { emis: true, n: 2 }); }
              bone = 0;
              for (let i = 0; i < 4; i++) { const a = -0.8 + i * 0.5; tube([[Math.sin(a) * 0.5, 1.2, -0.3], [Math.sin(a) * 0.8, 1.5, -0.5], [Math.sin(a) * 0.7, 1.7, -0.8]], [0.06, 0.04, 0.01], dk, { cap0: 'none', cap1: 'round' }); }
            } else if (P === 'jackal') { // VOID 2: the shade fox as a tall black jackal with gold at its throat and ears
              const gold = '#e2b84a';
              legsOf(0.58, 1, 0.11, 0.05, 0.32, -0.32, {});
              torso(0.16, 0.56, 0.84, -0.44, 0.4);
              neck([0, 0.76, 0.34], [0, 1.04, 0.5], 0.11, 0.09);
              hring(0, 0.86, 0.4, 0.13, 0.03, gold);
              canHead(1.1, 0.56, 1.0, { muz: 0.3, ear: 0.42, earW: 0.1, w: 0.85, brow: dk, eye: gold, glow: true, extra: () => { for (const sd of [-1, 1]) ball(sd * 0.1, 1.24, 0.5, 0.025, gold, { n: 1 }); } });
              tail([[0, 0.76, -0.44], [0, 0.6, -0.62], [0, 0.44, -0.66]], [0.06, 0.07, 0.03], bd);
            } else if (P === 'hart' || P === 'unicorn') { // LIGHT: the fawn grows into a white hart with antlers of light; the unicorn is its rare cousin
              const uni = P === 'unicorn', leg = uni ? 0.74 : 0.66;
              legsOf(leg, 1, 0.14, uni ? 0.07 : 0.055, 0.36, -0.38, { hoof: true });
              torso(uni ? 0.24 : 0.19, leg - 0.02, leg + (uni ? 0.42 : 0.32), -0.54, 0.46);
              neck([0, leg + 0.28, 0.38], [0, leg + 0.7, 0.6], uni ? 0.17 : 0.13, uni ? 0.13 : 0.1);
              deerHead(leg + 0.74, 0.66, uni ? 1.2 : 1.0, { muz: uni ? 0.36 : 0.3, eye: glw, extra: uni ? () => { const pts = [], rr = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([Math.cos(u * 12) * 0.012, leg + 0.86 + u * 0.4, 0.72 + u * 0.2]); rr.push(0.045 * (1 - u * 0.95)); } tube(pts, rr, '#fff3b0', { emis: true, cap0: 'flat', cap1: 'none' }); } : () => {
                for (const sd of [-1, 1]) { const b = [sd * 0.07, leg + 0.84, 0.62], m = [sd * 0.24, leg + 1.1, 0.52], tp = [sd * 0.3, leg + 1.36, 0.44]; tube([b, m, tp], [0.025, 0.02, 0.012], '#fff3b0', { emis: true, cap0: 'round', cap1: 'round' });
                  for (const [p, d] of [[m, [sd * 0.2, 1, 0.5]], [m, [sd * 0.8, 0.6, -0.3]], [[(b[0] + m[0]) / 2, (b[1] + m[1]) / 2, (b[2] + m[2]) / 2], [0, 1, 0.6]], [tp, [sd * 0.5, 0.8, 0.2]]]) cone(p, d, 0.18, 0.016, '#fff3b0', { emis: true }); } } });
              if (uni) { for (let i = 0; i < 7; i++) { const u = i / 6; plate([[0, leg + 0.38 + u * 0.36, 0.34 + u * 0.24], [-0.06, leg + 0.42 + u * 0.36, 0.2 + u * 0.24], [0.06, leg + 0.3 + u * 0.36, 0.18 + u * 0.24]], 0.025, i % 2 ? '#f4a3d2' : '#a0d8ff'); }
                tail([[0, leg + 0.34, -0.54], [0, leg + 0.2, -0.76], [0, leg - 0.1, -0.86]], [0.07, 0.12, 0.05], '#f4a3d2'); }
              else { for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; cone([Math.sin(a) * 0.1, leg + 0.32, 0.46], [Math.sin(a), -0.6, 0.6], 0.16, 0.035, '#fff6d0'); }
                tail([[0, leg + 0.24, -0.54], [0, leg + 0.3, -0.62]], [0.05, 0.04], bd, { tip: (p) => ball(p[0], p[1], p[2], 0.07, '#fff3b0', { emis: true, n: 2 }) }); }
            } else if (P === 'ignivar') { // LEGEND, FLAME: a four-legged fire dragon: lava between its scales, a crown of horns, wings that burn
              const R = hexMix(bd, '#6a1a10', 0.5), lava = '#ffa23a', hot = '#ffd25a';
              legsOf(0.6, 1, 0.24, 0.11, 0.46, -0.5, {}); for (const [fx, fz, fb] of [[-0.24, 0.46, 2], [0.24, 0.46, 3], [-0.24, -0.5, 4], [0.24, -0.5, 5]]) { bone = fb; for (let i = 0; i < 3; i++) cone([fx + (i - 1) * 0.06, 0.06, fz + 0.12], [0, -0.3, 1], 0.12, 0.03, '#2a1a14'); bone = 0; }
              torso(0.32, 0.58, 1.2, -0.72, 0.62, R, '#3a1a14'); for (let i = 0; i < 6; i++) blob(-0.22, 0.56, 0.44 - i * 0.2 - 0.08, 0.22, 0.66, 0.44 - i * 0.2 + 0.08, 0.6, '#e8a03a', { n: 2 });
              for (const pth of [[[-0.3, 1.0, 0.3], [-0.32, 0.8, 0.0], [-0.3, 0.9, -0.3]], [[0.3, 1.02, 0.2], [0.32, 0.84, -0.1], [0.3, 0.96, -0.44]], [[0, 1.2, -0.2], [0.1, 1.18, -0.5]]]) tube(pth, pth.map(() => 0.025), lava, { emis: true, cap0: 'round', cap1: 'round' });
              neck([0, 1.0, 0.5], [0, 1.6, 0.98], 0.24, 0.16, R); for (let i = 0; i < 5; i++) cone([0, 1.1 + i * 0.12, 0.54 + i * 0.1], [0, 1, -0.6], 0.22, 0.05, '#2a1a14');
              lizHead(1.66, 1.12, 1.6, { horns: true, hornC: '#2a1a14', frill: 0.32, brow: '#2a1a14', glow: true, eye: hot, extra: () => { for (let i = 0; i < 5; i++) cone([(i - 2) * 0.08, 1.82, 1.0 - Math.abs(i - 2) * 0.05], [(i - 2) * 0.3, 1, -0.6], 0.26, 0.04, '#2a1a14'); ball(0, 1.56, 1.5, 0.08, hot, { emis: true, n: 2 }); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.07, 1.58, 1.46], [0, -1, 0.2], 0.08, 0.02, '#f4f0e6'); } });
              for (let i = 0; i < 8; i++) cone([0, 1.18 - i * 0.03, 0.3 - i * 0.16], [0, 1, -0.5], 0.3 - i * 0.02, 0.07, i % 2 ? lava : hot, { emis: true });
              wings(0.3, 1.14, 0.1, 1.5, { col: hexMix(lava, R, 0.4), fold: -0.4 }); for (const sd of [-1, 1]) { bone = sd < 0 ? 7 : 8; for (let i = 0; i < 5; i++) cone([sd * (0.6 + i * 0.22), 1.4 + i * 0.06, -0.1 - i * 0.05], [sd * 0.3, 1, -0.3], 0.24, 0.05, i % 2 ? lava : hot, { emis: true }); bone = 0; }
              tail([[0, 0.96, -0.7], [0.2, 0.8, -1.2], [-0.1, 0.6, -1.7], [0.1, 0.56, -2.1]], [0.2, 0.15, 0.09, 0.03], R, { tip: (p) => { for (let i = 0; i < 4; i++) cone(p, [(i - 1.5) * 0.4, 1, -0.5], 0.32, 0.07, i % 2 ? lava : hot, { emis: true }); } });
            } else if (P === 'tidekirin') { // LEGEND, TIDE: a kirin of the sea: a horse-deer with a mane of breaking waves, a coral horn, fins at its fetlocks, ripples where it steps
              const sea = hexMix(bd, '#2a7ac8', 0.4), foam = '#eaf8ff', coral = '#ff8a8a';
              legsOf(0.82, 1, 0.15, 0.065, 0.42, -0.44, { hoof: true }); for (const [fx, fz, fb] of [[-0.15, 0.42, 2], [0.15, 0.42, 3], [-0.15, -0.44, 4], [0.15, -0.44, 5]]) { bone = fb; hring(fx, 0.02, fz, 0.18, 0.015, foam, { emis: true }); hring(fx, 0.02, fz, 0.3, 0.01, foam, { emis: true }); for (const sd of [-1, 1]) plate([[fx, 0.34, fz], [fx + sd * 0.14, 0.42, fz - 0.14], [fx + sd * 0.04, 0.22, fz - 0.1]], 0.015, foam); bone = 0; }
              torso(0.24, 0.8, 1.26, -0.62, 0.52, sea, foam); for (let i = 0; i < 8; i++) { const z = 0.4 - i * 0.14; for (const sd of [-1, 1]) blob(sd * 0.22 - 0.05, 1.0, z - 0.06, sd * 0.22 + 0.05, 1.12, z + 0.06, 0.5, hexMix(sea, foam, 0.3), { n: 1 }); }
              neck([0, 1.16, 0.42], [0, 1.68, 0.7], 0.17, 0.12, sea);
              for (let i = 0; i < 9; i++) { const u = i / 8; curl([0, 1.2 + u * 0.5, 0.36 + u * 0.3], [0, 0.6, -1], 0.36 - u * 0.1, 0.05, i % 2 ? foam : hexMix(sea, foam, 0.5), [0, 0.8, 0.8]); } // a mane of waves curling over
              deerHead(1.74, 0.76, 1.2, { c: sea, muz: 0.34, eye: '#7ae8ff', glow: true, brow: hexMix(sea, '#0a1a3a', 0.5), extra: () => { const b = [0, 1.96, 0.74]; tube([b, [0, 2.2, 0.82], [0, 2.4, 0.78]], [0.04, 0.03, 0.015], coral, { cap0: 'round', cap1: 'round' }); for (const [y, sd] of [[2.12, 1], [2.24, -1], [2.32, 1]]) tube([[0, y, 0.8], [sd * 0.12, y + 0.1, 0.78]], [0.02, 0.008], coral, { cap0: 'round', cap1: 'round' }); for (const sd of [-1, 1]) tube([[sd * 0.06, 1.68, 1.1], [sd * 0.3, 1.6, 1.12], [sd * 0.46, 1.44, 1.0]], [0.012, 0.01, 0.006], foam, { cap0: 'none', cap1: 'none' }); } });
              const tp = []; for (let i = 0; i <= 8; i++) { const u = i / 8; tp.push([Math.sin(u * 5) * 0.12, 1.1 - u * 0.4 + Math.sin(u * 6) * 0.06, -0.62 - u * 0.7]); } B(6, 'tail', tp[0]); for (let k = 0; k < 3; k++) tube(tp.map((p) => [p[0] + (k - 1) * 0.05, p[1] + (k - 1) * 0.04, p[2]]), tp.map((_, i) => 0.05 * (1 - i / 9)), k === 1 ? foam : sea, { cap0: 'none', cap1: 'round', emis: k === 1 }); bone = 0;
              for (let i = 0; i < 8; i++) { const a = i * 0.8; ball(Math.cos(a) * 0.8, 1.2 + (i % 3) * 0.3, Math.sin(a) * 0.9, 0.04, foam, { emis: true, n: 1 }); }
            } else if (P === 'worldstag') { // LEGEND, BLOOM: a stag whose antlers have grown into a whole tree, in fruit, with a bird nesting in it; flowers along its back, vines up its legs
              const bark = '#6b4a2e', leaf = hexMix('#3f8a3a', ac, 0.3), fruit = '#ffd25a';
              legsOf(0.92, 1, 0.16, 0.07, 0.42, -0.46, { hoof: true }); for (const [fx, fz, fb] of [[-0.16, 0.42, 2], [0.16, 0.42, 3], [-0.16, -0.46, 4], [0.16, -0.46, 5]]) { bone = fb; tube([[fx + 0.05, 0.1, fz], [fx - 0.06, 0.34, fz + 0.04], [fx + 0.06, 0.6, fz], [fx - 0.04, 0.84, fz + 0.02]], [0.018, 0.018, 0.018, 0.014], '#3f6b2a', { cap0: 'round', cap1: 'round' }); bone = 0; }
              torso(0.27, 0.9, 1.4, -0.62, 0.52); for (let i = 0; i < 9; i++) { const z = 0.36 - i * 0.12, x = (i % 2 ? 0.08 : -0.08); ball(x, 1.38, z, 0.07, leaf, { n: 2 }); for (let p = 0; p < 5; p++) { const q = p / 5 * Math.PI * 2; ball(x + Math.cos(q) * 0.05, 1.46, z + Math.sin(q) * 0.05, 0.03, i % 3 ? '#f4a3d2' : '#fff6e0', { n: 1 }); } }
              neck([0, 1.26, 0.44], [0, 1.76, 0.66], 0.17, 0.12); deerHead(1.82, 0.72, 1.15, { muz: 0.3, eye: '#ffe08a', brow: bark, extra: () => {
                for (const sd of [-1, 1]) { const b = [sd * 0.08, 2.0, 0.66], m = [sd * 0.34, 2.4, 0.52], tp2 = [sd * 0.5, 2.86, 0.4]; tube([b, m, tp2], [0.05, 0.04, 0.03], bark, { cap0: 'round', cap1: 'round' }); for (const [p, d, l] of [[m, [sd, 0.6, -0.3], 0.4], [m, [sd * 0.2, 1, 0.5], 0.36], [[(b[0] + m[0]) / 2, (b[1] + m[1]) / 2, (b[2] + m[2]) / 2], [sd, 0.3, 0.4], 0.3], [tp2, [sd * 0.3, 1, -0.2], 0.3]]) tube([p, [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]], [0.03, 0.012], bark, { cap0: 'round', cap1: 'round' }); }
                for (const [x, y, z, r] of [[0, 3.0, 0.4, 0.42], [-0.5, 2.82, 0.44, 0.34], [0.5, 2.84, 0.4, 0.34], [-0.26, 3.2, 0.2, 0.3], [0.28, 3.18, 0.3, 0.3], [0, 2.7, 0.7, 0.26], [-0.7, 2.6, 0.3, 0.24], [0.72, 2.6, 0.28, 0.24]]) ball(x, y, z, r, leaf, { n: 3 });
                for (let i = 0; i < 9; i++) { const a = i * 0.7; ball(Math.cos(a) * 0.6, 2.7 + (i % 3) * 0.2, 0.4 + Math.sin(a) * 0.4, 0.06, fruit, { emis: true, n: 2 }); }
                ball(0.3, 3.34, 0.36, 0.08, '#c8503a', { n: 2 }); cone([0.3, 3.34, 0.44], [0, 0, 1], 0.06, 0.02, '#e8a03a'); } }); // a little bird in the crown
              tail([[0, 1.3, -0.62], [0, 1.36, -0.7]], [0.06, 0.04], bd, { tip: (p) => ball(p[0], p[1], p[2], 0.08, leaf, { n: 2 }) });
            } else if (P === 'runemammoth') { // LEGEND, STONE: a mammoth carved of standing stone, runes glowing down its flanks, tusks of crystal, moss and boulders on its back
              const R = hexMix(bd, '#7a7470', 0.5), R2 = hexMix(R, '#2a2624', 0.4), cr = '#9ae8ff';
              legsOf(0.74, 1, 0.34, 0.19, 0.5, -0.54, { hoof: true, haunch: false });
              blob(-0.56, 0.68, -0.86, 0.56, 1.74, 0.7, 0.75, R, { under: R2 }); blob(-0.5, 1.4, -0.3, 0.5, 1.96, 0.5, 0.8, R, { under: R2 });
              for (const sd of [-1, 1]) for (const pth of [[[sd * 0.56, 1.5, 0.3], [sd * 0.57, 1.3, 0.3], [sd * 0.57, 1.3, 0.1]], [[sd * 0.57, 1.2, -0.1], [sd * 0.57, 1.0, -0.2], [sd * 0.57, 1.2, -0.3]], [[sd * 0.56, 1.5, -0.5], [sd * 0.56, 1.1, -0.5]], [[sd * 0.56, 1.36, -0.4], [sd * 0.56, 1.36, -0.62]]]) tube(pth, pth.map(() => 0.025), cr, { emis: true, cap0: 'round', cap1: 'round' });
              for (const [x, z, r] of [[0.2, -0.3, 0.24], [-0.24, -0.5, 0.2], [0.0, 0.0, 0.18]]) blob(x - r, 1.84, z - r, x + r, 1.84 + r * 1.2, z + r, 0.4, R2, { n: 2 }); for (let i = 0; i < 6; i++) ball(Math.cos(i * 1.7) * 0.36, 1.86, -0.3 + Math.sin(i * 1.7) * 0.4, 0.12, '#5f8a3a', { n: 2 });
              H(1.5, 0.7); blob(-0.38, 1.16, 0.46, 0.38, 1.96, 0.96, 0.8, R, { under: R2 });
              for (const sd of [-1, 1]) { blob(sd > 0 ? 0.3 : -0.78, 1.16, 0.44, sd > 0 ? 0.78 : -0.3, 1.86, 0.58, 1, R2, { n: 2 }); tube([[sd * 0.62, 1.74, 0.59], [sd * 0.7, 1.5, 0.59], [sd * 0.6, 1.3, 0.58]], [0.015, 0.015, 0.015], cr, { emis: true, cap0: 'round', cap1: 'round' }); }
              const tr = []; for (let i = 0; i <= 8; i++) { const u = i / 8; tr.push([0, 1.34 - u * 1.0 + (u > 0.75 ? (u - 0.75) * 1.4 : 0), 0.96 + u * 0.24 - (u > 0.75 ? (u - 0.75) * 0.8 : 0)]); } tube(tr, tr.map((_, i) => 0.13 * (1 - i / 12)), R, { cap0: 'none', cap1: 'round', shade: (p, nx, ny, nz, t) => U.hexToRgb(Math.floor(t * 16) % 2 ? R2 : R) });
              for (const sd of [-1, 1]) { const pts = [], rr = []; for (let i = 0; i <= 10; i++) { const u = i / 10, q = u * Math.PI * 0.95; pts.push([sd * (0.22 + u * 0.2 - u * u * 0.14), 1.3 - Math.sin(q) * 0.52 + u * 0.1, 0.9 + Math.sin(q * 0.75) * 0.6]); rr.push(0.085 * (1 - u * 0.85)); } tube(pts, rr, cr, { emis: true, cap0: 'flat', cap1: 'round' }); } // tusks that sweep down, out and up again
              look(0.3, 1.62, 0.86, 0.06, { brow: R2, col: cr, glow: true }); bone = 0;
              tail([[0, 1.5, -0.86], [0, 1.24, -1.0]], [0.06, 0.04], R, { tip: (p) => cone(p, [0, -1, -0.2], 0.16, 0.06, R2) });
            } else if (P === 'stormgriffin') { // LEGEND, GALE: a griffin: the head, chest, wings and fore-talons of a storm eagle, the hindquarters of a lion
              const white = '#f6f8fa', gold = hexMix(bd, '#c8a060', 0.5), beakC = '#e8c23a', cloud = '#e8eef6';
              legsOf(0.66, 1, 0.18, 0.09, 0.42, -0.5, {}); for (const [fx, fz, fb] of [[-0.18, 0.42, 2], [0.18, 0.42, 3]]) { bone = fb; for (const a of [-0.5, 0, 0.5]) tube([[fx, 0.1, fz], [fx + a * 0.12, 0.03, fz + 0.2]], [0.035, 0.02], beakC, { cap0: 'round', cap1: 'round' }); for (const a of [-0.5, 0, 0.5]) cone([fx + a * 0.12, 0.03, fz + 0.2], [0, -0.4, 1], 0.08, 0.02, '#2a2420'); bone = 0; }
              torso(0.28, 0.66, 1.22, -0.66, 0.5, gold, hexMix(gold, '#ffffff', 0.4)); hairs(0, 1.1, 0.46, 0.28, 0.24, 0.2, 26, 0.18, 0.05, [white, '#e8ecf0'], true);
              neck([0, 1.14, 0.44], [0, 1.6, 0.66], 0.2, 0.15, white); H(1.66, 0.6); ball(0, 1.74, 0.7, 0.22, white, { n: 3 }); blob(-0.07, 1.62, 0.84, 0.07, 1.78, 1.04, 0.7, beakC, { tap: [1, 0.7] }); curl([0, 1.74, 1.02], [0, -0.3, 1], 0.12, 0.05, beakC, [0, -1.6, 0]);
              look(0.13, 1.8, 0.84, 0.05, { brow: '#c8ccd4', col: '#ffcf5a' }); for (let i = 0; i < 6; i++) curl([(i - 2.5) * 0.04, 1.9, 0.62 - i * 0.03], [(i - 2.5) * 0.4, 1, -1], 0.4, 0.03, i % 2 ? white : '#7ac8ff', [0, -0.4, -0.6]); bone = 0;
              for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.24, 1.2, 0.2], { side: sd, fold: -0.3 }); for (let i = 0; i < 9; i++) { const u = i / 8, b0 = [sd * (0.24 + u * 0.7), 1.24 + u * 0.7, 0.2 - u * 0.2], len = 0.5 + u * 0.4; plate([[b0[0] - sd * 0.06, b0[1], b0[2]], [b0[0] + sd * 0.2 * u, b0[1] - len, b0[2] - 0.3], [b0[0] + sd * (0.1 + 0.2 * u), b0[1] - len * 0.9, b0[2] - 0.28], [b0[0] + sd * 0.06, b0[1], b0[2]]], 0.015, i % 2 ? white : gold); } tube([[sd * 0.24, 1.2, 0.2], [sd * 0.6, 1.6, 0.1], [sd * 0.94, 1.94, 0.0]], [0.06, 0.05, 0.04], white, { cap0: 'round', cap1: 'round' }); plate([[sd * 0.24, 1.22, 0.16], [sd * 0.94, 1.94, -0.02], [sd * 1.1, 1.1, -0.3], [sd * 0.7, 0.86, -0.3], [sd * 0.3, 0.84, -0.2]], 0.02, gold); for (let i = 0; i < 3; i++) ball(sd * (0.9 + i * 0.12), 1.96 + (i % 2) * 0.08, -0.1, 0.12 - i * 0.02, cloud, { n: 2 }); bone = 0; }
              tail([[0, 1.1, -0.66], [0, 0.8, -0.96], [0, 0.76, -1.3]], [0.05, 0.04, 0.035], gold, { tip: (p) => { for (let i = 0; i < 5; i++) cone(p, [(i - 2) * 0.3, 0.2, -1], 0.3, 0.05, i % 2 ? white : '#7ac8ff'); } });
            } else if (P === 'aurorasabre') { // LEGEND, FROST: a sabretooth of ice: fangs of crystal down to its chest, the aurora rippling down its stripes, a crown of frost
              const white = '#eef6ff', aur = ['#7ae8c8', '#7ab8f8', '#b88af8', '#f88ad8'], ice = '#9ad8ff';
              legsOf(0.62, 1, 0.2, 0.11, 0.44, -0.46, {}); torso(0.3, 0.58, 1.14, -0.62, 0.56, white, '#d8e8f4');
              for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { const z = 0.36 - i * 0.18; tube([[sd * 0.24, 1.08, z], [sd * 0.31, 0.88, z - 0.04], [sd * 0.29, 0.7, z - 0.02]], [0.03, 0.03, 0.02], aur[i % 4], { emis: true, cap0: 'round', cap1: 'round' }); }
              hairs(0, 1.0, 0.5, 0.3, 0.22, 0.18, 20, 0.2, 0.05, [white, ice], true);
              neck([0, 1.0, 0.5], [0, 1.2, 0.68], 0.22, 0.2, white);
              catHead(1.3, 0.82, 1.5, { c: white, brow: '#a8c0d8', eye: ice, glow: true, ear: 0.12, extra: () => { for (const sd of [-1, 1]) cone([sd * 0.07, 1.16, 1.02], [sd * 0.05, -1, 0.15], 0.46, 0.05, ice, { emis: true, segs: 6 }); for (let i = 0; i < 7; i++) cone([(i - 3) * 0.07, 1.52, 0.76 - Math.abs(i - 3) * 0.04], [(i - 3) * 0.2, 1, -0.3], 0.18 + (i === 3) * 0.14, 0.035, ice, { emis: true, segs: 4 }); } });
              tail([[0, 1.0, -0.62], [0, 0.9, -0.8]], [0.07, 0.05], white, { tip: (p) => cone(p, [0, 0.4, -1], 0.24, 0.06, ice, { emis: true, segs: 4 }) });
              for (let i = 0; i < 6; i++) { const a = i * 1.05; ball(Math.cos(a) * 0.8, 1.0 + (i % 3) * 0.3, Math.sin(a) * 0.8, 0.035, '#ffffff', { emis: true, n: 1 }); }
            } else if (P === 'raiju') { // LEGEND, SPARK: the thunder beast: a wolf of storm, a cloud for a mane split by lightning, its paws throwing sparks, a tail of forked bolts
              const storm = hexMix(bd, '#3a3e58', 0.6), cloud = '#5a6078', bolt = '#ffe45a';
              legsOf(0.62, 1, 0.16, 0.08, 0.42, -0.44, {}); for (const [fx, fz, fb] of [[-0.16, 0.42, 2], [0.16, 0.42, 3], [-0.16, -0.44, 4], [0.16, -0.44, 5]]) { bone = fb; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; tube([[fx, 0.06, fz], [fx + Math.cos(a) * 0.12, 0.1, fz + Math.sin(a) * 0.12], [fx + Math.cos(a + 0.4) * 0.2, 0.04, fz + Math.sin(a + 0.4) * 0.2]], [0.012, 0.01, 0.006], bolt, { emis: true, cap0: 'round', cap1: 'round' }); } bone = 0; }
              torso(0.24, 0.62, 1.06, -0.58, 0.5, storm, hexMix(storm, '#ffffff', 0.2));
              for (let i = 0; i < 12; i++) { const u = i / 11; ball((i % 2 ? 0.1 : -0.1), 1.06 + Math.sin(u * Math.PI) * 0.3 + (i % 3) * 0.04, 0.6 - u * 1.0, 0.2 - u * 0.06, i % 3 ? cloud : '#6a7088', { n: 2 }); }
              for (let i = 0; i < 4; i++) { const z = 0.5 - i * 0.28; plate([[0, 1.3, z], [0.06, 1.12, z - 0.06], [0.02, 1.14, z - 0.08], [0.08, 0.92, z - 0.16]], 0.02, bolt, { emis: true }); }
              neck([0, 0.96, 0.44], [0, 1.18, 0.64], 0.16, 0.14, storm);
              canHead(1.24, 0.72, 1.3, { c: storm, muzC: hexMix(storm, '#ffffff', 0.2), muz: 0.26, ear: 0.3, eye: bolt, glow: true, brow: '#1a1e2a', extra: () => { for (const sd of [-1, 1]) plate([[sd * 0.12, 1.4, 0.64], [sd * 0.22, 1.56, 0.62], [sd * 0.14, 1.54, 0.62], [sd * 0.26, 1.74, 0.58]], 0.02, bolt, { emis: true }); } });
              B(6, 'tail', [0, 0.96, -0.58]); for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.5; tube([[0, 0.96, -0.58], [Math.sin(a) * 0.16, 1.16, -0.74], [Math.sin(a) * 0.08, 1.1, -0.86], [Math.sin(a) * 0.3, 1.36, -1.04]], [0.04, 0.035, 0.03, 0.01], bolt, { emis: true, cap0: 'none', cap1: 'round' }); } bone = 0;
            } else if (P === 'chimera') { // LEGEND, VOID: the eclipse chimera: a lion of shadow, a goat's head rising from its back, a serpent for a tail, small bat wings
              const black = hexMix(bd, '#1a1620', 0.6), glow2 = glw;
              legsOf(0.6, 1, 0.2, 0.1, 0.44, -0.48, {}); torso(0.3, 0.58, 1.12, -0.62, 0.54, black, hexMix(black, ac, 0.2));
              neck([0, 1.0, 0.46], [0, 1.2, 0.66], 0.22, 0.2, black);
              for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; cone([Math.cos(a) * 0.24, 1.3 + Math.sin(a) * 0.24, 0.66], [Math.cos(a), Math.sin(a), -0.5], 0.36, 0.08, i % 2 ? ac : hexMix(black, ac, 0.4), { emis: i % 2 === 1 }); }
              catHead(1.3, 0.84, 1.4, { c: black, brow: '#0a0810', eye: glow2, glow: true, ear: 0.1, extra: () => { for (const sd of [-1, 1]) cone([sd * 0.07, 1.16, 1.04], [0, -1, 0.1], 0.14, 0.025, '#f4f0e6'); } });
              const gb = [0.12, 1.12, -0.1]; tube([gb, [0.16, 1.42, 0.0], [0.16, 1.6, 0.06]], [0.1, 0.08, 0.07], hexMix(black, '#3a3440', 0.5), { cap0: 'none', cap1: 'round' }); // the goat rises from its back
              blob(0.06, 1.52, -0.02, 0.26, 1.72, 0.28, 1, hexMix(black, '#3a3440', 0.5)); for (const sd of [-1, 1]) { const pts = []; for (let j = 0; j <= 10; j++) { const q = j / 10 * 4.6, r = 0.14 * (1 - j / 14); pts.push([0.16 + sd * (0.06 + j * 0.02), 1.7 + Math.sin(q) * r, 0.08 - Math.cos(q) * r]); } tube(pts, pts.map((_, j) => 0.04 * (1 - j / 12)), '#c8c0b0', { cap0: 'round', cap1: 'round' }); }
              for (const sd of [-1, 1]) { blob(0.16 + sd * 0.06 - 0.03, 1.64, 0.22, 0.16 + sd * 0.06 + 0.03, 1.68, 0.27, 0.6, glow2, { emis: true, n: 1 }); } tube([[0.12, 1.5, 0.22], [0.16, 1.4, 0.26], [0.2, 1.5, 0.22]], [0.015, 0.015, 0.015], '#c8c0b0', { cap0: 'round', cap1: 'round' });
              wings(0.26, 1.08, 0.0, 0.7, { col: hexMix(black, ac, 0.3), fold: -0.6 });
              const tp = []; for (let i = 0; i <= 10; i++) { const u = i / 10; tp.push([Math.sin(u * 5) * 0.16, 1.0 + Math.sin(u * 3.2) * 0.4, -0.62 - u * 0.8]); } B(6, 'tail', tp[0]); tube(tp, tp.map((_, i) => 0.08 * (1 - i * 0.04)), hexMix(black, '#2a5a3a', 0.5), { cap0: 'none', cap1: 'none', shade: (p, nx, ny, nz, t) => U.hexToRgb(Math.floor(t * 12) % 2 ? hexMix(black, '#2a5a3a', 0.5) : ac) });
              const sh = tp[10]; blob(sh[0] - 0.08, sh[1] - 0.06, sh[2] - 0.2, sh[0] + 0.08, sh[1] + 0.06, sh[2] + 0.04, 0.9, hexMix(black, '#2a5a3a', 0.5)); for (const sd of [-1, 1]) ball(sh[0] + sd * 0.05, sh[1] + 0.04, sh[2] - 0.12, 0.022, glow2, { emis: true, n: 1 }); plate([[sh[0] - 0.01, sh[1] - 0.02, sh[2] - 0.2], [sh[0] + 0.01, sh[1] - 0.02, sh[2] - 0.2], [sh[0] + 0.03, sh[1] - 0.03, sh[2] - 0.32], [sh[0] - 0.03, sh[1] - 0.03, sh[2] - 0.32]], 0.008, '#d83a4a'); bone = 0;
            } else if (P === 'pegasus') { // LEGEND, LIGHT: the star pegasus: white as moonlight, a mane and tail of falling stars, great feathered wings raised, stars circling it
              const white = '#fbfaf6', gold = '#ffd25a';
              legsOf(0.84, 1, 0.15, 0.075, 0.42, -0.46, { hoof: true }); for (const [fx, fz, fb] of [[-0.15, 0.42, 2], [0.15, 0.42, 3], [-0.15, -0.46, 4], [0.15, -0.46, 5]]) { bone = fb; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; cone([fx + Math.cos(a) * 0.06, 0.24, fz + Math.sin(a) * 0.06], [Math.cos(a) * 0.5, -1, Math.sin(a) * 0.5], 0.12, 0.035, gold, { emis: true }); } bone = 0; }
              torso(0.26, 0.82, 1.3, -0.62, 0.54, white, '#f2eee6'); neck([0, 1.2, 0.44], [0, 1.76, 0.72], 0.19, 0.14, white);
              for (let i = 0; i < 9; i++) { const u = i / 8; plate([[0, 1.26 + u * 0.5, 0.36 + u * 0.32], [-0.06, 1.34 + u * 0.5, 0.18 + u * 0.32], [0.06, 1.22 + u * 0.5, 0.16 + u * 0.32]], 0.025, i % 2 ? gold : '#fff3c0', { emis: true }); ball(0, 1.3 + u * 0.5, 0.16 + u * 0.32, 0.025, '#ffffff', { emis: true, n: 1 }); }
              deerHead(1.82, 0.78, 1.3, { c: white, muz: 0.4, eye: '#7ab8f8', brow: '#d8d4cc', extra: () => { ring(0, 2.14, 0.72, 0.16, 0.06, 0.02, gold, { emis: true }); for (const sd of [-1, 1]) plate([[sd * 0.08, 1.96, 0.72], [sd * 0.14, 2.0, 0.7], [sd * 0.1, 2.14, 0.68]], 0.02, white); } });
              for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.24, 1.24, 0.24], { side: sd, fold: -0.2 }); tube([[sd * 0.24, 1.24, 0.24], [sd * 0.6, 1.74, 0.14], [sd * 0.9, 2.2, 0.0]], [0.06, 0.05, 0.035], white, { cap0: 'round', cap1: 'round' }); plate([[sd * 0.24, 1.26, 0.2], [sd * 0.9, 2.2, -0.02], [sd * 1.12, 1.2, -0.34], [sd * 0.7, 0.9, -0.34], [sd * 0.3, 0.86, -0.22]], 0.02, '#f2eee6'); for (let i = 0; i < 11; i++) { const u = i / 10, b0 = [sd * (0.28 + u * 0.62), 1.3 + u * 0.88, 0.22 - u * 0.22], len = 0.5 + u * 0.5; plate([[b0[0] - sd * 0.06, b0[1], b0[2]], [b0[0] + sd * 0.24 * u, b0[1] - len, b0[2] - 0.34], [b0[0] + sd * (0.12 + 0.24 * u), b0[1] - len * 0.9, b0[2] - 0.3], [b0[0] + sd * 0.06, b0[1], b0[2]]], 0.015, i % 3 === 2 ? '#fff3c0' : white, { emis: i % 3 === 2 }); } bone = 0; }
              const tp = []; for (let i = 0; i <= 8; i++) { const u = i / 8; tp.push([Math.sin(u * 4) * 0.1, 1.24 - u * 0.5, -0.62 - u * 0.6]); } B(6, 'tail', tp[0]); for (let k = 0; k < 3; k++) tube(tp.map(p => [p[0] + (k - 1) * 0.05, p[1], p[2]]), tp.map((_, i) => 0.05 * (1 - i / 9)), k === 1 ? gold : '#fff3c0', { cap0: 'none', cap1: 'round', emis: true }); bone = 0;
              const star5 = (cx, cy, cz, R) => { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? R * 0.45 : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, cz]); } for (let i = 0; i < 10; i++) plate([[cx, cy, cz + 0.01], pts[i], pts[(i + 1) % 10]], 0.01, gold, { emis: true }); };
              for (let i = 0; i < 7; i++) { const a = i * 0.9; star5(Math.cos(a) * 1.1, 1.3 + (i % 3) * 0.4, Math.sin(a) * 0.9, 0.07); }
            } else if (P === 'sunlion') { // LIGHT 3: the corona has come down to earth as a lion whose mane is the sun's rays
              legsOf(0.56, 1, 0.16, 0.09, 0.38, -0.4, {});
              torso(0.25, 0.54, 0.96, -0.58, 0.5);
              neck([0, 0.86, 0.42], [0, 1.0, 0.6], 0.2, 0.17);
              for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cone([Math.cos(a) * 0.2, 1.06 + Math.sin(a) * 0.2, 0.6], [Math.cos(a), Math.sin(a), -0.35], i % 2 ? 0.3 : 0.42, 0.08, i % 2 ? ac : '#ffd25a', { emis: true }); }
              catHead(1.06, 0.76, 1.25, { brow: dk, ear: 0.12, eye: '#ffd25a' });
              tail([[0, 0.86, -0.58], [0, 0.6, -0.84], [0, 0.66, -1.1]], [0.06, 0.05, 0.04], bd, { tip: (p) => { ball(p[0], p[1], p[2], 0.1, '#ffd25a', { emis: true, n: 2 }); } });
            }
          } else if (arch === 'steed') {
            // STEED: the Kin you ride, drawn as a real horse. A foal is all legs, a big head and a fuzzy stub of a mane; a colt is
            // sleek, with a flowing mane and tail; a warhorse is broad in the chest, feathered at the hoof, wears a face-plate and
            // carries its element in full (a burning mane, frost on the fetlocks, a halo, wings on a wind horse).
            const leg = [0.66, 0.7, 0.78][t], L = [0.72, 0.92, 1.0][t], hs = [1.3, 1.05, 1.0][t];
            const maneC = el === 'Flame' ? C.accent : el === 'Frost' ? glw : hexMix(C.dark, C.accent, 0.35);
            blob(-0.27 * bulk, leg - 0.02, -0.56 * L, 0.27 * bulk, leg + [0.36, 0.44, 0.5][t], 0.5 * L, 1, C.body, { under: C.belly, tap: [0.95, 1] }); // the barrel
            if (t >= 1) blob(-0.3 * bulk, leg + 0.04, 0.1, 0.3 * bulk, leg + 0.5 + 0.04 * t, 0.56 * L, 1, C.body, { under: C.belly }); // the chest
            markings(-0.26, leg, -0.54 * L, 0.26, leg + 0.42, 0.48 * L);
            const nb = [0, leg + 0.36, 0.44 * L], ht = [0, leg + [0.86, 0.96, 1.06][t], 0.7 * L];
            tube([nb, [0, (nb[1] + ht[1]) / 2, (nb[2] + ht[2]) / 2 + 0.03], ht], [[0.16, 0.2, 0.23][t], 0.15, 0.12], C.body, { cap0: 'none', cap1: 'round' }); // a long, arched neck
            const mn = t === 0 ? 4 : 7; for (let i = 0; i < mn; i++) { const u = i / (mn - 1); const p0 = [0, nb[1] + 0.12 + (ht[1] - nb[1]) * u, nb[2] - 0.1 + (ht[2] - nb[2]) * u]; plate([[0, p0[1], p0[2] + 0.04], [-0.05, p0[1] + (t === 0 ? 0.06 : 0.12), p0[2] - (t === 0 ? 0.06 : 0.16)], [0.05, p0[1] + (t === 0 ? 0.03 : 0.06), p0[2] - (t === 0 ? 0.08 : 0.2)]], 0.025, maneC, { emis: el === 'Flame' && t === 2 }); } // the mane
            B(1, 'head', ht); const hy = ht[1], hz = ht[2];
            blob(-0.15 * hs, hy - 0.06, hz - 0.08, 0.15 * hs, hy + 0.22 * hs, hz + 0.2, 1, C.body, { under: C.belly });
            blob(-0.11 * hs, hy - 0.16 * hs, hz + 0.08, 0.11 * hs, hy + 0.08 * hs, hz + (0.4 + 0.08 * t) * hs, 0.9, hexMix(C.body, C.belly, 0.35), { tap: [0.85, 0.75] }); // the long horse's face
            for (const sd of [-1, 1]) ball(sd * 0.05 * hs, hy - 0.06 * hs, hz + (0.4 + 0.08 * t) * hs, 0.022, C.dark, { n: 1 }); // nostrils
            look(0.12 * hs, hy + 0.1 * hs, hz + 0.1, [0.09, 0.07, 0.062][t] * hs, { brow: t === 2 ? C.dark : null });
            for (const sd of [-1, 1]) plate([[sd * 0.06 * hs, hy + 0.18 * hs, hz], [sd * 0.14 * hs, hy + 0.2 * hs, hz - 0.02], [sd * 0.1 * hs, hy + 0.38 * hs, hz - 0.04]], 0.025, C.body, { edge: C.belly }); // ears
            if (t >= 1) plate([[0, hy + 0.2 * hs, hz + 0.04], [-0.04, hy + 0.34 * hs, hz - 0.04], [0.04, hy + 0.3 * hs, hz - 0.06]], 0.02, maneC); // a forelock
            if (t === 2) { plate([[-0.1, hy + 0.12, hz + 0.14], [0.1, hy + 0.12, hz + 0.14], [0.08, hy - 0.08, hz + 0.4], [-0.08, hy - 0.08, hz + 0.4]], 0.025, hexMix(C.dark, '#c9c4b8', 0.4), { edge: C.accent }); cone([0, hy + 0.14, hz + 0.16], [0, 0.6, 0.6], 0.16, 0.035, C.accent); } // the war face-plate and its spike
            bone = 0; legsOf(leg, L, 0.15 * bulk, [0.06, 0.075, 0.09][t], 0.36 * L, -0.42 * L, { hoof: true, haunch: t >= 1 });
            if (t === 2) for (const [fx, fz, fb] of [[-0.15, 0.36 * L, 2], [0.15, 0.36 * L, 3], [-0.15, -0.42 * L, 4], [0.15, -0.42 * L, 5]]) { bone = fb; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; cone([fx + Math.cos(a) * 0.06, 0.24, fz + Math.sin(a) * 0.06], [Math.cos(a) * 0.5, -1, Math.sin(a) * 0.5], 0.12, 0.035, el === 'Frost' ? glw : maneC, { emis: el === 'Frost' || el === 'Flame' }); } bone = 0; } // feathered fetlocks
            if (t === 2) for (const sd of [-1, 1]) plate([[sd * 0.28, leg + 0.4, 0.4 * L], [sd * 0.3, leg + 0.1, 0.32 * L], [sd * 0.3, leg + 0.06, -0.3 * L], [sd * 0.28, leg + 0.38, -0.36 * L]], 0.02, hexMix(C.accent, C.dark, 0.3), { edge: C.accent }); // barding
            B(6, 'tail', [0, leg + 0.36, -0.56 * L]); const tl = [0, leg - [0.06, 0.18, 0.28][t], -(0.72 + 0.14 * t) * L];
            tube([[0, leg + 0.36, -0.56 * L], [0, leg + 0.3, -(0.66 + 0.06 * t) * L], tl], [0.07, [0.07, 0.11, 0.14][t], 0.04], maneC, { cap0: 'none', cap1: 'round', emis: el === 'Flame' && t === 2 }); bone = 0; // the tail: a tuft, then a flowing switch
            infuse({ head: [0, hy + 0.3 * hs, hz], hs, neck: [0, nb[1] + 0.1, nb[2] + 0.12], back: [leg + [0.36, 0.44, 0.5][t], -0.44 * L, 0.3 * L], tail: tl, jaw: [0, hy - 0.1 * hs, hz + 0.34 * hs], feet: [[-0.15, 0.36 * L, 2], [0.15, 0.36 * L, 3], [-0.15, -0.42 * L, 4], [0.15, -0.42 * L, 5]] });
          } else if (arch === 'bulwark') {
            // BULWARK: born a soft, round pup in banded scales; grows into a long scaled hunter; ends as a walking fortress,
            // overlapping plates in ridges, a shield crest on its head and a mace at the end of its tail.
            const leg = [0.26, 0.34, 0.46][t], L = [0.8, 1.06, 1.22][t], plateC = el === 'Frost' ? glw : el === 'Flame' ? '#3a2a26' : hexMix(C.dark, C.body, 0.35);
            blob(-0.36 * bulk, leg - 0.04, -0.56 * L, 0.36 * bulk, leg + [0.56, 0.48, 0.56][t], 0.56 * L, 1, C.body, { under: C.belly, bulge: 0.08 });
            const rows = [3, 5, 6][t]; for (let i = 0; i < rows; i++) { const z = 0.42 * L - i * (0.9 * L / (rows - 1)); const w = (0.36 + 0.04 * t) * bulk * (1 - Math.abs(i - rows / 2) * 0.06);
              blob(-w, leg + 0.18, z - 0.13, w, leg + [0.6, 0.54, 0.66][t] + 0.02, z + 0.11, 0.8, plateC, { n: 2 }); if (el === 'Flame' && i) for (const sx of [-0.5, 0, 0.5]) ball(sx * w, leg + [0.6, 0.54, 0.66][t] - 0.02, z + 0.12, 0.04, glw, { emis: true, n: 1 }); // lava glowing between the plates
              if (t === 2) cone([0, leg + 0.66, z], [0, 1, -0.3], 0.18, 0.06, plateC); } // overlapping plates, and a spiked ridge on the adult
            B(1, 'head', [0, leg + 0.26, 0.56 * L]); const hy = leg + 0.18, hz = 0.56 * L; const hs = [1.25, 1, 0.95][t];
            blob(-0.22 * hs, hy - 0.06, hz - 0.08, 0.22 * hs, hy + 0.3 * hs, hz + 0.28, 1, C.body, { under: C.belly });
            blob(-0.1 * hs, hy - 0.04, hz + 0.18, 0.1 * hs, hy + 0.12 * hs, hz + 0.32 + 0.14 * t, 0.9, hexMix(C.body, C.belly, 0.4), { tap: [0.7, 0.8] }); ball(0, hy + 0.08 * hs, hz + 0.34 + 0.14 * t, 0.035, C.dark, { n: 2 });
            look(0.12 * hs, hy + 0.17 * hs, hz + 0.18, [0.1, 0.08, 0.068][t] * hs, { brow: t === 2 ? plateC : null });
            if (t === 0) for (const sd of [-1, 1]) plate([[sd * 0.1, hy + 0.24 * hs, hz], [sd * 0.3, hy + 0.36 * hs, hz - 0.06], [sd * 0.18, hy + 0.42 * hs, hz - 0.02]], 0.03, C.body, { edge: C.belly }); // a pup's big ears
            if (t === 2) plate([[-0.2, hy + 0.2, hz + 0.14], [0.2, hy + 0.2, hz + 0.14], [0.26, hy + 0.5, hz - 0.08], [0, hy + 0.62, hz - 0.12], [-0.26, hy + 0.5, hz - 0.08]], 0.04, plateC, { edge: C.accent }); // the shield crest
            bone = 0; legsOf(leg, L, 0.24 * bulk, [0.09, 0.1, 0.13][t], 0.38 * L, -0.38 * L);
            B(6, 'tail', [0, leg + 0.18, -0.56 * L]); const tl = [0, leg + 0.06 + 0.04 * t, -(0.86 + 0.14 * t) * L];
            tube([[0, leg + 0.18, -0.56 * L], [0, leg + 0.1, -0.72 * L], tl], [0.12, 0.09, 0.06], C.body, { cap0: 'none', cap1: 'round' }); for (let i = 0; i < 2 + t; i++) ring(0, leg + 0.15 - i * 0.03, -(0.62 + i * 0.1) * L, 0.1 - i * 0.012, 0.1 - i * 0.012, 0.025, plateC);
            if (t === 2) { bone = 6; ball(tl[0], tl[1], tl[2], 0.15, plateC, { n: 2 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cone([tl[0], tl[1], tl[2]], [Math.cos(a), Math.sin(a), -0.3], 0.22, 0.05, plateC); } } // the mace
            bone = 0;
            infuse({ head: [0, hy + 0.32 * hs, hz + 0.06], hs, neck: [0, leg + 0.36, 0.46 * L], back: [leg + 0.6, -0.4 * L, 0.36 * L], tail: tl, jaw: [0, hy + 0.04, hz + 0.3], feet: [[-0.24, 0.38 * L, 2], [0.24, 0.38 * L, 3], [-0.24, -0.38 * L, 4], [0.24, -0.38 * L, 5]] });
          } else if (arch === 'lanternstag') {
            // LANTERNSTAG: a spotted fawn with glowing antler buds; a slender stag with lanterns hung in branching antlers; an elk-king
            // with a flowing mane, heavy shoulders, glowing hooves and a crown of lanterns.
            const leg = [0.5, 0.72, 0.86][t], L = [0.74, 0.92, 1.04][t];
            blob(-0.25 * bulk, leg - 0.02, -0.5 * L, 0.25 * bulk, leg + 0.42, 0.5 * L, 1, C.body, { under: C.belly });
            if (t === 2) blob(-0.3 * bulk, leg + 0.06, 0.04, 0.3 * bulk, leg + 0.56, 0.56 * L, 1, C.body, { under: C.belly }); // heavy shoulders
            if (t === 0) for (let i = 0; i < 6; i++) ball(((i * 37) % 10 / 10 - 0.5) * 0.4, leg + 0.36 + (i % 2) * 0.03, -0.4 * L + i * 0.14 * L, 0.035, '#fff8ea', { n: 1 }); // fawn spots
            const nb = [0, leg + 0.34, 0.42 * L], ht = [0, leg + [0.62, 0.8, 0.92][t], 0.62 * L];
            tube([nb, [0, (nb[1] + ht[1]) / 2, (nb[2] + ht[2]) / 2 + 0.02], ht], [[0.15, 0.17, 0.2][t], 0.13, 0.12], C.body, { cap0: 'none', cap1: 'round' });
            if (t === 2) for (let i = 0; i < 6; i++) { const u = i / 5; plate([[0, nb[1] + 0.1 + (ht[1] - nb[1]) * u, nb[2] - 0.08 + (ht[2] - nb[2]) * u], [-0.05, nb[1] + 0.02 + (ht[1] - nb[1]) * u, nb[2] - 0.3 + (ht[2] - nb[2]) * u], [0.05, nb[1] - 0.04 + (ht[1] - nb[1]) * u, nb[2] - 0.26 + (ht[2] - nb[2]) * u]], 0.025, hexMix(C.body, C.dark, 0.35)); } // a flowing mane
            B(1, 'head', ht); const hy = ht[1], hz = ht[2]; const hs = [1.25, 1, 0.95][t];
            blob(-0.17 * hs, hy - 0.04, hz - 0.08, 0.17 * hs, hy + 0.26 * hs, hz + 0.24, 1, C.body, { under: C.belly });
            blob(-0.1 * hs, hy - 0.02, hz + 0.16, 0.1 * hs, hy + 0.14 * hs, hz + 0.4 + 0.06 * t, 0.9, hexMix(C.body, C.belly, 0.5), { tap: [0.8, 0.85] }); ball(0, hy + 0.11 * hs, hz + 0.42 + 0.06 * t, 0.035, C.dark, { n: 2 });
            look(0.11 * hs, hy + 0.15 * hs, hz + 0.16, [0.09, 0.072, 0.062][t] * hs, { brow: t === 2 ? C.dark : null });
            for (const sd of [-1, 1]) { plate([[sd * 0.12 * hs, hy + 0.2 * hs, hz], [sd * (0.34 + 0.06 * (t === 0)) * hs, hy + 0.3 * hs, hz - 0.08], [sd * 0.18 * hs, hy + 0.3 * hs, hz + 0.02]], 0.025, C.body, { edge: C.belly });
              const ab = [sd * 0.08, hy + 0.26 * hs, hz + 0.02];
              if (t === 0) { cone(ab, [sd * 0.3, 1, -0.1], 0.1, 0.035, C.dark); ball(ab[0] + sd * 0.04, ab[1] + 0.12, ab[2] - 0.01, 0.045, glw, { emis: true, n: 2 }); }
              else { const H = 0.48 + 0.22 * (t - 1); const main = [[ab[0], ab[1], ab[2]], [ab[0] + sd * 0.14, ab[1] + H * 0.5, ab[2] - 0.06], [ab[0] + sd * 0.24, ab[1] + H, ab[2] - 0.14]]; tube(main, [0.035, 0.028, 0.012], C.dark, { cap0: 'none', cap1: 'round' }); const tips = [main[2]];
                for (let k = 0; k < 2 + 2 * (t - 1); k++) { const u = 0.3 + k * (0.6 / (1 + 2 * (t - 1))); const b0 = [ab[0] + sd * 0.24 * u, ab[1] + H * u, ab[2] - 0.14 * u]; const e = [b0[0] + sd * (0.12 + 0.05 * (k % 2)), b0[1] + 0.06, b0[2] + (k % 2 ? 0.12 : -0.14)]; tube([b0, e], [0.022, 0.01], C.dark, { cap0: 'none', cap1: 'round' }); tips.push(e); }
                for (const tp of tips) { tube([tp, [tp[0], tp[1] - 0.08, tp[2]]], [0.006, 0.006], C.dark, { cap0: 'none', cap1: 'none' }); ball(tp[0], tp[1] - 0.13, tp[2], 0.05 + 0.01 * t, glw, { emis: true, n: 2 }); } } }
            bone = 0; legsOf(leg, L, 0.17 * bulk, [0.07, 0.085, 0.1][t], 0.36 * L, -0.38 * L, { hoof: true, haunch: false });
            if (t === 2) for (const [fx, fz] of [[-0.17, 0.36 * L], [0.17, 0.36 * L], [-0.17, -0.38 * L], [0.17, -0.38 * L]]) ring(fx, 0.14, fz, 0.08, 0.08, 0.02, glw, { emis: true }); // glowing hooves
            B(6, 'tail', [0, leg + 0.36, -0.5 * L]); const tl = [0, leg + 0.44 - 0.1 * t, -(0.62 + 0.14 * t) * L];
            tube([[0, leg + 0.36, -0.5 * L], tl], [0.07, 0.03 + 0.03 * t], t === 2 ? hexMix(C.body, C.dark, 0.35) : '#fff8ea', { cap0: 'round', cap1: 'round' }); bone = 0;
            infuse({ head: [0, hy + 0.28 * hs, hz], hs, neck: [0, nb[1] + 0.2, nb[2] + 0.1], back: [leg + 0.42, -0.4 * L, 0.3 * L], tail: tl, jaw: [0, hy + 0.04, hz + 0.3], feet: [[-0.17, 0.36 * L, 2], [0.17, 0.36 * L, 3], [-0.17, -0.38 * L, 4], [0.17, -0.38 * L, 5]] });
          } else if (arch === 'masker') {
            // MASKER: a round kitten in a half-mask; a sleek cat behind a full mask with a conjuror's collar; a tall, long-limbed
            // stalker in a horned mask and a cape, with a second, smaller mask riding the end of its tail.
            const leg = [0.32, 0.46, 0.6][t], L = [0.74, 1.04, 1.16][t]; const maskC = el === 'Frost' ? hexMix(glw, '#ffffff', 0.4) : el === 'Void' ? '#2a2236' : el === 'Flame' ? '#3a2a26' : hexMix('#f4ecdc', C.belly, 0.25);
            blob(-0.27 * bulk, leg - 0.02, -0.6 * L, 0.27 * bulk, leg + [0.46, 0.4, 0.4][t], 0.5 * L, 1, C.body, { under: C.belly, tap: [0.92, 1] });
            const ht = [0, leg + [0.42, 0.5, 0.58][t], 0.54 * L]; tube([[0, leg + 0.3, 0.38 * L], ht], [0.16, 0.14], C.body, { cap0: 'none', cap1: 'round' });
            if (t >= 1) for (const sd of [-1, 1]) plate([[sd * 0.08, leg + 0.3, 0.42 * L], [sd * 0.32, leg + 0.62 + 0.08 * t, 0.36 * L], [sd * 0.24, leg + 0.72 + 0.1 * t, 0.46 * L], [sd * 0.1, leg + 0.5, 0.5 * L]], 0.025, C.accent, { edge: C.dark }); // the conjuror's collar
            if (t === 2) for (const sd of [-1, 1]) plate([[sd * 0.12, leg + 0.48, 0.3 * L], [sd * 0.4, leg + 0.3, -0.1], [sd * 0.36, leg - 0.02, -0.5 * L], [sd * 0.2, leg + 0.3, -0.56 * L], [sd * 0.06, leg + 0.44, -0.2]], 0.02, hexMix(C.accent, C.dark, 0.35), { edge: C.accent }); // the cape
            B(1, 'head', ht); const hy = ht[1], hz = ht[2]; const hs = [1.3, 1, 0.92][t];
            blob(-0.22 * hs, hy - 0.06, hz - 0.12, 0.22 * hs, hy + 0.3 * hs, hz + 0.18, 1, C.body);
            if (t === 0) for (const sd of [-1, 1]) { ball(sd * 0.21 * hs, hy + 0.27 * hs, hz - 0.03, 0.085 * hs, C.body, { n: 2 }); ball(sd * 0.21 * hs, hy + 0.27 * hs, hz + 0.02, 0.05 * hs, maskC, { n: 1 }); /* the kitten: small round ears set low and wide, like a sand cat's */
              plate([[sd * 0.2 * hs, hy + 0.12 * hs, hz + 0.06], [sd * 0.4 * hs, hy + 0.04 * hs, hz + 0.0], [sd * 0.33 * hs, hy - 0.06, hz + 0.02], [sd * 0.2 * hs, hy - 0.05, hz + 0.06]], 0.03, C.belly, { edge: C.body }); } /* and a ruff out to each side of the face */
            else for (const sd of [-1, 1]) plate([[sd * 0.08 * hs, hy + 0.24 * hs, hz], [sd * 0.26 * hs, hy + 0.26 * hs, hz - 0.06], [sd * (0.24 + 0.04 * t) * hs, hy + (0.5 + 0.14 * t) * hs, hz - 0.08 - 0.04 * t]], 0.03, C.body, { edge: C.accent }); // ears, longer each stage
            if (t === 0) { blob(-0.24 * hs, hy + 0.06 * hs, hz + 0.0, 0.24 * hs, hy + 0.25 * hs, hz + 0.17, 1, maskC); LOOK(0.11 * hs, hy + 0.15 * hs, hz + 0.1, 0.07 * hs, { col: glw }); /* a bandit's mask with bright eyes in it */ blob(-0.07, hy - 0.02, hz + 0.16, 0.07, hy + 0.08, hz + 0.24, 0.9, C.belly); } // a kitten's half-mask
            else { blob(-0.2, hy - 0.12, hz + 0.14, 0.2, hy + 0.28, hz + 0.26, 0.95, maskC, { tap: [1, 0.7] });
              for (const sd of [-1, 1]) plate([[sd * 0.035, hy + 0.12, hz + 0.27], [sd * 0.16, hy + 0.17, hz + 0.25], [sd * 0.14, hy + 0.1, hz + 0.26]], 0.014, glw, { emis: true });
              plate([[-0.014, hy + 0.27, hz + 0.265], [0.014, hy + 0.27, hz + 0.265], [0, hy - 0.06, hz + 0.29]], 0.01, C.accent); for (const sd of [-1, 1]) plate([[sd * 0.05, hy + 0.02, hz + 0.28], [sd * 0.13, hy + 0.06, hz + 0.26], [sd * 0.08, hy - 0.06, hz + 0.27]], 0.01, C.accent);
              if (t === 2) for (const sd of [-1, 1]) curl([sd * 0.15, hy + 0.24, hz + 0.2], [sd * 0.3, 1, -0.1], 0.3, 0.035, maskC, [sd * 0.2, -0.1, -0.5]); }
            bone = 0; legsOf(leg, L, 0.16 * bulk, [0.08, 0.08, 0.075][t], 0.36 * L, -0.48 * L);
            B(6, 'tail', [0, leg + 0.3, -0.6 * L]); const tp = t === 0 ? [[0, leg + 0.3, -0.6 * L], [0, leg + 0.44, -0.78 * L], [0, leg + 0.6, -0.84 * L]] : [[0, leg + 0.3, -0.6 * L], [0, leg + 0.5, -0.9 * L], [0, leg + 0.86, -1.0 * L], [0, leg + 1.04 + 0.1 * t, -0.84 * L]];
            tube(tp, t === 0 ? [0.08, 0.09, 0.06] : [0.06, 0.05, 0.045, 0.03], C.body, { cap0: 'none', cap1: 'round' }); const e = tp[tp.length - 1];
            if (t === 2) { plate([[e[0] - 0.08, e[1] + 0.06, e[2] - 0.02], [e[0] + 0.08, e[1] + 0.06, e[2] - 0.02], [e[0], e[1] - 0.1, e[2] + 0.02]], 0.025, maskC, { edge: C.dark }); ball(e[0], e[1] + 0.01, e[2] + 0.02, 0.02, glw, { emis: true, n: 1 }); }
            bone = 0;
            infuse({ head: [0, hy + 0.3 * hs, hz - 0.02], hs, neck: [0, leg + 0.44, 0.46 * L], back: [leg + 0.4, -0.5 * L, 0.3 * L], tail: e, jaw: [0, hy - 0.06, hz + 0.24], feet: [[-0.16, 0.36 * L, 2], [0.16, 0.36 * L, 3], [-0.16, -0.48 * L, 4], [0.16, -0.48 * L, 5]] });
          } else if (arch === 'mantlewalker') {
            // MANTLEWALKER: a round little thing with fin-nubs and huge eyes; a flat walker with a cape of skin down each side;
            // an adult so broad its mantle carries it off the ground, legs tucked up, a row of lights along each edge.
            const leg = [0.3, 0.42, 0.34][t], L = [0.7, 1.0, 1.12][t];
            blob(-0.32 * bulk, leg + 0.02, -0.5 * L, 0.32 * bulk, leg + [0.48, 0.38, 0.34][t], 0.52 * L, 1, C.body, { under: C.belly, tap: [1, 0.85] });
            const span = [0.12, 0.5, 0.86][t];
            for (const sd of [-1, 1]) { plate([[sd * 0.28, leg + 0.28, 0.46 * L], [sd * (0.3 + span), leg + 0.2, 0.3 * L], [sd * (0.32 + span * 1.05), leg + 0.12, -0.05], [sd * (0.3 + span * 0.85), leg + 0.16, -0.4 * L], [sd * 0.28, leg + 0.26, -0.5 * L]], 0.025, C.accent, { edge: glw });
              if (t === 2) for (let i = 0; i < 5; i++) { const u = i / 4; ball(sd * (0.4 + span * (0.55 + 0.45 * Math.sin(u * Math.PI))), leg + 0.2, 0.38 * L - u * 0.84 * L, 0.035, glw, { emis: true, n: 1 }); } }
            if (t === 2) hover = 0.22;
            B(1, 'head', [0, leg + 0.22, 0.52 * L]); const hy = leg + 0.14, hz = 0.52 * L; const hs = [1.25, 1, 1][t];
            blob(-0.28 * hs, hy - 0.04, hz - 0.08, 0.28 * hs, hy + 0.22 * hs, hz + 0.3, 0.9, C.body, { under: C.belly });
            for (const sd of [-1, 1]) curl([sd * 0.22 * hs, hy + 0.06, hz + 0.28], [sd * 0.1, 0.2, 1], (0.1 + 0.12 * t), 0.05, C.accent, [sd * -0.2, 0.6, -0.6]);
            look(0.16 * hs, hy + 0.16 * hs, hz + 0.2, [0.1, 0.07, 0.064][t] * hs, { brow: t === 2 ? C.dark : null, glow: t === 2 });
            bone = 0; legsOf(leg, L, 0.2, [0.08, 0.08, 0.07][t], 0.36 * L, -0.38 * L, { haunch: false });
            B(6, 'tail', [0, leg + 0.2, -0.5 * L]); const tl = [0, leg + 0.3 + 0.1 * t, -(0.8 + 0.5 * t) * L];
            tube([[0, leg + 0.2, -0.5 * L], [0, leg + 0.24, -(0.66 + 0.2 * t) * L], tl], [0.06, 0.04, 0.0005], C.body, { cap0: 'none', cap1: 'none' }); if (t >= 1) for (const sd of [-1, 1]) plate([[tl[0], tl[1], tl[2] + 0.12], [sd * 0.16, tl[1] + 0.04, tl[2] + 0.02], [0, tl[1], tl[2] - 0.06]], 0.02, C.accent, { edge: glw }); bone = 0;
            infuse({ head: [0, hy + 0.22 * hs, hz + 0.04], hs, neck: [0, leg + 0.34, 0.44 * L], back: [leg + 0.36, -0.4 * L, 0.34 * L], tail: tl, jaw: [0, hy, hz + 0.28], feet: [[-0.2, 0.36 * L, 2], [0.2, 0.36 * L, 3], [-0.2, -0.38 * L, 4], [0.2, -0.38 * L, 5]] });
          } else if (arch === 'anvilmaw') {
            // ANVILMAW: a stocky pup with a stub of a jaw; a bruiser with shoulder plates and an anvil for a jaw; a hulking forge-king
            // with horns, armoured knuckles, a furnace grate glowing in its chest and two great exhaust horns on its shoulders.
            const leg = [0.32, 0.44, 0.56][t], L = [0.76, 1.0, 1.12][t];
            blob(-[0.36, 0.46, 0.56][t] * bulk, leg - 0.02, -0.05, [0.36, 0.46, 0.56][t] * bulk, leg + [0.5, 0.7, 0.86][t], 0.58 * L, 1, C.body, { under: C.belly, bulge: 0.08 });
            blob(-0.3 * bulk, leg - 0.06, -0.58 * L, 0.3 * bulk, leg + 0.4, 0.1, 0.9, C.body, { under: C.belly });
            if (t >= 1) for (const sd of [-1, 1]) blob(sd * 0.42 * bulk - 0.16, leg + 0.48 + 0.1 * t, 0.12, sd * 0.42 * bulk + 0.16, leg + 0.66 + 0.16 * t, 0.46 * L, 0.75, hexMix(C.dark, C.body, 0.3), { n: 2 }); // shoulder plates
            if (t === 2) { for (let i = 0; i < 4; i++) blob(-0.2 + i * 0.13 - 0.03, leg + 0.18, 0.56 * L + 0.02, -0.2 + i * 0.13 + 0.03, leg + 0.5, 0.56 * L + 0.08, 0.4, glw, { emis: true, n: 1 }); blob(-0.24, leg + 0.14, 0.56 * L - 0.02, 0.24, leg + 0.54, 0.56 * L + 0.04, 0.3, '#2a2228', { n: 2 }); // the furnace grate
              for (const sd of [-1, 1]) { curl([sd * 0.4 * bulk, leg + 0.86, 0.2], [sd * 0.3, 1, -0.5], 0.5, 0.09, C.dark, [sd * 0.1, -0.3, -0.4]); ball(sd * (0.4 * bulk + 0.12), leg + 1.34, 0.0, 0.08, glw, { emis: true, n: 2 }); } } // exhaust horns
            else { tube([[0, leg + 0.4 + 0.2 * t, 0.06], [0, leg + 0.62 + 0.24 * t, 0.02]], [0.07, 0.06], C.dark, { cap0: 'none', cap1: 'none' }); ball(0, leg + 0.72 + 0.24 * t, 0.0, 0.05, glw, { emis: true, n: 2 }); }
            B(1, 'head', [0, leg + 0.42, 0.58 * L]); const hy = leg + [0.22, 0.3, 0.38][t], hz = 0.58 * L; const hs = [1.2, 1, 1.05][t];
            blob(-0.24 * hs, hy + 0.04, hz - 0.08, 0.24 * hs, hy + 0.32 * hs, hz + 0.24, 0.9, C.body);
            const jl = [0.2, 0.42, 0.5][t]; blob(-0.26 * hs, hy - 0.14 * hs, hz + 0.02, 0.26 * hs, hy + 0.08, hz + jl, [0.85, 0.55, 0.5][t], hexMix(C.dark, C.body, 0.25), { n: 2 }); // the jaw: a stub, then an anvil
            if (t >= 1) for (const sd of [-1, 1]) cone([sd * 0.2 * hs, hy + 0.06, hz + jl - 0.04], [0, 1, 0.1], 0.12 + 0.06 * t, 0.04, '#f4ecdc');
            if (t === 0) look(0.11 * hs, hy + 0.22 * hs, hz + 0.2, 0.08 * hs); else { for (const sd of [-1, 1]) { ball(sd * 0.11, hy + 0.22, hz + 0.22, 0.045, '#16121e', { n: 2 }); ball(sd * 0.11, hy + 0.22, hz + 0.25, 0.03, glw, { emis: true, n: 2 }); } blob(-0.22, hy + 0.27, hz + 0.12, 0.22, hy + 0.34, hz + 0.27, 0.5, C.dark, { n: 2 }); }
            if (t === 2) for (const sd of [-1, 1]) curl([sd * 0.18, hy + 0.34, hz + 0.1], [sd * 0.6, 0.6, 0.2], 0.3, 0.06, '#f4ecdc', [0, 0.3, 0.4]); // horns
            bone = 0; legsOf(leg, L, 0.3 * bulk, [0.11, 0.14, 0.17][t], 0.4 * L, -0.42 * L);
            if (t === 2) for (const sd of [-1, 1]) { bone = sd < 0 ? 2 : 3; blob(sd * 0.3 * bulk - 0.15, 0.04, 0.4 * L - 0.08, sd * 0.3 * bulk + 0.15, 0.24, 0.4 * L + 0.2, 0.7, hexMix(C.dark, C.body, 0.3), { n: 2 }); bone = 0; } // armoured knuckles
            B(6, 'tail', [0, leg + 0.2, -0.58 * L]); const tl = [0, leg + 0.1, -0.78 * L]; tube([[0, leg + 0.2, -0.58 * L], tl], [0.08, 0.06], C.body, { cap0: 'none', cap1: 'round' }); bone = 0;
            infuse({ head: [0, hy + 0.32 * hs, hz + 0.04], hs, neck: [0, leg + 0.5, 0.5 * L], back: [leg + [0.5, 0.7, 0.86][t], -0.4 * L, 0.2 * L], tail: tl, jaw: [0, hy - 0.04, hz + jl], feet: [[-0.3, 0.4 * L, 2], [0.3, 0.4 * L, 3], [-0.3, -0.42 * L, 4], [0.3, -0.42 * L, 5]] });
          } else { // glyphtail
            // GLYPHTAIL: a fluffy kit with one huge brush of a tail; a lean fox with two tails and glyphs lit on its brow and legs;
            // a tall, elegant adult with a ruff, swept-back ears and three tails that sweep up into a ring of light, floating glyphs
            // turning in it. It walks a hand's breadth off the ground.
            const leg = [0.32, 0.48, 0.62][t], L = [0.7, 0.94, 1.06][t]; const hs = [1.35, 1.08, 0.95][t];
            blob(-[0.27, 0.23, 0.22][t] * bulk, leg - 0.02, -0.5 * L, [0.27, 0.23, 0.22][t] * bulk, leg + [0.46, 0.38, 0.38][t], 0.48 * L, 1, C.body, { under: C.belly });
            const ht = [0, leg + [0.42, 0.52, 0.66][t], 0.52 * L]; tube([[0, leg + 0.3, 0.36 * L], ht], [0.14, 0.12], C.body, { cap0: 'none', cap1: 'round' });
            if (t === 2) for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * 2.6; cone([Math.sin(a) * 0.12, leg + 0.4 + Math.cos(a) * 0.08, 0.42 * L], [Math.sin(a), Math.cos(a) * 0.5, -0.4], 0.2, 0.05, C.belly); } // the ruff
            B(1, 'head', ht); const hy = ht[1], hz = ht[2];
            blob(-0.2 * hs, hy - 0.04, hz - 0.1, 0.2 * hs, hy + 0.28 * hs, hz + 0.2, 1, C.body, { under: C.belly });
            blob(-0.08 * hs, hy + 0.0, hz + 0.12, 0.08 * hs, hy + 0.12 * hs, hz + 0.34 + 0.06 * t, 0.9, C.belly, { tap: [0.7, 0.8] }); ball(0, hy + 0.1 * hs, hz + 0.36 + 0.06 * t, 0.032, C.dark, { n: 2 });
            look(0.1 * hs, hy + 0.17 * hs, hz + 0.16, [0.1, 0.075, 0.065][t] * hs, { brow: t === 2 ? C.dark : null, glow: t === 2 });
            for (const sd of [-1, 1]) { if (t < 2) plate([[sd * 0.06 * hs, hy + 0.22 * hs, hz + 0.02], [sd * 0.26 * hs, hy + 0.22 * hs, hz - 0.04], [sd * 0.24 * hs, hy + (0.66 - 0.04 * t) * hs, hz - 0.08], [sd * 0.1 * hs, hy + 0.4 * hs, hz]], 0.03, C.body, { edge: C.accent });
              else plate([[sd * 0.06 * hs, hy + 0.24 * hs, hz], [sd * 0.2 * hs, hy + 0.24 * hs, hz - 0.06], [sd * 0.26 * hs, hy + 0.5 * hs, hz - 0.44], [sd * 0.1 * hs, hy + 0.36 * hs, hz - 0.1]], 0.03, C.body, { edge: C.accent }); } // ears: tall and wide, then swept back
            if (t >= 1) { plate([[-0.02, hy + 0.3 * hs, hz + 0.19], [0.02, hy + 0.3 * hs, hz + 0.19], [0, hy + 0.18 * hs, hz + 0.21]], 0.012, glw, { emis: true }); for (const sd of [-1, 1]) ball(sd * 0.06, hy + 0.27 * hs, hz + 0.19, 0.016, glw, { emis: true, n: 1 }); } // a glyph on the brow
            bone = 0; legsOf(leg, L, 0.14 * bulk, [0.08, 0.07, 0.065][t], 0.34 * L, -0.38 * L);
            if (t >= 1) for (const [fx, fz, fb] of [[-0.14, 0.34 * L, 2], [0.14, 0.34 * L, 3], [-0.14, -0.38 * L, 4], [0.14, -0.38 * L, 5]]) { bone = fb; ring(fx, leg * 0.45, fz, 0.075, 0.03, 0.012, glw, { emis: true }); bone = 0; } // glyph bands on the legs
            if (t === 2) hover = 0.1;
            B(6, 'tail', [0, leg + 0.3, -0.5 * L]); const tb = [0, leg + 0.3, -0.5 * L]; let tl = tb;
            if (t === 0) { const p = [tb, [0, tb[1] + 0.2, tb[2] - 0.28], [0, tb[1] + 0.5, tb[2] - 0.34], [0, tb[1] + 0.72, tb[2] - 0.2]]; tube(p, [0.12, 0.2, 0.18, 0.06], C.body, { cap0: 'none', cap1: 'round' }); ball(p[3][0], p[3][1], p[3][2], 0.08, C.belly, { n: 2 }); tl = p[3]; } // one great brush
            else for (let k = 0; k < t + 1; k++) { const sx = (k - t / 2) * 0.18;
              const path = t === 2 ? [tb, [sx * 1.5, tb[1] + 0.2, tb[2] - 0.3], [sx * 2.4, tb[1] + 0.6, tb[2] - 0.38], [sx * 2, tb[1] + 0.98, tb[2] - 0.3]] : [tb, [sx, tb[1] + 0.12, tb[2] - 0.32], [sx * 1.6, tb[1] + 0.4, tb[2] - 0.52], [sx * 1.8, tb[1] + 0.66, tb[2] - 0.48]];
              tube(path, [0.06, 0.1, 0.09, 0.04], C.body, { cap0: 'none', cap1: 'round' }); ball(path[3][0], path[3][1], path[3][2], 0.06, C.belly, { n: 2 }); tl = path[3]; }
            if (t === 2) { ring(0, tb[1] + 0.66, tb[2] - 0.36, 0.44, 0.44, 0.05, glw, { emis: true }); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ball(Math.cos(a) * 0.44, tb[1] + 0.66 + Math.sin(a) * 0.44, tb[2] - 0.36, 0.07, C.accent, { emis: true, n: 2 }); } }
            bone = 0;
            infuse({ head: [0, hy + 0.3 * hs, hz], hs, neck: [0, leg + 0.42, 0.44 * L], back: [leg + 0.38, -0.4 * L, 0.3 * L], tail: tl, jaw: [0, hy + 0.02, hz + 0.3], feet: [[-0.14, 0.34 * L, 2], [0.14, 0.34 * L, 3], [-0.14, -0.38 * L, 4], [0.14, -0.38 * L, 5]] });
          }
          if (f.wings && el !== 'Gale' && !QD.has(form.plan) && !(arch === 'steed' && t < 2)) wings(0.28, legLen + 0.4, 0.1, 0.8 + 0.2 * t);
          break;
        }
      }
      case 'biped': {
        if (form.plan && BPD.has(form.plan)) {
          // Two-legged Kin with bodies of their own, each anchored to a real animal or thing and grown along a line that follows
          // from it. Bones: head 1, arms 2/3, legs 4/5, tail 6, wings 7/8.
          const P = form.plan, dk = C.dark, bl = C.belly, bd = C.body, ac = C.accent, glw = hexMix(C.accent, '#ffffff', 0.3);
          const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, o, false); const lookOld = (ex, ey, ez, er, o = {}) => { for (const sd of [-1, 1]) { ball(sd * ex, ey, ez, er, '#16121e', { n: 3 }); ball(sd * (ex + er * 0.04), ey - er * 0.12, ez + er * 0.5, er * 0.62, o.col || C.eye, { emis: !!o.glow, n: 3 });
            ball(sd * (ex + er * 0.05), ey - er * 0.1, ez + er * 0.78, er * 0.3, '#0a0810', { n: 2 }); ball(sd * (ex - er * 0.22), ey + er * 0.34, ez + er * 0.82, er * 0.3, '#ffffff', { emis: true, n: 2 });
            if (o.brow) blob(sd * ex - er * 1.1, ey + er * 0.88, ez - er * 0.3, sd * ex + er * 1.1, ey + er * 1.18, ez + er * 0.9, 0.5, o.brow, { n: 2 }); } };
          const H = (y, z) => B(1, 'head', [0, y, z || 0]);
          const nose = (x, y, z, r, c) => ball(x, y, z, r, c || dk, { n: 2 });
          const mouth = (y, z, w, c) => tube([[-w, y + 0.015, z - 0.015], [0, y, z], [w, y + 0.015, z - 0.015]], [0.013, 0.013, 0.013], c || dk, { cap0: 'round', cap1: 'round' });
          /* two-legged Kin stand on different legs too: stocky (short, heavy thighs), lanky (thin, with knobs for knees and elbows), mech (jointed, the joints lit), stump (a straight column that flares at the ground) */
          const BLK = {}; for (const [kd, list] of [['stocky', 'magmagorilla torchmandrill sumofrog polarbear polarcub sunbear waxgiant thunderboxer drillmole minermole pangolinknight fungelder riverfrog'], ['lanky', 'embermonkey lemurkid skylemur gibbon mantisnymph orchidmantis ayeaye nightshaman batpup galebat tempestbat meerkatpup sunsentinel stoat redpanda'], ['mech', 'windupbot coilsoldier thundermech conductor puppet marionette puppeteer crystalknight paladin prismsprite'], ['stump', 'sporeling mushknight wick menhir mimic']]) for (const n of list.split(' ')) BLK[n] = kd;
          const bkind = BLK[P] || 'plain';
          const legs = (hip, xw, th, c, foot, o = {}) => { // two legs with a knee; feet: paw, boot, web, talon, hoof, root
            th *= bkind === 'stocky' ? 1.25 : bkind === 'lanky' ? 0.82 : 1; if (bkind === 'stocky' && !o.thigh) o = Object.assign({ thigh: true }, o);
            th *= 1.25; for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * xw, hip, 0], { phase: sd < 0 ? 0 : Math.PI, len: hip });
              if (o.thigh) blob(sd * xw - th * 1.4, hip * 0.5, -th * 1.4, sd * xw + th * 1.4, hip + th * 0.8, th * 1.3, 1, c || bd, { under: bl });
              if (bkind === 'stump') tube([[sd * xw, hip, 0], [sd * xw, hip * 0.4, 0], [sd * xw, 0.06, 0]], [th, th * 0.95, th * 1.35], c || bd, { cap0: 'round', cap1: 'flat' });
              else tube([[sd * xw, hip, 0], [sd * xw * 1.06, hip * 0.5, o.digi ? -0.07 : 0.04], [sd * xw, 0.1, 0]], [th, th * 0.85, th * 0.75], c || bd, { cap0: 'round', cap1: 'none' });
              if (bkind === 'lanky') ball(sd * xw * 1.06, hip * 0.5, o.digi ? -0.07 : 0.04, th * 1.2, c || bd); else if (bkind === 'mech') { ball(sd * xw * 1.06, hip * 0.5, o.digi ? -0.07 : 0.04, th * 1.15, glw, { emis: true }); ball(sd * xw, hip, 0, th * 1.2, dk); }
              const fc = o.fc || dk;
              if (foot === 'web') { blob(sd * xw - th, 0, -th, sd * xw + th, 0.1, th, 0.8, fc, { n: 2 }); plate([[sd * xw, 0.02, 0], [sd * xw - th * 2.2, 0.02, th * 3.2], [sd * xw + th * 2.2, 0.02, th * 3.2]], 0.025, fc); }
              else if (foot === 'talon') { for (const a of [-0.5, 0, 0.5]) tube([[sd * xw, 0.08, 0], [sd * xw + a * th * 2, 0.03, th * 2.8]], [th * 0.4, th * 0.25], fc, { cap0: 'round', cap1: 'round' }); }
              else if (foot === 'root') { for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; tube([[sd * xw, 0.1, 0], [sd * xw + Math.cos(a) * th * 2.2, 0.02, Math.sin(a) * th * 2.2]], [th * 0.5, th * 0.2], fc, { cap0: 'none', cap1: 'round' }); } }
              else if (foot === 'boot') blob(sd * xw - th * 1.3, 0, -th * 1.1, sd * xw + th * 1.3, th * 2.4, th * 2.6, 0.5, fc, { n: 2 });
              else if (foot === 'big') blob(sd * xw - th * 1.2, 0, -th * 1.6, sd * xw + th * 1.2, th * 1.3, th * 4.6, 0.7, fc, { n: 2 });
              else blob(sd * xw - th * 1.2, 0, -th * 0.9, sd * xw + th * 1.2, th * 1.4, th * 2.1, 0.7, fc, { n: 2 }); }
            bone = 0; legLen = hip; };
          const arms = (sh, xw, len, th, c, hand, o = {}) => { // two arms hung from the shoulders; hands: paw, fist, claw, fin, wing, none
            for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * xw, sh, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd });
              const fw = o.fwd || 0.04, el = [sd * (xw + len * (o.out || 0.3)), sh - len * 0.5, fw], wr = [sd * (xw + len * (o.out || 0.3) * 1.25), sh - len, fw * 2 + 0.04];
              const am = bkind === 'stocky' ? [1.5, 1.2, 1.45] : bkind === 'lanky' ? [0.9, 0.75, 0.8] : bkind === 'stump' ? [1.1, 1.1, 1.1] : [1.25, 1.0, 1.1]; tube([[sd * xw, sh, 0], el, wr], [th * am[0], th * am[1], th * am[2]], c || bd, { cap0: 'round', cap1: 'round' }); /* a full upper arm, a forearm that swells toward the hand */
              if (bkind === 'lanky') ball(el[0], el[1], el[2], th * 1.05, c || bd); else if (bkind === 'mech') { ball(el[0], el[1], el[2], th * 1.1, glw, { emis: true }); ball(sd * xw, sh, 0, th * 1.5, dk); }
              const hc = o.hc || c || bd;
              if (hand === 'fist') blob(wr[0] - th * 1.8, wr[1] - th * 2.2, wr[2] - th * 1.6, wr[0] + th * 1.8, wr[1] + th * 1.2, wr[2] + th * 1.9, 0.6, hc, { n: 2 });
              else if (hand === 'claw') { ball(wr[0], wr[1], wr[2], th * 1.15, hc, { n: 2 }); for (const a of [-0.5, 0, 0.5]) cone([wr[0] + a * th, wr[1] - th * 0.6, wr[2] + th * 0.5], [a * 0.3, -1, 0.5], th * 2.4, th * 0.35, o.cc || '#f4f0e6'); }
              else if (hand === 'fin') plate([[sd * xw, sh, 0.02], [wr[0] + sd * th, wr[1] - th * 2, wr[2]], [wr[0] - sd * th, wr[1], wr[2] - th]], 0.03, hc);
              else if (hand !== 'none') { ball(wr[0], wr[1], wr[2], th * 1.5, hc, { n: 2 }); ball(wr[0] - sd * th * 0.9, wr[1] + th * 0.2, wr[2] + th * 0.9, th * 0.6, hc); } /* a mitt with a thumb */
              if (o.hand) o.hand(sd, wr); }
            bone = 0; };
          const tail = (pts, rr, c, o = {}) => { B(6, 'tail', pts[0]); tube(pts, rr, c || bd, Object.assign({ cap0: 'none', cap1: 'round' }, o)); if (o.tip) o.tip(pts[pts.length - 1]); bone = 0; };
          const flame = (x, y, z, h, r, dir) => { for (let i = 0; i < 3; i++) cone([x + (i - 1) * r * 0.6, y, z], dir ? [dir[0] + (i - 1) * 0.3, dir[1], dir[2]] : [(i - 1) * 0.3, 1, -0.2], h * (i === 1 ? 1 : 0.7), r, i === 1 ? glw : ac, { emis: true }); };
          const ears = (x, y, z, r, c, inner) => { for (const sd of [-1, 1]) { ball(sd * x, y, z, r, c, { n: 2 }); ball(sd * x, y, z + r * 0.3, r * 0.6, inner || bl, { n: 2 }); } };
          const fur = (cx, cy, cz, rx, ry, rz, n, len, r, c) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, u = ((i * 0.618) % 1) * 2 - 1; const k = Math.sqrt(Math.max(0, 1 - u * u)); const d = [Math.cos(a) * k, u * 0.6, Math.sin(a) * k]; cone([cx + d[0] * rx, cy + d[1] * ry, cz + d[2] * rz], [d[0], d[1] - 0.6, d[2] * 0.6], len, r, Array.isArray(c) ? c[i % c.length] : c); } };

          // ======== FLAME ========
          if (P === 'embermonkey') { // a monkey kit with a heart-shaped face and a tail that burns at the tip
            legs(0.3, 0.1, 0.055, bd, 'paw', { fc: bl }); blob(-0.2, 0.26, -0.16, 0.2, 0.7, 0.16, 1, bd, { under: bl, tap: [0.85, 1] });
            arms(0.62, 0.18, 0.36, 0.05, bd, 'paw', { hc: bl });
            H(0.72); ball(0, 0.94, 0.02, 0.25, bd, { n: 3 }); blob(-0.18, 0.78, 0.08, 0.18, 1.06, 0.26, 1, bl); ball(0, 0.84, 0.24, 0.07, bl, { n: 2 });
            ears(0.25, 0.96, 0, 0.08, bd, bl); look(0.08, 0.95, 0.22, 0.055); mouth(0.8, 0.27, 0.05); flame(0, 1.16, -0.02, 0.22, 0.05); bone = 0;
            tail([[0, 0.36, -0.16], [0, 0.3, -0.36], [0, 0.56, -0.5], [0, 0.82, -0.4]], [0.04, 0.035, 0.03, 0.025], bd, { tip: (p) => { bone = 6; flame(p[0], p[1], p[2], 0.2, 0.05); } });
          } else if (P === 'torchmandrill') { // grown into a mandrill: a red nose ridge, blue cheeks and a mane of fire round the shoulders
            legs(0.46, 0.13, 0.07, bd, 'paw', { thigh: true, fc: dk }); blob(-0.26, 0.42, -0.2, 0.26, 1.02, 0.22, 1, bd, { under: bl, tap: [0.9, 1] });
            arms(0.94, 0.26, 0.6, 0.065, bd, 'paw', { hc: dk });
            for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone([Math.cos(a) * 0.22, 1.0, Math.sin(a) * 0.18], [Math.cos(a), 0.6, Math.sin(a)], 0.24, 0.06, i % 2 ? ac : glw, { emis: true }); }
            H(1.06); ball(0, 1.24, 0.02, 0.25, bd, { n: 3 }); blob(-0.07, 1.06, 0.12, 0.07, 1.28, 0.38, 0.9, '#d83a3a'); for (const sd of [-1, 1]) blob(sd * 0.1 - 0.06, 1.06, 0.1, sd * 0.1 + 0.06, 1.24, 0.32, 0.9, '#4a7ad8', { n: 2 });
            look(0.1, 1.3, 0.2, 0.05, { brow: dk, col: '#ffcf5a' }); mouth(1.06, 0.34, 0.05); for (const sd of [-1, 1]) cone([sd * 0.03, 1.06, 0.34], [0, -1, 0.1], 0.06, 0.015, '#f4f0e6'); bone = 0;
            tail([[0, 0.5, -0.2], [0, 0.6, -0.34]], [0.05, 0.035], bd, { tip: (p) => { bone = 6; flame(p[0], p[1], p[2], 0.18, 0.04); } });
          } else if (P === 'magmagorilla') { // a gorilla of cooled rock: the crust has split and the lava shows through, fists like anvils
            const R = hexMix(bd, '#2a2220', 0.65);
            legs(0.46, 0.2, 0.11, R, 'big', { thigh: true, fc: '#2a2220' }); blob(-0.38, 0.44, -0.3, 0.38, 1.1, 0.28, 1, R, { under: '#2a2220' }); blob(-0.5, 0.86, -0.34, 0.5, 1.56, 0.36, 1, R, { under: '#2a2220' });
            for (const pth of [[[-0.2, 1.4, 0.34], [-0.06, 1.2, 0.37], [-0.16, 1.0, 0.33]], [[0.22, 1.36, 0.34], [0.1, 1.16, 0.37], [0.2, 0.96, 0.32]], [[0, 1.06, 0.36], [0.02, 0.86, 0.3]]]) tube(pth, pth.map(() => 0.03), '#ffa23a', { emis: true, cap0: 'round', cap1: 'round' });
            arms(1.4, 0.48, 1.0, 0.13, R, 'fist', { hc: '#2a2220', out: 0.15, hand: (sd, w) => { for (let i = 0; i < 3; i++) ball(w[0] + (i - 1) * 0.08, w[1] - 0.06, w[2] + 0.2, 0.035, '#ffa23a', { emis: true, n: 1 }); } });
            H(1.5, 0.2); blob(-0.24, 1.42, 0.06, 0.24, 1.82, 0.42, 1, R); blob(-0.16, 1.44, 0.26, 0.16, 1.64, 0.46, 1, '#2a2220'); blob(-0.2, 1.66, 0.28, 0.2, 1.74, 0.46, 0.6, R, { n: 2 });
            look(0.08, 1.62, 0.42, 0.04, { glow: true, col: '#ffa23a' }); mouth(1.48, 0.46, 0.08, '#ffa23a'); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.06, 1.8, 0.14 - Math.abs(i - 2) * 0.04], [0, 1, -0.3], 0.2 + (i === 2) * 0.08, 0.05, i % 2 ? ac : '#ffa23a', { emis: true }); bone = 0;
          } else if (P === 'wick') { // a stub of candle that walked off: wax drips, a little flame for a hat
            const wax = '#f4ead2';
            legs(0.14, 0.08, 0.05, wax, 'paw', { fc: wax }); tube([[0, 0.12, 0], [0, 0.8, 0]], [0.2, 0.19], wax, { cap0: 'flat', cap1: 'flat' });
            for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; tube([[Math.cos(a) * 0.19, 0.8, Math.sin(a) * 0.19], [Math.cos(a) * 0.2, 0.62 - (i % 2) * 0.12, Math.sin(a) * 0.2]], [0.035, 0.03], wax, { cap0: 'round', cap1: 'round' }); }
            arms(0.5, 0.18, 0.18, 0.035, wax, 'paw');
            H(0.6); tube([[0, 0.8, 0], [0, 0.9, 0]], [0.012, 0.012], '#2a2220', { cap0: 'none', cap1: 'none' }); blob(-0.07, 0.86, -0.07, 0.07, 1.14, 0.07, 1, '#ffd25a', { emis: true, tap: [1, 0.12] });
            look(0.07, 0.56, 0.18, 0.045); mouth(0.44, 0.2, 0.04); bone = 0;
          } else if (P === 'waxgiant') { // the candle melted and grew: a giant of slumped wax with a crown of candles and a lantern in hand
            const wax = '#f0e2c4', wax2 = '#d8c49e';
            legs(0.4, 0.18, 0.1, wax, 'big', { fc: wax2 }); blob(-0.36, 0.38, -0.3, 0.36, 1.34, 0.3, 0.9, wax, { under: wax2, tap: [0.85, 1] });
            for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; tube([[Math.cos(a) * 0.33, 1.2, Math.sin(a) * 0.28], [Math.cos(a) * 0.36, 0.9 - (i % 3) * 0.14, Math.sin(a) * 0.3]], [0.05, 0.035], wax, { cap0: 'round', cap1: 'round' }); }
            arms(1.16, 0.34, 0.66, 0.09, wax, 'paw', { hand: (sd, w) => { if (sd > 0) { tube([[w[0], w[1], w[2]], [w[0], w[1] - 0.24, w[2] + 0.04]], [0.012, 0.012], '#2a2220', { cap0: 'none', cap1: 'none' }); blob(w[0] - 0.1, w[1] - 0.48, w[2] - 0.06, w[0] + 0.1, w[1] - 0.24, w[2] + 0.14, 0.4, '#3a3230'); ball(w[0], w[1] - 0.36, w[2] + 0.04, 0.07, glw, { emis: true, n: 2 }); } } });
            H(1.3); look(0.12, 1.12, 0.3, 0.06, { brow: wax2 }); mouth(0.94, 0.3, 0.07);
            for (const [x, z, h] of [[0, 0, 0.3], [-0.2, -0.04, 0.2], [0.2, -0.04, 0.22]]) { tube([[x, 1.28, z], [x, 1.28 + h, z]], [0.06, 0.06], wax, { cap0: 'none', cap1: 'flat' }); blob(x - 0.05, 1.3 + h, z - 0.05, x + 0.05, 1.5 + h, z + 0.05, 1, '#ffd25a', { emis: true, tap: [1, 0.12] }); } bone = 0;
          } else if (P === 'redpanda') { // a red panda reared up on its hind legs the way they do when startled, a ringed tail with an ember at the tip
            const rust = hexMix('#c8501e', bd, 0.25), black = '#2a1a14', cream = '#f4ead8';
            legs(0.28, 0.12, 0.06, black, 'paw', { fc: black, thigh: true }); blob(-0.24, 0.26, -0.2, 0.24, 0.94, 0.2, 1, rust, { under: black, tap: [0.85, 1] });
            arms(0.86, 0.22, 0.34, 0.055, black, 'claw', { out: 0.5, fwd: 0.12, cc: cream });
            H(0.94); ball(0, 1.1, 0.02, 0.24, rust, { n: 3 }); blob(-0.16, 0.96, 0.1, 0.16, 1.14, 0.26, 1, cream); nose(0, 1.04, 0.27, 0.03, black);
            for (const sd of [-1, 1]) { blob(sd * 0.11 - 0.05, 1.12, 0.17, sd * 0.11 + 0.05, 1.2, 0.24, 1, cream, { n: 2 }); tube([[sd * 0.1, 1.06, 0.22], [sd * 0.14, 0.96, 0.2]], [0.02, 0.012], '#8a3a1a', { cap0: 'round', cap1: 'round' }); plate([[sd * 0.1, 1.26, 0.0], [sd * 0.26, 1.24, -0.02], [sd * 0.2, 1.4, -0.04]], 0.03, rust, { edge: cream }); }
            look(0.09, 1.1, 0.21, 0.045); mouth(0.99, 0.25, 0.03); bone = 0;
            const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([Math.sin(u * 2.4) * 0.12, 0.34 + u * 0.5, -0.2 - u * 0.36]); }
            B(6, 'tail', pts[0]); for (let i = 0; i < 10; i++) tube([pts[i], pts[i + 1]], [0.09 + 0.02 * Math.sin(i / 10 * Math.PI), 0.09 + 0.02 * Math.sin((i + 1) / 10 * Math.PI)], i % 2 ? '#8a3a1a' : rust, { cap0: 'none', cap1: i === 9 ? 'round' : 'none' });
            flame(pts[10][0], pts[10][1] + 0.04, pts[10][2], 0.2, 0.05); bone = 0;
          // ======== TIDE ========
          } else if (P === 'froglet') { // a little tree frog, sat the way they sit: low and wide, knees up beside it, eyes out at the sides of a flat head, a stripe from the nose down each flank
            legs(0.14, 0.13, 0.05, bd, 'web', { fc: ac }); blob(-0.3, 0.1, -0.28, 0.3, 0.48, 0.24, 1, bd, { under: bl });
            for (const sd of [-1, 1]) { blob(sd * 0.2, 0.1, -0.32, sd * 0.44, 0.44, 0.0, 1, bd, { n: 2 }); ball(sd * 0.4, 0.06, 0.06, 0.06, ac, { n: 1 }); } /* the folded hind legs, and a round pad on each foot */
            arms(0.32, 0.26, 0.16, 0.04, bd, 'paw');
            H(0.42, 0.14); blob(-0.3, 0.34, -0.02, 0.3, 0.58, 0.36, 1, bd, { under: bl });
            for (const sd of [-1, 1]) { ball(sd * 0.27, 0.56, 0.2, 0.095, bd, { n: 2 }); tube([[sd * 0.05, 0.5, 0.36], [sd * 0.3, 0.5, 0.2], [sd * 0.33, 0.4, -0.18]], [0.02, 0.03, 0.015], ac, { cap0: 'round', cap1: 'round' }); }
            look(0.27, 0.58, 0.26, 0.065); mouth(0.4, 0.34, 0.2); bone = 0;
            tail([[0, 0.2, -0.26], [0, 0.18, -0.33]], [0.04, 0.008], bd, {});
          } else if (P === 'riverfrog') { // a lean river frog on long folded legs, a seaweed band round its head, a throat that puffs
            legs(0.42, 0.13, 0.065, bd, 'web', { digi: true, thigh: true, fc: ac }); blob(-0.22, 0.4, -0.2, 0.22, 1.0, 0.2, 1, bd, { under: bl, tap: [0.8, 1] });
            for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) blob(sd * 0.2 - 0.03, 0.6 + i * 0.12, -0.08, sd * 0.2 + 0.03, 0.66 + i * 0.12, 0.08, 0.6, dk, { n: 1 });
            arms(0.92, 0.22, 0.46, 0.05, bd, 'paw', { hand: (sd, w) => { for (const a of [-1, 0, 1]) ball(w[0] + a * 0.04, w[1] - 0.04, w[2] + 0.04, 0.025, ac, { n: 1 }); } });
            H(1.0); blob(-0.22, 0.98, -0.16, 0.22, 1.2, 0.2, 1, bd, { under: bl }); for (const sd of [-1, 1]) ball(sd * 0.14, 1.22, 0.06, 0.08, bd, { n: 2 }); look(0.14, 1.25, 0.1, 0.055, { brow: dk });
            mouth(1.06, 0.2, 0.16); ball(0, 0.98, 0.14, 0.09, hexMix(bl, '#ffffff', 0.3), { n: 2 }); hring(0, 1.14, 0.0, 0.215, 0.025, '#3f6b2a'); tube([[0, 1.14, -0.2], [0.06, 1.0, -0.32], [0, 0.86, -0.36]], [0.025, 0.02, 0.012], '#3f6b2a', { cap0: 'round', cap1: 'round' }); bone = 0;
          } else if (P === 'sumofrog') { // a bullfrog grown to a sumo: a vast belly, a rope belt, warts and a mouth as wide as it is
            legs(0.36, 0.26, 0.12, bd, 'web', { thigh: true, fc: ac }); blob(-0.56, 0.3, -0.46, 0.56, 1.36, 0.48, 1, bd, { under: bl });
            hring(0, 0.56, 0.0, 0.53, 0.06, ac); blob(-0.12, 0.3, 0.4, 0.12, 0.6, 0.52, 0.8, ac, { n: 2 });
            for (let i = 0; i < 10; i++) { const a = i * 2.4, y = 0.9 + (i % 4) * 0.1; ball(Math.cos(a) * 0.5, y, Math.sin(a) * 0.42 - 0.04, 0.035, hexMix(bd, dk, 0.3), { n: 1 }); }
            arms(1.1, 0.54, 0.54, 0.11, bd, 'fist', { out: 0.25 });
            H(1.3, 0.1); for (const sd of [-1, 1]) ball(sd * 0.22, 1.42, 0.24, 0.12, bd, { n: 2 }); look(0.22, 1.46, 0.28, 0.07, { brow: dk });
            tube([[-0.4, 1.12, 0.36], [0, 1.06, 0.48], [0.4, 1.12, 0.36]], [0.025, 0.025, 0.025], dk, { cap0: 'round', cap1: 'round' }); blob(-0.12, 1.36, -0.1, 0.12, 1.48, 0.1, 0.8, dk, { n: 2 }); bone = 0;
          } else if (P === 'otterpup') { // an otter pup standing up, a pebble in its paws, whiskers and a flat tail
            legs(0.2, 0.1, 0.05, bd, 'web', { fc: dk }); blob(-0.2, 0.18, -0.18, 0.2, 0.74, 0.18, 1, bd, { under: bl, tap: [0.8, 1] });
            arms(0.6, 0.16, 0.24, 0.045, bd, 'paw', { fwd: 0.12, out: 0.05, hand: (sd, w) => { if (sd > 0) ball(w[0] - 0.08, w[1], w[2] + 0.04, 0.06, '#9a948a', { n: 2 }); } });
            H(0.74); ball(0, 0.92, 0.02, 0.2, bd, { n: 3 }); blob(-0.12, 0.8, 0.1, 0.12, 0.94, 0.26, 1, bl); ball(0, 0.92, 0.24, 0.035, dk, { n: 2 });
            for (const sd of [-1, 1]) { ball(sd * 0.16, 1.02, -0.02, 0.05, bd, { n: 2 }); for (let i = 0; i < 2; i++) tube([[sd * 0.08, 0.88 - i * 0.03, 0.24], [sd * 0.24, 0.9 - i * 0.05, 0.22]], [0.006, 0.004], '#f4f0e6', { cap0: 'none', cap1: 'none' }); }
            look(0.08, 0.98, 0.18, 0.045); mouth(0.84, 0.25, 0.03); bone = 0;
            tail([[0, 0.24, -0.16], [0, 0.1, -0.4], [0, 0.04, -0.56]], [0.07, 0.06, 0.03], bd);
          } else if (P === 'shellotter') { // a sea otter knight: a scallop shell for a shield, an urchin on a stick, kelp for a sash
            legs(0.4, 0.12, 0.07, bd, 'web', { fc: dk, thigh: true }); blob(-0.26, 0.36, -0.22, 0.26, 1.16, 0.22, 1, bd, { under: bl, tap: [0.8, 1] });
            tube([[0.24, 1.1, 0.1], [0, 0.82, 0.24], [-0.24, 0.52, 0.12]], [0.04, 0.045, 0.04], '#3f6b2a', { cap0: 'round', cap1: 'round' });
            arms(1.04, 0.24, 0.5, 0.065, bd, 'paw', { fwd: 0.1, hand: (sd, w) => { if (sd < 0) { for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; plate([[w[0] - 0.06, w[1] - 0.06, w[2] + 0.08], [w[0] - 0.06 + Math.sin(a) * 0.3, w[1] + Math.cos(a) * 0.3 - 0.06, w[2] + 0.12], [w[0] - 0.06 + Math.sin(a + 0.22) * 0.3, w[1] + Math.cos(a + 0.22) * 0.3 - 0.06, w[2] + 0.12]], 0.025, i % 2 ? '#f4d8c0' : '#e8b89a'); } }
              else { tube([[w[0], w[1] - 0.2, w[2]], [w[0], w[1] + 0.3, w[2] + 0.1]], [0.025, 0.025], '#8a6a42', { cap0: 'round', cap1: 'none' }); ball(w[0], w[1] + 0.36, w[2] + 0.12, 0.09, '#4a2a5a', { n: 2 }); for (let i = 0; i < 12; i++) { const u = 1 - 2 * (i + 0.5) / 12, k = Math.sqrt(1 - u * u), a = i * 2.4; cone([w[0] + Math.cos(a) * k * 0.08, w[1] + 0.36 + u * 0.08, w[2] + 0.12 + Math.sin(a) * k * 0.08], [Math.cos(a) * k, u, Math.sin(a) * k], 0.1, 0.012, '#6a3a7a'); } } } });
            H(1.16); ball(0, 1.32, 0.02, 0.22, bd, { n: 3 }); blob(-0.14, 1.2, 0.1, 0.14, 1.34, 0.28, 1, bl); ball(0, 1.32, 0.27, 0.035, dk, { n: 2 }); for (const sd of [-1, 1]) ball(sd * 0.17, 1.44, -0.02, 0.05, bd, { n: 2 });
            look(0.09, 1.38, 0.2, 0.05, { brow: dk }); mouth(1.24, 0.27, 0.035); bone = 0;
            tail([[0, 0.44, -0.2], [0, 0.2, -0.46], [0, 0.06, -0.66]], [0.09, 0.08, 0.04], bd);
          } else if (P === 'axolotl') { // an axolotl on its hind legs: feathery gills fanned out, a grin, a finned tail
            legs(0.3, 0.12, 0.05, bd, 'paw', { fc: bd }); blob(-0.22, 0.26, -0.22, 0.22, 0.96, 0.2, 1, bd, { under: bl, tap: [0.85, 1] });
            arms(0.82, 0.2, 0.3, 0.045, bd, 'paw', { hand: (sd, w) => { for (const a of [-1, 0, 1]) ball(w[0] + a * 0.03, w[1] - 0.04, w[2] + 0.02, 0.02, bd, { n: 1 }); } });
            H(0.94); blob(-0.26, 0.92, -0.16, 0.26, 1.24, 0.22, 1, bd, { under: bl });
            for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.5 + i * 0.5; const b = [sd * 0.24, 1.06 + (1 - i) * 0.06, -0.02]; tube([b, [sd * (0.24 + Math.cos(a) * 0.26), 1.06 + Math.sin(a) * 0.24 - 0.12, -0.08]], [0.025, 0.012], ac, { cap0: 'round', cap1: 'round' }); for (let k = 1; k < 4; k++) cone([sd * (0.24 + Math.cos(a) * 0.065 * k), 1.06 + (Math.sin(a) * 0.24 - 0.12) * k / 4 + (1 - i) * 0.06, -0.04], [0, 1, -0.2], 0.06, 0.015, glw); }
            look(0.12, 1.12, 0.18, 0.04); tube([[-0.14, 1.0, 0.18], [0, 0.97, 0.22], [0.14, 1.0, 0.18]], [0.012, 0.012, 0.012], dk, { cap0: 'round', cap1: 'round' }); bone = 0;
            tail([[0, 0.34, -0.2], [0, 0.22, -0.5], [0, 0.18, -0.76]], [0.1, 0.07, 0.02], bd, { tip: () => plate([[0, 0.4, -0.3], [0, 0.4, -0.76], [0, 0.04, -0.74], [0, 0.1, -0.3]], 0.02, ac) });

          // ======== BLOOM ========
          } else if (P === 'sporeling' || P === 'mushknight' || P === 'fungelder') { // a mushroom grows up: a sporeling, then a knight under its cap, then an elder with a forest on its head
            const k = P === 'sporeling' ? 0 : P === 'mushknight' ? 1 : 2, stalk = '#f2ead6', cap = bd, spot = '#fff6e0';
            const hip = [0.14, 0.38, 0.5][k], top = [0.6, 1.16, 1.5][k], cw = [0.36, 0.42, 0.78][k];
            legs(hip, [0.08, 0.12, 0.18][k], [0.05, 0.07, 0.1][k], stalk, k === 2 ? 'root' : 'paw', { fc: k === 2 ? '#6b4a2e' : '#d8ccb0' });
            blob(-0.2 - 0.06 * k, hip - 0.04, -0.18 - 0.05 * k, 0.2 + 0.06 * k, top, 0.18 + 0.05 * k, 1, stalk, { under: '#d8ccb0', tap: [0.85, 1] });
            arms(top - [0.18, 0.3, 0.4][k], 0.18 + 0.06 * k, [0.2, 0.46, 0.56][k], [0.04, 0.06, 0.08][k], stalk, 'paw', { hand: k === 1 ? (sd, w) => { if (sd > 0) { tube([[w[0], w[1] - 0.06, w[2]], [w[0], w[1] + 0.5, w[2] + 0.16]], [0.025, 0.012], '#8a6a42', { cap0: 'round', cap1: 'round' }); plate([[w[0] - 0.08, w[1] + 0.04, w[2] + 0.02], [w[0] + 0.08, w[1] + 0.04, w[2] + 0.02], [w[0], w[1] + 0.02, w[2] + 0.06]], 0.02, '#8a6a42'); } else blob(w[0] - 0.04, w[1] - 0.2, w[2] - 0.14, w[0] + 0.04, w[1] + 0.2, w[2] + 0.2, 1, cap, { under: spot }); } : k === 2 ? (sd, w) => { if (sd > 0) tube([[w[0], w[1] - 0.6, w[2]], [w[0] + 0.02, w[1], w[2] + 0.02], [w[0] - 0.04, w[1] + 0.5, w[2]]], [0.04, 0.035, 0.05], '#6b4a2e', { cap0: 'round', cap1: 'round' }); } : null });
            H(top - 0.1); const cy = top + [0.02, 0.0, 0.04][k];
            blob(-cw, cy - 0.06, -cw * 0.9, cw, cy + cw * [0.9, 0.7, 0.55][k], cw * 0.9, 1, cap, { tap: [1, 0.55] });
            plate(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * cw * 0.92, cy - 0.02, Math.sin(a) * cw * 0.84]; }), 0.012, '#c8b48a');
            for (let i = 0; i < 6 + 3 * k; i++) { const a = i * 2.4, rr = (0.3 + (i % 3) * 0.22) * cw; ball(Math.cos(a) * rr, cy + cw * [0.9, 0.7, 0.55][k] * Math.sqrt(1 - (rr / cw) ** 2) * 0.95, Math.sin(a) * rr * 0.9, 0.045 + 0.02 * k, spot, { n: 2 }); }
            const fy = top - [0.22, 0.2, 0.28][k], fz = [0.12, 0.18 + 0.05, 0.28][k]; look([0.065, 0.1, 0.12][k], fy, fz, 0.05 + 0.005 * k, { brow: k ? '#b8a888' : null }); mouth(fy - 0.12, fz + 0.04, 0.04);
            if (k === 1) { for (const sd of [-1, 1]) blob(sd * 0.2 - 0.05, fy - 0.2, fz - 0.1, sd * 0.2 + 0.05, fy + 0.02, fz + 0.02, 0.8, cap, { n: 2 }); cone([0, cy + cw * 0.7, 0], [0.2, 1, -0.3], 0.26, 0.04, spot); } /* cheek guards cut from the cap, and a plume of spore on the crown: the face stays clear */
            if (k === 2) { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.8; cone([Math.sin(a) * 0.18, fy - 0.14, fz - 0.02 + Math.cos(a) * 0.04], [Math.sin(a) * 0.2, -1, 0.2], 0.4 + (i % 2) * 0.14, 0.04, i % 2 ? '#5f8a3a' : '#7aa04a'); }
              for (const [x, z, h] of [[-0.4, 0.1, 0.22], [0.3, -0.3, 0.28], [0.1, 0.4, 0.18], [-0.2, -0.44, 0.2]]) { const yy = cy + cw * 0.55 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (cw * cw))); tube([[x, yy - 0.04, z], [x, yy + h, z]], [0.03, 0.025], stalk, { cap0: 'none', cap1: 'none' }); blob(x - 0.08, yy + h - 0.02, z - 0.08, x + 0.08, yy + h + 0.08, z + 0.08, 1, cap, { under: spot }); }
              for (let i = 0; i < 8; i++) { const a = i * 2.2; ball(Math.cos(a) * 0.9, cy + 0.3 + (i % 3) * 0.2, Math.sin(a) * 0.7, 0.025, glw, { emis: true, n: 1 }); } }
            bone = 0;
          } else if (P === 'mantisnymph' || P === 'orchidmantis') { // a mantis nymph on two legs, scythe arms folded; grown, its legs bloom into orchid petals
            const big = P === 'orchidmantis', pet = '#f4b8d8', hip = big ? 0.6 : 0.3;
            legs(hip, 0.1, big ? 0.04 : 0.035, bd, 'talon', { digi: true, fc: bd });
            if (big) for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) plate([[sd * 0.1, hip * (0.75 - i * 0.3), 0.0], [sd * 0.3, hip * (0.8 - i * 0.3), -0.06], [sd * 0.28, hip * (0.6 - i * 0.3), 0.06], [sd * 0.12, hip * (0.62 - i * 0.3), 0.04]], 0.02, pet, { edge: '#ffffff' });
            blob(-0.12, hip - 0.04, -0.12, 0.12, hip + 0.3, 0.12, 1, bd, { under: bl });
            blob(-0.16, hip - 0.04, -0.5, 0.16, hip + 0.22, -0.08, 1, bd, { under: bl }); // the abdomen, curled up behind
            tube([[0, hip + 0.26, 0.04], [0, hip + (big ? 0.62 : 0.46), 0.1]], [0.06, 0.05], bd, { cap0: 'none', cap1: 'none' });
            const sh = hip + (big ? 0.6 : 0.44);
            arms(sh, 0.08, big ? 0.36 : 0.24, big ? 0.04 : 0.035, bd, 'none', { fwd: 0.16, out: 0.1, hand: (sd, w) => { tube([[w[0], w[1], w[2]], [w[0], w[1] + (big ? 0.34 : 0.22), w[2] + 0.1]], [0.035, 0.02], bd, { cap0: 'round', cap1: 'round' }); for (let i = 0; i < 3; i++) cone([w[0], w[1] + 0.06 + i * 0.08, w[2] + 0.04], [0, -0.3, 1], 0.06, 0.012, '#f4f0e6'); if (big) plate([[w[0], w[1], w[2]], [w[0] + sd * 0.12, w[1] + 0.18, w[2] - 0.04], [w[0], w[1] + 0.34, w[2] + 0.1]], 0.02, pet); } });
            H(sh + 0.04, 0.1); plate([[-0.18, sh + 0.14, 0.12], [0.18, sh + 0.14, 0.12], [0, sh - 0.12, 0.2]], 0.07, bd);
            look(0.15, sh + 0.14, 0.1, 0.062, { col: hexMix(ac, '#ff6ab0', 0.4) }); if (!big) { ball(0, sh + 0.26, 0.1, 0.06, pet, { n: 2 }); for (let i = 0; i < 4; i++) { const q = i / 4 * 6.28; plate([[Math.cos(q) * 0.03, sh + 0.24, 0.1 + Math.sin(q) * 0.03], [Math.cos(q) * 0.09, sh + 0.34, 0.1 + Math.sin(q) * 0.09], [Math.cos(q + 0.8) * 0.05, sh + 0.3, 0.1 + Math.sin(q + 0.8) * 0.05]], 0.012, '#ffffff'); } } /* real eyes, and on the nymph a bud that has not opened yet */
            for (const sd of [-1, 1]) { tube([[sd * 0.04, sh + 0.18, 0.14], [sd * 0.12, sh + 0.4, 0.2], [sd * 0.22, sh + 0.5, 0.16]], [0.01, 0.008, 0.006], bd, { cap0: 'none', cap1: 'none' }); }
            if (big) for (let i = 0; i < 2; i++) for (const sd of [-1, 1]) plate([[0, sh + 0.18, 0.08], [sd * (0.22 + i * 0.1), sh + 0.34 + i * 0.08, 0.0], [sd * 0.08, sh + 0.3, 0.04]], 0.02, pet);
            bone = 0;
            if (!big) for (const sd of [-1, 1]) plate([[sd * 0.06, hip + 0.3, -0.1], [sd * 0.3, hip + 0.42, -0.3], [sd * 0.34, hip + 0.2, -0.46], [sd * 0.12, hip + 0.1, -0.3]], 0.016, '#7ad04a', { edge: '#4a9a3a' }); /* two leaves where its wings will be */
            if (big) for (const sd of [-1, 1]) plate([[sd * 0.08, hip + 0.2, -0.14], [sd * 0.4, hip + 0.38, -0.36], [sd * 0.3, hip + 0.06, -0.5]], 0.015, hexMix(bd, '#ffffff', 0.4), { edge: pet });
          } else if (P === 'mosssloth') { // a sloth on its hind legs, arms down to its ankles, three long hooks on each hand, moss and flowers on its back
            legs(0.34, 0.16, 0.08, bd, 'paw', { fc: dk }); blob(-0.32, 0.32, -0.28, 0.32, 1.12, 0.26, 1, bd, { under: bl });
            for (let i = 0; i < 9; i++) { const a = i * 2.4; ball(Math.cos(a) * 0.2, 0.6 + (i % 4) * 0.14, -0.22 - Math.abs(Math.sin(a)) * 0.04, 0.09, i % 3 ? '#5f8a3a' : '#7aa04a', { n: 2 }); }
            for (const [y, x] of [[0.9, 0.12], [0.66, -0.14]]) { for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; ball(x + Math.cos(a) * 0.04, y + Math.sin(a) * 0.04, -0.32, 0.03, '#f4a3d2', { n: 1 }); } }
            arms(1.0, 0.3, 0.86, 0.07, bd, 'none', { out: 0.15, hand: (sd, w) => { for (const a of [-1, 0, 1]) curl([w[0] + a * 0.04, w[1], w[2]], [0, -1, 0.3], 0.22, 0.025, '#e8dcc0', [0, 0, 0.8]); } });
            H(1.1); ball(0, 1.26, 0.04, 0.24, bd, { n: 3 }); blob(-0.18, 1.12, 0.12, 0.18, 1.36, 0.28, 1, bl);
            for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.3, x = Math.cos(a) * 0.17, z = 0.04 + Math.sin(a) * 0.17; ball(x, 1.47, z, 0.045, i % 2 ? '#f4a3d2' : '#ffe08a', { n: 2 }); plate([[x, 1.45, z], [x * 1.5, 1.5, z * 1.4 + 0.02], [x * 1.3, 1.44, z * 1.3 - 0.04]], 0.012, '#5f8a3a'); } tube([[0, 1.48, 0.02], [0.02, 1.62, 0.0], [0.08, 1.7, -0.02]], [0.018, 0.014, 0.008], '#5f8a3a', { cap0: 'none', cap1: 'round' }); plate([[0.06, 1.68, -0.02], [0.2, 1.76, 0.0], [0.12, 1.66, 0.04]], 0.012, '#7aa04a'); /* a crown of flowers has taken root on its head, and a sprout */
            for (const sd of [-1, 1]) blob(sd * 0.1 - 0.08, 1.18, 0.22, sd * 0.1 + 0.08, 1.3, 0.29, 0.8, dk, { n: 2 }); look(0.1, 1.24, 0.26, 0.035);
            ball(0, 1.16, 0.3, 0.035, dk, { n: 2 }); tube([[-0.06, 1.1, 0.28], [0, 1.08, 0.3], [0.06, 1.1, 0.28]], [0.01, 0.01, 0.01], dk, { cap0: 'round', cap1: 'round' }); bone = 0;

          // ======== STONE ========
          } else if (P === 'molekit' || P === 'minermole' || P === 'drillmole') { // a star-nosed mole, then a miner with a lamp, then a giant with drills for hands
            const k = P === 'molekit' ? 0 : P === 'minermole' ? 1 : 2, pink = '#f4a3b8';
            const hip = [0.2, 0.34, 0.44][k], top = [0.74, 1.12, 1.5][k], w = [0.26, 0.32, 0.46][k];
            legs(hip, 0.1 + 0.04 * k, 0.05 + 0.025 * k, bd, 'paw', { fc: pink });
            blob(-w, hip - 0.06, -w * 0.85, w, top, w * 0.85, 1, bd, { under: bl, tap: [0.75, 1] });
            if (k === 2) for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) cone([sd * 0.42, 1.24 + i * 0.06, -0.1 + i * 0.1], [sd, 1, 0], 0.3, 0.07, glw, { emis: true });
            if (k === 1) { tube([[0.26, 1.0, -0.24], [-0.24, 0.6, -0.26]], [0.025, 0.025], '#8a6a42', { cap0: 'round', cap1: 'round' }); blob(-0.2, 0.5, -0.5, 0.2, 0.86, -0.22, 0.8, '#8a6a42'); for (let i = 0; i < 3; i++) cone([(i - 1) * 0.1, 0.86, -0.36], [0, 1, 0], 0.16, 0.05, glw, { emis: true }); }
            arms(top - [0.3, 0.36, 0.48][k], w - 0.02, [0.24, 0.42, 0.56][k], [0.05, 0.07, 0.1][k], bd, k === 2 ? 'none' : 'none', { out: 0.25, fwd: 0.08, hand: (sd, wr) => {
              if (k === 2) { const L = 0.6; for (let i = 0; i < 6; i++) hring(wr[0], wr[1] - 0.04 - i * L / 7, wr[2] + 0.06, 0.14 * (1 - i / 7), 0.02, '#c8c0b0'); cone([wr[0], wr[1], wr[2] + 0.06], [0, -1, 0.15], L, 0.15, '#9a948a', { segs: 8 }); }
              else { blob(wr[0] - 0.1 - 0.04 * k, wr[1] - 0.12, wr[2] - 0.04, wr[0] + 0.1 + 0.04 * k, wr[1] + 0.04, wr[2] + 0.12, 0.7, pink, { n: 2 }); for (let i = 0; i < 4; i++) cone([wr[0] + (i - 1.5) * 0.05, wr[1] - 0.1, wr[2] + 0.08], [0, -1, 0.3], 0.1 + 0.03 * k, 0.018, '#f4f0e6'); }
              if (k === 1 && sd > 0) { tube([[wr[0], wr[1] - 0.06, wr[2] + 0.04], [wr[0], wr[1] + 0.44, wr[2] + 0.1]], [0.025, 0.025], '#8a6a42', { cap0: 'round', cap1: 'round' }); tube([[wr[0] - 0.22, wr[1] + 0.4, wr[2] + 0.06], [wr[0], wr[1] + 0.48, wr[2] + 0.1], [wr[0] + 0.22, wr[1] + 0.4, wr[2] + 0.06]], [0.015, 0.03, 0.015], '#8a8890', { cap0: 'round', cap1: 'round' }); } } });
            H(top - 0.2, 0.1); const ny = top - [0.3, 0.34, 0.5][k], nz = w * 0.85;
            for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; tube([[0, ny, nz], [Math.cos(a) * 0.08, ny + Math.sin(a) * 0.08, nz + 0.06]], [0.03, 0.015], pink, { cap0: 'none', cap1: 'round' }); } ball(0, ny, nz + 0.02, 0.05, pink, { n: 2 });
            for (const sd of [-1, 1]) ball(sd * 0.1, ny + 0.12, nz - 0.03, 0.02, '#16121e', { n: 1 });
            if (k >= 1) { blob(-w * 0.8, top - 0.12, -w * 0.7, w * 0.8, top + 0.08, w * 0.7, 0.9, k === 2 ? '#8a8890' : '#e2b84a'); tube([[0, top - 0.02, w * 0.6], [0, top - 0.02, w * 0.74]], [0.06, 0.06], '#3a3230', { cap0: 'none', cap1: 'flat' }); ball(0, top - 0.02, w * 0.76, 0.05, '#fff3b0', { emis: true, n: 2 }); }
            bone = 0;
          } else if (P === 'pangolinpup' || P === 'pangolinknight') { // a pangolin up on its hind legs, overlapping scales; grown, the scales are a knight's armour
            const big = P === 'pangolinknight', sc = hexMix(bd, dk, 0.25), hip = big ? 0.42 : 0.2, top = big ? 1.2 : 0.68;
            legs(hip, 0.11, big ? 0.07 : 0.05, bd, 'paw', { fc: dk, thigh: big });
            blob(-0.22 - 0.06 * big, hip - 0.04, -0.2, 0.22 + 0.06 * big, top, 0.2, 1, bl);
            const rows = big ? 6 : 4; for (let r = 0; r < rows; r++) { const y = hip + (top - hip) * (r + 0.4) / rows, n = 7; for (let i = 0; i < n; i++) { const a = Math.PI * (0.15 + 0.7 * i / (n - 1)) + Math.PI, wx = 0.24 + 0.06 * big; blob(Math.cos(a) * wx - 0.07, y - 0.06, Math.sin(a) * 0.2 - 0.07 + 0.02, Math.cos(a) * wx + 0.07, y + 0.06, Math.sin(a) * 0.2 + 0.05, 0.6, r % 2 ? sc : bd, { n: 2 }); } }
            arms(top - 0.14, 0.2 + 0.06 * big, big ? 0.5 : 0.26, big ? 0.06 : 0.04, bd, 'claw', { fwd: 0.06, cc: dk });
            H(top - 0.06, 0.04); blob(-0.14, top - 0.08, -0.04, 0.14, top + 0.16, 0.24, 1, bl); cone([0, top - 0.02, 0.2], [0, -0.2, 1], 0.14, 0.07, bl); nose(0, top - 0.04, 0.34, 0.02);
            for (let i = 0; i < 3; i++) blob(-0.12 + i * 0.01, top + 0.08 + i * 0.03, -0.1 - i * 0.04, 0.12 - i * 0.01, top + 0.2 + i * 0.03, 0.12 - i * 0.04, 0.6, sc, { n: 2 });
            look(0.08, top + 0.06, 0.18, 0.035, { brow: big ? dk : null }); bone = 0;
            tail([[0, hip + 0.06, -0.18], [0, hip * 0.5, -0.46], [0, 0.08, -0.7], [0, 0.06, -0.86]], [0.12, 0.1, 0.07, 0.03], bd, { tip: () => { bone = 6; for (let i = 0; i < 5; i++) blob(-0.09 + i * 0.012, hip * (0.9 - i * 0.18) + 0.02, -0.26 - i * 0.14, 0.09 - i * 0.012, hip * (0.9 - i * 0.18) + 0.12, -0.12 - i * 0.14, 0.6, sc, { n: 2 }); } });
            if (big) { for (const sd of [-1, 1]) blob(sd * 0.3 - 0.1, top - 0.24, -0.12, sd * 0.3 + 0.1, top - 0.04, 0.12, 0.5, sc, { n: 2 }); for (let i = 0; i < 4; i++) cone([0, top + 0.06 - i * 0.12, -0.2], [0, 0.4, -1], 0.14, 0.04, sc); }
          } else if (P === 'menhir') { // a standing stone that woke: runes glowing down its face, stone hands that float beside it, moss on its crown
            blob(-0.32, 0.0, -0.24, 0.32, 1.7, 0.24, 0.55, bd, { under: hexMix(bd, dk, 0.3), tap: [0.8, 1] });
            blob(-0.26, 1.58, -0.2, 0.24, 1.76, 0.16, 0.9, '#5f8a3a');
            for (const pth of [[[0, 1.16, 0.25], [0, 0.96, 0.26]], [[-0.1, 1.06, 0.255], [0.1, 1.06, 0.255]], [[-0.08, 0.8, 0.26], [0.08, 0.66, 0.26], [-0.08, 0.52, 0.26]], [[0, 0.38, 0.26], [0, 0.22, 0.25]]]) tube(pth, pth.map(() => 0.022), glw, { emis: true, cap0: 'round', cap1: 'round' });
            B(2, 'arm', [-0.5, 1.0, 0], { phase: 0, side: -1 }); blob(-0.66, 0.66, -0.1, -0.44, 0.94, 0.12, 0.5, bd); B(3, 'arm', [0.5, 1.0, 0], { phase: Math.PI, side: 1 }); blob(0.44, 0.66, -0.1, 0.66, 0.94, 0.12, 0.5, bd); bone = 0;
            H(1.3); for (const sd of [-1, 1]) blob(sd * 0.11 - 0.07, 1.36, 0.22, sd * 0.11 + 0.07, 1.4, 0.26, 0.6, glw, { emis: true, n: 1 }); bone = 0;
            B(4, 'leg', [-0.12, 0.1, 0], { phase: 0, len: 0.1 }); B(5, 'leg', [0.12, 0.1, 0], { phase: Math.PI, len: 0.1 }); bone = 0; legLen = 0.1; hover = 0.12;

          // ======== GALE ========
          } else if (P === 'batpup' || P === 'galebat' || P === 'tempestbat') { // a bat pup, a gale bat whose arms are wings, then a tempest lord in a cape of storm
            const k = P === 'batpup' ? 0 : P === 'galebat' ? 1 : 2, mem = hexMix(bd, '#2a2430', 0.55);
            const hip = [0.2, 0.42, 0.56][k], top = [0.62, 1.08, 1.4][k], w = [0.22, 0.22, 0.26][k];
            legs(hip, 0.08 + 0.02 * k, 0.04 + 0.015 * k, dk, 'talon', { fc: dk });
            blob(-w, hip - 0.04, -w * 0.85, w, top, w * 0.85, 1, bd, { under: bl, tap: [0.8, 1] });
            if (k >= 1) fur(0, top - 0.04, 0, w, 0.06, w * 0.8, 14, 0.14, 0.04, [bl, bd]);
            const span = [0.4, 0.9, 1.3][k];
            for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * w, top - 0.12, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd });
              const sh = [sd * w, top - 0.12, 0], el = [sd * (w + span * 0.45), top + span * 0.15, -0.06], wr = [sd * (w + span * 0.85), top - span * 0.1, -0.1];
              tube([sh, el, wr], [0.04 + 0.01 * k, 0.035, 0.025], dk, { cap0: 'round', cap1: 'round' });
              const tips = [0, 1, 2].map(i => [sd * (w + span * (1.0 - i * 0.26)), top - span * (0.3 + i * 0.26), -0.14 - i * 0.04]); const hipP = [sd * (w + 0.02), hip + 0.12, -0.1];
              for (const tip of tips) tube([wr, tip], [0.016, 0.008], dk, { cap0: 'none', cap1: 'round' });
              plate([sh, el, wr], 0.02, mem); const chain = [tips[0], tips[1], tips[2], hipP];
              for (let i = 0; i < 3; i++) { const a = chain[i], b = chain[i + 1], m = [(a[0] + b[0]) / 2 * 0.86 + wr[0] * 0.14, (a[1] + b[1]) / 2 * 0.86 + wr[1] * 0.14, (a[2] + b[2]) / 2]; plate([wr, a, m], 0.02, mem); plate([wr, m, b], 0.02, mem); }
              plate([sh, wr, hipP], 0.02, mem); }
            bone = 0;
            H(top - 0.04); ball(0, top + 0.08, 0.04, [0.22, 0.2, 0.22][k], bd, { n: 3 });
            for (const sd of [-1, 1]) plate([[sd * 0.08, top + 0.18, 0.02], [sd * 0.26, top + 0.18, -0.02], [sd * [0.26, 0.24, 0.3][k], top + [0.44, 0.4, 0.46][k], -0.06]], 0.025, bd, { edge: bl });
            look(0.09, top + 0.1, 0.2, [0.06, 0.05, 0.045][k], { brow: k ? dk : null, glow: k === 2, col: k === 2 ? glw : null });
            if (k >= 1) plate([[-0.04, top + 0.02, 0.24], [0.04, top + 0.02, 0.24], [0, top + 0.1, 0.25]], 0.02, dk); mouth(top - 0.04, 0.22, 0.05); for (const sd of [-1, 1]) cone([sd * 0.03, top - 0.04, 0.22], [0, -1, 0.1], 0.05, 0.012, '#f4f0e6');
            if (k === 2) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; tube([[Math.cos(a) * 0.1, top + 0.3, Math.sin(a) * 0.1], [Math.cos(a + 0.8) * 0.18, top + 0.38, Math.sin(a + 0.8) * 0.18]], [0.02, 0.008], glw, { emis: true, cap0: 'round', cap1: 'round' }); } }
            bone = 0;
            if (k === 2) for (let i = 0; i < 5; i++) plate([[(i - 2) * 0.1, top - 0.1, -0.2], [(i - 2) * 0.16, 0.1, -0.44], [(i - 2) * 0.16 + 0.08, 0.16, -0.4]], 0.02, mem);
          } else if (P === 'lemurkid' || P === 'skylemur') { // a lemur with the big round eyes and the ringed tail; grown, skin sails let it glide
            const big = P === 'skylemur', hip = big ? 0.46 : 0.24, top = big ? 1.06 : 0.66;
            legs(hip, 0.1, big ? 0.06 : 0.045, bd, 'paw', { fc: dk, thigh: true });
            blob(-0.2, hip - 0.04, -0.18, 0.2, top, 0.18, 1, bd, { under: bl, tap: [0.85, 1] });
            arms(top - 0.08, 0.18, big ? 0.5 : 0.3, big ? 0.05 : 0.04, bd, 'paw', { hc: dk });
            if (big) for (const sd of [-1, 1]) plate([[sd * 0.18, top - 0.1, 0], [sd * 0.56, top - 0.36, 0.02], [sd * 0.4, hip, -0.02], [sd * 0.18, hip - 0.02, -0.04]], 0.015, hexMix(bd, bl, 0.4), { edge: dk });
            for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; ball(Math.cos(a) * 0.19, top - 0.02, Math.sin(a) * 0.17, 0.075, '#ffffff', { n: 2 }); } /* a collar of cloud */
            H(top); ball(0, top + 0.18, 0.02, 0.22, bd, { n: 3 }); curl([0, top + 0.38, 0], [0.2, 1, -0.2], 0.24, 0.035, '#8fe8ff', [0.9, -0.3, -0.5], { emis: true }); blob(-0.16, top + 0.04, 0.1, 0.16, top + 0.28, 0.24, 1, '#f4f0e6'); cone([0, top + 0.08, 0.22], [0, -0.2, 1], 0.1, 0.06, dk); nose(0, top + 0.07, 0.31, 0.025);
            for (const sd of [-1, 1]) blob(sd * 0.09 - 0.07, top + 0.14, 0.16, sd * 0.09 + 0.07, top + 0.28, 0.24, 1, dk, { n: 2 });
            look(0.09, top + 0.21, 0.22, 0.065, { col: '#ffb02a' }); ears(0.2, top + 0.32, -0.02, 0.06, bd, dk);
            if (big) fur(0, top + 0.1, 0, 0.22, 0.1, 0.2, 14, 0.1, 0.03, '#f4f0e6'); bone = 0;
            const pts = [], rr = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([0, hip + 0.1 + u * (big ? 1.2 : 0.8) - u * u * 0.2, -0.18 - u * 0.3 + Math.sin(u * 3) * 0.12]); rr.push(0.05 * (1 - u * 0.4)); }
            B(6, 'tail', pts[0]); for (let i = 0; i < 12; i++) tube([pts[i], pts[i + 1]], [rr[i], rr[i + 1]], i % 2 ? dk : '#f4f0e6', { cap0: 'none', cap1: i === 11 ? 'round' : 'none' }); bone = 0;
          } else if (P === 'gibbon') { // a gibbon: arms longer than it is tall, a white ring round its face, a scarf streaming in the wind
            legs(0.4, 0.1, 0.05, bd, 'paw', { fc: dk }); blob(-0.18, 0.38, -0.16, 0.18, 0.96, 0.16, 1, bd, { under: bl });
            arms(0.92, 0.16, 1.1, 0.045, bd, 'paw', { out: 0.38, hc: dk });
            tube([[0.14, 0.96, 0.08], [-0.14, 0.94, 0.1], [-0.18, 0.98, -0.14], [0.06, 1.04, -0.5], [-0.1, 1.1, -0.8]], [0.05, 0.05, 0.045, 0.04, 0.03], ac, { cap0: 'round', cap1: 'round' });
            H(0.96); ball(0, 1.12, 0.02, 0.19, bd, { n: 3 }); ring(0, 1.12, 0.14, 0.15, 0.15, 0.03, '#f4f0e6'); blob(-0.12, 1.0, 0.1, 0.12, 1.22, 0.2, 1, dk);
            look(0.06, 1.15, 0.18, 0.04); nose(0, 1.07, 0.21, 0.02); mouth(1.02, 0.2, 0.04, '#f4f0e6'); bone = 0;

          // ======== FROST ========
          } else if (P === 'penguinchick' || P === 'emperor' || P === 'icegeneral') { /* a chip of pack ice that hatched: a snowball chick with an iceberg tip on its head, a skater whose flippers and feet have grown blades, then a general in ice armour with a lance */
            const k = P === 'penguinchick' ? 0 : P === 'emperor' ? 1 : 2, black = '#243f73', gold = '#9fe8ff', chick = '#8fc4e8', ice = '#9ff2ff';
            const hip = [0.1, 0.16, 0.22][k], top = [0.7, 1.24, 1.6][k], w = [0.3, 0.3, 0.38][k];
            legs(hip, 0.1 + 0.02 * k, 0.04 + 0.01 * k, '#e8903a', 'web', { fc: '#e8903a' });
            blob(-w, hip - 0.04, -w * 0.9, w, top, w * 0.9, 1, k === 0 ? chick : black, { under: k === 0 ? '#eaf6ff' : '#f4f6fa', tap: [0.75, 1] });
            cone([0, hip + 0.1, -w * 0.82], [0, 0.35, -1], 0.14 + 0.08 * k, 0.05, ice, { emis: true }); /* an icicle for a tail */
            if (k) for (const sd of [-1, 1]) blob(sd * 0.12 - 0.018, 0, -0.08, sd * 0.12 + 0.018, 0.035, 0.26, 0.4, ice, { emis: true }); /* skate blades */
            if (k) { blob(-w * 0.72, hip + 0.04, 0.0, w * 0.72, top - 0.2, w * 0.92, 1, '#f4f6fa'); for (let i = 0; i < 3; i++) { const cy = top - 0.42 - i * 0.17, r = 0.06 - i * 0.012; plate([[0, cy + r * 1.5, w * 0.93], [r, cy, w * 0.95], [0, cy - r * 1.5, w * 0.93], [-r, cy, w * 0.95]], 0.012, ice, { emis: true }); } } /* ice diamonds down the chest */
            else ball(0, hip + 0.3, w * 0.86, 0.045, ice, { emis: true });
            if (k === 0) { cone([0, top + 0.18, -0.02], [0.1, 1, -0.2], 0.3, 0.085, ice, { emis: true }); cone([-0.09, top + 0.17, 0.0], [-0.5, 1, -0.1], 0.16, 0.05, '#eaf6ff'); cone([0.1, top + 0.16, -0.04], [0.6, 1, -0.3], 0.13, 0.045, '#eaf6ff'); } /* the tip of the iceberg */
            arms(top - 0.16, w - 0.02, [0.24, 0.5, 0.6][k], [0.05, 0.06, 0.07][k], k === 0 ? chick : black, 'fin', { out: 0.12, hand: k === 1 ? (sd, wr) => { cone([wr[0], wr[1] + 0.06, wr[2]], [sd * 0.35, -1, -0.15], 0.3, 0.055, ice, { emis: true }); } : k === 2 ? (sd, wr) => { if (sd > 0) { tube([[wr[0], wr[1] - 0.5, wr[2] + 0.04], [wr[0], wr[1] + 1.0, wr[2] + 0.14]], [0.03, 0.025], '#c8d8e8', { cap0: 'round', cap1: 'none' }); cone([wr[0], wr[1] + 1.0, wr[2] + 0.14], [0, 1, 0.1], 0.36, 0.08, ice, { emis: true }); } } : null });
            H(top - 0.1); const hy = top + [0.0, 0.1, 0.12][k];
            ball(0, hy, 0.02, [0.24, 0.2, 0.22][k], k === 0 ? chick : black, { n: 3 }); if (k === 0) { blob(-0.17, hy - 0.15, 0.06, 0.17, hy + 0.08, 0.24, 1, '#f4f8ff'); for (const sd of [-1, 1]) ball(sd * 0.2, hy - 0.07, 0.1, 0.035, ice, { emis: true }); }
            if (k === 1) { for (let i = 0; i < 4; i++) cone([0, hy + 0.15 - i * 0.025, 0.1 - i * 0.075], [0, 1, -0.4 - i * 0.35], 0.13 + i * 0.07, 0.045, ice, { emis: true }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; cone([Math.cos(a) * 0.17, hy - 0.17, Math.sin(a) * 0.15], [Math.cos(a), -0.5, Math.sin(a)], 0.1, 0.04, '#f4f8ff'); } } /* a swept crest of shards, a ruff of frost */
            if (k) for (const sd of [-1, 1]) blob(sd * 0.16 - 0.05, hy - 0.16, -0.06, sd * 0.16 + 0.05, hy + 0.02, 0.08, 1, gold, { n: 2 });
            cone([0, hy - 0.02, 0.18], [0, -0.15, 1], [0.1, 0.2, 0.26][k], 0.045, k ? '#ffb347' : '#ffcf7a');
            look([0.085, 0.09, 0.1][k], hy + 0.03, [0.19, 0.15, 0.17][k], [0.058, 0.055, 0.045][k], { col: '#2aa8e8', brow: k === 2 ? '#c8d8e8' : null });
            if (k === 2) { blob(-0.2, hy + 0.1, -0.16, 0.2, hy + 0.24, 0.18, 0.8, '#c8d8e8'); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.07, hy + 0.2, 0.02 - Math.abs(i - 2) * 0.04], [0, 1, -0.2], 0.18 + (i === 2) * 0.1, 0.035, ice, { emis: true }); }
            bone = 0;
            if (k === 2) { for (const sd of [-1, 1]) { blob(sd * w - 0.14, top - 0.26, -0.16, sd * w + 0.14, top - 0.04, 0.16, 0.4, '#c8d8e8'); for (let i = 0; i < 3; i++) cone([sd * (w + 0.06), top - 0.06, -0.08 + i * 0.08], [sd, 1, 0], 0.16, 0.035, ice, { emis: true }); }
              for (let i = 0; i < 5; i++) plate([[(i - 2) * 0.12, top - 0.1, -w * 0.8], [(i - 2) * 0.16, 0.12, -w - 0.12], [(i - 2) * 0.16 + 0.12, 0.14, -w - 0.08]], 0.02, '#3a6ab8'); }
          } else if (P === 'polarcub' || P === 'polarbear') { // a polar cub, then the bear on its hind legs, ice grown over its shoulders like pauldrons
            const big = P === 'polarbear', white = '#f2f4f6', hip = big ? 0.56 : 0.22, top = big ? 1.5 : 0.72, w = big ? 0.46 : 0.3;
            legs(hip, w * 0.5, big ? 0.13 : 0.07, white, 'paw', { fc: '#d8dce4', thigh: true });
            blob(-w, hip - 0.06, -w * 0.85, w, top, w * 0.85, 1, white, { under: '#d8dce4' });
            arms(top - 0.12, w - 0.04, big ? 0.82 : 0.32, big ? 0.13 : 0.07, white, 'claw', { out: 0.15, fwd: 0.08, cc: '#3a3230' });
            if (big) for (const sd of [-1, 1]) { for (let i = 0; i < 5; i++) cone([sd * (w - 0.06), top - 0.06, -0.16 + i * 0.08], [sd * 0.8, 1, (i - 2) * 0.2], 0.22 + (i % 2) * 0.1, 0.06, glw, { emis: true }); }
            { const fy = hip + (top - hip) * 0.55, fz = w * 0.86, fr = big ? 0.1 : 0.07; ball(0, fy, fz - 0.02, fr, '#5fd0ff', { emis: true, n: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; cone([Math.cos(a) * fr * 0.8, fy + Math.sin(a) * fr * 0.8, fz + 0.03], [Math.cos(a), Math.sin(a), 0.35], fr * 1.2, fr * 0.25, '#5fd0ff', { emis: true }); } if (!big) for (const sd of [-1, 1]) cone([sd * (w - 0.04), top - 0.08, 0], [sd, 1, 0], 0.12, 0.04, '#5fd0ff', { emis: true }); } /* a flake of frost on the chest; the cub's shoulders are already budding ice */
            H(top - 0.06, 0.06); const hy = top + (big ? 0.16 : 0.12); ball(0, hy, 0.06, big ? 0.3 : 0.24, white, { n: 3 }); cone([0, hy + (big ? 0.26 : 0.2), 0.1], [0, 1, 0.1], big ? 0.2 : 0.14, 0.045, '#5fd0ff', { emis: true });
            blob(-0.12, hy - 0.14, 0.2, 0.12, hy + 0.02, big ? 0.48 : 0.38, 1, '#e8eaee'); nose(0, hy - 0.02, big ? 0.48 : 0.38, 0.045);
            ears(big ? 0.22 : 0.18, hy + (big ? 0.24 : 0.2), 0.0, big ? 0.07 : 0.07, white, '#d8dce4'); look(big ? 0.12 : 0.1, hy + 0.06, big ? 0.3 : 0.24, big ? 0.04 : 0.055, { brow: big ? '#c8ccd4' : null }); mouth(hy - 0.12, big ? 0.44 : 0.35, 0.04); bone = 0;
            tail([[0, hip + 0.1, -w * 0.8], [0, hip + 0.06, -w * 0.9]], [0.07, 0.05], white);
          } else if (P === 'stoat') { // an ermine in its winter coat, standing tall and nosy, black at the tail tip, a red scarf
            legs(0.3, 0.08, 0.04, '#f4f6fa', 'paw', { fc: '#f4f6fa' }); blob(-0.14, 0.28, -0.14, 0.14, 1.14, 0.14, 1, '#f4f6fa', { under: '#e0e4ea' });
            hring(0, 1.04, 0.0, 0.15, 0.04, '#5fd0ff', { emis: true }); tube([[0.1, 1.02, 0.1], [0.14, 0.86, 0.16], [0.12, 0.76, 0.16]], [0.04, 0.04, 0.012], '#5fd0ff', { cap0: 'round', cap1: 'round', emis: true }); for (let i = 0; i < 5; i++) cone([0, 0.5 + i * 0.12, -0.14], [0, 0.5, -1], 0.1 + (i % 2) * 0.05, 0.03, '#5fd0ff', { emis: true }); /* a scarf of ice, and rime standing up its spine */
            arms(0.92, 0.12, 0.24, 0.03, '#f4f6fa', 'paw', { fwd: 0.1, out: 0.05 });
            H(1.12); ball(0, 1.24, 0.04, 0.15, '#f4f6fa', { n: 3 }); cone([0, 1.2, 0.14], [0, -0.2, 1], 0.12, 0.08, '#f4f6fa'); nose(0, 1.18, 0.27, 0.025);
            ears(0.12, 1.36, 0.0, 0.045, '#f4f6fa', '#f4c8d0'); look(0.07, 1.27, 0.15, 0.04, { col: '#16121e' }); bone = 0;
            tail([[0, 0.34, -0.12], [0, 0.2, -0.36], [0, 0.26, -0.56]], [0.05, 0.05, 0.04], '#f4f6fa', { tip: (p) => { bone = 6; ball(p[0], p[1], p[2] - 0.06, 0.07, '#16121e', { n: 2 }); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28; cone([p[0], p[1], p[2] - 0.08], [Math.cos(a) * 0.6, Math.sin(a) * 0.6, -1], 0.14, 0.025, '#5fd0ff', { emis: true }); } } });

          // ======== SPARK ========
          } else if (P === 'windupbot' || P === 'coilsoldier' || P === 'thundermech') { // a wind-up tin toy, a soldier with coils for arms, a mech with a reactor in its chest
            const k = P === 'windupbot' ? 0 : P === 'coilsoldier' ? 1 : 2, metal = hexMix(bd, '#9aa0b0', 0.5), metal2 = hexMix(metal, '#3a3d48', 0.5), cu = '#c87a3a';
            const hip = [0.18, 0.44, 0.62][k], top = [0.66, 1.2, 1.7][k], w = [0.26, 0.26, 0.46][k];
            legs(hip, w * 0.5, [0.05, 0.06, 0.12][k], metal2, 'boot', { fc: metal2 });
            if (k === 0) ball(0, (hip + top) / 2, 0, (top - hip) / 2 + 0.04, metal, { n: 3 }); else blob(-w, hip - 0.04, -w * 0.7, w, top, w * 0.7, 0.55, metal, { under: metal2 });
            ball(0, (hip + top) / 2 + 0.06, w * (k ? 0.7 : 1) * (k ? 1 : 0.95), [0.07, 0.09, 0.14][k], glw, { emis: true, n: 2 });
            if (k === 0) { tube([[0, 0.44, -0.26], [0, 0.44, -0.38]], [0.02, 0.02], cu, { cap0: 'none', cap1: 'none' }); for (const sd of [-1, 1]) blob(sd * 0.04, 0.38, -0.42, sd * 0.16, 0.5, -0.38, 0.6, cu, { n: 2 }); }
            if (k === 2) for (const sd of [-1, 1]) { tube([[sd * 0.34, top, -0.1], [sd * 0.34, top + 0.36, -0.1]], [0.06, 0.05], metal2, { cap0: 'none', cap1: 'none' }); for (let i = 0; i < 4; i++) hring(sd * 0.34, top + 0.06 + i * 0.08, -0.1, 0.08, 0.018, cu); ball(sd * 0.34, top + 0.42, -0.1, 0.08, glw, { emis: true, n: 2 }); }
            arms(top - 0.1, w, [0.24, 0.56, 0.8][k], [0.04, 0.05, 0.11][k], metal2, k === 2 ? 'fist' : 'paw', { out: 0.15, hc: metal, hand: k === 1 ? (sd, wr) => { for (let i = 0; i < 5; i++) hring(wr[0] - sd * 0.06, wr[1] + 0.12 + i * 0.07, wr[2] - 0.04, 0.065, 0.016, cu); ball(wr[0], wr[1], wr[2], 0.05, glw, { emis: true, n: 2 }); } : null });
            H(top); const hy = top + [0.14, 0.14, 0.12][k];
            blob(-[0.2, 0.18, 0.22][k], hy - 0.14, -0.16, [0.2, 0.18, 0.22][k], hy + 0.16, 0.18, 0.5, metal, { under: metal2 });
            blob(-0.15, hy - 0.04, 0.14, 0.15, hy + 0.06, 0.2, 0.6, '#16121e'); for (const sd of [-1, 1]) ball(sd * 0.07, hy + 0.01, 0.2, 0.03, glw, { emis: true, n: 1 });
            tube([[0, hy + 0.16, 0], [0, hy + 0.32, 0]], [0.015, 0.012], metal2, { cap0: 'none', cap1: 'none' }); ball(0, hy + 0.34, 0, 0.04, glw, { emis: true, n: 1 }); bone = 0;
          } else if (P === 'voltjoey' || P === 'thunderboxer') { // a joey, then a boxing kangaroo with gloves full of lightning
            const big = P === 'thunderboxer', hip = big ? 0.42 : 0.2, top = big ? 1.24 : 0.68;
            legs(hip, 0.12, big ? 0.07 : 0.05, bd, 'big', { fc: bd, digi: true, thigh: true });
            blob(-0.22 - 0.04 * big, hip - 0.06, -0.24, 0.22 + 0.04 * big, top, 0.2, 1, bd, { under: bl, tap: [0.75, 1] });
            if (big) hring(0, top + 0.12, 0, 0.2, 0.03, ac); // a headband
            arms(top - 0.14, 0.18 + 0.04 * big, big ? 0.36 : 0.2, big ? 0.05 : 0.035, bd, big ? 'none' : 'paw', { fwd: 0.18, out: 0.05, hand: big ? (sd, wr) => { ball(wr[0], wr[1] + 0.04, wr[2] + 0.06, 0.13, '#c8302a', { n: 3 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; tube([[wr[0] + Math.cos(a) * 0.12, wr[1] + 0.04 + Math.sin(a) * 0.12, wr[2] + 0.06], [wr[0] + Math.cos(a + 0.4) * 0.22, wr[1] + 0.04 + Math.sin(a + 0.4) * 0.2, wr[2] + 0.12]], [0.015, 0.006], glw, { emis: true, cap0: 'round', cap1: 'round' }); } } : null });
            H(top); const hy = top + (big ? 0.16 : 0.14); ball(0, hy, 0.02, big ? 0.17 : 0.18, bd, { n: 3 }); cone([0, hy - 0.04, 0.12], [0, -0.3, 1], big ? 0.16 : 0.12, 0.08, bl); nose(0, hy - 0.08, big ? 0.28 : 0.24, 0.025);
            for (const sd of [-1, 1]) { plate([[sd * 0.05, hy + 0.12, 0.0], [sd * 0.15, hy + 0.12, -0.02], [sd * 0.2, hy + (big ? 0.34 : 0.3), -0.06]], 0.025, bd, { edge: bl }); }
            look(0.08, hy + 0.04, 0.13, 0.045, { brow: big ? dk : null }); bone = 0;
            tail([[0, hip + 0.04, -0.2], [0, hip * 0.5, -0.5], [0, 0.06, -0.8]], [0.1, 0.08, 0.03], bd, { tip: (p) => { if (big) { bone = 6; plate([[p[0], p[1] + 0.04, p[2] + 0.1], [p[0], p[1] + 0.16, p[2] - 0.04], [p[0], p[1] + 0.1, p[2] - 0.06], [p[0], p[1] + 0.26, p[2] - 0.18]], 0.025, ac, { emis: true }); } } });
          } else if (P === 'conductor') { // a lightning conductor come to life: a copper spike for a head, coils banding its thin body, sparks at its fingers
            const cu = '#c87a3a', metal = hexMix(bd, '#3a3d48', 0.5);
            legs(0.6, 0.08, 0.035, metal, 'boot', { fc: metal }); tube([[0, 0.56, 0], [0, 1.4, 0]], [0.12, 0.1], metal, { cap0: 'flat', cap1: 'flat' });
            for (let i = 0; i < 8; i++) hring(0, 0.66 + i * 0.1, 0, 0.125 - i * 0.002, 0.022, cu);
            arms(1.34, 0.12, 0.7, 0.03, metal, 'paw', { out: 0.4, hc: cu, hand: (sd, w) => { for (let i = 0; i < 3; i++) tube([[w[0], w[1], w[2]], [w[0] + sd * 0.06, w[1] - 0.1, w[2] + 0.04 * i], [w[0] + sd * 0.02, w[1] - 0.18, w[2] + 0.06 * i]], [0.012, 0.01, 0.006], glw, { emis: true, cap0: 'round', cap1: 'round' }); } });
            H(1.4); ball(0, 1.52, 0, 0.14, cu, { n: 3 }); cone([0, 1.62, 0], [0, 1, 0], 0.6, 0.05, cu); ball(0, 2.24, 0, 0.05, glw, { emis: true, n: 2 });
            look(0.06, 1.54, 0.11, 0.035, { glow: true, col: glw }); bone = 0;

          // ======== VOID ========
          } else if (P === 'puppet' || P === 'marionette' || P === 'puppeteer') { // a puppet with button eyes; a masked marionette; then the hand that works the strings
            const k = P === 'puppet' ? 0 : P === 'marionette' ? 1 : 2, wood = '#c89a6a', wood2 = '#8a6a42', str = '#e8e2d4';
            if (k < 2) {
              const hip = k ? 0.5 : 0.24, top = k ? 1.12 : 0.66;
              legs(hip, 0.08, k ? 0.035 : 0.04, wood, 'boot', { fc: wood2 }); for (const sd of [-1, 1]) ball(sd * 0.08, hip * 0.5, 0.03, k ? 0.05 : 0.05, wood2, { n: 2 });
              blob(-0.16, hip - 0.04, -0.12, 0.16, top, 0.12, 0.7, k ? bd : wood, { under: k ? dk : wood2 });
              arms(top - 0.06, 0.14, k ? 0.46 : 0.26, k ? 0.03 : 0.035, wood, 'paw', { out: 0.3 });
              if (k) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; plate([[0, top, 0], [Math.cos(a) * 0.3, top - 0.04, Math.sin(a) * 0.24], [Math.cos(a + 0.4) * 0.26, top - 0.12, Math.sin(a + 0.4) * 0.2]], 0.015, i % 2 ? ac : dk); ball(Math.cos(a + 0.2) * 0.3, top - 0.1, Math.sin(a + 0.2) * 0.24, 0.025, '#e2b84a', { n: 1 }); } }
              H(top); const hy = top + (k ? 0.2 : 0.2); ball(0, hy, 0, k ? 0.17 : 0.2, wood, { n: 3 });
              if (k) { blob(-0.15, hy - 0.16, 0.06, 0.15, hy + 0.14, 0.2, 1, '#f4f0e6'); for (const sd of [-1, 1]) { blob(sd * 0.06 - 0.035, hy + 0.0, 0.18, sd * 0.06 + 0.035, hy + 0.06, 0.21, 0.6, '#16121e', { n: 1 }); ball(sd * 0.06, hy + 0.03, 0.2, 0.015, ac, { emis: true, n: 1 }); } tube([[-0.06, hy - 0.08, 0.19], [0, hy - 0.11, 0.2], [0.06, hy - 0.08, 0.19]], [0.01, 0.01, 0.01], '#16121e', { cap0: 'round', cap1: 'round' }); cone([0, hy + 0.12, 0], [0.4, 1, -0.4], 0.3, 0.08, ac); ball(0.12, hy + 0.38, -0.12, 0.04, '#e2b84a', { n: 1 }); }
              else { for (const sd of [-1, 1]) { ball(sd * 0.08, hy + 0.02, 0.18, 0.05, '#16121e', { n: 2 }); for (let i = 0; i < 4; i++) ball(sd * 0.08 + (i % 2 ? 0.02 : -0.02), hy + 0.02 + (i < 2 ? 0.02 : -0.02), 0.22, 0.008, '#e8e2d4', { n: 1 }); } for (let i = 0; i < 4; i++) tube([[-0.07 + i * 0.045, hy - 0.08, 0.18], [-0.07 + i * 0.045, hy - 0.11, 0.18]], [0.006, 0.006], dk, { cap0: 'none', cap1: 'none' }); tube([[-0.08, hy - 0.095, 0.185], [0.08, hy - 0.095, 0.185]], [0.006, 0.006], dk, { cap0: 'none', cap1: 'none' }); for (let i = 0; i < 6; i++) cone([(i - 2.5) * 0.05, hy + 0.14, -0.04], [(i - 2.5) * 0.2, 1, -0.3], 0.14, 0.03, ac); }
              bone = 0; const by = top + 0.7 + 0.3 * k;
              if (k) { tube([[-0.36, by, 0], [0.36, by, 0]], [0.025, 0.025], wood2, { cap0: 'flat', cap1: 'flat' }); tube([[0, by, -0.2], [0, by, 0.2]], [0.025, 0.025], wood2, { cap0: 'flat', cap1: 'flat' }); }
              for (const [x, y, z] of [[-0.36, top - 0.1, 0.0], [0.36, top - 0.1, 0.0], [0, top + 0.36, 0]]) tube([[x * (k ? 1 : 0.7), y, z], [x * (k ? 1 : 0.7), by + (k ? 0 : 0.3), z]], [0.004, 0.004], str, { cap0: 'none', cap1: 'none' });
            } else { // the puppeteer: tall, cloaked, six hands working the strings of a little puppet that dances in front of it
              const cl = hexMix(bd, dk, 0.45);
              tube([[0, 0.1, 0], [0, 0.9, 0], [0, 1.5, 0.02]], [0.4, 0.28, 0.2], cl, { cap0: 'flat', cap1: 'none' }); legLen = 0.1;
              B(4, 'leg', [-0.12, 0.1, 0], { phase: 0, len: 0.1 }); B(5, 'leg', [0.12, 0.1, 0], { phase: Math.PI, len: 0.1 }); bone = 0;
              for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const y = 1.36 - i * 0.24; if (i === 0) B(sd < 0 ? 2 : 3, 'arm', [sd * 0.2, y, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd });
                const wr = [sd * (0.56 - i * 0.04), y + 0.16 - i * 0.08, 0.3]; tube([[sd * 0.2, y, 0], [sd * 0.42, y - 0.04, 0.12], wr], [0.04, 0.035, 0.03], cl, { cap0: 'round', cap1: 'round' }); ball(wr[0], wr[1], wr[2], 0.045, '#f4f0e6', { n: 2 });
                tube([wr, [sd * 0.1 * (i + 1), 0.7 - i * 0.12, 0.62]], [0.004, 0.004], str, { cap0: 'none', cap1: 'none' }); if (i === 0) bone = 0; }
              H(1.5); blob(-0.24, 1.4, -0.2, 0.24, 1.86, 0.24, 1, cl); blob(-0.15, 1.46, 0.12, 0.15, 1.76, 0.26, 1, '#f4f0e6');
              for (const sd of [-1, 1]) { plate([[sd * 0.03, 1.66, 0.26], [sd * 0.12, 1.66, 0.25], [sd * 0.08, 1.6, 0.26]], 0.01, '#16121e'); ball(sd * 0.075, 1.645, 0.265, 0.012, ac, { emis: true, n: 1 }); }
              tube([[-0.07, 1.54, 0.25], [0, 1.5, 0.26], [0.07, 1.54, 0.25]], [0.008, 0.008, 0.008], '#16121e', { cap0: 'round', cap1: 'round' }); bone = 0;
              ball(0, 0.62, 0.62, 0.07, wood, { n: 2 }); blob(-0.05, 0.4, 0.58, 0.05, 0.56, 0.66, 0.7, ac); for (const sd of [-1, 1]) { tube([[sd * 0.04, 0.42, 0.62], [sd * 0.06, 0.22, 0.62]], [0.012, 0.01], wood, { cap0: 'none', cap1: 'round' }); tube([[sd * 0.05, 0.54, 0.62], [sd * 0.16, 0.5, 0.64]], [0.01, 0.008], wood, { cap0: 'none', cap1: 'round' }); }
              for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cone([Math.cos(a) * 0.38, 0.14, Math.sin(a) * 0.38], [Math.cos(a) * 0.3, -1, Math.sin(a) * 0.3], 0.14, 0.08, cl); }
              hover = 0.08;
            }
          } else if (P === 'ayeaye' || P === 'nightshaman') { // an aye-aye: bat ears, saucer eyes, wild hair, one long finger; grown, a shaman with a bone mask and a staff
            const big = P === 'nightshaman', hip = big ? 0.42 : 0.2, top = big ? 1.06 : 0.6;
            legs(hip, 0.09, big ? 0.05 : 0.04, bd, 'paw', { fc: dk, thigh: true });
            blob(-0.18, hip - 0.04, -0.16, 0.18, top, 0.16, 1, bd, { under: bl }); fur(0, top - 0.1, -0.06, 0.18, 0.2, 0.16, 12, 0.14, 0.03, dk);
            arms(top - 0.06, 0.16, big ? 0.5 : 0.3, 0.035, bd, 'paw', { hc: dk, hand: (sd, w) => { tube([[w[0], w[1], w[2]], [w[0] + sd * 0.02, w[1] - 0.12, w[2] + 0.08], [w[0], w[1] - 0.2, w[2] + 0.1]], [0.012, 0.01, 0.006], dk, { cap0: 'none', cap1: 'round' });
              if (big && sd > 0) { tube([[w[0], w[1] - 0.5, w[2] + 0.04], [w[0], w[1] + 0.6, w[2] + 0.06]], [0.025, 0.025], '#6b4a2e', { cap0: 'round', cap1: 'none' }); ball(w[0], w[1] + 0.66, w[2] + 0.06, 0.07, '#f4f0e6', { n: 2 }); for (let i = 0; i < 4; i++) ball(w[0] + (i - 1.5) * 0.04, w[1] + 0.52, w[2] + 0.1, 0.022, ac, { emis: true, n: 1 }); } } });
            H(top); const hy = top + 0.16; ball(0, hy, 0.02, big ? 0.17 : 0.19, bd, { n: 3 });
            for (const sd of [-1, 1]) plate([[sd * 0.1, hy + 0.06, -0.02], [sd * 0.38, hy + 0.2, -0.06], [sd * 0.3, hy - 0.06, -0.06]], 0.025, dk, { edge: bl });
            if (big) { blob(-0.15, hy - 0.08, 0.06, 0.15, hy + 0.16, 0.2, 0.8, '#f4f0e6'); for (const sd of [-1, 1]) { ball(sd * 0.065, hy + 0.04, 0.18, 0.045, '#16121e', { n: 2 }); ball(sd * 0.065, hy + 0.04, 0.21, 0.025, glw, { emis: true, n: 1 }); } for (let i = 0; i < 5; i++) cone([(i - 2) * 0.06, hy + 0.16, 0.0], [(i - 2) * 0.3, 1, -0.3], 0.2, 0.03, '#f4f0e6'); }
            else { look(0.08, hy + 0.03, 0.15, 0.075, { col: '#ffb02a' }); nose(0, hy - 0.06, 0.2, 0.025); }
            fur(0, hy + 0.1, -0.04, 0.12, 0.08, 0.12, 9, 0.16, 0.025, dk); bone = 0;
            tail([[0, hip + 0.06, -0.16], [0, hip + 0.2, -0.46], [0, hip + 0.5, -0.56]], [0.06, 0.09, 0.05], dk);
          } else if (P === 'mimic') { // a treasure chest with legs: the lid is a jaw, the tongue lolls, eyes glow in the dark inside
            const wood = '#6b4a2e', iron = '#3a3d48', gold = '#e2b84a';
            legs(0.3, 0.2, 0.06, bd, 'talon', { fc: dk });
            blob(-0.42, 0.26, -0.3, 0.42, 0.7, 0.3, 0.3, wood, { n: 2 }); for (const x of [-0.32, 0.32]) blob(x - 0.04, 0.24, -0.32, x + 0.04, 0.72, 0.32, 0.3, iron, { n: 1 });
            blob(-0.2, 0.62, 0.22, 0.2, 0.7, 0.32, 0.4, '#1a0a14');
            for (let i = 0; i < 7; i++) cone([-0.36 + i * 0.12, 0.7, 0.28], [0, 1, 0.2], 0.1, 0.03, '#f4f0e6');
            arms(0.6, 0.42, 0.34, 0.05, bd, 'claw', { out: 0.3, cc: dk });
            H(0.7, -0.3); blob(-0.42, 0.78, -0.32, 0.42, 1.08, 0.28, 0.35, wood, { n: 2 }); for (const x of [-0.32, 0.32]) blob(x - 0.04, 0.76, -0.34, x + 0.04, 1.1, 0.3, 0.3, iron, { n: 1 });
            blob(-0.06, 0.8, 0.26, 0.06, 0.94, 0.32, 0.4, gold, { n: 1 }); for (let i = 0; i < 7; i++) cone([-0.36 + i * 0.12, 0.8, 0.26], [0, -1, 0.2], 0.09, 0.026, '#f4f0e6');
            for (const sd of [-1, 1]) ball(sd * 0.12, 0.74, 0.12, 0.05, ac, { emis: true, n: 2 }); bone = 0;
            tube([[0, 0.66, 0.1], [0, 0.6, 0.36], [0.04, 0.42, 0.44]], [0.07, 0.06, 0.04], '#e04a6a', { cap0: 'round', cap1: 'round' });
            for (let i = 0; i < 4; i++) ball(-0.2 + i * 0.13, 0.7, 0.04 + (i % 2) * 0.06, 0.04, gold, { emis: true, n: 1 });

          // ======== LIGHT ========
          } else if (P === 'prismsprite' || P === 'crystalknight' || P === 'paladin') { // a prism with a face; a knight armoured in crystal; a paladin with wings and a sword of light
            const k = P === 'prismsprite' ? 0 : P === 'crystalknight' ? 1 : 2, cr = hexMix(bd, '#ffffff', 0.4), gold = '#e2b84a';
            if (k === 0) { cone([0, 0.5, 0], [0, 1, 0], 0.5, 0.26, cr, { segs: 6 }); cone([0, 0.5, 0], [0, -1, 0], 0.36, 0.26, cr, { segs: 6 }); ball(0, 0.5, 0, 0.12, glw, { emis: true, n: 2 }); for (let i = 0; i < 3; i++) plate([[0.1, 0.5 + i * 0.04, 0.2], [0.5 + i * 0.1, 0.4 + i * 0.12, 0.3], [0.5 + i * 0.1, 0.36 + i * 0.12, 0.3]], 0.01, ['#ff8a8a', '#ffe45a', '#8ad8ff'][i], { emis: true }); look(0.08, 0.6, 0.16, 0.045); arms(0.56, 0.18, 0.14, 0.03, cr, 'paw'); hover = 0.16; legLen = 0.08; B(4, 'leg', [-0.06, 0.14, 0], { phase: 0, len: 0.1 }); B(5, 'leg', [0.06, 0.14, 0], { phase: Math.PI, len: 0.1 }); bone = 0; }
            else {
              const hip = k === 1 ? 0.5 : 0.66, top = k === 1 ? 1.2 : 1.6, w = k === 1 ? 0.24 : 0.3;
              legs(hip, w * 0.45, k === 1 ? 0.07 : 0.085, cr, 'boot', { fc: k === 2 ? gold : cr, thigh: true });
              blob(-w, hip - 0.04, -w * 0.7, w, top, w * 0.7, 0.8, cr, { under: hexMix(cr, bd, 0.4) });
              for (let i = 0; i < 4; i++) cone([0, hip + 0.2 + i * 0.16, w * 0.68], [0, 0, 1], 0.08, 0.06, glw, { emis: true, segs: 4 });
              for (const sd of [-1, 1]) { blob(sd * w - 0.14, top - 0.2, -0.14, sd * w + 0.14, top + 0.04, 0.14, 0.4, cr); for (let i = 0; i < 3; i++) cone([sd * (w + 0.06), top, -0.06 + i * 0.06], [sd * 0.6, 1, 0], 0.18, 0.05, glw, { emis: true, segs: 4 }); }
              arms(top - 0.1, w + 0.04, k === 1 ? 0.6 : 0.74, 0.06, cr, 'fist', { fwd: 0.1, hc: k === 2 ? gold : cr, hand: (sd, wr) => {
                if (sd < 0) { const r = k === 1 ? 0.28 : 0.32; plate(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + Math.PI / 6; return [wr[0] - 0.08, wr[1] + Math.sin(a) * r, wr[2] + 0.06 + Math.cos(a) * r * 0.5]; }), 0.03, cr, { edge: gold }); ball(wr[0] - 0.12, wr[1], wr[2] + 0.06, 0.07, glw, { emis: true, n: 2 }); }
                else if (k === 2) { tube([[wr[0], wr[1] - 0.06, wr[2] + 0.04], [wr[0], wr[1] + 0.08, wr[2] + 0.06]], [0.03, 0.03], gold, { cap0: 'round', cap1: 'none' }); tube([[wr[0] - 0.12, wr[1] + 0.08, wr[2] + 0.06], [wr[0] + 0.12, wr[1] + 0.08, wr[2] + 0.06]], [0.025, 0.025], gold, { cap0: 'round', cap1: 'round' }); plate([[wr[0] - 0.05, wr[1] + 0.1, wr[2] + 0.06], [wr[0] + 0.05, wr[1] + 0.1, wr[2] + 0.06], [wr[0] + 0.04, wr[1] + 0.86, wr[2] + 0.1], [wr[0], wr[1] + 0.96, wr[2] + 0.1], [wr[0] - 0.04, wr[1] + 0.86, wr[2] + 0.1]], 0.02, glw, { emis: true }); } } });
              H(top); const hy = top + 0.18; blob(-0.17, hy - 0.16, -0.16, 0.17, hy + 0.18, 0.18, 0.7, cr); blob(-0.14, hy - 0.04, 0.14, 0.14, hy + 0.02, 0.19, 0.6, '#16121e'); for (const sd of [-1, 1]) ball(sd * 0.06, hy - 0.01, 0.19, 0.025, glw, { emis: true, n: 1 });
              cone([0, hy + 0.16, -0.02], [0, 1, -0.3], 0.28, 0.05, glw, { emis: true, segs: 4 });
              if (k === 2) ring(0, hy + 0.36, -0.04, 0.2, 0.2, 0.025, '#fff3b0', { emis: true }); bone = 0;
              if (k === 2) for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.16, top - 0.1, -0.2], { side: sd, fold: -0.3 }); for (let i = 0; i < 5; i++) plate([[sd * 0.16, top - 0.1, -0.2], [sd * (0.5 + i * 0.16), top + 0.5 - i * 0.18, -0.34], [sd * (0.44 + i * 0.16), top + 0.3 - i * 0.2, -0.3]], 0.015, i % 2 ? '#fff3b0' : '#ffffff', { emis: true }); bone = 0; }
            }
          } else if (P === 'meerkatpup' || P === 'sunsentinel') { // a meerkat pup on lookout; grown, a sentinel with a sun disc on its brow and a spear
            const big = P === 'sunsentinel', gold = '#e2b84a', hip = big ? 0.36 : 0.18, top = big ? 1.26 : 0.7;
            legs(hip, 0.08, big ? 0.05 : 0.04, bd, 'paw', { fc: dk, thigh: true });
            blob(-0.16, hip - 0.04, -0.14, 0.16, top, 0.14, 1, bd, { under: bl, tap: [0.85, 1] });
            if (big) for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) blob(sd * 0.155 - 0.02, hip + 0.2 + i * 0.12, -0.12, sd * 0.155 + 0.02, hip + 0.24 + i * 0.12, 0.0, 0.6, dk, { n: 1 });
            arms(top - 0.1, 0.13, big ? 0.32 : 0.18, 0.03, bd, 'paw', { fwd: 0.12, out: 0.02, hc: dk, hand: big ? (sd, w) => { if (sd > 0) { tube([[w[0], w[1] - 0.6, w[2]], [w[0], w[1] + 0.7, w[2] + 0.04]], [0.02, 0.02], '#8a6a42', { cap0: 'round', cap1: 'none' }); cone([w[0], w[1] + 0.7, w[2] + 0.04], [0, 1, 0], 0.22, 0.05, gold); } } : null });
            if (big) { hring(0, top - 0.04, 0, 0.16, 0.03, gold); }
            H(top); const hy = top + 0.14; ball(0, hy, 0.02, 0.14, bd, { n: 3 }); cone([0, hy - 0.04, 0.1], [0, -0.3, 1], 0.12, 0.07, bl); nose(0, hy - 0.08, 0.22, 0.02);
            for (const sd of [-1, 1]) blob(sd * 0.065 - 0.05, hy - 0.02, 0.08, sd * 0.065 + 0.05, hy + 0.06, 0.14, 1, dk, { n: 2 }); look(0.065, hy + 0.02, 0.12, 0.035, { col: '#ffb02a' }); ears(0.13, hy + 0.02, -0.02, 0.035, dk, dk);
            if (big) { ring(0, hy + 0.2, -0.02, 0.14, 0.14, 0.025, gold); blob(-0.1, hy + 0.1, -0.03, 0.1, hy + 0.3, 0.0, 1, '#ffd25a', { emis: true }); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cone([Math.cos(a) * 0.14, hy + 0.2 + Math.sin(a) * 0.14, -0.02], [Math.cos(a), Math.sin(a), 0], 0.08, 0.025, gold); } }
            bone = 0; tail([[0, hip + 0.04, -0.12], [0, hip * 0.4, -0.3], [0, 0.04, -0.46]], [0.04, 0.035, 0.015], bd, { tip: (p) => { bone = 6; ball(p[0], p[1], p[2], 0.03, dk, { n: 1 }); } });
          } else if (P === 'sunbear') { // a sun bear: short velvet coat, a gold crescent blazing on its chest, a long tongue for honey
            const black = hexMix(bd, '#2a2420', 0.7), gold = '#ffd25a';
            legs(0.4, 0.18, 0.1, black, 'paw', { fc: black, thigh: true }); blob(-0.36, 0.36, -0.3, 0.36, 1.3, 0.3, 1, black, { under: hexMix(black, bd, 0.3) });
            const moon = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.15 + 0.7 * i / 8); moon.push([Math.cos(a) * 0.22, 1.14 - Math.sin(a) * 0.18, 0.3]); } tube(moon, moon.map((_, i) => 0.02 + 0.04 * Math.sin(i / 8 * Math.PI)), gold, { emis: true, cap0: 'round', cap1: 'round' });
            arms(1.2, 0.34, 0.66, 0.1, black, 'claw', { out: 0.15, fwd: 0.08 });
            for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28; cone([Math.cos(a) * 0.3, 1.26, Math.sin(a) * 0.25], [Math.cos(a), 0.45, Math.sin(a)], 0.2 + (i % 2) * 0.08, 0.05, i % 2 ? gold : '#ff9a2a', { emis: true }); } /* a mane of sun rays round its neck */
            H(1.28); ball(0, 1.46, 0.06, 0.24, black, { n: 3 }); blob(-0.11, 1.32, 0.18, 0.11, 1.46, 0.38, 1, '#c8a070'); nose(0, 1.43, 0.38, 0.04);
            ears(0.2, 1.64, 0.0, 0.06, black, hexMix(black, bd, 0.3)); look(0.09, 1.52, 0.24, 0.035, { col: '#ffb02a' });
            tube([[0, 1.34, 0.34], [0, 1.26, 0.4], [0.02, 1.2, 0.38]], [0.03, 0.025, 0.015], '#e04a6a', { cap0: 'round', cap1: 'round' }); bone = 0;
          }
          break;
        }
        blob(-0.3, 0.5, -0.26, 0.3, 1.27, 0.26, 1, C.body, { under: C.belly, tap: [1.02, 0.82], split: 0.05, soft: 0.35 });
        markings(-0.3, 0.5, -0.26, 0.3, 1.27, 0.26);
        B(1, 'head', [0, 1.25, 0]);
        blob(-0.33, 1.22, -0.3, 0.33, 1.86, 0.3, 1, C.body); eyes(0.14, 1.55, 0.26, f.bigEyes ? 0.1 : 0.075);
        plate([[-0.07, 1.42, 0.3], [0.07, 1.42, 0.3], [0.05, 1.38, 0.3], [-0.05, 1.38, 0.3]], 0.015, C.dark);
        if (f.ears) for (const sd of [-1, 1]) plate([[sd * 0.2, 1.72, 0.0], [sd * 0.32, 1.7, -0.02], [sd * 0.3, 1.98, -0.08], [sd * 0.16, 1.9, -0.04]], 0.035, C.body, { edge: C.belly });
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.17, 1.82, -0.02], [sd * 0.25, 1, 0], 0.36, 0.065, C.accent, [sd * 0.3, -0.2, -0.3]);
        if (f.crest) plate([[0, 1.84, -0.22], [0, 2.14, -0.3], [0, 2.1, 0.0], [0, 1.86, 0.1]], 0.04, C.accent);
        bone = 0;
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.3, 1.1, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd }); tube([[sd * 0.28, 1.12, 0], [sd * 0.4, 0.88, 0.04], [sd * 0.44, 0.64, 0.1]], [0.085, 0.07, 0.06], C.body, { cap0: 'none', cap1: 'round' }); }
        legLen = 0.5;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.14, 0.55, 0], { phase: sd < 0 ? 0 : Math.PI, len: 0.5 }); tube([[sd * 0.13, 0.58, 0], [sd * 0.15, 0.3, 0], [sd * 0.16, 0.1, 0.02]], [0.1, 0.09, 0.085], C.dark, { cap0: 'none', cap1: 'none' }); blob(sd * 0.16 - 0.11, 0, -0.08, sd * 0.16 + 0.11, 0.12, 0.2, 0.55, C.dark, { n: 2 }); }
        bone = 0;
        if (f.tail) { B(6, 'tail', [0, 0.6, -0.25]); tube([[0, 0.6, -0.25], [0, 0.55, -0.55], [0, 0.62, -0.8], [0, 0.72, -0.9]], [0.08, 0.07, 0.05, 0.0005], C.accent, { cap0: 'none', cap1: 'none' }); bone = 0; }
        if (f.wings) wings(0.26, 1.05, -0.18, 0.85);
        if (f.spikes) for (let i = 0; i < 3; i++) cone([0, 1.12 - i * 0.18, -0.28 + i * 0.03], [0, 0.3, -1], 0.16, 0.05, C.accent);
        break;
      }
      case 'serpent': {
        if (form.plan && SRP.has(form.plan)) {
          // Serpents with bodies of their own: snakes, eels, worms, centipedes, a snail, dragons grown from them. Bone 1 is the head;
          // the body sways as one.
          const P = form.plan, dk = C.dark, bl = C.belly, bd = C.body, ac = C.accent, glw = hexMix(C.accent, '#ffffff', 0.3);
          kind = 'serpent'; legLen = 0.5;
          const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, o, false); const lookOld = (ex, ey, ez, er, o = {}) => { for (const sd of [-1, 1]) { ball(sd * ex, ey, ez, er, '#16121e', { n: 3 }); ball(sd * (ex + er * 0.04), ey - er * 0.12, ez + er * 0.5, er * 0.62, o.col || C.eye, { emis: !!o.glow, n: 3 });
            ball(sd * (ex + er * 0.05), ey - er * 0.1, ez + er * 0.78, er * 0.3, '#0a0810', { n: 2 }); ball(sd * (ex - er * 0.22), ey + er * 0.34, ez + er * 0.82, er * 0.3, '#ffffff', { emis: true, n: 2 });
            if (o.brow) blob(sd * ex - er * 1.2, ey + er * 0.8, ez - er * 0.5, sd * ex + er * 1.1, ey + er * 1.2, ez + er * 0.9, 0.5, o.brow, { n: 2 }); } };
          const rgb = (h) => U.hexToRgb(h); let lastBody = null;
          // the body: a path from the head back to the tail; pose 'wave' (S on the ground), 'raise' (front reared up), 'coil' (wound round itself)
          const body = (o) => { const n = o.n || 18, L = o.L || 2.4, r0 = o.r || 0.2, pts = [], rr = [], z0 = o.z0 == null ? 0.6 : o.z0;
            for (let i = 0; i <= n; i++) { const t = i / n; let x, y, z; const rt = r0 * (o.prof ? o.prof(t) : (t < 0.12 ? 0.8 + t * 1.6 : 1 - Math.pow((t - 0.12) / 0.88, 1.6) * 0.92));
              if (o.pose === 'coil') { if (t < (o.neck || 0.2)) { const u = t / (o.neck || 0.2); x = 0; y = (o.rh || 0.7) * (1 - u) + rt + r0 * 1.6 * u; z = z0 * (1 - u * 0.7); }
                else { const u = (t - (o.neck || 0.2)) / (1 - (o.neck || 0.2)), a = u * Math.PI * 2 * (o.turns || 1.6), rad = 0.16 + u * (o.cr || 0.5); x = Math.sin(a) * rad; z = Math.cos(a) * rad * 0.9 - 0.1; y = rt + (1 - u) * r0 * 1.6; } }
              else { const rs = o.raise || 0; if (t < rs) { const u = t / rs; x = 0; y = rt + (o.rh || 0.6) * (1 - u * u); z = z0 - u * (o.lean || 0.2); }
                else { const u = (t - rs) / (1 - rs); x = Math.sin(u * (o.waves || 2) * Math.PI + (o.ph || 0)) * (o.amp || 0.22) * Math.min(1, u * 4 + (rs ? 1 : 0)); y = rt + (o.lift ? o.lift(u) : 0); z = z0 - (rs ? (o.lean || 0.2) : 0) - u * L; } }
              pts.push([x, y, z]); rr.push(i === n ? 0.0005 : [rt * (o.flat || 1), rt]); }
            const top = rgb(o.c || bd), bel = rgb(o.belly || bl), band = o.band ? rgb(o.band) : null, nb = o.bands || 10;
            tube(pts, rr, o.c || bd, { cap0: o.cap0 || 'round', cap1: 'none', segs: o.segs || 10, emis: !!o.emis, shade: (p, nx, ny, nz, t) => { if (ny < -0.35) return bel; if (band && Math.floor(t * nb * 2) % 2 === 1) return band; if (o.shade) { const c = o.shade(p, nx, ny, nz, t); if (c) return rgb(c); } return top; } });
            return (lastBody = { pts, rr, head: pts[0], r: rr[0][1] }); };
          const along = (b, every, fn) => { for (let i = 1; i < b.pts.length - 1; i += every) { const p = b.pts[i], q = b.pts[i + 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], dl = Math.hypot(...d) || 1; fn(p, d.map(v => v / dl), b.rr[i][1], i / (b.pts.length - 1)); } };
          const H = (p) => B(1, 'head', p);
          const snakeHead = (h, s, o = {}) => { const [x, y, z] = h; H([x, y, z - 0.05]); // a wedge with eyes set high, a forked tongue; vipers get a brow, cobras a hood
            blob(x - 0.13 * s, y - 0.07 * s, z - 0.1 * s, x + 0.13 * s, y + 0.08 * s, z + (o.len || 0.26) * s, 0.9, o.c || bd, { under: o.belly || bl, tap: [1, 0.8] });
            look(0.085 * s, y + 0.06 * s, z + 0.06 * s, (o.eye || 0.05) * s, { brow: o.brow, col: o.col, glow: o.glow });
            for (const sd of [-1, 1]) ball(x + sd * 0.035 * s, y + 0.04 * s, z + (o.len || 0.26) * s - 0.01, 0.012 * s, dk, { n: 1 });
            if (o.tongue !== false) plate([[x - 0.012, y - 0.03 * s, z + (o.len || 0.26) * s], [x + 0.012, y - 0.03 * s, z + (o.len || 0.26) * s], [x + 0.03, y - 0.04 * s, z + ((o.len || 0.26) + 0.14) * s], [x, y - 0.035 * s, z + ((o.len || 0.26) + 0.1) * s], [x - 0.03, y - 0.04 * s, z + ((o.len || 0.26) + 0.14) * s]], 0.008, '#d83a4a');
            if (o.extra) o.extra(x, y, z, s); bone = 0; };
          const eelHead = (h, s, o = {}) => { const [x, y, z] = h; H([x, y, z - 0.05]); // blunt and round, a wide mouth, small eyes, a crest that runs into the dorsal fin
            blob(x - 0.15 * s, y - 0.12 * s, z - 0.1 * s, x + 0.15 * s, y + 0.12 * s, z + 0.24 * s, 1, o.c || bd, { under: o.belly || bl });
            tube([[x - 0.12 * s, y - 0.04 * s, z + 0.1 * s], [x, y - 0.06 * s, z + 0.24 * s], [x + 0.12 * s, y - 0.04 * s, z + 0.1 * s]], [0.012, 0.012, 0.012], dk, { cap0: 'round', cap1: 'round' });
            look(0.1 * s, y + 0.06 * s, z + 0.1 * s, (o.eye || 0.04) * s, { col: o.col, glow: o.glow, brow: o.brow }); if (o.teeth) for (let i = 0; i < 5; i++) cone([x + (i - 2) * 0.04 * s, y - 0.04 * s, z + 0.2 * s - Math.abs(i - 2) * 0.03 * s], [0, -1, 0.2], 0.06 * s, 0.015 * s, '#f4f0e6');
            if (o.extra) o.extra(x, y, z, s); bone = 0; };
          const wormHead = (h, s, o = {}) => { const [x, y, z] = h; H([x, y, z - 0.05]); // a round end with a ring of a mouth; the big ones have teeth all the way round
            ball(x, y, z + 0.02 * s, 0.2 * s, o.c || bd, { n: 3 }); if (o.teeth) ball(x, y, z + 0.14 * s, 0.13 * s, '#2a1a20', { n: 2 }); else tube([[x - 0.07 * s, y - 0.04 * s, z + 0.17 * s], [x, y - 0.07 * s, z + 0.2 * s], [x + 0.07 * s, y - 0.04 * s, z + 0.17 * s]], [0.014, 0.014, 0.014], '#2a1a20', { cap0: 'round', cap1: 'round' });
            if (o.teeth) for (let i = 0; i < o.teeth; i++) { const a = i / o.teeth * Math.PI * 2; cone([x + Math.cos(a) * 0.15 * s, y + Math.sin(a) * 0.15 * s, z + 0.17 * s], [-Math.cos(a), -Math.sin(a), 0.6], 0.09 * s, 0.022 * s, '#f4f0e6'); }
            if (o.eyes !== false) look(0.09 * s, y + 0.06 * s, z + 0.14 * s, (o.eye || 0.045) * s, { col: o.col, glow: o.glow });
            if (o.extra) o.extra(x, y, z, s); bone = 0; };
          const hood = (h, s, c, inner, o = {}) => { const [x, y, z] = h; B(13, 'part', [x, y, z]); /* on a joint of its own at the back of the head, so it can lie shut along the neck and swing open */ const w = (o.w || 0.42) * s, ht = (o.h || 0.5) * s; // the cobra's hood, flared behind the head
            plate([[x, y + 0.04, z - 0.12], [x - w * 0.6, y - ht * 0.1, z - 0.14], [x - w, y - ht * 0.5, z - 0.16], [x - w * 0.6, y - ht, z - 0.14], [x, y - ht * 1.1, z - 0.12], [x + w * 0.6, y - ht, z - 0.14], [x + w, y - ht * 0.5, z - 0.16], [x + w * 0.6, y - ht * 0.1, z - 0.14]], 0.025, c, { edge: inner });
            if (o.mark) o.mark(x, y - ht * 0.5, z - 0.11, w, ht); bone = 0; };
          const legsAlong = (b, every, len, c, th) => along(b, every, (p, d, r) => { for (const sd of [-1, 1]) { const side = [d[2] * sd, 0, -d[0] * sd]; tube([[p[0] + side[0] * r * 0.8, p[1] - r * 0.2, p[2] + side[2] * r * 0.8], [p[0] + side[0] * (r + len * 0.6), p[1] + len * 0.2, p[2] + side[2] * (r + len * 0.6)], [p[0] + side[0] * (r + len), 0.02, p[2] + side[2] * (r + len)]], [th, th * 0.8, th * 0.5], c, { cap0: 'round', cap1: 'round', segs: 5 }); } });
          const finAlong = (b, from, to, h, c, o = {}) => { const i0 = Math.max(1, Math.floor(from * (b.pts.length - 1))), i1 = Math.min(b.pts.length - 2, Math.floor(to * (b.pts.length - 1))); // a fin along the back, one panel per segment
            const top = (i) => { const u = (i - i0) / Math.max(1, i1 - i0); return [b.pts[i][0], b.pts[i][1] + b.rr[i][1] * 0.8 + h * Math.sin(Math.min(1, u * 1.2 + 0.1) * Math.PI) * (o.even ? 1 : 0.75 + 0.25 * Math.sin(u * 9)), b.pts[i][2]]; };
            for (let i = i0; i < i1; i++) { const p0 = [b.pts[i][0], b.pts[i][1] + b.rr[i][1] * 0.7, b.pts[i][2]], p1 = [b.pts[i + 1][0], b.pts[i + 1][1] + b.rr[i + 1][1] * 0.7, b.pts[i + 1][2]]; plate([p0, top(i), top(i + 1), p1], 0.02, c, { edge: o.edge, emis: !!o.emis }); } };
          const spikesAlong = (b, every, len, r, c, o = {}) => along(b, every, (p, d, rr, t) => cone([p[0], p[1] + rr * 0.85, p[2]], [0, 1, -0.3], len * (1 - t * (o.taper == null ? 0.6 : o.taper)), r, c, { emis: !!o.emis, segs: o.segs || 6 }));

          // ======== FLAME ========
          if (P === 'emberworm') { const b = body({ L: 1.1, r: 0.14, amp: 0.12, waves: 2, z0: 0.3, band: hexMix(bd, dk, 0.3), bands: 6 }); spikesAlong(b, 3, 0.14, 0.035, glw, { emis: true }); wormHead(b.head, 0.9, { extra: (x, y, z, s) => { for (let i = 0; i < 3; i++) cone([x + (i - 1) * 0.05, y + 0.18 * s, z - 0.02], [(i - 1) * 0.4, 1, -0.3], 0.16, 0.035, i === 1 ? glw : ac, { emis: true }); } }); }
          else if (P === 'fireviper') { const b = body({ L: 2.0, r: 0.16, amp: 0.26, waves: 2.4, z0: 0.5, band: dk, bands: 9, shade: (p, nx, ny, nz, t) => Math.floor(t * 18) % 4 === 0 && ny > 0.4 ? glw : null }); snakeHead(b.head, 1.1, { brow: dk, col: glw, glow: true, extra: (x, y, z, s) => { for (const sd of [-1, 1]) curl([x + sd * 0.08, y + 0.08, z + 0.04], [sd * 0.2, 1, -0.2], 0.2, 0.04, '#e8dcc0', [0, 0, -0.5]); } }); along(b, 3, (p, d, r, t) => { if (t > 0.2 && t < 0.8) cone([p[0], p[1] + r, p[2]], [0, 1, -0.4], 0.12, 0.035, glw, { emis: true }); }); }
          else if (P === 'magmawyrm') { const R = hexMix(bd, '#2a2220', 0.6); const b = body({ L: 3.0, r: 0.28, raise: 0.25, rh: 0.9, lean: 0.3, amp: 0.36, waves: 2.2, z0: 0.6, c: R, belly: '#3a2a24', shade: (p, nx, ny, nz, t) => (Math.floor(t * 30) % 3 === 0 && Math.abs(nx) > 0.5) ? '#ffa23a' : null });
            spikesAlong(b, 2, 0.34, 0.08, '#1e1a1c'); along(b, 4, (p, d, r) => ball(p[0], p[1] + r * 0.6, p[2], r * 0.3, '#ffa23a', { emis: true, n: 1 }));
            snakeHead(b.head, 1.6, { c: R, belly: '#3a2a24', brow: '#1e1a1c', col: '#ffd25a', glow: true, len: 0.32, tongue: false, extra: (x, y, z, s) => { for (const sd of [-1, 1]) { curl([x + sd * 0.12 * s, y + 0.08 * s, z - 0.02], [sd * 0.4, 1, -0.8], 0.5, 0.06, '#1e1a1c', [0, 0.2, -0.6]); for (let i = 0; i < 3; i++) cone([x + sd * 0.13 * s, y - 0.04 * s, z + (0.04 + i * 0.08) * s], [sd, -0.2, 0], 0.1, 0.03, '#1e1a1c'); } for (let i = 0; i < 4; i++) cone([x + (i - 1.5) * 0.06, y - 0.08 * s, z + 0.4 * s], [0, -1, 0.2], 0.1, 0.022, '#f4f0e6'); ball(x, y - 0.06 * s, z + 0.3 * s, 0.06, '#ffd25a', { emis: true, n: 2 }); } }); }
          else if (P === 'cindercentipede' || P === 'magmacentipede') { const big = P === 'magmacentipede', R = big ? hexMix(bd, '#2a2220', 0.5) : bd; const b = body({ L: big ? 2.4 : 1.4, r: big ? 0.15 : 0.1, amp: 0.2, waves: 2.4, z0: 0.4, n: big ? 22 : 16, c: R, band: big ? '#ffa23a' : hexMix(bd, dk, 0.4), bands: big ? 11 : 8, prof: (t) => 1 - t * 0.5, flat: 1.3 });
            legsAlong(b, 1, big ? 0.26 : 0.16, big ? '#1e1a1c' : dk, big ? 0.022 : 0.016); if (big) spikesAlong(b, 2, 0.16, 0.04, '#ffa23a', { emis: true, taper: 0.3 });
            wormHead(b.head, big ? 0.9 : 0.6, { c: R, eyes: false, extra: (x, y, z, s) => { for (const sd of [-1, 1]) { curl([x + sd * 0.08 * s, y - 0.06 * s, z + 0.1 * s], [sd * 0.4, -0.2, 1], 0.3 * s, 0.04 * s, big ? '#1e1a1c' : dk, [-sd * 0.9, 0, 0]); tube([[x + sd * 0.06 * s, y + 0.14 * s, z + 0.04], [x + sd * 0.2 * s, y + 0.4 * s, z + 0.2 * s], [x + sd * 0.3 * s, y + 0.46 * s, z + 0.1 * s]], [0.018, 0.014, 0.008], big ? '#ffa23a' : ac, { emis: big, cap0: 'none', cap1: 'round' }); ball(x + sd * 0.08 * s, y + 0.1 * s, z + 0.12 * s, 0.04 * s, glw, { emis: true, n: 1 }); } } }); }
          else if (P === 'flamecobra') { const b = body({ L: 2.0, r: 0.17, raise: 0.3, rh: 0.95, amp: 0.3, waves: 1.6, z0: 0.3, band: hexMix(bd, dk, 0.3), bands: 8 }); snakeHead(b.head, 1.15, { brow: dk, col: '#ffd25a' }); hood(b.head, 1.2, bd, ac, { mark: (x, y, z, w, h) => { for (let i = 0; i < 3; i++) cone([x + (i - 1) * w * 0.3, y - h * 0.3, z - 0.02], [(i - 1) * 0.3, 1, 0], h * (i === 1 ? 0.8 : 0.6), w * 0.12, i === 1 ? '#ffd25a' : '#ff7a2a', { emis: true }); } }); }

          // ======== TIDE ========
          else if (P === 'elver') { const b = body({ L: 1.2, r: 0.1, amp: 0.16, waves: 2.6, z0: 0.3, c: hexMix(bd, '#ffffff', 0.35) }); finAlong(b, 0.15, 1, 0.08, hexMix(ac, '#ffffff', 0.3)); eelHead(b.head, 0.7, { eye: 0.07 }); }
          else if (P === 'moray' || P === 'leviathan') { const big = P === 'leviathan'; const b = body({ L: big ? 3.4 : 2.2, r: big ? 0.3 : 0.18, raise: big ? 0.22 : 0.18, rh: big ? 1.0 : 0.5, amp: 0.3, waves: 2, z0: 0.6, shade: (p, nx, ny, nz, t) => (!big && ((Math.floor(p[2] * 9) + Math.floor(p[1] * 9)) % 3 === 0)) ? hexMix(bd, dk, 0.4) : null });
            finAlong(b, 0.08, 1, big ? 0.3 : 0.14, ac, { edge: glw }); eelHead(b.head, big ? 1.7 : 1.0, { teeth: true, brow: big ? dk : null, col: big ? glw : '#e8e2a0', glow: big, extra: big ? (x, y, z, s) => { for (const sd of [-1, 1]) { plate([[x + sd * 0.12 * s, y, z - 0.04], [x + sd * 0.4 * s, y + 0.2 * s, z - 0.24 * s], [x + sd * 0.3 * s, y - 0.1 * s, z - 0.2 * s]], 0.025, ac, { edge: glw }); curl([x + sd * 0.1 * s, y + 0.1 * s, z], [sd * 0.3, 1, -1], 0.4 * s, 0.04 * s, glw, [0, 0, -0.5], { emis: true }); } } : null });
            if (big) along(b, 3, (p, d, r) => { for (const sd of [-1, 1]) plate([[p[0] + sd * r * 0.9, p[1], p[2]], [p[0] + sd * (r + 0.24), p[1] - 0.06, p[2] - 0.14], [p[0] + sd * r * 0.9, p[1] - 0.04, p[2] - 0.18]], 0.02, ac); }); }
          else if (P === 'seaslug' || P === 'blueslug') { const big = P === 'blueslug', blue = '#3a8ad8', silver = '#e8f2ff'; const b = body({ L: big ? 1.6 : 1.0, r: big ? 0.16 : 0.14, amp: 0.1, waves: 1.6, z0: 0.3, c: big ? blue : bd, belly: big ? silver : bl, flat: 1.4, prof: (t) => Math.sin(Math.min(1, 0.2 + t) * Math.PI * 0.8) + 0.1 });
            if (!big) along(b, 2, (p, d, r) => { for (let i = 0; i < 3; i++) cone([p[0] + (i - 1) * r * 0.5, p[1] + r * 0.7, p[2]], [(i - 1) * 0.4, 1, 0], 0.16, 0.035, i % 2 ? ac : glw); });
            else for (const t of [0.2, 0.42, 0.64]) { const i = Math.floor(t * (b.pts.length - 1)), p = b.pts[i], r = b.rr[i][1]; for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { const a = (k / 5 - 0.5) * 1.6; tube([[p[0] + sd * r, p[1], p[2]], [p[0] + sd * (r + 0.24 * Math.cos(a)), p[1] + 0.06, p[2] + 0.24 * Math.sin(a)]], [0.03, 0.008], k % 2 ? blue : silver, { cap0: 'round', cap1: 'round' }); ball(p[0] + sd * (r + 0.24 * Math.cos(a)), p[1] + 0.06, p[2] + 0.24 * Math.sin(a), 0.02, '#20307a', { n: 1 }); } }
            wormHead(b.head, big ? 0.7 : 0.6, { c: big ? blue : bd, eye: 0.06, extra: (x, y, z, s) => { for (const sd of [-1, 1]) tube([[x + sd * 0.06, y + 0.14 * s, z], [x + sd * 0.12, y + 0.34 * s, z + 0.04]], [0.025, 0.012], big ? silver : ac, { cap0: 'none', cap1: 'round' }); } }); }
          else if (P === 'seakrait') { const b = body({ L: 2.0, r: 0.15, amp: 0.26, waves: 2.2, z0: 0.4, c: '#e8eef6', band: '#20242e', bands: 12, belly: '#f4d870' }); plate([[b.pts[17][0], b.pts[17][1] + 0.12, b.pts[17][2]], [b.pts[18][0], b.pts[18][1] + 0.16, b.pts[18][2] - 0.12], [b.pts[18][0], b.pts[18][1] - 0.1, b.pts[18][2] - 0.12], [b.pts[16][0], b.pts[16][1] - 0.08, b.pts[16][2]]], 0.02, '#20242e'); snakeHead(b.head, 1.0, { c: '#20242e', belly: '#f4d870', col: ac }); }

          // ======== BLOOM ========
          else if (P === 'inchworm') { const b = body({ L: 1.0, r: 0.13, amp: 0.02, waves: 1, z0: 0.3, lift: (u) => Math.sin(u * Math.PI) * 0.3, band: hexMix(bd, '#ffffff', 0.25), bands: 7 }); wormHead(b.head, 0.8, { extra: (x, y, z, s) => { plate([[x, y + 0.16 * s, z], [x - 0.12, y + 0.34 * s, z - 0.06], [x, y + 0.42 * s, z - 0.08], [x + 0.1, y + 0.32 * s, z - 0.04]], 0.02, ac); } }); }
          else if (P === 'vinesnake' || P === 'blossomserpent') { const big = P === 'blossomserpent', vine = '#3f6b2a'; const b = body({ L: big ? 3.0 : 2.0, r: big ? 0.22 : 0.13, raise: big ? 0.25 : 0, rh: 0.8, amp: 0.3, waves: 2.4, z0: 0.5, shade: (p, nx, ny, nz, t) => Math.floor(t * 24) % 3 === 0 ? vine : null });
            along(b, 2, (p, d, r, t) => { const sd = Math.floor(t * 20) % 2 ? 1 : -1; plate([[p[0] + sd * r * 0.8, p[1] + r * 0.4, p[2]], [p[0] + sd * (r + 0.2), p[1] + r * 0.6 + 0.06, p[2] - 0.06], [p[0] + sd * (r + 0.1), p[1] + r * 0.4, p[2] - 0.14]], 0.015, ac);
              if (big && t < 0.8) { for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ball(p[0] + Math.cos(a) * 0.06, p[1] + r + 0.04 + Math.sin(a) * 0.06, p[2], 0.045, '#f4a3d2', { n: 1 }); } ball(p[0], p[1] + r + 0.04, p[2] + 0.02, 0.035, '#ffe08a', { emis: true, n: 1 }); } });
            snakeHead(b.head, big ? 1.4 : 1.0, { brow: big ? vine : null, len: 0.32, extra: big ? (x, y, z, s) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; plate([[x, y + 0.08 * s, z - 0.06], [x + Math.cos(a) * 0.3, y + 0.08 * s + Math.sin(a) * 0.3, z - 0.12], [x + Math.cos(a + 0.35) * 0.22, y + 0.08 * s + Math.sin(a + 0.35) * 0.22, z - 0.1]], 0.015, k % 2 ? '#f4a3d2' : '#ffd8ec'); } } : null }); }
          else if (P === 'gardensnail' || P === 'mushsnail') { const big = P === 'mushsnail'; const b = body({ L: big ? 1.3 : 0.9, r: big ? 0.16 : 0.12, amp: 0.04, waves: 1, z0: 0.4, c: hexMix(bd, '#c8b48a', 0.5), flat: 1.5, prof: (t) => 1 - t * 0.6 });
            const sh = [0, big ? 0.5 : 0.36, big ? -0.3 : -0.2], R = big ? 0.42 : 0.3; for (let i = 0; i < 4; i++) { const r = R * (1 - i * 0.22); ball(sh[0] + i * 0.02, sh[1] + i * r * 0.5, sh[2] - i * 0.02, r, i % 2 ? ac : hexMix(ac, dk, 0.3), { n: 3 }); }
            if (big) { const top = sh[1] + R * 1.6; tube([[0, top - 0.1, sh[2]], [0, top + 0.24, sh[2]]], [0.08, 0.07], '#f2ead6', { cap0: 'none', cap1: 'none' }); blob(-0.34, top + 0.2, sh[2] - 0.34, 0.34, top + 0.5, sh[2] + 0.34, 1, '#d83a3a', { tap: [1, 0.5] }); for (let i = 0; i < 6; i++) { const a = i * 1.05; ball(Math.cos(a) * 0.2, top + 0.42, sh[2] + Math.sin(a) * 0.2, 0.04, '#fff6e0', { n: 1 }); }
              blob(-0.05, top - 0.04, sh[2] + 0.18, 0.05, top + 0.12, sh[2] + 0.26, 0.4, '#6b4a2e'); ball(0.12, top + 0.08, sh[2] + 0.2, 0.03, '#ffe08a', { emis: true, n: 1 }); }
            wormHead(b.head, big ? 0.7 : 0.6, { c: hexMix(bd, '#c8b48a', 0.5), eyes: false, extra: (x, y, z, s) => { for (const sd of [-1, 1]) { tube([[x + sd * 0.06, y + 0.12 * s, z], [x + sd * 0.12, y + 0.42 * s, z + 0.06]], [0.022, 0.016], hexMix(bd, '#c8b48a', 0.5), { cap0: 'none', cap1: 'none' }); ball(x + sd * 0.12, y + 0.46 * s, z + 0.06, 0.05 * s, '#16121e', { n: 2 }); ball(x + sd * 0.12, y + 0.48 * s, z + 0.1 * s, 0.018, '#ffffff', { emis: true, n: 1 }); } } }); }
          else if (P === 'treepython') { const green = hexMix('#2fa04a', bd, 0.3); const b = body({ pose: 'coil', L: 2.6, r: 0.17, rh: 0.8, z0: 0.3, turns: 1.8, cr: 0.5, c: green, belly: '#e8e24a', shade: (p, nx, ny, nz, t) => (ny > 0.6 && Math.floor(t * 30) % 4 === 0) ? '#f4f4d0' : null }); snakeHead(b.head, 1.1, { c: green, belly: '#e8e24a', col: '#ffcf5a' }); along(b, 4, (p, d, r) => plate([[p[0], p[1] + r * 0.9, p[2]], [p[0] + 0.1, p[1] + r + 0.12, p[2] - 0.04], [p[0], p[1] + r * 0.9, p[2] - 0.12]], 0.015, ac)); }

          // ======== STONE ========
          else if (P === 'earthworm') { const b = body({ L: 1.2, r: 0.12, amp: 0.18, waves: 2.2, z0: 0.3, c: '#d88a8a', band: '#c87070', bands: 12 }); wormHead(b.head, 0.6, { c: '#d88a8a', eye: 0.07 }); }
          else if (P === 'sandworm' || P === 'titanworm') { const big = P === 'titanworm', sand = hexMix(bd, '#c8a870', 0.5); const b = body({ L: big ? 3.2 : 2.0, r: big ? 0.42 : 0.24, raise: 0.3, rh: big ? 1.6 : 0.8, lean: 0.1, amp: 0.3, waves: 1.6, z0: 0.3, c: sand, band: hexMix(sand, dk, 0.25), bands: big ? 14 : 10, belly: hexMix(sand, '#ffffff', 0.2) });
            if (big) along(b, 2, (p, d, r, t) => { if (t > 0.1) for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.6; blob(p[0] + Math.sin(a) * r * 0.8 - 0.1, p[1] + Math.cos(a) * r * 0.8 - 0.06, p[2] - 0.1, p[0] + Math.sin(a) * r * 0.8 + 0.1, p[1] + Math.cos(a) * r * 0.8 + 0.08, p[2] + 0.1, 0.4, '#8a847a', { n: 1 }); } });
            wormHead(b.head, big ? 2.3 : 1.2, { c: sand, eyes: false, teeth: big ? 18 : 10, extra: (x, y, z, s) => { for (let k = 0; k < (big ? 4 : 3); k++) { const a = k / (big ? 4 : 3) * Math.PI * 2 + 0.4; plate([[x + Math.cos(a) * 0.18 * s, y + Math.sin(a) * 0.18 * s, z + 0.12 * s], [x + Math.cos(a) * 0.34 * s, y + Math.sin(a) * 0.34 * s, z + 0.28 * s], [x + Math.cos(a + 0.5) * 0.2 * s, y + Math.sin(a + 0.5) * 0.2 * s, z + 0.16 * s]], 0.02, hexMix(sand, dk, 0.2)); } if (big) for (let k = 0; k < 6; k++) ball(x + Math.cos(k) * 0.1 * s, y + 0.2 * s + (k % 2) * 0.04, z + 0.1 * s - k * 0.02, 0.02 * s, glw, { emis: true, n: 1 }); } }); }
          else if (P === 'pebblemillipede' || P === 'armormillipede') { const big = P === 'armormillipede', R = big ? hexMix(bd, '#6a6470', 0.5) : bd; const b = body({ L: big ? 2.0 : 1.2, r: big ? 0.18 : 0.12, amp: 0.16, waves: 2, z0: 0.3, n: 20, c: R, band: hexMix(R, dk, 0.4), bands: 10, prof: () => 1, flat: 1.15 });
            legsAlong(b, 1, big ? 0.16 : 0.1, dk, big ? 0.018 : 0.012); if (big) along(b, 2, (p, d, r) => { blob(p[0] - r * 1.1, p[1] + r * 0.3, p[2] - 0.08, p[0] + r * 1.1, p[1] + r * 1.2, p[2] + 0.08, 0.5, hexMix(R, '#c8c0b0', 0.3), { n: 1 }); for (const sd of [-1, 1]) cone([p[0] + sd * r, p[1] + r * 0.6, p[2]], [sd, 0.5, 0], 0.12, 0.035, glw, { emis: true, segs: 4 }); });
            wormHead(b.head, big ? 0.8 : 0.55, { c: R, extra: (x, y, z, s) => { for (const sd of [-1, 1]) tube([[x + sd * 0.06, y + 0.14 * s, z + 0.06], [x + sd * 0.2, y + 0.3 * s, z + 0.24 * s]], [0.015, 0.008], dk, { cap0: 'none', cap1: 'round' }); } }); }
          else if (P === 'basilisk') { const R = hexMix(bd, '#7a7470', 0.4); const b = body({ L: 2.4, r: 0.22, raise: 0.25, rh: 0.8, amp: 0.3, waves: 2, z0: 0.4, c: R, shade: (p, nx, ny, nz, t) => ((Math.floor(p[2] * 7) + Math.floor(p[0] * 7)) % 2 === 0 && ny > 0) ? hexMix(R, dk, 0.3) : null });
            spikesAlong(b, 2, 0.22, 0.06, glw, { emis: true, segs: 4 }); snakeHead(b.head, 1.4, { c: R, brow: dk, col: glw, glow: true, eye: 0.06, extra: (x, y, z, s) => { for (let k = 0; k < 5; k++) { const a = (k / 4 - 0.5) * 1.6; cone([x + Math.sin(a) * 0.1, y + 0.1 * s, z - 0.04], [Math.sin(a), 1, -0.6], 0.3, 0.035, '#c8c0b0'); } } }); }

          // ======== GALE ========
          else if (P === 'windribbon') { const b = body({ L: 1.4, r: 0.1, amp: 0.3, waves: 2.6, z0: 0.3, flat: 1.8, lift: (u) => 0.2 + Math.sin(u * 6) * 0.08, c: '#f4f8ff', band: hexMix(ac, '#ffffff', 0.4), bands: 5 }); wormHead(b.head, 0.6, { c: '#f4f8ff', eye: 0.07 }); hover = 0.2; }
          else if (P === 'cloudserpent' || P === 'skydragon') { const big = P === 'skydragon', white = '#f4f8ff'; const b = body({ L: big ? 3.4 : 2.4, r: big ? 0.2 : 0.15, amp: 0.34, waves: 2.6, z0: 0.6, c: big ? hexMix(bd, '#ffffff', 0.2) : white, lift: (u) => 0.3 + Math.sin(u * 7) * 0.18, belly: big ? '#f2d27a' : bl });
            along(b, big ? 2 : 3, (p, d, r, t) => { if (t < 0.92) for (let k = 0; k < 3; k++) ball(p[0] + (k - 1) * r * 0.7, p[1] + r * 0.9, p[2], r * 0.55, white, { n: 2 }); });
            if (big) for (const t of [0.15, 0.6]) { const i = Math.floor(t * (b.pts.length - 1)), p = b.pts[i], r = b.rr[i][1]; for (const sd of [-1, 1]) { tube([[p[0] + sd * r * 0.8, p[1] - r * 0.2, p[2]], [p[0] + sd * (r + 0.16), p[1] - 0.2, p[2] + 0.06], [p[0] + sd * (r + 0.2), p[1] - 0.36, p[2] + 0.1]], [0.04, 0.03, 0.025], hexMix(bd, '#ffffff', 0.2), { cap0: 'round', cap1: 'round' }); for (let k = 0; k < 3; k++) cone([p[0] + sd * (r + 0.2), p[1] - 0.36, p[2] + 0.1], [(k - 1) * 0.5, -0.3, 1], 0.08, 0.015, '#f4f0e6'); } }
            snakeHead(b.head, big ? 1.5 : 1.0, { c: big ? hexMix(bd, '#ffffff', 0.2) : white, len: big ? 0.34 : 0.26, tongue: !big, brow: big ? dk : null, col: big ? glw : null, glow: big, extra: big ? (x, y, z, s) => { for (const sd of [-1, 1]) { curl([x + sd * 0.1 * s, y + 0.08 * s, z - 0.04], [sd * 0.2, 1, -1], 0.5 * s, 0.035 * s, '#f2d27a', [sd * 0.3, 0, -0.4]); tube([[x + sd * 0.06 * s, y - 0.02 * s, z + 0.3 * s], [x + sd * 0.3 * s, y - 0.06 * s, z + 0.24 * s], [x + sd * 0.5 * s, y - 0.2 * s, z + 0.1 * s]], [0.012, 0.01, 0.006], '#f2d27a', { cap0: 'none', cap1: 'none' }); } for (let k = 0; k < 6; k++) ball(x + (k % 2 ? 0.08 : -0.08) * s, y + 0.1 * s - k * 0.02, z - 0.1 * s - k * 0.06, 0.07 * s, white, { n: 2 }); } : null }); hover = 0.3; }
          else if (P === 'flyingsnakelet' || P === 'paradisesnake') { const big = P === 'paradisesnake'; const b = body({ L: big ? 2.2 : 1.3, r: big ? 0.12 : 0.09, amp: 0.3, waves: 3, z0: 0.4, flat: 2.2, lift: (u) => 0.4 + Math.sin(u * 5) * 0.1, c: big ? '#2a2e38' : bd, shade: big ? (p, nx, ny, nz, t) => (ny > 0.3 && Math.floor(t * 24) % 2 === 0) ? (Math.floor(t * 24) % 4 === 0 ? '#e8503a' : '#f2d23a') : null : null });
            if (big) along(b, 3, (p, d, r) => { for (const sd of [-1, 1]) cone([p[0] + sd * r * 2, p[1], p[2]], [sd, 0.1, -0.3], 0.14, 0.03, glw); }); snakeHead(b.head, big ? 0.9 : 0.7, { c: big ? '#2a2e38' : bd, eye: 0.065 }); hover = 0.3; }
          else if (P === 'plumedserpent') { const b = body({ L: 2.6, r: 0.17, amp: 0.3, waves: 2.2, z0: 0.6, lift: (u) => 0.25 + Math.sin(u * 5) * 0.12, c: hexMix(bd, '#2fa04a', 0.4), belly: '#f2d27a', band: hexMix(bd, '#2fa04a', 0.6), bands: 9 });
            along(b, 2, (p, d, r, t) => { if (t < 0.9) for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) plate([[p[0] + sd * r * 0.7, p[1] + r * 0.5, p[2]], [p[0] + sd * (r + 0.3 - k * 0.1), p[1] + r + 0.14 - k * 0.04, p[2] - 0.2], [p[0] + sd * (r + 0.1), p[1] + r * 0.4, p[2] - 0.24]], 0.015, k ? '#e8503a' : ac); });
            snakeHead(b.head, 1.3, { c: hexMix(bd, '#2fa04a', 0.4), belly: '#f2d27a', brow: dk, extra: (x, y, z, s) => { for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.8; plate([[x, y + 0.04 * s, z - 0.08], [x + Math.sin(a) * 0.44, y + 0.04 * s + Math.cos(a) * 0.44, z - 0.24], [x + Math.sin(a + 0.16) * 0.36, y + 0.04 * s + Math.cos(a + 0.16) * 0.36, z - 0.2]], 0.015, k % 3 === 0 ? '#e8503a' : k % 3 === 1 ? ac : '#f2d27a'); } } }); hover = 0.25; }

          // ======== FROST ========
          else if (P === 'frostgrub') { const b = body({ L: 0.9, r: 0.15, amp: 0.08, waves: 1.4, z0: 0.3, c: '#eef6ff', band: '#d0e4f4', bands: 6 }); spikesAlong(b, 2, 0.14, 0.03, glw, { emis: true, segs: 4 }); wormHead(b.head, 0.75, { c: '#eef6ff', eye: 0.065 }); }
          else if (P === 'icesnake' || P === 'glacierwyrm') { const big = P === 'glacierwyrm', ice = hexMix(bd, '#ffffff', 0.35); const b = body({ L: big ? 3.2 : 2.0, r: big ? 0.3 : 0.15, raise: big ? 0.25 : 0, rh: 1.0, amp: 0.3, waves: 2.2, z0: 0.5, c: ice, belly: '#ffffff', shade: (p, nx, ny, nz, t) => ny > 0.5 && Math.floor(t * 20) % 3 === 0 ? glw : null });
            spikesAlong(b, big ? 1 : 2, big ? 0.4 : 0.18, big ? 0.08 : 0.04, glw, { emis: true, segs: 4 }); if (big) along(b, 3, (p, d, r) => { for (const sd of [-1, 1]) cone([p[0] + sd * r * 0.9, p[1] - r * 0.3, p[2]], [sd, -0.4, 0], 0.18, 0.04, glw, { emis: true, segs: 4 }); });
            snakeHead(b.head, big ? 1.7 : 1.0, { c: ice, belly: '#ffffff', col: glw, glow: big, brow: big ? '#c8d8e8' : null, len: big ? 0.32 : 0.26, tongue: !big, extra: (x, y, z, s) => { for (let k = 0; k < (big ? 5 : 3); k++) { const a = (k / ((big ? 5 : 3) - 1) - 0.5) * 1.6; cone([x + Math.sin(a) * 0.08 * s, y + 0.08 * s, z - 0.04], [Math.sin(a), 1, -0.5], (big ? 0.4 : 0.18) * (k === Math.floor((big ? 5 : 3) / 2) ? 1.2 : 1), 0.035 * s, glw, { emis: true, segs: 4 }); } if (big) for (let k = 0; k < 4; k++) cone([x + (k - 1.5) * 0.06 * s, y - 0.08 * s, z + 0.24 * s], [0, -1, 0.1], 0.18, 0.025, glw, { emis: true }); } }); }
          else if (P === 'icicleel' || P === 'auroraeel') { const big = P === 'auroraeel', aur = ['#7ae8c8', '#7ab8f8', '#b88af8', '#f88ad8']; const b = body({ L: big ? 2.4 : 1.4, r: big ? 0.15 : 0.1, amp: 0.3, waves: 2.4, z0: 0.4, c: '#e8f4ff', lift: (u) => big ? 0.25 + Math.sin(u * 5) * 0.1 : 0, shade: big ? (p, nx, ny, nz, t) => ny > 0.2 ? aur[Math.floor(t * 8) % 4] : null : null, emis: false });
            finAlong(b, 0.05, 1, big ? 0.22 : 0.1, big ? '#b8f0ff' : glw, { edge: big ? '#f88ad8' : '#ffffff', emis: big }); eelHead(b.head, big ? 1.0 : 0.7, { c: '#e8f4ff', col: glw, glow: true, eye: 0.06 }); if (big) hover = 0.25; }
          else if (P === 'whiterattler') { const b = body({ L: 2.0, r: 0.16, pose: 'coil', rh: 0.6, turns: 1.6, cr: 0.46, z0: 0.3, c: '#f2f4f6', shade: (p, nx, ny, nz, t) => ny > 0.3 && Math.floor(t * 16) % 2 === 0 ? '#a8b8cc' : null }); const tp = b.pts[b.pts.length - 2]; for (let k = 0; k < 4; k++) blob(tp[0] - 0.05 + k * 0.01, tp[1] + 0.04 + k * 0.06, tp[2] - 0.05, tp[0] + 0.05 - k * 0.01, tp[1] + 0.1 + k * 0.06, tp[2] + 0.05, 0.3, glw, { emis: true, n: 1 }); snakeHead(b.head, 1.1, { c: '#f2f4f6', brow: '#a8b8cc', col: glw }); }

          // ======== SPARK ========
          else if (P === 'wireworm') { const b = body({ L: 1.0, r: 0.1, amp: 0.2, waves: 3, z0: 0.3, c: '#c87a3a', band: '#e8a060', bands: 10 }); wormHead(b.head, 0.6, { c: '#c87a3a', col: glw, glow: true, eye: 0.07, extra: (x, y, z, s) => { for (const sd of [-1, 1]) tube([[x + sd * 0.04, y + 0.12 * s, z], [x + sd * 0.1, y + 0.24 * s, z], [x + sd * 0.06, y + 0.3 * s, z]], [0.012, 0.01, 0.008], glw, { emis: true, cap0: 'none', cap1: 'round' }); } }); }
          else if (P === 'electriceel' || P === 'thundereel') { const big = P === 'thundereel'; const b = body({ L: big ? 3.0 : 2.0, r: big ? 0.22 : 0.15, raise: big ? 0.22 : 0, rh: 0.9, amp: 0.3, waves: 2.2, z0: 0.5, c: hexMix(bd, '#3a3e48', 0.5), belly: '#f2d23a', shade: (p, nx, ny, nz, t) => Math.abs(nx) > 0.7 && Math.floor(t * 30) % 2 === 0 ? glw : null });
            finAlong(b, 0.3, 1, big ? 0.14 : 0.06, glw, { emis: true, even: true }); along(b, big ? 2 : 3, (p, d, r, t) => { if (t > 0.15) plate([[p[0], p[1] + r, p[2] + 0.04], [p[0] + 0.03, p[1] + r + 0.16, p[2]], [p[0], p[1] + r + 0.1, p[2] - 0.02], [p[0] + 0.03, p[1] + r + 0.26, p[2] - 0.08]], 0.02, glw, { emis: true }); });
            eelHead(b.head, big ? 1.5 : 1.0, { c: hexMix(bd, '#3a3e48', 0.5), belly: '#f2d23a', col: glw, glow: true, teeth: big, brow: big ? dk : null, extra: big ? (x, y, z, s) => { for (const sd of [-1, 1]) { curl([x + sd * 0.12 * s, y + 0.08 * s, z - 0.04], [sd * 0.4, 1, -0.6], 0.4 * s, 0.04 * s, glw, [0, 0.4, -0.4], { emis: true }); plate([[x + sd * 0.14 * s, y, z], [x + sd * 0.36 * s, y + 0.2 * s, z - 0.2 * s], [x + sd * 0.3 * s, y - 0.1 * s, z - 0.16 * s]], 0.02, glw, { emis: true }); } } : null }); }
          else if (P === 'coilsnake' || P === 'teslaserpent') { const big = P === 'teslaserpent', cu = '#c87a3a'; const b = body({ pose: 'coil', L: big ? 2.6 : 1.6, r: big ? 0.15 : 0.11, rh: big ? 1.0 : 0.6, turns: big ? 3.2 : 2.4, cr: big ? 0.3 : 0.24, z0: 0.2, c: big ? '#3a3d48' : bd, band: cu, bands: big ? 16 : 10 });
            if (big) { ball(0, b.head[1] + 0.4, b.head[2] - 0.12, 0.14, glw, { emis: true, n: 2 }); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; tube([[Math.cos(a) * 0.14, b.head[1] + 0.4, b.head[2] - 0.12 + Math.sin(a) * 0.14], [Math.cos(a + 0.4) * 0.3, b.head[1] + 0.5, b.head[2] - 0.12 + Math.sin(a + 0.4) * 0.3], [Math.cos(a) * 0.42, b.head[1] + 0.38, b.head[2] - 0.12 + Math.sin(a) * 0.42]], [0.015, 0.012, 0.006], glw, { emis: true, cap0: 'round', cap1: 'round' }); } }
            snakeHead(b.head, big ? 1.2 : 0.9, { c: big ? '#3a3d48' : bd, col: glw, glow: big, brow: big ? cu : null }); }
          else if (P === 'batteryrattler') { const b = body({ L: 2.0, r: 0.16, amp: 0.26, waves: 2.2, z0: 0.4, shade: (p, nx, ny, nz, t) => ny > 0.4 && (Math.floor(t * 14) % 2 === 0) ? hexMix(bd, dk, 0.35) : null }); const tp = b.pts[b.pts.length - 2]; blob(tp[0] - 0.08, tp[1] - 0.02, tp[2] - 0.24, tp[0] + 0.08, tp[1] + 0.14, tp[2], 0.5, '#3a3e48'); blob(tp[0] - 0.081, tp[1] + 0.02, tp[2] - 0.2, tp[0] + 0.081, tp[1] + 0.1, tp[2] - 0.12, 0.5, glw, { emis: true, n: 1 }); tube([[tp[0], tp[1] + 0.06, tp[2] - 0.24], [tp[0], tp[1] + 0.06, tp[2] - 0.3]], [0.03, 0.03], '#c87a3a', { cap0: 'none', cap1: 'flat' }); snakeHead(b.head, 1.1, { brow: dk, col: glw }); }

          // ======== VOID ========
          else if (P === 'shadowgrub') { const b = body({ L: 0.9, r: 0.15, amp: 0.08, waves: 1.4, z0: 0.3, c: hexMix(bd, dk, 0.4), band: dk, bands: 6 }); along(b, 3, (p, d, r) => ball(p[0], p[1] + r * 0.6, p[2], 0.03, glw, { emis: true, n: 1 })); wormHead(b.head, 0.75, { c: hexMix(bd, dk, 0.4), col: glw, glow: true, eye: 0.07 }); }
          else if (P === 'nightadder') { const b = body({ L: 2.0, r: 0.15, amp: 0.26, waves: 2.4, z0: 0.4, c: hexMix(bd, dk, 0.5), shade: (p, nx, ny, nz, t) => ny > 0.5 && Math.floor(t * 16) % 3 === 0 ? glw : null }); along(b, 3, (p, d, r, t) => { if (t < 0.8) tube([[p[0], p[1] + r * 0.8, p[2]], [p[0], p[1] + r + 0.12, p[2] - 0.14], [p[0], p[1] + r + 0.04, p[2] - 0.28]], [0.03, 0.02, 0.004], ac, { emis: true, cap0: 'none', cap1: 'none' }); }); snakeHead(b.head, 1.05, { c: hexMix(bd, dk, 0.5), brow: dk, col: glw, glow: true }); }
          else if (P === 'voidwyrm') { const R = hexMix(bd, '#1a1620', 0.6), pts = [], rr = [], n = 28; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 1.9 + Math.PI * 0.55; pts.push([0, 0.9 + Math.sin(a) * 0.8, Math.cos(a) * 0.8]); rr.push(0.22 * (1 - (i / n) * 0.7)); } // a great ring standing on its edge, biting its own tail
            tube(pts, rr, R, { cap0: 'round', cap1: 'none', segs: 10, shade: (p, nx, ny, nz, t) => U.hexToRgb(Math.floor(t * 28) % 4 === 0 ? glw : Math.abs(nx) > 0.6 ? hexMix(R, ac, 0.3) : R) });
            for (let i = 2; i < n; i += 2) { const p = pts[i], a = i / n * Math.PI * 1.9 + Math.PI * 0.55; cone([0, p[1] + Math.sin(a) * rr[i], p[2] + Math.cos(a) * rr[i]], [0, Math.sin(a), Math.cos(a)], 0.2, 0.05, ac, { emis: true }); }
            const h = pts[0]; snakeHead([h[0], h[1] + 0.04, h[2]], 1.6, { c: R, brow: dk, col: glw, glow: true, len: 0.3, tongue: false, extra: (x, y, z, s) => { for (const sd of [-1, 1]) curl([x + sd * 0.12 * s, y + 0.08 * s, z - 0.04], [sd * 0.5, 1, -0.6], 0.5, 0.05, ac, [sd * 0.3, -0.2, -0.6], { emis: true }); } });
            for (let i = 0; i < 6; i++) { const a = i * 1.05; ball(Math.cos(a) * 0.3, 0.9 + Math.sin(a) * 0.3, 0, 0.04, glw, { emis: true, n: 1 }); } legLen = 0.2; }
          else if (P === 'lamprey' || P === 'abysslamprey') { const big = P === 'abysslamprey'; const b = body({ L: big ? 2.6 : 1.4, r: big ? 0.22 : 0.13, raise: big ? 0.2 : 0, rh: 0.8, amp: 0.26, waves: 2.2, z0: 0.4, c: hexMix(bd, dk, 0.4), shade: (p, nx, ny, nz, t) => (Math.abs(nx) > 0.6 && t < 0.2 && Math.floor(t * 40) % 2 === 0) ? glw : null }); finAlong(b, 0.4, 1, big ? 0.14 : 0.08, ac, { emis: big });
            wormHead(b.head, big ? 1.4 : 0.8, { c: hexMix(bd, dk, 0.4), teeth: big ? 22 : 12, col: glw, glow: true, eye: 0.04, extra: big ? (x, y, z, s) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + k * 0.25; cone([x + Math.cos(a) * 0.08 * s * (1 + k * 0.4), y + Math.sin(a) * 0.08 * s * (1 + k * 0.4), z + 0.15 * s], [-Math.cos(a), -Math.sin(a), 0.3], 0.05 * s, 0.012 * s, glw, { emis: true }); } } : null }); }
          else if (P === 'twohead') { const R = hexMix(bd, dk, 0.3); const pts = [], rr = [], n = 18; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([Math.sin(t * Math.PI * 2) * 0.3, 0.16, 0.6 - t * 1.2]); rr.push(0.15); } tube(pts, rr, R, { cap0: 'none', cap1: 'none', segs: 10, shade: (p, nx, ny, nz, t) => U.hexToRgb(ny < -0.3 ? bl : Math.floor(t * 12) % 2 ? hexMix(R, ac, 0.3) : R) });
            snakeHead([pts[0][0], pts[0][1], pts[0][2]], 1.0, { c: R, col: glw, glow: true }); bone = 0; const t2 = pts[n]; blob(t2[0] - 0.13, t2[1] - 0.07, t2[2] - 0.26, t2[0] + 0.13, t2[1] + 0.08, t2[2] + 0.1, 0.9, R, { under: bl, tap: [0.8, 1] }); look(0.085, t2[1] + 0.06, t2[2] - 0.06, 0.05, { col: ac, glow: true }); for (const sd of [-1, 1]) { ball(sd * 0.085, t2[1] + 0.06, t2[2] - 0.12, 0.05, '#16121e', { n: 2 }); ball(sd * 0.085, t2[1] + 0.06, t2[2] - 0.15, 0.03, ac, { emis: true, n: 1 }); } }

          // ======== LIGHT ========
          else if (P === 'glowworm') { const b = body({ L: 0.9, r: 0.13, amp: 0.1, waves: 1.6, z0: 0.3, c: '#f2ead6', band: '#e8dcc0', bands: 6 }); const tp = b.pts[b.pts.length - 3]; ball(tp[0], tp[1] + 0.04, tp[2], 0.14, '#fff3b0', { emis: true, n: 2 }); wormHead(b.head, 0.7, { c: '#f2ead6', eye: 0.065 }); }
          else if (P === 'goldencobra' || P === 'suncobra') { const big = P === 'suncobra', gold = '#e2b84a'; const b = body({ L: big ? 2.6 : 2.0, r: big ? 0.2 : 0.16, raise: 0.3, rh: big ? 1.2 : 0.9, amp: 0.3, waves: 1.6, z0: 0.3, c: gold, belly: '#fff3c0', band: big ? '#fff3b0' : hexMix(gold, dk, 0.2), bands: 8 });
            snakeHead(b.head, big ? 1.4 : 1.1, { c: gold, belly: '#fff3c0', brow: big ? '#c8902a' : null, col: big ? '#ffffff' : null, glow: big });
            hood(b.head, big ? 1.4 : 1.15, gold, '#fff3b0', { w: big ? 0.5 : 0.4, mark: (x, y, z, w, h) => { if (big) { ring(x, y + h * 0.1, z - 0.02, w * 0.5, w * 0.5, 0.025, '#ffd25a', { emis: true }); blob(x - w * 0.3, y + h * 0.1 - w * 0.3, z - 0.03, x + w * 0.3, y + h * 0.1 + w * 0.3, z - 0.01, 1, '#ffd25a', { emis: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone([x + Math.cos(a) * w * 0.9, y + h * 0.1 + Math.sin(a) * w * 0.9, z - 0.03], [Math.cos(a), Math.sin(a), 0], i % 2 ? 0.14 : 0.24, 0.04, '#ffd25a', { emis: true }); } } else for (const sd of [-1, 1]) { ball(x + sd * w * 0.35, y, z, w * 0.14, '#fff3b0', { n: 2 }); ball(x + sd * w * 0.35, y, z + 0.01, w * 0.07, '#20242e', { n: 1 }); } } }); }
          else if (P === 'lanterneel' || P === 'beaconeel') { const big = P === 'beaconeel'; const b = body({ L: big ? 2.4 : 1.3, r: big ? 0.18 : 0.11, amp: 0.26, waves: 2.2, z0: 0.4, c: hexMix(bd, '#20242e', 0.5), shade: (p, nx, ny, nz, t) => (Math.abs(nx) > 0.6 && Math.floor(t * 20) % 3 === 0) ? '#fff3b0' : null }); finAlong(b, 0.2, 1, big ? 0.14 : 0.07, '#fff3b0', { emis: true });
            eelHead(b.head, big ? 1.3 : 0.8, { c: hexMix(bd, '#20242e', 0.5), col: '#fff3b0', glow: true, eye: 0.05, extra: (x, y, z, s) => { const tp = [x, y + (big ? 0.5 : 0.3) * s, z + 0.24 * s]; tube([[x, y + 0.1 * s, z], [x, y + (big ? 0.5 : 0.32) * s, z + 0.06], tp], [0.02, 0.016, 0.012], hexMix(bd, '#20242e', 0.5), { cap0: 'none', cap1: 'none' }); ball(tp[0], tp[1], tp[2], (big ? 0.12 : 0.07) * s, '#fff3b0', { emis: true, n: 2 }); if (big) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cone([tp[0] + Math.cos(a) * 0.14 * s, tp[1] + Math.sin(a) * 0.14 * s, tp[2]], [Math.cos(a), Math.sin(a), 0], 0.1 * s, 0.02 * s, '#ffd25a', { emis: true }); } } }); }
          else if (P === 'rainbowboa') { const rb = ['#e85a5a', '#f2a23a', '#f2d23a', '#5ad87a', '#5aa8e8', '#9a7ae8']; const b = body({ pose: 'coil', L: 2.6, r: 0.18, rh: 0.7, turns: 1.7, cr: 0.5, z0: 0.3, c: '#c8a070', shade: (p, nx, ny, nz, t) => ny > 0.2 ? rb[Math.floor(t * 18 + nx * 2 + 12) % 6] : null }); snakeHead(b.head, 1.1, { c: '#c8a070', col: '#ffffff' }); along(b, 4, (p, d, r) => ball(p[0], p[1] + r + 0.04, p[2], 0.025, '#ffffff', { emis: true, n: 1 })); }
          /* the plain ones grow their element. A worm is a worm until fire runs down its back or cloud gathers on it: one growth an element, sized to the body, on the Kin that had nothing of their own */
          const el = dominant(sp.elem || [], 1)[0] || 'Stone';
          if (lastBody && ['elver', 'moray', 'seakrait', 'earthworm', 'flyingsnakelet', 'icicleel', 'wireworm', 'batteryrattler', 'lamprey', 'pebblemillipede', 'shadowgrub', 'frostgrub', 'glowworm', 'coilsnake'].includes(P)) { const b = lastBody; bone = 0; const tp = b.pts[b.pts.length - 2];
            along(b, 2, (p, d, r, t) => { if (t < 0.12 || t > 0.9) return; const y = p[1] + r * 0.9, k = Math.max(0.05, r), odd = Math.round(t * 40) % 2;
              if (el === 'Flame') cone([p[0], y, p[2]], [0, 1, -0.5], k * (1.5 + odd), k * 0.45, odd ? '#ffd25a' : '#ff7a2a', { emis: true });
              else if (el === 'Tide') { plate([[p[0], y - k * 0.2, p[2] + k * 0.9], [p[0], y + k * (1.2 + odd * 0.5), p[2] - k * 0.2], [p[0], y - k * 0.2, p[2] - k * 0.9]], 0.014, '#7ad4ff', { edge: '#eaf8ff' }); if (odd) ball(p[0] + k * 1.6, y + k * 1.4, p[2], k * 0.3, '#bfe8ff', { emis: true }); }
              else if (el === 'Bloom') { for (const sd of [-1, 1]) plate([[p[0], y - k * 0.3, p[2]], [p[0] + sd * k * 1.8, y + k * 0.5, p[2] + k * 0.5], [p[0] + sd * k * 2.4, y + k * 0.2, p[2] - k * 0.4], [p[0] + sd * k * 1.4, y - k * 0.1, p[2] - k * 0.7]], 0.014, odd ? '#7ad04a' : '#4a9a3a'); if (odd) ball(p[0], y + k * 0.4, p[2], k * 0.45, '#ff9ac8'); }
              else if (el === 'Stone') blob(p[0] - k * 0.9, y - k * 0.5, p[2] - k * 0.8, p[0] + k * 0.9, y + k * (0.5 + odd * 0.5), p[2] + k * 0.8, 0.25, odd ? '#8a8078' : '#a89a8a', { n: 2 });
              else if (el === 'Gale') { ball(p[0] + (odd ? 1 : -1) * k * 0.9, y + k * 0.2, p[2], k * 0.75, '#ffffff'); ball(p[0] - (odd ? 1 : -1) * k * 0.5, y + k * 0.5, p[2] - k * 0.6, k * 0.55, '#eaf2fa'); }
              else if (el === 'Frost') cone([p[0], y, p[2]], [(odd ? 0.4 : -0.4), 1, -0.3], k * (1.6 + odd * 0.8), k * 0.4, '#8fe6ff', { emis: true });
              else if (el === 'Spark') plate([[p[0], y - k * 0.2, p[2] + k * 0.3], [p[0] + k * 0.5, y + k * 0.9, p[2]], [p[0] - k * 0.1, y + k * 0.8, p[2]], [p[0] + k * 0.5, y + k * (1.9 + odd * 0.6), p[2] - k * 0.4], [p[0] - k * 0.5, y + k * 0.7, p[2] - k * 0.2], [p[0] + k * 0.05, y + k * 0.8, p[2] - k * 0.2]], 0.014, '#ffe65a', { emis: true });
              else if (el === 'Void') { curl([p[0], y, p[2]], [(odd ? 0.5 : -0.5), 1, -0.4], k * 2.2, k * 0.3, '#a65cff', [(odd ? -0.8 : 0.8), 0.2, -0.4], { emis: true }); if (odd) ball(p[0], y + k * 2.4, p[2], k * 0.35, '#3a1a5a'); }
              else if (el === 'Light') { if (odd) hring(p[0], y + k * 1.1, p[2], k * 0.8, k * 0.12, '#ffe9a0', { emis: true }); else ball(p[0], y + k * 0.3, p[2], k * 0.35, '#fff6c8', { emis: true }); } });
            if (tp) ball(tp[0], tp[1] + 0.03, tp[2], 0.06, ({ Flame: '#ffd25a', Tide: '#bfe8ff', Bloom: '#ff9ac8', Stone: '#b8e0f0', Gale: '#ffffff', Frost: '#8fe6ff', Spark: '#ffe65a', Void: '#a65cff', Light: '#fff6c8' })[el] || '#ffffff', { emis: true }); }
          break;
        }
        kind = 'serpent'; sway = { amp: 0.12 * s, freq: 2.4 / s, speed: 4.5, from: 0.5 * s };
        const pts = [], rr = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.sin(t * 5.5) * 0.14 * t, 0.26 - t * 0.04 + Math.sin(t * 7) * 0.05 * t, 0.7 - t * 2.6]); rr.push(i === 10 ? 0.0005 : [0.27 * (1 - t * 0.75), 0.24 * (1 - t * 0.78)]); }
        tube(pts, rr, C.body, { cap0: 'none', cap1: 'none', segs: 10, shade: (p, nx, ny, nz, t) => { const band = Math.floor(t * 11) % 2 === 1; const belly = ny < -0.35; const c0 = U.hexToRgb(belly ? C.belly : band ? C.dark : C.body); return c0; } });
        B(1, 'head', [0, 0.3, 0.7]);
        blob(-0.3, 0.06, 0.6, 0.3, 0.56, 1.25, 0.8, C.body, { under: C.belly, tap: [1, 0.9] });
        eyes(0.19, 0.4, 1.05, f.bigEyes ? 0.09 : 0.07, { brow: C.dark });
        plate([[-0.02, 0.2, 1.25], [0.02, 0.2, 1.25], [0.03, 0.17, 1.5], [0, 0.15, 1.58], [-0.03, 0.17, 1.5]], 0.012, '#d83a4a');
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.16, 0.54, 0.9], [sd * 0.3, 1, -0.4], 0.35, 0.06, C.accent, [sd * 0.3, -0.1, -0.5]);
        if (f.crest) plate([[0, 0.55, 0.65], [0, 0.85, 0.5], [0, 0.95, 0.2], [0, 0.82, -0.1], [0, 0.6, -0.3], [0, 0.45, 0.0], [0, 0.5, 0.4]], 0.035, C.accent);
        bone = 0;
        if (f.spikes) for (let i = 0; i < 6; i++) { const t = i / 6; cone([Math.sin(t * 5.5) * 0.14 * t, 0.47 - t * 0.22, 0.4 - t * 2.2], [0, 1, -0.3], 0.18 * (1 - t * 0.5), 0.05, C.accent); }
        if (f.wings) wings(0.2, 0.42, 0.25, 0.8, { fold: -0.6 });
        legLen = 0.5; break;
      }
      case 'blob': {
        kind = 'blob'; bones[0] = { kind: 'body', piv: [0, 0, 0] };
        const BP = form.plan;
        if (BP) { // a starter with a design of its own: what it is should be plain at a glance
          const glw = hexMix(C.accent, '#ffffff', 0.3), dk = C.dark, bel = C.belly, bl = C.belly, bd = C.body, ac = C.accent;
          const face = (y, z, r, x = 0.17, o = {}) => { LOOK(x, y, z, r, o); if (!o.noMouth) plate([[-0.06, y - r * 1.6, z + 0.04], [0.06, y - r * 1.6, z + 0.04], [0, y - r * 2.1, z + 0.05]], 0.01, dk); };
          const feet = (y, x = 0.2, c = dk) => { for (const sd of [-1, 1]) blob(sd * x - 0.1, 0, -0.04, sd * x + 0.1, y, 0.2, 0.7, c, { n: 2 }); };
          if (BP === 'ember') { // a living flame: a teardrop of fire with a crown that licks upward, little arms, a hot core
            blob(-0.36, 0.06, -0.32, 0.36, 0.7, 0.32, 1, C.body, { under: bel, tap: [0.75, 0.6] }); ball(0, 0.32, 0.18, 0.14, glw, { emis: true, n: 2 });
            for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.6; cone([Math.sin(a) * 0.14, 0.6, -0.02], [Math.sin(a) * 0.6, 1, -0.2], 0.46 - Math.abs(i - 2) * 0.1, 0.1, i % 2 ? C.accent : glw, { emis: true }); }
            for (const sd of [-1, 1]) tube([[sd * 0.32, 0.38, 0.04], [sd * 0.48, 0.3, 0.12]], [0.05, 0.035], C.body, { cap0: 'none', cap1: 'round' }); face(0.46, 0.27, 0.07, 0.12); feet(0.08, 0.16, C.accent); legLen = 0.12;
          } else if (BP === 'coal') { // a lump of coal that woke up: dark facets, glowing cracks, stubby feet, two hot eyes
            blob(-0.38, 0.06, -0.3, 0.38, 0.6, 0.3, 0.35, '#2a2426', { n: 2 }); blob(-0.24, 0.42, -0.2, 0.2, 0.76, 0.18, 0.3, '#352e30', { n: 2 }); blob(0.04, 0.3, -0.1, 0.42, 0.62, 0.26, 0.3, '#2f292b', { n: 2 });
            for (const pth of [[[-0.3, 0.18, 0.31], [-0.18, 0.3, 0.32], [-0.22, 0.44, 0.31]], [[0.1, 0.14, 0.31], [0.2, 0.26, 0.32], [0.32, 0.3, 0.3]], [[-0.1, 0.62, 0.19], [0.0, 0.72, 0.16]]]) tube(pth, pth.map(() => 0.018), glw, { cap0: 'round', cap1: 'round', emis: true });
            for (const sd of [-1, 1]) { ball(sd * 0.12, 0.46, 0.3, 0.05, '#16121e', { n: 2 }); ball(sd * 0.12, 0.46, 0.33, 0.032, glw, { emis: true, n: 1 }); } feet(0.1, 0.2, '#2a2426'); legLen = 0.12;
          } else if (BP === 'jelly') { // a tidepool jelly: a soft dome with a frilled rim and trailing tentacles, it bobs in the air
            blob(-0.42, 0.42, -0.42, 0.42, 0.92, 0.42, 1, C.body, { under: bel }); ring(0, 0.44, 0, 0.42, 0.42, 0.04, glw, { emis: true }); ball(0, 0.68, 0, 0.16, glw, { emis: true, n: 2 });
            for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const x = Math.cos(a) * 0.28, z = Math.sin(a) * 0.28; tube([[x, 0.44, z], [x * 1.1, 0.26, z * 1.1], [x * 0.9, 0.08, z * 0.9 + 0.05]], [0.035, 0.03, 0.015], C.accent, { cap0: 'none', cap1: 'round' }); }
            face(0.66, 0.36, 0.07, 0.15); hover = 0.15; legLen = 0.08;
          } else if (BP === 'hermit') { // a hermit in a spiral shell: claws and eye-stalks out of the doorway
            for (let i = 0; i < 4; i++) { const r = 0.36 - i * 0.07; blob(-r, 0.12 + i * 0.16, -0.3 - i * 0.06, r, 0.12 + i * 0.16 + r * 1.3, -0.3 - i * 0.06 + r * 1.6, 1, i % 2 ? C.body : hexMix(C.body, bel, 0.5), { n: 2 }); }
            for (const sd of [-1, 1]) { blob(sd * 0.2 - 0.1, 0.1, 0.18, sd * 0.2 + 0.1, 0.28, 0.42, 0.8, C.accent, { n: 2 }); cone([sd * 0.2, 0.22, 0.42], [sd * 0.3, 0.3, 1], 0.14, 0.04, C.accent); tube([[sd * 0.08, 0.28, 0.24], [sd * 0.1, 0.5, 0.28]], [0.025, 0.02], C.accent, { cap0: 'none', cap1: 'none' }); ball(sd * 0.1, 0.54, 0.28, 0.06, '#16121e', { n: 2 }); ball(sd * 0.1 - sd * 0.01, 0.56, 0.33, 0.025, '#ffffff', { emis: true, n: 1 }); }
            feet(0.08, 0.26, C.accent); legLen = 0.1;
          } else if (BP === 'bubble') { // a bubble with a fish inside it: a clear ball, fins poking through, bubbles trailing up
            blob(-0.4, 0.1, -0.4, 0.4, 0.9, 0.4, 1, hexMix(C.body, '#ffffff', 0.35), { under: bel }); for (const sd of [-1, 1]) plate([[sd * 0.36, 0.5, 0], [sd * 0.56, 0.62, -0.12], [sd * 0.5, 0.36, -0.08]], 0.025, C.accent, { edge: glw });
            plate([[0, 0.86, -0.1], [0, 1.06, -0.24], [0, 0.88, -0.32]], 0.025, C.accent); for (let i = 0; i < 4; i++) ball(0.2 + i * 0.05, 0.9 + i * 0.16, -0.1 - i * 0.04, 0.05 - i * 0.008, '#e8fbff', { emis: true, n: 1 });
            face(0.56, 0.36, 0.09, 0.15); hover = 0.12; legLen = 0.06;
          } else if (BP === 'seed') { // a seed pod: an acorn body under a cap with a stem and one new leaf
            blob(-0.34, 0.08, -0.32, 0.34, 0.66, 0.32, 1, C.body, { under: bel, tap: [0.9, 1] }); blob(-0.4, 0.56, -0.38, 0.4, 0.82, 0.38, 0.85, hexMix(C.dark, '#5a3a22', 0.5), { n: 2 });
            tube([[0, 0.8, 0], [0.04, 0.96, -0.02]], [0.04, 0.03], '#5a3a22', { cap0: 'none', cap1: 'round' }); plate([[0.04, 0.94, -0.02], [0.26, 1.06, -0.06], [0.14, 0.92, 0.0]], 0.02, C.accent);
            face(0.4, 0.3, 0.075, 0.13); feet(0.1, 0.16); legLen = 0.12;
          } else if (BP === 'bulb') { // a bulb with roots for feet and a green shoot on top
            blob(-0.38, 0.14, -0.36, 0.38, 0.74, 0.36, 1, bel, { under: C.body, tap: [0.55, 1] }); for (let i = 0; i < 3; i++) plate([[0, 0.7, 0], [(i - 1) * 0.22, 1.08 + (i === 1 ? 0.12 : 0), -0.04], [(i - 1) * 0.1, 0.86, 0.04]], 0.025, C.accent);
            for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.4; tube([[Math.sin(a) * 0.2, 0.16, Math.cos(a) * 0.1], [Math.sin(a) * 0.36, 0.02, Math.cos(a) * 0.2]], [0.03, 0.012], '#8a6a42', { cap0: 'none', cap1: 'round' }); }
            face(0.42, 0.33, 0.075, 0.14); legLen = 0.06;
          } else if (BP === 'pebble') { // a river pebble with a cushion of moss on its back, sleepy eyes, little stone feet
            blob(-0.44, 0.08, -0.36, 0.44, 0.52, 0.36, 1, C.body, { under: hexMix(C.body, C.dark, 0.3) }); blob(-0.26, 0.44, -0.24, 0.24, 0.58, 0.16, 0.9, '#5f8a3a', { n: 2 });
            for (const sd of [-1, 1]) { blob(sd * 0.16 - 0.07, 0.3, 0.33, sd * 0.16 + 0.07, 0.36, 0.37, 0.7, '#16121e', { n: 1 }); } feet(0.08, 0.24, hexMix(C.body, C.dark, 0.3)); legLen = 0.1;
          } else if (BP === 'geode') { // a rough grey rock split open at the front: crystals glowing inside
            blob(-0.42, 0.06, -0.38, 0.42, 0.72, 0.36, 0.45, '#6a6470', { n: 2 }); blob(-0.3, 0.16, 0.14, 0.3, 0.6, 0.4, 0.6, '#2a2430', { n: 2 });
            for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; cone([Math.cos(a) * 0.1, 0.38 + Math.sin(a) * 0.1, 0.28], [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 1], 0.26, 0.08, glw, { emis: true }); } ball(0, 0.38, 0.34, 0.08, glw, { emis: true, n: 2 });
            for (const sd of [-1, 1]) { ball(sd * 0.26, 0.6, 0.26, 0.05, '#16121e', { n: 2 }); ball(sd * 0.26, 0.61, 0.3, 0.02, '#ffffff', { emis: true, n: 1 }); } feet(0.08, 0.24, '#6a6470'); legLen = 0.1;
          } else if (BP === 'puff') { // a puff of cloud with a face, tufts all round, drifting
            for (const [x, y, z, r] of [[0, 0.5, 0, 0.32], [-0.3, 0.42, -0.04, 0.22], [0.3, 0.42, -0.04, 0.22], [-0.14, 0.7, -0.08, 0.2], [0.16, 0.7, -0.06, 0.2], [0, 0.34, -0.2, 0.22]]) ball(x, y, z, r, '#f4f8ff', { n: 3 });
            face(0.5, 0.3, 0.07, 0.12); for (const sd of [-1, 1]) ball(sd * 0.22, 0.42, 0.28, 0.04, '#ffb0c8', { n: 1 }); hover = 0.2; legLen = 0.06;
          } else if (BP === 'snowball') { /* a flurry that packed itself into a body: a frost heart glowing through its belly, horns of ice, mittens of snow that hang in the air beside it, a scarf made of wind */
            const snow = '#f4f8ff', ice = '#5fd0ff';
            blob(-0.32, 0.02, -0.3, 0.32, 0.62, 0.3, 1, snow, { under: '#d8e6f8' }); ball(0, 0.3, 0.2, 0.11, ice, { emis: true, n: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; cone([Math.cos(a) * 0.1, 0.3 + Math.sin(a) * 0.1, 0.27], [Math.cos(a), Math.sin(a), 0.4], 0.07, 0.02, ice, { emis: true }); } /* the frost heart, with a flake's six points */
            ball(0, 0.78, 0.02, 0.24, snow, { n: 3 });
            for (const sd of [-1, 1]) { curl([sd * 0.13, 0.96, -0.02], [sd * 0.5, 1, -0.2], 0.3, 0.05, ice, [sd * 0.3, 0.2, -0.5], { emis: true }); ball(sd * 0.5, 0.42 + sd * 0.04, 0.1, 0.1, snow, { n: 2 }); ball(sd * 0.56, 0.47 + sd * 0.04, 0.16, 0.045, snow, { n: 2 }); ball(sd * 0.2, 0.7, 0.2, 0.035, '#ffc8d8', { n: 2 }); }
            cone([0, 1.0, 0], [0, 1, -0.2], 0.2, 0.05, ice, { emis: true });
            { const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.28; pts.push([Math.cos(a) * 0.2, 0.6 + Math.sin(a * 2) * 0.015, Math.sin(a) * 0.19 + 0.01]); } tube(pts, pts.map(() => 0.04), ice, { cap0: 'none', cap1: 'none', segs: 6 }); tube([[0.16, 0.6, -0.1], [0.34, 0.66, -0.3], [0.5, 0.58, -0.46], [0.66, 0.66, -0.56]], [0.04, 0.035, 0.028, 0.006], ice, { cap0: 'none', cap1: 'none' }); }
            face(0.82, 0.19, 0.055, 0.085, { col: '#2aa8e8' }); for (const sd of [-1, 1]) ball(sd * 0.14, 0.03, 0.1, 0.1, '#d8e6f8', { n: 2 }); legLen = 0.04;
          } else if (BP === 'icicle') { // an icicle on two feet: a spike of clear ice with a face in it
            cone([0, 0.12, 0], [0, 1, 0], 1.0, 0.3, hexMix(C.body, '#ffffff', 0.3)); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; cone([Math.cos(a) * 0.14, 0.16, Math.sin(a) * 0.14], [Math.cos(a), 1.6, Math.sin(a)], 0.4, 0.08, glw, { emis: true }); }
            face(0.42, 0.18, 0.06, 0.09); feet(0.1, 0.14, C.accent); legLen = 0.12;
          } else if (BP === 'spark') { // a spark with a face: a bright core with five points of lightning
            ball(0, 0.5, 0, 0.26, C.body, { n: 3 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; cone([Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2, 0], [Math.cos(a), Math.sin(a), 0.05], 0.3, 0.09, i % 2 ? C.accent : glw, { emis: true }); }
            face(0.54, 0.24, 0.06, 0.1); hover = 0.12; legLen = 0.06;
          } else if (BP === 'bug') { // a battery beetle: a split shell, a coiled antenna that glows, six little legs
            blob(-0.3, 0.12, -0.36, 0.3, 0.5, 0.3, 1, C.body, { under: bel }); for (const sd of [-1, 1]) plate([[sd * 0.02, 0.5, 0.28], [sd * 0.32, 0.4, 0.1], [sd * 0.3, 0.32, -0.34], [sd * 0.02, 0.48, -0.36]], 0.025, C.accent, { edge: dk });
            ball(0, 0.36, 0.34, 0.16, dk, { n: 2 }); for (const sd of [-1, 1]) { tube([[sd * 0.06, 0.46, 0.4], [sd * 0.16, 0.66, 0.44], [sd * 0.1, 0.76, 0.4], [sd * 0.18, 0.84, 0.44]], [0.015, 0.015, 0.015, 0.012], glw, { cap0: 'none', cap1: 'round', emis: true }); ball(sd * 0.18, 0.86, 0.44, 0.035, glw, { emis: true, n: 1 }); for (let i = 0; i < 3; i++) tube([[sd * 0.22, 0.2, 0.18 - i * 0.2], [sd * 0.38, 0.04, 0.2 - i * 0.2]], [0.02, 0.015], dk, { cap0: 'none', cap1: 'round' }); }
            for (const sd of [-1, 1]) { ball(sd * 0.08, 0.42, 0.47, 0.035, glw, { emis: true, n: 1 }); } legLen = 0.06;
          } else if (BP === 'wisp') { // a shadow wisp: a little ghost with a long trailing tail and lamp eyes, floating
            blob(-0.3, 0.42, -0.28, 0.3, 0.96, 0.28, 1, C.body, { under: C.dark }); tube([[0, 0.5, -0.1], [0.1, 0.3, -0.3], [-0.06, 0.16, -0.5], [0.08, 0.1, -0.7]], [0.22, 0.14, 0.08, 0.0005], C.body, { cap0: 'none', cap1: 'none' });
            for (const sd of [-1, 1]) { ball(sd * 0.12, 0.72, 0.25, 0.07, '#f2ecff', { emis: true, n: 2 }); ball(sd * 0.12, 0.71, 0.3, 0.035, '#16121e', { n: 2 }); } for (const sd of [-1, 1]) tube([[sd * 0.26, 0.66, 0], [sd * 0.4, 0.56, 0.08]], [0.05, 0.02], C.body, { cap0: 'none', cap1: 'round' }); hover = 0.25; legLen = 0.06;
          } else if (BP === 'ink') { // a drop of ink: a glossy teardrop on curling tentacle feet, one bright highlight
            blob(-0.34, 0.14, -0.32, 0.34, 0.86, 0.32, 1, C.dark, { under: C.body, tap: [0.4, 1] }); ball(-0.14, 0.66, 0.24, 0.045, '#ffffff', { emis: true, n: 2 });
            for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; tube([[Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2], [Math.cos(a) * 0.36, 0.07, Math.sin(a) * 0.36], [Math.cos(a + 0.4) * 0.46, 0.08, Math.sin(a + 0.4) * 0.46], [Math.cos(a + 0.7) * 0.44, 0.16, Math.sin(a + 0.7) * 0.44]], [0.08, 0.06, 0.04, 0.02], C.dark, { cap0: 'none', cap1: 'round' }); }
            face(0.44, 0.3, 0.07, 0.13, { glow: true, col: C.accent }); legLen = 0.06;
          } else if (BP === 'mote') { // a firefly mote: a small bug with clear wings and a glowing tail-light
            blob(-0.16, 0.42, -0.1, 0.16, 0.7, 0.24, 1, C.dark, { n: 2 }); ball(0, 0.5, -0.24, 0.2, glw, { emis: true, n: 3 }); for (const sd of [-1, 1]) plate([[sd * 0.08, 0.66, 0.02], [sd * 0.5, 0.84, -0.12], [sd * 0.42, 0.66, -0.3]], 0.015, '#eaf6ff', { edge: C.accent });
            for (const sd of [-1, 1]) tube([[sd * 0.05, 0.68, 0.2], [sd * 0.12, 0.86, 0.3]], [0.012, 0.008], C.dark, { cap0: 'none', cap1: 'round' }); face(0.58, 0.24, 0.05, 0.08, { noMouth: true }); hover = 0.3; legLen = 0.05;
          } else if (BP === 'sunbeam') { // a little sun with a face, rays all round it, floating warm
            ball(0, 0.56, 0, 0.3, C.body, { n: 3 }); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone([Math.cos(a) * 0.26, 0.56 + Math.sin(a) * 0.26, -0.04], [Math.cos(a), Math.sin(a), 0], i % 2 ? 0.16 : 0.24, 0.06, i % 2 ? C.accent : glw, { emis: true }); }
            face(0.6, 0.27, 0.06, 0.1); for (const sd of [-1, 1]) ball(sd * 0.2, 0.48, 0.24, 0.04, '#ffb0a0', { n: 1 }); hover = 0.2; legLen = 0.06;
          } else if (BP === 'smog') { // FLAME 2: the coal has caught: a sulky cloud of smoke with a fire glowing in its belly
            const sm = '#5b5458', sm2 = '#3e383c';
            ball(0, 0.56, 0.1, 0.16, glw, { emis: true, n: 2 });
            [[0, 0.62, 0, 0.3], [-0.3, 0.54, -0.04, 0.22], [0.3, 0.56, -0.02, 0.22], [-0.12, 0.84, -0.06, 0.22], [0.16, 0.82, -0.1, 0.2], [0, 0.42, -0.16, 0.22], [0, 0.64, -0.3, 0.22]].forEach(([x, y, z, r], i) => ball(x, y, z, r, i % 2 ? sm : sm2, { n: 3 }));
            for (const sd of [-1, 1]) plate([[sd * 0.04, 0.72, 0.3], [sd * 0.2, 0.7, 0.26], [sd * 0.16, 0.62, 0.29]], 0.02, glw, { emis: true });
            tube([[-0.12, 0.5, 0.28], [0, 0.46, 0.31], [0.12, 0.5, 0.28]], [0.02, 0.025, 0.02], glw, { emis: true, cap0: 'round', cap1: 'round' });
            tube([[0, 0.5, -0.36], [0.1, 0.36, -0.6], [-0.06, 0.3, -0.84]], [0.14, 0.08, 0.01], sm2, { cap0: 'none', cap1: 'none' });
            for (let i = 0; i < 5; i++) { const a = i * 1.3; ball(Math.cos(a) * 0.46, 0.4 + i * 0.12, Math.sin(a) * 0.3, 0.025, glw, { emis: true, n: 1 }); }
            hover = 0.25; legLen = 0.06;
          } else if (BP === 'manowar') { // TIDE 2: the jelly has raised a sail: a man-o'-war, float, crest and long stinging threads
            blob(-0.32, 0.72, -0.38, 0.32, 1.12, 0.38, 1, hexMix(bd, '#ffffff', 0.35), { under: bd });
            plate([[0, 1.06, 0.3], [0, 1.36, 0.18], [0, 1.28, 0.0], [0, 1.44, -0.16], [0, 1.3, -0.3], [0, 1.06, -0.32]], 0.03, ac, { edge: glw });
            for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 0.12 + (i % 3) * 0.07; const x = Math.cos(a) * r, z = Math.sin(a) * r; tube([[x, 0.76, z], [x * 1.3, 0.5, z * 1.3], [x * 1.1, 0.26, z * 1.2 + 0.04], [x * 1.4, 0.04, z * 1.3]], [0.03, 0.025, 0.02, 0.008], i % 2 ? ac : bd, { cap0: 'none', cap1: 'round' }); ball(x * 1.3, 0.5, z * 1.3, 0.025, glw, { emis: true, n: 1 }); }
            face(0.92, 0.36, 0.07, 0.13); legLen = 0.04;
          } else if (BP === 'kraken') { // TIDE 3: the man-o'-war's grandchild: a kraken walking on eight curling arms
            blob(-0.4, 0.66, -0.66, 0.4, 1.46, 0.2, 1, bd, { under: bl }); blob(-0.46, 0.36, -0.12, 0.46, 0.9, 0.46, 1, bd, { under: bl });
            for (const [x, y, z] of [[0.2, 1.2, -0.3], [-0.24, 1.1, -0.4], [0.06, 1.36, -0.46], [-0.1, 1.0, -0.1]]) ball(x, y, z, 0.06, ac, { n: 2 });
            for (const sd of [-1, 1]) { ball(sd * 0.2, 0.72, 0.36, 0.13, '#f4ecdc', { n: 3 }); ball(sd * 0.2, 0.72, 0.46, 0.07, C.eye, { n: 2 }); blob(sd * 0.2 - 0.05, 0.71, 0.5, sd * 0.2 + 0.05, 0.74, 0.53, 0.8, '#0a0810', { n: 1 }); blob(sd * 0.2 - 0.15, 0.82, 0.3, sd * 0.2 + 0.15, 0.88, 0.48, 0.6, dk, { n: 2 }); }
            for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; const c0 = Math.cos(a), s0 = Math.sin(a); const c1 = Math.cos(a + 0.5), s1 = Math.sin(a + 0.5);
              tube([[c0 * 0.34, 0.42, s0 * 0.34 + 0.1], [c0 * 0.66, 0.14, s0 * 0.66 + 0.1], [c0 * 0.98, 0.07, s0 * 0.98 + 0.1], [c1 * 1.1, 0.26, s1 * 1.1 + 0.1], [c1 * 0.96, 0.36, s1 * 0.96 + 0.1]], [0.13, 0.1, 0.07, 0.04, 0.012], bd, { cap0: 'none', cap1: 'round' });
              for (let k = 1; k < 4; k++) ball(c0 * (0.4 + k * 0.18), 0.06, s0 * (0.4 + k * 0.18) + 0.1, 0.028, bl, { n: 1 }); }
            legLen = 0.1;
          } else if (BP === 'puffer') { // TIDE 2: the fish has left its bubble and puffed up: spines all over, pouting lips
            ball(0, 0.52, 0, 0.42, bl, { n: 3 }); blob(-0.42, 0.56, -0.42, 0.42, 0.94, 0.42, 1, bd);
            for (let i = 0; i < 36; i++) { const u = 1 - 2 * (i + 0.5) / 36, k = Math.sqrt(1 - u * u), a = i * 2.39996; const d = [Math.cos(a) * k, u, Math.sin(a) * k]; if (d[2] > 0.75) continue; cone([d[0] * 0.4, 0.52 + d[1] * 0.4, d[2] * 0.4], d, 0.14, 0.03, d[1] > 0.1 ? ac : bl); }
            for (const sd of [-1, 1]) plate([[sd * 0.38, 0.5, 0.06], [sd * 0.58, 0.62, -0.06], [sd * 0.54, 0.4, -0.1]], 0.025, ac, { edge: glw });
            plate([[0, 0.52, -0.4], [0, 0.76, -0.66], [0, 0.28, -0.66]], 0.03, ac, { edge: glw });
            for (const sd of [-1, 1]) ball(0, 0.46 + sd * 0.035, 0.42, 0.05, '#ff9a9a', { n: 2 });
            face(0.62, 0.34, 0.09, 0.17, { noMouth: true }); hover = 0.12; legLen = 0.06;
          } else if (BP === 'angler') { // TIDE 3: grown dark and deep: an anglerfish, a lamp on a rod, a jaw full of needles
            const dkb = hexMix(bd, dk, 0.55);
            blob(-0.42, 0.34, -0.5, 0.42, 1.0, 0.36, 1, dkb, { under: hexMix(dkb, bl, 0.3) });
            blob(-0.4, 0.14, 0.0, 0.4, 0.52, 0.62, 0.9, dkb, { under: hexMix(dkb, bl, 0.3) }); blob(-0.33, 0.4, 0.2, 0.33, 0.58, 0.6, 0.8, '#1a0a14');
            for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; cone([Math.sin(a) * 0.32, 0.46, 0.4 + Math.cos(a) * 0.18], [0, 1, 0.2], 0.14 + (i % 2) * 0.06, 0.025, '#f4f0e6'); cone([Math.sin(a) * 0.3, 0.66, 0.36 + Math.cos(a) * 0.14], [0, -1, 0.2], 0.1, 0.02, '#f4f0e6'); }
            tube([[0, 0.96, 0.16], [0, 1.24, 0.38], [0, 1.2, 0.66]], [0.025, 0.02, 0.015], dkb, { cap0: 'none', cap1: 'none' }); ball(0, 1.12, 0.7, 0.09, glw, { emis: true, n: 3 });
            for (const sd of [-1, 1]) { ball(sd * 0.2, 0.86, 0.24, 0.05, '#16121e', { n: 2 }); ball(sd * 0.2, 0.86, 0.28, 0.025, glw, { emis: true, n: 1 }); plate([[sd * 0.4, 0.6, -0.1], [sd * 0.66, 0.72, -0.24], [sd * 0.6, 0.46, -0.28]], 0.025, ac, { edge: dkb }); }
            plate([[0, 0.66, -0.48], [0, 0.96, -0.82], [0, 0.4, -0.82]], 0.03, ac, { edge: dkb });
            hover = 0.12; legLen = 0.06;
          } else if (BP === 'sprout') { // BLOOM 2: the seed split its cap: a little sapling on root feet with leaves for arms
            const st = hexMix(bd, '#8a6a42', 0.3);
            blob(-0.24, 0.1, -0.22, 0.24, 0.84, 0.22, 1, bd, { under: bl, tap: [0.8, 1] });
            tube([[0, 0.8, 0], [0.02, 1.08, -0.02], [-0.02, 1.26, 0]], [0.04, 0.035, 0.025], st, { cap0: 'none', cap1: 'round' });
            for (const [p, d] of [[[0.02, 1.04, -0.02], [1, 0.4, 0.1]], [[0.0, 1.14, 0], [-1, 0.5, 0]], [[-0.02, 1.24, 0], [0.2, 1, 0.3]]]) plate([p, [p[0] + d[0] * 0.26, p[1] + d[1] * 0.26 + 0.06, p[2] + d[2] * 0.26], [p[0] + d[0] * 0.3, p[1] + d[1] * 0.3 - 0.04, p[2] + d[2] * 0.3 + 0.04]], 0.02, ac);
            for (const sd of [-1, 1]) plate([[sd * 0.2, 0.5, 0.04], [sd * 0.5, 0.62, 0.02], [sd * 0.46, 0.44, 0.08]], 0.02, ac, { edge: hexMix(ac, '#2e6b2a', 0.4) });
            face(0.6, 0.21, 0.065, 0.1);
            for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) tube([[sd * 0.12, 0.14, 0.02], [sd * (0.16 + i * 0.06), 0.02, (i - 1) * 0.12]], [0.04, 0.015], st, { cap0: 'none', cap1: 'round' });
            legLen = 0.1;
          } else if (BP === 'flytrap') { // BLOOM 2: the bulb opens into a snapping flytrap on a tall stem, teeth along both lips
            const st = '#4f8a3a', inside = '#e04a6a';
            blob(-0.36, 0.0, -0.32, 0.36, 0.3, 0.32, 0.8, '#6b4a2e');
            for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; plate([[0, 0.26, 0], [Math.cos(a) * 0.52, 0.12, Math.sin(a) * 0.5], [Math.cos(a + 0.4) * 0.3, 0.3, Math.sin(a + 0.4) * 0.3]], 0.025, st); }
            tube([[0, 0.24, 0], [0.06, 0.62, -0.04], [0, 0.9, 0.06]], [0.07, 0.06, 0.06], st, { cap0: 'none', cap1: 'none' });
            B(1, 'head', [0, 0.9, 0.06]);
            blob(-0.3, 1.02, -0.14, 0.3, 1.3, 0.48, 1, bd, { under: inside }); blob(-0.28, 0.8, -0.1, 0.28, 0.98, 0.44, 1, bd, { under: inside });
            blob(-0.24, 0.94, 0.0, 0.24, 1.04, 0.42, 1, inside);
            for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6, x = Math.sin(a) * 0.27, z = 0.16 + Math.cos(a) * 0.3; cone([x, 1.03, z], [x, -0.6, z - 0.1], 0.1, 0.022, '#f4f0e6'); cone([x * 0.95, 0.97, z - 0.02], [x, 0.6, z - 0.1], 0.08, 0.02, '#f4f0e6'); }
            for (const sd of [-1, 1]) { ball(sd * 0.12, 1.3, 0.24, 0.07, '#16121e', { n: 2 }); ball(sd * 0.12, 1.31, 0.3, 0.035, C.eye, { emis: true, n: 1 }); }
            bone = 0; legLen = 0.06;
          } else if (BP === 'boulder') { // STONE 2: the pebble grew into a boulder with stubby arms and a mossy brow
            blob(-0.46, 0.08, -0.42, 0.46, 0.92, 0.42, 0.55, bd, { under: hexMix(bd, dk, 0.3) });
            for (const pth of [[[-0.3, 0.7, 0.36], [-0.18, 0.54, 0.41], [-0.24, 0.36, 0.4]], [[0.3, 0.3, 0.38], [0.36, 0.18, 0.32]]]) tube(pth, pth.map(() => 0.018), dk, { cap0: 'round', cap1: 'round' });
            blob(-0.36, 0.84, -0.3, 0.3, 0.98, 0.2, 0.9, '#5f8a3a'); blob(-0.3, 0.64, 0.26, 0.3, 0.74, 0.44, 0.5, hexMix(bd, dk, 0.2), { n: 2 });
            face(0.56, 0.38, 0.065, 0.14, { noMouth: true });
            tube([[-0.12, 0.38, 0.41], [0, 0.35, 0.43], [0.12, 0.38, 0.41]], [0.02, 0.02, 0.02], dk, { cap0: 'round', cap1: 'round' });
            for (const sd of [-1, 1]) { tube([[sd * 0.42, 0.5, 0.0], [sd * 0.58, 0.36, 0.08]], [0.1, 0.09], bd, { cap0: 'none', cap1: 'none' }); blob(sd * 0.58 - 0.12, 0.2, -0.04, sd * 0.58 + 0.12, 0.42, 0.2, 0.5, bd, { n: 2 }); }
            feet(0.1, 0.24, hexMix(bd, dk, 0.3)); legLen = 0.1;
          } else if (BP === 'stormcloud') { // GALE 2: the puff turned dark: a storm cloud with a scowl, rain falling and bolts hanging
            const g = '#6a7080', g2 = '#4a5060';
            [[0, 0.66, 0, 0.32], [-0.32, 0.58, -0.04, 0.24], [0.32, 0.58, -0.04, 0.24], [-0.14, 0.88, -0.08, 0.24], [0.18, 0.86, -0.1, 0.22], [0, 0.5, -0.2, 0.24]].forEach(([x, y, z, r], i) => ball(x, y, z, r, i % 2 ? g : g2, { n: 3 }));
            for (const sd of [-1, 1]) blob(sd * 0.14 - 0.1, 0.76, 0.26, sd * 0.14 + 0.1, 0.8, 0.32, 0.5, '#2a2e38', { n: 1 });
            face(0.66, 0.29, 0.07, 0.13);
            for (const x of [-0.24, 0.2]) plate([[x, 0.38, 0.06], [x + 0.08, 0.2, 0.08], [x + 0.02, 0.2, 0.08], [x + 0.1, 0.0, 0.1]], 0.025, '#ffe45a', { emis: true });
            for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.1, z = ((i * 37) % 7) / 7 * 0.3 - 0.15; tube([[x, 0.34, z], [x, 0.18, z]], [0.012, 0.012], '#a8d8ff', { cap0: 'round', cap1: 'round' }); }
            hover = 0.3; legLen = 0.06;
          } else if (BP === 'hurricane') { // GALE 3: the storm wound itself up: a living hurricane, a funnel of wind with a calm eye at the top
            for (let i = 0; i < 8; i++) hring(Math.sin(i * 0.7) * 0.04, 0.1 + i * 0.17, 0, 0.1 + i * 0.075, 0.05 + i * 0.006, i % 2 ? '#e8eef6' : '#a8b4c4');
            for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = u * 9 + k * 2.1, r = 0.1 + u * 0.56; pts.push([Math.cos(a) * r, 0.1 + u * 1.3, Math.sin(a) * r]); } tube(pts, pts.map(() => 0.018), '#ffffff', { cap0: 'round', cap1: 'round' }); }
            [[0, 1.5, 0, 0.3], [-0.38, 1.44, 0, 0.24], [0.38, 1.44, 0, 0.24], [0, 1.46, -0.34, 0.24], [0, 1.44, 0.3, 0.22]].forEach(([x, y, z, r], i) => ball(x, y, z, r, i % 2 ? '#d8e0ea' : '#b8c4d4', { n: 3 }));
            face(1.48, 0.48, 0.075, 0.14, { noMouth: true });
            for (let i = 0; i < 5; i++) { const a = i * 1.26, y = 0.4 + i * 0.2, r = 0.3 + i * 0.08; blob(Math.cos(a) * r - 0.04, y - 0.03, Math.sin(a) * r - 0.05, Math.cos(a) * r + 0.04, y + 0.03, Math.sin(a) * r + 0.05, 0.3, i % 2 ? '#8a6a42' : ac, { n: 1 }); }
            legLen = 0.06;
          } else if (BP === 'snowgolem') { /* FROST 2: the flurry packed itself bigger. The frost heart has grown a full flake, the horns sweep back, the mittens are fists of ice that still hang in the air, ice plates sit on its shoulders, and the wind scarf trails long behind */
            const snow = '#f4f8ff', ice = '#5fd0ff', deep = '#2a8ad0';
            blob(-0.42, 0.02, -0.38, 0.42, 0.98, 0.38, 1, snow, { under: '#d8e6f8', tap: [1, 0.78] }); ball(0, 0.5, 0.3, 0.14, ice, { emis: true, n: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; cone([Math.cos(a) * 0.12, 0.5 + Math.sin(a) * 0.12, 0.36], [Math.cos(a), Math.sin(a), 0.35], 0.14, 0.03, ice, { emis: true }); }
            ball(0, 1.2, 0.03, 0.28, snow, { n: 3 });
            for (const sd of [-1, 1]) { curl([sd * 0.16, 1.4, -0.02], [sd * 0.6, 0.9, -0.4], 0.5, 0.07, ice, [sd * 0.2, 0.1, -0.9], { emis: true }); blob(sd * 0.36 - 0.14, 0.82, -0.16, sd * 0.36 + 0.14, 1.0, 0.16, 0.5, deep, { n: 2 }); cone([sd * 0.44, 0.98, 0], [sd * 0.6, 1, 0], 0.2, 0.06, ice, { emis: true });
              blob(sd * 0.72 - 0.17, 0.42 + sd * 0.05, -0.04, sd * 0.72 + 0.17, 0.78 + sd * 0.05, 0.3, 0.35, ice, { n: 2 }); blob(sd * 0.72 - 0.19, 0.66 + sd * 0.05, -0.06, sd * 0.72 + 0.19, 0.72 + sd * 0.05, 0.32, 0.4, deep, { n: 2 }); ball(sd * 0.25, 1.1, 0.24, 0.04, '#ffc8d8', { n: 2 }); ball(sd * 0.2, 0.04, 0.12, 0.13, '#d8e6f8', { n: 2 }); }
            cone([0, 1.46, 0], [0, 1, -0.25], 0.28, 0.065, ice, { emis: true });
            { const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.28; pts.push([Math.cos(a) * 0.24, 0.98 + Math.sin(a * 2) * 0.02, Math.sin(a) * 0.22 + 0.01]); } tube(pts, pts.map(() => 0.055), ice, { cap0: 'none', cap1: 'none', segs: 6 }); tube([[0.2, 0.98, -0.12], [0.42, 1.08, -0.4], [0.62, 0.94, -0.62], [0.86, 1.06, -0.8], [1.02, 0.96, -0.98]], [0.055, 0.05, 0.04, 0.03, 0.006], ice, { cap0: 'none', cap1: 'none' }); }
            LOOK(0.11, 1.24, 0.2, 0.066, { col: '#2aa8e8', brow: deep }); tube([[-0.05, 1.07, 0.27], [0, 1.055, 0.285], [0.05, 1.07, 0.27]], [0.01, 0.014, 0.01], '#3a5a8a', { cap0: 'round', cap1: 'round' });
            legLen = 0.04;
          } else if (BP === 'balllightning') { // SPARK 2: the spark grew a skin of light: ball lightning, two rings orbiting
            ball(0, 0.6, 0, 0.3, bd, { n: 3 }); ball(0, 0.6, 0, 0.2, glw, { emis: true, n: 2 });
            hring(0, 0.6, 0, 0.44, 0.02, ac, { emis: true }); ring(0, 0.6, 0, 0.42, 0.42, 0.02, glw, { emis: true });
            for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.6; tube([[Math.cos(a) * 0.3, 0.6 + Math.sin(a) * 0.3, 0], [Math.cos(a + 0.2) * 0.42, 0.6 + Math.sin(a + 0.2) * 0.42, 0.06], [Math.cos(a) * 0.5, 0.6 + Math.sin(a) * 0.5, -0.04]], [0.02, 0.015, 0.008], glw, { emis: true, cap0: 'round', cap1: 'round' }); }
            face(0.64, 0.28, 0.065, 0.11); hover = 0.2; legLen = 0.06;
          } else if (BP === 'shade') { // VOID 2: the wisp grew a cloak: a hooded shade, only its eyes showing
            const cl = hexMix(bd, dk, 0.5);
            tube([[0, 0.12, 0], [0, 0.56, 0], [0, 0.92, 0.02]], [0.36, 0.26, 0.18], cl, { cap0: 'flat', cap1: 'none' });
            for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cone([Math.cos(a) * 0.32, 0.16, Math.sin(a) * 0.32], [Math.cos(a) * 0.3, -1, Math.sin(a) * 0.3], 0.16, 0.08, cl); }
            blob(-0.24, 0.8, -0.2, 0.24, 1.24, 0.24, 1, cl); blob(-0.16, 0.86, 0.06, 0.16, 1.14, 0.26, 1, '#0a0810');
            for (const sd of [-1, 1]) ball(sd * 0.07, 1.0, 0.24, 0.035, glw, { emis: true, n: 2 });
            for (const sd of [-1, 1]) { tube([[sd * 0.22, 0.74, 0.04], [sd * 0.36, 0.6, 0.14]], [0.07, 0.05], cl, { cap0: 'none', cap1: 'none' }); ball(sd * 0.38, 0.58, 0.16, 0.045, '#d8d0e8', { n: 2 }); }
            hover = 0.2; legLen = 0.06;
          } else if (BP === 'wraith') { // VOID 3: the shade grown tall and tattered: a reaper wraith with a bone mask and two scythe arms
            const cl = hexMix(bd, dk, 0.55);
            tube([[0, 0.2, 0], [0, 0.8, 0], [0, 1.3, 0.02]], [0.4, 0.3, 0.2], cl, { cap0: 'flat', cap1: 'none' });
            for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; cone([Math.cos(a) * 0.36, 0.24, Math.sin(a) * 0.36], [Math.cos(a) * 0.4, -1, Math.sin(a) * 0.4 - 0.3], 0.28 + (i % 3) * 0.1, 0.08, cl); }
            blob(-0.26, 1.2, -0.22, 0.26, 1.66, 0.24, 1, cl); blob(-0.14, 1.28, 0.12, 0.14, 1.56, 0.28, 0.9, '#e8e2d4');
            for (const sd of [-1, 1]) { ball(sd * 0.06, 1.44, 0.27, 0.035, '#0a0810', { n: 2 }); ball(sd * 0.06, 1.44, 0.29, 0.02, ac, { emis: true, n: 1 }); }
            for (const sd of [-1, 1]) { tube([[sd * 0.26, 1.1, 0.02], [sd * 0.5, 0.96, 0.2], [sd * 0.56, 1.16, 0.4]], [0.07, 0.05, 0.035], cl, { cap0: 'none', cap1: 'round' }); plate([[sd * 0.56, 1.16, 0.4], [sd * 0.6, 1.36, 0.3], [sd * 0.62, 1.22, 0.0], [sd * 0.58, 1.12, 0.32]], 0.02, ac, { emis: true }); }
            tube([[0, 0.3, -0.3], [0.1, 0.5, -0.6], [-0.06, 0.4, -0.9]], [0.14, 0.08, 0.01], cl, { cap0: 'none', cap1: 'none' });
            hover = 0.25; legLen = 0.06;
          } else if (BP === 'moth') { // LIGHT 2: the firefly opens into a lantern moth, wings with eyes that glow
            const fz = hexMix(bd, '#ffffff', 0.4);
            ball(0, 0.62, 0.06, 0.18, fz, { n: 3 }); blob(-0.14, 0.42, -0.5, 0.14, 0.7, -0.06, 1, bd);
            for (let i = 0; i < 3; i++) hring(0, 0.56, -0.16 - i * 0.12, 0.14 - i * 0.02, 0.018, ac);
            for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(Math.cos(a) * 0.14, 0.66 + Math.sin(a) * 0.12, 0.14, 0.07, '#ffffff', { n: 2 }); }
            for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.12, 0.68, 0.0], { side: sd, fold: -0.6 });
              plate([[sd * 0.12, 0.72, 0.08], [sd * 0.62, 1.06, 0.12], [sd * 0.8, 0.86, -0.06], [sd * 0.6, 0.62, -0.06]], 0.02, bd, { edge: ac }); plate([[sd * 0.12, 0.62, -0.04], [sd * 0.56, 0.5, -0.2], [sd * 0.48, 0.3, -0.34], [sd * 0.14, 0.52, -0.18]], 0.02, bd, { edge: ac });
              ball(sd * 0.56, 0.86, 0.06, 0.07, '#16121e', { n: 2 }); ball(sd * 0.56, 0.86, 0.075, 0.045, glw, { emis: true, n: 2 }); ball(sd * 0.4, 0.48, -0.17, 0.04, glw, { emis: true, n: 1 }); }
            bone = 0;
            for (const sd of [-1, 1]) { tube([[sd * 0.05, 0.76, 0.2], [sd * 0.16, 0.98, 0.3], [sd * 0.24, 1.06, 0.26]], [0.012, 0.01, 0.008], dk, { cap0: 'round', cap1: 'round' }); for (let i = 0; i < 4; i++) cone([sd * (0.08 + i * 0.04), 0.84 + i * 0.06, 0.24 + i * 0.015], [sd * 0.3, 0.2, 1], 0.06, 0.012, fz); }
            face(0.62, 0.22, 0.05, 0.08, { noMouth: true }); hover = 0.3; legLen = 0.05;
          } else if (BP === 'corona') { // LIGHT 2: the sunbeam grows a corona: a ring of fire around it and little arms
            ball(0, 0.62, 0, 0.32, bd, { n: 3 }); ring(0, 0.62, -0.08, 0.46, 0.46, 0.04, '#ffd25a', { emis: true });
            for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cone([Math.cos(a) * 0.46, 0.62 + Math.sin(a) * 0.46, -0.08], [Math.cos(a), Math.sin(a), 0], i % 2 ? 0.18 : 0.28, 0.06, i % 2 ? ac : glw, { emis: true }); }
            for (const sd of [-1, 1]) { tube([[sd * 0.28, 0.5, 0.1], [sd * 0.42, 0.4, 0.2]], [0.05, 0.04], bd, { cap0: 'none', cap1: 'round' }); ball(sd * 0.2, 0.52, 0.26, 0.04, '#ffb0a0', { n: 1 }); }
            face(0.66, 0.29, 0.065, 0.11); hover = 0.2; legLen = 0.06;
          } else { blob(-0.4, 0.06, -0.36, 0.4, 0.76, 0.36, 1, C.body, { under: bel }); face(0.48, 0.32, 0.08, 0.15); feet(0.1); legLen = 0.12; }
          break;
        }
        blob(-0.55, 0.0, -0.52, 0.55, 1.04, 0.52, 1, C.body, { under: C.dark, tap: [0.86, 0.74], split: -0.4, soft: 0.25, n: 7 });
        markings(-0.55, 0.0, -0.52, 0.55, 1.04, 0.52);
        eyes(0.2, 0.62, 0.42, f.bigEyes ? 0.12 : 0.09);
        plate([[-0.1, 0.42, 0.5], [0.1, 0.42, 0.5], [0.06, 0.34, 0.5], [-0.06, 0.34, 0.5]], 0.012, C.dark);
        for (const sd of [-1, 1]) blob(sd * 0.28 - 0.12, 0, -0.05, sd * 0.28 + 0.12, 0.1, 0.25, 0.6, C.dark, { n: 2 });
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.24, 0.98, 0.0], [sd * 0.3, 1, -0.1], 0.34, 0.07, C.accent, [sd * 0.3, -0.2, -0.3]);
        if (f.crest) plate([[0, 1.0, -0.2], [0, 1.32, -0.3], [0, 1.3, 0.0], [0, 1.02, 0.15]], 0.04, C.accent);
        if (f.spikes) for (let i = 0; i < 4; i++) cone([-0.38 + i * 0.25, 1.0 - Math.abs(i - 1.5) * 0.04, -0.1], [(i - 1.5) * 0.3, 1, -0.1], 0.2, 0.05, C.accent);
        if (f.wings) wings(0.45, 0.65, -0.15, 0.7);
        legLen = 0.35; break;
      }
      case 'bird': {
        if (form.plan && BRD.has(form.plan)) {
          // Birds with bodies of their own, each a real bird (or a legend grown from one). Bones: head 1, legs 4/5, tail 6, wings 7/8.
          const P = form.plan, dk = C.dark, bl = C.belly, bd = C.body, ac = C.accent, glw = hexMix(C.accent, '#ffffff', 0.3), orange = '#e8a03a';
          flyer = true; hover = 0.1;
          const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, o, false); const lookOld = (ex, ey, ez, er, o = {}) => { if (er < 0.06) { er *= 1.4; ex = Math.max(ex, er * 1.15); } for (const sd of [-1, 1]) { ball(sd * ex, ey, ez, er, '#16121e', { n: 3 }); ball(sd * (ex + er * 0.04), ey - er * 0.12, ez + er * 0.5, er * 0.62, o.col || C.eye, { emis: !!o.glow, n: 3 });
            ball(sd * (ex + er * 0.05), ey - er * 0.1, ez + er * 0.78, er * 0.3, '#0a0810', { n: 2 }); ball(sd * (ex - er * 0.22), ey + er * 0.34, ez + er * 0.82, er * 0.3, '#ffffff', { emis: true, n: 2 });
            if (o.brow) blob(sd * ex - er * 1.1, ey + er * 0.88, ez - er * 0.3, sd * ex + er * 1.1, ey + er * 1.18, ez + er * 0.9, 0.5, o.brow, { n: 2 }); } };
          const H = (y, z) => B(1, 'head', [0, y, z || 0]);
          const beak = (type, y, z, r, len, c) => { c = c || orange;
            if (type === 'hook') { cone([0, y, z], [0, -0.05, 1], len * 0.7, r, c); curl([0, y + r * 0.2, z + len * 0.5], [0, -0.2, 1], len * 0.5, r * 0.55, c, [0, -1.4, 0]); }
            else if (type === 'duck') blob(-r, y - r * 0.45, z - 0.02, r, y + r * 0.3, z + len, 0.85, c, { tap: [1, 0.9] });
            else if (type === 'big') { blob(-r, y - r, z - 0.04, r, y + r * 0.6, z + len, 0.7, c, { tap: [1, 0.85] }); curl([0, y, z + len - 0.02], [0, -0.2, 1], r * 1.1, r * 0.4, c, [0, -1.4, 0]); }
            else cone([0, y, z], [0, type === 'spear' ? -0.08 : -0.18, 1], len, r, c); };
          const BLEG = { flamekestrel: 'raptor', phoenix: 'raptor', magmavulture: 'raptor', hawk: 'raptor', stormeagle: 'raptor', snowyowl: 'raptor', auroraowl: 'raptor', raven: 'raptor', ravenking: 'raptor', potoo: 'raptor', heron: 'wader', crane: 'wader', ibis: 'wader', shoebill: 'wader', lotusswan: 'wader', emuchick: 'runner', rockemu: 'runner', terrorbird: 'runner', cassowary: 'runner', peafowl: 'runner', bloompeacock: 'runner', pheasant: 'runner', lyrebird: 'runner' };
          const legsB = (hip, xw, c, th, o = {}) => { /* a raptor's feathered trousers and hooked talons, a wader's stilts with a knob of a knee, a runner's thick shanks and three stout toes, a percher's fine feet */
            const bk = o.kind || BLEG[P] || (o.web ? 'web' : 'perch'); th *= bk === 'runner' ? 1.5 : bk === 'raptor' ? 1.3 : bk === 'wader' ? 0.95 : 1.15; const tl = (o.toe || th * 5) * (bk === 'runner' ? 0.8 : 1); if (bk === 'raptor' && !o.thigh) o = Object.assign({ thigh: true }, o);
            for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * xw, hip, 0], { phase: sd < 0 ? 0 : Math.PI, len: hip, amp: 0.35 });
              if (o.thigh) blob(sd * xw - th * 2.4, hip * 0.6, -th * 2.4, sd * xw + th * 2.4, hip + th * 2, th * 2.4, 1, o.thighC || bd, { under: bl });
              tube([[sd * xw, hip, 0], [sd * xw, hip * 0.5, -th * 1.5], [sd * xw, 0.05, 0]], [th, th * 0.85, th * 0.8], c, { cap0: 'none', cap1: 'none', segs: 5 });
              if (bk === 'wader' || bk === 'runner') ball(sd * xw, hip * 0.5, -th * 1.5, th * 1.35, c);
              if (bk === 'raptor' || bk === 'runner') for (const a of [-0.55, 0, 0.55]) cone([sd * xw + a * tl * 0.6, 0.03, tl * (1 - Math.abs(a) * 0.3)], [a * 0.3, -0.6, 1], th * 1.5, th * 0.42, '#2a2420'); /* hooked claws */
              for (const a of [-0.55, 0, 0.55]) tube([[sd * xw, 0.05, 0], [sd * xw + a * tl * 0.6, 0.02, tl * (1 - Math.abs(a) * 0.3)]], [th * 0.6, th * 0.35], c, { cap0: 'round', cap1: 'round' });
              tube([[sd * xw, 0.05, 0], [sd * xw, 0.02, -tl * 0.5]], [th * 0.5, th * 0.3], c, { cap0: 'round', cap1: 'round' });
              if (o.web) plate([[sd * xw, 0.025, 0.02], [sd * xw - tl * 0.33, 0.025, tl * 0.84], [sd * xw + tl * 0.33, 0.025, tl * 0.84]], 0.012, c); }
            bone = 0; legLen = hip; };
          const WINGK = { flamekestrel: 'pointed', swallow: 'pointed', swift: 'pointed', hummingbird: 'pointed', kingfisher: 'pointed', kingfisherchick: 'pointed', frigatebird: 'pointed', nightjar: 'pointed', phoenix: 'fingered', magmavulture: 'fingered', hawk: 'fingered', stormeagle: 'fingered', raven: 'fingered', ravenking: 'fingered', hornbill: 'fingered', shoebill: 'fingered', crane: 'fingered', heron: 'fingered', seagull: 'long', albatross: 'long', snowgoose: 'long', lotusswan: 'long', ibis: 'long', puffling: 'paddle', puffin: 'paddle', emuchick: 'paddle', rockemu: 'paddle', terrorbird: 'paddle', cassowary: 'paddle' };
          /* wing shapes: round (songbirds, owls: broad soft tips), pointed (falcons, swifts: a blade), fingered (eagles, vultures: broad with the tips spread like a hand), long (gulls: narrow and far-reaching), paddle (stubby) */
          const WPROF = { round: { tw: 0.9, l0: 0.55, l1: 0.45, wm: 1.6 }, pointed: { tw: 0.1, l0: 0.2, l1: 0.95, wm: 0.95 }, fingered: { tw: 0.6, l0: 0.45, l1: 0.6, wm: 1.3, sp: 0.16 }, long: { tw: 0.35, l0: 0.45, l1: 0.8, wm: 1.0 }, paddle: { tw: 1.0, l0: 0.55, l1: 0.15, wm: 2.0 } };
          const WP = WPROF[WINGK[P] || 'round'];
          const wing = (sd, sh, L, o = {}) => { // a wing held the way a perched bird holds it: shoulder out a little, feathers swept back along the body, tips crossing over the tail; flight flaps it
            B(sd < 0 ? 7 : 8, 'wing', sh, { side: sd, fold: o.fold != null ? Math.max(-0.35, o.fold * 0.2) : -0.2 });
            const k = o.k || 1, c = o.c || bd, back = Math.min(1.1, 0.34 + L * 0.42) * (o.long || 1), out = Math.min(0.22, 0.06 + L * 0.08);
            const el = [sh[0] + sd * out, sh[1] + 0.03, sh[2] - back * 0.12], wr = [sh[0] + sd * out * 1.25, sh[1] - 0.02, sh[2] - back * 0.34];
            tube([sh, el, wr], [0.07 * k, 0.06 * k, 0.045 * k], c, { cap0: 'round', cap1: 'round' });
            blob(Math.min(sh[0], wr[0]) - 0.03, sh[1] - 0.13 * k, wr[2] - 0.05, Math.max(sh[0], wr[0]) + 0.03, sh[1] + 0.07 * k, sh[2] + 0.06, 1, c); /* the shoulder of the wing has flesh on it */
            plate([[sh[0], sh[1] + 0.05, sh[2] + 0.04], el, wr, [wr[0] - sd * 0.02, wr[1] - 0.12, wr[2] + 0.02], [sh[0] + sd * 0.02, sh[1] - 0.14, sh[2] - 0.02]], 0.025, c);
            const n = o.n || 7; for (let i = 0; i < n; i++) { const u = i / (n - 1); const b0 = [sh[0] + sd * (out * (0.4 + 0.85 * u)), sh[1] + 0.02 - 0.1 * (1 - u), sh[2] - back * (0.1 + 0.24 * u)];
              const len = back * (WP.l0 + WP.l1 * u), d0 = [sd * (0.04 - 0.12 * u), -0.12 - 0.1 * (1 - u) + (WP.sp || 0) * u * (i % 2 ? 1 : -0.6), -1], dl = Math.hypot(...d0), d = d0.map(v => v / dl), tip = [b0[0] + d[0] * len, b0[1] + d[1] * len, b0[2] + d[2] * len], w = 0.06 * k * WP.wm;
              plate([[b0[0], b0[1] + w, b0[2]], [tip[0], tip[1] + w * WP.tw * 0.6, tip[2]], [tip[0], tip[1] - w * WP.tw * 0.6, tip[2] + 0.01], [b0[0], b0[1] - w, b0[2]]], 0.024, o.feather ? o.feather(i, n) : i % 2 ? (o.f || c) : (o.f2 || o.f || c), o.tip ? { edge: o.tip, emis: !!o.emis } : { emis: !!o.emis }); }
            bone = 0; };
          const display = (sd, sh, L, o = {}) => { // a wing held open: up = 1 raised in a V over the back, up = 0 spread flat to glide
            B(sd < 0 ? 7 : 8, 'wing', sh, { side: sd, fold: 0 }); const up = o.up == null ? 1 : o.up, k = o.k || 1, c = o.c || bd;
            const el = [sh[0] + sd * L * (0.32 + 0.14 * (1 - up)), sh[1] + L * (0.06 + 0.3 * up), sh[2] - 0.06], wr = [sh[0] + sd * L * (0.6 + 0.36 * (1 - up)), sh[1] + L * (0.06 + 0.56 * up), sh[2] - 0.14];
            tube([sh, el, wr], [0.06 * k, 0.05 * k, 0.035 * k], c, { cap0: 'round', cap1: 'round' });
            const n = o.n || 9; for (let i = 0; i < n; i++) { const u = i / (n - 1); const b0 = u < 0.5 ? [sh[0] + (el[0] - sh[0]) * u * 2, sh[1] + (el[1] - sh[1]) * u * 2, sh[2] + (el[2] - sh[2]) * u * 2] : [el[0] + (wr[0] - el[0]) * (u - 0.5) * 2, el[1] + (wr[1] - el[1]) * (u - 0.5) * 2, el[2] + (wr[2] - el[2]) * (u - 0.5) * 2];
              const len = L * (0.3 + 0.36 * u), d0 = [sd * (0.1 + 0.9 * u * u) * (0.5 + 0.5 * (1 - up)), -0.9 * (1 - u) * up - 0.05 + 0.3 * u * up, -0.5 - 0.5 * (1 - u)], dl = Math.hypot(...d0), d = d0.map(v => v / dl), tip = [b0[0] + d[0] * len * (0.7 + 0.5 * WP.l1), b0[1] + d[1] * len * (0.7 + 0.5 * WP.l1) + (WP.sp || 0) * u * (i % 2 ? 0.5 : -0.3) * L, b0[2] + d[2] * len * (0.7 + 0.5 * WP.l1)], w = (0.05 + 0.6 * L / n) * k * (0.7 + 0.25 * WP.wm), tg = [(wr[0] - sh[0]), (wr[1] - sh[1]), (wr[2] - sh[2])], tl = Math.hypot(...tg), t3 = tg.map(v => v / tl);
              const tw = Math.max(0.12, WP.tw * 0.85); plate([[b0[0] - t3[0] * w, b0[1] - t3[1] * w, b0[2] - t3[2] * w], [tip[0] - t3[0] * w * tw, tip[1] - t3[1] * w * tw, tip[2]], [tip[0] + t3[0] * w * tw, tip[1] + t3[1] * w * tw, tip[2] + 0.01], [b0[0] + t3[0] * w, b0[1] + t3[1] * w, b0[2] + t3[2] * w]], 0.022, o.feather ? o.feather(i, n) : i % 2 ? (o.f || c) : (o.f2 || o.f || c), o.tip ? { edge: o.tip, emis: !!o.emis } : { emis: !!o.emis }); }
            plate([sh, el, wr, [wr[0] - sd * L * 0.12, wr[1] - L * 0.18 * up, wr[2] - 0.1], [sh[0] + sd * L * 0.1, sh[1] - L * 0.12, sh[2] - 0.12]], 0.025, c); bone = 0; };
          const display2 = (x, y, z, L, o) => { for (const sd of [-1, 1]) display(sd, [sd * x, y, z], L, o); };
          const wings2 = (x, y, z, L, o) => { for (const sd of [-1, 1]) wing(sd, [sd * x, y, z], L, o); };
          const fanTail = (b, n, len, spread, c, o = {}) => { B(6, 'tail', b); for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread; const d = [Math.sin(a), o.up || 0.15, -Math.cos(a)], tip = [b[0] + d[0] * len, b[1] + d[1] * len, b[2] + d[2] * len], w = o.w || 0.05;
            plate([[b[0] - w * Math.cos(a), b[1], b[2] - w * Math.sin(a)], [tip[0] - w * 0.7 * Math.cos(a), tip[1], tip[2]], [tip[0] + w * 0.7 * Math.cos(a), tip[1], tip[2]], [b[0] + w * Math.cos(a), b[1], b[2]]], 0.014, Array.isArray(c) ? c[i % c.length] : c, o.edge ? { edge: o.edge, emis: !!o.emis } : { emis: !!o.emis }); if (o.eye) { ball(tip[0], tip[1] + 0.01, tip[2], o.eyeR || 0.05, o.eye, { emis: !!o.emis, n: 2 }); } }
            bone = 0; };
          const egg = (cy, cz, rx, ry, rz, c, u, tap) => blob(-rx, cy - ry, cz - rz, rx, cy + ry, cz + rz, 1, c || bd, { under: u || bl, tap });
          const onTailStream = (big) => { if (bones[6]) bone = 6; for (const sd of [-1, 1]) tube([[sd * 0.06, 0.54, -0.5], [sd * 0.16, 0.5, -0.8], [sd * 0.1, 0.56, -1.05], [sd * 0.2, 0.5, big ? -1.5 : -1.25]], [0.022, 0.02, 0.016, 0.004], '#8fe8ff', { emis: true, cap0: 'round', cap1: 'none' }); bone = 0; }; /* two streamers of wind off the tail */
          const chick = (c, fluff, beakC, o = {}) => { // a round fluffy chick: the first stage of most bird lines
            legsB(0.14, 0.08, beakC || orange, 0.025); egg(0.42, 0, 0.3, 0.3, 0.3, c, o.u || bl);
            for (let i = 0; i < 10; i++) { const a = i * 2.4, u = ((i * 0.618) % 1) * 1.4 - 0.4, k = Math.sqrt(Math.max(0, 1 - u * u)); cone([Math.cos(a) * k * 0.28, 0.42 + u * 0.28, Math.sin(a) * k * 0.28], [Math.cos(a) * k, u, Math.sin(a) * k], 0.08, 0.03, fluff || c); }
            H(0.62); ball(0, 0.76, 0.06, 0.22, c, { n: 3 }); look(0.1, 0.8, 0.22, 0.06, { col: o.eye, glow: o.glow }); beak(o.beak || 'cone', 0.72, 0.26, 0.05, o.beakL || 0.1, beakC);
            if (o.head) o.head(); bone = 0; wings2(0.26, 0.5, 0.02, 0.32, { c, n: 3, fold: -0.9 });
            fanTail([0, 0.36, -0.28], 3, 0.12, 0.8, c); if (o.after) o.after(); };

          // ======== FLAME ========
          if (P === 'emberchick') chick(bd, glw, orange, { head: () => { for (let i = 0; i < 3; i++) cone([(i - 1) * 0.05, 0.96, 0.04], [(i - 1) * 0.4, 1, -0.2], 0.14, 0.035, i === 1 ? glw : ac, { emis: true }); } });
          else if (P === 'flamekestrel' || P === 'phoenix') { // a falcon of fire, then the phoenix: a crown of flame and a train of burning plumes
            const big = P === 'phoenix', k = big ? 1.25 : 1;
            legsB(0.3, 0.09, '#e8c23a', 0.03 * k); egg(0.6, 0.0, 0.2 * k, 0.24 * k, 0.34 * k, bd, bl, [0.8, 1]);
            H(0.86); ball(0, 0.92, 0.26, 0.15 * k, bd, { n: 3 }); for (const sd of [-1, 1]) tube([[sd * 0.08, 0.9, 0.36], [sd * 0.1, 0.8, 0.34]], [0.02, 0.012], dk, { cap0: 'round', cap1: 'round' });
            look(0.08, 0.95, 0.34, 0.04, { brow: dk, glow: big, col: big ? glw : null }); beak('hook', 0.9, 0.38, 0.035, 0.1, '#3a3230');
            if (big) for (let i = 0; i < 5; i++) cone([(i - 2) * 0.04, 1.04, 0.22 - Math.abs(i - 2) * 0.04], [(i - 2) * 0.3, 1, -0.6], 0.3 - Math.abs(i - 2) * 0.05, 0.04, i % 2 ? ac : glw, { emis: true }); bone = 0;
            if (big) display2(0.18 * k, 0.76, 0.04, 1.0, { c: '#ff7a2a', f: '#ff9a3a', f2: '#ffd25a', emis: true, n: 11, up: 1 }); else wings2(0.18 * k, 0.72, 0.06, 0.8, { c: bd, f: ac, n: 7 });
            if (big) { B(6, 'tail', [0, 0.56, -0.34]); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.2; const p0 = [0, 0.56, -0.34], p1 = [Math.sin(a) * 0.3, 0.4, -0.9], p2 = [Math.sin(a) * 0.5, 0.5 + (i % 2) * 0.1, -1.5]; tube([p0, p1, p2], [0.03, 0.025, 0.015], i % 2 ? ac : glw, { emis: true, cap0: 'none', cap1: 'round' }); ball(p2[0], p2[1], p2[2], 0.06, glw, { emis: true, n: 2 }); } bone = 0; }
            else fanTail([0, 0.56, -0.32], 5, 0.4, 0.5, [bd, ac], { edge: dk });
          } else if (P === 'emberrobin' || P === 'firerobin') { // a robin whose breast is an ember; grown, the breast burns and its head is crested
            const big = P === 'firerobin', k = big ? 1.2 : 0.9, brown = hexMix(bd, '#6a4a3a', 0.6);
            legsB(0.2, 0.07, '#3a3230', 0.022 * k); egg(0.48, 0, 0.22 * k, 0.24 * k, 0.26 * k, brown, brown); blob(-0.18 * k, 0.32, 0.0, 0.18 * k, 0.66, 0.26 * k, 1, big ? glw : ac, { emis: big });
            H(0.7); ball(0, 0.78, 0.14, 0.16 * k, brown, { n: 3 }); look(0.08, 0.82, 0.26, 0.045); beak('cone', 0.76, 0.28, 0.025, 0.08, '#3a3230');
            if (big) for (let i = 0; i < 3; i++) cone([0, 0.92, 0.1 - i * 0.06], [0, 1, -0.6], 0.18, 0.035, i % 2 ? ac : glw, { emis: true }); bone = 0;
            wings2(0.2 * k, 0.6, 0.02, 0.5 * k, { c: brown, n: 5 }); fanTail([0, 0.5, -0.24], 4, 0.3, 0.5, brown, { up: 0.5 });
          } else if (P === 'magmavulture') { // a vulture with a bare red head, a ruff of ash, wings crusted like cooling lava
            const ash = '#4a4448', lava = '#ffa23a';
            legsB(0.34, 0.12, '#8a8288', 0.04); egg(0.74, -0.04, 0.3, 0.32, 0.38, ash, '#3a3438');
            for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone([Math.cos(a) * 0.16, 1.0, 0.12 + Math.sin(a) * 0.1], [Math.cos(a), -0.2, Math.sin(a) * 0.6], 0.16, 0.05, '#e8e2dc'); }
            tube([[0, 1.0, 0.14], [0, 1.16, 0.26], [0, 1.2, 0.36]], [0.06, 0.05, 0.045], '#c84a4a', { cap0: 'none', cap1: 'none' });
            H(1.18, 0.3); ball(0, 1.24, 0.38, 0.1, '#c84a4a', { n: 3 }); look(0.06, 1.28, 0.42, 0.03, { brow: '#8a2a2a' }); beak('hook', 1.22, 0.46, 0.035, 0.16, '#e8e2dc'); bone = 0;
            wings2(0.26, 0.92, 0.04, 1.3, { c: ash, f: ash, f2: '#3a3438', tip: lava, n: 9 });
            for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) tube([[sd * 0.28, 0.9 - i * 0.12, 0.0], [sd * 0.3, 0.84 - i * 0.12, -0.14]], [0.02, 0.015], lava, { emis: true, cap0: 'round', cap1: 'round' });
            fanTail([0, 0.62, -0.4], 6, 0.36, 0.7, ash, { edge: lava });

          // ======== TIDE ========
          } else if (P === 'gullchick') chick('#c8ccd4', '#e0e4ea', '#f2c23a', { beakL: 0.12 });
          else if (P === 'seagull' || P === 'albatross') { // a gull, then an albatross: the same white body, wings that go on and on
            const big = P === 'albatross', grey = hexMix(bd, '#8a94a4', 0.5), white = '#f6f8fa';
            legsB(0.26, 0.1, '#e8c070', 0.03, { web: true }); egg(0.56, 0, 0.22, 0.24, 0.42, white, '#e8ecf0');
            H(0.78, 0.3); ball(0, 0.84, 0.38, 0.15, white, { n: 3 }); look(0.08, 0.88, 0.48, 0.04, { brow: big ? '#6a7484' : null }); beak('hook', 0.84, 0.52, 0.035, big ? 0.24 : 0.16, '#f2c23a');
            if (!big) ball(0, 0.78, 0.6, 0.02, '#d83a3a', { n: 1 }); bone = 0;
            if (big) display2(0.2, 0.72, 0.04, 1.5, { c: grey, f: grey, f2: hexMix(grey, '#3a8ad8', 0.5), tip: '#eaf8ff', n: 13, up: 0.1 }); else wings2(0.2, 0.7, 0.04, 0.9, { c: grey, f: grey, f2: '#2a2e38', n: 7 });
            fanTail([0, 0.56, -0.4], 5, 0.26, 0.5, white);
          } else if (P === 'puffling' || P === 'puffin') { // a puffling all dark fluff; grown, the puffin with its striped orange beak, standing upright
            const big = P === 'puffin', black = '#20242e', white = '#f6f8fa';
            if (!big) chick(black, '#3a3e48', '#3a3e48', { u: '#5a5e68' });
            else { legsB(0.12, 0.1, orange, 0.035, { web: true }); egg(0.56, 0, 0.26, 0.4, 0.24, black, white, [1, 0.85]); blob(-0.2, 0.2, 0.06, 0.2, 0.74, 0.25, 1, white);
              H(0.9); ball(0, 1.02, 0.04, 0.2, black, { n: 3 }); for (const sd of [-1, 1]) blob(sd * 0.12 - 0.07, 0.92, 0.06, sd * 0.12 + 0.07, 1.08, 0.2, 1, white, { n: 2 });
              look(0.1, 1.04, 0.16, 0.035); blob(-0.06, 0.9, 0.18, 0.06, 1.08, 0.36, 0.7, '#e8603a', { tap: [1, 0.6] }); for (let i = 0; i < 2; i++) blob(-0.065, 0.92 + i * 0.04, 0.26 + i * 0.04, 0.065, 0.96 + i * 0.04, 0.28 + i * 0.04, 0.6, i ? '#f2c23a' : '#4a6ab8', { n: 1 }); bone = 0;
              wings2(0.24, 0.8, 0.0, 0.5, { c: black, n: 5, fold: -1.45 }); fanTail([0, 0.3, -0.22], 3, 0.12, 0.6, black); }
          } else if (P === 'heron') { // a grey heron: stilts for legs, an S of a neck, a dagger of a beak, a black plume behind the eye
            const grey = hexMix(bd, '#8a94a4', 0.6), white = '#f2f4f6';
            legsB(0.8, 0.08, '#c8a060', 0.025, { toe: 0.16 }); egg(1.0, 0, 0.18, 0.2, 0.36, grey, white);
            tube([[0, 1.1, 0.24], [0, 1.36, 0.22], [0, 1.5, 0.36], [0, 1.6, 0.34]], [0.06, 0.05, 0.045, 0.045], white, { cap0: 'none', cap1: 'round' });
            H(1.6, 0.34); ball(0, 1.64, 0.36, 0.08, white, { n: 3 }); look(0.05, 1.67, 0.4, 0.025); beak('spear', 1.63, 0.42, 0.03, 0.36, '#e8c23a');
            tube([[0, 1.68, 0.32], [0, 1.68, 0.12], [0, 1.6, -0.06]], [0.015, 0.012, 0.006], '#20242e', { cap0: 'round', cap1: 'round' }); bone = 0;
            wings2(0.17, 1.1, 0.04, 1.0, { c: grey, f: grey, f2: '#3a3e48', n: 8 }); fanTail([0, 0.96, -0.34], 4, 0.18, 0.5, grey); hover = 0;

          // ======== BLOOM ========
          } else if (P === 'peachick') chick(hexMix(bd, '#c8b48a', 0.5), null, '#8a6a42', { head: () => { for (let i = 0; i < 3; i++) { tube([[0, 0.96, 0.04], [(i - 1) * 0.06, 1.08, 0.0]], [0.008, 0.008], dk, { cap0: 'none', cap1: 'none' }); ball((i - 1) * 0.06, 1.1, 0.0, 0.025, ac, { n: 1 }); } } });
          else if (P === 'peafowl' || P === 'bloompeacock') { // a garden that walks like a peafowl: leaf-scale feathers, a crest of buds, a train of leaves; grown, the train opens into a giant flower
            const big = P === 'bloompeacock', green = hexMix('#2f8a52', bd, 0.25), lime = '#8ad05a', pink = '#f47ab8', pale = '#ffd8ec', gold = '#ffd25a', vine = '#3f6b2a';
            legsB(0.36, 0.08, vine, 0.03); egg(0.64, 0, 0.21, 0.25, 0.32, green, lime);
            for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 1.8; plate([[Math.sin(a) * 0.17, 0.74 - r * 0.1, 0.22 - r * 0.02], [Math.sin(a) * 0.2 - 0.04, 0.66 - r * 0.1, 0.27 - r * 0.02], [Math.sin(a) * 0.2 + 0.04, 0.66 - r * 0.1, 0.27 - r * 0.02]], 0.015, r % 2 ? lime : hexMix(lime, green, 0.4)); } // leaf scales down the breast
            tube([[0, 0.76, 0.2], [0, 0.98, 0.28], [0, 1.08, 0.3]], [0.08, 0.06, 0.055], green, { cap0: 'none', cap1: 'round' });
            tube([[0.07, 0.8, 0.24], [-0.07, 0.9, 0.3], [0.06, 1.0, 0.32], [-0.04, 1.06, 0.34]], [0.014, 0.014, 0.014, 0.012], vine, { cap0: 'round', cap1: 'round' }); // a vine wound round the neck
            H(1.06, 0.3); ball(0, 1.1, 0.32, 0.1, green, { n: 3 }); for (const sd of [-1, 1]) blob(sd * 0.065 - 0.035, 1.08, 0.3, sd * 0.065 + 0.035, 1.16, 0.4, 0.6, big ? pale : lime, { n: 1 });
            look(0.06, 1.12, 0.38, 0.03, { col: gold, brow: big ? vine : null }); beak('cone', 1.09, 0.41, 0.025, 0.08, gold);
            for (let i = 0; i < (big ? 5 : 3); i++) { const a = (i / ((big ? 5 : 3) - 1) - 0.5) * 1.2, tp = [Math.sin(a) * 0.14, 1.36 + Math.cos(a) * 0.06, 0.22]; tube([[0, 1.16, 0.3], tp], [0.018, 0.014], vine, { cap0: 'none', cap1: 'round' });
              if (big) { for (let p = 0; p < 5; p++) { const q = p / 5 * Math.PI * 2; ball(tp[0] + Math.cos(q) * 0.035, tp[1] + Math.sin(q) * 0.035, tp[2], 0.026, pink, { n: 1 }); } ball(tp[0], tp[1], tp[2] + 0.01, 0.02, gold, { emis: true, n: 1 }); }
              else blob(tp[0] - 0.03, tp[1] - 0.02, tp[2] - 0.03, tp[0] + 0.03, tp[1] + 0.07, tp[2] + 0.03, 1, pink, { tap: [1, 0.3] }); } bone = 0;
            const leafWing = (sd) => { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.18, 0.72, 0.06], { side: sd, fold: -0.2 }); for (let i = 0; i < 4; i++) { const b0 = [sd * 0.2, 0.74 - i * 0.04, 0.06 - i * 0.06], tip = [sd * 0.26, 0.6 - i * 0.05, -0.36 - i * 0.06]; plate([b0, [sd * 0.3, (b0[1] + tip[1]) / 2 + 0.04, (b0[2] + tip[2]) / 2], tip, [sd * 0.18, (b0[1] + tip[1]) / 2 - 0.06, (b0[2] + tip[2]) / 2]], 0.015, i % 2 ? green : lime, { edge: vine }); } bone = 0; };
            leafWing(-1); leafWing(1);
            B(6, 'tail', [0, 0.66, -0.3]);
            if (!big) { for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 0.5, tp = [Math.sin(a) * 0.5, 0.5 + (i % 2) * 0.05, -1.0 - Math.cos(a) * 0.1]; plate([[Math.sin(a) * 0.06 - 0.04, 0.64, -0.3], [tp[0] - 0.06, tp[1], tp[2] + 0.2], tp, [tp[0] + 0.06, tp[1], tp[2] + 0.2], [Math.sin(a) * 0.06 + 0.04, 0.64, -0.3]], 0.015, i % 2 ? green : lime, { edge: vine }); blob(tp[0] - 0.05, tp[1] - 0.04, tp[2] - 0.1, tp[0] + 0.05, tp[1] + 0.06, tp[2] + 0.02, 1, pink, { n: 2 }); } } // a train of long leaves, each ending in a closed bud
            else { const c = [0, 1.08, -0.42]; // the train opens: a flower taller than the bird, two rings of petals round a glowing heart, leaves between
              for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.9; const d = [Math.sin(a), Math.cos(a), 0]; plate([[c[0] + d[0] * 0.2, c[1] + d[1] * 0.2 - 0.3, c[2] - 0.06], [c[0] + d[0] * 0.95 - d[1] * 0.06, c[1] + d[1] * 0.95 - 0.3 + d[0] * 0.06, c[2] - 0.12], [c[0] + d[0] * 1.15, c[1] + d[1] * 1.15 - 0.3, c[2] - 0.14], [c[0] + d[0] * 0.95 + d[1] * 0.06, c[1] + d[1] * 0.95 - 0.3 - d[0] * 0.06, c[2] - 0.12]], 0.015, i % 2 ? green : lime, { edge: vine }); }
              for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * 2.6, d = [Math.sin(a), Math.cos(a)], w = 0.22; plate([[c[0] + d[0] * 0.16, c[1] + d[1] * 0.16 - 0.3, c[2]], [c[0] + d[0] * 0.6 - d[1] * w, c[1] + d[1] * 0.6 - 0.3 + d[0] * w, c[2] - 0.04], [c[0] + d[0] * 0.9, c[1] + d[1] * 0.9 - 0.3, c[2] - 0.06], [c[0] + d[0] * 0.6 + d[1] * w, c[1] + d[1] * 0.6 - 0.3 - d[0] * w, c[2] - 0.04]], 0.02, pink, { edge: '#c8407a' });
                ball(c[0] + d[0] * 0.66, c[1] + d[1] * 0.66 - 0.3, c[2] + 0.02, 0.05, gold, { emis: true, n: 2 }); }
              for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.2, d = [Math.sin(a), Math.cos(a)], w = 0.12; plate([[c[0], c[1] - 0.3, c[2] + 0.03], [c[0] + d[0] * 0.3 - d[1] * w, c[1] + d[1] * 0.3 - 0.3 + d[0] * w, c[2] + 0.03], [c[0] + d[0] * 0.48, c[1] + d[1] * 0.48 - 0.3, c[2] + 0.03], [c[0] + d[0] * 0.3 + d[1] * w, c[1] + d[1] * 0.3 - 0.3 - d[0] * w, c[2] + 0.03]], 0.015, pale); }
              ball(c[0], c[1] - 0.3, c[2] + 0.06, 0.12, gold, { emis: true, n: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; ball(Math.cos(a) * 0.9, 0.9 + (i % 3) * 0.3, -0.4 + Math.sin(a) * 0.2, 0.025, gold, { emis: true, n: 1 }); } }
            bone = 0; hover = 0; flyer = false;
          } else if (P === 'cygnet' || P === 'lotusswan') { // a grey cygnet; grown, a white swan with a lotus opening on its back
            const big = P === 'lotusswan';
            if (!big) chick('#a8aeb8', '#c8ccd4', '#3a3e48', { beak: 'duck', beakL: 0.1 });
            else { legsB(0.16, 0.12, '#3a3e48', 0.035, { web: true }); egg(0.42, 0, 0.3, 0.26, 0.44, '#f6f8fa', '#e8ecf0', [1, 0.9]);
              tube([[0, 0.5, 0.32], [0, 0.86, 0.4], [0, 1.1, 0.3], [0, 1.16, 0.38]], [0.08, 0.065, 0.055, 0.05], '#f6f8fa', { cap0: 'none', cap1: 'round' });
              H(1.16, 0.38); ball(0, 1.18, 0.4, 0.08, '#f6f8fa', { n: 3 }); blob(-0.04, 1.14, 0.44, 0.04, 1.22, 0.5, 0.6, '#16121e', { n: 1 }); look(0.055, 1.2, 0.44, 0.022); beak('duck', 1.16, 0.48, 0.035, 0.14, '#e8603a'); bone = 0;
              wings2(0.26, 0.56, 0.06, 0.7, { c: '#f6f8fa', f: '#ffffff', f2: '#eef0f4', n: 7, fold: -1.0 });
              for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + r * 0.5; plate([[0, 0.66, -0.06], [Math.cos(a) * (0.26 - r * 0.08), 0.84 + r * 0.06, -0.06 + Math.sin(a) * (0.26 - r * 0.08)], [Math.cos(a + 0.4) * (0.18 - r * 0.06), 0.78 + r * 0.06, -0.06 + Math.sin(a + 0.4) * (0.18 - r * 0.06)]], 0.015, r ? '#f4c8e0' : '#f4a3d2'); }
              ball(0, 0.8, -0.06, 0.06, '#ffe08a', { emis: true, n: 2 }); fanTail([0, 0.5, -0.42], 3, 0.14, 0.6, '#f6f8fa', { up: 0.6 }); }
          } else if (P === 'hummingbird') { // a hummingbird: a jewel of a body, a needle beak, wings that never stop
            legsB(0.16, 0.05, '#3a3230', 0.015); egg(0.5, 0, 0.14, 0.16, 0.26, bd, bl, [0.7, 1]); blob(-0.1, 0.4, 0.06, 0.1, 0.6, 0.2, 1, ac, { emis: true });
            H(0.64, 0.18); ball(0, 0.7, 0.2, 0.11, bd, { n: 3 }); look(0.06, 0.72, 0.28, 0.035); beak('spear', 0.7, 0.3, 0.016, 0.34, '#2a2420'); bone = 0;
            wings2(0.12, 0.6, 0.02, 0.6, { c: hexMix(bd, '#ffffff', 0.4), n: 6, fold: -0.2, long: 1.1 }); fanTail([0, 0.44, -0.24], 5, 0.18, 0.7, bd); hover = 0.4;

          // ======== STONE ========
          } else if (P === 'emuchick') chick('#c8b48a', '#8a6a42', '#3a3230', { after: () => { for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) blob(sd * 0.24 - 0.02, 0.32 + i * 0.12, -0.12, sd * 0.24 + 0.02, 0.36 + i * 0.12, 0.12, 0.6, '#6a4a2e', { n: 1 }); } });
          else if (P === 'rockemu' || P === 'terrorbird') { // an emu grown in stone country: a shaggy runner; then the terror bird, a giant with a hooked axe of a beak
            const big = P === 'terrorbird', shag = hexMix(bd, '#6a5a4a', 0.5), hip = big ? 0.66 : 0.62;
            legsB(hip, 0.14, '#6a6470', big ? 0.06 : 0.045, { thigh: true, thighC: shag, toe: big ? 0.3 : 0.2 });
            egg(hip + 0.3, 0, big ? 0.32 : 0.28, big ? 0.32 : 0.28, big ? 0.48 : 0.36, shag, hexMix(shag, dk, 0.3));
            for (let i = 0; i < 18; i++) { const a = i * 2.4, u = ((i * 0.618) % 1); cone([Math.cos(a) * 0.26, hip + 0.3 + u * 0.2, -0.1 - Math.abs(Math.sin(a)) * 0.24], [Math.cos(a) * 0.3, -1, -0.3], 0.24, 0.05, i % 2 ? shag : hexMix(shag, dk, 0.3)); }
            if (!big) { tube([[0, hip + 0.4, 0.3], [0, hip + 0.8, 0.36], [0, hip + 1.0, 0.4]], [0.07, 0.06, 0.06], hexMix(shag, '#4a6ab8', 0.3), { cap0: 'none', cap1: 'round' }); H(hip + 1.0, 0.4); ball(0, hip + 1.04, 0.44, 0.1, shag, { n: 3 }); look(0.06, hip + 1.08, 0.5, 0.03); beak('duck', hip + 1.02, 0.52, 0.04, 0.1, '#3a3230'); bone = 0; }
            else { tube([[0, hip + 0.44, 0.36], [0, hip + 0.82, 0.5]], [0.12, 0.11], shag, { cap0: 'none', cap1: 'round' }); H(hip + 0.86, 0.5); blob(-0.16, hip + 0.7, 0.42, 0.16, hip + 1.06, 0.72, 1, shag);
              blob(-0.12, hip + 0.66, 0.64, 0.12, hip + 0.98, 1.1, 0.7, '#d8c8a0', { tap: [1, 0.8] }); curl([0, hip + 0.92, 1.06], [0, -0.2, 1], 0.2, 0.06, '#d8c8a0', [0, -1.6, 0]); tube([[-0.11, hip + 0.8, 0.7], [0, hip + 0.78, 1.04], [0.11, hip + 0.8, 0.7]], [0.012, 0.012, 0.012], '#3a3230', { cap0: 'round', cap1: 'round' });
              look(0.12, hip + 0.96, 0.62, 0.035, { brow: dk, col: '#ffcf5a' }); for (let i = 0; i < 4; i++) cone([0, hip + 1.04, 0.46 - i * 0.08], [0, 1, -0.6], 0.14, 0.03, ac); bone = 0; }
            wings2(0.26, hip + 0.42, 0.06, 0.3, { c: shag, n: 4, fold: -1.4 }); hover = 0; flyer = false;
          } else if (P === 'hornbillchick' || P === 'hornbill') { // a hornbill: a beak like a carved horn with a stone casque on top of it
            const big = P === 'hornbill', black = '#20242e', cream = '#f2ead6';
            if (!big) chick(black, '#3a3e48', cream, { beak: 'big', beakL: 0.16, after: () => { bone = 1; blob(-0.04, 0.8, 0.22, 0.04, 0.86, 0.34, 0.6, bd, { n: 1 }); bone = 0; } });
            else { legsB(0.26, 0.1, '#3a3e48', 0.035); egg(0.6, 0, 0.24, 0.26, 0.4, black, cream);
              H(0.86, 0.3); ball(0, 0.92, 0.34, 0.15, black, { n: 3 }); look(0.08, 0.98, 0.44, 0.04, { brow: '#3a3e48', col: '#d83a3a' }); beak('big', 0.9, 0.44, 0.06, 0.42, cream);
              blob(-0.06, 0.98, 0.4, 0.06, 1.14, 0.78, 0.6, bd, { under: hexMix(bd, dk, 0.3), tap: [1, 0.8] }); bone = 0;
              wings2(0.22, 0.74, 0.04, 1.0, { c: black, f: black, f2: cream, n: 8 }); fanTail([0, 0.56, -0.4], 5, 0.6, 0.4, [cream, black], { up: -0.1 }); }
          } else if (P === 'shoebill') { // a shoebill: still as a statue, grey as one, a huge clog of a beak and an unblinking stare
            const grey = hexMix(bd, '#7a8494', 0.6);
            legsB(0.6, 0.1, '#4a4448', 0.035, { toe: 0.22 }); egg(0.98, 0, 0.26, 0.3, 0.32, grey, hexMix(grey, '#ffffff', 0.2), [0.85, 1]);
            H(1.26, 0.1); ball(0, 1.36, 0.12, 0.2, grey, { n: 3 }); for (let i = 0; i < 4; i++) cone([0, 1.5, 0.02 - i * 0.04], [0, 0.4, -1], 0.12, 0.025, grey);
            blob(-0.15, 1.2, 0.18, 0.15, 1.4, 0.62, 0.8, '#c8b490', { tap: [1, 0.8] }); curl([0, 1.36, 0.6], [0, -0.3, 1], 0.12, 0.05, '#c8b490', [0, -1.8, 0]); tube([[-0.14, 1.28, 0.2], [0, 1.26, 0.6], [0.14, 1.28, 0.2]], [0.01, 0.01, 0.01], '#4a4448', { cap0: 'round', cap1: 'round' });
            look(0.13, 1.44, 0.24, 0.035, { col: '#e8e2a0', brow: hexMix(grey, '#2a2e38', 0.4) }); bone = 0;
            wings2(0.24, 1.14, 0.04, 1.1, { c: grey, n: 8 }); fanTail([0, 0.86, -0.3], 4, 0.2, 0.5, grey); hover = 0;

          // ======== GALE ========
          } else if (P === 'eaglet') chick('#dfe6f2', '#ffffff', '#e8c23a', { beak: 'hook', beakL: 0.12, glow: false, eye: '#ffcf5a', head: () => { plate([[-0.02, 0.96, 0.08], [0.04, 1.08, 0.02], [0.0, 1.06, 0.02], [0.05, 1.18, -0.06], [-0.04, 1.05, 0.0], [0.0, 1.07, 0.0]], 0.018, '#ffe65a', { emis: true }); }, after: () => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; ball(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.18 + 0.02, 0.07, '#ffffff', { n: 2 }); } } }); /* a puff of storm cloud with a spark of a crest and a collar of cloud */
          else if (P === 'hawk' || P === 'stormeagle') { /* birds of the storm front, not of the field guide: slate as a thundercloud, a bolt for a crest, a ruff of cloud, lightning barred down the chest; the eagle carries cloud at its wingtips and lightning in its talons */
            const big = P === 'stormeagle', slate = hexMix(bd, '#4a5a7e', 0.65), white = '#f6f8fa', k = big ? 1.25 : 1, bolt = '#ffe65a', cy0 = '#8fe8ff';
            legsB(0.32, 0.1, '#e8c23a', 0.035 * k, { thigh: true, thighC: slate }); egg(0.66, 0, 0.24 * k, 0.28 * k, 0.36 * k, slate, big ? '#c8d2e6' : '#dfe6f2');
            for (let i = 0; i < 3; i++) { const y = 0.74 - i * 0.1, z = 0.3 * k + 0.02 - i * 0.02, w = 0.11 - i * 0.02; plate([[-w, y, z], [-w * 0.3, y - 0.05, z + 0.01], [0, y - 0.01, z + 0.012], [w * 0.3, y - 0.06, z + 0.01], [w, y, z], [w * 0.3, y - 0.035, z + 0.012], [0, y + 0.012, z + 0.014], [-w * 0.3, y - 0.03, z + 0.012]], 0.012, i % 2 ? bolt : cy0, { emis: true }); } /* chevrons of lightning */
            H(0.94, 0.26); ball(0, 1.0, 0.3, 0.16 * k, big ? white : slate, { n: 3 }); look(0.09, 1.04, 0.42, 0.045, { brow: big ? '#c8ccd4' : dk, col: '#ffcf5a' }); beak('hook', 0.98, 0.46, 0.04, 0.14 * k, '#e8c23a');
            plate([[-0.02, 1.13 * (big ? 1.03 : 1), 0.3], [0.05, 1.3, 0.2], [0.0, 1.27, 0.2], [0.06, 1.44, 0.08], [-0.05, 1.26, 0.18], [0.0, 1.29, 0.18], [-0.06, 1.14, 0.26]], 0.02, bolt, { emis: true }); /* the crest is a bolt */
            for (let i = 0; i < (big ? 9 : 6); i++) { const a = i / (big ? 9 : 6) * Math.PI * 2; ball(Math.cos(a) * 0.15 * k, 0.88 + Math.sin(a) * 0.05, 0.24 + Math.sin(a) * 0.08, (big ? 0.075 : 0.055), white, { n: 2 }); } bone = 0;
            if (big) { display2(0.22 * k, 0.84, 0.02, 1.2, { c: slate, n: 11, f: slate, f2: hexMix(slate, dk, 0.3), tip: cy0, up: 0.8 }); for (const sd of [-1, 1]) { bone = sd < 0 ? 7 : 8; for (let i = 0; i < 3; i++) ball(sd * (0.8 + i * 0.14), 1.34 + (i % 2) * 0.1, -0.24, 0.12 - i * 0.02, '#e8ecf2', { n: 2 }); bone = 0; } } else wings2(0.22 * k, 0.8, 0.04, 1.0, { c: slate, n: 8, f: slate, f2: hexMix(slate, dk, 0.3), tip: cy0 });
            fanTail([0, 0.56, -0.36], 6, big ? 0.5 : 0.38, 0.6, big ? white : [slate, '#c8d2e6'], { edge: cy0 }); onTailStream(big);
            if (big) for (const sd of [-1, 1]) { bone = sd < 0 ? 4 : 5; plate([[sd * 0.12, 0.06, 0.2], [sd * 0.14, 0.2, 0.32], [sd * 0.12, 0.14, 0.32], [sd * 0.14, 0.3, 0.44]], 0.02, bolt, { emis: true }); bone = 0; }
          } else if (P === 'swallow' || P === 'swift') { // a barn swallow with a forked tail; then a swift, all scythe wings, a dart on the wind
            const big = P === 'swift', navy = hexMix(bd, '#203060', 0.5);
            legsB(0.12, 0.06, '#3a3230', 0.016); egg(0.4, 0, 0.14, 0.15, 0.3, navy, big ? navy : '#f2e2d0', [0.8, 1]); if (!big) blob(-0.08, 0.36, 0.18, 0.08, 0.5, 0.28, 1, '#c8503a', { n: 2 });
            H(0.5, 0.22); ball(0, 0.52, 0.26, 0.11, navy, { n: 3 }); look(0.065, 0.55, 0.33, 0.03); beak('cone', 0.5, 0.36, 0.02, 0.05, '#2a2420'); bone = 0;
            wings2(0.12, 0.46, 0.04, big ? 1.1 : 0.8, { c: navy, n: 7, long: big ? 1.35 : 1.1, fold: -1.35 });
            B(6, 'tail', [0, 0.38, -0.28]); for (const sd of [-1, 1]) plate([[0, 0.38, -0.28], [sd * 0.08, 0.38, -0.32], [sd * (big ? 0.16 : 0.22), 0.36, big ? -0.6 : -0.86]], 0.015, navy); bone = 0; hover = 0.18;
          } else if (P === 'frigatebird') { // a frigatebird: black, all angles, a scarlet throat pouch blown up like a balloon
            const black = '#20242e';
            legsB(0.16, 0.08, '#3a3e48', 0.02); egg(0.46, 0, 0.18, 0.2, 0.36, black, black);
            ball(0, 0.4, 0.24, 0.17, '#e83a3a', { n: 3 });
            H(0.62, 0.26); ball(0, 0.66, 0.3, 0.11, black, { n: 3 }); look(0.065, 0.7, 0.38, 0.03); beak('hook', 0.66, 0.4, 0.025, 0.2, '#8a8e98'); bone = 0;
            wings2(0.16, 0.56, 0.04, 1.6, { c: black, n: 9, long: 0.75, fold: -1.35 });
            B(6, 'tail', [0, 0.42, -0.34]); for (const sd of [-1, 1]) plate([[0, 0.42, -0.34], [sd * 0.06, 0.42, -0.38], [sd * 0.2, 0.4, -0.9]], 0.015, black); bone = 0;

          // ======== FROST ========
          } else if (P === 'snowowlet' || P === 'snowyowl' || P === 'auroraowl') { // an owlet ball of fluff, a snowy owl, then a great owl with the aurora in its wings
            const k = P === 'snowowlet' ? 0 : P === 'snowyowl' ? 1 : 2, white = '#f6f8fa', fleck = '#3a3e48';
            const top = [0.86, 1.1, 1.36][k], w = [0.32, 0.32, 0.4][k];
            legsB(0.12, 0.12, white, 0.04, { thigh: true, thighC: white }); egg((top + 0.12) / 2, 0, w, (top - 0.12) / 2, w * 0.85, white, k === 0 ? '#e0e4ea' : white, [1, 0.9]);
            if (k >= 1) for (let i = 0; i < 14; i++) { const a = (i * 2.4) % (Math.PI * 1.4) - 0.7 + Math.PI, y = 0.3 + ((i * 0.618) % 1) * (top - 0.5); blob(Math.sin(a) * w * 0.96 - 0.025, y - 0.01, Math.cos(a) * w * 0.8 - 0.025, Math.sin(a) * w * 0.96 + 0.025, y + 0.01, Math.cos(a) * w * 0.8 + 0.025, 0.7, fleck, { n: 1 }); }
            H(top - 0.1); const hy = top + 0.06; blob(-w * 0.9, hy - 0.2, -w * 0.7, w * 0.9, hy + 0.18, w * 0.7, 1, white);
            for (const sd of [-1, 1]) { ring(sd * 0.11, hy, w * 0.66, 0.1, 0.1, 0.02, '#e0e4ea'); } look(0.11, hy, w * 0.66, 0.065, { col: '#f2c23a', glow: k === 2 }); beak('hook', hy - 0.08, w * 0.7, 0.03, 0.06, '#3a3e48');
            if (k >= 1) for (const sd of [-1, 1]) cone([sd * 0.18, hy + 0.14, 0.04], [sd * 0.4, 1, -0.2], 0.1, 0.03, white);
            if (k === 0) for (let i = 0; i < 4; i++) cone([(i - 1.5) * 0.06, hy + 0.18, 0], [(i - 1.5) * 0.4, 1, -0.2], 0.08, 0.025, white); bone = 0;
            const aur = (i, n) => ['#7ae8c8', '#7ab8f8', '#b88af8', '#f88ad8'][Math.floor(i / n * 4)];
            if (k === 2) display2(w * 0.9, top - 0.3, 0.0, 1.2, { c: white, n: 12, feather: aur, emis: true, up: 0.45 }); else wings2(w * 0.9, top - 0.3, 0.0, [0.5, 0.9][k], { c: white, n: 7 });
            fanTail([0, 0.3, -w * 0.8], 5, 0.2, 0.7, white); hover = 0.06;
          } else if (P === 'cranechick' || P === 'crane') { // a crane chick; grown, a red-crowned crane, tall as a person, dancing
            const big = P === 'crane', white = '#f6f8fa', black = '#20242e';
            if (!big) chick('#c8b48a', '#e0d0b0', '#8a8288', { beakL: 0.14 });
            else { legsB(0.9, 0.08, black, 0.025, { toe: 0.18 }); egg(1.1, 0, 0.2, 0.22, 0.34, white, white);
              tube([[0, 1.2, 0.2], [0, 1.5, 0.28], [0, 1.74, 0.24], [0, 1.84, 0.3]], [0.06, 0.05, 0.045, 0.045], black, { cap0: 'none', cap1: 'round' });
              H(1.84, 0.3); ball(0, 1.88, 0.32, 0.08, white, { n: 3 }); ball(0, 1.94, 0.3, 0.05, '#d83a3a', { n: 2 }); look(0.05, 1.89, 0.37, 0.022); beak('spear', 1.87, 0.38, 0.025, 0.26, '#a8a49a'); bone = 0;
              wings2(0.18, 1.18, 0.04, 1.2, { c: white, n: 9, f: white, f2: black }); B(6, 'tail', [0, 1.04, -0.32]); for (let i = 0; i < 5; i++) tube([[0, 1.04, -0.32], [(i - 2) * 0.06, 0.94, -0.5], [(i - 2) * 0.08, 0.8, -0.56]], [0.03, 0.025, 0.01], black, { cap0: 'none', cap1: 'round' }); bone = 0; hover = 0; }
          } else if (P === 'snowgoose') { // a snow goose, wings tipped black, honking through the blizzard with ice on its back
            const white = '#f6f8fa';
            legsB(0.2, 0.12, '#e8803a', 0.035, { web: true }); egg(0.52, 0, 0.26, 0.26, 0.4, white, '#e8ecf0');
            tube([[0, 0.62, 0.3], [0, 0.84, 0.38], [0, 0.96, 0.4]], [0.08, 0.065, 0.06], white, { cap0: 'none', cap1: 'round' });
            H(0.96, 0.4); ball(0, 1.0, 0.42, 0.1, white, { n: 3 }); look(0.06, 1.03, 0.48, 0.03); beak('duck', 0.98, 0.5, 0.04, 0.14, '#e8803a'); tube([[-0.035, 0.96, 0.52], [0.035, 0.96, 0.52]], [0.012, 0.012], '#2a2420', { cap0: 'round', cap1: 'round' }); bone = 0;
            wings2(0.26, 0.66, 0.04, 0.9, { c: white, n: 8, f: white, f2: '#20242e' }); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.08, 0.76, -0.1 - Math.abs(i - 2) * 0.06], [0, 1, -0.3], 0.14, 0.035, glw, { emis: true });
            fanTail([0, 0.5, -0.4], 5, 0.18, 0.7, white);

          // ======== SPARK ========
          } else if (P === 'zapchick') chick(bd, glw, '#3a3e48', { head: () => { plate([[0, 0.96, 0.06], [0.02, 1.08, 0.02], [0, 1.04, 0.0], [0.02, 1.18, -0.06]], 0.025, ac, { emis: true }); } });
          else if (P === 'cockatoo' || P === 'thundercockatoo') { // a cockatoo with a crest it raises like a fan; grown, the crest is a crown of lightning
            const big = P === 'thundercockatoo', white = '#f6f8fa', k = big ? 1.2 : 1;
            legsB(0.24, 0.1, '#6a6470', 0.035, { thigh: true, thighC: white }); egg(0.58, 0, 0.24 * k, 0.3 * k, 0.28 * k, white, '#eef0f4', [0.8, 1]);
            H(0.86); ball(0, 0.96, 0.08, 0.18 * k, white, { n: 3 }); look(0.1, 0.98, 0.22, 0.04, { brow: big ? '#c8ccd4' : null, col: big ? glw : null, glow: big }); beak('big', 0.92, 0.22, 0.06, 0.1, '#3a3e48');
            for (const sd of [-1, 1]) ball(sd * 0.12, 0.9, 0.18, 0.04, ac, { n: 2 });
            for (let i = 0; i < (big ? 7 : 5); i++) { const a = (i / ((big ? 7 : 5) - 1) - 0.5) * 1.6; const b = [0, 1.08, 0.04 - i * 0.02]; if (big) plate([b, [Math.sin(a) * 0.14, 1.26, -0.06], [Math.sin(a) * 0.1, 1.22, -0.08], [Math.sin(a) * 0.26, 1.46 + Math.cos(a) * 0.1, -0.2]], 0.025, i % 2 ? ac : glw, { emis: true }); else cone(b, [Math.sin(a), 1, -0.6], 0.3, 0.04, ac); } bone = 0;
            if (big) display2(0.22 * k, 0.74, 0.02, 0.9, { c: white, n: 10, tip: glw, up: 1 }); else wings2(0.22 * k, 0.72, 0.02, 0.8, { c: white, n: 8 }); fanTail([0, 0.42, -0.26], 5, 0.36, 0.5, white);
          } else if (P === 'kingfisherchick' || P === 'kingfisher') { // a kingfisher: an electric-blue back, an orange breast and a beak like a dart
            const big = P === 'kingfisher', blue = hexMix('#2a8ad8', bd, 0.25);
            if (!big) chick(blue, glw, '#2a2420', { u: orange, beak: 'spear', beakL: 0.16 });
            else { legsB(0.14, 0.06, '#e8603a', 0.02); egg(0.46, 0, 0.2, 0.22, 0.28, blue, orange, [0.8, 1]); tube([[0, 0.66, 0.2], [0, 0.62, -0.2]], [0.03, 0.03], glw, { emis: true, cap0: 'round', cap1: 'round' });
              H(0.66, 0.18); ball(0, 0.72, 0.2, 0.15, blue, { n: 3 }); for (const sd of [-1, 1]) blob(sd * 0.12 - 0.04, 0.64, 0.18, sd * 0.12 + 0.04, 0.72, 0.28, 0.8, orange, { n: 1 });
              look(0.08, 0.76, 0.3, 0.035); beak('spear', 0.72, 0.32, 0.035, 0.32, '#2a2420'); bone = 0;
              wings2(0.18, 0.56, 0.02, 0.6, { c: blue, n: 6, tip: glw }); fanTail([0, 0.42, -0.26], 4, 0.14, 0.4, blue); }
          } else if (P === 'lyrebird') { // a lyrebird: plain brown until it raises its tail, two curved lyre feathers strung with lightning between them
            const brown = hexMix(bd, '#6a4a2e', 0.6);
            legsB(0.3, 0.08, '#3a3230', 0.03); egg(0.58, 0, 0.2, 0.22, 0.3, brown, hexMix(brown, '#c8b48a', 0.4));
            H(0.8, 0.22); ball(0, 0.86, 0.26, 0.12, brown, { n: 3 }); look(0.07, 0.9, 0.34, 0.035); beak('cone', 0.85, 0.37, 0.025, 0.07, '#3a3230'); bone = 0;
            wings2(0.18, 0.66, 0.04, 0.55, { c: brown, n: 5 });
            B(6, 'tail', [0, 0.56, -0.28]); for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([sd * (0.06 + Math.sin(u * 3) * 0.3), 0.56 + u * 1.0, -0.3 - u * 0.24]); } tube(pts, pts.map((_, i) => 0.035 - i * 0.003), hexMix(brown, '#c8b48a', 0.5), { cap0: 'none', cap1: 'round' }); }
            for (let i = 0; i < 6; i++) { const y = 0.8 + i * 0.12, x = Math.sin(((y - 0.56) / 1.0) * 3) * 0.3 + 0.06; tube([[-x, y, -0.3 - (y - 0.56) * 0.24], [0, y + 0.04, -0.32 - (y - 0.56) * 0.24], [x, y, -0.3 - (y - 0.56) * 0.24]], [0.008, 0.008, 0.008], glw, { emis: true, cap0: 'none', cap1: 'none' }); }
            for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.2; tube([[0, 0.58, -0.3], [Math.sin(a) * 0.3, 0.9, -0.5], [Math.sin(a) * 0.4, 1.1, -0.56]], [0.015, 0.01, 0.004], '#e8e2d4', { cap0: 'none', cap1: 'none' }); } bone = 0; hover = 0;

          // ======== VOID ========
          } else if (P === 'ravenlet') chick('#2a2430', '#3a3440', '#16121e', { eye: ac });
          else if (P === 'raven' || P === 'ravenking') { // a raven, then a raven king with a third eye and a mantle of shadow feathers
            const big = P === 'ravenking', black = hexMix('#1a1620', bd, 0.15), k = big ? 1.25 : 1;
            legsB(0.24, 0.09, '#16121e', 0.03 * k); egg(0.58, 0, 0.22 * k, 0.26 * k, 0.36 * k, black, black);
            for (let i = 0; i < 8; i++) { const a = (i / 7 - 0.5) * 2.4; cone([Math.sin(a) * 0.14, 0.72, 0.24], [Math.sin(a), -0.6, 0.4], 0.14, 0.035, black); }
            H(0.86, 0.26); ball(0, 0.92, 0.3, 0.15 * k, black, { n: 3 }); look(0.08, 0.96, 0.42, 0.035, { col: ac, glow: big, brow: big ? '#3a3440' : null }); beak('hook', 0.9, 0.44, 0.04, 0.18, '#16121e');
            if (big) { ball(0, 1.06, 0.4, 0.04, '#16121e', { n: 2 }); ball(0, 1.06, 0.43, 0.025, glw, { emis: true, n: 1 }); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.05, 1.08, 0.28 - Math.abs(i - 2) * 0.03], [(i - 2) * 0.2, 1, -0.4], 0.16, 0.025, ac); } bone = 0;
            if (big) display2(0.2 * k, 0.78, 0.02, 1.1, { c: black, n: 12, tip: ac, up: 0.6 }); else wings2(0.2 * k, 0.74, 0.04, 1.0, { c: black, n: 8 });
            fanTail([0, 0.5, -0.36], 6, big ? 0.5 : 0.36, 0.6, black, { edge: big ? ac : null });
            if (big) for (let i = 0; i < 6; i++) { const a = i * 2.1; tube([[Math.cos(a) * 0.3, 0.6, -0.2], [Math.cos(a) * 0.46, 0.5 + (i % 2) * 0.1, -0.4], [Math.cos(a) * 0.5, 0.4, -0.66]], [0.04, 0.025, 0.004], '#2a2430', { cap0: 'none', cap1: 'none' }); }
          } else if (P === 'nightjar' || P === 'potoo') { // a nightjar, mottled like bark; then a potoo: a stump of a bird with a huge mouth and great staring yellow eyes
            const big = P === 'potoo', bark = hexMix(bd, '#6a5a4a', 0.6), mott = hexMix(bark, '#2a2420', 0.4);
            legsB(0.1, 0.08, '#3a3230', 0.02); egg(big ? 0.6 : 0.36, 0, big ? 0.24 : 0.2, big ? 0.5 : 0.22, big ? 0.22 : 0.3, bark, hexMix(bark, '#c8b48a', 0.3), big ? [1, 0.8] : null);
            for (let i = 0; i < 16; i++) { const a = i * 2.4, u = ((i * 0.618) % 1) * 1.6 - 0.8, kk = Math.sqrt(Math.max(0, 1 - u * u)); blob(Math.cos(a) * kk * 0.22 - 0.03, (big ? 0.6 : 0.36) + u * (big ? 0.46 : 0.2) - 0.015, Math.sin(a) * kk * 0.22 - 0.03, Math.cos(a) * kk * 0.22 + 0.03, (big ? 0.6 : 0.36) + u * (big ? 0.46 : 0.2) + 0.015, Math.sin(a) * kk * 0.22 + 0.03, 0.7, mott, { n: 1 }); }
            const hy = big ? 1.14 : 0.56; H(hy - 0.06); blob(-0.18, hy - 0.12, -0.12, 0.18, hy + 0.12, 0.18, 1, bark);
            look(0.1, hy + 0.02, 0.14, big ? 0.075 : 0.045, { col: '#ffd22a', glow: big }); tube([[-0.14, hy - 0.08, 0.14], [0, hy - 0.1, 0.19], [0.14, hy - 0.08, 0.14]], [0.014, 0.014, 0.014], mott, { cap0: 'round', cap1: 'round' });
            if (big) blob(-0.13, hy - 0.16, 0.08, 0.13, hy - 0.08, 0.2, 0.8, '#3a1a20');
            for (const sd of [-1, 1]) tube([[sd * 0.08, hy + 0.1, 0.12], [sd * 0.12, hy + 0.14, 0.2]], [0.008, 0.004], mott, { cap0: 'none', cap1: 'none' }); bone = 0;
            wings2(0.18, big ? 0.9 : 0.42, 0.0, big ? 0.8 : 0.7, { c: bark, n: 7, f: bark, f2: mott, fold: -1.45 }); fanTail([0, big ? 0.24 : 0.3, -0.24], 5, big ? 0.36 : 0.3, 0.4, [bark, mott], { up: big ? -0.6 : 0.1 }); hover = big ? 0 : 0.1;
          } else if (P === 'cassowary') { // a cassowary: black plumage like hair, a blue neck, red wattles, a casque of horn on its head and dagger toes
            const black = hexMix('#16121e', bd, 0.12), blue = '#3a8ad8';
            legsB(0.66, 0.16, '#5a5a6a', 0.06, { thigh: true, thighC: black, toe: 0.26 }); for (const sd of [-1, 1]) { bone = sd < 0 ? 4 : 5; cone([sd * 0.16, 0.04, 0.06], [0, -0.1, 1], 0.24, 0.025, '#e8e2d4'); bone = 0; }
            egg(1.0, -0.04, 0.34, 0.34, 0.46, black, black);
            for (let i = 0; i < 20; i++) { const a = (i * 2.4) % (Math.PI * 2), u = ((i * 0.618) % 1); cone([Math.cos(a) * 0.3, 1.0 + u * 0.24, -0.1 - Math.abs(Math.sin(a)) * 0.3], [Math.cos(a) * 0.3, -1, -0.2], 0.3, 0.04, black); }
            tube([[0, 1.16, 0.3], [0, 1.44, 0.42], [0, 1.62, 0.44]], [0.1, 0.07, 0.06], blue, { cap0: 'none', cap1: 'round' }); for (const sd of [-1, 1]) blob(sd * 0.05 - 0.03, 1.12, 0.38, sd * 0.05 + 0.03, 1.32, 0.48, 1, '#d83a3a', { n: 2 });
            H(1.62, 0.44); ball(0, 1.66, 0.46, 0.1, blue, { n: 3 }); look(0.065, 1.7, 0.52, 0.03, { brow: '#2a4a8a', col: '#ffcf5a' }); beak('cone', 1.64, 0.54, 0.035, 0.12, '#2a2420');
            blob(-0.05, 1.7, 0.36, 0.05, 1.96, 0.56, 0.8, hexMix(ac, '#c8a060', 0.4), { tap: [1, 0.5] }); bone = 0;
            wings2(0.3, 1.06, 0.1, 0.2, { c: black, n: 3, fold: -1.45 }); hover = 0; flyer = false;

          // ======== LIGHT ========
          } else if (P === 'squab') chick('#e8e2ea', '#ffffff', '#c8a0a8');
          else if (P === 'dove' || P === 'sundove') { // a white dove; then a dove crowned with the sun, rays spread behind it like a halo
            const big = P === 'sundove', white = '#fbfaf6', k = big ? 1.2 : 1;
            legsB(0.18, 0.08, '#e88a8a', 0.025); egg(0.5, 0, 0.22 * k, 0.24 * k, 0.32 * k, white, '#f2eee6', [0.85, 1]);
            H(0.74, 0.22); ball(0, 0.8, 0.26, 0.14 * k, white, { n: 3 }); look(0.075, 0.84, 0.36, 0.035); beak('cone', 0.79, 0.38, 0.025, 0.07, '#c8a0a8');
            if (big) { ring(0, 0.96, 0.08, 0.36, 0.36, 0.03, '#ffd25a', { emis: true }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone([Math.cos(a) * 0.36, 0.96 + Math.sin(a) * 0.36, 0.08], [Math.cos(a), Math.sin(a), 0], i % 2 ? 0.14 : 0.24, 0.04, i % 2 ? ac : '#ffd25a', { emis: true }); } } bone = 0;
            if (big) display2(0.2 * k, 0.62, 0.04, 0.9, { c: white, n: 10, tip: '#ffd25a', up: 0.35 }); else wings2(0.2 * k, 0.6, 0.04, 0.8, { c: white, n: 8 });
            fanTail([0, 0.44, -0.3], big ? 9 : 5, big ? 0.5 : 0.3, big ? 1.4 : 0.6, white, { edge: big ? '#ffd25a' : null });
          } else if (P === 'goldchick') chick('#f2d27a', '#ffe8a0', orange);
          else if (P === 'pheasant') { // a golden pheasant: a cape of gold and orange bars, a scarlet body and a tail as long as a spear
            const gold = '#f2c23a', red = hexMix('#d8302a', bd, 0.2);
            legsB(0.24, 0.08, '#c8a060', 0.03); egg(0.54, 0, 0.2, 0.22, 0.34, red, red);
            for (let i = 0; i < 4; i++) ring(0, 0.72 - i * 0.03, 0.18 - i * 0.07, 0.15 - i * 0.01, 0.12, 0.025, i % 2 ? '#e8803a' : '#20242e');
            H(0.78, 0.26); ball(0, 0.84, 0.3, 0.11, gold, { n: 3 }); for (let i = 0; i < 5; i++) cone([0, 0.92, 0.28 - i * 0.04], [0, 0.3, -1], 0.24, 0.035, gold); look(0.065, 0.86, 0.38, 0.03, { col: '#ffe08a' }); beak('cone', 0.82, 0.4, 0.025, 0.06, '#c8a060'); bone = 0;
            wings2(0.18, 0.62, 0.04, 0.6, { c: hexMix('#2a6ab8', bd, 0.3), n: 6 });
            B(6, 'tail', [0, 0.5, -0.32]); for (let i = 0; i < 3; i++) tube([[0, 0.5, -0.32], [(i - 1) * 0.04, 0.42, -0.9], [(i - 1) * 0.06, 0.3, -1.5]], [0.04, 0.03, 0.01], i === 1 ? '#c8a060' : '#8a6a42', { cap0: 'none', cap1: 'round' }); bone = 0; hover = 0;
          } else if (P === 'ibis') { // a sacred ibis: white body, black head bare as a mask, a long curved beak, a sun disc floating above
            const white = '#fbfaf6', black = '#20242e';
            legsB(0.56, 0.08, black, 0.025, { toe: 0.16 }); egg(0.78, 0, 0.22, 0.24, 0.36, white, white);
            tube([[0, 0.9, 0.26], [0, 1.1, 0.3], [0, 1.26, 0.3]], [0.06, 0.05, 0.05], black, { cap0: 'none', cap1: 'round' });
            H(1.26, 0.3); ball(0, 1.3, 0.32, 0.09, black, { n: 3 }); look(0.055, 1.33, 0.38, 0.025); curl([0, 1.28, 0.38], [0, 0.0, 1], 0.42, 0.03, black, [0, -0.8, 0]);
            ring(0, 1.62, 0.3, 0.12, 0.12, 0.02, '#ffd25a', { emis: true }); blob(-0.1, 1.52, 0.28, 0.1, 1.72, 0.32, 1, '#ffd25a', { emis: true }); bone = 0;
            wings2(0.2, 0.86, 0.04, 0.9, { c: white, n: 8, f: white, f2: black }); fanTail([0, 0.72, -0.36], 5, 0.3, 0.5, black, { up: -0.3 }); hover = 0;
          }
          // ---- the spice: what makes each bird a Kin and not just a bird. Element anatomy grown into each design. ----
          { const onH = (fn) => { bone = 1; fn(); bone = 0; }, onT = (fn) => { if (bones[6]) { bone = 6; fn(); bone = 0; } else fn(); };
            const lava = '#ffa23a', hot = '#ffd25a', obs = '#1e1a1c', cyan = '#7ae0ff', foam = '#eaf8ff', ice = '#bfe8ff', bolt = '#ffe45a', shade = '#9a6aff', sun = '#ffd25a', leaf = '#5fae4a', pet = '#f4a3d2';
            const fl = (b, d, h, r, c1, c2) => { for (let i = 0; i < 3; i++) cone(b, [d[0] + (i - 1) * 0.35, d[1], d[2] + (i - 1) * 0.1], h * (i === 1 ? 1 : 0.7), r, i === 1 ? c1 : c2, { emis: true }); };
            const streak = (pts, r, c) => tube(pts, pts.map(() => r), c, { emis: true, cap0: 'round', cap1: 'round' });
            const tufts = (x, y, z, len, c, emis) => { for (const sd of [-1, 1]) curl([sd * x, y, z], [sd * 0.5, 1, -0.6], len, 0.03, c, [sd * 0.3, -0.4, -0.5], { emis: !!emis }); };
            switch (P) {
              // FLAME
              case 'emberchick': for (const sd of [-1, 1]) onH(() => ball(sd * 0.15, 0.7, 0.2, 0.035, hot, { emis: true, n: 1 })); onT(() => fl([0, 0.38, -0.4], [0, 0.5, -1], 0.14, 0.035, hot, lava)); break;
              case 'flamekestrel': onH(() => fl([0, 1.04, 0.22], [0, 0.7, -1], 0.26, 0.04, hot, lava)); for (const sd of [-1, 1]) streak([[sd * 0.2, 0.72, 0.16], [sd * 0.22, 0.6, -0.04], [sd * 0.2, 0.54, -0.24]], 0.02, lava); onT(() => { for (let i = 0; i < 3; i++) cone([(i - 1) * 0.1, 0.6, -0.72], [(i - 1) * 0.3, 0.2, -1], 0.2, 0.04, hot, { emis: true }); }); break;
              case 'phoenix': onH(() => { for (let i = 0; i < 3; i++) { const p2 = [(i - 1) * 0.16, 1.4 + (i === 1) * 0.12, -0.2]; tube([[0, 1.1, 0.22], [(i - 1) * 0.08, 1.3, 0.04], p2], [0.02, 0.015, 0.01], lava, { emis: true, cap0: 'none', cap1: 'none' }); ball(p2[0], p2[1], p2[2], 0.05, hot, { emis: true, n: 2 }); } }); ball(0, 0.56, 0.2, 0.16, hot, { emis: true, n: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.1; ball(Math.cos(a) * 0.5, 0.6 + (i % 3) * 0.3, Math.sin(a) * 0.4 - 0.2, 0.03, hot, { emis: true, n: 1 }); } break;
              case 'emberrobin': ball(0, 0.5, 0.2, 0.08, hot, { emis: true, n: 2 }); onH(() => { ball(0.02, 0.98, 0.08, 0.06, '#8a8488', { n: 2 }); ball(-0.03, 1.06, 0.04, 0.045, '#9a9498', { n: 2 }); }); break;
              case 'firerobin': for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; cone([Math.sin(a) * 0.12, 0.5 + Math.cos(a) * 0.08, 0.3], [Math.sin(a), Math.cos(a) * 0.6, 0.6], 0.16, 0.04, i % 2 ? lava : hot, { emis: true }); } onT(() => fl([0, 0.6, -0.5], [0, 0.8, -0.8], 0.22, 0.04, hot, lava)); break;
              case 'magmavulture': // obsidian armour with lava in the joins, a bone mask, magma dripping off the hooked beak, smoke rising from the shoulders
                for (const pth of [[[-0.28, 0.9, 0.14], [-0.2, 0.74, 0.3], [-0.26, 0.56, 0.24]], [[0.26, 0.92, 0.1], [0.3, 0.72, 0.0], [0.24, 0.54, -0.2]], [[0.0, 0.48, 0.28], [0.08, 0.62, 0.32], [0.0, 0.78, 0.3]], [[-0.1, 1.02, -0.2], [0.06, 0.96, -0.36]]]) streak(pth, 0.025, lava);
                for (let i = 0; i < 6; i++) { const z = 0.1 - i * 0.12; cone([0, 1.04 - i * 0.03, z], [0, 1, -0.4], 0.24 - i * 0.02, 0.06, obs); }
                for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { ball(sd * 0.3, 1.08 + i * 0.16, -0.06 - i * 0.04, 0.08 - i * 0.015, '#5a5458', { n: 2 }); }
                onH(() => { blob(-0.1, 1.2, 0.36, 0.1, 1.36, 0.47, 0.8, '#efe6d6'); for (const sd of [-1, 1]) { blob(sd * 0.045 - 0.03, 1.27, 0.44, sd * 0.045 + 0.03, 1.32, 0.48, 0.6, obs, { n: 1 }); ball(sd * 0.045, 1.295, 0.48, 0.016, hot, { emis: true, n: 1 }); curl([sd * 0.07, 1.34, 0.36], [sd * 0.4, 1, -0.6], 0.24, 0.035, '#efe6d6', [0, -0.3, -0.5]); } tube([[0, 1.14, 0.58], [0, 1.04, 0.6], [0, 0.98, 0.58]], [0.02, 0.015, 0.006], lava, { emis: true, cap0: 'round', cap1: 'round' }); ball(0, 0.96, 0.58, 0.022, hot, { emis: true, n: 1 }); });
                for (const sd of [-1, 1]) { bone = sd < 0 ? 7 : 8; if (bones[bone]) { for (let i = 0; i < 4; i++) blob(sd * 0.3 - 0.06, 0.94 - i * 0.06, -0.06 - i * 0.14, sd * 0.3 + 0.06, 1.0 - i * 0.06, 0.04 - i * 0.14, 0.4, obs, { n: 1 }); } bone = 0; }
                break;
              // TIDE
              case 'gullchick': onH(() => { for (let i = 0; i < 3; i++) ball((i - 1) * 0.06, 0.98 + (i === 1) * 0.04, 0.02, 0.05, foam, { n: 2 }); }); onT(() => plate([[0, 0.36, -0.3], [0, 0.5, -0.5], [0, 0.26, -0.5]], 0.02, cyan)); break;
              case 'seagull': case 'albatross': { const big = P === 'albatross'; onH(() => { plate([[0, 0.96, 0.36], [0, 1.14 + 0.08 * big, 0.2], [0, 1.08, 0.08], [0, 0.94, 0.24]], 0.02, cyan, { edge: foam }); for (const sd of [-1, 1]) streak([[sd * 0.1, 0.86, 0.46], [sd * 0.13, 0.84, 0.34]], 0.012, cyan); });
                for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) plate([[sd * 0.2, 0.52 + i * 0.08, 0.1 - i * 0.12], [sd * 0.24, 0.58 + i * 0.08, -0.06 - i * 0.12], [sd * 0.22, 0.5 + i * 0.08, -0.08 - i * 0.12]], 0.015, cyan);
                onT(() => { for (const sd of [-1, 1]) plate([[0, 0.56, -0.5], [sd * 0.22, 0.66, -0.78], [sd * 0.06, 0.56, -0.68]], 0.02, cyan, { edge: foam }); });
                if (big) { ball(0, 0.5, 0.24, 0.1, cyan, { emis: true, n: 2 }); hring(0, 0.5, 0.24, 0.14, 0.012, foam, { emis: true }); for (let i = 0; i < 5; i++) { const a = i * 1.3; ball(Math.cos(a) * 0.4, 0.3 + (i % 2) * 0.2, Math.sin(a) * 0.3, 0.035, foam, { emis: true, n: 1 }); } } break; }
              case 'puffin': onH(() => { for (const sd of [-1, 1]) curl([sd * 0.16, 1.06, 0.0], [sd * 0.6, 0.3, -1], 0.34, 0.035, '#f2c23a', [sd * 0.2, -0.6, 0]); }); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; plate([[0, 0.34, 0.27], [Math.sin(a) * 0.17, 0.34 + Math.cos(a) * 0.24, 0.24], [Math.sin(a + 0.2) * 0.17, 0.34 + Math.cos(a + 0.2) * 0.24, 0.24]], 0.02, i % 2 ? '#f4d8c0' : '#e8b89a'); } ball(0, 0.36, 0.3, 0.05, '#f4f8ff', { emis: true, n: 2 }); break;
              case 'heron': onH(() => { for (let i = 0; i < 3; i++) tube([[0, 1.7, 0.3], [0, 1.82 + i * 0.04, 0.14 - i * 0.04], [0, 1.76 + i * 0.06, -0.06 - i * 0.06]], [0.015, 0.012, 0.006], cyan, { cap0: 'none', cap1: 'round' }); cone([0, 1.63, 0.76], [0, -0.08, 1], 0.08, 0.02, cyan, { emis: true }); });
                plate([[0, 1.36, 0.18], [0, 1.5, 0.08], [0, 1.24, 0.12]], 0.015, cyan); for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) hring(sd * 0.08, 0.03, 0.06, 0.12 + i * 0.08, 0.01, foam); break;
              // BLOOM
              case 'peachick': onT(() => { for (let i = 0; i < 3; i++) plate([[0, 0.38, -0.3], [(i - 1) * 0.16, 0.5, -0.5], [(i - 1) * 0.08, 0.42, -0.44]], 0.02, leaf); }); break;
              case 'cygnet': onH(() => { plate([[0, 0.98, 0.06], [-0.14, 1.04, -0.02], [0, 1.08, -0.1], [0.14, 1.04, -0.02]], 0.02, leaf); ball(0, 1.02, 0.0, 0.035, pet, { n: 1 }); }); break;
              case 'lotusswan': for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.4; plate([[0, 0.72, 0.36], [Math.sin(a) * 0.2, 0.66, 0.36 + Math.cos(a) * 0.12], [Math.sin(a + 0.3) * 0.16, 0.6, 0.34 + Math.cos(a + 0.3) * 0.1]], 0.015, leaf); } for (let i = 0; i < 6; i++) { const a = i * 1.1; ball(Math.cos(a) * 0.26, 1.0 + (i % 3) * 0.12, Math.sin(a) * 0.2 - 0.06, 0.022, '#ffe08a', { emis: true, n: 1 }); } break;
              case 'hummingbird': onT(() => { for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.4; plate([[0, 0.44, -0.24], [Math.sin(a) * 0.22, 0.46, -0.24 - Math.cos(a) * 0.3], [Math.sin(a + 0.25) * 0.14, 0.44, -0.24 - Math.cos(a + 0.25) * 0.2]], 0.015, i % 2 ? pet : '#f4c8e0'); } }); onH(() => { for (let i = 0; i < 3; i++) plate([[0, 0.8, 0.18], [(i - 1) * 0.08, 0.94, 0.08], [(i - 1) * 0.03, 0.86, 0.12]], 0.012, pet); }); break;
              // STONE
              case 'emuchick': onH(() => { for (let i = 0; i < 3; i++) blob((i - 1) * 0.07 - 0.04, 0.94, 0.0, (i - 1) * 0.07 + 0.04, 1.0 + (i === 1) * 0.04, 0.08, 0.4, '#9a948a', { n: 1 }); }); break;
              case 'rockemu': case 'terrorbird': { const big = P === 'terrorbird', hip = big ? 0.66 : 0.62; for (let i = 0; i < 4; i++) blob(-0.2 + (i % 2) * 0.04, hip + 0.52 + (i % 2) * 0.02, 0.14 - i * 0.18, 0.2 - (i % 2) * 0.04, hip + 0.64 + (i % 2) * 0.02, 0.28 - i * 0.18, 0.4, '#8a847a', { n: 2 });
                for (let i = 0; i < 3; i++) cone([(i - 1) * 0.14, hip + 0.6, -0.1 - i * 0.12], [(i - 1) * 0.3, 1, -0.3], 0.26, 0.06, glw, { emis: true, segs: 4 });
                onH(() => { if (big) { for (let i = 0; i < 3; i++) cone([0, hip + 1.06, 0.6 - i * 0.1], [0, 1, -0.4], 0.16, 0.04, glw, { emis: true, segs: 4 }); blob(-0.13, hip + 0.86, 0.6, 0.13, hip + 0.9, 0.9, 0.5, '#8a847a', { n: 1 }); } else cone([0, hip + 1.12, 0.42], [0, 1, -0.3], 0.14, 0.035, glw, { emis: true, segs: 4 }); }); break; }
              case 'hornbill': onH(() => { for (let i = 0; i < 3; i++) cone([0, 1.12, 0.48 + i * 0.1], [0, 1, 0.2], 0.12, 0.035, glw, { emis: true, segs: 4 }); }); for (const sd of [-1, 1]) blob(sd * 0.22 - 0.06, 0.66, 0.0, sd * 0.22 + 0.06, 0.82, 0.24, 0.4, '#8a847a', { n: 1 }); break;
              case 'shoebill': onH(() => { for (const pth of [[[-0.15, 1.3, 0.3], [-0.15, 1.24, 0.46]], [[0.15, 1.3, 0.3], [0.15, 1.24, 0.46]]]) streak(pth, 0.012, glw); }); for (let i = 0; i < 4; i++) ball((i % 2 ? 0.1 : -0.12), 1.24 + i * 0.03, -0.1 - i * 0.04, 0.06, '#5f8a3a', { n: 2 }); for (const sd of [-1, 1]) { bone = sd < 0 ? 7 : 8; if (bones[bone]) streak([[sd * 0.26, 1.1, -0.04], [sd * 0.28, 1.02, -0.2], [sd * 0.27, 0.96, -0.12]], 0.012, glw); bone = 0; } break;
              // GALE
              case 'eaglet': onH(() => { curl([0, 0.96, 0.04], [0, 1, -0.4], 0.2, 0.03, cyan, [0.6, -0.4, -0.4]); }); break;
              case 'hawk': case 'stormeagle': onH(() => { for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.5; curl([Math.sin(a) * 0.06, 1.12, 0.22], [Math.sin(a), 1, -0.8], 0.26, 0.03, P === 'stormeagle' ? '#ffffff' : cyan, [Math.sin(a) * 0.5, -0.5, -0.4]); } });
                for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) curl([sd * 0.24, 0.66 + i * 0.1, -0.1], [sd * 0.3, 0.1, -1], 0.4, 0.015, foam, [sd * 0.4, 0.3, 0]);
                if (P === 'stormeagle') for (let i = 0; i < 3; i++) streak([[0.06 * (i - 1), 0.5, 0.34], [0.1 * (i - 1), 0.42, 0.42], [0.06 * (i - 1), 0.34, 0.4]], 0.015, bolt); break;
              case 'swallow': onT(() => { for (const sd of [-1, 1]) tube([[sd * 0.2, 0.36, -0.84], [sd * 0.26, 0.38, -1.06], [sd * 0.2, 0.42, -1.2]], [0.012, 0.01, 0.004], cyan, { cap0: 'none', cap1: 'none' }); }); onH(() => curl([0, 0.62, 0.22], [0, 0.6, -1], 0.16, 0.025, cyan, [0, 0.5, 0])); break;
              case 'swift': for (const sd of [-1, 1]) { bone = sd < 0 ? 7 : 8; if (bones[bone]) { const pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([sd * (0.18 + Math.sin(u * 2.4) * 0.14), 0.52 + u * 0.06, 0.0 - u * 0.7]); } tube(pts, pts.map((_, i) => 0.03 * (1 - i / 7)), cyan, { emis: true, cap0: 'round', cap1: 'none' }); } bone = 0; } onH(() => { for (const sd of [-1, 1]) streak([[sd * 0.06, 0.58, 0.34], [sd * 0.14, 0.6, 0.22]], 0.01, cyan); }); break;
              case 'frigatebird': for (let i = 0; i < 3; i++) hring(0, 0.3 + i * 0.1, 0.24, 0.12 - Math.abs(i - 1) * 0.03, 0.012, '#ffd0d0', { emis: true }); for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) curl([sd * 0.16, 0.6, -0.1 - i * 0.1], [sd * 0.3, 0.1, -1], 0.5, 0.012, foam, [sd * 0.4, 0.4, 0]); break;
              // FROST
              case 'snowowlet': onH(() => { for (let i = 0; i < 3; i++) cone([(i - 1) * 0.08, 1.0, 0.0], [(i - 1) * 0.3, 1, -0.1], 0.14, 0.03, ice, { emis: true, segs: 4 }); }); break;
              case 'snowyowl': case 'auroraowl': { const big = P === 'auroraowl', top = big ? 1.36 : 1.1; onH(() => { tufts(0.2, top + 0.18, 0.02, big ? 0.36 : 0.26, ice, true); for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) cone([sd * (0.08 + i * 0.05), top - 0.14, 0.26 - i * 0.02], [0, -1, 0.1], 0.08 + i * 0.02, 0.018, ice, { emis: true, segs: 4 }); if (big) for (let i = 0; i < 5; i++) cone([(i - 2) * 0.08, top + 0.24, 0.0], [(i - 2) * 0.3, 1, -0.1], 0.2 + (i === 2) * 0.1, 0.035, ice, { emis: true, segs: 4 }); }); break; }
              case 'cranechick': onH(() => cone([0, 1.0, 0.04], [0, 1, -0.2], 0.12, 0.03, ice, { emis: true, segs: 4 })); break;
              case 'crane': onH(() => { for (let i = 0; i < 5; i++) cone([(i - 2) * 0.025, 1.96, 0.3 - Math.abs(i - 2) * 0.02], [(i - 2) * 0.4, 1, -0.3], 0.12 + (i === 2) * 0.06, 0.02, ice, { emis: true, segs: 4 }); for (let i = 0; i < 3; i++) cone([(i - 1) * 0.03, 1.82, 0.36], [0, -1, 0.2], 0.12, 0.012, ice, { emis: true }); }); onT(() => { for (let i = 0; i < 3; i++) cone([(i - 1) * 0.08, 0.8, -0.56], [0, -1, -0.2], 0.16, 0.025, ice, { emis: true, segs: 4 }); }); break;
              case 'snowgoose': onH(() => { blob(-0.09, 1.02, 0.42, 0.09, 1.06, 0.5, 0.5, ice, { n: 1 }); for (let i = 0; i < 3; i++) cone([0, 1.08, 0.4 - i * 0.05], [0, 1, -0.6], 0.14 - i * 0.02, 0.025, ice, { emis: true, segs: 4 }); }); break;
              // SPARK
              case 'cockatoo': onH(() => { for (const sd of [-1, 1]) streak([[sd * 0.15, 0.96, 0.14], [sd * 0.17, 0.9, 0.12], [sd * 0.15, 0.86, 0.14]], 0.012, bolt); }); for (let i = 0; i < 2; i++) streak([[0.04, 0.52 + i * 0.14, 0.26], [-0.03, 0.48 + i * 0.14, 0.27], [0.04, 0.42 + i * 0.14, 0.26]], 0.014, bolt); break;
              case 'thundercockatoo': for (let i = 0; i < 3; i++) streak([[0.05, 0.5 + i * 0.12, 0.32], [-0.04, 0.46 + i * 0.12, 0.33], [0.05, 0.4 + i * 0.12, 0.32]], 0.016, bolt); for (let i = 0; i < 5; i++) { const a = i * 1.26; ball(Math.cos(a) * 0.5, 0.5 + (i % 2) * 0.4, Math.sin(a) * 0.3, 0.025, bolt, { emis: true, n: 1 }); } break;
              case 'kingfisher': onH(() => cone([0, 0.72, 0.64], [0, -0.1, 1], 0.06, 0.012, bolt, { emis: true })); onT(() => plate([[0, 0.44, -0.4], [0.02, 0.56, -0.48], [0, 0.52, -0.5], [0.02, 0.66, -0.6]], 0.02, bolt, { emis: true })); break;
              case 'lyrebird': onH(() => { for (let i = 0; i < 3; i++) streak([[0, 0.96, 0.22 - i * 0.03], [(i - 1) * 0.05, 1.08, 0.16 - i * 0.03], [(i - 1) * 0.08, 1.14, 0.1 - i * 0.03]], 0.008, bolt); }); break;
              // VOID
              case 'ravenlet': onH(() => { for (let i = 0; i < 3; i++) cone([(i - 1) * 0.05, 0.98, 0.02], [(i - 1) * 0.3, 1, -0.4], 0.12, 0.025, shade); }); break;
              case 'raven': onH(() => { blob(-0.11, 0.94, 0.38, 0.11, 1.0, 0.45, 0.6, '#2a2430', { n: 1 }); }); onT(() => { for (let i = 0; i < 3; i++) tube([[(i - 1) * 0.08, 0.5, -0.66], [(i - 1) * 0.14, 0.44, -0.86], [(i - 1) * 0.1, 0.5, -1.0]], [0.04, 0.025, 0.004], shade, { emis: true, cap0: 'none', cap1: 'none' }); }); break;
              case 'nightjar': case 'potoo': for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1; ball(sd * 0.2, (P === 'potoo' ? 0.5 : 0.34) + Math.floor(i / 2) * 0.14, 0.06, 0.03, shade, { emis: true, n: 1 }); } onH(() => { for (const sd of [-1, 1]) curl([sd * 0.12, P === 'potoo' ? 1.24 : 0.66, 0.0], [sd * 0.5, 1, -0.5], 0.2, 0.025, shade, [0, -0.2, -0.4]); }); break;
              case 'cassowary': onH(() => { for (let i = 0; i < 3; i++) cone([0, 1.9 + i * 0.03, 0.44 - i * 0.06], [0, 1, -0.3], 0.16, 0.03, shade, { emis: true }); }); for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2; tube([[Math.sin(a) * 0.3, 1.12, -0.36], [Math.sin(a) * 0.4, 1.04, -0.6], [Math.sin(a) * 0.36, 1.14, -0.78]], [0.04, 0.025, 0.004], shade, { emis: true, cap0: 'none', cap1: 'none' }); } break;
              // LIGHT
              case 'squab': onH(() => ring(0, 1.02, 0.06, 0.1, 0.1, 0.012, sun, { emis: true })); break;
              case 'dove': onH(() => ring(0, 1.0, 0.24, 0.12, 0.12, 0.015, sun, { emis: true })); onT(() => { for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 0.6; ball(Math.sin(a) * 0.3, 0.48, -0.3 - Math.cos(a) * 0.3, 0.025, sun, { emis: true, n: 1 }); } }); break;
              case 'goldchick': onH(() => { for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.6; cone([Math.sin(a) * 0.1, 0.96, 0.04], [Math.sin(a), 1, -0.2], 0.08, 0.02, sun, { emis: true }); } }); break;
              case 'pheasant': onH(() => { ring(0, 1.04, 0.24, 0.1, 0.1, 0.012, sun, { emis: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone([Math.cos(a) * 0.1, 1.04 + Math.sin(a) * 0.1, 0.24], [Math.cos(a), Math.sin(a), 0], 0.06, 0.015, sun, { emis: true }); } }); onT(() => { for (let i = 0; i < 3; i++) ball((i - 1) * 0.06, 0.3, -1.5, 0.03, sun, { emis: true, n: 1 }); }); break;
            } }
          break;
        }
        flyer = true; hover = 0.1;
        blob(-0.24, 0.5, -0.45, 0.24, 1.0, 0.34, 1, C.body, { under: C.belly, tap: [0.9, 0.95], split: -0.1 });
        markings(-0.24, 0.5, -0.45, 0.24, 1.0, 0.34);
        B(1, 'head', [0, 0.95, 0.25]);
        ball(0, 1.12, 0.36, 0.22, C.body); eyes(0.14, 1.18, 0.5, f.bigEyes ? 0.08 : 0.06);
        cone([0, 1.08, 0.52], [0, -0.15, 1], 0.28, 0.07, C.accent); // beak
        if (f.crest) plate([[0, 1.3, 0.3], [0, 1.58, 0.2], [0, 1.52, 0.4], [0, 1.34, 0.45]], 0.035, C.accent);
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.12, 1.3, 0.3], [sd * 0.2, 1, -0.3], 0.26, 0.045, C.accent, [sd * 0.2, 0, -0.4]);
        bone = 0;
        wings(0.22, 0.88, -0.05, 1.0, { col: C.accent });
        B(6, 'tail', [0, 0.75, -0.42]); plate([[-0.06, 0.78, -0.42], [0.06, 0.78, -0.42], [0.22, 0.72, -0.9], [0.08, 0.7, -0.98], [-0.08, 0.7, -0.98], [-0.22, 0.72, -0.9]], 0.03, C.accent, { edge: C.dark }); bone = 0;
        legLen = 0.3;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.09, 0.55, -0.05], { phase: sd < 0 ? 0 : Math.PI, len: 0.3, amp: 0.35 }); tube([[sd * 0.09, 0.56, -0.05], [sd * 0.1, 0.28, -0.03], [sd * 0.1, 0.06, 0]], [0.04, 0.035, 0.03], C.dark, { cap0: 'none', cap1: 'none', segs: 5 }); for (const tz of [-0.6, 0, 0.6]) tube([[sd * 0.1, 0.05, 0], [sd * 0.1 + tz * 0.08, 0.02, 0.14 - Math.abs(tz) * 0.06]], [0.025, 0.012], C.dark, { segs: 4, cap0: 'none', cap1: 'none' }); }
        bone = 0; break;
      }
      case 'fish': {
        if (form.plan && FSH.has(form.plan)) {
          // Fish with bodies of their own, each a real fish (or the legend it grows into). The tail fin is bone 6 and the body sways.
          const P = form.plan, dk = C.dark, bl = C.belly, bd = C.body, ac = C.accent, glw = hexMix(C.accent, '#ffffff', 0.3);
          hover = 0.15; legLen = 0.5; sway = { amp: 0.05 * s, freq: 4 / s, speed: 7, from: 0.35 * s };
          const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, o, true); const lookOld = (ex, ey, ez, er, o = {}) => { for (const sd of [-1, 1]) { ball(sd * ex, ey, ez, er, '#16121e', { n: 3 }); ball(sd * (ex + er * 0.5), ey - er * 0.08, ez + er * 0.2, er * 0.62, o.col || C.eye, { emis: !!o.glow, n: 3 });
            ball(sd * (ex + er * 0.78), ey - er * 0.06, ez + er * 0.25, er * 0.3, '#0a0810', { n: 2 }); ball(sd * (ex + er * 0.82), ey + er * 0.3, ez + er * 0.45, er * 0.28, '#ffffff', { emis: true, n: 2 });
            if (o.brow) blob(sd * ex - er * 0.6, ey + er * 0.8, ez - er * 1.1, sd * ex + er * 1.0, ey + er * 1.2, ez + er * 1.1, 0.5, o.brow, { n: 2 }); } };
          const rgb = (h) => U.hexToRgb(h); let lastFish = null;
          // the body: a tube from snout to tail with a fish's profile; w the half-width, h the half-height
          const fish = (o) => { const n = 12, L = o.L || 1.0, cy = o.cy || 0.5, pts = [], rr = []; const z0 = o.z0 == null ? L * 0.5 : o.z0;
            for (let i = 0; i <= n; i++) { const t = i / n, prof = o.prof ? o.prof(t) : Math.pow(Math.sin(Math.min(1, 0.12 + t * 0.95) * Math.PI), 0.7) * (1 - t * 0.55); pts.push([0, cy + (o.dip ? o.dip(t) : 0), z0 - t * L]); rr.push(i === 0 ? [0.0005, 0.0005] : [Math.max(0.01, (o.w || 0.16) * prof), Math.max(0.01, (o.h || 0.26) * prof)]); }
            const top = rgb(o.c || bd), bel = rgb(o.belly || bl);
            tube(pts, rr, o.c || bd, { cap0: 'none', cap1: 'round', segs: 10, emis: !!o.emis, shade: (p, nx, ny, nz, t) => { if (o.shade) { const c = o.shade(p, nx, ny, nz, t); if (c) return rgb(c); } return ny < -0.3 ? bel : top; } });
            return (lastFish = { pts, rr, cy, L, z0, tail: pts[n], snout: pts[0], at: (t) => { const i = Math.round(t * n); return { p: pts[i], w: rr[i][0], h: rr[i][1] }; } }); };
          const tailFin = (f, type, size, c, o = {}) => { const [x, y, z] = f.tail, S = size || 0.4; B(6, 'tailfin', [x, y, z + 0.04]);
            const pl = (pts) => plate(pts, 0.025, c || ac, { edge: o.edge, emis: !!o.emis });
            if (type === 'fork') pl([[0, y + 0.04, z + 0.06], [0, y + S * 0.9, z - S * 0.7], [0, y + S * 0.3, z - S * 0.45], [0, y, z - S * 0.3], [0, y - S * 0.3, z - S * 0.45], [0, y - S * 0.9, z - S * 0.7], [0, y - 0.04, z + 0.06]]);
            else if (type === 'lunate') pl([[0, y + 0.04, z + 0.06], [0, y + S * 1.1, z - S * 0.5], [0, y + S * 0.5, z - S * 0.32], [0, y, z - S * 0.26], [0, y - S * 0.5, z - S * 0.32], [0, y - S * 1.1, z - S * 0.5], [0, y - 0.04, z + 0.06]]);
            else if (type === 'flow') { for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.6; pl([[0, y, z + 0.04], [0, y + Math.sin(a) * S * 1.2 + 0.08, z - S * 0.8 - Math.cos(a) * S * 0.6], [0, y + Math.sin(a) * S * 1.2 - 0.08, z - S * 0.9 - Math.cos(a) * S * 0.6]]); } }
            else if (type === 'shark') pl([[0, y + 0.04, z + 0.08], [0, y + S * 1.2, z - S * 0.5], [0, y + S * 0.3, z - S * 0.2], [0, y - S * 0.6, z - S * 0.4], [0, y - 0.06, z + 0.06]]);
            else pl([[0, y + 0.06, z + 0.06], [0, y + S * 0.6, z - S * 0.5], [0, y + S * 0.2, z - S * 0.8], [0, y - S * 0.2, z - S * 0.8], [0, y - S * 0.6, z - S * 0.5], [0, y - 0.06, z + 0.06]]); // round
            if (o.extra) o.extra(x, y, z, S); bone = 0; };
          const dorsal = (f, t0, t1, ht, c, o = {}) => { const n = 6, pts = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, a = f.at(t); pts.push([0, a.p[1] + a.h * 0.85, a.p[2]]); } for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, sh = (u) => ht * (o.shape ? o.shape(u) : Math.sin(Math.min(1, u * 1.3 + 0.05) * Math.PI)); plate([pts[i], [0, pts[i][1] + sh(u0), pts[i][2] - ht * 0.2 * u0], [0, pts[i + 1][1] + sh(u1), pts[i + 1][2] - ht * 0.2 * u1], pts[i + 1]], 0.02, c || ac, { edge: o.edge, emis: !!o.emis }); if (o.spines) cone(pts[i], [0, 1, -0.2], sh(u0) * 1.15, 0.015, o.spines, { emis: !!o.spEmis }); } };
          const belowFin = (f, t0, t1, ht, c, o = {}) => { const a0 = f.at(t0), a1 = f.at(t1); plate([[0, a0.p[1] - a0.h * 0.85, a0.p[2]], [0, a0.p[1] - a0.h - ht * 0.6, a0.p[2] - ht * 0.4], [0, a1.p[1] - a1.h - ht, a1.p[2] - ht * 0.4], [0, a1.p[1] - a1.h * 0.85, a1.p[2]]], 0.02, c || ac, { edge: o.edge, emis: !!o.emis }); };
          const pects = (f, t, len, c, o = {}) => { const a = f.at(t); for (const sd of [-1, 1]) { const b0 = [sd * a.w * 0.9, a.p[1] - a.h * (o.low || 0.3), a.p[2]]; plate([b0, [sd * (a.w + len * (o.out || 0.7)), b0[1] - len * (o.down || 0.2), b0[2] - len * 0.6], [sd * (a.w + len * (o.out || 0.7) * 0.6), b0[1] - len * (o.down || 0.2) - 0.04, b0[2] - len * 0.9], [sd * a.w * 0.9, b0[1] - 0.04, b0[2] - 0.08]], 0.02, c || ac, { edge: o.edge, emis: !!o.emis }); } };
          const eyesAt = (f, t, r, o) => { const a = f.at(t); look(a.w * 0.8, a.p[1] + a.h * 0.25, a.p[2], r, o || {}); };
          const mouthAt = (f, t, o = {}) => { const a = f.at(t); H(); const y = a.p[1] - a.h * (o.low || 0.3), z = a.p[2] + 0.02; tube([[-a.w * 0.75, y + 0.01, z - 0.05], [0, y - (o.frown ? 0.02 : -0.01), z - 0.005], [a.w * 0.75, y + 0.01, z - 0.05]], [0.012, 0.012, 0.012], o.c || '#2a1a20', { cap0: 'round', cap1: 'round' }); if (o.teeth) for (let i = 0; i < o.teeth; i++) { const u = i / (o.teeth - 1) - 0.5; cone([u * a.w * 1.6, y + 0.02, z + 0.01 - Math.abs(u) * 0.06], [0, -1, 0.3], o.toothL || 0.06, 0.015, '#f4f0e6'); } bone = 0; };
          const H = () => { if (!bones[1]) B(1, 'head', [0, 0.5, 0.3]); bone = 1; };
          const fry = (c, o = {}) => { const f = fish({ L: o.L || 0.62, cy: o.cy || 0.42, w: o.w || 0.14, h: o.h || 0.2, c, belly: o.belly || hexMix(c, '#ffffff', 0.5), shade: o.shade, prof: o.prof || ((t) => Math.pow(Math.sin(Math.min(1, 0.18 + t * 0.9) * Math.PI), 0.6) * (1 - t * 0.5)) }); eyesAt(f, o.eyeT || 0.22, o.eyeR || 0.07, { col: o.eye, glow: o.glow }); tailFin(f, o.tail || 'round', o.tailS || 0.22, o.fin || ac); if (o.dorsal !== false) dorsal(f, 0.3, 0.6, o.dh || 0.1, o.fin || ac); pects(f, 0.35, o.pect || 0.12, o.fin || ac); mouthAt(f, 0.13, { frown: !!o.frown }); if (o.after) o.after(f); return f; };
          const stripes = (n, c, w) => (p, nx, ny, nz, t) => (Math.floor(t * n) % 2 === 1 && Math.abs(nx) > (w || 0.2)) ? c : null;

          // ======== FLAME ========
          if (P === 'emberfry') fry('#ff7a2a', { fin: '#ffd25a', h: 0.26, w: 0.18, L: 0.56, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.1 + t * 0.95) * Math.PI), 0.4) * (1 - t * 0.4), dorsal: false, after: (f) => { for (let i = 0; i < 3; i++) cone([0, 0.62, 0.04 - i * 0.08], [0, 1, -0.4], 0.14, 0.03, '#ffd25a', { emis: true }); } });
          else if (P === 'lionfish' || P === 'infernolion') { const big = P === 'infernolion', red = big ? '#d8302a' : hexMix('#c8503a', bd, 0.3), cream = '#f4e8d8', flame = '#ffa23a';
            const f = fish({ L: big ? 1.3 : 1.0, cy: 0.6, w: 0.16, h: 0.26, c: red, belly: cream, shade: stripes(14, cream, 0.3) });
            eyesAt(f, 0.2, 0.07, { brow: dk, col: big ? '#ffd25a' : null, glow: big }); mouthAt(f, 0.06, { frown: true });
            for (let i = 0; i < 13; i++) { const t = 0.18 + i * 0.04, a = f.at(t); const tip = [0, a.p[1] + a.h + (big ? 0.62 : 0.44) * (1 - Math.abs(i - 5) * 0.05), a.p[2] - 0.2]; tube([[0, a.p[1] + a.h * 0.8, a.p[2]], tip], [0.014, 0.006], i % 2 ? red : cream, { cap0: 'none', cap1: 'round', emis: big }); if (big) ball(tip[0], tip[1], tip[2], 0.03, flame, { emis: true, n: 1 }); plate([[0, a.p[1] + a.h * 0.8, a.p[2]], tip, [0, a.p[1] + a.h * 0.8, a.p[2] - 0.08]], 0.01, big ? hexMix(flame, red, 0.5) : hexMix(red, cream, 0.5), { emis: big }); }
            for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const a = (i / 8) * 1.6 - 0.2, b0 = [sd * 0.15, 0.54, 0.24]; const tip = [sd * (0.2 + Math.cos(a) * (big ? 0.8 : 0.56)), 0.54 - Math.sin(a) * 0.2 + 0.1, 0.2 - Math.sin(a) * (big ? 0.7 : 0.5)]; plate([b0, tip, [tip[0], tip[1] - 0.06, tip[2] + 0.06]], 0.012, i % 2 ? (big ? flame : red) : cream, { emis: big }); }
            tailFin(f, 'round', 0.3, red, { edge: cream }); }
          else if (P === 'betta' || P === 'firebetta') { const big = P === 'firebetta', c1 = big ? '#ff6a2a' : hexMix('#c83a5a', bd, 0.3), c2 = big ? '#ffd25a' : '#8a3ac8';
            const f = fish({ L: 0.8, cy: 0.62, w: 0.12, h: 0.18, c: c1, belly: hexMix(c1, '#ffffff', 0.2) }); eyesAt(f, 0.2, 0.065, { brow: big ? dk : null }); mouthAt(f, 0.06);
            const flow = (base, dir, len, n, spread) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * spread; const tip = [base[0] + dir[0] * len, base[1] + dir[1] * len + Math.sin(a) * len * 0.7, base[2] + dir[2] * len + Math.cos(a) * 0.1]; plate([base, tip, [tip[0], tip[1] - 0.12, tip[2] + 0.1]], 0.012, i % 2 ? c1 : c2, { emis: big }); } };
            dorsal(f, 0.35, 0.95, big ? 0.5 : 0.36, c2, { emis: big }); belowFin(f, 0.4, 0.95, big ? 0.6 : 0.42, c1, { emis: big });
            B(6, 'tailfin', [0, f.tail[1], f.tail[2] + 0.04]); flow([0, f.tail[1], f.tail[2] + 0.04], [0, 0, -1], big ? 0.9 : 0.6, 9, 2.4); bone = 0;
            if (big) { for (const sd of [-1, 1]) curl([sd * 0.06, f.cy + 0.14, 0.26], [sd * 0.4, 1, -0.6], 0.3, 0.03, '#ffd25a', [0, 0, -0.4], { emis: true }); for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.5; plate([[0, f.cy - 0.12, 0.24], [Math.sin(a) * 0.2, f.cy - 0.36, 0.3], [Math.sin(a) * 0.2 + 0.06, f.cy - 0.3, 0.32]], 0.012, '#ffd25a', { emis: true }); } } }
          else if (P === 'fireclown') { const orange = '#ff7a2a', white = '#fbfaf6'; const f = fish({ L: 0.9, cy: 0.55, w: 0.16, h: 0.26, c: orange, belly: orange, shade: (p, nx, ny, nz, t) => (Math.abs(t - 0.2) < 0.05 || Math.abs(t - 0.52) < 0.06 || Math.abs(t - 0.86) < 0.04) ? white : (Math.abs(t - 0.14) < 0.02 || Math.abs(t - 0.27) < 0.02 || Math.abs(t - 0.45) < 0.02 || Math.abs(t - 0.6) < 0.02) ? '#20242e' : null });
            eyesAt(f, 0.15, 0.07); mouthAt(f, 0.05); dorsal(f, 0.3, 0.8, 0.2, orange, { edge: '#20242e' }); pects(f, 0.3, 0.16, orange, { edge: '#20242e' }); tailFin(f, 'round', 0.3, orange, { edge: '#20242e' });
            for (let i = 0; i < 5; i++) cone([0, 0.84 - Math.abs(i - 2) * 0.02, 0.3 - i * 0.12], [0, 1, -0.4], 0.16 + (i === 2) * 0.06, 0.03, i % 2 ? '#ffd25a' : '#ff4a1a', { emis: true }); }

          // ======== TIDE ========
          else if (P === 'minnow') fry(hexMix(bd, '#a8c8e8', 0.4), { fin: hexMix(ac, '#ffffff', 0.3), L: 0.85, h: 0.13, w: 0.1, tail: 'fork', tailS: 0.2, eyeR: 0.055, eyeT: 0.15, shade: (p, nx, ny, nz, t) => Math.abs(nx) > 0.8 && Math.abs(ny) < 0.25 ? '#e8eef6' : null });
          else if (P === 'reefshark' || P === 'megalodon') { const big = P === 'megalodon', grey = big ? hexMix(bd, '#20283a', 0.7) : hexMix(bd, '#6a7a8a', 0.5), white = '#f2f4f6';
            const f = fish({ L: big ? 2.0 : 1.4, cy: 0.6, w: big ? 0.3 : 0.2, h: big ? 0.34 : 0.24, c: grey, belly: white, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.1 + t * 0.95) * Math.PI), 0.55) * (1 - t * 0.7) });
            eyesAt(f, 0.14, big ? 0.06 : 0.05, { brow: big ? '#0a0e18' : null, col: big ? '#e83a3a' : null, glow: big }); mouthAt(f, 0.08, { teeth: big ? 0 : 5, toothL: 0.05, frown: true });
            if (big) { const a = f.at(0.06); blob(-a.w * 0.9, a.p[1] - a.h - 0.22, a.p[2] - 0.3, a.w * 0.9, a.p[1] - a.h * 0.4, a.p[2] + 0.04, 0.8, grey, { under: white }); blob(-a.w * 0.8, a.p[1] - a.h * 0.9, a.p[2] - 0.28, a.w * 0.8, a.p[1] - a.h * 0.3, a.p[2] + 0.02, 0.8, '#3a0a14'); for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; cone([u * a.w * 1.6, a.p[1] - a.h * 0.3, a.p[2] - 0.02 - Math.abs(u) * 0.2], [0, -1, 0.2], 0.14, 0.03, white); cone([u * a.w * 1.5, a.p[1] - a.h * 0.9, a.p[2] - 0.04 - Math.abs(u) * 0.2], [0, 1, 0.2], 0.12, 0.028, white); } for (let i = 0; i < 6; i++) { const b = f.at(0.2 + i * 0.1); blob(-0.08, b.p[1] + b.h * 0.7, b.p[2] - 0.08, 0.08, b.p[1] + b.h + 0.06, b.p[2] + 0.08, 0.4, '#3a4458', { n: 1 }); } for (const [t, sd] of [[0.3, 1], [0.42, -1], [0.55, 1]]) { const b = f.at(t); tube([[sd * b.w * 0.98, b.p[1] + b.h * 0.4, b.p[2] + 0.08], [sd * b.w * 0.98, b.p[1] - b.h * 0.2, b.p[2] - 0.1]], [0.012, 0.012], '#c8ccd4', { cap0: 'round', cap1: 'round' }); } }
            dorsal(f, 0.32, 0.5, big ? 0.56 : 0.4, grey, { shape: (u) => u < 0.6 ? u / 0.6 : (1 - u) * 1.5 }); for (const sd of [-1, 1]) { const a = f.at(0.32); plate([[sd * a.w * 0.9, a.p[1] - a.h * 0.5, a.p[2]], [sd * (a.w + (big ? 0.6 : 0.4)), a.p[1] - a.h - 0.1, a.p[2] - 0.3], [sd * a.w * 0.9, a.p[1] - a.h * 0.5, a.p[2] - 0.24]], 0.025, grey); }
            for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const a = f.at(0.24 + i * 0.03); tube([[sd * a.w * 0.98, a.p[1] + a.h * 0.1, a.p[2]], [sd * a.w * 0.98, a.p[1] - a.h * 0.4, a.p[2] - 0.02]], [0.008, 0.008], hexMix(grey, dk, 0.5), { cap0: 'none', cap1: 'none' }); }
            tailFin(f, 'shark', big ? 0.6 : 0.42, grey); if (big) { for (let i = 0; i < 4; i++) { const a = f.at(0.5 + i * 0.1); blob(-0.04, a.p[1] - 0.04, a.p[2] - 0.04, 0.04, a.p[1] + 0.04, a.p[2] + 0.04, 0.5, glw, { n: 1 }); } for (let i = 0; i < 3; i++) { const a = f.at(0.2 + i * 0.2); for (const sd of [-1, 1]) tube([[sd * a.w, a.p[1] + a.h * 0.6, a.p[2]], [sd * a.w * 0.9, a.p[1] + a.h * 0.2, a.p[2] - 0.14]], [0.012, 0.012], '#c8c0b0', { cap0: 'none', cap1: 'none' }); } } }
          else if (P === 'seahorse' || P === 'greatseahorse') { const big = P === 'greatseahorse', k = big ? 1.5 : 1, c = big ? hexMix(bd, '#e8a03a', 0.4) : bd; hover = 0.1;
            const pts = [], rr = []; for (let i = 0; i <= 12; i++) { const t = i / 12; const a = t * Math.PI * 1.6; pts.push([0, (0.9 - t * 0.6 + (t > 0.6 ? -Math.sin((t - 0.6) * 6) * 0.08 : 0)) * k, (Math.sin(a) * 0.12 - t * 0.04) * k]); rr.push(0.14 * k * (t < 0.15 ? 0.8 + t : 1 - t * 0.88)); }
            tube(pts, rr, c, { cap0: 'round', cap1: 'none', shade: (p, nx, ny, nz, t) => rgb(Math.floor(t * 24) % 2 && nz > 0 ? hexMix(c, '#ffffff', 0.3) : c) });
            B(6, 'tailfin', pts[12]); const tl = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 1.5; tl.push([0, pts[12][1] - 0.04 * k - Math.sin(a) * 0.1 * k, pts[12][2] - 0.04 * k + Math.cos(a) * 0.1 * k - 0.1 * k]); } tube(tl, tl.map((_, i) => 0.03 * k * (1 - i / 9)), c, { cap0: 'none', cap1: 'round' }); bone = 0;
            B(1, 'head', [0, 1.0 * k, 0]); ball(0, 1.02 * k, 0.04, 0.12 * k, c, { n: 3 }); tube([[0, 0.98 * k, 0.12 * k], [0, 0.96 * k, 0.32 * k]], [0.045 * k, 0.03 * k], c, { cap0: 'none', cap1: 'flat' }); look(0.08 * k, 1.04 * k, 0.06 * k, 0.04 * k, { brow: big ? dk : null });
            for (let i = 0; i < (big ? 5 : 3); i++) cone([0, 1.12 * k, 0.02 - i * 0.04], [(i - 2) * 0.1, 1, -0.3], 0.12 * k, 0.025 * k, big ? '#ffd25a' : ac); bone = 0;
            plate([[0, 0.78 * k, -0.08 * k], [0, 0.82 * k, -0.24 * k], [0, 0.62 * k, -0.2 * k]], 0.015, ac); if (big) { for (const sd of [-1, 1]) { plate([[sd * 0.12, 0.8 * k, 0.04], [sd * 0.5, 0.96 * k, -0.04], [sd * 0.4, 0.66 * k, -0.06]], 0.02, '#ffd25a', { edge: ac }); } hring(0, 0.66 * k, 0.04, 0.14 * k, 0.02, '#ffd25a'); } }
          else if (P === 'mantaray') { const dark = '#2a3040', white = '#f2f4f6'; B(1, 'head', [0, 0.5, 0.4]); bone = 0; hover = 0.25;
            blob(-0.34, 0.4, -0.5, 0.34, 0.62, 0.5, 1, dark, { under: white });
            for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.3, 0.52, 0], { side: sd, fold: 0 }); plate([[sd * 0.3, 0.56, 0.4], [sd * 1.2, 0.6, -0.1], [sd * 1.0, 0.54, -0.32], [sd * 0.3, 0.52, -0.42]], 0.03, dark); plate([[sd * 0.3, 0.5, 0.4], [sd * 0.3, 0.5, -0.42], [sd * 1.0, 0.52, -0.32], [sd * 1.2, 0.56, -0.1]], 0.03, white); bone = 0; tube([[sd * 0.2, 0.5, 0.46], [sd * 0.24, 0.42, 0.66], [sd * 0.18, 0.36, 0.7]], [0.05, 0.04, 0.03], dark, { cap0: 'none', cap1: 'round' }); }
            look(0.3, 0.56, 0.36, 0.05); for (let i = 0; i < 4; i++) ball((i - 1.5) * 0.12, 0.62, 0.1 - Math.abs(i - 1.5) * 0.06, 0.03, glw, { emis: true, n: 1 }); B(6, 'tailfin', [0, 0.5, -0.5]); tube([[0, 0.5, -0.5], [0, 0.5, -1.2]], [0.03, 0.006], dark, { cap0: 'none', cap1: 'none' }); bone = 0; }

          // ======== BLOOM ========
          else if (P === 'algaefry') fry(hexMix(bd, '#7ac85a', 0.4), { fin: '#5fae4a', L: 0.7, h: 0.2, w: 0.18, prof: (t) => t < 0.35 ? 1 : Math.max(0.12, 1 - (t - 0.35) * 1.6), tail: 'flow', tailS: 0.18, dorsal: false, after: () => plate([[0, 0.62, 0.1], [-0.08, 0.76, 0.04], [0, 0.82, 0.0], [0.08, 0.74, 0.04]], 0.015, '#5fae4a') });
          else if (P === 'koi' || P === 'lotuskoi') { const big = P === 'lotuskoi', white = '#fbfaf6', red = '#e8503a', gold = '#ffd25a';
            const f = fish({ L: big ? 1.8 : 1.1, cy: 0.6, w: big ? 0.2 : 0.16, h: big ? 0.22 : 0.22, c: white, belly: white, shade: (p, nx, ny, nz, t) => (ny > 0 && (Math.sin(t * 14 + nx * 3) > 0.3)) ? red : (ny > 0.5 && Math.sin(t * 9 - 1) > 0.7) ? '#20242e' : null, prof: big ? (t) => (t < 0.1 ? 0.6 + t * 4 : 1 - t * 0.65) : null });
            eyesAt(f, 0.12, big ? 0.06 : 0.055, { brow: big ? '#c8902a' : null, col: big ? gold : null, glow: big }); mouthAt(f, 0.04);
            for (const sd of [-1, 1]) { const a = f.at(0.04); curl([sd * a.w * 0.6, a.p[1] - a.h * 0.4, a.p[2]], [sd * 0.4, -0.4, 1], big ? 0.4 : 0.14, 0.012, big ? gold : red, [sd * 0.6, -0.2, -0.6], { emis: big }); }
            pects(f, 0.25, big ? 0.2 : 0.16, white, { edge: red });
            if (!big) { dorsal(f, 0.3, 0.7, 0.14, white, { edge: red }); tailFin(f, 'fork', 0.3, white, { edge: red }); }
            else { for (let i = 0; i < 9; i++) { const a = f.at(0.15 + i * 0.08); cone([0, a.p[1] + a.h * 0.8, a.p[2]], [0, 1, -0.4], 0.16 - i * 0.008, 0.035, gold, { emis: true }); } // a koi that has climbed the falls: a dragon's whiskers, horns and mane, lotus petals for fins
              B(1, 'head', [0, 0.6, 0.6]); for (const sd of [-1, 1]) curl([sd * 0.08, 0.76, 0.66], [sd * 0.3, 1, -0.8], 0.4, 0.04, gold, [0, 0, -0.4]); bone = 0;
              for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (i / 3 - 0.5) * 1.4, b0 = [sd * 0.18, 0.5, 0.36]; plate([b0, [sd * (0.3 + Math.cos(a) * 0.3), 0.5 - Math.sin(a) * 0.2, 0.26 - Math.sin(a) * 0.2], [sd * (0.24 + Math.cos(a + 0.3) * 0.24), 0.5 - Math.sin(a + 0.3) * 0.16, 0.28 - Math.sin(a + 0.3) * 0.16]], 0.015, i % 2 ? '#f4a3d2' : '#ffd8ec'); }
              B(6, 'tailfin', [0, f.tail[1], f.tail[2] + 0.04]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; plate([[0, f.tail[1], f.tail[2]], [Math.cos(a) * 0.2, f.tail[1] + Math.sin(a) * 0.3, f.tail[2] - 0.34], [Math.cos(a + 0.4) * 0.14, f.tail[1] + Math.sin(a + 0.4) * 0.22, f.tail[2] - 0.24]], 0.015, i % 2 ? '#f4a3d2' : '#ffd8ec'); } ball(0, f.tail[1], f.tail[2] - 0.06, 0.06, gold, { emis: true, n: 2 }); bone = 0; } }
          else if (P === 'seadragonfry' || P === 'leafyseadragon') { const big = P === 'leafyseadragon', c = hexMix(bd, '#c8a050', 0.4), leaf = hexMix('#7ac85a', ac, 0.3); hover = 0.15;
            const f = fish({ L: big ? 1.3 : 0.8, cy: 0.6, w: 0.07, h: 0.09, c, prof: (t) => (t < 0.25 ? 0.5 : 1 - (t - 0.25)) * 1, dip: (t) => Math.sin(t * Math.PI * 1.4) * 0.1 }); eyesAt(f, 0.26, 0.04);
            const a = f.at(0); tube([[0, a.p[1], a.p[2]], [0, a.p[1] - 0.02, a.p[2] + 0.2]], [0.03, 0.02], c, { cap0: 'none', cap1: 'flat' });
            for (let i = 0; i < (big ? 9 : 4); i++) { const b = f.at(0.2 + i * (big ? 0.08 : 0.16)), up = i % 2 ? 1 : -1; for (let k = 0; k < (big ? 3 : 1); k++) { const ang = (k - 1) * 0.6; plate([[0, b.p[1] + up * b.h, b.p[2]], [Math.sin(ang) * 0.24, b.p[1] + up * (b.h + (big ? 0.34 : 0.18)), b.p[2] - 0.06 + Math.cos(ang) * 0.06], [Math.sin(ang) * 0.12, b.p[1] + up * (b.h + (big ? 0.16 : 0.1)), b.p[2] + 0.06]], 0.015, k % 2 ? leaf : hexMix(leaf, '#2e6b2a', 0.3)); } }
            tailFin(f, 'round', 0.12, leaf); }
          else if (P === 'flowerhorn') { const c = hexMix(bd, '#e85a7a', 0.4); const f = fish({ L: 1.1, cy: 0.6, w: 0.2, h: 0.32, c, belly: hexMix(c, '#f2d23a', 0.4), shade: (p, nx, ny, nz, t) => (Math.abs(nx) > 0.6 && Math.floor(t * 10) % 3 === 1 && ny > -0.2) ? '#20242e' : null });
            const a = f.at(0.12); blob(-0.16, a.p[1] + a.h * 0.4, a.p[2] - 0.16, 0.16, a.p[1] + a.h + 0.3, a.p[2] + 0.12, 1, c); for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2; plate([[0, a.p[1] + a.h + 0.24, a.p[2]], [Math.cos(q) * 0.16, a.p[1] + a.h + 0.3 + Math.sin(q) * 0.16, a.p[2] + 0.06], [Math.cos(q + 0.5) * 0.12, a.p[1] + a.h + 0.3 + Math.sin(q + 0.5) * 0.12, a.p[2] + 0.06]], 0.015, i % 2 ? '#f4a3d2' : '#ffd8ec'); } ball(0, a.p[1] + a.h + 0.3, a.p[2] + 0.08, 0.05, '#ffe08a', { emis: true, n: 1 });
            eyesAt(f, 0.18, 0.06, { brow: dk, col: '#e8503a' }); mouthAt(f, 0.05, { frown: true }); dorsal(f, 0.3, 0.9, 0.26, c, { edge: '#5fae4a' }); belowFin(f, 0.55, 0.9, 0.22, c, { edge: '#5fae4a' }); pects(f, 0.3, 0.16, '#5fae4a'); tailFin(f, 'round', 0.34, c, { edge: '#5fae4a' }); }

          // ======== STONE ========
          else if (P === 'stonefry') fry(hexMix(bd, '#8a847a', 0.5), { fin: '#6a6470', cy: 0.3, w: 0.22, h: 0.13, frown: true, eyeR: 0.06, pect: 0.2, after: (f) => { for (let i = 0; i < 7; i++) { const a = f.at(0.2 + (i * 0.618 % 1) * 0.5), ang = (i * 2.4) % 2 - 1; ball(ang * a.w * 0.8, a.p[1] + a.h * 0.8, a.p[2], 0.035, '#5a544e', { n: 1 }); } } });
          else if (P === 'stonefish' || P === 'reeftitan') { const big = P === 'reeftitan', rock = hexMix(bd, '#7a7470', 0.5), rock2 = hexMix(rock, '#3a3438', 0.4);
            const f = fish({ L: big ? 1.6 : 1.0, cy: big ? 0.6 : 0.45, w: big ? 0.36 : 0.24, h: big ? 0.34 : 0.22, c: rock, belly: rock2, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.2 + t * 0.85) * Math.PI), 0.5) * (1 - t * 0.6), shade: (p, nx, ny, nz, t) => (Math.sin(p[0] * 30) + Math.sin(p[2] * 24) > 1.2) ? rock2 : null });
            for (let i = 0; i < (big ? 18 : 10); i++) { const t = 0.15 + (i * 0.618 % 1) * 0.6, a = f.at(t), ang = (i * 2.4) % 3 - 1.5; blob(Math.sin(ang) * a.w - 0.05, a.p[1] + Math.cos(ang) * a.h * 0.8 - 0.04, a.p[2] - 0.05, Math.sin(ang) * a.w + 0.05, a.p[1] + Math.cos(ang) * a.h * 0.8 + 0.06, a.p[2] + 0.05, 0.4, i % 3 ? rock2 : '#5f8a3a', { n: 1 }); }
            eyesAt(f, 0.18, big ? 0.06 : 0.05, { brow: rock2, col: big ? glw : '#e8a03a', glow: big }); mouthAt(f, 0.04, { frown: true, low: 0.1, teeth: big ? 8 : 0, toothL: 0.08 });
            for (let i = 0; i < (big ? 8 : 5); i++) { const a = f.at(0.25 + i * 0.07); cone([0, a.p[1] + a.h * 0.8, a.p[2]], [0, 1, -0.2], (big ? 0.26 : 0.16), 0.03, big ? glw : rock2, { emis: big, segs: big ? 4 : 6 }); }
            pects(f, 0.3, big ? 0.3 : 0.2, rock2, { out: 1, down: 0.5 }); tailFin(f, 'round', big ? 0.4 : 0.26, rock2);
            if (big) { const a = f.at(0.4); for (const [x, z, h, c] of [[0.1, 0.1, 0.3, '#e85a7a'], [-0.12, -0.1, 0.26, '#f2a23a'], [0.0, -0.3, 0.34, '#9a6ad8']]) { for (let k = 0; k < 3; k++) tube([[x, a.p[1] + a.h * 0.8, a.p[2] + z], [x + (k - 1) * 0.1, a.p[1] + a.h + h, a.p[2] + z + (k - 1) * 0.04]], [0.03, 0.015], c, { cap0: 'none', cap1: 'round' }); } } }
          else if (P === 'armorcatfish') { const c = hexMix(bd, '#6a5a4a', 0.5); const f = fish({ L: 1.2, cy: 0.4, w: 0.24, h: 0.18, c, belly: hexMix(c, '#c8b48a', 0.4), dip: (t) => -t * 0.04, shade: (p, nx, ny, nz, t) => (Math.sin(p[2] * 30) * Math.sin(p[0] * 30) > 0.5) ? '#f2d27a' : null });
            for (let i = 0; i < 6; i++) { const a = f.at(0.2 + i * 0.1); for (const sd of [-1, 1]) blob(sd * a.w * 0.6 - 0.07, a.p[1] - 0.02, a.p[2] - 0.06, sd * a.w * 0.6 + 0.07, a.p[1] + a.h * 0.9, a.p[2] + 0.06, 0.4, hexMix(c, '#3a3230', 0.3), { n: 1 }); }
            const a = f.at(0.06); ball(0, a.p[1] - a.h * 0.6, a.p[2] + 0.04, 0.08, hexMix(c, '#3a3230', 0.4), { n: 2 }); eyesAt(f, 0.16, 0.05, { col: '#e8a03a' }); for (const sd of [-1, 1]) curl([sd * 0.08, a.p[1] - a.h * 0.4, a.p[2]], [sd * 0.5, -0.2, 0.6], 0.24, 0.014, c, [sd * 0.3, -0.3, -0.4]);
            dorsal(f, 0.25, 0.45, 0.4, c, { spines: '#f2d27a', shape: (u) => u < 0.3 ? u / 0.3 : 1 - (u - 0.3) * 0.6 }); pects(f, 0.22, 0.26, c, { out: 1.1, down: 0.4, edge: '#f2d27a' }); tailFin(f, 'fork', 0.32, c, { edge: '#f2d27a' }); }

          // ======== GALE ========
          else if (P === 'flyfry') { // a fry riding inside a bubble of air, fins folded like leaves, a little whirl of wind on top
            const f = fry(hexMix(bd, '#a8c8e8', 0.3), { fin: '#f4f8ff', L: 0.5, h: 0.13, w: 0.1, cy: 0.5, tail: 'fork', dorsal: false, pect: 0.2, eyeR: 0.06 });
            hring(0, 0.5, 0.0, 0.46, 0.028, '#bfe8ff', { emis: true }); ring(0, 0.5, 0.0, 0.46, 0.46, 0.028, '#bfe8ff', { emis: true }); ring(0, 0.5, 0.0, 0.46, 0.2, 0.02, '#ffffff', { emis: true }); for (let i = 0; i < 6; i++) { const a = i * 1.05; ball(Math.cos(a) * 0.62, 0.5 + Math.sin(a * 1.7) * 0.3, Math.sin(a) * 0.3, 0.05 - (i % 3) * 0.012, '#eaf8ff', { n: 2 }); } ball(-0.2, 0.72, 0.3, 0.05, '#ffffff', { emis: true, n: 1 });
            curl([0, 0.96, 0], [0.2, 1, 0], 0.22, 0.025, '#7ac8ff', [-1.2, -0.2, 0.6]); for (let i = 0; i < 3; i++) ball(0.4 + i * 0.06, 0.3 + i * 0.12, -0.1, 0.03 - i * 0.006, '#eaf8ff', { n: 1 }); hover = 0.3; }
          else if (P === 'flyingfish') { // a flying fish whose four fins are kites: diamond-panelled, with ribbon tails and bows trailing behind
            const blue = hexMix(bd, '#2a5ab8', 0.4), k1 = '#f2d23a', k2 = '#e8503a'; const f = fish({ L: 1.0, cy: 0.8, w: 0.12, h: 0.15, c: blue, belly: '#e8eef6' }); eyesAt(f, 0.12, 0.06, { brow: dk }); mouthAt(f, 0.05); hover = 0.5;
            const kite = (sd, t, span, back, up) => { const a = f.at(t), b0 = [sd * a.w, a.p[1] + up, a.p[2]]; const tip = [sd * (a.w + span), a.p[1] + up + span * 0.25, a.p[2] - back * 0.4], tail = [sd * (a.w + span * 0.5), a.p[1] + up, a.p[2] - back], fore = [sd * (a.w + span * 0.45), a.p[1] + up + 0.04, a.p[2] + back * 0.2], mid = [sd * (a.w + span * 0.5), a.p[1] + up + span * 0.08, a.p[2] - back * 0.38];
              plate([b0, fore, mid], 0.015, k1); plate([fore, tip, mid], 0.015, k2); plate([tip, tail, mid], 0.015, k1); plate([tail, b0, mid], 0.015, k2); tube([b0, tip], [0.01, 0.008], '#3a3230', { cap0: 'none', cap1: 'none' }); tube([fore, tail], [0.01, 0.008], '#3a3230', { cap0: 'none', cap1: 'none' });
              const rib = [tail]; for (let i = 1; i <= 6; i++) rib.push([tail[0] + sd * Math.sin(i) * 0.04, tail[1] - i * 0.04, tail[2] - i * 0.1]); tube(rib, rib.map(() => 0.008), '#3a3230', { cap0: 'none', cap1: 'none' }); for (let i = 2; i < 7; i += 2) plate([[rib[i][0] - 0.05, rib[i][1] + 0.03, rib[i][2]], [rib[i][0] + 0.05, rib[i][1] - 0.03, rib[i][2]], [rib[i][0] + 0.05, rib[i][1] + 0.03, rib[i][2]], [rib[i][0] - 0.05, rib[i][1] - 0.03, rib[i][2]]], 0.012, i % 4 ? k2 : k1); };
            for (const sd of [-1, 1]) { const a = f.at(0.26); B(sd < 0 ? 7 : 8, 'wing', [sd * a.w, a.p[1], a.p[2]], { side: sd, fold: 0 }); kite(sd, 0.26, 0.7, 0.5, 0.04); bone = 0; kite(sd, 0.62, 0.36, 0.3, -0.04); }
            tailFin(f, 'fork', 0.34, blue, { edge: k1 }); }
          else if (P === 'cloudmanta') { // the flyer has learned to ride the storm: a fish-dragon bursting out of the top of a spinning waterspout, spray flying off it
            const sea = '#5ab8e8', foam = '#eaf8ff', blue = hexMix(bd, '#2a5ab8', 0.4); hover = 0.05;
            B(6, 'spin', [0, 0.6, 0], { speed: 2.2 }); for (let i = 0; i < 9; i++) { const r = 0.42 - i * 0.03 + (i > 6 ? (i - 6) * 0.08 : 0); hring(Math.sin(i * 0.8) * 0.03, 0.06 + i * 0.13, 0, r, 0.05, i % 2 ? sea : foam, { emis: i % 2 === 0 }); }
            for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = u * 10 + k * 2.1, rr = 0.38 - u * 0.2 + (u > 0.7 ? (u - 0.7) * 0.6 : 0); pts.push([Math.cos(a) * rr, 0.06 + u * 1.1, Math.sin(a) * rr]); } tube(pts, pts.map(() => 0.025), '#ffffff', { emis: true, cap0: 'round', cap1: 'round' }); } bone = 0;
            const f = fish({ L: 1.2, cy: 1.4, z0: 0.6, w: 0.16, h: 0.2, c: blue, belly: '#e8eef6', dip: (t) => -t * t * 0.5 });
            eyesAt(f, 0.12, 0.06, { brow: dk, col: '#7ae8ff', glow: true }); mouthAt(f, 0.05, { teeth: 6, toothL: 0.05 });
            for (const sd of [-1, 1]) { const a = f.at(0.1); curl([sd * 0.08, a.p[1] + a.h * 0.6, a.p[2]], [sd * 0.3, 1, -1], 0.3, 0.03, foam, [0, 0, -0.6]); }
            for (const sd of [-1, 1]) { const a = f.at(0.28); B(sd < 0 ? 7 : 8, 'wing', [sd * a.w, a.p[1], a.p[2]], { side: sd, fold: 0 }); for (let i = 0; i < 5; i++) plate([[sd * a.w, a.p[1], a.p[2] - i * 0.04], [sd * (a.w + 0.7 - i * 0.08), a.p[1] + 0.34 - i * 0.1, a.p[2] - 0.2 - i * 0.06], [sd * (a.w + 0.6 - i * 0.08), a.p[1] + 0.24 - i * 0.1, a.p[2] - 0.26 - i * 0.06]], 0.015, i % 2 ? foam : sea, { emis: i % 2 === 0 }); bone = 0; }
            dorsal(f, 0.15, 0.6, 0.22, foam, { edge: sea }); for (let i = 0; i < 10; i++) { const a = i * 0.63; ball(Math.cos(a) * 0.7, 0.3 + (i % 4) * 0.35, Math.sin(a) * 0.6, 0.03, foam, { emis: true, n: 1 }); } }
          else if (P === 'sailfry' || P === 'sailfish') { // a fry with a sail on a mast; grown, a galleon of a fish: two masts, square sails, a crow's nest, a bowsprit for a bill
            const big = P === 'sailfish', blue = hexMix(bd, '#2a4a9a', 0.5), silver = '#e8eef6', canvas = '#f4ecd8', wood = '#8a6a42', gold = '#e2b84a';
            const f = fish({ L: big ? 1.6 : 0.7, cy: big ? 0.55 : 0.45, w: big ? 0.18 : 0.12, h: big ? 0.22 : 0.17, c: blue, belly: silver });
            eyesAt(f, 0.14, big ? 0.05 : 0.06); const a = f.at(0); tube([[0, a.p[1], a.p[2]], [0, a.p[1] + (big ? 0.1 : 0.04), a.p[2] + (big ? 0.6 : 0.16)]], [0.03, 0.008], big ? wood : blue, { cap0: 'none', cap1: 'none' });
            const mast = (t, h, w) => { const b = f.at(t), base = [0, b.p[1] + b.h * 0.8, b.p[2]], top = [0, base[1] + h, base[2]]; tube([base, top], [0.025, 0.018], wood, { cap0: 'none', cap1: 'none' }); for (let r = 0; r < (big ? 2 : 1); r++) { const y0 = base[1] + h * (0.2 + r * 0.42), y1 = y0 + h * 0.36; tube([[-w, y1, top[2]], [w, y1, top[2]]], [0.012, 0.012], wood, { cap0: 'none', cap1: 'none' }); plate([[-w, y1, top[2] + 0.01], [w, y1, top[2] + 0.01], [w * 0.95, y0, top[2] + 0.06], [-w * 0.95, y0, top[2] + 0.06]], 0.015, canvas, { edge: big ? '#c8302a' : blue }); } return top; };
            if (!big) { const tp = mast(0.4, 0.42, 0.12); plate([[0, tp[1], tp[2]], [0.02, tp[1] - 0.04, tp[2] - 0.12], [0, tp[1] - 0.08, tp[2]]], 0.01, '#e8503a'); }
            else { const t1 = mast(0.3, 0.8, 0.26), t2 = mast(0.58, 0.62, 0.2); hring(0, t1[1] - 0.06, t1[2], 0.08, 0.015, wood); plate([[0, t1[1] + 0.02, t1[2]], [0.02, t1[1] - 0.04, t1[2] - 0.22], [0, t1[1] - 0.1, t1[2]]], 0.01, '#c8302a'); tube([[0, a.p[1] + 0.1, a.p[2] + 0.6], t1], [0.005, 0.005], '#c8b48a', { cap0: 'none', cap1: 'none' }); tube([t1, t2], [0.005, 0.005], '#c8b48a', { cap0: 'none', cap1: 'none' });
              for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const b = f.at(0.3 + i * 0.14); ring(sd * b.w * 0.98, b.p[1], b.p[2], 0.04, 0.04, 0.012, gold); ball(sd * b.w * 0.98, b.p[1], b.p[2], 0.03, '#fff3b0', { emis: true, n: 1 }); } }
            pects(f, 0.25, 0.18, blue); tailFin(f, 'lunate', big ? 0.4 : 0.24, blue, { edge: big ? gold : null }); }
          else if (P === 'armorfry') { // a fossil that woke up: a fish skeleton of stone, ribs and spine, a glow where its eye used to be
            const bone2 = '#e8dcc0', stone = hexMix(bd, '#8a847a', 0.5); const sp = []; for (let i = 0; i <= 8; i++) sp.push([0, 0.5 + Math.sin(i * 0.5) * 0.02, 0.18 - i * 0.09]); tube(sp, sp.map((_, i) => 0.04 * (1 - i / 10)), bone2, { cap0: 'none', cap1: 'round' });
            for (let i = 1; i < 6; i++) { const p = sp[i], h = 0.16 * (1 - i * 0.12); for (const sd of [-1, 1]) tube([[0, p[1], p[2]], [sd * h * 0.7, p[1] + h * 0.3, p[2] - 0.02], [sd * h * 0.6, p[1] - h * 0.8, p[2] - 0.04]], [0.022, 0.02, 0.014], bone2, { cap0: 'none', cap1: 'round' }); cone([0, p[1], p[2]], [0, 1, -0.2], h * 0.9, 0.02, bone2); }
            B(1, 'head', [0, 0.5, 0.2]); blob(-0.08, 0.42, 0.16, 0.08, 0.6, 0.38, 0.7, bone2, { under: stone }); for (const sd of [-1, 1]) { ball(sd * 0.07, 0.54, 0.28, 0.04, '#2a2420', { n: 2 }); ball(sd * 0.085, 0.54, 0.29, 0.022, '#ffb02a', { emis: true, n: 1 }); } for (let i = 0; i < 4; i++) cone([(i - 1.5) * 0.04, 0.44, 0.4], [0, 1, 0.3], 0.04, 0.01, bone2); bone = 0;
            B(6, 'tailfin', sp[8]); for (let i = 0; i < 4; i++) { const a = (i / 3 - 0.5) * 1.4; tube([sp[8], [0, sp[8][1] + Math.sin(a) * 0.2, sp[8][2] - 0.16]], [0.012, 0.006], bone2, { cap0: 'none', cap1: 'round' }); } bone = 0;
            for (const [x, y, z] of [[0.08, 0.6, -0.1], [-0.06, 0.4, -0.28], [0.04, 0.66, 0.04]]) blob(x - 0.04, y - 0.03, z - 0.04, x + 0.04, y + 0.03, z + 0.04, 0.4, stone, { n: 1 }); }
          else if (P === 'coelacanth') { // a living fossil: the front of it alive and speckled, the back still stone with the ribs showing, walking the seabed on lobed fins
            const blue = hexMix(bd, '#3a5a8a', 0.5), spot = '#e8eef6', stone = '#8a847a', bone2 = '#e8dcc0', amber = '#ffb02a'; hover = 0.0;
            const f = fish({ L: 1.6, cy: 0.62, w: 0.24, h: 0.3, c: blue, belly: hexMix(blue, '#ffffff', 0.2), shade: (p, nx, ny, nz, t) => t > 0.55 ? (Math.floor(t * 30) % 3 === 0 ? bone2 : stone) : (Math.sin(p[2] * 21 + p[1] * 13) > 0.93) ? spot : null });
            eyesAt(f, 0.14, 0.065, { brow: dk, col: amber, glow: true }); mouthAt(f, 0.04, { frown: true });
            for (const sd of [-1, 1]) { const b = f.at(0.2); for (let i = 0; i < 3; i++) { const c = [sd * (b.w + 0.01), b.p[1] + 0.06, b.p[2] - 0.1 - i * 0.06]; const pts = []; for (let j = 0; j <= 10; j++) { const q = j / 10 * Math.PI * 3, r = 0.1 * (1 - j / 12); pts.push([c[0], c[1] + Math.sin(q) * r, c[2] + Math.cos(q) * r]); } if (i === 1) tube(pts, pts.map((_, j) => 0.02 * (1 - j / 12)), '#c8a070', { cap0: 'round', cap1: 'round' }); } } // an ammonite fossil set in each shoulder
            const lobe = (t, sd, bi, ph) => { const a = f.at(t); const b0 = [sd * a.w * 0.9, a.p[1] - a.h * 0.5, a.p[2]]; B(bi, 'leg', b0, { phase: ph, len: b0[1] }); const knee = [sd * (a.w + 0.18), b0[1] - 0.14, b0[2] + 0.06], foot = [sd * (a.w + 0.22), 0.04, b0[2] + 0.1]; tube([b0, knee, foot], [0.06, 0.05, 0.035], blue, { cap0: 'round', cap1: 'none' }); plate([[foot[0] - 0.1, 0.02, foot[2] - 0.06], [foot[0] + 0.1, 0.02, foot[2] - 0.06], [foot[0] + 0.06, 0.02, foot[2] + 0.12], [foot[0] - 0.06, 0.02, foot[2] + 0.12]], 0.02, hexMix(blue, '#ffffff', 0.25)); bone = 0; };
            lobe(0.3, -1, 2, 0); lobe(0.3, 1, 3, Math.PI); lobe(0.52, -1, 4, Math.PI); lobe(0.52, 1, 5, 0); legLen = 0.4;
            dorsal(f, 0.22, 0.4, 0.24, hexMix(blue, '#ffffff', 0.25), { spines: blue });
            for (let i = 0; i < 5; i++) { const b = f.at(0.6 + i * 0.07); for (const sd of [-1, 1]) tube([[sd * b.w * 0.98, b.p[1] + b.h * 0.6, b.p[2]], [sd * b.w * 1.02, b.p[1], b.p[2] - 0.02], [sd * b.w * 0.98, b.p[1] - b.h * 0.6, b.p[2]]], [0.015, 0.015, 0.015], bone2, { cap0: 'round', cap1: 'round' }); }
            tailFin(f, 'round', 0.34, stone, { edge: bone2, extra: (x, y, z) => { tube([[0, y, z], [0, y, z - 0.3]], [0.04, 0.02], stone, { cap0: 'none', cap1: 'round' }); plate([[0, y, z - 0.3], [0, y + 0.12, z - 0.44], [0, y - 0.12, z - 0.44]], 0.02, bone2); } });
            for (let i = 0; i < 4; i++) ball(0.06 * (i % 2 ? 1 : -1), 1.0 + i * 0.14, 0.5, 0.025 + i * 0.006, '#eaf8ff', { n: 1 }); }
          else if (P === 'hatchetfish') { const silver = '#e8eef6'; const f = fish({ L: 0.8, cy: 0.62, w: 0.08, h: 0.36, c: silver, belly: silver, dip: (t) => -t * 0.1, prof: (t) => (t < 0.6 ? Math.sin(Math.min(1, 0.2 + t * 1.3) * Math.PI * 0.5) : 1 - (t - 0.6) * 2) * (0.6 + 0.4 * (1 - t)), shade: (p, nx, ny, nz, t) => ny < -0.2 && Math.floor(t * 16) % 2 ? '#7ac8ff' : null });
            eyesAt(f, 0.15, 0.07, { col: '#7ac8ff', glow: true }); mouthAt(f, 0.04, { frown: true }); pects(f, 0.25, 0.5, '#f4f8ff', { out: 1.2, down: -0.3 }); tailFin(f, 'fork', 0.22, silver); for (let i = 0; i < 5; i++) { const b = f.at(0.2 + i * 0.1); ball(0, b.p[1] - b.h * 0.9, b.p[2], 0.025, '#7ac8ff', { emis: true, n: 1 }); } hover = 0.3; }

          // ======== FROST ========
          else if (P === 'charfry') fry(hexMix(bd, '#8a9ab8', 0.5), { fin: '#f4f8ff', L: 0.78, h: 0.16, w: 0.12, tail: 'fork', shade: (p, nx, ny, nz, t) => (Math.abs(nx) > 0.5 && Math.floor(t * 10) % 2 && t > 0.15 && t < 0.8) ? '#5a6a8a' : null, after: () => { for (let i = 0; i < 3; i++) cone([0, 0.56, 0.06 - i * 0.12], [0, 1, -0.3], 0.1, 0.025, '#bfe8ff', { emis: true, segs: 4 }); } });
          else if (P === 'arcticchar' || P === 'frostpike') { const big = P === 'frostpike', olive = hexMix(bd, '#5a7a8a', 0.5), belly = big ? '#e8f4ff' : '#e8703a';
            const f = fish({ L: big ? 1.9 : 1.2, cy: 0.6, w: big ? 0.18 : 0.15, h: big ? 0.22 : 0.22, c: olive, belly, prof: big ? (t) => (t < 0.08 ? 0.5 + t * 6 : 1 - t * 0.55) : null, shade: (p, nx, ny, nz, t) => (Math.sin(p[2] * 26) * Math.sin(p[1] * 30) > 0.7 && ny > -0.2) ? (big ? glw : '#f4d8c0') : null });
            eyesAt(f, big ? 0.09 : 0.14, big ? 0.05 : 0.055, { brow: big ? dk : null, col: big ? glw : null, glow: big }); mouthAt(f, 0.04, { teeth: big ? 10 : 0, toothL: 0.07, frown: big });
            if (big) { const a = f.at(0.0); blob(-0.12, a.p[1] - 0.06, a.p[2] - 0.2, 0.12, a.p[1] + 0.06, a.p[2] + 0.1, 0.8, olive, { under: belly }); for (let i = 0; i < 7; i++) { const b = f.at(0.15 + i * 0.1); cone([0, b.p[1] + b.h * 0.85, b.p[2]], [0, 1, -0.3], 0.22 - i * 0.015, 0.04, glw, { emis: true, segs: 4 }); for (const sd of [-1, 1]) cone([sd * b.w * 0.9, b.p[1], b.p[2]], [sd, 0.2, -0.3], 0.1, 0.025, glw, { emis: true, segs: 4 }); } }
            dorsal(f, big ? 0.62 : 0.32, big ? 0.78 : 0.55, big ? 0.24 : 0.18, olive, { edge: big ? glw : '#f4f8ff' }); pects(f, 0.25, 0.16, belly, { edge: '#f4f8ff' }); belowFin(f, 0.62, 0.78, 0.16, belly, { edge: '#f4f8ff' }); tailFin(f, 'fork', big ? 0.44 : 0.32, olive, { edge: big ? glw : null }); }
          else if (P === 'icefishfry' || P === 'crystalicefish') { const big = P === 'crystalicefish', glass = '#d8f0ff';
            const f = fish({ L: big ? 1.3 : 0.7, cy: 0.6, w: big ? 0.14 : 0.1, h: big ? 0.2 : 0.14, c: glass, belly: '#f4fbff', prof: (t) => (t < 0.2 ? 0.7 + t * 1.5 : 1 - (t - 0.2) * 1.05) });
            const a = f.at(0.04); blob(-0.1, a.p[1] - 0.06, a.p[2] - 0.1, 0.1, a.p[1] + 0.04, a.p[2] + (big ? 0.2 : 0.1), 0.8, glass); eyesAt(f, 0.14, big ? 0.06 : 0.065, { col: '#7ac8ff' });
            for (let i = 0; i < 5; i++) { const b = f.at(0.25 + i * 0.12); tube([[0, b.p[1] - b.h * 0.6, b.p[2]], [0, b.p[1] + b.h * 0.6, b.p[2]]], [0.006, 0.006], '#e85a7a', { cap0: 'none', cap1: 'none' }); } // you can see its white blood and bones through it
            if (big) { for (let i = 0; i < 8; i++) { const b = f.at(0.15 + i * 0.09); cone([0, b.p[1] + b.h * 0.8, b.p[2]], [(i % 2 ? 0.3 : -0.3), 1, -0.2], 0.2 - Math.abs(i - 3.5) * 0.02, 0.05, glw, { emis: true, segs: 4 }); } for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) cone([sd * 0.12, 0.56, 0.2 - i * 0.12], [sd, -0.4, -0.4], 0.24, 0.035, glw, { emis: true, segs: 4 }); }
            dorsal(f, 0.3, 0.7, big ? 0.24 : 0.14, '#eaf8ff'); pects(f, 0.25, big ? 0.3 : 0.16, '#eaf8ff', { out: 1 }); tailFin(f, 'fork', big ? 0.36 : 0.22, '#eaf8ff', { edge: glw }); }
          else if (P === 'narwhal') { const grey = hexMix(bd, '#8a94a4', 0.5), spot = hexMix(grey, '#3a3e48', 0.5); const f = fish({ L: 1.8, cy: 0.62, w: 0.3, h: 0.3, c: grey, belly: '#e8eef6', prof: (t) => Math.pow(Math.sin(Math.min(1, 0.22 + t * 0.85) * Math.PI), 0.45) * (1 - t * 0.7), shade: (p, nx, ny, nz, t) => ny > 0 && Math.sin(p[2] * 18) * Math.sin(p[0] * 26) > 0.6 ? spot : null });
            eyesAt(f, 0.1, 0.045); mouthAt(f, 0.03); const a = f.at(0.0); const pts = [], rr = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([Math.cos(u * 30) * 0.008, a.p[1] + 0.06 + u * 0.12, a.p[2] + u * 1.2]); rr.push(0.05 * (1 - u * 0.9)); } tube(pts, rr, '#f4ecdc', { cap0: 'flat', cap1: 'none' });
            for (const sd of [-1, 1]) { const b = f.at(0.22); plate([[sd * b.w * 0.9, b.p[1] - b.h * 0.4, b.p[2]], [sd * (b.w + 0.3), b.p[1] - b.h - 0.04, b.p[2] - 0.2], [sd * b.w * 0.9, b.p[1] - b.h * 0.5, b.p[2] - 0.2]], 0.025, grey); }
            B(6, 'tailfin', [0, f.tail[1], f.tail[2] + 0.04]); for (const sd of [-1, 1]) plate([[0, f.tail[1], f.tail[2] + 0.06], [sd * 0.4, f.tail[1], f.tail[2] - 0.2], [sd * 0.1, f.tail[1], f.tail[2] - 0.1]], 0.03, grey); bone = 0;
            for (let i = 0; i < 4; i++) cone([0, a.p[1] + 0.3, a.p[2] - 0.2 - i * 0.1], [0, 1, -0.2], 0.12, 0.03, glw, { emis: true, segs: 4 }); }

          // ======== SPARK ========
          else if (P === 'sparkfry') fry(hexMix(bd, '#3a5ad8', 0.4), { fin: '#7ae8ff', L: 0.7, h: 0.15, w: 0.1, tail: 'fork', glow: true, eye: '#7ae8ff', after: (f) => { const b = f.at(0.3); tube([[0.13, b.p[1] + 0.02, b.p[2] + 0.1], [0.14, b.p[1] + 0.02, b.p[2] - 0.2]], [0.02, 0.02], '#7ae8ff', { emis: true, cap0: 'round', cap1: 'round' }); } });
          else if (P === 'neontetra') { const blue = '#3a8af8', red = '#e83a4a'; const f = fish({ L: 0.9, cy: 0.6, w: 0.12, h: 0.18, c: '#c8ccd4', belly: '#f2f4f6', shade: (p, nx, ny, nz, t) => (Math.abs(nx) > 0.6 && ny > 0 && ny < 0.6) ? blue : (Math.abs(nx) > 0.6 && ny < 0 && ny > -0.6 && t > 0.45) ? red : null }); for (const sd of [-1, 1]) tube([[sd * 0.12, 0.62, 0.3], [sd * 0.13, 0.63, 0.0], [sd * 0.1, 0.6, -0.3]], [0.02, 0.022, 0.015], '#7ae8ff', { emis: true, cap0: 'round', cap1: 'round' });
            eyesAt(f, 0.14, 0.065, { col: '#7ae8ff', glow: true }); mouthAt(f, 0.04); dorsal(f, 0.45, 0.6, 0.14, '#e8eef6'); pects(f, 0.3, 0.12, '#e8eef6'); tailFin(f, 'fork', 0.26, '#e8eef6', { edge: '#7ae8ff', emis: true }); }
          else if (P === 'stormsword') { const dark = hexMix(bd, '#20283a', 0.6), silver = '#e8eef6', bolt = '#7ae8ff'; const f = fish({ L: 1.7, cy: 0.62, w: 0.18, h: 0.24, c: dark, belly: silver, shade: (p, nx, ny, nz, t) => (Math.abs(nx) > 0.7 && Math.abs(Math.sin(t * 40)) > 0.94) ? bolt : null });
            eyesAt(f, 0.12, 0.05, { brow: dk, col: bolt, glow: true }); const a = f.at(0); const sw = [0, a.p[1] + 0.04, a.p[2] + 1.0]; tube([[0, a.p[1] + 0.02, a.p[2]], sw], [0.06, 0.008], '#c8ccd4', { cap0: 'none', cap1: 'none' }); for (let i = 0; i < 4; i++) { const u = 0.2 + i * 0.2; tube([[0.02, a.p[1] + 0.06, a.p[2] + u], [0.06, a.p[1] + 0.14, a.p[2] + u + 0.08], [0.02, a.p[1] + 0.1, a.p[2] + u + 0.12], [0.06, a.p[1] + 0.2, a.p[2] + u + 0.2]], [0.01, 0.01, 0.01, 0.006], bolt, { emis: true, cap0: 'none', cap1: 'none' }); } ball(sw[0], sw[1], sw[2], 0.04, bolt, { emis: true, n: 2 });
            dorsal(f, 0.18, 0.4, 0.42, dark, { edge: bolt, emis: false, shape: (u) => u < 0.3 ? u / 0.3 : 1 - (u - 0.3) * 1.2 }); for (const sd of [-1, 1]) { const b = f.at(0.25); plate([[sd * b.w, b.p[1] - b.h * 0.4, b.p[2]], [sd * (b.w + 0.34), b.p[1] - b.h - 0.04, b.p[2] - 0.3], [sd * b.w, b.p[1] - b.h * 0.4, b.p[2] - 0.2]], 0.02, dark, { edge: bolt }); } tailFin(f, 'lunate', 0.5, dark, { edge: bolt }); }
          else if (P === 'torpedofry' || P === 'torpedoray') { const big = P === 'torpedoray', c = hexMix(bd, '#6a5a4a', 0.4), R = big ? 0.6 : 0.36; hover = 0.1;
            blob(-R, 0.3, -R * 0.9, R, 0.3 + R * 0.4, R * 0.9, 1, c, { under: '#f2ead6' }); for (let i = 0; i < (big ? 9 : 5); i++) { const a = i * 2.4, r = R * (0.3 + (i % 3) * 0.2); ball(Math.cos(a) * r, 0.3 + R * 0.38, Math.sin(a) * r * 0.9, 0.04, '#2a2420', { n: 1 }); }
            for (const sd of [-1, 1]) { blob(sd * R * 0.5 - R * 0.2, 0.3 + R * 0.2, -R * 0.1, sd * R * 0.5 + R * 0.2, 0.3 + R * 0.42, R * 0.4, 1, glw, { emis: true }); } // the electric organs, glowing under the skin
            look(R * 0.22, 0.3 + R * 0.44, R * 0.5, 0.05, { col: glw, glow: big }); B(6, 'tailfin', [0, 0.36, -R * 0.9]); tube([[0, 0.36, -R * 0.9], [0, 0.38, -R * 1.8]], [0.08, 0.03], c, { cap0: 'none', cap1: 'round' }); plate([[0, 0.4, -R * 1.5], [0, 0.6, -R * 1.7], [0, 0.4, -R * 1.85]], 0.02, c); bone = 0;
            if (big) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; tube([[Math.cos(a) * R * 0.9, 0.4, Math.sin(a) * R * 0.8], [Math.cos(a + 0.2) * R * 1.2, 0.5, Math.sin(a + 0.2) * R * 1.1], [Math.cos(a) * R * 1.4, 0.42, Math.sin(a) * R * 1.3]], [0.015, 0.012, 0.006], glw, { emis: true, cap0: 'round', cap1: 'round' }); } }
          else if (P === 'eleccatfish') { const c = hexMix(bd, '#8a7a6a', 0.5); const f = fish({ L: 1.3, cy: 0.5, w: 0.24, h: 0.22, c, belly: '#f2ead6', prof: (t) => Math.pow(Math.sin(Math.min(1, 0.22 + t * 0.85) * Math.PI), 0.5) * (1 - t * 0.5), shade: (p, nx, ny, nz, t) => (ny > 0 && Math.sin(p[2] * 18 + p[0] * 10) > 0.8) ? '#3a3230' : null });
            eyesAt(f, 0.1, 0.035); mouthAt(f, 0.03); const a = f.at(0.03); for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2); curl([sd * (0.06 + k * 0.04), a.p[1] - a.h * (0.2 + k * 0.2), a.p[2]], [sd * 0.5, -0.3 - k * 0.2, 0.6], 0.3 - k * 0.04, 0.016, c, [sd * 0.3, -0.2, -0.4]); ball(sd * (0.06 + k * 0.04) + sd * 0.2, a.p[1] - a.h * (0.2 + k * 0.2) - 0.1, a.p[2] + 0.1, 0.02, glw, { emis: true, n: 1 }); }
            for (const sd of [-1, 1]) tube([[sd * 0.24, 0.52, 0.2], [sd * 0.25, 0.5, -0.2], [sd * 0.2, 0.48, -0.5]], [0.025, 0.025, 0.015], glw, { emis: true, cap0: 'round', cap1: 'round' }); pects(f, 0.2, 0.18, c); belowFin(f, 0.6, 0.9, 0.12, c); tailFin(f, 'round', 0.3, c); }

          // ======== VOID ========
          else if (P === 'darkfry') fry(hexMix(bd, '#2a2430', 0.6), { fin: ac, eye: glw, glow: true, h: 0.24, w: 0.16, frown: true, prof: (t) => t < 0.3 ? 1 : Math.max(0.1, 1 - (t - 0.3) * 1.4), dorsal: false, after: (f) => { const a = f.at(0.1); tube([[0, a.p[1] + a.h, a.p[2]], [0, a.p[1] + a.h + 0.18, a.p[2] + 0.06], [0, a.p[1] + a.h + 0.14, a.p[2] + 0.18]], [0.01, 0.008, 0.006], hexMix(bd, '#2a2430', 0.6), { cap0: 'none', cap1: 'none' }); ball(0, a.p[1] + a.h + 0.14, a.p[2] + 0.2, 0.035, glw, { emis: true, n: 2 }); for (let i = 0; i < 4; i++) cone([(i - 1.5) * 0.04, a.p[1] - a.h * 0.3, a.p[2] + 0.02], [0, 1, 0.4], 0.05, 0.012, '#f4f0e6'); } });
          else if (P === 'viperfish' || P === 'abyssgulper') { const big = P === 'abyssgulper', black = hexMix('#1a1620', bd, 0.2);
            if (!big) { const f = fish({ L: 1.2, cy: 0.6, w: 0.12, h: 0.18, c: black, belly: hexMix(black, ac, 0.3) }); eyesAt(f, 0.12, 0.06, { col: glw, glow: true }); const a = f.at(0.05); for (let i = 0; i < 4; i++) { const u = i / 3 - 0.5; cone([u * 0.14, a.p[1] - 0.04, a.p[2] + 0.04], [0, 1, 0.5], 0.24 - Math.abs(u) * 0.1, 0.018, '#f4f0e6'); cone([u * 0.12, a.p[1] + 0.06, a.p[2] + 0.04], [0, -1, 0.4], 0.14, 0.015, '#f4f0e6'); }
              for (let i = 0; i < 8; i++) { const b = f.at(0.15 + i * 0.09); ball(0, b.p[1] - b.h * 0.85, b.p[2], 0.022, glw, { emis: true, n: 1 }); } const d = f.at(0.25); tube([[0, d.p[1] + d.h, d.p[2]], [0, d.p[1] + d.h + 0.3, d.p[2] + 0.1], [0, d.p[1] + d.h + 0.24, d.p[2] + 0.34]], [0.012, 0.01, 0.008], black, { cap0: 'none', cap1: 'none' }); ball(0, d.p[1] + d.h + 0.24, d.p[2] + 0.36, 0.04, glw, { emis: true, n: 2 }); tailFin(f, 'fork', 0.26, black, { edge: ac }); }
            else { B(1, 'head', [0, 0.7, 0.2]); blob(-0.44, 0.24, -0.1, 0.44, 1.2, 0.7, 1, black, { under: '#3a1a2a' }); blob(-0.38, 0.32, 0.3, 0.38, 1.0, 0.74, 1, '#1a0814'); // a mouth bigger than the rest of it
              for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cone([Math.cos(a) * 0.36, 0.66 + Math.sin(a) * 0.32, 0.66], [-Math.cos(a), -Math.sin(a), 0.4], 0.14, 0.025, '#f4f0e6'); }
              look(0.3, 1.06, 0.4, 0.04, { col: glw, glow: true }); bone = 0; const pts = [], rr = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([Math.sin(u * 6) * 0.12, 0.7 + Math.sin(u * 3) * 0.1, -0.1 - u * 1.8]); rr.push(0.3 * (1 - u * 0.95)); } tube(pts, rr, black, { cap0: 'none', cap1: 'none', shade: (p, nx, ny, nz, t) => rgb(Math.floor(t * 12) % 3 === 0 && ny > 0.5 ? ac : black) });
              B(6, 'tailfin', pts[12]); ball(pts[12][0], pts[12][1], pts[12][2], 0.08, glw, { emis: true, n: 2 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cone(pts[12], [Math.cos(a), Math.sin(a), -0.3], 0.14, 0.02, ac, { emis: true }); } bone = 0; } }
          else if (P === 'barreleyefry' || P === 'barreleye') { const big = P === 'barreleye', black = hexMix('#2a2430', bd, 0.3), glass = '#d8f0ff';
            const f = fish({ L: big ? 1.1 : 0.7, cy: 0.6, w: big ? 0.14 : 0.1, h: big ? 0.18 : 0.13, c: black, belly: hexMix(black, '#ffffff', 0.1) });
            const a = f.at(0.12); blob(-0.12, a.p[1] - 0.02, a.p[2] - 0.12, 0.12, a.p[1] + (big ? 0.32 : 0.2), a.p[2] + 0.16, 1, glass); // a transparent head with the eyes inside, looking up
            for (const sd of [-1, 1]) { ball(sd * 0.05, a.p[1] + (big ? 0.16 : 0.1), a.p[2], big ? 0.06 : 0.045, '#3ae87a', { emis: true, n: 2 }); ball(sd * 0.05, a.p[1] + (big ? 0.22 : 0.14), a.p[2], big ? 0.03 : 0.022, '#0a0810', { n: 1 }); }
            for (const sd of [-1, 1]) ball(sd * a.w * 0.9, a.p[1] + 0.02, a.p[2] + 0.12, 0.02, '#16121e', { n: 1 }); mouthAt(f, 0.02);
            pects(f, 0.3, big ? 0.28 : 0.16, hexMix(black, ac, 0.3), { out: 1.1, down: 0.3 }); tailFin(f, 'round', big ? 0.28 : 0.2, hexMix(black, ac, 0.3)); if (big) { dorsal(f, 0.5, 0.7, 0.16, hexMix(black, ac, 0.3)); for (let i = 0; i < 6; i++) { const b = f.at(0.3 + i * 0.1); ball(0, b.p[1] - b.h, b.p[2], 0.02, ac, { emis: true, n: 1 }); } } }
          else if (P === 'ghostshark') { const pale = hexMix(bd, '#c8c0d8', 0.6); const f = fish({ L: 1.2, cy: 0.62, w: 0.18, h: 0.24, c: pale, belly: '#f2ecf4', prof: (t) => Math.pow(Math.sin(Math.min(1, 0.18 + t * 0.9) * Math.PI), 0.5) * Math.pow(1 - t, 1.6) + 0.02 });
            eyesAt(f, 0.1, 0.075, { col: '#3ae8c8', glow: true }); mouthAt(f, 0.03); for (const sd of [-1, 1]) { const b = f.at(0.2); B(sd < 0 ? 7 : 8, 'wing', [sd * b.w, b.p[1], b.p[2]], { side: sd, fold: 0 }); plate([[sd * b.w, b.p[1], b.p[2] + 0.04], [sd * (b.w + 0.6), b.p[1] - 0.04, b.p[2] - 0.2], [sd * (b.w + 0.4), b.p[1] - 0.06, b.p[2] - 0.44], [sd * b.w, b.p[1] - 0.04, b.p[2] - 0.3]], 0.02, pale, { edge: ac }); bone = 0; }
            const d = f.at(0.2); cone([0, d.p[1] + d.h * 0.8, d.p[2]], [0, 1, -0.3], 0.3, 0.03, '#f2ecf4'); dorsal(f, 0.3, 0.9, 0.08, pale, { edge: ac }); B(6, 'tailfin', f.tail); tube([f.tail, [0, f.tail[1], f.tail[2] - 0.6]], [0.02, 0.004], pale, { cap0: 'none', cap1: 'none' }); bone = 0;
            for (let i = 0; i < 5; i++) { const b = f.at(0.15 + i * 0.12); for (const sd of [-1, 1]) tube([[sd * b.w * 0.95, b.p[1] + 0.06, b.p[2]], [sd * b.w * 0.95, b.p[1] - 0.04, b.p[2] - 0.1]], [0.008, 0.008], ac, { emis: true, cap0: 'none', cap1: 'none' }); } }

          // ======== LIGHT ========
          else if (P === 'glimmerfry') fry('#f2e2a0', { fin: '#fff3b0', h: 0.3, w: 0.08, L: 0.5, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.1 + t * 0.95) * Math.PI), 0.35), dh: 0.16, after: (f) => { const a = f.at(0.3); hring(0, a.p[1] + a.h + 0.14, a.p[2], 0.06, 0.012, '#ffd25a', { emis: true }); } });
          else if (P === 'butterflyfish') { const yel = '#f2d23a', white = '#fbfaf6'; const f = fish({ L: 0.9, cy: 0.6, w: 0.1, h: 0.36, c: white, belly: white, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.15 + t * 0.95) * Math.PI), 0.4) * (1 - t * 0.5), shade: (p, nx, ny, nz, t) => t > 0.4 ? yel : (Math.abs(t - 0.2) < 0.03) ? '#20242e' : null });
            const a = f.at(0); tube([[0, a.p[1], a.p[2]], [0, a.p[1] - 0.02, a.p[2] + 0.16]], [0.03, 0.02], white, { cap0: 'none', cap1: 'flat' }); eyesAt(f, 0.2, 0.05); const e = f.at(0.72); for (const sd of [-1, 1]) { ball(sd * e.w * 0.9, e.p[1] + e.h * 0.4, e.p[2], 0.07, '#20242e', { n: 2 }); ball(sd * (e.w * 0.9 + 0.01), e.p[1] + e.h * 0.4, e.p[2], 0.04, '#ffd25a', { emis: true, n: 1 }); } // a false eye near the tail
            dorsal(f, 0.25, 0.9, 0.2, yel, { edge: '#20242e' }); belowFin(f, 0.5, 0.9, 0.18, yel, { edge: '#20242e' }); tailFin(f, 'round', 0.24, yel); hring(0, a.p[1] + 0.5, a.p[2] - 0.3, 0.08, 0.012, '#ffd25a', { emis: true }); }
          else if (P === 'sunfish') { const silver = hexMix(bd, '#c8ccd4', 0.6); const f = fish({ L: 1.1, cy: 0.9, w: 0.2, h: 0.76, c: silver, belly: silver, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.12 + t * 0.95) * Math.PI), 0.35), shade: (p, nx, ny, nz, t) => (Math.sin(p[1] * 14 + p[2] * 8) > 0.9) ? '#fff3b0' : null });
            eyesAt(f, 0.15, 0.08, { col: '#ffd25a' }); mouthAt(f, 0.03); const d = f.at(0.75); plate([[0, d.p[1] + d.h * 0.7, d.p[2] + 0.1], [0, d.p[1] + d.h + 0.6, d.p[2] - 0.2], [0, d.p[1] + d.h * 0.7, d.p[2] - 0.2]], 0.03, silver); plate([[0, d.p[1] - d.h * 0.7, d.p[2] + 0.1], [0, d.p[1] - d.h - 0.6, d.p[2] - 0.2], [0, d.p[1] - d.h * 0.7, d.p[2] - 0.2]], 0.03, silver);
            B(6, 'tailfin', f.tail); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; plate([[0, f.tail[1] + Math.sin(a) * 0.6, f.tail[2] + 0.1], [0, f.tail[1] + Math.sin(a) * 0.7, f.tail[2] - 0.18], [0, f.tail[1] + Math.sin(a + 0.15) * 0.7, f.tail[2] - 0.18]], 0.02, '#ffd25a', { emis: true }); } bone = 0;
            for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cone([0.0, 0.9 + Math.sin(a) * 1.0, 0.1 - 0.4 + Math.cos(a) * 1.0 * 0.0 + (Math.cos(a) * 0.6)], [0, Math.sin(a), Math.cos(a)], i % 2 ? 0.16 : 0.26, 0.04, '#ffd25a', { emis: true }); } hover = 0.2; }
          else if (P === 'goldfish' || P === 'celestialfish') { const big = P === 'celestialfish', gold = '#f2a23a', white = '#fbfaf6';
            const f = fish({ L: 0.7, cy: 0.6, w: 0.2, h: 0.24, c: gold, belly: hexMix(gold, white, 0.4), prof: (t) => Math.pow(Math.sin(Math.min(1, 0.15 + t * 0.95) * Math.PI), 0.4) * (1 - t * 0.6) });
            if (!big) eyesAt(f, 0.15, 0.065); else { const a = f.at(0.14); for (const sd of [-1, 1]) { ball(sd * (a.w * 0.8), a.p[1] + a.h * 0.6, a.p[2], 0.08, '#f2ecf4', { n: 2 }); ball(sd * (a.w * 0.8), a.p[1] + a.h * 0.6 + 0.06, a.p[2] + 0.02, 0.05, '#16121e', { n: 2 }); ball(sd * (a.w * 0.8) - sd * 0.01, a.p[1] + a.h * 0.6 + 0.1, a.p[2] + 0.04, 0.02, '#ffffff', { emis: true, n: 1 }); } for (let i = 0; i < 5; i++) { const q = i / 5 * Math.PI * 2; ball(Math.cos(q) * 0.3, a.p[1] + a.h + 0.3 + Math.sin(q) * 0.1, a.p[2] - 0.1 + Math.sin(q) * 0.2, 0.03, '#fff3b0', { emis: true, n: 1 }); } } // eyes that look forever upward, at the stars
            mouthAt(f, 0.04); pects(f, 0.3, 0.14, gold); if (!big) dorsal(f, 0.3, 0.7, 0.2, gold);
            B(6, 'tailfin', [0, f.tail[1], f.tail[2] + 0.04]); for (let i = 0; i < (big ? 9 : 5); i++) { const a = (i / ((big ? 9 : 5) - 1) - 0.5) * (big ? 2.4 : 1.6), len = big ? 0.8 : 0.4; plate([[0, f.tail[1], f.tail[2] + 0.04], [Math.sin(a) * 0.2, f.tail[1] + Math.sin(a) * len * 0.6, f.tail[2] - len], [Math.sin(a + 0.12) * 0.2, f.tail[1] + Math.sin(a + 0.12) * len * 0.6 - 0.08, f.tail[2] - len * 0.9]], 0.012, i % 2 ? gold : (big ? '#fff3b0' : white), { emis: big && i % 2 === 0 }); } bone = 0; }
          else if (P === 'moonfish') { const silver = '#d8dce4', red = '#e8503a'; const f = fish({ L: 1.0, cy: 0.7, w: 0.2, h: 0.5, c: silver, belly: silver, prof: (t) => Math.pow(Math.sin(Math.min(1, 0.12 + t * 0.95) * Math.PI), 0.4) * (1 - t * 0.6), shade: (p, nx, ny, nz, t) => (Math.sin(p[1] * 22) * Math.sin(p[2] * 22) > 0.85) ? '#fbfaf6' : null });
            eyesAt(f, 0.12, 0.07, { col: '#ffd25a' }); mouthAt(f, 0.03); dorsal(f, 0.2, 0.75, 0.42, red, { shape: (u) => u < 0.2 ? u / 0.2 : 1 - (u - 0.2) * 0.9 }); belowFin(f, 0.5, 0.8, 0.2, red); pects(f, 0.3, 0.26, red, { out: 0.6, down: 0 }); tailFin(f, 'lunate', 0.36, red);
            const a = f.at(0.42); const pts = []; for (let i = 0; i <= 10; i++) { const q = Math.PI * 0.2 + i / 10 * Math.PI * 1.2; pts.push([0, a.p[1] + Math.sin(q) * 0.22, a.p[2] + Math.cos(q) * 0.22]); } for (const sd of [-1, 1]) tube(pts.map(p => [sd * (a.w * 0.98), p[1], p[2]]), pts.map((_, i) => 0.012 + 0.03 * Math.sin(i / 10 * Math.PI)), '#fff3c0', { emis: true, cap0: 'round', cap1: 'round' }); }
          /* the plain fish wear their element on their flanks and back: a shark that is only a shark gets surf breaking off its fin, a char gets rime, and so on */
          if (lastFish && ['minnow', 'reefshark', 'megalodon', 'charfry', 'arcticchar', 'narwhal', 'neontetra', 'viperfish', 'butterflyfish'].includes(P)) { const f = lastFish, el = dominant(sp.elem || [], 1)[0] || 'Tide'; bone = 0;
            for (let i = 0; i < 6; i++) { const t = 0.22 + i * 0.1, a = f.at(t), p = a.p, k = Math.max(0.05, a.h * 0.55), y = p[1] + a.h * 0.9, odd = i % 2;
              if (el === 'Flame') cone([0, y, p[2]], [0, 1, -0.5], k * (1.6 + odd), k * 0.4, odd ? '#ffd25a' : '#ff7a2a', { emis: true });
              else if (el === 'Tide') { for (const sd of [-1, 1]) { curl([sd * a.w * 0.95, p[1] + a.h * 0.2, p[2]], [sd * 0.6, 0.6, -0.6], k * 1.8, k * 0.28, '#eaf8ff', [sd * -0.6, 0.6, -0.6]); if (odd) ball(sd * (a.w + k * 1.3), p[1] + a.h * 0.8, p[2] - k, k * 0.28, '#bfe8ff', { emis: true }); } } /* curls of surf peel off its sides */
              else if (el === 'Bloom') { plate([[0, y - k * 0.2, p[2] + k * 0.5], [0, y + k * 1.6, p[2] - k * 0.3], [0, y - k * 0.2, p[2] - k * 0.9]], 0.014, odd ? '#7ad04a' : '#4a9a3a'); if (odd) ball(0, y + k * 1.5, p[2] - k * 0.3, k * 0.4, '#ff9ac8'); }
              else if (el === 'Stone') blob(-k * 0.8, y - k * 0.5, p[2] - k * 0.7, k * 0.8, y + k * (0.5 + odd * 0.5), p[2] + k * 0.7, 0.25, odd ? '#8a8078' : '#a89a8a', { n: 2 });
              else if (el === 'Gale') for (const sd of [-1, 1]) ball(sd * (a.w + k * 0.4), p[1] + a.h * 0.5, p[2], k * 0.7, '#ffffff');
              else if (el === 'Frost') cone([0, y, p[2]], [(odd ? 0.3 : -0.3), 1, -0.4], k * (1.8 + odd * 0.8), k * 0.4, '#8fe6ff', { emis: true });
              else if (el === 'Spark') plate([[0, y - k * 0.2, p[2] + k * 0.3], [k * 0.5, y + k * 0.9, p[2]], [-k * 0.1, y + k * 0.8, p[2]], [k * 0.5, y + k * (1.9 + odd * 0.6), p[2] - k * 0.4], [-k * 0.5, y + k * 0.7, p[2] - k * 0.2], [k * 0.05, y + k * 0.8, p[2] - k * 0.2]], 0.014, '#ffe65a', { emis: true });
              else if (el === 'Void') curl([0, y, p[2]], [(odd ? 0.5 : -0.5), 1, -0.4], k * 2.2, k * 0.3, '#a65cff', [(odd ? -0.8 : 0.8), 0.2, -0.4], { emis: true });
              else if (el === 'Light') { if (odd) hring(0, y + k * 1.1, p[2], k * 0.8, k * 0.12, '#ffe9a0', { emis: true }); else ball(0, y + k * 0.3, p[2], k * 0.35, '#fff6c8', { emis: true }); } } }
          break;
        }
        hover = 0.15; sway = { amp: 0.05 * s, freq: 4 / s, speed: 7, from: 0.35 * s };
        blob(-0.21, 0.22, -0.52, 0.21, 0.78, 0.5, 1, C.body, { under: C.belly, tap: [1, 0.95], split: -0.2 });
        markings(-0.21, 0.22, -0.52, 0.21, 0.78, 0.5);
        eyes(0.17, 0.56, 0.32, f.bigEyes ? 0.09 : 0.07); plate([[-0.06, 0.4, 0.5], [0.06, 0.4, 0.5], [0.04, 0.35, 0.5], [-0.04, 0.35, 0.5]], 0.012, C.dark);
        B(6, 'tailfin', [0, 0.5, -0.5]); plate([[0, 0.42, -0.5], [0, 0.58, -0.5], [0, 0.95, -0.95], [0, 0.6, -0.8], [0, 0.5, -0.78], [0, 0.4, -0.8], [0, 0.08, -0.95]], 0.03, C.accent, { edge: C.dark }); bone = 0;
        plate([[0, 0.72, 0.15], [0, 1.05, -0.05], [0, 1.0, -0.35], [0, 0.78, -0.4]], 0.03, C.accent, { edge: C.dark }); // dorsal
        for (const sd of [-1, 1]) plate([[sd * 0.18, 0.4, 0.1], [sd * 0.5, 0.36, -0.05], [sd * 0.52, 0.3, -0.25], [sd * 0.2, 0.36, -0.15]], 0.025, C.accent, { edge: C.dark });
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.12, 0.74, 0.38], [sd * 0.2, 1, 0.2], 0.24, 0.04, C.accent, [sd * 0.2, 0, -0.3]);
        if (f.spikes) for (let i = 0; i < 3; i++) cone([0, 0.76, 0.3 - i * 0.28], [0, 1, 0], 0.17, 0.04, C.dark);
        legLen = 0.5; break;
      }
      case 'raptor': { // a lean hunter: horizontal body, long balancing tail, big back legs, tiny arms, a jaw that opens
        blob(-0.3, 0.72, -0.62, 0.3, 1.3, 0.5, 0.9, C.body, { under: C.belly, bulge: 0.05, split: -0.05 }); blob(-0.33, 0.68, -0.68, 0.33, 1.36, -0.12, 1, C.body, { under: C.belly });
        markings(-0.3, 0.72, -0.62, 0.3, 1.3, 0.5);
        tube([[0, 1.1, 0.4], [0, 1.28, 0.58], [0, 1.34, 0.72]], [0.2, 0.18, 0.16], C.body, { cap0: 'none', cap1: 'none' });
        B(1, 'head', [0, 1.25, 0.6]);
        blob(-0.25, 1.1, 0.6, 0.25, 1.55, 1.1, 0.72, C.body); blob(-0.2, 1.12, 1.05, 0.2, 1.42, 1.48, 0.55, C.body, { under: C.belly, split: -0.3 });
        eyes(0.21, 1.4, 0.92, f.bigEyes ? 0.085 : 0.065, { brow: C.dark }); for (const sd of [-1, 1]) ball(sd * 0.09, 1.34, 1.46, 0.025, C.dark, { n: 2 });
        for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) cone([sd * 0.16, 1.13, 1.08 + i * 0.1], [sd * 0.05, -1, 0.05], 0.08, 0.024, '#f4f0e0', { segs: 4 });
        B(9, 'jaw', [0, 1.14, 0.95]); blob(-0.18, 1.0, 0.92, 0.18, 1.14, 1.44, 0.5, C.belly, { n: 2 }); for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) cone([sd * 0.13, 1.13, 1.1 + i * 0.11], [sd * 0.05, 1, 0.05], 0.07, 0.022, '#f4f0e0', { segs: 4 });
        if (f.crest) plate([[0, 1.5, 0.7], [0, 1.8, 0.62], [0, 1.78, 0.9], [0, 1.54, 1.0]], 0.04, C.accent);
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.15, 1.5, 0.75], [sd * 0.3, 1, -0.3], 0.3, 0.05, C.accent, [sd * 0.3, -0.2, -0.4]);
        bone = 0;
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.27, 1.0, 0.28], { phase: sd < 0 ? 0 : Math.PI, side: sd, amp: 0.2 }); tube([[sd * 0.26, 1.0, 0.28], [sd * 0.32, 0.86, 0.42], [sd * 0.36, 0.76, 0.52]], [0.05, 0.045, 0.035], C.body, { cap0: 'none', cap1: 'round', segs: 6 }); }
        legLen = 0.85;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.28, 0.95, -0.22], { phase: sd < 0 ? 0 : Math.PI, len: 0.9 }); blob(sd * 0.28 - 0.16, 0.52, -0.5, sd * 0.28 + 0.16, 1.05, -0.02, 1, C.body); tube([[sd * 0.3, 0.6, -0.25], [sd * 0.31, 0.32, -0.12], [sd * 0.31, 0.1, -0.02]], [0.12, 0.1, 0.09], C.dark, { cap0: 'none', cap1: 'none' }); blob(sd * 0.31 - 0.14, 0, -0.16, sd * 0.31 + 0.14, 0.12, 0.3, 0.5, C.dark, { n: 2 }); for (const tz of [-1, 0, 1]) cone([sd * 0.31 + tz * 0.09, 0.05, 0.28], [tz * 0.3, -0.1, 1], 0.14, 0.03, '#e8e4d8', { segs: 4 }); }
        bone = 0;
        B(6, 'tail', [0, 1.05, -0.62]); tube([[0, 1.05, -0.6], [0, 1.08, -1.1], [0, 1.08, -1.6], [0, 1.02, -2.05], [0, 0.98, -2.35]], [0.2, 0.16, 0.11, 0.06, 0.0005], C.body, { cap0: 'none', cap1: 'none', shade: (p, nx, ny, nz, t) => U.hexToRgb(ny < -0.4 ? C.belly : (f.stripes && Math.floor(t * 8) % 2) ? C.dark : C.body) }); bone = 0;
        if (f.spikes) spine(1.32, -0.6, 0.4, 5, 0.06);
        if (f.wings) wings(0.3, 1.15, -0.2, 1.0);
        break;
      }
      case 'longneck': { // a tall browser: barrel body, pillar legs, a long neck and a small head high up
        blob(-0.5, 0.62, -0.85, 0.5, 1.52, 0.75, 0.9, C.body, { under: C.belly, bulge: 0.04 });
        markings(-0.5, 0.62, -0.85, 0.5, 1.52, 0.75);
        legLen = 0.7;
        const legs = [[-0.3, 0.45, 2, 0], [0.3, 0.45, 3, Math.PI], [-0.3, -0.55, 4, Math.PI], [0.3, -0.55, 5, 0]];
        for (const [lx, lz, bi, ph] of legs) { B(bi, 'leg', [lx, 0.75, lz], { phase: ph, len: 0.7, amp: 0.4 }); tube([[lx, 0.8, lz], [lx, 0.4, lz], [lx, 0.08, lz]], [0.16, 0.14, 0.14], C.body, { cap0: 'none', cap1: 'none' }); blob(lx - 0.17, 0, lz - 0.16, lx + 0.17, 0.1, lz + 0.18, 0.5, C.dark, { n: 2 }); }
        bone = 0;
        B(1, 'head', [0, 1.3, 0.6]);
        tube([[0, 1.25, 0.55], [0, 1.75, 0.9], [0, 2.3, 1.08], [0, 2.75, 1.12]], [0.24, 0.19, 0.15, 0.13], C.body, { cap0: 'none', cap1: 'none', shade: (p, nx, ny, nz) => ny < -0.4 ? U.hexToRgb(C.belly) : null });
        blob(-0.17, 2.66, 1.0, 0.17, 2.96, 1.5, 0.75, C.body, { under: C.belly, split: -0.3 }); eyes(0.14, 2.86, 1.22, 0.055);
        if (f.crest) plate([[0, 2.95, 1.05], [0, 3.15, 0.95], [0, 3.12, 1.2], [0, 2.97, 1.28]], 0.035, C.accent);
        bone = 0;
        B(6, 'tail', [0, 1.15, -0.85]); tube([[0, 1.15, -0.8], [0, 1.2, -1.4], [0, 1.15, -2.0], [0, 1.05, -2.5], [0, 1.0, -2.75]], [0.22, 0.17, 0.11, 0.06, 0.0005], C.body, { cap0: 'none', cap1: 'none', shade: (p, nx, ny) => ny < -0.4 ? U.hexToRgb(C.belly) : null }); bone = 0;
        if (f.spikes) spine(1.5, -0.8, 0.6, 7, 0.06);
        if (f.wings) wings(0.45, 1.3, -0.1, 1.1);
        break;
      }
      case 'horned': { // a low tank: wide body, a bony frill behind the head and horns on the brow
        blob(-0.5, 0.42, -0.75, 0.5, 1.12, 0.55, 0.85, C.body, { under: C.belly, bulge: 0.05 });
        markings(-0.5, 0.42, -0.75, 0.5, 1.12, 0.55);
        legLen = 0.5;
        const legs = [[-0.33, 0.35, 2, 0], [0.33, 0.35, 3, Math.PI], [-0.33, -0.5, 4, Math.PI], [0.33, -0.5, 5, 0]];
        for (const [lx, lz, bi, ph] of legs) { B(bi, 'leg', [lx, 0.6, lz], { phase: ph, len: 0.5, amp: 0.45 }); tube([[lx, 0.62, lz], [lx, 0.3, lz], [lx, 0.08, lz]], [0.14, 0.12, 0.12], C.body, { cap0: 'none', cap1: 'none' }); blob(lx - 0.15, 0, lz - 0.14, lx + 0.15, 0.1, lz + 0.16, 0.5, C.dark, { n: 2 }); }
        bone = 0;
        B(1, 'head', [0, 0.85, 0.5]);
        blob(-0.34, 0.58, 0.5, 0.34, 1.16, 1.15, 0.7, C.body, { under: C.belly, split: -0.3 }); blob(-0.18, 0.62, 1.1, 0.18, 0.92, 1.42, 0.5, C.dark, { n: 3 });
        eyes(0.3, 0.95, 0.95, 0.065, { brow: C.dark });
        plate([[-0.6, 0.78, 0.4], [-0.66, 1.1, 0.36], [-0.55, 1.45, 0.3], [-0.3, 1.68, 0.26], [0, 1.74, 0.24], [0.3, 1.68, 0.26], [0.55, 1.45, 0.3], [0.66, 1.1, 0.36], [0.6, 0.78, 0.4]], 0.1, C.accent, { edge: C.dark }); // the frill
        if (f.spikes) for (let i = 0; i < 5; i++) { const a = Math.PI * (0.15 + i * 0.175); cone([Math.cos(a) * 0.62, 0.78 + Math.sin(a) * 0.9, 0.3], [Math.cos(a), Math.sin(a), -0.1], 0.18, 0.05, C.belly); }
        for (const sd of [-1, 1]) curl([sd * 0.22, 1.1, 0.95], [sd * 0.25, 0.7, 1], 0.45, 0.065, C.belly, [sd * 0.1, 0.3, 0]); curl([0, 0.98, 1.3], [0, 0.7, 1], 0.3, 0.06, C.belly, [0, 0.3, 0]);
        bone = 0;
        B(6, 'tail', [0, 0.7, -0.75]); tube([[0, 0.7, -0.7], [0, 0.72, -1.0], [0, 0.66, -1.25], [0, 0.6, -1.4]], [0.14, 0.1, 0.06, 0.0005], C.body, { cap0: 'none', cap1: 'none' }); bone = 0;
        if (f.wings) wings(0.45, 1.0, -0.2, 1.0);
        break;
      }
      case 'human': { /* the folk of Stratakin. Not humans, and not elves: a people of the layered world, and it shows on them. Three things mark them out:
           ears that grow in three stacked fins like shelves of rock, great eyes with a cut-gem pupil over two short bands of light on each cheek,
           and hair in bold clumps with one bright lock. Built like a hero in a comic: small waist, big forearms, big hands, big boots. */
        kind = 'human';
        const skin = C.belly, cloth = C.body, dark = C.dark, hair = sp.hair || hexMix(C.dark, '#2a1a10', 0.5), skin2 = hexMix(skin, '#c8604a', 0.22), trim = C.accent, glowc = hexMix(C.accent, '#ffffff', 0.35);
        /* builds: the folk are not one body in different clothes. A man is broad in the chest, a woman narrower with a longer, fuller skirt, a stout one carries a belly, a slim one is narrow all the way up */
        const bld = sp.build || 'man', BM = ({ man: [1, 1, 1, 0.5], woman: [1.16, 0.86, 0.9, 0.38], stout: [1.06, 1.34, 1.1, 0.5], slim: [0.9, 0.88, 0.9, 0.5] })[bld] || [1, 1, 1, 0.5], hemY = BM[3];
        tube([[0, hemY, 0], [0, hemY + 0.1, 0], [0, 0.74, 0], [0, 0.9, 0], [0, 1.08, 0], [0, 1.22, 0], [0, 1.28, 0]], [[0.31 * BM[0], 0.225 * BM[0]], [0.285 * BM[0], 0.205 * BM[0]], [0.255 * BM[1], 0.18 * BM[1]], [0.24 * BM[1], 0.165 * BM[1]], [0.315 * BM[2], 0.195 * BM[2]], [0.325 * BM[2], 0.195 * BM[2]], [0.26, 0.16]], cloth, { cap0: 'flat', cap1: 'round', segs: 16 }); hring(0, hemY + 0.015, 0, 0.3 * BM[0], 0.018, trim); /* one line from hem to shoulder */
        ring(0, 0.67, 0, 0.3, 0.19, 0.03, dark); blob(-0.1, 0.6, 0.12, 0.1, 0.74, 0.24, 0.5, hexMix(C.accent, '#000000', 0.15), { n: 2 }); // belt, and the buckle on the front only
        plate([[-0.09, 1.25, 0.172], [0.09, 1.25, 0.172], [0, 1.1, 0.198]], 0.014, trim); /* a collar cut in a V */
        tube([[0, 1.18, 0], [0, 1.36, 0]], [0.085, 0.08], skin, { cap0: 'none', cap1: 'none', segs: 6 });
        B(1, 'head', [0, 1.3, 0]);
        blob(-0.27, 1.28, -0.28, 0.27, 1.88, 0.28, 0.92, skin, { n: 5, tap: [0.82, 1.0] }); // the head: a soft chin, a wide crown
        if (!sp.bald) { const hv = sp.hairVar != null ? sp.hairVar : bld === 'woman' ? 3 : 0; blob(-0.29, 1.56, -0.31, 0.29, 1.92, 0.19, 0.9, hair, { n: 4, tap: [0.98, 0.92] });
          /* four heads of hair: spiked, swept to one side, a round bowl, and long. All keep the one bright lock */
          const FR = hv === 1 ? [[-0.2, 0.07, hair, 0.1], [-0.09, 0.07, hair, 0.1], [0.02, 0.065, glowc, 0.1], [0.12, 0.07, hair, 0.09], [0.21, 0.05, hair, 0.06]] : hv === 2 ? [[-0.21, 0.05, hair, 0], [-0.14, 0.05, hair, 0], [-0.07, 0.05, hair, 0], [0, 0.05, glowc, 0], [0.07, 0.05, hair, 0], [0.14, 0.05, hair, 0], [0.21, 0.05, hair, 0]] : hv === 3 ? [[-0.18, 0.08, hair, -0.07], [-0.05, 0.07, hair, -0.05], [0.06, 0.06, glowc, 0.05], [0.18, 0.08, hair, 0.07]] : [[-0.19, 0.075, hair, -0.03], [-0.07, 0.07, hair, -0.02], [0.03, 0.06, glowc, 0.03], [0.14, 0.08, hair, 0.05], [0.22, 0.05, hair, 0.03]];
          { const t0 = parts.length; for (const [x, w, c, ln] of FR) plate([[x - w, 1.83, 0.185], [x + w, 1.83, 0.185], [x + ln, hv === 2 ? 1.74 : 1.71, 0.272]], 0.03, c, c === glowc ? { emis: true } : undefined); for (let i = t0; i < parts.length; i++) parts[i].tag = 'fringe'; }
          { const t0 = parts.length;
            if (hv === 0) for (const [x, z, dx, dz, l] of [[-0.14, -0.1, -0.5, -0.5, 0.2], [0.14, -0.1, 0.5, -0.5, 0.2], [0, -0.2, 0, -1, 0.24], [0, 0.02, 0.15, -0.2, 0.16]]) cone([x, 1.84, z], [dx, 0.8, dz], l, 0.085, hair, { segs: 6 });
            else if (hv === 1) for (const [x, z, l] of [[-0.1, 0.02, 0.2], [0.02, -0.08, 0.24], [0.12, -0.18, 0.22], [-0.02, -0.22, 0.2]]) cone([x, 1.85, z], [1, 0.45, -0.3], l, 0.09, hair, { segs: 6 });
            else if (hv === 2) blob(-0.31, 1.66, -0.33, 0.31, 1.95, 0.24, 1, hair, { n: 4 });
            for (let i = t0; i < parts.length; i++) parts[i].tag = 'hairtop'; }
          if (hv === 3) { blob(-0.27, 1.02, -0.36, 0.27, 1.72, -0.12, 0.75, hair, { n: 3, tap: [0.8, 1] }); for (const sd of [-1, 1]) tube([[sd * 0.27, 1.74, -0.06], [sd * 0.31, 1.42, -0.08], [sd * 0.29, 1.1, -0.06]], [0.085, 0.085, 0.05], hair, { segs: 6, cap0: 'none', cap1: 'round' }); blob(-0.3, 1.7, -0.32, 0.3, 1.95, 0.2, 1, hair, { n: 4 }); } } /* long: it falls down the back and in front of the shoulders */
        LOOK(0.1, 1.57, 0.19, 0.068, { col: C.eye === '#222222' ? null : C.eye, pupil: 'diamond' });
        if (bld === 'woman') for (const sd of [-1, 1]) for (const a of [0, 1]) cone([sd * 0.168, 1.615 + a * 0.02, 0.232], [sd * 1, 0.5 + a * 0.5, 0.1], 0.045, 0.008, '#17111f', { segs: 4 }); /* lashes at the corner of the eye */
        for (const sd of [-1, 1]) { tube([[sd * 0.035, 1.692, 0.268], [sd * 0.11, 1.708, 0.255], [sd * 0.185, 1.685, 0.22]], [0.008, 0.013, 0.005], hair, { cap0: 'round', cap1: 'round', segs: 5 }); /* a brow with a lift to it */
          for (const [y, w, z] of [[1.455, 0.036, 0.18], [1.42, 0.024, 0.178]]) blob(sd * 0.15 - w, y - 0.013, z, sd * 0.15 + w, y + 0.013, z + 0.022, 0.9, glowc, { emis: true, n: 2 }); } /* two bands of light under each eye, like strata in a cliff */
        ball(0, 1.475, 0.268, 0.024, skin2, { n: 2 }); // a small nose
        tube([[-0.05, 1.402, 0.245], [0, 1.385, 0.262], [0.05, 1.402, 0.245]], [0.008, 0.012, 0.008], hexMix(skin, '#5a1a1a', 0.6), { cap0: 'round', cap1: 'round', segs: 5 });
        B(13, 'mouth', [0, 1.39, 0.255]); blob(-0.042, 1.352, 0.236, 0.042, 1.404, 0.27, 1, '#3a1016', { n: 2 }); blob(-0.024, 1.354, 0.25, 0.024, 1.372, 0.272, 1, '#d0506a', { n: 1 }); bone = 1; /* the open mouth, and the tongue in it: shut to nothing until they speak */
        for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'ear', [sd * 0.27, 1.6, 0], { side: sd, phase: sd });
          for (let i = 0; i < 3; i++) { const k2 = 1 - i * 0.24, y = 1.69 - i * 0.085; const t0 = parts.length; plate([[sd * 0.245, y + 0.035, 0.05], [sd * (0.3 + 0.13 * k2), y + 0.07, -0.01], [sd * (0.29 + 0.2 * k2), y + 0.05, -0.1 - 0.08 * k2], [sd * (0.27 + 0.08 * k2), y - 0.02, -0.12 * k2 - 0.02], [sd * 0.25, y - 0.035, -0.02]], 0.028, skin, { edge: i === 0 ? glowc : skin2 }); for (let q = t0; q < parts.length; q++) parts[q].tag = 'ear'; } } /* three fins, each smaller than the one above */
        B(1, 'head', [0, 1.3, 0]); bone = 0;
        for (const sd of [-1, 1]) { B(sd < 0 ? 2 : 3, 'arm', [sd * 0.34, 1.18, 0], { phase: sd < 0 ? 0 : Math.PI, side: sd });
          ball(sd * 0.335, 1.2, 0, 0.125, cloth, { n: 3 }); hring(sd * 0.36, 1.1, 0, 0.1, 0.014, trim); /* a round shoulder with a band of trim */
          tube([[sd * 0.32, 1.2, 0], [sd * 0.41, 0.9, 0.0]], [0.1, 0.075], cloth, { cap0: 'round', cap1: 'none', segs: 8 });
          tube([[sd * 0.41, 0.9, 0.0], [sd * 0.435, 0.76, 0.03], [sd * 0.45, 0.62, 0.05]], [0.07, 0.098, 0.088], hexMix(dark, cloth, 0.25), { cap0: 'round', cap1: 'none', segs: 8 }); hring(sd * 0.45, 0.64, 0.05, 0.09, 0.014, trim); /* a bracer that swells toward the wrist */
          ball(sd * 0.45, 0.55, 0.06, 0.105, skin, { n: 3 }); ball(sd * 0.385, 0.56, 0.125, 0.048, skin, { n: 2 }); for (const a of [-1, 0, 1]) ball(sd * 0.45 + a * 0.05, 0.475, 0.085, 0.04, skin, { n: 2 }); } /* a big hand: a thumb and three knuckles */
        legLen = 0.6;
        for (const sd of [-1, 1]) { B(sd < 0 ? 4 : 5, 'leg', [sd * 0.15, 0.62, 0], { phase: sd < 0 ? 0 : Math.PI, len: 0.6, amp: 0.5 }); tube([[sd * 0.15, 0.64, 0], [sd * 0.16, 0.35, 0]], [0.125, 0.105], dark, { cap0: 'none', cap1: 'round', segs: 8 }); B(sd < 0 ? 6 : 9, 'shin', [sd * 0.16, 0.35, 0], { leg: sd < 0 ? 4 : 5 });
          tube([[sd * 0.16, 0.37, 0], [sd * 0.16, 0.12, 0.01]], [0.105, 0.125], hexMix(dark, '#000000', 0.3), { cap0: 'round', cap1: 'none', segs: 8 }); hring(sd * 0.16, 0.33, 0, 0.125, 0.022, trim); /* the boot's cuff, turned over */
          blob(sd * 0.16 - 0.135, 0, -0.12, sd * 0.16 + 0.135, 0.17, 0.27, 0.6, hexMix(dark, '#000000', 0.3), { n: 3 }); blob(sd * 0.16 - 0.11, 0.0, 0.14, sd * 0.16 + 0.11, 0.1, 0.29, 0.8, hexMix(dark, '#ffffff', 0.12), { n: 2 }); } /* a big boot with a toe-cap */
        bone = 0; break;
      }
      default: {
        if (form.plan && FLT.has(form.plan)) {
          // Floaters with bodies of their own: things that drift (seeds, lanterns, kites, snowflakes, moons) grown into creatures.
          const P = form.plan, dk = C.dark, bl = C.belly, bd = C.body, ac = C.accent, glw = hexMix(C.accent, '#ffffff', 0.3);
          flyer = true; hover = 0.25; legLen = 0.4;
          const look = (ex, ey, ez, er, o = {}) => LOOK(ex, ey, ez, er, o, false); const lookOld = (ex, ey, ez, er, o = {}) => { for (const sd of [-1, 1]) { ball(sd * ex, ey, ez, er, '#16121e', { n: 3 }); ball(sd * (ex + er * 0.04), ey - er * 0.12, ez + er * 0.5, er * 0.62, o.col || C.eye, { emis: !!o.glow, n: 3 });
            ball(sd * (ex + er * 0.05), ey - er * 0.1, ez + er * 0.78, er * 0.3, '#0a0810', { n: 2 }); ball(sd * (ex - er * 0.22), ey + er * 0.34, ez + er * 0.82, er * 0.3, '#ffffff', { emis: true, n: 2 });
            if (o.brow) blob(sd * ex - er * 1.2, ey + er * 0.8, ez - er * 0.5, sd * ex + er * 1.1, ey + er * 1.2, ez + er * 0.9, 0.5, o.brow, { n: 2 }); } };
          const smile = (y, z, w, c) => tube([[-w, y + w * 0.4, z - 0.01], [0, y, z], [w, y + w * 0.4, z - 0.01]], [0.014, 0.014, 0.014], c || dk, { cap0: 'round', cap1: 'round' });
          const spin = (p, speed) => B(6, 'spin', p, { speed: speed || 1.2 });
          const orbit = (cx, cy, cz, R, n, fn) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; fn(cx + Math.cos(a) * R, cy + Math.sin(a * 2) * R * 0.15, cz + Math.sin(a) * R, a, i); } };
          const star = (cx, cy, cz, R, r, n, c, o = {}) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, cz]); } for (let i = 0; i < n * 2; i++) plate([[cx, cy, cz + (o.t || 0.06)], pts[i], pts[(i + 1) % (n * 2)]], 0.02, c, { emis: !!o.emis }); for (let i = 0; i < n * 2; i++) plate([[cx, cy, cz - (o.t || 0.06)], pts[(i + 1) % (n * 2)], pts[i]], 0.02, c, { emis: !!o.emis }); };
          const flake = (cx, cy, cz, R, c, o = {}) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, d = [Math.cos(a), Math.sin(a)]; tube([[cx, cy, cz], [cx + d[0] * R, cy + d[1] * R, cz]], [R * 0.07, R * 0.04], c, { cap0: 'round', cap1: 'round', emis: !!o.emis });
            for (const u of [0.45, 0.72]) for (const sd of [-1, 1]) { const b0 = [cx + d[0] * R * u, cy + d[1] * R * u, cz], a2 = a + sd * 0.8; tube([b0, [b0[0] + Math.cos(a2) * R * 0.28 * (1.1 - u), b0[1] + Math.sin(a2) * R * 0.28 * (1.1 - u), cz]], [R * 0.04, R * 0.025], c, { cap0: 'round', cap1: 'round', emis: !!o.emis }); } } };

          // ======== FLAME ========
          if (P === 'emberspark' || P === 'firewisp' || P === 'wisplord') { const k = P === 'emberspark' ? 0 : P === 'firewisp' ? 1 : 2, R = [0.26, 0.32, 0.4][k], cy = [0.7, 0.9, 1.1][k];
            ball(0, cy, 0, R * 0.55, '#ffd25a', { emis: true, n: 2 }); blob(-R, cy - R, -R, R, cy + R * (1.6 + 0.4 * k), R, 1, '#ff8a2a', { tap: [1, 0.15], emis: true });
            for (let i = 0; i < 3 + 2 * k; i++) { const a = (i / (2 + 2 * k) - 0.5) * 2; cone([Math.sin(a) * R * 0.6, cy + R * 0.6, -0.04], [Math.sin(a) * 0.6, 1, -0.2], R * (1.2 + (i % 2) * 0.4), R * 0.25, i % 2 ? '#ffd25a' : '#ff6a2a', { emis: true }); }
            look(R * 0.36, cy + R * 0.1, R * 0.82, R * 0.2, { col: '#2a1210' }); smile(cy - R * 0.32, R * 0.92, R * 0.18, '#7a2a10');
            if (k >= 1) { spin([0, cy, 0], 0.8); orbit(0, cy, 0, R * 1.8, 3 + k, (x, y, z) => { ball(x, y, z, R * 0.18, '#ffd25a', { emis: true, n: 2 }); cone([x, y, z], [0, 1, 0], R * 0.4, R * 0.12, '#ff8a2a', { emis: true }); }); bone = 0; }
            if (k === 2) { tube([[0, cy - R * 1.1, 0], [0, cy - R * 1.6, 0]], [0.03, 0.03], '#3a3230', { cap0: 'none', cap1: 'none' }); hring(0, cy - R * 1.0, 0, R * 1.1, 0.03, '#3a3230'); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; tube([[Math.cos(a) * R * 1.1, cy - R * 1.0, Math.sin(a) * R * 1.1], [0, cy + R * 2.6, 0]], [0.015, 0.015], '#3a3230', { cap0: 'none', cap1: 'none' }); } ball(0, cy + R * 2.7, 0, 0.06, '#3a3230', { n: 2 }); } // the lord burns inside a cage of iron, like a lantern
          } else if (P === 'skylantern' || P === 'dragonlantern') { const big = P === 'dragonlantern', red = '#d8302a', paper = '#f2c87a', cy = big ? 1.0 : 0.8;
            if (!big) { blob(-0.3, cy - 0.3, -0.3, 0.3, cy + 0.4, 0.3, 0.5, paper, { tap: [0.8, 1] }); ball(0, cy - 0.1, 0, 0.14, '#ffd25a', { emis: true, n: 2 }); hring(0, cy - 0.3, 0, 0.24, 0.02, '#8a6a42'); look(0.11, cy + 0.08, 0.3, 0.06); smile(cy - 0.08, 0.31, 0.05, '#8a3a1a'); }
            else { for (let i = 0; i < 3; i++) { const y = cy - 0.4 + i * 0.5; blob(-0.34 + i * 0.03, y - 0.22, -0.34 + i * 0.03, 0.34 - i * 0.03, y + 0.22, 0.34 - i * 0.03, 1, red); hring(0, y - 0.22, 0, 0.26, 0.025, '#e2b84a'); hring(0, y + 0.22, 0, 0.26, 0.025, '#e2b84a'); ball(0, y, 0, 0.12, '#ffd25a', { emis: true, n: 2 }); }
              B(1, 'head', [0, cy + 0.9, 0.1]); blob(-0.3, cy + 0.66, -0.06, 0.3, cy + 1.06, 0.5, 0.8, red, { under: '#e2b84a' }); for (const sd of [-1, 1]) { curl([sd * 0.18, cy + 1.04, 0.1], [sd * 0.3, 1, -0.6], 0.4, 0.05, '#e2b84a', [0, 0, -0.5]); tube([[sd * 0.1, cy + 0.74, 0.46], [sd * 0.4, cy + 0.6, 0.5], [sd * 0.6, cy + 0.4, 0.4]], [0.014, 0.01, 0.006], '#e2b84a', { cap0: 'none', cap1: 'none' }); }
              look(0.14, cy + 0.94, 0.4, 0.07, { brow: '#7a1a10' }); for (let i = 0; i < 5; i++) cone([(i - 2) * 0.06, cy + 0.72, 0.5], [0, -1, 0.2], 0.06, 0.018, '#f4f0e6'); bone = 0;
              for (let i = 0; i < 8; i++) tube([[(i % 2 ? 0.1 : -0.1), cy - 0.62, 0], [(i - 3.5) * 0.06, cy - 1.0 - (i % 3) * 0.08, 0.02]], [0.012, 0.008], '#e2b84a', { cap0: 'none', cap1: 'round' }); }
          } else if (P === 'comet') { ball(0, 1.0, 0.2, 0.3, '#8a7a72', { n: 3 }); for (let i = 0; i < 5; i++) { const a = i * 1.3; blob(Math.cos(a) * 0.22 - 0.06, 1.0 + Math.sin(a) * 0.22 - 0.05, 0.24, Math.cos(a) * 0.22 + 0.06, 1.0 + Math.sin(a) * 0.22 + 0.05, 0.42, 0.5, '#5a4a44', { n: 1 }); }
            for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.2; cone([Math.sin(a) * 0.2, 1.0 + Math.cos(a) * 0.1, 0.0], [Math.sin(a) * 0.3, 0.1 + Math.cos(a) * 0.2, -1], 1.2 - Math.abs(i - 3) * 0.15, 0.14, i % 2 ? '#ffd25a' : '#ff6a2a', { emis: true }); }
            look(0.12, 1.06, 0.44, 0.07, { brow: '#3a2a24', col: '#ffd25a', glow: true }); smile(0.9, 0.48, 0.07, '#ffa23a'); hover = 0.5;

          // ======== TIDE ========
          } else if (P === 'droplet') { // a raindrop that just landed: a crown of splash on its head, rosy cheeks, a puddle ring spreading under it
            const water = hexMix(bd, '#7ac8ff', 0.5), foam = '#eaf8ff', cy = 0.3, R = 0.26;
            blob(-R, cy - R, -R, R, cy + R * 1.7, R, 1, water, { tap: [1, 0.08] }); ball(-R * 0.4, cy + R * 0.5, R * 0.62, R * 0.14, '#ffffff', { emis: true, n: 2 });
            for (const sd of [-1, 1]) { ball(sd * R * 0.36, cy + R * 0.05, R * 0.84, R * 0.2, '#ffffff', { n: 2 }); ball(sd * R * 0.37, cy + R * 0.02, R * 0.98, R * 0.11, '#2a5a9a', { n: 2 }); ball(sd * R * 0.37, cy + R * 0.02, R * 1.06, R * 0.05, '#0a0810', { n: 1 }); ball(sd * R * 0.32, cy + R * 0.1, R * 1.06, R * 0.04, '#ffffff', { emis: true, n: 1 }); ball(sd * R * 0.62, cy - R * 0.22, R * 0.74, R * 0.1, '#ffb0c8', { n: 1 }); }
            smile(cy - R * 0.32, R * 0.96, R * 0.14);
            for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, b0 = [Math.cos(a) * R * 0.3, cy + R * 1.5, Math.sin(a) * R * 0.3]; tube([b0, [b0[0] * 2.2, b0[1] + 0.12, b0[2] * 2.2]], [0.025, 0.014], water, { cap0: 'none', cap1: 'none' }); ball(b0[0] * 2.3, b0[1] + 0.14, b0[2] * 2.3, 0.03, foam, { n: 1 }); }
            for (let i = 0; i < 2; i++) hring(0, 0.03, 0, 0.34 + i * 0.16, 0.014, foam, { emis: true }); blob(-0.32, 0.0, -0.32, 0.32, 0.04, 0.32, 1, water); hover = 0;
          } else if (P === 'waterorb') { // a fountain sprite: a stone basin with a face, a jet of water from its crown falling all round it like hair
            const stone = '#e8e2d4', water = hexMix(bd, '#7ac8ff', 0.5), foam = '#eaf8ff', cy = 0.7;
            blob(-0.36, cy - 0.3, -0.36, 0.36, cy + 0.16, 0.36, 1, stone, { under: '#c8c0b0', tap: [0.55, 1] }); hring(0, cy + 0.14, 0, 0.36, 0.035, '#c8c0b0'); blob(-0.3, cy + 0.08, -0.3, 0.3, cy + 0.16, 0.3, 1, water);
            look(0.12, cy - 0.06, 0.32, 0.06); smile(cy - 0.18, 0.33, 0.06, '#8a8070'); for (const sd of [-1, 1]) ball(sd * 0.24, cy - 0.14, 0.28, 0.035, '#ffb0c8', { n: 1 });
            tube([[0, cy + 0.14, 0], [0, cy + 0.66, 0]], [0.06, 0.04], water, { cap0: 'none', cap1: 'none', emis: true }); ball(0, cy + 0.7, 0, 0.08, foam, { emis: true, n: 2 });
            for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = [Math.cos(a), Math.sin(a)]; const pts = [[0, cy + 0.68, 0], [d[0] * 0.22, cy + 0.76, d[1] * 0.22], [d[0] * 0.42, cy + 0.6, d[1] * 0.42], [d[0] * 0.54, cy + 0.24, d[1] * 0.54], [d[0] * 0.58, cy - 0.16, d[1] * 0.58]]; tube(pts, [0.03, 0.03, 0.026, 0.02, 0.012], water, { cap0: 'none', cap1: 'round', emis: i % 2 === 0 }); ball(pts[4][0], pts[4][1] - 0.06, pts[4][2], 0.03, foam, { n: 1 }); }
            ball(0.1, cy - 0.3, 0.3, 0.03, '#e2b84a', { emis: true, n: 1 }); ball(-0.14, cy - 0.32, 0.26, 0.025, '#e2b84a', { emis: true, n: 1 });
          } else if (P === 'tidemoon') { // the tide moon: its top half is the moon, its bottom half is the sea, waves breaking round its middle and a ring of tide orbiting it
            const moon = '#f2ecd0', sea = hexMix(bd, '#2a6ac8', 0.5), foam = '#eaf8ff', cy = 1.2, R = 0.55;
            blob(-R, cy - R, -R, R, cy + R, R, 1, moon, { under: sea, split: 0.35, soft: 0.04, n: 7 });
            for (const [x, y, z, r] of [[0.24, 0.3, 0.38, 0.08], [-0.3, 0.22, 0.34, 0.06], [0.0, 0.42, 0.2, 0.07], [0.36, 0.14, -0.2, 0.06], [-0.2, 0.36, -0.3, 0.07]]) blob(x - r, cy + y - r * 0.3, z - r, x + r, cy + y + r * 0.3, z + r, 1, '#d8d0b0', { n: 2 });
            for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; curl([Math.cos(a) * R * 0.98, cy + 0.02, Math.sin(a) * R * 0.98], [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6], 0.16, 0.035, foam, [Math.cos(a + 1.6) * 0.8, -1.2, Math.sin(a + 1.6) * 0.8]); }
            for (const sd of [-1, 1]) { blob(sd * 0.2 - 0.08, cy + 0.2, R * 0.82, sd * 0.2 + 0.08, cy + 0.24, R * 0.9, 0.5, '#8a7a50', { n: 1 }); } smile(cy + 0.1, R * 0.92, 0.06, '#8a7a50'); // sleepy closed eyes on the moon half
            for (const sd of [-1, 1]) { ball(sd * 0.18, cy - 0.22, R * 0.86, 0.06, '#f4fbff', { n: 2 }); ball(sd * 0.18, cy - 0.22, R * 0.96, 0.035, '#0a1a3a', { n: 1 }); } // and two bright eyes looking out of the sea
            B(6, 'spin', [0, cy, 0], { speed: 0.6 }); const ring2 = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; ring2.push([Math.cos(a) * 0.95, cy + Math.sin(a * 2) * 0.06 - 0.1, Math.sin(a) * 0.95]); } tube(ring2, ring2.map((_, i) => 0.04 + 0.02 * Math.sin(i)), sea, { cap0: 'none', cap1: 'none', emis: false });
            for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4, p = [Math.cos(a) * 0.95, cy - 0.04, Math.sin(a) * 0.95]; blob(p[0] - 0.05, p[1] - 0.03, p[2] - 0.05, p[0] + 0.05, p[1] + 0.03, p[2] + 0.05, 1, '#f2a23a', { n: 1 }); } bone = 0;
          } else if (P === 'seaangel') { // a sea angel: a tiny glass angel of the deep, a robe of a body, a heart that glows, two flapping wing-fins and a halo of light
            const glass = hexMix(bd, '#ffffff', 0.6), red = '#ff5a6a', cy = 0.8;
            blob(-0.18, cy - 0.46, -0.16, 0.18, cy + 0.1, 0.16, 1, glass, { tap: [1.3, 0.6] }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone([Math.cos(a) * 0.18, cy - 0.44, Math.sin(a) * 0.16], [Math.cos(a) * 0.3, -1, Math.sin(a) * 0.3], 0.1, 0.05, glass); }
            ball(0, cy - 0.14, 0.04, 0.07, red, { emis: true, n: 2 }); ball(0, cy + 0.22, 0.02, 0.15, glass, { n: 3 });
            for (const sd of [-1, 1]) { ball(sd * 0.06, cy + 0.24, 0.13, 0.035, '#16121e', { n: 2 }); ball(sd * 0.055, cy + 0.255, 0.16, 0.012, '#ffffff', { emis: true, n: 1 }); ball(sd * 0.1, cy + 0.17, 0.12, 0.02, '#ffb0c8', { n: 1 }); }
            hring(0, cy + 0.46, 0, 0.1, 0.018, '#fff3b0', { emis: true });
            for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * 0.12, cy, 0], { side: sd, fold: 0 }); plate([[sd * 0.12, cy + 0.04, 0], [sd * 0.4, cy + 0.26, -0.02], [sd * 0.42, cy + 0.06, -0.04], [sd * 0.26, cy - 0.06, -0.02]], 0.015, glass, { edge: ac }); bone = 0; }
          } else if (P === 'greatseaangel') { // the abyssal seraph: three pairs of glass wings, a gown of trailing ribbons, and the head that opens into a crown of glowing hunting hooks
            const glass = hexMix(bd, '#ffffff', 0.6), red = '#ff5a6a', cy = 1.3;
            blob(-0.22, cy - 0.5, -0.2, 0.22, cy + 0.14, 0.2, 1, glass, { tap: [1.1, 0.7] }); ball(0, cy - 0.14, 0.06, 0.1, red, { emis: true, n: 2 }); for (let i = 0; i < 3; i++) hring(0, cy - 0.1 - i * 0.12, 0, 0.21 - i * 0.004, 0.012, glw, { emis: true });
            for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b0 = [Math.cos(a) * 0.18, cy - 0.48, Math.sin(a) * 0.16]; const pts = [b0]; for (let j = 1; j <= 5; j++) pts.push([b0[0] * (1 + j * 0.2) + Math.sin(j + i) * 0.04, b0[1] - j * 0.14, b0[2] * (1 + j * 0.2) - j * 0.02]); tube(pts, pts.map((_, j) => 0.03 * (1 - j / 6)), glass, { cap0: 'none', cap1: 'none' }); ball(pts[5][0], pts[5][1], pts[5][2], 0.025, glw, { emis: true, n: 1 }); }
            B(1, 'head', [0, cy + 0.2, 0]); ball(0, cy + 0.3, 0.02, 0.17, glass, { n: 3 }); for (const sd of [-1, 1]) { ball(sd * 0.065, cy + 0.32, 0.14, 0.04, '#16121e', { n: 2 }); ball(sd * 0.065, cy + 0.32, 0.17, 0.022, red, { emis: true, n: 1 }); }
            for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.2; curl([Math.sin(a) * 0.1, cy + 0.44, Math.cos(a) * 0.06], [Math.sin(a) * 0.6, 1, Math.cos(a) * 0.3], 0.34, 0.03, glw, [-Math.sin(a) * 0.6, -0.4, 0.2], { emis: true }); }
            for (let i = 0; i < 3; i++) ring(0, cy + 0.6 + i * 0.12, -0.04, 0.18 - i * 0.03, 0.06 - i * 0.01, 0.015, '#fff3b0', { emis: true }); bone = 0;
            for (let p = 0; p < 3; p++) for (const sd of [-1, 1]) { const y = cy + 0.08 - p * 0.24; B(sd < 0 ? 7 : 8, 'wing', [sd * 0.16, cy, 0], { side: sd, fold: 0 }); plate([[sd * 0.16, y + 0.04, 0], [sd * (0.7 - p * 0.12), y + 0.34 - p * 0.04, -0.04 - p * 0.04], [sd * (0.66 - p * 0.12), y + 0.06 - p * 0.04, -0.06 - p * 0.04], [sd * (0.34 - p * 0.06), y - 0.08, -0.04]], 0.015, glass, { edge: p % 2 ? red : glw, emis: true }); bone = 0; }
          } else if (P === 'nautilus') { const shell = '#f2e6d0', stripe = '#c87a4a';
            for (let i = 0; i < 6; i++) { const r = 0.42 * Math.pow(0.78, i), a = i * 1.05; ball(Math.sin(a) * (0.42 - r) * 0.9, 1.0 + Math.cos(a) * (0.42 - r) * 0.9, -0.1, r, i % 2 ? stripe : shell, { n: 3 }); }
            B(1, 'head', [0, 0.9, 0.3]); blob(-0.22, 0.7, 0.18, 0.22, 1.0, 0.44, 1, '#d8a080'); look(0.16, 0.92, 0.36, 0.05, { col: '#f2c23a' });
            for (let i = 0; i < 10; i++) { const a = (i / 9 - 0.5) * 2.4; tube([[Math.sin(a) * 0.14, 0.74, 0.38], [Math.sin(a) * 0.24, 0.5, 0.5], [Math.sin(a) * 0.2, 0.34 - (i % 2) * 0.06, 0.6]], [0.03, 0.02, 0.008], '#d8a080', { cap0: 'none', cap1: 'round' }); } bone = 0; hover = 0.35;

          // ======== BLOOM ========
          } else if (P === 'seedfluff' || P === 'dandelion' || P === 'dandelionking') { const k = P === 'seedfluff' ? 0 : P === 'dandelion' ? 1 : 2, R = [0.3, 0.46, 0.66][k], cy = [0.9, 1.1, 1.4][k], white = '#f6f8fa';
            ball(0, cy, 0, R * 0.36, k === 0 ? '#c8a060' : '#7aa04a', { n: 3 });
            const nseeds = [10, 26, 44][k]; for (let i = 0; i < nseeds; i++) { const u = 1 - 2 * (i + 0.5) / nseeds, kk = Math.sqrt(1 - u * u), a = i * 2.39996, d = [Math.cos(a) * kk, u, Math.sin(a) * kk]; if (k === 0 && d[1] < 0) continue; const tip = [d[0] * R, cy + d[1] * R, d[2] * R]; tube([[d[0] * R * 0.35, cy + d[1] * R * 0.35, d[2] * R * 0.35], tip], [0.008, 0.006], white, { cap0: 'none', cap1: 'none' }); for (let p = 0; p < 4; p++) { const q = p / 4 * Math.PI * 2; cone(tip, [d[0] + Math.cos(q) * 0.5, d[1] + 0.3, d[2] + Math.sin(q) * 0.5], R * 0.2, 0.008, white); } }
            look(R * 0.14, cy + R * 0.04, R * 0.33, R * 0.1, { col: '#3a6a2a' }); smile(cy - R * 0.14, R * 0.36, R * 0.07);
            if (k >= 1) { tube([[0, cy - R * 0.3, 0], [0.06, cy - R * 1.2, -0.04], [0, cy - R * 1.7, 0]], [0.03, 0.025, 0.02], '#5f8a3a', { cap0: 'none', cap1: 'round' }); for (const sd of [-1, 1]) plate([[0.02, cy - R * 1.2, 0], [sd * 0.3, cy - R * 1.0, 0.06], [sd * 0.24, cy - R * 1.3, 0.02]], 0.02, '#5f8a3a'); }
            if (k === 2) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ball(Math.cos(a) * R * 0.38, cy + R * 0.32, Math.sin(a) * R * 0.38, 0.05, '#ffe08a', { emis: true, n: 1 }); }
          } else if (P === 'spore' || P === 'fungusballoon') { const big = P === 'fungusballoon', cy = big ? 1.2 : 0.8, R = big ? 0.5 : 0.24, cap = hexMix(bd, '#c8604a', 0.4);
            blob(-R, cy - R * 0.4, -R, R, cy + R * 0.9, R, 1, cap, { tap: [1, 0.6] }); for (let i = 0; i < (big ? 10 : 5); i++) { const a = i * 2.4, rr = R * (0.3 + (i % 3) * 0.2); ball(Math.cos(a) * rr, cy + R * 0.86 * Math.sqrt(1 - (rr / R) ** 2) * 0.9, Math.sin(a) * rr, R * 0.1, '#fff6e0', { n: 1 }); }
            plate(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * R * 0.95, cy - R * 0.38, Math.sin(a) * R * 0.95]; }), 0.012, '#f2ead6');
            look(R * 0.3, cy + R * 0.1, R * 0.86, R * 0.16); smile(cy - R * 0.14, R * 0.94, R * 0.12);
            if (big) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; tube([[Math.cos(a) * R * 0.6, cy - R * 0.4, Math.sin(a) * R * 0.6], [Math.cos(a) * R * 0.5, cy - R * 1.4, Math.sin(a) * R * 0.5]], [0.012, 0.012], '#f2ead6', { cap0: 'none', cap1: 'none' }); } blob(-0.2, cy - R * 1.6, -0.2, 0.2, cy - R * 1.4, 0.2, 0.5, '#8a6a42'); for (let i = 0; i < 8; i++) { const a = i * 0.8; ball(Math.cos(a) * 0.9, cy - 0.3 + (i % 3) * 0.3, Math.sin(a) * 0.7, 0.03, glw, { emis: true, n: 1 }); } }
            else for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; ball(Math.cos(a) * 0.4, cy - 0.1, Math.sin(a) * 0.4, 0.025, glw, { emis: true, n: 1 }); }
          } else if (P === 'maplespinner') { const leaf = hexMix('#d8603a', bd, 0.3); ball(0, 1.0, 0, 0.18, '#8a6a42', { n: 3 }); look(0.07, 1.04, 0.15, 0.045); smile(0.94, 0.17, 0.04);
            spin([0, 1.0, 0], 2.4); for (const sd of [-1, 1]) { plate([[sd * 0.12, 1.04, 0], [sd * 0.4, 1.16, 0.12], [sd * 0.84, 1.14, 0.06], [sd * 0.9, 1.06, -0.06], [sd * 0.5, 1.0, -0.1]], 0.02, leaf, { edge: '#8a3a1a' }); for (let i = 0; i < 4; i++) tube([[sd * 0.16, 1.04, -0.02], [sd * (0.4 + i * 0.12), 1.1, 0.06 - i * 0.04]], [0.006, 0.004], '#8a3a1a', { cap0: 'none', cap1: 'none' }); } bone = 0;

          // ======== STONE ========
          } else if (P === 'floatpebble' || P === 'orbitring' || P === 'floatisland') { const k = P === 'floatpebble' ? 0 : P === 'orbitring' ? 1 : 2, cy = [0.8, 1.0, 1.0][k], rock = hexMix(bd, '#8a847a', 0.4), rock2 = hexMix(rock, dk, 0.3);
            if (k < 2) { blob(-0.28, cy - 0.22, -0.26, 0.28, cy + 0.26, 0.26, 0.5, rock, { under: rock2 }); look(0.11, cy + 0.06, 0.24, 0.06, { brow: k ? rock2 : null }); smile(cy - 0.1, 0.26, 0.05);
              if (k === 1) { spin([0, cy, 0], 0.7); orbit(0, cy, 0, 0.62, 7, (x, y, z, a, i) => blob(x - 0.09, y - 0.07, z - 0.08, x + 0.09, y + 0.08, z + 0.09, 0.4, i % 2 ? rock : rock2, { n: 1 })); bone = 0; hring(0, cy, 0, 0.62, 0.012, glw, { emis: true }); } }
            else { blob(-0.6, cy - 0.06, -0.56, 0.6, cy + 0.12, 0.56, 0.8, '#5f8a3a'); for (let i = 0; i < 3; i++) cone([0, cy, 0], [0, -1, 0], 0.9 - i * 0.2, 0.56 - i * 0.12, i % 2 ? rock2 : rock, { segs: 7 }); // an island torn out of the ground, grass on top, roots and rock below
              tube([[0.18, cy + 0.1, -0.1], [0.18, cy + 0.5, -0.1]], [0.05, 0.04], '#6b4a2e', { cap0: 'none', cap1: 'none' }); for (const [x, y, z, r] of [[0.18, cy + 0.66, -0.1, 0.2], [0.04, cy + 0.6, -0.16, 0.14], [0.3, cy + 0.6, -0.02, 0.14]]) ball(x, y, z, r, '#3f8a3a', { n: 2 });
              tube([[-0.4, cy + 0.08, 0.3], [-0.5, cy - 0.3, 0.32], [-0.48, cy - 0.8, 0.3]], [0.06, 0.05, 0.02], '#7ac8ff', { cap0: 'none', cap1: 'round' }); // a waterfall off the edge
              blob(-0.18, cy + 0.08, 0.26, 0.04, cy + 0.26, 0.42, 0.5, rock); look(0.18, cy - 0.3, 0.42, 0.07, { brow: rock2, col: glw, glow: true }); smile(cy - 0.5, 0.36, 0.08); hover = 0.3; }
          } else if (P === 'lodestone' || P === 'lodeorbit') { const big = P === 'lodeorbit', iron = '#5a5e68', cy = big ? 1.0 : 0.8;
            blob(-0.3, cy - 0.28, -0.26, 0.3, cy + 0.3, 0.26, 0.45, iron, { under: '#3a3d48' }); for (const sd of [-1, 1]) blob(sd * 0.3 - 0.06, cy - 0.12, -0.12, sd * 0.3 + 0.06, cy + 0.12, 0.12, 0.6, sd < 0 ? '#d83a3a' : '#3a6ad8', { n: 1 }); look(0.11, cy + 0.06, 0.26, 0.06, { brow: '#3a3d48' }); smile(cy - 0.12, 0.27, 0.05);
            spin([0, cy, 0], big ? 1.4 : 0.9); orbit(0, cy, 0, big ? 0.7 : 0.48, big ? 10 : 5, (x, y, z, a, i) => { cone([x, y, z], [Math.cos(a + 1.57), 0, Math.sin(a + 1.57)], 0.16, 0.025, '#8a8e98'); }); if (big) orbit(0, cy, 0, 0.5, 6, (x, y, z) => ball(x, y + 0.3, z, 0.05, '#c8c0b0', { n: 1 })); bone = 0;
            if (big) for (const r of [0.6, 0.8]) ring(0, cy, 0, r, r * 0.4, 0.008, glw, { emis: true });
          } else if (P === 'meteorite') { blob(-0.36, 0.7, -0.34, 0.36, 1.32, 0.34, 0.35, '#3a3230', { under: '#1e1a1c' }); for (let i = 0; i < 6; i++) { const a = i * 1.1; blob(Math.cos(a) * 0.3 - 0.06, 1.0 + Math.sin(a) * 0.26 - 0.05, 0.24, Math.cos(a) * 0.3 + 0.06, 1.0 + Math.sin(a) * 0.26 + 0.05, 0.36, 0.5, '#5a4a44', { n: 1 }); }
            for (const pth of [[[-0.2, 1.2, 0.3], [0, 1.08, 0.35], [0.12, 1.2, 0.32]], [[-0.3, 0.86, 0.22], [-0.1, 0.8, 0.3]], [[0.2, 0.82, 0.28], [0.32, 0.96, 0.2]]]) tube(pth, pth.map(() => 0.02), '#ffa23a', { emis: true, cap0: 'round', cap1: 'round' }); look(0.12, 1.02, 0.32, 0.06, { col: '#ffa23a', glow: true, brow: '#1e1a1c' });
            for (let i = 0; i < 5; i++) cone([(i - 2) * 0.1, 1.24, -0.1], [(i - 2) * 0.2, 0.6, -1], 0.6, 0.06, i % 2 ? '#ffa23a' : '#8a8484', { emis: i % 2 === 1 });

          // ======== GALE ========
          } else if (P === 'kite' || P === 'boxkite' || P === 'dragonkite') { const k = P === 'kite' ? 0 : P === 'boxkite' ? 1 : 2, cy = [0.9, 1.1, 1.2][k], paper = hexMix(bd, '#ffffff', 0.3);
            if (k === 0) { plate([[0, cy + 0.4, 0], [0.3, cy, 0], [0, cy - 0.5, 0], [-0.3, cy, 0]], 0.025, paper, { edge: ac }); tube([[0, cy + 0.4, 0.02], [0, cy - 0.5, 0.02]], [0.012, 0.012], '#8a6a42', { cap0: 'none', cap1: 'none' }); tube([[-0.3, cy, 0.02], [0.3, cy, 0.02]], [0.012, 0.012], '#8a6a42', { cap0: 'none', cap1: 'none' }); look(0.1, cy + 0.08, 0.04, 0.06); smile(cy - 0.08, 0.04, 0.05); }
            else if (k === 1) { for (const y of [cy + 0.24, cy - 0.24]) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, b = a + Math.PI / 2; plate([[Math.cos(a) * 0.3, y + 0.14, Math.sin(a) * 0.3], [Math.cos(b) * 0.3, y + 0.14, Math.sin(b) * 0.3], [Math.cos(b) * 0.3, y - 0.14, Math.sin(b) * 0.3], [Math.cos(a) * 0.3, y - 0.14, Math.sin(a) * 0.3]], 0.015, i % 2 ? paper : ac); }
              for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; tube([[Math.cos(a) * 0.3, cy + 0.4, Math.sin(a) * 0.3], [Math.cos(a) * 0.3, cy - 0.4, Math.sin(a) * 0.3]], [0.012, 0.012], '#8a6a42', { cap0: 'none', cap1: 'none' }); } look(0.1, cy + 0.26, 0.22, 0.06, { brow: dk }); smile(cy + 0.14, 0.22, 0.05); }
            else { B(1, 'head', [0, cy, 0.2]); blob(-0.34, cy - 0.3, -0.1, 0.34, cy + 0.34, 0.5, 0.6, '#d8302a', { under: '#e2b84a' }); for (const sd of [-1, 1]) { plate([[sd * 0.3, cy + 0.1, 0.1], [sd * 0.62, cy + 0.4, 0.0], [sd * 0.5, cy - 0.1, 0.0]], 0.02, '#e2b84a'); curl([sd * 0.2, cy + 0.32, 0.2], [sd * 0.3, 1, -0.4], 0.4, 0.05, '#e2b84a', [0, 0, -0.4]); }
              look(0.14, cy + 0.1, 0.46, 0.08, { brow: '#7a1a10' }); for (let i = 0; i < 6; i++) cone([(i - 2.5) * 0.08, cy - 0.16, 0.48], [0, -1, 0.1], 0.08, 0.02, '#f4f0e6'); bone = 0; }
            const tl = [[0, cy - (k === 1 ? 0.4 : 0.5), 0]]; for (let i = 1; i <= (k === 2 ? 14 : 8); i++) tl.push([Math.sin(i * 0.9) * 0.1 * i / 4, tl[0][1] - i * (k === 2 ? 0.06 : 0.07), -i * (k === 2 ? 0.14 : 0.06)]);
            B(6, 'tail', tl[0]); tube(tl, tl.map((_, i) => k === 2 ? 0.12 * (1 - i / 16) : 0.008), k === 2 ? '#d8302a' : '#8a6a42', { cap0: 'none', cap1: 'round', shade: k === 2 ? (p, nx, ny, nz, t) => U.hexToRgb(Math.floor(t * 14) % 2 ? '#e2b84a' : '#d8302a') : undefined });
            if (k < 2) for (let i = 2; i < tl.length; i += 2) { const p = tl[i]; plate([[p[0] - 0.08, p[1] + 0.04, p[2]], [p[0] + 0.08, p[1] - 0.04, p[2]], [p[0] + 0.08, p[1] + 0.04, p[2]], [p[0] - 0.08, p[1] - 0.04, p[2]]], 0.015, i % 4 ? ac : paper); } bone = 0; hover = 0.5;
          } else if (P === 'balloonlet' || P === 'hotairballoon') { const big = P === 'hotairballoon', cy = big ? 1.5 : 1.0, R = big ? 0.6 : 0.3, cols = [ac, '#f2d23a', '#e85a5a', '#5aa8e8'];
            for (let i = 0; i < 8; i++) { const a0 = i / 8 * Math.PI * 2, a1 = (i + 1) / 8 * Math.PI * 2; const pts = []; for (let j = 0; j <= 6; j++) { const v = j / 6 * Math.PI - Math.PI / 2, rr = Math.cos(v) * R * (v < 0 ? 0.6 + 0.4 * (1 + Math.sin(v)) : 1); pts.push([Math.cos(a0) * rr, cy + Math.sin(v) * R * 1.1, Math.sin(a0) * rr]); } for (let j = 6; j >= 0; j--) { const v = j / 6 * Math.PI - Math.PI / 2, rr = Math.cos(v) * R * (v < 0 ? 0.6 + 0.4 * (1 + Math.sin(v)) : 1); pts.push([Math.cos(a1) * rr, cy + Math.sin(v) * R * 1.1, Math.sin(a1) * rr]); } for (let j = 0; j < 6; j++) plate([pts[j], pts[j + 1], pts[13 - j - 1], pts[13 - j]], 0.012, cols[i % (big ? 4 : 2)]); }
            ball(0, cy, 0, R * 0.96, cols[0], { n: 3 }); look(R * 0.32, cy + R * 0.1, R * 0.92, R * 0.14); smile(cy - R * 0.24, R * 0.98, R * 0.12);
            if (big) { for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; tube([[Math.cos(a) * R * 0.5, cy - R * 0.9, Math.sin(a) * R * 0.5], [Math.cos(a) * 0.2, cy - R * 1.7, Math.sin(a) * 0.2]], [0.01, 0.01], '#8a6a42', { cap0: 'none', cap1: 'none' }); } blob(-0.22, cy - R * 2.1, -0.22, 0.22, cy - R * 1.7, 0.22, 0.4, '#8a6a42'); ball(0, cy - R * 1.3, 0, 0.08, '#ffa23a', { emis: true, n: 2 }); } else tube([[0, cy - R, 0], [0.04, cy - R - 0.3, 0.02], [0, cy - R - 0.5, 0]], [0.008, 0.006, 0.004], dk, { cap0: 'none', cap1: 'none' });
          } else if (P === 'windchime') { const wood = '#8a6a42'; blob(-0.26, 1.5, -0.26, 0.26, 1.6, 0.26, 0.6, wood); look(0.08, 1.56, 0.25, 0.04); smile(1.53, 0.26, 0.04); B(6, 'spin', [0, 1.5, 0], { speed: 0.5 });
            for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2, len = 0.4 + (i % 3) * 0.16; tube([[x, 1.5, z], [x, 1.36, z]], [0.004, 0.004], '#c8c0b0', { cap0: 'none', cap1: 'none' }); tube([[x, 1.36, z], [x, 1.36 - len, z]], [0.03, 0.03], '#c8d8e8', { cap0: 'flat', cap1: 'flat' }); }
            tube([[0, 1.5, 0], [0, 0.8, 0]], [0.004, 0.004], '#c8c0b0', { cap0: 'none', cap1: 'none' }); plate([[-0.12, 0.8, 0], [0.12, 0.8, 0], [0.1, 0.5, 0], [-0.1, 0.5, 0]], 0.012, ac); bone = 0; hover = 0.3;

          // ======== FROST ========
          } else if (P === 'snowflake' || P === 'crystalflake' || P === 'blizzardstar') { const k = P === 'snowflake' ? 0 : P === 'crystalflake' ? 1 : 2, cy = [0.9, 1.1, 1.3][k], R = [0.36, 0.56, 0.8][k];
            spin([0, cy, 0], [0.6, 0.5, 0.4][k]); flake(0, cy, -0.02, R, k ? '#9ad8ff' : '#eaf6ff', { emis: k > 0 }); if (k === 2) { flake(0, cy, -0.06, R * 0.7, '#ffffff', { emis: true }); orbit(0, cy, -0.1, R * 1.3, 8, (x, y, z) => flake(x, y, z, 0.1, '#eaf6ff')); } bone = 0;
            ball(0, cy, 0.02, R * 0.26, '#eaf6ff', { n: 3 }); look(R * 0.1, cy + R * 0.03, R * 0.24, R * 0.08, { col: k === 2 ? '#9ad8ff' : null, glow: k === 2 }); smile(cy - R * 0.1, R * 0.26, R * 0.06);
          } else if (P === 'frostbreath' || P === 'frostghost') { const big = P === 'frostghost', cy = big ? 1.1 : 0.8;
            for (const [x, y, z, r] of (big ? [[0, 0.2, 0, 0.36], [-0.3, 0.08, -0.04, 0.24], [0.3, 0.06, -0.04, 0.24], [0, 0.4, -0.08, 0.3]] : [[0, 0.1, 0, 0.24], [-0.18, 0.02, 0, 0.16], [0.18, 0.02, 0, 0.16]])) ball(x, cy + y, z, r, '#eef6ff', { n: 3 });
            look(big ? 0.12 : 0.09, cy + (big ? 0.24 : 0.12), big ? 0.32 : 0.22, big ? 0.06 : 0.05, { col: glw, glow: big }); smile(cy + (big ? 0.06 : 0.0), big ? 0.34 : 0.24, 0.06, '#7a9ab8');
            if (big) { tube([[0, cy - 0.1, -0.1], [0.1, cy - 0.4, -0.3], [-0.06, cy - 0.6, -0.5]], [0.24, 0.12, 0.01], '#eef6ff', { cap0: 'none', cap1: 'none' }); for (const sd of [-1, 1]) { tube([[sd * 0.3, cy + 0.1, 0.0], [sd * 0.54, cy - 0.06, 0.16]], [0.08, 0.04], '#eef6ff', { cap0: 'none', cap1: 'round' }); for (let i = 0; i < 3; i++) cone([sd * (0.56 + i * 0.02), cy - 0.08, 0.16 + (i - 1) * 0.04], [sd * 0.3, -1, 0.3], 0.12, 0.015, glw, { emis: true }); } for (let i = 0; i < 5; i++) cone([(i - 2) * 0.1, cy + 0.6, -0.04], [(i - 2) * 0.3, 1, -0.2], 0.2, 0.03, glw, { emis: true, segs: 4 }); }
            else tube([[0, cy - 0.04, -0.1], [0.06, cy - 0.2, -0.3], [-0.04, cy - 0.3, -0.46]], [0.14, 0.07, 0.01], '#eef6ff', { cap0: 'none', cap1: 'none' });
          } else if (P === 'auroraribbon') { const aur = ['#7ae8c8', '#7ab8f8', '#b88af8', '#f88ad8']; for (let r = 0; r < 4; r++) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([Math.sin(u * 4 + r) * 0.5, 0.6 + u * 1.0 + Math.sin(u * 7 + r) * 0.08, Math.cos(u * 3 + r) * 0.3 - r * 0.06]); } for (let i = 0; i < 12; i++) plate([pts[i], pts[i + 1], [pts[i + 1][0], pts[i + 1][1] - 0.2, pts[i + 1][2]], [pts[i][0], pts[i][1] - 0.2, pts[i][2]]], 0.01, aur[r], { emis: true }); }
            ball(0, 1.3, 0.2, 0.16, '#eef6ff', { n: 3 }); look(0.07, 1.33, 0.33, 0.045, { col: aur[1], glow: true }); smile(1.24, 0.35, 0.04); hover = 0.3;

          // ======== SPARK ========
          } else if (P === 'plasmabead' || P === 'teslaorb' || P === 'stormeye') { const k = P === 'plasmabead' ? 0 : P === 'teslaorb' ? 1 : 2, cy = [0.8, 1.0, 1.2][k], R = [0.2, 0.3, 0.42][k];
            if (k < 2) { ball(0, cy, 0, R, hexMix(bd, '#ffffff', 0.4), { n: 3 }); ball(0, cy, 0, R * 0.6, glw, { emis: true, n: 2 }); look(R * 0.36, cy + R * 0.1, R * 0.84, R * 0.2); smile(cy - R * 0.36, R * 0.94, R * 0.16); }
            else { ball(0, cy, 0, R, '#2a2e38', { n: 3 }); ball(0, cy, R * 0.6, R * 0.5, '#f4f8ff', { n: 3 }); ball(0, cy, R * 0.96, R * 0.28, glw, { emis: true, n: 2 }); ball(0, cy, R * 1.12, R * 0.12, '#0a0810', { n: 2 }); blob(-R * 0.6, cy + R * 0.36, R * 0.5, R * 0.6, cy + R * 0.56, R * 0.9, 0.5, '#2a2e38', { n: 2 }); } // one great eye in the storm
            spin([0, cy, 0], 1.6); for (let r = 0; r < k + 1; r++) ring(0, cy, 0, R * (1.4 + r * 0.3), R * (0.5 + r * 0.4), 0.015, glw, { emis: true }); if (k >= 1) orbit(0, cy, 0, R * 1.6, 4 + 2 * k, (x, y, z, a) => tube([[x, y, z], [x + Math.cos(a + 0.6) * 0.14, y + 0.1, z + Math.sin(a + 0.6) * 0.14], [x + Math.cos(a) * 0.24, y - 0.04, z + Math.sin(a) * 0.24]], [0.015, 0.012, 0.006], glw, { emis: true, cap0: 'round', cap1: 'round' })); bone = 0;
            if (k === 2) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ball(Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.3, -R * 0.4, R * 0.36, '#4a5060', { n: 2 }); }
          } else if (P === 'bulbimp' || P === 'bulbchandelier') { const big = P === 'bulbchandelier', brass = '#c8a050', glass = '#fff6d0';
            const bulb = (x, y, z, r, face) => { ball(x, y, z, r, glass, { emis: true, n: 3 }); tube([[x, y - r * 0.6, z], [x, y - r * 1.2, z]], [r * 0.45, r * 0.4], brass, { cap0: 'none', cap1: 'flat' }); for (let i = 0; i < 3; i++) hring(x, y - r * 0.7 - i * r * 0.16, z, r * 0.47, r * 0.04, '#8a7030'); if (face) { look(r * 0.34, y + r * 0.1, z + r * 0.84, r * 0.2, { col: '#3a3230' }); smile(y - r * 0.3, z + r * 0.92, r * 0.16, '#8a7030'); } };
            if (!big) { const cy = 0.9; bulb(0, cy + 0.06, 0, 0.26, true); for (let i = 0; i < 3; i++) tube([[(i - 1) * 0.04, cy + 0.02, 0.1], [(i - 1) * 0.06, cy + 0.12, 0.16]], [0.006, 0.006], '#f2a23a', { emis: true, cap0: 'none', cap1: 'none' }); }
            else { const cy = 1.3; ball(0, cy + 0.3, 0, 0.2, brass, { n: 3 }); look(0.08, cy + 0.32, 0.18, 0.05, { col: glw, glow: true }); tube([[0, cy + 0.5, 0], [0, cy + 1.0, 0]], [0.02, 0.02], brass, { cap0: 'none', cap1: 'none' }); hring(0, cy, 0, 0.56, 0.035, brass); spin([0, cy, 0], 0.4);
              for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; tube([[Math.cos(a) * 0.14, cy + 0.24, Math.sin(a) * 0.14], [Math.cos(a) * 0.56, cy, Math.sin(a) * 0.56]], [0.02, 0.02], brass, { cap0: 'none', cap1: 'none' }); bulb(Math.cos(a) * 0.56, cy + 0.3, Math.sin(a) * 0.56, 0.12, false); } bone = 0; for (let i = 0; i < 5; i++) { const a = i * 1.26; tube([[Math.cos(a) * 0.3, cy - 0.04, Math.sin(a) * 0.3], [Math.cos(a) * 0.32, cy - 0.3 - (i % 2) * 0.1, Math.sin(a) * 0.32]], [0.008, 0.008], '#c8d8e8', { cap0: 'none', cap1: 'none' }); ball(Math.cos(a) * 0.32, cy - 0.34 - (i % 2) * 0.1, Math.sin(a) * 0.32, 0.03, '#eaf8ff', { emis: true, n: 1 }); } }
          } else if (P === 'magnet') { const red = '#d83a3a', steel = '#c8ccd4', pts = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); pts.push([Math.cos(a) * 0.3, 1.0 + Math.sin(a) * 0.3, 0]); } tube(pts, pts.map(() => 0.12), red, { cap0: 'none', cap1: 'none' }); for (const sd of [-1, 1]) tube([[sd * 0.3, 1.0, 0], [sd * 0.3, 0.76, 0]], [0.12, 0.12], red, { cap0: 'none', cap1: 'none' }); for (const sd of [-1, 1]) tube([[sd * 0.3, 0.76, 0], [sd * 0.3, 0.6, 0]], [0.12, 0.12], steel, { cap0: 'none', cap1: 'flat' });
            look(0.1, 1.28, 0.1, 0.06); smile(1.16, 0.12, 0.05, '#7a1a1a'); for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) tube([[sd * 0.3, 0.56, 0], [sd * (0.3 - 0.1 - i * 0.04), 0.4 - i * 0.06, 0.06], [0, 0.34 - i * 0.08, 0.08]], [0.008, 0.008, 0.008], glw, { emis: true, cap0: 'none', cap1: 'none' });

          // ======== VOID ========
          } else if (P === 'floateye' || P === 'eyecluster' || P === 'watcher') { const k = P === 'floateye' ? 0 : P === 'eyecluster' ? 1 : 2, cy = [0.9, 1.0, 1.3][k], R = [0.24, 0.26, 0.42][k];
            const eye = (x, y, z, r, iris) => { ball(x, y, z, r, '#f2ecf4', { n: 3 }); ball(x, y, z + r * 0.62, r * 0.55, iris || ac, { emis: true, n: 2 }); ball(x, y, z + r * 0.86, r * 0.28, '#0a0810', { n: 2 }); ball(x - r * 0.2, y + r * 0.3, z + r * 0.88, r * 0.12, '#ffffff', { emis: true, n: 1 }); blob(x - r * 1.05, y + r * 0.3, z - r * 1.05, x + r * 1.05, y + r * 1.05, z + r * 0.9, 1, hexMix(bd, dk, 0.5), { n: 2 }); };
            eye(0, cy, 0, R, k === 2 ? glw : ac);
            if (k === 0) { tube([[0, cy - R, -0.06], [0.06, cy - R - 0.3, -0.16], [-0.04, cy - R - 0.5, -0.24]], [0.08, 0.05, 0.01], hexMix(bd, dk, 0.5), { cap0: 'none', cap1: 'none' }); }
            if (k === 1) { for (const [x, y, z, r] of [[-0.3, 0.16, -0.06, 0.13], [0.3, 0.12, -0.04, 0.14], [-0.16, -0.24, 0.02, 0.1], [0.2, -0.24, 0.0, 0.11], [0.0, 0.34, -0.1, 0.1]]) eye(x, cy + y, z, r); }
            if (k === 2) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone([Math.cos(a) * R, cy + Math.sin(a) * R, -R * 0.2], [Math.cos(a), Math.sin(a), -0.3], 0.4 + (i % 2) * 0.2, 0.08, hexMix(bd, dk, 0.6)); } spin([0, cy, 0], 0.6); orbit(0, cy, 0, R * 2.1, 6, (x, y, z) => eye(x, y, z, 0.1, glw)); bone = 0; for (let i = 0; i < 3; i++) ring(0, cy, -0.1, R * (1.5 + i * 0.25), R * (1.5 + i * 0.25), 0.012, ac, { emis: true }); }
          } else if (P === 'hollowmask' || P === 'cloakedmask') { const big = P === 'cloakedmask', cy = big ? 1.3 : 0.9, bone2 = '#f2ecdc';
            blob(-0.24, cy - 0.3, 0.0, 0.24, cy + 0.3, 0.14, 0.9, bone2); for (const sd of [-1, 1]) { blob(sd * 0.1 - 0.06, cy + 0.02, 0.1, sd * 0.1 + 0.06, cy + 0.12, 0.15, 0.6, '#0a0810', { n: 1 }); ball(sd * 0.1, cy + 0.07, 0.13, 0.025, glw, { emis: true, n: 1 }); } tube([[-0.1, cy - 0.16, 0.13], [0, cy - 0.12, 0.15], [0.1, cy - 0.16, 0.13]], [0.012, 0.012, 0.012], '#0a0810', { cap0: 'round', cap1: 'round' }); for (const sd of [-1, 1]) tube([[sd * 0.14, cy + 0.2, 0.12], [sd * 0.06, cy + 0.16, 0.14]], [0.01, 0.01], ac, { cap0: 'round', cap1: 'round' });
            if (big) { blob(-0.36, cy - 0.3, -0.36, 0.36, cy + 0.42, 0.1, 1, hexMix(bd, dk, 0.5)); tube([[0, cy - 0.2, -0.1], [0, cy - 0.9, -0.1], [0, cy - 1.2, -0.2]], [0.36, 0.28, 0.01], hexMix(bd, dk, 0.5), { cap0: 'none', cap1: 'none' }); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cone([Math.cos(a) * 0.26, cy - 0.9, Math.sin(a) * 0.26 - 0.1], [Math.cos(a) * 0.3, -1, Math.sin(a) * 0.3], 0.24, 0.06, hexMix(bd, dk, 0.5)); } for (const sd of [-1, 1]) { tube([[sd * 0.3, cy - 0.2, 0.0], [sd * 0.5, cy - 0.4, 0.2]], [0.06, 0.03], hexMix(bd, dk, 0.5), { cap0: 'none', cap1: 'round' }); ball(sd * 0.52, cy - 0.42, 0.22, 0.05, bone2, { n: 2 }); } }
            else for (let i = 0; i < 4; i++) tube([[(i - 1.5) * 0.1, cy - 0.28, 0.04], [(i - 1.5) * 0.12, cy - 0.5, -0.02], [(i - 1.5) * 0.1, cy - 0.66, -0.08]], [0.03, 0.02, 0.004], hexMix(bd, dk, 0.5), { cap0: 'none', cap1: 'none' });
          } else if (P === 'blackhole') { const cy = 1.0; ball(0, cy, 0, 0.26, '#06040a', { n: 3 }); spin([0, cy, 0], 1.0); for (let i = 0; i < 4; i++) hring(0, cy, 0, 0.34 + i * 0.1, 0.03 - i * 0.004, ['#ffd25a', '#ff8a3a', '#b84ac8', '#5a3ac8'][i], { emis: true }); orbit(0, cy, 0, 0.8, 5, (x, y, z) => blob(x - 0.06, y - 0.05, z - 0.06, x + 0.06, y + 0.05, z + 0.06, 0.4, '#5a4a44', { n: 1 })); bone = 0;
            for (const sd of [-1, 1]) { ball(sd * 0.1, cy + 0.06, 0.22, 0.05, '#f2ecf4', { emis: true, n: 2 }); ball(sd * 0.1, cy + 0.06, 0.26, 0.025, '#06040a', { n: 1 }); } ring(0, cy, 0.1, 0.32, 0.32, 0.02, '#ffd25a', { emis: true });

          // ======== LIGHT ========
          } else if (P === 'halosprite' || P === 'wingedorb' || P === 'seraph') { const k = P === 'halosprite' ? 0 : P === 'wingedorb' ? 1 : 2, cy = [0.9, 1.1, 1.4][k], R = [0.22, 0.28, 0.32][k], gold = '#ffd25a', white = '#fbfaf6';
            ball(0, cy, 0, R, white, { n: 3 }); ball(0, cy, 0, R * 0.7, '#fff3c0', { emis: true, n: 2 }); look(R * 0.36, cy + R * 0.1, R * 0.84, R * 0.2, { col: k === 2 ? gold : null, glow: k === 2 }); smile(cy - R * 0.36, R * 0.94, R * 0.16, '#c8a050');
            hring(0, cy + R * 1.4, 0, R * 0.7, 0.025, gold, { emis: true });
            if (k >= 1) for (const sd of [-1, 1]) { B(sd < 0 ? 7 : 8, 'wing', [sd * R * 0.9, cy, -0.04], { side: sd, fold: 0 }); for (let i = 0; i < 5; i++) plate([[sd * R * 0.9, cy + 0.04, -0.04], [sd * (R + 0.3 + i * 0.1), cy + 0.36 - i * 0.12, -0.1], [sd * (R + 0.22 + i * 0.1), cy + 0.22 - i * 0.12, -0.08]], 0.015, i % 2 ? white : '#fff3c0', { emis: true }); bone = 0; }
            if (k === 2) { spin([0, cy, 0], 0.5); for (let r = 0; r < 3; r++) { const rr = 0.6 + r * 0.22; if (r === 1) hring(0, cy, 0, rr, 0.03, gold, { emis: true }); else ring(0, cy, 0, rr, rr * (r === 0 ? 1 : 0.6), 0.03, gold, { emis: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + r; const p = r === 1 ? [Math.cos(a) * rr, cy, Math.sin(a) * rr] : [Math.cos(a) * rr, cy + Math.sin(a) * rr * (r === 0 ? 1 : 0.6), 0]; ball(p[0], p[1], p[2], 0.04, '#f2ecf4', { n: 2 }); ball(p[0], p[1], p[2] + 0.03, 0.02, gold, { emis: true, n: 1 }); } } bone = 0; }
          } else if (P === 'twinkle' || P === 'star') { const big = P === 'star', cy = big ? 1.1 : 0.9, R = big ? 0.56 : 0.3; spin([0, cy, 0], big ? 0.3 : 0.5); star(0, cy, 0, R, R * 0.45, big ? 5 : 4, '#ffe45a', { emis: true, t: R * 0.2 }); bone = 0;
            look(R * 0.2, cy + R * 0.08, R * 0.24, R * 0.12, { col: '#c8902a' }); smile(cy - R * 0.14, R * 0.26, R * 0.1, '#c8902a'); if (big) for (const sd of [-1, 1]) ball(sd * R * 0.3, cy - R * 0.08, R * 0.22, R * 0.07, '#ffb0a0', { n: 1 }); for (let i = 0; i < (big ? 6 : 3); i++) { const a = i * 1.1; star(Math.cos(a) * R * 1.4, cy + Math.sin(a) * R * 1.2, -0.1, 0.06, 0.025, 4, '#fff6c0', { emis: true, t: 0.015 }); }
          } else if (P === 'crescentmoon') { const moon = '#f2ecc8', pts = [], rr = []; for (let i = 0; i <= 16; i++) { const u = i / 16, a = Math.PI * 0.5 + u * Math.PI; pts.push([Math.cos(a) * 0.46, 1.1 + Math.sin(a) * 0.46, 0]); rr.push(0.02 + 0.2 * Math.sin(u * Math.PI)); } tube(pts, rr, moon, { cap0: 'round', cap1: 'round', emis: true }); // a crescent seen side on, its face along the thick of the curve
            const fx = -0.46, fy = 1.1; ball(fx + 0.06, fy + 0.1, 0.16, 0.05, '#16121e', { n: 2 }); ball(fx + 0.07, fy + 0.1, 0.2, 0.025, '#8a7a50', { n: 1 }); ball(fx + 0.05, fy + 0.12, 0.21, 0.012, '#ffffff', { emis: true, n: 1 }); tube([[fx + 0.02, fy - 0.08, 0.17], [fx + 0.1, fy - 0.12, 0.15], [fx + 0.16, fy - 0.08, 0.12]], [0.012, 0.012, 0.012], '#8a7a50', { cap0: 'round', cap1: 'round' }); ball(fx + 0.12, fy - 0.02, 0.15, 0.03, '#f4c8b0', { n: 1 });
            tube([[fx + 0.04, fy + 0.38, 0.0], [fx - 0.1, fy + 0.62, -0.04], [fx + 0.2, fy + 0.72, -0.06]], [0.08, 0.05, 0.02], '#3a4a8a', { cap0: 'none', cap1: 'none' }); ball(fx + 0.22, fy + 0.72, -0.06, 0.04, '#f2ecc8', { n: 1 }); // a nightcap
            for (let i = 0; i < 4; i++) { const a = i * 1.6; star(0.2 + Math.cos(a) * 0.4, 1.1 + Math.sin(a) * 0.4, -0.1, 0.06, 0.025, 4, '#fff6c0', { emis: true, t: 0.015 }); }
          }
          break;
        }
        // floater: a sphere with a face, orbiting stones and a wisp of a tail
        flyer = true; hover = 0.25;
        blob(-0.36, 0.56, -0.36, 0.36, 1.28, 0.36, 1, C.body, { under: C.dark, split: -0.5, soft: 0.2 });
        markings(-0.36, 0.56, -0.36, 0.36, 1.28, 0.36);
        eyes(0.14, 0.98, 0.3, f.bigEyes ? 0.11 : 0.085); plate([[-0.09, 0.8, 0.36], [0.09, 0.8, 0.36], [0.06, 0.74, 0.36], [-0.06, 0.74, 0.36]], 0.012, C.dark);
        B(6, 'spin', [0, 0.95, 0], { speed: 1.4 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ball(Math.cos(a) * 0.62, 1.0 + Math.sin(a * 2) * 0.15, Math.sin(a) * 0.62, 0.09, C.accent, { emis: true, n: 2 }); } bone = 0;
        if (f.horns) for (const sd of [-1, 1]) curl([sd * 0.2, 1.22, 0.0], [sd * 0.3, 1, -0.1], 0.3, 0.06, C.accent, [sd * 0.3, -0.2, -0.3]);
        if (f.crest) plate([[0, 1.26, -0.15], [0, 1.56, -0.25], [0, 1.52, 0.05], [0, 1.28, 0.18]], 0.04, C.accent);
        if (f.tail) tube([[0, 0.6, -0.2], [0, 0.4, -0.45], [0, 0.3, -0.7]], [0.1, 0.06, 0.0005], C.dark, { cap0: 'none', cap1: 'none' });
        if (f.wings) wings(0.3, 1.0, -0.1, 0.7);
        legLen = 0.4;
      }
    }
    if ((sp.mythic || sp.neon) && !form.plan) for (const b of parts) if (b.c === C.accent || b.c === C.belly || b.c === C.eye) b.emis = true;
    /* the ones rebuilt round their trick get the extra anatomy here, on a bone of its own (13) that lies folded away until the trick: the owl's telescope of a neck, the heron's canopy, the cobra's hood, the mound a mole throws up */
    let trickBuilt = null;
    if (form.plan && REBUILD[form.plan]) { try { const hb = bones[1] && bones[1].kind === 'head' ? bones[1].piv : null, b0 = parts.filter(q => (q.bone || 0) === 0); const mn = (f) => Math.min(...b0.map(f)), mx = (f) => Math.max(...b0.map(f));
        trickBuilt = REBUILD[form.plan]({ ball, tube, plate, cone, B, at: (i) => { bone = i; }, C, SY, hp: hb ? [hb[0] / SX, hb[1] / SY, hb[2] / SZ] : [0, 1, 0.2], bb: b0.length ? { x0: mn(q => q.x) / SX, x1: mx(q => q.x + q.w) / SX, y0: mn(q => q.y) / SY, y1: mx(q => q.y + q.h) / SY, z0: mn(q => q.z) / SZ, z1: mx(q => q.z + q.d) / SZ } : { x0: -0.3, x1: 0.3, y0: 0, y1: 0.6, z0: -0.3, z1: 0.3 } }); bone = 0; } catch (err) { console.warn('rebuild ' + form.plan + ': ' + err.message); } }
    if (!bones[0]) bones[0] = { kind: 'body', piv: [0, 0, 0], runPitch: sp.shape === 'raptor' ? 0.08 : 0 };
    const height = Math.max(...parts.map(b => b.y + b.h));
    const radius = Math.max(...parts.map(b => Math.max(Math.abs(b.x), Math.abs(b.x + b.w), Math.abs(b.z), Math.abs(b.z + b.d))));
    const trick = trickBuilt || TRICKS[form.plan] || (sp.natId && TRICKS[sp.natId]) || null;
    const M = { trick, boxes: parts, scale: s, hover, height, radius, bones, temper: temperOf(sp), legLen: legLen * SY, kind, flyer, sway, shape, native: natDone, fitBody };
    return sp.neon && form.plan && !natDone ? alienize(M, sp) : M;
  }
  // A Kin turned into an object: material comes from the items, glow from anything burning. The Kin's level makes it bigger and brighter.
  const MATERIALS = [
    ['void', { name: 'Crystal', body: '#8a4de0', light: '#c89bff', dark: '#4a2a80' }],
    ['iron', { name: 'Iron', body: '#b8bcc4', light: '#e6e9ee', dark: '#6f747c' }],
    ['copper', { name: 'Copper', body: '#c98a4f', light: '#e8b47c', dark: '#7a4f2a' }],
    ['cloud', { name: 'Marble', body: '#eef0f6', light: '#ffffff', dark: '#b8bcc8' }],
    ['basalt', { name: 'Basalt', body: '#45404a', light: '#6a6470', dark: '#26222a' }],
    ['snow', { name: 'Ice', body: '#bfe8ff', light: '#eafaff', dark: '#6fb0d0' }],
    ['wood', { name: 'Wooden', body: '#8a6a3c', light: '#b58d58', dark: '#5e4324' }],
    ['stone', { name: 'Stone', body: '#9a9aa0', light: '#c4c4ca', dark: '#64646a' }],
  ];
  const GLOW_ITEMS = ['ember', 'torch', 'ess_Flame', 'ess_Light', 'ess_Spark'];
  // currency returned when a Kin dissolved into an object is dismantled
  function shardsFor(kin) { return Math.round(kin.level * 6 * (1 + 0.3 * (kin.stage - 1)) * Math.pow(1.08, kin.sp.gen || 0)); }
  function makeStatue(kin, items) {
    const counts = {}; for (const it of items) counts[it] = (counts[it] || 0) + 1;
    let mat = MATERIALS[MATERIALS.length - 1][1];
    for (const [key, m] of MATERIALS) if (counts[key]) { mat = m; break; }
    const glow = items.some(it => GLOW_ITEMS.includes(it));
    const nm = name(kin);
    const radius = glow ? Math.round(8 + kin.level / 4 + Math.min(6, items.length) * 0.5) : 0;
    const sp = JSON.parse(JSON.stringify(kin.sp));
    const C = kin.sp.colors;
    sp.colors = glow ? { body: mat.body, belly: mat.light, accent: C.accent, dark: mat.dark, eye: '#fff4c0' } : { body: mat.body, belly: mat.light, accent: mat.dark, dark: mat.dark, eye: mat.dark };
    sp.statueGlow = glow; sp.mythic = false; sp.traits = [];
    const scale = 0.85 + Math.min(1.2, kin.level / 50);
    return {
      id: Math.floor(Math.random() * 1e9), kind: 'statue', name: glow ? `${mat.name} Lamp of ${nm}` : `${mat.name} Statue of ${nm}`,
      col: glow ? '#ffd36a' : mat.body, desc: glow ? `A lamp in the shape of ${nm}, Lv ${lv(kin)}. Lights ${radius} blocks around it.` : `A ${mat.name.toLowerCase()} statue of ${nm}, Lv ${lv(kin)}.`,
      sp, stage: kin.stage, level: kin.level, glow, radius, scale, material: mat.name, items: items.slice(), shards: shardsFor(kin),
    };
  }
  function statueModel(obj) {
    const m = model(obj.sp, obj.stage);
    for (const b of m.boxes) { b.emis = obj.glow && (b.c === obj.sp.colors.accent || b.c === obj.sp.colors.eye); }
    m.hover = 0;
    return m;
  }
  // outfits and gear for the folk: hats, beards, masks, packs, tools. Built with the same primitives as the bodies.
  // Landmarks of the folk model: head centre (0, 1.58, 0), radius 0.27 (0.3 tall), crown at 1.88; shoulders at (±0.33, 1.2); hands at (±0.45, 0.55, 0.06); hips 0.62.
  // part helpers bound to a model: everything is in the model's local units (scaled by m.scale); H.bone picks the bone of the next parts
  /* Kin of the Moon and the Halo. The same lines as Earth's, but no Earth Kin looks like this: the Moon turns every colour toward its own cold light (cyan through violet to magenta)
     and gives its Kin feelers tipped with glow and a gem in the brow; the Halo turns them toward rose and gold and hangs a ring of light over each head, with motes circling it. */
  function alienize(m, sp) {
    const halo = !!(sp.home && sp.home.body === 'halo') || (!sp.home && (sp.seed & 1) === 1); const off = ((sp.seed >>> 4) % 9) * 9;
    const shift = (rgb) => { const r = rgb[0], g = rgb[1], b = rgb[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (d < 0.04) return [r * (halo ? 1 : 0.94), g * (halo ? 0.96 : 0.97), b * (halo ? 0.94 : 1.04)].map(v => Math.min(1, v));
      let sat = d / (1 - Math.abs(2 * l - 1) + 1e-6), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
      const t = ((h + off) % 360) / 360; h = halo ? (300 + t * 130) % 360 : 170 + t * 160; if (l > 0.58) h = halo ? (h + 55) % 360 : 170 + ((h - 170 + 95) % 160); /* pale parts take a second colour, so no Kin is one flat hue */ if (sat > 0.12) sat = Math.min(0.86, Math.max(sat, 0.55) * 1.05); const l2 = Math.min(0.92, l * (halo ? 1.04 : 0.96) + (halo ? 0.03 : 0));
      const c = (1 - Math.abs(2 * l2 - 1)) * sat, x = c * (1 - Math.abs((h / 60) % 2 - 1)), mm = l2 - c / 2, q = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [q[0] + mm, q[1] + mm, q[2] + mm]; };
    const fix = (c) => typeof c === 'string' ? U.rgbToHex(shift(U.hexToRgb(c))) : Array.isArray(c) ? shift(c) : c;
    for (const b of m.boxes) { b.c = fix(b.c); if (b.o) { const o = b.o = Object.assign({}, b.o); if (o.under) o.under = fix(o.under); if (o.edge) o.edge = fix(o.edge); if (typeof o.shade === 'function') { const f0 = o.shade; o.shade = (...a) => { const v = f0(...a); return Array.isArray(v) ? shift(v) : v; }; } } }
    const L = landmarks(m), hd = L.head, H = partHelpers({ scale: 1, boxes: m.boxes, height: m.height }); const glow = halo ? '#ffe9a0' : '#8ff6ff', gem = halo ? '#ff8ad0' : '#c79bff';
    const cx = hd.cx, top = hd.y1, r = Math.max(0.06, L.hr); H.bone = hd.fake ? 0 : hd.bone;
    if (halo) { H.ring(cx, top + r * 0.55, hd.cz, r * 0.85, r * 0.85, Math.max(0.012, r * 0.09), glow, { emis: true }); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + 0.5; H.ball(cx + Math.cos(a) * r * 1.25, top + r * (0.3 + i * 0.2), hd.cz + Math.sin(a) * r * 1.25, Math.max(0.018, r * 0.13), gem, { emis: true }); } }
    else { for (const sd of [-1, 1]) { const b0 = [cx + sd * r * 0.35, top - r * 0.1, hd.cz + r * 0.1], b1 = [cx + sd * r * 0.75, top + r * 0.75, hd.cz + r * 0.05], b2 = [cx + sd * r * 1.05, top + r * 1.15, hd.cz + r * 0.3]; H.tube([b0, b1, b2], [Math.max(0.01, r * 0.07), Math.max(0.008, r * 0.05), Math.max(0.006, r * 0.035)], m.boxes[0].c, { cap0: 'none', cap1: 'round', segs: 5 }); H.ball(b2[0], b2[1], b2[2], Math.max(0.02, r * 0.17), glow, { emis: true }); }
      if (!hd.fake) H.ball(cx, hd.y0 + hd.h * 0.78, hd.z1 - r * 0.05, Math.max(0.016, r * 0.12), gem, { emis: true }); }
    { const d = H.done(); m.height = Math.max(m.height, d.height); return m; } } /* the same model back, with its bones: it used to hand back a bare list of parts, and the Kin stood stiff and could wear nothing */
  /* a child of the folk: the same figure made small by whoever draws it, with the head (and whatever sits on it) kept large, the way children are */
  function childify(m, k) { k = k || 1.3; const hb = m.bones && m.bones[1]; if (!hb) return m; const pv = hb.piv, S = (p) => [pv[0] + (p[0] - pv[0]) * k, pv[1] + (p[1] - pv[1]) * k, pv[2] + (p[2] - pv[2]) * k];
    for (const b of m.boxes) { if (b.bone !== 1 && b.bone !== 7 && b.bone !== 8) continue; const o = S([b.x, b.y, b.z]); b.x = o[0]; b.y = o[1]; b.z = o[2]; b.w *= k; b.h *= k; b.d *= k; if (b.path) { b.path = b.path.map(S); b.radii = b.radii.map(r => Array.isArray(r) ? [r[0] * k, r[1] * k] : r * k); } if (b.pts) { b.pts = b.pts.map(S); b.t *= k; } if (b.spine) { b.spine = b.spine.map(S); b.widths = b.widths.map(w => w * k); } }
    for (const i of [7, 8]) if (m.bones[i] && m.bones[i].piv) m.bones[i].piv = S(m.bones[i].piv);
    m.height = Math.max(...m.boxes.map(b => b.y + b.h)); return m; }
  function partHelpers(m) {
    const s = m.scale; const P = m.boxes; const H = { bone: 0 };
    const S3 = (p) => [p[0] * s, p[1] * s, p[2] * s];
    H.box = (x, y, z, w, h, d, c, emis) => P.push({ x: x * s, y: y * s, z: z * s, w: w * s, h: h * s, d: d * s, c, emis, bone: H.bone });
    H.blob = (x0, y0, z0, x1, y1, z1, round, c, o) => P.push({ k: 'blob', x: Math.min(x0, x1) * s, y: Math.min(y0, y1) * s, z: Math.min(z0, z1) * s, w: Math.abs(x1 - x0) * s, h: Math.abs(y1 - y0) * s, d: Math.abs(z1 - z0) * s, round, c, emis: !!(o && o.emis), o: o || null, bone: H.bone });
    H.ball = (x, y, z, r, c, o) => H.blob(x - r, y - r, z - r, x + r, y + r, z + r, 1, c, o);
    H.tube = (path, radii, c, o) => { const pp = path.map(S3); const rr = radii.map(r => Array.isArray(r) ? [r[0] * s, r[1] * s] : [r * s, r * s]); const mr = Math.max(...rr.map(r => Math.max(r[0], r[1]))); const xs = pp.map(p => p[0]), ys = pp.map(p => p[1]), zs = pp.map(p => p[2]); const x = Math.min(...xs) - mr, y = Math.min(...ys) - mr, z = Math.min(...zs) - mr; P.push({ k: 'tube', path: pp, radii: rr, c, emis: !!(o && o.emis), o: o || null, bone: H.bone, x, y, z, w: Math.max(...xs) + mr - x, h: Math.max(...ys) + mr - y, d: Math.max(...zs) + mr - z }); };
    H.plate = (pts, t, c, o) => { const pp = pts.map(S3); const xs = pp.map(p => p[0]), ys = pp.map(p => p[1]), zs = pp.map(p => p[2]); const x = Math.min(...xs) - t, y = Math.min(...ys) - t, z = Math.min(...zs) - t; P.push({ k: 'plate', pts: pp, t: t * s, c, emis: !!(o && o.emis), o: o || null, bone: H.bone, x, y, z, w: Math.max(...xs) + t - x, h: Math.max(...ys) + t - y, d: Math.max(...zs) + t - z }); };
    H.ring = (cx, cy, cz, hx, hz, th, c, o, ax) => { const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; pts.push(ax === 'z' ? [cx + Math.cos(a) * hx, cy + Math.sin(a) * hz, cz] : [cx + Math.cos(a) * hx, cy, cz + Math.sin(a) * hz]); } H.tube(pts, pts.map(() => th), c, Object.assign({ cap0: 'none', cap1: 'none', segs: 6 }, o || {})); };
    H.cone = (b, dir, len, r, c, o) => { const l = Math.hypot(dir[0], dir[1], dir[2]) || 1; const u = [dir[0] / l, dir[1] / l, dir[2] / l]; H.tube([b, [b[0] + u[0] * len * 0.5, b[1] + u[1] * len * 0.5, b[2] + u[2] * len * 0.5], [b[0] + u[0] * len, b[1] + u[1] * len, b[2] + u[2] * len]], [r, r * 0.55, 0.0005], c, Object.assign({ cap0: 'flat', cap1: 'none', segs: 6 }, o || {})); };
    H.disc = (x, y, z, r, th, c, o) => H.blob(x - r, y - th / 2, z - r, x + r, y + th / 2, z + r, 1, c, Object.assign({ n: 4 }, o || {}));
    H.faceZ = (x, y) => { const k = y < 1.58 ? 1 - 0.18 * Math.min(1, (1.58 - y) / 0.3) : 1, q = Math.pow(Math.abs(x / (0.27 * k)), 2.6) + Math.pow(Math.abs((y - 1.58) / 0.3), 2.6); return 0.28 * k * Math.pow(Math.max(0, 1 - q), 1 / 2.6) + 0.02; }; // where the folk's face is at (x, y): a rounded box narrowing to the chin, not a ball
    H.ribbon = (spine, widths, c, o) => { const pp = spine.map(S3); const xs = pp.map(p => p[0]), ys = pp.map(p => p[1]), zs = pp.map(p => p[2]); const mw = Math.max(...widths) * s; P.push({ k: 'ribbon', spine: pp, widths: widths.map(w => w * s), x: Math.min(...xs) - mw, y: Math.min(...ys) - mw, z: Math.min(...zs) - mw, w: Math.max(...xs) - Math.min(...xs) + 2 * mw, h: Math.max(...ys) - Math.min(...ys) + 2 * mw, d: Math.max(...zs) - Math.min(...zs) + 2 * mw, c, emis: !!(o && o.emis), o, bone: H.bone }); };
    H.feather = (x, y, z, len, c, lean) => H.plate([[x, y, z], [x + 0.03 + lean * 0.3, y + len * 0.5, z - 0.02], [x + lean * 0.5, y + len, z - 0.06], [x - 0.03 + lean * 0.5, y + len * 0.5, z - 0.02]], 0.02, c);
    H.done = () => { m.height = Math.max(m.height, ...m.boxes.map(b => b.y + b.h)); return m; };
    return H;
  }
  // outfits and gear for the folk: hats, beards, masks, packs, tools. Built with the same primitives as the bodies.
  // Landmarks of the folk model: head centre (0, 1.58, 0), radius 0.27 (0.3 tall), crown at 1.88; shoulders at (±0.33, 1.2); hands at (±0.45, 0.55, 0.06); hips 0.62.
  function decorate(m, kind, tint) {
    const H = partHelpers(m); const { box, blob, ball, tube, plate, ring, cone, disc, faceZ, feather } = H;
    const setB = (b) => { H.bone = b; };
    /* headgear and the folk's own head: a helmet hides the ears and all the hair, a hat or crown sits where the swept clumps were, a mask lies where the fringe was */
    { const drop = kind === 'visor' ? ['hairtop', 'fringe', 'ear'] : ['hat', 'lamp', 'crown', 'veil', 'miner', 'silas', 'elder'].includes(kind) ? ['hairtop'] : ['mask', 'voodoo', 'diver'].includes(kind) ? ['fringe'] : null; if (drop) { for (let i = m.boxes.length - 1; i >= 0; i--) if (m.boxes[i].tag && drop.includes(m.boxes[i].tag)) m.boxes.splice(i, 1); } }
    const brimHat = (c, band, crownH, crownR, brimR) => { setB(1); disc(0, 1.86, 0, brimR, 0.05, c); blob(-crownR, 1.86, -crownR, crownR, 1.86 + crownH, crownR, 0.55, c, { tap: [1, 0.85] }); if (band) ring(0, 1.93, 0, crownR + 0.01, crownR + 0.01, 0.025, band); setB(0); };
    /* what ordinary folk wear. Land villages dress as a country town of the old kind: hoods and mantles, aprons and coifs, straw hats, cloaks pinned at the shoulder, leather jerkins, wimples. Desert towns add a waistcoat, a neckerchief or a poncho to the hat. None of it is anybody's costume in particular */
    if (/^garb\d$/.test(kind) || /^west\d$/.test(kind) || /^atl\d$/.test(kind) || /^moon\d$/.test(kind) || /^halo\d$/.test(kind) || kind === 'banker' || kind === 'explorer') { const c = tint || '#6a4a7a', lin = '#e9e1cf', lea = '#5a3f28', gold = '#d8b04a', dropTop = () => { for (let i = m.boxes.length - 1; i >= 0; i--) if (m.boxes[i].tag === 'hairtop') m.boxes.splice(i, 1); }, belt = () => { ring(0, 0.84, 0, 0.345, 0.26, 0.032, lea); blob(-0.05, 0.8, 0.245, 0.05, 0.88, 0.285, 0.4, gold); };
      if (kind === 'garb0') { dropTop(); setB(1); blob(-0.34, 1.44, -0.37, 0.34, 2.0, 0.13, 0.75, c); blob(-0.1, 1.9, -0.5, 0.1, 2.02, -0.3, 0.9, c); setB(0); blob(-0.45, 1.16, -0.31, 0.45, 1.42, 0.31, 0.65, c); belt(); }
      else if (kind === 'garb1') { dropTop(); setB(1); blob(-0.31, 1.6, -0.33, 0.31, 1.97, 0.1, 0.85, lin); setB(0); blob(-0.25, 0.42, 0.2, 0.25, 1.22, 0.275, 0.3, lin); ring(0, 0.86, 0, 0.345, 0.265, 0.028, lin); }
      else if (kind === 'garb2') { brimHat('#d6bf78', '#8a6a3a', 0.2, 0.27, 0.52); belt(); blob(0.2, 0.62, 0.2, 0.36, 0.82, 0.31, 0.6, lea); }
      else if (kind === 'garb3') { blob(-0.41, 0.22, -0.36, 0.41, 1.4, -0.21, 0.4, c); ring(0, 1.36, 0, 0.35, 0.29, 0.055, c); ball(0.13, 1.35, 0.25, 0.05, gold); belt(); }
      else if (kind === 'garb4') { dropTop(); blob(-0.335, 0.72, -0.235, 0.335, 1.31, 0.255, 0.4, lea); belt(); setB(1); blob(-0.31, 1.8, -0.31, 0.31, 1.99, 0.31, 0.8, c); blob(0.17, 1.93, -0.06, 0.23, 2.34, 0.0, 0.9, '#dcd3b4'); setB(0); }
      else if (kind === 'garb5') { dropTop(); setB(1); blob(-0.33, 1.45, -0.35, 0.33, 1.98, 0.08, 0.78, lin); setB(0); blob(-0.2, 0.8, 0.2, 0.2, 1.2, 0.265, 0.3, '#3a2a20'); for (let i = 0; i < 3; i++) blob(-0.12, 0.88 + i * 0.1, 0.262, 0.12, 0.9 + i * 0.1, 0.275, 0.4, lin); blob(-0.43, 0.08, -0.31, 0.43, 0.7, 0.31, 0.5, c); }
      else if (kind === 'west0') { blob(-0.33, 0.74, -0.23, 0.33, 1.3, 0.25, 0.35, '#2e2a2a'); blob(-0.08, 0.8, 0.245, 0.08, 1.28, 0.262, 0.3, '#d9d2c0'); ring(0.14, 0.96, 0.2, 0.1, 0.07, 0.014, gold); belt(); }
      else if (kind === 'west1') { blob(-0.3, 1.26, -0.2, 0.3, 1.42, 0.3, 0.8, '#b0332c'); for (const sg of [-1, 1]) blob(sg * 0.17 - 0.035, 0.8, 0.235, sg * 0.17 + 0.035, 1.3, 0.262, 0.3, lea); belt(); }
      else if (kind === 'west2') { blob(-0.52, 0.7, -0.33, 0.52, 1.42, 0.33, 0.45, c); for (const y of [0.82, 1.0, 1.18]) ring(0, y, 0, 0.525, 0.335, 0.02, '#e2d2a8'); }
      /* Atlantis dresses like nowhere on land: nothing woven, nothing dyed. Pearl and sea-silk, shell at the shoulders, coral in the hair, glass beads that carry their own light */
      else if (kind === 'atl0') { const pearl = '#e6eef0', glow = '#8ff0e0'; blob(-0.2, 0.3, 0.215, 0.2, 1.3, 0.262, 0.3, pearl); blob(-0.2, 0.3, -0.262, 0.2, 1.3, -0.215, 0.3, pearl); for (const sg of [-1, 1]) { blob(sg * 0.33 - 0.14, 1.24, -0.17, sg * 0.33 + 0.14, 1.42, 0.17, 0.95, '#f3d9cf'); blob(sg * 0.38 - 0.1, 1.2, -0.13, sg * 0.38 + 0.1, 1.3, 0.13, 0.95, '#e9c4b6'); } for (let i = 0; i < 4; i++) ball(-0.15 + i * 0.1, 0.33, 0.27, 0.028, glow, { emis: true }); ring(0, 0.86, 0, 0.345, 0.265, 0.022, glow, { emis: true }); }
      else if (kind === 'atl1') { const kelp = '#2f7a62', coral = '#ff8a70'; for (let i = 0; i < 7; i++) blob(-0.34 + i * 0.09, 1.3 - i * 0.085, 0.2, -0.18 + i * 0.09, 1.4 - i * 0.085, 0.275, 0.5, kelp); blob(-0.43, 0.1, -0.31, 0.43, 0.72, 0.31, 0.5, '#1f5a6a'); for (let i = 0; i < 5; i++) blob(-0.36 + i * 0.17, 0.08, 0.28, -0.3 + i * 0.17, 0.3 + (i % 2) * 0.12, 0.33, 0.6, kelp); setB(1); ring(0, 1.84, 0, 0.3, 0.3, 0.03, coral); for (const sg of [-1, 0, 1]) blob(sg * 0.14 - 0.03, 1.86, 0.2, sg * 0.14 + 0.03, 2.0 + (sg ? 0 : 0.07), 0.26, 0.9, coral); setB(0); }
      else if (kind === 'atl2') { const glow = '#9fe8ff', silk = '#3a8a9a'; for (let i = 0; i < 9; i++) { const a2 = i * 0.698; ball(Math.sin(a2) * 0.3, 1.34 - Math.abs(Math.cos(a2)) * 0.03, Math.cos(a2) * 0.25, 0.04, glow, { emis: true }); } blob(-0.44, 0.06, -0.32, 0.44, 0.78, 0.32, 0.5, silk); ring(0, 0.8, 0, 0.35, 0.27, 0.03, '#e6eef0'); setB(2); ring(-0.5, 1.0, 0, 0.09, 0.09, 0.022, glow, { emis: true }); setB(3); ring(0.5, 1.0, 0, 0.09, 0.09, 0.022, glow, { emis: true }); setB(0); blob(-0.1, 0.92, 0.25, 0.1, 1.24, 0.275, 0.6, '#e6eef0'); }
      /* the Moon dresses for vacuum even indoors: quilted silver, a hard collar ring, a lit box on the chest, hoses. Old habits from before the domes held */
      else if (kind === 'moon0') { const sil = '#c9d2dc', lit = '#7ff0ff'; ring(0, 1.3, 0, 0.3, 0.25, 0.06, '#e8edf2'); blob(-0.34, 0.74, -0.24, 0.34, 1.26, 0.26, 0.5, sil); for (const y of [0.9, 1.06]) ring(0, y, 0, 0.345, 0.265, 0.014, '#8a94a2'); blob(-0.13, 0.94, 0.25, 0.13, 1.16, 0.31, 0.5, '#3a4250'); for (let i = 0; i < 3; i++) ball(-0.07 + i * 0.07, 1.1, 0.315, 0.022, i === 1 ? '#ffb347' : lit, { emis: true }); tube([[0.1, 0.98, 0.3], [0.3, 0.9, 0.24], [0.33, 1.18, 0.1]], [0.022, 0.022, 0.022], '#5a6472', { segs: 6, cap0: 'round', cap1: 'round' }); }
      else if (kind === 'moon1') { const foil = '#e0b84a', lit = '#b08cff'; blob(-0.44, 0.9, -0.33, 0.44, 1.4, -0.16, 0.45, foil); blob(-0.46, 1.2, -0.3, 0.46, 1.42, 0.3, 0.7, foil); for (const y of [1.0, 1.12]) blob(-0.44, y, -0.335, 0.44, y + 0.012, -0.32, 0.3, '#a8842a'); ring(0, 0.86, 0, 0.345, 0.265, 0.03, '#5a6472'); setB(1); blob(-0.24, 1.6, 0.2, 0.24, 1.68, 0.3, 0.5, lit, { emis: true }); ring(0, 1.64, 0, 0.29, 0.29, 0.022, '#5a6472'); setB(0); } /* a gold foil cape against the sun, and a visor band across the eyes */
      else if (kind === 'moon2') { const dust = '#7a7f8a', lamp = '#fff2b0'; blob(-0.335, 0.5, -0.235, 0.335, 1.28, 0.255, 0.4, dust); for (const sg of [-1, 1]) blob(sg * 0.17 - 0.03, 1.0, 0.24, sg * 0.17 + 0.03, 1.36, 0.265, 0.3, '#4a4f5a'); belt(); for (const x of [-0.26, 0.26]) blob(x - 0.07, 0.62, 0.2, x + 0.07, 0.82, 0.3, 0.5, '#4a4f5a'); blob(0.24, 1.3, -0.08, 0.44, 1.44, 0.12, 0.6, '#3a4250'); ball(0.36, 1.38, 0.14, 0.05, lamp, { emis: true }); for (const [x, y] of [[-0.12, 0.7], [0.08, 1.1], [-0.2, 1.15]]) blob(x, y, 0.255, x + 0.1, y + 0.07, 0.262, 0.3, '#a8adb8'); } /* a regolith miner: grey overalls gone pale with dust, a lamp on the shoulder, patches */
      /* the Halo dresses for wind and light: white that is nearly not there, gold where the sun would catch it, and something on everyone that moves when the air does */
      else if (kind === 'halo0') { const wh = '#f4f1e8'; blob(-0.2, 0.2, 0.215, 0.2, 1.3, 0.262, 0.3, wh); blob(-0.2, 0.2, -0.262, 0.2, 1.3, -0.215, 0.3, wh); ring(0, 0.86, 0, 0.345, 0.265, 0.02, gold); ball(0, 1.08, 0.27, 0.075, gold, { emis: true }); for (let i = 0; i < 8; i++) { const a2 = i * 0.785; cone([Math.sin(a2) * 0.085, 1.08 + Math.cos(a2) * 0.085, 0.268], [Math.sin(a2), Math.cos(a2), 0.1], 0.07, 0.016, gold, { emis: true, segs: 4 }); } setB(1); ring(0, 2.08, -0.02, 0.2, 0.2, 0.018, '#fff2b0', { emis: true }); setB(0); } /* a sun on the chest and a ring of light held over the head */
      else if (kind === 'halo1') { const fe = '#eef3f8', sky = '#8fc4e8'; for (let i = 0; i < 9; i++) { const a2 = -1.2 + i * 0.3; for (const zs of [1, -1]) plate([[Math.sin(a2) * 0.3, 1.38, zs * Math.cos(a2) * 0.22], [Math.sin(a2 - 0.14) * 0.52, 1.2, zs * Math.cos(a2) * 0.34], [Math.sin(a2 + 0.14) * 0.52, 1.2, zs * Math.cos(a2) * 0.34]], 0.02, i % 2 ? fe : '#d4dde6'); } blob(-0.36, 0.78, -0.27, 0.36, 0.9, 0.29, 0.6, sky); blob(0.18, 0.3, 0.2, 0.3, 0.8, 0.28, 0.4, sky); } /* a mantle of feathers round the shoulders and a sash the colour of the sky */
      else if (kind === 'halo2') { const rib = '#f6d77a', wh = '#f4f1e8'; blob(-0.43, 0.08, -0.31, 0.43, 0.74, 0.31, 0.5, wh); ring(0, 0.8, 0, 0.35, 0.27, 0.026, rib); setB(2); for (let i = 0; i < 2; i++) plate([[-0.45, 0.72 - i * 0.04, 0.02], [-0.5, 0.2, -0.2 - i * 0.12], [-0.42, 0.24, -0.26 - i * 0.12]], 0.014, i ? wh : rib); setB(3); for (let i = 0; i < 2; i++) plate([[0.45, 0.72 - i * 0.04, 0.02], [0.5, 0.2, -0.2 - i * 0.12], [0.42, 0.24, -0.26 - i * 0.12]], 0.014, i ? wh : rib); setB(1); for (let i = 0; i < 5; i++) { const a2 = -0.8 + i * 0.4; cone([Math.sin(a2) * 0.26, 1.84, 0.1 + Math.cos(a2) * 0.14], [Math.sin(a2) * 0.4, 1, 0.1], 0.1, 0.02, rib, { emis: true, segs: 4 }); } setB(0); } /* ribbons from the wrists that trail when they walk, and a circlet of small points */
      else if (kind === 'banker') { /* the man with the money: black coat and tails, white front, wine bow tie, a top hat a hand too tall, an eyeglass, a cane he does not need */ dropTop(); brimHat('#1c1a20', '#8a2a3a', 0.52, 0.25, 0.4); blob(-0.36, 0.6, -0.26, 0.36, 1.33, 0.28, 0.4, '#22202a'); blob(-0.3, 0.26, -0.33, 0.3, 0.72, -0.19, 0.4, '#22202a'); blob(-0.11, 0.86, 0.265, 0.11, 1.3, 0.295, 0.3, '#f2efe6'); blob(-0.12, 1.27, 0.27, 0.12, 1.35, 0.32, 0.6, '#8a2a3a'); ring(0.1, 0.94, 0.22, 0.13, 0.09, 0.014, gold, { emis: true }); for (let i = 0; i < 3; i++) ball(0, 0.92 + i * 0.12, 0.3, 0.022, gold);
        setB(1); ring(0.12, 1.69, 0.3, 0.07, 0.02, 0.012, gold, { emis: true }); ball(0.12, 1.69, 0.31, 0.04, '#cfe6ff'); setB(0); tube([[0.52, 0.02, 0.4], [0.5, 0.95, 0.38]], [0.022, 0.024], '#1a1418', { cap0: 'round', cap1: 'round', segs: 6 }); ball(0.5, 0.99, 0.38, 0.05, gold, { emis: true }); }
      else if (kind === 'explorer') { /* somebody who goes looking for old things: a creased brown hat, a jacket the colour of dust, a satchel on a strap, a coil of rope */ dropTop(); brimHat('#6a4a2c', '#3a2616', 0.26, 0.27, 0.5); blob(-0.34, 0.72, -0.24, 0.34, 1.32, 0.26, 0.35, '#8a7350'); blob(-0.1, 0.9, 0.25, 0.1, 1.3, 0.268, 0.3, '#d8cfb4'); belt(); blob(0.24, 0.5, -0.12, 0.42, 0.82, 0.16, 0.5, lea); ring(-0.36, 0.72, 0.02, 0.06, 0.11, 0.03, '#b89a5a'); for (let i = 0; i < 6; i++) blob(-0.26 + i * 0.1, 1.22 - i * 0.085, 0.262, -0.18 + i * 0.1, 1.3 - i * 0.085, 0.276, 0.4, lea); }
    } else if (kind === 'elder') {
      setB(1); disc(0, 1.86, 0, 0.5, 0.05, '#3a3442'); blob(-0.3, 1.86, -0.3, 0.3, 2.34, 0.3, 0.5, '#3a3442', { tap: [1, 0.72] }); ring(0, 1.96, 0, 0.31, 0.31, 0.03, '#a88f52'); /* the hat gone grey with years, its band dull brass: only the chain and the stone at his throat still shine */
      blob(-0.17, 0.98, 0.18, 0.17, 1.44, 0.34, 0.7, '#e8e4dc', { tap: [0.55, 1.0] }); setB(0); // a long white beard
      m.stoop = 0.36; { const n0 = m.boxes.length; tube([[0.5, 0.02, 0.52], [0.47, 0.7, 0.48], [0.45, 1.28, 0.44]], [0.028, 0.03, 0.034], '#6a4a2a', { cap0: 'round', cap1: 'round', segs: 6 }); ball(0.45, 1.32, 0.44, 0.055, '#e0b84a', { emis: true }); for (let q = n0; q < m.boxes.length; q++) m.boxes[q].noStoop = true; } /* bent with age (the mesh leans everything above the hips), and a staff to lean on */
      ring(0, 1.14, 0.02, 0.28, 0.24, 0.025, '#ffd75a', { emis: true }); ball(0, 1.0, 0.25, 0.07, '#7ad7ff', { emis: true }); // chain and gem
      blob(-0.42, 0.08, -0.3, 0.42, 0.66, 0.3, 0.6, '#5b4a6e', { tap: [0.75, 1.0] }); // full breeches, the colour gone soft with washing
    } else if (kind === 'voodoo') {
      setB(1); plate([[-0.3, 1.33, 0.22], [-0.34, 1.6, 0.2], [-0.22, 1.86, 0.18], [0.22, 1.86, 0.18], [0.34, 1.6, 0.2], [0.3, 1.33, 0.22], [0.1, 1.24, 0.24], [-0.1, 1.24, 0.24]], 0.09, '#f1e3c0'); // the mask
      ball(-0.12, 1.62, 0.31, 0.06, '#111111', { n: 2 }); ball(0.12, 1.62, 0.31, 0.06, '#111111', { n: 2 }); plate([[-0.04, 1.3, 0.3], [0.04, 1.3, 0.3], [0.03, 1.48, 0.3], [-0.03, 1.48, 0.3]], 0.015, '#c0392b'); plate([[-0.3, 1.5, 0.3], [0.3, 1.5, 0.3], [0.3, 1.46, 0.3], [-0.3, 1.46, 0.3]], 0.015, '#2b6cc0');
      for (let i = 0; i < 5; i++) feather(-0.26 + i * 0.13, 1.86, -0.08, 0.5 + (i % 2) * 0.2, i % 2 ? '#e74c3c' : '#f1c40f', (i - 2) * 0.2); setB(0);
      setB(3); tube([[0.46, 0.2, 0.1], [0.5, 2.05, 0.06]], [0.035, 0.03], '#6b4a2b', { segs: 6 }); ball(0.5, 2.14, 0.06, 0.1, '#a65cff', { emis: true }); setB(0);
    } else if (kind === 'fisher') {
      setB(1); disc(0, 1.86, 0, 0.6, 0.05, '#c9b36a'); tube([[0, 1.86, 0], [0, 2.18, 0]], [0.3, 0.12], '#c9b36a', { segs: 8, cap0: 'none', cap1: 'flat' }); setB(0);
      setB(3); tube([[0.46, 0.4, 0.1], [0.55, 2.6, 0.5]], [0.025, 0.018], '#5a3f22', { segs: 5 }); tube([[0.55, 2.6, 0.5], [0.6, 1.6, 1.2]], [0.006, 0.006], '#e8e8e8', { segs: 3 }); setB(0);
      tube([[-0.68, 0.0, 0.0], [-0.68, 0.34, 0.0]], [0.14, 0.17], '#4c6f8a', { segs: 8, cap0: 'flat', cap1: 'flat' }); // bucket
    } else if (kind === 'miner') { // a hard hat with a lamp, braces, a pick over the shoulder
      setB(1); blob(-0.32, 1.78, -0.32, 0.32, 2.08, 0.32, 0.9, '#e8b830', { tap: [1, 0.8] }); disc(0, 1.84, 0.02, 0.38, 0.04, '#d0a020'); ball(0, 1.92, 0.3, 0.07, '#fff6c0', { emis: true }); setB(0);
      plate([[-0.22, 0.66, 0.2], [-0.14, 0.66, 0.2], [-0.2, 1.22, 0.16], [-0.28, 1.2, 0.16]], 0.03, '#5a3a22'); plate([[0.14, 0.66, 0.2], [0.22, 0.66, 0.2], [0.28, 1.2, 0.16], [0.2, 1.22, 0.16]], 0.03, '#5a3a22');
      setB(3); tube([[0.42, 0.5, -0.3], [0.42, 1.75, -0.32]], [0.035, 0.03], '#7a5a3a', { segs: 6 }); blob(0.14, 1.68, -0.4, 0.72, 1.82, -0.26, 0.4, '#a0a0a8', { n: 2 }); setB(0);
    } else if (kind === 'diver') { // goggles, a tank on the back, fins
      setB(1); ring(-0.11, 1.6, 0.27, 0.09, 0.08, 0.02, '#2a2a30', null, 'z'); ring(0.11, 1.6, 0.27, 0.09, 0.08, 0.02, '#2a2a30', null, 'z'); ring(0, 1.62, 0, 0.29, 0.3, 0.018, '#2a2a30'); setB(0);
      tube([[0, 0.72, -0.32], [0, 1.3, -0.32]], [0.14, 0.14], '#e8b830', { segs: 8, cap0: 'round', cap1: 'round' }); tube([[0, 1.42, -0.32], [0, 1.5, -0.32]], [0.05, 0.05], '#a0a0a8', { segs: 6 });
      plate([[-0.28, 0.02, 0.1], [-0.04, 0.02, 0.1], [-0.02, 0.02, 0.62], [-0.3, 0.02, 0.62]], 0.025, '#2f8a8a'); plate([[0.04, 0.02, 0.1], [0.28, 0.02, 0.1], [0.3, 0.02, 0.62], [0.02, 0.02, 0.62]], 0.025, '#2f8a8a');
    } else if (kind === 'hermit') {
      setB(1); blob(-0.17, 0.95, 0.16, 0.17, 1.44, 0.34, 0.7, '#d9d4c7', { tap: [0.5, 1.0] }); blob(-0.34, 1.3, -0.4, 0.34, 2.02, 0.2, 0.85, '#5a4a3a', { tap: [1, 0.8] }); setB(0); // beard and a deep hood
      setB(3); tube([[0.46, 0.0, 0.14], [0.5, 1.6, 0.1]], [0.03, 0.035], '#8a6a3c', { segs: 5 }); setB(0);
    } else if (kind === 'traveller') {
      blob(-0.3, 0.6, -0.56, 0.3, 1.3, -0.2, 0.45, '#6b4a2b'); tube([[-0.3, 1.38, -0.4], [0.3, 1.38, -0.4]], [0.11, 0.11], '#a8894f', { segs: 8, cap0: 'flat', cap1: 'flat' }); // pack and bedroll
      setB(3); tube([[0.46, 0.0, 0.14], [0.5, 2.0, 0.1]], [0.03, 0.035], '#8a6a3c', { segs: 5 }); setB(0);
      brimHat('#4a3a2a', '#2a1a10', 0.26, 0.28, 0.46);
    } else if (kind === 'alien') { // two antennae with glowing tips, a glowing collar
      setB(1); tube([[-0.14, 1.86, -0.02], [-0.2, 2.26, -0.08]], [0.025, 0.02], '#101828', { segs: 5 }); tube([[0.14, 1.86, -0.02], [0.2, 2.26, -0.08]], [0.025, 0.02], '#101828', { segs: 5 }); ball(-0.21, 2.3, -0.09, 0.075, '#39ff14', { emis: true }); ball(0.21, 2.3, -0.09, 0.075, '#ff2bd6', { emis: true }); setB(0);
      ring(0, 1.26, 0, 0.3, 0.26, 0.035, '#00f5ff', { emis: true });
    } else if (kind === 'veil') { // Halo folk: a long head veil against the dust and a sash
      setB(1); blob(-0.36, 1.05, -0.4, 0.36, 1.92, 0.2, 0.8, '#f0e0c0', { tap: [0.9, 1.0] }); ring(0, 1.8, -0.04, 0.37, 0.33, 0.03, '#c9a45a'); setB(0);
      ring(0, 0.98, 0.02, 0.34, 0.24, 0.035, '#c9a45a');
    } else if (kind === 'reef') { // the reef folk: a string of shells at the throat, woven bands on the arms, a wrap at the waist, a shell and a frond in the hair
      ring(0, 1.42, 0, 0.19, 0.17, 0.022, '#f4efe2'); for (const [x, z] of [[-0.09, 0.15], [0, 0.18], [0.09, 0.15]]) ball(x, 1.38, z, 0.035, '#fff6e6');
      ball(0, 1.31, 0.19, 0.05, '#ff9a7a'); // a piece of coral hangs at the middle
      ring(0, 0.8, 0, 0.27, 0.22, 0.05, '#c96a4a'); plate([[-0.1, 0.78, 0.2], [0.1, 0.78, 0.2], [0.07, 0.5, 0.24], [-0.07, 0.5, 0.24]], 0.02, '#e8dcc0');
      setB(2); ring(-0.5, 0.98, 0, 0.09, 0.09, 0.025, '#d9c08a'); setB(3); ring(0.5, 0.98, 0, 0.09, 0.09, 0.025, '#d9c08a');
      setB(1); ball(0.26, 1.9, 0.1, 0.06, '#fff6e6'); plate([[0.24, 1.92, 0.06], [0.42, 2.12, -0.04], [0.36, 1.9, -0.1]], 0.02, '#3f9a8c'); setB(0);
    } else if (kind === 'merfolk') { // sea people: a fin crest, webbed fins on the arms, scales down the back
      setB(1); plate([[0, 1.84, 0.16], [0, 2.14, 0.0], [0, 2.1, -0.24], [0, 1.82, -0.32]], 0.035, '#6fd0c8', { emis: true }); setB(0);
      setB(2); plate([[-0.42, 1.1, 0], [-0.68, 0.95, -0.05], [-0.66, 0.7, -0.05], [-0.44, 0.75, 0]], 0.025, '#4aa8b8'); setB(3); plate([[0.42, 1.1, 0], [0.68, 0.95, -0.05], [0.66, 0.7, -0.05], [0.44, 0.75, 0]], 0.025, '#4aa8b8'); setB(0);
      for (let i = 0; i < 4; i++) plate([[-0.06, 0.62 + i * 0.16, -0.21], [0.06, 0.62 + i * 0.16, -0.21], [0, 0.74 + i * 0.16, -0.25]], 0.02, '#8fe0d0');
    } else if (kind === 'silas') { // Silas Pennywise: a tall hat with a gold band, a monocle on a chain, a waxed moustache, a brocade waistcoat with a watch chain, a cravat, a cane and a fat purse
      setB(1); disc(0, 1.87, 0, 0.44, 0.04, '#17171f'); blob(-0.29, 1.88, -0.29, 0.29, 2.42, 0.29, 0.4, '#1d1d28', { tap: [1, 1.04] }); ring(0, 1.98, 0, 0.3, 0.3, 0.03, '#d9b24a');
      ring(0.11, 1.6, faceZ(0.11, 1.6) + 0.03, 0.075, 0.075, 0.014, '#d9b24a', null, 'z'); tube([[0.18, 1.56, faceZ(0.18, 1.56) + 0.02], [0.26, 1.42, 0.24], [0.3, 1.3, 0.2]], [0.008, 0.008, 0.008], '#d9b24a', { segs: 4 }); // monocle and chain
      for (const sd of [-1, 1]) tube([[sd * 0.02, 1.49, faceZ(0.02, 1.49) + 0.012], [sd * 0.1, 1.5, faceZ(0.1, 1.5) + 0.012], [sd * 0.17, 1.55, faceZ(0.17, 1.55) + 0.01]], [0.022, 0.018, 0.008], '#2a1a10', { segs: 5, cap0: 'round' }); // the moustache
      setB(0);
      blob(-0.2, 1.2, 0.12, 0.2, 1.34, 0.3, 0.6, '#f1e8d8'); ball(0, 1.26, 0.3, 0.05, '#c9243a'); // cravat and pin
      for (const sd of [-1, 1]) plate([[sd * 0.05, 0.72, 0.29], [sd * 0.32, 0.78, 0.22], [sd * 0.34, 1.2, 0.22], [sd * 0.06, 1.22, 0.29]], 0.02, '#b8963c'); // the waistcoat fronts
      for (const y of [0.85, 0.98, 1.11]) ball(0.0, y, 0.3, 0.025, '#ffe08a');
      tube([[0.02, 1.0, 0.3], [0.15, 0.92, 0.3], [0.28, 0.86, 0.26]], [0.009, 0.009, 0.009], '#ffd75a', { segs: 4 }); ball(0.29, 0.84, 0.26, 0.04, '#ffd75a'); // watch chain and watch
      blob(-0.4, 0.5, 0.02, -0.18, 0.72, 0.26, 0.6, '#5a3a22'); ring(-0.29, 0.7, 0.14, 0.09, 0.1, 0.02, '#c9a45a'); // the purse on the hip
      setB(3); tube([[0.46, 0.55, 0.12], [0.52, 0.0, 0.22]], [0.022, 0.02], '#2a1a10', { segs: 6 }); ball(0.45, 0.58, 0.11, 0.05, '#d9b24a'); setB(0); // the cane
    } else if (kind === 'professor') { // Professor Finch, on top of the scientist's coat: wild white hair, round spectacles, a bow tie, pens in the pocket, a wrench in hand
      setB(1); for (const [x, y, z] of [[-0.26, 1.72, -0.06], [0.26, 1.7, -0.08], [-0.14, 1.84, -0.2], [0.16, 1.86, -0.18], [0, 1.9, -0.26]]) blob(x - 0.1, y - 0.07, z - 0.1, x + 0.1, y + 0.1, z + 0.1, 0.9, '#f2f2ee', { n: 1 });
      for (const sd of [-1, 1]) ring(sd * 0.11, 1.6, faceZ(0.11, 1.6) + 0.03, 0.08, 0.075, 0.012, '#8a7a4a', null, 'z'); tube([[-0.03, 1.6, faceZ(0.03, 1.6) + 0.03], [0.03, 1.6, faceZ(0.03, 1.6) + 0.03]], [0.008, 0.008], '#8a7a4a', { segs: 4 });
      setB(0);
      for (const sd of [-1, 1]) blob(sd * 0.02, 1.2, 0.26, sd * 0.16, 1.3, 0.3, 0.6, '#3a5fb0'); ball(0, 1.25, 0.29, 0.03, '#2a3a70'); // bow tie
      for (let i = 0; i < 3; i++) tube([[-0.24 + i * 0.05, 1.02, 0.29], [-0.24 + i * 0.05, 1.16, 0.29]], [0.012, 0.012], ['#c9243a', '#2a6fc0', '#2a2a30'][i], { segs: 4 }); // pens
      setB(3); tube([[0.46, 0.55, 0.14], [0.5, 0.3, 0.3]], [0.025, 0.02], '#8a8a94', { segs: 6 }); plate([[0.46, 0.3, 0.3], [0.56, 0.22, 0.36], [0.5, 0.12, 0.3], [0.42, 0.18, 0.26]], 0.03, '#8a8a94'); setB(0); // the wrench
    } else if (kind === 'hat') { brimHat('#5a3a22', '#2a1a10', 0.3, 0.28, 0.55);
    } else if (kind === 'star') { ball(-0.2, 1.05, 0.2, 0.06, '#ffd75a', { emis: true });
    } else if (kind === 'warrior') { // war paint, a feathered band, a bead necklace, a spear
      setB(1); for (const sd of [-1, 1]) { const x = sd * 0.16; for (const yy of [1.5, 1.44]) plate([[x - 0.08, yy, faceZ(x - 0.08, yy) + 0.006], [x + 0.08, yy, faceZ(x + 0.08, yy) + 0.006], [x + 0.08, yy - 0.03, faceZ(x + 0.08, yy - 0.03) + 0.006], [x - 0.08, yy - 0.03, faceZ(x - 0.08, yy - 0.03) + 0.006]], 0.01, yy > 1.47 ? '#e0302a' : '#f0e0a0'); }
      ring(0, 1.74, -0.02, 0.3, 0.31, 0.035, '#8a2a1a'); for (let i = 0; i < 3; i++) feather(-0.12 + i * 0.12, 1.78, -0.26, 0.5 + (i % 2) * 0.15, i % 2 ? '#f0e0a0' : '#e0302a', (i - 1) * 0.25); setB(0);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; ball(Math.sin(a) * 0.24, 1.12 - Math.cos(a) * 0.1, Math.cos(a) * 0.22, 0.03, i % 2 ? '#f0e0a0' : '#2a6fc0', { n: 1 }); }
      setB(3); tube([[0.46, 0.0, 0.14], [0.5, 2.3, 0.08]], [0.028, 0.025], '#6b4a2b', { segs: 6 }); plate([[0.5, 2.3, 0.08], [0.56, 2.42, 0.08], [0.5, 2.68, 0.08], [0.44, 2.42, 0.08]], 0.02, '#c8c8d0'); setB(0);
    } else if (kind === 'scientist') { // a long coat, goggles pushed up, a clipboard
      blob(-0.36, 0.26, -0.26, 0.36, 1.3, 0.26, 0.45, '#e8e8f0', { tap: [1.05, 0.9] }); plate([[-0.04, 0.3, 0.27], [0.04, 0.3, 0.27], [0.04, 1.2, 0.26], [-0.04, 1.2, 0.26]], 0.012, '#c8c8d8');
      setB(1); ring(-0.11, 1.8, 0.2, 0.08, 0.07, 0.02, '#3a3a4a', null, 'z'); ring(0.11, 1.8, 0.2, 0.08, 0.07, 0.02, '#3a3a4a', null, 'z'); ball(-0.11, 1.8, 0.2, 0.065, '#7ad7ff', { emis: true, n: 2 }); ball(0.11, 1.8, 0.2, 0.065, '#7ad7ff', { emis: true, n: 2 }); setB(0);
      setB(2); plate([[-0.5, 0.56, 0.12], [-0.3, 0.56, 0.16], [-0.3, 0.9, 0.16], [-0.5, 0.9, 0.12]], 0.02, '#c9a45a'); setB(0);
    } else if (kind === 'lamp') { // a miner's helmet with a lamp
      setB(1); blob(-0.32, 1.78, -0.32, 0.32, 2.06, 0.32, 0.9, '#c9b36a', { tap: [1, 0.8] }); ball(0, 1.9, 0.3, 0.07, '#fff2a0', { emis: true }); setB(0);
    } else if (kind === 'mask') { // a diver's mask and a tank
      setB(1); plate([[-0.22, 1.5, 0.27], [0.22, 1.5, 0.27], [0.24, 1.7, 0.25], [-0.24, 1.7, 0.25]], 0.03, '#9fd8ff', { emis: true }); ring(0, 1.6, 0, 0.29, 0.3, 0.018, '#2a2a30'); setB(0);
      tube([[0, 0.72, -0.32], [0, 1.32, -0.32]], [0.14, 0.14], '#b8bcc4', { segs: 8, cap0: 'round', cap1: 'round' });
    } else if (kind === 'visor') { // a round helmet with a glowing visor, a pack
      setB(1); blob(-0.34, 1.26, -0.34, 0.34, 1.98, 0.34, 0.95, '#e8f0ff'); plate([[-0.24, 1.46, 0.33], [0.24, 1.46, 0.33], [0.26, 1.7, 0.3], [-0.26, 1.7, 0.3]], 0.03, '#7ad7ff', { emis: true }); setB(0);
      blob(-0.22, 0.7, -0.5, 0.22, 1.3, -0.3, 0.4, '#b8c4d8');
    } else if (kind === 'crown') { // a crown and a cape
      setB(1); ring(0, 1.9, -0.02, 0.27, 0.28, 0.05, '#ffd25a', { emis: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone([Math.cos(a) * 0.26, 1.92, -0.02 + Math.sin(a) * 0.27], [Math.cos(a) * 0.15, 1, Math.sin(a) * 0.15], 0.2, 0.045, '#ffe08a', { emis: true }); } setB(0);
      plate([[-0.36, 1.22, -0.3], [0.36, 1.22, -0.3], [0.42, 0.25, -0.42], [-0.42, 0.25, -0.42]], 0.03, '#5a1a8a');
    } else if (kind === 'wanderer') { // a satchel on a strap, a scarf
      blob(-0.5, 0.6, -0.14, -0.2, 0.92, 0.2, 0.35, '#6b4a2b'); tube([[0.3, 1.26, 0.1], [-0.32, 0.9, 0.2]], [0.025, 0.025], '#4a3018', { segs: 4 });
      ring(0, 1.25, 0, 0.26, 0.24, 0.06, '#c94c4c'); plate([[-0.12, 1.2, -0.26], [0.0, 1.2, -0.3], [0.04, 0.8, -0.36], [-0.1, 0.8, -0.34]], 0.03, '#c94c4c');
    }
    return H.done();
  }
  // ---- what a Kin wears: scarves, coats, hats and prizes, cut to its own shape and bound to its bones so they move with it ----
  // landmarks come from the parts themselves: the head's box (bone 1) and the body's (bone 0); a shape without a head uses the top of its body
  function landmarks(m) {
    const bb = (pred) => { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, n = 0; for (const b of m.boxes) { if (!pred(b)) continue; n++; x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); z0 = Math.min(z0, b.z); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); z1 = Math.max(z1, b.z + b.d); } return n ? { x0, y0, z0, x1, y1, z1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0, d: z1 - z0 } : null; };
    const headIdx = m.bones.findIndex(b => b && b.kind === 'head');
    let body = bb(b => (b.bone || 0) === 0) || bb(() => true); let head = headIdx > 0 ? bb(b => b.bone === headIdx) : null;
    /* what clothes hang on is the torso, not the box round every spine, tail and peak: the biggest rounded piece of the body, if it has one */
    { let big = null; for (const b of m.boxes) if ((b.bone || 0) === 0 && b.k === 'blob' && !(m.native && b.emis) && b.w && b.h && b.d && (!big || b.w * b.h * b.d > big.w * big.h * big.d)) big = b;
      if (m.native && m.fitBody) { const f = m.fitBody; big = { x: f[0], y: f[1], z: f[2], w: f[3] - f[0], h: f[4] - f[1], d: f[5] - f[2], round: 1 }; }
      if (m.native && !big) for (const b of m.boxes) if (b.k === 'blob' && !b.emis && b.w && b.h && b.d && (!big || b.w * b.h * b.d > big.w * big.h * big.d)) big = b; /* the Moon's and the Halo's Kin wear rings, rays and moons: none of that is the body */
      if (big && (m.native || big.w * big.h * big.d > body.w * body.h * body.d * 0.12)) body = { x0: big.x, y0: big.y, z0: big.z, x1: big.x + big.w, y1: big.y + big.h, z1: big.z + big.d, cx: big.x + big.w / 2, cy: big.y + big.h / 2, cz: big.z + big.d / 2, w: big.w, h: big.h, d: big.d, torso: true, round: big.round }; }
    if (!head || head.w < 0.08) { // no head of its own: the top of the body's main mass stands in for it (horns and spines do not count)
      let bp = m.boxes.filter(b => (b.bone || 0) === 0); if (m.native) { const bl2 = m.boxes.filter(b => b.k === 'blob' && !b.emis && b.y + b.h <= body.y1 + body.h * 0.6 && b.x + b.w > body.x0 && b.x < body.x1 && b.z + b.d > body.z0 && b.z < body.z1); if (bl2.length) bp = bl2; } const big = Math.max(...bp.map(b => b.w * b.d)); let t = body.y1; { let tt = -1e9; for (const b of bp) if (b.w * b.d >= big * 0.3) tt = Math.max(tt, b.y + b.h); if (tt > -1e8) t = tt; }
      head = { x0: body.cx - body.w * 0.3, x1: body.cx + body.w * 0.3, y0: t - body.h * 0.35, y1: t, z0: body.cz, z1: body.z1, cx: body.cx, cy: t - body.h * 0.17, cz: body.cz + body.d * 0.25, w: body.w * 0.6, h: body.h * 0.35, d: body.d * 0.5, bone: 0, fake: true }; } else head.bone = headIdx;
    // the crown of the head: the top of its main mass, not of a horn, an ear or a halo. Parts with a small footprint do not count
    if (!head.fake) { let hp = m.boxes.filter(b => b.bone === headIdx && b.k === 'blob' && !(m.native && b.emis)); if (!hp.length) hp = m.boxes.filter(b => b.bone === headIdx); /* the skull, not the horns: only rounded pieces count toward the crown */ const big = Math.max(...hp.map(b => b.w * b.d)); let t = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const b of hp) if (b.w * b.d >= big * 0.3) { t = Math.max(t, b.y + b.h); x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); z0 = Math.min(z0, b.z); z1 = Math.max(z1, b.z + b.d); } if (t > -1e8) { head.y1 = t; head.x0 = x0; head.x1 = x1; head.z0 = z0; head.z1 = z1; head.w = x1 - x0; head.d = z1 - z0; head.cx = (x0 + x1) / 2; head.cz = (z0 + z1) / 2; head.h = head.y1 - head.y0; head.cy = (head.y0 + head.y1) / 2; } }
    const hr = Math.max(0.08, Math.max(head.w, head.d) / 2); // the head's radius
    let neck = head.fake ? { x: body.cx, y: body.y1 - body.h * 0.3, z: body.cz + body.d * 0.1 } : { x: head.cx, y: Math.max(head.y0, body.y1 - 0.08), z: head.cz - head.d * 0.15 }; // where a collar sits
    if (m.native) { if (head.fake) neck.y = body.y0 + body.h * 0.5; else if (neck.y > head.y1) neck.y = head.y0 + head.h * 0.3; } /* a round body wears its collar as a belt; a head carried low wears it on the head's own neck */
    const nr = head.fake ? Math.max(body.w, body.d) * (m.native ? 0.47 : 0.42) : Math.max(0.08, Math.min(hr * 0.95, Math.max(body.w, body.d) * 0.45)); // and how wide
    const long = m.shape === 'fish' || m.shape === 'serpent' || (body.d > body.h * 1.7 && body.d > body.w * 1.7); /* a fish, an eel, a millipede: things go round it, not down it */
    return { body, head, hr, neck, nr: head.fake && long ? Math.min(nr, Math.max(body.w, body.h) * 0.55) : nr, long };
  }
  /* the three tyrants off Earth: the same creatures, kitted for the place. Moon: a pressure rig (collar ring, back pack with a cold light, hoses over the shoulders, a chest unit, an aerial). Halo: road leathers (goggles pushed up, a spiked shoulder, a red dust scarf, a bandolier) */
  function tyrSuit(m, kind) { const L = landmarks(m), { body, head, hr, neck, nr } = L; if (!body || !head) return m; const H = partHelpers({ scale: 1, boxes: m.boxes, height: m.height }), { blob, ball, tube, ring } = H, onHead = () => { H.bone = head.bone || 0; }, onBody = () => { H.bone = 0; };
    const w = body.w, h = body.h, cx = body.cx, cy = body.cy, top = head.y1, ny = neck && neck.y != null ? neck.y : body.y1, nz = neck && neck.z != null ? neck.z : body.cz, r0 = Math.max(0.08, nr || hr * 0.6);
    if (kind === 'moon') { const sil = '#cfd6e2', sil2 = '#8d97aa', cy2 = '#7df0ff';
      onBody(); blob(cx - w * 0.3, cy - h * 0.12, body.z0 - 0.17, cx + w * 0.3, cy + h * 0.34, body.z0 + 0.05, 0.45, sil, { n: 2 }); ball(cx, cy + h * 0.16, body.z0 - 0.18, 0.045, cy2, { emis: true });
      for (const sx of [-1, 1]) tube([[cx + sx * w * 0.2, cy + h * 0.3, body.z0 - 0.05], [cx + sx * w * 0.32, body.y1 + 0.05, body.cz], [cx + sx * w * 0.2, cy + h * 0.22, body.z1 + 0.02]], [0.032, 0.032, 0.032], sil2, { segs: 6 });
      blob(cx - 0.1, cy + h * 0.02, body.z1 - 0.02, cx + 0.1, cy + h * 0.02 + 0.13, body.z1 + 0.05, 0.3, sil, { n: 2 }); [cy2, '#ff9ad8', '#ffe27a'].forEach((c, i) => ball(cx - 0.055 + i * 0.055, cy + h * 0.02 + 0.065, body.z1 + 0.055, 0.018, c, { emis: true }));
      ring(cx, ny, nz, r0 * 1.3, r0 * 1.3, 0.05, sil); for (const sx of [-1, 1]) ball(cx + sx * w * 0.46, body.y1 - h * 0.14, body.cz, w * 0.13, sil, { n: 2 });
      onHead(); tube([[head.cx + hr * 0.45, top - 0.03, head.cz], [head.cx + hr * 0.55, top + 0.3, head.cz - 0.05]], [0.014, 0.01], sil2, { segs: 5 }); ball(head.cx + hr * 0.55, top + 0.32, head.cz - 0.05, 0.04, cy2, { emis: true }); }
    else { const rust = '#7d4226', lea = '#3c2a1e', lens = '#15171c', steel = '#6a6d74', bone = '#e6dcbc', red = '#b03a2a';
      onHead(); const gy = top - hr * 0.3; ring(head.cx, gy, head.cz, head.w * 0.52, head.d * 0.52, 0.028, lea); for (const sx of [-1, 1]) { ball(head.cx + sx * hr * 0.4, gy + 0.02, head.z1 - 0.01, hr * 0.27, rust, { n: 2 }); ball(head.cx + sx * hr * 0.4, gy + 0.02, head.z1 + hr * 0.07, hr * 0.2, lens, { n: 2 }); }
      onBody(); const sx0 = body.x1 - 0.02, sy0 = body.y1 - h * 0.1; ball(sx0, sy0, body.cz, w * 0.2, rust, { n: 2 }); for (const [a, b, c] of [[0.8, 0.6, 0], [0.4, 0.9, 0.3], [0.5, 0.8, -0.35]]) tube([[sx0 + a * w * 0.15, sy0 + b * w * 0.15, body.cz + c * w * 0.2], [sx0 + a * w * 0.42, sy0 + b * w * 0.42, body.cz + c * w * 0.5]], [0.04, 0.004], bone, { segs: 5 });
      ring(cx, ny, nz, r0 * 1.35, r0 * 1.35, 0.07, red); tube([[cx - r0, ny, nz - r0], [cx - r0 * 1.6, ny - 0.14, nz - r0 - 0.2], [cx - r0 * 1.8, ny - 0.34, nz - r0 - 0.3]], [0.055, 0.05, 0.02], red, { segs: 6 });
      const A = [body.x0 + w * 0.14, body.y1 - h * 0.12, body.z1 + 0.02], Bp = [body.x1 - w * 0.14, body.y0 + h * 0.3, body.z1 + 0.02], Mi = [cx, (A[1] + Bp[1]) / 2, body.z1 + 0.06]; tube([A, Mi, Bp], [0.035, 0.035, 0.035], lea, { segs: 6 }); for (const t of [0.25, 0.5, 0.75]) ball(A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t, body.z1 + 0.085, 0.026, steel); }
    H.bone = 0; m.height = Math.max(m.height, ...m.boxes.map(b => b.y + b.h)); return m; }
  function dress(m, wear) {
    if (!wear || !wear.item || wear.item === 'none') return m;
    const L = landmarks(m); const { body, head, hr, neck, nr, long } = L; const col = wear.col || '#c94c4c'; const dark = U.rgbToHex(U.hexToRgb(col).map(c => c * 0.6)); // parts carry hex colours
    const gold = '#ffd14d', green = '#4d853d', red = '#c73833', blue = '#4d75cc', IRON = '#2b2733', IRON2 = '#4a4458', VIO = '#b874ff', CAPE = '#5c1a34';
    const H = partHelpers({ scale: 1, boxes: m.boxes, height: m.height }); const { blob, ball, tube, plate, ring, cone, disc, ribbon } = H;
    const discZ = (x, y, z, r, th, c, o) => blob(x - r, y - r, z - th / 2, x + r, y + r, z + th / 2, 1, c, Object.assign({ n: 4 }, o || {})); // a disc standing up, facing forward (a badge on the chest)
    const onHead = () => { H.bone = head.bone; }, onBody = () => { H.bone = 0; };
    const top = head.y1 + 0.005, front = body.z1;
    const lying = !long && body.d > body.h * 1.1; /* a four-legged body: its back is level, so a sash or a medal goes round it like a dog's collar, not down its front */
    if (!long && head.fake && (wear.item === 'sash' || wear.item === 'medal')) { /* a body with no head of its own (a coal, an orb): worn as a belt round the middle */
      onBody(); const y = body.y0 + body.h * (wear.item === 'sash' ? 0.3 : 0.36), rx = body.w * 0.54, rz = body.d * 0.54; { const th = wear.item === 'sash' ? 0.05 : 0.02; if (body.round != null && body.round < 0.6) { const hx = body.w / 2 + th * 1.3, hz = body.d / 2 + th * 1.3, c = Math.min(hx, hz) * 0.25; const pts = [[hx - c, hz], [-hx + c, hz], [-hx, hz - c], [-hx, -hz + c], [-hx + c, -hz], [hx - c, -hz], [hx, -hz + c], [hx, hz - c], [hx - c, hz]].map(q => [body.cx + q[0], y, body.cz + q[1]]); tube(pts, pts.map(() => th), red, { cap0: 'none', cap1: 'none', segs: 6 }); } /* a square body gets a square belt */ else ring(body.cx, y, body.cz, rx, rz, th, red); } discZ(body.cx, y - (wear.item === 'sash' ? 0 : 0.05), body.z1 + 0.03, wear.item === 'sash' ? 0.05 : 0.06, 0.025, gold);
      m.height = Math.max(m.height, ...m.boxes.map(b => b.y + b.h)); return m; }
    if ((long && ['scarf', 'coat', 'collar', 'sash', 'medal', 'tyrant', 'bound'].includes(wear.item)) || (lying && !head.fake && ['sash', 'medal', 'tyrant', 'bound'].includes(wear.item)) || (head.fake && (wear.item === 'tyrant' || wear.item === 'bound'))) { /* on a long body these become bands round it, a third of the way back from the nose */
      onBody(); const zc = lying ? body.cz + body.d * (wear.item === 'medal' ? 0.3 : 0.05) : head.fake ? body.cz - body.d * 0.05 : Math.min(neck.z - nr * 0.9, body.z1 - body.d * 0.25); let rx = (head.fake ? body.w : Math.min(body.w, hr * 2.2)) * 0.52, ry = (head.fake ? body.h : Math.min(body.h, hr * 2.2)) * 0.52, cy = head.fake ? body.cy : neck.y - ry * 0.3, cx = body.cx;
      { let best = 0; for (const b of m.boxes) { if ((b.bone || 0) !== 0) continue; /* the body's own section where the band goes: the fattest piece of it that passes that point */
          if (b.k === 'tube' && b.path) { let bi = 0, bd = 1e9; b.path.forEach((q, i) => { const dd = Math.abs(q[2] - zc); if (dd < bd) { bd = dd; bi = i; } }); const r0 = b.radii[bi], r = Array.isArray(r0) ? Math.max(r0[0], r0[1]) : r0; if (bd < 0.25 && r > best) { best = r; cx = b.path[bi][0]; cy = b.path[bi][1]; rx = Array.isArray(r0) ? r0[0] : r0; ry = Array.isArray(r0) ? r0[1] : r0; } }
          else if (b.k === 'blob' && b.w && zc > b.z && zc < b.z + b.d) { const q = (zc - b.z - b.d / 2) / (b.d / 2), f = Math.sqrt(Math.max(0.05, 1 - q * q)), r = Math.max(b.w, b.h) / 2 * f; if (r > best) { best = r; cx = b.x + b.w / 2; cy = b.y + b.h / 2; rx = b.w / 2 * f; ry = b.h / 2 * f; } } } }
      const band = (z, th, c) => ring(cx, cy, z, rx + th * 0.4, ry + th * 0.4, th, c, null, 'z');
      if (wear.item === 'bound' || wear.item === 'tyrant') { const big = wear.item === 'tyrant', th = big ? 0.06 : 0.045; band(zc, th, IRON); if (big) band(zc - 0.13, 0.035, IRON); /* the Binding worn by a body with no shoulders to hang it on: an iron band round it, spiked, the shard of crystal standing up out of the top */
        for (let i = 0; i < (big ? 8 : 5); i++) { const a = i / (big ? 8 : 5) * Math.PI * 2 + 0.6, c = Math.cos(a), sn = Math.sin(a); if (sn > 0.85) continue; cone([cx + c * (rx + th * 0.4), cy + sn * (ry + th * 0.4), zc], [c, sn, 0], big ? 0.13 : 0.08, 0.03, IRON2); }
        cone([cx, cy + ry + th * 0.3, zc], [0, 1, 0.1], big ? 0.26 : 0.15, big ? 0.07 : 0.045, VIO, { emis: true }); if (big) for (const sx of [-1, 1]) cone([cx + sx * 0.06, cy + ry + th * 0.3, zc - 0.03], [sx * 0.5, 1, 0], 0.14, 0.04, VIO, { emis: true });
        if (big && !head.fake) { onHead(); ring(head.cx, top + 0.005, head.cz, hr * 0.8, hr * 0.8, 0.045, IRON); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.2; cone([head.cx + Math.cos(a) * hr * 0.8, top + 0.03, head.cz + Math.sin(a) * hr * 0.8], [Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25], hr * (i % 2 ? 0.8 : 0.5), 0.045, IRON2); } ball(head.cx, top + 0.05, head.cz + hr * 0.8, 0.05, VIO, { emis: true }); } }
      else if (wear.item === 'scarf') { band(zc, nr * 0.2 + 0.02, col); ribbon([[cx + rx * 0.4, cy + ry, zc], [cx + rx * 0.7, cy + ry * 0.9, zc - 0.18], [cx + rx * 0.8, cy + ry * 0.5, zc - 0.34]], [0.07, 0.075, 0.06], col, { droop: 0.3 }); }
      else if (wear.item === 'coat') { for (let i = 0; i < 4; i++) band(zc - i * 0.075, 0.045, i % 3 === 0 ? dark : col); ball(cx, cy + ry + 0.03, zc + 0.05, 0.03, gold); }
      else if (wear.item === 'collar') { band(zc, 0.03, col); ball(cx, cy - ry - 0.03, zc, 0.04, gold); }
      else if (wear.item === 'sash') { band(zc, 0.05, red); ball(cx + rx + 0.04, cy, zc, 0.04, gold); }
      else { band(zc, 0.028, red); for (const sx of [-1, 1]) { ball(cx + sx * (rx + 0.05), cy - ry * 0.25, zc, 0.055, gold); ball(cx + sx * (rx + 0.085), cy - ry * 0.25, zc, 0.03, '#fff1a8'); } } /* a collar with the medal hanging at each side, where it can be seen */
      m.height = Math.max(m.height, ...m.boxes.map(b => b.y + b.h)); return m; }
    switch (wear.item) {
      case 'scarf': { onBody(); ring(neck.x, neck.y, neck.z, nr * 1.08, nr * 1.08, nr * 0.24, col); // a wound ring at the neck and a tail hanging down the back
        ribbon([[neck.x + nr * 0.1, neck.y, neck.z - nr * 0.9], [neck.x + nr * 0.3, neck.y - nr * 0.9, neck.z - nr * 1.1], [neck.x + nr * 0.45, neck.y - nr * 1.9, neck.z - nr * 0.95]], [nr * 0.5, nr * 0.55, nr * 0.42], col, { droop: 0.3 }); break; }
      case 'coat': { onBody(); const capY = head.fake ? body.y0 + body.h * 0.78 : Math.min(body.y1 + 0.035, neck.y + 0.03); const t = Math.min(capY - 0.12, body.y0 + body.h * 0.42); blob(body.x0 - 0.03, t, body.z0 - 0.02, body.x1 + 0.03, capY, body.cz + body.d * 0.3, 0.6, col, { n: 3 }); // a little coat over the back and shoulders, up to the neck and no further
        if (!head.fake && neck.y < head.cy) ring(neck.x, neck.y + 0.01, neck.z, nr * 1.12, nr * 1.12, nr * 0.16, dark); ball(body.cx, body.cy + body.h * 0.1, front + 0.015, 0.03, gold); break; }
      case 'hat': { onHead(); disc(head.cx, top + 0.02, head.cz, hr * 1.15, 0.04, dark); blob(head.cx - hr * 0.68, top + 0.03, head.cz - hr * 0.68, head.cx + hr * 0.68, top + 0.03 + hr * 0.95, head.cz + hr * 0.68, 0.55, col, { tap: [1, 0.86] }); ring(head.cx, top + 0.03 + hr * 0.22, head.cz, hr * 0.69, hr * 0.69, 0.022, gold); break; }
      case 'bow': { onHead(); const y = top + hr * 0.12, x = head.cx + hr * 0.35, z = head.cz; for (const sx of [-1, 1]) blob(x + (sx < 0 ? -hr * 0.42 : 0.02), y - hr * 0.16, z - hr * 0.22, x + (sx < 0 ? -0.02 : hr * 0.42), y + hr * 0.16, z + hr * 0.22, 0.7, col, { n: 2 }); ball(x, y, z, hr * 0.12, dark); break; }
      case 'crown': { onHead(); ring(head.cx, top + 0.01, head.cz, hr * 0.72, hr * 0.72, 0.035, gold); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone([head.cx + Math.cos(a) * hr * 0.72, top + 0.03, head.cz + Math.sin(a) * hr * 0.72], [0, 1, 0], hr * 0.4, 0.035, gold); } ball(head.cx, top + 0.02 + hr * 0.1, head.cz + hr * 0.72, 0.035, col, { emis: true }); break; }
      case 'bound': { onBody(); ring(neck.x, neck.y, neck.z, nr * 1.1, nr * 1.1, nr * 0.2 + 0.015, IRON); // a Kin under the Binding: an iron collar it did not choose, a splinter of the crystal alight at its throat, a spike each side
        cone([neck.x, neck.y - nr * 0.1, neck.z + nr * 1.1], [0, -0.5, 1], 0.13, 0.045, VIO, { emis: true }); for (const sx of [-1, 1]) cone([neck.x + sx * nr * 1.1, neck.y, neck.z], [sx, 0.35, 0], 0.09, 0.03, IRON2); break; }
      case 'tyrant': { // the one the Kinmaster left in charge: an iron crown with points like broken teeth, the shard of the Binding set in iron on its chest and strapped there, iron on its shoulders, a torn cloak down its back
        if (!m.noCrown) { onHead(); ring(head.cx, top + 0.005, head.cz, hr * 0.8, hr * 0.8, 0.045, IRON); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.2; cone([head.cx + Math.cos(a) * hr * 0.8, top + 0.03, head.cz + Math.sin(a) * hr * 0.8], [Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25], hr * (i % 2 ? 0.8 : 0.5), 0.045, IRON2); } ball(head.cx, top + 0.05, head.cz + hr * 0.8, 0.05, VIO, { emis: true }); }
        onBody(); const cyy = body.cy + body.h * 0.14, pr = Math.min(0.2, body.w * 0.3);
        ring(body.cx, cyy + 0.02, body.cz, body.w * 0.55, body.d * 0.55, 0.035, IRON); ring(body.cx, cyy - body.h * 0.2, body.cz, body.w * 0.55, body.d * 0.55, 0.03, IRON);
        discZ(body.cx, cyy, front + 0.02, pr, 0.04, IRON); cone([body.cx, cyy - pr * 0.7, front + 0.05], [0, 1, 0.12], pr * 1.9, pr * 0.42, VIO, { emis: true }); cone([body.cx - pr * 0.35, cyy - pr * 0.5, front + 0.045], [-0.35, 1, 0.1], pr * 1.1, pr * 0.26, VIO, { emis: true }); cone([body.cx + pr * 0.38, cyy - pr * 0.5, front + 0.045], [0.4, 1, 0.1], pr * 0.9, pr * 0.22, VIO, { emis: true });
        for (const sx of [-1, 1]) { const x = sx < 0 ? body.x0 + 0.02 : body.x1 - 0.02; blob(x - 0.13, body.y1 - 0.17, body.cz - 0.14, x + 0.13, body.y1 + 0.03, body.cz + 0.14, 0.8, IRON2, { n: 3 }); cone([x + sx * 0.05, body.y1 - 0.02, body.cz], [sx * 0.8, 1, 0], 0.2, 0.05, IRON); cone([x + sx * 0.1, body.y1 - 0.08, body.cz + 0.06], [sx, 0.4, 0.3], 0.13, 0.035, IRON); }
        for (const [sx, len, c] of [[-0.22, 1.0, CAPE], [0.2, 0.86, '#461226'], [0, 0.7, CAPE]]) { const x = body.cx + sx * body.w; ribbon([[x, body.y1 - 0.04, body.z0 - 0.01], [x * 1.05, body.cy, body.z0 - 0.09], [x * 1.1, body.y1 - (body.y1 - body.y0 + 0.12) * len, body.z0 - 0.17]], [body.w * 0.26, body.w * 0.3, body.w * 0.2], c, { droop: 0.2 }); }
        break; }
      case 'collar': { onBody(); ring(neck.x, neck.y, neck.z, nr * 1.05, nr * 1.05, nr * 0.12, col); discZ(neck.x, neck.y - nr * 0.2, neck.z + nr * 1.02, 0.045, 0.02, gold); break; }
      case 'rosette': { onBody(); const y = body.cy + body.h * 0.15; discZ(body.cx, y, front + 0.02, 0.09, 0.03, blue); discZ(body.cx, y, front + 0.045, 0.045, 0.02, gold); // a show rosette on the chest, two tails below
        for (const sx of [-1, 1]) ribbon([[body.cx + sx * 0.03, y - 0.06, front + 0.03], [body.cx + sx * 0.05, y - 0.22, front + 0.03]], [0.035, 0.03], blue, {}); break; }
      case 'sash': { onBody(); ribbon([[body.x1 * 0.75, body.y1 - 0.03, body.cz], [body.x1 * 0.6, body.y1 - 0.05, front + 0.02], [body.cx, body.cy, front + 0.025], [body.x0 * 0.6, body.y0 + body.h * 0.2, front + 0.02]], [0.08, 0.1, 0.11, 0.09], red, {}); ball(body.x0 * 0.55, body.y0 + body.h * 0.2, front + 0.03, 0.04, gold); break; }
      case 'laurelk': { onHead(); ring(head.cx, top + 0.01, head.cz, hr * 0.78, hr * 0.78, 0.03, green); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3; const x = head.cx + Math.cos(a) * hr * 0.78, z = head.cz + Math.sin(a) * hr * 0.78; plate([[x, top + 0.01, z], [x + Math.cos(a + 1.2) * 0.07, top + 0.05, z + Math.sin(a + 1.2) * 0.07], [x + Math.cos(a + 0.5) * 0.12, top + 0.02, z + Math.sin(a + 0.5) * 0.12]], 0.012, green); } break; }
      case 'medal': { onBody(); const y = body.cy + body.h * 0.05; tube([[neck.x - nr * 0.7, neck.y, neck.z + nr * 0.3], [body.cx, y + 0.02, front + 0.02], [neck.x + nr * 0.7, neck.y, neck.z + nr * 0.3]], [0.018, 0.018, 0.018], red, { segs: 5 }); discZ(body.cx, y - 0.03, front + 0.03, 0.055, 0.02, gold); ball(body.cx, y - 0.03, front + 0.045, 0.02, '#fffbe6', { emis: true }); break; }
    }
    m.height = Math.max(m.height, ...m.boxes.map(b => b.y + b.h));
    return m;
  }
  function wearKey(wear) { return wear && wear.item && wear.item !== 'none' ? ':w' + wear.item + (wear.col || '') : ''; }
  function buildMesh(mb, m) {
    const busy = m.boxes.length > 130; /* a body made of a great many small pieces (scales, spines, plates) spends fewer facets on each: nobody sees them, and the phone draws every one */
    const stoop = m.stoop || 0, hipY = 0.62 * (m.scale || 1); /* a stoop: all that is above the hips turns forward about them, whatever was put on the figure and whenever */
    if (stoop && !m._stooped) { m._stooped = true; const c = Math.cos(stoop), sn = Math.sin(stoop); for (const bn of m.bones) if (bn && bn.piv && bn.piv[1] > hipY) { const y = bn.piv[1] - hipY, z = bn.piv[2]; bn.piv = [bn.piv[0], hipY + y * c - z * sn, y * sn + z * c]; } }
    for (const b of m.boxes) { const lean = stoop && !b.noStoop && b.y + b.h / 2 > hipY; if (lean) { mb.push(); mb.rotate(stoop, 0, 0, [0, hipY, 0]); }
      mb.setBone(b.bone || 0); const col = U.hexToRgb(b.c); const o = Object.assign({ emis: !!b.emis }, b.o || {});
      if (b.rot) { mb.push(); mb.rotate(b.rot.rx || 0, b.rot.ry || 0, b.rot.rz || 0, b.rot.piv); }
      if (b.k === 'blob' && b.round > 0.01) { const sz = Math.max(b.w, b.h, b.d) / 2, lg = (typeof window !== 'undefined' && window.__lowGeo) || (b.o && b.o.n && b.o.n <= 2 && sz < 0.26 && !(typeof window !== 'undefined' && window.__fine)); /* a piece its design marked as plain (a scale, a puff, one of dozens) is rounded, but not as finely as a body */ o.n = Math.max(o.n || 0, lg ? (sz >= 0.26 ? 6 : sz >= 0.1 ? 4 : 3) : sz >= 0.26 ? 9 : sz >= 0.1 ? (busy ? 5 : 6) : sz >= 0.04 && !busy ? 4 : 3); if (busy && sz < 0.1 && o.n > 3) o.n = 3; } /* rounder forms: no visible facets on a body */
      if (b.k === 'tube') { let mr = 0; for (const r of b.radii) mr = Math.max(mr, Array.isArray(r) ? Math.max(r[0], r[1]) : r); o.segs = Math.max(o.segs || 8, mr >= 0.12 ? 14 : mr >= 0.05 ? 10 : 6); }
      if (b.k === 'blob') mb.blob(b.x, b.y, b.z, b.x + b.w, b.y + b.h, b.z + b.d, b.round, col, o);
      else if (b.k === 'tube') mb.tube(b.path, b.radii, col, o);
      else if (b.k === 'plate') mb.plate(b.pts, b.t, col, o);
      else if (b.k === 'ribbon') mb.ribbon(b.spine, b.widths, col, o);
      else mb.box(b.x, b.y, b.z, b.x + b.w, b.y + b.h, b.z + b.d, col, 1, !!b.emis);
      if (b.rot) mb.pop(); if (lean) mb.pop();
    }
    mb.setBone(0);
  }
  // an egg: the shell in the Kin's body colour with its accent in spots, rings or a zigzag by rarity, a glint, resting on a little nest of straw.
  // A hatching egg (crack 0..1) shows a crack growing round it and light inside
  function eggModel(sp, opts = {}) {
    const C = sp.colors || { body: '#e8d6a8', accent: '#b89a60', dark: '#5a4a30' }; const r = Math.max(0, Math.min(4, sp.rarity || 0)); const crack = opts.crack || 0;
    const shell = hexMix(C.body, '#ffffff', 0.25), mark = C.accent, dark = hexMix(C.dark || '#333333', '#000000', 0.2);
    const m = { kind: 'egg', scale: 1, boxes: [], height: 0.62, radius: 0.24, hover: 0, bones: [{ kind: 'body', piv: [0, 0, 0] }] };
    const H = partHelpers(m);
    H.blob(-0.22, 0.06, -0.22, 0.22, 0.6, 0.22, 1, shell, { n: 5, tap: [1, 0.72] });
    const sd = (sp.seed || 1) * 7;
    if (r === 0) for (let i = 0; i < 7; i++) { const a = U.hash3(sd, i, 1, 3) * 6.283, y = 0.16 + U.hash3(sd, i, 2, 3) * 0.34; const rr = 0.215 * (1 - Math.pow(Math.abs(y - 0.33) / 0.3, 2) * 0.6); H.ball(Math.cos(a) * rr, y, Math.sin(a) * rr, 0.035 + U.hash3(sd, i, 3, 3) * 0.02, mark, { n: 1 }); } // spots
    else if (r === 1) for (const y of [0.22, 0.4]) H.ring(0, y, 0, 0.222 * (1 - Math.pow(Math.abs(y - 0.33) / 0.3, 2) * 0.6), 0.222 * (1 - Math.pow(Math.abs(y - 0.33) / 0.3, 2) * 0.6), 0.02, mark); // bands
    else if (r === 2) for (let i = 0; i < 10; i++) { const a0 = i / 10 * 6.283, a1 = (i + 1) / 10 * 6.283; const up = i % 2; const rr = 0.225; H.plate([[Math.cos(a0) * rr, up ? 0.26 : 0.36, Math.sin(a0) * rr], [Math.cos(a1) * rr, up ? 0.36 : 0.26, Math.sin(a1) * rr], [Math.cos(a1) * rr * 0.98, (up ? 0.36 : 0.26) - 0.05, Math.sin(a1) * rr * 0.98], [Math.cos(a0) * rr * 0.98, (up ? 0.26 : 0.36) - 0.05, Math.sin(a0) * rr * 0.98]], 0.006, mark); } // zigzag
    else if (r === 3) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; const x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2; H.plate([[x * 1.05, 0.44, z * 1.05], [x * 0.8 + Math.sin(a) * 0.06, 0.3, z * 0.8 - Math.cos(a) * 0.06], [x * 1.1, 0.2, z * 1.1], [x * 0.8 - Math.sin(a) * 0.06, 0.3, z * 0.8 + Math.cos(a) * 0.06]], 0.006, mark); } } // leaves
    else { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; H.ball(Math.cos(a) * 0.2, 0.33 + Math.sin(i * 1.9) * 0.1, Math.sin(a) * 0.2, 0.03, mark, { n: 1, emis: true }); } H.ring(0, 0.33, 0, 0.228, 0.228, 0.012, mark, { emis: true }); } // the rarest glow
    H.ball(-0.09, 0.48, 0.14, 0.03, '#ffffff', { n: 1, emis: true }); // glint
    if (crack > 0) { const n = Math.floor(2 + crack * 10); const pts = []; for (let i = 0; i <= n; i++) { const a = i / 12 * 6.283 - 0.5; const y = 0.36 + (i % 2 ? 0.04 : -0.03); pts.push([Math.cos(a) * 0.226, y, Math.sin(a) * 0.226]); } for (let i = 0; i < pts.length - 1; i++) H.tube([pts[i], pts[i + 1]], [0.012, 0.012], crack > 0.6 ? '#fff6c0' : dark, { segs: 4, cap0: 'none', cap1: 'none', emis: crack > 0.6 }); }
    // the nest
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, a2 = a + 0.9; const rr = 0.3; H.tube([[Math.cos(a) * rr, 0.03, Math.sin(a) * rr], [Math.cos(a2) * rr * 0.8, 0.07, Math.sin(a2) * rr * 0.8]], [0.016, 0.012], i % 2 ? '#c9a84c' : '#a8893c', { segs: 4, cap0: 'round', cap1: 'round' }); }
    H.done(); return m;
  }
  function eggPortrait(cv, sp, size) { const key = 'egg:' + sp.seed + ':' + (sp.rarity || 0); const m = eggModel(sp); const mesh = R.entityMesh(key, (mb) => buildMesh(mb, m)); if (!R.renderPortrait(cv, mesh, m, size)) { const ctx = cv.getContext('2d'); cv.width = cv.height = size; ctx.fillStyle = sp.colors.body; ctx.beginPath(); ctx.ellipse(size / 2, size / 2, size * 0.25, size * 0.32, 0, 0, Math.PI * 2); ctx.fill(); } }
  function meshKey(sp, stage) { return sp.seed + ':' + stage + ':' + (sp.gen || 0) + ':' + sp.names[0]; }

  // ---- portrait: the real mesh, drawn by the renderer into a small canvas ----
  function portrait(cv, sp, stage, size, mdl, key) {
    const m = mdl || model(sp, stage);
    const k = key || (mdl ? 'pm:' + U.strHash(JSON.stringify(mdl.boxes.map(b => [b.k || 'b', b.x, b.y, b.z, b.w, b.h, b.d, b.c, b.emis ? 1 : 0, b.path ? b.path.length : 0]))) : meshKey(sp, stage));
    const mesh = R.entityMesh(k, (mb) => buildMesh(mb, m));
    if (!R.renderPortrait(cv, mesh, m, size)) { const ctx = cv.getContext('2d'); cv.width = cv.height = size; ctx.fillStyle = sp.colors.body; ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.3, 0, Math.PI * 2); ctx.fill(); }
  }

  function serialize(k) { return { id: k.id, sp: k.sp, level: k.level, xp: k.xp, iv: k.iv, stage: k.stage, hp: k.hp, nick: k.nick, shiny: k.shiny || undefined, equip: k.equip || null, tech: k.tech || null, wear: k.wear || null, trust: k.trust || 0, bond: k.bond || 0, tamed: k.tamed || false, card: k.card || undefined, bondT: k.bondT || undefined, bonded: k.bonded || undefined, temper: k.temper != null ? k.temper : undefined, wasWish: k.wasWish || undefined }; }
  function deserialize(d) { return Object.assign({ status: null }, d); }

  return { isStarter, wishInto, growLv, soloAt, capFor, lv, fromLv, xpProgress, evolveCheck, evolveBy, AIR, awayOf, homeBody, ROLES, roleOf, NATIVE, NAT_STEM, nativeLine, nativeColors, nativeId, nativize, childify, formName, LINES, lineOf, maxStage, lookOf, formOf, partHelpers, dress, tyrSuit, landmarks, wearKey, E, EI, CHART, STAT_KEYS, STAT_NAMES, growth, xpToNext, dominant, species, speciesForContext, dex, bySeed, keptFor, migrateKin, migrateSeed, lives, KEPT, habitat, HABITATS, capOf, recipes, findRecipe, fuseRecipe, mythicSpecies, legendSpecies, apexSpecies, woodSpecies, WOODKIN, wardenSpecies, MAX_LEVEL, TECH, techFor, techByName, temperOf, starters, create, stats, name, moves, effectiveness, gainXp, fuse, fusionLevel, TRAITS, RARITY, roster, buildUniverse, decorate, makeStatue, statueModel, shardsFor, model, buildMesh, meshKey, portrait, serialize, deserialize, UTIL_DESC, eggModel, eggPortrait };
})();
