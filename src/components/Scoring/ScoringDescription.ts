import { Rules } from '@gamepark/rules-api'
import { ComponentType, ReactElement } from 'react'

export type ScoringValue = string | number | ReactElement

export interface ScoringDescription<Player extends number = number, GameRule extends Rules = Rules, Key = any> {

  getScoringKeys(rules: GameRule): Key[]

  getScoringHeader(key: Key, rules: GameRule): ScoringValue

  getScoringPlayerData(key: Key, player: Player, rules: GameRule): ScoringValue | null

  /** Replaces the result text, in the header bar and in the result dialog */
  ResultHeader?: ComponentType

  /** Replaces the result text in the result dialog only, where there is room for more than a line (defaults to {@link ResultHeader}) */
  ResultDialogHeader?: ComponentType

  /**
   * Opt-in: the result of a game that ends while it is shown is revealed. The result dialog opens at once, the scoring lines
   * appear one after the other, the players keep their turn order until the end of the count, then their columns slide to
   * their rank and the medals appear; the headers keep the winner until then (see {@link CountingHeader}).
   * A game already over when it is shown (a page reloaded, a finished game opened again), or a player who prefers reduced
   * motion, gets the result at once.
   */
  revealResult?: boolean

  /**
   * With {@link revealResult}: a total line, shown from the start rather than in turn. Its figures may climb as the lines
   * above it appear, with {@link ScoringSum}.
   */
  isScoringTotal?(key: Key, rules: GameRule): boolean

  /** With {@link revealResult}: the text of the headers while the points are counted (defaults to « Counting the points… ») */
  CountingHeader?: ComponentType
}
