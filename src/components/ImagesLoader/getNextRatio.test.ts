import { describe, expect, it } from 'vitest'
import { getNextRatio } from './getNextRatio'

describe('getNextRatio', () => {
  it('is the part that is loaded when the total does not change', () => {
    let ratio = 0
    for (const [loaded, left] of [[3, 7], [2, 5], [4, 1]]) ratio = getNextRatio(ratio, loaded, left)
    expect(ratio).toBeCloseTo(0.9)
  })

  it('never goes back when images are added, and still ends at 1', () => {
    const half = getNextRatio(0, 50, 50)
    const added = getNextRatio(half, 0, 100)
    expect(added).toBe(half)
    const next = getNextRatio(added, 50, 50)
    expect(next).toBeCloseTo(0.75)
    expect(getNextRatio(next, 50, 0)).toBe(1)
  })
})
