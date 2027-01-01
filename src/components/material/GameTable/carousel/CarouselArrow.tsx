import { css } from '@emotion/react'
import { faChevronLeft } from '@fortawesome/free-solid-svg-icons/faChevronLeft'
import { faChevronRight } from '@fortawesome/free-solid-svg-icons/faChevronRight'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { FC } from 'react'
import { useTranslation } from 'react-i18next'
import { CarouselArrowProps } from '../../../../locators'
import { ThemeButton } from '../../../buttons'

/** The width of an arrow that says how many items are hidden, for a height of 1 */
export const countArrowWidth = 1.5

/** The size of its letters is the height of the button */
export const CarouselArrow: FC<CarouselArrowProps & { showHiddenCount: boolean }> = ({ side, hidden, showPage, showHiddenCount }) => {
  const { t } = useTranslation('common')
  const isLeft = side === 'left'
  const direction = isLeft ? t('Previous') : t('Next')
  const label = showHiddenCount ? `${direction} (${hidden})` : direction
  return (
    <ThemeButton css={[arrowButtonCss, showHiddenCount && countButtonCss]} onClick={showPage} aria-label={label} title={label}>
      <FontAwesomeIcon icon={isLeft ? faChevronLeft : faChevronRight} css={iconCss}/>
      {showHiddenCount && <span css={countCss} style={{ order: isLeft ? 1 : -1 }}>{hidden}</span>}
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

const countButtonCss = css`
  width: ${countArrowWidth}em;
  border-radius: 0.5em;
`

const countCss = css`
  margin: 0 0.25em;
  font-size: 0.55em;
  line-height: 1;
`

const iconCss = css`
  font-size: 0.5em;
`
