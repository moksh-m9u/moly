import { useLayoutEffect, useRef } from 'react'
import {
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH
} from '../../../shared/sidebar-width'
import { collapsedAt, sidebarWidth } from '../rail-width'
import { run } from '../store'
import { t } from '../strings/t'

const KEY_STEP = 20

const clamp = (width: number): number =>
  Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)))

export function SidebarResizer({
  width,
  rail,
  collapsible
}: {
  width: number
  rail: boolean
  collapsible: boolean
}): React.JSX.Element {
  const handle = useRef<HTMLDivElement>(null)
  const dragged = useRef<number | 'rail' | null>(null)
  const save = (next: number): void => {
    if (next !== width) run(window.moly.updateSettings({ sidebarWidth: next }))
  }
  const collapse = (sidebarCollapsed: boolean): void =>
    run(window.moly.updateSettings({ sidebarCollapsed }))
  // A drag that ends collapsed leaves the frame at the narrowest width, not at the one to return to.
  useLayoutEffect(() => {
    const frame = handle.current?.parentElement
    frame?.removeAttribute('data-resizing')
    const shown = typeof dragged.current === 'number' ? dragged.current : width
    if (!rail) frame?.style.setProperty('--sidebar-width', sidebarWidth(shown))
  }, [rail, width])
  return (
    <div
      ref={handle}
      role="separator"
      aria-label={t('sidebar.resize')}
      aria-orientation="vertical"
      aria-valuemin={collapsible ? 0 : MIN_SIDEBAR_WIDTH}
      aria-valuemax={MAX_SIDEBAR_WIDTH}
      aria-valuenow={rail ? 0 : width}
      tabIndex={0}
      className={`sidebar-resizer ${rail ? 'at-rail' : ''}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        dragged.current = rail ? 'rail' : width
      }}
      onPointerMove={(event) => {
        const from = dragged.current
        if (from === null) return
        const collapsed = collapsible && collapsedAt(event.clientX, from === 'rail')
        const next = collapsed ? 'rail' : clamp(event.clientX)
        if (next === from) return
        dragged.current = next
        if (next === 'rail' || from === 'rail') {
          collapse(collapsed)
          return
        }
        // Straight to the frame, so a drag does not draw the whole app again on every move.
        const frame = event.currentTarget.parentElement
        frame?.toggleAttribute('data-resizing', true)
        frame?.style.setProperty('--sidebar-width', sidebarWidth(next))
      }}
      onLostPointerCapture={(event) => {
        event.currentTarget.parentElement?.removeAttribute('data-resizing')
        if (typeof dragged.current === 'number') save(dragged.current)
        dragged.current = null
      }}
      onDoubleClick={() => (rail ? collapse(false) : save(DEFAULT_SIDEBAR_WIDTH))}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const wider = event.key === 'ArrowRight'
        if (rail) {
          if (wider) collapse(false)
        } else if (!wider && collapsible && width === MIN_SIDEBAR_WIDTH) collapse(true)
        else save(clamp(width + (wider ? KEY_STEP : -KEY_STEP)))
      }}
    />
  )
}
