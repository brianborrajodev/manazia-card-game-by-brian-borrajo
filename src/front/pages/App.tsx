import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import welcomeArtwork from '../assets/images/backgrounds/manazia-login-page.jpg'
import welcomeBackgroundVideo from '../assets/images/backgrounds/manazia-login-page.mp4'
import modeSelectorBackground from '../assets/images/backgrounds/mode-selector-bg.jpg'
import guestModalBackground from '../assets/images/backgrounds/background-invitado-modal.jpeg'
import localPvpBackground from '../assets/images/backgrounds/jugador-vs-jugador-page.jpg'
import aiSetupBackground from '../assets/images/backgrounds/jugador-vs-ia.jpg'
import { SiteNavbar } from '../components/SiteNavbar'
import { InitialSelectionPage } from './InitialSelectionPage'
import { GUEST_DECKS_STORAGE_KEY } from './InitialSelectionPage'
import type { InitialCard, InitialPlayer } from './InitialSelectionPage'
import { LocalDuelPage } from './LocalDuelPage'
import { AppRoutes } from '../routes'
import '../styles/App.css'

function WelcomePage() {
  return (
    <main className="welcome-screen relative grid min-h-svh place-items-center overflow-hidden bg-[#090b0d] bg-cover bg-center text-[#eee8da]" style={{ backgroundImage: `url(${welcomeArtwork})` }}>
      <video className="welcome-background-video" src={welcomeBackgroundVideo} poster={welcomeArtwork} autoPlay muted loop playsInline aria-hidden="true" />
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
    <main className="simple-screen relative grid min-h-svh place-items-center overflow-hidden bg-[#090b0d] text-[#eee8da]">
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
        <BackButton className="back-link" fallback="/" label="Volver al inicio" />
      </section>
    </main>
  )
}

function GuestPage() {
  const navigate = useNavigate()
  return (
    <main className="setup-screen relative box-border grid min-h-svh place-items-center bg-cover bg-center py-6" style={{ backgroundImage: `url(${guestModalBackground})` }}>
      <div className="setup-shade" />
      <section className="setup-card guest-entry-card">
        <p className="eyebrow">Partida como invitado</p>
        <h1>Tu mazo inicial</h1>
        <p className="intro">Necesitarás un mazo de 10 cartas para jugar. Puedes crearlo ahora o hacerlo más tarde, al entrar en un modo.</p>
        <div className="guest-entry-actions">
          <button className="action-button action-primary" type="button" onClick={() => navigate('/guest/deck-builder', { state: { guestDeckOnly: true, guestSlotIndex: 0, guestReturnTo: '/lobby', guestBackTo: '/guest' } })}>Crear ahora</button>
          <button className="action-button action-secondary" type="button" onClick={() => { sessionStorage.removeItem(GUEST_DECKS_STORAGE_KEY); navigate('/lobby') }}>Crear después</button>
        </div>
        <p className="guest-deck-notice">Como invitado, el mazo estará disponible solo durante esta sesión.</p>
      </section>
    </main>
  )
}

function BackButton({ fallback, className, label }: { fallback: string; className: string; label: string }) {
  const navigate = useNavigate()
  return <button className={`back-navigation ${className}`} type="button" onClick={() => navigate(fallback)}>{label}</button>
}

function LobbyPage() {
  return (
    <main className="lobby-screen" style={{ backgroundImage: `url(${modeSelectorBackground})` }}>
      <div className="lobby-shade" />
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
              <Link className="action-button action-primary" to="/ai/difficulty">Jugar modo</Link>
            </div>
          </article>
          <article className="mode-card mode-local">
            <div className="mode-art"><span className="mode-number">02</span></div>
            <div className="mode-copy">
              <p className="mode-kicker">Comparte el desafío</p>
              <h2>Jugador vs Jugador</h2>
              <p>Dos jugadores, un mismo dispositivo.<br />Construyan sus mazos y jueguen por turnos.</p>
              <Link className="action-button action-primary" to="/local/setup">Jugar modo</Link>
            </div>
          </article>
        </div>
        <footer className="lobby-footer">Domina los elementos. Escribe tu destino.</footer>
      </section>
    </main>
  )
}

function DeckCollectionPage() {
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

function AIDifficultyPage() {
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
            <Link key={difficulty} className="action-button action-primary" to="/local/ai/deck-builder" state={{ difficulty, playerDeck: state?.playerDeck }}>{difficulty}</Link>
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
    navigate('/local/deck-builder', { state: { playerNames: [nameA, nameB] } })
  }

  return (
    <main className="setup-screen relative box-border grid min-h-svh place-items-center bg-cover bg-center py-6" style={{ backgroundImage: `url(${localPvpBackground})` }}>
      <div className="setup-shade" />
      <section className="setup-card">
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

function App() {
  const location = useLocation()
  const navbarRoutes: Record<string, { backTo: string; backLabel: string; fixed?: boolean }> = {
    '/guest': { backTo: '/', backLabel: '← Volver' },
    '/lobby': { backTo: '/guest', backLabel: '← Volver' },
    '/ai/difficulty': { backTo: '/lobby', backLabel: '← Volver a modos' },
    '/local/setup': { backTo: '/lobby', backLabel: '← Volver a modos' },
    '/local/deck-builder': { backTo: '/local/setup', backLabel: '← Volver a nombres', fixed: false },
    '/local/ai/deck-builder': { backTo: '/ai/difficulty', backLabel: '← Volver a dificultad', fixed: false },
    '/local/ai/deck-confirmed': { backTo: '/local/ai/deck-builder', backLabel: '← Volver al mazo' },
    '/local/pvp/deck-confirmed': { backTo: '/local/deck-builder', backLabel: '← Volver a los mazos' },
    '/local/pvp/deck-edit': { backTo: '/local/pvp/deck-confirmed', backLabel: '← Volver a la confirmación', fixed: false },
  }
  const navbar = location.pathname === '/guest/deck-builder'
    ? { backTo: (location.state as { guestBackTo?: string } | null)?.guestBackTo ?? '/guest', backLabel: '← Volver', fixed: false }
    : navbarRoutes[location.pathname]

  return (
    <>
      {navbar && <SiteNavbar backTo={navbar.backTo} backLabel={navbar.backLabel} fixed={navbar.fixed !== false} />}
      <AppRoutes pages={{
        welcome: <WelcomePage />,
        login: <LoginPage />,
        guest: <GuestPage />,
        guestDeckBuilder: <GuestDeckBuilderRoute />,
        modeDeckBuilder: <ModeDeckBuilderRoute />,
        lobby: <LobbyPage />,
        deckCollection: <DeckCollectionPage />,
        aiDifficulty: <AIDifficultyPage />,
        aiDeckConfirmed: <AIDeckConfirmationRoute />,
        localDeckConfirmed: <LocalDeckConfirmationRoute />,
        localDeckEdit: <LocalDeckEditRoute />,
        localSetup: <LocalSetupPage />,
        localDeckBuilder: <PvPDeckBuilderRoute />,
        localSelection: <InitialSelectionRoute />,
        localGame: <LocalDuelRoute />,
      }} />
    </>
  )
}

function InitialSelectionRoute() {
  const location = useLocation()
  const state = location.state as { playerNames?: [string, string]; aiDifficulty?: AIDifficulty; playerDeck?: InitialCard[]; playerDecks?: [InitialCard[], InitialCard[]]; quickStartAI?: boolean } | null
  if (!state?.playerNames?.[0] || !state.playerNames[1]) return <Navigate to="/local/setup" replace />
  return <InitialSelectionPage playerNames={state.playerNames} aiDifficulty={state.aiDifficulty} playerDeck={state.playerDeck} playerDecks={state.playerDecks} quickStartAI={state.quickStartAI} />
}

function PvPDeckBuilderRoute() {
  const location = useLocation()
  const state = location.state as { playerNames?: [string, string] } | null
  if (!state?.playerNames?.[0] || !state.playerNames[1]) return <Navigate to="/local/setup" replace />
  return <InitialSelectionPage playerNames={state.playerNames} pvpDeckBuilderOnly />
}

function GuestDeckBuilderRoute() {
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

function ModeDeckBuilderRoute() {
  const { mode } = useParams()
  const location = useLocation()
  if (mode !== 'ai' && mode !== 'pvp') return <Navigate to="/lobby" replace />
  const difficulty = (location.state as { difficulty?: AIDifficulty } | null)?.difficulty
  if (mode === 'ai' && !difficulty) return <Navigate to="/ai/difficulty" replace />
  const decks: Array<InitialCard[] | null> = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(GUEST_DECKS_STORAGE_KEY) ?? '[]') as Array<InitialCard[] | null>
    } catch {
      return []
    }
  })()
  const slotIndex = decks.findIndex((deck) => Boolean(deck?.length))
  const initialDeck = slotIndex >= 0 ? decks[slotIndex] ?? undefined : undefined
  return <InitialSelectionPage
    playerNames={['Mazo de invitado', '']}
    guestDeckOnly
    initialDeck={initialDeck}
    guestSlotIndex={slotIndex >= 0 ? slotIndex : 0}
    guestReturnTo={mode === 'ai' ? '/local/ai/deck-confirmed' : '/local/setup'}
    guestBackTo={mode === 'ai' ? '/ai/difficulty' : '/lobby'}
    guestDifficulty={difficulty}
  />
}

function AIDeckConfirmationRoute() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { difficulty?: AIDifficulty; playerDeck?: InitialCard[] } | null
  if (!state?.difficulty || !state.playerDeck?.length) return <Navigate to="/ai/difficulty" replace />

  return (
    <main className="opening-screen has-global-navbar box-border min-h-svh px-8 pb-12 text-[#f2e8d2] max-[680px]:px-4 max-[680px]:pb-8">
      <section className="opening-content deck-confirmation-page">
        <p className="opening-eyebrow">Mazo confirmado · modo vs IA</p>
        <h1>Tu mazo está listo</h1>
        <p className="opening-instructions">Tu mazo de 10 cartas está preparado para enfrentarte a la IA en dificultad {state.difficulty}.</p>
        <button
          className="opening-confirm ai-deck-confirmation-button"
          type="button"
          onClick={() => navigate('/local/selection', { state: {
            playerNames: ['Jugador', `IA · ${state.difficulty}`],
            aiDifficulty: state.difficulty,
            playerDeck: state.playerDeck,
          } })}
        >Empezar partida</button>
      </section>
    </main>
  )
}

function LocalDeckConfirmationRoute() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as { playerNames?: [string, string]; playerDecks?: [InitialCard[], InitialCard[]] } | null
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
          >Empezar partida</button>
        </section>
        {renderDeckPanel(1)}
      </div>
    </main>
  )
}

function LocalDeckEditRoute() {
  const location = useLocation()
  const state = location.state as {
    playerNames?: [string, string]
    playerDecks?: [InitialCard[], InitialCard[]]
    playerIndex?: 0 | 1
  } | null
  if (!state?.playerNames?.[0] || !state.playerNames[1] || !state.playerDecks?.[0]?.length || !state.playerDecks[1]?.length || state.playerIndex === undefined) {
    return <Navigate to="/local/setup" replace />
  }
  return <InitialSelectionPage
    playerNames={state.playerNames}
    pvpDeckBuilderOnly
    pvpEditPlayerIndex={state.playerIndex}
    playerDecks={state.playerDecks}
  />
}

function LocalDuelRoute() {
  const location = useLocation()
  const state = location.state as { players?: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty } | null
  if (!state?.players?.[0] || !state.players[1]) return <Navigate to="/local/setup" replace />
  return <LocalDuelPage initialPlayers={state.players} aiDifficulty={state.aiDifficulty} />
}

export type AIDifficulty = 'Fácil' | 'Medio' | 'Difícil'

export default App
