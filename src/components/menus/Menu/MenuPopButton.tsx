import { css } from '@emotion/react'
import { HTMLAttributes, useEffect, useState } from 'react'
import { useIsPortrait } from '../../../hooks/useScreen'
import { menuFloatingButtonCss } from '../menuCss'

type Props = {
  pop?: boolean
  popPosition?: number
} & HTMLAttributes<HTMLButtonElement>

export const MenuPopButton = ({ pop, popPosition = 1, ...props }: Props) => {
  const isPortrait = useIsPortrait()
  const [doPop, setDoPop] = useState<boolean>()
  useEffect(() => {
    if (!pop || doPop === undefined) {
      const timeout = setTimeout(() => setDoPop(pop), 200)
      return () => clearTimeout(timeout)
    } else {
      setDoPop(pop)
    }
  }, [pop])
  return <button css={[style, doPop && (isPortrait && popPosition > 1 ? popUnderStyle(popPosition - 1) : popStyle(popPosition))]} disabled={!pop} {...props}/>
}

const style = css`
  ${menuFloatingButtonCss};
  height: 2.25em;
  width: 2.5em;
  padding: 0 0.25em 0 0;
  transition: transform 0.3s;
  will-change: transform;
`

const popStyle = (position: number) => css`
  transform: translateX(${-2.25 * position}em);
`

/** A vertical screen has room for one button beside the menu: the others go under it */
const popUnderStyle = (position: number) => css`
  transform: translateY(${2.5 * position}em);
`
