import { Location } from '@gamepark/rules-api'
import { ComponentType } from 'react'
import { Locator, MaterialContext } from './Locator'

/**
 * @property side Where the arrow is
 * @property page The page it shows, from 0
 * @property hidden How many items are hidden on that side
 * @property showPage Shows this page
 */
export type CarouselArrowProps = {
  side: 'left' | 'right'
  page: number
  hidden: number
  showPage: () => void
}

/**
 * What the arrows and the swipe need to know about a location area that is seen page by page. Everything is in em
 * @property count How many items there are
 * @property visible How many are seen at once
 * @property gap From one item to the next one. Negative when the row goes to the left
 * @property page The page to show until the player chooses another one, from 0
 * @property x Center of the first item seen
 * @property y Center of the items
 * @property z Height of the last item
 * @property cssVariable The css variable that moves the items. Changing it does not render them
 * @property arrowSize Size of the arrows
 * @property showHiddenCount Whether the usual arrows say how many items are hidden on their side
 * @property Arrow What to display instead of the usual arrows
 */
export type Carousel = {
  count: number
  visible: number
  gap: number
  page: number
  x: number
  y: number
  z: number
  cssVariable: string
  arrowSize: number
  showHiddenCount: boolean
  Arrow?: ComponentType<CarouselArrowProps>
}

/** A locator that can show its items page by page, whatever it extends */
export interface WithCarousel<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> {
  /** @returns undefined when all the items are seen */
  getCarousel(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): Carousel | undefined
}

export const hasCarousel = (locator?: Locator): locator is Locator & WithCarousel => locator !== undefined && 'getCarousel' in locator
