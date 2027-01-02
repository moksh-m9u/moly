import { expect, it } from 'vitest'
import { projectMarks } from '../../src/renderer/src/project-marks'

const named = (names: string[]): { id: string; name: string }[] =>
  names.map((name, index) => ({ id: `p${index}`, name }))

it('gives projects with the same initials different letters', () => {
  const marks = projectMarks(named(['recipe-app', 'report-api', 'recipe-admin']))
  expect([...marks.values()].map(({ letters }) => letters)).toEqual(['RA', 'RE', 'RC'])
})

it('tells identical short names apart', () => {
  const marks = projectMarks(named(['a', 'a', 'a']))
  expect([...marks.values()].map(({ letters }) => letters)).toEqual(['A', 'A2', 'A3'])
})

it('repeats no color until every color is taken', () => {
  const marks = [...projectMarks(named(Array.from({ length: 20 }, (_, i) => `n${i}`))).values()]
  expect(new Set(marks.slice(0, 10).map(({ color }) => color)).size).toBe(10)
  expect(new Set(marks.slice(10).map(({ color }) => color)).size).toBe(10)
})

it('keeps every mark when the projects are reordered', () => {
  const projects = named(['recipe-app', 'report-api', 'notes'])
  const before = projectMarks(projects)
  for (const [id, mark] of projectMarks(projects.toReversed())) expect(before.get(id)).toEqual(mark)
})
