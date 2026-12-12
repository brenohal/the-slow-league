/**
 * Draw the league mark and rasterise the PWA icons. Run with: npm run icons
 */
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const INK = '#17140F'
const PAPER = '#F2EDE3'
const VERMILION = '#C8452B'

function snail(scale, ox, oy) {
  return `
  <g transform="translate(${ox} ${oy}) scale(${scale})">
    <path d="M5.2 25.6c-2.1 0-3.4-.7-3.4-1.7 0-1.2 1.2-1.9 3.3-2.2l4.4-.5c3-.4 4.6-1.6 7.6-1.9 2.6-.3 5.4-.3 8.2-.3h3.1c3.8 0 7.1 1.6 9.3 3.7.6.6 1 1.1 1 1.6 0 .8-1.1 1.3-2.7 1.3H5.2Z" fill="${PAPER}"/>
    <path d="M34.4 20.9c.2-3.5 1.9-6.9 3.7-9.2 1-1.3 2.7-1.3 3.6-.2.8 1 .5 2.3-.4 3.5-1.5 2-2 4-2 5.9h-4.9Z" fill="${PAPER}"/>
    <g stroke="${PAPER}" stroke-width="1.5" stroke-linecap="round">
      <path d="M38.9 12.5 40.6 5.9"/>
      <path d="M35.9 13.2 33.9 7.4"/>
    </g>
    <circle cx="40.8" cy="4.9" r="1.5" fill="${PAPER}"/>
    <circle cx="33.7" cy="6.4" r="1.3" fill="${PAPER}"/>
    <circle cx="19" cy="12.6" r="8.9" fill="${VERMILION}"/>
    <path d="${spiral(19, 12.6, 6.9)}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
  </g>`
}

function spiral(cx, cy, rMax, turns = 2.15) {
  const steps = 48
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const a = u * turns * Math.PI * 2 - Math.PI / 2
    const r = u * rMax
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`
  }
  return d
}

function iconSvg(padding = 0) {
  const scale = (512 - padding * 2) / 52
  const oy = (512 - 30 * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${INK}"/>
  ${snail(scale, padding, oy)}
</svg>`
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="10" fill="${INK}"/>
  ${snail(1.02, 5, 17)}
</svg>`

await mkdir('public/icons', { recursive: true })

const jobs = [
  ['public/icons/icon-192.png', 192, 0],
  ['public/icons/icon-512.png', 512, 0],
  ['public/icons/icon-maskable-512.png', 512, 96],
  ['public/icons/apple-touch-icon.png', 180, 0],
  ['public/icons/favicon-32.png', 32, 0],
]

for (const [path, size, padding] of jobs) {
  await sharp(Buffer.from(iconSvg(padding))).resize(size, size).png().toFile(path)
  console.log('wrote', path)
}

const { writeFile } = await import('node:fs/promises')
await writeFile('public/favicon.svg', favicon + '\n')
console.log('wrote public/favicon.svg')
