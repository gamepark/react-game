import { CSSProperties } from 'react'

export type Point = { x: number, y: number }
export type Size = { width: number, height: number }

/** The button of the hub is a square of this size, in px (see fabCss) */
export const FAB_SIZE = 44
const GAP = 8
/** The menu, the gap and the panel side by side (see mainMenuCss and subPanelCss) */
const HUB_WIDTH = 196 + GAP + 376

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/** The position is a part of the free room (0 to 1) rather than px: the button stays on the screen when the window gets smaller */
export const toRatio = ({ x, y }: Point, window: Size): Point => ({
  x: clamp(x / Math.max(1, window.width - FAB_SIZE), 0, 1),
  y: clamp(y / Math.max(1, window.height - FAB_SIZE), 0, 1)
})

export const toPixels = ({ x, y }: Point, window: Size): Point => ({
  x: x * Math.max(0, window.width - FAB_SIZE),
  y: y * Math.max(0, window.height - FAB_SIZE)
})

/** The panels open on the side of the button that has the most room, and never leave the window */
export const getHubStyle = ({ x, y }: Point, window: Size): CSSProperties => {
  const opensUp = y + FAB_SIZE / 2 >= window.height / 2
  const opensRight = x + FAB_SIZE / 2 <= window.width / 2
  const roomOnSide = opensRight ? window.width - x : x + FAB_SIZE
  // Pushed back over the button when the side is too narrow for both panels
  const overflow = Math.max(0, Math.min(HUB_WIDTH, window.width - 2 * GAP) + GAP - roomOnSide)
  return {
    ...(opensUp ? { bottom: FAB_SIZE + GAP, top: 'auto' } : { top: FAB_SIZE + GAP, bottom: 'auto' }),
    ...(opensRight ? { left: 0 - overflow, right: 'auto' } : { right: 0 - overflow, left: 'auto' }),
    height: (opensUp ? y : window.height - y - FAB_SIZE) - 2 * GAP,
    alignItems: opensUp ? 'flex-end' : 'flex-start',
    flexDirection: opensRight ? 'row' : 'row-reverse'
  }
}

/** What was stored may come from anywhere: only a real position is used */
export const parsePosition = (stored: string | null): Point | undefined => {
  if (!stored) return undefined
  try {
    const { x, y } = JSON.parse(stored) ?? {}
    return Number.isFinite(x) && Number.isFinite(y) ? { x: clamp(x, 0, 1), y: clamp(y, 0, 1) } : undefined
  } catch {
    return undefined
  }
}
