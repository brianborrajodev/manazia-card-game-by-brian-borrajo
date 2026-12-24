import { useLocation } from 'react-router-dom'
import { InitialSelectionPage, type InitialCard } from './InitialSelectionPage'

type EditState = {
  playerNames: [string, string]
  playerDecks: [InitialCard[], InitialCard[]]
  playerIndex: 0 | 1
}

export function LocalDeckEditPage() {
  const location = useLocation()
  const state = location.state as EditState
  return <InitialSelectionPage
    playerNames={state.playerNames}
    pvpDeckBuilderOnly
    pvpEditPlayerIndex={state.playerIndex}
    playerDecks={state.playerDecks}
  />
}
