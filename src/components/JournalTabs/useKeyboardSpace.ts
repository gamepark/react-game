import { CSSProperties, FocusEvent, useEffect, useState } from 'react'

const isTextInput = (target: EventTarget) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement

/**
 * The keyboard of a phone covers the bottom of the page without changing its size. While the player types, the panel takes
 * the part of the screen that stays visible, so that the field and the last messages are above the keyboard.
 */
export const useKeyboardSpace = (enabled: boolean) => {
  const [typing, setTyping] = useState(false)
  const [style, setStyle] = useState<CSSProperties>()
  const active = enabled && typing

  useEffect(() => {
    const viewport = window.visualViewport
    if (!active || !viewport) return
    // The page zoomed with two fingers also has a small visible part, which is not the keyboard
    const update = () => setStyle(viewport.scale > 1.01 ? undefined : { height: viewport.height, top: viewport.offsetTop })
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      setStyle(undefined)
    }
  }, [active])

  return {
    style,
    onFocus: (event: FocusEvent) => isTextInput(event.target) && setTyping(true),
    onBlur: (event: FocusEvent) => isTextInput(event.target) && setTyping(false)
  }
}
