import type { ReactNode } from 'react'

type Props = {
  className?: string
  title?: string
  /** Pixel size (width=height). Default 12. */
  size?: number
}

/**
 * Two up-pointing carets stacked vertically (chevron, no shaft).
 * Not side-by-side ^^.
 */
export function PriorityMark({ className, title, size = 12 }: Props) {
  return (
    <svg
      className={className ?? 'priority-mark'}
      width={size}
      height={size}
      viewBox="0 0 12 12"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M2.2 5.2 6 1.8 9.8 5.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.2 9.6 6 6.2 9.8 9.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Inline SVG fragment for GraphView (scales with transform). */
export function PriorityMarkGlyph({
  x = 0,
  y = 0,
  scale = 1,
}: {
  x?: number
  y?: number
  scale?: number
}): ReactNode {
  const s = scale
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${s})`}
      fill="none"
      stroke="var(--priority)"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path d="M-3.8 -1.2 0 -4.6 3.8 -1.2" />
      <path d="M-3.8 3.2 0 -0.2 3.8 3.2" />
    </g>
  )
}
