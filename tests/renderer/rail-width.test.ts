import { expect, it } from 'vitest'
import {
  collapsedAt,
  railWidth,
  sidebarWidth,
  titleSpacerWidth
} from '../../src/renderer/src/rail-width'

it('widens the collapsed rail past the macOS window buttons', () => {
  expect(railWidth(false, 'mac')).toBe(84)
  expect(titleSpacerWidth(false, 'mac')).toBe(84)
})

it('keeps the default spacing in full screen', () => {
  expect(railWidth(true, 'mac')).toBe(64)
  expect(titleSpacerWidth(true, 'mac')).toBe(0)
})

it('gives Windows a 64 px rail whose title cell holds the menu button', () => {
  expect(railWidth(false, 'windows')).toBe(64)
  expect(titleSpacerWidth(false, 'windows')).toBe(64)
  expect(titleSpacerWidth(true, 'windows')).toBe(64)
})

it('caps a wide sidebar in a small window, never below its default', () => {
  expect(sidebarWidth(420)).toBe('min(420px, max(248px, 100vw - 712px))')
})

it('collapses well under the narrowest width and expands only past a wider point', () => {
  expect(collapsedAt(200, false)).toBe(false)
  expect(collapsedAt(129, false)).toBe(true)
  expect(collapsedAt(150, false)).toBe(false)
  expect(collapsedAt(150, true)).toBe(true)
  expect(collapsedAt(171, true)).toBe(false)
})
