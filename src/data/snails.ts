/**
 * The Slow League field. Twelve snails, one wall.
 * Static roster data. Everything here is fixed; only the racing is drawn per heat.
 */

export interface Snail {
  id: string
  name: string
  /** The stable or household the snail races for. */
  house: string
  /** Career best over 100 cm, in seconds. */
  best: number
  /** Recorded top speed, cm/s. */
  topSpeed: number
  favourite: string
  /** Form string for the programme, most recent last. */
  form: string[]
  career: { starts: number; wins: number; places: number; podiums: number; distanceCm: number }
  /** A single deadpan line of colour. */
  note: string
  shell: 'vermilion' | 'ink' | 'muted'
}

export const SNAILS: Snail[] = [
  {
    id: 'pemberton',
    name: 'Pemberton',
    house: 'The East Window',
    best: 71.84,
    topSpeed: 1.42,
    favourite: 'Butterhead, inner leaves',
    form: ['2', '1', '3', '1', '2'],
    career: { starts: 214, wins: 38, places: 61, podiums: 99, distanceCm: 21400 },
    note: 'Oldest in the field. Does not hurry, and does not need to.',
    shell: 'vermilion',
  },
  {
    id: 'margery-pell',
    name: 'Margery Pell',
    house: 'The Cold Frame',
    best: 73.02,
    topSpeed: 1.38,
    favourite: 'Lollo rosso, edges only',
    form: ['1', '4', '2', '3', '1'],
    career: { starts: 186, wins: 41, places: 55, podiums: 96, distanceCm: 18600 },
    note: 'Starts slowly on purpose. It is not a strategy, she says.',
    shell: 'vermilion',
  },
  {
    id: 'bertram-ock',
    name: 'Bertram Ock',
    house: 'The Watering Can',
    best: 74.51,
    topSpeed: 1.31,
    favourite: 'Cos, whole',
    form: ['5', '2', '1', '6', '3'],
    career: { starts: 173, wins: 27, places: 49, podiums: 76, distanceCm: 17300 },
    note: 'Believes the leaf is a rumour. Competes anyway.',
    shell: 'ink',
  },
  {
    id: 'colin-brisk',
    name: 'Colin Brisk',
    house: 'The North Border',
    best: 72.19,
    topSpeed: 1.4,
    favourite: 'Iceberg, outer wrap',
    form: ['3', '3', '4', '2', '5'],
    career: { starts: 201, wins: 33, places: 58, podiums: 91, distanceCm: 20100 },
    note: 'Fast for the first six centimetres. Then thoughtful.',
    shell: 'vermilion',
  },
  {
    id: 'wilhelmina-stout',
    name: 'Wilhelmina Stout',
    house: 'The West Wall',
    best: 75.6,
    topSpeed: 1.28,
    favourite: 'Romaine, ribs',
    form: ['4', '1', '2', '5', '4'],
    career: { starts: 159, wins: 21, places: 44, podiums: 65, distanceCm: 15900 },
    note: 'Has never lost a heat she did not first consider losing.',
    shell: 'muted',
  },
  {
    id: 'rufus-gable',
    name: 'Rufus Gable',
    house: 'The Compost Heap',
    best: 73.77,
    topSpeed: 1.36,
    favourite: 'Anything already wilted',
    form: ['6', '5', '3', '1', '6'],
    career: { starts: 148, wins: 19, places: 38, podiums: 57, distanceCm: 14800 },
    note: 'Trains on the heap. Arrives smelling of ambition.',
    shell: 'vermilion',
  },
  {
    id: 'nora-petty',
    name: 'Nora Petty',
    house: 'The Herb Bed',
    best: 74.02,
    topSpeed: 1.33,
    favourite: 'Basil, controversially',
    form: ['1', '2', '6', '4', '2'],
    career: { starts: 132, wins: 24, places: 36, podiums: 60, distanceCm: 13200 },
    note: 'Small shell, long memory. Remembers every leaf.',
    shell: 'ink',
  },
  {
    id: 'hilda-quince',
    name: 'Hilda Quince',
    house: 'The Lean-to',
    best: 76.91,
    topSpeed: 1.24,
    favourite: 'Sorrel',
    form: ['7', '4', '5', '3', '7'],
    career: { starts: 118, wins: 12, places: 29, podiums: 41, distanceCm: 11800 },
    note: 'Paces herself against the sun. Usually loses to it.',
    shell: 'muted',
  },
  {
    id: 'arthur-sloe',
    name: 'Arthur Sloe',
    house: 'The Path Edge',
    best: 72.60,
    topSpeed: 1.39,
    favourite: 'Whatever is nearest',
    form: ['2', '6', '1', '2', '3'],
    career: { starts: 190, wins: 35, places: 52, podiums: 87, distanceCm: 19000 },
    note: 'Unbothered. Possibly asleep. Difficult to tell.',
    shell: 'vermilion',
  },
  {
    id: 'agnes-fitch',
    name: 'Agnes Fitch',
    house: 'The Parsley Row',
    best: 75.14,
    topSpeed: 1.29,
    favourite: 'Curly parsley, finely',
    form: ['3', '7', '4', '1', '4'],
    career: { starts: 141, wins: 18, places: 33, podiums: 51, distanceCm: 14100 },
    note: 'A traditionalist. Will not race before nine.',
    shell: 'ink',
  },
  {
    id: 'peregrine-holt',
    name: 'Peregrine Holt',
    house: 'The South Fence',
    best: 73.44,
    topSpeed: 1.35,
    favourite: 'Endive, torn',
    form: ['4', '3', '2', '7', '1'],
    career: { starts: 164, wins: 26, places: 45, podiums: 71, distanceCm: 16400 },
    note: 'Speaks well of the leaf. Has never seen it.',
    shell: 'vermilion',
  },
  {
    id: 'doris-thrum',
    name: 'Doris Thrum',
    house: 'The Potting Shed',
    best: 76.20,
    topSpeed: 1.22,
    favourite: 'Cabbage, any',
    form: ['8', '5', '6', '4', '5'],
    career: { starts: 97, wins: 8, places: 21, podiums: 29, distanceCm: 9700 },
    note: 'The field\'s moral centre. Slow, and entirely at peace.',
    shell: 'muted',
  },
]

export const SNAIL_BY_ID = new Map(SNAILS.map((s) => [s.id, s]))

export function getSnail(id: string): Snail | undefined {
  return SNAIL_BY_ID.get(id)
}

/** Tiny per-snail visual variation, derived from the id. */
export function snailVariant(id: string) {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const u = (h >>> 0) / 4294967296
  const a = ((h >>> 8) & 0xffff) / 65535
  return {
    shellScale: 0.88 + u * 0.2,
    stalkAngle: -8 + a * 16,
    trailOpacity: 0.22 + u * 0.3,
    bob: 0.6 + a * 0.8,
  }
}
