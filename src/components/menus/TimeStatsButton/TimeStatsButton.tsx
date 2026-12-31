import { useTheme } from '@emotion/react'
import { faClock } from '@fortawesome/free-solid-svg-icons/faClock'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePlayers } from '../../../hooks'
import { menuButtonCss, paletteMenuButtonCss } from '../menuCss'
import { TimeStatsDialog } from './TimeStatsDialog'

export const TimeStatsButton = () => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const [displayPopup, setDisplayPopup] = useState(false)
  const players = usePlayers()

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
      <TimeStatsDialog open={displayPopup} onClose={() => setDisplayPopup(false)}/>
    </>
  )
}
