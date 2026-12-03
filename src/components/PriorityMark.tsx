type Props = {
  className?: string
  title?: string
  /** Pixel size (width=height). Default 12. */
  size?: number
}

/**
 * Priority affordance — double circle (outer ring = priority).
 * Used on the item editor toggle; lists use StatusMark with priority.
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
      <circle
        cx="6"
        cy="6"
        r="2.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <circle
        cx="6"
        cy="6"
        r="4.55"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  )
}
