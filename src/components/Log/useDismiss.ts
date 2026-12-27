import { css } from '@emotion/react'
import { PointerEvent, useRef } from 'react'

/** Under this distance, in pixels, the finger did not mean to move */
const tapDistance = 8

/** Lets a player send an entry away: with a click, or by sliding it to one side */
export const useDismiss = (onDismiss: () => void) => {
  const start = useRef<number>(undefined)
  const hasMoved = useRef(false)
  const move = (element: HTMLElement, distance: number) => {
    element.style.translate = `${distance}px`
    element.style.opacity = `${1 - Math.abs(distance) / element.clientWidth}`
  }
  const reset = (element: HTMLElement) => {
    start.current = undefined
    element.style.translate = element.style.opacity = ''
  }
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      // The table must not start to drag what is behind
      event.stopPropagation()
      event.currentTarget.setPointerCapture(event.pointerId)
      start.current = event.clientX
      hasMoved.current = false
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (start.current === undefined) return
      const distance = event.clientX - start.current
      if (Math.abs(distance) > tapDistance) hasMoved.current = true
      if (hasMoved.current) move(event.currentTarget, distance)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const distance = event.clientX - (start.current ?? event.clientX)
      if (Math.abs(distance) > event.currentTarget.clientWidth / 4) onDismiss()
      else reset(event.currentTarget)
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => reset(event.currentTarget),
    // Not when the finger is lifted: the click would then go to the table, once the entry is gone
    onClick: () => {
      if (!hasMoved.current) onDismiss()
    }
  }
}

/** Only the entry itself takes the clicks: around it, they still go to the table */
export const dismissCss = css`
  &&& {
    pointer-events: auto;
    cursor: pointer;
    touch-action: pan-y;
    user-select: none;
  }

  * {
    pointer-events: none;
  }
`
