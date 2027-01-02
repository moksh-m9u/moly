// @vitest-environment jsdom
import { act, createElement } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../../src/renderer/src/App'
import { SIDEBAR_SLIDE_MS } from '../../src/renderer/src/rail-width'
import { useMoly } from '../../src/renderer/src/store'
import { t } from '../../src/renderer/src/strings/t'
import type { AppState } from '../../src/shared/types'
import { get, render, stubResizeObserver, stubScrollIntoView } from '../fixtures/dom'
import { showStateWithChat } from '../fixtures/openable-chat'

const FULL = `nav[aria-label="${t('sidebar.label')}"]` as const
const RAIL = `nav[aria-label="${t('sidebar.rail')}"]` as const

function reduceMotion(reduce: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query === '(prefers-reduced-motion: reduce)'
  }))
}

function collapse(state: AppState, sidebarCollapsed: boolean): void {
  act(() =>
    useMoly.setState({ state: { ...state, settings: { ...state.settings, sidebarCollapsed } } })
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  stubResizeObserver()
  stubScrollIntoView()
  reduceMotion(false)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('keeps the full sidebar, out of reach, over the rail until their column has slid shut', () => {
  const state = showStateWithChat()
  const { container } = render(createElement(App))
  const full = get(container, FULL)

  collapse(state, true)
  expect(get(container, FULL)).toBe(full)
  expect(full.hasAttribute('inert')).toBe(true)
  const rail = get(container, RAIL)
  expect(rail.hasAttribute('inert')).toBe(false)

  act(() => void vi.advanceTimersByTime(SIDEBAR_SLIDE_MS))
  expect(container.querySelector(FULL)).toBeNull()
  expect(get(container, RAIL)).toBe(rail)
})

it('keeps the same sidebar when it is expanded again during the slide', () => {
  const state = showStateWithChat()
  const { container } = render(createElement(App))
  const full = get(container, FULL)

  collapse(state, true)
  act(() => void vi.advanceTimersByTime(SIDEBAR_SLIDE_MS / 2))
  collapse(state, false)
  act(() => void vi.advanceTimersByTime(SIDEBAR_SLIDE_MS))

  expect(get(container, FULL)).toBe(full)
  expect(full.hasAttribute('inert')).toBe(false)
  expect(container.querySelector(RAIL)).toBeNull()
})

it('shows the rail at once under reduced motion, and when the app starts collapsed', () => {
  reduceMotion(true)
  const state = showStateWithChat()
  const reduced = render(createElement(App))
  collapse(state, true)
  expect(reduced.container.querySelector(RAIL)).not.toBeNull()
  reduced.unmount()

  reduceMotion(false)
  showStateWithChat((draft) => {
    draft.settings.sidebarCollapsed = true
  })
  expect(render(createElement(App)).container.querySelector(RAIL)).not.toBeNull()
})
