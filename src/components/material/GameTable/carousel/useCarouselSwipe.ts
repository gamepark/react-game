import { RefObject, useEffect, useRef } from 'react'
import { layoutDurationVariable } from '../../../view'
import { isHeldItemDragged } from '../ItemSensor'
import { CarouselRow, countPages, getPageOffset, getSwipedPage, getSwipeShift } from './carouselPages'

type CarouselSwipeOptions = {
  /** What is seen of the row: a swipe begins there */
  areaRef: RefObject<HTMLElement | null>
  /** In em */
  areaWidth: number
  row: CarouselRow
  page: number
  cssVariable: string
  showPage: (page: number) => void
}

/** The items are beside the area, in the table: a css variable there applies to them all. The ref of the table itself comes too late for the first page */
export const getTable = (areaRef: RefObject<HTMLElement | null>) => areaRef.current?.parentElement

type Swipe = {
  id: number
  x: number
  y: number
  em: number
  last: { x: number, time: number }
  speed: number
  /** The transition of the table before the row follows the finger. Undefined until it does */
  transition?: string
}

/** In pixels: further, it is not a click for the items either (see ItemDisplay) */
const slideDistance = 5
/** In milliseconds: the finger has stopped before it leaves */
const stopDelay = 80

/** An item to drag keeps its own gesture, unless the finger must hold it first */
const hasOwnGesture = ({ target, pointerType }: PointerEvent) => {
  if (!(target instanceof Element)) return false
  if (target.closest('button, a, input')) return true
  const draggable = target.closest<HTMLElement>('[aria-roledescription="draggable"][aria-disabled="false"]')
  return draggable !== null && !(pointerType === 'touch' && draggable.dataset.heldToDrag)
}

/** A finger, or the mouse, slides the row of a carousel. Only a css variable changes under the finger: nothing renders until it leaves */
export const useCarouselSwipe = (options: CarouselSwipeOptions) => {
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })
  const { areaRef } = options
  const isActive = countPages(options.row) > 1

  useEffect(() => {
    const table = getTable(areaRef)
    if (!table || !isActive) return
    let swipe: Swipe | undefined

    /** From where the finger leaves it, the row goes to its place with the usual transition */
    const stop = (page = optionsRef.current.page) => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerCancel)
      if (swipe?.transition !== undefined) {
        if (swipe.transition) table.style.setProperty(layoutDurationVariable, swipe.transition)
        else table.style.removeProperty(layoutDurationVariable)
        const { cssVariable, row } = optionsRef.current
        table.style.setProperty(cssVariable, `${getPageOffset(row, page)}em`)
      }
      swipe = undefined
    }

    const onPointerDown = (event: PointerEvent) => {
      // A second finger: it is a zoom
      if (swipe) stop()
      const { clientX: x, clientY: y } = event
      const area = areaRef.current?.getBoundingClientRect()
      if (!area || !event.isPrimary || event.button || hasOwnGesture(event)) return
      if (x < area.left || x > area.right || y < area.top || y > area.bottom) return
      swipe = { id: event.pointerId, x, y, em: area.width / optionsRef.current.areaWidth, last: { x, time: event.timeStamp }, speed: 0 }
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerCancel)
    }

    const onPointerMove = ({ pointerId, clientX, clientY, timeStamp }: PointerEvent) => {
      if (swipe?.id !== pointerId) return
      const distance = clientX - swipe.x
      if (swipe.transition === undefined) {
        const height = Math.abs(clientY - swipe.y)
        if (Math.max(Math.abs(distance), height) <= slideDistance) return
        if (height > Math.abs(distance) || isHeldItemDragged()) return stop()
        swipe.transition = table.style.getPropertyValue(layoutDurationVariable)
        table.style.setProperty(layoutDurationVariable, '0s')
      }
      const time = timeStamp - swipe.last.time
      if (time > 0) swipe.speed = (clientX - swipe.last.x) / time
      swipe.last = { x: clientX, time: timeStamp }
      const { cssVariable, row, page } = optionsRef.current
      table.style.setProperty(cssVariable, `${(getPageOffset(row, page) + getSwipeShift(row, page, distance / swipe.em)).toFixed(2)}em`)
    }

    const onPointerUp = ({ pointerId, clientX, timeStamp }: PointerEvent) => {
      if (swipe?.id !== pointerId) return
      if (swipe.transition === undefined) return stop()
      const { row, page, showPage } = optionsRef.current
      const speed = timeStamp - swipe.last.time > stopDelay ? 0 : swipe.speed
      const nextPage = getSwipedPage(row, page, (clientX - swipe.x) / swipe.em, speed / swipe.em)
      stop(nextPage)
      if (nextPage !== page) showPage(nextPage)
    }

    const onPointerCancel = () => stop()

    // The pointer event always comes first. The zoom of the table listens to these ones, and must not move the table meanwhile
    const keepTableStill = (event: MouseEvent | TouchEvent) => {
      if (swipe) event.stopPropagation()
    }

    // Once the row follows the finger, the browser must not scroll the page
    const onTouchMove = (event: TouchEvent) => {
      if (!swipe || !event.cancelable || event.touches.length > 1) return
      const { clientX, clientY } = event.touches[0]
      if (swipe.transition !== undefined || Math.abs(clientX - swipe.x) > Math.abs(clientY - swipe.y)) event.preventDefault()
    }

    table.addEventListener('pointerdown', onPointerDown)
    table.addEventListener('mousedown', keepTableStill)
    table.addEventListener('touchstart', keepTableStill, { passive: true })
    // There before the finger comes: Safari ignores the listeners added during the gesture
    table.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      stop()
      table.removeEventListener('pointerdown', onPointerDown)
      table.removeEventListener('mousedown', keepTableStill)
      table.removeEventListener('touchstart', keepTableStill)
      table.removeEventListener('touchmove', onTouchMove)
    }
  }, [areaRef, isActive])
}
