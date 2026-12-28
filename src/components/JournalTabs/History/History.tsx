import { css, keyframes, ThemeProvider, useTheme } from '@emotion/react'
import { useGameSelector } from '@gamepark/react-client'
import { FC, HTMLAttributes, useContext, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { linkButtonCss } from '../../../css'
import { useIsPortrait } from '../../../hooks/useScreen'
import { useFlatHistory } from '../../../hooks/useFlatHistory'
import { gameContext } from '../../index'
import { GameOverHistory } from './GameOverHistory'
import { LazyLogItem } from './LazyLogItem'
import { ScrollToBottomButton } from '../ScrollToBottomButton'
import { SetupLogItem } from './SetupLogItem'
import { SharedIntersectionContext, useSharedObserver } from './SharedIntersectionContext'
import { StartGameHistory } from './StartGameHistory'

type HistoryProps = {
  open: boolean
} & HTMLAttributes<HTMLDivElement>

export const History: FC<HistoryProps> = (props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const isPortrait = useIsPortrait()
  const context = useContext(gameContext)
  const setup = useGameSelector((state) => state.setup) ?? {}
  const { history, isLoaded } = useFlatHistory()
  const { open, ...rest } = props
  const scrollRef = useRef<HTMLDivElement>(null)
  const sharedObserver = useSharedObserver(scrollRef.current)

  const setupLogs = useMemo(() => {
    if (!context.logs?.getSetupLogDescriptions) return []
    return context.logs.getSetupLogDescriptions(setup)
  }, [setup])

  // Scroll to bottom when loaded or when opening: the list is held by its bottom, which is 0
  useEffect(() => {
    if (open && isLoaded) scrollRef.current?.scrollTo({ top: 0 })
  }, [open, isLoaded])

  return (
    <ThemeProvider theme={theme => ({ ...theme, buttons: historyButtonCss })}>
      <SharedIntersectionContext.Provider value={sharedObserver}>
        <div css={scrollCss} ref={scrollRef} {...rest}>
          <ScrollToBottomButton scrollRef={scrollRef} latest={history.length}/>
          <div css={[scrollContentCss, isPortrait && portraitContentCss]}>
            <StartGameHistory/>
            {setupLogs.map((log, index) =>
              <SetupLogItem key={`setup_${index}`} log={log} game={setup} index={index} css={itemCss}
                            customEntryCss={[customEntryCss, theme.journal?.historyEntry]}/>
            )}
            {!isLoaded && (
              <div css={loaderCss}>
                <div css={spinnerCss}/>
                {t('history.loading', { defaultValue: 'Loading history...' })}
              </div>
            )}
            {history.map((h) => {
              if (!h.action.id) return null
              const key = h.consequenceIndex !== undefined ? `${h.action.id}_${h.consequenceIndex}` : h.action.id
              return <LazyLogItem key={key} history={h} itemCss={itemCss}
                                  customEntryCss={[customEntryCss, theme.journal?.historyEntry]}/>
            })}
            <GameOverHistory/>
          </div>
        </div>
      </SharedIntersectionContext.Provider>
    </ThemeProvider>
  )
}


/**
 * Held by its bottom, like the chat: the entries are only rendered when they come in sight, and the ones above may then change
 * height without moving what the player reads. Safari does not make up for it by itself, unlike Chrome.
 */
const scrollCss = css`
  overflow-x: hidden;
  overflow-y: scroll;
  scrollbar-color: rgba(74, 74, 74, 0.3) transparent;
  scrollbar-width: thin;
  margin-top: 0.5em;
  margin-right: 8px;

  &::-webkit-scrollbar {
    width: 6px
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 7px;
    background-color: rgba(74, 74, 74, 0.3);
  }

  overscroll-behavior: contain;
  align-self: stretch;
  display: flex;
  flex-direction: column-reverse;
`

const scrollContentCss = css`
  position: relative;
  flex-shrink: 0;
  padding-bottom: 0.5em;
  font-size: 0.5em;
`

const portraitContentCss = css`
  font-size: max(0.5em, 14px);
`

export const historyButtonCss = [linkButtonCss, css`
  color: inherit;
  background-color: transparent;
  font-style: italic;
`]

const itemCss = css`
  margin-left: 0.35em;
  user-select: text;
  white-space: pre-wrap;
`

const customEntryCss = css`
  background-color: rgba(0, 0, 0, 0.8);
  color: white;
`

const spin = keyframes`
  to { transform: rotate(360deg); }
`

const loaderCss = css`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1em;
  padding: 2em;
  color: rgba(255, 255, 255, 0.5);
  font-size: 1.5em;
  font-style: italic;
`

const spinnerCss = css`
  width: 1.2em;
  height: 1.2em;
  border: 2px solid rgba(255, 255, 255, 0.15);
  border-top-color: rgba(255, 255, 255, 0.5);
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
`
