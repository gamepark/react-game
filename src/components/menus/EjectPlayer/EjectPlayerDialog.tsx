import { useTheme } from '@emotion/react'
import { faUserSlash } from '@fortawesome/free-solid-svg-icons/faUserSlash'
import { ejectPlayer, useGameDispatch, useGameSelector } from '@gamepark/react-client'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import relativeTime from 'dayjs/plugin/relativeTime'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useKeyDown, useOpponentWithMaxTime, usePlayerName } from '../../../hooks'
import { DialogProps, MessageDialog, MessageDialogButton } from '../../dialogs'

dayjs.extend(duration)
dayjs.extend(relativeTime)

export const EjectPlayerDialog = ({ close, ...props }: Omit<DialogProps, 'title'> & { close: () => void }) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const maxExceedTime = useGameSelector((state) => state.options?.maxExceedTime ?? 60000)
  const opponentWithNegativeTime = useOpponentWithMaxTime(0)
  const opponentThatCanBeEjected = useOpponentWithMaxTime()
  const dispatch = useGameDispatch()
  const opponentName = usePlayerName(opponentWithNegativeTime?.id)
  useEffect(() => {
    if (!opponentWithNegativeTime) {
      close()
    }
  }, [opponentWithNegativeTime])
  useKeyDown('Escape', close)

  if (!opponentWithNegativeTime) return null
  const buttons: MessageDialogButton[] = [{ label: t('Close'), kind: 'secondary', onClick: close }]
  if (opponentThatCanBeEjected) {
    buttons.push({
      label: t('Eject {player}', { player: opponentName }), icon: faUserSlash, kind: 'danger',
      onClick: () => dispatch(ejectPlayer(opponentThatCanBeEjected.id))
    })
  }
  return (
    <MessageDialog onBackdropClick={close} title={t('eject.dialog.p1', { player: opponentName })} buttons={buttons} {...props}>
      <p css={theme.dialog.text}>
        {opponentThatCanBeEjected ? t('eject.dialog.p3') : t('eject.dialog.p2', { duration: dayjs.duration(maxExceedTime).humanize() })}
      </p>
    </MessageDialog>
  )
}
