/**
 * @vitest-environment jsdom
 */
import { AnimationStep } from '@gamepark/react-client'
import { MaterialGame, MaterialMove, MaterialMoveBuilder, MaterialRules, PlayerTurnRule } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
import { MaterialGameAnimations } from '../material/animations'
import { GameViews, getDisplayedView, getGameView, wrapRulesWithViews } from './GameViews'

enum RuleId { Bid = 1, Tavern, Score }

class Rule extends PlayerTurnRule {}

/** A new class each time, because the rules are only wrapped once */
const createRules = (views: GameViews) => {
  class Rules extends MaterialRules {
    rules = { [RuleId.Bid]: Rule, [RuleId.Tavern]: Rule, [RuleId.Score]: Rule }
  }
  wrapRulesWithViews(views, Rules as never)
  return Rules
}
const createGame = (): MaterialGame => ({ players: [1, 2], rule: { id: RuleId.Bid, player: 1 }, items: {}, memory: {} })
/** The view is the current rule, with the durations by default */
class RuleViews extends GameViews<RuleId> {
  getView(rules: MaterialRules) {
    return rules.game.rule!.id
  }
}

/** Views with durations */
class TimedViews extends RuleViews {
  constructor(hold: number, transition: number) {
    super()
    this.hold = hold
    this.transition = transition
  }
}
const start = (id: RuleId) => MaterialMoveBuilder.startPlayerTurn(id, 1) as MaterialMove

const getDurations = (views: GameViews, move: MaterialMove) => {
  const Rules = createRules(views)
  const game = createGame()
  const animations = new MaterialGameAnimations()
  const context = { Rules, game, playerId: 1 }
  return [AnimationStep.BEFORE_MOVE, AnimationStep.AFTER_MOVE].map((step) => animations.getDuration(move as never, { ...context, step } as never))
}

describe('GameViews', () => {
  it('waits, then changes the view, with the default durations', () => {
    expect(getDurations(new RuleViews(), start(RuleId.Tavern))).toEqual([0.6, 0.5])
  })

  it('takes the same durations for the whole game', () => {
    expect(getDurations(new TimedViews(700, 300), start(RuleId.Score))).toEqual([0.7, 0.3])
  })

  it('takes durations that depend on the view that comes', () => {
    class Views extends TimedViews {
      getHold(_from?: RuleId, to?: RuleId) {
        return to === RuleId.Score ? 1500 : 200
      }

      getTransition(_from?: RuleId, to?: RuleId) {
        return to === RuleId.Score ? 1000 : 100
      }
    }
    const views = new Views(0, 0)
    expect(getDurations(views, start(RuleId.Tavern))).toEqual([0.2, 0.1])
    expect(getDurations(views, start(RuleId.Score))).toEqual([1.5, 1])
  })

  it('does not wait when the view stays the same', () => {
    expect(getDurations(new TimedViews(700, 300), start(RuleId.Bid))).toEqual([0, 0])
  })

  it('follows the game, unless the player looks at something else', () => {
    const Rules = createRules(new RuleViews())
    const rules = new Rules(createGame() as never) as unknown as MaterialRules
    rules.play(start(RuleId.Tavern))
    expect(rules.game.view).toBe(RuleId.Tavern)
    rules.play(MaterialMoveBuilder.changeView(12) as MaterialMove)
    rules.play(start(RuleId.Score))
    expect(rules.game.view).toBe(12)
    expect(getGameView(rules)).toBe(RuleId.Score)
    expect(getDisplayedView(rules)).toBe(12)
  })

  it('does not wait when the player looks at something else', () => {
    const Rules = createRules(new RuleViews())
    const game = createGame()
    new Rules(game as never).play(MaterialMoveBuilder.changeView(12) as MaterialMove)
    const animations = new MaterialGameAnimations()
    const durations = [AnimationStep.BEFORE_MOVE, AnimationStep.AFTER_MOVE].map((step) =>
      animations.getDuration(start(RuleId.Tavern) as never, { Rules, game, playerId: 1, step } as never))
    expect(durations).toEqual([0, 0])
  })

  it('knows the view of a game that is just loaded, before any move', () => {
    const Rules = createRules(new RuleViews())
    const rules = new Rules({ ...createGame(), rule: { id: RuleId.Tavern, player: 1 } } as never) as unknown as MaterialRules
    expect(getGameView(rules)).toBe(RuleId.Tavern)
    expect(getDisplayedView(rules)).toBe(RuleId.Tavern)
  })

  it('lets only the player choose the view, when the game never asks for one', () => {
    const Rules = createRules(new GameViews())
    const rules = new Rules(createGame() as never) as unknown as MaterialRules
    rules.play(MaterialMoveBuilder.changeView(2) as MaterialMove)
    rules.play(start(RuleId.Tavern))
    expect(getDisplayedView(rules)).toBe(2)
  })

  describe('after an undo', () => {
    /** The view after the Score rule is undone, back to the Tavern rule, when the player was looking at this view */
    const undoScore = (views: GameViews, view?: number) => {
      const Rules = createRules(views)
      const play = (...moves: MaterialMove[]) => {
        const rules = new Rules(createGame() as never) as unknown as MaterialRules
        moves.forEach((move) => rules.play(move))
        return rules
      }
      const before = play(start(RuleId.Tavern), start(RuleId.Score))
      if (view !== undefined) before.play(MaterialMoveBuilder.changeView(view) as MaterialMove)
      const after = play(start(RuleId.Tavern))
      after.restoreTransientState(before.game)
      return getDisplayedView(after)
    }

    it('follows the game back', () => {
      expect(undoScore(new RuleViews())).toBe(RuleId.Tavern)
    })

    it('keeps the view the player chose', () => {
      expect(undoScore(new RuleViews(), 12)).toBe(12)
    })

    it('leaves a view the game does not keep', () => {
      class Views extends RuleViews {
        keepAfterUndo(view: number, rules: MaterialRules) {
          return view !== 12 || rules.game.rule!.id !== RuleId.Tavern
        }
      }
      expect(undoScore(new Views(), 12)).toBe(RuleId.Tavern)
      expect(undoScore(new Views(), 13)).toBe(13)
    })
  })
})
