// Paper stock for The Slow League.
//
// The grain is a real image, not a CSS approximation: one 256 px tile of
// uncoated cream paper, fibre by fibre, written once and committed. Run with
// `node scripts/make-textures.mjs` after changing the recipe.

import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const SIZE = 256

// A small deterministic generator, so the tile is the same every time.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(1907)
const data = Buffer.alloc(SIZE * SIZE * 4)

// The stock: dark fibres in a warm brown, never more than a whisper. Alpha is
// the only thing that varies, so the tile sits over any paper tone.
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4
    const speck = rand()
    // Long fibres run left to right, as paper does when it is pulled.
    const fibre =
      Math.sin((y + Math.sin(x * 0.09) * 1.6) * 1.9) * 0.5 + 0.5
    const a = speck < 0.06 ? 10 + Math.floor(rand() * 22) : 0
    const b = fibre > 0.93 ? 5 : 0
    data[i] = 74
    data[i + 1] = 62
    data[i + 2] = 46
    data[i + 3] = Math.min(30, a + b)
  }
}

await mkdir('public/textures', { recursive: true })
await sharp(data, { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .png({ compressionLevel: 9 })
  .toFile('public/textures/paper-fibre.png')

console.log('wrote public/textures/paper-fibre.png')
