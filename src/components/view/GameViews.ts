import { MaterialGame, MaterialMove, MaterialRules, MoveKind, PlayMoveContext, RulesCreator } from '@gamepark/rules-api'

/**
 * For a table that does not always show everything: what it shows at each moment of the game, and how it goes from one view to the next.
 *
 * A view is any number the game chooses. The one on the table is in {@link MaterialGame.view}, and the locators read it with {@link getDisplayedView}:
 * - the game asks for a view with {@link getView}: the table follows it, after a pause for the last move to be seen ({@link getHold});
 * - the player can look at something else with a changeView move: the table stays on it, even when the game asks for another view.
 *
 * Whatever changes the view, the pieces, the locations and what the game draws with {@link layoutTransition} take {@link getTransition} to reach their
 * new place. On the way, a locator can send them out on one side and bring them back from the other: see {@link Locator.getViewPath}.
 *
 * @example
 * // The open tavern is large, the others are small
 * class TavernViews extends GameViews<Tavern> {
 *   getView(rules: NidavellirRules) {
 *     return rules.remind(Memory.Tavern)
 *   }
 * }
 * <GameProvider views={new TavernViews()} />
 *
 * // In a locator
 * getCoordinates(location, context) {
 *   return getDisplayedView(context.rules) === location.id ? large : small
 * }
 */
export class GameViews<V extends number = number, Rules extends MaterialRules<any, any, any, any, any> = any> {
  /** In milliseconds, before the table follows a view the game asks for: time to see how the last move ended */
  hold = 600
  /** In milliseconds: how long everything takes to go to its new place. When the game asks for the view, the next move waits for it */
  transition = 500

  /**
   * The view the game asks for now. Only asked when the rule changes, and only on the client: the view follows the moves as they are displayed.
   * @returns undefined when the game never asks for a view: only the player chooses what the table shows
   */
  getView(_rules: Rules): V | undefined {
    return undefined
  }

  /** In milliseconds, before the table goes from one view the game asks for to the next: see {@link hold} */
  getHold(_from: V | undefined, _to: V | undefined, _rules: Rules): number {
    return this.hold
  }

  /** In milliseconds, to go from one view to the next, whatever changes it: see {@link transition} */
  getTransition(_from: V | undefined, _to: V | undefined, _rules: Rules): number {
    return this.transition
  }

  /**
   * After an undo, whether the player goes on looking at the view they chose. Otherwise the table goes back to the view the game asks for:
   * for a view that only makes sense in the state that is undone, like a close look at the cards that could be taken.
   * @param _view The view the player chose, when it is not the one the game asked for
   * @param _rules The game once the move is undone
   */
  keepAfterUndo(_view: V, _rules: Rules): boolean {
    return true
  }
}

type GameWithViews = MaterialGame & {
  /** The last view the game asked for. {@link MaterialGame.view} can be another one: the player looks somewhere else */
  gameView?: number
}

type RulesWithViews = MaterialRules<any, any, any, any, any> & { gameViews?: GameViews }

/** The views of a game whose rules were wrapped by the GameProvider */
export const getGameViews = (rules: MaterialRules<any, any, any, any, any> | RulesCreator<any, any, any>): GameViews | undefined =>
  typeof rules === 'function' ? rules.prototype.gameViews : (rules as RulesWithViews).gameViews

/**
 * The view the game asks for, even when the player looks at something else.
 * A game that is just loaded comes from the server, that knows nothing of the views: it is asked at once.
 */
export const getGameView = <V extends number = number>(rules: MaterialRules<any, any, any, any, any>): V | undefined => {
  const game = rules.game as GameWithViews
  return (game.gameView ?? getGameViews(rules)?.getView(rules)) as V | undefined
}

/** The view on the table: the one the player looks at, otherwise the one the game asks for */
export const getDisplayedView = <V extends number = number>(rules: MaterialRules<any, any, any, any, any>): V | undefined =>
  (rules.game.view ?? getGameView(rules)) as V | undefined

/** In milliseconds, the pause before this move and the transition after it, when it changes the view on the table */
export const getViewChange = (move: MaterialMove, game: MaterialGame, Rules: RulesCreator<any, any, any>): { hold: number, transition: number } | undefined => {
  const views = getGameViews(Rules)
  if (!views || move.kind !== MoveKind.RulesMove) return undefined
  const rules = new Rules(JSON.parse(JSON.stringify(game))) as MaterialRules<any, any, any, any, any>
  const from = getDisplayedView(rules)
  rules.play(JSON.parse(JSON.stringify(move)))
  const to = getDisplayedView(rules)
  // The player who looks at something else goes on looking at it: nothing to wait for
  if (to === from) return undefined
  return { hold: views.getHold(from, to, rules), transition: views.getTransition(from, to, rules) }
}

export function wrapRulesWithViews(views: GameViews, Rules: RulesCreator<any, any, any>) {
  if (Rules.prototype.wrappedWithViews === true) return
  Rules.prototype.wrappedWithViews = true
  Rules.prototype.gameViews = views
  const { play, restoreTransientState } = Rules.prototype

  const follow = (rules: MaterialRules) => {
    const game = rules.game as GameWithViews
    const view = views.getView(rules)
    // Someone who looks at something else goes on looking at it
    if (game.view === undefined || game.view === game.gameView) game.view = view
    game.gameView = view
  }

  Rules.prototype.play = function (move: MaterialMove, context?: PlayMoveContext) {
    const game = this.game as GameWithViews
    // A game that is just loaded comes from the server, that knows nothing of the views
    if (!('gameView' in game)) follow(this)
    const consequences = play.bind(this)(move, context)
    if (move.kind === MoveKind.RulesMove) follow(this)
    // Back to what the game shows
    if (move.kind === MoveKind.LocalMove && game.view === undefined) game.view = game.gameView
    return consequences
  }

  /** After an undo, the view of the player is kept (see {@link GameViews.keepAfterUndo}), but not the one the game asked for at the moment that is undone */
  Rules.prototype.restoreTransientState = function (previousState: GameWithViews) {
    restoreTransientState?.bind(this)(previousState)
    const { view, gameView } = previousState
    if (view === gameView || (view !== undefined && !views.keepAfterUndo(view, this))) this.game.view = this.game.gameView
  }
}
