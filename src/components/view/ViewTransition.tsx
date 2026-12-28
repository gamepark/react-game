import { useContext, useEffect, useState } from 'react'
import { useRules } from '../../hooks'
import { gameContext } from '../GameProvider'
import { getGameView, getViewTransition } from './GameViews'

/**
 * While the view changes, the pieces, the locations, and what the game draws with {@link layoutTransition}, all take the same time to reach their new place.
 * Otherwise they all have the usual transition of the pieces. In a game without {@link GameViews}, the locations have none.
 */
export const useViewTransition = (): Record<string, string> | undefined => {
  const views = useContext(gameContext).views
  const rules = useRules<any>()
  const view = views && rules ? getGameView<number>(rules) : undefined
  const [shown, setShown] = useState({ view, isMoving: false })
  const duration = views ? getViewTransition(views, view) : 0
  // Set during the same render as the new places: a transition starts with the duration it has at that moment
  if (shown.view !== view) setShown({ view, isMoving: shown.view !== undefined })
  useEffect(() => {
    if (!shown.isMoving) return
    const timeout = setTimeout(() => setShown((shown) => ({ ...shown, isMoving: false })), duration)
    return () => clearTimeout(timeout)
  }, [shown, duration])
  if (!views) return undefined
  return { [layoutDurationVariable]: `${shown.isMoving ? duration : usualTransition}ms` }
}

/** In milliseconds: when the player looks at something else, or when a piece makes room for another */
const usualTransition = 200

export const layoutDurationVariable = '--gp-layout-duration'

/** The transition of an element the game places on the table, for it to move with the pieces that lie on it */
export const layoutTransition = (properties: string[], usualDuration = '0.2s') =>
  properties.map((property) => `${property} var(${layoutDurationVariable}, ${usualDuration}) ease-in-out`).join(', ')
