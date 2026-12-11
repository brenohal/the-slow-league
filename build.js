const fs = require('fs')
const zlib = require('zlib')
const crypto = require('crypto')

const parts = ['part1.b64', 'part2.b64', 'part3.b64']
const buffers = parts.map((name) => Buffer.from(fs.readFileSync(name, 'utf8'), 'base64'))
const raw = Buffer.concat(buffers)
const sha = crypto.createHash('sha256').update(raw).digest('hex')
console.log('payload bytes', raw.length, 'sha256', sha)
if (raw.length !== 34755 || sha !== '735d7ccce6a5408b208dfc2867b2062b8f6ae138091d1725efac67ac02a02afa') {
  throw new Error('Payload checksum mismatch: refusing to build')
}
fs.writeFileSync('src.tar', zlib.brotliDecompressSync(raw))
console.log('wrote src.tar')
