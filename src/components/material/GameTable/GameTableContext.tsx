import { GridBoundaries } from '@gamepark/rules-api'
import { createContext, useContext } from 'react'

export type GameTableContextType = {
  zoom: boolean
  /** The real ones: larger than the ones given to the {@link GameTable} when it fits to the screen. Undefined out of the table */
  boundaries?: GridBoundaries
  /** What multiplies the scales chosen by the game (see getScaleUnit). 1 by default */
  scaleUnit?: number
}

export const GameTableContext = createContext<GameTableContextType>({ zoom: true })

export const useGameTableContext = () => useContext(GameTableContext)
