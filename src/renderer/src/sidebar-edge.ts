import { MAX_SIDEBAR_WIDTH, MIN_SIDEBAR_WIDTH } from '../../shared/sidebar-width'

// Apart, so a hand resting on the line does not flip the sidebar back and forth.
const COLLAPSE_BELOW = 130
const EXPAND_ABOVE = 170

export function clampSidebarWidth(width: number): number {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)))
}

export function collapsedAt(x: number, collapsed: boolean): boolean {
  return collapsed ? x <= EXPAND_ABOVE : x < COLLAPSE_BELOW
}
