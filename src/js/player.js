'use strict';
// Items, inventory and first-person player physics / block interaction.
const ELEMENTS = ['Flame', 'Tide', 'Bloom', 'Stone', 'Gale', 'Frost', 'Spark', 'Void', 'Light'];
const ELEM_COLOR = { Flame: '#ff7a2a', Tide: '#3aa0ff', Bloom: '#5fd04a', Stone: '#b0906a', Gale: '#bfe8ff', Frost: '#9fe6ff', Spark: '#ffe34a', Void: '#a65cff', Light: '#fff1a8' };

const ITEMS = {
  wood: { name: 'Wood', block: B.LOG, col: '#8a6a3c', desc: 'Logs from trees. Builds and crafts.' },
  stone: { name: 'Stone', block: B.STONE, col: '#8d8d93', desc: 'Plain stone. Place it to build.' },
  dirt: { name: 'Dirt', block: B.DIRT, col: '#7a5536', desc: 'Dirt. Cheap building block.' },
  sand: { name: 'Sand', block: B.SAND, col: '#dccb8e', desc: 'Beach sand.' },
  gravel: { name: 'Gravel', block: B.GRAVEL, col: '#7d7872', desc: 'Loose gravel.' },
  snow: { name: 'Snow', block: B.SNOW, col: '#eef3f8', elem: 'Frost', desc: 'Packed snow. Frost ingredient at the Fusion Table.' },
  basalt: { name: 'Basalt', block: B.BASALT, col: '#45404a', desc: 'Dark stone from the deep.' },
  cloud: { name: 'Cloudstone', block: B.CLOUD, col: '#e9ecf6', elem: 'Light', desc: 'Stone from the sky islands. Light ingredient.' },
  frond: { name: 'Frond', col: '#3f8a33', elem: 'Bloom', desc: 'Leaves and fibres. Hold your finger on a low bush to pick one, or fell a tree and take them off the crown. Arrows, a vest and fins all want them.' },
  planks: { name: 'Planks', block: B.PLANKS, col: '#b58d58', desc: 'Building planks.' },
  glass: { name: 'Glass', block: B.GLASS, col: '#cfe9f5', crafted: true, desc: 'Sand melted with ember. See-through: windows.' },
  ironwall: { name: 'Iron Wall', block: B.IRONWALL, col: '#8f98a6', crafted: true, desc: 'Riveted iron. Raiders hate it. Wall blocks for a village you found.' },
  voidwall: { name: 'Voidsteel Wall', block: B.VOIDWALL, col: '#5a3f8a', crafted: true, desc: 'Iron quenched in void crystal. The strongest wall there is, and it glows.' },
  door: { name: 'Door', block: B.DOOR, col: '#9a7646', crafted: true, desc: 'Tap to open or shut. Shut doors count as wall; raiders have to break them.' },
  kit_house: { name: 'House kit', kit: 'house', col: '#b58d58', crafted: true, desc: 'A whole plank house with windows and a door. Tap flat ground a few steps away.' },
  kit_bakery: { name: 'Bakery kit', kit: 'bakery', col: '#ff6a2a', crafted: true, desc: 'A bakery, Ember sign over the door. Counts toward a village of your own.' },
  kit_juice: { name: 'Juice Bar kit', kit: 'juice', col: '#c8334a', crafted: true, desc: 'A juice bar, Berry sign over the door. Counts toward a village of your own.' },
  kit_trader: { name: 'Trader kit', kit: 'trader', col: '#c98a4f', crafted: true, desc: 'A trader\'s shop, Copper sign over the door.' },
  kit_voodoo: { name: 'Voodoo Hut kit', kit: 'voodoo', col: '#9a4de0', crafted: true, desc: 'A healer\'s hut, Void sign over the door. Mama Oyé wakes fainted Kin.' },
  kit_post: { name: 'Trading Post kit', kit: 'post', col: '#b5a79a', crafted: true, desc: 'A trading post, Iron sign over the door. Rotating stock from travellers.' },
  kit_wall: { name: 'Wall kit (wood)', kit: 'wall', wallBlock: B.PLANKS, col: '#a67f4e', crafted: true, desc: 'Seven blocks of two-high plank wall, across your view where you tap.' },
  kit_wall_stone: { name: 'Wall kit (stone)', kit: 'wall', wallBlock: B.STONE, col: '#979aa0', crafted: true, desc: 'Seven blocks of two-high stone wall. Raiders take longer on it.' },
  kit_wall_iron: { name: 'Wall kit (iron)', kit: 'wall', wallBlock: B.IRONWALL, col: '#8f98a6', crafted: true, desc: 'Seven blocks of two-high iron wall. Raiders take all night on it.' },
  kit_portal: { name: 'Portal kit', kit: 'portal', col: '#7ad7ff', crafted: true, desc: 'A portal arch. Placed in a village you hold, it joins the portal network.' },
  reel: { name: 'Reel', col: '#8f98a6', keep: true, desc: 'Old Brannock\'s spare reel. Three wood and two fronds make a fishing rod of it.' },
  rod: { name: 'Fishing Rod', col: '#8a6a3c', crafted: true, keep: true, rod: 1, desc: 'Hold it, face the water, tap to cast. Tap again when the marker is in the glow.' },
  rod_iron: { name: 'Iron Rod', col: '#b5a79a', crafted: true, keep: true, rod: 2, desc: 'A stiffer rod: rarer fish, a wider catch zone.' },
  rod_void: { name: 'Void Rod', col: '#9a4de0', crafted: true, keep: true, rod: 3, desc: 'Strung with void. The biggest things in the deep take it.' },
  draught_calm: { name: 'Calming Draught', col: '#8fd6b0', crafted: true, lull: 1.5, desc: 'For a wild Kin, in a fight: yours carries it over and the wild one laps it up. It settles, and a cartridge holds it half as well again. Costs your turn. A second dose adds a little more. A boss\'s own Kin will not touch it.' },
  draught_sleep: { name: 'Sleeping Draught', col: '#8f9be8', crafted: true, lull: 2.2, desc: 'The strong one. A wild Kin that drinks it goes heavy on its feet, and a cartridge holds it more than twice as well. It is what you bring for the ones that are nearly impossible. Costs your turn.' },
  tonic_hush: { name: 'Hush Tonic', col: '#9fb8c8', use: 'self', crafted: true, desc: 'Drink it and the ordinary wild Kin leave you alone for four minutes: none spawn, none follow. Tyrants, their guards and raiders still come.' },
  bait_berry: { name: 'Berry Bait', col: '#c8334a', crafted: true, desc: 'Used up on a cast. Uncommon fish bite more.' },
  bait_glow: { name: 'Glow Bait', col: '#d8ff6a', crafted: true, desc: 'Used up on a cast. Rare fish come to the light.' },
  bait_void: { name: 'Void Bait', col: '#9a4de0', crafted: true, desc: 'Used up on a cast. Epic and legendary fish answer it.' },
  bow: { name: 'Bow', col: '#8a5a2c', keep: true, bow: true, desc: 'The castle-builder\'s bow. Hold it and tap a Kin up to 40 blocks away: each arrow takes a big bite out of its health before the fight starts. Uses arrows.' },
  raygun: { name: 'Ray Gun', col: '#7df0ff', keep: true, bow: true, desc: 'A Moon garrison sidearm. Hold it and tap: a bolt of light out to 40 blocks, no arrows needed. Stuns a trooper for a moment and takes a fifth of a wild Kin\'s health. It wears out: an armoury recharges it.' },
  arrow: { name: 'Arrow', col: '#c9b48a', arrow: 0.22, crafted: true, desc: 'Takes about a fifth of a wild Kin\'s health. Twice that if it never saw you. Needs a bow.' },
  arrow_ember: { name: 'Ember Arrow', col: '#ff7a3a', arrow: 0.34, crafted: true, desc: 'Burns. Takes about a third of a wild Kin\'s health. Needs a bow.' },
  target: { name: 'Target', block: B.TARGET, col: '#e04040', crafted: true, desc: 'A bullseye. Set a few up and shoot at them from a distance. Archery jobs ask for them.' },
  broth: { name: 'Warm Broth', col: '#d8903a', use: 'warm', desc: 'From Ysolde. Drink it and the cold cannot touch you for four minutes. Campfires warm you too.' },
  mapA: { name: 'Half a Map', col: '#c9a46a', keep: true, desc: 'Torn, with lines on it that mean nothing yet. Someone else has the other half.' },
  mapB: { name: 'Half a Map', col: '#b8945a', keep: true, desc: 'Torn, with lines on it that mean nothing yet. Someone else has the other half.' },
  ladder: { name: 'Ladder', block: B.LADDER, col: '#a07a44', crafted: true, desc: 'Place it against a wall and climb: ▲ or push forward to go up, hold ▼ to go down. Stack them for a shaft.' },
  chest: { name: 'Chest', block: B.CHEST, col: '#a0783c', crafted: true, desc: 'Place it and tap it: whatever you store inside stays there, safe, even if the wild beats you. Build as many as you like.' },
  kit_bridge: { name: 'Bridge kit', kit: 'bridge', col: '#b58d58', crafted: true, desc: 'A plank bridge with rails, from where you tap straight ahead until it meets ground, up to twelve blocks.' },
  claw: { name: 'Claw Band', kinGear: 'weapon', boost: { atk: 0.12 }, col: '#c9a84c', crafted: true, desc: 'Kin weapon: Attack +12%.' },
  fang: { name: 'Spark Fang', kinGear: 'weapon', boost: { atk: 0.08, spd: 0.08 }, col: '#ffe34a', crafted: true, desc: 'Kin weapon: Attack +8%, Speed +8%.' },
  voidfang: { name: 'Void Fang', kinGear: 'weapon', boost: { atk: 0.15, pow: 0.1 }, col: '#9a4de0', crafted: true, desc: 'Kin weapon: Attack +15%, Power +10%.' },
  vest: { name: 'Scale Vest', kinGear: 'armor', boost: { hp: 0.15 }, col: '#8fb08a', crafted: true, desc: 'Kin armour: Health +15%.' },
  plate: { name: 'Basalt Plate', kinGear: 'armor', boost: { hp: 0.1, atk: 0.05 }, col: '#45404a', crafted: true, desc: 'Kin armour: Health +10%, Attack +5%.' },
  mantle: { name: 'Void Mantle', kinGear: 'armor', boost: { hp: 0.2, pow: 0.08 }, col: '#5a3f8a', crafted: true, desc: 'Kin armour: Health +20%, Power +8%.' },
  windcharm: { name: 'Wind Charm', kinGear: 'charm', boost: { spd: 0.15, agi: 0.05 }, col: '#e9ecf6', crafted: true, desc: 'Kin charm: Speed +15%, Agility +5%.' },
  lens: { name: 'Focus Lens', kinGear: 'charm', boost: { pow: 0.15 }, col: '#cfe9f5', crafted: true, desc: 'Kin charm: Power +15%.' },
  emberheart: { name: 'Ember Heart', kinGear: 'charm', boost: { atk: 0.06, pow: 0.06, hp: 0.06 }, col: '#ff6a2a', crafted: true, desc: 'Kin charm: Attack, Power and Health +6%.' },
  // the Moon
  selenite: { name: 'Selenite', col: '#dff4ff', elem: 'Light', desc: 'Pale crystal from the Moon\'s rock. Glows a little. Light ingredient; melts with glass into selenite glass.' },
  tycho: { name: 'Tycho Ore', col: '#9fb4d0', elem: 'Stone', desc: 'Blue-grey metal from under the Moon\'s highlands. Harder than iron.' },
  starsalt: { name: 'Starsalt', col: '#5ef0e0', elem: 'Frost', desc: 'A teal crust from the crater floors. The aliens drink it.' },
  moonlamp: { name: 'Moonglow Lamp', block: B.MOONGLOW, col: '#b8ff6a', crafted: true, desc: 'The aliens\' light: a block that glows green-white. Works anywhere, air or none.' },
  selglass: { name: 'Selenite Glass', block: B.SELGLASS, col: '#dff4ff', crafted: true, desc: 'Glass with selenite melted through it: see-through, faintly bright, and the stuff of Moon Domes.' },
  kit_dome: { name: 'Moon Dome kit', kit: 'dome', col: '#7ad7ff', crafted: true, desc: 'Raises a dome of selenite glass over a land village you hold. Nothing gets in: no raiders, no tyrant, ever. Use it from the headman\'s ledger or tap the ground inside the village.' },
  lunarplate: { name: 'Lunar Plate', kinGear: 'armor', boost: { hp: 0.25, pow: 0.1 }, col: '#9fb4d0', crafted: true, desc: 'Kin armour of tycho: Health +25%, Power +10%.' },
  tychofang: { name: 'Tycho Fang', kinGear: 'weapon', boost: { atk: 0.22, spd: 0.06 }, col: '#9fb4d0', crafted: true, desc: 'Kin weapon: Attack +22%, Speed +6%.' },
  starcharm: { name: 'Starsalt Charm', kinGear: 'charm', boost: { hp: 0.08, atk: 0.08, pow: 0.08, spd: 0.08, agi: 0.08 }, col: '#5ef0e0', crafted: true, desc: 'Kin charm: everything +8%.' },
  // Halo
  amber: { name: 'Amber', col: '#e8b85a', elem: 'Flame', desc: 'Warm golden resin-stone from under Halo\'s dunes. Flame ingredient.' },
  sulfur: { name: 'Sulfur', col: '#e8d84a', elem: 'Spark', desc: 'Yellow crust from Halo\'s salt flats. Burns. Spark ingredient.' },
  ringshard: { name: 'Ring Shard', col: '#fff0c0', elem: 'Light', desc: 'A piece of Halo\'s ring, fallen from the sky. Light that you can hold.' },
  wings: { name: 'Halo Wings', col: '#fff0c0', gear: true, keep: true, desc: 'Wings of ring shard and amber. Jump in the air to open them: hold ▲ to climb, hold ▼ to come down, let go and you hang still. They fly where nothing else does: in caves, over the lava of the Core, on the airless Moon and Halo. Silent: wild Kin, warriors and camps do not notice you overhead. About a minute of flight, then land and let them rest.' },
  amberheart: { name: 'Amber Heart', kinGear: 'charm', boost: { pow: 0.18, hp: 0.06 }, col: '#e8b85a', crafted: true, desc: 'Kin charm: Power +18%, Health +6%.' },
  sulfurfang: { name: 'Sulfur Fang', kinGear: 'weapon', boost: { atk: 0.18, pow: 0.12 }, col: '#e8d84a', crafted: true, desc: 'Kin weapon: Attack +18%, Power +12%.' },
  ringplate: { name: 'Ring Plate', kinGear: 'armor', boost: { hp: 0.3, atk: 0.1 }, col: '#fff0c0', crafted: true, desc: 'Kin armour of ring shard: Health +30%, Attack +10%.' },
  // the sea floor, and treasure
  coral: { name: 'Coral', col: '#ff5a6a', elem: 'Tide', desc: 'Branches of coral from the sea floor. Tide ingredient; the sea people trade in it.' },
  pearl: { name: 'Pearl', col: '#fff6ff', elem: 'Light', desc: 'From the pearl coral deep in the reefs. Worth a lot to the right trader.' },
  coralcrown: { name: 'Coral Crown', kinGear: 'charm', boost: { pow: 0.1, agi: 0.1 }, col: '#ff5a6a', crafted: true, desc: 'Kin charm: Power +10%, Agility +10%.' },
  reeffins: { name: 'Reef Fins', col: '#4a7aff', gear: true, desc: 'You swim nearly twice as fast and your air lasts twice as long.' },
  gold: { name: 'Gold', col: '#ffd040', elem: 'Light', desc: 'Gold. The traders pay well, and it charms Kin.' },
  diamond: { name: 'Diamond', col: '#9ff6ff', elem: 'Frost', desc: 'The hardest, clearest thing there is. Makes the best fang and the best pick.' },
  diamondfang: { name: 'Diamond Fang', kinGear: 'weapon', boost: { atk: 0.3, spd: 0.05 }, col: '#9ff6ff', crafted: true, desc: 'Kin weapon: Attack +30%, Speed +5%.' },
  goldcharm: { name: 'Gold Charm', kinGear: 'charm', boost: { hp: 0.1, atk: 0.1, pow: 0.1, spd: 0.1, agi: 0.1 }, col: '#ffd040', crafted: true, desc: 'Kin charm: everything +10%.' },
  pick: { name: 'Diamond Pick', col: '#9ff6ff', gear: true, desc: 'You mine twice as fast, through anything.' },
  shovel: { name: 'Shovel', col: '#b08850', gear: true, keep: true, desc: 'From the village you freed. Digs grass, dirt, sand, gravel and snow. Without it your hands can only pick plants, berries and leaves.' },
  hatchet: { name: 'Hatchet', col: '#a07040', gear: true, keep: true, desc: 'From the village you freed. Chops logs and planks. An iron axe from Foreman Garrick cuts twice as fast.' },
  axe_iron: { name: 'Iron Axe', col: '#d0c8b8', gear: true, keep: true, desc: 'From Foreman Garrick, with the iron pick. Logs and planks come down twice as fast as with the hatchet.' },
  pick_stone: { name: 'Stone Pick', col: '#9a9a9a', gear: true, keep: true, desc: 'From Foreman Garrick. Stone gives way to it; copper, iron and ember ore slowly. Void, gold and diamond barely at all.' },
  pick_iron: { name: 'Iron Pick', col: '#d8d0c0', gear: true, keep: true, desc: 'From Foreman Garrick. Breaks everything on Earth, void crystal, gold and diamond included.' },
  berry: { name: 'Berries', col: '#c8334a', desc: 'Sweet and red. Tonics come from them, and bushes grow back.' },
  glowworm: { name: 'Glowworm', col: '#d8ff6a', elem: 'Light', desc: 'A fat little worm that glows in the grass at night. One worm and one wood make four torches.' },
  draught: { name: 'Sage\'s Draught', col: '#b07aff', use: 'tech', keep: false, desc: 'Cannot be made, only won. Give it to your lead Kin and it forgets its fourth move and learns any technique you choose, from any element.' },
  lariat: { name: 'Long Lariat', col: '#c9a56a', desc: 'Hattie Copper\'s last, left on a post for whoever read all eight boards. Wound into your Kin-Link, its lock ring is half as wide again. Made for the big ones.' },
  warmask: { name: 'War Mask', col: '#b0402c', use: 'wear', desc: 'A painted mask from an Indian camp. Tap it in your bag bar to put it on or take it off; it stays on while you hold anything else. While it is on no townsman will swear to your face: they will blame the Indians. The Indians know their own colours, and will know it was not them.' },
  bandana: { name: 'Bandit\'s Mask', col: '#2a2a30', use: 'wear', desc: 'A black neckerchief, worn up over the nose. Tap it in your bag bar to pull it up over your nose, and tap it again to take it off. It stays on while you hold a sword or anything else, and while it is on the towns blame the bandits for whatever you do. The bandits will want to know who is working their patch.' },
  ks_watch: { name: 'Odalys\'s Pocket Watch', col: '#e0b84a', keep: true, desc: 'Her father\'s. It gains a minute a year and nobody has had the heart to correct it. From The Stopped Clock.' },
  ks_letter: { name: 'The Unaddressed Envelope', col: '#efe6d0', keep: true, desc: '"To the one who waits where the three stones lean." Empty now. It went to somebody who walked. From A Letter for Nobody.' },
  ks_float: { name: 'Night Fisher\'s Float', col: '#d86a3a', keep: true, desc: 'Cork and a goose quill. It never once went under when there was nothing there. From The Night Fisher.' },
  seal: { name: 'Weaver\'s Seal', col: '#cfd8ff', desc: 'A knot of woven silver from under the last of the fourteen stones. A cartridge you seal holds a little longer while you carry it. Some people will know it on sight.' },
  corn: { name: 'Maize', col: '#f2c63a', use: 'player', desc: 'A cob from a town field, good raw and better roasted. Restores all your health.' },
  smokedhaunch: { name: 'Smoked Haunch', col: '#9a4a2a', use: 'treat', bond: 0.25, desc: 'Off the hook over a warlord\'s hearth. No shop sells anything like it. Give it to the Kin walking with you: it will never forget it.' },
  keepherbs: { name: 'Keep Herbs', col: '#6a9a4a', use: 'treat', bond: 0.12, heal: 0.5, desc: 'Dried in a warlord\'s kitchen. Give them to your Kin: they mend it a little and it thinks a great deal more of you.' },
  honeycake: { name: 'Honey Cake', col: '#e0a040', use: 'treat', bond: 0.18, desc: 'From a warlord\'s own table. Give it to your Kin.' },
  sunseed: { name: 'Sunflower Seeds', col: '#5a4632', use: 'treat', desc: 'A handful from a town field. Give them to the Kin walking with you: it will think more of you.' },
  wheat: { name: 'Wheat', col: '#e2c060', use: 'bake', desc: 'Three handfuls bake a loaf: hold it and tap, anywhere near a camp fire. Mr Crowe pays for it, and a scarecrow can be stuffed with it.' },
  stardust: { name: 'Stardust', col: '#ffe9a8', use: 'star', desc: 'Ladled from a catch bowl after a Starfall on the Moon. Shake it over your party: every Kin still standing is healed in full and learns a little.' },
  stormcell: { name: 'Storm Cell', col: '#cdb8ff', use: 'cell', desc: 'A jar of caught lightning off a Halo storm mast. Crack it over a worn ray gun and the gun is as good as new. With no gun to feed, it mends you instead.' },
  hub_reg: { name: 'Regulator', col: '#bcd0ff', keep: true, desc: 'One of the four hearts of the Starwell. Hask had it on his table as a paperweight. Seat it in its socket by the well.' },
  hub_coil: { name: 'Glide Coil', col: '#8ff0e0', keep: true, desc: 'One of the four hearts of the Starwell. The Glide crews hid it from the garrison and gave it to you. Seat it in its socket by the well.' },
  hub_key: { name: 'Signal Key', col: '#ffd45a', keep: true, desc: 'One of the four hearts of the Starwell. It was the top lamp of a Signal board all along. Seat it in its socket by the well.' },
  hub_dust: { name: 'Dust Heart', col: '#ffe9a8', keep: true, desc: 'One of the four hearts of the Starwell. Professor Finch blew it from four measures of Stardust. Seat it in its socket by the well.' },
  grapple: { name: 'Marisol\'s Grapple', col: '#9fd0ff', keep: true, desc: 'Four hooks on forty fathoms of line. Marisol has floated a lamp over each piece of the hull under the mare: drop this at a lamp, wait for the bite, and haul on the beat.' },
  collar: { name: 'Breather Collar', col: '#9fe8ff', keep: true, desc: 'Taken from Commander Hask. It sits on your collarbone and hums, and whatever is in the air stays out of you. With it you can breathe the dust on Halo.' },
  bread: { name: 'Bread', col: '#d9a65b', use: 'player', desc: 'Restores all your health.' },
  smoothie: { name: 'Smoothie', col: '#ff8fb8', use: 'party', desc: 'Every Kin recovers half its health.' },
  tonic_heal: { name: 'Heal Tonic', col: '#ff5f7a', use: 'kin', desc: 'One Kin recovers 60% of its health. Does not wake a fainted Kin.' },
  tonic_revive: { name: 'Revive Tonic', col: '#ffd0f0', use: 'kin', desc: 'Wakes a fainted Kin with half its health.' },
  tonic_vigor: { name: 'Vigor Tonic', col: '#5fd06a', use: 'kin', stat: 'hp', desc: 'Permanently raises one Kin\'s Health by 5% (up to +25%).' },
  tonic_might: { name: 'Might Tonic', col: '#ff8a3a', use: 'kin', stat: 'atk', desc: 'Permanently raises one Kin\'s Attack by 5% (up to +25%).' },
  tonic_swift: { name: 'Swift Tonic', col: '#ffe34a', use: 'kin', stat: 'spd', desc: 'Permanently raises one Kin\'s Speed by 5% (up to +25%).' },
  copper: { name: 'Copper', col: '#c98a4f', elem: 'Spark', desc: 'Copper ore. Spark ingredient.' },
  iron: { name: 'Iron', col: '#b5a79a', elem: 'Stone', desc: 'Iron ore. Stone ingredient.' },
  ember: { name: 'Ember Ore', col: '#ff6a2a', elem: 'Flame', desc: 'Warm glowing ore. Flame ingredient, fuels torches.' },
  void: { name: 'Void Crystal', col: '#9a4de0', elem: 'Void', desc: 'Deep crystal (below y 22). Void ingredient.' },
  torch: { name: 'Torch', block: B.TORCH, col: '#ffd36a', light: true, crafted: true, desc: 'Hold it to see in the dark, or place it.' },
  fusion: { name: 'Fusion Table', block: B.FUSION, col: '#7ad7ff', crafted: true, desc: 'Place it, then tap it to fuse Kin.' },
  ivy_tonic: { name: 'Pell\'s Tonic', col: '#9fe0a8', desc: 'A brown bottle with a cork, from Doctor Pell. It is for old Ivy at the end house.' },
  snare: { name: 'Cartridge', col: '#7fe0c0', snare: 0.40, desc: 'A blank cartridge for your Kin-Link, wound inside with hushweave. It does not hold a Kin by force: it quiets one, like a blanket over the eyes, and the Kin lives on its screen. A fresh, angry Kin shrugs it off, so tire it first.' },
  deepchart: { name: 'The Deep Chart', col: '#6a4a8a', keep: true, desc: 'An old miner\'s chart of the Core. It marks where to dig down to the twelfth Hold, out on the lava, and one older mark further on: the Heart, the Starmetal chamber where something enormous sleeps. Your compass follows it.' },
  painted_piece: { name: 'Indian Cloth', col: '#c96a3a', keep: true, desc: 'A strip of painted cloth from an Indian camp. One of the pieces of something. Somebody in a town might know what.' },
  painted_cloak: { name: 'Indian Cloak', col: '#c9643a', gear: true, keep: true, desc: 'Stitched by Zazu from a piece out of every Indian camp. Walk into a camp in broad daylight and nobody looks twice, for a few minutes. Take their hoard and try to leave, and someone will ask who you are.' },
  snare_sky: { name: 'Sky Cartridge', col: '#9fd8ff', snare: 0.55, desc: 'Wound loose, for the birds that never come down. Only locks from the air: off the glider or the back of a flier. Tap the bird as you pass.' },
  feather: { name: 'Sky Feather', col: '#e8f4ff', desc: 'Shed by the high flyers. Shoot one with the bow, or beat one, and feathers come down.' },
  snare2: { name: 'Void Cartridge', col: '#c07fe0', snare: 0.66, desc: 'A cartridge wound with hushweave laced with void thread. Quiets a far stronger will than the plain weave can.' },
  tidelung: { name: 'Tidal Lung', col: '#3fd4ff', gear: true, keep: true, desc: 'Atlantean. A band of living pearl worn at the throat: you breathe water as if it were air, for as long as you like. Does everything a Breathing Bulb does.' },
  raptormeat: { name: 'Raptor Meat', col: '#b8483c', keep: true, desc: 'Strips of dried meat from the tracker in the Lost World. A raptor chick will take one from you once a day. Three days of that and it follows you.' },
  raptorwhistle: { name: 'Bone Whistle', col: '#e8e2d0', keep: true, use: 'whistle', desc: 'Cut from a hollow bone. Blow it and your raptor comes from its pen, wherever you are. Blow it again and it goes home.' },
  loomkey_sea: { name: 'Sea Key', col: '#7fe0d8', keep: true, desc: 'A Weaver thing, long as your hand, brought up from the sea floor by the Abyssaurus and dropped at your feet. It hums near the water. It opens something at the Loom.' },
  abysstooth: { name: 'Abyssaurus Tooth', col: '#e8e2d0', keep: true, desc: 'As long as your forearm, and still sharp. The Tideforge in Atlantis wants one for the trident.' },
  bulb: { name: 'Breathing Bulb', col: '#9fd8ff', gear: true, desc: 'Breathe underwater for two minutes.' },
  stridersuit: { name: 'Strider Suit', col: '#c8823a', gear: true, desc: 'A caravan suit of braced leather and spring-steel ribs. Halo\'s air is thick and its pull drags; without this you trudge at a crawl and barely clear a step. In it you walk like you were born there. Anywhere lighter the springs have nothing to fight: on Earth you jump about a third higher and move a little quicker, on the Moon you bound. Sold at every Caravan Store on Halo.' },
  glider: { name: 'Glider', col: '#f0d090', gear: true, desc: 'Hold ▲ while falling to glide. Stick sideways turns, forward dives, back brakes. Pull back just before the ground to flare and land soft. On the Moon there is no air for it: it only lets you down slowly. On Halo the dust columns over the pans will lift you.' },
  lavasuit: { name: 'Lava Suit', col: '#ff9050', gear: true, desc: 'Keeps the heat of the Core off you. Without it the heat down there wears you down, the way the cold does on the peaks. It does not make lava safe: nothing does. Stay out of it.' },
  voidshard: { name: 'Void Shard', col: '#8a4ad8', gear: true, desc: 'A splinter of the Kinmaster\'s own table. Carry it and every Fusion Table you stand at takes dark materials: Void Crystal, Void Essence and Void Stones.' },
  frostcloak: { name: 'Frost Cloak', col: '#bfe3ff', gear: true, desc: 'Keeps the cold out. Without it, snowfields and mountain tops slow you, then freeze you.' },
  spacesuit: { name: 'Space Suit', col: '#e8f0ff', gear: true, desc: 'Air and warmth beyond the sky. Without it the Moon freezes you in moments.' },
  ship: { name: 'Starlark', col: '#c7fbff', gear: true, desc: 'Professor Finch\'s prototype, finished at Garrick\'s forge. Tap it on the surface to board; hold ▲ to climb, hold ▼ to go down. Climb above the clouds to leave the world.' },
};
for (const e of ELEMENTS) ITEMS['ess_' + e] = { name: e + ' Essence', col: ELEM_COLOR[e], elem: e, desc: 'Left behind by ' + e + ' Kin. Three of them and an iron make a ' + e + ' Stone.' };
for (const e of ELEMENTS) ITEMS['stone_' + e] = { name: e + ' Stone', col: ELEM_COLOR[e], crafted: true, desc: 'A fusion stone. A fusion recipe needs its two Kin and the right stone, together on the table. Make it at a Fusion Table from 3 ' + e + ' Essence and 1 iron; ' + e + ' Kin drop the Essence when you beat them.' };
for (const e of ELEMENTS) ITEMS['lure_' + e] = { name: e + ' Lure', col: ELEM_COLOR[e], use: 'self', lure: e, crafted: true, desc: 'Drink it and ' + e + ' Kin come to you for four minutes, twice as often and far more of them.' };
const HOTBAR_ORDER = ['torch', 'warmask', 'bandana', 'snare', 'snare2', 'snare_sky', 'bread', 'corn', 'sunseed', 'wheat', 'stardust', 'stormcell', 'smoothie', 'tonic_revive', 'tonic_heal', 'tonic_vigor', 'tonic_might', 'tonic_swift', 'wood', 'planks', 'glass', 'door', 'ladder', 'chest', 'ironwall', 'voidwall', 'kit_house', 'kit_bakery', 'kit_juice', 'kit_trader', 'kit_voodoo', 'kit_post', 'kit_wall', 'kit_wall_stone', 'kit_wall_iron', 'kit_bridge', 'kit_portal', 'kit_dome', 'rod', 'rod_iron', 'rod_void', 'tonic_hush', 'draught_calm', 'draught_sleep', 'moonlamp', 'selglass', 'stone', 'dirt', 'sand', 'gravel', 'snow', 'basalt', 'cloud', 'fusion', 'berry', 'glowworm', 'frond', 'copper', 'iron', 'ember', 'void', 'selenite', 'tycho', 'starsalt', 'amber', 'sulfur', 'ringshard', 'coral', 'pearl', 'gold', 'diamond', ...ELEMENTS.map(e => 'ess_' + e), 'bulb', 'glider', 'lavasuit'];

/* ---- v342: solid things that are not square (Dude, 24 Dec 2026: "anything that's supposed to be a solid, you can't walk through it ... just one of those, it makes the game look pretty shit").
   What stops you is blocks, and blocks are square. A wall drawn as a true circle over square blocks lets you stand most of a block inside it wherever the blocks fall short of the curve, and a post drawn two fingers thick
   over no block at all does not stop you in the least. A thing that is drawn round says so here, in its own measure, and the player is stopped at exactly what he sees:
     ring: { t: 'ring', x, z, r0, r1, y0, y1, gap(dx, dz) }   a wall round a middle, open wherever gap() says a gate is
     cyl:  { t: 'cyl', x, z, r, y0, y1 }                      a post, a drum, a pillar
     mesh: a model, or a shape the land's mesher drew, as its own triangles (see below)
   Kept per chunk so that asking costs nothing where there is none, and in a book of its own for each world. The rule and the tests that keep it are in FABLE-BRIEF.md, "What is drawn stops you". ---- */
const Solids = (() => { let stamp = 0; const books = new WeakMap(); /* one book of solid things per world: going to the Moon and back loses nothing, and nothing of the Moon's stops you on Earth */
  const book = (w, make) => { let k = books.get(w); if (!k && make) { k = { cells: new Map(), all: [], ids: new Set(), owned: new Map(), live: new Map(), frameNo: 0, ghosts: new Set(), ghostOwned: new Map() }; books.set(w, k); } return k || null; };
  const wd = (d) => U.mod(d + WORLD_W / 2, WORLD_W) - WORLD_W / 2, key = (cx, cz) => U.mod(cx, WORLD_W / CH) * 65536 + U.mod(cz, WORLD_W / CH);
  function reset(w) { if (w) books.delete(w); }
  const span = (s, f) => { const R = (s.t === 'ring' ? s.r1 : s.r) + 1; for (let cx = Math.floor((s.x - R) / CH); cx <= Math.floor((s.x + R) / CH); cx++) for (let cz = Math.floor((s.z - R) / CH); cz <= Math.floor((s.z + R) / CH); cz++) f(key(cx, cz)); };
  let owner = null; /* while the land's mesher is building a chunk, what it says here belongs to that chunk, and is taken back when the chunk is built again (a boulder mined away must not go on stopping you) */
  function add(w, s, forGood) { if (!w) return; const k = book(w, true); if (s.id) { if (k.ids.has(s.id)) return; k.ids.add(s.id); } k.all.push(s); span(s, (c) => { let L = k.cells.get(c); if (!L) k.cells.set(c, L = []); L.push(s); }); if (owner != null && !forGood) { let O = k.owned.get(owner); if (!O) k.owned.set(owner, O = []); O.push(s); } } /* forGood: said by somebody who will not say it again (the Starwell's wall), whoever happens to be building at the time */
  function remove(w, s) { const k = book(w); if (!k) return; if (s.id) k.ids.delete(s.id); const i = k.all.indexOf(s); if (i >= 0) k.all.splice(i, 1); span(s, (c) => { const L = k.cells.get(c); if (!L) return; const j = L.indexOf(s); if (j >= 0) L.splice(j, 1); if (!L.length) k.cells.delete(c); }); }
  function drop(w, pre) { const k = book(w); if (!k) return; for (const s of k.all.filter(q => q.id && String(q.id).startsWith(pre))) remove(w, s); }
  function chunkBegin(w, id) { const k = book(w); owner = id; if (!k) return; { const Gs = k.ghostOwned.get(id); if (Gs) { k.ghostOwned.delete(id); for (const g of Gs) k.ghosts.delete(g); } } const O = k.owned.get(id); if (!O) return; k.owned.delete(id); for (const s of O) remove(w, s); }
  /* v343: ghosts. Under a hut's clay skin or a pod's glass there is a stepped shell of blocks that nobody ever sees. The light, the camera and the people's paths still want it there; you are stopped by the skin now (a model, above),
     so the shell must not stop you as well: it stuck out past the skin in ledges you could stand on in mid air, and it made a doorway you could see two and a half blocks wide into a slot one block wide.
     A ghost is a block the body takes no notice of. The mesher says which, as it passes them over */
  const gkey = (x, y, z) => (U.mod(x, WORLD_W) * WORLD_W + U.mod(z, WORLD_W)) * 256 + y;
  function ghost(w, x, y, z) { const k = book(w, true), g = gkey(x, y, z); if (k.ghosts.has(g)) return; k.ghosts.add(g); if (owner != null) { let O = k.ghostOwned.get(owner); if (!O) k.ghostOwned.set(owner, O = []); O.push(g); } }
  function isGhost(w, x, y, z) { const k = books.get(w); return !!k && k.ghosts.size > 0 && !api.off && !mute && k.ghosts.has(gkey(x, y, z)); }
  function chunkEnd() { owner = null; }
  /* ---- a model, stopped at its own faces. Everything drawn as a model and not as land (a goblet as big as a house, a ship, a signal, the cradle of the Starwell) is triangles, and the body is a box:
     the question "is the box touching a triangle" has an exact answer (Akenine-Moller's separating axes), so nothing is rounded off to blocks and nobody has to say by hand how big each thing is. ---- */
  const sep = (ux, uy, uz, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) => { const pa = ax * ux + ay * uy + az * uz, pb = bx * ux + by * uy + bz * uz, pq = qx * ux + qy * uy + qz * uz, r = hx * Math.abs(ux) + hy * Math.abs(uy) + hz * Math.abs(uz); return (pa > r && pb > r && pq > r) || (pa < -r && pb < -r && pq < -r); };
  function triBox(cx, cy, cz, hx, hy, hz, T, i) { const ax = T[i] - cx, ay = T[i + 1] - cy, az = T[i + 2] - cz, bx = T[i + 3] - cx, by = T[i + 4] - cy, bz = T[i + 5] - cz, qx = T[i + 6] - cx, qy = T[i + 7] - cy, qz = T[i + 8] - cz;
    if ((ax > hx && bx > hx && qx > hx) || (ax < -hx && bx < -hx && qx < -hx) || (ay > hy && by > hy && qy > hy) || (ay < -hy && by < -hy && qy < -hy) || (az > hz && bz > hz && qz > hz) || (az < -hz && bz < -hz && qz < -hz)) return false;
    const e0x = bx - ax, e0y = by - ay, e0z = bz - az, e1x = qx - bx, e1y = qy - by, e1z = qz - bz, e2x = ax - qx, e2y = ay - qy, e2z = az - qz;
    if (sep(0, -e0z, e0y, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) || sep(e0z, 0, -e0x, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) || sep(-e0y, e0x, 0, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz)) return false;
    if (sep(0, -e1z, e1y, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) || sep(e1z, 0, -e1x, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) || sep(-e1y, e1x, 0, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz)) return false;
    if (sep(0, -e2z, e2y, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) || sep(e2z, 0, -e2x, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz) || sep(-e2y, e2x, 0, ax, ay, az, bx, by, bz, qx, qy, qz, hx, hy, hz)) return false;
    const nx = e0y * e1z - e0z * e1y, ny = e0z * e1x - e0x * e1z, nz = e0x * e1y - e0y * e1x; return Math.abs(nx * ax + ny * ay + nz * az) <= hx * Math.abs(nx) + hy * Math.abs(ny) + hz * Math.abs(nz); }
  /* one model stood in the world: its triangles turned and sized as it is drawn, measured from where it stands, and sorted into one-block squares so that asking looks at a handful of them */
  function stand(geo, e, y) { const n = geo.n, src = geo.tri, sc = e.scale || 1, yaw = e.yaw || 0, c = Math.cos(yaw) * sc, sn = Math.sin(yaw) * sc, T = new Float32Array(n * 9);
    for (let i = 0; i < n * 9; i += 3) { const x = src[i], z = src[i + 2]; T[i] = c * x + sn * z; T[i + 1] = src[i + 1] * sc; T[i + 2] = -sn * x + c * z; } return index(T, n, e.x, y, e.z, e.mesh.key); }
  function index(T, n, x, y, z, name) { const tmin = new Float32Array(n), tmax = new Float32Array(n), flat = new Uint8Array(n), grid = new Map(), big = [], bb = []; let R = 0, lo = 1e9, hi = -1e9;
    for (let t = 0; t < n; t++) { const i = t * 9, x0 = Math.min(T[i], T[i + 3], T[i + 6]), x1 = Math.max(T[i], T[i + 3], T[i + 6]), y0 = Math.min(T[i + 1], T[i + 4], T[i + 7]), y1 = Math.max(T[i + 1], T[i + 4], T[i + 7]), z0 = Math.min(T[i + 2], T[i + 5], T[i + 8]), z1 = Math.max(T[i + 2], T[i + 5], T[i + 8]);
      tmin[t] = y0; tmax[t] = y1; if (y0 < lo) lo = y0; if (y1 > hi) hi = y1; R = Math.max(R, Math.abs(x0), Math.abs(x1), Math.abs(z0), Math.abs(z1)); { const ax = T[i + 3] - T[i], ay = T[i + 4] - T[i + 1], az = T[i + 5] - T[i + 2], bx = T[i + 6] - T[i], by = T[i + 7] - T[i + 1], bz = T[i + 8] - T[i + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; flat[t] = Math.abs(ny) >= 0.5 * Math.hypot(nx, ny, nz) ? 1 : 0; } /* a face you could stand on */ const cx0 = Math.floor(x0), cx1 = Math.floor(x1), cz0 = Math.floor(z0), cz1 = Math.floor(z1);
      if ((cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 48) { big.push(t); bb.push(x0, x1, z0, z1); continue; } /* a long thin one (a stay, a spoke) would be written into hundreds of squares: kept on a short list of its own */
      for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) { const k = (cx + 4096) * 8192 + cz + 4096; let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(t); } }
    return { t: 'mesh', x, z, y, dy: 0, r: R, R, ly0: lo, ly1: hi, tri: T, tmin, tmax, flat, grid, big, bb, mark: new Uint32Array(n), n, key: name }; }
  /* something the land's own mesher drew that is not a block (the sand drifted up against a Halo hut): its triangles, measured from (x, y, z). Said once per thing; said again, nothing happens */
  function addTris(w, id, x, y, z, tris) { if (!w || !tris || tris.length < 9) return; const k = book(w, true); if (k.ids.has(id)) return; const T = new Float32Array(tris.length); let n = 0;
    for (let i = 0; i + 8 < tris.length; i += 9) { const ux = tris[i + 3] - tris[i], uy = tris[i + 4] - tris[i + 1], uz = tris[i + 5] - tris[i + 2], vx = tris[i + 6] - tris[i], vy = tris[i + 7] - tris[i + 1], vz = tris[i + 8] - tris[i + 2]; if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-5) continue; /* a sliver with no area would answer for its whole box */ for (let j = 0; j < 9; j++) T[n++] = tris[i + j]; }
    if (!n) return; const s = index(T.slice(0, n), n / 9, x, y, z, id); s.id = id; add(w, s); return s; }
  let hitTick = 0, hitS = null; const hitN = [0, 1, 0]; /* the face that answered last: which way it leans decides whether you can stand on it */
  function faceUp(T, i) { const e0x = T[i + 3] - T[i], e0y = T[i + 4] - T[i + 1], e0z = T[i + 5] - T[i + 2], e1x = T[i + 6] - T[i], e1y = T[i + 7] - T[i + 1], e1z = T[i + 8] - T[i + 2], nx = e0y * e1z - e0z * e1y, ny = e0z * e1x - e0x * e1z, nz = e0x * e1y - e0y * e1x, l = Math.hypot(nx, ny, nz) || 1; hitN[0] = nx / l; hitN[1] = ny / l; hitN[2] = nz / l; return Math.abs(ny) / l; }
  function meshHit(s, dx, dz, by0, by1, hw, minUp) { if (by1 <= s.ly0 || by0 >= s.ly1) return false; const T = s.tri, mk = s.mark, cy = (by0 + by1) / 2, hy = (by1 - by0) / 2; if (++stamp > 4e9) { stamp = 1; } const st = stamp;
    for (let cx = Math.floor(dx - hw); cx <= Math.floor(dx + hw); cx++) for (let cz = Math.floor(dz - hw); cz <= Math.floor(dz + hw); cz++) { const L = s.grid.get((cx + 4096) * 8192 + cz + 4096); if (!L) continue;
      for (let j = 0; j < L.length; j++) { const t = L[j]; if (mk[t] === st) continue; mk[t] = st; if (s.tmax[t] <= by0 || s.tmin[t] >= by1) continue; if (triBox(dx, cy, dz, hw, hy, hw, T, t * 9)) { const up = faceUp(T, t * 9); if (minUp && up < minUp) continue; /* turned to point from the face to the body */ if (hitN[0] * (dx - T[t * 9]) + hitN[1] * (cy - T[t * 9 + 1]) + hitN[2] * (dz - T[t * 9 + 2]) < 0) { hitN[0] = -hitN[0]; hitN[1] = -hitN[1]; hitN[2] = -hitN[2]; } hitTick++; return true; } } }
    for (let j = 0; j < s.big.length; j++) { const t = s.big[j]; if (s.tmax[t] <= by0 || s.tmin[t] >= by1 || s.bb[j * 4] > dx + hw || s.bb[j * 4 + 1] < dx - hw || s.bb[j * 4 + 2] > dz + hw || s.bb[j * 4 + 3] < dz - hw) continue; if (triBox(dx, cy, dz, hw, hy, hw, T, t * 9)) { const up = faceUp(T, t * 9); if (minUp && up < minUp) continue; if (hitN[0] * (dx - T[t * 9]) + hitN[1] * (cy - T[t * 9 + 1]) + hitN[2] * (dz - T[t * 9 + 2]) < 0) { hitN[0] = -hitN[0]; hitN[1] = -hitN[1]; hitN[2] = -hitN[2]; } hitTick++; return true; } }
    return false; }
  /* does a body hw wide and H tall, feet at (x, y, z), touch one of them? Returns the thing, or null. lo: how much of the foot of the body does not count (see FOOTSKIN) */
  let mute = 0; /* tests only: 1 leaves the models out, 2 leaves everything here out, to ask what the world was like without */
  function at(w, x, y, z, hw, H, lo, minUp) { const k = books.get(w); if (!k || !k.all.length || mute > 1 || api.off) return null; /* minUp: only faces you could stand on (0.5: no steeper than sixty degrees), and only models */ const L = k.cells.get(key(Math.floor(x / CH), Math.floor(z / CH))); if (!L) return null; lo = lo || 0;
    for (const s of L) {
      if (s.t === 'pad') { /* v357: a landing, a raft or a swinging bridge of the Tangle: a flat top at any angle and height, a disc (pr) or a straight deck (len along (ux, uz), hw either side), that can be anywhere inside its bound (x, z, r) */ if (minUp || y + H <= s.top - s.th || y + lo >= s.top) continue; const px = wd(x - s.px), pz = wd(z - s.pz);
        if (s.len) { const t = px * s.ux + pz * s.uz; if (t < -hw || t > s.len + hw || Math.abs(pz * s.ux - px * s.uz) >= s.hw + hw) continue; } else if (!(Math.hypot(Math.max(0, Math.abs(px) - hw), Math.max(0, Math.abs(pz) - hw)) < s.pr)) continue; return s; }
      const dx = wd(x - s.x), dz = wd(z - s.z);
      if (s.t === 'mesh') { if (mute || Math.abs(dx) > s.R + hw || Math.abs(dz) > s.R + hw) continue; const b = s.y + s.dy; if (meshHit(s, dx, dz, y + lo - b, y + H - b, hw, minUp)) { hitS = s; return s; } continue; }
      if (minUp) continue;
      if (y + H <= s.y0 || y + lo >= s.y1) continue; const ax = Math.abs(dx), az = Math.abs(dz), dmin = Math.hypot(Math.max(0, ax - hw), Math.max(0, az - hw));
      if (s.t === 'ring') { if (dmin >= s.r1 || Math.hypot(ax + hw, az + hw) <= s.r0) continue; if (s.gap && s.gap(dx, dz)) continue; return s; } else if (dmin < s.r) return s; }
    return null; }
  /* the highest top of a model at (x, z) between y0 and y1, or null: where a creature that does not ask before it walks (a wild Kin, your own at heel) should put its feet, so that it stands on the drift, the plate, the deck
     that you stand on and not up to its belly in it. Only faces that could be stood on count */
  function topAt(w, x, y0, y1, z) { const k = books.get(w); if (!k || !k.all.length || mute || api.off) return null; const L = k.cells.get(key(Math.floor(x / CH), Math.floor(z / CH))); if (!L) return null; let best = null;
    for (const s of L) { if (s.t !== 'mesh') continue; const dx = wd(x - s.x), dz = wd(z - s.z); if (Math.abs(dx) > s.R || Math.abs(dz) > s.R) continue; const b = s.y + s.dy, a0 = y0 - b, a1 = y1 - b; if (a1 <= s.ly0 || a0 >= s.ly1) continue; const T = s.tri;
      const one = (t) => { if (!s.flat[t] || s.tmax[t] < a0 || s.tmin[t] > a1) return; const i = t * 9, x0 = T[i], z0 = T[i + 2], x1 = T[i + 3], z1 = T[i + 5], x2 = T[i + 6], z2 = T[i + 8], d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2); if (Math.abs(d) < 1e-9) return; const u = ((z1 - z2) * (dx - x2) + (x2 - x1) * (dz - z2)) / d, v = ((z2 - z0) * (dx - x2) + (x0 - x2) * (dz - z2)) / d, q = 1 - u - v; if (u < -0.001 || v < -0.001 || q < -0.001) return; const yy = u * T[i + 1] + v * T[i + 4] + q * T[i + 7]; if (yy >= a0 && yy <= a1 && (best == null || yy + b > best)) best = yy + b; };
      const G2 = s.grid.get((Math.floor(dx) + 4096) * 8192 + Math.floor(dz) + 4096); if (G2) for (let j = 0; j < G2.length; j++) one(G2[j]); for (let j = 0; j < s.big.length; j++) one(s.big[j]); }
    return best; }
  /* every frame the game says what it is drawing. A model that is a thing and not a creature (isStatue, or solid: true), that has stood in one place for a third of a second, is stood here too;
     one that has moved on, or is no longer drawn, is taken away again. So a train is solid at the platform and not while it runs, and nothing has to be registered by whoever draws it. */
  function frame(w, ents, now) { if (!w || typeof R === 'undefined' || !R.meshSolid) return; const k = book(w, true), live = k.live; k.frameNo++; let built = 0;
    for (const e of ents) { if (!e || !e.mesh || !e.mesh.fn || e.M || e.soft || e.mesh.soft || !(e.isStatue || e.solid) || e.isFx || (e.alpha != null && e.alpha < 0.6)) continue;
      const id = e.mesh.key + '|' + Math.round(e.x * 4) + '|' + Math.round(e.z * 4) + '|' + Math.round((e.yaw || 0) * 40) + '|' + Math.round((e.scale || 1) * 100), y = e.y + (e.hover || 0); let rec = live.get(id);
      if (!rec) live.set(id, rec = { t0: now, n: 0, f: k.frameNo, s: null, y }); rec.f = k.frameNo; rec.n++;
      if (rec.s) rec.s.dy = y - rec.s.y;
      else if (rec.s === null && rec.n >= 3 && now - rec.t0 > 330 && built < 1) { if (Math.abs(y - rec.y) > 0.6) { rec.y = y; rec.t0 = now; rec.n = 0; continue; } /* still coming down, or going up */
        const geo = R.meshSolid(e.mesh); built++; if (!geo || !geo.n) { rec.s = false; continue; } rec.s = stand(geo, e, y); add(w, rec.s, true); } }
    for (const [id, rec] of live) if (k.frameNo - rec.f > 2) { if (rec.s) remove(w, rec.s); live.delete(id); } }
  /* how many of eight ways he could take a step from (x, y, z), and whether a thing from this book is what bars any of the others */
  function ways(w, p, x, y, z) { let free = 0, mine = false; for (let i = 0; i < 8; i++) { const a = i * 0.7854, nx = x + Math.cos(a) * 0.4, nz = z + Math.sin(a) * 0.4; if (!p.collides(nx, y, nz) || !p.collides(nx, y + 0.6, nz)) free++; else if (at(w, nx, y, nz, p.W, p.H, FOOTSKIN)) mine = true; } return { free, mine }; }
  /* shut in: he cannot take a step in any direction, and it is a model that shuts him in (the inside of a hollow stem, a crate, the foot of a mast). A pit of blocks is not this: he can dig or jump */
  function boxed(w, p) { if (api.off || !books.get(w)) return false; const q = ways(w, p, p.x, p.y, p.z); return q.free === 0 && q.mine; }
  /* somebody who finds himself inside one (an old save, a jump that set him down there, a train that drew up where he stood) is stood clear of it, not left unable to move:
     up on to it if it is no more than a step high, otherwise out to the nearest clear ground beside it. shutIn: he is not touching anything, he is walled in by it (boxed, above): out to the nearest ground with room to walk */
  function eject(w, p, shutIn) { const s = shutIn ? null : at(w, p.x, p.y, p.z, p.W, p.H, FOOTSKIN); if (!s && !shutIn) return false;
    if (s && s.t === 'pad') { /* v357: inside a landing, a raft or a swinging bridge (it came at him, or he jumped into its side): on to its top if that is within a stride, else out under it */ if (s.top - p.y <= 0.8 && !p.collides(p.x, s.top + 0.002, p.z)) { p.y = s.top + 0.002; if (p.vy < 0) p.vy = 0; return true; } const dn = s.top - s.th - p.H - 0.02; if (!p.collides(p.x, dn, p.z)) { p.y = dn; return true; } return false; }
    if (s && s.t !== 'mesh') { const dx = wd(p.x - s.x), dz = wd(p.z - s.z), d = Math.hypot(dx, dz) || 0.001, ux = dx / d, uz = dz / d, pad = p.W * 1.45 + 0.06; const to = s.t === 'ring' ? (d - s.r0 < s.r1 - d ? s.r0 - pad : s.r1 + pad) : s.r + pad; const nx = s.x + ux * to, nz = s.z + uz * to; if (!p.collides(nx, p.y, nz)) { p.x = nx; p.z = nz; return true; } }
    if (!shutIn) for (const up of [0.2, 0.4, 0.6]) if (!p.collides(p.x, p.y + up, p.z)) { p.y += up; p.vy = 0; return true; }
    for (let r = shutIn ? 0.6 : 0.2; r <= 14; r += 0.2) for (let i = 0; i < 16; i++) { const a = i * 0.3927 + r * 1.7, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; for (const up of shutIn ? [0, -0.5, -1, -1.5, -2, 0.5, 1.05] : [0, 0.3, 0.6, 1.05]) { if (p.collides(x, p.y + up, z) || !p.collides(x, p.y + up - 1.3, z)) continue; if (shutIn && ways(w, p, x, p.y + up, z).free < 3) continue; /* out, not into the next cupboard */ p.x = x; p.z = z; p.y += up; p.vy = 0; return true; } }
    return false; }
  /* v351: for anybody who walks and is not him (camp folk, a traveller on the road, a man in a fight): would this step put them inside a thing from the book, when they are outside one now? Somebody already in one is let walk, or they would never get out */
  function bars(w, x0, y0, z0, x1, y1, z1, hw, H) { if (api.off) return false; hw = hw || 0.28; H = H || 1.6; return !!at(w, x1, y1, z1, hw, H, 0.3) && !at(w, x0, y0, z0, hw, H, 0.3); }
  const api = { off: false /* the menu's "Solid models" switch: everything in the book is let through, as before v342 */, get hitTick() { return hitTick; }, get hitS() { return hitS; }, hitN, add, addTris, remove, drop, chunkBegin, chunkEnd, ghost, isGhost, at, bars, topAt, eject, boxed, reset, frame, triBox, get count() { const k = typeof G !== 'undefined' && G.world ? books.get(G.world) : null; return k ? k.all.length : 0; }, get _all() { const k = typeof G !== 'undefined' && G.world ? books.get(G.world) : null; return k ? k.all : []; }, _mute: (n) => { mute = n | 0; } };
  return api;
})();
/* how much of the foot of the body is let through a model: a ring let into a deck, a plate a finger thick, the lip of a step are walked over, not walked into */
const FOOTSKIN = 0.12;
/* a lamp post or a fingerpost stands in the middle of its block and is a hand wide: it stops you as that, not as a block and not as nothing */
const POSTS = new Set([B.LAMP, B.SIGNPOST]);
class Player {
  constructor(world) {
    this.world = world;
    this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0;
    this.yaw = 0; this.pitch = 0;
    this.onGround = false; this.inWater = false; this.inLava = false; this.underwater = false; this.gliding = false;
    this.hp = 10; this.maxHp = 10; this.breath = 1; this.hurtFlash = 0;
    this.inv = new Map(); this.objects = []; this.gearPower = {}; this.sel = 0; this.sneak = false; this.autoJump = false;
    this.mineTarget = null; this.mineProgress = 0; this.fallStart = null;
    this.W = 0.3; this.H = 1.8; this.EYE = 1.62;
    this.mount = null; this.flying = false; this.gravity = 1; this.frozen = false; this.lavaTick = 0; this.speedMul = 1; this.mineMul = 1; this.breathMul = 1; this.jumpMul = 1; this.lavaMul = 1; this.autoJumpTrait = false; this.senseMul = 1;
  }
  // ---- inventory ----
  add(item, n = 1) { this.inv.set(item, (this.inv.get(item) || 0) + n); }
  count(item) { return this.inv.get(item) || 0; }
  has(item, n = 1) { return this.count(item) >= n; }
  take(item, n = 1) { const c = this.count(item); if (c < n) return false; if (c - n <= 0) this.inv.delete(item); else this.inv.set(item, c - n); return true; }
  hotbar() { return HOTBAR_ORDER.filter(k => this.count(k) > 0 && !ITEMS[k].gear).concat(this.objects.map(o => 'obj:' + o.id)); }
  // display info for an inventory key (plain item or unique object)
  itemInfo(key) {
    if (key && key.startsWith('obj:')) { const o = this.objects.find(x => 'obj:' + x.id === key); return o ? { name: o.name, col: o.col, block: B.STATUE, obj: o, desc: o.desc } : { name: '?', col: '#888' }; }
    return ITEMS[key];
  }
  countKey(key) { return key && key.startsWith('obj:') ? 1 : this.count(key); }
  selected() { const hb = this.hotbar(); if (!hb.length) return null; this.sel = U.clamp(this.sel, 0, hb.length - 1); return hb[this.sel]; }
  holdingTorch() { return this.selected() === 'torch'; }

  gearMul(item) { const g = this.gearPower[item]; return g ? g.power : 1; }
  // ---- physics ----
  solidAt(x, y, z) { return isSolid(this.world.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))); }
  collidesBlocks(x, y, z) { /* the blocks alone (and the narrow posts): what stopped him before anything drawn as a model did */
    const w = this.W;
    for (let bx = Math.floor(x - w); bx <= Math.floor(x + w); bx++)
      for (let bz = Math.floor(z - w); bz <= Math.floor(z + w); bz++)
        for (let by = Math.floor(y); by <= Math.floor(y + this.H - 0.001); by++)
          { const id = this.world.getBlock(bx, by, bz); if (isSolid(id) && !Solids.isGhost(this.world, bx, by, bz)) return true; if (POSTS.has(id) && Math.abs(x - bx - 0.5) < w + 0.11 && Math.abs(z - bz - 0.5) < w + 0.11 && !(id === B.LAMP && isSolid(this.world.getBlock(bx, by + 1, bz)) && !isSolid(this.world.getBlock(bx, by - 1, bz)))) return true; /* (a lantern hung from a beam is over your head: walk under it) */ }
    return false;
  }
  collides(x, y, z, skin) { return this.collidesBlocks(x, y, z) || !!Solids.at(this.world, x, y, z, this.W, this.H, skin == null ? FOOTSKIN : skin); }
  blockInBody(id) {
    const w = this.W;
    for (let bx = Math.floor(this.x - w); bx <= Math.floor(this.x + w); bx++)
      for (let bz = Math.floor(this.z - w); bz <= Math.floor(this.z + w); bz++)
        for (let by = Math.floor(this.y); by <= Math.floor(this.y + this.H - 0.001); by++)
          if (this.world.getBlock(bx, by, bz) === id) return true;
    return false;
  }
  moveAxis(axis, amt) {
    const step = 0.08;
    let remaining = amt;
    while (Math.abs(remaining) > 1e-6) {
      const d = Math.abs(remaining) > step ? Math.sign(remaining) * step : remaining;
      const nx = this.x + (axis === 0 ? d : 0), ny = this.y + (axis === 1 ? d : 0), nz = this.z + (axis === 2 ? d : 0);
      const tk = Solids.hitTick;
      if (this.collides(nx, ny, nz, axis === 1 && d < 0 ? 0 : FOOTSKIN)) { /* coming down, the whole foot counts: you land on a thing, not a finger into it */
        if (axis === 1 && d < 0 && Solids.hitTick !== tk && Math.abs(Solids.hitN[1]) < (Solids.hitS && Solids.hitS.noStep ? 0.82 : 0.5)) { /* (v343: on a roof, a sail or the skin of a dome he keeps his feet only where it is nearly level, thirty-five degrees or less: on the shoulder of a hut he slides off) */ /* ...unless what caught you is the side of something (a leaning pylon, the flank of a hull): nobody stands on a wall. You slip down it */
          const hl = Math.hypot(Solids.hitN[0], Solids.hitN[2]) || 1, hx = Solids.hitN[0] / hl, hz = Solids.hitN[2] / hl; let slid = false;
          for (const sl of [0.03, 0.06, 0.1]) if (!this.collides(nx + hx * sl, ny, nz + hz * sl, 0)) { this.x = nx + hx * sl; this.y = ny; this.z = nz + hz * sl; remaining -= d; slid = true; break; }
          if (slid) continue; }
        return true; }
      this.x = nx; this.y = ny; this.z = nz; remaining -= d;
    }
    return false;
  }
  update(dt, input) {
    if (this.frozen) return;
    const w = this.world; Solids.eject(w, this);
    if (this.flying) { this.updateFlight(dt, input); return; }
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    const feet = w.getBlock(Math.floor(this.x), Math.floor(this.y + 0.3), Math.floor(this.z));
    const eye = w.getBlock(Math.floor(this.x), Math.floor(this.y + this.EYE), Math.floor(this.z));
    this.inWater = this.blockInBody(B.WATER) || this.blockInBody(B.BRINE);
    this.inLava = this.blockInBody(B.LAVA);
    this.inBrine = this.blockInBody(B.BRINE);
    this.underwater = eye === B.WATER || eye === B.BRINE;
    const inFluid = this.inWater || this.inLava;
    /* v352 (Dude, 25 Dec: "the glider ... shouldn't open underwater ... you just do a double jump and you got the glider"). It never opened under the water, but swimming at the top with jump held he bobs a hand's breadth clear
       and falls back, and each time the wing flicked open: three times in ten seconds, all of them at the water. A wing (or the Halo wings) opens only when he has been out of the water the best part of a second, or has three clear blocks under him */
    this.wetT = inFluid ? 0 : (this.wetT == null ? 9 : this.wetT + dt);
    const dryAir = () => { if (this.wetT > 0.9) return true; const bx = Math.floor(this.x), bz = Math.floor(this.z), y0 = Math.floor(this.y - 0.05); for (let k = 0; k <= 3; k++) { const b = this.world.getBlock(bx, y0 - k, bz); if (b === B.WATER || b === B.BRINE || b === B.LAVA) return false; if (isSolid(b)) return true; } return true; };
    // movement intent
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fwd = [-sy, -cy], right = [cy, -sy];
    let mx = fwd[0] * input.mz + right[0] * input.mx, mz = fwd[1] * input.mz + right[1] * input.mx;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    this.sneak = !!input.sneak;
    let speed = (this.sneak ? 1.7 : 4.4) * this.speedMul * (typeof G !== 'undefined' && G.buffMul ? G.buffMul('speed') : 1) * (1 - 0.55 * (this.chill || 0));
    if (this.inLava) speed = 1.2; else if (this.inWater) speed = 2.6 * (this.has('reeffins') ? 1.8 : 1);
    const mountShape = this.mount ? (this.mountMode || 'land') : null; // 'land' | 'water' | 'air'
    const ride = this.mount ? 1 + 0.3 * (this.mount.trust || 0) : 1; // trust: two hours under you to full stride; it fades if you leave it alone
    if (mountShape === 'land' && !inFluid) speed *= (this.mount.sp.fast ? 3.2 : 1.8) * ride * (typeof Rare !== 'undefined' ? Rare.rideMul() : 1);
    else if (mountShape === 'water' && this.inWater) speed = ((this.mount.sp.sail || this.mount.sp.gill) ? 13 : 6.5) * ride; /* a sailfin runs at twice a river-fish's pace */
    else if (mountShape === 'air' && !inFluid) speed *= 1.3;
    if (this.blocking && typeof Combat !== 'undefined') { const sh = Combat.shield(); if (sh) speed *= sh.slow; }
    // gliding
    const wasGliding = this.gliding && !this.wingsOn;
    this.gliding = false;
    const birdFly = mountShape === 'air' && (this.mount.level >= 20 || this.mount.tamed);
    // Halo Wings: a jump in the air opens them, and then you fly like a bird mount
    // about a minute of flight, then they need to rest: they recharge on the ground, twice as fast as they drain
    if (this.wingE == null) this.wingE = 60;
    if (this.has('wings') && !inFluid && !this.onGround && !mountShape && input.jumpPressed && !this.wingsOn && this.vy < 2 && dryAir()) { if (this.wingE > 3) this.wingsOn = true; else if (typeof UI !== 'undefined') UI.toast('Your wings are spent. Land and let them rest.'); }
    if (this.wingsOn) { this.wingE -= dt; if (this.wingE <= 10 && this.wingE + dt > 10 && typeof UI !== 'undefined') UI.toast('Ten seconds of wing left. Find somewhere to land.', 'bad'); if (this.wingE <= 0) { this.wingE = 0; this.wingsOn = false; if (typeof UI !== 'undefined') UI.toast('Your wings fold. You drop.', 'bad'); } }
    else if (this.onGround) this.wingE = Math.min(60, this.wingE + dt * 2);
    if (this.onGround || inFluid || mountShape) this.wingsOn = false;
    if (!inFluid && !this.onGround && (birdFly || this.wingsOn)) {
      // a flying mount: jump climbs, sneak descends, neither hovers; the stick steers in every direction and landing is soft
      this.gliding = true; this.fallStart = null;
      const ty = input.jump ? 3.2 : input.sneak ? -3.6 : this.wingsOn ? 0 : -0.5; // wings hang still in the air; a bird drifts down
      this.vy += (ty - this.vy) * Math.min(1, 6 * dt);
      const accel = 8; this.vx += (mx * speed - this.vx) * Math.min(1, accel * dt); this.vz += (mz * speed - this.vz) * Math.min(1, accel * dt);
    }
    else if (!inFluid && !this.onGround && (wasGliding || (this.vy < -1 && (mountShape === 'air' || dryAir()))) && (input.jump || mountShape === 'air') && (this.has('glider') || mountShape === 'air')) {
      // the glider: the stick steers left and right, forward dives for speed, back brakes and flares; the wind carries you
      this.gliding = true; this.fallStart = null;
      const gm = mountShape === 'air' ? 1 : this.gearMul('glider');
      if (!wasGliding) { const w0 = typeof G !== 'undefined' && G.worldId; this.glideS = w0 === 'moon' && mountShape !== 'air' && !((G.stats || {}).wingKit || {}).moon ? Math.min(3, Math.hypot(this.vx, this.vz)) : Math.max(5.5, Math.min(9, Math.hypot(this.vx, this.vz))); this.vy = Math.max(this.vy, -3); }
      this.yaw -= input.mx * 1.3 * (mountShape !== 'air' && typeof G !== 'undefined' && G.stats && G.stats.sky && G.stats.sky.tail ? 1.33 : 1) * dt; /* v366: with Hester Withy's Kite Tail on the wing she comes round a third quicker (ringfall.js) */
      const fy = Math.sin(this.yaw), fc = Math.cos(this.yaw);
      const dive = Math.max(0, input.mz), brake = Math.max(0, -input.mz);
      /* the same wing flies three ways. Earth is the one it was cut for. The Moon has no air for it to bite: it will not carry you anywhere, it only lets you down slowly, nearly on the spot.
         Halo's air is thick with dust: slower and floatier, and over the hot pans it rises in columns that will lift you if you circle in them */
      const wid = typeof G !== 'undefined' && G.worldId, kit = (typeof G !== 'undefined' && G.stats && G.stats.wingKit) || {}, moon = wid === 'moon' && mountShape !== 'air' && !kit.moon, halo = wid === 'halo', heavy = halo && !kit.halo; /* a wing refitted for the place flies there as it does at home. On Halo it keeps the rising air as well */
      const cruise = (moon ? 1.6 : heavy ? 6.2 : 7.5) * gm, top = (moon ? 3.2 : heavy ? 11.5 : 14.5) * gm;
      const target = dive > 0.05 ? cruise + (top - cruise) * dive : brake > 0.05 ? cruise + ((moon ? 0.3 : 2.4) - cruise) * brake : cruise;
      const rate = dive > 0.05 ? 6.5 : brake > 0.05 ? 7.5 : 2.2;
      let sp = this.glideS || cruise; sp += U.clamp(target - sp, -rate * dt, rate * dt); this.glideS = sp;
      let sink = (heavy ? 1.05 : 1.55) * (typeof Rare !== 'undefined' ? Rare.sinkMul() : 1) / Math.sqrt(gm) + 4.2 * dive; /* v360 rare.js */
      sink -= brake * U.clamp((sp - 4) / 5, 0, 1) * 3.3; // the flare: speed traded for lift, only while you have speed to trade
      if (sp < 3.8) sink += (3.8 - sp) * 2.4; // too slow: she stalls and drops
      if (moon) sink = 0.9 + dive * 1.6 - brake * 0.45; /* nothing to stall in and nothing to flare against: a slow fall you can hurry a little or hold back a little */
      if (halo) { const up = Player.thermal(this.x, this.z); this.inThermal = up > 0.05; if (up > 0) sink -= up * (5.2 - dive * 2); } else this.inThermal = false;
      this.vy += (-sink - this.vy) * Math.min(1, 4 * dt);
      const wd = typeof Weather !== 'undefined' && Weather.wind ? Weather.wind(this.x, this.y, this.z) : { x: 0, z: 0 };
      const lee = typeof Ringfall !== 'undefined' && Ringfall.lee && mountShape !== 'air' ? Ringfall.lee(this) : 1; /* v366: the hoops of the Ringfall hang in still air */ this.vx = -fy * sp + wd.x * lee; this.vz = -fc * sp + wd.z * lee;
      this.glideImpact = { s: sp, vy: this.vy };
    } else {
      const accel = this.onGround || inFluid ? 14 : 5;
      this.vx += (mx * speed - this.vx) * Math.min(1, accel * dt);
      this.vz += (mz * speed - this.vz) * Math.min(1, accel * dt);
    }
    this.glideT = this.gliding ? 0.6 : Math.max(0, (this.glideT || 0) - dt);
    // vertical
    if (inFluid) {
      this.vy += -6 * dt;
      if (input.jump) this.vy += 18 * dt;
      if (mountShape === 'water' && this.inWater && !input.sneak && this.underwater) this.vy += 22 * dt; // floats like a boat
      this.vy = U.clamp(this.vy, -3, 3.2);
      this.fallStart = null;
    } else {
      const ladder = this.blockInBody(B.LADDER);
      if (ladder) { // climb: jump or push forward goes up, sneak goes down, let go and you hold on
        const up = input.jump || input.mz > 0.3; this.vy = up ? 3.4 : input.sneak ? -3 : 0; this.fallStart = null; this.onGround = false;
      } else if (!this.gliding) this.vy -= 25 * this.gravity * dt;
      if (this.vy < -40) this.vy = -40;
      if (input.jumpPressed && this.onGround) { this.vy = 8.4 * this.jumpMul * (mountShape === 'quadruped' ? 1.25 : 1) * (this.mount && this.mount.sp.climber && mountShape === 'land' ? 1.45 : 1); this.onGround = false; }
      if (!this.onGround && this.vy < 0 && this.fallStart == null) this.fallStart = this.y;
    }
    // integrate
    const hitX = this.moveAxis(0, this.vx * dt);
    const hitZ = this.moveAxis(2, this.vz * dt);
    if ((hitX || hitZ) && this.inWater && ml > 0.3) {
      // climb out of the water onto the bank
      const ahead = [this.x + mx * 0.7, this.y, this.z + mz * 0.7];
      if (this.collides(ahead[0], this.y + 0.1, ahead[2])) { if (!this.collides(ahead[0], this.y + 1.05, ahead[2])) this.vy = 6.5; else if (!this.collides(ahead[0], this.y + 1.75, ahead[2])) this.vy = 8; } // a ledge up to a block above the water: haul yourself up
    }
    if ((hitX || hitZ) && this.onGround && ml > 0.2 && !this.mount) { /* crouched or not: a slope is a slope */
      const ax = this.x + mx * 0.55, az = this.z + mz * 0.55, fy = Math.floor(this.y + 0.01);
      const b = w.getBlock(Math.floor(ax), fy, Math.floor(az));
      if (R.isSoil(b) && w.getBlock(Math.floor(ax), fy + 1, Math.floor(az)) !== undefined && !this.collides(this.x, fy + 1.02, this.z) && !this.collides(ax, fy + 1.02, az)) {
        this.y = fy + 1.001; this.stepLag = Math.min(1.2, (this.stepLag || 0) + 1); this.vy = 0; // the camera eases up over a moment instead of popping
        if (hitX) this.moveAxis(0, this.vx * dt); if (hitZ) this.moveAxis(2, this.vz * dt);
      }
      // a bank two blocks high of earth, sand or snow: on screen it is one smooth slope, so you walk up it too, a little slower
      else if (R.isSoil(b) && R.isSoil(w.getBlock(Math.floor(ax), fy + 1, Math.floor(az))) && !this.collides(this.x, fy + 2.02, this.z) && !this.collides(ax, fy + 2.02, az)) {
        this.bankT = (this.bankT || 0) + dt;
        if (this.bankT > 0.12) { this.bankT = 0; this.y = fy + 2.001; this.stepLag = Math.min(2.2, (this.stepLag || 0) + 2); this.vy = 0; if (hitX) this.moveAxis(0, this.vx * dt); if (hitZ) this.moveAxis(2, this.vz * dt); }
      }
    }
    if ((hitX || hitZ) && this.onGround && ml > 0.2) { /* v342: a low thing that is a model (the foot of a goblet, a plate under a pylon, a pipe across a deck, a ramp) is stepped up on to like a kerb, not walked into and not a wall.
         Two things have to be true: there is room for him that much higher, and there is a top there to stand on, a face no steeper than sixty degrees between his ankle and the step. A pylon that only leans away from him has no top, and is not a staircase. */
      const ux = mx / ml, uz = mz / ml, bx = this.x + (hitX ? Math.sign(this.vx) * 0.09 : 0), bz = this.z + (hitZ ? Math.sign(this.vz) * 0.09 : 0);
      for (const k of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]) { const top = Solids.at(w, this.x + ux * 0.3, this.y + 0.06, this.z + uz * 0.3, this.W, k - 0.06, 0, 0.5); if (!top || top.noStep) continue; /* (noStep: a roof, a sail, the skin of a dome. You can come down on one from above; you do not walk up it) */ if (this.collides(this.x, this.y + k, this.z) || this.collides(bx, this.y + k, bz)) continue;
        this.y += k; this.stepLag = Math.min(1.2, (this.stepLag || 0) + k); this.vy = 0; if (hitX) this.moveAxis(0, this.vx * dt); if (hitZ) this.moveAxis(2, this.vz * dt); break; }
      /* v343: and the other way about. Standing on a model (a kerb, a drift, the round edge of a deck) he is part of a block up already, and the block beside it is then a step of a hand or two, not a wall:
         up on to it, if there is room there and it is what was in the way */
      { const T = Math.floor(this.y + 0.001) + 1, need = T - this.y; if (need > 0.02 && need <= 0.62 && (hitX || hitZ) && this.collides(bx, this.y + 0.02, bz) && !this.collides(this.x, T + 0.001, this.z) && !this.collides(bx, T + 0.001, bz) && this.collides(bx, T - 0.1, bz, 0)) {
          this.y = T + 0.001; this.stepLag = Math.min(1.2, (this.stepLag || 0) + need); this.vy = 0; if (hitX) this.moveAxis(0, this.vx * dt); if (hitZ) this.moveAxis(2, this.vz * dt); } }
    }
    if ((hitX || hitZ) && this.onGround && (this.autoJump || this.autoJumpTrait) && !this.sneak && ml > 0.3) {
      // auto jump over one-block steps
      const ahead = [this.x + mx * 0.7, this.y, this.z + mz * 0.7];
      /* v343: for a step of blocks, as it always was, and not for a model. A kerb, the lip of a pool or the foot of a spire is stepped on to (above), and he was taking a full jump at every one of them;
         the skin of a hut or a sail has no top a block up to land on, and the jump put him on its shoulder */
      if (this.collidesBlocks(ahead[0], this.y, ahead[2]) && !this.collides(ahead[0], this.y + 1.05, ahead[2])) { this.vy = 8.0; this.onGround = false; }
    }
    /* v342: pushing at something for a second and getting nowhere, with no way to step in any direction and a model to blame: he is shut in (set down inside a hollow thing by a jump or an old save). He is stood outside it */
    if ((hitX || hitZ) && ml > 0.2) { this._jam = (this._jam || 0) + dt; if (this._jam > 1.1) { this._jam = 0; if (Solids.boxed(w, this)) Solids.eject(w, this, true); } } else this._jam = 0;
    if (hitX) this.vx = 0; if (hitZ) this.vz = 0;
    { // how steep the way ahead is, in the direction he is walking: he leans into it, more the steeper it gets
      let lean = 0; const sp = Math.hypot(this.vx, this.vz);
      if (this.onGround && !this.inWater && !this.mount && sp > 0.6) { const dx = this.vx / sp, dz = this.vz / sp;
        const here = w.groundY(Math.floor(this.x), Math.floor(this.z)), next = w.groundY(Math.floor(this.x + dx * 0.8), Math.floor(this.z + dz * 0.8));
        let grade = next > here && next - here <= 1 ? 0.8 : 0; // a block step up ahead
        const a = R.surfaceAt(w, this.x + dx * 0.5, this.z + dz * 0.5), b = R.surfaceAt(w, this.x - dx * 0.5, this.z - dz * 0.5); if (a != null && b != null) grade = Math.max(grade, a - b);
        if (grade > 0.15) lean = U.clamp((grade - 0.15) * 0.42, 0, 0.42); else if (grade < -0.3) lean = U.clamp((grade + 0.3) * 0.12, -0.08, 0); }
      this.hillLean = (this.hillLean || 0) + (lean - (this.hillLean || 0)) * Math.min(1, dt * 6); }
    { let want = 0, floor = null; this.slopeK = 0; // the drawn ground is a smooth skin over the blocks: he stands on it, never in it
      if (!this.inWater) { let sc = R.surfaceAt(w, this.x, this.z); if (sc != null && Math.abs(sc - this.y) > 1.6) sc = null; /* the skin is the land's top: down a mine, under a roof or a ledge it is somewhere over your head, and following it used to lift the eye into the ceiling */
        if (sc != null && this.onGround && R.isSoil(w.getBlock(Math.floor(this.x), Math.floor(this.y - 0.05), Math.floor(this.z)))) { let s = sc, lo = sc; for (const [ox, oz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { const t = R.surfaceAt(w, this.x + ox, this.z + oz); if (t == null || Math.abs(t - this.y) > 1.6) continue; if (t > s) s = t; if (t < lo) lo = t; } this.slopeK = U.clamp((s - lo) * 2.5, 0, 1); want = U.clamp(s - this.y, -1.2, 3); floor = Math.min(3, sc - this.y); } // the highest of the ground under his boots, so a slope never swallows a foot (or a crouch)
        else if (sc != null && !this.onGround && R.under(w, this.x, this.y, this.z, 0)) { want = Math.min(3, sc - this.y); floor = want; } } // in the air over a bank (a jump, a step off a ledge): the bank still holds him up
      this.visLift = (this.visLift || 0) + (want - (this.visLift || 0)) * Math.min(1, dt * 14); if (floor != null && this.visLift < floor) this.visLift = floor; this.stepLag = (this.stepLag || 0) * Math.exp(-dt * 10); }
    const wasFalling = this.vy < 0;
    const hitY = this.moveAxis(1, this.vy * dt);
    if (hitY) {
      if (wasFalling && this.gliding && !mountShape && this.glideImpact) {
        const im = this.glideImpact; const onMoon = typeof G !== 'undefined' && G.worldId === 'moon' && !((G.stats || {}).wingKit || {}).moon; const hard = !onMoon && im.s > 10.5 && im.vy < -2.6, stall = !onMoon && im.s < 3.6 && im.vy < -4.4;
        if (hard) { this.damage(Math.max(1, Math.floor((im.s - 9) / 1.4)), 'fall'); this.landMsg = 'hard'; }
        else if (stall) { this.damage(1, 'fall'); this.landMsg = 'stall'; }
        else this.landMsg = im.s < 6.5 ? 'soft' : 'ok';
        this.glideImpact = null;
      }
      if (wasFalling) {
        this.onGround = true;
        if (this.fallStart != null && !inFluid) {
          const dist = this.fallStart - this.y - (typeof Rare !== 'undefined' ? Rare.fallEase() : 0); /* v360 rare.js */
          if (dist > 4.5 && !(this.mount && (this.mount.sp.climber || mountShape === 'air')) && !(this.glideT > 0) && !(typeof G !== 'undefined' && G.battleEndT && performance.now() - G.battleEndT < 8000)) this.damage(Math.floor(dist - 3.5), 'fall'); /* just out of a fight, wherever it left you: no fall can kill you */
        }
        this.fallStart = null;
      }
      this.vy = 0;
    } else if (this.vy !== 0) this.onGround = false;
    // sneaking: do not walk off edges
    if (this.sneak && this.onGround && !this.collides(this.x, this.y - 0.1, this.z, 0) && !this.collides(this.x, this.y - 2.1, this.z, 0)) { /* only a real drop stops you: a step or two down a hillside does not */
      // stepped off: nudge back
      this.x -= this.vx * dt * 1.2; this.z -= this.vz * dt * 1.2; this.vx = 0; this.vz = 0;
    }
    // a mount stays near the surface without a bulb, and nothing on wings goes above the clouds: that is what ships are for
    // on a water Kin with no bulb you stay at the top of the water you are in: the sea, or a pool that stands at some other height (the ring in Atlantis). Deep under it already, you are carried up, not thrown there
    if (mountShape === 'water' && !this.has('bulb') && !this.has('tidelung') && this.inWater) { const bx = Math.floor(this.x), bz = Math.floor(this.z); let sy = Math.floor(this.y + 0.5); while (sy < WH - 1 && (this.world.getBlock(bx, sy, bz) === B.WATER || this.world.getBlock(bx, sy, bz) === B.BRINE)) sy++; const floorY = sy - 2.1; this._wtop = floorY; }
    else this._wtop = null;
    if (this._wtop != null && this.y < this._wtop - 1.5) { this.vy = Math.max(this.vy, 3); }
    else if (this._wtop != null && this.y < this._wtop) { this.y = this._wtop; if (this.vy < 0) this.vy = 0; if (!this.warnedBulb) { this.warnedBulb = true; if (typeof UI !== 'undefined') UI.toast('Your Kin will not take you under: you would drown. Marisol makes Breathing Bulbs.'); } }
    if (mountShape === 'air' && this.y > SKY_BASE - 4) { this.y = SKY_BASE - 4; if (this.vy > 0) this.vy = 0; }
    if (this.mount) this.mount.trust = Math.min(1, (this.mount.trust || 0) + dt / 7200);
    // breath
    if (this.underwater && this.has('tidelung')) { this.breath = Math.min(1, this.breath + dt * 0.5); } // the Tidal Lung: water is air to you
    else if (this.underwater) {
      const max = (this.has('bulb') ? 120 * this.gearMul('bulb') : 4) /* v179: about four seconds without the bulb (Dude, 12 Dec 2026: 'it should be like 3-4 seconds max ... very easy to get it, even without the bulb') */ * this.breathMul * (this.has('reeffins') ? 2 : 1) * (typeof G !== 'undefined' && G.buffMul ? G.buffMul('breath') : 1);
      this.breath -= dt / max;
      if (this.breath <= 0) { this.breath = 0; this.lavaTick += dt; if (this.lavaTick > 0.5) { this.lavaTick = 0; this.damage(1, 'drown'); } } /* out of air, a heart every half second: get up or drown */
    } else { this.breath = Math.min(1, this.breath + dt * 0.5); }
    if (this.inLava) { if (!this.lavaTouch) { this.lavaTouch = true; this.damage(Math.ceil(6 * this.lavaMul), 'lava'); } this.lavaTick += dt; if (this.lavaTick > 0.2 / this.lavaMul) { this.lavaTick = 0; this.damage(3, 'lava'); } } else this.lavaTouch = false;
    if (this.inBrine && !this.has('lavasuit')) { this.brineTick = (this.brineTick || 0) + dt; if (this.brineTick > 0.7) { this.brineTick = 0; this.damage(1, 'brine'); } } else this.brineTick = 0;
    this.updateChill(dt);
    if (this.y < -2) { this.y = 3; }
    // out-of-world safety: if stuck inside a block (chunk loaded late), push up
    if (this.collides(this.x, this.y, this.z)) { this.y += 0.5; this.vy = 0; }
    // regen
    if (this.hp < this.maxHp) { this.regen = (this.regen || 0) + dt; if (this.regen > 6) { this.regen = 0; this.hp = Math.min(this.maxHp, this.hp + 1); } }
  }
  // ship flight: fast, free movement; hitting anything at speed is a crash
  updateFlight(dt, input) {
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fwd = [-sy, -cy], right = [cy, -sy];
    const speed = 13;
    let mx = fwd[0] * input.mz + right[0] * input.mx, mz = fwd[1] * input.mz + right[1] * input.mx;
    if (this.autoLand && input.jump) this.autoLand = false; // ▲ calls the landing off
    if (this.autoLand) { mx = mz = 0; } // landing: the ship holds still over its spot and lowers itself
    this.vx += (mx * speed - this.vx) * Math.min(1, (this.autoLand ? 5 : 3) * dt); this.vz += (mz * speed - this.vz) * Math.min(1, (this.autoLand ? 5 : 3) * dt);
    const ty = this.autoLand ? -3 : input.jump ? 7 : input.sneak ? -7 : 0;
    this.vy += (ty - this.vy) * Math.min(1, 3 * dt);
    const hsp = Math.hypot(this.vx, this.vz);
    const hx = this.moveAxis(0, this.vx * dt), hz = this.moveAxis(2, this.vz * dt), hy = this.moveAxis(1, this.vy * dt);
    // touching down is a landing, however fast you came down; only flying into something sideways at speed is a crash
    if (hy && this.vy < 0) { const auto = this.autoLand; this.autoLand = false; this.fallStart = null; if (hsp > 7.5 && !auto) { this.crashed = true; this.flying = false; this.vx = this.vy = this.vz = 0; return; } this.flying = false; this.landed = true; this.vx = this.vy = this.vz = 0; this.onGround = true; return; }
    if ((hx || hz) && hsp > 6 && !this.autoLand) { this.crashed = true; this.flying = false; this.vx = this.vy = this.vz = 0; return; }
    if (hx) this.vx = 0; if (hz) this.vz = 0; if (hy) this.vy = 0;
    this.onGround = false; this.fallStart = null; this.breath = 1;
    if (this.y >= WH + 30) this.leftWorld = true;
  }
  // cold: snowfields, mountain tops and the airless Moon chill you, slow you, then take your health, unless you wear the right suit
  coldHere() {
    const w = this.world;
    if (this.flying) return null;
    if (typeof G !== 'undefined' && G.warmUntil > performance.now() && !w.preset.airless) return null; // warm broth
    if (!w.preset.airless) { const bx0 = Math.floor(this.x), by0 = Math.floor(this.y), bz0 = Math.floor(this.z); for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = -2; dy <= 1; dy++) if (w.getBlock(bx0 + dx, by0 + dy, bz0 + dz) === B.CAMPFIRE) return null; }
    if (w.preset.airless) return this.has('spacesuit') ? null : 'space';
    if (w.preset.id === 'earth' && this.y < CORE_TOP + 1) return this.has('lavasuit') ? null : 'heat'; // the Core: heat, not cold
    if (this.has('frostcloak')) return null;
    if (typeof Sky !== 'undefined' && Sky.warmAt && Sky.warmAt(this.x, this.z, this.y)) return null; /* v357: up in the Skyroot's crown and all round it the air is warm. The Tangle climbs past the cold line (92), and where the tree stands in snow the whole of it hung over a snowfield: a heart every three seconds, on a climb that is hard enough without. At the tree's foot the snow is as cold as ever */
    const bx = Math.floor(this.x), bz = Math.floor(this.z);
    if (this.y < w.topAt(bx, bz) - 4) return null; // underground is out of the wind
    if (this.y >= SKY_BASE + 6) return 'cold';
    // inside a town's walls you are among houses and hearths: never cold there
    if (typeof Village !== 'undefined' && Village.active) { const v = Village.active; const R = (v.R || 12) + 4; if (Math.hypot(v.x - this.x, v.z - this.z) < R) return null; }
    // otherwise it is the snow itself that chills you: most of the ground around you has to be snow. Grass, stone and paths
    // at the edge of a snowfield or on a high green slope are not cold
    const biome = w.biomeAt(bx, bz); if (biome !== BIOME.SNOW && biome !== BIOME.MOUNTAIN) return null;
    let snowy = 0; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const t = w.groundY(bx + dx * 2, bz + dz * 2, Math.floor(this.y) + 3); if (w.getBlock(bx + dx * 2, t, bz + dz * 2) === B.SNOW) snowy++; }
    return snowy >= 10 ? 'cold' : null;
  }
  updateChill(dt) {
    const kind = this.coldHere();
    const rate = kind === 'space' ? 1 / 3 : kind === 'cold' ? 1 / 8 : kind === 'heat' ? 1 / 6 : 0;
    const shelter = this.mount && this.mount.sp.climber ? 0.5 : 1;
    this.chill = U.clamp((this.chill || 0) + (kind ? rate * (kind === 'heat' ? 1 : shelter * this.lavaMul) : -1 / 2) * dt, 0, 1);
    this.coldKind = kind;
    if (this.chill >= 1) { this.chillTick = (this.chillTick || 0) + dt; const every = kind === 'space' ? 1.5 : 3 / this.lavaMul; if (this.chillTick > every) { this.chillTick = 0; this.damage(1, kind); } }
    else this.chillTick = 0;
  }
  damage(n, cause) {
    if (typeof G !== 'undefined' && G.damageMul) n = Math.ceil(n * G.damageMul());
    if (typeof Combat !== 'undefined' && Combat.armourCut) n = Combat.armourCut(n, cause);
    if (n <= 0) return;
    this.hp -= n; this.hurtFlash = 0.4; this.lastDamage = cause;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
  }
  eye() { return { x: this.x, y: this.y + this.EYE - (this.sneak ? 0.25 : 0) + this.drawLift(), z: this.z }; }
  drawLift() { return (this.visLift || 0) - (this.stepLag || 0); } // how far the drawn figure and camera sit from the collision height: on the smoothed surface, easing over steps
  // ---- block targeting (DDA raycast) ----
  raycast(maxDist = 6, hitFluids = false, solidOnly = false) {
    const e = this.eye();
    const [dx, dy, dz] = U.forwardVec(this.yaw, this.pitch);
    let x = Math.floor(e.x), y = Math.floor(e.y), z = Math.floor(e.z);
    const stepX = Math.sign(dx), stepY = Math.sign(dy), stepZ = Math.sign(dz);
    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity, tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity, tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;
    let tMaxX = dx > 0 ? (x + 1 - e.x) / dx : dx < 0 ? (e.x - x) / -dx : Infinity;
    let tMaxY = dy > 0 ? (y + 1 - e.y) / dy : dy < 0 ? (e.y - y) / -dy : Infinity;
    let tMaxZ = dz > 0 ? (z + 1 - e.z) / dz : dz < 0 ? (e.z - z) / -dz : Infinity;
    let face = [0, 0, 0], t = 0;
    for (let i = 0; i < 200; i++) {
      const id = this.world.getBlock(x, y, z);
      if (id !== B.AIR && (isSolid(id) || (!solidOnly && BLOCKS[id].partial) || (hitFluids && BLOCKS[id].fluid))) return { x, y, z, id, face, dist: t };
      if (tMaxX < tMaxY && tMaxX < tMaxZ) { x += stepX; t = tMaxX; tMaxX += tDeltaX; face = [-stepX, 0, 0]; }
      else if (tMaxY < tMaxZ) { y += stepY; t = tMaxY; tMaxY += tDeltaY; face = [0, -stepY, 0]; }
      else { z += stepZ; t = tMaxZ; tMaxZ += tDeltaZ; face = [0, 0, -stepZ]; }
      if (t > maxDist) return null;
    }
    return null;
  }
  // returns event when a block breaks
  // tools: hands are fine for soil and wood, slow on stone, hopeless on ore; picks come from the miners
  // what each tool does: hands pick plants; the shovel digs soil; the axe cuts wood; picks break stone, and only the right pick breaks the deeper ores.
  // Stone with the first pick is slow work (about five times a shovelful of dirt); each better pick is a lot quicker.
  toolKind(id) {
    if ([B.LEAVES, B.BERRY, B.BERRYLEAF, B.FERN, B.GLOWWORM, B.TORCH, B.MOONGLOW, B.BALLOON, B.CACTUS, B.CORAL_R, B.CORAL_B, B.CORAL_Y, B.GLASS, B.SELGLASS, B.DOOR, B.DOOR_OPEN, B.CHEST, B.LADDER, B.TARGET, B.STATUE, B.FUSION, B.DARKTABLE, B.NEEDLES, B.FROND, B.MUSHROOM, B.FLOWERS, B.PEBBLES].includes(id)) return 'hand';
    if ([B.DIRT, B.GRASS, B.SAND, B.SNOW, B.GRAVEL, B.CLOUD, B.GLOWGRASS, B.REGOLITH, B.DUNE, B.SALTCRUST].includes(id)) return 'soil';
    if ([B.LOG, B.BIRCHLOG, B.PALMLOG, B.PLANKS].includes(id)) return 'wood';
    return 'stone';
  }
  // a tool you own that is not broken (the first stone pick and the rods never wear)
  tool(k) { return this.has(k) && !(typeof Combat !== 'undefined' && Combat.broken && Combat.broken(k)); }
  pickTier() { return this.tool('pick') ? 3 : this.tool('pick_iron') ? 2 : this.has('pick_stone') ? 1 : 0; }
  /* the tool this block is worked with, of the ones you own: a shovel for soil and snow, an axe or hatchet for wood, a pick for stone. Bare hands for leaves and the like */
  workTool(id) { const kind = this.toolKind(id); if (kind === 'hand') return null; const pk = this.tool('pick') ? 'pick' : this.tool('pick_iron') ? 'pick_iron' : this.has('pick_stone') ? 'pick_stone' : null;
    if (kind === 'soil') return this.tool('shovel') ? 'shovel' : pk; if (kind === 'wood') return this.tool('axe_iron') ? 'axe_iron' : this.tool('hatchet') ? 'hatchet' : null; return pk; }
  // which tool took the wear for breaking this block
  wearTool(id) {
    if (typeof Combat === 'undefined' || !Combat.use) return; const kind = this.toolKind(id); if (kind === 'hand') return;
    if (kind === 'soil') { if (this.tool('shovel')) Combat.use('shovel'); else { const t = this.pickTier(); if (t === 3) Combat.use('pick'); else if (t === 2) Combat.use('pick_iron'); } return; }
    if (kind === 'wood') { if (this.tool('axe_iron')) Combat.use('axe_iron'); else if (this.tool('hatchet')) Combat.use('hatchet'); return; }
    const t = this.pickTier(); if (t === 3) Combat.use('pick'); else if (t === 2) Combat.use('pick_iron');
  }
  toolMul(id) {
    const tier = this.pickTier();
    const kind = this.toolKind(id);
    if (kind === 'hand') return 1;
    if (kind === 'soil') return this.tool('shovel') ? (tier === 3 ? 2 * this.gearMul('pick') : 1) : tier ? 0.35 : 0; // a pick scrapes soil, slowly; bare hands cannot
    if (kind === 'wood') { const ct = typeof Combat !== 'undefined' ? Combat.chopTier() : 0; return Math.max(this.tool('axe_iron') ? 2 : this.tool('hatchet') ? 1 : 0, ct); }
    const need = [B.VOID, B.GOLD, B.DIAMOND, B.BASALT, B.TYCHO, B.RINGSHARD, B.PEARLCORAL].includes(id) ? 2 : [B.COPPER, B.IRON, B.EMBER, B.SELENITE, B.AMBER].includes(id) ? 1 : 0;
    const table = [[0, 0, 0], [0.5, 0.45, 0], [1.8, 1.4, 0.9], [3.6, 3, 2.5]];
    return table[tier][need] * (tier === 3 ? this.gearMul('pick') : 1);
  }
  toolNeed(id) { // why it will not break, in a sentence
    const kind = this.toolKind(id);
    const brk = (k) => this.has(k) && !this.tool(k);
    if (kind === 'soil' && brk('shovel')) return 'Your shovel is broken. A trader or an armoury will mend it.';
    if (kind === 'wood' && (brk('axe_iron') || brk('hatchet'))) return 'Your axe is broken. A trader or an armoury will mend it.';
    if (kind === 'stone' && (brk('pick') || brk('pick_iron'))) return 'Your pick is broken and the stone pick will not touch this. A trader or an armoury will mend it.';
    if (kind === 'soil') return 'Your hands cannot dig that. Free the village by your camp and its people will give you a shovel.';
    if (kind === 'wood') return 'You need an axe to cut wood. Free the village by your camp: they will give you a hatchet.';
    const tier = this.pickTier();
    if (!tier) return 'Stone needs a pick. Foreman Garrick at the Mining Camp (⛏ on the map) has one for you.';
    return 'Too hard for this pick. Garrick makes an iron pick for six copper and four iron.';
  }
  mineTick(dt) {
    const hit = this.raycast(5.5);
    if (!hit || BLOCKS[hit.id].hard === Infinity) { this.mineTarget = null; this.mineProgress = 0; return null; }
    if (hit.id !== B.BERRY && hit.id !== B.BERRYLEAF && this.world.lostKeep(hit.x, hit.z)) { this.mineTarget = null; this.mineProgress = 0; if (typeof UI !== 'undefined' && UI.toast && (!this._keepT || performance.now() > this._keepT)) { this._keepT = performance.now() + 6000; UI.toast('Nothing in the Lost World can be dug. Not the dome, not the tunnel, not the ground.'); } return null; } /* the Lost World is kept whole */
    const key = hit.x + ',' + hit.y + ',' + hit.z;
    if (this.mineTarget !== key) { this.mineTarget = key; this.mineProgress = 0; }
    if (typeof G !== 'undefined' && G.protectedAt) { const pr = G.protectedAt(hit); if (pr) { this.mineProgress = 0; this.mineTarget = null; this.cantMine = null; G.onProtectedMine(pr, hit); return null; } }
    const tm = this.toolMul(hit.id);
    if (tm <= 0) { this.mineProgress = 0; this.cantMine = hit.id; return null; }
    this.cantMine = null;
    { const wk = this.workTool(hit.id); this.workKey = wk; this.workUntil = performance.now() + 2500; } /* v163: the right tool comes to hand by itself while you dig, and what you were holding comes back two and a half seconds after you stop */
    this.mineProgress += dt * this.mineMul * tm * (typeof G !== 'undefined' && G.buffMul ? G.buffMul('mine') : 1) / BLOCKS[hit.id].hard;
    if (this.mineProgress >= 1) {
      this.mineProgress = 0; this.mineTarget = null;
      const drop = BLOCKS[hit.id].drop;
      if (hit.id === B.BERRY) { this.world.setBlock(hit.x, hit.y, hit.z, B.AIR); this.add('berry', 2 + (Math.random() < 0.5 ? 1 : 0)); (this.world.regrow = this.world.regrow || []).push({ x: hit.x, y: hit.y, z: hit.z, t: performance.now() + 150000 }); return { broke: hit.id, drop: 'berry', x: hit.x, y: hit.y, z: hit.z }; }
      if (hit.id === B.BERRYLEAF) { this.world.setBlock(hit.x, hit.y, hit.z, B.LEAVES); this.add('berry', 1 + (Math.random() < 0.5 ? 1 : 0)); (this.world.regrow = this.world.regrow || []).push({ x: hit.x, y: hit.y, z: hit.z, t: performance.now() + 240000, leaf: true }); return { broke: hit.id, drop: 'berry', x: hit.x, y: hit.y, z: hit.z }; }
      if (hit.id === B.STATUE) { const obj = this.world.removeStatue(hit.x, hit.y, hit.z); if (obj) this.objects.push(obj); return { broke: hit.id, x: hit.x, y: hit.y, z: hit.z }; }
      this.wearTool(hit.id);
      if (R.isSoil(hit.id)) this.world.markCut(hit.x, hit.z); /* dug ground is square from here on */
      this.world.setBlock(hit.x, hit.y, hit.z, B.AIR);
      if (drop) this.add(drop, drop === 'frond' && typeof Wood !== 'undefined' ? Wood.fronds() : 1); /* a Snipscut along: its shears take three where your hand takes one */
      // everything that grows, grows back: logs, leaves, cactus, glowworms
      const regrowAfter = { [B.LOG]: 240000, [B.BIRCHLOG]: 240000, [B.PALMLOG]: 240000, [B.LEAVES]: 180000, [B.CACTUS]: 240000, [B.GLOWWORM]: 300000 }[hit.id];
      if (regrowAfter && ((hit.id !== B.LOG && hit.id !== B.BIRCHLOG && hit.id !== B.PALMLOG && hit.id !== B.LEAVES) || typeof Felling === 'undefined' || Felling.natural(hit.x, hit.y, hit.z, hit.id))) (this.world.regrow = this.world.regrow || []).push({ x: hit.x, y: hit.y, z: hit.z, t: performance.now() + regrowAfter, id: hit.id });
      return { broke: hit.id, drop, x: hit.x, y: hit.y, z: hit.z };
    }
    return null;
  }
  // tap: interact or place. Returns an event describing what happened.
  place() {
    const hit = this.raycast(5.5);
    if (!hit) return null;
    if (hit.id === B.FUSION) return { interact: 'fusion', x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.DARKTABLE) return { interact: 'fusion', dark: true, x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.STARMETAL) return { interact: 'starmetal' };
    if (hit.id === B.CAMPFIRE) return { interact: 'camp' };
    if (hit.id === B.PORTAL) return { interact: 'portal', x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.CHEST) return { interact: 'chest', x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.DRUM) return { interact: 'drum', x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.BOOKS) return { interact: 'books', x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.INCUBATOR) return { interact: 'incubator', x: hit.x, y: hit.y, z: hit.z };
    if (hit.id === B.DOOR && typeof Village !== 'undefined' && Village.doorLocked) { const who = Village.doorLocked(hit.x, hit.y, hit.z); if (who && !(typeof Wood !== 'undefined' && Wood.has('moth') && (UI.toast('Latchwing holds a wing to the lock. It turns.', 'good'), true))) { if (typeof UI !== 'undefined') { UI.sfx('hurt'); UI.toast(`Locked. ${who} holds the key to every door here.`, 'bad'); } return { interact: 'locked' }; } }
    if (hit.id === B.DOOR || hit.id === B.DOOR_OPEN) { this.world.setBlock(hit.x, hit.y, hit.z, hit.id === B.DOOR ? B.DOOR_OPEN : B.DOOR); return { interact: 'door', open: hit.id === B.DOOR }; }
    const item = this.selected();
    const info = item ? this.itemInfo(item) : null;
    if (info && info.kit) return { kit: info.kit, item, hit };
    if (!item || !info.block) return { nothing: true };
    const px = hit.x + hit.face[0], py = hit.y + hit.face[1], pz = hit.z + hit.face[2];
    { const hh = this.world.heart; if (hh && py < 12 && this.world.preset.id === 'earth') { const d2 = (px - hh.x) ** 2 + (pz - hh.z) ** 2; if (d2 >= 121 && d2 < 34 * 34) { if (typeof UI !== 'undefined') UI.toast('The heat off the lava sea warps anything you set down here. Only wings will get you across.', 'bad'); return null; } } }
    if (py < 1 || py >= WH) return null;
    const cur = this.world.getBlock(px, py, pz);
    if (cur !== B.AIR && cur !== B.WATER) return null;
    // do not place inside the player
    const w = this.W;
    const overlaps = px + 1 > this.x - w && px < this.x + w && pz + 1 > this.z - w && pz < this.z + w && py + 1 > this.y && py < this.y + this.H;
    if (info.obj) {
      // statues need a solid floor and two free blocks
      if (!isSolid(this.world.getBlock(px, py - 1, pz)) || overlaps) return null;
      const yaw = Math.atan2(this.x - (px + 0.5), this.z - (pz + 0.5));
      this.objects = this.objects.filter(o => o !== info.obj);
      this.world.addStatue(px, py, pz, info.obj, yaw);
      return { placed: B.STATUE, x: px, y: py, z: pz };
    }
    if (overlaps && isSolid(info.block)) return null;
    if (this.world.lostKeep(px, pz)) return null; /* and nothing is built there, since it could never be taken down again */
    this.world.setBlock(px, py, pz, info.block);
    this.take(item, 1);
    if (R.isSoil(info.block)) this.world.markCut(px, pz);
    if (typeof G !== 'undefined' && G.ownBlock) G.ownBlock(px, py, pz, info.block); /* what you put down is yours to take up again, wherever it is */
    return { placed: info.block, x: px, y: py, z: pz };
  }
  serialize() {
    return { x: this.x, y: this.y, z: this.z, yaw: this.yaw, pitch: this.pitch, hp: this.hp, inv: [...this.inv], sel: this.sel, objects: this.objects, gearPower: this.gearPower };
  }
  load(d) {
    this.x = d.x; this.y = d.y; this.z = d.z; this.yaw = d.yaw || 0; this.pitch = d.pitch || 0; this.hp = d.hp ?? 10;
    this.inv = new Map(d.inv || []); this.sel = d.sel || 0; this.objects = d.objects || []; this.gearPower = d.gearPower || {};
  }
}

/* Halo's rising air: columns about a dozen blocks across, sixty-odd apart, always in the same places so you can learn them. 0 outside, up to 1 at the core */
Player.THERM = { kx: 0.045, kz: 0.05, ox: 1.3, oz: 0.7, edge: 0.6 };
Player.thermal = function (x, z) { const T = Player.THERM, t = Math.sin(x * T.kx + T.ox) * Math.sin(z * T.kz + T.oz); return t > T.edge ? (t - T.edge) / (1 - T.edge) : 0; };
Player.thermalsNear = function (x, z, r) { const T = Player.THERM, out = [], k0 = Math.round((x * T.kx + T.ox - Math.PI / 2) / Math.PI), m0 = Math.round((z * T.kz + T.oz - Math.PI / 2) / Math.PI); for (let k = k0 - 2; k <= k0 + 2; k++) for (let m = m0 - 2; m <= m0 + 2; m++) { if ((k + m) & 1) continue; const cx = (Math.PI / 2 + Math.PI * k - T.ox) / T.kx, cz = (Math.PI / 2 + Math.PI * m - T.oz) / T.kz; if (Math.hypot(cx - x, cz - z) < r) out.push({ x: cx, z: cz }); } return out; };
