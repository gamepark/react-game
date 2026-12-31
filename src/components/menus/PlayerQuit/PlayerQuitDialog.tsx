import { useTheme } from '@emotion/react'
import { Player, PlayerQuitReason, useMe } from '@gamepark/react-client'
import { useTranslation } from 'react-i18next'
import { useKeyDown, usePlayerName } from '../../../hooks'
import { DialogProps, MessageDialog } from '../../dialogs'

type Props = Pick<DialogProps, 'open'> & { player: Player, onClose: () => void }

/** Tells that a player left the game, or was ejected from it */
export const PlayerQuitDialog = ({ player, open, onClose }: Props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const me = useMe()
  const playerName = usePlayerName(player.id)
  useKeyDown('Escape', onClose)
  return <MessageDialog open={open} buttons={[{ label: t('OK'), onClick: onClose }]}>
    <p css={theme.dialog.text}>{player.userId === me?.user.id ? (
      player.quitReason === PlayerQuitReason.Ejected ?
        t('quit.you.ejected')
        : t('quit.you')
    ) : (
      player.quitReason === PlayerQuitReason.Ejected ?
        t('quit.player.ejected', { player: playerName })
        : t('quit.player', { player: playerName })
    )
    }</p>
  </MessageDialog>
}
