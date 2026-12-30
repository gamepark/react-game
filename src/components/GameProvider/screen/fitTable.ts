import { fitTableHeight, FitTableHeightOptions } from './fitTableHeight'
import { Screen } from './screen'

export type TableBounds = { left: number, right: number, top: number, bottom: number }

export type FitTableOptions = TableBounds & Pick<FitTableHeightOptions, 'margin'> & {
  /** What the table can have more above {@link top} on a higher screen */
  extraTop?: number
  /** What the table can have more under {@link bottom} on a higher screen */
  extraBottom?: number
}

/**
 * The sides of a table that gets higher to fill the screen, for the {@link GameTable} (`yMin={top}`, `yMax={bottom}`...) and for the locators
 * of what stays at its top or its bottom.
 * The table is never smaller than the bounds given here, so what is placed inside them keeps the same coordinates on every screen.
 * With both extras, the room is shared in proportion. A horizontal screen needs `fitToScreen` on the GameProvider: without it, the bounds do not change.
 */
export const fitTable = (screen: Screen, { left, right, top, bottom, extraTop = 0, extraBottom = 0, margin }: FitTableOptions): TableBounds => {
  const maxExtra = extraTop + extraBottom
  if (screen.ratio === undefined || maxExtra <= 0) return { left, right, top, bottom }
  const minHeight = bottom - top
  const height = fitTableHeight({ ratio: screen.ratio }, right - left, { min: minHeight, max: minHeight + maxExtra, margin })
  const filled = (height - minHeight) / maxExtra
  return { left, right, top: top - extraTop * filled, bottom: bottom + extraBottom * filled }
}
