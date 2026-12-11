import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { InitialCard } from './InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'

export function AIDeckConfirmationPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { difficulty?: AIDifficulty; playerDeck?: InitialCard[] } | null
  if (!state?.difficulty || !state.playerDeck?.length) return <Navigate to="/ai/difficulty" replace />

  return (
    <main className="opening-screen ai-deck-confirmation-screen has-global-navbar box-border min-h-svh px-8 pb-12 text-[#f2e8d2] max-[680px]:px-4 max-[680px]:pb-8">
      <section className="opening-content deck-confirmation-page">
        <p className="opening-eyebrow">Mazo confirmado · modo vs IA</p>
        <h1>Tu mazo está listo</h1>
        <p className="opening-instructions">Tu mazo de 10 cartas está preparado para enfrentarte a la IA en dificultad {state.difficulty}.<br/>
          Continúa para ver tu mano inicial
        </p>
        <button
          className="opening-confirm ai-deck-confirmation-button"
          type="button"
          onClick={() => navigate('/local/selection', { state: {
            playerNames: ['Jugador', `IA · ${state.difficulty}`],
            aiDifficulty: state.difficulty,
            playerDeck: state.playerDeck,
          } })}
        >Ver mano</button>
      </section>
    </main>
  )
}
