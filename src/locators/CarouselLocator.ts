import { Location, MaterialItem, XYCoordinates } from '@gamepark/rules-api'
import { ComponentType } from 'react'
import { ListLocator } from './ListLocator'
import { ItemContext, LocationContext, MaterialContext } from './Locator'

/**
 * @property side Where the arrow is
 * @property page The page it shows, from 0
 * @property showPage Shows this page
 */
export type CarouselArrowProps = {
  side: 'left' | 'right'
  page: number
  showPage: () => void
}

/**
 * This Locator places items in a row that is too wide for the table, and shows it page by page: with an arrow on each side where there is
 * another page, or by sliding the row. It is a {@link ListLocator} without any arrow when everything can be seen.
 *
 * The {@link coordinates} are the ones of the first item seen. The row is horizontal: only `gap.x` counts, and it can be negative.
 * What is laid on the items (see {@link parentItemType}) moves with them, but the row itself cannot be on another item.
 *
 * The items of the other pages are not hidden, they are further in the row: it must go up to the edges of the screen. To only have it on a
 * vertical screen, put it in the `portrait` locators of the game.
 *
 * @example
 * class ShopLocator extends CarouselLocator {
 *   coordinates = { x: -20, y: 10 }
 *   gap = { x: 8 }
 *   visible = 4
 * }
 */
export class CarouselLocator<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> extends ListLocator<P, M, L, R, V> {

  constructor(clone?: Partial<CarouselLocator>) {
    super()
    Object.assign(this, clone)
  }

  /**
   * How many items are seen at once
   */
  visible = 1

  /**
   * Function to override to provide a {@link visible} that depends on the context
   * @param _location Location area of the items
   * @param _context Context of the game
   * @returns How many items are seen at once
   */
  getVisible(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): number {
    return this.visible
  }

  /**
   * Function to override to show another page than the first one, for instance the one of a card to play: see {@link getPageOf}.
   * It is shown until the player chooses another page, and each time the result changes.
   * @param _location Location area of the items
   * @param _context Context of the game
   * @returns The page, from 0
   */
  getPage(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): number {
    return 0
  }

  /**
   * The page where an item is seen
   * @param index Index of the item in the row
   * @param location Location area of the items
   * @param context Context of the game
   * @returns The page, from 0
   */
  getPageOf(index: number, location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): number {
    return Math.floor(index / this.getVisible(location, context))
  }

  /**
   * The size of the arrows, in em on the table. They are beside the items, or over their edge when the table has no room left there.
   */
  arrowSize = 4

  /**
   * What to display instead of the usual arrows, which have the look of the buttons of the theme. It is centered where the arrow is.
   */
  Arrow?: ComponentType<CarouselArrowProps>

  /**
   * @internal The css variable that moves the row of a location area. Changing it does not render the items
   */
  getCarouselVariable({ type, player, id, parent }: Location<P, L>): string {
    const area = [type, player, id, parent].map((value) => value === undefined ? '' : JSON.stringify(value)).join('-')
    return `--gp-carousel-${area.replace(/[^\w-]/g, '_')}`
  }

  private getCarouselShift(location: Location<P, L>): string {
    return `translateX(var(${this.getCarouselVariable(location)}, 0em))`
  }

  placeItem(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): string[] {
    return [this.getCarouselShift(item.location), ...super.placeItem(item, context)]
  }

  /** The place of an item moves with the row. The whole area does not */
  placeLocation(location: Location<P, L>, context: LocationContext<P, M, L, R, V>): string[] {
    const transform = super.placeLocation(location, context)
    return this.getLocationIndex(location, context) === undefined ? transform : [this.getCarouselShift(location), ...transform]
  }

  /** The gap never gets smaller: there are other pages instead */
  getMaxGap() {
    return {}
  }

  /** The area is what is seen of the row */
  getCurrentMaxGap(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): XYCoordinates {
    const { x = 0 } = this.getGap(location, context)
    const count = Math.min(this.countListItems(location, context), this.getVisible(location, context))
    return { x: x * Math.max(0, count - 1), y: 0 }
  }
}
