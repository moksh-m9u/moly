import { isRecord } from '../../../shared/record'
import type { Platform } from '../../../shared/platform'
import { isAllowedPreviewUrl } from '../urls'
import { tEnglish } from '../../../renderer/src/strings/t'
import { type CdpScope, tabTargetId } from './target-shim'

export type PolicyDecision =
  | { kind: 'forward'; params?: Record<string, unknown> }
  | { kind: 'shim'; scope: 'browser' | 'tab' }
  | { kind: 'answer'; result: Record<string, unknown> }
  | { kind: 'refuse'; message: string }

export const CDP_ALLOWLIST: Readonly<Record<string, readonly string[]>> = {
  Accessibility: ['getFullAXTree'],
  Audits: ['enable'],
  Autofill: ['enable', 'setAddresses'],
  CSS: ['enable'],
  DOM: ['describeNode', 'resolveNode', 'enable'],
  Debugger: [
    'enable',
    'setAsyncCallStackDepth',
    'setBlackboxExecutionContexts',
    'setBlackboxPatterns',
    'setPauseOnExceptions',
    'setSkipAllPauses'
  ],
  Emulation: ['setFocusEmulationEnabled'],
  Input: ['dispatchKeyEvent', 'dispatchMouseEvent', 'insertText'],
  Log: ['enable', 'startViolationsReport'],
  Network: ['enable', 'setAttachDebugStack'],
  Page: [
    'addScriptToEvaluateOnNewDocument',
    'captureScreenshot',
    'createIsolatedWorld',
    'enable',
    'getFrameTree',
    'navigate',
    'setLifecycleEventsEnabled',
    'getResourceTree'
  ],
  Performance: ['enable'],
  Profiler: ['enable'],
  Runtime: [
    'addBinding',
    'callFunctionOn',
    'enable',
    'evaluate',
    'releaseObject',
    'runIfWaitingForDebugger',
    'getIsolateId'
  ],
  Storage: ['getStorageKey'],
  WebMCP: ['enable']
}
const allowedMethods = new Set(
  Object.entries(CDP_ALLOWLIST).flatMap(([domain, methods]) =>
    methods.map((method) => `${domain}.${method}`)
  )
)
const browserShim = new Set([
  'Target.getBrowserContexts',
  'Target.setDiscoverTargets',
  'Target.setAutoAttach',
  'Target.getTargets',
  'Target.getTargetInfo',
  'Target.attachToTarget',
  'Target.detachFromTarget'
])

// Key codes an agent may press with Ctrl or Cmd: Enter, A, Y, Z, the keys that move or delete, and
// Shift, Ctrl, Alt, Cmd or Windows themselves.
const chordKeys = new Set([8, 13, 16, 17, 18, 35, 36, 37, 38, 39, 40, 46, 65, 89, 90, 91, 92])

// Refuses what would let a page read or replace the user's clipboard, or run a menu command of Moly.
function isRefusedKeyEvent(p: Record<string, unknown>): boolean {
  if (Array.isArray(p.commands) ? p.commands.length > 0 : p.commands !== undefined) return true
  const names = [p.key, p.code]
  if (['Paste', 'Copy', 'Cut', 'Insert'].some((name) => names.includes(name))) return true
  // On macOS a native key code makes the event run Moly's own menu shortcuts.
  if (p.nativeVirtualKeyCode !== undefined) return true
  const code = p.windowsVirtualKeyCode ?? 0
  // Chromium reads modifiers folded into a larger key code: 65536 + 45 is Shift+Insert.
  if (typeof code !== 'number' || !(code >= 0 && code <= 255)) return true
  if (code === 45) return true
  const modifiers = typeof p.modifiers === 'number' ? p.modifiers : 0
  const shift = (modifiers & 8) !== 0
  // Shift+Delete cuts on Windows and Linux.
  if (shift && (names.includes('Delete') || code === 46)) return true
  const chord = (modifiers & 6) !== 0
  // A chord without a key code cannot be told from paste.
  return chord && !chordKeys.has(code)
}

// macOS selects all, undoes and redoes from a menu, which a forwarded key press never reaches.
function macEditingCommand(p: Record<string, unknown>): string | undefined {
  if (p.type !== 'keyDown' && p.type !== 'rawKeyDown') return undefined
  const code = p.windowsVirtualKeyCode
  if (p.modifiers === 4 && code === 65) return 'selectAll'
  if (p.modifiers === 4 && code === 90) return 'undo'
  if (p.modifiers === 12 && code === 90) return 'redo'
  return undefined
}

export function decideCommand(
  method: string,
  params: unknown,
  ctx: {
    scope: CdpScope | null
    targetId: string
    browserContextId: string | undefined
    chromeVersion: string
    platform: Platform
  }
): PolicyDecision {
  const refuse = (message: string): PolicyDecision => ({ kind: 'refuse', message })
  const p = isRecord(params) ? params : {}
  if (ctx.scope === null) return refuse(tEnglish('preview.cdp.unknownSession'))
  if (p.browserContextId !== undefined && p.browserContextId !== ctx.browserContextId)
    return refuse(tEnglish('preview.cdp.unknownContext'))
  if (
    p.targetId !== undefined &&
    p.targetId !== ctx.targetId &&
    !(ctx.scope === 'browser' && p.targetId === tabTargetId(ctx.targetId))
  )
    return refuse(tEnglish('preview.cdp.onlyPreview'))
  if (ctx.scope === 'browser') {
    if (method === 'Browser.getVersion')
      return {
        kind: 'answer',
        result: {
          protocolVersion: '1.3',
          product: `Chrome/${ctx.chromeVersion}`,
          revision: '',
          userAgent: '',
          jsVersion: ''
        }
      }
    if (method === 'Target.activateTarget') return { kind: 'answer', result: {} }
    if (browserShim.has(method)) return { kind: 'shim', scope: 'browser' }
    if (method === 'Target.createTarget') return refuse(tEnglish('preview.cdp.createTarget'))
    if (method === 'Target.closeTarget') return refuse(tEnglish('preview.cdp.closeTarget'))
    if (
      [
        'Target.createBrowserContext',
        'Target.disposeBrowserContext',
        'Target.attachToBrowserTarget'
      ].includes(method)
    )
      return refuse(tEnglish('preview.cdp.oneContext'))
  } else if (ctx.scope === 'tab') {
    if (method === 'Target.setAutoAttach' || method === 'Runtime.runIfWaitingForDebugger')
      return { kind: 'shim', scope: 'tab' }
  } else {
    // Forwarded, it moves keyboard focus from the app UI into the preview.
    if (method === 'Page.bringToFront') return { kind: 'answer', result: {} }
    // Only auto-attach passes: other Target methods from a page session reach the app window.
    if (method === 'Target.setAutoAttach') return { kind: 'forward' }
    if (method === 'Page.navigate' && (typeof p.url !== 'string' || !isAllowedPreviewUrl(p.url)))
      return refuse(tEnglish('preview.cdp.navigationDenied', { url: String(p.url) }))
    if (method === 'Input.dispatchKeyEvent') {
      if (isRefusedKeyEvent(p)) return refuse(tEnglish('preview.cdp.keyRefused'))
      const command = ctx.platform === 'mac' ? macEditingCommand(p) : undefined
      if (command) return { kind: 'forward', params: { ...p, commands: [command] } }
    }
    if (allowedMethods.has(method)) return { kind: 'forward' }
  }
  return refuse(tEnglish('preview.cdp.unavailable', { method }))
}
