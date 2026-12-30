import { describe, expect, it } from 'vitest'
import { fitBoundaries } from './fitBoundaries'
import { getSteppedRatio } from './useWindowRatio'

const table = { xMin: -50, xMax: 50, yMin: -30, yMax: 20 }
const margin = { left: 0, right: 0, top: 7, bottom: 0 }

describe('fitBoundaries', () => {
  it('gets higher in a window that is higher than the table', () => {
    const { xMin, xMax, yMin, yMax } = fitBoundaries(table, 1.25, margin)
    expect([xMin, xMax]).toEqual([-50, 50])
    // 93% of the height of the window
    expect(yMax - yMin).toBeCloseTo(74.4)
    // As much on both sides
    expect(-30 - yMin).toBeCloseTo(yMax - 20)
  })

  it('gets wider in a window that is wider than the table', () => {
    const { xMin, xMax, yMin, yMax } = fitBoundaries(table, 2, margin)
    expect([yMin, yMax]).toEqual([-30, 20])
    expect(xMax - xMin).toBeCloseTo(100 / 0.93)
    expect(xMin).toBeCloseTo(-xMax)
  })

  it('does not change when it already has the shape of the window', () => {
    const { xMin, yMin } = fitBoundaries(table, 1.86, margin)
    expect(xMin).toBeCloseTo(-50)
    expect(yMin).toBeCloseTo(-30)
  })

  it('leaves the room of the margins', () => {
    const { xMin, xMax, yMin, yMax } = fitBoundaries(table, 2, { left: 20, right: 10, top: 7, bottom: 3 })
    expect((xMax - xMin) / (yMax - yMin)).toBeCloseTo((200 - 30) / 90)
  })

  it('does not change when the margins take everything', () => {
    expect(fitBoundaries(table, 0.2, { ...margin, left: 20 })).toBe(table)
  })
})

describe('getSteppedRatio', () => {
  it('is never under the ratio of the window', () => {
    for (const [width, height] of [[1280, 720], [900, 780], [844, 390], [390, 844], [768, 1024]]) {
      const ratio = getSteppedRatio(width, height)!
      expect(ratio).toBeGreaterThanOrEqual(width / height - 1e-6)
      expect(ratio).toBeLessThan(width / height * 1.04)
    }
  })

  it('changes by steps', () => expect(getSteppedRatio(1280, 720)).toBe(getSteppedRatio(1280, 723)))

  it('is unknown while the page has no size', () => expect(getSteppedRatio(0, 0)).toBeUndefined())
})
