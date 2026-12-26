import { useSyncExternalStore } from 'react'
import { getScreen, listenToScreen, Screen } from '../components/GameProvider/screen/screen'

/** The screen the game is laid out for. The component renders again when the player turns their phone */
export const useScreen = (): Screen => useSyncExternalStore(listenToScreen, getScreen)

export const useIsPortrait = () => useScreen().orientation === 'portrait'
