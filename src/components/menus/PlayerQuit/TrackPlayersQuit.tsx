import { Player, useGameSelector } from '@gamepark/react-client'
import { useEffect, useState } from 'react'
import { PlayerQuitDialog } from './PlayerQuitDialog'

export const TrackPlayersQuit = () => {
  const players = useGameSelector((state) => state.players)
  return <>{players.map(player => <TrackPlayerQuit key={player.id} player={player}/>)}</>
}

const TrackPlayerQuit = ({ player }: { player: Player }) => {
  const [open, setOpen] = useState(false)
  const [alreadyQuit] = useState(player.quit)
  useEffect(() => {
    if (!alreadyQuit && player.quit) setOpen(true)
  }, [player.quit])
  if (!player.quit) return null
  return <PlayerQuitDialog player={player} open={open} onClose={() => setOpen(false)}/>
}
