import { useContext, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { SiteNavbar } from './components/SiteNavbar'
import { DeckBuilderNavbar } from './components/DeckBuilderNavbar'
import { DeveloperTestFieldRoute } from './components/DeveloperTestFieldRoute'
import { NavbarProfileContext } from './components/NavbarProfileContext'
import { NavbarProfileProvider } from './components/NavbarProfileProvider'
import { RouteMusic } from './components/RouteMusic'
import { AppRoutes } from './routes'
import type { AIDifficulty } from './types/AIDifficulty'
import { AIDeckConfirmationPage } from './pages/AIDeckConfirmationPage'
import { AIDifficultyPage } from './pages/AIDifficultyPage'
import { DeckCollectionPage } from './pages/DeckCollectionPage'
import { GuestDeckBuilderRoute } from './components/GuestDeckBuilderRoute'
import { GuestPage } from './pages/GuestPage'
import { GuestTutorialChoicePage } from './pages/GuestTutorialChoicePage'
import { InitialSelectionRoute } from './components/InitialSelectionRoute'
import { LocalDeckConfirmationPage } from './pages/LocalDeckConfirmationPage'
import { LocalDeckEditPage } from './pages/LocalDeckEditPage'
import { LocalDuelRoute } from './components/LocalDuelRoute'
import { LocalSetupPage } from './pages/LocalSetupPage'
import { LobbyPage } from './pages/LobbyPage'
import { LoginPage } from './pages/LoginPage'
import { ModeDeckBuilderRoute } from './components/ModeDeckBuilderRoute'
import { PvPDeckBuilderRoute } from './components/PvPDeckBuilderRoute'
import { TutorialPage } from './pages/TutorialPage'
import { WelcomePage } from './pages/WelcomePage'
import clickButtonSound from './assets/audio/sfx/click-buttons.wav'
import hoverButtonSound from './assets/audio/sfx/hover-buttons.wav'
import hoverCardsSound from './assets/audio/sfx/hover-cards.wav'
import hoverLobbySound from './assets/audio/sfx/hover-lobby.wav'
import swordNavbarSound from './assets/audio/sfx/sword-navbar.wav'
import { readSoundSettings } from './utils/soundSettings'
import './styles/App.css'

const BUTTON_SELECTOR = 'button, a.action-button, a.mode-card, [role="button"]'
const SWORD_SELECTOR = '.site-navbar-brand, .duel-title, .asta-sword-manazia-logo'
const LOBBY_MODE_SELECTOR = '.mode-card'
const CARD_SELECTOR = '.opening-card:not(.handoff-card-back), .duel-hand-card'
const DECK_CARD_ACTIONS_SELECTOR = '.deck-card-actions'

type HoverSoundKind = 'sword' | 'lobby' | 'card' | 'button'

function findInteractiveButton(target: EventTarget | null) {
  if (!(target instanceof Element)) return null
  // Los botones internos de las cartas del deck-builder nunca suenan como botones.
  if (target.closest(DECK_CARD_ACTIONS_SELECTOR)) {
    const card = target.closest(CARD_SELECTOR)
    return card ? { button: card, sound: 'card' as HoverSoundKind } : null
  }
  const swordBrand = target.closest(SWORD_SELECTOR)
  const lobbyMode = target.closest(LOBBY_MODE_SELECTOR)
  const card = target.closest(CARD_SELECTOR)
  const button = swordBrand ?? lobbyMode ?? card ?? target.closest(BUTTON_SELECTOR)
  if (!button) return null
  if (!card) {
    if (button instanceof HTMLButtonElement && button.disabled) return null
    if (button.getAttribute('aria-disabled') === 'true') return null
  }
  const sound: HoverSoundKind = swordBrand ? 'sword' : lobbyMode ? 'lobby' : card ? 'card' : 'button'
  return { button, sound }
}

function playEffect(audio: HTMLAudioElement) {
  const settings = readSoundSettings()
  if (settings.effectsMuted || settings.effectsVolume <= 0) return
  audio.volume = settings.effectsVolume / 100
  audio.currentTime = 0
  void audio.play().catch(() => {
    // UI sounds are optional and may be blocked before user interaction.
  })
}

type NavbarRoute = { backTo: string; backLabel: string; fixed?: boolean }

function AppNavbar({ navbar, playerIndex }: { navbar?: NavbarRoute; playerIndex?: 0 | 1 }) {
  const { name } = useContext(NavbarProfileContext)
  if (!navbar) return null
  return navbar.fixed === false
    ? <DeckBuilderNavbar backTo={navbar.backTo} backLabel={navbar.backLabel} profileName={name} playerIndex={playerIndex} />
    : <SiteNavbar backTo={navbar.backTo} backLabel={navbar.backLabel} profileName={name} playerIndex={playerIndex} />
}

export default function App() {
  const location = useLocation()

  useEffect(() => {
    const hoverAudio = new Audio(hoverButtonSound)
    const cardsAudio = new Audio(hoverCardsSound)
    const lobbyAudio = new Audio(hoverLobbySound)
    const swordAudio = new Audio(swordNavbarSound)
    const clickAudio = new Audio(clickButtonSound)
    const hoverSounds: Record<HoverSoundKind, HTMLAudioElement> = {
      button: hoverAudio,
      card: cardsAudio,
      lobby: lobbyAudio,
      sword: swordAudio,
    }

    const onPointerOver = (event: PointerEvent) => {
      const match = findInteractiveButton(event.target)
      if (!match) return

      const related = event.relatedTarget
      if (related instanceof Node && match.button.contains(related)) return

      playEffect(hoverSounds[match.sound])
    }

    const onClick = (event: MouseEvent) => {
      if (!findInteractiveButton(event.target)) return
      playEffect(clickAudio)
    }

    document.addEventListener('pointerover', onPointerOver)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('pointerover', onPointerOver)
      document.removeEventListener('click', onClick)
    }
  }, [])
  const navbarRoutes: Record<string, NavbarRoute> = {
    '/guest': { backTo: '/guest/start', backLabel: 'Volver' },
    '/guest/start': { backTo: '/home', backLabel: 'Volver' },
    '/lobby': { backTo: '/guest', backLabel: 'Volver' },
    '/ai/difficulty': { backTo: '/lobby', backLabel: 'Volver a modos' },
    '/local/setup': { backTo: '/lobby', backLabel: 'Volver a modos' },
    '/local/deck-builder': { backTo: '/local/setup', backLabel: 'Volver a nombres', fixed: false },
    '/local/ai/deck-builder': { backTo: '/ai/difficulty', backLabel: 'Volver a dificultad', fixed: false },
    '/local/ai/deck-confirmed': { backTo: '/local/ai/deck-builder', backLabel: 'Volver al mazo' },
    '/local/pvp/deck-confirmed': { backTo: '/local/deck-builder', backLabel: 'Volver a los mazos' },
    '/local/pvp/deck-edit': { backTo: '/local/pvp/deck-confirmed', backLabel: 'Volver a la confirmación', fixed: false },
  }
  const navbar = location.pathname === '/guest/deck-builder'
    ? { backTo: (location.state as { guestBackTo?: string } | null)?.guestBackTo ?? '/guest', backLabel: 'Volver', fixed: false }
      : navbarRoutes[location.pathname]
  const routeState = location.state as { playerNames?: [string, string]; playerIndex?: 0 | 1 } | null
  const selectedNavbarProfileName = location.pathname !== '/local/pvp/deck-confirmed' && location.pathname.startsWith('/local/') && routeState?.playerNames
    ? routeState.playerNames[routeState.playerIndex ?? 0]
    : 'Invitado'
  const selectedPlayerIndex = location.pathname !== '/local/pvp/deck-confirmed' && location.pathname.startsWith('/local/') && routeState?.playerNames ? routeState.playerIndex ?? 0 : undefined
  return (
    <>
      <RouteMusic />
      <NavbarProfileProvider key={location.key} initialName={selectedNavbarProfileName}>
        <AppNavbar navbar={navbar} playerIndex={selectedPlayerIndex} />
      <AppRoutes pages={{
        welcome: <WelcomePage />,
        login: <LoginPage />,
        guest: <GuestPage />,
        guestStart: <GuestTutorialChoicePage />,
        guestDeckBuilder: <GuestDeckBuilderRoute />,
        modeDeckBuilder: <ModeDeckBuilderRoute />,
        lobby: <LobbyPage />,
        tutorial: <TutorialPage />,
        deckCollection: <DeckCollectionPage />,
        aiDifficulty: <AIDifficultyPage />,
        aiDeckConfirmed: <AIDeckConfirmationPage />,
        localDeckConfirmed: <LocalDeckConfirmationPage />,
        localDeckEdit: <LocalDeckEditPage />,
        localSetup: <LocalSetupPage />,
        localDeckBuilder: <PvPDeckBuilderRoute />,
        localSelection: <InitialSelectionRoute />,
        localGame: <LocalDuelRoute />,
        developerTestField: <DeveloperTestFieldRoute />,
      }} />
      </NavbarProfileProvider>
    </>
  )
}

export type { AIDifficulty }
