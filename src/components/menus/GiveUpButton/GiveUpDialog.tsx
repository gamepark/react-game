import { useTheme } from '@emotion/react'
import { faFlag } from '@fortawesome/free-regular-svg-icons'
import { claimVictory, GameMode, useGameDispatch, useGameSelector } from '@gamepark/react-client'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useGiveUp, useKeyDown } from '../../../hooks'
import { DialogProps, MessageDialog, MessageDialogButton } from '../../dialogs'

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

  const disabled = !displayedLongEnough
  if (playerIsLast) {
    const claim: MessageDialogButton = { label: t('giveup.last.claim'), onClick: onClaimVictory, disabled }
    const isTournament = gameMode === GameMode.TOURNAMENT
    return (
      <MessageDialog open={open} onBackdropClick={onClose} title={t('giveup.last')} buttons={isTournament ? [claim] : [
        { label: t('giveup.last.cancel'), kind: 'danger', onClick: onGiveUp, disabled },
        { label: t('giveup.last.continue'), kind: 'secondary', onClick: onClose, disabled },
        claim
      ]}>
        <p css={theme.dialog.text}>{t(isTournament ? 'giveup.last.choice.tournament' : 'giveup.last.choice')}</p>
        {gameMode === GameMode.COMPETITIVE && <p css={theme.dialog.text}>{t('giveup.last.choice.competitive')}</p>}
      </MessageDialog>
    )
  }
  return (
    <MessageDialog open={open} onBackdropClick={onClose} title={t('giveup.title')} buttons={[
      { label: t('Cancel'), kind: 'secondary', onClick: onClose, disabled },
      { label: t('giveup'), icon: faFlag, kind: 'danger', onClick: onGiveUp, disabled }
    ]}>
      {gameMode === GameMode.SOLO ?
        // Alone, no robot takes over: the game is cancelled
        <p css={theme.dialog.text}>{t('giveup.solo')}</p>
        : <>
          <p css={theme.dialog.text}>{t('giveup.robot')}</p>
          <p css={theme.dialog.text}>{gameMode === GameMode.FRIENDLY ? t('giveup.friendly') : t('giveup.competitive')}</p>
          {gameMode === GameMode.TOURNAMENT && <p css={theme.dialog.text}>{t('giveup.tournament')}</p>}
        </>
      }
    </MessageDialog>
  )
}
