import { css, useTheme } from '@emotion/react'
import { faFlag } from '@fortawesome/free-regular-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { claimVictory, GameMode, useGameDispatch, useGameSelector } from '@gamepark/react-client'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useGiveUp, useKeyDown } from '../../../hooks'
import { Dialog } from '../../dialogs'
import { menuButtonCss, menuDialogCss, paletteDangerButtonCss, paletteMenuButtonCss } from '../menuCss'

export const GiveUpButton = () => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const dispatch = useGameDispatch()
  const [giveUp] = useGiveUp()
  const [displayPopup, setDisplayPopup] = useState(false)
  const onGiveUp = () => {
    giveUp()
    setDisplayPopup(false)
  }
  const gameMode = useGameSelector((state) => state.gameMode)
  const playerIsLast = useGameSelector((state) =>
    state.playerId !== undefined && state.players.length > 1
    && state.players.every(player => player.quit || player.id === state.playerId)
  )
  useEffect(() => {
    if (playerIsLast) setDisplayPopup(true)
  }, [playerIsLast])

  useKeyDown('Escape', () => setDisplayPopup(false))

  const onClaimVictory = () => {
    dispatch(claimVictory())
    setDisplayPopup(false)
  }

  const [displayedLongEnough, setDisplayedLongEnough] = useState(false)
  useEffect(() => {
    if (!displayPopup) {
      setDisplayedLongEnough(false)
    } else {
      const timeout = setTimeout(() => setDisplayedLongEnough(true), 200)
      return () => clearTimeout(timeout)
    }
  }, [displayPopup])

  const themedButtonCss = [menuButtonCss, paletteMenuButtonCss, theme.menu?.button, theme.dialog.buttons]
  const dangerButtonCss = [menuButtonCss, paletteMenuButtonCss, paletteDangerButtonCss, theme.dialog.buttons, theme.dialog.dangerButtons]

  return (
    <>
      <button css={dangerButtonCss} onClick={() => setDisplayPopup(true)}>
        <FontAwesomeIcon icon={faFlag}/>
        {t('giveup')}
      </button>
      <Dialog open={displayPopup} css={[menuDialogCss, css`max-width: 90dvw;`, theme.dialog.message]} onBackdropClick={() => setDisplayPopup(false)}>
        {playerIsLast ? <>
          <h2 css={theme.dialog.title}>{t('giveup.last')}</h2>
          {gameMode === GameMode.TOURNAMENT ? <>
            <p css={theme.dialog.text}>{t('giveup.last.choice.tournament')}</p>
            <button css={[...themedButtonCss, inDialogButton]} onClick={onClaimVictory} disabled={!displayedLongEnough}>
              {t('giveup.last.claim')}
            </button>
          </> : <>
            <p css={theme.dialog.text}>{t('giveup.last.choice')}</p>
            {gameMode === GameMode.COMPETITIVE &&
              <p css={theme.dialog.text}>{t('giveup.last.choice.competitive')}</p>
            }
            <div css={buttonLineCss}>
              <button css={[...dangerButtonCss, inDialogButton]} onClick={onGiveUp} disabled={!displayedLongEnough}>
                {t('giveup.last.cancel')}
              </button>
              <button css={[...themedButtonCss, inDialogButton]} onClick={() => setDisplayPopup(false)} disabled={!displayedLongEnough}>
                {t('giveup.last.continue')}
              </button>
              <button css={[...themedButtonCss, inDialogButton]} onClick={onClaimVictory} disabled={!displayedLongEnough}>
                {t('giveup.last.claim')}
              </button>
            </div>
          </>
          }
        </> : <>
          <h2 css={theme.dialog.title}>{t('giveup.title')}</h2>
          {gameMode === GameMode.SOLO ?
            // Alone, no robot takes over: the game is cancelled
            <p css={theme.dialog.text}>{t('giveup.solo')}</p>
            : <>
              <p css={theme.dialog.text}>{t('giveup.robot')}</p>
              <p css={theme.dialog.text}>{gameMode === GameMode.FRIENDLY ? t('giveup.friendly') : t('giveup.competitive')} </p>
              <p css={theme.dialog.text}>{gameMode === GameMode.TOURNAMENT && t('giveup.tournament')}</p>
            </>
          }
          <div css={buttonLineCss}>
            <button css={[...themedButtonCss, inDialogButton]} onClick={() => setDisplayPopup(false)} disabled={!displayedLongEnough}>{t('Cancel')}</button>
            <button css={[...dangerButtonCss, inDialogButton]} onClick={onGiveUp} disabled={!displayedLongEnough}>
              <FontAwesomeIcon icon={faFlag}/>
              {t('giveup')}
            </button>
          </div>
        </>}
      </Dialog>
    </>
  )
}

const buttonLineCss = css`
  margin-top: 1em;
  display: flex;
  justify-content: space-between;
`

const inDialogButton = css`
  margin: 0;
`
