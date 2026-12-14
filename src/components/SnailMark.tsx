import { snailVariant } from '../data/snails'

/** A real spiral, computed rather than guessed. */
function spiralPath(cx: number, cy: number, rMax: number, turns = 2.15): string {
  const steps = 44
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const a = u * turns * Math.PI * 2 - Math.PI / 2
    const r = u * rMax
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`
  }
  return d
}

const SHELL = {
  vermilion: { fill: 'var(--vermilion)', line: 'var(--paper)' },
  ink: { fill: 'var(--ink)', line: 'var(--paper)' },
  muted: { fill: 'var(--muted)', line: 'var(--paper)' },
} as const

/**
 * The snail, drawn. Not an emoji: a foot, a filled shell with a true spiral,
 * two eye stalks, and a soft trail. Every snail varies slightly by id.
 */
export function SnailMark({
  id,
  size = 28,
  shell = 'vermilion',
  trail = false,
  label,
}: {
  id: string
  size?: number
  shell?: keyof typeof SHELL
  trail?: boolean
  /**
   * The snail is the subject, not decoration: the portrait on its own page
   * needs a name for a screen reader. Everywhere else the name sits beside the
   * mark, so the drawing stays hidden and the page says it once.
   */
  label?: string
}) {
  const v = snailVariant(id)
  const colours = SHELL[shell]
  const r = 8.9 * v.shellScale
  const cx = 19
  const cy = 12.6

  return (
    <svg
      viewBox="0 0 52 30"
      width={size}
      height={(size * 30) / 52}
      className="snailmark"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
    >
      {trail ? (
        <path
          d="M2 26.6c6.5 1 12.9 1.2 19.4.6"
          stroke="var(--ink)"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
          opacity={v.trailOpacity * 0.5}
        />
      ) : null}

      {/* foot */}
      <path
        d="M5.2 25.6c-2.1 0-3.4-.7-3.4-1.7 0-1.2 1.2-1.9 3.3-2.2l4.4-.5c3-.4 4.6-1.6 7.6-1.9 2.6-.3 5.4-.3 8.2-.3h3.1c3.8 0 7.1 1.6 9.3 3.7.6.6 1 1.1 1 1.6 0 .8-1.1 1.3-2.7 1.3H5.2Z"
        fill="var(--snail-body)"
      />

      {/* neck and head */}
      <path
        d="M34.4 20.9c.2-3.5 1.9-6.9 3.7-9.2 1-1.3 2.7-1.3 3.6-.2.8 1 .5 2.3-.4 3.5-1.5 2-2 4-2 5.9h-4.9Z"
        fill="var(--snail-body)"
      />

      {/* eye stalks */}
      <g transform={`rotate(${v.stalkAngle} 38 12)`} stroke="var(--snail-body)" strokeWidth="1.5" strokeLinecap="round">
        <path d="M38.9 12.5 40.6 5.9" />
        <path d="M35.9 13.2 33.9 7.4" />
        <circle cx="40.8" cy="4.9" r="1.5" fill="var(--snail-body)" stroke="none" />
        <circle cx="33.7" cy="6.4" r="1.3" fill="var(--snail-body)" stroke="none" />
      </g>

      {/* shell */}
      <circle cx={cx} cy={cy} r={r} fill={colours.fill} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--ink)" strokeOpacity="0.28" strokeWidth="0.9" />
      <path
        d={spiralPath(cx, cy, r * 0.78)}
        fill="none"
        stroke={colours.line}
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
    </svg>
  )
}

/** A small lettuce leaf, for the end of the track. */
export function Lettuce({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        d="M12 21.5c-4.6-1.6-8.3-5.5-8.3-10.2 0-3.1 1.7-6 4.3-7.6.5-.3 1.1 0 1.3.6.4-1.9 1.6-3.4 3.4-3.4 1.8 0 3 1.5 3.4 3.4.2-.6.8-.9 1.3-.6 2.6 1.6 4.3 4.5 4.3 7.6 0 4.7-3.7 8.6-8.3 10.2-.7.2-1.4.2-1.4.2Z"
        fill="var(--ink)"
      />
      <path d="M12 21V9.5M12 14.5l-3.1-2.4M12 17.2l3.2-2.4" stroke="var(--paper)" strokeWidth="1.1" strokeLinecap="round" fill="none" />
    </svg>
  )
}
