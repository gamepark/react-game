import { OptionsSpecV2 } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
import { selectableValues, withoutStaleChoices } from './newGameOptions'

const spec: OptionsSpecV2 = {
  specVersion: 2,
  players: { min: 2, max: 4 },
  options: {
    scenario: {
      kind: 'enum',
      values: [
        { value: 1, requires: [{ option: 'box', values: [1] }] },
        { value: 2, requires: [{ option: 'box', values: [2] }] },
        { value: 3, playerCount: { min: 3 } }
      ]
    },
    box: { kind: 'enum', values: [1, 2] }
  }
}
const scenario = spec.options!.scenario

describe('selectableValues', () => {
  it('offers every value while the option they depend on is left to the spec', () => {
    expect(selectableValues(scenario, 3, {})).toEqual([1, 2, 3])
  })

  it('offers the values that fit the option they depend on', () => {
    expect(selectableValues(scenario, 3, { box: 2 })).toEqual([2, 3])
  })

  it('leaves out the values of another number of players', () => {
    expect(selectableValues(scenario, 2, {})).toEqual([1, 2])
  })
})

describe('withoutStaleChoices', () => {
  it('drops a choice that another one has made impossible, whatever their order in the spec', () => {
    expect(withoutStaleChoices(spec, 2, { scenario: 1, box: 2 })).toEqual({ box: 2 })
  })

  it('drops a choice of another number of players', () => {
    expect(withoutStaleChoices(spec, 2, { scenario: 3 })).toEqual({})
  })

  it('keeps the choices that fit together, and the dev options of the game', () => {
    expect(withoutStaleChoices(spec, 2, { scenario: 2, box: 2, fast: true })).toEqual({ scenario: 2, box: 2, fast: true })
  })
})
