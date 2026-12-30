import { Animations, TutorialDescription } from '@gamepark/react-client'
import { RulesCreator } from '@gamepark/rules-api'
import React, { ComponentType } from 'react'
import { ItemLocatorRecord } from '../../locators'
import { LogDescription } from '../Log'
import { MaterialDescriptionRecord } from '../material'
import { ScoringDescription } from '../Scoring'
import { GameViews } from '../view'

export type GameContext<Game = any, Move = any, PlayerId extends number = number, MaterialType extends number = number, LocationType extends number = number, RuleId extends number = number, View extends number = number> = {
  game: string
  Rules: RulesCreator<Game, Move, PlayerId>
  material?: Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RuleId, View>>
  materialI18n?: Record<string, Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RuleId, View>>>
  locators?: Partial<ItemLocatorRecord<PlayerId, MaterialType, LocationType, RuleId, View>>
  rulesHelp?: Record<number, ComponentType<{ close: () => void }>>
  optionsSpec?: any
  animations?: Animations<Game, Move, PlayerId>
  tutorial?: TutorialDescription<Game, Move, PlayerId>
  /** For a table that does not always show everything: what it shows at each moment of the game, and how it goes from one view to the next. See {@link GameViews} */
  views?: GameViews<View>
  scoring?: ScoringDescription<PlayerId>
  logs?: LogDescription<Move, PlayerId>,
  hasSounds?: boolean
  // What the game is laid out for: a phone turns to it in full screen. 'any' plays either way.
  // When not set: 'any' for a game with a portrait layout, landscape for the others
  orientation?: GameOrientation
  /**
   * For a table that changes size with a horizontal screen, for instance higher when the screen is almost square: the {@link Screen} has
   * a ratio in landscape too, and the items are placed again when it changes. See {@link fitTableHeight}.
   * Not needed in portrait, where the ratio is always there.
   */
  fitToScreen?: boolean
  /**
   * What changes when the screen is held vertically: the locators, and the material when it must have another size or look.
   * Only the types given here are replaced. Read them from the {@link MaterialContext}, never from an imported instance.
   */
  portrait?: PortraitLayout<PlayerId, MaterialType, LocationType, RuleId, View>
  /** @internal The layout that {@link portrait} replaces now, whose images and sounds are loaded too */
  landscape?: PortraitLayout<PlayerId, MaterialType, LocationType, RuleId, View>
}

export type PortraitLayout<PlayerId extends number = number, MaterialType extends number = number, LocationType extends number = number, RuleId extends number = number, View extends number = number> = {
  locators?: Partial<ItemLocatorRecord<PlayerId, MaterialType, LocationType, RuleId, View>>
  material?: Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RuleId, View>>
  /** The translated images of {@link material}. Without them, what it redefines is the same in every language */
  materialI18n?: Record<string, Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RuleId, View>>>
}

export type GameOrientation = 'landscape' | 'portrait' | 'any'

export type MaterialGameContext<Game = any, Move = any, PlayerId extends number = number, MaterialType extends number = number, LocationType extends number = number, RulesId extends number = number, View extends number = number>
  = GameContext<Game, Move, PlayerId, MaterialType, LocationType, RulesId, View> & {
  material: Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RulesId, View>>
  locators: Partial<ItemLocatorRecord<PlayerId, MaterialType, LocationType, RulesId, View>>
}

class MissingRules {
  constructor() {
    throw new Error('Missing GameContext')
  }
}

// @ts-ignore
const missingContext: GameContext = { game: '', Rules: MissingRules }

export const gameContext = React.createContext<GameContext>(missingContext)

if (process.env.NODE_ENV !== 'production') {
  gameContext.displayName = 'GameContext'
}
