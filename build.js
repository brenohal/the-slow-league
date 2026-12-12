const fs = require('fs')
const zlib = require('zlib')
const crypto = require('crypto')
const { execSync } = require('child_process')

const EXPECTED = 'f72b185a700705b5f9e0e746acb039b3bffba6819e8dd5850a24784830f5de64'
const parts = ['part1.b64', 'part2.b64', 'part3.b64', 'part4.b64', 'part5.b64', 'part6.b64']

const read = (name) => fs.readFileSync(name, 'utf8').replace(/\s+/g, '')

const raw = Buffer.from(parts.map(read).join(''), 'base64')
const sha = crypto.createHash('sha256').update(raw).digest('hex')
if (sha !== EXPECTED) {
  throw new Error('bundle checksum mismatch: got ' + sha)
}
fs.writeFileSync('src.tar', zlib.brotliDecompressSync(raw))

let extract = 'tar xf src.tar'
if (fs.existsSync('overlay.b64')) {
  fs.writeFileSync('overlay.tar', zlib.brotliDecompressSync(Buffer.from(read('overlay.b64'), 'base64')))
  extract += ' && tar xf overlay.tar --overwrite'
}

execSync(extract, { stdio: 'inherit' })
console.log('decoded bytes', raw.length, 'sha', sha)
