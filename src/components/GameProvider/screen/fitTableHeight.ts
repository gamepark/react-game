import { PortraitScreen } from './screen'

export type FitTableHeightOptions = {
  min?: number
  max?: number
  /** The margin of the {@link GameTable}, when it is not the default one */
  margin?: { left: number, top: number, right: number, bottom: number }
}

const defaultMargin = { left: 0, right: 0, top: 7, bottom: 0 }

/**
 * The height that lets a table of this width fill a portrait screen, under the header.
 * For a game that gives more room to its material on a longer phone; the others can have a table of a fixed size.
 */
export const fitTableHeight = ({ ratio }: PortraitScreen, width: number, { min = 0, max = Infinity, margin = defaultMargin }: FitTableHeightOptions = {}) => {
  // The margins are in hundredths of the height of the screen
  const height = width * (1 - (margin.top + margin.bottom) / 100) / (ratio - (margin.left + margin.right) / 100)
  return Math.min(max, Math.max(min, Math.floor(height + 1e-6)))
}
