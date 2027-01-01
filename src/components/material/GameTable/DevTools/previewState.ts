import { Failure, GameMode, GamePageState, GameSpeed, Player } from '@gamepark/react-client'

export type DialogPreviewId = 'menu' | 'menuGameOver' | 'giveUp' | 'lastPlayer' | 'ejectSoon' | 'eject' | 'playerQuit' | 'playerEjected'
  | 'bugReport' | 'bugReportError' | 'timeStats' | 'result' | 'moveForbidden' | 'networkError' | 'gameNotFound' | 'flipScreen'

const MINUTE = 60000
const MAX_EXCEED_TIME = 5 * MINUTE

const failures: Partial<Record<DialogPreviewId, string>> = {
  moveForbidden: Failure.MOVE_FORBIDDEN,
  networkError: Failure.NETWORK,
  gameNotFound: Failure.GAME_NOT_FOUND
}

/** The state of the game as it would be when the dialog shows up online, made from the current one, which is left as it is */
export const getPreviewState = (state: GamePageState, id: DialogPreviewId, now = Date.now()): GamePageState => {
  const playerId = state.playerId ?? state.players[0]?.id
  const isEject = id === 'eject' || id === 'ejectSoon' || id === 'menu'
  const opponentId = state.players.find(player => player.id !== playerId)?.id
  const players = state.players.map((player, index): Player => ({
    ...player,
    quit: id === 'lastPlayer' ? player.id !== playerId : player.quit,
    gamePointsDelta: player.gamePointsDelta ?? 12 - index * 7,
    time: {
      playing: isEject ? player.id === opponentId : false,
      lastChange: new Date(now).toISOString(),
      // Out of time: since long enough to be ejected, or not yet
      availableTime: isEject ? (id !== 'ejectSoon' ? -2 * MAX_EXCEED_TIME : -MINUTE) : 10 * MINUTE,
      highestPlayTime: (index + 2) * MINUTE,
      highestDownTime: (index + 3) * MINUTE,
      cumulatedPlayTime: (index + 11) * MINUTE,
      cumulatedDownTime: (index + 24) * MINUTE,
      cumulatedWaitForMeTime: (index + 11) * MINUTE,
      weightedWaitForMeTime: (index + 11) * MINUTE
    }
  }))
  const failure = failures[id]
  return {
    ...state,
    playerId,
    players,
    clientTimeDelta: 0,
    gameMode: GameMode.COMPETITIVE,
    options: { ...state.options, speed: GameSpeed.RealTime, maxSpareTime: 10 * MINUTE, maxExceedTime: MAX_EXCEED_TIME },
    failures: failure ? [failure] : []
  }
}
