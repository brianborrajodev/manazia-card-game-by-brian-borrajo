import { useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { LocalDuelPage } from '../pages/LocalDuelPage'
import { loadDuelSetup, saveDuelSetup } from '../utils/duelSetupStorage'
import type { DuelSetupPayload } from '../utils/duelSetupStorage'

export function LocalDuelRoute() {
  const location = useLocation()
  const state = location.state as DuelSetupPayload | null
  const players = state?.players
  const aiDifficulty = state?.aiDifficulty
  const incomingSetup = useMemo<DuelSetupPayload | null>(
    () => (players?.[0] && players[1] ? { players, aiDifficulty } : null),
    [players, aiDifficulty],
  )

  useEffect(() => {
    if (incomingSetup) saveDuelSetup(incomingSetup)
  }, [incomingSetup])

  const setup = incomingSetup ?? loadDuelSetup()
  if (!setup) return null
  return <LocalDuelPage initialPlayers={setup.players} aiDifficulty={setup.aiDifficulty} />
}
