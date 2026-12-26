'use strict';
// World constants, block registry, procedural generation and chunk storage.
const CH = 16;            // chunk width
const WH = 104;           // world height
const WORLD_W = 16384;    // wrap period in blocks (walk ~1h to come back around)
const SEA = 46;
const LOST_WATER = 53;   // the rivers of the Lost World stand at this height, up on the plateau
const CORE_TOP = 14;      // y < 14 is the Core
const SKY_BASE = 86;      // sky islands float around here
const SKY_SPLIT = 78;     // sky light above this height is computed separately so islands do not shade the ground

const B = {
  AIR: 0, BEDROCK: 1, STONE: 2, DIRT: 3, GRASS: 4, SAND: 5, WATER: 6, LOG: 7, LEAVES: 8, SNOW: 9,
  COPPER: 10, IRON: 11, EMBER: 12, VOID: 13, BASALT: 14, LAVA: 15, CLOUD: 16, GLOWGRASS: 17,
  TORCH: 18, FUSION: 19, GRAVEL: 20, CACTUS: 21, STARMETAL: 22, MOSS: 23, STATUE: 24, PLANKS: 25, BERRY: 26, GLASS: 27, CAMPFIRE: 28, IRONWALL: 29, VOIDWALL: 30, GLOWWORM: 31, BERRYLEAF: 32, DOOR: 33, DOOR_OPEN: 34, PORTAL: 35,
  CHEST: 36, SELENITE: 37, TYCHO: 38, STARSALT: 39, MOONGLOW: 40, AMBER: 41, SULFUR: 42, RINGSHARD: 43, BRINE: 44, CORAL_R: 45, CORAL_B: 46, CORAL_Y: 47, PEARLCORAL: 48, GOLD: 49, DIAMOND: 50, FERN: 51, SELGLASS: 52, INCUBATOR: 53, REGOLITH: 54, DUNE: 55, SALTCRUST: 56, LADDER: 57, TARGET: 58, BALLOON: 59, FORTSTONE: 60, THORN: 61, DEADGATE: 62, RUBBLE: 63, DARKTABLE: 64,
  NEEDLES: 65, FROND: 66, BIRCHLOG: 67, BOULDER: 68, MUSHROOM: 69, FLOWERS: 70, PEBBLES: 71, PALMLOG: 72,
  TILES: 73, SLATE: 74, THATCH: 75, PLASTER: 76, BEAM: 77, LAMP: 78, COBBLE: 79, FLOWERBOX: 80, PALISADE: 81, MASONRY: 82, FOUNTAIN: 83, BASIN: 84, AWNING: 85, BANNER: 86, SLIT: 87, TIPI: 88, HIDE: 89, LODGE: 90, FENCE: 91, FIREPIT: 92, TOTEM: 93, RAIL: 94, CART: 95, ROPEBRIDGE: 96, WEAVE: 97, SAIL: 98, EMBERLIGHT: 99, BARREL: 100, CRATE: 101, BUNTING: 102, SIGNPOST: 103, PLANTER: 104, BRICK: 105, SAILS: 106, FALLS: 107, HALFTIMBER: 108, CHIMNEY: 109, HALFTIMBER_O: 110, HALFTIMBER_W: 111, GLOWLINE: 112, SALTROOF: 113, HALOWALL: 114, TRACK: 115, ATLAN: 116, AGLASS: 117, ALIGHT: 118, JLOG: 119, GATE: 120, BOOKS: 121, MEGA: 122, DRUM: 123, MIRROR: 124
};

// name, top colour, side colour, solid, hardness (seconds to mine), drop item id, emissive, fluid
const BLOCKS = [];
function defBlock(id, name, top, side, opts = {}) {
  BLOCKS[id] = Object.assign({ id, name, top: U.hexToRgb(top), side: U.hexToRgb(side), solid: true, hard: 1, drop: null, emissive: false, fluid: false, partial: false, transparent: false }, opts);
}
defBlock(B.AIR, 'Air', '#000000', '#000000', { solid: false, transparent: true });
defBlock(B.BEDROCK, 'Mantle Rock', '#2a2630', '#2a2630', { hard: Infinity });
defBlock(B.STONE, 'Stone', '#868a92', '#7c8088', { hard: 0.9, drop: 'stone' });
defBlock(B.DIRT, 'Dirt', '#8a6240', '#7e583a', { hard: 0.35, drop: 'dirt' });
defBlock(B.GRASS, 'Grass', '#86ad4c', '#7e583a', { hard: 0.4, drop: 'dirt' });
defBlock(B.SAND, 'Sand', '#e4d6a2', '#d8c892', { hard: 0.35, drop: 'sand' });
defBlock(B.WATER, 'Water', '#2f6fd6', '#2f6fd6', { solid: false, fluid: true, transparent: true });
defBlock(B.LOG, 'Log', '#a07a44', '#75522c', { hard: 0.6, drop: 'wood' });
defBlock(B.LEAVES, 'Leaves', '#4f9c3f', '#479038', { hard: 0.2, drop: 'frond', transparent: true }); // leaves are drawn as soft puffs, not cubes, so nothing behind them may be culled
defBlock(B.SNOW, 'Snow', '#eef3f8', '#dbe4ee', { hard: 0.3, drop: 'snow' });
defBlock(B.COPPER, 'Copper Ore', '#c8834a', '#b0703e', { hard: 1.3, drop: 'copper' });
defBlock(B.IRON, 'Iron Ore', '#b5a79a', '#a89a8d', { hard: 1.4, drop: 'iron' });
defBlock(B.EMBER, 'Ember Ore', '#c9552a', '#b84a24', { hard: 1.2, drop: 'ember' });
defBlock(B.VOID, 'Void Crystal', '#9a4de0', '#8a3fd0', { hard: 1.6, drop: 'void', emissive: true });
defBlock(B.BASALT, 'Basalt', '#45404a', '#3d3842', { hard: 1.4, drop: 'basalt' });
defBlock(B.LAVA, 'Lava', '#ff7a1a', '#ff6a12', { solid: false, fluid: true, emissive: true, transparent: true });
defBlock(B.CLOUD, 'Cloudstone', '#e9ecf6', '#d7dcea', { hard: 0.4, drop: 'cloud' });
defBlock(B.GLOWGRASS, 'Glowcloud', '#f4f6fc', '#e8ecf6', { hard: 0.4, drop: 'cloud', emissive: true }); // cloud that glows at night (older sky places have it on top)
defBlock(B.TORCH, 'Torch', '#ffd36a', '#8a6a3c', { solid: false, hard: 0.05, drop: 'torch', emissive: true, partial: true, transparent: true });
defBlock(B.FUSION, 'Fusion Table', '#7ad7ff', '#3b3f5c', { hard: Infinity, transparent: true }); /* part of the place it stands in: it cannot be dug up or carried off */ // drawn as a pedestal, not a cube: whatever stands behind or under it keeps its faces
defBlock(B.DARKTABLE, 'Dark Fusion Table', '#4a1a6a', '#1a0a26', { hard: Infinity, transparent: true });
defBlock(B.GRAVEL, 'Gravel', '#7a766f', '#6f6b64', { hard: 0.4, drop: 'gravel' });
defBlock(B.CACTUS, 'Cactus', '#4f9a3a', '#3f8a2f', { hard: 0.4, drop: 'frond' });
defBlock(B.STARMETAL, 'Starmetal', '#c7fbff', '#7ee8f0', { hard: Infinity, emissive: true });
defBlock(B.MOSS, 'Mossy Stone', '#6f8f58', '#7f8580', { hard: 0.9, drop: 'stone' });
defBlock(B.PLANKS, 'Planks', '#b58d58', '#a67f4e', { hard: 0.6, drop: 'planks' });
defBlock(B.BERRY, 'Berry Bush', '#3f8f3a', '#9a2f3f', { hard: 0.25, drop: 'berry', transparent: true }); // a bush of blobs: the ground and walls round it stay drawn
defBlock(B.GLASS, 'Glass', '#cfe9f5', '#c4e2f0', { hard: 0.3, drop: 'glass', transparent: true });
defBlock(B.CAMPFIRE, 'Camp Fire', '#7af5ff', '#6a6a70', { solid: false, hard: Infinity, emissive: true, partial: true, transparent: true });
defBlock(B.IRONWALL, 'Iron Wall', '#8f98a6', '#7d8694', { hard: 2.4, drop: 'ironwall' });
defBlock(B.VOIDWALL, 'Voidsteel Wall', '#5a3f8a', '#44306b', { hard: 3.2, drop: 'voidwall', emissive: true });
defBlock(B.GLOWWORM, 'Glowworm', '#d8ff6a', '#a8d040', { solid: false, hard: 0.05, drop: 'glowworm', emissive: true, partial: true, transparent: true });
defBlock(B.BERRYLEAF, 'Berry Leaves', '#6a8f3a', '#8a4a3a', { hard: 0.2, drop: 'berry', transparent: true });
defBlock(B.DOOR, 'Door', '#9a7646', '#8a6a3c', { hard: 0.8, drop: 'door', partial: true, transparent: true });
defBlock(B.DOOR_OPEN, 'Open Door', '#9a7646', '#8a6a3c', { solid: false, hard: 0.8, drop: 'door', partial: true, transparent: true });
defBlock(B.PORTAL, 'Portal', '#7ad7ff', '#3b3f5c', { hard: Infinity, emissive: true, partial: true, transparent: true });
defBlock(B.STATUE, 'Statue', '#9a9aa0', '#8a8a90', { hard: 0.8, partial: true, transparent: true }); // rendered as an entity; the block only gives it a footprint
defBlock(B.CHEST, 'Chest', '#a0783c', '#7a5a2c', { hard: 0.7, drop: 'chest', partial: true, transparent: true });
// the Moon: selenite (pale crystal in the rock), tycho (blue-grey metal), starsalt (a teal crust on the crater floors), moonglow (the aliens' lamps)
defBlock(B.SELENITE, 'Selenite', '#8e8e97', '#85858e', { hard: 1.5, drop: 'selenite' });
defBlock(B.TYCHO, 'Tycho Ore', '#8e8e97', '#85858e', { hard: 1.7, drop: 'tycho' });
defBlock(B.STARSALT, 'Starsalt', '#5ef0e0', '#3cc0b8', { hard: 0.6, drop: 'starsalt', emissive: true });
defBlock(B.MOONGLOW, 'Moonglow', '#b8ff6a', '#7ad040', { solid: false, hard: 0.3, drop: 'moonlamp', emissive: true, partial: true, transparent: true });
defBlock(B.REGOLITH, 'Regolith', '#a3a3ab', '#8b8b93', { hard: 0.4, drop: 'gravel' });
// Halo: amber in the rock, sulfur crusts, ring shards fallen from the sky, brine pools that eat skin
defBlock(B.AMBER, 'Amber', '#c9a45a', '#b8944e', { hard: 1.3, drop: 'amber' });
defBlock(B.SULFUR, 'Sulfur', '#e8d84a', '#cbb93c', { hard: 0.6, drop: 'sulfur' });
defBlock(B.RINGSHARD, 'Ring Shard', '#fff0c0', '#ffd890', { hard: 1.8, drop: 'ringshard', emissive: true });
defBlock(B.BRINE, 'Brine', '#b8d050', '#a0c040', { solid: false, fluid: true, transparent: true });
defBlock(B.DUNE, 'Dune Sand', '#e2c374', '#d4b468', { hard: 0.35, drop: 'sand' });
defBlock(B.SALTCRUST, 'Salt Crust', '#f0ead8', '#d8d0b8', { hard: 0.5, drop: 'sulfur' });
// the sea floor: coral in three colours and the rare pearl coral
defBlock(B.CORAL_R, 'Red Coral', '#ff5a6a', '#d83a4a', { hard: 0.6, drop: 'coral', partial: true, transparent: true });
defBlock(B.CORAL_B, 'Blue Coral', '#4a7aff', '#3a5ad0', { hard: 0.6, drop: 'coral', partial: true, transparent: true });
defBlock(B.CORAL_Y, 'Gold Coral', '#ffc040', '#e0a030', { hard: 0.6, drop: 'coral', partial: true, transparent: true });
defBlock(B.PEARLCORAL, 'Pearl Coral', '#fff6ff', '#e8dcf0', { hard: 0.9, drop: 'pearl', partial: true, transparent: true, emissive: true });
// treasure and the lost world
defBlock(B.GOLD, 'Gold Ore', '#8e8e97', '#85858e', { hard: 1.6, drop: 'gold' });
defBlock(B.DIAMOND, 'Diamond Ore', '#8e8e97', '#85858e', { hard: 2.2, drop: 'diamond' });
defBlock(B.FERN, 'Fern', '#3f8a33', '#2f7a2a', { solid: false, hard: 0.15, drop: 'frond', partial: true, transparent: true });
defBlock(B.SELGLASS, 'Selenite Glass', '#dff4ff', '#cfeafc', { hard: 0.5, drop: 'selglass', transparent: true });
defBlock(B.EMBERLIGHT, 'Ember Window', '#ff9a3a', '#ff7a1a', { hard: Infinity, emissive: true }); /* a slot in a fortress wall with fire behind it */
defBlock(B.FORTSTONE, 'Fortress Stone', '#5c5470', '#4e4762', { hard: Infinity });
defBlock(B.THORN, 'Thorn Wall', '#3a5a22', '#2a4418', { hard: Infinity, transparent: true }); // drawn as a tangle of vines
defBlock(B.DEADGATE, 'Dead Gate', '#5a6670', '#46525c', { hard: Infinity });
defBlock(B.RUBBLE, 'Rubble', '#8a7a66', '#6e6050', { hard: Infinity, transparent: true }); // drawn as a heap of stones
defBlock(B.TARGET, 'Target', '#f2ede0', '#f2ede0', { hard: 0.5, drop: 'target' });
defBlock(B.BALLOON, 'Balloon', '#e8323c', '#d42a34', { hard: 0.05, drop: null });
defBlock(B.LADDER, 'Ladder', '#a07a44', '#8a6a3c', { solid: false, hard: 0.3, drop: 'ladder', partial: true, transparent: true });
defBlock(B.INCUBATOR, 'Incubator', '#7ad7ff', '#2c3e50', { hard: Infinity, emissive: true, transparent: true }); // a brass drum under a glass bell: drawn as a shape
// the living world: conifer needles, palm fronds, birch bark, boulders, mushrooms, wildflowers, pebbles
defBlock(B.NEEDLES, 'Needles', '#2f6a4a', '#2a5e42', { hard: 0.2, drop: 'frond', transparent: true });
defBlock(B.FROND, 'Palm Frond', '#4f9c3f', '#479038', { hard: 0.2, drop: 'frond', partial: true, transparent: true });
defBlock(B.BIRCHLOG, 'Birch Log', '#e8e4d8', '#d8d4c8', { hard: 0.6, drop: 'wood' });
defBlock(B.PALMLOG, 'Palm Trunk', '#a08858', '#8a6e46', { hard: 0.6, drop: 'wood' });
// the towns: pitched roofs (a wedge that leans toward the ridge), plastered and timbered walls, cobbles, lamp posts, flower boxes
defBlock(B.TILES, 'Roof Tiles', '#c9623a', '#b25434', { hard: 0.5, drop: 'planks', transparent: true });
defBlock(B.SLATE, 'Slate Roof', '#55606e', '#4a5462', { hard: 0.5, drop: 'planks', transparent: true });
defBlock(B.THATCH, 'Thatch', '#c39c54', '#a88847', { hard: 0.3, drop: 'frond', transparent: true });
defBlock(B.HALFTIMBER, 'Timber-framed Wall', '#f3e3bd', '#eedbb0', { hard: 0.8, drop: 'planks' });
defBlock(B.HALFTIMBER_O, 'Timber-framed Wall', '#ecd096', '#e6c88c', { hard: 0.8, drop: 'planks' });
defBlock(B.HALFTIMBER_W, 'Timber-framed Wall', '#f8f2e4', '#f2ecdc', { hard: 0.8, drop: 'planks' });
defBlock(B.GLOWLINE, 'Glow Line', '#b8ff6a', '#7ad040', { solid: false, hard: 0.1, drop: null, emissive: true, partial: true, transparent: true });
defBlock(B.HALOWALL, 'Sandstone Wall', '#dcb478', '#d6ae72', { hard: 1.0, drop: 'stone' });
defBlock(B.SALTROOF, 'Whitewashed Roof', '#f4eedc', '#e2d9c0', { hard: 0.5, drop: 'sulfur', transparent: true });
defBlock(B.CHIMNEY, 'Chimney Pots', '#b9583c', '#c9623a', { hard: 0.8, drop: 'stone', partial: true, transparent: true });
defBlock(B.FALLS, 'Waterfall', '#b8dcf8', '#ffffff', { solid: false, hard: 99, drop: null, partial: true, transparent: true });
defBlock(B.SAILS, 'Windmill Sails', '#efe6cf', '#7a5632', { solid: false, hard: 0.4, drop: 'planks', partial: true, transparent: true });
defBlock(B.BRICK, 'Brick', '#ab6248', '#a45c43', { hard: 1.0, drop: 'stone' });
defBlock(B.PLASTER, 'Plaster', '#f3e3bd', '#eedbb0', { hard: 0.6, drop: 'planks' });
defBlock(B.BEAM, 'Timber Beam', '#4c3626', '#443022', { hard: 0.6, drop: 'planks' });
defBlock(B.LAMP, 'Lamp Post', '#ffd36a', '#3a3a40', { solid: false, hard: 0.3, drop: 'torch', emissive: true, partial: true, transparent: true });
defBlock(B.COBBLE, 'Cobbles', '#9a9080', '#8c8272', { hard: 0.9, drop: 'stone' });
defBlock(B.PALISADE, 'Palisade', '#8a6a3c', '#6e5230', { hard: 0.7, drop: 'wood', transparent: true }); // two pointed posts per block
defBlock(B.MASONRY, 'Dressed Stone', '#aaa59b', '#9e9990', { hard: 1.0, drop: 'stone' });
defBlock(B.FOUNTAIN, 'Fountain', '#9aa0a8', '#8a9098', { hard: Infinity, partial: true, transparent: true }); // the centre block draws the whole fountain
defBlock(B.BASIN, 'Fountain Basin', '#9aa0a8', '#8a9098', { hard: Infinity, partial: true, transparent: true }); // the basin's footprint: solid to walk against, drawn by the fountain
defBlock(B.AWNING, 'Awning', '#d04a4a', '#e8e0d0', { hard: 0.3, drop: 'planks', partial: true, transparent: true });
defBlock(B.BANNER, 'Banner', '#b8303a', '#8a2030', { solid: false, hard: 0.2, drop: 'planks', partial: true, transparent: true });
defBlock(B.SLIT, 'Arrow Slit', '#aaa59b', '#9e9990', { hard: 1.0, drop: 'stone' }); // dressed stone with a slit cut in it
defBlock(B.TIPI, 'Tipi', '#c8a878', '#b89868', { solid: false, hard: Infinity, partial: true, transparent: true }); // the centre of a tipi: the block draws the whole tent
defBlock(B.LODGE, 'Lodge', '#c8a878', '#b89868', { solid: false, hard: Infinity, partial: true, transparent: true }); // the chief's lodge: a big tipi
defBlock(B.HIDE, 'Hide Wall', '#c8a878', '#b89868', { hard: Infinity, partial: true, transparent: true }); // a tipi's footprint: solid to walk against, drawn by the tipi
defBlock(B.FENCE, 'Rail Fence', '#a07a44', '#75522c', { hard: 0.5, drop: 'wood', partial: true, transparent: true });
defBlock(B.FIREPIT, 'Fire Pit', '#ff9a3a', '#6a6a70', { solid: false, hard: Infinity, emissive: true, partial: true, transparent: true });
defBlock(B.TOTEM, 'Totem', '#a07a44', '#75522c', { hard: Infinity, partial: true, transparent: true });
defBlock(B.RAIL, 'Rail', '#6a6a70', '#5a4a30', { solid: false, hard: 0.4, drop: 'iron', partial: true, transparent: true });
defBlock(B.TRACK, 'Railway', '#6a6a70', '#5a4a30', { solid: false, hard: 0.6, drop: 'iron', partial: true, transparent: true }); // the line between towns: it lies on the land and follows it
// Atlantis: its stone, the glass of its dome and its lights only say where you can walk and what stops you. None of them is ever drawn as a block:
// the mesher draws the whole city as smooth shapes. None of them can be dug.
defBlock(B.ATLAN, 'Pearlstone', '#dfe9ee', '#c9d8e0', { hard: Infinity });
defBlock(B.AGLASS, 'Dome Glass', '#bfeaf5', '#bfeaf5', { hard: Infinity, transparent: true });
defBlock(B.ALIGHT, 'Pearl Light', '#bff4ff', '#bff4ff', { solid: false, hard: Infinity, emissive: true, partial: true, transparent: true });
defBlock(B.GATE, 'Gateway', '#a07a44', '#75522c', { solid: false, hard: Infinity, drop: null, partial: true, transparent: true }); // the mark at the middle of a town gate: the mesher draws the whole head of the gateway from it, beam and roof or arch and battlements, after the wall it stands in
defBlock(B.MEGA, 'Standing Stone', '#8f8a80', '#7f7a70', { hard: Infinity, drop: null, transparent: true }); // a great stone set up by somebody long ago: solid, never drawn as a block, the mesher draws the whole gateway
defBlock(B.BOOKS, 'Bookshelf', '#e5edf2', '#c9d6de', { hard: Infinity, drop: null }); // a shelf of books you can take down and read: drawn by whatever building it stands in
defBlock(B.JLOG, 'Jungle Trunk', '#8a6a44', '#5f4630', { hard: Infinity }); // the trees of the Lost World are too big for a hatchet. Never drawn as a block: the mesher draws each tree whole
defBlock(B.BARREL, 'Barrel', '#9a6a3a', '#7a4f28', { hard: 0.5, drop: 'planks', partial: true, transparent: true });
defBlock(B.MIRROR, 'Beam Mirror', '#cfe9f2', '#3a4250', { hard: Infinity, drop: null, partial: true, transparent: true }); // v356: a mirror (or the feed lamp) of a Moon dock's light. The block is the foot it turns on; the head is drawn by the village, turned to where it points
defBlock(B.DRUM, 'Worm Drum', '#b89a6a', '#6e4630', { hard: Infinity, drop: null, partial: true, transparent: true }); // v354: the drum at the dead end of a Halo yard. Beaten slow and even, it calls the worm up
defBlock(B.CRATE, 'Crate', '#b89058', '#96703e', { hard: 0.5, drop: 'planks', partial: true, transparent: true });
defBlock(B.BUNTING, 'Bunting', '#e8c040', '#d04a4a', { solid: false, hard: 0.1, drop: null, partial: true, transparent: true });
defBlock(B.SIGNPOST, 'Signpost', '#a07a44', '#75522c', { solid: false, hard: 0.4, drop: 'planks', partial: true, transparent: true });
defBlock(B.PLANTER, 'Planter', '#4f9c3f', '#b8643a', { hard: 0.3, drop: 'frond', partial: true, transparent: true });
defBlock(B.CART, 'Mine Cart', '#5a5a60', '#4a4a50', { hard: 0.8, drop: 'iron', partial: true, transparent: true });
defBlock(B.ROPEBRIDGE, 'Rope Bridge', '#a8824a', '#8a6a3c', { hard: Infinity, transparent: true }); // a walkway of slats with rope rails, drawn at the top of its block
defBlock(B.WEAVE, 'Woven Wall', '#d2b274', '#b8935a', { hard: 0.4, drop: 'frond' }); // the reef folk weave their walls from palm
defBlock(B.SAIL, 'Woven Sail', '#8fd6c2', '#5fae9c', { hard: 0.3, drop: 'frond', transparent: true }); // a roof block, sea-green: their roofs are stretched sails
defBlock(B.FLOWERBOX, 'Flower Box', '#d04a5a', '#6a4a2c', { solid: false, hard: 0.2, drop: 'frond', partial: true, transparent: true }); // the mesher draws a whole palm from the lowest trunk block: a curved trunk, a crown of fronds, coconuts
defBlock(B.BOULDER, 'Boulder', '#8e9197', '#86898f', { hard: 0.9, drop: 'stone', partial: true, transparent: true });
defBlock(B.MUSHROOM, 'Mushroom', '#c84a3a', '#e8dcc8', { solid: false, hard: 0.1, drop: 'berry', partial: true, transparent: true });
defBlock(B.FLOWERS, 'Wildflowers', '#e8d040', '#4f9c3f', { solid: false, hard: 0.1, drop: 'frond', partial: true, transparent: true });
defBlock(B.PEBBLES, 'Pebbles', '#8e9197', '#86898f', { solid: false, hard: 0.2, drop: 'stone', partial: true, transparent: true });

// blocks that light their surroundings, and how far
const LIGHT_R = { [B.TORCH]: 10, [B.CAMPFIRE]: 14, [B.FIREPIT]: 13, [B.MOONGLOW]: 12, [B.RINGSHARD]: 10, [B.PEARLCORAL]: 8, [B.INCUBATOR]: 9, [B.LAMP]: 12, [B.ALIGHT]: 14 };
const LIGHT_K = { [B.MOONGLOW]: 1 }; /* the colour of the light a thing throws: 1 is cold (pale mint), anything else is firelight */
// blocks the sky light passes through when working out how deep a column is
const SKY_CLEAR = { [B.CLOUD]: 1, [B.ROPEBRIDGE]: 1, /* v345: a scrap of cloud or a rope bridge overhead is not a cave roof: the Tangle's scraps hang 20 blocks over the land, and by the nine-block rule everything under them (leaves, the ground, the sea) went black */ [B.TRACK]: 1, [B.GLOWLINE]: 1, [B.CHIMNEY]: 1, [B.FALLS]: 1, [B.BUNTING]: 1, [B.SIGNPOST]: 1, [B.SAILS]: 1, [B.LAMP]: 1, [B.FLOWERBOX]: 1, [B.RAIL]: 1, [B.BANNER]: 1, [B.BASIN]: 1, [B.FOUNTAIN]: 1, [B.TIPI]: 1, [B.LODGE]: 1, [B.HIDE]: 1, [B.FENCE]: 1, [B.FIREPIT]: 1, [B.TOTEM]: 1, [B.FROND]: 1, [B.MUSHROOM]: 1, [B.FLOWERS]: 1, [B.PEBBLES]: 1, [B.LADDER]: 1, [B.TORCH]: 1, [B.GLASS]: 1, [B.SELGLASS]: 1, [B.CAMPFIRE]: 1, [B.MOONGLOW]: 1, [B.GLOWWORM]: 1, [B.FERN]: 1, [B.PORTAL]: 1, [B.BERRY]: 1, [B.RINGSHARD]: 1, [B.AGLASS]: 1, [B.ALIGHT]: 1, [B.GATE]: 1 };
const isSolid = (id) => BLOCKS[id].solid;
const isLeaf = (id) => id === B.LEAVES || id === B.BERRYLEAF || id === B.NEEDLES;
const isTrunk = (id) => id === B.LOG || id === B.BIRCHLOG || id === B.PALMLOG || id === B.JLOG;
const isTreeBlock = (id) => isLeaf(id) || isTrunk(id) || id === B.FROND || id === B.CACTUS; // what a felled crown may take away
const isOpaque = (id) => BLOCKS[id].solid && !BLOCKS[id].partial && !BLOCKS[id].transparent;

const BIOME = { PLAINS: 0, FOREST: 1, DESERT: 2, SNOW: 3, SWAMP: 4, MOUNTAIN: 5, OCEAN: 6, MARE: 7, HIGHLANDS: 8, CRATER: 9, DUNES: 10, FLATS: 11, MESA: 12, LOSTWORLD: 13 };
const BIOME_NAME = ['Plains', 'Forest', 'Desert', 'Snowfield', 'Swamp', 'Mountains', 'Ocean', 'Mare', 'Highlands', 'Crater', 'Dunes', 'Saltflats', 'Mesa', 'Lost World'];
// World presets: the same generator with different settings. Earth is the default; every other body is a preset.
// villages: how dense the villages are (nc cells across the map) and the id prefix; zoneBase: how hard the wild is before distance; legend: the one creature of the body
const PRESETS = {
  earth: { id: 'earth', name: 'Earth', gravity: 1, water: true, trees: true, skyIslands: true, weather: true, seedXor: 0, arrival: null, villages: { nc: 64, prefix: '', style: 'land' }, fisher: true, founding: true, zoneBase: 0, lostWorld: true, reefs: true },
  moon: { id: 'moon', name: 'the Moon', gravity: 0.38, water: false, trees: false, skyIslands: false, weather: false, seedXor: 0x100D, craters: true, spires: true, flatDay: 0.85, airless: true,
    palette: { [B.GRASS]: ['#a3a3ab', '#8b8b93'], [B.DIRT]: ['#80808a', '#76767f'], [B.STONE]: ['#8e8e97', '#85858e'], [B.SAND]: ['#bcbcc3', '#b0b0b7'], [B.GRAVEL]: ['#6f6f78', '#65656e'], [B.SNOW]: ['#e4e4ea', '#d4d4da'], [B.MOSS]: ['#9d9da6', '#8d8d96'] },
    sky: [0.01, 0.01, 0.03], fogMul: 1, biomes: 'moon', villages: { nc: 96, prefix: 'm', style: 'alien' }, zoneBase: 84, /* you leave Earth with Kin near 90 (the Citadel's two are 90 and 95): the Moon starts just under that and climbs */ legend: { name: 'Lunarch', level: 180, elem: 'Light', shape: 'floater', zone: 20 }, worms: true, people: 'alien' },
  halo: { id: 'halo', name: 'Halo', gravity: 0.72, water: false, brine: true, brineLevel: 40, trees: false, skyIslands: false, weather: false, seedXor: 0x4A10, craters: false, spires: false, airless: true,
    palette: { [B.GRASS]: ['#d9b96a', '#b9955a'], [B.DIRT]: ['#b08a4c', '#9c7a42'], [B.STONE]: ['#b49a6a', '#a68c5e'], [B.SAND]: ['#e2c374', '#d4b468'], [B.GRAVEL]: ['#9a8458', '#8a7650'], [B.SNOW]: ['#f0ead8', '#d8d0b8'], [B.MOSS]: ['#b4a060', '#a08c54'], [B.BASALT]: ['#5a4a3a', '#4a3c30'] },
    skyNoon: [0.95, 0.78, 0.42], skyNight: [0.08, 0.05, 0.03], skyDusk: [0.98, 0.55, 0.25], fogMul: 0.85, biomes: 'halo', villages: { nc: 80, prefix: 'h', style: 'halo' }, zoneBase: 120, /* and Halo starts where the Moon's cities leave off */ legend: { name: 'Halcyre', level: 200, elem: 'Spark', shape: 'bird', zone: 30 }, ringfall: true, people: 'halo' },
};
let ACTIVE_PRESET = PRESETS.earth;

class Chunk {
  constructor(cx, cz) {
    this.cx = cx; this.cz = cz;
    this.blocks = new Uint8Array(CH * CH * WH);
    this.tops = new Uint8Array(CH * CH);   // highest non-air, non-leaf block per column below the sky band (for sky light)
    this.topsSky = new Uint8Array(CH * CH); // same for the sky-island band (y >= SKY_SPLIT)
    this.biome = new Uint8Array(CH * CH);
    this.tint = new Float32Array(CH * CH * 3); // grass tint per column
    this.wear = new Uint8Array(CH * CH); // how trodden the ground is (a footpath runs here): 0..255
    this.dirty = true;
    this.mesh = null;
    this.generated = false;
  }
  idx(lx, ly, lz) { return (lx * CH + lz) * WH + ly; }
  get(lx, ly, lz) { return this.blocks[(lx * CH + lz) * WH + ly]; }
  set(lx, ly, lz, id) { this.blocks[(lx * CH + lz) * WH + ly] = id; }
  recomputeTop(lx, lz) {
    const base = (lx * CH + lz) * WH;
    let y = SKY_SPLIT - 1;
    /* v345: a thing that stands high in the open on a stem (the deck in the Skyroot's crown, twenty blocks up) is not a roof over the land. Counted as one, everything under it deeper than nine blocks was unlit:
       the tree's lower leaves, its perches and the rungs between were drawn BLACK in daylight. Where Sky says so the search for cover starts under that thing */
    if (typeof Sky !== 'undefined' && Sky.skyCap) { const cap = Sky.skyCap(this.cx * CH + lx, this.cz * CH + lz); if (cap > 0 && cap < y) y = cap; }
    for (; y > 0; y--) { const b = this.blocks[base + y]; if (b !== B.AIR && !isLeaf(b) && !SKY_CLEAR[b]) break; }
    this.tops[lx * CH + lz] = y;
    let ys = WH - 1;
    for (; ys >= SKY_SPLIT; ys--) { const b = this.blocks[base + ys]; if (b !== B.AIR && !isLeaf(b) && !SKY_CLEAR[b]) break; }
    this.topsSky[lx * CH + lz] = ys < SKY_SPLIT ? SKY_SPLIT - 1 : ys;
  }
  topFor(lx, y, lz) { return y >= SKY_SPLIT ? this.topsSky[lx * CH + lz] : this.tops[lx * CH + lz]; }
}

class World {
  constructor(seed, preset) {
    this.preset = preset || PRESETS.earth; ACTIVE_PRESET = this.preset;
    if (this.preset.palette && !this.preset.paletteRgb) { this.preset.paletteRgb = {}; for (const k in this.preset.palette) this.preset.paletteRgb[k] = this.preset.palette[k].map(U.hexToRgb); }
    this.seed = ((seed >>> 0) ^ (this.preset.seedXor || 0)) >>> 0;
    this.chunks = new Map();
    this.edits = new Map();       // wrapped key -> block id (player changes, persist around the wrap)
    this.torches = new Map();     // key -> [x,y,z,(radius)] placed light sources
    this.statues = new Map();     // key -> statue object (a Kin turned into an object)
    this.time = 0.28;             // 0..1 day fraction (0.28 = morning; noon is 0.5)
    const r = U.rng(this.seed ^ 0x5151);
    this.spawn = null;            // set by findSpawn()
    this.heart = null;            // core heart position
    this.heartAngle = r() * Math.PI * 2;
    // the Lost World sits on the far side of the wrap from the origin (where the camp is found), its tunnel on a seeded bearing
    if (this.preset.lostWorld) {
      const a = r() * Math.PI * 2;
      this.lost = { x: Math.round(WORLD_W / 2 + (r() - 0.5) * 400), z: Math.round(WORLD_W / 2 + (r() - 0.5) * 400), inner: 118, rim: 150, angle: a, batter: 2.2, flank: 26 }; // batter: how far the foot of the wall stands in from its top; flank: how wide the shoulder is that it comes down in outside
    }
  }
  // the Lost World tunnel: a straight cut through the rim, from the outside slope to the plateau floor
  // where the lamps of the Lost World's tunnel stand: [x, y, z, side] in world coordinates, y the height of the flame
  lostLamps() { const T = this.lostTunnel(), out = []; if (!T) return out; let m = 0;
    for (let k = T.pa + 3; k <= T.pb - 2; k += 7, m++) { const sd = m % 2 ? 1 : -1; out.push([T.ax + T.ix * k - T.iz * sd * 3.0, T.ya + (T.yb - T.ya) * (k / T.len) + 4.2, T.az + T.iz * k + T.ix * sd * 3.0, sd, k]); }
    return out; }
  // is this point in the way through to the Lost World (the bore under the hill, between its two gateways)?
  inLostTunnel(x, y, z) { const L = this.lost; if (!L) return false; const W = WORLD_W, dx = ((x - L.x) % W + W * 1.5) % W - W / 2, dz = ((z - L.z) % W + W * 1.5) % W - W / 2, d = Math.hypot(dx, dz); if (d < L.inner - 8 || d > L.rim + 12) return false;
    const T = this.lostTunnel(); if (!T) return false; const px = ((x - T.ax) % W + W * 1.5) % W - W / 2, pz = ((z - T.az) % W + W * 1.5) % W - W / 2, k = px * T.ix + pz * T.iz, lat = Math.abs(-px * T.iz + pz * T.ix); if (k < T.pa - 2.5 || k > T.pb + 2.5 || lat > 3.6) return false;
    const fy = T.ya + (T.yb - T.ya) * (k / T.len); return y > fy - 1.5 && y < fy + 8; }
  /* whether a point is inside the arch the tunnel is drawn as (the drawn bore is narrower than the rock cut for it), with a margin. The same profile as the renderer's rings:
     a flattened half-ellipse from a foot just under the floor to a crown four to six blocks up. Points outside the run of the tunnel are not judged here */
  inLostBore(x, y, z, m = 0.3) { const T = this.lost && this.lostTunnel(); if (!T) return true; const W = WORLD_W, px = ((x - T.ax) % W + W * 1.5) % W - W / 2, pz = ((z - T.az) % W + W * 1.5) % W - W / 2, k = px * T.ix + pz * T.iz, lat = -px * T.iz + pz * T.ix;
    if (k < T.pa - 1.5 || k > T.pb + 1.5 || Math.abs(lat) > 6) return true;
    const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, f = T.ya + (T.yb - T.ya) * (k / T.len) + 1, w = ss(T.pa + 0.5, T.pa + 4.5, k) * (1 - ss(T.pb - 4.5, T.pb - 0.5, k)), crown = f + 4.4 + 1.4 * w, foot = f - 0.9;
    const t = (y - foot) / (crown - foot); if (t <= 0 || t >= 1) return false; const sn = Math.pow(t, 1 / 0.72), half = Math.pow(Math.max(0, 1 - sn * sn), 0.25) * 3.12;
    return Math.abs(lat) < half - m && y < crown - m; }
  // the Lost World is kept whole: the dome, everything inside it, the tunnel and its landing. No digging, no building
  lostKeep(x, z) { const L = this.lost; if (!L) return false; const W = WORLD_W, dx = ((x + 0.5 - L.x) % W + W * 1.5) % W - W / 2, dz = ((z + 0.5 - L.z) % W + W * 1.5) % W - W / 2, d = Math.hypot(dx, dz); if (d <= L.rim + 1) return true; if (d > L.rim + 30) return false;
    const T = this.lostTunnel(); if (!T) return false; const px = ((x + 0.5 - T.ax) % W + W * 1.5) % W - W / 2, pz = ((z + 0.5 - T.az) % W + W * 1.5) % W - W / 2, k = px * T.ix + pz * T.iz; return k > -9 && Math.abs(-px * T.iz + pz * T.ix) < 9; }
  lostTunnel() {
    if (!this.lost || this.lost.tunnel) return this.lost ? this.lost.tunnel : null;
    const L = this.lost;
    // the outside mouth must open onto dry land: turn the bearing until it does
    let best = null;
    for (let k = 0; k < 36; k++) {
      const ang = L.angle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 18);
      const ux = Math.cos(ang), uz = Math.sin(ang);
      const ax = Math.round(L.x + ux * (L.rim + 6)), az = Math.round(L.z + uz * (L.rim + 6));
      const h = this.colInfo(ax, az).h; const h2 = this.colInfo(Math.round(L.x + ux * (L.rim + 14)), Math.round(L.z + uz * (L.rim + 14))).h;
      if (h > SEA + 2 && h2 > SEA + 2) { best = { ang, ux, uz, ax, az, ya: h }; break; }
      if (!best || h > best.ya) best = { ang, ux, uz, ax, az, ya: h };
    }
    const { ux, uz, ax, az } = best; const ya = Math.max(best.ya, SEA + 1); // a plateau ringed by sea: the mouth stands just above the water, a step up from a swim
    const bx = Math.round(L.x + ux * (L.inner - 4)), bz = Math.round(L.z + uz * (L.inner - 4)); // inside mouth
    const yb = this.colInfo(bx, bz).h;
    // where the way goes under the hill at each end: a gateway of standing stones is set up just outside each
    const len = Math.hypot(bx - ax, bz - az), ix = (bx - ax) / len, iz = (bz - az) / len, under = (k) => this.colInfo(Math.round(ax + ix * k), Math.round(az + iz * k)).h >= Math.round(U.lerp(ya, yb, k / len)) + 6;
    let pa = 3, pb = Math.round(len) - 3; for (let k = 2; k <= len; k++) if (under(k)) { pa = k; break; } for (let k = Math.round(len); k >= 0; k--) if (under(k)) { pb = k; break; }
    L.tunnel = { ax, az, bx, bz, ya, yb, ux, uz, len, ix, iz, pa, pb };
    return L.tunnel;
  }
  key(cx, cz) { return cx + ',' + cz; }

  // ----- column info -----
  colInfo(x, z) {
    const s = this.seed, P = WORLD_W;
    const temp = U.fbm2(x + 1000, z, 1024, 3, s + 11, P);
    const moist = U.fbm2(x, z + 2000, 1024, 3, s + 23, P);
    const cont = U.fbm2(x, z, 512, 5, s + 37, P);
    const hills = U.fbm2(x, z, 64, 3, s + 41, P);
    let h = 40 + (cont - 0.5) * 48 + (hills - 0.5) * 16;
    let mountain = 0;
    if (cont > 0.64) { mountain = (cont - 0.64) * 160; h += mountain; }
    let crag = 0, cragRim = false, river = false;
    if (this.preset.id === 'earth') { /* Earth's land has shape, and all of it can be walked: mountains break into ridges, uplands step down in shelves, the desert rises in broad mesas, parts of the coast stand up in bluffs. Every one of them is a slope, never a wall: the land is drawn as one smooth skin, so a sudden drop of many blocks would bury whoever stands at its foot */
      const ss = (a, b, v) => { const t = U.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
      if (mountain > 0) { const rg = 1 - Math.abs(U.fbm2(x, z, 90, 3, s + 43, P) - 0.5) * 2; h += (rg - 0.55) * Math.min(1, mountain / 10) * 16; }
      const tm = U.vnoise2(x, z, 140, P, s + 45);
      if (tm > 0.6 && h > SEA + 5) { const k = Math.min(1, (tm - 0.6) / 0.08) * Math.min(1, (h - SEA - 5) / 3), step = 5, f = (h / step) % 1, e = Math.max(0, (f - 0.45) / 0.55), hq = Math.floor(h / step) * step + step * e * e * (3 - 2 * e); h += (hq - h) * k; }
      { const w = ss(0.62, 0.65, temp) * ss(0.47, 0.44, moist) * U.clamp((h - SEA - 3) / 3, 0, 1); if (w > 0) h += ss(0.62, 0.76, U.vnoise2(x, z, 110, P, s + 47)) * 8 * w; }
      { const w = ss(SEA + 0.5, SEA + 3.5, h) * (1 - ss(SEA + 5, SEA + 9, h)); if (w > 0) h += ss(0.6, 0.72, U.vnoise2(x, z, 120, P, s + 49)) * 4 * w; }
      if (h > SEA + 2 && mountain < 10) { /* knolls: here and there a rounded hill stands out of the meadow, rock showing through the turf on its flanks */
        const CW = 44, xm = U.mod(x, WORLD_W), zm = U.mod(z, WORLD_W), cxi = Math.floor(xm / CW), czi = Math.floor(zm / CW);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ci = cxi + a, cj = czi + b; const k0 = U.hash3(ci, 31, cj, s + 961); if (k0 > 0.42) continue;
          const px = (ci + 0.2 + 0.6 * U.hash3(ci, 32, cj, s + 962)) * CW, pz = (cj + 0.2 + 0.6 * U.hash3(ci, 33, cj, s + 963)) * CW; const dd = Math.hypot(xm - px, zm - pz); if (dd > 17) continue;
          const k1 = U.hash3(ci, 34, cj, s + 964); const hh = 3 + Math.floor(U.hash3(ci, 35, cj, s + 966) * 3); const r0 = 1.5 + k1 * 2.5, r1 = r0 + hh * 2 + 1; /* the flank runs out over twice its height: never steeper than a walk */
          const e = U.clamp((r1 - dd - (U.vnoise2(x, z, 7, P, s + 965) - 0.5)) / (r1 - r0), 0, 1), c = hh * e * e * (3 - 2 * e) * U.clamp((h - SEA - 2) / 3, 0, 1) * U.clamp((10 - mountain) / 4, 0, 1); /* fading out toward the shore and the mountains, so it never ends in a step */
          if (c > crag) { crag = c; cragRim = e > 0.22 && e < 0.9 && U.vnoise2(x, z, 3.5, P, s + 967) > 0.44; } }
        h += crag; }
      if (crag < 1.5 && mountain < 3 && h > SEA - 1 && h < SEA + 8) { /* rivers: slow water winding through the lowlands at sea level in a shallow valley, fading out where the land climbs */
        const rw = Math.abs(U.fbm2(x, z, 260, 2, s + 971, P) - 0.5); if (rw < 0.05) { const kk = (1 - ss(0.012, 0.05, rw)) * U.clamp((SEA + 8 - h) / 5, 0, 1) * U.clamp(1 - mountain / 3, 0, 1) * U.clamp(1 - crag / 1.5, 0, 1); h += (SEA - 2 - h) * kk; if (kk > 0.05) river = true; } }
    }
    if (this.preset.craters) {
      // bowls punched into the highlands
      const cr = U.vnoise2(x, z, 48, P, s + 61);
      if (cr > 0.72) h -= (cr - 0.72) * 90;
      h += 6;
    }
    h = Math.round(U.clamp(h, 18, 82));
    let biome;
    if (this.preset.biomes === 'moon') {
      biome = h < 44 ? BIOME.MARE : (U.vnoise2(x, z, 48, P, s + 61) > 0.72 ? BIOME.CRATER : BIOME.HIGHLANDS);
      const sky = 0; return { h, biome, temp, moist, sky };
    }
    if (this.preset.biomes === 'halo') {
      // Halo: amber dunes in long ridges, low salt flats pooled with brine, and flat-topped mesas with sheer sides
      const m = U.vnoise2(x, z, 160, P, s + 63);
      const ridge = 1 - Math.abs(U.vnoise2(x, z, 26, P, s + 65) - 0.5) * 2;
      const ss = (a, b, v) => { const t = U.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
      const flatsH = 38 + (hills - 0.5) * 5 + (cont - 0.5) * 4, dunesH = 45 + (hills - 0.5) * 12 + ridge * 7 + (cont - 0.5) * 10;
      let hh = U.lerp(flatsH, dunesH, ss(0.4, 0.44, temp)); biome = temp < 0.42 ? BIOME.FLATS : BIOME.DUNES; /* the flats run up into the dunes, and the mesas stand on steep slopes: nothing here is a wall, because the land is drawn as one smooth skin */
      if (m > 0.58) { hh = U.lerp(hh, 67 + (hills - 0.5) * 4, ss(0.58, 0.74, m)); if (m > 0.66) biome = BIOME.MESA; }
      h = Math.round(U.clamp(hh, 18, 82));
      return { h, biome, temp, moist, sky: 0 };
    }
    if (this.preset.lostWorld) {
      // the Lost World: a jungle plateau ringed by cliffs on the far side of the world, reached only through a tunnel
      const L = this.lost; const ddx = U.mod(x - L.x + P / 2, P) - P / 2, ddz = U.mod(z - L.z + P / 2, P) - P / 2; const d = Math.hypot(ddx, ddz);
      if (d < L.rim) {
        const topH = 80 - Math.round((hills - 0.5) * 4), floorH = 56 + Math.round((hills - 0.5) * 10 + (cont - 0.5) * 4);
        if (d < L.inner - L.batter) { h = floorH;
          // rivers wind across the plateau: slow, brown-green, a couple of blocks deep, the banks sloping down to them. Not through the tyrant's clearing, not into the tunnel mouth, not up against the cliffs
          const rw = Math.abs(U.vnoise2(x, z, 104, P, this.seed + 811) - 0.5), rt = U.clamp((0.05 - rw) / 0.036, 0, 1); let rk = this._tunBusy ? 0 : rt * rt * (3 - 2 * rt) * U.clamp((d - 34) / 12, 0, 1) * U.clamp((L.inner - 8 - d) / 10, 0, 1);
          if (rk > 0) { if (!L.tunnel) { this._tunBusy = true; try { this.lostTunnel(); } finally { this._tunBusy = false; } } /* the tunnel is worked out on plain ground, before any river is, so the land is the same whichever is asked for first */ if (L.tunnel) rk *= U.clamp((Math.hypot(x - L.tunnel.bx, z - L.tunnel.bz) - 10) / 8, 0, 1); }
          if (rk > 0) h = Math.round(U.lerp(h, LOST_WATER - 2, rk));
          return { h, biome: BIOME.LOSTWORLD, temp: 0.7, moist: 0.9, sky: 0, lost: true, lostRiver: rk, edge: L.inner - L.batter - d, lair: d < 7 + U.vnoise2(x, z, 5, P, this.seed + 813) * 4 }; }
        // the wall. Inside it stands all but sheer: its foot leans in a little, a staircase of rock far too tall to climb, and the mesher covers it with the cliff as it is drawn
        if (d < L.inner) return { h: Math.round(U.lerp(floorH + 1, topH, (d - (L.inner - L.batter)) / L.batter)), biome: BIOME.MOUNTAIN, temp, moist, sky: 0, lostRim: true, rimT: 1 };
        const t = d < L.rim - L.flank ? 1 : Math.sin((L.rim - d) / L.flank * Math.PI / 2); // outside it comes down in one long rounded shoulder, like the side of a dome: never so steep that the land's own skin cannot follow it
        h = Math.round(U.lerp(h, topH, Math.min(1, t)));
        return { h, biome: BIOME.MOUNTAIN, temp, moist, sky: 0, lostRim: true, rimT: Math.min(1, t) };
      }
    }
    if (h < SEA - 2) biome = BIOME.OCEAN;
    else if (mountain > 8) biome = BIOME.MOUNTAIN;
    else if (temp < 0.36) biome = BIOME.SNOW;
    else if (temp > 0.62) biome = moist < 0.47 ? BIOME.DESERT : BIOME.SWAMP;
    else biome = moist > 0.5 ? BIOME.FOREST : BIOME.PLAINS;
    if (biome === BIOME.SWAMP && h > SEA - 1 && h < SEA + 0.6) {
      const pool = U.vnoise2(x, z, 8, P, s + 77);
      if (pool > 0.58) h = SEA - 1;
    }
    // beaches: a wider band of sand along the shore, with low dunes rolling over it
    let beach = false;
    if (!river && this.preset.water && h >= SEA - 2 && h <= SEA + 3 && (biome === BIOME.PLAINS || biome === BIOME.FOREST || biome === BIOME.DESERT || biome === BIOME.OCEAN)) {
      beach = true;
      if (h >= SEA + 1) { const dn = U.vnoise2(x, z, 9, P, s + 81) * 0.7 + U.vnoise2(x, z, 4, P, s + 83) * 0.3; if (dn > 0.6) h += 1; }
    }
    const sky = U.fbm2(x + 777, z - 777, 128, 2, s + 59, P);
    return { h, biome, temp, moist, sky, beach, crag, cragRim, river };
  }
  grassTint(biome, temp, moist) {
    switch (biome) {
      case BIOME.DESERT: return [0.78, 0.74, 0.42];
      case BIOME.SNOW: return [0.55, 0.72, 0.6];
      case BIOME.SWAMP: return [0.42, 0.55, 0.3];
      case BIOME.FOREST: return [0.5 + moist * 0.08, 0.68 + temp * 0.06, 0.26]; /* meadow green with the sun in it, not lawn green (art/style) */
      case BIOME.MOUNTAIN: return [0.5, 0.62, 0.42];
      case BIOME.MARE: return [0.52, 0.52, 0.56]; case BIOME.HIGHLANDS: return [0.66, 0.66, 0.7]; case BIOME.CRATER: return [0.44, 0.44, 0.5];
      case BIOME.DUNES: return [0.86, 0.74, 0.42]; case BIOME.FLATS: return [0.9, 0.86, 0.7]; case BIOME.MESA: return [0.7, 0.58, 0.36]; case BIOME.LOSTWORLD: return [0.22, 0.6, 0.2];
      default: return [0.58 + temp * 0.2, 0.72, 0.3 + moist * 0.08];
    }
  }
  treeAt(x, z, info) { const t = this.treeAt0(x, z, info); if (!t) return null; if (typeof Sky !== 'undefined' && Sky.rootBare && Sky.rootBare(x, z, this)) return null; /* v362: nor among the Skyroot's own roots */ if (this.trailWear && this.trailWear(x, z) > 0.1) return null; if (this.trackAt) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (this.trackAt(x + a, z + b)) return null; return t; } // no tree grows in a footpath or beside the railway
  /* the dark wood: one old forest a good walk from home. Where it is depends on the world; how deep in you are is 0 outside, 1 at its heart */
  woodC() { if (this._wood !== undefined) return this._wood; if (this.preset.id !== 'earth' || !this.spawn) return null; const a0 = U.hash3(7, 7, 7, this.seed + 4242) * 6.283; let best = null; /* it wants rolling wooded country: not a mountain top, not the sea, not the desert. The first bearing that offers that, working round from where the world would have put it */
    for (let i = 0; i < 48 && !best; i++) { const a = a0 + (i % 24) * 0.2618, d = i < 24 ? 430 : 560, cx = Math.round(this.spawn.x + Math.sin(a) * d), cz = Math.round(this.spawn.z + Math.cos(a) * d); let ok = true; for (const [ox, oz] of [[0, 0], [55, 0], [-55, 0], [0, 55], [0, -55], [38, 38], [-38, -38]]) { const q = this.colInfo(U.mod(cx + ox, WORLD_W), U.mod(cz + oz, WORLD_W)); if (q.h <= SEA + 1 || q.h > 66 || q.beach || q.lost || q.lostRim || q.biome === BIOME.DESERT || q.biome === BIOME.SNOW) { ok = false; break; } } if (ok) best = { x: cx, z: cz, r: 100 }; }
    return (this._wood = best || { x: Math.round(this.spawn.x + Math.sin(a0) * 430), z: Math.round(this.spawn.z + Math.cos(a0) * 430), r: 100 }); }
  woodK(x, z) { const c = this.woodC(); if (!c) return 0; const d = Math.hypot(x - c.x, z - c.z); return d >= c.r ? 0 : Math.min(1, (c.r - d) / 30); }
  treeAt0(x, z, info) {
    if (!this.preset.trees) return null;
    if (info.h <= SEA || info.h > 72) return null;
    if (info.lost && this.lost && Math.hypot(x - this.lost.x, z - this.lost.z) < 26) return null; // the tyrant's clearing
    if (info.lost && info.edge != null && info.edge < 4) return null; // and nothing grows hard up against the wall
    if (info.lostRim) return null; // nor on the dome itself
    if (info.lost && this.lost) { const T = this.lostTunnel(); if (T && Math.hypot(x - T.bx - T.ix * 4, z - T.bz - T.iz * 4) < 10) return null; } // and the way in comes out into open ground
    const r = U.hash3(x, 99, z, this.seed + 303); const kind = U.hash3(x, 98, z, this.seed);
    let p = 0, type = 'oak'; const wk = !info.beach && !info.lost && !info.lostRim && info.biome !== BIOME.DESERT ? this.woodK(x, z) : 0;
    if (wk > 0.25) { p = 0.016 + 0.03 * wk; type = 'oak'; } /* the dark wood: old giants shoulder to shoulder, whatever the country was meant to be */
    else if (info.beach) { if (info.h < SEA + 2 || info.h > SEA + 6) return null; p = 0.014; type = 'palm'; }
    else switch (info.biome) {
      case BIOME.FOREST: p = 0.006 + 0.022 * U.vnoise2(x, z, 48, WORLD_W, this.seed + 371); type = kind < 0.18 ? 'pine' : kind < 0.3 ? 'birch' : 'oak'; break; // thick in patches, open glades between
      case BIOME.PLAINS: p = 0.004; type = kind < 0.4 ? 'birch' : 'oak'; break;
      case BIOME.SNOW: p = 0.02; type = kind < 0.22 ? 'birch' : 'pine'; break; // the cold country is not one tree: dark pines, tall firs standing over them, and pale birches in between
      case BIOME.SWAMP: p = 0.004 + 0.014 * U.vnoise2(x, z, 48, WORLD_W, this.seed + 373); type = 'swamp'; break;
      case BIOME.MOUNTAIN: p = 0.006; type = 'pine'; break;
      case BIOME.DESERT: p = 0.01; type = 'cactus'; break;
      case BIOME.LOSTWORLD: if (info.h <= LOST_WATER + 1) return null; p = 0.024 + 0.036 * U.vnoise2(x, z, 40, WORLD_W, this.seed + 375) + (info.lostRiver > 0.02 ? 0.04 : 0); type = 'jungle'; break; // thick, and thicker in places, and a wall of it along every river bank; nothing stands in the water
      default: return null;
    }
    if (r >= p) return null;
    const hr = U.hash3(x, 97, z, this.seed);
    const fir = type === 'pine' && kind > 0.66 && (info.biome === BIOME.SNOW || info.biome === BIOME.MOUNTAIN), grand = type === 'oak' && (wk > 0.25 ? U.hash3(x, 94, z, this.seed + 19) < 0.75 : U.hash3(x, 94, z, this.seed + 19) < 0.1); // here and there an old giant among the oaks
    if (type === 'jungle') { // four storeys: big-leaved plants and tree ferns underneath, the canopy over them, and here and there a giant standing clear of everything
      const size = kind < 0.22 ? 'fern' : kind < 0.4 ? 'banana' : hr > 0.86 && !(info.edge < 10) ? 'giant' : hr > 0.5 ? 'big' : 'tree'; // a giant keeps its crown clear of the wall
      if (size === 'giant') for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { if (!a && !b) continue; const h2 = U.hash3(x + a, 97, z + b, this.seed); if (h2 > hr && U.hash3(x + a, 98, z + b, this.seed) >= 0.4 && U.hash3(x + a, 99, z + b, this.seed + 303) < 0.05) return null; } /* two giants never stand shoulder to shoulder */
      const height = Math.min(WH - 12 - info.h, size === 'fern' ? 3 + Math.floor(hr * 5) : size === 'banana' ? 3 + Math.floor(hr * 3) : size === 'giant' ? 24 + Math.floor((hr - 0.86) / 0.14 * 6) : size === 'big' ? 16 + Math.floor((hr - 0.5) / 0.36 * 6) : 11 + Math.floor(hr * 10));
      return { type, size, height, berries: false, big: size === 'giant', lean: Math.floor(U.hash3(x, 95, z, this.seed) * 4) }; }
    const height = fir ? 14 + Math.floor(hr * 4) : grand ? 10 + Math.floor(hr * 3) : type === 'pine' ? 10 + Math.floor(hr * 5) : type === 'cactus' ? 1 + Math.floor(hr * 3) : type === 'jungle' ? 8 + Math.floor(hr * 5) : type === 'palm' ? 6 + Math.floor(hr * 3) : type === 'birch' ? 9 + Math.floor(hr * 3) : type === 'swamp' ? 8 + Math.floor(hr * 2) : 8 + Math.floor(hr * 3); /* tall boles: the lowest leaves hang well over your head, so you walk under a wood and the view over your shoulder stays clear */
    const berries = (type === 'oak' || type === 'swamp' || type === 'jungle') && U.hash3(x, 96, z, this.seed + 17) < 0.45; // nearly half the broadleaf trees carry berries
    return { type, height, berries, grand, big: type === 'jungle' && hr > 0.6, lean: Math.floor(U.hash3(x, 95, z, this.seed) * 4) };
  }

  // a builder that levels a patch of ground takes the trees on it with it, crowns and all: any tree rooted inside the
  // rectangle is replayed and every block of it outside the rectangle is handed to the setter, so no canopy is left hanging over the edge
  fellCrowns(x0, z0, x1, z1, set) {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const info = this.colInfo(U.mod(x, WORLD_W), U.mod(z, WORLD_W)); const tree = this.treeAt(x, z, info); if (!tree) continue;
      this.plantTree((wx, wy, wz) => { if (wx < x0 || wx > x1 || wz < z0 || wz > z1) set(wx, wy, wz); }, x, info.h, z, tree, this.seed); // the setter clears the block only if it is tree: a crown block that never got placed (it met a hill) must not become a hole
    }
  }
  // one tree of a given kind: trunk, branches, a canopy of leaf blocks the mesher draws as soft puffs
  plantTree(put, x, h, z, tree, s) {
    const th = tree.height; const type = tree.type;
    const hs = (a, b, c) => U.hash3(x + a, b, z + c, s + 977);
    if (type === 'cactus') { for (let y = 1; y <= th; y++) put(x, h + y, z, B.CACTUS, true); if (th >= 2) { const sd = hs(1, 1, 1) < 0.5 ? 1 : -1; put(x + sd, h + th - 1, z, B.CACTUS, true); put(x + sd, h + th, z, B.CACTUS, true); } return; }
    // canopy: an ellipsoid of leaves with a noisy edge; r horizontal radius, ry vertical, at centre height cy
    const canopy = (cx, cy, cz, r, ry, leaf, berries) => {
      for (let ax = -r - 1; ax <= r + 1; ax++) for (let ay = -ry - 1; ay <= ry + 1; ay++) for (let az = -r - 1; az <= r + 1; az++) {
        const d = Math.hypot(ax / (r + 0.5), ay / (ry + 0.5), az / (r + 0.5)); const n = hs(ax * 3 + 11, ay * 5 + 7, az * 3 + 13);
        if (d > 0.72 + n * 0.42) continue;
        const outer = d > 0.62 && berries && hs(ax + 21, ay + 19, az + 23) < 0.28;
        put(cx + ax, cy + ay, cz + az, outer ? B.BERRYLEAF : leaf, true);
      }
    };
    if (type === 'pine') { // a tall trunk and tiers of needles that narrow to a point
      for (let y = 1; y <= th; y++) put(x, h + y, z, B.LOG, false);
      for (let ly = 6; ly <= th + 2; ly++) { const t = (ly - 6) / (th - 4); const r = Math.max(0, Math.round((1 - t) * 2.6 + ((ly % 2) ? 0.4 : -0.3))); for (let ax = -r; ax <= r; ax++) for (let az = -r; az <= r; az++) { if (Math.hypot(ax, az) > r + 0.3) continue; put(x + ax, h + ly, z + az, B.NEEDLES, true); } }
      put(x, h + th + 2, z, B.NEEDLES, true); return;
    }
    if (type === 'palm') { // a trunk that leans two blocks over as it rises (each step one to the side, so the mesher can follow it), the crown block on top
      const lean = [[1, 0], [-1, 0], [0, 1], [0, -1]][tree.lean];
      for (let y = 1; y <= th; y++) { const off = Math.round(2 * Math.pow((y - 1) / (th - 1), 1.5)); put(x + lean[0] * off, h + y, z + lean[1] * off, B.PALMLOG, false); }
      put(x + lean[0] * 2, h + th + 1, z + lean[1] * 2, B.FROND, true); return;
    }
    if (type === 'birch') { // slim white trunk, a small airy crown
      for (let y = 1; y <= th; y++) put(x, h + y, z, B.BIRCHLOG, false);
      canopy(x, h + th, z, 2, 2, B.LEAVES, false); canopy(x, h + th - 2, z, 1, 1, B.LEAVES, false); return;
    }
    if (type === 'swamp') { // low and wide, a forked trunk, trailing leaf strands
      for (let y = 1; y <= th; y++) put(x, h + y, z, B.LOG, false);
      const fx = hs(1, 2, 3) < 0.5 ? 1 : -1; for (let y = th - 1; y <= th + 1; y++) put(x + fx, h + y, z + (hs(3, 2, 1) < 0.5 ? 1 : 0), B.LOG, false);
      canopy(x, h + th + 1, z, 4, 1, B.LEAVES, tree.berries);
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + hs(k, 1, k); const sx = x + Math.round(Math.cos(a) * 3.5), sz = z + Math.round(Math.sin(a) * 3.5); const len = 2 + Math.floor(hs(k, 9, k) * 3); for (let y = 0; y < len; y++) put(sx, h + th - y, sz, B.LEAVES, true); }
      return;
    }
    if (type === 'jungle') { // the Lost World: only the trunk is blocks (and too big to fell). The mesher draws each tree whole from the chunk's list: buttresses, limbs, crown, hanging lianas
      if (tree.size === 'banana') return; // a plant of great soft leaves: nothing of it is blocks, you walk through it
      const tw = tree.size === 'giant' ? 2 : 1;
      for (let ax = 0; ax < tw; ax++) for (let az = 0; az < tw; az++) for (let y = 1; y <= th; y++) put(x + ax, h + y, z + az, B.JLOG, false);
      return;
    }
    if (tree.grand) { // an old giant: a bole four logs thick, great limbs, a wide crown in three masses
      for (let ax = 0; ax < 2; ax++) for (let az = 0; az < 2; az++) for (let y = 1; y <= th; y++) put(x + ax, h + y, z + az, B.LOG, false);
      canopy(x, h + th + 2, z, 4, 3, B.LEAVES, tree.berries); canopy(x + 2, h + th, z + 1, 2, 2, B.LEAVES, false); canopy(x - 2, h + th + 1, z - 1, 2, 2, B.LEAVES, false);
      return;
    }
    // oak: a trunk with one or two branches, a round crown
    for (let y = 1; y <= th; y++) put(x, h + y, z, B.LOG, false);
    const br = [[1, 0], [-1, 0], [0, 1], [0, -1]][tree.lean]; put(x + br[0], h + th - 1, z + br[1], B.LOG, true); put(x + br[0] * 2, h + th, z + br[1] * 2, B.LOG, true);
    if (hs(2, 2, 2) < 0.5) put(x - br[0], h + th, z - br[1], B.LOG, true);
    canopy(x, h + th + 1, z, th >= 6 ? 3 : 2, 2, B.LEAVES, tree.berries);
  }
  // ----- generation -----
  generate(chunk) {
    const cx = chunk.cx, cz = chunk.cz, ox = cx * CH, oz = cz * CH;
    const s = this.seed, P = WORLD_W;
    const blocks = chunk.blocks;
    const infos = new Array(20 * 20);
    for (let dx = -2; dx < 18; dx++) for (let dz = -2; dz < 18; dz++) infos[(dx + 2) * 20 + (dz + 2)] = this.colInfo(ox + dx, oz + dz);
    const heart = this.heart;
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const x = ox + lx, z = oz + lz;
      const info = infos[(lx + 2) * 20 + (lz + 2)];
      const h = info.h, biome = info.biome;
      chunk.biome[lx * CH + lz] = biome;
      let tint = info.lostRim ? this.grassTint(BIOME.LOSTWORLD, info.temp, info.moist) : this.grassTint(biome, info.temp, info.moist);
      const wear = this.trailWear && h > SEA ? this.trailWear(x, z) : 0; chunk.wear[lx * CH + lz] = Math.round(wear * 255);
      if (wear > 0) { const k = wear * 0.8; tint = [U.lerp(tint[0], tint[0] * 0.7 + 0.2, k), U.lerp(tint[1], tint[1] * 0.68 + 0.1, k), U.lerp(tint[2], tint[2] * 0.6 + 0.03, k)]; } /* a footpath: the grass along it is trodden, drier and browner */
      const ti = (lx * CH + lz) * 3; chunk.tint[ti] = tint[0]; chunk.tint[ti + 1] = tint[1]; chunk.tint[ti + 2] = tint[2];
      const base = (lx * CH + lz) * WH;
      const hd2 = heart ? (x - heart.x) * (x - heart.x) + (z - heart.z) * (z - heart.z) : 1e9; const inHeart = hd2 < 121; const inMoat = !inHeart && hd2 < 34 * 34; // a lava sea all round the Heart
      const islandN = U.vnoise2(x, z, 32, P, s + 501);
      const ceilN = U.vnoise2(x, z, 16, P, s + 503);
      // core
      blocks[base] = B.BEDROCK;
      for (let y = 1; y < CORE_TOP; y++) {
        let b;
        if (inHeart) {
          if (y <= 4) b = B.BASALT; else if (y >= 12) b = B.BASALT; else b = B.AIR;
          if (y === 5 && x === heart.x && z === heart.z) b = B.STARMETAL;
        } else if (inMoat) {
          b = y <= 6 ? B.LAVA : y >= 12 + Math.floor(ceilN * 2.5) ? B.BASALT : B.AIR;
        } else {
          const island = islandN > 0.6;
          const islandH = island ? 3 + (islandN - 0.6) * 28 : 0;
          const ceil = 11 + Math.floor(ceilN * 2.5);
          if (y <= 3) b = island ? B.BASALT : B.LAVA;
          else if (y <= islandH) b = B.BASALT;
          else if (y >= ceil) b = B.BASALT;
          else b = B.AIR;
          // dripstone: tips hanging from the roof (one, sometimes two blocks), spikes rising from the islands; the mesher draws lone tips as cones
          if (b === B.AIR) { const dr = U.hash3(x, 0, z, s + 603); if (y === ceil - 1 && dr < 0.07) b = B.BASALT; else if (y === ceil - 2 && dr < 0.02) b = B.BASALT; else if (island && y === Math.floor(islandH) + 1 && islandH > 3.5 && dr > 0.95) b = B.BASALT; }
          if (b === B.BASALT && U.hash3(x, y, z, s + 601) < 0.03) b = B.VOID;
          if (b === B.BASALT && y > 4 && y < 10 && U.hash3(x, y, z, s + 602) < 0.02) b = B.EMBER;
        }
        blocks[base + y] = b;
      }
      // mines + surface
      const topY = Math.min(h, WH - 1);
      for (let y = CORE_TOP; y <= topY; y++) {
        let b = B.STONE;
        const depth = h - y;
        if (biome === BIOME.DESERT) { if (depth < 4) b = B.SAND; }
        else if (this.preset.water && (h <= SEA + 1 || info.beach) && depth < 3) b = (U.hash3(x, 5, z, s) < 0.2 && depth > 0) ? B.GRAVEL : B.SAND;
        else if (this.preset.biomes === 'moon') { if (depth < 2) b = biome === BIOME.MARE ? B.GRAVEL : biome === BIOME.CRATER ? ((depth === 0 && U.hash3(x, 9, z, s + 617) < 0.22) ? B.STARSALT : B.SAND) : B.GRASS; else if (depth < 5) b = B.DIRT; }
        else if (this.preset.biomes === 'halo') {
          if (depth === 0) b = biome === BIOME.DUNES ? B.DUNE : biome === BIOME.FLATS ? (U.hash3(x, 9, z, s + 619) < 0.12 ? B.SULFUR : B.SALTCRUST) : (h > 68 && U.hash3(x, 9, z, s + 621) < 0.2 ? B.GRAVEL : B.STONE);
          else if (depth < 4) b = biome === BIOME.DUNES ? B.DUNE : biome === BIOME.MESA ? B.STONE : B.DIRT;
        }
        else if (info.crag >= 1 && (depth > 0 ? depth < 4 || info.crag > 2 : info.cragRim)) b = (depth === 0 && U.hash3(x, 36, z, s + 967) < 0.35) ? B.MOSS : B.STONE; /* a knoll is rock under its turf, and shows it in places */
        else if (info.lost) { if (depth === 0) b = h <= LOST_WATER ? (U.hash3(x, 37, z, s + 969) < 0.3 ? B.GRAVEL : B.DIRT) : info.lair ? B.DIRT : B.GRASS; else if (depth < 3) b = B.DIRT; } /* a river bed is mud and stones */
        else if (info.lostRim) { if (depth === 0) { const g = info.rimT + (U.vnoise2(x, z, 9, P, s + 627) - 0.5) * 0.34; b = g > 0.93 ? B.GRASS : (g > 0.5 && U.vnoise2(x, z, 5, P, s + 629) > 0.56) ? B.MOSS : B.STONE; } else if (depth < 6) b = B.STONE; } /* the dome the Lost World stands in: bare rock up its flanks, moss in the damp of it, and the jungle's own turf over the crown */
        else if (depth === 0) {
          const snowy = info.temp + (U.vnoise2(x, z, 7, P, s + 623) - 0.5) * 0.03 < 0.36; /* the snow line is not the line on the map: it breaks up into drifts and bare patches where the cold country meets the green */
          if (biome === BIOME.SNOW || biome === BIOME.PLAINS || biome === BIOME.FOREST) b = snowy ? B.SNOW : (wear > 0.7 && U.hash3(x, 41, z, s + 979) < 0.45 ? B.DIRT : B.GRASS); /* mud shows through where a path is walked most */
          else if (biome === BIOME.MOUNTAIN) { const volc = U.vnoise2(x, z, 256, P, s + 611) > 0.6; b = volc ? (h >= 76 ? B.LAVA : (U.hash3(x, 8, z, s) < 0.1 ? B.EMBER : B.BASALT)) : (h + (U.vnoise2(x, z, 6, P, s + 625) - 0.5) * 6 > 64 ? B.SNOW : B.STONE); } /* the snow line on a mountain is ragged: tongues of snow run down, rock shows through above */
          else if (biome === BIOME.SWAMP && U.hash3(x, 6, z, s) < 0.3) b = B.MOSS;
          else b = B.GRASS;
        } else if (depth < 3 + Math.floor(U.hash3(x, 7, z, s) * 2)) {
          b = biome === BIOME.MOUNTAIN ? B.STONE : B.DIRT;
        }
        // caves (two tunnel noises + caverns)
        if (y < h - 3 && y >= CORE_TOP) {
          const a = U.vnoise3(x, y, z, 14, P, s + 701);
          if (Math.abs(a - 0.5) < 0.07) {
            const c = U.vnoise3(x, y * 1.4, z, 16, P, s + 702);
            if (Math.abs(c - 0.5) < 0.09) b = B.AIR;
          }
          if (b !== B.AIR && y < 32 && U.vnoise3(x, y, z, 26, P, s + 703) > 0.77) b = B.AIR;
        } // caves stay under at least three blocks of ground: the land above is whole, with no holes torn in it. You reach them by digging, as you reach everything below
        if (b === B.STONE) {
          const r = U.hash3(x, y, z, s + 801);
          if (this.preset.biomes === 'moon') {
            if (r < 0.012 && y < 52) b = B.SELENITE;
            else if (r < 0.02 && y < 44) b = B.TYCHO;
            else if (r < 0.03 && y < 48) b = B.IRON;
            else if (r < 0.038 && y < 48) b = B.COPPER;
            else if (r < 0.043 && y < 22) b = B.VOID;
          } else if (this.preset.biomes === 'halo') {
            if (r < 0.014 && y < 56) b = B.AMBER;
            else if (r < 0.022 && y < 50) b = B.SULFUR;
            else if (r < 0.032 && y < 48) b = B.IRON;
            else if (r < 0.04 && y < 48) b = B.COPPER;
            else if (r < 0.045 && y < 22) b = B.VOID;
            else if (r < 0.05 && y < 30) b = B.EMBER;
          } else {
            if (r < 0.022 && y < 48) b = B.COPPER; /* twice as common as it was: Garrick wants six, and nobody found them */
            else if (r < 0.037 && y < 46) b = B.IRON;
            else if (r < 0.049 && y < 42) b = B.EMBER;
            else if (r < 0.0425 && y < 22) b = B.VOID;
            else if (info.lost && y < 52 && r > 0.9 && r < 0.903) b = B.GOLD;
            else if (y < 20 && U.vnoise3(x, y, z, 9, P, s + 805) > 0.74) b = B.BASALT;
          }
        }
        blocks[base + y] = b;
      }
      // if the mines carved the block directly under the surface, keep it open (cave mouths); water fill
      // the old mine galleries: straight timbered tunnels on a grid, one set running north-south at y 28, one east-west at y 21, with
      // rails down the middle, a frame of beams every fourth block and a lantern hanging from every other frame. They cross the caves.
      if (this.preset.id === 'earth' && h > SEA + 2) {
        const gal = (u, v, y0) => { // u across the tunnel (the bore is three wide, u 0..2), v along it
          const um = U.mod(u, 96); if (um > 2) return;
          const frame = U.mod(v, 4) === 0;
          if (y0 + 4 > h - 3) return; // too near the surface: the gallery stops short of the open air
          for (let y = y0; y <= y0 + 2; y++) blocks[base + y] = B.AIR;
          if (frame) { blocks[base + y0 + 3] = B.BEAM; if (um !== 1) for (let y = y0; y <= y0 + 2; y++) blocks[base + y] = B.BEAM; } // a frame: two posts and a lintel
          else if (blocks[base + y0 + 3] === B.AIR) blocks[base + y0 + 3] = B.PLANKS; // boards over a hole in the roof
          if (um === 1) { blocks[base + y0] = B.RAIL; if (frame && U.mod(v, 8) === 0) blocks[base + y0 + 2] = B.LAMP; else if (!frame && U.hash3(u, y0, v, s + 811) < 0.012) blocks[base + y0] = B.CART; }
          if (blocks[base + y0 - 1] === B.AIR) blocks[base + y0 - 1] = B.PLANKS; // a plank floor where a cave undercuts the gallery
        };
        gal(x + 1, z, 28); gal(z - 47, x, 21);
      }
      if (this.preset.water && h < SEA) for (let y = h + 1; y <= SEA; y++) blocks[base + y] = B.WATER;
      if (info.lost && h < LOST_WATER) for (let y = h + 1; y <= LOST_WATER; y++) blocks[base + y] = B.WATER;
      { const ty = this.trackY ? this.trackY(x, z) : 0, sy = !ty && this.trackSide ? this.trackSide(x, z) : 0; /* the railway, graded (v144): the line keeps its own level and the land is cut or banked to meet it. Ballast under it on land, a deck where it crosses water or a deep drop */
        if (ty > 1 && ty + 5 < WH) { const wl = this.preset.water ? SEA : this.preset.brine ? this.preset.brineLevel : -1, earth = this.preset.id === 'earth', fill = earth ? B.GRAVEL : B.IRONWALL, gap = ty - 1 - h;
          if (gap <= 0) { if (earth) blocks[base + ty - 1] = B.GRAVEL; }
          else if (h <= wl) { blocks[base + ty - 1] = earth ? B.PLANKS : B.IRONWALL; if (gap > 2 && U.mod(x + z, 6) === 0) for (let y = h + 1; y < ty - 1; y++) blocks[base + y] = earth ? B.LOG : B.IRONWALL; }
          else if (gap <= 5) { for (let y = h + 1; y <= ty - 1; y++) blocks[base + y] = fill; }
          else { blocks[base + ty - 1] = earth ? B.MASONRY : B.IRONWALL; blocks[base + ty - 2] = earth ? B.MASONRY : B.IRONWALL; if (U.mod(x + z, 6) === 0) for (let y = h + 1; y < ty - 2; y++) blocks[base + y] = earth ? B.MASONRY : B.IRONWALL; }
          blocks[base + ty] = B.TRACK; for (let y = ty + 1; y <= ty + 4; y++) blocks[base + y] = B.AIR; }
        else if (sy > 1 && sy + 5 < WH) { const wl = this.preset.water ? SEA : this.preset.brine ? this.preset.brineLevel : -1, earth = this.preset.id === 'earth';
          if (h >= sy) { for (let y = sy; y <= Math.min(h, sy + 4); y++) blocks[base + y] = B.AIR; if (h > sy + 4 && earth) blocks[base + sy + 5] = B.STONE; } /* a cutting as wide as the bed; under a real hill it is a tunnel, with a stone crown */
          else if (h > wl && sy - 2 - h > 0 && sy - 2 - h <= 4) { for (let y = h + 1; y <= sy - 2; y++) blocks[base + y] = earth ? B.GRAVEL : B.IRONWALL; } } } /* the shoulder of a bank, a step below the rails */
      if (this.preset.brine && h < this.preset.brineLevel) for (let y = h + 1; y <= this.preset.brineLevel; y++) blocks[base + y] = B.BRINE;
      if (this.preset.ringfall && h >= this.preset.brineLevel && h < WH - 2 && biome !== BIOME.MESA && U.hash3(x, 13, z, s + 931) < 0.0012) blocks[base + h + 1] = B.RINGSHARD;
      // sky islands
      if (this.preset.spires && U.hash3(x, 11, z, s + 777) < 0.004 && h > 30) { const sh = 4 + Math.floor(U.hash3(x, 12, z, s) * 9); for (let y = h + 1; y <= h + sh && y < WH; y++) blocks[base + y] = (y === h + sh) ? B.VOID : (U.hash3(x, y, z, s) < 0.15 ? B.CLOUD : B.BASALT); }
      if (this.preset.skyIslands && info.sky > 0.615) {
        const t = Math.min(8, Math.floor((info.sky - 0.615) * 70) + 1);
        const topI = SKY_BASE + Math.floor(U.vnoise2(x, z, 16, P, s + 901) * 4);
        for (let y = topI - t; y <= topI; y++) {
          if (y < WH) blocks[base + y] = B.CLOUD;
        }
      }
    }
    // glowworms: fat little lights in the grass of the greener biomes, easy torch fuel
    if (this.preset.id === 'earth') for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const info = infos[(lx + 2) * 20 + (lz + 2)]; const x = ox + lx, z = oz + lz; const h = info.h;
      if (h <= SEA + 1 || info.beach || h >= WH - 2 || (info.biome !== BIOME.FOREST && info.biome !== BIOME.PLAINS && info.biome !== BIOME.SWAMP)) continue;
      if (U.hash3(x, 21, z, s + 909) > 0.008) continue;
      const base = (lx * CH + lz) * WH;
      if (blocks[base + h] === B.GRASS && blocks[base + h + 1] === B.AIR && !this.treeAt(x, z, info)) blocks[base + h + 1] = B.GLOWWORM;
    }
    // coral: scattered over the sea floor, thick in the reef regions, with the odd pearl coral deep in them
    if (this.preset.reefs) for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const info = infos[(lx + 2) * 20 + (lz + 2)]; const x = ox + lx, z = oz + lz; const h = info.h;
      if (h >= SEA - 3 || h < 16) continue;
      const reef = U.vnoise2(x, z, 384, P, s + 921); const dense = reef > 0.6;
      const r = U.hash3(x, 23, z, s + 923);
      if (r > (dense ? 0.14 : 0.0035)) continue;
      const base = (lx * CH + lz) * WH;
      if (blocks[base + h] === B.AIR || blocks[base + h + 1] !== B.WATER) continue;
      const kind = U.hash3(x, 24, z, s + 925);
      blocks[base + h + 1] = (dense && kind < 0.03) ? B.PEARLCORAL : kind < 0.36 ? B.CORAL_R : kind < 0.7 ? B.CORAL_B : B.CORAL_Y;
    }
    // the Lost World: ferns under the canopy, and the tunnel through the rim
    /* bushes: a round shrub at knee height here and there in the woods, the meadows and the fens. The trees carry their leaves well out of reach now, so this is where you pick fronds: hold your finger on one */
    if (this.preset.id === 'earth') for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const info = infos[(lx + 2) * 20 + (lz + 2)]; if (info.lost) continue; const pr = info.biome === BIOME.FOREST ? 0.024 : info.biome === BIOME.PLAINS ? 0.009 : info.biome === BIOME.SWAMP ? 0.016 : 0; if (!pr) continue;
      const x = ox + lx, z = oz + lz, h = info.h, base = (lx * CH + lz) * WH; if (U.hash3(x, 31, z, s + 613) >= pr || blocks[base + h] !== B.GRASS || blocks[base + h + 1] !== B.AIR) continue;
      if (this.treeAt(x, z, info) || (this.trailWear && this.trailWear(x, z) > 0.1) || (this.trackAt && this.trackAt(x, z))) continue; blocks[base + h + 1] = B.LEAVES; }
    if (this.lost) {
      for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
        const info = infos[(lx + 2) * 20 + (lz + 2)]; if (!info.lost) continue;
        const x = ox + lx, z = oz + lz; const h = info.h; const base = (lx * CH + lz) * WH;
        if (U.hash3(x, 25, z, s + 941) < 0.22 && blocks[base + h] === B.GRASS && blocks[base + h + 1] === B.AIR && !this.treeAt(x, z, info)) blocks[base + h + 1] = B.FERN; // thick underfoot: the mesher draws these as the big-leaved plants of the place
      }
      const T = this.lostTunnel();
      const near = Math.abs(ox + 8 - T.ax) < 200 && Math.abs(oz + 8 - T.az) < 200;
      if (near) {
        const len = Math.hypot(T.bx - T.ax, T.bz - T.az);
        for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
          const x = ox + lx, z = oz + lz;
          // distance from the column to the tunnel's centre line, and how far along it we are
          const ix = (T.bx - T.ax) / len, iz = (T.bz - T.az) / len; // inward, from the outer mouth to the plateau
          const px = x + 0.5 - T.ax, pz = z + 0.5 - T.az; const t = U.clamp((px * ix + pz * iz) / len, 0, 1); const cx = T.ax + ix * len * t, cz = T.az + iz * len * t;
          const dd = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (dd > 7.5 || t >= 1.02) continue;
          const fy = Math.round(U.lerp(T.ya, T.yb, t)); const base = (lx * CH + lz) * WH;
          const along = Math.round(len * t);
          // the landing: where the way in starts lower than the ground it starts from (out in the sea, as often as not) a spit of sand and shingle is banked up under it, rounded at its end and sloping away on both sides, so the land's own skin carries it down into the water
          if (along < T.pa) { const nat = infos[(lx + 2) * 20 + (lz + 2)].h, sy = fy - Math.round(Math.max(0, dd - 2.2) * 1.4);
            if (sy > nat) for (let y = nat + 1; y <= sy; y++) blocks[base + y] = y < sy ? B.STONE : U.hash3(x, 39, z, s + 973) < 0.3 ? B.GRAVEL : B.SAND; }
          if (dd > 4.4 || t <= 0) continue;
          const gate = px * ix + pz * iz <= len + 0.5 && (along === T.pa - 2 || along === T.pa - 1 || along === T.pb + 1 || along === T.pb + 2); /* never past the inner end: there every column counts as the last step of the way, and the stones used to close round the mouth in a half ring nobody could see or cross */ // a gateway just outside each end: two standing stones and a third laid across. Solid, and drawn whole by the mesher
          const bore = along >= T.pa && along <= T.pb, nat = infos[(lx + 2) * 20 + (lz + 2)].h;
          // under the hill the rock round the way through is still there to walk into, but it is not drawn as blocks: the mesher lines the whole bore with one skin of rock. The top block of the hill is left alone, so the land over it is whole
          if (dd > 2.2) { if (gate && dd <= 3.7) for (let y = fy + 1; y <= fy + 7; y++) blocks[base + y] = B.MEGA; else if (bore) for (let y = fy + 1; y <= fy + 7 && y < nat; y++) if (blocks[base + y] !== B.WATER) blocks[base + y] = B.MEGA; continue; }
          // 5 high so you can jump the steps (and ride a big mount through), 4 wide
          for (let y = fy + 1; y <= fy + 5; y++) if (y > 0 && y < WH) blocks[base + y] = B.AIR;
          if (gate) { blocks[base + fy + 7] = B.MEGA; blocks[base + fy + 8] = B.MEGA; }
          else if (bore) for (let y = fy + 6; y <= fy + 7 && y < nat; y++) if (blocks[base + y] !== B.WATER) blocks[base + y] = B.MEGA;
          if (blocks[base + fy] === B.AIR || blocks[base + fy] === B.WATER || blocks[base + fy] === B.LEAVES) blocks[base + fy] = B.STONE;
        }
        // its lamps: a light every few paces, on one wall and then the other. The light is a block nobody sees; the mesher draws a bowl of fire where it stands
        for (const [wx, wy, wz] of this.lostLamps()) { const lx = Math.floor(wx) - ox, lz = Math.floor(wz) - oz; if (lx >= 0 && lx < CH && lz >= 0 && lz < CH) blocks[(lx * CH + lz) * WH + Math.floor(wy)] = B.ALIGHT; }
      }
    }
    // trees (may come from neighbouring columns: the border is as wide as the biggest canopy), then the small things on the ground
    const put = (wx, wy, wz, id, onlyAir) => {
      const lx = wx - ox, lz = wz - oz;
      if (lx < 0 || lx >= CH || lz < 0 || lz >= CH || wy < 0 || wy >= WH) return;
      const i = (lx * CH + lz) * WH + wy;
      if (onlyAir && blocks[i] !== B.AIR) return;
      blocks[i] = id;
    };
    // in the Lost World a crown reaches further than anywhere else, so trees are looked for further out; and the chunk keeps a list of them for the mesher
    const jb = this.lost && Math.hypot(U.mod(ox + 8 - this.lost.x + P / 2, P) - P / 2, U.mod(oz + 8 - this.lost.z + P / 2, P) - P / 2) < this.lost.rim + 30 ? 13 : 5; chunk.jtrees = null;
    for (let dx = -jb; dx < 16 + jb; dx++) for (let dz = -jb; dz < 16 + jb; dz++) {
      const x = ox + dx, z = oz + dz;
      const info = (dx >= -2 && dx < 18 && dz >= -2 && dz < 18) ? infos[(dx + 2) * 20 + (dz + 2)] : this.colInfo(x, z);
      const tree = this.treeAt(x, z, info);
      if (tree) { this.plantTree(put, x, info.h, z, tree, s); if (tree.type === 'jungle') (chunk.jtrees || (chunk.jtrees = [])).push({ x: dx, z: dz, h: info.h, t: tree }); }
    }
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const info = infos[(lx + 2) * 20 + (lz + 2)]; const x = ox + lx, z = oz + lz; const h = info.h; const base = (lx * CH + lz) * WH;
      if (h <= SEA || h >= WH - 3 || blocks[base + h + 1] !== B.AIR || chunk.wear[lx * CH + lz] > 70) continue;
      const top = blocks[base + h]; const r = U.hash3(x, 26, z, s + 951);
      if (top === B.GRASS) {
        const bio = info.biome;
        if (r < 0.0025 && bio !== BIOME.SWAMP) blocks[base + h + 1] = B.BOULDER;
        else if (r < 0.006 && (bio === BIOME.FOREST || bio === BIOME.SWAMP || bio === BIOME.LOSTWORLD)) blocks[base + h + 1] = B.MUSHROOM;
        else if (r < 0.02 && (bio === BIOME.PLAINS || bio === BIOME.FOREST) && U.vnoise2(x, z, 28, P, s + 953) > 0.6) blocks[base + h + 1] = B.FLOWERS;
        else if (r < 0.024 && bio === BIOME.FOREST && U.hash3(x, 27, z, s + 955) < 0.5) { blocks[base + h + 1] = B.LEAVES; if (U.hash3(x, 28, z, s) < 0.4) blocks[base + h + 2] = B.LEAVES; } // a bush
      } else if ((top === B.STONE || top === B.GRAVEL) && r < 0.012 && !info.lostRim) blocks[base + h + 1] = r < 0.004 ? B.BOULDER : B.PEBBLES;
      else if (top === B.SAND && r < 0.004) blocks[base + h + 1] = B.PEBBLES;
    }
    if (this.overlay) this.overlay(chunk); // towns are drawn into the world like terrain
    // player edits
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const wx = U.mod(ox + lx, WORLD_W), wz = U.mod(oz + lz, WORLD_W);
      const colKey = wx * 65536 + wz; // edits stored per column map to limit lookups
      const col = this.edits.get(colKey);
      if (col) for (const [y, id] of col) { if (y < 0) continue; // a note about the column, not a block (see markCut)
        if (id === B.AIR && blocks[(lx * CH + lz) * WH + y] === B.ROPEBRIDGE) continue; /* v355b: a bridge's board is nobody's to break, so air remembered where a board now lies is an old dig through cloud that stood there before the bridges were re-hung: the board stays */
        blocks[(lx * CH + lz) * WH + y] = id;
        if (LIGHT_R[id]) this.torches.set((ox + lx) + ',' + y + ',' + (oz + lz), [ox + lx + 0.5, y + 0.6, oz + lz + 0.5, LIGHT_R[id], LIGHT_K[id] || 0]);
      }
    }
    // torches that are part of generated structures
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const base = (lx * CH + lz) * WH;
      for (let y = 1; y < WH; y++) { const id = blocks[base + y]; if (LIGHT_R[id]) this.torches.set((ox + lx) + ',' + y + ',' + (oz + lz), [ox + lx + 0.5, y + 0.6, oz + lz + 0.5, LIGHT_R[id], LIGHT_K[id] || 0]); }
    }
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) chunk.recomputeTop(lx, lz);
    chunk.generated = true;
  }

  // after a town is drawn into chunks that were already loaded: put the player's own changes back on top, relight, remesh
  reapplyEdits(chunk) {
    const ox = chunk.cx * CH, oz = chunk.cz * CH, blocks = chunk.blocks;
    for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
      const wx = U.mod(ox + lx, WORLD_W), wz = U.mod(oz + lz, WORLD_W); const col = this.edits.get(wx * 65536 + wz);
      if (col) for (const [y, id] of col) if (y >= 0 && !(id === B.AIR && blocks[(lx * CH + lz) * WH + y] === B.ROPEBRIDGE)) blocks[(lx * CH + lz) * WH + y] = id;
      const base = (lx * CH + lz) * WH; for (let y = 1; y < WH; y++) { const id = blocks[base + y]; const k = (ox + lx) + ',' + y + ',' + (oz + lz); if (LIGHT_R[id]) this.torches.set(k, [ox + lx + 0.5, y + 0.6, oz + lz + 0.5, LIGHT_R[id], LIGHT_K[id] || 0]); else if (this.torches.has(k)) this.torches.delete(k); }
      chunk.recomputeTop(lx, lz);
    }
    chunk.dirty = true; this.markDirty(chunk.cx - 1, chunk.cz); this.markDirty(chunk.cx + 1, chunk.cz); this.markDirty(chunk.cx, chunk.cz - 1); this.markDirty(chunk.cx, chunk.cz + 1);
  }
  getChunk(cx, cz, create) {
    const k = this.key(cx, cz);
    let c = this.chunks.get(k);
    if (!c && create) { c = new Chunk(cx, cz); this.generate(c); this.chunks.set(k, c); }
    return c;
  }
  getBlock(x, y, z) {
    if (y < 0) return B.BEDROCK; if (y >= WH) return B.AIR;
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
    const c = this.chunks.get(cx + ',' + cz);
    if (!c) return B.AIR;
    return c.blocks[((x - cx * CH) * CH + (z - cz * CH)) * WH + y];
  }
  setBlock(x, y, z, id, record = true) { this.editSerial = (this.editSerial || 0) + 1;
    if (y < 0 || y >= WH) return;
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
    const c = this.getChunk(cx, cz, true);
    const lx = x - cx * CH, lz = z - cz * CH;
    const i = (lx * CH + lz) * WH + y;
    const prev = c.blocks[i];
    c.blocks[i] = id;
    c.recomputeTop(lx, lz);
    c.dirty = true;
    if (lx === 0) this.markDirty(cx - 1, cz); if (lx === CH - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1); if (lz === CH - 1) this.markDirty(cx, cz + 1);
    const tk = x + ',' + y + ',' + z;
    if (LIGHT_R[prev]) this.torches.delete(tk);
    if (LIGHT_R[id]) this.torches.set(tk, [x + 0.5, y + 0.6, z + 0.5, LIGHT_R[id], LIGHT_K[id] || 0]);
    if (record) {
      const wx = U.mod(x, WORLD_W), wz = U.mod(z, WORLD_W);
      const colKey = wx * 65536 + wz;
      let col = this.edits.get(colKey);
      if (!col) { col = new Map(); this.edits.set(colKey, col); }
      col.set(y, id);
    }
  }
  // where the player has dug into the ground or piled it up, the land stops being one smooth skin: it is cut square, as dug ground is.
  // Kept with the column's edits (under y = -1), so it is saved and loaded with them.
  markCut(x, z) { const ck = U.mod(x, WORLD_W) * 65536 + U.mod(z, WORLD_W); let col = this.edits.get(ck); if (!col) { col = new Map(); this.edits.set(ck, col); } if (!col.has(-1)) { col.set(-1, 1); this.editSerial = (this.editSerial || 0) + 1; } }
  isCut(x, z) { const col = this.edits.get(U.mod(x, WORLD_W) * 65536 + U.mod(z, WORLD_W)); return !!col && col.has(-1); }
  markDirty(cx, cz) { const c = this.chunks.get(cx + ',' + cz); if (c) c.dirty = true; }
  topAt(x, z) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
    const c = this.chunks.get(cx + ',' + cz);
    if (!c) return SEA;
    return c.tops[(x - cx * CH) * CH + (z - cz * CH)];
  }
  // highest solid block at column (ignores leaves/torches), generating the chunk if needed
  groundY(x, z, fromY = SKY_SPLIT - 1) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
    const c = this.getChunk(cx, cz, true);
    const base = ((x - cx * CH) * CH + (z - cz * CH)) * WH;
    for (let y = Math.min(WH - 1, Math.floor(fromY)); y > 0; y--) { const b = c.blocks[base + y]; if (isSolid(b) && !isLeaf(b)) return y; } /* a height off a slope is not a whole block: floor it, or the lookup reads past the column and every frame after touchdown throws */
    return 0;
  }
  /* the top of whatever is solid over your head, with tree crowns and open air taken off */
  roofAt(x, y, z) { let top = this.topAt(x, z); while (top > y && (isLeaf(this.getBlock(x, top, z)) || isTrunk(this.getBlock(x, top, z)) || this.getBlock(x, top, z) === B.FROND || this.getBlock(x, top, z) === B.AIR)) top--; return top; }
  /* how far underground you are, 0 to 1. It takes both a roof over you and being below where the land would naturally lie, so a house, a tree, an overhang or a pit open to the sky is not a cave,
     and it comes on over six blocks instead of all at once */
  caveK(x, y, z) { const bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z), roof = this.roofAt(bx, by, bz) - y; if (roof <= 2) return 0; let nat = roof; try { nat = this.colInfo(bx, bz).h - y; } catch (e) { nat = roof; } return U.clamp((Math.min(roof, nat) - 2) / 6, 0, 1); }
  layerAt(y, x, z) {
    if (y < CORE_TOP) return 'Core';
    if (y >= SKY_SPLIT) return 'Sky';
    if (this.getBlock(x, y, z) === B.WATER) return 'Water';
    const top = this.roofAt(x, y, z); /* a tree's crown overhead is not a roof of rock: standing under one used to count as being down a mine, and the light went with it */
    if (y < top - 3) return 'Mines';
    return 'Surface';
  }
  biomeAt(x, z) {
    const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
    const c = this.chunks.get(cx + ',' + cz);
    if (!c) return BIOME.PLAINS;
    return c.biome[(x - cx * CH) * CH + (z - cz * CH)];
  }
  // nearest block of a type within loaded chunks (scans columns, cheap enough for an occasional hint)
  findNearest(id, px, pz, radius = 48) {
    let best = null, bd = radius * radius;
    const cx0 = Math.floor(px / CH), cz0 = Math.floor(pz / CH), cr = Math.ceil(radius / CH);
    for (let cx = cx0 - cr; cx <= cx0 + cr; cx++) for (let cz = cz0 - cr; cz <= cz0 + cr; cz++) {
      const c = this.chunks.get(cx + ',' + cz); if (!c) continue;
      for (let lx = 0; lx < CH; lx++) for (let lz = 0; lz < CH; lz++) {
        const wx = cx * CH + lx, wz = cz * CH + lz; const d = (wx - px) ** 2 + (wz - pz) ** 2; if (d >= bd) continue;
        const base = (lx * CH + lz) * WH;
        for (let y = 1; y < SKY_SPLIT; y++) if (c.blocks[base + y] === id) { bd = d; best = { x: wx, y, z: wz }; break; }
      }
    }
    return best;
  }
  findSpawn() {
    const r = U.rng(this.seed ^ 0xABCD);
    let fallback = null;
    // spiral outwards so the camp is as close to the origin as a forest allows
    for (let ring = 0; ring <= 24 && !this.spawn; ring++) {
      for (let i = 0; i < 40 && !this.spawn; i++) {
        const a = r() * Math.PI * 2, d = ring * 60 + r() * 60;
        const x = Math.floor(Math.cos(a) * d), z = Math.floor(Math.sin(a) * d);
        const info = this.colInfo(x, z);
        if ((info.h > SEA + 3 || !this.preset.water) && (!this.preset.brine || info.h > this.preset.brineLevel + 3) && info.h < 66 && !info.lost && !info.lostRim) {
          // a small clearing: no trees within two blocks, flat-ish ground
          let clear = true;
          for (let dx = -2; dx <= 2 && clear; dx++) for (let dz = -2; dz <= 2; dz++) { const ci = this.colInfo(x + dx, z + dz); if (this.treeAt(x + dx, z + dz, ci) || Math.abs(ci.h - info.h) > 2) { clear = false; break; } }
          if (!clear) continue;
          if (info.biome === BIOME.FOREST || (this.preset.biomes === 'moon' && info.biome === BIOME.HIGHLANDS) || (this.preset.biomes === 'halo' && info.biome === BIOME.DUNES)) this.spawn = { x: x + 0.5, y: info.h + 1, z: z + 0.5 };
          else if (!fallback && (info.biome === BIOME.PLAINS || this.preset.biomes !== 'earth')) fallback = { x: x + 0.5, y: info.h + 1, z: z + 0.5 };
        }
      }
    }
    if (!this.spawn) this.spawn = fallback;
    if (!this.spawn) { const info = this.colInfo(0, 0); this.spawn = { x: 0.5, y: Math.max(info.h, SEA) + 2, z: 0.5 }; }
    /* v346: where the start was FOUND, kept apart from where a new game then moves its camp (it shifts this.spawn itself, out from the village, in the session the game is begun in; a loaded game has only the found point).
       Whatever is laid out afresh each session from the start point must use this one, or it stands somewhere else in the first session than in every later one: the sky's places did, by the camp's offset */
    this.spawn0 = { x: this.spawn.x, y: this.spawn.y, z: this.spawn.z };
    const a = this.heartAngle;
    this.heart = { x: Math.round(this.spawn.x + Math.cos(a) * 1050), z: Math.round(this.spawn.z + Math.sin(a) * 1050) }; // a long way out: you only find it with the Deep Chart
    // the body's one legendary creature: a fixed lair a long way out from the landing pad, in a zone nothing ordinary survives
    if (this.preset.legend) { const la = a + 2.1; const ld = this.preset.id === 'halo' ? 900 : 700; this.legend = { x: Math.round(this.spawn.x + Math.cos(la) * ld), z: Math.round(this.spawn.z + Math.sin(la) * ld), r: 120 }; }
    return this.spawn;
  }
  // The ruin near spawn: a fusion table on a little stone platform with torches.
  placeSpawnRuin() {
    const sx = Math.floor(this.spawn.x) + 5, sz = Math.floor(this.spawn.z) + 4;
    const gy = this.groundY(sx, sz);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      this.setBlock(sx + dx, gy, sz + dz, B.STONE);
      for (let y = gy + 1; y <= gy + 3; y++) if (this.getBlock(sx + dx, y, sz + dz) !== B.AIR) this.setBlock(sx + dx, y, sz + dz, B.AIR);
    }
    this.setBlock(sx, gy + 1, sz, B.FUSION);
    this.setBlock(sx - 1, gy + 1, sz - 1, B.TORCH);
    this.setBlock(sx + 1, gy + 1, sz + 1, B.TORCH);
    this.ruin = { x: sx + 0.5, y: gy + 1, z: sz + 0.5 };
  }
  // a landing pad: basalt platform with a Starmetal return pad in the middle and lights at the corners
  placePad(x, z) {
    const gy = this.groundY(x, z);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { this.setBlock(x + dx, gy, z + dz, B.BASALT); for (let y = gy + 1; y <= gy + 4; y++) if (this.getBlock(x + dx, y, z + dz) !== B.AIR) this.setBlock(x + dx, y, z + dz, B.AIR); }
    this.setBlock(x, gy + 1, z, B.STARMETAL);
    for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) this.setBlock(x + dx, gy + 1, z + dz, B.TORCH);
    this.setBlock(x, gy, z + 3, B.BASALT); this.setBlock(x, gy + 1, z + 3, B.PORTAL); for (let y = gy + 2; y <= gy + 4; y++) if (this.getBlock(x, y, z + 3) !== B.AIR) this.setBlock(x, y, z + 3, B.AIR);
    this.pad = { x: x + 0.5, y: gy + 1, z: z + 0.5 };
  }
  // ensure chunks exist in radius around a chunk coordinate; returns number generated
  ensureAround(cx, cz, radius, budget) {
    let made = 0;
    const order = [];
    for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) order.push([dx * dx + dz * dz, cx + dx, cz + dz]);
    order.sort((a, b) => a[0] - b[0]);
    for (const [, x, z] of order) {
      if (!this.chunks.has(this.key(x, z))) { this.getChunk(x, z, true); made++; if (made >= budget) break; }
    }
    return made;
  }
  unloadFar(cx, cz, radius, onUnload) {
    for (const [k, c] of this.chunks) {
      if (Math.abs(c.cx - cx) > radius || Math.abs(c.cz - cz) > radius) {
        onUnload(c); this.chunks.delete(k);
        for (const [tk, p] of this.torches) {
          if (Math.floor(p[0] / CH) === c.cx && Math.floor(p[2] / CH) === c.cz) this.torches.delete(tk);
        }
      }
    }
  }
  addStatue(x, y, z, obj, yaw) {
    const k = x + ',' + y + ',' + z;
    obj.yaw = yaw; obj.x = x; obj.y = y; obj.z = z;
    this.statues.set(k, obj);
    this.setBlock(x, y, z, B.STATUE);
    if (obj.glow) this.torches.set('s' + k, [x + 0.5, y + 1, z + 0.5, obj.radius]);
  }
  removeStatue(x, y, z) {
    const k = x + ',' + y + ',' + z;
    const obj = this.statues.get(k); if (!obj) return null;
    this.statues.delete(k); this.torches.delete('s' + k);
    this.setBlock(x, y, z, B.AIR);
    return obj;
  }
  serializeEdits() {
    const out = [];
    for (const [ck, col] of this.edits) for (const [y, id] of col) out.push(ck, y, id);
    return out;
  }
  loadEdits(arr) {
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const ck = arr[i], y = arr[i + 1], id = arr[i + 2];
      let col = this.edits.get(ck); if (!col) { col = new Map(); this.edits.set(ck, col); }
      col.set(y, id);
    }
  }
}
