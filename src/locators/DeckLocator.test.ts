import { describe, expect, it, vi } from 'vitest'
import { DeckLocator } from './DeckLocator'
import { ItemContext } from './Locator'

vi.mock('../components', () => ({ DropAreaDescription: class {}, LocationDescription: class {}, ParentDropAreaDescription: class {} }))

const cards = Array.from({ length: 100 }, (_, x) => ({ location: { type: 1, x } }))
const rules = { material: () => ({ location: () => ({ getQuantity: () => cards.length }) }) }

describe('DeckLocator', () => {
  it('hides the cards over its limit from the first display, before any card has been placed', () => {
    const locator = new DeckLocator({ limit: 8 })
    const shown = cards.filter((card, index) => !locator.hide(card, { rules, type: 1, index, displayIndex: 0 } as unknown as ItemContext))
    expect(shown).toEqual(cards.slice(-8))
  })
})
