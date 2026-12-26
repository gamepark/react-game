import { css, Global } from '@emotion/react'
import { FC, PropsWithChildren, useMemo, useSyncExternalStore } from 'react'
import { IsPortraitContext, ScreenContext } from '../../../hooks/useScreen'
import { GameContext, gameContext } from '../GameContext'
import { getScreenLayout } from './getScreenLayout'
import { getScreen, isPortraitInterface, listenToScreen } from './screen'

/**
 * Gives the game context for the screen as it is held now: whoever reads the material or the locators gets the ones of the right
 * layout. The only component that listens to the window: its children keep the same reference, so that only what depends on the
 * screen renders when it changes.
 */
export const ScreenProvider: FC<PropsWithChildren<{ context: GameContext }>> = ({ context, children }) => {
  const screen = useSyncExternalStore(listenToScreen, getScreen)
  const isPortrait = useSyncExternalStore(listenToScreen, isPortraitInterface)
  const hasPortraitLayout = screen.orientation === 'portrait' && context.portrait !== undefined
  const screenContext = useMemo(() => {
    if (!hasPortraitLayout) return context
    const { material, locators } = context
    return { ...context, ...getScreenLayout(context, { orientation: 'portrait', ratio: 1 }), landscape: { material, locators } }
  }, [context, hasPortraitLayout])
  return (
    <gameContext.Provider value={screenContext}>
      <ScreenContext.Provider value={screen}>
        <IsPortraitContext.Provider value={isPortrait}>
          {children}
          {isPortrait && <Global styles={portraitCss}/>}
        </IsPortraitContext.Provider>
      </ScreenContext.Provider>
    </gameContext.Provider>
  )
}

/** The table is narrow on a vertical screen, so its letters are large there: the buttons and the texts of the interface do not need as much.
 * Not less: the buttons must stay wide enough for a finger on the smallest phones */
const portraitCss = css`
  :root {
    --gp-scale: 0.9;
  }
`
