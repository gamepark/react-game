import { MaterialGame, MaterialMove, MaterialRules, MoveKind, PlayMoveContext, RulesCreator } from '@gamepark/rules-api'

/**
 * What the table shows at each moment of the game, when it does not always show everything.
 * The view is only read when the rule changes, and only on the client: it follows the moves as they are displayed, so it waits for the animations.
 *
 * It is stored in {@link MaterialGame.view}. A player who looks at something else, with a changeView move, goes on looking at it.
 * The game reads the one it asked for with {@link getGameView}, and moves what it draws itself with the pieces with {@link layoutTransition}.
 *
 * @example
 * // The open tavern is large, the others are small. 0 when they are all the same
 * <GameProvider views={{
 *   getView: (rules) => rules.remind(Memory.Tavern) ?? 0,
 *   hold: 700,
 *   transition: (view) => view === 0 ? 300 : 600
 * }} />
 *
 * // In a locator
 * getCoordinates(location, context) {
 *   return getGameView(context.rules) === location.id ? large : small
 * }
 */
export type GameViews<V extends number = number, Rules extends MaterialRules<any, any, any, any, any> = any> = {
  /** The view the game asks for now. Always a number: nothing glides from or to `undefined` */
  getView: (rules: Rules) => V | undefined
  /** In milliseconds, before the view changes: time to see how the last move ended */
  hold?: ViewDuration<V>
  /** In milliseconds: how long everything takes to go to its new place. The next move waits for it */
  transition?: ViewDuration<V>
}

/** The same for the whole game, or a function of the view that comes */
export type ViewDuration<V extends number = number> = number | ((view: V | undefined) => number)

/** In milliseconds */
export const defaultViewHold = 600
export const defaultViewTransition = 500

const getDuration = (duration: ViewDuration<any>, view?: number) => typeof duration === 'function' ? duration(view) : duration
export const getViewHold = ({ hold = defaultViewHold }: GameViews<any>, view?: number) => getDuration(hold, view)
export const getViewTransition = ({ transition = defaultViewTransition }: GameViews<any>, view?: number) => getDuration(transition, view)

type GameWithViews = MaterialGame & {
  /** The last view the game asked for. {@link MaterialGame.view} can be another one: the player looks somewhere else */
  gameView?: number
}

/** The view the game asked for, even when the player looks at something else */
export const getGameView = <V extends number = number>(rules: MaterialRules<any, any, any, any, any>): V | undefined => (rules.game as GameWithViews).gameView as V | undefined

/** The view the game will ask for once this move is played, only when it is another one */
export const getViewChange = (move: MaterialMove, game: MaterialGame, Rules: RulesCreator<any, any, any>, { getView }: GameViews<any>): { view?: number } | undefined => {
  if (move.kind !== MoveKind.RulesMove) return undefined
  const rules = new Rules(JSON.parse(JSON.stringify(game))) as MaterialRules<any, any, any, any, any>
  // A game that is just loaded has no view yet
  const previous = getGameView(rules) ?? getView(rules)
  rules.play(JSON.parse(JSON.stringify(move)))
  const view = getGameView<number>(rules)
  return view === previous ? undefined : { view }
}

export function wrapRulesWithViews({ getView }: GameViews, Rules: RulesCreator<any, any, any>) {
  if (Rules.prototype.wrappedWithViews === true) return
  Rules.prototype.wrappedWithViews = true
  const { play, restoreTransientState } = Rules.prototype

  const follow = (rules: MaterialRules) => {
    const game = rules.game as GameWithViews
    const view = getView(rules)
    // Someone who looks at something else goes on looking at it
    if (game.view === undefined || game.view === game.gameView) game.view = view
    game.gameView = view
  }

  Rules.prototype.play = function (move: MaterialMove, context?: PlayMoveContext) {
    // A game that is just loaded comes from the server, that knows nothing of the views
    if ((this.game as GameWithViews).gameView === undefined) follow(this)
    const consequences = play.bind(this)(move, context)
    if (move.kind === MoveKind.RulesMove) follow(this)
    // Back to what the game shows
    const game = this.game as GameWithViews
    if (move.kind === MoveKind.LocalMove && game.view === undefined) game.view = game.gameView
    return consequences
  }

  /** After an undo, the view of the player is kept, but not the one the game asked for at the moment that is undone */
  Rules.prototype.restoreTransientState = function (previousState: GameWithViews) {
    restoreTransientState?.bind(this)(previousState)
    if (previousState.view === previousState.gameView) this.game.view = this.game.gameView
  }
}

