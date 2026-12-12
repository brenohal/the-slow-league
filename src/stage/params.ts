/**
 * Twelve snails, twelve looks. Plain data: no three.js, so the tests can read it.
 *
 * The palette is the printed one — ink, cream, ochre, rust, olive, slate, sage
 * and clay on paper — but pushed apart in hue and in value, so at a glance a
 * shell reads as one snail and not as a brown blur. Shape carries the rest:
 * every shell has its own height, width and spire.
 */

export type Accessory = 'none' | 'hat' | 'pebble' | 'ribbon' | 'sprout' | 'scar' | 'clip' | 'knot'

export interface SnailLook {
  id: string
  /** Shell ground colour. */
  shell: string
  /** Shell band colour. */
  band: string
  /** Foot and neck. */
  body: string
  /** Shell radii: across, up, along. */
  shellSize: [number, number, number]
  /** A cone on top of the shell; 0 for a smooth dome. */
  spire: number
  /** Bands around the shell. */
  bands: number
  accessory: Accessory
  /** Overall size, 0.78 small to 1.35 huge. */
  scale: number
  /** Footfalls a second at full speed. */
  cadence: number
  wobble: number
  bob: number
  /** 0..1: how fast the stalks pull in when things go badly. */
  shy: number
  /** 0..1: how much they lift when leading. */
  lift: number
  /** Fixed phase, in radians. */
  phase: number
  /** One line of their own, used as the title on the standings. */
  voice: string
}

export const LOOKS: SnailLook[] = [
  {
    // Ink-brown shell, chalk bands: the darkest of the big ones.
    id: 'pemberton',
    shell: '#3f3128',
    band: '#efe4cd',
    body: '#c3ae93',
    shellSize: [1.16, 0.92, 1.08],
    spire: 0,
    bands: 3,
    accessory: 'none',
    scale: 1.35,
    cadence: 0.5,
    wobble: 0.2,
    bob: 0.3,
    shy: 0.1,
    lift: 0.2,
    phase: 0.4,
    voice: 'Oldest in the field. Does not hurry, and does not need to.',
  },
  {
    // Ochre, tall spire, thin bands: reads as a tower at any size.
    id: 'margery-pell',
    shell: '#c0872a',
    band: '#26221d',
    body: '#cbb289',
    shellSize: [0.78, 1.16, 0.76],
    spire: 0.62,
    bands: 7,
    accessory: 'ribbon',
    scale: 1.02,
    cadence: 0.72,
    wobble: 0.42,
    bob: 0.62,
    shy: 0.3,
    lift: 0.95,
    phase: 1.7,
    voice: 'Starts slowly on purpose. It is not a strategy, she says.',
  },
  {
    // Slate blue-grey with a bone band: the cool one.
    id: 'bertram-ock',
    shell: '#46596b',
    band: '#e8dcc4',
    body: '#9aa2a5',
    shellSize: [1.02, 0.82, 0.98],
    spire: 0.12,
    bands: 3,
    accessory: 'pebble',
    scale: 1.12,
    cadence: 0.56,
    wobble: 0.3,
    bob: 0.36,
    shy: 0.22,
    lift: 0.3,
    phase: 2.9,
    voice: 'Believes the leaf is a rumour. Competes anyway.',
  },
  {
    // Vermilion, small and round: the red one.
    id: 'colin-brisk',
    shell: '#b03a22',
    band: '#f2e7d0',
    body: '#d3a488',
    shellSize: [0.8, 0.8, 0.86],
    spire: 0.1,
    bands: 4,
    accessory: 'sprout',
    scale: 0.82,
    cadence: 1.35,
    wobble: 0.82,
    bob: 0.92,
    shy: 0.48,
    lift: 0.8,
    phase: 4.1,
    voice: 'Fast for the first six centimetres. Then thoughtful.',
  },
  {
    // Bone shell with rust bands: pale, wide, unmistakable.
    id: 'wilhelmina-stout',
    shell: '#e0d2b4',
    band: '#a3542c',
    body: '#cbbfa4',
    shellSize: [1.26, 1.02, 1.18],
    spire: 0.06,
    bands: 2,
    accessory: 'hat',
    scale: 1.28,
    cadence: 0.6,
    wobble: 0.24,
    bob: 0.4,
    shy: 0.15,
    lift: 0.36,
    phase: 5.4,
    voice: 'Has never lost a heat she did not first consider losing.',
  },
  {
    // Burnt orange with ink bands: the loud small one.
    id: 'rufus-gable',
    shell: '#d2662a',
    band: '#241f1a',
    body: '#d2ab84',
    shellSize: [0.86, 0.82, 0.9],
    spire: 0.2,
    bands: 6,
    accessory: 'scar',
    scale: 0.78,
    cadence: 1.5,
    wobble: 1,
    bob: 1.1,
    shy: 0.62,
    lift: 0.9,
    phase: 0.9,
    voice: 'Trains on the heap. Arrives smelling of ambition.',
  },
  {
    // Deep oxblood, tiny spire: the dark red one.
    id: 'nora-petty',
    shell: '#7d2a1e',
    band: '#e8dcc4',
    body: '#c19a84',
    shellSize: [0.72, 0.9, 0.78],
    spire: 0.34,
    bands: 5,
    accessory: 'knot',
    scale: 0.84,
    cadence: 1.1,
    wobble: 0.7,
    bob: 0.8,
    shy: 0.95,
    lift: 0.42,
    phase: 3.3,
    voice: 'Small shell, long memory. Remembers every leaf.',
  },
  {
    // Olive green with chalk bands: the one that is not brown at all.
    id: 'hilda-quince',
    shell: '#6d7434',
    band: '#efe4cd',
    body: '#b3b189',
    shellSize: [0.8, 1.08, 0.78],
    spire: 0.44,
    bands: 6,
    accessory: 'none',
    scale: 0.96,
    cadence: 0.66,
    wobble: 0.5,
    bob: 0.56,
    shy: 0.36,
    lift: 0.5,
    phase: 2.2,
    voice: 'Paces herself against the sun. Usually loses to it.',
  },
  {
    // Grey-green, very flat: the low dome.
    id: 'arthur-sloe',
    shell: '#8d9273',
    band: '#2b2723',
    body: '#bcb69c',
    shellSize: [1.24, 0.76, 1.16],
    spire: 0,
    bands: 3,
    accessory: 'none',
    scale: 1.2,
    cadence: 0.5,
    wobble: 0.34,
    bob: 0.3,
    shy: 0.1,
    lift: 0.2,
    phase: 5.9,
    voice: 'Unbothered. Possibly asleep. Difficult to tell.',
  },
  {
    // Near-black with a vermilion band: the ink one.
    id: 'agnes-fitch',
    shell: '#26221d',
    band: '#b03a22',
    body: '#8d8375',
    shellSize: [0.9, 0.88, 0.94],
    spire: 0.16,
    bands: 2,
    accessory: 'clip',
    scale: 0.94,
    cadence: 0.8,
    wobble: 0.44,
    bob: 0.5,
    shy: 0.4,
    lift: 0.6,
    phase: 1.2,
    voice: 'A traditionalist. Will not race before nine.',
  },
  {
    // Clay rose with a bone band: the pink one.
    id: 'peregrine-holt',
    shell: '#b0786a',
    band: '#efe4cd',
    body: '#cbb0a0',
    shellSize: [0.96, 0.98, 1],
    spire: 0.24,
    bands: 5,
    accessory: 'ribbon',
    scale: 1.06,
    cadence: 0.9,
    wobble: 0.56,
    bob: 0.7,
    shy: 0.26,
    lift: 1,
    phase: 4.7,
    voice: 'Speaks well of the leaf. Has never seen it.',
  },
  {
    // Warm grey with ink bands: the quiet one.
    id: 'doris-thrum',
    shell: '#a89d84',
    band: '#b03a22',
    body: '#c6bda6',
    shellSize: [1.2, 1.06, 1.12],
    spire: 0.08,
    bands: 3,
    accessory: 'none',
    scale: 1.3,
    cadence: 0.46,
    wobble: 0.3,
    bob: 0.36,
    shy: 0.2,
    lift: 0.16,
    phase: 3.8,
    voice: "The field's moral centre. Slow, and entirely at peace.",
  },
]

export const LOOK_BY_ID = new Map(LOOKS.map((look) => [look.id, look]))

/** A look for every id, and never undefined: a new snail still renders. */
export const FALLBACK_LOOK: SnailLook = {
  id: 'unknown',
  shell: '#8f7a5f',
  band: '#e8dcc4',
  body: '#b8a88f',
  shellSize: [0.95, 0.9, 0.95],
  spire: 0.1,
  bands: 4,
  accessory: 'none',
  scale: 1,
  cadence: 0.8,
  wobble: 0.5,
  bob: 0.5,
  shy: 0.4,
  lift: 0.5,
  phase: 0,
  voice: 'A snail of the wall.',
}

export function lookFor(id: string): SnailLook {
  return LOOK_BY_ID.get(id) ?? { ...FALLBACK_LOOK, id }
}
