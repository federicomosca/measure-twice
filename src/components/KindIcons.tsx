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

/** SAL nav — clean proportional hammer (work log / day’s craft) */
export function IconSal(props: IconProps) {
  return (
    <Svg {...props}>
      {/* head */}
      <rect
        x="1.8"
        y="3.6"
        width="8.4"
        height="3.4"
        rx="0.85"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      {/* cheek / neck */}
      <path
        d="M5.4 7v1.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* handle */}
      <path
        d="M5.4 8.6 12.6 13.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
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

/**
 * Settings — clean 8-tooth cog (proportional, 16×16).
 * Generated from regular polar teeth + hub.
 */
export function IconSettings(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M6.26 3.80 L7.22 3.52 L7.38 1.43 L8.62 1.43 L8.78 3.52 L10.62 4.28 L12.21 2.91 L13.09 3.79 L11.72 5.38 L12.48 7.22 L14.57 7.38 L14.57 8.62 L12.48 8.78 L11.72 10.62 L13.09 12.21 L12.21 13.09 L10.62 11.72 L8.78 12.48 L8.62 14.57 L7.38 14.57 L7.22 12.48 L5.38 11.72 L3.79 13.09 L2.91 12.21 L4.28 10.62 L3.52 8.78 L1.43 8.62 L1.43 7.38 L3.52 7.22 L4.28 5.38 L2.91 3.79 L3.79 2.91 L5.38 4.28 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <circle
        cx="8"
        cy="8"
        r="2.15"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </Svg>
  )
}

/** Lessons — open book (placeholder until Federico supplies reposvg). */
export function IconBook(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M8 3.6c-1.4-.9-3.2-1.2-5-.9v9.6c1.8-.4 3.6 0 5 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 3.6c1.4-.9 3.2-1.2 5-.9v9.6c-1.8-.4-3.6 0-5 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 3.8v9.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </Svg>
  )
}

/** Notes — page / document (placeholder until Federico supplies reposvg). */
export function IconPage(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M4.2 2.8h5.2L11.8 5.2V13.2H4.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 2.8V5.2h2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M6 8h4.2M6 10.2h3.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </Svg>
  )
}

/** Quick Note — pen line (placeholder until Federico supplies reposvg). */
export function IconPenLine(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        d="M9.6 3.4 12.6 6.4 6.2 12.8H3.2v-3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M8.4 4.6 11.4 7.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M3.2 14h9.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </Svg>
  )
}

/**
 * Brand mark — measure twice, cut once:
 * two short horizontal marks + a thin cut stroke.
 */
export function IconBrand(props: IconProps) {
  return (
    <Svg {...props}>
      {/* measure */}
      <path
        d="M2.5 5.2h7.2M2.5 8h7.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* cut */}
      <path
        d="M12.2 3.2 13.4 12.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </Svg>
  )
}
