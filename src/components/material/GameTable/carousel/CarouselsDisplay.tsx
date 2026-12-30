import { css } from '@emotion/react'
import { GridBoundaries, isSameLocationArea, Location, MaterialItem } from '@gamepark/rules-api'
import { FC, useLayoutEffect, useRef, useState } from 'react'
import { useMaterialContext } from '../../../../hooks'
import { CarouselLocator, getOriginDeltaPosition, MaterialContext, OriginType } from '../../../../locators'
import { CarouselArrow } from './CarouselArrow'
import { CarouselRow, getPageOffset, getSidePages, limitPage } from './carouselPages'
import { getTable, useCarouselSwipe } from './useCarouselSwipe'

type Size = { width: number, height: number }
type CarouselArea = { location: Location, locator: CarouselLocator, size: Size }

/** The arrows of the {@link CarouselLocator}s, and the page that each one shows */
export const CarouselsDisplay: FC<{ boundaries: GridBoundaries }> = ({ boundaries }) => {
  const context = useMaterialContext()
  return <>
    {getCarouselAreas(context).map((area) =>
      <CarouselDisplay key={area.locator.getCarouselVariable(area.location)} {...area} context={context} boundaries={boundaries}/>)}
  </>
}

/** The areas that have at least an item on the table */
const getCarouselAreas = (context: MaterialContext): CarouselArea[] => {
  const areas: CarouselArea[] = []
  if (!Object.values(context.locators).some((locator) => locator instanceof CarouselLocator)) return areas
  for (const [itemType, items] of Object.entries(context.rules.game.items)) {
    const type = Number(itemType)
    items?.forEach((item: MaterialItem, index) => {
      const locator = context.locators[item.location.type]
      if (!(locator instanceof CarouselLocator) || locator.parentItemType !== undefined || item.quantity === 0) return
      const itemContext = { ...context, type, index, displayIndex: 0 }
      if (locator.hide(item, itemContext) || locator.ignore(item, itemContext)) return
      const { width = 0, height = 0 } = context.material[type]?.getSize(item.id) ?? {}
      const area = areas.find(({ location }) => isSameLocationArea(location, item.location))
      if (area) {
        area.size = { width: Math.max(area.size.width, width), height: Math.max(area.size.height, height) }
      } else {
        const { type, player, id, parent } = item.location
        areas.push({ location: { type, player, id, parent }, locator, size: { width, height } })
      }
    })
  }
  return areas
}

type CarouselDisplayProps = CarouselArea & { context: MaterialContext, boundaries: GridBoundaries }

const CarouselDisplay: FC<CarouselDisplayProps> = ({ location, locator, size, context, boundaries }) => {
  const areaRef = useRef<HTMLDivElement>(null)
  const { x: gap = 0, z: gapZ = 0.05 } = locator.getGap(location, context)
  const row: CarouselRow = { count: locator.countListItems(location, context), visible: Math.max(1, locator.getVisible(location, context)), gap }
  const variable = locator.getCarouselVariable(location)

  // The page asked by the game, until the player chooses another one
  const askedPage = locator.getPage(location, context)
  const [state, setState] = useState<{ asked: number, chosen?: number }>({ asked: askedPage })
  if (state.asked !== askedPage) setState({ asked: askedPage })
  const page = limitPage(row, state.chosen ?? askedPage)
  const showPage = (chosen: number) => setState({ asked: askedPage, chosen })

  const offset = getPageOffset(row, page)
  // Before the browser draws: the first page shown does not slide
  useLayoutEffect(() => {
    getTable(areaRef)?.style.setProperty(variable, `${offset}em`)
  }, [variable, offset])
  useLayoutEffect(() => {
    const table = getTable(areaRef)
    return () => {
      table?.style.removeProperty(variable)
    }
  }, [variable])

  const { xMin, xMax, yMin, yMax } = boundaries
  const tableWidth = xMax - xMin
  const { x = 0, y = 0, z = 0 } = locator.getCoordinates(location, context)
  const origin = locator.getLocationOrigin(location, context)
  // From the top left corner of the table
  const first = x + getOriginDeltaPosition(xMin, xMax, origin.x, OriginType.Min)
  const top = y + getOriginDeltaPosition(yMin, yMax, origin.y, OriginType.Min)
  const last = first + locator.getCurrentMaxGap(location, context).x
  const left = Math.min(first, last) - size.width / 2
  const right = Math.max(first, last) + size.width / 2
  useCarouselSwipe({ areaRef, areaWidth: right - left, row, page, variable, showPage })

  const { arrowSize, Arrow = CarouselArrow } = locator
  const pages = getSidePages(row, page)
  const arrowZ = z + Math.max(0, row.count * gapZ) + arrowLift
  const arrows = [
    { side: 'left' as const, page: pages.left, x: Math.max(left - arrowSize * 0.6, arrowSize * 0.6) },
    { side: 'right' as const, page: pages.right, x: Math.min(right + arrowSize * 0.6, tableWidth - arrowSize * 0.6) }
  ]
  return <>
    <div ref={areaRef} css={areaCss} style={{ left: `${left}em`, top: `${top - size.height / 2}em`, width: `${right - left}em`, height: `${size.height}em` }}/>
    {arrows.map(({ side, page, x }) => page !== undefined &&
      <div key={side} css={arrowCss} style={getArrowStyle(x, top, arrowZ, arrowSize)}>
        <Arrow side={side} page={page} showPage={() => showPage(page)}/>
      </div>
    )}
  </>
}

/** It only gives its place */
const areaCss = css`
  position: absolute;
  pointer-events: none;
`

/** Over the items of the row and what is on them, in em */
const arrowLift = 2

/** In em of the table, but the letters have the size of the arrow */
const getArrowStyle = (x: number, y: number, z: number, size: number) => ({
  left: `${x / size}em`,
  top: `${y / size}em`,
  fontSize: `${size}em`,
  transform: `translate(-50%, -50%) translateZ(${z / size}em)`
})

const arrowCss = css`
  position: absolute;
`
