import { css, useTheme } from '@emotion/react'
import { faChessPawn } from '@fortawesome/free-solid-svg-icons/faChessPawn'
import { faTimes } from '@fortawesome/free-solid-svg-icons/faTimes'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { GameMode, PLATFORM_URI, useGameSelector } from '@gamepark/react-client'
import fscreen from 'fscreen'
import { useContext, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRules } from '../../../hooks'
import { useIsPortrait } from '../../../hooks/useScreen'
import { useWatchGameInProgress } from '../../Scoring'
import { ResultDialog } from '../../dialogs'
import { GamePointIcon } from '../../GamePoints'
import { gameContext } from '../../GameProvider'
import { JournalTabs } from '../../JournalTabs/JournalTabs'
import { LiveLogButton } from '../../Log/LiveLogButton'
import { BugReportButton } from '../BugReport'
import { EjectPlayerButton, EjectPlayerDialog, EjectPlayerPopButton } from '../EjectPlayer'
import { FullscreenButton, FullscreenPopButton } from '../Fullscreen'
import { GiveUpButton } from '../GiveUpButton'
import { menuBaseCss, menuFloatingButtonCss, menuFontSize, paletteMenuBaseCss, palettePrimaryButtonCss } from '../menuCss'
import { TrackPlayersQuit } from '../PlayerQuit'
import { RestartTutorialButton } from '../RestartTutorialButton'
import { ResultButton, ResultPopButton } from '../Result'
import { SoundButton } from '../SoundButton'
import { TimeStatsButton } from '../TimeStatsButton'
import { UndoButton, UndoPopButton } from '../UndoButton'
import { LogoIcon } from './LogoIcon'
import { NavButton } from './NavButton'
import { usePlayAgainUrl } from './usePlayUrl'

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
  const game = context?.game ?? ''
  const resultDialogDelay = props.resultDialogDelay ?? (context?.scoring?.revealResult ? 0 : 10000)
  const query = new URLSearchParams(window.location.search)
  const gameId = query.get('game') ?? undefined
  const locale = query.get('locale') || 'en'
  const gameMode = useGameSelector((state) => state.gameMode)
  const playerId = useGameSelector((state) => state.playerId)
  const gameOver = useRules()?.isOver()
  useWatchGameInProgress()
  const tournament = useGameSelector((state) => state.tournament)
  const couldEject = !gameOver && (playerId !== undefined || tournament?.signedUp === true)
  const couldUndo = !gameOver && playerId !== undefined
  const canGiveUp = !gameOver && playerId !== undefined && gameId !== undefined
  const canPlayAgain = gameOver && playerId !== undefined && gameMode === GameMode.COMPETITIVE
  const goToRanking = gameOver && gameMode === GameMode.COMPETITIVE
  const playAgainUrl = usePlayAgainUrl()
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
      {fscreen.fullscreenEnabled && <FullscreenPopButton/>}
      <div css={[menuFontSize, menuBaseCss, paletteMenuBaseCss, menuCss, isPortrait && portraitMenuCss, theme.menu?.panel, !isOpen && hide]}>
        <h2 css={titleCss}>{t('Menu')}</h2>
        {fscreen.fullscreenEnabled && <FullscreenButton/>}
        <SoundButton/>
        <LiveLogButton />
        {couldUndo && <UndoButton/>}
        {canGiveUp && <GiveUpButton/>}
        {couldEject && <EjectPlayerButton onClick={() => setEjectPlayerDialogOpen(true)}/>}
        <TimeStatsButton/>
        {gameMode !== GameMode.TUTORIAL && <BugReportButton/>}
        {gameMode === GameMode.TUTORIAL && <RestartTutorialButton/>}
        <NavButton url={`${PLATFORM_URI}/${locale}/board-games/${game}`}><LogoIcon css={buttonLogoIconCss}/>{t('Back to Game Park')}</NavButton>
        {gameOver && <ResultButton onClick={() => setResultDialogOpen(true)}/>}
        {canPlayAgain &&
          <NavButton url={playAgainUrl}><FontAwesomeIcon icon={faChessPawn}/>{t('Play again')}</NavButton>
        }
        {goToRanking &&
          <NavButton url={`${PLATFORM_URI}/${locale}/board-games/${game}/ranking`}>
            <GamePointIcon css={gamePointIconStyle}/>{t('See overall ranking')}
          </NavButton>
        }
      </div>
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

const portraitMenuCss = css`
  overflow-y: auto;

  > * {
    flex-shrink: 0;
  }
`

const menuCss = css`
  right: 0;
  padding: 0.5em 0.75em;
  border-bottom-left-radius: 0.5em;
  transform-origin: top right;
`

const titleCss = css`
  font-size: 1.5em;
  margin: 0 2em 1em 0;
`

const iconStyle = css`
  color: white;
  font-size: 1.5em;
`

const buttonLogoIconCss = css`
  width: 1em;
  height: 1em;
  margin-bottom: -0.1em;
  fill: var(--gp-primary);
`

const gamePointIconStyle = css`
  width: 1em;
  height: 1em;
  margin-bottom: -0.1em;
`

const hide = css`
  transform: scale(0);
`
