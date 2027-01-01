import { css, useTheme } from '@emotion/react'
import { faChessPawn } from '@fortawesome/free-solid-svg-icons/faChessPawn'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { PLATFORM_URI } from '@gamepark/react-client'
import { FC, HTMLAttributes, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsPortrait } from '../../../hooks/useScreen'
import { GamePointIcon } from '../../GamePoints'
import { gameContext } from '../../GameProvider'
import { LiveLogButton } from '../../Log/LiveLogButton'
import { BugReportButton } from '../BugReport'
import { EjectPlayerButton } from '../EjectPlayer'
import { FullscreenButton } from '../Fullscreen'
import { GiveUpButton } from '../GiveUpButton'
import { menuBaseCss, menuFontSize, paletteMenuBaseCss } from '../menuCss'
import { RestartTutorialButton } from '../RestartTutorialButton'
import { ResultButton } from '../Result'
import { SoundButton } from '../SoundButton'
import { TimeStatsButton } from '../TimeStatsButton'
import { UndoButton } from '../UndoButton'
import { LogoIcon } from './LogoIcon'
import { NavButton } from './NavButton'
import { usePlayAgainUrl } from './usePlayUrl'

type MenuPanelProps = {
  open: boolean
  gameOver?: boolean
  isTutorial?: boolean
  hasFullscreen?: boolean
  couldUndo?: boolean
  couldEject?: boolean
  canGiveUp?: boolean
  canPlayAgain?: boolean
  goToRanking?: boolean
  onEject?: () => void
  onResult?: () => void
} & HTMLAttributes<HTMLDivElement>

/** The panel of the menu, with the buttons that make sense now */
export const MenuPanel: FC<MenuPanelProps> = (
  { open, gameOver, isTutorial, hasFullscreen, couldUndo, couldEject, canGiveUp, canPlayAgain, goToRanking, onEject, onResult, ...props }
) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const game = useContext(gameContext)?.game ?? ''
  const locale = new URLSearchParams(window.location.search).get('locale') || 'en'
  const playAgainUrl = usePlayAgainUrl()
  return (
    <div css={[menuFontSize, menuBaseCss, paletteMenuBaseCss, menuCss, isPortrait && portraitMenuCss, theme.menu?.panel, !open && hide]} {...props}>
      <h2 css={titleCss}>{t('Menu')}</h2>
      {hasFullscreen && <FullscreenButton/>}
      <SoundButton/>
      <LiveLogButton />
      {couldUndo && <UndoButton/>}
      {canGiveUp && <GiveUpButton/>}
      {couldEject && <EjectPlayerButton onClick={onEject}/>}
      <TimeStatsButton/>
      {!isTutorial && <BugReportButton/>}
      {isTutorial && <RestartTutorialButton/>}
      <NavButton url={`${PLATFORM_URI}/${locale}/board-games/${game}`}><LogoIcon css={buttonLogoIconCss}/>{t('Back to Game Park')}</NavButton>
      {gameOver && <ResultButton onClick={onResult}/>}
      {canPlayAgain &&
        <NavButton url={playAgainUrl}><FontAwesomeIcon icon={faChessPawn}/>{t('Play again')}</NavButton>
      }
      {goToRanking &&
        <NavButton url={`${PLATFORM_URI}/${locale}/board-games/${game}/ranking`}>
          <GamePointIcon css={gamePointIconStyle}/>{t('See overall ranking')}
        </NavButton>
      }
    </div>
  )
}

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
