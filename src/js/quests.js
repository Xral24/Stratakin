'use strict';
const countOf = (size) => { try { return Village.townList().filter(v => v.size === size && !v.starter).length; } catch (e) { return 0; } };
const freedOf = (G, size) => { try { const S = G.villageState; return S ? Village.townList().filter(v => v.size === size && !v.starter && S[v.id] && S[v.id].freed).length : 0; } catch (e) { return 0; } };
// Quest chain down to the Heart, plus a repeatable bounty. Crafting recipes live here too.
const RECIPES = [
  { id: 'torch', out: 'torch', n: 4, needs: { wood: 1, glowworm: 1 } },
  { id: 'torch_ember', out: 'torch', n: 4, needs: { wood: 1, ember: 1 } },
  { id: 'snare', out: 'snare', n: 2, needs: { wood: 2, stone: 2 } },
  { id: 'snare2', out: 'snare2', n: 2, needs: { iron: 1, void: 1 } },
  { id: 'snare_sky', out: 'snare_sky', n: 2, needs: { snare: 2, feather: 3 }, when: G => !!(typeof Campaign !== 'undefined' && Campaign.C().flightSnare) },
  { id: 'tonic_heal', out: 'tonic_heal', n: 1, needs: { berry: 3 } },
  { id: 'tonic_revive', out: 'tonic_revive', n: 1, needs: { berry: 6, ess_Bloom: 1, ess_Light: 1 } },
  { id: 'tonic_vigor', out: 'tonic_vigor', n: 1, needs: { berry: 4, ess_Bloom: 1 } },
  { id: 'tonic_might', out: 'tonic_might', n: 1, needs: { berry: 4, ess_Flame: 1 } },
  { id: 'tonic_swift', out: 'tonic_swift', n: 1, needs: { berry: 4, ess_Gale: 1 } },
  { id: 'tonic_swift2', out: 'tonic_swift', n: 1, needs: { berry: 4, ess_Spark: 1 } },
  { id: 'tonic_vigor2', out: 'tonic_vigor', n: 1, needs: { berry: 4, ess_Tide: 1 } },
  { id: 'tonic_might2', out: 'tonic_might', n: 1, needs: { berry: 4, ess_Stone: 1 } },
  { id: 'planks', out: 'planks', n: 4, needs: { wood: 1 } },
  ...['Flame', 'Tide', 'Bloom', 'Stone', 'Gale', 'Frost', 'Spark', 'Void', 'Light'].map(e => ({ id: 'lure_' + e, out: 'lure_' + e, n: 1, needs: { berry: 3, ['ess_' + e]: 1 }, cat: 'tonics' })),
  { id: 'glass', out: 'glass', n: 4, needs: { sand: 4, ember: 1 } },
  { id: 'ironwall', out: 'ironwall', n: 4, needs: { iron: 2, stone: 2 } },
  { id: 'voidwall', out: 'voidwall', n: 4, needs: { iron: 3, void: 1 } },
  { id: 'door', out: 'door', n: 1, needs: { planks: 4 }, cat: 'blocks' },
  { id: 'ladder', out: 'ladder', n: 4, needs: { planks: 3 }, cat: 'blocks' },
  { id: 'target', out: 'target', n: 2, needs: { planks: 2, frond: 2 }, cat: 'blocks' },
  ...ELEMENTS.map(e => ({ id: 'stone_' + e, out: 'stone_' + e, n: 1, needs: { ['ess_' + e]: 3, iron: 1 } })),
  { id: 'arrow', out: 'arrow', n: 6, needs: { wood: 1, stone: 1, frond: 1 } },
  { id: 'arrow_ember', out: 'arrow_ember', n: 4, needs: { wood: 1, ember: 1, frond: 1 } },
  { id: 'chest', out: 'chest', n: 1, needs: { planks: 8, iron: 1 }, cat: 'blocks' },
  { id: 'kit_house', out: 'kit_house', n: 1, needs: { planks: 20, glass: 4 }, cat: 'builds' },
  { id: 'kit_bakery', out: 'kit_bakery', n: 1, needs: { planks: 24, glass: 4, ember: 2 }, cat: 'builds' },
  { id: 'kit_juice', out: 'kit_juice', n: 1, needs: { planks: 24, glass: 4, berry: 6 }, cat: 'builds' },
  { id: 'kit_trader', out: 'kit_trader', n: 1, needs: { planks: 24, glass: 4, copper: 3 }, cat: 'builds' },
  { id: 'kit_voodoo', out: 'kit_voodoo', n: 1, needs: { planks: 20, basalt: 6, void: 2 }, cat: 'builds' },
  { id: 'kit_post', out: 'kit_post', n: 1, needs: { planks: 24, glass: 4, iron: 3 }, cat: 'builds' },
  { id: 'kit_wall', out: 'kit_wall', n: 1, needs: { planks: 14 }, cat: 'builds' },
  { id: 'kit_wall_stone', out: 'kit_wall_stone', n: 1, needs: { stone: 14 }, cat: 'builds' },
  { id: 'kit_wall_iron', out: 'kit_wall_iron', n: 1, needs: { ironwall: 14 }, cat: 'builds' },
  { id: 'kit_bridge', out: 'kit_bridge', n: 1, needs: { planks: 16, wood: 4 }, cat: 'builds' },
  { id: 'kit_portal', out: 'kit_portal', n: 1, needs: { void: 4, iron: 4, glass: 4, cloud: 2 }, cat: 'builds' },
  { id: 'rod_iron', out: 'rod_iron', n: 1, needs: { rod: 1, iron: 3, copper: 2 }, cat: 'gear' },
  { id: 'rod_void', out: 'rod_void', n: 1, needs: { rod_iron: 1, void: 3, ess_Tide: 1 }, cat: 'gear' },
  { id: 'bait_berry', out: 'bait_berry', n: 4, needs: { berry: 2 }, cat: 'gear' },
  { id: 'draught_calm', out: 'draught_calm', n: 2, needs: { berry: 3, frond: 2 }, cat: 'tonics' },
  { id: 'draught_sleep', out: 'draught_sleep', n: 1, needs: { berry: 4, glowworm: 2, ess_Bloom: 1 }, cat: 'tonics' },
  { id: 'tonic_hush', out: 'tonic_hush', n: 1, needs: { frond: 4, snow: 2, glowworm: 1 }, cat: 'tonics' },
  { id: 'bait_glow', out: 'bait_glow', n: 3, needs: { glowworm: 1, berry: 1 }, cat: 'gear' },
  { id: 'bait_void', out: 'bait_void', n: 2, needs: { void: 1, berry: 2 }, cat: 'gear' },
  { id: 'selglass', out: 'selglass', n: 4, needs: { selenite: 1, glass: 4 }, cat: 'blocks' },
  { id: 'moonlamp', out: 'moonlamp', n: 4, needs: { selenite: 1, starsalt: 1 }, cat: 'blocks' },
  { id: 'kit_dome', out: 'kit_dome', n: 1, needs: { selglass: 24, tycho: 8, selenite: 8 }, cat: 'builds' },
  { id: 'reeffins', out: 'reeffins', n: 1, needs: { coral: 8, frond: 4, iron: 1 }, cat: 'gear' },
  { id: 'pick', out: 'pick', n: 1, needs: { diamond: 2, iron: 3, wood: 2 }, cat: 'gear' },
  { id: 'lunarplate', out: 'lunarplate', n: 1, needs: { tycho: 4, selenite: 2 }, cat: 'kin' },
  { id: 'tychofang', out: 'tychofang', n: 1, needs: { tycho: 3, iron: 2 }, cat: 'kin' },
  { id: 'starcharm', out: 'starcharm', n: 1, needs: { starsalt: 4, selenite: 2 }, cat: 'kin' },
  { id: 'amberheart', out: 'amberheart', n: 1, needs: { amber: 4, ringshard: 1 }, cat: 'kin' },
  { id: 'sulfurfang', out: 'sulfurfang', n: 1, needs: { sulfur: 4, iron: 3 }, cat: 'kin' },
  { id: 'ringplate', out: 'ringplate', n: 1, needs: { ringshard: 2, amber: 4, iron: 4 }, cat: 'kin' },
  { id: 'coralcrown', out: 'coralcrown', n: 1, needs: { coral: 6, pearl: 1 }, cat: 'kin' },
  { id: 'diamondfang', out: 'diamondfang', n: 1, needs: { diamond: 2, gold: 2 }, cat: 'kin' },
  { id: 'goldcharm', out: 'goldcharm', n: 1, needs: { gold: 4, diamond: 1 }, cat: 'kin' },
  { id: 'claw', out: 'claw', n: 1, needs: { iron: 2, copper: 2, ember: 1 }, cat: 'kin' },
  { id: 'fang', out: 'fang', n: 1, needs: { copper: 3, ess_Spark: 1 }, cat: 'kin' },
  { id: 'voidfang', out: 'voidfang', n: 1, needs: { iron: 3, void: 2, ess_Void: 1 }, cat: 'kin' },
  { id: 'vest', out: 'vest', n: 1, needs: { iron: 3, frond: 4 }, cat: 'kin' },
  { id: 'plate', out: 'plate', n: 1, needs: { basalt: 6, iron: 2 }, cat: 'kin' },
  { id: 'mantle', out: 'mantle', n: 1, needs: { void: 3, iron: 3, ess_Void: 1 }, cat: 'kin' },
  { id: 'windcharm', out: 'windcharm', n: 1, needs: { frond: 3, cloud: 2 }, cat: 'kin' },
  { id: 'lens', out: 'lens', n: 1, needs: { glass: 2, void: 1 }, cat: 'kin' },
  { id: 'emberheart', out: 'emberheart', n: 1, needs: { ember: 4, ess_Flame: 1 }, cat: 'kin' },
];

const QUESTS = [
  { id: 'first', get title() { const f = G && G.stats && G.stats.first; return f && f.v === 3 ? 'Maren\'s Egg' : 'Three by the Brook'; }, get desc() { const f = G && G.stats && G.stats.first; return f && f.v === 3 ? (f.hatched ? 'Eleven days Maren kept that egg warm. She was gone two minutes, and you were the first thing it saw.' : 'Maren pulled you out of the brook at first light, with no name and no boots. Everyone in her village has a Kin but her. She has an egg by her fire that has done nothing for eleven days.') : this._d; }, _d: 'Maren pulled you out of the brook with no name and no boots. Three young Kin are keeping their distance along the bank. She gave you the last of her bread. Only one of them is going to get it.', hint: 'Three young Kin on the bank, and one piece of bread', check: G => (!G.stats.first || G.stats.first.stage >= 2) ? 1 : 0, reward: { xp: 10 } },
  { id: 'firstcatch', title: 'The First Throw', get desc() { const f = G && G.stats && G.stats.first; if (f && f.v === 2) return f.bag === 2 ? 'You have Maren\'s Kin-Link and one cartridge. She said it only quiets a Kin that is worn out. A second Kin at your side, and Keychain might get out of his chair.' : 'Maren\'s Kin-Link went down the brook in her net-bag when she went in after you. Everything the water takes fetches up on the old snag, downstream. Things sit on what smells of fish.'; return this._d; }, _d: 'Maren gave you a Kin-Link and a cartridge. Walk out past the camp until a wild Kin comes at you and let your Kin fight it. When the wild one goes down it lies dazed for about ten seconds: tap it, or the Link button. Keep the ring on it until it locks, then hold to draw it in, and lift your thumb when it fights. You can also creep up behind one that has not seen you and link it there. A second Kin makes Keychain a fair fight.', hint: 'A worn-out Kin lies dazed for a few breaths. Maybe the Link works on it then', check: G => (!G.stats.first || (G.stats.caught || 0) >= 1 || G.kin.length + G.box.length >= 2 || G.stats.villageFreed || (G.stats.villagesFreed || 0) >= 1) ? 1 : 0, reward: { items: { snare: 1 }, xp: 20 } },
  { id: 'mend', title: 'Mending', desc: 'Two Kin, and both of them looking the worse for it. Maren mends nets. Maybe she mends other things.', hint: 'Maren might know what to do with a hurt Kin', check: G => (!G.stats.first || G.stats.first.healed || G.stats.villageFreed || (G.stats.villagesFreed || 0) >= 1) ? 1 : 0, reward: { xp: 10 } },
  { id: 'village', title: 'Free the Village', get desc() { const f = G && G.stats && G.stats.first; return 'Keychain sits in the square with the village shut indoors round him' + (f && f.v === 2 ? (f.rook >= 4 ? (f.v === 3 ? ', the pen Kin back behind bars, and Rook somewhere ahead of you.' : ', the Kin you did not feed in his pens, and Rook somewhere ahead of you.') : ', and the Kin you did not feed in his pens.') : '.') + ' The blue fire at the camp puts everyone back on their feet if it goes wrong.'; }, hint: 'Follow the smoke. He sits in the square', check: G => (G.stats.villageFreed || (G.stats.villagesFreed || 0) >= 1) ? 1 : 0, reward: { items: { snare: 1, shovel: 1, hatchet: 1 }, xp: 40 } },
  { id: 'timber', title: 'Timber', desc: 'The village gave you a hatchet and a shovel. Your hands only pick plants and berries; the hatchet cuts wood. Hold your finger (or left mouse) on a tree trunk until it gives: the whole tree comes down and every log in it is yours. Collect 6 wood.', hint: 'Fell a tree: hold your finger on the trunk', check: G => G.stats.got.wood / 6, reward: { items: { snare: 1 }, xp: 10 } },
  { id: 'foreman', title: 'The Mining Camp', desc: 'A cartridge needs stone, and stone needs a pick: no shovel will bite it. There is a mining camp out past the village: a headframe over a shaft, and a crew. Find Foreman Garrick (⛏ on the map) and ask for a pick.', hint: 'Talk to Foreman Garrick at the Mining Camp', check: G => (G.stats.camp || {}).pick ? 1 : 0, reward: { xp: 25 } },
  { id: 'snare', title: 'Blank Cartridges', desc: 'Dig two stone blocks with the stone pick (slow, hard work: stone takes about five times longer than dirt) and wind a Cartridge at a Fusion Table. There is one in the foreman\'s hut.', hint: 'Craft a Cartridge at a table (2 wood, 2 stone)', check: G => (G.stats.crafted.snare || 0) >= 1 ? 1 : 0, reward: { xp: 15 } },
  { id: 'catch', title: 'First Kin', desc: 'Find a wild Kin. Weaken it in battle, then raise your Kin-Link. Sneak up from behind for a bonus.', hint: 'Catch a wild Kin', check: G => G.stats.caught >= 1 ? 1 : 0, reward: { items: { snare: 2 }, xp: 20 } },
  { id: 'ember', title: 'A Warm Glow', desc: 'It is dark down a mine. Pick a Glowworm out of the grass (fat little lights in the plains, forests and swamps, brightest at night), or dig an Ember Ore.', hint: 'Pick 1 Glowworm (glowing in the grass)', check: G => Math.min(1, (G.stats.got.glowworm || 0) + (G.stats.got.ember || 0)), reward: { xp: 15 } },
  { id: 'torch', title: 'Light the Dark', desc: 'Craft torches at a Fusion Table (1 wood + 1 glowworm, or 1 wood + 1 ember). The mining camp has a table in the foreman\'s hut.', hint: 'Craft torches', check: G => (G.stats.crafted.torch || 0) >= 1 ? 1 : 0, reward: { items: { snare: 1 }, xp: 15 } },
  { id: 'mines', title: 'Into the Mines', desc: 'Climb down the shaft at the mining camp (the ladder is on the side) to the gallery at the bottom. Ore shows in the walls: copper brown-green, iron pale, ember orange, void purple.', hint: 'Go down the shaft into the Mines', check: G => G.stats.reachedMines ? 1 : 0, reward: { xp: 30 } },
  { id: 'ironpick', title: 'A Proper Pick', desc: 'Garrick will make you an iron pick for six copper and four iron. With it you can break void crystal, gold and diamond.', hint: 'Bring Garrick 6 copper and 4 iron', check: G => ((G.stats.camp || {}).pick || 0) >= 2 ? 1 : 0, reward: { xp: 50 } },
  { id: 'party', title: 'Company', desc: 'Catch Kin until you have 4. Different layers and biomes have different Kin, and every area has its regulars.', hint: 'Have 4 Kin', check: G => G.kin.length / 4, reward: { items: { snare: 2 }, xp: 30 } },
  { id: 'fuse', title: 'Fuse two Kin', desc: 'Fusing Kin is not the same as crafting: it takes two particular Kin and an element stone, and makes a new Kin. You already know two Kin recipes (tap the table, choose Fuse Kin, and they are listed under the slots). Catch the pair. Then make the stone yourself at a Fusion Table: 3 Essence of its element (beat Kin of that element and they drop it) and 1 iron. Put the two Kin and the stone on the table. The steps below tick off as you go, and the map points at each one.', hint: 'Fuse a Kin recipe: tap the table, choose Fuse Kin', check: G => G.stats.fused >= 1 ? 1 : 0, reward: { xp: 60 , items: { draught: 1 } } },
  { id: 'fisher', title: 'Old Brannock', get desc() { const c = (G && G.stats && G.stats.camp) || {}; return c.edda === 2 ? 'Gill has Edda\'s rod caught on her fin, and Brannock has not been in that water past his knees in forty years.' : c.edda === 1 ? 'Brannock put his late wife\'s rod in your hands. Nobody has cast it since she died.' : c.rod ? 'The old fisherman on the shore by the village. Catch a fish and tell him.' : 'An old man fishes off the shore by the village, with the worse of two rods.'; }, get hint() { const c = (G && G.stats && G.stats.camp) || {}; return c.edda === 2 ? 'Gill is circling off the bank. Maybe she wants somebody in the water' : c.edda === 1 ? 'One cast, off Brannock\'s bank' : c.edda === 3 ? 'Brannock has something else for you' : c.rod ? 'Catch a fish and tell Brannock' : 'An old man fishes off the shore'; }, check: G => ((G.stats.camp || {}).rod || 0) >= 2 ? 1 : 0, reward: { xp: 60 } },
  { id: 'diver', title: 'Under the Water', desc: 'Nobody breathes under water, not even on a fish. Marisol the diver (◍ on the map) makes Breathing Bulbs, if you bring the makings, and she has a favour to ask.', hint: 'Get a bulb from Marisol and dive for her chest', check: G => (G.stats.camp || {}).bulbDone ? 1 : 0, reward: { xp: 90 } },
  { id: 'atlantis', title: 'The City Under Glass', desc: 'Marisol says there are lights under the sea at night, out where the water goes dark. The sea people have a city down there under glass, and nobody from the land has stood in it. It is marked 🔱 on your map. Take your bulb. Swim down the falls through the eye of the dome, or in at one of the gates at its foot.', hint: 'Dive to Atlantis (🔱 on the map)', check: G => (G.stats.atl || {}).seen ? 1 : 0, reward: { xp: 300 } },
  { id: 'skerry', title: 'Skerry', desc: 'In the ring under the falls there is a seahorse that has thrown every rider for thirty years. The Ringmaster lets anyone try, and it costs nothing. Stay on her to a count of twenty: lean against her with the stick and keep the needle in the middle.', hint: 'Stay on Skerry to 20 in the ring at Atlantis', check: G => (G.stats.atl || {}).tamed ? 1 : Math.min(0.95, ((G.stats.atl || {}).best || 0) / 20), reward: { xp: 500 } },
  { id: 'calder', title: 'What He Was', desc: 'The Speaker of Atlantis knows who the Kinmaster was before he was that, and why he does what he does. Skerry chose you. Go and hear it.', hint: 'Hear the Speaker out in Atlantis', check: G => (G.stats.atl || {}).told ? 1 : 0, reward: { xp: 800 } },
  { id: 'trident', title: 'The Trident', desc: 'Brann at the Tideforge will forge Poseidon\'s Trident, the one thing that cuts a Binding, if you bring him a piece of each world: a tooth from the Abyssaurus in the deep by the Lost World, 8 selenite from the Moon and 3 shards of the ring over Halo.', hint: 'Bring Brann the tooth, 8 selenite and 3 ring shards', check: G => G.player.has('sp_trident') ? 1 : 0, reward: { xp: 4000 } },
  { id: 'ranch', title: 'Hale\'s Ranch', desc: 'You cannot ride a Kin you have not broken in, and nobody will teach you but Dusty Hale (♞ on the map). He needs a paddock built first, and there is a wild one nobody can stay on.', hint: 'Build Hale\'s paddock (any solid blocks, two high, between his posts) and ride out Thunderhoof', check: G => (G.stats.camp || {}).rogueTamed ? 1 : 0, reward: { xp: 120 , items: { draught: 1 } } },
  /* v155: arms before the keeps (Dude, 11 Dec: at the walls of the hold with the guards to fight, 'I've got no sword, I've got no shield. That should be part of the whole thing ... before you get to that lady') */
  { id: 'arms', title: 'Sword and Board', desc: 'The Kinmaster\'s Bound hold his keeps with steel, and a Kin will not fight a man for you. Before you go near one, make a blade and a shield at any Fusion Table: Craft, then Weapons and shields. A Wooden Shortsword is 4 wood, a Wooden Buckler is 4 planks (one wood makes four planks). Stone and iron are better if you have them. Hold the blade and tap to swing. Hold your finger down to raise the shield, and raise it just as a blow lands to parry.', hint: 'Craft a sword and a shield (Fusion Table › Craft › Weapons and shields)', check: G => { try { const has = (f) => [...G.player.inv.keys()].some(k => ITEMS[k] && f(ITEMS[k])); return (has(i => i.melee) ? 0.5 : 0) + (has(i => i.shield) ? 0.5 : 0); } catch (e) { return 0; } }, reward: { xp: 60 } },
  { id: 'frost', title: 'Lost in the Snow', desc: 'Up in the snowfields a woman called Ysolde has a camp, and a brother who has not come home. The cold up there kills. Find her, then find him.', hint: 'Find Ysolde\'s camp in the snow, and her brother', check: G => ((G.stats.camp || {}).frost || 0) >= 4 ? 1 : 0, reward: { xp: 150 } },
  { id: 'glider', title: 'The Nest', desc: 'Old Wren the hermit lives under the tallest peak around, and a sky Kin nests on a pillar of rock beside it. You can only reach the pillar one way: from the peak, on a glider. Bring the egg down and walk it until it hatches.', hint: 'Get Old Wren\'s glider and glide to the nest', check: G => (G.stats.camp || {}).skyEgg ? 1 : 0, reward: { xp: 200 } },
  { id: 'kinmaster', title: 'The Kinmaster', desc: 'Keychain had a letter on him, sealed in purple: every tyrant answers to someone. The Kinmaster, in his fortress Thornhold, out past the hills (♜). Getting in will take everything you have learned: a Flame Kin to burn his thorns, the glider, the bulb, a Spark Kin and a Stone Kin. His walls cannot be broken.', hint: 'Get through Thornhold and face the Kinmaster', check: G => (G.stats.camp || {}).kinmaster ? 1 : 0, reward: { xp: 400, items: { snare2: 3 } } },
  { id: 'void', title: 'Deep Crystal', desc: 'Void Crystal glows purple below y 22. You need the iron pick for it. Bring one back.', hint: 'Mine a Void Crystal (below y 22)', check: G => Math.min(1, G.stats.got.void || 0), reward: { items: { snare2: 2 }, xp: 40 } },
  { id: 'lavasuit', title: 'Suit Up', desc: 'Under the basalt the Core is so hot it cooks you where you stand. Only Garrick knows how to make a Lava Suit that keeps the heat off. Ask him.', hint: 'Get a Lava Suit from Garrick', check: G => G.player.has('lavasuit') ? 1 : 0, reward: { xp: 60 } },
  { id: 'core', title: 'The Core', desc: 'Dig through the basalt ceiling beneath the Mines (below y 14), anywhere you like. Where you come out is luck: a lava lake, a cave, a seam of ore. Expect Flame and Void Kin far above your level.', hint: 'Reach the Core (y below 14)', check: G => G.stats.reachedCore ? 1 : 0, reward: { xp: 80 } },
  { id: 'job', title: 'Odd Jobs', desc: 'People sit by little fires all over the world, and the Moon and Halo too, each with a job: fetch this, beat that, carry a parcel, clear a den. Yellow dots on the map. Some of them pay in amulets, which nobody sells.', hint: 'Do a job for someone on the road', check: G => (G.stats.questsDone || 0) >= 1 ? 1 : 0, reward: { xp: 120 } },
  { id: 'lab', title: 'The Splice', desc: 'Somewhere out there an apprentice waits by a tent: her master is shut in his own lab with the thing he made. Find her, follow ⚗ to the hatch, and beat or link what is down there. The incubator is the reward: Kin grow fast in it and learn techniques.', hint: 'Find the apprentice by the tent and rescue the maker', check: G => (G.stats.labDone || 0) >= 1 ? 1 : 0, reward: { xp: 400 , items: { draught: 1 } } },
  { id: 'skyroot', title: 'The Skyroot', desc: 'The elder of the first village you freed told you about a tree taller than the hills, the Skyroot (🌳 on the map), with a ladder nailed up its trunk. The folk who climbed it came back talking about the Tangle: scraps of cloud on rope bridges one block wide, climbing and dropping and doubling back, and something nesting at the far end. Climb it, cross it, beat what lives there.', hint: 'Climb the Skyroot and cross the Tangle', check: G => ((G.stats.sky || {}).tangleDone) ? 1 : 0, reward: { xp: 250, items: { windcharm: 1, tonic_heal: 2 } } },
  { id: 'sky', title: 'Highmere', desc: 'Captain Merrow at the Flying School says there is a city above the clouds, Highmere, and no glider and no train will get you there. Only wings. Raise a flying Kin to level 14 (you need trainer level 18 to ride one), then fly it up to the city (☁ on the map).', hint: 'Fly a level 20 Kin up to Highmere', check: G => (G.stats.sky || {}).seen_highmere ? 1 : 0, reward: { xp: 150 } },
  { id: 'lost', title: 'The Lost World', desc: 'On Hask\'s table at the Garrison lay the Kinmaster\'s own survey: a ring of cliffs on the far side of Earth, a jungle inside it, and the tunnel he used to take animals out. That is where the dinosaur in Barnaby Quill\'s menagerie (🦎 on the map) came from, though Quill never knew. Go home and follow 🦖.', hint: 'Back on Earth, follow 🦖 to the tunnel into the Lost World', check: G => G.stats.lostFound ? 1 : 0, reward: { xp: 500 } },
  { id: 'abyss', title: 'Abyssaurus', desc: 'Something circles the deep water outside the Lost World cliffs, level 44, and comes up for air now and then. Like everything from that valley it was never woven, so no cartridge will hold it. A Brachiosaurus in the valley will let you climb its neck to see where. A water mount helps. Beat it and see what it does.', hint: 'Find and beat Abyssaurus in the sea by the Lost World', check: G => (G.stats.apex || {}).mosa ? 1 : 0, reward: { xp: 5000 } },
  { id: 'rex', title: 'The Tyrant', desc: 'This is the animal the Kinmaster could never link, because nothing in the Lost World was ever woven, and it is the only thing that can face his Umbrarch on Halo. You will not link one either. In the clearing at the middle of the valley there is a nest, and one egg, and no mother: nobody knows where she went. Taking it is not right and you will know it. Carry the egg till it hatches, or leave it in an incubator. It grows fast: full grown in five days.', hint: 'Take the egg from the nest in the Lost World and hatch it', check: G => (G.stats.apex || {}).rex === true ? 1 : G.eggs && G.eggs.some(e => e.rex) ? 0.5 : 0, reward: { xp: 5000 , items: { draught: 1 } } },
  { id: 'holds', title: 'The Twelve Holds', desc: 'The Kinmaster bound his warriors with a crystal and broke it into twelve shards, one in each of his Holds: eleven under grey skies out across Earth, one on the lava in the Core. Take every hold: fight his warriors on foot, then beat the warlord\'s Kin. Each one gives you a shard.', hint: 'Take the Holds (☠ on the map)', check: G => (G.stats.crystal || 0) / Math.max(1, Keeps.sites().length), reward: { xp: 3000 } },
  { id: 'storm', title: 'Stormspire', desc: 'Lady Aurelle of Highmere says the Storm Warden, one of the Kinmaster\'s own, holds a fortress on the clouds far out from the city, and his storm creeps closer. Fly there, beat his warriors on foot, then his Kin.', hint: 'Take Stormspire (⛈ on the map)', check: G => (G.stats.sky || {}).fortTaken ? 1 : 0, reward: { xp: 800 , items: { draught: 1 } } },
  { id: 'citadel', title: 'The Black Citadel', desc: 'The whole crystal knows where he is. Sable at Thornhold will read it for you. Then the Citadel: glide the chasm, burn the thorns, wake the dead gate, swim the flooded hall, break the rubble, shoot the three targets, and end him.', hint: 'End the Kinmaster in the Black Citadel', check: G => G.stats.lightReturned ? 1 : 0, reward: { xp: 6000 } },
  { id: 'scientist', title: 'The Prisoner', desc: 'Someone was knocking on glass behind the throne in the Black Citadel. Go back and let them out.', hint: 'Free the prisoner in the Citadel', check: G => (G.stats.citadel || {}).profFree ? 1 : 0, reward: { xp: 400 } },
  { id: 'ship', title: 'The Starlark', desc: 'Professor Finch built the Kinmaster\'s ships. He kept one back: the Starlark, a prototype. He is finishing it at Garrick\'s forge at the Mining Camp. Bring him 14 iron, 4 gold, 3 diamond, 4 void crystal, 6 ember ore and 8 glass, all at once.', hint: 'Bring Professor Finch his materials (Mining Camp)', check: G => G.player.has('ship') ? 1 : 0, reward: { xp: 600 } },
  { id: 'moon', title: 'Beyond', desc: 'Wear the Space Suit the Starmetal gave you: the Moon has no air. Board the Starship on the surface (select it, tap). Hold jump to climb. Above the clouds, the world lets go of you and asks where to. Mind what you fly into.', hint: 'Fly the Starship above the clouds', check: G => (G.stats.reachedMoon || (G.stats.reached || {}).moon) ? 1 : 0, reward: { xp: 400 } },
  { id: 'moonjobs', title: 'Moonfolk', desc: 'The Moon has its own people by its own fires, out on the grey between the domes. They do not trust you yet. Do three of their jobs before anyone tells you where the Lunarch sleeps.', hint: 'Do 3 jobs for people on the Moon', check: G => ((G.stats.jobsBy || {}).moon || 0) / 3, reward: { xp: 600, items: { snare2: 3 } } },
  { id: 'moonfree', title: 'Under the Dome', desc: 'Every alien town on the Moon has a tyrant in its square, the same as on Earth. Free one and its people will open the dome to you and keep your Kin fed.', hint: 'Free a village on the Moon', check: G => Object.values(G.villageState || {}).some(st => st.freed && st.meta && st.meta.world === 'moon') ? 1 : 0, reward: { xp: 800 } },
  { id: 'halo', title: 'The Ringed World', desc: 'The Starwell is lit and its road of light leans toward the ring. Fly the Starlark above the clouds and choose Halo: amber dunes under a ring that fills the sky, brine that burns, stones that fall, and air that is dust without the Breather Collar.', hint: 'Fly to Halo', check: G => (G.stats.reached || {}).halo ? 1 : 0, reward: { xp: 600 } },
  { id: 'halojobs', title: 'Caravan Work', desc: 'The caravan people on Halo pay well and talk even better. Three jobs for them and someone will mention the Halcyre on the high mesa.', hint: 'Do 3 jobs for people on Halo', check: G => ((G.stats.jobsBy || {}).halo || 0) / 3, reward: { xp: 900, items: { snare2: 3, wings: 1 } } },
  { id: 'legend', title: 'Legend', desc: 'With the Tyrannorex in your bag, the old ones notice. Every world beyond Earth has one creature at a level even it does not reach: the Lunarch over the Moon, the Halcyre on Halo. ✶ on the map. Beat or link one, and you will hear what still sleeps under Earth.', hint: 'Beat or link a world\'s legendary (✶ on the map)', check: G => Object.keys(G.stats.legends || {}).length ? 1 : 0, reward: { xp: 2000 } },
  { id: 'heart', title: 'The Heart', desc: 'The Deep Chart marks a chamber far out in the Core with a pedestal of Starmetal, on an island in a lava sea nobody can cross on foot or on a Kin. Halo Wings would do it. Inside, two Wardens patrol in step: find the gap.', hint: 'Find the Heart chamber', check: G => G.stats.heartFound ? 1 : 0, reward: { xp: 100 } },
  { id: 'garrison', title: 'The Garrison', desc: 'The three did not come up alone. Their master\'s troopers hold a walled landing post outside the nearest Moon city: white walls, a dome in the middle, barricades across the yard. They shoot bolts of light. Use the barricades, put one trooper down and take his ray gun, clear the yard, then beat Commander Hask\'s Kin.', hint: 'Take the Garrison (outside the nearest Moon city)', check: G => (G.stats.garrison || {}).taken ? 1 : 0, reward: { xp: 2500, items: { tonic_heal: 4 } } },
  { id: 'laststand', title: 'Nowhere Past Halo', desc: 'He left the Moon for Halo, and there is nowhere past Halo. He waits in the top row of the Pit and comes down only for its champion. His last Kin is Umbrarch, and nothing that has ever belonged to a person can mark it. One animal was never anybody\'s: the Tyrannorex, in the Lost World on Earth, the valley on his own survey. Link it, bring it back in your party, and stand on the mark.', hint: 'Champion of the Pit, with the Tyrannorex in your party: stand on the mark', check: G => G.stats.kmEnded ? 1 : 0, reward: { xp: 12000 } },
  { id: 'starwell', title: 'Four Hearts', desc: 'Professor Finch flew up behind you and set down at the Starwell, the Moon folk\'s old reactor, where the Starlark lands. The garrison pulled its four hearts. Each one is the prize of a test: take the Garrison for the Regulator, free two places on the Moon for the Glide Coil, beat a town champion at Signal for the Signal Key, and bring the professor four Stardust for the Dust Heart. Seat all four in the sockets round the well and it throws a road of light to Halo.', hint: 'Light the Starwell (talk to Professor Finch where you land on the Moon)', check: G => ((G.stats.hub || {}).lit || (G.stats.reached || {}).halo) ? 1 : Object.keys((G.stats.hub || {}).in || {}).length / 4.001, reward: { xp: 2000 } },
  { id: 'moontown', title: 'Two, and No Air', desc: 'The three followed their master up. On the Moon a town is two of them in pressure rigs, level 32 and climbing, and its gates stay shut until both are out. The Glide will take you between the docks you have relit.', hint: 'Free a town on the Moon', check: G => (((G.stats.freedW || {}).moon || {}).town || 0) >= 1 ? 1 : 0, reward: { xp: 1200, items: { snare2: 3, tonic_heal: 4 } } },
  { id: 'mooncity', title: 'The Great Domes', desc: 'Four cities under glass, each held by all three together. Bigmouth says his suit squeaks when he laughs. Make him laugh.', hint: 'Free a city on the Moon', check: G => (((G.stats.freedW || {}).moon || {}).city || 0) >= 1 ? 1 : 0, reward: { xp: 2000 } },
  { id: 'moonall', title: 'The Lit Side', desc: 'Eight towns and four cities. Free them all and every dome on the Moon has its lights on again.', hint: 'Free every town and city on the Moon', check: G => ((((G.stats.freedW || {}).moon || {}).town || 0) + (((G.stats.freedW || {}).moon || {}).city || 0)) / 12, reward: { xp: 5000 } },
  { id: 'longhang', title: 'Count to Fifteen', desc: 'The children of the Moon climb the needle crags with a sheet, jump, and count how long they hang. Your glider does the same thing up here: it will not carry you, it only lets you down slowly. Find somewhere high, hold ▲, pull back on the stick, and hang for fifteen seconds in one fall.', hint: 'Glide for 15 seconds in one fall on the Moon', check: G => Math.min(1, ((G.stats.side || {}).hang || 0) / 15), reward: { xp: 900, items: { selenite: 4, tonic_heal: 2 } } },
  { id: 'lampspeech', title: 'They Talk in Light', desc: 'Nothing on the Moon has a voice: there is no air to carry one. Wild Kin up here talk in light, down their sides. Get within a few steps of one without it noticing you, crouched and from behind, and watch for about seven seconds. Do it for three different kinds and they will not startle at you so easily.', hint: 'Watch three kinds of wild Moon Kin up close without being seen', check: G => Math.min(1, Object.keys((G.stats.side || {}).lamp || {}).length / 3), reward: { xp: 1500, items: { stardust: 6 } } },
  { id: 'heartrun', title: 'The Heart Run', desc: 'A heart blown at the Starwell had to reach the nearest dome before it cooled. Wellhand Teth, inside the Starwell, still keeps the times. Talk to her and she lets go of the lamp: then it is you, the clock, and the nearest Moon town. On foot or on a Kin. Nothing wild touches whoever carries the heart-lamp.', hint: 'Talk to Wellhand Teth at the Starwell and reach the nearest town inside the bronze time', check: G => (((G.stats.side || {}).run || {}).best ? 1 : 0), reward: { xp: 1200 } },
  { id: 'dusthull', title: 'What the Dust Kept', desc: 'Marisol the diver, on the square of a Moon town, has found a hull under the dust sea, broken in three. She has floated a lamp over each piece and lent you her grapple. Drop it at a lamp, wait for the bite, haul on the beat three times. Things live down there. Whatever is in the hold, she says, is yours.', hint: 'Raise three pieces of hull at Marisol\'s floats, then go back to her', check: G => { const h = (G.stats.side || {}).hull || {}; return h.done ? 1 : Object.keys(h.got || {}).length / 4; }, reward: { xp: 2200 } },
  { id: 'moonwing', title: 'A Wing for No Air', desc: 'Your glider does nothing on the Moon but let you down slowly. Maren, the weaver from the brook, is on the square of a Moon town and says the dust that falls here will carry a wing sewn for it. She wants Stardust from the catch bowls and selenite for the hem.', hint: 'Bring Maren 6 Stardust and 4 selenite (talk to her twice)', check: G => (G.stats.wingKit || {}).moon ? 1 : 0, reward: { xp: 900 } },
  { id: 'halofree', title: 'Under the Rings', desc: 'Halo is the far end of the road: scrap walls, dome huts dug into the sand, the Rig hauling between the yards. The three are here too, in road leathers, level 19 and up. Free one place and the caravan people will know your name.', hint: 'Free a place on Halo', check: G => Object.values(((G.stats.freedW || {}).halo || {})).reduce((a, b) => a + b, 0) >= 1 ? 1 : 0, reward: { xp: 1500, items: { snare2: 3 } } },
  { id: 'pit1', title: 'Sand in Your Teeth', desc: 'Outside the nearest city stands the Pit: a ring of scrap under the ribs of something enormous. Pit Boss Varga runs five bouts against the biggest animals on Halo. Walk in through the tusks, hear him out, and stand on the mark.', hint: 'Win a bout in the Pit, outside the nearest Halo city (a place you have freed must put you forward)', check: G => ((G.stats.arena || {}).won || 0) >= 1 ? 1 : 0, reward: { xp: 900 } },
  { id: 'loom', title: 'The Loom', desc: 'Umbrarch walked out of the Pit with every tyrant the Kinmaster ever made, and it has gone to force the Loom open and fetch Isla itself. The Loom is on Earth, under the sea, under Atlantis. Anything woven that goes near it is pulled in, so no Kin can take you down. Something that was never woven could: the Abyssaurus, off the Lost World, if it had a reason to trust you. The Loomwarden stands over the stair in the middle of the city.', hint: 'In Atlantis, go down the Loomwarden\'s stair with the Sea Key', check: G => G.stats.loomOpen ? 1 : G.player && G.player.has('loomkey_sea') ? 0.5 : 0, reward: { xp: 2000 } },
  { id: 'favours', title: 'Favours', desc: 'Now and then somebody in a town has a favour to ask, and you will see it written over their head. They are small stories, not great ones, and each ends with something to keep that nobody sells. The Stopped Clock. A Letter for Nobody. The Night Fisher.', hint: 'Look in towns for somebody with a favour to ask', check: G => (typeof Favours !== 'undefined' ? Favours.doneCount() : 0) / 3, reward: { xp: 600 } },
  { id: 'pit', title: 'Champion of the Pit', desc: 'The Pit stands inside the ribs of something that died here, and it is the middle of everything on Halo. Five beasts, five banners: each bout needs a place you have freed to put you forward. A beaten beast is meant to go down the Maw, to feed what he keeps under the sand. You pen it instead. Five in the pens and the Pit is yours.', hint: 'Win all five bouts in the Pit', check: G => ((G.stats.arena || {}).won || 0) / 5, reward: { xp: 4000 } },
  { id: 'halocity', title: 'The Scrap Cities', desc: 'Halo has four cities and all three hold each one, past level 42. This is as strong as they get anywhere.', hint: 'Free a city on Halo', check: G => (((G.stats.freedW || {}).halo || {}).city || 0) >= 1 ? 1 : 0, reward: { xp: 3000 } },
  { id: 'haloall', title: 'The Open Sand', desc: 'Every town and every city on Halo, free. After this there is nowhere left for the three to go.', hint: 'Free every town and city on Halo', check: G => ((((G.stats.freedW || {}).halo || {}).town || 0) + (((G.stats.freedW || {}).halo || {}).city || 0)) / 12, reward: { xp: 8000 } },
  { id: 'howlers', title: 'The Rig Runs Free', desc: 'The Howlers who hold up the Rig camp in the dunes past the Pit, on the side away from the city, behind an arch of tusks. Their chief, Big Howl Brakk, fights anybody who walks in: three of his beasts, one after another, no rest between. Put all three on the sand and nobody holds up a Rig you are riding.', hint: 'Find the Howler camp beyond the Pit and beat Brakk\'s three', check: G => (((G.stats.side || {}).howl || {}).done ? 1 : 0), reward: { xp: 2400 } },
  { id: 'halowing', title: 'A Hen in Soup', desc: 'Halo\'s dust makes your glider slow and heavy. Trapper Jo, on the square of a Halo town with Old Sela, has watched the riders rib their kites with charged wire and glaze them with amber. Jo will do the same to yours.', hint: 'Bring Trapper Jo 3 Storm Cells and 4 amber (talk to her twice)', check: G => (G.stats.wingKit || {}).halo ? 1 : 0, reward: { xp: 1100 } },
  { id: 'devilride', title: 'Three Devils', desc: 'The kite riders of Halo find a dust devil, get under it and circle, and it takes them up the middle like a cork. Glide into one, keep turning inside it, and ride it up twenty-five blocks. Three different devils.', hint: 'Ride 3 different dust devils up 25 blocks with the glider', check: G => Math.min(1, Object.keys((G.stats.side || {}).devil || {}).length / 3), reward: { xp: 1600, items: { amber: 4, tonic_heal: 2 } } },
  { id: 'stormstand', title: 'Stand Under It', desc: 'Old Sela says nobody understands Halo until they have stood at the foot of a storm mast while the lightning comes down it. The storm crosses every fourth day. Stand right at the foot of a mast outside any town and wait: lightning likes company. Three different masts.', hint: 'On a storm day, stand at the foot of 3 different storm masts when they are struck', check: G => Math.min(1, Object.keys((G.stats.side || {}).storm || {}).length / 3), reward: { xp: 1800, items: { stormcell: 4 } } },
  /* the Free Land: the three who hold Earth's towns and cities */
  /* the Dark Wood */
  /* the old stones, and the country */
  /* the Moon's own chapter and Halo's: the same three, further from home each time */
  { id: 'town', title: 'Two of Them', desc: 'Keychain did not go far. The towns are bigger than your village and each is held by two of the three: Keychain with his keys, Stonewall with his walls, Bigmouth with his pies. Beat one and his part of the town opens; beat both and it is free. The wild Kin round a held town are theirs and nearly as strong, so train there first. Old Brannock and the pedlars know how strong each one is.', hint: 'Free a town: two tyrants hold it', check: G => freedOf(G, 'town') >= 1 ? 1 : 0, reward: { items: { snare2: 2, tonic_heal: 3 }, xp: 300 } },
  { id: 'city', title: 'All Three', desc: 'The cities are the top of the world and all three of them hold each one together, level 19 and up. They will tell you they remember you. They will have a plan. Take your best six and plenty of tonics.', hint: 'Free a city: all three tyrants hold it', check: G => freedOf(G, 'city') >= 1 ? 1 : 0, reward: { items: { snare2: 4, tonic_revive: 2 }, xp: 1500 } },
  { id: 'towns', title: 'The Open Road', desc: 'Every town you free stays free as long as you look in on it: stay away twelve days and they walk back in. Free every town and the roads between them are yours.', hint: 'Free every town', check: G => Math.min(1, freedOf(G, 'town') / Math.max(1, countOf('town'))), reward: { items: { tonic_revive: 2 }, xp: 800 } },
  { id: 'cities', title: 'The Free Land', desc: 'Each city you free makes the next one harder, up to level 22. When every one is free there is nowhere left on Earth for the three to stand.', hint: 'Free every city', check: G => Math.min(1, freedOf(G, 'city') / Math.max(1, countOf('city'))), reward: { xp: 4000 } },
  { id: 'woodfind', title: 'The Dark Wood', desc: 'Maren spoke of an old wood where the trees shut over your head and the light goes green. Things live in it that live nowhere else. It is marked ♣ on your map once somebody has told you where it is.', hint: 'Find the dark wood (ask Maren)', check: G => G.stats.woodSeen ? 1 : 0, reward: { items: { snare: 3 }, xp: 150 } },
  { id: 'woodone', title: 'Something With a Lamp', desc: 'Every couple of minutes one of the wood\'s creatures is somewhere near, and you are told before you see it. They do not fight and they do not wait. Go slowly, let your Kin touch it once, and throw. Each one caught is good for one thing, for as long as it is in your party.', hint: 'Catch a creature of the dark wood', check: G => Object.keys(G.stats.woodCaught || {}).length >= 1 ? 1 : 0, reward: { items: { snare2: 2 }, xp: 300 } },
  { id: 'harvest', title: 'A Year on the Land', desc: 'The fields round the towns turn with the seasons. Help a farmer sow in spring or pick in autumn and he pays you; every fourth day is market day, when the cart drives in and the farmers sell from the square. Wheat bakes into bread at a fire.', hint: 'Help a farmer in the fields round a town', check: G => (G.stats.fieldJobs || 0) >= 1 ? 1 : 0, reward: { items: { bread: 2 }, xp: 120 } },
  { id: 'stones', title: 'What the Stones Say', desc: 'Standing stones are scattered across Earth and each has a line cut into it. There are fourteen lines and they are read in order, whichever stone you come to. Read them all and you will know where the city went.', hint: 'Read the standing stones', check: G => Math.min(1, Object.keys(G.stats.stonesRead || {}).length / 14), reward: { xp: 600 } },
  { id: 'woodall', title: 'The Eight', desc: 'Lampwart, Snipscut, Stoolbill, Latchwing, Weathercock, Bobbinlegs, Padfoot, Brewback. Nobody has seen all eight. The wood shows you the ones you have not caught before the ones you have.', hint: 'Catch all eight creatures of the dark wood', check: G => Math.min(1, Object.keys(G.stats.woodCaught || {}).length / 8), reward: { xp: 2500 } },
  { id: 'mythic', title: 'Mantlewyrm', desc: 'The Mythic sleeps on the Starmetal in the Heart. The hardest thing on Earth: catch it (bring Void Cartridges and a strong, evolved team) or defeat it.', hint: 'Catch or defeat the Mantlewyrm', check: G => G.stats.mythicDone ? 1 : 0, reward: { xp: 500 } },
];

const Quests = (() => {
  let G = null;
  // three arcs that run side by side: the journey (your tools, the people, the worlds), the Dark Arc (the Kinmaster), and the Old Ones (the great Kin)
  const ARC_OF = { kinmaster: 'dark', holds: 'dark', storm: 'dark', citadel: 'dark', scientist: 'dark', ship: 'dark', heart: 'old', mythic: 'old', lost: 'old', abyss: 'old', rex: 'old', legend: 'old', atlantis: 'deep', skerry: 'deep', calder: 'deep', trident: 'deep', town: 'land', towns: 'land', city: 'land', cities: 'land', woodfind: 'wood', woodone: 'wood', woodall: 'wood', stones: 'wood', harvest: 'wood', garrison: 'dark', laststand: 'dark', starwell: 'moonarc', lampspeech: 'moonside', longhang: 'moonside', heartrun: 'moonside', dusthull: 'moonside', moonwing: 'moonside', howlers: 'haloside', stormstand: 'haloside', devilride: 'haloside', halowing: 'haloside', moontown: 'moonarc', mooncity: 'moonarc', moonall: 'moonarc', halofree: 'haloarc', pit1: 'haloarc', pit: 'haloarc', halocity: 'haloarc', haloall: 'haloarc' };
  const AFTER = { heartrun: 'moon', dusthull: 'moon', howlers: 'halo', lampspeech: 'moon', longhang: 'moon', stormstand: 'halo', devilride: 'halo', starwell: 'moon', halo: 'starwell', moonwing: 'moon', halowing: 'halo', moontown: 'moon', garrison: 'moon', laststand: 'garrison', lost: 'garrison', halofree: 'halo', town: 'village', woodfind: 'village', storm: 'sky', kinmaster: 'glider', loom: 'laststand', heart: 'legend', moon: 'ship', legend: 'ship', atlantis: 'diver' };
  const ARCS = { main: { name: 'The Journey', col: '#4fb0ff' }, dark: { name: 'The Dark Arc', col: '#b07aff' }, old: { name: 'The Old Ones', col: '#ffc94a' }, deep: { name: 'The Deep', col: '#3fd4ff' }, land: { name: 'The Free Land', col: '#7bd66a' }, moonarc: { name: 'The Quiet Side', col: '#9fd0ff' }, moonside: { name: 'Moon Lore', col: '#c8b8ff', loose: true }, haloarc: { name: 'The Burning Ring', col: '#ff9a4a' }, haloside: { name: 'Ring Lore', col: '#ffd070', loose: true }, wood: { name: 'The Country', col: '#c9a03a' } };
  /* v168, the story in the order the land lies (Dude, 12 Dec: 'we don't have to go from one side to another for one mission, then back').
     The old order went out to the snow for Ysolde and the glider, then straight back home for the Deep Crystal, the Lava Suit and the Core, the Lab and the Skyroot, all of which sit round the first village,
     and then out again for Highmere. In a game begun from now on, everything round home is done before you leave it: the Deep, the odd jobs, the Lab, the Skyroot; then the snow and the peak; then on, the same way, to the sky.
     A game already under way keeps the order it started with (its place in the story is a number counted along the old list). */
  const HOME_LATE = ['void', 'lavasuit', 'core', 'job', 'lab', 'skyroot'];
  const arcList = (a) => { const L = QUESTS.filter(q => (ARC_OF[q.id] || 'main') === a); if (a !== 'main' || !G || !G.questState || G.questState.ord !== 2) return L; const mv = L.filter(q => HOME_LATE.includes(q.id)), rest = L.filter(q => !HOME_LATE.includes(q.id)), i = rest.findIndex(q => q.id === 'frost'); if (i < 0) return L; return rest.slice(0, i).concat(mv, rest.slice(i)); };
  function init(game) { G = game; if (!G.questState) G.questState = { index: 0, ord: 2, bounty: { need: 3, done: 0, round: 1 } }; }
  /* most arcs are a chain: one quest at a time, in order. A loose arc is a shelf: everything on it is open at once and each is ticked off on its own, so one odd job never hides another */
  const looseDone = () => (G.questState.loose = G.questState.loose || {});
  function doneIds() { const out = new Set(); const A = G.questState.arcs || {}; for (const a in ARCS) { if (ARCS[a].loose) { const L = looseDone(); arcList(a).forEach(q => { if (L[q.id]) out.add(q.id); }); } else arcList(a).slice(0, A[a] || 0).forEach(q => out.add(q.id)); } return out; }
  function isDone(id) { return doneIds().has(id); }
  /* a quest that waits on another is also let through when the thing itself has plainly happened: you are standing on the Moon whether or not the log got as far as saying so */
  const FACT = { moon: (G) => !!(G.stats.reachedMoon || (G.stats.reached || {}).moon), halo: (G) => !!(G.stats.reached || {}).halo, starwell: (G) => !!((G.stats.hub || {}).lit || (G.stats.reached || {}).halo), garrison: (G) => !!(G.stats.garrison || {}).taken };
  const met = (id) => { if (isDone(id)) return true; try { return !!(FACT[id] && FACT[id](G)); } catch (e) { return false; } };
  function migrate() { // older saves had one long chain: walk each arc forward over everything already true, quietly
    const st = G.questState; st.arcs = { main: 0, dark: 0, old: 0, deep: 0 }; st.focus = st.focus || 'main';
    for (let pass = 0; pass < 3; pass++) for (const a in ARCS) { if (ARCS[a].loose) continue; const L = arcList(a); while (st.arcs[a] < L.length) { const q = L[st.arcs[a]]; let ok = false; try { ok = q.check(G) >= 1; } catch (e) { ok = false; } if (!ok || (AFTER[q.id] && !met(AFTER[q.id]))) break; st.arcs[a]++; } }
  }
  /* for the designer's jumps: an arc is moved on to a named quest without paying anything out, so the log shows what a player who had walked there would be looking at */
  function skipTo(map) { if (!G.questState.arcs) migrate(); for (const a in map) { const i = arcList(a).findIndex(q => q.id === map[a]); if (i >= 0) G.questState.arcs[a] = Math.max(G.questState.arcs[a] || 0, i); } }
  function arcCurrent(a) { if (!G.questState.arcs) migrate(); if (ARCS[a].loose) { const L = looseDone(), open = arcList(a).filter(q => !L[q.id]); return open.find(q => !gated(q)) || open[0] || null; } if (G.questState.arcs[a] == null) G.questState.arcs[a] = 0; /* an arc added since this game was begun */ const q = arcList(a)[G.questState.arcs[a]]; return q || null; }
  // some quests wait on an item rather than a quest: the Heart only shows itself to someone holding the Deep Chart
  const NEEDS_ITEM = { heart: ['wings', 'the Halo Wings (finish the caravan jobs on Halo)'], mythic: ['wings', 'the Halo Wings'] };
  function gated(q) { if (!q) return null; if (AFTER[q.id] && !met(AFTER[q.id])) return AFTER[q.id]; const ni = NEEDS_ITEM[q.id]; if (ni && G && G.player && !G.player.has(ni[0])) return ni[1]; return null; }
  function current() {
    if (!G.questState.arcs) migrate(); const f = G.questState.focus || 'main';
    for (const a of [f, 'main', 'dark', 'old', 'deep', 'land', 'wood', 'moonarc', 'haloarc', 'moonside', 'haloside']) { const q = arcCurrent(a); if (q && !gated(q)) return q; }
    return null;
  }
  function isActive(id) { for (const a in ARCS) { if (ARCS[a].loose) { const q = arcList(a).find(x => x.id === id); if (q && !looseDone()[id] && !gated(q)) return true; continue; } const q = arcCurrent(a); if (q && q.id === id && !gated(q)) return true; } return false; }
  function update() {
    if (!G.questState.arcs) migrate();
    const events = [];
    for (const a in ARCS) {
      if (ARCS[a].loose) { const L = looseDone(); for (const q of arcList(a)) { if (L[q.id] || gated(q)) continue; let p = 0; try { p = q.check(G); } catch (e) { p = 0; } if (p >= 1) { L[q.id] = true; G.questState.index = (G.questState.index || 0) + 1; giveReward(q.reward); events.push({ type: 'quest', q, arc: a }); } } continue; }
      backToEssential(a);
      const q = arcCurrent(a); if (!q || gated(q)) continue;
      let p = 0; try { p = q.check(G); } catch (e) { p = 0; }
      if (!(p >= 1) && !ESSENTIAL.has(q.id) && overtaken(a, q)) p = 1;
      if (p >= 1 && ESSENTIAL.has(q.id) && (G.questState.resume || {})[a] != null) { const back = G.questState.resume[a]; delete G.questState.resume[a]; G.questState.arcs[a] = Math.max(G.questState.arcs[a] + 1, back); G.questState.index = (G.questState.index || 0) + 1; giveReward(q.reward); events.push({ type: 'quest', q, arc: a }); continue; } /* you went and did a bigger thing further along: this step is behind you now, and it pays out as if walked */
      if (p >= 1) { G.questState.arcs[a] = (G.questState.arcs[a] || 0) + 1; G.questState.index = (G.questState.index || 0) + 1; giveReward(q.reward); events.push({ type: 'quest', q, arc: a }); }
    }
    const b = G.questState.bounty;
    if (G.stats.first && G.stats.first.v === 2 && G.stats.first.bag !== 2 && !G.stats.villageFreed) b.base = G.stats.battlesWon; /* no cartridge falls out of the sky while the Link is still on the snag (Dude, 12 Dec: 'she gives me the cartridges anyway ... it makes no sense') */
    if (G.stats.battlesWon - (b.base || 0) >= b.need) {
      b.base = G.stats.battlesWon; b.round++; b.need = 3 + b.round;
      giveReward({ items: { snare: 1 }, xp: 20 * b.round });
      events.push({ type: 'bounty', round: b.round });
    }
    return events;
  }
  /* the story should follow what you actually did, in any order. If a later milestone of the same arc has already happened (a village freed,
     a world reached, a mine entered), every step before it counts as done, rewards and all, so the log never sits on something you went past */
  const MILESTONES = new Set(['village', 'mines', 'fuse', 'atlantis', 'core', 'sky', 'lost', 'kinmaster', 'storm', 'citadel', 'ship', 'moon', 'moonfree', 'halo', 'garrison', 'laststand', 'moontown', 'mooncity']);
  /* some steps hand you something nothing else can: the stone pick from Garrick. Those are never skipped, and if an older save already went past
     one without it, the log steps back to it, then returns to where you were once it's done (no rewards paid twice) */
  const ESSENTIAL = new Set(['foreman']);
  function backToEssential(a) { const st = G.questState, L = arcList(a), at = st.arcs[a] || 0; if ((st.resume || {})[a] != null) return;
    for (let i = 0; i < Math.min(at, L.length); i++) { const q = L[i]; if (!ESSENTIAL.has(q.id)) continue; let ok = false; try { ok = q.check(G) >= 1; } catch (e) { ok = false; } if (!ok) { (st.resume = st.resume || {})[a] = at; st.arcs[a] = i; return; } } }
  function overtaken(a, q) { const L = arcList(a), i = L.indexOf(q); if (i < 0) return false;
    for (let j = i + 1; j < L.length; j++) { const r = L[j]; if (!MILESTONES.has(r.id)) continue; let ok = false; try { ok = r.check(G) >= 1 || met(r.id); } catch (e) { ok = false; } if (ok) return true; }
    return false; }
  function giveReward(r) {
    if (!r) return;
    if (r.items) for (const k in r.items) G.player.add(k, r.items[k]);
    if (r.xp) G.addTrainerXp(r.xp);
  }
  /* where each element's Kin live, so a hint can send you to the right place for its Essence */
  const HAUNT = { Flame: 'on warm dry ground, deserts and round ember', Tide: 'by rivers, lakes and the shore', Bloom: 'in forests and long grass', Stone: 'among rocks, hills and cave mouths', Gale: 'on high ground and windy tops', Frost: 'in snow and the cold north', Spark: 'out on the open plains, worst in storms', Void: 'deep down, in the dark below the Mines', Light: 'up high in open sky' };
  /* the stone a known recipe needs that you have not made yet: the one for a pair you already hold first */
  function stoneNeeded() { try { const body = G.world.preset.id, known = ((G.stats.recipes || {})[body]) || [], have = new Set(G.kin.map(k => k.sp.seed)); const rs = KIN.recipes(body).filter(rc => known.includes(rc.i) && rc.stone && !G.player.has('stone_' + rc.stone));
      const ready = rs.find(rc => rc.parts.every(sp => have.has(sp.seed))); return (ready || rs[0] || {}).stone || null; } catch (e) { return null; } }
  function stoneHow(e) { const p = G.player, es = p.count('ess_' + e), ir = p.count('iron'); return `Make a ${e} Stone at a Fusion Table: 3 ${e} Essence (you have ${es}) and 1 iron (you have ${ir}). ${e} Kin drop the Essence when you beat them; they live ${HAUNT[e] || 'out in the wild'}.`; }
  /* the fusion quest, broken into its steps for the one recipe it is steering you at (the one you are furthest along):
     catch the first Kin, catch the second, beat Kin of the stone's element for 3 Essence, dig an iron, make the stone, fuse. Each step knows where to point */
  function fuseSteps() { try {
    const body = G.world.preset.id, known = ((G.stats.recipes || {})[body]) || []; if (!known.length) return null;
    const have = new Set(G.kin.map(k => k.sp.seed)), p = G.player; let best = null, bs = -1;
    for (const rc of KIN.recipes(body)) { if (!known.includes(rc.i)) continue; const sc = rc.parts.filter(sp => have.has(sp.seed)).length * 10 + (rc.stone && p.has('stone_' + rc.stone) ? 5 : 0) + Math.min(3, p.count('ess_' + rc.stone)); if (sc > bs) { bs = sc; best = rc; } }
    if (!best) return null; const rc = best, e = rc.stone, steps = [];
    if (typeof Wild !== 'undefined' && Wild.haunts) Wild.haunts(); const H = G.stats.haunts || {};
    rc.parts.forEach((sp, i) => { const h = H[sp.seed]; steps.push({ k: 'catch', sp, done: have.has(sp.seed), t: `Catch ${/^[aeiou]/i.test(sp.names[0]) ? 'an' : 'a'} ${sp.names[0]}${h ? ` (${h.biome})` : ''}`, at: h ? { x: h.x, z: h.z, note: sp.names[0] } : null }); });
    if (e) { const st = p.has('stone_' + e), es = p.count('ess_' + e);
      steps.push({ k: 'ess', done: st || es >= 3, t: `Beat ${e} Kin for ${e} Essence (${Math.min(3, es)}/3). They live ${HAUNT[e] || 'out in the wild'}`, e });
      steps.push({ k: 'iron', done: st || p.count('iron') >= 1, t: 'Dig 1 iron (pale pinky-grey ore, below the Mines floor)' });
      steps.push({ k: 'stone', done: st, t: `Make the ${e} Stone at a Fusion Table (3 ${e} Essence + 1 iron)` }); }
    steps.push({ k: 'fuse', done: false, t: `Fuse ${rc.parts.map(sp => sp.names[0]).join(' + ')}${e ? ` + ${e} Stone` : ''} at the table` });
    return { rc, e, steps, now: steps.find(s => !s.done) };
  } catch (er) { return null; } }
  function essenceSpot(e) { const p = G.player; let best = null, bd = 1e9; for (const w of (typeof Wild !== 'undefined' && Wild.list) || []) { if (!w || !w.kin || w.isBoss) continue; const d0 = KIN.dominant(w.kin.sp.elem, 1)[0]; if (d0 !== e) continue; const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd) { bd = d; best = w; } }
    if (best) return { x: best.x, z: best.z, note: `${e} Kin` }; if (e === 'Tide') { const b = G.world.findNearest(B.WATER, p.x, p.z, 80); if (b) return { x: b.x, z: b.z, note: 'water' }; } return null; }
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  // you already hold both Kin of a known recipe: the quest points at the table, not the hunt
  function pairReady() { const body = G.world.preset.id; const known = ((G.stats.recipes || {})[body]) || []; const have = new Set(G.kin.map(k => k.sp.seed)); return KIN.recipes(body).some(rc => known.includes(rc.i) && rc.parts.every(sp => have.has(sp.seed))); }
  function dirTo(dx, dz) { const ang = Math.atan2(dx, -dz); return dirs[Math.round(((ang / (Math.PI * 2)) + 1) * 8) % 8]; }
  let treeHint = { t: 0, text: '' };
  function hintText() {
    const q = current();
    if (!q) return 'Three worlds, a dome, a legend. Whatever is left is yours to find.';
    let t = q.hint;
    if ((q.id === 'firstcatch' || q.id === 'first') && typeof First !== 'undefined' && First.hint) { const fh = First.hint(); if (fh) return fh; }
    if (q.id === 'frost') { const fh = typeof Campaign !== 'undefined' && Campaign.frostHint ? Campaign.frostHint() : ''; if (fh) return fh; }
    if (q.id === 'arms') { const has = (f) => [...G.player.inv.keys()].some(k => ITEMS[k] && f(ITEMS[k])), sw = has(i => i.melee), sh = has(i => i.shield), b = G.world.findNearest(B.FUSION, G.player.x, G.player.z, 80); return (sw && !sh ? 'You have a blade. Now a shield: a Wooden Buckler is 4 planks' : !sw && sh ? 'You have a shield. Now a blade: a Wooden Shortsword is 4 wood' : 'Craft a sword (4 wood) and a shield (4 planks)') + ' · Fusion Table › Craft › Weapons and shields' + (b ? ` · ${Math.round(Math.hypot(b.x - G.player.x, b.z - G.player.z))}m ${dirTo(b.x - G.player.x, b.z - G.player.z)}` : ''); }
    { const nt = typeof Campaign !== 'undefined' && Campaign.needsText ? Campaign.needsText(q.id) : ''; if (nt) { const tg = target && target(); const p = G.player; return nt + (tg && tg.x != null ? ` · ${Math.round(Math.hypot(tg.x - p.x, tg.z - p.z))}m ${dirTo(tg.x - p.x, tg.z - p.z)}` : ''); } }
    if (q.id === 'village' && (Village.def || G.village)) { const v = Village.def || G.village, dx = v.x - G.player.x, dz = v.z - G.player.z; t += ` · ${Math.round(Math.hypot(dx, dz))}m ${dirTo(dx, dz)}`; }
    if (q.id === 'fuse' || q.id === 'snare') {
      const b = G.world.findNearest(B.FUSION, G.player.x, G.player.z, 80);
      const FS = q.id === 'fuse' ? fuseSteps() : null; if (FS && FS.now) { const n = FS.now, p = G.player, tg = n.at || (n.k === 'ess' ? essenceSpot(FS.e) : (n.k === 'stone' || n.k === 'fuse') ? (b ? { x: b.x, z: b.z } : null) : null); const doneN = FS.steps.filter(s => s.done).length; return `Step ${doneN + 1}/${FS.steps.length}: ${n.t}${tg ? ` · ${Math.round(Math.hypot(tg.x - p.x, tg.z - p.z))}m ${dirTo(tg.x - p.x, tg.z - p.z)}` : ''}`; }
      const hs = q.id === 'fuse' && Wild.haunts && !pairReady() ? Wild.haunts() : [];
      if (hs.length) { const pl = G.player; hs.sort((a, c) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(c.x - pl.x, c.z - pl.z)); const h = hs[0]; t = `Catch ${/^[aeiou]/i.test(h.name) ? 'an' : 'a'} ${h.name} (${h.biome}) · ${Math.round(Math.hypot(h.x - pl.x, h.z - pl.z))}m ${dirTo(h.x - pl.x, h.z - pl.z)}`; }
      else if (q.id === 'fuse' && stoneNeeded()) { const e = stoneNeeded(), p = G.player; t = p.count('ess_' + e) >= 3 && p.count('iron') >= 1 ? `You have what a ${e} Stone takes: make it at the Fusion Table${b ? ` · ${Math.round(Math.hypot(b.x - p.x, b.z - p.z))}m ${dirTo(b.x - p.x, b.z - p.z)}` : ''}` : `Need a ${e} Stone: 3 ${e} Essence (${p.count('ess_' + e)}/3) from beating ${e} Kin ${HAUNT[e] || ''}, and 1 iron`; }
      else if (b && q.id === 'fuse') t += ` · table ${Math.round(Math.hypot(b.x - G.player.x, b.z - G.player.z))}m ${dirTo(b.x - G.player.x, b.z - G.player.z)}`;
    }
    if (q.id === 'timber' || q.id === 'ember' || q.id === 'void') {
      const now = performance.now();
      if (now - treeHint.t > 2000) {
        treeHint.t = now;
        const id = q.id === 'timber' ? B.LOG : q.id === 'ember' ? B.GLOWWORM : B.VOID;
        const b = G.world.findNearest(id, G.player.x, G.player.z, q.id === 'timber' ? 64 : q.id === 'ember' ? 80 : 40) || (q.id === 'ember' ? G.world.findNearest(B.EMBER, G.player.x, G.player.z, 40) : null);
        treeHint.text = b ? ` · ${Math.round(Math.hypot(b.x - G.player.x, b.z - G.player.z))}m ${dirTo(b.x - G.player.x, b.z - G.player.z)}${b.y < G.player.y - 3 ? ', below you' : ''}` : (q.id === 'timber' ? ' · none nearby, explore' : q.id === 'ember' ? ' · none in sight, walk the grass at night' : ' · none in sight, dig deeper');
      }
      t += treeHint.text;
    }
    // every quest with a place on the map: distance and direction, the ★ on the compass points the same way
    if (!['village', 'fuse', 'snare', 'timber', 'ember', 'void'].includes(q.id)) {
      const tg = target();
      if (tg) { const wd = (d) => U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2; const dx = wd(tg.x - G.player.x), dz = wd(tg.z - G.player.z); const d = Math.round(Math.hypot(dx, dz)); t += d < 6 ? ` · here${tg.note ? ' · ' + tg.note : ''}` : ` · ★ ${d}m ${dirTo(dx, dz)}${tg.note ? ' · ' + tg.note : ''}`; }
      else if (tg === null && NOTE[q.id]) t += ' · ' + NOTE[q.id]();
    }
    return t;
  }
  // quests with no single spot to go to still say what to do
  const NOTE = {
    catch: () => 'any wild Kin near you will do', party: () => 'any wild Kin near you will do', mines: () => 'dig straight down where you stand',
    suit: () => G.player.has('lavasuit') ? 'done' : `iron ${G.player.count('iron')}/5 · void ${G.player.count('void')}/3 · ember ${G.player.count('ember')}/4`,
    moon: () => G.player.has('ship') ? (G.player.has('spacesuit') ? 'board the Starlark (Ship button) and climb' : 'you need the Space Suit') : 'Professor Finch has to finish the Starlark first',
    halo: () => G.player.has('ship') ? 'Ship, climb above the clouds, choose Halo' : 'you need the Starship', ship: () => 'bring Professor Finch his materials at the Mining Camp',
    lost: () => 'do jobs for the people by the fires (yellow dots on the map)', legend: () => G.worldId === 'earth' ? 'take the Starship to the Moon or Halo; the ✶ shows on your radar there' : 'the ✶ is beaten for now; try the other world',
    moonjobs: () => G.worldId === 'moon' ? 'yellow dots on the radar' : 'fly the Starship to the Moon', halojobs: () => G.worldId === 'halo' ? 'yellow dots on the radar' : 'fly the Starship to Halo',
    moonfree: () => G.worldId === 'moon' ? 'red dots on the radar are held towns' : 'fly the Starship to the Moon', wings: () => `ring shard ${G.player.count('ringshard')}/3 · amber ${G.player.count('amber')}/6 · sulfur ${G.player.count('sulfur')}/4 · cloud ${G.player.count('cloud')}/4`,
    rex: () => G.stats.lostMap ? 'follow 🦖 to the Lost World tunnel' : 'you need the Lost World map', abyss: () => G.stats.lostMap ? 'the deep water outside the Lost World cliffs' : 'you need the Lost World map',
  };
  // where the current quest points, for the compass
  let targetCache = { t: 0, v: null, id: null };
  function target() {
    const q = current(); if (!q || !G.world) return null;
    const now = performance.now();
    const tid = q.id === 'fuse' ? 'fuse:' + (((fuseSteps() || {}).now || {}).t || '') : q.id; /* the fusion quest's target moves with its step */
    if (targetCache.id === tid && now - targetCache.t < 2000) return targetCache.v;
    targetCache = { t: now, id: tid, v: computeTarget(q) };
    return targetCache.v;
  }
  function computeTarget(q) {
    const p = G.player;
    { const ct = Campaign.target(q.id); if (ct) return ct; }
    if (['atlantis', 'skerry', 'calder'].includes(q.id) || (q.id === 'trident' && G.player.has('abysstooth'))) { const a = Village.atlantis && Village.atlantis(); if (a) { const W = WORLD_W, wdl = (d) => ((d % W) + W * 1.5) % W - W / 2; return { x: p.x + wdl(a.x - p.x), z: p.z + wdl(a.z - p.z), note: 'Atlantis' }; } }
    if (q.id === 'trident' && typeof Wild !== 'undefined' && Wild.apexSea) { const s = Wild.apexSea(); if (s) return { x: s.x, z: s.z, note: 'the Abyssaurus' }; }
    if (q.id === 'firstcatch' && typeof First !== 'undefined' && First.bagSpot) { const b = First.bagSpot(); if (b) return { x: b.x, z: b.z, note: 'the snag' }; }
    if (q.id === 'fisher' && G.fisherSpot) return { x: G.fisherSpot.x, z: G.fisherSpot.z, note: 'Old Brannock' };
    if (q.id === 'village' && (Village.def || G.village)) { const v = Village.def || G.village; return { x: v.x, z: v.z }; }
    if (q.id === 'timber') { const b = G.world.findNearest(B.LOG, p.x, p.z, 64); return b ? { x: b.x, z: b.z } : null; }
    if (q.id === 'town' || q.id === 'towns' || q.id === 'city' || q.id === 'cities') { const sz = q.id.startsWith('town') ? 'town' : 'city'; let best = null, bd = Infinity; for (const v of Village.townList()) { if (v.size !== sz || v.starter || (G.villageState[v.id] && G.villageState[v.id].freed)) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; best = v; } } return best ? { x: best.x, z: best.z, note: best.name + ', level ' + Village.bossLevel(best) } : null; }
    if ((q.id === 'woodfind' || q.id === 'woodone' || q.id === 'woodall') && typeof Wood !== 'undefined' && Wood.site() && (G.stats.woodKnown || G.stats.woodSeen)) { const c = Wood.site(); return { x: c.x, z: c.z, note: 'the dark wood' }; }
    if (q.id === 'ember') { const b = G.world.findNearest(B.GLOWWORM, p.x, p.z, 80) || G.world.findNearest(B.EMBER, p.x, p.z, 40); return b ? { x: b.x, z: b.z } : null; }
    if (q.id === 'void') { const b = G.world.findNearest(B.VOID, p.x, p.z, 40); return b ? { x: b.x, z: b.z } : null; }
    if (q.id === 'fuse') { const FS = fuseSteps(); if (FS && FS.now) { const n = FS.now; if (n.at) return n.at; if (n.k === 'ess') { const sp = essenceSpot(FS.e); if (sp) return sp; } if (n.k === 'stone' || n.k === 'fuse') { const b = G.world.findNearest(B.FUSION, p.x, p.z, 120); if (b) return { x: b.x, z: b.z, note: 'Fusion Table' }; } if (n.k === 'iron' || n.k === 'ess') return null; } }
    if (q.id === 'fuse' && !pairReady()) { const hs = Wild.haunts ? Wild.haunts() : []; if (hs.length) { hs.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); return { x: hs[0].x, z: hs[0].z }; } }
    if (q.id === 'fuse' || q.id === 'snare') { const b = G.world.findNearest(B.FUSION, p.x, p.z, 80); return b ? { x: b.x, z: b.z } : null; }
    if (q.id === 'skyroot' && typeof Sky !== 'undefined') { const k = Sky.sites().find(x => x.kind === 'tree'); if (k) return { x: k.x, z: k.z, note: 'the Skyroot' }; }
    if ((q.id === 'sky' || q.id === 'storm') && typeof Sky !== 'undefined') { const k = Sky.sites().find(x => x.kind === (q.id === 'sky' ? 'city' : 'fort')); if (k) return { x: k.x, z: k.z, note: k.name }; }
    if ((q.id === 'heart' || q.id === 'mythic') && G.world.heart && p.has('deepchart')) return { x: G.world.heart.x, z: G.world.heart.z, note: 'the Heart' };
    if (q.id === 'catch' || q.id === 'party') { let best = null, bd = 60; for (const e of Wild.list) { if (e.isBoss || e.lieutenant || e.isLegend || e.isApex) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; best = e; } } return best ? { x: best.x, z: best.z, note: KIN.name(best.kin) } : null; }
    if (q.id === 'suit') { const b = G.world.findNearest(B.IRON, p.x, p.z, 40); return b ? { x: b.x, z: b.z, note: b.y < p.y - 3 ? 'iron ore, below you' : 'iron ore' } : null; }
    if ((q.id === 'moonjobs' && G.worldId === 'moon') || (q.id === 'halojobs' && G.worldId === 'halo')) q = { id: 'job' };
    if (q.id === 'moonfree' && G.worldId === 'moon') { let best = null, bd = Infinity; for (const m of Village.markers(p.x, p.z, 2)) { if (m.kind !== 'village' || m.freed) continue; const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; best = m; } } return best ? { x: best.x, z: best.z, note: best.name } : null; }
    if ((q.id === 'rex' || q.id === 'abyss') && G.world.lost && G.stats.lostMap) {
      const L = G.world.lost, inside = Math.hypot(p.x - L.x, p.z - L.z) < L.inner;
      if (q.id === 'rex') { if (inside) return { x: L.x, z: L.z, note: 'Tyrannorex' }; const T = G.world.lostTunnel(); return { x: T.ax, z: T.az, note: 'the tunnel' }; }
      const s = Wild.apexSea(); return s ? { x: s.x, z: s.z, note: 'Abyssaurus' } : null;
    }
    if (q.id === 'job') { const ws = Npcs.mapMarks(p, 400).filter(m => m.kind === 'wanderer'); let best = null, bd = Infinity; for (const m of ws) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; best = m; } } return best ? { x: best.x, z: best.z, note: best.name } : null; }
    if (q.id === 'lab' && G.world.preset.villages) { const L = Lab.state; const m = Lab.mapMarks(p); const tent = m.find(x => x.kind === 'tent'), lab = m.find(x => x.kind === 'lab'); if (L.told && lab && !L.rescued) return { x: lab.x, z: lab.z, note: 'the hatch' }; return tent ? { x: tent.x, z: tent.z, note: 'the apprentice' } : null; }
    if (q.id === 'lost' && G.world.lost && G.stats.lostMap) { const T = G.world.lostTunnel(); return { x: T.ax, z: T.az, note: 'the tunnel' }; }
    // the rest of the big steps get a pin too, so nobody is left without a direction
    if (q.id === 'core' || q.id === 'ship') { const t = Campaign.target(q.id === 'core' ? 'mines' : 'foreman'); if (t) return Object.assign({}, t, { note: q.id === 'core' ? 'down the mine shaft' : "Garrick's forge" }); }
    if (q.id === 'holds' && typeof Keeps !== 'undefined') { const left = Keeps.sites().filter(k => !Keeps.isTaken(k.id) && (!k.core || p.has('deepchart'))); left.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); if (left[0]) return { x: left[0].x, z: left[0].z - 9, note: left[0].name }; }
    if ((q.id === 'citadel' || q.id === 'scientist') && typeof Citadel !== 'undefined') { const m = Citadel.mapMarks()[0]; if (m) return { x: m.x, z: m.z, note: 'the Black Citadel' }; }
    if ((q.id === 'abyss' || q.id === 'rex') && G.world.lost) { const T = G.world.lostTunnel(); if (T) return { x: T.ax, z: T.az, note: q.id === 'abyss' ? 'the sea by the Lost World' : 'the Lost World' }; }
    if (q.id === 'legend' && G.world.legend && (G.stats.apex || {}).rex === true && !(G.stats.legends || {})[G.worldId]) return { x: G.world.legend.x, z: G.world.legend.z, note: G.world.preset.legend.name };
    return null;
  }
  return { fuseSteps, stoneNeeded, stoneHow, HAUNT, skipTo, init, current, update, hintText, target, RECIPES, QUESTS, ARCS, ARC_OF, arcList, arcCurrent, gated, isDone, isActive, AFTER };
})();
