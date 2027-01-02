import { css, useTheme } from '@emotion/react'
import { subscribeToChannel, trpc, unsubscribeFromChannel, useMe } from '@gamepark/react-client'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { notifyGameChanged, platformGameUrl } from '../../../utilities/platform.util'
import { NavButton } from '../../menus/Menu/NavButton'
import { menuButtonCss, paletteMenuButtonCss } from '../../menus/menuCss'
import { primaryButtonCss } from './primaryButtonCss'

type RematchData = {
  id: string
  startDate?: Date | null
  players: { id: any; name?: string; userId: string; ready: boolean }[]
}

type Props = {
  rematch: RematchData
}

export const RematchDisplay = ({ rematch }: Props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const me = useMe()
  const utils = trpc.useUtils()
  // Also after a failure: the offer shown may be out of date. Awaited, so that the buttons stay disabled until it shows the answer
  const onSettled = () => utils.rematch.canRematch.invalidate()
  const { mutate: acceptRematch, isPending: isAccepting } = trpc.rematch.acceptRematch.useMutation({ onSettled })
  const { mutate: refuseRematch, isPending: isRefusing } = trpc.rematch.refuseRematch.useMutation({ onSettled })
  const isAnswering = isAccepting || isRefusing
  const player = me?.user && rematch.players.find(p => p.userId === me.user.id)
  useEffect(() => {
    const channelName = 'game-state=' + rematch.id
    const channel = subscribeToChannel(channelName)
    const onGameStarted = () => {
      if (player) {
        notifyGameChanged(rematch.id)
        window.location.href = getGameLocation(rematch)
      }
    }
    channel.bind('game-started', onGameStarted)
    return () => {
      channel.unbind('game-started', onGameStarted)
      unsubscribeFromChannel(channelName)
    }
  }, [])
  const isAsked = !!player && !player.ready
  // Also once accepted, to change one's mind until the game starts. Not for the player who offers the rematch
  const canDecline = !!player && player !== rematch.players[0] && !rematch.startDate
  return (
    <div css={offerCss} data-rematch>
      <strong>{
        me?.user.id === rematch.players[0].userId ?
          t('rematch.mine') :
          rematch.startDate ?
            t('rematch.offered', { player: rematch.players[0].name }) :
            player?.ready ?
              t('rematch.accepted', 'Rematch accepted, waiting for the game to start') :
              t('rematch.offer', { player: rematch.players[0].name })
      }</strong>
      <div css={answersCss}>
        {canDecline &&
          <button css={[menuButtonCss, paletteMenuButtonCss, theme.menu?.button, theme.dialog.buttons, theme.dialog.secondaryButtons]} disabled={isAnswering}
                  onClick={() => refuseRematch(rematch.id)}>
            {t('rematch.decline')}
          </button>
        }
        {isAsked ?
          <button css={[menuButtonCss, paletteMenuButtonCss, primaryButtonCss, theme.menu?.button, theme.dialog.buttons]} disabled={isAnswering}
                  onClick={() => acceptRematch(rematch.id)}>
            {t('rematch.accept')}
          </button>
          :
          <NavButton css={[primaryButtonCss, theme.dialog.buttons]} url={platformGameUrl(rematch.id, new URLSearchParams(window.location.search).get('locale') || 'en')}>
            {t('rematch.go')}
          </NavButton>
        }
      </div>
    </div>
  )
}

/** A line of its own over the other buttons */
const offerCss = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.5em 1em;
`

const answersCss = css`
  display: flex;
  gap: 1em;

  /* Stronger than the margin a theme gives to the last button of the menu: it would make the buttons uneven */
  &&& > * {
    margin: 0;
  }
`

const getGameLocation = (rematch: RematchData) => {
  const url = new URL(window.location.href)
  url.searchParams.set('game', rematch.id)
  return url.toString()
}