// The deployment source ships as a frozen tarball (src.tar). Run this after the
// payload is unpacked so the deployed <head> matches the current source.
import { readFileSync, writeFileSync } from 'node:fs'

const MARK = '<meta name="mobile-web-app-capable"'
const TAG = `${MARK} content="yes" />`
const file = 'index.html'
const html = readFileSync(file, 'utf8')

if (html.includes(MARK)) {
  console.log('head: already current')
} else {
  writeFileSync(file, html.replace('<meta name="theme-color"', `${TAG}\n    <meta name="theme-color"`))
  console.log('head: added mobile-web-app-capable')
}
