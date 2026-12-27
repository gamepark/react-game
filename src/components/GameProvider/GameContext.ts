import { Animations, TutorialDescription } from '@gamepark/react-client'
import { RulesCreator } from '@gamepark/rules-api'
import React, { ComponentType } from 'react'
import { ItemLocatorRecord } from '../../locators'
import { LogDescription } from '../Log'
import { MaterialDescriptionRecord } from '../material'
import { ScoringDescription } from '../Scoring'

export type GameContext<Game = any, Move = any, PlayerId extends number = number, MaterialType extends number = number, LocationType extends number = number, RuleId extends number = number, View extends number = number> = {
  game: string
  Rules: RulesCreator<Game, Move, PlayerId>
  material?: Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RuleId, View>>
  materialI18n?: Record<string, Partial<MaterialDescriptionRecord<PlayerId, MaterialType, LocationType, RuleId, View>>>
  locators?: Partial<ItemLocatorRecord<PlayerId, MaterialType, LocationType, RuleId, View>>
  rulesHelp?: Record<number, ComponentType<{ close: () => void }>>
  /**
   * The windows of the game, that bring their own dialog. Each one is displayed by the move displayRulesHelp with its id, that must not be the id of a rule.
   * Like any other help, it does not depend on the state of the game: it stays open while the others play.
   */
  windows?: Record<number, ComponentType<{ close: () => void, back?: () => void }>>
  optionsSpec?: any
  animations?: Animations<Game, Move, PlayerId>
  tutorial?: TutorialDescription<Game, Move, PlayerId>
  scoring?: ScoringDescription<PlayerId>
  logs?: LogDescription<Move, PlayerId>,
  hasSounds?: boolean
  // What the game is laid out for: a phone turns to it in full screen. Landscape when not set; 'any' plays either way
  orientation?: GameOrientation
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
