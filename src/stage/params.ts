/**
 * Twelve snails, twelve looks. Plain data: no three.js, so the tests can read it.
 *
 * Colours are drawn from the printed palette — clay, ochre, olive, slate and
 * ink on paper — so the field belongs on the page. Nothing here is random: the
 * phase is fixed, so two snails never move in step and the same heat looks the
 * same on every device.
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
    id: 'pemberton',
    shell: '#8f5a3c',
    band: '#e6d9c0',
    body: '#b9a184',
    shellSize: [1.12, 0.95, 1.06],
    spire: 0,
    bands: 4,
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
    id: 'margery-pell',
    shell: '#6d6b3f',
    band: '#e2d7bd',
    body: '#b3ac8f',
    shellSize: [0.8, 1.06, 0.78],
    spire: 0.45,
    bands: 5,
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
    id: 'bertram-ock',
    shell: '#2f2a23',
    band: '#d8cbb0',
    body: '#6b6152',
    shellSize: [0.94, 0.86, 0.96],
    spire: 0.2,
    bands: 6,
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
    id: 'colin-brisk',
    shell: '#a8542f',
    band: '#efe4cd',
    body: '#c8a184',
    shellSize: [0.82, 0.78, 0.86],
    spire: 0.12,
    bands: 5,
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
    id: 'wilhelmina-stout',
    shell: '#96655c',
    band: '#eadfc7',
    body: '#bda694',
    shellSize: [1.2, 1.02, 1.14],
    spire: 0.1,
    bands: 3,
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
    id: 'rufus-gable',
    shell: '#a97a33',
    band: '#2f2a23',
    body: '#cbb08a',
    shellSize: [0.86, 0.8, 0.9],
    spire: 0.16,
    bands: 7,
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
    id: 'nora-petty',
    shell: '#b03a22',
    band: '#efe4cd',
    body: '#c4a68c',
    shellSize: [0.76, 0.82, 0.8],
    spire: 0.22,
    bands: 4,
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
    id: 'hilda-quince',
    shell: '#5b6470',
    band: '#ded5c2',
    body: '#a9a291',
    shellSize: [0.76, 1.12, 0.76],
    spire: 0.55,
    bands: 5,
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
    id: 'arthur-sloe',
    shell: '#a08a6a',
    band: '#3a342b',
    body: '#b9a68b',
    shellSize: [1.16, 0.94, 1.1],
    spire: 0.06,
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
    id: 'agnes-fitch',
    shell: '#3a342b',
    band: '#efe4cd',
    body: '#8e8272',
    shellSize: [0.88, 0.9, 0.92],
    spire: 0.26,
    bands: 8,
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
    id: 'peregrine-holt',
    shell: '#7d4a34',
    band: '#e8dcc4',
    body: '#c0a98d',
    shellSize: [0.98, 0.92, 1],
    spire: 0.18,
    bands: 4,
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
    id: 'doris-thrum',
    shell: '#8a8168',
    band: '#e8dcc4',
    body: '#b6ab94',
    shellSize: [1.14, 1, 1.08],
    spire: 0.04,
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
