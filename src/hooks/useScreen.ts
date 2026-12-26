import { createContext, useContext } from 'react'
import { getScreen, Screen } from '../components/GameProvider/screen/screen'

/** Both given by the GameProvider, the only one that listens to the window. They keep the same value until the player turns their phone */
export const ScreenContext = createContext<Screen>(getScreen())
export const IsPortraitContext = createContext(false)

/** The screen the game is laid out for. The component renders again when the player turns their phone */
export const useScreen = (): Screen => useContext(ScreenContext)

/** Only the orientation: the component does not render again when the size of a vertical screen changes */
export const useIsPortrait = () => useContext(IsPortraitContext)
