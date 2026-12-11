import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import aiSetupBackground from '../assets/images/backgrounds/jugador-vs-ia.jpg'
import localPvpBackground from '../assets/images/backgrounds/jugador-vs-jugador-page.jpg'
import type { InitialCard } from './InitialSelectionPage'
import { GUEST_DECKS_STORAGE_KEY } from './InitialSelectionPage'
import { BackButton } from '../components/BackButton'

export function DeckCollectionPage() {
  const { mode } = useParams()
  const navigate = useNavigate()
  const [guestDecks] = useState<Array<InitialCard[] | null>>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(GUEST_DECKS_STORAGE_KEY) ?? '[]') as Array<InitialCard[] | null>
      return Array.from({ length: 10 }, (_, index) => saved[index] ?? null)
    } catch {
      return Array.from({ length: 10 }, () => null)
    }
  })
  const firstDeckSlot = guestDecks.findIndex((deck) => Boolean(deck))
  const [selectedSlot, setSelectedSlot] = useState<number | null>(firstDeckSlot >= 0 ? firstDeckSlot : null)
  const isAI = mode === 'ai'
  if (mode !== 'ai' && mode !== 'pvp') return <Navigate to="/lobby" replace />

  function startCreatingDeck() {
    navigate('/guest/deck-builder', { state: { guestDeckOnly: true, guestSlotIndex: selectedSlot, guestReturnTo: isAI ? '/ai/difficulty' : '/local/setup', guestBackTo: `/decks/${mode}` } })
  }

  function useSelectedDeck() {
    const deck = selectedSlot === null ? null : guestDecks[selectedSlot]
    if (!deck) return
    navigate('/guest/deck-builder', { state: { guestDeckOnly: true, initialDeck: deck, guestSlotIndex: selectedSlot, guestReturnTo: isAI ? '/ai/difficulty' : '/local/setup', guestBackTo: `/decks/${mode}` } })
  }

  return (
    <main className="setup-screen deck-collection-screen relative box-border grid min-h-svh place-items-center bg-cover bg-center py-6" style={{ backgroundImage: `url(${isAI ? aiSetupBackground : localPvpBackground})` }}>
      <div className="setup-shade" />
      <section className="account-decks-panel">
        <BackButton className="lobby-back setup-back" fallback="/lobby" label="← Volver a modos" />
        <p className="eyebrow">{isAI ? 'Jugador vs IA' : 'Jugador vs Jugador'}</p>
        <h1>Mis mazos</h1>
        <p className="deck-collection-intro">Elige uno de tus mazos o pulsa un espacio vacío para crear otro. Puedes tener hasta 10.</p>
        <p className="guest-deck-notice">Mazos de invitado: disponibles solo durante esta sesión, sin guardado permanente.</p>
        <div className="account-deck-slots">
          {Array.from({ length: 10 }, (_, index) => (
            <button key={index} className={`account-deck-slot${selectedSlot === index ? ' account-deck-slot-active' : ''}${guestDecks[index] ? ' account-deck-slot-has-deck' : ''}`} type="button" onClick={() => setSelectedSlot(index)}>
              <span className="account-deck-number">{String(index + 1).padStart(2, '0')}</span>
              {guestDecks[index] ? <>
                <span className="account-deck-plus" aria-hidden="true">▤</span>
                <strong>{index === 0 ? 'Mazo inicial' : `Mazo ${index + 1}`}</strong>
                <small>{guestDecks[index]?.length} cartas · invitado</small>
              </> : <>
                <span className="account-deck-plus" aria-hidden="true">+</span>
                <strong>Mazo vacío</strong>
                <small>Crear mazo</small>
              </>}
            </button>
          ))}
        </div>
        {selectedSlot !== null && (
          <div className="create-deck-prompt" role="status">
            {guestDecks[selectedSlot] ? <>
              <span>Espacio {selectedSlot + 1} · {guestDecks[selectedSlot]?.map((card) => card.name).slice(0, 4).join(', ')}{(guestDecks[selectedSlot]?.length ?? 0) > 4 ? '…' : ''}</span>
              <button className="action-button action-primary" type="button" onClick={useSelectedDeck}>Jugar modo</button>
            </> : <>
              <span>Espacio {selectedSlot + 1} vacío. Crea un mazo temporal para jugar.</span>
              <button className="action-button action-primary" type="button" onClick={startCreatingDeck}>Crear nuevo mazo</button>
            </>}
          </div>
        )}
      </section>
    </main>
  )
}
