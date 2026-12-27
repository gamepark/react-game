import { css, keyframes, ThemeProvider, useTheme } from '@emotion/react'
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useLogControls } from '@gamepark/react-client'
import { FC, HTMLAttributes, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { buttonResetCss, linkButtonCss } from '../../css'
import { MoveHistory, useFlatHistory } from '../../hooks/useFlatHistory'
import { LogItem } from './LogItem'
import { dismissCss, useDismiss } from './useDismiss'

export type LiveLogContainerProps = {
  maxItemDisplayed?: number,
  duration?: number,
  /** A player can send an entry away before the end of its duration, with a click or by sliding it. The entries then take the clicks, instead of the table behind them */
  dismissible?: boolean,
} & HTMLAttributes<HTMLDivElement>

type MoveHistoryDisplayed = MoveHistory & {
  deleting?: boolean,
}

/**
 * How long an entry stays in the live log, in seconds, when the game does not ask for anything else: the time it
 * is readable plus the fade out it ends with (see getDelayBeforeDelete and getFadeOutDuration).
 * Entries never wait for each other: the log is at the pace of the game, and when it is full, a new entry takes the place
 * of the oldest one. Everything is in the history.
 */
const defaultDuration = 8

const getFadeOutDuration = (duration: number) => {
  return 0.4 * duration
}

const getDelayBeforeDelete = (duration: number) => {
  return duration - getFadeOutDuration(duration)
}

export const InternalLiveLogContainer: FC<LiveLogContainerProps> = (props) => {
  const { history, isLoaded } = useFlatHistory()
  const { stopped } = useLogControls()
  const [displayed, setDisplayed] = useState<MoveHistoryDisplayed[]>([])
  /** How many entries of the history were already given to the live log, undefined until the history is loaded */
  const seen = useRef<number>(undefined)
  const { duration = defaultDuration, maxItemDisplayed = 5, dismissible = false, ...rest } = props

  useEffect(() => {
    if (!isLoaded) return
    // An undo makes the history shorter. What was played before, or while the live log was stopped, is not displayed
    const news: MoveHistoryDisplayed[] = seen.current === undefined || stopped ? [] : history.slice(seen.current).slice(-maxItemDisplayed)
    seen.current = history.length
    if (!news.length) return
    setDisplayed((d) => d.concat(news).slice(-maxItemDisplayed))
    setTimeout(() => {
      news.forEach((entry) => entry.deleting = true)
      setDisplayed((d) => [...d])
    }, getDelayBeforeDelete(duration) * 1000)
    setTimeout(() => setDisplayed((d) => d.filter((entry) => !news.includes(entry))), duration * 1000)
  }, [history, isLoaded, stopped])

  if (stopped) return null
  return (
    <ThemeProvider theme={theme => ({ ...theme, buttons: historyButtonCss })}>

      <div css={scrollContentCss}  {...rest}>
        {displayed.map((h) => (
          <LiveLogItem key={`${h.action.id}_${h.consequenceIndex}`} history={h} duration={duration} dismissible={dismissible}
                       onDismiss={() => setDisplayed((d) => d.filter((other) => other !== h))}/>
        ))
        }
      </div>
    </ThemeProvider>
  )
}

type LiveLogItemProps = {
  history: MoveHistoryDisplayed
  duration: number
  dismissible: boolean
  onDismiss: () => void
}

const LiveLogItem: FC<LiveLogItemProps> = ({ history, duration, dismissible, onDismiss }) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const dismiss = useDismiss(onDismiss)
  const liveCss = [itemCss, history.deleting ? deletingCss(duration) : fadeInCss]
  if (!dismissible) return <LogItem history={history} disableCustomCss={!history.liveCss} css={liveCss}/>
  const label = t('log.dismiss', { defaultValue: 'Hide this message' })
  // The whole entry sends itself away, the cross is there to tell it. Its click goes up to the entry
  return (
    <div css={[liveCss, dismissCss]} {...dismiss}>
      <div css={dismissibleCss}>
        <LogItem history={history} disableCustomCss={!history.liveCss} css={entryCss}/>
        <button css={[buttonResetCss, crossCss, theme.journal?.dismissButton]} aria-label={label} title={label}>
          <FontAwesomeIcon icon={faXmark}/>
        </button>
      </div>
    </div>
  )
}

const dismissibleCss = css`
  display: flex;
  align-items: center;
  gap: 0.35em;
`

const entryCss = css`
  flex: 1;
  min-width: 0;
`

const crossCss = css`
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.7em;
  height: 1.7em;
  border-radius: 50%;
  background: var(--gp-primary);
  color: white;
  box-shadow: 0 0.1em 0.3em #0009;

  *:hover > &, &:focus-visible {
    background: var(--gp-primary-hover);
  }
`

const scrollContentCss = css`
  position: relative;
  font-size: 2em;

  > &:not(button) {
    pointer-events: none;
  }
`

const historyButtonCss = [linkButtonCss, css`
  color: inherit;
  background-color: transparent;
  font-style: italic;
`]

const itemCss = css`
  display: grid;
  grid-template-rows: 1fr;
  pointer-events: none;

  > div {
    overflow: hidden;
  }
`

const deletingAnimation = keyframes`
  50% {
    font-size: 1em;
    opacity: 0;
    grid-template-rows: 1fr;
  }
  100% {
    font-size: 0;
    opacity: 0;
    grid-template-rows: 0fr;
  }
`

const fadeInAnimation = keyframes`
  from {
    opacity: 0;
  }
`

const deletingCss = (duration: number) => css`
  animation: ${deletingAnimation} ${getFadeOutDuration(duration) - 0.05}s forwards;
`

const fadeInCss = css`
  animation: ${fadeInAnimation} 1000ms;
`
