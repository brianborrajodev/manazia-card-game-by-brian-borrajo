import { Navigate, useLocation, useParams } from 'react-router-dom'
import { InitialSelectionPage, type InitialCard, GUEST_DECKS_STORAGE_KEY } from '../pages/InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'

export function ModeDeckBuilderRoute() {
  const { mode } = useParams()
  const location = useLocation()
  if (mode !== 'ai' && mode !== 'pvp') return <Navigate to="/lobby" replace />
  const difficulty = (location.state as { difficulty?: AIDifficulty } | null)?.difficulty
  if (mode === 'ai' && !difficulty) return <Navigate to="/ai/difficulty" replace />
  const decks: Array<InitialCard[] | null> = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(GUEST_DECKS_STORAGE_KEY) ?? '[]') as Array<InitialCard[] | null>
    } catch {
      return []
    }
  })()
  const slotIndex = decks.findIndex((deck) => Boolean(deck?.length))
  const initialDeck = slotIndex >= 0 ? decks[slotIndex] ?? undefined : undefined
  return <InitialSelectionPage
    playerNames={['Mazo de invitado', '']}
    guestDeckOnly
    initialDeck={initialDeck}
    guestSlotIndex={slotIndex >= 0 ? slotIndex : 0}
    guestReturnTo={mode === 'ai' ? '/local/ai/deck-confirmed' : '/local/setup'}
    guestBackTo={mode === 'ai' ? '/ai/difficulty' : '/lobby'}
    guestDifficulty={difficulty}
  />
}
