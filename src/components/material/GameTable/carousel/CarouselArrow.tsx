import { css } from '@emotion/react'
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons/faChevronLeft'
import { faChevronRight } from '@fortawesome/free-solid-svg-icons/faChevronRight'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CarouselArrowProps } from '../../../../locators'
import { ThemeButton } from '../../../buttons'

/** The size of its letters is the size of the button */
export const CarouselArrow: FC<CarouselArrowProps> = ({ side, showPage }) => {
  const { t } = useTranslation('common')
  const isLeft = side === 'left'
  const label = isLeft ? t('Previous') : t('Next')
  return (
    <ThemeButton css={arrowButtonCss} onClick={showPage} aria-label={label} title={label}>
      <FontAwesomeIcon icon={isLeft ? faChevronLeft : faChevronRight} css={iconCss}/>
    </ThemeButton>
  )
}

const arrowButtonCss = css`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1em;
  height: 1em;
  min-width: 0;
  padding: 0;
  border-radius: 50%;
  font-size: 1em;

  /* A finger needs more */
  &::after {
    content: '';
    position: absolute;
    inset: -0.4em -0.15em;
  }
`

const iconCss = css`
  font-size: 0.5em;
`
