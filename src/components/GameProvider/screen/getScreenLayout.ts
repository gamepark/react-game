import { GameContext } from '../GameContext'
import { getScreen, Screen } from './screen'

let merged: { layouts: Pick<GameContext, 'material' | 'locators' | 'portrait'>, result: Pick<GameContext, 'material' | 'locators'> } | undefined

type Layouts<P extends number, M extends number, L extends number, R extends number, V extends number> =
  Pick<GameContext<any, any, P, M, L, R, V>, 'material' | 'locators' | 'portrait'>

/** The material and the locators for the screen: the ones of the portrait layout replace the others one by one */
export const getScreenLayout = <P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  { material, locators, portrait }: Layouts<P, M, L, R, V>, screen: Screen = getScreen()
): Pick<GameContext<any, any, P, M, L, R, V>, 'material' | 'locators'> => {
  if (screen.orientation === 'landscape' || !portrait) return { material, locators }
  // Merged once: the animations ask for it at every move, and must get the very objects the components have
  const last = merged?.layouts
  if (!last || last.material !== material || last.locators !== locators
    || last.portrait?.material !== portrait.material || last.portrait?.locators !== portrait.locators) {
    merged = {
      layouts: { material, locators, portrait } as unknown as GameContext,
      result: {
        material: portrait.material ? { ...material, ...portrait.material } : material,
        locators: portrait.locators ? { ...locators, ...portrait.locators } : locators
      } as unknown as GameContext
    }
  }
  return merged!.result as unknown as Pick<GameContext<any, any, P, M, L, R, V>, 'material' | 'locators'>
}
