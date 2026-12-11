import { Link, useLocation } from 'react-router-dom'
import aiSetupBackground from '../assets/images/backgrounds/jugador-vs-ia.jpg'
import type { InitialCard } from './InitialSelectionPage'

export function AIDifficultyPage() {
  const location = useLocation()
  const state = location.state as { playerDeck?: InitialCard[] } | null
  return (
    <main className="setup-screen relative box-border grid min-h-svh place-items-center bg-cover bg-center py-6" style={{ backgroundImage: `url(${aiSetupBackground})` }}>
      <div className="setup-shade" />
      <section className="setup-card difficulty-card">
        <p className="eyebrow">Jugador vs IA</p>
        <h1>Elige la dificultad</h1>
        <p className="intro">Cada nivel cambia la estrategia de tu rival.</p>
        <div className="difficulty-options">
          {(['Fácil', 'Medio', 'Difícil'] as const).map((difficulty) => (
            <Link
              key={difficulty}
              className={`action-button action-primary difficulty-option difficulty-${difficulty === 'Fácil' ? 'easy' : difficulty === 'Medio' ? 'medium' : 'hard'}`}
              to="/local/ai/deck-builder"
              state={{ difficulty, playerDeck: state?.playerDeck }}
            >{difficulty}</Link>
          ))}
        </div>
      </section>
    </main>
  )
}
