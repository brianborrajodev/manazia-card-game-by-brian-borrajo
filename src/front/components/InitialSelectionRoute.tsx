import { useLocation } from 'react-router-dom'
import { InitialSelectionPage, type InitialCard } from '../pages/InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'

export function InitialSelectionRoute() {
  const location = useLocation()
  const state = location.state as {
    playerNames: [string, string]
    aiDifficulty?: AIDifficulty
    playerDeck?: InitialCard[]
    playerDecks?: [InitialCard[], InitialCard[]]
    quickStartAI?: boolean
  } | null
  return <InitialSelectionPage
    playerNames={state!.playerNames}
    aiDifficulty={state!.aiDifficulty}
    playerDeck={state!.playerDeck}
    playerDecks={state!.playerDecks}
    quickStartAI={state!.quickStartAI}
  />
}
