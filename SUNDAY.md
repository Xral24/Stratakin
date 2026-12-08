# Sunday build brief

The big rebuilds saved for when Fable is back. Each one has: what Dude asked for, where it lives in the code now, a plan, and how to know it's done. Paths are under `src/` (working copy `/home/claude/strata`). Build, test, commit, publish exactly as in PROGRESS.md. The design doc "Stratakin Base Set" has the story and rules each of these must match.

**State at handover (Sun 29 Nov, 20:30 Malta):** game v81 live. Artifact slug 95c42275-5e63-4850-a378-dd4d1b3950d6, latest base_version 1795973366-6d0b, sw.js VERSION stratakin-v81 (bump each build). Repo Xral24/Stratakin pushed, clean. Higgsfield: 275.78 credits left. Hard rule from Dude: never go over the plan's 3,000 credits and never buy anything (packs, top-ups, upgrades are an automatic no).

Suggested order: fusion-only evolution first (it changes the numbers everything else is tuned on), then episodes and the lock, then the Lost World, then the ending, then the Rustcoats and road challengers. 3D models can run in parallel because they're mostly art.

---

## 1. Evolution only through fusion, level 50 cap: DONE in v82 (Fable, 29 Nov)

**How it was done (read before touching levels):**
- `k.level` is still the old 1-200 strength scale that every fight, zone, tyrant and cap is tuned on. What the player sees is `KIN.lv(k)` (kin.js, LV_MAP): same up to 10, then squeezed: 30>17, 50>22, 95>32, 150>42, 200>50. `KIN.fromLv` inverts, `KIN.xpProgress(k)` is the bar to the next shown level. **Never print k.level.** Old saves need no migration.
- `gainXp` no longer changes stage. `KIN.evolveCheck/evolveBy` + the branch in `G.previewGrid` (main.js): two of the same kind at the same stage, the stronger at `min(evolveAt, capOf)`, plus a stone of their element. The stronger one grows and keeps its name, bond, cartridge; best IVs of both. Works for noFuse kinds too.
- `KIN.capFor(k)`: each stage past the first lifts the ceiling by 12 (old scale).
- Wild spawns (`makeEntity` opts.wild): stage 1 except about 1 in 12 of those old enough, flagged `e.grown`: shy temper, link chance x0.6. Trainers', tyrants' and shop Kin still come grown by level (`create`).
- **Changed 29 Nov 21:40 to 21:50 (Dude): Kin ALSO grow up by level, the slow way, each line at its own levels.** `KIN.growLv(sp)` (by rarity and seed: about 13-22 then 30-45 shown for three stages, 22-37 for two; a KEPT row can set `grow: [a, b]`), `KIN.soloAt`, `capFor` always leaves room. The Fusion Table stays the quick way (shown Lv 11 / 17) and recipe fusions are untouched. gainXp toasts it itself.
- Trainer level: Dude said leave it alone.
- (old note) trainer level is still its own 1-100ish number (quests say "trainer level 43"). Ask Dude if it should be squeezed too.

**Original brief:**

**Asked:** Kin don't evolve by levelling any more. You fuse to evolve. Level cap 50.

**Now:**
- `js/kin.js` ~line 785, `gainXp`: `if (k.stage < maxStage(k.sp) && k.level >= k.sp.evolveAt[k.stage - 1]) { k.stage++ ... }`. This is the levelling evolution to remove.
- `js/kin.js:587` in `create()`: the stage is also derived from level at creation. Wild Kin at high level spawn evolved. Decide: wild Kin keep their natural stage by area, or always stage 1.
- `MAX_LEVEL = 200` (kin.js:56) and `capOf(sp)` (kin.js:769). Halo legendaries sit near 200, and battle, wild and arena levels are all tuned for that range.
- The fusion lab and recipes: `fuseRecipe` (kin.js:355), `fuse` (kin.js ~818), `js/lab.js`. Bond already feeds fusion (`fusionBond` in kin.js, done 28 Nov): the new Kin starts at 70% of the average bond that went in, never bonded for good straight away, and gets up to +4 levels and +8% on every stat when everything that went in was bonded. Keep this when fusion becomes the only way to evolve.
- The "peaked" explainer already says "Only a fusion recipe takes it further" (main.js:614, wild.js:600).

**Plan:**
- Remove the level-up stage bump.
- Make stage 2 and 3 forms come from fusing two of the same line, or line plus element item: the recipe system already supports forks.
- Rescale levels to a 50 cap. Multiply wild, tyrant, arena and quest levels by about 0.25, or remap through one curve function, so the progression feel stays.
- Stats keep scaling with stage so fusing is the big power jump.
- Save migration: existing Kin above 50 clamp to 50 and keep their stage.
- Wild Kin (Dude's call, 28 Nov): nearly everything wild is stage 1. Evolved forms do turn up now and then, but rarely, and they're shy: they keep their distance, bolt when you come close, and are harder to catch (lower link chance). Seeing one should feel like an event.

**Done when:**
- A Kin levelled from 1 to 50 never changes stage.
- Fusing two stage-1 Kin of a line gives its stage 2.
- Old saves load with every Kin at 50 or under.
- The level numbers on Earth, Moon and Halo still rise sensibly.

## 0. THE BASE SET IS NOT IN THE GAME YET (found 29 Nov, Fable). Read this before jobs 2 to 7

The game still runs on the old Kindex (KEPT in kin.js: real-animal lines). The 41 Earth lines, 12 Moon and 12 Halo lines of the design doc exist only as drawings (art/turnarounds, art/turnarounds_moonhalo). Episodes unlock those Kin by name, so the Kin come first. Dude agreed (29 Nov): Kin stay drawn in code, built by hand from the turnarounds, each with moving parts; no generated 3D models.

**How a base-set Kin is built (Kilnip line is the worked example, v83):**
- kin.js, inside the native-plan chain: `if (P === 'k_kilnip') {...}`. `t` is stage 0..2; write each stage as its own creature. Helpers: blob/ball/tube/cone/hring/plate, `look()` for eyes (gives lids and brows that move), `B(i, kind, pivot)` for bones (0 body, 1 head, 2-5 legs, 6 tail, 7-9 and 13 free; 10-12 are the face).
- `LIFE(i, pivot, {mode})` is new (geo.js Anim 'life'): 'puff' (smoke: rises, swells, thins away), 'pulse' (a glow breathing), 'flame', 'orbit', default a gentle sway. Parts drawn after it ride that bone.
- Register: add the key to NATP, and a row in KEPT with `{ names: [...], colors: {...} }`. Keys starting `k_` get `sp.baseSet` (own colours, own names, body on any world).
- Use `{ n: 3 }` or more on anything visible: n 1 or 2 renders as a chamfered cube.
- Look at it: `node /home/claude/strata-test/t-kinview.js <Name> <yaw> <stage>` writes /home/claude/scratch/kv_<Name>_<stage>.png. In the game: Settings > Designer shortcuts > See the new Kin (`G.NEW_KIN` in main.js lists what is built).
- When a line is built, take its old stand-in out of KEPT.

**Built so far:** Kilnip, Kilnback, Furnacorn; Burrball, Seedkick, Pitchgrove (first pass: flowers and the hedge coat could be richer). Flicket, Twirlit, Pyrouette (first pass: flames are curled cones on 'flame' and 'orbit' bones; Pyrouette still reads a little like a llama, wants more of the painting's swept-back scale mane). Ribbonfry, Streamerel (a two-stage line: `stages: 2` on the KEPT row; ribbons are chains of emissive plates on chained sway bones). Also built (v89): Grubble, Tunnelor, Quarrywyrm (a 'drill' life bone turns the snout and the bore); Fluffseed, Thistledrift, Burrlord (seeds lift off on 'puff' bones). Reworked in v89: Pyrouette's swept-back mane, Ribbonfry's fins as curved ribbons. **All six open commons are in.** v90: Drizzlet, Mistrel, Nimbulon (rain falls on three 'puff' bones with a negative rise). **The starter is built (v92, Dude said do it 30 Nov):** Wishlop, one species, three at the brook with tempers bold/gentle/curious (first.js sets e.temper and kin.temper). A Flame, Tide or Bloom stone at the table (`KIN.wishInto`, branch at the top of the fusion part of `G.previewGrid`) turns it into Emberlop > Pyrelope, Tidelop > Rillope or Bloomlop > Grovelope (second form by level, shown Lv 26). One shared builder `k_wishlop/k_emberlop/k_tidelop/k_bloomlop` in kin.js. Six new sheets made on Higgsfield (9 credits): art/turnarounds/starter_{flame,tide,bloom}_{2,3}.jpg. `KIN.isStarter(k)`. Not yet walked through by eye: the opening with three Wishlops. Open design worry: the middle forms are close to the first (recoloured), and Grovelope reads as a stag. The old stand-in lines are still in KEPT beside them: take them out once Dude is happy. v93: Pebblub, Cobblot, Bouldozan (good); Dewlet, Dewlamp, Lanternwyse (first pass: Lanternwyse's lanterns and feelers need work). Their KEPT rows carry `episode: 'shove'` and `'lanterns'`; `Episodes.open` only holds a line back once its episode is in `Episodes.LIST`. v94: Paddlet, Oarfin, Regattan (episode 'regatta', grow 15/32; sails and oars move) and Snapkin, Clapjab, Thunderfist (episode 'ring', grow 17/34; reads purple in game light, mouth still a bit clownish). v95: Knotlet, Knotwright, Riggerath (Tide, rare, episode 'regatta', grow 19/36; tendrils, hair and nets sway, knots pulse; the mast is a plain plait, could be richer) and Husklet, Huskwife, Matrohusk (the doc's Shade is `Void` in code and Glow is `Light`; episode 'husk', grow 14/30; shells rock, upper faces peek; flowers are blobby, bottom face's eyes sit oddly). v96: Trimble, Shearling, Topiarch (Bloom, rare, 'topiary', 20/38; shears snip on bone 7; Topiarch is the weak one, a plain hedge on braided legs, no real spirals or arches yet); Cindrel, Smokelark, Plumeherald (Flame, rare, 'signals', 18/37; throat swells, puffs and rings rise; good); Zaplet, Voltray, Stormaw (Spark, rare, 'lamps', 18/36; wings are scalloped plates that flap, lights pulse); Rimelet, Rimeguard (Frost, common, two stages, 'duel', grows at 24; two-stage lines get t = 0 or 2, so the builder uses its own g2 index; no bow animation yet). Bones 10 to 12 belong to the face: never give them to LIFE. v97: every glowing vertex (emis) now flickers in the Kin shader, each small part to its own beat, so embers, lamps and flames are never still; Cindrel's chimneys have flame tongues on bone 6. New lines: Whirlet, Dervale, Cyclonar (Gale, 'dance', 21/39; skirts and bands spin opposite ways with LIFE orbit, tip spins, leaves circle); Inkle, Inkwyrm, Calligrath (Void, 'scrolls', 20/38; mane sways, ink drops fall, brush tail); Packrime, Caravice, Glacierdrom (Frost, common, 'haul', 16/33; baskets swing, breath smokes on the last); Shalewing, Slatehawk, Cragmantle (Stone, 'fledglings', 19/37; wings are layered plates that beat; flat seen edge-on, Cragmantle needs more bulk). v98: Opalurch, Nacrall, Pearlord (Light, 'pearl', 20/40; pearl pulses, the fan of shells sways and shimmers because it is emis; Pearlord's neck is bare); Flakelet, Driftcrown, Aurorime (Frost, 'crown', 22/41; young one's arms turn with LIFE drill, crown turns, aurora streaks sway and flicker); Gearlet, Bellowmane (Spark, two stages, 'splice', 28; bellows pump, pipe puffs, barrels flame and smoke, gauge needle turns); Geodawn, Crystalhart (Stone, two stages, 'geode', 27; crack light breathes, heart beats). Pale pastel colours go dark purple on the shadow side in game light: pick lighter, greyer colours than the drawing, or use emis for things that should glow. v99: Belfrey, Carillon (Gale, two stages, 'bells', 26; clappers and the hung bells swing, ribbons trail; no sound yet, it should ring); Mirrorfin, Prismarlin (Tide, epic, two stages, 'mirror', 30; fins beat, bubbles circle and rise, rainbow bands in the sail; no see-through bubble because Kin have no per-part alpha); Petalette, Orchidancer (Bloom, two stages, 'orchid', 25; buds nod, the gown's tiers turn against each other; reads a bit like a pink fir tree); Duskmote, Murmurine, Gloamswarm (Void, common, 'murmur', 15/31; surface motes breathe, two clouds circle opposite ways, streamers sway; heavy outlines make it look like grapes, wants an outline-free or smaller-mote treatment). v100: Glimmet, Aurorel (Light, 'dusk', 27; head glows, fronds sway, the ribbon body is three swaying lengths); Penumbrix, Eclipsar (Void, epic, 'eclipse', 32; hood sways, black disc with a breathing fire ring and a slow corona; Eclipsar is shaggy tubes, not smoke); Ventling, Calderon (Flame, epic, 'vent', 33; drips wobble, steam, belly furnace swells, flame and smoke off the cone; the cone reads as a hat); Stormling, Hailmonarch (Frost, epic, 'hail', 34; cloud churns on two bones, lightning jumps, hail falls); Choralette, Leviachor (Tide, epic, 'choir', 35; trumpets swell in three sections like a round, note rings rise; no sound yet); Sparkdash, Cometrot (Spark, epic, 'comet', 31; banners of light sway, sparks fall behind). All six are two-stage. Soft trailing things: do not use curl (it tapers to a spike), use a wavy tube with a round end like Glimmet's frond helper. t-kinview camera now backs off by total width. v101: Aurorel's last body length shared bone 13 with its circling motes and orbited away, leaving a hole he spotted; it now has bone 2 (legs are free on a floater). A second LIFE call on a bone replaces the first for everything on that bone: check each bone is used once per form. v102: rarities corrected to the doc (I had rares as uncommon and epics as rare): uncommon 1, rare 2, epic 3, legendary 4; Packrime is uncommon. The three Earth legendaries are built, one form each, noWild, size 0.62 to 0.7: Mantlewyrm (Flame, 'mantle'; coiled asleep, upper coils breathe, lava glows between plates, nostrils smoke, tail tip twitches), Umbrarch (Void, 'kinmaster'; ruff and crown plumes sway, gold thread glints), Loomwarden (Light, 'loom'; cords sway, shuttle slides across the loom, tassels swing; the hanging cords are still stiff like a comb). That is every Earth line in the base set: 41 built. v103: Earth rows that named biomes Earth lacks (Highlands, Mesa, Saltflats) now use Mountains, Desert, Plains. Moon set started in KEPT.moon with k_ keys, all four in one `if` block sharing the Moon palette (bone white, lit ice blue) and helpers leafM, feeler, dust: Hopplet, Bounder, Leaplord (Stone, 16/33; ears beat, dust plume behind); Craterkin, Basinback, Mareloth (Stone, 17/34; pool of light in the bowl breathes, feelers nod); Glintlet, Shinewing, Haloquill (Light, uncommon, 20/38; foil wings beat, ribbons wave, two quill rings wheel behind the last); Pitlet, Pitlurker, Abyssarch (Void, uncommon, 19/37; lit feelers sway, the maw pulses). v104: the lilac cast is fixed at the source. In the Kin fragment shader the ambient was (0.86, 0.9, 1.02) and shadows were multiplied by (0.9, 0.88, 1.03); now (0.94, 0.95, 1.0) and (0.95, 0.93, 1.0). Whites stay white on the shadow side. Earlier Kin that I lightened by hand to compensate may now be a touch pale. Four more Moon lines in a second shared block (helpers strand, feeler, eyeGlow): Chillmite, Cryoburrow, Glaciron (Frost, uncommon, 19/37; Cryoburrow's snout drill turns, Glaciron's chest light pulses); Ionit, Plasmoth, Coronarch (Spark, uncommon, 21/39; sail wings beat, corona streams, halo ring); Lichlet, Lichenhorn (Bloom, rare, two stages, 26; lamp nods on its stalk, lichen antlers); Tidalet, Ebbsurge (Tide, rare, two stages, 27; the bell swells and shrinks slowly, tentacles sway in three sets). v105 (6 Dec): the Moon set is complete, all twelve lines and Lunarch, in a third shared block (helpers strand, feeler, eyeGlow, legM, LEGS; all two-stage so they use g2). Solkin, Sunsear (Flame, rare, 28; amber shell plates laid on the dome's own surface pulse; Sunsear's ten wings are flat `plate` petals with a pale rim on two breathing bones; heat motes rise). Shardlet, Prismoth (Light, epic, 32; shards are five-sided columns that only point at the tip, a plain cone reads as a thorn; lit spine shards pulse, crown sways, glints orbit; Prismoth is still giraffe-like). Hushkin, Stillwhisper (Void, rare, 25; three pulsing bones a third of a beat apart, chest then each flank, so the light seems to travel: that is it talking; veils trail on the tail bone). Rivetling, Ironmane (Spark, rare, grafted, 29; boxy iron plates with rivets, chest crystal beats, sparks leak, lamp nods, Ironmane's front mane row rattles). Lunarch (Void, legendary, one form, size 0.7, noWild; flat crescent plates of moon rock round a pulsing core with a pinwheel on a drill bone, crown of horns, arms in three sway sets plus four hooked ones; no face). Crescents use the tube's oval section [wide, thin] and are built from the upper end down, because the tube's frame is fixed by its first point. `nativeId` now returns a base-set Kin's own body before the old LEGEND lookup: Lunarch, homed in the Moon's craters, was being drawn with the old legend's body. WIRED SINCE v109 (see below; at v105 it was not): the game's actual legend fights then still used the old species (mythicSpecies with x_mantle on Earth, legendSpecies with lw_selenaut on the Moon and lw_ring on Halo). The new Mantlewyrm, Lunarch (and Halcyre when built) only exist as KEPT rows with noWild. Swapping natId there is the job. The viewer t-kinview.js was lost with the workspace and rewritten; it now lives in tools/test and has three lessons in it: stand the camera on the sunny side (against the light every pale Kin goes purple), reject stages shaded by an island of the sky layer (groundY cannot see those: one hangs over the start village on seed view-1), and keep off snow. The Base Set doc is https://claude.ai/artifact/JVkUoQDa2ABcbEf6gZskSi; read it with the Docs connector (project JVkUoQDa2ABcbEf6gZskSi, node 0ba704f6-5d3a, engine prose), it is 170k characters of XML. **v106, Halo begins (4 of 12 lines):** Ringlet, Orbiter, Haloquin (Gale; sand rings on orbit bones, a tilted hoop turned about y wheels like a planet's ring); Siftlet, Dunesculler, Sandleviath (Stone; leaf fins, whiskers, a moth-winged giant shingled in leaves); Fulgit, Glassrunner, Fulgurath (Spark; glass blades as flat leaf plates, lightning round the tail ring, and on the last form two great horns arching the length of its back with the lightning strung between them); Mirlet, Mirageling, Fatamorgan (Light; lit pastel wisps, and the far country inside it is one tube coloured by its normal with `shade`, evening sky at the top down to dunes). One shared block in kin.js before the k_solkin block, with helpers strand, leafP (a flat leaf, fin or blade along d and as wide as wmax across sv), ringT (a tilted lit hoop with beads), legH, LEGS. Halo palette: gold #e6b65c, pale gold #f4d896, amber #ffb040 (lit), plum #7a5868, dark plum #5c4250, mauve #a48a9c. Lessons: (1) geo.js used to collapse any tube ring thinner than 0.012 to a point, so every thin line ever drawn on a Kin (whiskers, puppet strings, dandelion spokes, feeler stems, ring hoops) was invisible and only its bead hung in the air. The cut-off is now 0.005. 490 forms gained lines; Stringmaster's strings and Grovelope's dandelion spokes were checked and are right. (2) `curl`'s bend is added times len times t squared, so a bend of 2 throws the tip two lengths away: keep bends under 1, or draw horns as explicit tubes (hornH, crook in the Fulgit block). (3) Five stacked lit blobs read as a pile of cushions because each gets its own outline; one tube with `shade` reads as one surface. (4) The viewer takes AT=x,z to stand a wide line at a known good place (the beach at 230,-713 on seed view-1), each Kin on its own patch of ground; it also accepts a later form's name and photographs that form alone. Homes: Dunes, Saltflats, Mesa. Episode keys used: h_arrive, h_lightning, h_mirage. **v107, Halo 8 of 12:** Amberlet, Resinback, Ambersage (Bloom; lit amber globes that pulse, drips on puff bones with a negative rise so they form and fall, a dragonfly, fern and beetle drawn dark on the great globe, the last form upright with a lamp of amber swinging from its crown); Strayling, Nomadhorn, Caravanth (Stone, refugee; shell of petals, then a rosette of petals in three rings on two slow bones, then a canopy and water flasks that swing on a line along each flank; a trunk on its own sway bone); Saltlet, Brinehorn (Frost, two forms; crystals are five-sided tubes pointed only at the tip, in clumps, as ankle socks, as a pelt, as antlers; glints on a pulse bone and salt dust falling from the tail); Ecliptid, Ringseer (Void, two forms; eyes that hold the night sky with the ring drawn across them, holed frills, and its own small model of the world turning over its head; the grown one hooded and cloaked on stilts with the phases down its back). They live in the same Halo block as the first four, as further `else if` branches. Rarity by the doc's rule (three forms common or uncommon, two forms rare or epic): Amberlet 1, Strayling 0, Saltlet 2, Ecliptid 3. Episode keys: h_amber, h_mirage, h_arrive, h_shadow. Colours note: plum and mauve photograph much pinker in sun than their hex suggests, so pick them a good deal darker than you want them. **v108, the Halo set is complete (12 lines and Halcyre, 31 forms):** the four refugee two-form lines: Embrelle, Kindlehearth (Flame; a leaf ball asleep round an ember, then a shaggy beast with the fire showing through its coat and at its chest, sparks on a puff bone); Oasling, Wellspring (Tide; fronds with a bead of water on every tip, then a tortoise with a pool on its back, reeds that sway, rings on the water on a pulse bone, three lit trickles over the rim); Dunehop, Sandscamp (Gale; a toad with digging claws and a scalloped fan on a pulse bone, a wisp of wind circling it, sand thrown up behind); Scrapkit, Salvagor (Spark, grafted; a turbine that turns on a drill bone, a ring aerial, a lantern that swings, then scrap plate, a patched awning on a mast, a searchlight that sweeps round on an orbit bone, solar panels). And Halcyre (Light, rarity 4, one form, noWild, noFuse, size 0.7, key k_halcyre, episode h_halcyre): gold leaf and amber, eight pointed wings on two bones half a beat apart, heart horns, four ribbon tails, a halo over its head and two rings of sand turning about it. All of Halo lives in one block in kin.js (the `if (P === 'k_ringlet' || ...` before the k_solkin block). Lessons: a ring drawn round a leg shades like a tyre however thin it is (smooth normals), so a band or collar is a short upright tube with flat caps; `look()` gives open cartoon eyes, and for a dozing face draw two dark arcs instead (the `shut` helper in the Embrelle branch). Episode keys used on Halo: h_arrive, h_lightning, h_mirage, h_amber, h_shadow, h_camp, h_oasis, h_stowaway, h_lab, h_halcyre. Known weak spots on Halo: Nomadhorn's rosette is modest beside the drawing, Sandleviath is more moth-fish than the drawing's hanging giant, Fulgurath's glass reads as leaves, Brinehorn's whiskers are a beard, Wellspring's pool cannot be seen from low down. **v109, the legendaries are wired:** the fights now make the base-set bodies. In kin.js, GREAT maps each old body to its new one (x_mantle to k_mantlewyrm at size 1.3, lw_selenaut to k_lunarch at 2.4, lw_ring to k_halcyre at 1.75) and `regreat` is called by mythicSpecies and legendSpecies. Seeds, stats and elements are unchanged, so the fights are as hard as they were. `sp.sigId` keeps the old body's name, which is what the signature attack's pictures and sound are filed under (Mantle Breach, Moons in Tow, Closing Ring). `sp.dexAs` is the seed of the Kindex row that stands for them, and G.seenDex follows it, so meeting or linking one fills in the base-set row. The Moon's legendary is now called the Lunarch and Halo's the Halcyre everywhere in the text (they were the Selenaut and the Ringwarden). Saves are kinV 4: on load a kinV 3 save is walked and any Kin whose own copy of the species still says an old body is brought over in place (KIN.regreatKin), keeping level, nickname and gear, and its Kindex row is marked caught. Test: tools/test/t-great.js. The old bodies' code (x_mantle, lw_selenaut, lw_ring in the native chain) is still there but nothing wears it. The viewer photographs the fight versions with great:mythic, great:moon, great:halo. Not done: Umbrarch and Loomwarden are still only Kindex rows; the Kinmaster's fight and the Loom's guardian still use what they used before. Next: episodes. **Next, in this order (skip those done):** the other open commons (Fluffseed, Grubble), the starter, then episode order: Drizzlet, Pebblub, Dewlet, Paddlet, Knotlet, Husklet, Snapkin, Trimble, Cindrel, Zaplet, Rimelet...

## 2. Episodes, and Kin locked until their episode

**Started in v91 (Fable, 30 Nov): js/episodes.js.** `Episodes.open(sp)` gates wild spawns (wild.js roll and spawnHigh) for any KEPT row with `episode: '<id>'`. State in `G.stats.ep` ({done, st, dam, damUp, g-1, g1}). Episode 1, The Dry Spell, is playable: after the first village is freed, Farmer Odell stands outside it (loose NPC, about +6, -13 from the square) and sends you to a log dam one step past the upstream end of the opening's brook (`Episodes.dam()`), with a pond behind it and two guard Kin (`e.epGuard`, beaten via the main.js battle hook). Tap the logs: dam goes, rain starts, twelve Drizzlets fly in and dance in a ring, Drizzlet unlocks. Owning or having caught a Drizzlet any other way finishes it early. The quest pill shows `Episodes.hint()` while it is on. Tested headless by calling the steps; **the flock dance has not been seen by eye**, and on a save with no brook the pond sits on plain ground.
**v110 (Fable, 6 Dec): season one is all there, episodes 2 to 20.** One engine in episodes.js tells all nineteen from the `EPS` table: a named host stands on open ground in a freed land village (`standNear`), sends you to a place 48 to 80 blocks off (`place`, kept in `G.stats.ep.at[id]` as {vid, name, x, z, sx, sz}), where there may be Kin in the way (`g`: by name or anyone, `wear` for a collar; beaten through the same battle hook, `e.epG`), then you tap the thing (`what`, `tap`), the episode's Kin come out for a show (`ring`, `line` or `scatter`, ten of them for 150 seconds) and the line opens in the wild. States in `G.stats.ep.st[id]`: 0 not asked, 1 asked, 2 clear to tap, 9 done; `gd[id]` counts guards beaten. An episode opens when the one before is done and enough villages are free (`needOf`: one more every three episodes, six at most), hosted by the nearest free land village at that moment. Title card (`card`) for every episode including the first, a line in the quest panel (`Episodes.panel`, called from Village.summaryHtml), a hint in the quest pill once asked. Catch-up (`catchUp`, every tick): a line you hold, have boxed or have caught has had its episode; an old save is told once how many. Rows moved so two-line episodes work: Zaplet to `signals`, Duskmote to `lanterns`, Glimmet to `crown`. The rival kid is in episodes 2, 7, 13 and 19 as an NPC at the place with lines before and after; his name is `KID` in episodes.js, set to Rook as a working name (the doc gives none: ASK DUDE). Oren the Bow hosts episode 9. Test: tools/test/t-ep2.js walks all nineteen. Seen by eye: the title card, a host standing in a village. NOT seen by eye: the shows (in the one photo the young Pebblubs were specks at ten paces), and nothing has been played by hand. The places have no props yet: the shoving ring, the hedge, the bell tower are words and a tap label, on plain ground.
**v111: seasons two and three, the Moon's six and Halo's six, on the same engine.** Table entries carry `w: 'moon'` or `w: 'halo'` and are numbered 1 to 6 within their season; `cur()` only looks at the world you stand on, the panel counts per world, the card says THE MOON or HALO over the number. Off Earth the first two episodes are told on arrival at a village that may still be held (the host then stands at least 23 out from its middle), and after that one more free village is needed for every two (`needOf`). Guards there are levelled from the world's zoneBase. Moon: Nobody Speaks (Hushkin; the host talks in light and the telling is stage directions until it is done), Low Gravity (Hopplet; Rook again), The Lamplighters (Lichlet), The Dark Side (Pitlet), Ice Miners (Chillmite), The Crystal Garden (Shardlet). Halo: The Camp (Embrelle), Oasis (Oasling; the Rustcoats named for the first time), Stowaways (Dunehop), The Fitting Lab (Scrapkit), Mirage (Mirlet and Strayling), The Ring's Shadow (Ecliptid). Open on arrival as the doc says: Craterkin, Glintlet, Tidalet; Ringlet, Siftlet, Saltlet. t-ep2.js walks all 31. v112: the show at the end of an episode mixes grown forms in with the young (the young alone are ankle high and were lost in the grass); seen in one still (Opalurches scattered round a tree), not in motion.
Still to do: the five Earth epics are not gated (the doc opens them through main-story chapters that do not exist yet: Penumbrix, Ventling, Stormling, Choralette, Sparkdash), and neither are Solkin and Ionit (the solar storm chapter), Rivetling (the Moon's Splice lab), Fulgit (the dry-lightning chapter) or Amberlet (the old amber ruins); the old stand-in animal Kin still spawn; props at the places; the Fitting Lab episode says fits unlock but there is no fitting yet; nothing in any season has been played by hand.

**Asked:** Every segment of the story works like a Pokémon episode: a little story, a new Kin met. Kin only become catchable once you've done the episode that introduces them, in order. Six commons are open from the start. Earth has 20 episodes (season one), the Moon 6, Halo 6. The first is The Dry Spell. The full episode list is in the doc.

**Now:**
- Quests are a flat list in `js/quests.js` (ids like `rex`, `abyss`, `kinmaster`, `moonfree`).
- `js/campaign.js` places the sites.
- Wild spawning is in `js/wild.js` and picks from `KIN.dex(world)` by habitat.

**Plan:**
- Add `G.stats.episode` per world and an EPISODES table (id, title, Kin introduced, steps, unlock).
- In `wild.js` filter spawns to species unlocked so far, plus the six open commons.
- Episode steps reuse existing quest machinery where possible: talk, fetch, fight, link.
- The quest panel shows the current episode with its title card.

- Order must never trap the player (Dude, 28 Nov): whatever you actually do moves the story on. Quests already do this (`overtaken` and `MILESTONES` in quests.js: a later milestone met completes every step before it, rewards included). Episodes need the same: if you meet or catch an episode's Kin some other way, or finish its big beat early, the episode counts as done.

**Done when:**
- A new save only meets the six commons.
- Finishing The Dry Spell unlocks its Kin in the wild.
- Episode order is enforced.
- An old save is given every episode it has already effectively passed.

## 3. The Lost World rework

**Asked:**
- **Dinosaurs can't be linked.** They aren't woven, so they never go on a cartridge.
- **The Tyrannorex starts as an egg.** It's guarded or left by the mother, nobody knows where she went. Stealing it feels wrong, and that's said out loud. You incubate it, raise it as a buddy, and it grows fast.
- **Raptors:** three or four jump you at the egg. Baby raptors can be befriended by bringing meat. A certain trader sells the meat, which takes a couple of days. There's a pen and a whistle, and you can ride a raptor.
- **Triceratops:** you can befriend one.
- **Brachiosaurus:** from its back you look over the dome and spot the Mosasaurus.
- **Hidden treasure chests** around the Lost World.
- **The Abyssaurus:** befriending it at the end gives one of the missing keys to the Loom.
- **Damage:** Kin vs dinosaur stays as it is, ×0.7 Kin into dino and ×0.45 dino into Kin, and Umbrarch counts as ancient (battle.js, arena.js).

**v113 (Fable, 7 Dec), stage one done:** new module js/lost.js. No dinosaur can be linked (snareRule in battle.js refuses any `sp.dino`). No Tyrannorex stands in the clearing (wild.js ensureApex only makes the Abyssaurus now); there is a nest and a visible egg at `world.lost`. First tap tells you it is not yours and the mother may come back, second tap takes it (a party slot, like any egg, 5000 steps or the incubator), and four raptors jump you. It hatches through G.hatchEgg into an unwoven Tyrannorex (`k.unwoven`, `k.born`, `k.rexStage`, all saved): hatchling for two days, young till the fifth, then full grown (names, size 0.8, 1.9, 3.5 and inner level 8, 80, 170 in `Lost.AGES`). Only a full-grown one can be ridden or counts for the arena finale (`Lost.grown`). `G.stats.apex.rex === true` still means it is yours, so the arena, Pip and the tooth relic work as before. Quest and dialogue text no longer says link it. Test: tools/test/t-lost.js. Honest gap against the plan: it lives in the party like a Kin (the fights need it there) and is only marked unwoven; it is not a separate follower type, and its card still draws like any Kin's.
**v114, stage two done: the raptors.** In lost.js: Tracker Voss camps 30 blocks from the nest on the tunnel side and sells three strips of Raptor Meat for 30 shards; a hollow 35 blocks the other way has three chicks; one takes a strip a day and on the third day is yours (`G.stats.lostW.rap`: fed, day, mine, pen). It is an unwoven Kin record (`k.rapPet`) that lives in Voss's pen (`rap.pen`, serialized) and joins or leaves the party on the Bone Whistle (item use `whistle`, Lost.whistle). A chick for three days, then full size and it carries you. Test: tools/test/t-lost2.js. Not checked: Voss and the hollow are placed by straight offsets from the nest with no open-ground search, so either could land on a tree or a rock; not seen by eye.
**v115, stage three done: job 3 is complete as far as the list goes.** Places are now found on open ground once and kept in `G.stats.lostW.sp` (camp, hollow, trike, brachio, rocks). A Triceratops calf stuck in a wallow: three digs and the mother is your friend (`lostW.tri.mine`); in the valley she walks with you and keeps wild dinosaurs off (repelUntil), and shoves the three boulders with survey chests under them (`lostW.rocks`). A Brachiosaurus lets you climb its neck: the Abyssaurus's water goes on your map as the pin. Beating the Abyssaurus now ends with pulling the Kinmaster's harpoon out of it: it gives the Sea Key (item `loomkey_sea`, for the Loom in job 4, which does nothing yet) and never spawns to fight again (Lost.mosaWon from main.js). Test: tools/test/t-lost3.js. Seen by eye: the egg in its nest, the Brachiosaurus at a distance. Not seen: Voss, the chicks, the Triceratops (the camera ended up in a bush), any of it in motion. Not done: the Tyrannorex and raptor are party Kin marked unwoven, not a separate follower type; the mother never comes back for the egg.

**Now:**
- `world.lost` is built in `js/world.js:228`.
- The dino species are `KIN.dinoSpecies` (kin.js:421, rex and abyss).
- The quests are `rex` and `abyss` in quests.js:108-109, and quests.js:286 has a gate using `G.stats.lostMap`.
- The story currently says link the Tyrannorex. That has to change everywhere at once: quests, arena.js:138 toast, the doc.

**Plan:**
- Add a new buddy-like follower type for dinos, alongside `buddy.js` but not a Kin: no cartridge, its own growth timer.
- Egg item, incubation, hatch, then baby, juvenile and adult, with the adult able to fight in the arena finale.
- Raptor pen as a buildable spot with a whistle item to call your raptor. Riding reuses the existing mount code.
- Brachiosaurus lookout: a camera beat from its back that marks the Mosasaurus on the map.
- Chests: reuse `G.chests`.

**Done when:**
- No dinosaur can ever be linked.
- The egg can be taken, raised and fights Umbrarch.
- A raptor can be befriended, penned, whistled and ridden.
- The Abyssaurus gives a Loom key.

## 4. The ending rewrite

**Asked:**
- **The order:** Earth, then the Moon, then Halo. The Umbrarch break happens at the Halo Pit.
- **Umbrarch:** it divorces the Kinmaster over his goal, then he reunites with it.
- **The edition-two hook:** a hand reaching out of the Loom, a black, purple and blue liquid pool on the seafloor. Nobody has come out since his daughter fell in. The lava mine and Earth's core come into it.
- **After the Loom opens:** another 20 Kin come out on Earth.

The full version is in the doc's story section and its open questions.

**Now:**
- `js/arena.js:107-140` has the Umbrarch fight and the Tyrant toast.
- `js/quests.js` has the `kinmaster` quest.
- `js/cine.js` and `js/film.js` handle cutscenes.

**Plan:**
- Rewrite the finale beats to the doc order.
- Add the Loom-opening event that adds the 20 new Earth species to the unlocked set (ties into item 2).
- Add the closing scene with the hand from the pool.

**Done when:** the last fight plays in the doc's order, the hook scene plays, and the 20 new Kin appear afterwards.

## 5. Rustcoats, road challengers, rescue and black market

**Asked:**
- **Rustcoats:** a Team Rocket kind of gang who break the Hearth Truce. They fight with Black Link tech.
- **Losing to them:** they rip your weakest unbonded Kin off its cartridge and take it.
- **Getting it back:** a rescue window first. After that, the black-market back room behind the Kin Sale Yard sells it back.
- **Road challengers:** Oren the Bow, the rival kid, and air patrols that challenge you when the skies aren't clear.
- **Side quests:** RuneScape-style ones are an option.

**Now:**
- Only Linkdown knows the Rustcoats, through the Black Link Thread.
- The Kin Sale Yard is `kinmarket` in village.js.
- Losing Kin at the table already has the buy-back pattern (`G.stats.ldLost`, `Linkdown.buyBack`). Copy that for the black market.

**Plan:**
- A Rustcoat squad entity on the roads, using `roads.js` and `wild.js` spawning.
- Their battle uses the normal battle with a loss hook.
- Taken Kin go to `G.stats.rustTaken` with a timer: the rescue camp is marked on the map while the timer runs, then the Kin moves to the back room at a markup.
- Challengers are NPC battles at road points, gated by episode.

**Done when:**
- A loss to Rustcoats takes the weakest unbonded Kin, never a bonded one or your starter.
- The rescue fight gets it back.
- After the window it can be bought behind the Sale Yard.

## 6. 3D Kin models from the turnarounds (CHANGED 29 Nov: now moving parts for the code-drawn Kin, see Dude's verdict below)

**Asked:** Turn the turnaround sheets into real 3D Kin.

**Now:**
- There are 98 Earth turnarounds plus 2 or 3 per evolution in `art/turnarounds/`, and 60 more in `art/turnarounds_moonhalo/`.
- `js/glb.js` already loads GLB models (what Higgsfield's 3D generation makes) with skeletons and animation, but only for the human cast, and it's switched off (`CAST_ON = false`, glb.js:235).
- Kin today are procedural meshes from `KIN` species data.

**Test done (28 Nov):** Cindrel stage 1, from its four turnaround views cut into separate images, with Higgsfield `multi_image_to_3d` (Meshy), textured, symmetry on, 8,000 target polys. Files in `art/models/test/`.
- **Cost:** 30 credits per textured model (20 untextured, 30 for single-image too). All 158 turnaround Kin would be about 4,740 credits, over the 3,000 limit and far over the ~276 left. Only a handful of Kin can get models unless the budget changes: starters, legendaries, the ones on screen most.
- **Size:** 3.5 MB per file and about 25k triangles, even with 8,000 asked for. That's heavy for a phone with several Kin on screen. Decimate or ask for fewer polygons before shipping.
- **Look:** very faithful to the turnaround (the glowing spots, throat sac and smoke ring all came through) and it loads and renders through `glb.js` (`GLB.load` + `GLB.portrait`). Dressing the live buddy in the world didn't show up in my quick test: the buddy entity needs wiring the same way the cast is.
- **Watch out:** on 23 Nov Dude switched the human cast models off because generated models "looked AI-made and clashed with a world drawn in code" (`CAST_ON = false`, glb.js:235). Show him this Kin next to the code-drawn world before doing more. He may prefer the painted turnarounds on cards and in the Kindex and keep code-built Kin in the world.

**Plan:**
1. Price one Kin model with Higgsfield `generate_3d` from its turnaround first. The credit limit is 3,000 total and about 306 are left, so check the cost before batching.
2. Extend `glb.js` so a species seed can map to a model file, loaded the same way as the cast.
3. Fall back to the procedural mesh when there's no model.
4. Do the three starter lines first, test on the phone for frame rate, then decide how many more.

**Done when:** at least one starter line is shown in 3D in the world and in battle, with the procedural Kin unchanged for everything else, and no frame-rate drop on Dude's phone.

**Update 29 Nov (Opus):** a zero-credit look is in the game: Settings > Designer shortcuts > See the 3D Kin test (`G.showKinTest` in main.js) stands Cindrel beside one of your own code-drawn Kin, framed for a few seconds, then turning. The model was slimmed to 600 KB by shrinking its texture to 1024 (`assets/cindrel_test.glb`, uploaded as an artifact asset and mapped in tools/single/assets.json). Dude has not given his verdict yet: **ask him before spending a single credit.** If yes: 275 credits buys 9 models at 30, which is the three starter lines and nothing more. Watch-outs he has been told: the model is static until it has a skeleton, and its face can't show expressions unless code-drawn eyes and mouth go on top.

**Dude's verdict after looking (29 Nov, 20:28):** "the smoke ring is completely static, and these are things that need to be moving." A generated model bakes every part (smoke ring, spots, throat sac) into one frozen shape and skin; a skeleton would move the body but not a ring floating over its head, and the face still can't emote. **Opus recommended:** spend no credits on 3D Kin; keep the Kin in code and use the turnarounds as the target, giving each Kin moving parts of its own (Cindrel's smoke ring puffs out, drifts up and fades; its throat sac swells as it breathes; its spots pulse when angry); keep Higgsfield for cartridge art, attack effects, sounds and story films. **Dude said yes (29 Nov, 20:30): do it that way.** Job six is now moving parts for the code-drawn Kin, using the turnarounds as the target, starting with the Kin seen most (starters first). No credits on 3D Kin. The 3D test button (`G.showKinTest`, `m-kin3d`) can come out once this is under way.

---

## 7. The hidden Kin, Stratakin's Mew (Dude said yes, 29 Nov)

**Asked:** one Kin hidden in the world that the game never mentions, found only by doing something strange, so players tell each other about it and their friends don't believe them. Why: Pokémon only took off when the rumour of Mew went round the playgrounds (slow sales until CoroCoro's Mew offer drew 78,000 entries). Dude is open to secrets but knows they end up online; that's fine, it's how Mew spread too.

**Proposal (Fable to finish the design and show Dude):**
- **Frayling**, a loose thread of the Loom that got out. Small, part stoat, part moth: a soft body with a stitched seam down its back, feathery antennae like frayed yarn, a tail that trails off into glowing threads, and edges that flicker as if not quite finished. It must feel like nature could have made it (design rule), not a real animal and not a pure monster. One stage, mythic, one signature move with its own effect (an "unravel", e.g. it undoes the last thing the other side did).
- **Never mentioned:** no NPC line, no quest, no marker, no hint, no toast naming it before it's caught. The Kindex count must read complete without it; caught, it appears as one entry past the end with a half-unreadable page.
- **Where and how:** the camp where you woke up at the start (the place the player came into the world, which fits the Bourne hook and the code/simulation hint). At night, with no Kin out, standing still for about a minute without touching anything, it climbs out of the brook's reflection. Rarely, from a distance at night, a thin glowing thread flickers there and is gone when you come near: the only clue, enough for someone idling to see it by accident.
- **Catching:** the normal Kin-Link, but it flickers, so the tune-in stage is harder. Its cartridge is a misprint (offset art, doubled name), the rarest look a collector can have.
- **Story:** when the Loom opens at the end, if you have it, it reacts (one line, one film shot). Nothing more is ever explained.

**Done when:** it can be found and caught exactly as above, nothing in the game points to it, and the Kindex says complete without it.

---

## Small open choices to ask Dude

- **The Kin-loss scene (his idea, 29 Nov, after the Pokémon shipwreck episode):** proposed spot is the Halo Pit, where Umbrarch shrugs off your Kin (job 4): it goes to unweave someone you know, your two closest Kin (by bond, not level, so it can't be dodged by leaving them at home) both step forward, you tap the one who stays, and it comes apart into thread while you escape. It leaves its signature move to the other. Nobody says it can come back, but its cartridge stays in the binder, dark not blank, flickering now and then. When the Loom reopens at the end it is the first Kin out, in a form nobody else can catch. **Dude said yes to the Halo Pit (29 Nov, 20:30).** Build it as part of job 4.

- The away-from-home rule on the Linkdown table is 75%. Real fights use half. Should the table match?

## Story bible (29 Nov): roles and structure from Pokémon, Yu-Gi-Oh! and Zelda
Doc: https://claude.ai/artifact/6wc24xBmavcoddbsp8zf3k
- One big question: who is the player and why can they link with Kin (answer in Atlantis); every win nudges it.
- Add a named main rival, always a step ahead, met on every world, turns ally before Halo.
- Tyrants (Keychain, Bigmouth, Stonewall) are the Team Rocket role: between-village schemes, not only their own fights.
- Mentor reveal like King Rhoam. Kinmaster/Umbrarch seen at a distance early, rarely met.
- Start area = Great Plateau: small trials in any order, glider is the earned reward (not bought).
- Moon reactor parts = Divine Beasts: four regions, four people, any order; skipped parts make the finale harder.
- Element arrows as world keys: Ember lights grass/braziers (updraft), Frost freezes water, Tide douses fire/lava vents, Gale spins fans, Thorn grows vine ladders, Spark powers old machines.
- Each place = one episode with one named face; Kin line unlocks when it's done.

## Wild West (29 Nov): DONE in v78, do not redo
- Every Earth plans at least 3 frontier places (driest sites, clustered, one early).
- v78 (Opus, 29 Nov) rebuilt the look in village.js: westHouse false-front plank buildings with boardwalks, porch roofs or striped awnings, two storeys with balconies for the saloon, hotel, sheriff and games parlour; westSpread sets lots back so the dirt main street is wide; westYard water tower, windpump, corral, freight, trough, hitching rails; westEnts painted trade boards on every false front and WANTED posters (Keychain, Bigmouth at the sheriff's, Stonewall at the depot); cacti and tumbleweed in and around frontier towns (ruins.js dryAt). See PROGRESS.md.
- Still open: desert-feel ground in a ring round frontier towns that stand on plains or forest.

## Also done today (29 Nov, v77): clean HUD (one menu button under the minimap), Atlantis seahorse Skerry in the ring pool, Atlantis collisions, traveller off the water. Do not redo.
