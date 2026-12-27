import { css } from '@emotion/react'
import { Location, XYCoordinates } from '@gamepark/rules-api'
import { forwardRef, HTMLAttributes, useMemo } from 'react'
import { backgroundCss, borderRadiusCss, sizeCss, transformCss } from '../../../css'
import { useMaterialContext } from '../../../hooks'
import { layoutTransition } from '../../view/ViewTransition'
import { LocationDescription } from './LocationDescription'

export type LocationDisplayProps<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> = {
  location: Location<P, L>
  description: LocationDescription<P, M, L, R, V>
  canDrop?: boolean
} & HTMLAttributes<HTMLDivElement>

export const LocationDisplay = forwardRef<HTMLDivElement, LocationDisplayProps>((
  { location, description, canDrop = false, ...props }, ref
) => {
  const context = useMaterialContext()
  const locator = context.locators[location.type]
  const locationContext = useMemo(() => ({ ...context, canDrop }), [context, canDrop])

  const { width, height } = description.getLocationSize(location, context)
  const image = description.getImage(location, context)
  const borderRadius = description.getBorderRadius(location.id)
  // What the description says, then what the locator says: the locator places the items the location holds, and
  // an area is not always centred on them. See LocationDescription.positionOnParent.
  const positionOnParent = useMemo(() => locator?.parentItemType !== undefined
    ? description.getPositionOnParent(location, context) ?? locator.getPositionOnParent(location, context)
    : undefined, [description, location, context, locator])

  return (
    <div ref={ref}
         css={[
           absolute,
           positionOnParent && positionOnParentCss(positionOnParent),
           transformCss(...description.getLocationTransform(location, locationContext)),
           sizeCss(width, height), image && backgroundCss(image), borderRadius && borderRadiusCss(borderRadius),
           description.getExtraCss(location, locationContext)
         ]}
         {...props}>
      {description.content && <description.content location={location}/>}
    </div>
  )
})

LocationDisplay.displayName = 'LocationDisplay'

const absolute = css`
  position: absolute;
  /* Only while the view changes, see useViewTransition */
  transition: ${layoutTransition(['transform', 'width', 'height'], '0s')};
`

const positionOnParentCss = ({ x, y }: XYCoordinates) => css`
  left: ${x}%;
  top: ${y}%;
`
