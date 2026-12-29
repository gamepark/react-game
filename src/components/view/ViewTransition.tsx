import { css, Interpolation, keyframes, Theme } from '@emotion/react'
import { Coordinates } from '@gamepark/rules-api'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useRules } from '../../hooks'
import { getDisplayedView, getGameView, getGameViews } from './GameViews'

/** The view on the table changes: everything goes from its place in the view `from` to its place in the view `to`, in `duration` milliseconds */
export type ViewChange = {
  from?: number
  to?: number
  duration: number
  /** A new one each time the view changes */
  id: number
}

/**
 * Where an item or a location goes while the view changes, when it does not go straight to its new place: see {@link Locator.getViewPath}.
 * Both are offsets, in em on the table: during the first half of the transition, it leaves its place in the old view by `exit`.
 * Then it jumps, and during the second half it reaches its place in the new view from `enter`.
 *
 * @example
 * // A zone that goes round: out on the left, back from the right
 * { exit: { x: -40 }, enter: { x: 40 } }
 */
export type ViewPath = {
  exit?: Partial<Coordinates>
  enter?: Partial<Coordinates>
}

const ViewChangeContext = createContext<{ current?: ViewChange }>({})

/** The view change in progress on the table, if any */
export const useViewChange = () => useContext(ViewChangeContext).current

export const ViewChangeProvider = ViewChangeContext.Provider

/**
 * While the view changes, the pieces, the locations, and what the game draws with {@link layoutTransition}, all take the same time to reach their new place.
 * Otherwise they all have the usual transition of the pieces. In a game without {@link GameViews}, the locations have none.
 */
export const useViewTransition = (): { style?: Record<string, string>, change: { current?: ViewChange } } => {
  const changeRef = useRef<ViewChange>(undefined)
  const rules = useRules<any>()
  const views = rules && getGameViews(rules)
  const shown = views ? getDisplayedView(rules) : undefined
  const asked = views ? getGameView(rules) : undefined
  const [state, setState] = useState<{ ready: boolean, shown?: number, asked?: number, change?: ViewChange }>({ ready: false })
  // Set during the same render as the new places: a transition starts with the duration it has at that moment
  if (views && (!state.ready || state.shown !== shown || state.asked !== asked)) {
    // A game that is just loaded is drawn at once
    const duration = state.ready ? views.getTransition(state.shown, shown, rules) : 0
    const id = (state.change?.id ?? 0) + 1
    setState({ ready: true, shown, asked, change: duration ? { from: state.shown, to: shown, duration, id } : undefined })
  }
  const { change } = state
  useEffect(() => {
    if (!change) return
    const timeout = setTimeout(() => setState((state) => ({ ...state, change: undefined })), change.duration)
    return () => clearTimeout(timeout)
  }, [change])
  // A reference: the pieces already render when the view changes, they do not have to render again once they are in place
  changeRef.current = change
  if (!views) return { change: changeRef }
  return { style: { [layoutDurationVariable]: `${change?.duration ?? usualTransition}ms` }, change: changeRef }
}

/** In milliseconds: when a piece makes room for another */
const usualTransition = 200

export const layoutDurationVariable = '--gp-layout-duration'

/** The transition of an element the game places on the table, for it to move with the pieces that lie on it */
export const layoutTransition = (properties: string[], usualDuration = '0.2s') =>
  properties.map((property) => `${property} var(${layoutDurationVariable}, ${usualDuration}) ease-in-out`).join(', ')

/**
 * The animation of an element placed by `transform`, while the view changes, when it goes out on one side and back from the other.
 * For the pieces and the locations, the framework does it: this is for what the game draws itself on the table.
 * @param transform Where the element is now
 * @param getPath Its path, asked once at the start of each view change
 * @returns The css to put on the element that carries the transform, while the view changes
 */
export const useViewPathAnimation = (transform: string, getPath: (change: ViewChange) => ViewPath | undefined): Interpolation<Theme> => {
  const change = useViewChange()
  const shown = useRef<string>(undefined)
  const animation = useRef<{ id: number, css?: Interpolation<Theme> }>(undefined)
  if (!change) {
    animation.current = undefined
  } else if (animation.current?.id !== change.id) {
    const path = getPath(change)
    animation.current = { id: change.id, css: path && pathAnimation(shown.current, transform, path, change.duration) }
  }
  useEffect(() => {
    shown.current = transform
  })
  return animation.current?.css
}

const translate = ({ x = 0, y = 0, z = 0 }: Partial<Coordinates> = {}) => `translate3d(${x}em, ${y}em, ${z}em)`

/** The same functions on each step, so that the browser goes from one to the next function by function */
const pathAnimation = (from: string | undefined, to: string, { exit, enter }: ViewPath, duration: number) => {
  // An element that comes from nowhere (hidden in the old view) only enters
  const pathKeyframes = from === undefined
    ? keyframes`
      from { transform: ${translate(enter)} ${to}; }
      to { transform: ${translate()} ${to}; }
    `
    : keyframes`
      0% { transform: ${translate()} ${from}; animation-timing-function: ease-in; }
      50% { transform: ${translate(exit)} ${from}; }
      50.001% { transform: ${translate(enter)} ${to}; animation-timing-function: ease-out; }
      100% { transform: ${translate()} ${to}; }
    `
  return css`
    animation: ${pathKeyframes} ${duration}ms ${from === undefined ? 'ease-in-out' : 'linear'};
  `
}
