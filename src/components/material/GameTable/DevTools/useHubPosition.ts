import { CSSProperties, PointerEvent, useEffect, useRef, useState } from 'react'
import { getHubStyle, parsePosition, Point, toPixels, toRatio } from './hubPosition'

const STORAGE_KEY = 'devtools.position'
/** Below this distance in px, the pointer clicks on the button rather than it moves it */
const DRAG_THRESHOLD = 5

const loadPosition = (): Point | undefined => {
  try {
    return parsePosition(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return undefined
  }
}

const savePosition = (position: Point) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(position))
  } catch {
    // Private window or blocked storage: the position is only kept until the page is reloaded.
  }
}

const getWindowSize = () => ({ width: window.innerWidth, height: window.innerHeight })

type Drag = { pointerId: number, start: Point, offset: Point, position?: Point }

/** Where the hub is: at the place the game gives it, until the button is dragged somewhere else in the window */
export const useHubPosition = (fabBottom: string) => {
  const [position, setPosition] = useState(loadPosition)
  const [windowSize, setWindowSize] = useState(getWindowSize)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<Drag | null>(null)
  const justDragged = useRef(false)

  useEffect(() => {
    const onResize = () => setWindowSize(getWindowSize())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    justDragged.current = false
    if (event.button !== 0) return
    const { left, top } = event.currentTarget.getBoundingClientRect()
    const start = { x: event.clientX, y: event.clientY }
    drag.current = { pointerId: event.pointerId, start, offset: { x: start.x - left, y: start.y - top } }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (current?.pointerId !== event.pointerId) return
    if (!current.position && Math.hypot(event.clientX - current.start.x, event.clientY - current.start.y) < DRAG_THRESHOLD) return
    current.position = toRatio({ x: event.clientX - current.offset.x, y: event.clientY - current.offset.y }, getWindowSize())
    setPosition(current.position)
    setDragging(true)
  }

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (current?.pointerId !== event.pointerId) return
    drag.current = null
    setDragging(false)
    if (!current.position) return
    justDragged.current = true
    savePosition(current.position)
  }

  /** The browser sends a click at the end of a drag: it must not open or close the hub */
  const onClickCapture = (event: { stopPropagation: () => void }) => {
    if (!justDragged.current) return
    justDragged.current = false
    event.stopPropagation()
  }

  const pixels = position && toPixels(position, windowSize)
  const anchorStyle = (pixels ? { left: pixels.x, top: pixels.y, bottom: 'auto' } : { '--dt-bottom': fabBottom }) as CSSProperties
  return {
    anchorStyle,
    hubStyle: pixels && getHubStyle(pixels, windowSize),
    dragging,
    dragProps: { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onClickCapture }
  }
}
