import { Player, TutorialDescription } from '@gamepark/react-client'
import {
  LocationBuilder,
  Material,
  MaterialGame,
  MaterialGameSetup,
  MaterialMove,
  MaterialMoveRandomized,
  MaterialRules,
  XYCoordinates
} from '@gamepark/rules-api'
import { TFunction } from 'i18next'
import { ReactNode } from 'react'
import { MaterialContext } from '../../locators'
import { MaterialFocus } from '../material'

export abstract class MaterialTutorial<P extends number = number, M extends number = number, L extends number = number, V extends number = number>
  implements TutorialDescription<MaterialGame<P, M, L>, MaterialMove<P, M, L>> {
  abstract options: any
  abstract setup: MaterialGameSetup<P, M, L>
  abstract steps: TutorialStep<P, M, L, V>[]
  abstract players: Player<P>[]

  material(game: MaterialGame<P, M, L>, type: M): Material<P, M, L> {
    return new Material(type, game.items[type])
  }

  location(type: L): LocationBuilder<P, L> {
    return new LocationBuilder({ type })
  }

  setupTutorial(): [MaterialGame<P, M, L>, Player<P>[]] {
    const tutorial = { step: 0, stepComplete: false, popupClosed: false }
    const game = this.setup.setup(this.options, tutorial)
    return [game, this.players]
  }

  getNextMove(rules: MaterialRules<P, M, L>) {
    if (rules.game.tutorial && rules.game.tutorial.step < this.steps.length) {
      const step = this.steps[rules.game.tutorial.step]
      if (!step.move || step.move.player === undefined || step.move.player === rules.game.players[0]) return
      const moves = rules.getLegalMoves(step.move.player)
      return moves[Math.floor(Math.random() * moves.length)]
    }
    return undefined
  }
}

export enum TutorialStepType {
  Popup = 1, Move
}

export type TutorialStepBase = { zoom?: number }

export type TutorialStep<P extends number = number, M extends number = number, L extends number = number, V extends number = number> = {
  popup?: TutorialPopup
  focus?: (game: MaterialGame<P, M, L>, context: MaterialContext<P, M, L>) => Partial<MaterialFocus<P, M, L>>
  view?: V
  move?: {
    player?: P
    filter?: (move: MaterialMove<P, M, L>, game: MaterialGame<P, M, L>) => boolean
    randomize?: (move: MaterialMoveRandomized) => void
    interrupt?: (move: MaterialMove) => boolean
    auto?: boolean
  }
}

export type TutorialPopup = {
  text: (t: TFunction, game: MaterialGame) => string | ReactNode
  position?: Partial<XYCoordinates>
  size?: {
    height?: number,
    width?: number,
  }
  /** The place and the size on a vertical screen. By default, the popup is centered on the whole width, at the same height as in landscape */
  portrait?: Pick<TutorialPopup, 'position' | 'size'>
}

export function isMaterialTutorial<P extends number = number, M extends number = number, L extends number = number>(
  tutorialDescription?: TutorialDescription<any, any, any>
): tutorialDescription is MaterialTutorial<P, M, L> {
  return !!tutorialDescription && typeof (tutorialDescription as MaterialTutorial).material === 'function'
}

