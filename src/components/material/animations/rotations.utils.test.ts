// @ts-nocheck
import { describe, expect, it } from 'vitest'
import { isTurnedOver, mirrorTransforms } from './rotations.utils'

describe('mirrorTransforms', () => {
  it('mirrors what a hand asks for, keeping the list the length it was', () => {
    const hover = ['translateY(-2em)', 'translateZ(10em)', 'rotateZ(-4deg)', 'scale(2)']
    expect(mirrorTransforms(hover)).toEqual(['translateY(-2em)', 'translateZ(-10em)', 'rotateZ(4deg)', 'scale(2)'])
  })

  it('leaves y, rotateY and every scale alone', () => {
    expect(mirrorTransforms(['translateY(3em)', 'rotateY(30deg)', 'scaleX(2)', 'scale3d(1, 2, 3)', 'perspective(100em)'])).toEqual([
      'translateY(3em)',
      'rotateY(30deg)',
      'scaleX(2)',
      'scale3d(1, 2, 3)',
      'perspective(100em)'
    ])
  })

  it('flips the sign of x and z, and of the angles around them', () => {
    expect(mirrorTransforms(['translateX(1.5em)', 'translateZ(-2em)', 'rotateX(10deg)', 'rotateZ(0.5rad)', 'rotate(90deg)'])).toEqual([
      'translateX(-1.5em)',
      'translateZ(2em)',
      'rotateX(-10deg)',
      'rotateZ(-0.5rad)',
      'rotate(-90deg)'
    ])
  })

  it('handles the compound translations and the arbitrary axis', () => {
    expect(mirrorTransforms(['translate(1em, 2em)', 'translate(3em)', 'translate3d(1em, 2em, 3em)', 'rotate3d(1, 2, 3, 45deg)'])).toEqual([
      'translate(-1em, 2em)',
      'translate(-3em)',
      'translate3d(-1em, 2em, -3em)',
      'rotate3d(-1, 2, -3, 45deg)'
    ])
  })

  it('gives up on anything it cannot mirror, so the caller can wrap instead', () => {
    expect(mirrorTransforms(['translateZ(calc(1em + 2px))'])).toBeUndefined()
    expect(mirrorTransforms(['matrix(1, 0, 0, 1, 0, 0)'])).toBeUndefined()
    expect(mirrorTransforms(['skewX(10deg)'])).toBeUndefined()
    expect(mirrorTransforms(['translateZ(var(--x))'])).toBeUndefined()
  })

  it('is its own inverse', () => {
    const hover = ['translateY(-2em)', 'translateZ(10em)', 'rotateZ(-4deg)', 'scale(2)']
    expect(mirrorTransforms(mirrorTransforms(hover))).toEqual(hover)
  })
})

describe('isTurnedOver', () => {
  it('sees the front of an item that only moves, scales or turns flat on the table', () => {
    expect(isTurnedOver([])).toBe(false)
    expect(isTurnedOver(['translate3d(1em, calc(2em - var(--scroll)), 0.1em)', 'rotateZ(180deg)', 'scale(0.5)'])).toBe(false)
  })

  it('sees the back after a half turn, whatever the axis and the unit', () => {
    expect(isTurnedOver(['translate(1em, 2em)', 'rotateY(180deg)'])).toBe(true)
    expect(isTurnedOver(['rotateY(-180deg)', 'scale(2)'])).toBe(true)
    expect(isTurnedOver(['rotateX(0.5turn)'])).toBe(true)
    expect(isTurnedOver([`rotateY(${Math.PI}rad)`])).toBe(true)
  })

  it('counts every rotation: the one of the locator and the one of the item', () => {
    expect(isTurnedOver(['rotateY(180deg)', 'translateZ(1em)', 'rotateY(180deg)'])).toBe(false)
    expect(isTurnedOver(['rotateX(-20deg)', 'rotateZ(90deg)', 'rotateY(180deg)'])).toBe(true)
  })

  it('does not decide for what it cannot read, nor for an item seen edge-on', () => {
    expect(isTurnedOver(['rotateY(var(--turn))'])).toBeUndefined()
    expect(isTurnedOver(['rotate3d(0, 1, 0, 180deg)'])).toBeUndefined()
    expect(isTurnedOver(['rotateY(90deg)'])).toBeUndefined()
  })
})
