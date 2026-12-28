/**
 * @vitest-environment jsdom
 */
import { AnimationStep } from '@gamepark/react-client'
import { MaterialGame, MaterialMove, MaterialMoveBuilder, MaterialRules, PlayerTurnRule } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
import { MaterialGameAnimations } from '../material/animations'
import { GameViews, getGameView, wrapRulesWithViews } from './GameViews'

enum RuleId { Bid = 1, Tavern, Score }

class Rule extends PlayerTurnRule {}

/** The view is the current rule: a new class each time, because the rules are only wrapped once */
const createRules = (views: GameViews) => {
  class Rules extends MaterialRules {
    rules = { [RuleId.Bid]: Rule, [RuleId.Tavern]: Rule, [RuleId.Score]: Rule }
  }
  wrapRulesWithViews(views, Rules as never)
  return Rules
}
const createGame = (): MaterialGame => ({ players: [1, 2], rule: { id: RuleId.Bid, player: 1 }, items: {}, memory: {} })
const view = (rules: MaterialRules) => rules.game.rule!.id
const start = (id: RuleId) => MaterialMoveBuilder.startPlayerTurn(id, 1) as MaterialMove

const getDurations = (views: GameViews, move: MaterialMove) => {
  const Rules = createRules(views)
  const game = createGame()
  const animations = new MaterialGameAnimations()
  const context = { views, Rules, game, playerId: 1 }
  return [AnimationStep.BEFORE_MOVE, AnimationStep.AFTER_MOVE].map((step) => animations.getDuration(move as never, { ...context, step } as never))
}

describe('GameViews', () => {
  it('waits, then changes the view, with the default durations', () => {
    expect(getDurations((rules) => ({ view: view(rules) }), start(RuleId.Tavern))).toEqual([0.6, 0.5])
  })

  it('takes the same durations for the whole game', () => {
    expect(getDurations((rules) => ({ view: view(rules), hold: 700, transition: 300 }), start(RuleId.Score))).toEqual([0.7, 0.3])
  })

  it('takes durations that depend on the view that comes', () => {
    const views: GameViews = (rules) => (view(rules) === RuleId.Score ? { view: RuleId.Score, hold: 1500, transition: 1000 } : { view: view(rules), hold: 200, transition: 100 })
    expect(getDurations(views, start(RuleId.Tavern))).toEqual([0.2, 0.1])
    expect(getDurations(views, start(RuleId.Score))).toEqual([1.5, 1])
  })

  it('does not wait when the view stays the same', () => {
    expect(getDurations((rules) => ({ view: view(rules), hold: 700 }), start(RuleId.Bid))).toEqual([0, 0])
  })

  it('follows the game, unless the player looks at something else', () => {
    const Rules = createRules((rules) => ({ view: view(rules) }))
    const rules = new Rules(createGame() as never) as unknown as MaterialRules
    rules.play(start(RuleId.Tavern))
    expect(rules.game.view).toBe(RuleId.Tavern)
    rules.play(MaterialMoveBuilder.changeView(12) as MaterialMove)
    rules.play(start(RuleId.Score))
    expect(rules.game.view).toBe(12)
    expect(getGameView(rules)).toBe(RuleId.Score)
  })
})
