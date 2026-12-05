import type { ItemPriority } from '../db/types'
import { priorityRingCount } from '../lib/itemPriority'

type Props = {
  className?: string
  title?: string
  /** Pixel size (width=height). Default 12. */
  size?: number
  /** Ring count: low = status-only circle, medium = +1, high = +2. */
  level?: ItemPriority
}

/**
 * Priority affordance — concentric circles (outer rings = priority level).
 * Used on the item editor control; lists use StatusMark with priority.
 */
export function PriorityMark({
  className,
  title,
  size = 12,
  level = 'medium',
}: Props) {
  const rings = priorityRingCount(level)
  const cx = 6
  const cy = 6
  // Always draw the inner status circle; add 0–2 outer rings.
  const innerR = rings === 0 ? 3.6 : rings === 1 ? 2.6 : 1.9
  const midR = 3.4
  const outerR = 4.55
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
      {rings >= 2 ? (
        <circle
          cx={cx}
          cy={cy}
          r={outerR}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
        />
      ) : null}
      {rings >= 1 ? (
        <circle
          cx={cx}
          cy={cy}
          r={rings >= 2 ? midR : outerR}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      ) : null}
      <circle
        cx={cx}
        cy={cy}
        r={innerR}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
      />
    </svg>
  )
}
