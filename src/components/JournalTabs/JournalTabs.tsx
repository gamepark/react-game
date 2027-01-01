
import { css, useTheme } from '@emotion/react'
import { faCommentDots } from '@fortawesome/free-regular-svg-icons/faCommentDots'
import { faTimes } from '@fortawesome/free-solid-svg-icons/faTimes'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { GameMode, useGameSelector } from '@gamepark/react-client'
import { FC, useCallback, useContext, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useKeyDown } from '../../hooks'
import { useIsPortrait } from '../../hooks/useScreen'
import { gameContext } from '../GameProvider'
import { backdrop, displayBackdrop, portraitBackdrop } from '../menus'
import { hide, menuBaseCss, menuFloatingButtonCss, menuFontSize, paletteMenuBaseCss, palettePrimaryButtonCss } from '../menus/menuCss'
import { Chat } from './Chat'
import { History } from './History'
import { CloseJournalContext } from './useCloseJournal'
import { useKeyboardSpace } from './useKeyboardSpace'

// Note: local "tabButtonCss" to avoid naming conflict with imported buttonCss from css/

export type JournalTabsProps = {
  gameId?: string
}

enum JournalTab {
  LOG = 1,
  CHAT
}

export const JournalTabs: FC<JournalTabsProps> = (props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const { gameId } = props
  const history = useContext(gameContext).logs
  const logEnabled = history !== undefined
  const gameMode = useGameSelector((state) => state.gameMode)
  const chatEnabled = gameMode == GameMode.FRIENDLY || gameMode === GameMode.TOURNAMENT
  const [tab, setTab] = useState<JournalTab | undefined>()
  const [isOpen, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const isPortrait = useIsPortrait()
  const keyboardSpace = useKeyboardSpace(isPortrait && isOpen)
  useKeyDown('Enter', () => setOpen(true))
  useKeyDown('Escape', () => setOpen(false))
  useEffect(() => {
    if (!tab && gameMode) {
      setTab(chatEnabled ? JournalTab.CHAT : JournalTab.LOG)
    }
  }, [gameMode])

  if (!gameMode || (!logEnabled && !chatEnabled)) return null
  const isChatOpened = isOpen && tab === JournalTab.CHAT
  const isLogOpened = isOpen && tab === JournalTab.LOG

  return (
    <>
      <div css={[backdrop, isPortrait && portraitBackdrop, isOpen && displayBackdrop]} onClick={() => setOpen(false)}/>
      <div css={[menuFontSize, menuBaseCss, paletteMenuBaseCss, journalMenu, isPortrait && portraitJournal, theme.menu?.panel, theme.journal?.panel, !isOpen && hide]} {...keyboardSpace}>
        <div css={buttonContainer}>
          {chatEnabled && logEnabled && (
            <>
              <button css={[tabButtonCss, chatButton, isChatOpened && selectedCss, theme.journal?.tab, isChatOpened && theme.journal?.tabSelected]} disabled={tab === JournalTab.CHAT} onClick={() => setTab(JournalTab.CHAT)}>
                <div>{t('Chat')}</div>
              </button>
              <button css={[tabButtonCss, logButton, isLogOpened && selectedCss, theme.journal?.tab, isLogOpened && theme.journal?.tabSelected]} disabled={tab === JournalTab.LOG} onClick={() => setTab(JournalTab.LOG)}>
                <div>{t('History')}</div>
              </button>
            </>
          )}
        </div>
        <div css={[container, flexEnd]}>
          {chatEnabled && (
            <Chat css={[!isChatOpened && closed]} open={isChatOpened} gameId={gameId}/>
          )}
          {logEnabled && (
            <CloseJournalContext.Provider value={close}>
              <History css={[css`justify-self: flex-start`, !isLogOpened && closed]} open={isLogOpened}/>
            </CloseJournalContext.Provider>
          )}
        </div>
      </div>
      <button aria-label={t('Chat')!} title={t('Chat')!} css={[journalButtonCss, palettePrimaryButtonCss, theme.menu?.mainButton]} onClick={() => setOpen(!isOpen)}>
        <FontAwesomeIcon icon={isOpen ? faTimes : faCommentDots} css={iconStyle}/>
      </button>
    </>
  )
}

const buttonContainer = css`
  display: flex;
  flex-direction: row;
  inset: 0;
  width: 100%;
  align-self: flex-start;
  align-items: center;
  padding-left: 3em;
  padding-top: 0.3em;
  padding-right: 0.5em;
  flex: 0;
  min-height: 2em;
`

const container = css`
  width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden
`

const flexEnd = css`
  justify-content: flex-end;
`

const tabButtonCss = css`
  flex: 1;
  border: 0.01em solid var(--gp-primary);
  color: black;
  cursor: pointer;
  background: white;
  height: 2em;
  font-size: 0.7em;
`

const selectedCss = css`
  background: var(--gp-primary);
  color: white;
`

const chatButton = css`
  border-top-left-radius: 0.5em;
  border-bottom-left-radius: 0.5em
`

const logButton = css`
  border-top-right-radius: 0.5em;
  border-bottom-right-radius: 0.5em
`

//TODO: display: none cause a lag on opening
const closed = css`
  display: none;
`

const journalButtonCss = css`
  ${menuFloatingButtonCss};
  z-index: 1000;
  top: 0;
  left: 0;
  border-bottom-right-radius: 25%;
  border-bottom-left-radius: 0;
  background: #28B8CE;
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

const iconStyle = css`
  color: white;
  font-size: 1.5em;
  @media (max-height: 300px) {
    font-size: 20px;
  }
`


const journalMenu = css`
  padding: 0;
  border-bottom-right-radius: 0.5em;
  transform-origin: top left;
  left: 0;
  height: 100vh;
  height: 100dvh;
  width: 35vw;
  width: 35dvw;
  max-width: 100vw;
  justify-content: flex-end;
  display: flex;
  flex-direction: column;
`

/** The whole width, beside the button of the menu */
const portraitJournal = css`
  width: calc(100dvw - 2.5em);

  button > div {
    font-size: max(1em, 14px);
  }
`
