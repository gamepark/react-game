import { GameOrientation } from '../GameContext'

/**
 * @property ratio Width of the screen divided by its height. It changes by steps, like the one of a vertical screen.
 * Only given to a game with `fitToScreen`: the others have a table of the same size on every horizontal screen
 */
export type LandscapeScreen = { orientation: 'landscape', ratio?: number }

/** @property ratio Width of the screen divided by its height. It changes by steps, so that a bar of the browser does not move the table */
export type PortraitScreen = { orientation: 'portrait', ratio: number }

/** How the game is laid out on the screen now. Always landscape for a game that does not play in portrait, however the phone is held */
export type Screen = LandscapeScreen | PortraitScreen

const landscapeScreen: Screen = { orientation: 'landscape' }

/** The step of the height of the screen, in parts of its width. A horizontal screen is not as high, so its steps are smaller */
const heightStep = { portrait: 0.04, landscape: 0.01 }

/** Rounded down: the table never gets higher than the screen */
const getSteppedRatio = (width: number, height: number, step: number) => 1 / (Math.max(1, Math.floor(height / width / step + 1e-6)) * step)

/** What the game is laid out for: a game that gives a portrait layout plays either way */
export const getGameOrientation = ({ orientation, portrait }: { orientation?: GameOrientation, portrait?: unknown }): GameOrientation =>
  orientation ?? (portrait ? 'any' : 'landscape')

export const computeScreen = (gameOrientation: GameOrientation, isPortrait: boolean, width: number, height: number, fitToScreen = false): Screen => {
  if (gameOrientation === 'landscape' || (gameOrientation === 'any' && !isPortrait)) {
    return fitToScreen && width && height ? { orientation: 'landscape', ratio: getSteppedRatio(width, height, heightStep.landscape) } : landscapeScreen
  }
  if (!width || !height) return { orientation: 'portrait', ratio: 0.5 }
  return { orientation: 'portrait', ratio: getSteppedRatio(width, height, heightStep.portrait) }
}

/*
 * The screen is kept outside of React: the durations of the animations depend on the locators, and they are computed in the store.
 */
let gameOrientation: GameOrientation = 'landscape'
let fitsToScreen = false
let screen: Screen = landscapeScreen
let portraitInterface = false
const listeners = new Set<() => void>()

/** The interface follows the window, also around the table of a portrait game: on a computer, it must not cover the whole width */
export const computePortraitInterface = (gameOrientation: GameOrientation, isPortrait: boolean) => gameOrientation !== 'landscape' && isPortrait

const isWindowPortrait = () => typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches

/** The table of a landscape game is the same on every screen, unless the game wants to fit to it */
const dependsOnScreen = () => gameOrientation !== 'landscape' || fitsToScreen

/** The media query is the one of the CSS. The root element gives the size of the page, which neither the native zoom nor the keyboard changes */
const readScreen = (): Screen => {
  if (!dependsOnScreen() || typeof window === 'undefined') return landscapeScreen
  const { clientWidth, clientHeight } = document.documentElement
  return computeScreen(gameOrientation, isWindowPortrait(), clientWidth, clientHeight, fitsToScreen)
}

const isSameScreen = (a: Screen, b: Screen) => a.orientation === b.orientation && a.ratio === b.ratio

const updateScreen = () => {
  const next = readScreen()
  const nextInterface = computePortraitInterface(gameOrientation, isWindowPortrait())
  if (isSameScreen(screen, next) && portraitInterface === nextInterface) return
  if (!isSameScreen(screen, next)) screen = next
  portraitInterface = nextInterface
  listeners.forEach(listener => listener())
}

/** Called by the GameProvider before anything reads the screen. A landscape game only listens to it with `fitToScreen` */
export const setGameOrientation = (orientation: GameOrientation, fitToScreen = false) => {
  if (orientation === gameOrientation && fitToScreen === fitsToScreen) return
  gameOrientation = orientation
  fitsToScreen = fitToScreen
  screen = readScreen()
  portraitInterface = computePortraitInterface(gameOrientation, isWindowPortrait())
}

export const getScreen = () => screen

export const isPortraitInterface = () => portraitInterface

/** Whether the game can be played on a vertical screen. It never changes during a game */
export const isPortraitGame = () => gameOrientation !== 'landscape'

export const listenToScreen = (listener: () => void) => {
  if (!dependsOnScreen()) return () => {}
  if (!listeners.size) window.addEventListener('resize', updateScreen)
  listeners.add(listener)
  // The phone may have been turned since the last render
  updateScreen()
  return () => {
    listeners.delete(listener)
    if (!listeners.size) window.removeEventListener('resize', updateScreen)
  }
}
