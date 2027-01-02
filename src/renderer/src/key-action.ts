import {
  SHORTCUT_ACTIONS,
  isSpaceAction,
  numberRowShortcut,
  type SpaceShortcut,
  spaceShortcut,
  shortcutFromKey,
  type ShortcutAction,
  type Shortcuts
} from '../../shared/shortcuts'
import type { Platform } from '../../shared/platform'
import { sidebarItems } from '../../shared/sidebar-order'
import type { Space } from '../../shared/types'

type KeyAction =
  { action: 'space'; spaceId: string } | { action: Exclude<ShortcutAction, SpaceShortcut> }

export function keyAction(
  bindings: Shortcuts,
  spaces: Space[],
  event: Parameters<typeof shortcutFromKey>[0],
  platform: Platform
): KeyAction | null {
  const actionFor = (binding: string | null): ShortcutAction | undefined =>
    SHORTCUT_ACTIONS.find((key) => bindings[key] === binding)
  const action =
    actionFor(shortcutFromKey(event, platform)) ?? actionFor(numberRowShortcut(event, platform))
  if (!action) return null
  if (!isSpaceAction(action)) return { action }
  const space = sidebarItems(spaces).find(
    (_, index) => spaceShortcut(bindings, index) === bindings[action]
  )
  return space ? { action: 'space', spaceId: space.id } : null
}
