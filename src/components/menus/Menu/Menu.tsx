import { css, useTheme } from '@emotion/react'
import { faTimes } from '@fortawesome/free-solid-svg-icons/faTimes'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { GameMode, useGameSelector } from '@gamepark/react-client'
import { useContext, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsPortrait } from '../../../hooks/useScreen'
import { useWatchGameInProgress } from '../../Scoring'
import { ResultDialog } from '../../dialogs'
import { gameContext } from '../../GameProvider'
import { JournalTabs } from '../../JournalTabs/JournalTabs'
import { EjectPlayerDialog, EjectPlayerPopButton } from '../EjectPlayer'
import { FullscreenPopButton } from '../Fullscreen'
import { menuFloatingButtonCss, palettePrimaryButtonCss } from '../menuCss'
import { TrackPlayersQuit } from '../PlayerQuit'
import { ResultPopButton } from '../Result'
import { UndoPopButton } from '../UndoButton'
import { LogoIcon } from './LogoIcon'
import { MenuPanel } from './MenuPanel'
import { useMenuPopButtons } from './useMenuPopButtons'

export type MenuProps = {
  /**
   * How long the result dialog waits, in milliseconds, before opening by itself when the game ends under the eyes of
   * the players. 10 seconds by default, which leaves time to watch the end of a game that is scored; a game won the
   * moment a condition is met has nothing left to show and can open it sooner. At once by default when the game reveals its
   * result in the dialog (see ScoringDescription.revealResult).
   */
  resultDialogDelay?: number
}

export const Menu = (props: MenuProps) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const [isOpen, setOpen] = useState(false)
  const isPortrait = useIsPortrait()
  const context = useContext(gameContext)
  const resultDialogDelay = props.resultDialogDelay ?? (context?.scoring?.revealResult ? 0 : 10000)
  const query = new URLSearchParams(window.location.search)
  const gameId = query.get('game') ?? undefined
  const gameMode = useGameSelector((state) => state.gameMode)
  const playerId = useGameSelector((state) => state.playerId)
  const { gameOver, couldEject, couldUndo, hasFullscreen } = useMenuPopButtons()
  useWatchGameInProgress()
  const canGiveUp = !gameOver && playerId !== undefined && gameId !== undefined
  const canPlayAgain = gameOver && playerId !== undefined && gameMode === GameMode.COMPETITIVE
  const goToRanking = gameOver && gameMode === GameMode.COMPETITIVE
  const [ejectPlayerDialogOpen, setEjectPlayerDialogOpen] = useState(false)
  const [resultDialogOpen, setResultDialogOpen] = useState(false)
  const [resultDialogAutoOpen, setResultDialogAutoOpen] = useState(false)
  useEffect(() => {
    if (gameOver === false) setResultDialogAutoOpen(true)
    else if (gameOver === true && !resultDialogAutoOpen) setResultDialogOpen(true)
  }, [gameOver])
  useEffect(() => {
    if (gameOver && resultDialogAutoOpen) {
      const timeout = setTimeout(() => setResultDialogOpen(true), resultDialogDelay)
      return () => clearTimeout(timeout)
    }
  }, [gameOver, resultDialogAutoOpen, resultDialogDelay])
  useEffect(() => {
    if (resultDialogOpen) setResultDialogAutoOpen(false)
  }, [resultDialogOpen])
  return (
    <>
      <div css={[backdrop, isPortrait && portraitBackdrop, isOpen && displayBackdrop]} onClick={() => setOpen(false)}/>
      {couldEject && <EjectPlayerPopButton onClick={() => setEjectPlayerDialogOpen(true)}/>}
      {couldUndo && <UndoPopButton/>}
      {gameOver && <ResultPopButton onClick={() => setResultDialogOpen(true)}/>}
      {hasFullscreen && <FullscreenPopButton/>}
      <MenuPanel open={isOpen} {...{ gameOver, couldEject, couldUndo, hasFullscreen, canGiveUp, canPlayAgain, goToRanking }}
                 isTutorial={gameMode === GameMode.TUTORIAL}
                 onEject={() => setEjectPlayerDialogOpen(true)} onResult={() => setResultDialogOpen(true)}/>
      <button aria-label={t('Menu')!} title={t('Menu')!} css={[mainButtonCss, palettePrimaryButtonCss, theme.menu?.mainButton]} onClick={() => setOpen(!isOpen)}>
        {isOpen ? <FontAwesomeIcon icon={faTimes} css={iconStyle}/> : <LogoIcon/>}
      </button>
      {couldEject && <EjectPlayerDialog open={ejectPlayerDialogOpen} close={() => setEjectPlayerDialogOpen(false)}/>}
      {!gameOver && <TrackPlayersQuit/>}
      {gameOver && <ResultDialog open={resultDialogOpen}
                                 openDialog={() => setResultDialogOpen(true)}
                                 close={() => setResultDialogOpen(false)}/>}
      <JournalTabs gameId={gameId} />
    </>
  )
}

const mainButtonCss = css`
  ${menuFloatingButtonCss};
  z-index: 1000;
  background: #28B8CE;
  color: white;
  height: 2.5em;
  width: 2.5em;

  &:focus, &:hover {
    background: #24a5b9;
  }

  &:active {
    background: #2092a3;
  }

  svg {
    position: relative;
    width: 70%;
    height: 60%;
  }
`

export const backdrop = css`
  position: fixed;
  width: 100vw;
  height: 100vw;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 0.5s;
  pointer-events: none;
  z-index: 950;
`

export const displayBackdrop = css`
  opacity: 1;
  pointer-events: auto;
`

/** The whole height of a vertical screen */
export const portraitBackdrop = css`
  height: 100dvh;
`

const iconStyle = css`
  color: white;
  font-size: 1.5em;
`
