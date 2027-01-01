import { css } from '@emotion/react'
import { palettePrimaryButtonCss } from '../../menus/menuCss'

/** The button that stands out, when the game has no style for it */
export const primaryButtonCss = css`
  ${palettePrimaryButtonCss};
  border-color: transparent;
  color: var(--gp-surface);
`
