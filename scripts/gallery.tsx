/**
 * Dev-only visual sheet: renders every motif to one standalone SVG so the
 * procedural art can be eyeballed without booting the app.
 *
 * npx esbuild scripts/gallery.tsx --bundle --format=esm --platform=node \
 *     --packages=external --jsx=automatic --outfile=.cache/gallery.mjs && node .cache/gallery.mjs gallery.svg
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { writeFileSync } from 'node:fs'
import StrawArt from '../src/components/StrawArt'
import { artworks } from '../src/data/artworks'

const CW = 300
const CH = 220
const COLS = 3
const PAD = 26

// Each renderToStaticMarkup call restarts useId, so every cell comes back with the
// same gradient ids. Namespace them per cell before composing one document.
const cells = artworks.map((a, i) => {
  const inner = renderToStaticMarkup(
    createElement(StrawArt, { motif: a.motif, palette: a.palette, ratio: CW / CH, seed: i + 3 }),
  )
    .replace(/^<svg[^>]*>/, '')
    .replace(/<\/svg>$/, '')
    .replaceAll('-R0', `-G${i}`)
  const x = (i % COLS) * (CW + PAD)
  const y = Math.floor(i / COLS) * (CH + PAD + 22)
  return `<g transform="translate(${x},${y})">
  <svg width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}">${inner}</svg>
  <text x="0" y="${CH + 15}" font-family="monospace" font-size="13" fill="#2e2018">${a.motif} · ${a.id}</text>
</g>`
})

const W = COLS * (CW + PAD) - PAD
const H = Math.ceil(artworks.length / COLS) * (CH + PAD + 22) - PAD

writeFileSync(
  process.argv[2] ?? 'gallery.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="#fdf9f0"/>
${cells.join('\n')}
</svg>`,
  'utf8',
)
console.log(`wrote ${process.argv[2] ?? 'gallery.svg'}  ${W}x${H}`)
