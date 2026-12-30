import { describe, expect, it } from 'vitest'
import { fitTableHeight } from './fitTableHeight'
import { getScreenLayout } from './getScreenLayout'
import { computePortraitInterface, computeScreen, getGameOrientation, getScreen, listenToScreen, PortraitScreen } from './screen'

const landscape = { orientation: 'landscape' }

describe('getGameOrientation', () => {
  it('is landscape for a game that says nothing', () => expect(getGameOrientation({})).toBe('landscape'))
  it('is both for a game with a portrait layout', () => expect(getGameOrientation({ portrait: {} })).toBe('any'))
  it('is what the game says', () => expect(getGameOrientation({ orientation: 'portrait', portrait: {} })).toBe('portrait'))
})

describe('computeScreen', () => {
  it('stays the same object for a landscape game, however the phone is held', () => {
    expect(computeScreen('landscape', true, 390, 844)).toBe(computeScreen('landscape', false, 844, 390))
    expect(computeScreen('landscape', true, 390, 844)).toEqual(landscape)
    expect(getScreen()).toEqual(landscape)
  })

  it('never listens to the screen for a landscape game', () => {
    // There is no window here: listening would throw
    expect(() => listenToScreen(() => {})()).not.toThrow()
  })

  it('follows the phone for a game that plays either way', () => {
    expect(computeScreen('any', false, 844, 390)).toEqual(landscape)
    expect(computeScreen('any', true, 390, 844).orientation).toBe('portrait')
  })

  it('gives the ratio of a horizontal screen to a game that fits to it, never under the real one', () => {
    for (const orientation of ['landscape', 'any'] as const) for (const [width, height] of [[1280, 720], [900, 780], [900, 700], [844, 390]]) {
      const { ratio } = computeScreen(orientation, false, width, height, true)
      expect(ratio).toBeGreaterThanOrEqual(width / height - 1e-6)
      expect(ratio).toBeLessThan(width / height * 1.03)
    }
  })

  it('stays in landscape for a landscape game that fits to the screen', () => {
    expect(computeScreen('landscape', true, 390, 844, true).orientation).toBe('landscape')
  })

  it('has no ratio while the page has no size', () => expect(computeScreen('any', false, 0, 0, true)).toEqual(landscape))

  it('changes by steps: a few pixels do not move the table', () => {
    expect(computeScreen('any', true, 390, 664)).toEqual(computeScreen('any', true, 390, 668))
    expect(computeScreen('any', false, 1280, 720, true)).toEqual(computeScreen('any', false, 1280, 723, true))
  })

  it('is always portrait for a portrait game', () => expect(computeScreen('portrait', false, 1600, 900).orientation).toBe('portrait'))
})

describe('computePortraitInterface', () => {
  it('follows the window, even for a portrait game', () => {
    expect(computePortraitInterface('portrait', false)).toBe(false)
    expect(computePortraitInterface('portrait', true)).toBe(true)
    expect(computePortraitInterface('any', true)).toBe(true)
  })
  it('is never portrait for a landscape game', () => expect(computePortraitInterface('landscape', true)).toBe(false))
})

describe('fitTableHeight', () => {
  const screen = (width: number, height: number) => computeScreen('any', true, width, height) as PortraitScreen

  it('fills the screen under the header without going over it', () => {
    for (const [width, height] of [[390, 844], [390, 664], [320, 568], [768, 1024]]) {
      const available = 56 * 0.93 * height / width
      const tableHeight = fitTableHeight(screen(width, height), 56)
      expect(tableHeight).toBeLessThanOrEqual(available)
      expect(tableHeight).toBeGreaterThan(available - 4)
    }
  })

  it('respects the bounds', () => {
    expect(fitTableHeight(screen(768, 1024), 56, { min: 82 })).toBe(82)
    expect(fitTableHeight(screen(300, 900), 56, { max: 124 })).toBe(124)
  })
})

describe('getScreenLayout', () => {
  const [hand, deck, portraitHand] = [{}, {}, {}] as any[]
  const layouts = { locators: { 1: hand, 2: deck }, material: {}, portrait: { locators: { 1: portraitHand } } }

  it('replaces only the locators of the portrait layout', () => {
    const { locators, material } = getScreenLayout(layouts, { orientation: 'portrait', ratio: 0.5 })
    expect(locators![1]).toBe(portraitHand)
    expect(locators![2]).toBe(deck)
    expect(material).toBe(layouts.material)
  })

  it('gives the same objects at every call, for the memoized items', () => {
    const portrait = { orientation: 'portrait', ratio: 0.5 } as const
    expect(getScreenLayout(layouts, portrait).locators).toBe(getScreenLayout({ ...layouts }, portrait).locators)
  })

  it('keeps the same objects in landscape', () => {
    expect(getScreenLayout(layouts, { orientation: 'landscape' }).locators).toBe(layouts.locators)
  })
})
