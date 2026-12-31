import { css, useTheme } from '@emotion/react'
import { faFlag } from '@fortawesome/free-regular-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { claimVictory, GameMode, useGameDispatch, useGameSelector } from '@gamepark/react-client'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useGiveUp, useKeyDown } from '../../../hooks'
import { Dialog, DialogProps } from '../../dialogs'
import { menuButtonCss, menuDialogCss, paletteDangerButtonCss, paletteMenuButtonCss } from '../menuCss'

/** Every other player has quit: the player may go on, give up or claim the victory */
export const usePlayerIsLast = () => useGameSelector((state) =>
  state.playerId !== undefined && state.players.length > 1
  && state.players.every(player => player.quit || player.id === state.playerId)
)

type Props = Pick<DialogProps, 'open'> & { onClose: () => void }

export const GiveUpDialog = ({ open, onClose }: Props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const dispatch = useGameDispatch()
  const [giveUp] = useGiveUp()
  const gameMode = useGameSelector((state) => state.gameMode)
  const playerIsLast = usePlayerIsLast()
  useKeyDown('Escape', onClose)

  const onGiveUp = () => {
    giveUp()
    onClose()
  }
  const onClaimVictory = () => {
    dispatch(claimVictory())
    onClose()
  }

  const [displayedLongEnough, setDisplayedLongEnough] = useState(false)
  useEffect(() => {
    if (!open) {
      setDisplayedLongEnough(false)
    } else {
      const timeout = setTimeout(() => setDisplayedLongEnough(true), 200)
      return () => clearTimeout(timeout)
    }
  }, [open])

  const themedButtonCss = [menuButtonCss, paletteMenuButtonCss, theme.menu?.button, theme.dialog.buttons]
  const dangerButtonCss = [menuButtonCss, paletteMenuButtonCss, paletteDangerButtonCss, theme.dialog.buttons, theme.dialog.dangerButtons]

  return (
    <Dialog open={open} css={[menuDialogCss, css`max-width: 90dvw;`, theme.dialog.message]} onBackdropClick={onClose}>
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
            <button css={[...themedButtonCss, inDialogButton]} onClick={onClose} disabled={!displayedLongEnough}>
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
          <button css={[...themedButtonCss, inDialogButton]} onClick={onClose} disabled={!displayedLongEnough}>{t('Cancel')}</button>
          <button css={[...dangerButtonCss, inDialogButton]} onClick={onGiveUp} disabled={!displayedLongEnough}>
            <FontAwesomeIcon icon={faFlag}/>
            {t('giveup')}
          </button>
        </div>
      </>}
    </Dialog>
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
