import { Location, MaterialItem, XYCoordinates } from '@gamepark/rules-api'
import { ComponentType } from 'react'
import { Carousel, CarouselArrowProps, WithCarousel } from './Carousel'
import { ListLocator } from './ListLocator'
import { ItemContext, LocationContext, MaterialContext } from './Locator'

/**
 * A {@link ListLocator} that shows its items page by page when there are too many of them: with an arrow on each side where there is another
 * page, or by sliding the row.
 *
 * {@link maxCount} is the place there is, in number of items, as in any list. Without it, there is never any page. With more items than that:
 * - by default, there are pages of {@link maxCount} items.
 * - with {@link carouselFrom}, the items first get closer to fill in the same space, as in any list. The pages only begin at that number.
 *
 * The {@link coordinates} are the ones of the first item seen. The row is horizontal: with pages only `gap.x` counts, and it can be negative.
 * What is laid on the items (see {@link parentItemType}) moves with them, but the row itself cannot be on another item.
 *
 * The items of the other pages are not hidden, they are further in the row: it must go up to the edges of the screen. To only have it on a
 * vertical screen, put it in the `portrait` locators of the game. It also suits a hand of cards there, instead of a {@link HandLocator}: when
 * the cards can be played, they must be held first (see {@link MaterialDescription.isHeldToDrag}) so that a finger can slide the row.
 *
 * @example
 * class ShopLocator extends CarouselLocator {
 *   coordinates = { x: -20, y: 10 }
 *   gap = { x: 8 }
 *   maxCount = 4
 *   carouselFrom = 6
 * }
 */
export class CarouselLocator<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>
  extends ListLocator<P, M, L, R, V> implements WithCarousel<P, M, L, R, V> {

  constructor(clone?: Partial<CarouselLocator>) {
    super()
    Object.assign(this, clone)
  }

  /**
   * The number of items from which there are pages. Under it, the items get closer to fill in the place of {@link maxCount} items.
   * By default, there are pages as soon as there are more items than {@link maxCount}.
   */
  carouselFrom?: number

  /**
   * Function to override to provide a {@link carouselFrom} that depends on the context. With `Infinity` there is never any page: the items
   * only get closer, as in any list. For instance, to only have pages on a vertical screen:
   *
   * @example
   * getCarouselFrom(_location: Location, { screen }: MaterialContext) {
   *   return screen?.orientation === 'portrait' ? 6 : Infinity
   * }
   *
   * @param _location Location area of the items
   * @param _context Context of the game
   * @returns The number of items from which there are pages
   */
  getCarouselFrom(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): number | undefined {
    return this.carouselFrom
  }

  /** How many items there are in a page. Undefined when there are no pages */
  private getPageSize(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): number | undefined {
    const maxCount = this.getMaxCount(location, context)
    if (maxCount === undefined) return undefined
    const pageSize = Math.max(1, maxCount)
    const count = this.countListItems(location, context)
    return count > pageSize && count >= (this.getCarouselFrom(location, context) ?? 0) ? pageSize : undefined
  }

  /**
   * Function to override to show another page than the first one, for instance the one of a card to play: see {@link getPageOf}.
   * It is shown until the player chooses another page, and each time the result changes.
   * The items that the tutorial puts in focus need nothing: their page is shown.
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
    return Math.floor(index / (this.getPageSize(location, context) ?? Infinity))
  }

  /**
   * The size of the arrows, in em on the table. They are beside the items, or over their edge when the table has no room left there.
   */
  arrowSize = 4

  /**
   * Function to override to provide {@link arrowSize} depending on the context
   * @param _location Location area of the items
   * @param _context Context of the game
   * @returns The size of the arrows, in em on the table
   */
  getArrowSize(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): number {
    return this.arrowSize
  }

  /**
   * Whether the usual arrows say how many items are hidden on their side
   */
  showHiddenCount = false

  /**
   * Function to override to provide {@link showHiddenCount} depending on the context
   * @param _location Location area of the items
   * @param _context Context of the game
   * @returns Whether the usual arrows say how many items are hidden on their side
   */
  getShowHiddenCount(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): boolean {
    return this.showHiddenCount
  }

  /**
   * What to display instead of the usual arrows, which have the look of the buttons of the theme. It is centered where the arrow is,
   * and receives how many items are hidden on its side: {@link showHiddenCount} does not change it.
   */
  Arrow?: ComponentType<CarouselArrowProps>

  /**
   * Function to override to provide {@link Arrow} depending on the context
   * @param _location Location area of the items
   * @param _context Context of the game
   * @returns What to display instead of the usual arrows, or undefined to keep them
   */
  getArrow(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): ComponentType<CarouselArrowProps> | undefined {
    return this.Arrow
  }

  /**
   * The css variable that moves the row of a location area. Changing it does not render the items.
   * The game can use it so that what it draws itself over the items follows them: `translateX(var(${cssVariable}, 0em))`.
   * @param location Location area of the items
   * @returns The name of the variable
   */
  getCarouselCssVariable({ type, player, id, parent }: Location<P, L>): string {
    const area = [type, player, id, parent].map((value) => value === undefined ? '' : JSON.stringify(value)).join('-')
    return `--gp-carousel-${area.replace(/[^\w-]/g, '_')}`
  }

  private getCarouselShift(location: Location<P, L>): string {
    return `translateX(var(${this.getCarouselCssVariable(location)}, 0em))`
  }

  placeItem(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): string[] {
    return [this.getCarouselShift(item.location), ...super.placeItem(item, context)]
  }

  /** The place of an item moves with the row. The whole area does not */
  placeLocation(location: Location<P, L>, context: LocationContext<P, M, L, R, V>): string[] {
    const transform = super.placeLocation(location, context)
    return this.getLocationIndex(location, context) === undefined ? transform : [this.getCarouselShift(location), ...transform]
  }

  /** With pages, the gap does not get smaller */
  getMaxGap(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>) {
    return this.getPageSize(location, context) === undefined ? super.getMaxGap(location, context) : {}
  }

  /** With pages, the area is what is seen of the row */
  getCurrentMaxGap(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): XYCoordinates {
    const pageSize = this.getPageSize(location, context)
    if (pageSize === undefined) return super.getCurrentMaxGap(location, context)
    const { x = 0 } = this.getGap(location, context)
    return { x: x * (pageSize - 1), y: 0 }
  }

  /**
   * What the arrows and the swipe need to know. Everything in it has its own function to override. Overriding this one is only for a game that
   * places the items itself: it does not place them.
   * @param location Location area of the items
   * @param context Context of the game
   * @returns The carousel, or undefined when all the items are seen
   */
  getCarousel(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): Carousel | undefined {
    const visible = this.getPageSize(location, context)
    if (visible === undefined) return undefined
    const { x = 0, y = 0, z = 0 } = this.getCoordinates(location, context)
    const { x: gap = 0, z: gapZ = 0.05 } = this.getGap(location, context)
    const count = this.countListItems(location, context)
    return {
      count, visible, gap, x, y, z: z + Math.max(0, (count - 1) * gapZ),
      page: this.getPage(location, context),
      cssVariable: this.getCarouselCssVariable(location),
      arrowSize: this.getArrowSize(location, context),
      showHiddenCount: this.getShowHiddenCount(location, context),
      Arrow: this.getArrow(location, context)
    }
  }
}
