import { css, useTheme } from '@emotion/react'
import { faExpand } from '@fortawesome/free-solid-svg-icons/faExpand'
import fscreen from 'fscreen'
import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DialogProps, MessageDialog, MessageDialogButton } from '../../dialogs'
import { gameContext } from '../../GameProvider'
import { getGameOrientation } from '../../GameProvider/screen/screen'
import { useFullscreen, useKeyDown } from '../../../hooks'

export const FullscreenDialog = (props: Omit<DialogProps, 'open' | 'title'>) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const { fullscreen, toggleFullscreen } = useFullscreen()
  const [open, setOpen] = useState(true)
  useKeyDown('Escape', () => setOpen(false))
  const isLandscapeGame = getGameOrientation(useContext(gameContext)) === 'landscape'
  // Only a landscape game needs the player to turn their phone
  if (!isLandscapeGame) return null
  const canGoFullscreen = fscreen.fullscreenEnabled && !fullscreen
  const buttons: MessageDialogButton[] = [{ label: t('Close'), kind: 'secondary', onClick: () => setOpen(false) }]
  if (canGoFullscreen) buttons.push({ label: t('Go to full screen'), icon: faExpand, onClick: () => toggleFullscreen() })
  return (
    <MessageDialog open={open} backdropCss={backdropCss} title={t('Flip your screen')} buttons={buttons} {...props}>
      <p css={theme.dialog.text}>{t('fs.dialog.p1')}</p>
      {canGoFullscreen && <p css={theme.dialog.text}>{t('fs.dialog.p2')}</p>}
    </MessageDialog>
  )
}

const backdropCss = css`
  @media (min-aspect-ratio: 1/1) {
    display: none;
  }
`
