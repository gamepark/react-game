import { describe, expect, it } from 'vitest'
import { getDefaultTableFontSize, getScaleUnit } from './drawnSize'

/** The size at which a table of this height fits the screen, under the header */
const seen = (tableHeight: number) => 93 / tableHeight

describe('getDefaultTableFontSize', () => {
  it('does not depend on the table with a mouse', () => {
    for (const height of [31, 60, 120]) expect(getDefaultTableFontSize(seen(height), false)).toBe(5)
  })

  it('does not change a table that is not drawn much larger than the screen', () => expect(getDefaultTableFontSize(seen(44), true)).toBe(5))

  it('limits a high table on a touch screen', () => {
    for (const height of [60, 113]) expect(getDefaultTableFontSize(seen(height), true) / seen(height)).toBeCloseTo(2.5)
  })
})

describe('getScaleUnit', () => {
  it('leaves the scales of a game that chooses its size', () => expect(getScaleUnit(1.5, true)).toBe(1))

  it('shows the same thing when the table is drawn smaller', () => {
    const fontSize = getDefaultTableFontSize(seen(113), true)
    expect(0.5 * getScaleUnit(fontSize, false) * fontSize).toBeCloseTo(0.5 * 5)
  })
})
