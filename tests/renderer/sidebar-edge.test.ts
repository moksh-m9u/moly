import { expect, it } from 'vitest'
import { collapsedAt } from '../../src/renderer/src/sidebar-edge'

it('collapses well under the narrowest width and expands only past a wider point', () => {
  expect(collapsedAt(200, false)).toBe(false)
  expect(collapsedAt(129, false)).toBe(true)
  expect(collapsedAt(150, false)).toBe(false)
  expect(collapsedAt(150, true)).toBe(true)
  expect(collapsedAt(171, true)).toBe(false)
})
