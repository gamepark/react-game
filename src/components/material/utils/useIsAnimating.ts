import { useEffect, useState } from 'react'

/**
 * Whether an item is animated, or was until so recently that the browser may not have painted it at its new place yet.
 *
 * Firefox and the browsers of iOS bug when the animation is immediately followed by the transition: the item jumps back to
 * where it comes from. It must be painted once without either of them. One more render is not enough: the end of an animation
 * comes from the store, and React then runs the effects, and the render they ask for, before the browser paints.
 */
export const useIsAnimating = (isAnimated: boolean): boolean => {
  const [animating, setAnimating] = useState(isAnimated)
  useEffect(() => {
    if (isAnimated) return setAnimating(true)
    // The first frame comes before the paint, the second one after it
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setAnimating(false))
    })
    return () => cancelAnimationFrame(frame)
  }, [isAnimated])
  return animating
}
