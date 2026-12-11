import { Navigate, useLocation } from 'react-router-dom'
import { InitialSelectionPage, type InitialCard } from './InitialSelectionPage'

type EditState = {
  playerNames?: [string, string]
  playerDecks?: [InitialCard[], InitialCard[]]
  playerIndex?: 0 | 1
}

export function LocalDeckEditPage() {
  const location = useLocation()
  const state = location.state as EditState | null
  if (!state?.playerNames?.[0] || !state.playerNames[1] || !state.playerDecks?.[0]?.length || !state.playerDecks[1]?.length || state.playerIndex === undefined) {
    return <Navigate to="/local/setup" replace />
  }
  return <InitialSelectionPage
    playerNames={state.playerNames}
    pvpDeckBuilderOnly
    pvpEditPlayerIndex={state.playerIndex}
    playerDecks={state.playerDecks}
  />
}
