// @vitest-environment jsdom
import { GamePageState } from '@gamepark/react-client'
import { describe, expect, it } from 'vitest'
import { getPreviewState } from './previewState'

const state = { players: [{ id: 1 }, { id: 2 }, { id: 3 }], playerId: 2, failures: [] } as unknown as GamePageState

describe('getPreviewState', () => {
  it('leaves the state of the game as it is', () => {
    const before = structuredClone(state)
    getPreviewState(state, 'lastPlayer')
    expect(state).toEqual(before)
  })

  it('leaves the player alone when they are the last one', () => {
    expect(getPreviewState(state, 'lastPlayer').players.map(player => !!player.quit)).toEqual([true, false, true])
  })

  it('waits for one opponent, who can be ejected or not yet', () => {
    for (const id of ['menu', 'eject', 'ejectSoon'] as const) {
      const { players, options } = getPreviewState(state, id)
      expect(players.filter(player => player.time!.playing).map(player => player.id)).toEqual([1])
      expect(-players[0].time!.availableTime! > options!.maxExceedTime).toBe(id !== 'ejectSoon')
    }
  })

  it('shows a spectator what the first player would see', () => {
    expect(getPreviewState({ ...state, playerId: undefined }, 'giveUp').playerId).toBe(1)
  })
})
