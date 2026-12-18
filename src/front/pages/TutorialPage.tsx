import { useLocation } from 'react-router-dom'
import { LocalDuelPage } from './LocalDuelPage'
import { createDeveloperTestCardCollection } from './InitialSelectionPage'
import type { InitialCard, InitialPlayer } from './InitialSelectionPage'

function createTutorialPlayer(name: string, playerIndex: number): InitialPlayer {
  const cards = createDeveloperTestCardCollection().slice(0, 13)
  const withTutorialId = (card: InitialCard, cardIndex: number, zone: 'hand' | 'deck'): InitialCard => ({
    ...card,
    id: `tutorial-${playerIndex}-${zone}-${cardIndex + 1}`,
    displayId: `${playerIndex === 0 ? 'A' : 'B'}-${String(zone === 'hand' ? cardIndex + 1 : cardIndex + 4).padStart(2, '0')}`,
  })
  return {
    name,
    hand: cards.slice(0, 3).map((card, index) => withTutorialId(card, index, 'hand')),
    deck: cards.slice(3).map((card, index) => withTutorialId(card, index, 'deck')),
  }
}

const tutorialPlayers: [InitialPlayer, InitialPlayer] = [
  createTutorialPlayer('Tú', 0),
  createTutorialPlayer('Guía', 1),
]

export function TutorialPage() {
  const location = useLocation()
  const guestEntryFlow = (location.state as { source?: string } | null)?.source === 'guest-entry'
  return <LocalDuelPage initialPlayers={tutorialPlayers} aiDifficulty="Fácil" tutorialMode tutorialReturnToGuest={guestEntryFlow} />
}
