import { Rules } from '@gamepark/rules-api'
import { useContext, useEffect, useState } from 'react'
import { usePlayerIds, useRankedPlayers, useRules } from '../../hooks'
import { gameContext } from '../GameProvider'

/** The timing of the reveal of the result (see ScoringDescription.revealResult) */
const FIRST_LINE = 800
const LINE_INTERVAL = 1300
export const REVEAL_LINE_DURATION = 600
export const REVEAL_SUM_DURATION = 900
/** A breath between the last total and the ranking */
const LAST_PAUSE = 700
/** The columns slide to their rank, then the winner is told */
export const REVEAL_SLIDE_DURATION = 900

/** When the line of the given index appears, from the start of the reveal */
export const revealLineTime = (line: number) => FIRST_LINE + line * LINE_INTERVAL

/**
 * A game seen in progress gets its end revealed; a game already over when it is first shown does not. The clock of the reveal
 * is shared by every piece of it (header, dialog, totals), so that they stay together: it starts the first time one of them is
 * shown once the game is over.
 */
let seenInProgress = false
let start: number | undefined

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Notes that the game is seen in progress, so that its end is revealed. Called by the components that are always shown (the
 * menu, the header), since the pieces of the reveal are only shown once the game is over.
 */
export const useWatchGameInProgress = () => {
  const over = useRules<Rules>()?.isOver()
  if (over === false) {
    seenInProgress = true
    start = undefined
  }
  return over
}

export type ResultReveal = {
  /** When the reveal started (Date.now()), or undefined when the result is shown at once */
  start?: number
  /** The lines that appear in turn, the totals excluded */
  lines: number
  /** The players are ranked: the columns are in rank order and the medals are shown */
  ranked: boolean
  /** How long the columns take to slide to their rank once ranked: 0 when the turn order is already the rank order */
  slide: number
  /** The winner may be told */
  told: boolean
}

/** Where the reveal of the result stands; re-renders when the players are ranked, then when the winner is told */
export const useResultReveal = (): ResultReveal => {
  const scoring = useContext(gameContext).scoring
  const rules = useRules<Rules>()
  const over = useWatchGameInProgress()
  const enabled = !!scoring?.revealResult && !!rules && over === true && seenInProgress && !prefersReducedMotion()
  const lines = enabled ? scoring.getScoringKeys(rules).filter((key) => !scoring.isScoringTotal?.(key, rules)).length : 0
  if (enabled) start ??= Date.now()
  const end = revealLineTime(lines - 1) + REVEAL_SUM_DURATION + LAST_PAUSE
  // The columns wait in the turn order: when it is already the rank order, nothing slides and the winner is told at once
  const seats = usePlayerIds()
  const ranking = useRankedPlayers()
  const slide = ranking.some((player, index) => player.id !== seats[index]) ? REVEAL_SLIDE_DURATION : 0
  const [, refresh] = useState(0)
  useEffect(() => {
    if (!enabled || start === undefined) return
    const left = end - (Date.now() - start)
    if (left + slide < 0) return
    const timeouts = [left, left + slide].map((delay) => setTimeout(() => refresh((tick) => tick + 1), Math.max(0, delay)))
    return () => timeouts.forEach(clearTimeout)
  }, [enabled, end, slide])
  if (!enabled || start === undefined) return { lines, ranked: true, slide: 0, told: true }
  const elapsed = Date.now() - start
  return { start, lines, ranked: elapsed >= end, slide, told: elapsed >= end + slide }
}
