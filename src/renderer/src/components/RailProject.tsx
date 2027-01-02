import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { usePopover } from '../hooks'
import { placeBeside, type BesidePlacement } from '../popover-placement'
import type { ProjectMark } from '../project-marks'
import { spaceInk } from '../space-ink'
import { useMoly } from '../store'
import { StatusGlyph } from './StatusGlyph'

const LIST_WIDTH = 300

export function RailProject({
  name,
  label,
  mark,
  selected,
  attention,
  dragProps,
  children
}: {
  name: string
  label: string
  mark: ProjectMark
  selected: boolean
  attention: 'waiting' | 'error' | null
  dragProps: HTMLAttributes<HTMLElement>
  children: ReactNode
}): React.JSX.Element {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>()
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [placement, setPlacement] = useState<BesidePlacement | null>(null)
  const sessionId = useMoly((store) => store.selectedSessionId)
  const [openedOn, setOpenedOn] = useState(sessionId)
  if (openedOn !== sessionId) {
    setOpenedOn(sessionId)
    setOpen(false)
  }
  useLayoutEffect(() => {
    if (!open) return
    const place = (): void => {
      if (!trigger.current) return
      setPlacement(
        placeBeside(
          trigger.current.getBoundingClientRect(),
          { width: window.innerWidth, height: window.innerHeight },
          LIST_WIDTH
        )
      )
    }
    place()
    list.current?.focus()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open])
  return (
    <div ref={ref} className="contents">
      <button
        ref={trigger}
        {...dragProps}
        type="button"
        className={`rail-item ${selected ? 'is-selected' : ''}`}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={label}
        onClick={() => setOpen(!open)}
      >
        <span className="project-mark num" style={{ color: spaceInk(mark.color) }}>
          {mark.letters}
        </span>
        {attention && (
          <span className="rail-mark [&>svg]:size-4">
            <StatusGlyph state={attention} />
          </span>
        )}
      </button>
      {open && (
        <div
          ref={list}
          role="dialog"
          aria-label={name}
          tabIndex={-1}
          className="pop rail-project-list"
          style={placement ?? undefined}
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('.row-open')) setOpen(false)
          }}
        >
          <ul>{children}</ul>
        </div>
      )}
    </div>
  )
}
