import { useGameSelector } from '@gamepark/react-client'
import fscreen from 'fscreen'
import { useOpponentWithMaxTime, useRules, useUndo } from '../../../hooks'
import { useFullscreenPop } from '../Fullscreen/useFullscreenPop'

/**
 * Which buttons the menu has beside it, and whether one of them is out now.
 * Read by the menu, which displays them, and by the header of a vertical screen, which makes room for the one beside the menu:
 * both must agree.
 */
export const useMenuPopButtons = () => {
  // Undefined until the rules are loaded: the menu tells it from a game that goes on
  const gameOver = useRules()?.isOver()
  const playerId = useGameSelector((state) => state.playerId)
  const tournament = useGameSelector((state) => state.tournament)
  const [, canUndo] = useUndo()
  const opponentOutOfTime = useOpponentWithMaxTime(0) !== undefined
  const fullscreenPop = useFullscreenPop()

  const couldEject = !gameOver && (playerId !== undefined || tournament?.signedUp === true)
  const couldUndo = !gameOver && playerId !== undefined
  const hasFullscreen = fscreen.fullscreenEnabled

  // On a vertical screen, the first button out goes beside the menu, the others under it
  const hasPopButton = (couldUndo && canUndo())
    || (couldEject && opponentOutOfTime)
    || !!gameOver
    || (hasFullscreen && fullscreenPop)

  return { gameOver, couldEject, couldUndo, hasFullscreen, hasPopButton }
}
