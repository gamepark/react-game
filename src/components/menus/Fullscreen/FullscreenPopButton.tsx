import { css, useTheme } from '@emotion/react'
import { faCompress } from '@fortawesome/free-solid-svg-icons/faCompress'
import { faExpand } from '@fortawesome/free-solid-svg-icons/faExpand'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { useFullscreen } from '../../../hooks'
import { palettePopButtonCss } from '../menuCss'
import { MenuPopButton } from '../Menu/MenuPopButton'
import { useFullscreenPop } from './useFullscreenPop'

export const FullscreenPopButton = () => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const pop = useFullscreenPop()

  const { fullscreen, toggleFullscreen } = useFullscreen()

  return (
    <MenuPopButton pop={pop} onClick={toggleFullscreen} css={[style, palettePopButtonCss, theme.menu?.popButton]} title={fullscreen ? t('Leave full screen')! : t('Go to full screen')!}>
      <FontAwesomeIcon icon={fullscreen ? faCompress : faExpand}/>
    </MenuPopButton>
  )
}

const style = css`
  background: white;
  color: #28b8ce;

  &:focus, &:hover {
    background: #f0fbfc;
  }

  &:active {
    background: #dbf5f8;
  }
`
