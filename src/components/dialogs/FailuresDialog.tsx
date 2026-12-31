import { css, useTheme } from '@emotion/react'
import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons/faTriangleExclamation'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { clearFailures, Failure, PLATFORM_URI, useGameDispatch, useGameSelector } from '@gamepark/react-client'
import { TFunction } from 'i18next'
import { useContext, useEffect, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useKeyDown } from '../../hooks'
import { gameContext } from '../GameProvider'
import { NavButton } from '../menus/Menu/NavButton'
import { menuButtonCss, menuDialogCss, paletteMenuButtonCss } from '../menus/menuCss'
import { Dialog, DialogProps } from './Dialog'

const query = new URLSearchParams(window.location.search)
const locale = query.get('locale') || 'en'

export const FailuresDialog = (props: Omit<DialogProps, 'open'>) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const { game } = useContext(gameContext)
  const failures = useGameSelector((state) => state.failures)
  const dispatch = useGameDispatch()
  const [displayedFailure, setDisplayedFailure] = useState('')
  useEffect(() => {
    if (failures.length) {
      setDisplayedFailure(failures[0])
    } else {
      const timeout = setTimeout(() => setDisplayedFailure(''), 500)
      return () => clearTimeout(timeout)
    }
  }, [failures])
  const description = failuresDescription[displayedFailure] ?? fallbackDescription(displayedFailure)
  const terminal = isTerminalFailure(displayedFailure)
  const close = terminal ? undefined : () => dispatch(clearFailures())
  useKeyDown('Escape', () => failures.length > 0 && close?.())
  const themedButtonCss = [menuButtonCss, paletteMenuButtonCss, theme.menu?.button, theme.dialog.buttons]
  return (
    <Dialog open={failures.length > 0} css={[menuDialogCss, theme.dialog.message]}
            backdropCss={terminal && aboveLoadingScreenCss}
            onBackdropClick={close} {...props}>
      <h2 css={[titleCss, theme.dialog.title]}>
        <FontAwesomeIcon icon={faTriangleExclamation} css={!theme.dialog.title && iconCss}/>
        {description.title(t)}
      </h2>
      <p css={theme.dialog.text}>{description.text(t)}</p>
      {terminal ? (
        <NavButton css={theme.dialog.buttons} url={`${PLATFORM_URI}/${locale}/board-games/${game}`}>{t('Back to Game Park')}</NavButton>
      ) : (
        <>
          {displayedFailure === Failure.MOVE_FORBIDDEN && <p css={theme.dialog.text}>
            <Trans ns="common" i18nKey="failure.dialog.play2"
                   components={[<button css={[...themedButtonCss, refreshButton]} onClick={() => window.location.reload()}/>]}/>
          </p>}
          <button css={[...themedButtonCss, inDialogButton]} onClick={() => dispatch(clearFailures())}>{t('OK')}</button>
        </>
      )}
    </Dialog>
  )
}

function isTerminalFailure(failure: string): boolean {
  return failure === Failure.GAME_NOT_FOUND || failure === Failure.GAME_LOAD_ERROR
}

const failuresDescription: Record<string, { title: (t: TFunction) => string, text: (t: TFunction) => string }> = {
  [Failure.NETWORK]: {
    title: (t) => t('Whoops...'),
    text: (t) => t('failure.dialog.network')
  },
  [Failure.MOVE_FORBIDDEN]: {
    title: (t) => t('Move unauthorized!'),
    text: (t) => t('failure.dialog.play')
  },
  [Failure.UNDO_FORBIDDEN]: {
    title: (t) => t('Too late!'),
    text: (t) => t('failure.dialog.undo')
  },
  [Failure.TIME_UP]: {
    title: (t) => t('Too late!'),
    text: (t) => t('failure.dialog.time-up', { defaultValue: 'The time was up: your move could not be played.' })
  },
  [Failure.EJECT_IMPOSSIBLE]: {
    title: (t) => t('Too late!'),
    text: (t) => t('failure.dialog.eject')
  },
  [Failure.TUTORIAL_MOVE_EXPECTED]: {
    title: (t) => t('Move not expected in the tutorial'),
    text: (t) => t('failure.dialog.tutorial')
  },
  [Failure.GAME_NOT_FOUND]: {
    title: (t) => t('error.game-not-found.title'),
    text: (t) => t('error.game-not-found.hint')
  },
  [Failure.GAME_LOAD_ERROR]: {
    title: (t) => t('error.game-load.title'),
    text: (t) => t('error.game-load.hint')
  }
}

const fallbackDescription = (failure: string) => ({
  title: (t: TFunction) => t('Unknown error:'),
  text: () => failure
})

const aboveLoadingScreenCss = css`
  z-index: 1600;
`

const titleCss = css`
  display: flex;
  align-items: center;
  gap: 0.4em;
`

/** With its own title, a game chooses the color of the icon too */
const iconCss = css`
  color: var(--gp-primary);
`

/** In the middle of a sentence: when it wraps, the button does not touch the line above */
const refreshButton = css`
  display: inline-block;
  margin: 0.25em 0;
`

const inDialogButton = css`
  margin: 0 0 0 auto;
  font-size: 1.125em;
`
