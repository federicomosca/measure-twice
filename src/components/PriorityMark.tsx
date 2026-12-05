import type { ItemPriority } from '../db/types'
import { IconPriority1, IconPriority2, IconPriority3 } from './KindIcons'

type Props = {
  className?: string
  title?: string
  /** Pixel size (width=height). Default 12. */
  size?: number
  /** 1 = top, 2 = default, 3 = lowest. */
  level?: ItemPriority
}

/**
 * Priority affordance — colored diamond icons from Federico’s SVG Repo /
 * Icons8 flat-color PNGs (level 1 red!, 2 yellow···, 3 green↓).
 */
export function PriorityMark({
  className,
  title,
  size = 12,
  level = 2,
}: Props) {
  const Icon =
    level === 1 ? IconPriority1 : level === 3 ? IconPriority3 : IconPriority2
  return (
    <Icon
      className={className ?? 'priority-mark'}
      title={title}
      size={size}
    />
  )
}
