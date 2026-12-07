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
interface Patch {
  pts: string
  tone: number
  op: number
}

/**
 * A patch is a quad centred on a point, oriented along the local tangent —
 * the same geometry as laying a scraped straw ribbon onto a curve.
 */
function patchesAlong(path: Pt[], width: number, rand: () => number, tone: number, taper = 1): Patch[] {
  const out: Patch[] = []
  for (let i = 0; i < path.length - 1; i += 1) {
    const [x0, y0] = path[i]
    const [x1, y1] = path[i + 1]
    const dx = x1 - x0
    const dy = y1 - y0
    const len = Math.hypot(dx, dy) || 1e-6
    const nx = -dy / len
    const ny = dx / len
    const fall = taper ? 1 - (i / (path.length - 1)) * (1 - taper) : 1
    const w = (width / 2) * (0.7 + rand() * 0.55) * fall
    const along = len * 0.58
    const ax = (dx / len) * along
    const ay = (dy / len) * along
    const pts = [
      [x0 - ax * 0.5 + nx * w, y0 - ay * 0.5 + ny * w],
      [x0 + ax * 0.5 + nx * w * 0.7, y0 + ay * 0.5 + ny * w * 0.7],
      [x0 + ax * 0.5 - nx * w * 0.7, y0 + ay * 0.5 - ny * w * 0.7],
      [x0 - ax * 0.5 - nx * w, y0 - ay * 0.5 - ny * w],
    ]
    out.push({
      pts: pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' '),
      tone,
      op: 0.62 + rand() * 0.34,
    })
  }
  return out
}

const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 16): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })

const line = (x0: number, y0: number, x1: number, y1: number, n = 14): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n])

/**
 * Builds the patch set for a motif in a normalised 0..1 canvas.
 * Motifs are deliberately abstract-collage rather than literal illustration:
 * straw painting reads as assembled blocks, not drawn outlines.
 */
function compose(motif: Motif, rand: () => number): { patches: Patch[]; extras: Extra[] } {
  const P: Patch[] = []
  const E: Extra[] = []
  const add = (path: Pt[], w: number, tone: number, taper?: number) =>
    P.push(...patchesAlong(path, w, rand, tone, taper))

  /**
   * Small figures cannot be built from ribbon patches — at this size the quads
   * overlap into noise — so a camel is laid as one solid silhouette piece plus legs.
   */
  const pushCamel = (x: number, y: number, s: number, tone: number) => {
    const body: Pt[] = [
      [-0.085, -0.005], [-0.075, -0.048], [-0.05, -0.058], [-0.028, -0.044], [-0.005, -0.055],
      [0.02, -0.062], [0.04, -0.044], [0.05, -0.028], [0.062, -0.05], [0.078, -0.082],
      [0.098, -0.09], [0.108, -0.078], [0.1, -0.068], [0.082, -0.066], [0.07, -0.04],
      [0.062, -0.005], [0.05, 0.006], [-0.05, 0.008], [-0.082, 0.004],
    ]
    E.push({ kind: 'shape', cx: x, cy: y, r: 0, tone, pts: body.map((p) => [p[0] * s, p[1] * s] as Pt) })
    for (const [lx, ly1] of [[-0.062, 0.085], [-0.034, 0.082], [0.03, 0.088], [0.055, 0.085]] as [number, number][]) {
      const w = 0.0075
      E.push({
        kind: 'shape',
        cx: x,
        cy: y,
        r: 0,
        tone,
        pts: [[-w, 0.004], [w, 0.004], [w, ly1], [-w, ly1]].map((p) => [(p[0] + lx) * s, p[1] * s] as Pt),
      })
    }
  }

  switch (motif) {
    case 'crane': {
      for (const s of [-1, 1]) {
        add(arc(0.5, 0.52, 0.3, 0.17 * s, s > 0 ? 0.25 : Math.PI - 0.25, s > 0 ? Math.PI - 0.25 : 0.25, 20), 0.15, 0, 0.35)
      }
      add(arc(0.5, 0.5, 0.16, 0.13, 0, Math.PI * 2, 22), 0.17, 1)
      add(line(0.56, 0.44, 0.76, 0.2, 9), 0.05, 2, 0.6)
      add(arc(0.76, 0.2, 0.04, 0.035, Math.PI, Math.PI * 2, 6), 0.035, 1)
      add(line(0.5, 0.62, 0.44, 0.9, 8), 0.022, 1)
      add(line(0.56, 0.62, 0.63, 0.9, 8), 0.022, 1)
      break
    }
    case 'peony': {
      for (let ring = 0; ring < 5; ring += 1) {
        const r = 0.09 + ring * 0.072
        const petals = 6 + ring * 3
        for (let k = 0; k < petals; k += 1) {
          const a0 = (k / petals) * Math.PI * 2 + ring * 0.22
          add(arc(0.5, 0.5, r, r * 0.82, a0, a0 + (Math.PI * 2) / petals * 0.72, 7), 0.05 + ring * 0.012, ring % 2)
        }
      }
      add(arc(0.5, 0.5, 0.05, 0.05, 0, Math.PI * 2, 12), 0.035, 2)
      break
    }
    case 'landscape': {
      for (let h = 0; h < 4; h += 1) {
        const y = 0.42 + h * 0.14
        const amp = 0.1 - h * 0.014
        add(Array.from({ length: 26 }, (_, i) => [i / 25, y - Math.sin((i / 25) * Math.PI * (1.1 + h * 0.2)) * amp]), 0.075, h % 2)
      }
      E.push({ kind: 'disc', cx: 0.74, cy: 0.24, r: 0.085, tone: 2 })
      for (let w = 0; w < 5; w += 1) add(line(0.06 + w * 0.03, 0.88 + w * 0.017, 0.94 - w * 0.03, 0.88 + w * 0.017, 18), 0.012, 1)
      break
    }
    case 'koi': {
      for (let f = 0; f < 2; f += 1) {
        const cx = 0.34 + f * 0.34
        const dir = f ? -1 : 1
        add(
          Array.from({ length: 24 }, (_, i) => {
            const t = i / 23
            return [cx + Math.sin(t * Math.PI * 1.5) * 0.13 * dir, 0.2 + t * 0.62] as Pt
          }),
          0.11,
          f ? 1 : 0,
          0.55,
        )
        add(arc(cx + 0.1 * dir, 0.8, 0.09, 0.09, dir > 0 ? 0.4 : Math.PI - 1.1, dir > 0 ? 2.7 : Math.PI + 0.4, 9), 0.05, 1)
        add(arc(cx - 0.02 * dir, 0.28, 0.05, 0.05, 0, Math.PI * 2, 8), 0.022, 1)
      }
      break
    }
    case 'camel': {
      for (let d = 0; d < 3; d += 1) {
        const y = 0.56 + d * 0.15
        add(Array.from({ length: 30 }, (_, i) => [i / 29, y - Math.sin((i / 29) * Math.PI * 1.3 + d) * (0.16 - d * 0.03)]), 0.1, d % 2)
      }
      E.push({ kind: 'disc', cx: 0.2, cy: 0.22, r: 0.1, tone: 2 })
      for (let c = 0; c < 3; c += 1) pushCamel(0.4 + c * 0.2, 0.55 - c * 0.045, 1 - c * 0.13, 1)
      break
    }
    case 'portrait': {
      add(arc(0.5, 0.44, 0.19, 0.24, Math.PI * 0.85, Math.PI * 2.15, 24), 0.08, 1)
      for (let r = 0; r < 4; r += 1) {
        add(arc(0.5, 0.46, 0.1 - r * 0.02, 0.14 - r * 0.024, 0.3, Math.PI - 0.3, 16), 0.036, r % 2)
      }
      E.push({ kind: 'disc', cx: 0.44, cy: 0.42, r: 0.014, tone: 1 })
      E.push({ kind: 'disc', cx: 0.56, cy: 0.42, r: 0.014, tone: 1 })
      add(arc(0.5, 0.54, 0.05, 0.026, 0.2, Math.PI - 0.2, 10), 0.022, 2)
      add(arc(0.5, 0.86, 0.26, 0.13, Math.PI, Math.PI * 2, 22), 0.1, 0)
      for (let s = 0; s < 12; s += 1) add(line(0.06 + s * 0.078, 0.02, 0.02 + s * 0.078, 0.2, 3), 0.02, 1)
      break
    }
    case 'botanical': {
      for (let b = 0; b < 3; b += 1) {
        const bx = 0.26 + b * 0.24
        add(Array.from({ length: 22 }, (_, i) => {
          const t = i / 21
          return [bx + Math.sin(t * 2.6 + b) * 0.05, 0.95 - t * 0.74] as Pt
        }), 0.03, 1)
        // Leaves alternate sides and grow as thick crescents; the palest tone is
        // reserved for the odd seed so the spray keeps contrast against the ground.
        for (let l = 0; l < 8; l += 1) {
          const t = 0.16 + l * 0.095
          const y = 0.95 - t * 0.74
          const side = l % 2 ? 1 : -1
          const len = 0.088 - l * 0.005
          add(
            arc(bx + side * len * 0.5, y, len * 0.5, 0.03 * side, side > 0 ? -1.25 : Math.PI + 1.25, side > 0 ? 1.25 : Math.PI - 1.25, 9),
            0.042,
            l % 4 === 0 ? 0 : 1,
          )
        }
        E.push({ kind: 'disc', cx: bx + 0.015, cy: 0.2 - b * 0.025, r: 0.021, tone: 0 })
      }
      break
    }
    case 'geometric': {
      const cols = 7
      const rows = 7
      for (let i = 0; i < cols; i += 1) {
        for (let j = 0; j < rows; j += 1) {
          const cx = (i + 0.5) / cols
          const cy = (j + 0.5) / rows
          const s = (0.5 / cols) * (0.7 + rand() * 0.5)
          const rot = ((i + j) % 2) * Math.PI * 0.25
          const quad: Pt[] = [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a) => [
            cx + Math.cos(a + rot) * s,
            cy + Math.sin(a + rot) * s * 1.3,
          ])
          P.push({ pts: quad.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(' '), tone: (i + j) % 3, op: 0.5 + rand() * 0.5 })
        }
      }
      break
    }
    case 'architecture': {
      for (let a = 0; a < 4; a += 1) {
        const cx = 0.16 + a * 0.23
        const top = 0.16 + (a % 2) * 0.05
        add(line(cx - 0.08, 0.9, cx - 0.08, top + 0.1, 16), 0.032, 0)
        add(line(cx + 0.08, 0.9, cx + 0.08, top + 0.1, 16), 0.032, 0)
        add(arc(cx, top + 0.12, 0.08, 0.1, Math.PI, Math.PI * 2, 12), 0.034, 1)
        add(arc(cx, top + 0.16, 0.045, 0.07, Math.PI, Math.PI * 2, 10), 0.026, 2)
      }
      for (let h = 0; h < 3; h += 1) {
        add(Array.from({ length: 22 }, (_, i) => [i / 21, 0.93 - h * 0.02 - Math.sin((i / 21) * Math.PI) * 0.04]), 0.03, h % 2)
      }
      break
    }
  }
  return { patches: P, extras: E }
}

interface Extra {
  kind: 'disc' | 'shape'
  cx: number
  cy: number
  r: number
  tone: number
  /** For 'shape': outline offsets in normalised units, relative to (cx, cy). */
  pts?: Pt[]
}

const W = 300

export default function StrawArt({ motif, palette, ratio = 1.36, seed = 7, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const H = Math.round(W / ratio)
  const rand = rng(seed * 2654435761)
  const { patches, extras } = compose(motif, rand)
  const toneOf = (i: number) => palette[i % palette.length]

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
          <stop offset="55%" stopColor={palette[0]} stopOpacity="0.35" />
          <stop offset="100%" stopColor={palette[1]} stopOpacity="0.5" />
        </linearGradient>
        {/* Straw ribbons carry a directional sheen along their length. */}
        <linearGradient id={`weave-${uid}`} x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0%" stopColor="#fff6df" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#e9d5ad" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#9a6d34" stopOpacity="0.6" />
        </linearGradient>
        <pattern id={`strip-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <rect width="6" height="6" fill="transparent" />
          <rect width="2.4" height="6" fill="#fff3d8" opacity="0.5" />
        </pattern>
        <radialGradient id={`glow-${uid}`} cx="0.3" cy="0.2" r="0.85">
          <stop offset="0%" stopColor="#fffaf0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fffaf0" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={W} height={H} fill={`url(#bg-${uid})`} />
      <rect width={W} height={H} fill={`url(#strip-${uid})`} opacity="0.18" />

      {/* Discs are drawn in pixel space so a sun stays round instead of shearing
          with the panel's aspect ratio — the scaled group below would squash it. */}
      {extras.map((e, i) => {
        if (e.kind === 'shape' && e.pts) {
          const pts = e.pts.map((p) => `${((e.cx + p[0]) * W).toFixed(1)},${((e.cy + p[1]) * H).toFixed(1)}`).join(' ')
          return (
            <g key={`e${i}`}>
              <polygon points={pts} fill={toneOf(e.tone)} opacity="0.93" />
              <polygon points={pts} fill={`url(#weave-${uid})`} opacity="0.33" />
            </g>
          )
        }
        const R = e.r * Math.min(W, H)
        const cx = e.cx * W
        const cy = e.cy * H
        return (
          <g key={`e${i}`}>
            <circle cx={cx} cy={cy} r={R} fill={toneOf(e.tone)} opacity="0.9" />
            <circle cx={cx} cy={cy} r={R} fill={`url(#weave-${uid})`} opacity="0.4" />
          </g>
        )
      })}

      <g transform={`scale(${W},${H})`}>
        {patches.map((p, i) => (
          <g key={`p${i}`}>
            <polygon points={p.pts} fill={toneOf(p.tone)} opacity={p.op} />
            <polygon points={p.pts} fill={`url(#weave-${uid})`} opacity={p.op * 0.42} />
          </g>
        ))}
      </g>

      <rect width={W} height={H} fill={`url(#glow-${uid})`} />
      {/* 装裱内边 / mount edge */}
      <rect
        x="7"
        y="7"
        width={W - 14}
        height={H - 14}
        fill="none"
        stroke="rgba(46,32,24,0.3)"
        strokeWidth="1"
      />
      <rect
        x="11"
        y="11"
        width={W - 22}
        height={H - 22}
        fill="none"
        stroke="rgba(255,248,232,0.5)"
        strokeWidth="0.7"
      />
    </svg>
  )
}
