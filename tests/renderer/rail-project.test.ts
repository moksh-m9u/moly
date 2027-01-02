// @vitest-environment jsdom
import { act, createElement } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../../src/renderer/src/App'
import { t } from '../../src/renderer/src/strings/t'
import { useMoly } from '../../src/renderer/src/store'
import { get, render, stubResizeObserver, stubScrollIntoView } from '../fixtures/dom'
import { showStateWithChat } from '../fixtures/openable-chat'

beforeEach(() => {
  stubResizeObserver()
  stubScrollIntoView()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})
afterEach(() => vi.unstubAllGlobals())

function openList(): { container: HTMLElement; list: HTMLElement; icon: HTMLElement } {
  showStateWithChat((draft) => {
    draft.settings.sidebarCollapsed = true
  })
  const { container } = render(createElement(App))
  const rail = get(container, `nav[aria-label="${t('sidebar.rail')}"]`)
  const icon = get(rail, 'button[data-sidebar-id][aria-haspopup]')
  act(() => icon.click())
  return { container, list: get(rail, 'div[role="dialog"]'), icon }
}

it("lists a project's tasks beside its icon and leaves the sidebar collapsed", () => {
  const { list, icon } = openList()
  const title = useMoly.getState().state?.tasks[0].title
  expect(list.textContent).toContain(title)
  expect(icon.getAttribute('aria-expanded')).toBe('true')
  expect(useMoly.getState().state?.settings.sidebarCollapsed).toBe(true)
})

it('closes when a row is opened', () => {
  const { container, list } = openList()
  const title = useMoly.getState().state?.tasks[0].title ?? ''
  act(() => get(list, `button[aria-label="${title}"]`).click())
  expect(container.querySelector('.rail-project-list')).toBeNull()
})

it('stays open under a modal opened from it, whose keys and clicks are its own', () => {
  const { container } = openList()
  const modal = document.createElement('dialog')
  modal.setAttribute('open', '')
  document.body.append(modal)
  act(() => void modal.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })))
  act(
    () => void modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  )
  expect(container.querySelector('.rail-project-list')).not.toBeNull()
  modal.remove()
  act(() => void document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })))
  expect(container.querySelector('.rail-project-list')).toBeNull()
})
