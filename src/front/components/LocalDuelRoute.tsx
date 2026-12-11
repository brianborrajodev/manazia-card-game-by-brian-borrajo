import { Navigate, useLocation } from 'react-router-dom'
import { LocalDuelPage } from '../pages/LocalDuelPage'
import type { InitialPlayer } from '../pages/InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'

export function LocalDuelRoute() {
  const location = useLocation()
  const state = location.state as { players?: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty } | null
  if (!state?.players?.[0] || !state.players[1]) return <Navigate to="/local/setup" replace />
  return <LocalDuelPage initialPlayers={state.players} aiDifficulty={state.aiDifficulty} />
}
