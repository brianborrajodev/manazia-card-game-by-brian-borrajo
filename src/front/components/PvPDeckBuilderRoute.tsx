import { Navigate, useLocation } from 'react-router-dom'
import { InitialSelectionPage } from '../pages/InitialSelectionPage'

export function PvPDeckBuilderRoute() {
  const location = useLocation()
  const state = location.state as { playerNames?: [string, string] } | null
  if (!state?.playerNames?.[0] || !state.playerNames[1]) return <Navigate to="/local/setup" replace />
  return <InitialSelectionPage playerNames={state.playerNames} pvpDeckBuilderOnly />
}
