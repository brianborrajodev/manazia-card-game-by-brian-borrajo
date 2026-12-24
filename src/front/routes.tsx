import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { loadDuelSetup } from './utils/duelSetupStorage'
import { hasGuestSession } from './utils/guestSession'
import { getProtectedRouteRedirect } from './utils/routeGuards'
import type { RouteLocationState } from './utils/routeGuards'

export type AppRoutePages = {
  welcome: ReactNode
  login: ReactNode
  guest: ReactNode
  guestStart: ReactNode
  guestDeckBuilder: ReactNode
  modeDeckBuilder: ReactNode
  lobby: ReactNode
  tutorial: ReactNode
  deckCollection: ReactNode
  aiDifficulty: ReactNode
  aiDeckConfirmed: ReactNode
  localDeckConfirmed: ReactNode
  localDeckEdit: ReactNode
  localSetup: ReactNode
  localDeckBuilder: ReactNode
  localSelection: ReactNode
  localGame: ReactNode
  developerTestField: ReactNode
}

function RouteGuard({ children }: { children: ReactNode }) {
  const location = useLocation()
  const redirect = getProtectedRouteRedirect(location.pathname, location.state as RouteLocationState, loadDuelSetup(), hasGuestSession())
  return redirect ? <Navigate to={redirect} replace /> : <>{children}</>
}

export function AppRoutes({ pages }: { pages: AppRoutePages }) {
  const guarded = (node: ReactNode) => <RouteGuard>{node}</RouteGuard>
  return (
    <Routes>
      <Route path="/" element={pages.welcome} />
      <Route path="/login" element={pages.login} />
      <Route path="/guest" element={guarded(pages.guest)} />
      <Route path="/guest/start" element={guarded(pages.guestStart)} />
      <Route path="/guest/deck-builder" element={guarded(pages.guestDeckBuilder)} />
      <Route path="/local/:mode/deck-builder" element={guarded(pages.modeDeckBuilder)} />
      <Route path="/lobby" element={guarded(pages.lobby)} />
      <Route path="/tutorial" element={pages.tutorial} />
      <Route path="/decks/:mode" element={guarded(pages.deckCollection)} />
      <Route path="/ai/difficulty" element={pages.aiDifficulty} />
      <Route path="/local/ai/deck-confirmed" element={guarded(pages.aiDeckConfirmed)} />
      <Route path="/local/pvp/deck-confirmed" element={guarded(pages.localDeckConfirmed)} />
      <Route path="/local/pvp/deck-edit" element={guarded(pages.localDeckEdit)} />
      <Route path="/local/setup" element={pages.localSetup} />
      <Route path="/local/deck-builder" element={guarded(pages.localDeckBuilder)} />
      <Route path="/local/selection" element={guarded(pages.localSelection)} />
      <Route path="/local/game" element={guarded(pages.localGame)} />
      <Route path="/local/dev-field" element={pages.developerTestField} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
