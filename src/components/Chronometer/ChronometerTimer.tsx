import { css, Interpolation, keyframes, Theme } from '@emotion/react'
import { useChronometer } from '@gamepark/react-client'
import { HTMLAttributes } from 'react'
import { useChronometerTimeLeft } from '../../hooks'

export type ChronometerTimerProps = {
  /** Identifies the chronometer when several can run at once */
  chronometerId?: number
  /** Styles depending on the chronometer. Default: half opacity while paused, blinks during the last 10 seconds */
  customStyle?: ((paused: boolean, timeLeft: number) => Interpolation<Theme>)[]
} & HTMLAttributes<HTMLSpanElement>

/**
 * Displays the time left of a chronometer of the rules (see Chronometer in @gamepark/rules-api), as m:ss.
 * Displays nothing when the chronometer does not run nor is paused.
 */
export const ChronometerTimer = ({ chronometerId, customStyle = [halfOpacityOnPause, blinkOnLastSeconds], ...props }: ChronometerTimerProps) => {
  const timeLeft = useChronometerTimeLeft(chronometerId)
  const paused = useChronometer(chronometerId)?.timeLeft !== undefined
  if (timeLeft === undefined) return null
  return (
    <span {...props} css={customStyle.map(style => style(paused, timeLeft))}>
      {formatChronometer(timeLeft)}
    </span>
  )
}

/**
 * @param timeLeft Number of milliseconds left
 * @returns the time left as m:ss, or h:mm:ss. The seconds are rounded up: 0:00 means the time is up.
 */
export const formatChronometer = (timeLeft: number) => {
  const seconds = Math.ceil(Math.max(0, timeLeft) / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const mm = hours ? `${hours}:${String(minutes).padStart(2, '0')}` : `${minutes}`
  return `${mm}:${String(seconds % 60).padStart(2, '0')}`
}

export const halfOpacityOnPause = (paused: boolean) => paused && css`
  opacity: 0.5;
`

const blinkKeyframes = keyframes`
  50% {
    opacity: 0.2;
  }
`

export const blinkOnLastSeconds = (paused: boolean, timeLeft: number) => !paused && timeLeft > 0 && timeLeft <= 10000 && css`
  animation: ${blinkKeyframes} 1s ease-in-out infinite;
`
