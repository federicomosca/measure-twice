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

/** Item — checkbox */
export function IconItem(props: IconProps) {
  return (
    <Svg {...props}>
      <rect
        x="2.5"
        y="2.5"
        width="11"
        height="11"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M5 8.1 7.1 10.2 11 5.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** Graph nav — node network */
export function IconGraph(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="4" cy="4" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="12" cy="5" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="8" cy="12" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M5.3 4.8 10.5 5.6M4.8 5.4 7.1 10.6M10.7 6.4 9 10.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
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
