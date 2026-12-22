import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { PaypalDonationButton } from '../components/PaypalDonationButton'
import modeSelectorBackgroundVideo from '../assets/videos/backgrounds/mode-selector-bg.mp4'
import modeSelectorPoster from '../assets/images/backgrounds/mode-selector-bg.jpg'
import tutorialModeVideo from '../assets/videos/backgrounds/background-tutorial.mp4'
import tutorialModePoster from '../assets/images/backgrounds/background-tutorial.jpg'
import aiModeVideo from '../assets/videos/backgrounds/jugador-vs-ia.mp4'
import aiModePoster from '../assets/images/backgrounds/jugador-vs-ia.jpg'
import localModeVideo from '../assets/videos/backgrounds/jugador-vs-jugador-page.mp4'
import localModePoster from '../assets/images/backgrounds/jugador-vs-jugador-page.jpg'

export function LobbyPage() {
  const tutorialVideoRef = useRef<HTMLVideoElement>(null)
  const aiVideoRef = useRef<HTMLVideoElement>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  function playTutorialVideo() {
    void tutorialVideoRef.current?.play().catch(() => undefined)
  }
  function stopTutorialVideo() {
    const video = tutorialVideoRef.current
    video?.pause()
    if (video) video.currentTime = 0
  }
  function playAIModeVideo() {
    void aiVideoRef.current?.play().catch(() => undefined)
  }
  function stopAIModeVideo() {
    const video = aiVideoRef.current
    video?.pause()
    if (video) video.currentTime = 0
  }
  function playLocalModeVideo() {
    void localVideoRef.current?.play().catch(() => undefined)
  }
  function stopLocalModeVideo() {
    const video = localVideoRef.current
    video?.pause()
    if (video) video.currentTime = 0
  }

  return (
    <main className="lobby-screen">
      <video className="lobby-background-video" src={modeSelectorBackgroundVideo} poster={modeSelectorPoster} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
      <div className="lobby-shade" />
      <section className="lobby-content" aria-labelledby="lobby-title">
        <h1 id="lobby-title">Elige tu modo</h1>
        <p className="lobby-subtitle">Escoge cómo quieres jugar o aprender a jugar.</p>
        <div className="mode-grid">
          <Link
            className="mode-card mode-tutorial"
            to="/tutorial"
            aria-label="Abrir tutorial de juego"
            onPointerEnter={playTutorialVideo}
            onPointerLeave={stopTutorialVideo}
            onFocus={playTutorialVideo}
            onBlur={stopTutorialVideo}
          >
            <div className="mode-art">
              <video ref={tutorialVideoRef} className="mode-art-video" src={tutorialModeVideo} poster={tutorialModePoster} preload="none" loop muted playsInline aria-hidden="true" tabIndex={-1} />
              <span className="mode-number">01</span>
            </div>
            <div className="mode-copy">
              <p className="mode-kicker">Aprende en el campo</p>
              <h2>Tutorial</h2>
              <p>Entra al campo de batalla y aprende a invocar cartas, usar maná y atacar.</p>
              <span className="action-button action-primary">Aprender a jugar</span>
            </div>
          </Link>
          <Link
            className="mode-card mode-ai"
            to="/ai/difficulty"
            aria-label="Elegir modo Jugador vs IA"
            onPointerEnter={playAIModeVideo}
            onPointerLeave={stopAIModeVideo}
            onFocus={playAIModeVideo}
            onBlur={stopAIModeVideo}
          >
            <div className="mode-art">
              <video ref={aiVideoRef} className="mode-art-video" src={aiModeVideo} poster={aiModePoster} preload="none" loop muted playsInline aria-hidden="true" tabIndex={-1} />
              <span className="mode-number">02</span>
            </div>
            <div className="mode-copy">
              <p className="mode-kicker">Pon a prueba tu estrategia</p>
              <h2>Jugador vs IA</h2>
              <p>Enfréntate a la inteligencia artificial<br />y elige su nivel de dificultad.</p>
              <span className="action-button action-primary">Jugar modo</span>
            </div>
          </Link>
          <Link
            className="mode-card mode-local"
            to="/local/setup"
            aria-label="Elegir modo Jugador vs Jugador"
            onPointerEnter={playLocalModeVideo}
            onPointerLeave={stopLocalModeVideo}
            onFocus={playLocalModeVideo}
            onBlur={stopLocalModeVideo}
          >
            <div className="mode-art">
              <video ref={localVideoRef} className="mode-art-video" src={localModeVideo} poster={localModePoster} preload="none" loop muted playsInline aria-hidden="true" tabIndex={-1} />
              <span className="mode-number">03</span>
            </div>
            <div className="mode-copy">
              <p className="mode-kicker">Comparte el desafío</p>
              <h2>Jugador vs Jugador</h2>
              <p>Dos jugadores, un mismo dispositivo.<br />Construyan sus mazos y jueguen por turnos.</p>
              <span className="action-button action-primary">Jugar modo</span>
            </div>
          </Link>
        </div>
        <footer className="lobby-footer">Domina los elementos. Escribe tu destino.</footer>
        <PaypalDonationButton className="lobby-donation" />
      <footer className="lobby-copyright-footer">© 2026 Manazia · Juego creado por Brian Borrajo Otalvaro</footer>
      </section>

    </main>
  )
}




