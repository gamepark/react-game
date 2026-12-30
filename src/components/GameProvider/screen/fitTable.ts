import { fitTableHeight, FitTableHeightOptions } from './fitTableHeight'
import { Screen } from './screen'

export type TableBounds = { xMin: number, xMax: number, yMin: number, yMax: number }

/** The sides of the table, under the names that are easier to read in a locator: `top` is `yMin`, `bottom` is `yMax`... */
export type TableSides = { left: number, right: number, top: number, bottom: number }

export type FitTableOptions = TableBounds & Pick<FitTableHeightOptions, 'margin'> & {
  /** What the table can have more above {@link yMin} on a higher screen */
  extraTop?: number
  /** What the table can have more under {@link yMax} on a higher screen */
  extraBottom?: number
}

const withSides = (bounds: TableBounds): TableBounds & TableSides =>
  ({ ...bounds, left: bounds.xMin, right: bounds.xMax, top: bounds.yMin, bottom: bounds.yMax })

/**
 * The bounds of a table that gets higher to fill the screen, for the {@link GameTable} and for the locators of what stays at its top or its bottom.
 * The table is never smaller than the bounds given here, so what is placed inside them keeps the same coordinates on every screen.
 * With both extras, the room is shared in proportion. A horizontal screen needs `fitToScreen` on the GameProvider: without it, the bounds do not change.
 */
export const fitTable = (screen: Screen, { xMin, xMax, yMin, yMax, extraTop = 0, extraBottom = 0, margin }: FitTableOptions): TableBounds & TableSides => {
  const maxExtra = extraTop + extraBottom
  if (screen.ratio === undefined || maxExtra <= 0) return withSides({ xMin, xMax, yMin, yMax })
  const minHeight = yMax - yMin
  const height = fitTableHeight({ ratio: screen.ratio }, xMax - xMin, { min: minHeight, max: minHeight + maxExtra, margin })
  const filled = (height - minHeight) / maxExtra
  return withSides({ xMin, xMax, yMin: yMin - extraTop * filled, yMax: yMax + extraBottom * filled })
}
