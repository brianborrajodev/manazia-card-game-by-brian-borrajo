import { Link, useLocation } from 'react-router-dom'
import aiSetupBackgroundVideo from '../assets/videos/backgrounds/jugador-vs-ia.mp4'
import aiSetupPoster from '../assets/images/backgrounds/jugador-vs-ia.jpg'
import type { InitialCard } from './InitialSelectionPage'

export function AIDifficultyPage() {
  const location = useLocation()
  const state = location.state as { playerDeck?: InitialCard[] } | null
  return (
    <main className="setup-screen mobile-fixed-entry relative box-border grid min-h-svh place-items-center overflow-hidden bg-cover bg-center py-6">
      <video className="setup-background-video" src={aiSetupBackgroundVideo} poster={aiSetupPoster} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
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
