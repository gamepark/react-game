import { GameContext } from '../GameContext'
import { getScreen, Screen } from './screen'

type Layouts<P extends number, M extends number, L extends number, R extends number, V extends number> =
  Pick<GameContext<any, any, P, M, L, R, V>, 'material' | 'locators' | 'portrait'>

/** The material and the locators for the screen: the ones of the portrait layout replace the others one by one */
export const getScreenLayout = <P extends number = number, M extends number = number, L extends number = number, R extends number = number, V extends number = number>(
  { material, locators, portrait }: Layouts<P, M, L, R, V>, screen: Screen = getScreen()
) => screen.orientation === 'portrait' && portrait ? {
  material: portrait.material ? { ...material, ...portrait.material } : material,
  locators: portrait.locators ? { ...locators, ...portrait.locators } : locators
} : { material, locators }
