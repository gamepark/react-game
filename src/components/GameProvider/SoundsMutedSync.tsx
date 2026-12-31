import { muteSounds, soundsMuted, unmuteSounds, useGameDispatch } from '@gamepark/react-client'
import { useEffect } from 'react'

/**
 * Applies the mute button pressed in another tab to this one.
 *
 * The choice is saved in the localStorage, but each tab only reads it when it loads. A player with several games
 * open muted one of them and kept hearing the others — the bell of a tab in the background rings at full volume.
 * The `storage` event is only sent to the other tabs, never to the one that wrote, so there is no loop.
 */
export const SoundsMutedSync = () => {
  const dispatch = useGameDispatch()
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      // A null key means the whole storage was cleared
      if (event.key !== null && event.key !== 'soundsMuted') return
      dispatch(soundsMuted() ? muteSounds() : unmuteSounds())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [dispatch])
  return null
}
