import { useSyncExternalStore } from 'react'

/** How long the full screen button stays out beside the menu when the game opens, in milliseconds */
const popDuration = 5000

/*
 * Kept outside of React: the button and the header of a vertical screen, which makes room for it, must see it go in at the same time.
 */
let pop = true
let timeout: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

const listenToFullscreenPop = (listener: () => void) => {
  listeners.add(listener)
  if (pop && !timeout) {
    timeout = setTimeout(() => {
      pop = false
      listeners.forEach(listener => listener())
    }, popDuration)
  }
  return () => {
    listeners.delete(listener)
  }
}

const isFullscreenPop = () => pop

/** Whether the full screen button is out beside the menu: during the first seconds of the game */
export const useFullscreenPop = () => useSyncExternalStore(listenToFullscreenPop, isFullscreenPop)
