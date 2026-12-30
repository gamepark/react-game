import { useSyncExternalStore } from 'react'

/** The steps of the height of the window, in parts of its width. A bar of the browser of a phone must not move the table all the time */
const heightStep = { portrait: 0.04, landscape: 0.01 }

/** Width divided by height. It changes by steps, and the height is rounded down: a table of this ratio is never higher than the window */
export const getSteppedRatio = (width: number, height: number): number | undefined => {
  if (!width || !height) return undefined
  const step = height > width ? heightStep.portrait : heightStep.landscape
  return 1 / (Math.max(1, Math.floor(height / width / step + 1e-6)) * step)
}

/** The root element gives the size of the page, which neither the native zoom nor the keyboard changes */
const getWindowRatio = () => getSteppedRatio(document.documentElement.clientWidth, document.documentElement.clientHeight)

const listenToWindow = (listener: () => void) => {
  window.addEventListener('resize', listener)
  return () => window.removeEventListener('resize', listener)
}

const neverChanges = () => () => {}
const noRatio = () => undefined

/** The ratio of the window. A table that does not fit to it never listens to it */
export const useWindowRatio = (isActive: boolean) =>
  useSyncExternalStore(isActive ? listenToWindow : neverChanges, isActive ? getWindowRatio : noRatio)
