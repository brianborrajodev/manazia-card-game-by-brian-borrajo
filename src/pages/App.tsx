import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import loginArtwork from '../../docs/design/manazia-login-page.png'
import lobbyArtwork from '../../docs/design/manazia-after-login-page.png'
import { InitialSelectionPage } from './InitialSelectionPage'
import type { InitialPlayer } from './InitialSelectionPage'
import { LocalDuelPage } from './LocalDuelPage'
import '../styles/App.css'

function WelcomePage() {
  return (
    <main className="welcome-screen" style={{ backgroundImage: `url(${loginArtwork})` }}>
      <div className="welcome-vignette" />
      <section className="welcome-content" aria-labelledby="brand-title">
        <p className="eyebrow">Un juego de cartas y destino</p>
        <h1 id="brand-title">MANAZIA</h1>
        <div className="ornament" aria-hidden="true"><span /></div>
        <p className="tagline">Tu leyenda comienza con una carta.</p>
        <p className="intro">Elige cómo entrar al mundo de Manazia.</p>
        <nav className="welcome-actions" aria-label="Acceso al juego">
          <Link className="action-button action-primary" to="/guest">Jugar como invitado</Link>
          <Link className="action-button action-secondary" to="/login">Iniciar sesión / Registrarse</Link>
        </nav>
      </section>
      <span className="screen-corner corner-left" aria-hidden="true" />
      <span className="screen-corner corner-right" aria-hidden="true" />
    </main>
  )
}

function LoginPage() {
  return (
    <main className="simple-screen">
      <section className="simple-card">
        <p className="eyebrow">Tu leyenda te espera</p>
        <h1>Iniciar sesión</h1>
        <p className="intro">Accede a tu cuenta para continuar tu aventura.</p>
        <form className="login-form" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="email">Correo electrónico</label>
          <input id="email" name="email" type="email" autoComplete="email" placeholder="nombre@ejemplo.com" required />
          <label htmlFor="password">Contraseña</label>
          <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" required />
          <button className="action-button action-primary" type="submit">Entrar</button>
        </form>
        <p className="form-note">El acceso a cuentas estará disponible próximamente.</p>
        <Link className="back-link" to="/">Volver al inicio</Link>
      </section>
    </main>
  )
}

function GuestPage() {
  return <Navigate to="/lobby" replace />
}

function LobbyPage() {
  return (
    <main className="lobby-screen" style={{ backgroundImage: `url(${lobbyArtwork})` }}>
      <div className="lobby-shade" />
      <header className="lobby-header">
        <Link className="lobby-back" to="/">← <span>Volver</span></Link>
        <Link className="lobby-brand" to="/" aria-label="Manazia, inicio">MANAZIA</Link>
        <span className="header-spacer" />
      </header>
      <div className="lobby-divider"><span /></div>
      <section className="lobby-content" aria-labelledby="lobby-title">
        <h1 id="lobby-title">Elige tu duelo</h1>
        <p className="lobby-subtitle">Elige cómo quieres librar tu próximo duelo.</p>
        <div className="mode-grid">
          <article className="mode-card mode-ai">
            <div className="mode-art"><span className="mode-number">01</span></div>
            <div className="mode-copy">
              <p className="mode-kicker">Pon a prueba tu estrategia</p>
              <h2>Jugador vs IA</h2>
              <p>Enfréntate a la inteligencia artificial<br />y elige su nivel de dificultad.</p>
              <Link className="action-button action-primary" to="/ai/difficulty">Elegir dificultad</Link>
            </div>
          </article>
          <article className="mode-card mode-local">
            <div className="mode-art"><span className="mode-number">02</span></div>
            <div className="mode-copy">
              <p className="mode-kicker">Comparte el desafío</p>
              <h2>Jugador vs Jugador</h2>
              <p>Dos jugadores, un mismo dispositivo.<br />Construyan sus mazos y jueguen por turnos.</p>
              <Link className="action-button action-primary" to="/local/setup">Jugar 1 vs 1</Link>
            </div>
          </article>
        </div>
        <footer className="lobby-footer">Domina los elementos. Escribe tu destino.</footer>
      </section>
    </main>
  )
}

function AIDifficultyPage() {
  return (
    <main className="setup-screen" style={{ backgroundImage: `url(${loginArtwork})` }}>
      <div className="setup-shade" />
      <section className="setup-card difficulty-card">
        <Link className="lobby-back setup-back" to="/lobby">← <span>Volver a modos</span></Link>
        <p className="eyebrow">Jugador vs IA</p>
        <h1>Elige la dificultad</h1>
        <p className="intro">Cada nivel cambia la estrategia de tu rival.</p>
        <div className="difficulty-options">
          {(['Fácil', 'Medio', 'Difícil'] as const).map((difficulty) => (
            <Link key={difficulty} className="action-button action-primary" to="/ai/setup" state={{ difficulty }}>{difficulty}</Link>
          ))}
        </div>
      </section>
    </main>
  )
}

function LocalSetupPage() {
  const navigate = useNavigate()
  const [playerA, setPlayerA] = useState('Jugador A')
  const [playerB, setPlayerB] = useState('Jugador B')
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nameA = playerA.trim()
    const nameB = playerB.trim()
    if (!nameA || !nameB) {
      setError('Escribe un nombre para ambos jugadores.')
      return
    }
    navigate('/local/selection', { state: { playerNames: [nameA, nameB] } })
  }

  return (
    <main className="setup-screen" style={{ backgroundImage: `url(${loginArtwork})` }}>
      <div className="setup-shade" />
      <section className="setup-card">
        <Link className="lobby-back setup-back" to="/lobby">← <span>Volver a modos</span></Link>
        <p className="eyebrow">Duelo local · 1 contra 1</p>
        <h1>Prepara el duelo</h1>
        <p className="intro">Define los nombres de los dos participantes.</p>
        <form className="player-form" onSubmit={handleSubmit}>
          <label htmlFor="player-a">Jugador A</label>
          <input id="player-a" name="playerA" value={playerA} onChange={(event) => { setPlayerA(event.target.value); setError('') }} placeholder="Nombre del jugador A" maxLength={24} required />
          <label htmlFor="player-b">Jugador B</label>
          <input id="player-b" name="playerB" value={playerB} onChange={(event) => { setPlayerB(event.target.value); setError('') }} placeholder="Nombre del jugador B" maxLength={24} required />
          <button className="action-button action-primary" type="submit">Continuar</button>
        </form>
        {error && <p className="setup-error" role="alert">{error}</p>}
      </section>
    </main>
  )
}

function AISetupPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const difficulty = (location.state as { difficulty?: AIDifficulty } | null)?.difficulty
  const [playerName, setPlayerName] = useState('Jugador')
  if (!difficulty) return <Navigate to="/ai/difficulty" replace />
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate('/local/selection', { state: { playerNames: [playerName.trim() || 'Jugador', `IA · ${difficulty}`], aiDifficulty: difficulty } })
  }
  return (
    <main className="setup-screen" style={{ backgroundImage: `url(${loginArtwork})` }}>
      <div className="setup-shade" />
      <section className="setup-card">
        <Link className="lobby-back setup-back" to="/ai/difficulty">← <span>Cambiar dificultad</span></Link>
        <p className="eyebrow">Jugador vs IA · {difficulty}</p>
        <h1>Prepara tu duelo</h1>
        <p className="intro">Elige tu nombre y construye tu mazo. La IA preparará el suyo automáticamente.</p>
        <form className="player-form" onSubmit={handleSubmit}>
          <label htmlFor="ai-player">Tu nombre</label>
          <input id="ai-player" value={playerName} onChange={(event) => setPlayerName(event.target.value)} maxLength={24} required />
          <button className="action-button action-primary" type="submit">Elegir mazo</button>
        </form>
      </section>
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/guest" element={<GuestPage />} />
      <Route path="/lobby" element={<LobbyPage />} />
      <Route path="/ai/difficulty" element={<AIDifficultyPage />} />
      <Route path="/ai/setup" element={<AISetupPage />} />
      <Route path="/local/setup" element={<LocalSetupPage />} />
      <Route path="/local/selection" element={<InitialSelectionRoute />} />
      <Route path="/local/game" element={<LocalDuelRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function InitialSelectionRoute() {
  const location = useLocation()
  const state = location.state as { playerNames?: [string, string]; aiDifficulty?: AIDifficulty } | null
  if (!state?.playerNames?.[0] || !state.playerNames[1]) return <Navigate to="/local/setup" replace />
  return <InitialSelectionPage playerNames={state.playerNames} aiDifficulty={state.aiDifficulty} />
}

function LocalDuelRoute() {
  const location = useLocation()
  const state = location.state as { players?: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty } | null
  if (!state?.players?.[0] || !state.players[1]) return <Navigate to="/local/setup" replace />
  return <LocalDuelPage initialPlayers={state.players} aiDifficulty={state.aiDifficulty} />
}

export type AIDifficulty = 'Fácil' | 'Medio' | 'Difícil'

export default App
