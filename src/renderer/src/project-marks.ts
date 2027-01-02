import { SPACE_COLOR_INDICES, type SpaceColor } from '../../shared/space-look'
import { monogram } from './format'

export interface ProjectMark {
  letters: string
  color: SpaceColor
}

function letterChoices(name: string): string[] {
  const usual = monogram(name)
  const [first = ''] = usual
  const others = [...name.toUpperCase()].filter((char) => /[\p{L}\p{N}]/u.test(char)).slice(1)
  return [usual, ...[...others, ...'23456789'].map((char) => `${first}${char}`)]
}

function slotOf(id: string): number {
  return [...id].reduce(
    (sum, char) => (sum * 31 + char.charCodeAt(0)) % SPACE_COLOR_INDICES.length,
    0
  )
}

// Taken in the order of their ids, so dragging projects around changes no project's mark.
export function projectMarks(
  projects: readonly { id: string; name: string }[]
): Map<string, ProjectMark> {
  const letters = new Set<string>()
  const colors = new Set<SpaceColor>()
  const marks = new Map<string, ProjectMark>()
  for (const { id, name } of projects.toSorted((a, b) => (a.id < b.id ? -1 : 1))) {
    const choices = letterChoices(name)
    const own = choices.find((choice) => !letters.has(choice)) ?? choices[0]
    if (colors.size === SPACE_COLOR_INDICES.length) colors.clear()
    const slot = slotOf(id)
    const wheel = [...SPACE_COLOR_INDICES.slice(slot), ...SPACE_COLOR_INDICES.slice(0, slot)]
    const color = wheel.find((choice) => !colors.has(choice)) ?? wheel[0]
    letters.add(own)
    colors.add(color)
    marks.set(id, { letters: own, color })
  }
  return marks
}
