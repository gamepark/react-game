import { describe, expect, it } from 'vitest'
import { fitTable } from './fitTable'
import { fitTableHeight } from './fitTableHeight'
import { computeScreen, Screen } from './screen'

const table = { xMin: -70, xMax: 70, yMin: -50, yMax: 30 }
const sides = { left: -70, right: 70, top: -50, bottom: 30 }
const landscape = (width: number, height: number) => computeScreen('landscape', false, width, height, true)
const getHeight = (screen: Screen) => fitTableHeight({ ratio: screen.ratio! }, 140)

describe('fitTable', () => {
  it('gives the bounds of the game without a ratio', () => {
    expect(fitTable({ orientation: 'landscape' }, { ...table, extraTop: 40, extraBottom: 20 })).toEqual({ ...table, ...sides })
  })

  it('gives the bounds of the game when nothing can grow', () => expect(fitTable(landscape(900, 780), table)).toEqual({ ...table, ...sides }))

  it('is never smaller than the bounds of the game', () => {
    expect(fitTable(landscape(1920, 900), { ...table, extraTop: 40 })).toEqual({ ...table, ...sides })
  })

  it('only grows on the side that can', () => {
    const screen = landscape(1000, 800)
    const height = getHeight(screen)
    expect(height).toBeGreaterThan(80)
    expect(height).toBeLessThan(120)
    const higher = fitTable(screen, { ...table, extraTop: 40 })
    expect(higher.top).toBeCloseTo(30 - height)
    expect(higher.bottom).toBe(30)
    const lower = fitTable(screen, { ...table, extraBottom: 40 })
    expect(lower.top).toBe(-50)
    expect(lower.bottom).toBeCloseTo(height - 50)
  })

  it('shares the room in proportion', () => {
    const screen = landscape(1000, 800)
    const { top, bottom } = fitTable(screen, { ...table, extraTop: 30, extraBottom: 10 })
    expect(bottom - top).toBeCloseTo(getHeight(screen))
    expect(-50 - top).toBeCloseTo(3 * (bottom - 30))
  })

  it('stops at the extras', () => {
    expect(fitTable(landscape(800, 1000), { ...table, extraTop: 30, extraBottom: 10 })).toEqual({ ...table, ...sides, yMin: -80, yMax: 40, top: -80, bottom: 40 })
  })

  it('follows the margin of the table', () => {
    const screen = landscape(1000, 800)
    const options = { ...table, extraTop: 40 }
    expect(fitTable(screen, { ...options, margin: { left: 0, right: 0, top: 15, bottom: 0 } }).top).toBeGreaterThan(fitTable(screen, options).top)
  })

  it('works in portrait', () => {
    const screen = computeScreen('any', true, 390, 700)
    const { top, bottom } = fitTable(screen, { xMin: 0, xMax: 56, yMin: 0, yMax: 74, extraBottom: 50 })
    expect(top).toBeCloseTo(0)
    expect(bottom).toBeCloseTo(fitTableHeight({ ratio: screen.ratio! }, 56))
  })
})
