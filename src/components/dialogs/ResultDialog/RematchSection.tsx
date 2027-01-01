import { useTheme } from '@emotion/react'
import { faRepeat } from '@fortawesome/free-solid-svg-icons/faRepeat'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useRematch } from '@gamepark/react-client'
import { FC, ReactNode, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { menuButtonCss, paletteMenuButtonCss } from '../../menus/menuCss'
import { primaryButtonCss } from './primaryButtonCss'
import { RematchDisplay } from './RematchDisplay'

type Props = {
  openDialog: () => void
  /** The other buttons of the result. They step back when the rematch has a button */
  children: (isSecondary: boolean) => ReactNode
}

/** The rematch has a single place with the buttons of the result: a button to offer it, until a player does. Then the offer, over the other buttons */
export const RematchSection: FC<Props> = ({ openDialog, children }) => {
  const { t } = useTranslation('common')
  const theme = useTheme()
  const { game, rematch } = useRematch()
  useEffect(() => {
    if (game?.rematch) openDialog()
  }, [game?.rematch])
  const offer = game?.rematch
  const canOffer = !offer && !!game?.canRematch
  return (
    <>
      {offer && <RematchDisplay rematch={offer}/>}
      {children(!!offer || canOffer)}
      {canOffer &&
        <button css={[menuButtonCss, paletteMenuButtonCss, primaryButtonCss, theme.menu?.button, theme.dialog.buttons]} data-rematch onClick={() => rematch()}>
          <FontAwesomeIcon icon={faRepeat}/>
          {t('rematch.button')}
        </button>
      }
    </>
  )
}
