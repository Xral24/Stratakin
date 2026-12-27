# Brief for Fable 5: the visual work on Stratakin

Alexander ("Dude") plays on his Android phone, through the Claude artifact "Stratakin v2.5". Everything functional is in place and tested. What's left is how a handful of places look, and that work was saved for you. Below is the list, where to find each place in the standard world, what he asked for, and the house rules.

## Where to find things

New games now default to one shared world, seed "Stratakin" (an empty World box on the start screen). Coordinates below are in that world, so every player sees the same places. To check a spot in the test harness: `h.newGame('Stratakin')`, then `Campaign.sites()`, `Keeps.sites()`, `Sky.sites()`, `Citadel.site()` and `Village.townList()`.

| Place | Where (x, z) | How to reach it in code |
|---|---|---|
| Thornhold, the standard to match | -722, -1018 | `Campaign.sites().fort`, stamped in `js/campaign.js` |
| The Holds (eleven on the surface, one in the Core) | nearest is Blackspire at -924, -707 | `Keeps.sites()`, `stamp()` in `js/keeps.js` |
| Stormspire, the sky fortress | -1162, 686, at y 94 | `Sky.sites()` id `stormspire`, `js/sky.js` |
| The Black Citadel | 950, -1231 | `Citadel.site()`, `js/citadel.js` (appears once all twelve Holds are taken) |
| A city with four quarters | Great Clouddale, 14901, 963 | `Village.townList()` with `size === 'city'`, `layout()` in `js/village.js` |
| Sea villages | type `sea` sites, the ones with the ferry landing | `js/village.js` (sea style, ferry and roost code) |
| The Mining Camp and the mine below it | -559, -447 | `Campaign.sites().mine`, `openShaft()` and the gallery code in `js/campaign.js` |

## The jobs

1. **Sea villages.** He wants them to feel like the Metkayina reef villages in Avatar: The Way of Water. Woven stilt houses over the water, curved organic roofs, walkways and platforms linking them, a reef feel. Keep the ferry landing and the ferryman working (keeper 13, 'station').

2. **The four city quarters.** Cities should read as four distinct districts, each with its own character, not one big block.

3. **The fortresses.** The Holds, Stormspire and the Black Citadel all need bringing up to Thornhold's standard. Right now they're plain walled squares (the Holds), or simpler than Thornhold. Each should feel like a real stronghold of the Kinmaster's: gatehouse, towers, inner keep, banners and dark stone. They have to keep working:
   - the Hold courtyard keeps a dais with the Dark Fusion Table and a clear fighting space;
   - the gate stays at z - 8 (quest pins and the guard muster expect it);
   - Tam is now caged in iron bars in the back corner of the Hold nearest Ysolde's snow camp, at hold x + 5, z + 5 (`cellBlocks()` in `js/campaign.js`), so leave that corner a floor he can stand on.

4. **The mine's look.** The Mining Camp and the galleries below should look like a real working mine: timbering, rails, lamps and ore seams. The shaft ladder must stay one continuous ladder from the gallery floor to the surface (`openShaft()`, repair flag `c.mineShaftFix2`).

5. **The creatures: designed, now yours to polish.** Every Kin has a body of its own (done Friday 13 and the early hours of Saturday 14 November, with him reviewing every sheet). Don't reinvent these; he signed off the ideas. Polish proportions, colour, silhouette and faces, keeping each design's idea.
   - **How it's built.** `LINES` in `js/kin.js` holds the evolution lines by family (`land`, `biped`, `bird`, `serpent`, `floater`, `water` for fish, `legend`, plus `steed`/`steedFull` for horses) and element. Each element has three or four lines of one to three forms; a form is `[shape, plan, name]`. `lineOf(sp)` picks one from the seed (never saved, so old saves follow), `formOf()` gives the body for a stage, and `model()` draws it.
   - **Where each design lives.** Every `plan` is a bespoke design inside its shape's case in `model()`, guarded by a set: `QD` (four-legged, in the quadruped case, including the nine legendaries), `BPD` (bipeds), `BRD` (birds), `SRP` (serpents), `FLT` (floaters, in the `default` case), `FSH` (fish). Round starters are the `BP` sub-switch in the blob case. Each family has its own small kit of helpers at the top of its block (heads, legs, wings, fins, body paths). The six original body plans (bulwark, lanternstag, masker, mantlewalker, anvilmaw, glyphtail) now only appear as some starters.
   - **The rules he set, which every change must keep:**
     - each line starts from something real (an animal, a plant, a thing) and evolves logically: coal into smog into a walking volcano, not coal into a deer;
     - no two forms in an element share a body at the same stage, and starters are all different from each other;
     - every step changes the body, stage 2 to 3 included (stage-3 birds hold their wings open for this reason);
     - Kin, not plain animals: each grows its element (he called the first birds "normal birds" and the peafowl "a normal pheasant" until they did);
     - in the spirit of Pokémon, Yu-Gi-Oh! and Beyblade, never copying a creature (a yellow kangaroo with bolt-tipped ears was pulled for looking like Pikachu).
   - **What he liked:** the round starters, the two-legged lines, the redesigned fish (bubble-fin fry to waterspout rider, galleon sailfish, living fossil) and floaters (raindrop, fountain sprite, tide moon, abyssal seraph).
   - **Sheets:** `tools/test/t-allines.js` (four-legged), `t-bipeds.js`, `t-birds.js`, `t-serps.js`, `t-floats.js`, `t-fish.js`, `t-legends.js`. Each writes one PNG per element to `$OUT`. `t-verts.js` lists parts and vertices per form, heaviest first (World Stag is the top at about 25k).
   - **Not yet checked in the game, only in sheets:** how birds look flying (wings are drawn folded, flight flaps them), riding the new bodies (`seatOf` in `js/main.js` sits the rider on the biggest body blob), and hover heights for floaters and the waterspout rider. Long serpents read small on sheets because the whole body has to fit.

## House rules

- **Commit and push after every piece**, then publish the artifact:
  - The sources are in `src/` in the repo. `python3 tools/build.py` builds the single-file game to `index.html` at the repo root; that file is exactly what gets published.
  - Commit as `git -c user.name=Xral24 -c user.email=xral24@users.noreply.github.com commit`, ending the message with the Co-Authored-By and Claude-Session lines, then `git push -q origin HEAD`.
  - Publish the repo's `index.html` to artifact slug `95c42275-5e63-4850-a378-dd4d1b3950d6` as `index.html`, chaining `base_version` (get the live one with get_artifact first).
  - Add a line to `PROGRESS.md` before `## Still to do` each time.
- **Phone first.** The budget is about 2.3M vertices a frame after the last optimisation pass. Build detail in blocks and in the chunk mesher, not as entities, and check the fps readout stays reasonable.
- **Old saves must keep working.** A place that is already stamped needs a repair flag to restamp, the way `mineShaftFix2` and `pierWays` do.
- **Writing in the game and to him:** direct and informal, no em dashes, no rule-of-three lists, no templated structure. Villagers are humanoid folk. "Indians" stay "Indians".
- **Test harness:** `tools/test/` (Playwright; `npm i playwright`, Chromium with SwiftShader). Run as `ROOT=<repo>/src OUT=/tmp/ node tools/test/t-*.js`. `t-smoke.js` covers every layer, `t-sweep.js` walks every quest pin, `t-sink4.js` checks a Kin stands on the drawn slope, and the creature sheets are listed above. Headless is slow, so give screenshots a few seconds. Filter the console noise with `grep -v "proxy\|fonts\|Allowed\|On the Free\|For details\|connect\|SdkHttp\|Treat this"`.
- **Ground:** the soil is drawn as smooth slopes between block corners. Anything that stands on it should use `R.standY(world, x, z, blockTop, radius)`, which the buddy and wild Kin now do; the player has its own version in `js/player.js`.
- **Gotcha:** in a one-line JS edit, a `//` comment swallows the rest of the line. Use `/* */`.



## Update, 14 November: the visual jobs have had a first pass
Jobs 1 to 4 are done once each (see the last entries in PROGRESS.md): reef villages, four city quarters, the fortresses dressed, the mine dressed, and the railway levelled. Known gaps: sea-village roofs are straight tents because roof blocks only slope at 45 degrees; Stormspire cannot have a tall spire unless the island is lowered (world height 104, its floor at 94); the four quarter landmarks, the Citadel's great tower and the mine's drifts were verified by block checks, not by good screenshots, because fog and tight spaces defeat the headless camera. Alexander has not yet reviewed any of these in play.


## Update, 14 November (later): where things stand after the long session

Done today, all shipped: painted cel shader and one shared eye (LOOK) for every Kin; supersampled portraits; limbs by kind (quadruped LEGK, biped BLK, bird BLEG, wing shapes WINGK); crafted names for every form (KNAMES); movesets from pools with 27 techniques and five ailments; 27 attack animations plus faint and arrival; the folk redesigned (fin ears, gem pupil, cheek bands, builds, hair variants) with headgear and paint refitted; keyframed weapon swings, leaping somersault, shield guard and SHIELD button; Kin wear fitted to torsos, long bodies and headless bodies; element growths on plain serpents, fish and bipeds.

Not yet reviewed in play by Alexander: almost all of the above beyond the still pictures. He asked for work to continue without waiting for approval.

Open: children and elder bodies; mantis nymph and a few other plain forms; mountain accessories; damage/ailment balance; frame rate on the phone with the rounder meshes and 2.25 resolution cap; water riding seen only from underwater; legendaries, steeds and duplicate-line species still on old names.

## Update, 14 November (evening): what changed after that

Read PROGRESS.md for the detail; this is the map.

- **Worlds have their own Kin.** The Moon (24 lines) and the Halo (28 lines) no longer borrow Earth's bodies; the Lost World's dinosaurs are 9 lines of their own; 14 legendaries each have one body. All of it lives in one block at the top of `model()` in `src/js/kin.js` (search `natDone`), driven by `NATIVE`, `LEGEND`, `nativeId`, `nativize`. A form is a chain of `if (P === 'm_...')` branches drawn with the block's helpers (`look`, `grow`, `leg4`, `leg2`, `arm2`, `arc`, `loop`, `core`). `grow()` draws the species' element; every form calls it, so one body appears in several elements.
- **Accessories** find the torso and head through `landmarks()`. Native models carry `native: true`; glowing parts, rings and orbits are ignored; a tube-bodied form names its torso with `core()`.
- **Holds** have a four-level keep (`tower()` in `keeps.js`), gates that open floor by floor, and redrawn warriors with three new kinds (`combat.js`). Tam's cage is in the yard of one of the first three holds.
- **Battle numbers** were tuned from simulated fights, not from play: `tools/test/t-balance.js`. The element chart is now two strengths and two weaknesses each.
- **Earth terrain** has ridges, shelves, buttes and sea cliffs (`colInfo` in `world.js`).
- **Tests** are in `tools/test/`. The ones that matter most: `t-smoke.js`, `t-allmodels.js` (builds, dresses and gives moves to every Kin at every stage), `t-native.js`, `t-wearnat.js`, `t-keep.js`, `t-balance.js`. To photograph the world, freeze the player and call `ensureAround` and `meshPass` as `t-world.js` and `t-terr3.js` do; anything else gives fog or sky.
- **Not verified by a person playing:** frame rate on the phone, combat timing, hold difficulty, how the balance feels. Alexander plays on an Android phone and sends screenshots; fix what he reports first.

## Update, 15 November: the look is now the job

Alexander's direction, in his words and mine. Read this before touching anything visual.

- **Soul and good graphics.** He sent screenshots of cosy block-building towns, lush valleys, sky villages and hill villages, and named the latest Zelda games as the benchmark for the look. Take the spirit, never copy. Be honest with him that a phone browser and code-made shapes will not match a console studio's detail.
- **Nothing on the surface or above it looks square.** Land, cliffs, walls, props: fluid, no hard angles, apart from the angles a normal house has. Blocks show only when you dig: the surface coat comes away and it is cubes underneath, mines are cubes, and the rock floor of the Core cannot be dug at all. Fortresses and the Citadel are fine as they are.
- **A place looks built by one hand.** A village is thatched, a town or city is tiled. Every house in a village shares its limewash (two of cream, white, ochre), its footing and its chimneys; doors and windows may differ. Dark timbers run across the limewash in different shapes. Roof edges are never ruled lines: tiles overlap unevenly, thatch spills over. A windmill stands alone on a knoll with open ground round it, never squeezed between houses.

Where it stands (PROGRESS.md has every change with the function names):

- Land: drops of up to sixteen blocks are drawn as slopes; colour and daylight are blended corner to corner; steep ground turns to rock by slope; shores, pools and the ground beside buildings run in smoothly; crags, rivers and waterfalls exist on Earth. The block grid lines round the player show only on rock underground.
- Built things: timber-framed walls, shutters, porches, brick, chimney pots and smoke, bunting, stalls, barrels, crates, planters, signposts, a windmill, a great tree; turned corners on every built block; Moon pods are smooth glass domes; Halo has dressed sandstone, a tile frieze and whitewashed sloped roofs. Each world has its own horizon.
- Life: leaves stir in the wind, smoke rises.
- Not done: top edges of free-standing walls, plank walls, the last angular steps in the shoreline, land features on the Moon and Halo, anything animated beyond leaves and smoke (birds, butterflies, fireflies would suit).

How to check your work: photograph it. `tools/test/t-play.js` takes gameplay-height shots (this is how the grid lines and trunk problems were found, aerial shots hide them), `t-dress.js`, `t-frame.js`, `t-town.js`, `t-bodies.js`, `t-crag.js`, `t-water.js`, `t-river.js`, `t-biomes.js` cover the rest. Towns are built once per world, so changes to them need a new game; land and drawing changes show in an old save.


## Direction from Alexander, 15 November (evening)

All references are spirit only, never copies. He said it himself: names and looks are trademarked.

- **Riding and breaking in.** No more tap-the-bar. You are on the animal and see it buck under you. A big see-through gauge sits in the middle of the screen, the needle is shoved to one side, and you hold the left stick against it to keep it in the middle. It gets faster the longer you last. `Taming` in `src/js/campaign.js`; `Taming.pose()` leans mount and rider toward the side of the screen the needle has gone to. The seahorse ring in Atlantis is the same ride with no end, paying gems for time survived, ramping until nobody could stay on.
- **Atlantis.** One underwater city in every Earth world, named Atlantis, the size of a city, super advanced. A centrepiece in the spirit of a great indoor ring waterfall. Shops with advanced goods (a spear with an electric blue head, Poseidon's trident) unlocked by quest progress and tied to the other worlds and the Lost World. A seahorse you can tame, and the ring in the middle of the market that you can go back to and get good at.
- **The Lost World (not started, next after Atlantis).** Redo it to the same standard as the rest of Earth, and make it a real Jurassic jungle: really tall trees with big leaves, like the Amazon, thick undergrowth, rivers through it, and mist lying on the ground.
- **The feel of the whole game: RuneScape (spirit only).** He played it as a kid and wants that sense of a world with always something to do, where you get lost for hours. Legendary gear you buy is "damn expensive". Taken from it, told to him: legendary gear in two kinds (best weapons earned from the hardest fights or forged from rare parts, and pure prestige pieces that cost a fortune and only look incredible); treasure trails (a chain of clues ending in a casket with a tiny chance of something unique); skill levels for what you already do (fishing, mining, felling, riding, forging) that open better tools and places; roadside jobs rewritten as little stories. Not started.
- **Every town its own (not started).** His complaint: you reach the next village and it is the same things again, so what is the point. In the spirit of RuneScape, where each city has its own draw: every town gets one thing you can only do there (fishing guild with contests, a racecourse using the riding gauge, a deep mine with its own ore, a night market, a library that starts the treasure trails, an observatory, hot springs, the arena; Atlantis has the seahorse ring), one thing only it sells, and a ledger of a few deeds tied to that place whose reward is the town's own keepsake to wear. The hook exists: `SPECIAL` and `LOOK` in `plan()` in `src/js/village.js` already give stables, aerie, sanctuary and the look shops to particular towns.
- **Halo (not started).** A blend of Mad Max and John Carter: the people, the places, an arena town with big monster animals, half-buried dome huts like a desert moisture farm. He likes this one most.
- **The Moon (not started).** A space-opera port feel for the towns, aliens and animals, no masks or helmets that read as anyone's. Ray guns instead of the bow, a first-person shoot-out part, the Kinmaster behind it all.
- **Said back to him, waiting for his answer:** the bow fails on the Moon because there is no air for the feathers, not because of gravity. Instead of halving all Kin HP on the Moon: Earth Kin at half strength in the open, full strength inside a dome, cured for good by a breather collar earned up there; Moon-born Kin unaffected. Story thread: the Kinmaster had ships, his garrison on the Moon is the ray-gun part, his warlord runs the Halo arena, Atlantis is the one place he never found.

### The story (pitched to him 15 November evening; he asked for a proper one and said Atlantis is where it is revealed)

Already in the game: beaten in the Black Citadel, the Kinmaster says Earth was always too small and leaves for the Moon (`onFinal` in `src/js/keeps.js`, `citadel.js`). His order for what comes next: a base on the Moon with ray guns, beat him there and win the breather collar, he runs to Halo, the arena warlord first, then the last stand.

- **Who he is.** Kinmaster was a title in Atlantis: the keeper of the fusing hall, where every Fusion Table on the land was made. His name was Calder. His daughter Isla rode seahorses in the ring.
- **What broke him.** The Mantlewyrm turned over in its sleep under the Earth, the seabed dropped and the old city went with it. Her seahorse (Skerry) came back. She did not.
- **What he decided.** Atlantis lives by trust: you earn a Kin and it carries you. He decided trust is not enough. He twisted the crystal that lets rider and Kin feel each other into the Binding Crystal. Kin first, then people (the Bound). Atlantis cast him out and sank a new city where he has never looked.
- **What he wants.** An Old One sleeps under each world: the Mantlewyrm (Earth), the Selenaut (Moon), the Ringwarden (Halo). He means to chain all three and fuse them into one beast that answers only to him, so nothing wakes again unless he says so. Tyrants, holds and the Halo arena feed that.
- **The player.** Proof he is wrong: your Kin carry you by choice. The seahorse in the Atlantis ring is Isla's and has thrown everyone since. Stay on her and the Speaker of the city, his sister Nerissa, tells the whole story.
- **The trident.** The one thing that cuts a Binding. It takes a piece of each world to forge: a tooth from the Abyssaurus (the Lost World sea), selenite from the Moon, a ring shard from Halo.

## Direction from Alexander, 15 November (night)

He played the published build on his phone and sent nine screenshots. In his order:

- **Slivers of sky in the ground.** Along the station platform and the track bed you could see pale blue wedges. They were real gaps: smoothed land lying against a built block at its own level (platform paving, the bed of the railway), where the land's edge is carried up or down by what lies past the corner and neither side drew the face between them. Closed in the mesher by a pass that fills the slot (see "where smoothed land lies against something built" in render.js). `t-holes2.js` walks the platform and the line; `count-sky.py` counts the flat sky colour in the shots.
- **Village gates.** "Two logs, not even homogenous, floating bizarrely." Every opening in a town wall is now a proper gateway: a tall pier each side (the wall's own block, five high), four blocks clear under the head so the train goes through, and a `GATE` mark at the middle that the mesher draws the head from: on a palisade a great log with a thatched roof riding on it, a shield hung under, a lantern at each end; on stone, iron and voidsteel an arch with a battlement and pennants. The railway's opening is a gateway like the others and shares a pier with the road gate where they stand side by side.
- **Towns.** Only the first village should be small. The second one he reached needs to be bigger with more in it, and every town after that has to be a step up. Read how RuneScape and World of Warcraft do towns before building.
- **Atlantis.** The look is right ("you've hit the nail on the head"), the content is bland: six huts. Make it about twice the size and fill it: a school you can walk into with a shelf of children's books on the history of Atlantis that you tap to read, living quarters, more to do.
- **The tyrants** and the Kin that fight for them: redo to the new standard of graphics.
- **Betting games in every town.** A village champion at a throwing game (five throws each, shards staked), a card game in another, chess, draughts, and so on. Hard, and you really lose the shards when you lose.

### What the reading on RuneScape and World of Warcraft says, and what to take from it

- RuneScape gives each place a job nobody else has. One village is where the flax field and the spinning wheel are, the next is the fishing shore with the range beside it, another is the market whose stalls you can steal from while two guards watch, another has the tannery and the furnace by the bank. People go to a town because of what only it does.
- It also gives each region a list of small local deeds, graded easy to elite, and a standing local perk for finishing a grade (free flax every day from the flax keeper, a faster wheel). That is the "ledger of local deeds with a keepsake" already planned: keep it.
- It had a games room under a castle: draughts and three other board games against other players, a ranking that starts at 1000, rooms upstairs you may only enter at 1500, a bar between matches. And an arena outside a desert town where players staked coins on duels, which became the busiest gambling spot in the game. So: board games with a rank, and stakes that hurt.
- World of Warcraft's fair has a row of booths, each one small game (rings thrown onto a turtle that moves, a shooting gallery where the lit target scores and a quick shot scores double, moles to whack, a cannon to land in a ring), each costing a token and paying tickets you spend on prizes at the stalls.
- What players say makes a WoW town feel lived in: people who walk about, talk to each other, sit at tables, sleep, children playing in the street, guards on patrol, folk who react to you. Not one busy square with dead streets round it.

So for Stratakin: every town gets one thing only it does, one game with a champion and real stakes, one list of local deeds with a perk, and its people spread over the whole town with things to be doing.

## Direction from Alexander, 13 December: every Kin its own creature

The ask, in his words: "none of them look like each other ... even from behind, from front. Like the bodies are completely different, everything is different ... plus the mouths." The reference is Pokémon Red/Blue: even as Game Boy sprites, every one is unmistakable.

What we found when we compared. Of our hand-drawn Kin, 57 are four-legged, 16 floating, 4 two-legged, 1 fish, 1 blob; every one uses the same eye helper (look(), 273 calls) and many the same smile() (71). That is why they read as siblings. Pokémon's biggest groups are bipedal-with-tail, then quadruped, then bipedal-without-tail, and inside each group no two share a balance point.

The rules for the redesign:
1. Silhouette first. Render the Kin solid black, front AND back. If it could be confused with another Kin, it is not done. (tools/test/t-trial.js renders front, back and silhouette.)
2. One defining idea per Kin, pushed until it is the silhouette: the throat sac, the shears for a beak, the fists bigger than the head. Everything else stays simple. Two to four colours.
3. Spread the body plans: kaiju bipeds leaning forward, spindly bipeds, no-neck blobs, serpents, shell-carriers, many-legged, flat hulls. Far fewer plain quadrupeds.
4. Move the balance point: front-heavy, back-heavy, all head, all legs. Never the same twice.
5. Necks: none, or long. No middle necks.
6. The outline's edge carries the element: spiky for Flame and Spark, flowing for Tide, leafy for Bloom, blocky/boulder for Stone, shards for Frost.
7. Every Kin its own eyes and its own mouth. The mouth is often the biggest thing on the face, and usually open: gaping, fanged, beaked, a one-fang grin, a glum underbite. Use glare() and maw() and make new ones; stop copying look()+smile().
8. A back worth seeing: tail, spines, crest, shell, a bush, something that says who it is from behind.
9. Muscle definition where it makes sense (his addition): on the fighters, the kaiju, the stone and armoured ones, the boxers (bulges for shoulders, biceps, forearms, chest, thighs; a ridge or two across the belly). Never on the furry or woolly ones, the serpents, the fish or the floaters.
11. Always a link (his note on the trial): a head never just sits on a body like one ball on another. Shoulders, traps, a thick neck or a chin sunk into the chest join them. A mouth never sticks straight off a body either: grow the face, the bow or the snout big enough to hold the mouth (Paddlet's grin now sits in a rounded bow; Snapkin's head sits down in a boxer's shoulders). docs/trial/six-kin-fixes.png.
12. Teeth differ too (his note): never the same row on every Kin. Toothless and gummy with a tongue (Cindrel), two big buck teeth (Paddlet), a crooked underbite with a gap (Grubble), shears for a beak (Trimble), a single fang (Snapkin), flat grinders chewing sideways (Packrime); also needles, tusks, a beak, a jaw too big for the face. docs/trial/six-kin-teeth.png.
13. A story for every form: a short Kindex line in the spirit of "spits fire hot enough to melt boulders". The game has no Kindex text yet; add a lore field per form and show it on the Kindex page.
Count on 13 Dec: Earth 115 kinds (137 forms, 79 hand-drawn), Moon 65, Halo 64. Agreed way of working: one by one, in the order players meet them, starting with the six trial lines, batches of about six with a before/after picture for his yes or no.
14. Coats, the Pokémon way (his ask: compare feathers, fur, wool, scales, skin). Pokémon never texture a coat; they imply it in two or three places on the outline and keep the rest smooth with flat colour. Fur: a jagged ruff or collar, cheek tufts, a tail tip (Growlithe's chest, Flareon's collar, Arcanine's mane). Feathers: the body smooth, then three to five big "finger" feathers at each wing tip, a crest plume, a tail fan (Pidgeot, Fearow). Wool: four to six big cloud lumps, never fuzz (Mareep). Scales: bands across the belly and maybe a few plates, the rest smooth (Charizard, Gyarados). Skin: smooth, with spots or stripes doing the work. Ours fail both ways (docs/trial/coats-now.png): Shalewing's wing is one flat plate with nothing to say "feather", while Packrime is cones all over and Mantlewyrm plates all over, which reads as noise. Real-texture coats were already tried on 9 Dec and rejected ("look weird"); this is the alternative. Trial (13 Dec): Shalewing young rebuilt smooth with finger feathers, a three-plume crest and a tail fan; Packrime's coat moved to six wool lumps on the back, a ruff at the chest and a woolly tail tip (docs/trial/coats-trial.png).
15. Legs and arms grow out of the body (his note on batch 1): never a tube stuck on with a cap at the top. leg4/leg2/arm2 now put a haunch, thigh or shoulder where each limb leaves the body. Mouths are set into the face, not pasted on: maw() takes a lip colour (an upper lip just behind the mouth's edge and cheeks at the corners), lips() does the same for hand-drawn mouths, and the mouth line's thickness follows the mouth's size. Each evolution must read as a different stage from the one before (young Snapkin was too close to Clapjab; now a round little bruiser, then the lanky one, then the heavyweight).
16. Nothing is stuck on (his note, "that's for everything"): whatever grows out of a Kin (chimneys, masts, crystals, horns, spines, ice) rises out of a mound or root of its own body and flares at the base, so the line runs on from the body without a hard cutoff. Hard edges only where the body actually ends. Props a Kin carries (Topiarch's leaf shield and bamboo spear) are held, not glued. He loved Shearling (Trimble's middle form); Topiarch is now a little leaf soldier on two feet, not a garden on its back; Glacierdrom's ice grows up its spine as a range of peaks, not a block.
10. Ferocious enough to fight for you, loveable enough to keep. Not a real animal (Packrime's first try came out a llama: rejected), not a pure monster.

The trial: six young forms rebuilt in kin.js behind window.KIN_TRIAL (off in the game): Cindrel (front-heavy toad, all throat sac and singing mouth), Paddlet (a flat grinning hull with eyes on stalks), Grubble (nearly all head: stone brow, drill nose, tusked underbite), Trimble (a hedge-ball on its back, shears for a beak), Snapkin (stilt legs, fists bigger than its head, lightning ears, one-fang grin), Packrime (a question-mark neck, a hanging glum face, baskets too big for it). Alexander approved the direction ("Yeah, definitely"). Before/after: docs/trial/six-kin-trial.png. Weak spots he was told about: Packrime still reads a bit horse, Paddlet's paddles too thin. Next: carry the same push through their middle and final forms, then the rest of the set, and switch the trial on.

Cartridge art (v191) already follows the sprite idea: Kin fills the frame, thick ink outline, ink inside where colours meet, soft element-coloured backdrop (docs/trial/cartridges-v191.png).

### 13 Dec, after Rhydon (v200)
17. Eyes sit in the face under a brow ridge, with a crease below. Never eye balls stuck on top of the head.
18. Hands and feet have fingers and toes with claws in a different colour. No round blobs for hands or feet (leg4/leg2/arm2 now do this by default; `paw: true` for a soft foot, `claws: false` to drop them).
19. Body and tail are one sweep (one tube from shoulders to tail tip), with bands round the tail. No tail stuck onto a rump.
20. A belly plate is set into the front with a ledge of chest muscle over it, not a ball in front of the body.

### 13 Dec, Gen 3 to 5 sprites (v201)
21. Ink lines go where one part stands in front of another (arm over chest, leg over belly) and round the outside. No line where a part grows out of the body. The renderer now pushes the outline back from the eye so joins lose their seam line.
22. Fire is layered tongues, red outside, orange, then yellow at the heart, jagged and leaning one way (Typhlosion's collar). Not single orange cones.
23. Fur is clumps with a zigzag edge in two tones (Zigzagoon), not round fluff balls. Wool is lumps; scales and hide get plates and bands.
24. Every Kin reads from its outline alone at sprite size: one big shape, one thing sticking out that nobody else has.
25. Build the head on its bones first: a skull that stops at the top of the mouth, a lower jaw hinged under it with a real gap, and the roof, floor, tongue and back of the throat set inside. An open mouth is a hole you can see into from the side, never a red blob on the face. Nothing else (torso, chest) may poke up into the mouth space.
26. Brows sit on the skin: each point is placed on the head's surface, a low ridge sunk mostly into it with a thin crease under. Never a tube standing off the face.
27. Pecs are flat slabs running up and out into the shoulders with a crease under each to the armpit; where they meet is the breastbone line. Never two round balls.

### 13 Dec, skeleton and skin (v209)
28. Every Kin is built as a skeleton first: a spine from the tail tip through the body, up the neck into the skull, and a bone down each limb (kin.js `spine`, leg4/leg2/arm2). Nothing may float loose; the head is joined to the body all round.
29. Over the skeleton and the shapes goes one skin (js/skin.js): the shapes are an armature, the skin is poured over them with a smooth fillet wherever two meet, like clay smoothed with a thumb. Set `skinG = 1` for the parts under the skin; eyes, teeth, claws, clay and glowing bits stay hard pieces (skinG 0, eyes and claws do this themselves). A limb melts into the body only near its joint, so arms are never webbed to the chest. `blend` on a part (0..1) keeps a muscle's edge crisper (pecs 0.25).
30. Paint: a part with `{ paint: true, soft }` recolours the skin that passes through it and is not a shape: the inside of a mouth, bands round a tail, markings.
31. Kin are matte dry clay: no shine, soft light, and the hollows (neck line, armpits, mouth corners) darken a little, baked from the skin's own shape.
32. A face has a profile: brow, a step down to a muzzle that juts, an overbite, a chin, the jaw line running back to the throat. The head sits forward of the shoulders with a neck line behind it.
33. A fist is the Kin's own hand grown big at the end of the forearm, knuckles in a ridge and a thumb folded in, all in the same clay (kin.js `fist`, `boxArm`). Never a ball on a stick. Wraps are painted round the wrist; sparks and bands are hard pieces of light.
34. Keep clear air between a limb and the body everywhere but its joint (at least a finger's width). Closer than that, the skin bridges them with a strand.
35. Ears and tails of light (`bolt`) grow out of a root of skin, then turn to light.
36. Each Kin gets its own pose and face from its story: Snapkin a cheeky guard and one-fang grin, Clapjab caught mid-jab with a sly cocked brow, Thunderfist standing easy with fists hanging and a scowl. The kit gives the rules (bones, skin, mouth as a hole), never the same face.
37. Flat parts (ears, flippers, oar blades, fins, sails) are turned ellipsoids under the skin (kin.js `oblob`), so they melt into the body like everything else. A sail is a fin of skin stretched behind a mast that is a spine grown out of the back, wide at the foot and narrowing up.
38. Paint never counts toward a Kin's size, frame or hitbox (kept in `model.paints`, not `boxes`); it only colours the skin it passes through. A Kin with thin flat parts asks for a finer skin (`skinRes0`).
39. Eyes on stalks have no brow (`noBrow`); the stalk ends in a cup of skin the eye sits in.
40. A part that moves on its own (Tunnelor's and Quarrywyrm's drill) is a hard piece on a life bone (`LIFE(9, piv, { mode: 'drill', on: 1 })`) turning in a socket of skin. The skin never spins or stretches with it.
41. Anything set into a surface (stones in a scalp, studs) is placed on that surface by its own maths (`pebbles`), half sunk. A small piece placed by eye floats off the skin.
42. Don't give a stone head an orange underside by `under`: on one skin it leaks into every downward-facing crease of the face. Colour belongs to the shape or to paint.
43. A mouth can be a ring (`ring` of skin for lips, paint for the dark inside, teeth pointing in): Quarrywyrm's bore. Keep the eyes clear of it.
44. Anything laid over a Kin (leaves, scales, feathers) is placed on its real skin: `probeOn([bones])` takes the skinned shapes on those bones, `hitSkin` shoots in from outside to the surface and its normal, and `leafOn` lays each leaf there, root on the skin, hanging down it (`hang` for how much it falls like cloth), tip lifting (`out`). Laying them on a guessed ellipsoid left them buried inside the traps and spine.
45. Leaf armour reads as leaves when each is a thin turned ellipsoid under the skin with a low `blend` (about 0.22), in rows that overlap like shingles, the colours mixed through the rows. Cover the back and the nape too: a collar row up the back of the neck.
46. A beak can be an object (Trimble's shears): `headKit({ noMouth: true })` for the face, then the hard thing grown from a root of skin.
47. A smug face (`mood: 'smug'`): both lids heavy, looking aside, brows a little raised, one cocked.
48. Wool is clouds, not fuzz (Pokémon's sheep): `woolOn` sets soft round lumps on the real skin all over a part, and `woolNeck` runs them up a neck (`all` for the throat too). Paint the skin under the wool in a wool colour, or the creases between the lumps show the hide through them as dark stripes.
49. Paint is the last word on colour, so keep a wool-coloured paint clear of anything of another material that grows out of it (ice humps, crystal roots), or those turn to wool too.
50. A glum face (`mood: 'glum'`): the lids come down in front of the top half of the eye, brows up at the middle, a long face, a sulky lower lip. A lid that sits behind the eye reads as surprised, not sulky.
51. To stop a long-necked quadruped reading as a horse: shorter, thicker legs with wide feet, a barrel of a body, the neck hooked over rather than straight, and a silhouette broken by wool, humps or a ridge.
52. Breath, smoke and steam drift on a life bone (`LIFE(13, ..., { mode: 'puff' })`) and stay small: in a still portrait they are caught at any moment.
53. Spikes and crystals grow out of a thing, never sit on it: each one's foot is on the surface it comes from (worked out from that shape), a root of the same material swells round it under the skin, and the hard spike itself starts deep inside so its flat base never shows. Spread them over the form, not only the very top (Dude, 13 Dec, Caravice's ice humps).

### 13 Dec, special not generic (v217)
54. "Anyone who sees Pidgeotto knows it's Pidgeotto." Every line needs a signature nobody else has: a material it is made of, one colour accent, and one shape in the silhouette. A plain animal in the element's colour is not a Kin. The Shalewing line is the slate falcon: split-slate tiles for crest, wings and tail; orange lichen grown on it (it sits so still); a falcon's dark helmet and cheek stripes, yellow eye rings, yellow cere and feet.
55. Shards (`shard`): hard square-cut slabs of a material (slate, crystal, bark), rooted in the skin, with an optional coloured end (`tip`) or crust (`lichen`). `slateWing` lays a wing as a skin with painted courses plus shard secondaries and primaries; raise wings in a V or arch them (mantling) so the portrait shows their surface, never edge-on.
56. Small hard pieces get finer ink (the outline width is carried in the normal's length, set per part by its size): a beak, claw, tooth or spear with a body's line weight reads as a black wedge.

### 13 Dec, slate falcon polish (v218)
57. Flat hard pieces taper (`shard` and `oblob` with `taper`): feathers, crests, crowns and flakes narrow to their tip, and the coloured tip band and lichen follow the taper. Square-ended slabs read as planks from the side. Secondaries are broad and overlap along the trailing edge with alternate ones set a hair lower, so the edge scallops.
58. Birds stand on bird feet (`foot(..., { bird: true })`): a pad, three toes forward and one back as skinned tubes, hooked dark talons. A round blob foot on a bird reads as a toy.
59. Growth on a surface (moss, lichen cushions) lies flat on it: an `oblob` laid along the skin's normal, wider than it is tall, melted in. Round balls read as peas stuck on.
60. The skin's blend scales with the whole Kin's size, so wide wings (or any long limb) make it swell over a small face and bury the eyes. Give such a Kin a tighter blend (`skinK0`, e.g. 0.02 for the grown slate falcons) and always check the eyes in a face close-up, front and three-quarter: white, iris, pupil and glint must all show (Dude, 13 Dec: "the second evolution doesn't have any eyes").

### 13 Dec, the Kilnip line (v220)
61. A carried structure sits on the body like a tortoise's shell: the hard crust (tiles over a mortar dome) on top, and the fur belly bulging out below it, wide enough to hide the mortar's lower half. A ring of fur under the crust's edge (a closed tube under the skin) makes the skin rise to meet it, so there is no slot between them. Embers glow only in the seams near the crown: a second, hot dome pushes up through the mortar there (`kilnCrust`, `glowFrom`).
62. The line's signature is laid brick: tiles set in courses, each a little different in size, set and firing, half a tile over from the course below, with the lowest course flared out like eaves and moss and daisies in the seams (`kilnCrust`, `kilnCone`, `kilnDome`, `sprig`, `daisy`). Each stage builds more on it: a crucible of embers, then a beehive kiln with oven doors and a chimney, then a whole potters' town.
63. Count triangles before shipping (`t-tri.js` splits them by kind and detail level). Small hard pieces add up: a detail-3 blob costs about 375 triangles, detail 2 about 125, detail 1 about 108. Plates, motifs, moss, petals and pots take detail 1 or 2. Keep a common young near 40k and a full form under about 67k.

### 13 Dec, the Pebblub line (v221)
64. Things a Kin wears or glues on (stones, plates, a belt) are hard pieces seated on the real skin: build the body first, `probeOn` its bone, and cast in from outside (`hitSkin`) to find where each piece goes, sunk part way in. Put `bone` back on the body after building a head, or what follows rides on the head and the probe misses it.
65. A shut mouth on a closed face is a line laid on the face (cast onto the skin, paint), turned the way the mood goes, and drawn after any paint that covers the same place: later paint wins. The head kit's open mouth paints the inside dark red, which bleeds onto the face when the jaw is shut; for a shut mouth build the lips by hand (`toadFace`).
66. Big stones keep few facets (`facet: 3` or `4`): blob detail grows with size, so a boulder rounded like a body costs 600 to 900 triangles and looks like soap. Cut-stone facets are cheaper and read as stone. A golem's limbs are stacks of boulders enclosing the limb, skin showing only at the joints, not plates stuck on its side.

### 13 Dec, the Husklet line (v222)
67. A carried shell is a skin of its own (its own `skinG` group), so it can be painted without the paint touching the body. It sits flat at its foot (`floor` on the group: nothing of that skin below that height), and its doorway is carved, not left as a gap: a `cut` shape is taken out of the skin with a rounded edge, and the rim runs round the foot and up over the doorway (`paintShell`). Each shell asks for its own fineness (`res` from a cell size), so a small shell in a stack is not built as finely as a big one.
68. Painted decoration is paint on the skin, laid on its true surface: a folk flower at the crown, motifs round the sides (tulips, berries, bells), dots above the rim. Nothing painted may run into a doorway or under the foot.
69. A face inside something else (a shell, a hood) is cast for with `probeOn(bones, group)`, its own skin group only, or the cast hits the thing around it. The `wide` mood: big round eyes wide open, a big dark iris and two glints, for a small worried face.

### 13 Dec, the Dewlet line (v223)
70. Leaves are slabs broad at the base and drawn to a point (`leafS`: box about 0.6 with a taper). A tapered ellipsoid alone comes to a point at both ends and reads as a thorn. Leaves along a vine lie toward its tip (`vineLeaves`, `ang` about 0.55) and start at the vine's surface, not its centreline, or only their tips show.
71. Anything laid over a curved surface (petals over a lantern's shoulder, a cap) is seated on the surface itself, centred on it and turned to its tangent, never on the chord between two surface points: a chord runs inside a convex surface and the piece is buried.
72. Light carried by a Kin hangs on a swinging bone from the end of what carries it: a drop (`lightDrop`), a paper lantern like a winter cherry (`paperLantern`: a glowing onion, paper ribs, a cap of petals), lit buds (`hangBud`). Its stalk curls over smoothly as a vine does (a crook of many points), never in straight segments, and it hangs clear of the body. Big round eyes on a gentle Kin go without lids (`noLid`): a lid over a wide eye reads as a frown.

### 13 Dec, the Flicket line (v224)
73. Fire is feathered (`flame`): three slabs one inside the other, dark outside to a pale heart, drawn to a point, the inner ones much thicker than the outer so the layers show from both sides; a small second point curls off the tip. Rings of fire are many small flames on an orbit bone (`flameRing`), kept clear of the face.
74. A dark hide with fire in it has a dark skin: the glow is paint (belly, chest, zigzag cracks along the flanks) and the scales are hard plates seated over it (`charScales`). A glowing skin with dark plates on it reads as an orange animal. Lines on a dark face (shut eyes) are drawn pale (`eyeLine`), and shut eyes sit on the front of the face, not its sides.
75. No limb ends in a stump, whatever the pose (Dude, 13 Dec, Flicket: "no hands or claws on this one"). A limb posed by hand, off the usual leg and arm helpers, still gets a hand or foot: a pad, three spread digits long enough to read through the outline, a claw on each, spread across the view the card shows.

### 13 Dec, the Burrball line (v226)
76. Leaves wrapped round a ball are domes, not slabs (`wrapLeaf`): an ellipsoid nearly as deep as the ball's radius, centred inside it, so the middle stands proud and the edges sink into the ball; a second, slightly wider and lower dome in the rim colour shows only as the pale edge. Flat slabs on a ball stick out like planks, and a shallow lens gives no relief. Do not taper such a dome: a taper thins it about its own centre and the thin end sinks out of sight. Size the leaf to the ball (length about 1.4 radii), not to the Kin's scale.
77. A plain ball needs no fine skin: `skinRes0` 46 to 62 is enough (a ball at 70 was 46k triangles). Big hard domes take `facet` 4 or 5.
78. The `sly` mood looks aside under a lowered lid, and on a small or deep-set eye that buries the white of one eye. Use it only with a big eye set well out (`out` 0.6), and check both eyes from the front. A halo of fire is a standing wheel of flames on a pulsing bone behind the head, not an orbit ring, which only works lying flat.

### 13 Dec night, every Kin (v229 on)
79. Every Kin wears the clay skin. A design that sets no `skinG` is skinned automatically (kin.js, before the paints are split off): round blobs and round tubes thick enough to be flesh, on body, head, limb and tail bones, melt into one skin; thin, lit, tapered, shaded and life-bone parts stay hard. `NO_AUTOSKIN` lists designs it spoils; `window.AUTO_SKIN = false` shows the old look. This is the floor, not the finish: a line is only up to standard once it has been rebuilt by hand on rules 17 to 78.

80. The common Earth lines and the steed are drawn in one block in kin.js (`COMMON_P`, just before the trial list). To rebuild another archetype line by hand, add its plan names to `COMMON_P` and give it a branch there: that is all it takes to pull a plan out of the old archetype drawing code and onto the skin. Draw at one size; the model's own scale grows the stages.

81. The block has helpers that find the skin for you: `cEY` sets eyes on whatever the front of the skin turns out to be, `cML` paints a mouth line (curve up to smile, down to frown), `cTop` finds the top of the skin at a spot, `cLine` paints a line across it from the front, back or top, `hard(fn)` draws hard pieces without touching the skin group. Use them rather than guessing where the surface is.

82. For `leafS`, `shard` and `flame`, the `face` argument is the direction the flat side FACES (its normal), not the direction it is wide in. A mane seen from the side faces x. A wing feather faces up. Getting this wrong gives slivers from the view that matters.

83. Check a pale Kin against a pale background before judging a part missing. A Gale horse's mane in its own pale colours vanished on the test sheet; pick whichever of accent and belly is darker and mix in the dark colour.

84. `Math.sin(u * 3.1416) ** 0.8` is NaN at u = 1 (the sine goes a hair negative) and one NaN radius kills the whole skin build. Clamp before a fractional power.

85. A line's signature should survive all three stages and change with age: the husk moves from head to hips, the mittens float until there are arms for them, the heel wings go from one feather to three. That is what makes three bodies read as one animal.

86. A shared skeleton (`beast`, `man`, the bird helpers) gets a line standing in one pass, and one pass is not the standard. Dude called the three lines built that way "very, very basic". A line is done when it has had several passes with pictures and he has looked at it: detail built on the body (beak in two parts, hackles, brow, claws), a silhouette no other line shares. Do one line at a time and show it before starting the next.


87. Before showing a line, put it beside a clay one (Regattan, Oarfin, Snapkin). Sails, fins, bills, lips, spears of the body, tails: all grow out of the one skin. Hard pieces only for eyes, teeth, claws, things set into the skin and things held. A new helper that draws parts as hard slabs is the old habit coming back (Dude, 14 Dec, sail fish v242).

88. A mouth is built, never paint alone: headKit for a muzzle, or lips sculpted in the skin (jawHead) for a wide flat face like a frog; check close-ups from the front and side before showing. Puppets keep stitched or painted mouths (Dude, 15 Dec).

## THE STORY SPINE: THE MASTS (agreed with Dude, 20 Dec 2026; built v307–v316)

The antennas tie the whole game together. Check every quest, film and line against this.

**Why.** A Link is how a person and a Kin hold on to each other. The Kinmaster's masts cut that thread: inside dead ground no Kin answers anyone, except the ones he has had re-made, the collared Kin. Collared Kin are Garrow-bred (Hob Garrow's pens, for money) and cannot be linked. The keeps are his test sites; the master mast is on the Black Citadel.

**Who.** The Garrows: Hob (Rook's father, the famous breeder), Rook (the rival), Warden Crale, Tobin. There is no "Ox company": that was only the name of their red. The Rustcoats, Sump and Brindle, are the Team Rocket pair: crooks who ran the Garrows' errands and flew his cells until they looked in a crate. Both of these he said yes to on 20 Dec and both are built (v320): Finch is the Link's inventor, his notes stolen the winter the Garrows began selling Links, the masts his coil wound backwards; Rook turns on his father when he finds the Garrow brand on a collar. Hob is Rook's FATHER in every line (v367: he was his uncle in eleven).

**Earth, in order.**
1. The opening: Maren's egg, Rook, Keychain, the first village.
2. The keeps. Each stands in dead ground (216 blocks, less near a town) under a dome, fed two ways: live lightning from Stormspire and a hidden lava plant. Sealed until a feed is cut. Sword, bow, shield and armour are what the keeps are for; Kin grow elsewhere.
3. Stormspire (no dome: he never thought anyone would get up there). Smash the storm cells between lightning strikes. Lightning stops everywhere, rings halve, domes flicker. Couriers fly cells back: shoot them down or in about 3.5 hours of play it is rebuilt and you raid it again.
4. The miners' tip: Garrick, once the lightning is out, about the warm, humming galleries. The Deep Chart. The lava plant in the Core (no dome either): four heat cores. Both feeds dead: no domes at all.
5. Each keep, on foot: relays, yard, great hall, upstairs and the battery heart, the warlord on the roof with two collared Kin. The larder's haunches, herbs and honey cake are the only place those come from. The Rustcoats camp near each keep with a tip; before the last one Crale catches them.
6. An empty keep is retaken (men only). A deal with a freed village's elder settles it for good, one keep per village. A settled keep lights its portal: his own network between keeps, Stormspire and the plant. The train still serves the villages.
7. The Black Citadel, once the crystal is whole: the master mast's dead ground over all of it. On foot: a torch for the thorns, the Rustcoats' Black Link for the dead gate (they are in a cage in the outer court), a pick for the rubble, the three targets, the stair. He talks over the speakers the whole way, petty and put out. The lever by the throne kills every mast; the Kin come back; only then does he come down, and it is your Kin against Gravemaw, then Vexmaw as he runs for the Nightwing.

**After Earth.** Built (v321, he said yes): one mast on the Moon (the Stillfield) and one on Halo (the Hushworks), on their own cells, each on its world's shelf in the log since v367. Proposed and not yet agreed in detail, the same idea, bigger each time: on the Moon the reactor could power an array that jams a whole world (he and the doctor want the same machine); on Halo, under the arena, one mast that reaches the Loom itself, which is where Umbrarch and the T-Rex come in. Atlantis is still where the truth about the weaving is told.

## Unlocks are occasions (Dude, 23 Dec 2026)
"You just activated the train. It's cool, make a big thing out of it. For all these things that you can unlock, you need to make a big thing out of them every time."
- Anything new the player can now use, ride, enter or reach gets `UI.unlock(title, sub, { kicker })`: gold flash, turning rays, confetti, the hero's riff with brass, a burst of light round the player. A line of text on its own is not enough.
- The announcements the game already made are turned into unlocks by the `UNLOCKS` table in ui.js. A new unlock needs either a line there or its own `UI.unlock` call.
- The biggest ones get a film as well. The first train into a mended station is the model: five shots, each showing something the player caused.

## Trains have two fronts (Dude, 23 Dec 2026)
"The train, it could even have two fronts."
- Stations are dead ends and a train cannot turn, so no train ever leads with a blank end. Each world's train has a front at both ends: the engine at the gate end (the end that pulls out on every ride, and the end the first-train film finishes on), and a second front on the carriage next the buffers, which is what leads her in.
- Earth: a small smokebox, a lamp on the brow, two panes, a red buffer beam, a cowcatcher and its own little chimney, which smokes when she moves. Moon: the Glide has a nose on each end pod. Halo: the Rig carries a second plough and tusks on the wagon's tail, with a firepot for a lamp.
- A longer train must keep this: whatever stands at the buffer end carries the second front.

## The glow, and how often (set 12 Dec 2026, asked again 23 Dec)
- Only the egg Kin glows (Wishlop and what it grows into). Against Rook, always: it is how that fight ends. After that one fight in ten is primed, and in a primed fight it goes off once: on the press that would finish the other Kin, or when yours is about to be knocked to 30% or less. It wins the fight. The player cannot set it off.
- Power Up is the one the player controls: any Kin, one notch per fight won, ready at 20 (10 once the Starwell is lit), won first at the Strata table.

## He plays with the phone upright (24 Dec 2026)
- Dude's phone is held upright: the screenshots he sends are 1080 x 2316, and manifest.json says portrait. A picture on his screen is about 40 degrees wide and 75 tall. Anything with a camera of its own (films, the glow, catch films, unlock banners, fights) is checked at 412 x 860 FIRST and on its side second. I staged the glow on a wide screen only, and on his it was a beam crossing an empty field with neither Kin in it.
- `Battle frameOf()` gives what the screen can hold; a camera that must show two things asks it, instead of assuming a width.
- Stills of anything timed are taken with the clock and camera stepped at 30 a second and then frozen (t-glowp.js shows how): the test machine's own slow frames otherwise run the moment on while the picture is taken.

## Dinosaurs are flesh and blood (Dude, 24 Dec 2026)
"The dinosaurs shouldn't glow in the evening or at night ... everything else is digital. The dinosaurs aren't, they're real and organic." No night markings on anything with `sp.dino` (render.js `kinGlowOf`), and nothing else that marks a creature as woven should ever be put on one.

## What is drawn stops you (Dude, 24 Dec 2026)
"Double check everything across all three worlds, that anything that's supposed to be a solid, you can't walk through it ... just one of those, it makes the game look pretty shit." A standing rule, not a list of fixes.
- What stopped the player was blocks, and blocks are square and whole. Most of what he now looks at is not blocks: models (the Starwell, a catch bowl, a signal, a train), and shapes the land's mesher draws whole over blocks it hides (a Halo hut, a Moon pod, a boulder, a fountain). Wherever the drawing and the blocks disagreed he could stand in the difference.
- The answer is `Solids` (player.js): one book of solid things per world, asked by `Player.collides` after the blocks.
  - A MODEL stops you at its own triangles (box against triangle, exact). Nobody registers anything: each frame `Solids.frame` looks at what is being drawn, and a model that is a thing (`isStatue`, or `solid: true`) and has stood still for a third of a second is stood in the book; when it moves or is no longer drawn it is taken out. So a train is solid at the platform and not on the move.
  - `R.entityMesh(key, build, true)` marks a model SOFT: walked through on purpose (standing crops, a spider's web). Pure light is never solid (beams, the film in a portal). Creatures and people are not solid.
  - The LAND MESHER says what it drew with `solidOp(id, i0, i1, cx, cy, cz)` (render.js, inside buildChunk): the triangles it has just written. Used for the Halo hut (clay skin, door frame, the sand drifted against it, the awning poles), the Moon pod, the fountain. A boulder is said as a round drum. Whatever a chunk says belongs to that chunk and is said afresh when it is rebuilt, so a boulder mined away stops stopping you.
  - A round wall over square blocks is said as a ring (the Starwell's wall, hub.js), a post as a drum. A lamp post or a fingerpost is a hand wide (`POSTS`).
- How he moves against them: a top no more than 0.6 above his feet and no steeper than sixty degrees is stepped up on to (a kerb, a plate, a ramp: he walks up the sand against a hut and stands on it); a face steeper than that is a wall, and if he comes down on one he slips off it; a ring let into a deck or a plate a finger thick (0.12) is walked over. If he is ever inside something (it drew up where he stood, an old save) he is stood clear of it at once.
- Creatures do not ask before they walk, but they stand on the top of whatever he would stand on (`R.standY` asks `Solids.topAt`), so his Kin is on the drift beside him and not up to its belly in it.
- Checked by four tests in /home/claude/tt, to be run again whenever something new is drawn: t-solid (every wall the land mesher draws: can a body stand in front of it, in it and behind it?), t-solid2 (the same for every model in sight), t-reach (a flood of everywhere a body can walk, with the models left out and with them in: nothing that could be reached before may be cut off, and nobody may be out of reach), t-bump (he is walked into a thing with his own legs and a still is taken).
- If he is ever shut in (no step possible in any direction, and a model to blame: the inside of a hollow stem, a crate), pushing for a second stands him outside it. Menu, "Solid models": a switch that lets everything in the book through, should a model ever stand in a way it should not.
- TWO WAYS TO MAKE A DRAWN THING SOLID. Put the model in the book (what stops him is the mesh: right for a thing with no blocks, risky where he walks ON it, as the bridges showed). Or build it of blocks, hide the blocks and draw the model over them cell for cell (what stops him is the blocks: Stormspire, v349). For the second, a test must compare the two: put the drawing in the book for a moment and ask every cell both ways (t-fortsolid). And when a place is rebuilt bigger, its drawing and its hiding rule are rebuilt with it, or the old one is left standing inside the new.
- EVERYBODY WHO WALKS ASKS THE BOOK (v351). Townsfolk, the buddy and wild Kin did; the war camp's people, men in a fight and the traveller on the road did not. `Solids.bars()` is the one question for anybody who is not him. A walker on a fixed round (the camp's rings) must WALK to where the round has got to, not be put there: being put there is what sent them over the tents. Where there is furniture to go round, give them a map of the ground and the shortest way over it; feeling along a wall one step at a time wedges in corners.
- WHAT A STAMP WRITES DOWN, A LOAD FORGETS (v351). A thing built once in the life of a save (`stamped`) must have its plan worked out again every session from its place and seed. The war camp kept its corral, paddock, tents and chests only in the session that built it: after a load it had no Duststrider, no horses and an error. When something is built by a stamp, ask what the next session will know about it.
- Not solid, on purpose or not yet: anything on the move (a sled under way, a tumbleweed, loot turning on its spot), the Starlark for the few breaths she stands after landing, wild Kin and villagers to each other and to you, the story episodes' props (they have round posts set by hand, with rings left open to step into), and three models in the sky (`soft: true` in sky.js): the Stormspire fort (inside not walked), and the Skyroot's bark and rope bridges. v343 made those two solid without walking them and he could not cross a bridge (mended in v344, an hour later). NOTHING IS MADE SOLID UNTIL IT HAS BEEN WALKED: t-climb for the Skyroot, t-bump for anything else, run and read before the build goes out. Leaves, crowns, vines and kelp are plants and are pushed through.
- v343 finished the list v342 left. Atlantis: everything opaque the city draws is in the book (`Solids.addTris` after `drawAtlantis`), bar falling water, light, the floor and kelp. Reef villages: sails, ribs, baskets, posts, deck aprons, the pavilion and the middle deck. The Lost World: rock and bark (`solidMats`). The sky: the city's spire.
- A WALL HOWEVER IT LEANS: `noStep` on a solid (a hut's skin, a pod's glass, a sail) means he never steps up on to it and slips off it past 35 degrees. The auto-jump answers to blocks only. Without these he walked up domes and sails as if they were ramps.
- GHOST BLOCKS: where a drawing stands for blocks that do not match it (the stepped dome under a hut's skin or a pod's glass), the blocks are told to the book as ghosts (`Solids.ghost`). A ghost stops nobody and nobody stands on one: the drawing is the thing. Wild Kin had been climbing the hidden steps over the roofs.
- Kin, villagers and his own Kin ask the book before they step (`Wild.findGround`, the villagers' `roomAt`, the buddy's `footing`): they stop at a model as he does. Other walkers (camp folk, travellers, patrols) and anything that flies do not ask yet.
- Nothing is planted on a building. A town's wall is a SQUARE of half-side `wallRadius` (`ringCols`), so anything set "so far outside the wall" is measured to the square, never as a circle round the middle (harvest.js `lay`); and a spot asks `Village.builtNear`, which reads the town's own plan.
- The same sweep found the opposite fault on the Moon: every pod stood WITHOUT its glass dome, and the glass you could not see still stopped you. The cap on a pod's crown is a lone block of basalt, the Moon's needle drawing took it for a needle and went on, and the pod was never drawn. A drawing that claims a block must leave alone the blocks another drawing finds its work by.

## The back of a thing never wins (Dude, 24 Dec 2026)
"Whenever there's a building ... the whole square things with the colours or windows, they're vibrating, and you got ones that appear, ones that disappear, like at a really high frequency ... it's literally everywhere ... It just shouldn't move."
- The cause was one fault in thousands of places: nothing in the main pass is culled, and a thin two-sided thing was drawn as two faces in the same place in two colours. Which one a pixel got was a toss, thrown again whenever the camera moved.
- THE RULE (render.js, `VS` and `EVS`): a face whose lit side is turned away from the eye is set sixteen steps of the depth buffer further off (`uZPush`, never sideways). Of two faces in one place he sees the one turned towards him. It covers whatever is drawn two-sided from now on, so two-sided twins may go on being drawn as they are.
- What it does NOT cover: two faces in one place turned the SAME way (a decal with no lift, two boxes of one wood overlapping). Those are mistakes in the drawing and are mended where they are: lift the later piece (0.012 a layer is safe to about 80 blocks), or do not overlap. A gap of 5 mm is not enough.
- `t-zfight.js` is the check, to be run on every world after anything new is drawn: it lists every such pair by what drew it, back-to-back (settled by the rule) apart from same-side (needs mending), with a worked example of each. `t-face.js` proves the rule by turning it round.
- The depth buffer's size is read once, at start-up. Never ask `gl.getParameter(gl.DEPTH_BITS)` later: it answers for whatever buffer is bound at the time.

### Worked from the camera (Dude, 26 Dec 2026, v364, built)
"The signs, depending on how I'm turned or positioned, they move ... they kind of disappear. You only see certain parts. I think it's probably the same problem that we had before on the windows of the kind of huts on Halo." It was the same problem, and it was neither the signs nor the windows.
- A game happens eight to sixteen thousand blocks from the corner its numbers are counted from. A graphics card holds seven figures: at sixteen thousand, two thousandths of a block. Every shader multiplied numbers of that size and took a difference to get depth, so each corner of each face came out up to a fifth of a block nearer or further than it was, and differently every time the camera moved. A board 0.06 in front of a wall was behind it over a fifth of its face; a window lifted 0.012 over two fifths. `docs/zprec.js` works it through: nothing lost at 300 blocks from the corner, 20 % at 16,400.
- THE RULE (render.js, every vertex shader): the camera's place is taken away from a point first, exactly (`uCamHi` is the camera as the card will hold it, `uCamLo` what that leaves over), and only then is anything multiplied (`uPVR`: the lens and the way the camera is turned, with no place in it). `relSet` sets it for a frame and for the hand's own lens, `relPlain` for a picture drawn about its own middle, `relSend` hands it to a program. A NEW SHADER THAT PLACES ANYTHING IN THE WORLD DOES THE SAME, or it will disagree with everything else about depth by a fifth of a block.
- It does not show on the work machine, whose software card rounds differently, and it does not show near the corner of a world. WHEN HE SEES PARTS OF A THING COME AND GO AS HE MOVES AND THE TEST MACHINE SHOWS NOTHING, IT IS ARITHMETIC ON HIS CARD: work it through in numbers before touching the drawing.
- Lifting a decal still matters (two faces in one place are still a toss), but the lifts that were chosen (0.012 a layer) now do what they were meant to at any distance from the corner.

## Only Earth has grass (Dude, 24 Dec 2026)
"There should not be grass on the moon, nor on Halo there should be its own equivalent." Each world's ground cover is its own thing, in the same instanced pass (`uKind`): Earth grass; the Moon clusters of glass shards that glow and do not sway; Halo hummocks of rust wire. Nothing green and nothing that reads as a plant of Earth on either. No cover inside the works (`inWorks`). The same goes for anything else borrowed from Earth. The town well (v344): on the Moon a LIGHT WELL, a basalt kerb round a bulb of moonglow with one of the town's own lamp posts at each side and no roof (there is no weather); on Halo a CISTERN, sandstone kerb and posts, an iron lid where open water would foul, the town's whitewashed roof and a ring shard for its light. Earth keeps stone, water, logs and tiles. When something new is built in a town, ask what THIS world would make it of before reaching for Earth's. v350: the Moon's town GATE is two lit pylons and an arc of cold light (it was a log under thatch on the first wall, an arch with battlements on the others), its wall posts are basalt (they were tree trunks), its railway SIGNAL is a ringed lamp on a white mast (it was an arm on a pivot), and the city fountain on Halo is a SANDFALL. A LAMP THROWS ITS OWN COLOUR: Moonglow is cold (pale mint), everything else firelight; a new light-giving block says which in `LIGHT_K`. Found by looking at a train standing in its station: when a thing is checked, look at what stands round it too.

## No painted films (Dude, 20 and 24 Dec 2026)
"We shouldn't do the AI thing for those videos, remember I said? ... each specific village that you free, there should be a little video on that specific village and how it looks." There is no video file in the game. A film is the game's own camera on the game's own place (`Cine`, or `filmTick` for a freed town, which shows the whole of THAT town). Words alone go on cards (`Film.cards`). Nothing made outside the game is played in it.
- Anything shown while the page is busy (the opening's lines during the making of a world, the light of a crossing) is timed by CSS and handed to the compositor first: start the heavy work only after two drawn frames. A timer in the page does not run while the page is busy.

## Keep it or discard it (Dude, 24 Dec 2026)
After a catch the cartridge screen has two buttons: Discard it (left, asks once more) and Keep it (right). A discarded Kin is let go but stays caught in the Kindex. Story catches cannot be discarded.

## The cartridge downloads (Dude, 26 Dec 2026, v362, built)
"The cartridge comes up, it's just black screen ... like the guitar kind of rip ... maybe it should say something like loading with like a loading bar on the black screen ... or you could say downloading kin ... And then when the guitar rip is finished, then it shows the kin."
- A cartridge that comes out of the device after a link is never blank. Its screen says DOWNLOADING KIN over a bar and a percentage, with the picture coming through behind from the top down; the label spells the name a letter at a time; the readout under it says WRITING CARTRIDGE and counts the rows. When the bar is full the picture snaps in with a flash and a chime.
- It lasts as long as the sound over it has left to play: the riff says when it will have died away (`UI.riffLeft`, set when a riff starts), the cartridge asks on the first frame it is drawn and the bar is full at that moment, never sooner than 1.2 s nor later than 3.4. With no riff playing (not a first of its kind, a rare or a shiny) it is 1.5 s. It goes by the clock on the wall, not by frames, so a slow phone still gets the Kin as the riff ends; if the picture is not ready by then the bar waits at 94 %.
- Keep it and Discard it are not there, and a tap does nothing, until the picture is. A cartridge looked at from the collection opens at once, as before.
- ANY SCREEN THAT WAITS FOR A SOUND SAYS WHAT IT IS WAITING FOR. A black panel while something plays reads as broken.

## The crossing between worlds (Dude, 24 Dec 2026)
"It takes me back to the spaceship being on the ground ... which is weird because I'm already in the air ... it just kind of stays there for like 3 seconds, 4 seconds." A film starts from where he is, never from where the story would like him to be. And he is never left looking at a frozen picture: the seconds a phone needs to make a world are behind the blaze (`#warp`), which is on the screen before the work starts and goes only when the new ground is drawn.

## The Skyroot (v345, 24 Dec 2026)
"Put me in a button as well so I can go to the sky route. Beginning, I want to explore that whole area." Menu, settings, Designer shortcuts, "Go to the Skyroot": from any world, set down at the foot in front of the ladder.
- The tree is the way up: a ladder up the south face in a groove in the bark, a plank perch every ten rungs, a deck in the crown, and from the deck the Tangle (scraps of cloud on rope bridges, dead ends, a nest at the far end).
- It could not be climbed until v345 (no middle to the ladder, a limb through it, a stump in hill country) and nobody knew, because the one test world's tree was a stump. A PLACE IS NOT DONE UNTIL IT HAS BEEN WALKED END TO END BY THE TEST'S OWN LEGS ON A WORLD WHERE IT IS ITS REAL SIZE. t-skybtn does the foot, the ladder, the deck and the first bridge; the rest of the Tangle is still to walk.
- In a layout, what is written last stands: clear a space first and put the thing in after, never the other way round.
- Light: a deck on a stem, a scrap of cloud or a rope bridge is not a cave roof (`Sky.skyCap`, `SKY_CLEAR`). If something outdoors is drawn black by day, look for what is counted as cover far above it.
- IT STANDS ON LAND (v346; Dude: "the tree is in the water ... I'm literally in the water"). No sea, no river and none of the Lost World within twelve blocks of the trunk. A tree that was already on land does not move; one that was not goes to the nearest land, and a place it moves to keeps clear of towns, keeps and their dead ground, camps and hermits' caves (`rootSite`, sky.js). The button never sets him down in water.
- Where it stands is KEPT WITH THE GAME (`stats.sky.tree`), like the story's places. Anything laid out afresh each session from the start point must use the point as FOUND (`world.spawn0`), not `world.spawn`, which a new game shifts to its camp: the sky's places stood a camp's offset away in a game's first session until v346.
- THE FOOT OF THE LADDER (v362; Dude twice: "the ladder, it's not aligned at the bottom", then "the ladder still isn't fixed now. You got like 2 bits at the bottom and the gap"). The ladder began one under the tree's base whatever the ground did, so on level ground its two lowest rungs were let into a pit at the foot of the trunk, and the mesher hung them on the pit's east wall, a quarter turn from the ladder above: two bits and a gap, on every world. The first fix (v355b) was to a different stair, the one off the deck; nobody had looked at the foot from where he stands. Now the lowest rung is the first block over the ground at the trunk's face, the trunk's logs go down to the ground under each of its columns, the eight logs that lay flat in the turf as "roots" are gone (the bark has roots of its own), no tree of the land's grows within eight blocks of the middle (`Sky.rootBare`, asked by `World.treeAt`), and the lowest of the six limbs is never under seven blocks over the base (`limbY`: on the short trees of high country it lay along the ground beside the ladder).
- ONE LADDER, ONE WALL (v362, render.js, every ladder in the game). A rung used to hang on the first wall it found, asking east, west, south, north: wherever a ladder passed something beside it (a perch, the hole in a deck, the side of a pit) that rung turned and stood off the rest. Now the run it belongs to is asked, twelve up and twelve down, and the whole run hangs where most of it has a wall.
- WHEN HE SAYS A THING IS STILL NOT FIXED, STAND WHERE HIS SCREENSHOT WAS TAKEN AND LOOK AT THE BLOCKS. `t-ladderfoot.js` does it on any list of worlds: rungs in the ground, rungs with nothing behind, which wall each hangs on, logs in the turf, and the climb from three sides with forward held and nothing else.
- WHEN A PLACE MOVES, LOAD A REAL SAVE WITH HIM STANDING ON IT. A game that opens with him in mid-air has him on the sea bed by the first tick. Ask at the start of the game, by where he is, not on the first tick by how high (`Sky.rootCheck` in `G.start`). The first version of this drowned him in the test and took his bread.

## A Kin needs room (Dude, 24 Dec 2026)
"My buddy does not like not having room ... He just keeps like walking, then just regenerates back where he started ... boom, boom, boom ... there should be a rule where when there's less than, let's say, 5 blocks or 6 blocks or 10 blocks in diameter, like your buddy can't walk with you ... a general rule, just so we're always sure that there's room and this thing won't happen again."
- THE RULE (buddy.js, ROOM): room is measured in blocks across, along four lines through where he stands, five blocks each way, a step up or down at most. Under FIVE across for 0.6 s: the Kin goes back on its cartridge with a puff. SIX or more for 1.5 s: it comes out again beside him. Five changes nothing.
- A drop ends a line and so does a wall. A lone trunk or post does not. A wall, a cliff edge or the shore BESIDE him is not "no room": it is the narrow place that counts.
- Not asked of a walker: him in the water or the air, and a fight. Something turns on him: the Kin comes out and fights whatever the room, and goes back after.
- A KIN THAT FLIES NEEDS AIR (v347; Dude: "only the flying ones can, but in that case put a rule in as well for the height ... from where your feet are to maybe 8 blocks above ... if you go in the tunnel to Jurassic World, or if you're in the forest ... it's going to keep bumping into things"). It can follow where a walker cannot (a bridge, a ledge), but it needs five blocks of air across and the sky clear to eight above his feet. Shut in by walls or a roof it goes at once; under trees it goes after two seconds of cover; in the open it comes back after two. It never flies through a thing: it flies round, or over anything up to three blocks high.
- What hangs overhead is not ground. Anything that looks for the ground under a walker must look from its feet where its feet are in the open, and from a step up only where something stands at its feet (v348: a Kin on a flower box under an awning took the awning for a wall all round it). And a test that moves him must stop the game's own loop first, or everything is moved twice and counted twice.
- Measure the fault before the rule. "Bumping into things" was counted (frames with the Kin's body inside something) before a line was changed: 14 to 16% of the time in the forest, 25% in a village street, 89% in the tunnel. After: 1 to 2%, and never in the tunnel because it is not there.
- Under the rule, two things that hold everywhere: a Kin never steps off a drop of more than seven (with no place at his side it walks behind him), and a Kin set down beside him twice in six seconds goes back quietly until there is room. No walker should ever be put back and left to walk off again: if it had to be put back twice, it stops.
- It means the Kin waits on its cartridge inside most houses (three places in four under a roof in the first village are under five across) and comes out in the street. That is the rule as he gave it. If he wants houses left out, that is one line.
- Said once on a card, three times in a line, then only the puff.

## The three dress for the world they are on (Dude, 25 Dec 2026)
"Maybe so on each planet they get their own clothes. So Earth is done, but then on the Moon they get their own kind of clothing." Then: "draw the moon outfits and the halo outfits for the three."
- Keychain, Stonewall and Bigmouth keep their bodies, faces and crowns everywhere. Their CLOTHES are the place's. Each one's builder in kin.js cuts them from `sp.wear` ('earth', 'moon', 'halo'); `buildBoss` (village.js) sets it from the world. A kit put on over the Earth clothes is not an outfit.
- Keychain: black coat and cape (Earth), a rented white pressure coat with seams of light (Moon), a tan duster, red scarf and hat brim (Halo). Stonewall wears a wall of what the place builds with: brick, lit selenite glass in white hull, riveted scrap with bone spikes and two pennants. Bigmouth is always the cook: apron and wooden spoon, quilted bib with a headset and a ladle of moonglow, leather butcher's apron with tusks and a ladle of coals.
- The Moon's clothes carry light (seams, panes, lamps, bulbs); nothing on them is Earth's. Halo's are leather, rust, bone and rag.
- Cut from this work: flat cloth is a `plate`, never a squashed blob. A panel on a leaning face is laid up the face. Nothing goes across Bigmouth's mouth.
- To look at them: `t-outfit.js` renders any of the nine in plain light (`Village._tyrModel(name, world)`), `outcard.py` makes the card; `t-tyrlook.js` photographs them in a town (`ROW=1` for a group portrait).

## The Moon's Glide floats (Dude, 25 Dec 2026)
"Make sure it levitates, like, at least a block above ground or something, or half a block. To show that it's, like, very different."
- Parked she hangs most of a block clear of her beam with rings of light under her; she settles to the platform only while he steps in; under way she rides higher still. Whatever is added to the Glide later floats with her.

## The glider stays shut at the water (Dude, 25 Dec 2026)
"It shouldn't open underwater. You just do a double jump and you got the glider."
- A jump while swimming is not the second jump. Neither glider nor wings open while he is just out of the water with water (or brine, or lava) under him.

## Three worlds, three ways to travel (Dude, 25 Dec 2026)
- Earth: a train ON rails. The Moon: the Glide ABOVE a beam ("make sure it levitates ... to show that it's very different"). Halo: a worm IN the sand ("a giant sandworm or something that is the equivalent"), with the Rig strapped on her back.
- "It shouldn't have a train track, of course." Halo has none: nothing laid, nothing straight, nothing a wheel could use. Her road is only the sand she throws up either side of where she goes. Marks at even spaces across the bed read as sleepers from down the yard and were taken out.
- She is a creature and is built like one (kin.js `x_worm`): skeleton, one skin, a real hinged jaw with teeth, eyes that blink. The yard's harness and the Rig are hard pieces on her. A piece of her to a mesh so she follows her road.
- She is longer than her yard: the back of her is under the sand at the dead end and comes up as she leaves. She arrives from below, never by the gate.
- Her head is where the engine's was and the Rig where the coach was, on every world's line: the boarding, the films' cameras and the hold-ups all stand on those two places.

## Halo's yards: the Duneshrike and the drum (v354, built)

Dude, 25 Dec: "it hasn't come back since because you got a big Kin that's been scaring it ... completely unique, but you can't catch it, it's a bit like Mew ... you kind of fight it off and it just escapes."

- A Halo yard is not mended with iron and planks. The Duneshrike walks the worm's furrow outside the wall and she will not come up while it is there.
- There is one Duneshrike. It cannot be linked, by anything, ever. Beaten, it does not fall: it breaks off, screams and runs away down the furrow, and it is walking the furrow of the next shut yard you come to.
- It is six blocks tall on stilt legs, white and black with a red face, a toothed hooked beak, a crest of banded feathers and two long racket tail feathers. Its jaw is built and hinged.
- Then the drum at the dead end of the furrow: five beats, slow and even, each after her answer. Too fast and the count starts again. On the fifth she comes up (the v353 film).
- Riding her in was dropped.

## Halo's open sand: the scrappers (v355, built)

Dude, 25 Dec: "you got these things ... and then you get fucked almost every time by them. It shouldn't be a fight like with the Rust coats ... It should be something different"; "they take your weakest Kin that you have with you, and then you've got to beat them at a link down [Strata] or something".

- Packs of six on the open sand, in soot and hot pink, each with a frame of loot on his back. They send no Kin and nobody fights.
- They run a man on foot down. A mount or the air gets away. They will not come near a town wall or the Pit, and they will not set foot on the worm's furrow: that is why people ride the Rig, and why her road is safe to walk.
- Caught, the lightest cartridge on your belt is on the dealer's table. Play Vesh for it at Strata, buy it back, or walk away and find it at their camp, which is pinned and keeps. Nobody is made to play cards. A Kin is never lost.
- Win and it comes home with their pot and three days' peace. While they hold one of yours they take a toll in Shards instead of a second Kin.
- They are not the Howlers (who hold up the Rig until Brakk is beaten) and not the Rustcoats (who fight).

## The Moon's docks: walk the light in (v356, built)

His brief (13:21): the mirror idea, tied to the equipment you carry: "hit it with the equivalent of your bow and arrow ... each hit moves it a nudge ... maybe like 15". Built: a feed lamp, three mirrors on basalt posts, a ray gun bolt (or an arrow) turns a mirror one notch, fifteen notches a dock, a true mirror stays true, the last one lays the light on the dock's dark beam and the Glide comes in. Each world opens its line its own way: Earth is mended (iron and planks), the Moon is lit (mirrors), Halo is answered (the Duneshrike driven off, then the drum). A new world's line needs a way of its own.

## A meeting's reach is a ball (Dude, 25 Dec 2026, v355b, built)

"It should be like kind of an invisible force field around me ... up, to the side and down, all around." Anything that starts a fight or a forced talk because you came near measures in three dimensions, with height counting the same as distance on the ground: wild Kin, road challengers, the air patrol, the Rustcoats, the scrappers, a favour's guard. The tyrant and its guard close only when they are on your level. In water the same. A new encounter that goes by `dist(x, z)` alone is a bug.

## No wild Kin beside a person (Dude, 26 Dec 2026, v362, built)
"I kind of got the pop-up of that person speaking, but I also got the kin saying like ... let's fight, and I just got pulled into it ... there should never be a kin near someone. It should always be like maybe 10 blocks radius, like a wild kin ... Because if not with Thunderhoof, it'd be weird."
- Ten blocks round any person are clear of wild Kin (`Wild.FOLK_R`, `Wild.folkNear`). None is born there, by the ordinary spawner or by a haunt, and one that wanders in turns and walks straight out again without ever noticing him; one that cannot get out is taken away. The people are whoever is drawn this frame as a person (`G._folk`): villagers, travellers, the cast, challengers.
- It is for WILD Kin on the ground. A person's own partner stands beside them as before, a Kin that is part of the story (a legend, a tyrant, a guard, a mount) is not wild, and fliers high overhead and Kin in the water are left alone.
- A road challenger's partner never starts the fight itself: the person speaks, and the duel opens with "<name> sends out <Kin>." It was the partner noticing him on its own, at the same moment as the challenge, that pulled him in.
- TWO THINGS MUST NEVER ASK FOR HIM AT ONCE. Where a person and a creature could both open on the same step, one of them is moved away or told to wait.

## Nothing pops up in a fight (Dude, 26 Dec 2026, v364, built)
In the Stormspire's yard with a sword out: "I still get messages that pop up like at the same time, so it blocks the whole screen. There should be a rule that when you're engaged in combat, no pop-up comes up at all. It's only once you're finished and there's, let's say, 5 seconds calm, that they come up, and again as soon as I touch them, they go off."
- THE RULE (ui.js). While he is in a fight, and until five seconds have gone by without one: no explanation card (`G.explain`), no unlock card (`UI.unlock`), and no toast longer than ninety characters. One that was up when the fight began comes down and comes back afterwards. The short toasts are the fight itself talking and still show.
- A fight is what `G.engagedNow` says: a Kin battle; a warrior who has seen him, or a wild Kin that is after him, within sixteen blocks; or a blow given to or taken from somebody in the last two and a half seconds (`G.blow`). A storm cell or a relay is not somebody: smashing one is not a fight, or the card for the last cell would come seven seconds late.
- Afterwards they take turns: the unlock, then the cards one at a time, then the long notes. Never three things at once.
- Any of them goes the moment it is touched: the card, a toast, and now the unlock card too (after its first half second; the rest of the screen still plays under it).
- A card that teaches how to fight therefore arrives after the first fight, not during it. Write such a card so that it reads true afterwards.
- A NEW KIND OF POP-UP ASKS `UI.popHold()` BEFORE IT SHOWS.

## The Stormspire can be seen (Dude, 26 Dec 2026, v364, built)
At the top of the Tangle: "where is the factory kind of thing ... I looked all around and I couldn't find it ... I found like the really cool kin ... But there was nothing after." And at the Stormspire by the test button: "I don't know how you actually get there ... it just seems like it's in the air ... in the actual game, how do I actually get there?"
- How he gets there, which has not changed: on a Kin that flies. Captain Merrow at a city's Flying School sends him up to Highmere (quest `sky`); Lady Aurelle there sends him out to the Stormspire (quest `storm`). No ladder, bridge or cloud leads to it, on purpose.
- What was missing was any sight of it. Until it is taken, its storm now stands on the horizon in the direction it really lies: a thunderhead on a bank of cloud with the keep under it, lightning inside it, a bolt on to the spire and an arc thrown out over the horizon every few seconds (the sky's own shader, `farStorm`; sky.js says where and how wide). The land hides it as it hides the sun; it grows as he nears it; inside 260 blocks the real fortress and its gloom take over.
- The first time he stands at the top of the Tangle with the nest won, a film made of the game's own pictures turns him to face it and says what it is ("Every mast on Earth takes its lightning from there. That is the Stormspire." "No ladder goes to it. It wants wings."), and it goes on his map (the unlock card "The Stormspire", kicker "On the horizon"). A game that had already won the nest gets it the next time he stands there. Menu, Designer shortcuts: "The top of the Tangle: the Stormspire on the horizon".
- WHEN HE LOOKS ROUND FOR SOMETHING THE STORY HAS PROMISED AND IT IS NOT THERE, THE ANSWER IS NOT ONLY TO TELL HIM WHERE IT IS: the place he stood must show him.
- Still owed, from the same evening: the cloud to the LEFT of the highest landing has "one person kind of gives me a task or whatever, and there is some kin ... it's very bland ... there should be like a little quest or something to do". The right cloud (the nest) is "fantastic, don't change it".

## The Tangle: straight spans, and nothing to mine through (v355b, built)

A bridge is a span: a straight line with a climb. Boards are drawn along it and blocks laid under every board. Wherever a span or a scrap meets cloud or leaves, the way is cut clear before the boards are laid, and a wild sky island in the way is cut through to the sky. "I shouldn't have to mine my way through the clouds to get there."

## The Tangle is a climb of things that move (Dude, 25 Dec 2026, v357, built)

His words (20:07, 20:09): "a bit like Harry Potter, where they've got the moving stairs ... the bridges should like move, so you could like timey jump and everything to get there." "Make it like maybe 4 times bigger" (an example of scale, not a number). "You go a bit higher ... it goes up. But then you gotta maybe glide from one to the next one sometimes." "You got some moving platforms." "It should be all moving bridges, and then like the last one, little island thing, like Cloud Island, where the things stop moving ... You just have to glide, but that's where you need to be at a higher position, because you glide down a bit." "Then you can walk up, and then it's the last bit to above the cloud." "Make sure that it's possible."

Built: one fixed gangway from the crown, then once round the tree and 24 up over eleven still landings, with something that moves between each pair (swing bridges, ferries, lifts, pairs of bobbing rafts) and two glides. The last glide is down from the highest landing to Cloud Island, real cloud over the crown where nothing moves; a stair of cloud goes from it up to the top above the wild cloud. Two dead-end landings with a small cache each. `src/js/tangle.js`; PROGRESS v357 has the numbers.

Rules that came out of building it, to keep:
- "Make sure that it's possible" means a test player does the whole thing on the built game before he gets it, on several worlds, with a slow thumb, and on the tallest tree. Any change to a mover's timing or a gap is run through t-tgrun again.
- Whoever stands on a thing that moves is carried by it, and whoever jumps from it keeps its way until he lands. A hop must never drop him off.
- Nothing that moves is made of blocks: it is a pad in the book of solid things, placed by one clock that is kept with the game.
- It is warm round the Skyroot. The cold is for mountains.
- Not done yet, worth doing: sound for the movers (a creak for a swing bridge, a rope sound for a lift); a Kin that can ride with him.

- v361 (Dude, 26 Dec, having climbed it: "fucking excellent ... make everything 2 times faster ... it's kind of easy ... That's going to make it quite hard"): the whole machine runs at twice the pace, docks included (`RATE` in tangle.js). Proved possible again by the test rider on five worlds. If it has to be eased, give back time at the docks before speed.
- WHAT FEEDS THE MASTS IS NOT UP HERE. He looked for "the factory ... shooting down the energy" at the top and found only the nest. It is the Stormspire, a separate fortress on the clouds, flown to from Highmere. There is a button to it now ("Go to the Stormspire"). The top of the Tangle still has to show where it is: that is owed.

## The story as one telling (Dude, 27 Dec 2026, v367, built)

He asked "how is the actual story and how is everything tied into each other ... the actual main story and the side quests and the MCPs". The answer was read out of the game as built, and the loose ends were tied in v367. What is settled, so that nothing written later undoes it:

- **The crystal tells; the masts stop anyone else asking.** The Concord asked. He bent it so that it only tells: that is the Binding Crystal. A shard of it tells the men of each keep (the Bound). A splinter of it sits in every collar and tells that Kin, which is why a collared Kin cannot be linked. A Link asks (Finch's coil). A mast is the same coil wound backwards: it cuts every bond that is not his, so nothing in its ground is left to ask. Shard and mast are the two halves of one thing, and every keep has both. Say it this way wherever either comes up.
- **Earth's Dark Arc, in the order it is played:** Thornhold; the storm cells on Stormspire (which let you into the keeps); the Twelve Holds, the twelfth being the lava plant; the Storm Warden (level 76, after the last hold); the Black Citadel, on foot. The log follows this order and its entries are in this telling.
- **The Storm Warden's fall ends the lightning for good.** Smashing the cells is a cut his couriers can mend. Beating the Warden's Kin breaks the storm itself: no lightning, no couriers, no rebuild.
- **The Citadel is on foot** and nobody may tell the player to bring a Kin to it: glider, bulb, torch, pick, bow, blade.
- **Hob Garrow is Rook's father.** Hob's own father built the first pen; three generations.
- **The ring is the Garrow brand:** burned into collars, stamped on feed sacks and on the Links they sell, and burned into the lids of the crates the episodes find (the Regatta, the Shell Child, Halo's Stowaways). The crates, Hob's ledger and what the Rustcoats saw are one trade.
- **One Finch, in one place at a time:** behind glass in the Citadel for five years; freed, at Garrick's forge, where he builds the Starlark and owns up about the Link; once you have flown, at the Starwell on the Moon. He is never at the Lost World gate: that camp is Dr Lowry's, of the Geographical Society, with Tobias, and Finch is their missing professor.
- **Rook is known to you from the opening.** No scene may greet him as a stranger.
- **Old Wren is the flyer Hester Withy made the Ringfall and the Kite Tail for.** Your glider is his.
- **The log has a shelf for each world's side things:** Earth Lore (the Ringfall, Favours), Moon Lore, Ring Lore. A new side thing goes on its world's shelf.

To keep: the log's chains hold a save's place as a number counted along the list. Adding, moving or removing an entry in a chain needs the numbers of games under way moved, once, as `fix367` does (quests.js). Do not make a step a "milestone" unless it can only happen after every step before it.

Not yet tied in, and his to say: Ketta and Vesh on Halo and four of the six cloud folk stand apart from the story; the Moon array and the mast that reaches the Loom are still only proposed.

## The Ringfall: what is to the left of the Tangle's top (Dude, 26 Dec 2026, v366, built)

His words (18:44): "on the one with like the moving bridges and everything that go into the clouds. So the cloud on the right, it's got that very cool kin, you know, that's awesome, that I can catch. But then the cloud on the left, there's like nothing to do. There's like one person kind of gives me a task or whatever, and there is some kin, I get it ... it seems an awful lot just to get to that one place, but you've got the really cool kin on the right, but it's a bit disappointing after that ... on the left there should be something else ... it's very bland, but the cloud on the right is fantastic, don't change it. But then the one on the left, there should be like a little quest or something to do."

What he had found on the left was not a place: wild cloud, and whoever happened to be standing on it. Surveyed on six worlds, no cloud isle with a person on it is within a glide of the Tangle's top (the nearest is 220 to 510 blocks off), so what is there differs from world to world.

Built: a place on the left that belongs to the Tangle and is the same in every world. From the highest landing, out away from the trunk, seven hoops of withy hang in the air under puffs of cloud, in a line that jinks once and then sweeps round and down to a cloud eighteen blocks below. Hester Withy weaves them and lives there. You run off the landing on her side, open the wing and come down through as many as you can in one fall; she counts. Three pays for her rope (150 Shards), five is Sky Cartridges (350 and three of them), and all seven is the Kite Tail, which streams out behind the wing ever after and turns it a third quicker. A raft under a balloon goes from her cloud back up to the highest landing. `src/js/ringfall.js`, and `plan().ring` in `src/js/tangle.js`; PROGRESS v366 has the numbers.

To keep:
- The right is not touched. Cloud Island, the stair, the top and the nest are as they were, and the Ringfall is laid out from the launch on the other hand, 19 blocks clear of the top's cloud at the nearest.
- The hoops hang on the line the wing flies by itself, so the flying is in the steering: hands off forward and back. Diving puts him under the next hoop. That is the whole lesson and Hester says it.
- The air is still inside it. The wind up there runs from a block a second to as fast as the wing; it is kept out of the round of sky the hoops hang in, or no line could be hung.
- Nobody who follows the hoops is dropped to the ground. A lower lip on her cloud catches whoever is a little short, and under the last hoops a broad shelf of cloud, eight lower, with a stair up, catches whoever came in under them. The raft back up means another go costs a quarter of a minute, not the climb.
- She hands things over when he speaks to her, as with the rare pieces. No pop-up gives anything. The Kite Tail gets the unlock card.
- A run starts at the first hoop and ends when his feet are on anything. A hoop counts if the middle of him goes through it.
- The whole string is meant to be seen from the landing: the hoops and her pennant push the haze back for themselves.
- Not built: sounds of her own; anything for flying it fast (she tells him his quickest clean fall, and that is all); a second course.

## The Run: Halo's race yard (Dude, 25 Dec 2026, v358, built; v365 she follows the needle)

His words (19:50): "I'm looking at the bird, that you put there. It looks awesome. It reminds me a bit of ostrich races. Wouldn't it be cool if there was a place where there's like an ostrich race? ... it's like always kind of a bit hard to stay on. Then you got to turn with it and everything. It's like for the entire duration that you do the actual race, like you still got to kind of fight to keep it, to stay on it. And to turn it as well around the corners ... And then you've got like the jump button and the like run button as well. And you've got like another 10 others that set on like ones like yours as well. And you gotta race them. And that could be something that you pay to participate ... you need to be able to win something cool as well ... something that you don't need to finish the game, or do the game, but it makes it cooler ... But now let's say you bet a kin every time. You gotta bet a kin, that's even better. Even the first one, you bet a kin to play."

Built: a yard outside Halo's nearest city with an oval of salt crust, eleven Runners (the Duneshrike bred small, numbered and in colours), Yardmistress Ketta, a stand, three pens. You stake a Kin every time and ride number eleven for three laps against ten riders. The ride is the breaking-in needle on a bird running a course: one stick is your weight, the needle is where your weight has got to, and she follows the needle (v365, below). Every bend throws you outward, the upper button jumps the bars and the lower one runs. First three home take their Kin back with a purse; otherwise it goes in the pens until you place again or buy it out. `src/js/races.js`; PROGRESS v358 has the numbers.

To keep:
- A Kin put on the rail is never lost for good, and never a bonded Kin, the first Kin or the last one standing.
- SHE FOLLOWS THE NEEDLE (v365). His words (26 Dec, 19:01): "if my gauge is all the way to the left, and I'm already very close to the right of the actual track, like there's no way that I can, I'm just kind of rubbing up against the wall, and it's a bit weird, because even when I'm going full of my analog stick on the right, like it takes a long time. I think it's a bit too hard, I mean that's for sure ... So you need to sort out the gauge, and I'm not saying to make it way easier at all, but I think there's something wrong with the gauge a bit, because again I need to turn anyway on this, and so when I'm turning sometimes it's like, oh wait, you're going a bit too far. It's like, no, I need to turn, you know what I mean?" Until v365 the stick moved her sideways and moved the needle as well, so staying on and steering could ask for opposite pushes. Now the stick moves only the needle and the needle moves her: in the middle she runs straight, to one side she goes that way, faster the further over it is. Nothing else moves her sideways except a rail and another bird's shoulder. Never bring back a direct push from the stick to her line: that is the quarrel he found.
- What goes with it and must stay with it: a bend throws the needle left, so holding the needle up IS turning, and a shade right of the middle is the inside line (the short way round, and it throws harder: a tighter turn). A rail is a knock, never a rub: a fifth of her pace, she shies a block back in, the needle is knocked a sixth of the dial back toward the middle, at most twice a second. Pushed against a needle that is far over, or just after a rail, the stick counts for up to 35 % more. With the needle in the red she will not run, whatever the button says, until he is back inside the amber. Past the post nobody comes off.
- It is one thumb and one job, and it is still a fight: with the quarrel gone she throws a tenth harder at a run than she did. Walking the bends is safe, running them is a gamble, and the place is in the running and the inside line.
- Winning needs RUN held through part of a bend and the inside line; placing needs one of the two; running only the straights down the middle of the track finishes about sixth; never pressing RUN finishes last or near it. Any retuning is run through t-rungauge (careful riders and the ones with a man's lapses, down the middle and on the inside) before he gets it, and t-raresilks2 must still be able to win five.
- Asked him and not answered: whether a lost stake should simply be lost. It is not.
- Not built: the prize that is a thing (the race armour at five wins is the first of the rare pieces, below); a board of the yard's winners; any sound of its own.

## Rare pieces you can only win once (Dude, 25 Dec 2026; v359 the first five, v360 five more: ten built; v363 handed over by a person)

His words (19:52): "a bit like RuneScape ... cool weapons or armor ... just super rare, like you can only get them once by doing these things. You can't buy them ... you can sell them, but you can't buy them back or anything ... if you win 5 of these races, you know, without anybody saying that to you, like if you win 5, then you get this cool ostrich armor ... And it's just like a normal one, it just looks cool. I think we need a lot more of these types of things in the game ... Across the moon, Halo, and Earth." (20:02): "feel free to use Higgsfield to generate images for the cool things ... like if it's a sword or armor or whatever, then once they're done, you'd put them into code, just like we've done." (22:04): "you got to win 5 times, not in a row, but just 5 times ... they should each have like a unique feature when they're on a different planet. So as an example, if you win one on Earth, then some could have some cool effects on Halo and some on the moon ... the ones that you win on the moon, they do something maybe cool on Halo and Earth, and vice versa. I'm not necessarily saying all of them ... you discover it without noticing ... it could be for if you hit a kin with it or whatever, as well."

The rules, as understood:
- One of each in a game. No shop ever stocks one. It can be sold, and then it is gone for good.
- Its numbers are those of the ordinary piece of its kind. What is different is how it looks.
- Nothing says how to get one: no quest, no hint in the log. You do the thing (five race wins, not in a row) and, since v363, NOTHING HAPPENS: it is earned. Somebody hands it over (next section).
- Most of them (not all) do something of their own on a world other than the one they were won on. Never announced: he finds it by carrying or using the piece there. It may be something that happens when he hits a Kin with it.
- Spread over Earth, the Moon and Halo.
- The look may be drawn on Higgsfield first (credits never over 3,000, nothing that costs money) and is then built in code.
- First ones named to him: the race armour for five wins at the yard; the dealer's green eyeshade for beating Vesh three times running; a beaked helm for driving the Duneshrike off every yard on Halo.

Built (v359, `src/js/rare.js`): the rules above, and the first five. SECRET FROM THE PLAYER, written only here, in rare.js and in PROGRESS:

| Piece | Won on | By | Is | Away from home |
|---|---|---|---|---|
| Runner's Silks | Halo | five wins at the Run | an iron breastplate | Earth, Moon: a Kin you ride on land runs a fifth faster |
| Shrike Helm | Halo | the Duneshrike driven off five yards | an iron helm | Earth, Moon: a common or uncommon wild Kin that turns on you is cowed for a moment first |
| Dealer's Eyeshade | Halo | Vesh beaten three times running | a hat | Earth, Moon: traders pay a tenth more |
| The Notched Blade | Earth | Oren the Bow's five duels | an iron longsword | Moon, Halo: a wild Kin struck with it bows and stands three seconds |
| Dock Glass | Moon | the light walked in at three docks | an iron sabre | Earth, Halo: in the hand it lights the dark |
| Hartshorn Bow (v360) | Earth | ten clean shots from twenty blocks or more | the Bow | Moon, Halo: a Kin that has not seen him, hit with an arrow from it, does not come for him |
| Heartwood Axe (v360) | Earth | forty trees felled | an iron bearded axe | Moon, Halo: a wild Kin struck with it is thrown back two blocks and reels |
| The Gong (v360) | Earth | fifteen blows parried with a shield | an iron round shield | Moon, Halo: a parry with it rings and everything coming for him within nine blocks reels |
| Wellhand's Boots (v360) | Moon | the Heart Run in gold | iron boots | Earth, Halo: a fall has to be seven blocks longer before it hurts |
| Crag Sheet (v360) | Moon | forty seconds under the wing in one fall | a cape | Earth, Halo: the glider sinks a good quarter slower |

### Who hands it over (Dude, 26 Dec 2026, v363, built)
"Who gives them to you? ... once you've done 40 trees, it's not just a pop-up that appears, oh, here you got this. Maybe you go into a village, into one of the shops ... and it's like, oh, were you the one who did the 40 trees? ... it's a new speech thing, but again, you just gotta find this random guy. You don't know about it ... it's just if you speak to him ... Same for the bow ... find the similar kind of ways that you actually get them once it's done ... the heart running gold ... same kind of thing."
- The deed earns the piece in silence (`stats.rare.ready`, which stays set: Vesh's three running would be lost with the next hand otherwise). No card, no toast, no marker on anybody, nobody who sends him anywhere.
- A person who would know about it hands it over the first time they are spoken to, before their usual piece, in four or five lines of their own that say what he did. The unlock card comes as they stop. The next time they say what they always said.
- Where the deed is done at somebody's own table, that person says it there and then, on the heels of what they say anyway: they are already talking to him. Everything else has to be come across.

| Piece | Handed over by | How it is met |
|---|---|---|
| Heartwood Axe | any trader in a town on Earth (in every town) | "Are you the one who has been dropping trees? Forty of them, the carters say." His father's, off the pegs behind the counter |
| The Gong | any armoury or armourer on Earth | "Is it you the raiders are complaining about?" A gong before it was a shield |
| Hartshorn Bow | any alchemist on Earth (they sell the arrows) | "I sell arrows to every hunter on this road, and lately all they do in here is talk about yours." Her mother's |
| The Notched Blade | Oren, at the end of the fifth duel | his father's sword, which he carried up to give back and which the Rimeguard would not take |
| Dock Glass | the Dockmind of any dock on the Moon | the length left over when a beam is recut |
| Crag Sheet | any child on the Moon | "You are the one who hung for forty! We counted." Hers; the record was fifteen and it was hers too |
| Wellhand's Boots | Wellhand Teth at the Starwell | she takes them off |
| Shrike Helm | the Rigmaster of any yard on Halo | a driver made it the winter the shrike first took the road |
| Runner's Silks | Ketta, after the fifth win | number eleven's own, off the rail. Her menu does not come up over the card |
| Dealer's Eyeshade | Vesh, after the third win running | he takes it off and puts it on the table |

- If the game is shut on the last words of one of the three table ones, it is still owed: Ketta gives it when next spoken to, Vesh's gang rings him for that alone (no Kin off the belt, no toll), and Oren comes back down the road and does not fight.
- Not to a face in a mask, and not while a town is refusing to serve him. Not on the wrong world: a trader on the Moon knows nothing about trees.
- Menu, Designer shortcuts: "Rare pieces: all ten earned, go and be handed them" sets all ten earned with none in the bag and says who has them, which the game itself never does. "Hand me the ten there are" still puts them straight in the bag.
- A NEW PIECE NEEDS ITS GIVER WRITTEN WITH IT (`GIVER` in rare.js, or `TABLE` if it is won at somebody's table): who would have heard, what they would say, where the thing has been kept. A piece with nobody to hand it over is not finished.

To keep when adding more:
- Never a quest, a hint, a description or a toast that says beforehand how one is won, and never anything at all that says what it does elsewhere. The card gives its name and one line about where it came from, after the fact; the person handing it over is the one who says what he did.
- The effect is small, visible when it happens, and belongs to the piece (the helm cows, the blade is bowed to, the glass lights).
- The worn ones show on him. Ordinary armour does not.
- v360 did what was wanted next: more on Earth and the Moon; a bow, an axe, a shield; the looks drawn on Higgsfield first (five pictures, 3.75 credits) and then built by hand. The pictures can be looked at from the work session through the Higgsfield sandbox (`sandbox_exec` with `image_paths`), which is what makes drawing there first worth doing.
- A feat has to be reachable in the world as it is, and that is measured, not assumed: forty seconds under the wing was set only after hanging from the Moon's needles with the game's own physics (a needle on the flat gives 26 to 39; one over a drop gives 50 and more).
- A piece must never make him worse off without his knowing: the Gong given to somebody with a better shield waits in the bag.
- His body is not round (0.25 to 0.34 wide each side, 0.17 to 0.24 deep). Anything worn is fitted to that (`BODY`, `onBody` in rare.js).
- Halo has three, Earth four, the Moon three. More can come; nothing is owed.
- Told him "a beaked helm for driving the Duneshrike off every yard on Halo". Built as five yards.
