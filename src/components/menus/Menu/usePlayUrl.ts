import { GameSpeed, PLATFORM_URI, useGameSelector } from '@gamepark/react-client'
import { useContext } from 'react'
import { gameContext } from '../../GameProvider'

/**
 * Where the play journey starts on the page of the board game: the choice of a game mode by default, the choice of a
 * competitive speed, the search for opponents in real time, or the friendly mode.
 */
type PlayStart = 'competitive' | 'real-time' | 'friendly'

/**
 * The page of the board game on Game Park, with the play journey open (there is no "play" page anymore).
 * `auto` starts the search for opponents in real time at once.
 */
export const playUrl = (locale: string, game: string, start?: PlayStart, auto?: boolean) =>
  `${PLATFORM_URI}/${locale}/board-games/${game}?play${start ? `=${start}` : ''}${auto ? '&auto=true' : ''}`

/**
 * Link to play again after a competitive game: straight back to the search for opponents after a real-time game,
 * to the choice of the speed after a turn-based game.
 */
export const usePlayAgainUrl = () => {
  const game = useContext(gameContext)?.game ?? ''
  const locale = new URLSearchParams(window.location.search).get('locale') || 'en'
  const realTime = useGameSelector((state) => state.options?.speed === GameSpeed.RealTime)
  return realTime ? playUrl(locale, game, 'real-time', true) : playUrl(locale, game, 'competitive')
}
