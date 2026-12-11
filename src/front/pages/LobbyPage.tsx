import { Link } from 'react-router-dom'
import modeSelectorBackground from '../assets/images/backgrounds/mode-selector-bg.jpg'

export function LobbyPage() {
  return (
    <main className="lobby-screen" style={{ backgroundImage: `url(${modeSelectorBackground})` }}>
      <div className="lobby-shade" />
      <section className="lobby-content" aria-labelledby="lobby-title">
        <h1 id="lobby-title">Elige tu duelo</h1>
        <p className="lobby-subtitle">Escoge cómo quieres librar tu próximo duelo.</p>
        <div className="mode-grid">
          <Link className="mode-card mode-ai" to="/ai/difficulty" aria-label="Elegir modo Jugador vs IA">
            <div className="mode-art"><span className="mode-number">01</span></div>
            <div className="mode-copy">
              <p className="mode-kicker">Pon a prueba tu estrategia</p>
              <h2>Jugador vs IA</h2>
              <p>Enfréntate a la inteligencia artificial<br />y elige su nivel de dificultad.</p>
              <span className="action-button action-primary">Jugar modo</span>
            </div>
          </Link>
          <Link className="mode-card mode-local" to="/local/setup" aria-label="Elegir modo Jugador vs Jugador">
            <div className="mode-art"><span className="mode-number">02</span></div>
            <div className="mode-copy">
              <p className="mode-kicker">Comparte el desafío</p>
              <h2>Jugador vs Jugador</h2>
              <p>Dos jugadores, un mismo dispositivo.<br />Construyan sus mazos y jueguen por turnos.</p>
              <span className="action-button action-primary">Jugar modo</span>
            </div>
          </Link>
          <Link className="mode-card mode-developer" to="/local/dev-field" aria-label="Elegir campo de pruebas para desarrolladores">
            <div className="mode-art"><span className="mode-number">03</span></div>
            <div className="mode-copy">
              <p className="mode-kicker">Herramientas de desarrollo</p>
              <h2>Campo de pruebas</h2>
              <p>Añade cualquier carta sin coste al campo de cualquiera de los dos jugadores.</p>
              <span className="action-button action-primary">Abrir campo</span>
            </div>
          </Link>
        </div>
        <footer className="lobby-footer">Domina los elementos. Escribe tu destino.</footer>
      </section>
    </main>
  )
}
