import { useLayoutEffect, useRef } from 'react'
import {
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH
} from '../../../shared/sidebar-width'
import { sidebarWidth } from '../rail-width'
import { clampSidebarWidth, collapsedAt } from '../sidebar-edge'
import { run } from '../store'
import { t } from '../strings/t'

const KEY_STEP = 20

interface Drag {
  collapsed: boolean
  width: number | null
}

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
  const drag = useRef<Drag | null>(null)
  const save = (next: number): void => {
    if (next !== width) run(window.moly.updateSettings({ sidebarWidth: next }))
  }
  const collapse = (sidebarCollapsed: boolean): void =>
    run(window.moly.updateSettings({ sidebarCollapsed }))
  // A drag that ends collapsed leaves the frame at the narrowest width, not at the one to return to.
  useLayoutEffect(() => {
    const frame = handle.current?.parentElement
    frame?.removeAttribute('data-resizing')
    if (!rail)
      frame?.style.setProperty('--sidebar-width', sidebarWidth(drag.current?.width ?? width))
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
        drag.current = { collapsed: rail, width: null }
      }}
      onPointerMove={(event) => {
        const { currentTarget, clientX, pointerId } = event
        const now = drag.current
        if (!now || !currentTarget.hasPointerCapture(pointerId)) return
        const collapsed = collapsible && collapsedAt(clientX, now.collapsed)
        if (collapsed !== now.collapsed) {
          drag.current = { collapsed, width: collapsed ? null : clampSidebarWidth(clientX) }
          collapse(collapsed)
          return
        }
        const next = clampSidebarWidth(clientX)
        if (collapsed || next === now.width) return
        now.width = next
        // Straight to the frame, so a drag does not draw the whole app again on every move.
        const frame = currentTarget.parentElement
        frame?.toggleAttribute('data-resizing', true)
        frame?.style.setProperty('--sidebar-width', sidebarWidth(next))
      }}
      onLostPointerCapture={(event) => {
        event.currentTarget.parentElement?.removeAttribute('data-resizing')
        const next = drag.current?.width ?? null
        drag.current = null
        if (next !== null) save(next)
      }}
      onDoubleClick={() => (rail ? collapse(false) : save(DEFAULT_SIDEBAR_WIDTH))}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const wider = event.key === 'ArrowRight'
        if (rail) {
          if (wider) collapse(false)
        } else if (!wider && collapsible && width === MIN_SIDEBAR_WIDTH) collapse(true)
        else save(clampSidebarWidth(width + (wider ? KEY_STEP : -KEY_STEP)))
      }}
    />
  )
}
