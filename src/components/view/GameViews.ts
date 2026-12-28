import { MaterialGame, MaterialMove, MaterialRules, MoveKind, PlayMoveContext, RulesCreator } from '@gamepark/rules-api'

/**
 * What the table shows at each moment of the game, when it does not always show everything.
 * It is only asked when the rule changes, and only on the client: the view follows the moves as they are displayed, so it waits for the animations.
 *
 * The view is stored in {@link MaterialGame.view}. A player who looks at something else, with a changeView move, goes on looking at it.
 * The game reads the one it asked for with {@link getGameView}, and moves what it draws itself with the pieces with {@link layoutTransition}.
 *
 * @example
 * // The open tavern is large, the others are small. 0 when they are all the same
 * <GameProvider views={(rules) => ({ view: rules.remind(Memory.Tavern) ?? 0, hold: 700 })} />
 *
 * // In a locator
 * getCoordinates(location, context) {
 *   return getGameView(context.rules) === location.id ? large : small
 * }
 */
export type GameViews<V extends number = number, Rules extends MaterialRules<any, any, any, any, any> = any> = (rules: Rules) => GameView<V>

export type GameView<V extends number = number> = {
  /** What the table shows now: any number the game chooses */
  view: V
  /** In milliseconds, before the table changes for this view: time to see how the last move ended. 600 by default */
  hold?: number
  /** In milliseconds: how long everything takes to go to its new place. The next move waits for it. 500 by default */
  transition?: number
}

const defaultHold = 600
const defaultTransition = 500

/** In milliseconds */
export const getTransition = ({ transition = defaultTransition }: GameView) => transition

type GameWithViews = MaterialGame & {
  /** The last view the game asked for. {@link MaterialGame.view} can be another one: the player looks somewhere else */
  gameView?: number
}

/** The view the game asked for, even when the player looks at something else */
export const getGameView = <V extends number = number>(rules: MaterialRules<any, any, any, any, any>): V | undefined => (rules.game as GameWithViews).gameView as V | undefined

/** In milliseconds, the pause before this move and the transition after it, when it changes the view the game asks for */
export const getViewChange = (move: MaterialMove, game: MaterialGame, Rules: RulesCreator<any, any, any>, views: GameViews): { hold: number, transition: number } | undefined => {
  if (move.kind !== MoveKind.RulesMove) return undefined
  const rules = new Rules(JSON.parse(JSON.stringify(game))) as MaterialRules<any, any, any, any, any>
  // A game that is just loaded has no view yet
  const previous = getGameView(rules) ?? views(rules).view
  rules.play(JSON.parse(JSON.stringify(move)))
  const next = views(rules)
  return next.view === previous ? undefined : { hold: next.hold ?? defaultHold, transition: getTransition(next) }
}

export function wrapRulesWithViews(views: GameViews, Rules: RulesCreator<any, any, any>) {
  if (Rules.prototype.wrappedWithViews === true) return
  Rules.prototype.wrappedWithViews = true
  const { play, restoreTransientState } = Rules.prototype

  const follow = (rules: MaterialRules) => {
    const game = rules.game as GameWithViews
    const { view } = views(rules)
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

