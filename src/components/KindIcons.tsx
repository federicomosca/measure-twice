import type { ReactNode } from 'react'

/** Small entity + nav icons (16×16 stroke). */

type IconProps = { className?: string; title?: string }

function Svg({
  className,
  title,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className ?? 'kind-icon'}
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  )
}

/** Account — simple person (circle head + line body) */
export function IconAccount(props: IconProps) {
  return (
    <Svg {...props}>
      <circle
        cx="8"
        cy="4.6"
        r="2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M3.6 13.4c.7-2.6 2.4-3.9 4.4-3.9s3.7 1.3 4.4 3.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </Svg>
  )
}

/** Project — folder */
export function IconProject(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M2.5 5.25V12a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V6.25a1 1 0 0 0-1-1H8.2L7 4H3.5a1 1 0 0 0-1 1.25Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** Tema — tag */
export function IconTema(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M2.5 8.2V3.5H7.2L13.5 9.8l-4.7 4.7L2.5 8.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <circle cx="5.4" cy="5.4" r="0.9" fill="currentColor" />
    </Svg>
  )
}

/**
 * Item status icon — always a circle.
 * todo: red ring; done: grey filled; suspended: amber ring.
 * Priority: outer second ring.
 */
export function IconItem({
  status = 'todo',
  priority = false,
  ...props
}: IconProps & { status?: string; priority?: boolean }) {
  const innerR = priority ? 3.4 : 4.55
  const outerR = 5.7
  const filled = status === 'done'
  return (
    <Svg {...props}>
      {priority ? (
        <circle
          cx="8"
          cy="8"
          r={outerR}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      ) : null}
      <circle
        cx="8"
        cy="8"
        r={innerR}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.35"
      />
    </Svg>
  )
}

/** Schematic nav — stacked open-task rows */
export function IconSchematic(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M2.5 4h11M2.5 8h11M2.5 12h7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="13" cy="12" r="1.2" fill="currentColor" />
    </Svg>
  )
}

/** SAL nav — document */
export function IconSal(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M4 2.5h6.2L13.5 5.8V13.5H4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M10.2 2.5V5.8h3.3M6 8.2h4.5M6 10.6h4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** Pipeline nav — three columns */
export function IconPipeline(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="2" y="3" width="3.2" height="10" rx="0.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect x="6.4" y="3" width="3.2" height="10" rx="0.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect x="10.8" y="3" width="3.2" height="10" rx="0.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </Svg>
  )
}

/** Timeline nav — clock */
export function IconTimeline(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M8 5.2V8l2.2 1.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** Theme — sun */
export function IconSun(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="8" cy="8" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </Svg>
  )
}

/** Theme — moon */
export function IconMoon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M10.8 2.8A5.4 5.4 0 1 0 13.2 11 4.2 4.2 0 0 1 10.8 2.8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** Settings — classic gear/cog */
export function IconSettings(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M6.55 1.85h2.9l.35 1.35a4.9 4.9 0 0 1 1.15.66l1.35-.45 1.45 1.45-.45 1.35c.27.35.49.74.66 1.15l1.35.35v2.9l-1.35.35a4.9 4.9 0 0 1-.66 1.15l.45 1.35-1.45 1.45-1.35-.45a4.9 4.9 0 0 1-1.15.66l-.35 1.35h-2.9l-.35-1.35a4.9 4.9 0 0 1-1.15-.66l-1.35.45-1.45-1.45.45-1.35a4.9 4.9 0 0 1-.66-1.15L1.85 9.45v-2.9l1.35-.35c.17-.41.39-.8.66-1.15l-.45-1.35L4.4 2.25l1.35.45c.35-.27.74-.49 1.15-.66L6.55 1.85Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle
        cx="8"
        cy="8"
        r="2.15"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </Svg>
  )
}
