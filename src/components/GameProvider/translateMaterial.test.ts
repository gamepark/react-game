import { describe, expect, it } from 'vitest'
import { translateMaterial } from './translateMaterial'

class Card {
  width = 6
  image = 'card.jpg'
  backImage = 'back.jpg'
  images: Record<number, string> = { 1: 'one.jpg', 2: 'two.jpg' }
}

class CardFr extends Card {
  image = 'card-fr.jpg'
  backImage = 'back-fr.jpg'
  images = { 1: 'one-fr.jpg', 2: 'two-fr.jpg' }
}

class PortraitCard extends Card {
  width = 9
  image = 'portrait.jpg'
  images = { 1: 'one.jpg', 2: 'portrait-two.jpg' }
}

class PortraitCardFr extends PortraitCard {
  image = 'portrait-fr.jpg'
}

describe('translateMaterial', () => {
  it('replaces the landscape description', () => {
    const material = { 1: new Card() }
    const i18n = { 1: new CardFr() }
    translateMaterial(material, i18n)
    expect(material[1]).toBe(i18n[1])
  })

  it('translates only what the portrait does not redefine, however many times it is called', () => {
    const material = { 1: new Card() }
    const portrait = { 1: new PortraitCard() }
    const i18n = { 1: new CardFr() }
    for (let i = 0; i < 2; i++) {
      translateMaterial(material, i18n, portrait)
      expect(portrait[1]).toBeInstanceOf(PortraitCard)
      expect({ ...portrait[1] }).toEqual({
        width: 9, image: 'portrait.jpg', backImage: 'back-fr.jpg', images: { 1: 'one-fr.jpg', 2: 'portrait-two.jpg' }
      })
    }
  })

  it('leaves out the types the portrait does not have', () => {
    const portrait = {}
    translateMaterial({ 1: new Card() }, { 1: new CardFr() }, portrait)
    expect(portrait).toEqual({})
  })

  it('uses the translated descriptions of the portrait', () => {
    const portrait = { 1: new PortraitCard() }
    const portraitI18n = { 1: new PortraitCardFr() }
    translateMaterial({ 1: new Card() }, { 1: new CardFr() }, portrait, portraitI18n)
    expect(portrait[1]).toBe(portraitI18n[1])
  })
})
