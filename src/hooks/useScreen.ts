import { createContext, useContext } from 'react'
import { getScreen, Screen } from '../components/GameProvider/screen/screen'

/** Both given by the GameProvider, the only one that listens to the window. They keep the same value until the player turns their phone, or the size of the screen changes */
export const ScreenContext = createContext<Screen>(getScreen())
export const IsPortraitContext = createContext(false)

/** The screen the game is laid out for. The component renders again when the player turns their phone, or when the ratio of the screen changes */
export const useScreen = (): Screen => useContext(ScreenContext)

/**
 * Whether the interface (header, menus, dialogs) is the one of a vertical screen. It follows the window: a game with a portrait table
 * has the usual interface on a computer. For the layout of the table, see {@link useScreen}.
 * The component does not render again when the size of a vertical screen changes.
 */
export const useIsPortrait = () => useContext(IsPortraitContext)
