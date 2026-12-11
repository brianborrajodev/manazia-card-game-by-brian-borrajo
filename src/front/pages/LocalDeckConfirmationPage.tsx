import { useLocation, useNavigate, Navigate } from 'react-router-dom'
import type { InitialCard } from './InitialSelectionPage'

type ConfirmationState = {
  playerNames?: [string, string]
  playerDecks?: [InitialCard[], InitialCard[]]
}

export function LocalDeckConfirmationPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as ConfirmationState | null
  if (!state?.playerNames?.[0] || !state.playerNames[1] || !state.playerDecks?.[0]?.length || !state.playerDecks[1]?.length) {
    return <Navigate to="/local/setup" replace />
  }
  const playerNames = state.playerNames
  const playerDecks = state.playerDecks

  function renderDeckPanel(playerIndex: 0 | 1) {
    const deck = playerDecks[playerIndex]
    return (
      <section className="pvp-confirmed-deck" key={`deck-${playerIndex}`}>
        <div className="pvp-confirmed-deck-heading">
          <h2>{playerNames[playerIndex]}</h2>
          <button
            className="action-button action-secondary"
            type="button"
            onClick={() => navigate('/local/pvp/deck-edit', { state: { playerNames, playerDecks, playerIndex } })}
          >Editar mazo</button>
        </div>
        <ol>
          {deck.map((card) => <li key={card.id}><span>{card.name}</span><b>{card.mana} maná</b></li>)}
        </ol>
        <svg className="confirmed-deck-status" viewBox="0 0 160 100" role="img" aria-label={`Mazo de ${playerNames[playerIndex]} confirmado`}>
          <rect x="18" y="5" width="124" height="58" rx="8" />
          <circle cx="80" cy="34" r="15" />
          <path d="m73 34 5 5 10-11" />
          <text x="80" y="88" textAnchor="middle">{`JUGADOR ${playerIndex + 1}`}</text>
        </svg>
      </section>
    )
  }

  return (
    <main className="opening-screen has-global-navbar box-border min-h-svh px-8 pb-12 text-[#f2e8d2] max-[680px]:px-4 max-[680px]:pb-8">
      <div className="pvp-deck-confirmation-layout">
        {renderDeckPanel(0)}
        <section className="opening-content deck-confirmation-page">
          <p className="opening-eyebrow">Mazos confirmados · jugador vs jugador</p>
          <h1>El duelo está listo</h1>
          <p className="opening-instructions">Revisen los mazos de ambos jugadores. Pueden editar cualquiera antes de empezar.</p>
          <button
            className="opening-confirm ai-deck-confirmation-button"
            type="button"
            onClick={() => navigate('/local/selection', { state: { playerNames, playerDecks } })}
          >Ver manos</button>
        </section>
        {renderDeckPanel(1)}
      </div>
    </main>
  )
}
