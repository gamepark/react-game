import { GridBoundaries } from '@gamepark/rules-api'

type Margin = { left: number, top: number, right: number, bottom: number }

/**
 * The boundaries of a table that gets wider or higher until it has the shape of the window. It never gets smaller than the ones given,
 * and grows as much on both sides: what is at its center stays there.
 * @param boundaries The table the game needs
 * @param ratio Width of the window divided by its height
 * @param margin The margins of the table, in hundredths of the height of the window
 */
export const fitBoundaries = (boundaries: GridBoundaries, ratio: number, margin: Margin): GridBoundaries => {
  const { xMin, xMax, yMin, yMax } = boundaries
  const width = xMax - xMin
  const height = yMax - yMin
  const tableRatio = (100 * ratio - margin.left - margin.right) / (100 - margin.top - margin.bottom)
  if (!(tableRatio > 0)) return boundaries
  const extraX = Math.max(0, height * tableRatio - width) / 2
  const extraY = Math.max(0, width / tableRatio - height) / 2
  return { xMin: xMin - extraX, xMax: xMax + extraX, yMin: yMin - extraY, yMax: yMax + extraY }
}
