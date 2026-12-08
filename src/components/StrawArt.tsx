import { useId } from 'react'
import type { Motif } from '../data/artworks'

interface Props {
  motif: Motif
  palette: [string, string, string]
  ratio?: number
  seed?: number
  className?: string
}

/** Deterministic PRNG so a card always renders the same composition. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Pt = [number, number]
type RGB = [number, number, number]

/* ── colour ───────────────────────────────────────────────────────────────────
 * A laid panel runs from the scorch of the pyrography through the dye batch to
 * the silica sheen on the stalk's convex side, so every ribbon interpolates
 * along one ramp instead of picking one of three flats.
 */

const BURN: RGB = [74, 47, 26]
const SHEEN: RGB = [255, 246, 226]

const hex = (h: string): RGB => {
  const s = h.replace('#', '')
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const mix = (a: RGB, b: RGB, t: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
]

const css = (c: RGB): string => `rgb(${c[0]},${c[1]},${c[2]})`

/** 0 scorches, 1 is the palest and most reflective ribbon. */
function makeRamp(palette: [string, string, string]) {
  const dark = hex(palette[1])
  const base = hex(palette[0])
  const light = hex(palette[2])
  const scorched = mix(BURN, dark, 0.4)
  return (raw: number): RGB => {
    const t = raw < 0 ? 0 : raw > 1 ? 1 : raw
    if (t < 0.3) return mix(scorched, dark, t / 0.3)
    if (t < 0.62) return mix(dark, base, (t - 0.3) / 0.32)
    if (t < 0.86) return mix(base, light, (t - 0.62) / 0.24)
    return mix(light, SHEEN, (t - 0.86) / 0.14)
  }
}

/**
 * One ribbon segment. The centre line and half-widths are kept rather than the
 * finished quad so the renderer can cut a lit edge, a pressed seam and a node
 * band out of the same piece — that is what makes it read as straw and not as
 * a flat mosaic.
 */
interface Ribbon {
  c0: Pt
  c1: Pt
  n: Pt
  w0: number
  w1: number
  /** Normalised width, used to decide how much shading a piece can carry. */
  bulk: number
  t: number
  op: number
  sheen: number
  node: boolean
  /** A cut tile (the lattice motif) is placed by its own four corners. */
  tile?: Pt[]
}

interface Extra {
  kind: 'disc' | 'shape'
  cx: number
  cy: number
  r: number
  t: number
  pts?: Pt[]
}

const at = (c: Pt, n: Pt, w: number, u: number): Pt => [c[0] + n[0] * w * u, c[1] + n[1] * w * u]

/** A band between two fractional offsets across the ribbon's width. */
const band = (r: Ribbon, u: number, v: number): Pt[] => [
  at(r.c0, r.n, r.w0, u),
  at(r.c0, r.n, r.w0, v),
  at(r.c1, r.n, r.w1, v),
  at(r.c1, r.n, r.w1, u),
]

const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 16): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })

const line = (x0: number, y0: number, x1: number, y1: number, n = 10): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n])

const wave = (x0: number, x1: number, y: number, amp: number, freq: number, n = 22, phase = 0): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI * freq + phase) * amp]
  })

/**
 * Lays ribbons along a guide curve at even spacing — scraped, split stalks cut to
 * a uniform width and pressed down edge to edge. `taper` shrinks them toward the
 * end of the curve so a petal or a wing feather comes to a point, and `nodes`
 * stamps the darker ring of the culm at regular intervals.
 */
function ribbons(
  path: Pt[],
  width: number,
  rand: () => number,
  t0: number,
  t1: number,
  opts: { taper?: number; nodes?: boolean; jitter?: number } = {},
): Ribbon[] {
  const out: Ribbon[] = []
  const taper = opts.taper ?? 1
  const jitter = opts.jitter ?? 1
  const segs = Math.max(1, path.length - 1)

  for (let i = 0; i < segs; i += 1) {
    const p0 = path[i]
    const p1 = path[i + 1]
    const dx = p1[0] - p0[0]
    const dy = p1[1] - p0[1]
    const len = Math.hypot(dx, dy) || 1e-6
    const n: Pt = [-dy / len, dx / len]
    const f = i / segs
    const fall = 1 - f * (1 - taper)
    const scale = width * fall * jitter * (0.82 + rand() * 0.36)
    const nextFall = 1 - Math.min(1, f + 1 / segs) * (1 - taper)
    const next = width * nextFall * jitter * (0.82 + rand() * 0.36)
    const c1: Pt = [p0[0] + dx * 0.94, p0[1] + dy * 0.94]

    out.push({
      c0: p0,
      c1,
      n,
      w0: scale / 2,
      w1: next / 2,
      bulk: width * fall,
      t: t0 + (t1 - t0) * (f * 0.6 + rand() * 0.4),
      op: 0.72 + rand() * 0.28,
      sheen: 0.16 + rand() * 0.3,
      node: Boolean(opts.nodes) && i % 7 === 3,
    })
  }
  return out
}

/**
 * Motif compositions, each kept to roughly a hundred and fifty ribbons so a page
 * of fourteen cards still paints smoothly. Small figures are cut as single
 * silhouette pieces, because ribbons at that scale overlap into noise.
 */
function compose(motif: Motif, rand: () => number): { ribbons: Ribbon[]; extras: Extra[] } {
  const R: Ribbon[] = []
  const E: Extra[] = []
  const add = (
    path: Pt[],
    w: number,
    t0: number,
    t1 = t0,
    opts: { taper?: number; nodes?: boolean; jitter?: number } = {},
  ) => R.push(...ribbons(path, w, rand, t0, t1, opts))

  /** A camel as one cut piece: body outline, neck and four legs. */
  const pushCamel = (x: number, y: number, s: number, t: number) => {
    const body: Pt[] = [
      [-0.09, 0.004], [-0.083, -0.048], [-0.058, -0.066], [-0.032, -0.05], [-0.008, -0.064],
      [0.018, -0.076], [0.04, -0.056], [0.05, -0.03], [0.064, -0.054], [0.078, -0.086],
      [0.098, -0.094], [0.114, -0.08], [0.106, -0.066], [0.086, -0.062], [0.072, -0.034],
      [0.064, -0.004], [0.048, 0.008], [-0.05, 0.01], [-0.086, 0.006],
    ]
    E.push({ kind: 'shape', cx: x, cy: y, r: 0, t, pts: body.map((p) => [p[0] * s, p[1] * s] as Pt) })
    for (const [lx, ly] of [[-0.064, 0.082], [-0.036, 0.078], [0.03, 0.086], [0.056, 0.082]] as [number, number][]) {
      const w = 0.008
      E.push({
        kind: 'shape',
        cx: x,
        cy: y,
        r: 0,
        t: Math.max(0, t - 0.12),
        pts: [[lx - w, 0.004], [lx + w, 0.004], [lx + w, ly], [lx - w, ly]].map(
          (p) => [p[0] * s, p[1] * s] as Pt,
        ),
      })
    }
  }

  switch (motif) {
    case 'crane': {
      const near = 1
      const far = 0.55
      for (const [bx, by, s] of [[0.42, 0.56, near], [0.78, 0.28, far]] as [number, number, number][]) {
        for (const side of [-1, 1]) {
          for (let rank = 0; rank < (s === near ? 3 : 1); rank += 1) {
            add(
              arc(bx, by, (0.3 - rank * 0.075) * s, 0.16 * s * side, side > 0 ? 0.22 : Math.PI - 0.22, side > 0 ? Math.PI - 0.22 : Math.PI + 0.22, 13),
              (0.05 - rank * 0.009) * s,
              0.3 + rank * 0.2,
              0.95,
              { taper: 0.24, nodes: rank === 0 },
            )
          }
        }
        add(arc(bx, by, 0.15 * s, 0.11 * s, 0, Math.PI * 2, 18), 0.085 * s, 0.44, 0.9, { nodes: true })
        add(
          [
            [bx + 0.1 * s, by - 0.05 * s],
            [bx + 0.19 * s, by - 0.17 * s],
            [bx + 0.25 * s, by - 0.31 * s],
          ],
          0.045 * s,
          0.6,
          0.98,
          { taper: 0.5 },
        )
        add(line(bx + 0.25 * s, by - 0.31 * s, bx + 0.31 * s, by - 0.36 * s, 4), 0.012 * s, 0.15, 0.4, { taper: 0.2 })
        add(arc(bx - 0.13 * s, by + 0.03 * s, 0.09 * s, 0.05 * s, Math.PI * 0.72, Math.PI * 1.5, 9), 0.045 * s, 0.22, 0.7, { taper: 0.18 })
        if (s === near) {
          for (const lx of [-0.03, 0.05]) add(line(bx + lx * s, by + 0.1 * s, bx + (lx - 0.03) * s, by + 0.42 * s, 9), 0.014 * s, 0.2, 0.38, { nodes: true })
          E.push({ kind: 'disc', cx: bx + 0.262 * s, cy: by - 0.325 * s, r: 0.008 * s, t: 0.2 })
        }
      }
      for (let c = 0; c < 3; c += 1) add(wave(0.05, 0.95, 0.12 + c * 0.035, 0.012, 2.2, 16, c), 0.005, 0.78, 1, { jitter: 0.5 })
      break
    }

    case 'peony': {
      for (let ring = 4; ring >= 0; ring -= 1) {
        const r = 0.085 + ring * 0.072
        const petals = 5 + ring * 3
        for (let k = 0; k < petals; k += 1) {
          const a0 = (k / petals) * Math.PI * 2 + ring * 0.26
          add(
            arc(0.5, 0.5, r, r * 0.88, a0, a0 + ((Math.PI * 2) / petals) * 0.8, 4),
            0.05 + ring * 0.013,
            0.9 - ring * 0.13,
            0.3 + ring * 0.05,
            { taper: 0.3, nodes: ring < 2 },
          )
        }
      }
      for (let s = 0; s < 13; s += 1) {
        const a = (s / 13) * Math.PI * 2
        add(line(0.5 + Math.cos(a) * 0.028, 0.5 + Math.sin(a) * 0.026, 0.5 + Math.cos(a) * 0.072, 0.5 + Math.sin(a) * 0.064, 3), 0.011, 0.6, 1, { taper: 0.4 })
      }
      E.push({ kind: 'disc', cx: 0.5, cy: 0.5, r: 0.026, t: 0.95 })
      for (let f = 0; f < 4; f += 1) {
        const side = f % 2 ? 1 : -1
        add(arc(0.5 + side * 0.3, 0.8 - f * 0.12, 0.1, 0.042 * side, side > 0 ? -1.2 : Math.PI + 1.2, side > 0 ? 1.2 : Math.PI - 1.2, 9), 0.036, 0.22, 0.62, { taper: 0.22 })
      }
      break
    }

    case 'landscape': {
      for (let h = 0; h < 4; h += 1) {
        const y = 0.4 + h * 0.13
        const amp = 0.11 - h * 0.016
        add(wave(0, 1, y, amp, 1.15 + h * 0.25, 26, h * 0.7), 0.062, 0.2 + h * 0.16, 0.74 - h * 0.05, { nodes: h === 0 })
        if (h < 3) add(wave(0.08, 0.94, y + 0.055, amp * 0.45, 1.7, 14, h), 0.02, 0.12, 0.4)
      }
      E.push({ kind: 'disc', cx: 0.76, cy: 0.19, r: 0.07, t: 0.97 })
      for (let w = 0; w < 8; w += 1) add(wave(0.04, 0.96, 0.86 + w * 0.016, 0.011, 2.4, 16, w * 0.9), 0.008, 0.5 + (w % 3) * 0.16, 0.96, { jitter: 0.6 })
      for (let p = 0; p < 3; p += 1) {
        const px = 0.13 + p * 0.05
        add(line(px, 0.84, px - 0.007, 0.7 - p * 0.02, 6), 0.012, 0.14, 0.3, { taper: 0.6 })
        for (let b = 0; b < 3; b += 1) add(arc(px - 0.007, 0.73 - b * 0.042 - p * 0.02, 0.033 - b * 0.008, 0.013, Math.PI * 1.06, Math.PI * 1.94, 6), 0.014, 0.26, 0.64, { taper: 0.4 })
      }
      break
    }

    case 'koi': {
      for (let f = 0; f < 2; f += 1) {
        const cx = 0.34 + f * 0.34
        const dir = f ? -1 : 1
        add(
          Array.from({ length: 17 }, (_, i) => {
            const t = i / 16
            return [cx + Math.sin(t * Math.PI * 1.5) * 0.14 * dir, 0.18 + t * 0.64] as Pt
          }),
          0.1,
          f ? 0.34 : 0.24,
          0.95,
          { taper: 0.4, nodes: true },
        )
        add(arc(cx + 0.06 * dir, 0.44, 0.06, 0.05 * dir, dir > 0 ? -0.2 : Math.PI + 0.2, dir > 0 ? 1.3 : Math.PI - 1.3, 7), 0.032, 0.52, 0.96, { taper: 0.25 })
        add(arc(cx - 0.05 * dir, 0.58, 0.055, 0.045 * dir, dir > 0 ? Math.PI * 0.9 : Math.PI * 0.1, dir > 0 ? Math.PI * 2 : Math.PI * 1.2, 7), 0.03, 0.44, 0.92, { taper: 0.25 })
        for (const s of [-1, 1]) add(arc(cx, 0.84, 0.075, 0.06, s > 0 ? -0.2 : Math.PI * 0.8, s > 0 ? 1 : Math.PI * 2, 6), 0.026, 0.6, 1, { taper: 0.2 })
        E.push({ kind: 'disc', cx: cx + 0.012 * dir, cy: 0.23, r: 0.01, t: 0.16 })
      }
      for (let r = 0; r < 5; r += 1) add(arc(0.5, 0.5, 0.22 + r * 0.1, 0.05, Math.PI * 0.18, Math.PI * 0.82, 10), 0.007, 0.72, 1, { jitter: 0.45 })
      break
    }

    case 'camel': {
      for (let d = 0; d < 4; d += 1) add(wave(0, 1, 0.5 + d * 0.15, 0.17 - d * 0.035, 1.2 + d * 0.3, 24, d * 0.9), 0.075, 0.24 + d * 0.14, 0.84 - d * 0.05, { nodes: d === 0 })
      E.push({ kind: 'disc', cx: 0.19, cy: 0.19, r: 0.082, t: 0.97 })
      for (let c = 0; c < 3; c += 1) pushCamel(0.4 + c * 0.2, 0.5 - c * 0.05, 1 - c * 0.15, 0.44 - c * 0.06)
      break
    }

    case 'portrait': {
      add(arc(0.5, 0.44, 0.2, 0.25, Math.PI * 0.82, Math.PI * 2.18, 20), 0.075, 0.06, 0.32, { nodes: true })
      add(arc(0.5, 0.46, 0.166, 0.216, Math.PI * 0.9, Math.PI * 2.1, 18), 0.058, 0.52, 0.9, { taper: 0.92 })
      for (let r = 0; r < 4; r += 1) add(arc(0.5, 0.47, 0.106 - r * 0.018, 0.15 - r * 0.024, 0.34, Math.PI - 0.34, 11), 0.03, 0.6 + r * 0.08, 0.96, { jitter: 0.6 })
      for (const ex of [-1, 1]) {
        E.push({ kind: 'disc', cx: 0.5 + ex * 0.055, cy: 0.42, r: 0.012, t: 0.14 })
        add(arc(0.5 + ex * 0.055, 0.385, 0.032, 0.013, Math.PI * 1.1, Math.PI * 1.9, 5), 0.008, 0.2, 0.42)
      }
      add(line(0.5, 0.44, 0.5, 0.52, 5), 0.011, 0.44, 0.7)
      add(arc(0.5, 0.55, 0.048, 0.02, 0.28, Math.PI - 0.28, 8), 0.017, 0.3, 0.6)
      add(arc(0.5, 0.9, 0.28, 0.17, Math.PI, Math.PI * 2, 22), 0.1, 0.2, 0.66, { nodes: true })
      add(arc(0.5, 0.79, 0.11, 0.055, 0.2, Math.PI - 0.2, 9), 0.03, 0.56, 0.92)
      for (let s = 0; s < 14; s += 1) add(line(0.05 + s * 0.068, 0.02, 0.01 + s * 0.068, 0.2, 3), 0.017, 0.6, 0.96, { jitter: 0.5 })
      break
    }

    case 'botanical': {
      for (let b = 0; b < 3; b += 1) {
        const bx = 0.24 + b * 0.26
        add(
          Array.from({ length: 15 }, (_, i) => {
            const t = i / 14
            return [bx + Math.sin(t * 2.7 + b) * 0.055, 0.97 - t * 0.76] as Pt
          }),
          0.026,
          0.26,
          0.64,
          { nodes: true },
        )
        for (let l = 0; l < 8; l += 1) {
          const t = 0.16 + l * 0.09
          const y = 0.97 - t * 0.76
          const side = l % 2 ? 1 : -1
          const len = 0.09 - l * 0.006
          add(arc(bx + side * len * 0.5, y, len * 0.5, 0.028 * side, side > 0 ? -1.25 : Math.PI + 1.25, side > 0 ? 1.25 : Math.PI - 1.25, 7), 0.04, 0.22 + (l % 4) * 0.16, 0.88, { taper: 0.2, nodes: l % 3 === 0 })
          add(line(bx + side * len * 0.14, y, bx + side * len * 0.9, y - side * 0.012, 4), 0.006, 0.1, 0.3)
        }
        E.push({ kind: 'disc', cx: bx + 0.014, cy: 0.2 - b * 0.026, r: 0.019, t: 0.95 })
        for (let p = 0; p < 6; p += 1) {
          const a = (p / 6) * Math.PI * 2
          add(arc(bx + 0.014 + Math.cos(a) * 0.026, 0.2 - b * 0.026 + Math.sin(a) * 0.024, 0.013, 0.013, a - 0.5, a + 0.5, 3), 0.015, 0.74, 1, { taper: 0.5 })
        }
      }
      add(wave(0.02, 0.98, 0.99, 0.012, 2, 14), 0.014, 0.18, 0.44)
      break
    }

    case 'geometric': {
      const cols = 7
      const rows = 7
      for (let i = 0; i < cols; i += 1) {
        for (let j = 0; j < rows; j += 1) {
          const cx = (i + 0.5) / cols
          const cy = (j + 0.5) / rows
          const s = (0.52 / cols) * (0.74 + rand() * 0.5)
          const rot = ((i + j) % 2) * Math.PI * 0.25
          const quad: Pt[] = [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a) => [
            cx + Math.cos(a + rot) * s,
            cy + Math.sin(a + rot) * s * 1.3,
          ])
          R.push({
            c0: quad[0],
            c1: quad[2],
            n: [0, 1],
            w0: 0,
            w1: 0,
            bulk: s,
            t: 0.16 + ((i * 3 + j * 5) % 7) / 8,
            op: 0.66 + rand() * 0.34,
            sheen: 0.2 + rand() * 0.3,
            node: (i + j) % 5 === 0,
            tile: quad,
          })
        }
      }
      for (let d = -3; d < 8; d += 1) add(line(d * 0.15, 0, d * 0.15 + 1, 1, 12), 0.008, 0.74, 1, { jitter: 0.4 })
      for (const [x, y] of [[0.5, 0.5], [0.24, 0.24], [0.76, 0.76]] as [number, number][]) add(arc(x, y, 0.085, 0.085, 0, Math.PI * 2, 16), 0.012, 0.28, 0.86)
      break
    }

    case 'architecture': {
      for (let a = 0; a < 4; a += 1) {
        const cx = 0.15 + a * 0.233
        const top = 0.15 + (a % 2) * 0.05
        for (const side of [-1, 1]) {
          add(line(cx + side * 0.082, 0.92, cx + side * 0.082, top + 0.11, 14), 0.03, 0.28, 0.74, { nodes: true })
          add(line(cx + side * 0.056, 0.92, cx + side * 0.056, top + 0.14, 9), 0.014, 0.52, 0.92, { jitter: 0.6 })
        }
        add(arc(cx, top + 0.12, 0.082, 0.105, Math.PI, Math.PI * 2, 12), 0.032, 0.34, 0.9, { nodes: a % 2 === 0 })
        add(arc(cx, top + 0.165, 0.046, 0.07, Math.PI, Math.PI * 2, 8), 0.022, 0.1, 0.42)
        E.push({ kind: 'disc', cx, cy: top + 0.205, r: 0.02, t: 0.95 })
      }
      for (let h = 0; h < 4; h += 1) add(wave(0.02, 0.98, 0.94 - h * 0.022, 0.035, 1.4, 18, h * 0.5), 0.024, 0.2 + h * 0.16, 0.76)
      for (let b = 0; b < 11; b += 1) add(line(0.06 + b * 0.078, 0.9, 0.06 + b * 0.078, 0.855, 3), 0.008, 0.62, 0.96)
      break
    }
  }

  return { ribbons: R, extras: E }
}

const W = 300

export default function StrawArt({ motif, palette, ratio = 1.36, seed = 7, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const H = Math.round(W / ratio)
  const rand = rng(seed * 2654435761)
  const { ribbons: laid, extras } = compose(motif, rand)
  const ramp = makeRamp(palette)
  const toneAt = (t: number): string => css(ramp(t))
  const quad = (pts: Pt[]): string => pts.map((v) => `${v[0].toFixed(4)},${v[1].toFixed(4)}`).join(' ')

  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`wheat straw painting motif: ${motif}`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={palette[2]} />
          <stop offset="48%" stopColor={palette[0]} stopOpacity="0.4" />
          <stop offset="100%" stopColor={palette[1]} stopOpacity="0.55" />
        </linearGradient>
        {/* One directional sheen reused by every ribbon: lit on the convex edge. */}
        <linearGradient id={`weave-${uid}`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#fff8e6" stopOpacity="0.9" />
          <stop offset="38%" stopColor="#efdcbb" stopOpacity="0.5" />
          <stop offset="72%" stopColor="#c79a5b" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#7d5227" stopOpacity="0.65" />
        </linearGradient>
        <pattern id={`strip-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <rect width="7" height="7" fill="transparent" />
          <rect width="2.2" height="7" fill="#fff5dd" opacity="0.45" />
          <rect x="4.4" width="0.7" height="7" fill="#8a5f2e" opacity="0.18" />
        </pattern>
        {/* Paper fibre, drawn as crossed strokes: cheaper and steadier than a turbulence filter. */}
        <pattern id={`fibre-${uid}`} width="13" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-11)">
          <path d="M0 3 Q 6.5 0 13 3.4" fill="none" stroke="#c9a86f" strokeWidth="0.5" opacity="0.26" />
          <path d="M0 8 Q 7 11 13 7.6" fill="none" stroke="#e7d4ae" strokeWidth="0.6" opacity="0.32" />
        </pattern>
        <radialGradient id={`glow-${uid}`} cx="0.28" cy="0.18" r="0.9">
          <stop offset="0%" stopColor="#fffdf5" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#fffaf0" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#fffaf0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`vignette-${uid}`} cx="0.5" cy="0.5" r="0.72">
          <stop offset="60%" stopColor="#2e2018" stopOpacity="0" />
          <stop offset="100%" stopColor="#2e2018" stopOpacity="0.32" />
        </radialGradient>
        {/* Relief as one filter pass over the whole collage, not a shadow per ribbon. */}
        <filter id={`relief-${uid}`} x="-8%" y="-8%" width="116%" height="116%">
          <feDropShadow dx="0.8" dy="1.2" stdDeviation="1.1" floodColor="#2e1c10" floodOpacity="0.4" />
        </filter>
      </defs>

      <rect width={W} height={H} fill={`url(#bg-${uid})`} />
      <rect width={W} height={H} fill={`url(#strip-${uid})`} opacity="0.16" />
      <rect width={W} height={H} fill={`url(#fibre-${uid})`} opacity="0.5" />

      {/* Relief on the cut pieces only. A group shadow over ten thousand ribbons
          would be expensive to rasterise and would only outline the whole mass —
          the depth *between* ribbons comes from each piece's own lit edge and seam. */}
      <g filter={`url(#relief-${uid})`}>
        {/* Silhouettes and discs are placed in pixel space so a sun stays round
            instead of shearing with the panel's aspect ratio. */}
        {extras.map((e, i) => {
          if (e.kind === 'shape' && e.pts) {
            const pts = e.pts
              .map((p) => `${((e.cx + p[0]) * W).toFixed(1)},${((e.cy + p[1]) * H).toFixed(1)}`)
              .join(' ')
            return (
              <g key={`e${i}`}>
                <polygon points={pts} fill={toneAt(e.t)} opacity="0.95" />
                <polygon points={pts} fill={`url(#weave-${uid})`} opacity="0.36" />
              </g>
            )
          }
          const R = Math.max(1.1, e.r * Math.min(W, H))
          const cx = (e.cx * W).toFixed(1)
          const cy = (e.cy * H).toFixed(1)
          const r = R.toFixed(1)
          return (
            <g key={`e${i}`}>
              <circle cx={cx} cy={cy} r={r} fill={toneAt(e.t)} opacity="0.93" />
              <circle cx={cx} cy={cy} r={r} fill={`url(#weave-${uid})`} opacity="0.4" />
              {e.r > 0.05 && <circle cx={cx} cy={cy} r={(R * 0.6).toFixed(1)} fill={css(ramp(0.99))} opacity="0.45" />}
            </g>
          )
        })}
      </g>

      <g transform={`scale(${W},${H})`}>
          {laid.map((r, i) => {
            if (r.tile) {
              const t = r.tile
              const cx = (t[0][0] + t[2][0]) / 2
              const cy = (t[0][1] + t[2][1]) / 2
              // Half the tile catches the light, so the lattice reads as faceted.
              const facet: Pt[] = [t[0], t[1], [cx, cy], t[3]]
              return (
                <g key={`t${i}`}>
                  <polygon points={quad(t)} fill={toneAt(r.t)} opacity={r.op} />
                  <polygon points={quad(t)} fill={`url(#weave-${uid})`} opacity={r.sheen} />
                  <polygon points={quad(facet)} fill={css(mix(ramp(r.t), SHEEN, 0.5))} opacity={r.op * 0.5} />
                  {r.node && <polygon points={quad(t)} fill="none" stroke={css(mix(ramp(r.t), BURN, 0.5))} strokeWidth="0.004" opacity="0.6" />}
                </g>
              )
            }
            const base = band(r, -1, 1)
            const light = band(r, 0.55, 1)
            const seam = band(r, -1, -0.48)
            const gloss = band(r, -0.05, 0.72)
            // Hairline pieces cannot carry shading — at that width it just muddies them.
            const thin = r.bulk < 0.03
            return (
              <g key={`r${i}`}>
                <polygon points={quad(base)} fill={toneAt(r.t)} opacity={r.op} />
                {!thin && <polygon points={quad(gloss)} fill={`url(#weave-${uid})`} opacity={r.sheen} />}
                {thin && <polygon points={quad(base)} fill={`url(#weave-${uid})`} opacity={r.sheen * 0.8} />}
                {!thin && <polygon points={quad(light)} fill={css(mix(ramp(r.t), SHEEN, 0.6))} opacity={r.op * 0.5} />}
                {!thin && <polygon points={quad(seam)} fill={css(mix(ramp(r.t), BURN, 0.62))} opacity={r.op * 0.45} />}
                {r.node && (
                  <polygon
                    points={quad([
                      at(r.c0, r.n, r.w0, -1.05),
                      at(r.c0, r.n, r.w0, 1.05),
                      at(lerp(r.c0, r.c1, 0.34), r.n, (r.w0 + r.w1) / 2, 1.05),
                      at(lerp(r.c0, r.c1, 0.34), r.n, (r.w0 + r.w1) / 2, -1.05),
                    ])}
                    fill={css(mix(ramp(r.t), BURN, 0.45))}
                    opacity="0.4"
                  />
                )}
              </g>
            )
          })}
      </g>

      <rect width={W} height={H} fill={`url(#glow-${uid})`} />
      <rect width={W} height={H} fill={`url(#vignette-${uid})`} />

      {/* 装裱 / mount: outer rule, gilt line, inner window */}
      <rect x="4" y="4" width={W - 8} height={H - 8} fill="none" stroke="rgba(184,144,86,0.34)" strokeWidth="0.6" />
      <rect x="7" y="7" width={W - 14} height={H - 14} fill="none" stroke="rgba(46,32,24,0.32)" strokeWidth="1" />
      <rect x="11" y="11" width={W - 22} height={H - 22} fill="none" stroke="rgba(255,248,232,0.55)" strokeWidth="0.7" />
    </svg>
  )
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
