// Rebuilds src.tar from the committed base64 payload parts, then verifies it.
const fs = require('fs')
const zlib = require('zlib')
const crypto = require('crypto')

const SHA = '735d7ccce6a5408b208dfc2867b2062b8f6ae138091d1725efac67ac02a02afa'
const SIZE = 34755
const parts = ['part1.b64', 'part2.b64', 'part3a.b64', 'part3b.b64']

const raw = Buffer.concat(parts.map((name) => Buffer.from(fs.readFileSync(name, 'utf8'), 'base64')))
const sha = crypto.createHash('sha256').update(raw).digest('hex')

console.log('payload bytes', raw.length, 'sha256', sha)

if (raw.length !== SIZE || sha !== SHA) {
  throw new Error('Source payload checksum mismatch: refusing to build')
}

fs.writeFileSync('src.tar', zlib.brotliDecompressSync(raw))
console.log('wrote src.tar')
