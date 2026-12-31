import { css, useTheme } from '@emotion/react'
import { faClock } from '@fortawesome/free-solid-svg-icons/faClock'
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog } from '../../dialogs'
import { Avatar } from '../../Avatar'
import { useKeyDown, usePlayerName, usePlayers } from '../../../hooks'
import { useIsPortrait } from '../../../hooks/useScreen'
import { menuButtonCss, menuDialogCss, paletteMenuButtonCss } from '../menuCss'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import utc from 'dayjs/plugin/utc'

dayjs.extend(duration)
dayjs.extend(utc)

export const TimeStatsButton = () => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const [displayPopup, setDisplayPopup] = useState(false)
  const players = usePlayers()
  const isPortrait = useIsPortrait()
  const CloseButton = theme.dialog.closeButton
  useKeyDown('Escape', () => setDisplayPopup(false))

  // Hide the button entirely when no player has a timer attached
  // (e.g. local play / async game without time tracking).
  const hasTimers = players.some(p => p.time !== undefined)
  if (!hasTimers) return null

  return (
    <>
      <button css={[menuButtonCss, paletteMenuButtonCss, theme.menu?.button]} onClick={() => setDisplayPopup(true)}>
        <FontAwesomeIcon icon={faClock}/>
        {t('time.button')}
      </button>
      <Dialog open={displayPopup} css={[menuDialogCss, theme.dialog.message, theme.timeStats?.container]} onBackdropClick={() => setDisplayPopup(false)}>
        {CloseButton ? <CloseButton onClick={() => setDisplayPopup(false)}/> : <FontAwesomeIcon icon={faXmark} css={closeIcon} onClick={() => setDisplayPopup(false)}/>}
        <h2 css={[titleCss, theme.dialog.title]}>{t('time.title')}</h2>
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
      </Dialog>
    </>
  )
}

const PlayerName = ({ playerId }: { playerId: any }) => {
  const name = usePlayerName(playerId)
  return <>{name}</>
}

const closeIcon = css`
  position: absolute;
  right: 0.8em;
  top: 0.6em;
  font-size: 1.3em;
  cursor: pointer;
`

/** Beside the cross */
const titleCss = css`
  padding-right: 1.5em;
`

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
