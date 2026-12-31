import { css, useTheme } from '@emotion/react'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import utc from 'dayjs/plugin/utc'
import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { useKeyDown, usePlayerName, usePlayers } from '../../../hooks'
import { useIsPortrait } from '../../../hooks/useScreen'
import { Avatar } from '../../Avatar'
import { DialogProps, MessageDialog } from '../../dialogs'

dayjs.extend(duration)
dayjs.extend(utc)

type Props = Pick<DialogProps, 'open'> & { onClose: () => void }

export const TimeStatsDialog = ({ open, onClose }: Props) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const players = usePlayers()
  const isPortrait = useIsPortrait()
  useKeyDown('Escape', onClose)

  return (
    <MessageDialog open={open} css={theme.timeStats?.container} onBackdropClick={onClose} close={onClose} title={t('time.title')}>
      <div css={[gridCss(players.length), isPortrait && portraitGridCss]}>
        <div/>
        <div css={[borderTopCss, thinkBgCss]}>{t('time.think.total')}</div>
        <div css={[borderTopCss, waitBgCss]}>{t('time.wait.total')}</div>
        <div css={[borderTopCss, thinkBgCss]}>{t('time.think.max')}</div>
        <div css={[borderTopCss, waitBgCss]}>{t('time.wait.max')}</div>
        <div css={[borderTopCss, thinkBgCss]}>{t('time.awaited')}</div>
        {players.map((player, index) =>
          <Fragment key={index}>
            <div key={index} css={[relative, borderLeftCss]}>
              <Avatar playerId={player.id} css={[avatarCss, isPortrait && portraitAvatarCss]}/>
              <span><PlayerName playerId={player.id}/></span>
            </div>
            <div css={[borderLeftCss, borderTopCss, thinkBgCss]}>
              {humanize(player.time?.cumulatedPlayTime)}
            </div>
            <div css={[borderLeftCss, borderTopCss, waitBgCss]}>
              {humanize(player.time?.cumulatedDownTime)}
            </div>
            <div css={[borderLeftCss, borderTopCss, thinkBgCss]}>
              {humanize(player.time?.highestPlayTime)}
            </div>
            <div css={[borderLeftCss, borderTopCss, waitBgCss]}>
              {humanize(player.time?.highestDownTime)}
            </div>
            <div css={[borderLeftCss, borderTopCss, thinkBgCss]}>
              {humanize(player.time?.weightedWaitForMeTime)}
            </div>
          </Fragment>
        )}
      </div>
    </MessageDialog>
  )
}

const PlayerName = ({ playerId }: { playerId: any }) => {
  const name = usePlayerName(playerId)
  return <>{name}</>
}

const gridCss = (players: number) => css`
  display: grid;
  grid-auto-flow: column;
  grid-template-columns: auto repeat(${players}, 1fr);
  grid-template-rows: repeat(6, auto);

  > div {
    padding: 1em;
  }
`

/** The width of a phone is shared between the players. With too many of them, the table slides */
const portraitGridCss = css`
  max-height: 75vh;
  max-height: 75dvh;
  overflow: auto;
  grid-template-columns: minmax(5.5em, 2fr);
  grid-auto-columns: minmax(2.9em, 1fr);
  font-size: 0.75em;

  > div {
    padding: 0.8em 0.3em;
    overflow-wrap: anywhere;
  }
`

const avatarCss = css`
  position: relative;
  width: 3em;
  height: 3em;
  margin-bottom: 0.5em;
`

const portraitAvatarCss = css`
  width: 2.5em;
  height: 2.5em;
`

const relative = css`
  position: relative;
`

const borderLeftCss = css`
  border-left: 0.2em solid var(--gp-primary);
`

const borderTopCss = css`
  border-top: 0.2em solid var(--gp-primary);
`

const thinkBgCss = css`
  background-color: var(--gp-timestats-think-bg);
`

const waitBgCss = css`
  background-color: var(--gp-timestats-wait-bg);
`

const oneDay = dayjs.duration(1, 'day')
const oneHour = dayjs.duration(1, 'hour')

const humanize = (duration?: number) => {
  if (duration === undefined) return '-'
  if (duration >= oneDay.asMilliseconds()) {
    return dayjs.duration(duration).humanize()
  } else if (duration >= oneHour.asMilliseconds()) {
    return dayjs.utc(duration).format('HH:mm:ss')
  } else {
    return dayjs.utc(duration).format('mm:ss')
  }
}
