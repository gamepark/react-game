import { faFlag } from '@fortawesome/free-regular-svg-icons'
import { faBars } from '@fortawesome/free-solid-svg-icons/faBars'
import { faBug } from '@fortawesome/free-solid-svg-icons/faBug'
import { faClock } from '@fortawesome/free-solid-svg-icons/faClock'
import { faMobileScreen } from '@fortawesome/free-solid-svg-icons/faMobileScreen'
import { faRightFromBracket } from '@fortawesome/free-solid-svg-icons/faRightFromBracket'
import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons/faTriangleExclamation'
import { faTrophy } from '@fortawesome/free-solid-svg-icons/faTrophy'
import { faUserSlash } from '@fortawesome/free-solid-svg-icons/faUserSlash'
import { FontAwesomeIconProps } from '@fortawesome/react-fontawesome'
import { useContext } from 'react'
import { useNumberOfPlayers } from '../../../../hooks'
import { gameContext } from '../../../GameProvider/GameContext'
import { getGameOrientation } from '../../../GameProvider/screen/screen'
import { DialogPreviewId } from './previewState'

type PreviewedDialog = {
  id: DialogPreviewId
  icon: FontAwesomeIconProps['icon']
  label: string
  desc: string
  /** About another player: there is none in a solo game */
  opponent?: boolean
}

const dialogs: PreviewedDialog[] = [
  { id: 'menu', icon: faBars, label: 'Menu', desc: 'With every button of a game online' },
  { id: 'menuGameOver', icon: faBars, label: 'Menu, game over', desc: 'With every button once the game is over' },
  { id: 'giveUp', icon: faFlag, label: 'Give up', desc: 'Confirm before leaving the game' },
  { id: 'eject', icon: faUserSlash, label: 'Eject player', desc: 'The opponent can be ejected', opponent: true },
  { id: 'ejectSoon', icon: faUserSlash, label: 'Eject player, too early', desc: 'Out of time, but not for long enough', opponent: true },
  { id: 'playerQuit', icon: faRightFromBracket, label: 'Player left', desc: 'An opponent gave up', opponent: true },
  { id: 'playerEjected', icon: faRightFromBracket, label: 'Player ejected', desc: 'An opponent was ejected', opponent: true },
  { id: 'lastPlayer', icon: faFlag, label: 'Last player', desc: 'Every opponent left: claim the victory', opponent: true },
  { id: 'bugReport', icon: faBug, label: 'Bug report', desc: 'Send it to see the thanks: nothing is reported' },
  { id: 'bugReportError', icon: faBug, label: 'Bug report, failed', desc: 'Send it to see the error: nothing is reported' },
  { id: 'moveForbidden', icon: faTriangleExclamation, label: 'Move unauthorized', desc: 'The server refused a move' },
  { id: 'networkError', icon: faTriangleExclamation, label: 'Network error', desc: 'The server cannot be reached' },
  { id: 'gameNotFound', icon: faTriangleExclamation, label: 'Game not found', desc: 'The link is wrong, or the game was deleted' },
  { id: 'flipScreen', icon: faMobileScreen, label: 'Flip your screen', desc: 'On a phone held upright' },
  { id: 'result', icon: faTrophy, label: 'Result', desc: 'With the current scores' },
  { id: 'timeStats', icon: faClock, label: 'Time stats', desc: 'With made-up times' }
]

/** The dialogs that may show up in this game */
export const usePreviewedDialogs = () => {
  const solo = useNumberOfPlayers() < 2
  const isLandscapeGame = getGameOrientation(useContext(gameContext)) === 'landscape'
  return dialogs.filter(({ id, opponent }) => !(opponent && solo) && (id !== 'flipScreen' || isLandscapeGame))
}
