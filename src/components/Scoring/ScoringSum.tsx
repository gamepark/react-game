import { FC, useEffect, useRef, useState } from 'react'
import { REVEAL_SUM_DURATION, revealLineTime, useResultReveal } from './resultReveal'

/**
 * A total of the result: the sum of the given values, one per line revealed in turn (see ScoringDescription.revealResult).
 * During the reveal it climbs as each line appears; otherwise it is the sum at once.
 */
export const ScoringSum: FC<{ values: number[] }> = ({ values }) => {
  const { start } = useResultReveal()
  const sums = values.map((_, line) => values.slice(0, line + 1).reduce((sum, value) => sum + value, 0))
  const total = sums[sums.length - 1] ?? 0
  const [value, setValue] = useState(total)
  const current = useRef(total)
  useEffect(() => {
    if (start === undefined) {
      setValue(total)
      return
    }
    const now = Date.now() - start
    // A dialog opened again during the count: the lines already shown are counted at once
    current.current = sums.filter((_, line) => revealLineTime(line) <= now).pop() ?? 0
    setValue(current.current)
    let frame: number | undefined
    const roll = (to: number) => {
      const from = current.current
      const begin = Date.now()
      const step = () => {
        const k = Math.min(1, (Date.now() - begin) / REVEAL_SUM_DURATION)
        current.current = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))
        setValue(current.current)
        if (k < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }
    const timeouts = sums.flatMap((sum, line) => (revealLineTime(line) > now ? [setTimeout(() => roll(sum), revealLineTime(line) - now)] : []))
    return () => {
      timeouts.forEach(clearTimeout)
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
    // The values of a finished game do not change: the count only waits for its start
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, total])
  return <>{value}</>
}
