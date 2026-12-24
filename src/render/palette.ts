/**
 * The colour script. Every model and effect takes its colours from here so the
 * island reads as one painting: cold, desaturated sea-greens and slate, with the
 * only warmth coming from lamplight and fire. Colours are sRGB hex values.
 */
import { Terrain } from '../world/types';

export const PALETTE = {
  // Atmosphere
  fogDay: 0x9aa7a6,       // pale grey-green mist
  fogDusk: 0x6c6a78,      // bruised violet
  fogNight: 0x10161c,     // near-black blue
  fogRitual: 0x4d7a6b,    // sickly teal near the ritual site
  moonlight: 0x8fa9c9,
  daylight: 0xd6d2c4,     // weak overcast sun
  lamplight: 0xffb469,    // warm, the colour of safety
  eldritch: 0x52ffc8,     // unnatural glow: runes, monster eyes, the rift

  // Sea
  seaDeep: 0x1c2f38,
  seaShallow: 0x3d5c60,
  foam: 0xc9d6d2,

  // Materials
  woodWeathered: 0x6b5d4f,
  woodDark: 0x3f352d,
  woodPale: 0x9a8b76,
  stone: 0x7a7d7c,
  stoneDark: 0x4c5052,
  stoneMossy: 0x66705c,
  plaster: 0xb8b2a2,
  paintFaded: [0x8a9a9c, 0xa39a84, 0x7f8f7c, 0x9c8480, 0xb3ad9c, 0x74808c],
  roofSlate: 0x3e444b,
  roofTile: 0x6e4a3f,
  roofThatch: 0x8a7a55,
  metalRust: 0x7a4b34,
  metalDark: 0x34383c,
  glassLit: 0xffc27a,
  glassDark: 0x1e2a30,
  cloth: [0x5a6470, 0x6f5f52, 0x4f5f50, 0x7a6a5a, 0x3f444c, 0x76504a],
  skin: [0xd9b59a, 0xc49a7c, 0x9c7458, 0x6f4f3c, 0xe3c8b0],
  hair: [0x2e2824, 0x5a4636, 0x8a7a66, 0xb8b0a4, 0x6e3b28],

  // Vegetation
  pine: 0x2f4a40,
  oak: 0x4a5c3e,
  birchBark: 0xc8c6b8,
  deadWood: 0x5a554e,
  bush: 0x44573f,
  reeds: 0x7c8058,
  mushroom: 0xc2b59a,

  // Vegetation accents
  pineDark: 0x24382f,
  oakAutumn: 0x6a5a38,    // the last turning leaves
  birchLeaf: 0x77793f,
  grassDry: 0x868257,
  moss: 0x59683f,
  lichen: 0x8f9a80,
  flowerPale: 0xcfc9d6,
  flowerDull: 0x8c6f86,
  mushroomCap: 0x8a5f4a,

  // Material accents
  whitewash: 0xcfcbbf,
  lighthouseRed: 0x8c4038,
  brick: 0x77503f,
  concrete: 0x8d8f8a,
  brass: 0x9c8148,
  metalPale: 0x8c9496,
  tyre: 0x1f2122,
  rope: 0x9b8a66,
  canvas: 0x8b8a70,
  paper: 0xd0c7ae,
  bone: 0xc8bfa6,
  earthFresh: 0x4a3a2c,
  ash: 0x3a3837,
  hay: 0x9f8a55,
  salt: 0xdcdcd4,
  seaweed: 0x3c4a34,
  soot: 0x2a2826,
  linen: 0xaaa392,
  crossRed: 0x94423a,
  hullBlue: 0x44596a,
  carPaint: [0x6f7f78, 0x8a7a58, 0x6d4a42, 0x5a6b7c],

  // Clothing
  funeralSuit: 0x33353d,
  overcoat: 0x4b4a50,
  shirtWhite: 0xc9c7bf,
  cultRobe: 0x55806f,     // the Third Oath's sea-green
  cultRobeDark: 0x355a50,
  hierophantRobe: 0x3f6470,
  innsmouthGold: 0xcfc598, // whitish gold, not quite any earthly alloy
  sundayDress: [0x7d7f8c, 0x8d7a72, 0x6e7d74, 0x4a4c55],
  denim: 0x46546a,
  clapboardWhite: 0xc4c3b8,
  shingleGrey: 0x7b7a72,

  // Fire
  ember: 0xff7a35,

  // Creatures of the deep and of outside
  changedSkin: 0x8c9f90,   // the Innsmouth look: grey-green, dry and scaling
  ghoulHide: 0x6d675c,     // rubbery, mould-caked
  deepOneScale: 0x4b6a5a,
  deepOneScaleDark: 0x2c4540,
  deepOneBelly: 0xb4bba4,
  unblinkingEye: 0xd8d29a,
  slime: [0x1c2a2e, 0x24403f, 0x352f4c, 0x1f4539],
  slimeSheen: 0x6f8f9a,
  /** Hues the Colour out of Space drifts between; none of them occurs elsewhere on the island. */
  outsideHues: [0xe03cb8, 0x86e048, 0x9a68ff, 0xf078b0],
  yogSothothGlobes: [0x4fc8bc, 0xa65ad0, 0xd8b85c, 0x4f7fe0],

  // Creatures
  monsterFlesh: 0x56666a,   // drowned grey
  monsterDark: 0x1a2024,
  monsterPale: 0xb9c4c0,
  blood: 0x5c1a1a,
  ichor: 0x1f4d43,

  // Interface highlights drawn in the 3D scene
  pathMarker: 0xe8dcc0,
  moveRange: 0x6fb7c9,
  attackRange: 0xc95f4f,
  selection: 0xffd28a,
} as const;

/** Base ground colour for each terrain type. The terrain mesh blends and dithers between these. */
export const TERRAIN_COLOURS: Record<Terrain, number> = {
  [Terrain.DeepWater]: 0x25353a,
  [Terrain.ShallowWater]: 0x4a5f5c,
  [Terrain.Beach]: 0x9c9682,
  [Terrain.Grass]: 0x5b6b4c,
  [Terrain.Forest]: 0x3f4d3a,
  [Terrain.Marsh]: 0x4a5244,
  [Terrain.Rock]: 0x6d706e,
  [Terrain.Cliff]: 0x55585a,
  [Terrain.Road]: 0x4a4b4d,
  [Terrain.Path]: 0x7a6c56,
  [Terrain.Farmland]: 0x5e5240,
  [Terrain.Planks]: 0x6b5d4f,
  [Terrain.Floor]: 0x5c5046,
  [Terrain.Pavement]: 0x8d8a82,
};

/** Secondary ground tints the terrain mesh drifts towards, so large areas never look flat. */
export const GROUND_TINTS = {
  grassDry: 0x77734f,
  grassDamp: 0x46584a,
  forestNeedles: 0x4f4637,
  marshPool: 0x35403a,
  rockPale: 0x84867f,
  rockDark: 0x43474a,
  shingle: 0x7d7b72,
  furrow: 0x453b2f,
} as const;

/** Tones for road surfaces and their edges, beyond the base colours in `TERRAIN_COLOURS`. */
export const ROAD_TINTS = {
  asphaltPatch: 0x35373b,
  gravel: 0x857b69,
  wheelRut: 0x574d40,
  verge: 0xa39a80,       // pale trodden grit along the edge of every road
  kerb: 0xb6b2a6,
  gutter: 0x2e3032,
  centreLine: 0xc9be94,  // faded paint
} as const;

/** Tactical overlay colours beyond those in `PALETTE`. */
export const HIGHLIGHT_TINTS = {
  provoking: 0xe0a13c,   // stepping away from here invites a free attack
} as const;
