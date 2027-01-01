import { css } from '@emotion/react'
import { GridBoundaries, isSameLocationArea, Location, MaterialItem } from '@gamepark/rules-api'
import { FC, useLayoutEffect, useRef, useState } from 'react'
import { useMaterialContext } from '../../../../hooks'
import { Carousel, getOriginDeltaPosition, hasCarousel, Locator, MaterialContext, OriginType } from '../../../../locators'
import { layoutDurationVariable } from '../../../view'
import { MaterialFocus, useFocusContext } from '../focus'
import { CarouselArrow, countArrowWidth } from './CarouselArrow'
import { getHiddenCounts, getPageOffset, getPageShowing, getSidePages, limitPage } from './carouselPages'
import { getFocusedPlaces } from './focusedPlaces'
import { getTable, useCarouselSwipe } from './useCarouselSwipe'

type Size = { width: number, height: number }
type ItemsArea = { location: Location, locator: Locator, size: Size }
type CarouselArea = ItemsArea & { carousel: Carousel }

/** The arrows of the carousels, and the page that each one shows */
export const CarouselsDisplay: FC<{ boundaries: GridBoundaries }> = ({ boundaries }) => {
  const context = useMaterialContext()
  return <>
    {getCarouselAreas(context).map((area) =>
      <CarouselDisplay key={area.carousel.cssVariable} {...area} context={context} boundaries={boundaries}/>)}
  </>
}

/** The areas that have too many items to see them all */
const getCarouselAreas = (context: MaterialContext): CarouselArea[] => {
  if (!Object.values(context.locators).some(hasCarousel)) return []
  const areas: ItemsArea[] = []
  for (const [itemType, items] of Object.entries(context.rules.game.items)) {
    const type = Number(itemType)
    items?.forEach((item: MaterialItem, index) => {
      const locator = context.locators[item.location.type]
      if (!hasCarousel(locator) || locator.parentItemType !== undefined || item.quantity === 0) return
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
  return areas.flatMap((area) => {
    const carousel = hasCarousel(area.locator) ? area.locator.getCarousel(area.location, context) : undefined
    return carousel ? { ...area, carousel } : []
  })
}

/**
 * @property asked The page asked by the game
 * @property chosen The page chosen since then, by the player or to show a focus
 * @property focus The last focus whose page was chosen
 * @property isAtOnce The row does not slide to its page: the zoom of the focus measures where its items are
 */
type PageState = { asked: number, chosen?: number, focus?: MaterialFocus, isAtOnce?: boolean }

/** Without the transition of the items */
const moveAtOnce = (table: HTMLElement, move: () => void) => {
  const duration = table.style.getPropertyValue(layoutDurationVariable)
  table.style.setProperty(layoutDurationVariable, '0s')
  move()
  // The browser computes the new places before the transition is back
  table.getBoundingClientRect()
  if (duration) table.style.setProperty(layoutDurationVariable, duration)
  else table.style.removeProperty(layoutDurationVariable)
}

type CarouselDisplayProps = CarouselArea & { context: MaterialContext, boundaries: GridBoundaries }

const CarouselDisplay: FC<CarouselDisplayProps> = ({ location, locator, carousel, size, context, boundaries }) => {
  const areaRef = useRef<HTMLDivElement>(null)
  const { visible, gap, page: askedPage, cssVariable, arrowSize, showHiddenCount, Arrow } = carousel

  // The page asked by the game, until the player chooses another one
  const [state, setState] = useState<PageState>({ asked: askedPage })
  if (state.asked !== askedPage) setState({ asked: askedPage, focus: state.focus })
  const page = limitPage(carousel, state.chosen ?? askedPage)
  const showPage = (chosen: number) => setState({ asked: askedPage, chosen, focus })

  // What a focus shows must be seen. Then the player can still choose another page
  const { focus } = useFocusContext()
  if (state.focus !== focus) {
    const focusedPage = focus ? getPageShowing(carousel, page, getFocusedPlaces(focus, { location, locator, carousel }, context)) : page
    setState(focusedPage === page ? { ...state, focus } : { asked: askedPage, chosen: focusedPage, focus, isAtOnce: true })
  }

  const offset = getPageOffset(carousel, page)
  // Before the browser draws: the first page shown does not slide
  useLayoutEffect(() => {
    const table = getTable(areaRef)
    if (!table) return
    if (state.isAtOnce) moveAtOnce(table, () => table.style.setProperty(cssVariable, `${offset}em`))
    else table.style.setProperty(cssVariable, `${offset}em`)
  }, [cssVariable, offset])
  useLayoutEffect(() => {
    const table = getTable(areaRef)
    return () => {
      table?.style.removeProperty(cssVariable)
    }
  }, [cssVariable])

  const { xMin, xMax, yMin, yMax } = boundaries
  const tableWidth = xMax - xMin
  const origin = locator.getLocationOrigin(location, context)
  // From the top left corner of the table
  const first = carousel.x + getOriginDeltaPosition(xMin, xMax, origin.x, OriginType.Min)
  const top = carousel.y + getOriginDeltaPosition(yMin, yMax, origin.y, OriginType.Min)
  const last = first + gap * (visible - 1)
  const left = Math.min(first, last) - size.width / 2
  const right = Math.max(first, last) + size.width / 2
  useCarouselSwipe({ areaRef, areaWidth: right - left, row: carousel, page, cssVariable, showPage })

  const pages = getSidePages(carousel, page)
  const hidden = getHiddenCounts(carousel, page)
  const arrowZ = carousel.z + arrowLift
  // From the center of an arrow to the items or to the edge of the table
  const arrowRoom = arrowSize * (showHiddenCount && !Arrow ? countArrowWidth / 2 + 0.1 : 0.6)
  const arrows = [
    { side: 'left' as const, page: pages.left, x: Math.max(left - arrowRoom, arrowRoom) },
    { side: 'right' as const, page: pages.right, x: Math.min(right + arrowRoom, tableWidth - arrowRoom) }
  ]
  return <>
    <div ref={areaRef} css={areaCss} style={{ left: `${left}em`, top: `${top - size.height / 2}em`, width: `${right - left}em`, height: `${size.height}em` }}/>
    {arrows.map(({ side, page, x }) => {
      if (page === undefined) return null
      const props = { side, page, hidden: hidden[side], showPage: () => showPage(page) }
      return (
        <div key={side} css={arrowCss} style={getArrowStyle(x, top, arrowZ, arrowSize)}>
          {Arrow ? <Arrow {...props}/> : <CarouselArrow {...props} showHiddenCount={showHiddenCount}/>}
        </div>
      )
    })}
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
