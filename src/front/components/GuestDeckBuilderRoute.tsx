import { useLocation } from 'react-router-dom'
import { InitialSelectionPage, type InitialCard } from '../pages/InitialSelectionPage'

export function GuestDeckBuilderRoute() {
  const location = useLocation()
  const state = location.state as { initialDeck?: InitialCard[]; guestSlotIndex?: number; guestReturnTo?: string; guestBackTo?: string } | null
  return <InitialSelectionPage
    playerNames={['Mazo inicial', '']}
    guestDeckOnly
    initialDeck={state?.initialDeck}
    guestSlotIndex={state?.guestSlotIndex}
    guestReturnTo={state?.guestReturnTo}
    guestBackTo={state?.guestBackTo}
  />
}
