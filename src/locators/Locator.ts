import {
  Coordinates,
  DeleteItem,
  DisplayedItem,
  isMoveItem,
  isSameLocationArea,
  Location,
  MaterialItem,
  MaterialRules,
  MoveItem,
  MoveItemsAtOnce,
  XYCoordinates
} from '@gamepark/rules-api'
import { isEqual, sumBy, uniqWith } from 'es-toolkit'
import { ComponentType } from 'react'
import {
  DropAreaDescription,
  LocationDescription,
  LocationHelpProps,
  MaterialDescriptionRecord,
  ParentDropAreaDescription,
  Screen,
  ViewPath
} from '../components'
import { defaultOrigin, LocationOrigin, OriginType } from './LocationOrigin'

export type SortFunction = ((item: MaterialItem) => number)

/**
 * The face of a parent item a location is laid on. See {@link Locator.getParentFace}.
 */
export enum ParentFace {
  /** Printed on the front of the parent item, and out of reach while it shows its back. */
  Front,
  /** Printed on its back, and out of reach while it shows its front. */
  Back,
  /** Belongs to the parent item rather than to one of its faces, and follows whichever face is up. */
  Up
}

/**
 * A Locator is responsible for placing item and locations (such as drop areas) on the Game Table.
 */
export class Locator<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> {

  /**
   * With the constructor, you can create new locators in one line.
   * @example `new Locator({ coordinates: { x: -10, y: -5 } })`
   * @param clone Object to clone into the class
   */
  constructor(clone?: Partial<Locator>) {
    Object.assign(this, clone)
  }

  /**
   * Types of items placed by the locator since it was created
   * @internal
   * @protected
   */
  protected itemTypes: M[] = []

  /**
   * If the locator places items on top of another item (a game board for instance), the type of the parent item must be provided here.
   */
  parentItemType?: M

  /**
   * The maximum number of items do display.
   */
  limit?: number

  /**
   * The rotation unit to use. See {@link getRotateZ}
   */
  rotationUnit: string = 'deg'

  /**
   * Declare this field if you always need to display one location that does not depend on the context. See {@link getLocations}.
   */
  location?: Partial<Location<P, L>>

  /**
   * Declare this field if you always need to display some locations that does not depend on the context. See {@link getLocations}.
   */
  locations: Partial<Location<P, L>>[] = []

  /**
   * Override this if you need to display some locations on the Game Table that depends on the context.
   * By default, return any {@link location} or {@link locations}.
   */
  getLocations(_context: MaterialContext<P, M, L, R, V>): Partial<Location<P, L>>[] {
    return this.location ? [this.location] : this.locations
  }

  /**
   * If you need do display custom locations in the game, provide their description here.
   */
  locationDescription?: LocationDescription<P, M, L>

  /**
   * @internal
   * This function automatically create some drop location descriptions based on the context (dragged item, parent item).
   *
   * Do not override it but use {@link locationDescription},
   * otherwise the images of the location descriptions will not be preloaded by the {@link MaterialImageLoader}.
   */
  getLocationDescription(location: Location<P, L>, context: MaterialContext<P, M, L, R, V> | ItemContext<P, M, L, R, V>): LocationDescription<P, M, L> | undefined {
    if (!this.locationDescription) {
      if (this.parentItemType !== undefined && location.x === undefined && location.y === undefined && location.z === undefined) {
        const material = context.material[this.parentItemType]
        if (material) {
          // A location that names a parent item and no spot of it is that item, so the area drawn for it is the
          // size of that item and centred on it. See {@link ParentDropAreaDescription}, and declare a plain
          // {@link DropAreaDescription} as the locationDescription for an area that stands elsewhere.
          this.locationDescription = new ParentDropAreaDescription<P, M, L>(material)
        }
      } else if (isItemContext(context)) {
        return this.generateLocationDescriptionFromDraggedItem(location, context)
      }
    }
    return this.locationDescription
  }

  /**
   * @internal This function provides a custom location description for the current dragged item.
   */
  protected generateLocationDescriptionFromDraggedItem(_location: Location<P, L>, context: ItemContext<P, M, L, R, V>): LocationDescription<P, M, L> | undefined {
    return new DropAreaDescription(context.material[context.type])
  }

  /**
   * This function can completely remove some items from the DOM.
   * Hidden items are still rendered while an animation is active on them, so they can animate in or out.
   * Use this for performance on items that most of the time don't need to appear (e.g. items beyond the display limit, or items on a hidden parent).
   * {@link hide} and {@link ignore} are interchangeable aliases: override either one, the framework considers an item hidden if either returns true.
   * @param item The item
   * @param context The context of the item
   * @returns true if the item must be removed from the DOM
   */
  hide(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): boolean {
    if (this.limit !== undefined) {
      const index = this.getLocationIndex(item.location, context) ?? context.displayIndex
      const count = this.countItems(item.location, context)
      if (count > this.limit && index < count - this.limit) return true
    }
    if (this.hasMissingParent(item, context)) return true
    if (item.location.parent !== undefined && this.parentItemType !== undefined) {
      const parentItem = this.getParentItem(item.location, context)
      if (parentItem) {
        const parentContext = { ...context, type: this.parentItemType, index: item.location.parent, displayIndex: 0 }
        const parentLocator = getItemLocator(parentItem, parentContext)
        if (parentLocator && (parentLocator.hide(parentItem, parentContext) || parentLocator.ignore(parentItem, parentContext))) {
          return true
        }
      }
    }
    return false
  }

  /**
   * Alias of {@link hide}. You can override either — the framework treats the item as hidden if either returns true.
   * @deprecated
   */
  ignore(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): boolean {
    return this.hide(item, context)
  }

  /**
   * Value returned by {@link getLocationOrigin} default implementation
   */
  locationOrigin: LocationOrigin = defaultOrigin

  /**
   * Return the origin position or the location on x and y axes before it is placed using css transform
   * Origin: the (0, 0) coordinates
   * Center: (xMax - xMin) / 2 or (yMax - yMin) / 2
   * Min: xMin or yMin
   * Max: xMax or yMax
   * @param location Location to place
   * @param context Context of the location in the game
   * @returns the origin for the location
   */
  getLocationOrigin(location: Location<P, L>, context: LocationContext<P, M, L, R, V>): LocationOrigin {
    const parentItem = this.getParentItem(location, context)
    if (!parentItem) return this.locationOrigin
    const locator = this.getParentLocator(parentItem, location, context)
    return locator?.getLocationOrigin(parentItem.location, context) ?? { x: OriginType.Origin, y: OriginType.Origin }
  }

  /**
   * Provide a list of css transform operations to place a location on the game table.
   * @param location Location to place
   * @param context Context of the location in the game
   * @returns the css transform that will be applied to the location
   */
  placeLocation(location: Location<P, L>, context: LocationContext<P, M, L, R, V>): string[] {
    const transform: string[] = []
    const { x = 0, y = 0, z = 0 } = this.getLocationCoordinates(location, context)
    if (x || y || z) {
      transform.push(`translate3d(${x}em, ${y}em, ${z}em)`)
    }
    const rotateZ = this.getRotateZ(location, context)
    if (rotateZ) {
      transform.push(`rotateZ(${rotateZ}${this.rotationUnit})`)
    }
    if (context.canDrop) transform.push('translateZ(5em)')
    return transform
  }

  /**
   * Provide a list of css transform operations to place an item on the game table.
   * @param item Item to place
   * @param context Context of the item in the game
   * @returns the css transform that will be applied to the item
   */
  placeItem(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): string[] {
    if (!this.itemTypes.includes(context.type)) {
      this.itemTypes.push(context.type)
    }
    const transform = this.placeItemOnParent(item, context)
    const { x = 0, y = 0, z = 0 } = this.getItemCoordinates(item, context)
    if (x || y || z) {
      transform.push(`translate3d(${x}em, ${y}em, ${z}em)`)
    }
    const rotateZ = this.getItemRotateZ(item, context)
    if (rotateZ) {
      transform.push(`rotateZ(${rotateZ}${this.rotationUnit})`)
    }
    return transform
  }

  /**
   * Provide a list of css transform operations to place an item on a parent item.
   * @param item Item to place
   * @param context Context of the item in the game
   * @returns the css transform that will be applied to the item
   */
  protected placeItemOnParent(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): string[] {
    const parentItem = this.getParentItem(item.location, context)
    if (this.parentItemType === undefined || !parentItem) return []
    // The context of the parent itself: a static parent is the only static item of its type
    const parentContext = { ...context, type: this.parentItemType, index: item.location.parent ?? 0, displayIndex: 0 }
    const parentMaterial = context.material[this.parentItemType]
    const transform: string[] = []
    // Rendered inside the face of its parent (see ItemContext.relativeToParent): the parent is already placed, and the face already turned
    if (!context.relativeToParent) {
      const locator = this.getParentLocator(parentItem, item.location, context)
      transform.push(...locator?.placeItem(parentItem, parentContext) ?? [])
    }
    const face = this.getItemParentFace(item, context)
    if (face !== ParentFace.Up && !context.relativeToParent) {
      // The rotation of the face of the parent, always written (0 when it is up) so that the list of transforms keeps
      // its shape when the parent turns over, and the item goes round the same axis as the parent
      const rotation = (parentMaterial?.getFaceRotation(parentItem, parentContext) ?? 0) + (face === ParentFace.Back ? 180 : 0)
      transform.push(`rotateY(${rotation}deg)`)
    }
    const { x, y } = this.getPositionOnParent(item.location, context)
    if (parentMaterial && (x !== 0 || y !== 0)) {
      const { width, height } = parentMaterial.getSize(parentItem.id)
      transform.push(`translate3d(${width * (x - 50) / 100}em, ${height * (y - 50) / 100}em, ${parentMaterial.getThickness(parentItem, parentContext)}em)`)
    }
    return transform
  }

  /**
   * If a location belongs to an item, returns the item
   * @param location A location
   * @param context Context of the game
   * @returns the parent item of the location if any
   */
  getParentItem(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): MaterialItem<P, L> | undefined {
    const { rules, material } = context
    if (this.parentItemType === undefined) return undefined
    if (location.parent === undefined) return material[this.parentItemType]?.staticItem
    if (location.parent < 0) return undefined
    // The parent item may no longer exist for a short instant (e.g. a card deleted together with the
    // tokens placed on it). Use a non-throwing lookup so callers can handle the missing parent gracefully.
    return rules.material(this.parentItemType).index(location.parent).getItem()
  }

  private getParentLocator(parentItem: MaterialItem<P, L>, { parent }: Location<P, L>, context: MaterialContext<P, M, L, R, V>) {
    // A static parent has no index in the game: it stays at its location
    if (this.parentItemType === undefined || parent === undefined) return context.locators[parentItem.location.type]
    return getItemLocator(parentItem, { ...context, type: this.parentItemType, index: parent, displayIndex: 0 })
  }

  /**
   * Whether this item is placed on a parent item that no longer exists in the game state.
   * This can happen for a short time during animations, when a parent item (e.g. a card) and its
   * children (e.g. tokens placed on it) are deleted in quick succession: the children still exist while
   * their delete animation plays, but their parent is already gone.
   * Such orphan items cannot be positioned, so they should not be displayed.
   * @param item The item
   * @param context The context of the item
   * @returns true if the item declares a parent item that does not exist (anymore)
   */
  hasMissingParent(item: MaterialItem<P, L>, context: MaterialContext<P, M, L, R, V>): boolean {
    if (this.parentItemType === undefined) return false
    const { parent } = item.location
    if (parent === undefined || parent < 0) return false
    return this.getParentItem(item.location, context) === undefined
  }

  /**
   * Position of the location on the parent item, in percentage. Use {@link getPositionOnParent} to provide a dynamic position.
   */
  positionOnParent: XYCoordinates = { x: 50, y: 50 }

  /**
   * Place the center of the item in the plan of their parent item. This is ignored if "parentItemType" is undefined.
   * Examples: {x: 0, y: 0} places the center of the item in the top-left corner of the parent item
   * {x: 50, y: 50} centers the item in the parent item.
   *
   * @param _location Location of the item or area inside the parent item
   * @param _context THe material game context
   * @return {x, y} with "x" as a percentage from the parent's width, "y" a percentage of the height
   */
  getPositionOnParent(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): XYCoordinates {
    return this.positionOnParent
  }

  /**
   * Which face of the parent item the locations belong to. Use {@link getParentFace} to decide per location.
   */
  parentFace = ParentFace.Front

  /**
   * Which face of the parent item a location belongs to, when that parent has 2 faces
   * (see {@link FlatMaterialDescription}). A face turned away from the player is hidden by its backface-visibility,
   * which takes it out of the page altogether, pointer events included: whatever is laid on it is invisible, and
   * cannot be clicked or dropped onto. See {@link ParentFace} for what each value means.
   *
   * @param _location Location of the item or area inside the parent item
   * @param _context The material game context
   * @return the face of the parent item the location is laid on
   */
  getParentFace(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): ParentFace {
    return this.parentFace
  }

  /**
   * Which face of the parent item the items of this location are laid on. Use {@link getItemParentFace} to decide per item.
   * By default, {@link ParentFace.Up}: an item is drawn on whichever face of its parent is up, and does not turn with it.
   */
  itemParentFace = ParentFace.Up

  /**
   * Which face of the parent item an item is laid on (see {@link ParentFace}). With {@link ParentFace.Front} or
   * {@link ParentFace.Back}, the item turns with its parent: it is drawn on that face, hidden while the face is turned away
   * from the player, and it goes round with the parent when the parent turns over during an animation, instead of
   * staying up and crossing it.
   *
   * @param _item The item laid on a parent item
   * @param _context Context of the item
   * @return the face of the parent item the item is laid on
   */
  getItemParentFace(_item: MaterialItem<P, L>, _context: ItemContext<P, M, L, R, V>): ParentFace {
    return this.itemParentFace
  }

  /**
   * Coordinates of the location on the Game Table. Use {@link getCoordinates} to provide dynamic coordinates.
   */
  coordinates: Partial<Coordinates> = { x: 0, y: 0, z: 0 }

  /**
   * Declare which parts of the game state affect the positioning of items in this location area.
   *
   * The returned value is compared with deep equality between renders. If it hasn't changed, the item's position
   * is assumed unchanged and the re-render is skipped.
   *
   * Return `undefined` to opt out of the optimization (item always re-renders on state change).
   *
   * **Default**: `{}` — position only depends on the item's own location data, never on external game state.
   *
   * **When to override**: only when the position depends on game state that can **change during the game**.
   * If you override `getCoordinates()` or `getItemCoordinates()` and read such a value from `context.rules`, return
   * it here so items reposition when it changes. Otherwise they won't.
   *
   * Reading values that are **fixed for the whole game** (e.g. the number of players, the chosen options, or a board
   * layout decided at setup) does *not* require an override: the position can never change once the game has started,
   * so the default `{}` is already correct. Declaring such constants is harmless but pointless.
   *
   * @param _location A location in this area
   * @param _context Context of the game
   * @returns A value representing the external dependencies. Compared with deep equality.
   */
  getPositionDependencies(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): unknown {
    return {}
  }

  /**
   * When the view on the table changes (see {@link GameViews}), the items and the locations of this locator go straight to their new place.
   * Override it for those that would cross the table: they can go out on one side and come back from the other, like on a carousel.
   *
   * An item hidden in the old view only enters, from `enter`.
   *
   * @example
   * // The zones of the players turn: the one that goes from the left end to the right end goes round
   * getViewPath(location, context, from, to) {
   *   const before = slot(location.player, from), after = slot(location.player, to)
   *   if (before === -1 && after === 1) return { exit: { x: -pitch }, enter: { x: pitch } }
   *   if (before === 1 && after === -1) return { exit: { x: pitch }, enter: { x: -pitch } }
   * }
   *
   * @param _location A location in this area
   * @param _context Context of the game, in the new view
   * @param _from The view the table leaves
   * @param _to The view the table goes to
   * @returns The way it goes, or undefined to go straight
   */
  getViewPath(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>, _from: V | undefined, _to: V | undefined): ViewPath | undefined {
    return undefined
  }

  /**
   * Computes the full position dependencies for an item, including the parent item's position dependencies
   * when the item is placed on a dynamic parent (i.e. `location.parent !== undefined`).
   *
   * This method should not be overridden. Override {@link getPositionDependencies} instead.
   *
   * @param location A location in this area
   * @param context Context of the game
   * @returns Combined dependencies (own + parent chain). `undefined` if any locator in the chain opts out.
   */
  getFullPositionDependencies(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): unknown {
    const own = this.getPositionDependencies(location, context)
    if (own === undefined) return undefined
    if (this.parentItemType === undefined || location.parent === undefined) return own
    const parentItem = this.getParentItem(location, context)
    if (!parentItem) return own
    const parentLocator = this.getParentLocator(parentItem, location, context)
    if (!parentLocator) return own
    const parentDeps = parentLocator.getFullPositionDependencies(parentItem.location, context)
    if (parentDeps === undefined) return undefined
    // The parent is displayed somewhere else for a while: this item goes there with it
    if (parentLocator !== context.locators[parentItem.location.type]) return [own, parentDeps, true]
    // Collapse an empty parent chain so that "no dependency at all" keeps being represented by `{}`:
    // callers use `isEqual(deps, {})` to skip work entirely for items that can never move on their own.
    if (isEqual(parentDeps, {})) return own
    return [own, parentDeps]
  }

  /**
   * Provide the coordinates of a location on the Game Table.
   *
   * Called by {@link getLocationCoordinates} but can be used as the Hand, List or Pile "initial" position in subclasses.
   *
   * @param _location Location to position
   * @param _context Context of the game
   * @returns the x, y, z coordinates (in cm) of the location
   */
  getCoordinates(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>) {
    return this.coordinates
  }

  /**
   * Provide the coordinates of a location on the Game Table.
   *
   * Fallback to {@link getCoordinates} but the differences appear in subclasses {@link ListLocator}, {@link PileLocator}, {@link HandLocator}.
   *
   * @param location Location to position
   * @param context Context of the game
   * @returns the x, y, z coordinates (in cm) of the location
   */
  getLocationCoordinates(location: Location<P, L>, context: MaterialContext<P, M, L, R, V>): Partial<Coordinates> {
    return this.getCoordinates(location, context)
  }

  /**
   * Provide the coordinates of the center of an item on the Game Table.
   *
   * @param item Item being placed
   * @param context Context of the item in the game
   * @return The x, y, z coordinates in cm of the center of the item on the table
   */
  getItemCoordinates(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): Partial<Coordinates> {
    return this.getLocationCoordinates(item.location, context)
  }

  /**
   * The default Z-axis rotation of the items or locations to place if {@link getRotateZ} is not overridden.
   */
  rotateZ: number = 0

  /**
   * Get the Z-axis rotation of a location.
   * @param _location Location to place
   * @param _context Context of the location
   * @returns the rotation (unit in {@link rotationUnit})
   */
  getRotateZ(_location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): number {
    return this.rotateZ
  }

  /**
   * Get the Z-axis rotation of an item. Defaults to {@link getRotateZ}.
   * @param item item to place
   * @param context Context of the item
   * @returns the rotation (unit in {@link rotationUnit})
   */
  getItemRotateZ(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): number {
    return this.getRotateZ(item.location, context)
  }

  /**
   * The index of a location to place, if it matters in the locator's context (see {@link HandLocator}, {@link ListLocator} or {@link PileLocator}).
   *
   * Defaults to location.x first, y otherwise, z last.
   *
   * @param location Location to index in the location area (see {@link isSameLocationArea})
   * @param _context Context of the game
   * @returns the index of the location in the location area
   */
  getLocationIndex(location: Location<P, L>, _context: MaterialContext<P, M, L, R, V>): number | undefined {
    return location.x ?? location.y ?? location.z
  }

  /**
   * Index of an item to place (fallback to {@link getLocationIndex} or item's displayIndex).
   * @param item Item to place
   * @param context Context of the item
   * @returns the index of the item in the location area
   */
  getItemIndex(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>): number {
    const index = this.getLocationIndex(item.location, context) ?? context.displayIndex
    if (this.limit === undefined) return index
    const count = this.countItems(item.location, context)
    if (count <= this.limit) return index
    return Math.max(0, this.limit - count + index)
  }

  /**
   * The total number of items in the same location area (see {@link isSameLocationArea}).
   *
   * @param location the location area
   * @param context Context of the game
   * @returns the total number of items in the location area
   */
  countItems(location: Location<P, L>, { rules }: MaterialContext<P, M, L, R, V>): number {
    return sumBy(this.itemTypes, type => rules.material(type).location(itemLocation => isSameLocationArea(itemLocation, location)).getQuantity())
  }

  /**
   * Any css transform to apply to the item when it is hovered by the pointer. See {@link HandLocator} override for example.
   * @param _item The item
   * @param _context Context of the item
   * @returns the list of css transforms
   */
  getHoverTransform(_item: MaterialItem<P, L>, _context: ItemContext<P, M, L, R, V>): string[] {
    return []
  }

  /**
   * How items in the same location area are sorted for the help dialog navigation arrows.
   */
  navigationSorts: SortFunction[] = [(item) => item.location.x ?? 0, (item) => item.location.y ?? 0, (item) => item.location.z ?? 0]

  /**
   * How items in the same location area are sorted for the help dialog navigation arrows.
   * @param _context Context of the game
   * @returns The list of sort functions to sort the items.
   */
  getNavigationSorts(_context: ItemContext<P, M, L, R>): SortFunction[] {
    return this.navigationSorts
  }

  /**
   * Utility function for animation to know if the item is one that should be animated.
   * @param item Item to consider
   * @param context Context of the Item
   * @param move Move to animate
   * @returns true if the items must be animated
   */
  isItemToAnimate(item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>, move: MoveItem<P, M, L> | DeleteItem<M>): boolean {
    const { rules, type, index, displayIndex } = context
    if (move.itemType !== type || move.itemIndex !== index) return false
    const quantity = item.quantity ?? 1
    const movedQuantity = move.quantity ?? 1
    if (quantity === movedQuantity) return true
    // If we move only a part of the quantity, we need to find which displayed items should move
    const droppedItems = rules.game.droppedItems ?? []
    let displayIndexMoving = quantity - movedQuantity
    for (const droppedItem of droppedItems) {
      if (droppedItem.type === type && droppedItem.index === index) {
        const droppedIndex = droppedItem.displayIndex
        if (displayIndex === droppedIndex) return true
        if (droppedIndex < displayIndexMoving) displayIndexMoving++
      }
    }
    return context.displayIndex >= displayIndexMoving
  }

  /**
   * Given an item being dragged, and all the moves for this item going to this location type, this function must return the list of valid drop locations
   * for the item
   * @param moves Legal movements for the item
   * @param context Context of the item
   * @return the drop locations to display
   */
  getDropLocations(moves: (MoveItem<P, M, L> | MoveItemsAtOnce<P, M, L>)[], context: ItemContext<P, M, L, R, V>): Location<P, L>[] {
    return uniqWith(moves.map(move => {
      const { rotation, ...location } = move.location
      const itemIndex = isMoveItem(move) ? move.itemIndex : move.indexes[0]
      const type = location.type ?? context.rules.material(move.itemType).getItem(itemIndex).location.type
      return { type, ...location }
    }), isEqual)
  }

  /**
   * If set to true, each time an item is dragged over
   */
  dropPreview: boolean = false

  /**
   * If this function returns true, a preview of the dragged item will be displayed when it is over this location.
   * @param _move The move that will be played if the item is dropped
   * @param _context Context of the game
   * @return true if a preview must be displayed
   */
  showDropPreview(_move: MoveItem<P, M, L>, _context: MaterialContext<P, M, L, R, V>): boolean {
    return this.dropPreview
  }

  help?: ComponentType<LocationHelpProps<P, L>>
}

/**
 * A record of item locators, to provide to the game context.
 */
export type ItemLocatorRecord<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> = Record<L, Locator<P, M, L, R, V>>

/**
 * Data structure for the context of a game displayed.
 * @property screen The screen the game is laid out for: vertical or horizontal. Always given by the library; absent from a context built by hand, which is then read as landscape.
 * @property rules The rules of the game with current game state.
 * @property material The record of the material descriptions to display the items.
 * @property locators The record of the locators to place the items.
 * @property player The player currently displaying the game. Undefined for spectators.
 */
export type MaterialContext<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> = {
  rules: MaterialRules<P, M, L, R, V>
  material: Partial<MaterialDescriptionRecord<P, M, L, R, V>>
  locators: Partial<ItemLocatorRecord<P, M, L, R, V>>
  player?: P
  screen?: Screen
}

/**
 * Data structure for the context of an item in a game displayed.
 * @property isDragging True when the item is currently being dragged by the user.
 * @property relativeToParent True when the item is rendered inside the face of its parent item, centred on it, instead of
 * on the game table (e.g. in the help dialog of the parent): its transform must then leave out the placement of the parent.
 */
export type ItemContext<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> = MaterialContext<P, M, L, R, V> & DisplayedItem<M> & {
  isDragging?: boolean
  relativeToParent?: boolean
}

/**
 * Type guard to test if some MaterialContext is also an item context.
 * @param context Context of the game
 * @returns true if the context also hold information about a specific item in the game.
 */
export function isItemContext<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  context: MaterialContext<P, M, L, R, V>
): context is ItemContext<P, M, L, R, V> {
  const itemContext = context as ItemContext<P, M, L, R, V>
  return itemContext.type !== undefined && itemContext.index !== undefined && itemContext.displayIndex !== undefined
}

/**
 * Help function to get an item from an ItemContext
 * @param context Context of the item
 * @return The item
 */
export function getItemFromContext<Id = any, P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  context: Omit<ItemContext<P, M, L, R, V>, 'displayIndex'>
): MaterialItem<P, L, Id> {
  return context.rules.material(context.type).getItem<Id>(context.index)
}

/**
 * The locator that displays an item: see {@link MaterialDescription.getLocator}
 * @param item The item
 * @param context Context of the item
 * @return The locator, undefined when the location of the item has none
 */
export function getItemLocator<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  item: MaterialItem<P, L>, context: ItemContext<P, M, L, R, V>
): Locator<P, M, L, R, V> | undefined {
  const locator = context.locators[item.location.type]
  // Rendered inside its parent, out of the table: only its place on the parent matters
  if (context.relativeToParent) return locator
  const description = context.material[context.type]
  return description ? description.getLocator(item, context) : locator
}

/**
 * Context of a location in a displayed game.
 * @property canDrop Whether some item is currently being dragged, and can be dropped in the location.
 */
export type LocationContext<P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number> = MaterialContext<P, M, L, R, V> & {
  canDrop?: boolean
}
