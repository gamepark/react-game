import { useChronometer } from '@gamepark/react-client'
import { chronometerTimeLeft } from '@gamepark/rules-api'
import { useEffect, useState } from 'react'

/**
 * The time left of a chronometer of the rules (see Chronometer in @gamepark/rules-api), refreshed each time the number of seconds left changes.
 * @param id Identifies the chronometer when several can run at once
 * @returns the number of milliseconds left, or undefined if the chronometer does not run nor is paused
 */
export const useChronometerTimeLeft = (id?: number): number | undefined => {
  const deadline = useChronometer(id)
  const [timeLeft, setTimeLeft] = useState(() => deadline && chronometerTimeLeft(deadline, Date.now()))

  useEffect(() => {
    if (!deadline) {
      setTimeLeft(undefined)
      return
    }
    let timeout: ReturnType<typeof setTimeout> | undefined
    const refresh = () => {
      const left = chronometerTimeLeft(deadline, Date.now())
      setTimeLeft(left)
      // Wake up when the number of seconds left changes: a tick every second would drift away from the deadline
      if (deadline.endDate !== undefined && left > 0) timeout = setTimeout(refresh, left % 1000 || 1000)
    }
    refresh()
    return () => clearTimeout(timeout)
  }, [deadline])

  return timeLeft
}
