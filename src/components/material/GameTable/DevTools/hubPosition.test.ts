import { describe, expect, it } from 'vitest'
import { FAB_SIZE, getHubStyle, parsePosition, toPixels, toRatio } from './hubPosition'

const window = { width: 1280, height: 720 }

describe('position of the hub', () => {
  it('comes back to the same place', () => {
    const { x, y } = toPixels(toRatio({ x: 300, y: 200 }, window), window)
    expect(x).toBeCloseTo(300)
    expect(y).toBeCloseTo(200)
  })

  it('stays on the screen, dropped outside or in a smaller window', () => {
    expect(toRatio({ x: -50, y: 5000 }, window)).toEqual({ x: 0, y: 1 })
    expect(toPixels({ x: 1, y: 1 }, { width: 400, height: 300 })).toEqual({ x: 400 - FAB_SIZE, y: 300 - FAB_SIZE })
  })

  it('ignores a stored value that is not a position', () => {
    expect(parsePosition('{"x":0.5,"y":0.2}')).toEqual({ x: 0.5, y: 0.2 })
    for (const stored of [null, '', 'null', '{', '{"x":"1","y":0}']) expect(parsePosition(stored)).toBeUndefined()
  })
})

describe('getHubStyle', () => {
  it('opens towards the middle of the window from each corner', () => {
    expect(getHubStyle({ x: 0, y: 676 }, window)).toMatchObject({ bottom: 52, left: 0, flexDirection: 'row' })
    expect(getHubStyle({ x: 1236, y: 0 }, window)).toMatchObject({ top: 52, right: 0, flexDirection: 'row-reverse' })
  })

  it('keeps both panels in a window where neither side is wide enough', () => {
    const style = getHubStyle({ x: 300, y: 0 }, { width: 800, height: 600 })
    // 580px of panels and 8px of margin from x = 300 would end at 888
    expect(style.left).toBe(-88)
  })
})
