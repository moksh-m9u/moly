// @vitest-environment jsdom
import { act, createElement } from 'react'
import { expect, it, vi } from 'vitest'
import { SidebarResizer } from '../../src/renderer/src/components/SidebarResizer'
import { mockMoly, render } from '../fixtures/dom'

function resizer(
  width: number,
  { rail = false, collapsible = true }: { rail?: boolean; collapsible?: boolean } = {}
): { press: (key: string) => void; handle: Element; save: unknown } {
  const save = vi.fn().mockResolvedValue(undefined)
  mockMoly({ updateSettings: save })
  const { container } = render(createElement(SidebarResizer, { width, rail, collapsible }))
  const handle = container.querySelector('[role="separator"]')
  if (!handle) throw new Error('Missing the resize handle')
  const press = (key: string): void =>
    act(() => void handle.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })))
  return { press, handle, save }
}

it('widens and narrows with the arrow keys', () => {
  const { press, save } = resizer(300)
  press('ArrowRight')
  press('ArrowLeft')
  expect(save).toHaveBeenNthCalledWith(1, { sidebarWidth: 320 })
  expect(save).toHaveBeenNthCalledWith(2, { sidebarWidth: 280 })
})

it('stops at its narrowest and widest', () => {
  const widest = resizer(420)
  widest.press('ArrowRight')
  expect(widest.save).not.toHaveBeenCalled()
  const narrow = resizer(230)
  narrow.press('ArrowLeft')
  expect(narrow.save).toHaveBeenCalledExactlyOnceWith({ sidebarWidth: 220 })
})

it('returns to the default width on a double click', () => {
  const { handle, save } = resizer(300)
  act(() => void handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
  expect(save).toHaveBeenCalledExactlyOnceWith({ sidebarWidth: 248 })
})

it('collapses from its narrowest width and expands from the rail with the arrow keys', () => {
  const narrowest = resizer(220)
  narrowest.press('ArrowLeft')
  expect(narrowest.save).toHaveBeenCalledExactlyOnceWith({ sidebarCollapsed: true })
  const rail = resizer(300, { rail: true })
  rail.press('ArrowLeft')
  expect(rail.save).not.toHaveBeenCalled()
  rail.press('ArrowRight')
  expect(rail.save).toHaveBeenCalledExactlyOnceWith({ sidebarCollapsed: false })
})

it('stays open at its narrowest width in Settings', () => {
  const { press, save } = resizer(220, { collapsible: false })
  press('ArrowLeft')
  expect(save).not.toHaveBeenCalled()
})
