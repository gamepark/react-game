import { describe, expect, it, vi } from 'vitest'
import type { MaterialContext } from './Locator'

// The locators import the components, that need a browser
vi.mock('../components', () => ({ DropAreaDescription: class {} }))
const { CarouselLocator } = await import('./CarouselLocator')

const location = { type: 1 }
const context = {} as MaterialContext

const getRow = (count: number, settings: object) => {
  const locator = new CarouselLocator({ gap: { x: 8 }, ...settings })
  locator.countItems = () => count
  const gap = locator.getLocationCoordinates(location, context, 1).x
  return { gap, pages: locator.getCarousel(location, context)?.visible, width: locator.getCurrentMaxGap(location, context).x }
}

describe('CarouselLocator', () => {
  it('is a list without maxCount', () => expect(getRow(20, {})).toEqual({ gap: 8, pages: undefined, width: 152 }))

  it('has pages when there are more items than maxCount', () => {
    expect(getRow(4, { maxCount: 4 })).toEqual({ gap: 8, pages: undefined, width: 24 })
    expect(getRow(5, { maxCount: 4 })).toEqual({ gap: 8, pages: 4, width: 24 })
  })

  it('has its items closer until carouselFrom', () => {
    const settings = { maxCount: 4, carouselFrom: 6 }
    expect(getRow(4, settings).gap).toBe(8)
    expect(getRow(5, settings)).toEqual({ gap: 6, pages: undefined, width: 24 })
    expect(getRow(6, settings)).toEqual({ gap: 8, pages: 4, width: 24 })
  })

  it('never has pages with carouselFrom = Infinity', () => {
    expect(getRow(7, { maxCount: 4, carouselFrom: Infinity })).toEqual({ gap: 4, pages: undefined, width: 24 })
  })

  it('has arrows that depend on the context', () => {
    class Row extends CarouselLocator {
      maxCount = 2
      countItems = () => 5
      getArrowSize = () => 6
      getShowHiddenCount = () => true
    }
    expect(new Row().getCarousel(location, context)).toMatchObject({ arrowSize: 6, showHiddenCount: true })
    expect(new CarouselLocator({ maxCount: 2, countItems: () => 5 }).getCarousel(location, context)).toMatchObject({ arrowSize: 4, showHiddenCount: false })
  })

  it('has no pages when everything is seen, even from carouselFrom', () => {
    expect(getRow(3, { maxCount: 4, carouselFrom: 2 }).pages).toBeUndefined()
  })
})
