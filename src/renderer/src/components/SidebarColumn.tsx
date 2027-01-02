import { useEffect, useState } from 'react'
import type { AppState } from '../../../shared/types'
import { reducedMotion } from '../dom'
import { SIDEBAR_SLIDE_MS } from '../rail-width'
import { t } from '../strings/t'
import { Sidebar } from './Sidebar'
import { ViewBoundary } from './ViewBoundary'

// On collapse the full sidebar stays until its column has slid shut, so no empty strip shows
// between the rail and the working card.
function useLeaving(collapsed: boolean): boolean {
  const [settled, setSettled] = useState(collapsed)
  if (!collapsed && settled) setSettled(false)
  const leaving = collapsed && !settled && !reducedMotion()
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => setSettled(true), SIDEBAR_SLIDE_MS)
    return () => clearTimeout(timer)
  }, [leaving])
  return leaving
}

export function SidebarColumn({ state }: { state: AppState }): React.JSX.Element {
  const { sidebarCollapsed } = state.settings
  const leaving = useLeaving(sidebarCollapsed)
  const rail = sidebarCollapsed && !leaving
  return (
    <ViewBoundary
      key={rail ? 'rail' : 'full'}
      title={t('sidebar.failed.title')}
      body={t('sidebar.failed.body')}
      compact={rail}
    >
      <Sidebar state={state} leaving={leaving} />
    </ViewBoundary>
  )
}
