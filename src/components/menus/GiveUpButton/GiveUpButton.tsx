import { useTheme } from '@emotion/react'
import { faFlag } from '@fortawesome/free-regular-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { menuButtonCss, paletteDangerButtonCss, paletteMenuButtonCss } from '../menuCss'
import { GiveUpDialog, usePlayerIsLast } from './GiveUpDialog'

export const GiveUpButton = () => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const [displayPopup, setDisplayPopup] = useState(false)
  const playerIsLast = usePlayerIsLast()
  useEffect(() => {
    if (playerIsLast) setDisplayPopup(true)
  }, [playerIsLast])

  return (
    <>
      <button css={[menuButtonCss, paletteMenuButtonCss, paletteDangerButtonCss, theme.menu?.button ?? theme.dialog.buttons, theme.dialog.dangerButtons]}
              onClick={() => setDisplayPopup(true)}>
        <FontAwesomeIcon icon={faFlag}/>
        {t('giveup')}
      </button>
      <GiveUpDialog open={displayPopup} onClose={() => setDisplayPopup(false)}/>
    </>
  )
}
