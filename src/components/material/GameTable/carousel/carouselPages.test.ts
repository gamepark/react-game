import { describe, expect, it } from 'vitest'
import { countPages, getHiddenCounts, getPageOffset, getPageShowing, getSidePages, getSwipedPage, getSwipeShift } from './carouselPages'

const row = { count: 7, visible: 3, gap: 8 }
const toTheLeft = { ...row, gap: -8 }

describe('carousel pages', () => {
  it('has as many pages as needed', () => {
    expect(countPages(row)).toBe(3)
    expect(countPages({ ...row, count: 6 })).toBe(2)
    expect(countPages({ ...row, count: 0 })).toBe(1)
  })

  it('ends with the last item', () => {
    expect([0, 1, 2, 9].map((page) => getPageOffset(row, page))).toEqual([0, -24, -32, -32])
    expect([0, 1, 2].map((page) => getPageOffset(toTheLeft, page))).toEqual([0, 24, 32])
  })

  it('does not move when everything is seen', () => expect(getPageOffset({ ...row, count: 2 }, 1)).toBe(0))

  it('has a page on a side only when there is one', () => {
    expect(getSidePages(row, 0)).toEqual({ left: undefined, right: 1 })
    expect(getSidePages(row, 1)).toEqual({ left: 0, right: 2 })
    expect(getSidePages(row, 2)).toEqual({ left: 1, right: undefined })
    expect(getSidePages(toTheLeft, 0)).toEqual({ left: 1, right: undefined })
    expect(getSidePages({ ...row, count: 3 }, 0)).toEqual({ left: undefined, right: undefined })
  })

  it('counts what is hidden on each side', () => {
    expect([0, 1, 2].map((page) => getHiddenCounts(row, page))).toEqual([{ left: 0, right: 4 }, { left: 3, right: 1 }, { left: 4, right: 0 }])
    expect(getHiddenCounts(toTheLeft, 0)).toEqual({ left: 4, right: 0 })
    expect(getHiddenCounts({ ...row, count: 2 }, 0)).toEqual({ left: 0, right: 0 })
  })

  it('shows the page of some items', () => {
    expect(getPageShowing(row, 0, [4])).toBe(1)
    expect(getPageShowing(row, 0, [6])).toBe(2)
    expect(getPageShowing(row, 2, [0, 1])).toBe(0)
    expect(getPageShowing(toTheLeft, 0, [6])).toBe(2)
    // On the page that shows the most of them
    expect(getPageShowing(row, 0, [2, 3, 4])).toBe(1)
  })

  it('stays on the page when no other one shows more', () => {
    expect(getPageShowing(row, 1, [])).toBe(1)
    expect(getPageShowing(row, 2, [4])).toBe(2)
    expect(getPageShowing(row, 1, [0, 3])).toBe(1)
    expect(getPageShowing(row, 9, [6])).toBe(2)
  })

  it('changes page with a long swipe, or a short and quick one', () => {
    expect(getSwipedPage(row, 0, -10, 0)).toBe(1)
    expect(getSwipedPage(row, 0, -3, 0)).toBe(0)
    expect(getSwipedPage(row, 0, -3, -0.1)).toBe(1)
    expect(getSwipedPage(row, 1, 10, 0)).toBe(0)
    expect(getSwipedPage(row, 2, -10, 0)).toBe(2)
    expect(getSwipedPage(toTheLeft, 0, 10, 0)).toBe(1)
  })

  it('resists at both ends', () => {
    expect(getSwipeShift(row, 0, -8)).toBe(-8)
    expect(getSwipeShift(row, 0, 8)).toBe(2)
    expect(getSwipeShift(row, 2, -8)).toBe(-2)
  })
})
