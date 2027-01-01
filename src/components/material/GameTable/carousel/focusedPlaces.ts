import { isSameLocationArea, Location } from '@gamepark/rules-api'
import { uniqBy } from 'es-toolkit'
import { Carousel, getItemLocator, Locator, MaterialContext } from '../../../../locators'
import { MaterialFocus } from '../focus'

type Row = { location: Location, locator: Locator, carousel: Carousel }
type ItemRef = { type: number, index: number }

/**
 * Where the items in focus are in a row, in number of items from the first one. What is laid on an item of the row, or printed on it, counts
 * for this item. Empty when there is no page to choose: nothing of the row is in focus, or the whole row is.
 */
export const getFocusedPlaces = (focus: MaterialFocus, { location, locator, carousel }: Row, context: MaterialContext): number[] => {
  const items = uniqBy(getFocusedItems(focus, context).flatMap((item) => getRowItem(item, location, context) ?? []), ({ type, index }) => `${type}-${index}`)
  if (items.length >= locator.countItems(location, context)) return []
  return items.map(({ type, index }) => {
    const item = context.rules.material(type).getItem(index)
    const { x = 0 } = locator.getItemCoordinates(item, { ...context, type, index, displayIndex: 0 })
    return (x - carousel.x) / carousel.gap
  })
}

const getFocusedItems = (focus: MaterialFocus, { locators }: MaterialContext): ItemRef[] => [
  ...focus.materials.flatMap(({ type, entries }) => entries.map(([index]) => ({ type, index }))),
  ...focus.locations.flatMap(({ type, parent }) => {
    const parentType = locators[type]?.parentItemType
    return parentType !== undefined && parent !== undefined ? [{ type: parentType, index: parent }] : []
  })
]

/** The item itself when it is in the row, or the one of the row that carries it */
const getRowItem = ({ type, index }: ItemRef, row: Location, context: MaterialContext): ItemRef | undefined => {
  const item = context.rules.material(type).index(index).getItem()
  if (!item) return undefined
  const itemContext = { ...context, type, index, displayIndex: 0 }
  const locator = getItemLocator(item, itemContext)
  if (!locator || locator.hide(item, itemContext) || locator.ignore(item, itemContext)) return undefined
  if (isSameLocationArea(row, item.location)) return { type, index }
  const { parent } = item.location
  return locator.parentItemType !== undefined && parent !== undefined ? getRowItem({ type: locator.parentItemType, index: parent }, row, context) : undefined
}
