import { useContext } from 'react'
import { useLocation } from 'react-router-dom'
import { SiteNavbar } from './components/SiteNavbar'
import { DeckBuilderNavbar } from './components/DeckBuilderNavbar'
import { DeveloperTestFieldRoute } from './components/DeveloperTestFieldRoute'
import { NavbarProfileContext } from './components/NavbarProfileContext'
import { NavbarProfileProvider } from './components/NavbarProfileProvider'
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
import './styles/App.css'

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
    <NavbarProfileProvider key={location.key} initialName={selectedNavbarProfileName}>
      <>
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
      </>
    </NavbarProfileProvider>
  )
}

export type { AIDifficulty }
